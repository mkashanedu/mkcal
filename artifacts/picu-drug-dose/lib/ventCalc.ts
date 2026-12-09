/**
 * Vent Calculations — the verified formula layer for the Ventilator
 * Simulator and the Vent Calculations tool.
 *
 * Every formula here was verified against a reliable source before
 * inclusion (checked 2026-12-09):
 *  - Ppeak in pressure control = Pinsp + PEEP — definitional on
 *    Hamilton-style machines (Pinsp is set as pressure ABOVE PEEP);
 *    also the user's own unit practice.
 *  - Minute ventilation MV = RR × Vt — The PICU Handbook, Respiratory
 *    Formulas and Parameters (AccessPediatrics / McGraw Hill).
 *  - Alveolar ventilation VA = (Vt − Vd) × RR — same source.
 *  - Anatomic dead space ≈ 2 mL/kg (≈30% of Vt) — same source;
 *    StatPearls "Anatomy, Anatomic Dead Space" (NCBI Bookshelf).
 *  - Vd/Vt (Bohr) = (PaCO₂ − PeCO₂) / PaCO₂ — same sources. (Shown in
 *    the panel as a concept; the simulator displays Vd/Vt from its
 *    model dead space instead — labelled.)
 *  - Mean airway pressure MAP = [Ti / (Ti + Te)] × (PIP − PEEP) + PEEP
 *    — The PICU Handbook, same chapter.
 *  - Static compliance Cstat = Vt / (Pplat − PEEP); dynamic compliance
 *    Cdyn = Vt / (Ppeak − PEEP) — Physiol Meas 2017 respiratory
 *    mechanics review (IOPscience); ESICM respiratory monitoring
 *    collaboration; The PICU Handbook.
 *  - Airway resistance Raw = (Ppeak − Pplat) / Flow — same sources;
 *    Getinge Servo respiratory-mechanics training material.
 *  - Oxygenation index OI = (MAP × FiO₂ × 100) / PaO₂ — already used
 *    in this app's Ventilator & ABG module (PALICC).
 *  - P/F ratio = PaO₂ / FiO₂ — already used in this app's ABG
 *    Analyzer (bands there).
 *  - I:E from rate + Ti: cycle time = 60 / RR; Te = cycle − Ti —
 *    arithmetic identity, I:E options in the Ventilator module.
 *  - Inspiratory flow (constant-flow VC): Flow = Vt / Ti, hence
 *    Ti = Vt / Flow — arithmetic identity of the same relation.
 *  - RSBI = f / Vt (litres) — Yang & Tobin via AARC weaning guidance;
 *    Getinge training material; shown for weaning CONTEXT only.
 *
 * Excluded candidates are listed in the build report with reasons.
 */

export function ppeakPressureControl(pinsp: number, peep: number): number {
  return pinsp + peep;
}

export function minuteVentL(rate: number, vtMl: number): number {
  return (rate * vtMl) / 1000;
}

export function alveolarVentL(rate: number, vtMl: number, vdMl: number): number {
  return (rate * Math.max(0, vtMl - vdMl)) / 1000;
}

/** Anatomic dead space estimate ≈ 2 mL/kg. */
export function anatomicDeadSpaceMl(weightKg: number): number {
  return 2 * weightKg;
}

export function vdVtRatio(vdMl: number, vtMl: number): number {
  return vtMl > 0 ? vdMl / vtMl : 0;
}

export function meanAirwayPressure(pip: number, peep: number, tiSec: number, teSec: number): number {
  const t = tiSec + teSec;
  return t > 0 ? (tiSec / t) * (pip - peep) + peep : peep;
}

export function staticCompliance(vtMl: number, pplat: number, peep: number): number {
  const d = pplat - peep;
  return d > 0 ? vtMl / d : 0;
}

export function dynamicCompliance(vtMl: number, ppeak: number, peep: number): number {
  const d = ppeak - peep;
  return d > 0 ? vtMl / d : 0;
}

/** flow in L/s; returns cmH2O/L/s. */
export function airwayResistance(ppeak: number, pplat: number, flowLs: number): number {
  return flowLs > 0 ? (ppeak - pplat) / flowLs : 0;
}

export function oxygenationIndex(map: number, fio2: number, pao2: number): number {
  return pao2 > 0 ? (map * fio2 * 100) / pao2 : 0;
}

export function pfRatio(pao2: number, fio2: number): number {
  return fio2 > 0 ? pao2 / fio2 : 0;
}

export interface IeResult {
  cycleSec: number;
  teSec: number;
  /** e.g. "1:2.0" */
  text: string;
}

export function ieFromRateTi(rate: number, tiSec: number): IeResult {
  const cycleSec = rate > 0 ? 60 / rate : 0;
  const teSec = Math.max(0, cycleSec - tiSec);
  const ratio = tiSec > 0 ? teSec / tiSec : 0;
  return { cycleSec, teSec, text: `1:${ratio.toFixed(1)}` };
}

/** Constant-flow volume control: mean inspiratory flow (L/s) = Vt / Ti. */
export function inspiratoryFlowLs(vtMl: number, tiSec: number): number {
  return tiSec > 0 ? vtMl / 1000 / tiSec : 0;
}

export function tiFromFlow(vtMl: number, flowLs: number): number {
  return flowLs > 0 ? vtMl / 1000 / flowLs : 0;
}

/** Rapid shallow breathing index — spontaneous breathing context only. */
export function rsbi(ratePerMin: number, vtLitres: number): number {
  return vtLitres > 0 ? ratePerMin / vtLitres : 0;
}
