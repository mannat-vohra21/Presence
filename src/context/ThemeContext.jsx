import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { KEY, getRaw, remove, setRaw } from '../utils/storage';

/* ============================================================
   THEME CONTEXT — dark / light / system.
   index.html applies the saved theme before first paint; this
   context keeps <html data-theme> and localStorage in sync.
   ============================================================ */
const ThemeContext = createContext(null);

function systemTheme() {
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute('data-theme') || 'dark');
  // What the user explicitly saved: 'dark' | 'light' | null (= follow system)
  const [pref, setPref] = useState(() => getRaw(KEY.theme));
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Another tab may change the saved preference.
  useEffect(() => {
    const onStorage = () => setPref(getRaw(KEY.theme));
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  /* Nav sun/moon button */
  const toggleTheme = useCallback(() => {
    const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    setTheme(next);
    setRaw(KEY.theme, next);
    setPref(next);
    setPulse((n) => n + 1); // restarts the glow animation
  }, []);

  /* Settings page radios: 'dark' | 'light' | 'system' */
  const applyTheme = useCallback((v) => {
    if (v === 'system') {
      remove(KEY.theme);
      setPref(null);
      setTheme(systemTheme());
    } else {
      setRaw(KEY.theme, v);
      setPref(v);
      setTheme(v);
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, pref, pulse, toggleTheme, applyTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
