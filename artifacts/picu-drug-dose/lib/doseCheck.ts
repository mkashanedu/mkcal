/**
 * Dose Double-Check verdict logic — safe by construction.
 *
 * Audit failure mode: a prepared dose was compared against the wrong
 * basis and PASSED (e.g. a full per-day total checked as a single
 * dose, wrong route/indication row, age/weight band ignored, cap
 * basis/unit unverified). Rules here:
 *  - The selected formulary row's route/indication must match what
 *    the clinician says they prepared; mismatch = cannot verify.
 *  - Per-day rows are NEVER compared to a single prepared dose
 *    unless doses/day is confirmed AND agrees with the row's own
 *    stated frequency (parsed + enforced — a wrong doses/day entry
 *    is exactly the error a double-check exists to catch; fractional
 *    or <1 doses/day can never pass). A per-day row whose frequency
 *    is missing/unparseable (incl. every-other-day) cannot pass.
 *  - Per-hour/per-minute (infusion), BSA, FIXED and non-calculable
 *    rows cannot pass a bolus check. ANY absolute (non-per-kg) row —
 *    fixed, per-dose or per-day (reaudit2-2 C1: 37 absolute mg/day
 *    rows, 24 passing for a 3 kg infant) — cannot pass unless a
 *    structured age/weight band is present AND satisfied; fixed rows
 *    never pass here at all. Unknown doseBasis values cannot pass
 *    (whitelist: per-dose / per-day only).
 *  - Weight-for-age plausibility: an entered age grossly inconsistent
 *    with the weight (150 kg at 2 mo, 0.3 kg at 18 yr) cannot pass;
 *    no age entered = the pass states the cross-check was not done.
 *  - A pass on a row with no structured maximum cap of any kind says
 *    so — a per-kg range at large weight is not an adult-max check.
 *  - Age bands (min/max months) and structured caps (single, daily,
 *    daily-per-kg, age-specific, adult max, minimum floor, cumulative)
 *    are all enforced; both range ends are capped. A non-finite or
 *    implausible age/weight can never bypass a band.
 *  - Unknown basis/unit mismatch = "cannot-verify", never "pass".
 * Pure + unit-tested. UI: app/tool/[id].tsx dose-check must call
 * this and render the verdict verbatim.
 */
import type { DoseRange } from "../constants/drugs";

export interface DoseCheckInput {
  row: DoseRange;
  preparedDose: number; // in row.unit
  preparedUnit: string;
  weightKg: number;
  ageMonths?: number;
  routePrepared: string;
  /** Required only to check a per-day row against a single dose. */
  dosesPerDay?: number;
  /** Total already given, in row.unit — required when the row has a
   *  cumulative ceiling; without it the check cannot pass. */
  cumulativeAlreadyGiven?: number;
}

export type DoseCheckVerdict = "pass" | "fail" | "cannot-verify";

export interface DoseCheckResult {
  verdict: DoseCheckVerdict;
  reasons: string[];
  expectedLow?: number;
  expectedHigh?: number;
}

