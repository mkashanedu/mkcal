/**
 * Ventilator Simulator (Training) — deterministic, rule-based engine.
 *
 * ORIGINAL implementation for training. It is a SIMPLIFIED MODEL:
 * the response rules below are teaching approximations, labelled as
 * such in the UI and the build report. Not for patient care.
 *
 * Constants traced to this app's own data:
 *  - Vt bands, Pplat target < 28 (limit ≤ 30), driving pressure ≤ 15,
 *    PEEP ≥ 5, SpO₂ 92–98 (mild–moderate PARDS) and 88–92 (severe
 *    PARDS), permissive hypercapnia pH ≥ 7.20 (7.15 severe):
 *    Ventilator & ABG module (PALICC 2023 · Harriet Lane 24e).
 *  - Age rate guide: Vent Starter card (lib/ventStarter.ts).
 *  - pH from PaCO₂ + HCO₃: Henderson–Hasselbalch, the same relation
 *    the app's ABG Analyzer uses for its consistency check.
 *  - Post-op SpO₂ target "Normal >95%": lesion pathways.
 * Modelling simplifications (labelled, NOT sourced physiology):
 *  - per-case compliance / shunt / dead-space numbers, the recruitment
 *    drift per 15-minute step, the SpO₂ curve (standard Hill-type
 *    approximation, P50 26.6 mmHg), the HR response to hypoxaemia, and
 *    case SpO₂ targets where no sourced band exists (bronchiolitis,
 *    neonatal RDS).
 */

export type VentMode = "volume" | "pressure" | "simv";

export interface VentSettings {
  mode: VentMode;
  fio2: number; // 0.21–1.0
  peep: number; // cmH2O
  vtMlKg: number; // volume / SIMV mode
  pinsp: number; // pressure mode: inspiratory pressure ABOVE PEEP (Hamilton C3 convention)
  rate: number; // set rate (f) /min
  tiSec: number; // inspiratory time
  triggerLMin: number; // flow trigger (display convention, C3-style)
}

export interface VentCase {
  id: string;
  title: string;
  ageLabel: string;
  weightKg: number;
  story: string;
  /** chest X-ray schematic kind (original labelled SVG in the UI) */
  cxr: "hyperinflation" | "ards" | "consolidation" | "postop" | "rds";
  cxrCaption: string;
  // physiology parameters (simplified model — see header)
  complianceMlPerCm: number; // total lung compliance mL/cmH2O
  resistanceFactor: number; // added pressure above plateau (flow/resistive)
  deadSpaceMl: number; // anatomic + apparatus, combined (simplification)
  baseShunt: number; // 0–1 effective shunt at step 0
  recruitGain: number; // shunt reduction when fully recruited
  recruitPeep: number; // PEEP at/above which recruitment progresses
  hco3: number;
  /** PaO₂ (mmHg) at the case's initial settings — model anchor (simplification) */
  pao2Anchor: number;
  hrBase: number;
  /** spontaneous breaths/min added in SIMV (simplification) */
  spontRate: number;
  // starting point (the "wrong-ish" initial settings the learner inherits)
  initial: VentSettings;
  initialNote: string;
  // targets (scoring)
  spo2Low: number;
  spo2High: number;
  spo2TargetLabel: string;
  vtLow: number;
  vtHigh: number;
  vtTargetLabel: string;
  hintTopicId: string; // study topic id for the hint link
  hintLabel: string;
}

