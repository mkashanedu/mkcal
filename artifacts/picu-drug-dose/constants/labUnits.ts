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

/**
 * Own-key map lookup (loop27): a prototype-key analyte id
 * ("__proto__"/"constructor"/…) must behave exactly like an unknown
 * id — a plain-object lookup returns Object.prototype / the Object
 * constructor, which threw on spread/.map and faked unit risk.
 */
const own = <T,>(m: Record<string, T>, k: string): T | undefined =>
  typeof k === "string" && Object.prototype.hasOwnProperty.call(m, k) ? m[k] : undefined;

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
  // Gas pressures: mmHg × 0.133322 = kPa
  pco2: [{ unit: "kPa", factor: 0.133322, decimals: 1 }],
  po2: [{ unit: "kPa", factor: 0.133322, decimals: 1 }],
  // Troponin: ng/mL × 1000 = ng/L (high-sensitivity assays)
  "trop-i": [{ unit: "ng/L", factor: 1000, decimals: 0 }],
  "trop-t": [{ unit: "ng/L", factor: 1000, decimals: 0 }],
  // CRP: mg/L × 0.1 = mg/dL
  crp: [{ unit: "mg/dL", factor: 0.1, decimals: 1 }],
  // Fibrinogen: mg/dL × 0.01 = g/L
  fibrinogen: [{ unit: "g/L", factor: 0.01, decimals: 1 }],
};

/**
 * loop27: a junk alt/factor (null alt, factor 0/negative/non-finite)
 * yields NaN — the sentinel every caller already finite-checks and
 * refuses on — never a throw or an Infinity from a zero factor.
 * A valid conversion that overflows stays Infinity (callers refuse).
 */
const saneFactor = (alt: AltUnit): number | null =>
  alt && typeof alt === "object" && Number.isFinite(alt.factor) && alt.factor > 0
    ? alt.factor : null;

/** Convert a value from the analyte's primary unit into an alternate unit. */
export function toAltUnit(primaryValue: number, alt: AltUnit): number {
  const f = saneFactor(alt);
  return f === null || typeof primaryValue !== "number" ? NaN : primaryValue * f;
}

/** Convert a value entered in an alternate unit back to the primary unit. */
export function fromAltUnit(altValue: number, alt: AltUnit): number {
  const f = saneFactor(alt);
  return f === null || typeof altValue !== "number" ? NaN : altValue / f;
}

/**
 * Round a converted CENSORED bound OUTWARD (loop6 W1): a "<" / "≤" bound
 * only ever moves DOWN and a ">" / "≥" bound only ever moves UP, so the
 * guarantee the bound carries can never weaken across a unit toggle or
 * conflict pick (glucose "<54" mg/dL must never round-trip to "<54.054"
 * and lose its critical-low flag). Exact values round normally.
 */
export function roundBoundOutward(
  value: number,
  decimals: number,
  censor: string | null | undefined,
): number {
  // loop27: junk decimals (NaN/400) produced NaN — clamp like fmtNum
  // (finite → floor 0..15, junk → 0); callers pass 0–3, unchanged.
  const dec = Number.isFinite(decimals)
    ? Math.min(15, Math.max(0, Math.floor(decimals))) : 0;
  const scale = 10 ** dec;
  if (censor === "<" || censor === "≤")
    return Math.floor(value * scale + 1e-9) / scale;
  if (censor === ">" || censor === "≥")
    return Math.ceil(value * scale - 1e-9) / scale;
  return Math.round(value * scale) / scale;
}

/**
 * Plain-decimal formatting for grid/prefill strings (loop20 m1):
 * String(v) switches to exponent form at |v| ≥ 1e21 or 0 < |v| < 1e-6
 * ("1e+21", "1e-7"), which parseLabInput rightly refuses — a prefilled
 * censored bound like ">1e+21" was unparseable in the confirm grid.
 * Expand the exponent so every finite value round-trips the parser.
 */
export function formatPlainDecimal(v: number): string {
  // loop26: never render the literal "NaN"/"Infinity" (fmtNum parity);
  // every caller guards finite, so this only closes the direct-API corner.
  if (typeof v !== "number" || !Number.isFinite(v)) return "—";
  const s = String(v);
  const m = /^(-?)(\d+)(?:\.(\d+))?e([+-]\d+)$/.exec(s);
  if (!m) return s;
  const digits = m[2] + (m[3] ?? "");
  const point = m[2].length + Number(m[4]);
  if (point <= 0) return `${m[1]}0.${"0".repeat(-point)}${digits}`;
  if (point >= digits.length) return `${m[1]}${digits}${"0".repeat(point - digits.length)}`;
  return `${m[1]}${digits.slice(0, point)}.${digits.slice(point)}`;
}

