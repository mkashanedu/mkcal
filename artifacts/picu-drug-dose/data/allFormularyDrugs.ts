// Combined formulary: base formulary + Harriet Lane 24e batches.
// Audit-fixed 2026-12-12: garbage entries (page furniture parsed as
// monographs) removed from the HL batches; duplicate IDs are dropped
// by the guard below so displayed counts stay true.
import {
  FORMULARY_DRUGS as BASE_FORMULARY_DRUGS,
  FORMULARY_CATEGORIES,
  type FormularyDrug,
  type FormularyCategory,
} from './formularyData';
import { HL_NEW_DRUGS_1 } from './hlNewDrugs1';
import { HL_NEW_DRUGS_2 } from './hlNewDrugs2';
import { HL_NEW_DRUGS_3 } from './hlNewDrugs3';
import { HL_NEW_DRUGS_4 } from './hlNewDrugs4';
import { applyPopulationCeilings } from '../constants/populationCeiling';
import { applyClinicalSafetyPatches } from '../constants/clinicalSafetyPatches';

const seenIds = new Set<string>();
export const FORMULARY_DRUGS: FormularyDrug[] = [
  ...BASE_FORMULARY_DRUGS,
  ...HL_NEW_DRUGS_1,
  ...HL_NEW_DRUGS_2,
  ...HL_NEW_DRUGS_3,
  ...HL_NEW_DRUGS_4,
]
  .filter((d) => {
    if (seenIds.has(d.id)) return false;
    seenIds.add(d.id);
    return true;
  })
  // Population-word ceilings + non-calculable labelling, same
  // convention as the calculator dataset (populationCeiling.ts).
  .map((d) => ({ ...d, dosing: applyPopulationCeilings(applyClinicalSafetyPatches(d.id, d.dosing)) }));

export { FORMULARY_CATEGORIES };
export type { FormularyDrug, FormularyCategory };

// Re-export the dose-calculation helpers: the drug detail page imports them
// from this file, but they are defined in formularyData.ts.
export { calculateFormularyDose, mgToVolumeMl, type FormularyDoseFormula } from './formularyData';
