/**
 * Post-Op Cardiac Stabilization Simulator (Training) — deterministic,
 * rule-based engine. ORIGINAL implementation; SIMPLIFIED MODEL for
 * training only. Not for patient care.
 *
 * Everything clinical is traced to this app's own verified data:
 *  - VIS formula & bands: the app's VIS calculator (Wernovsky /
 *    Gaies et al. Crit Care Med 2010, as cited in the app).
 *  - Infusion dose ranges: constants/infusions.ts (the app's infusion
 *    data — sliders in the UI are clamped to these ranges).
 *  - LCOS: lactate should be < 2; fluid boluses 5–10 mL/kg over
 *    30–60 min; CVP falling = needs fluid, rising = consider tamponade
 *    (LCOS card, PostOpCards.tsx).
 *  - JET: cool to 35 °C (paralyse if cooling), reduce catecholamines,
 *    correct K/Mg, amiodarone first-line, overdrive / AV-sequential
 *    pacing restores AV synchrony (JET card, JetCard.tsx).
 *  - PHT crisis: saturations fall, CVP rises, LAP falls, then CO and
 *    BP fall; fentanyl + sedation bolus, hand-ventilate with 100%
 *    oxygen at a fast rate to reduce PaCO₂, call senior help; keep
 *    saturations in the high 90s and pH 7.4–7.45 (PHT card).
 *  - Pacing modes: DDD paces/senses both chambers (AV sequential),
 *    VVI ventricle only, AAI atrium only (Pacing Helper).
 *  - Drain: loss of 10 mL/kg/hour in the first hour = call the
 *    surgeon; tamponade signs (Drain Tracker).
 *  - Oliguria: < 1 mL/kg/hr is the infant threshold / app Fluid
 *    Balance early-warning flag; the KDIGO urine criterion is
 *    < 0.5 mL/kg/hr for 6 h (children/adolescents). These cases are
 *    infants, so < 1 is the case-appropriate flag — labelled as such.
 *  - Blood gases (Round 4): pH by Henderson–Hasselbalch from the
 *    state's HCO₃/PaCO₂ — the same relation the ventilator sim and
 *    the ABG Analyzer use; PaO₂ derived from SpO₂ on the standard
 *    dissociation curve (P50 26.6, Hill n 2.7, as in the vent sim);
 *    each case's starting HCO₃/PaCO₂ is anchored to its picture
 *    (LCOS/CHB metabolic acidosis matching their lactate, PHT crisis
 *    hypercapnia + hypoxaemia, JET near-normal, tamponade mild).
 *    Responses: HCO₃ tracks the lactate load, PaCO₂ follows Winter's
 *    expected compensation scaled by the learner's minute
 *    ventilation, and the PHT card's hand-ventilation step blows
 *    CO₂ off — so the card's pH 7.4–7.45 target is displayable.
 * Modelling simplifications (labelled, NOT sourced): the per-case
 * response coefficients, capture-threshold mA values, target heart
 * rates for pacing, the per-step drift rates, and the gas-response
 * coefficients above.
 */

export type InfId = "epinephrine" | "milrinone" | "norepinephrine" | "dopamine" | "dobutamine" | "vasopressin";

import { INFUSION_DRUGS } from "../constants/infusions";

/** Dose ranges single-sourced from constants/infusions.ts (audit
 *  07-F17 — no hand-duplicated ranges). Vasopressin is converted
 *  from units/kg/hr to the units/kg/min the VIS formula uses.
 *  `typical` is the simulator's starting dose, clamped into range. */
const INF_META: Record<InfId, { sourceId: string; label: string; unit: string; startDose: number }> = {
  epinephrine: { sourceId: "epinephrine-infusion", label: "Epinephrine", unit: "mcg/kg/min", startDose: 0.1 },
  milrinone: { sourceId: "milrinone", label: "Milrinone", unit: "mcg/kg/min", startDose: 0.375 },
  norepinephrine: { sourceId: "norepinephrine", label: "Norepinephrine", unit: "mcg/kg/min", startDose: 0.1 },
  dopamine: { sourceId: "dopamine", label: "Dopamine", unit: "mcg/kg/min", startDose: 5 },
  dobutamine: { sourceId: "dobutamine", label: "Dobutamine", unit: "mcg/kg/min", startDose: 5 },
  vasopressin: { sourceId: "vasopressin", label: "Vasopressin", unit: "units/kg/min", startDose: 0.0005 },
};

export const INF_RANGES: Record<InfId, { label: string; min: number; max: number; unit: string; typical: number }> =
  Object.fromEntries(
    (Object.keys(INF_META) as InfId[]).map((id) => {
      const meta = INF_META[id];
      const src = INFUSION_DRUGS.find((d) => d.id === meta.sourceId);
      if (!src) throw new Error(`cardiacSim: infusion source "${meta.sourceId}" not found`);
      const perMin = src.primaryUnit.endsWith("/hr") ? 1 / 60 : 1;
      const min = src.minDose * perMin;
      const max = src.maxDose * perMin;
      return [id, { label: meta.label, min, max, unit: meta.unit, typical: Math.min(max, Math.max(min, meta.startDose)) }];
    }),
  ) as Record<InfId, { label: string; min: number; max: number; unit: string; typical: number }>;

