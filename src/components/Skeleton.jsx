import { useEffect, useState } from 'react';
import { useRouter } from '../context/RouterContext';

/* ============================================================
   SKELETON LOADING — grey shimmering bars shown for a moment
   while a page opens, then the real content appears.
   Usage: <Loadable lines={4}> …real content… </Loadable>
   ============================================================ */
export default function Loadable({ lines = 3, children }) {
  const { navCount } = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(t);
  }, [navCount]);

  if (!loading) return children;

  return (
    <div aria-busy="true" aria-label="Loading">
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="skeleton" style={{ width: 100 - (i % 3) * 15 + '%' }}></div>
      ))}
    </div>
  );
}
