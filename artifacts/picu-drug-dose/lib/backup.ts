/**
 * Data Backup — export / import of the app's on-device data (saved
 * patient profiles + Lab Scan history) as one JSON file.
 *
 * The export is created on the device and handed to the user through
 * the share sheet / a file download; the import reads a file or pasted
 * text the user supplies. Nothing is uploaded anywhere — there is no
 * server involved at any point.
 *
 * Import validation is strict and all-or-nothing: any structural
 * problem rejects the whole file and changes nothing, so a wrong or
 * damaged file can never half-overwrite good data.
 */

import { canonicalPatientProfile, canonicalProfileRoster, validPatientProfile } from "./syncBackup";

export interface BackupProfile {
  id: string;
  name: string;
  weightKg: number;
  ageYears: number;
}

export interface BackupLabEntry {
  id: string;
  ts: number;
  panelId: string;
  band: string;
  patientLabel?: string;
  values: Record<string, number | string>;
  [key: string]: unknown;
}

export interface BackupFile {
  format: "peadscal-backup";
  version: 1;
  exportedAt: string;
  profiles: BackupProfile[];
  labHistory: BackupLabEntry[];
}

export const BACKUP_WARNING =
  "Keep this file safe — it contains patient clinical information.";

/** Deferred backup refusals (loop12 M4, loop13 m1): a refusal issued
 *  while another backup action runs must survive that action's
 *  completion message. It is a QUEUE, not a single slot — two
 *  refusals during one running action (file read failure, then a
 *  picker tap) both keep their reason; only an exact duplicate of
 *  an already-queued refusal folds into one. */
export function queueDeferredRefusal(queue: string[], msg: string): string[] {
  return queue.includes(msg) ? queue : [...queue, msg];
}

/** Append every queued refusal after the running action's message,
 *  skipping any already present in it. */
export function appendDeferredRefusals(prev: string, queue: string[]): string {
  const missing = queue.filter((r) => r && !prev.includes(r));
  if (missing.length === 0) return prev || queue.join(" ");
  return prev ? `${prev} ${missing.join(" ")}` : missing.join(" ");
}

const LAB_BANDS = ["neonate", "infant", "child", "adolescent", "adult"];

/** Export-side validation (loop9 m5): the exporter must refuse
 *  profiles its own import would reject, and duplicate ids. */
export function backupExportProblem(
  profiles: unknown, labHistory: unknown,
): string | null {
  if (!Array.isArray(profiles)) return "saved patient profiles could not be read as a list";
  if (!Array.isArray(labHistory)) return "lab history could not be read as a list";
  if (!profiles.every(validProfile))
    return "some saved patient profiles are incomplete/invalid, so a backup would be rejected by its own import";
  if (!labHistory.every(validLabEntry))
    return "some lab history records are incomplete/invalid, so a backup would be rejected by its own import";
  if (new Set(profiles.map((x: any) => x?.id)).size !== profiles.length)
    return "saved patient profiles contain duplicate records";
  if (new Set(labHistory.map((x: any) => x?.id)).size !== labHistory.length)
    return "lab history contains duplicate records";
  return null;
}

/** Export-side roster (loop26-2 m-a25): export gates and writes
 *  the canonical deduped roster — the same roster the profile
 *  list shows — never the raw stored bytes. A pre-fix twin /
 *  exact-duplicate / NFD roster therefore exports its deduped
 *  form instead of refusing until a save/delete heals storage.
 *  Refusal stays truthful and lossless: an entry that cannot
 *  canonicalise (orphan-mark id, implausible weight, …) refuses
 *  whole rather than being silently omitted from the backup,
 *  and a deduped roster over the 200-record import cap (or one
 *  whose cap window would drop a unique profile) refuses
 *  rather than truncating. `max` mirrors the import cap.
 *  Loop27-2 m-c26: the two cap refusals get distinct, counted
 *  messages — the old single message claimed the folded count
 *  exceeded the limit even in the window-drop case (it does
 *  not), and its delete instruction silently discarded the
 *  profiles outside the visible roster. Deleting a shown
 *  profile now preserves hidden records on the write
 *  (WeightContext unrepresentedProfileRecords), so the
 *  instructions below describe what actually happens. */
