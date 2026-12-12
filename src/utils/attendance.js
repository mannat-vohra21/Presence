/* Attendance maths shared by dashboards, reports and the calculator. */

export const STATUS = ['p', 'a', 'd', 'm', 'l'];
export const STATUS_NAME = { p: 'Present', a: 'Absent', d: 'Duty Leave', m: 'Medical', l: 'Late' };

/* icon, soft background, colour, badge class, label */
export const STAT_UI = {
  p: ['✅', 'var(--success-soft)', 'var(--success)', 'present', 'Present'],
  a: ['🚫', 'var(--danger-soft)', 'var(--danger)', 'absent', 'Absent'],
  l: ['⏰', 'var(--warning-soft)', 'var(--warning)', 'late', 'Late'],
  d: ['🗂️', 'rgba(196,181,253,0.15)', '#c4b5fd', 'duty', 'Duty Leave'],
  m: ['🩺', 'var(--accent-soft)', 'var(--accent-2)', 'medical', 'Medical'],
};

export const EXPIRY_MS = 5 * 24 * 60 * 60 * 1000; // medical leave auto-expires after 5 days

/* Flatten every SUBMITTED register into one row per student per lecture. */
export function submittedRows(all) {
  const out = [];
  Object.keys(all || {}).forEach((k) => {
    const rec = all[k];
    if (!rec || rec.state !== 'submitted' || !rec.rows) return;
    Object.keys(rec.rows).forEach((roll) => {
      const r = rec.rows[roll];
      out.push({ roll, name: r.name, status: r.status, meta: rec.meta || {}, savedAt: rec.savedAt || 0, teacher: rec.teacher || '' });
    });
  });
  out.sort((a, b) =>
    ((a.meta.date || '') + ('0000000000000' + a.savedAt).slice(-13)) <
    ((b.meta.date || '') + ('0000000000000' + b.savedAt).slice(-13)) ? -1 : 1
  );
  return out;
}

export function tally(list) {
  const c = { p: 0, a: 0, d: 0, m: 0, l: 0 };
  list.forEach((x) => { if (c[x.status] !== undefined) c[x.status]++; });
  return c;
}

/* attended (P + Late) + DL + ML, divided by total classes */
export function pctOf(list) {
  if (!list.length) return 0;
  const c = tally(list);
  return ((c.p + c.l + c.d + c.m) / list.length) * 100;
}

/* Does a register row belong to the signed-in user? */
export function isMe(session, roll, name) {
  const s = session || {};
  return !!(
    (s.id && String(roll).toLowerCase() === s.id.toLowerCase()) ||
    (s.name && String(name).toLowerCase() === s.name.toLowerCase())
  );
}

/* Does a leave request belong to the signed-in user? */
export function isMine(session, r) {
  const s = session || {};
  return !!((s.id && r.studentId === s.id) || (!s.id && r.studentName === (s.name || '')));
}

/* Per-student percentage across all submitted lectures. */
export function perStudent(list) {
  const map = {};
  list.forEach((r) => {
    (map[r.roll] = map[r.roll] || { roll: r.roll, name: r.name, recs: [] }).recs.push(r);
  });
  return Object.keys(map).map((k) => {
    map[k].pct = pctOf(map[k].recs);
    return map[k];
  });
}