/**
 * Analytes where a typed "1.500" is ambiguous dot-thousands vs decimal
 * (counts / integer-reported markers). Canonical home is here (loop21)
 * so EVERY machine-written grid string can be made grid-safe at the
 * formatting surface; lib/labParse re-exports isAmbiguousDotThousands.
 */
const AMBIGUOUS_DOT_THOUSANDS = new Set([
  "plt", "wbc", "csf-wbc", "csf-rbc", "u-pus", "u-rbc",
  "alt", "ast", "alp", "ggt", "cpk", "ckmb", "amylase", "lipase",
  "fluid-ada", "ferritin", "bnp", "ntprobnp", "ige", "il6", "bdg",
  "esr", "fibrinogen", "ammonia", "chol", "tg", "ldl", "hdl", "vldl",
]);
export function isAmbiguousDotThousands(analyteId: string): boolean {
  return AMBIGUOUS_DOT_THOUSANDS.has(analyteId);
}

/**
 * Grid-safe machine formatting (loop21 M2): plain-decimal AND parseable
 * by parseLabInput under the analyte's grid options. The parser refuses
 * typed "12.000" (all analytes) and "12.345" (ambiguous-set analytes)
 * as dot-thousands ambiguity — a locale rule for TYPED digits that must
 * never strand a machine-written value (scan prefill WBC 12.345,
 * cholesterol toggle 212.684 stuck invalid). Padding one trailing zero
 * (12.345 -> "12.3450") is exact and unambiguous. Non-finite refuses
 * (null) — callers must refuse/named-drop, never write "Infinity".
 */
export function formatGridDecimal(v: number, analyteId?: string): string | null {
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  const s = formatPlainDecimal(v);
  // loop22 m1: match the parser's leading-zero-proof ambiguity shape
  // (machine strings carry no leading zeros today; keep the two
  // definitions identical so they can never drift apart).
  if (/^[+-]?0*[1-9]\d*\.000$/.test(s)) return `${s}0`;
  if (analyteId && isAmbiguousDotThousands(analyteId) && /^[+-]?0*[1-9]\d*\.\d{3}$/.test(s))
    return `${s}0`;
  return s;
}

/** Censored grid reading, or null when the value must be refused. */
export function formatGridReading(
  v: number,
  analyteId: string | undefined,
  censor: string | null | undefined,
): string | null {
  const s = formatGridDecimal(v, analyteId);
  return s === null ? null : `${censor ?? ""}${s}`;
}

/**
 * Note rounding that can never overflow to "Infinity" (loop21 m1):
 * Math.round(4.008e307 * 1000) is Infinity though the value is finite.
 * Falls back to the exact finite value, plain-decimal.
 */
export function formatNoteDecimal(v: number, decimals = 3): string {
  if (!Number.isFinite(v)) return "a non-finite value";
  // loop27: same decimals clamp as roundBoundOutward (junk → 0).
  const dec = Number.isFinite(decimals)
    ? Math.min(15, Math.max(0, Math.floor(decimals))) : 0;
  const scale = 10 ** dec;
  const rounded = Math.round(v * scale) / scale;
  return formatPlainDecimal(Number.isFinite(rounded) ? rounded : v);
}

// ─── Scanned-report unit handling (F-01) ─────────────────────────────────────
// A scanned number is NEVER assumed to be in the primary unit. The scan
// function returns the unit PRINTED on the report; this converter either
// converts explicitly through a known factor, or refuses (null) so the
// clinician enters/checks it manually. Unknown or missing units on
// analytes where SI/conventional confusion is plausible are "uncertain".

/** Normalise a printed unit for comparison: case, µ/u, spaces, superscripts. */
export function normalizeUnit(u: string | null | undefined): string {
  if (typeof u !== "string" || !u) return "";
  return u
    .trim()
    .toLowerCase()
    .replace(/[µμ]/g, "u")
    .replace(/×/g, "x")
    .replace(/\s+/g, "")
    .replace(/³/g, "3")
    .replace(/²/g, "2")
    .replace(/⁹/g, "9")
    .replace(/⁻/g, "-")
    .replace(/·/g, ".");
}

/**
 * Printed-unit aliases that are numerically IDENTICAL to the primary unit.
 * NOT analyte-blind (reaudit H1/M8): "meq/l" is identical to "mmol/l" ONLY
 * for monovalent ions — ionised calcium is divalent (1 mmol/L = 2 mEq/L,
 * Nelson Table 770.5) and converts through EXTRA_CONVERSIONS instead.
 * Likewise mIU/mL is 1000x mIU/L, never an alias (see EXTRA_CONVERSIONS.tsh).
 */
