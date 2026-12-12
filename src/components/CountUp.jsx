import { useEffect, useState } from 'react';
import { useRouter } from '../context/RouterContext';

/* ============================================================
   COUNT-UP NUMBER — goes from 0 to `value` in about 1 second.
   Runs again every time you open a page (navCount changes).
   ============================================================ */
export default function CountUp({ value, decimals = 0, suffix = '' }) {
  const { navCount } = useRouter();
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const steps = 30;          // 30 small jumps
    let step = 0;
    const timer = setInterval(() => {
      step++;
      setShown((value * step) / steps);
      if (step === steps) clearInterval(timer);
    }, 30);                    // 30 × 30ms ≈ 1 second
    return () => clearInterval(timer); // cleanup when value/page changes
  }, [value, navCount]);

  return <>{shown.toFixed(decimals) + suffix}</>;
}

/* "94.1%" -> <CountUp value={94.1} decimals={1} suffix="%" />
   Anything that is not a plain number is returned unchanged. */
export function animateText(text) {
  const m = /^(\d+(?:\.(\d+))?)(%?)$/.exec(String(text));
  if (!m) return text;
  return <CountUp value={parseFloat(m[1])} decimals={m[2] ? m[2].length : 0} suffix={m[3]} />;
}
