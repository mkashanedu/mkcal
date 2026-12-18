/**
 * Single source of truth for patient weight/age (reaudit-loop7-2 W1/W2,
 * M1). Canonical numerics: weight = kg, age = YEARS. Text inputs are
 * always in the displayed unit (kg|lbs, years|months). Every transition
 * updates text + numeric + unit + confirmed flag ATOMICALLY, so no
 * surface can compute for a different patient than another.
 *
 * Implausible/blank/invalid entry: text is preserved (so the warning
 * can show what was typed) but numeric is 0 and confirmed=false —
 * calculations NEVER use the entered implausible value, including
 * legacy `weight > 0` consumers.
 */
import { isPlausibleAgeYears, isPlausibleWeightKg, strictNumber } from "./plausibility";

export type WeightUnit = "kg" | "lbs";
export type AgeUnit = "years" | "months";
export const LBS_TO_KG = 0.453592;

export interface PatientState {
  weightKg: number;
  weightInput: string;
  weightUnit: WeightUnit;
  weightConfirmed: boolean;
  ageYears: number;
  ageInput: string;
  ageUnit: AgeUnit;
  ageConfirmed: boolean;
}

export const blankPatient: PatientState = {
  weightKg: 0, weightInput: "", weightUnit: "kg", weightConfirmed: false,
  ageYears: 0, ageInput: "", ageUnit: "years", ageConfirmed: false,
};

const trimNum = (n: number, dp = 3) => String(Number(n.toFixed(dp)));
export const weightTextForKg = (kg: number, unit: WeightUnit) =>
  unit === "kg" ? trimNum(kg) : trimNum(kg / LBS_TO_KG, 1);
export const ageTextForYears = (yrs: number, unit: AgeUnit) =>
  unit === "years" ? trimNum(yrs) : trimNum(yrs * 12, 1);

/** Typing path: text in `unit` (default current) -> all representations. */
export function applyWeightInput(s: PatientState, text: string, unit: WeightUnit = s.weightUnit): PatientState {
  const num = strictNumber(text);
  const kg = unit === "kg" ? num : num * LBS_TO_KG;
  const ok = text.trim() !== "" && isPlausibleWeightKg(kg);
  return { ...s, weightUnit: unit, weightInput: text, weightKg: ok ? kg : 0, weightConfirmed: ok };
}

/** Numeric path: canonical kg -> text in current unit + confirmed. */
export function applyWeightKg(s: PatientState, kg: number): PatientState {
  if (!Number.isFinite(kg) || kg <= 0)
    return { ...s, weightKg: 0, weightInput: "", weightConfirmed: false };
  if (!isPlausibleWeightKg(kg))
    // Keep the entered value visible for the warning; numeric stays 0.
    return { ...s, weightKg: 0, weightInput: weightTextForKg(kg, s.weightUnit), weightConfirmed: false };
  return { ...s, weightKg: kg, weightInput: weightTextForKg(kg, s.weightUnit), weightConfirmed: true };
}

/** Unit toggle: converts the displayed text, numeric kg unchanged.
 *  Blank/invalid text is preserved as typed; entered positive values
 *  (even implausible) convert so the warning follows the unit. */
export function applyWeightUnit(s: PatientState, unit: WeightUnit): PatientState {
  if (unit === s.weightUnit) return s;
  // Confirmed: convert from canonical kg, not rounded text (m1 drift:
  // 150 kg -> lbs -> "150.003", 0.5 kg -> "0.499").
  if (s.weightConfirmed) return { ...s, weightUnit: unit, weightInput: weightTextForKg(s.weightKg, unit) };
  const num = strictNumber(s.weightInput);
  if (s.weightInput.trim() === "" || !Number.isFinite(num) || num <= 0)
    return { ...s, weightUnit: unit };
  const kg = s.weightUnit === "kg" ? num : num * LBS_TO_KG;
  return { ...s, weightUnit: unit, weightInput: weightTextForKg(kg, unit) };
}

