/**
 * Lab Scan — derived calculations, unit conversions and trend maths.
 *
 * ACCURACY POLICY: every formula here is a standard published formula and
 * carries its citation. Inputs are assumed to be in the conventional units
 * stated in each signature; the UI converts before calling. Nothing in this
 * file invents a threshold — where sources disagree (e.g. the sodium
 * correction factor), both published variants are returned and labelled.
 *
 * This file is deliberately dependency-free so it can be unit-tested in
 * plain Node (see the worked examples in the header of each section and
 * scripts/lab-calc-tests).
 */

// loop28: calc helpers refuse junk/out-of-domain inputs with the NaN
// sentinel (fmtNum renders "—") — never Infinity (egfrSchwartz(110, 0),
// alveolarPO2 rq=0). LabCalcPanel field bounds already keep reachable
// inputs finite and in-domain; in-domain results are bit-exact.
const fin = (x: number): boolean => typeof x === "number" && Number.isFinite(x);
const finOrNaN = (v: number): number => (Number.isFinite(v) ? v : NaN);

// ─── Corrected calcium ───────────────────────────────────────────────────────
/**
 * Payne's formula (Payne et al., BMJ 1973):
 *   corrected Ca (mg/dL) = measured Ca + 0.8 × (4.0 − albumin g/dL)
 * Worked example: Ca 7.6, albumin 2.5 → 7.6 + 0.8 × 1.5 = 8.8 mg/dL.
 * Caveat (shown in-app): the formula is unreliable in critical illness and
 * renal failure — ionised calcium is preferred there.
 */
export function correctedCalcium(caMgDl: number, albuminGDl: number): number {
  if (!fin(caMgDl) || !fin(albuminGDl)) return NaN;
  return finOrNaN(caMgDl + 0.8 * (4.0 - albuminGDl));
}

// ─── Corrected sodium in hyperglycaemia ──────────────────────────────────────
/**
 * Katz (1973) factor 1.6, with the Hillier et al. (Am J Med 1999) factor
 * 2.4 — Hillier found 2.4 fits better overall and especially when glucose
 * is >400 mg/dL. Both are returned; neither is hidden.
 *   corrected Na = measured Na + factor × ((glucose mg/dL − 100) / 100)
 * Worked example: Na 128, glucose 600 → Katz: 128 + 1.6 × 5 = 136;
 * Hillier: 128 + 2.4 × 5 = 140 mmol/L.
 */
export function correctedSodium(
  naMmolL: number,
  glucoseMgDl: number,
): { katz: number; hillier: number } {
  if (!fin(naMmolL) || !fin(glucoseMgDl)) return { katz: NaN, hillier: NaN };
  const steps = (glucoseMgDl - 100) / 100;
  return { katz: finOrNaN(naMmolL + 1.6 * steps), hillier: finOrNaN(naMmolL + 2.4 * steps) };
}

// ─── Calculated osmolality & osmolar gap ────────────────────────────────────
/**
 * Calculated serum osmolality (Dorwart & Chalmers 1975; standard textbook
 * form):
 *   2 × Na + glucose/18 + BUN/2.8  (+ ethanol/4.6 when ethanol is present)
 * All inputs mg/dL except Na (mmol/L); result mOsm/kg.
 * Worked example: Na 140, glucose 90, BUN 14 → 280 + 5 + 5 = 290 mOsm/kg.
 * With ethanol 46 mg/dL: 290 + 10 = 300 mOsm/kg.
 * NOTE: BUN is required — serum urea (mg/dL) must first be divided by 2.14.
 */
export function calculatedOsmolality(
  naMmolL: number,
  glucoseMgDl: number,
  bunMgDl: number,
  ethanolMgDl?: number,
): number {
  if (!fin(naMmolL) || !fin(glucoseMgDl) || !fin(bunMgDl)) return NaN;
  // A junk/negative ethanol is not silently treated as absent.
  if (ethanolMgDl !== undefined && (!fin(ethanolMgDl) || ethanolMgDl < 0)) return NaN;
  let v = 2 * naMmolL + glucoseMgDl / 18 + bunMgDl / 2.8;
  if (ethanolMgDl !== undefined && ethanolMgDl > 0) v += ethanolMgDl / 4.6;
  return finOrNaN(v);
}

