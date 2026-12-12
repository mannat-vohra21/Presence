import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/* ============================================================
   TOAST CONTEXT — the small bottom-right status message.
   toast(message, type)   type: 'ok' | 'error' | undefined (info)
   ============================================================ */
const ToastContext = createContext(() => {});

function Toast({ msg, type, onDone }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true));
    let removeTimer;
    const hideTimer = setTimeout(() => {
      setVisible(false);
      removeTimer = setTimeout(onDone, 250);
    }, 3000);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(hideTimer);
      clearTimeout(removeTimer);
    };
  }, [onDone]);

  const bg = type === 'error' ? '#dc2626' : type === 'ok' ? '#16a34a' : '#2563eb';
  const style = {
    position: 'fixed', right: 20, bottom: 20, zIndex: 99999, maxWidth: 320, padding: '12px 18px',
    borderRadius: 12, fontSize: 14, lineHeight: 1.4, color: '#fff', boxShadow: '0 10px 30px rgba(0,0,0,.35)',
    background: bg, opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(8px)',
    transition: 'opacity .2s,transform .2s',
  };
  return createPortal(
    <div id="presence-toast" role="status" style={style}>{msg}</div>,
    document.body
  );
}

export function ToastProvider({ children }) {
  const [current, setCurrent] = useState(null);

  const toast = useCallback((msg, type) => {
    // A new toast replaces the old one immediately (new key = fresh timers).
    setCurrent({ msg, type, id: Date.now() + Math.random() });
  }, []);
  const clear = useCallback(() => setCurrent(null), []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {current && <Toast key={current.id} msg={current.msg} type={current.type} onDone={clear} />}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