export function applyAgeInput(s: PatientState, text: string, unit: AgeUnit = s.ageUnit): PatientState {
  const num = strictNumber(text);
  const yrs = unit === "years" ? num : num / 12;
  const ok = text.trim() !== "" && isPlausibleAgeYears(yrs);
  return { ...s, ageUnit: unit, ageInput: text, ageYears: ok ? yrs : 0, ageConfirmed: ok };
}

/** Numeric path: canonical YEARS (never months) -> text in current unit. */
export function applyAgeYears(s: PatientState, yrs: number): PatientState {
  if (!Number.isFinite(yrs) || yrs < 0)
    return { ...s, ageYears: 0, ageInput: "", ageConfirmed: false };
  if (!isPlausibleAgeYears(yrs))
    return { ...s, ageYears: 0, ageInput: ageTextForYears(yrs, s.ageUnit), ageConfirmed: false };
  return { ...s, ageYears: yrs, ageInput: ageTextForYears(yrs, s.ageUnit), ageConfirmed: true };
}

export function applyAgeUnit(s: PatientState, unit: AgeUnit): PatientState {
  if (unit === s.ageUnit) return s;
  if (s.ageConfirmed) return { ...s, ageUnit: unit, ageInput: ageTextForYears(s.ageYears, unit) };
  const num = strictNumber(s.ageInput);
  if (s.ageInput.trim() === "" || !Number.isFinite(num) || num < 0)
    return { ...s, ageUnit: unit };
  const yrs = s.ageUnit === "years" ? num : num / 12;
  return { ...s, ageUnit: unit, ageInput: ageTextForYears(yrs, unit) };
}

/** Profile switch / restore: weight kg + age years (-1 = never set). */
export function applyProfile(s: PatientState, weightKg: number, ageYears: number): PatientState {
  let next = applyWeightKg({ ...s, ageUnit: "years" }, weightKg);
  next = ageYears >= 0 ? applyAgeYears(next, ageYears)
    : { ...next, ageYears: 0, ageInput: "", ageConfirmed: false, ageUnit: "years" };
  return next;
}

/** Reset is a patient boundary (loop9-2 W3): weight AND age clear —
 *  clearing weight only composited the next typed weight with the
 *  previous child's confirmed age. */
export function resetWeightState(_s: PatientState): PatientState {
  return { ...blankPatient };
}

/** Confirmed-patient equality (units/text ignored). */
export function sameConfirmedPatient(a: PatientState, b: PatientState): boolean {
  return a.weightConfirmed === b.weightConfirmed && a.weightKg === b.weightKg &&
    a.ageConfirmed === b.ageConfirmed && a.ageYears === b.ageYears;
}

export interface IdentityTracker {
  /** A confirmed patient has been established since the last boundary. */
  established: boolean;
  /** Established patient was cleared/unconfirmed; next confirmed
   *  entry is a new patient unless same-patient correction was armed. */
  boundaryPending: boolean;
  /** When the current patient was first established (ms epoch).
   *  Completing a partial entry is only the same patient inside
   *  COMPLETING_ENTRY_WINDOW_MS of this (loop10-2 M6); undefined =
   *  establishment time unknown (restored/imported) = no completing
   *  exemption, safe direction. */
  establishedAtMs?: number;
  /** Typing session (reaudit-loop12-2 M1): a correction/completing
   *  exemption is consumed on SETTLE, not on the first confirmed
   *  keystroke — typing "11" must not consume on "1" and wipe the
   *  code log on the second digit. While the session is live,
   *  further edits to the session field (completing) or any armed
   *  edit (correction) stay exempt and extend it; WeightContext
   *  settles it after TYPING_SESSION_MS of no edits (or on manual
   *  finish), which is when boundaryPending may clear. */
  typingSession?: TypingSession;
}