const MONOVALENT_MMOL = new Set(["na", "k", "cl", "hco3", "be", "lactate", "bhb"]);
const SAME_VALUE_ALIASES: Record<string, string[]> = {
  "ug/dl": ["mcg/dl"], // iron/TIBC/cortisol primary µg/dL (m1)
  "mmhg": ["torr"], // 1 torr = 1 mmHg for clinical pressures (m1)
  "u/ml": ["ku/l", "iu/ml"], // CA-125/19-9: 1 kU/L = 1 U/mL = 1 IU/mL (m1)
  "mg/l": ["ug/ml", "mcg/ml"], // vancomycin/aminoglycosides: 1 mg/L = 1 µg/mL
  "ng/ml": ["ug/l", "mcg/l"], // digoxin/tacrolimus: 1 ng/mL = 1 µg/L
  "pg/ml": ["ng/l"], // BNP/NT-proBNP/PTH: 1 pg/mL = 1 ng/L
  "x109/l": ["x103/ul", "x10^3/ul", "10^9/l", "x10^9/l", "10^3/ul", "k/ul", "thou/ul", "109/l", "103/ul"],
  "g/dl": ["gm/dl", "g%"],
  // mg% is the historical spelling of mg/dL (mg per 100 mL) — exact (m4).
  "mg/dl": ["mg%"],
  "u/l": ["iu/l"],
  "miu/l": ["uiu/ml"], // µIU/mL = mIU/L exactly; mIU/mL is NOT (1000x)
  "sec": ["s", "secs", "seconds"],
  "%": ["percent"],
  "index": ["ratio", "s/co", "coi"],
  "/ul": ["cells/ul", "/cmm", "cells/cmm", "/mm3", "cells/mm3"],
  "/hpf": ["/hpf"],
  "mosm/kg": ["mosmol/kg", "mosm/l", "mosmol/l"],
  "mg/day": ["mg/24h", "mg/24hr"],
  "mm/hr": ["mm/h", "mm/1hr", "mm/1sthr"],
  "mg/l feu": ["mg/lfeu"],
};

