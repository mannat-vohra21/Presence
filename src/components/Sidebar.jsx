import Link from './Link';
import useRoleStyle from './useRoleStyle';

/* groups: [{ title, links: [{ href, ic, label, active?, role?, to? }] }] */
export default function Sidebar({ label, groups }) {
  const roleStyle = useRoleStyle();
  return (
    <aside className="sidebar" aria-label={label}>
      {groups.map((g) => (
        <div className="sidebar-group" key={g.title}>
          <h6>{g.title}</h6>
          {g.links.map((l, i) => (
            <Link
              key={i}
              href={l.href}
              to={l.to}
              className={l.active ? 'active' : undefined}
              data-view-role={l.role}
              style={l.role ? roleStyle(l.role) : undefined}
            >
              <span className="ic">{l.ic}</span>{l.label}
            </Link>
          ))}
        </div>
      ))}
    </aside>
  );
}
