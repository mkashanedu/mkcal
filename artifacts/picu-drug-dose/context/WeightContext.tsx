import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { isPlausibleAgeYears, isPlausibleWeightKg, strictNumber } from "@/lib/plausibility";
import {
  applyAgeInput, applyAgeUnit, applyAgeYears, applyProfile,
  applySyncedPatient as applySyncedPatientState, applyWeightInput,
  applyWeightKg, applyWeightUnit, blankPatient,
  identicalSyncedPatient, identityTransition, mergeProfileRoster,
  settleTypingSession, TYPING_SESSION_MS,
  initialIdentityTracker, profileMatchesPatient, resetWeightState,
  sameConfirmedPatient, type AgeUnit, type IdentityTracker,
  type PatientState, type SyncedPatientBackup, type WeightUnit,
} from "@/lib/patientContext";
import {
  canonicalCalcFavoriteIds, canonicalPatientProfile,
  canonicalActiveProfileId, canonicalProfileRoster,
  mergeLoadedFavorites, unrepresentedProfileRecords,
  normalizeProfileName, validPatientProfile,
} from "@/lib/syncBackup";

export const MIN_WEIGHT_KG = 0.5;
export const MAX_WEIGHT_KG = 150;

export interface PatientSnapshot {
  mutationVersion: number;
  weightConfirmed: boolean;
  weightKg: number;
  ageConfirmed: boolean;
  ageYears: number;
  weightEntered: boolean;
  ageEntered: boolean;
  activeProfileId: string | null;
}

interface WeightContextValue {
  /** Canonical numeric weight, kg. 0 unless weightConfirmed — an
   *  entered-but-implausible value is NEVER exposed here, so legacy
   *  `weight > 0` consumers cannot compute from it (loop7-2 W1/W2). */
  weight: number;
  weightKg: number;
  /** Canonical kg setter; syncs weightInput (current unit) + confirmed.
   *  Manual mutation: clears active-profile identity (loop8-2 W1). */
  setWeight: (w: number) => void;
  /** Text in weightUnit. Typing updates numeric+confirmed atomically
   *  and clears active-profile identity. */
  weightInput: string;
  setWeightInput: (s: string, unit?: WeightUnit) => void;
  weightUnit: WeightUnit;
  /** Converts displayed text; numeric kg unchanged; identity kept. */
  setWeightUnit: (u: WeightUnit) => void;
  weightConfirmed: boolean;
  resetWeight: () => void;

  /** Canonical numeric age, YEARS. 0 unless ageConfirmed (confirmed
   *  newborn is age 0 with ageConfirmed=true). */
  age: number;
  ageYears: number;
  ageMonths: number | undefined;
  /** Canonical YEARS setter; manual mutation clears identity. */
  setAge: (a: number) => void;
  /** Text in ageUnit; months are converted to years, never stored raw. */
  ageInput: string;
  setAgeInput: (s: string, unit?: AgeUnit) => void;
  ageConfirmed: boolean;
  ageUnit: AgeUnit;
  setAgeUnit: (u: AgeUnit) => void;

  /** Bumps on ANY identity change and any confirmed-patient change
   *  (incl. same-numbers profile switch) — all patient-bound local
   *  state resets on this (loop9-2 W4/M1 census). */
  patientEpoch: number;
  /** Bumps on ANY patient identity change: named/unnamed manual
   *  change, clear+retype, reset, profile switch (even same
   *  numbers), sync restore, backup import. Code log resets on
   *  this. The only exception is an armed same-patient correction. */
  identityEpoch: number;
  /** Same-patient correction affordance (fix10-B): arm BEFORE
   *  editing weight/age to declare "same child, correcting the
   *  entry" — identity/code log/local state then survive the edit.
   *  Unarmed edits are a new patient. Auto-disarms after 60 s. */
  samePatientCorrectionArmed: boolean;
  setSamePatientCorrectionArmed: (armed: boolean) => void;
  /** Fresh snapshot for async guards (SyncBridge pull, loop8-2 W2). */
  getPatientSnapshot: () => PatientSnapshot;
  /** Initial AsyncStorage load completion (loop11-2 W2): sync pull
   *  must not apply over a not-yet-loaded local patient/favorites —
   *  the blank pre-load snapshot bypassed the replace confirm and
   *  the load then discarded the stored local patient. */
  patientLoaded: boolean;
  favoritesLoaded: boolean;
  /** Atomic cloud restore incl. cleared tombstone; clears identity.
   *  Returns false (applies nothing) if the patient mutated since
   *  `expectedMutationVersion` was captured. */
  applySyncedPatient: (b: SyncedPatientBackup, expectedMutationVersion: number) => boolean;

  favorites: string[];
  toggleFavorite: (drugId: string) => void;
  /** Sync boundary (M6): exact validated replace, guarded by the
   *  version captured at pull start so a toggle during the pull is
   *  never toggled back. Returns false if version moved. */
  getFavoritesVersion: () => number;
  /** Fresh favorites from the ref (sync lastPush snapshot, W2). */
  getFavorites: () => string[];
  replaceFavorites: (ids: string[], expectedVersion: number) => boolean;
  isFavorite: (drugId: string) => boolean;
  profiles: PatientProfile[];
  /** Non-null ONLY while the current patient still matches that
   *  profile; any manual typing/reset/sync/import clears it. */
  activeProfileId: string | null;
  /** Loop28-2 m-a27: non-null when stored profile data is
   *  damaged/invalid/unread, or a save has not reached storage
   *  — the Patients list must warn instead of letting a
   *  session-only profile look saved. */
  profileStorageWarning: string | null;
  /** Which warning stands (loop29-2 m-c28): the Patients
   *  list refreshes a stale save message when this changes
   *  to a kind that contradicts it. */
  profileStorageWarningKind:
    "damaged" | "read-failed" | "write-failed" | "invalid" |
    "unpersisted" | "other" | null;
  /** A stored-roster read has actually failed and not yet
   *  succeeded — the ONLY state where a retry-read button
   *  does anything (loop29-2 m-c28 dead retry). */
  profileStorageReadFailed: boolean;
  /** Stored profile bytes are damaged (unparseable/non-list). */
  profileStorageDamaged: boolean;
  /** Stored invalid/malformed records kept untouched, not shown. */
  invalidProfileRecordCount: number;
  /** "saved" = write issued to healthy storage; "session-only"
   *  = damaged storage suppressed the write, profile exists
   *  only until relaunch/recovery; "pending" = stored roster
   *  not read yet, write lands when the read/retry lands;
   *  "refused" = nothing was added. */
  saveCurrentAsProfile: (name: string) =>
    "saved" | "session-only" | "pending" | "refused";
  switchProfile: (id: string) => void;
  deleteProfile: (id: string) => void;
  /** Re-read the roster after a backup import/Undo/Redo
   *  replace (loop30-2 m-b29): landed only when the read
   *  landed (or a newer replace superseded it), not landed
   *  when it failed and a start-ids retry is armed — the
   *  caller must hold the replace mutex until this settles
   *  and must not report the list as restored then.
   *  Loop31-2 m-b30: profileCount is the LANDED roster size
   *  (imported ± a save/delete that raced the confirm,
   *  which deferred persist now lets through), never the
   *  staged backup count; racingSaved/racingDeleted name
   *  that delta. profileCount is null when the landed
   *  roster is unknown (read failed / superseded). */
  reloadProfiles: () => Promise<ProfileReloadOutcome>;
  /** Re-read stored profiles after a failed read (m-a27).
   *  Resolves "landed" when the read landed (including
   *  landing on damaged bytes, which the warning then
   *  describes) and "failed" when it failed again, so the
   *  Patients list never leaves "Retrying…" standing
   *  (loop30-2 m-c29). */
  retryProfileStorage: () => Promise<"landed" | "failed">;
  /** Explicitly confirmed recovery (m-a27): permanently remove
   *  damaged bytes / invalid stored records, keeping shown
   *  and hidden valid profiles and storing session profiles.
   *  "removed" = recovered roster written whole; "partial"
   *  = damaged data removed and recovered roster written,
   *  but a save/delete that landed during removal could not
   *  be written (loop29-2 m-b28 — never reported as NOT
   *  removed); "failed" = nothing was removed. */
  removeDamagedProfileRecords: () =>
    Promise<"removed" | "partial" | "failed">;
  /** Whole-roster replace mutex (loop29-2 m-b28): backup
   *  import/Undo/Redo and damaged-data removal must never
   *  write over each other. Returns a release function, or
   *  null when another replace is already in flight. */
  beginProfileDataReplace: () => (() => void) | null;
}

/** Outcome of a backup import/Undo/Redo roster reload
 *  (loop31-2 m-b30): see reloadProfiles above. */
export interface ProfileReloadOutcome {
  landed: boolean;
  profileCount: number | null;
  racingSaved: number;
  racingDeleted: number;
}

export interface PatientProfile {
  id: string;
  name: string;
  weightKg: number;
  /** -1 = age was never confirmed when saved. */
  ageYears: number;
}

const WeightContext = createContext<WeightContextValue | null>(null);

export const MAX_PROFILES = 200; // = backup import cap; save never slices imported roster away (m1)
// Shared profile validator (loop17-2 m-a17): the same gate as
// backup import/export — id content/padding checked too, padded
// names rejected instead of stored as-is. See syncBackup.
// Loop24-2: stored profiles canonicalise at load (NFD /
// double-space names fold instead of vanishing under the
// canonical validator; every other rule rejects as before).
// Loop25-2 m-e24: the fold can manufacture duplicate ids
// (pre-fix canonical twins) — mergeProfileRoster dedups
// first-wins at every one of the 5 load sites below.
const storedProfiles = (arr: unknown[]): PatientProfile[] =>
  arr.map(canonicalPatientProfile)
    .filter((p): p is PatientProfile => p !== null);

// Heal-persist decision (loop26-2 m-a25): the deduped roster
// must reach storage on the normal initial-load and reload
// paths too, not only after a save/delete — raw-storage
// readers (backup export) otherwise keep seeing pre-fix twins.
// Returns the merged roster text to write, or null to leave
// storage untouched: unparseable/non-list raw bytes are
// preserved for recovery, and a roster canonicalProfileRoster
// refuses (an entry that cannot canonicalise, or unique ids
// over the cap / outside the cap window) is never heal-written
// over — dropping those records silently would be data loss;
// export refuses them truthfully instead. When it does write,
// the only records dropped are canonical duplicates, exactly
// the in-memory dedup the user already sees.
const rosterHealWrite = (
  rawArr: unknown[] | null, merged: PatientProfile[],
): string | null => {
  if (!rawArr) return null;
  if (!canonicalProfileRoster(rawArr, MAX_PROFILES).ok) return null;
  const text = JSON.stringify(merged);
  return text === JSON.stringify(rawArr) ? null : text;
};

// Whole-roster write guard (loop27-2 m-b26/m-c26): the heal
// paths above already refuse to write over a roster they
// cannot represent, but every OTHER whole-roster write —
// patient-read retries, mutation-before-load, a racing save,
// the read-failure persist retry, reload racing/tombstones,
// and explicit save/delete — persisted the filtered,
// cap-sliced in-memory roster whole, silently dropping
// invalid records, truncating over-cap rosters and
// overwriting corrupt bytes on paths the user did not direct
// at those records (deleting one shown profile to fit the
// export cap also discarded every invisible profile). Every
// read of the stored roster now notes its preservation state
// — the records the visible roster does not represent
// (unrepresentedProfileRecords: invalid entries verbatim +
// one roster copy of each invisible unique id), or corrupt
// (stored bytes present but unparseable/non-list) — and
// every necessary whole-roster write re-attaches those
// records ahead of the visible roster, or is suppressed
// whole over corrupt bytes. The only records any write
// drops are canonical duplicates, exactly the dedup the
// user already sees. Backup import/Undo writes in
// BackupTool are the explicit whole-roster replace/restore
// (snapshot + confirm counts) and reloadProfiles re-notes
// preservation from what they wrote.
interface RosterPreservation { records: unknown[]; corrupt: boolean }
const rosterPreservation = (
  rawArr: unknown[] | null, corrupt: boolean,
  merged: PatientProfile[], extraRepresentedIds?: ReadonlySet<string>,
): RosterPreservation => {
  if (corrupt || !rawArr) return { records: [], corrupt };
  const represented = new Set(merged.map((x) => x.id));
  extraRepresentedIds?.forEach((id) => represented.add(id));
  return {
    records: unrepresentedProfileRecords(rawArr, represented, MAX_PROFILES),
    corrupt: false,
  };
};
const preservedRosterText = (
  pres: RosterPreservation, merged: PatientProfile[],
): string | null =>
  pres.corrupt ? null : JSON.stringify([...pres.records, ...merged]);

