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

// Adaptive rounding (reaudit-loop4-2 M4): fixed-decimal rounding
// printed 0 mg antidote doses at 0.3 kg (flumazenil, naloxone
// titration, octreotide 0 mcg) and overshot others (methylene blue
// high end +67%). Below the nominal precision, keep enough decimals
// that a real dose never prints as 0 and never overshoots coarsely.
import { weightAgeContradiction } from "./plausibility";

const r0 = (n: number) => Math.abs(n) >= 1 || n === 0 ? +n.toFixed(0) : +n.toFixed(3);
const r1 = (n: number) => Math.abs(n) >= 1 || n === 0 ? +n.toFixed(1) : Math.abs(n) >= 0.1 ? +n.toFixed(2) : +n.toFixed(3);
const r2 = (n: number) => Math.abs(n) >= 0.01 || n === 0 ? +n.toFixed(2) : +n.toFixed(4);
const r3 = (n: number) => +n.toFixed(3);

/** N-Acetylcysteine IV 3-bag regimen — Harriet Lane 24e Ch.31 / FDA label:
 *  150 / 50 / 100 mg/kg with dose caps 15 g / 5 g / 10 g. Diluent is
 *  WEIGHT-BANDED, not per-kg at all weights: <=20 kg 3/7/14 mL/kg;
 *  >20-40 kg 100/250/500 mL; >40 kg 200/500/1000 mL of D5W. */
export function nacRegimen(wt: number) {
  const vols = wt <= 20 ? [r0(3 * wt), r0(7 * wt), r0(14 * wt)]
    : wt <= 40 ? [100, 250, 500] : [200, 500, 1000];
  const p1 = Math.min(r0(150 * wt), 15000);
  const p2 = Math.min(r0(50 * wt), 5000);
  const p3 = Math.min(r0(100 * wt), 10000);
  return { p1, p2, p3, vol1: vols[0], vol2: vols[1], vol3: vols[2], total: p1 + p2 + p3 };
}

/** Naloxone — verified 2026-12-10 against PALS (2020 + 2025 Part 10),
 *  the Harriet Lane resuscitation-medications table, and Nelson-aligned
 *  paediatric monographs (see EMERGENCY-FIX-REPORT.md addendum):
 *  FULL reversal (opioid overdose) = 0.1 mg/kg, max 2 mg/dose — the headline
 *  `bolus`. TITRATION for respiratory depression from THERAPEUTIC opioids
 *  is HL 0.001-0.005 mg/kg/dose (max 0.1 mg first dose, resuscitation
 *  card) — NOT 0.01 mg/kg, which is 2-10x that range (fixed 2026-12-20).
 *  Infusion 0.005–0.02 mg/kg/hr retained from the formulary dataset (inside
 *  the PALS maintenance range 0.002–0.16 mg/kg/hr), returned as a TOTAL
 *  mg/hr range (the per-kg range is shown as text — never mix the two). */
