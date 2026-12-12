import { useEffect, useState } from 'react';
import Link from './Link';
import Brand from './Brand';
import useLogout from './useLogout';
import { NAV_LINKS } from '../data/content';
import { useAuth } from '../context/AuthContext';
import { resolvePageKey, useRouter } from '../context/RouterContext';
import { useTheme } from '../context/ThemeContext';

export default function Navbar() {
  const { role } = useAuth();
  const { page, navCount } = useRouter();
  const { pulse, toggleTheme } = useTheme();
  const logout = useLogout();
  const [open, setOpen] = useState(false);

  // Any page switch closes the mobile menu.
  useEffect(() => { setOpen(false); }, [navCount]);

  // public links when signed out, the role's links when signed in
  const shown = (roles) => {
    const list = roles.split(' ');
    return role ? list.indexOf(role) !== -1 : list.indexOf('public') !== -1;
  };

  return (
    <header className={'site-nav' + (open ? ' nav-open' : '')}>
      <div className="nav-inner">
        <Link href="index.html" className="nav-brand"><Brand textClass="txt" /></Link>
        <nav className="nav-links" aria-label="Primary">
          {NAV_LINKS.map((l, i) => (
            <Link
              key={i}
              href={l.href}
              data-nav-role={l.roles}
              className={resolvePageKey(l.href) === page ? 'active' : undefined}
              style={shown(l.roles) ? undefined : { display: 'none' }}
            >
              {l.label}
            </Link>
          ))}
          <a
            href="index.html"
            className="js-logout"
            data-home="index.html"
            data-nav-role="student teacher"
            style={shown('student teacher') ? undefined : { display: 'none' }}
            onClick={logout}
          >
            Logout
          </a>
        </nav>
        <div className="nav-actions">
          <button
            className={'theme-toggle' + (pulse > 0 ? ' pulsing' : '')}
            id="themeToggle"
            aria-label="Toggle dark / light theme"
            onClick={toggleTheme}
          >
            {/* new key on every click restarts the glow animation */}
            <span className="theme-toggle-glow" key={pulse}></span>
            <svg viewBox="0 0 24 24" fill="none">
              <circle className="sun-core" cx="12" cy="12" r="5" />
              <path className="moon" d="M15.2 4.6a7.8 7.8 0 100 14.8A6.3 6.3 0 0115.2 4.6z" />
            </svg>
          </button>
          <span className="nav-divider" aria-hidden="true" style={role ? { display: 'none' } : undefined}></span>
          <div className="nav-auth" style={role ? { display: 'none' } : undefined}>
            <Link href="pages/login.html" className="btn btn-ghost btn-sm nav-auth-btn nav-auth-signin">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><polyline points="10 17 15 12 10 7" /><line x1="15" y1="12" x2="3" y2="12" /></svg>
              <span>Sign In</span>
            </Link>
            <Link href="pages/signup.html" className="btn btn-primary btn-sm nav-auth-btn nav-auth-signup">
              <span>Sign Up</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            </Link>
          </div>
          <button
            className="nav-toggle"
            aria-label="Toggle navigation"
            aria-expanded={open ? 'true' : 'false'}
            onClick={() => setOpen((o) => !o)}
          >
            <span></span><span></span><span></span>
          </button>
        </div>
      </div>
    </header>
  );
}
