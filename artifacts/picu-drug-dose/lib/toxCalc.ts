/**
 * Toxicology & Antidotes — pure dose-computation layer.
 *
 * Every function computes from a per-kg (or fixed) value traceable to a
 * named source recorded in the Toxicology report
 * (~/workspace/peadscal-v14-batch/TOXICOLOGY-REPORT.md): the app's own
 * formulary (constants/drugs.ts / constants/formularyConverted.ts) first,
 * then the published source named in each screen entry's reference line.
 * No function in this file may carry a dose that lacks such a source.
 */

const r0 = (n: number) => +n.toFixed(0);
const r1 = (n: number) => +n.toFixed(1);
const r2 = (n: number) => +n.toFixed(2);
const r3 = (n: number) => +n.toFixed(3);

/** N-Acetylcysteine IV 3-bag regimen — fx-n-acetylcysteine-iv (Harriet Lane 24e):
 *  150 / 50 / 100 mg/kg; diluent 3 / 7 / 14 mL/kg of D5W. Total 300 mg/kg / 21 hr. */
export function nacRegimen(wt: number) {
  return {
    p1: r0(150 * wt), p2: r0(50 * wt), p3: r0(100 * wt),
    vol1: r0(3 * wt), vol2: r0(7 * wt), vol3: r0(14 * wt),
    total: r0(300 * wt),
  };
}

/** Naloxone — verified 2026-12-10 against PALS (2020 + 2025 Part 10),
 *  the Harriet Lane resuscitation-medications table, and Nelson-aligned
 *  paediatric monographs (see EMERGENCY-FIX-REPORT.md addendum):
 *  FULL reversal (opioid overdose) = 0.1 mg/kg, max 2 mg/dose — the headline
 *  `bolus`. The old headline 0.01 mg/kg is only the TITRATION dose for
 *  respiratory depression from THERAPEUTIC opioids — returned separately as
 *  `titrationBolus`, clearly labelled, matching the formulary dataset.
 *  Infusion 0.005–0.02 mg/kg/hr retained from the formulary dataset (inside
 *  the PALS maintenance range 0.002–0.16 mg/kg/hr), returned as a TOTAL
 *  mg/hr range (the per-kg range is shown as text — never mix the two). */
export function naloxoneDose(wt: number) {
  return {
    bolus: Math.min(r2(0.1 * wt), 2),
    titrationBolus: Math.min(r2(0.01 * wt), 2),
    infusionLowMgHr: r3(0.005 * wt),
    infusionHighMgHr: r3(0.02 * wt),
  };
}

/** Flumazenil — drugs.ts "flumazenil" (Harriet Lane 24e):
 *  0.01 mg/kg, max 0.2 mg/dose, 1 mg total. */
export function flumazenilDose(wt: number) {
  return Math.min(r2(0.01 * wt), 0.2);
}

/** Physostigmine — fx-physostigmine-salicylate (Harriet Lane 24e):
 *  0.02 mg/kg/dose (max 0.5 mg/dose) IV/IM, repeat q5–10 min, max total 2 mg. */
export function physostigmineDose(wt: number) {
  return Math.min(r2(0.02 * wt), 0.5);
}

/** Activated charcoal — StatPearls, Activated Charcoal (NCBI):
 *  1 g/kg single dose; children 2–12 yr age band 25–50 g → screen cap 50 g. */
export function charcoalDose(wt: number) {
  return Math.min(r0(1 * wt), 50);
}

/** Atropine for organophosphate poisoning — drugs.ts "atropine" OP dose entry
 *  (PALS 2025 | Harriet Lane 24e): range 0.02–0.05 mg/kg, max 2 mg/dose,
 *  repeat q5–10 min until secretions dry. Screen computes the 0.05 mg/kg
 *  starting dose used by the tab. */
export function atropineOpDose(wt: number) {
  return Math.min(r2(0.05 * wt), 2);
}

/** Pralidoxime — fx-pralidoxime-chloride-atropine (Harriet Lane 24e):
 *  IV 20–50 mg/kg/dose (max 2000 mg); infusion after load 10–20 mg/kg/hr
 *  (max 500 mg/hr); IM if no IV: <40 kg 15 mg/kg. */
export function pralidoximeDose(wt: number) {
  return {
    loadLow: r0(20 * wt),
    loadHigh: Math.min(r0(50 * wt), 2000),
    infLowMgHr: r0(10 * wt),
    infHighMgHr: Math.min(r0(20 * wt), 500),
    imDose: wt < 40 ? r0(15 * wt) : null,
  };
}

