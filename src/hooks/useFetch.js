import { useCallback, useEffect, useRef, useState } from 'react';

/* ============================================================
   useFetch — a small custom hook for calling a REST API.
   It gives the component 4 things to show:
     loading → request is running      → show skeleton
     error   → request failed          → show message + Retry
     data    → request worked          → show the list
     (empty array in data)             → show empty state
   Uses fetch + async/await. AbortController cancels the request
   if the component is removed before the answer comes back.
   ============================================================ */
export default function useFetch(url) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const [tries, setTries] = useState(0);   // changing this re-runs the request
  const controller = useRef(null);

  useEffect(() => {
    controller.current = new AbortController();

    async function load() {
      setState({ data: null, loading: true, error: '' });
      try {
        const res = await fetch(url, { signal: controller.current.signal });
        if (!res.ok) throw new Error('Server replied with status ' + res.status);
        const json = res.status === 204 ? [] : await res.json(); // 204 No Content = nothing to show (empty state)
        setState({ data: json, loading: false, error: '' });
      } catch (err) {
        if (err.name === 'AbortError') return; // cancelled on purpose, not an error
        setState({ data: null, loading: false, error: err.message || 'Something went wrong' });
      }
    }

    load();
    return () => controller.current.abort(); // cleanup
  }, [url, tries]);

  const retry = useCallback(() => setTries((n) => n + 1), []);

  return { ...state, retry };
}