/** Osmolar gap = measured − calculated (mOsm/kg). Normal ≈ <10. */
export function osmolarGap(
  measuredOsmKg: number,
  naMmolL: number,
  glucoseMgDl: number,
  bunMgDl: number,
  ethanolMgDl?: number,
): number {
  if (!fin(measuredOsmKg)) return NaN;
  return finOrNaN(measuredOsmKg - calculatedOsmolality(naMmolL, glucoseMgDl, bunMgDl, ethanolMgDl));
}

/** Serum urea (mg/dL) → BUN (mg/dL): BUN = urea ÷ 2.14 (urea is ~47% nitrogen by mass, 28/60). */
export function ureaToBun(ureaMgDl: number): number {
  return fin(ureaMgDl) ? finOrNaN(ureaMgDl / 2.14) : NaN;
}

// ─── Alveolar gas equation & A–a gradient ────────────────────────────────────
/**
 * Alveolar oxygen (alveolar gas equation, sea level):
 *   PAO₂ = FiO₂ × (P_atm − P_H2O) − PaCO₂ / R
 *        = FiO₂ × (760 − 47) − PaCO₂ / 0.8
 * Worked example (room air, PaCO₂ 40): 0.21 × 713 − 50 = 149.7 − 50
 *   = 99.7 mmHg. With PaO₂ 90 → A–a gradient ≈ 9.7 mmHg.
 */
export function alveolarPO2(fio2: number, paco2MmHg: number, patm = 760, ph2o = 47, rq = 0.8): number {
  if (!fin(fio2) || !fin(paco2MmHg) || !fin(patm) || !fin(ph2o) || !fin(rq) || rq <= 0)
    return NaN;
  return finOrNaN(fio2 * (patm - ph2o) - paco2MmHg / rq);
}

/** A–a gradient = PAO₂ − PaO₂ (mmHg). */
export function aaGradient(fio2: number, paco2MmHg: number, pao2MmHg: number): number {
  if (!fin(pao2MmHg)) return NaN;
  return finOrNaN(alveolarPO2(fio2, paco2MmHg) - pao2MmHg);
}

/**
 * Expected (normal) A–a gradient on room air ≈ age/4 + 4 mmHg
 * (ADULT bedside rule — no paediatric validation; callers must gate
 * age >= 18). Worked example: age 20 → 9 mmHg; age 60 → 19.
 */
export function expectedAaGradient(ageYears: number): number {
  return fin(ageYears) ? finOrNaN(ageYears / 4 + 4) : NaN;
}

// ─── eGFR ────────────────────────────────────────────────────────────────────
/**
 * Bedside Schwartz (CKiD, Schwartz et al. 2009) — children:
 *   eGFR = 0.413 × height (cm) / Scr (mg/dL)   [enzymatic creatinine]
 * Worked example: height 110 cm, Scr 0.55 → 0.413 × 110 / 0.55 = 82.6
 * mL/min/1.73 m².
 */
export function egfrSchwartz(heightCm: number, scrMgDl: number): number {
  if (!fin(heightCm) || !fin(scrMgDl) || heightCm <= 0 || scrMgDl <= 0) return NaN;
  return finOrNaN((0.413 * heightCm) / scrMgDl);
}

/**
 * CKD-EPI 2021 creatinine equation, race-free (Inker et al., NEJM 2021) —
 * adults:
 *   eGFR = 142 × (Scr/κ)^α × (Scr/κ)^−1.200 (only the term on its side of 1
 *   applies — implemented as min^α × max^−1.200) × 0.9938^age × 1.012 (♀)
 *   κ = 0.7 (female) / 0.9 (male); α = −0.241 (female) / −0.302 (male).
 * Worked example: 40-year-old male, Scr 1.0 → Scr/κ = 1.111, so the min
 *   term is 1^α = 1 and only the max term bites:
 *   142 × 1 × 1.111^−1.200 × 0.9938^40 = 142 × 0.8812 × 0.7798 ≈ 97.6
 *   mL/min/1.73 m². (Verified against the published equation in tests.)
 */