/** Calcium gluconate 10% — drugs.ts "calcium-gluconate" (Harriet Lane 24e):
 *  100–200 mg/kg IV over 5–10 min, max 2000 mg. 10% = 100 mg/mL, so mg/100 = mL. */
export function calciumGluconateDose(wt: number) {
  return {
    lowMg: Math.min(r0(100 * wt), 2000),
    highMg: Math.min(r0(200 * wt), 2000),
    lowMl: r1(Math.min(100 * wt, 2000) / 100),
    highMl: r1(Math.min(200 * wt, 2000) / 100),
  };
}

/** Calcium chloride 10% — drugs.ts "calcium-chloride" (Harriet Lane 24e | PALS 2025):
 *  20 mg/kg = 0.2 mL/kg, central line only, max 1000 mg. */
export function calciumChlorideDose(wt: number) {
  return { mg: Math.min(r0(20 * wt), 1000), ml: r1(0.2 * wt) };
}

/** Glucagon for beta-blocker overdose — Poisoning & Drug Overdose, 8e
 *  (AccessMedicine): children 0.05–0.15 mg/kg IV over 1–2 min, repeat
 *  q3–5 min; infusion 0.05–0.1 mg/kg/hr. NO paediatric cap is stated in
 *  that source — none is applied here. */
export function glucagonDose(wt: number) {
  return {
    low: r2(0.05 * wt), high: r2(0.15 * wt),
    infLowMgHr: r2(0.05 * wt), infHighMgHr: r2(0.1 * wt),
  };
}

/** High-dose insulin therapy — Engebretsen et al., Clin Toxicol 2011
 *  (PubMed) + HIET protocol review (PMC 2022): bolus 1 unit/kg IV;
 *  infusion 1–10 units/kg/hr. Weight-based protocol — not paediatric-
 *  trial-derived (flagged on screen). */
export function hdieDose(wt: number) {
  return { bolusUnits: r1(1 * wt), infLowUnitsHr: r1(1 * wt), infHighUnitsHr: r1(10 * wt) };
}

/** Sodium bicarbonate — drugs.ts "sodium-bicarbonate" (Harriet Lane 24e):
 *  1 mEq/kg, max 50 mEq; StatPearls, Tricyclic Antidepressant Toxicity
 *  (NCBI) gives the same 1 mEq/kg bolus for TCA with target pH 7.50–7.55. */
export function bicarbonateDose(wt: number) {
  return { bolus: Math.min(r1(1 * wt), 50) };
}

/** Lipid emulsion 20% — StatPearls, Local Anesthetic Toxicity (NCBI):
 *  bolus 1.5 mL/kg over 2–3 min, infusion 0.25 mL/kg/min, max total ~12 mL/kg. */
export function intralipidDose(wt: number) {
  return { bolusMl: r1(1.5 * wt), infusionMlMin: r2(0.25 * wt), maxMl: r0(12 * wt) };
}

/** Hydroxocobalamin — drugs.ts "hydroxocobalamin" (FDA Cyanokit | Harriet Lane 24e):
 *  70 mg/kg IV over 15 min, max 5 g. */
export function hydroxocobalaminDose(wt: number) {
  return Math.min(r0(70 * wt), 5000);
}

/** Sodium thiosulfate — drugs.ts "sodium-thiosulfate" (Harriet Lane 24e):
 *  250 mg/kg IV, max 12.5 g. 25% solution = 250 mg/mL, so 250 mg/kg = 1 mL/kg,
 *  max 50 mL. (Corroborated by the FDA sodium nitrite label's paired dosing.) */
export function thiosulfateDose(wt: number) {
  return { mg: Math.min(r0(250 * wt), 12500), ml: Math.min(r1(1 * wt), 50) };
}

/** Sodium nitrite 3% — FDA label, Sodium Nitrite Injection (DailyMed):
 *  children 0.2 mL/kg (6 mg/kg) IV at 2.5–5 mL/min, max 10 mL (300 mg);
 *  repeat at half dose if signs reappear; reduce in anaemia. */
export function sodiumNitriteDose(wt: number) {
  return { ml: Math.min(r1(0.2 * wt), 10), mg: Math.min(r0(6 * wt), 300) };
}

/** Digoxin immune Fab — FDA DigiFab label (DailyMed):
 *  vials = (serum digoxin ng/mL × weight kg) / 100; each vial 40 mg,
 *  binds ~0.5 mg digoxin. */
