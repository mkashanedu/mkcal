/**
 * Shared plausibility gates for scores / calculators (reaudit-loop4-2
 * M5 + generalisation sweep). One rule everywhere: a blank, zero, NaN
 * or absurd typed value must never print as a green/complete/normal
 * result or an extreme dose — it warns or blocks, with the reason on
 * screen. Pure + unit-tested; UIs wire these helpers in.
 */

/** Plausible paediatric weight window used across the app. */
export const PAEDS_WEIGHT_MIN_KG = 0.5;
export const PAEDS_WEIGHT_MAX_KG = 150;

export function isPlausibleWeightKg(w: number): boolean {
  return Number.isFinite(w) && w >= PAEDS_WEIGHT_MIN_KG && w <= PAEDS_WEIGHT_MAX_KG;
}

/** Warning text when a weight was ENTERED but is implausible; null when
 *  blank (nothing entered yet) or plausible. */
export function weightImplausibleWarning(w: number, entered: boolean): string | null {
  if (!entered) return null;
  if (!Number.isFinite(w) || w <= 0)
    return "Weight is not a valid number — re-check the entry; no dose is calculated from it.";
  if (!isPlausibleWeightKg(w))
    return `Weight ${w} kg is outside the plausible paediatric range (${PAEDS_WEIGHT_MIN_KG}–${PAEDS_WEIGHT_MAX_KG} kg) — re-check for a decimal/unit slip; no dose is calculated from it.`;
  return null;
}

export function inPlausibleRange(v: number, lo: number, hi: number): boolean {
  return Number.isFinite(v) && v >= lo && v <= hi;
}

/** Fluid bolus volume with the 1 L-per-bolus cap every surface uses. */
export function cappedBolusMl(mlPerKg: number, weightKg: number, capMl = 1000): number {
  return Math.min(Math.round(mlPerKg * weightKg), capMl);
}

/**
 * Dextrose volume range with the Harriet Lane 24e resuscitation
 * front-card ceiling: maximum single dose 25 GRAMS (D10 250 mL,
 * D25 100 mL, D50 50 mL) — 25 g, never 25 mL. Both ends of the
 * range are capped, a fully capped range collapses to the single
 * capped volume, and `capped` lets the UI say "max 25 g" out loud
 * whenever the ceiling actually cut the weight-based figure.
 */
export function cappedDextroseMl(
  loMlPerKg: number, hiMlPerKg: number, weightKg: number, capMl: number,
): { text: string; capped: boolean; lo: number; hi: number } {
  const rawLo = loMlPerKg * weightKg;
  const rawHi = hiMlPerKg * weightKg;
  const lo = roundSmallDose(Math.min(rawLo, capMl));
  const hi = roundSmallDose(Math.min(rawHi, capMl));
  return { text: lo === hi ? `${hi}` : `${lo}–${hi}`, capped: rawHi > capMl, lo, hi };
}

/**
 * Round a small dose/energy for display without ever printing 0 for a
 * real dose or overshooting by coarse rounding (reaudit-loop4-2 M4/m5:
 * adenosine 0.06 mg printed 0.1, sync 0.3 J printed 0 J, antidotes
 * printed 0 mg at 0.3 kg). >=10: whole; >=1: 1 dp; >=0.1: 2 dp;
 * below: 3 dp (4 dp under 0.01 so 0.003 mg stays 0.003).
 */
export function roundSmallDose(n: number): number {
  if (!Number.isFinite(n) || n === 0) return 0;
  const a = Math.abs(n);
  const dp = a >= 10 ? 0 : a >= 1 ? 1 : a >= 0.1 ? 2 : a >= 0.01 ? 3 : 4;
  const r = +n.toFixed(dp);
  // A real positive dose must never round to a printed 0.
  return r === 0 && n > 0 ? +n.toFixed(4) : r;
}

export interface InterpolatedRefs {
  refs: [number, number, number, number, number];
  /** Anchor ages (months) the reference was taken/interpolated between. */
  anchorLowMonths: number;
  anchorHighMonths: number;
  interpolated: boolean;
}

