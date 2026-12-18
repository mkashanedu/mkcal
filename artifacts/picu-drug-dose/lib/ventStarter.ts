/**
 * Vent Starter — a starting-point card for initial ventilator settings.
 *
 * Every number here is traceable to a source already inside this app:
 *  - Tidal volume 6–8 mL/kg (normal lungs) — the Ventilator & ABG
 *    module's VT targets, headed "PALICC 2023 · Harriet Lane 24e".
 *  - PEEP start 5 cmH2O — the same module's normal-lungs description
 *    ("Standard I:E 1:2 · PEEP 5 cmH2O") and its PARDS strategy line
 *    ("PEEP: minimum 5 cmH2O"). Only this single sourced starting value
 *    exists in the app, so the card shows a value, not an invented range.
 *  - I:E 1:2 — same normal-lungs description.
 *  - The age-based respiratory-rate guide is reproduced exactly as
 *    printed in the Ventilator & ABG module ("Age-based RR guide").
 *    It is a guide to the age-appropriate rate; the set rate is then
 *    adjusted to the blood gas, as the card states.
 *  - The dead-space note is a qualitative caution with no numbers.
 *
 * Nothing else is shown: a number that cannot be sourced is omitted,
 * never guessed.
 */

export interface VentBand {
  key: string;
  label: string;
  rrLow: number;
  rrHigh: number;
}

/** Age bands + RR guide exactly as printed in the Ventilator & ABG module. */
export const VENT_BANDS: VentBand[] = [
  { key: "neonate", label: "Neonate", rrLow: 40, rrHigh: 60 },
  { key: "infant", label: "Infant", rrLow: 30, rrHigh: 40 },
  { key: "1-5", label: "1–5 yr", rrLow: 20, rrHigh: 30 },
  { key: "6-11", label: "6–11 yr", rrLow: 18, rrHigh: 24 },
  { key: "12+", label: "≥ 12 yr", rrLow: 12, rrHigh: 20 },
];

export const VT_ML_PER_KG = { low: 6, high: 8 }; // normal lungs
export const PEEP_START_CMH2O = 5;
export const IE_RATIO = "1:2";

export const VENT_REFERENCE = "Harriet Lane 24e · PALICC 2023 — as cited in the Ventilator & ABG module";
export const VENT_DISCLAIMER = "Starting point only — clinician adjusts per blood gas.";
export const VENT_DEAD_SPACE_NOTE =
  "Dead space: the circuit and HME dead space becomes part of every breath — its effect is greatest in small children. Use the smallest suitable HME, and re-check a blood gas after changing settings.";

export interface VentStarterResult {
  band: VentBand;
  weightKg: number;
  vtLowMl: number;
  vtHighMl: number;
  rateLow: number;
  rateHigh: number;
  peepStart: number;
  ieRatio: string;
}

export function ventStarter(weightKg: number, bandKey: string): VentStarterResult | null {
  const band = VENT_BANDS.find((b) => b.key === bandKey);
  // Plausibility gate (loop7-2 M2): 1000 kg printed Vt 6000-8000 mL.
  if (!band || !Number.isFinite(weightKg) || weightKg < 0.5 || weightKg > 150) return null;
  const round1 = (n: number) => Math.round(n * 10) / 10;
  return {
    band,
    weightKg,
    vtLowMl: round1(VT_ML_PER_KG.low * weightKg),
    vtHighMl: round1(VT_ML_PER_KG.high * weightKg),
    rateLow: band.rrLow,
    rateHigh: band.rrHigh,
    peepStart: PEEP_START_CMH2O,
    ieRatio: IE_RATIO,
  };
}

/** Pick the band for an age in years (for the context-age default). */
export function ventBandForAge(ageYears: number): VentBand {
  if (!Number.isFinite(ageYears) || ageYears < 1 / 12) return VENT_BANDS[0];
  if (ageYears < 1) return VENT_BANDS[1];
  if (ageYears <= 5) return VENT_BANDS[2];
  if (ageYears <= 11) return VENT_BANDS[3];
  return VENT_BANDS[4];
}
