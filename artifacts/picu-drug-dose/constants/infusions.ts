// Infusion Calculator Drug Data — PICU Standard Infusions
// Authority order: 1) Harriet Lane Handbook 24e (chapter/printed page cited
// per drug), 2) Nelson Textbook of Pediatrics 22e, 3) the unit
// sheets / unit practice (labelled), 4) named authentic source or
// UNVERIFIED/specialist labelling. HL/Nelson are never cited for content
// they do not contain (audit 2026-12-12, F18; Nelson + unit sheets
// checked 2026-12-12 for every HL-silent/partial entry).
// Unit-practice preparations (user's PCICU) are labelled "unit practice";
// they are local practice, not HL facts, and conflicts are flagged in notes.

export type InfusionUnit =
  | "ng/kg/min"
  | "mcg/kg/min"
  | "mcg/kg/hr"
  | "mg/kg/hr"
  | "units/kg/hr"
  | "units/kg/min"
  | "units/min"
  | "mcg/min"
  | "mcg/hr"
  | "mg/hr"
  | "mmol/hr"
  | "mmol/kg/hr"
  | "mg/kg/min"
  | "mL/kg/hr"
  | "units/hr";

export type ConcentrationUnit = "mcg" | "mg" | "units" | "mmol";

export interface StandardConcentration {
  label: string;
  /**
   * Total amount in `unit` (legacy field name kept for compatibility):
   * e.g. alprostadil 20 with unit "mcg" means 20 mcg, NOT 20 mg.
   * -1 = weight-based (see weightBasedPerKg).
   */
  totalDrug_mg: number;
  totalVolume_mL: number;
  /** Concentration in `unit`/mL (mcg/mL, mg/mL, units/mL or mmol/mL); -1 if weight-based. */
  concentration_per_mL: number;
  unit: ConcentrationUnit;
  /** Weight-based preparations: amount per kg, in weightBasedUnit. */
  weightBasedPerKg?: number;
  weightBasedUnit?: ConcentrationUnit;
  /** Undiluted / premixed presentation — do not compound from ampoules. */
  undiluted?: boolean;
  /** Preparation-specific stock strength (overrides the drug vial), in vialUnit. */
  vialConc_per_mL?: number;
  vialLabel?: string;
  vialUnit?: ConcentrationUnit;
  /** Provenance label, e.g. "Unit practice" — shown in the label text too. */
  sourceLabel?: string;
}

export interface AbsoluteCap {
  value: number;
  unit: InfusionUnit;
  label: string;
}