export function WeightProvider({ children }: { children: React.ReactNode }) {
  // NO seeded patient; ONE state object so text/numeric/unit/confirmed
  // can never desync (every setter is a pure atomic transition).
  const [patient, setPatient] = useState<PatientState>(blankPatient);
  const patientRef = useRef(patient);
  const mutationVersion = useRef(0);
  const [patientEpoch, setPatientEpoch] = useState(0);
  const [identityEpoch, setIdentityEpoch] = useState(0);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [profiles, setProfiles] = useState<PatientProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const activeProfileIdRef = useRef<string | null>(null);
  const identityTracker = useRef<IdentityTracker>(initialIdentityTracker);
  const profilesRef = useRef<PatientProfile[]>([]);
  const profilesLoadedRef = useRef(false);
  const reloadGenRef = useRef(0);
  const favoritesVersion = useRef(0);
  const favoritesRef = useRef<string[]>([]);
  const [samePatientCorrectionArmed, setCorrectionArmedState] = useState(false);
  const [patientLoaded, setPatientLoaded] = useState(false);
  const [favoritesLoaded, setFavoritesLoaded] = useState(false);
  const patientLoadedRef = useRef(false);
  const favoritesLoadedRef = useRef(false);
  const favoritesReplacedBeforeLoadRef = useRef(false);
  const favoritesDirtyBeforeLoadRef = useRef(false);
  // Read-failure clobber guard (loop15-2 M-B): after a failed
  // calc-favorites read, ordinary persists suppress + retry-merge
  // until the stored list is actually read — suppression no
  // longer expires after one write. Explicit replace (sync) wins.
  const favoritesPersistSuppressRef = useRef(false);
  const favoritesReadFailedBaseRef = useRef<string[]>([]);
  const favoritesRetryInFlightRef = useRef(false);
  const favoritesReplaceGenRef = useRef(0);
  // Patient read failure (loop15-2 m6): a failed initial patient
  // read must not let the first manual edit persist one field and
  // removeItem the other over the unread stored patient. Persist
  // suppresses + retries until the stored patient is read (and
  // restored if the screen is still blank), the new patient is
  // complete (both fields confirmed), or an explicit boundary
  // (reset/profile/sync) wins whole.
  const patientReadFailedRef = useRef(false);
  const patientRetryInFlightRef = useRef(false);
  // Profile roster read failure (loop14-2 M2c): saving/deleting
  // after a failed roster read must not write the partial roster
  // over the unread stored one — persist retries the read and
  // merges, or suppresses if it fails again.
  const profilesReadFailedRef = useRef(false);
  // Preservation state of the last stored-roster read
  // (loop27-2 m-b26): unrepresented records / corrupt bytes
  // every whole-roster write must preserve or suppress over.
  const rosterPreservationRef = useRef<RosterPreservation>(
    { records: [], corrupt: false });
  // Loop28-2 m-a27: damaged/invalid/unread stored profiles
  // must be VISIBLE in the Patients list — a profile saved
  // over damaged bytes is session-only, and silently clearing
  // the name field made it look saved. Warning state mirrors
  // the preservation/read-failed/unpersisted refs below.
  const [profileStorageWarning, setProfileStorageWarning] =
    useState<string | null>(null);
  // Loop29-2 m-c28: the warning KIND and the read-failed
  // flag are exposed alongside the text — the Patients list
  // must refresh a stale "Profile saved ✓" when a write
  // then fails, and must offer retry-read only while a
  // roster read has actually failed (the old button also
  // appeared for write-failure/unpersisted warnings, where
  // retryProfilesRead no-ops).
  const [profileStorageWarningKind, setProfileStorageWarningKind] =
    useState<"damaged" | "read-failed" | "write-failed" |
      "invalid" | "unpersisted" | "other" | null>(null);
  const [profileStorageReadFailed, setProfileStorageReadFailed] =
    useState(false);
  // A roster write failed and no later write has landed:
  // the warning must survive refreshes (a later save/delete
  // recomputing the warning must not silently clear it).
  const rosterWriteFailedRef = useRef(false);
  // Whole-roster replace mutex (loop29-2 m-b28): damaged-
  // data removal vs backup import/Undo/Redo writes.
  const profileDataReplaceInFlightRef = useRef(false);
  // Loop30-2 m-b29 (same window): a save/delete landing
  // while a replace is in flight must not issue its own
  // whole-roster write over the replace (or be dropped by
  // the reload snapshot) — its persist is deferred and
  // flushed when the mutex releases, by which time the
  // session roster is the post-replace roster (or, on an
  // aborted replace, the mutated pre-replace roster).
  const rosterPersistDeferredRef = useRef(false);
  // Loop31-2 m-c30/m-d30: each whole-roster replace gets an
  // epoch. A delete tombstone created under a replace is
  // scoped to that epoch, so a tombstone from an aborted /
  // failed replace (whose delete the deferred flush or the
  // session roster already accounts for) cannot ride into
  // the NEXT import's reload and silently delete a same-id
  // profile the user directed to restore; recovery and the
  // generic retry-merge still honour every tombstone (their
  // stored∪session merge must never resurrect a directed
  // delete). Retry taps during a replace wait on the settle
  // waiters below and then re-evaluate, instead of settling
  // instantly to a stale failure message (m-d30).
  const profileReplaceEpochRef = useRef(0);
  const replaceSettleWaitersRef = useRef<Array<() => void>>([]);
  // Loop32-2 m-a31: the initial roster load landing while a
  // replace still holds the mutex is blocked from landing —
  // if that replace then aborts without writing profiles or
  // landing a reload, nothing re-triggered the load and the
  // roster stayed silently unloaded (empty list, no warning,
  // saves "pending" forever) until relaunch. The blocked
  // load marks the roster read-failed (warning + retry
  // button stand, saves report pending truthfully) and
  // registers here; mutex release (after the deferred flush
  // settles) or a mutex-less reload settling drains these,
  // and the waiter re-runs the retry-merge if the replace
  // wrote nothing — an armed reload retry or a landed
  // reload/recovery owns the roster instead and the waiter
  // stands down.
  const rosterLoadSettleWaitersRef = useRef<Array<() => void>>([]);
  // Loop33-2 M-a32: the blocked landing above also skipped
  // the active-profile label disposition. Typed-before-load
  // must clear the stored id (unless set this session) or a
  // same-numbers different child wears the old name on
  // relaunch once the roster recovers; the normal branch
  // must restore the matching label or clear a mismatched
  // one, or the session marker is lost and re-saving the
  // shown patient duplicates it. The skipped disposition
  // is carried here and applied when the roster next lands
  // without a directed replace having disposed of the
  // label (generic retry-merge, recovery kept-roster,
  // identical reload), re-validated against the patient
  // and any session-set label at that moment. A directed
  // replace that removes the label (armed / landed reload)
  // discards it — restoring then could resurrect a label
  // for an imported same-id profile.
  const deferredActiveLabelRef = useRef<{
    kind: "clear-unless-session" | "restore-or-clear";
    storedActiveId: string | null;
    disposalGen: number;
  } | null>(null);
  // Loop34-2 M-a33: directed label disposal is a generation,
  // not a session-permanent flag. Each directed removal
  // (armed / non-identical landed reload) bumps it; a label
  // read captures the generation when it STARTS (initial
  // load / patient retry) and its blocked disposition is
  // discarded only if a disposal landed after that capture
  // — that disposal disposed of the label the read saw.
  // A read started after the disposal saw the post-import
  // label state, so its disposition carries and applies
  // normally (the old boolean discarded it forever, losing
  // a later session marker). Binding is capture-time, never
  // landing-time: resetting on a kept landing would reopen
  // same-id imported-profile label resurrection for a read
  // that predates the import.
  const labelDisposalGenRef = useRef(0);
  // Profile delete during reloadProfiles (loop13-2 m5): ids
  // deleted while a reload read is in flight are tombstoned
  // for that reload so a pre-delete stored read cannot
  // resurrect them. Value = replace epoch the delete was
  // directed under, or null when no replace was in flight
  // (read-failed / armed-reload delete — honoured by the
  // next reload/retry/recovery that merges stored∪session).
  const reloadInFlightRef = useRef(0);
  const deletedDuringReloadRef =
    useRef<Map<string, number | null>>(new Map());
  const [profileStorageDamaged, setProfileStorageDamaged] = useState(false);
  const [invalidProfileRecordCount, setInvalidProfileRecordCount] =
    useState(0);
  // Profiles added this session whose roster write has not
  // landed (damaged bytes suppressed it, or the stored roster
  // is still unread). Their ids must never be persisted as
  // the active profile — relaunch would pair the label with
  // a profile that is not in storage.
  const unpersistedProfileIdsRef = useRef<Set<string>>(new Set());
  const profilesRetryInFlightRef = useRef(false);
  const profilesRetryPromiseRef =
    useRef<Promise<"landed" | "failed"> | null>(null);
  // Loop31-2 m-d30: a retry that waited out a replace
  // re-invokes the retry through this ref once the mutex
  // releases (the callback is defined further down).
  const retryProfilesReadRef =
    useRef<(() => Promise<"landed" | "failed">) | null>(null);
  // Loop30-2 m-b29: a backup import/Undo/Redo replaced the
  // stored roster but the read-back failed, so the session
  // list may still be the PRE-import roster while storage
  // holds the import. The start-ids snapshot of that reload
  // is kept here: the retry must re-run the reload semantics
  // (stored import + only saves made since, i.e. ids NOT in
  // the snapshot) — a generic retry-merge of the whole
  // session roster would resurrect every profile the
  // permanent import replaced. While this is armed, roster
  // writes stay suppressed (read-failed), damaged-data
  // removal is refused, and the stale pre-import
  // preservation state is not presented as current.
  const pendingReloadStartIdsRef = useRef<Set<string> | null>(null);
  const refreshProfileStorageWarning = useCallback((
    override?: { kind: "other"; text: string },
  ) => {
    const pres = rosterPreservationRef.current;
    const invalid = pres.records.filter(
      (r) => !canonicalPatientProfile(r)).length;
    // Loop30-2 m-b29: while an import reload retry is armed
    // the preservation state is the stale PRE-import one —
    // presenting its damaged/invalid counts would offer a
    // removal that merges the pre-import session roster
    // over the imported stored roster. Suppress it until
    // the retry lands and re-notes preservation from the
    // imported roster itself.
    const pendingReload = pendingReloadStartIdsRef.current !== null &&
      profilesReadFailedRef.current;
    setProfileStorageDamaged(pres.corrupt && !pendingReload);
    setInvalidProfileRecordCount(pendingReload ? 0 : invalid);
    setProfileStorageReadFailed(profilesReadFailedRef.current);
    const show = (
      kind: "damaged" | "read-failed" | "write-failed" |
        "invalid" | "unpersisted" | "other" | null,
      text: string | null,
    ) => {
      setProfileStorageWarningKind(kind);
      setProfileStorageWarning(text);
    };
    if (override) { show(override.kind, override.text); return; }
    if (pendingReload)
      // Loop30-2 m-b29: divergence is named, never silent —
      // storage holds the import, the shown list may not.
      show("read-failed",
        "⚠ Profiles were replaced in storage by a backup import/restore but could not be read back yet, so the list shown may still be the previous profiles — do not rely on it. A profile saved now is NOT stored until the retry below succeeds. Tap Retry reading stored profiles.");
    else if (pres.corrupt)
      show("damaged",
        "⚠ Stored profile data is damaged, so profiles saved now are NOT saved to storage — they exist only for this session and will be gone on relaunch. Remove the damaged data below (session profiles are then stored), or import a backup in Tools → Data Backup (permanent replace, no Undo).");
    else if (profilesReadFailedRef.current)
      show("read-failed",
        "⚠ Stored profiles could not be read yet, so a profile saved now is NOT stored until that read succeeds. Retry below; if it keeps failing, the profile exists only for this session.");
    else if (rosterWriteFailedRef.current)
      // No retry-read button for this kind (m-c28): re-reading
      // cannot land the failed write; a fresh save/delete
      // re-issues the whole-roster write.
      show("write-failed",
        "⚠ Profiles could not be written to device storage, so the latest profile change may exist only for this session and be gone on relaunch. Free up storage, then save or delete a profile again to retry writing.");
    else if (invalid > 0)
      show("invalid",
        `⚠ ${invalid} stored profile record(s) are invalid/malformed, are not shown, and are being kept untouched — shown profiles still save, but backup Export will refuse. Remove the damaged records below (shown valid profiles are kept), or import a backup in Tools → Data Backup.`);
    else if (unpersistedProfileIdsRef.current.size > 0)
      show("unpersisted",
        "⚠ A profile saved this session has not been written to storage yet and will be gone on relaunch unless storage recovers.");
    else show(null, null);
  }, []);
  const noteRosterPreservation = useCallback((pres: RosterPreservation) => {
    rosterPreservationRef.current = pres;
    refreshProfileStorageWarning();
  }, [refreshProfileStorageWarning]);
  // Persist the active-profile label only once that profile
  // is actually in storage and no unread-patient/damaged/
  // unread-roster guard stands (m-a27: never falsely persist).
  const flushActiveProfileId = useCallback(() => {
    const id = activeProfileIdRef.current;
    if (!id || patientReadFailedRef.current ||
        profilesReadFailedRef.current ||
        rosterPreservationRef.current.corrupt ||
        unpersistedProfileIdsRef.current.has(id)) return;
    AsyncStorage.setItem("picu_active_profile", id).catch(() => {});
  }, []);
  // A roster write landed (or was already stored): session
  // profiles in it are persisted now; flush a deferred label.
  const noteRosterWriteFailure = useCallback(() => {
    rosterWriteFailedRef.current = true;
    refreshProfileStorageWarning();
  }, [refreshProfileStorageWarning]);
  const markProfilesPersisted = useCallback((roster: PatientProfile[]) => {
    // A roster write landed (or the roster was already the
    // stored one): any earlier write failure is superseded.
    rosterWriteFailedRef.current = false;
    const ids = new Set(roster.map((x) => x.id));
    unpersistedProfileIdsRef.current.forEach((id) => {
      if (ids.has(id)) unpersistedProfileIdsRef.current.delete(id);
    });
    refreshProfileStorageWarning();
    flushActiveProfileId();
  }, [refreshProfileStorageWarning, flushActiveProfileId]);
  const beginProfileDataReplace = useCallback(() => {
    if (profileDataReplaceInFlightRef.current) return null;
    profileDataReplaceInFlightRef.current = true;
    // Loop31-2 m-c30: tombstones created under this replace
    // carry its epoch (see deletedDuringReloadRef).
    profileReplaceEpochRef.current += 1;
    let released = false;
    return () => {
      if (released) return;
      released = true;
      profileDataReplaceInFlightRef.current = false;
      // Loop31-2 m-d30: retry taps that waited out this
      // replace re-evaluate only after the deferred flush
      // below settles, so their re-read cannot race ahead
      // of the flush write and merge a just-deleted profile
      // back in.
      const drainWaiters = () => {
        const waiters = replaceSettleWaitersRef.current;
        replaceSettleWaitersRef.current = [];
        waiters.forEach((w) => w());
        // Loop32-2 m-a31: a blocked initial load re-runs its
        // retry-merge only now — after the deferred flush
        // above settles, like the retry waiters — so its
        // re-read cannot race ahead of the flush write.
        const loadWaiters = rosterLoadSettleWaitersRef.current;
        rosterLoadSettleWaitersRef.current = [];
        loadWaiters.forEach((w) => w());
      };
      if (!rosterPersistDeferredRef.current) { drainWaiters(); return; }
      rosterPersistDeferredRef.current = false;
      // An armed reload retry / unread roster owns the next
      // write (its retry re-runs reload semantics); flushing
      // the stale session roster here would overwrite the
      // import in storage. Tombstones stay for that retry.
      if (pendingReloadStartIdsRef.current ||
          profilesReadFailedRef.current ||
          !profilesLoadedRef.current) { drainWaiters(); return; }
      const roster = profilesRef.current;
      const text = preservedRosterText(
        rosterPreservationRef.current, roster);
      if (text) {
        // Loop31-2 m-c30: once this flush lands, every delete
        // it reflects is persisted — drop those tombstones
        // so they cannot filter a later import. On flush
        // failure they stay (epoch-scoped, so the next
        // import ignores them; recovery/retry still honour
        // them and cannot resurrect the delete).
        const tombstonesAtRelease =
          [...deletedDuringReloadRef.current.keys()];
        AsyncStorage.setItem("picu_profiles_v1", text)
          .then(() => {
            tombstonesAtRelease.forEach((id) =>
              deletedDuringReloadRef.current.delete(id));
            markProfilesPersisted(roster);
          })
          .catch(noteRosterWriteFailure)
          .then(drainWaiters);
      } else {
        // Corrupt bytes suppress the flush: the delete is
        // session-only until recovery, whose merge must
        // still honour the tombstone (epoch-scoped above).
        refreshProfileStorageWarning();
        drainWaiters();
      }
    };
  }, [markProfilesPersisted, noteRosterWriteFailure,
      refreshProfileStorageWarning]);
  // Loop33-2 M-a32: apply the label disposition a blocked
  // landing skipped, against the roster that just landed.
  // A session-set label wins if it still exists and matches
  // the current patient (its deferred write flushes now);
  // an invalid session label, a clear-unless-session with
  // no session label, and a restore target that is missing
  // or no longer matches all clear session + stored label.
  const applyDeferredActiveLabel = useCallback((
    roster: PatientProfile[],
  ) => {
    const pending = deferredActiveLabelRef.current;
    if (!pending) return;
    deferredActiveLabelRef.current = null;
    const sessionId = activeProfileIdRef.current;
    if (sessionId) {
      const prof = roster.find((x) => x.id === sessionId);
      if (prof && profileMatchesPatient(prof, patientRef.current)) {
        flushActiveProfileId();
        return;
      }
    } else if (pending.kind === "restore-or-clear") {
      const active = roster.find(
        (p) => p.id === canonicalActiveProfileId(pending.storedActiveId),
      ) ?? null;
      if (active && profileMatchesPatient(active, patientRef.current)) {
        activeProfileIdRef.current = active.id;
        setActiveProfileId(active.id);
        flushActiveProfileId(); // canonical heal, guarded
        return;
      }
    }
    activeProfileIdRef.current = null;
    setActiveProfileId(null);
    AsyncStorage.removeItem("picu_active_profile");
  }, [flushActiveProfileId]);
  // Carry a skipped label disposition until the roster
  // lands. `disposalGenAtReadStart` binds it to the label
  // state its read saw (M-a33): if a directed replace
  // disposed of the label after that read started, the
  // disposition is that replace's to discard — registering
  // it could resurrect a label for an imported same-id
  // profile. A read started after the disposal (including
  // while its reload retry stands armed) saw the
  // post-import label, so it carries: the armed landing
  // then applies it (identical) or disposes of it
  // (non-identical / re-armed, which bumps the generation
  // and drops the carried disposition). The clear kind
  // removes the stored id at once (a relaunch before the
  // retry lands must not resurrect the old name over the
  // typed patient; a session label flushes when the
  // disposition applies). If the roster already landed
  // kept (recovery / retry) and no owner is in flight,
  // apply now; while an owner is in flight a settle
  // waiter re-evaluates after it — but only for THIS
  // disposition (a newer one supersedes it): read-failed
  // re-runs the retry (generic merge or armed reload
  // semantics; either landing applies/disposes),
  // landed-kept applies against the session roster.
  // Owner already gone with the roster unread (or an
  // armed retry awaiting its tap) leaves the warning +
  // button; that retry landing applies it.
  const deferActiveLabelDisposition = useCallback((
    kind: "clear-unless-session" | "restore-or-clear",
    storedActiveId: string | null,
    disposalGenAtReadStart: number,
  ) => {
    if (disposalGenAtReadStart !== labelDisposalGenRef.current)
      return;
    const pending = { kind, storedActiveId,
      disposalGen: disposalGenAtReadStart };
    deferredActiveLabelRef.current = pending;
    if (kind === "clear-unless-session" && storedActiveId)
      AsyncStorage.removeItem("picu_active_profile");
    if (profilesLoadedRef.current &&
        !profilesReadFailedRef.current &&
        !profileDataReplaceInFlightRef.current &&
        reloadInFlightRef.current === 0) {
      applyDeferredActiveLabel(profilesRef.current);
      return;
    }
    if (profileDataReplaceInFlightRef.current ||
        reloadInFlightRef.current > 0)
      rosterLoadSettleWaitersRef.current.push(() => {
        if (deferredActiveLabelRef.current !== pending) return;
        if (pending.disposalGen !== labelDisposalGenRef.current) {
          deferredActiveLabelRef.current = null;
          return;
        }
        if (profilesReadFailedRef.current) {
          void retryProfilesReadRef.current?.();
          return;
        }
        applyDeferredActiveLabel(profilesRef.current);
      });
  }, [applyDeferredActiveLabel]);
  // Local unit preference (loop14-2 m6): a unit the user toggled
  // on this device (pre-load dirty unit included) wins over the
  // cloud backup's unit on sync restore.
  const unitPreferenceRef = useRef<{ weight?: WeightUnit; age?: AgeUnit }>({});
  // Unit toggles before initial load (loop13-2 M3): a launch-window
  // kg/lbs or years/months tap is a display preference, NOT a
  // patient mutation — it must not bump mutationVersion (which
  // made the load discard the stored patient) nor persist the
  // blank pre-load state (which removed picu_weight/picu_age).
  // Dirty units merge over the stored patient at load, like
  // theme/preferences dirty fields.
  const preLoadWeightUnitRef = useRef<WeightUnit | null>(null);
  const preLoadAgeUnitRef = useRef<AgeUnit | null>(null);
  // reloadInFlightRef / deletedDuringReloadRef are declared
  // with the replace mutex above (loop31-2 m-c30/m-d30).
  const correctionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const correctionArmedUntil = useRef(0);
  // Arm binding (loop10-2 W1): the exemption belongs to ONE identity
  // epoch / patient. Any identity change or explicit boundary
  // disarms it; the first confirmed-value change it exempts
  // consumes it. It can never carry across reset/switch/sync/import
  // to exempt a different child's edit.
  const identityEpochRef = useRef(0);
  const correctionBoundEpoch = useRef<number | null>(null);
  const disarmCorrection = useCallback((force = false) => {
    // A live correction typing session (loop12-2 M1) outlives the
    // 60 s arm timer: settling is owned by the session debounce /
    // manual finish, never by arm expiry mid-typing ("1" at 59 s,
    // second digit at 61 s must not wipe the code log).
    const session = identityTracker.current.typingSession;
    if (!force && session?.kind === "correction" && session.untilMs > Date.now()) return;
    if (correctionTimerRef.current) clearTimeout(correctionTimerRef.current);
    correctionTimerRef.current = null;
    correctionArmedUntil.current = 0;
    correctionBoundEpoch.current = null;
    setCorrectionArmedState(false);
  }, []);
  // Settle = consume the exemption (M1): boundaryPending clears
  // only here (both fields confirmed), after TYPING_SESSION_MS of
  // no edits or on manual finish — not on the first keystroke.
  const settleSession = useCallback(() => {
    if (sessionTimerRef.current) clearTimeout(sessionTimerRef.current);
    sessionTimerRef.current = null;
    const wasCorrection = identityTracker.current.typingSession?.kind === "correction";
    identityTracker.current = settleTypingSession(identityTracker.current, patientRef.current);
    if (wasCorrection) disarmCorrection(true);
  }, [disarmCorrection]);
  const scheduleSessionSettle = useCallback(() => {
    if (sessionTimerRef.current) clearTimeout(sessionTimerRef.current);
    sessionTimerRef.current = setTimeout(settleSession, TYPING_SESSION_MS);
  }, [settleSession]);
  const setSamePatientCorrectionArmed = useCallback((armed: boolean) => {
    if (!armed) { settleSession(); disarmCorrection(true); return; }
    // No confirmed patient = nothing to correct; never arm blank.
    if (!patientRef.current.weightConfirmed && !patientRef.current.ageConfirmed) {
      disarmCorrection(); return;
    }
    correctionArmedUntil.current = Date.now() + 60000;
    correctionBoundEpoch.current = identityEpochRef.current;
    setCorrectionArmedState(true);
    // Visual expiry (loop11-2 m1): the armed banner must actually
    // expire at 60 s, not stay lit until the next edit attempt.
    if (correctionTimerRef.current) clearTimeout(correctionTimerRef.current);
    correctionTimerRef.current = setTimeout(() => disarmCorrection(), 60000);
  }, [disarmCorrection, settleSession]);
  const correctionActive = useCallback(() => {
    if (correctionArmedUntil.current > Date.now() &&
        correctionBoundEpoch.current === identityEpochRef.current) return true;
    const session = identityTracker.current.typingSession;
    if (session?.kind === "correction" && session.untilMs > Date.now() &&
        correctionBoundEpoch.current === identityEpochRef.current) return true;
    if (correctionArmedUntil.current !== 0) disarmCorrection();
    return false;
  }, [disarmCorrection]);

  // Retry the failed patient read (m6): restore the stored
  // patient if the screen is still blank (identity bump like the
  // initial load); if the user has typed a partial patient, keep
  // suppressing — merging would composite two children, and
  // persisting would erase the unread field. A stored-blank
  // result clears the guard and persists the current patient.
  // Loop16-2 m-c: the retry also re-reads picu_active_profile
  // (and the roster it names) — restoring the patient without
  // its matching label lost the name until relaunch, and a
  // stored-blank result left a dangling stored active id.
  const retryPatientRead = useCallback(() => {
    if (!patientReadFailedRef.current || patientRetryInFlightRef.current) return;
    patientRetryInFlightRef.current = true;
    // Loop30-2 m-b29 (same class): if a backup import/recovery
    // reload starts or lands while this read is in flight, its
    // roster/active-id reads may predate the replace — landing
    // them would resurrect the replaced roster/label. The
    // patient values still restore; roster + label are owned
    // by the reload (or its armed start-ids retry) then.
    // Loop31-2 m-a30: the same ownership applies when the
    // reload/replace is ALREADY in flight as this retry
    // starts — the generation was bumped before the capture
    // below and no retry is armed yet, so the generation
    // check alone let the retry merge the whole pre-import
    // session roster over the imported stored roster and
    // write that union back (the reload then saw canonical
    // text and never rewrote storage, so relaunch/Export
    // resurrected the replaced profiles).
    const reloadGenAtStart = reloadGenRef.current;
    // M-a33: bind this read's label disposition to the
    // disposal generation at read start (see
    // labelDisposalGenRef).
    const disposalGenAtReadStart = labelDisposalGenRef.current;
    const rosterOwnedAtStart = reloadInFlightRef.current > 0 ||
      profileDataReplaceInFlightRef.current ||
      pendingReloadStartIdsRef.current !== null;
    Promise.all([
      AsyncStorage.getItem("picu_weight"), AsyncStorage.getItem("picu_weight_unit"),
      AsyncStorage.getItem("picu_age"), AsyncStorage.getItem("picu_age_unit"),
      AsyncStorage.getItem("picu_active_profile"),
      AsyncStorage.getItem("picu_profiles_v1"),
    ]).then(([wVal, wUnit, aVal, aUnit, activeVal, profVal]) => {
      if (!patientReadFailedRef.current) return; // explicit boundary won meanwhile
      const cur = patientRef.current;
      const curBlank = !cur.weightConfirmed && !cur.ageConfirmed &&
        cur.weightInput.trim() === "" && cur.ageInput.trim() === "";
      if (!wVal && !aVal) {
        patientReadFailedRef.current = false; // nothing stored to clobber
        // Loop26-2 m-a25 (same class): a stored-blank retry must
        // still land the unread roster — merged, deduped and
        // persisted like the restore branch below — or pre-fix
        // twins stay raw in storage (export blocked) and the
        // roster stays unread until a save/delete retries it.
        // Loop30-2 m-b29: never land the roster here while an
        // import reload retry is armed (or a reload superseded
        // this read) — merging the whole pre-import session
        // roster over the imported stored roster would
        // resurrect replaced profiles.
        if (profilesReadFailedRef.current &&
            !rosterOwnedAtStart &&
            !pendingReloadStartIdsRef.current &&
            reloadInFlightRef.current === 0 &&
            !profileDataReplaceInFlightRef.current &&
            reloadGenRef.current === reloadGenAtStart) {
          let storedProfs: PatientProfile[] = [];
          let rawArr: unknown[] | null = null;
          if (profVal) {
            try {
              const arr = JSON.parse(profVal);
              if (Array.isArray(arr)) { rawArr = arr; storedProfs = storedProfiles(arr); }
            } catch {}
          }
          // Loop31-2 m-c30 (same ring): a directed delete
          // tombstoned while unread must not resurrect via
          // this merge or its preservation re-attach.
          const tombstoned =
            new Set(deletedDuringReloadRef.current.keys());
          const roster = mergeProfileRoster(
            storedProfs.filter((x) => !tombstoned.has(x.id)),
            profilesRef.current, MAX_PROFILES);
          // Loop27-2 m-b26: land the roster losslessly —
          // unrepresented records re-attached, corrupt bytes
          // preserved (write suppressed), never filtered away.
          const pres = rosterPreservation(
            rawArr, !!profVal && !rawArr, roster, tombstoned);
          profilesRef.current = roster;
          profilesLoadedRef.current = true;
          // Loop30-2 m-c29: clear read-failed BEFORE noting
          // preservation (as every other landing site does) —
          // noting first mirrored the stale true flag into
          // state, reviving the dead retry button for the
          // whole write window although the read succeeded.
          profilesReadFailedRef.current = false;
          noteRosterPreservation(pres);
          setProfiles(roster);
          const rosterText = preservedRosterText(pres, roster);
          if (rosterText && rosterText !== profVal)
            AsyncStorage.setItem("picu_profiles_v1", rosterText)
              .then(() => markProfilesPersisted(roster))
              .catch(noteRosterWriteFailure);
          else if (rosterText) markProfilesPersisted(roster);
        }
        if (!curBlank) {
          if (cur.weightConfirmed) AsyncStorage.setItem("picu_weight", cur.weightKg.toString());
          else AsyncStorage.removeItem("picu_weight");
          AsyncStorage.setItem("picu_weight_unit", cur.weightUnit);
          if (cur.ageConfirmed) AsyncStorage.setItem("picu_age", cur.ageYears.toString());
          else AsyncStorage.removeItem("picu_age");
          AsyncStorage.setItem("picu_age_unit", cur.ageUnit);
        }
        // m-c: no stored patient — a stored active id dangles
        // unless it was set this session (deferred write, below);
        // flush that one, remove any other. Loop30-2 m-b29:
        // a superseding reload / armed reload retry owns the
        // label then — this read's activeVal may predate it.
        if (!rosterOwnedAtStart &&
            reloadInFlightRef.current === 0 &&
            !profileDataReplaceInFlightRef.current &&
            reloadGenRef.current === reloadGenAtStart &&
            !pendingReloadStartIdsRef.current) {
          deferredActiveLabelRef.current = null; // disposed here
          if (activeProfileIdRef.current) flushActiveProfileId();
          else if (activeVal) AsyncStorage.removeItem("picu_active_profile");
        } else {
          // Loop33-2 M-a32 (same ring): the dangling stored
          // id must not survive the typed patient just
          // because a replace blocked this disposition —
          // carry the clear to the roster landing.
          deferActiveLabelDisposition(
            "clear-unless-session", activeVal,
            disposalGenAtReadStart);
        }
        return;
      }
      if (!curBlank) return; // partial typed patient: keep suppressing
      let s: PatientState = {
        ...blankPatient,
        weightUnit: unitPreferenceRef.current.weight ?? (wUnit === "lbs" ? "lbs" : "kg"),
        ageUnit: unitPreferenceRef.current.age ?? (aUnit === "months" ? "months" : "years"),
      };
      const w = wVal ? strictNumber(wVal) : NaN;
      if (isPlausibleWeightKg(w)) s = applyWeightKg(s, w);
      const a = aVal ? strictNumber(aVal) : NaN;
      if (aVal && isPlausibleAgeYears(a)) s = applyAgeYears(s, a);
      patientReadFailedRef.current = false;
      patientRef.current = s;
      setPatient(s);
      // m-c: restore the matching active-profile label with the
      // patient (roster merged in if its read failed too); a
      // stored id that does not match the restored patient is
      // cleared, never left to label a later same-numbers child.
      let roster = profilesRef.current;
      // Loop30-2 m-b29: same armed-retry/superseded guard as
      // the stored-blank branch — no whole-session merge over
      // an imported stored roster from here.
      const rosterOwnedByReload = rosterOwnedAtStart ||
        reloadInFlightRef.current > 0 ||
        profileDataReplaceInFlightRef.current ||
        pendingReloadStartIdsRef.current !== null ||
        reloadGenRef.current !== reloadGenAtStart;
      if (profilesReadFailedRef.current && !rosterOwnedByReload) {
        let storedProfs: PatientProfile[] = [];
        let rawArr: unknown[] | null = null;
        if (profVal) {
          try {
            const arr = JSON.parse(profVal);
            if (Array.isArray(arr)) { rawArr = arr; storedProfs = storedProfiles(arr); }
          } catch {}
        }
        // Loop31-2 m-c30 (same ring): tombstoned directed
        // deletes stay deleted through this merge too.
        const tombstoned =
          new Set(deletedDuringReloadRef.current.keys());
        roster = mergeProfileRoster(
          storedProfs.filter((x) => !tombstoned.has(x.id)),
          profilesRef.current, MAX_PROFILES);
        // Loop27-2 m-b26: same lossless landing as the
        // stored-blank branch above.
        const pres = rosterPreservation(
          rawArr, !!profVal && !rawArr, roster, tombstoned);
        profilesRef.current = roster;
        profilesLoadedRef.current = true;
        profilesReadFailedRef.current = false;
        noteRosterPreservation(pres);
        setProfiles(roster);
        const rosterText = preservedRosterText(pres, roster);
        if (rosterText && rosterText !== profVal)
          AsyncStorage.setItem("picu_profiles_v1", rosterText)
            .then(() => markProfilesPersisted(roster))
            .catch(noteRosterWriteFailure);
        else if (rosterText) markProfilesPersisted(roster);
      }
      const active = roster.find((p) => p.id === canonicalActiveProfileId(activeVal)) ?? null; // loop25-2 m-e24: fold pre-canonical active id
      // Loop30-2 m-b29: while a reload owns the roster, this
      // read's activeVal/roster may be pre-import — never
      // restore a label from them (the reload cleared it;
      // a same-id imported profile is a different child).
      if (!rosterOwnedByReload && active && profileMatchesPatient(active, s)) {
        activeProfileIdRef.current = active.id;
        setActiveProfileId(active.id);
        // Loop26-2 m-a25: persist the folded id canonical, so
        // storage heals with the roster instead of re-folding
        // a pre-canonical active id on every launch. Loop28-2
        // m-a27: never over damaged bytes / for a session-only
        // profile — that label would dangle on relaunch.
        if (activeVal !== active.id &&
            !rosterPreservationRef.current.corrupt &&
            !unpersistedProfileIdsRef.current.has(active.id))
          AsyncStorage.setItem("picu_active_profile", active.id).catch(() => {});
      } else if (activeVal && !rosterOwnedByReload) {
        activeProfileIdRef.current = null;
        setActiveProfileId(null);
        AsyncStorage.removeItem("picu_active_profile");
      }
      // Loop33-2 M-a32 (same ring): a blocked restore must
      // not lose the session marker until relaunch (the
      // duplicate-save shape) — carry the disposition to
      // the roster landing, re-validated then. An unblocked
      // disposition above supersedes any carried one.
      if (rosterOwnedByReload)
        deferActiveLabelDisposition("restore-or-clear", activeVal,
          disposalGenAtReadStart);
      else deferredActiveLabelRef.current = null;
      if (s.weightConfirmed || s.ageConfirmed) {
        mutationVersion.current += 1;
        identityEpochRef.current += 1;
        setIdentityEpoch(identityEpochRef.current);
        setPatientEpoch((e) => e + 1);
        disarmCorrection();
      }
      identityTracker.current = {
        established: s.weightConfirmed || s.ageConfirmed, boundaryPending: false,
        establishedAtMs: undefined,
      };
      if (unitPreferenceRef.current.weight)
        AsyncStorage.setItem("picu_weight_unit", s.weightUnit).catch(() => {});
      if (unitPreferenceRef.current.age)
        AsyncStorage.setItem("picu_age_unit", s.ageUnit).catch(() => {});
    }).catch(() => { /* still unread: keep suppressing */ })
      .finally(() => { patientRetryInFlightRef.current = false; });
  }, [disarmCorrection, deferActiveLabelDisposition]);

  const persist = useCallback((s: PatientState, explicitBoundary = false) => {
    if (patientReadFailedRef.current) {
      // m6: only a complete new patient or an explicit boundary
      // may overwrite the unread stored patient.
      if (explicitBoundary || (s.weightConfirmed && s.ageConfirmed)) {
        patientReadFailedRef.current = false;
        // m-c: the stored patient is being replaced whole, so
        // its unread active id must not survive it either —
        // flush a label set this session (deferred by
        // setIdentity while unread), else remove the stored id
        // (a same-numbers coincidence must not resurrect the
        // old child's name on relaunch). An explicit boundary's
        // setIdentity call right after this overwrites either.
        // Loop33-2 M-a32: replacing the patient whole also
        // supersedes a carried restore disposition.
        if (deferredActiveLabelRef.current?.kind === "restore-or-clear")
          deferredActiveLabelRef.current = null;
        if (activeProfileIdRef.current) flushActiveProfileId();
        else AsyncStorage.removeItem("picu_active_profile");
      } else {
        retryPatientRead();
        return;
      }
    }
    if (s.weightConfirmed) AsyncStorage.setItem("picu_weight", s.weightKg.toString());
    else AsyncStorage.removeItem("picu_weight");
    AsyncStorage.setItem("picu_weight_unit", s.weightUnit);
    if (s.ageConfirmed) AsyncStorage.setItem("picu_age", s.ageYears.toString());
    else AsyncStorage.removeItem("picu_age");
    AsyncStorage.setItem("picu_age_unit", s.ageUnit);
  }, [retryPatientRead]);

  const setIdentity = useCallback((id: string | null) => {
    // Loop33-2 M-a32: any session label choice/clear
    // supersedes a carried restore — applying it later
    // could resurrect the old name over a same-numbers
    // patient typed after the blocked landing. A carried
    // clear stands: the session label still needs landing
    // validation and its deferred write flushed.
    if (deferredActiveLabelRef.current?.kind === "restore-or-clear")
      deferredActiveLabelRef.current = null;
    activeProfileIdRef.current = id;
    setActiveProfileId(id);
    // Loop16-2 m-c: writing a NEW active id while the stored
    // patient is still unread (e.g. saving a profile from a
    // partial typed patient) overwrote the unread stored id
    // while the stored patient still stood — relaunch then
    // paired them, mismatched, and cleared the label. Defer
    // the write: persist()/retry flush it when the guard
    // clears and the current patient actually persists.
    // Loop28-2 m-a27: same deferral while the roster is
    // damaged/unread or this profile is session-only — its
    // label must not be persisted for a profile storage does
    // not hold. flushActiveProfileId lands it after recovery.
    if (id && !patientReadFailedRef.current &&
        !profilesReadFailedRef.current &&
        !rosterPreservationRef.current.corrupt &&
        !unpersistedProfileIdsRef.current.has(id))
      AsyncStorage.setItem("picu_active_profile", id);
    // m6: clearing the label after a failed patient read must not
    // erase the unread stored active-profile id either.
    else if (!patientReadFailedRef.current) AsyncStorage.removeItem("picu_active_profile");
  }, []);

  /**
   * One mutation path (fix10-B epoch rule). Identity transition is
   * decided by lib/patientContext.identityTransition: any identity
   * change bumps BOTH epochs (code log + census-wide local state
   * reset); a confirmed-patient change without identity change
   * (armed correction / completing entry) bumps patientEpoch only
   * for the fields that follow the patient. Manual edits clear the
   * named-profile label unless correction is armed and the profile
   * still matches after the edit.
   */
  const update = useCallback((
    fn: (s: PatientState) => PatientState,
    opts: { manual?: boolean; identityChange?: boolean; identicalReapply?: boolean;
      unitToggle?: "weight" | "age"; clearUnitPreference?: boolean } = {},
  ) => {
    const prev = patientRef.current;
    const next = fn(prev);
    // No-op transition (tapping the already-selected unit returns
    // the same state): never a mutation, never a persist — before
    // load it used to discard the stored patient (loop13-2 M3).
    if (next === prev) return false;
    if (opts.clearUnitPreference) unitPreferenceRef.current = {};
    if (opts.unitToggle === "weight") unitPreferenceRef.current.weight = next.weightUnit;
    if (opts.unitToggle === "age") unitPreferenceRef.current.age = next.ageUnit;
    // Unit toggle before load with no patient typed yet (M3):
    // record the dirty unit and show it, but do not count as a
    // patient mutation and do not persist the blank state over
    // the stored patient. The load merges the unit over the
    // restored patient. (Typed-before-load already bumped the
    // mutation version; the toggle then rides the normal path.)
    if (opts.unitToggle && !patientLoadedRef.current && mutationVersion.current === 0) {
      if (opts.unitToggle === "weight") preLoadWeightUnitRef.current = next.weightUnit;
      else preLoadAgeUnitRef.current = next.ageUnit;
      patientRef.current = next;
      setPatient(next);
      identityTracker.current = identityTransition(
        prev, next, identityTracker.current, { nowMs: Date.now() }).tracker;
      return false;
    }
    const prevSession = identityTracker.current.typingSession;
    const prevSessionUntil = prevSession?.untilMs;
    // Unit toggle (loop14-2 m6): same confirmed patient, display
    // preference only — bumping mutationVersion aborted a
    // SyncBridge pull in flight and blocked push for the session
    // though the patient never changed.
    if (!(opts.unitToggle && sameConfirmedPatient(prev, next)))
      mutationVersion.current += 1;
    patientRef.current = next;
    setPatient(next);
    persist(next, !!opts.identityChange);
    const correction = !!opts.manual && !opts.identityChange && correctionActive();
    const t = identityTransition(prev, next, identityTracker.current, {
      explicit: !!opts.identityChange,
      samePatientCorrection: correction,
      identicalReapply: !!opts.identicalReapply,
      nowMs: Date.now(),
    });
    identityTracker.current = t.tracker;
    // W1/M1: identity change / explicit boundary kills the arm.
    // A consuming keystroke no longer disarms: it opens/extends a
    // typing session and consumption happens on settle (debounce
    // after the last edit, or manual finish) so multi-digit
    // corrections/completions ("11", "12") stay exempt throughout.
    if (t.identityChange && !t.tracker.typingSession) {
      if (sessionTimerRef.current) clearTimeout(sessionTimerRef.current);
      sessionTimerRef.current = null;
    }
    if (t.identityChange || opts.identityChange) disarmCorrection(true);
    // Expired-session settle inside a transition (loop14-2 m8):
    // toggle/identical-reapply after expiry settles via
    // preserveSession — that consumption must also disarm, or a
    // throttled debounce timer leaves the 60 s arm live to exempt
    // a second drastic edit after the correction settled.
    if (prevSession?.kind === "correction" && !t.tracker.typingSession &&
        !t.identityChange) disarmCorrection(true);
    if (t.tracker.typingSession) {
      // Only a session that opened/extended reschedules the settle
      // debounce. A unit toggle / same-value retype preserves the
      // session exactly (loop13-2 W1/M1) — rescheduling here would
      // extend consumption past the session's own expiry.
      if (t.tracker.typingSession.untilMs !== prevSessionUntil) scheduleSessionSettle();
      if (t.tracker.typingSession.kind === "correction" && !t.identityChange)
        correctionArmedUntil.current = Math.max(
          correctionArmedUntil.current, t.tracker.typingSession.untilMs);
    }
    if (t.identityChange) {
      identityEpochRef.current += 1;
      setIdentityEpoch(identityEpochRef.current);
      setPatientEpoch((e) => e + 1); // W4: identity always resets local state too
      if (opts.manual || opts.identityChange) setIdentity(null);
    } else if (!sameConfirmedPatient(prev, next)) {
      // Armed correction: same child — local assessment survives.
      // Completing entry: local fields re-seed for the full patient.
      if (!correction) setPatientEpoch((e) => e + 1);
      if (opts.manual && activeProfileIdRef.current !== null) {
        const prof = profilesRef.current.find((x) => x.id === activeProfileIdRef.current);
        if (!prof || !profileMatchesPatient(prof, next)) setIdentity(null);
      }
    }
    return t.identityChange;
  }, [persist, setIdentity, correctionActive, disarmCorrection, scheduleSessionSettle]);

  // Retry-merge calc favorites after a failed read (loop15-2
  // M-B): delta since the failure replays over the stored list;
  // failure keeps suppression for the next ordinary toggle.
  const retryCalcFavoritesRead = useCallback(() => {
    if (!favoritesPersistSuppressRef.current || favoritesRetryInFlightRef.current) return;
    const gen = favoritesReplaceGenRef.current;
    favoritesRetryInFlightRef.current = true;
    AsyncStorage.getItem("picu_favorites").then((val) => {
      if (!favoritesPersistSuppressRef.current ||
          gen !== favoritesReplaceGenRef.current) return; // explicit replace won
      let stored: string[] = [];
      if (val) {
        try {
          const arr = JSON.parse(val);
          if (Array.isArray(arr)) stored = canonicalCalcFavoriteIds(arr);
        } catch { /* malformed stored: no valid list to preserve */ }
      }
      const cur = favoritesRef.current;
      const curSet = new Set(cur);
      const removed = new Set(
        favoritesReadFailedBaseRef.current.filter((x) => !curSet.has(x)));
      const merged = [...stored.filter((x) => !removed.has(x)),
        ...cur.filter((x) => !stored.includes(x))];
      favoritesPersistSuppressRef.current = false;
      favoritesRef.current = merged;
      setFavorites(merged);
      AsyncStorage.setItem("picu_favorites", JSON.stringify(merged)).catch(() => {});
    }).catch(() => { /* still unread: keep suppressing */ })
      .finally(() => { favoritesRetryInFlightRef.current = false; });
  }, []);

  // Backup import/Undo/Redo reload (loop30-2 m-b29): the
  // stored roster was replaced whole, so the session list
  // must be re-read from storage — imported roster plus only
  // saves made since the snapshot (ids NOT in startIds).
  // Resolves true when the read landed (or a newer replace
  // superseded this one and owns the roster), false when it
  // failed after one automatic re-read: then the start-ids
  // snapshot stays armed in pendingReloadStartIdsRef, the
  // roster is marked read-failed with a divergence warning,
  // and identity + stored label are cleared at once (the
  // roster they named is already gone from storage) — never
  // the old silent catch that left session/storage diverged
  // for the next save/delete to overwrite the import.
  // Callers from BackupTool hold the replace mutex until
  // this settles, so recovery cannot start in the window
  // where the warning state is still pre-import.
  const performProfileReload = useCallback(async (
    startIds: Set<string>, gen: number, alreadyPending: boolean,
  ): Promise<ProfileReloadOutcome> => {
    reloadInFlightRef.current += 1;
    try {
      let val: string | null = null;
      let readLanded = false;
      // One automatic re-read: a transient storage failure
      // self-heals under the mutex instead of arming the
      // divergence state for a user tap.
      for (let attempt = 0; attempt < 2 && !readLanded; attempt++) {
        try {
          val = await AsyncStorage.getItem("picu_profiles_v1");
          readLanded = true;
        } catch { /* re-read once, then arm the retry below */ }
      }
      if (gen !== reloadGenRef.current)
        // Superseded: the newer replace owns the roster and
        // its count — this caller must not state one.
        return { landed: true, profileCount: null,
          racingSaved: 0, racingDeleted: 0 };
      if (!readLanded) {
        pendingReloadStartIdsRef.current = startIds;
        profilesLoadedRef.current = true;
        profilesReadFailedRef.current = true;
        // The replaced roster is already in storage: the
        // pre-import identity/label must not survive it
        // (loop29-2 m-d28), even though the list shown is
        // still stale until the armed retry lands.
        // Loop33-2 M-a32: this directed removal also
        // discards any carried label disposition.
        labelDisposalGenRef.current += 1; // M-a33 disposal
        deferredActiveLabelRef.current = null;
        AsyncStorage.removeItem("picu_active_profile");
        setIdentity(null);
        if (!alreadyPending) {
          disarmCorrection();
          identityEpochRef.current += 1;
          setIdentityEpoch(identityEpochRef.current);
          setPatientEpoch((e) => e + 1);
          identityTracker.current = {
            established: patientRef.current.weightConfirmed || patientRef.current.ageConfirmed,
            boundaryPending: false,
            establishedAtMs: undefined,
          };
        }
        refreshProfileStorageWarning();
        // Loop31-2 m-b30: name a save/delete that raced the
        // confirm even though the landed count is unknown —
        // it is kept in session and applied by the armed
        // retry, so the caller must not imply the staged
        // count is the whole story.
        const racingSaved = profilesRef.current.filter(
          (x) => !startIds.has(x.id) &&
            !deletedDuringReloadRef.current.has(x.id)).length;
        const racingDeleted = [...deletedDuringReloadRef.current]
          .filter(([, epoch]) => epoch === null ||
            epoch === profileReplaceEpochRef.current).length;
        return { landed: false, profileCount: null,
          racingSaved, racingDeleted };
      }
      let stored: PatientProfile[] = [];
      let rawArr: unknown[] | null = null;
      if (val) {
        try {
          const arr = JSON.parse(val);
          if (Array.isArray(arr)) { rawArr = arr; stored = storedProfiles(arr); }
        } catch {}
      }
      // m5: profiles deleted during this read stay deleted even
      // when the stored read predates the delete.
      // Loop31-2 m-c30: only tombstones directed under THIS
      // replace (or unscoped, while unread/armed) filter the
      // imported roster — a tombstone scoped to an earlier,
      // aborted/failed replace was already accounted for by
      // its deferred flush/session roster and must not
      // delete a same-id profile this import restores. The
      // landed reload then drops every tombstone: stale
      // epoch ones are superseded by this directed replace
      // and must not ride into a later recovery merge.
      const tombstoned = new Set(
        [...deletedDuringReloadRef.current]
          .filter(([, epoch]) => epoch === null ||
            epoch === profileReplaceEpochRef.current)
          .map(([id]) => id));
      const hadTombstones = tombstoned.size > 0;
      const racingDeleted =
        stored.filter((x) => tombstoned.has(x.id)).length;
      if (hadTombstones)
        stored = stored.filter((x) => !tombstoned.has(x.id));
      deletedDuringReloadRef.current.clear();
      const racing = profilesRef.current.filter(
        (x) => !startIds.has(x.id) && !tombstoned.has(x.id));
      const next = mergeProfileRoster(stored, racing, MAX_PROFILES);
      // Loop27-2 m-b26: note preservation from this read
      // (tombstoned ids count as represented — a directed
      // delete is never preserved back), and make the
      // racing/tombstone write lossless like every other
      // whole-roster write; corrupt bytes suppress it.
      const pres = rosterPreservation(
        rawArr, !!val && !rawArr, next, tombstoned);
      profilesLoadedRef.current = true;
      profilesReadFailedRef.current = false; // reload read landed (M2c)
      pendingReloadStartIdsRef.current = null;
      noteRosterPreservation(pres);
      if (racing.length > 0 || hadTombstones) {
        const nextText = preservedRosterText(pres, next);
        if (nextText && nextText !== val)
          AsyncStorage.setItem("picu_profiles_v1", nextText)
            .then(() => markProfilesPersisted(next))
            .catch(noteRosterWriteFailure);
        else if (nextText) markProfilesPersisted(next);
      } else {
        // Loop26-2 m-a25: heal-persist the deduped roster even
        // when nothing raced — e.g. Undo restoring a verbatim
        // pre-fix twin snapshot left twins raw in storage and
        // Export refusing. Same lossless guard as initial load.
        const healReload = rosterHealWrite(rawArr, next);
        if (healReload)
          AsyncStorage.setItem("picu_profiles_v1", healReload)
            .then(() => markProfilesPersisted(next))
            .catch(noteRosterWriteFailure);
        else if (!pres.corrupt) markProfilesPersisted(next);
      }
      const identical = JSON.stringify(next) === JSON.stringify(profilesRef.current);
      // Session-only ids the imported roster replaced are
      // gone by that directed replace, not still pending.
      unpersistedProfileIdsRef.current = new Set(
        [...unpersistedProfileIdsRef.current]
          .filter((id) => next.some((x) => x.id === id)));
      profilesRef.current = next;
      setProfiles(next);
      // Racing/tombstone write above accounts for any
      // save/delete deferred during the replace.
      rosterPersistDeferredRef.current = false;
      refreshProfileStorageWarning();
      // Loop31-2 m-b30: the landed count is next.length —
      // imported ± racing save/delete — not the staged
      // backup count the caller confirmed under.
      const storedIds = new Set(stored.map((x) => x.id));
      const outcome: ProfileReloadOutcome = {
        landed: true, profileCount: next.length,
        racingSaved: racing.filter((x) => !storedIds.has(x.id) &&
          next.some((y) => y.id === x.id)).length,
        racingDeleted,
      };
      if (identical) {
        // Loop33-2 M-a32: roster and patient are unchanged
        // by this reload, so a carried label disposition
        // still applies against it (the directed removal
        // below would lose a marker nothing replaced).
        applyDeferredActiveLabel(next);
        return outcome;
      }
      // Loop29-2 m-d28: this reload is an explicit whole-
      // roster replace (backup import/Undo/Redo), so the
      // stored active id must go even while the stored
      // patient is unread — setIdentity(null) suppresses
      // the removal in that state (correct when the roster
      // is untouched), but here the roster it named is
      // gone; relaunch would otherwise pair the unread
      // stored patient + retained label with an imported
      // same-id profile. Loop33-2 M-a32: discard any
      // carried disposition with it — restoring could
      // resurrect the label for that imported profile.
      labelDisposalGenRef.current += 1; // M-a33 disposal
      deferredActiveLabelRef.current = null;
      AsyncStorage.removeItem("picu_active_profile");
      setIdentity(null);
      disarmCorrection(); // import boundary kills the arm (W1)
      identityEpochRef.current += 1;
      setIdentityEpoch(identityEpochRef.current);
      setPatientEpoch((e) => e + 1);
      identityTracker.current = {
        established: patientRef.current.weightConfirmed || patientRef.current.ageConfirmed,
        boundaryPending: false,
        establishedAtMs: undefined, // imported: no completing exemption (M6)
      };
      return outcome;
    } finally {
      reloadInFlightRef.current -= 1;
      // Loop32-2 m-a31: a blocked initial load waiting on a
      // reload that holds no replace mutex (the BackupTool
      // reloads release the mutex only after this settles,
      // and that release drains after its deferred flush)
      // re-runs its retry-merge once the last reload settles.
      if (reloadInFlightRef.current === 0 &&
          !profileDataReplaceInFlightRef.current) {
        const loadWaiters = rosterLoadSettleWaitersRef.current;
        rosterLoadSettleWaitersRef.current = [];
        loadWaiters.forEach((w) => w());
      }
    }
  }, [setIdentity, disarmCorrection, noteRosterPreservation,
      markProfilesPersisted, noteRosterWriteFailure,
      refreshProfileStorageWarning, applyDeferredActiveLabel]);

  // Retry the failed roster read (loop14-2 M2c + loop28-2
  // m-a27): merge the stored roster with session saves and
  // persist losslessly, so a racing save before a failed
  // initial read lands without waiting for a later
  // save/delete to happen to retry. Corrupt bytes suppress
  // the write and surface the damaged warning (recovery is
  // removeDamagedProfileRecords / backup import); a failed
  // re-read keeps the unread warning. Deletes made while
  // unread are tombstoned and never resurrected by the merge.
  const retryProfilesRead = useCallback(
  (): Promise<"landed" | "failed"> => {
    // Loop30-2 m-c29: a second tap while a retry is in
    // flight joins that retry instead of no-oping, so every
    // caller's settle handler sees the real outcome.
    if (profilesRetryPromiseRef.current)
      return profilesRetryPromiseRef.current;
    if (!profilesReadFailedRef.current)
      return Promise.resolve("landed" as const);
    // Loop30-2 m-b29 + loop31-2 m-d30: never retry-merge
    // while a whole-roster replace (import/Undo/Redo/
    // recovery) is in flight — its reload/recovery owns the
    // roster and clears read-failed when it lands; a merge
    // write here could land over it. But do not settle
    // instantly to "failed" either: the drawer turned that
    // into a stale "still could not be read" message that
    // stood beside the successfully imported list (the
    // warning-kind effect only clears "retry" messages).
    // Wait for the replace to settle (after its deferred
    // flush), then re-evaluate from the post-replace state:
    // landed if the reload cleared read-failed, otherwise a
    // fresh retry (armed reload or generic merge).
    if (profileDataReplaceInFlightRef.current) {
      let waitPromise!: Promise<"landed" | "failed">;
      waitPromise = new Promise<"landed" | "failed">((resolve) => {
        replaceSettleWaitersRef.current.push(() => {
          if (profilesRetryPromiseRef.current === waitPromise)
            profilesRetryPromiseRef.current = null;
          resolve(retryProfilesReadRef.current?.() ??
            Promise.resolve("failed" as const));
        });
      });
      profilesRetryPromiseRef.current = waitPromise;
      return waitPromise;
    }
    const pendingStartIds = pendingReloadStartIdsRef.current;
    let ownPromise: Promise<"landed" | "failed"> | null = null;
    const run = async (): Promise<"landed" | "failed"> => {
      profilesRetryInFlightRef.current = true;
      try {
        if (pendingStartIds) {
          // Armed import reload: re-run reload semantics
          // with the original start-ids snapshot, never the
          // generic whole-session merge below.
          const gen = ++reloadGenRef.current;
          const outcome = await performProfileReload(
            pendingStartIds, gen, true);
          return outcome.landed ? "landed" : "failed";
        }
        const gen = reloadGenRef.current;
        let val: string | null;
        try {
          val = await AsyncStorage.getItem("picu_profiles_v1");
        } catch {
          // Loop31-2 m-d30 (same ring): a replace claimed
          // while this read was in flight owns the roster —
          // wait it out and re-evaluate instead of settling
          // to a failure the replace may already have fixed.
          if (profileDataReplaceInFlightRef.current)
            return await waitOutReplace(ownPromise);
          refreshProfileStorageWarning(); // still unread: warn, keep session
          return "failed";
        }
        // Reload/import landed meanwhile: this read may predate
        // it — merging it back would resurrect the old roster.
        if (gen !== reloadGenRef.current || !profilesReadFailedRef.current)
          return "landed";
        // Loop31-2 m-d30 (same ring): a replace claimed after
        // this retry started (its reload generation has not
        // bumped yet) — merging this read back could land
        // over the import write. Wait it out, then retry
        // from the post-replace state.
        if (profileDataReplaceInFlightRef.current)
          return await waitOutReplace(ownPromise);
        let stored: PatientProfile[] = [];
        let rawArr: unknown[] | null = null;
        if (val) {
          try {
            const arr = JSON.parse(val);
            if (Array.isArray(arr)) { rawArr = arr; stored = storedProfiles(arr); }
          } catch {}
        }
        if (val && !rawArr) {
          noteRosterPreservation({ records: [], corrupt: true });
          return "landed"; // read landed on damaged bytes; warning describes it
        }
        // Loop31-2 m-c30: the generic merge honours EVERY
        // tombstone (stored∪session must never resurrect a
        // directed delete), then consumes them.
        const tombstoned =
          new Set(deletedDuringReloadRef.current.keys());
        if (tombstoned.size > 0) {
          stored = stored.filter((x) => !tombstoned.has(x.id));
          deletedDuringReloadRef.current.clear();
        }
        const merged = mergeProfileRoster(
          stored, profilesRef.current, MAX_PROFILES);
        const pres = rosterPreservation(rawArr, false, merged, tombstoned);
        profilesRef.current = merged;
        profilesLoadedRef.current = true;
        profilesReadFailedRef.current = false;
        setProfiles(merged);
        noteRosterPreservation(pres);
        // Loop33-2 M-a32: the roster landed kept — apply
        // the label disposition the blocked landing
        // skipped, before markProfilesPersisted flushes a
        // kept/restored label. Corrupt bytes above return
        // before here: no roster landed, disposition stays
        // carried for recovery / directed replace.
        applyDeferredActiveLabel(merged);
        const text = preservedRosterText(pres, merged);
        if (text && text !== val)
          AsyncStorage.setItem("picu_profiles_v1", text)
            .then(() => markProfilesPersisted(merged))
            .catch(noteRosterWriteFailure);
        else if (text) markProfilesPersisted(merged);
        return "landed";
      } finally {
        profilesRetryInFlightRef.current = false;
        if (profilesRetryPromiseRef.current === ownPromise)
          profilesRetryPromiseRef.current = null;
      }
    };
    // Wait out an in-flight replace, then re-invoke the
    // retry fresh. The join ref is cleared first so the
    // fresh call does not join this (settling) promise.
    const waitOutReplace = (
      settling: Promise<"landed" | "failed"> | null,
    ): Promise<"landed" | "failed"> =>
      new Promise<"landed" | "failed">((resolve) => {
        replaceSettleWaitersRef.current.push(() => {
          if (profilesRetryPromiseRef.current === settling)
            profilesRetryPromiseRef.current = null;
          resolve(retryProfilesReadRef.current?.() ??
            Promise.resolve("failed" as const));
        });
      });
    const promise = run();
    ownPromise = promise;
    profilesRetryPromiseRef.current = promise;
    void promise.then(() => {
      if (profilesRetryPromiseRef.current === promise)
        profilesRetryPromiseRef.current = null;
    });
    return promise;
  }, [performProfileReload, noteRosterPreservation, markProfilesPersisted,
      noteRosterWriteFailure, refreshProfileStorageWarning,
      applyDeferredActiveLabel]);
  retryProfilesReadRef.current = retryProfilesRead;

  useEffect(() => {
    const initial = mutationVersion.current;
    // Loop30-2 m-b29 (same class): a backup import/recovery
    // replace landing during the initial load owns the
    // roster + label — this load's roster read may predate
    // it and must not merge/write the old roster back.
    // Loop31-2 m-a30 (same ring): a reload/replace already
    // in flight as the load starts owns it too — the
    // generation capture alone cannot see that.
    const reloadGenAtLoad = reloadGenRef.current;
    // M-a33: capture-time disposal generation for this
    // load's label disposition (see labelDisposalGenRef).
    const disposalGenAtLoad = labelDisposalGenRef.current;
    const rosterOwnedAtLoad = reloadInFlightRef.current > 0 ||
      profileDataReplaceInFlightRef.current ||
      pendingReloadStartIdsRef.current !== null;
    Promise.all([
      AsyncStorage.getItem("picu_weight"), AsyncStorage.getItem("picu_weight_unit"),
      AsyncStorage.getItem("picu_age"), AsyncStorage.getItem("picu_age_unit"),
      AsyncStorage.getItem("picu_profiles_v1"), AsyncStorage.getItem("picu_active_profile"),
    ]).then(([wVal, wUnit, aVal, aUnit, profVal, activeVal]) => {
      // Owned at load start only blocks landing when that
      // replace actually wrote/landed a roster (loaded flag
      // set by its reload/recovery, generation bumped, or
      // retry armed): a replace that aborted without writing
      // profiles leaves this load's read valid, and blocking
      // it would leave the roster unloaded with no warning.
      const rosterOwnedByReload =
        reloadInFlightRef.current > 0 ||
        profileDataReplaceInFlightRef.current ||
        reloadGenRef.current !== reloadGenAtLoad ||
        pendingReloadStartIdsRef.current !== null ||
        (rosterOwnedAtLoad && profilesLoadedRef.current);
      // Loop32-2 m-a31: a blocked landing must never leave
      // the roster silently unloaded. When no reload/
      // recovery has landed or armed a retry yet (neither
      // loaded nor read-failed), the in-flight replace may
      // still abort without writing profiles — mark the
      // roster read-failed so the warning + retry button
      // stand and saves report "pending" truthfully, and
      // register a settle waiter: on mutex release (after
      // the deferred flush) or reload settle, re-run the
      // retry-merge if the replace wrote nothing. A landed
      // reload/recovery clears read-failed (waiter stands
      // down); a written-but-unread import arms the reload
      // retry instead (waiter stands down — the armed
      // semantics, never the generic whole-session merge,
      // own that roster). Blocked with the owner already
      // gone (e.g. recovery's first write failed after its
      // generation bump) keeps the read-failed warning +
      // button, so the roster is recoverable, never silent.
      const deferBlockedInitialRoster = (
        kind: "clear-unless-session" | "restore-or-clear",
      ) => {
        if (!profilesLoadedRef.current &&
            !profilesReadFailedRef.current) {
          profilesLoadedRef.current = true;
          profilesReadFailedRef.current = true;
          refreshProfileStorageWarning();
        }
        // Loop33-2 M-a32: carry the skipped label
        // disposition with the roster deferral — mutation
        // branch clears unless set this session, normal
        // branch restores-or-clears — applied when the
        // roster next lands kept, discarded if a directed
        // replace disposed of the label instead.
        deferActiveLabelDisposition(kind, activeVal,
          disposalGenAtLoad);
        if (!profilesReadFailedRef.current ||
            pendingReloadStartIdsRef.current !== null) return;
        if (profileDataReplaceInFlightRef.current ||
            reloadInFlightRef.current > 0)
          rosterLoadSettleWaitersRef.current.push(() => {
            if (profilesReadFailedRef.current &&
                pendingReloadStartIdsRef.current === null)
              void retryProfilesRead();
          });
      };
      if (mutationVersion.current !== initial) {
        if (rosterOwnedByReload) {
          // m-a31: never silently unloaded; M-a32: the
          // typed patient must not inherit the stored label.
          deferBlockedInitialRoster("clear-unless-session");
          preLoadWeightUnitRef.current = null;
          preLoadAgeUnitRef.current = null;
          patientLoadedRef.current = true;
          setPatientLoaded(true);
          return;
        }
        // Typed/saved before load finished (m3): keep typed patient;
        // MERGE stored roster with any profile saved meanwhile —
        // the load must not overwrite the just-saved profile.
        let stored: PatientProfile[] = [];
        let rawArr: unknown[] | null = null;
        if (profVal) {
          try {
            const arr = JSON.parse(profVal);
            if (Array.isArray(arr)) { rawArr = arr; stored = storedProfiles(arr); }
          } catch {}
        }
        // M5: racing save kept even into a full stored roster;
        // active id never dangles (mergeProfileRoster).
        const racing = profilesRef.current;
        const merged = mergeProfileRoster(stored, racing, MAX_PROFILES);
        // Loop27-2 m-b26: patient typing alone is not a roster
        // action — write only when a profile was actually
        // saved during load, and then losslessly (unrepresented
        // records re-attached; corrupt bytes preserved).
        const pres = rosterPreservation(rawArr, !!profVal && !rawArr, merged);
        noteRosterPreservation(pres);
        profilesRef.current = merged;
        profilesLoadedRef.current = true;
        setProfiles(merged);
        const mergedText = preservedRosterText(pres, merged);
        if (racing.length > 0 && mergedText && mergedText !== profVal)
          AsyncStorage.setItem("picu_profiles_v1", mergedText)
            .then(() => markProfilesPersisted(merged))
            .catch(noteRosterWriteFailure);
        else if (racing.length > 0 && mergedText)
          markProfilesPersisted(merged);
        // M4 (loop12-2): the stored active id is honoured only if
        // it was set THIS session (save/switch during load) and
        // still exists. First-establishment typing before load
        // (ref null) must clear the stored id, or next launch a
        // same-numbers different child wears the old profile name.
        if (!activeProfileIdRef.current ||
            !merged.some((x) => x.id === activeProfileIdRef.current)) setIdentity(null);
        preLoadWeightUnitRef.current = null;
        preLoadAgeUnitRef.current = null;
        patientLoadedRef.current = true;
        setPatientLoaded(true);
        return;
      }
      // Strict parse + plausibility: stored "1e2"/1000/age 100 must not
      // resurrect as a confirmed patient; text derived in stored unit.
      // A unit toggled in the launch window (loop13-2 M3) wins over
      // the stored unit; the stored patient itself is restored.
      const dirtyUnits = preLoadWeightUnitRef.current !== null ||
        preLoadAgeUnitRef.current !== null;
      let s: PatientState = {
        ...blankPatient,
        weightUnit: preLoadWeightUnitRef.current ?? (wUnit === "lbs" ? "lbs" : "kg"),
        ageUnit: preLoadAgeUnitRef.current ?? (aUnit === "months" ? "months" : "years"),
      };
      preLoadWeightUnitRef.current = null;
      preLoadAgeUnitRef.current = null;
      const w = wVal ? strictNumber(wVal) : NaN;
      if (isPlausibleWeightKg(w)) s = applyWeightKg(s, w);
      const a = aVal ? strictNumber(aVal) : NaN;
      if (aVal && isPlausibleAgeYears(a)) s = applyAgeYears(s, a);
      patientRef.current = s;
      setPatient(s);
      if (dirtyUnits) persist(s); // write the merged units (values unchanged)
      // Initial-load epoch (loop10-2 M1): a restored confirmed
      // patient landing over a blank-but-used launch window is an
      // identity change — code log / local assessment started
      // before load must not composite with the restored patient.
      if (s.weightConfirmed || s.ageConfirmed) {
        mutationVersion.current += 1;
        identityEpochRef.current += 1;
        setIdentityEpoch(identityEpochRef.current);
        setPatientEpoch((e) => e + 1);
        disarmCorrection();
      }
      identityTracker.current = {
        established: s.weightConfirmed || s.ageConfirmed, boundaryPending: false,
        // Establishment time unknown (restored): completing-entry
        // exemption does not apply (M6).
        establishedAtMs: undefined,
      };
      if (!rosterOwnedByReload) {
      let profs: PatientProfile[] = [];
      let rawArr: unknown[] | null = null;
      if (profVal) {
        try {
          const arr = JSON.parse(profVal);
          if (Array.isArray(arr)) { rawArr = arr; profs = storedProfiles(arr); }
        } catch {}
      }
      const racingLoad = profilesRef.current;
      const mergedLoad = mergeProfileRoster(profs, racingLoad, MAX_PROFILES); // M5 racing save kept
      // Loop27-2 m-b26: note preservation even when no write
      // happens here, so a later save/delete preserves the
      // records this roster does not represent.
      const presLoad = rosterPreservation(
        rawArr, !!profVal && !rawArr, mergedLoad);
      noteRosterPreservation(presLoad);
      profilesRef.current = mergedLoad;
      profilesLoadedRef.current = true;
      setProfiles(mergedLoad);
      // Loop26-2 m-a25: heal-persist the deduped roster on the
      // normal load path (the mutation/retry branches already
      // write) — otherwise pre-fix twins stay raw in storage
      // and backup export keeps refusing until a save/delete.
      // rosterHealWrite refuses the write when it would drop
      // anything but canonical duplicates. Loop27-2 m-b26: a
      // racing save persists losslessly instead of whole —
      // unrepresented records re-attached, corrupt preserved.
      const healLoad = rosterHealWrite(rawArr, mergedLoad);
      if (healLoad)
        AsyncStorage.setItem("picu_profiles_v1", healLoad)
          .then(() => markProfilesPersisted(mergedLoad))
          .catch(noteRosterWriteFailure);
      else if (racingLoad.length > 0) {
        const racingText = preservedRosterText(presLoad, mergedLoad);
        if (racingText && racingText !== profVal)
          AsyncStorage.setItem("picu_profiles_v1", racingText)
            .then(() => markProfilesPersisted(mergedLoad))
            .catch(noteRosterWriteFailure);
        else if (racingText) markProfilesPersisted(mergedLoad);
      }
      // Relaunch identity (W1): the stored active id is honoured ONLY
      // if that profile still exists AND still matches the restored
      // patient exactly — otherwise it is cleared, persisted.
      const active = mergedLoad.find((p) => p.id === canonicalActiveProfileId(activeVal)) ?? null; // loop25-2 m-e24
      if (active && profileMatchesPatient(active, s)) {
        activeProfileIdRef.current = active.id;
        setActiveProfileId(active.id);
        // Loop26-2 m-a25: heal the stored active id to its
        // canonical form alongside the roster (see retry site).
        // Loop28-2 m-a27: never over damaged bytes / session-only.
        if (activeVal !== active.id && !presLoad.corrupt &&
            !unpersistedProfileIdsRef.current.has(active.id))
          AsyncStorage.setItem("picu_active_profile", active.id).catch(() => {});
      } else if (activeVal) {
        setIdentity(null);
      }
      } else {
        // m-a31: roster + label landing blocked by the
        // in-flight replace — mark read-failed + settle
        // waiter so an aborting replace cannot leave the
        // roster silently unloaded for the session.
        // M-a32: the restored patient's label disposition
        // is carried to the roster landing too.
        deferBlockedInitialRoster("restore-or-clear");
      }
      patientLoadedRef.current = true;
      setPatientLoaded(true);
    }).catch(() => {
      // Storage read failed: local state is whatever is on screen;
      // sync confirm still guards any cloud replace of it. A dirty
      // pre-load unit is persisted as a unit key only — never the
      // blank patient over the unread stored patient (M3 family).
      if (preLoadWeightUnitRef.current)
        AsyncStorage.setItem("picu_weight_unit", preLoadWeightUnitRef.current).catch(() => {});
      if (preLoadAgeUnitRef.current)
        AsyncStorage.setItem("picu_age_unit", preLoadAgeUnitRef.current).catch(() => {});
      preLoadWeightUnitRef.current = null;
      preLoadAgeUnitRef.current = null;
      profilesLoadedRef.current = true;
      profilesReadFailedRef.current = true; // M2c: roster unread
      patientReadFailedRef.current = true; // m6: stored patient unread
      patientLoadedRef.current = true;
      setPatientLoaded(true);
      // Loop28-2 m-a27: a profile saved before load must not
      // sit session-only until a later save/delete happens to
      // retry — warn now and retry the roster read at once;
      // success merges + persists the racing save, failure
      // keeps the unread warning (Patients list retry button).
      refreshProfileStorageWarning();
      retryProfilesRead();
    });
    AsyncStorage.getItem("picu_favorites").then((val) => {
      if (val) {
        try {
          const arr = JSON.parse(val);
          if (Array.isArray(arr)) {
            const stored = canonicalCalcFavoriteIds(arr);
            // M1/W2: launch-window toggles union with stored; an
            // explicit replace before load wins whole — stored
            // favorites never resurrect over it.
            const merged = mergeLoadedFavorites(
              favoritesRef.current, stored, favoritesReplacedBeforeLoadRef.current);
            favoritesRef.current = merged;
            setFavorites(merged);
            if (JSON.stringify(merged) !== JSON.stringify(stored))
              AsyncStorage.setItem("picu_favorites", JSON.stringify(merged));
          }
        } catch {}
      }
    }).catch(() => {
      favoritesPersistSuppressRef.current = true;
      favoritesReadFailedBaseRef.current = [...favoritesRef.current];
    }).finally(() => {
      favoritesLoadedRef.current = true;
      setFavoritesLoaded(true);
      // Launch-window toggle/replace with no stored value still
      // persists once load settles — persist is gated until here
      // so it cannot clobber stored favorites before the union
      // merge (loop13-2 m2a family). After a FAILED read the
      // toggle-only list must not erase the unread stored list
      // (loop15-2 M-B): suppression stands and a retry-merge is
      // attempted; an explicit replace still wins whole.
      if (favoritesDirtyBeforeLoadRef.current) {
        favoritesDirtyBeforeLoadRef.current = false;
        if (favoritesPersistSuppressRef.current &&
            !favoritesReplacedBeforeLoadRef.current) {
          retryCalcFavoritesRead();
        } else {
          favoritesPersistSuppressRef.current = false;
          AsyncStorage.setItem("picu_favorites", JSON.stringify(favoritesRef.current)).catch(() => {});
        }
      }
    });
  }, [setIdentity, disarmCorrection, persist, retryCalcFavoritesRead,
      noteRosterPreservation, markProfilesPersisted, noteRosterWriteFailure,
      refreshProfileStorageWarning, retryProfilesRead,
      deferActiveLabelDisposition]);

  const setWeightInput = useCallback((text: string, unit?: WeightUnit) =>
    update((s) => applyWeightInput(s, text, unit), { manual: true }), [update]);
  const setWeight = useCallback((kg: number) =>
    update((s) => applyWeightKg(s, kg), { manual: true }), [update]);
  const setWeightUnit = useCallback((u: WeightUnit) =>
    update((s) => applyWeightUnit(s, u), { unitToggle: "weight" }), [update]);
  const resetWeight = useCallback(() =>
    update(resetWeightState, { manual: true, identityChange: true, clearUnitPreference: true }), [update]);
  const setAgeInput = useCallback((text: string, unit?: AgeUnit) =>
    update((s) => applyAgeInput(s, text, unit), { manual: true }), [update]);
  const setAge = useCallback((yrs: number) =>
    update((s) => applyAgeYears(s, yrs), { manual: true }), [update]);
  const setAgeUnit = useCallback((u: AgeUnit) =>
    update((s) => applyAgeUnit(s, u), { unitToggle: "age" }), [update]);

  const getPatientSnapshot = useCallback((): PatientSnapshot => ({
    mutationVersion: mutationVersion.current,
    weightConfirmed: patientRef.current.weightConfirmed,
    weightKg: patientRef.current.weightKg,
    ageConfirmed: patientRef.current.ageConfirmed,
    ageYears: patientRef.current.ageYears,
    weightEntered: patientRef.current.weightInput.trim() !== "",
    ageEntered: patientRef.current.ageInput.trim() !== "",
    activeProfileId: activeProfileIdRef.current,
  }), []);

  const applySyncedPatient = useCallback((b: SyncedPatientBackup, expected: number) => {
    // W2 belt: never apply over a not-yet-loaded local patient —
    // the stored patient would be silently discarded by the load.
    if (!patientLoadedRef.current) return false;
    if (mutationVersion.current !== expected) return false; // mutated during pull (W2)
    // Identical patient re-apply (m2/m3): keep name, code log,
    // local state — but a typed unconfirmed entry is not identical.
    // Local unit preference wins over cloud unit (m6): a pre-load
    // dirty unit / toggle during the pull is this device's
    // display choice, not silently overwritten by the backup.
    const next = applySyncedPatientState(patientRef.current, {
      ...b,
      weightUnit: unitPreferenceRef.current.weight ?? b.weightUnit,
      ageUnit: unitPreferenceRef.current.age ?? b.ageUnit,
    });
    if (identicalSyncedPatient(patientRef.current, next)) {
      update(() => next, { identicalReapply: true });
      return true;
    }
    update(() => next, { identityChange: true }); // clears identity inside
    return true;
  }, [update]);

  const toggleFavorite = useCallback((drugId: string) => {
    favoritesVersion.current += 1;
    const prev = favoritesRef.current;
    const updated = prev.includes(drugId) ? prev.filter((id) => id !== drugId) : [...prev, drugId];
    favoritesRef.current = updated;
    setFavorites(updated);
    // Persist gated on load (sweep): writing the toggle-only list
    // before the load read lands could clobber stored favorites;
    // the load merge / finally persists the merged list.
    if (!favoritesLoadedRef.current) { favoritesDirtyBeforeLoadRef.current = true; return; }
    // First ordinary toggle after a failed read: suppress its
    // persist and retry-merge (loop15-2 M-B) instead of erasing
    // the unread stored list — and so does every later toggle
    // until a retry read actually succeeds.
    if (favoritesPersistSuppressRef.current) {
      retryCalcFavoritesRead();
      return;
    }
    AsyncStorage.setItem("picu_favorites", JSON.stringify(updated));
  }, [retryCalcFavoritesRead]);
  const getFavoritesVersion = useCallback(() => favoritesVersion.current, []);
  const getFavorites = useCallback(() => [...favoritesRef.current], []);
  const replaceFavorites = useCallback((ids: string[], expectedVersion: number) => {
    if (favoritesVersion.current !== expectedVersion) return false; // changed during pull (M6)
    if (!favoritesLoadedRef.current) favoritesReplacedBeforeLoadRef.current = true; // W2: load must not resurrect stored
    const clean = canonicalCalcFavoriteIds(ids);
    favoritesVersion.current += 1;
    favoritesRef.current = clean;
    setFavorites(clean);
    favoritesReplaceGenRef.current += 1; // in-flight retry-merge must not land over this
    if (!favoritesLoadedRef.current) { favoritesDirtyBeforeLoadRef.current = true; return true; }
    favoritesPersistSuppressRef.current = false; // explicit replace wins (M-B)
    AsyncStorage.setItem("picu_favorites", JSON.stringify(clean));
    return true;
  }, []);
  const isFavorite = useCallback((drugId: string) => favorites.includes(drugId), [favorites]);

  const { weightKg: weight, ageYears: age, weightConfirmed, ageConfirmed } = patient;

  const profileIdCounter = useRef(0);
  // Roster persist (loop14-2 M2c): after a failed initial read,
  // retry the read and merge the stored roster in before writing;
  // if the retry also fails, suppress the write so the unread
  // stored roster survives.
  const persistProfiles = useCallback((updated: PatientProfile[]) => {
    // Loop30-2 m-b29 (same window): while a whole-roster
    // replace is in flight, a save/delete write must not
    // land over it — defer; the mutex release flushes the
    // then-current session roster (recovery reconcile and
    // import reload racing-merge also account for it).
    if (profileDataReplaceInFlightRef.current) {
      rosterPersistDeferredRef.current = true;
      return;
    }
    // Loop27-2 m-b26 (same class): before the initial roster
    // read lands, a save/delete persist would write the
    // session-only roster over the unread stored one (and the
    // load read could then read that back as the whole
    // roster). Suppress — the load merge persists a racing
    // save losslessly, like the favorites gated persist.
    if (!profilesLoadedRef.current) return;
    if (profilesReadFailedRef.current) {
      // Loop28-2 m-a27: shared retry-merge (also run at once
      // after a failed initial read); corrupt bytes suppress
      // + warn there, never merge over [].
      retryProfilesRead();
      return;
    }
    // Loop27-2 m-b26/m-c26: an explicit save/delete directs
    // ONE profile, not the invisible records — re-attach
    // the unrepresented records, and suppress the write
    // whole over corrupt stored bytes (the in-memory change
    // stands for the session; the damaged bytes survive and
    // the Patients-list warning says it is not saved).
    const pres = rosterPreservationRef.current;
    const text = preservedRosterText(pres, updated);
    if (text)
      AsyncStorage.setItem("picu_profiles_v1", text)
        .then(() => markProfilesPersisted(updated))
        .catch(noteRosterWriteFailure);
    else refreshProfileStorageWarning();
  }, [retryProfilesRead, markProfilesPersisted,
      noteRosterWriteFailure, refreshProfileStorageWarning]);
  const saveCurrentAsProfile = useCallback((name: string) => {
    // Loop18-2 m-a18: normalise so anything savable passes the
    // shared validator (no trailing padding from the 60-char
    // cap, no split surrogate pair) — a saved profile must
    // never vanish at reload or block backup export.
    const n = normalizeProfileName(name);
    const cur = patientRef.current;
    if (!n || !cur.weightConfirmed || !isPlausibleWeightKg(cur.weightKg))
      return "refused" as const;
    // Full roster: refuse the new save instead of slicing the
    // oldest profile away (loop10-2 m5).
    if (profilesRef.current.length >= MAX_PROFILES) return "refused" as const;
    const prof: PatientProfile = {
      // Unique even for two saves in one ms (m2 collision).
      id: "p" + Date.now().toString(36) + "-" + (++profileIdCounter.current).toString(36) +
        Math.random().toString(36).slice(2, 8),
      name: n, weightKg: cur.weightKg,
      ageYears: cur.ageConfirmed && isPlausibleAgeYears(cur.ageYears) ? cur.ageYears : -1,
    };
    // Belt-and-braces (m-a18): never persist a profile the
    // shared load/import/export validator would reject.
    if (!validPatientProfile(prof)) return "refused" as const;
    const updated = [...profilesRef.current, prof];
    profilesRef.current = updated;
    setProfiles(updated);
    // Loop28-2 m-a27: report truthfully whether this save
    // reached storage. Damaged bytes suppress the write
    // (session-only); an unread roster defers it to the
    // load/retry merge (pending). Mark unpersisted BEFORE
    // setIdentity so its label is never falsely persisted.
    const status = rosterPreservationRef.current.corrupt
      ? "session-only" as const
      : !profilesLoadedRef.current || profilesReadFailedRef.current ||
          profileDataReplaceInFlightRef.current
        ? "pending" as const
        : "saved" as const;
    if (status !== "saved") unpersistedProfileIdsRef.current.add(prof.id);
    persistProfiles(updated);
    setIdentity(prof.id); // same patient, now named — no epoch bump
    refreshProfileStorageWarning();
    return status;
  }, [setIdentity, persistProfiles, refreshProfileStorageWarning]);

  const switchProfile = useCallback((id: string) => {
    const p = profilesRef.current.find((x) => x.id === id) ?? profiles.find((x) => x.id === id);
    if (!p) return;
    // Switching to the already-active identical profile (m2) is a
    // no-op: name/code log/local state survive.
    if (activeProfileIdRef.current === id && profileMatchesPatient(p, patientRef.current)) return;
    // Atomic identity change — even same numbers, a different
    // profile is a different child (W4): both epochs bump inside.
    update((s) => applyProfile(s, p.weightKg, p.ageYears), { identityChange: true });
    setIdentity(id);
  }, [profiles, update, setIdentity]);

  const deleteProfile = useCallback((id: string) => {
    // Tombstone deletes that land while a reload read is in
    // flight (loop13-2 m5): the reload's stored read may predate
    // this delete and must not resurrect the profile.
    // Loop30-2 m-b29: same while a replace is in flight —
    // its reload/reconcile must account for the delete.
    // Loop31-2 m-c30: scope the tombstone to that replace's
    // epoch (null when no replace owns it) so an aborted /
    // failed replace's tombstone cannot filter the NEXT
    // import's same-id profile.
    if (reloadInFlightRef.current > 0 || profilesReadFailedRef.current ||
        profileDataReplaceInFlightRef.current)
      deletedDuringReloadRef.current.set(id,
        profileDataReplaceInFlightRef.current
          ? profileReplaceEpochRef.current : null);
    unpersistedProfileIdsRef.current.delete(id);
    // Loop27-2 m-b26: a directed delete also removes a
    // preserved canonical copy of the same id (never an
    // invalid verbatim record — that is a different record
    // the delete was not directed at).
    const pres = rosterPreservationRef.current;
    if (pres.records.length > 0)
      noteRosterPreservation({
        ...pres,
        records: pres.records.filter(
          (r) => canonicalPatientProfile(r)?.id !== id),
      });
    const updated = profilesRef.current.filter((x) => x.id !== id);
    profilesRef.current = updated;
    setProfiles(updated);
    persistProfiles(updated);
    if (activeProfileIdRef.current === id) setIdentity(null);
    refreshProfileStorageWarning();
  }, [setIdentity, persistProfiles, noteRosterPreservation,
      refreshProfileStorageWarning]);

  const reloadProfiles = useCallback(
  (): Promise<ProfileReloadOutcome> => {
    // Backup import: imported roster may contain a same-id profile
    // that is a different child — identity clears + both epochs
    // bump. Importing the IDENTICAL roster (m2) changes nothing.
    // Switch-during-reload race (m3): decide AFTER the read and
    // re-validate the active id against the new roster + patient.
    // Loop30-2 m-b29: returns the reload promise — BackupTool
    // holds the replace mutex until it settles and reports a
    // failed read-back truthfully instead of releasing the
    // mutex over a still-pre-import session roster.
    // Loop31-2 m-b30: the outcome carries the landed count
    // (imported ± racing save/delete), so the success
    // message never states the staged count as the total.
    const gen = ++reloadGenRef.current;
    // M5: snapshot ids at reload start — a profile saved during the
    // read (id not in the snapshot) merges in instead of vanishing;
    // same mergeProfileRoster cap rule as initial load.
    // Loop30-2 m-b29: session-only/pending saves (unpersisted
    // ids — saved over damaged bytes or during this replace)
    // are NOT in the snapshot either: storage never held
    // them, so the replace cannot have replaced them, and
    // dropping them silently (then upgrading their save
    // message to "saved" when the warning clears) was false.
    const startIds = new Set(profilesRef.current
      .filter((x) => !unpersistedProfileIdsRef.current.has(x.id))
      .map((x) => x.id));
    return performProfileReload(startIds, gen, false);
  }, [performProfileReload]);

  // Explicit recovery (loop28-2 m-a27): the ONLY in-app path
  // that clears damaged bytes / invalid records without a
  // backup import. UI confirms permanence first. Re-reads
  // fresh (state may be stale), keeps shown + hidden VALID
  // profiles and session saves, removes only records that
  // cannot canonicalise (or the damaged bytes whole), and
  // reports success only when the recovered roster is
  // actually written. A failed read/first write removes
  // nothing ("failed"); a failed reconcile rewrite after
  // the damaged data is already gone is "partial", never
  // reported as NOT removed (loop29-2 m-b28).
  const removeDamagedProfileRecordsLocked = useCallback(
  async (): Promise<"removed" | "partial" | "failed"> => {
    let val: string | null;
    try {
      val = await AsyncStorage.getItem("picu_profiles_v1");
    } catch {
      refreshProfileStorageWarning({ kind: "other", text:
        "⚠ Stored profiles could not be read, so nothing was removed. Check device storage and try again." });
      return "failed";
    }
    // Invalidate any in-flight reload/retry read: it may
    // predate this recovery and must not land over it.
    reloadGenRef.current += 1;
    let rawArr: unknown[] | null = null;
    if (val) {
      try {
        const arr = JSON.parse(val);
        if (Array.isArray(arr)) rawArr = arr;
      } catch {}
    }
    // Loop31-2 m-c30: recovery honours EVERY tombstone —
    // its stored∪session merge must never resurrect a
    // directed delete, whatever replace scoped it.
    const tombstoned =
      new Set(deletedDuringReloadRef.current.keys());
    const sessionAtCompute = profilesRef.current;
    let next: PatientProfile[];
    let keptRecords: unknown[] = [];
    if (val && !rawArr) {
      // Damaged bytes: session roster is all that can be kept.
      next = profilesRef.current.filter((x) => !tombstoned.has(x.id));
    } else {
      const stored = storedProfiles(rawArr ?? [])
        .filter((x) => !tombstoned.has(x.id));
      next = mergeProfileRoster(stored, profilesRef.current, MAX_PROFILES);
      // Hidden valid profiles stay preserved; only invalid /
      // malformed records are removed.
      keptRecords = unrepresentedProfileRecords(
        rawArr ?? [], new Set(next.map((x) => x.id)), MAX_PROFILES)
        .filter((r) => {
          const rec = canonicalPatientProfile(r);
          // Loop31-2 m-c30 (same ring): a tombstoned directed
          // delete is not an invisible record to preserve —
          // keeping its canonical copy here wrote it back.
          return rec !== null && !tombstoned.has(rec.id);
        });
    }
    const text = JSON.stringify([...keptRecords, ...next]);
    try {
      await AsyncStorage.setItem("picu_profiles_v1", text);
    } catch {
      noteRosterWriteFailure();
      return "failed";
    }
    // Loop29-2 m-b28: a save/delete during a recovery write
    // must not be lost/resurrected by it — reconcile against
    // the session roster as it now stands and rewrite, and
    // LOOP until the session roster is stable across a
    // write (the old single reconcile dropped/resurrected a
    // mutation landing during the second write, cleared its
    // unpersisted mark, and left the active id dangling).
    // `accountedSession` is the session roster reflected in
    // the last successful write (`next`/`keptRecords`).
    let accountedSession = sessionAtCompute;
    while (profilesRef.current !== accountedSession) {
      const sessionNow = profilesRef.current;
      const nowIds = new Set(sessionNow.map((x) => x.id));
      const deleted = new Set(accountedSession
        .filter((x) => !nowIds.has(x.id)).map((x) => x.id));
      const nextIds = new Set(next.map((x) => x.id));
      const extra = sessionNow.filter(
        (x) => !nextIds.has(x.id) && !deleted.has(x.id));
      const reconciled = mergeProfileRoster(
        next.filter((x) => !deleted.has(x.id)), extra, MAX_PROFILES);
      const reconciledKept = keptRecords.filter((r) => {
        const id = canonicalPatientProfile(r)?.id;
        return !id || !deleted.has(id);
      });
      try {
        await AsyncStorage.setItem("picu_profiles_v1",
          JSON.stringify([...reconciledKept, ...reconciled]));
      } catch {
        // Partial success, reported truthfully: the damaged
        // data IS removed and the recovered roster IS stored;
        // only the racing save/delete did not land. Keep it
        // in memory, mark racing saves unpersisted (their
        // label must not persist), and warn write-failed.
        // Loop30-2 m-a29: a save/delete landing during THIS
        // failed write must survive too — assigning the
        // pre-write `reconciled` snapshot dropped that save
        // from memory (active id dangling, no warning naming
        // it) and resurrected that delete. Recompute the
        // delta against the session roster as it now stands:
        // kept session = reconciled minus deletes that landed
        // during the failed write, plus saves that landed
        // during it (ids in neither reconciled nor the
        // pre-write session delta). Stored-only profiles in
        // `reconciled` stay in memory, so the next whole-
        // roster write cannot delete them from storage.
        const sessionAfterFailure = profilesRef.current;
        const afterIds = new Set(sessionAfterFailure.map((x) => x.id));
        const deletedDuringFailedWrite = new Set(sessionNow
          .filter((x) => !afterIds.has(x.id)).map((x) => x.id));
        const reconciledIds = new Set(reconciled.map((x) => x.id));
        const extraAfterFailure = sessionAfterFailure.filter(
          (x) => !reconciledIds.has(x.id));
        const keptSession = [
          ...reconciled.filter(
            (x) => !deletedDuringFailedWrite.has(x.id)),
          ...extraAfterFailure,
        ];
        const keptAfterFailure = reconciledKept.filter((r) => {
          const id = canonicalPatientProfile(r)?.id;
          return !id || !deletedDuringFailedWrite.has(id);
        });
        profilesRef.current = keptSession;
        setProfiles(keptSession);
        profilesLoadedRef.current = true;
        profilesReadFailedRef.current = false;
        // Stored roster is known (last successful write) and
        // no stale read is pending: tombstones must not ride
        // into a later import reload and filter its roster.
        deletedDuringReloadRef.current.clear();
        // Every session profile the stored roster (`next`,
        // the last successful write) does not hold is
        // unpersisted — pre-write extras and saves from the
        // failed window alike; marks for stored/deleted ids
        // are dropped so no stale warning or label block
        // stands over a profile storage actually holds.
        unpersistedProfileIdsRef.current = new Set(keptSession
          .filter((x) => !nextIds.has(x.id)).map((x) => x.id));
        // A racing save's label must not persist for a
        // profile storage does not hold (m-a27): setIdentity
        // may already have written it in the invalid-only
        // shape where the save looked "saved".
        if (activeProfileIdRef.current &&
            !nextIds.has(activeProfileIdRef.current))
          AsyncStorage.removeItem("picu_active_profile");
        noteRosterPreservation(
          { records: keptAfterFailure, corrupt: false });
        // Loop33-2 M-a32: recovery kept the roster — apply
        // any carried label disposition against it (flush
        // stays guarded for unpersisted racing saves).
        applyDeferredActiveLabel(keptSession);
        noteRosterWriteFailure();
        return "partial";
      }
      next = reconciled;
      keptRecords = reconciledKept;
      accountedSession = sessionNow;
    }
    deletedDuringReloadRef.current.clear();
    unpersistedProfileIdsRef.current = new Set(
      [...unpersistedProfileIdsRef.current]
        .filter((id) => next.some((x) => x.id === id)));
    profilesRef.current = next;
    profilesLoadedRef.current = true;
    profilesReadFailedRef.current = false;
    setProfiles(next);
    rosterPersistDeferredRef.current = false;
    noteRosterPreservation({ records: keptRecords, corrupt: false });
    // Loop33-2 M-a32: recovery kept the roster — apply any
    // carried label disposition before the persisted mark
    // flushes a kept/restored label.
    applyDeferredActiveLabel(next);
    markProfilesPersisted(next);
    return "removed";
  }, [noteRosterPreservation, markProfilesPersisted,
      noteRosterWriteFailure, refreshProfileStorageWarning,
      applyDeferredActiveLabel]);
  // Loop29-2 m-b28: recovery holds the whole-roster replace
  // mutex for its whole run, so a backup import/Undo/Redo
  // confirmed meanwhile is refused instead of being
  // overwritten by the recovery write landing after it
  // (and vice versa).
  const removeDamagedProfileRecords = useCallback(
  async (): Promise<"removed" | "partial" | "failed"> => {
    // Loop30-2 m-b29: while an import reload retry is armed
    // the session roster may still be pre-import — recovery
    // merging it over the imported stored roster would
    // resurrect profiles the permanent import replaced.
    // Refuse truthfully until the retry lands; the warning
    // then describes the imported roster itself.
    if (pendingReloadStartIdsRef.current) {
      refreshProfileStorageWarning({ kind: "other", text:
        "⚠ Damaged profile data was NOT removed: profiles were replaced in storage by a backup import/restore but have not been read back yet, so removal could resurrect the previous profiles. Tap Retry reading stored profiles first, then remove damaged data if it is still shown." });
      return "failed";
    }
    const releaseReplace = beginProfileDataReplace();
    if (!releaseReplace) {
      refreshProfileStorageWarning({ kind: "other", text:
        "⚠ Another profile-data replace (backup import/restore or damaged-data removal) is already in progress, so nothing was removed. Wait for it to finish, then try again." });
      return "failed";
    }
    try {
      return await removeDamagedProfileRecordsLocked();
    } finally {
      releaseReplace();
    }
  }, [beginProfileDataReplace, removeDamagedProfileRecordsLocked,
      refreshProfileStorageWarning]);

  return (
    <WeightContext.Provider value={{
      weight, weightKg: weight, setWeight,
      weightInput: patient.weightInput, setWeightInput,
      weightUnit: patient.weightUnit, setWeightUnit, weightConfirmed, resetWeight,
      age, ageYears: age, ageMonths: ageConfirmed ? age * 12 : undefined, setAge,
      ageInput: patient.ageInput, setAgeInput, ageConfirmed,
      ageUnit: patient.ageUnit, setAgeUnit,
      patientEpoch, identityEpoch, getPatientSnapshot, applySyncedPatient,
      patientLoaded, favoritesLoaded,
      samePatientCorrectionArmed, setSamePatientCorrectionArmed,
      favorites, toggleFavorite, getFavoritesVersion, getFavorites, replaceFavorites, isFavorite,
      profiles, activeProfileId, profileStorageWarning,
      profileStorageWarningKind, profileStorageReadFailed,
      profileStorageDamaged, invalidProfileRecordCount,
      saveCurrentAsProfile, switchProfile, deleteProfile, reloadProfiles,
      retryProfileStorage: retryProfilesRead, removeDamagedProfileRecords,
      beginProfileDataReplace,
    }}>
      {children}
    </WeightContext.Provider>
  );
}

