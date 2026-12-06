/**
 * Lab Scan — conventional ↔ SI unit conversions.
 *
 * Factors are the standard published conversion factors (Tietz Textbook of
 * Laboratory Medicine / standard laboratory references), derived from molar
 * masses: altValue = primaryValue × factor. The analyte's primary unit (the
 * one in constants/labRanges.ts) is always the default and is the unit that
 * history, custom ranges and flagging use internally — conversions happen
 * only at the display/entry surface, so a value can never be double- or
 * mis-converted in storage.
 *
 * Only analytes with an exact, universally used factor are listed. Where a
 * "conversion" is really a different analyte presentation (urea → BUN), it
 * is listed as a second alternate with its exact factor (BUN = urea ÷ 2.14).
 */

export interface AltUnit {
  unit: string;
  /** multiply the primary-unit value by this to get the alternate value */
  factor: number;
  /** sensible display precision for the alternate unit */
  decimals: number;
}

export const ANALYTE_ALT_UNITS: Record<string, AltUnit[]> = {
  // Glucose: mg/dL × 0.0555 = mmol/L (MW 180.16)
  glucose: [{ unit: "mmol/L", factor: 0.0555, decimals: 1 }],
  "csf-glucose": [{ unit: "mmol/L", factor: 0.0555, decimals: 1 }],
  // Urea: mg/dL × 0.1665 = mmol/L (MW 60.06); ÷ 2.14 = BUN mg/dL
  urea: [
    { unit: "mmol/L", factor: 0.1665, decimals: 1 },
    { unit: "mg/dL (as BUN)", factor: 1 / 2.14, decimals: 0 },
  ],
  // Creatinine: mg/dL × 88.4 = µmol/L (MW 113.12)
  creat: [{ unit: "µmol/L", factor: 88.4, decimals: 0 }],
  // Bilirubin: mg/dL × 17.1 = µmol/L (MW 584.66)
  "bili-t": [{ unit: "µmol/L", factor: 17.1, decimals: 0 }],
  "bili-d": [{ unit: "µmol/L", factor: 17.1, decimals: 0 }],
  // Calcium (total): mg/dL × 0.2495 = mmol/L (atomic mass 40.08)
  ca: [{ unit: "mmol/L", factor: 0.2495, decimals: 2 }],
  // Magnesium: mg/dL × 0.4114 = mmol/L (atomic mass 24.31)
  mg: [{ unit: "mmol/L", factor: 0.4114, decimals: 2 }],
  // Phosphate (as phosphorus): mg/dL × 0.3229 = mmol/L (atomic mass 30.97)
  po4: [{ unit: "mmol/L", factor: 0.3229, decimals: 2 }],
  // Proteins: g/dL × 10 = g/L
  albumin: [{ unit: "g/L", factor: 10, decimals: 0 }],
  tprotein: [{ unit: "g/L", factor: 10, decimals: 0 }],
  globulin: [{ unit: "g/L", factor: 10, decimals: 0 }],
  "csf-protein": [{ unit: "mg/L", factor: 10, decimals: 0 }],
  // Haemoglobin: g/dL × 10 = g/L
  hb: [{ unit: "g/L", factor: 10, decimals: 0 }],
  // Lipids — cholesterol: mg/dL × 0.02586 = mmol/L (MW 386.65)
  chol: [{ unit: "mmol/L", factor: 0.02586, decimals: 2 }],
  hdl: [{ unit: "mmol/L", factor: 0.02586, decimals: 2 }],
  ldl: [{ unit: "mmol/L", factor: 0.02586, decimals: 2 }],
  vldl: [{ unit: "mmol/L", factor: 0.02586, decimals: 2 }],
  // Triglycerides: mg/dL × 0.01129 = mmol/L
  tg: [{ unit: "mmol/L", factor: 0.01129, decimals: 2 }],
  // Uric acid: mg/dL × 59.48 = µmol/L (MW 168.11)
  "uric-acid": [{ unit: "µmol/L", factor: 59.48, decimals: 0 }],
  // Iron / TIBC: µg/dL × 0.179 = µmol/L (atomic mass 55.85)
  iron: [{ unit: "µmol/L", factor: 0.179, decimals: 1 }],
  tibc: [{ unit: "µmol/L", factor: 0.179, decimals: 1 }],
  // Vitamin B12: pg/mL × 0.7378 = pmol/L (MW 1355.4)
  b12: [{ unit: "pmol/L", factor: 0.7378, decimals: 0 }],
  // Vitamin D (25-OH): ng/mL × 2.496 = nmol/L
  vitd: [{ unit: "nmol/L", factor: 2.496, decimals: 0 }],
};

/** Convert a value from the analyte's primary unit into an alternate unit. */
export function toAltUnit(primaryValue: number, alt: AltUnit): number {
  return primaryValue * alt.factor;
}

/** Convert a value entered in an alternate unit back to the primary unit. */
export function fromAltUnit(altValue: number, alt: AltUnit): number {
  return altValue / alt.factor;
}
