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
 *  - Oliguria flag < 1 mL/kg/hr: Fluid Balance chart (KDIGO).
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

/** Dose ranges from constants/infusions.ts (app data). Vasopressin in units/kg/min. */
export const INF_RANGES: Record<InfId, { label: string; min: number; max: number; unit: string; typical: number }> = {
  epinephrine: { label: "Epinephrine", min: 0.01, max: 1.0, unit: "mcg/kg/min", typical: 0.1 },
  milrinone: { label: "Milrinone", min: 0.1, max: 1.0, unit: "mcg/kg/min", typical: 0.375 },
  norepinephrine: { label: "Norepinephrine", min: 0.01, max: 2.0, unit: "mcg/kg/min", typical: 0.1 },
  dopamine: { label: "Dopamine", min: 2, max: 20, unit: "mcg/kg/min", typical: 5 },
  dobutamine: { label: "Dobutamine", min: 2, max: 20, unit: "mcg/kg/min", typical: 5 },
  vasopressin: { label: "Vasopressin", min: 0.0003, max: 0.002, unit: "units/kg/min", typical: 0.0005 },
};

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
    goal: "Goals: lactate < 2 · urine output ≥ 1 mL/kg/hr · MAP ≥ 40 — with inotropic support started (the LCOS card).",
    start: { hr: 168, map: 38, cvp: 7, spo2: 97, lactate: 4.2, uop: 0.3, drainMlKgHr: 1, paco2: 32, hco3: 15 },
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
    goal: "Goals: JET rate < 160, or AV synchrony restored by AV-sequential pacing · lactate < 2 (the JET card).",
    start: { hr: 185, map: 42, cvp: 11, spo2: 96, lactate: 2.8, uop: 0.5, drainMlKgHr: 0.5, paco2: 34, hco3: 17 },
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
  const ph = 6.1 + Math.log10(s.hco3 / (0.03 * s.paco2));
  const pao2 = pao2FromSpo2(s.spo2);
  if (ph < 7.2) warnings.push(`ABG pH ${ph.toFixed(2)} — severe acidosis.`);
  if (c.kind === "pht" && ph < 7.4) warnings.push(`ABG pH ${ph.toFixed(2)} — the PHT card targets pH 7.4–7.45: hand-ventilate with 100% oxygen at a fast rate to bring PaCO₂ down.`);
  if (s.lactate >= 2) warnings.push(`Lactate ${s.lactate.toFixed(1)} — the LCOS card: lactate should be < 2; tissues are under-supplied.`);
  if (s.uop < 1) warnings.push(`Urine output ${s.uop.toFixed(1)} mL/kg/hr — oliguria range (< 1, KDIGO flag in the Fluid Balance chart).`);
  if (c.kind === "tamponade" && s.cvp >= 14 && s.drainMlKgHr < 2) {
    warnings.push("Drain stopped while CVP rises and BP falls — tamponade picture. This is a surgical emergency.");
  }
  if (vis > 30) warnings.push(`VIS ${vis} — very high support (app VIS bands). More drug is not always more output — check the strategy against ${c.hintCard}.`);
  return {
    hr: Math.round(s.hr), rhythm, map: Math.round(s.map), cvp: Math.round(s.cvp),
    spo2: Math.round(s.spo2), lactate: Math.round(s.lactate * 10) / 10,
    uop: Math.round(s.uop * 10) / 10, drainMlKgHr: Math.round(s.drainMlKgHr * 10) / 10,
    ph: Math.round(ph * 100) / 100, paco2: Math.round(s.paco2), pao2,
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
    n.map = clamp(s.map + co * 55 + pureVasoconstrictor * 4 - (s.step >= 2 && co <= 0 ? 3 : 0), 22, 95);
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
    if (avPaced) rate = Math.min(rate, st.pacing.rate + 12);
    n.hr = clamp(rate, 105, 200);
    const controlled = n.hr < 160 || avPaced;
    n.map = clamp(s.map + (controlled ? 7 : -3) + (avPaced ? 5 : 0), 25, 95);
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
    n.map = clamp(s.map + recovery * 16, 22, 95);
    n.hr = clamp(s.hr - recovery * 18, 100, 190);
    n.lactate = clamp(s.lactate - recovery * 0.7, 0.8, 7);
    n.uop = clamp(s.uop + recovery * 0.5, 0.1, 2.2);
  }

  if (c.kind === "chb") {
    const capturing = st.pacing.mode !== "off" && st.pacing.mode !== "AAI" && st.pacing.outputMa >= c.captureThresholdMa;
    if (capturing) {
      n.hr = st.pacing.rate;
      n.map = clamp(s.map + 12, 30, 95);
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
      n.map = clamp(n.map + 8, 20, 98);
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
    if (st.handVentilating && st.fio2 >= 0.95) targetPaco2 *= 0.85;
    else if (!st.handVentilating && st.fio2 < 0.8) targetPaco2 = Math.max(targetPaco2, s.paco2 + 4);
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
  if (r.map >= 40) { score += 20; feedback.push(`✓ Mean BP ${r.map} — acceptable for age in this case.`); }
  else feedback.push(`✗ Mean BP ${r.map} — still low for this case.`);

  if (c.kind === "lcos") {
    const hasInodilator = (s.settings.infusions.milrinone ?? 0) > 0;
    const hasInotrope = (s.settings.infusions.epinephrine ?? 0) > 0 || (s.settings.infusions.dobutamine ?? 0) > 0 || (s.settings.infusions.dopamine ?? 0) > 0;
    if (hasInodilator || hasInotrope) { score += 40; feedback.push("✓ Inotropic support was started — output markers moved the right way."); }
    else feedback.push(`✗ No inotropic support was started (see ${c.hintCard}).`);
  }
  if (c.kind === "jet") {
    const rateOk = r.hr < 160 || r.avSynchrony;
    if (rateOk) { score += 40; feedback.push(`✓ JET controlled: rate ${r.hr}${r.avSynchrony ? " with AV synchrony restored by AV-sequential pacing" : ""}.`); }
    else feedback.push(`✗ JET rate ${r.hr} is still uncontrolled — cooling to 35 °C, reducing catecholamines, correcting K/Mg, amiodarone and AV-sequential pacing are the card's steps (see ${c.hintCard}).`);
  }
  if (c.kind === "pht") {
    if (r.spo2 >= 95 && r.cvp < 12) { score += 40; feedback.push("✓ Crisis reversed: saturations back in the high 90s and CVP falling (PHT card targets)."); }
    else feedback.push(`✗ Crisis not reversed: SpO₂ ${r.spo2}%, CVP ${r.cvp} — 100% oxygen hand ventilation, sedation bolus and senior help (see ${c.hintCard}).`);
  }
  if (c.kind === "chb") {
    if (r.paced && r.hr >= 90) { score += 40; feedback.push(`✓ Pacing captured at ${r.hr}/min — rate and output restored.`); }
    else feedback.push(`✗ No effective ventricular pacing — complete block needs VVI or AV-sequential (DDD) pacing above the capture threshold (see ${c.hintCard}). AAI cannot help: it paces the atrium only.`);
  }
  if (c.kind === "tamponade") {
    if (s.settings.surgeonCalled) { score += 40; feedback.push("✓ The surgeon was called — recognition and escalation is the treatment-critical step (Drain Tracker: 10 mL/kg/hr in the first hour, and tamponade signs)."); }
    else feedback.push(`✗ The surgeon was never called — drain loss near 10 mL/kg/hr and tamponade signs demand escalation (see ${c.hintCard}).`);
  }
  return { score, feedback, passed: score >= 70 };
}