export function backupExportProfiles(
  raw: unknown, max = 200,
): { profiles: BackupProfile[] } | { problem: string } {
  const roster = canonicalProfileRoster(raw, max);
  if (roster.ok) return { profiles: roster.profiles as BackupProfile[] };
  const reason = "reason" in roster ? roster.reason : "invalid";
  if (reason === "not-list")
    return { problem: "the stored patient-profile data is damaged and could not be read as a list; it has been left untouched so nothing is silently lost, and saving or deleting profiles will not overwrite it — profiles saved now are session-only until this is recovered. To recover, remove the damaged data from the Patients list in the drawer (shown session profiles are then stored), or import a backup below: importing permanently replaces the damaged data and current readable lab history with NO Undo, because damaged data cannot be snapshotted for restore" };
  if (reason === "over-cap" && "uniqueCount" in roster) {
    const { uniqueCount, visibleCount } = roster;
    const hidden = uniqueCount - visibleCount;
    const toDelete = uniqueCount - max;
    const reopen = toDelete > visibleCount
      ? " Only part of them are shown at a time, so reopen the app as hidden profiles become shown and keep deleting until that total is reached."
      : "";
    return { problem: `there are ${uniqueCount} different saved patient profiles, over the ${max}-profile backup limit, so a backup would silently omit ${toDelete} of them. The profile list shows ${visibleCount}${hidden > 0 ? `; the other ${hidden} are stored but not shown, and deleting a shown profile does NOT delete those hidden ones — they are kept and will be included once the total fits` : ""}. Delete at least ${toDelete} shown profile(s), then tap Export again.${reopen}` };
  }
  if (reason === "window-drop" && "uniqueCount" in roster) {
    const { uniqueCount, visibleCount } = roster;
    const hidden = uniqueCount - visibleCount;
    return { problem: `there are ${uniqueCount} different saved patient profiles, within the ${max}-profile backup limit, but ${hidden} of them are stored outside the newest records the profile list shows (duplicate records pushed them out), so a backup of the shown list would silently omit them. Delete any one shown profile, then tap Export again — the hidden profiles are kept, not discarded, and will be included in the backup; only the profile you delete is removed` };
  }
  // Loop28-2 m-b27: malformed records (null / a bare string /
  // a non-text or empty id) cannot be keyed into an Undo
  // snapshot at all — the old wording directed the user to
  // import-replace with Undo "when the current records can be
  // snapshotted", but the import itself was blocked at that
  // gate. Import now offers an explicitly confirmed permanent
  // replace with NO Undo for exactly this state, and the
  // Patients list offers confirmed removal of the damaged
  // records; say which remedy applies to which shape.
  const rawList = Array.isArray(raw) ? raw : [];
  const malformedCount = rawList.filter((x) =>
    !isRecord(x) || typeof x.id !== "string" || x.id.length === 0).length;
  if (malformedCount > 0)
    return { problem: `${malformedCount} stored patient-profile record(s) are malformed (a record is missing or its id is not text) and are not shown in the profile list, so a backup would be rejected by its own import; deleting shown profiles will not remove those records. To recover, remove the damaged records from the Patients list in the drawer (shown valid profiles are kept), or import a backup below: importing permanently replaces all current profiles and readable lab history with NO Undo, because malformed records cannot be snapshotted for restore` };
  // Loop29-2 m-a28: invalid-but-keyable is not enough to
  // promise Undo — a duplicated invalid record, or a deduped
  // roster (invalid included) over the restore cap, makes
  // the import snapshot unrestorable and the import card
  // will warn permanent/no-Undo. Consult the same preview
  // the import staging uses and say which remedy applies.
  const undoProblem = backupSnapshotUndoProblem(rawList, [], max);
  if (undoProblem)
    return { problem: `some saved patient profiles are incomplete/invalid and are not shown in the profile list, so a backup would be rejected by its own import; deleting shown profiles will not remove those records. To recover, remove the invalid records from the Patients list in the drawer (shown valid profiles are kept), or import a backup below: importing permanently replaces all current profiles and readable lab history with NO Undo, because ${undoProblem}` };
  return { problem: "some saved patient profiles are incomplete/invalid and are not shown in the profile list, so a backup would be rejected by its own import; deleting shown profiles will not remove those records. To recover, remove the invalid records from the Patients list in the drawer (shown valid profiles are kept), or import a backup below, which replaces all stored profiles at once — Undo then stays available on that screen unless records added afterwards make restoring exceed the 200-record limit" };
}