export interface TypingSession {
  kind: "correction" | "completing";
  field: "weight" | "age";
  untilMs: number;
  /** Same-field unit toggle during the session (loop14-2 m1): the
   *  session text was CONVERTED ("1" yr -> "12" months), so the
   *  next append operates on converted text ("12"+"2" = 122 months,
   *  not the intended 12 yr) and must not ride the exemption —
   *  unless the correction arm is live (explicit same-patient
   *  declaration). Holds the unit before conversion; toggling back
   *  to it clears the flag. */
  convertedFromUnit?: WeightUnit | AgeUnit;
  /** Session field was the missing field being completed
   *  (loop14-2 m3): clearing it back to blank returns to the
   *  pre-session partial patient, so it is part of the burst.
   *  Clearing a field that was established with the patient is
   *  a boundary, never exempt. */
  fieldWasMissing?: boolean;
  /** A patient/boundary preceded this session (loop15-2 m1):
   *  settling the session fully blank must keep boundaryPending,
   *  or state created in the blank window composites with the
   *  next typed patient. A first-establishment typo session has
   *  no predecessor and settles to a fresh blank. */
  boundaryBeforeSession?: boolean;
  /** Same-value decimal-pause extensions used (loop15-2 m3):
   *  capped so alternating "1."/"1.0" cannot renew the exemption
   *  indefinitely. */
  decimalExtensions?: number;
}

/** Keystroke-gap window for one typing session. Bounded and short:
 *  a later edit after this gap is a new entry (identity), never a
 *  silent continuation. */
export const TYPING_SESSION_MS = 10 * 1000;

/** Settle a typing session (debounce expiry / manual finish): the
 *  exemption is now consumed. boundaryPending clears when the
 *  session field stands confirmed at settle — both fields
 *  confirmed, or a weight-only/age-only correction whose corrected
 *  field was re-entered (loop13-2 M1 related: the missing other
 *  field can then be COMPLETED inside the window from settle,
 *  instead of the boundary standing forever and wiping on the
 *  completing entry). Settling with the session field itself
 *  blank/unconfirmed (clear-only correction, cleared completing
 *  field) leaves the boundary standing so the next entry cannot
 *  composite with the surviving field. */
export function settleTypingSession(
  tracker: IdentityTracker, patient: PatientState, nowMs: number = Date.now(),
): IdentityTracker {
  const session = tracker.typingSession;
  if (!session) return tracker;
  const sessionFieldConfirmed = session.field === "weight"
    ? patient.weightConfirmed : patient.ageConfirmed;
  const bothConfirmed = patient.weightConfirmed && patient.ageConfirmed;
  const clearsBoundary = bothConfirmed ||
    (session.kind === "correction" && sessionFieldConfirmed);
  // First-establishment typo cleared to blank (loop14-2 m3):
  // nothing was ever established and nothing survives, so no
  // boundary can be crossed — the next entry is a fresh first
  // establishment, not an identity change. A correction settling
  // fully blank keeps its boundary (the cleared patient preceded).
  if (session.kind === "completing" && !patient.weightConfirmed && !patient.ageConfirmed)
    return { established: false,
      // m1: a boundary/patient preceded this session (reset ->
      // type "1" -> clear -> settle): keep the boundary so the
      // next entry is an identity change, not a first
      // establishment compositing with blank-window state.
      boundaryPending: session.boundaryBeforeSession ?? false,
      typingSession: undefined };
  return {
    ...tracker,
    established: tracker.established || sessionFieldConfirmed,
    boundaryPending: clearsBoundary ? false : tracker.boundaryPending,
    // A settled correction re-establishes the same patient now:
    // completing the still-missing field is continuous entry
    // inside COMPLETING_ENTRY_WINDOW_MS of the settle (M1 related),
    // even when the original establishment was a restore with no
    // known time. No refresh when the session field is blank.
    establishedAtMs: session.kind === "correction" && sessionFieldConfirmed
      ? nowMs : tracker.establishedAtMs,
    typingSession: undefined,
  };
}

/** Completing-entry window (loop10-2 M6): adding the missing
 *  age/weight is continuous entry only within 15 min of first
 *  establishment; later it is an identity change. */