export function egfrCkdEpi2021(scrMgDl: number, ageYears: number, female: boolean): number {
  if (!fin(scrMgDl) || !fin(ageYears) || scrMgDl <= 0 || ageYears < 0 ||
      typeof female !== "boolean") return NaN;
  const kappa = female ? 0.7 : 0.9;
  const alpha = female ? -0.241 : -0.302;
  const ratio = scrMgDl / kappa;
  let v = 142 * Math.pow(Math.min(ratio, 1), alpha) * Math.pow(Math.max(ratio, 1), -1.2) * Math.pow(0.9938, ageYears);
  if (female) v *= 1.012;
  return finOrNaN(v);
}

// ─── History deltas & trends (pure — persistence lives in lib/labStore.ts) ──
export interface LabEntryLite {
  ts: number;
  panelId: string;
  band?: string;
  sex?: string;
  patientLabel?: string;
  /** numeric values in the analyte's PRIMARY unit; qualitative as strings */
  values: Record<string, number | string>;
  /** censored inequality per analyte id — bounds are not exact values (M6) */
  censored?: Record<string, "<" | ">" | "≤" | "≥">;
}

export interface AnalyteDelta {
  current: number;
  previous: number;
  previousTs: number;
  delta: number;
  direction: "up" | "down" | "same";
}

/** Patient identity for delta/trend matching (reaudit W5). */
export interface PatientIdentity {
  patientLabel?: string;
  band?: string;
  sex?: string;
}
// loop27: a junk (non-string) label is no label — never throws on .trim.
const normLabel = (x?: string) =>
  (typeof x === "string" ? x : "").trim().toLowerCase().replace(/\s+/g, " ");
/** loop27: a null/junk container behaves as an empty one, never throws. */
const asRecord = <T,>(x: T): Record<string, never> | T =>
  x && typeof x === "object" ? x : {};
/**
 * Same-patient proof: a non-empty label that matches exactly, plus the
 * same age band and sex. Without a label there is NO proof two entries
 * are the same patient, so no delta/trend is ever shown cross-patient.
 */
export function samePatient(e: LabEntryLite, id?: PatientIdentity): boolean {
  if (!e || typeof e !== "object" || !id || typeof id !== "object" ||
      !normLabel(id.patientLabel)) return false;
  return (
    normLabel(e.patientLabel) === normLabel(id.patientLabel) &&
    (id.band === undefined || e.band === id.band) &&
    (id.sex === undefined || (e.sex ?? "unspecified") === id.sex)
  );
}

/**
 * For each numeric analyte in `current`, find the most recent PRIOR entry
 * for the same panel AND the same patient (label+band+sex) that contains
 * that analyte, and compute the change. Cross-patient deltas are never
 * shown (W5) — an unlabelled current result gets no deltas at all.
 */
export function computeDeltas(
  entries: LabEntryLite[],
  panelId: string,
  current: Record<string, number>,
  currentTs: number,
  currentCensored: Record<string, string> = {},
  identity?: PatientIdentity,
  /** ts(s) of history entries saved FROM this draw (loop6 M1, loop8
   *  M2: the whole A→B→A chain) — never delta against itself */
  excludeEntryTs?: number | number[],
): Record<string, AnalyteDelta> {
  // loop26: a non-finite currentTs proves no prior entry is prior.
  if (!Number.isFinite(currentTs)) return {};
  // loop27: null/junk containers behave as empty, never throw.
  if (!Array.isArray(entries)) entries = [];
  current = asRecord(current) as Record<string, number>;
  currentCensored = asRecord(currentCensored) as Record<string, string>;
  const excluded = new Set(
    excludeEntryTs === undefined ? [] : Array.isArray(excludeEntryTs) ? excludeEntryTs : [excludeEntryTs],
  );
  const out: Record<string, AnalyteDelta> = {};
  const prior = entries
    .filter(
      (e) =>
        !!e && typeof e === "object" &&
        e.panelId === panelId && e.ts < currentTs && !excluded.has(e.ts) &&
        samePatient(e, identity),
    )
    .sort((a, b) => b.ts - a.ts);
  for (const [analyteId, cur] of Object.entries(current)) {
    if (!Number.isFinite(cur)) continue; // loop25: non-finite has no delta
    if (Object.prototype.hasOwnProperty.call(currentCensored, analyteId) &&
        currentCensored[analyteId]) continue; // a bound has no exact delta
    for (const e of prior) {
      if (e.censored && Object.prototype.hasOwnProperty.call(e.censored, analyteId) &&
          e.censored[analyteId]) continue; // previous bound is not exact
      const vals = asRecord(e.values) as Record<string, number | string>;
      if (!Object.prototype.hasOwnProperty.call(vals, analyteId)) continue;
      const prev = vals[analyteId];
      // loop27: the most recent prior entry HAS this analyte but as a
      // junk/non-finite value — omit the delta, never skip past it to
      // an older entry (same no-skip rule as the loop26 overflow case).
      if (typeof prev !== "number" || !Number.isFinite(prev)) break;
      {
        const delta = cur - prev;
        // loop26: extreme-finite overflow (1e308 vs -1e308) is not a
        // reportable delta — omit it rather than direction "up" on
        // Infinity; never skip to an older entry past the most recent.
        if (!Number.isFinite(delta)) break;
        out[analyteId] = {
          current: cur,
          previous: prev,
          previousTs: e.ts,
          delta,
          direction: delta > 0 ? "up" : delta < 0 ? "down" : "same",
        };
        break;
      }
    }
  }
  return out;
}