function norm(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Parse a formulary frequency string into the set of doses/day it
 * permits. Returns null when the frequency cannot be pinned down
 * (missing, every-other-day, free text) — the caller must then
 * cannot-verify rather than trust a user-entered doses/day.
 * Covers every distinct per-day frequency in the live dataset.
 */
export function allowedDosesPerDay(frequency?: string): number[] | null {
  if (!frequency) return null;
  const f = frequency.toLowerCase().replace(/[–—]/g, "-");
  if (/every other day|alternate day|qod/.test(f)) return null;
  // Weekly/monthly regimens are NOT doses/day (reaudit3-2 m2: "twice
  // weekly" used to parse as [2]/day). A per-day row stating a weekly
  // frequency cannot be pinned to a daily split — cannot-verify.
  if (/weekly|fortnightly|times?\s+(?:a\s+|per\s+|each\s+)?week|\bper\s+week\b|\ba\s+week\b|\/\s*week\b|every\s+(?:other\s+)?week|every\s+\d+(?:\s*-\s*\d+)?\s*weeks?\b|\bmonthly\b|times?\s+(?:a\s+|per\s+|each\s+)?month|\bper\s+month\b|\ba\s+month\b|every\s+\d+\s*days?\b/.test(f)) return null;
  // Word-number ranges: "once daily to twice daily" -> [1,2],
  // "three to four times" -> [3,4], "once daily to three times" -> [1,3]
  // (reaudit3-2 m2: these used to parse as only the upper end, so a
  // legitimate 1x/day prescription could never verify).
  const WORDNUM: Record<string, number> = { once: 1, one: 1, twice: 2, two: 2, three: 3, four: 4, five: 5, six: 6 };
  const wordRange = f.match(/\b(once|twice|one|two|three|four|five|six|\d+)\b(?:\s*(?:daily|a day|times(?:\s+daily)?))?\s*(?:to|-)\s*\b(once|twice|one|two|three|four|five|six|\d+)\b/);
  if (wordRange && /daily|times|a day/.test(f)) {
    const lo = WORDNUM[wordRange[1]] ?? parseInt(wordRange[1], 10);
    const hi = WORDNUM[wordRange[2]] ?? parseInt(wordRange[2], 10);
    if (lo < 1 || hi < lo || hi > 12) return null;
    return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  }
  // "once or twice daily" / "twice or three times daily" (reaudit-
  // loop6-2 m2): parsed as only the upper end ([2] / [3]), so a
  // legitimate lower split could never verify.
  const orRange = f.match(/\b(once|twice|one|two|three|four|five|six|\d+)\b(?:\s*(?:times\s+)?(?:daily|a day))?\s+or\s+\b(once|twice|one|two|three|four|five|six|\d+)\b/);
  if (orRange && /daily|times|a day/.test(f)) {
    const lo = WORDNUM[orRange[1]] ?? parseInt(orRange[1], 10);
    const hi = WORDNUM[orRange[2]] ?? parseInt(orRange[2], 10);
    if (lo < 1 || hi < lo || hi > 12) return null;
    return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  }
  // "2-3 divided doses" / "divided into 2-3 doses" (m2: was null).
  const dividedRange = f.match(/(\d+)\s*-\s*(\d+)\s+divided\s+doses|divided\s+into\s+(\d+)\s*-\s*(\d+)\s+doses/);
  if (dividedRange) {
    const lo = parseInt(dividedRange[1] ?? dividedRange[3], 10);
    const hi = parseInt(dividedRange[2] ?? dividedRange[4], 10);
    if (lo < 1 || hi < lo || hi > 12) return null;
    return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  }
  // "6-8 hourly" / "4 hourly" / "4-hourly" (m2: was null) — the
  // interval form without "every/q". Same math as the every-range.
  const hourlyRange = f.match(/\b(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*-?\s*hourly\b/);
  if (hourlyRange) {
    const lo = Math.ceil(24 / parseFloat(hourlyRange[2]));
    const hi = Math.floor(24 / parseFloat(hourlyRange[1]));
    if (lo < 1 || hi < lo || hi > 12) return null;
    return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  }
  const hourly = f.match(/\b(\d+(?:\.\d+)?)\s*-?\s*hourly\b/);
  if (hourly) {
    const per = 24 / parseFloat(hourly[1]);
    if (!Number.isInteger(per) || per < 1 || per > 12) return null;
    return [per];
  }
  // "once daily, or divided twice daily" (reaudit-loop5-2 m3): the
  // comma defeated the old /once daily or/ and it parsed as [2] only,
  // so a legitimate once-daily split could never verify.
  if (/once daily,?\s+or/.test(f)) {
    if (/\bbid\b|twice/.test(f)) return [1, 2];
    return null; // e.g. "once daily or ÷ q8-12 hr" — ambiguous split
  }
  // "in 2 divided doses" / "divided into 3 doses" (m3 safe-direction
  // gap: parsed null, cannot-verify — now pinned).
  const dividedDoses = f.match(/(?:in|into)\s+(\d+)\s+divided\s+doses|divided\s+into\s+(\d+)\s+doses/);
  if (dividedDoses) {
    const n = parseInt(dividedDoses[1] ?? dividedDoses[2], 10);
    if (n < 1 || n > 12) return null;
    return [n];
  }
  // Ranges of interval: every 6-8 hours / q8-12 hr / divided every 4-6 hr
  const range = f.match(/(?:every|q)\s*(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*(?:hr|hour|h\b)/);
  if (range) {
    const lo = Math.ceil(24 / parseFloat(range[2]));
    const hi = Math.floor(24 / parseFloat(range[1]));
    if (lo < 1 || hi < lo || hi > 12) return null;
    return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  }
  // "2-3 times daily", "BID-TID"
  const timesRange = f.match(/(\d+)\s*-\s*(\d+)\s*times/);
  if (timesRange) {
    const lo = parseInt(timesRange[1], 10);
    const hi = parseInt(timesRange[2], 10);
    if (lo < 1 || hi < lo || hi > 12) return null;
    return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  }
  if (/\bbid\b\s*-\s*\btid\b/.test(f)) return [2, 3];
  // "once daily or divided BID" / "once daily or BID for severe disease"
  // (checked before interval ranges: "once daily or ÷ q8-12 hr" is an
  // ambiguous split, not simply 2-3 doses/day).
  const every = f.match(/(?:every|q)\s*(\d+(?:\.\d+)?)\s*(?:hr|hour|h\b)/);
  if (every) {
    const per = 24 / parseFloat(every[1]);
    if (!Number.isInteger(per) || per < 1 || per > 12) return null;
    return [per];
  }
  if (/\bfour times\b|\bqid\b/.test(f)) return [4];
  if (/\bthree times\b|\btid\b/.test(f)) return [3];
  // "5 times daily" / "six times daily" / "3 times a day" (m3:
  // five/six and digit forms parsed null — safe direction, now pinned).
  const timesDaily = f.match(/\b(once|twice|one|two|three|four|five|six|seven|eight|\d+)\s+times\s+(?:daily|a day|per day)\b/);
  if (timesDaily) {
    const n = ({ once: 1, twice: 2, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 } as Record<string, number>)[timesDaily[1]] ?? parseInt(timesDaily[1], 10);
    if (n < 1 || n > 12) return null;
    return [n];
  }
  if (/\btwice\b|\bbid\b|divided twice/.test(f)) return [2];
  if (/once daily|once a day|^\s*daily\b|every 24/.test(f)) return [1];
  return null;
}

export function checkPreparedDose(input: DoseCheckInput): DoseCheckResult {
  const { row, preparedDose, weightKg } = input;
  const reasons: string[] = [];
  const cannot = (r: string): DoseCheckResult => ({ verdict: "cannot-verify", reasons: [r] });

  if (!Number.isFinite(preparedDose) || preparedDose <= 0) return cannot("Prepared dose must be a positive number.");
  if (!Number.isFinite(weightKg) || weightKg <= 0) return cannot("Weight is required to verify a weight-based dose.");
  if (weightKg < 0.3 || weightKg > 150)
    return cannot(`Weight ${weightKg} kg is outside the plausible paediatric range (0.3–150 kg) — re-check the entered weight before verifying any dose.`);
  // A non-finite age (e.g. "." typed in the age field -> NaN) must never
  // silently skip age bands: every comparison with NaN is false.
  if (input.ageMonths !== undefined && (!Number.isFinite(input.ageMonths) || input.ageMonths < 0 || input.ageMonths > 216))
    return cannot("Age is not a valid number of months (0–216) — enter the child's age correctly; an invalid age cannot bypass age bands.");
  // Weight-for-age plausibility (reaudit2-2 M5): 150 kg at 2 months and
  // 0.3 kg at 216 months both used to pass. Gross mismatch = cannot
  // verify (likely a wrong weight or age entry), never a clean pass.
  // Bounds are deliberately wide (0.3x-2.5x the WHO-median approximation
  // the Emergency tab uses) so obesity/malnutrition alone do not block.
  if (input.ageMonths !== undefined) {
    const ageYears = input.ageMonths / 12;
    const expected = ageYears < 1 ? 3.2 + ageYears * 6 : ageYears < 13 ? 9.5 + (ageYears - 1) * 2.5 : 40 + (ageYears - 13) * 4;
    if (weightKg < expected * 0.3 || weightKg > expected * 2.5)
      return cannot(`Weight ${weightKg} kg is implausible for age ${input.ageMonths} months (expected roughly ${Math.round(expected)} kg) — re-check the entered weight AND age before verifying any dose. If both are truly correct, verify manually against the formulary.`);
    // Tighter warn tier (reaudit3-2 M3): inside the wide block bounds a
    // decimal-slip weight still passed silently (10.5 kg at 2 mo,
    // 18 kg at 216 mo). Warn — do not block — outside 0.5x-1.8x.
    if (weightKg < expected * 0.5 || weightKg > expected * 1.8)
      reasons.push(`⚠ Weight ${weightKg} kg is unusual for age ${input.ageMonths} months (expected roughly ${Math.round(expected)} kg) — double-check the entered weight AND age; a decimal slip here changes every dose.`);
  }
  if (norm(input.preparedUnit) !== norm(row.unit))
    return cannot(`Unit mismatch: prepared in ${input.preparedUnit}, formulary row is in ${row.unit}. Convert and re-check — never compare across units.`);
  if (norm(input.routePrepared) !== norm(row.route))
    return cannot(`Route mismatch: prepared for ${input.routePrepared}, selected row is ${row.route}. Select the row matching the prepared route/indication.`);

  if (row.calculable === false) return cannot("This regimen is not weight-calculable (table/BSA/weight-band) — verify against the source table, not this checker.");
  const basis = row.doseBasis;
  if (basis === "per-hour" || basis === "per-minute")
    return cannot("This is an infusion rate, not a single dose — verify it in the infusion calculator.");
  if (basis === "bsa" || basis === "non-calculable")
    return cannot("This row is BSA-based/non-calculable — verify against the source, not this checker.");
  if (basis === "fixed")
    return cannot("This is a FIXED (non-weight-based) dose with no structured age/weight band in the dataset — this checker cannot confirm the band applies to this child. Verify the age/weight band in the formulary entry manually; a fixed adult dose must never pass for an infant here.");
  if (basis === undefined)
    return cannot("Dose basis (per-dose vs per-day) is not recorded for this row — cannot safely verify. Check the formulary entry manually.");
  // Whitelist (reaudit2-2 m1): an unrecognised basis string must never
  // fall through to per-dose logic and become passable.
  if (basis !== "per-dose" && basis !== "per-day")
    return cannot(`Dose basis "${basis}" is not one this checker can verify (per-dose / per-day only) — check the formulary entry manually.`);

  // Invalid structured caps/bands (reaudit3-2 m1, latent): a NaN or
  // negative cap used to be silently skipped while still counting as
  // "has a cap", producing a clean pass — and a NaN cumulative cap
  // printed "x + y <= NaN". One bad data edit must not reopen that:
  // any present-but-invalid cap/band field = cannot-verify.
  const capFields: [string, number | undefined][] = [
    ["max single dose", row.maxSingleDose_num], ["adult max", row.adultMaxDose_num],
    ["max daily dose", row.maxDailyDose_num], ["max daily dose/kg", row.maxDailyDosePerKg_num],
    ["cumulative max", row.maxCumulativeDose_num], ["minimum single dose", row.minSingleDose_num],
    ["minimum age", row.minAgeMonths], ["maximum age", row.maxAgeMonths],
    ["minimum weight", row.minWeightKg], ["maximum weight", row.maxWeightKg],
  ];
  for (const [label, v] of capFields) {
    if (v !== undefined && (!Number.isFinite(v) || v < 0 || (v === 0 && !/minimum/.test(label))))
      return cannot(`This row's structured ${label} is invalid (${v}) — the cap/band cannot be enforced, so this checker cannot pass the dose. Verify against the formulary entry manually and report the data error.`);
  }
  if (row.ageSpecificMaxDose) {
    for (const lim of row.ageSpecificMaxDose) {
      if (!Number.isFinite(lim.maxDose) || lim.maxDose <= 0 ||
          (lim.minAgeMonths !== undefined && (!Number.isFinite(lim.minAgeMonths) || lim.minAgeMonths < 0)) ||
          (lim.maxAgeMonths !== undefined && (!Number.isFinite(lim.maxAgeMonths) || lim.maxAgeMonths < 0)))
        return cannot(`This row has an invalid age-specific maximum (${lim.label}: ${lim.maxDose}) — it cannot be enforced, so this checker cannot pass the dose. Verify manually and report the data error.`);
    }
  }

  // Age bands
  if (input.ageMonths !== undefined) {
    if (row.minAgeMonths !== undefined) {
      const bad = row.minAgeExclusive ? input.ageMonths <= row.minAgeMonths : input.ageMonths < row.minAgeMonths;
      if (bad) return { verdict: "fail", reasons: [`Age ${input.ageMonths} mo is below this row's minimum age (${row.minAgeMonths} mo).`] };
    }
    if (row.maxAgeMonths !== undefined) {
      const bad = row.maxAgeExclusive ? input.ageMonths >= row.maxAgeMonths : input.ageMonths > row.maxAgeMonths;
      if (bad) return { verdict: "fail", reasons: [`Age ${input.ageMonths} mo is above this row's maximum age (${row.maxAgeMonths} mo).`] };
    }
  } else if (row.minAgeMonths !== undefined || row.maxAgeMonths !== undefined) {
    return cannot("This row is age-banded — enter the child's age to verify.");
  }
  if (row.ageSpecificMaxDose && row.ageSpecificMaxDose.length > 0 && input.ageMonths === undefined)
    return cannot("This row has age-specific maximum doses — enter the child's age to verify.");

  // Weight bands are structured data — enforce them like age bands.
  if (row.minWeightKg !== undefined) {
    const bad = row.minWeightExclusive ? weightKg <= row.minWeightKg : weightKg < row.minWeightKg;
    if (bad) return { verdict: "fail", reasons: [`Weight ${weightKg} kg is below this row's minimum weight (${row.minWeightKg} kg).`] };
  }
  if (row.maxWeightKg !== undefined) {
    const bad = row.maxWeightExclusive ? weightKg >= row.maxWeightKg : weightKg > row.maxWeightKg;
    if (bad) return { verdict: "fail", reasons: [`Weight ${weightKg} kg is above this row's maximum weight (${row.maxWeightKg} kg).`] };
  }

  // C1 (reaudit2-2): an ABSOLUTE dose (perKg !== true) in ANY basis is
  // an older-child/adult amount until a structured band proves it
  // applies to this child. No band on record = cannot verify, however
  // well the number matches (amphetamine 60 mg/day "passed" at 3 kg).
  // The band must have a LOWER bound (reaudit3-2 m4): a ceiling alone
  // (only maxAgeMonths 216, or only maxWeightKg 150) is satisfied by a
  // 3 kg infant and proved nothing about who the dose is for.
  const hasLowerBound = row.minAgeMonths !== undefined || row.minWeightKg !== undefined;
  if (row.perKg !== true && !hasLowerBound)
    return cannot("This is an ABSOLUTE (non-weight-based) dose with no structured minimum age/weight band in the dataset — this checker cannot confirm the band applies to this child. Verify the age/weight band in the formulary entry manually; an absolute older-child/adult dose must never pass for an infant here.");
  if (row.perKg !== true)
    reasons.push("Absolute dose — structured age/weight band on record and satisfied for this child.");

  // Per-day: doses/day must be a whole number AND agree with the row's
  // own stated frequency. Trusting the entry alone let the whole daily
  // total pass as one dose when doses/day=1 was typed for a q12h row.
  let dosesPerDay: number | undefined;
  if (basis === "per-day") {
    if (input.dosesPerDay === undefined)
      return cannot("This formulary row is a PER-DAY total. Confirm doses/day before comparing a single prepared dose — comparing the daily total to one dose is the false-pass this checker must never make.");
    if (!Number.isFinite(input.dosesPerDay) || !Number.isInteger(input.dosesPerDay) || input.dosesPerDay < 1 || input.dosesPerDay > 12)
      return cannot("Doses/day must be a whole number from 1 to 12 — a fractional or <1 entry cannot verify a per-day row.");
    const allowed = allowedDosesPerDay(row.frequency);
    if (allowed === null)
      return cannot(`This per-day row's frequency (${row.frequency ? `"${row.frequency}"` : "not recorded"}) cannot be pinned to a doses/day — verify the divided dose against the formulary entry manually.`);
    if (!allowed.includes(input.dosesPerDay))
      return cannot(`Doses/day entered (${input.dosesPerDay}) contradicts this row's stated frequency "${row.frequency}" (${allowed.join(" or ")} doses/day). Re-check the prescription — do not adjust the entry to make the dose pass.`);
    dosesPerDay = input.dosesPerDay;
  }

  // Cumulative ceiling: a single in-range dose can still breach the
  // course total (e.g. flumazenil 1 mg, verapamil 15 mg).
  if (row.maxCumulativeDose_num !== undefined) {
    if (preparedDose > row.maxCumulativeDose_num)
      return { verdict: "fail", reasons: [`Prepared ${preparedDose} ${row.unit} alone exceeds this row's cumulative maximum (${row.maxCumulativeDose_num} ${row.unit} total).`], expectedHigh: row.maxCumulativeDose_num };
    if (input.cumulativeAlreadyGiven === undefined)
      return cannot(`This row has a cumulative maximum (${row.maxCumulativeDose_num} ${row.unit} total). Enter the total already given so the cumulative dose can be verified — a single-dose check alone cannot pass it.`);
    if (!Number.isFinite(input.cumulativeAlreadyGiven) || input.cumulativeAlreadyGiven < 0)
      return cannot("Total already given must be a non-negative number.");
    if (input.cumulativeAlreadyGiven + preparedDose > row.maxCumulativeDose_num)
      return { verdict: "fail", reasons: [`Already given ${input.cumulativeAlreadyGiven} ${row.unit} + prepared ${preparedDose} ${row.unit} exceeds the cumulative maximum (${row.maxCumulativeDose_num} ${row.unit} total).`], expectedHigh: row.maxCumulativeDose_num - input.cumulativeAlreadyGiven };
    reasons.push(`Cumulative check: ${input.cumulativeAlreadyGiven} + ${preparedDose} ≤ ${row.maxCumulativeDose_num} ${row.unit} total.`);
  }

  // Expected range in prepared-dose terms
  const perKg = row.perKg === true;
  let low = row.min ?? row.value;
  let high = row.max ?? row.value;
  if (low === undefined || high === undefined) return cannot("Formulary row has no numeric dose range to verify against.");
  // A range starting at 0 cannot verify any tiny dose as therapeutic
  // (reaudit-loop4-2 M6 latent: min 0 passed a 0.001 mg dose).
  if (!Number.isFinite(low) || !Number.isFinite(high) || low <= 0 || high < low)
    return cannot("Formulary row's numeric range is invalid (a range starting at 0 cannot verify a dose) — verify against the source manually.");
  if (perKg) { low *= weightKg; high *= weightKg; }

  if (basis === "per-day" && dosesPerDay) {
    low /= dosesPerDay;
    high /= dosesPerDay;
    reasons.push(`Per-day row divided by ${dosesPerDay} doses/day (row frequency: "${row.frequency}").`);
  }

  // Caps: both ends, every structured cap present. Daily caps are
  // divided only when a per-day split was actually verified; otherwise
  // the label must not claim a per-dose share.
  const caps: { label: string; value: number }[] = [];
  if (row.maxSingleDose_num !== undefined) caps.push({ label: "max single dose", value: row.maxSingleDose_num });
  if (row.adultMaxDose_num !== undefined) {
    // On per-day rows the recorded adult max is the adult DAILY max
    // (it equals maxDailyDose_num across the dataset) — divide it by
    // the verified split, never apply it whole to one dose.
    if (basis === "per-day" && dosesPerDay)
      caps.push({ label: "adult max daily dose (per-dose share)", value: row.adultMaxDose_num / dosesPerDay });
    else caps.push({ label: "adult max", value: row.adultMaxDose_num });
  }
  if (row.maxDailyDose_num !== undefined) {
    if (basis === "per-day" && dosesPerDay)
      caps.push({ label: "max daily dose (per-dose share)", value: row.maxDailyDose_num / dosesPerDay });
    else caps.push({ label: "max daily dose (single dose must not exceed the whole daily max)", value: row.maxDailyDose_num });
  }
  if (row.maxDailyDosePerKg_num !== undefined) {
    const daily = row.maxDailyDosePerKg_num * weightKg;
    if (basis === "per-day" && dosesPerDay)
      caps.push({ label: "max daily dose/kg (per-dose share)", value: daily / dosesPerDay });
    else caps.push({ label: "max daily dose/kg (single dose must not exceed the whole daily max)", value: daily });
  }
  if (row.ageSpecificMaxDose && input.ageMonths !== undefined) {
    for (const lim of row.ageSpecificMaxDose) {
      const minOk = lim.minAgeMonths === undefined || (lim.minAgeExclusive ? input.ageMonths > lim.minAgeMonths : input.ageMonths >= lim.minAgeMonths);
      const maxOk = lim.maxAgeMonths === undefined || (lim.maxAgeExclusive ? input.ageMonths < lim.maxAgeMonths : input.ageMonths <= lim.maxAgeMonths);
      if (minOk && maxOk) caps.push({ label: `age-specific max (${lim.label})`, value: lim.maxDose });
    }
  }
  for (const c of caps) {
    if (!Number.isFinite(c.value) || c.value <= 0) continue;
    if (high > c.value) { high = c.value; reasons.push(`Range capped by ${c.label} (${c.value} ${row.unit}).`); }
    if (low > c.value) low = c.value;
  }
  // Minimum-dose floor vs cap contradiction (reaudit-loop5-2 m2,
  // latent — 0 live rows): floor 0.1 mg with max single 0.05 mg used
  // to RAISE high to the floor and pass a dose above the cap. A floor
  // above every applicable cap is contradictory structured data:
  // cannot-verify, never a pass above the cap.
  if (row.minSingleDose_num !== undefined && caps.length > 0) {
    const tightestCap = Math.min(...caps.map((c) => c.value));
    if (row.minSingleDose_num > tightestCap)
      return cannot(`This row's minimum-dose floor (${row.minSingleDose_num} ${row.unit}) exceeds its maximum cap (${tightestCap} ${row.unit}) — contradictory structured data. The checker cannot pass a dose above the cap; verify against the formulary entry manually and report the data error.`);
  }
  if (row.minSingleDose_num !== undefined && low < row.minSingleDose_num) {
    low = row.minSingleDose_num;
    if (high < low) high = low; // floor dose IS the dose at small weights
    reasons.push(`Minimum-dose floor ${row.minSingleDose_num} ${row.unit} applied.`);
  }

  // Only a cap that ACTUALLY APPLIED to this child counts
  // (reaudit-loop4-2 M6: an age-specific cap matching no band for this
  // age suppressed both the no-cap and daily-only warnings on a clean
  // pass). `caps` holds exactly the applied caps; cumulative was
  // enforced above.
  const hasStructuredCap = caps.length > 0 || row.maxCumulativeDose_num !== undefined;
  if (preparedDose < low) return { verdict: "fail", reasons: [...reasons, `Prepared ${preparedDose} ${row.unit} is BELOW the expected range ${low}–${high} ${row.unit}.`], expectedLow: low, expectedHigh: high };
  if (preparedDose > high) return { verdict: "fail", reasons: [...reasons, `Prepared ${preparedDose} ${row.unit} is ABOVE the expected range ${low}–${high} ${row.unit}.`], expectedLow: low, expectedHigh: high };
  if (!hasStructuredCap)
    reasons.push(`⚠ No adult/maximum cap on record for this row — this pass only checks the per-kg range at ${weightKg} kg (up to ${high} ${row.unit}). Check the adult maximum dose before giving, especially at large weight.`);
  // Daily-only cap (reaudit3-2 M2): a daily maximum is not a single-dose
  // maximum — at 100 kg a 10 g aminocaproic single dose passed clean
  // under a 30 g daily cap. On a per-dose row with no single/adult/
  // age-specific cap actually applied, say so on the pass.
  const hasSingleDoseCap =
    row.maxSingleDose_num !== undefined ||
    (basis === "per-dose" && row.adultMaxDose_num !== undefined) ||
    caps.some((c) => c.label.startsWith("age-specific max"));
  const hasDailyCap = row.maxDailyDose_num !== undefined || row.maxDailyDosePerKg_num !== undefined;
  if (basis === "per-dose" && !hasSingleDoseCap && hasDailyCap)
    reasons.push(`⚠ Only a DAILY maximum cap is on record for this row — no single-dose/adult maximum was checked. This pass does not confirm ${preparedDose} ${row.unit} is within the adult single-dose maximum; check it before giving, especially at large weight.`);
  if (input.ageMonths === undefined)
    reasons.push("⚠ Age not entered — weight-for-age plausibility and age bands beyond this row were not cross-checked. Enter the child's age for a complete check.");
  return { verdict: "pass", reasons: [...reasons, `Prepared dose is within ${low}–${high} ${row.unit} for ${weightKg} kg (${row.route}). Independent double-check by a second clinician still required.`], expectedLow: low, expectedHigh: high };
}
