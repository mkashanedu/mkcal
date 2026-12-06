/**
 * Lab Scan — interpretation logic.
 *
 * Two parts:
 *  1. flagValue(): flags one numeric result against the age-band range in
 *     constants/labRanges.ts (Low / Normal / High / Critical).
 *  2. interpretGas(): a real acid–base engine for the gas panels (primary
 *     disorder, expected-compensation checks — Winter's formula for
 *     metabolic acidosis, the standard acute/chronic rules for respiratory
 *     disorders — plus anion gap and delta ratio when Na/Cl are present).
 *  3. panelNotes(): reference-backed pattern notes for the other panels.
 *     Deliberately conservative: patterns are described, never diagnosed,
 *     and every note ends in clinical correlation.
 */
import { Analyte, AgeBand, RangeSet, getRange } from "@/constants/labRanges";

export type Flag = "critical-low" | "low" | "normal" | "high" | "critical-high" | "none";

/**
 * Flag one value. `rangeOverride` (a custom lab range from
 * lib/labStore.ts) replaces the published range when supplied; pass null
 * explicitly to force "no reference". Omit it for the published behaviour.
 */
export function flagValue(a: Analyte, band: AgeBand, v: number, rangeOverride?: RangeSet | null): Flag {
  if (a.kind !== "numeric") return "none";
  const r = rangeOverride !== undefined ? rangeOverride : getRange(a, band);
  if (!r) return "none";
  const mode = a.flagMode ?? "range";
  if (mode !== "floor") {
    if (r.critHigh !== undefined && v >= r.critHigh) return "critical-high";
    if (v > r.high) return "high";
  }
  if (mode !== "ceiling") {
    if (r.critLow !== undefined && v <= r.critLow) return "critical-low";
    if (v < r.low) return "low";
  }
  return "normal";
}

export const FLAG_LABEL: Record<Flag, string> = {
  "critical-low": "CRITICAL LOW",
  low: "Low",
  normal: "Normal",
  high: "High",
  "critical-high": "CRITICAL HIGH",
  none: "—",
};

// ─── Acid–base engine ────────────────────────────────────────────────────────
export interface GasValues {
  ph?: number;
  pco2?: number;
  hco3?: number;
  na?: number;
  cl?: number;
}

const n1 = (x: number) => Math.round(x * 10) / 10;