/**
 * Last `n` recorded values for one analyte in one panel, oldest → newest,
 * including a just-confirmed current value when supplied.
 */
export function trendSeries(
  entries: LabEntryLite[],
  panelId: string,
  analyteId: string,
  n = 5,
  current?: { ts: number; value: number },
  identity?: PatientIdentity,
  excludeEntryTs?: number | number[],
): { ts: number; value: number }[] {
  const excluded = new Set(
    excludeEntryTs === undefined ? [] : Array.isArray(excludeEntryTs) ? excludeEntryTs : [excludeEntryTs],
  );
  if (!Array.isArray(entries)) entries = []; // loop27: junk ≡ empty
  // loop8 m6: future-dated entries never join a trend; the cap is the
  // current result's ts when supplied, else now (+5 min clock skew,
  // matching the history sanitiser).
  // loop9 m6: with a current result, entries after ITS ts never join
  // (an old duplicate-current must not admit up-to-now+5min entries);
  // without one, now + 5 min clock skew.
  // loop25: a non-finite current point/ts is dropped, not trended;
  // n=0 means no points (slice(-0) would return the whole series).
  if (current && (!Number.isFinite(current.ts) || !Number.isFinite(current.value)))
    current = undefined;
  const capN = Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 5;
  if (capN === 0) return [];
  const cap = current ? current.ts : Date.now() + 5 * 60_000;
  const pts = entries
    .filter(
      (e) =>
        !!e && typeof e === "object" &&
        e.panelId === panelId &&
        e.ts <= cap &&
        !excluded.has(e.ts) &&
        samePatient(e, identity) &&
        typeof (asRecord(e.values) as Record<string, unknown>)[analyteId] === "number" &&
        Number.isFinite((asRecord(e.values) as Record<string, number>)[analyteId]) &&
        Number.isFinite(e.ts) &&
        !(e.censored && Object.prototype.hasOwnProperty.call(e.censored, analyteId) && e.censored[analyteId]),
    )
    .map((e) => ({ ts: e.ts, value: (e.values as Record<string, number>)[analyteId] }))
    .sort((a, b) => a.ts - b.ts);
  if (current) {
    // M1/m6: history may already contain the just-saved current entry
    // (same ts AND value) — drop only that one duplicate point; a
    // legitimate different value at the same ts is kept.
    const deduped = [...pts];
    const dupIdx = deduped.findIndex((pt) => pt.ts === current.ts && pt.value === current.value);
    if (dupIdx >= 0) deduped.splice(dupIdx, 1);
    deduped.push(current);
    deduped.sort((a, b) => a.ts - b.ts);
    return deduped.slice(-capN);
  }
  return pts.slice(-capN);
}

/** Compact number formatting shared by calc/trend displays. */
export function fmtNum(v: number, decimals = 1): string {
  // loop25: never render "NaN"/"Infinity" as a result; a non-finite or
  // absurd decimals argument is clamped to the display range in use.
  if (!Number.isFinite(v)) return "—";
  const dec = Number.isFinite(decimals) ? Math.min(15, Math.max(0, Math.floor(decimals))) : 1;
  const r = Math.round(v * 10 ** dec) / 10 ** dec;
  return String(Number.isFinite(r) ? r : v);
}

