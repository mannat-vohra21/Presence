/* ============================================================
   REST API (Express). Every route starts with /api.
   Runs in three places with the same code:
     • npm run dev     -> mounted inside the Vite dev server (vite.config.js)
     • Vercel          -> api/index.js exports this app as a serverless function
     • tests           -> server/__tests__/api.test.js
   Who may do what is checked HERE, not only in the UI:
     student -> own attendance + own leave requests
     teacher -> attendance registers, can SEE leaves (read-only)
     dean    -> everything a teacher sees + the ONLY one who can approve ML / DL
   ============================================================ */
import express from 'express';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { rateLimit } from 'express-rate-limit';
import { query, transaction } from './db.js';
import { EXPIRY_MS, convertAbsences, recount } from './leaveRules.js';

/* The demo fallback secret exists ONLY so `npm run dev` works with zero setup.
   On Vercel the server refuses to start without a real JWT_SECRET, because a
   publicly known secret would let anyone forge a dean login. */
const SECRET = process.env.JWT_SECRET || (process.env.VERCEL ? null : 'presence-demo-secret-change-me');
if (!SECRET) throw new Error('JWT_SECRET is not set. Add it in Vercel -> Settings -> Environment Variables (any long random text), then redeploy.');
const COOKIE = 'presence_token';
const WEEK = 7 * 24 * 60 * 60 * 1000;
const STAFF = ['teacher', 'dean'];

export const app = express();
if (process.env.VERCEL) app.set('trust proxy', 1);   // behind Vercel's proxy: use the real client IP for rate limits
app.use(express.json({ limit: '4mb' }));   // room for a ~2 MB certificate
app.use(cookieParser());

/* ---------- rate limits (slow down password guessing) ---------- */
const limiter = (windowMs, limit, message, skipSuccessfulRequests = false) => rateLimit({
  windowMs, limit, skipSuccessfulRequests,
  standardHeaders: 'draft-7', legacyHeaders: false,
  message: { error: message },
});
// only WRONG passwords count: 10 failures per 15 minutes per IP, then 429
const loginLimit = limiter(15 * 60 * 1000, Number(process.env.LOGIN_RATE_MAX) || 10, 'Too many failed attempts. Please try again in 15 minutes.', true);
const passwordLimit = limiter(15 * 60 * 1000, 10, 'Too many failed attempts. Please try again in 15 minutes.', true);
const signupLimit = limiter(60 * 60 * 1000, 20, 'Too many sign-ups from this network. Please try again later.');

/* ---------- CSRF guard ----------
   The login cookie is sameSite=lax, and on top of that every state-changing request
   (POST / PUT / PATCH / DELETE) must come from OUR OWN site: browsers always send an
   Origin header on those, and it has to match the host being called. */
app.use('/api', (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (origin) {
    const host = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
    let ok = false;
    try { ok = new URL(origin).host === host; } catch { /* "null" or garbage origin -> blocked */ }
    if (!ok) return next(new HttpError(403, 'Cross-site request blocked.'));
  }
  if (req.get('sec-fetch-site') === 'cross-site') return next(new HttpError(403, 'Cross-site request blocked.'));
  next();
});

/* ---------- helpers ---------- */
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, message) => { throw new HttpError(status, message); };
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

const publicUser = (u) => ({ name: u.name, email: u.email, role: u.role, id: u.roll });

function leaveOut(r) {
  return {
    id: r.id, type: r.type, studentId: r.student_id, studentName: r.student_name,
    applied: Number(r.applied), appliedDate: r.applied_date, appliedTime: r.applied_time,
    start: r.start_date, end: r.end_date, reason: r.reason, cert: r.cert, hasCertFile: !!r.has_file,
    status: r.status, comment: r.comment, decidedBy: r.decided_by, decidedAt: r.decided_at ? Number(r.decided_at) : null,
  };
}
const LEAVE_COLS = `id, type, student_id, student_name, applied, applied_date, applied_time, start_date, end_date,
                    reason, cert, (cert_data IS NOT NULL) AS has_file, status, comment, decided_by, decided_at`;

function setToken(res, user, remember) {
  const token = jwt.sign({ uid: user.uid }, SECRET, { expiresIn: '7d' });
  res.cookie(COOKIE, token, {
    httpOnly: true,                      // JavaScript in the page cannot read it
    sameSite: 'lax',
    secure: !!process.env.VERCEL,        // HTTPS only once deployed
    path: '/',
    ...(remember ? { maxAge: WEEK } : {}),
  });
}

