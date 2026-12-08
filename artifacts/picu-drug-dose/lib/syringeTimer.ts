/**
 * Syringe Timer — pure maths for "how long will this syringe last".
 *
 * Given the syringe volume, how much has already run, and the current
 * pump rate, it returns the remaining volume, the time left, and the
 * estimated clock time the syringe finishes. It is an in-app estimate
 * only — no alarm is set and nothing runs in the background; the screen
 * says so in plain words.
 */

export interface SyringeInput {
  /** total volume in the syringe, mL */
  totalVolumeMl: number;
  /** volume already infused from this syringe, mL */
  infusedMl: number;
  /** current pump rate, mL/hr */
  rateMlPerHr: number;
  /** "now" as epoch milliseconds */
  nowMs: number;
}

export interface SyringeStatus {
  remainingMl: number;
  hoursLeft: number;
  finishMs: number;
  /** infused more than the syringe holds — inputs disagree */
  overRun: boolean;
}

export function syringeStatus(input: SyringeInput): SyringeStatus | null {
  const { totalVolumeMl, infusedMl, rateMlPerHr, nowMs } = input;
  if (!Number.isFinite(totalVolumeMl) || totalVolumeMl <= 0) return null;
  if (!Number.isFinite(infusedMl) || infusedMl < 0) return null;
  if (!Number.isFinite(rateMlPerHr) || rateMlPerHr <= 0) return null;
  if (!Number.isFinite(nowMs)) return null;
  const remainingMl = Math.max(totalVolumeMl - infusedMl, 0);
  const hoursLeft = remainingMl / rateMlPerHr;
  return {
    remainingMl,
    hoursLeft,
    finishMs: nowMs + hoursLeft * 3_600_000,
    overRun: infusedMl > totalVolumeMl,
  };
}

/** "3 h 20 min" / "45 min" / "0 min" — for display. */
export function formatDuration(hours: number): string {
  if (!Number.isFinite(hours) || hours <= 0) return "0 min";
  const totalMin = Math.round(hours * 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

/** "14:35" 24-hour clock for the estimated finish time. */
export function formatClock(ms: number): string {
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}
