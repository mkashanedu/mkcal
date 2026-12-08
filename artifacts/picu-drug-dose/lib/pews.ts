/**
 * Brighton PEWS — the Pediatric Early Warning Score published by
 * Monaghan (Paediatric Nursing 2005; Arch Dis Child 2005), encoded as
 * data + pure scoring functions.
 *
 * The score itself (verbatim from the published chart):
 *  - Behaviour, Cardiovascular and Respiratory are each scored 0–3 from
 *    the chart's descriptors. Cardiovascular also scores from the heart
 *    rate: +20 bpm above the normal limit for age = 2, +30 or more = 3,
 *    and bradycardia = 3. Respiratory also scores from the rate:
 *    +10 above normal = 1, +20 or more = 2, and a rate 5 or more BELOW
 *    the normal limit together with retractions or grunting = 3; and
 *    from the oxygen requirement (FiO2 30% / 40% / 50% tiers).
 *  - +2 for nebulisers every 15 minutes, +2 for persistent vomiting
 *    following surgery. Total range 0–13.
 *  - The chart judges rates against the normal values for the child's
 *    age but does not print them; the normal HR/RR bands below are the
 *    published APLS (Advanced Paediatric Life Support) normal ranges,
 *    labelled as such on screen.
 *
 * Action bands follow the standard published response algorithm for
 * this score (0–2 routine; 3 inform nurse in charge; 4 inform doctor;
 * 5 or more — or 3 in any single category — urgent medical review).
 * Local unit policy always overrides.
 */

export interface PewsAgeBand {
  key: string;
  label: string;
  hrLow: number;
  hrHigh: number;
  rrLow: number;
  rrHigh: number;
}

/** Normal resting HR / RR for age — APLS published normal ranges. */
export const PEWS_AGE_BANDS: PewsAgeBand[] = [
  { key: "0-1", label: "< 1 yr", hrLow: 110, hrHigh: 160, rrLow: 30, rrHigh: 40 },
  { key: "1-2", label: "1–2 yr", hrLow: 100, hrHigh: 150, rrLow: 25, rrHigh: 35 },
  { key: "2-6", label: "2–6 yr", hrLow: 95, hrHigh: 140, rrLow: 25, rrHigh: 30 },
  { key: "6-12", label: "6–12 yr", hrLow: 80, hrHigh: 120, rrLow: 20, rrHigh: 25 },
  { key: "12+", label: "> 12 yr", hrLow: 60, hrHigh: 100, rrLow: 15, rrHigh: 20 },
];

export const PEWS_BEHAVIOUR_OPTIONS: { score: number; label: string }[] = [
  { score: 0, label: "Playing / appropriate" },
  { score: 1, label: "Sleeping" },
  { score: 2, label: "Irritable" },
  { score: 3, label: "Lethargic / confused — reduced response to pain" },
];

export const PEWS_CV_OPTIONS: { score: number; label: string }[] = [
  { score: 0, label: "Pink — capillary refill 1–2 s" },
  { score: 1, label: "Pale — capillary refill 3 s" },
  { score: 2, label: "Grey — capillary refill 4 s" },
  { score: 3, label: "Grey and mottled — capillary refill 5 s or more" },
];

export type PewsEffort = "none" | "accessory" | "retractions";

export const PEWS_EFFORT_OPTIONS: { key: PewsEffort; label: string }[] = [
  { key: "none", label: "No retractions" },
  { key: "accessory", label: "Using accessory muscles" },
  { key: "retractions", label: "Retractions / tracheal tug" },
];

/** Oxygen requirement rows of the chart (FiO2 tiers, with the flow equivalents the chart prints). */
export const PEWS_O2_OPTIONS: { score: number; label: string }[] = [
  { score: 0, label: "Room air — no oxygen" },
  { score: 1, label: "FiO₂ 30% — ya ~3 L/min oxygen" },
  { score: 2, label: "FiO₂ 40% — ya ~6 L/min oxygen" },
  { score: 3, label: "FiO₂ 50% ya zyada — ya ~8 L/min oxygen" },
];

