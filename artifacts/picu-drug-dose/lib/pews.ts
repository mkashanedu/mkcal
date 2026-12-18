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
 * Action bands: Monaghan's original call criterion is commonly total
 * >=4 OR 3 in any single category. This implementation: red at total
 * >=4 or any category 3; amber at total 3; green 0-2. Local unit
 * policy always overrides.
 *
 * VARIANT WARNING: the original Brighton chart judges rates against
 * MEAN normal values for age. This tool scores tachycardia/tachypnoea
 * against the APLS UPPER limit, so it can UNDER-SCORE compared with
 * the original chart (a rate well above the mean but below the upper
 * limit scores 0 here). It is an upper-limit variant, not the
 * original — labelled as such on screen. Nelson 22e notes PEWS
 * versions vary by institution; HL24e has no PEWS chart.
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
  { score: 2, label: "Irritable or parents concerned" },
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
  { score: 1, label: "FiO₂ 30% — or 4+ L/min oxygen" },
  { score: 2, label: "FiO₂ 40% — or 6+ L/min oxygen" },
  { score: 3, label: "FiO₂ 50% or more — or ~8 L/min oxygen" },
];

/** Cardiovascular contribution of the heart rate alone (Brighton chart). */
export function pewsHrScore(band: PewsAgeBand, hr: number): number {
  if (!Number.isFinite(hr) || hr < 10 || hr > 320) return 0; // implausible = unmeasured, see scorePews.complete
  if (hr < band.hrLow) return 3; // bradycardia
  const above = hr - band.hrHigh;
  if (above >= 30) return 3;
  if (above >= 20) return 2;
  return 0; // the chart gives no tachycardia point below +20
}

/** Respiratory contribution of the rate alone (Brighton chart). */
export function pewsRrScore(band: PewsAgeBand, rr: number, effort: PewsEffort, grunting: boolean): number {
  if (!Number.isFinite(rr) || rr < 0 || rr > 120) return 0; // rr 0 (apnoea) is real and scores via the below-limit rule
  // 3-point criterion: rate 5 or more below the normal limit, WITH
  // retractions or grunting — the chart scores the combination only.
  if (rr <= band.rrLow - 5 && (effort === "retractions" || grunting)) return 3;
  const above = rr - band.rrHigh;
  if (above >= 30) return 3;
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
  /** Undefined/null = work of breathing not yet assessed (never
   *  pre-selected "none" in the UI — that silently under-scores). */
  effort?: PewsEffort | null;
  grunting?: boolean | null;
  o2Score: number; // 0–3 oxygen-requirement row
  /** Undefined/null = not yet assessed (reaudit2-2 M3: extras used to
   *  default absent, so a "complete" PEWS could under-score by 4). */
  nebulisersQ15?: boolean | null;
  persistentVomiting?: boolean | null;
}

export type PewsBand = "green" | "amber" | "red";