/**
 * Growth reference at an in-between age: LINEARLY INTERPOLATE between
 * the bracketing anchor rows instead of silently scoring against the
 * nearest anchor while labelling it as the entered age
 * (reaudit-loop4-2 M3: 30 mo was scored vs the 24-mo row, printed as
 * "Reference at 30 mo"). Returns the anchors used so the UI can label
 * them honestly. Null outside the table / non-finite age.
 */
export function interpolateAnchorRefs(
  ageMonths: number,
  table: Record<number, [number, number, number, number, number]>,
): InterpolatedRefs | null {
  if (!Number.isFinite(ageMonths)) return null;
  const keys = Object.keys(table).map(Number).sort((a, b) => a - b);
  if (keys.length === 0 || ageMonths < keys[0] || ageMonths > keys[keys.length - 1]) return null;
  const exact = keys.find((k) => k === ageMonths);
  if (exact !== undefined)
    return { refs: table[exact], anchorLowMonths: exact, anchorHighMonths: exact, interpolated: false };
  let lo = keys[0];
  let hi = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (ageMonths > keys[i] && ageMonths < keys[i + 1]) { lo = keys[i]; hi = keys[i + 1]; break; }
  }
  const t = (ageMonths - lo) / (hi - lo);
  const refs = table[lo].map((v, i) => +(v + t * (table[hi][i] - v)).toFixed(2)) as
    [number, number, number, number, number];
  return { refs, anchorLowMonths: lo, anchorHighMonths: hi, interpolated: true };
}

/**
 * Strict numeric parse for typed clinical inputs (reaudit-loop5-2 M3 +
 * parse-truncation census): parseFloat("15.5") is fine but
 * parseFloat("15abc") = 15 and parseFloat("1,000") = 1 silently
 * truncate a mistyped/pasted entry past every lib gate, and parseInt
 * truncated a fractional GCS 15.5 -> 15 before bigScore could reject
 * it. strictNumber accepts only a plain decimal (optional sign, digits
 * with at most one decimal point); anything else is NaN, which every
 * plausibility gate already blocks/warns on. Blank is NaN too — callers
 * distinguish blank via the raw string, as they already do.
 */
export function strictNumber(raw: string): number {
  const s = raw.trim();
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
  return Number(s);
}

/** WHO-median-approximation expected weight (kg) for age — the same
 *  approximation the Emergency tab and DoseCheck use. */
export function expectedWeightKgForAge(ageYears: number): number {
  return ageYears < 1
    ? 3.2 + ageYears * 6
    : ageYears < 13
      ? 9.5 + (ageYears - 1) * 2.5
      : 40 + (ageYears - 13) * 4;
}

/**
 * Weight-for-age contradiction (reaudit-loop5-2 W3): charcoal took
 * 0.5 kg + "14 yr" into the Nelson adolescent band and printed 50 g
 * (100 g/kg); 100 kg + "11 yr" printed the 50 g child cap. Age and
 * weight were never cross-checked. Bounds are the DoseCheck wide
 * block bounds (0.3x–2.5x expected) so obesity/malnutrition alone do
 * not block — only a gross contradiction (decimal slip, months typed
 * as years) does. Returns the warning text, or null when consistent
 * (or when age/weight is not a usable number — other gates own that).
 */
export function weightAgeContradiction(weightKg: number, ageYears: number): string | null {
  if (!Number.isFinite(weightKg) || weightKg <= 0) return null;
  if (!Number.isFinite(ageYears) || ageYears < 0 || ageYears > 18) return null;
  const expected = expectedWeightKgForAge(ageYears);
  // Newborn floor (reaudit-loop6-2 m3): a real 500 g preterm at age 0
  // sat below 0.3x the 3.2 kg term expectation and got "contradiction"
  // instead of a dose + specialist note. In the first month the lower
  // bound is an absolute 0.4 kg (below the 0.5 kg plausibility gate
  // anyway); 1-3 months 1.0 kg. Older infants keep 0.3x expected, so
  // 0.5 kg at 6 months / 14 years still blocks.
  const lowerBound = ageYears < 1 / 12 ? 0.4 : ageYears < 0.25 ? 1.0 : expected * 0.3;
  if (weightKg < lowerBound || weightKg > expected * 2.5)
    return `Weight ${weightKg} kg contradicts age ${ageYears} yr (expected roughly ${Math.round(expected)} kg) — re-check BOTH entries (decimal slip, or months entered as years). No dose is calculated until they agree; if both are truly correct, verify manually / poison-centre advice.`;
  return null;
}

