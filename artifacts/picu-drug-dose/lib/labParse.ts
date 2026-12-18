/**
 * Lab Scan — strict input parsing, plausibility bounds and custom-range
 * validation (audit F-17/F-18).
 *
 * Rules:
 *  - "5.9abc", "5.9.1", "1e3", "--5" are REJECTED (no parseFloat prefix).
 *  - Thousands separators are honoured: "1,000" → 1000, "13,200" → 13200.
 *    A single comma that is not a thousands group is a decimal comma:
 *    "5,9" → 5.9. A thousands first group never starts with 0, so
 *    "0,500" → 0.5 (decimal comma), never 500.
 *  - Censored results keep their inequality: "<0.5", ">1000", "≤0.5", "≥3".
 *    The bound value is used for flagging and the censor mark is preserved
 *    for display — "<0.5" is never silently shown as "0.5".
 *  - Negatives are rejected except where physiologically real (base excess).
 *  - Plausibility hard-stops catch decimal slips / unit slips (pH 74,
 *    K⁺ 65): the value is refused with a check-unit/decimal message
 *    instead of firing critical cards.
 *  - Custom ranges are validated (critLow < low < high < critHigh) and can
 *    NEVER delete or loosen published critical flagging: the effective
 *    range keeps whichever critical threshold triggers earlier.
 */
import { RangeSet } from "../constants/labRanges";
import { ANALYTE_ALT_UNITS, formatGridReading, formatPlainDecimal, fromAltUnit, isAmbiguousDotThousands, roundBoundOutward, toAltUnit } from "../constants/labUnits";

export { isAmbiguousDotThousands };

/**
 * Own-key map lookup (loop27): a prototype-key analyte id
 * ("__proto__"/"constructor"/…) must behave exactly like an unknown
 * id — PLAUSIBILITY["__proto__"] is Object.prototype, whose undefined
 * min/max compared false everywhere and ACCEPTED -999.
 */
const own = <T,>(m: Record<string, T>, k: string): T | undefined =>
  typeof k === "string" && Object.prototype.hasOwnProperty.call(m, k) ? m[k] : undefined;

export interface ParsedLabValue {
  value: number;
  censored: "<" | ">" | "≤" | "≥" | null;
}

const NUM_RE = /^[+-]?(\d+(\.\d+)?|\.\d+)$/;

