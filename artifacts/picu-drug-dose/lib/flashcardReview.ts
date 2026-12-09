/**
 * Smart flashcards — simple spaced-review scheduling (expansion batch).
 *
 * Pure scheduling logic (no RN / storage imports) so it is unit-testable;
 * persistence lives in lib/studyStore.ts.
 *
 * Rules (deliberately simple, stated honestly):
 *  - A card rated "Hard" is due again in 1 day.
 *  - A card rated "Good" climbs an interval ladder by consecutive Good
 *    ratings: 1, 3, 7, 16, 35 days, then stays at 35 days.
 *  - A card never rated is due now.
 *  - "Due today" = never rated, or its due time has passed.
 */

export type CardRating = "hard" | "good";

export interface CardReviewState {
  /** consecutive "Good" ratings (reset to 0 by a "Hard") */
  reps: number;
  /** epoch ms when the card next becomes due */
  dueMs: number;
  /** epoch ms of the last rating */
  lastMs: number;
}

export type ReviewMap = Record<string, CardReviewState>;

export const GOOD_INTERVALS_DAYS = [1, 3, 7, 16, 35];
export const HARD_INTERVAL_DAYS = 1;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Apply a rating and return the card's next state. */
export function rateCard(prev: CardReviewState | undefined, rating: CardRating, nowMs: number): CardReviewState {
  if (rating === "hard") {
    return { reps: 0, dueMs: nowMs + HARD_INTERVAL_DAYS * DAY_MS, lastMs: nowMs };
  }
  const reps = (prev?.reps ?? 0) + 1;
  const idx = Math.min(reps - 1, GOOD_INTERVALS_DAYS.length - 1);
  return { reps, dueMs: nowMs + GOOD_INTERVALS_DAYS[idx] * DAY_MS, lastMs: nowMs };
}

export function isDue(state: CardReviewState | undefined, nowMs: number): boolean {
  if (!state) return true;
  return state.dueMs <= nowMs;
}

/** Ids from `allIds` that are due at `nowMs`, in the order given. */
export function dueCardIds(allIds: readonly string[], map: ReviewMap, nowMs: number): string[] {
  return allIds.filter((id) => isDue(map[id], nowMs));
}
