/**
 * Ventilator Simulator (Training) — deterministic, rule-based engine.
 *
 * ORIGINAL implementation for training. It is a SIMPLIFIED MODEL:
 * the response rules below are teaching approximations, labelled as
 * such in the UI and the build report. Not for patient care.
 *
 * Constants traced to this app's own data:
 *  - Vt bands, plateau ≤ 28, driving pressure ≤ 15, SpO₂ 92–97
 *    (mild–moderate PARDS) and 88–92 (severe PARDS), permissive
 *    hypercapnia pH floor 7.20: PALICC-2. (Harriet Lane 24e sets no
 *    Vt/plateau/driving-pressure targets — do not cite it for these.)
 *    PEEP ≥ 5 warning is the app module's working minimum (PALICC-
 *    based; Harriet Lane initial PEEP is 3–5).
 *  - Age rate guide: Vent Starter card (lib/ventStarter.ts).
 *  - pH from PaCO₂ + HCO₃: Henderson–Hasselbalch, the same relation
 *    the app's ABG Analyzer uses for its consistency check.
 *  - Post-op SpO₂ target "Normal >95%": lesion pathways.
 * Modelling simplifications (labelled, NOT sourced physiology):
 *  - per-case compliance / shunt / dead-space / CO₂-production
 *    numbers, the recruitment
 *    drift per 15-minute step, the SpO₂ curve (standard Hill-type
 *    approximation, P50 26.6 mmHg), the HR response to hypoxaemia, and
 *    case SpO₂ targets where no sourced band exists (bronchiolitis,
 *    neonatal RDS).
 *  - CO₂ model (audit 2026-12-12 fix): PaCO₂ = 863 × VCO₂ / alveolar
 *    ventilation (mL/min), with a per-case VCO₂ (mL/kg/min, higher in
 *    neonates) and dead space rescaled so protective settings pass:
 *    RDS at neonatal rate/Vt, ARDS at rate ≤ 30 with permissive
 *    hypercapnia. The previous anchor-to-initial model made RDS
 *    mathematically unpassable and ARDS pass only at rate ≥ 40.
 *  - Surfactant response (RDS): compliance rises as recruitment steps
 *    run (×1.8 when fully recruited), so unchanged Pinsp delivers a
 *    rising Vt — settings must come down, as the story says.
 *  - Trigger is wired in SIMV: a higher (less sensitive) flow trigger
 *    misses spontaneous breaths, scaling the effective spontaneous
 *    rate. In (S)CMV/PCV+ it is display-only and labelled as such.
 *    P ramp / ETS shape traces only and are labelled trace-only.
 *  - Round 4 (Hamilton C3 parameter completion): pressure support in
 *    SIMV delivers a spontaneous tidal volume of PS × the case's own
 *    compliance (the same compliance every other breath uses — no new
 *    physiology); spontaneous breaths add their own Vt × rate to
 *    minute and alveolar ventilation. P ramp only shapes the drawn
 *    pressure rise; ETS only sets where the drawn PS breath cycles
 *    off (flow decay time constant 0.35 s). The apnea watch monitors
 *    SPONTANEOUS breaths in SIMV: a case declares its longest
 *    spontaneous pause (bronchiolitis — its story is apnoeas); a
 *    longer set apnea time stays silent, a shorter one alarms while
 *    the mandatory backup breaths continue at the set rate.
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
  ps: number; // pressure support ABOVE PEEP for SIMV spontaneous breaths, cmH2O
  rampMs: number; // P ramp / rise time, ms — shapes the pressure rise in PC + PS breaths
  etsPct: number; // expiratory trigger sensitivity, % of peak flow — cycles PS breaths off
  plimit: number; // high-pressure alarm limit (P limit), cmH2O
  apneaSec: number; // apnea backup time, s — spontaneous-breath watch (all modes)
}

export interface VentCase {
  id: string;
  title: string;
  ageLabel: string;
  weightKg: number;
  story: string;
  /** chest X-ray kind — selects the case's real film in the UI (the
   *  post-op case keeps a labelled schematic: no open-licence film) */
  cxr: "hyperinflation" | "ards" | "consolidation" | "postop" | "rds";
  cxrCaption: string;
  // physiology parameters (simplified model — see header)
  complianceMlPerCm: number; // total lung compliance mL/cmH2O
  resistanceFactor: number; // added pressure above plateau (flow/resistive)
  deadSpaceMl: number; // anatomic + apparatus, combined (simplification)
  vco2MlKgMin: number; // CO2 production mL/kg/min (simplification; neonates higher)
  baseShunt: number; // 0–1 effective shunt at step 0
  recruitGain: number; // shunt reduction when fully recruited
  recruitPeep: number; // PEEP at/above which recruitment progresses
  hco3: number;
  /** PaO₂ (mmHg) at the case's initial settings — model anchor (simplification) */
  pao2Anchor: number;
  hrBase: number;
  /** spontaneous breaths/min added in SIMV (simplification) */
  spontRate: number;
  /** longest spontaneous pause (s) the case's patient makes — the
   *  SIMV apnea watch compares the set apnea time against it
   *  (simplification; bronchiolitis only — its story is apnoeas) */
  apneaPauseSec: number;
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
    vco2MlKgMin: 6,
    baseShunt: 0.18,
    recruitGain: 0.05,
    recruitPeep: 5,
    hco3: 22,
    pao2Anchor: 65,
    hrBase: 150,
    spontRate: 6,
    apneaPauseSec: 18,
    initial: { mode: "volume", fio2: 0.5, peep: 5, vtMlKg: 7, pinsp: 19, rate: 40, tiSec: 0.8, triggerLMin: 1, ps: 10, rampMs: 100, etsPct: 25, plimit: 40, apneaSec: 15 },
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
    vco2MlKgMin: 5,
    baseShunt: 0.38,
    recruitGain: 0.16,
    recruitPeep: 10,
    hco3: 20,
    pao2Anchor: 58,
    hrBase: 130,
    spontRate: 2,
    apneaPauseSec: 9,
    initial: { mode: "volume", fio2: 0.8, peep: 5, vtMlKg: 9, pinsp: 25, rate: 22, tiSec: 0.9, triggerLMin: 1, ps: 10, rampMs: 100, etsPct: 25, plimit: 40, apneaSec: 15 },
    initialNote: "Vt 9 mL/kg with PEEP 5 — too big and too little PEEP for this lung.",
    spo2Low: 88,
    spo2High: 92,
    spo2TargetLabel: "SpO₂ 88–92% acceptable in severe PARDS (PALICC-2)",
    vtLow: 4,
    vtHigh: 6,
    vtTargetLabel: "Vt 4–6 mL/kg case band (PALICC-2: generally 6–8, below 6 if needed for pressure limits, caution below 4)",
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
    vco2MlKgMin: 5,
    baseShunt: 0.28,
    recruitGain: 0.1,
    recruitPeep: 8,
    hco3: 23,
    pao2Anchor: 62,
    hrBase: 135,
    spontRate: 4,
    apneaPauseSec: 9,
    initial: { mode: "volume", fio2: 0.6, peep: 5, vtMlKg: 8, pinsp: 21, rate: 24, tiSec: 0.8, triggerLMin: 1, ps: 10, rampMs: 100, etsPct: 25, plimit: 40, apneaSec: 15 },
    initialNote: "PEEP 5 is below what the consolidated, recruitable lung needs.",
    spo2Low: 92,
    spo2High: 97, // matches the 92–97% label below (loop 3D: 98 must alarm as hyperoxia)
    spo2TargetLabel: "SpO₂ 92–97% (PALICC-2 mild–moderate band)",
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
    vco2MlKgMin: 6,
    baseShunt: 0.22,
    recruitGain: 0.08,
    recruitPeep: 6,
    hco3: 24,
    pao2Anchor: 70,
    hrBase: 145,
    spontRate: 3,
    apneaPauseSec: 9,
    initial: { mode: "volume", fio2: 0.5, peep: 4, vtMlKg: 8, pinsp: 22, rate: 28, tiSec: 0.7, triggerLMin: 1, ps: 10, rampMs: 100, etsPct: 25, plimit: 40, apneaSec: 15 },
    initialNote: "PEEP 4 is below the module minimum of 5 for a stiff post-bypass lung.",
    spo2Low: 96, // label is ">95%": 95 itself is below target (loop 4D)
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
    deadSpaceMl: 2.8, // ≈2 mL/kg anatomic, low-dead-space neonatal circuit (rescaled, audit fix)
    vco2MlKgMin: 7.5,
    baseShunt: 0.3,
    recruitGain: 0.14,
    recruitPeep: 5,
    hco3: 21,
    pao2Anchor: 55,
    hrBase: 155,
    spontRate: 0,
    apneaPauseSec: 9,
    initial: { mode: "pressure", fio2: 0.6, peep: 5, vtMlKg: 6, pinsp: 19, rate: 50, tiSec: 0.35, triggerLMin: 1, ps: 10, rampMs: 100, etsPct: 25, plimit: 40, apneaSec: 15 },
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
  /** spontaneous-breath tidal volume in SIMV (PS × case compliance); 0 otherwise */
  spontVtMl: number;
  /** the case's spontaneous rate counted in SIMV; 0 in other modes */
  spontRate: number;
  /** highest pressure any breath reaches: max(mandatory Ppeak, PEEP + PS) */
  peakPressure: number;
  /** Apnea watch fired (all modes): the case's longest spontaneous pause
   *  exceeds the set apnea time (backup breaths continue) */
  apnea: boolean;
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
  // Surfactant response (RDS): compliance improves as steps run.
  const comp = c.complianceMlPerCm * (c.id === "rds" ? 1 + 0.8 * s.recruit : 1);
  // Trigger sensitivity (SIMV): 1 L/min = baseline; a less sensitive
  // (higher) trigger misses spontaneous breaths.
  const triggerFactor = Math.min(1.1, Math.max(0.4, 1.2 - 0.2 * st.triggerLMin));
  const effectiveSpontRate = st.mode === "simv" ? Math.round(c.spontRate * triggerFactor * 10) / 10 : 0;
  const totalRate = st.rate + effectiveSpontRate;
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

  // Round 4 — pressure support (SIMV only): each spontaneous breath
  // takes PS × the case's own compliance (the same compliance every
  // other breath uses), and those breaths ventilate too — they add
  // their own Vt × rate to minute and alveolar ventilation below.
  const spontRate = effectiveSpontRate;
  const spontVtMl = st.mode === "simv" ? Math.max(0, st.ps) * comp : 0;
  /** Highest pressure any breath reaches: mandatory peak vs PEEP + PS. */
  const peakPressure = Math.max(pip, st.mode === "simv" ? st.peep + Math.max(0, st.ps) : pip);
  /** Apnea watch: the case's longest spontaneous pause vs the set time. */
  // Apnea watch runs in EVERY mode (audit 2026-12-12 loop 2D): the
  // Hamilton apnea backup watches for spontaneous pauses regardless of
  // the mandatory mode, and the apnea-time control is shown in all
  // modes — gating it to SIMV hid the alarm in volume/pressure modes.
  const apnea = c.apneaPauseSec > 0 && c.apneaPauseSec > st.apneaSec;

  const ie = ieFromRateTi(totalRate, st.tiSec);
  const teSec = Math.max(0.05, ie.teSec);
  const map = meanAirwayPressure(pip, st.peep, st.tiSec, teSec);

  // Air trapping: expiratory time too short for the case's emptying need.
  // Obstructive physiology (high resistanceFactor) needs Te ≥ 3× Ti as a
  // teaching rule (module: asthma I:E 1:3–1:4); other cases need Te ≥ Ti.
  const teNeeded = c.resistanceFactor >= 8 ? st.tiSec * 3 : st.tiSec;
  const autoPeep = teSec < teNeeded;

  // Ventilation → PaCO₂: alveolar gas relation PaCO₂ = 863 × VCO₂ / VA
  // (VCO₂ and VA in mL/min). Per-case VCO₂ is a labelled
  // simplification; the relation itself is standard physiology.
  const alveolarVentMl = Math.max(
    20,
    st.rate * Math.max(0, vtMl - c.deadSpaceMl) +
      spontRate * Math.max(0, spontVtMl - c.deadSpaceMl),
  );
  let paco2 = (863 * c.vco2MlKgMin * c.weightKg) / alveolarVentMl;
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
  const initVtMl = init.mode === "pressure" ? Math.max(0, init.pinsp) * c.complianceMlPerCm : init.vtMlKg * c.weightKg;
  const initPplat = init.peep + initVtMl / c.complianceMlPerCm;
  const initPip = init.mode === "pressure" ? ppeakPressureControl(init.pinsp, init.peep) : initPplat + c.resistanceFactor;
  const initIe = ieFromRateTi(init.rate, init.tiSec);
  const initMap = meanAirwayPressure(initPip, init.peep, init.tiSec, Math.max(0.05, initIe.teSec));
  const initAlv = init.fio2 * 713 - 40 / 0.8;
  const recruitFactor = (1 - shunt) / (1 - c.baseShunt);
  const pao2 = clamp(
    c.pao2Anchor * (pao2Alv / initAlv) * (1 + (map - initMap) * 0.03) * recruitFactor,
    22,
    600,
  );
  const spo2 = spo2FromPao2(pao2);

  // pH — Henderson–Hasselbalch (same relation as the ABG Analyzer).
  // Warnings/gates use the DISPLAYED (rounded) pH (loop 9D):
  // unrounded 7.196 shown as 7.20 must not warn "below the
  // 7.20 floor" while the pH gate passes it.
  const ph = Math.round((6.1 + Math.log10(c.hco3 / (0.03 * paco2))) * 100) / 100;

  // HR rises as SpO₂ falls below the case target (simplification).
  const hr = Math.round(c.hrBase + Math.max(0, c.spo2Low - spo2) * 2);

  const warnings: string[] = [];
  const alarms: string[] = [];
  if (pplat > 30) alarms.push(`Plateau pressure ${pplat.toFixed(0)} cmH₂O exceeds 30 cmH₂O (PALICC-2 limit ≤28) — reduce Vt / driving pressure.`);
  else if (pplat > 28) warnings.push(`Plateau pressure ${pplat.toFixed(0)} cmH₂O is above the PALICC-2 ≤28 limit — reduce Vt or driving pressure.`);
  if (driving > 15) warnings.push(`Driving pressure ${driving.toFixed(0)} cmH₂O exceeds the ≤15 target — smaller Vt or more PEEP-driven recruitment.`);
  if (vtMlKg > 10) alarms.push(`Vt ${vtMlKg.toFixed(1)} mL/kg — severe overdistension / air-leak risk. Reduce Vt now.`);
  else if (vtMlKg > c.vtHigh) warnings.push(`Vt ${vtMlKg.toFixed(1)} mL/kg is above the case band (${c.vtTargetLabel}).`);
  if (vtMlKg < c.vtLow) warnings.push(`Vt ${vtMlKg.toFixed(1)} mL/kg is below the case band (${c.vtTargetLabel}) — ventilation may suffer.`);
  // Spontaneous (PS) breaths are the same lung (loop 8D): their Vt
  // is judged against the same case band, with the same >10
  // mL/kg severe-overdistension alarm as mandatory breaths.
  if (st.mode === "simv") {
    const spontVtMlKg = spontVtMl / c.weightKg;
    if (spontVtMlKg > 10) alarms.push(`Spontaneous Vt ${spontVtMlKg.toFixed(1)} mL/kg — severe overdistension / air-leak risk. Reduce PS now.`);
    else if (spontVtMlKg > c.vtHigh) warnings.push(`Spontaneous Vt ${spontVtMlKg.toFixed(1)} mL/kg is above the case band (${c.vtTargetLabel}) — reduce PS.`);
    else if (spontVtMlKg < c.vtLow) warnings.push(`Spontaneous Vt ${spontVtMlKg.toFixed(1)} mL/kg is below the case band (${c.vtTargetLabel}) — increase PS to support the spontaneous breaths.`);
  }
  if (autoPeep) alarms.push("Auto-PEEP risk: expiratory time is too short — air trapping. Lower the rate or shorten Ti to lengthen Te.");
  if (st.peep < 5) warnings.push("PEEP below 5 cmH₂O — the module minimum; derecruitment risk.");
  if (spo2 < c.spo2Low) alarms.push(`SpO₂ ${spo2}% is below the case target (${c.spo2TargetLabel}).`);
  // Hyperoxia alarm (audit 2026-12-12 loop 2D): above-target SpO₂ on
  // high FiO₂ previously passed silently (FiO₂ 1.0 in ARDS/RDS scored
  // 70/passed). Oxygen is a drug — wean FiO₂ into the target band.
  if (spo2 > c.spo2High) alarms.push(`SpO₂ ${spo2}% is ABOVE the case target (${c.spo2TargetLabel}) — hyperoxia: wean FiO₂ down into the target band.`);
  if (ph < 7.15) alarms.push(`pH ${ph.toFixed(2)} — severe acidosis, well below the PALICC-2 permissive-hypercapnia floor of 7.20.`);
  else if (ph < 7.2) warnings.push(`pH ${ph.toFixed(2)} — below the PALICC-2 permissive-hypercapnia floor of 7.20. Improve ventilation.`);
  if (ph > 7.55) alarms.push(`pH ${ph.toFixed(2)} — severe respiratory alkalosis: over-ventilation. Reduce rate / Vt / Pinsp.`);
  else if (ph > 7.45) warnings.push(`pH ${ph.toFixed(2)} — respiratory alkalosis: minute ventilation is more than this case needs.`);
  if (paco2 > 70) warnings.push(`PaCO₂ ${paco2.toFixed(0)} mmHg is high — check minute ventilation and dead space.`);
  if (peakPressure > st.plimit) alarms.push(`Peak pressure ${peakPressure.toFixed(0)} cmH₂O exceeds the set P limit (${st.plimit} cmH₂O) — reduce Vt / pressure, or raise the limit deliberately.`);
  if (apnea) alarms.push(`Apnea watch: this patient pauses spontaneous breathing for up to ${c.apneaPauseSec} s — longer than the set apnea time (${st.apneaSec} s). Mandatory backup breaths continue at the set rate.`);
  if (st.mode === "simv" && st.ps <= 0 && c.spontRate > 0) warnings.push("Pressure support is 0 — the spontaneous breaths are unassisted. Set PS above PEEP to support them.");
  if (st.mode === "simv" && triggerFactor < 0.85 && c.spontRate > 0) warnings.push(`Flow trigger ${st.triggerLMin} L/min is insensitive — spontaneous breaths are being missed (effective spontaneous rate ${spontRate}/min of ${c.spontRate}/min). Lower the trigger.`);
  const cycleSec = st.rate > 0 ? 60 / st.rate : 0;
  if (st.tiSec >= cycleSec - 0.1) alarms.push(`Invalid combination: Ti ${st.tiSec}s leaves almost no expiratory time at rate ${st.rate}/min (cycle ${cycleSec.toFixed(2)}s). The ventilator enforces a minimum Te — shorten Ti or lower the rate.`);

  const flowLs = inspiratoryFlowLs(vtMl, st.tiSec);
  return {
    vtMl, vtMlKg, pip, pplat, driving, map, teSec, autoPeep,
    minuteVentMl: st.rate * vtMl + spontRate * spontVtMl, alveolarVentMl, pao2, spo2, paco2,
    ph, hr, warnings, alarms,
    totalRate,
    spontVtMl, spontRate, peakPressure, apnea,
    mvL: minuteVentL(st.rate, vtMl) + minuteVentL(spontRate, spontVtMl),
    vaL: alveolarVentL(st.rate, vtMl, c.deadSpaceMl) + alveolarVentL(spontRate, spontVtMl, c.deadSpaceMl),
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
    feedback.push(`✓ Pressures: plateau ${r.pplat.toFixed(0)} cmH₂O (≤28) and driving pressure ${r.driving.toFixed(0)} cmH₂O (≤15) are within PALICC-2 limits.`);
  } else {
    feedback.push(`✗ Pressures: plateau ${r.pplat.toFixed(0)} cmH₂O / driving ${r.driving.toFixed(0)} cmH₂O exceed PALICC-2 limits (plateau ≤28, driving ≤15).`);
  }
  if (r.autoPeep) feedback.push("✗ Air trapping (auto-PEEP) is still present — lengthen expiratory time.");
  if (r.apnea) feedback.push("✗ Apnea watch is alarming — the set apnea time is shorter than this patient's longest spontaneous pause. Lengthen it deliberately.");
  // Pass gates (loops 2D/6D/7D): a case cannot pass with a violated
  // target however good the other numbers are. SpO₂ must finish
  // INSIDE the target band (hyperoxia fails exactly like
  // hypoxaemia), plateau and driving pressure must be within the
  // PALICC-2 limits the feedback itself marks ✗ (plateau ≤28,
  // driving ≤15), and pH must be inside the acceptable band
  // (7.20 permissive-hypercapnia floor to 7.45). Before loop 6D a
  // learner could pass with injurious pressures or a pH outside
  // the band on score + SpO₂ + no-alarms alone.
  const spo2InBand = r.spo2 >= c.spo2Low && r.spo2 <= c.spo2High;
  const pressuresInLimits = r.pplat <= 28 && r.driving <= 15;
  const phInBand = r.ph >= 7.2 && r.ph <= 7.45;
  // Loop 7D: Vt is a pass gate too, not just 20 points — a case
  // cannot pass with the tidal volume outside its band however
  // good the gases look; and in SIMV the pressure-supported
  // breaths (PEEP + PS, outside the mandatory plateau gate)
  // must also stay within the plateau limit.
  const vtInBand = r.vtMlKg >= c.vtLow && r.vtMlKg <= c.vtHigh;
  const psInLimits =
    s.settings.mode !== "simv" || s.settings.peep + s.settings.ps <= 28;
  // Loop 8D: spontaneous Vt in the case band (SIMV) and PEEP ≥ 5
  // are pass gates too — previously a case could pass with PS
  // breaths far above the band (even >10 mL/kg) or PEEP < 5 on
  // score alone, both merely warnings.
  const spontVtMlKg = r.spontVtMl / c.weightKg;
  const spontVtInBand =
    s.settings.mode !== "simv" ||
    (spontVtMlKg >= c.vtLow && spontVtMlKg <= c.vtHigh);
  const peepInLimits = s.settings.peep >= 5;
  if (score >= 70 &&
      !(spo2InBand && pressuresInLimits && phInBand && vtInBand &&
        psInLimits && spontVtInBand && peepInLimits)) {
    feedback.push(
      "✗ Pass gate: the score is not enough on its own — SpO₂ in band, Vt and (in SIMV) spontaneous Vt in the case band, PEEP ≥5, plateau ≤28, driving pressure ≤15, SIMV PEEP + PS ≤28 and pH 7.20–7.45 must all hold to pass.",
    );
  }
  // Loop 9D: a warning is not a pass — previously 291 sweep
  // passes carried warnings, 99 with insensitive-trigger
  // "spontaneous breaths are being missed" (and PS 0 /
  // PaCO₂ > 70 warnings). Passing means no alarms AND no
  // warnings; every case (and SIMV) remains solvable clean.
  const warningsOk = r.warnings.length === 0;
  if (score >= 70 && !warningsOk) {
    feedback.push(
      `✗ Pass gate: unresolved warning(s) — ${r.warnings.join(" ")}`,
    );
  }
  return {
    score,
    feedback,
    passed:
      score >= 70 && spo2InBand && pressuresInLimits && phInBand &&
      vtInBand && psInLimits && spontVtInBand && peepInLimits &&
      r.alarms.length === 0 && warningsOk,
  };
}

