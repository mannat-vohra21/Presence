import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { KEY } from '../utils/storage';
import { api } from '../utils/api';

/* ============================================================
   AUTH CONTEXT — accounts live in the backend database
   (server/app.js). Passwords are hashed with bcrypt on the server;
   the browser only gets an httpOnly login cookie.

   Local Storage still remembers WHO is signed in (name, email,
   role, id — never the password) so the UI shows the right
   dashboard instantly; /api/auth/me then double-checks it.

   Roles: student · teacher · dean.
   The dean sees the same staff screens as a teacher (so `role`
   is reported as 'teacher' to the pages), but `isDean` is true
   and only the dean gets the Approve / Reject buttons for
   medical and duty leave — the server enforces the same rule.
   ============================================================ */

/* ---------- session cache in Local Storage / Session Storage ---------- */
function readSession() {
  try {
    const raw = localStorage.getItem(KEY.session) || sessionStorage.getItem(KEY.session);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}
function writeSession(user, remember) {
  const data = JSON.stringify({ name: user.name, email: user.email, role: user.role, id: user.id });
  try {
    if (remember) {
      localStorage.setItem(KEY.session, data);
      sessionStorage.removeItem(KEY.session);
    } else {
      sessionStorage.setItem(KEY.session, data);
      localStorage.removeItem(KEY.session);
    }
  } catch (e) { /* ignore */ }
}
function removeSession() {
  try {
    localStorage.removeItem(KEY.session);
    sessionStorage.removeItem(KEY.session);
  } catch (e) { /* ignore */ }
}

/* ============================================================
   JAVASCRIPT PROMISES (Topic 4: Promise)
   ------------------------------------------------------------
   A Promise says: "I don't have the answer yet, but I'll either
   RESOLVE with it or REJECT with an error later."

     pending -> fulfilled (resolve)
             -> rejected  (reject)

   wait(ms)          resolves after a delay
   login()/signup()  call the REAL server with fetch(), which
                     returns a Promise: resolves with the user, or
                     rejects with the server's error message
   .then() / .catch() / .finally() and Promise.all() are used by the
   Login and Signup pages.
   ============================================================ */
export const MIN_SPINNER = 500;  // spinner stays visible at least this long

export function wait(ms) {
  return new Promise((resolve) => { setTimeout(resolve, ms); });
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSessionState] = useState(() => readSession());
  const [users, setUsers] = useState([]);

  const setSession = useCallback((user, remember) => {
    writeSession(user, remember);
    setSessionState(readSession());
  }, []);

  const clearSession = useCallback(() => {
    api('POST', '/api/auth/logout').catch(() => {});
    removeSession();
    setSessionState(null);
    setUsers([]);
  }, []);

  // On load: is the login cookie still valid? Refresh the cached user, or sign out.
  useEffect(() => {
    if (!readSession()) return;
    api('GET', '/api/auth/me')
      .then((user) => setSession(user, !!localStorage.getItem(KEY.session)))
      .catch((err) => { if (err.status === 401) { removeSession(); setSessionState(null); } });
  }, [setSession]);

  // Staff need every account (the attendance register lists all students).
  const loadUsers = useCallback(() => {
    if (!readSession()) { setUsers([]); return Promise.resolve([]); }
    return api('GET', '/api/users').then((list) => { setUsers(list); return list; }).catch(() => []);
  }, []);
  useEffect(() => { loadUsers(); }, [session, loadUsers]);

  const login = useCallback(
    (email, pass, remember) => api('POST', '/api/auth/login', { email, password: pass, remember: !!remember }),
    []
  );

  const signup = useCallback((data) => api('POST', '/api/auth/signup', data), []);

  /* Settings → Account / Security */
  const updateAccount = useCallback(
    (name, email) =>
      api('PUT', '/api/auth/account', { name, email }).then((user) => {
        setSession(user, !!localStorage.getItem(KEY.session));
        return user;
      }),
    [setSession]
  );
  const updatePassword = useCallback((current, next) => api('PUT', '/api/auth/password', { current, next }), []);

  const realRole = (session && session.role) || null;
  const value = {
    session,
    role: realRole === 'dean' ? 'teacher' : realRole,   // which screens to show
    isDean: realRole === 'dean',                        // who may approve leave
    users,
    loadUsers,
    login,
    signup,
    setSession,
    clearSession,
    updateAccount,
    updatePassword,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

/* The signed-in user, with empty strings when signed out (like me()). */
export function useMe() {
  const { session } = useAuth();
  return {
    name: (session && session.name) || '',
    id: (session && session.id) || '',
    role: (session && session.role) || '',
    email: (session && session.email) || '',
  };
}