export const COMPLETING_ENTRY_WINDOW_MS = 15 * 60 * 1000;

/** Correction-arm consumption (loop10-2 W1): the exemption is spent
 *  by the first CONFIRMED-value change it exempted — a confirmed
 *  field changing to a different confirmed value, or an unconfirmed
 *  field becoming confirmed (clear+retype: the clear itself does
 *  NOT consume, the retyped confirmed value does). Identical
 *  re-apply and unit toggles do not consume. */
export function correctionExemptedConfirmedChange(prev: PatientState, next: PatientState): boolean {
  const wt = next.weightConfirmed && (!prev.weightConfirmed || prev.weightKg !== next.weightKg);
  const age = next.ageConfirmed && (!prev.ageConfirmed || prev.ageYears !== next.ageYears);
  // A field merely surviving confirmed (age kept while weight is
  // cleared) is not a change: require the OTHER field to not be a
  // pure clear. Clear-weight + age-kept: wt=false, age=false (same).
  return wt || age;
}
export const initialIdentityTracker: IdentityTracker = { established: false, boundaryPending: false };

export interface IdentityTransition {
  identityChange: boolean;
  tracker: IdentityTracker;
}

/**
 * Identity epoch rule (loop9-2 W3/W4, fix10-B): ANY patient identity
 * change bumps identity (code log + all patient-bound local state
 * reset). Named/unnamed makes no difference; same-numbers profile
 * switch is identity; clear+retype is identity; reset/sync/import
 * are identity. The ONLY exception is an explicitly armed
 * same-patient correction (confirm affordance tapped BEFORE editing)
 * or completing a partially-entered patient (adding the missing
 * age/weight while the confirmed field is unchanged, continuous
 * entry) or re-applying the identical patient (sync/switch to self).
 */
