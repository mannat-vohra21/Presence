import { useEffect, useRef, useState } from 'react';
import AppShell from '../components/AppShell';
import useLogout from '../components/useLogout';
import { LANG_CODES, LANGUAGES, SETTINGS_NAV, SETTINGS_NAV_ICONS, SETTINGS_TOGGLES, THEME_OPTIONS, sharedSidebar } from '../data/content';
import { useAuth, useMe } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useRouter } from '../context/RouterContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { KEY, getRaw } from '../utils/storage';

const rowStyle = { justifyContent: 'space-between', alignItems: 'center', padding: '12px 0' };

function Toggle({ index, last, topBorder }) {
  const { settings, saveSetting } = useData();
  const toast = useToast();
  const t = SETTINGS_TOGGLES[index];
  const checked = settings[index] !== undefined ? settings[index] : t.on;
  const style = { ...rowStyle };
  if (!last && !topBorder) style.borderBottom = '1px solid var(--border)';
  if (topBorder) style.borderTop = '1px solid var(--border)';
  return (
    <div className="flex" style={style}>
      <div><b style={{ fontSize: '14px' }}>{t.title}</b><p className="text-dim" style={{ fontSize: '12.5px' }}>{t.text}</p></div>
      <label className="toggle-switch">
        <input type="checkbox" checked={checked} onChange={(e) => { saveSetting(index, e.target.checked); toast('Setting saved.'); }} />
        <span className="track"></span>
      </label>
    </div>
  );
}