/* Reads the login cookie and loads the user; 401 when missing or invalid. */
async function auth(req, res, next) {
  const token = req.cookies[COOKIE];
  if (!token) return next(new HttpError(401, 'Please sign in.'));
  let uid;
  try { uid = jwt.verify(token, SECRET).uid; } catch { return next(new HttpError(401, 'Session expired. Please sign in again.')); }
  const [user] = await query('SELECT * FROM users WHERE uid = $1', [uid]);
  if (!user) return next(new HttpError(401, 'Account not found.'));
  req.user = user;
  next();
}
const only = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : next(new HttpError(403, 'You are not allowed to do this.'));

/* Pending medical leave older than 5 days becomes "Expired". */
async function expireOld() {
  await query(`UPDATE leaves SET status = 'Expired' WHERE type = 'medical' AND status = 'Pending' AND applied < $1`, [Date.now() - EXPIRY_MS]);
}

/* ---------- auth ---------- */
app.post('/api/auth/login', loginLimit, async (req, res) => {
  const email = text(req.body.email, 200).toLowerCase();
  const [user] = await query('SELECT * FROM users WHERE LOWER(email) = $1', [email]);
  if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.password_hash))) fail(401, 'Incorrect email or password.');
  setToken(res, user, !!req.body.remember);
  res.json(publicUser(user));
});

app.post('/api/auth/signup', signupLimit, async (req, res) => {
  const d = req.body || {};
  const name = text(d.name, 100);
  const id = text(d.id, 40);
  const email = text(d.email, 200);
  if (!name) fail(400, 'Please enter your name.');
  if (!id) fail(400, 'Please enter your Roll No. / Employee ID.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Enter a valid email address.');
  if (d.role !== 'student' && d.role !== 'teacher') fail(400, 'Please select whether you are registering as a Student or Teacher.');
  if (typeof d.pass !== 'string' || d.pass.length < 6) fail(400, 'Password must be at least 6 characters.');
  if (d.pass !== d.confirm) fail(400, 'Passwords do not match.');
  if ((await query('SELECT 1 FROM users WHERE LOWER(email) = $1', [email.toLowerCase()])).length) fail(409, 'An account with this email already exists.');
  if ((await query('SELECT 1 FROM users WHERE LOWER(roll) = $1', [id.toLowerCase()])).length) fail(409, 'That Roll No. / Employee ID is already registered.');

  const hash = await bcrypt.hash(d.pass, 10);
  const [user] = await query(
    'INSERT INTO users (roll, name, email, role, password_hash) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [id, name, email, d.role, hash]
  );
  setToken(res, user, false);
  res.status(201).json(publicUser(user));
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie(COOKIE, { path: '/' });
  res.json({ ok: true });
});

app.get('/api/auth/me', auth, (req, res) => res.json(publicUser(req.user)));

app.put('/api/auth/account', auth, async (req, res) => {
  const name = text(req.body.name, 100);
  const email = text(req.body.email, 200);
  if (!name) fail(400, 'Name cannot be empty.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Enter a valid email address.');
  const taken = await query('SELECT 1 FROM users WHERE LOWER(email) = $1 AND uid <> $2', [email.toLowerCase(), req.user.uid]);
  if (taken.length) fail(409, 'That email is already registered.');
  const [user] = await query('UPDATE users SET name = $1, email = $2 WHERE uid = $3 RETURNING *', [name, email, req.user.uid]);
  res.json(publicUser(user));
});

app.put('/api/auth/password', auth, passwordLimit, async (req, res) => {
  const cur = String(req.body.current || '');
  const next = String(req.body.next || '');
  if (!(await bcrypt.compare(cur, req.user.password_hash))) fail(400, 'Current password is incorrect.');
  if (next.length < 6) fail(400, 'New password must be at least 6 characters.');
  if (next === cur) fail(400, 'New password must be different.');
  await query('UPDATE users SET password_hash = $1 WHERE uid = $2', [await bcrypt.hash(next, 10), req.user.uid]);
  res.json({ ok: true });
});

/* Staff get every account (the register lists all students); students only themselves. */
app.get('/api/users', auth, async (req, res) => {
  const rows = STAFF.includes(req.user.role) ? await query('SELECT * FROM users ORDER BY roll') : [req.user];
  res.json(rows.map(publicUser));
});