export function identityTransition(
  prev: PatientState, next: PatientState, tracker: IdentityTracker,
  opts: { explicit?: boolean; samePatientCorrection?: boolean; identicalReapply?: boolean; nowMs?: number } = {},
): IdentityTransition {
  const now = opts.nowMs ?? Date.now();
  const nextConfirmed = next.weightConfirmed || next.ageConfirmed;
  const lostConfirmed = (prev.weightConfirmed && !next.weightConfirmed) ||
    (prev.ageConfirmed && !next.ageConfirmed);
  const changedField: "weight" | "age" =
    prev.weightInput !== next.weightInput || prev.weightConfirmed !== next.weightConfirmed ||
    prev.weightKg !== next.weightKg ? "weight" : "age";
  // Non-typing same-confirmed edit (loop13-2 W1/M1): a unit toggle
  // on EITHER field, or a same-value retype that only changes text
  // form ("1" -> "01"), is not a typing edit. It must neither
  // migrate a live typing session to the other field (W1: age
  // session + kg->lbs toggle + append digit exempted 10 kg ->
  // 99.8 kg) nor wipe it and strand boundaryPending (M1: toggle
  // mid-correction, settle no-ops, next digit wipes the code log),
  // nor extend it. The session is preserved exactly; an already
  // expired session settles properly instead of being dropped.
  const sameConfirmedEdit = sameConfirmedPatient(prev, next);
  const preserveSession = (): IdentityTransition => {
    const session = tracker.typingSession;
    if (session && now > session.untilMs)
      return { identityChange: false, tracker: settleTypingSession(tracker, next, now) };
    if (session) {
      const prevUnit = session.field === "weight" ? prev.weightUnit : prev.ageUnit;
      const nextUnit = session.field === "weight" ? next.weightUnit : next.ageUnit;
      const prevText = session.field === "weight" ? prev.weightInput : prev.ageInput;
      const nextText = session.field === "weight" ? next.weightInput : next.ageInput;
      const otherTextSame = session.field === "weight"
        ? prev.ageInput === next.ageInput && prev.ageUnit === next.ageUnit
        : prev.weightInput === next.weightInput && prev.weightUnit === next.weightUnit;
      // Same-field unit toggle (loop14-2 m1): session survives
      // (M1) but is flagged converted — the next append on the
      // converted text is not exempt without a live arm.
      // Toggling back to the pre-conversion unit clears it.
      if (prevUnit !== nextUnit) {
        const convertedFromUnit = session.convertedFromUnit === nextUnit
          ? undefined : session.convertedFromUnit ?? prevUnit;
        return { identityChange: false, tracker: {
          ...tracker,
          established: nextConfirmed || tracker.established,
          typingSession: { ...session, convertedFromUnit },
        } };
      }
      // Decimal pause (loop14-2 m3): "1" -> "1." is same-confirmed
      // typing, not a retype form — it extends the session so
      // "1.5" after a pause stays one burst. Atomic retype form
      // ("1" -> "01", not a prefix burst) still does not extend.
      if (otherTextSame && nextText !== prevText &&
          (nextText.startsWith(prevText) || prevText.startsWith(nextText)) &&
          // Cap same-value renewals (loop15-2 m3): alternating
          // "1." <-> "1.0" extended the session forever. Two
          // extensions bound the pause; after that the session
          // expires on its existing deadline.
          (session.decimalExtensions ?? 0) < 2)
        return { identityChange: false, tracker: {
          ...tracker,
          established: nextConfirmed || tracker.established,
          typingSession: { ...session, untilMs: now + TYPING_SESSION_MS,
            decimalExtensions: (session.decimalExtensions ?? 0) + 1 },
        } };
    }
    return { identityChange: false, tracker: {
      ...tracker,
      established: nextConfirmed || tracker.established,
    } };
  };
  if (opts.samePatientCorrection) {
    if (sameConfirmedEdit) return preserveSession();
    // Loop11-2 W1 + loop12-2 M1: a NON-consuming exempted edit
    // (clear, identical retype, unit toggle) must NOT erase
    // boundaryPending, and a consuming keystroke does not clear it
    // either — it OPENS/EXTENDS a typing session and the boundary
    // clears only on settle (both fields confirmed). Typing "11"
    // after a clear therefore stays exempt on both digits; arm
    // expiry/manual finish after a clear-only edit still leaves
    // the boundary standing (no session was opened).
    const consumed = correctionExemptedConfirmedChange(prev, next);
    // Non-consuming edit (loop14-2 m2): typing/clearing the OTHER
    // field while armed must not migrate or extend the session —
    // the exemption moves only on a consuming confirmed change.
    // The existing session is preserved exactly (field + expiry).
    // Preserve ANY live session exactly (loop15-2 m2): dropping a
    // pre-existing completing session here armed boundaryPending
    // and made the next confined append an identity wipe.
    const session: TypingSession | undefined = consumed
      ? { kind: "correction", field: changedField, untilMs: now + TYPING_SESSION_MS }
      : tracker.typingSession;
    return { identityChange: false, tracker: {
      established: nextConfirmed || tracker.established,
      boundaryPending: lostConfirmed ? true : tracker.boundaryPending,
      establishedAtMs: tracker.establishedAtMs ?? (nextConfirmed ? now : undefined),
      typingSession: session,
    } };
  }
  // Live typing session without the arm (arm expired mid-typing, or
  // completing entry): confined edits stay exempt and extend the
  // session. The session field is IMMUTABLE here (loop13-2 W1):
  // confinement is strict — the other field's text, unit,
  // confirmed flag and value must all be unchanged, and the
  // session field's own text must actually change. An other-field
  // edit used to pass the burst test vacuously (session text
  // unchanged) and migrate the session, after which appends to
  // the other field were exempt. Switching fields is only
  // authorised while the correction arm is live (branch above).
  const live = tracker.typingSession && now <= tracker.typingSession.untilMs
    ? tracker.typingSession : undefined;
  if (live && !opts.explicit && !opts.identicalReapply) {
    // Unit toggle / same-value retype: preserve exactly (W1/M1).
    if (sameConfirmedEdit) return preserveSession();
    const otherUnchanged = live.field === "age"
      ? prev.weightInput === next.weightInput && prev.weightUnit === next.weightUnit &&
        prev.weightConfirmed === next.weightConfirmed && prev.weightKg === next.weightKg
      : prev.ageInput === next.ageInput && prev.ageUnit === next.ageUnit &&
        prev.ageConfirmed === next.ageConfirmed && prev.ageYears === next.ageYears;
    // A typing burst is append/backspace on the session field's
    // text ("1"->"11", "12"->"1"); an atomic replace ("10"->"20")
    // or clearing a confirmed field is NOT a burst — normal rules
    // (identity) apply. Armed correction is exempt via its own
    // branch above, never via this one.
    const prevText = live.field === "age" ? prev.ageInput : prev.weightInput;
    const nextText = live.field === "age" ? next.ageInput : next.weightInput;
    const typingBurst = nextText !== prevText &&
      (nextText.startsWith(prevText) || prevText.startsWith(nextText));
    // Clear-to-blank mid-session (loop14-2 m3): correcting a typo
    // by clearing the session field is part of the burst, not an
    // identity change. The boundary is armed (lostConfirmed) so
    // settling blank still guards the surviving field; retyping
    // inside the session stays exempt. Converted text (m1) is
    // exempt from neither rule without a live arm.
    const clearedSessionField = nextText.trim() === "" && prevText.trim() !== "" &&
      (live.kind === "correction" || live.fieldWasMissing ||
        prevText.trim().length === 1); // single-char typo (m3)
    if (!live.convertedFromUnit && typingBurst && otherUnchanged &&
        (!lostConfirmed || clearedSessionField)) {
      return { identityChange: false, tracker: {
        ...tracker,
        established: nextConfirmed || tracker.established,
        boundaryPending: lostConfirmed ? true : tracker.boundaryPending,
        typingSession: { ...live, untilMs: now + TYPING_SESSION_MS },
      } };
    }
    // Unconfined edit during a session: fall through — normal
    // rules make it an identity change (or a fresh completing
    // entry when the other field is genuinely being added).
  }
  const base: IdentityTracker = { ...tracker, typingSession: undefined };
  // Identical re-apply (loop10-2 W4): preserves boundaryPending —
  // re-applying the age-only patient after a clear must not consume
  // the boundary, or the next typed weight composites with that age.
  // A live typing session is preserved too (loop13-2 M1 family):
  // a sync re-apply mid-typing must not strand the boundary.
  if (opts.identicalReapply && sameConfirmedEdit && !opts.explicit)
    return preserveSession();
  if (opts.explicit)
    return { identityChange: true, tracker: {
      established: nextConfirmed, boundaryPending: !nextConfirmed || lostConfirmed,
      establishedAtMs: nextConfirmed ? now : undefined,
    } };
  const established = tracker.established || prev.weightConfirmed || prev.ageConfirmed;
  if (!established && !tracker.boundaryPending)
    return { identityChange: false, tracker: {
      established: nextConfirmed, boundaryPending: false,
      establishedAtMs: nextConfirmed ? now : undefined,
      // First establishment typing ("1" then "11" on a blank
      // patient) needs no session: nothing established yet, and
      // the second digit is a change to a just-established field
      // handled below via the completing-style session opened
      // here when a field first confirms.
      typingSession: nextConfirmed && !(prev.weightConfirmed || prev.ageConfirmed)
        ? { kind: "completing", field: changedField, untilMs: now + TYPING_SESSION_MS }
        : undefined,
    } };
  // Completing the same partially-entered patient: one confirmed
  // field unchanged, the other goes unconfirmed -> confirmed —
  // only inside the continuous-entry window (M6). Establishment
  // time unknown (restored/imported) never completes silently.
  // Opens a typing session so "1" -> "12" stays completing (M1).
  const withinWindow = tracker.establishedAtMs !== undefined &&
    now - tracker.establishedAtMs <= COMPLETING_ENTRY_WINDOW_MS;
  const completingField: "weight" | "age" | null =
    prev.weightConfirmed && next.weightConfirmed && prev.weightKg === next.weightKg && !prev.ageConfirmed && next.ageConfirmed ? "age"
    : prev.ageConfirmed && next.ageConfirmed && prev.ageYears === next.ageYears && !prev.weightConfirmed && next.weightConfirmed ? "weight"
    : null;
  if (completingField && !tracker.boundaryPending && withinWindow)
    return { identityChange: false, tracker: {
      established: true, boundaryPending: false, establishedAtMs: tracker.establishedAtMs,
      typingSession: { kind: "completing", field: completingField, untilMs: now + TYPING_SESSION_MS, fieldWasMissing: true },
    } };
  // Same confirmed patient (unit toggle, identical text): NOT an
  // identity change and must NOT consume boundaryPending (W4) —
  // clear weight -> toggle kg/lbs -> type another child's weight
  // with the first child's age kept is still a boundary crossing.
  // A live typing session is preserved, never wiped (loop13-2
  // M1); an expired one settles here instead of stranding.
  if (sameConfirmedEdit) return preserveSession();
  // Any other change to an established patient (different confirmed
  // value, confirmed -> cleared/implausible, or first confirmed
  // entry after a boundary) is a new patient.
  return {
    identityChange: true,
    tracker: {
      established: nextConfirmed, boundaryPending: !nextConfirmed || lostConfirmed,
      establishedAtMs: nextConfirmed ? now : undefined,
      // The new patient's first confirmed field may still be
      // mid-typing ("1" of "11" after a boundary): open a
      // completing session confined to that field so the next
      // digit does not wipe state again. The identity change for
      // THIS digit already fired; the session only covers the
      // rest of the same typing burst.
      // Never after a lost field: clear -> retype must stay an
      // identity change (composite guard), not a typing burst.
      typingSession: nextConfirmed && !lostConfirmed
        ? { kind: "completing", field: changedField, untilMs: now + TYPING_SESSION_MS,
            boundaryBeforeSession: tracker.boundaryPending || established }
        : undefined,
    },
  };
}

