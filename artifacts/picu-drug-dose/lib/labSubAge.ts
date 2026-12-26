/**
 * Lab Scan — exact-age (age-in-days) sub-age reference engine (M3, 2026-12-21).
 *
 * WHY: the 5-band flagging in constants/labRanges.ts spans Harriet Lane
 * sub-ages with materially different limits (57 panel entries were left
 * "sub-age composite — see note" by the J6/K1 audits). Where HL 24e gives
 * CONTINUOUS age bands, this module returns the exact-age interval so a
 * flag can be judged at the child's real age instead of the composite.
 *
 * RULES (zero guessing):
 *  - Numbers are HL 24e Table 29.1 / 29.2 / 14.1 / 14.11 / 10.3 as printed,
 *    re-read from the book text in M3 — never derived, interpolated or
 *    rounded (sole arithmetic: urea = HL urea-nitrogen x 2.14, stated).
 *  - POINT ages are NOT turned into bands. pH/pO2 (birth, 60 min, 1 day),
 *    Hb/Hct/MCV (mean and -2SD only — HL prints no upper limit), CSF
 *    glucose (median/5th percentile), free T3, C3/C4 (point ages, 1982
 *    assay CIs), gas HCO3 (HL Table 29.1 bicarbonate is SERUM, not a gas
 *    value) and glucose (age-in-hours/ADA thresholds) deliberately have
 *    NO table here: they keep the composite label. See SUBAGE_LABEL_ONLY.
 *  - GAPS stay gaps: e.g. HL lists no sodium/chloride/potassium interval
 *    under 3 years, no CSF protein at 61 days-<6 months, no CK under
 *    6 months, WBC 6-12 y is misprinted in the book text (4.5-3.5) so it
 *    is not used. In a gap this returns null and the caller must fall
 *    back to the labelled composite — never to a neighbouring sub-age.
 *  - A band the app does not flag stays unflagged: if the 5-band range is
 *    null (neonatal PCT/CK/iron), this returns null too.
 *  - CRITICAL / category limits are carried over UNCHANGED from the
 *    5-band range (pH/Na/K/bilirubin/lactate panic tiers cannot die by
 *    switching to exact age); only low/high come from the HL sub-age.
 *  - Paediatric only (<18 y): HL paediatric intervals are not extended
 *    over the adult band, even where HL prints "6 years and older" (K+).
 *  - Sex-split intervals: selected sex uses its interval; unspecified
 *    uses the conservative intersection, same policy as getRange (W7).
 *  - Boundaries: "0-14 days / 15 days-..." is [0,15) / [15,...). Where HL
 *    writes completed years without "<" (coagulation 1-5, 6-10, 11-16 y;
 *    CK 3-5, 6-8 y), bands run to the next band's start ([1,6), [6,11)...)
 *    — a stated reading convention, no number invented. 1 y = 365.25 d,
 *    1 mo = 1/12 y. PCT at exactly 60 d uses the stricter 60 d+ ceiling.
 *
 * STATUS: wired into the Lab Ranges (Manual Values) UI 2026-12-26
 * (S-labs-exact-age): optional exact-age input (days/months/years);
 * where this engine returns a sub-age the flag uses it and the
 * composite label is replaced by the HL sub-age wording; where it
 * returns null (HL gap / point ages / adult / no exact age entered)
 * the labelled 5-band composite stands exactly as before. Custom lab
 * ranges still win over exact age. CSF RBC has no table here and
 * ranges:null in labRanges — it stays unflagged at every age.
 */
import {
  AgeBand, Analyte, LabSex, RangeSet, getRange,
} from "../constants/labRanges";
import { Flag, flagValue } from "./labInterpret";

const Y = 365.25;
const MO = Y / 12;
const PAEDS_END = 18 * Y;

interface SubBand {
  from: number; // days, inclusive
  to: number; // days, exclusive
  low: number;
  high: number;
  male?: [number, number];
  female?: [number, number];
  label: string; // HL wording of the sub-age
}
const B = (
  from: number, to: number, low: number, high: number, label: string,
): SubBand => ({ from, to, low, high, label });
const BS = (
  from: number, to: number,
  male: [number, number], female: [number, number], label: string,
): SubBand => ({
  from, to, male, female, label,
  low: Math.max(male[0], female[0]), high: Math.min(male[1], female[1]),
});

const HL291 = "Harriet Lane 24e Table 29.1";

