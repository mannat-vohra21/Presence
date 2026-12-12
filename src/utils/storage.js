/* ============================================================
   LOCAL STORAGE — every key the app persists, plus safe helpers.
   (Topic 6: Local Storage)
   ============================================================ */

export const KEY = {
  users: 'am_users',
  session: 'am_session',
  theme: 'presence-theme',
  attendance: 'presence-attendance',
  leaves: 'presence-leaves',
  decisions: 'presence-leave-decisions',
  calc: 'presence-calc',
  seen: 'presence-notif-seen',
  settings: 'presence-settings',
  lang: 'presence-lang',
};

/* Read JSON from localStorage, falling back when missing or broken. */
export function load(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch (e) {
    return fallback;
  }
}

/* Write JSON to localStorage (silently ignores private-mode errors). */
export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) { /* ignore */ }
}

export function remove(key) {
  try {
    localStorage.removeItem(key);
  } catch (e) { /* ignore */ }
}

export function getRaw(key) {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    return null;
  }
}

export function setRaw(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (e) { /* ignore */ }
}
