/**
 * Epi interval change mid-code (reaudit-loop12-2 m4): changing
 * q3/q4/q5 must recompute the deadline from the anchor (code start
 * or last epi GIVEN), not keep waiting for the old interval's
 * deadline. If the new deadline is already past, epi is due now
 * and the next deadline advances by whole new intervals.
 */
export function recomputeEpiDeadline(
  anchorMs: number,
  intervalSec: number,
  nowMs: number,
): { deadlineMs: number; due: boolean } {
  const intervalMs = intervalSec * 1000;
  if (anchorMs <= 0 || intervalMs <= 0) return { deadlineMs: 0, due: false };
  const first = anchorMs + intervalMs;
  if (first > nowMs) return { deadlineMs: first, due: false };
  const missed = Math.floor((nowMs - first) / intervalMs) + 1;
  return { deadlineMs: first + missed * intervalMs, due: true };
}