/** Extra exact conversions not offered as manual-entry toggles. */
const EXTRA_CONVERSIONS: Record<string, { unit: string; factor: number }[]> = {
  // gas pressures: primary mmHg, printed kPa (1 kPa = 7.50062 mmHg)
  pco2: [{ unit: "kPa", factor: 0.133322 }],
  po2: [{ unit: "kPa", factor: 0.133322 }],
  // troponin: primary ng/mL, hs assays print ng/L (= pg/mL)
  "trop-i": [{ unit: "ng/L", factor: 1000 }],
  "trop-t": [{ unit: "ng/L", factor: 1000 }],
  // CRP: primary mg/L, some labs mg/dL
  crp: [{ unit: "mg/dL", factor: 0.1 }],
  // fibrinogen: primary mg/dL, SI g/L
  fibrinogen: [{ unit: "g/L", factor: 0.01 }],
  // platelets/WBC printed as absolute /µL: 150,000/µL = 150 ×10⁹/L
  plt: [{ unit: "/µL", factor: 1000 }],
  wbc: [{ unit: "/µL", factor: 1000 }],
  // ammonia: primary µmol/L, some labs µg/dL (MW 17.03: µg/dL × 0.5872 = µmol/L)
  ammonia: [{ unit: "µg/dL", factor: 1 / 0.5872 }],
  // Ionised calcium (H1): primary mmol/L; divalent — 1 mmol/L = 2 mEq/L
  // = 4.008 mg/dL (HL Table 29.1: 1.10–1.35 mmol/L = 4.4–5.4 mg/dL).
  ica: [
    { unit: "mEq/L", factor: 2 },
    { unit: "mg/dL", factor: 4.008 },
  ],
  // Total calcium / magnesium in mEq/L: Ca 1 mEq/L = 2.004 mg/dL;
  // Mg 1 mEq/L = 1.215 mg/dL (equivalent weights 20.04 / 12.15).
  ca: [{ unit: "mEq/L", factor: 0.499 }],
  mg: [{ unit: "mEq/L", factor: 0.823 }],
  // TSH (M8): primary mIU/L; mIU/mL is 1000x, µIU/L is 1/1000.
  tsh: [
    { unit: "mIU/mL", factor: 0.001 },
    { unit: "µIU/L", factor: 1000 },
  ],
  // D-dimer printed without an FEU qualifier (L1): assumed FEU and the
  // conversion note says so — DDU-labelled results still refuse (no match).
  ddimer: [
    { unit: "mg/L", factor: 1 },
    { unit: "µg/mL", factor: 1 },
    { unit: "ng/mL", factor: 1000 },
  ],
  // Troponin hs assays also print pg/mL (= ng/L).
  // (trop-i/trop-t ng/L entries above; pg/mL added below via same factor)
  // Lactate: primary mmol/L × 9.01 = mg/dL (MW 90.08).
  lactate: [{ unit: "mg/dL", factor: 9.01 }],
  // Haemoglobin SI: g/dL × 0.6206 = mmol/L (monomer); Hct L/L = % / 100.
  hb: [{ unit: "mmol/L", factor: 0.6206 }],
  hct: [{ unit: "L/L", factor: 0.01 }],
  // Free T4: ng/dL × 12.87 = pmol/L; Free T3: pg/mL × 1.536 = pmol/L.
  ft4: [{ unit: "pmol/L", factor: 12.87 }],
  ft3: [{ unit: "pmol/L", factor: 1.536 }],
  // Folate: ng/mL × 2.266 = nmol/L. Salicylate mg/dL × 10 = mg/L.
  folate: [{ unit: "nmol/L", factor: 2.266 }],
  salicylate: [{ unit: "mg/L", factor: 10 }],
  // Phenytoin mg/L × 3.964 = µmol/L (MW 252.3); valproate × 6.934 (MW 144.2).
  phenytoin: [{ unit: "µmol/L", factor: 3.964 }],
  valproate: [{ unit: "µmol/L", factor: 6.934 }],
  // W1/m1 remaining alternate-unit analytes (exact factors):
  // BHB MW 104.1: mmol/L x 10.41 = mg/dL. Digoxin MW 780.9:
  // ng/mL x 1.281 = nmol/L. Intact PTH (1-84, MW ~9425):
  // pg/mL x 0.106 = pmol/L. C3/C4 mg/dL x 0.01 = g/L.
  // 24-h protein mg/day x 0.001 = g/day. Cortisol MW 362.5:
  // ug/dL x 27.59 = nmol/L. CSF protein mg/dL x 0.01 = g/L.
  bhb: [{ unit: "mg/dL", factor: 10.41 }],
  digoxin: [{ unit: "nmol/L", factor: 1.281 }],
  pth: [{ unit: "pmol/L", factor: 0.106 }, { unit: "ng/mL", factor: 0.001 }],
  c3: [{ unit: "g/L", factor: 0.01 }],
  c4: [{ unit: "g/L", factor: 0.01 }],
  "u-protein-24h": [
    { unit: "g/day", factor: 0.001 },
    { unit: "g/24h", factor: 0.001 },
    { unit: "g/24hr", factor: 0.001 },
  ],
  cortisol: [{ unit: "nmol/L", factor: 27.59 }],
  "csf-protein": [{ unit: "g/L", factor: 0.01 }],
  // Enzymes (reaudit W6): SI µkat/L — 1 µkat/L = 60 U/L exactly
  // (1 kat = 60×10⁶ U by definition of the katal vs the unit/minute).
  alt: [{ unit: "µkat/L", factor: 1 / 60 }],
  ast: [{ unit: "µkat/L", factor: 1 / 60 }],
  alp: [{ unit: "µkat/L", factor: 1 / 60 }],
  ggt: [{ unit: "µkat/L", factor: 1 / 60 }],
  cpk: [{ unit: "µkat/L", factor: 1 / 60 }],
  // CK-MB is deliberately ABSENT (reaudit W1): its primary unit is ng/mL
  // (mass assay); µkat/L / U/L are activity assays with NO exact factor
  // to mass. It is unit-risk-only below so activity presentations refuse.
  amylase: [{ unit: "µkat/L", factor: 1 / 60 }],
  lipase: [{ unit: "µkat/L", factor: 1 / 60 }],
  "fluid-ada": [{ unit: "µkat/L", factor: 1 / 60 }],
  // Tumour markers printed per litre: 1 U/mL = 1000 U/L exactly.
  ca125: [{ unit: "U/L", factor: 1000 }],
  ca199: [{ unit: "U/L", factor: 1000 }],
  // loop6 M7 exact alternates (denominator-exact, no assay factor):
  // fraction 0–1 vs %; cystatin C mg/dL (10x mg/L); pg/mL vs ng/mL
  // class (1000x). Missing unit on these refuses via hasUnitRisk.
  spo2: [{ unit: "fraction", factor: 0.01 }],
  scvo2: [{ unit: "fraction", factor: 0.01 }],
  tsat: [{ unit: "fraction", factor: 0.01 }],
  "cystatin-c": [{ unit: "mg/dL", factor: 0.1 }],
  pct: [{ unit: "pg/mL", factor: 1000 }],
  bnp: [{ unit: "ng/mL", factor: 0.001 }],
  ntprobnp: [{ unit: "ng/mL", factor: 0.001 }],
  ferritin: [{ unit: "ng/L", factor: 1000 }],
  tacrolimus: [{ unit: "pg/mL", factor: 1000 }],
  cea: [{ unit: "pg/mL", factor: 1000 }],
  psa: [{ unit: "pg/mL", factor: 1000 }],
  il6: [{ unit: "ng/mL", factor: 0.001 }],
  // loop7 M6: BDG primary pg/mL; ng/mL is 1000x (0.08 ng/mL = 80 pg/mL,
  // the Fungitell positive category) — exact conversion + unit-risk
  // below, so a missing unit refuses instead of amber-prefilling Normal.
  bdg: [{ unit: "ng/mL", factor: 0.001 }],
};