/** analyte id -> continuous HL sub-age bands (ids repeat across panels;
 *  every panel entry with the id shares unit and interval) */
export const SUBAGE_TABLES: Record<string, { source: string; bands: SubBand[] }> = {
  lactate: { source: HL291, bands: [
    B(0, 91, 1.0, 3.5, "0-90 days"),
    B(91, 2 * Y, 1.0, 3.3, "3-24 months"),
    B(2 * Y, PAEDS_END, 1.0, 2.4, "2-18 years"),
  ]},
  // HL lists NO Na/Cl interval under 3 y and no K+ at 1-<3 y (newborn/
  // infant are undefined labels, not day bands) — gaps below 3 y.
  na: { source: HL291, bands: [
    B(3 * Y, 6 * Y, 135, 142, "3-5 years"),
    B(6 * Y, 16 * Y, 136, 143, "6-15 years"),
    BS(16 * Y, PAEDS_END, [137, 143], [137, 142], "16-49 years"),
  ]},
  cl: { source: HL291, bands: [
    B(3 * Y, 6 * Y, 100, 107, "3-5 years"),
    B(6 * Y, 12 * Y, 101, 107, "6-11 years"),
    BS(12 * Y, PAEDS_END, [101, 106], [100, 107], "12-29 years"),
  ]},
  k: { source: HL291, bands: [
    B(3 * Y, 6 * Y, 3.9, 4.6, "3-5 years"),
    B(6 * Y, PAEDS_END, 3.8, 4.9, "6 years and older"),
  ]},
  albumin: { source: HL291, bands: [
    B(0, 15, 3.3, 4.5, "0-14 days"),
    B(15, Y, 2.8, 4.7, "15 days to <1 year"),
    B(Y, 8 * Y, 3.8, 4.7, "1 to <8 years"),
    B(8 * Y, 15 * Y, 4.1, 4.8, "8 to <15 years"),
    BS(15 * Y, PAEDS_END, [4.1, 5.1], [4.0, 4.9], "15 to <19 years"),
  ]},
  mg: { source: HL291, bands: [
    B(0, 15, 1.99, 3.94, "0-14 days"),
    B(15, Y, 1.97, 3.09, "15 days to <1 year"),
    B(Y, PAEDS_END, 2.09, 2.84, "1 to <19 years"),
  ]},
  po4: { source: HL291, bands: [
    B(0, 15, 5.6, 10.5, "0-14 days"),
    B(15, Y, 4.8, 8.4, "15 days to <1 year"),
    B(Y, 5 * Y, 4.3, 6.8, "1 to <5 years"),
    B(5 * Y, 13 * Y, 4.1, 5.9, "5 to <13 years"),
    BS(13 * Y, 16 * Y, [3.5, 6.2], [3.2, 5.5], "13 to <16 years"),
    B(16 * Y, PAEDS_END, 2.9, 5.0, "16 to <19 years"),
  ]},
  // Bilirubin ceilings do NOT replace AAP 2022 hour-specific treatment
  // curves — the analyte note says so and must keep being shown.
  "bili-t": { source: HL291, bands: [
    B(0, 15, 0.19, 16.6, "0-14 days"),
    B(15, Y, 0.05, 0.68, "15 days to <1 year"),
    B(Y, 9 * Y, 0.05, 0.4, "1 to <9 years"),
    B(9 * Y, 12 * Y, 0.05, 0.55, "9 to <12 years"),
    B(12 * Y, 15 * Y, 0.1, 0.7, "12 to <15 years"),
    B(15 * Y, PAEDS_END, 0.1, 0.84, "15 to <19 years"),
  ]},
  "bili-d": { source: HL291, bands: [
    B(0, 15, 0.33, 0.71, "0-14 days"),
    B(15, Y, 0.05, 0.3, "15 days to <1 year"),
    B(Y, 9 * Y, 0.05, 0.2, "1 to <9 years"),
    B(9 * Y, 13 * Y, 0.05, 0.29, "9 to <13 years"),
    BS(13 * Y, PAEDS_END, [0.11, 0.42], [0.1, 0.39], "13 to <19 years"),
  ]},
  // Serum urea = HL urea nitrogen (BUN) x 2.14, the app's stated factor:
  // 23.0/16.8/22.1/21/19 mg/dL BUN -> 49.2/36.0/47.3/44.9/40.7 mg/dL urea.
  urea: { source: `${HL291} (urea nitrogen x 2.14)`, bands: [
    B(0, 15, 6.0, 49.2, "0-14 days"),
    B(15, Y, 7.3, 36.0, "15 days to <1 year"),
    B(Y, 10 * Y, 19.3, 47.3, "1 to <10 years"),
    BS(10 * Y, PAEDS_END, [15.6, 44.9], [15.6, 40.7], "10 to <19 years"),
  ]},
  creat: { source: `${HL291} (enzymatic)`, bands: [
    B(0, 15, 0.32, 0.92, "0-14 days"),
    B(15, 2 * Y, 0.1, 0.36, "15 days to <2 years"),
    B(2 * Y, 5 * Y, 0.2, 0.43, "2 to <5 years"),
    B(5 * Y, 12 * Y, 0.31, 0.61, "5 to <12 years"),
    B(12 * Y, 15 * Y, 0.45, 0.81, "12 to <15 years"),
    BS(15 * Y, PAEDS_END, [0.62, 1.08], [0.49, 0.84], "15 to <19 years"),
  ]},
  // Coagulation: day-1/day-3 are point ages (not bands) and 17-<18 y has
  // no HL column — both stay composite. Reagent-dependent at all ages.
  pt: { source: "Harriet Lane 24e Table 14.11", bands: [
    B(MO, Y, 11.5, 15.3, "1 month-1 year"),
    B(Y, 6 * Y, 12.1, 14.5, "1-5 years"),
    B(6 * Y, 11 * Y, 11.7, 15.1, "6-10 years"),
    B(11 * Y, 17 * Y, 12.7, 16.1, "11-16 years"),
  ]},
  aptt: { source: "Harriet Lane 24e Table 14.11", bands: [
    B(MO, Y, 35.1, 46.3, "1 month-1 year"),
    B(Y, 6 * Y, 33.6, 43.8, "1-5 years"),
    B(6 * Y, 11 * Y, 31.8, 43.7, "6-10 years"),
    B(11 * Y, 17 * Y, 33.9, 46.1, "11-16 years"),
  ]},
  inr: { source: "Harriet Lane 24e Table 14.11", bands: [
    B(MO, Y, 0.86, 1.22, "1 month-1 year"),
    B(Y, 6 * Y, 0.92, 1.14, "1-5 years"),
    B(6 * Y, 11 * Y, 0.87, 1.2, "6-10 years"),
    B(11 * Y, 17 * Y, 0.97, 1.3, "11-16 years"),
  ]},
  ddimer: { source: "Harriet Lane 24e Table 14.11", bands: [
    B(MO, Y, 0.11, 0.42, "1 month-1 year"),
    B(Y, 6 * Y, 0.09, 0.53, "1-5 years"),
    B(6 * Y, 11 * Y, 0.1, 0.56, "6-10 years"),
    B(11 * Y, 17 * Y, 0.16, 0.39, "11-16 years"),
  ]},
  // PCT: HL 0-48 h <21 and 3-7 d "data variable" — the app does not flag
  // neonates at all, and the band-null rule keeps it that way.
  pct: { source: HL291, bands: [
    B(8, 60, 0, 0.5, "8-60 days"),
    B(60, PAEDS_END, 0, 0.15, "60 days to 22 years"),
  ]},
  cpk: { source: HL291, bands: [
    BS(6 * MO, 3 * Y, [50, 272], [38, 260], "6 months to 2 years"),
    BS(3 * Y, 6 * Y, [59, 296], [42, 227], "3-5 years"),
    BS(6 * Y, 9 * Y, [54, 275], [50, 231], "6-8 years"),
    BS(9 * Y, 12 * Y, [55, 324], [52, 256], "9-11 years"),
    BS(12 * Y, 15 * Y, [63, 407], [45, 257], "12-14 years"),
    BS(15 * Y, PAEDS_END, [68, 914], [45, 458], "15-17 years"),
  ]},
  ammonia: { source: HL291, bands: [
    B(0, 15, 0, 95, "0-14 days"),
    B(15, 6 * Y, 0, 68, "15 days to 6 years"),
    B(6 * Y, PAEDS_END, 0, 72, ">6 years"),
  ]},
  amylase: { source: HL291, bands: [
    B(0, 15, 3, 10, "0-14 days"),
    B(15, 91, 2, 22, "15 days to <13 weeks"),
    B(91, Y, 3, 50, "13 weeks to <1 year"),
    B(Y, PAEDS_END, 25, 101, "1 year to <19 years"),
  ]},
  osmolality: { source: HL291, bands: [
    B(0, 17 * Y, 271, 296, "0-16 years"),
    B(17 * Y, PAEDS_END, 280, 303, "17 years and older"),
  ]},
  "csf-wbc": { source: "Harriet Lane 24e Table 29.2", bands: [
    B(0, 29, 0, 12, "0-28 days"),
    B(29, 61, 0, 8, "29-60 days"),
    B(61, PAEDS_END, 0, 7, "child"),
  ]},
  // 95th percentiles under 6 mo, intervals above; 61 d-<6 mo is an HL gap.
  "csf-protein": { source: "Harriet Lane 24e Table 29.2", bands: [
    B(0, 29, 0, 118, "0-28 days (95th percentile)"),
    B(29, 61, 0, 91, "29-60 days (95th percentile)"),
    B(6 * MO, 2 * Y, 6, 25, "6 months to 2 years"),
    B(2 * Y, 6 * Y, 5, 25, "2-6 years"),
    B(6 * Y, 12 * Y, 5, 28, "6-12 years"),
    B(12 * Y, PAEDS_END, 6, 34, "12-18 years"),
  ]},
  // CBC: only the continuous HL 14.1 columns. WBC 6-12 y is misprinted
  // in the book text (4.5-3.5) and under 6 mo HL gives point ages.
  wbc: { source: "Harriet Lane 24e Table 14.1", bands: [
    B(6 * MO, 2 * Y, 6, 17, "6 months-2 years"),
    B(2 * Y, 6 * Y, 5, 15.5, "2-6 years"),
    B(12 * Y, PAEDS_END, 4.5, 13.5, "12-18 years"),
  ]},
  plt: { source: "Harriet Lane 24e Table 14.1", bands: [
    B(6 * MO, PAEDS_END, 150, 350, "6 months-18 years"),
  ]},
  retic: { source: "Harriet Lane 24e Table 14.1", bands: [
    B(2 * Y, PAEDS_END, 0.5, 1.0, "2-18 years"),
  ]},
  iron: { source: HL291, bands: [
    B(0, 14 * Y, 16, 128, "0 to <14 years"),
    BS(14 * Y, PAEDS_END, [31, 168], [20, 162], "14-19 years"),
  ]},
  tibc: { source: HL291, bands: [
    B(0, 3 * MO, 59, 175, "0-2 months"),
    B(3 * MO, PAEDS_END, 250, 400, "3 months to 17 years"),
  ]},
  b12: { source: HL291, bands: [
    B(5, Y, 259, 1576, "5 days to <1 year"),
    B(Y, 9 * Y, 283, 1613, "1 to <9 years"),
    B(9 * Y, 14 * Y, 252, 1125, "9 to <14 years"),
    B(14 * Y, 17 * Y, 244, 888, "14 to <17 years"),
    B(17 * Y, PAEDS_END, 203, 811, "17 to <19 years"),
  ]},
  ft4: { source: "Harriet Lane 24e Table 10.3", bands: [
    B(0, 4, 0.66, 2.71, "birth-3 days"),
    B(4, 31, 0.83, 3.09, "4-30 days"),
    B(31, 13 * MO, 0.48, 2.34, "31 days-12 months"),
    B(13 * MO, 6 * Y, 0.85, 1.75, "13 months-5 years"),
    B(6 * Y, 11 * Y, 0.9, 1.67, "6-10 years"),
    B(11 * Y, PAEDS_END, 0.93, 1.6, "11-19 years"),
  ]},
  ggt: { source: HL291, bands: [
    B(0, 15, 23, 219, "0-14 days"),
    B(15, Y, 8, 127, "15 days to <1 year"),
    B(Y, 11 * Y, 6, 16, "1 to <11 years"),
    B(11 * Y, PAEDS_END, 7, 21, "11 to <19 years"),
  ]},
  tprotein: { source: HL291, bands: [
    B(0, 15, 5.3, 8.3, "0-14 days"),
    B(15, Y, 4.4, 7.1, "15 days to <1 year"),
    B(Y, 6 * Y, 6.1, 7.5, "1 to <6 years"),
    B(6 * Y, 9 * Y, 6.4, 7.7, "6 to <9 years"),
    B(9 * Y, PAEDS_END, 6.5, 8.1, "9 to <19 years"),
  ]},
  "cystatin-c": { source: HL291, bands: [
    B(0, MO, 1.49, 2.85, "0 to <1 month"),
    B(MO, 5 * MO, 1.01, 1.92, "1 to <5 months"),
    B(5 * MO, Y, 0.75, 1.53, "5 months to 1 year"),
    BS(Y, 2 * Y, [0.77, 1.85], [0.6, 1.2], "1 to <2 years"),
    B(2 * Y, PAEDS_END, 0.62, 1.11, "2 to <19 years"),
  ]},
};

