/* ============================================================
   CONFETTI — 80 small coloured squares fall from the top of the
   screen and are removed after 3 seconds. Plain DOM, no library.
   Skipped for people who turned on "reduce motion".
   ============================================================ */
const COLORS = ['#8677F0', '#6FCB8E', '#FACC15', '#FF7A66', '#60A5FA'];

export default function confetti() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const box = document.createElement('div');
  box.className = 'confetti-box';

  for (let i = 0; i < 80; i++) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.left = Math.random() * 100 + 'vw';
    piece.style.background = COLORS[i % COLORS.length];
    piece.style.animationDelay = Math.random() * 0.6 + 's';
    piece.style.animationDuration = 2 + Math.random() * 1.2 + 's';
    box.appendChild(piece);
  }

  document.body.appendChild(box);
  setTimeout(() => box.remove(), 3500);
}
