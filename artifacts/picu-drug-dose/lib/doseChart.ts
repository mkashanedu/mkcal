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

const MAX_EMERGENCY_DRUGS = 16;

export function buildDoseChart(
  drugs: Drug[],
  infusionDrugs: InfusionDrug[],
  weightKg: number,
  ageMonths?: number,
): DoseChart {
  const emergency: DoseChartLine[] = [];
  for (const drug of drugs.filter((d) => d.category === "emergency").slice(0, MAX_EMERGENCY_DRUGS)) {
    const parts: string[] = [];
    for (const dose of drug.doses) {
      const calc = calculateDose(dose, weightKg, ageMonths);
      let line = `${dose.route}: ${calc.dose}`;
      if (calc.range && calc.range !== "(fixed dose)") line += ` ${calc.range}`;
      if (dose.frequency) line += ` · ${dose.frequency}`;
      if (dose.maxDose) line += ` · max ${dose.maxDose}`;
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
      sub: `${drug.standardConcentrations[0].label} · 50 mL syringe`,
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
    "Verify against the prescription before administration.",
    "Reference: Harriet Lane 24e · PeadsCal by M. Kashan, RN",
  );
  return lines.join("\n");
}