export const VENT_CASES: VentCase[] = [
  {
    id: "bronchiolitis",
    title: "Severe Bronchiolitis — Infant",
    ageLabel: "4 months",
    weightKg: 5,
    story:
      "A 4-month-old with severe viral bronchiolitis, intubated for apnoeas and exhaustion. Obstructive physiology: air trapping is the danger — expiratory time must stay long.",
    cxr: "hyperinflation",
    cxrCaption: "Hyperinflated lungs, flattened diaphragms (schematic)",
    complianceMlPerCm: 2.5,
    resistanceFactor: 9,
    deadSpaceMl: 12,
    baseShunt: 0.18,
    recruitGain: 0.05,
    recruitPeep: 5,
    hco3: 22,
    pao2Anchor: 65,
    hrBase: 150,
    spontRate: 6,
    initial: { mode: "volume", fio2: 0.5, peep: 5, vtMlKg: 7, pinsp: 19, rate: 40, tiSec: 0.8, triggerLMin: 1 },
    initialNote: "Rate 40 with Ti 0.8 s leaves a very short expiratory time for obstructed lungs.",
    spo2Low: 90,
    spo2High: 96,
    spo2TargetLabel: "Case target 90–96% (simplified model target)",
    vtLow: 6,
    vtHigh: 8,
    vtTargetLabel: "Vt 6–8 mL/kg (Ventilator module — normal lungs)",
    hintTopicId: "vent-basics",
    hintLabel: "Ventilator Basics study topic",
  },
  {
    id: "ards",
    title: "Moderate–Severe ARDS",
    ageLabel: "6 years",
    weightKg: 20,
    story:
      "A 6-year-old with PARDS after sepsis. Low compliance, oxygenation failure. Lung-protective ventilation: small Vt, plateau and driving pressure limits, PEEP titrated to FiO₂.",
    cxr: "ards",
    cxrCaption: "Bilateral diffuse infiltrates / white-out (schematic)",
    complianceMlPerCm: 8,
    resistanceFactor: 4,
    deadSpaceMl: 45,
    baseShunt: 0.38,
    recruitGain: 0.16,
    recruitPeep: 10,
    hco3: 20,
    pao2Anchor: 58,
    hrBase: 130,
    spontRate: 2,
    initial: { mode: "volume", fio2: 0.8, peep: 5, vtMlKg: 9, pinsp: 25, rate: 22, tiSec: 0.9, triggerLMin: 1 },
    initialNote: "Vt 9 mL/kg with PEEP 5 — too big and too little PEEP for this lung.",
    spo2Low: 88,
    spo2High: 92,
    spo2TargetLabel: "SpO₂ 88–92% acceptable in severe PARDS (PALICC 2023, Ventilator module)",
    vtLow: 4,
    vtHigh: 6,
    vtTargetLabel: "Vt 4–6 mL/kg in severe PARDS (Ventilator module)",
    hintTopicId: "vent-basics",
    hintLabel: "Ventilator Basics study topic",
  },
  {
    id: "pneumonia",
    title: "Bacterial Pneumonia with Consolidation",
    ageLabel: "3 years",
    weightKg: 14,
    story:
      "A 3-year-old with lobar bacterial pneumonia and consolidation, intubated for hypoxaemia and increased work of breathing. One lung region is consolidated; the rest is recruitable.",
    cxr: "consolidation",
    cxrCaption: "Dense lobar consolidation, one side (schematic)",
    complianceMlPerCm: 7,
    resistanceFactor: 4,
    deadSpaceMl: 32,
    baseShunt: 0.28,
    recruitGain: 0.1,
    recruitPeep: 8,
    hco3: 23,
    pao2Anchor: 62,
    hrBase: 135,
    spontRate: 4,
    initial: { mode: "volume", fio2: 0.6, peep: 5, vtMlKg: 8, pinsp: 21, rate: 24, tiSec: 0.8, triggerLMin: 1 },
    initialNote: "PEEP 5 is below what the consolidated, recruitable lung needs.",
    spo2Low: 92,
    spo2High: 98,
    spo2TargetLabel: "SpO₂ 92–98% (PALICC mild–moderate band, Ventilator module)",
    vtLow: 6,
    vtHigh: 8,
    vtTargetLabel: "Vt 6–8 mL/kg (Ventilator module)",
    hintTopicId: "vent-basics",
    hintLabel: "Ventilator Basics study topic",
  },
  {
    id: "postop-cardiac",
    title: "Post-Op Cardiac — Low Compliance",
    ageLabel: "8 months, post VSD repair",
    weightKg: 7,
    story:
      "An 8-month-old back from theatre after VSD closure on bypass. Lungs are stiff from bypass and fluid; saturations should be normal (>95%) after a biventricular repair — but pressures must stay gentle.",
    cxr: "postop",
    cxrCaption: "Post-op chest: lines, drains, hazy lung fields (schematic)",
    complianceMlPerCm: 3.5,
    resistanceFactor: 4,
    deadSpaceMl: 16,
    baseShunt: 0.22,
    recruitGain: 0.08,
    recruitPeep: 6,
    hco3: 24,
    pao2Anchor: 70,
    hrBase: 145,
    spontRate: 3,
    initial: { mode: "volume", fio2: 0.5, peep: 4, vtMlKg: 8, pinsp: 22, rate: 28, tiSec: 0.7, triggerLMin: 1 },
    initialNote: "PEEP 4 is below the module minimum of 5 for a stiff post-bypass lung.",
    spo2Low: 95,
    spo2High: 100,
    spo2TargetLabel: "SpO₂ normal >95% after biventricular repair (lesion pathways)",
    vtLow: 6,
    vtHigh: 8,
    vtTargetLabel: "Vt 6–8 mL/kg (Ventilator module)",
    hintTopicId: "vent-basics",
    hintLabel: "Ventilator Basics study topic",
  },
  {
    id: "rds",
    title: "Neonatal RDS — Preterm",
    ageLabel: "30 weeks, day 1",
    weightKg: 1.4,
    story:
      "A 30-week preterm baby with respiratory distress syndrome, intubated and given surfactant (formulary entry: beractant 100 mg/kg intratracheal). Compliance improves after surfactant — settings must come down as it works.",
    cxr: "rds",
    cxrCaption: "Diffuse ground-glass / white-out, low volumes (schematic)",
    complianceMlPerCm: 0.7,
    resistanceFactor: 5,
    deadSpaceMl: 4,
    baseShunt: 0.3,
    recruitGain: 0.14,
    recruitPeep: 5,
    hco3: 21,
    pao2Anchor: 55,
    hrBase: 155,
    spontRate: 0,
    initial: { mode: "pressure", fio2: 0.6, peep: 5, vtMlKg: 6, pinsp: 19, rate: 50, tiSec: 0.35, triggerLMin: 1 },
    initialNote: "Pressure mode at PIP 24 — watch what Vt that delivers as compliance changes.",
    spo2Low: 88,
    spo2High: 95,
    spo2TargetLabel: "Case target 88–95% (simplified model target — no sourced neonatal band in the app)",
    vtLow: 4,
    vtHigh: 6,
    vtTargetLabel: "Vt 4–6 mL/kg (small-lung protective band, Ventilator module severe-PARDS row — applied here as a simplification)",
    hintTopicId: "neonatal-rds",
    hintLabel: "Neonatal RDS & Surfactant study topic",
  },
];