/* ---------- everything a page needs, in one request ---------- */
app.get('/api/data', auth, async (req, res) => {
  await expireOld();
  const u = req.user;
  const staff = STAFF.includes(u.role);

  const attendance = {};
  for (const r of await query('SELECT * FROM registers')) {
    let rows = r.rows;
    if (!staff) {                        // a student only sees their own row
      if (!rows[u.roll]) continue;
      rows = { [u.roll]: rows[u.roll] };
    }
    attendance[r.key] = { state: r.state, savedAt: Number(r.saved_at), meta: r.meta, rows, counts: r.counts, teacher: r.teacher };
  }

  const leaves = staff
    ? await query(`SELECT ${LEAVE_COLS} FROM leaves ORDER BY applied`)
    : await query(`SELECT ${LEAVE_COLS} FROM leaves WHERE student_id = $1 ORDER BY applied`, [u.roll]);

  const decisions = {};
  (await query('SELECT * FROM decisions')).forEach((d) => { decisions[d.name] = d.status; });

  const [st] = await query('SELECT * FROM user_settings WHERE uid = $1', [u.uid]);
  res.json({
    attendance,
    leaves: leaves.map(leaveOut),
    decisions,
    settings: st ? st.settings : {},
    lang: st ? st.lang : null,
    seen: st ? st.seen : '',
  });
});

/* ---------- attendance registers (teacher / dean) ---------- */
app.post('/api/registers', auth, only(...STAFF), async (req, res) => {
  const { key, record } = req.body || {};
  if (typeof key !== 'string' || !key || key.length > 300) fail(400, 'Invalid register.');
  if (!record || !['draft', 'submitted'].includes(record.state) || !record.meta || !isDate(record.meta.date)) fail(400, 'Invalid register.');
  if (!record.rows || typeof record.rows !== 'object') fail(400, 'Invalid register.');
  const rows = {};
  for (const [roll, r] of Object.entries(record.rows)) {
    if (!['p', 'a', 'd', 'm', 'l'].includes(r && r.status)) fail(400, 'Invalid status for ' + roll + '.');
    rows[roll] = { name: text(r.name, 100), status: r.status, remark: text(r.remark, 200) };
  }
  const meta = {
    type: text(record.meta.type, 40), group: text(record.meta.group, 10), subject: text(record.meta.subject, 100),
    date: record.meta.date, lecture: text(record.meta.lecture, 40),
  };
  const saved = { state: record.state, savedAt: Date.now(), meta, rows, counts: recount(rows), teacher: req.user.name };
  await query(
    `INSERT INTO registers (key, state, saved_at, meta, rows, counts, teacher) VALUES ($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT (key) DO UPDATE SET state = $2, saved_at = $3, meta = $4, rows = $5, counts = $6, teacher = $7`,
    [key, saved.state, saved.savedAt, JSON.stringify(meta), JSON.stringify(rows), JSON.stringify(saved.counts), saved.teacher]
  );
  res.json(saved);
});

/* ---------- leaves ---------- */
const CERT_TYPES = /^data:(application\/pdf|image\/png|image\/jpeg);base64,/;
const MAX_CERT_CHARS = 2.8 * 1024 * 1024;   // about 2 MB of file once base64-encoded

app.post('/api/leaves', auth, only('student'), async (req, res) => {
  const d = req.body || {};
  if (d.type !== 'medical' && d.type !== 'duty') fail(400, 'Unknown leave type.');
  if (!isDate(d.start) || !isDate(d.end)) fail(400, 'Select both start and end dates.');
  if (d.end < d.start) fail(400, 'End date cannot be before start date.');
  const reason = text(d.reason, 500);
  if (!reason) fail(400, d.type === 'medical' ? 'Please describe the medical reason.' : 'Enter the event or duty name.');
  let certData = null;
  if (d.certData) {
    if (typeof d.certData !== 'string' || !CERT_TYPES.test(d.certData)) fail(400, 'Certificate must be a PDF, JPG or PNG.');
    if (d.certData.length > MAX_CERT_CHARS) fail(413, 'Certificate must be smaller than 2 MB.');
    certData = d.certData;
  }
  if (d.type === 'medical' && !text(d.cert, 200)) fail(400, 'Please attach your medical certificate.');

  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const id = d.type[0] + '-' + randomUUID();   // unique even for two requests in the same millisecond
  const [row] = await query(
    `INSERT INTO leaves (id, type, student_id, student_name, applied, applied_date, applied_time, start_date, end_date, reason, cert, cert_data)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING ${LEAVE_COLS}`,
    [id, d.type, req.user.roll, req.user.name, now.getTime(), d.clientDate && isDate(d.clientDate) ? d.clientDate : now.toISOString().slice(0, 10),
     pad(now.getHours()) + ':' + pad(now.getMinutes()), d.start, d.end, reason, text(d.cert, 200), certData]
  );
  res.status(201).json(leaveOut(row));
});

