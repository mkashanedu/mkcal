/**
 * Phoenix Sepsis Score — exact JAMA 2024 criteria (Schlapbach et al.),
 * as reproduced in Nelson 22e Table 85.2. Pure logic, unit-tested.
 *
 * Sepsis = suspected/confirmed infection + total >=2.
 * Septic shock = sepsis + >=1 cardiovascular point.
 * Phoenix is a consensus organ-dysfunction definition, NOT an early
 * screening tool. Does not apply to birth hospitalisations,
 * postconceptional age <37 weeks, or age >=18 years. Unmeasured
 * variables score 0 BY DEFINITION — they are listed in `unmeasured`
 * so the UI can never present "not measured" as "measured normal".
 * Implausible values (negative MAP/platelets, GCS outside 3-15, SF
 * ratio without an entered SpO2, ...) never score: they are ignored
 * with an explicit note, because a typo must not manufacture points.
 *
 * WIRING: the Phoenix UI lives in app/tool/[id].tsx. It must call
 * scorePhoenix() and show PHOENIX_WARNING plus the unmeasured list.
 */
export const PHOENIX_WARNING =
  "Phoenix defines sepsis organ dysfunction (JAMA 2024) — it is NOT an early screening tool and must not delay antibiotics/fluids. Requires suspected infection. Not for birth admissions, postconceptional age <37 weeks, or age ≥18 yr.";

export interface PhoenixInput {
  ageMonths: number;
  /** Undefined = not yet assessed (never pre-selected in the UI). */
  suspectedInfection?: boolean;
  /** Respiratory support: none / any (O2, HFNC, NIV) / invasive MV.
   *  Undefined = not yet assessed. */
  support?: "none" | "any" | "imv";
  pfRatio?: number; // PaO2/FiO2
  sfRatio?: number; // SpO2/FiO2 — only valid if SpO2 entered AND <=97%
  spo2?: number;
  vasoactiveCount?: number; // epi/norepi/dopamine/dobutamine/milrinone/vasopressin for shock
  lactate?: number; // mmol/L
  map?: number; // mmHg, measured preferred
  platelets?: number; // x10^3/uL
  inr?: number;
  dDimer?: number; // mg/L FEU
  fibrinogen?: number; // mg/dL
  gcs?: number;
  fixedBilateralPupils?: boolean;
}

export interface PhoenixResult {
  respiratory: number;
  cardiovascular: number;
  coagulation: number;
  neurological: number;
  total: number;
  sepsis: boolean;
  septicShock: boolean;
  applicable: boolean;
  /** Variables not entered/assessed — each scores 0 by definition. */
  unmeasured: string[];
  /** True only when every scored variable was entered/assessed. */
  complete: boolean;
  notes: string[];
}

const MAP_BANDS: { maxMonths: number; onePointLow: number; onePointHigh: number }[] = [
  { maxMonths: 1, onePointLow: 17, onePointHigh: 30 },
  { maxMonths: 12, onePointLow: 25, onePointHigh: 38 },
  { maxMonths: 24, onePointLow: 31, onePointHigh: 43 },
  { maxMonths: 60, onePointLow: 32, onePointHigh: 44 },
  { maxMonths: 144, onePointLow: 36, onePointHigh: 48 },
  { maxMonths: 216, onePointLow: 38, onePointHigh: 51 },
];

export function phoenixMapPoints(ageMonths: number, map: number): number {
  if (!Number.isFinite(map) || map <= 0 || map > 250) return 0;
  const band = MAP_BANDS.find((b) => ageMonths < b.maxMonths) ?? MAP_BANDS[MAP_BANDS.length - 1];
  if (map < band.onePointLow) return 2;
  if (map <= band.onePointHigh) return 1;
  return 0;
}

