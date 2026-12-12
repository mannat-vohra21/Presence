/* Friendly message shown when there is nothing to list yet. */
export default function EmptyState({ icon = '📭', title, text }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <b>{title}</b>
      {text && <p>{text}</p>}
    </div>
  );
}
