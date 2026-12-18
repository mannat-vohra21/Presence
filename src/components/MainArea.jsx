import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { TopSearchContext } from '../context/FilterContext';
import { initialsOf } from '../utils/format';

/* Top bar (search, notification bell, profile chip) + page body.
   `chip` holds the demo identity shown while nobody is signed in. */
export default function MainArea({ placeholder, chip, children }) {
  const [query, setQuery] = useState('');
  const { session } = useAuth();
  const { notifIds, hasUnseen, markSeen } = useData();
  const toast = useToast();

  const name = session ? session.name : chip.name;
  const ROLE_LABEL = { teacher: 'Teacher', dean: 'Dean', student: 'Student' };
  const roleLabel = session ? ROLE_LABEL[session.role] || 'Student' : chip.role;
  const initials = (session && initialsOf(session.name)) || chip.initials;

  function openNotifs() {
    const n = notifIds.length;
    const role = session && session.role;
    if (role === 'dean') toast(n ? 'You have ' + n + ' pending leave request' + (n > 1 ? 's' : '') + ' to review.' : 'No pending approvals.');
    else if (role === 'teacher') toast('Leave requests are approved by the Dean.');
    else if (role === 'student') toast(n ? n + ' of your leave request' + (n > 1 ? 's have' : ' has') + ' been decided.' : 'No new notifications.');
    else toast('No new notifications.');
    markSeen();
  }

  return (
    <div className="main-area">
      <div className="topbar">
        <div className="topbar-search">
          <span className="ic">🔍</span>
          <input type="text" placeholder={placeholder} value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="topbar-actions">
          <button className="icon-btn" aria-label="Notifications" onClick={openNotifs}>
            🔔<span className="dot" style={hasUnseen ? undefined : { display: 'none' }}></span>
          </button>
          <div className="profile-chip">
            <div className="avatar">{initials}</div>
            <div><div className="name">{name}</div><div className="role">{roleLabel}</div></div>
          </div>
        </div>
      </div>

      <TopSearchContext.Provider value={query.trim().toLowerCase()}>
        {children}
      </TopSearchContext.Provider>
    </div>
  );
}
