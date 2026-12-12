import { LIMIT } from '../utils/insights';

/* ============================================================
   75% ALERT — shown at the top of the student dashboard.
   Red  : one or more subjects are below 75%.
   Green: every subject is safe.
   bars = output of subjectBarData() → [{ name, value }]
   ============================================================ */
export default function AttendanceAlert({ bars }) {
  const danger = bars.filter((b) => b.value < LIMIT);

  if (danger.length === 0) {
    return (
      <div className="callout safe" role="status">
        <span style={{ fontSize: '20px' }}>✅</span>
        <div>
          <b>All subjects are above {LIMIT}%.</b>
          <p style={{ margin: 0 }}>Great going — keep it up!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="callout danger" role="alert">
      <span style={{ fontSize: '20px' }}>⚠️</span>
      <div>
        <b>
          {danger.length === 1 ? '1 subject is' : danger.length + ' subjects are'} below {LIMIT}%
        </b>
        <p style={{ margin: 0 }}>
          {danger.map((b) => b.name + ' (' + b.value + '%)').join(', ')} — you may be detained.
          Attend the next classes or apply for leave if you were ill or on duty.
        </p>
      </div>
    </div>
  );
}
