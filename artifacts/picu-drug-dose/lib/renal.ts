/**
 * Renal caution flags for drug pages (audit-fixed 2026-12-12).
 *
 * Explicit flag wins over inference:
 *  - renalFlag "none":    NO renal dose adjustment — badge must NOT fire,
 *                         even if a renalAdjustment table explains why.
 *  - renalFlag "adjust":  renal table applies — badge points at it.
 *  - renalFlag "caution": renally cleared / adjustment usually required,
 *                         but the app has no renal dosing table.
 * Legacy entries without a flag fall back to table presence, except
 * tables whose text states no renal adjustment.
 */

export interface RenalCaution {
  level: "data" | "caution";
  text: string;
}

const RENALLY_CLEARED_NO_TABLE = new Set<string>([
  "fx-amikacin-iv",
  "fx-amikacin-sulfate",
  "fx-cefotaxime",
  "fx-cefepime",
  "fx-enoxaparin",
  "fx-lithium",
  "fx-gabapentin",
  "fx-metformin",
  "fx-ganciclovir",
  "fx-valganciclovir",
  "fx-allopurinol",
  "fx-atenolol",
  "fx-valacyclovir",
  "fx-aciclovir-iv",
  // Audit F-11: renal adjustment mentioned in text, previously no badge.
  "fx-amoxicillin-clavulanate",
  "fx-cetirizine",
  "fx-famotidine",
  "fx-fexofenadine",
  "fx-levocetirizine",
  "fx-levothyroxine",
  "fx-oseltamivir",
  "fx-phenytoin",
  "fx-topiramate",
  "fx-trimethoprim",
  "fx-baclofen",
  // Reaudit loop 2A: renally cleared, adjustment in monograph, no app table.
  "fx-famciclovir",
  "fx-cefiderocol",
  "fx-flucytosine",
  "fx-ciprofloxacin",
  "fx-ciprofloxacin",
  "fx-levofloxacin",
  "fx-ethambutol-hcl",
  "fx-rifabutin",
]);

const NO_ADJUSTMENT_TEXT =
  /no (renal )?dose adjustment|no renal adjustment|not renally|primarily hepatic/i;

export function renalCaution(drug: {
  id: string;
  renalFlag?: "adjust" | "none" | "caution";
  renalAdjustment?: { gfr: string; adjustment: string }[];
}): RenalCaution | null {
  if (drug.renalFlag === "none") return null;
  if (drug.renalFlag === "caution" || RENALLY_CLEARED_NO_TABLE.has(drug.id)) {
    if (drug.renalFlag !== "adjust") {
      return {
        level: "caution",
        text: "Renally cleared — dose adjustment is usually required in renal impairment. This app has no renal dosing table for this drug; check the formulary monograph or pharmacy.",
      };
    }
  }
  if (drug.renalAdjustment && drug.renalAdjustment.length > 0) {
    const allNoAdjustment = drug.renalAdjustment.every((r) =>
      NO_ADJUSTMENT_TEXT.test(r.adjustment)
    );
    if (allNoAdjustment && drug.renalFlag !== "adjust") return null;
    return {
      level: "data",
      text: "This drug has renal dose adjustments — see the Renal section further down this page before prescribing in renal impairment.",
    };
  }
  if (drug.renalFlag === "adjust") {
    return {
      level: "caution",
      text: "Renal dose adjustment applies — check the formulary monograph or pharmacy before prescribing in renal impairment.",
    };
  }
  return null;
}