/**
 * Analytes with a real alternate presentation that has NO exact
 * conversion to the primary unit (reaudit W6) — a missing printed unit
 * must refuse the prefill exactly like a convertible alternate:
 * differential % vs absolute count (needs the WBC to convert),
 * reticulocyte % vs absolute count, urine cells /HPF vs /µL (depends
 * on the volume under the coverslip), AFP ng/mL vs IU/mL
 * (assay-dependent factor, not exact).
 */
const UNIT_RISK_ONLY = new Set([
  "neut", "lymph", "retic", "u-pus", "u-rbc", "afp",
  "ckmb", // mass ng/mL vs activity U/L/µkat/L — no exact factor (W1)
  // loop6 M7: a missing printed unit must not prefill where a fraction
  // (0.98) vs percent, a 10x mg/dL, or a pg/mL vs ng/mL (1000x)
  // presentation is plausible — amber assumed-unit prefill is not
  // barrier enough for a 1000x slip.
  "spo2", "scvo2", "tsat", // fraction 0–1 vs %
  "cystatin-c", // mg/L primary, mg/dL is 10x
  "pct", "bnp", "ntprobnp", "ferritin", "tacrolimus", "cea", "psa",
  "il6", "pth", // pg/mL vs ng/mL class
  "bdg", // pg/mL primary vs ng/mL 1000x (loop7 M6)
]);
// Troponin pg/mL (= ng/L) alongside the ng/L entries above.
EXTRA_CONVERSIONS["trop-i"].push({ unit: "pg/mL", factor: 1000 });
EXTRA_CONVERSIONS["trop-t"].push({ unit: "pg/mL", factor: 1000 });
// D-dimer explicit-FEU forms (declared in the base table above).
EXTRA_CONVERSIONS.wbc.push({ unit: "/cmm", factor: 1000 });
EXTRA_CONVERSIONS.plt.push({ unit: "/cmm", factor: 1000 });
EXTRA_CONVERSIONS.ddimer.push(
  { unit: "µg/mL FEU", factor: 1 },
  { unit: "ng/mL FEU", factor: 1000 },
);

export type ScanUnitStatus = "primary" | "converted" | "uncertain" | "unknown-unit";

export interface ScanUnitResult {
  /** value in the analyte's PRIMARY unit, or null when it must not be used */
  primaryValue: number | null;
  status: ScanUnitStatus;
  note: string;
}


/**
 * BUN vs urea identity from the PRINTED analyte name (reaudit C2).
 * "bun" = B.U.N. / Urea Nitrogen / Blood Urea Nitrogen / Serum Urea
 * Nitrogen; "urea" = a plain urea label with no nitrogen/BUN qualifier;
 * "ambiguous" = both words present (e.g. "Urea (BUN)") — never forced;
 * "missing" = no printed name read — never assumed to be urea.
 */
export type UreaIdentity = "bun" | "urea" | "ambiguous" | "missing";
export function classifyUreaPrintedName(name: string | null | undefined): UreaIdentity {
  if (typeof name !== "string" || !name.trim()) return "missing";
  const t = name.toLowerCase().replace(/[^a-z]+/g, " ").trim();
  const compact = t.replace(/\s+/g, "");
  // A ratio (BUN/Creatinine, Urea-N/Cr…) is a different quantity — its
  // value must never be mapped onto the urea analyte (reaudit C2).
  if (/\bratio\b/.test(t) || /\b(bun|urea|urea n|urea nitrogen) (creatinine|cr)\b/.test(t))
    return "ambiguous";
  const hasBun = compact === "bun" || /(^| )b u n( |$)/.test(t) || /(^| )bun( |$)/.test(t);
  // "Urea-N" / "Urea N" / "Nitrogen, Urea" are BUN synonyms (C2).
  const hasUreaNitrogen =
    /(^| )(blood |serum )?urea nitrogen( |$)/.test(t) ||
    /(^| )urea n( |$)/.test(t) ||
    /(^| )nitrogen urea( |$)/.test(t);
  // Plain urea = the word urea NOT followed by nitrogen/n and not
  // preceded by nitrogen ("Blood Urea Nitrogen" is BUN, not plain).
  const hasPlainUrea = /(^| )(serum |blood |plasma )?urea(?! (nitrogen|n)( |$))( |$)/.test(t) &&
    !/(^| )nitrogen urea( |$)/.test(t);
  if ((hasBun || hasUreaNitrogen) && hasPlainUrea) return "ambiguous";
  if (hasBun || hasUreaNitrogen) return "bun";
  if (hasPlainUrea) return "urea";
  return "ambiguous";
}

