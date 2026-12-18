/* ============================================================
   LOCAL STORAGE — what stays on this device, plus safe helpers.
   (Topic 6: Local Storage)
   Shared data (accounts, attendance, leaves, settings) now lives
   in the backend database; the browser keeps only per-device
   things: who is signed in, the theme, and the calculator inputs.
   ============================================================ */

export const KEY = {
  session: 'am_session',
  theme: 'presence-theme',
  calc: 'presence-calc',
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
