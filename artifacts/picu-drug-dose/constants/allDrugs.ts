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
import { activeDataPack } from "../lib/dataPack";

// Spelling-variant canon (2026-12-22 second-review fix): the same drug
// under its British/US spelling (Aciclovir vs Acyclovir, Adrenaline vs
// Epinephrine, …) is ONE drug — a converted entry that only differs by
// spelling from a hand-checked entry is a duplicate and is dropped.
const VARIANTS: Record<string, string> = {
  aciclovir: "acyclovir",
  adrenaline: "epinephrine",
  noradrenaline: "norepinephrine",
  paracetamol: "acetaminophen",
  salbutamol: "albuterol",
  frusemide: "furosemide",
  lignocaine: "lidocaine",
  amoxycillin: "amoxicillin",
  ciclosporin: "cyclosporine",
  suxamethonium: "succinylcholine",
  cefalexin: "cephalexin",
  phenobarbitone: "phenobarbital",
  rifampicin: "rifampin",
  chlorphenamine: "chlorpheniramine",
};
const norm = (s: string) => {
  let out = s.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  for (const [a, b] of Object.entries(VARIANTS)) out = out.replace(new RegExp(`\\b${a}\\b`, "g"), b);
  return out;
};

const seen = new Set(BASE_DRUGS.map((d) => norm(d.name)));
const converted = CONVERTED_DRUGS.filter((d) => {
  const key = norm(d.name);
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});

// Population-word ceilings (child rows stop under 18 yr etc.)
// and non-calculable labelling — see populationCeiling.ts.
const BUNDLED_DRUGS: Drug[] = [...BASE_DRUGS, ...converted].map((d) => ({
  ...d,
  doses: applyPopulationCeilings(applyClinicalSafetyPatches(d.id, d.doses)),
}));

// Data-only update pack (validated in lib/dataPack.ts; bundled = fallback).
const packDrugs = activeDataPack()?.drugs as Drug[] | undefined;
export const DRUGS: Drug[] = packDrugs ?? BUNDLED_DRUGS;

export { CATEGORIES, calculateDose } from "./drugs";
export type { Drug, DrugCategory, DoseRange } from "./drugs";
