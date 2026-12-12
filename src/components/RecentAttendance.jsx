import FItem from './FItem';
import EmptyState from './EmptyState';
import { RECENT_ATTENDANCE_DEMO } from '../data/content';
import { STAT_UI } from '../utils/attendance';
import { fmtDate, today } from '../utils/format';

/* Last 3 submitted records of the signed-in student (demo list until there are any). */
export default function RecentAttendance({ recs, empty }) {
  /* signed-in student with no records yet */
  if (empty) {
    return <EmptyState icon="📚" title="No attendance yet" text="Your classes will show up here once a teacher submits attendance." />;
  }

  const items = recs && recs.length
    ? recs.slice(-3).reverse().map((r) => {
        const u = STAT_UI[r.status] || STAT_UI.p;
        const when = r.meta.date === today() ? 'Today' : (r.meta.date ? fmtDate(r.meta.date) : '');
        return { icon: u[0], bg: u[1], color: u[2], subject: r.meta.subject || '', meta: (r.meta.lecture || '') + ' · ' + when, badge: u[3], badgeText: u[4] };
      })
    : RECENT_ATTENDANCE_DEMO;

  return (
    <div className="activity-feed">
      {items.map((it, i) => (
        <FItem key={i} className="activity-item" text={[it.icon, it.subject, it.meta, it.badgeText].join(' ')}>
          <div className="activity-dot" style={{ background: it.bg, color: it.color }}>{it.icon}</div>
          <div className="activity-text"><b>{it.subject}</b><p>{it.meta}</p></div>
          <span className={'badge ' + it.badge}>{it.badgeText}</span>
        </FItem>
      ))}
    </div>
  );
}