export function digoxinFabDose(levelNgMl: number, wt: number) {
  const vials = levelNgMl > 0 && wt > 0 ? Math.ceil((levelNgMl * wt) / 100) : 0;
  return { vials, mg: vials * 40 };
}

/** Fomepizole — fx-fomepizole (Harriet Lane 24e): load 15 mg/kg, maintenance
 *  10 mg/kg q12h × 4, then 15 mg/kg q12h. The formulary states NO absolute cap. */
export function fomepizoleDose(wt: number) {
  return { load: r0(15 * wt), maint: r0(10 * wt), maintLate: r0(15 * wt) };
}

/** Ethanol for toxic alcohols — StatPearls, Ethanol (NCBI) paediatric dosing
 *  + CDC/ATSDR Methanol Toxicity (target level 100–150 mg/dL):
 *  10% IV load 8–10 mL/kg (max 200 mL), maintenance 0.83 mL/kg/hr;
 *  95% oral load 0.8–1.0 mL/kg, maintenance 0.1 mL/kg/hr. */
export function ethanolDose(wt: number) {
  return {
    ivLoadLow: Math.min(r0(8 * wt), 200), ivLoadHigh: Math.min(r0(10 * wt), 200),
    ivMaintMlHr: r2(0.83 * wt),
    poLoadLow: r1(0.8 * wt), poLoadHigh: r1(1.0 * wt),
    poMaintMlHr: r2(0.1 * wt),
  };
}

/** Leucovorin, methanol adjunct — CDC/ATSDR Methanol Toxicity:
 *  1–2 mg/kg IV q4–6h. That source states NO maximum — none applied.
 *  (Methotrexate rescue dosing is per m² in the FDA label and is shown
 *  as text on screen, not computed here.) */
export function leucovorinMethanolDose(wt: number) {
  return { low: r0(1 * wt), high: r0(2 * wt) };
}

/** Deferoxamine — fx-deferoxamine-mesylate (Harriet Lane 24e):
 *  15 mg/kg/hr IV; max IV/IM dose 6 g per 24 hr. */
export function deferoxamineRate(wt: number) {
  return r0(15 * wt);
}

/** CaNa2EDTA — StatPearls, EDTA (NCBI): blood lead 45–70 mcg/dL →
 *  25 mg/kg/day; >70 mcg/dL → 50 mg/kg/day IV in 6 divided doses;
 *  5-day courses. No cap is stated in that source — none applied. */
export function edtaDose(wt: number) {
  return { lowDay: r0(25 * wt), highDay: r0(50 * wt) };
}

/** Dimercaprol (BAL) — FDA label, BAL in Oil: lead encephalopathy
 *  4 mg/kg deep IM for the first dose, then 4 mg/kg q4h with CaNa2EDTA;
 *  less severe poisoning 3 mg/kg q4h after the first dose; 2–7 days. */
export function balDose(wt: number) {
  return { full: r0(4 * wt), reduced: r0(3 * wt) };
}

/** Succimer (DMSA) — fx-succimer (Harriet Lane 24e): 10 mg/kg/dose PO
 *  q8h × 5 days, then q12h × 14 days. */
export function succimerDose(wt: number) {
  return r0(10 * wt);
}

/** Penicillamine — drugs.ts "penicillamine" (Harriet Lane 24e):
 *  10–20 mg/kg/day PO divided q8–12h, max 1 g/day. */
export function penicillamineDose(wt: number) {
  return { lowDay: r0(10 * wt), highDay: Math.min(r0(20 * wt), 1000) };
}

/** Pyridoxine — drugs.ts "pyridoxine" (gram-for-gram vs INH, max 5 g) +
 *  StatPearls, Toxicity of Antitubercular Drugs (NCBI): if the INH amount
 *  is unknown, 70 mg/kg up to a maximum of 5 g. */
export function pyridoxineDose(wt: number) {
  return Math.min(r0(70 * wt), 5000);
}

/** Methylene blue — fx-methylene-blue (Harriet Lane 24e): 1–2 mg/kg/dose IV
 *  over 5 min, may repeat in 30–60 min. Max total 7 mg/kg per published
 *  paediatric emergency references (see report). */
export function methyleneBlueDose(wt: number) {
  return { low: r0(1 * wt), high: r0(2 * wt), totalMax: r0(7 * wt) };
}

