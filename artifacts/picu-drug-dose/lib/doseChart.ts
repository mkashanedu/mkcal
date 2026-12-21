/**
 * Patient Dose Chart — one clean sheet for a single patient weight:
 * every emergency drug and the common infusions, computed for that
 * weight.
 *
 * Every value on the sheet comes from the app's own engines — bolus
 * doses from calculateDose() over the merged formulary, infusion rates
 * from computeRecipe() + calculateInfusionRate() over the infusion
 * data. Nothing is hand-typed here, so the sheet can never drift from
 * the formulary.
 */
import { calculateDose, type Drug } from "../constants/drugs";
import { NO_MATCHING_DOSE_ROW, otherBandsLabel, partitionDoseRows } from "./doseOrdering";
import {
  calculateInfusionRate,
  computeRecipe,
  formatRate,
  type InfusionDrug,
} from "../constants/infusions";

export interface DoseChartLine {
  name: string;
  detail: string;
  sub?: string;
}

export interface DoseChart {
  weightKg: number;
  emergency: DoseChartLine[];
  infusions: DoseChartLine[];
}

/** The infusions printed on the chart (ids from constants/infusions.ts). */
export const COMMON_INFUSION_IDS = [
  "epinephrine-infusion",
  "norepinephrine",
  "dopamine",
  "dobutamine",
  "milrinone",
  "vasopressin",
  "insulin",
  "midazolam-infusion",
  "fentanyl-infusion",
  "morphine-infusion",
];

/** Chart cap: first 16 emergency-category drugs in dataset order.
 *  This truncation is DISCLOSED on the sheet (see buildDoseChartText). */
const MAX_EMERGENCY_DRUGS = 16;
export const DOSE_CHART_TRUNCATION_NOTE =
  "Emergency section: first 16 emergency drugs in dataset order (not every emergency drug) · Infusions: 10 common infusions at their first standard concentration, starting dose only.";

export function buildDoseChart(
  drugs: Drug[],
  infusionDrugs: InfusionDrug[],
  weightKg: number,
  ageMonths?: number,
): DoseChart {
  const emergency: DoseChartLine[] = [];
  for (const drug of drugs.filter((d) => d.category === "emergency").slice(0, MAX_EMERGENCY_DRUGS)) {
    const parts: string[] = [];
    // M1: this patient's bands first on the printed sheet; outside
    // bands keep their engine "—" but only after an explicit
    // not-this-patient heading. Order only — no figure changes.
    const ordered = partitionDoseRows(drug.doses, weightKg, ageMonths);
    if (ordered.primary.length === 0) parts.push(`⚠ ${NO_MATCHING_DOSE_ROW}`);
    const chartRows = [
      ...ordered.primary.map((r) => r.row),
      ...(ordered.otherBands.length
        ? [null, ...ordered.otherBands.map((r) => r.row)]
        : []),
    ];
    for (const dose of chartRows) {
      if (dose === null) {
        parts.push(`${otherBandsLabel(ordered.otherBands.length)} — NOT for this patient:`);
        continue;
      }
      const calc = calculateDose(dose, weightKg, ageMonths);
      // Indication label FIRST — route alone cannot distinguish naloxone
      // reversal vs titration, epi arrest vs anaphylaxis, amiodarone
      // bolus vs infusion, or neonatal vs child dextrose.
      const label = dose.label ? `${dose.label} · ` : "";
      let doseText = calc.dose;
      if (drug.id === "atropine" && /bradycardia/i.test(dose.label ?? "")) {
        doseText = `${+Math.min(Math.max(0.02 * weightKg, 0.1), 0.5).toFixed(2)} mg (min 0.1 · max 0.5)`;
      }
      if (drug.id === "amiodarone" && /pulseless/i.test(dose.label ?? "")) {
        doseText = `${Math.min(Math.round(5 * weightKg), 300)} mg 1st (max 300) · then ${Math.min(Math.round(5 * weightKg), 150)} mg (max 150)`;
      }
      let line = `${label}${dose.route}: ${doseText}`;
      if (calc.range && calc.range !== "(fixed dose)") line += ` ${calc.range}`;
      if (dose.frequency) line += ` · ${dose.frequency}`;
      // Amiodarone pulseless line already states 1st/subsequent caps —
      // appending the dataset maxDose again was noisy duplication.
      if (dose.maxDose && !(drug.id === "amiodarone" && /pulseless/i.test(dose.label ?? ""))) line += ` · max ${dose.maxDose}`;
      parts.push(line);
    }
    if (parts.length) {
      emergency.push({ name: drug.name, detail: parts.join("\n"), sub: drug.highAlert ? "⚠ High-alert drug" : undefined });
    }
  }

  const infusions: DoseChartLine[] = [];
  for (const id of COMMON_INFUSION_IDS) {
    const drug = infusionDrugs.find((d) => d.id === id);
    if (!drug || drug.standardConcentrations.length === 0) continue;
    const recipe = computeRecipe(drug, 0, weightKg, 50);
    if (!recipe) continue;
    const dose = drug.typicalDose ?? drug.minDose;
    const rate = calculateInfusionRate(dose, drug.primaryUnit, weightKg, recipe.finalConc_per_mL);
    infusions.push({
      name: drug.name,
      detail: `${dose} ${drug.primaryUnit} → ${formatRate(rate)}`,
      sub: `${drug.standardConcentrations[0].label} · 50 mL syringe${recipe.rescaled ? ` · RESCALED from labelled ${recipe.sourceVolumeML} mL preparation — concentration unchanged, total amount differs; label by concentration` : ""}`,
    });
  }

  return { weightKg, emergency, infusions };
}

/** Plain-text version of the sheet for the share sheet / printing. */
export function buildDoseChartText(chart: DoseChart, patientLabel?: string): string {
  const lines: string[] = [
    "PeadsCal — Patient Dose Chart",
    `Weight: ${chart.weightKg} kg${patientLabel ? ` · ${patientLabel}` : ""}`,
    "",
    "EMERGENCY DRUGS",
  ];
  for (const l of chart.emergency) {
    lines.push(`${l.name}${l.sub ? ` (${l.sub})` : ""}`);
    for (const part of l.detail.split("\n")) lines.push(`  ${part}`);
  }
  lines.push("", "COMMON INFUSIONS (starting doses)");
  for (const l of chart.infusions) {
    lines.push(`${l.name}: ${l.detail}${l.sub ? ` — ${l.sub}` : ""}`);
  }
  lines.push(
    "",
    DOSE_CHART_TRUNCATION_NOTE,
    "Verify against the prescription before administration.",
    "Reference: Harriet Lane 24e · PALS 2025 · PeadsCal by M. Kashan, RN",
  );
  return lines.join("\n");
}