export interface InfusionDrug {
  id: string;
  name: string;
  category: string;
  primaryUnit: InfusionUnit;
  alternateUnits?: InfusionUnit[];
  minDose: number;
  maxDose: number;
  typicalDose?: number;
  doseStep?: number;
  color: string;
  indication: string;
  standardConcentrations: StandardConcentration[];
  /** Stock vial concentration, in vialUnit per mL (default mg/mL; units/mL for unit drugs) */
  vialConc_per_mL: number;
  vialUnit?: ConcentrationUnit;
  /** mmol per mg of salt, for mmol dose units (MgSO4, calcium chloride). */
  mmolPerMg?: number;
  /** Absolute (non-weight-based or daily) caps enforced by guardrails. */
  absoluteCaps?: AbsoluteCap[];
  /** How the displayed range relates to its source (HL vs unit practice). */
  rangeNote?: string;
  /** Population floor/ceiling from the source monograph, in months.
   *  The infusion tool takes weight only, so these are LABELLED
   *  population bounds shown on screen, not enforced gates — the
   *  ageNote states the population explicitly for every drug. */
  minAgeMonths?: number;
  maxAgeMonths?: number;
  maxAgeExclusive?: boolean;
  /** Explicit population statement shown in the infusion tool. */
  ageNote?: string;
  /** Human-readable vial label, e.g. "1 mg/mL ampoule" */
  vialLabel: string;
  /** Preferred diluent */
  diluent: string;
  notes?: string;
  warnings?: string[];
  reference?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// DRUG LIST
// ─────────────────────────────────────────────────────────────────────────────
export const INFUSION_DRUGS: InfusionDrug[] = [

  // ══════════════════════════════════════════════════════════════
  //  INOTROPES & VASOPRESSORS
  // ══════════════════════════════════════════════════════════════
  {
    id: "dopamine",
    name: "Dopamine",
    category: "Inotrope / Vasopressor",
    primaryUnit: "mcg/kg/min",
    alternateUnits: ["mcg/kg/hr"],
    minDose: 2,
    maxDose: 20,
    typicalDose: 5,
    doseStep: 0.5,
    color: "#7C3AED",
    indication: "Cardiogenic/septic shock, symptomatic bradycardia",
    vialConc_per_mL: 40,
    vialLabel: "200 mg/5 mL vial (40 mg/mL)",
    diluent: "NS or D5W",
    standardConcentrations: [
      {
        label: "4000 mcg/mL — 50 mL Syringe (5 mL drug + 45 mL diluent)",
        totalDrug_mg: 200, totalVolume_mL: 50, concentration_per_mL: 4, unit: "mg",
      },
      {
        label: "4000 mcg/mL — 30 mL Syringe (3 mL drug + 27 mL diluent)",
        totalDrug_mg: 120, totalVolume_mL: 30, concentration_per_mL: 4, unit: "mg",
      },
      {
        label: "2000 mcg/mL — 100 mL Chamber (5 mL drug + 95 mL diluent)",
        totalDrug_mg: 200, totalVolume_mL: 100, concentration_per_mL: 2, unit: "mg",
      },
    ],
    notes: "Unit preparation: 200 mg in 50 mL = 4000 mcg/mL. HL tiers: low 2–5, intermediate 5–15, high >15 mcg/kg/min.",
    rangeNote: "HL front cover/Ch.1: 5–20; formulary max recommended 20–50. Displayed 2–20 spans the HL tiers.",
    warnings: [
      "Central line strongly preferred, especially at > 10 mcg/kg/min",
      "PALS 2025: Norepinephrine preferred for septic shock",
      "Tissue necrosis with extravasation — use phentolamine if extravasated",
    ],
        minAgeMonths: 0,
    ageNote: "Population: neonate/infant/child/adolescent, all ages (HL/PALS infusion tiers 2-20 mcg/kg/min). Age is not entered in this tool; the range is the same across ages, titrated to effect.",
    reference: "Harriet Lane 24e, Ch.31 (p.968) | PALS 2025",
  },

  {
    id: "dobutamine",
    name: "Dobutamine",
    category: "Inotrope",
    primaryUnit: "mcg/kg/min",
    alternateUnits: ["mcg/kg/hr"],
    minDose: 2,
    maxDose: 20,
    typicalDose: 5,
    doseStep: 0.5,
    color: "#7C3AED",
    indication: "Cardiogenic shock, low cardiac output syndrome",
    vialConc_per_mL: 12.5,
    vialLabel: "CHECK VIAL — presentations vary (HL lists 12.5 mg/mL injection; 250 mg vials also exist). Recipe is mg-first: enter your actual vial strength before drawing up",
    diluent: "NS or D5W",
    standardConcentrations: [
      {
        label: "4000 mcg/mL — 200 mg in 50 mL syringe (unit practice)",
        totalDrug_mg: 200, totalVolume_mL: 50, concentration_per_mL: 4, unit: "mg", sourceLabel: "Unit practice",
      },
      {
        label: "5000 mcg/mL — 250 mg in 50 mL syringe (unit practice)",
        totalDrug_mg: 250, totalVolume_mL: 50, concentration_per_mL: 5, unit: "mg", sourceLabel: "Unit practice",
      },
      {
        label: "4000 mcg/mL — 30 mL Syringe (3 mL drug + 27 mL diluent)",
        totalDrug_mg: 120, totalVolume_mL: 30, concentration_per_mL: 4, unit: "mg",
      },
      {
        label: "2000 mcg/mL — 100 mL Chamber (5 mL drug + 95 mL diluent)",
        totalDrug_mg: 200, totalVolume_mL: 100, concentration_per_mL: 2, unit: "mg",
      },
    ],
    notes: "Unit preparations: 200 mg in 50 mL = 4000 mcg/mL; 250 mg in 50 mL = 5000 mcg/mL. Draw-up volume depends on the vial in hand — confirm its strength (HL injection 12.5 mg/mL; other presentations exist) and enter it in Step 4.",
    rangeNote: "HL: start 0.5–1, usual 2–20, recommended max 40 mcg/kg/min. Displayed range is the HL usual range; unit practice runs 5–20 (start 5) inside it — unit decision, flagged for confirmation.",
    warnings: ["Vasodilatory — may worsen hypotension; add vasopressor if MAP low"],
        minAgeMonths: 0,
    ageNote: "Population: neonate/infant/child/adolescent, all ages (HL/PALS 2-20 mcg/kg/min; unit preparations 4000/5000 mcg/mL). Age is not entered in this tool.",
    reference: "Harriet Lane 24e, Ch.31 (p.966) | PALS 2025",
  },

  {
    id: "norepinephrine",
    name: "Norepinephrine",
    category: "Vasopressor",
    primaryUnit: "mcg/kg/min",
    alternateUnits: ["mcg/min"],
    minDose: 0.05,
    maxDose: 2.0,
    typicalDose: 0.1,
    doseStep: 0.01,
    color: "#7C3AED",
    indication: "Septic/distributive shock — 1st line vasopressor (PALS 2025)",
    vialConc_per_mL: 1,
    vialLabel: "1 mg/mL ampoule (4 mg/4 mL)",
    diluent: "D5W or NS",
    standardConcentrations: [
      {
        label: "80 mcg/mL — 4 mg in 50 mL (unit standard)",
        totalDrug_mg: 4, totalVolume_mL: 50, concentration_per_mL: 0.08, unit: "mg", sourceLabel: "Unit practice",
      },
      {
        label: "160 mcg/mL — 8 mg in 50 mL (unit concentrated)",
        totalDrug_mg: 8, totalVolume_mL: 50, concentration_per_mL: 0.16, unit: "mg", sourceLabel: "Unit practice",
      },
      {
        label: "20 mcg/mL — 1 mg in 50 mL (peripheral max)",
        totalDrug_mg: 1, totalVolume_mL: 50, concentration_per_mL: 0.02, unit: "mg",
      },
      {
        label: "40 mcg/mL — 2 mg in 50 mL",
        totalDrug_mg: 2, totalVolume_mL: 50, concentration_per_mL: 0.04, unit: "mg",
      },
      {
        label: "60 mcg/mL — 3 mg in 50 mL",
        totalDrug_mg: 3, totalVolume_mL: 50, concentration_per_mL: 0.06, unit: "mg",
      },
    ],
    notes: "Unit preparations 80 and 160 mcg/mL are more concentrated than HL premixed strengths (16/32/64 mcg/mL) — always check the syringe label against the selected concentration before trusting mL/hr.",
    rangeNote: "HL: start 0.05–0.1, max 2 mcg/kg/min (as base). Check whether your ampoule is labelled as base or salt before preparing.",
    warnings: [
      "Central line strongly preferred — severe tissue necrosis with extravasation",
      "Peripheral route (short-term, per local protocol): ONLY 20 mcg/mL, monitor site continuously",
    ],
    minAgeMonths: 1,
    ageNote: "Population: HL child figure 0.05-2 mcg/kg/min with a deliberate 1 mo ICU gate in the calculator; neonatal use is specialist-only. Age is not entered in this tool; verify age before use.",
    reference: "Harriet Lane 24e, Ch.31 (p.1134) | PALS 2025",
  },

  {
    id: "epinephrine-infusion",
    name: "Epinephrine",
    category: "Inotrope / Vasopressor",
    primaryUnit: "mcg/kg/min",
    alternateUnits: ["mcg/min", "mg/hr"],
    minDose: 0.05,
    maxDose: 1.0,
    typicalDose: 0.1,
    doseStep: 0.01,
    color: "#6366F1",
    indication: "Refractory shock, post-cardiac arrest ROSC, anaphylaxis",
    vialConc_per_mL: 1,
    vialLabel: "1 mg/mL ampoule (Adrenaline)",
    diluent: "NS or D5W",
    standardConcentrations: [
      {
        label: "0.03 mg/kg in 50 mL (Rule of 6)",
        totalDrug_mg: -1, totalVolume_mL: 50, concentration_per_mL: -1, unit: "mg",
        weightBasedPerKg: 0.03, weightBasedUnit: "mg",
      },
      {
        label: "20 mcg/mL — 1 mg in 50 mL (unit practice / peripheral)",
        totalDrug_mg: 1, totalVolume_mL: 50, concentration_per_mL: 0.02, unit: "mg", sourceLabel: "Unit practice",
      },
      {
        label: "40 mcg/mL — 2 mg in 50 mL (unit practice)",
        totalDrug_mg: 2, totalVolume_mL: 50, concentration_per_mL: 0.04, unit: "mg", sourceLabel: "Unit practice",
      },
      {
        label: "60 mcg/mL — 3 mg in 50 mL (unit practice)",
        totalDrug_mg: 3, totalVolume_mL: 50, concentration_per_mL: 0.06, unit: "mg", sourceLabel: "Unit practice",
      },
    ],
    rangeNote: "HL formulary drip 0.05–1 mcg/kg/min (Ch.1/front cover allow to 2 in extremis — specialist decision).",
    warnings: [
      "Central line preferred — peripheral: max 20 mcg/mL only",
      "Monitor for hyperglycemia and hypokalemia at high doses",
    ],
        minAgeMonths: 0,
    ageNote: "Population: neonate/infant/child/adolescent, all ages — HL IV drip 0.05-1 mcg/kg/min (PALS low-dose inotropic range starts lower, 0.01). Age is not entered in this tool.",
    reference: "Harriet Lane 24e, Ch.31 (p.979) | PALS 2025",
  },

  {
    id: "milrinone",
    name: "Milrinone",
    category: "Inodilator (Inotrope)",
    primaryUnit: "mcg/kg/min",
    alternateUnits: ["mcg/kg/hr"],
    minDose: 0.25,
    maxDose: 0.75,
    typicalDose: 0.375,
    doseStep: 0.025,
    color: "#6B2D8E",
    indication: "Low CO post-cardiac surgery, cardiomyopathy with high SVR",
    vialConc_per_mL: 1,
    vialLabel: "1 mg/mL vial (10 mg/10 mL or 20 mg/20 mL)",
    diluent: "NS or D5W",
    standardConcentrations: [
      {
        label: "200 mcg/mL — 10 mg in 50 mL syringe (reference standard)",
        totalDrug_mg: 10, totalVolume_mL: 50, concentration_per_mL: 0.2, unit: "mg",
      },
      {
        label: "100 mcg/mL — 5 mg in 50 mL syringe",
        totalDrug_mg: 5, totalVolume_mL: 50, concentration_per_mL: 0.1, unit: "mg",
      },
      {
        label: "100 mcg/mL — 3 mg in 30 mL syringe",
        totalDrug_mg: 3, totalVolume_mL: 30, concentration_per_mL: 0.1, unit: "mg",
      },
      {
        label: "200 mcg/mL — 30 mL Syringe (6 mL drug + 24 mL diluent)",
        totalDrug_mg: 6, totalVolume_mL: 30, concentration_per_mL: 0.2, unit: "mg",
      },
    ],
    notes: "Optional loading dose 50 mcg/kg over 15 min per HL — often omitted post-operatively because of hypotension. Unit recipe unconfirmed; 200 mcg/mL is the HL premixed/reference strength.",
    rangeNote: "HL range 0.25–0.75 mcg/kg/min. Reduce dose in renal impairment.",
    warnings: ["Vasodilatory — withhold loading dose if MAP borderline", "Reduce dose in renal impairment (HL)"],
        minAgeMonths: 1,
    ageNote: "Population: infant/child/adolescent 1 mo and over (HL maintenance 0.25-0.75 mcg/kg/min; calculator gate 1 mo). No HL neonatal infusion band — neonatal use is specialist-only. Age is not entered in this tool; verify age before use.",
    reference: "Harriet Lane 24e, Ch.31 (p.1111)",
  },

  {
    id: "vasopressin",
    name: "Vasopressin",
    category: "Vasopressor",
    primaryUnit: "units/kg/hr",
    alternateUnits: ["units/kg/min", "units/hr"],
    minDose: 0.01,
    maxDose: 0.12,
    typicalDose: 0.1,
    doseStep: 0.01,
    color: "#5D3A8E",
    indication: "Catecholamine-resistant septic shock, post-cardiac surgery vasodilation",
    vialConc_per_mL: 20,
    vialUnit: "units",
    vialLabel: "20 units/mL ampoule (1 mL)",
    diluent: "NS",
    standardConcentrations: [
      {
        label: "0.4 units/mL — 20 units in 50 mL (unit standard)",
        totalDrug_mg: 20, totalVolume_mL: 50, concentration_per_mL: 0.4, unit: "units", sourceLabel: "Unit practice",
      },
      {
        label: "0.1 units/mL — 20 units in 200 mL",
        totalDrug_mg: 20, totalVolume_mL: 200, concentration_per_mL: 0.1, unit: "units",
      },
      {
        label: "0.5 units/mL — 20 units in 40 mL (concentrated)",
        totalDrug_mg: 20, totalVolume_mL: 40, concentration_per_mL: 0.5, unit: "units",
      },
    ],
    notes: "Unit practice: 20 units diluted to 50 mL (0.4 units/mL), run at 0.1 units/kg/hr (≈ 0.0017 units/kg/min). Taper — do not stop abruptly (HL).",
    rangeNote: "Displayed range is the usual/unit range. HL vasodilatory-shock range is wider: 0.00017–0.008 units/kg/min (= 0.01–0.48 units/kg/hr); doses above 0.12 units/kg/hr are specialist decisions and will trigger the out-of-range banner.",
    warnings: ["Mesenteric and digital ischemia at high doses", "Antidiuretic effect — monitor serum Na"],
        minAgeMonths: 1,
    ageNote: "Population: infant/child/adolescent 1 mo and over, vasodilatory shock (HL range; calculator gate 1 mo; unit typical 0.1 units/kg/hr). Neonatal use is specialist-only. Age is not entered in this tool; verify age before use.",
    reference: "Harriet Lane 24e, Ch.31 (pp.1270–1271) | PALS 2025",
  },

  {
    id: "terlipressin",
    name: "Terlipressin",
    category: "Vasopressor",
    primaryUnit: "mcg/kg/hr",
    alternateUnits: ["mcg/hr"],
    minDose: 2,
    maxDose: 10,
    typicalDose: 5,
    doseStep: 2,
    color: "#5D3A8E",
    indication: "Refractory vasopressor-resistant shock, Hepatorenal Syndrome Type 1, acute variceal bleeding",
    vialConc_per_mL: 0.2,
    vialLabel: "1 mg/5 mL vial (200 mcg/mL)",
    diluent: "NS or D5W",
    standardConcentrations: [
      {
        label: "10 mcg/mL — 1 mg (5 mL) in 95 mL NS → 100 mL total",
        totalDrug_mg: 1,
        totalVolume_mL: 100,
        concentration_per_mL: 0.01,
        unit: "mg",
      },
      {
        label: "20 mcg/mL — 2 mg (10 mL) in 90 mL NS → 100 mL total (concentrated)",
        totalDrug_mg: 2,
        totalVolume_mL: 100,
        concentration_per_mL: 0.02,
        unit: "mg",
      },
    ],
    notes: "SPECIALIST ONLY — no HL or Nelson 22e monograph and no established paediatric infusion standard; range below rests on case-series reports. Prodrug with prolonged action. Set a duration/review limit per local protocol before starting.",
    rangeNote: "Unverified range (case-series) — not an HL range.",
    warnings: [
      "Reflex bradycardia — monitor ECG continuously",
      "Peripheral and mesenteric ischaemia at high doses — examine extremities every 2 hr",
      "Hyponatraemia — antidiuretic V2 effect; monitor serum Na every 6–8 hr",
      "Hypertension — titrate carefully; reduce dose if MAP excessive",
    ],
    ageNote: "Population: UNVERIFIED/specialist only — no HL or Nelson monograph and no established paediatric age band; the calculator row is labelled extrapolated dosing, all ages, specialist protocol. Age is not entered in this tool; do not use outside a specialist protocol.",
    reference: "No Harriet Lane or Nelson 22e monograph — paediatric case-series only; specialist use, verify local protocol",
  },

  {
    id: "levosimendan",
    name: "Levosimendan",
    category: "Inodilator (Inotrope)",
    primaryUnit: "mcg/kg/min",
    alternateUnits: ["mcg/kg/hr"],
    minDose: 0.05,
    maxDose: 0.2,
    typicalDose: 0.1,
    doseStep: 0.025,
    color: "#7B1E8A",
    indication: "Acute decompensated HF refractory to catecholamines, post-cardiac surgery low output",
    vialConc_per_mL: 2.5,
    vialLabel: "2.5 mg/mL vial (5 mL = 12.5 mg)",
    diluent: "D5W",
    standardConcentrations: [
      {
        label: "0.025 mg/mL — 2.5 mg in 100 mL D5W",
        totalDrug_mg: 2.5, totalVolume_mL: 100, concentration_per_mL: 0.025, unit: "mg",
      },
      {
        label: "0.05 mg/mL — 5 mg in 100 mL D5W (concentrated)",
        totalDrug_mg: 5, totalVolume_mL: 100, concentration_per_mL: 0.05, unit: "mg",
      },
    ],
    notes: "SPECIALIST ONLY — no HL or Nelson 22e monograph; range rests on paediatric reports. Optional loading dose 6–12 mcg/kg over 10 min — omit if hypotensive. Long-acting metabolite: effects persist for days after stopping; duration per local protocol.",
    rangeNote: "Unverified range (paediatric reports) — not an HL range.",
    warnings: ["Hypotension — avoid loading in haemodynamically unstable", "QTc prolongation"],
        minAgeMonths: 1,
    ageNote: "Population: infant/child/adolescent 1 mo and over, specialist only (ESC paediatric HF; calculator gate 1 mo; no HL/Nelson monograph). Neonatal use is specialist-only. Age is not entered in this tool; verify age before use.",
    reference: "No Harriet Lane or Nelson 22e monograph — paediatric reports only; specialist use, verify local protocol",
  },

  // ══════════════════════════════════════════════════════════════
  //  SEDATION & ANALGESIA
  // ══════════════════════════════════════════════════════════════
  {
    id: "fentanyl-infusion",
    name: "Fentanyl",
    category: "Opioid Analgesic",
    primaryUnit: "mcg/kg/hr",
    alternateUnits: ["mcg/hr"],
    minDose: 0.5,
    maxDose: 3,
    typicalDose: 2,
    doseStep: 0.25,
    color: "#6B2FA0",
    indication: "ICU analgesia, ventilated patients, procedural analgesia",
    vialConc_per_mL: 0.05,
    vialLabel: "50 mcg/mL ampoule (0.05 mg/mL)",
    diluent: "NS",
    standardConcentrations: [
      {
        label: "10 mcg/kg in 50 mL (weight-based)",
        totalDrug_mg: -1, totalVolume_mL: 50, concentration_per_mL: -1, unit: "mcg",
        weightBasedPerKg: 10, weightBasedUnit: "mcg",
      },
      {
        label: "10 mcg/mL — 500 mcg in 50 mL NS",
        totalDrug_mg: 0.5, totalVolume_mL: 50, concentration_per_mL: 0.01, unit: "mg",
      },
      {
        label: "25 mcg/mL — 1250 mcg in 50 mL NS (concentrated)",
        totalDrug_mg: 1.25, totalVolume_mL: 50, concentration_per_mL: 0.025, unit: "mg",
      },
    ],
    notes: "Weight-based: 10 mcg/kg in 50 mL NS → rate (mL/hr) = dose (mcg/kg/hr) × 5.",
    rangeNote: "HL: older infant/child start 1, usual 1–3 mcg/kg/hr; neonate/young infant 1–5. Doses above 3 trigger the out-of-range banner (specialist decision).",
        minAgeMonths: 0,
    ageNote: "Population bands differ: HL neonate/younger infant 6 mo and under 1-5 mcg/kg/hr; older infant/child over 6 mo usual 1-3 mcg/kg/hr (start 1). This tool range 0.5-3 spans the older band — use the band for this child. Age is not entered in this tool.",
    reference: "Harriet Lane 24e, Ch.31 (p.996)",
  },

  {
    id: "morphine-infusion",
    name: "Morphine",
    category: "Opioid Analgesic",
    primaryUnit: "mcg/kg/hr",
    alternateUnits: ["mg/hr"],
    minDose: 10,
    maxDose: 40,
    typicalDose: 15,
    doseStep: 2.5,
    color: "#4A235A",
    indication: "ICU analgesia, post-operative pain, dyspnea, comfort care",
    vialConc_per_mL: 10,
    vialLabel: "10 mg/mL ampoule",
    diluent: "NS",
    standardConcentrations: [
      {
        label: "1 mg/mL — 50 mg in 50 mL NS",
        totalDrug_mg: 50, totalVolume_mL: 50, concentration_per_mL: 1, unit: "mg",
      },
      {
        label: "2 mg/mL — 100 mg in 50 mL NS (concentrated)",
        totalDrug_mg: 100, totalVolume_mL: 50, concentration_per_mL: 2, unit: "mg",
      },
    ],
    warnings: [
      "Avoid in renal failure — M6G metabolite accumulates → use fentanyl instead",
      "Respiratory depression — have naloxone at bedside",
    ],
    rangeNote: "HL: neonate 10–20; infant/child post-op 10–40 mcg/kg/hr (sickle/cancer pain 40–70 — specialist).",
        minAgeMonths: 0,
    ageNote: "Population bands differ: neonate 1 mo and under 10-20 mcg/kg/hr; infant over 1 mo/child 10-40 mcg/kg/hr postoperative range. Age is not entered in this tool; use the band for this child.",
    reference: "Harriet Lane 24e, Ch.31 (p.1117)",
  },

  {
    id: "midazolam-infusion",
    name: "Midazolam",
    category: "Sedative (Benzodiazepine)",
    primaryUnit: "mcg/kg/hr",
    alternateUnits: ["mg/hr"],
    minDose: 30,
    maxDose: 120,
    typicalDose: 100,
    doseStep: 10,
    color: "#1A4F7A",
    indication: "ICU ventilation sedation (initial HL range; refractory SE is a separate protocol)",
    vialConc_per_mL: 5,
    vialLabel: "5 mg/mL ampoule",
    diluent: "NS",
    standardConcentrations: [
      {
        label: "0.5 mg/mL — 25 mg in 50 mL NS",
        totalDrug_mg: 25, totalVolume_mL: 50, concentration_per_mL: 0.5, unit: "mg",
      },
      {
        label: "1 mg/mL — 50 mg in 50 mL NS",
        totalDrug_mg: 50, totalVolume_mL: 50, concentration_per_mL: 1, unit: "mg",
      },
      {
        label: "2 mg/mL — 100 mg in 50 mL NS (concentrated, CVC)",
        totalDrug_mg: 100, totalVolume_mL: 50, concentration_per_mL: 2, unit: "mg",
      },
    ],
    notes: "HL ventilation-sedation initial: neonate 30-60 mcg/kg/hr (0.5-1 mcg/kg/min by gestation), infant/child 60-120 mcg/kg/hr (1-2 mcg/kg/min) — identical to the calculator/formulary 0.06-0.12 mg/kg/hr rows. Refractory status epilepticus is a separate protocol (HL load 0.2 mg/kg, then 1 mcg/kg/min titrated, reported 1-18 mcg/kg/min) — doses above 120 mcg/kg/hr are not routine sedation.",
    rangeNote: "HL initial sedation range 30-120 mcg/kg/hr by age band (see ageNote); typical 100 is the older-infant/child band.",
    warnings: ["Tolerance develops with prolonged use", "Propylene glycol toxicity at high doses > 72 hr"],
    minAgeMonths: 0,
    ageNote: "Population bands differ: HL neonate 30-60 mcg/kg/hr (0.5-1 mcg/kg/min by gestation), infant/child 60-120 mcg/kg/hr initial ventilation sedation — the same 0.06-0.12 mg/kg/hr as the calculator/formulary rows (gate 2 mo there). Above 120 is refractory status epilepticus protocol, not routine sedation. Age is not entered in this tool; use the band for this child.",
    reference: "Harriet Lane 24e, Ch.31 (p.1110)",
  },

  {
    id: "dexmedetomidine-infusion",
    name: "Dexmedetomidine",
    category: "Sedative (α2-Agonist)",
    primaryUnit: "mcg/kg/hr",
    alternateUnits: ["mcg/hr"],
    minDose: 0.2,
    maxDose: 1,
    typicalDose: 0.5,
    doseStep: 0.05,
    color: "#0A4F7A",
    indication: "Cooperative ICU sedation, procedural, opioid/benzodiazepine weaning",
    vialConc_per_mL: 0.1,
    vialLabel: "200 mcg/2 mL vial (0.1 mg/mL)",
    diluent: "NS",
    standardConcentrations: [
      {
        label: "4 mcg/mL — 200 mcg in 50 mL NS",
        totalDrug_mg: 0.2, totalVolume_mL: 50, concentration_per_mL: 0.004, unit: "mg",
      },
      {
        label: "8 mcg/mL — 400 mcg in 50 mL NS",
        totalDrug_mg: 0.4, totalVolume_mL: 50, concentration_per_mL: 0.008, unit: "mg",
      },
    ],
    warnings: ["Bradycardia and hypotension with loading dose — load cautiously"],
    rangeNote: "HL ICU sedation 0.2–1 mcg/kg/hr (reported to 2.5 — specialist); optional load 0.5–1 mcg/kg over 10 min.",
    minAgeMonths: 1,
    ageNote: "Population: HL child (limited data) 0.2-1 mcg/kg/hr; calculator/formulary deliberate 1 mo ICU gate (infants may require higher doses per HL, but no infant band is stated). Neonatal use is specialist-only. Age is not entered in this tool; verify age before use.",
    reference: "Harriet Lane 24e, Ch.31 (p.954)",
  },

  {
    id: "propofol-infusion",
    name: "Propofol",
    category: "Sedative",
    primaryUnit: "mg/kg/hr",
    alternateUnits: ["mcg/kg/min"],
    minDose: 0.5,
    maxDose: 4,
    typicalDose: 2,
    doseStep: 0.25,
    color: "#34495E",
    indication: "Refractory status epilepticus / anaesthesia — NOT routine PICU sedation",
    vialConc_per_mL: 10,
    vialLabel: "10 mg/mL emulsion (undiluted)",
    diluent: "Undiluted (use as-is)",
    standardConcentrations: [
      {
        label: "10 mg/mL — undiluted emulsion (do not dilute)",
        totalDrug_mg: 200, totalVolume_mL: 20, concentration_per_mL: 10, unit: "mg", undiluted: true,
      },
    ],
    rangeNote: "HL has NO ICU-sedation infusion for propofol (no formulary monograph). HL Ch.1 refractory-SE infusion: 20–65 mcg/kg/min (= 1.2–3.9 mg/kg/hr) after a 1–2 mg/kg load. Displayed range spans that SE range; it is not an HL sedation range.",
    warnings: [
      "PRIS (propofol infusion syndrome) risk rises > 4 mg/kg/hr (Nelson: higher rates >67 mcg/kg/min ≈ 4 mg/kg/hr) and with prolonged infusion — monitor TG, CK, acid–base; set a duration limit",
      "Not for routine/prolonged PICU sedation in children (FDA warning; Nelson: prolonged ICU use >24–48 hr not recommended)",
      "Contains soy/egg — allergy check; strict asepsis, change giving set per local policy",
    ],
        minAgeMonths: 36,
    ageNote: "Population: refractory status epilepticus only (HL Ch.1 table, p.34: load 1-2 mg/kg, infusion 20-65 mcg/kg/min); NOT routine PICU sedation. The calculator sedation row is gated 3 yr and over — below 3 yr, and for any sedation use, specialist decision only (PRIS risk). Age is not entered in this tool; verify age and indication before use.",
    reference: "Harriet Lane 24e Ch.1 refractory SE table (p.34) | FDA label",
  },

  {
    id: "ketamine-infusion",
    name: "Ketamine",
    category: "Analgosedative",
    primaryUnit: "mg/kg/hr",
    alternateUnits: ["mcg/kg/min"],
    minDose: 0.1,
    maxDose: 3,
    typicalDose: 1,
    doseStep: 0.1,
    color: "#1E6B55",
    indication: "ICU analgosedation, refractory SE, bronchospasm, burns, procedural",
    vialConc_per_mL: 10,
    vialLabel: "10 mg/mL vial (200 mg/20 mL)",
    diluent: "NS or D5W",
    standardConcentrations: [
      {
        label: "1 mg/mL — 50 mg in 50 mL NS",
        totalDrug_mg: 50, totalVolume_mL: 50, concentration_per_mL: 1, unit: "mg",
      },
      {
        label: "2 mg/mL — 100 mg in 50 mL NS",
        totalDrug_mg: 100, totalVolume_mL: 50, concentration_per_mL: 2, unit: "mg",
      },
    ],
    notes: "HL covers ketamine infusion only for asthma (load 1–2 mg/kg, then 1 mg/kg/hr); Nelson recognises ketamine infusion for super-refractory SE but gives no dose range. Analgosedation/SE use beyond that rate rests on specialist consensus, not HL/Nelson. Co-administer a benzodiazepine per local protocol.",
    rangeNote: "Typical 1 mg/kg/hr = HL asthma rate; the wider range is non-HL consensus.",
        minAgeMonths: 1,
    ageNote: "Population: HL covers ketamine infusion only for status asthmaticus (Ch.1 table, p.23: load 1-2 mg/kg, then 1 mg/kg/hr); HL monograph sedation figure is Child. Analgosedation/SE use beyond 1 mg/kg/hr is specialist consensus, no HL age band. Calculator analgosedation row is gated 1 mo and over. Age is not entered in this tool; verify age before use.",
    reference: "Harriet Lane 24e Ch.1 status asthmaticus table (p.23) — wider range: specialist consensus",
  },

  {
    id: "nalbuphine-infusion",
    name: "Nalbuphine (Kinz)",
    category: "Sedation / Analgesic",
    primaryUnit: "mcg/kg/hr",
    alternateUnits: ["mg/hr"],
    minDose: 5,
    maxDose: 25,
    typicalDose: 10,
    doseStep: 2.5,
    color: "#5D3A70",
    indication: "Moderate to severe pain (intermittent bolus is standard; infusion only per local protocol)",
    vialConc_per_mL: 10,
    vialLabel: "Kinz 10 mg/mL ampoule (10 mg/1 mL) — a 20 mg/mL (20 mg/1 mL) presentation also exists: CHECK the ampoule in hand and enter its strength in Step 4",
    diluent: "NS or D5W",
    standardConcentrations: [
      {
        label: "0.5 mg/mL — 25 mg in 50 mL syringe",
        totalDrug_mg: 25, totalVolume_mL: 50, concentration_per_mL: 0.5, unit: "mg",
      },
      {
        label: "1 mg/mL — 50 mg in 50 mL syringe",
        totalDrug_mg: 50, totalVolume_mL: 50, concentration_per_mL: 1, unit: "mg",
      },
    ],
    absoluteCaps: [{ value: 10, unit: "mg/hr", label: "10 mg/hr ceiling (from the 10 mg single-dose maximum — specialist review above this)" }],
    notes: "No HL monograph and no Nelson 22e analgesic-infusion range (Nelson lists only small boluses for opioid-induced itch). Intermittent dose 0.05–0.1 mg/kg IV/IM every 4–6 hr (max 10 mg/dose; unit sheet: 0.05–0.2 mg/kg q3–6h, max 20 mg/dose) is the established use. The infusion range shown is only the hourly equivalent of that bolus range (NOT a published infusion standard) — use an infusion only under a local protocol. Agonist–antagonist opioid with a ceiling effect.",
    rangeNote: "Derived hourly equivalent of the bolus range; previous 10–160 mcg/kg/hr range was unsourced and has been removed.",
    warnings: [
      "May precipitate acute withdrawal in opioid-dependent patients",
      "Monitor: Respiratory rate, SpO₂, BP, Sedation Score (COMFORT-B or RASS)",
      "Observe for hypotension — especially in hypovolemic patients",
      "Avoid in known hypersensitivity to nalbuphine",
    ],
    ageNote: "Population: UNVERIFIED infusion — no HL/Nelson infusion range or age band (product-information/unit-sheet bolus range only; derived infusion range, see notes). Specialist use only. Age is not entered in this tool.",
    reference: "No HL/Nelson infusion range — Kinz product information (ampoule strength) + unit sheet bolus range; infusion range derived, see note",
  },

  {
    id: "clonidine-infusion",
    name: "Clonidine",
    category: "Sedation Adjunct (α2-Agonist)",
    primaryUnit: "mcg/kg/hr",
    alternateUnits: ["mcg/hr"],
    minDose: 1,
    maxDose: 2.5,
    typicalDose: 1,
    doseStep: 0.1,
    color: "#2C5F8A",
    indication: "ICU sedation adjunct, opioid/benzodiazepine weaning, hypertension",
    vialConc_per_mL: 0.15,
    vialLabel: "150 mcg/mL ampoule (0.15 mg/mL)",
    diluent: "NS",
    standardConcentrations: [
      {
        label: "3 mcg/mL — 150 mcg in 50 mL NS",
        totalDrug_mg: 0.15, totalVolume_mL: 50, concentration_per_mL: 0.003, unit: "mg",
      },
      {
        label: "6 mcg/mL — 300 mcg in 50 mL NS",
        totalDrug_mg: 0.3, totalVolume_mL: 50, concentration_per_mL: 0.006, unit: "mg",
      },
    ],
    notes: "HL and Nelson cover clonidine PO/transdermal only (unit sheet: oral) — IV infusion rests on specialist consensus/local protocol. Useful for opioid weaning. Do not stop abruptly.",
    rangeNote: "NOT a Harriet Lane/Nelson range — HL covers clonidine PO/transdermal only. This IV range is specialist consensus/local protocol; verify against the unit protocol before use.",
    warnings: ["Bradycardia, hypotension", "Rebound hypertension if stopped abruptly"],
    ageNote: "Population: UNVERIFIED/specialist consensus only — HL and Nelson cover clonidine PO/transdermal/epidural only, with NO IV infusion figure and NO calculator/formulary counterpart row in this app. No verified paediatric age band; neonatal use only under specialist direction. Age is not entered in this tool.",
    reference: "Specialist consensus / local protocol (HL + Nelson: no IV infusion)",
  },

  {
    id: "lorazepam-infusion",
    name: "Lorazepam",
    category: "Antiepileptic / Sedative",
    primaryUnit: "mcg/kg/hr",
    alternateUnits: ["mg/hr"],
    minDose: 10,
    maxDose: 100,
    typicalDose: 30,
    doseStep: 5,
    color: "#1B4F72",
    indication: "Refractory status epilepticus — NON-STANDARD infusion (midazolam is the HL infusion)",
    vialConc_per_mL: 4,
    vialLabel: "4 mg/mL ampoule (2 mg/0.5 mL)",
    diluent: "NS",
    standardConcentrations: [
      {
        label: "0.2 mg/mL — 10 mg in 50 mL NS",
        totalDrug_mg: 10, totalVolume_mL: 50, concentration_per_mL: 0.2, unit: "mg",
      },
      {
        label: "0.4 mg/mL — 20 mg in 50 mL NS",
        totalDrug_mg: 20, totalVolume_mL: 50, concentration_per_mL: 0.4, unit: "mg",
      },
    ],
    notes: "HL status-epilepticus protocol: lorazepam is a BOLUS drug (0.05–0.1 mg/kg, max 4 mg/dose; Nelson/unit likewise bolus only); the refractory-SE infusion is MIDAZOLAM. A lorazepam infusion is non-standard — specialist decision only, with propylene-glycol accumulation risk.",
    rangeNote: "Unverified range — not an HL infusion range.",
    warnings: ["Propylene glycol toxicity with prolonged high-dose infusion", "Respiratory depression — ensure intubation ready"],
    ageNote: "Population: non-standard/specialist only — HL lorazepam is a BOLUS drug (status epilepticus 0.05-0.1 mg/kg, max 4 mg/dose); there is no HL lorazepam infusion band at any age (the refractory-SE infusion is midazolam). Age is not entered in this tool.",
    reference: "Harriet Lane 24e bolus only, Ch.31 (p.1085) — infusion: specialist protocol only",
  },

  // ══════════════════════════════════════════════════════════════
  //  RESPIRATORY / BRONCHODILATORS
  // ══════════════════════════════════════════════════════════════
  {
    id: "salbutamol-infusion",
    name: "Salbutamol IV",
    category: "Bronchodilator (β2-Agonist)",
    primaryUnit: "mcg/kg/min",
    alternateUnits: ["mcg/kg/hr", "mcg/hr"],
    minDose: 0.5,
    maxDose: 2.0,
    typicalDose: 1,
    doseStep: 0.1,
    color: "#0C7B5C",
    indication: "Life-threatening / ICU-refractory bronchospasm, severe asthma",
    vialConc_per_mL: 0.5,
    vialLabel: "CHECK VIAL — 0.5 mg/mL and 1 mg/mL ampoules both exist; enter the actual strength in Step 4",
    diluent: "NS",
    standardConcentrations: [
      {
        label: "100 mcg/mL — 5 mg in 50 mL NS",
        totalDrug_mg: 5, totalVolume_mL: 50, concentration_per_mL: 0.1, unit: "mg",
      },
      {
        label: "200 mcg/mL — 10 mg in 50 mL NS",
        totalDrug_mg: 10, totalVolume_mL: 50, concentration_per_mL: 0.2, unit: "mg",
      },
    ],
    absoluteCaps: [{ value: 20, unit: "mcg/min", label: "20 mcg/min absolute maximum (adult ceiling, NHS paediatric asthma protocols)" }],
    rangeNote: "HL and Nelson cover albuterol inhaled/nebulised only — no IV dose. IV range/cap from NHS paediatric acute-asthma protocols (start 1 mcg/kg/min, usual max 2, absolute max 20 mcg/min).",
    warnings: ["Hypokalemia — check K+ frequently", "Lactic acidosis and tachycardia, especially > 1 mcg/kg/min", "Bolus (if used): 5 mcg/kg (<2 yr) or 15 mcg/kg (≥2 yr), max 250 mcg, per NHS protocols"],
        minAgeMonths: 1,
    ageNote: "Population: infant/child 1 mo and over, life-threatening asthma (BTS/BNFc IV infusion 1-2 mcg/kg/min in the calculator; HL/Nelson cover inhaled salbutamol only). No neonatal IV band. Age is not entered in this tool; verify age before use.",
    reference: "NHS paediatric acute asthma protocols (CATS / NWTS) — HL + Nelson: inhaled only",
  },

  {
    id: "aminophylline-infusion",
    name: "Aminophylline",
    category: "Bronchodilator (Xanthine)",
    primaryUnit: "mg/kg/hr",
    alternateUnits: ["mcg/kg/min"],
    minDose: 0.2,
    maxDose: 1.2,
    typicalDose: 0.7,
    doseStep: 0.05,
    color: "#006B54",
    indication: "Severe asthma refractory to salbutamol/MgSO4, apnea of prematurity",
    vialConc_per_mL: 25,
    vialLabel: "25 mg/mL ampoule (250 mg/10 mL)",
    diluent: "NS",
    standardConcentrations: [
      {
        label: "1 mg/mL — 250 mg in 250 mL NS",
        totalDrug_mg: 250, totalVolume_mL: 250, concentration_per_mL: 1, unit: "mg",
      },
      {
        label: "2 mg/mL — 500 mg in 250 mL NS",
        totalDrug_mg: 500, totalVolume_mL: 250, concentration_per_mL: 2, unit: "mg",
      },
    ],
    notes: "HL: loading dose 6 mg/kg IV over 20 min, then AGE-BANDED maintenance — about 0.2 mg/kg/hr (neonate) rising to 1–1.2 (1–9 yr), about 0.7 (>12 yr nonsmoker). Pick the rate for the child's age band, not the typical button. Serum levels are essential.",
    rangeNote: "Displayed range spans the HL age bands; there is no single correct rate for all ages.",
    warnings: [
      "Narrow therapeutic index — check serum theophylline levels",
      "Drug interactions: macrolides, ciprofloxacin, carbamazepine",
    ],
    minAgeMonths: 0,
    ageNote: "Population: age-banded HL maintenance — neonate 0.2; 6 wk-6 mo 0.5; 6 mo-1 yr 0.6-0.7; 1 yr to under 9 yr 1-1.2; 9-12 yr 0.9; over 12 yr (13 yr and over) 0.7 mg/kg/hr. Age is not entered in this tool; use the band for this child.",
    reference: "Harriet Lane 24e, Ch.31 (p.855)",
  },

  {
    id: "terbutaline-infusion",
    name: "Terbutaline IV",
    category: "Bronchodilator (β2-Agonist)",
    primaryUnit: "mcg/kg/min",
    alternateUnits: ["mcg/kg/hr"],
    minDose: 0.1,
    maxDose: 10,
    typicalDose: 0.3,
    doseStep: 0.1,
    color: "#0B6E4F",
    indication: "Life-threatening asthma (alternative to salbutamol IV), bronchospasm",
    vialConc_per_mL: 0.5,
    vialLabel: "0.5 mg/mL ampoule (1 mg/2 mL)",
    diluent: "NS or D5W",
    standardConcentrations: [
      {
        label: "20 mcg/mL — 1 mg in 50 mL NS",
        totalDrug_mg: 1, totalVolume_mL: 50, concentration_per_mL: 0.02, unit: "mg",
      },
      {
        label: "50 mcg/mL — 2.5 mg in 50 mL NS",
        totalDrug_mg: 2.5, totalVolume_mL: 50, concentration_per_mL: 0.05, unit: "mg",
      },
    ],
    rangeNote: "HL: load 2–10 mcg/kg, infusion start 0.2–0.4 mcg/kg/min, titrate by 0.1–0.2 every 30 min; 10 mcg/kg/min \"has been used\" — it is not a target.",
    warnings: ["Tachycardia, hypokalemia", "ECG monitoring mandatory during infusion"],
    ageNote: "Population: child status-asthmaticus adjunct (HL Ch.1: IV load 4-10 mcg/kg, continuous 0.2-5 mcg/kg/min, up to 10 reported); no HL neonatal/infant IV band — infant use is specialist-only. Age is not entered in this tool; verify age before use.",
    reference: "Harriet Lane 24e, Ch.31 (p.1241)",
  },

  // ══════════════════════════════════════════════════════════════
  //  CARDIOVASCULAR / ANTIHYPERTENSIVE / ANTIARRHYTHMIC
  // ══════════════════════════════════════════════════════════════
  {
    id: "nitroprusside-infusion",
    name: "Sodium Nitroprusside",
    category: "Vasodilator",
    primaryUnit: "mcg/kg/min",
    alternateUnits: ["mcg/min"],
    minDose: 0.3,
    maxDose: 10,
    typicalDose: 0.5,
    doseStep: 0.25,
    color: "#1A5276",
    indication: "Hypertensive emergency, afterload reduction post-cardiac surgery",
    vialConc_per_mL: 10,
    vialLabel: "50 mg/vial → reconstitute to 10 mg/mL then dilute",
    diluent: "D5W ONLY (light-protected)",
    standardConcentrations: [
      {
        label: "200 mcg/mL — 50 mg in 250 mL D5W",
        totalDrug_mg: 50, totalVolume_mL: 250, concentration_per_mL: 0.2, unit: "mg",
      },
      {
        label: "400 mcg/mL — 100 mg in 250 mL D5W (concentrated)",
        totalDrug_mg: 100, totalVolume_mL: 250, concentration_per_mL: 0.4, unit: "mg",
      },
    ],
    warnings: [
      "⚠️ CYANIDE/THIOCYANATE TOXICITY: monitor if ≥ 4 mcg/kg/min or infusion > 48 hr (HL) — check acid–base/lactate",
      "MUST use light-protected tubing — cover entirely with foil",
      "Avoid in hepatic/renal impairment if possible",
    ],
    rangeNote: "HL: start 0.3–0.5, usual 3–4, max 10 mcg/kg/min.",
        minAgeMonths: 1,
    ageNote: "Population: HL child figure with a deliberate 1 mo ICU gate in the calculator (0.5-8 mcg/kg/min there; this tool range is wider — titrate from the low end); neonatal use is specialist-only (cyanide toxicity). Age is not entered in this tool; verify age before use.",
    reference: "Harriet Lane 24e, Ch.31 (p.1134)",
  },

  {
    id: "labetalol-infusion",
    name: "Labetalol",
    category: "Antihypertensive (α+β Blocker)",
    primaryUnit: "mg/kg/hr",
    alternateUnits: ["mcg/kg/min"],
    minDose: 0.25,
    maxDose: 3,
    typicalDose: 1,
    doseStep: 0.25,
    color: "#2471A3",
    indication: "Hypertensive emergency, post-operative hypertension",
    vialConc_per_mL: 5,
    vialLabel: "5 mg/mL ampoule (100 mg/20 mL)",
    diluent: "NS",
    standardConcentrations: [
      {
        label: "1 mg/mL — 100 mg in 100 mL NS",
        totalDrug_mg: 100, totalVolume_mL: 100, concentration_per_mL: 1, unit: "mg",
      },
      {
        label: "2 mg/mL — 200 mg in 100 mL NS",
        totalDrug_mg: 200, totalVolume_mL: 100, concentration_per_mL: 2, unit: "mg",
      },
    ],
    warnings: ["Avoid in asthma and severe bradycardia", "Bradycardia, hypotension"],
    rangeNote: "HL infusion 0.4–1, max 3 mg/kg/hr (Ch.1: 0.25–1, max 3).",
        minAgeMonths: 12,
    ageNote: "Population: child 12 mo and over (HL infusion usual 0.4-1, max 3 mg/kg/hr; calculator gate 12 mo). No HL infant/neonatal infusion band. Age is not entered in this tool; verify age before use.",
    reference: "Harriet Lane 24e, Ch.31 (p.1061)",
  },

  {
    id: "amiodarone-infusion",
    name: "Amiodarone",
    category: "Antiarrhythmic",
    primaryUnit: "mg/kg/hr",
    alternateUnits: ["mcg/kg/min", "mg/hr"],
    minDose: 0.3,
    maxDose: 0.9,
    typicalDose: 0.3,
    doseStep: 0.05,
    color: "#6E4000",
    indication: "Post-cardiac arrest arrhythmia, VT/VF suppression, SVT (rate control)",
    vialConc_per_mL: 50,
    vialLabel: "50 mg/mL ampoule (150 mg/3 mL or 300 mg/6 mL)",
    diluent: "D5W ONLY",
    standardConcentrations: [
      {
        label: "1.2 mg/mL — 300 mg in 250 mL D5W",
        totalDrug_mg: 300, totalVolume_mL: 250, concentration_per_mL: 1.2, unit: "mg",
      },
      {
        label: "2 mg/mL — 500 mg in 250 mL D5W (maintenance)",
        totalDrug_mg: 500, totalVolume_mL: 250, concentration_per_mL: 2, unit: "mg",
      },
    ],
    notes: "HL: load 5 mg/kg (max 300 mg), then infusion start 5 mcg/kg/min (= 0.3 mg/kg/hr), max 15 mcg/kg/min (= 0.9 mg/kg/hr), subject to the daily caps below.",
    absoluteCaps: [
      { value: 0.833, unit: "mg/kg/hr", label: "20 mg/kg/24 hr daily maximum (HL) — hourly equivalent shown" },
      { value: 91.7, unit: "mg/hr", label: "2200 mg/24 hr absolute daily maximum (HL) — hourly equivalent shown" },
    ],
    rangeNote: "HL range converted: 5–15 mcg/kg/min = 0.3–0.9 mg/kg/hr. The daily caps bite before the hourly max on a full-day infusion.",
    warnings: [
      "MUST use D5W only — precipitates in NS",
      "QTc prolongation — continuous ECG monitoring",
      "Phlebitis with peripheral admin — CVC preferred > 2 mg/mL",
    ],
        minAgeMonths: 0,
    ageNote: "Population: neonate/infant/child/adolescent, all ages (HL/PALS: load 5 mg/kg max 300 mg, then 5-15 mcg/kg/min = 0.3-0.9 mg/kg/hr, daily caps in notes). Age is not entered in this tool.",
    reference: "Harriet Lane 24e, Ch.31 (p.856) | PALS 2025",
  },

  {
    id: "nitroglycerin-infusion",
    name: "Nitroglycerin (GTN)",
    category: "Vasodilator",
    primaryUnit: "mcg/kg/min",
    alternateUnits: ["mcg/min", "mg/hr"],
    minDose: 0.25,
    maxDose: 5,
    typicalDose: 0.5,
    doseStep: 0.1,
    color: "#117A8B",
    indication: "Post-cardiac surgery hypertension, pulmonary hypertension, ischemia",
    vialConc_per_mL: 5,
    vialLabel: "5 mg/mL ampoule (HL) for diluted preparations; unit neat preparation uses a 10 mg/10 mL (1 mg/mL) vial — CHECK which vial you hold",
    diluent: "D5W or NS (non-PVC line)",
    standardConcentrations: [
      {
        label: "1000 mcg/mL — NEAT 10 mg/10 mL undiluted (unit practice)",
        totalDrug_mg: 10, totalVolume_mL: 10, concentration_per_mL: 1, unit: "mg",
        undiluted: true, vialConc_per_mL: 1, vialUnit: "mg",
        vialLabel: "10 mg/10 mL vial (1 mg/mL) — run neat",
        sourceLabel: "Unit practice",
      },
      {
        label: "100 mcg/mL — 25 mg in 250 mL D5W (HL prediluted strength)",
        totalDrug_mg: 25, totalVolume_mL: 250, concentration_per_mL: 0.1, unit: "mg",
      },
      {
        label: "200 mcg/mL — 50 mg in 250 mL D5W (HL prediluted strength)",
        totalDrug_mg: 50, totalVolume_mL: 250, concentration_per_mL: 0.2, unit: "mg",
      },
      {
        label: "400 mcg/mL — 100 mg in 250 mL D5W (HL prediluted strength)",
        totalDrug_mg: 100, totalVolume_mL: 250, concentration_per_mL: 0.4, unit: "mg",
      },
    ],
    notes: "⚠️ UNIT-PRACTICE CONFLICT — decision needed: unit practice runs GTN NEAT (1000 mcg/mL) from 10 mcg/kg/min. HL: begin 0.25–0.5, usual 1–5, absolute max 20 mcg/kg/min, prediluted 100/200/400 mcg/mL. A start of 10 is twice the HL usual maximum (half the HL absolute max) and will trigger the out-of-range banner. The displayed range is the HL range until the unit start dose is re-confirmed.",
    rangeNote: "Displayed range = HL usual range (begin 0.25–0.5). Unit start 10 mcg/kg/min is NOT encoded as typical — see conflict note.",
    warnings: ["Use non-PVC tubing — GTN adsorbs to PVC", "Headache, hypotension, tachycardia", "Neat 1000 mcg/mL: a rate error delivers 5–10× the drug of a 100–200 mcg/mL preparation — independent double-check"],
        minAgeMonths: 1,
        maxAgeMonths: 156,
    ageNote: "Population: infant/child 1 mo and over under 13 yr for this mcg/kg/min range (HL start 0.25-0.5, usual 1-5, max 20); adolescents 13 yr and over are dosed in mcg/min, NOT mcg/kg/min — use the calculator adolescent row. No HL neonatal band. Age is not entered in this tool; verify age before use.",
    reference: "Harriet Lane 24e, Ch.31 (pp.1132–1133); neat preparation: unit practice",
  },

  {
    id: "lidocaine-infusion",
    name: "Lidocaine",
    category: "Antiarrhythmic",
    primaryUnit: "mcg/kg/min",
    alternateUnits: ["mg/kg/hr", "mg/hr"],
    minDose: 20,
    maxDose: 50,
    typicalDose: 20,
    doseStep: 5,
    color: "#1A5276",
    indication: "Ventricular arrhythmias, local anesthetic adjunct, refractory SE",
    vialConc_per_mL: 10,
    vialLabel: "1% solution (10 mg/mL) vial",
    diluent: "NS or D5W",
    standardConcentrations: [
      {
        label: "2 mg/mL — 500 mg in 250 mL D5W",
        totalDrug_mg: 500, totalVolume_mL: 250, concentration_per_mL: 2, unit: "mg",
      },
      {
        label: "4 mg/mL — 1000 mg in 250 mL D5W",
        totalDrug_mg: 1000, totalVolume_mL: 250, concentration_per_mL: 4, unit: "mg",
      },
    ],
    notes: "Loading bolus: 1 mg/kg IV over 2 min before starting infusion. Then 20–50 mcg/kg/min.",
    rangeNote: "HL infusion 20–50 mcg/kg/min; use ≤ 20 in shock, heart failure, hepatic disease or after arrest.",
    warnings: ["CNS toxicity (seizures, tinnitus) at high levels", "Cardiac toxicity — ECG monitoring", "≤ 20 mcg/kg/min in shock / CHF / hepatic disease (HL)"],
        minAgeMonths: 1,
    ageNote: "Population: infant/child/adolescent 1 mo and over (HL maintenance 20-50 mcg/kg/min after a 1 mg/kg load; calculator gate 1 mo). Neonatal use is specialist-only. Age is not entered in this tool; verify age before use.",
    reference: "Harriet Lane 24e, Ch.31 (p.1077) | PALS 2025",
  },

  // ══════════════════════════════════════════════════════════════
  //  DIURETICS & ELECTROLYTES
  // ══════════════════════════════════════════════════════════════
  {
    id: "furosemide-infusion",
    name: "Furosemide",
    category: "Diuretic (Loop)",
    primaryUnit: "mg/kg/hr",
    alternateUnits: ["mcg/kg/min"],
    minDose: 0.05,
    maxDose: 0.4,
    typicalDose: 0.1,
    doseStep: 0.025,
    color: "#117A8B",
    indication: "Fluid overload, oliguria, acute pulmonary edema, refractory edema",
    vialConc_per_mL: 10,
    vialLabel: "10 mg/mL ampoule",
    diluent: "NS",
    standardConcentrations: [
      {
        label: "1 mg/mL — 50 mg in 50 mL NS",
        totalDrug_mg: 50, totalVolume_mL: 50, concentration_per_mL: 1, unit: "mg",
      },
      {
        label: "2 mg/mL — 100 mg in 50 mL NS (concentrated)",
        totalDrug_mg: 100, totalVolume_mL: 50, concentration_per_mL: 2, unit: "mg",
      },
    ],
    rangeNote: "HL: bolus 0.1 mg/kg, then infusion 0.05–0.4 mg/kg/hr.",
    warnings: ["Hypokalemia — replace K+", "Ototoxicity — avoid rapid bolus infusion"],
    minAgeMonths: 1,
    ageNote: "Population: infant/child 1 mo and over (HL 0.05-0.4 mg/kg/hr after a 0.1 mg/kg bolus). No HL neonatal infusion — do not use this range in a neonate. Age is not entered in this tool; verify age before use.",
    reference: "Harriet Lane 24e, Ch.31 (p.1015)",
  },

  {
    id: "magnesium-infusion",
    name: "Magnesium Sulfate",
    category: "Electrolyte / Bronchodilator",
    primaryUnit: "mg/kg/hr",
    alternateUnits: ["mmol/kg/hr", "mmol/hr", "mg/hr"],
    minDose: 5,
    maxDose: 30,
    typicalDose: 10,
    doseStep: 2.5,
    color: "#285E61",
    indication: "Prolonged monitored infusion (severe asthma / hypomagnesaemia) — see HL single-dose note",
    mmolPerMg: 0.0041,
    vialConc_per_mL: 500,
    vialLabel: "50% (500 mg/mL) vial — MUST dilute before use",
    diluent: "NS or D5W",
    standardConcentrations: [
      {
        label: "10 mg/mL — 500 mg in 50 mL NS",
        totalDrug_mg: 500, totalVolume_mL: 50, concentration_per_mL: 10, unit: "mg",
      },
      {
        label: "20 mg/mL — 1000 mg in 50 mL NS (concentrated)",
        totalDrug_mg: 1000, totalVolume_mL: 50, concentration_per_mL: 20, unit: "mg",
      },
    ],
    notes: "⚠️ HL HAS NO CONTINUOUS-INFUSION RANGE. HL asthma dose is a SINGLE dose: 25–75 mg/kg (max 2 g) IV over 20 min — 75 is NOT an hourly rate. Hypomagnesaemia: 25–50 mg/kg/dose q4–6h (max 2 g/dose). Max intermittent rate: 12.5 mg/kg/hr if asymptomatic, 125 mg/kg/hr only in emergent situations. The 5–30 mg/kg/hr range shown is a prolonged-infusion ceiling from the published prolonged-infusion literature (cap ≈30), for monitored use only — if unit practice runs higher, that conflicts with HL and needs a documented local protocol. 1 g MgSO4 ≈ 4.1 mmol Mg²⁺.",
    rangeNote: "Non-HL prolonged-infusion range (cap ≈30 mg/kg/hr); HL figures are single-dose/intermittent only — see note.",
    absoluteCaps: [{ value: 2000, unit: "mg/hr", label: "2 g/hr — HL maximum single dose; specialist review above this rate" }],
    warnings: [
      "Monitor reflexes, RR, BP — respiratory depression at toxic levels > 4 mmol/L",
      "⚠️ 50% vial VERY CONCENTRATED — always dilute before infusion",
      "Calcium gluconate antidote — keep at bedside",
    ],
    ageNote: "Population: HL has NO continuous-infusion range at any age — the HL asthma figure is a single child dose 25-75 mg/kg (max 2 g) over 20 min. This prolonged-infusion range is a published-review/specialist figure with no verified age band. Age is not entered in this tool; specialist use only.",
    reference: "Harriet Lane 24e, Ch.31 (pp.1090–1091) + unit sheet (asthma single 50 mg/kg; hypomagnesaemia 25–50 mg/kg q6h, max 2 g) single-dose limits; prolonged-infusion cap: published review (PMC11584261)",
  },

  // ══════════════════════════════════════════════════════════════
  //  NMBDs (ICU INFUSIONS)
  // ══════════════════════════════════════════════════════════════
  {
    id: "atracurium-infusion",
    name: "Atracurium",
    category: "NMBD (ICU Paralysis)",
    primaryUnit: "mcg/kg/min",
    alternateUnits: ["mcg/kg/hr"],
    minDose: 3,
    maxDose: 15,
    typicalDose: 7,
    doseStep: 0.5,
    color: "#7B2D8E",
    indication: "ICU mechanical ventilation, ARDS, multi-organ failure (Hofmann elimination)",
    vialConc_per_mL: 2,
    vialLabel: "LOCAL vial 2 mg/mL (10 mg/5 mL) — standard presentations elsewhere are 10 mg/mL: CHECK the vial and enter its strength in Step 4",
    diluent: "NS",
    standardConcentrations: [
      {
        label: "0.5 mg/mL — 25 mg (12.5 mL vial) in 50 mL NS",
        totalDrug_mg: 25, totalVolume_mL: 50, concentration_per_mL: 0.5, unit: "mg",
      },
      {
        label: "1 mg/mL — 50 mg (25 mL vial) in 50 mL NS",
        totalDrug_mg: 50, totalVolume_mL: 50, concentration_per_mL: 1, unit: "mg",
      },
      {
        label: "1 mg/mL — 100 mg (50 mL vial) in 100 mL NS",
        totalDrug_mg: 100, totalVolume_mL: 100, concentration_per_mL: 1, unit: "mg",
      },
    ],
    notes: "TOF target: 0–1/4 twitches. Hofmann elimination — safe in renal AND hepatic failure.",
    warnings: [
      "MANDATORY deep sedation (RASS −4/−5) before and during paralysis",
      "No analgesic effect — ensure adequate analgesia",
      "Histamine release — inject boluses slowly",
    ],
        minAgeMonths: 0,
    ageNote: "Population: neonate/infant/child/adolescent, all ages by anaesthesia/PICU consensus (calculator row 5-10 mcg/kg/min; no HL/Nelson infusion range). Titrate by TOF. Age is not entered in this tool.",
    reference: "No HL/Nelson infusion range — anaesthesia/PICU consensus; verify local protocol",
  },

  {
    id: "cisatracurium-infusion",
    name: "Cisatracurium",
    category: "NMBD (ICU Paralysis)",
    primaryUnit: "mcg/kg/min",
    alternateUnits: ["mcg/kg/hr"],
    minDose: 0.5,
    maxDose: 5,
    typicalDose: 1.5,
    doseStep: 0.25,
    color: "#6B1E7E",
    indication: "ARDS / ICU paralysis — minimal histamine release (specialist protocol)",
    vialConc_per_mL: 2,
    vialLabel: "2 mg/mL vial (20 mg/10 mL or 40 mg/20 mL)",
    diluent: "NS",
    standardConcentrations: [
      {
        label: "0.4 mg/mL — 20 mg in 50 mL NS",
        totalDrug_mg: 20, totalVolume_mL: 50, concentration_per_mL: 0.4, unit: "mg",
      },
      {
        label: "0.8 mg/mL — 40 mg in 50 mL NS (concentrated)",
        totalDrug_mg: 40, totalVolume_mL: 50, concentration_per_mL: 0.8, unit: "mg",
      },
    ],
    notes: "No HL monograph; Nelson lists bolus dosing/context only, no ICU infusion range. (The adult regimen in the literature was a fixed mg/hr dose, not a paediatric mcg/kg/min rate — do not convert it by weight.) Less laudanosine than atracurium.",
    warnings: ["RASS −4/−5 mandatory before paralysis", "NOT for RSI — onset 3–5 min"],
        minAgeMonths: 0,
    ageNote: "Population: neonate/infant/child/adolescent, all ages by PICU/anaesthesia consensus (0.5-5 mcg/kg/min; no HL monograph, Nelson bolus/context only). Titrate by TOF. Age is not entered in this tool.",
    reference: "No HL/Nelson infusion range — PICU/anaesthesia consensus; verify local protocol",
  },

  {
    id: "rocuronium-infusion",
    name: "Rocuronium",
    category: "NMBD (ICU Paralysis)",
    primaryUnit: "mcg/kg/min",
    alternateUnits: ["mcg/kg/hr"],
    minDose: 4,
    maxDose: 16,
    typicalDose: 7,
    doseStep: 0.5,
    color: "#5D1F85",
    indication: "ICU paralysis for ARDS, ICP management, refractory bronchospasm",
    vialConc_per_mL: 10,
    vialLabel: "10 mg/mL vial (50 mg/5 mL or 100 mg/10 mL) — HL presentation; CHECK vial",
    diluent: "NS",
    standardConcentrations: [
      {
        label: "1 mg/mL — 50 mg in 50 mL NS",
        totalDrug_mg: 50, totalVolume_mL: 50, concentration_per_mL: 1, unit: "mg",
      },
      {
        label: "2 mg/mL — 100 mg in 50 mL NS",
        totalDrug_mg: 100, totalVolume_mL: 50, concentration_per_mL: 2, unit: "mg",
      },
      {
        label: "1 mg/mL — 100 mg in 100 mL NS",
        totalDrug_mg: 100, totalVolume_mL: 100, concentration_per_mL: 1, unit: "mg",
      },
    ],
    notes: "HL: child infusion start 7–12 mcg/kg/min; adolescent/adult 10–12 (range 4–16). Reversible with sugammadex (dose per indication).",
    rangeNote: "Displayed range spans the HL child/adolescent infusion range; typical = HL child start floor.",
    warnings: ["Have sugammadex at bedside", "Deep sedation mandatory before paralysis"],
        minAgeMonths: 3,
    ageNote: "Population: child/adolescent 3 mo and over (HL maintenance infusion child 3 mo-14 yr start 7-12, adolescent/adult 10-12 mcg/kg/min, range 4-16; calculator gate 3 mo). No HL neonatal infusion band. Age is not entered in this tool; verify age before use.",
    reference: "Harriet Lane 24e, Ch.31 (p.1210) | PALS 2025",
  },

  {
    id: "vecuronium-infusion",
    name: "Vecuronium",
    category: "NMBD (ICU Paralysis)",
    primaryUnit: "mcg/kg/min",
    alternateUnits: ["mcg/kg/hr"],
    minDose: 1,
    maxDose: 2.5,
    typicalDose: 1.5,
    doseStep: 0.1,
    color: "#4A1580",
    indication: "ICU neuromuscular blockade — no histamine release, cardiovascular stability",
    vialConc_per_mL: 2,
    vialLabel: "Powder 10/20 mg vial (HL) — reconstitute per vial instructions; recipe assumes 2 mg/mL after reconstitution: CHECK",
    diluent: "NS",
    standardConcentrations: [
      {
        label: "0.1 mg/mL — 5 mg (2.5 mL) in 50 mL NS",
        totalDrug_mg: 5, totalVolume_mL: 50, concentration_per_mL: 0.1, unit: "mg",
      },
      {
        label: "0.2 mg/mL — 10 mg (5 mL) in 50 mL NS",
        totalDrug_mg: 10, totalVolume_mL: 50, concentration_per_mL: 0.2, unit: "mg",
      },
      {
        label: "0.4 mg/mL — 20 mg (10 mL) in 50 mL NS",
        totalDrug_mg: 20, totalVolume_mL: 50, concentration_per_mL: 0.4, unit: "mg",
      },
    ],
    notes: "HL age bands: infant over 7 wk to 1 yr infusion 0.06-0.09 mg/kg/hr (= 1-1.5 mcg/kg/min); over 1 yr to adult 0.09-0.15 mg/kg/hr (= 1.5-2.5 mcg/kg/min) (Harriet Lane 24e p.1271). Onset 2-3 min. TOF monitoring mandatory. Active metabolite accumulates in renal failure — use atracurium/cisatracurium instead.",
    warnings: ["Active 3-OH metabolite accumulates in renal failure → prolonged block", "Deep sedation mandatory"],
    rangeNote: "HL infusion by age: infants (>7 wk–1 yr) 0.06–0.09 mg/kg/hr = 1–1.5 mcg/kg/min; over 1 yr 0.09–0.15 mg/kg/hr = 1.5–2.5 mcg/kg/min. Displayed range spans both age bands — use the band for this child.",
    minAgeMonths: 1.75,
    ageNote: "Population bands differ (HL): infant over 7 wk to 1 yr 1-1.5 mcg/kg/min (0.06-0.09 mg/kg/hr); over 1 yr to adult 1.5-2.5 mcg/kg/min (0.09-0.15 mg/kg/hr). No HL neonatal infusion (neonate figure is intermittent bolus). Age is not entered in this tool; use the band for this child.",
    reference: "Harriet Lane 24e, Ch.31 (p.1271)",
  },

  // ══════════════════════════════════════════════════════════════
  //  ANTICOAGULATION
  // ══════════════════════════════════════════════════════════════
  {
    id: "heparin",
    name: "Heparin (UFH)",
    category: "Anticoagulant",
    primaryUnit: "units/kg/hr",
    alternateUnits: ["units/hr"],
    minDose: 10,
    maxDose: 40,
    typicalDose: 20,
    doseStep: 2,
    color: "#5D6D7E",
    indication: "DVT/PE treatment, ECMO anticoagulation, line patency, catheter thrombosis",
    vialConc_per_mL: 1000,
    vialUnit: "units",
    vialLabel: "1000 units/mL vial — CHECK vial strength (other strengths exist)",
    diluent: "NS",
    standardConcentrations: [
      {
        label: "100 units/mL — 5000 units in 50 mL NS",
        totalDrug_mg: 5000, totalVolume_mL: 50, concentration_per_mL: 100, unit: "units",
      },
      {
        label: "50 units/mL — 2500 units in 50 mL NS (low-dose)",
        totalDrug_mg: 2500, totalVolume_mL: 50, concentration_per_mL: 50, unit: "units",
      },
    ],
    notes: "HL: loading 75 units/kg (MAX 8000 units; omit if stroke/bleeding risk), initial infusion 28 units/kg/hr if <1 yr, 20 units/kg/hr if 1–18 yr (max initial 1650 units/hr). Goal anti-Xa 0.3–0.7 units/mL; aPTT target is reagent-specific — use your laboratory range, not a universal seconds figure.",
    absoluteCaps: [{ value: 1650, unit: "units/hr", label: "1650 units/hr maximum INITIAL rate (HL) — higher only on specialist/haematology advice" }],
    warnings: [
      "Anti-Xa goal 0.3–0.7 units/mL (HL); aPTT target is reagent-specific",
      "HIT — check platelets every 2–3 days",
    ],
        minAgeMonths: 0,
    ageNote: "Population bands differ (HL initial maintenance): under 1 yr 28 units/kg/hr; 1-18 yr 20 units/kg/hr (max initial 1650 units/hr), after a 75 units/kg load (max 8000 units). Age is not entered in this tool; use the band for this child.",
    reference: "Harriet Lane 24e, Ch.31 (p.1026)",
  },

  // ══════════════════════════════════════════════════════════════
  //  HORMONES
  // ══════════════════════════════════════════════════════════════
  {
    id: "insulin",
    name: "Insulin (Regular)",
    category: "Hormone",
    primaryUnit: "units/kg/hr",
    alternateUnits: ["units/hr"],
    minDose: 0.01,
    maxDose: 0.2,
    typicalDose: 0.1,
    doseStep: 0.01,
    color: "#1E8449",
    indication: "Hyperglycemia, DKA (after fluid resuscitation), hyperkalemia (transcellular shift)",
    vialConc_per_mL: 100,
    vialUnit: "units",
    vialLabel: "100 units/mL vial (Actrapid / Humulin R)",
    diluent: "NS",
    standardConcentrations: [
      {
        label: "0.5 units/mL — 25 units in 50 mL NS",
        totalDrug_mg: 25, totalVolume_mL: 50, concentration_per_mL: 0.5, unit: "units",
      },
      {
        label: "1 unit/mL — 50 units in 50 mL NS (concentrated)",
        totalDrug_mg: 50, totalVolume_mL: 50, concentration_per_mL: 1, unit: "units",
      },
    ],
    notes: "HL DKA: 0.1 units/kg/hr (consider 0.05 if <2 yr), after fluid resuscitation. Prime/flush tubing per HL/local protocol (insulin adsorbs to plastic). Rates above 0.1 are not standard DKA care — specialist decision. Do NOT start until K⁺ is safe per protocol.",
    rangeNote: "Typical = HL standard DKA rate; max 0.2 is twice that (non-DKA/specialist use).",
    warnings: [
      "Hypoglycemia — check glucose hourly",
      "DKA: withhold if K⁺ < 3.5 mEq/L until repleted",
    ],
        minAgeMonths: 1,
    ageNote: "Population: infant/child/adolescent 1 mo and over, DKA protocol (HL/ISPAD 0.05-0.1 units/kg/hr; consider 0.05 under 2 yr; calculator gate 1 mo). Neonatal insulin infusion is specialist-only. Age is not entered in this tool; verify age before use.",
    reference: "Harriet Lane 24e, Ch.10 DKA (p.125) | ISPAD DKA guidance",
  },

  // ══════════════════════════════════════════════════════════════
  //  ADDED 2026-11-01 — audit of 478 calculator drugs vs infusion list
  //  Doses verified: CHEO / Queensland / ANMF / S4S monographs
  // ══════════════════════════════════════════════════════════════
  {
    id: "alprostadil",
    name: "Alprostadil (PGE1)",
    category: "Prostaglandin",
    primaryUnit: "ng/kg/min",
    alternateUnits: ["mcg/kg/min"],
    minDose: 5,
    maxDose: 100,
    typicalDose: 10,
    doseStep: 5,
    color: "#E67E22",
    indication: "Duct-dependent congenital heart disease — maintain ductus arteriosus patency until surgery",
    vialConc_per_mL: 0.5,
    vialLabel: "500 mcg/mL ampoule (Prostin VR)",
    diluent: "NS or D5W",
    standardConcentrations: [
      {
        label: "1 mcg/mL — 20 mcg in 20 mL (20 mL syringe) — unit standard",
        totalDrug_mg: 20, totalVolume_mL: 20, concentration_per_mL: 1, unit: "mcg", sourceLabel: "Unit practice",
      },
      {
        label: "5 mcg/mL — 250 mcg in 50 mL",
        totalDrug_mg: 250, totalVolume_mL: 50, concentration_per_mL: 5, unit: "mcg",
      },
      {
        label: "10 mcg/mL — 500 mcg in 50 mL",
        totalDrug_mg: 500, totalVolume_mL: 50, concentration_per_mL: 10, unit: "mcg",
      },
      {
        label: "60 mcg/kg in 50 mL (weight-based) — 1 mL/hr = 20 ng/kg/min",
        totalDrug_mg: -1, totalVolume_mL: 50, concentration_per_mL: -1, unit: "mcg",
        weightBasedPerKg: 60, weightBasedUnit: "mcg",
      },
    ],
    notes: "Unit practice: 20 mcg in 20 mL (1 mcg/mL), start 10 ng/kg/min, lowest effective dose. ⚠️ AUTHORITY CONFLICT — decision needed: HL initial dose is 50–100 ng/kg/min (advance to 200 if needed; usual range 10–400), Nelson table range is 0.01–0.2 mcg/kg/min (10–200 ng/kg/min), while ANMF/unit practice starts at 10 (maintenance 3–20, max 50, rarely 100). Displayed range 5–100 with typical 10 follows unit/ANMF practice and labels the HL figures here; it is not silently presented as the HL range. Draw-up from a 500 mcg/mL ampoule is a tiny volume — use stepwise dilution/pharmacy preparation per local protocol. Effect is lost within minutes of stopping.",
    rangeNote: "Unit/ANMF start 10 ng/kg/min; HL initial 50–100 ng/kg/min — see conflict note.",
    warnings: [
      "APNEA — commonest in the first hour and in babies < 2 kg; have airway/ventilation ready",
      "NEVER interrupt the infusion — very short half-life, ductus can close",
      "Dedicated line preferred; hypotension, fever and flushing are dose-related",
    ],
    minAgeMonths: 0,
    maxAgeMonths: 1,
    ageNote: "Population: neonate only (duct-dependent lesion; unit/ANMF start 10 ng/kg/min, HL initial 50-100 ng/kg/min — see conflict note). Age is not entered in this tool; do not use outside the neonatal period without specialist direction.",
    reference: "ANMF Alprostadil monograph + unit practice (start 10 ng/kg/min); HL Ch.31 (p.850) initial 50–100 ng/kg/min — see conflict note",
  },
  {
    id: "esmolol",
    name: "Esmolol",
    category: "Antiarrhythmic",
    primaryUnit: "mcg/kg/min",
    minDose: 25,
    maxDose: 500,
    typicalDose: 100,
    doseStep: 25,
    color: "#8E44AD",
    indication: "SVT, post-operative hypertension, hypercyanotic spells (cardiology advice)",
    vialConc_per_mL: 10,
    vialLabel: "10 mg/mL ampoule (Brevibloc 100 mg/10 mL)",
    diluent: "Undiluted, or NS / D5W",
    standardConcentrations: [
      {
        label: "Undiluted 10 mg/mL — 500 mg in 50 mL",
        totalDrug_mg: 500, totalVolume_mL: 50, concentration_per_mL: 10, unit: "mg", undiluted: true,
      },
      {
        label: "20 mg/mL — PREMIXED bag 2000 mg/100 mL only (do NOT compound from 10 mg/mL ampoules)",
        totalDrug_mg: 2000, totalVolume_mL: 100, concentration_per_mL: 20, unit: "mg", undiluted: true,
      },
    ],
    notes: "Optional loading dose 100–500 mcg/kg IV over 1–2 min. Titrate in 25–50 mcg/kg/min steps every ≥5 min. Usual maintenance 50–200 mcg/kg/min; doses above 200 mcg/kg/min only with paediatric cardiology advice. Ultra-short acting (half-life ~9 min).",
    warnings: [
      "Central line preferred — vesicant at 10 mg/mL",
      "Hypotension and bradycardia; avoid in decompensated heart failure and bronchospasm",
      "Use only on paediatric cardiology recommendation",
    ],
    rangeNote: "HL: post-op hypertension maintenance 50–250 mcg/kg/min; higher rates reported in cardiac surgery/SVT protocols — specialist only.",
        minAgeMonths: 1,
    ageNote: "Population: child/adolescent figure with a deliberate 1 mo gate in the calculator/formulary rows (HL limited data; usual maintenance 50-200 mcg/kg/min, above 200 only with paediatric cardiology advice). Neonatal use is specialist-only. Age is not entered in this tool; verify age before use.",
    reference: "Harriet Lane 24e, Ch.31 (pp.988–989) | ANMF Esmolol",
  },
  {
    id: "phenylephrine",
    name: "Phenylephrine",
    category: "Inotrope / Vasopressor",
    primaryUnit: "mcg/kg/min",
    alternateUnits: ["mcg/min", "mg/hr"],
    minDose: 0.1,
    maxDose: 5,
    typicalDose: 0.25,
    doseStep: 0.1,
    color: "#2E86C1",
    indication: "Hypotension with preserved contractility, hypercyanotic (Tet) spells, peri-arrest vasoplegia",
    vialConc_per_mL: 10,
    vialLabel: "10 mg/mL ampoule",
    diluent: "NS or D5W",
    standardConcentrations: [
      {
        label: "40 mcg/mL — 2 mg in 50 mL",
        totalDrug_mg: 2, totalVolume_mL: 50, concentration_per_mL: 0.04, unit: "mg",
      },
      {
        label: "80 mcg/mL — 4 mg in 50 mL (concentrated)",
        totalDrug_mg: 4, totalVolume_mL: 50, concentration_per_mL: 0.08, unit: "mg",
      },
      {
        label: "20 mcg/mL — 1 mg in 50 mL (dilute)",
        totalDrug_mg: 1, totalVolume_mL: 50, concentration_per_mL: 0.02, unit: "mg",
      },
    ],
    notes: "HL bolus: 5–20 mcg/kg IV (initial max 500 mcg). Drip start 0.1–0.5 mcg/kg/min; rates toward 5 are for severe hypotension only (HL Ch.1). Pure alpha-agonist — raises afterload without inotropy. If the pump rate looks impractical, select a more concentrated preparation rather than accepting a very high mL/hr.",
    rangeNote: "HL drip start 0.1–0.5; max 5 = severe cases only.", 
    warnings: [
      "Reflex bradycardia can occur",
      "Central line preferred for infusion; extravasation causes tissue necrosis",
    ],
    ageNote: "Population: HL child drip figure (start 0.1-0.5 mcg/kg/min; rates toward 5 are severe-hypotension only) — no HL neonatal/infant band stated; infant/neonatal use is specialist-only. Age is not entered in this tool; verify age before use.",
    reference: "Harriet Lane 24e, Ch.31 (p.1164)",
  },
  {
    id: "isoproterenol",
    name: "Isoproterenol",
    category: "Inotrope / Vasopressor",
    primaryUnit: "mcg/kg/min",
    alternateUnits: ["mcg/min"],
    minDose: 0.05,
    maxDose: 2,
    typicalDose: 0.1,
    doseStep: 0.05,
    color: "#C0392B",
    indication: "Complete heart block / bradycardia unresponsive to atropine and pacing (post-cardiac surgery), refractory bronchospasm (rare)",
    vialConc_per_mL: 0.2,
    vialLabel: "0.2 mg/mL ampoule (Isuprel 1 mg/5 mL)",
    diluent: "NS or D5W",
    standardConcentrations: [
      {
        label: "20 mcg/mL — 1 mg in 50 mL",
        totalDrug_mg: 1, totalVolume_mL: 50, concentration_per_mL: 0.02, unit: "mg",
      },
      {
        label: "40 mcg/mL — 2 mg in 50 mL",
        totalDrug_mg: 2, totalVolume_mL: 50, concentration_per_mL: 0.04, unit: "mg",
      },
    ],
    notes: "Start 0.05–0.1 mcg/kg/min and titrate to heart rate/perfusion. Pure beta-agonist — chronotropy at the cost of myocardial oxygen demand; bridge to pacing in complete heart block.",
    warnings: [
      "Arrhythmias and myocardial ischemia — continuous ECG essential",
      "Hypotension from beta-2 vasodilation at higher doses",
    ],
    rangeNote: "HL range 0.05–2 mcg/kg/min (max 2).",
    minAgeMonths: 0,
    maxAgeMonths: 216,
    maxAgeExclusive: true,
    ageNote: "Population: HL neonate-child under 18 yr 0.05-2 mcg/kg/min (adult units are mcg/min, not per kg). Age is not entered in this tool; verify age before use.",
    reference: "Harriet Lane 24e, Ch.31 (p.1052) | PALS 2025",
  },
  {
    id: "calcium-chloride-infusion",
    name: "Calcium Chloride",
    category: "Electrolyte",
    primaryUnit: "mg/kg/hr",
    alternateUnits: ["mmol/kg/hr", "mg/hr"],
    minDose: 5,
    maxDose: 20,
    typicalDose: 10,
    doseStep: 2.5,
    color: "#B7791F",
    indication: "Post-operative hypocalcaemia (unit practice); HL infusion use is arrest / calcium-channel-blocker toxicity",
    mmolPerMg: 0.0068,
    vialConc_per_mL: 100,
    vialLabel: "10% calcium chloride 100 mg/mL (1 g/10 mL) — HL presentation; CHECK vial",
    diluent: "NS or D5W",
    standardConcentrations: [
      {
        label: "40 mg/mL — 2000 mg in 50 mL syringe (unit practice)",
        totalDrug_mg: 2000, totalVolume_mL: 50, concentration_per_mL: 40, unit: "mg", sourceLabel: "Unit practice",
      },
      {
        label: "20 mg/mL — 1000 mg in 50 mL syringe (HL maximum concentration)",
        totalDrug_mg: 1000, totalVolume_mL: 50, concentration_per_mL: 20, unit: "mg",
      },
    ],
    notes: "⚠️ UNIT-PRACTICE CONFLICT — decision needed: unit practice is 2000 mg in 50 mL (40 mg/mL) at 10 mg/kg/hr. HL maximum infusion concentration is 20 mg/mL, and the HL infusion indication is cardiac arrest / calcium-channel-blocker toxicity after an effective bolus (20–50 mg/kg/hr, max rate 45–90 mg/kg/hr) — not routine electrolyte replacement. The unit concentration is twice the HL maximum. Monitor ionised calcium; central line preferred. (Unit sheet bolus: 20 mg/kg, max 2000 mg/dose — HL bolus max is 1000 mg/dose; another figure to reconcile locally.)",
    rangeNote: "Displayed 5–20 mg/kg/hr with typical 10 follows unit practice for post-op replacement; HL toxicity-infusion range (20–50) is a different indication — see conflict note.",
    warnings: [
      "Extravasation causes tissue necrosis — central line preferred, never IM/SC (HL)",
      "Monitor ionised calcium, ECG and BP; rapid infusion causes bradycardia/arrhythmia",
      "Do not mix with bicarbonate/phosphate; in neonates on ceftriaxone, flush/sequence lines per HL",
      "Potentiates digoxin; caution in renal impairment",
    ],
    ageNote: "Population: unit-practice preparation/rate (40 mg/mL at 10 mg/kg/hr) — HL infusion indication is cardiac arrest / calcium-channel-blocker toxicity after an effective bolus, with a lower maximum concentration; no HL age band for this unit rate. Specialist/unit-protocol use only. Age is not entered in this tool.",
    reference: "Harriet Lane 24e, Ch.31 (p.897) limits/indication; 40 mg/mL preparation + 10 mg/kg/hr: unit practice",
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// UNITS-AWARE ENGINE (audit 2026-12-12 F1/F2/F3/F9/F10/F11)
//
// Canonical base amounts: mass = mg, biological = units, electrolyte = mmol.
// Every stored preparation declares its unit (mcg/mg/units/mmol); the engine
// normalises through that declaration — a mcg/mL concentration can never be
// silently treated as mg/mL again (the alprostadil/fentanyl 1000x bugs).
// calculateInfusionRate keeps its legacy signature: its concentration
// argument is a BASE concentration (mg/mL, units/mL or mmol/mL) as returned
// by computeRecipe().finalConc_per_mL / prepBaseConcentration().
// ─────────────────────────────────────────────────────────────────────────────

export interface ConvertOptions {
  /** mmol per mg of salt — required to convert between mass and mmol units. */
  mmolPerMg?: number;
}

type DoseFamily = "mass" | "units" | "mmol" | "volume";

function doseFamily(unit: InfusionUnit): DoseFamily {
  if (unit.startsWith("units")) return "units";
  if (unit.startsWith("mmol")) return "mmol";
  if (unit.startsWith("mL")) return "volume";
  return "mass";
}

/** Amount in `unit` -> canonical base amount (mg / units / mmol). */
export function amountToBase(value: number, unit: ConcentrationUnit): number {
  switch (unit) {
    case "mcg": return value / 1000;
    case "mg": return value;
    case "units": return value;
    case "mmol": return value;
  }
}

function trimNum(v: number, maxDp = 3): string {
  if (!isFinite(v)) return "—";
  // A small nonzero amount/concentration must never display as "0"
  // (reaudit-loop4 Misleading 4 class): keep significant figures.
  if (v !== 0 && Math.abs(v) < Math.pow(10, -maxDp)) return String(Number(v.toPrecision(3)));
  const r = Number(v.toFixed(maxDp));
  return r.toLocaleString("en-US", { maximumFractionDigits: maxDp });
}

/** Human-readable total amount from a base amount in the given family. */
export function formatAmount(baseAmount: number, unit: ConcentrationUnit): string {
  if (unit === "units") return `${trimNum(baseAmount, baseAmount >= 100 ? 0 : 2)} units`;
  if (unit === "mmol") return `${trimNum(baseAmount)} mmol`;
  // mass base is mg
  if (baseAmount > 0 && baseAmount < 1) return `${trimNum(baseAmount * 1000, 1)} mcg`;
  return `${trimNum(baseAmount, baseAmount >= 100 ? 0 : 2)} mg`;
}

/**
 * Human-readable concentration from a BASE concentration (mg/mL, units/mL
 * or mmol/mL). Units-drugs are always shown in units/mL — never mcg/mL (F9).
 */
export function formatConcentration(basePerML: number, unit: ConcentrationUnit): string {
  if (!(basePerML > 0) || !isFinite(basePerML)) return "—";
  if (unit === "units") return `${trimNum(basePerML, 4)} units/mL`;
  if (unit === "mmol") return `${trimNum(basePerML, 4)} mmol/mL`;
  if (basePerML < 1) {
    const mcg = basePerML * 1000;
    return `${trimNum(mcg, mcg < 10 ? 2 : 0)} mcg/mL`;
  }
  return `${trimNum(basePerML, 3)} mg/mL`;
}

/**
 * Base concentration (mg/mL or units/mL) of a stored preparation,
 * honouring its declared unit. Weight-based preparations need weightKg.
 * Returns 0 when it cannot be determined.
 */
export function prepBaseConcentration(
  drug: InfusionDrug,
  concIdx: number,
  weightKg: number,
): { basePerML: number; unit: ConcentrationUnit } {
  const c = drug.standardConcentrations[concIdx];
  if (!c) return { basePerML: 0, unit: "mg" };
  if (c.totalDrug_mg === -1) {
    const perKg = c.weightBasedPerKg ?? parseFloat(c.label.split(" ")[0]);
    const perKgUnit = c.weightBasedUnit ?? c.unit;
    if (!(perKg > 0) || !(weightKg > 0) || !(c.totalVolume_mL > 0)) {
      return { basePerML: 0, unit: c.unit };
    }
    return {
      basePerML: amountToBase(perKg * weightKg, perKgUnit) / c.totalVolume_mL,
      unit: c.unit,
    };
  }
  return { basePerML: amountToBase(c.concentration_per_mL, c.unit), unit: c.unit };
}

export interface RecipeResult {
  drugML: number;
  diluentML: number;
  syringeML: number;
  totalAmountStr: string;    // e.g. "50 mg" or "5000 units" or "500 mcg"
  finalConcStr: string;      // e.g. "1 mg/mL" or "100 mcg/mL" or "100 units/mL"
  finalConc_per_mL: number;  // BASE concentration (mg/mL or units/mL)
  concentrationUnit: ConcentrationUnit;
  /** True when the requested container volume differs from the labelled
   *  preparation volume — the recipe has been rescaled (same concentration,
   *  different total). Callers MUST surface this; never silent (F11). */
  rescaled: boolean;
  sourceVolumeML: number;
  undiluted: boolean;
  vialConcUsed: number;
  vialUnit: ConcentrationUnit;
  isValid: boolean;
  tooConcentrated: boolean;  // drugML > syringeML
  tooSmall: boolean;         // drugML < 0.05 mL (impractical)
}

/**
 * Preparation recipe for a chosen container volume.
 * `vialConcOverride` is the ACTUAL vial strength in hand, in the vial unit
 * (mg/mL or units/mL) — recipes are amount-first, draw-up mL second (F8).
 */
export function computeRecipe(
  drug: InfusionDrug,
  concIdx: number,
  weightKg: number,
  syringeML: number,
  vialConcOverride?: number,
): RecipeResult | null {
  const stdConc = drug.standardConcentrations[concIdx];
  if (!stdConc || !(syringeML > 0)) return null;

  const vialUnit: ConcentrationUnit =
    stdConc.vialUnit ?? drug.vialUnit ?? (stdConc.unit === "units" ? "units" : "mg");
  const vialConc =
    vialConcOverride !== undefined && vialConcOverride > 0
      ? vialConcOverride
      : stdConc.vialConc_per_mL ?? drug.vialConc_per_mL;
  if (!(vialConc > 0)) return null;

  const { basePerML: finalConc, unit } = prepBaseConcentration(drug, concIdx, weightKg);
  if (!(finalConc > 0)) return null;

  const totalAmount = finalConc * syringeML; // base amount (mg or units)
  const undiluted = !!stdConc.undiluted;
  const vialBasePerML = amountToBase(vialConc, vialUnit);
  const drugML = undiluted ? syringeML : totalAmount / vialBasePerML;
  const diluentML = syringeML - drugML;
  const isValid =
    drugML > 0 && diluentML >= -1e-9 && isFinite(drugML) && isFinite(diluentML);

  return {
    drugML,
    diluentML: Math.max(0, diluentML),
    syringeML,
    totalAmountStr: formatAmount(totalAmount, unit),
    finalConcStr: formatConcentration(finalConc, unit),
    finalConc_per_mL: finalConc,
    concentrationUnit: unit,
    rescaled: syringeML !== stdConc.totalVolume_mL,
    sourceVolumeML: stdConc.totalVolume_mL,
    undiluted,
    vialConcUsed: vialConc,
    vialUnit,
    isValid,
    tooConcentrated: drugML > syringeML + 1e-9,
    tooSmall: !undiluted && drugML < 0.05 && isValid,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// INFUSION RATE CALCULATION ENGINE
// concentration_per_mL is a BASE concentration (mg/mL, units/mL, mmol/mL).
// mmol dose units against a mg/mL concentration need opts.mmolPerMg.
// ─────────────────────────────────────────────────────────────────────────────

export function calculateInfusionRate(
  desiredDose: number,
  doseUnit: InfusionUnit,
  weight_kg: number,
  concentration_per_mL: number,
  opts?: ConvertOptions,
): number {
  if (!(desiredDose > 0) || !(concentration_per_mL > 0) || !isFinite(desiredDose)) return 0;
  const perKg = doseUnit.includes("/kg/");
  if (perKg && !(weight_kg > 0)) return 0;
  const w = weight_kg;

  switch (doseUnit) {
    case "ng/kg/min":
      return (desiredDose * w * 60) / 1_000_000 / concentration_per_mL;
    case "mcg/kg/min":
      return (desiredDose * w * 60) / (1000 * concentration_per_mL);
    case "mcg/kg/hr":
      return (desiredDose * w) / (1000 * concentration_per_mL);
    case "mg/kg/min":
      return (desiredDose * w * 60) / concentration_per_mL;
    case "mg/kg/hr":
      return (desiredDose * w) / concentration_per_mL;
    case "units/kg/hr":
      return (desiredDose * w) / concentration_per_mL;
    case "units/kg/min":
      return (desiredDose * w * 60) / concentration_per_mL;
    case "units/min":
      return (desiredDose * 60) / concentration_per_mL;
    case "units/hr":
      return desiredDose / concentration_per_mL;
    case "mcg/min":
      return (desiredDose * 60) / (1000 * concentration_per_mL);
    case "mcg/hr":
      return desiredDose / (1000 * concentration_per_mL);
    case "mg/hr":
      return desiredDose / concentration_per_mL;
    case "mmol/hr":
    case "mmol/kg/hr": {
      const mmolPerHr = doseUnit === "mmol/hr" ? desiredDose : desiredDose * w;
      // Concentration may be mmol/mL (no factor) or mg/mL (needs mmolPerMg).
      const mmolPerML = opts?.mmolPerMg
        ? concentration_per_mL * opts.mmolPerMg
        : concentration_per_mL;
      return mmolPerHr / mmolPerML;
    }
    case "mL/kg/hr":
      return desiredDose * w;
    default:
      return 0;
  }
}

/**
 * Typed-concentration rate: concentration given in its declared unit
 * (e.g. 1 mcg/mL alprostadil, 0.4 units/mL vasopressin). This is the
 * end-to-end typed path the UI uses (F1/F2).
 */
export function calculateInfusionRateTyped(
  desiredDose: number,
  doseUnit: InfusionUnit,
  weight_kg: number,
  concentrationValue: number,
  concentrationUnit: ConcentrationUnit,
  opts?: ConvertOptions,
): number {
  return calculateInfusionRate(
    desiredDose,
    doseUnit,
    weight_kg,
    amountToBase(concentrationValue, concentrationUnit),
    opts,
  );
}

export function ruleOf6Concentration(
  multiplier: number,
  weight_kg: number,
  volume_mL: number,
): number {
  return (multiplier * weight_kg) / volume_mL;
}

export function formatRate(rate: number): string {
  if (rate <= 0 || !isFinite(rate)) return "—";
  if (rate < 0.001) return String(Number(rate.toPrecision(3))) + " mL/hr"; // never "0.000"
  if (rate < 1) return rate.toFixed(3) + " mL/hr";
  if (rate < 10) return rate.toFixed(2) + " mL/hr";
  return rate.toFixed(1) + " mL/hr";
}

// ─────────────────────────────────────────────────────────────────────────────
// DOSE-UNIT CONVERSION (F3/F10) — switching units converts the NUMBER.
// Canonical form: total amount per hour in mg / units / mmol.
// Returns NaN for impossible conversions (mass<->units, mmol without a
// factor, per-kg without a weight) so callers can refuse the switch.
// ─────────────────────────────────────────────────────────────────────────────

function toCanonicalPerHr(
  dose: number,
  unit: InfusionUnit,
  weightKg: number,
  opts?: ConvertOptions,
): number {
  const perKg = unit.includes("/kg/");
  if (perKg && !(weightKg > 0)) return NaN;
  const w = perKg ? weightKg : 1;
  switch (unit) {
    case "ng/kg/min": return (dose * w * 60) / 1_000_000; // mg/hr
    case "mcg/kg/min": return (dose * w * 60) / 1000;
    case "mcg/kg/hr": return (dose * w) / 1000;
    case "mg/kg/min": return dose * w * 60;
    case "mg/kg/hr": return dose * w;
    case "mcg/min": return (dose * 60) / 1000;
    case "mcg/hr": return dose / 1000;
    case "mg/hr": return dose;
    case "units/kg/min": return dose * w * 60;
    case "units/kg/hr": return dose * w;
    case "units/min": return dose * 60;
    case "units/hr": return dose;
    case "mmol/kg/hr": return dose * w; // mmol/hr
    case "mmol/hr": return dose;
    default: return NaN;
  }
}

function fromCanonicalPerHr(
  perHr: number,
  unit: InfusionUnit,
  weightKg: number,
): number {
  const perKg = unit.includes("/kg/");
  if (perKg && !(weightKg > 0)) return NaN;
  const w = perKg ? weightKg : 1;
  switch (unit) {
    case "ng/kg/min": return (perHr * 1_000_000) / (w * 60);
    case "mcg/kg/min": return (perHr * 1000) / (w * 60);
    case "mcg/kg/hr": return (perHr * 1000) / w;
    case "mg/kg/min": return perHr / (w * 60);
    case "mg/kg/hr": return perHr / w;
    case "mcg/min": return (perHr * 1000) / 60;
    case "mcg/hr": return perHr * 1000;
    case "mg/hr": return perHr;
    case "units/kg/min": return perHr / (w * 60);
    case "units/kg/hr": return perHr / w;
    case "units/min": return perHr / 60;
    case "units/hr": return perHr;
    case "mmol/kg/hr": return perHr / w;
    case "mmol/hr": return perHr;
    default: return NaN;
  }
}

export function convertDoseUnit(
  dose: number,
  from: InfusionUnit,
  to: InfusionUnit,
  weight_kg: number,
  opts?: ConvertOptions,
): number {
  if (from === to) return dose;
  if (!(dose >= 0) || !isFinite(dose)) return NaN;
  const famFrom = doseFamily(from);
  const famTo = doseFamily(to);
  if (famFrom === "volume" || famTo === "volume") return NaN;
  let perHr = toCanonicalPerHr(dose, from, weight_kg, opts);
  if (!isFinite(perHr)) return NaN;
  if (famFrom !== famTo) {
    // Only mass <-> mmol is convertible, and only with a salt factor.
    if (!opts?.mmolPerMg) return NaN;
    if (famFrom === "mass" && famTo === "mmol") perHr = perHr * opts.mmolPerMg;
    else if (famFrom === "mmol" && famTo === "mass") perHr = perHr / opts.mmolPerMg;
    else return NaN;
  }
  return fromCanonicalPerHr(perHr, to, weight_kg);
}

/** Format a converted dose for display in an input field (no fake precision). */
export function formatDoseValue(v: number): string {
  if (!isFinite(v)) return "";
  if (v === 0) return "0";
  const abs = Math.abs(v);
  const dp = abs >= 100 ? 1 : abs >= 10 ? 2 : abs >= 1 ? 3 : abs >= 0.01 ? 4 : 6;
  return String(Number(v.toFixed(dp)));
}

// ─────────────────────────────────────────────────────────────────────────────
// GUARDRAILS (F5) — out-of-range, absolute caps, pump rate, syringe duration,
// weight plausibility. Pure function so UI and tests share it exactly.
// ─────────────────────────────────────────────────────────────────────────────

export interface GuardrailResult {
  level: "ok" | "warn" | "danger";
  messages: string[];
  outOfRange: boolean;
  capExceeded: boolean;
  /** Hours the container lasts at this rate (Infinity when rate is 0). */
  durationHrs: number;
}

export const WEIGHT_PLAUSIBLE_MIN_KG = 0.4;
export const WEIGHT_PLAUSIBLE_MAX_KG = 150;
export const PUMP_RATE_WARN_ML_HR = 50;
export const PUMP_RATE_DANGER_ML_HR = 100;

export function evaluateGuardrails(args: {
  drug: InfusionDrug;
  dose: number;
  doseUnit: InfusionUnit;
  weightKg: number;
  rateMLhr: number;
  containerML: number;
}): GuardrailResult {
  const { drug, dose, doseUnit, weightKg, rateMLhr, containerML } = args;
  const messages: string[] = [];
  let level: GuardrailResult["level"] = "ok";
  let outOfRange = false;
  let capExceeded = false;
  const raise = (l: "warn" | "danger", m: string) => {
    messages.push(m);
    if (l === "danger") level = "danger";
    else if (level === "ok") level = "warn";
  };

  // Invalid inputs are danger, never "ok" (reaudit Misleading 4):
  // a zero/NaN dose or weight must not read as a checked, safe infusion.
  if (!Number.isFinite(dose) || dose <= 0) {
    outOfRange = true;
    raise("danger", "Dose is missing, zero or invalid — enter a positive dose before using any rate.");
  }
  if (!Number.isFinite(weightKg) || weightKg <= 0) {
    raise("danger", "Weight is missing, zero or invalid — enter the patient weight in kg before using any rate.");
  }
  if (!Number.isFinite(rateMLhr) || rateMLhr <= 0) {
    // Rate exactly 0 (e.g. from a bad/zero concentration) is danger, not
    // "ok": a checked-safe zero rate would silently deliver nothing
    // (reaudit2 Misleading 4).
    raise("danger", "Calculated pump rate is zero or invalid — re-check dose, weight and concentration before using any rate.");
  }
  if (!Number.isFinite(containerML) || containerML <= 0) {
    raise("danger", "Container volume is missing, zero or invalid — enter the syringe/bag volume before using any rate.");
  }
  if (weightKg > 0 && (weightKg < WEIGHT_PLAUSIBLE_MIN_KG || weightKg > WEIGHT_PLAUSIBLE_MAX_KG)) {
    raise("danger", `Weight ${weightKg} kg is outside the plausible paediatric range (${WEIGHT_PLAUSIBLE_MIN_KG}–${WEIGHT_PLAUSIBLE_MAX_KG} kg) — re-check the weight and its unit.`);
  }

  // Dose vs displayed range, compared in the drug's primary unit.
  if (dose > 0) {
    const inPrimary = convertDoseUnit(dose, doseUnit, drug.primaryUnit, weightKg, {
      mmolPerMg: drug.mmolPerMg,
    });
    if (isFinite(inPrimary)) {
      if (inPrimary > drug.maxDose) {
        outOfRange = true;
        raise("danger", `Dose ${formatDoseValue(inPrimary)} ${drug.primaryUnit} is ABOVE the displayed range (${drug.minDose}–${drug.maxDose} ${drug.primaryUnit}).${drug.rangeNote ? " " + drug.rangeNote : ""}`);
      } else if (inPrimary < drug.minDose) {
        outOfRange = true;
        raise("warn", `Dose ${formatDoseValue(inPrimary)} ${drug.primaryUnit} is below the displayed range (${drug.minDose}–${drug.maxDose} ${drug.primaryUnit}) — may be subtherapeutic.`);
      }
    }
    for (const cap of drug.absoluteCaps ?? []) {
      const inCapUnit = convertDoseUnit(dose, doseUnit, cap.unit, weightKg, {
        mmolPerMg: drug.mmolPerMg,
      });
      if (isFinite(inCapUnit) && inCapUnit > cap.value) {
        capExceeded = true;
        raise("danger", `Exceeds absolute cap: ${formatDoseValue(inCapUnit)} ${cap.unit} > ${cap.label}.`);
      }
    }
  }

  const durationHrs = rateMLhr > 0 && containerML > 0 ? containerML / rateMLhr : Infinity;
  if (rateMLhr > PUMP_RATE_DANGER_ML_HR) {
    raise("danger", `Pump rate ${formatRate(rateMLhr)} is very high for a paediatric infusion — re-check dose, weight and concentration; consider a more concentrated preparation.`);
  } else if (rateMLhr > PUMP_RATE_WARN_ML_HR) {
    raise("warn", `Pump rate ${formatRate(rateMLhr)} is high — check fluid allowance and consider a more concentrated preparation.`);
  }
  if (isFinite(durationHrs) && durationHrs < 1) {
    raise("danger", `This ${containerML} mL container empties in under 1 hour (${Math.round(durationHrs * 60)} min) at this rate — interruption/overdose risk. Use a larger container or more concentrated preparation.`);
  } else if (isFinite(durationHrs) && durationHrs < 4) {
    raise("warn", `This ${containerML} mL container lasts about ${durationHrs.toFixed(1)} hr at this rate — plan the next syringe/bag in advance.`);
  }
  if (rateMLhr > 0 && rateMLhr < 0.1) {
    raise("warn", `Pump rate ${formatRate(rateMLhr)} is very low — pump accuracy and line dead-space matter; consider a more dilute preparation.`);
  }

  return { level, messages, outOfRange, capExceeded, durationHrs };
}