/* THE DEAN RULE: only a dean can approve or reject medical / duty leave. */
app.patch('/api/leaves/:id', auth, only('dean'), async (req, res) => {
  const status = req.body && req.body.status;
  if (status !== 'Approved' && status !== 'Rejected') fail(400, 'Status must be Approved or Rejected.');
  await expireOld();
  const [leave] = await query(`SELECT ${LEAVE_COLS} FROM leaves WHERE id = $1`, [req.params.id]);
  if (!leave) fail(404, 'Leave request not found.');
  if (leave.status !== 'Pending') fail(409, 'This request is already ' + leave.status.toLowerCase() + '.');

  /* ONE transaction: the decision and the register changes succeed together or not at all.
     `AND status = 'Pending'` stops two deans clicking at the same moment from both winning. */
  const { row, converted } = await transaction(async (q) => {
    const [updated] = await q(
      `UPDATE leaves SET status = $1, comment = $2, decided_by = $3, decided_at = $4
       WHERE id = $5 AND status = 'Pending' RETURNING ${LEAVE_COLS}`,
      [status, text(req.body.comment, 500), req.user.name, Date.now(), req.params.id]
    );
    if (!updated) fail(409, 'This request has already been decided.');

    let n = 0;
    if (status === 'Approved') {
      const out = leaveOut(updated);
      const regs = (await q(`SELECT * FROM registers WHERE meta->>'date' BETWEEN $1 AND $2 FOR UPDATE`, [out.start, out.end]))
        .map((r) => ({ key: r.key, meta: r.meta, rows: r.rows, counts: r.counts }));
      for (const reg of convertAbsences(regs, out)) {
        await q('UPDATE registers SET rows = $1, counts = $2 WHERE key = $3', [JSON.stringify(reg.rows), JSON.stringify(reg.counts), reg.key]);
        n++;
      }
    }
    return { row: updated, converted: n };
  });
  res.json({ ...leaveOut(row), converted });
});

/* The uploaded certificate: visible to staff and to the student who sent it. */
app.get('/api/leaves/:id/certificate', auth, async (req, res) => {
  const [row] = await query('SELECT student_id, cert, cert_data FROM leaves WHERE id = $1', [req.params.id]);
  if (!row || !row.cert_data) fail(404, 'No certificate uploaded for this request.');
  if (!STAFF.includes(req.user.role) && row.student_id !== req.user.roll) fail(403, 'You are not allowed to see this file.');
  const [, mime, b64] = row.cert_data.match(/^data:([^;]+);base64,(.*)$/s);
  res.set('Content-Type', mime);
  res.set('Content-Disposition', 'inline; filename="' + (row.cert || 'certificate').replace(/["\\\r\n]/g, '') + '"');
  res.send(Buffer.from(b64, 'base64'));
});

/* The two built-in demo cards — also dean only. */
app.put('/api/decisions/:name', auth, only('dean'), async (req, res) => {
  const status = req.body && req.body.status;
  if (status !== 'Approved' && status !== 'Rejected') fail(400, 'Status must be Approved or Rejected.');
  await query('INSERT INTO decisions (name, status) VALUES ($1,$2) ON CONFLICT (name) DO UPDATE SET status = $2', [text(req.params.name, 100), status]);
  res.json({ ok: true });
});

/* ---------- per-user settings ---------- */
app.put('/api/settings', auth, async (req, res) => {
  const d = req.body || {};
  const [cur] = await query('SELECT * FROM user_settings WHERE uid = $1', [req.user.uid]);
  const settings = d.settings && typeof d.settings === 'object' ? d.settings : cur ? cur.settings : {};
  const lang = Number.isInteger(d.lang) ? d.lang : cur ? cur.lang : null;
  const seen = typeof d.seen === 'string' ? d.seen.slice(0, 5000) : cur ? cur.seen : '';
  await query(
    `INSERT INTO user_settings (uid, settings, lang, seen) VALUES ($1,$2,$3,$4)
     ON CONFLICT (uid) DO UPDATE SET settings = $2, lang = $3, seen = $4`,
    [req.user.uid, JSON.stringify(settings), lang, seen]
  );
  res.json({ ok: true });
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

/* unknown /api route -> JSON 404; other paths fall through (Vite serves the site) */
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

/* every error becomes { error: message } with the right status code */
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || (err.type === 'entity.too.large' ? 413 : 500);
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Something went wrong on the server.' : err.message });
});
