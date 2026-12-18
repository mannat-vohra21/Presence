/* ============================================================
   LEAVE RULES — shared by the API and the seed data.
   ============================================================ */

export const EXPIRY_MS = 5 * 24 * 60 * 60 * 1000; // pending medical leave expires after 5 days

/* When the dean APPROVES a leave, every "Absent" mark the student got in
   that date range becomes "Medical" (m) or "Duty Leave" (d). Both count as
   attended in pctOf(), so the student's percentage goes up automatically.
   Takes register objects, changes them in place, returns the ones it changed. */
export function convertAbsences(registers, leave) {
  const code = leave.type === 'medical' ? 'm' : 'd';
  const changed = [];
  registers.forEach((reg) => {
    const date = reg.meta && reg.meta.date;
    if (!date || date < leave.start || date > leave.end) return;
    const row = reg.rows[leave.studentId];
    if (!row || row.status !== 'a') return;
    row.status = code;
    reg.counts = recount(reg.rows);
    changed.push(reg);
  });
  return changed;
}

export function recount(rows) {
  const c = { p: 0, a: 0, d: 0, m: 0, l: 0 };
  Object.values(rows).forEach((r) => { if (c[r.status] !== undefined) c[r.status]++; });
  return c;
}
