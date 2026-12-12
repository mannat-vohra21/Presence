import { createContext, useCallback, useContext, useEffect, useState } from 'react';

/* ============================================================
   ROUTER CONTEXT — the single-page navigation.
   Every page is always mounted (so typed values survive page
   switches, as before) and only the active one is displayed.
   ============================================================ */
export const PAGE_KEYS = ['home', 'teacher', 'student', 'medical', 'attendance', 'reports', 'settings', 'signup', 'login', 'duty-leave'];

/* "pages/student.html#calculator" -> "student", "../index.html" -> "home" */
export function resolvePageKey(href) {
  if (!href) return null;
  let clean = href.split('#')[0];
  clean = clean.replace(/^(\.\.\/)+/, '').replace(/^pages\//, '');
  clean = clean.replace(/\.html$/, '');
  if (clean === '' || clean === 'index') clean = 'home';
  return clean;
}

const RouterContext = createContext(null);

export function RouterProvider({ children }) {
  const [route, setRoute] = useState({ page: 'home', anchor: null, count: 0 });

  const navigate = useCallback((page, anchor = null) => {
    if (!PAGE_KEYS.includes(page)) return;
    setRoute((r) => ({ page, anchor, count: r.count + 1 }));
  }, []);

  // After each navigation: scroll to the anchor, or to the top.
  useEffect(() => {
    if (route.anchor) {
      const t = setTimeout(() => {
        const el = document.getElementById(route.anchor);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 30);
      return () => clearTimeout(t);
    }
    window.scrollTo(0, 0);
  }, [route]);

  return (
    <RouterContext.Provider value={{ page: route.page, navCount: route.count, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  return useContext(RouterContext);
}
