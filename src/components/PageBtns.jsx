import { useState } from 'react';

/* Pagination buttons: clicking a number marks it as current (visual only). */
export default function PageBtns({ labels }) {
  const [current, setCurrent] = useState(labels[0]);
  return (
    <div className="page-btns">
      {labels.map((l) => (
        <button
          key={l}
          className={l === current ? 'on' : undefined}
          onClick={() => { if (/^\d+$/.test(l)) setCurrent(l); }}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
