// PICU Drug Reference — Harriet Lane Handbook 24th Ed, PALS 2025, WHO Pediatric Formulary
export type DrugCategory =
  | "emergency"
  | "analgesic"
  | "sedative"
  | "nmbd"
  | "inotrope"
  | "antibiotic"
  | "antiepileptic"
  | "fluid"
  | "respiratory"
  | "cardiovascular"
  | "antifungal"
  | "steroid"
  | "vitamin"
  | "gastrointestinal"
  | "antiviral"
  | "antiparasitic"
  | "antihistamine"
  | "diuretic"
  | "endocrine"
  | "psychiatric"
  | "hematologic"
  | "antidote"
  | "dermatologic"
  | "immunosuppressant"
  | "ophthalmic"
  | "other";

export type CompatibilityStatus = "compatible" | "incompatible" | "unknown";

export interface AgeSpecificDoseLimit {
  minAgeMonths?: number;
  maxAgeMonths?: number;
  minAgeExclusive?: boolean;
  maxAgeExclusive?: boolean;
  maxDose: number;
  label: string;
}

export interface FluidCompatibilityRule {
  fluid: string;
  status: Exclude<CompatibilityStatus, "unknown">;
  minAgeMonths?: number;
  maxAgeMonths?: number;
  minAgeExclusive?: boolean;
  maxAgeExclusive?: boolean;
  guidance?: string;
}

export interface DoseRange {
  min?: number;
  max?: number;
  value?: number;
  unit: string;
  perKg?: boolean;
  route: string;
  notes?: string;
  maxDose?: string;
  frequency?: string;
  label?: string;
  /** Numeric adult maximum in the same computed unit — triggers red alert if calculated dose exceeds this */
  adultMaxDose_num?: number;
  /** Maximum single dose in the same unit as the calculated dose. */
  maxSingleDose_num?: number;
  /** Maximum daily dose in the same unit as the calculated dose. */
  maxDailyDose_num?: number;
  /** Weight-based daily ceiling, e.g. 75 mg/kg/day, in the calculated dose unit per kg. */
  maxDailyDosePerKg_num?: number;
  /** Minimum age in months for this dose. Bounds are inclusive unless marked exclusive. */
  minAgeMonths?: number;
  /** Maximum age in months for this dose. Bounds are inclusive unless marked exclusive. */
  maxAgeMonths?: number;
  minAgeExclusive?: boolean;
  maxAgeExclusive?: boolean;
  /** Weight band for this row in kg (e.g. adult fixed dose only at/above a weight). Inclusive unless marked exclusive. */
  minWeightKg?: number;
  maxWeightKg?: number;
  minWeightExclusive?: boolean;
  maxWeightExclusive?: boolean;
  /** Age-banded single-dose caps, in the same unit as the calculated dose. */
  ageSpecificMaxDose?: AgeSpecificDoseLimit[];
  /** Explicit carrier-fluid compatibility rules for this dose. */
  compatibilityRules?: FluidCompatibilityRule[];
  /** Primary basis of this row. Per-day rows are daily totals, never single doses. */
  doseBasis?: "per-dose" | "per-day" | "per-hour" | "per-minute" | "fixed" | "bsa" | "non-calculable";
  /** False for BSA/weight-band/table regimens that must not be calculated from weight. */
  calculable?: boolean;
  /** Minimum single dose (floor) in the calculated unit, e.g. atropine 0.1 mg. */
  minSingleDose_num?: number;
  /** Cumulative ceiling (not a per-dose cap) in the calculated unit. */
  maxCumulativeDose_num?: number;
}

export interface RenalAdjustment {
  gfr: string;
  adjustment: string;
}

export interface Drug {
  id: string;
  name: string;
  genericName?: string;
  category: DrugCategory;
  doses: DoseRange[];
  indications: string[];
  /** High-alert drug — requires double-check before administration */
  highAlert?: boolean;
  contraindications?: string[];
  warnings?: string[];
  formulations?: string[];
  notes?: string;
  compatibility?: string;
  renalAdjustment?: RenalAdjustment[];
  /** Explicit renal flag: adjust = table/caution applies, none = no renal adjustment, caution = renally cleared, no table. */
  renalFlag?: "adjust" | "none" | "caution";
  hepaticAdjustment?: string;
  monitoring?: string[];
  reference?: string;
}

export const CATEGORIES: Record<
  DrugCategory,
  { label: string; icon: string; color: string }
> = {
  emergency: { label: "Emergency", icon: "alert-circle", color: "#6366F1" },
  analgesic: { label: "Analgesics", icon: "activity", color: "#6B2FA0" },
  sedative: { label: "Sedatives", icon: "moon", color: "#1A4F7A" },
  nmbd: { label: "NMBDs / RSI", icon: "zap-off", color: "#7B2D8E" },
  inotrope: { label: "Inotropes", icon: "heart", color: "#7C3AED" },
  antibiotic: { label: "Antibiotics", icon: "shield", color: "#146B35" },
  antiepileptic: { label: "Antiepileptics", icon: "zap", color: "#A05C00" },
  fluid: { label: "Fluids / Electrolytes", icon: "droplet", color: "#0077B6" },
  respiratory: { label: "Respiratory", icon: "wind", color: "#0C7B5C" },
  cardiovascular: { label: "Cardiovascular", icon: "trending-up", color: "#6B2D8E" },
  antifungal: { label: "Antifungals", icon: "cpu", color: "#445566" },
  steroid: { label: "Steroids", icon: "sun", color: "#C06000" },
  vitamin: { label: "Vitamins / Minerals", icon: "plus-circle", color: "#1A7A40" },
  gastrointestinal: { label: "Gastrointestinal", icon: "thermometer", color: "#0F766E" },
  antiviral: { label: "Antivirals", icon: "hexagon", color: "#0F766E" },
  antiparasitic: { label: "Antiparasitics", icon: "slash", color: "#65A30D" },
  antihistamine: { label: "Antihistamines", icon: "feather", color: "#9333EA" },
  diuretic: { label: "Diuretics", icon: "droplets", color: "#0284C7" },
  endocrine: { label: "Endocrine", icon: "refresh-cw", color: "#B45309" },
  psychiatric: { label: "Psychiatric", icon: "smile", color: "#475569" },
  hematologic: { label: "Hematologic", icon: "circle", color: "#B91C1C" },
  antidote: { label: "Antidotes", icon: "life-buoy", color: "#15803D" },
  dermatologic: { label: "Dermatologic", icon: "layers", color: "#C2410C" },
  immunosuppressant: { label: "Immunosuppressants", icon: "lock", color: "#6D28D9" },
  ophthalmic: { label: "Ophthalmic", icon: "eye", color: "#0D9488" },
  other: { label: "Other", icon: "package", color: "#64748B" },
};

function carrierFluidCompatibilityRules(guidance: string): FluidCompatibilityRule[] {
  const fluids = ["D10W", "D5W", "NS"];
  return fluids.flatMap((fluid) => [
    {
      fluid,
      status: "compatible" as const,
      maxAgeMonths: 1,
      guidance: `${guidance} For patients up to 1 month, follow the neonatal concentration and monitoring protocol.`,
    },
    {
      fluid,
      status: "compatible" as const,
      minAgeMonths: 1,
      minAgeExclusive: true,
      guidance,
    },
  ]);
}

export const DRUGS: Drug[] = [
  // ════════════════════════════════════════════════════════════
  //  EMERGENCY
  // ════════════════════════════════════════════════════════════
  {
    id: "epinephrine",
    name: "Epinephrine",
    genericName: "Adrenaline",
    category: "emergency",
    highAlert: true,
    indications: ["Cardiac arrest", "Anaphylaxis", "Severe bradycardia"],
    doses: [
 {
  "value": 10,
  "unit": "mcg/kg",
  "perKg": true,
  "route": "IV/IO",
  "maxDose": "1000 mcg",
  "frequency": "Every 3–5 min",
  "label": "Cardiac arrest / bradycardia — neonate/infant/child/adolescent, all ages (PALS/HL)",
  "notes": "= 0.1 mL/kg of 1:10,000 solution. Repeat every 3-5 min.",
  "adultMaxDose_num": 1000
 },
 {
  "value": 10,
  "unit": "mcg/kg",
  "perKg": true,
  "route": "IM Anterolateral thigh",
  "maxDose": "500 mcg",
  "frequency": "May repeat after 5–15 min",
  "label": "Anaphylaxis — neonate/infant/child/adolescent, all ages (PALS/HL)",
  "notes": "Use 1:1,000 solution; may repeat after 5-15 min. Cap follows PALS (0.5 mg); Harriet Lane 24e prepubertal IM maximum is 0.3 mg/dose — follow local protocol.",
  "adultMaxDose_num": 500
 },
 {
  "min": 0.05,
  "max": 1,
  "unit": "mcg/kg/min",
  "perKg": true,
  "route": "IV infusion (Central)",
  "frequency": "Continuous IV infusion (titrate to effect)",
  "label": "Continuous infusion — all ages (HL IV drip range)",
  "notes": "HL IV drip all ages 0.05-1 mcg/kg/min, titrate to effect (p.978)."
 }
],
    warnings: ["PALS 2025: IO route equally effective as IV", "Tissue necrosis with peripheral extravasation", "Ensure adequate IO/IV access before use"],
    formulations: ["1:1,000 (1 mg/mL) — Anaphylaxis IM", "1:10,000 (0.1 mg/mL) — Cardiac arrest IV"],
    monitoring: ["HR, BP, perfusion every 2–5 min", "Urine output, glucose"],
    reference: "PALS 2025 | Harriet Lane 24e Ch.31, p.978 (Epinephrine HCl monograph)",
  },
  {
    id: "atropine",
    name: "Atropine",
    category: "emergency",
    indications: ["Symptomatic bradycardia", "Organophosphate poisoning", "Pre-medication for RSI"],
    doses: [
      { value: 0.02, unit: "mg/kg", perKg: true, route: "IV/IO", maxDose: "0.5 mg (single dose)", frequency: "May repeat once after 5 min if needed", label: "PER DOSE — bradycardia, all ages (PALS max 0.5 mg/dose; HL adolescent max 1 mg/dose, 2 mg total — formulary row)", notes: "Minimum dose 0.1 mg per PALS; HL cautions a routine 0.1 mg minimum may overdose younger patients - use clinical judgement in small infants (Harriet Lane 24e p.875). Adolescent HL maximum 1 mg is in the formulary entry; this emergency row keeps the PALS 0.5 mg cap at every age.", adultMaxDose_num: 0.5, maxSingleDose_num: 0.5, minSingleDose_num: 0.1 },
      { min: 0.05, max: 0.1, unit: "mg/kg", perKg: true, route: "IV/IO/IM", frequency: "Every 3-5 min until bronchial/oral secretions dry", label: "Organophosphate poisoning — infant/child 1 mo to under 12 yr (HL; no 2 mg cap for this indication)", minAgeMonths: 1, maxAgeMonths: 144, maxAgeExclusive: true, notes: "HL child 0.05-0.1 mg/kg IV/IO/IM Q3-5 min until secretions terminate; ET dose is 2-3 times the IV dose. Large cumulative doses may be needed — toxicology advice (Harriet Lane 24e p.875)." },
      { min: 1, max: 3, unit: "mg", perKg: false, route: "IV/IO/IM", frequency: "Every 3-5 min until bronchial/oral secretions dry", label: "Organophosphate poisoning — adolescent 12 yr and over, fixed dose (HL)", minAgeMonths: 144, notes: "HL adolescent 1-3 mg/dose IV/IO/IM Q3-5 min until secretions terminate; ET dose is 2-3 times the IV dose (Harriet Lane 24e p.875)." },
    ],
    warnings: ["MINIMUM dose 0.1 mg — smaller doses may worsen bradycardia (vagotonic effect)", "PALS 2025: Not routinely recommended for asystole"],
    formulations: ["0.1 mg/mL", "0.4 mg/mL", "1 mg/mL"],
    monitoring: ["HR, rhythm, secretions"],
    reference: "PALS 2025 | Harriet Lane 24e Ch.31, p.875 (Atropine sulfate monograph)",
  },
  {
    id: "adenosine",
    name: "Adenosine",
    category: "emergency",
    indications: ["SVT (Supraventricular Tachycardia)"],
    doses: [
      { value: 0.1, unit: "mg/kg", perKg: true, route: "IV rapid push + saline flush", maxDose: "6 mg", label: "1st dose — neonate/infant/child/adolescent, all ages (HL neonate 0.05-0.1, child 0.1 mg/kg)", notes: "Use most proximal IV; immediate rapid NS flush 5–10 mL", adultMaxDose_num: 6 },
      { value: 0.2, unit: "mg/kg", perKg: true, route: "IV rapid push + saline flush", maxDose: "12 mg", label: "2nd dose — neonate/infant/child/adolescent, all ages", notes: "If 1st dose ineffective; wait 1–2 min", adultMaxDose_num: 12 },
    ],
    warnings: ["PALS 2025: Do NOT use for irregular wide-complex tachycardia", "May cause transient AV block, asystole — warn patient", "Ineffective with caffeine (competitive antagonist)"],
    formulations: ["3 mg/mL (2 mL vial)"],
    monitoring: ["Continuous ECG during and after administration"],
    reference: "PALS 2025 | Harriet Lane 24e Ch.31, p.846",
  },
  {
    id: "amiodarone",
    name: "Amiodarone",
    category: "emergency",
    highAlert: true,
    indications: ["Pulseless VT/VF refractory to defibrillation", "Hemodynamically stable VT", "Atrial fibrillation"],
    doses: [
      { value: 5, unit: "mg/kg", perKg: true, route: "IV/IO bolus", maxDose: "300 mg/dose", label: "Pulseless VT/VF — 1st dose, neonate/infant/child/adolescent, all ages (PALS)", notes: "PALS 2025 / HL24e: 1st dose 5 mg/kg IV/IO rapidly, max 300 mg; total max 15 mg/kg. D5W is the preferred diluent — do not delay an arrest bolus over fluid choice. With a pulse (stable VT), pretreat with IV calcium vs hypotension (HL24e) and infuse slowly — see Stable VT/SVT row.", adultMaxDose_num: 300 },
      { value: 5, unit: "mg/kg", perKg: true, route: "IV/IO bolus", maxDose: "150 mg/dose", label: "Pulseless VT/VF — subsequent doses, neonate/infant/child/adolescent, all ages (PALS)", notes: "PALS 2025: subsequent doses 5 mg/kg IV/IO, max 150 mg each; total max 15 mg/kg.", adultMaxDose_num: 150 },
      { value: 5, unit: "mg/kg", perKg: true, route: "IV infusion over 20–60 min", maxDose: "300 mg/dose", label: "Stable VT/SVT — neonate/infant/child/adolescent, all ages (PALS/HL)", notes: "Infuse slowly to avoid hypotension; max 15 mg/kg/day", adultMaxDose_num: 300 },
    ],
    warnings: ["D5W is the preferred diluent — do not delay an arrest bolus over fluid choice", "Hypotension with rapid infusion", "QT prolongation — monitor ECG", "PALS 2025 preferred over lidocaine for shock-refractory VF/pVT"],
    formulations: ["50 mg/mL (3 mL amp)"],
    monitoring: ["ECG, BP every 5 min during infusion", "LFTs, TFTs with prolonged use"],
    reference: "PALS 2025 | Harriet Lane 24e Ch.31, p.856 (Amiodarone HCl monograph)",
  },
  {
    id: "lidocaine",
    name: "Lidocaine",
    category: "emergency",
    highAlert: true,
    indications: ["Pulseless VT/VF (alternative to amiodarone)", "Ventricular arrhythmias"],
    compatibility: "Compatible with dextrose up to D10W and 0.9% NaCl. For IV use, use a preservative-free formulation and follow neonatal-specific concentration and monitoring protocols.",
    doses: [
      { value: 1, unit: "mg/kg", perKg: true, route: "IV/IO", frequency: "Single bolus; may repeat in 10-15 min x 2 (max total 3-5 mg/kg in first hr, HL)", maxDose: "100 mg", maxSingleDose_num: 100, label: "Loading dose — infant/child/adolescent 1 mo and over, cardiac arrest (HL/PALS)", minAgeMonths: 1, notes: "PALS 2025: Alternative if amiodarone unavailable. HL bolus 1 mg/kg (max 100 mg) slowly IV, may repeat in 10-15 min x 2; max total 3-5 mg/kg within first hr (p.1074).", adultMaxDose_num: 100, compatibilityRules: carrierFluidCompatibilityRules("CHEO lists lidocaine as compatible with dextrose up to D10W and 0.9% NaCl.") },
      { min: 20, max: 50, unit: "mcg/kg/min", perKg: true, route: "IV infusion", frequency: "Continuous IV/IO infusion (do not exceed 20 mcg/kg/min with shock, CHF, hepatic disease or cardiac arrest, HL)", label: "Maintenance infusion — infant/child/adolescent 1 mo and over (HL)", minAgeMonths: 1, notes: "= 1.2–3 mg/kg/hr. HL: give 1 mg/kg bolus when infusion initiated if none in previous 15 min (p.1074).", compatibilityRules: carrierFluidCompatibilityRules("CHEO lists lidocaine as compatible with dextrose up to D10W and 0.9% NaCl.") },
    ],
    warnings: ["Reduce dose 50% in hepatic impairment", "Toxicity: seizures, arrhythmia"],
    formulations: ["10 mg/mL (1%)", "20 mg/mL (2%)"],
    reference: "PALS 2025",
  },
  {
    id: "sodium-bicarbonate",
    name: "Sodium Bicarbonate",
    highAlert: true,
    category: "emergency",
    indications: ["Severe metabolic acidosis (pH < 7.1)", "Hyperkalemia with ECG changes", "TCA overdose", "Sodium channel blocker poisoning"],
    doses: [
 {
  "value": 1,
  "unit": "mEq/kg",
  "perKg": true,
  "route": "IV/IO slow push",
  "frequency": "Single acute dose; repeat only per repeat blood gas / clear indication",
  "maxDose": "50 mEq/dose",
  "maxSingleDose_num": 50,
  "label": "PER DOSE — neonate/infant/child/adolescent, all ages, acute clear-indication dose (HL resuscitation card)",
  "notes": "HL inside-front-cover resuscitation card: sodium bicarbonate 1 mEq/kg IV/IO only with a clear indication (metabolic acidosis, hyperkalaemia, tricyclic overdose); hyperkalaemia max single dose 50 mEq - that ceiling is structured on this row. Dilute 8.4% 1:1 below 10 kg. This is NOT the monograph metabolic-acidosis correction, which is formula-based (next row). Ensure adequate ventilation; give slowly, not as a rapid push.",
  "adultMaxDose_num": 50
 },
 {
  "value": 0.3,
  "unit": "mEq (formula)",
  "perKg": false,
  "route": "IV infusion",
  "frequency": "Single correction by formula; repeat only per repeat blood gas",
  "calculable": false,
  "doseBasis": "non-calculable",
  "label": "Metabolic acidosis correction — neonate/infant/child, by HL formula (not calculated here)",
  "notes": "HL monograph correction is by formula only - no fixed mEq/kg figure and no maximum: HCO3 (mEq) = 0.3 x weight (kg) x base deficit (mEq/L), OR 0.5 x weight (kg) x [24 - serum HCO3 (mEq/L)] (neonate/infant/child). Infusions: dilute to max 0.5 mEq/mL, infuse over 2 hr at max 1 mEq/kg/hr; neonate/infant direct IV use 0.5 mEq/mL at max 10 mEq/min (Harriet Lane 24e p.1220-1221). Use the ABG calculator for the arithmetic."
 }
],
    warnings: ["Only with a clear indication and adequate ventilation — worsens intracellular acidosis in respiratory acidosis", "Hyperosmolarity, hypernatremia", "Neonates: use 4.2% (0.5 mEq/mL) to avoid IVH"],
    formulations: ["4.2% (0.5 mEq/mL) — neonates", "8.4% (1 mEq/mL) — infants/children"],
    monitoring: ["Blood gas 15–30 min after each dose", "Serum sodium"],
    reference: "Harriet Lane 24e resuscitation card (inside front cover) + Ch.31, p.1220-1221 (Sodium Bicarbonate monograph)",
  },
  {
    id: "calcium-gluconate",
    name: "Calcium Gluconate",
    category: "emergency",
    indications: ["Symptomatic hypocalcemia", "Hyperkalemia with ECG changes", "Hypermagnesemia", "Calcium channel blocker overdose"],
    doses: [
      { value: 60, unit: "mg/kg", perKg: true, route: "IV/IO", frequency: "Single IV/IO dose (repeat only on specialist advice)", maxDose: "3000 mg/dose", label: "Hyperkalaemia with ECG changes — neonate/infant/child/adolescent, all ages (HL resuscitation table 60 mg/kg)", notes: "HL resuscitation table: calcium gluconate 60 mg/kg IV/IO, max 3000 mg. Nelson 22e severe hyperkalaemia with ECG changes gives 100 mg/kg/dose (max 3000 mg) — this row uses the HL figure. 10% solution (100 mg/mL); cardiac monitoring. Counteracts membrane irritability; does not lower serum potassium.", adultMaxDose_num: 3000, maxSingleDose_num: 3000 },
      { min: 100, max: 200, unit: "mg/kg", perKg: true, route: "IV over 5–10 min", frequency: "Single dose; may repeat 6 hr later if needed", maxDose: "500 mg/kg/day", maxDailyDosePerKg_num: 500, maxSingleDose_num: 2000, adultMaxDose_num: 2000, label: "Tetany due to hypocalcaemia — neonate/infant/child, all ages (HL; max 2000 mg/dose adult ceiling; NOT hyperkalaemia)", maxAgeMonths: 216, maxAgeExclusive: true, notes: "HL tetany due to hypocalcemia: neonate/infant/child 100-200 mg/kg IV over 5-10 min, repeat 6 hr later if needed, max 500 mg/kg/24 hr; adult 0.5-2 g IV over 10-30 min (Harriet Lane 24e p.898). The structured 2000 mg/dose ceiling is the HL adult upper dose applied as a disclosed safety ceiling so a large adolescent cannot calculate above the adult figure; HL states no separate child mg cap. This range is NOT the hyperkalaemia dose — see the 60 mg/kg row above. 10% solution; cardiac monitoring." },
      { min: 50, max: 100, unit: "mg/kg", perKg: true, route: "IV over 30–60 min", maxDose: "2000 mg/dose", frequency: "Single IV dose over 30-60 min (repeat only on specialist advice)", label: "Symptomatic hypocalcaemia (routine) — neonate/infant/child/adolescent, all ages (Nelson; HL maintenance separate)", notes: "Nelson 22e resuscitation figure for documented hypocalcaemia: 50-100 mg/kg, max 2 g. HL maintenance/hypocalcaemia daily totals are in the Calcium Gluconate (Maintenance) entry. 10% solution; cardiac monitoring.", maxSingleDose_num: 2000 },
    ],
    warnings: ["NEVER give by IV push — fatal bradycardia/asystole", "Incompatible with bicarbonate (precipitates)", "Tissue necrosis with extravasation (use central line if possible)"],
    formulations: ["100 mg/mL (10% solution)"],
    monitoring: ["Continuous ECG during infusion", "Serum calcium after"],
    reference: "Harriet Lane 24e Ch.31, p.898 (Calcium Gluconate monograph)",
  },
  {
    id: "dextrose",
    name: "Dextrose (Glucose)",
    category: "emergency",
    indications: ["Hypoglycemia (glucose < 2.6 mmol/L or < 47 mg/dL)"],
    doses: [
      { min: 2, max: 4, unit: "mL/kg of D10", perKg: true, route: "IV", frequency: "Single IV bolus; recheck glucose and repeat only per hypoglycaemia protocol", label: "Neonates only — 1 mo and under, D10 preferred (WHO PF 2024 named source; no HL dextrose monograph); HL max single dose 25 g = 250 mL of D10", maxAgeMonths: 1, maxDose: "250 mL/dose", maxSingleDose_num: 250, notes: "0.2–0.4 g/kg glucose; follow with D10W maintenance infusion. Recheck glucose. Neonatal row only — older infants/children use the D25 row below (or D10 by local protocol). Ceiling: Harriet Lane 24e resuscitation front card, maximum single dextrose dose 25 grams (250 mL of D10) — the calculator caps there." },
      { min: 2, max: 4, unit: "mL/kg of D25", perKg: true, route: "IV", frequency: "Single IV bolus; recheck glucose and repeat only per hypoglycaemia protocol", label: "Infants / Children — over 1 mo, never D25 in a neonate (WHO PF 2024 named source; no HL dextrose monograph); HL max single dose 25 g = 100 mL of D25", minAgeMonths: 1, minAgeExclusive: true, maxDose: "100 mL/dose", maxSingleDose_num: 100, notes: "0.5–1 g/kg glucose. Recheck glucose; avoid D50 in children and avoid D25 in neonates (use D10 row). Ceiling: Harriet Lane 24e resuscitation front card, maximum single dextrose dose 25 grams (100 mL of D25, 250 mL of D10) — the calculator caps there, so the high end stops rising above 25 kg." },
    ],
    warnings: ["WHO 2024: D10 preferred in neonates to prevent hyperglycemia and brain injury", "Avoid D50 in children < 12 years"],
    formulations: ["D10W (100 mg/mL)", "D25W (250 mg/mL)", "D50W (500 mg/mL)"],
    monitoring: ["Glucose check 15 min after treatment", "Repeat until glucose > 3.5 mmol/L"],
    reference: "WHO PF 2024 dose rows (no Harriet Lane 24e Ch.31 dextrose monograph); 25 g single-dose ceiling — Harriet Lane 24e resuscitation front card",
  },
  {
    id: "naloxone",
    name: "Naloxone",
    genericName: "Narcan",
    highAlert: true,
    category: "emergency",
    indications: ["Opioid overdose/respiratory depression"],
    doses: [
      { value: 0.1, unit: "mg/kg", perKg: true, route: "IV/IM/SC", maxDose: "2 mg/dose", frequency: "Repeat every 2–3 min", label: "Full reversal — opioid overdose, neonate/infant/child/adolescent, all ages (HL neonate/infant/child 0.1 mg/kg)", notes: "Full-reversal dose for opioid toxicity (children over 20 kg: 2 mg). Intranasal products are fixed-dose devices — do not apply this mg/kg row intranasally; use the product dose.", adultMaxDose_num: 2, maxSingleDose_num: 2 },
      { min: 0.001, max: 0.005, unit: "mg/kg", perKg: true, route: "IV", frequency: "Repeat every 2–3 min, titrated to respiratory effort", maxSingleDose_num: 0.1, maxDose: "0.1 mg/dose", label: "Titration — therapeutic opioid respiratory depression ONLY, neonate/infant/child/adolescent, all ages", notes: "Titrated 1–5 mcg/kg IV doses for respiratory depression from therapeutic opioids; HL resuscitation table max first dose 0.1 mg, titrate to effect. NOT the overdose dose — use Full reversal above for opioid toxicity." },
      { value: 0.0025, unit: "mg/kg/hr", perKg: true, route: "IV infusion", label: "Continuous infusion — child/adult 12 mo and over, HL recommended rate (loading dose + reported range in notes)", minAgeMonths: 12, frequency: "Continuous IV infusion (taper gradually)", notes: "HL continuous infusion (child and adult): 0.005 mg/kg loading dose, then 0.0025 mg/kg/hr recommended; a range of 0.0025-0.16 mg/kg/hr has been reported (p.1122). This row calculates the HL recommended rate only, not the reported range - titrate to respiratory effort on specialist advice, taper gradually to avoid relapse. HL states no neonatal/infant infusion rate; neonates/infants are not this row." },
    ],
    warnings: ["Short duration (30–90 min) — repeat doses often needed for long-acting opioids", "May precipitate acute opioid withdrawal, seizures"],
    formulations: ["0.4 mg/mL", "1 mg/mL", "4 mg/0.1 mL intranasal"],
    reference: "Harriet Lane 24e Ch.31, p.1121-1122 (Naloxone monograph)",
  },
  {
    id: "flumazenil",
    name: "Flumazenil",
    highAlert: true,
    category: "emergency",
    indications: ["Benzodiazepine reversal (diagnostic/procedural)"],
    doses: [
      {
 "value": 0.01,
 "unit": "mg/kg",
 "perKg": true,
 "route": "IV",
 "maxDose": "0.2 mg/dose",
 "frequency": "Repeat every 1 min if needed",
 "notes": "0.01 mg/kg IV over 15 sec, repeat Q1 min PRN; max 0.2 mg/dose, max cumulative 1 mg (Harriet Lane 24e p.1002). Not a neonatal dose.",
 "adultMaxDose_num": 0.2,
 "maxSingleDose_num": 0.2,
 "maxCumulativeDose_num": 1,
 "label": "PER DOSE — child/adolescent benzodiazepine overdose (HL; cumulative max in notes) (age: at least 12 mo)",
 "minAgeMonths": 12
},
    ],
    warnings: ["Contraindicated in chronic BZD users — seizure risk", "Do NOT use for TCA overdose"],
    formulations: ["0.1 mg/mL (10 mL vial)"],
    reference: "Harriet Lane 24e Ch.31, p.1002 (Flumazenil monograph)",
  },
  {
    id: "magnesium-sulfate-emergency",
    name: "Magnesium Sulfate (Emergency)",
    highAlert: true,
    category: "emergency",
    indications: ["Torsades de pointes", "Severe asthma", "Hypomagnesemia with symptoms"],
    compatibility: "Compatible with dextrose solutions (including D10W) and 0.9% NaCl. Follow neonatal-specific concentration, infusion, and monitoring protocols.",
    doses: [
      { min: 25, max: 50, unit: "mg/kg", perKg: true, route: "IV over 10–20 min", maxDose: "2000 mg/dose", label: "Torsades / severe asthma — child 12 mo and over (HL)", minAgeMonths: 12, notes: "Faster push for Torsades (over 1–2 min); calcium gluconate is antidote", adultMaxDose_num: 2000, compatibilityRules: carrierFluidCompatibilityRules("CHEO lists magnesium sulfate as compatible with dextrose solutions and 0.9% NaCl.") },
    ],
    warnings: ["Hypotension with rapid infusion", "Respiratory depression at toxic levels", "Have calcium gluconate ready"],
    formulations: ["500 mg/mL (50%)", "200 mg/mL (20%)"],
    monitoring: ["Reflexes, RR, BP", "Serum Mg target 2–3.5 mmol/L"],
    reference: "PALS 2025 | Harriet Lane 24e Ch.31, p.1090",
  },

  {
    id: "tranexamic-acid",
    name: "Tranexamic Acid",
    genericName: "TXA",
    category: "emergency",
    highAlert: true,
    indications: ["Major trauma", "Hemorrhage", "Severe post-operative bleeding"],
    doses: [
      { value: 15, unit: "mg/kg", perKg: true, route: "IV over 10 min", maxDose: "1000 mg", label: "Loading dose — trauma, all ages (CRASH; specialist)", notes: "Give within 3 hr of injury; administer over 10 min to reduce hypotension risk", adultMaxDose_num: 1000 },
      { value: 2, unit: "mg/kg/hr", perKg: true, route: "IV infusion", label: "Maintenance infusion — trauma, all ages (CRASH; specialist)", notes: "Run for 8 hr after loading dose" },
    ],
    contraindications: ["Active thromboembolic disease", "Subarachnoid hemorrhage"],
    warnings: ["INCOMPATIBLE with blood products and penicillins — use separate IV line", "Rapid IV push may cause hypotension — always infuse over 10 min"],
    monitoring: ["BP", "Signs of thrombosis", "Renal function", "Urine output"],
    formulations: ["100 mg/mL (5 mL and 10 mL vials)"],
    reference: "CRASH-2 / CRASH-3 (no Harriet Lane 24e monograph)",
  },
  {
    id: "calcium-chloride",
    name: "Calcium Chloride 10%",
    category: "emergency",
    highAlert: true,
    indications: ["Symptomatic hypocalcemia", "Hyperkalemia with ECG changes", "Calcium channel blocker toxicity"],
    doses: [
{"route": "IV/IO (central line preferred IV)", "frequency": "Every 10 min PRN", "unit": "mg/kg (0.2 mL/kg of 10%)", "perKg": true, "value": 20, "doseBasis": "per-dose", "label": "Acute emergency dose — neonate/infant/child/adolescent, all ages, cardiac arrest/calcium-channel-blocker toxicity (HL; max 1000 mg/dose)", "maxSingleDose_num": 1000, "adultMaxDose_num": 1000, "maxDose": "1000 mg/dose", "notes": "HL neonate/infant/child: 20 mg/kg/dose (max 1000 mg/dose) IV/IO Q10 min PRN; if effective, infusion 20-50 mg/kg/hr may be used. IV push rate at most 100 mg/min (over 5-10 min in cardiac arrest via central line or IO). Routine use in cardiac arrest is not recommended (Harriet Lane 24e p.897)."}
],
    contraindications: ["Ventricular fibrillation (unless confirmed hypocalcemia)"],
    warnings: ["CENTRAL LINE ONLY — vesicant, causes severe tissue necrosis peripherally", "INCOMPATIBLE with Bicarbonate (precipitates)", "3× more elemental calcium than calcium gluconate per mL"],
    monitoring: ["Continuous ECG", "Ionized calcium", "IV site for extravasation"],
    formulations: ["100 mg/mL (10% solution, 10 mL vials)"],
    reference: "Harriet Lane 24e Ch.31, p.897 (Calcium chloride monograph) | PALS 2025",
  },

  // ════════════════════════════════════════════════════════════
  //  ANALGESICS
  // ════════════════════════════════════════════════════════════
  {
    id: "morphine",
    name: "Morphine",
    highAlert: true,
    category: "analgesic",
    indications: ["Severe acute pain", "Post-operative analgesia", "Dyspnea in palliative care"],
    doses: [
      // Age-banded to Harriet Lane 24e Ch.31 p.1117-1118 — the infant
      // 1-6 mo doses are far lower than neonatal/older-child doses and
      // must never share an ungated row (reaudit-loop4 Critical 1).
      { min: 0.05, max: 0.1, unit: "mg/kg/dose", perKg: true, route: "IV slow / IM / SC", frequency: "Every 4 hr", label: "PER DOSE — neonate, 1 mo and under, analgesia IV/IM/SC (HL; HL states no mg maximum — no structured cap, titrate to effect)", maxAgeMonths: 1, notes: "HL neonate analgesia/tetralogy spells: 0.05-0.1 mg/kg/dose IM, slow IV or SC Q4 hr (p.1117). Titrate to effect; respiratory depression risk — naloxone available." },
      { min: 0.025, max: 0.03, unit: "mg/kg/dose", perKg: true, route: "IV over 5 min", frequency: "Every 2–4 hr", label: "PER DOSE — infant over 1 to 6 mo (analgesia, IV; HL states no mg maximum — no structured cap, titrate to effect)", minAgeMonths: 1, minAgeExclusive: true, maxAgeMonths: 6, notes: "Infant 1-6 mo IV dose — much lower than the neonatal and older-child rows. Titrate to effect." },
      { min: 0.08, max: 0.1, unit: "mg/kg/dose", perKg: true, route: "PO", frequency: "Every 3–4 hr", label: "PER DOSE — infant over 1 to 6 mo (analgesia, oral; HL states no mg maximum — no structured cap, titrate to effect)", minAgeMonths: 1, minAgeExclusive: true, maxAgeMonths: 6, notes: "Infant 1-6 mo oral dose. Older infants/children use the higher oral row below." },
      { min: 0.1, max: 0.2, unit: "mg/kg/dose", perKg: true, route: "IV over 5 min / IM / SC", maxDose: "2 mg/dose", maxSingleDose_num: 2, frequency: "Every 2–4 hr", label: "PER DOSE — infant over 6 mo to under 1 yr (analgesia, IV/IM/SC; initial max 2 mg/dose)", minAgeMonths: 6, minAgeExclusive: true, maxAgeMonths: 12, maxAgeExclusive: true, notes: "Initial maximum 2 mg/dose under 1 yr. Titrate to effect." },
      { min: 0.1, max: 0.2, unit: "mg/kg/dose", perKg: true, route: "IV over 5 min / IM / SC", maxDose: "4 mg/dose", maxSingleDose_num: 4, frequency: "Every 2–4 hr", label: "PER DOSE — child over 1 yr to under 6 yr (analgesia, IV/IM/SC; initial max 4 mg/dose)", minAgeMonths: 12, minAgeExclusive: true, maxAgeMonths: 72, maxAgeExclusive: true, notes: "Initial maximum 4 mg/dose at 1-6 yr. Titrate to effect." },
      { min: 0.1, max: 0.2, unit: "mg/kg/dose", perKg: true, route: "IV over 5 min / IM / SC", maxDose: "8 mg/dose", maxSingleDose_num: 8, frequency: "Every 2–4 hr", label: "PER DOSE — child over 6 yr to under 12 yr (analgesia, IV/IM/SC; initial max 8 mg/dose)", minAgeMonths: 72, minAgeExclusive: true, maxAgeMonths: 144, maxAgeExclusive: true, notes: "Initial maximum 8 mg/dose at 7-12 yr. Titrate to effect." },
      { min: 0.1, max: 0.2, unit: "mg/kg/dose", perKg: true, route: "IV over 5 min / IM / SC", maxDose: "10 mg/dose", maxSingleDose_num: 10, frequency: "Every 2–4 hr", label: "PER DOSE — adolescent 12 yr and over (analgesia, IV/IM/SC; initial max 10 mg/dose)", minAgeMonths: 144, notes: "HL infant over 6 mo/child/adolescent analgesia IM/IV/SC 0.1-0.2 mg/kg/dose Q2-4 hr PRN; max initial dose adolescent 10 mg/dose (p.1118). Titrate to effect." },
      { min: 0.2, max: 0.5, unit: "mg/kg/dose", perKg: true, route: "PO", maxDose: "15 mg/dose", maxSingleDose_num: 15, frequency: "Every 4–6 hr", label: "PER DOSE — infant over 6 mo and child (analgesia, oral immediate-release; initial max 15 mg/dose)", minAgeMonths: 6, minAgeExclusive: true, notes: "Initial maximum 15-20 mg/dose; capped here at 15 mg/dose. Controlled-release dosing differs (0.3-0.6 mg/kg/dose q12h). Titrate to effect." },
      { min: 0.01, max: 0.02, unit: "mg/kg/hr", perKg: true, route: "IV infusion", frequency: "Continuous IV infusion, titrate to effect", label: "Continuous infusion — neonate, 1 mo and under (HL titration range 0.01-0.02 mg/kg/hr; HL states no mg maximum — no structured cap)", maxDose: "0.02 mg/kg/hr", maxAgeMonths: 1, notes: "Neonatal infusion range. Start low, titrate; naloxone available." },
      { min: 0.01, max: 0.04, unit: "mg/kg/hr", perKg: true, route: "IV infusion", frequency: "Continuous IV infusion, titrate to effect", label: "Continuous infusion — infant over 1 mo and child, postoperative pain (HL titration range 0.01-0.04 mg/kg/hr; HL states no mg maximum — no structured cap)", maxDose: "0.04 mg/kg/hr", minAgeMonths: 1, minAgeExclusive: true, notes: "Postoperative pain range; sickle cell/cancer pain may need 0.04-0.07 mg/kg/hr (specialist). Start low, titrate." },
    ],
    warnings: ["Respiratory depression — have naloxone available", "Active metabolite (M6G) accumulates in renal failure — use fentanyl instead", "Histamine release — use fentanyl if hemodynamically unstable"],
    formulations: ["1 mg/mL", "5 mg/mL", "10 mg/mL oral solution", "10 mg/mL injection"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "30–50 mL/min/1.73m²", adjustment: "Reduce dose by 25%; increase interval to every 6 hr" },
      { gfr: "10–30 mL/min/1.73m²", adjustment: "Reduce dose by 50%; use every 6–8 hr; avoid M6G accumulation" },
      { gfr: "< 10 mL/min/1.73m²", adjustment: "AVOID or use extreme caution — switch to fentanyl; M6G accumulates and causes prolonged CNS/respiratory depression" },
    ],
    monitoring: ["Pain score, RR, SpO₂, sedation level"],
    reference: "WHO PF 2024 | Harriet Lane 24e Ch.31, p.1117 (Morphine sulfate monograph)",
  },
  {
    id: "fentanyl",
    name: "Fentanyl",
    highAlert: true,
    category: "analgesic",
    indications: ["Severe acute pain", "Procedural analgesia", "Ventilated ICU patients", "Hemodynamically unstable patients (preferred over morphine)"],
    doses: [
 {
  "min": 1,
  "max": 4,
  "unit": "mcg/kg",
  "perKg": true,
  "route": "IV",
  "frequency": "Every 2-4 hours PRN",
  "maxAgeMonths": 6,
  "maxDose": "100 mcg/dose",
  "maxSingleDose_num": 100,
  "doseBasis": "per-dose",
  "label": "PER DOSE — neonate/younger infant 6 mo and under, IV bolus (HL; app 6-mo boundary)",
  "notes": "Neonate/younger infant 1-4 mcg/kg/dose IV Q2-4 hr PRN, max 100 mcg/dose (Harriet Lane 24e p.996)."
 },
 {
  "min": 1,
  "max": 2,
  "unit": "mcg/kg",
  "perKg": true,
  "route": "IV over 3-5 min",
  "frequency": "Every 30-60 min PRN",
  "minAgeMonths": 6,
  "minAgeExclusive": true,
  "maxDose": "100 mcg/dose",
  "maxSingleDose_num": 100,
  "doseBasis": "per-dose",
  "label": "PER DOSE — older infant/child over 6 mo, IV bolus (HL; app 6-mo boundary)",
  "notes": "Older infant/child 1-2 mcg/kg/dose IV/IM Q30-60 min PRN, max 100 mcg/dose (Harriet Lane 24e p.996)."
 },
 {
  "min": 1,
  "max": 5,
  "unit": "mcg/kg/hr",
  "perKg": true,
  "route": "IV infusion",
  "maxAgeMonths": 6,
  "doseBasis": "per-dose",
  "label": "INFUSION — neonate/younger infant 6 mo and under (HL titration range 1-5 mcg/kg/hr; HL states no mg maximum — no structured cap; app 6-mo boundary)", "maxDose": "5 mcg/kg/hr", "frequency": "Continuous IV infusion, titrate to pain/sedation goal",
  "notes": "Neonate/younger infant infusion 1-5 mcg/kg/hr; tolerance may develop (Harriet Lane 24e p.996)."
 },
 {
  "min": 1,
  "max": 3,
  "unit": "mcg/kg/hr",
  "perKg": true,
  "route": "IV infusion",
  "minAgeMonths": 6,
  "minAgeExclusive": true,
  "doseBasis": "per-dose",
  "label": "INFUSION — older infant/child over 6 mo, usual range, start 1 mcg/kg/hr (HL titration range 1-3 mcg/kg/hr; HL states no mg maximum — no structured cap; app 6-mo boundary)", "maxDose": "3 mcg/kg/hr", "frequency": "Continuous IV infusion, titrate to pain/sedation goal",
  "notes": "Older infant/child: start 1 mcg/kg/hr, usual range 1-3 mcg/kg/hr (Harriet Lane 24e p.996)."
 },
 {
  "min": 1,
  "max": 2,
  "unit": "mcg/kg",
  "perKg": true,
  "route": "IN (intranasal)",
  "minAgeMonths": 12,
  "maxDose": "100 mcg/dose",
  "maxSingleDose_num": 100,
  "doseBasis": "per-dose",
  "label": "PER DOSE — age 1 yr and over intranasal (HL)",
  "notes": "Age 1 yr-adolescent intranasal 1-2 mcg/kg/dose via atomizer, max 100 mcg/dose (Harriet Lane 24e p.996)."
 }
],
    warnings: ["Rigid chest syndrome with rapid high-dose bolus — have muscle relaxant ready", "100× more potent than morphine", "Accumulation with prolonged infusion (lipophilic)"],
    formulations: ["50 mcg/mL (0.05 mg/mL) in 2 mL and 10 mL vials"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "< 10 mL/min/1.73m²", adjustment: "PREFERRED opioid in renal failure — no active metabolite accumulation; may need dose reduction 25–50% with prolonged use" },
    ],
    monitoring: ["RR, SpO₂, pain score, sedation score (COMFORT-B or FLACC)"],
    reference: "Harriet Lane 24e Ch.31, p.996 | WHO PF 2024",
  },
  {
    id: "ketamine-analgesic",
    name: "Ketamine (Analgesic/Sedation)",
    highAlert: true,
    category: "analgesic",
    indications: ["Procedural sedation", "Sub-dissociative analgesia", "Burns dressing changes", "RSI induction", "Refractory status epilepticus"],
    doses: [
                {
                    "min": 0.1,
                    "max": 0.5,
                    "unit": "mg/kg",
                    "perKg": true,
                    "route": "IV slow push",
                    "label": "Infant/child 1 mo and over — Sub-dissociative analgesia (WHO PF 2024 named source; no structured cap; HL child sedation figure is higher, see RSI row notes)", "frequency": "Single IV dose (sub-dissociative analgesia); repeat only per protocol",
                    "minAgeMonths": 1,
                    "notes": "WHO PF 2024 named-source sub-dissociative analgesia 0.1-0.5 mg/kg IV single dose, repeat only per protocol; no structured mg cap stated for this row. Does not cause loss of consciousness at this dose.",
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                },
                {
                    "min": 1,
                    "max": 2,
                    "unit": "mg/kg",
                    "perKg": true,
                    "route": "IV over 60 sec",
                    "maxDose": "200 mg",
                    "label": "Infant/child 1 mo and over — RSI induction (named PALS RSI range; HL procedural sedation 0.5-1 mg/kg, max 150 mg)",
                    "minAgeMonths": 1,
                    "notes": "Onset 30–60 sec; duration 10–15 min. Harriet Lane 24e procedural sedation dose is 0.5–1 mg/kg IV, max 150 mg/dose.",
                    "adultMaxDose_num": 200,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true,
                    "frequency": "Single IV dose over 60 sec (RSI induction)"
                },
                {
                    "min": 2,
                    "max": 5,
                    "unit": "mg/kg",
                    "perKg": true,
                    "route": "IM",
                    "maxDose": "500 mg",
                    "label": "Infant/child 1 mo and over — IM sedation (HL)",
                    "minAgeMonths": 1,
                    "frequency": "Single IM dose", "maxSingleDose_num": 500,
                    "notes": "HL p.1058 child IM sedation 2-5 mg/kg x1 (Harriet Lane 24e p.1058). Onset 3-5 min; duration 15-30 min. 500 mg cap structured.",
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                },
                {
                    "min": 0.5,
                    "max": 2,
                    "unit": "mg/kg/hr",
                    "perKg": true,
                    "route": "IV infusion",
                    "label": "Infant/child 1 mo and over — ICU analgosedation (named specialist protocol; titration range is its own ceiling, no structured cap; not HL monograph dose)", "frequency": "Continuous IV infusion, titrate to sedation goal (specialist protocol)",
                    "minAgeMonths": 1,
                    "notes": "ICU infusion range per specialist protocol (not a Harriet Lane 24e monograph dose); combine with benzodiazepine and titrate to sedation goal.",
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                }
            ],
    warnings: ["Increases oral secretions — consider glycopyrrolate 0.005 mg/kg IV pre-treatment", "Emergence reactions — consider midazolam 0.05 mg/kg IV", "Relative contraindication: elevated ICP, severe hypertension, active psychosis"],
    formulations: ["10 mg/mL (vials)", "50 mg/mL (vials)", "100 mg/mL (vials)"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "< 30 mL/min/1.73m²", adjustment: "Use with caution; norketamine metabolite may accumulate; no specific dose adjustment required for single doses" },
    ],
    monitoring: ["BP, HR, SpO₂, emergence reactions"],
    reference: "Harriet Lane 24e Ch.31, p.1058 | WHO PF 2024",
  },
  {
    id: "paracetamol",
    name: "Paracetamol",
    genericName: "Acetaminophen",
    category: "analgesic",
    indications: ["Mild–moderate pain", "Fever", "Adjunct analgesia (opioid-sparing)"],
    doses: [
      { min: 7.5, max: 12.5, unit: "mg/kg/dose", perKg: true, route: "IV over 15 min", frequency: "Every 6 hr — gestation/age band, see notes", label: "IV — neonate, 1 mo and under (gestation-banded daily cap, see notes)", maxAgeMonths: 1, calculable: false, doseBasis: "non-calculable", notes: "Harriet Lane IV neonatal maxima are gestation-banded and must not be replaced by the child 75 mg/kg/day cap: under 32 wk gestation 7.5-10 mg/kg/dose q6h, max 40 mg/kg/day; 32 wk or over and 28 days or under 12.5 mg/kg/dose q6h, max 50 mg/kg/day. Select the gestation band before prescribing; daily maximum counts all routes." },
      { value: 15, unit: "mg/kg/dose", perKg: true, route: "IV over 15 min", maxDailyDosePerKg_num: 60, frequency: "Every 6 hr", label: "IV — infant over 1 mo to under 2 yr (max 60 mg/kg/day)", minAgeMonths: 1, minAgeExclusive: true, maxAgeMonths: 24, maxAgeExclusive: true, notes: "15 mg/kg/dose q6h, maximum 60 mg/kg/day counting all routes (Harriet Lane 24e)." },
      { min: 12.5, max: 15, unit: "mg/kg/dose", perKg: true, route: "IV over 15 min", maxDose: "750 mg/dose", maxSingleDose_num: 750, maxDailyDose_num: 3750, maxDailyDosePerKg_num: 75, frequency: "15 mg/kg Q6 hr OR 12.5 mg/kg Q4 hr — never 15 mg/kg Q4 hr", label: "IV — child 2 yr and over, under 50 kg (max 75 mg/kg/day, 750 mg/dose)", minAgeMonths: 24, maxWeightKg: 50, maxWeightExclusive: true, notes: "15 mg/kg q6h or 12.5 mg/kg q4h; maximum 75 mg/kg/day up to 3750 mg/day, single dose up to 750 mg under 50 kg (Harriet Lane 24e). Daily maximum counts all routes." },
      { min: 12.5, max: 15, unit: "mg/kg/dose", perKg: true, route: "IV over 15 min", maxDose: "1000 mg/dose", maxSingleDose_num: 1000, maxDailyDose_num: 4000, maxDailyDosePerKg_num: 75, frequency: "15 mg/kg Q6 hr OR 12.5 mg/kg Q4 hr — never 15 mg/kg Q4 hr", label: "IV — child 2 yr and over, 50 kg and over (max 75 mg/kg/day, 1000 mg/dose)", minAgeMonths: 24, minWeightKg: 50, notes: "Maximum 75 mg/kg/day up to 4000 mg/day, single dose up to 1000 mg at 50 kg and over (Harriet Lane 24e). Daily maximum counts all routes. HL adolescent 13 yr and over at 50 kg and over is FIXED 1000 mg Q6 hr OR 650 mg Q4 hr, max 4000 mg/day — do not apply 12.5 mg/kg Q4 hr to a heavy adolescent." },
      { min: 10, max: 15, unit: "mg/kg", perKg: true, route: "PO", maxDose: "1000 mg", maxSingleDose_num: 1000, maxDailyDose_num: 4000, maxDailyDosePerKg_num: 75, frequency: "Every 4–6 hr, max 5 doses/24 hr", label: "Oral — term neonate/infant/child, all ages (HL PO/PR Q4-6 hr; preterm daily cap differs)", notes: "HL PO/PR Q4-6 hr, do not exceed 5 doses in 24 hours; max daily 75 mg/kg/day or 4 g/day (whichever less), counting all routes (Harriet Lane 24e p.840)." },
      { min: 10, max: 15, unit: "mg/kg", perKg: true, route: "PR (rectal)", maxDose: "1000 mg/dose", maxSingleDose_num: 1000, maxDailyDose_num: 4000, maxDailyDosePerKg_num: 75, frequency: "Every 4–6 hr, max 5 doses/24 hr", label: "Rectal — term neonate/infant/child, all ages (HL PO/PR Q4-6 hr; preterm daily cap differs)", notes: "HL PO/PR 10-15 mg/kg/dose Q4-6 hr, do not exceed 5 doses in 24 hours; daily maximum 75 mg/kg/day or 4 g/day, whichever is less, counting all routes (Harriet Lane 24e p.840)." },
    ],
    warnings: ["Hepatotoxicity in overdose — N-acetylcysteine antidote", "Reduce dose in hepatic impairment", "WHO 2024: Safe in renal impairment but use minimum effective dose"],
    formulations: ["10 mg/mL IV infusion (100 mL)", "120 mg/5 mL syrup", "250 mg/5 mL syrup", "500 mg tablets"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "10–50 mL/min/1.73m²", adjustment: "Increase dosing interval to every 6 hr" },
      { gfr: "< 10 mL/min/1.73m²", adjustment: "Increase interval to every 8 hr; no dose reduction needed" },
    ],
    reference: "WHO PF 2024 | Harriet Lane 24e Ch.31, p.840",
  },
  {
    id: "ibuprofen",
    name: "Ibuprofen",
    category: "analgesic",
    indications: ["Mild–moderate pain", "Fever", "Inflammatory conditions", "Patent ductus arteriosus closure"],
    doses: [
 {
  "min": 5,
  "max": 10,
  "unit": "mg/kg",
  "perKg": true,
  "route": "PO",
  "minAgeMonths": 6,
  "maxDose": "400 mg/dose",
  "maxSingleDose_num": 400,
  "maxDailyDosePerKg_num": 40,
  "maxDailyDose_num": 2400,
  "frequency": "Every 6–8 hr (max 40 mg/kg/day)",
  "label": "PER DOSE — infant/child 6 mo and over, oral analgesic/antipyretic (HL PO 6 mo and over; 3 to under 6 mo is IV Caldolor single-dose only, a different product/route)",
  "notes": "HL PO infant/child 6 mo and over: 5-10 mg/kg/dose Q6-8 hr, max lesser of 40 mg/kg/day or 2400 mg/day (Harriet Lane 24e p.1032)."
 }
],
    contraindications: ["Renal impairment (GFR < 30)", "Active GI bleed", "Dehydration/hypovolemia", "< 6 months age for oral analgesic/antipyretic use (HL PO 6 mo and over)", "Platelet dysfunction", "NSAIDs hypersensitivity"],
    warnings: ["WHO 2024: Avoid in dehydrated children — risk of acute kidney injury", "Avoid concomitant use with other NSAIDs or corticosteroids"],
    formulations: ["100 mg/5 mL suspension", "200 mg tablets", "400 mg tablets"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "30–50 mL/min/1.73m²", adjustment: "Use with extreme caution; reduce dose and ensure adequate hydration" },
      { gfr: "< 30 mL/min/1.73m²", adjustment: "AVOID — risk of acute kidney injury, fluid retention, hyperkalemia" },
    ],
    reference: "WHO PF 2024 | Harriet Lane 24e Ch.31, p.1032",
  },
  {
    id: "cefoperazone-sulbactam",
    name: "Cefoperazone-Sulbactam",
    category: "antibiotic",
    indications: ["Severe bacterial infections", "Hospital-acquired infections"],
    doses: [
      { min: 40, max: 80, unit: "mg/kg/day", perKg: true, route: "IV", frequency: "Divided q12 hr (cefoperazone component)", label: "IV (Sulbacef) — infant/child 1 mo and over, mg/kg/day ÷ q12h — daily total, NOT a single dose (unit sheet; neonatal dose not stated)", minAgeMonths: 1 },
    ],
    warnings: ["Bleeding risk: vitamin K-related hypoprothrombinaemia — check PT on prolonged therapy", "Alcohol intolerance (disulfiram-like) — note even though rarely relevant in children"],
    formulations: ["1 g / 500 mg (2:1) vials", "1.5 g vials"],
    reference: "unit PEADS dose sheet (40–120 mg/kg/day ÷ q12h; unit practice) | product-label paediatric dosing (no Harriet Lane 24e monograph)",
  },
  {
    id: "ampicillin-sulbactam",
    name: "Ampicillin-Sulbactam",
    category: "antibiotic",
    indications: ["Respiratory infections", "Intra-abdominal infections", "Skin/soft tissue infections"],
    doses: [
 {
  "value": 100,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Divided every 12 hr (ampicillin component)",
  "label": "Premature neonate (daily total) — neonatal only",
  "maxDailyDose_num": 8000,
  "notes": "Daily total 100 mg/kg/day divided every 12 hours in premature neonates (ampicillin component).",
  "maxAgeMonths": 1, "maxAgeExclusive": true,
  "doseBasis": "per-day"
 },
 {
  "value": 100,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Divided every 8 hr (ampicillin component)",
  "label": "Full-term neonate (daily total) — neonatal only",
  "maxDailyDose_num": 8000,
  "notes": "Daily total 100 mg/kg/day divided every 8 hours in full-term neonates (ampicillin component).",
  "maxAgeMonths": 1, "maxAgeExclusive": true,
  "doseBasis": "per-day"
 },
 {
  "min": 100,
  "max": 200,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Divided every 6 hr (ampicillin component)",
  "label": "Child — mild/moderate infection (daily total) (age: at least 1 mo)",
  "maxDose": "8000 mg/day",
  "maxDailyDose_num": 8000,
  "notes": "Daily total 100–200 mg/kg/day divided every 6 hours (ampicillin component), maximum 8 g ampicillin/day. Daily total, not a single dose.",
  "minAgeMonths": 1,
  "doseBasis": "per-day"
 }
],
    warnings: ["Check for penicillin cross-reactivity in penicillin allergy"],
    formulations: ["750 mg / 1.5 g / 3 g vials (2:1)"],
    reference: "Harriet Lane 24e Ch.31, p.867 (Ampicillin/sulbactam monograph)",
  },
  {
    id: "cephradine",
    name: "Cephradine",
    category: "antibiotic",
    indications: ["Respiratory infections", "UTI", "Skin infections"],
    doses: [
 {
  "min": 25,
  "max": 50,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "PO",
  "frequency": "Divided q6–12 hr · max 4 g/day",
  "label": "Oral (Velosef) — daily total, NOT a single dose (product label; no HL monograph) (age: at least 1 mo)",
  "maxDailyDose_num": 4000,
  "maxDose": "4000 mg/day",
  "minAgeMonths": 1,
  "notes": "Product-label dose (no Harriet Lane 24e monograph; Nelson 22e checked, no dose table): daily total capped at 4 g/day as stated; not a neonatal dose."
 }
],
    warnings: ["Check cephalosporin allergy"],
    formulations: ["250 mg / 500 mg capsules", "125 mg/5 mL suspension"],
    reference: "No Harriet Lane 24e monograph — Nelson 22e checked; dose per current product label / local formulary where Nelson gives no dose table",
  },
  {
    id: "praziquantel",
    name: "Praziquantel",
    category: "antiparasitic",
    indications: ["Schistosomiasis", "Tapeworm infections"],
    doses: [
      { min: 20, max: 25, unit: "mg/kg", perKg: true, route: "PO", frequency: "3 doses in one day, every 4–6 hr (3 doses total 60–75 mg/kg/day; figure by species — see notes)", label: "1-day course — child/adolescent 4 yr and over, with food (WHO/Nelson; named source)", minAgeMonths: 48, notes: "Named-source regimen (WHO/Nelson; no Harriet Lane 24e monograph): 20-25 mg/kg/dose PO with food, 3 doses in one day every 4-6 hr (3 x 20-25 = 60-75 mg/kg/day; the per-dose figure depends on species/indication, not a free choice). Confirm species/indication and total daily dose before prescribing; specialist/ID advice for neurocysticercosis or ocular disease." },
    ],
    warnings: ["Dizziness/somnolence may occur", "Steroid cover and specialist input essential in neurocysticercosis"],
    formulations: ["600 mg tablets"],
    reference: "WHO | Nelson 22e (no Harriet Lane 24e monograph)",
  },
  {
    id: "artesunate",
    name: "Artesunate",
    category: "antiparasitic",
    indications: ["Severe malaria (falciparum)"],
    doses: [
      { value: 2.4, unit: "mg/kg", perKg: true, route: "IV / IM", frequency: "At 0, 12 and 24 hr, then daily until oral therapy is possible", label: "Severe malaria — neonate/infant/child/adolescent, all ages, 20 kg and over only (WHO)", minWeightKg: 20 },
      { value: 3, unit: "mg/kg", perKg: true, route: "IV / IM", frequency: "At 0, 12 and 24 hr, then daily (higher dose under 20 kg)", label: "Severe malaria — neonate/infant/child/adolescent, all ages, under 20 kg only (WHO)", maxWeightKg: 20, maxWeightExclusive: true },
    ],
    warnings: ["A complete oral ACT course after IV therapy is essential", "Post-artesunate delayed hemolysis — Hb follow-up"],
    formulations: ["60 mg vial (with bicarbonate diluent)"],
    reference: "WHO Malaria Guidelines 2023",
  },
  {
    id: "quinine",
    name: "Quinine",
    category: "antiparasitic",
    indications: ["Severe malaria (when artesunate is unavailable)"],
    doses: [
      { value: 20, unit: "mg/kg", perKg: true, route: "IV over 4 hr", maxDose: "1400 mg", maxSingleDose_num: 1400, frequency: "Single IV loading dose over 4 hr (WHO), then maintenance every 8 hr", label: "Loading dose (quinine salt) — severe malaria, all ages, if no IV quinine given previously (WHO)", notes: "WHO severe-malaria loading dose, max 1400 mg; omit/reduce if quinine or mefloquine already given. Never IV push." },
      { value: 10, unit: "mg/kg", perKg: true, route: "IV over 2–4 hr / PO", frequency: "Every 8 hr", label: "Maintenance (salt) — severe malaria, all ages (WHO; WHO states no mg maximum for maintenance — no structured cap)", notes: "WHO severe-malaria maintenance: 10 mg/kg (salt) IV over 2-4 hr / PO every 8 hr after the loading dose; the 1400 mg cap belongs to the loading row only. Never IV push; monitor glucose, QT and cinchonism." },
    ],
    warnings: ["HYPOGLYCAEMIA: glucose monitoring is essential", "QT prolongation, cinchonism (kaan bajna)", "Never IV push — always slow infusion"],
    formulations: ["300 mg/mL injection", "300 mg tablets"],
    reference: "WHO Malaria Guidelines (no Harriet Lane 24e monograph)",
  },
  {
    id: "verapamil",
    name: "Verapamil",
    category: "cardiovascular",
    indications: ["SVT (after adenosine / specialist)", "Hypertension (oral)"],
    doses: [
      { min: 0.1, max: 0.2, unit: "mg/kg", perKg: true, route: "IV over 2–3 min", maxDose: "5 mg/dose", maxSingleDose_num: 5, maxCumulativeDose_num: 15, minAgeMonths: 12, frequency: "May repeat once after 15–30 min (cumulative maximum 15 mg)", label: "IV — SVT (age ≥1 year only) — per dose, not the daily total" },
      { min: 1, max: 5, unit: "mg/kg/day", perKg: true, route: "PO", frequency: "Divided every 8 hr", label: "Oral — child 1 yr and over, daily total (avoid in infants: hypotension risk)", minAgeMonths: 12, maxDailyDose_num: 480, notes: "Daily total divided every 8 hours; do not exceed adult daily maximum." },
    ],
    warnings: ["Avoid IV under 1 year — cardiovascular collapse risk", "Do not give IV with a beta-blocker", "Do not give in WPW / wide-complex tachycardia without specialist input"],
    formulations: ["5 mg/2 mL injection", "40 mg / 80 mg tablets"],
    reference: "PALS | No Harriet Lane 24e monograph — Nelson 22e checked; dose per current product label / local formulary where Nelson gives no dose table",
  },
  {
    id: "procainamide",
    name: "Procainamide",
    highAlert: true,
    category: "cardiovascular",
    indications: ["SVT", "Ventricular tachycardia with pulses"],
    doses: [
      { value: 15, unit: "mg/kg", perKg: true, route: "IV over 30–60 min", frequency: "Single loading dose (not a repeated bolus)", maxDose: "1000 mg/dose", maxSingleDose_num: 1000, label: "PALS loading — perfusing SVT/VT, neonate/infant/child/adolescent, all ages", notes: "15 mg/kg IV over 30–60 min (maximum about 1 g). Stop for hypotension or QRS widening over 50%. Maintenance infusion is specialist-led." },
    ],
    warnings: ["Continuous ECG and BP monitoring during infusion", "STOP if QRS widens by more than 50% or hypotension develops", "Do not load at the same time as amiodarone (PALS)"],
    formulations: ["100 mg/mL injection"],
    reference: "PALS 2025 (no Harriet Lane 24e monograph)",
  },
  {
    id: "protamine",
    name: "Protamine Sulfate",
    highAlert: true,
    category: "antidote",
    indications: ["Heparin reversal (post-CPB / bleeding)"],
    doses: [
      {"unit": "mg/dose", "perKg": false, "route": "IV slow (max 5 mg/min)", "frequency": "Single IV dose by heparin units and elapsed time", "label": "Child/adolescent — heparin antidote, dose by heparin units not weight, not calculated (see notes)", "calculable": false, "doseBasis": "non-calculable", "notes": "Harriet Lane 24e p.1187-1188: 1 mg protamine neutralises about 115 units porcine intestinal heparin, or 100 units (1 mg) low-molecular-weight heparin; the fraction given falls with time since the heparin dose (under 0.5 hr 100%; 0.5-1 hr 50-75%; 1-2 hr 37.5-50%; 2 hr and over 25-37.5%). Maximum 50 mg/dose IV, maximum infusion rate 5 mg/min. Deep SC heparin and enoxaparin regimens differ in the monograph. There is no mg/kg dose — calculate from the heparin actually given, with senior/haematology input."},
    ],
    warnings: ["Severe hypotension with rapid IV — always give slowly", "The longer since heparin was given, the less protamine is needed"],
    formulations: ["10 mg/mL injection"],
    reference: "Harriet Lane 24e Ch.31, p.1187 (Protamine Sulfate monograph)",
  },
  {
    id: "insulin-glargine",
    name: "Insulin Glargine",
    highAlert: true,
    category: "endocrine",
    indications: ["Diabetes mellitus — basal insulin"],
    doses: [
      { min: 0.2, max: 0.5, unit: "units/kg/day", perKg: true, route: "SC", frequency: "Once daily at the same time — diabetes team protocol", label: "Basal insulin (Lantus) — child/adolescent 12 mo and over, daily total, NOT a single dose (ISPAD; neonatal diabetes specialist)", minAgeMonths: 12 },
    ],
    warnings: ["NEVER give IV and do not mix with other insulin", "Hypoglycaemia — glucose monitoring essential"],
    formulations: ["100 units/mL pen / vial"],
    reference: "ISPAD 2022 | Harriet Lane 24e Ch.31, p.1043 (Insulin preparations monograph)",
  },
  {
    id: "insulin-aspart",
    name: "Insulin Aspart",
    highAlert: true,
    category: "endocrine",
    indications: ["Diabetes mellitus — meal/correction bolus"],
    doses: [
      { min: 0.05, max: 0.15, unit: "units/kg", perKg: true, route: "SC", frequency: "With meals / correction — per diabetes team sliding scale", label: "Rapid bolus (NovoRapid) — child/adolescent 12 mo and over (named ISPAD source; no structured cap — sliding scale only; neonatal diabetes specialist)", minAgeMonths: 12, notes: "Named-source row (ISPAD 2022; Harriet Lane insulin preparations monograph gives no fixed meal-bolus figure): 0.05-0.15 units/kg SC with meals/correction per diabetes-team sliding scale only. No structured unit cap — dose is set by glucose, carbohydrate and correction factor, never by this range alone." },
    ],
    warnings: ["Highest hypoglycaemia risk — give only when food is ready", "IV only within DKA protocol/infusion (regular insulin preferred)"],
    formulations: ["100 units/mL pen / vial"],
    reference: "ISPAD 2022 | Harriet Lane 24e Ch.31, p.1043 (Insulin preparations monograph)",
  },
  {
    id: "melatonin",
    name: "Melatonin",
    category: "sedative",
    indications: ["Sleep onset difficulty", "Procedural sleep (EEG) adjunct"],
    doses: [
      { min: 1, max: 5, unit: "mg", perKg: false, route: "PO", frequency: "30–60 min before bedtime", label: "Age-banded bedtime dose — see notes (not weight-calculable)" , calculable: false, doseBasis: "non-calculable", notes: "This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing." },
    ],
    warnings: ["Morning grogginess may occur", "Long-term use only under specialist care"],
    formulations: ["1 mg / 3 mg / 5 mg tablets"],
    reference: "BNFc | No Harriet Lane 24e monograph — Nelson 22e checked; dose per current product label / local formulary where Nelson gives no dose table",
  },
  {
    id: "racecadotril",
    name: "Racecadotril",
    category: "gastrointestinal",
    indications: ["Acute watery diarrhoea — adjunct to ORS"],
    doses: [
      { value: 1.5, unit: "mg/kg", perKg: true, route: "PO", frequency: "3 times daily (maximum 7 days)", label: "PER DOSE — infant/child 3 mo and over, acute watery diarrhoea adjunct to ORS (ESPGHAN/product-label named source; no HL monograph)", notes: "Named-source row (ESPGHAN guidance / product-label paediatric dosing; no Harriet Lane 24e monograph): 1.5 mg/kg/dose PO 3 times daily, maximum 7 days, as an adjunct to oral rehydration — continue ORS. Figure provenance is the ESPGHAN/product-label reference in the reference field, not HL. No structured mg cap stated in the named source as encoded here.", minAgeMonths: 3 },
    ],
    warnings: ["This is NOT a substitute for ORS — adjunct only", "Seek medical review for bloody diarrhoea / high fever"],
    formulations: ["10 mg / 30 mg sachets", "100 mg capsules"],
    reference: "ESPGHAN | product-label paediatric dosing (no Harriet Lane 24e monograph)",
  },
  {
    id: "carbimazole",
    name: "Carbimazole",
    highAlert: true,
    category: "endocrine",
    indications: ["Hyperthyroidism (Graves disease)"],
    doses: [
      {"min": 0.25, "max": 0.5, "unit": "mg/kg/day", "perKg": true, "route": "PO", "frequency": "Once daily — endocrine team", "doseBasis": "per-day", "label": "Antithyroid dose-titration starting dose — child 12 mo and over, daily total, NOT a single dose (ETA 2022 named source; no structured cap — endocrine titration only)", "notes": "2022 European Thyroid Association paediatric Graves guideline: initial carbimazole 0.25-0.75 mg/kg/day once daily; with a dose-titration approach a starting dose of 0.25-0.5 mg/kg/day (this row) normalises thyroid hormones in most patients in 4-6 weeks, then the dose is reduced 25-50% by thyroid function. Larger doses up to 0.75 mg/kg/day are for more severe, symptomatic cases, and block-and-replace starts at 0.75 mg/kg/day — endocrine decisions, not calculated as this row. Other protocols differ (for example NHS SPEG starts 0.75 mg/kg/day, initial dose not over 40 mg/day), so follow the treating endocrine team's protocol. No structured mg cap is set because the ETA range states none; agranulocytosis warning — stop and check neutrophils with fever/sore throat. Neonatal/infant hyperthyroidism differs.", "minAgeMonths": 12},
    ],
    warnings: ["Agranulocytosis: urgent CBC if sore throat/fever develops", "Prodrug of methimazole"],
    formulations: ["5 mg / 20 mg tablets"],
    reference: "BNFc | ETA pediatric guidance",
  },
  {
    id: "dipyridamole",
    name: "Dipyridamole",
    category: "hematologic",
    indications: ["Antiplatelet adjunct (cardiac prosthetic valves/shunts)", "Kawasaki disease adjunct"],
    doses: [
      { min: 3, max: 6, unit: "mg/kg/day", perKg: true, route: "PO", frequency: "Divided q8 hr", label: "Antiplatelet (Persantin) — child 12 mo and over, daily total, NOT a single dose (named BNF for Children source; no structured cap)", minAgeMonths: 12, notes: "Named-source row (BNF for Children; no Harriet Lane 24e monograph, Nelson 22e checked): 3-6 mg/kg/day PO divided q8 hr, daily total not a single dose. No structured mg cap is stated for this row in the app; specialist/cardiology direction, usually combined with aspirin." },
    ],
    warnings: ["Hypotension / headache may occur", "Usually combined with aspirin"],
    formulations: ["25 mg / 75 mg tablets", "100 mg SR"],
    reference: "BNF for Children (no Harriet Lane 24e monograph; Nelson 22e checked)",
  },
  {
    id: "ivabradine",
    name: "Ivabradine",
    category: "cardiovascular",
    indications: ["Heart failure due to dilated cardiomyopathy (≥6 months, sinus rhythm)"],
    doses: [
      { min: 0.05, max: 0.2, unit: "mg/kg/dose", perKg: true, route: "PO", maxDose: "7.5 mg/dose", maxSingleDose_num: 7.5, minAgeMonths: 6, maxAgeMonths: 12, maxAgeExclusive: true, frequency: "Every 12 hr with food · start 0.05, titrate every 2 weeks to max 0.2 mg/kg/dose at 6 to under 12 mo", label: "PER DOSE — heart failure (Corlanor), age 6 to under 12 mo", notes: "FDA pediatric labeling named source (no Harriet Lane 24e ivabradine monograph): start 0.05 mg/kg/dose PO BID with food at 6 to under 12 mo, titrate every 2 weeks to max 0.2 mg/kg/dose, max 7.5 mg/dose structured. Heart-rate/BP monitoring per cardiology." },
      { min: 0.05, max: 0.3, unit: "mg/kg/dose", perKg: true, route: "PO", maxDose: "7.5 mg/dose", maxSingleDose_num: 7.5, minAgeMonths: 12, frequency: "Every 12 hr with food · start 0.05, titrate every 2 weeks to max 0.3 mg/kg/dose at 1 yr and over", label: "PER DOSE — heart failure (Corlanor), age 1 yr and over" },
    ],
    warnings: ["Bradycardia — HR monitoring essential", "Sinus rhythm only; not in AF", "Interaction with grapefruit / strong CYP3A4 inhibitors"],
    formulations: ["5 mg / 7.5 mg tablets", "1 mg/mL oral solution"],
    reference: "FDA pediatric labeling (DCM heart failure)",
  },
  {
    id: "hyoscine-butylbromide",
    name: "Hyoscine Butylbromide",
    category: "gastrointestinal",
    indications: ["GI / urinary smooth-muscle spasm", "Abdominal colic"],
    doses: [
      { min: 10, max: 20, unit: "mg", perKg: false, route: "PO", frequency: "6–11 years: 10 mg three times daily · 12–17 years: 20 mg four times daily", label: "Age-banded dose — see frequency/notes (not a single fixed dose for all ages)" , calculable: false, doseBasis: "non-calculable", notes: "This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing." },
      { min: 5, max: 20, unit: "mg", perKg: false, route: "IM / IV", frequency: "Acute spasm: 2–5 years 5 mg (max 15/day) · 6–11 years 5–10 mg (max 30/day) · 12–17 years 20 mg (max 80/day)", label: "Age-banded dose — see frequency/notes (not a single fixed dose for all ages)" , calculable: false, doseBasis: "non-calculable", notes: "This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing." },
    ],
    warnings: ["Anticholinergic: tachycardia, dry mouth, urinary retention", "IV caution in cardiac disease (MHRA warning)", "Tablets not licensed under 6 years (syrup form differs)"],
    formulations: ["10 mg tablets", "20 mg/mL injection", "1 mg/mL (0.1%) syrup"],
    reference: "BNFc — Hyoscine butylbromide",
  },
  {
    id: "hydroxyurea",
    name: "Hydroxyurea",
    highAlert: true,
    category: "hematologic",
    indications: ["Sickle cell disease — to raise HbF"],
    doses: [
      { min: 15, max: 20, unit: "mg/kg/day", perKg: true, route: "PO", frequency: "Once daily (haematology titration, maximum 35 mg/kg/day)", label: "Sickle cell — infant/child 9 mo and over, daily total, NOT a single dose (NHLBI)", minAgeMonths: 9, maxDailyDosePerKg_num: 35, notes: "Start 15–20 mg/kg/day once daily; haematology titration to maximum 35 mg/kg/day (daily total)." },
    ],
    warnings: ["Myelosuppression — CBC every 2–4 weeks initially", "Teratogenic — adolescents in counseling"],
    formulations: ["500 mg capsules"],
    reference: "NHLBI Sickle Cell guidance | No Harriet Lane 24e monograph — Nelson 22e checked; dose per current product label / local formulary where Nelson gives no dose table",
  },
  {
    id: "thiopental",
    name: "Thiopental",
    highAlert: true,
    category: "sedative",
    indications: ["Anesthesia induction", "Refractory status epilepticus (specialist infusion)"],
    doses: [
      { min: 5, max: 6, unit: "mg/kg", perKg: true, route: "IV", maxDose: "500 mg", frequency: "Single induction dose (infants may need 7–8 mg/kg)", label: "Induction (Pentothal) — neonate/infant/child/adolescent, all ages" },
    ],
    warnings: ["Hypotension and apnoea — airway team must be ready", "Porphyria in contraindicated", "Intra-arterial injection is extremely dangerous"],
    formulations: ["500 mg vial (25 mg/mL bana kar)"],
    reference: "Nelson 22e | product label (no Harriet Lane 24e monograph)",
  },
  {
    id: "sodium-thiosulfate",
    name: "Sodium Thiosulfate",
    category: "antidote",
    indications: ["Cyanide poisoning (adjunct)", "Calciphylaxis (specialist)"],
    doses: [
      { value: 250, unit: "mg/kg", perKg: true, route: "IV", maxDose: "12.5 g", label: "Cyanide antidote — neonate/infant/child/adolescent, all ages, 25% solution 1 mL/kg" },
    ],
    warnings: ["Hydroxocobalamin is now first choice; this is an adjunct/alternative", "Do not confuse with methaemoglobinaemia agents (nitrites)"],
    formulations: ["25% (250 mg/mL) injection"],
    reference: "Toxicology references | product label (no Harriet Lane 24e monograph)",
  },
  {
    id: "hydroxocobalamin",
    name: "Hydroxocobalamin",
    category: "antidote",
    indications: ["Cyanide poisoning (smoke inhalation)"],
    doses: [
      { value: 70, unit: "mg/kg", perKg: true, route: "IV over 15 min", maxDose: "5 g", maxSingleDose_num: 5000, frequency: "Single IV dose over 15 min (any repeat only per Cyanokit label / toxicology advice)", label: "Cyanide antidote (Cyanokit) — neonate/infant/child/adolescent, all ages", notes: "Named-source row (FDA Cyanokit labeling; Nelson 22e antidote table 70 mg/kg IV, adult 5 g) - no Harriet Lane 24e monograph dose." },
    ],
    warnings: ["Urine and skin turn red for 2–5 days — interferes with labs (creatinine/Hb)", "BP may rise"],
    formulations: ["5 g vial (Cyanokit)"],
    reference: "FDA Cyanokit labeling | Nelson 22e (no Harriet Lane 24e monograph)",
  },
  {
    id: "trihexyphenidyl",
    name: "Trihexyphenidyl",
    category: "other",
    indications: ["Drug-induced dystonia / parkinsonism", "Dystonia (cerebral palsy adjunct)"],
    doses: [
      { min: 0.05, max: 0.1, unit: "mg/kg/day", perKg: true, route: "PO", frequency: "Divided q8 hr · slowly titrate (max ~0.3 mg/kg/day)", label: "Anticholinergic — child 12 mo and over, dystonia (Artane) daily total, NOT a single dose (BNF for Children)", minAgeMonths: 12 },
    ],
    warnings: ["Anticholinergic effects: confusion, urinary retention, constipation", "Do not stop abruptly"],
    formulations: ["2 mg / 5 mg tablets"],
    reference: "BNF for Children (no Harriet Lane 24e monograph)",
  },
  {
    id: "deferasirox",
    name: "Deferasirox",
    category: "other",
    indications: ["Chronic iron overload (transfusional)"],
    doses: [
      { min: 20, max: 30, unit: "mg/kg/day", perKg: true, route: "PO", frequency: "Once daily on an empty stomach (dispersible form — specialist titration)", label: "Iron chelation (Exjade) — child 2 yr and over, daily total, NOT a single dose (FDA labeling named source; no HL monograph, no structured cap)", notes: "FDA Exjade labeling named-source row (no Harriet Lane monograph): 20-30 mg/kg/day PO once daily on an empty stomach, specialist titration by ferritin/iron burden and renal/hepatic monitoring. No structured mg cap in this app.", minAgeMonths: 24 },
    ],
    warnings: ["Renal and liver monitoring essential (creatinine, LFTs)", "GI bleed risk — caution with NSAIDs"],
    formulations: ["125 mg / 250 mg / 500 mg dispersible tablets"],
    reference: "FDA Exjade labeling (no Harriet Lane 24e monograph)",
  },
  {
    id: "penicillamine",
    name: "Penicillamine",
    category: "other",
    indications: ["Wilson disease", "Cystinuria", "Lead poisoning (specialist)"],
    doses: [
      { min: 10, max: 20, unit: "mg/kg/day", perKg: true, route: "PO", maxDose: "1000 mg/day", maxDailyDose_num: 1000, frequency: "Divided q8–12 hr on an empty stomach — specialist", label: "Chelator (Wilson disease) — child 12 mo and over, daily total, NOT a single dose (named Nelson/BNFc source; max 1000 mg/day structured)", minAgeMonths: 12, notes: "Named-source row (no Harriet Lane 24e monograph): Nelson 22e Wilson disease child dose 20 mg/kg/day rounded to the nearest 250 mg in divided doses before meals (adult maximum 1000-1500 mg/day); app range 10-20 mg/kg/day PO divided q8-12 hr on an empty stomach per named BNF for Children source, maximum 1 g/day structured as 1000 mg/day. Specialist use with pyridoxine, renal and bone-marrow monitoring." },
    ],
    warnings: ["Give pyridoxine (B6) supplement alongside", "Renal/bone-marrow monitoring; proteinuria check"],
    formulations: ["250 mg capsules/tablets"],
    reference: "Nelson 22e | BNF for Children (no Harriet Lane 24e monograph)",
  },
  {
    id: "levocarnitine",
    name: "Levocarnitine",
    category: "vitamin",
    indications: ["Carnitine deficiency", "Valproate-induced hyperammonemia (adjunct)"],
    doses: [
      { min: 50, max: 100, unit: "mg/kg/day", perKg: true, route: "PO", frequency: "Divided q8–12 hr · max 3 g/day", label: "Primary carnitine deficiency, oral — child 12 mo and over, daily total, NOT a single dose (HL Child; max 3 g/day)", minAgeMonths: 12, maxDailyDose_num: 3000, maxDose: "3000 mg/day", notes: "Oral primary-deficiency dosing capped at 3 g/day as stated in the monograph. Secondary deficiency IV loading/maintenance and severe hyperammonaemia protocols differ — specialist protocol, not this row." },
    ],
    warnings: ["Diarrhoea / fishy odour may occur", "Consult poison centre in severe valproate toxicity"],
    formulations: ["1 g/10 mL oral solution", "200 mg/mL injection", "330 mg tablets"],
    reference: "Harriet Lane 24e Ch.31, p.1074 (Levocarnitine monograph)",
  },
  {
    id: "vitamin-a",
    name: "Vitamin A",
    category: "vitamin",
    indications: ["Vitamin A deficiency / xerophthalmia", "Measles adjunct (WHO)"],
    doses: [
      { min: 50000, max: 200000, unit: "IU", perKg: false, route: "PO", frequency: "Age bands: <6 mo 50,000 · 6–12 mo 100,000 · >12 mo 200,000 IU — on days 1, 2 and 14 (WHO)", label: "WHO xerophthalmia / severe vitamin A deficiency — age-banded, see frequency (not routine supplementation, not a single fixed dose)" , calculable: false, doseBasis: "non-calculable", notes: "This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing." },
    ],
    warnings: ["Toxicity with excess dose (bulging fontanelle, vomiting)", "Caution with high dose in adolescent pregnancy"],
    formulations: ["50,000 IU / 100,000 IU / 200,000 IU capsules"],
    reference: "WHO Vitamin A guidance",
  },
  {
    id: "tinidazole",
    name: "Tinidazole",
    category: "antiparasitic",
    indications: ["Giardiasis", "Intestinal amebiasis"],
    doses: [
      { value: 50, unit: "mg/kg", perKg: true, route: "PO", maxDose: "2 g", label: "Giardiasis — child 3 yr and over, single dose (Fasigyn), per dose not daily total (FDA labeling)", minAgeMonths: 36 },
      { value: 50, unit: "mg/kg/day", perKg: true, route: "PO with food", maxDose: "2000 mg/day", maxDailyDose_num: 2000, frequency: "Once daily x 3 days (intestinal); liver abscess 3-5 days", label: "Amebiasis — child/adolescent 3 yr and over, daily total, NOT a single dose (FDA labeling)", minAgeMonths: 36, doseBasis: "per-day", notes: "FDA tinidazole: paediatric over 3 yr 50 mg/kg/day up to 2 g/day (intestinal 3 days; amebic liver abscess 3-5 days, monitor closely beyond 3 days)." },
    ],
    warnings: ["Metallic taste, nausea aam is", "Alcohol from disulfiram-like reaction (adolescents to samjhayein)"],
    formulations: ["500 mg tablets"],
    reference: "FDA Fasigyn labeling | Nelson 22e (no Harriet Lane 24e monograph)",
  },
  {
    id: "secnidazole",
    name: "Secnidazole",
    category: "antiparasitic",
    indications: ["Giardiasis", "Amebiasis"],
    doses: [
      { value: 30, unit: "mg/kg", perKg: true, route: "PO", maxDose: "2 g", frequency: "Single dose", maxSingleDose_num: 2000, label: "Single dose (Secnidal) — child/adolescent 12 mo and over, specialist/product-label indication (named source; neonatal use not established)", minAgeMonths: 12 },
    ],
    warnings: ["Single-dose therapy — give with food"],
    formulations: ["1 g tablets", "500 mg tablets"],
    reference: "Product label (no Harriet Lane 24e monograph; Nelson 22e checked)",
  },
  {
    id: "nitazoxanide",
    name: "Nitazoxanide",
    category: "antiparasitic",
    indications: ["Cryptosporidium diarrhea", "Giardia diarrhea"],
    doses: [
      { value: 100, unit: "mg", perKg: false, route: "PO with food", frequency: "Every 12 hr x 3 days", label: "Alinia suspension — child 1-3 yr (FDA age band)", minAgeMonths: 12, maxAgeMonths: 48, maxAgeExclusive: true, notes: "FDA Alinia: 1-3 yr 100 mg (5 mL suspension) every 12 hr with food x 3 days. Tablets must not be given at 11 yr or under." },
      { value: 200, unit: "mg", perKg: false, route: "PO with food", frequency: "Every 12 hr x 3 days", label: "Alinia suspension — child 4-11 yr (FDA age band)", minAgeMonths: 48, maxAgeMonths: 144, maxAgeExclusive: true, notes: "FDA Alinia: 4-11 yr 200 mg (10 mL suspension) every 12 hr with food x 3 days." },
      { value: 500, unit: "mg", perKg: false, route: "PO with food", frequency: "Every 12 hr x 3 days", label: "Alinia — adolescent 12 yr and over (FDA age band)", minAgeMonths: 144, notes: "FDA Alinia: 12 yr and over 500 mg every 12 hr with food x 3 days." },
    ],
    warnings: ["Give with food", "Urine may turn green-yellow (harmless)"],
    formulations: ["100 mg/5 mL suspension", "500 mg tablets"],
    reference: "FDA Alinia labeling",
  },
  {
    id: "diethylcarbamazine",
    name: "Diethylcarbamazine",
    category: "antiparasitic",
    indications: ["Lymphatic filariasis"],
    doses: [
      { value: 6, unit: "mg/kg/day", perKg: true, route: "PO", frequency: "Divided q8 hr × 12 days", label: "DEC — filariasis, child/adolescent 12 mo and over, daily total, NOT a single dose (WHO named source; no HL monograph; WHO states no mg maximum — no structured cap)", minAgeMonths: 12, notes: "WHO filariasis guidance named source (no Harriet Lane monograph): 6 mg/kg/day PO divided q8 hr x 12 days for lymphatic filariasis; species, co-infection (onchocerciasis/loiasis) and Mazzotti-reaction precautions require specialist/ID direction — do not use as a generic antiparasitic dose." },
    ],
    warnings: ["Mazzotti-type reaction (fever, rash) may occur as microfilariae die"],
    formulations: ["50 mg / 100 mg tablets"],
    reference: "WHO Filariasis guidance",
  },
  {
    id: "sodium-stibogluconate",
    name: "Sodium Stibogluconate",
    category: "antiparasitic",
    indications: ["Visceral leishmaniasis (kala-azar)", "Cutaneous leishmaniasis (specialist)"],
    doses: [
      { value: 20, unit: "mg/kg/day", perKg: true, route: "IV / IM", maxDose: "850 mg/day", frequency: "Once daily × 20–28 days (dose as pentavalent antimony, SbV)", label: "Kala-azar (Pentostam) — infant/child/adolescent 1 mo and over daily total, NOT a single dose (WHO)", minAgeMonths: 1 },
    ],
    warnings: ["ECG (QT), amylase/lipase and LFT monitoring essential", "Prolonged course — specialist supervision essential"],
    formulations: ["100 mg SbV/mL injection"],
    reference: "WHO Leishmaniasis guidance",
  },
  {
    id: "miltefosine",
    name: "Miltefosine",
    category: "antiparasitic",
    indications: ["Visceral leishmaniasis"],
    doses: [
      { value: 100, unit: "mg/day", perKg: false, route: "PO", frequency: "50 mg every 12 hr × 28 days", label: "Kala-azar (Impavido) — adolescent/adult 12 yr and over, weight 30-44 kg, daily total 100 mg/day (FDA label)", minAgeMonths: 144, minWeightKg: 30, maxWeightKg: 44, doseBasis: "per-day", notes: "Weight-band dosing: 30-44 kg receives 50 mg PO q12h (100 mg/day). Under 30 kg is outside the labelled weight bands — specialist decision, no dose calculated here." },
      { value: 150, unit: "mg/day", perKg: false, route: "PO", frequency: "50 mg every 8 hr × 28 days", label: "Kala-azar (Impavido) — adolescent/adult 12 yr and over, weight 45 kg and over, daily total 150 mg/day (FDA label)", minAgeMonths: 144, minWeightKg: 45, doseBasis: "per-day", notes: "Weight-band dosing: 45 kg and over receives 50 mg PO q8h (150 mg/day)." },
    ],
    warnings: ["Teratogenic — pregnancy prevention essential in adolescent girls", "GI upset aam; creatinine/LFT check"],
    formulations: ["50 mg capsules"],
    reference: "FDA Impavido labeling | WHO",
  },
  {
    id: "remdesivir",
    name: "Remdesivir",
    category: "antiviral",
    indications: ["COVID-19 (hospitalized, ≥28 days / ≥3 kg)"],
    doses: [
 {
  "value": 5,
  "unit": "mg/kg",
  "perKg": true,
  "route": "IV",
  "maxDose": "200 mg/dose",
  "maxSingleDose_num": 200,
  "minAgeMonths": 1,
  "minWeightKg": 3,
  "maxWeightKg": 40,
  "maxWeightExclusive": true,
  "label": "Day 1 loading — weight 3 to under 40 kg (age: at least 1 mo)",
  "notes": "Weight-banded label dosing: 3 to under 40 kg receives 5 mg/kg on day 1 (maximum 200 mg); at 40 kg and above use the fixed-dose row below. Age at least 28 days."
 },
 {
  "value": 2.5,
  "unit": "mg/kg",
  "perKg": true,
  "route": "IV",
  "maxDose": "100 mg/dose",
  "maxSingleDose_num": 100,
  "minAgeMonths": 1,
  "minWeightKg": 3,
  "maxWeightKg": 40,
  "maxWeightExclusive": true,
  "frequency": "Once daily from day 2",
  "label": "Maintenance — weight 3 to under 40 kg (age: at least 1 mo)",
  "notes": "2.5 mg/kg once daily (maximum 100 mg) only from 3 to under 40 kg; at 40 kg and above use the fixed-dose row below."
 },
 {
  "value": 200,
  "unit": "mg",
  "perKg": false,
  "route": "IV",
  "minAgeMonths": 1,
  "minWeightKg": 40,
  "doseBasis": "fixed",
  "label": "Day 1 loading — 40 kg and over (fixed) (age: at least 1 mo)",
  "notes": "Fixed 200 mg IV on day 1 at 40 kg and over. Do not calculate mg/kg at this weight."
 },
 {
  "value": 100,
  "unit": "mg",
  "perKg": false,
  "route": "IV",
  "minAgeMonths": 1,
  "minWeightKg": 40,
  "doseBasis": "fixed",
  "frequency": "Once daily from day 2",
  "label": "Maintenance — 40 kg and over (fixed) (age: at least 1 mo)",
  "notes": "Fixed 100 mg IV once daily from day 2 at 40 kg and over."
 }
],
    warnings: ["LFT monitoring; infuse slowly", "Course duration depends on clinical condition (5–10 days)"],
    formulations: ["100 mg vial"],
    reference: "FDA Veklury labeling",
  },
  {
    id: "tenofovir",
    name: "Tenofovir Disoproxil",
    category: "antiviral",
    indications: ["Chronic hepatitis B (≥2 years)", "HIV (in combination)"],
    doses: [
      { value: 8, unit: "mg/kg/day", perKg: true, route: "PO", maxDose: "300 mg/day", maxDailyDose_num: 300, minWeightKg: 10, minAgeMonths: 24, frequency: "Once daily (10 kg and over, age 2 yr and over)", label: "TDF (Viread) — daily total, NOT a single dose (≥10 kg, ≥2 yr)" },
    ],
    warnings: ["Renal monitoring (creatinine, phosphate)", "Effect on bone density — monitor during long-term therapy"],
    formulations: ["300 mg tablets", "40 mg/g powder"],
    reference: "FDA Viread labeling",
  },
  {
    id: "dolutegravir",
    name: "Dolutegravir",
    category: "antiviral",
    indications: ["HIV (combination ART — specialist)"],
    doses: [
      { min: 5, max: 50, unit: "mg", perKg: false, route: "PO", frequency: "Once daily — weight bands (dispersible): 3–<6 kg 5 mg · 6–<10 kg 15 mg · 10–<14 kg 20 mg · 14–<20 kg 25 mg · ≥20 kg 30 mg dispersible or 50 mg film-coated", label: "Paediatric weight-band dose — see frequency (select band by weight; age band not encoded, confirm monograph age)" , calculable: false, doseBasis: "non-calculable", notes: "This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing." },
    ],
    warnings: ["Only within an HIV specialist regimen", "Separate from iron/calcium/antacids"],
    formulations: ["5 mg dispersible tablets", "50 mg tablets"],
    reference: "FDA Tivicay labeling",
  },
  {
    id: "entecavir",
    name: "Entecavir",
    category: "antiviral",
    indications: ["Chronic hepatitis B (≥2 years)"],
    doses: [
      { value: 0.015, unit: "mg/kg/day", perKg: true, route: "PO", maxDose: "0.5 mg/day", frequency: "Once daily on an empty stomach", label: "HBV (Baraclude) — child 2 yr and over, daily total, NOT a single dose (FDA labeling)", minAgeMonths: 24 },
    ],
    warnings: ["2 hours before/after food", "Lamivudine-refractory in dose dugna (specialist)"],
    formulations: ["0.5 mg / 1 mg tablets", "0.05 mg/mL solution"],
    reference: "FDA Baraclude labeling",
  },
  {
    id: "zanamivir",
    name: "Zanamivir",
    category: "antiviral",
    indications: ["Influenza treatment (≥7 years)", "Influenza prophylaxis (≥5 years)"],
    doses: [
      { value: 10, unit: "mg", perKg: false, route: "Inhaled", frequency: "Twice daily × 5 days (2 inhalations)", label: "Inhalation — age 7 yr and over" , minAgeMonths: 84 },
    ],
    warnings: ["Bronchospasm in asthma/COPD — keep rescue inhaler available", "No IV form"],
    formulations: ["5 mg blister Diskhaler"],
    reference: "FDA Relenza labeling",
  },
  {
    id: "cefaclor",
    name: "Cefaclor",
    category: "antibiotic",
    indications: ["Otitis media", "Respiratory infections", "UTI"],
    doses: [
      { min: 20, max: 40, unit: "mg/kg/day", perKg: true, route: "PO", maxDose: "1000 mg/day", maxDailyDose_num: 1000, doseBasis: "per-day", frequency: "Divided q8 hr", label: "Oral (Keflor) — infant/child 1 mo and over, daily total, NOT a single dose (BNFc/label; max 1 g/day structured)", minAgeMonths: 1, notes: "Named-source regimen (BNF for Children/product label; no Harriet Lane 24e monograph, Nelson 22e checked): 20-40 mg/kg/day PO divided q8 hr, maximum 1 g/day structured as 1000 mg/day. Daily total, not a single dose; the higher end is for more severe infection/otitis media per label." },
    ],
    warnings: ["Serum sickness-like reaction is more associated with this generation"],
    formulations: ["125 mg/5 mL / 250 mg/5 mL suspension", "250 mg capsules"],
    reference: "Product label | BNF for Children (no Harriet Lane 24e monograph; Nelson 22e checked)",
  },
  {
    id: "teicoplanin",
    name: "Teicoplanin",
    category: "antibiotic",
    indications: ["MRSA / gram-positive severe infections"],
    doses: [
      { value: 10, unit: "mg/kg", perKg: true, route: "IV", frequency: "Loading: q12 hr × 3 doses", label: "Loading (Targocid) — infant/child 1 mo and over (neonatal loading differs, BNFc)", minAgeMonths: 1 },
      { min: 6, max: 10, unit: "mg/kg/day", perKg: true, route: "IV", frequency: "Once daily", label: "DAILY TOTAL — infant/child 1 mo and over, maintenance once daily (BNFc)", minAgeMonths: 1 },
    ],
    warnings: ["Red-man-like reaction with rapid infusion", "Trough level monitoring (specialist)"],
    formulations: ["200 mg / 400 mg vials"],
    reference: "BNFc | product-label paediatric dosing (no Harriet Lane 24e monograph)",
  },
  {
    id: "tigecycline",
    name: "Tigecycline",
    category: "antibiotic",
    indications: ["Complicated infections — only age ≥8 years, specialist, when no alternative exists"],
    doses: [
 { value: 1.2, unit: "mg/kg", perKg: true, route: "IV", maxDose: "50 mg", maxSingleDose_num: 50, frequency: "Every 12 hr for 5-14 days", label: "Restricted — child 8 yr to under 12 yr (EU SmPC; ID specialist only)", minAgeMonths: 96, maxAgeMonths: 144, maxAgeExclusive: true, notes: "EU SmPC: 8 to under 12 yr 1.2 mg/kg every 12 hr, maximum 50 mg every 12 hr. No paediatric loading dose — the 100 mg load is adult dosing." },
      { value: 50, unit: "mg", perKg: false, route: "IV", frequency: "Every 12 hr for 5-14 days", label: "Restricted fixed dose — adolescent 12 yr to under 18 yr (EU SmPC; ID specialist only)", minAgeMonths: 144, maxAgeMonths: 216, maxAgeExclusive: true, notes: "EU SmPC: 12 to under 18 yr 50 mg every 12 hr. No 100 mg loading dose in adolescents." }
],
    warnings: ["RESTRICTED: mortality signal — only when no alternative exists", "Teeth discoloration under 8 years"],
    formulations: ["50 mg vial"],
    reference: "FDA Tygacil labeling",
  },
  {
    id: "dicloxacillin",
    name: "Dicloxacillin",
    category: "antibiotic",
    indications: ["Staphylococcal skin/bone infections (MSSA)"],
    doses: [
      { min: 25, max: 50, unit: "mg/kg/day", perKg: true, route: "PO", maxDose: "4 g/day", maxDailyDose_num: 4000, frequency: "Divided q6 hr on an empty stomach", label: "Oral anti-staph — infant/child 1 mo and over, daily total, NOT a single dose (BNFc/label; max 4 g/day)", minAgeMonths: 1, notes: "Named-source regimen (BNF for Children/product label; no Harriet Lane 24e monograph, Nelson 22e checked): 25-50 mg/kg/day PO divided q6 hr on an empty stomach, max 4 g/day structured. Daily total, not a single dose." },
    ],
    warnings: ["Give on an empty stomach (food reduces absorption)"],
    formulations: ["250 mg / 500 mg capsules"],
    reference: "Product label | BNF for Children (no Harriet Lane 24e monograph; Nelson 22e checked)",
  },
  {
    id: "ornidazole",
    name: "Ornidazole",
    category: "antiparasitic",
    indications: ["Giardiasis", "Amebiasis"],
    doses: [
{"route": "PO", "frequency": "Single dose", "unit": "mg/kg", "perKg": true, "value": 40, "doseBasis": "per-dose", "label": "Single dose (Tiberal) — child 12 mo and over (product label; named source, no Harriet Lane 24e monograph)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 1500, "maxDose": "1500 mg/dose", "notes": "Product-label single dose 40 mg/kg PO, max 1.5 g (named source; no Harriet Lane 24e monograph, Nelson 22e checked). Confirm indication (amoebiasis/giardiasis regimens differ by product) before prescribing."}
],
    warnings: ["Dizziness may occur", "Alcohol avoid (adolescents)"],
    formulations: ["500 mg tablets"],
    reference: "Product label (no Harriet Lane 24e monograph; Nelson 22e checked)",
  },
  {
    id: "anidulafungin",
    name: "Anidulafungin",
    category: "antifungal",
    indications: ["Invasive candidiasis (specialist)"],
    doses: [
      { value: 3, unit: "mg/kg", perKg: true, route: "IV", maxDose: "200 mg", label: "Day 1 — loading (Eraxis), infant/child 1 mo and over (FDA label)", minAgeMonths: 1 },
      { value: 1.5, unit: "mg/kg/day", perKg: true, route: "IV", maxDose: "100 mg/day", maxDailyDose_num: 100, frequency: "Day 2 from once daily", label: "DAILY TOTAL — infant/child 1 mo and over, maintenance once daily (FDA label)", minAgeMonths: 1 },
    ],
    warnings: ["Slow infusion rate (maximum 1.1 mg/min)", "LFT monitoring"],
    formulations: ["100 mg vial"],
    reference: "FDA Eraxis labeling",
  },
  {
    id: "pentobarbital",
    name: "Pentobarbital",
    highAlert: true,
    category: "sedative",
    indications: ["Barbiturate coma (raised ICP adjunct — intubated, specialist)"],
    doses: [
      { min: 10, max: 15, unit: "mg/kg", perKg: true, route: "IV over 1–2 hr", frequency: "Single loading dose slowly over 1-2 hr", label: "Barbiturate coma LOAD — child 12 mo and over/adult, IV over 1-2 hr (HL child and adult)", minAgeMonths: 12, notes: "HL barbiturate coma (child and adult): loading dose 10-15 mg/kg IV slowly over 1-2 hr, then maintenance infusion beginning at 1 mg/kg/hr, usual range 0.5-5 mg/kg/hr (p.1160-1161). Administer IV at under 50 mg/min. This is NOT the hypnotic/preoperative dose (child IM 2-6 mg/kg, max 100 mg) and NOT the raised-ICP bolus dose (child/adolescent IV/IO 1-3 mg/kg per dose, capped at 100 mg) — those are different indications. Specialist ICU use only; hypotension, respiratory depression." },
      { min: 0.5, max: 5, unit: "mg/kg/hr", perKg: true, route: "IV infusion", frequency: "Continuous IV infusion (begin at 1 mg/kg/hr, titrate)", label: "Barbiturate coma MAINTENANCE infusion — child 12 mo and over/adult (HL child and adult; begin 1 mg/kg/hr)", minAgeMonths: 12, notes: "HL barbiturate coma maintenance: begin at 1 mg/kg/hr IV, usual range 0.5-5 mg/kg/hr as needed, after the 10-15 mg/kg loading dose over 1-2 hr (p.1161). Specialist ICU use only with EEG/haemodynamic monitoring." },
    ],
    warnings: ["Airway, ventilator and vasopressor ready — hypotension is common", "Continuous EEG monitoring (burst suppression)"],
    formulations: ["50 mg/mL injection"],
    reference: "Harriet Lane 24e Ch.31, p.1160 (Pentobarbital monograph)",
  },
  {
    id: "methyldopa",
    name: "Methyldopa",
    category: "cardiovascular",
    indications: ["Hypertension (especially pregnancy-related, adolescents)"],
    doses: [
      { min: 10, max: 50, unit: "mg/kg/day", perKg: true, route: "PO", maxDose: "3 g/day", maxDailyDose_num: 3000, frequency: "Divided q6–8 hr · start at 10 mg/kg/day", label: "Oral (Aldomet) — child 12 mo and over, daily total, NOT a single dose (BNFc; max 3 g/day)", minAgeMonths: 12, notes: "Named-source regimen (BNF for Children/product label; no Harriet Lane 24e monograph): start 10 mg/kg/day PO divided q6-8 hr, range to 50 mg/kg/day, max 3 g/day structured. Daily total, not a single dose; taper, do not stop abruptly." },
    ],
    warnings: ["Sedation, positive Coombs test / haemolytic anaemia with long-term therapy", "Rebound hypertension if stopped abruptly — taper instead"],
    formulations: ["250 mg / 500 mg tablets"],
    reference: "BNF for Children | product label (no Harriet Lane 24e monograph)",
  },
  {
    id: "bromhexine",
    name: "Bromhexine",
    category: "respiratory",
    indications: ["Viscous mucus — mucolytic adjunct"],
    doses: [
      {"unit": "mg/dose", "perKg": false, "route": "PO", "frequency": "Age-banded — see notes (named product)", "label": "Child 2 yr and over — named-product age bands, not calculated (see notes)", "calculable": false, "doseBasis": "non-calculable", "notes": "Bisolvon 4 mg/5 mL oral solution SmPC (HPRA, Nov 2023): children 2 to 5 yr 4 mg twice daily; over 5 to 12 yr 4 mg four times daily; over 12 yr 8 mg three times daily (maximum 12 mg four times daily). Product-specific — other bromhexine products/concentrations differ, so confirm the named product label. No dose under 2 yr in this SmPC."},
    ],
    warnings: ["Adjunct only — treat the underlying cause"],
    formulations: ["4 mg/5 mL syrup", "8 mg tablets"],
    reference: "Product label (Bisolvon; no Harriet Lane 24e monograph; Nelson 22e checked)",
  },
  {
    id: "ambroxol",
    name: "Ambroxol",
    category: "respiratory",
    indications: ["Mucolytic — productive cough adjunct"],
    doses: [
      { min: 1.2, max: 1.6, unit: "mg/kg/day", perKg: true, route: "PO", frequency: "Divided q8–12 hr", label: "Mucolytic (Mucosolvan) — infant/child 1 mo and over, daily total, NOT a single dose (product label age bands)", minAgeMonths: 1 },
    ],
    warnings: ["Adjunct only", "Caution under 2 years"],
    formulations: ["15 mg/5 mL syrup", "30 mg tablets"],
    reference: "Product label (Mucosolvan; no Harriet Lane 24e monograph; Nelson 22e checked)",
  },
  {
    id: "dextromethorphan",
    name: "Dextromethorphan",
    category: "respiratory",
    indications: ["Dry cough (short-term, ≥2 years)"],
    doses: [
      {"unit": "mg/dose", "perKg": false, "route": "PO", "frequency": "Named product label only — see notes", "label": "Child 4 yr and over — product- and salt-specific antitussive, not calculated (see notes)", "calculable": false, "doseBasis": "non-calculable", "notes": "Dextromethorphan dosing depends on the salt and product, so no single row is calculated here. The FDA OTC extended-release polistirex label checked (30 mg per 5 mL) says do not use under 4 yr; 4 to under 6 yr 2.5 mL every 12 hr (max 5 mL/24 hr); 6 to under 12 yr 5 mL every 12 hr (max 10 mL/24 hr); 12 yr and over 10 mL every 12 hr (max 20 mL/24 hr). Immediate-release hydrobromide products have different intervals and caps — use the named product's Drug Facts label, never a generic under-4-yr dose."},
    ],
    warnings: ["Do not give for productive cough", "Avoid under 2 years; CNS effects with higher doses"],
    formulations: ["15 mg/5 mL syrup", "10 mg lozenges"],
    reference: "FDA OTC labeling",
  },
  {
    id: "bethanechol",
    name: "Bethanechol",
    category: "other",
    indications: ["Urinary retention (non-obstructive)", "GI motility (specialist)"],
    doses: [
      { value: 0.6, unit: "mg/kg/day", perKg: true, route: "PO", frequency: "Divided q6–8 hr on an empty stomach", label: "Cholinergic (Urecholine) — child 12 mo and over, daily total, NOT a single dose (BNF for Children)", minAgeMonths: 12 },
    ],
    warnings: ["Never give if obstruction is present", "Bronchospasm / bradycardia risk"],
    formulations: ["10 mg / 25 mg tablets"],
    reference: "Product label | BNF for Children (no Harriet Lane 24e monograph)",
  },
  {
    id: "pamidronate",
    name: "Pamidronate",
    category: "other",
    indications: ["Hypercalcemia", "Osteogenesis imperfecta (specialist cycles)"],
    doses: [
      { min: 0.5, max: 1, unit: "mg/kg", perKg: true, route: "IV over 4-6 hr", maxDose: "90 mg/dose", maxSingleDose_num: 90, frequency: "Single IV infusion per specialist protocol cycle (interval per protocol, not a daily dose)", label: "Bisphosphonate (Aredia) — child/adolescent 12 mo and over, specialist protocol (BNFc named source; max 90 mg/dose structured)", minAgeMonths: 12, maxAgeMonths: 216, maxAgeExclusive: true, notes: "BNF for Children named-source specialist protocol (no Harriet Lane 24e pamidronate monograph): 0.5-1 mg/kg IV over 4-6 hr per cycle, max 90 mg/dose structured here; cycle interval and indication-specific schedule per specialist protocol. Check calcium/vitamin D and renal function first." },
    ],
    warnings: ["Fever after the first dose is common", "Check calcium/vitamin D and renal function first"],
    formulations: ["30 mg / 90 mg vials"],
    reference: "BNFc | specialist protocols",
  },
  {
    id: "eltrombopag",
    name: "Eltrombopag",
    category: "hematologic",
    indications: ["Chronic immune thrombocytopenia — ITP (≥1 years, specialist)"],
    doses: [
      { min: 25, max: 75, unit: "mg", perKg: false, route: "PO", frequency: "Once daily — 1–5 years 25 mg · ≥6 years 50 mg (max 75 mg) — titrate to platelet response", label: "Age-banded TPO agonist dose — see frequency, titrate to platelets" , calculable: false, doseBasis: "non-calculable", notes: "This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing." },
    ],
    warnings: ["Separate from dairy/calcium by 4 hours", "LFT and platelet monitoring; excess platelets increase clot risk"],
    formulations: ["25 mg / 50 mg tablets"],
    reference: "FDA Promacta labeling",
  },
  {
    id: "bromocriptine",
    name: "Bromocriptine",
    category: "other",
    indications: ["Neuroleptic malignant syndrome (adjunct)", "Hyperprolactinemia (adolescents)"],
    doses: [
      { min: 1.25, max: 2.5, unit: "mg", perKg: false, route: "PO", frequency: "Every 8–12 hr (NMS — specialist protocol with dantrolene)", label: "NMS adjunct — specialist protocol only" , calculable: false, doseBasis: "non-calculable", notes: "This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing." },
    ],
    warnings: ["Hypotension / nausea", "In NMS the main treatment is supportive care plus dantrolene"],
    formulations: ["2.5 mg tablets"],
    reference: "NMS specialist protocol | product label (no Harriet Lane 24e monograph)",
  },
  {
    id: "calcitonin",
    name: "Calcitonin",
    category: "endocrine",
    indications: ["Hypercalcemia (short-term adjunct)"],
    doses: [
      { value: 4, unit: "IU/kg", perKg: true, route: "SC / IM", frequency: "Every 12 hr (if no response, increase to 8 IU/kg, max every 6 hr)", label: "Salmon calcitonin — child 12 mo and over, hypercalcaemia (BNF for Children)", minAgeMonths: 12 },
    ],
    warnings: ["Tachyphylaxis within 48 hours — short bridge only", "Nausea/flushing aam"],
    formulations: ["200 IU/mL injection"],
    reference: "Product label | BNF for Children (no Harriet Lane 24e monograph)",
  },
  {
    id: "immunoglobulin-ivig",
    name: "Immunoglobulin (IVIG)",
    category: "hematologic",
    indications: ["Kawasaki disease", "ITP", "Guillain-Barré", "Immunodeficiency replacement"],
    doses: [
      { value: 400, unit: "mg/kg", perKg: true, route: "IV", frequency: "Every 3–4 weeks (replacement 400–600 mg/kg)", maxDailyDosePerKg_num: 600, maxDose: "600 mg/kg", label: "Replacement dose — infant/child/adolescent 1 mo and over (HL unqualified figure; conservative 1 mo gate)", minAgeMonths: 1 },
      { min: 1000, max: 2000, unit: "mg/kg", perKg: true, route: "IV", frequency: "Single dose or divided over 2 days (Kawasaki: 2 g/kg single)", maxDailyDosePerKg_num: 2000, maxDose: "2000 mg/kg", label: "Immunomodulatory (1–2 g/kg) — infant/child/adolescent 1 mo and over, Kawasaki (HL unqualified figure; conservative 1 mo gate)", minAgeMonths: 1 },
    ],
    warnings: ["Infusion reactions: slow initial rate, premedication protocol", "Renal + hemolysis monitoring; aseptic meningitis mumkin"],
    formulations: ["5% / 10% IV solution"],
    reference: "Harriet Lane 24e Ch.31 (Immune Globulin monograph) | AHA Kawasaki guidance",
  },
  {
    id: "bupivacaine",
    name: "Bupivacaine",
    category: "analgesic",
    indications: ["Local infiltration / nerve blocks", "Caudal/epidural (specialist)"],
    doses: [
      { value: 2, unit: "mg/kg", perKg: true, route: "Local infiltration", maxDose: "175 mg", maxSingleDose_num: 175, frequency: "Single maximum dose (local infiltration/block; do not exceed)", label: "Plain — single dose MAX (Marcaine product label), neonate/infant/child/adolescent, all ages" },
      { value: 2.5, unit: "mg/kg", perKg: true, route: "Local (with epinephrine)", frequency: "Single maximum dose (local infiltration/block; do not exceed)", label: "Maximum with epinephrine — neonate/infant/child/adolescent, all ages (Marcaine product label)", notes: "Marcaine product-label maximum with epinephrine (no HL monograph). HL local-anaesthetic table lists higher maxima (bupivacaine 2.5 mg/kg, with epinephrine 3 mg/kg) — this row keeps the lower product-label figure. No structured mg ceiling is stated for the epinephrine row; specialist use, lipid emulsion available." },
    ],
    warnings: ["THIS IS THE MAXIMUM DOSE — excess causes LAST (cardiac toxicity): keep Intralipid 20% rescue ready", "Never give IV; aspirate before injecting"],
    formulations: ["0.25% / 0.5% vials"],
    reference: "Product label (Marcaine) | Nelson 22e (no Harriet Lane 24e monograph)",
  },
  {
    id: "ketotifen",
    name: "Ketotifen",
    category: "antihistamine",
    indications: ["Allergic conditions", "Asthma prophylaxis (adjunct)"],
    doses: [
      { value: 0.05, unit: "mg/kg", perKg: true, route: "PO", maxDose: "1 mg/dose", maxSingleDose_num: 1, frequency: "Twice daily", label: "Oral (Zaditen) — infant/child 6-36 mo, per dose (product label)", minAgeMonths: 6, maxAgeMonths: 36, notes: "Zaditen label: 6 months to 3 years 0.05 mg/kg twice daily. Over 3 years the fixed 1 mg twice-daily row applies." },
      { value: 1, unit: "mg", perKg: false, route: "PO", frequency: "Twice daily with food", label: "Oral (Zaditen) — child/adolescent over 3 yr, fixed dose (product label)", minAgeMonths: 36, minAgeExclusive: true, notes: "Zaditen label: children over 3 years and adolescents 1 mg twice daily with food (same regimen as adults)." },
    ],
    warnings: ["Sleepiness may occur initially"],
    formulations: ["1 mg/5 mL syrup", "1 mg tablets"],
    reference: "Product label (no Harriet Lane 24e monograph; Nelson 22e checked)",
  },
  {
    id: "artemether-lumefantrine",
    name: "Artemether-Lumefantrine",
    category: "antiparasitic",
    indications: ["Uncomplicated falciparum malaria"],
    doses: [
      { min: 1, max: 4, unit: "tablets (20/120 mg)", perKg: false, route: "PO", frequency: "Twice daily × 3 days (0, 8, 24, 36, 48, 60 hr) — weight bands: 5 to <15 kg 1 tab · 15 to <25 kg 2 · 25 to <35 kg 3 · ≥35 kg 4", label: "Child/adolescent/adult weight-band tablets — see frequency (select band by weight; age band not encoded)" , calculable: false, doseBasis: "non-calculable", notes: "This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing." },
    ],
    warnings: ["Absorption is better with fatty food", "Repeat the dose if vomiting occurs within 1 hour"],
    formulations: ["20/120 mg tablets"],
    reference: "WHO Malaria Guidelines | FDA Coartem labeling",
  },
  {
    id: "rabeprazole",
    name: "Rabeprazole",
    category: "gastrointestinal",
    indications: ["GERD (≥1 years)", "Erosive esophagitis"],
    doses: [
      {"unit": "mg/dose", "perKg": false, "route": "PO", "frequency": "Once daily — age/weight bands in notes", "label": "Child/adolescent 1 yr and over — FDA age/weight bands, not calculated (see notes)", "calculable": false, "doseBasis": "non-calculable", "notes": "FDA AcipHex labelling: GERD 1-11 yr (Sprinkle, up to 12 weeks) under 15 kg 5 mg once daily, may increase to 10 mg once daily if inadequate response; 15 kg and over 10 mg once daily. Adolescents 12 yr and over, symptomatic GERD: 20 mg delayed-release tablet once daily for up to 8 weeks — an age band, not a 30 kg weight band. Formulation matters; tablets are not for under-12s."},
    ],
    warnings: ["Long-term therapy: check magnesium and vitamin B12"],
    formulations: ["10 mg / 20 mg tablets"],
    reference: "FDA labeling (≥1 yr GERD)",
  },
  {
    id: "atorvastatin",
    name: "Atorvastatin",
    category: "cardiovascular",
    indications: ["Familial hypercholesterolemia (≥10 years)"],
    doses: [
      { min: 10, max: 20, unit: "mg/day", perKg: false, route: "PO", frequency: "Once daily — start 10 mg", label: "Statin HeFH — child/adolescent 10-17 yr, start 10 mg (FDA; homozygous FH is specialist-only and is not this row)", minAgeMonths: 120, maxAgeMonths: 216, maxAgeExclusive: true, maxDailyDose_num: 20, maxDose: "20 mg/day", doseBasis: "per-day", notes: "FDA Lipitor heterozygous FH 10-17 yr: start 10 mg once daily, usual range 10-20 mg/day. The 10-80 mg range is adult/homozygous FH — homozygous FH dosing is lipid-specialist directed, not calculated here." },
    ],
    warnings: ["Check CK for abdominal/muscle pain", "LFT baseline"],
    formulations: ["10 mg / 20 mg / 40 mg tablets"],
    reference: "FDA labeling (≥10 yr)",
  },
  {
    id: "rosuvastatin",
    name: "Rosuvastatin",
    category: "cardiovascular",
    indications: ["Familial hypercholesterolemia (≥8 years)"],
    doses: [
      { min: 5, max: 10, unit: "mg/day", perKg: false, route: "PO", frequency: "Once daily", label: "Statin HeFH — child 8 yr to under 10 yr (FDA)", minAgeMonths: 96, maxAgeMonths: 120, maxAgeExclusive: true, maxDailyDose_num: 10, maxDose: "10 mg/day", doseBasis: "per-day", notes: "FDA HeFH 8 to under 10 yr: 5-10 mg once daily. Homozygous FH is specialist-directed and is not this row." },
      { min: 5, max: 20, unit: "mg/day", perKg: false, route: "PO", frequency: "Once daily", label: "Statin HeFH — child/adolescent 10 yr and over (FDA)", minAgeMonths: 120, maxDailyDose_num: 20, maxDose: "20 mg/day", doseBasis: "per-day", notes: "FDA HeFH 10 yr and older (paediatric): 5-20 mg once daily." },
    ],
    warnings: ["Muscle pain on CK", "Start at low dose in Asian children"],
    formulations: ["5 mg / 10 mg / 20 mg tablets"],
    reference: "FDA labeling (≥8 yr)",
  },
  {
    id: "simvastatin",
    name: "Simvastatin",
    category: "cardiovascular",
    indications: ["Familial hypercholesterolemia (≥10 years)"],
    doses: [
      { min: 10, max: 40, unit: "mg/day", perKg: false, route: "PO", frequency: "Once daily in the evening — start 10 mg", label: "Statin — age 10 to under 18 yr, evening dose (FDA labelling; max 40 mg/day)", minAgeMonths: 120, maxAgeMonths: 216, maxAgeExclusive: true, maxDailyDose_num: 40, maxDose: "40 mg/day" },
    ],
    warnings: ["Give in the evening", "Grapefruit juice from waqfa"],
    formulations: ["10 mg / 20 mg / 40 mg tablets"],
    reference: "FDA labeling (≥10 yr)",
  },
  {
    id: "diclofenac",
    name: "Diclofenac",
    category: "analgesic",
    indications: ["Mild–moderate pain", "Fever", "Inflammatory conditions"],
    doses: [
      { min: 0.5, max: 1, unit: "mg/kg", perKg: true, route: "PO / PR", maxDose: "50 mg", maxSingleDose_num: 50, frequency: "Every 8 hr (max 3 mg/kg/day · max 150 mg/day)", label: "Oral / Rectal (Voltral) — infant/child 6 mo and over (BNFc/label)", minAgeMonths: 6 },
    ],
    warnings: ["NSAID: caution in renal impairment, dehydration and GI bleed", "Bronchospasm may occur in NSAID-sensitive asthma", "Avoid under 1 year", "Do not give with other NSAIDs"],
    formulations: ["25 mg / 50 mg tablets", "12.5 mg / 25 mg suppositories", "75 mg/3 mL injection"],
    reference: "No Harriet Lane 24e monograph — Nelson 22e checked; dose per current product label / local formulary where Nelson gives no dose table",
  },
  {
    id: "pheniramine",
    name: "Pheniramine",
    genericName: "Pheniramine Maleate (Avil)",
    category: "antihistamine",
    indications: ["Allergic reactions", "Urticaria", "Allergic rhinitis", "Motion sickness"],
    doses: [
      { min: 0.5, max: 1, unit: "mg/kg", perKg: true, route: "PO", frequency: "Every 8 hr (max 3 mg/kg/day)", maxDailyDosePerKg_num: 3, notes: "Product leaflet (Avil): 0.5-1 mg/kg/dose, max 3 mg/kg/day (structured cap). Infant/child 1 mo and over.", label: "Oral (Avil syrup/tablet) — infant/child 1 mo and over (product leaflet)", minAgeMonths: 1 },
      { min: 0.5, max: 1, unit: "mg/kg", perKg: true, route: "IM only (under 12 yr)", frequency: "Once to twice daily, repeat at 12 hr intervals (max 3 mg/kg/day)", maxDailyDosePerKg_num: 3, notes: "Sanofi Avil label: infants and children up to 12 years must be given the injection INTRAMUSCULARLY only; slow IV is for 12 yr and over. Label gives age/weight mL bands from 6 months (22.75 mg/mL) and a 3 mg/kg/day ceiling — check the label band for this child; this per-kg row is bounded by that ceiling and is not an IV dose under 12 yr.", label: "Injection (Avil) IM only — infant/child 6 mo to under 12 yr (Sanofi label; IV not for this age)", minAgeMonths: 6, maxAgeMonths: 144, maxAgeExclusive: true },
    ],
    warnings: ["Sedation may occur — paradoxical excitation in some children", "Anticholinergic effects: dry mouth, urinary retention", "Avoid in neonates and premature infants"],
    formulations: ["15 mg/5 mL syrup", "22.7 mg/mL injection (45.5 mg/2 mL)", "25 mg tablets"],
    reference: "Avil (Sanofi) product leaflet — max 3 mg/kg/day",
  },
  {
    id: "prednisone",
    name: "Prednisone",
    category: "steroid",
    indications: ["Asthma exacerbation", "Inflammatory / autoimmune conditions", "Allergic conditions"],
    doses: [
      { min: 1, max: 2, unit: "mg/kg/day", perKg: true, route: "PO", maxDose: "60 mg/day", maxDailyDose_num: 60, frequency: "Once daily or divided q12 hr", label: "DAILY TOTAL — child 12 mo and over, anti-inflammatory / asthma burst, NOT a single dose (HL Child)", minAgeMonths: 12, notes: "HL child asthma 1-2 mg/kg/day (max 60 mg/day at 12 yr and under; acute asthma max 80 mg/day). GINA age maxima are lower in young children: 20 mg/day at 2 yr and under, 30 mg/day 3-5 yr, 40 mg/day 6-11 yr — apply the age maximum, not the flat 60 mg cap, in those bands (Harriet Lane 24e p.1180). Infant GINA band exists in HL; this row is gated to the HL Child convention — infant use is specialist/GINA-protocol." },
    ],
    warnings: ["Converted to prednisolone in the liver — prefer prednisolone in severe liver failure", "Hyperglycemia, hypertension, mood changes", "Taper after prolonged therapy"],
    formulations: ["5 mg tablets", "20 mg tablets", "5 mg/5 mL syrup"],
    reference: "Harriet Lane 24e Ch.31, p.1180 (Prednisone monograph)",
  },
  {
    id: "mefenamic-acid",
    name: "Mefenamic Acid",
    category: "analgesic",
    indications: ["Mild–moderate pain", "Fever", "Dysmenorrhea (adolescents)"],
    doses: [
 {
  "value": 25,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "PO",
  "frequency": "Divided every 6 hr · max 7 days · max 1 g/day",
  "label": "Oral (Ponstan) — 25 mg/kg/day ÷ q6h — daily total, NOT a single dose (max 1 g/day) (age: at least 6 mo)",
  "maxDailyDose_num": 1000,
  "maxDose": "1000 mg/day",
  "minAgeMonths": 6,
  "notes": "Daily total capped at 1 g/day as stated; not under 6 months; maximum 7 days."
 }
],
    warnings: ["NSAID: renal/GI caution; avoid in dehydration", "Do not give under 6 months", "Do not use for more than 7 days"],
    formulations: ["250 mg capsules", "50 mg/5 mL suspension"],
    reference: "Product label | BNF for Children (no Harriet Lane 24e monograph)",
  },
  {
    id: "esomeprazole",
    name: "Esomeprazole",
    category: "gastrointestinal",
    indications: ["GERD", "Erosive esophagitis", "Acid suppression"],
    doses: [
      { min: 10, max: 20, unit: "mg", perKg: false, route: "PO", frequency: "Once daily (<20 kg: 10 mg · ≥20 kg: 20 mg)", label: "Weight-band oral dose — see frequency" , calculable: false, doseBasis: "non-calculable", notes: "This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing." },
    ],
    warnings: ["Give 1 hour before food", "Check magnesium and B12 on prolonged therapy"],
    formulations: ["10 mg sachets", "20 mg / 40 mg tablets", "40 mg IV vial"],
    reference: "Harriet Lane 24e Ch.31, p.989 | FDA pediatric labeling",
  },
  {
    id: "moxifloxacin",
    name: "Moxifloxacin",
    category: "antibiotic",
    indications: ["Complicated infections — specialist advice only", "Drug-resistant TB regimens (specialist)"],
    doses: [
 {
  "value": 10,
  "unit": "mg/kg",
  "perKg": true,
  "route": "PO / IV",
  "maxDose": "400 mg",
  "maxSingleDose_num": 400,
  "frequency": "Every 24 hr",
  "label": "Once daily — restricted, specialist only (age: at least 18 yr)",
  "minAgeMonths": 216
 }
],
    warnings: ["RESTRICTED: specialist direction only (fluoroquinolone)", "QT prolongation — ECG monitoring", "Not for routine use in children because of arthropathy risk"],
    formulations: ["400 mg tablets", "400 mg/250 mL IV infusion"],
    reference: "WHO TB guidance | No Harriet Lane 24e monograph — Nelson 22e checked; dose per current product label / local formulary where Nelson gives no dose table",
  },
  {
    id: "clopidogrel",
    name: "Clopidogrel",
    highAlert: true,
    category: "hematologic",
    indications: ["Antiplatelet after cardiac shunts / stents", "Arterial thrombosis prophylaxis (cardiology advice)"],
    doses: [
      { value: 0.2, unit: "mg/kg/day", perKg: true, route: "PO", maxDose: "75 mg/day", maxDailyDose_num: 75, frequency: "Once daily", label: "Oral (Plavix) — neonate/infant/child under 24 mo, daily total, NOT a single dose (PICOLO 0.2 mg/kg/day)", maxAgeMonths: 24, maxAgeExclusive: true, notes: "PICOLO (0-24 mo): 0.2 mg/kg/day once daily gave platelet inhibition similar to adult 75 mg/day. Do not use 1 mg/kg/day under 24 mo." },
      { value: 1, unit: "mg/kg/day", perKg: true, route: "PO", maxDose: "75 mg/day", maxDailyDose_num: 75, frequency: "Once daily", label: "Oral (Plavix) — child/adolescent 24 mo and over, daily total, NOT a single dose (cardiology-directed)", minAgeMonths: 24, notes: "About 1 mg/kg/day once daily from 24 mo, max 75 mg/day. Under 24 mo use the PICOLO 0.2 mg/kg/day row; older-child evidence is observational — cardiology direction." },
    ],
    warnings: ["Bleeding risk — consult cardiology before surgery", "Interaction with omeprazole may occur"],
    formulations: ["75 mg tablets"],
    reference: "CLARINET trial | No Harriet Lane 24e monograph — Nelson 22e checked; dose per current product label / local formulary where Nelson gives no dose table",
  },
  {
    id: "tramadol",
    name: "Tramadol",
    highAlert: true,
    category: "analgesic",
    indications: ["Moderate pain (when simple analgesics insufficient)"],
    doses: [
      { min: 0.5, max: 1, unit: "mg/kg", perKg: true, route: "IV over 15 min / PO", maxDose: "100 mg/dose", frequency: "Every 6-8 hr (max 400 mg/day)", label: "IV / Oral — age ≥12 years (unit sheet range)", minAgeMonths: 144, maxSingleDose_num: 100, maxDailyDose_num: 400, notes: "Unit PEADS sheet: IV 0.5–1 mg/kg every 6–8 hours, maximum 400 mg/day. Contraindicated under 12 years (Nelson 22e/FDA)." },
    ],
    warnings: ["Contraindicated under 12 years for pain (FDA); avoid in adolescents with respiratory risk factors", "Seizure threshold lowered", "Serotonin syndrome risk with SSRIs", "CYP2D6 ultra-metabolizers — risk of respiratory depression"],
    formulations: ["50 mg/mL injection (2 mL amp)", "50 mg capsules", "100 mg SR tablets"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "30–50 mL/min/1.73m²", adjustment: "Reduce dose by 25%; increase interval to every 8 hr" },
      { gfr: "< 30 mL/min/1.73m²", adjustment: "AVOID or use with extreme caution; halve dose and give every 12 hr maximum" },
    ],
    reference: "WHO PF 2024 | No Harriet Lane 24e monograph — Nelson 22e checked; dose per current product label / local formulary where Nelson gives no dose table",
  },

  {
    id: "nalbuphine",
    name: "Nalbuphine (Kinz)",
    genericName: "Kinz",
    highAlert: true,
    category: "analgesic",
    indications: [
      "Moderate to severe pain",
      "Post-operative analgesia",
      "Procedural analgesia",
      "ICU pain management",
    ],
    doses: [
      {
        min: 0.05, max: 0.1, unit: "mg/kg", perKg: true,
        route: "IV / IM / SC",
        maxDose: "10 mg/dose",
        frequency: "Every 4–6 hr",
        label: "Analgesia — infant/child/adolescent 1 mo and over standard dose", minAgeMonths: 1,
        notes: "Administer IV slowly over 2–3 min. Onset 2–3 min IV, 15 min IM.",
      },
    ],
    contraindications: [
      "Known hypersensitivity to nalbuphine",
      "Active opioid dependency — risk of precipitating acute withdrawal",
    ],
    warnings: [
      "Less respiratory depression than morphine but monitor respiratory rate and SpO₂",
      "May precipitate withdrawal in opioid-dependent patients",
      "Observe for hypotension, especially in hypovolemic patients",
      "Agonist-antagonist opioid — ceiling effect on analgesia at high doses",
    ],
    compatibility: "Compatible with NS and D5W. Flush IV line with NS before and after administration.",
    monitoring: ["Respiratory rate", "SpO₂", "Blood pressure", "Sedation score (COMFORT-B or RASS)"],
    formulations: [
      "1 mg/mL ampoule (10 mg/10 mL)",
      "2 mg/mL ampoule (20 mg/10 mL)",
    ],
    reference: "Nelson 22e | product label (no Harriet Lane 24e monograph)",
  },

  // ════════════════════════════════════════════════════════════
  //  SEDATIVES
  // ════════════════════════════════════════════════════════════
  {
    id: "midazolam",
    name: "Midazolam",
    genericName: "Versed",
    highAlert: true,
    category: "sedative",
    indications: ["Procedural sedation", "Status epilepticus", "ICU sedation", "Pre-medication"],
    doses: [
      { min: 0.05, max: 0.1, unit: "mg/kg", perKg: true, route: "IV over 2-3 min", maxDose: "6 mg", maxCumulativeDose_num: 6, frequency: "May repeat every 2-3 min to max total 6 mg", label: "IV procedural sedation — age 6 mo to under 6 yr (HL 6 mo-5 yr figure)", minAgeMonths: 6, maxAgeMonths: 72, maxAgeExclusive: true, notes: "HL 6 mo-5 yr: 0.05-0.1 mg/kg/dose IV over 2-3 min, may repeat q2-3 min to max total 6 mg (Harriet Lane 24e p.1110). Older-child figure is lower — use the 6-12 yr row." },
      { min: 0.025, max: 0.05, unit: "mg/kg", perKg: true, route: "IV over 2-3 min", maxDose: "10 mg", maxCumulativeDose_num: 10, frequency: "May repeat every 2-3 min to max total 10 mg", label: "IV procedural sedation — age 6 yr to under 13 yr (HL 6-12 yr figure)", minAgeMonths: 72, maxAgeMonths: 156, maxAgeExclusive: true, notes: "HL 6-12 yr: 0.025-0.05 mg/kg/dose IV over 2-3 min, may repeat q2-3 min to max total 10 mg (Harriet Lane 24e p.1110)." },
      { min: 0.5, max: 2.5, unit: "mg", perKg: false, route: "IV over 2-3 min", maxDose: "10 mg", maxCumulativeDose_num: 10, frequency: "May repeat every 2-3 min to max total 10 mg", label: "IV procedural sedation — age 13 yr and over, under 19 yr, FIXED dose (HL over 12-18 yr figure, not per kg)", minAgeMonths: 156, maxAgeMonths: 228, maxAgeExclusive: true, notes: "HL over 12-18 yr: fixed 0.5-2.5 mg IV over 2-3 min, may repeat q2-3 min to max total 10 mg (Harriet Lane 24e p.1110). Not a per-kg dose." },
      { min: 0.2, max: 0.3, unit: "mg/kg", perKg: true, route: "Intranasal (atomiser)", maxDose: "10 mg", frequency: "Single intranasal dose; seizure-cluster repeat once after 10 min if no response (HL)", label: "IN seizure/sedation — infant/child 1 mo and over (HL)", minAgeMonths: 1, notes: "0.3 mg/kg IN for acute seizures (PALS 2025)", adultMaxDose_num: 10 },
      { min: 0.2, max: 0.3, unit: "mg/kg", perKg: true, route: "Buccal", maxDose: "10 mg/dose", maxSingleDose_num: 10, frequency: "Single buccal dose", label: "Buccal seizure rescue — infant/child 1 mo and over (HL)", minAgeMonths: 1, notes: "Buccal rescue maximum 10 mg — not the oral premedication maximum." },
      { min: 0.25, max: 0.5, unit: "mg/kg", perKg: true, route: "PO", maxDose: "20 mg/dose", maxSingleDose_num: 20, frequency: "Single oral dose (premedication)", label: "Oral premedication — age 6 mo to under 16 yr (HL 6 mo and over, adolescent under 16 yr)", minAgeMonths: 6, maxAgeMonths: 192, maxAgeExclusive: true, notes: "HL PO premedication 0.25-0.5 mg/kg/dose x1, max 20 mg; younger patients (6 mo-5 yr) may require 1 mg/kg/dose, older (6-15 yr) may require only 0.25 mg/kg/dose; use 0.25 mg/kg with cardiac/respiratory compromise or concurrent CNS depressant (Harriet Lane 24e p.1110). Not a seizure-rescue dose." },
      { min: 0.06, max: 0.12, unit: "mg/kg/hr", perKg: true, route: "IV infusion", frequency: "Continuous IV infusion — titrate to sedation goal", label: "ICU sedation infusion — infant 2 mo and over / child (HL initial 1-2 mcg/kg/min)", minAgeMonths: 2, notes: "HL ventilation-sedation initial infusion infant/child 1-2 mcg/kg/min (= 0.06-0.12 mg/kg/hr), titrate to effect; neonate 0.5-1 mcg/kg/min by gestation is a different band, and refractory status epilepticus is a separate higher-dose protocol (Harriet Lane 24e p.1110). Target RASS 0 to -2 for light sedation per PICU protocol." },
    ],
    warnings: ["Respiratory depression — monitor SpO₂", "Paradoxical agitation (especially toddlers)", "PALS 2025: IN midazolam 0.2 mg/kg equivalent to IV lorazepam for first-line seizures"],
    formulations: ["1 mg/mL (5 mL)", "5 mg/mL (2 mL, 10 mL)"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "< 30 mL/min/1.73m²", adjustment: "Reduce dose by 25–50%; active metabolite (1-OH-midazolam) accumulates — risk of prolonged sedation" },
    ],
    monitoring: ["SpO₂, RR, RASS/Comfort-B score, BP"],
    reference: "PALS 2025 | Harriet Lane 24e Ch.31, p.1110",
  },
  {
    id: "dexmedetomidine",
    name: "Dexmedetomidine",
    genericName: "Precedex",
    highAlert: true,
    category: "sedative",
    indications: ["ICU sedation (cooperative sedation)", "Procedural sedation", "Opioid/benzodiazepine weaning", "Non-intubated procedural sedation"],
    doses: [
      { min: 0.2, max: 1, unit: "mcg/kg/hr", perKg: true, route: "IV infusion", frequency: "Continuous IV infusion, titrate to effect", label: "ICU sedation — infant/child 1 mo and over (HL child figure, limited data; deliberate infant gate)", minAgeMonths: 1, notes: "HL child (limited data) 0.2-1 mcg/kg/hr; 0.2-2.5 reported — above 1 is specialist-only, not this row's range (Harriet Lane 24e p.954). Start at 0.2-0.4 mcg/kg/hr; titrate every 30 min; no loading dose in haemodynamic instability." },
      { min: 0.5, max: 1.0, unit: "mcg/kg", perKg: true, route: "IV over 10 min (loading)", frequency: "Single IV loading dose x 1 over 10 min, then continuous infusion (HL)", label: "Loading dose — infant/child 1 mo and over, stable patients only (HL child figure, limited data; deliberate infant gate; HL states no mcg maximum — no structured cap)", minAgeMonths: 1, notes: "HL child (limited data) loading 0.5-1 mcg/kg IV over 10 min; HL states no mcg cap (Harriet Lane 24e p.954). Omit if hypotensive." },
    ],
    warnings: ["Bradycardia, hypotension — monitor closely, especially loading dose", "Does not provide seizure prophylaxis", "No respiratory depression (advantage over BZD/opioids)"],
    formulations: ["200 mcg/2 mL (100 mcg/mL) — dilute to 4–8 mcg/mL for infusion"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "< 30 mL/min/1.73m²", adjustment: "Start at lower end (0.2 mcg/kg/hr); metabolites may accumulate — titrate carefully" },
    ],
    monitoring: ["HR, BP every 30 min", "Sedation score (RASS/Comfort-B)"],
    reference: "Harriet Lane 24e Ch.31, p.954 (Dexmedetomidine monograph)",
  },
  {
    id: "propofol",
    name: "Propofol",
    highAlert: true,
    category: "sedative",
    indications: ["Anesthesia induction", "Procedural sedation", "ICU sedation (> 3 years, short-term)"],
    doses: [
 {
  "min": 1,
  "max": 2.5,
  "unit": "mg/kg",
  "perKg": true,
  "route": "IV slowly",
  "frequency": "Single IV dose, titrate to effect",
  "minAgeMonths": 36,
  "label": "Induction — age 3 yr and over (FDA label; titration range, no mg maximum stated — no structured cap)",
  "notes": "FDA induction labelling is age 3 years and older; maintenance anaesthesia labelling is over 2 months. ICU sedation in children is off-label with PRIS precautions. Titrate to effect."
 },
 {
  "min": 1,
  "max": 4,
  "unit": "mg/kg/hr",
  "perKg": true,
  "route": "IV infusion",
  "frequency": "Continuous IV infusion, titrate to effect (max 48 hr)",
  "minAgeMonths": 36,
  "label": "Sedation — age 3 yr and over (titration range, max 4 mg/kg/hr in notes; no mg maximum stated — no structured cap)",
  "notes": "ICU sedation only for age >3 years; max 48 hr; max 4 mg/kg/hr; daily check for PRIS signs"
 }
],
    warnings: ["PROPOFOL INFUSION SYNDROME (PRIS): > 4 mg/kg/hr or > 48 hr — metabolic acidosis, rhabdomyolysis, cardiac failure", "FDA induction labelling age ≥3 years; ICU sedation off-label in children — PRIS precautions", "Avoid in egg/soy allergy", "Pain on injection — pre-treat with lidocaine"],
    formulations: ["10 mg/mL (1%) emulsion"],
    renalFlag: "none",
    renalAdjustment: [
      { gfr: "Any", adjustment: "No dose adjustment needed; however monitor acid-base balance as PRIS mimics lactic acidosis" },
    ],
    monitoring: ["CK, lactate, TG daily if prolonged use", "ECG for new RBBB/ST changes (early PRIS sign)"],
    reference: "No Harriet Lane 24e monograph — Nelson 22e checked; dose per current product label / local formulary where Nelson gives no dose table",
  },
  {
    id: "chloral-hydrate",
    name: "Chloral Hydrate",
    highAlert: true,
    category: "sedative",
    indications: ["Procedural sedation for imaging (MRI, EEG)", "Short-term sedation (< 4 years)"],
    doses: [
      { value: 50, unit: "mg/kg", perKg: true, route: "PO / PR", maxDose: "1000 mg/dose", maxSingleDose_num: 1000, label: "Single sedation dose — infant/child/adolescent 1 mo and over", minAgeMonths: 1, notes: "Usual single dose 50 mg/kg, maximum about 1 g. Any repeat half-dose only under a monitored sedation protocol." },
    ],
    warnings: ["Respiratory depression — have airway equipment ready", "Avoid in hepatic/renal impairment", "Avoid in neonates (accumulation of trichloroethanol metabolite)"],
    formulations: ["500 mg/5 mL syrup"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "< 50 mL/min/1.73m²", adjustment: "AVOID — trichloroethanol metabolite accumulates; use alternative agent" },
    ],
    reference: "No Harriet Lane 24e monograph — Nelson 22e checked; dose per current product label / local formulary where Nelson gives no dose table",
  },

  // ════════════════════════════════════════════════════════════
  //  NMBDs / RSI DRUGS
  // ════════════════════════════════════════════════════════════
  {
    id: "suxamethonium",
    name: "Suxamethonium",
    genericName: "Succinylcholine (Scoline)",
    highAlert: true,
    category: "nmbd",
    indications: ["Rapid sequence intubation (RSI) — 1st choice for short procedure", "Laryngospasm", "Emergency intubation requiring rapid onset"],
    doses: [
 {
  "value": 1.5,
  "unit": "mg/kg",
  "perKg": true,
  "route": "IV",
  "maxDose": "150 mg",
  "label": "RSI — Children (IV) (age: at least 1 yr)",
  "notes": "Onset 30–60 sec; duration 4–6 min. PALS 2025: 1.5–2 mg/kg for RSI.",
  "minAgeMonths": 12
 },
 {
  "value": 2,
  "unit": "mg/kg",
  "perKg": true,
  "route": "IV",
  "maxDose": "200 mg",
  "label": "RSI — neonates/infants under 1 yr",
  "notes": "Higher dose needed in infants due to larger Vd",
  "maxAgeMonths": 12, "maxAgeExclusive": true
 },
 {
  "value": 4,
  "unit": "mg/kg",
  "perKg": true,
  "route": "IM",
  "maxDose": "150 mg",
  "label": "IM (no IV access) — infant/child/adolescent 1 mo and over (HL infant 4-5, child 4 mg/kg)",
  "minAgeMonths": 1,
  "notes": "Onset 3–4 min IM; use only if IV/IO unavailable"
 }
],
    contraindications: [
      "Hyperkalemia (K⁺ > 5.5 mEq/L) — causes 0.5–1 mEq/L K⁺ rise → fatal cardiac arrest",
      "Crush injury / burns (> 24 hr onset) — risk of massive hyperkalemia",
      "Denervation injury / prolonged immobility (> 5 days)",
      "Malignant hyperthermia susceptibility or family history",
      "Personal or family history of myopathy",
      "Acute rhabdomyolysis",
    ],
    warnings: [
      "⚠️ AVOID in crush injury, burns after 24 hr, prolonged ICU immobility — fatal hyperkalemia",
      "Bradycardia (especially 2nd dose / children < 5 yr) — pre-treat with atropine 0.02 mg/kg IV",
      "Malignant hyperthermia trigger — have dantrolene available",
      "Pseudocholinesterase deficiency — prolonged block (hours) — support ventilation",
      "PALS 2025: Rocuronium 1.2 mg/kg + sugammadex preferred if succinylcholine contraindicated",
    ],
    formulations: ["50 mg/mL (2 mL amp = 100 mg)", "20 mg/mL multi-dose vial"],
    monitoring: ["SpO₂, HR, ETCO₂, train-of-four (TOF) for repeat dosing"],
    reference: "PALS 2025 | Harriet Lane 24e Ch.31, p.1226 (Succinylcholine monograph) | Miller's Anesthesia",
  },
  {
    id: "ketamine-rsi",
    name: "Ketamine (RSI / Induction)",
    genericName: "RSI induction agent",
    highAlert: true,
    category: "nmbd",
    indications: ["RSI induction (hemodynamically unstable patients)", "Procedural sedation induction", "Status asthmaticus with intubation"],
    doses: [
                {
                    "min": 1,
                    "max": 2,
                    "unit": "mg/kg",
                    "perKg": true,
                    "route": "IV over 30–60 sec",
                    "maxDose": "200 mg",
                    "label": "Infant/child 1 mo and over — RSI induction — standard (named PALS RSI range)",
                    "minAgeMonths": 1,
                    "notes": "Onset 30-60 sec; duration 5-10 min. Preferred in shock/bronchospasm. The 200 mg cap is the named PALS RSI figure; Harriet Lane procedural-sedation dosing is lower (IV 0.5-1 mg/kg, max 150 mg/dose) — do not apply this RSI row to procedural sedation (Harriet Lane 24e p.1058).",
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true,
                    "frequency": "Single IV dose over 30-60 sec (RSI induction)",
                    "maxSingleDose_num": 200
                },
                {
                    "min": 1.5,
                    "max": 2,
                    "unit": "mg/kg",
                    "perKg": true,
                    "route": "IV",
                    "label": "Infant/child 1 mo and over — Status asthmaticus RSI induction (named PALS RSI range; HL asthma load in notes; max 200 mg)", "maxDose": "200 mg", "maxSingleDose_num": 200,
                    "minAgeMonths": 1,
                    "notes": "Bronchodilatory and induction combined in severe asthma. This 1.5-2 mg/kg RSI range is the named PALS RSI figure, capped at the same structured 200 mg ceiling as the standard RSI row above; HL status asthmaticus table load is 1-2 mg/kg IV followed by 1 mg/kg/hr infusion, and HL procedural-sedation dosing is lower (0.5-1 mg/kg, max 150 mg/dose) — do not use this RSI row for procedural sedation (Harriet Lane 24e p.23, p.1058).",
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true,
                    "frequency": "Single IV dose (RSI induction in status asthmaticus)"
                },
                {
                    "min": 4,
                    "max": 6,
                    "unit": "mg/kg",
                    "perKg": true,
                    "route": "IM",
                    "maxDose": "500 mg",
                    "label": "Infant/child 1 mo and over — IM induction, no IV access (named PALS range; HL IM sedation figure differs)", "maxSingleDose_num": 500,
                    "minAgeMonths": 1,
                    "notes": "Onset 3–5 min; use when IV/IO not feasible",
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true,
                    "frequency": "Single IM dose (induction when no IV access)"
                }
            ],
    warnings: [
      "Increases secretions — give glycopyrrolate 0.005 mg/kg IV (or atropine) before",
      "Emergence agitation — can give midazolam 0.05 mg/kg to reduce",
      "Use cautiously if elevated ICP suspected (avoid in isolated head trauma without hypotension)",
      "PALS 2025: Ketamine is the preferred induction agent in hemodynamically unstable children",
    ],
    formulations: ["10 mg/mL (20 mL vial)", "50 mg/mL (10 mL vial)", "100 mg/mL (10 mL vial)"],
    monitoring: ["BP, HR, SpO₂, airway secretions"],
    reference: "PALS 2025 | Harriet Lane 24e Ch.31, p.1058",
  },
  {
    id: "rocuronium",
    name: "Rocuronium",
    genericName: "Esmeron",
    highAlert: true,
    category: "nmbd",
    indications: ["RSI (preferred non-depolarizing NMBD)", "Neuromuscular blockade for intubation", "ICU paralysis for mechanical ventilation", "Status asthmaticus refractory to treatment"],
    doses: [
                {
                    "value": 1.2,
                    "unit": "mg/kg",
                    "perKg": true,
                    "route": "IV",
                    "label": "RSI dose — adolescent/adult 12 yr and over (HL adolescent/adult start 0.6-1.2 mg/kg; child start 0.6, infant 0.5 mg/kg — use routine row below 12 yr)",
                    "minAgeMonths": 144,
                    "notes": "HL rocuronium intubation: infant 0.5 mg/kg, child 3 mo-14 yr start 0.6 mg/kg, adolescent/adult start 0.6-1.2 mg/kg (Harriet Lane 24e p.1210). Onset 60 sec at 1.2 mg/kg. HL states no mg cap. Reversible with sugammadex 16 mg/kg.",
                    "frequency": "Single IV bolus; repeat when TOF count 1-2 returns (usually every 20-30 min)"
                },
                {
                    "value": 0.6,
                    "unit": "mg/kg",
                    "perKg": true,
                    "route": "IV",
                    "label": "Routine intubation starting dose — child 3 mo and over (HL child start 0.6 mg/kg; infant dose 0.5 mg/kg differs)",
                    "minAgeMonths": 3,
                    "notes": "HL child 3 mo-14 yr start 0.6 mg/kg; infant 0.5 mg/kg (Harriet Lane 24e p.1210). Onset 90–120 sec; duration 30–45 min. HL states no mg cap. Sugammadex 4 mg/kg reversal.",
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true,
                    "frequency": "Single IV bolus; repeat when TOF count 1-2 returns (usually every 20-30 min)"
                },
                { min: 0.075, max: 0.125, unit: "mg/kg", perKg: true, route: "IV", label: "Maintenance bolus — child 3 mo to 14 yr (HL)", minAgeMonths: 3, maxAgeMonths: 180, maxAgeExclusive: true, notes: "HL child 3 mo-14 yr maintenance 0.075-0.125 mg/kg/dose Q20-30 min PRN when blockade returns to 25% of control (Harriet Lane 24e p.1211).", frequency: "Every 20-30 min PRN by TOF" },
      { min: 0.1, max: 0.2, unit: "mg/kg", perKg: true, route: "IV", label: "Maintenance bolus — adolescent 15 yr and over (HL adolescent/adult)", minAgeMonths: 180, notes: "HL adolescent/adult maintenance 0.1-0.2 mg/kg/dose Q20-30 min PRN (p.1211).", frequency: "Every 20-30 min PRN by TOF" },
                {
                    "min": 7,
                    "max": 12,
                    "unit": "mcg/kg/min",
                    "perKg": true,
                    "route": "IV infusion (ICU)",
                    "label": "Continuous ICU infusion STARTING range — child/adolescent 3 mo and over (HL child start 7-12, adolescent start 10-12 mcg/kg/min)",
                    "minAgeMonths": 3,
                    "notes": "For refractory bronchospasm, ARDS prone positioning, ICP management. HL maintenance infusion starting rates: child 3 mo-14 yr 7-12 mcg/kg/min, adolescent/adult 10-12 mcg/kg/min (adult range 4-16) (Harriet Lane 24e p.1210). This row floor is the HL child starting floor; lower maintenance rates after blockade is established are TOF-guided specialist titration, not a starting rate.",
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": false,
                    "frequency": "Continuous IV infusion — titrate to TOF/blockade goal"
                }
            ],
    warnings: [
      "REVERSAL MANDATORY: Sugammadex 16 mg/kg (RSI dose) or 4 mg/kg (routine) — have at bedside",
      "No analgesic or sedative effect — MUST give adequate sedation/analgesia before paralysis",
      "Awareness under paralysis — confirm deep sedation (RASS −4 or −5) before/during paralysis",
      "Prolonged block with hepatic failure (rocuronium is hepatically metabolised)",
    ],
    formulations: ["10 mg/mL (5 mL vial = 50 mg)", "10 mg/mL (10 mL vial = 100 mg)"],
    renalFlag: "none",
    renalAdjustment: [
      { gfr: "Any", adjustment: "Primarily hepatic metabolism — no renal dose adjustment. Severe hepatic impairment: prolonged duration, reduce maintenance dose by 30–50%" },
    ],
    monitoring: ["Train-of-four (TOF) monitoring — target 0–1/4 twitches during ICU paralysis", "Sedation level (BIS if available)", "ETCO₂, airway pressures"],
    reference: "PALS 2025 | Harriet Lane 24e Ch.31, p.1210 | Miller's Anesthesia",
  },
  {
    id: "atracurium",
    name: "Atracurium",
    genericName: "Tracrium",
    highAlert: true,
    category: "nmbd",
    indications: ["Neuromuscular blockade for intubation", "ICU mechanical ventilation paralysis", "Preferred in hepatic/renal failure (Hofmann elimination)"],
    doses: [
      { min: 0.3, max: 0.6, unit: "mg/kg", perKg: true, route: "IV over 30–60 sec", maxDose: "60 mg", label: "Intubation / bolus — neonate/infant/child/adolescent, all ages (standing unit practice)", notes: "Standard: 0.5 mg/kg. Onset 2–3 min; duration 20–35 min." },
      { min: 0.1, max: 0.2, unit: "mg/kg", perKg: true, route: "IV", frequency: "Every 15–25 min as needed", label: "Maintenance bolus — all ages, ICU/anaesthesia (standing unit practice)" },
      { min: 5, max: 10, unit: "mcg/kg/min", perKg: true, route: "IV infusion", label: "ICU continuous infusion — neonate/infant/child/adolescent, all ages", frequency: "Continuous IV infusion, titrate by TOF monitoring", notes: "Start at 5–9 mcg/kg/min; titrate by TOF monitoring" },
    ],
    warnings: [
      "Laudanosine metabolite can accumulate in hepatic failure and cause seizures — monitor",
      "Histamine release with rapid injection — inject slowly over 60 sec; bronchospasm/hypotension possible",
      "Neostigmine (with glycopyrrolate/atropine) reverses atracurium once train-of-four recovery has begun; sugammadex does not reverse atracurium. Use TOF monitoring.",
      "No analgesic or sedative effect — ensure adequate sedation before paralysis",
      "Advantage: Hofmann elimination — safe in severe renal AND hepatic failure",
    ],
    formulations: ["2 mg/mL (5 mL = 10 mg vial)", "2 mg/mL (12.5 mL = 25 mg vial)", "2 mg/mL (25 mL = 50 mg vial)"],
    renalFlag: "none",
    renalAdjustment: [
      { gfr: "Any (including dialysis)", adjustment: "No dose adjustment needed — Hofmann elimination is spontaneous (pH/temperature-dependent), not organ-dependent. Preferred NMBD in multi-organ failure." },
    ],
    monitoring: ["TOF monitoring (target 0–1/4 twitch for ICU paralysis)", "Temperature and pH (affect Hofmann elimination rate)", "Laudanosine levels if prolonged use > 72 hr (reference lab)"],
    reference: "Miller's Anesthesia | No Harriet Lane 24e monograph — Nelson 22e checked; dose per current product label / local formulary where Nelson gives no dose table",
  },
  {
    id: "cisatracurium",
    name: "Cisatracurium",
    genericName: "Nimbex",
    highAlert: true,
    category: "nmbd",
    indications: ["ICU mechanical ventilation (preferred NMBD in ARDS)", "Neuromuscular blockade in hepatic/renal failure", "ARDS early paralysis (specialist protocol)"],
    doses: [
      { min: 0.1, max: 0.2, unit: "mg/kg", perKg: true, route: "IV", maxDose: "20 mg", maxSingleDose_num: 20, frequency: "Single IV bolus (intubation); further doses only per TOF maintenance row", label: "Intubation bolus — neonate/infant/child/adolescent, all ages (named-source; no HL monograph)", notes: "Onset 3–5 min; duration 40–75 min. Slower onset than atracurium — NOT for RSI." },
      { min: 0.02, max: 0.03, unit: "mg/kg", perKg: true, route: "IV", frequency: "As needed by TOF", label: "Maintenance bolus — all ages, ICU/anaesthesia (FDA label)", notes: "Maintenance is about 0.02–0.03 mg/kg — not a repeat intubating dose (FDA label)." },
      { min: 0.5, max: 5, unit: "mcg/kg/min", perKg: true, route: "IV infusion", label: "ICU continuous infusion — neonate/infant/child/adolescent, all ages (consensus — no HL range)", frequency: "Continuous IV infusion, titrate by TOF monitoring", notes: "PICU/anaesthesia consensus range, aligned with the Infusions entry (typical about 1.5 mcg/kg/min, titrate by TOF). No Harriet Lane infusion range. The adult fixed-dose regimen in the literature was 37.5 mg/hr total — NOT 37.5 mcg/kg/hr and not a paediatric weight-based rate; do not convert it by weight." },
    ],
    warnings: [
      "NOT suitable for RSI — onset too slow (3–5 min)",
      "Much less histamine release than atracurium — preferred in asthma/haemodynamic instability",
      "No analgesic or sedative effect — mandatory sedation/analgesia during paralysis",
      "Laudanosine accumulates less than atracurium (cisatracurium produces 5× less laudanosine)",
      "Early continuous cisatracurium in moderate-severe ARDS is a specialist decision; the adult fixed-rate regimen must not be weight-converted for children",
    ],
    formulations: ["2 mg/mL (10 mL vial = 20 mg)", "2 mg/mL (20 mL vial = 40 mg)"],
    renalFlag: "none",
    renalAdjustment: [
      { gfr: "Any (including dialysis)", adjustment: "No dose adjustment — Hofmann elimination. PREFERRED NMBD for ICU patients with multi-organ failure (less laudanosine than atracurium)." },
    ],
    monitoring: ["TOF monitoring (target 0/4 for ARDS protocol)", "Sedation depth (RASS −4 to −5 during paralysis)", "Spontaneous breathing efforts during ARDS paralysis"],
    reference: "No Harriet Lane 24e monograph — Nelson 22e checked; dose per current product label / local formulary where Nelson gives no dose table",
  },
  {
    id: "vecuronium",
    name: "Vecuronium",
    genericName: "Norcuron",
    highAlert: true,
    category: "nmbd",
    indications: ["Intubation and neuromuscular blockade", "ICU paralysis (intermediate duration)", "Cardiovascular stability required (no histamine release)"],
    doses: [
      { min: 0.08, max: 0.1, unit: "mg/kg", perKg: true, route: "IV", label: "Intubation bolus — neonate/infant/child/adolescent, all ages (HL: neonate 0.1 mg/kg; infant/child 0.08-0.1 mg/kg, age bands in notes)", frequency: "Single IV bolus (intubation)", notes: "HL initial dose: neonate 0.1 mg/kg/dose IV; infants over 7 wk to 1 yr and over 1 yr 0.08-0.1 mg/kg/dose IV (reduce to 0.04-0.06 if combined with succinylcholine). Onset 2–3 min; duration 25–40 min. No cardiovascular effects." },
      { min: 0.05, max: 0.1, unit: "mg/kg", perKg: true, route: "IV", frequency: "Every 1 hr as needed by TOF", label: "Maintenance bolus — infant over 7 wk and child (HL; neonatal maintenance differs)", minAgeMonths: 1.75, minAgeExclusive: true },
      { min: 1, max: 1.5, unit: "mcg/kg/min", perKg: true, route: "IV infusion", label: "Continuous infusion — infant over 7 wk to under 1 yr (HL 0.06-0.09 mg/kg/hr)", minAgeMonths: 1.75, minAgeExclusive: true, maxAgeMonths: 12, maxAgeExclusive: true, frequency: "Continuous IV infusion — titrate by TOF", notes: "HL infants over 7 wk to 1 yr: 0.06-0.09 mg/kg/hr = 1-1.5 mcg/kg/min (Harriet Lane 24e p.1271). No HL neonatal infusion." },
      { min: 1.5, max: 2.5, unit: "mcg/kg/min", perKg: true, route: "IV infusion", label: "Continuous infusion — child/adolescent 1 yr and over (HL 0.09-0.15 mg/kg/hr)", minAgeMonths: 12, frequency: "Continuous IV infusion — titrate by TOF", notes: "HL over 1 yr: 0.09-0.15 mg/kg/hr = 1.5-2.5 mcg/kg/min (p.1271). Titrate by TOF." },
    ],
    warnings: [
      "Active 3-desacetyl metabolite accumulates in renal failure — prolonged block",
      "No histamine release — preferred when haemodynamic stability needed",
      "No analgesic or sedative effect — ensure adequate analgosedation",
    ],
    formulations: ["4 mg/vial (lyophilised — reconstitute with 2 mL WFI = 2 mg/mL)", "10 mg/vial"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "< 30 mL/min/1.73m²", adjustment: "Prolonged block — active 3-OH metabolite accumulates. Use atracurium or cisatracurium instead in severe renal failure." },
    ],
    monitoring: ["TOF monitoring mandatory in ICU", "Duration prolonged in renal/hepatic failure"],
    reference: "Harriet Lane 24e Ch.31, p.1271 | Miller's Anesthesia",
  },
  {
    id: "sugammadex",
    name: "Sugammadex",
    genericName: "Bridion — Rocuronium/Vecuronium reversal",
    category: "nmbd",
    indications: ["Reversal of rocuronium or vecuronium blockade", "Immediate reversal after RSI dose rocuronium (can't intubate, can't oxygenate — CICO)"],
    doses: [
      { value: 2, unit: "mg/kg", perKg: true, route: "IV", label: "Routine reversal — infant/child/adolescent 1 mo and over, moderate block (TOF count ≥ 2; HL infant under 2 yr limited data)", minAgeMonths: 1, frequency: "Single IV dose over 10 seconds (actual body weight; not recommended if GFR under 30 or on dialysis)", notes: "Give when TOF count returns to 2/4. Monograph: 2-4 mg/kg in infants/children under 2 yr is limited-data; routine labelled use is from 2 yr. Full reversal in 3 min." },
      { value: 4, unit: "mg/kg", perKg: true, route: "IV", label: "Deep block reversal — infant/child/adolescent 1 mo and over (TOF count 1 or PTC 1–2)", minAgeMonths: 1, frequency: "Single IV dose over 10 seconds (actual body weight; not recommended if GFR under 30 or on dialysis)", notes: "Use when TOF count = 1 or Post-tetanic count 1-2. Under 2 yr: limited data per monograph." },
      { value: 16, unit: "mg/kg", perKg: true, route: "IV rapid bolus", label: "EMERGENCY reversal — neonate/infant/child/adolescent CICO after RSI rocuronium, max 1000 mg/dose (HL adult figure; paediatric emergency use)", maxSingleDose_num: 1000, maxDose: "1000 mg/dose", notes: "16 mg/kg IV STAT for cannot intubate/cannot oxygenate (CICO) after rocuronium 1.2 mg/kg, capped at the monograph adult maximum 1000 mg/dose. Full reversal in 3 min." },
    ],
    warnings: [
      "ONLY reverses rocuronium and vecuronium — NO effect on succinylcholine, atracurium, cisatracurium",
      "Re-curarisation possible if inadequate dose — confirm TOF ratio ≥ 0.9 before extubation",
      "Anaphylaxis (0.3%) — have epinephrine available",
      "Binds oral contraceptives — advise additional contraception for 7 days",
    ],
    formulations: ["200 mg/2 mL (100 mg/mL) vials"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "< 30 mL/min/1.73m²", adjustment: "Use with caution — sugammadex-rocuronium complex may accumulate; however reversal still effective. Avoid re-dosing within 24 hr." },
    ],
    monitoring: ["TOF monitoring before and after reversal", "SpO₂, RR after reversal"],
    reference: "PALS 2025 | Harriet Lane 24e Ch.31, p.1228 | Miller's Anesthesia",
  },
  {
    id: "neostigmine",
    name: "Neostigmine",
    genericName: "Prostigmin — with glycopyrrolate",
    category: "nmbd",
    indications: ["Reversal of non-depolarizing NMBDs (atracurium, vecuronium, rocuronium)", "Myasthenia gravis treatment"],
    doses: [
      { min: 0.05, max: 0.07, unit: "mg/kg", perKg: true, route: "IV over 1–2 min", maxDose: "5 mg", maxSingleDose_num: 5, frequency: "Single IV dose with glycopyrrolate/atropine", label: "NMBD reversal — infant/child/adolescent 1 mo and over (HL all-ages figure 0.03-0.07; conservative 1 mo gate, neonate excluded here)", minAgeMonths: 1, notes: "HL reversal is all ages 0.03-0.07 mg/kg/dose IV max 5 mg (Harriet Lane 24e p.1126); this row keeps a conservative 1 mo gate and the 0.05-0.07 part of the range. Always give WITH glycopyrrolate 0.2 mg per 1 mg neostigmine (10 mcg/kg glycopyrrolate with 50 mcg/kg neostigmine; or atropine 0.02 mg/kg) to prevent bradycardia. Only effective if TOF ≥ 2/4." },
    ],
    warnings: [
      "ALWAYS co-administer with glycopyrrolate or atropine — bradycardia/asystole risk",
      "Only partially reverses deep block (TOF 0/4) — use sugammadex for deep vecuronium/rocuronium block",
      "Ineffective against succinylcholine — may prolong phase II block",
      "Bronchospasm risk — use glycopyrrolate (not atropine) in asthmatic patients",
    ],
    formulations: ["0.5 mg/mL (1 mL amp)", "2.5 mg/mL (1 mL amp)"],
    reference: "Harriet Lane 24e Ch.31, p.1126 (Neostigmine monograph)",
  },

  // ════════════════════════════════════════════════════════════
  //  INOTROPES / VASOPRESSORS
  // ════════════════════════════════════════════════════════════
  {
    id: "dopamine",
    name: "Dopamine",
    highAlert: true,
    category: "inotrope",
    indications: ["Cardiogenic shock", "Septic shock (2nd line)", "Symptomatic bradycardia (refractory to atropine)"],
    doses: [
      { min: 2, max: 5, unit: "mcg/kg/min", perKg: true, route: "IV infusion (Central preferred)", frequency: "Continuous IV infusion — titrate to response", label: "Renal / mesenteric (low dose) — neonate/infant/child/adolescent, all ages infusion", notes: "PALS 2025: 'Renal dose' concept no longer supported — this range has inotropic effect" },
      { min: 5, max: 10, unit: "mcg/kg/min", perKg: true, route: "IV infusion (Central preferred)", frequency: "Continuous IV infusion — titrate to response", label: "Inotropic dose — neonate/infant/child/adolescent, all ages infusion", notes: "Increases cardiac output; β1-adrenergic effect dominant" },
      { min: 10, max: 20, unit: "mcg/kg/min", perKg: true, route: "IV infusion (Central line)", frequency: "Continuous IV infusion — titrate to response", label: "Vasopressor dose — neonate/infant/child/adolescent, all ages infusion", notes: "α1-adrenergic; consider adding norepinephrine for vasopressor effect" },
    ],
    warnings: ["PALS 2025: Norepinephrine preferred over dopamine for septic shock in children", "Central line MANDATORY at > 10 mcg/kg/min", "Tissue necrosis with extravasation — phentolamine by the HL weight-banded SC table (total max 5 mg; see phentolamine entry), not a fixed 5 mg dose"],
    formulations: ["40 mg/mL (5 mL)", "160 mg/mL (5 mL)"],
    monitoring: ["HR, BP, cardiac rhythm, urine output every 15–30 min", "Peripheral perfusion"],
    reference: "PALS 2025 | Harriet Lane 24e Ch.31, p.968 (Dopamine monograph)",
  },
  {
    id: "dobutamine",
    name: "Dobutamine",
    highAlert: true,
    category: "inotrope",
    indications: ["Cardiogenic shock", "Low cardiac output syndrome (post-cardiac surgery)", "Septic shock with myocardial dysfunction"],
    doses: [
      { min: 2, max: 20, unit: "mcg/kg/min", perKg: true, route: "IV infusion", label: "Inotropic support — neonate/infant/child/adolescent, all ages infusion", notes: "Start at 5 mcg/kg/min; titrate to hemodynamic response; max 40 mcg/kg/min reported" },
    ],
    warnings: ["May worsen hypotension (vasodilatory) — use with vasopressor if MAP low", "Tachycardia and arrhythmias at high doses", "NOT a vasopressor — no vasoconstrictive effect"],
    formulations: ["12.5 mg/mL (20 mL vial)"],
    monitoring: ["Cardiac output, SvO₂, HR, BP, lactate"],
    reference: "PALS 2025 | Harriet Lane 24e Ch.31, p.966",
  },
  {
    id: "norepinephrine",
    name: "Norepinephrine",
    genericName: "Noradrenaline",
    highAlert: true,
    category: "inotrope",
    indications: ["Vasodilatory/distributive shock (first-line)", "Septic shock", "Anaphylaxis (after epinephrine)"],
    doses: [
      { min: 0.05, max: 2, unit: "mcg/kg/min", perKg: true, route: "IV infusion (Central line)", frequency: "Continuous IV infusion, titrate to perfusion/BP", label: "Vasopressor — infant/child/adolescent 1 mo and over infusion, HL max 2 mcg/kg/min (HL child figure; neonatal specialist)", minAgeMonths: 1, notes: "HL child start 0.05-0.1 mcg/kg/min, titrate to max 2 (Harriet Lane 24e p.1134); PALS 2025 first-line vasopressor for fluid-refractory septic shock." },
    ],
    warnings: ["MANDATORY central line — significant necrosis risk with peripheral extravasation", "PALS 2025: Higher doses (> 1 mcg/kg/min) signal need for additional agents or ECMO consideration"],
    formulations: ["1 mg/mL (4 mL amp)", "4 mg/mL concentrate"],
    monitoring: ["Invasive arterial BP preferred", "Peripheral circulation, urine output, lactate clearance"],
    reference: "PALS 2025 | Harriet Lane 24e Ch.31, p.1134 (Norepinephrine bitartrate monograph)",
  },
  {
    id: "epinephrine-infusion",
    name: "Epinephrine Infusion",
    genericName: "Adrenaline infusion",
    highAlert: true,
    category: "inotrope",
    indications: ["Refractory septic shock", "Anaphylaxis (post-initial IM)", "Cardiogenic shock", "Post-cardiac arrest"],
    doses: [
      { min: 0.01, max: 1.0, unit: "mcg/kg/min", perKg: true, route: "IV infusion (Central line)", label: "Inotrope / vasopressor — neonate/infant/child/adolescent, all ages infusion (PALS)", notes: "Low: 0.01–0.1 (inotropic); High: 0.1–1.0 (vasopressor/inotrope combined)" },
    ],
    warnings: ["Higher doses may increase myocardial oxygen demand and cause arrhythmias", "Monitor for hyperglycemia and hypokalemia at high doses"],
    formulations: ["1 mg/mL (1 mL amp) — dilute for infusion"],
    monitoring: ["Continuous ECG, invasive arterial BP, glucose, lactate"],
    reference: "PALS 2025",
  },
  {
    id: "milrinone",
    name: "Milrinone",
    highAlert: true,
    category: "inotrope",
    indications: ["Low cardiac output post-cardiac surgery", "Cardiomyopathy with high SVR", "Refractory heart failure"],
    doses: [
      { value: 50, unit: "mcg/kg", perKg: true, route: "IV loading (optional)", frequency: "Single optional loading dose over 15 min (HL); omit/reduce if hypotensive", label: "Loading dose (optional) — infant/child/adolescent 1 mo and over (HL limited data)", minAgeMonths: 1, notes: "HL optional 50 mcg/kg IV loading dose over 15 min, then infusion 0.25-0.75 mcg/kg/min; loading NOT recommended by some due to hypotension risk - omit/reduce if hypotensive. A slower 30-60 min administration is local practice, not the HL figure (Harriet Lane 24e p.1111)." },
      { min: 0.25, max: 0.75, unit: "mcg/kg/min", perKg: true, route: "IV infusion", frequency: "Continuous IV infusion, titrate to effect", label: "Maintenance infusion — infant/child/adolescent 1 mo and over (HL)", minAgeMonths: 1, notes: "HL infusion 0.25-0.75 mcg/kg/min, titrate to effect (Harriet Lane 24e p.1111). Start low; reduce in renal impairment." },
    ],
    warnings: ["Vasodilation and hypotension — withhold loading dose if MAP borderline", "PDE3 inhibitor (different mechanism from catecholamines — useful in catecholamine resistance)"],
    formulations: ["1 mg/mL (10 mL, 20 mL vials)"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "20–50 mL/min/1.73m²", adjustment: "Reduce infusion to 0.2 mcg/kg/min" },
      { gfr: "< 20 mL/min/1.73m²", adjustment: "Reduce infusion to 0.1–0.15 mcg/kg/min; milrinone renally cleared" },
    ],
    monitoring: ["Cardiac output monitoring, BP every 15 min", "UO, renal function"],
    reference: "Harriet Lane 24e Ch.31, p.1111 | AHA Pediatric HF 2024",
  },
  {
    id: "vasopressin",
    name: "Vasopressin",
    highAlert: true,
    category: "inotrope",
    indications: ["Refractory vasodilatory shock (catecholamine-resistant)", "Septic shock adjunct", "Post-cardiac surgery vasodilation"],
    doses: [
 {
  "min": 0.00017,
  "max": 0.008,
  "unit": "units/kg/min",
  "perKg": true,
  "route": "IV infusion (Central)",
  "label": "INFUSION — infant/child/adolescent 1 mo and over, vasodilatory shock (HL range)",
  "notes": "HL vasodilatory shock 0.00017-0.008 units/kg/min; unit typical 0.1 units/kg/hr = 0.00167 units/kg/min sits inside this range (Harriet Lane 24e p.1270).",
  "minAgeMonths": 1
 }
],
    warnings: ["Mesenteric, digital ischemia at high doses", "Hyponatremia risk (antidiuretic effect)", "Not a pure vasopressor — also has V2 receptor antidiuretic effect"],
    formulations: ["20 units/mL (1 mL amp)"],
    monitoring: ["Serum sodium, UO, peripheral circulation (digital ischemia monitoring)"],
    reference: "Harriet Lane 24e Ch.31, p.1270 (Vasopressin monograph)",
  },
  {
    id: "levosimendan",
    name: "Levosimendan",
    highAlert: true,
    category: "inotrope",
    indications: ["Acute decompensated HF (catecholamine-independent)", "Low cardiac output refractory to conventional inotropes"],
    doses: [
{"route": "IV infusion over 24 hr", "frequency": "Continuous infusion over 24 hours", "unit": "mcg/kg/min", "perKg": true, "min": 0.05, "max": 0.2, "doseBasis": "per-dose", "label": "Continuous infusion — infant/child/adolescent 1 mo and over, specialist (ESC paediatric HF named source; titration range is its own ceiling, no structured cap)", "minAgeMonths": 1, "maxAgeMonths": 216, "notes": "ESC paediatric heart failure guidance (named source; no Harriet Lane 24e monograph): 0.05-0.2 mcg/kg/min IV infusion over 24 hr. Loading dose 6-12 mcg/kg over 10 min (omit if hypotensive); effects last 7-9 days. Specialist use only."}
],
    warnings: ["Hypotension — avoid loading dose in BP-unstable patients", "QTc prolongation"],
    formulations: ["2.5 mg/mL (5 mL vial)"],
    reference: "ESC Pediatric HF Guidelines 2024",
  },
  {
    id: "terlipressin",
    name: "Terlipressin",
    genericName: "Glypressin — Synthetic Vasopressin V1a Agonist (Prodrug)",
    category: "inotrope",
    highAlert: true,
    indications: [
      "Acute variceal bleeding (splanchnic vasoconstriction — reduces portal pressure)",
      "Hepatorenal Syndrome (HRS) Type 1 — reversal of renal vasoconstriction",
      "Refractory vasodilatory/vasopressor-resistant shock (adjunct to catecholamines)",
    ],
    contraindications: [
      "Peripheral vascular disease (critical limb ischaemia risk)",
      "Coronary artery disease / ischaemic heart disease (coronary vasoconstriction — angina/MI)",
      "Hypersensitivity to terlipressin or vasopressin analogues",
      "Pregnancy (uterotonic — causes contractions)",
    ],
    doses: [
      {
        min: 10,
        max: 20,
        unit: "mcg/kg/dose",
        perKg: true,
        route: "IV bolus — slow push over 1–2 min",
        frequency: "Every 4–6 hours",
        label: "Bolus — variceal bleeding / HRS, specialist protocol, all ages (labelled extrapolated dosing, no HL monograph)",
        maxDose: "2000 mcg/dose",
        adultMaxDose_num: 2000,
        notes: "Administer undiluted or diluted to 100–200 mcg/mL. Continue for up to 48–72 hr for variceal haemostasis, or up to 14 days for HRS. Reassess renal response every 48 hr in HRS. Monitor MAP continuously during and after each bolus.",
      },
      {
        min: 2,
        max: 20,
        unit: "mcg/kg/hr",
        perKg: true,
        route: "IV continuous infusion — central line preferred",
        frequency: "Continuous — titrate to response",
        label: "Infusion — refractory shock ONLY, specialist protocol, all ages (labelled extrapolated dosing; NOT an HRS dose)",
        notes: "Start at 2 mcg/kg/hr. Titrate by 2–4 mcg/kg/hr every 30–60 min to MAP target. Usual effective range: 4–12 mcg/kg/hr. Max: 20 mcg/kg/hr. Wean by 25–50% once haemodynamically stable. Dilute to 10–20 mcg/mL in NS. WARNING: published paediatric hepatorenal dosing is far lower than shock infusion rates — never use this shock rate for HRS; HRS dosing is hepatology/nephrology directed and is not encoded here.",
      },
    ],
    warnings: [
      "HIGH ALERT — V1a vasopressor: peripheral and mesenteric ischaemia at high doses",
      "Reflex bradycardia — monitor ECG continuously",
      "Hyponatraemia — antidiuretic V2 effect; check serum Na every 6–8 hr",
      "Hypertension — titrate carefully; hold/reduce if MAP excessive",
      "Examine extremities every 2 hr for ischaemia (pallor, mottling, digital blanching)",
    ],
    formulations: [
      "Terlipressin acetate 1 mg/5 mL vial (200 mcg/mL)",
      "Dilute in NS or D5W — bolus: 100–200 mcg/mL | infusion: 10–20 mcg/mL",
    ],
    monitoring: [
      "Continuous ECG (reflex bradycardia, arrhythmia)",
      "Continuous arterial MAP monitoring",
      "Hourly urine output (renal perfusion — key endpoint in HRS; target ≥ 0.5 mL/kg/hr)",
      "Serum sodium every 6–8 hr (hyponatraemia risk)",
      "Peripheral perfusion: capillary refill, limb colour, digital temperature",
      "Serum creatinine / urea every 24–48 hr (HRS response monitoring)",
    ],
    reference: "No Harriet Lane 24e monograph — Nelson 22e checked; dose per current product label / local formulary where Nelson gives no dose table",
  },

  // ════════════════════════════════════════════════════════════
  //  ANTIBIOTICS
  // ════════════════════════════════════════════════════════════
  {
    id: "ampicillin",
    name: "Ampicillin",
    category: "antibiotic",
    indications: ["Neonatal sepsis (combined with gentamicin)", "Meningitis (Group B Strep, Listeria)", "Pneumonia (non-severe)"],
    doses: [
      { min: 100, max: 200, unit: "mg/kg/day", perKg: true, route: "IV over 15–30 min", frequency: "Divided every 6 hr", label: "Standard — infant/child 1 mo and over, daily total (HL; neonatal PNA-banded)", minAgeMonths: 1, maxDailyDose_num: 8000, notes: "Daily total 100–200 mg/kg/day divided every 6 hours. Daily total, not a single dose." },
      { min: 300, max: 400, unit: "mg/kg/day", perKg: true, route: "IV", maxDose: "12000 mg/day", maxDailyDose_num: 12000, frequency: "Divided every 4-6 hr", label: "Meningitis / severe infection — infant/child 1 mo and over, daily total (HL)", minAgeMonths: 1, notes: "Daily total 300–400 mg/kg/day divided every 4–6 hours for meningitis/severe infection. Daily total, not a single dose." },
    ],
    formulations: ["250 mg", "500 mg", "1 g vials"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "10–30 mL/min/1.73m²", adjustment: "Every 6–8 hr (standard), every 8–12 hr (meningitis doses)" },
      { gfr: "< 10 mL/min/1.73m²", adjustment: "Every 8–12 hr; seizure risk with accumulation" },
    ],
    reference: "Harriet Lane 24e Ch.31, p.866 | WHO PF 2024",
  },
  {
    id: "gentamicin",
    name: "Gentamicin",
    highAlert: true,
    category: "antibiotic",
    indications: ["Gram-negative sepsis", "Neonatal sepsis (combined)", "Endocarditis (synergy)"],
    doses: [
      { min: 4, max: 5, unit: "mg/kg/dose", perKg: true, route: "IV over 30 min", frequency: "Every 24 hr (once-daily preferred > 1 month)", label: "Children > 1 month (once-daily, WHO PF 2024; HL traditional dosing in notes; no mg maximum stated for this WHO row — no structured cap)", minAgeMonths: 1, minAgeExclusive: true, notes: "WHO PF 2024 once-daily 4-5 mg/kg/dose over 1 month with level monitoring; no mg maximum is stated for this WHO row, so no structured cap is applied — dose by weight and levels. Harriet Lane traditional dosing (p.1018): 7.5 mg/kg/day divided every 8 hr (eGFR over 75) — the once-daily headline is the WHO figure, not the HL divided figure." },
      { min: 4, max: 5, unit: "mg/kg/dose", perKg: true, route: "IV over 30 min", frequency: "Interval by PMA/PNA table — see notes", label: "Neonate/infant — PMA/PNA table (not calculated)", maxAgeMonths: 1, calculable: false, doseBasis: "non-calculable", notes: "Harriet Lane neonatal table by postconceptional age (PCA) and postnatal age (PNA): PCA 29 wk or under — 0-7 days 5 mg/kg q48h, 8-28 days 4 mg/kg q36h, over 28 days 4 mg/kg q24h; PCA 30-34 wk — 0-7 days 4.5 mg/kg q36h, over 7 days 4 mg/kg q24h; PCA 35 wk or over — 4 mg/kg q24h (q36h if cooled for HIE). Select the exact PCA/PNA cell; one interval must never be applied to all neonates. Level monitoring essential." },
    ],
    warnings: ["Nephrotoxic and ototoxic — use shortest effective course", "Monitor levels by regimen: peak/trough targets differ between once-daily and traditional divided dosing — follow local aminoglycoside protocol", "Ensure adequate hydration"],
    formulations: ["10 mg/mL", "40 mg/mL"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "40–60 mL/min/1.73m²", adjustment: "Extend interval to every 36 hr; monitor levels" },
      { gfr: "20–40 mL/min/1.73m²", adjustment: "Extend to every 48 hr; level monitoring mandatory" },
      { gfr: "< 20 mL/min/1.73m²", adjustment: "Extend to every 72–96 hr OR dose by drug level monitoring; consider alternative" },
    ],
    monitoring: ["Serum creatinine and gentamicin levels every 48–72 hr", "Urine output"],
    reference: "Harriet Lane 24e Ch.31, p.1018 | WHO PF 2024",
  },
  {
    id: "ceftriaxone",
    name: "Ceftriaxone",
    category: "antibiotic",
    indications: ["Meningitis", "Sepsis", "Pneumonia", "Fever in sickle cell disease", "Lyme disease"],
    doses: [
      { min: 25, max: 50, unit: "mg/kg/dose", perKg: true, route: "IM / IV", maxDose: "250 mg/dose", maxSingleDose_num: 250, frequency: "Single dose only", label: "PER DOSE — neonate, 1 mo and under: gonococcal ophthalmia/prophylaxis ONLY (single dose)", maxAgeMonths: 1, notes: "The only neonatal ceftriaxone dose in Harriet Lane 24e. Contraindicated with hyperbilirubinaemia; never with IV calcium-containing solutions under 28 days. For other neonatal infections use an alternative cephalosporin." },
      { min: 50, max: 75, unit: "mg/kg/day", perKg: true, route: "IV over 30 min / IM", maxDose: "2000 mg/day", maxDailyDose_num: 2000, frequency: "Divided every 12–24 hr", label: "Mild/moderate infection — infant over 1 mo and child (daily total, NOT a single dose)", minAgeMonths: 1, minAgeExclusive: true, notes: "50-75 mg/kg/day, maximum 2 g/day (Harriet Lane 24e). The 100 mg/kg/day / 4 g/day figures are the severe/meningitis band below, not the standard dose." },
      { value: 100, unit: "mg/kg/day", perKg: true, route: "IV", maxDose: "4000 mg/day", maxDailyDose_num: 4000, maxSingleDose_num: 2000, frequency: "Divided every 12 hr", label: "Severe infection / meningitis — infant over 1 mo and child (daily total, NOT a single dose)", minAgeMonths: 1, minAgeExclusive: true, notes: "100 mg/kg/day divided q12h, maximum 2 g/dose and 4 g/day (Harriet Lane 24e)." },
    ],
    warnings: ["AVOID in neonates < 28 days — displaces bilirubin, risk of kernicterus", "NEVER mix with calcium-containing IV fluids (precipitates)", "Risk of biliary sludge with prolonged use"],
    formulations: ["250 mg", "1 g", "2 g vials"],
    renalFlag: "none",
    renalAdjustment: [
      { gfr: "Any", adjustment: "No dose adjustment needed (predominantly hepatic elimination); increase interval if severe combined renal+hepatic impairment" },
    ],
    reference: "PALS 2025 | Harriet Lane 24e Ch.31, p.917 | WHO PF 2024",
  },
  {
    id: "vancomycin",
    name: "Vancomycin",
    highAlert: true,
    category: "antibiotic",
    indications: ["MRSA infections", "CoNS bacteremia", "CNS infections (with rifampicin)", "Confirmed/suspected resistant gram-positive infection"],
    doses: [
      { value: 10, unit: "mg/kg/dose", perKg: true, route: "IV over 60–90 min", frequency: "Interval by PMA/PNA table — see notes", label: "Neonate, 1 mo and under — bacteraemia (interval table, not calculated)", maxAgeMonths: 1, calculable: false, doseBasis: "non-calculable", notes: "Harriet Lane neonatal vancomycin: bacteraemia 10 mg/kg/dose, meningitis/pneumonia 15 mg/kg/dose, interval by postmenstrual age (PMA) and postnatal age (PNA): PMA 29 wk or under — 0-14 days q18h, over 14 days q12h; PMA 30-36 wk — 0-14 days q12h, over 14 days q8h; PMA 37-44 wk — 0-7 days q12h, over 7 days q8h; PMA 45 wk or over — q6h. The q6h child interval must never be applied to a neonate. AUC/TDM-guided." },
      { value: 15, unit: "mg/kg/dose", perKg: true, route: "IV over 60–90 min", frequency: "Interval by PMA/PNA table — see notes", label: "Neonate, 1 mo and under — meningitis/pneumonia (interval table, not calculated)", maxAgeMonths: 1, calculable: false, doseBasis: "non-calculable", notes: "15 mg/kg/dose with the PMA/PNA interval table in the bacteraemia row above (q6h only at PMA 45 wk or over). AUC/TDM-guided." },
      { value: 15, unit: "mg/kg/dose", perKg: true, route: "IV over 60–90 min", maxDose: "2500 mg/dose", maxSingleDose_num: 2500, frequency: "Q6 hr (1 mo-12 yr); adolescent over 12 yr Q6-8 hr, older adolescent Q8 hr", label: "Standard dosing — infant over 1 mo and child", minAgeMonths: 1, minAgeExclusive: true, notes: "15 mg/kg/dose every 6 hours from 1 month (adolescents q6-8h), AUC-guided (AUC/MIC 400–600). Maximum 2.5 g per dose. Neonates use the PMA/PNA table rows above." },
      { value: 20, unit: "mg/kg/dose", perKg: true, route: "IV over 60–90 min", maxDose: "2500 mg/dose", maxSingleDose_num: 2500, frequency: "Q6 hr (1 mo-12 yr); adolescent over 12 yr Q6-8 hr, older adolescent Q8 hr", label: "Meningitis / pneumonia (escalation) — infant over 1 mo and child", minAgeMonths: 1, minAgeExclusive: true, notes: "20 mg/kg/dose every 6 hours for meningitis/pneumonia from 1 month, AUC-guided. This is the escalation, not the standard dose." },
    ],
    warnings: ["Red man syndrome with rapid infusion (histamine release) — slow to > 60 min", "Nephrotoxicity — especially with aminoglycosides", "AUC-guided monitoring preferred over trough-only; target AUC 400–600"],
    formulations: ["500 mg", "1 g vials (reconstitute to 5–10 mg/mL)"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "40–60 mL/min/1.73m²", adjustment: "Every 8–12 hr; check AUC or trough (target trough 10–15 mcg/mL)" },
      { gfr: "20–40 mL/min/1.73m²", adjustment: "Every 12–24 hr; mandatory AUC monitoring" },
      { gfr: "< 20 mL/min/1.73m²", adjustment: "Every 24–72 hr; dose only after level < 10 mcg/mL; IDSA recommends AUC-guided dosing" },
    ],
    monitoring: ["AUC/MIC or trough levels, SCr every 48–72 hr"],
    reference: "Harriet Lane 24e Ch.31, p.1265 | IDSA Vancomycin TDM 2020",
  },
  {
    id: "meropenem",
    name: "Meropenem",
    category: "antibiotic",
    indications: ["Severe/complicated sepsis", "Multi-drug resistant organisms", "Febrile neutropenia (high-risk)", "CNS infection (meningitis)"],
    doses: [
 {
  "value": 20,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV over 15–30 min",
  "frequency": "Interval/dose by weight and postnatal age — see notes",
  "label": "Neonate and infant under 3 mo — non-CNS (weight/age table, not calculated)",
  "maxAgeMonths": 3,
  "maxAgeExclusive": true,
  "calculable": false,
  "doseBasis": "non-calculable",
  "notes": "Harriet Lane non-CNS dosing under 3 mo (MIC under 4): 2 kg or under — 14 days or under 20 mg/kg/dose q12h, 15-28 days 20 mg/kg/dose q8h, 29-60 days 30 mg/kg/dose q8h; over 2 kg — 14 days or under 20 mg/kg/dose q8h, 15-60 days 30 mg/kg/dose q8h. Moderately resistant isolate (MIC 4-8): 40 mg/kg/dose, q12h only if 2 kg or under and 14 days or under, otherwise q8h. The child q8h standard row must not be applied unchanged to a young neonate."
 },
 {
  "value": 40,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV over 30 min",
  "frequency": "Every 12 hr",
  "label": "Meningitis — neonate/infant, 2 kg or under and under 0.5 mo (q12h) (age: up to 0.5 mo)",
  "maxAgeMonths": 0.5, "maxAgeExclusive": true,
  "maxWeightKg": 2,
  "notes": "40 mg/kg/dose q12h in this smallest/youngest band (Harriet Lane 24e); q8h in the bands below."
 },
 {
  "value": 40,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV over 30 min",
  "frequency": "Every 8 hr",
  "label": "Meningitis — neonate/infant, over 2 kg and under 0.5 mo (q8h) (age: up to 0.5 mo)",
  "maxAgeMonths": 0.5, "maxAgeExclusive": true,
  "minWeightKg": 2,
  "minWeightExclusive": true,
  "notes": "40 mg/kg/dose q8h over 2 kg even at 14 days or under (Harriet Lane 24e)."
 },
 {
  "value": 40,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV over 30 min",
  "maxDose": "2000 mg/dose",
  "maxSingleDose_num": 2000,
  "frequency": "Every 8 hr",
  "label": "Meningitis / CNS infection — infant over 2 wk to under 3 mo",
  "minAgeMonths": 0.5,
  "minAgeExclusive": true,
  "maxAgeMonths": 3,
  "maxAgeExclusive": true,
  notes: "40 mg/kg/dose q8h in infants over 14 days old (and over 2 kg at any neonatal age — confirm weight band in the table row above if 14 days or under) (Harriet Lane 24e p.1095)."
 },
 {
  "value": 20,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV over 15–30 min",
  "maxDose": "1000 mg/dose",
  "maxSingleDose_num": 1000,
  "frequency": "Every 8 hr",
  "label": "Standard (non-meningitis) infection — infant/child 3 mo and over",
  "minAgeMonths": 3,
  "notes": "Intra-abdominal, mild/moderate infection and febrile neutropenia empiric therapy from 3 months (Harriet Lane 24e). Under 3 mo use the weight/age table row."
 },
 {
  "value": 40,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV over 30 min",
  "maxDose": "2000 mg/dose",
  "maxSingleDose_num": 2000,
  "frequency": "Every 8 hr",
  "label": "Meningitis / severe infection — infant/child 3 mo and over",
  "minAgeMonths": 3
 },
 {
  "value": 20,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV extended infusion over 3–4 hr",
  "maxDose": "1000 mg/dose",
  "maxSingleDose_num": 1000,
  "frequency": "Every 8 hr",
  "label": "Extended infusion — infant/child 3 mo and over, standard dose for resistant organisms (HL dose figure; extended duration per local protocol)",
  "minAgeMonths": 3,
  "notes": "Extended infusion of the HL standard 20 mg/kg/dose; HL notes considering 4 hr infusion for moderately resistant isolates (neonatal section, p.1095) — the 3-4 hr extended duration here follows local protocol, not an HL child extended-infusion regimen. Meningitis dosing above is separate."
 }
],
    warnings: ["Seizures at high doses — especially in renal impairment", "Carbapenem stewardship — restrict to resistant organisms"],
    formulations: ["500 mg", "1 g vials"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "26–50 mL/min/1.73m²", adjustment: "Standard dose every 12 hr" },
      { gfr: "10–25 mL/min/1.73m²", adjustment: "50% dose every 12 hr" },
      { gfr: "< 10 mL/min/1.73m²", adjustment: "50% dose every 24 hr; supplement after HD" },
    ],
    reference: "Harriet Lane 24e Ch.31, p.1095 (Meropenem monograph)",
  },
  {
    id: "piperacillin-tazobactam",
    name: "Pip-Tazo",
    genericName: "Piperacillin-Tazobactam",
    category: "antibiotic",
    indications: ["Broad-spectrum coverage", "Febrile neutropenia", "Hospital-acquired pneumonia", "Intra-abdominal infection"],
    doses: [
{"route": "IV", "frequency": "Every 6-8 hours (band-dependent)", "unit": "mg/kg/dose (piperacillin component)", "perKg": true, "doseBasis": "non-calculable", "label": "Neonate/infant under 2 mo, age/PMA/weight-banded table (HL limited data; not calculable - PMA not an app input)", "notes": "HL neonate/infant (limited data): 2 kg and under - 7 days and under 100 mg/kg/dose Q8 hr; 8-28 days at 30 wk PMA and under 100 Q8 hr, over 30 wk PMA 80 Q6 hr; 29-60 days 80 Q6 hr. Over 2 kg, 60 days and under: 80 mg/kg/dose Q6 hr (Harriet Lane 24e p.1170). Confirm exact age/PMA/weight band - not calculated here.", "calculable": false, "value": 100},
{"route": "IV", "frequency": "Every 6 hours", "unit": "mg/kg/dose (piperacillin component)", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — infant 2-9 mo, severe infection/nosocomial pneumonia (HL)", "notes": "HL severe infections/nosocomial pneumonia 2-9 mo: 80 mg/kg/dose IV Q6 hr; max dose all ages 16 g/24 hr (Harriet Lane 24e p.1170).", "minAgeMonths": 2, "maxAgeMonths": 9, "maxDailyDose_num": 16000, "maxDose": "16000 mg/day", "value": 80},
{"route": "IV", "frequency": "Every 8 hours", "unit": "mg/kg/dose (piperacillin component)", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — infant 2-9 mo, appendicitis/peritonitis (HL)", "notes": "HL appendicitis/peritonitis 2-9 mo: 80 mg/kg/dose IV Q8 hr (interval may shorten to Q6 hr); max 16 g/24 hr (Harriet Lane 24e p.1170).", "minAgeMonths": 2, "maxAgeMonths": 9, "maxDailyDose_num": 16000, "maxDose": "16000 mg/day", "value": 80},
{"route": "IV", "frequency": "Every 6 hours", "unit": "mg/kg/dose (piperacillin component)", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — child/adolescent over 9 mo, severe infection/nosocomial pneumonia (HL; max 4000 mg/dose)", "notes": "HL severe infections/nosocomial pneumonia, over 9 mo child/adolescent: 100 mg/kg/dose (max 4000 mg/dose) IV Q6 hr; max 16 g/24 hr. Lengthening infusion to 4 hr may enhance pharmacodynamics (Harriet Lane 24e p.1170).", "minAgeMonths": 9, "minAgeExclusive": true, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 4000, "maxDailyDose_num": 16000, "maxDose": "4000 mg/dose", "value": 100},
{"route": "IV", "frequency": "Every 8 hours", "unit": "mg/kg/dose (piperacillin component)", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — child/adolescent over 9 mo, appendicitis/peritonitis, 40 kg and under (HL; max 3000 mg/dose)", "notes": "HL appendicitis/peritonitis over 9 mo, 40 kg and under: 100 mg/kg/dose (max 3000 mg/dose) IV Q8 hr; max 16 g/24 hr (Harriet Lane 24e p.1170).", "minAgeMonths": 9, "minAgeExclusive": true, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxWeightKg": 40, "maxSingleDose_num": 3000, "maxDailyDose_num": 16000, "maxDose": "3000 mg/dose", "value": 100},
{"route": "IV", "frequency": "Every 6 hours", "unit": "mg/dose", "perKg": false, "doseBasis": "fixed", "maxSingleDose_num": 3000, "label": "Fixed dose — child/adolescent over 9 mo, appendicitis/peritonitis, over 40 kg, 3 g/dose (HL; max 16 g/day)", "notes": "HL appendicitis/peritonitis over 9 mo, over 40 kg: 3 g/dose IV Q6 hr; max 16 g/24 hr (Harriet Lane 24e p.1170).", "minAgeMonths": 9, "minAgeExclusive": true, "maxAgeMonths": 216, "maxAgeExclusive": true, "minWeightKg": 40, "minWeightExclusive": true, "maxDailyDose_num": 16000, "maxDose": "16000 mg/day", "value": 3000},
{"route": "IV", "frequency": "Divided every 4-6 hours", "unit": "mg/kg/day (piperacillin component)", "perKg": true, "doseBasis": "per-day", "label": "DAILY TOTAL — cystic fibrosis antipseudomonal, all ages in this app under 18 yr, divided Q4-6 hr (HL; max 24 g/day; NOT a single dose)", "notes": "HL cystic fibrosis (all ages): 350-600 mg/kg/24 hr IV divided Q4-6 hr, max 24 g/24 hr (Harriet Lane 24e p.1170). Daily total, not a single dose.", "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 24000, "maxDose": "24000 mg/day", "min": 350, "max": 600}
],
    formulations: ["2.25 g", "3.375 g", "4.5 g vials"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "20–40 mL/min/1.73m²", adjustment: "Reduce to every 8 hr" },
      { gfr: "< 20 mL/min/1.73m²", adjustment: "Reduce to every 12 hr; supplement post-dialysis" },
    ],
    reference: "Harriet Lane 24e Ch.31, p.1170 (Piperacillin with tazobactam monograph)",
  },
  {
    id: "acyclovir",
    name: "Acyclovir",
    category: "antiviral",
    indications: ["HSV encephalitis", "Neonatal HSV (systemic)", "Severe varicella zoster", "Immunocompromised VZV/HSV"],
    doses: [
{ value: 20, unit: "mg/kg/dose", perKg: true, route: "IV over 1 hr", frequency: "Every 12 hours", label: "Neonatal HSV — neonate/infant under 3 mo (under 34 wk postmenstrual age; HL)", maxAgeMonths: 3, maxAgeExclusive: true, doseBasis: "per-dose", notes: "HL neonatal HSV under 34 wk postmenstrual age: 40 mg/kg/day divided Q12 hr = 20 mg/kg/dose Q12 hr. Specialist care, hydration, renal adjustment (Harriet Lane 24e p.844)." },
      { value: 20, unit: "mg/kg/dose", perKg: true, route: "IV over 1 hr", frequency: "Every 8 hours", label: "Neonatal HSV — neonate/infant under 3 mo (34 wk postmenstrual age and over; HL)", maxAgeMonths: 3, maxAgeExclusive: true, doseBasis: "per-dose", notes: "HL neonatal HSV at 34 wk postmenstrual age and over: 60 mg/kg/day divided Q8 hr = 20 mg/kg/dose Q8 hr. Specialist care, hydration, renal adjustment (Harriet Lane 24e p.844)." },
{
 "min": 10,
 "max": 15,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "IV over 1 hr",
 "frequency": "Every 8 hr",
 "label": "HSV encephalitis — child 3 mo to under 12 yr",
 "minAgeMonths": 3,
 "maxAgeMonths": 144, "maxAgeExclusive": true,
 "notes": "10–15 mg/kg/dose every 8 hours (30–45 mg/kg/day) for HSV encephalitis in this age group."
},
{
 "value": 10,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "IV over 1 hr",
 "frequency": "Every 8 hr",
 "label": "HSV encephalitis — adolescent 12 yr and over",
 "minAgeMonths": 144,
 "notes": "10 mg/kg/dose every 8 hours (30 mg/kg/day) at 12 yr and over (HL >=12 yr band, Harriet Lane 24e p.843)."
},
{
 "value": 10,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "IV over 1 hr",
 "frequency": "Every 8 hr for 7-10 days",
 "doseBasis": "per-dose",
 "label": "PER DOSE — herpes zoster IV, all ages (HL)",
 "notes": "Zoster IV all ages: 30 mg/kg/day divided Q8 hr (10 mg/kg/dose) x 7-10 days (Harriet Lane 24e p.843)."
},
{
 "value": 10,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "IV over 1 hr",
 "frequency": "Every 8 hr for 7-10 days",
 "minAgeMonths": 24,
 "doseBasis": "per-dose",
 "label": "PER DOSE — severe varicella IV, age 2 yr and over (HL)",
 "notes": "Varicella IV age 2 yr and over: 30 mg/kg/day divided Q8 hr (10 mg/kg/dose) x 7-10 days (Harriet Lane 24e p.843)."
}
],
    warnings: ["Nephrotoxic with rapid infusion — give over MINIMUM 1 hr with adequate hydration (10 mL/kg before dose)", "Acyclovir crystalluria — ensure urine output > 1 mL/kg/hr"],
    formulations: ["250 mg vials (25 mg/mL when reconstituted)"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "25–50 mL/min/1.73m²", adjustment: "Standard dose every 12 hr" },
      { gfr: "10–25 mL/min/1.73m²", adjustment: "Standard dose every 24 hr" },
      { gfr: "< 10 mL/min/1.73m²", adjustment: "50% dose every 24 hr; supplement post-HD" },
    ],
    monitoring: ["Serum creatinine and urine output daily", "BUN"],
    reference: "WHO PF 2024 | Harriet Lane 24e Ch.31, p.843",
  },
  {
    id: "linezolid",
    name: "Linezolid",
    category: "antibiotic",
    indications: ["MRSA (alternative to vancomycin)", "VRE infections", "CNS MRSA infection"],
    doses: [
      { value: 10, unit: "mg/kg/dose", perKg: true, route: "IV over 30–120 min / PO", maxDose: "600 mg/dose", frequency: "Q8-12 hr by weight/postnatal-age band — see notes, do not default to Q8 hr", label: "PER DOSE — neonate under 1 mo, weight/postnatal-age-banded interval in notes (HL)", maxAgeMonths: 1, maxAgeExclusive: true, maxSingleDose_num: 600, notes: "HL neonatal linezolid 10 mg/kg/dose: under 1 kg — under 14 days Q12 hr, 14 days and over Q8 hr; 1-2 kg — under 7 days Q12 hr, 7-28 days Q8 hr; over 2 kg Q8 hr. Alternate gestation bands in monograph (Harriet Lane 24e p.1079). Select the exact band interval." },
      { value: 10, unit: "mg/kg/dose", perKg: true, route: "IV over 30–120 min / PO", maxDose: "600 mg/dose", frequency: "Every 8 hours", label: "PER DOSE — infant/child 1 mo to under 12 yr, pneumonia/bacteraemia/bone-joint/complicated skin/VRE (HL; uncomplicated skin 5-11 yr is Q12 hr row below)", minAgeMonths: 1, maxAgeMonths: 144, maxAgeExclusive: true, maxSingleDose_num: 600, notes: "HL infant/child under 12 yr: 10 mg/kg/dose IV/PO Q8 hr for pneumonia, bacteraemia, bone/joint, septic thrombosis, complicated skin and VRE; max 600 mg/dose (p.1080)." },
      { value: 10, unit: "mg/kg/dose", perKg: true, route: "IV over 30–120 min / PO", maxDose: "600 mg/dose", frequency: "Every 12 hours", label: "PER DOSE — child 5 yr to under 12 yr, uncomplicated skin/skin-structure infection Q12 hr (HL; under 5 yr Q8 hr row above)", minAgeMonths: 60, maxAgeMonths: 144, maxAgeExclusive: true, maxSingleDose_num: 600, notes: "HL uncomplicated skin/skin-structure: under 5 yr 10 mg/kg/dose Q8 hr, 5-11 yr 10 mg/kg/dose Q12 hr; max 600 mg/dose under 12 yr (p.1080)." },
      { value: 600, unit: "mg/dose", perKg: false, route: "IV over 30–120 min / PO", maxDose: "600 mg/dose", frequency: "Every 12 hours", label: "PER DOSE — age 12 yr and over, fixed 600 mg Q12 hr (HL 12 yr and over/adult figure, not per-kg)", minAgeMonths: 144, maxSingleDose_num: 600, notes: "HL 12 yr and over and adult: fixed 600 mg IV/PO Q12 hr — NOT 10 mg/kg (a 40 kg adolescent receives 600 mg, not 400 mg). Adults with uncomplicated infection may use 400 mg Q12 hr per HL; that adult alternative is not this row (p.1080)." },
    ],
    warnings: ["Serotonin syndrome with SSRIs/MAOIs", "Myelosuppression with prolonged use (> 2 weeks) — monitor CBC weekly", "MAO inhibitor — food interactions"],
    formulations: ["2 mg/mL IV solution (300 mL)", "600 mg tablets", "100 mg/5 mL oral suspension"],
    renalFlag: "none",
    renalAdjustment: [
      { gfr: "Any", adjustment: "No dose adjustment required; however two primary metabolites accumulate in severe renal failure — significance uncertain" },
    ],
    reference: "Harriet Lane 24e Ch.31, p.1079 (Linezolid monograph)",
  },

  // ════════════════════════════════════════════════════════════
  //  ANTIEPILEPTICS
  // ════════════════════════════════════════════════════════════
  {
    id: "lorazepam",
    name: "Lorazepam",
    genericName: "Ativan",
    highAlert: true,
    category: "antiepileptic",
    indications: ["Status epilepticus (1st line IV)", "Acute seizures"],
    doses: [
      { min: 0.05, max: 0.1, unit: "mg/kg", perKg: true, route: "IV/IO", maxDose: "4 mg", frequency: "May repeat once after 5 min", label: "Status epilepticus — 1st line, neonate/infant/child/adolescent, all ages (HL)", notes: "PALS 2025: Preferred first-line IV BZD over diazepam", adultMaxDose_num: 4 },
    ],
    warnings: ["Respiratory depression — airway management ready", "PALS 2025: If IV unavailable, use IN midazolam 0.2 mg/kg or IM midazolam 0.2 mg/kg"],
    formulations: ["2 mg/mL", "4 mg/mL"],
    reference: "PALS 2025 | Harriet Lane 24e Ch.31, p.1085",
  },
  {
    id: "midazolam-seizure",
    name: "Midazolam (Seizure)",
    highAlert: true,
    category: "antiepileptic",
    indications: ["Status epilepticus (when IV unavailable)", "Pre-hospital seizure", "Acute seizure in community"],
    doses: [
      { min: 0.2, max: 0.3, unit: "mg/kg", perKg: true, route: "Intranasal (atomiser)", maxDose: "10 mg/dose", maxSingleDose_num: 10, frequency: "Single intranasal dose; may repeat once after 10 min if no response (HL seizure-cluster)", label: "1st line — infant/child 1 mo and over, no IV access", minAgeMonths: 1, notes: "PALS 2025: 0.2 mg/kg IN; HL intranasal seizure-cluster dose 0.2-0.3 mg/kg/dose, max 10 mg/dose, half in each nostril, may repeat once after 10 min (Harriet Lane 24e p.1111)" },
      { min: 0.1, max: 0.2, unit: "mg/kg", perKg: true, route: "IM", maxDose: "10 mg/dose", maxSingleDose_num: 10, frequency: "Single IM dose", label: "IM alternative — infant/child 1 mo and over (PALS named source)", minAgeMonths: 1, notes: "PALS 2025 IM seizure dose (named source); HL monograph IM figure is for procedural sedation (0.1-0.15 mg/kg/dose, max 10 mg), a different indication (Harriet Lane 24e p.1110)." },
      { min: 0.2, max: 0.3, unit: "mg/kg", perKg: true, route: "Buccal", frequency: "Single buccal dose", maxDose: "10 mg/dose", maxSingleDose_num: 10, label: "Buccal midazolam — infant/child 1 mo and over", minAgeMonths: 1, notes: "Buccal 0.2–0.3 mg/kg, maximum 10 mg. Licensed formulation preferred." },
    ],
    reference: "PALS 2025 | Harriet Lane 24e Ch.31, p.1110",
  },
  {
    id: "levetiracetam",
    name: "Levetiracetam",
    genericName: "Keppra",
    category: "antiepileptic",
    indications: ["Status epilepticus (2nd line after BZD)", "Seizure maintenance therapy"],
    doses: [
      { min: 40, max: 60, unit: "mg/kg", perKg: true, route: "IV over 5–15 min", frequency: "Single IV loading dose (status epilepticus)", maxDose: "4500 mg", maxSingleDose_num: 4500, label: "Loading — infant/child/adolescent 1 mo and over, status epilepticus 2nd line (HL/PALS)", minAgeMonths: 1, notes: "Harriet Lane 24e: 40–60 mg/kg IV is now evidence-based loading dose" },
      { min: 20, max: 60, unit: "mg/kg/day", perKg: true, route: "IV / PO", maxDose: "3000 mg/day", maxDailyDose_num: 3000, frequency: "Divided every 12 hr", label: "Maintenance — infant/child 1 mo and over, daily total (HL age bands in notes)", minAgeMonths: 1, notes: "HL partial-seizure bands (p.1073): 1-5 mo start 7 mg/kg/dose BID to recommended 21 mg/kg/dose BID (42 mg/kg/day); 6 mo-3 yr start 10 to 25 mg/kg/dose BID (50 mg/kg/day); 4-15 yr start 10 up to 30 mg/kg/dose BID or max 3000 mg/day; 16 yr and over fixed 500 mg BID up to 1500 mg BID. The 20-60 range shown spans these bands — the top of the range is NOT for infants; use the band for this child and neurology direction." },
    ],
    warnings: ["Behavioral side effects: agitation, aggression (especially in children)", "Few drug interactions — advantage over phenytoin"],
    formulations: ["100 mg/mL IV solution", "500 mg tablets", "100 mg/mL oral solution"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "30–50 mL/min/1.73m²", adjustment: "Reduce dose by 25%; every 12 hr" },
      { gfr: "< 30 mL/min/1.73m²", adjustment: "Reduce dose by 50%; supplement post-dialysis" },
    ],
    monitoring: ["Renal function", "CBC (rare cytopenias)"],
    reference: "Harriet Lane 24e Ch.31, p.1073 | PALS 2025",
  },
  {
    id: "phenobarbital",
    name: "Phenobarbital",
    highAlert: true,
    category: "antiepileptic",
    indications: ["Status epilepticus (3rd line)", "Neonatal seizures (1st line)", "Seizure maintenance"],
    doses: [
{
 "value": 20,
 "unit": "mg/kg",
 "perKg": true,
 "route": "IV at ≤ 2 mg/kg/min",
 "maxDose": "1000 mg/dose",
 "maxSingleDose_num": 1000,
 "frequency": "Single loading dose IV (further 5-10 mg/kg only under specialist guidance, max total 30 mg/kg)",
 "label": "Status epilepticus loading dose — neonate/infant/child/adolescent, all ages",
 "doseBasis": "per-dose",
 "notes": "Load 20 mg/kg IV; a further 5-10 mg/kg may be given to a maximum total of 30 mg/kg under specialist guidance. 40 mg/kg is not the initial load."
},
{
 "min": 15,
 "max": 20,
 "unit": "mg/kg",
 "perKg": true,
 "route": "IV at ≤ 1 mg/kg/min",
 "frequency": "Single loading dose IV (additional 5 mg/kg increments only under specialist guidance, max total 30 mg/kg)",
 "label": "Neonatal seizures — loading (neonate only)",
 "maxAgeMonths": 1,
 "maxSingleDose_num": 1000,
 "maxDose": "1000 mg/dose",
 "doseBasis": "per-dose",
 "notes": "Load 15-20 mg/kg IV in neonates; additional 5 mg/kg increments to a maximum total of 30 mg/kg under specialist guidance."
},
{
 "min": 3,
 "max": 5,
 "unit": "mg/kg/day",
 "perKg": true,
 "route": "IV / PO",
 "frequency": "Once daily to twice daily",
 "maxDailyDosePerKg_num": 5, "maxDose": "5 mg/kg/day", "label": "Maintenance — neonate, daily total (HL; HL states no mg maximum — no structured cap)",
 "maxAgeMonths": 1, "maxAgeExclusive": true,
 "doseBasis": "per-day",
 "notes": "Neonatal maintenance 3-5 mg/kg/day divided once daily-BID (daily total). Target level 20-40 mcg/mL."
},
{
 "min": 5,
 "max": 6,
 "unit": "mg/kg/day",
 "perKg": true,
 "route": "IV / PO",
 "frequency": "Once daily to twice daily",
 "minAgeMonths": 1,
 "minAgeExclusive": true,
 "maxAgeMonths": 12, "maxAgeExclusive": true,
 "doseBasis": "per-day",
 "maxDailyDosePerKg_num": 6, "maxDose": "6 mg/kg/day", "label": "DAILY TOTAL — infant 1 mo to under 12 mo, maintenance divided once daily-BID (HL; HL states no mg maximum — no structured cap; NOT a single dose)",
 "notes": "Infant maintenance 5-6 mg/kg/day divided once daily-BID (Harriet Lane 24e p.1162)."
},
{
 "min": 6,
 "max": 8,
 "unit": "mg/kg/day",
 "perKg": true,
 "route": "IV / PO",
 "frequency": "Once daily to twice daily",
 "minAgeMonths": 12,
 "minAgeExclusive": true,
 "maxAgeMonths": 72,
 "maxAgeExclusive": true,
 "doseBasis": "per-day",
 "maxDailyDosePerKg_num": 8, "maxDose": "8 mg/kg/day", "label": "DAILY TOTAL — child 1-5 yr maintenance (HL; HL states no mg maximum — no structured cap)",
 "notes": "Age 1-5 yr maintenance 6-8 mg/kg/day divided once daily-BID (Harriet Lane 24e p.1162)."
},
{
 "min": 4,
 "max": 6,
 "unit": "mg/kg/day",
 "perKg": true,
 "route": "IV / PO",
 "frequency": "Once daily to twice daily",
 "minAgeMonths": 72,
 "maxAgeMonths": 156, "maxAgeExclusive": true,
 "doseBasis": "per-day",
 "maxDailyDosePerKg_num": 6, "maxDose": "6 mg/kg/day", "label": "DAILY TOTAL — child 6-12 yr maintenance (HL; HL states no mg maximum — no structured cap)",
 "notes": "Age 6-12 yr maintenance 4-6 mg/kg/day divided once daily-BID (Harriet Lane 24e p.1162)."
},
{
 "min": 1,
 "max": 3,
 "unit": "mg/kg/day",
 "perKg": true,
 "route": "IV / PO",
 "frequency": "Once daily to twice daily",
 "minAgeMonths": 156,
 "doseBasis": "per-day",
 "maxDailyDosePerKg_num": 3, "maxDose": "3 mg/kg/day", "label": "DAILY TOTAL — over 12 yr maintenance (HL; HL states no mg maximum — no structured cap)",
 "notes": "Over 12 yr maintenance 1-3 mg/kg/day divided once daily-BID (Harriet Lane 24e p.1162). The 3-8 mg/kg/day figure is the hyperbilirubinaemia range, not maintenance."
}
],
    warnings: ["Respiratory depression and hypotension with high-dose loading — airway management essential", "Sedation can mask neurological deterioration"],
    formulations: ["200 mg/mL injection", "15 mg/5 mL elixir", "30 mg tablets"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "< 10 mL/min/1.73m²", adjustment: "Increase interval to every 24–48 hr; monitor levels" },
    ],
    monitoring: ["Drug levels (target 20–40 mcg/mL)", "RR, BP during loading"],
    reference: "PALS 2025 | Harriet Lane 24e Ch.31, p.1162",
  },
  {
    id: "fosphenytoin",
    name: "Fosphenytoin",
    highAlert: true,
    category: "antiepileptic",
    indications: ["Status epilepticus (2nd line)", "Seizure prophylaxis post-neurotrauma"],
    doses: [
      { value: 20, unit: "mg PE/kg", perKg: true, route: "IV/IM (max IV rate 2 mg PE/kg/min, up to 150 mg PE/min)", maxDose: "1500 mg PE/dose", maxSingleDose_num: 1500, frequency: "Single loading dose (IV infusion at max 2 mg PE/kg/min, up to 150 mg PE/min; BP/ECG monitoring)", label: "Loading dose — all ages from birth, status epilepticus 2nd line (HL/PALS)", notes: "HL fosphenytoin (p.1014): neonate/child/adolescent see Phenytoin, 1 mg phenytoin = 1 mg PE; phenytoin loading all ages 20 mg/kg IV, max 1500 mg. IV rate ceiling: 2 mg PE/kg/min (absolute ceiling 150 mg PE/min); BP and ECG monitoring during IV loading. IM via 1-2 sites, not recommended in status epilepticus. Dosed in phenytoin equivalents (PE)." },
      { min: 4, max: 8, unit: "mg PE/kg/day", perKg: true, route: "IV / IM", frequency: "Divided every 8-12 hr (daily total)", doseBasis: "per-day", label: "DAILY TOTAL — neonate under 1 mo, maintenance usual range divided Q8-12 hr (HL phenytoin band; NOT a single dose)", maxAgeMonths: 1, maxAgeExclusive: true, notes: "HL fosphenytoin: see Phenytoin (1 mg = 1 mg PE). HL phenytoin neonate maintenance: start 5 mg/kg/day PO/IV divided Q12 hr, usual 4-8 mg/kg/day divided Q8-12 hr, initiate 12 hr after loading dose (p.1165). Levels required." },
      { value: 5, unit: "mg PE/kg/day", perKg: true, route: "IV / IM", frequency: "Divided BID-TID (daily total)", doseBasis: "per-day", label: "DAILY TOTAL — infant 1 mo to under 6 mo, maintenance STARTING dose divided BID-TID (HL phenytoin start; usual bands from 6 mo below)", minAgeMonths: 1, maxAgeMonths: 6, maxAgeExclusive: true, notes: "HL phenytoin infant/child maintenance start 5 mg/kg/day PO/IV divided BID-TID; HL usual age bands start at 6 mo (6 mo-3 yr 8-10 mg/kg/day) — no HL usual band is stated under 6 mo, so this row is the starting dose only, titrated to levels (p.1165)." },
      { min: 8, max: 10, unit: "mg PE/kg/day", perKg: true, route: "IV / IM", frequency: "Divided BID-TID (daily total)", doseBasis: "per-day", label: "DAILY TOTAL — age 6 mo to under 4 yr, maintenance usual range divided BID-TID (HL phenytoin 6 mo-3 yr band; NOT a single dose)", minAgeMonths: 6, maxAgeMonths: 48, maxAgeExclusive: true, notes: "HL phenytoin usual maintenance 6 mo-3 yr: 8-10 mg/kg/day divided BID-TID (start 5 mg/kg/day); fosphenytoin 1 mg PE = 1 mg phenytoin (p.1014, p.1165). Levels required; HL states no child maximum." },
      { min: 7.5, max: 9, unit: "mg PE/kg/day", perKg: true, route: "IV / IM", frequency: "Divided BID-TID (daily total)", doseBasis: "per-day", label: "DAILY TOTAL — age 4 yr to under 7 yr, maintenance usual range divided BID-TID (HL phenytoin 4-6 yr band; NOT a single dose)", minAgeMonths: 48, maxAgeMonths: 84, maxAgeExclusive: true, notes: "HL phenytoin usual maintenance 4-6 yr: 7.5-9 mg/kg/day divided BID-TID (start 5 mg/kg/day); fosphenytoin 1 mg PE = 1 mg phenytoin (p.1014, p.1165). Levels required; HL states no child maximum." },
      { min: 7, max: 8, unit: "mg PE/kg/day", perKg: true, route: "IV / IM", frequency: "Divided BID-TID (daily total)", doseBasis: "per-day", label: "DAILY TOTAL — age 7 yr to under 10 yr, maintenance usual range divided BID-TID (HL phenytoin 7-9 yr band; NOT a single dose)", minAgeMonths: 84, maxAgeMonths: 120, maxAgeExclusive: true, notes: "HL phenytoin usual maintenance 7-9 yr: 7-8 mg/kg/day divided BID-TID (start 5 mg/kg/day); fosphenytoin 1 mg PE = 1 mg phenytoin (p.1014, p.1165). Levels required; HL states no child maximum." },
      { min: 6, max: 7, unit: "mg PE/kg/day", perKg: true, route: "IV / IM", frequency: "Divided BID-TID (daily total)", doseBasis: "per-day", label: "DAILY TOTAL — age 10 yr to under 17 yr, maintenance usual range divided BID-TID (HL phenytoin 10-16 yr band; NOT a single dose)", minAgeMonths: 120, maxAgeMonths: 204, maxAgeExclusive: true, notes: "HL phenytoin usual maintenance 10-16 yr: 6-7 mg/kg/day divided BID-TID (start 5 mg/kg/day); fosphenytoin 1 mg PE = 1 mg phenytoin (p.1014, p.1165-1166). Levels required; HL states no child maximum (adult 300-600 mg/day is not a child cap)." },
      { min: 4, max: 7, unit: "mg PE/kg/day", perKg: true, route: "IV / IM", frequency: "Divided every 6-12 hr (daily total)", doseBasis: "per-day", label: "DAILY TOTAL — age 17 yr and over, maintenance divided Q6-12 hr (HL adult fosphenytoin figure; NOT a single dose)", minAgeMonths: 204, notes: "HL fosphenytoin adult nonemergent initial maintenance (initiated 12 hr after loading dose): 4-7 mg PE/kg/day IV/IM divided Q6-12 hr (p.1014). Younger bands use the HL phenytoin age bands above." },
    ],
    warnings: ["Dosed in PHENYTOIN EQUIVALENTS (PE) — 1.5 mg fosphenytoin = 1 mg PE", "Cardiac monitoring mandatory — QT prolongation, arrhythmia", "Safer than phenytoin peripherally (no purple glove syndrome)"],
    formulations: ["75 mg PE/mL (10 mL vial)"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "Any", adjustment: "No fosphenytoin dose adjustment; phenytoin free fraction increases in renal failure — target unbound level 1–2 mcg/mL" },
    ],
    monitoring: ["ECG, BP during infusion", "Drug levels (total 10–20, free 1–2 mcg/mL)"],
    reference: "PALS 2025 | Harriet Lane 24e Ch.31, p.1014",
  },
  {
    id: "pyridoxine",
    name: "Pyridoxine (Seizure)",
    genericName: "Vitamin B6 — for seizures",
    category: "antiepileptic",
    indications: ["Pyridoxine-dependent epilepsy", "Isoniazid/INH overdose seizures"],
    doses: [
      { value: 100, unit: "mg", perKg: false, route: "IV over 5 min", label: "Pyridoxine-dependent epilepsy trial — neonate/infant", notes: "If pyridoxine-responsive: seizures stop within minutes; if no response, try another 100 mg" , maxAgeMonths: 12, maxAgeExclusive: true },
      { value: 1, unit: "g per gram of INH ingested", perKg: false, route: "IV", maxDose: "5 g", label: "Child/adolescent/adult INH overdose — gram-for-gram antidote (not weight-based)", calculable: false, doseBasis: "non-calculable", notes: "Give 1 g pyridoxine IV per gram of isoniazid ingested, maximum 5 g; if the INH amount is unknown give 5 g IV and seek toxicology advice. Dose is by amount ingested, never by patient weight." },
    ],
    formulations: ["50 mg/mL injection"],
    reference: "Harriet Lane 24e Ch.31, p.1191 (Pyridoxine monograph)",
  },
  {
    id: "sodium-valproate-iv",
    name: "Sodium Valproate IV",
    genericName: "Depakote IV / Epilim IV",
    category: "antiepileptic",
    highAlert: true,
    indications: ["Refractory status epilepticus", "Seizure maintenance when oral route unavailable"],
    doses: [
      { value: 20, unit: "mg/kg", perKg: true, route: "IV over 5–10 min", maxDose: "3000 mg/dose", maxSingleDose_num: 3000, label: "Loading dose — child 2 yr and over, status epilepticus (hepatic risk under 2 yr)", minAgeMonths: 24, notes: "Load 20 mg/kg IV (maximum 3000 mg). Higher total loading is specialist-only and is not the initial dose.", adultMaxDose_num: 3000 },
      { min: 10, max: 15, unit: "mg/kg/day", perKg: true, route: "IV", frequency: "Daily total divided every 6 hr", label: "Initial daily total IV — child/adolescent 2 yr and over, NOT a single dose (HL: same daily dose as PO, divided Q6 hr)", minAgeMonths: 24, maxAgeMonths: 216, maxAgeExclusive: true, doseBasis: "per-day", notes: "HL seizures initial 10-15 mg/kg/DAY; IV route uses the same PO daily dose divided Q6 hr, only when PO is not possible (Harriet Lane 24e p.1263). The 10-15 mg/kg/dose Q8 hr figure in HL is the RECTAL maintenance, not IV." },
      { min: 30, max: 60, unit: "mg/kg/day", perKg: true, route: "IV", frequency: "Daily total divided every 6 hr", label: "Maintenance daily total IV — child/adolescent 2 yr and over, NOT a single dose (HL; neurology-directed titration)", minAgeMonths: 24, maxAgeMonths: 216, maxAgeExclusive: true, doseBasis: "per-day", notes: "HL maintenance 30-60 mg/kg/day after weekly increments (max 60 mg/kg/day; higher only with interacting anticonvulsants under neurology); IV: give that daily amount in Q6 hr portions; return to the oral route once it is usable (p.1263). Levels, LFTs, platelets, ammonia." },
    ],
    contraindications: ["Mitochondrial disorders (POLG mutation)", "Hepatic failure", "Urea cycle disorders", "Pregnancy (teratogen)"],
    warnings: ["INCOMPATIBLE with Meropenem — meropenem dramatically reduces valproate levels (AVOID co-administration)", "Hepatotoxicity risk — monitor LFTs", "Hyperammonemia — check ammonia if encephalopathic"],
    monitoring: ["Serum valproate levels (50–100 mcg/mL)", "Ammonia", "LFTs", "Platelets (thrombocytopenia)", "ECG during rapid infusion"],
    formulations: ["100 mg/mL injection (4 mL vial = 400 mg)"],
    renalFlag: "none",
    renalAdjustment: [
      { gfr: "Any", adjustment: "No dose adjustment; monitor free fraction (protein binding decreased in renal failure)" },
    ],
    reference: "Harriet Lane 24e Ch.31, p.1263 (Valproic acid/valproate sodium monograph)",
  },

  // ════════════════════════════════════════════════════════════
  //  STEROIDS
  // ════════════════════════════════════════════════════════════
  {
    id: "hydrocortisone",
    name: "Hydrocortisone",
    category: "steroid",
    indications: ["Adrenal crisis", "Refractory vasodilatory shock (relative AI)", "Severe croup (alternative)", "Congenital adrenal hyperplasia (stress dosing)"],
    doses: [
      { min: 2, max: 4, unit: "mg/kg", perKg: true, route: "IV bolus", maxDose: "100 mg", maxSingleDose_num: 100, frequency: "Single IV bolus immediately (then maintenance divided every 6 hr — next row)", label: "Adrenal crisis / stress dose — infant/child 1 mo and over, per dose, not the daily total", minAgeMonths: 1, notes: "WHO 2024: Give immediately in suspected adrenal crisis before investigations" },
      { min: 2, max: 4, unit: "mg/kg/day", perKg: true, route: "IV/IM", frequency: "Divided every 6 hr", label: "DAILY TOTAL — infant/child 1 mo and over, maintenance in adrenal crisis divided Q6 hr (WHO PF 2024 named source; no structured cap; HL p.1029 bands in notes; NOT a single dose)", minAgeMonths: 1, notes: "WHO PF 2024 named-source maintenance in adrenal crisis 2-4 mg/kg/day (= 50-100 mg/m2/day) IV/IM divided every 6 hr — daily total, not a single dose. HL hydrocortisone monograph (p.1029) adrenal-insufficiency dosing is BSA/Chapter-10 based and states no mg cap for this WHO figure; no structured cap is set." },
      { min: 1, max: 2, unit: "mg/kg/day", perKg: true, route: "IV infusion", maxDose: "200 mg/day", maxDailyDose_num: 200, frequency: "Every 6–8 hr", label: "Refractory septic shock adjunct — infant/child 1 mo and over, daily total, NOT a single dose (WHO PF 2024 named source; HL monograph has no septic-shock dose)", minAgeMonths: 1, notes: "WHO PF 2024 named-source refractory septic-shock adjunct: 1-2 mg/kg/day divided every 6-8 hr, max 200 mg/day structured (50 mg q6h). Harriet Lane hydrocortisone monograph (p.1029) states no septic-shock dose." },
    ],
    warnings: ["Hyperglycemia, hypertension, immunosuppression with prolonged use"],
    formulations: ["100 mg/2 mL", "200 mg/2 mL vials"],
    monitoring: ["Blood glucose every 2–4 hr", "BP, electrolytes"],
    reference: "WHO PF 2024 | Harriet Lane 24e Ch.31, p.1029",
  },
  {
    id: "dexamethasone",
    name: "Dexamethasone",
    category: "steroid",
    indications: ["Croup (laryngotracheobronchitis)", "Post-extubation stridor / airway edema", "Bacterial meningitis (Hib adjunct, Nelson)", "Cerebral edema (loading + maintenance)", "Asthma exacerbation", "Anti-inflammatory", "Chemotherapy anti-emetic (BSA row)"],
    doses: [
                {
                    "value": 0.6,
                    "unit": "mg/kg",
                    "perKg": true,
                    "route": "PO / IV / IM",
                    "maxDose": "16 mg/dose",
                    "maxSingleDose_num": 16,
                    "frequency": "Single dose",
                    "label": "Croup — infant/child 1 mo and over, single dose (HL; usual max 16 mg/dose)",
                    "minAgeMonths": 1,
                    "notes": "HL croup infant/child: 0.6 mg/kg/dose PO/IV/IM x1, usual max 16 mg/dose (p.953). WHO PF 2024: single dose equally effective; PO preferred if tolerated.",
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                },
                {
                    "value": 0.15,
                    "unit": "mg/kg/dose",
                    "perKg": true,
                    "route": "IV",
                    "frequency": "Every 6 hr × 2 days",
                    "maxDose": "10 mg/dose",
                    "maxSingleDose_num": 10,
                    "label": "PER DOSE — H. influenzae type b meningitis, infant/child over 6 weeks (Nelson 22e; HL monograph has no meningitis regimen)",
                    "minAgeMonths": 1.5,
                    "minAgeExclusive": true,
                    "notes": "Nelson 22e Ch.643 (CNS infections): IV dexamethasone 0.15 mg/kg/dose every 6 hours for 2 days in H. influenzae type b meningitis in children over 6 weeks; benefit is for Hib hearing loss, maximal when given 1-2 hr before antibiotics, and paediatric benefit for other bacteria is inconclusive. The Harriet Lane 24e dexamethasone monograph (p.953) states no bacterial-meningitis regimen - this row is NOT an HL dose. The 10 mg/dose ceiling is retained as an adult-dose ceiling; the Nelson passage states no maximum.",
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                },
                {
                    "value": 0.5,
                    "unit": "mg/kg/dose",
                    "perKg": true,
                    "route": "IV/IM/PO",
                    "frequency": "Every 6 hr x 6 doses, starting 6-12 hr before extubation",
                    "maxDose": "10 mg/dose",
                    "maxSingleDose_num": 10,
                    "label": "PER DOSE — airway edema/extubation, infant/child/adolescent 1 mo and over (HL)",
                    "notes": "HL airway edema/extubation: 0.5 mg/kg/dose (max 10 mg/dose) IV/IM/PO Q6 hr x 6 doses, initiating 6-12 hr prior to extubation (Harriet Lane 24e p.953).",
                    "minAgeMonths": 1,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                },
                {
                    "min": 1,
                    "max": 2,
                    "unit": "mg/kg/day",
                    "perKg": true,
                    "route": "IV/IM",
                    "doseBasis": "per-day",
                    "frequency": "Divided every 4-6 hours",
                    "maxDose": "16 mg/day",
                    "maxDailyDose_num": 16,
                    "label": "DAILY TOTAL — infant/child/adolescent 1 mo and over, cerebral edema maintenance divided Q4-6 hr (HL limited data; NOT a single dose)",
                    "notes": "HL cerebral edema (limited data): loading 1-2 mg/kg/dose IV/IM x 1, then maintenance 1-2 mg/kg/day IV/IM divided Q4-6 hr, max 16 mg/day. Chemotherapy antiemetic dosing is BSA-based (10 mg/m2 initial, then 5 mg/m2 Q6 hr) and is not this row (Harriet Lane 24e p.953).",
                    "minAgeMonths": 1,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                }
            ,
{"value": 0.6, "unit": "mg/kg/dose", "perKg": true, "route": "PO/IV/IM", "frequency": "Every 24 hr x 1 or 2 doses", "doseBasis": "per-dose", "label": "PER DOSE \u2014 infant/child/adolescent 1 mo and over, asthma exacerbation (HL; max 16 mg/dose)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 16, "maxDose": "16 mg/dose", "notes": "HL asthma exacerbation, infant/child/adolescent: 0.6 mg/kg/dose (max 16 mg/dose) PO/IV/IM Q24 hr x 1 or 2 doses; use beyond 2 days increases metabolic adverse-effect risk (p.953). Same figure as croup single dose, different schedule."},
{"min": 0.08, "max": 0.3, "unit": "mg/kg/day", "perKg": true, "route": "PO/IV/IM", "frequency": "Divided every 6-12 hours", "doseBasis": "per-day", "label": "DAILY TOTAL \u2014 child 12 mo and over, anti-inflammatory divided Q6-12 hr (HL; HL states no mg maximum for this child row \u2014 no structured cap; NOT a single dose)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 0.3, "notes": "HL anti-inflammatory, child: 0.08-0.3 mg/kg/24 hr PO/IV/IM divided Q6-12 hr (adult 0.75-9 mg/24 hr) (p.953). HL states no child mg/day maximum; 0.3 mg/kg/day top of range structured as per-kg daily cap. Daily total, not a single dose."},
{"value": 10, "unit": "mg/m2/dose", "perKg": false, "route": "IV", "frequency": "Initial dose, then 5 mg/m2/dose every 6 hr", "doseBasis": "bsa", "calculable": false, "label": "Antiemetic (chemotherapy-induced) \u2014 infant/child/adolescent 1 mo and over, BSA-based (HL; calculate from body surface area, not weight)", "minAgeMonths": 1, "maxSingleDose_num": 20, "maxDose": "20 mg/dose", "notes": "HL chemotherapy antiemetic: initial 10 mg/m2/dose IV (max 20 mg), subsequent 5 mg/m2/dose IV Q6 hr (p.953). BSA-based \u2014 not calculated from weight in this app; calculate from body surface area."},
{"min": 1, "max": 2, "unit": "mg/kg/dose", "perKg": true, "route": "IV/IM", "frequency": "Single loading dose x 1, then maintenance row", "doseBasis": "per-dose", "label": "PER DOSE — infant/child/adolescent 1 mo and over, cerebral edema LOADING dose (HL limited data; HL states no mg maximum — no structured cap)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL cerebral edema (limited data), infant/child/adolescent: loading 1-2 mg/kg/dose IV/IM x 1, then maintenance 1-2 mg/kg/day IV/IM divided Q4-6 hr (daily ceiling on the maintenance row) (p.953). HL states no loading mg maximum, so no structured cap is set on this row — specialist use."}
],
    warnings: ["Avoid live vaccines", "Hyperglycemia"],
    formulations: ["4 mg/mL injection", "1 mg/mL oral solution", "0.5 mg tablets"],
    renalFlag: "none",
    renalAdjustment: [
      { gfr: "Any", adjustment: "No dose adjustment; monitor glucose and electrolytes" },
    ],
    reference: "Harriet Lane 24e Ch.31, p.953 (croup/airway/asthma/cerebral edema rows) | Nelson 22e Ch.643 (Hib meningitis row - no HL meningitis regimen) | WHO PF 2024 (croup single dose)",
  },
  {
    id: "methylprednisolone",
    name: "Methylprednisolone",
    genericName: "Solu-Medrol",
    category: "steroid",
    indications: ["Asthma exacerbation / status asthmaticus", "Outpatient asthma burst (PO and IM acetate rows)", "Anaphylaxis (adjunct after epinephrine, WHO row)", "Pulse therapy (autoimmune, specialist)", "Anti-inflammatory/immunosuppressive", "Acute spinal cord injury (HL regimen rows)"],
    doses: [
      { min: 1, max: 2, unit: "mg/kg/day", perKg: true, route: "IV", maxDose: "60 mg/day", maxDailyDose_num: 60, doseBasis: "per-day", frequency: "Divided every 12 hr", label: "Status asthmaticus — child 12 mo to 12 yr, daily total (HL 12 yr and under band)", minAgeMonths: 12, maxAgeMonths: 156, maxAgeExclusive: true, notes: "Daily total, not a single dose: HL child 12 yr and under asthma exacerbation 1-2 mg/kg/day IV/IM/PO divided Q12 hr, max 60 mg/day (p.1104). Over 12 yr the HL figure is a fixed 40-60 mg/day — next row, do not run per-kg past 12 yr. Taper as improves." },
      { min: 40, max: 60, unit: "mg/day", perKg: false, route: "IV", maxDose: "60 mg/day", maxDailyDose_num: 60, doseBasis: "per-day", frequency: "Divided every 12-24 hr", label: "Status asthmaticus — over 12 yr, fixed daily total (HL over-12-yr/adult band, not per-kg)", minAgeMonths: 156, notes: "HL child over 12 yr and adult asthma exacerbation: fixed 40-60 mg/day IV/IM/PO divided Q12-24 hr (p.1104) — a light adolescent still receives the 40-60 mg/day band, not 1-2 mg/kg/day." },
      { min: 1, max: 2, unit: "mg/kg", perKg: true, route: "IV", maxDose: "125 mg", maxSingleDose_num: 125, frequency: "Single IV dose (adjunct; repeat per anaphylaxis protocol)", label: "Anaphylaxis adjunct (WHO PF 2024 named source; HL monograph has no anaphylaxis dose) — child 12 mo and over, per dose, not the daily total", minAgeMonths: 12, notes: "WHO PF 2024 named-source anaphylaxis adjunct dose 1-2 mg/kg/dose IV, max 125 mg/dose structured. Harriet Lane 24e methylprednisolone monograph (p.1104) states no anaphylaxis dose (asthma 1-2 mg/kg/day max 60 mg/day at 12 yr and under, fixed 40-60 mg/day over 12 yr). After epinephrine; does not replace epinephrine." },
      { min: 10, max: 30, unit: "mg/kg", perKg: true, route: "IV over 30-60 min", maxDose: "1000 mg/dose", maxSingleDose_num: 1000, label: "Pulse therapy (autoimmune) — child 12 mo and over, specialist protocol (Nelson pulse examples; HL monograph has no pulse figure), per dose, not the daily total", minAgeMonths: 12, maxAgeMonths: 216, maxAgeExclusive: true, frequency: "Daily x 3 days", notes: "Specialist pulse protocol: Harriet Lane 24e methylprednisolone monograph (p.1104) states no pulse figure. Nelson 22e gives IV pulse methylprednisolone 30 mg/kg/day as mainstay therapy in ANCA-associated vasculitis (Ch.210) and 3-day IV pulses in severe IgA vasculitis nephritis (Ch.560); the 10 mg/kg lower end and the 1000 mg/dose ceiling are the retained specialist-protocol range/ceiling in this app, not an HL figure. Monitor BP, glucose, electrolytes." },
    
{"min": 0.5, "max": 1.7, "unit": "mg/kg/day", "perKg": true, "route": "PO/IM/IV (succinate for IM/IV)", "frequency": "Divided every 6-12 hours", "doseBasis": "per-day", "label": "DAILY TOTAL \u2014 child 12 mo and over, anti-inflammatory/immunosuppressive divided Q6-12 hr (HL; HL states no mg maximum for this row \u2014 no structured cap; NOT a single dose)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 1.7, "notes": "HL anti-inflammatory/immunosuppressive: 0.5-1.7 mg/kg/day PO/IM/IV divided Q6-12 hr (succinate salt for IM/IV) (p.1104). HL states no mg/day maximum; 1.7 mg/kg/day top of range structured as per-kg daily cap. Daily total, not a single dose. Asthma rows above differ."},
{"min": 1, "max": 2, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Divided every 12-24 hr x 3-10 days (outpatient burst)", "doseBasis": "per-day", "maxDose": "60 mg/day", "maxDailyDose_num": 60, "label": "DAILY TOTAL — child 12 mo to 12 yr, outpatient asthma burst divided Q12-24 hr (HL; NOT a single dose)", "minAgeMonths": 12, "maxAgeMonths": 156, "maxAgeExclusive": true, "notes": "HL outpatient asthma exacerbation burst, child 12 yr and under: 1-2 mg/kg/day PO divided Q12-24 hr, max 60 mg/day, x 3-10 days; longer durations may be necessary (p.1104). Same daily figure as the inpatient asthma row, burst duration/schedule."},
{"min": 40, "max": 60, "unit": "mg/day", "perKg": false, "route": "Oral", "frequency": "Divided every 12-24 hr x 3-10 days (outpatient burst)", "doseBasis": "per-day", "maxDose": "60 mg/day", "maxDailyDose_num": 60, "label": "DAILY TOTAL — over 12 yr, outpatient asthma burst fixed dose (HL over-12-yr/adult band, not per-kg; NOT a single dose)", "minAgeMonths": 156, "notes": "HL outpatient asthma burst, child over 12 yr and adult: fixed 40-60 mg/day PO divided Q12-24 hr x 3-10 days (p.1104)."},
{"value": 7.5, "unit": "mg/kg/dose", "perKg": true, "route": "IM (acetate suspension — NOT IV, NOT a tablet dose)", "frequency": "Single IM dose x 1 (vomiting/adherence issues)", "doseBasis": "per-dose", "maxDose": "240 mg/dose", "maxSingleDose_num": 240, "label": "PER DOSE — child 12 mo to 4 yr, IM acetate asthma burst single dose (HL; max 240 mg)", "minAgeMonths": 12, "maxAgeMonths": 60, "maxAgeExclusive": true, "notes": "HL IM methylprednisolone acetate for outpatient asthma burst when vomiting/adherence is an issue: child 4 yr and under 7.5 mg/kg IM x 1, max 240 mg (p.1104). Acetate form must NOT be given IV. Gate starts at 12 mo in this app (youngest HL methylprednisolone band)."},
{"value": 240, "unit": "mg/dose", "perKg": false, "route": "IM (acetate suspension — NOT IV, NOT a tablet dose)", "frequency": "Single IM dose x 1 (vomiting/adherence issues)", "doseBasis": "fixed", "maxDose": "240 mg/dose", "maxSingleDose_num": 240, "maxDailyDose_num": 240, "label": "PER DOSE — age 5 yr and over, IM acetate asthma burst fixed single dose (HL older-child/adult band)", "minAgeMonths": 60, "notes": "HL IM methylprednisolone acetate asthma burst: child over 4 yr, adolescent and adult 240 mg IM x 1 (p.1104), for vomiting/adherence issues. Acetate must NOT be given IV."},
{"value": 30, "unit": "mg/kg/dose", "perKg": true, "route": "IV over 15 min (succinate)", "frequency": "Single loading dose over 15 min, infusion starts 45 min later", "doseBasis": "per-dose", "label": "PER DOSE — child 12 mo and over, acute spinal cord injury loading dose (HL; HL states no mg maximum — no structured cap)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL acute spinal cord injury: 30 mg/kg IV over 15 min, followed in 45 min by 5.4 mg/kg/hr infusion x 23 hr (p.1104). HL states no age band or mg maximum for this regimen; gated from 12 mo in this app, specialist protocol only."},
{"value": 5.4, "unit": "mg/kg/hr", "perKg": true, "route": "IV continuous infusion (succinate)", "frequency": "Continuous infusion x 23 hr, starting 45 min after loading dose", "doseBasis": "per-hour", "label": "INFUSION — child 12 mo and over, acute spinal cord injury maintenance infusion (HL; HL states no mg maximum — no structured cap)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL acute spinal cord injury infusion: 5.4 mg/kg/hr IV x 23 hr after the 30 mg/kg loading dose (p.1104). Specialist protocol; HL states no mg maximum."}
],
    formulations: ["40 mg", "125 mg", "500 mg", "1 g vials"],
    monitoring: ["Blood glucose every 4–6 hr", "Blood pressure", "Serum electrolytes"],
    renalFlag: "none",
    renalAdjustment: [
      { gfr: "Any", adjustment: "No dose adjustment; monitor glucose and electrolytes" },
    ],
    reference: "WHO PF 2024 (anaphylaxis row) | Harriet Lane 24e Ch.31, p.1104 | Nelson 22e Ch.210/Ch.560 (pulse examples)",
  },
  {
    id: "prednisolone",
    name: "Prednisolone",
    category: "steroid",
    indications: ["Asthma exacerbation", "Croup (mild alternative)", "Nephrotic syndrome", "Inflammatory conditions"],
    doses: [
      { min: 1, max: 2, unit: "mg/kg/day", perKg: true, route: "PO", maxDose: "60 mg/day", maxDailyDose_num: 60, frequency: "Once or twice daily", label: "Asthma exacerbation — child 12 mo to 12 yr, daily total, NOT a single dose (HL prednisone-equivalent/WHO; max 60 mg/day)", notes: "HL prednisone (prednisolone equivalent dosing, p.1179-1181): child 12 yr and under asthma exacerbation 1-2 mg/kg/day PO divided Q12-24 hr, max 60 mg/day (NHLBI); GINA age maxima are lower in younger children (20 mg/day at 2 yr and under, 30 mg/day 3-5 yr, 40 mg/day 6-11 yr) — apply the lower age maximum where GINA is followed. Anti-inflammatory dosing differs (0.5-2 mg/kg/day).", minAgeMonths: 12, maxAgeMonths: 156, maxAgeExclusive: true },
      { value: 2, unit: "mg/kg/day", perKg: true, route: "PO", maxDose: "60 mg/day", maxDailyDose_num: 60, frequency: "Once daily for 4 weeks", label: "Nephrotic syndrome induction — child 12 mo and over, daily total, NOT a single dose", minAgeMonths: 12, notes: "WHO 2024: 2 mg/kg/day × 4 weeks, then 1.5 mg/kg alt day × 4 weeks" },
    ],
    formulations: ["5 mg/5 mL solution", "5 mg tablets", "25 mg tablets"],
    reference: "WHO PF 2024 | Harriet Lane 24e Ch.31, p.1179",
  },

  // ════════════════════════════════════════════════════════════
  //  RESPIRATORY
  // ════════════════════════════════════════════════════════════
  {
    id: "salbutamol",
    name: "Salbutamol",
    genericName: "Albuterol",
    category: "respiratory",
    indications: ["Acute asthma / bronchospasm", "Bronchiolitis (trial)", "Hyperkalemia"],
    doses: [
      { min: 0.15, max: 0.3, unit: "mg/kg", perKg: true, route: "Nebulized", maxDose: "10 mg", frequency: "Every 20 min × 3, then reassess", label: "Acute asthma — infant/child 1 mo and over, nebulised (WHO PF 2024)", minAgeMonths: 1, notes: "Mild: 2.5 mg (< 20 kg) or 5 mg (> 20 kg); Severe: 0.3 mg/kg q20min continuous" },
      { min: 0.3, max: 0.5, unit: "mg/kg/hr", perKg: true, route: "Nebulized (continuous)", maxDose: "15 mg/hr", maxSingleDose_num: 15, frequency: "Continuous nebulization", label: "Severe/critical asthma — infant/child 1 mo and over, continuous nebulization (WHO PF 2024)", minAgeMonths: 1 },
      { min: 4, max: 10, unit: "puffs", perKg: false, route: "MDI + spacer", frequency: "Single administration via spacer, then reassess", label: "Inhaler (MDI + spacer) — from 1 mo, technique-dependent (WHO PF 2024; not a neonatal dose)", notes: "WHO PF 2024: 4 puffs mild, 8-10 puffs moderate/severe via MDI + spacer, as effective as nebulizer. Neonates: use nebulized row / neonatal protocol, not MDI puffs." , minAgeMonths: 1, maxAgeMonths: 216 },
      { value: 5, unit: "mcg/kg", perKg: true, route: "IV over 5-10 min", frequency: "Single slow IV dose", label: "IV bolus severe asthma — child 12 mo to under 2 yr, ICU only (BNFc)", minAgeMonths: 12, maxAgeMonths: 24, maxAgeExclusive: true, notes: "BNF for Children: 12-23 months 5 micrograms/kg for 1 dose over 5-10 minutes. ECG/BP monitoring; no BNFc IV bolus band under 12 months." },
      { value: 15, unit: "mcg/kg", perKg: true, route: "IV over 5-10 min", maxDose: "250 mcg", maxSingleDose_num: 250, frequency: "Single slow IV dose", label: "IV bolus severe asthma — child/adolescent 2-17 yr, ICU only (BNFc)", minAgeMonths: 24, maxAgeMonths: 216, maxAgeExclusive: true, notes: "BNF for Children: 2-17 years 15 micrograms/kg for 1 dose, maximum 250 micrograms, over 5-10 minutes. ECG/BP and potassium monitoring." },
      { min: 1, max: 2, unit: "mcg/kg/min", perKg: true, route: "IV infusion (ICU only)", frequency: "Continuous IV infusion (titrate to response)", label: "IV infusion — infant/child 1 mo and over, life-threatening asthma (BTS/BNFc)", minAgeMonths: 1, notes: "Start 1 mcg/kg/min and titrate to response under ECG/BP and potassium monitoring (BTS/BNF for Children)." },
    ],
    warnings: ["WHO 2024: MDI + spacer equally effective as nebulizer for mild–moderate asthma", "Hypokalemia, tachycardia, tremor", "Lactic acidosis with high-dose IV salbutamol"],
    formulations: ["2.5 mg/2.5 mL unit dose nebules", "5 mg/2.5 mL nebule", "100 mcg/actuation MDI", "0.5 mg/mL IV"],
    monitoring: ["HR, SpO₂, PEFR, wheeze, potassium (IV use)"],
    reference: "WHO PF 2024",
  },
  {
    id: "ipratropium",
    name: "Ipratropium Bromide",
    genericName: "Atrovent",
    category: "respiratory",
    indications: ["Acute severe/life-threatening asthma (add-on to salbutamol)", "COPD exacerbation / bronchospasm (nonacute inhaler/nebulized rows)", "Allergic and nonallergic rhinitis (nasal spray rows)", "Rhinitis with common cold (nasal spray rows)", "Seasonal-allergy rhinitis (nasal spray rows)"],
    doses: [
      { min: 250, max: 500, unit: "mcg/dose", perKg: false, route: "Nebulized", frequency: "Every 20 min × 3, then every 2–4 hr as needed", label: "Nebulized acute asthma — 1 mo to under 12 yr (HL under-12 figure; not a neonatal dose)", maxSingleDose_num: 500, maxDose: "500 mcg/dose", notes: "Add to salbutamol in moderate/severe asthma (Harriet Lane 24e: under 12 yr 250-500 mcg/dose). Infant nonacute range is 125-250 mcg/dose q8h; confirm before use in young infants." , minAgeMonths: 1, maxAgeMonths: 144, maxAgeExclusive: true },
      { value: 500, unit: "mcg/dose", perKg: false, route: "Nebulized", frequency: "Every 20 min × 3, then every 2–4 hr as needed", label: "Nebulized acute asthma — age 12 yr and over (HL)", maxSingleDose_num: 500, maxDose: "500 mcg/dose", notes: "HL acute ED/ICU moderate/severe asthma, 12 yr and over: 500 mcg/dose nebulised Q20 min x 3, then Q2-4 hr PRN (p.1046)." , minAgeMonths: 144 },
    
{"min": 125, "max": 250, "unit": "mcg/dose", "perKg": false, "route": "Nebulized", "frequency": "Every 8 hours (nonacute)", "doseBasis": "fixed", "label": "PER DOSE \u2014 infant 1 mo to under 12 mo, nonacute nebulised (HL infant figure)", "minAgeMonths": 1, "maxAgeMonths": 12, "maxAgeExclusive": true, "maxSingleDose_num": 250, "maxDose": "250 mcg/dose", "notes": "HL nonacute nebulised treatments, infant: 125-250 mcg/dose Q8 hr (p.1046). Acute asthma dosing differs \u2014 rows above."},
{"min": 250, "max": 500, "unit": "mcg/dose", "perKg": false, "route": "Nebulized", "frequency": "Every 6-8 hours (nonacute)", "doseBasis": "fixed", "label": "PER DOSE \u2014 child 12 mo to 12 yr, nonacute nebulised (HL child 12 yr and under figure)", "minAgeMonths": 12, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxSingleDose_num": 500, "maxDose": "500 mcg/dose", "notes": "HL nonacute nebulised treatments, child 12 yr and under: 250-500 mcg/dose Q6-8 hr (p.1046); encoded from 12 mo, infants use the 125-250 mcg Q8 hr row above."},
{"min": 250, "max": 500, "unit": "mcg/dose", "perKg": false, "route": "Nebulized", "frequency": "Every 6 hours (nonacute)", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 13 yr and over, nonacute nebulised (HL over-12-yr figure)", "minAgeMonths": 156, "maxSingleDose_num": 500, "maxDose": "500 mcg/dose", "notes": "HL nonacute nebulised treatments, over 12 yr and adult: 250-500 mcg/dose Q6 hr (p.1046)."},
{"min": 1, "max": 2, "unit": "puffs/dose", "perKg": false, "route": "Inhaled (inhaler)", "frequency": "Every 6 hours (nonacute; max 12 puffs/day)", "doseBasis": "fixed", "label": "PER DOSE \u2014 child 12 mo to under 12 yr, nonacute inhaler (HL under-12 figure; conservative 12 mo gate; max 12 puffs/day)", "minAgeMonths": 12, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxSingleDose_num": 2, "maxDailyDose_num": 12, "notes": "HL nonacute inhaler, under 12 yr: 1-2 puffs Q6 hr, max 12 puffs/24 hr (p.1046). Acute inhaler use is 4-8 puffs Q20 min PRN up to 3 hr \u2014 a different regimen, not this row."},
{"min": 2, "max": 3, "unit": "puffs/dose", "perKg": false, "route": "Inhaled (inhaler)", "frequency": "Every 6 hours (nonacute; max 12 puffs/day)", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 12 yr and over, nonacute inhaler (HL; max 12 puffs/day)", "minAgeMonths": 144, "maxSingleDose_num": 3, "maxDailyDose_num": 12, "notes": "HL nonacute inhaler, 12 yr and over: 2-3 puffs Q6 hr, max 12 puffs/24 hr (p.1046). Acute inhaler use is 8 puffs Q20 min PRN up to 3 hr \u2014 not this row."},
{"value": 42, "unit": "mcg/nostril/dose", "perKg": false, "route": "Nasal spray 0.03% (2 sprays of 21 mcg per nostril)", "frequency": "Two to three times daily (BID-TID)", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 6 yr and over, nasal spray 0.03% allergic/nonallergic rhinitis, per nostril (HL)", "minAgeMonths": 72, "maxSingleDose_num": 42, "notes": "HL nasal spray 0.03% (21 mcg/spray), allergic/nonallergic rhinitis 6 yr and over/adult: 2 sprays (42 mcg) per nostril BID-TID (p.1046). Figure is per nostril."},
{"value": 84, "unit": "mcg/nostril/dose", "perKg": false, "route": "Nasal spray 0.06% (2 sprays of 42 mcg per nostril)", "frequency": "Three times daily (TID; up to 4 days)", "doseBasis": "fixed", "label": "PER DOSE — age 2 yr to under 12 yr, nasal spray 0.06% common-cold rhinitis, per nostril TID (HL; 2 to under 5 yr limited data; 12 yr and over TID-QID is the last row)", "maxAgeMonths": 144, "maxAgeExclusive": true, "minAgeMonths": 24, "maxSingleDose_num": 84, "notes": "HL nasal spray 0.06% (42 mcg/spray), rhinitis with common cold: 2 to under 5 yr (limited data) and 5-11 yr 2 sprays (84 mcg) per nostril TID; 12 yr-adult TID-QID; use up to 4 days total (p.1046). Figure is per nostril."},
{"value": 42, "unit": "mcg/nostril/dose", "perKg": false, "route": "Nasal spray 0.06% (1 spray of 42 mcg per nostril)", "frequency": "Three times daily x 14 days", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 2 yr to under 5 yr, nasal spray 0.06% seasonal-allergy rhinitis, per nostril (HL limited data)", "minAgeMonths": 24, "maxAgeMonths": 60, "maxAgeExclusive": true, "maxSingleDose_num": 42, "notes": "HL nasal spray 0.06%, seasonal-allergy rhinitis 2 to under 5 yr (limited data): 1 spray (42 mcg) per nostril TID x 14 days (p.1046). Figure is per nostril."},
{"value": 84, "unit": "mcg/nostril/dose", "perKg": false, "route": "Nasal spray 0.06% (2 sprays of 42 mcg per nostril)", "frequency": "Four times daily (up to 3 weeks)", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 5 yr and over, nasal spray 0.06% seasonal-allergy rhinitis, per nostril (HL)", "minAgeMonths": 60, "maxSingleDose_num": 84, "notes": "HL nasal spray 0.06%, seasonal-allergy rhinitis 5 yr and over/adult: 2 sprays (84 mcg) per nostril QID, up to 3 weeks total (p.1046). Figure is per nostril."}
,
{"value": 84, "unit": "mcg/nostril/dose", "perKg": false, "route": "Nasal spray 0.06% (2 sprays of 42 mcg per nostril)", "frequency": "Three to four times daily (TID-QID; up to 4 days)", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 12 yr and over, nasal spray 0.06% common-cold rhinitis, per nostril TID-QID (HL)", "minAgeMonths": 144, "maxSingleDose_num": 84, "maxDose": "84 mcg/dose", "notes": "HL nasal spray 0.06% (42 mcg/spray), rhinitis with common cold, 12 yr and over/adult: 2 sprays (84 mcg) per nostril TID-QID, use up to 4 days total (p.1046). Under 12 yr is TID only \u2014 row above. Figure is per nostril."}
],
    warnings: ["Acute rows are not maintenance — nonacute rows below are the HL maintenance figures", "Avoid contact with eyes (pupil dilation, angle-closure glaucoma risk)"],
    formulations: ["250 mcg/mL (1 mL nebules)", "500 mcg/2 mL (2 mL nebules)"],
    reference: "Harriet Lane 24e Ch.31, p.1045 (Ipratropium bromide ± albuterol monograph)",
  },
  {
    id: "aminophylline",
    name: "Aminophylline",
    category: "respiratory",
    indications: ["Severe life-threatening asthma refractory to inhaled bronchodilators", "Apnea of prematurity"],
    doses: [
{"route": "IV over 20-30 min (loading)", "frequency": "Single loading dose", "unit": "mg/kg", "perKg": true, "min": 5, "max": 6, "doseBasis": "per-dose", "label": "Loading dose — all ages from birth (apnoea of prematurity 5-6 mg/kg; asthma 6 mg/kg), if not already on theophylline (HL)", "maxDose": "500 mg", "maxSingleDose_num": 500, "notes": "HL neonatal apnoea loading 5-6 mg/kg IV; asthma loading 6 mg/kg IV over 20 min (Harriet Lane 24e p.855). Omit/reduce if already on theophylline - check level first. Aminophylline is 79% theophylline."},
{"route": "IV infusion (maintenance)", "frequency": "Continuous IV infusion", "unit": "mg/kg/hr", "perKg": true, "value": 0.5, "doseBasis": "per-dose", "label": "Maintenance infusion (asthma) — age 6 wk to under 6 mo (HL age band)", "minAgeMonths": 1.5, "maxAgeMonths": 6, "maxAgeExclusive": true, "notes": "HL 6 wk-6 mo maintenance 0.5 mg/kg/hr (Harriet Lane 24e p.855). Target theophylline 10-20 mg/L for asthma; monitor levels."},
{"route": "IV infusion (maintenance)", "frequency": "Continuous IV infusion", "unit": "mg/kg/hr", "perKg": true, "min": 0.6, "max": 0.7, "doseBasis": "per-dose", "label": "Maintenance infusion (asthma) — age 6 mo to under 1 yr (HL age band)", "minAgeMonths": 6, "maxAgeMonths": 12, "maxAgeExclusive": true, "notes": "HL 6 mo-1 yr maintenance 0.6-0.7 mg/kg/hr (Harriet Lane 24e p.855). Target theophylline 10-20 mg/L; monitor levels."},
{"route": "IV infusion (maintenance)", "frequency": "Continuous IV infusion", "unit": "mg/kg/hr", "perKg": true, "min": 1, "max": 1.2, "doseBasis": "per-dose", "label": "Maintenance infusion (asthma) — age 1 yr to under 9 yr (HL 1-9 yr band; 9 yr uses the next band)", "minAgeMonths": 12, "maxAgeMonths": 108, "maxAgeExclusive": true, "notes": "HL 1-9 yr maintenance 1-1.2 mg/kg/hr, partitioned at the 9th birthday against the HL 9-12 yr band so no age has two answers (Harriet Lane 24e p.855). Target theophylline 10-20 mg/L; monitor levels."},
{"route": "IV infusion (maintenance)", "frequency": "Continuous IV infusion", "unit": "mg/kg/hr", "perKg": true, "value": 0.9, "doseBasis": "per-dose", "label": "Maintenance infusion (asthma) — age 9 yr to under 13 yr (HL 9-12 yr band)", "minAgeMonths": 108, "maxAgeMonths": 156, "maxAgeExclusive": true, "notes": "HL 9-12 yr (and young adult smoker) maintenance 0.9 mg/kg/hr (Harriet Lane 24e p.855). Target theophylline 10-20 mg/L; monitor levels."},
{"route": "IV infusion (maintenance)", "frequency": "Continuous IV infusion", "unit": "mg/kg/hr", "perKg": true, "value": 0.7, "doseBasis": "per-dose", "label": "Maintenance infusion (asthma) — age 13 yr and over, nonsmoker (HL over 12 yr band)", "minAgeMonths": 156, "notes": "HL over 12 yr healthy nonsmoker maintenance 0.7 mg/kg/hr (Harriet Lane 24e p.855). Target theophylline 10-20 mg/L; monitor levels."},
{"route": "IV", "frequency": "Every 6-8 hours", "unit": "mg/kg/dose", "perKg": true, "min": 1, "max": 2, "doseBasis": "per-dose", "label": "Neonate/preterm — apnoea of prematurity (maintenance), 1 mo and under", "maxAgeMonths": 1, "notes": "HL neonatal apnoea maintenance 1-2 mg/kg/dose Q6-8 hr IV after 5-6 mg/kg loading (Harriet Lane 24e p.855). Target theophylline 6-13 mg/L for apnoea; monitor levels."},
{"route": "IV infusion (maintenance)", "frequency": "Continuous IV infusion", "unit": "mg/kg/hr", "perKg": true, "value": 0.2, "doseBasis": "per-dose", "label": "Maintenance infusion (asthma) — neonate/infant under 6 wk (HL neonatal band)", "maxAgeMonths": 1.5, "maxAgeExclusive": true, "notes": "HL neonate asthma maintenance 0.2 mg/kg/hr (Harriet Lane 24e p.855). This is the asthma infusion rate, not apnoea-of-prematurity maintenance (1-2 mg/kg/dose Q6-8 hr, row above). Monitor levels."}
],
    warnings: ["Narrow therapeutic index — toxicity: tachycardia, arrhythmia, seizures, vomiting", "Drug interactions: macrolides, ciprofloxacin, antiepileptics all affect levels", "Monitor serum levels before each IV dose adjustment"],
    formulations: ["25 mg/mL (10 mL amp = 250 mg)"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "Any", adjustment: "Mainly hepatic metabolism; reduce dose in hepatic impairment; levels guide dosing" },
    ],
    monitoring: ["Theophylline levels (target 10–20 mcg/mL for asthma; 5–10 mcg/mL for apnea)", "ECG, HR, RR"],
    reference: "Harriet Lane 24e Ch.31, p.855 (Aminophylline monograph)",
  },
  {
    id: "magnesium-asthma",
    name: "Magnesium Sulfate (Asthma)",
    highAlert: true,
    category: "respiratory",
    indications: ["Severe acute asthma refractory to inhaled bronchodilators and steroids"],
    doses: [
      { min: 25, max: 75, unit: "mg/kg", perKg: true, route: "IV over 20 min", maxDose: "2000 mg/dose", maxSingleDose_num: 2000, frequency: "Single IV dose over 20 min", label: "Severe asthma — child 12 mo and over, single IV dose (HL child 25-75 mg/kg, max 2 g)", minAgeMonths: 12, notes: "HL adjunctive therapy for moderate-severe reactive airway exacerbation: child 25-75 mg/kg/dose IV over 20 min, max 2 g (Harriet Lane 24e p.1090). Recommended in severe asthma not responding to first-line therapy." },
      { value: 150, unit: "mg per nebulization", perKg: false, route: "Nebulized isotonic MgSO4", label: "Nebulized magnesium — asthma protocol dose, confirm age/protocol (see notes)", notes: "Use isotonic solution; add to salbutamol nebulizer; limited evidence This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing." , calculable: false, doseBasis: "non-calculable" },
    ],
    warnings: ["Monitor for hypotension (give over 20 min)", "Respiratory depression at toxic levels > 4 mmol/L", "Calcium gluconate antidote"],
    formulations: ["50% (500 mg/mL) — dilute to 10% or 20% for infusion"],
    monitoring: ["BP, RR, reflexes, SpO₂", "Serum Mg: target 1.5–2.5 mmol/L for bronchodilation"],
    reference: "Local protocol / product label (no Harriet Lane 24e Ch.31, p.1090 monograph dose)",
  },
  {
    id: "surfactant",
    name: "Surfactant (Beractant)",
    genericName: "Survanta / Poractant (Curosurf)",
    category: "respiratory",
    indications: ["Neonatal RDS (prophylaxis/rescue)", "NICU ventilated preterm"],
    doses: [
      { value: 100, unit: "mg/kg (Beractant)", perKg: true, route: "Intratracheal (instilled)", frequency: "May repeat every 6 hr up to 4 doses", label: "Beractant (Survanta) — neonate, 4 mL/kg", maxAgeMonths: 1, maxAgeExclusive: true, notes: "Divide dose into 4 aliquots; position neonate in different positions" },
      { value: 200, unit: "mg/kg (Poractant)", perKg: true, route: "Intratracheal (bolus)", frequency: "Single initial dose; may repeat 100 mg/kg (1.25 mL/kg) every 12 hr x 2 as needed", label: "Poractant (Curosurf) rescue initial — neonate, 2.5 mL/kg (HL)", maxAgeMonths: 1, maxAgeExclusive: true, notes: "HL poractant alfa 80 mg/mL: rescue 2.5 mL/kg (=200 mg/kg, birth weight) x 1; may give 1.25 mL/kg (=100 mg/kg) Q12 hr x 2 as needed, maximum total 5 mL/kg (Harriet Lane 24e, Surfactant pulmonary/poractant alfa). 100 mg/kg is the repeat dose, not the initial rescue dose." },
    ],
    warnings: ["SpO₂ may transiently drop during instillation — monitor closely", "Endotracheal tube must be confirmed in correct position", "Prophylaxis: < 27 wk within 30 min of birth"],
    formulations: ["Beractant 25 mg/mL (4 mL/kg)", "Poractant 80 mg/mL (1.25 mL/kg)"],
    monitoring: ["SpO₂, chest Xray, ABG within 1–2 hr", "Reduce FiO₂ and ventilator settings promptly after dose"],
    reference: "WHO PF 2024 | Harriet Lane 24e Ch.31, p.886 (Beractant monograph) | ERS 2023",
  },
  {
    id: "heliox",
    name: "Heliox (Helium-Oxygen)",
    category: "respiratory",
    indications: ["Severe upper airway obstruction (croup, post-extubation stridor)", "Severe asthma with air trapping"],
    doses: [
      { value: 70, unit: "% He : 30% O₂ mixture", perKg: false, route: "Facemask / Closed circuit", label: "Heliox mixture — specialist respiratory protocol", notes: "Reduces work of breathing by decreasing turbulent flow; requires FiO₂ < 0.4 This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing." , calculable: false, doseBasis: "non-calculable" },
    ],
    warnings: ["Cannot use if FiO₂ requirement > 0.4 (insufficient He concentration)", "Not a definitive treatment — buys time for definitive therapy"],
    reference: "Local protocol / product label (no Harriet Lane 24e monograph dose)",
  },
  {
    id: "budesonide-nebulized",
    name: "Budesonide (Nebulized)",
    category: "respiratory",
    indications: ["Croup (moderate alternative to dexamethasone)", "Acute asthma (add-on inhaled steroid)"],
    doses: [
      { value: 2, unit: "mg", perKg: false, route: "Nebulized", frequency: "Single nebulized dose", label: "Croup — single nebulized dose, age 6 mo to under 6 yr (WHO PF 2024; HL budesonide is asthma dosing)", notes: "WHO PF 2024 croup: single 2 mg nebulized dose; PO/IM dexamethasone preferred, use nebulized if oral route not possible. HL budesonide monograph (p.890-891) gives asthma dosing, not this croup figure." , minAgeMonths: 6, maxAgeMonths: 72, maxAgeExclusive: true },
    ],
    formulations: ["0.5 mg/2 mL", "1 mg/2 mL nebulizer suspension"],
    reference: "WHO PF 2024",
  },

  // ════════════════════════════════════════════════════════════
  //  CARDIOVASCULAR
  // ════════════════════════════════════════════════════════════
  {
    id: "furosemide",
    name: "Furosemide",
    genericName: "Lasix",
    category: "cardiovascular",
    indications: ["Pulmonary edema", "Fluid overload", "Hypertension", "Hypercalcemia"],
    doses: [
 {
  "min": 0.5,
  "max": 2,
  "unit": "mg/kg",
  "perKg": true,
  "route": "IV over 5 min",
  "maxDose": "200 mg/dose", "maxSingleDose_num": 200,
  "frequency": "Every 6–12 hr",
  "label": "IV bolus — infant/child 1 mo and over (HL; neonatal dose/interval differs)", "minAgeMonths": 1, "notes": "Infant/child IM/IV 0.5-2 mg/kg/dose Q6-12 hr, max 6 mg/kg/dose not exceeding 200 mg/dose. Neonate 0.5-1 mg/kg/dose Q12-24 hr (Harriet Lane 24e p.1015) — not this row."
 },
 {
  "value": 2,
  "unit": "mg/kg",
  "perKg": true,
  "route": "PO",
    "frequency": "Every 12–24 hr",
  "maxDose": "6 mg/kg/dose",
  "label": "Oral STARTING dose — infant/child 1 mo and over (HL start 2 mg/kg/dose; HL range 1-6, max 6 mg/kg/dose; HL states no mg maximum — no structured cap; neonatal dose/interval differs)", "minAgeMonths": 1, "notes": "STARTING dose shown. Infant/child PO start 2 mg/kg/dose, may increase by 1-2 mg/kg/dose no sooner than 6-8 hr after the previous dose; dosages ranged 1-6 mg/kg/dose Q12-24 hr, max 6 mg/kg/dose, no mg cap (Harriet Lane 24e p.1015); the HL adult PO line 20-80 mg/dose is an adult usual range, NOT a cap on this infant/child row. Neonate PO 1-3 mg/kg/dose once daily-BID, poor bioavailability (Harriet Lane 24e p.1015) — not this row."
 },
 {
  "min": 0.05,
  "max": 0.4,
  "unit": "mg/kg/hr",
  "perKg": true,
  "route": "IV infusion",
  "frequency": "Continuous IV infusion — titrate to effect",
  "label": "Continuous infusion — infant/child 1 mo and over (HL; no HL neonatal infusion)", "minAgeMonths": 1, "notes": "Infant/child: 0.1 mg/kg IV bolus then 0.05-0.4 mg/kg/hr infusion, titrate to effect (Harriet Lane 24e p.1015). No HL neonatal infusion figure."
 }
],
    warnings: ["Hypokalemia, hyponatremia, metabolic alkalosis", "Ototoxicity with rapid IV push"],
    formulations: ["10 mg/mL injection", "20 mg/5 mL oral solution", "40 mg tablets"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "20–50 mL/min/1.73m²", adjustment: "Increase dose (reduced tubular secretion reduces effect)" },
      { gfr: "< 20 mL/min/1.73m²", adjustment: "High doses often required; IV preferred; combine with spironolactone" },
    ],
    monitoring: ["UO (target 1–3 mL/kg/hr)", "Electrolytes daily", "Weight"],
    reference: "Harriet Lane 24e Ch.31, p.1015 (Furosemide monograph)",
  },
  {
    id: "digoxin",
    name: "Digoxin",
    highAlert: true,
    category: "cardiovascular",
    indications: ["SVT (rate control)", "Atrial fibrillation/flutter (rate control)", "Heart failure with reduced EF"],
    doses: [
 {
  "value": 15,
  "unit": "mcg/kg total loading",
  "perKg": true,
  "route": "IV",
  "label": "TDD IV — premature neonate — TOTAL loading dose, divided (not a single dose)", frequency: "Total loading dose in divided portions over 24 hours (half first, then quarter portions Q6-8 hr x2)",
  "maxAgeMonths": 1, "maxAgeExclusive": true,
  "notes": "Total digitalizing dose (not a single bolus): give in divided portions over 24 hr per cardiology guidance. Oral TDD is higher (about 20 mcg/kg)."
 },
 {
  "value": 20,
  "unit": "mcg/kg total loading",
  "perKg": true,
  "route": "IV",
  "label": "TDD IV — full-term neonate — TOTAL loading dose, divided (not a single dose)", frequency: "Total loading dose in divided portions over 24 hours (half first, then quarter portions Q6-8 hr x2)",
  "maxAgeMonths": 1, "maxAgeExclusive": true,
  "notes": "Total digitalizing dose: give half first, then quarter portions Q6-8 hr x2, ECG 6 hr after a dose (HL p.962). Oral TDD about 30 mcg/kg."
 },
 {
  "min": 30,
  "max": 40,
  "unit": "mcg/kg total loading",
  "perKg": true,
  "route": "IV",
  "label": "TDD IV — 1 month to under 2 years — TOTAL loading dose, divided (not a single dose)", frequency: "Total loading dose in divided portions over 24 hours (half first, then quarter portions Q6-8 hr x2)",
  "minAgeMonths": 1,
  "maxAgeMonths": 24,
  "maxAgeExclusive": true,
  "notes": "Total digitalizing dose: give half first, then quarter portions Q6-8 hr x2, ECG 6 hr after a dose (HL p.962). Oral TDD about 40–50 mcg/kg."
 },
 {
  "min": 20,
  "max": 30,
  "unit": "mcg/kg total loading",
  "perKg": true,
  "route": "IV",
  "label": "TDD IV — 2 to 10 years — TOTAL loading dose, divided (not a single dose)", frequency: "Total loading dose in divided portions over 24 hours (half first, then quarter portions Q6-8 hr x2)",
  "minAgeMonths": 24,
  "maxAgeMonths": 132, "maxAgeExclusive": true,
  "notes": "Total digitalizing dose: give half first, then quarter portions Q6-8 hr x2, ECG 6 hr after a dose (HL p.962). Oral TDD about 30–40 mcg/kg."
 },
 {
  "min": 8,
  "max": 12,
  "unit": "mcg/kg total loading",
  "perKg": true,
  "route": "IV",
  "label": "TDD IV — 11 yr and over, under 100 kg (HL band above 10 yr; younger band covers age 10 yr and under) — TOTAL loading dose, divided (not a single dose)", frequency: "Total loading dose in divided portions over 24 hours (half first, then quarter portions Q6-8 hr x2)",
  "minAgeMonths": 132,
  "maxDose": "1000 mcg/dose",
  "maxSingleDose_num": 1000,
  "notes": "Total digitalizing dose in divided portions over 24 hr, maximum 1 mg total. Oral TDD about 10–15 mcg/kg.",
  "maxWeightKg": 100,
  "maxWeightExclusive": true,
  "minAgeExclusive": false
 },
 {
  "min": 3,
  "max": 4,
  "unit": "mcg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Divided twice daily",
  "label": "Maintenance IV — premature neonate under 1 mo (daily total; HL states no maximum for this band)",
  "maxAgeMonths": 1, "maxAgeExclusive": true,
  "doseBasis": "per-day",
  "notes": "HL digoxin table (p.962): premature neonate IV/IM maintenance 3-4 mcg/kg/day divided BID (under 10 yr BID). Full-term neonate is 6-8 mcg/kg/day — next row; do not use the full-term range in a premature neonate. IV preferred over IM."
 },
 {
  "min": 6,
  "max": 8,
  "unit": "mcg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Divided twice daily",
  "label": "Maintenance IV — full-term neonate under 1 mo (daily total; HL states no maximum for this band)",
  "maxAgeMonths": 1, "maxAgeExclusive": true,
  "doseBasis": "per-day",
  "notes": "HL digoxin table (p.962): full-term neonate IV/IM maintenance 6-8 mcg/kg/day divided BID (under 10 yr BID). Premature neonate is 3-4 mcg/kg/day — row above. IV preferred over IM."
 },
 {
  "min": 7.5,
  "max": 9,
  "unit": "mcg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Divided twice daily",
  "label": "Maintenance IV — 1 month to under 2 yr (daily total; HL states no maximum for this band)",
  "minAgeMonths": 1,
  "maxAgeMonths": 24,
  "maxAgeExclusive": true,
  "doseBasis": "per-day",
  "notes": "IV maintenance 7.5–9 mcg/kg/day divided twice daily (daily total)."
 },
 {
  "min": 6,
  "max": 8,
  "unit": "mcg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Divided twice daily",
  "label": "Maintenance IV — 2 to 10 yr (daily total; HL states no maximum for this band)",
  "minAgeMonths": 24,
  "maxAgeMonths": 132, "maxAgeExclusive": true,
  "doseBasis": "per-day",
  "notes": "IV maintenance 6–8 mcg/kg/day divided twice daily (daily total).",

 },
 {
  "min": 2,
  "max": 3,
  "unit": "mcg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Once daily",
  "label": "Maintenance IV — 11 yr and over (HL over-10-yr band, daily total, once daily)",
  "minAgeMonths": 132,
  "minAgeExclusive": false,
  "doseBasis": "per-day",
  "maxDailyDose_num": 250,
  "maxDose": "250 mcg/day",
  "notes": "IV maintenance 2-3 mcg/kg/day once daily in the HL over-10-yr band (encoded from 11 yr so it cannot overlap the 2-10 yr row; daily total), capped at 250 mcg/day. Through age 10 yr maintenance is divided twice daily (HL frequency split is under 10 yr BID, 10 yr and over once daily - at exactly 10-11 yr confirm frequency with cardiology). HL states no cap for the 2-10 yr maintenance row."
 },
 {
  "unit": "mcg/kg/day",
  "perKg": true,
  "route": "PO",
  "frequency": "Divided twice daily",
  "label": "Maintenance oral — premature neonate, 1 mo and under (daily total; HL states no maximum for this band)",
  "maxAgeMonths": 1, "maxAgeExclusive": true,
  "doseBasis": "per-day",
  "notes": "Neonatal oral maintenance daily total: premature about 5, full-term 8–10 mcg/kg/day divided twice daily.",
  "value": 5
 },
 {
  "min": 10,
  "max": 12,
  "unit": "mcg/kg/day",
  "perKg": true,
  "route": "PO",
  "frequency": "Divided twice daily",
  "label": "Maintenance oral — 1 month to under 2 yr (daily total; HL states no maximum for this band)",
  "minAgeMonths": 1,
  "maxAgeMonths": 24,
  "maxAgeExclusive": true,
  "doseBasis": "per-day",
  "notes": "Oral maintenance 10–12 mcg/kg/day divided twice daily (daily total)."
 },
 {
  "min": 8,
  "max": 10,
  "unit": "mcg/kg/day",
  "perKg": true,
  "route": "PO",
  "frequency": "Divided twice daily",
  "label": "Maintenance oral — 2 to 10 yr (daily total; HL states no maximum for this band)",
  "minAgeMonths": 24,
  "maxAgeMonths": 132, "maxAgeExclusive": true,
  "doseBasis": "per-day",
  "notes": "Oral maintenance 8–10 mcg/kg/day divided twice daily (daily total).",

 },
 {
  "min": 2.5,
  "max": 5,
  "unit": "mcg/kg/day",
  "perKg": true,
  "route": "PO",
  "frequency": "Once daily",
  "label": "Maintenance oral — 11 yr and over (HL over-10-yr band, daily total, once daily)",
  "minAgeMonths": 132,
  "minAgeExclusive": false,
  "doseBasis": "per-day",
  "maxDailyDose_num": 250,
  "notes": "Oral maintenance 2.5-5 mcg/kg/day once daily in the HL over-10-yr band (encoded from 11 yr so it cannot overlap the 2-10 yr row; daily total), maximum 250 mcg/day. Through age 10 yr maintenance is divided twice daily (HL frequency split is under 10 yr BID, 10 yr and over once daily - at exactly 10-11 yr confirm frequency with cardiology). HL states no cap for the 2-10 yr maintenance row."
 },
 {
  "unit": "mcg/kg/day",
  "perKg": true,
  "route": "PO",
  "frequency": "Divided twice daily",
  "label": "Maintenance oral — full-term neonate, 1 mo and under (daily total; HL states no maximum for this band)",
  "maxAgeMonths": 1, "maxAgeExclusive": true,
  "doseBasis": "per-day",
  "notes": "Neonatal oral maintenance daily total: premature about 5, full-term 8–10 mcg/kg/day divided twice daily.",
  "min": 8,
  "max": 10
 }
],
    warnings: ["Narrow therapeutic index — toxicity: bradycardia, AV block, vomiting, visual changes", "Hypokalemia increases toxicity — keep K+ > 3.5 mEq/L", "Digoxin immune Fab (Digibind) for toxicity"],
    formulations: ["0.25 mg/mL injection", "50 mcg/mL pediatric elixir", "62.5 mcg tablets"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "30–50 mL/min/1.73m²", adjustment: "Reduce maintenance dose by 25–35%; check levels" },
      { gfr: "< 30 mL/min/1.73m²", adjustment: "Reduce maintenance dose by 50%; every 36–48 hr; mandatory level monitoring" },
    ],
    monitoring: ["ECG (PR interval, ST changes)", "Serum potassium (keep K+ > 3.5 mEq/L)", "Digoxin levels 6–8 hr post-dose (target 0.8–2 ng/mL)", "Mg, Ca, renal function"],
    reference: "Harriet Lane 24e Ch.31, p.962 (Digoxin monograph)",
  },
  {
    id: "propranolol",
    name: "Propranolol",
    category: "cardiovascular",
    indications: ["SVT", "Hypertension", "Thyrotoxicosis", "Infantile hemangioma"],
    doses: [
                {
                    "min": 0.01,
                    "max": 0.1,
                    "unit": "mg/kg",
                    "perKg": true,
                    "route": "IV over 10 min",
                    "label": "IV arrhythmia — infant 1 mo to under 12 mo (maximum 1 mg/dose) — per dose, not the daily total",
                    "minAgeMonths": 1,
                    "maxAgeMonths": 12,
                    "maxAgeExclusive": true,
                    "maxDose": "1 mg/dose",
                    "maxSingleDose_num": 1,
                    "ageSpecificMaxDose": [
                        {
                            "maxAgeMonths": 12,
                            "maxDose": 1,
                            "label": "infant"
                        },
                        {
                            "minAgeMonths": 12,
                            "maxDose": 3,
                            "label": "child/adolescent"
                        }
                    ],
                    "notes": "IV 0.01–0.1 mg/kg/dose; maximum 1 mg/dose in infants. Have atropine and calcium available.",
                    "frequency": "Single slow IV dose over 10 min"
                },
                {
                    "min": 0.01,
                    "max": 0.1,
                    "unit": "mg/kg",
                    "perKg": true,
                    "route": "IV over 10 min",
                    "label": "IV arrhythmia — child/adolescent (maximum 3 mg/dose) — per dose, not the daily total (age: at least 12 mo)",
                    "minAgeMonths": 12,
                    "maxDose": "3 mg/dose",
                    "maxSingleDose_num": 3,
                    "ageSpecificMaxDose": [
                        {
                            "maxAgeMonths": 12,
                            "maxAgeExclusive": true,
                            "maxDose": 1,
                            "label": "infant"
                        },
                        {
                            "minAgeMonths": 12,
                            "maxDose": 3,
                            "label": "child/adolescent"
                        }
                    ],
                    "notes": "IV 0.01–0.1 mg/kg/dose; maximum 3 mg/dose in children/adolescents.",
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": false,
                    "frequency": "Single slow IV dose over 10 min"
                },
                {
                    "min": 0.5,
                    "max": 1,
                    "unit": "mg/kg/day",
                    "perKg": true,
                    "route": "PO",
                    "frequency": "Divided every 6-8 hr",
                    "label": "Oral arrhythmia — infant/child 1 mo and over, starting dose, daily total (HL)",
                    "minAgeMonths": 1,
                    "maxDose": "60 mg/day",
                    "maxDailyDose_num": 60,
                    "maxDailyDosePerKg_num": 16,
                    "notes": "HL arrhythmia PO: start 0.5-1 mg/kg/day divided every 6-8 hours (daily total), increase every 3-5 days; max 60 mg/day or 16 mg/kg/day. Hypertension is a different HL indication with max 8 mg/kg/day - not this row (Harriet Lane 24e p.1185).",
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                },
                {
                    "min": 2,
                    "max": 4,
                    "unit": "mg/kg/day",
                    "perKg": true,
                    "route": "PO",
                    "frequency": "Divided every 6-8 hr",
                    "label": "Oral arrhythmia — infant/child 1 mo and over, usual dose, daily total (HL)",
                    "minAgeMonths": 1,
                    "maxDose": "60 mg/day",
                    "maxDailyDose_num": 60,
                    "maxDailyDosePerKg_num": 16,
                    "notes": "HL arrhythmia usual range 2-4 mg/kg/day PO divided every 6-8 hours; maximum 60 mg/day or 16 mg/kg/day (daily total, not a single dose). Hypertension max is 8 mg/kg/day - a different indication, not this row (Harriet Lane 24e p.1185).",
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                },
                {
                    "value": 0.6,
                    "unit": "mg/kg",
                    "perKg": true,
                    "route": "PO",
                    "frequency": "Twice daily × 7 days, then titrate",
                    "maxDailyDosePerKg_num": 1.2, "maxDose": "1.2 mg/kg/day", "label": "Infantile haemangioma — initiation, infant 5 wk to 5 mo and at least 2 kg (Hemangeol/HL) — per dose, not the daily total",
                    "minAgeMonths": 1.25,
                    "maxAgeMonths": 5,
                    "minWeightKg": 2,
                    "notes": "Haemangioma initiation at 5 weeks–5 months and at least 2 kg: 0.6 mg/kg/dose twice daily for 7 days, then 1.1 mg/kg/dose twice daily, then maintenance 1.7 mg/kg/dose twice daily, with feeding and glucose precautions. Specialist initiation."
                },
                {
                    "value": 1.7,
                    "unit": "mg/kg",
                    "perKg": true,
                    "route": "PO",
                    "frequency": "Twice daily",
                    "maxDailyDosePerKg_num": 3.4, "maxDose": "3.4 mg/kg/day", "label": "PER DOSE — infantile haemangioma maintenance (Hemangeol/HL), infant from 5 wk to under 12 mo, twice daily",
                    "minAgeMonths": 1.25,
                    "maxAgeMonths": 12,
                    "maxAgeExclusive": true,
                    "minWeightKg": 2,
                    "notes": "Maintenance 1.7 mg/kg/dose twice daily for 6 months after stepwise titration (0.6, then 1.1, then 1.7 mg/kg/dose twice daily), in infants started at 5 weeks–5 months and at least 2 kg. Gated to under 12 months in this app — this row must never calculate for an older child. Give with feeds; watch for hypoglycaemia/bradycardia."
                }
            ],
    warnings: ["Avoid in asthma (bronchospasm)", "Hypoglycemia in neonates/infants", "Do NOT stop abruptly — rebound hypertension/tachycardia"],
    formulations: ["1 mg/mL injection", "10 mg/5 mL oral solution", "10 mg tablets"],
    renalFlag: "none",
    hepaticAdjustment: "Primarily hepatic metabolism — reduce dose in severe hepatic impairment. No renal dose adjustment.",
    reference: "Harriet Lane 24e Ch.31, p.1185 | FDA Hemangeol label",
  },
  {
    id: "captopril",
    name: "Captopril",
    category: "cardiovascular",
    indications: ["Hypertension", "Heart failure (ACE inhibitor)", "Chronic kidney disease with proteinuria"],
    doses: [
      { min: 0.01, max: 0.05, unit: "mg/kg/dose", perKg: true, route: "PO", frequency: "Every 8–12 hr", label: "PER DOSE — neonate, 1 mo and under (initial)", maxAgeMonths: 1, maxDailyDosePerKg_num: 2, notes: "Initial neonatal dose; titrate upward only with specialist input (monograph maximum 0.5 mg/kg/dose q6h). Very cautious dosing — profound hypotension risk." },
      { min: 0.05, max: 0.3, unit: "mg/kg/dose", perKg: true, route: "PO", frequency: "Two to three times daily", label: "PER DOSE — infant, over 1 mo to under 1 yr (initial)", minAgeMonths: 1, minAgeExclusive: true, maxAgeMonths: 12, maxAgeExclusive: true, maxDailyDosePerKg_num: 6, notes: "Initial infant dose; titrate upward if needed to a maximum of 6 mg/kg/day." },
      { min: 0.3, max: 0.5, unit: "mg/kg/dose", perKg: true, route: "PO", frequency: "Two to three times daily", label: "PER DOSE — child, 1 yr and over (initial)", minAgeMonths: 12, maxDailyDosePerKg_num: 6, maxDailyDose_num: 450, maxDose: "450 mg/day", notes: "Initial child dose; titrate upward if needed to a maximum of 6 mg/kg/day, up to 450 mg/day. Adolescent/adult starting dose is a fixed 12.5-25 mg/dose — specialist titration." },
    ],
    warnings: ["First-dose hypotension — give with patient supine", "Hyperkalemia — avoid with K+ > 5.5 mEq/L or K+ sparing diuretics", "Contraindicated in bilateral renal artery stenosis"],
    formulations: ["12.5 mg", "25 mg tablets", "compounded 1 mg/mL oral solution"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "10–30 mL/min/1.73m²", adjustment: "Reduce dose by 50%; every 12–18 hr" },
      { gfr: "< 10 mL/min/1.73m²", adjustment: "Reduce dose by 75%; every 24 hr; monitor K+ and Cr closely" },
    ],
    monitoring: ["BP, serum Cr, K+ 1 week after starting and after each dose change"],
    reference: "Harriet Lane 24e Ch.31, p.901 (Captopril monograph)",
  },
  {
    id: "sodium-nitroprusside",
    name: "Sodium Nitroprusside",
    category: "cardiovascular",
    indications: ["Hypertensive emergency", "Severe afterload reduction (cardiac surgery)"],
    doses: [
      { min: 0.5, max: 8, unit: "mcg/kg/min", perKg: true, route: "IV infusion (Central, light-protected)", label: "Hypertensive emergency — infant/child/adolescent 1 mo and over infusion (HL child figure; neonatal specialist)", minAgeMonths: 1, notes: "Start 0.5 mcg/kg/min; titrate every 5 min; MUST use light-protected tubing; max 72 hr" },
    ],
    warnings: ["CYANIDE TOXICITY with prolonged use (> 72 hr) or > 4 mcg/kg/min", "Monitor for metabolic acidosis (cyanide marker)", "Avoid in hepatic/renal impairment if possible — thiocyanate accumulation", "Cover tubing with light-protective foil"],
    formulations: ["50 mg vials (dilute in D5W)"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "< 30 mL/min/1.73m²", adjustment: "Thiocyanate accumulates — limit to < 72 hr; monitor lactate and cyanide levels" },
    ],
    monitoring: ["Invasive arterial BP continuously", "Lactate, thiocyanate levels if > 2 mcg/kg/min > 48 hr"],
    reference: "Harriet Lane 24e Ch.31, p.1134 (Nitroprusside monograph)",
  },
  {
    id: "labetalol",
    name: "Labetalol",
    category: "cardiovascular",
    indications: ["Hypertensive emergency", "Post-operative hypertension"],
    doses: [
      { min: 0.2, max: 1, unit: "mg/kg", perKg: true, route: "IV over 2 min", maxDose: "40 mg/dose", maxSingleDose_num: 40, frequency: "Every 10 min as needed", label: "IV bolus — child 12 mo and over, per dose, not the daily total (HL; max 40 mg/dose structured)", minAgeMonths: 12, notes: "HL child IV intermittent dose 0.2-1 mg/kg/dose Q10 min PRN, max 40 mg/dose structured (p.1061)." },
      { min: 0.4, max: 3, unit: "mg/kg/hr", perKg: true, route: "IV infusion", frequency: "Continuous IV infusion, titrate to effect", label: "IV infusion rate — child 12 mo and over, per hour (usual 0.4-1, max 3 mg/kg/hr, HL)", minAgeMonths: 12, notes: "Start at the low end and titrate to effect (Harriet Lane 24e)." },
      { min: 1, max: 3, unit: "mg/kg/day", perKg: true, route: "PO", maxDose: "1200 mg/day", maxDailyDose_num: 1200, doseBasis: "per-day", frequency: "Divided twice daily", label: "Oral — child 12 mo and over, initial daily total (HL)", minAgeMonths: 12, notes: "Initial 1–3 mg/kg/day divided twice daily; may increase to max 12 mg/kg/day or 1200 mg/day (Harriet Lane 24e)." },
    ],
    warnings: ["Avoid in asthma (bronchospasm)", "Bradycardia, hypotension"],
    formulations: ["5 mg/mL injection (20 mL)", "100 mg tablets", "200 mg tablets"],
    monitoring: ["Blood pressure (every 5 min during IV bolus)", "Heart rate", "ECG"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "Any", adjustment: "Primarily hepatic metabolism; use with caution in severe hepatic impairment; no renal dose change" },
    ],
    reference: "Harriet Lane 24e Ch.31, p.1061 (Labetalol monograph)",
  },

  // ════════════════════════════════════════════════════════════
  //  FLUIDS / ELECTROLYTES
  // ════════════════════════════════════════════════════════════
  {
    id: "normal-saline",
    name: "Normal Saline (0.9% NaCl)",
    category: "fluid",
    indications: ["Volume resuscitation", "Dehydration", "Hyponatremia (isotonic)", "Drug diluent"],
    doses: [
      { min: 10, max: 20, unit: "mL/kg", perKg: true, route: "IV rapid infusion", maxDose: "500 mL/dose", frequency: "Repeat up to 3 boluses (60 mL/kg total) in sepsis shock", label: "Fluid resuscitation bolus — neonate/infant/child/adolescent, all ages (PALS)", notes: "PALS 2025: 10–20 mL/kg; titrate; avoid > 60 mL/kg without senior review" },
    ],
    warnings: ["Hyperchloremic metabolic acidosis with large volumes", "Balanced crystalloids (Hartmann's/PlasmaLyte) preferred for maintenance after initial resuscitation"],
    formulations: ["100 mL", "250 mL", "500 mL", "1000 mL bags"],
    reference: "PALS 2025",
  },
  {
    id: "hartmanns",
    name: "Hartmann's (Lactated Ringer's)",
    category: "fluid",
    indications: ["Volume resuscitation (preferred balanced crystalloid)", "Maintenance fluid", "Burns resuscitation"],
    doses: [
      { min: 10, max: 20, unit: "mL/kg", perKg: true, route: "IV", maxDose: "500 mL/dose", maxSingleDose_num: 500, frequency: "Single bolus; reassess before any repeat", label: "Resuscitation bolus — neonate/infant/child/adolescent, all ages (local protocol/product label; no HL monograph dose)", notes: "Preferred balanced crystalloid over NS for resuscitation; 500 mL/dose ceiling structured. Reassess perfusion before repeating — this row is one bolus, not a maintenance rate." },
    ],
    warnings: ["SSC 2024: Preferred over NS for large volume resuscitation (less hyperchloremic acidosis)", "Contains lactate — avoid in hepatic failure"],
    formulations: ["500 mL", "1000 mL bags"],
    reference: "Local protocol / product label (no Harriet Lane 24e monograph dose)",
  },
  {
    id: "potassium-chloride",
    name: "Potassium Chloride (KCl)",
    highAlert: true,
    category: "fluid",
    indications: ["Hypokalemia correction", "Potassium maintenance"],
    doses: [
                {
                    "min": 0.5,
                    "max": 1,
                    "unit": "mEq/kg/dose",
                    "perKg": true,
                    "route": "IV infusion (never bolus; central line preferred for concentrated solutions)",
                    "maxDose": "40 mEq/dose",
                    "maxSingleDose_num": 40,
                    "frequency": "Single IV infusion over 1-2 hr at 0.5 mEq/kg/hr (repeat only after rechecking potassium)",
                    "label": "Severe hypokalaemia IV correction — infant/child/adolescent 1 mo and over, per dose (HL child regimen; neonatal use is specialist and not calculated here)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true,
                    "notes": "HL severe hypokalaemia (p.1177): child 0.5-1 mEq/kg/dose given as an infusion of 0.5 mEq/kg/hr x 1-2 hr; max IV infusion rate 1 mEq/kg/hr in critical situations (e.g. hypokalaemia with arrhythmia). ECG monitor if infusion over 0.5 mEq/kg/hr (over 20 mEq/hr in adults — that 20 figure is an adult ECG-monitor threshold, NOT a child cap). Max peripheral concentration 40 mEq/L; max central concentration 150-200 mEq/L. The structured 40 mEq/dose ceiling is a disclosed safety ceiling (HL adult severe rate up to 40 mEq/hr when serum K under 2.5); HL states no child mg cap. Monitor serum potassium closely; never give IV bolus. Neonatal severe hypokalaemia is specialist-only: HL states a child regimen, so this row is gated from 1 mo, matching the formulary mirror — do not extrapolate it to a neonate without specialist direction."
                },
                {
                    "min": 1,
                    "max": 4,
                    "unit": "mEq/kg/day",
                    "perKg": true,
                    "route": "Oral",
                    "doseBasis": "per-day",
                    "frequency": "Divided twice to four times daily (BID-QID)",
                    "label": "DAILY TOTAL — infant/child 1 mo and over, oral mild/moderate hypokalaemia divided BID-QID (HL; NOT maintenance fluids, NOT IV)",
                    "notes": "HL oral treatment of mild/moderate hypokalaemia: child 1-4 mEq/kg/day PO divided BID-QID; adult 40-100 mEq/day divided BID-QID, single oral doses limited to 20-25 mEq to minimise GI effects — this row is capped at the adult 100 mEq/day and 25 mEq/dose. This figure is NOT a maintenance-fluids prescription and NOT an IV dose; maintenance potassium is prescribed from fluid/deficit requirements, and IV severe hypokalaemia uses the per-dose infusion row above (Harriet Lane 24e p.1177). Monitor serum potassium.",
                    "minAgeMonths": 1,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true,
                    "maxSingleDose_num": 25,
                    "maxDailyDose_num": 100,
                    "maxDose": "100 mEq/day"
                }
            ],
    warnings: ["⚠️ NEVER GIVE IV BOLUS — fatal cardiac arrest", "ECG monitoring if infusion > 0.5 mEq/kg/hr (HL)", "Max peripheral concentration: 40 mEq/L; max central concentration: 150-200 mEq/L (HL)"],
    formulations: ["2 mEq/mL concentrate (must dilute before use)"],
    monitoring: ["Serum K+ every 2–4 hr during IV correction", "Continuous ECG"],
    reference: "Harriet Lane 24e Ch.31, p.1177 (Potassium supplements monograph)",
  },
  {
    id: "calcium-maintenance",
    name: "Calcium Gluconate (Maintenance)",
    category: "fluid",
    indications: ["Hypocalcemia (maintenance)", "Post-parathyroid surgery", "Neonatal hypocalcemia"],
    doses: [
      {"min":200,"max":800,"unit":"mg/kg/day","perKg":true,"route":"IV infusion (continuous)","frequency":"Divided every 6 hours / continuous","doseBasis":"per-day","label":"Maintenance IV — neonate, daily total (HL; 8 g/day cap is adult ceiling)","maxAgeMonths":1, "maxAgeExclusive": true,"maxDose":"8000 mg/day","maxDailyDose_num":8000,"notes":"Neonatal IV maintenance 200-800 mg/kg/day divided every 6 hr (daily total). Calcium gluconate is about 9% elemental calcium — do not equate gluconate mg with elemental mg."},
      {"min":200,"max":500,"unit":"mg/kg/day","perKg":true,"route":"IV infusion (continuous)","frequency":"Divided every 6 hours / continuous","doseBasis":"per-day","label":"Maintenance IV — infant/child 1 mo and over, daily total (HL; 8 g/day cap is adult ceiling)","minAgeMonths":1,"maxDose":"8000 mg/day","maxDailyDose_num":8000,"notes":"Infant/child IV maintenance 200-500 mg/kg/day (daily total); adult maximum 8 g/day. Calcium gluconate is about 9% elemental calcium — do not equate gluconate mg with elemental mg."},
      {"min":400,"max":800,"unit":"mg/kg/day","perKg":true,"route":"PO (divided doses)","frequency":"Divided every 6 hours","doseBasis":"per-day","label":"Oral maintenance — infant 1 mo to under 1 yr (daily total)","minAgeMonths":1,"maxAgeMonths":12,"maxAgeExclusive":true,"maxDose":"8000 mg/day","maxDailyDose_num":8000,"notes":"Infant oral maintenance 400-800 mg/kg/day divided every 6 hr (daily total). This infant range must not be applied to an older child — child oral maintenance is 200-500 mg/kg/day."},
      {"min":200,"max":500,"unit":"mg/kg/day","perKg":true,"route":"PO (divided doses)","frequency":"Divided every 6 hours","doseBasis":"per-day","label":"Oral maintenance — child 1 yr and over (daily total)","minAgeMonths":12,"maxDose":"8000 mg/day","maxDailyDose_num":8000,"notes":"Child oral maintenance 200-500 mg/kg/day divided every 6 hr (daily total); adult maximum 8 g/day."}
    ],
    formulations: ["100 mg/mL (10% solution) IV", "500 mg tablets", "1000 mg effervescent tablets"],
    monitoring: ["Serum calcium 8–12 hrly during IV", "Phosphate, magnesium (cofactors)"],
    reference: "Harriet Lane 24e Ch.31, p.898 (Calcium Gluconate monograph)",
  },
  {
    id: "sodium-correction",
    name: "Sodium Chloride 3% (Hypertonic)",
    category: "fluid",
    indications: ["Symptomatic severe hyponatremia (Na < 125 mEq/L with seizures/coma)", "Elevated ICP (cerebral herniation)"],
    doses: [
      { min: 3, max: 5, unit: "mL/kg", perKg: true, route: "IV over 15–30 min (central preferred)", maxDose: "100 mL", label: "Symptomatic hyponatraemia / acute ICP crisis — neonate/infant/child/adolescent, all ages", notes: "Raises Na by ~3–5 mEq/L per 5 mL/kg; maximum correction rate: 10–12 mEq/L per 24 hr" },
    ],
    warnings: ["Overcorrection risk: Osmotic Demyelination Syndrome if Na raised > 12 mEq/L in 24 hr", "Central line STRONGLY preferred — hypertonic causes severe phlebitis", "Monitor Na every 2–4 hr"],
    formulations: ["3% NaCl (513 mEq/L) — prepared in pharmacy"],
    monitoring: ["Serum Na every 2 hr initially", "Neurological status"],
    reference: "No Harriet Lane 24e Ch.31 monograph — electrolyte correction protocol; check current formulary/guideline",
  },
  {
    id: "albumin",
    name: "Albumin",
    category: "fluid",
    indications: ["Hypoalbuminemia (albumin < 20 g/L with edema)", "Volume expansion in sepsis", "Spontaneous bacterial peritonitis", "Large-volume paracentesis"],
    doses: [
      { min: 10, max: 20, unit: "mL/kg", perKg: true, route: "IV over 60 min", label: "Volume expansion (4.5%) — infant/child 1 mo and over (HL Child; preterm caution)", minAgeMonths: 1, notes: "SSC 2024: Albumin appropriate for resuscitation in children with severe sepsis" },
      { min: 0.5, max: 1, unit: "g/kg", perKg: true, route: "IV (20%) over 2–4 hr", label: "Severe hypoalbuminaemia (20%) — infant/child 1 mo and over (HL Child)", minAgeMonths: 1, maxDose: "25 g/dose", maxSingleDose_num: 25, maxDailyDosePerKg_num: 2, notes: "0.5–1 g/kg/dose, maximum 25 g/dose and 2 g/kg/day. 2 g/kg is a daily ceiling, not a single dose." },
    ],
    warnings: ["Albumin may be used for fluid resuscitation but not routinely preferred over balanced crystalloids"],
    formulations: ["4.5% (human albumin solution 45 g/L)", "20% (human albumin solution 200 g/L)"],
    reference: "Harriet Lane 24e Ch.31, p.847 (Albumin, human monograph)",
  },
  {
    id: "glucose-insulin",
    name: "Glucose-Insulin (Hyperkalemia)",
    highAlert: true,
    category: "fluid",
    indications: ["Hyperkalemia with ECG changes (transcellular shift — temporary)"],
    doses: [
      { value: 0.5, unit: "g/kg glucose", perKg: true, route: "IV over 30 min", frequency: "Single IV infusion over 30 min (recheck potassium and glucose; repeat only on specialist advice)", label: "Glucose component — neonate/infant/child/adolescent, all ages (HL front card; D10 in neonates)", maxDose: "25 g", maxSingleDose_num: 25, notes: "HL 24e front card: regular insulin 0.1 units/kg IV/IO (max 5 units) with dextrose 0.5 g/kg; dextrose maximum single dose 25 g. Use D10 in neonates/small infants (0.5 g/kg = 5 mL/kg D10); avoid concentrated dextrose peripherally. Temporary transcellular shift only — recheck potassium/glucose and treat the cause. Some protocols cap insulin at 10 units; this row follows HL 5 units." },
    ],
    warnings: ["Onset 30–60 min; duration 4–6 hr — temporary measure only", "Monitor glucose every 30 min — risk of hypoglycemia", "Must treat underlying cause concurrently"],
    formulations: ["D10W or D25W + Regular Insulin (Actrapid) 1 unit/10 mL D10"],
    monitoring: ["Serum K+ every 1–2 hr", "Glucose every 30 min", "Continuous ECG"],
    reference: "No Harriet Lane 24e Ch.31 monograph — hyperkalaemia protocol; check current formulary/guideline",
  },
  {
    id: "insulin-regular",
    name: "Insulin (Regular)",
    genericName: "Actrapid / Humulin R",
    highAlert: true,
    category: "endocrine",
    indications: ["Diabetic ketoacidosis (DKA)", "Hyperkalemia (with glucose — transcellular shift)"],
    doses: [
      { min: 0.05, max: 0.1, unit: "units/kg/hr", perKg: true, route: "IV infusion", label: "DKA — insulin infusion, infant/child/adolescent 1 mo and over (ISPAD; neonatal specialist)", minAgeMonths: 1, notes: "Start 1–2 hr AFTER initial fluid resuscitation; NO IV bolus; standard 1 unit/mL in 0.9% NaCl; glucose should fall no faster than ~100 mg/dL/hr; add dextrose to IV fluids when glucose < 250–300 mg/dL" },
      { value: 0.1, unit: "units/kg", perKg: true, route: "IV over 30 min", maxDose: "10 units", label: "Hyperkalaemia — infant/child/adolescent 1 mo and over, insulin infusion protocol", minAgeMonths: 1, notes: "Give WITH glucose 0.5–1 g/kg IV — see the Glucose-Insulin (Hyperkalemia) entry for the combined regimen", adultMaxDose_num: 10 },
    ],
    warnings: ["HIGH ALERT — independent double-check of dose and pump programming", "Hypoglycemia: check capillary glucose HOURLY while infusing", "Insulin shifts K+ into cells — monitor K+ closely; in DKA, potassium replacement per protocol runs alongside", "Never give an IV insulin bolus in DKA"],
    formulations: ["100 units/mL vial (10 mL) — Actrapid / Humulin R"],
    monitoring: ["Glucose hourly", "Serum K+ every 1–2 hr", "Blood gas + ketones per DKA protocol"],
    reference: "ISPAD 2022 | Harriet Lane 24e Ch.31, p.1043 (Insulin preparations monograph; DKA per Ch.10)",
  },

  // ════════════════════════════════════════════════════════════
  //  ANTIFUNGALS
  // ════════════════════════════════════════════════════════════
  {
    id: "fluconazole",
    name: "Fluconazole",
    category: "antifungal",
    indications: ["Invasive candidiasis (non-severe)", "Fungal prophylaxis in PICU", "Mucosal candidiasis"],
    doses: [
                {
                    "value": 12,
                    "unit": "mg/kg/day",
                    "perKg": true,
                    "route": "IV over 30–60 min / PO",
                    "maxDose": "800 mg/day",
                    "frequency": "Once daily",
                    "label": "Invasive candidiasis — child 1 mo and over, daily total Q24 hr, NOT a single dose (HL; neonatal interval is PMA-banded, see neonatal row)",
                    "minAgeMonths": 1,
                    "notes": "HL invasive systemic candidiasis/cryptococcal meningitis child 1 mo and over: 12 mg/kg Q24 hr, max 800 mg/dose. Oropharyngeal (max 400 mg/dose) and esophageal (max 600 mg/dose) candidiasis have their own rows below — do not use this 800 mg cap for them. Loading dose row below (Harriet Lane 24e p.1000).",
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true,
                    "maxDailyDose_num": 800
                },
                {
                    "min": 6, "max": 12, "unit": "mg/kg/day", "perKg": true,
                    "route": "IV over 30–60 min / PO", "maxDose": "400 mg/day",
                    "frequency": "Once daily",
                    "label": "Oropharyngeal candidiasis — child 1 mo and over, daily total Q24 hr, NOT a single dose (HL; max 400 mg/dose)",
                    "minAgeMonths": 1,
                    "notes": "HL oropharyngeal candidiasis child 1 mo and over: 6-12 mg/kg Q24 hr, maximum 400 mg/dose (p.1000). Esophageal max is 600 and invasive/cryptococcal max is 800 mg/dose — separate rows.",
                    "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 400
                },
                {
                    "min": 6, "max": 12, "unit": "mg/kg/day", "perKg": true,
                    "route": "IV over 30–60 min / PO", "maxDose": "600 mg/day",
                    "frequency": "Once daily",
                    "label": "Esophageal candidiasis — child 1 mo and over, daily total Q24 hr, NOT a single dose (HL; max 600 mg/dose)",
                    "minAgeMonths": 1,
                    "notes": "HL esophageal candidiasis child 1 mo and over: 6-12 mg/kg Q24 hr, maximum 600 mg/dose (p.1000). Oropharyngeal max is 400 and invasive/cryptococcal max is 800 mg/dose — separate rows.",
                    "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 600
                },
                {
                    "value": 12,
                    "unit": "mg/kg/dose",
                    "perKg": true,
                    "route": "IV over 30–60 min / PO",
                    "maxDose": "800 mg/dose",
                    "maxSingleDose_num": 800,
                    "frequency": "Single loading dose on day 1",
                    "label": "Loading dose — child 1 mo and over, invasive candidiasis (then daily-total row above)",
                    "minAgeMonths": 1,
                    "notes": "Loading dose 12 mg/kg on day 1, then 12 mg/kg/day invasive maintenance (row above); oropharyngeal/esophageal maintenance is 6-12 mg/kg/day with lower maxima.",
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                },
                {
                    "min": 3,
                    "max": 6,
                    "unit": "mg/kg",
                    "perKg": true,
                    "route": "PO/IV",
                    "maxDose": "200 mg/dose", "maxSingleDose_num": 200,
                    "frequency": "Once daily",
                    "label": "Prophylaxis — child 1 mo and over, per dose Q24 hr (named-source prophylaxis; no HL child prophylaxis figure), not the daily total",
                    "minAgeMonths": 1,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true,
                    "notes": "Named-source child prophylaxis 3-6 mg/kg/dose Q24 hr, max 200 mg/dose structured. Harriet Lane (p.1000) states no child prophylaxis figure: 3-6 mg/kg there is neonatal thrush maintenance, and adult bone-marrow-transplant prophylaxis is fixed 400 mg/day — neither is this row. Specialist/ID direction."
                },
                {
                    "min": 6,
                    "max": 12,
                    "unit": "mg/kg/dose",
                    "perKg": true,
                    "route": "IV/PO",
                    "frequency": "Interval by PMA/postnatal table — see notes",
                    "label": "Neonate 1 mo and under — PMA-banded maintenance interval table (see notes; not calculable from one row)",
                    "maxAgeMonths": 1,
                    "calculable": false,
                    "doseBasis": "non-calculable",
                    "notes": "HL neonatal fluconazole: loading 12-25 mg/kg; maintenance 6-12 mg/kg/dose with PMA/postnatal interval table — postconceptional age 26-29 wk: postnatal 0-14 days Q72 hr, over 14 days Q24 hr; 30 wk and over: Q24 hr (thrush 3-6 mg/kg/dose same intervals). Do NOT default to once daily in a preterm neonate (Harriet Lane 24e p.1000)."
                }
            ],
    warnings: ["QTc prolongation — check baseline ECG", "Multiple CYP450 drug interactions (warfarin, phenytoin, cyclosporin)", "Not for Candida krusei or glabrata (inherent resistance)"],
    formulations: ["2 mg/mL IV solution (100 mL)", "50 mg capsules", "200 mg capsules", "50 mg/5 mL suspension"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "< 50 mL/min/1.73m²", adjustment: "Reduce maintenance dose by 50%; loading dose unchanged" },
    ],
    monitoring: ["ECG (QTc)", "LFTs, renal function", "Drug interactions review"],
    reference: "Harriet Lane 24e Ch.31, p.1000 | IDSA 2024",
  },
  {
    id: "amphotericin-b",
    name: "Amphotericin B (Liposomal)",
    genericName: "AmBisome",
    highAlert: true,
    category: "antifungal",
    indications: ["Invasive aspergillosis (first-line)", "Invasive candidiasis (resistant/severe)", "Cryptococcal meningitis", "Visceral leishmaniasis"],
    doses: [
      { min: 3, max: 5, unit: "mg/kg/day", perKg: true, route: "IV over 2 hr", label: "Invasive aspergillosis / severe candidiasis — infant/child 1 mo and over, daily total, NOT a single dose (HL infant/child)", minAgeMonths: 1, notes: "Liposomal preferred (AmBisome) — less nephrotoxic than conventional" },
      { value: 6, unit: "mg/kg/day", perKg: true, route: "IV over 2 hr", label: "Cryptococcal meningitis in HIV — infant/child 1 mo and over, daily total, NOT a single dose (HL infant/child)", minAgeMonths: 1, notes: "HL cryptococcal meningitis in HIV: 6 mg/kg/24 hr IV once daily (Harriet Lane 24e p.865). Empiric febrile neutropenia is 3 mg/kg/day; systemic fungal infection 3-5 mg/kg/day." },
    ],
    warnings: ["Still nephrotoxic — monitor Cr daily", "Infusion-related reactions (fever, rigors) — pre-medicate with paracetamol ± hydrocortisone 1 mg/kg IV", "Hypokalemia, hypomagnesemia common"],
    formulations: ["50 mg lyophilized vials (AmBisome)"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "< 30 mL/min/1.73m²", adjustment: "Liposomal form preferred (less nephrotoxicity); reduce dose by 25–50% if Cr rises > 2× baseline; ensure adequate hydration" },
    ],
    monitoring: ["Serum Cr daily", "K+, Mg twice weekly", "Full blood count"],
    reference: "Harriet Lane 24e Ch.31, p.865 (Amphotericin B, liposomal monograph) | IDSA 2024",
  },
  {
    id: "caspofungin",
    name: "Caspofungin",
    category: "antifungal",
    indications: ["Invasive aspergillosis (2nd line)", "Invasive candidiasis", "Empirical antifungal in febrile neutropenia"],
    doses: [
      { value: 70, unit: "mg/m² (Day 1 loading)", perKg: false, route: "IV over 60 min", maxDose: "70 mg", label: "3 mo to 17 yr ONLY — BSA loading (HL; under 3 mo is a different, lower regimen — see notes)" , calculable: false, doseBasis: "bsa", notes: "HL 3 mo-17 yr: 70 mg/m2 day 1, then 50 mg/m2 once daily, maximum 70 mg/dose. Preterm neonate to under 3 mo is NOT this figure (HL 25 mg/m2 once daily, or weight-based specialist regimen). This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing." },
      { value: 50, unit: "mg/m² (maintenance)", perKg: false, route: "IV over 60 min", maxDose: "70 mg", frequency: "Once daily from Day 2", label: "3 mo to 17 yr ONLY — BSA maintenance (HL; under 3 mo is a different, lower regimen — see notes)" , calculable: false, doseBasis: "bsa", notes: "HL 3 mo-17 yr maintenance 50 mg/m2 once daily (may rise to 70 mg/m2 for inadequate response/enzyme inducers), maximum 70 mg/dose. Under 3 mo is a different regimen. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing." },
    ],
    warnings: ["Dose by BSA in children (not weight)", "Hepatic dose adjustment required"],
    formulations: ["50 mg", "70 mg vials"],
    renalFlag: "none",
    renalAdjustment: [
      { gfr: "Any", adjustment: "No renal dose adjustment required — echinocandins are not renally eliminated" },
    ],
    monitoring: ["LFTs weekly"],
    reference: "Harriet Lane 24e Ch.31, p.906 | IDSA 2024",
  },

  // ════════════════════════════════════════════════════════════
  //  VITAMINS / MINERALS
  // ════════════════════════════════════════════════════════════
  {
    id: "vitamin-k",
    name: "Vitamin K (Phytomenadione)",
    category: "vitamin",
    indications: ["Vitamin K deficiency bleeding (VKDB)", "Oral anticoagulant reversal", "Neonatal prophylaxis"],
    doses: [
      { min: 0.3, max: 0.5, unit: "mg/kg", perKg: true, route: "IM", frequency: "Single dose within 6 hr of birth", label: "Neonatal prophylaxis single dose — newborn up to 1.5 kg (HL)", maxAgeMonths: 1, maxAgeExclusive: true, maxWeightKg: 1.5, notes: "HL VKDB prophylaxis IM within 6 hr after birth: 1.5 kg and under 0.3-0.5 mg/kg x 1 (Harriet Lane 24e p.1168). Do not give a flat 1 mg to a VLBW newborn." },
      { value: 1, unit: "mg", perKg: false, route: "IM", frequency: "Single dose within 6 hr of birth", label: "Neonatal prophylaxis — newborn over 1.5 kg (HL)", maxAgeMonths: 1, maxAgeExclusive: true, minWeightKg: 1.5, minWeightExclusive: true, notes: "HL: over 1.5 kg 1 mg IM x 1 within 6 hr after birth (p.1168)." },
      { min: 1, max: 2, unit: "mg/day", perKg: false, route: "IM/SC/IV slow", frequency: "Daily total", label: "VKDB treatment — neonate, daily total (HL; NOT warfarin reversal)", maxAgeMonths: 1, maxAgeExclusive: true, doseBasis: "per-day", notes: "HL vitamin K deficiency bleeding treatment: 1-2 mg/24 hr IM/SC/IV (p.1168). IV slow — anaphylaxis risk; haematology advice, blood products as indicated." },
      { value: 0.03, unit: "mg/kg", perKg: true, route: "PO", frequency: "Single dose", label: "Warfarin, INR over 4.5 to under 10, high bleeding risk, single dose — infant/child 1 mo and over, under 40 kg (HL)", minAgeMonths: 1, maxWeightKg: 40, maxWeightExclusive: true, maxAgeMonths: 216, maxAgeExclusive: true, notes: "HL warfarin overdose, INR over 4.5 to under 10 with high bleeding risk, under 40 kg: 0.03 mg/kg PO x 1; 40 kg and over 1-2.5 mg PO x 1 (p.1168). Hold warfarin, monitor INR. Significant/life-threatening bleeding is a haematology emergency (IV vitamin K plus FFP/PCC per HL) — not this PO row." },
      { value: 0.06, unit: "mg/kg", perKg: true, route: "PO", frequency: "Single dose, may repeat every 12-24 hr PRN", label: "Warfarin, INR 10 and over, single dose — infant/child 1 mo and over, under 40 kg (HL)", minAgeMonths: 1, maxWeightKg: 40, maxWeightExclusive: true, maxAgeMonths: 216, maxAgeExclusive: true, notes: "HL INR 10 and over, under 40 kg: 0.06 mg/kg PO x 1; 40 kg and over 5-10 mg PO x 1 (p.1168). Hold warfarin, INR Q12 hr." },
      { min: 2.5, max: 5, unit: "mg", perKg: false, route: "PO", frequency: "Daily", label: "Cholestatic liver disease prophylaxis — specialist dose, see notes", notes: "Water-soluble form (menadiol) or colloidal IV formulation if malabsorption This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing." , calculable: false, doseBasis: "non-calculable" },
    ],
    warnings: ["IV anaphylaxis risk — always dilute and give slowly; have epinephrine ready", "Only partially corrects anticoagulant reversal — FFP/PCC for acute bleed"],
    formulations: ["10 mg/mL (1 mL)", "Neonatal 1 mg/0.5 mL"],
    reference: "WHO PF 2024 | Harriet Lane 24e Ch.31, p.1168 (Phytonadione/vitamin K1 monograph)",
  },
  {
    id: "zinc-sulfate",
    name: "Zinc Sulfate",
    category: "vitamin",
    indications: ["Zinc deficiency", "Diarrhea treatment adjunct (WHO)", "Short bowel syndrome"],
    doses: [
      { value: 10, unit: "mg/day", perKg: false, route: "PO", frequency: "Once daily × 10–14 days", label: "WHO diarrhoea protocol — infant 1 mo to under 6 months (daily total; neonatal diarrhoea specialist)" , minAgeMonths: 1, maxAgeMonths: 6, maxAgeExclusive: true },
      { value: 20, unit: "mg/day", perKg: false, route: "PO", frequency: "Once daily × 10–14 days", label: "WHO diarrhoea protocol — 6 months and over (daily total)", notes: "WHO 2024: Adjunct to ORS in acute diarrhea; reduces duration and severity" , minAgeMonths: 6 },
    ],
    formulations: ["10 mg/5 mL syrup", "20 mg dispersible tablets"],
    reference: "WHO PF 2024",
  },
  {
    id: "thiamine",
    name: "Thiamine (Vitamin B1)",
    category: "vitamin",
    indications: ["Thiamine deficiency (Wernicke's)", "High-risk malnourished (refeeding syndrome prevention)", "Maple syrup urine disease"],
    doses: [
      { min: 50, max: 100, unit: "mg/day", perKg: false, route: "IV over 30 min / IM / PO", label: "Deficiency/refeeding — age/weight-banded, confirm band (see notes)", notes: "Give BEFORE carbohydrates in malnourished children This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing." , calculable: false, doseBasis: "non-calculable" },
    ],
    warnings: ["IV anaphylaxis risk (dilute; give slowly over 30 min)", "Give BEFORE glucose in Wernicke's risk — glucose alone can precipitate acute deficiency"],
    formulations: ["100 mg/mL injection (2 mL amp)", "100 mg tablets"],
    reference: "WHO PF 2024 | Harriet Lane 24e Ch.31, p.1245",
  },
  {
    id: "vitamin-d",
    name: "Vitamin D (Cholecalciferol / Ergocalciferol)",
    category: "vitamin",
    indications: ["Vitamin D deficiency / rickets", "Hypoparathyroidism", "Chronic renal failure (use calcitriol)"],
    doses: [
      { value: 1000, unit: "IU/day", perKg: false, route: "PO", frequency: "Once daily", label: "Insufficiency (25-OH 12 to under 20 ng/mL) — neonate/infant under 1 yr, daily total (HL under-1-yr band)", notes: "HL cholecalciferol, no CF/malabsorption: under 1 yr insufficiency 1000 IU once daily (Harriet Lane 24e p.926). Malabsorptive/CF bands differ — see monograph. Dietary supplementation (400 IU/day) is a separate, lower figure.", maxAgeMonths: 12, maxAgeExclusive: true },
      { min: 2000, max: 4000, unit: "IU/day", perKg: false, route: "PO", frequency: "Once daily", label: "Deficiency (25-OH under 12 ng/mL) — neonate/infant under 1 yr, daily total (HL under-1-yr band)", notes: "HL cholecalciferol, no CF/malabsorption: under 1 yr deficiency 2000-4000 IU once daily (Harriet Lane 24e p.926). Malabsorptive/CF bands differ — see monograph.", maxAgeMonths: 12, maxAgeExclusive: true },
      { value: 2000, unit: "IU/day", perKg: false, route: "PO", frequency: "Once daily", label: "Insufficiency (25-OH 12 to under 20 ng/mL) — child/adolescent 1 yr and over, daily total (HL 1-yr-and-over band)", notes: "HL cholecalciferol, no CF/malabsorption: 1 yr and over insufficiency 2000 IU once daily (Harriet Lane 24e p.926). Malabsorptive/CF bands differ — see monograph.", minAgeMonths: 12 },
      { min: 5000, max: 6000, unit: "IU/day", perKg: false, route: "PO", frequency: "Once daily", label: "Deficiency (25-OH under 12 ng/mL) — child/adolescent 1 yr and over, daily total (HL 1-yr-and-over band)", notes: "HL cholecalciferol, no CF/malabsorption: 1 yr and over deficiency 5000-6000 IU once daily OR 50,000 IU once weekly (Harriet Lane 24e p.926). Malabsorptive/CF bands differ — see monograph.", minAgeMonths: 12 },
    ],
    formulations: ["400 IU/drop solution", "1000 IU capsules", "50,000 IU weekly tablets"],
    reference: "Harriet Lane 24e Ch.31, p.926 (Cholecalciferol monograph)",
  },

  // ════════════════════════════════════════════════════════════
  //  GASTROINTESTINAL
  // ════════════════════════════════════════════════════════════
  {
    id: "ondansetron",
    name: "Ondansetron",
    genericName: "Zofran",
    category: "gastrointestinal",
    indications: ["Chemotherapy-induced nausea/vomiting (IV moderate/highly emetogenic; oral BSA/age-banded)"],
    doses: [
      { value: 0.15, unit: "mg/kg", perKg: true, route: "IV over 15 min", maxDose: "8 mg/dose", frequency: "30 min before and 4 and 8 hr after emetogenic drugs, then every 4 hr PRN", label: "PER DOSE — child 1 mo and over, MODERATELY emetogenic chemotherapy IV (HL; max 8 mg/dose child; highly emetogenic max 16 mg/dose is the next row)", minAgeMonths: 1, maxAgeMonths: 216, maxAgeExclusive: true, notes: "HL IV chemotherapy antiemetic, moderately emetogenic drugs: 0.15 mg/kg/dose (max 8 mg/dose child, 16 mg/dose adult) 30 min before and 4 and 8 hr after emetogenic drugs, then Q4 hr PRN (p.1142). Highly emetogenic max is 16 mg/dose — next row. Oral chemotherapy dosing is BSA/age-banded — rows below, not this IV figure. Administer IV over 15 min to reduce QTc risk.", adultMaxDose_num: 8, maxSingleDose_num: 8 },
    
{"value": 0.15, "unit": "mg/kg/dose", "perKg": true, "route": "IV over 15 min", "frequency": "30 min before and 4 and 8 hr after emetogenic drugs, then every 4 hr PRN", "doseBasis": "per-dose", "label": "PER DOSE \u2014 child 1 mo and over, HIGHLY emetogenic chemotherapy IV (HL; max 16 mg/dose)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 16, "maxDose": "16 mg/dose", "notes": "HL IV chemotherapy antiemetic, highly emetogenic drugs: 0.15 mg/kg/dose (max 16 mg/dose) 30 min before and 4 and 8 hr after emetogenic drugs, then 0.15 mg/kg/dose (max 16 mg/dose) Q4 hr PRN (p.1142). Moderately emetogenic child max is 8 mg/dose \u2014 row above. QTc caution."},
{"value": 1, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Three times daily PRN nausea (initial dose 30 min before chemotherapy)", "doseBasis": "bsa", "calculable": false, "label": "Oral chemotherapy antiemetic — child 2 yr and over, BSA-banded fixed dose (HL; calculate from body surface area band, not weight)", "minAgeMonths": 24, "maxSingleDose_num": 8, "maxDose": "8 mg/dose", "notes": "HL oral chemotherapy antiemetic, child 2 yr and over/adolescent by BSA: under 0.3 m2 1 mg TID PRN; 0.3-0.6 m2 2 mg TID; 0.6-1 m2 3 mg TID; over 1 m2 4-8 mg TID (p.1142). Initial dose 30 min before chemotherapy. BSA-banded — not calculated from weight in this app; age-banded rows below are the HL alternative."},
{"value": 4, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Three times daily PRN nausea (initial dose 30 min before chemotherapy)", "doseBasis": "fixed", "label": "PER DOSE — child 4-11 yr, oral chemotherapy antiemetic fixed dose (HL age band)", "minAgeMonths": 48, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxSingleDose_num": 4, "maxDailyDose_num": 12, "maxDose": "4 mg/dose", "notes": "HL oral chemotherapy antiemetic by age: 4-11 yr 4 mg TID PRN nausea, initial dose 30 min before chemotherapy (p.1142). Under 4 yr use the BSA-banded row; over 11 yr use the 8 mg row below."},
{"value": 8, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Three times daily PRN nausea, or 24 mg once daily PRN (initial dose 30 min before chemotherapy)", "doseBasis": "fixed", "label": "PER DOSE — age 12 yr and over, oral chemotherapy antiemetic fixed dose (HL over-11-yr band)", "minAgeMonths": 144, "maxSingleDose_num": 24, "maxDailyDose_num": 24, "maxDose": "24 mg/day", "notes": "HL oral chemotherapy antiemetic by age: over 11 yr and adult 8 mg TID or 24 mg once daily PRN nausea, initial dose 30 min before chemotherapy (p.1142). Structured caps are the 24 mg/day top of that schedule."}
],
    contraindications: ["Congenital long QT syndrome", "Concurrent apomorphine use"],
    warnings: ["QTc prolongation — obtain baseline ECG in high-risk patients (hypokalemia, hypomagnesemia, cardiac disease)", "Serotonin syndrome risk with other serotonergic agents"],
    monitoring: ["ECG (QTc interval) in high-risk patients", "Electrolytes (K+, Mg)"],
    formulations: ["2 mg/mL injection (2 mL, 4 mL vials)", "4 mg/5 mL oral solution", "4 mg and 8 mg ODT tablets"],
    reference: "Harriet Lane 24e Ch.31, p.1142 (Ondansetron monograph)",
  },
  {
    id: "pantoprazole-iv",
    name: "Pantoprazole IV",
    genericName: "Protonix IV",
    category: "gastrointestinal",
    indications: ["Stress ulcer prophylaxis (FASTHUG protocol)", "Upper GI bleeding", "GERD / Erosive esophagitis when oral route unavailable"],
    doses: [
      { value: 0.8, unit: "mg/kg", perKg: true, route: "IV over 15 min", frequency: "Once daily", label: "IV GERD with erosive esophagitis — infant 3 mo to under 1 yr, under 12.5 kg (HL weight band)", minAgeMonths: 3, maxAgeMonths: 12, maxAgeExclusive: true, maxWeightKg: 12.5, maxWeightExclusive: true, notes: "HL IV GERD with erosive esophagitis, 3 mo to under 1 yr and under 12.5 kg: 0.8 mg/kg once daily (Harriet Lane 24e p.1153). Only while the oral route cannot be used; switch back to PO once it can. This is not a stress-ulcer prophylaxis dose." },
      { value: 10, unit: "mg", perKg: false, route: "IV over 15 min", frequency: "Once daily", label: "IV GERD with erosive esophagitis — infant 3 mo to under 1 yr, 12.5 kg and over (HL weight band)", minAgeMonths: 3, maxAgeMonths: 12, maxAgeExclusive: true, minWeightKg: 12.5, notes: "HL: 3 mo to under 1 yr, 12.5 kg and over: 10 mg IV once daily (p.1153-1154)." },
      { value: 10, unit: "mg", perKg: false, route: "IV over 15 min", frequency: "Once daily", label: "IV GERD with erosive esophagitis — child/adolescent 1-17 yr, up to 15 kg (HL weight band)", minAgeMonths: 12, maxAgeMonths: 216, maxAgeExclusive: true, maxWeightKg: 15, notes: "HL 1-17 yr, 15 kg and under: 10 mg IV once daily (p.1154)." },
      { value: 20, unit: "mg", perKg: false, route: "IV over 15 min", frequency: "Once daily", label: "IV GERD with erosive esophagitis — child/adolescent 1-17 yr, over 15 to 40 kg (HL weight band)", minAgeMonths: 12, maxAgeMonths: 216, maxAgeExclusive: true, minWeightKg: 15, minWeightExclusive: true, maxWeightKg: 40, notes: "HL 1-17 yr, over 15 to 40 kg: 20 mg IV once daily (p.1154)." },
      { value: 40, unit: "mg", perKg: false, route: "IV over 15 min", frequency: "Once daily", label: "IV GERD with erosive esophagitis — child/adolescent 1-17 yr, over 40 kg (HL weight band)", minAgeMonths: 12, maxAgeMonths: 216, maxAgeExclusive: true, minWeightKg: 40, minWeightExclusive: true, notes: "HL 1-17 yr, over 40 kg: 40 mg IV once daily (p.1154). Reconstitute only with NS; infuse over minimum 15 min." },
    ],
    warnings: ["INCOMPATIBLE with Midazolam and Zinc-containing solutions — use separate IV line and flush", "Reconstitute with NS ONLY — precipitates with D5W", "Risk of hypomagnesemia with prolonged use (> 1 month)"],
    monitoring: ["Magnesium levels (weekly with prolonged use)", "GI symptoms", "pH if monitoring gastric acid suppression"],
    formulations: ["40 mg powder for injection (single-dose vial)"],
    renalFlag: "none",
    renalAdjustment: [
      { gfr: "Any", adjustment: "No dose adjustment required" },
    ],
    reference: "Harriet Lane 24e Ch.31, p.1153 (Pantoprazole monograph)",
  },

  // ════════════════════════════════════════════════════════════
  //  ADDITIONAL NMBDs
  // ════════════════════════════════════════════════════════════
  {
    id: "dantrolene",
    name: "Dantrolene",
    category: "nmbd",
    highAlert: true,
    indications: ["Malignant hyperthermia (acute treatment)", "Neuroleptic malignant syndrome"],
    doses: [
      { value: 2.5, unit: "mg/kg", perKg: true, route: "IV rapid push", frequency: "Repeat about every 5 min as needed to cumulative maximum around 10 mg/kg (MH protocol)", label: "Malignant hyperthermia — initial bolus, neonate/infant/child/adolescent, all ages (MHAUS emergency; HL age band in notes)", notes: "2.5 mg/kg IV, repeat about every 5 min as needed to a cumulative maximum around 10 mg/kg under MH protocol (Harriet Lane starting dose 1 mg/kg repeated to cumulative 10 mg/kg is also described — follow local MH protocol)." },
      { value: 1, unit: "mg/kg", perKg: true, route: "IV", frequency: "Every 6 hr for 24–48 hr", label: "Post-crisis maintenance — neonate/infant/child/adolescent, all ages (MHAUS; no mg maximum stated — no structured cap)", notes: "MHAUS post-crisis: 1 mg/kg IV every 6 hr for 24-48 hr to prevent recurrence after acute MH episode. HL post-crisis regimen differs (4-8 mg/kg/day PO divided Q6 hr for 1-3 days, p.946) — follow MH protocol/specialist." },
    ],
    warnings: ["Reconstitute each 20 mg vial with 60 mL sterile water — takes time; prepare multiple vials simultaneously in MH crisis", "Hepatotoxicity with prolonged oral use", "Call MH hotline immediately: 1-800-MH-HYPER (in US)"],
    monitoring: ["Core temperature (target < 38°C)", "Muscle tone and rigidity", "LFTs", "CPK", "ABG (metabolic acidosis)", "Electrolytes"],
    formulations: ["20 mg vials (lyophilized, reconstitute with 60 mL sterile water for injection)"],
    reference: "Harriet Lane 24e Ch.31, p.946 | Malignant Hyperthermia Association (MHAUS) Guidelines",
  },

  // ════════════════════════════════════════════════════════════
  //  ADDITIONAL SEDATIVES
  // ════════════════════════════════════════════════════════════
  {
    id: "glycopyrrolate",
    name: "Glycopyrrolate",
    genericName: "Robinul",
    category: "other",
    indications: ["Secretions reduction prior to ketamine", "NMBD reversal adjunct (with neostigmine)", "Excessive drooling", "Bradycardia prophylaxis"],
    doses: [
      { min: 4, max: 10, unit: "mcg/kg", perKg: true, route: "IV", maxDose: "200 mcg", maxSingleDose_num: 200, frequency: "Single IV dose before ketamine (HL antisecretory IM/IV TID-QID PRN)", label: "Pre-ketamine / antisecretory — infant/child/adolescent 1 mo and over (HL child figure)", minAgeMonths: 1, notes: "HL respiratory antisecretory IM/IV child 0.004-0.01 mg/kg/dose TID-QID, max 0.2 mg/dose or 0.8 mg/24 hr (Harriet Lane 24e p.1021). Give 2-3 min before ketamine to prevent excessive secretions; preferred over atropine (no CNS effects). The 200 mcg cap belongs to THIS antisecretory row, not to reversal.", adultMaxDose_num: 200 },
      { value: 10, unit: "mcg/kg", perKg: true, route: "IV", maxDose: "1000 mcg", maxSingleDose_num: 1000, frequency: "Single IV dose with neostigmine (repeat only with repeat neostigmine, anaesthesia advice)", label: "With neostigmine (NMBD reversal) — infant/child/adolescent 1 mo and over (HL child/adult)", minAgeMonths: 1, notes: "HL reversal is ratio-based: glycopyrrolate 0.2 mg IV for every 1 mg neostigmine (Harriet Lane 24e p.1021-1022), so 10 mcg/kg pairs with neostigmine 50 mcg/kg; if neostigmine 70 mcg/kg is used the ratio gives glycopyrrolate 14 mcg/kg. Cap is DERIVED from the pairing: neostigmine reversal max 5 mg/dose (p.1126) x 0.2 = glycopyrrolate max 1 mg (1000 mcg) at the maximum pairing - there is no 200 mcg reversal cap. Give simultaneously with neostigmine." },
    ],
    monitoring: ["Heart rate (watch for tachycardia)", "Secretions", "BP"],
    formulations: ["200 mcg/mL (0.2 mg/mL) injection"],
    reference: "Harriet Lane 24e Ch.31, p.1021 (Glycopyrrolate monograph)",
  },

  // ════════════════════════════════════════════════════════════
  //  ADDITIONAL ANTIBIOTICS
  // ════════════════════════════════════════════════════════════
  {
    id: "ceftazidime",
    name: "Ceftazidime",
    category: "antibiotic",
    indications: ["Pseudomonas aeruginosa infections", "Hospital-acquired pneumonia", "Febrile neutropenia", "Gram-negative sepsis"],
    doses: [
      { value: 50, unit: "mg/kg/dose", perKg: true, route: "IV over 30 min", maxDose: "2000 mg", frequency: "Every 8 hr", label: "Standard dose — infant over 1 mo / child / adolescent (HL; neonatal PNA-banded)", minAgeMonths: 1, minAgeExclusive: true, notes: "For CNS infection: 50 mg/kg q8h (max 6 g/day); consider extended infusion (EI) for resistant organisms", adultMaxDose_num: 2000 },
    ],
    warnings: ["NOT active against MRSA or Enterococcus", "Consider combination therapy for confirmed Pseudomonas sepsis", "Extended infusion (over 3–4 hr) may improve pharmacodynamic target attainment for resistant strains"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "30–50 mL/min/1.73m²", adjustment: "Reduce to 25–50 mg/kg/dose every 12 hr" },
      { gfr: "10–30 mL/min/1.73m²", adjustment: "Reduce to 25 mg/kg/dose every 12–24 hr" },
      { gfr: "< 10 mL/min/1.73m²", adjustment: "Reduce to 25 mg/kg/dose every 24–48 hr; supplement post-dialysis" },
    ],
    monitoring: ["Renal function (creatinine, BUN)", "Signs of infection resolution", "Drug levels if augmented dosing"],
    formulations: ["500 mg and 2 g vials for injection"],
    reference: "Harriet Lane 24e Ch.31, p.915 (Ceftazidime monograph)",
  },

  // ════════════════════════════════════════════════════════════
  //  ANTICOAGULATION
  // ════════════════════════════════════════════════════════════
  {
    id: "heparin",
    name: "Heparin (Unfractionated)",
    category: "cardiovascular",
    highAlert: true,
    indications: ["Deep vein thrombosis (DVT) treatment", "Pulmonary embolism", "ECMO / CPB anticoagulation", "Central line flush (prophylaxis)", "Antiphospholipid syndrome"],
    doses: [
      { value: 75, unit: "units/kg", perKg: true, route: "IV bolus over 10 min", frequency: "Single IV loading dose, then continuous infusion (aPTT 4 hr after loading; omit loading if stroke or significant bleeding risk)", maxDose: "8000 units", label: "Loading dose (therapeutic) — neonate/infant/child, all ages (HL)", maxSingleDose_num: 8000, notes: "Followed immediately by maintenance infusion; adjust based on APTT/Anti-Xa. HL: do not give loading dose with stroke or significant bleeding risk; obtain aPTT 4 hr after loading (p.1026)." },
      { value: 28, unit: "units/kg/hr", perKg: true, route: "IV infusion", frequency: "Continuous IV infusion, titrate to aPTT/anti-Xa", label: "Maintenance — neonate/infant under 1 yr (HL neonate and infant under 1 yr)", notes: "Infants under 1 year: start 28 units/kg/hr; titrate to target APTT 60–85 sec or Anti-Xa 0.3–0.7 units/mL" , maxAgeMonths: 12, maxAgeExclusive: true },
      { value: 20, unit: "units/kg/hr", perKg: true, route: "IV infusion", frequency: "Continuous IV infusion, titrate to aPTT/anti-Xa", maxDose: "1650 units/hr", maxSingleDose_num: 1650, label: "Maintenance — child 1 yr and over, initial rate (HL 1-18 yr; max initial 1650 units/hr)", notes: "HL child 1-18 yr: initial 20 units/kg/hr, MAXIMUM INITIAL rate 1650 units/hr (p.1026) — the calculator caps the initial rate there; higher rates only on specialist/haematology advice after aPTT/anti-Xa. Titrate to anti-Xa 0.3-0.7 units/mL (aPTT target reagent-specific)." , minAgeMonths: 12 },
      { min: 0.5, max: 1, unit: "units/mL in line fluid", perKg: false, route: "In TPN / arterial-line fluid", frequency: "Continuous in line fluid (concentration, not a per-kg rate) — not calculated", calculable: false, doseBasis: "non-calculable", label: "Line patency concentration — neonate/infant/child/adolescent, all ages (HL 0.5-1 units/mL in TPN/arterial-line fluid; NOT units/kg/hr, not calculated)", notes: "HL heparin flush (p.1026): For TPN via a central line, and for arterial-line fluid, the heparin concentration in the finished fluid is 0.5-1 units/mL. This is a fluid CONCENTRATION, never a units/kg/hr infusion rate. Older child/adult flush: peripheral IV 1-2 mL of 10 units/mL Q4 hr; central lines 0.5-3 mL of 10 units/mL Q24 hr and PRN; younger children need lower doses to avoid systemic heparinization. Local line protocol governs." },
    ],
    contraindications: ["Active major bleeding", "Heparin-induced thrombocytopenia (HIT)", "Severe thrombocytopenia (platelets < 20×10⁹/L)"],
    warnings: ["HIGH ALERT — double-check dose calculations; use weight-based protocol", "HIT: suspect if platelets fall > 50% after day 5–10 of therapy — stop immediately, use alternative anticoagulant", "Protamine sulfate antidote: 1 mg per 100 units heparin given in last 2 hr"],
    monitoring: ["APTT (target 60–85 sec) OR Anti-Xa level (target 0.3–0.7 units/mL)", "Platelet count every 2–3 days from day 4 onwards (HIT surveillance)", "Signs of bleeding", "Fibrinogen if clinical concern"],
    formulations: ["1000 units/mL", "5000 units/mL", "25,000 units/mL concentrates (dilute before use)"],
    renalFlag: "adjust",
    renalAdjustment: [
      { gfr: "Any", adjustment: "Primarily hepatic/reticuloendothelial clearance; monitor APTT/Anti-Xa closely in renal failure — effect may be prolonged" },
    ],
    reference: "Harriet Lane 24e Ch.31, p.1026 (HEPARIN SODIUM monograph)",
  },
  {
    id: "nitroglycerin",
    name: "Nitroglycerin (GTN)",
    genericName: "Glyceryl trinitrate",
    category: "cardiovascular",
    highAlert: true,
    indications: ["Hypertensive emergency", "Post-operative hypertension / low cardiac output (specialist)", "Acute heart failure with hypertension"],
    doses: [
 {
  "min": 0.25,
  "max": 0.5,
  "unit": "mcg/kg/min",
  "perKg": true,
  "route": "IV infusion",
  "frequency": "Continuous IV infusion, titrate to effect",
  "label": "Starting rate — infant/child 1 mo and over under 13 yr (adolescents dosed in mcg/min)",
  "maxAgeMonths": 156,
  "maxAgeExclusive": true,
  "notes": "Start 0.25-0.5 mcg/kg/min IV; increase by 0.5-1 mcg/kg/min every 3-5 min as needed. Usual 1-5 mcg/kg/min; Harriet Lane maximum 20 mcg/kg/min. Adolescents/adults are dosed in mcg/min, not mcg/kg/min — use the adolescent row.",
  "minAgeMonths": 1
 },
 {
  "min": 1,
  "max": 5,
  "unit": "mcg/kg/min",
  "perKg": true,
  "route": "IV infusion",
  "frequency": "Continuous IV infusion, titrate to effect",
  "label": "Usual range — infant/child 1 mo and over under 13 yr",
  "maxAgeMonths": 156,
  "maxAgeExclusive": true,
  "notes": "Usual effective range 1-5 mcg/kg/min. A unit starting rate above this range is local protocol only and must be prescribed explicitly — it is not the Harriet Lane starting dose.",
  "minAgeMonths": 1
 },
 {
  "value": 20,
  "unit": "mcg/kg/min",
  "perKg": true,
  "route": "IV infusion",
  "frequency": "Continuous IV infusion, titrate to effect",
  "label": "Harriet Lane maximum — infant/child 1 mo and over ceiling, not a target",
  "maxAgeMonths": 156,
  "maxAgeExclusive": true,
  "notes": "HL maximum 20 mcg/kg/min in infants/children. This is an absolute ceiling for titration in exceptional cases, never a starting or usual dose; the Infusions entry guardrail flags anything above the usual 1-5 range.",
  "minAgeMonths": 1
 },
 {
  "min": 5,
  "max": 200,
  "unit": "mcg/min",
  "perKg": false,
  "route": "IV infusion",
  "frequency": "Continuous IV infusion, titrate to effect",
  "label": "Adolescent 13 yr and over — fixed rate in mcg/min (NOT mcg/kg/min)",
  "minAgeMonths": 156,
  "doseBasis": "fixed",
  "notes": "Start 5 mcg/min IV, increase every 3-5 min by 5 mcg/min up to 20 mcg/min; if no response increase by 10-20 mcg/min every 3-5 min to a maximum of 200 mcg/min. Do not apply the infant/child mcg/kg/min rows at this age."
 }
],
    warnings: ["Hypotension — continuous BP monitoring", "Tolerance with prolonged infusion; headache common", "Contraindicated with PDE5 inhibitors (sildenafil) — severe hypotension"],
    formulations: ["5 mg/mL injection (dilute before use)", "Prediluted 100/200/400 mcg/mL infusions"],
    monitoring: ["Continuous BP and ECG", "Perfusion and urine output"],
    reference: "Harriet Lane 24e Ch.31, p.1132 (Nitroglycerin monograph)",
  },
  {
    id: "streptokinase-intrapleural",
    name: "Streptokinase (Intrapleural — Local Protocol)",
    category: "hematologic",
    highAlert: true,
    indications: ["Complicated parapneumonic effusion / empyema — intrapleural fibrinolysis (local protocol only)"],
    doses: [
      { min: 10000, max: 15000, unit: "units/kg", perKg: true, route: "Intrapleural via chest drain", frequency: "Once daily × 3 days (local protocol)", label: "Local protocol — neonate/infant under 1 year: 10,000–15,000 units/kg (unit decision 26 Dec 2026)", maxAgeMonths: 12, maxAgeExclusive: true, maxDose: "250000 units/dose", maxSingleDose_num: 250000, notes: "LOCAL PROTOCOL dose kept by unit decision. Under-1-year dose confirmed at 10,000–15,000 units/kg intrapleural by unit decision (26 Dec 2026), maximum 250,000 units/dose. Not a Harriet Lane dose. Specialist decision only." },
      { value: 20000, unit: "units/kg", perKg: true, route: "Intrapleural via chest drain", frequency: "Once daily × 3 days (local protocol)", label: "Local protocol — age 1 year and older", minAgeMonths: 12, maxDose: "250000 units/dose", maxSingleDose_num: 250000, notes: "LOCAL PROTOCOL dose kept by unit decision, within the unit sheet range 15,000–25,000 units/kg intrapleural with maximum 250,000 units/dose; the age split is local practice. Not a Harriet Lane dose. Specialist decision only." },
    ],
    warnings: ["Bleeding risk — check coagulation and drain output", "Fever/allergic reaction possible; streptokinase is antigenic", "Evidence and dosing regimens vary — confirm against current local protocol before every use"],
    formulations: ["Streptokinase vial — reconstitute per local protocol (unit practice: in 50 mL, 1 hr instil + 4 hr dwell)"],
    monitoring: ["Drain volume/character", "Haemoglobin and coagulation", "Temperature and allergic reaction"],
    reference: "unit protocol confirmed by user decision 26 Dec 2026: under 1 year 10,000–15,000 units/kg, 1 year and older 20,000 units/kg intrapleural, maximum 250,000 units/dose | No Harriet Lane 24e monograph; Nelson 22e mentions streptokinase without this intrapleural regimen",
  },
];

function doseUnitSpec(unit: string): { family: string; factor: number } | undefined {
  const match = unit.match(/(mg\s*PE|mcg|μg|µg|mic|mg|g|mEq|mmol|mL|IU|units?)/i);
  if (!match) return undefined;

  const token = match[1].toLowerCase().replace(/\s+/g, "");
  // g / mg / mcg are ONE mass family (factors relative to mg): a cap stated
  // in grams against an mg/kg row (or mcg against mg) must convert, never
  // be silently dropped (reaudit-loop4 Wrong 1). mg PE stays its own
  // family — phenytoin equivalents are not interchangeable with plain mg.
  if (token === "g") return { family: "mass", factor: 1000 };
  if (token === "mg") return { family: "mass", factor: 1 };
  if (token === "mgpe") return { family: "mgpe", factor: 1 };
  if (["mcg", "μg", "µg", "mic"].includes(token)) return { family: "mass", factor: 0.001 };
  if (token === "ml") return { family: "volume", factor: 1 };
  if (token === "meq") return { family: "meq", factor: 1 };
  if (token === "mmol") return { family: "mmol", factor: 1 };
  if (token === "iu") return { family: "iu", factor: 1 };
  if (token === "unit" || token === "units") return { family: "unit", factor: 1 };
  return undefined;
}

function convertDoseLimit(value: number, sourceUnit: string, targetUnit: string): number | undefined {
  const source = doseUnitSpec(sourceUnit);
  const target = doseUnitSpec(targetUnit);
  if (!source || !target || source.family !== target.family) return undefined;
  return value * source.factor / target.factor;
}

/**
 * Caps are structured data (maxSingleDose_num / maxDailyDose_num /
 * maxDailyDosePerKg_num / ageSpecificMaxDose / maxCumulativeDose_num).
 * Prose in notes/frequency is NEVER parsed for a cap (audit F-05/F-06:
 * trailing monograph text produced wrong ceilings). The only text read
 * here is a clean, whole-field maxDose such as "500 mg/dose" or
 * "60 mg/day" — anything garbled or multi-number is ignored as a cap.
 */
function parseCleanMaxDose(
  text: string | undefined,
  targetUnit: string
): { value: number; basis: "dose" | "day" } | undefined {
  if (!text) return undefined;
  // Clean whole-field caps, including qualified forms such as
  // "875 mg amoxicillin/dose", "320 mg TMP/day", "0.5 mg (single dose)",
  // "1000 mg/loading dose", "8000 units loading dose". A per-kg cap
  // ("6 mg/kg/dose") is NOT an absolute cap and must not parse here:
  // the qualifier group cannot consume "/kg".
  const match = text.trim().match(
    /^(?:max\.?\s*(?:dose:?\s*)?)?(\d+(?:,\d{3})*(?:\.\d+)?)\s*(mg\s*PE|mcg|μg|µg|mg|g|mEq|mL|IU|units?|mmol)(?:\s+[a-z][a-z ]*?)?\s*(?:\/\s*(dose|day|24\s*hr|loading\s*dose)|\((single\s*dose)\)|loading\s*dose|total(?:\s*\([^)]*\))?)?\s*\.?$/i
  );
  if (!match) return undefined;
  const converted = convertDoseLimit(Number(match[1].replace(/,/g, "")), match[2], targetUnit);
  if (converted === undefined || !Number.isFinite(converted) || converted <= 0) return undefined;
  return { value: converted, basis: match[3] && /day|24/i.test(match[3]) ? "day" : "dose" };
}

/**
 * Doses/day range implied by a frequency. Per-dose figure primacy
 * (reaudit-loop6 Wrong 4): a daily cap must not silently truncate a
 * stated per-dose figure below the HL dose when the daily total stays
 * within the cap at an allowed interval. Per-dose rows divide a daily
 * cap by MINIMUM doses/day (longest interval), daily-total rows
 * multiply a per-dose cap by MAXIMUM doses/day (shortest interval),
 * an explicit "max N doses/day" is honoured, and the engine warns
 * when the shortest interval would breach the daily cap.
 */
function dosesPerDayRange(
  frequency: string | undefined
): { min: number; max: number } | undefined {
  if (!frequency) return undefined;
  const f = frequency.toLowerCase();
  const maxDosesMatch = f.match(/max(?:imum)?\.?\s*(\d+)\s*doses?\s*(?:\/|per\s*)?day/);
  const maxDoses = maxDosesMatch ? Number(maxDosesMatch[1]) : undefined;
  const q =
    f.match(/q\s?(\d+)(?:\s*[-\u2013]\s*(\d+))?\s*(?:h|hr)/) ??
    f.match(/every\s+(\d+)(?:\s*[-\u2013]\s*(\d+))?\s*(?:h|hr|hours)/);
  let range: { min: number; max: number } | undefined;
  // Range frequencies (reaudit-loop7-1): "once or twice daily" is
  // {1,2} not {2,2}; "two to three times daily" is {2,3} not {3,3};
  // numeric "2-3 times daily" / "3-4 times daily" likewise.
  const wordNum: Record<string, number> = { once: 1, twice: 2, two: 2, three: 3, four: 4, five: 5 };
  const rangeFreq =
    f.match(/(once|twice|two|three|four|five)\s+(?:or|to|[-\u2013])\s*(once|twice|two|three|four|five)\s*(?:times\s*)?(?:daily|a day)?/) ??
    f.match(/(\d+)\s*[-\u2013]\s*(\d+)\s*times\s*daily/) ??
    f.match(/(\d+)\s*times\s*daily/);
  if (rangeFreq && !q) {
    const lo = wordNum[rangeFreq[1]] ?? Number(rangeFreq[1]);
    const hi = rangeFreq[2] ? (wordNum[rangeFreq[2]] ?? Number(rangeFreq[2])) : lo;
    if (lo > 0 && hi >= lo) range = { min: lo, max: hi };
  }
  if (range) {
    // range frequency already resolved above
  } else if (q) {
    const shortest = Number(q[1]);
    const longest = q[2] ? Number(q[2]) : shortest;
    range = { min: 24 / longest, max: 24 / shortest };
  } else if (/four times|qid|qds/.test(f)) range = { min: 4, max: 4 };
  else if (/three times|tid|tds/.test(f)) range = { min: 3, max: 3 };
  else if (/twice|bid/.test(f)) range = { min: 2, max: 2 };
  else if (/once daily|once a day|q24/.test(f)) range = { min: 1, max: 1 };
  if (!range) return maxDoses ? { min: 1, max: maxDoses } : undefined;
  if (maxDoses) range = { min: Math.min(range.min, maxDoses), max: Math.min(range.max, maxDoses) };
  // PRN is a minimum interval, not a scheduled count
  // (reaudit-loop16-1 Misleading 5): a PRN per-dose figure may
  // be given once, so the daily cap must not be divided by the
  // scheduled minimum doses/day and collapse the HL headline
  // (haloperidol 2-5 mg Q4-8 hr PRN, max 6 mg/day, displayed
  // as "2 mg/dose"). Minimum is 1; the shortest-interval
  // maximum still drives the interval warning.
  if (/\bprn\b/.test(f)) range = { min: 1, max: range.max };
  return range;
}

function formatDoseNumber(value: number): string {
  // Small nonzero doses (e.g. vasopressin 0.00015 units/min at 0.5 kg)
  // must never round to a displayed "0" (reaudit-loop4 Misleading 4):
  // below 1, keep 3 significant figures instead of 3 decimal places.
  if (value !== 0 && Math.abs(value) < 1) return String(Number(value.toPrecision(3)));
  return String(Number(value.toFixed(3)));
}

function hasValidAge(ageMonths: number | undefined): ageMonths is number {
  return ageMonths !== undefined && Number.isFinite(ageMonths) && ageMonths >= 0 && ageMonths <= 216;
}

function isInAgeBand(
  ageMonths: number,
  band: Pick<AgeSpecificDoseLimit, "minAgeMonths" | "maxAgeMonths" | "minAgeExclusive" | "maxAgeExclusive">
): boolean {
  if (band.minAgeMonths !== undefined) {
    if (band.minAgeExclusive ? ageMonths <= band.minAgeMonths : ageMonths < band.minAgeMonths) return false;
  }
  if (band.maxAgeMonths !== undefined) {
    if (band.maxAgeExclusive ? ageMonths >= band.maxAgeMonths : ageMonths > band.maxAgeMonths) return false;
  }
  return true;
}

function normalizeFluid(fluid: string): string {
  const normalized = fluid.trim().toUpperCase().replace(/\s+/g, "");
  if (["D10", "D10W", "DEXTROSE10%", "DEXTROSE10%W"].includes(normalized)) return "D10W";
  if (["D5", "D5W", "DEXTROSE5%", "DEXTROSE5%W"].includes(normalized)) return "D5W";
  if (["NS", "0.9%NACL", "NACL0.9%", "NORMALSALINE", "SODIUMCHLORIDE0.9%"].includes(normalized)) return "NS";
  return normalized;
}

export function getDoseCompatibility(
  doseRange: DoseRange,
  ageMonths: number | undefined,
  fluid: string | undefined
): { status: CompatibilityStatus; message: string } {
  if (!hasValidAge(ageMonths)) {
    return { status: "unknown", message: "Enter a valid patient age to check compatibility." };
  }
  if (!fluid?.trim()) {
    return { status: "unknown", message: "Select a carrier fluid to check compatibility." };
  }

  const matchingRule = (doseRange.compatibilityRules ?? []).find(
    (rule) =>
      normalizeFluid(rule.fluid) === normalizeFluid(fluid) &&
      isInAgeBand(ageMonths, rule)
  );
  if (!matchingRule) {
    return {
      status: "unknown",
      message: "No compatibility rule is recorded for this age and fluid. Verify before administration.",
    };
  }
  return {
    status: matchingRule.status,
    message:
      matchingRule.guidance ??
      (matchingRule.status === "compatible"
        ? "Listed as compatible for this patient age."
        : "Listed as incompatible for this patient age."),
  };
}

function formatAgeBoundary(months: number): string {
  if (months >= 12 && months % 12 === 0) {
    const years = months / 12;
    return `${years} ${years === 1 ? "year" : "years"}`;
  }
  return `${months} ${months === 1 ? "month" : "months"}`;
}

export function getDoseAgeRestrictionLabel(doseRange: DoseRange): string | undefined {
  const restrictions: string[] = [];
  if (doseRange.minAgeMonths !== undefined) {
    restrictions.push(
      `${doseRange.minAgeExclusive ? "older than" : "at least"} ${formatAgeBoundary(doseRange.minAgeMonths)}`
    );
  }
  if (doseRange.maxAgeMonths !== undefined) {
    restrictions.push(
      `${doseRange.maxAgeExclusive ? "younger than" : "up to"} ${formatAgeBoundary(doseRange.maxAgeMonths)}`
    );
  }
  return restrictions.length > 0 ? `Age: ${restrictions.join(" and ")}` : undefined;
}

export function calculateDose(
  doseRange: DoseRange,
  weightKg: number,
  ageMonths?: number,
  fluid?: string
): {
  dose: string;
  range: string;
  exceedsAdultMax?: boolean;
  adultMaxLabel?: string;
  ageWarning?: string;
  compatibilityStatus?: CompatibilityStatus;
  compatibilityMessage?: string;
  /** Numeric cap applied to this calculation (same unit as the dose), if any. */
  doseCap?: number;
  doseCapUnit?: string;
  /** True when the calculated dose is at/above 90% of the cap but not over it. Display-only — never changes the dose. */
  nearCap?: boolean;
} {
  // A parenthetical per-kg volume in the unit (e.g. calcium chloride
  // "mg/kg (0.2 mL/kg of 10%)") is a PER-KG figure: stripping "/kg"
  // alone left it reading as the total volume for any weight
  // (4 kg showed "80 mg (0.2 mL of 10%)"; correct total is 0.8 mL).
  // Strip it from the unit and re-attach it in finish() scaled from
  // the final (capped) dose, so the volume always matches the mg.
  const volumeMatch = doseRange.unit.match(/\(\s*([\d.]+)\s*mL\/kg([^)]*)\)/i);
  const volumePerUnitDose =
    volumeMatch && doseRange.value && doseRange.value > 0
      ? Number(volumeMatch[1]) / doseRange.value
      : undefined;
  const unitStr = doseRange.unit
    .replace(volumeMatch?.[0] ?? "", "")
    .replace(/\/kg/g, "")
    .replace(/kg/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const isDaily = doseRange.doseBasis === "per-day" || /\/day|\/24/.test(doseRange.unit);
  const basisLabel = isDaily ? " (daily total — NOT a single dose)" : "";

  // Invalid age supplied (negative/NaN/implausible) is rejected, never ignored.
  if (ageMonths !== undefined && !hasValidAge(ageMonths)) {
    return { dose: "—", range: "Enter a valid age (0–18 years)", ageWarning: "Age is invalid. Enter age in months between 0 and 216." };
  }
  const ageRestrictionLabel = getDoseAgeRestrictionLabel(doseRange);
  if (ageRestrictionLabel && !hasValidAge(ageMonths)) {
    return {
      dose: "—",
      range: "Age required",
      ageWarning: `Enter a valid age to check this dose restriction (${ageRestrictionLabel.replace(/^Age: /, "")}).`,
    };
  }
  if (ageRestrictionLabel && hasValidAge(ageMonths) && !isInAgeBand(ageMonths, doseRange)) {
    return {
      dose: "—",
      range: "Outside recommended age range",
      ageWarning: `Not recommended for this age. ${ageRestrictionLabel}.`,
    };
  }

  // Weight-band gate: adult fixed doses / population rows must never
  // calculate outside their stated weight band (reaudit W-3/W-5).
  if (doseRange.minWeightKg !== undefined || doseRange.maxWeightKg !== undefined) {
    const band = [
      doseRange.minWeightKg !== undefined ? `${doseRange.minWeightExclusive ? "over" : "at least"} ${doseRange.minWeightKg} kg` : null,
      doseRange.maxWeightKg !== undefined ? `${doseRange.maxWeightExclusive ? "under" : "up to"} ${doseRange.maxWeightKg} kg` : null,
    ].filter(Boolean).join(" and ");
    if (!Number.isFinite(weightKg) || weightKg <= 0) {
      return { dose: "—", range: "Weight required", ageWarning: `Enter a valid weight to check this dose restriction (${band}).` };
    }
    const belowMin = doseRange.minWeightKg !== undefined &&
      (doseRange.minWeightExclusive ? weightKg <= doseRange.minWeightKg : weightKg < doseRange.minWeightKg);
    const aboveMax = doseRange.maxWeightKg !== undefined &&
      (doseRange.maxWeightExclusive ? weightKg >= doseRange.maxWeightKg : weightKg > doseRange.maxWeightKg);
    if (belowMin || aboveMax) {
      return { dose: "—", range: "Outside recommended weight range", ageWarning: `Not recommended at this weight. Weight: ${band}.` };
    }
  }

  // BSA / weight-band / table regimens are not calculated from weight.
  if (doseRange.calculable === false || doseRange.doseBasis === "bsa" || doseRange.doseBasis === "non-calculable") {
    return {
      dose: "See notes",
      range: doseRange.doseBasis === "bsa" ? "(BSA-based — calculate from body surface area)" : "(non-calculable — see notes)",
    };
  }

  // Compatibility is advisory only — it must never hide the dose.
  let compatibilityStatus: CompatibilityStatus | undefined;
  let compatibilityMessage: string | undefined;
  if (doseRange.compatibilityRules?.length) {
    const compatibility = getDoseCompatibility(doseRange, ageMonths, fluid);
    compatibilityStatus = compatibility.status;
    compatibilityMessage = compatibility.message;
    if (!fluid?.trim()) {
      const rules = doseRange.compatibilityRules;
      if (rules.every((rule) => rule.status === "compatible")) {
        compatibilityStatus = "compatible";
        const bandRule = hasValidAge(ageMonths)
          ? rules.find((rule) => rule.guidance && isInAgeBand(ageMonths, rule))
          : undefined;
        const baseRule = rules
          .filter((rule) => rule.guidance)
          .sort((a, b) => (a.guidance?.length ?? 0) - (b.guidance?.length ?? 0))[0];
        compatibilityMessage = bandRule?.guidance ?? baseRule?.guidance ?? compatibility.message;
      }
    }
  }

  // ---- structured caps with explicit basis ----
  const cleanCap = parseCleanMaxDose(doseRange.maxDose, unitStr);
  const ageLimits = doseRange.ageSpecificMaxDose ?? [];
  const selectedAgeLimit = hasValidAge(ageMonths)
    ? ageLimits.find((limit) => isInAgeBand(ageMonths, limit))
    : undefined;
  const fallbackAgeLimit =
    ageLimits.length > 0 ? [...ageLimits].sort((a, b) => a.maxDose - b.maxDose)[0] : undefined;
  const ageLimit = selectedAgeLimit ?? fallbackAgeLimit;
  const ageWarning =
    ageLimits.length > 0 && !selectedAgeLimit && fallbackAgeLimit
      ? hasValidAge(ageMonths)
        ? `No age-specific limit matches this age. The lowest listed cap (${formatDoseNumber(fallbackAgeLimit.maxDose)} ${unitStr}, ${fallbackAgeLimit.label}) is applied; verify before administration.`
        : `Age is missing or invalid. The lowest listed cap (${formatDoseNumber(fallbackAgeLimit.maxDose)} ${unitStr}, ${fallbackAgeLimit.label}) is applied; confirm the patient's age before administration.`
      : undefined;

  const perDayRange = dosesPerDayRange(doseRange.frequency);
  const singleCaps: number[] = [];
  const dailyCaps: number[] = [];
  if (doseRange.maxSingleDose_num !== undefined) singleCaps.push(doseRange.maxSingleDose_num);
  if (doseRange.adultMaxDose_num !== undefined) {
    // adultMaxDose_num is a per-dose cap unless this row is a daily total.
    (isDaily ? dailyCaps : singleCaps).push(doseRange.adultMaxDose_num);
  }
  if (ageLimit) singleCaps.push(ageLimit.maxDose);
  if (doseRange.maxDailyDose_num !== undefined) dailyCaps.push(doseRange.maxDailyDose_num);
  if (doseRange.maxDailyDosePerKg_num !== undefined && Number.isFinite(weightKg) && weightKg > 0) {
    dailyCaps.push(doseRange.maxDailyDosePerKg_num * weightKg);
  }
  if (cleanCap) (cleanCap.basis === "day" ? dailyCaps : singleCaps).push(cleanCap.value);

  let doseCap: number | undefined;
  if (isDaily) {
    const caps = [...dailyCaps];
    // A per-dose cap bounds the daily total only via the stated frequency.
    if (perDayRange && singleCaps.length) caps.push(Math.min(...singleCaps) * perDayRange.max);
    doseCap = caps.length ? Math.min(...caps) : undefined;
  } else {
    const caps = [...singleCaps];
    // A daily cap bounds a single dose via frequency when known; otherwise
    // a single dose can never exceed the whole daily maximum.
    if (dailyCaps.length) caps.push(Math.min(...dailyCaps) / (perDayRange && perDayRange.min > 1 ? perDayRange.min : 1));
    doseCap = caps.length ? Math.min(...caps) : undefined;
  }
  if (doseCap !== undefined && (!Number.isFinite(doseCap) || doseCap <= 0)) doseCap = undefined;
  // Interval warning ONLY when the displayed per-dose hi at the
  // shortest interval truly exceeds the daily cap (reaudit-loop7-1
  // Misleading 1: unconditional warning fired 17 false vs 15 true).
  // Mirror warning (reaudit-loop8-1 Misleading 1): a daily-total row
  // divided at the LONGEST interval must not silently exceed the
  // per-dose cap either — warn with the same arithmetic, both bases.
  const intervalWarningFor = (hiDisplayed: number) => {
    if (!perDayRange || perDayRange.max <= perDayRange.min) return undefined;
    if (!isDaily && dailyCaps.length && hiDisplayed * perDayRange.max > Math.min(...dailyCaps) + 1e-9)
      return `Interval-dependent daily maximum ${formatDoseNumber(Math.min(...dailyCaps))} ${unitStr.replace(/\/dose$/, "")}/day: at the shortest interval (${perDayRange.max} doses/day) this per-dose figure would exceed it — use a longer interval or fewer doses/day.`;
    if (isDaily && singleCaps.length && hiDisplayed / perDayRange.min > Math.min(...singleCaps) + 1e-9)
      return `Interval-dependent per-dose maximum ${formatDoseNumber(Math.min(...singleCaps))} ${unitStr.replace(/\/day$/, "")}/dose: at the longest interval (${perDayRange.min} doses/day) this daily total would exceed it per dose — use a shorter interval/more doses per day or a lower daily total.`;
    return undefined;
  };
  const floor = doseRange.minSingleDose_num;

  const applyLimits = (raw: number) => {
    let value = raw;
    let exceeded = false;
    if (doseCap !== undefined && value > doseCap) { value = doseCap; exceeded = true; }
    if (floor !== undefined && value < floor) value = floor;
    return { value, exceeded };
  };
  const capMessage = (exceeded: boolean, hiDisplayed: number) => {
    const intervalWarning = intervalWarningFor(hiDisplayed);
    return exceeded && doseCap !== undefined
      ? `Maximum dose reached — capped at ${formatDoseNumber(doseCap)} ${unitStr}${isDaily && !/\/day/.test(unitStr) ? " per day" : ""}. Verify the prescribed interval and daily total.${doseRange.maxCumulativeDose_num !== undefined ? ` Cumulative maximum ${formatDoseNumber(doseRange.maxCumulativeDose_num)} ${unitStr} total.` : ""}${intervalWarning ? ` ${intervalWarning}` : ""}`
      : doseRange.maxCumulativeDose_num !== undefined
        ? `Cumulative maximum ${formatDoseNumber(doseRange.maxCumulativeDose_num)} ${unitStr} total — not a per-dose cap.${intervalWarning ? ` ${intervalWarning}` : ""}`
        : intervalWarning;
  };

  const finish = (lo: number, hi: number, rangeText: string) => {
    const rLo = applyLimits(lo);
    const rHi = applyLimits(hi);
    const exceeded = rHi.exceeded || rLo.exceeded;
    // A capped value is displayed truncated, never rounded up past
    // the cap (8000/3 = 2666.667 displayed x3 = 8000.001 > cap).
    const fmtVal = (v: number, wasCapped: boolean) =>
      wasCapped && v >= 1 ? String(Math.floor(v * 1000) / 1000) : formatDoseNumber(v);
    const volumeText =
      volumePerUnitDose !== undefined && volumeMatch
        ? rLo.value === rHi.value
          ? ` (${formatDoseNumber(rHi.value * volumePerUnitDose)} mL${volumeMatch[2]})`
          : ` (${formatDoseNumber(rLo.value * volumePerUnitDose)} – ${formatDoseNumber(rHi.value * volumePerUnitDose)} mL${volumeMatch[2]})`
        : "";
    const doseText =
      (rLo.value === rHi.value
        ? `${fmtVal(rHi.value, rHi.exceeded)} ${unitStr}`
        : `${fmtVal(rLo.value, rLo.exceeded)} – ${fmtVal(rHi.value, rHi.exceeded)} ${unitStr}`) +
      volumeText;
    return {
      dose: doseText,
      range: rangeText + basisLabel,
      exceedsAdultMax: exceeded,
      adultMaxLabel: capMessage(exceeded, rHi.value),
      ageWarning,
      compatibilityStatus,
      compatibilityMessage,
      doseCap,
      doseCapUnit: doseCap !== undefined ? unitStr : undefined,
      nearCap:
        !exceeded && doseCap !== undefined && rHi.value >= doseCap * 0.9 ? true : undefined,
    };
  };

  if (!doseRange.perKg) {
    // A fixed (often adult) dose must not display with no/invalid weight:
    // the weight is what lets the clinician see it does not fit this child.
    if (!Number.isFinite(weightKg) || weightKg < 0.5 || weightKg > 150) {
      return { dose: "—", range: "Enter a valid positive weight" };
    }
    if (doseRange.value === undefined && doseRange.min === undefined && doseRange.max === undefined) {
      return { dose: "See notes", range: "(non-numeric dose — see notes)" };
    }
    // A distinct min/max range wins over a stale `value`
    // (reaudit-loop7-1 Misleading 2: value+min/max collapsed range).
    const hasRange = doseRange.min !== undefined && doseRange.max !== undefined && doseRange.min !== doseRange.max;
    const lo = hasRange ? doseRange.min! : doseRange.value ?? doseRange.min ?? 0;
    const hi = hasRange ? doseRange.max! : doseRange.value ?? doseRange.max ?? lo;
    if (!(lo > 0) || !(hi > 0)) return { dose: "—", range: "Invalid dose data — do not use" };
    return finish(lo, hi, "(fixed dose)");
  }

  if (!Number.isFinite(weightKg) || weightKg < 0.5 || weightKg > 150) {
    return { dose: "—", range: "Enter a valid positive weight" };
  }
  if (doseRange.min !== undefined && doseRange.max !== undefined && doseRange.min !== doseRange.max) {
    if (!(doseRange.min > 0) || !(doseRange.max >= doseRange.min)) {
      return { dose: "—", range: "Invalid dose data — do not use" };
    }
    return finish(
      doseRange.min * weightKg,
      doseRange.max * weightKg,
      `(${formatDoseNumber(doseRange.min)} – ${formatDoseNumber(doseRange.max)} ${doseRange.unit})`
    );
  }
  if (doseRange.value !== undefined) {
    if (!(doseRange.value > 0)) return { dose: "—", range: "Invalid dose data — do not use" };
    const raw = doseRange.value * weightKg;
    return finish(raw, raw, `(${formatDoseNumber(doseRange.value)} ${doseRange.unit})`);
  }
  if (doseRange.min !== undefined && doseRange.max !== undefined) {
    if (!(doseRange.min > 0) || !(doseRange.max >= doseRange.min)) {
      return { dose: "—", range: "Invalid dose data — do not use" };
    }
    return finish(
      doseRange.min * weightKg,
      doseRange.max * weightKg,
      `(${formatDoseNumber(doseRange.min)} – ${formatDoseNumber(doseRange.max)} ${doseRange.unit})`
    );
  }
  return { dose: "—", range: "—" };
}