export interface PewsResult {
  /** False until HR, RR, work of breathing AND both +2 extras are
   *  assessed — a partial total must never be presented as the score.
   *  Also false for contradictory/invalid inputs (see warnings). */
  complete: boolean;
  /** Contradictions/implausible inputs the UI must show verbatim. */
  warnings: string[];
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
  const warnings: string[] = [];
  // Descriptor validation (reaudit3-2 m3, lib-only latent): NaN used to
  // give complete=true, total NaN, band green; -5 gave total -5 green;
  // o2Score 99 gave total 99. UI constrains these, the lib must not
  // trust that: invalid descriptor = 0 points + incomplete + warning.
  const descriptor = (label: string, v: number): number => {
    if (!Number.isInteger(v) || v < 0 || v > 3) {
      warnings.push(`${label} score ${v} is invalid (must be a whole number 0–3) — treated as unassessed. Re-check the entry.`);
      return 0;
    }
    return v;
  };
  const behaviourScore = descriptor("Behaviour", input.behaviour);
  const cvScore = descriptor("Cardiovascular descriptor", input.cvDescriptor);
  const o2Score = descriptor("Oxygen", input.o2Score);
  const effortValid = input.effort === "none" || input.effort === "accessory" || input.effort === "retractions";
  if (input.effort != null && !effortValid)
    warnings.push("Work-of-breathing entry is invalid — treated as unassessed. Re-check the entry.");
  const effort: PewsEffort = effortValid ? (input.effort as PewsEffort) : "none";
  const grunting = input.grunting === true;
  const hrValid = input.hr !== undefined && Number.isFinite(input.hr) && input.hr >= 10 && input.hr <= 320;
  const rrValid = input.rr !== undefined && Number.isFinite(input.rr) && input.rr >= 0 && input.rr <= 120;
  // Apnoea / contradictory rate (reaudit3-2 W3): RR 0 with "no
  // retractions, no grunting" scored a complete green 0 — the Brighton
  // below-limit rule needs work of breathing, so the combination fell
  // through. RR <=5 is apnoea/severe bradypnoea and scores respiratory
  // 3 outright; a rate >=5 below the age low limit WITHOUT retractions
  // or grunting is contradictory — incomplete, never green.
  const rr = rrValid ? (input.rr as number) : undefined;
  const apnoea = rr !== undefined && rr <= 5;
  const contradictoryRr = rr !== undefined && !apnoea && rr <= input.band.rrLow - 5
    && effort !== "retractions" && !grunting;
  if (apnoea)
    warnings.push(`Respiratory rate ${rr}/min — apnoea/severe bradypnoea. This scores respiratory 3 regardless of work of breathing: support airway/breathing and get urgent help now.`);
  else if (contradictoryRr)
    warnings.push(`Respiratory rate ${rr}/min is well below the normal low limit for age (${input.band.rrLow}/min) with no retractions or grunting recorded — contradictory entries. Re-count the rate and re-assess work of breathing; this cannot be scored green.`);
  // Grunting with "no retractions" (reaudit-loop4-2 W3): grunting is
  // work of breathing / a red-flag sign — with effort "none" and a
  // normal rate it scored a complete green 0. Contradictory entries:
  // incomplete, amber floor, warning; never green-complete.
  const contradictoryGrunting = grunting && effortValid && effort === "none";
  if (contradictoryGrunting)
    warnings.push("Grunting recorded with 'no retractions' — contradictory entries: grunting IS increased work of breathing. Re-assess work of breathing; this cannot be scored green.");
  // Grunting WITH accessory/retractions (reaudit-loop5-2 m1): Brighton
  // arithmetic scores grunting only in the below-limit-rate rule, so
  // grunting+accessory totalled 1 and grunting+retractions 2 — both
  // green "Continue routine observations", and the grunting warning
  // vanished once any effort was ticked. Grunting is a red-flag sign:
  // the warning stays and the band floors at amber (total unchanged —
  // chart arithmetic is not rewritten, the action floor is).
  if (grunting && effortValid && effort !== "none")
    warnings.push("Grunting present — a red-flag sign of increased work of breathing. The Brighton total scores grunting only with a below-limit rate, so this floors at amber (inform nurse in charge/doctor, increased monitoring) even when the total is 1–2; never routine observations on grunting alone.");
  // Entered-but-implausible rates warn explicitly (reaudit-loop4-2 m4:
  // HR <10 was incomplete with band green and no warning).
  if (input.hr !== undefined && !hrValid)
    warnings.push(`Heart rate ${input.hr}/min is implausible (must be 10–320) — treated as unmeasured. Re-check the entry.`);
  if (input.rr !== undefined && !rrValid)
    warnings.push(`Respiratory rate ${input.rr}/min is implausible (must be 0–120) — treated as unmeasured. Re-check the entry.`);
  // The grunting-with-effort warning floors the band at amber but the
  // entries are coherent, so it does not break completeness (unlike
  // contradictory grunting, which does).
  const gruntingFloorWarning = grunting && effortValid && effort !== "none" ? 1 : 0;
  const complete = hrValid && rrValid && effortValid && input.grunting != null
    && input.nebulisersQ15 != null && input.persistentVomiting != null
    && warnings.length === (apnoea ? 1 : 0) + gruntingFloorWarning && !contradictoryRr && !contradictoryGrunting;
  const behaviour = behaviourScore;
  const cardiovascular = Math.max(
    cvScore,
    hrValid ? pewsHrScore(input.band, input.hr as number) : 0,
  );
  const respiratory = Math.max(
    apnoea ? 3 : rrValid ? pewsRrScore(input.band, input.rr as number, effort, grunting) : 0,
    pewsEffortScore(effort),
    o2Score,
  );
  const extras = (input.nebulisersQ15 === true ? 2 : 0) + (input.persistentVomiting === true ? 2 : 0);
  const total = behaviour + cardiovascular + respiratory + extras;
  const anyCategory3 = behaviour === 3 || cardiovascular === 3 || respiratory === 3;

  let band: PewsBand;
  let actions: string[];
  if (total >= 4 || anyCategory3) {
    band = "red";
    actions = [
      "Urgent medical review — inform the doctor immediately / call the rapid response team.",
      "Keep continuous monitoring; prepare for transfer to a higher level of care.",
    ];
    if (anyCategory3 && total < 4) {
      actions.unshift("A score of 3 in any single category — this alone warrants urgent review.");
    }
  } else if (total >= 3 || contradictoryRr || contradictoryGrunting || grunting) {
    band = "amber";
    actions = ["Inform the nurse in charge and the doctor.", "Review the child, increase monitoring and reassess frequently."];
  } else {
    band = "green";
    actions = ["Continue routine observations."];
  }

  if (apnoea) actions.unshift("Apnoea/severe bradypnoea — support airway and breathing immediately; do not wait for the score.");
  return { complete, warnings, behaviour, cardiovascular, respiratory, extras, total, anyCategory3, band, actions };
}

export const PEWS_REFERENCE = "Brighton PEWS (Monaghan 2005) — UPPER-LIMIT variant: rates scored vs APLS upper limit, may under-score vs the original mean-based chart · Escalation: red >=4 or any 3 (local policy overrides)";