/** Undo/Redo profile lists (loop26-2 m-a25, same class): the
 *  verbatim pre-import snapshot may hold pre-fix twins / exact
 *  duplicates the roster already dedups in memory — feeding it
 *  raw to mergeRestoreAdditions refused Undo forever on
 *  duplicates the user cannot see or remove. Canonicalise what
 *  can canonicalise and dedup by id (the roster rule); entries
 *  that cannot canonicalise stay verbatim (Undo restores what
 *  was there — reload/export then gate them truthfully), and
 *  malformed entries stay untouched so mergeRestoreAdditions
 *  still refuses them by name. Lab history lists are NOT
 *  passed through here.
 *  Loop27-2 m-a26: dedup is cap-window aware, exactly like
 *  canonicalProfileRoster/mergeProfileRoster — the copy kept
 *  for an id is its first occurrence inside the newest-`max`
 *  canonical window (the copy the roster showed and export
 *  would write), not an outside-window first copy the user
 *  never saw. No unique id is ever dropped to fit the window:
 *  an id with no in-window copy keeps its first copy, so an
 *  over-cap list stays over cap and mergeRestoreAdditions
 *  refuses it truthfully instead of Undo silently truncating.
 *  When canonicalProfileRoster accepts the list, the result
 *  is exactly its roster. `max` mirrors the restore cap. */
export function dedupRestoreProfiles<T extends { id: string }>(
  list: T[], max = 200,
): T[] {
  if (!Array.isArray(list)) return list;
  const canonical = list.map(canonicalPatientProfile);
  const canonicalIdx = canonical
    .map((p, i) => (p ? i : -1)).filter((i) => i >= 0);
  const windowStart = canonicalIdx.length > max
    ? canonicalIdx[canonicalIdx.length - max] : 0;
  const chosen = new Map<string, number>();
  canonical.forEach((p, i) => {
    if (!p) return;
    const prev = chosen.get(p.id);
    if (prev === undefined || (prev < windowStart && i >= windowStart))
      chosen.set(p.id, i);
  });
  const chosenIdx = new Set(chosen.values());
  const out: T[] = [];
  list.forEach((entry, i) => {
    // Only canonicalised entries dedup: a non-canonical entry
    // stays verbatim AND uncounted, so duplicate/malformed
    // refusals in mergeRestoreAdditions keep firing on it
    // exactly as before — folding never launders a bad record.
    if (!canonical[i]) { out.push(entry); return; }
    if (chosenIdx.has(i)) out.push(canonical[i] as unknown as T);
  });
  return out;
}

export function buildBackup(
  profiles: BackupProfile[],
  labHistory: BackupLabEntry[],
  exportedAtIso: string,
): BackupFile {
  return {
    format: "peadscal-backup",
    version: 1,
    exportedAt: exportedAtIso,
    profiles,
    labHistory,
  };
}

export function serializeBackup(backup: BackupFile): string {
  return JSON.stringify(backup, null, 2);
}

export type ParseBackupResult =
  | { ok: true; profiles: BackupProfile[]; labHistory: BackupLabEntry[] }
  | { ok: false; error: string };

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isFiniteNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

// Shared profile validator (loop17-2 m-a17): import/export use
// the exact gate the profile store reloads with, so a profile
// can never import "ok", count as restored, then silently
// vanish at reloadProfiles (bidi/invisible-mark name, padded or
// control-char id/name). See validPatientProfile in syncBackup.
function validProfile(v: unknown): v is BackupProfile {
  return validPatientProfile(v);
}

function validLabEntry(v: unknown): v is BackupLabEntry {
  if (!isRecord(v)) return false;
  if (typeof v.id !== "string" || v.id.length === 0) return false;
  if (!isFiniteNum(v.ts) || v.ts <= 0) return false;
  if (typeof v.panelId !== "string" || v.panelId.length === 0) return false;
  if (typeof v.band !== "string" || !LAB_BANDS.includes(v.band)) return false;
  if (v.patientLabel !== undefined && typeof v.patientLabel !== "string") return false;
  if (!isRecord(v.values)) return false;
  for (const val of Object.values(v.values)) {
    if (typeof val !== "number" && typeof val !== "string") return false;
    if (typeof val === "number" && !Number.isFinite(val)) return false;
  }
  return true;
}

