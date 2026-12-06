/**
 * Lab Scan — reference-range data for every panel in the Lab Scan tool.
 *
 * ACCURACY POLICY (set by the app owner, a PICU nurse who audits this file):
 *  - Ranges come from Harriet Lane 24e first, then Nelson Textbook of
 *    Pediatrics, then other authentic references (Tietz, NHLBI, ADA,
 *    ASHP, assay manufacturers) — each panel carries its citation string.
 *  - Where a standard range could not be stated with confidence, the
 *    analyte's `ranges` are null (or the age band is omitted) and the UI
 *    shows "Reference verification pending" instead of a flag. No invented
 *    numbers, ever.
 *  - Critical limits are only set where they are clinically established.
 *
 * Age bands: neonate 0–28 d · infant 1–12 mo · child 1–12 y ·
 * adolescent 12–18 y · adult >18 y.
 */

export type AgeBand = "neonate" | "infant" | "child" | "adolescent" | "adult";

export const AGE_BANDS: { id: AgeBand; label: string; sub: string }[] = [
  { id: "neonate", label: "Neonate", sub: "0–28 days" },
  { id: "infant", label: "Infant", sub: "1–12 months" },
  { id: "child", label: "Child", sub: "1–12 years" },
  { id: "adolescent", label: "Adolescent", sub: "12–18 years" },
  { id: "adult", label: "Adult", sub: ">18 years" },
];

export interface RangeSet {
  low: number;
  high: number;
  critLow?: number;
  critHigh?: number;
}

/** range = flag both sides · ceiling = only high flags (e.g. CRP, troughs)
 *  floor = only low flags (e.g. folate, HDL) */
export type FlagMode = "range" | "ceiling" | "floor";

export interface Analyte {
  id: string;
  name: string;
  unit: string;
  kind: "numeric" | "qualitative" | "note";
  /** selectable results for qualitative analytes */
  options?: string[];
  flagMode?: FlagMode;
  /** shown in the grid but not required (e.g. Na/Cl printed on a gas slip) */
  optional?: boolean;
  /** null (or a missing band) = reference verification pending for that band */
  ranges: Partial<Record<AgeBand, RangeSet>> | null;
  /** clinical caveat shown under the analyte in results */
  note?: string;
}

export interface LabPanel {
  id: string;
  title: string;
  section: "Baseline" | "ICU" | "Overall";
  subtitle: string;
  reference: string;
  analytes: Analyte[];
}

// ─── compact range builders ──────────────────────────────────────────────────
const R = (low: number, high: number, critLow?: number, critHigh?: number): RangeSet => ({
  low,
  high,
  critLow,
  critHigh,
});
/** same range in every band */
const ALL = (r: RangeSet): Record<AgeBand, RangeSet> => ({
  neonate: r,
  infant: r,
  child: r,
  adolescent: r,
  adult: r,
});
/** per-band ranges, in AGE_BANDS order */
const BY = (
  neonate: RangeSet,
  infant: RangeSet,
  child: RangeSet,
  adolescent: RangeSet,
  adult: RangeSet,
): Record<AgeBand, RangeSet> => ({ neonate, infant, child, adolescent, adult });

const HL = "Harriet Lane 24e · Nelson Textbook of Pediatrics";

export function getRange(a: Analyte, band: AgeBand): RangeSet | null {
  if (!a.ranges) return null;
  return a.ranges[band] ?? null;
}

// ═══ A. BASELINE CORE PANELS ═════════════════════════════════════════════════

const gasAnalytes = (
  ph: RangeSet,
  pco2: RangeSet,
  po2: RangeSet | null,
  hco3: RangeSet,
  be: RangeSet,
): Analyte[] => [
  { id: "ph", name: "pH", unit: "", kind: "numeric", ranges: ALL(ph) },
  { id: "pco2", name: "pCO₂", unit: "mmHg", kind: "numeric", ranges: ALL(pco2) },
  {
    id: "po2",
    name: "pO₂",
    unit: "mmHg",
    kind: "numeric",
    ranges: po2 ? ALL(po2) : null,
    note: po2 ? undefined : "Capillary pO₂ does not reliably reflect PaO₂ — not flagged.",
  },
  { id: "hco3", name: "HCO₃⁻", unit: "mmol/L", kind: "numeric", ranges: ALL(hco3) },
  { id: "be", name: "Base Excess", unit: "mmol/L", kind: "numeric", ranges: ALL(be) },
  { id: "lactate", name: "Lactate", unit: "mmol/L", kind: "numeric", flagMode: "ceiling", ranges: ALL(R(0, 2.0, undefined, 4.0)) },
  { id: "na", name: "Sodium (Na⁺)", unit: "mmol/L", kind: "numeric", optional: true, ranges: ALL(R(135, 145, 120, 160)) },
  { id: "cl", name: "Chloride (Cl⁻)", unit: "mmol/L", kind: "numeric", optional: true, ranges: ALL(R(98, 106)) },
];