/** Cardiovascular contribution of the heart rate alone (Brighton chart). */
export function pewsHrScore(band: PewsAgeBand, hr: number): number {
  if (!Number.isFinite(hr) || hr <= 0) return 0;
  if (hr < band.hrLow) return 3; // bradycardia
  const above = hr - band.hrHigh;
  if (above >= 30) return 3;
  if (above >= 20) return 2;
  return 0; // the chart gives no tachycardia point below +20
}

/** Respiratory contribution of the rate alone (Brighton chart). */
export function pewsRrScore(band: PewsAgeBand, rr: number, effort: PewsEffort, grunting: boolean): number {
  if (!Number.isFinite(rr) || rr <= 0) return 0;
  // 3-point criterion: rate 5 or more below the normal limit, WITH
  // retractions or grunting — the chart scores the combination only.
  if (rr <= band.rrLow - 5 && (effort === "retractions" || grunting)) return 3;
  const above = rr - band.rrHigh;
  if (above >= 20) return 2;
  if (above >= 10) return 1;
  return 0;
}

export function pewsEffortScore(effort: PewsEffort): number {
  return effort === "retractions" ? 2 : effort === "accessory" ? 1 : 0;
}

export interface PewsInput {
  band: PewsAgeBand;
  behaviour: number; // 0–3 descriptor
  cvDescriptor: number; // 0–3 colour / capillary-refill descriptor
  hr?: number;
  rr?: number;
  effort: PewsEffort;
  grunting: boolean;
  o2Score: number; // 0–3 oxygen-requirement row
  nebulisersQ15: boolean;
  persistentVomiting: boolean;
}

export type PewsBand = "green" | "amber" | "red";

export interface PewsResult {
  behaviour: number;
  cardiovascular: number;
  respiratory: number;
  extras: number;
  total: number;
  anyCategory3: boolean;
  band: PewsBand;
  actions: string[];
}

export function scorePews(input: PewsInput): PewsResult {
  const behaviour = input.behaviour;
  const cardiovascular = Math.max(
    input.cvDescriptor,
    input.hr !== undefined ? pewsHrScore(input.band, input.hr) : 0,
  );
  const respiratory = Math.max(
    input.rr !== undefined ? pewsRrScore(input.band, input.rr, input.effort, input.grunting) : 0,
    pewsEffortScore(input.effort),
    input.o2Score,
  );
  const extras = (input.nebulisersQ15 ? 2 : 0) + (input.persistentVomiting ? 2 : 0);
  const total = behaviour + cardiovascular + respiratory + extras;
  const anyCategory3 = behaviour === 3 || cardiovascular === 3 || respiratory === 3;

  let band: PewsBand;
  let actions: string[];
  if (total >= 5 || anyCategory3) {
    band = "red";
    actions = [
      "Urgent medical review — doctor ko foran batayein / rapid response team ko bulayein.",
      "Continuous monitoring rakhein; higher level of care par transfer ki tayyari karein.",
    ];
    if (anyCategory3 && total < 5) {
      actions.unshift("Kisi ek category me 3 — ye akela hi urgent review ka sabab he.");
    }
  } else if (total >= 3) {
    band = "amber";
    actions =
      total >= 4
        ? ["Doctor ko inform karein.", "Monitoring barhayein aur bar bar reassess karein."]
        : ["Nurse in charge ko inform karein.", "Bachay ko review karein aur observations ki frequency barhayein."];
  } else {
    band = "green";
    actions = ["Routine observations jari rakhein."];
  }

  return { behaviour, cardiovascular, respiratory, extras, total, anyCategory3, band, actions };
}

export const PEWS_REFERENCE = "Brighton PEWS — Monaghan, Paediatric Nursing 2005 · Normal HR/RR bands: APLS";