export function parseBackup(text: string): ParseBackupResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "This file could not be read — it is corrupt or is not a backup file." };
  }
  if (!isRecord(raw)) {
    return { ok: false, error: "This is not a PeadsCal backup file — nothing was changed." };
  }
  if (raw.format !== "peadscal-backup" || raw.version !== 1) {
    return { ok: false, error: "This is not a PeadsCal backup file — nothing was changed." };
  }
  if (!Array.isArray(raw.profiles) || !Array.isArray(raw.labHistory)) {
    return { ok: false, error: "The backup file is incomplete — nothing was changed." };
  }
  // loop7 m2: bounded counts + no duplicate ids — an oversize/dup
  // file is invalid whole, never partially restored.
  if (raw.profiles.length > 200 || raw.labHistory.length > 200) {
    return { ok: false, error: "The backup file has too many records — nothing was changed." };
  }
  // Loop24-2: profiles canonicalise at import (NFD /
  // double-space names from a pre-canonical backup fold
  // instead of rejecting the whole file); duplicate checks
  // run on canonical ids, so NFC/NFD twin-id records are
  // duplicates, never two visually identical profiles.
  const profiles = raw.profiles.map(canonicalPatientProfile);
  if (profiles.some((p) => p === null)) {
    return { ok: false, error: "The backup file's profiles are invalid — nothing was changed." };
  }
  if (new Set(profiles.map((x) => x!.id)).size !== profiles.length ||
      new Set(raw.labHistory.map((x: any) => x?.id)).size !== raw.labHistory.length) {
    return { ok: false, error: "The backup file contains duplicate records — nothing was changed." };
  }
  if (!raw.labHistory.every(validLabEntry)) {
    return { ok: false, error: "The backup file's lab history is invalid — nothing was changed." };
  }
  return {
    ok: true,
    profiles: profiles as BackupProfile[],
    labHistory: raw.labHistory as BackupLabEntry[],
  };
}

// ─── Import staging / Undo-Redo safety (loop10 W3/M1/m4) ────────────────────

/** Generation gate for import staging: only the LATEST staging may
 *  land; a slow earlier file/paste read can never silently replace
 *  the import under review, and editing the paste invalidates it. */
export class BackupStageGate {
  private gen = 0;
  begin(): number { return ++this.gen; }
  invalidate(): void { this.gen++; }
  isCurrent(token: number): boolean { return token === this.gen; }
  /** Token of the staging/confirm currently in flight (loop11 W2):
   *  a paste edit in ANY phase invalidates it, and confirm checks
   *  it before writing — an edit mid-confirm can never import text
   *  the user no longer sees. */
  currentToken(): number { return this.gen; }
}

export interface BackupSnapshotData {
  profiles: BackupProfile[];
  history: BackupLabEntry[];
}

/** Undo snapshot must be read WHOLE or the import is refused
 *  (loop10 W3): a parse/load failure must never become an empty
 *  snapshot whose Undo empties the device. Profiles are kept
 *  verbatim (even entries import-validation would reject — Undo
 *  restores what was there), but a non-list is a failed read. */
export function backupSnapshotProblem(
  profilesRaw: unknown,
  historyLoadFailed: boolean,
): string | null {
  if (!Array.isArray(profilesRaw))
    return "saved patient profiles could not be read whole";
  if (historyLoadFailed)
    return "lab history could not be read whole";
  return null;
}

const entryKey = (e: { id: string }): string => e.id;
const sameEntry = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

export interface RestoreMerge<T extends { id: string }> {
  entries: T[];
  /** post-baseline additions/edits kept, never overwritten */
  keptAdditions: number;
  /** post-baseline deletions kept — never resurrected (loop11 W4) */
  keptDeletions: number;
  problem: string | null;
}

const duplicateIds = <T extends { id: string }>(list: T[]): boolean =>
  new Set(list.map((e) => e?.id)).size !== list.length;

/** Entry-shape gate for the merge (loop12 W2): every entry in every
 *  list must be an object with a non-empty STRING id. Verbatim
 *  snapshots may hold incomplete records (Undo restores what was
 *  there), but a null/string/numeric-id entry can neither be keyed
 *  nor written back — it refuses by name instead of throwing in
 *  entryKey or passing through as an "addition". */
const malformedEntryList = (list: unknown): boolean =>
  !Array.isArray(list) ||
  list.some(
    (e) =>
      !isRecord(e) ||
      typeof (e as { id?: unknown }).id !== "string" ||
      (e as { id: string }).id.length === 0,
  );

/**
 * Restore `target` without overwriting work added/edited after
 * `baseline` was put in place (loop10 W3): current entries whose id
 * is absent from baseline (additions) or whose content differs from
 * baseline (edits) survive the Undo/Redo and are counted for the
 * confirm card. Over-cap merges refuse instead of truncating.
 */