export const LAB_PANELS: LabPanel[] = [
  {
    id: "abg",
    title: "ABG — Arterial Blood Gas",
    section: "Baseline",
    subtitle: "Acid–base engine · Winter's formula · anion gap",
    reference: HL,
    analytes: [
      ...gasAnalytes(R(7.35, 7.45, 7.2, 7.6), R(35, 45, 20, 70), R(80, 100, 40), R(22, 26, 10, 40), R(-2, 2)),
      { id: "spo2", name: "SpO₂", unit: "%", kind: "numeric", ranges: BY(R(90, 100, 85), R(95, 100, 88), R(95, 100, 88), R(95, 100, 88), R(95, 100, 88)), note: "Preterm neonates: unit target is usually 90–95%." },
    ],
  },
  {
    id: "vbg",
    title: "VBG — Venous Blood Gas",
    section: "Baseline",
    subtitle: "Venous acid–base · pH runs ~0.03 below arterial",
    reference: HL,
    analytes: gasAnalytes(R(7.31, 7.41, 7.2, 7.6), R(41, 51, 20, 70), R(25, 40), R(23, 29, 10, 40), R(-2, 2)),
  },
  {
    id: "cap-gas",
    title: "Capillary Blood Gas",
    section: "Baseline",
    subtitle: "Heel-prick gas · pH/pCO₂ track arterial, pO₂ does not",
    reference: HL,
    analytes: gasAnalytes(R(7.35, 7.45, 7.2, 7.6), R(35, 45, 20, 70), null, R(22, 26, 10, 40), R(-2, 2)),
  },
  {
    id: "electrolytes",
    title: "Electrolytes & Glucose",
    section: "Baseline",
    subtitle: "Na · K · Cl · Ca · Mg · Phosphate · Glucose",
    reference: HL,
    analytes: [
      { id: "na", name: "Sodium (Na⁺)", unit: "mmol/L", kind: "numeric", ranges: BY(R(133, 146, 120, 160), R(135, 145, 120, 160), R(135, 145, 120, 160), R(135, 145, 120, 160), R(135, 145, 120, 160)) },
      { id: "k", name: "Potassium (K⁺)", unit: "mmol/L", kind: "numeric", ranges: BY(R(3.5, 6.0, 2.5, 6.5), R(3.5, 5.5, 2.5, 6.5), R(3.5, 5.2, 2.5, 6.5), R(3.5, 5.0, 2.5, 6.5), R(3.5, 5.0, 2.5, 6.5)), note: "Haemolysed samples falsely raise K⁺ — repeat if unexpected." },
      { id: "cl", name: "Chloride (Cl⁻)", unit: "mmol/L", kind: "numeric", ranges: BY(R(96, 110), R(98, 106), R(98, 106), R(98, 106), R(98, 106)) },
      { id: "ca", name: "Calcium — Total (Ca²⁺)", unit: "mg/dL", kind: "numeric", ranges: BY(R(8.0, 11.0, 6.5, 13), R(8.5, 11.0, 6.5, 13), R(8.8, 10.8, 6.5, 13), R(8.4, 10.2, 6.5, 13), R(8.5, 10.5, 6.5, 13)), note: "Correct for albumin, or use ionised calcium." },
      { id: "mg", name: "Magnesium (Mg²⁺)", unit: "mg/dL", kind: "numeric", ranges: BY(R(1.5, 2.5, 1.0, 4.0), R(1.7, 2.4, 1.0, 4.0), R(1.7, 2.4, 1.0, 4.0), R(1.7, 2.4, 1.0, 4.0), R(1.7, 2.4, 1.0, 4.0)) },
      { id: "po4", name: "Phosphate (PO₄³⁻)", unit: "mg/dL", kind: "numeric", ranges: BY(R(4.5, 9.0), R(4.5, 6.5), R(4.0, 6.0), R(3.0, 5.5), R(2.5, 4.5)), note: "Phosphate is physiologically higher in growing children." },
      { id: "glucose", name: "Glucose", unit: "mg/dL", kind: "numeric", ranges: BY(R(45, 110, 40), R(70, 140, 54, 250), R(70, 140, 54, 250), R(70, 140, 54, 250), R(70, 140, 54, 250)), note: "Random value. Fasting normal is 70–99 mg/dL; neonatal hypoglycaemia thresholds are age-in-hours specific." },
    ],
  },
  {
    id: "cbc",
    title: "CBC — Complete Blood Count",
    section: "Baseline",
    subtitle: "Hb · Hct · WBC · Differential · Platelets · MCV",
    reference: HL,
    analytes: [
      { id: "hb", name: "Haemoglobin (Hb)", unit: "g/dL", kind: "numeric", ranges: BY(R(14, 22, 7), R(10.0, 14.0, 7), R(11.5, 15.5, 7), R(12.0, 16.0, 7), R(12.0, 17.0, 7)), note: "Adult sex-specific: male 13.5–17.5, female 12.0–15.5 g/dL. Infant band spans the physiological nadir (~2 months)." },
      { id: "hct", name: "Haematocrit (Hct)", unit: "%", kind: "numeric", ranges: BY(R(42, 65), R(30, 42), R(34, 45), R(36, 48), R(36, 50)), note: "Adult sex-specific: male 41–50, female 36–44%." },
      { id: "wbc", name: "WBC / TLC", unit: "×10⁹/L", kind: "numeric", ranges: BY(R(9.0, 30.0, 2.5), R(6.0, 17.5, 2.5), R(5.0, 15.0, 2.5), R(4.5, 13.0, 2.5), R(4.0, 11.0, 2.5)) },
      { id: "neut", name: "Neutrophils", unit: "%", kind: "numeric", ranges: BY(R(30, 60), R(20, 45), R(35, 65), R(40, 75), R(40, 75)), note: "Lymphocyte predominance is normal in infants and young children." },
      { id: "lymph", name: "Lymphocytes", unit: "%", kind: "numeric", ranges: BY(R(20, 40), R(45, 70), R(25, 55), R(20, 45), R(20, 45)) },
      { id: "plt", name: "Platelets", unit: "×10⁹/L", kind: "numeric", ranges: ALL(R(150, 450, 50, 1000)) },
      { id: "mcv", name: "MCV", unit: "fL", kind: "numeric", ranges: BY(R(95, 115), R(70, 86), R(75, 90), R(78, 95), R(80, 100)) },
    ],
  },
  {
    id: "lft",
    title: "LFT — Liver Function Tests",
    section: "Baseline",
    subtitle: "Bilirubin · ALT · AST · ALP · Albumin",
    reference: HL + " · AAP 2022 hyperbilirubinaemia guideline (neonatal bilirubin)",
    analytes: [
      { id: "bili-t", name: "Bilirubin — Total", unit: "mg/dL", kind: "numeric", ranges: { infant: R(0.2, 1.0), child: R(0.2, 1.2), adolescent: R(0.2, 1.2), adult: R(0.2, 1.2) }, note: "Neonates: no fixed range — bilirubin is plotted against age in hours. AAP 2022 (infants ≥35 weeks): phototherapy and exchange-transfusion thresholds are hour-specific curves set by gestational age, lowered by neurotoxicity risk factors (albumin <3.0 g/dL, isoimmune haemolytic disease, G6PD deficiency or other haemolysis, sepsis, clinical instability in the last 24 h). The Bhutani nomogram zones (>95th percentile = high risk) predict later significant hyperbilirubinaemia. TSB ≥25 mg/dL is an emergency." },
      { id: "bili-d", name: "Bilirubin — Direct", unit: "mg/dL", kind: "numeric", flagMode: "ceiling", ranges: { infant: R(0, 0.3), child: R(0, 0.3), adolescent: R(0, 0.3), adult: R(0, 0.3) }, note: "Direct >1 mg/dL or >20% of total = cholestasis — needs workup. Neonates: see total bilirubin note." },
      { id: "alt", name: "ALT", unit: "U/L", kind: "numeric", flagMode: "ceiling", ranges: BY(R(0, 55), R(0, 45), R(0, 40), R(0, 40), R(0, 40)) },
      { id: "ast", name: "AST", unit: "U/L", kind: "numeric", flagMode: "ceiling", ranges: BY(R(0, 75), R(0, 60), R(0, 50), R(0, 40), R(0, 40)) },
      { id: "alp", name: "ALP", unit: "U/L", kind: "numeric", flagMode: "ceiling", ranges: BY(R(0, 300), R(0, 350), R(0, 400), R(0, 400), R(0, 130)), note: "ALP rises with growth and peaks in puberty — a high ALP in a growing child is often physiological." },
      { id: "albumin", name: "Albumin", unit: "g/dL", kind: "numeric", ranges: BY(R(2.5, 4.0, 2.0), R(3.0, 4.8, 2.0), R(3.5, 5.0, 2.0), R(3.5, 5.0, 2.0), R(3.5, 5.0, 2.0)) },
    ],
  },
  {
    id: "rft",
    title: "RFT — Renal Function Tests",
    section: "Baseline",
    subtitle: "Urea · Creatinine",
    reference: HL,
    analytes: [
      { id: "urea", name: "Urea", unit: "mg/dL", kind: "numeric", flagMode: "ceiling", ranges: BY(R(0, 25), R(0, 30), R(0, 40), R(0, 45), R(0, 45)), note: "Serum urea (not BUN). Urea = BUN × 2.14." },
      { id: "creat", name: "Creatinine", unit: "mg/dL", kind: "numeric", flagMode: "ceiling", ranges: BY(R(0, 1.0), R(0, 0.4), R(0, 0.8), R(0, 1.1), R(0, 1.3)), note: "Creatinine tracks muscle mass and age. Neonatal values reflect the mother's creatinine at birth and fall over days. Adult: male 0.7–1.3, female 0.6–1.1 mg/dL." },
    ],
  },
  {
    id: "coag",
    title: "Coagulation — PT / APTT / INR",
    section: "Baseline",
    subtitle: "Baseline clotting screen",
    reference: HL + " · reagent-dependent — compare with your lab's range",
    analytes: [
      { id: "pt", name: "PT", unit: "sec", kind: "numeric", ranges: BY(R(12, 18), R(11, 13.5), R(11, 13.5), R(11, 13.5), R(11, 13.5)), note: "PT/APTT are physiologically prolonged in newborns and reagent-dependent at all ages." },
      { id: "aptt", name: "APTT", unit: "sec", kind: "numeric", ranges: BY(R(25, 60), R(25, 40), R(25, 40), R(25, 40), R(25, 40)) },
      { id: "inr", name: "INR", unit: "", kind: "numeric", ranges: BY(R(0.9, 1.5), R(0.9, 1.2), R(0.9, 1.2), R(0.9, 1.2), R(0.9, 1.2)) },
    ],
  },
  {
    id: "inflammatory",
    title: "Inflammatory Markers",
    section: "Baseline",
    subtitle: "CRP · Procalcitonin",
    reference: HL + " · Chiesa et al. (neonatal procalcitonin nomogram)",
    analytes: [
      { id: "crp", name: "CRP", unit: "mg/L", kind: "numeric", flagMode: "ceiling", ranges: ALL(R(0, 10)), note: "Assay/lab cutoffs vary (<5 or <10 mg/L). CRP rises 6–8 h after an inflammatory stimulus." },
      { id: "pct", name: "Procalcitonin", unit: "ng/mL", kind: "numeric", flagMode: "ceiling", ranges: { infant: R(0, 0.5, undefined, 2.0), child: R(0, 0.5, undefined, 2.0), adolescent: R(0, 0.5, undefined, 2.0), adult: R(0, 0.5, undefined, 2.0) }, note: "≥0.5 ng/mL supports bacterial infection; ≥2 = high risk of severe sepsis. Neonates: PCT rises physiologically after birth — upper limits on the Chiesa nomogram are ≈0.7 ng/mL at birth, peaking at ≈21 ng/mL at 21–24 h, ≈2 ng/mL by 48 h and <0.5 by 72 h (preterms peak later and higher); from 72 h of life the 0.5 ng/mL cutoff applies. A fixed neonatal range is therefore not flagged — plot against age in hours." },
    ],
  },

  // ═══ B. ICU-SPECIFIC PANELS ════════════════════════════════════════════════
  {
    id: "cardiac-shock",
    title: "Cardiac & Shock Markers",
    section: "ICU",
    subtitle: "Troponin · CK-MB · CPK · BNP / NT-proBNP · ScvO₂",
    reference: "Harriet Lane 24e · Fourth Universal Definition of MI (assay 99th-percentile cutoffs) · Nir et al. & Cantinotti et al. (age-stratified BNP / NT-proBNP)",
    analytes: [
      { id: "trop-i", name: "Troponin I", unit: "ng/mL", kind: "numeric", flagMode: "ceiling", ranges: ALL(R(0, 0.04)), note: "Conventional assay cutoff (99th percentile). High-sensitivity assays report ng/L with assay-specific cutoffs — check your lab." },
      { id: "trop-t", name: "Troponin T", unit: "ng/mL", kind: "numeric", flagMode: "ceiling", ranges: ALL(R(0, 0.01)), note: "Conventional assay. hs-cTnT cutoff is 14 ng/L (0.014 ng/mL), assay-specific." },
      { id: "ckmb", name: "CK-MB", unit: "ng/mL", kind: "numeric", flagMode: "ceiling", ranges: ALL(R(0, 5)), note: "Assay-dependent; also rises with skeletal-muscle injury." },
      { id: "cpk", name: "Total CPK (CK)", unit: "U/L", kind: "numeric", flagMode: "ceiling", ranges: { infant: R(0, 300), child: R(0, 250), adolescent: R(0, 200), adult: R(0, 200) }, note: "Varies with muscle mass, sex and activity. Neonates: CK peaks 24–48 h after delivery and falls to adult levels by ~day 10, but published upper limits conflict widely by day of life, assay temperature and delivery mode (1–3 days ≈474 U/L at 37 °C in Harriet Lane values; a 504-baby term cohort found day-1 values up to ~2,700 U/L after vaginal delivery) — no single neonatal range is stated. Adult male up to ~308 U/L in some references." },
      { id: "bnp", name: "BNP", unit: "pg/mL", kind: "numeric", flagMode: "ceiling", ranges: { neonate: R(0, 714), infant: R(0, 40), child: R(0, 100), adolescent: R(0, 100), adult: R(0, 100) }, note: "Healthy-newborn BNP is highest in the first days of life (97.5th percentile ≈714 pg/mL at 0–8 days) and falls steeply — from ~2 weeks of age the 97.5th percentile is ≈40 pg/mL (pooled healthy-subject data, Cantinotti et al., Heart Fail Rev 2014). Law et al. proposed diagnostic cut-points for cardiovascular disease of 170 pg/mL in neonates and 41 pg/mL in infants and older children — diagnostic thresholds, not reference limits." },
      { id: "ntprobnp", name: "NT-proBNP", unit: "pg/mL", kind: "numeric", flagMode: "ceiling", ranges: { neonate: R(0, 13200), infant: R(0, 1000), child: R(0, 675), adolescent: R(0, 242), adult: R(0, 125) }, note: "Age-stratified 97.5th percentiles (Nir et al., Roche ECLIA): 0–2 days ≈13,200; 3–11 days ≈6,500; 1 month–1 year ≈1,000; 1–2 years ≈675; 2–6 years ≈330; 6–14 years ≈242; 14–18 years ≈207 pg/mL — judge a value against the age-in-days figure, not just the band ceiling. Adult rule-out cutoff <125 pg/mL (under 75 y). Assay-specific." },
      { id: "scvo2", name: "ScvO₂", unit: "%", kind: "numeric", ranges: ALL(R(70, 85, 55)), note: "ScvO₂ runs ~5% higher than mixed venous SvO₂ (normal 60–80%). Low values = delivery/consumption mismatch in shock." },
    ],
  },
  {
    id: "dic",
    title: "DIC & Advanced Coagulation",
    section: "ICU",
    subtitle: "D-Dimer · Fibrinogen · FDP · TEG / ROTEM",
    reference: "Harriet Lane 24e · ISTH DIC criteria",
    analytes: [
      { id: "ddimer", name: "D-Dimer", unit: "mg/L FEU", kind: "numeric", flagMode: "ceiling", ranges: ALL(R(0, 0.5)), note: "Cutoff in FEU units. DDU assays report roughly half these numbers — confirm your lab's units." },
      { id: "fibrinogen", name: "Fibrinogen", unit: "mg/dL", kind: "numeric", ranges: BY(R(150, 350, 100), R(200, 400, 100), R(200, 400, 100), R(200, 400, 100), R(200, 400, 100)), note: "Fibrinogen is an acute-phase reactant — a 'normal' value in sepsis may already reflect consumption." },
      { id: "fdp", name: "FDP", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "Semi-quantitative assay; raised FDPs support a consumptive coagulopathy (DIC) picture." },
      { id: "teg", name: "TEG / ROTEM", unit: "", kind: "note", ranges: null, note: "Viscoelastic traces (R/CT, K/CFT, MA/MCF, LY30) are device- and reagent-specific — interpret against the analyser's own reference and your unit's massive-bleeding protocol. No universal numeric range is stated here." },
    ],
  },
  {
    id: "microbiology",
    title: "Sepsis & ICU Microbiology",
    section: "ICU",
    subtitle: "Cultures · Galactomannan · β-D-Glucan · IL-6",
    reference: "Standard microbiology reporting · Platelia galactomannan & Fungitell β-D-glucan assay cutoffs · Harriet Lane 24e (IL-6) · Barug et al. 2014 (neonatal IL-6)",
    analytes: [
      { id: "bc-aerobic", name: "Blood C/S — Aerobic", unit: "", kind: "qualitative", options: ["No growth", "Growth — organism reported"], ranges: null, note: "Take from 2 sites before antibiotics where possible." },
      { id: "bc-anaerobic", name: "Blood C/S — Anaerobic", unit: "", kind: "qualitative", options: ["No growth", "Growth — organism reported"], ranges: null },
      { id: "bc-fungal", name: "Blood C/S — Fungal", unit: "", kind: "qualitative", options: ["No growth", "Growth — organism reported"], ranges: null },
      { id: "et-cs", name: "ET / Tracheal Aspirate C/S", unit: "", kind: "qualitative", options: ["No growth", "Growth — organism reported"], ranges: null, note: "Growth may reflect colonisation — correlate with the VAP clinical picture." },
      { id: "urine-cs", name: "Urine C/S", unit: "", kind: "qualitative", options: ["No growth", "Growth — organism reported"], ranges: null },
      { id: "wound-cs", name: "Wound / Line Tip C/S", unit: "", kind: "qualitative", options: ["No growth", "Growth — organism reported"], ranges: null },
      { id: "galacto", name: "Galactomannan", unit: "index", kind: "numeric", flagMode: "ceiling", ranges: ALL(R(0, 0.5)), note: "Serum/BAL index ≥0.5 is positive (Platelia). Used for invasive aspergillosis in immunocompromised patients." },
      { id: "bdg", name: "Beta-D-Glucan", unit: "pg/mL", kind: "numeric", flagMode: "ceiling", ranges: ALL(R(0, 60, undefined, 80)), note: "Fungitell: <60 negative, 60–79 indeterminate, ≥80 positive. Does not detect Cryptococcus or Mucorales." },
      { id: "il6", name: "IL-6", unit: "pg/mL", kind: "numeric", flagMode: "ceiling", ranges: { infant: R(0, 7), child: R(0, 7), adolescent: R(0, 7), adult: R(0, 7) }, note: "Neonates: no single cutoff — proposed early-onset sepsis cutoffs fall with age (≈80 pg/mL on day 1, ≈40 pg/mL on days 2–7, ≈30 pg/mL after day 7), and the healthy term cord-blood 97.5th percentile is ≈10 pg/mL (Barug et al. 2014). The neonatal band is therefore not flagged." },
    ],
  },
  {
    id: "metabolic-crisis",
    title: "Metabolic, Endocrine & Organ Crisis",
    section: "ICU",
    subtitle: "iCa · Ammonia · Amylase / Lipase · Ketones · Osmolality · Cortisol",
    reference: "Harriet Lane 24e · Tietz Textbook of Laboratory Medicine · Mayo Clinic Laboratories (amylase age ranges)",
    analytes: [
      { id: "ica", name: "Ionised Calcium (iCa)", unit: "mmol/L", kind: "numeric", ranges: BY(R(1.1, 1.4, 0.8, 1.6), R(1.15, 1.35, 0.8, 1.6), R(1.15, 1.35, 0.8, 1.6), R(1.15, 1.35, 0.8, 1.6), R(1.15, 1.35, 0.8, 1.6)) },
      { id: "ammonia", name: "Serum Ammonia", unit: "µmol/L", kind: "numeric", flagMode: "ceiling", ranges: BY(R(0, 120, undefined, 150), R(0, 60, undefined, 100), R(0, 55, undefined, 100), R(0, 51, undefined, 100), R(0, 51, undefined, 100)), note: "Sample handling (tourniquet, delay, haemolysis) falsely raises ammonia. A symptomatic neonate with any significant elevation is an emergency — do not wait for a threshold." },
      { id: "amylase", name: "Serum Amylase", unit: "U/L", kind: "numeric", flagMode: "ceiling", ranges: BY(R(0, 6), R(0, 44), R(0, 110), R(0, 110), R(0, 110)), note: "Total amylase is very low at birth and rises through the first year (Mayo Clinic Laboratories: 0–30 days ≤6 U/L, 1–6 months ≤17, 6–12 months ≤44) — values are assay-dependent. Lipase is the more specific test for pancreatitis." },
      { id: "lipase", name: "Serum Lipase", unit: "U/L", kind: "numeric", flagMode: "ceiling", ranges: BY(R(0, 50), R(0, 60), R(0, 60), R(0, 60), R(0, 60)), note: "Lab-dependent. >3× the upper limit supports acute pancreatitis in the right clinical setting." },
      { id: "bhb", name: "Serum Ketones (β-Hydroxybutyrate)", unit: "mmol/L", kind: "numeric", flagMode: "ceiling", ranges: ALL(R(0, 0.6, undefined, 3.0)), note: "Fasting raises ketones. ≥3 mmol/L with hyperglycaemia and acidosis = DKA-range ketosis." },
      { id: "urine-ketones", name: "Urine Ketones", unit: "", kind: "qualitative", options: ["Negative", "Trace", "Small (+)", "Moderate (++)", "Large (+++/++++)"], ranges: null, note: "Dipstick detects acetoacetate, not β-hydroxybutyrate — may lag behind serum ketones in DKA." },
      { id: "osmolality", name: "Serum Osmolality", unit: "mOsm/kg", kind: "numeric", ranges: ALL(R(275, 295)) },
      { id: "osm-gap", name: "Osmolar Gap", unit: "mOsm/kg", kind: "numeric", flagMode: "ceiling", ranges: ALL(R(0, 10)), note: "Measured − calculated osmolality. A raised gap suggests unmeasured osmoles (e.g. toxic alcohols) — interpret with the clinical history." },
      { id: "cortisol", name: "Random Serum Cortisol", unit: "µg/dL", kind: "note", ranges: null, note: "No single 'normal' range is stated for a random level in critical illness — morning reference is roughly 5–25 µg/dL. In refractory septic shock, interpret per Surviving Sepsis guidance and your unit protocol." },
    ],
  },
  {
    id: "blood-bank",
    title: "Blood Bank & Body Fluids",
    section: "ICU",
    subtitle: "Grouping · Crossmatch · Coombs · Effusion fluid analysis",
    reference: "Standard transfusion practice (AABB) · Light's criteria · Harriet Lane 24e",
    analytes: [
      { id: "blood-group", name: "Blood Group", unit: "", kind: "qualitative", options: ["A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−"], ranges: null },
      { id: "crossmatch", name: "Crossmatch", unit: "", kind: "qualitative", options: ["Compatible", "Incompatible"], ranges: null, note: "Covers PRBC, FFP, platelets and cryoprecipitate requests — always verify patient and unit identity at the bedside." },
      { id: "dct", name: "Direct Coombs (DAT)", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "Positive in haemolytic disease of the newborn and autoimmune / transfusion-related haemolysis." },
      { id: "ict", name: "Indirect Coombs (Antibody Screen)", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "fluid-ada", name: "Pleural Fluid ADA", unit: "U/L", kind: "numeric", flagMode: "ceiling", ranges: ALL(R(0, 40)), note: "ADA ≥40 U/L in a lymphocytic exudate supports tuberculous pleuritis." },
      { id: "fluid-protein", name: "Effusion Fluid Protein / LDH", unit: "", kind: "note", ranges: null, note: "No standalone range: classify with Light's criteria — exudate if fluid/serum protein >0.5, fluid/serum LDH >0.6, or fluid LDH >⅔ the serum upper limit. Applies to pleural fluid; pericardial/ascitic fluid use their own criteria (e.g. SAAG for ascites)." },
      { id: "fluid-glucose", name: "Effusion Fluid Glucose", unit: "", kind: "note", ranges: null, note: "Pleural glucose <60 mg/dL suggests complicated parapneumonic effusion/empyema, TB or rheumatoid effusion — interpret against the paired serum glucose." },
      { id: "fluid-cs", name: "Fluid C/S", unit: "", kind: "qualitative", options: ["No growth", "Growth — organism reported"], ranges: null },
    ],
  },
  {
    id: "csf",
    title: "CSF Analysis",
    section: "ICU",
    subtitle: "Cells · Protein · Glucose · Gram Stain",
    reference: HL,
    analytes: [
      { id: "csf-wbc", name: "CSF WBC", unit: "/µL", kind: "numeric", flagMode: "ceiling", ranges: BY(R(0, 20), R(0, 10), R(0, 5), R(0, 5), R(0, 5)), note: "Preterm neonates may run higher. A traumatic (bloody) tap needs correction before interpretation." },
      { id: "csf-protein", name: "CSF Protein", unit: "mg/dL", kind: "numeric", flagMode: "ceiling", ranges: BY(R(0, 150), R(0, 100), R(0, 45), R(0, 45), R(0, 45)), note: "Preterm neonatal protein can reach ~170 mg/dL normally." },
      { id: "csf-glucose", name: "CSF Glucose", unit: "mg/dL", kind: "numeric", ranges: BY(R(30, 90), R(40, 80), R(40, 80), R(40, 80), R(40, 80)), note: "Always compare with a paired serum glucose: CSF:serum ratio <0.4 is abnormal and supports bacterial meningitis." },
      { id: "csf-rbc", name: "CSF RBC", unit: "/µL", kind: "numeric", flagMode: "ceiling", ranges: ALL(R(0, 5)), note: "RBCs usually mean a traumatic tap or haemorrhage — a clearing sample and xanthochromia help distinguish." },
      { id: "csf-gram", name: "Gram Stain", unit: "", kind: "qualitative", options: ["No organisms seen", "Organisms seen"], ranges: null },
      { id: "csf-latex", name: "Latex Agglutination", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "csf-cs", name: "CSF C/S", unit: "", kind: "qualitative", options: ["No growth", "Growth — organism reported"], ranges: null },
    ],
  },
  {
    id: "tdm-tox",
    title: "TDM & Toxicology",
    section: "ICU",
    subtitle: "Drug levels · therapeutic ranges · toxicity thresholds",
    reference: "ASHP Vancomycin Guidelines 2020 · Harriet Lane 24e (therapeutic drug levels) · Rumack–Matthew nomogram (paracetamol)",
    analytes: [
      { id: "vanco-trough", name: "Vancomycin — Trough", unit: "mg/L", kind: "numeric", ranges: ALL(R(10, 20, undefined, 30)), note: "Target 15–20 mg/L for serious MRSA infections. AUC-guided dosing is now preferred over trough-only monitoring (ASHP 2020)." },
      { id: "amik-peak", name: "Amikacin — Peak", unit: "mg/L", kind: "numeric", ranges: ALL(R(20, 35)), note: "Conventional (multiple-daily) dosing. Once-daily regimens target higher peaks — check your unit protocol." },
      { id: "amik-trough", name: "Amikacin — Trough", unit: "mg/L", kind: "numeric", flagMode: "ceiling", ranges: ALL(R(0, 5, undefined, 10)), note: "Trough should be low before the next dose; >10 mg/L = high toxicity risk." },
      { id: "genta-peak", name: "Gentamicin — Peak", unit: "mg/L", kind: "numeric", ranges: ALL(R(5, 10)), note: "Conventional dosing; once-daily regimens differ — check your unit protocol." },
      { id: "genta-trough", name: "Gentamicin — Trough", unit: "mg/L", kind: "numeric", flagMode: "ceiling", ranges: ALL(R(0, 1, undefined, 2)), note: ">2 mg/L = accumulation / toxicity risk." },
      { id: "digoxin", name: "Digoxin", unit: "ng/mL", kind: "numeric", ranges: ALL(R(0.5, 2.0, undefined, 2.5)), note: "Heart-failure target is lower (0.5–0.9 ng/mL). Toxicity is potentiated by hypokalaemia, hypomagnesaemia and renal failure — a 'normal' level does not exclude toxicity." },
      { id: "phenytoin", name: "Phenytoin (Total)", unit: "mg/L", kind: "numeric", ranges: ALL(R(10, 20, undefined, 30)), note: "Correct for low albumin / renal failure, or measure the free level (target 1–2 mg/L). Toxicity signs often start above 20 mg/L." },
      { id: "valproate", name: "Valproic Acid", unit: "mg/L", kind: "numeric", ranges: ALL(R(50, 100, undefined, 150)) },
      { id: "tacrolimus", name: "Tacrolimus", unit: "ng/mL", kind: "numeric", ranges: ALL(R(5, 15, undefined, 20)), note: "Target varies by transplanted organ and time since transplant — confirm with the transplant team's range." },
      { id: "cholinesterase", name: "Serum Cholinesterase", unit: "", kind: "note", ranges: null, note: "Assay ranges vary widely between labs, so no numeric range is stated. In organophosphate poisoning the level falls against the patient's own baseline — interpret with exposure history and clinical signs." },
      { id: "paracetamol-level", name: "Paracetamol Level", unit: "", kind: "note", ranges: null, note: "A level is meaningless without the time since ingestion. Plot it on the Rumack–Matthew nomogram: the US treatment line starts at 150 mg/L at 4 h (the original 1975 line started at 200 mg/L; the current UK line is 100 mg/L at 4 h) — a level at or above the line means N-acetylcysteine is indicated. Valid only for a single acute ingestion with a known time, using a level taken 4–24 h after ingestion; it does not apply to repeated supratherapeutic dosing. Do not flag against a fixed range." },
      { id: "salicylate", name: "Salicylate Level", unit: "mg/dL", kind: "numeric", flagMode: "ceiling", ranges: ALL(R(0, 30, undefined, 60)), note: "Anti-inflammatory therapeutic levels are 15–30 mg/dL; toxicity rises above 30. Chronic toxicity occurs at lower levels, especially in the elderly — correlate clinically and repeat levels." },
      { id: "uds", name: "Urine Drug Screen", unit: "", kind: "qualitative", options: ["Negative", "Positive — substance reported"], ranges: null, note: "Immunoassay screens have false positives/negatives — confirm unexpected results with a definitive assay." },
    ],
  },

  // ═══ C. OVERALL HOSPITAL PANELS ════════════════════════════════════════════
  {
    id: "anemia",
    title: "Haematology & Anaemia Profile",
    section: "Overall",
    subtitle: "PBF · Reticulocytes · ESR · Iron studies · B12 / Folate · G6PD",
    reference: HL + " · Lorenz et al. 2020 (neonatal iron / transferrin saturation)",
    analytes: [
      { id: "pbf", name: "Peripheral Blood Film (PBF)", unit: "", kind: "note", ranges: null, note: "Morphology report (blasts, fragments/schistocytes, parasites, platelet clumps) — read the haematologist's comment; there is no numeric range." },
      { id: "retic", name: "Reticulocyte Count", unit: "%", kind: "numeric", ranges: BY(R(3.0, 7.0), R(0.5, 1.5), R(0.5, 2.0), R(0.5, 2.5), R(0.5, 2.5)), note: "Reticulocytes are high at birth and fall over the first weeks. In anaemia, a low retic count = underproduction; a high count = loss/haemolysis response." },
      { id: "esr", name: "ESR", unit: "mm/hr", kind: "numeric", flagMode: "ceiling", ranges: BY(R(0, 2), R(0, 10), R(0, 10), R(0, 20), R(0, 20)), note: "Westergren. Adult limits rise with age and are higher in females (male 0–15, female 0–20 mm/hr under 50 y)." },
      { id: "iron", name: "Serum Iron", unit: "µg/dL", kind: "numeric", ranges: { infant: R(40, 100), child: R(50, 120), adolescent: R(50, 170), adult: R(60, 170) }, note: "Diurnal variation and recent intake shift iron — interpret with ferritin and transferrin saturation, never alone. Neonates: cord iron is high (≈160 µg/dL) but falls within hours of birth (hepcidin-mediated hypoferraemia) and recovers to ~half the cord value by 1 month, so no fixed neonatal range is stated (Lorenz et al. 2020, systematic review)." },
      { id: "ferritin", name: "Ferritin", unit: "ng/mL", kind: "numeric", ranges: BY(R(25, 200), R(10, 150), R(15, 150), R(15, 200), R(15, 300)), note: "Ferritin is an acute-phase reactant — inflammation can mask iron deficiency. Adult sex-specific: male 30–400, female 15–150 ng/mL." },
      { id: "tibc", name: "TIBC", unit: "µg/dL", kind: "numeric", ranges: ALL(R(250, 450)), note: "TIBC rises in iron deficiency and falls in chronic inflammation." },
      { id: "tsat", name: "Transferrin Saturation", unit: "%", kind: "numeric", ranges: { infant: R(15, 50), child: R(15, 50), adolescent: R(20, 50), adult: R(20, 50) }, note: "Saturation <15–20% supports iron-deficient erythropoiesis. Neonates: cord TSAT averages ≈52% and falls sharply in the first 12–24 h before recovering over the first month, so no fixed neonatal range is stated (Lorenz et al. 2020)." },
      { id: "b12", name: "Vitamin B12", unit: "pg/mL", kind: "numeric", flagMode: "floor", ranges: ALL(R(200, 900)), note: "Only low values are flagged. 200–300 pg/mL is borderline — check methylmalonic acid / clinical picture if deficiency is suspected." },
      { id: "folate", name: "Folic Acid (Serum Folate)", unit: "ng/mL", kind: "numeric", flagMode: "floor", ranges: ALL(R(3, 20)), note: "Only low values are flagged; <3 ng/mL indicates deficiency. Serum folate swings with recent meals — red-cell folate is steadier." },
      { id: "g6pd", name: "G6PD Assay", unit: "", kind: "qualitative", options: ["Normal", "Deficient"], ranges: null, note: "A qualitative screen can miss deficiency during acute haemolysis (young red cells have more enzyme) — repeat or use a quantitative assay if suspicion is high." },
      { id: "hb-electro", name: "Hb Electrophoresis", unit: "", kind: "note", ranges: null, note: "Reports Hb fractions (A, A2, F, S, others) for thalassaemia / sickle screening — fractions are age-dependent (HbF dominates at birth), so no fixed ranges are stated; read with the haematologist's interpretation." },
    ],
  },
  {
    id: "serology",
    title: "Infectious Disease & Serology",
    section: "Overall",
    subtitle: "Dengue · Malaria · Typhoid · Viral markers · TB · TORCH",
    reference: "Standard serology / microbiology reporting — cutoffs are assay-specific",
    analytes: [
      { id: "dengue-ns1", name: "Dengue NS1 Antigen", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "NS1 is positive early (roughly days 1–5 of fever)." },
      { id: "dengue-igm", name: "Dengue IgM", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "IgM appears from ~day 5; IgM+ / IgG pattern helps separate primary from secondary dengue." },
      { id: "dengue-igg", name: "Dengue IgG", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "malaria-smear", name: "Malaria — MP Smear", unit: "", kind: "qualitative", options: ["No parasites seen", "Parasites seen — species reported"], ranges: null, note: "Thick/thin films speciate and quantify parasitaemia; a single negative film does not exclude malaria." },
      { id: "malaria-ict", name: "Malaria — ICT Rapid Antigen", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "typhidot", name: "Typhidot IgM / IgG", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "Blood culture remains the reference test for enteric fever, especially in the first week." },
      { id: "hbsag", name: "HBsAg", unit: "", kind: "qualitative", options: ["Non-reactive", "Reactive"], ranges: null },
      { id: "anti-hcv", name: "Anti-HCV", unit: "", kind: "qualitative", options: ["Non-reactive", "Reactive"], ranges: null, note: "A reactive antibody needs HCV RNA confirmation." },
      { id: "hiv", name: "HIV 1 & 2", unit: "", kind: "qualitative", options: ["Non-reactive", "Reactive"], ranges: null, note: "Follow the national confirmatory algorithm for any reactive screen. Under 18 months, maternal antibody interferes — use virological testing." },
      { id: "anti-hav", name: "Anti-HAV IgM", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "anti-hev", name: "Anti-HEV IgM", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "HEV in pregnancy carries a high risk of fulminant hepatitis." },
      { id: "afb", name: "AFB Smear (ZN)", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "genexpert", name: "GeneXpert MTB/RIF", unit: "", kind: "qualitative", options: ["MTB not detected", "MTB detected — RIF sensitive", "MTB detected — RIF resistant", "MTB detected — RIF indeterminate"], ranges: null },
      { id: "torch", name: "TORCH Profile", unit: "", kind: "note", ranges: null, note: "Toxoplasma, Rubella, CMV and HSV IgG/IgM panel — interpretation depends on which antibody class is positive and on timing (pregnancy / neonatal). Read each component separately with the lab's cutoffs; no single range is stated." },
    ],
  },
  {
    id: "endocrine",
    title: "Endocrine & Hormonal",
    section: "Overall",
    subtitle: "HbA1c · Thyroid · Vitamin D / PTH · β-hCG · Hormones",
    reference: "Harriet Lane 24e · ADA Standards of Care (HbA1c) · Endocrine Society (Vitamin D) · Davis's Lab & Diagnostic Tests (neonatal Free T3)",
    analytes: [
      { id: "hba1c", name: "HbA1c", unit: "%", kind: "numeric", flagMode: "ceiling", ranges: { infant: R(0, 5.6, undefined, 6.5), child: R(0, 5.6, undefined, 6.5), adolescent: R(0, 5.6, undefined, 6.5), adult: R(0, 5.6, undefined, 6.5) }, note: "ADA: <5.7% normal, 5.7–6.4% prediabetes, ≥6.5% diabetes. Unreliable with haemoglobin variants / altered red-cell turnover. Neonates: no HbA1c standard exists (ADA does not define one — fetal haemoglobin predominates), so that band is deliberately not flagged." },
      { id: "tsh", name: "TSH", unit: "mIU/L", kind: "numeric", ranges: BY(R(1.0, 15.0), R(0.7, 6.0), R(0.6, 5.0), R(0.5, 4.5), R(0.45, 4.5)), note: "TSH surges in the first 24–48 h of life (values can exceed 20) — neonatal screening uses age-specific cutoffs." },
      { id: "ft4", name: "Free T4", unit: "ng/dL", kind: "numeric", ranges: BY(R(1.0, 2.6), R(0.9, 1.8), R(0.9, 1.7), R(0.9, 1.7), R(0.8, 1.8)), note: "Assay-dependent; interpret together with TSH." },
      { id: "ft3", name: "Free T3", unit: "pg/mL", kind: "numeric", ranges: { neonate: R(2.0, 7.9), infant: R(2.5, 5.0), child: R(2.5, 5.0), adolescent: R(2.3, 4.5), adult: R(2.3, 4.2) }, note: "Free T3 is not a hypothyroidism screening test — TSH and Free T4 lead. Neonatal values are highest in the first 3 days (≈2–7.9 pg/mL) and narrow to ≈2–5.2 pg/mL at 4–30 days (Davis's, ECLIA) — assay-dependent." },
      { id: "vitd", name: "Vitamin D (25-OH)", unit: "ng/mL", kind: "numeric", ranges: ALL(R(20, 100, undefined, 150)), note: "Endocrine Society: <20 deficient, 20–29 insufficient, ≥30 sufficient. (IOM regards ≥20 ng/mL as adequate for most.)" },
      { id: "pth", name: "PTH (Intact)", unit: "pg/mL", kind: "numeric", ranges: ALL(R(10, 65)), note: "Always interpret PTH together with calcium, phosphate and vitamin D." },
      { id: "bhcg", name: "Beta-hCG", unit: "", kind: "note", ranges: null, note: "Non-pregnant: <5 IU/L. In pregnancy the level depends entirely on gestation and doubling time — no fixed range is stated; interpret with dates and ultrasound." },
      { id: "hormones", name: "LH · FSH · Prolactin · Testosterone · Estradiol · GH", unit: "", kind: "note", ranges: null, note: "These hormones vary with sex, pubertal stage, menstrual-cycle phase and time of day, so no single ranges are stated here — use your lab's age-, sex- and Tanner-stage-specific references." },
    ],
  },
  {
    id: "extended-lipid",
    title: "Extended LFT / RFT & Lipid Profile",
    section: "Overall",
    subtitle: "Lipids · GGT · Proteins · Uric Acid · Cystatin C",
    reference: "NHLBI Integrated Cardiovascular Guidelines (paediatric lipids) · NCEP ATP III (adult lipids) · Harriet Lane 24e · Mosby's Manual of Diagnostic & Laboratory Tests (GGT age ranges) · Harmoinen et al. (cystatin C)",
    analytes: [
      { id: "chol", name: "Total Cholesterol", unit: "mg/dL", kind: "numeric", flagMode: "ceiling", ranges: { child: R(0, 170, undefined, 200), adolescent: R(0, 170, undefined, 200), adult: R(0, 200, undefined, 240) }, note: "Paediatric (NHLBI): <170 acceptable, 170–199 borderline, ≥200 high. Adult desirable <200 mg/dL." },
      { id: "tg", name: "Triglycerides", unit: "mg/dL", kind: "numeric", flagMode: "ceiling", ranges: { child: R(0, 90, undefined, 130), adolescent: R(0, 90, undefined, 130), adult: R(0, 150, undefined, 500) }, note: "Fasting sample assumed. Paediatric cutoffs are for ages 10–19 y (under 10 y: acceptable <75). TG >500 mg/dL raises pancreatitis risk." },
      { id: "hdl", name: "HDL Cholesterol", unit: "mg/dL", kind: "numeric", flagMode: "floor", ranges: { child: R(40, 999), adolescent: R(40, 999), adult: R(40, 999) }, note: "Only low HDL is flagged. Adult low: male <40, female <50 mg/dL; paediatric low <40 mg/dL." },
      { id: "ldl", name: "LDL Cholesterol", unit: "mg/dL", kind: "numeric", flagMode: "ceiling", ranges: { child: R(0, 110, undefined, 130), adolescent: R(0, 110, undefined, 130), adult: R(0, 130, undefined, 190) }, note: "Paediatric (NHLBI): <110 acceptable, ≥130 high. Adult: <100 optimal, ≥190 very high." },
      { id: "vldl", name: "VLDL Cholesterol", unit: "mg/dL", kind: "numeric", ranges: { adult: R(5, 40) }, note: "Calculated as TG ÷ 5 — unreliable when TG >400 mg/dL. NHLBI paediatric guidelines set cutoffs for total cholesterol, LDL, HDL, triglycerides and non-HDL only; there is no paediatric VLDL reference standard, so younger bands are not flagged." },
      { id: "ggt", name: "GGT", unit: "U/L", kind: "numeric", flagMode: "ceiling", ranges: BY(R(0, 151), R(0, 114), R(0, 35), R(0, 40), R(0, 55)), note: "GGT is physiologically high at birth and falls steeply (Mosby's / Pagana: 0–1 month ≤151, 1–2 months ≤114, 2–4 months ≤81, 4–7 months ≤34, then ≤25 U/L). Adult male up to ~61, female ~36 U/L in many labs." },
      { id: "tprotein", name: "Total Protein", unit: "g/dL", kind: "numeric", ranges: BY(R(4.5, 7.0), R(5.0, 7.3), R(6.0, 8.0), R(6.3, 8.2), R(6.4, 8.3)) },
      { id: "globulin", name: "Globulin", unit: "g/dL", kind: "numeric", ranges: { child: R(2.0, 3.5), adolescent: R(2.0, 3.5), adult: R(2.0, 3.5) }, note: "Calculated as total protein − albumin. No age-stratified reference interval from a major reference laboratory could be verified for neonates/infants (immunoglobulins are physiologically low at birth and mature over the first year), so those bands are not flagged." },
      { id: "ag-ratio", name: "A/G Ratio", unit: "", kind: "numeric", ranges: { child: R(1.0, 2.2), adolescent: R(1.1, 2.5), adult: R(1.1, 2.5) }, note: "A reversed A/G ratio (<1) suggests chronic liver disease or a paraprotein — correlate with protein electrophoresis. No verified neonatal/infant interval — see the globulin note." },
      { id: "uric-acid", name: "Uric Acid", unit: "mg/dL", kind: "numeric", flagMode: "ceiling", ranges: BY(R(0, 7.0), R(0, 5.0), R(0, 5.5), R(0, 7.0), R(0, 7.0)), note: "Adult sex-specific: male 3.4–7.0, female 2.4–6.0 mg/dL. Levels are higher at birth and fall over the first days." },
      { id: "cystatin-c", name: "Cystatin C", unit: "mg/L", kind: "numeric", flagMode: "ceiling", ranges: { neonate: R(0, 2.23), infant: R(0, 1.87), child: R(0, 1.0), adolescent: R(0, 1.0), adult: R(0, 1.0) }, note: "Reference intervals (Harmoinen et al.): full-term neonates 1.36–2.23 mg/L (preterm up to 2.57), under 1 year 0.75–1.87 mg/L, falling as GFR matures. Used for eGFR estimation independent of muscle mass." },
    ],
  },
  {
    id: "urine-stool",
    title: "Urine & Stool Analysis",
    section: "Overall",
    subtitle: "Urine DR · 24-h protein · Stool DR · Occult blood · H. pylori",
    reference: HL + " · KDIGO (paediatric proteinuria classification)",
    analytes: [
      { id: "u-ph", name: "Urine pH", unit: "", kind: "numeric", ranges: ALL(R(4.5, 8.0)) },
      { id: "u-sg", name: "Specific Gravity", unit: "", kind: "numeric", ranges: BY(R(1.001, 1.025), R(1.005, 1.03), R(1.005, 1.03), R(1.005, 1.03), R(1.005, 1.03)), note: "Newborns cannot concentrate urine fully — their ceiling is lower." },
      { id: "u-protein", name: "Urine Protein (Dipstick)", unit: "", kind: "qualitative", options: ["Negative", "Trace", "+", "++", "+++", "++++"], ranges: null, note: "Persistent proteinuria needs quantification (spot protein/creatinine ratio or 24-h collection)." },
      { id: "u-glucose", name: "Urine Glucose", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "u-ketones", name: "Urine Ketones (Dipstick)", unit: "", kind: "qualitative", options: ["Negative", "Trace", "Small (+)", "Moderate (++)", "Large (+++/++++)"], ranges: null },
      { id: "u-blood", name: "Urine Blood", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "Dipstick detects haemoglobin/myoglobin too — confirm red cells on microscopy." },
      { id: "u-nitrite", name: "Urine Nitrites", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "u-le", name: "Leukocyte Esterase", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "u-pus", name: "Pus Cells (WBC)", unit: "/HPF", kind: "numeric", flagMode: "ceiling", ranges: ALL(R(0, 5)) },
      { id: "u-rbc", name: "Urine RBC", unit: "/HPF", kind: "numeric", flagMode: "ceiling", ranges: ALL(R(0, 3)) },
      { id: "u-protein-24h", name: "24-Hour Urinary Protein", unit: "mg/day", kind: "numeric", flagMode: "ceiling", ranges: { adult: R(0, 150) }, note: "Children: no fixed mg/day total applies — the standard is BSA-based: normal <4 mg/m²/hr (<100 mg/m²/day), abnormal 4–40 mg/m²/hr, nephrotic-range >40 mg/m²/hr (>1 g/m²/day). Spot urine protein/creatinine: <0.2 mg/mg is normal over 2 years (<0.5 at 6–24 months) and >2 mg/mg is nephrotic-range (KDIGO / Nelson). Paediatric bands are therefore not flagged against mg/day." },
      { id: "u-electrolytes", name: "Urine Electrolytes & Osmolality", unit: "", kind: "note", ranges: null, note: "Urine Na/K/Cl and osmolality swing widely with intake and timing (urine osmolality alone spans ~50–1200 mOsm/kg) — interpret only alongside serum values and the AKI / sodium-disorder picture (e.g. FENa). No fixed ranges stated." },
      { id: "stool-ob", name: "Stool Occult Blood", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "hpylori-ag", name: "H. pylori Stool Antigen", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "PPIs and recent antibiotics can cause false negatives." },
      { id: "stool-dr", name: "Stool DR", unit: "", kind: "note", ranges: null, note: "Microscopy report (ova/parasites, pus cells, red cells, fat globules) — read the reported findings; there is no numeric range." },
    ],
  },
  {
    id: "autoimmune-tumor",
    title: "Autoimmune & Tumor Markers",
    section: "Overall",
    subtitle: "ANA · C3 / C4 · ANCA · AFP · CEA · CA-125 · CA 19-9 · PSA",
    reference: "Tietz Textbook of Laboratory Medicine · assay-specific cutoffs — confirm with your lab · ARUP / CALIPER (C3 & C4 in infancy)",
    analytes: [
      { id: "ana", name: "ANA", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "Low-titre ANA is common in healthy people — titre and pattern matter, and it is not diagnostic alone." },
      { id: "dsdna", name: "Anti-dsDNA", unit: "", kind: "note", ranges: null, note: "Cutoffs are assay-specific (many ELISAs call <30 IU/mL negative) — no universal range stated. High titres support SLE and track activity." },
      { id: "rf", name: "RA Factor", unit: "", kind: "note", ranges: null, note: "Assay-specific (a common cutoff is <14 IU/mL). RF is also positive in chronic infections and other autoimmune disease — not specific for rheumatoid arthritis." },
      { id: "anti-ccp", name: "Anti-CCP", unit: "", kind: "note", ranges: null, note: "Assay-specific (a common cutoff is <20 U/mL). More specific than RA factor for rheumatoid arthritis." },
      { id: "c3", name: "Complement C3", unit: "mg/dL", kind: "numeric", ranges: { neonate: R(59, 121), infant: R(51, 160), child: R(90, 180), adolescent: R(90, 180), adult: R(90, 180) }, note: "Complement is low at birth and matures over the first year: neonate 59–121 mg/dL (ARUP, 0–30 days), infant 51–160 mg/dL (CALIPER, 15 days–1 year). Low C3 = complement consumption (e.g. lupus nephritis, post-infectious GN). Intervals are assay-dependent." },
      { id: "c4", name: "Complement C4", unit: "mg/dL", kind: "numeric", ranges: { neonate: R(8, 30), infant: R(7, 30), child: R(10, 40), adolescent: R(10, 40), adult: R(10, 40) }, note: "Neonate 8–30 mg/dL (ARUP, 0–30 days), infant 7–30 mg/dL (CALIPER, 0–1 year). Low C4 with low C3 suggests classical-pathway activation (e.g. active lupus)." },
      { id: "anca", name: "ANCA (c-ANCA / p-ANCA)", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "Confirm pattern with PR3 / MPO antigen-specific assays for vasculitis workup." },
      { id: "ige", name: "Serum IgE (Total)", unit: "", kind: "note", ranges: null, note: "Total IgE rises steeply with age through childhood and spans a very wide range — use your lab's age-specific reference; no single range is stated." },
      { id: "afp", name: "AFP", unit: "ng/mL", kind: "numeric", flagMode: "ceiling", ranges: { adult: R(0, 10) }, note: "AFP is physiologically very high in neonates and infants and falls over the first year — no paediatric range stated. Adult use: hepatocellular carcinoma monitoring." },
      { id: "cea", name: "CEA", unit: "ng/mL", kind: "numeric", flagMode: "ceiling", ranges: { adult: R(0, 3) }, note: "Smokers may run up to ~5 ng/mL. CEA is for monitoring known colorectal cancer, not screening." },
      { id: "ca125", name: "CA-125", unit: "U/mL", kind: "numeric", flagMode: "ceiling", ranges: { adult: R(0, 35) }, note: "Adult female cutoff. Also rises in menstruation, pregnancy, endometriosis and peritoneal irritation — not specific to ovarian cancer." },
      { id: "ca199", name: "CA 19-9", unit: "U/mL", kind: "numeric", flagMode: "ceiling", ranges: { adult: R(0, 37) }, note: "Also rises in cholestasis and pancreatitis; ~5–10% of people (Lewis-negative) cannot produce it." },
      { id: "psa", name: "PSA (Total)", unit: "ng/mL", kind: "numeric", flagMode: "ceiling", ranges: { adult: R(0, 4) }, note: "Adult males. Age-specific cutoffs apply (higher with age) and PSA rises with BPH, prostatitis and instrumentation — interpret with the clinical picture." },
    ],
  },
];
