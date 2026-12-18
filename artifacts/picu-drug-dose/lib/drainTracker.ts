/**
 * Chest-drain alert logic — pure, testable.
 *
 * The folder rule is a RATE IN A WINDOW, summed across ALL drains:
 *  - >=10 mL/kg in any rolling 60 min  -> call the surgeon (red)
 *  - >=5 mL/kg in any rolling 30 min   -> surgical review (amber)
 * "Any" means any window in the chart, not only the trailing hour
 * (reaudit2-2 W2): losses charted late (the UI allows backdating)
 * must still alert — 60+60 mL at 10 kg charted 90-100 min ago is a
 * red hour whenever it was written down. The worst window and when
 * it ended are reported so the UI can say "earlier window — confirm
 * the surgeon was informed" instead of pretending it is current.
 * A later small entry must not clear an alert while a window sum is
 * still high, and four drains at 3 mL/kg/hr each must alert (12 total).
 * Thresholds are folder-derived (ICU Cardiac Information Folder,
 * undated) — labelled as such on screen; HL24e/Nelson give no post-op
 * mediastinal drain threshold.
 */
export interface DrainEntryLike {
  volumeMl: number;
  atMs: number; // epoch ms when the loss was charted/occurred
}

export interface DrainWindowResult {
  /** Trailing sums ending now (display: current rate). */
  sum30MlPerKg: number;
  sum60MlPerKg: number;
  /** Worst sum over ANY window in the chart (alert basis). */
  worst30MlPerKg: number;
  worst60MlPerKg: number;
  /** Epoch ms the worst window ended (its last entry); 0 if none. */
  worst30EndMs: number;
  worst60EndMs: number;
  level: "none" | "amber" | "red";
  /** Entries excluded as invalid (non-positive volume, future-dated,
   *  non-finite) — reaudit3-2 m5: these used to vanish silently while
   *  still counting in the displayed total. UI must surface this. */
  excludedEntries: number;
}

const EMPTY: DrainWindowResult = {
  sum30MlPerKg: 0, sum60MlPerKg: 0,
  worst30MlPerKg: 0, worst60MlPerKg: 0,
  worst30EndMs: 0, worst60EndMs: 0, level: "none", excludedEntries: 0,
};

export function drainWindowSums(
  entries: DrainEntryLike[],
  nowMs: number,
  weightKg: number,
): DrainWindowResult {
  const valid = entries
    .filter((e) => Number.isFinite(e.volumeMl) && e.volumeMl > 0 && Number.isFinite(e.atMs) && e.atMs <= nowMs)
    .sort((a, b) => a.atMs - b.atMs);
  const excludedEntries = entries.length - valid.length;
  if (!(weightKg > 0) || !Number.isFinite(weightKg)) return { ...EMPTY, excludedEntries };
  let sum30 = 0;
  let sum60 = 0;
  for (const e of valid) {
    const ageMin = (nowMs - e.atMs) / 60000;
    if (ageMin > 60) continue;
    sum60 += e.volumeMl;
    if (ageMin <= 30) sum30 += e.volumeMl;
  }
  // Worst any-window sums: the maximum over all windows is always
  // attained by a window ending at an entry, so slide over entries.
  let worst30 = 0, worst60 = 0, worst30EndMs = 0, worst60EndMs = 0;
  for (let i = 0; i < valid.length; i++) {
    let w30 = 0, w60 = 0;
    for (let j = i; j >= 0; j--) {
      const spanMin = (valid[i].atMs - valid[j].atMs) / 60000;
      if (spanMin > 60) break;
      w60 += valid[j].volumeMl;
      if (spanMin <= 30) w30 += valid[j].volumeMl;
    }
    if (w60 > worst60) { worst60 = w60; worst60EndMs = valid[i].atMs; }
    if (w30 > worst30) { worst30 = w30; worst30EndMs = valid[i].atMs; }
  }
  const worst30MlPerKg = worst30 / weightKg;
  const worst60MlPerKg = worst60 / weightKg;
  const level = worst60MlPerKg >= 10 ? "red" : worst30MlPerKg >= 5 ? "amber" : "none";
  return {
    sum30MlPerKg: sum30 / weightKg,
    sum60MlPerKg: sum60 / weightKg,
    worst30MlPerKg, worst60MlPerKg, worst30EndMs, worst60EndMs, level, excludedEntries,
  };
}

/** Cumulative mL/kg in the first hour after return from theatre. */
export function drainFirstHourMlPerKg(
  entries: DrainEntryLike[],
  startMs: number,
  weightKg: number,
  nowMs?: number,
): number {
  if (!(weightKg > 0) || !Number.isFinite(weightKg) || !(startMs > 0) || !Number.isFinite(startMs)) return 0;
  let sum = 0;
  for (const e of entries) {
    // Future-dated entries never count (reaudit-loop4-2 m4).
    if (nowMs !== undefined && e.atMs > nowMs) continue;
    const mins = (e.atMs - startMs) / 60000;
    if (mins >= 0 && mins <= 60 && Number.isFinite(e.volumeMl) && e.volumeMl > 0) sum += e.volumeMl;
  }
  return sum / weightKg;
}