export function interpretGas(g: GasValues): string[] {
  const out: string[] = [];
  const { ph, pco2, hco3 } = g;
  if (ph === undefined && pco2 === undefined && hco3 === undefined) return out;

  if (ph !== undefined) {
    if (ph < 7.35) out.push(`pH ${ph} — acidaemia.`);
    else if (ph > 7.45) out.push(`pH ${ph} — alkalaemia.`);
    else out.push(`pH ${ph} — within the normal range${hco3 !== undefined && pco2 !== undefined && (hco3 < 22 || hco3 > 26 || pco2 < 35 || pco2 > 45) ? ", but HCO₃⁻/pCO₂ are abnormal — a compensated or mixed disorder is likely" : ""}.`);
  }

  if (hco3 !== undefined && pco2 !== undefined) {
    // Pick the PRIMARY disorder(s) from the pH direction first — running
    // every rule at once double-reports compensated disorders. With a
    // normal pH and both sides abnormal, both are reported (mixed /
    // fully compensated picture).
    const metAcid = hco3 < 22;
    const metAlk = hco3 > 26;
    const respAcid = pco2 > 45;
    const respAlk = pco2 < 35;
    let primaries: string[];
    if (ph !== undefined && ph < 7.35) primaries = [metAcid && "metAcid", respAcid && "respAcid"].filter(Boolean) as string[];
    else if (ph !== undefined && ph > 7.45) primaries = [metAlk && "metAlk", respAlk && "respAlk"].filter(Boolean) as string[];
    else
      primaries = [metAcid && "metAcid", metAlk && "metAlk", respAcid && "respAcid", respAlk && "respAlk"].filter(
        Boolean,
      ) as string[];

    // Metabolic acidosis — Winter's formula
    if (primaries.includes("metAcid")) {
      const exp = 1.5 * hco3 + 8;
      out.push(`Primary metabolic acidosis (HCO₃⁻ ${hco3}). Expected compensatory pCO₂ = 1.5 × ${hco3} + 8 = ${n1(exp)} ± 2 mmHg (Winter's formula).`);
      if (pco2 > exp + 2) out.push(`Actual pCO₂ ${pco2} is HIGHER than expected — additional respiratory acidosis (inadequate ventilation / compensation).`);
      else if (pco2 < exp - 2) out.push(`Actual pCO₂ ${pco2} is LOWER than expected — additional respiratory alkalosis.`);
      else out.push(`Actual pCO₂ ${pco2} matches — respiratory compensation is appropriate.`);
    }
    // Metabolic alkalosis
    if (primaries.includes("metAlk")) {
      const exp = 0.7 * hco3 + 20;
      out.push(`Primary metabolic alkalosis (HCO₃⁻ ${hco3}). Expected compensatory pCO₂ = 0.7 × ${hco3} + 20 = ${n1(exp)} ± 5 mmHg.`);
      if (pco2 > exp + 5) out.push(`Actual pCO₂ ${pco2} is higher than expected — additional respiratory acidosis.`);
      else if (pco2 < exp - 5) out.push(`Actual pCO₂ ${pco2} is lower than expected — additional respiratory alkalosis.`);
      else out.push(`Actual pCO₂ ${pco2} is in the expected compensatory range.`);
    }
    // Respiratory acidosis — acute vs chronic HCO₃⁻ rules
    if (primaries.includes("respAcid")) {
      const d = (pco2 - 40) / 10;
      const acute = 24 + d * 1;
      const chronic = 24 + d * 3.5;
      out.push(`Primary respiratory acidosis (pCO₂ ${pco2}). Expected HCO₃⁻: acute ≈ ${n1(acute)}, chronic ≈ ${n1(chronic)} mmol/L.`);
      if (hco3 > chronic + 2) out.push(`Actual HCO₃⁻ ${hco3} exceeds even chronic compensation — additional metabolic alkalosis.`);
      else if (hco3 >= acute - 2 && hco3 <= chronic + 2)
        out.push(`Actual HCO₃⁻ ${hco3} fits ${hco3 < (acute + chronic) / 2 ? "acute (or early) respiratory acidosis" : "chronic / compensated respiratory acidosis"}.`);
      else out.push(`Actual HCO₃⁻ ${hco3} is below acute compensation — additional metabolic acidosis.`);
    }
    // Respiratory alkalosis
    if (primaries.includes("respAlk")) {
      const d = (40 - pco2) / 10;
      const acute = 24 - d * 2;
      const chronic = 24 - d * 4.5;
      out.push(`Primary respiratory alkalosis (pCO₂ ${pco2}). Expected HCO₃⁻: acute ≈ ${n1(acute)}, chronic ≈ ${n1(chronic)} mmol/L.`);
      if (hco3 < chronic - 2) out.push(`Actual HCO₃⁻ ${hco3} is below chronic compensation — additional metabolic acidosis.`);
      else if (hco3 > acute + 2) out.push(`Actual HCO₃⁻ ${hco3} is above acute compensation — additional metabolic alkalosis.`);
      else out.push(`Actual HCO₃⁻ ${hco3} fits ${hco3 > (acute + chronic) / 2 ? "acute respiratory alkalosis" : "chronic / compensated respiratory alkalosis"}.`);
    }
  } else if (hco3 !== undefined || pco2 !== undefined) {
    out.push("Compensation can only be checked when both HCO₃⁻ and pCO₂ are entered.");
  }

  // Anion gap + delta ratio
  if (g.na !== undefined && g.cl !== undefined && hco3 !== undefined) {
    const ag = g.na - (g.cl + hco3);
    out.push(`Anion gap = ${g.na} − (${g.cl} + ${hco3}) = ${n1(ag)} mmol/L (normal 8–16, without K⁺).`);
    if (ag > 16) {
      out.push("Raised anion gap — a high-AG metabolic acidosis component is present (lactate, ketones, renal failure, toxins).");
      if (hco3 < 22) {
        const dr = (ag - 12) / (24 - hco3);
        if (dr < 0.4) out.push(`Delta ratio ${n1(dr)} (<0.4) — combined high-AG and normal-AG acidosis.`);
        else if (dr <= 2) out.push(`Delta ratio ${n1(dr)} (1–2) — pattern of a fairly pure high-AG metabolic acidosis.`);
        else out.push(`Delta ratio ${n1(dr)} (>2) — high-AG acidosis plus a concurrent metabolic alkalosis (or chronic respiratory acidosis).`);
      }
    } else if (hco3 < 22) {
      out.push("Normal anion gap with a low HCO₃⁻ — normal-AG (hyperchloraemic) metabolic acidosis pattern.");
    }
  }
  return out;
}