export interface VentState {
  step: number; // 15-minute steps completed (max 4 = 1 hour)
  recruit: number; // 0–1 recruitment progress
  settings: VentSettings;
}

export function initialVentState(c: VentCase): VentState {
  return { step: 0, recruit: 0, settings: { ...c.initial } };
}

export interface VentResult {
  vtMl: number;
  vtMlKg: number;
  pip: number;
  pplat: number;
  driving: number;
  map: number;
  teSec: number;
  autoPeep: boolean;
  minuteVentMl: number;
  alveolarVentMl: number;
  totalRate: number;
  mvL: number;
  vaL: number;
  vdMl: number;
  anatomicVdMl: number;
  vdVt: number;
  cstat: number;
  cdyn: number;
  resistance: number;
  flowLs: number;
  oi: number;
  pf: number;
  ieText: string;
  pao2: number;
  spo2: number;
  paco2: number;
  ph: number;
  hr: number;
  warnings: string[];
  alarms: string[];
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

import {
  alveolarVentL,
  anatomicDeadSpaceMl,
  airwayResistance,
  dynamicCompliance,
  ieFromRateTi,
  inspiratoryFlowLs,
  meanAirwayPressure,
  minuteVentL,
  oxygenationIndex,
  pfRatio,
  ppeakPressureControl,
  staticCompliance,
  vdVtRatio,
} from "./ventCalc";

/** SpO₂ from PaO₂ — standard Hill-type dissociation approximation (simplification). */
export function spo2FromPao2(pao2: number): number {
  const p50 = 26.6;
  const n = 2.7;
  const s = Math.pow(pao2, n) / (Math.pow(pao2, n) + Math.pow(p50, n));
  return Math.round(clamp(s * 100, 40, 100));
}

/** Core deterministic step computation. Pure — same inputs, same outputs. */
export function computeVent(c: VentCase, s: VentState): VentResult {
  const st = s.settings;
  const comp = c.complianceMlPerCm;
  const totalRate = st.mode === "simv" ? st.rate + c.spontRate : st.rate;
  let vtMl: number;
  let pip: number;
  let pplat: number;
  if (st.mode === "pressure") {
    // Hamilton C3 convention: Pinsp is pressure ABOVE PEEP, so
    // Ppeak = Pinsp + PEEP (verified formula layer, lib/ventCalc.ts).
    pip = ppeakPressureControl(st.pinsp, st.peep);
    vtMl = Math.max(0, st.pinsp) * comp;
    pplat = st.peep + vtMl / comp;
  } else {
    vtMl = st.vtMlKg * c.weightKg;
    pplat = st.peep + vtMl / comp;
    pip = pplat + c.resistanceFactor;
  }
  const vtMlKg = vtMl / c.weightKg;
  const driving = pplat - st.peep;
  const ie = ieFromRateTi(totalRate, st.tiSec);
  const teSec = Math.max(0.05, ie.teSec);
  const map = meanAirwayPressure(pip, st.peep, st.tiSec, teSec);

  // Air trapping: expiratory time too short for the case's emptying need.
  // Obstructive physiology (high resistanceFactor) needs Te ≥ 3× Ti as a
  // teaching rule (module: asthma I:E 1:3–1:4); other cases need Te ≥ Ti.
  const teNeeded = c.resistanceFactor >= 8 ? st.tiSec * 3 : st.tiSec;
  const autoPeep = teSec < teNeeded;

  // Ventilation → PaCO₂ (inverse to alveolar ventilation; case baseline
  // is defined so the initial state is self-consistent — simplification).
  const alveolarVentMl = Math.max(50, totalRate * Math.max(0, vtMl - c.deadSpaceMl));
  const refAlveolar = c.initial.rate * Math.max(1, (c.initial.mode === "pressure"
    ? Math.max(0, c.initial.pinsp) * comp
    : c.initial.vtMlKg * c.weightKg) - c.deadSpaceMl);
  const refPaco2 = 55; // every case starts hypercapnic-ish; see case stories
  let paco2 = (refPaco2 * refAlveolar) / alveolarVentMl;
  if (autoPeep) paco2 *= 1.12; // trapped gas ventilates poorly (simplification)
  paco2 = clamp(paco2, 18, 120);

  // Oxygenation (simplification, anchored): PaO₂ scales from the
  // case anchor by the alveolar-gas-equation ratio (FiO₂ and PaCO₂
  // effects), a mean-airway-pressure factor and a recruitment factor
  // (effective shunt falling as recruitment progresses). Monotonic in
  // FiO₂, MAP and recruitment by construction.
  const shunt = clamp(c.baseShunt - s.recruit * c.recruitGain, 0.03, 0.6);
  const pao2Alv = st.fio2 * 713 - paco2 / 0.8;
  const init = c.initial;
  const initVtMl = init.mode === "pressure" ? Math.max(0, init.pinsp) * comp : init.vtMlKg * c.weightKg;
  const initPplat = init.peep + initVtMl / comp;
  const initPip = init.mode === "pressure" ? ppeakPressureControl(init.pinsp, init.peep) : initPplat + c.resistanceFactor;
  const initIe = ieFromRateTi(init.rate, init.tiSec);
  const initMap = meanAirwayPressure(initPip, init.peep, init.tiSec, Math.max(0.05, initIe.teSec));
  const initAlv = init.fio2 * 713 - 55 / 0.8;
  const recruitFactor = (1 - shunt) / (1 - c.baseShunt);
  const pao2 = clamp(
    c.pao2Anchor * (pao2Alv / initAlv) * (1 + (map - initMap) * 0.03) * recruitFactor,
    22,
    600,
  );
  const spo2 = spo2FromPao2(pao2);

  // pH — Henderson–Hasselbalch (same relation as the ABG Analyzer).
  const ph = 6.1 + Math.log10(c.hco3 / (0.03 * paco2));

  // HR rises as SpO₂ falls below the case target (simplification).
  const hr = Math.round(c.hrBase + Math.max(0, c.spo2Low - spo2) * 2);

  const warnings: string[] = [];
  const alarms: string[] = [];
  if (pplat > 30) alarms.push(`Plateau pressure ${pplat.toFixed(0)} cmH₂O exceeds the ≤30 limit (PALICC) — reduce Vt / driving pressure.`);
  else if (pplat > 28) warnings.push(`Plateau pressure ${pplat.toFixed(0)} cmH₂O is above the <28 target (PALICC) — reduce Vt or driving pressure.`);
  if (driving > 15) warnings.push(`Driving pressure ${driving.toFixed(0)} cmH₂O exceeds the ≤15 target — smaller Vt or more PEEP-driven recruitment.`);
  if (vtMlKg > 10) alarms.push(`Vt ${vtMlKg.toFixed(1)} mL/kg — severe overdistension / air-leak risk. Reduce Vt now.`);
  else if (vtMlKg > c.vtHigh) warnings.push(`Vt ${vtMlKg.toFixed(1)} mL/kg is above the case band (${c.vtTargetLabel}).`);
  if (vtMlKg < c.vtLow) warnings.push(`Vt ${vtMlKg.toFixed(1)} mL/kg is below the case band (${c.vtTargetLabel}) — ventilation may suffer.`);
  if (autoPeep) alarms.push("Auto-PEEP risk: expiratory time is too short — air trapping. Lower the rate or shorten Ti to lengthen Te.");
  if (st.peep < 5) warnings.push("PEEP below 5 cmH₂O — the module minimum; derecruitment risk.");
  if (spo2 < c.spo2Low) alarms.push(`SpO₂ ${spo2}% is below the case target (${c.spo2TargetLabel}).`);
  if (ph < 7.15) alarms.push(`pH ${ph.toFixed(2)} — severe acidosis, below even the severe-PARDS permissive floor of 7.15.`);
  else if (ph < 7.2) warnings.push(`pH ${ph.toFixed(2)} — below the permissive-hypercapnia floor of 7.20. Improve ventilation.`);
  if (paco2 > 70) warnings.push(`PaCO₂ ${paco2.toFixed(0)} mmHg is high — check minute ventilation and dead space.`);

  const flowLs = inspiratoryFlowLs(vtMl, st.tiSec);
  return {
    vtMl, vtMlKg, pip, pplat, driving, map, teSec, autoPeep,
    minuteVentMl: totalRate * vtMl, alveolarVentMl, pao2, spo2, paco2,
    ph: Math.round(ph * 100) / 100, hr, warnings, alarms,
    totalRate,
    mvL: minuteVentL(totalRate, vtMl),
    vaL: alveolarVentL(totalRate, vtMl, c.deadSpaceMl),
    vdMl: c.deadSpaceMl,
    anatomicVdMl: anatomicDeadSpaceMl(c.weightKg),
    vdVt: vdVtRatio(c.deadSpaceMl, vtMl),
    cstat: staticCompliance(vtMl, pplat, st.peep),
    cdyn: dynamicCompliance(vtMl, pip, st.peep),
    resistance: airwayResistance(pip, pplat, flowLs),
    flowLs,
    oi: oxygenationIndex(map, st.fio2, pao2),
    pf: pfRatio(pao2, st.fio2),
    ieText: ie.text,
  };
}

/** Advance one 15-minute step: recruitment drifts toward/away from target. */
export function advanceVent(c: VentCase, s: VentState): VentState {
  const r = computeVent(c, s);
  const canRecruit = s.settings.peep >= c.recruitPeep && r.pplat <= 30;
  const recruit = clamp(s.recruit + (canRecruit ? 0.34 : -0.17), 0, 1);
  return { step: Math.min(4, s.step + 1), recruit, settings: s.settings };
}

export interface VentScore {
  score: number; // 0–100
  feedback: string[];
  passed: boolean;
}

/** End-of-case scoring against the case targets. */
export function scoreVent(c: VentCase, s: VentState): VentScore {
  const r = computeVent(c, s);
  const feedback: string[] = [];
  let score = 0;
  if (r.spo2 >= c.spo2Low && r.spo2 <= c.spo2High) {
    score += 30;
    feedback.push(`✓ Oxygenation: SpO₂ ${r.spo2}% is inside the target (${c.spo2TargetLabel}).`);
  } else {
    feedback.push(`✗ Oxygenation: SpO₂ ${r.spo2}% is outside the target (${c.spo2TargetLabel}). Adjust FiO₂ and mean airway pressure (PEEP).`);
  }
  if (r.ph >= 7.2 && r.ph <= 7.45) {
    score += 25;
    feedback.push(`✓ Ventilation: pH ${r.ph.toFixed(2)} is in the acceptable band (≥7.20 permissive floor).`);
  } else {
    feedback.push(`✗ Ventilation: pH ${r.ph.toFixed(2)} (PaCO₂ ${r.paco2.toFixed(0)}) is outside the acceptable band — change effective minute ventilation: rate × (Vt − dead space).`);
  }
  if (r.vtMlKg >= c.vtLow && r.vtMlKg <= c.vtHigh) {
    score += 20;
    feedback.push(`✓ Tidal volume: ${r.vtMlKg.toFixed(1)} mL/kg is inside the case band (${c.vtTargetLabel}).`);
  } else {
    feedback.push(`✗ Tidal volume: ${r.vtMlKg.toFixed(1)} mL/kg is outside the case band (${c.vtTargetLabel}).`);
  }
  if (r.pplat <= 28 && r.driving <= 15) {
    score += 25;
    feedback.push(`✓ Pressures: plateau ${r.pplat.toFixed(0)} cmH₂O (<28) and driving pressure ${r.driving.toFixed(0)} cmH₂O (≤15) are within PALICC limits.`);
  } else {
    feedback.push(`✗ Pressures: plateau ${r.pplat.toFixed(0)} cmH₂O / driving ${r.driving.toFixed(0)} cmH₂O exceed PALICC limits (plateau <28, driving ≤15).`);
  }
  if (r.autoPeep) feedback.push("✗ Air trapping (auto-PEEP) is still present — lengthen expiratory time.");
  return { score, feedback, passed: score >= 70 && r.alarms.length === 0 };
}

/**
 * Waveform sample points (0–100 x, value arrays) for the UI's original
 * SVG traces. Pressure: rise → hold → fall to PEEP. Flow: inspiratory
 * square-ish, expiratory decay that fails to reach zero when trapping.
 */
export function waveformPoints(
  c: VentCase,
  s: VentState,
  r: VentResult,
): { pressure: number[]; flow: number[] } {
  const st = s.settings;
  const tTotal = 60 / st.rate;
  const inspFrac = clamp(st.tiSec / tTotal, 0.05, 0.9);
  const pressure: number[] = [];
  const flow: number[] = [];
  const N = 50;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    if (t < inspFrac * 0.25) pressure.push(st.peep + (r.pip - st.peep) * (t / (inspFrac * 0.25)));
    else if (t < inspFrac) pressure.push(r.pip);
    else if (t < inspFrac + 0.08) pressure.push(r.pip - (r.pip - st.peep) * ((t - inspFrac) / 0.08));
    else pressure.push(st.peep);
    if (t < inspFrac) flow.push(60 + 20 * Math.sin((t / inspFrac) * Math.PI * 0.5));
    else {
      const et = (t - inspFrac) / (1 - inspFrac);
      const base = -70 * Math.exp(-3 * et);
      flow.push(r.autoPeep ? base - 12 * (1 - et) : base);
    }
  }
  return { pressure, flow };
}