/**
 * Waveform sample points for the UI's monitor traces — a tile of
 * THREE consecutive breaths per array (the UI's time-based sweep
 * shows ~2.4 of them), drawn with physiologically exact geometry per
 * mode (presentation only; every value comes from the engine
 * result `r`):
 *
 *  Pressure control — pressure: near-vertical rise, rounded corner,
 *  flat plateau at Ppeak, near-vertical fall to PEEP. Flow: sharp
 *  upstroke, then a smooth decelerating (convex) downslope to ~zero.
 *  Volume control / SIMV — flow: a rectangle (vertical rise, flat top,
 *  vertical drop). Pressure: a concave-down ascending ramp ("shark
 *  fin") peaking at end-inspiration, then a drop to the PEEP baseline.
 *  Expiration (both modes): a sharp negative flow spike, then a
 *  concave exponential decay that returns to the zero line. With
 *  auto-PEEP the expiratory flow is cut off at 22% of its peak, and
 *  each breath leaves 16% of Vt behind — the volume baseline visibly
 *  STEPS UP from breath to breath across the tile.
 *  Volume: concave rise to Vt in pressure control, a linear ramp in
 *  volume control, exponential emptying in expiration.
 *  Round 4: the pressure-control rise is shaped by the set P ramp
 *  (rise time), and in SIMV each mandatory breath's expiratory phase
 *  carries ONE pressure-supported spontaneous breath (a teaching
 *  tile — real SIMV timing interleaves them at the case's spont
 *  rate): pressure ramps up to PEEP + PS over the P ramp, flow
 *  decelerates with the model's 0.35 s time constant and the breath
 *  cycles off when flow decays to the set ETS % of peak, then the
 *  supported volume (r.spontVtMl) empties.
 *
 * Flow is drawn in normalised display units (as before); pressure is
 * cmH₂O and volume is mL — both straight from the engine.
 */
