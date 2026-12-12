import { animateText } from './CountUp';

export default function StatCard({ icon, color, trend, value, label }) {
  return (
    <div className="glass-card stat-card">
      <div className="top-row">
        <div className={'ic-badge ' + color}>{icon}</div>
        {trend && <span className="trend up">{trend}</span>}
      </div>
      <div className="value">{animateText(value)}</div>
      <div className="label">{label}</div>
    </div>
  );
}
