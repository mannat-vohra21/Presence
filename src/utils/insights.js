/* ============================================================
   INSIGHTS — simple maths behind the 75% alert and the prediction.
   "attended" always means Present + Late + Duty Leave + Medical,
   the same rule pctOf() uses.
   ============================================================ */
import { tally } from './attendance';

export const LIMIT = 75; // college rule: 75% minimum

/* How many classes are counted as attended in a list of records. */
export function attendedOf(list) {
  const c = tally(list);
  return c.p + c.l + c.d + c.m;
}

/* Classes you must attend in a row to reach 75%.
   (attended + x) / (total + x) >= 0.75   =>   x >= 3*total - 4*attended */
export function classesNeeded(attended, total) {
  return Math.max(0, Math.ceil(3 * total - 4 * attended));
}

/* Classes you can still miss and stay at or above 75%.
   attended / (total + y) >= 0.75   =>   y <= attended/0.75 - total */
export function canMiss(attended, total) {
  return Math.max(0, Math.floor(attended / 0.75 - total));
}

/* ------------------------------------------------------------
   PREDICTION (trend-based)
   1. Recent rate  = attendance in your last 10 classes.
   2. Assume you keep this recent habit for the remaining classes.
   3. Predicted %  = (attended + recentRate × remaining) / (total + remaining)
   ------------------------------------------------------------ */
export const RECENT_WINDOW = 10;

export function predict(attended, total, recentRate, remaining) {
  const finalAttended = attended + recentRate * remaining;
  return (finalAttended / (total + remaining)) * 100;
}

/* Builds all numbers the Prediction card needs from real records. */
export function predictionFromRecords(recs, remaining) {
  const total = recs.length;
  const attended = attendedOf(recs);
  const recent = recs.slice(-RECENT_WINDOW); // records are sorted oldest -> newest
  const recentRate = attendedOf(recent) / recent.length;
  return {
    total,
    attended,
    current: (attended / total) * 100,
    recentPct: recentRate * 100,
    recentCount: recent.length,
    predicted: predict(attended, total, recentRate, remaining),
  };
}

/* Demo numbers shown before any attendance is submitted. */
export function demoPrediction(remaining) {
  const total = 120, attended = 113, recentRate = 0.7;
  return {
    total,
    attended,
    current: (attended / total) * 100,
    recentPct: recentRate * 100,
    recentCount: RECENT_WINDOW,
    predicted: predict(attended, total, recentRate, remaining),
  };
}

/* green / yellow / red zone, same cut-offs as the calculator */
export function zoneOf(pct) {
  if (pct >= 85) return { cls: 'safe', text: '✅ Safe Zone' };
  if (pct >= LIMIT) return { cls: 'warn', text: '⚠ Warning Zone' };
  return { cls: 'danger', text: '🚫 Danger Zone' };
}
