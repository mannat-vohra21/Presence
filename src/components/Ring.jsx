import { useEffect, useState } from 'react';
import { useRouter } from '../context/RouterContext';
import { animateText } from './CountUp';

/* Circular progress ring (circumference 314).
   Starts empty and fills up each time the page opens. */
export default function Ring({ offset, cls, label, sub }) {
  const { navCount } = useRouter();
  const [shown, setShown] = useState('314'); // 314 = empty ring

  useEffect(() => {
    setShown('314');
    const t = setTimeout(() => setShown(offset), 60); // CSS transition animates the fill
    return () => clearTimeout(t);
  }, [offset, navCount]);

  return (
    <div className="ring-wrap">
      <svg width="120" height="120" viewBox="0 0 120 120">
        <circle className="ring-bg" cx="60" cy="60" r="50"></circle>
        <circle className={'ring-fg' + (cls ? ' ' + cls : '')} cx="60" cy="60" r="50" strokeDasharray="314" strokeDashoffset={shown}></circle>
      </svg>
      <div className="ring-label"><b>{animateText(label)}</b><span>{sub}</span></div>
    </div>
  );
}

export function ringOffset(pct) {
  return String(314 * (1 - Math.min(pct, 100) / 100));
}