/**
 * ABG mutually-impossible combinations (reaudit-loop5-2 W2): each
 * optional value was range-gated alone, never cross-checked, so
 * Na 80 / Cl 160 printed anion gap −104 labelled "Normal Anion Gap"
 * inside a green "Normal acid-base status", and PaO2 700 on FiO2 21%
 * printed P/F 3333 "Normal oxygenation" with A–a −600 mmHg. A
 * transcription slip is exactly what a cross-check exists to catch.
 * Bounds: AG roughly −5…40 (normal ~12 per the screen's own stepwise
 * text; negative AG beyond −5 and AG >40 are not survivable/reportable
 * physiology, they are entry errors); P/F >700 exceeds what 100%
 * oxygen can produce; A–a gradient <0 means PaO2 above alveolar PO2 —
 * impossible at the entered FiO2. Any hit = contradiction warning and
 * the result must never render green/"Normal".
 */
export function abgImpossibleCombos(input: {
  ag?: number | null;
  /** Albumin-corrected AG — tested TOO, both directions (reaudit-
   *  loop6-2 W1): raw AG −4 with albumin 6.0 corrected to −9 and
   *  printed "Normal Anion Gap" in a green box because only the raw
   *  gap was contradiction-tested; mirror raw 35 / corrected 43.8
   *  printed High with no flag. The classified (effective) gap and
   *  the raw measured gap must BOTH be physiologically possible. */
  agCorrected?: number | null;
  pfRatio?: number | null;
  aaGradient?: number | null;
}): string[] {
  const warnings: string[] = [];
  if (input.ag != null && Number.isFinite(input.ag) && (input.ag < -5 || input.ag > 40))
    warnings.push(`Anion gap ${input.ag} is physiologically impossible (normal ~12; plausible roughly −5 to 40) — Na⁺/Cl⁻/HCO₃ entries contradict each other. Re-check for a transcription/unit slip; do not interpret this gas until they agree.`);
  if (input.agCorrected != null && Number.isFinite(input.agCorrected) && (input.agCorrected < -5 || input.agCorrected > 40))
    warnings.push(`Albumin-corrected anion gap ${input.agCorrected} is physiologically impossible (normal ~12; plausible roughly −5 to 40) — Na⁺/Cl⁻/HCO₃/albumin entries contradict each other. Re-check for a transcription/unit slip (albumin g/dL, not g/L); do not interpret this gas until they agree.`);
  if (input.pfRatio != null && Number.isFinite(input.pfRatio) && input.pfRatio > 700)
    warnings.push(`P/F ratio ${input.pfRatio} is impossible (PaO₂ cannot exceed alveolar PO₂ at the entered FiO₂) — re-check PaO₂ and FiO₂ entries. This is not "normal oxygenation".`);
  if (input.aaGradient != null && Number.isFinite(input.aaGradient) && input.aaGradient < 0)
    warnings.push(`A–a gradient ${input.aaGradient} mmHg is negative — arterial PaO₂ cannot exceed alveolar PO₂. PaO₂/FiO₂ entries contradict each other; re-check both.`);
  return warnings;
}

/**
 * Entered-but-implausible warning for an optional field
 * (reaudit-loop5-2 M6): an optional value typed outside its plausible
 * range used to vanish silently, indistinguishable from "assessed,
 * normal". Returns warning text when the field was entered but is not
 * a usable number in [lo, hi]; null when blank or plausible.
 */
export function enteredImplausibleWarning(
  label: string, raw: string, lo: number, hi: number, unitHint = "",
): string | null {
  if (raw.trim() === "") return null;
  const v = strictNumber(raw);
  if (inPlausibleRange(v, lo, hi)) return null;
  return `${label} "${raw.trim()}" is outside the plausible range (${lo}–${hi}${unitHint}) — it was NOT used. Re-check the entry${unitHint ? " and units" : ""}.`;
}

/** Plausible paediatric age window (years) — one gate everywhere
 *  (reaudit-loop6-2 M2: emergency accepted age 100 yr as "valid"). */
