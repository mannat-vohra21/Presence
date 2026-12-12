import useFetch from '../hooks/useFetch';
import EmptyState from './EmptyState';
import { fmtDate } from '../utils/format';

/* Public API (no key needed): upcoming public holidays in India. */
export const HOLIDAYS_URL = 'https://date.nager.at/api/v3/NextPublicHolidays/IN';

/* Whole days between today and a YYYY-MM-DD date. */
function daysLeft(iso) {
  const ms = new Date(iso + 'T00:00:00') - new Date(new Date().toDateString());
  return Math.round(ms / 86400000);
}

/* ============================================================
   UPCOMING HOLIDAYS — data comes from a REST API.
   Shows all four states: loading, error, empty, success.
   Helps students plan leaves around holidays.
   ============================================================ */
export default function HolidaysCard() {
  const { data, loading, error, retry } = useFetch(HOLIDAYS_URL);

  let body;
  if (loading) {
    body = (
      <div aria-busy="true" aria-label="Loading holidays">
        {[100, 85, 70, 90].map((w, i) => <div key={i} className="skeleton" style={{ width: w + '%' }}></div>)}
      </div>
    );
  } else if (error) {
    body = (
      <div className="callout danger" role="alert">
        <span>⚠️</span>
        <div>
          <b>Could not load holidays</b>
          <p style={{ margin: '4px 0 10px' }}>{error}</p>
          <button className="btn btn-outline btn-sm" onClick={retry}>Try again</button>
        </div>
      </div>
    );
  } else if (!data || data.length === 0) {
    body = <EmptyState icon="🗓" title="No upcoming holidays" text="Check again later." />;
  } else {
    body = (
      <div className="activity-feed">
        {data.slice(0, 4).map((h) => (
          <div className="activity-item" key={h.date + h.name}>
            <div className="activity-dot" style={{ background: 'var(--accent-soft)' }}>🗓</div>
            <div className="activity-text"><b>{h.name}</b><p>{fmtDate(h.date)}</p></div>
            <span className="badge">{daysLeft(h.date) === 0 ? 'Today' : 'in ' + daysLeft(h.date) + ' d'}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="glass-card card mb-24">
      <h3 style={{ marginBottom: '16px' }}>🗓 Upcoming Holidays</h3>
      {body}
    </div>
  );
}
