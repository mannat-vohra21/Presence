import { useMemo, useState } from 'react';
import { LIMIT, canMiss, classesNeeded, demoPrediction, predictionFromRecords, zoneOf } from '../utils/insights';
import { fmtPct } from '../utils/format';

/* ============================================================
   ATTENDANCE PREDICTION
   "If you keep attending the way you did in your last 10 classes,
    where will you end the semester?"
   ============================================================ */
export default function PredictionCard({ recs }) {
  const [remaining, setRemaining] = useState(30); // classes left in the semester

  /* useMemo: redo the maths only when records or the number of classes left change */
  const p = useMemo(
    () => (recs.length ? predictionFromRecords(recs, remaining) : demoPrediction(remaining)),
    [recs, remaining]
  );
  const zone = zoneOf(p.predicted);

  const trendUp = p.recentPct >= p.current;
  const trendText = trendUp ? '📈 Improving' : '📉 Dropping';

  const need = classesNeeded(p.attended, p.total);
  const miss = canMiss(p.attended, p.total);

  return (
    <div className="glass-card card">
      <h3 style={{ marginBottom: '6px' }}>🔮 Attendance Prediction</h3>
      <p className="text-dim" style={{ fontSize: '13px', marginBottom: '18px' }}>
        Based on your last {p.recentCount} classes. If you continue like this…
      </p>

      <div className="calc-result-row"><span>Current attendance</span><b>{fmtPct(p.current)}</b></div>
      <div className="calc-result-row"><span>Last {p.recentCount} classes</span><b>{fmtPct(p.recentPct)} · {trendText}</b></div>
      <div className="calc-result-row">
        <span>Classes left this semester</span>
        <input
          type="number"
          min="0"
          max="200"
          value={remaining}
          onChange={(e) => setRemaining(Math.max(0, Number(e.target.value) || 0))}
          aria-label="Classes left this semester"
          style={{ width: '80px', textAlign: 'right' }}
        />
      </div>
      <div className="calc-result-row"><span>Predicted end-semester attendance</span><b>{fmtPct(p.predicted)}</b></div>

      <div className="flex gap-12 mt-24" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <span className={'zone-tag ' + zone.cls}>{zone.text}</span>
        <span className="text-dim" style={{ fontSize: '13px' }}>
          {p.current >= LIMIT
            ? 'You can miss ' + miss + ' more class' + (miss === 1 ? '' : 'es') + ' and still stay at ' + LIMIT + '%.'
            : 'Attend the next ' + need + ' class' + (need === 1 ? '' : 'es') + ' in a row to get back to ' + LIMIT + '%.'}
        </span>
      </div>
    </div>
  );
}