export function waveformPoints(
  c: VentCase,
  s: VentState,
  r: VentResult,
): { pressure: number[]; flow: number[]; volume: number[] } {
  const st = s.settings;
  const tTotal = 60 / st.rate;
  const inspFrac = clamp(st.tiSec / tTotal, 0.05, 0.9);
  const peep = st.peep;
  const dp = Math.max(0, r.pip - peep); // pressure swing above PEEP
  const vt = Math.max(1, r.vtMl);
  const pc = st.mode === "pressure";

  const PEAK_IN = 78; // inspiratory flow peak (display units)
  const PEAK_OUT = 72; // expiratory flow peak (display units)
  // Trapped fractions when auto-PEEP is present: expiratory flow is
  // still running at this share of its peak when the next breath hits,
  // and a matching share of the tidal volume never leaves the lung.
  const trapFlow = r.autoPeep ? 0.22 : 0;
  const trapVol = r.autoPeep ? 0.16 : 0;

  const smooth = (x: number) => x * x * (3 - 2 * x); // smoothstep 0→1

  // Round 4 trace parameters: P ramp (rise time, s) shapes the
  // pressure-control upstroke and the PS breath's rise; ETS sets the
  // PS cycle-off point on the flow decay (time constant 0.35 s).
  const rampSec = Math.max(0.02, st.rampMs / 1000);
  const pcRiseFrac = clamp(rampSec / st.tiSec, 0.03, 0.9);
  const simv = st.mode === "simv";
  const psAmp = simv ? Math.max(0, st.ps) : 0;
  const spontVt = simv ? Math.max(0, r.spontVtMl) : 0;
  const teSecW = tTotal * (1 - inspFrac); // expiratory seconds per mandatory cycle
  const psStartSec = 0.25 * teSecW;
  const psCycleSec = rampSec + 0.35 * Math.log(100 / clamp(st.etsPct, 1, 99));

  const pressure: number[] = [];
  const flow: number[] = [];
  const volume: number[] = [];
  const BREATHS = 3;
  const M = 160; // samples per breath
  for (let b = 0; b < BREATHS; b++) {
    // End-expiratory volume this breath starts from — with trapping
    // it climbs by trapVol × Vt every breath (the visible step-up).
    const base = b * trapVol * vt;
    for (let j = 0; j < M; j++) {
      const t = j / (M - 1); // 0..1 across this breath
      if (t < inspFrac) {
        const u = t / inspFrac; // 0..1 across inspiration
        if (pc) {
          // Rise shaped by the set P ramp (rounded by smoothstep),
          // then a flat plateau at Ppeak.
          pressure.push(peep + dp * smooth(Math.min(1, u / pcRiseFrac)));
          // Sharp upstroke, then a decelerating convex downslope to ~0.
          flow.push(PEAK_IN * Math.pow(1 - u, 0.62) * (u < 0.03 ? u / 0.03 : 1));
          // Concave rise: fast early filling that slows toward Vt.
          volume.push(base + (vt * (1 - Math.exp(-3.2 * u))) / (1 - Math.exp(-3.2)));
        } else {
          // Concave-down ascending ramp ("shark fin") peaking at Ppeak.
          pressure.push(peep + dp * Math.pow(u, 0.62));
          // Rectangle: vertical rise, flat top, vertical drop at Ti end.
          flow.push(u < 0.05 ? PEAK_IN * (u / 0.05) : PEAK_IN);
          // Constant flow → volume ramps up linearly to Vt.
          volume.push(base + vt * u);
        }
      } else {
        const et = (t - inspFrac) / (1 - inspFrac); // 0..1 across expiration
        // Pressure falls back to PEEP — near-vertical in pressure
        // control, shouldering off the peak a touch more slowly in VC.
        const fall = pc ? 0.05 : 0.09;
        let pV = peep + dp * (1 - smooth(Math.min(1, et / fall)));
        // Sharp negative spike, then concave exponential decay toward
        // the trapped floor (zero when there is no auto-PEEP).
        const spike = Math.min(1, et / 0.045);
        let fV = -PEAK_OUT * spike * (trapFlow + (1 - trapFlow) * Math.exp(-3.1 * et));
        // Exponential emptying toward the NEXT breath's baseline —
        // with trapping that baseline sits trapVol × Vt higher, so
        // the trace steps up breath-over-breath across the tile.
        let vV = base + vt * (trapVol + (1 - trapVol) * Math.exp(-3.4 * et));
        // SIMV: one pressure-supported spontaneous breath rides in
        // this expiratory phase (see the header note).
        if (simv && psAmp > 0 && spontVt > 0) {
          const tPs = et * teSecW - psStartSec; // seconds into the PS breath
          if (tPs >= 0 && tPs <= psCycleSec) {
            // PS inspiration: pressure ramps to PEEP + PS over the
            // P ramp; flow decelerates exponentially; volume fills
            // toward the supported Vt.
            const rise = smooth(Math.min(1, tPs / rampSec));
            pV = peep + psAmp * rise;
            const decayT = Math.max(0, tPs - rampSec);
            const psFlow = PEAK_IN * 0.55 * Math.exp(-decayT / 0.35) * (tPs < rampSec ? 0.4 + 0.6 * rise : 1);
            fV = Math.max(fV, psFlow);
            vV += (spontVt * (1 - Math.exp(-3 * (tPs / psCycleSec)))) / (1 - Math.exp(-3));
          } else if (tPs > psCycleSec && tPs <= psCycleSec + 0.7) {
            // PS expiration: pressure settles back to PEEP and the
            // supported volume empties.
            const dt = tPs - psCycleSec;
            pV = peep + psAmp * Math.exp(-4 * dt);
            vV += spontVt * Math.exp(-3 * dt);
          }
        }
        pressure.push(pV);
        flow.push(fV);
        volume.push(vV);
      }
    }
  }
  return { pressure, flow, volume };
}