// ─── Combined anion gap across two saved results ─────────────────────────────
export interface CombinedAgResult {
  ag: number;
  na: number;
  cl: number;
  hco3: number;
  /** which result each input came from — "A" = first picked, "B" = second */
  sources: { na: "A" | "B"; cl: "A" | "B"; hco3: "A" | "B" };
  /** albumin from A/B when present (exact only) — loop6 M3 */
  albumin?: number;
  albuminSource?: "A" | "B";
  /** HL Eq.11.14 albumin-corrected AG, when albumin is plausible */
  correctedAg?: number;
  /** why no correction was applied, when albumin was present/absent */
  albuminNote: string;
  /** ONE verdict, from the corrected value when present (loop7 M7) —
   *  never an uncorrected verdict beside a contradictory corrected one */
  verdict: string;
  /** the value the verdict judges: correctedAg ?? ag */
  effectiveAg: number;
}

/** Single AG verdict sentence for a value (HL: normal 12 ± 2 without
 *  K⁺; >15 high-AG metabolic acidosis; >20 primary AGMA). */
export function anionGapVerdict(effectiveAg: number, corrected: boolean): string {
  const label = corrected ? "Albumin-corrected AG" : "AG";
  // loop25: NaN compared false against every band and fell through to
  // "within the normal range" — a non-finite gap is never normal.
  if (!Number.isFinite(effectiveAg))
    return `⚠ ${label} could not be calculated from the entered values — recheck the Na⁺/Cl⁻/HCO₃⁻ transcription and units before using it.`;
  if (effectiveAg < 0)
    return `⚠ NEGATIVE ${label} — not physiological: recheck transcription/sample identity and ask the lab to repeat before using it.`;
  if (effectiveAg > 20)
    return `${label} >20 — primary high-AG metabolic acidosis regardless of pH/HCO₃⁻ (HL Ch.11).`;
  if (effectiveAg > 15)
    return `${label} >15 — high-AG metabolic acidosis component present.`;
  if (effectiveAg > 14)
    return `${label} is just above the Harriet Lane normal range (10–14 mmol/L, without K⁺) — borderline; judge with pH/HCO₃⁻ and the clinical picture.`;
  if (effectiveAg < 10)
    return `⚠ ${label} is BELOW the Harriet Lane normal range (10–14 mmol/L, without K⁺) — a low anion gap is not a normal gap: recheck the Na⁺/Cl⁻/HCO₃⁻ transcription, sample identity and units before using it.`;
  return `${label} is within the Harriet Lane normal range (10–14 mmol/L, without K⁺).`;
}

/**
 * Anion gap from a PAIR of saved results (e.g. an ABG plus an Electrolytes
 * panel from the same blood draw): AG = Na⁺ − (Cl⁻ + HCO₃⁻), all mmol/L,
 * without K⁺ (same convention as interpretGas). Each input is taken from
 * result A first and only falls back to result B when A does not contain
 * it — values are never averaged or mixed within one analyte. Returns
 * null when any of Na⁺ / Cl⁻ / HCO₃⁻ is missing from both results.
 * Worked example: A = { hco3: 12 }, B = { na: 140, cl: 104, hco3: 30 }
 *   → Na 140 (B), Cl 104 (B), HCO₃ 12 (A) → AG = 140 − 116 = 24 mmol/L.
 */
/**
 * Anion gap na − (cl + hco3) without intermediate-overflow or
 * absorption loss (loop27): the direct form at reachable magnitudes
 * (bit-exact with every value the app has ever shown); at extreme
 * magnitudes a cancellation-first ordering recovers a representable
 * gap (na = cl = hco3 = MAX_VALUE → −MAX_VALUE, not a refusal).
 * Null only when the true gap itself is unrepresentable.
 */