export function isPlausibleAgeYears(ageYears: number): boolean {
  return Number.isFinite(ageYears) && ageYears >= 0 && ageYears <= 18;
}

/**
 * SIPA extreme-vitals override (reaudit-loop6-2 M5): HR 30 + SBP 260
 * (age 5) gave SIPA 0.12 GREEN "within normal limits"; HR 250 + SBP
 * 260 (age 10) gave 0.96 green. Each value passed its own range
 * gate, but the combination is peri-arrest / severe hypertension —
 * Acker thresholds are shock-screen cutoffs, not a normal-vitals
 * certificate. Extreme HR/SBP bands force amber/red whatever the
 * ratio says. Bands (SIPA is validated 4-16 yr): red HR <=40 or
 * >=220, SBP >=200 or below the PALS hypotension threshold for age
 * (70+2xage 1-10 yr, 90 >10 yr); amber HR <60 or >160, SBP >=160.
 * Returns null only when no vital is itself extreme.
 */
export function sipaExtremeVitals(
  hr: number, sbp: number, ageYears: number,
): { level: "amber" | "red"; label: string } | null {
  if (!Number.isFinite(hr) || !Number.isFinite(sbp)) return null;
  const hypoThreshold = ageYears > 10 ? 90 : ageYears >= 1 ? 70 + 2 * ageYears : 70;
  // Age-banded extreme thresholds (loop7-2 M3): the old age-blind
  // HR>160 / SBP>=160 let HR 160 + SBP 159 at age 5 print green
  // "within normal limits". Bands approximate AAP stage-2 / PALS
  // tachycardia territory by age (SIPA validated 4-16 yr); they only
  // ever ADD an amber/red override, never clear a ratio alert.
  const sbpAmber = !Number.isFinite(ageYears) || ageYears <= 6 ? 120
    : ageYears <= 10 ? 130 : ageYears <= 13 ? 140 : 150;
  // Just-below-band greens tightened (loop10-2 M5): HR 130-139 at
  // 4-6 yr and HR 65 at 7-10 yr printed green "within normal
  // limits". Bands only ADD amber, never clear a ratio alert.
  const hrAmber = !Number.isFinite(ageYears) || ageYears <= 6 ? 130
    : 120;
  // Low side age-banded too (loop8-2 M3), inclusive ceiling (M5):
  // HR 65 at 7-10 yr is amber, not green.
  const hrLowAmber = !Number.isFinite(ageYears) ? 60
    : ageYears <= 6 ? 75 : ageYears <= 10 ? 65 : 60;
  const red: string[] = [];
  const amber: string[] = [];
  if (hr <= 40) red.push(`HR ${hr}/min is peri-arrest bradycardia`);
  else if (hr <= hrLowAmber) amber.push(`HR ${hr}/min is bradycardic for this age`);
  if (hr >= 220) red.push(`HR ${hr}/min is extreme tachycardia`);
  else if (hr >= hrAmber) amber.push(`HR ${hr}/min is markedly tachycardic for this age`);
  if (sbp >= 200) red.push(`SBP ${sbp} mmHg is severe hypertension`);
  else if (sbp >= sbpAmber + 40) red.push(`SBP ${sbp} mmHg is severe hypertension for this age`);
  else if (sbp >= sbpAmber) amber.push(`SBP ${sbp} mmHg is markedly hypertensive for this age`);
  if (Number.isFinite(ageYears) && ageYears >= 1 && sbp < hypoThreshold)
    red.push(`SBP ${sbp} mmHg is below the PALS hypotension threshold (${hypoThreshold} mmHg) for this age`);
  else if (Number.isFinite(ageYears) && ageYears >= 1 && sbp <= hypoThreshold + 5)
    amber.push(`SBP ${sbp} mmHg is at/just above the PALS hypotension threshold (${hypoThreshold} mmHg) for this age`);
  if (red.length > 0)
    return { level: "red", label: `Vitals themselves are abnormal — ${red.join("; ")}. The SIPA ratio does NOT clear this child; assess/treat the vital signs first.` };
  if (amber.length > 0)
    return { level: "amber", label: `Vitals themselves are abnormal — ${amber.join("; ")}. The SIPA ratio does NOT clear this child; assess the vital signs, not just the ratio.` };
  return null;
}