export function useWeight() {
  const ctx = useContext(WeightContext);
  if (!ctx) throw new Error("useWeight must be used within WeightProvider");
  return ctx;
}

/**
 * Mount-prefill sync (loop7-2 M1): a local weight field seeded from the
 * confirmed patient must FOLLOW context changes (profile switch, typing
 * on another tab, unconfirm) instead of staying armed for the previous
 * patient. Local edits stand until the context patient changes.
 * `enabled=false` for bound/locked chart fields (drain/I-O while entries
 * exist — the binding, not the prefill, owns that weight). While
 * disabled the context is NOT recorded as seen (loop8-2 W3), and
 * re-enabling force-resyncs to the current patient.
 */
export function useSyncedWeightText(
  setLocal: (text: string) => void,
  enabled = true,
) {
  const { weight, weightConfirmed } = useWeight();
  const lastCtx = useRef<string | null>(null);
  const wasEnabled = useRef(enabled);
  useEffect(() => {
    const text = weightConfirmed ? String(weight) : "";
    if (!enabled) { wasEnabled.current = false; return; } // never advance lastCtx while bound (W3)
    const prev = lastCtx.current;
    const reEnabled = !wasEnabled.current;
    wasEnabled.current = true;
    lastCtx.current = text;
    if (prev === null) return; // mount seed owns the field
    if (reEnabled || prev !== text) setLocal(text);
  }, [weight, weightConfirmed, enabled, setLocal]);
}

/**
 * Local age/assessment reset (loop8-2 M1): run `reset` whenever the
 * patient changes ("patient" scope, default) or only on identity-level
 * change ("identity" scope — code log/checklists). Never on mount.
 */
export function usePatientChangeReset(
  reset: () => void,
  scope: "patient" | "identity" = "patient",
) {
  const { patientEpoch, identityEpoch } = useWeight();
  const epoch = scope === "identity" ? identityEpoch : patientEpoch;
  const last = useRef(epoch);
  const resetRef = useRef(reset);
  resetRef.current = reset;
  useEffect(() => {
    if (last.current === epoch) return;
    last.current = epoch;
    resetRef.current();
  }, [epoch]);
}