/** Octreotide for sulfonylurea hypoglycaemia — Klein-Schwartz et al.,
 *  Br J Clin Pharmacol (PMC): children 1–2 mcg/kg SC/IV q6–12h PRN, or
 *  1 mcg/kg/hr IV infusion. No paediatric max stated — none applied. */
export function octreotideDose(wt: number) {
  return { lowMcg: r0(1 * wt), highMcg: r0(2 * wt), infusionMcgHr: r0(1 * wt) };
}

/** Cyproheptadine for serotonin syndrome — Olson, Poisoning & Drug
 *  Overdose, 8e (AccessMedicine): children 0.25 mg/kg/day PO divided
 *  q6h, max 12 mg/day. */
export function cyproheptadineDose(wt: number) {
  const day = Math.min(r2(0.25 * wt), 12);
  return { dayTotal: day, perDose: r2(day / 4) };
}

/** L-Carnitine for valproate toxicity — Olson, Poisoning & Drug Overdose,
 *  7e (AccessMedicine): load 100 mg/kg IV (no max stated in that source —
 *  none applied); maintenance 50 mg/kg IV q8h, max 3 g/dose. The app's
 *  formulary daily regimen (drugs.ts "levocarnitine", 50–100 mg/kg/day,
 *  max 3 g/day) is shown as text on screen. */
export function carnitineRegimen(wt: number) {
  return { load: r0(100 * wt), maint: Math.min(r0(50 * wt), 3000) };
}

/** Dantrolene — drugs.ts "dantrolene" (Harriet Lane 24e | MHAUS):
 *  MH bolus 1–2.5 mg/kg IV, repeat q5–10 min (total may reach 10 mg/kg+);
 *  maintenance 1 mg/kg q6h. */
export function dantroleneDose(wt: number) {
  return { low: r1(1 * wt), high: r1(2.5 * wt), maintenance: r1(1 * wt) };
}

/** Vitamin K (phytomenadione) — drugs.ts "vitamin-k" (WHO PF 2024 |
 *  Harriet Lane 24e): VKDB / anticoagulant reversal 0.3 mg/kg IV slow
 *  or IM, max 10 mg. */
export function vitaminKDose(wt: number) {
  return Math.min(r2(0.3 * wt), 10);
}

/** Protamine sulfate — drugs.ts "protamine" (Harriet Lane 24e):
 *  1–1.5 mg/kg IV slow (max rate 5 mg/min), max 50 mg. */
export function protamineDose(wt: number) {
  return { low: r1(1 * wt), high: Math.min(r1(1.5 * wt), 50) };
}

/** Prazosin for red-scorpion envenoming — Rodrigo & Gnanathasan,
 *  Systematic Reviews 2017 (PMC), paediatric trial regimen:
 *  30 mcg/kg/dose PO. */
export function scorpionPrazosinDose(wt: number) {
  return { mcg: r0(30 * wt), mg: r2(0.03 * wt) };
}

/** Anti-snake venom dilution — WHO SEARO snakebite guidance (via Ahmed
 *  et al., PMC): the vial dose is NOT weight-based (children receive the
 *  same 8–10 vials as adults); only the dilution volume is per-kg:
 *  5–10 mL/kg of NS or D5W, infused over 1 hr. */
export function asvDilution(wt: number) {
  return { lowMl: r0(5 * wt), highMl: r0(10 * wt) };
}

/** Botulinum antitoxins — FDA labels (DailyMed). BabyBIG (infant botulism,
 *  <1 yr): 50 mg/kg = 1 mL/kg single IV infusion. Heptavalent BAT
 *  (≥1 yr): percentage of ONE adult vial by weight band (label Table 1/2);
 *  infants <1 yr, if BAT is used: 10% regardless of weight. */
export function botulinumDose(wt: number) {
  let batPercent: number;
  if (wt < 10) batPercent = 20; // label minimum paediatric dose 20%
  else if (wt < 15) batPercent = 20;
  else if (wt < 20) batPercent = 30;
  else if (wt < 25) batPercent = 40;
  else if (wt < 30) batPercent = 50;
  else if (wt < 35) batPercent = 60;
  else if (wt < 40) batPercent = 65;
  else if (wt < 45) batPercent = 70;
  else if (wt < 50) batPercent = 75;
  else if (wt < 55) batPercent = 80;
  else batPercent = 100;
  return { babyBigMg: r0(50 * wt), babyBigMl: r1(1 * wt), batPercent };
}
