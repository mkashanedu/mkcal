// Unified calculator dataset: hand-checked calculator drugs
// (constants/drugs.ts) plus formulary drugs converted into calculator
// format (constants/formularyConverted.ts). Audit-fixed 2026-12-12:
// garbage entries and the ampicillin-sulbactam duplicate were removed
// from the converted set; the guard below also drops any future
// converted entry whose normalised name duplicates a hand-checked
// entry or another converted entry, so counts stay true.
import { DRUGS as BASE_DRUGS, type Drug } from "./drugs";
import { CONVERTED_DRUGS } from "./formularyConverted";
import { applyPopulationCeilings } from "./populationCeiling";
import { applyClinicalSafetyPatches } from "./clinicalSafetyPatches";

const norm = (s: string) =>
  s.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, " ").trim();

const seen = new Set(BASE_DRUGS.map((d) => norm(d.name)));
const converted = CONVERTED_DRUGS.filter((d) => {
  const key = norm(d.name);
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});

// Population-word ceilings (child rows stop under 18 yr etc.)
// and non-calculable labelling — see populationCeiling.ts.
export const DRUGS: Drug[] = [...BASE_DRUGS, ...converted].map((d) => ({
  ...d,
  doses: applyPopulationCeilings(applyClinicalSafetyPatches(d.id, d.doses)),
}));

export { CATEGORIES, calculateDose } from "./drugs";
export type { Drug, DrugCategory, DoseRange } from "./drugs";