export function scorePhoenix(input: PhoenixInput): PhoenixResult {
  const notes: string[] = [];
  const unmeasured: string[] = [];
  const applicable = Number.isFinite(input.ageMonths) && input.ageMonths >= 0 && input.ageMonths < 216;
  if (!Number.isFinite(input.ageMonths) || input.ageMonths < 0) {
    notes.push("Age is not a valid number of months — Phoenix cannot be scored.");
    unmeasured.push("age"); // NaN age must never read complete (reaudit-loop4-2 m4)
  }
  else if (!applicable)
    notes.push("Phoenix does not apply at age ≥18 years (or birth admission / PCA <37 weeks) — the score below must not be used, whatever the infection status.");

  // Plausibility gate: an out-of-range value is treated as unmeasured
  // (0 points) with a visible note — never as organ dysfunction.
  const valid = (label: string, v: number | undefined, lo: number, hi: number, integer = false, track = true): number | undefined => {
    if (v === undefined) { if (track) unmeasured.push(label); return undefined; }
    if (!Number.isFinite(v) || v < lo || v > hi || (integer && !Number.isInteger(v))) {
      notes.push(`${label} value ${v} is implausible — ignored (scores 0). Re-check the entry.`);
      if (track) unmeasured.push(label);
      return undefined;
    }
    return v;
  };

  if (input.suspectedInfection === undefined) unmeasured.push("infection status");
  if (input.support === undefined) unmeasured.push("respiratory support");
  if (input.fixedBilateralPupils === undefined) unmeasured.push("pupil assessment");

  // Respiratory 0-3
  let respiratory = 0;
  // Oxygenation is measured if EITHER ratio is entered (SpO2 alone is
  // only the SF validity gate, not a scored variable).
  // PF >700 is impossible (PaO2 cannot exceed alveolar PO2 even on
  // 100% oxygen) — reaudit-loop5-2 m7: PF 900/SpO2 99 scored complete
  // green. Cap the plausible range at 700; above = implausible note.
  let pf = valid("PaO₂/FiO₂", input.pfRatio, 1, 700, false, false);
  const spo2 = valid("SpO₂", input.spo2, 1, 100, false, false);
  const sfRaw = valid("SpO₂/FiO₂", input.sfRatio, 1, 600, false, false);
  // SF is ONLY valid when SpO2 is actually entered and <=97% (JAMA).
  // A blank SpO2 must not be assumed to satisfy the gate.
  let sf: number | undefined;
  if (sfRaw !== undefined) {
    if (spo2 === undefined) notes.push("SpO₂/FiO₂ ignored: enter the SpO₂ — SF is only valid when SpO₂ ≤97%, and a blank SpO₂ cannot be assumed to qualify.");
    else if (spo2 > 97) notes.push("SpO₂/FiO₂ ignored: only valid when SpO₂ ≤97%.");
    else {
      // Cross-check the pair (reaudit3-2 W2): SF is free-typed, and
      // SF 500 with SpO2 60% scored complete/green although it implies
      // FiO2 0.12 — impossible. Implied FiO2 = SpO2/SF must lie in
      // 0.21-1.0 (small tolerance for rounded entries); outside it the
      // SF is a typo, not measured-normal oxygenation.
      const impliedFiO2 = spo2 / sfRaw;
      if (impliedFiO2 < 0.205 || impliedFiO2 > 1.01)
        notes.push(`SpO₂/FiO₂ ${sfRaw} contradicts the entered SpO₂ ${spo2}% (implies FiO₂ ${impliedFiO2.toFixed(2)}, outside 0.21–1.0) — ignored as a likely typo. Re-check both entries.`);
      else sf = sfRaw;
    }
  }
  // Same trap via PF (reaudit3-2 W2): PF 500 with SpO2 60% was complete
  // green, but PF 500 means PaO2 >= 105 mmHg even on air — impossible
  // at SpO2 60%. Gross inconsistency only (oxyhaemoglobin curve is
  // approximate): reject when the minimum possible PaO2 (PF x 0.21)
  // is far above what the SpO2 allows, or the maximum possible PaO2
  // (PF x 1.0) is far below a near-normal SpO2.
  if (pf !== undefined && spo2 !== undefined) {
    const maxPaO2ForSpo2 = spo2 < 75 ? 45 : spo2 < 85 ? 55 : spo2 < 90 ? 65 : spo2 <= 94 ? 85 : spo2 <= 97 ? 110 : Infinity;
    if (pf * 0.21 > maxPaO2ForSpo2 * 1.4 || (spo2 >= 97 && pf < 70)) {
      notes.push(`PaO₂/FiO₂ ${pf} contradicts the entered SpO₂ ${spo2}% — ignored as a likely typo. Re-check both entries.`);
      pf = undefined;
    }
  }
  // An IGNORED SF (blank SpO2 / SpO2 >97% / implausible) is unmeasured
  // oxygenation, not measured-normal (reaudit2-2 W1): it must break
  // `complete` so the UI can never print a green "all variables
  // measured" verdict over a child whose SF would have scored.
  // Declared-support cross-check (reaudit-loop4-2 W1): support "none"
  // with a ratio implying supplemental oxygen (SF implying FiO2 >0.21,
  // or PF <400) is contradictory — a child on FiO2 0.9 mis-tapped as
  // "none" scored complete/green. The 1-point tier requires support
  // (Nelson Table 85.2), so arithmetic stays, but completeness breaks:
  // oxygenation is unmeasured until support/ratio are reconciled.
  let supportContradiction = false;
  if (input.support === "none") {
    if (sf !== undefined && spo2 !== undefined && spo2 / sf > 0.215) supportContradiction = true;
    if (pf !== undefined && pf < 400) supportContradiction = true;
    if (supportContradiction)
      notes.push("Respiratory support is declared 'none' but the entered oxygenation ratio implies supplemental oxygen (SF implies FiO₂ >0.21, or PaO₂/FiO₂ <400) — contradictory entries. Re-check the support level and the ratio; oxygenation is treated as unmeasured and this cannot score complete/green.");
  }
  // PF + SF both entered and grossly contradictory (reaudit-loop5-2
  // m7): PF 100 (severe tier) + SF 462/SpO2 97 (normal) scored the
  // higher tier complete with no note. Tier ranks differ by >=2 =
  // the two ratios cannot describe the same child at the same time;
  // keep the higher-tier (safe-direction) score but oxygenation is
  // unmeasured until reconciled — never complete/green. A 1-tier
  // difference can be timing/measurement variation and is not flagged.
  let pfSfContradiction = false;
  if (pf !== undefined && sf !== undefined) {
    const pfRank = pf < 100 ? 3 : pf <= 200 ? 2 : pf < 400 ? 1 : 0;
    const sfRank = sf < 148 ? 3 : sf <= 220 ? 2 : sf < 292 ? 1 : 0;
    if (Math.abs(pfRank - sfRank) >= 2) {
      pfSfContradiction = true;
      notes.push(`PaO₂/FiO₂ ${pf} and SpO₂/FiO₂ ${sf} contradict each other (severe vs normal oxygenation tiers) — re-check both entries and the FiO₂. The higher tier is scored (safe direction) but oxygenation is treated as unmeasured; this cannot score complete/green.`);
    }
  }
  if ((pf === undefined && sf === undefined) || supportContradiction || pfSfContradiction) unmeasured.push("oxygenation ratio (PaO₂/FiO₂ or valid SpO₂/FiO₂)");
  if (input.support === "imv") {
    if ((pf !== undefined && pf < 100) || (sf !== undefined && sf < 148)) respiratory = 3;
    else if ((pf !== undefined && pf <= 200) || (sf !== undefined && sf <= 220)) respiratory = 2;
    else if ((pf !== undefined && pf < 400) || (sf !== undefined && sf < 292)) respiratory = 1;
  } else if (input.support === "any") {
    if ((pf !== undefined && pf < 400) || (sf !== undefined && sf < 292)) respiratory = 1;
  }

  // Cardiovascular 0-6 (vasoactives + lactate + age-MAP; NO pH point)
  let cardiovascular = 0;
  // >=2 agents = 2 points however many there are (reaudit2-2 m3: a
  // count >6 used to be discarded to 0). Negative/fractional/NaN is
  // implausible and unmeasured, as before.
  if (input.vasoactiveCount === undefined) unmeasured.push("vasoactive count");
  else if (!Number.isFinite(input.vasoactiveCount) || input.vasoactiveCount < 0 || !Number.isInteger(input.vasoactiveCount)) {
    notes.push(`vasoactive count value ${input.vasoactiveCount} is implausible — ignored (scores 0). Re-check the entry.`);
    unmeasured.push("vasoactive count");
  } else {
    if (input.vasoactiveCount > 6) notes.push("Vasoactive count >6 — capped at 2 points (≥2 agents). Re-check the entry.");
    cardiovascular += input.vasoactiveCount >= 2 ? 2 : input.vasoactiveCount === 1 ? 1 : 0;
  }
  const lactate = valid("lactate", input.lactate, 0, 40);
  if (lactate !== undefined) cardiovascular += lactate >= 11 ? 2 : lactate >= 5 ? 1 : 0;
  const map = valid("MAP", input.map, 1, 250);
  if (map !== undefined) cardiovascular += phoenixMapPoints(input.ageMonths, map);

  // Coagulation 0-2, 1 point each capped at 2
  let coagRaw = 0;
  const platelets = valid("platelets", input.platelets, 0, 2000);
  const inr = valid("INR", input.inr, 0.1, 20);
  const dDimer = valid("D-dimer", input.dDimer, 0, 200);
  const fibrinogen = valid("fibrinogen", input.fibrinogen, 0, 2000);
  if (platelets !== undefined && platelets < 100) coagRaw += 1;
  if (inr !== undefined && inr > 1.3) coagRaw += 1;
  if (dDimer !== undefined && dDimer > 2) coagRaw += 1;
  if (fibrinogen !== undefined && fibrinogen < 100) coagRaw += 1;
  const coagulation = Math.min(2, coagRaw);

  // Neurological 0-2: fixed bilateral pupils = 2 (higher of the two)
  const gcs = valid("GCS", input.gcs, 3, 15, true);
  const neurological = input.fixedBilateralPupils ? 2 : gcs !== undefined && gcs <= 10 ? 1 : 0;

  const total = respiratory + cardiovascular + coagulation + neurological;
  const sepsis = applicable && input.suspectedInfection === true && total >= 2;
  if (applicable && total >= 2 && input.suspectedInfection === false)
    notes.push("Score ≥2 without suspected infection is NOT Phoenix sepsis.");
  if (applicable && total >= 2 && input.suspectedInfection === undefined)
    notes.push("Score ≥2 — assess suspected infection: Phoenix sepsis requires infection plus score ≥2.");
  return {
    respiratory, cardiovascular, coagulation, neurological, total,
    sepsis, septicShock: sepsis && cardiovascular >= 1, applicable,
    unmeasured, complete: unmeasured.length === 0, notes,
  };
}
