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

// ─── Corrected calcium ───────────────────────────────────────────────────────
/**
 * Payne's formula (Payne et al., BMJ 1973):
 *   corrected Ca (mg/dL) = measured Ca + 0.8 × (4.0 − albumin g/dL)
 * Worked example: Ca 7.6, albumin 2.5 → 7.6 + 0.8 × 1.5 = 8.8 mg/dL.
 * Caveat (shown in-app): the formula is unreliable in critical illness and
 * renal failure — ionised calcium is preferred there.
 */
export function correctedCalcium(caMgDl: number, albuminGDl: number): number {
  return caMgDl + 0.8 * (4.0 - albuminGDl);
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
  const steps = (glucoseMgDl - 100) / 100;
  return { katz: naMmolL + 1.6 * steps, hillier: naMmolL + 2.4 * steps };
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
  let v = 2 * naMmolL + glucoseMgDl / 18 + bunMgDl / 2.8;
  if (ethanolMgDl !== undefined && ethanolMgDl > 0) v += ethanolMgDl / 4.6;
  return v;
}

/** Osmolar gap = measured − calculated (mOsm/kg). Normal ≈ <10. */
export function osmolarGap(
  measuredOsmKg: number,
  naMmolL: number,
  glucoseMgDl: number,
  bunMgDl: number,
  ethanolMgDl?: number,
): number {
  return measuredOsmKg - calculatedOsmolality(naMmolL, glucoseMgDl, bunMgDl, ethanolMgDl);
}

/** Serum urea (mg/dL) → BUN (mg/dL): BUN = urea ÷ 2.14 (urea is ~47% nitrogen by mass, 28/60). */
export function ureaToBun(ureaMgDl: number): number {
  return ureaMgDl / 2.14;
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
  return fio2 * (patm - ph2o) - paco2MmHg / rq;
}

/** A–a gradient = PAO₂ − PaO₂ (mmHg). */
export function aaGradient(fio2: number, paco2MmHg: number, pao2MmHg: number): number {
  return alveolarPO2(fio2, paco2MmHg) - pao2MmHg;
}

/**
 * Expected (normal) A–a gradient on room air ≈ age/4 + 4 mmHg
 * (standard bedside rule). Worked example: age 20 → 9 mmHg; age 60 → 19.
 */
export function expectedAaGradient(ageYears: number): number {
  return ageYears / 4 + 4;
}

// ─── eGFR ────────────────────────────────────────────────────────────────────
/**
 * Bedside Schwartz (CKiD, Schwartz et al. 2009) — children:
 *   eGFR = 0.413 × height (cm) / Scr (mg/dL)   [enzymatic creatinine]
 * Worked example: height 110 cm, Scr 0.55 → 0.413 × 110 / 0.55 = 82.6
 * mL/min/1.73 m².
 */
export function egfrSchwartz(heightCm: number, scrMgDl: number): number {
  return (0.413 * heightCm) / scrMgDl;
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
  const kappa = female ? 0.7 : 0.9;
  const alpha = female ? -0.241 : -0.302;
  const ratio = scrMgDl / kappa;
  let v = 142 * Math.pow(Math.min(ratio, 1), alpha) * Math.pow(Math.max(ratio, 1), -1.2) * Math.pow(0.9938, ageYears);
  if (female) v *= 1.012;
  return v;
}

// ─── History deltas & trends (pure — persistence lives in lib/labStore.ts) ──
export interface LabEntryLite {
  ts: number;
  panelId: string;
  /** numeric values in the analyte's PRIMARY unit; qualitative as strings */
  values: Record<string, number | string>;
}

export interface AnalyteDelta {
  current: number;
  previous: number;
  previousTs: number;
  delta: number;
  direction: "up" | "down" | "same";
}

/**
 * For each numeric analyte in `current`, find the most recent PRIOR entry
 * for the same panel that contains that analyte, and compute the change.
 * Entries are matched by panel — cross-panel deltas are never mixed.
 */
export function computeDeltas(
  entries: LabEntryLite[],
  panelId: string,
  current: Record<string, number>,
  currentTs: number,
): Record<string, AnalyteDelta> {
  const out: Record<string, AnalyteDelta> = {};
  const prior = entries
    .filter((e) => e.panelId === panelId && e.ts < currentTs)
    .sort((a, b) => b.ts - a.ts);
  for (const [analyteId, cur] of Object.entries(current)) {
    for (const e of prior) {
      const prev = e.values[analyteId];
      if (typeof prev === "number") {
        const delta = cur - prev;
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
): { ts: number; value: number }[] {
  const pts = entries
    .filter((e) => e.panelId === panelId && typeof e.values[analyteId] === "number")
    .map((e) => ({ ts: e.ts, value: e.values[analyteId] as number }))
    .sort((a, b) => a.ts - b.ts);
  if (current) pts.push(current);
  return pts.slice(-n);
}

/** Compact number formatting shared by calc/trend displays. */
export function fmtNum(v: number, decimals = 1): string {
  const r = Math.round(v * 10 ** decimals) / 10 ** decimals;
  return Number.isInteger(r) ? String(r) : String(r);
}

// ─── Combined anion gap across two saved results ─────────────────────────────
export interface CombinedAgResult {
  ag: number;
  na: number;
  cl: number;
  hco3: number;
  /** which result each input came from — "A" = first picked, "B" = second */
  sources: { na: "A" | "B"; cl: "A" | "B"; hco3: "A" | "B" };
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
export function combinedAnionGap(
  a: Record<string, number | string>,
  b: Record<string, number | string>,
): CombinedAgResult | null {
  const pick = (key: string): { v: number; from: "A" | "B" } | null => {
    if (typeof a[key] === "number") return { v: a[key] as number, from: "A" };
    if (typeof b[key] === "number") return { v: b[key] as number, from: "B" };
    return null;
  };
  const na = pick("na");
  const cl = pick("cl");
  const hco3 = pick("hco3");
  if (!na || !cl || !hco3) return null;
  return {
    ag: Math.round((na.v - (cl.v + hco3.v)) * 10) / 10,
    na: na.v,
    cl: cl.v,
    hco3: hco3.v,
    sources: { na: na.from, cl: cl.from, hco3: hco3.from },
  };
}

// ─── Recheck-reminder filtering (pure; storage lives in lib/labReminders.ts) ─
export interface ReminderLite {
  id: string;
  dueTs: number;
}

/** Reminders whose time has come (dueTs ≤ now), earliest first. */
export function dueReminders<T extends ReminderLite>(list: T[], now: number): T[] {
  return list.filter((r) => r.dueTs <= now).sort((x, y) => x.dueTs - y.dueTs);
}

/** Reminders still in the future (dueTs > now), earliest first. */
export function upcomingReminders<T extends ReminderLite>(list: T[], now: number): T[] {
  return list.filter((r) => r.dueTs > now).sort((x, y) => x.dueTs - y.dueTs);
}