export function parseLabInput(
  raw: string,
  opts: { allowNegative?: boolean; ambiguousDotThousands?: boolean } = {},
): ParsedLabValue | null {
  if (typeof raw !== "string") return null;
  let t = raw.trim();
  if (t === "") return null;
  let censored: "<" | ">" | "≤" | "≥" | null = null;
  const cm = /^(<=|>=|<|>|≤|≥)\s*/.exec(t);
  if (cm) {
    // Preserve the exact inequality (M11c): ≤/≥ are not silently
    // rewritten to </> — flagging treats them as the same direction.
    censored = cm[1] === "<=" ? "≤" : cm[1] === ">=" ? "≥" : (cm[1] as "<" | ">" | "≤" | "≥");
    t = t.slice(cm[0].length).trim();
  }
  // Ambiguous thousands form (L4): "1.000" / "12.000" is 1000/12000 in
  // dot-thousands locales and 1.0/12.0 as a decimal — refuse and make
  // the clinician type it unambiguously ("1000" or "1.0"). Leading
  // zeros do not disambiguate (loop22 m1): "0001.000" / "012.345"
  // refuse exactly like "1.000" / "12.345" — the integer part only
  // has to be >= 1. A zero integer part ("0.500", "000.500") stays a
  // legitimate decimal: dot-thousands never writes a 0 first group.
  if (/^[+-]?0*[1-9]\d*\.000$/.test(t)) return null;
  // m2: for count analytes where thousands are plausible and 3-decimal
  // values are not (platelets/WBC/cell counts), "1.500" is refused too.
  if (opts.ambiguousDotThousands && /^[+-]?0*[1-9]\d*\.\d{3}$/.test(t)) return null;
  // Thousands separators: 1,000 / 13,200 / 1,000.5 (groups of exactly 3).
  // loop23 M1: the first group never starts with 0 — thousands never
  // writes a 0 first group (same rule as the dot form above), so a
  // zero-leading single comma is decimal-comma: "0,500" -> 0.5 (like
  // "0,50"), "01,500" -> 1.5, never 500/1500. Zero-leading
  // multi-group / comma+dot-tail forms ("0,500,000", "0,500.5")
  // match neither branch and refuse below.
  if (/^[+-]?[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(t)) {
    t = t.replace(/,/g, "");
  } else if (/^[+-]?\d+,\d+$/.test(t)) {
    // Decimal comma: 5,9 → 5.9 (only when not a thousands group)
    t = t.replace(",", ".");
  } else if (t.includes(",")) {
    return null; // malformed comma use, e.g. "1,00,0" or "5,9,1"
  }
  if (!NUM_RE.test(t)) return null;
  const value = Number(t);
  if (!Number.isFinite(value)) return null;
  // loop22 M1: parser-level underflow — a typed string with >=324
  // decimal places (or a sub-half-subnormal tail like 1e-324 written
  // out) underflows inside Number() itself, so every downstream
  // conversion guard saw a genuine 0 and "<0"/"0" was confirmable.
  // A parsed 0 whose digit string contains [1-9] is a nonzero value
  // the double cannot represent: refuse it here, at the parser, so
  // cycle/merge/toPrimary/conflict all inherit the refusal. Genuine
  // all-zero strings ("0", "<0.000") still parse as exact 0.
  if (value === 0 && /[1-9]/.test(t)) return null;
  if (value < 0 && !opts.allowNegative) return null;
  return { value, censored };
}

/** Exact-value parse for calculators (W3): a censored bound ("<5")
 *  is refused, never silently used as the exact value 5. */
export function parseExactLabInput(
  raw: string,
  opts: { allowNegative?: boolean } = {},
): number | undefined {
  const p = parseLabInput(raw, opts);
  if (!p || p.censored) return undefined;
  return p.value;
}

/** Custom-range bound parse (m5): censored text ("<3.5") must never
 *  save silently as the bound 3.5 — exact plain numbers only. */
export function parseRangeBound(raw: string): number | undefined {
  return parseExactLabInput(raw, { allowNegative: true });
}

// isAmbiguousDotThousands: canonical set in constants/labUnits (loop21),
// re-exported above so every entry surface shares one definition.

/**
 * Albumin acceptance shared by gas correction + corrected calcium
 * (M-6): plausibility cap 6.5 g/dL; correction refused above 6.0
 * (decimal/unit slip territory) on EVERY surface; >5.0 warns.
 */
export function albuminCorrectionState(albumin: number): "ok" | "warn" | "refuse" {
  // loop6 M2: the low side needs the same plausibility refusal as the
  // high side — albumin 0.1 g/dL (a decimal slip for 1.0) otherwise
  // manufactures a primary AGMA out of a normal gap. Below 0.5 the
  // correction is refused and the uncorrected value stands, with the
  // reason shown; the albumin itself stays recordable + flagged.
  if (!Number.isFinite(albumin) || albumin < 0.5 || albumin > 6.0) return "refuse";
  return albumin > 5.0 ? "warn" : "ok";
}

/**
 * Wide physiologic plausibility bounds (primary unit). Outside = almost
 * certainly a decimal/unit slip: hard-stop, do not flag. Bounds are
 * deliberately far beyond critical thresholds so real emergencies pass.
 */
export const PLAUSIBILITY: Record<string, { min: number; max: number }> = {
  // Floors sit BELOW survivable/reportable extremes (loop4 M6): a true
  // glucose of 3 or Na+ of 75 must be recordable and flag CRITICAL —
  // a hard stop must never make a real critical value unrecordable.
  // Decimal slips on the low side therefore flag critical (the safe
  // direction) and draw the extreme-value warning below; slips that
  // remain impossible (pH 74, K+ 65, Na+ 30) still hard-stop.
  ph: { min: 5.5, max: 8.5 },
  pco2: { min: 1, max: 300 },
  po2: { min: 1, max: 800 },
  hco3: { min: 0, max: 100 },
  be: { min: -50, max: 50 },
  lactate: { min: 0, max: 50 },
  na: { min: 50, max: 260 },
  k: { min: 0, max: 15 },
  cl: { min: 20, max: 220 },
  ca: { min: 0, max: 30 },
  ica: { min: 0, max: 4 },
  mg: { min: 0, max: 20 },
  po4: { min: 0, max: 30 },
  glucose: { min: 0, max: 3000 },
  hb: { min: 0, max: 35 },
  hct: { min: 0, max: 90 },
  wbc: { min: 0, max: 800 },
  plt: { min: 0, max: 6000 },
  "bili-t": { min: 0, max: 100 },
  "bili-d": { min: 0, max: 80 },
  albumin: { min: 0.1, max: 6.5 }, // M-7: 8.0 is a typo, not a patient
  creat: { min: 0.01, max: 40 },
  urea: { min: 0, max: 800 },
  spo2: { min: 0, max: 100 },
  scvo2: { min: 0, max: 100 },
  ammonia: { min: 0, max: 3000 },
  osmolality: { min: 100, max: 600 },
  inr: { min: 0.1, max: 30 },
  pt: { min: 1, max: 300 },
  aptt: { min: 1, max: 600 },
  // loop6 M7: coverage for every remaining numeric analyte — wide caps
  // far beyond critical thresholds, so only decimal/unit slips and
  // absolute-count-in-a-%-field errors hard-stop. Percent analytes can
  // never exceed 100 by definition.
  neut: { min: 0, max: 100 },
  lymph: { min: 0, max: 100 },
  retic: { min: 0, max: 100 },
  tsat: { min: 0, max: 100 },
  hba1c: { min: 0, max: 30 },
  mcv: { min: 20, max: 200 },
  alt: { min: 0, max: 50000 },
  ast: { min: 0, max: 50000 },
  alp: { min: 0, max: 20000 },
  ggt: { min: 0, max: 20000 },
  cpk: { min: 0, max: 500000 },
  amylase: { min: 0, max: 20000 },
  lipase: { min: 0, max: 20000 },
  "fluid-ada": { min: 0, max: 5000 },
  "trop-i": { min: 0, max: 1000 },
  "trop-t": { min: 0, max: 1000 },
  ckmb: { min: 0, max: 2000 },
  crp: { min: 0, max: 2000 },
  pct: { min: 0, max: 1000 },
  bnp: { min: 0, max: 100000 },
  ntprobnp: { min: 0, max: 500000 },
  ddimer: { min: 0, max: 500 },
  // loop7 M6: fibrinogen was the one numeric analyte with no bound —
  // 999999 mg/dL was accepted/flagged/stored. 5000 mg/dL = 50 g/L,
  // beyond total plasma protein; real acute-phase peaks stay far below.
  fibrinogen: { min: 0, max: 5000 },
  galacto: { min: 0, max: 100 },
  bdg: { min: 0, max: 100000 },
  il6: { min: 0, max: 1000000 },
  bhb: { min: 0, max: 30 },
  "osm-gap": { min: -100, max: 200 },
  cortisol: { min: 0, max: 500 },
  "csf-wbc": { min: 0, max: 100000 },
  "csf-rbc": { min: 0, max: 1000000 },
  "csf-protein": { min: 0, max: 2000 },
  "csf-glucose": { min: 0, max: 2000 },
  "vanco-trough": { min: 0, max: 500 },
  "amik-peak": { min: 0, max: 500 },
  "amik-trough": { min: 0, max: 500 },
  "genta-peak": { min: 0, max: 500 },
  "genta-trough": { min: 0, max: 500 },
  digoxin: { min: 0, max: 50 },
  phenytoin: { min: 0, max: 200 },
  valproate: { min: 0, max: 1000 },
  tacrolimus: { min: 0, max: 200 },
  salicylate: { min: 0, max: 200 },
  esr: { min: 0, max: 300 },
  iron: { min: 0, max: 1000 },
  ferritin: { min: 0, max: 100000 },
  tibc: { min: 0, max: 2000 },
  b12: { min: 0, max: 10000 },
  folate: { min: 0, max: 200 },
  tsh: { min: 0, max: 1000 },
  ft4: { min: 0, max: 50 },
  ft3: { min: 0, max: 100 },
  vitd: { min: 0, max: 500 },
  pth: { min: 0, max: 5000 },
  chol: { min: 0, max: 2000 },
  tg: { min: 0, max: 20000 },
  hdl: { min: 0, max: 500 },
  ldl: { min: 0, max: 2000 },
  vldl: { min: 0, max: 2000 },
  tprotein: { min: 0, max: 20 },
  globulin: { min: 0, max: 20 },
  "ag-ratio": { min: 0, max: 10 },
  "uric-acid": { min: 0, max: 50 },
  "cystatin-c": { min: 0, max: 50 },
  "u-ph": { min: 0, max: 14 },
  "u-sg": { min: 0.9, max: 1.1 },
  "u-pus": { min: 0, max: 10000 },
  "u-rbc": { min: 0, max: 10000 },
  "u-protein-24h": { min: 0, max: 50000 },
  c3: { min: 0, max: 1000 },
  c4: { min: 0, max: 1000 },
  afp: { min: 0, max: 1000000 },
  cea: { min: 0, max: 100000 },
  ca125: { min: 0, max: 100000 },
  ca199: { min: 0, max: 1000000 },
  psa: { min: 0, max: 100000 },
};

/**
 * Extreme-but-recordable warning (M6): values beyond the old hard-stop
 * floors are accepted and flag critical, but the clinician is told to
 * double-check decimal/unit before confirming. Returns null otherwise.
 */
const EXTREME_FLOORS: Record<string, number> = {
  ph: 6.0, pco2: 5, po2: 10, hco3: 1, na: 80, k: 0.5, cl: 40, ca: 2,
  ica: 0.2, mg: 0.1, po4: 0.2, glucose: 5, hb: 1, hct: 3, albumin: 0.5,
  creat: 0.05, urea: 1, spo2: 10, scvo2: 5, osmolality: 150, inr: 0.3,
  pt: 5, aptt: 10,
};
export function extremeValueWarning(analyteId: string, value: number): string | null {
  const floor = own(EXTREME_FLOORS, analyteId);
  // loop25: a non-finite value is not an extreme value — NaN compared
  // false against the floor and printed "NaN is an extreme value".
  if (floor === undefined || !Number.isFinite(value) || !(value < floor)) return null;
  return `${formatPlainDecimal(value)} is an extreme value — it WILL be recorded and flagged critical, but double-check the decimal point and unit against the printed report before confirming`;
}

export function plausibilityError(analyteId: string, value: number): string | null {
  if (typeof value !== "number" || !Number.isFinite(value))
    return "value is not a finite number — check the entry and re-enter";
  const b = own(PLAUSIBILITY, analyteId);
  if (!b) return value < 0 && analyteId !== "be" ? "negative values are not accepted for this analyte" : null;
  if (value < b.min || value > b.max) {
    return `${formatPlainDecimal(value)} is outside the plausible range (${b.min}–${b.max}) for this analyte — check for a decimal-point or unit slip (e.g. SI vs conventional units) and re-enter`;
  }
  return null;
}

/**
 * Unit-toggle conversion-or-nothing (loop4 M4), pure for testing.
 * Returns the next alt index and the converted display string, or
 * { refused: true } when the field holds digits that cannot convert
 * (malformed, or implausible in the CURRENT unit) — the toggle must
 * then be refused outright, never relabel the same digits in the alt
 * unit (creatinine "80" mg/dL silently becoming 80 µmol/L). An empty
 * field toggles freely. Returns null when the analyte has no alts.
 */
export function cycleUnitValue(
  analyteId: string,
  raw: string,
  curAltIndex: number,
): { nextAltIndex: number; shown: string } | { refused: true } | null {
  const alts = own(ANALYTE_ALT_UNITS, analyteId);
  if (!alts || alts.length === 0) return null;
  // loop26: a NaN/fractional/out-of-range alt index (or junk raw) used
  // to throw inside toAltUnit — refuse the toggle instead of relabelling.
  if (typeof raw !== "string" || !Number.isInteger(curAltIndex) ||
      curAltIndex < -1 || curAltIndex > alts.length - 1)
    return { refused: true };
  const next = curAltIndex >= alts.length - 1 ? -1 : curAltIndex + 1;
  const text = raw.trim();
  if (text === "") return { nextAltIndex: next, shown: raw };
  const parsed = parseLabInput(text, {
    allowNegative: analyteId === "be",
    ambiguousDotThousands: isAmbiguousDotThousands(analyteId),
  });
  if (!parsed) return { refused: true };
  const primary =
    curAltIndex >= 0 && alts[curAltIndex]
      ? fromAltUnit(parsed.value, alts[curAltIndex])
      : parsed.value;
  // loop21 M1: conversion underflow/overflow refuses the toggle —
  // alt tiny -> primary 0 passed plausibility (min 0) as a false "0".
  if (!Number.isFinite(primary) || (primary === 0 && parsed.value !== 0))
    return { refused: true };
  if (plausibilityError(analyteId, primary)) return { refused: true };
  const shownValue = next === -1 ? primary : toAltUnit(primary, alts[next]);
  if (!Number.isFinite(shownValue) || (shownValue === 0 && primary !== 0))
    return { refused: true };
  const dec = next === -1 ? 3 : alts[next].decimals;
  const censor = parsed.censored ?? "";
  const rounded = roundBoundOutward(shownValue, dec, censor);
  if (!Number.isFinite(rounded)) return { refused: true };
  // Censored bounds round OUTWARD (loop6 W1): "<54" mg/dL toggles to
  // "<2.9" mmol/L and back to a bound still ≤54 — the critical-low
  // guarantee can never be rounded away. A nonzero value never
  // collapses to a false "0" at display precision (loop20 m1), and
  // the shown string is grid-safe (loop21 M2: cholesterol 212.684
  // pads to "212.6840" so toggling back is never stuck refused).
  const shown = formatGridReading(
    rounded === 0 && shownValue !== 0 ? shownValue : rounded, analyteId, censor,
  );
  if (shown === null) return { refused: true };
  return { nextAltIndex: next, shown };
}

// ─── Custom-range validation + critical safety net (F-18) ────────────────────
const round2 = (x: number) => Math.round(x * 100) / 100;

/**
 * How far a custom low/high may move from the published bound (M7):
 * half the published range width in either direction. A decimal-slip
 * custom range (K 1–10, Na low 120) can therefore never mask a whole
 * abnormal tier, while a genuine lab-to-lab difference still fits.
 * Floor analytes (high = 9999 sentinel) scale off the low bound;
 * ceiling analytes (low = 0) scale off the high bound.
 */
export function customBoundLimits(published: RangeSet): {
  lowMin: number; lowMax: number; highMin: number; highMax: number;
} {
  // loop26: a non-finite/junk published bound has no usable window —
  // return finite zero limits (both callers guard finite first, so this
  // only closes the direct-API NaN-limits corner), and saturate
  // extreme-finite arithmetic so limits are always finite.
  const pLow = published?.low, pHigh = published?.high;
  if (typeof pLow !== "number" || typeof pHigh !== "number" ||
      !Number.isFinite(pLow) || !Number.isFinite(pHigh))
    return { lowMin: 0, lowMax: 0, highMin: 0, highMax: 0 };
  const sat = (x: number) =>
    Number.isNaN(x) ? 0 : Math.max(-Number.MAX_VALUE, Math.min(Number.MAX_VALUE, x));
  const floorOnly = published.high >= 9999;
  const ceilingOnly = published.low === 0 && !floorOnly;
  const w = floorOnly
    ? Math.abs(published.low) || 1
    : ceilingOnly
      ? Math.abs(published.high) || 1
      : Math.abs(published.high - published.low) || 1;
  const half = w / 2;
  return {
    lowMin: sat(published.low - half),
    lowMax: sat(published.low + half),
    highMin: sat(floorOnly ? published.high : published.high - half),
    highMax: sat(floorOnly ? published.high : published.high + half),
  };
}

export function validateCustomRange(
  r: RangeSet,
  published: RangeSet | null,
  flagMode?: "range" | "ceiling" | "floor",
): string[] {
  const errors: string[] = [];
  // loop27: a null/junk candidate container validates as all-missing
  // (errors below), never throws on r.low.
  if (!r || typeof r !== "object") r = {} as RangeSet;
  // No published range for this band (W7): a custom must not invent
  // flagging where the app says "verification pending".
  if (!published)
    errors.push("No published reference range exists for this analyte/age band — a custom range cannot be set here (flagging would be invented).");
  if (![r.low, r.high].every(Number.isFinite)) errors.push("Low and High must be numbers.");
  // loop25 defense-in-depth: a present-but-non-finite optional threshold
  // (NaN critLow compared false everywhere and validated clean) is an
  // error, exactly as a non-finite Low/High is. Comparisons below only
  // run on finite values so error text never carries NaN/Infinity.
  for (const [name, v] of [["Critical low", r.critLow], ["Critical high", r.critHigh],
    ["Category threshold", r.catHigh], ["Borderline floor", r.borderlineLow]] as const)
    if (v !== undefined && !Number.isFinite(v)) errors.push(`${name} must be a number.`);
  const fin = (v?: number): v is number => v !== undefined && Number.isFinite(v);
  if (Number.isFinite(r.low) && Number.isFinite(r.high) && r.low >= r.high)
    errors.push("Low must be below High.");
  if (fin(r.critLow) && Number.isFinite(r.low) && r.critLow >= r.low)
    errors.push("Critical low must be below Low (otherwise normal values flag CRITICAL).");
  if (fin(r.critHigh) && Number.isFinite(r.high) && r.critHigh <= r.high)
    errors.push("Critical high must be above High (otherwise normal values flag CRITICAL).");
  if (fin(r.catHigh) && Number.isFinite(r.high) && r.catHigh <= r.high)
    errors.push("Category threshold must be above High.");
  if (fin(r.catHigh) && fin(r.critHigh) && r.catHigh > r.critHigh)
    errors.push("Category threshold must not exceed Critical high (it could never flag).");
  if (flagMode === "ceiling" && published && r.low !== published.low)
    errors.push("Ceiling analyte: Low is not used and cannot be raised — only the ceiling (High) is customisable.");
  if (flagMode === "floor" && published && r.high !== published.high)
    errors.push("Floor analyte: High is not used and cannot be lowered — only the floor (Low) is customisable.");
  if (fin(r.borderlineLow) && Number.isFinite(r.low) && r.borderlineLow >= r.low)
    errors.push("Borderline floor must be below Low.");
  if (published && [r.low, r.high, published.low, published.high].every(Number.isFinite)) {
    const lim = customBoundLimits(published);
    if (r.low < lim.lowMin || r.low > lim.lowMax)
      errors.push(
        `Low ${r.low} is too far from the published low ${published.low} (allowed ${round2(lim.lowMin)}–${round2(lim.lowMax)}) — a custom range must not mask abnormality or be a decimal slip. Check the unit and value.`,
      );
    if (r.high < lim.highMin || r.high > lim.highMax)
      errors.push(
        `High ${r.high} is too far from the published high ${published.high} (allowed ${round2(lim.highMin)}–${round2(lim.highMax)}) — a custom range must not mask abnormality or be a decimal slip. Check the unit and value.`,
      );
  }
  if (published) {
    // A non-finite published threshold is treated as absent here (it
    // cannot be a safety net); a non-finite candidate threshold already
    // errored above and is never interpolated into an error string.
    if (fin(published.critLow) && r.critLow === undefined)
      errors.push("Critical low cannot be deleted — the published critical threshold stays as a safety net.");
    if (fin(published.critHigh) && r.critHigh === undefined)
      errors.push("Critical high cannot be deleted — the published critical threshold stays as a safety net.");
    if (
      fin(published.critLow) &&
      fin(r.critLow) &&
      r.critLow < published.critLow
    )
      errors.push(
        `Critical low ${r.critLow} is looser than the published ${published.critLow} — the published threshold will still flag first (safety net).`,
      );
    if (
      fin(published.critHigh) &&
      fin(r.critHigh) &&
      r.critHigh > published.critHigh
    )
      errors.push(
        `Critical high ${r.critHigh} is looser than the published ${published.critHigh} — the published threshold will still flag first (safety net).`,
      );
  }
  return errors;
}

/**
 * Settings re-save merge (m4): editing low/high/crit must preserve a
 * previously stored category/borderline threshold instead of silently
 * reverting it to published.
 */
export function mergeCustomCandidate(
  existing: RangeSet | null,
  candidate: RangeSet,
): RangeSet {
  // loop25: a non-finite stored/candidate threshold is dropped, never
  // kept (catHigh Infinity passed `cat > high` and survived the merge).
  // loop26: the spread also retained non-finite/junk low/high/critLow/
  // critHigh (and any extra keys) verbatim — build the RangeSet
  // explicitly instead. A non-finite optional ≡ omitted; a non-finite
  // low/high ≡ the existing bound, and with no existing bound it
  // degenerates to low === high, which validateCustomRange blocks —
  // never an invented saveable range, never a non-finite survivor.
  const finOrUndef = (v?: number) => (v !== undefined && Number.isFinite(v) ? v : undefined);
  const low =
    finOrUndef(candidate?.low) ?? finOrUndef(existing?.low) ??
    finOrUndef(candidate?.high) ?? finOrUndef(existing?.high) ?? 0;
  const high = finOrUndef(candidate?.high) ?? finOrUndef(existing?.high) ?? low;
  const critLow = finOrUndef(candidate?.critLow);
  const critHigh = finOrUndef(candidate?.critHigh);
  const cat = finOrUndef(candidate?.catHigh) ?? finOrUndef(existing?.catHigh);
  const border = finOrUndef(candidate?.borderlineLow) ?? finOrUndef(existing?.borderlineLow);
  return {
    low,
    high,
    critLow,
    critHigh,
    // Kept only while still valid against the edited bounds — an
    // obsolete threshold the UI cannot edit must not wedge saving.
    catHigh:
      cat !== undefined && cat > high && (critHigh === undefined || cat <= critHigh)
        ? cat : undefined,
    borderlineLow: border !== undefined && border < low ? border : undefined,
  };
}

/**
 * Effective range = custom low/high, but critical (and category)
 * thresholds are the EARLIER-triggering of custom vs published. A custom
 * range can tighten critical flagging, never delete or loosen it.
 */
export function effectiveRange(
  custom: RangeSet | null,
  published: RangeSet | null,
  flagMode?: "range" | "ceiling" | "floor",
): RangeSet | null {
  // loop25 defense-in-depth: non-finite fields behave as omitted, never
  // as values. A NaN critLow previously survived Math.max and deleted
  // the published critical safety net; a NaN low/high produced a NaN
  // window that flags everything "normal". A published range with
  // non-finite/inverted bounds cannot flag at all -> null (W7 spirit).
  const finOrUndef = (v?: number) => (v !== undefined && Number.isFinite(v) ? v : undefined);
  if (!published || !Number.isFinite(published.low) || !Number.isFinite(published.high) ||
      published.low >= published.high)
    return null; // W7: never invent flagging
  published = {
    low: published.low, high: published.high,
    critLow: finOrUndef(published.critLow), critHigh: finOrUndef(published.critHigh),
    catHigh: finOrUndef(published.catHigh), borderlineLow: finOrUndef(published.borderlineLow),
  };
  if (!custom) return published;
  custom = {
    low: Number.isFinite(custom.low) ? custom.low : published.low,
    high: Number.isFinite(custom.high) ? custom.high : published.high,
    critLow: finOrUndef(custom.critLow), critHigh: finOrUndef(custom.critHigh),
    catHigh: finOrUndef(custom.catHigh), borderlineLow: finOrUndef(custom.borderlineLow),
  };
  let critLow =
    custom.critLow === undefined
      ? published.critLow
      : published.critLow === undefined
        ? custom.critLow
        : Math.max(custom.critLow, published.critLow);
  let critHigh =
    custom.critHigh === undefined
      ? published.critHigh
      : published.critHigh === undefined
        ? custom.critHigh
        : Math.min(custom.critHigh, published.critHigh);
  const catHigh =
    custom.catHigh === undefined
      ? published.catHigh
      : published.catHigh === undefined
        ? custom.catHigh
        : Math.min(custom.catHigh, published.catHigh);
  // M7: clamp stored/imported custom low/high into the allowed window
  // around the published bounds, so even a pre-existing decimal-slip
  // range cannot mask an abnormal tier.
  const lim = customBoundLimits(published);
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  let low = clamp(custom.low, lim.lowMin, lim.lowMax);
  let high = clamp(custom.high, lim.highMin, lim.highMax);
  if (low >= high) {
    // Degenerate clamp (very narrow published range): fall back to published.
    low = published.low;
    high = published.high;
  }
  // W8: ceiling/floor unused bound is pinned to published — a raised
  // ceiling "low" must never become live in censored flagging.
  if (flagMode === "ceiling") low = published.low;
  if (flagMode === "floor") high = published.high;
  // Category threshold can never sit above the effective critical high.
  let cat = catHigh !== undefined && critHigh !== undefined ? Math.min(catHigh, critHigh) : catHigh;
  // Clamp safety (W7): if clamping left a critical/category threshold
  // INSIDE the displayed low–high window, values inside the custom
  // range would flag CRITICAL/CATEGORY — fall back to published bounds.
  if (
    (critLow !== undefined && critLow >= low) ||
    (critHigh !== undefined && critHigh <= high) ||
    (cat !== undefined && cat <= high)
  ) {
    low = published.low;
    high = published.high;
    if (flagMode === "ceiling") low = published.low;
    if (flagMode === "floor") high = published.high;
    // A stored threshold inside even the published window is invalid —
    // revert that threshold to published rather than flagging normals.
    if (critLow !== undefined && critLow >= low) critLow = published.critLow;
    if (critHigh !== undefined && critHigh <= high) critHigh = published.critHigh;
    if (cat !== undefined && cat <= high) cat = published.catHigh;
  }
  // m6: borderline only against a bound the user actually set/kept —
  // a custom low drops the published borderline unless explicitly set.
  const borderlineLow =
    custom.borderlineLow !== undefined && custom.borderlineLow < low
      ? custom.borderlineLow
      : custom.low === published.low
        ? published.borderlineLow
        : undefined;
  return { low, high, critLow, critHigh, catHigh: cat, borderlineLow };
}