/** VIS — exactly the app's calculator formula. */
export function calcVIS(d: Partial<Record<InfId, number>>): number {
  const v =
    (d.dopamine ?? 0) +
    (d.dobutamine ?? 0) +
    100 * (d.epinephrine ?? 0) +
    10 * (d.milrinone ?? 0) +
    10000 * (d.vasopressin ?? 0) +
    100 * (d.norepinephrine ?? 0);
  return Math.round(v * 10) / 10;
}

export type PaceMode = "off" | "AAI" | "VVI" | "DDD";

export interface CardiacSettings {
  fio2: number;
  peep: number;
  vtMlKg: number;
  ventRate: number;
  infusions: Partial<Record<InfId, number>>;
  pacing: { mode: PaceMode; rate: number; outputMa: number };
  cooled: boolean; // JET/LCOS: cooled to 35 °C (JET card)
  fluidBolus: boolean; // a 5–10 mL/kg bolus this step (LCOS card)
  sedated: boolean; // fentanyl + sedation bolus (PHT card)
  handVentilating: boolean; // 100% O₂, fast rate, hand ventilation (PHT card)
  amiodarone: boolean; // JET first-line drug given (JET card; dose in formulary)
  electrolytesCorrected: boolean; // K/Mg corrected (JET card)
  surgeonCalled: boolean; // escalation / call-surgeon recognition action
}

export const DEFAULT_CARDIAC_SETTINGS: CardiacSettings = {
  fio2: 0.4, peep: 5, vtMlKg: 7, ventRate: 25,
  infusions: {}, pacing: { mode: "off", rate: 110, outputMa: 5 },
  cooled: false, fluidBolus: false, sedated: false, handVentilating: false,
  amiodarone: false, electrolytesCorrected: false, surgeonCalled: false,
};

export interface CardiacCase {
  id: string;
  title: string;
  ageLabel: string;
  weightKg: number;
  story: string;
  kind: "lcos" | "jet" | "pht" | "chb" | "tamponade";
  /** scenario goal line, drawn from the case's own card/scoring rules */
  goal: string;
  /** starting physiology (simplified model state); paco2/hco3 anchor
   *  the case's starting blood gas to its picture (see header) */
  start: { hr: number; map: number; cvp: number; spo2: number; lactate: number; uop: number; drainMlKgHr: number; paco2: number; hco3: number };
  /** Age-appropriate MAP band for scoring/warnings (simplification):
   *  below mapLow is hypotension for the case; above mapHigh is
   *  overshoot hypertension and is warned + not scored as success. */
  mapLow: number;
  mapHigh: number;
  captureThresholdMa: number; // pacing capture threshold (simplification)
  paceTargetRate: number; // case target when pacing (simplification)
  hintCard: string;
  initial: Partial<CardiacSettings>;
}

