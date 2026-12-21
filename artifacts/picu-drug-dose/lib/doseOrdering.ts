// Dose-card ordering (M1, 2026-12-21): rows matching the entered
// patient age/weight first, definitively-outside age/weight bands
// after (collapsed behind a clear label in the UI).
//
// DISPLAY ORDER ONLY. This module never calculates, changes, caps or
// hides a dose figure: every row is still rendered by the same engine
// call as before, and outside-band rows keep the engine's own
// "— / Outside recommended age (or weight) range" output.
//
// The band gates below mirror BOTH dose engines exactly
// (calculateDose in constants/drugs.ts and calculateFormularyDose in
// data/formularyData.ts): age gate first, then weight gate, same
// inclusive/exclusive boundaries, same valid-age window (0–216
// months). tests/m1-dose-ordering.test.mjs cross-checks this
// classifier against both engines' actual output for every drug row
// at several patients, so the two can never silently drift apart.
//
// Deliberately NOT moved down (they stay in their original place):
//  - rows that cannot be judged yet — age not entered, weight not
//    entered/invalid, or an invalid age. "Age required" must stay
//    visible where it was, not be buried in a collapsed section;
//  - non-calculable / BSA / table rows that are in band;
//  - rows with no band at all.
// Only a row the engine itself refuses as outside the entered age or
// weight band is moved. Original relative order is preserved inside
// each group (stable partition — indication order is not re-sorted).

/** Structured band fields shared by calculator and formulary rows. */
export interface DoseBandFields {
  minAgeMonths?: number;
  maxAgeMonths?: number;
  minAgeExclusive?: boolean;
  maxAgeExclusive?: boolean;
  minWeightKg?: number;
  maxWeightKg?: number;
  minWeightExclusive?: boolean;
  maxWeightExclusive?: boolean;
}

export type DoseBandStatus =
  | "in-band-or-unknown"
  | "outside-age"
  | "outside-weight";

function hasValidAge(ageMonths: number | undefined): ageMonths is number {
  return (
    ageMonths !== undefined &&
    Number.isFinite(ageMonths) &&
    ageMonths >= 0 &&
    ageMonths <= 216
  );
}

export function doseBandStatus(
  dose: DoseBandFields,
  weightKg: number,
  ageMonths?: number
): DoseBandStatus {
  // Invalid age supplied: both engines reject every row outright, so
  // no row is "outside" relative to the others — keep original order.
  if (ageMonths !== undefined && !hasValidAge(ageMonths)) {
    return "in-band-or-unknown";
  }
  // Age gate (engines check it before weight, and before the
  // non-calculable branch, so an outside table row moves down too).
  // Age-banded row with no age entered: the engines stop at "Age
  // required" and never judge the weight band, so neither do we —
  // that prompt stays in place, never collapsed (M1 probe caught
  // oseltamivir weight rows sinking on a missing age).
  if (dose.minAgeMonths !== undefined || dose.maxAgeMonths !== undefined) {
    if (!hasValidAge(ageMonths)) return "in-band-or-unknown";
    if (
      dose.minAgeMonths !== undefined &&
      (dose.minAgeExclusive
        ? ageMonths <= dose.minAgeMonths
        : ageMonths < dose.minAgeMonths)
    ) {
      return "outside-age";
    }
    if (
      dose.maxAgeMonths !== undefined &&
      (dose.maxAgeExclusive
        ? ageMonths >= dose.maxAgeMonths
        : ageMonths > dose.maxAgeMonths)
    ) {
      return "outside-age";
    }
  }
  // Weight gate — only judged with a real entered weight; the pages
  // pass 0 for an unconfirmed/implausible weight, exactly as they do
  // to the engines ("Weight required", never "outside").
  if (
    (dose.minWeightKg !== undefined || dose.maxWeightKg !== undefined) &&
    Number.isFinite(weightKg) &&
    weightKg > 0
  ) {
    if (
      dose.minWeightKg !== undefined &&
      (dose.minWeightExclusive
        ? weightKg <= dose.minWeightKg
        : weightKg < dose.minWeightKg)
    ) {
      return "outside-weight";
    }
    if (
      dose.maxWeightKg !== undefined &&
      (dose.maxWeightExclusive
        ? weightKg >= dose.maxWeightKg
        : weightKg > dose.maxWeightKg)
    ) {
      return "outside-weight";
    }
  }
  return "in-band-or-unknown";
}

export interface OrderedDoseRow<T> {
  row: T;
  /** Index in the drug's original data array — use as the React key
   *  so per-row UI state (e.g. a typed concentration) stays attached
   *  to the same row when the order changes. */
  index: number;
  status: DoseBandStatus;
}

export function partitionDoseRows<T extends DoseBandFields>(
  rows: readonly T[],
  weightKg: number,
  ageMonths?: number
): { primary: OrderedDoseRow<T>[]; otherBands: OrderedDoseRow<T>[] } {
  const primary: OrderedDoseRow<T>[] = [];
  const otherBands: OrderedDoseRow<T>[] = [];
  rows.forEach((row, index) => {
    const status = doseBandStatus(row, weightKg, ageMonths);
    (status === "in-band-or-unknown" ? primary : otherBands).push({
      row,
      index,
      status,
    });
  });
  return { primary, otherBands };
}

// Shared UI wording so calculator and formulary can never drift.
// "Entered" is deliberate: the app only knows the typed age/weight,
// and matching a band does not make a row the right indication.
export const DOSE_ORDER_HINT =
  "Rows matching the entered age/weight are shown first. More than one row may match — check the indication and label before using any figure.";
export const NO_MATCHING_DOSE_ROW =
  "No dose row in this app matches this patient's entered age/weight. Do not take a dose from another age/weight band — re-check the entered age and weight, then ask a senior and check the local formulary.";
export const otherBandsLabel = (count: number) =>
  `Other age/weight bands — outside this patient's entered age/weight (${count})`;

// Streptokinase (M1): the unit protocol stays exactly as it is — no
// figure changed — but it must never be readable as a published
// reference dose. One wording, used on the calculator drug page, its
// share summary, and the empyema tool.
export const STREPTOKINASE_LOCAL_PROTOCOL_ID = "streptokinase-intrapleural";
export const STREPTOKINASE_LOCAL_PROTOCOL_WARNING =
  "LOCAL / UNIT PROTOCOL ONLY — this is NOT a published reference dose. There is no Harriet Lane 24e streptokinase monograph and Nelson 22e does not give this intrapleural regimen; published protocols differ. Senior (consultant/surgical) confirmation and your institution's written unit protocol are mandatory before every use — do not prescribe from this screen alone.";