/**
 * Composite analytes with NO exact-age table, and why (source decision,
 * M3). These keep the hard "sub-age composite" label at every band;
 * flagging stays on because their critical tiers matter (pH, glucose).
 */
export const SUBAGE_LABEL_ONLY: Record<string, string> = {
  ph: "HL 29.1 arterial pH is point ages (birth/60 min/1 day, then child/adult); no continuous band, and venous/capillary differ — age in hours + sample, per note",
  po2: "HL 29.1 PaO2 point ages only; FiO2/target govern, not a range",
  hco3: "HL 29.1 bicarbonate is a serum value, not a blood-gas HCO3; HL prints no gas HCO3 sub-ages",
  glucose: "neonatal thresholds are age-in-hours (HL Ch.18), older tiers are ADA/hypoglycaemia categories, not reference bands",
  hb: "HL 14.1 mean (-2SD) only — no upper limit printed; deriving +2SD would be invented",
  hct: "HL 14.1 mean (-2SD) only — no upper limit printed",
  mcv: "HL 14.1 mean (-2SD) only — no upper limit printed",
  "csf-glucose": "HL 29.2 median/5th percentile under 61 d, then undefined infant/child — paired serum ratio governs",
  ft3: "Nelson point ages only (1-3 d, 6 wk, adult); HL 10.3 has no free T3",
  c3: "HL 15.6 point ages, 95% CIs from a 1982 nephelometry assay — not flagging bands",
  c4: "HL 15.6 point ages, 95% CIs from a 1982 nephelometry assay — not flagging bands",
};