// ─── Pattern notes for non-gas panels ────────────────────────────────────────
export function panelNotes(
  panelId: string,
  values: Record<string, number>,
  flags: Record<string, Flag>,
): string[] {
  const out: string[] = [];
  const F = (id: string) => flags[id] ?? "none";
  const abnormal = (id: string) => F(id) === "low" || F(id) === "high" || F(id) === "critical-low" || F(id) === "critical-high";
  const crit = (id: string) => F(id) === "critical-low" || F(id) === "critical-high";

  switch (panelId) {
    case "electrolytes": {
      if (crit("k"))
        out.push("CRITICAL potassium — continuous ECG monitoring and urgent correction per your unit protocol. If the value is unexpected, repeat on a non-haemolysed sample, but do not delay treatment of a symptomatic patient.");
      if (crit("na"))
        out.push("CRITICAL sodium — correct at a controlled rate (too-rapid correction is itself dangerous); follow your unit / Harriet Lane guidance.");
      if (crit("glucose"))
        out.push("Marked glucose abnormality — for a high value, check ketones and a blood gas for DKA; for a low value, treat hypoglycaemia and recheck promptly.");
      if (crit("ca"))
        out.push("CRITICAL total calcium — confirm with ionised calcium and correlate with ECG changes.");
      break;
    }
    case "cbc": {
      if (abnormal("hb") && F("hb") !== "high" && abnormal("plt") && F("plt") !== "high" && (F("wbc") === "low" || F("wbc") === "critical-low"))
        out.push("All three cell lines are low — pancytopenia pattern. This needs urgent clinical and haematology correlation.");
      if (crit("plt"))
        out.push("Severely low platelets — bleeding precautions; review the coagulation / DIC screen and recent heparin exposure.");
      if (crit("wbc"))
        out.push("Critically abnormal WBC — in a febrile or unwell patient treat as possible sepsis until proven otherwise.");
      break;
    }
    case "lft": {
      const hep = abnormal("alt") || abnormal("ast");
      const chol = abnormal("alp");
      if (hep && !chol) out.push("Enzyme pattern is predominantly hepatocellular (transaminases raised out of proportion to ALP).");
      if (chol && !hep) out.push("Enzyme pattern is predominantly cholestatic (ALP raised out of proportion to transaminases) — check GGT and image the biliary tree as indicated.");
      if (abnormal("bili-t") && F("albumin") === "low")
        out.push("Raised bilirubin with low albumin — check the INR: together these mark impaired hepatic synthetic function.");
      break;
    }
    case "rft": {
      if (abnormal("creat"))
        out.push("Creatinine is above the reference range — stage any AKI with KDIGO criteria (change from baseline creatinine plus urine output), and review nephrotoxic drugs and perfusion.");
      if (abnormal("urea") && !abnormal("creat"))
        out.push("Urea is raised out of proportion to creatinine — consider prerenal causes (hypovolaemia, high catabolism), GI bleeding, steroids or a high protein load.");
      break;
    }
    case "coag":
    case "dic": {
      if (abnormal("pt") || abnormal("aptt") || abnormal("inr") || abnormal("fibrinogen") || abnormal("ddimer"))
        out.push("DIC is a clinical-laboratory picture: platelet count, PT prolongation, fibrinogen and D-dimer/FDP together make the ISTH score — review all four plus the underlying cause (usually sepsis).");
      break;
    }
    case "csf": {
      if (abnormal("csf-wbc") && abnormal("csf-protein"))
        out.push("Raised CSF cells with raised protein — a pattern seen in bacterial meningitis, but also in other CNS inflammation. Correlate with Gram stain, culture, the paired glucose ratio and the clinical picture; do not delay antibiotics for results.");
      break;
    }
    case "cardiac-shock": {
      if (abnormal("trop-i") || abnormal("trop-t"))
        out.push("Troponin above the 99th-percentile cutoff indicates myocardial injury — trend serial levels and correlate with ECG and echo. Injury alone does not prove myocardial infarction (sepsis, PE, myocarditis and renal failure also raise it).");
      if (crit("scvo2"))
        out.push("Critically low ScvO₂ — oxygen delivery is not meeting consumption; reassess the shock state (haemoglobin, SaO₂, cardiac output, source control).");
      break;
    }
    case "metabolic-crisis": {
      if (crit("ammonia"))
        out.push("CRITICAL ammonia — treat as a metabolic emergency: stop protein intake, start IV glucose, and involve metabolic / senior teams immediately per your unit protocol.");
      if (crit("bhb"))
        out.push("β-hydroxybutyrate in the DKA range — correlate with glucose, pH and anion gap and follow your DKA protocol.");
      if (abnormal("osm-gap"))
        out.push("Raised osmolar gap — consider unmeasured osmoles (toxic alcohols, mannitol) alongside lactate and ketones; discuss with seniors / poisons advice early.");
      break;
    }
    case "tdm-tox": {
      if (crit("digoxin"))
        out.push("Digoxin in the toxic range — check potassium, magnesium and renal function, review interacting drugs, and watch the ECG for arrhythmias.");
      if (crit("phenytoin"))
        out.push("Phenytoin in the toxic range — look for nystagmus, ataxia and drowsiness; check albumin and consider a free (unbound) level.");
      if (crit("vanco-trough") || crit("amik-trough") || crit("genta-trough"))
        out.push("Aminoglycoside / vancomycin level in the high-toxicity zone — hold and discuss the next dose with pharmacy and the prescriber; check renal function and hearing/balance symptoms.");
      break;
    }
    case "endocrine": {
      if (values["hba1c"] !== undefined && values["hba1c"] >= 6.5)
        out.push("HbA1c is in the diabetes range by ADA criteria (≥6.5%) — confirm with a repeat HbA1c or fasting glucose unless the patient is symptomatic with hyperglycaemia.");
      const tsh = F("tsh"), ft4 = F("ft4");
      if ((tsh === "high" || tsh === "critical-high") && (ft4 === "low" || ft4 === "critical-low"))
        out.push("High TSH with low Free T4 — pattern of overt primary hypothyroidism.");
      else if ((tsh === "high") && ft4 === "normal")
        out.push("High TSH with a normal Free T4 — pattern of subclinical hypothyroidism; repeat and correlate clinically.");
      else if ((tsh === "low") && (ft4 === "high" || ft4 === "critical-high"))
        out.push("Suppressed TSH with high Free T4 — pattern of overt thyrotoxicosis.");
      break;
    }
    case "inflammatory": {
      if (crit("pct"))
        out.push("Procalcitonin ≥2 ng/mL — high risk of severe bacterial sepsis in the right clinical setting; ensure cultures, antibiotics and source control are addressed.");
      break;
    }
  }
  return out;
}