/**
 * Resolve the effective printed unit for the urea analyte from the
 * printed NAME + printed UNIT together (reaudit C2). Identity forcing
 * must never invent or overwrite a unit:
 *  - BUN name + printed mg/dL → "mg/dL (as BUN)" (the one safe force)
 *  - BUN name + missing/other unit → unit kept as printed (null stays
 *    null) and uncertain — a missed mmol/L or a g/L value must not be
 *    relabelled mg/dL
 *  - plain-Urea name + a BUN-labelled unit → contradiction: unit
 *    nulled + uncertain, never silently trusted as BUN
 *  - ambiguous/missing name + mg/dL-ish unit → nulled + uncertain
 *  - mmol/L is SI urea either way — identity is moot, unit kept
 */
export function resolveUreaPrintedUnit(
  printedName: string | null | undefined,
  printedUnit: string | null | undefined,
): { unit: string | null; uncertain: boolean; reason?: string } {
  const unit =
    typeof printedUnit === "string" && printedUnit.trim() ? printedUnit.trim() : null;
  if (unit && /mmol/i.test(unit)) return { unit, uncertain: false };
  const identity = classifyUreaPrintedName(printedName);
  const bunLabelled = !!unit && /bun/i.test(unit);
  if (identity === "bun") {
    if (bunLabelled) return { unit: "mg/dL (as BUN)", uncertain: false };
    if (unit && normalizeUnit(unit) === "mg/dl")
      return { unit: "mg/dL (as BUN)", uncertain: false };
    return {
      unit,
      uncertain: true,
      reason: `printed name is a BUN form but the printed unit ${unit ? `"${unit}"` : "was not read"} is not mg/dL — unit NOT invented; check the report and enter manually`,
    };
  }
  if (identity === "urea") {
    if (bunLabelled)
      return {
        unit: null,
        uncertain: true,
        reason: `printed name is plain Urea but the unit says BUN — name/unit contradiction, value NOT prefilled; check the report heading (urea = BUN × 2.14)`,
      };
    return { unit, uncertain: false };
  }
  // ambiguous / missing identity
  if (bunLabelled && identity === "missing")
    return { unit: "mg/dL (as BUN)", uncertain: false };
  return {
    unit: null,
    uncertain: true,
    reason: `printed name ${printedName ? `"${printedName}"` : "was not read"} — BUN vs urea identity cannot be confirmed, value NOT prefilled; check the report heading and enter it manually (urea = BUN × 2.14)`,
  };
}

/**
 * Conflict-chip pick (reaudit C1): conflict readings are stored as
 * PRIMARY-unit strings. When the clinician has toggled the field to an
 * alternate unit, the picked reading must be CONVERTED into the
 * displayed unit — writing the primary number verbatim into an
 * alt-unit field is a silent unit error (creatinine "1.8" mg/dL
 * becoming 1.8 µmol/L). Censor inequality is preserved.
 */