export const CARDIAC_CASES: CardiacCase[] = [
  {
    id: "lcos",
    title: "LCOS after a Major Repair",
    ageLabel: "5 months, post arterial switch",
    weightKg: 6,
    story:
      "Six hours after an arterial switch operation. Cool peripheries, capillary refill 4 s, urine output falling, lactate rising. The LCOS picture: the heart is not delivering — tissues are under-supplied (lactate should be < 2).",
    kind: "lcos",
    goal: "Goals: lactate < 2 · urine output ≥ 1 mL/kg/hr · MAP 40–70 (not overshoot) · pH 7.20–7.45 · VIS ≤ 30 — with inotropic support you start or escalate (the LCOS card).",
    start: { hr: 168, map: 38, cvp: 7, spo2: 97, lactate: 4.2, uop: 0.3, drainMlKgHr: 1, paco2: 32, hco3: 15 },
    mapLow: 40, mapHigh: 70,
    captureThresholdMa: 5, paceTargetRate: 110,
    hintCard: "the LCOS card",
    initial: { infusions: { dopamine: 5 } },
  },
  {
    id: "jet",
    title: "JET — Junctional Ectopic Tachycardia",
    ageLabel: "7 months, post VSD repair",
    weightKg: 7,
    story:
      "Day 1 after VSD closure. Narrow-complex tachycardia at 185 with loss of AV synchrony; BP drifting down. JET is catecholamine-sensitive and commonest after VSD, TOF, CAVSD and truncus repairs.",
    kind: "jet",
    goal: "Goals: JET rate < 160 (AV-sequential pacing must bring the rate below 160, not merely restore synchrony at a fast rate) · lactate < 2 · pH 7.20–7.45 · VIS ≤ 30 (the JET card).",
    start: { hr: 185, map: 42, cvp: 11, spo2: 96, lactate: 2.8, uop: 0.5, drainMlKgHr: 0.5, paco2: 34, hco3: 17 },
    mapLow: 40, mapHigh: 70,
    captureThresholdMa: 5, paceTargetRate: 150,
    hintCard: "the JET card",
    initial: { infusions: { epinephrine: 0.1 } },
  },
  {
    id: "pht",
    title: "Pulmonary Hypertensive Crisis",
    ageLabel: "4 months, post CAVSD repair",
    weightKg: 5.5,
    story:
      "After suctioning, saturations fall, CVP rises and BP starts to fall — a pulmonary hypertensive crisis: pulmonary pressure at or above systemic pressure. Suction is a common trigger.",
    kind: "pht",
    goal: "Goals: SpO₂ back in the high 90s · CVP falling · pH 7.4–7.45 (the PHT crisis card).",
    start: { hr: 172, map: 40, cvp: 16, spo2: 82, lactate: 3.1, uop: 0.4, drainMlKgHr: 0.5, paco2: 58, hco3: 26 },
    mapLow: 40, mapHigh: 70,
    captureThresholdMa: 5, paceTargetRate: 110,
    hintCard: "the PHT crisis card",
    initial: { fio2: 0.6 },
  },
  {
    id: "chb",
    title: "Complete Heart Block — Needs Pacing",
    ageLabel: "6 months, post VSD repair",
    weightKg: 6.5,
    story:
      "Epicardial wires are in place. The rhythm is complete heart block at 45/min with a falling BP and poor perfusion. The ventricle is not following the atrium at all.",
    kind: "chb",
    goal: "Goals: ventricular pacing capturing above the threshold at ≥ 90/min · lactate < 2 (the Pacing Helper).",
    start: { hr: 45, map: 34, cvp: 10, spo2: 95, lactate: 3.4, uop: 0.3, drainMlKgHr: 0.5, paco2: 33, hco3: 17 },
    mapLow: 40, mapHigh: 70,
    captureThresholdMa: 5, paceTargetRate: 110,
    hintCard: "the Pacing Helper",
    initial: {},
  },
  {
    id: "tamponade",
    title: "Bleeding & Tamponade — Recognise and Escalate",
    ageLabel: "9 months, post TOF repair",
    weightKg: 8,
    story:
      "Two hours post-op the drain is losing heavily. Then the drain output suddenly stops — while CVP climbs and BP falls. A blocked drain with impending tamponade is a surgical emergency: a loss of 10 mL/kg/hour in the first hour is the absolute indication to call the surgeon.",
    kind: "tamponade",
    goal: "Goals: the surgeon called — recognition and escalation is the treatment-critical step · lactate < 2 (the Drain Tracker).",
    start: { hr: 160, map: 44, cvp: 9, spo2: 96, lactate: 2.6, uop: 0.6, drainMlKgHr: 9, paco2: 34, hco3: 18 },
    mapLow: 40, mapHigh: 70,
    captureThresholdMa: 5, paceTargetRate: 110,
    hintCard: "the Drain Tracker (tamponade signs)",
    initial: {},
  },
];

export interface CardiacState {
  step: number;
  hr: number;
  map: number;
  cvp: number;
  spo2: number;
  lactate: number;
  uop: number;
  drainMlKgHr: number;
  /** blood-gas state (Round 4): pH and PaO₂ are derived in compute */
  paco2: number;
  hco3: number;
  settings: CardiacSettings;
}

export function initialCardiacState(c: CardiacCase): CardiacState {
  return {
    step: 0, ...c.start,
    settings: {
      ...DEFAULT_CARDIAC_SETTINGS,
      ...c.initial,
      infusions: { ...(c.initial.infusions ?? {}) },
      pacing: { ...DEFAULT_CARDIAC_SETTINGS.pacing },
    },
  };
}

