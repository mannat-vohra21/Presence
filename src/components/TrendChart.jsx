import { memo } from 'react';
import { pctOf } from '../utils/attendance';

/* ============================================================
   ATTENDANCE TREND — a line chart drawn with plain SVG.
   Each point = your overall % right after that class.
   The dashed line marks 75%. viewBox makes it resize on any screen.
   ============================================================ */
const DEMO = [100, 100, 96, 92, 93, 90, 86, 87, 84, 85, 82, 83];
const W = 300, H = 140, PAD = 10;

function TrendChart({ recs }) {
  /* running percentage after each of the last 12 classes */
  const points = recs.length
    ? recs.map((_, i) => pctOf(recs.slice(0, i + 1))).slice(-12)
    : DEMO;

  const min = 50; // y-axis: 50% at the bottom, 100% at the top
  const x = (i) => PAD + (i * (W - 2 * PAD)) / Math.max(points.length - 1, 1);
  const y = (v) => PAD + ((100 - Math.max(v, min)) * (H - 2 * PAD)) / (100 - min);

  const line = points.map((v, i) => x(i) + ',' + y(v)).join(' ');
  const last = points[points.length - 1];

  return (
    <div className="trend-chart">
      <svg viewBox={'0 0 ' + W + ' ' + H} role="img" aria-label={'Attendance trend, now ' + Math.round(last) + '%'}>
        <line x1={PAD} x2={W - PAD} y1={y(75)} y2={y(75)} className="trend-limit" />
        <text x={W - PAD} y={y(75) - 4} textAnchor="end" className="trend-label">75%</text>
        <polyline points={line} className={'trend-line' + (last < 75 ? ' red' : '')} />
        {points.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r="3" className={'trend-dot' + (v < 75 ? ' red' : '')} />
        ))}
      </svg>
      <p className="text-dim" style={{ fontSize: '12.5px', marginTop: '8px' }}>
        Your overall % after each of your last {points.length} classes{recs.length ? '' : ' (demo)'}.
      </p>
    </div>
  );
}

/* memo: skip re-drawing when `recs` has not changed */
export default memo(TrendChart);