export function ageBandForDays(ageDays: number): AgeBand | null {
  if (!Number.isFinite(ageDays) || ageDays < 0) return null;
  if (ageDays < 29) return "neonate";
  if (ageDays < Y) return "infant";
  if (ageDays < 12 * Y) return "child";
  if (ageDays < PAEDS_END) return "adolescent";
  return "adult";
}

export interface SubAgeRange {
  range: RangeSet;
  /** HL sub-age wording, for display next to the flag */
  label: string;
  source: string;
}

/**
 * Exact-age interval, or null when HL gives no continuous band at this
 * age / the app does not flag this band / age is junk or adult. Null
 * means: keep the labelled 5-band composite, never guess.
 */
export function subAgeRange(
  a: Analyte, ageDays: number, sex: LabSex = "unspecified",
): SubAgeRange | null {
  try {
    if (!a || typeof a !== "object" || a.kind !== "numeric") return null;
    if (!Number.isFinite(ageDays) || ageDays < 0 || ageDays >= PAEDS_END)
      return null;
    const table = Object.prototype.hasOwnProperty.call(SUBAGE_TABLES, a.id)
      ? SUBAGE_TABLES[a.id] : undefined;
    if (!table) return null;
    const band = ageBandForDays(ageDays);
    if (!band) return null;
    const base = getRange(a, band, sex);
    if (!base) return null; // unflagged band stays unflagged
    const sub = table.bands.find((s) => ageDays >= s.from && ageDays < s.to);
    if (!sub) return null; // HL gap
    let low = sub.low, high = sub.high;
    if (sex === "male" && sub.male) [low, high] = sub.male;
    if (sex === "female" && sub.female) [low, high] = sub.female;
    // Critical/category tiers carry over unchanged, but a tier that
    // would fall INSIDE the exact-age interval must not silently vanish
    // or invert (labInterpret saneRange would drop the whole range):
    // refuse the sub-age range instead and keep the composite.
    if (base.critHigh !== undefined && base.critHigh <= high) return null;
    if (base.catHigh !== undefined && base.catHigh <= high) return null;
    if (base.critLow !== undefined && base.critLow >= low &&
        a.flagMode !== "ceiling") return null;
    return {
      range: {
        low, high,
        critLow: base.critLow, critHigh: base.critHigh,
        catHigh: base.catHigh,
        // borderlineLow belongs to the composite interval (HDL only,
        // which has no sub-age table) — never transplant it.
      },
      label: sub.label,
      source: table.source,
    };
  } catch {
    return null;
  }
}