/** Identity binding (loop8-2 W1): a named profile only labels the
 *  current patient while weight AND age still match it exactly.
 *  Age-unknown profile (-1) matches only an unconfirmed age. */
export function profileMatchesPatient(
  p: { weightKg: number; ageYears: number }, s: PatientState,
): boolean {
  if (!s.weightConfirmed || Math.abs(s.weightKg - p.weightKg) > 1e-9) return false;
  return p.ageYears < 0 ? !s.ageConfirmed
    : s.ageConfirmed && Math.abs(s.ageYears - p.ageYears) <= 1e-9;
}

export interface SyncedPatientBackup {
  weightKg?: number | null;
  age?: number | null;
  weightUnit?: WeightUnit;
  ageUnit?: AgeUnit;
}

/** Cloud restore (loop8-2 W2): weight+age are applied as ONE patient
 *  or cleared as one — never composited with the previous patient.
 *  Cleared tombstone (weightKg 0 / age null, as pushed) and absent
 *  fields both clear; implausible values unconfirm via the gates. */
export function applySyncedPatient(s: PatientState, b: SyncedPatientBackup): PatientState {
  let next: PatientState = {
    ...s,
    weightUnit: b.weightUnit === "lbs" ? "lbs" : "kg",
    ageUnit: b.ageUnit === "months" ? "months" : "years",
    weightKg: 0, weightInput: "", weightConfirmed: false,
    ageYears: 0, ageInput: "", ageConfirmed: false,
  };
  if (typeof b.weightKg === "number" && b.weightKg > 0) next = applyWeightKg(next, b.weightKg);
  if (typeof b.age === "number" && b.age >= 0) next = applyAgeYears(next, b.age);
  return next;
}