export interface CardiacResult {
  hr: number;
  rhythm: string;
  map: number;
  cvp: number;
  spo2: number;
  lactate: number;
  uop: number;
  drainMlKgHr: number;
  /** blood gas (Round 4): pH via Henderson–Hasselbalch, PaO₂ from SpO₂ */
  ph: number;
  paco2: number;
  pao2: number;
  hco3: number;
  vis: number;
  paced: boolean;
  avSynchrony: boolean;
  warnings: string[];
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * PaO₂ from SpO₂ — inverse of the standard Hill-type dissociation
 * curve the ventilator sim uses (P50 26.6 mmHg, n 2.7; labelled
 * simplification, so the gas always agrees with the monitor's SpO₂).
 */
export function pao2FromSpo2(spo2: number): number {
  const s = clamp(spo2, 40, 99.5) / 100;
  return Math.round(26.6 * Math.pow(s / (1 - s), 1 / 2.7));
}

/** Arterial pressures consistent with a measured MAP (audit 07-F8):
 *  the ART trace must scale to the patient's MAP, never draw a fixed
 *  adult waveform. Pulse pressure ≈ 0.65 × MAP (clamped), diastolic
 *  from MAP ≈ diastolic + pulsePressure/3. Simplification, labelled. */
export function artPressures(map: number): { systolic: number; diastolic: number } {
  const pp = Math.min(45, Math.max(16, 0.65 * map));
  const diastolic = Math.max(8, map - pp / 3);
  return { systolic: Math.round(diastolic + pp), diastolic: Math.round(diastolic) };
}

/** Pleth amplitude (0–70 display units) scaled to oxygenation/
 *  perfusion so the trace agrees with the measured SpO₂/MAP. */
export function plethAmplitude(spo2: number, map: number): number {
  const oxy = Math.min(1, Math.max(0.2, (spo2 - 65) / 33));
  const perf = Math.min(1, Math.max(0.35, map / 55));
  return Math.round(70 * oxy * perf);
}

/** Pure display computation from state + settings. */
export function computeCardiac(c: CardiacCase, s: CardiacState): CardiacResult {
  const st = s.settings;
  const vis = calcVIS(st.infusions);
  const warnings: string[] = [];
  let rhythm = "Sinus rhythm";
  let paced = false;
  let avSynchrony = true;

  if (c.kind === "jet") {
    rhythm = s.hr >= 160 ? "JET — AV dissociation" : "Junctional rhythm slowing / sinus returning";
    avSynchrony = st.pacing.mode === "DDD" && st.pacing.outputMa >= c.captureThresholdMa;
    if (avSynchrony) rhythm = "AV-sequential paced — AV synchrony restored";
  }
  if (c.kind === "chb") {
    const capturing = st.pacing.mode !== "off" && st.pacing.outputMa >= c.captureThresholdMa;
    if (st.pacing.mode === "AAI") {
      rhythm = "Complete heart block — AAI paces the atrium only; impulses do not conduct (Pacing Helper mode definitions)";
      avSynchrony = false;
    } else if (capturing && (st.pacing.mode === "VVI" || st.pacing.mode === "DDD")) {
      paced = true;
      rhythm = st.pacing.mode === "DDD" ? "AV-sequential paced rhythm" : "Ventricular paced rhythm";
      avSynchrony = st.pacing.mode === "DDD";
    } else {
      rhythm = "Complete heart block — no effective pacing";
      avSynchrony = false;
      if (st.pacing.mode !== "off" && st.pacing.outputMa < c.captureThresholdMa) {
        warnings.push(`Pacing output ${st.pacing.outputMa} mA is below the capture threshold (${c.captureThresholdMa} mA) — no capture. Check threshold and connections (Pacing Helper).`);
      }
    }
  }
  // Blood gas — pH from HCO₃/PaCO₂ (Henderson–Hasselbalch, the same
  // relation as the ABG Analyzer), PaO₂ from the SpO₂ above.
  // Warnings/gates use the DISPLAYED (rounded) pH (loop 9D):
  // a pH shown as 7.20 must not warn "below 7.20" while passing.
  const ph = Math.round((6.1 + Math.log10(s.hco3 / (0.03 * s.paco2))) * 100) / 100;
  const pao2 = pao2FromSpo2(s.spo2);
  if (ph < 7.2) warnings.push(`ABG pH ${ph.toFixed(2)} — severe acidosis (pass gate: pH 7.20–7.45).`);
  if (c.kind !== "pht" && ph > 7.45) warnings.push(`ABG pH ${ph.toFixed(2)} — alkalosis / over-ventilation (pass gate: pH 7.20–7.45).`);
  if (c.kind === "pht" && ph < 7.4) warnings.push(`ABG pH ${ph.toFixed(2)} — the PHT card targets pH 7.4–7.45: hand-ventilate with 100% oxygen at a fast rate to bring PaCO₂ down.`);
  if (c.kind === "pht" && ph > 7.45) warnings.push(`ABG pH ${ph.toFixed(2)} — above the PHT card target 7.4–7.45: ease the hand-ventilation rate; alkalosis is overshoot, not extra success.`);
  if (s.spo2 < 90) warnings.push(`SpO₂ ${Math.round(s.spo2)}% — hypoxaemia (pass gate: SpO₂ ≥ 90, PHT ≥ 95).`);
  if (s.hr > 180) warnings.push(`Heart rate ${Math.round(s.hr)} — severe tachycardia (pass gate: HR ≤ 180; JET < 160).`);
  if (s.lactate >= 2) warnings.push(`Lactate ${s.lactate.toFixed(1)} — the LCOS card: lactate should be < 2; tissues are under-supplied.`);
  if (s.uop < 1) warnings.push(`Urine output ${s.uop.toFixed(1)} mL/kg/hr — oliguria for an infant (< 1; KDIGO urine criterion is < 0.5 for 6 h).`);
  if (s.map > c.mapHigh) warnings.push(`Mean BP ${Math.round(s.map)} — overshoot hypertension for this infant case (target ≤ ${c.mapHigh}). More vasoconstriction/inotropy is not more output: wean support and reassess.`);
  else if (s.map < c.mapLow) warnings.push(`Mean BP ${Math.round(s.map)} — below the case target (≥ ${c.mapLow}).`);
  if (c.kind === "tamponade" && s.cvp >= 14 && s.drainMlKgHr < 2) {
    warnings.push("Drain stopped while CVP rises and BP falls — tamponade picture. This is a surgical emergency.");
  }
  if (vis > 30) warnings.push(`VIS ${vis} — very high support (app VIS bands). More drug is not always more output — check the strategy against ${c.hintCard}.`);
  return {
    hr: Math.round(s.hr), rhythm, map: Math.round(s.map), cvp: Math.round(s.cvp),
    spo2: Math.round(s.spo2), lactate: Math.round(s.lactate * 10) / 10,
    uop: Math.round(s.uop * 10) / 10, drainMlKgHr: Math.round(s.drainMlKgHr * 10) / 10,
    ph, paco2: Math.round(s.paco2), pao2,
    hco3: Math.round(s.hco3 * 10) / 10,
    vis, paced, avSynchrony, warnings,
  };
}

/**
 * Advance one step. Deterministic response rules per case kind.
 * All effect sizes are labelled simplifications; directions and the
 * "wrong move worsens" rules follow the app's cards.
 */
export function advanceCardiac(c: CardiacCase, s: CardiacState): CardiacState {
  const st = s.settings;
  const inf = st.infusions;
  const n: CardiacState = { ...s, step: Math.min(4, s.step + 1), settings: st };
  const mil = (inf.milrinone ?? 0) / 0.375; // relative to typical dose (infusions data)
  const epi = (inf.epinephrine ?? 0) / 0.1;
  const dobu = (inf.dobutamine ?? 0) / 5;
  const dopa = (inf.dopamine ?? 0) / 5;
  const pureVasoconstrictor = (inf.norepinephrine ?? 0) / 0.1 + (inf.vasopressin ?? 0) / 0.0005;
  const inotrope = mil + epi + dobu + dopa * 0.7;

  if (c.kind === "lcos") {
    // Inodilator + inotrope support improves output; pure afterload
    // increase without inotropy worsens it (the required wrong move).
    let co = 0;
    co += clamp(mil, 0, 2) * 0.22;
    co += clamp(epi, 0, 2) * 0.14;
    co += clamp(dobu, 0, 2) * 0.1;
    co += clamp(dopa, 0, 2) * 0.06;
    if (st.fluidBolus && s.cvp < 12) co += 0.08; // preload-responsive while filling pressures are not high (LCOS card)
    if (st.cooled) co += 0.04; // cooling to 35 °C reduces metabolic demand (LCOS card)
    if (pureVasoconstrictor > 0.5 && inotrope < 0.5) co -= 0.14; // afterload on a failing ventricle
    n.map = clamp(s.map + (58 - s.map) * clamp(co, -0.2, 0.55) + pureVasoconstrictor * 5 - (s.step >= 2 && co <= 0 ? 3 : 0), 22, 95);
    const targetLactate = clamp(4.6 - co * 9, 0.9, 5.5);
    n.lactate = clamp(s.lactate + (targetLactate - s.lactate) * 0.55, 0.7, 8);
    n.uop = clamp(0.3 + co * 2.6, 0.1, 2.5);
    n.hr = clamp(s.hr - co * 22 + (epi > 1.5 ? 8 : 0), 95, 185);
    n.cvp = clamp(s.cvp + (st.fluidBolus ? 1.5 : 0) - co * 2, 3, 20);
  }

  if (c.kind === "jet") {
    let rate = s.hr;
    if (st.cooled) rate -= 14; // cooling to 35 °C slows JET (JET card)
    if (st.amiodarone) rate -= 12; // first-line drug (JET card)
    if (st.electrolytesCorrected) rate -= 5; // correct K/Mg (JET card)
    // Catecholamines feed JET: high epi keeps it fast; reducing helps.
    if (epi >= 1) rate += 6;
    if (epi > 0 && epi < 1) rate -= 4;
    const avPaced = st.pacing.mode === "DDD" && st.pacing.outputMa >= c.captureThresholdMa;
    // AV-sequential capture sets the ventricular rate to the
    // pacing rate (loop 9D): pacing at 180 restores synchrony
    // at 180 — still an uncontrolled JET rate, not a pass.
    if (avPaced) rate = st.pacing.rate;
    n.hr = clamp(rate, 105, 200);
    const controlled = n.hr < 160;
    n.map = clamp(controlled ? s.map + (56 - s.map) * 0.4 + (avPaced ? 2 : 0) : s.map - 3, 25, 95);
    n.lactate = clamp(s.lactate + (controlled ? -0.5 : 0.3), 0.8, 6);
    n.uop = clamp(s.uop + (controlled ? 0.35 : -0.05), 0.1, 2.2);
    n.cvp = clamp(s.cvp - (avPaced ? 2 : 0), 4, 18);
  }

  if (c.kind === "pht") {
    // Crisis rules from the PHT card: 100% O₂ hand ventilation at a
    // fast rate reduces PaCO₂; sedation bolus; acidosis/hypoxia worsen.
    let recovery = 0;
    if (st.handVentilating && st.fio2 >= 0.95) recovery += 0.5;
    else if (st.fio2 >= 0.95) recovery += 0.2;
    if (st.sedated) recovery += 0.25;
    if (st.surgeonCalled) recovery += 0.1; // senior help called (card step)
    if (!st.handVentilating && st.fio2 < 0.8) recovery -= 0.3; // untreated crisis deepens
    n.spo2 = clamp(s.spo2 + recovery * 22, 55, 99);
    n.cvp = clamp(s.cvp - recovery * 7, 5, 22);
    n.map = clamp(s.map + (56 - s.map) * clamp(recovery, -0.25, 0.6) + (recovery < 0 ? recovery * 6 : 0), 22, 95);
    n.hr = clamp(s.hr - recovery * 18, 100, 190);
    n.lactate = clamp(s.lactate - recovery * 0.7, 0.8, 7);
    n.uop = clamp(s.uop + recovery * 0.5, 0.1, 2.2);
  }

  if (c.kind === "chb") {
    const capturing = st.pacing.mode !== "off" && st.pacing.mode !== "AAI" && st.pacing.outputMa >= c.captureThresholdMa;
    if (capturing) {
      n.hr = st.pacing.rate;
      n.map = clamp(s.map + (56 - s.map) * 0.5, 30, 95);
      n.lactate = clamp(s.lactate - 0.7, 0.8, 6);
      n.uop = clamp(s.uop + 0.45, 0.1, 2.2);
      n.cvp = clamp(s.cvp - 1, 4, 18);
    } else {
      n.hr = clamp(s.hr, 35, 60);
      n.map = clamp(s.map - 2.5, 20, 95);
      n.lactate = clamp(s.lactate + 0.45, 0.8, 8);
      n.uop = clamp(s.uop - 0.05, 0.1, 2.2);
    }
    n.spo2 = clamp(s.spo2 + (st.fio2 >= 0.4 ? 1 : 0), 80, 100);
  }

  if (c.kind === "tamponade") {
    if (s.step === 0) {
      // Drain blocks: output stops, tamponade physiology declares.
      n.drainMlKgHr = 0.5;
      n.cvp = clamp(s.cvp + 5, 4, 24);
      n.map = clamp(s.map - 7, 20, 95);
      n.hr = clamp(s.hr + 10, 90, 195);
    }
    if (st.surgeonCalled) {
      // Escalation + theatre pathway: physiology stabilises.
      n.map = clamp(n.map + (54 - n.map) * 0.45, 20, 98);
      n.cvp = clamp(n.cvp - 3, 4, 24);
      n.lactate = clamp(s.lactate - 0.5, 0.8, 7);
      n.uop = clamp(s.uop + 0.3, 0.1, 2.2);
    } else if (s.step >= 1) {
      n.map = clamp(n.map - 5, 18, 95);
      n.cvp = clamp(n.cvp + 2, 4, 26);
      n.lactate = clamp(s.lactate + 0.6, 0.8, 9);
      n.uop = clamp(n.uop - 0.1, 0.05, 2.2);
    }
    if (st.fluidBolus) n.map = clamp(n.map + 3, 18, 98); // volume buys a little time, does not treat tamponade
  }

  // Ventilation settings nudge SpO₂ in every case (simplified).
  if (c.kind !== "pht") {
    n.spo2 = clamp(n.spo2 + (st.fio2 - 0.4) * 4 + (st.peep - 5) * 0.3, 70, 100);
  }

  // Blood gases (Round 4, simplified model — see header): HCO₃
  // tracks the lactate load (clearing lactate rebuilds buffer; in
  // the PHT case the raised HCO₃ of compensation also drifts back
  // toward normal as CO₂ normalises). PaCO₂ follows Winter's
  // expected compensation for the current HCO₃, scaled by the
  // learner's minute ventilation against the default settings; the
  // PHT card's fast-rate hand ventilation with 100% O₂ blows CO₂
  // off, while an untreated crisis lets it climb.
  n.hco3 = clamp(s.hco3 - (n.lactate - s.lactate) * 2, 8, 30);
  if (c.kind === "pht") n.hco3 = clamp(n.hco3 + (24 - n.hco3) * 0.35, 8, 30);
  const mvScale = (25 * 7) / Math.max(30, st.ventRate * st.vtMlKg);
  let targetPaco2 = clamp((n.hco3 < 20 ? 1.5 * n.hco3 + 8 : 40) * mvScale, 22, 80);
  if (c.kind === "pht") {
    if (st.handVentilating && st.fio2 >= 0.95) {
      targetPaco2 *= 0.85;
      // Ventilation is titrated to the card's pH 7.4–7.45 goal, not
      // maximal: floor PaCO₂ at the value giving pH 7.45 for the
      // current HCO₃ (Henderson–Hasselbalch rearranged).
      const paco2FloorForPh745 = n.hco3 / (0.03 * Math.pow(10, 7.45 - 6.1));
      targetPaco2 = Math.max(targetPaco2, paco2FloorForPh745);
    } else if (!st.handVentilating && st.fio2 < 0.8) targetPaco2 = Math.max(targetPaco2, s.paco2 + 4);
  }
  n.paco2 = clamp(s.paco2 + (targetPaco2 - s.paco2) * 0.55, 20, 95);

  n.settings = { ...st, fluidBolus: false, sedated: false, handVentilating: false };
  return n;
}

export interface CardiacScore {
  score: number;
  feedback: string[];
  passed: boolean;
}

export function scoreCardiac(c: CardiacCase, s: CardiacState): CardiacScore {
  const r = computeCardiac(c, s);
  const feedback: string[] = [];
  let score = 0;
  const lactateOk = r.lactate < 2;
  if (lactateOk) { score += 25; feedback.push(`✓ Lactate ${r.lactate} — below 2, as the LCOS card requires.`); }
  else feedback.push(`✗ Lactate ${r.lactate} — still ≥ 2 (see ${c.hintCard}).`);
  if (r.uop >= 1) { score += 15; feedback.push(`✓ Urine output ${r.uop} mL/kg/hr — out of the oliguria range.`); }
  else feedback.push(`✗ Urine output ${r.uop} mL/kg/hr — still in the oliguria range (< 1).`);
  if (r.map >= c.mapLow && r.map <= c.mapHigh) { score += 20; feedback.push(`✓ Mean BP ${r.map} — inside the case band (${c.mapLow}–${c.mapHigh}).`); }
  else if (r.map > c.mapHigh) feedback.push(`✗ Mean BP ${r.map} — overshoot hypertension for this infant (>${c.mapHigh}); support should have been weaned, not maximised.`);
  else feedback.push(`✗ Mean BP ${r.map} — still low for this case (<${c.mapLow}).`);

  if (c.kind === "lcos") {
    // Only support the LEARNER started/escalated counts — the case
    // starts on dopamine the learner did not choose (audit 07-F7).
    const initial = c.initial.infusions ?? {};
    const learnerStarted =
      (s.settings.infusions.milrinone ?? 0) > (initial.milrinone ?? 0) ||
      (s.settings.infusions.epinephrine ?? 0) > (initial.epinephrine ?? 0) ||
      (s.settings.infusions.dobutamine ?? 0) > (initial.dobutamine ?? 0) ||
      (s.settings.infusions.dopamine ?? 0) > (initial.dopamine ?? 0);
    if (learnerStarted) { score += 40; feedback.push("✓ You started/escalated inotropic support — output markers moved the right way."); }
    else feedback.push(`✗ No inotropic support was started or escalated by you (the starting dopamine was already running; see ${c.hintCard}).`);
  }
  if (c.kind === "jet") {
    const rateOk = r.hr < 160;
    if (rateOk) { score += 40; feedback.push(`✓ JET controlled: rate ${r.hr}${r.avSynchrony ? " with AV synchrony restored by AV-sequential pacing" : ""}.`); }
    else feedback.push(`✗ JET rate ${r.hr} is still uncontrolled${r.avSynchrony ? " — AV synchrony at this rate is not control; the pacing rate itself must come below 160" : ""} — cooling to 35 °C, reducing catecholamines, correcting K/Mg, amiodarone and AV-sequential pacing are the card's steps (see ${c.hintCard}).`);
  }
  if (c.kind === "pht") {
    if (r.spo2 >= 95 && r.cvp < 12) { score += 20; feedback.push("✓ Crisis reversed: saturations back in the high 90s and CVP falling (PHT card targets)."); }
    else feedback.push(`✗ Crisis not reversed: SpO₂ ${r.spo2}%, CVP ${r.cvp} — 100% oxygen hand ventilation, sedation bolus and senior help (see ${c.hintCard}).`);
    if (r.ph >= 7.4 && r.ph <= 7.45) { score += 20; feedback.push(`✓ pH ${r.ph.toFixed(2)} — inside the PHT card target 7.4–7.45.`); }
    else if (r.ph >= 7.35 && r.ph <= 7.5) { score += 10; feedback.push(`△ pH ${r.ph.toFixed(2)} — close to, but outside, the PHT card target 7.4–7.45.`); }
    else feedback.push(`✗ pH ${r.ph.toFixed(2)} — outside the PHT card target 7.4–7.45 (titrate ventilation to the goal, not to maximum).`);
  }
  if (c.kind === "chb") {
    if (r.paced && r.hr >= 90) { score += 40; feedback.push(`✓ Pacing captured at ${r.hr}/min — rate and output restored.`); }
    else feedback.push(`✗ No effective ventricular pacing — complete block needs VVI or AV-sequential (DDD) pacing above the capture threshold (see ${c.hintCard}). AAI cannot help: it paces the atrium only.`);
  }
  if (c.kind === "tamponade") {
    if (s.settings.surgeonCalled) { score += 40; feedback.push("✓ The surgeon was called — recognition and escalation is the treatment-critical step (Drain Tracker: 10 mL/kg/hr in the first hour, and tamponade signs)."); }
    else feedback.push(`✗ The surgeon was never called — drain loss near 10 mL/kg/hr and tamponade signs demand escalation (see ${c.hintCard}).`);
  }
  // MAP pass gate (audit 2026-12-12 loop 2D): overshoot hypertension
  // (or persistent hypotension) can never pass, however many other
  // markers look good — max-support LCOS previously scored 80/passed
  // at MAP 95. The MAP must finish inside the case band.
  const mapInBand = r.map >= c.mapLow && r.map <= c.mapHigh;
  if (!mapInBand) {
    feedback.push(
      `✗ Pass gate: mean BP ${r.map} is outside the case band (${c.mapLow}–${c.mapHigh}) — this case cannot pass until the MAP is inside the band.`,
    );
  }
  // Lactate pass gate (loop 7D): every case's own goal line is
  // lactate < 2, so it is a gate, not just 25 points — a case
  // cannot pass at lactate ≥ 2 however good the MAP looks.
  if (!lactateOk) {
    feedback.push(
      `✗ Pass gate: lactate ${r.lactate} is still ≥ 2 — this case cannot pass until the lactate is below 2.`,
    );
  }
  // PHT pH pass gate (loop 8D): the PHT card's own goal is pH
  // 7.4–7.45, so it is a gate like lactate, not just points — a
  // crisis cannot pass at pH 7.22 on saturations/CVP alone.
  const phtPhOk = c.kind !== "pht" || (r.ph >= 7.4 && r.ph <= 7.45);
  if (!phtPhOk) {
    feedback.push(
      `✗ Pass gate: pH ${r.ph.toFixed(2)} is outside the PHT card target 7.4–7.45 — this case cannot pass until the pH is inside the target.`,
    );
  }
  // Loop 9D gates: the ABG/support/rate markers that were
  // warning-only are pass gates in every case — non-PHT pH
  // 7.20–7.45 (LCOS previously passed at pH 7.03 and 7.58),
  // VIS ≤ 30 (previously passed at 37.5 on a warning), JET
  // rate < 160 even with AV synchrony (previously passed at
  // 185 via DDD 180), SpO₂ ≥ 90 (PHT ≥ 95), HR 80–180 and
  // urine output ≥ 1. Correct plays pass all five cases.
  const phOk = c.kind === "pht" ? phtPhOk : r.ph >= 7.2 && r.ph <= 7.45;
  if (c.kind !== "pht" && !phOk) {
    feedback.push(
      `✗ Pass gate: pH ${r.ph.toFixed(2)} is outside 7.20–7.45 — this case cannot pass with severe acidosis or alkalosis/over-ventilation.`,
    );
  }
  const visOk = r.vis <= 30;
  if (!visOk) {
    feedback.push(
      `✗ Pass gate: VIS ${r.vis} is above 30 — very high support cannot pass on markers alone; wean to ≤ 30 or change strategy (see ${c.hintCard}).`,
    );
  }
  const jetOk = c.kind !== "jet" || r.hr < 160;
  if (!jetOk) {
    feedback.push(
      `✗ Pass gate: JET rate ${r.hr} is not below 160 — AV synchrony at a fast pacing rate is not rate control.`,
    );
  }
  const spo2Ok = r.spo2 >= (c.kind === "pht" ? 95 : 90);
  if (!spo2Ok) {
    feedback.push(
      `✗ Pass gate: SpO₂ ${r.spo2}% is below ${c.kind === "pht" ? 95 : 90} — this case cannot pass hypoxaemic.`,
    );
  }
  const hrOk = r.hr >= 80 && r.hr <= 180;
  if (!hrOk) {
    feedback.push(
      `✗ Pass gate: heart rate ${r.hr} is outside 80–180 for this infant case.`,
    );
  }
  const uopOk = r.uop >= 1;
  if (!uopOk) {
    feedback.push(
      `✗ Pass gate: urine output ${r.uop} mL/kg/hr is still oliguric (< 1).`,
    );
  }
  // PHT CVP pass gate (loop 10D): CVP < 12 was score-only, so a
  // crisis could in principle pass at 80 with CVP still high.
  // The PHT card's own target (CVP falling, crisis reversed) is a
  // gate like SpO2/pH, not just 20 points.
  const phtCvpOk = c.kind !== "pht" || r.cvp < 12;
  if (!phtCvpOk) {
    feedback.push(
      `✗ Pass gate: CVP ${r.cvp} is still ≥ 12 — the PHT crisis is not reversed until CVP falls below 12 (see ${c.hintCard}).`,
    );
  }
  return {
    score,
    feedback,
    passed:
      score >= 70 && mapInBand && lactateOk && phOk && visOk &&
      jetOk && spo2Ok && hrOk && uopOk && phtCvpOk,
  };
}
