/* ============================================================
   DUMMY DATA — loaded automatically into an empty database.
   All accounts use the password 123456 (or DEMO_PASSWORD if that variable is set before the first start).
   Dates are counted back from the day the database is created, so the
   data always looks recent. (npm run reset-db rebuilds it.)
   ============================================================ */
import bcrypt from 'bcryptjs';
import { convertAbsences, recount } from './leaveRules.js';

export const USERS = [
  { roll: 'DEAN001', name: 'Dr. Neha Kapoor', email: 'dean@gmail.com', role: 'dean' },
  { roll: 'EMP1001', name: 'John', email: 'john@gmail.com', role: 'teacher' },
  { roll: 'EMP1002', name: 'Ravi Sharma', email: 'ravi@gmail.com', role: 'teacher' },
  { roll: '21CS114', name: 'Riya', email: 'riya@gmail.com', role: 'student' },
  { roll: '21CS101', name: 'Aarav Malhotra', email: 'aarav@gmail.com', role: 'student' },
  { roll: '21CS102', name: 'Ishita Bose', email: 'ishita@gmail.com', role: 'student' },
  { roll: '21CS103', name: 'Karan Sethi', email: 'karan@gmail.com', role: 'student' },
  { roll: '21CS104', name: 'Priya Nambiar', email: 'priya@gmail.com', role: 'student' },
  { roll: '21CS105', name: 'Rohan Iyer', email: 'rohan@gmail.com', role: 'student' },
  { roll: '21CS106', name: 'Sana Fatima', email: 'sana@gmail.com', role: 'student' },
];

/* chance of being absent / late in a class, per student */
const PROFILE = {
  '21CS114': [0.12, 0.05], '21CS101': [0.03, 0.03], '21CS102': [0.3, 0.05], '21CS103': [0.1, 0.05],
  '21CS104': [0.06, 0.04], '21CS105': [0.14, 0.04], '21CS106': [0.08, 0.15],
};
const SUBJECTS = ['Data Structures', 'Operating Systems', 'Database Systems', 'Computer Networks'];

/* small seeded random generator, so the dummy data is the same every time */
function rng(seedNum) {
  let a = seedNum;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const iso = (d) => d.toISOString().slice(0, 10);

/* the last `n` weekdays up to today, oldest first */
function schoolDays(n) {
  const out = [];
  const d = new Date();
  d.setUTCHours(12, 0, 0, 0);
  while (out.length < n) {
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) out.unshift(iso(d));
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return out;
}

export async function seed(run) {
  const hash = await bcrypt.hash(process.env.DEMO_PASSWORD || '123456', 10);
  for (const u of USERS) {
    await run('INSERT INTO users (roll, name, email, role, password_hash) VALUES ($1,$2,$3,$4,$5)', [u.roll, u.name, u.email, u.role, hash]);
  }

  const days = schoolDays(15);                   // 15 school days x 4 subjects = 60 classes each
  const day = (back) => days[days.length - 1 - back];
  const students = USERS.filter((u) => u.role === 'student');
  const rand = rng(42);
  const now = Date.now();
  const DAY = 86400000;

  /* leave requests in every state; "forceAbsent" makes sure the dates have
     absences, so approving them visibly changes the percentage */
  const leaves = [
    { id: 'm1001', type: 'medical', roll: '21CS114', start: day(3), end: day(2), reason: 'Viral fever', cert: 'riya-medical-certificate.pdf', status: 'Pending', appliedAgo: 1, forceAbsent: true },
    { id: 'd1002', type: 'duty', roll: '21CS102', start: day(5), end: day(5), reason: 'Inter-college Hackathon', status: 'Pending', appliedAgo: 2, forceAbsent: true },
    { id: 'm1003', type: 'medical', roll: '21CS103', start: day(9), end: day(8), reason: 'Food poisoning', cert: 'karan-certificate.jpg', status: 'Approved', comment: 'Get well soon.', appliedAgo: 9, forceAbsent: true },
    { id: 'd1004', type: 'duty', roll: '21CS105', start: day(6), end: day(6), reason: 'Football trials', status: 'Rejected', comment: 'Not an official university event.', appliedAgo: 7 },
    { id: 'm1005', type: 'medical', roll: '21CS104', start: day(12), end: day(12), reason: 'Migraine', cert: 'priya-note.pdf', status: 'Expired', appliedAgo: 8 },
    { id: 'd1006', type: 'duty', roll: '21CS114', start: day(11), end: day(11), reason: 'NSS blood donation camp', status: 'Approved', comment: 'Approved.', appliedAgo: 12, forceAbsent: true },
  ];
  const forced = {};
  leaves.filter((l) => l.forceAbsent).forEach((l) => {
    days.filter((d) => d >= l.start && d <= l.end).forEach((d) => { forced[l.roll + d] = true; });
  });

  const registers = [];
  days.forEach((date) => {
    SUBJECTS.forEach((subject, i) => {
      const meta = { type: 'Day Scholar', group: 'G1', subject, date, lecture: 'Lecture ' + (i + 1) };
      const rows = {};
      students.forEach((s) => {
        const [pa, pl] = PROFILE[s.roll];
        const r = rand();
        const status = forced[s.roll + date] ? 'a' : r < pa ? 'a' : r < pa + pl ? 'l' : 'p';
        rows[s.roll] = { name: s.name, status, remark: '' };
      });
      registers.push({
        key: [meta.type, meta.group, meta.subject, meta.date, meta.lecture].join('|'),
        state: 'submitted',
        savedAt: now - (days.length - days.indexOf(date)) * DAY,
        meta,
        rows,
        teacher: i % 2 ? 'John' : 'Ravi Sharma',
      });
    });
  });

  /* already-approved leaves have already changed the register */
  leaves.filter((l) => l.status === 'Approved').forEach((l) =>
    convertAbsences(registers, { type: l.type, studentId: l.roll, start: l.start, end: l.end })
  );

  for (const r of registers) {
    await run(
      'INSERT INTO registers (key, state, saved_at, meta, rows, counts, teacher) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [r.key, r.state, r.savedAt, JSON.stringify(r.meta), JSON.stringify(r.rows), JSON.stringify(recount(r.rows)), r.teacher]
    );
  }

  for (const l of leaves) {
    const u = USERS.find((x) => x.roll === l.roll);
    const applied = now - l.appliedAgo * DAY;
    const decided = l.status === 'Approved' || l.status === 'Rejected';
    await run(
      `INSERT INTO leaves (id, type, student_id, student_name, applied, applied_date, applied_time, start_date, end_date,
                           reason, cert, status, comment, decided_by, decided_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
      [l.id, l.type, l.roll, u.name, applied, iso(new Date(applied)), '10:15', l.start, l.end, l.reason, l.cert || '',
       l.status, l.comment || '', decided ? 'Dr. Neha Kapoor' : '', decided ? applied + DAY : null]
    );
  }
}