/** Local unit toggles convert text, never reinterpret it (M2).
 *  Blank/invalid text is preserved as typed. */
export function convertWeightText(text: string, from: WeightUnit, to: WeightUnit): string {
  if (from === to) return text;
  const num = strictNumber(text);
  if (text.trim() === "" || !Number.isFinite(num) || num <= 0) return text;
  return weightTextForKg(from === "kg" ? num : num * LBS_TO_KG, to);
}
export function convertAgeText(text: string, from: AgeUnit, to: AgeUnit): string {
  if (from === to) return text;
  const num = strictNumber(text);
  if (text.trim() === "" || !Number.isFinite(num) || num < 0) return text;
  return ageTextForYears(from === "years" ? num : num / 12, to);
}

/**
 * Profile-roster merge (loop11-2 M5): one rule for initial load AND
 * backup-import reload. Stored roster is capped to the newest `max`
 * (slice(-max) everywhere — the load merge's slice(0,max) disagreed
 * and dropped a just-saved racing profile while activeProfileId
 * pointed at it). Profiles saved during the storage read (`racing`,
 * ids not in stored) are NEVER dropped: the result may exceed `max`
 * by the racing count rather than silently slicing a stored profile
 * away (save guard refuses further saves while at/over cap, so the
 * excess is self-limiting and user-visible via delete).
 */