export function naloxoneDose(wt: number) {
  return {
    bolus: Math.min(r2(0.1 * wt), 2),
    titrationLow: Math.min(r3(0.001 * wt), 0.1),
    titrationHigh: Math.min(r3(0.005 * wt), 0.1),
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


/** Activated charcoal — ONE authority computed consistently:
 *  Nelson 22e Ch.94: 1 g/kg in children, 50-100 g in adolescents
 *  (airway intact/protected, benign abdomen). HL24e gives no charcoal
 *  dose. The old screen mixed this with StatPearls age bands
 *  (<=1 yr 10-25 g etc.) and capped everyone at 50 g, so a 70 kg
 *  adolescent got the bottom of the band presented as "the dose" and
 *  a 3 kg infant contradicted the cited band. Now: age is required;
 *  <12 yr = 1 g/kg capped 50 g; >=12 yr = 1 g/kg clamped into the
 *  Nelson 50-100 g adolescent band. Returns null without a valid
 *  age/weight — no dose is shown on weight alone. */
export interface CharcoalDose {
  grams: number;
  bandLabel: string;
  lowG: number;
  highG: number;
}
export function charcoalDose(wt: number, ageYears?: number): CharcoalDose | null {
  if (!Number.isFinite(wt) || wt <= 0 || wt > 200) return null;
  if (ageYears === undefined || !Number.isFinite(ageYears) || ageYears < 0 || ageYears > 18) return null;
  // Weight-for-age cross-check (reaudit-loop5-2 W3): 0.5 kg + "14 yr"
  // clamped into the adolescent band and printed 50 g (100 g/kg);
  // 100 kg + "11 yr" printed the 50 g child cap. A mistyped age
  // (14 for 1.4 yr, months as years) must not convert the band clamp
  // into an overdose instruction — gross contradiction (DoseCheck
  // wide bounds 0.3x-2.5x expected) = no dose. The UI shows the
  // weightAgeContradiction() warning text for this null.
  if (weightAgeContradiction(wt, ageYears) !== null) return null;
  if (ageYears >= 12) {
    return {
      grams: Math.min(Math.max(r0(1 * wt), 50), 100),
      bandLabel: "Adolescent (≥12 yr): Nelson 50–100 g band; 1 g/kg clamped into the band",
      lowG: 50, highG: 100,
    };
  }
  const grams = Math.min(wt < 10 ? r1(1 * wt) : r0(1 * wt), 50);
  return {
    grams,
    bandLabel: "Child (<12 yr): Nelson 1 g/kg, max 50 g",
    lowG: grams, highG: grams,
  };
}

/** Atropine for organophosphate poisoning — Harriet Lane 24e Ch.31:
 *  child 0.05-0.1 mg/kg IV q3-5 min until bronchial/oral secretions
 *  terminate (adolescent 1-3 mg/dose). Screen computes the 0.05 mg/kg
 *  starting dose, capped at 2 mg; titration endpoint is drying of
 *  secretions / reversal of bronchospasm and bradycardia — NOT pupil
 *  size or tachycardia. */
export function atropineOpDose(wt: number) {
  return Math.min(r2(0.05 * wt), 3); // HL adolescent 1-3 mg/dose; old 2 mg cap underdosed large adolescents. Repeat to endpoint - cap is per starting dose, not total
}

/** Pralidoxime — fx-pralidoxime-chloride-atropine (Harriet Lane 24e):
 *  IV 20–50 mg/kg/dose (max 2000 mg); infusion after load 10–20 mg/kg/hr
 *  (max 500 mg/hr); IM if no IV: <40 kg 15 mg/kg. */
export function pralidoximeDose(wt: number) {
  return {
    loadLow: Math.min(r0(20 * wt), 2000),
    loadHigh: Math.min(r0(50 * wt), 2000),
    infLowMgHr: Math.min(r0(10 * wt), 500),
    infHighMgHr: Math.min(r0(20 * wt), 500),
    imDose: wt < 40 ? r0(15 * wt) : null,
  };
}

/** Calcium gluconate 10% for CCB toxicity / cardiac arrest — Harriet
 *  Lane 24e Ch.31: 60 mg/kg/dose IV, max 3,000 mg. (100-200 mg/kg is
 *  HL's TETANY dose — do not use it for CCB overdose. For CCB toxicity
 *  HL names calcium CHLORIDE as the preferred salt.) 10% = 100 mg/mL. */
export function calciumGluconateDose(wt: number) {
  const mg = Math.min(r0(60 * wt), 3000);
  return { lowMg: mg, highMg: mg, lowMl: r1(mg / 100), highMl: r1(mg / 100) };
}

/** Calcium chloride 10% — drugs.ts "calcium-chloride" (Harriet Lane 24e | PALS 2025):
 *  20 mg/kg = 0.2 mL/kg, central line only, max 1000 mg. */
export function calciumChlorideDose(wt: number) {
  return { mg: Math.min(r0(20 * wt), 1000), ml: Math.min(r1(0.2 * wt), 10) };
}

/** Glucagon for beta-blocker/CCB overdose — Harriet Lane 24e Ch.31:
 *  child load 0.05 mg/kg IV; adolescent load 5-10 mg; infusion
 *  0.05-0.1 mg/kg/hr, adolescent infusion 1-5 mg/hr. Caps applied:
 *  load max 10 mg, infusion max 5 mg/hr. low = computed child load;
 *  high = same load (HL states a single child load, not a range). */
export function glucagonDose(wt: number) {
  const load = Math.min(r2(0.05 * wt), 10);
  return {
    low: load, high: load,
    infLowMgHr: Math.min(r2(0.05 * wt), 5),
    infHighMgHr: Math.min(r2(0.1 * wt), 5),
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

/** Lipid emulsion 20% — local-anaesthetic systemic toxicity (LAST):
 *  bolus ~1.5 mL/kg, infusion ~0.25 mL/kg/min, max total 12 mL/kg
 *  (HL24e Ch.6 LAST checklist ceiling; StatPearls agrees). Use for
 *  other poisonings is an extrapolation — specialist advice. */
export function intralipidDose(wt: number) {
  return { bolusMl: r1(1.5 * wt), infusionMlMin: r2(0.25 * wt), maxMl: r0(12 * wt) };
}

/** Hydroxocobalamin — Nelson 22e Table 94.8: 70 mg/kg IV over 15 min (adults 5 g); HL24e has no dose entry. FDA Cyanokit label agrees:
 *  70 mg/kg IV over 15 min, max 5 g. */
export function hydroxocobalaminDose(wt: number) {
  return Math.min(r0(70 * wt), 5000);
}

/** Sodium thiosulfate — FDA label (HL24e has NO dose entry):
 *  250 mg/kg IV, max 12.5 g. 25% solution = 250 mg/mL, so 250 mg/kg = 1 mL/kg,
 *  max 50 mL. (Corroborated by the FDA sodium nitrite label's paired dosing.) */
export function thiosulfateDose(wt: number) {
  return { mg: Math.min(r0(250 * wt), 12500), ml: Math.min(r1(1 * wt), 50) };
}

/** Sodium nitrite 3% — FDA label, Sodium Nitrite Injection (DailyMed):
 *  children 0.2 mL/kg (6 mg/kg) IV at 2.5-5 mL/min, max 10 mL (300 mg);
 *  repeat at half dose if signs reappear. UNVERIFIED DETAIL: label-based
 *  sources make paediatric nitrite dosing haemoglobin-dependent — the
 *  fixed dose below must be reduced in anaemia per the product label /
 *  poison centre. HL24e is silent on cyanide-antidote dosing. */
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

/** Deferoxamine — Harriet Lane 24e Ch.31: 15 mg/kg/hr IV, max
 *  6 g/24 hr; infuse 6-12 hr (mild/moderate) or 24 hr (severe), then
 *  REASSESS. Vin-rose urine shows chelation is occurring — it is not a
 *  stopping rule. ARDS reported at 15 mg/kg/hr for >1 day. */
export function deferoxamineRate(wt: number) {
  return r0(15 * wt);
}
/** Hours at the computed rate before the 6 g/24 hr ceiling is reached. */
export function deferoxamineHoursToCeiling(wt: number) {
  const rate = deferoxamineRate(wt);
  return rate > 0 ? +(6000 / rate).toFixed(1) : 0;
}

/** CaNa2EDTA — HL24e Ch.3 lead table is BSA-based, NOT mg/kg:
 *  blood lead >=70 mcg/dL: 1,000 mg/m2 (max 1 g) as a 24-hr IV infusion
 *  x 5 days, begun 2 hr after the first succimer dose; symptomatic
 *  children unable to take PO: 1,500 mg/m2 (max 1 g) 24-hr infusion
 *  x 5 days, begun 4 hr after the first BAL dose. The old 25-50 mg/kg
 *  figures were not HL and are removed (2026-12-20); the screen has no
 *  BSA input, so it states the BSA regimen without inventing a mg dose. */
export function edtaDoseBsa(bsaM2: number) {
  return {
    standardDay: Math.min(r0(1000 * bsaM2), 1000),
    symptomaticDay: Math.min(r0(1500 * bsaM2), 1000),
  };
}

/** Dimercaprol (BAL) — FDA label, BAL in Oil: lead encephalopathy
 *  4 mg/kg deep IM for the first dose, then 4 mg/kg q4h with CaNa2EDTA;
 *  less severe poisoning 3 mg/kg q4h after the first dose; 2–7 days. */
export function balDose(wt: number) {
  return { full: r0(4 * wt), reduced: r0(3 * wt) };
}

/** Succimer (DMSA) — Harriet Lane 24e Ch.31: 10 mg/kg/dose PO
 *  q8h x 5 days, then q12h x 14 days, MAX 500 mg/dose. */
export function succimerDose(wt: number) {
  return Math.min(r0(10 * wt), 500);
}

/** Penicillamine — specialist source (HL24e has NO entry; do not cite HL):
 *  10–20 mg/kg/day PO divided q8–12h, max 1 g/day. */
export function penicillamineDose(wt: number) {
  // Both ends capped at 1 g/day — capping only the high end inverted
  // the range above 100 kg (1500 > 1000 mg/day).
  const highDay = Math.min(r0(20 * wt), 1000);
  return { lowDay: Math.min(r0(10 * wt), highDay), highDay };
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

/** Octreotide for sulfonylurea hypoglycaemia — Harriet Lane 24e Ch.3:
 *  1-1.25 mcg/kg SC q6-12h, max 50 mcg/dose. The 1 mcg/kg/hr infusion
 *  figure is from the sulfonylurea-overdose review literature, capped
 *  here at 50 mcg/hr to match the HL per-dose ceiling. */
export function octreotideDose(wt: number) {
  return {
    lowMcg: Math.min(r0(1 * wt), 50),
    highMcg: Math.min(r0(1.25 * wt), 50),
    infusionMcgHr: Math.min(r0(1 * wt), 50),
  };
}

/** Cyproheptadine for serotonin syndrome — Olson, Poisoning & Drug
 *  Overdose, 8e (AccessMedicine): children 0.25 mg/kg/day PO divided
 *  q6h, max 12 mg/day. */
export function cyproheptadineDose(wt: number) {
  const day = Math.min(r2(0.25 * wt), 12);
  return { dayTotal: day, perDose: r2(day / 4) };
}

/** L-Carnitine for valproate toxicity — Olson, Poisoning & Drug Overdose,
 *  7e (AccessMedicine) + HL24e Ch.31 load range 50-100 mg/kg (HL states
 *  no load cap — the screen flags this); maintenance 50 mg/kg IV q8h,
 *  max 3 g/dose. The app's
 *  formulary daily regimen (drugs.ts "levocarnitine", 50–100 mg/kg/day,
 *  max 3 g/day) is shown as text on screen. */
export function carnitineRegimen(wt: number) {
  return { load: r0(100 * wt), maint: Math.min(r0(50 * wt), 3000) };
}

/** Dantrolene — Harriet Lane 24e Ch.31 / MHAUS: 1 mg/kg IV repeat to
 *  max cumulative 10 mg/kg (MHAUS bolus range 1-2.5 mg/kg); post-crisis
 *  4-8 mg/kg/day divided (screen shows 1 mg/kg q6h = 4 mg/kg/day). */
export function dantroleneDose(wt: number) {
  return { low: r1(1 * wt), high: r1(2.5 * wt), maintenance: r1(1 * wt) };
}

/** Vitamin K (phytonadione) — HL24e Ch.31 indication split. There is NO
 *  general 0.3 mg/kg child dose: 0.3-0.5 mg/kg x1 is only neonatal
 *  VKDB prophylaxis at <=1.5 kg (>1.5 kg: 1 mg x1; VKDB treatment
 *  1-2 mg/24 hr). Warfarin, no significant bleeding: <40 kg
 *  0.03 mg/kg PO (INR >4.5-<10, high bleeding risk) or 0.06 mg/kg PO
 *  (INR >=10); >=40 kg fixed 1-2.5 / 5-10 mg PO. Significant or
 *  life-threatening bleeding: 5-10 mg IV x1 + FFP/PCC. */
export function vitaminKDose(wt: number) {
  return wt < 40
    ? { warfarinLow: r2(0.03 * wt) as number | null, warfarinHigh: r2(0.06 * wt) as number | null }
    : { warfarinLow: null as number | null, warfarinHigh: null as number | null };
}

/** Protamine sulfate — Harriet Lane 24e Ch.31: dose is HEPARIN-based,
 *  not weight-based: 1 mg neutralises ~100 units of heparin, scaled by
 *  elapsed time (<0.5 hr 100% -> >=2 hr 25-37.5%), max 50 mg/dose,
 *  max rate 5 mg/min. HL time scaling is a RANGE (<0.5 hr 100%;
 *  0.5-1 hr 50-75%; 1-2 hr 37.5-50%; >=2 hr 25-37.5%), so a range is
 *  returned — never a single invented point. The old 1-1.5 mg/kg
 *  "cross-check" is removed: HL 1-1.5 mg is per 100 units of deep-SC
 *  heparin, not per kg (2026-12-20). */
export function protamineForHeparin(heparinUnits: number, hoursSince: number) {
  if (!(heparinUnits > 0)) return { low: 0, high: 0 };
  const [lo, hi] = hoursSince < 0.5 ? [1, 1] : hoursSince < 1 ? [0.5, 0.75]
    : hoursSince < 2 ? [0.375, 0.5] : [0.25, 0.375];
  const base = heparinUnits / 100;
  return { low: Math.min(r1(base * lo), 50), high: Math.min(r1(base * hi), 50) };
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
  let batPercent: number | null;
  // BAT label table starts at 10 kg (ages 1 to <17 yr); below 10 kg in a
  // child >=1 yr there is NO label band — return null, never extrapolate.
  // Infants <1 yr: BabyBIG is the product; BAT if used = 10% (screen text).
  if (wt < 10) batPercent = null;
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
