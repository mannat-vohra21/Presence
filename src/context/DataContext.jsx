import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { today } from '../utils/format';
import { isMe, isMine, submittedRows } from '../utils/attendance';
import { api } from '../utils/api';
import { useAuth } from './AuthContext';
import { useRouter } from './RouterContext';
import { useToast } from './ToastContext';

/* ============================================================
   DATA CONTEXT — everything now lives in the backend database:
   attendance registers, medical / duty leaves, decisions on the
   demo leave cards, notification "seen" marker, settings.
   GET /api/data returns it all in one request. It is re-read on
   every page switch and whenever the window gets focus (so a
   dean's decision shows up for the student without a reload).
   The server only sends what this user may see.
   ============================================================ */
const DataContext = createContext(null);

const EMPTY = { attendance: {}, leaves: [], decisions: {}, seen: '', settings: {}, lang: null };

export function DataProvider({ children }) {
  const { session, isDean } = useAuth();
  const { navCount } = useRouter();
  const toast = useToast();
  const [data, setData] = useState(EMPTY);

  const reload = useCallback(() => {
    if (!session) { setData(EMPTY); return Promise.resolve(); }
    return api('GET', '/api/data')
      .then((d) => setData(d))
      .catch((err) => { if (err.status !== 401) toast(err.message, 'error'); });
  }, [session, toast]);

  // Sign-in / page switch -> refresh.
  useEffect(() => { reload(); }, [navCount, reload]);

  // Back to this window (e.g. after approving in another one) -> refresh.
  useEffect(() => {
    window.addEventListener('focus', reload);
    return () => window.removeEventListener('focus', reload);
  }, [reload]);

  /* A failed save shows the server's message and re-syncs the screen (resolves to null). */
  const failed = useCallback((err) => { toast(err.message, 'error'); reload(); return null; }, [toast, reload]);

  /* ---------- attendance ---------- */
  const saveRegisterRecord = useCallback((key, record) => {
    setData((d) => ({ ...d, attendance: { ...d.attendance, [key]: record } }));   // show it straight away
    return api('POST', '/api/registers', { key, record })
      .then((saved) => setData((d) => ({ ...d, attendance: { ...d.attendance, [key]: saved } })))
      .catch(failed);
  }, [failed]);

  /* ---------- leaves ---------- */
  // fields: { start, end, reason, cert?, certData? } -> Promise of the saved request
  const addLeave = useCallback((type, fields) =>
    api('POST', '/api/leaves', { type, ...fields, clientDate: today() })
      .then((r) => { setData((d) => ({ ...d, leaves: d.leaves.concat(r) })); return r; }),
  []);

  // Dean only (the server refuses everyone else). Resolves with { ..., converted }, or null on failure.
  const decideLeave = useCallback((id, status, comment) =>
    api('PATCH', '/api/leaves/' + encodeURIComponent(id), { status, comment })
      .then((r) => { reload(); return r; })
      .catch(failed),
  [reload, failed]);
  // (addLeave above rejects instead, so the form can keep what the student typed)

  /* decisions on the built-in demo cards, keyed by student name */
  const decideStatic = useCallback((name, status) => {
    setData((d) => ({ ...d, decisions: { ...d.decisions, [name]: status } }));
    return api('PUT', '/api/decisions/' + encodeURIComponent(name), { status }).catch(failed);
  }, [failed]);

  /* ---------- settings ---------- */
  const saveSetting = useCallback((index, checked) => {
    const settings = { ...data.settings, [index]: checked };
    setData((d) => ({ ...d, settings }));
    return api('PUT', '/api/settings', { settings }).catch(failed);
  }, [data.settings, failed]);

  const saveLang = useCallback((index) => {
    setData((d) => ({ ...d, lang: index }));
    return api('PUT', '/api/settings', { lang: index }).catch(failed);
  }, [failed]);

  /* ---------- derived ---------- */
  const submitted = useMemo(() => submittedRows(data.attendance), [data.attendance]);
  const studentRecs = useMemo(
    () => submitted.filter((r) => isMe(session, r.roll, r.name)),
    [submitted, session]
  );
  const myLeaves = useMemo(() => data.leaves.filter((r) => isMine(session, r)), [data.leaves, session]);

  /* ---------- notifications ---------- */
  const notifIds = useMemo(() => {
    const role = session && session.role;
    if (isDean) return data.leaves.filter((r) => r.status === 'Pending').map((r) => r.id);
    if (role === 'student') return myLeaves.filter((r) => r.status !== 'Pending').map((r) => r.id + r.status);
    return [];
  }, [session, isDean, data.leaves, myLeaves]);

  const sig = notifIds.join(',');
  const hasUnseen = !!sig && sig !== data.seen;

  const markSeen = useCallback(() => {
    setData((d) => ({ ...d, seen: sig }));
    if (session) api('PUT', '/api/settings', { seen: sig }).catch(() => {});
  }, [sig, session]);

  const value = {
    ...data,
    submitted,
    studentRecs,
    myLeaves,
    notifIds,
    hasUnseen,
    markSeen,
    reload,
    saveRegisterRecord,
    addLeave,
    decideLeave,
    decideStatic,
    saveSetting,
    saveLang,
  };
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  return useContext(DataContext);
}