export function conflictPickValue(
  primaryReading: string,
  analyteId: string,
  altIndex: number,
): string {
  if (typeof primaryReading !== "string") return "";
  const m = /^(<=|>=|<|>|≤|≥)?\s*(-?\d+(?:\.\d+)?)$/.exec(primaryReading.trim());
  if (!m) return primaryReading; // qualitative reading — verbatim
  const censor = m[1] ?? "";
  const primary = Number(m[2]);
  // loop20 m1: a non-finite primary (400-digit reading) or an alt-unit
  // overflow must never write "Infinity" into the grid — keep the
  // reading verbatim so grid validation blocks on it visibly.
  if (!Number.isFinite(primary)) return primaryReading;
  // loop22 M1: parser-level underflow in this surface's own Number()
  // — a >=324-decimal-place reading is mathematically nonzero but
  // parses to 0, and formatting it wrote a confirmable false "<0"/
  // "0". Keep it verbatim; parseLabInput now refuses it in the grid.
  if (primary === 0 && /[1-9]/.test(m[2])) return primaryReading;
  const alts = own(ANALYTE_ALT_UNITS, analyteId);
  if (!alts || altIndex < 0 || !alts[altIndex])
    return formatGridReading(primary, analyteId, censor) ?? primaryReading;
  const shown = toAltUnit(primary, alts[altIndex]);
  // loop21 M1/M2: conversion overflow AND underflow (shown===0 for a
  // nonzero primary) keep the reading verbatim — never "Infinity",
  // never a false exact/censored "0" in the alt unit.
  if (!Number.isFinite(shown) || (shown === 0 && primary !== 0)) return primaryReading;
  const dec = alts[altIndex].decimals;
  // Censored bounds round OUTWARD (W1) — never weaken the guarantee.
  const rounded = roundBoundOutward(shown, dec, censor);
  // Rounding itself can overflow (1e308 at dec>=1 -> Infinity, M2).
  if (!Number.isFinite(rounded)) return primaryReading;
  // A nonzero reading must never collapse to a false exact "0" at the
  // alt unit's display precision (loop20 m1) — show it unrounded.
  // Grid-safe form (M2): ambiguous x.xxx pads to x.xxx0.
  if (rounded === 0 && shown !== 0)
    return formatGridReading(shown, analyteId, censor) ?? primaryReading;
  return formatGridReading(rounded, analyteId, censor) ?? primaryReading;
}

/**
 * Convert one scanned value using the unit printed on the report.
 * - printed unit == primary (or identical-value alias) → as-is
 * - printed unit is a known alternate → explicit conversion
 * - printed unit missing → value returned but "uncertain" (confirm grid
 *   must show it amber with the assumed unit; never silent)
 * - printed unit present but unknown/different → null + "unknown-unit"
 *   (the number is NOT prefilled; clinician enters it in a known unit)
 */
export function convertScannedValue(
  analyteId: string,
  primaryUnit: string,
  value: number,
  printedUnit: string | null | undefined,
): ScanUnitResult {
  if (typeof value !== "number" || !Number.isFinite(value))
    return { primaryValue: null, status: "unknown-unit", note: "value was not a finite number — NOT prefilled; enter it manually" };
  // loop27: a junk (non-string) primary unit must not read as a
  // unitless analyte and prefill as "primary"; a junk analyte id
  // likewise refuses. A legit unitless analyte passes "" explicitly.
  if (typeof primaryUnit !== "string" || typeof analyteId !== "string" || !analyteId)
    return { primaryValue: null, status: "unknown-unit", note: "analyte/unit identity was not readable — NOT prefilled; enter it manually" };
  const printed = normalizeUnit(printedUnit);
  const primary = normalizeUnit(primaryUnit);
  if (!printed) {
    // No unit printed/read. For unitless analytes (pH, INR…) that is fine.
    if (!primary) return { primaryValue: value, status: "primary", note: "unitless analyte" };
    // H3: where SI/conventional confusion is plausible the number is NOT
    // prefilled at all — a plausible-looking SI value (glucose 5.5,
    // Ca 2.4, pCO2 5.3 kPa, troponin 50 ng/L) must never sit in the grid
    // one inattentive confirm away from a critical misflag. The clinician
    // reads the printed unit and types the value in a known unit.
    if (hasUnitRisk(analyteId)) {
      const known = [primaryUnit, ...scanAltUnits(analyteId)].join(" / ");
      return {
        primaryValue: null,
        status: "uncertain",
        note: `printed unit not read — value ${formatPlainDecimal(value)} NOT prefilled because this analyte is reported in more than one unit (${known}); check the printed unit and enter it manually`,
      };
    }
    return {
      primaryValue: value,
      status: "uncertain",
      note: `printed unit not read — value assumed to be in ${primaryUnit}; CHECK against the report`,
    };
  }
  // HbA1c IFCC mmol/mol is an affine scale, not a factor:
  // IFCC = (NGSP % − 2.15) × 10.929 (ADA/IFCC master equation).
  if (analyteId === "hba1c" && printed === "mmol/mol") {
    const pct = value / 10.929 + 2.15;
    if (!Number.isFinite(pct) || (pct === 0 && value !== 0))
      return { primaryValue: null, status: "unknown-unit", note: `converted ${formatPlainDecimal(value)} mmol/mol (IFCC) is outside the representable range — NOT prefilled; enter it manually` };
    return {
      primaryValue: pct,
      status: "converted",
      note: `converted ${formatPlainDecimal(value)} mmol/mol (IFCC) → ${formatNoteDecimal(pct, 1)} % (NGSP)`,
    };
  }
  // Unitless ratio analytes printed as "ratio"/"index" (m4): INR and
  // A/G ratio only — pH printed "ratio" must still refuse.
  if (
    (analyteId === "inr" || analyteId === "ag-ratio") &&
    (printed === "ratio" || printed === "index")
  ) {
    return { primaryValue: value, status: "primary", note: `printed unit ${printedUnit} matches (unitless ratio)` };
  }
  const aliasHit =
    (own(SAME_VALUE_ALIASES, primary) ?? []).includes(printed) ||
    (primary === "mmol/l" && printed === "meq/l" && MONOVALENT_MMOL.has(analyteId));
  if (printed === primary || aliasHit) {
    return { primaryValue: value, status: "primary", note: `printed unit ${printedUnit} matches` };
  }
  const alts = [...(own(ANALYTE_ALT_UNITS, analyteId) ?? []), ...(own(EXTRA_CONVERSIONS, analyteId) ?? [])];
  for (const alt of alts) {
    // alt.unit may carry a qualifier, e.g. "mg/dL (as BUN)" — match both forms
    const altNorm = normalizeUnit(alt.unit);
    const altBare = normalizeUnit(alt.unit.replace(/\s*\(.*\)\s*/, ""));
    // loop28: the BUN qualifier forms ("bun<alt>"/"<alt> (BUN)") belong
    // to urea alone — bilirubin printed "bunµmol/L" must refuse, not
    // convert (reaudit-loop27 §4.2).
    const bunForm = analyteId === "urea" &&
      (printed === `bun${altBare}` || printed === `${altBare}(bun)`);
    if (printed === altNorm || printed === altBare || bunForm) {
      const feuAssumed =
        analyteId === "ddimer" && !/feu/i.test(String(printedUnit))
          ? " — ASSUMED FEU calibration; confirm your lab does not report DDU"
          : "";
      const primaryValue = value / alt.factor;
      // loop20 m1: overflow to Infinity / underflow to a false 0 must
      // refuse, never prefill (glucose 1e308 mmol/L → Infinity mg/dL).
      if (!Number.isFinite(primaryValue) || (primaryValue === 0 && value !== 0))
        return {
          primaryValue: null,
          status: "unknown-unit",
          note: `converted ${formatPlainDecimal(value)} ${printedUnit} is outside the representable range — NOT prefilled; check the decimal point/unit and enter it manually`,
        };
      return {
        primaryValue,
        status: "converted",
        note: `converted ${formatPlainDecimal(value)} ${printedUnit} → ${formatNoteDecimal(primaryValue)} ${primaryUnit}${feuAssumed}`,
      };
    }
  }
  return {
    primaryValue: null,
    status: "unknown-unit",
    note: `printed unit "${printedUnit}" is not a known unit for this analyte (expected ${primaryUnit || "unitless"}) — value NOT prefilled; enter it manually in ${primaryUnit || "the shown unit"}`,
  };
}

