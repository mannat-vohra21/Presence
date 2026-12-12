/* Date / number formatting helpers (same output as the original script). */

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function d2(n) {
  return (n < 10 ? '0' : '') + n;
}

export function today() {
  const n = new Date();
  return n.getFullYear() + '-' + d2(n.getMonth() + 1) + '-' + d2(n.getDate());
}

export function fmtDate(iso) {
  const d = new Date(iso + 'T00:00:00');
  return d2(d.getDate()) + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
}

export function fmtRange(a, b) {
  const x = new Date(a + 'T00:00:00');
  const y = new Date(b + 'T00:00:00');
  if (a === b) return d2(x.getDate()) + ' ' + MONTHS[x.getMonth()];
  if (x.getMonth() === y.getMonth() && x.getFullYear() === y.getFullYear()) {
    return d2(x.getDate()) + '–' + d2(y.getDate()) + ' ' + MONTHS[y.getMonth()];
  }
  return d2(x.getDate()) + ' ' + MONTHS[x.getMonth()] + ' – ' + d2(y.getDate()) + ' ' + MONTHS[y.getMonth()];
}

export function fmtPct(n) {
  return (Math.round(n * 10) / 10).toFixed(1) + '%';
}

export function initialsOf(name) {
  return (name || '')
    .trim()
    .split(/\s+/)
    .map((p) => p.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();
}
