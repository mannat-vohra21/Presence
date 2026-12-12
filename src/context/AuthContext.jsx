import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { KEY, load, save } from '../utils/storage';

/* ============================================================
   AUTH CONTEXT — localStorage only, no backend.
   "Accounts" are plain JSON objects saved to localStorage to
   simulate registration and login.
   ============================================================ */

/* ---------- storage functions (swap for real API calls later) ---------- */
function getUsers() {
  const users = load(KEY.users, []);
  return Array.isArray(users) ? users : [];
}
function saveUsers(users) {
  save(KEY.users, users);
}
function findUser(email) {
  const e = (email || '').trim().toLowerCase();
  return getUsers().filter((u) => u.email.toLowerCase() === e)[0] || null;
}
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

// Seed two demo accounts (one per role) so sign-in can be tried immediately.
function seedUsers() {
  if (getUsers().length === 0) {
    saveUsers([
      { name: 'John', id: 'EMP1001', email: 'john@gmail.com', password: '123456', role: 'teacher' },
      { name: 'Riya', id: '21CS114', email: 'riya@gmail.com', password: '123456', role: 'student' },
    ]);
  }
}

/* ============================================================
   JAVASCRIPT PROMISES — the "fake server" behind sign in / sign up
   (Topic 4: Promise)
   ------------------------------------------------------------
   A Promise says: "I don't have the answer yet, but I'll either
   RESOLVE with it or REJECT with an error later."

     pending -> fulfilled (resolve)
             -> rejected  (reject)

   wait(ms)          resolves after a delay
   serverLogin()     resolves with the user, or rejects with an error
   serverSignup()    same idea for creating an account
   .then() / .catch() / .finally() and Promise.all() are used by the
   Login and Signup pages.
   ============================================================ */
export const SERVER_DELAY = 650; // pretend network time (ms)
export const MIN_SPINNER = 500;  // spinner stays visible at least this long

export function wait(ms) {
  return new Promise((resolve) => { setTimeout(resolve, ms); });
}

function serverLogin(email, pass) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const user = findUser(email);
      if (!user || user.password !== pass) reject(new Error('Incorrect email or password.'));
      else resolve(user);
    }, SERVER_DELAY);
  });
}

function serverSignup(data) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (!data.id) { reject(new Error('Please enter your Roll No. / Employee ID.')); return; }
      if (!data.role) { reject(new Error('Please select whether you are registering as a Student or Teacher.')); return; }
      if (data.pass !== data.confirm) { reject(new Error('Passwords do not match.')); return; }
      if (findUser(data.email)) { reject(new Error('An account with this email already exists.')); return; }
      const idTaken = getUsers().some((u) => (u.id || '').toLowerCase() === data.id.toLowerCase());
      if (idTaken) { reject(new Error('That Roll No. / Employee ID is already registered.')); return; }

      const users = getUsers();
      const newUser = { name: data.name, id: data.id, email: data.email, password: data.pass, role: data.role };
      users.push(newUser);
      saveUsers(users);
      resolve(newUser);
    }, SERVER_DELAY);
  });
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [users, setUsers] = useState(() => { seedUsers(); return getUsers(); });
  const [session, setSessionState] = useState(() => readSession());

  // Keep the users list fresh if another tab registers someone.
  useEffect(() => {
    const onStorage = () => setUsers(getUsers());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setSession = useCallback((user, remember) => {
    writeSession(user, remember);
    setSessionState(readSession());
  }, []);

  const clearSession = useCallback(() => {
    removeSession();
    setSessionState(null);
  }, []);

  const login = useCallback((email, pass) => serverLogin(email, pass), []);

  const signup = useCallback(
    (data) => serverSignup(data).then((user) => { setUsers(getUsers()); return user; }),
    []
  );

  /* Settings → Account / Security */
  const updateUsers = useCallback((nextUsers) => {
    saveUsers(nextUsers);
    setUsers(getUsers());
  }, []);

  const value = {
    session,
    role: (session && session.role) || null,
    users,
    getUsers,
    login,
    signup,
    setSession,
    clearSession,
    updateUsers,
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