export function anionGapValue(na: number, cl: number, hco3: number): number | null {
  if (!Number.isFinite(na) || !Number.isFinite(cl) || !Number.isFinite(hco3)) return null;
  // Reachable magnitudes (plausibility caps are ≤260): the direct
  // form, bit-exact with every value the app has ever shown.
  if (Math.max(Math.abs(na), Math.abs(cl), Math.abs(hco3)) <= 1e6)
    return na - (cl + hco3);
  // Extreme magnitudes: pick the ordering whose largest intermediate
  // is smallest — the pairing that cancels first. This recovers both
  // overflow-cancellation (MAX/MAX/MAX → −MAX) and absorption
  // (MAX/MAX/24 → −24, where cl + hco3 absorbs the 24 and the direct
  // form reads 0). No finite ordering ⇒ truly unrepresentable.
  const candidates = [
    { v: na - (cl + hco3), m: Math.max(Math.abs(cl + hco3), Math.abs(na - (cl + hco3))) },
    { v: (na - cl) - hco3, m: Math.max(Math.abs(na - cl), Math.abs((na - cl) - hco3)) },
    { v: (na - hco3) - cl, m: Math.max(Math.abs(na - hco3), Math.abs((na - hco3) - cl)) },
  ].filter((c) => Number.isFinite(c.v));
  if (candidates.length === 0) return null;
  candidates.sort((x, y) => x.m - y.m);
  return candidates[0].v;
}

