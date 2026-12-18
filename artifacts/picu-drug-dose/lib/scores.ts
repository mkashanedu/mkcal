/**
 * Score/calculator logic extracted for the audit fix programme:
 * BIG score mortality, VIS bands, BP classification guardrails and
 * SAM/MAM definitions. Pure + unit-tested. UIs live in
 * app/tool/[id].tsx and components/BPGrowthCalc.tsx (other domains)
 * and must be wired to these functions — see fix-C report.
 */

/** BIG = base deficit + 2.5 x INR + (15 - GCS). Admission values. */
export function bigScore(baseDeficit: number, inr: number, gcs: number): number | null {
  if (![baseDeficit, inr, gcs].every(Number.isFinite)) return null;
  if (baseDeficit < 0 || baseDeficit > 50) return null; // base EXCESS is not a negative deficit; >50 implausible
  // GCS is a whole-number scale (3.5 is a typo); INR >20 implausible
  // (reaudit-loop4-2 m3 — previously computed a ~100% mortality).
  if (inr <= 0 || inr > 20 || !Number.isInteger(gcs) || gcs < 3 || gcs > 15) return null;
  return baseDeficit + 2.5 * inr + (15 - gcs);
}

/**
 * BIG mortality from the derivation logistic model
 * (Borgman et al.: mortality = 1/(1+e^-(0.2*BIG - 5.208))).
 * Derivation: paediatric trauma (not blunt-only), admission labs.
 * A BIG of 16 is ~12% predicted mortality, not a death sentence;
 * never display band labels without this number.
 */
export function bigMortality(big: number): number {
  return 1 / (1 + Math.exp(-(0.2 * big - 5.208)));
}
export const BIG_NOTE =
  "BIG uses ADMISSION base deficit (not base excess), INR and GCS. Mortality is the derivation-cohort logistic estimate (Borgman et al., paediatric trauma) — a risk estimate, not a prognosis for this child.";

/**
 * Vasoactive-Inotropic Score. Formula as published (Gaies et al.).
 * Vasopressin enters as units/kg/MIN x10000 — unit infusions are
 * usually charted units/kg/HR, a 60x trap: this function takes the
 * per-hour rate and converts, and rejects negative inputs.
 */
export interface VisInput {
  dopamine?: number; dobutamine?: number; epinephrine?: number;
  norepinephrine?: number; milrinone?: number; // all mcg/kg/min
  vasopressinUnitsKgHr?: number; // converted to /min internally
}
export function visScore(v: VisInput): number | null {
  const vals = [v.dopamine, v.dobutamine, v.epinephrine, v.norepinephrine, v.milrinone, v.vasopressinUnitsKgHr];
  if (vals.some((x) => x !== undefined && (!Number.isFinite(x) || x < 0))) return null;
  // Plausibility ceilings (decimal/unit slips): beyond these the entry
  // is a typo, not a score — null, never a huge printed VIS.
  if ((v.dopamine ?? 0) > 100 || (v.dobutamine ?? 0) > 100 ||
      (v.epinephrine ?? 0) > 20 || (v.norepinephrine ?? 0) > 20 ||
      (v.milrinone ?? 0) > 10 || (v.vasopressinUnitsKgHr ?? 0) > 5) return null;
  return (
    (v.dopamine ?? 0) + (v.dobutamine ?? 0) +
    100 * (v.epinephrine ?? 0) + 100 * (v.norepinephrine ?? 0) +
    10 * (v.milrinone ?? 0) +
    10000 * ((v.vasopressinUnitsKgHr ?? 0) / 60)
  );
}
export const VIS_NOTE =
  "VIS bands are population/timing-specific: 'high' in the derivation work is maximum VIS ≥20 in the first 24 hr after infant cardiac surgery. Do not apply generic mild/moderate/severe labels outside that context. Vasopressin here is entered in units/kg/HR and converted (÷60).";

/**
 * AAP 2017 classification guardrails for adolescents >=13 yr (fixed
 * thresholds). DBP 80-89 is STAGE 1, never 'elevated'. For <13 yr
 * classification needs percentile tables (HL Tables 19.5/19.6) —
 * interpolated percentiles are estimates and must be labelled.
 */
export function bpClass13Plus(sbp: number, dbp: number): "normal" | "elevated" | "stage1" | "stage2" | null {
  // Both values required and plausible — SBP alone (DBP blank = 0)
  // must never classify as "normal".
  if (!Number.isFinite(sbp) || !Number.isFinite(dbp)) return null;
  if (sbp < 40 || sbp > 260 || dbp < 20 || dbp > 180 || dbp >= sbp) return null;
  if (sbp >= 140 || dbp >= 90) return "stage2";
  if (sbp >= 130 || dbp >= 80) return "stage1";
  if (sbp >= 120) return "elevated"; // DBP must be <80 here
  return "normal";
}

/**
 * SAM/MAM (Nelson 22e Ch.62; WHO): SAM = weight-for-length/height
 * z < -3, OR MUAC <115 mm (6-59 months), OR bilateral pitting
 * oedema. MAM = WFH z -3 to <-2 or MUAC 115-<125 mm.
 * Weight-for-AGE z<-2 is UNDERWEIGHT, never SAM/MAM.
 */
export function nutritionClass(input: {
  wfhZ?: number; muacMm?: number; ageMonths?: number; bilateralOedema?: boolean;
}): "SAM" | "MAM" | "not-acute-malnutrition" | "insufficient-data" {
  // NaN/implausible entries are NOT measured-normal (reaudit-loop4-2
  // m3: muacMm NaN / wfhZ NaN returned "not-acute-malnutrition").
  const wfhValid = input.wfhZ !== undefined && Number.isFinite(input.wfhZ) && input.wfhZ >= -6 && input.wfhZ <= 6;
  const muacValid = input.muacMm !== undefined && Number.isFinite(input.muacMm) && input.muacMm >= 50 && input.muacMm <= 300
    && input.ageMonths !== undefined && Number.isFinite(input.ageMonths) && input.ageMonths >= 6 && input.ageMonths <= 59;
  if (input.bilateralOedema) return "SAM";
  if ((wfhValid && (input.wfhZ as number) < -3) || (muacValid && (input.muacMm as number) < 115)) return "SAM";
  if ((wfhValid && (input.wfhZ as number) < -2) || (muacValid && (input.muacMm as number) < 125)) return "MAM";
  if (!wfhValid && !muacValid) return "insufficient-data";
  return "not-acute-malnutrition";
}
export const SAM_NOTE =
  "SAM/MAM come from weight-for-height/length, MUAC (6–59 mo) and oedema (Nelson Ch.62/WHO) — never from weight-for-age, which defines underweight.";
