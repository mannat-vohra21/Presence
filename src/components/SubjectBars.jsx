import { pctOf } from '../utils/attendance';

/* Demo values are replaced by real register data for every subject
   that has submitted records. Returns [{ name, value, cls, width }]. */
export function subjectBarData(subjects, recs) {
  return subjects.map((s) => {
    const sub = (recs || []).filter((r) => r.meta.subject === s.name);
    if (!sub.length) return { name: s.name, value: s.pct, cls: s.cls, width: s.pct + '%' };
    const pct = pctOf(sub);
    return {
      name: s.name,
      value: Math.round(pct),
      cls: pct >= 90 ? 'green' : pct < 75 ? 'red' : '',
      width: Math.min(pct, 100) + '%',
    };
  });
}

export default function SubjectBars({ bars }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {bars.map((b) => (
        <div key={b.name}>
          <div className="flex" style={{ justifyContent: 'space-between', fontSize: '13.5px', marginBottom: '6px' }}>
            <span>{b.name}</span><b>{b.value + '%'}</b>
          </div>
          <div className={'progress-bar' + (b.cls ? ' ' + b.cls : '')}><span style={{ width: b.width }}></span></div>
        </div>
      ))}
    </div>
  );
}