export default function Settings() {
  const { session, getUsers, updateUsers, setSession } = useAuth();
  const me = useMe();
  const { lang, saveLang } = useData();
  const { navCount } = useRouter();
  const { pref, applyTheme } = useTheme();
  const toast = useToast();
  const logout = useLogout();

  const [activeNav, setActiveNav] = useState('Theme');
  const panels = useRef({});

  const [accName, setAccName] = useState('Anya Kapoor');
  const [accEmail, setAccEmail] = useState('anya.kapoor@institute.edu');
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');

  // Account fields show the signed-in user (refreshed on every page switch).
  useEffect(() => {
    if (session && session.name) setAccName(session.name);
    if (session && session.email) setAccEmail(session.email);
  }, [session, navCount]);

  const themeIdx = pref === 'dark' ? 0 : pref === 'light' ? 1 : 2;

  function goTo(key) {
    setActiveNav(key);
    const panel = panels.current[key];
    if (panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function onLang(e) {
    const i = e.target.selectedIndex;
    saveLang(i);
    document.documentElement.setAttribute('lang', LANG_CODES[i] || 'en');
    toast('Language preference saved.', 'ok');
  }

  function updateAccount() {
    if (!me.email) { toast('Sign in first.', 'error'); return; }
    const name = accName.trim();
    const email = accEmail.trim();
    if (!name) { toast('Name cannot be empty.', 'error'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast('Enter a valid email address.', 'error'); return; }
    const users = getUsers();
    if (email.toLowerCase() !== me.email.toLowerCase() && users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      toast('That email is already registered.', 'error'); return;
    }
    const user = users.filter((u) => u.email.toLowerCase() === me.email.toLowerCase())[0];
    if (!user) { toast('Account not found.', 'error'); return; }
    user.name = name;
    user.email = email;
    updateUsers(users);
    const remember = !!getRaw(KEY.session);
    setSession(user, remember);
    toast('Account updated.', 'ok');
  }

  function updatePassword() {
    if (!me.email) { toast('Sign in first.', 'error'); return; }
    const users = getUsers();
    const user = users.filter((u) => u.email.toLowerCase() === me.email.toLowerCase())[0];
    if (!user) { toast('Account not found.', 'error'); return; }
    if (curPass !== user.password) { toast('Current password is incorrect.', 'error'); return; }
    if (newPass.length < 6) { toast('New password must be at least 6 characters.', 'error'); return; }
    if (newPass === curPass) { toast('New password must be different.', 'error'); return; }
    user.password = newPass;
    updateUsers(users);
    setCurPass('');
    setNewPass('');
    toast('Password updated.', 'ok');
  }

  const panelRef = (key) => (el) => { panels.current[key] = el; };

  return (
    <AppShell
      sidebarLabel="Navigation"
      sidebar={sharedSidebar('settings.html')}
      placeholder="Search settings…"
      chip={{ initials: 'AK', name: 'Anya Kapoor', role: 'Admin' }}
    >
      <div className="page-wrap">
        <div className="breadcrumb">System <span className="active">/ Settings</span></div>
        <div className="page-head"><div><h1>Settings</h1><p>Manage your preferences, account and security.</p></div></div>

        <div className="grid-split-settings" style={{ alignItems: 'start' }}>
          {/* SETTINGS NAV */}
          <div className="glass-card card">
            <nav className="settings-nav" aria-label="Settings sections">
              {SETTINGS_NAV.map((k) => (
                <button key={k} className={activeNav === k ? 'active' : undefined} onClick={() => goTo(k)}>
                  {SETTINGS_NAV_ICONS[k]} {k}
                </button>
              ))}
              <button className="js-logout" data-home="../index.html" style={{ color: 'var(--danger)' }} onClick={logout}>🚪 Logout</button>
            </nav>
          </div>

          {/* SETTINGS PANELS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div className="glass-card card" ref={panelRef('Theme')}>
              <h3 style={{ marginBottom: '6px' }}>Theme</h3>
              <p className="text-dim mb-24" style={{ fontSize: '13.5px' }}>Choose how Presence looks on your device.</p>
              <div className="grid-3">
                {THEME_OPTIONS.map((t, i) => (
                  <label
                    key={t.label}
                    className="card text-center"
                    style={{ borderColor: i === themeIdx ? 'var(--accent)' : undefined, cursor: 'pointer' }}
                  >
                    <input
                      type="radio"
                      name="theme"
                      checked={i === themeIdx}
                      onChange={() => applyTheme(['dark', 'light', 'system'][i])}
                      style={{ display: 'none' }}
                    />
                    <div style={{ width: '100%', height: '60px', borderRadius: '10px', marginBottom: '10px', ...t.swatch }}></div>
                    {t.label}
                    {t.active && <> <span className="badge present" style={{ marginLeft: '6px' }}>Active</span></>}
                  </label>
                ))}
              </div>
            </div>

            <div className="glass-card card" ref={panelRef('Language')}>
              <h3 style={{ marginBottom: '18px' }}>Language</h3>
              <div className="field" style={{ maxWidth: '280px' }}>
                <label htmlFor="lang-select">Display language</label>
                <select id="lang-select" value={LANGUAGES[lang] || LANGUAGES[0]} onChange={onLang}>
                  {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
                </select>
              </div>
            </div>

            <div className="glass-card card" ref={panelRef('Notifications')}>
              <h3 style={{ marginBottom: '18px' }}>Notifications</h3>
              <Toggle index={0} />
              <Toggle index={1} />
              <Toggle index={2} last />
            </div>

            <div className="glass-card card" ref={panelRef('Account')}>
              <h3 style={{ marginBottom: '18px' }}>Account</h3>
              <div className="grid-2">
                <div className="field"><label htmlFor="acc-name">Full name</label><input type="text" id="acc-name" value={accName} onChange={(e) => setAccName(e.target.value)} /></div>
                <div className="field"><label htmlFor="acc-email">Email</label><input type="email" id="acc-email" value={accEmail} onChange={(e) => setAccEmail(e.target.value)} /></div>
              </div>
              <button className="btn btn-primary" onClick={updateAccount}>Save Changes</button>
            </div>

            <div className="glass-card card" ref={panelRef('Security')}>
              <h3 style={{ marginBottom: '18px' }}>Security</h3>
              <div className="grid-2 mb-24">
                <div className="field"><label htmlFor="cur-pass">Current password</label><input type="password" id="cur-pass" placeholder="••••••••" value={curPass} onChange={(e) => setCurPass(e.target.value)} /></div>
                <div className="field"><label htmlFor="new-pass">New password</label><input type="password" id="new-pass" placeholder="••••••••" value={newPass} onChange={(e) => setNewPass(e.target.value)} /></div>
              </div>
              <Toggle index={3} topBorder />
              <button className="btn btn-outline mt-24" onClick={updatePassword}>Update Password</button>
            </div>

            <div className="glass-card card" style={{ borderColor: 'rgba(239,68,68,0.35)' }}>
              <h3 style={{ marginBottom: '6px', color: 'var(--danger)' }}>Logout</h3>
              <p className="text-dim mb-24" style={{ fontSize: '13.5px' }}>End your current session on this device.</p>
              <a href="../index.html" className="btn btn-danger js-logout" data-home="../index.html" onClick={logout}>Logout Now</a>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