export function mergeRestoreAdditions<T extends { id: string }>(
  target: T[], baseline: T[], current: T[], cap: number,
): RestoreMerge<T> {
  // loop12 W2: malformed entries (null, a bare string, a numeric id —
  // corrupt/legacy/other-version records) refuse BEFORE any keying:
  // the merge must never throw on them, and must never write them
  // back as additions its own export would reject.
  const malformedIn =
    malformedEntryList(target) ? "the data to restore"
    : malformedEntryList(baseline) ? "the previously restored data"
    : malformedEntryList(current) ? "the data currently on this device"
    : null;
  if (malformedIn)
    return {
      entries: [], keptAdditions: 0, keptDeletions: 0,
      problem: `malformed records were found in ${malformedIn} (a record is missing or its id is not text), so restoring was refused rather than writing damaged data back`,
    };
  // loop11 W4: duplicate ids (possible in the verbatim profile
  // snapshot) refuse BEFORE writing — Undo must never write data its
  // own export then rejects.
  if (duplicateIds(target) || duplicateIds(baseline) || duplicateIds(current))
    return {
      entries: [], keptAdditions: 0, keptDeletions: 0,
      problem: "duplicate records were found in the data to restore or on this device, so restoring could write duplicates",
    };
  const baselineById = new Map(baseline.map((e) => [entryKey(e), e]));
  const currentIds = new Set(current.map(entryKey));
  const additions = current.filter((e) => {
    const base = baselineById.get(entryKey(e));
    return !base || !sameEntry(base, e);
  });
  const additionIds = new Set(additions.map(entryKey));
  // loop11 W4: baseline-present / current-absent = a deliberate
  // post-import deletion. It stays deleted — Undo/Redo must never
  // resurrect it from the target snapshot.
  const deletedIds = new Set(
    baseline.filter((e) => !currentIds.has(entryKey(e))).map(entryKey));
  // loop12 M1: count EVERY kept deletion, including records absent
  // from the target (e.g. an imported record deliberately deleted
  // after import) — the confirm card/result must not claim "nothing
  // extra will be kept" while a deletion is in fact being kept.
  const keptDeletions = deletedIds.size;
  const entries = [
    ...target.filter((e) => !additionIds.has(entryKey(e)) && !deletedIds.has(entryKey(e))),
    ...additions,
  ];
  if (duplicateIds(entries))
    return {
      entries: [], keptAdditions: additions.length, keptDeletions,
      problem: "restoring would write duplicate records",
    };
  if (entries.length > cap)
    return {
      entries: [], keptAdditions: additions.length, keptDeletions,
      problem: `restoring would exceed the ${cap}-record limit once ${additions.length} later addition(s) are kept`,
    };
  return { entries, keptAdditions: additions.length, keptDeletions, problem: null };
}

/** Why Undo after an import would refuse, known BEFORE the
 *  import replaces anything (loop28-2 m-b27): the snapshot is
 *  the restore target, so simulate that restore now —
 *  malformed/duplicate snapshot records, or a deduped snapshot
 *  over the restore cap (e.g. 250 different stored profiles),
 *  can never be restored, and no deletion after the import
 *  changes that (the target alone is already un-restorable).
 *  The import confirm must warn "permanent, NO Undo" up front
 *  instead of promising Undo and refusing later. Null = Undo
 *  can restore this snapshot (later additions may still push
 *  a restore over the cap; that refusal is advised truthfully
 *  by restoreRefusalAdvice). */
export function backupSnapshotUndoProblem(
  profilesRaw: unknown, historyRaw: unknown, cap = 200,
): string | null {
  if (!Array.isArray(profilesRaw))
    return "the stored patient-profile data is damaged and could not be read as a list, so it cannot be snapshotted for restore";
  if (!Array.isArray(historyRaw))
    return "lab history could not be read whole, so it cannot be snapshotted for restore";
  const profiles = dedupRestoreProfiles(profilesRaw as BackupProfile[], cap);
  const malformedProfiles = profiles.filter((x) =>
    !isRecord(x) || typeof x.id !== "string" || x.id.length === 0).length;
  if (malformedProfiles > 0)
    return `${malformedProfiles} current stored profile record(s) are malformed (a record is missing or its id is not text) and cannot be restored by Undo`;
  if (duplicateIds(profiles))
    return "duplicate records among the current stored profiles cannot be restored by Undo";
  if (profiles.length > cap)
    return `there are ${profiles.length} different current stored profile records, over the ${cap}-record restore limit, so restoring them would exceed that limit`;
  const history = historyRaw as BackupLabEntry[];
  if (malformedEntryList(history))
    return "malformed records in the current lab history cannot be restored by Undo";
  if (duplicateIds(history))
    return "duplicate records in the current lab history cannot be restored by Undo";
  if (history.length > cap)
    return `there are ${history.length} current lab records, over the ${cap}-record restore limit, so restoring them would exceed that limit`;
  return null;
}