/** True when SI/conventional confusion is plausible for this analyte. */
export function hasUnitRisk(analyteId: string): boolean {
  return !!(
    own(ANALYTE_ALT_UNITS, analyteId)?.length ||
    own(EXTRA_CONVERSIONS, analyteId)?.length ||
    UNIT_RISK_ONLY.has(analyteId) ||
    analyteId === "hba1c" // % vs IFCC mmol/mol
  );
}

/**
 * Every alternate printed unit the scan model should be told about for an
 * analyte (M11a): manual-entry toggles PLUS scan-only conversions — the
 * model must not be biased toward reporting the expected unit.
 */
export function scanAltUnits(analyteId: string): string[] {
  const units = [
    ...(own(ANALYTE_ALT_UNITS, analyteId) ?? []).map((u) => u.unit),
    ...(own(EXTRA_CONVERSIONS, analyteId) ?? []).map((u) => u.unit),
  ];
  if (analyteId === "hba1c") units.push("mmol/mol");
  if (analyteId === "urea") units.push("mg/dL (as BUN)");
  // Non-convertible alternate presentations (W6): tell the model they
  // exist so it reports the printed unit faithfully; the client then
  // refuses rather than misreading the number.
  if (analyteId === "neut" || analyteId === "lymph" || analyteId === "retic")
    units.push("×10⁹/L (absolute count — NOT %)");
  if (analyteId === "u-pus" || analyteId === "u-rbc") units.push("/µL (NOT /HPF)");
  if (analyteId === "afp") units.push("IU/mL");
  // CK-MB activity presentations (W1): tell the model they exist so it
  // reports them faithfully; the client then refuses, never converts.
  if (analyteId === "ckmb") units.push("U/L (activity assay — NOT ng/mL)", "µkat/L (activity assay — NOT ng/mL)");
  return [...new Set(units)];
}