/**
 * Flag at exact age where HL allows it, else the existing labelled
 * 5-band flag. `exact` tells the UI whether the composite label may be
 * dropped for this row — only when a real HL sub-age was used.
 */
export function flagValueForAgeDays(
  a: Analyte, ageDays: number, v: number, sex: LabSex = "unspecified",
): { flag: Flag; exact: SubAgeRange | null } {
  const band = ageBandForDays(ageDays);
  if (!band) return { flag: "none", exact: null };
  const exact = subAgeRange(a, ageDays, sex);
  if (exact) return { flag: flagValue(a, band, v, exact.range), exact };
  return { flag: flagValue(a, band, v, getRange(a, band, sex)), exact: null };
}

// ─── Exact-age input (UI wiring, 2026-12-26) ────────────────────────────────

export type ExactAgeUnit = "days" | "months" | "years";

/** Oldest exact age the UI/storage accepts (adult band; the engine
 *  itself only refines <18 y). Beyond this is a typing slip, refused. */
export const MAX_EXACT_AGE_DAYS = 120 * Y;

/**
 * Parse the optional exact-age field. Empty = no exact age (the
 * labelled composite stands — NOT an error). Junk, negatives and
 * absurd ages are an ERROR the UI must show and block on: a typed
 * age must never silently fall back to composite flagging.
 * Conversions use the engine's own year (365.25 d, month = year/12),
 * so "6 months" lands exactly on the HL 6-month boundaries.
 */