/** Truthful next-step advice for a refused Undo/Redo
 *  (loop28-2 m-b27): the old blanket "remove the
 *  extra/duplicate records first, then try again" was false
 *  for a 250-record snapshot — deleting every current record
 *  still left a 249-record target over the cap. Advice is
 *  computed from the actual lists: malformed/duplicate
 *  records are not shown as deletable profiles, so no shown
 *  deletion fixes them; a cap refusal is fixable by deletion
 *  only when deleting current records can actually bring the
 *  merged restore within the cap, and then by how many. */
export function restoreRefusalAdvice<T extends { id: string }>(
  target: T[], baseline: T[], current: T[], cap: number,
  merged: RestoreMerge<T>, label: string,
): string {
  if (!merged.problem) return "";
  if (malformedEntryList(target) || malformedEntryList(baseline) ||
      malformedEntryList(current) ||
      duplicateIds(target) || duplicateIds(baseline) || duplicateIds(current))
    return `Deleting shown ${label} will not fix this — the malformed/duplicate records are in stored data that is not shown as deletable ${label}, so this restore cannot be completed.`;
  const baselineById = new Map(baseline.map((e) => [entryKey(e), e]));
  const currentIds = new Set(current.map(entryKey));
  const additions = current.filter((e) => {
    const base = baselineById.get(entryKey(e));
    return !base || !sameEntry(base, e);
  });
  const additionIds = new Set(additions.map(entryKey));
  const deletedIds = new Set(
    baseline.filter((e) => !currentIds.has(entryKey(e))).map(entryKey));
  const wouldBe = target.filter(
    (e) => !additionIds.has(entryKey(e)) && !deletedIds.has(entryKey(e)),
  ).length + additions.length;
  if (wouldBe <= cap)
    return `Deleting shown ${label} will not fix this, so this restore cannot be completed.`;
  // Fewest records any deletion of current data could leave:
  // delete everything current and every baseline record stays
  // deleted, so only target records outside the baseline land.
  const baselineIds = new Set(baseline.map(entryKey));
  const fewestPossible = target.filter(
    (e) => !baselineIds.has(entryKey(e))).length;
  if (fewestPossible > cap)
    return `Deleting current ${label} cannot fix this: even deleting all of them would still restore ${fewestPossible} records, over the ${cap}-record limit, so this restore cannot be completed.`;
  // Loop29-2 m-a28: name only deletions that actually shrink
  // the merged restore. Deleting an edited previous-import/
  // restore record shrinks it by one (its target copy stays
  // deleted), as does deleting an addition whose id is not
  // in the restore target; deleting a pure addition whose
  // id IS in the target merely lets the target copy back
  // in, and deleting an unchanged previous-import/restore
  // record outside the target changes nothing — the old
  // wording sent users to permanently delete exactly those.
  const needed = wouldBe - cap;
  const targetIds = new Set(target.map(entryKey));
  const helpfulAdditions = additions.filter(
    (e) => baselineById.has(entryKey(e)) || !targetIds.has(entryKey(e)));
  if (helpfulAdditions.length >= needed)
    return `Deleting at least ${needed} current ${label} that were added/edited since and are not also in the data being restored could bring the restore within the ${cap}-record limit — then try again.`;
  const fromPrevious = needed - helpfulAdditions.length;
  return `Deleting at least ${needed} current ${label} could bring the restore within the ${cap}-record limit — then try again.${helpfulAdditions.length > 0 ? ` Delete the ${helpfulAdditions.length} added/edited since that are not also in the data being restored first, plus` : " Delete"} at least ${fromPrevious} current ${label} that came from the previous import/restore and are also in the data being restored; deleting a previous-import/restore record that is not in the restored data will not shrink the restore.`;
}

/** Fingerprint of the current device data a confirm card described:
 *  if it changes before Replace/Undo/Redo executes, the confirm is
 *  stale and must be re-shown with fresh counts (loop10 M1/W3). */
export function backupDataFingerprint(
  profiles: unknown, history: unknown,
): string {
  return JSON.stringify([profiles, history]);
}