export function mergeProfileRoster<T extends { id: string }>(
  stored: T[], racing: T[], max: number,
): T[] {
  const storedCapped = stored.slice(-max);
  // Loop25-2 m-e24: dedup duplicate ids first-wins WITHIN the
  // capped stored roster (and within racing), not only
  // racing-vs-stored. The loop24 canonical fold at stored load
  // turns pre-fix twins (caf\u00e9 / cafe\u0301) into two
  // records with the SAME id — switch/find took the first,
  // delete-by-id removed both, backup export blocked on its
  // duplicate check. Dedup after the cap slice (not in
  // storedProfiles before it) so a twin whose first copy fell
  // outside the newest-`max` window still survives via its
  // in-window copy. Stored wins over racing, as before.
  const seen = new Set<string>();
  const storedUnique = storedCapped.filter((x) =>
    seen.has(x.id) ? false : (seen.add(x.id), true));
  const fresh = racing.filter((x) =>
    seen.has(x.id) ? false : (seen.add(x.id), true));
  return [...storedUnique, ...fresh];
}

/**
 * Identical sync re-apply (loop11-2 m3): same CONFIRMED values is
 * not identical if a typed-but-unconfirmed entry would be erased —
 * weight confirmed + implausible age typed + cloud age null used to
 * silently clear the typed age. A field counts identical only when
 * it is confirmed (value equality already checked) or its typed
 * text is unchanged by the re-apply.
 */
export function identicalSyncedPatient(prev: PatientState, next: PatientState): boolean {
  if (!sameConfirmedPatient(prev, next)) return false;
  const wtOk = prev.weightConfirmed || prev.weightInput.trim() === next.weightInput.trim();
  const ageOk = prev.ageConfirmed || prev.ageInput.trim() === next.ageInput.trim();
  return wtOk && ageOk;
}

/** Invariant check used by regression tests. */
export function patientStateConsistent(s: PatientState): boolean {
  if (s.weightConfirmed !== isPlausibleWeightKg(s.weightKg)) return false;
  if (!s.weightConfirmed && s.weightKg !== 0) return false;
  if (s.weightConfirmed) {
    const num = strictNumber(s.weightInput);
    const kg = s.weightUnit === "kg" ? num : num * LBS_TO_KG;
    if (!Number.isFinite(kg) || Math.abs(kg - s.weightKg) > 0.06) return false;
  }
  if (s.ageConfirmed && !isPlausibleAgeYears(s.ageYears)) return false;
  if (!s.ageConfirmed && s.ageYears !== 0) return false;
  if (s.ageConfirmed) {
    const num = strictNumber(s.ageInput);
    const yrs = s.ageUnit === "years" ? num : num / 12;
    if (!Number.isFinite(yrs) || Math.abs(yrs - s.ageYears) > 0.01) return false;
  }
  return true;
}