export interface CombinedAgOpts {
  censoredA?: Record<string, string>;
  censoredB?: Record<string, string>;
  /** entry metadata — when supplied, same-patient + recency are enforced */
  metaA?: LabEntryLite;
  metaB?: LabEntryLite;
  /** max separation for "same draw" (default 24 h when meta supplied) */
  maxGapMs?: number;
}
export function combinedAnionGap(
  a: Record<string, number | string>,
  b: Record<string, number | string>,
  opts: CombinedAgOpts = {},
): CombinedAgResult | null {
  // loop27: null/junk containers behave as empty, never throw.
  a = asRecord(a) as Record<string, number | string>;
  b = asRecord(b) as Record<string, number | string>;
  opts = asRecord(opts) as CombinedAgOpts;
  // Same-patient/time guard (W5): two entries from different patients,
  // different bands, or far apart in time never combine into one AG.
  if (opts.metaA && opts.metaB) {
    const la = normLabel(opts.metaA.patientLabel);
    const lb = normLabel(opts.metaB.patientLabel);
    if (!la || la !== lb) return null;
    if (opts.metaA.band !== opts.metaB.band) return null;
    if ((opts.metaA.sex ?? "unspecified") !== (opts.metaB.sex ?? "unspecified")) return null;
    // loop26: a non-finite meta ts cannot prove same-draw (NaN compared
    // false and combined anyway); a non-finite maxGapMs ≡ omitted.
    if (!Number.isFinite(opts.metaA.ts) || !Number.isFinite(opts.metaB.ts)) return null;
    // loop27: a negative maxGapMs is junk ≡ omitted, like non-finite.
    const maxGapMs = Number.isFinite(opts.maxGapMs) && (opts.maxGapMs as number) >= 0
      ? (opts.maxGapMs as number) : 24 * 3600_000;
    if (Math.abs(opts.metaA.ts - opts.metaB.ts) > maxGapMs) return null;
  }
  const pick = (key: string): { v: number; from: "A" | "B" } | null => {
    // A censored bound is never an exact AG input (W3): skip to the
    // other report's exact value, or refuse if neither is exact.
    // loop25: a non-finite value is missing, not an AG input — fall
    // back to the other report exactly as for an absent value.
    if (typeof a[key] === "number" && Number.isFinite(a[key] as number) && !opts.censoredA?.[key])
      return { v: a[key] as number, from: "A" };
    if (typeof b[key] === "number" && Number.isFinite(b[key] as number) && !opts.censoredB?.[key])
      return { v: b[key] as number, from: "B" };
    return null;
  };
  const na = pick("na");
  const cl = pick("cl");
  const hco3 = pick("hco3");
  if (!na || !cl || !hco3) return null;
  // loop26: extreme-finite inputs must not overflow to an Infinity AG
  // (or an "Infinity" albumin note) — unrepresentable gap = no result;
  // 1-decimal rounding itself must not overflow a finite gap either.
  const round1 = (x: number) => {
    const r = Math.round(x * 10) / 10;
    return Number.isFinite(r) ? r : x;
  };
  // loop27: overflow-cancellation — a representable gap is computed
  // even when cl + hco3 overflows; null only if truly unrepresentable.
  const agRaw = anionGapValue(na.v, cl.v, hco3.v);
  if (agRaw === null) return null;
  const ag = round1(agRaw);
  // Albumin correction (loop6 M3): the Compare surface must reach the
  // same verdict as the gas engine — HL Eq.11.14, same plausibility
  // refusal (<0.5 or >6.0 g/dL: decimal/unit slip territory).
  // Albumin from the report that supplied most AG inputs first
  // (loop7 M7) — A-first could pair a correction with a different
  // draw than the electrolytes it corrects.
  const fromA = [na, cl, hco3].filter((x) => x.from === "A").length;
  const albFirst = fromA >= 2 ? "A" : "B";
  const pickFrom = (key: string, first: "A" | "B") => {
    const order = first === "A" ? (["A", "B"] as const) : (["B", "A"] as const);
    for (const side of order) {
      const src = side === "A" ? a : b;
      const cens = side === "A" ? opts.censoredA : opts.censoredB;
      if (typeof src[key] === "number" && Number.isFinite(src[key] as number) && !cens?.[key])
        return { v: src[key] as number, from: side };
    }
    return null;
  };
  const alb = pickFrom("albumin", albFirst);
  let correctedAg: number | undefined;
  let albuminNote: string;
  if (!alb) {
    albuminNote =
      "No albumin in either report — this is the UNCORRECTED gap; low albumin hides a raised gap, so judge it with that caveat.";
  } else if (alb.v < 0.5 || alb.v > 6.0) {
    albuminNote = `Albumin ${alb.v} g/dL (report ${alb.from}) is implausible for the correction (check decimal/unit) — albumin correction NOT applied; the uncorrected gap above stands.`;
  } else if (!Number.isFinite(ag + 2.5 * (4.0 - alb.v))) {
    albuminNote =
      "Albumin correction could not be calculated from the entered values — albumin correction NOT applied; the uncorrected gap above stands.";
  } else {
    correctedAg = round1(ag + 2.5 * (4.0 - alb.v));
    const mixedDraw = [na, cl, hco3].some((x) => x.from !== alb.from);
    albuminNote = `Albumin-corrected AG = ${ag} + 2.5 × (4.0 − ${alb.v}) = ${correctedAg} mmol/L (HL Eq.11.14, albumin from report ${alb.from})${alb.v < 4.0 ? " — hypoalbuminaemia hides a raised gap, so the corrected value is the one to judge" : alb.v > 4.0 ? " — albumin above 4.0 lowers the corrected gap, so the corrected value is the one to judge" : ""}${mixedDraw ? ". ⚠ Albumin and some AG inputs come from different reports — the correction assumes they are the same draw; if they are not, judge the uncorrected gap instead" : ""}.`;
  }
  return {
    ag,
    na: na.v,
    cl: cl.v,
    hco3: hco3.v,
    sources: { na: na.from, cl: cl.from, hco3: hco3.from },
    albumin: alb?.v,
    albuminSource: alb?.from,
    correctedAg,
    albuminNote,
    effectiveAg: correctedAg ?? ag,
    verdict: anionGapVerdict(correctedAg ?? ag, correctedAg !== undefined),
  };
}

// ─── Recheck-reminder filtering (pure; storage lives in lib/labReminders.ts) ─
export interface ReminderLite {
  id: string;
  dueTs: number;
}

/**
 * loop27: a null/junk list, junk entries, or a non-finite `now`
 * (which can prove nothing due/upcoming) yield [] — never a throw.
 */
const saneReminders = <T extends ReminderLite>(list: T[], now: number): T[] =>
  Array.isArray(list) && Number.isFinite(now)
    ? list.filter((r) => !!r && typeof r === "object" && Number.isFinite(r.dueTs))
    : [];

/** Reminders whose time has come (dueTs ≤ now), earliest first. */
export function dueReminders<T extends ReminderLite>(list: T[], now: number): T[] {
  return saneReminders(list, now).filter((r) => r.dueTs <= now).sort((x, y) => x.dueTs - y.dueTs);
}

/** Reminders still in the future (dueTs > now), earliest first. */
export function upcomingReminders<T extends ReminderLite>(list: T[], now: number): T[] {
  return saneReminders(list, now).filter((r) => r.dueTs > now).sort((x, y) => x.dueTs - y.dueTs);
}
