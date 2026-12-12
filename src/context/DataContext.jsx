import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { KEY, load, save } from '../utils/storage';
import { today, d2 } from '../utils/format';
import { EXPIRY_MS, isMe, isMine, submittedRows } from '../utils/attendance';
import { useAuth } from './AuthContext';
import { useRouter } from './RouterContext';

/* ============================================================
   DATA CONTEXT — everything the app stores in localStorage:
   attendance registers, medical / duty leaves, decisions on the
   demo leave cards, notification "seen" marker, settings.
   Re-read from storage on every page switch and when another
   tab changes it (same as the original refreshAll()).
   ============================================================ */
const DataContext = createContext(null);

/* Medical leaves pending for more than 5 days become "Expired". */
function loadLeaves() {
  const list = load(KEY.leaves, []);
  const now = Date.now();
  let changed = false;
  list.forEach((r) => {
    if (r.type === 'medical' && r.status === 'Pending' && now - r.applied > EXPIRY_MS) {
      r.status = 'Expired';
      changed = true;
    }
  });
  if (changed) save(KEY.leaves, list);
  return list;
}

function readAll() {
  return {
    attendance: load(KEY.attendance, {}),
    leaves: loadLeaves(),
    decisions: load(KEY.decisions, {}),
    seen: load(KEY.seen, ''),
    settings: load(KEY.settings, {}),
    lang: load(KEY.lang, null),
  };
}

export function DataProvider({ children }) {
  const { session } = useAuth();
  const { navCount } = useRouter();
  const [data, setData] = useState(readAll);

  const reload = useCallback(() => setData(readAll()), []);

  // Page switch -> refresh (also expires old medical requests).
  useEffect(() => { reload(); }, [navCount, reload]);

  // Another tab wrote to localStorage -> refresh.
  useEffect(() => {
    window.addEventListener('storage', reload);
    return () => window.removeEventListener('storage', reload);
  }, [reload]);

  /* ---------- attendance ---------- */
  const saveRegisterRecord = useCallback((key, record) => {
    const all = load(KEY.attendance, {});
    all[key] = record;
    save(KEY.attendance, all);
    setData((d) => ({ ...d, attendance: all }));
  }, []);

  /* ---------- leaves ---------- */
  const addLeave = useCallback((type, fields) => {
    const s = session || {};
    const now = new Date();
    const list = load(KEY.leaves, []);
    const r = {
      id: type[0] + now.getTime(),
      type,
      studentId: s.id || '',
      studentName: s.name || '',
      applied: now.getTime(),
      appliedDate: today(),
      appliedTime: d2(now.getHours()) + ':' + d2(now.getMinutes()),
      start: fields.start,
      end: fields.end,
      reason: fields.reason,
      cert: fields.cert || '',
      status: 'Pending',
      comment: '',
    };
    list.push(r);
    save(KEY.leaves, list);
    setData((d) => ({ ...d, leaves: loadLeaves() }));
    return r;
  }, [session]);

  const decideLeave = useCallback((id, status, comment) => {
    const list = load(KEY.leaves, []);
    list.forEach((r) => {
      if (r.id === id) { r.status = status; r.comment = comment; }
    });
    save(KEY.leaves, list);
    setData((d) => ({ ...d, leaves: loadLeaves() }));
  }, []);

  /* decisions on the built-in demo cards, keyed by student name */
  const decideStatic = useCallback((name, status) => {
    const dec = load(KEY.decisions, {});
    dec[name] = status;
    save(KEY.decisions, dec);
    setData((d) => ({ ...d, decisions: dec }));
  }, []);

  /* ---------- settings ---------- */
  const saveSetting = useCallback((index, checked) => {
    const st = load(KEY.settings, {});
    st[index] = checked;
    save(KEY.settings, st);
    setData((d) => ({ ...d, settings: st }));
  }, []);

  const saveLang = useCallback((index) => {
    save(KEY.lang, index);
    setData((d) => ({ ...d, lang: index }));
  }, []);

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
    if (role === 'teacher') return data.leaves.filter((r) => r.status === 'Pending').map((r) => r.id);
    if (role === 'student') return myLeaves.filter((r) => r.status !== 'Pending').map((r) => r.id + r.status);
    return [];
  }, [session, data.leaves, myLeaves]);

  const sig = notifIds.join(',');
  const hasUnseen = !!sig && sig !== data.seen;

  const markSeen = useCallback(() => {
    save(KEY.seen, sig);
    setData((d) => ({ ...d, seen: sig }));
  }, [sig]);

  const value = {
    ...data,
    submitted,
    studentRecs,
    myLeaves,
    notifIds,
    hasUnseen,
    markSeen,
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