export function parseExactAge(
  text: string, unit: ExactAgeUnit,
): { ageDays: number | null; error: string | null } {
  const t = typeof text === "string" ? text.trim() : "";
  if (t === "") return { ageDays: null, error: null };
  if (!/^\d+(\.\d+)?$/.test(t))
    return { ageDays: null, error: "Exact age must be a plain number (e.g. 15 days, 6 months, 4 years) — fix it or clear the field." };
  const v = Number(t);
  const ageDays = unit === "days" ? v : unit === "months" ? v * MO : v * Y;
  if (!Number.isFinite(ageDays) || ageDays > MAX_EXACT_AGE_DAYS)
    return { ageDays: null, error: "That exact age is over 120 years — check the number/unit, or clear the field to use the age band only." };
  return { ageDays, error: null };
}

/** Stored/queued exact age shape check (reject-don't-repair, same
 *  rule as the other lab sanitizers). Null/undefined = not entered. */
export function isValidAgeDays(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) &&
    v >= 0 && v <= MAX_EXACT_AGE_DAYS;
}

/** Human exact age for headers/history/share: "15 days", "6 months",
 *  "4 years", "4.5 years". Display only — flagging always uses the
 *  stored ageDays number itself, never this rounded text. */
export function formatAgeDays(ageDays: number): string {
  if (!isValidAgeDays(ageDays)) return "";
  const trim = (x: number) => {
    const s = (Math.round(x * 10) / 10).toString();
    return s.endsWith(".0") ? s.slice(0, -2) : s;
  };
  if (ageDays < 60) {
    const d = Math.round(ageDays);
    return `${d} day${d === 1 ? "" : "s"}`;
  }
  if (ageDays < 2 * Y) return `${trim(ageDays / MO)} months`;
  return `${trim(ageDays / Y)} years`;
}

/** Text/unit to refill the input when a stored exact age is restored.
 *  The caller keeps the stored ageDays itself for flagging until the
 *  user edits the field, so this rounded text can never shift a
 *  boundary (e.g. 91 days refilled as months). */
export function exactAgeInputParts(
  ageDays: number,
): { text: string; unit: ExactAgeUnit } {
  if (!isValidAgeDays(ageDays)) return { text: "", unit: "days" };
  const trim = (x: number) => {
    const s = (Math.round(x * 100) / 100).toString();
    return s.endsWith(".00") ? s.slice(0, -3) : s;
  };
  if (ageDays < 90) return { text: trim(ageDays), unit: "days" };
  if (ageDays < 2 * Y) return { text: trim(ageDays / MO), unit: "months" };
  return { text: trim(ageDays / Y), unit: "years" };
}
