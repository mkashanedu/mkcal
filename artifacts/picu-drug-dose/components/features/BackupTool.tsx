/**
 * Data Backup — export / import of the on-device data (saved patient
 * profiles + Lab Scan history) as one JSON file (lib/backup.ts).
 *
 * Export is created on the device and leaves only through the user's
 * own share sheet / file download; import reads a file or pasted text
 * the user supplies and validates it strictly before changing anything.
 * Nothing is uploaded anywhere.
 */
import React, { useRef, useState } from "react";
import { Platform, Share, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { CCard, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { useWeight } from "@/context/WeightContext";
import { BACKUP_WARNING, BackupStageGate, appendDeferredRefusals, backupDataFingerprint, backupExportProblem, backupExportProfiles, backupSnapshotProblem, backupSnapshotUndoProblem, buildBackup, dedupRestoreProfiles, mergeRestoreAdditions, parseBackup, queueDeferredRefusal, restoreRefusalAdvice, serializeBackup, type BackupLabEntry, type BackupProfile } from "@/lib/backup";
import { loadHistoryResult, replaceHistoryAndRun, runHistoryWriteExclusive, sanitizeHistoryEntry, type LabHistoryEntry } from "@/lib/labStore";

const ACCENT = "#64748B";
const PROFILES_KEY = "picu_profiles_v1";

/** Web: pick a .json file and hand its text back. Mirrors the Lab Scan photo picker. */
function pickBackupFile(
  onText: (text: string) => void,
  onError?: () => void,
  onCancel?: () => void,
): boolean {
  if (Platform.OS !== "web" || typeof document === "undefined") return false;
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json,application/json";
  input.onchange = () => {
    const file = input.files && input.files[0];
    if (!file) { onCancel?.(); return; }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") onText(reader.result);
      else onError?.();
    };
    reader.onerror = () => onError?.();
    reader.readAsText(file);
  };
  if (input.addEventListener) input.addEventListener("cancel", () => onCancel?.());
  input.click();
  return true;
}

interface SnapshotData {
  profiles: BackupProfile[];
  history: LabHistoryEntry[];
}
interface RestoreState {
  kind: "undo" | "redo";
  /** data this restore puts back */
  target: SnapshotData;
  /** data the previous step put in place (additions are vs this) */
  baseline: SnapshotData;
  confirm: {
    mergedProfiles: BackupProfile[];
    mergedHistory: LabHistoryEntry[];
    keptProfileAdditions: number;
    keptHistoryAdditions: number;
    keptProfileDeletions: number;
    keptHistoryDeletions: number;
    currentProfiles: number;
    currentHistory: number;
    fingerprint: string;
  } | null;
}

export function BackupTool({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const { reloadProfiles, beginProfileDataReplace } = useWeight();
  const [pasteText, setPasteText] = useState("");
  const [message, setMessage] = useState("");
  // loop9 W5 + loop10 M1: import is staged + confirmed with counts,
  // generation-bound (latest staging only), invalidated by paste
  // edits, counts re-read at confirm (null = could not be read).
  const [pendingImport, setPendingImport] = useState<{
    // loop13 m3: where the staged import came from, so a paste edit
    // cancelling a FILE staging says re-choose the file, not
    // "tap Review import to stage the current text".
    source: "file" | "paste";
    profiles: BackupProfile[]; labHistory: BackupLabEntry[];
    cleanHistory: LabHistoryEntry[];
    currentProfiles: number | null; currentHistory: number | null;
    fingerprint: string;
    // Loop28-2 m-b27/m-a27: known BEFORE Replace whether Undo
    // could restore the current data. Non-null = importing is
    // a permanent replace with NO Undo (damaged/malformed/
    // over-cap current records) and the card must say so;
    // blockedReason non-null = import will refuse outright
    // (current data unreadable, not merely damaged).
    undoProblem: string | null;
    blockedReason: string | null;
  } | null>(null);
  // loop10 W3: Undo/Redo are confirmed with counts and never
  // overwrite additions/edits made after the import/undo.
  const [restore, setRestore] = useState<RestoreState | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const pickBusyRef = useRef(false);
  const stageGateRef = useRef(new BackupStageGate());
  const beginBusy = (): boolean => {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    return true;
  };
  // loop12 M4 + loop13 m1: refusals issued while another action
  // runs (file callback during confirm) must survive that action's
  // completion message — they are deferred in a QUEUE and all
  // appended when the running action ends, never silently
  // overwritten by its success message or by each other.
  const deferredRefusalsRef = useRef<string[]>([]);
  const noteRefusal = (msg: string) => {
    deferredRefusalsRef.current =
      queueDeferredRefusal(deferredRefusalsRef.current, msg);
    setMessage(msg);
  };
  const endBusy = () => {
    busyRef.current = false;
    setBusy(false);
    const refusals = deferredRefusalsRef.current;
    if (refusals.length > 0) {
      deferredRefusalsRef.current = [];
      setMessage((prev) => appendDeferredRefusals(prev, refusals));
    }
  };
  /** loop13 m3: accurate cancellation wording for the staged source. */
  const stagingCancelledMsg = (source: "file" | "paste", when: string): string =>
    source === "file"
      ? `Staged import cancelled because the pasted text changed${when ? ` ${when}` : ""} — the staged import came from a chosen FILE and is no longer staged; choose the file again to stage it. Nothing was changed.`
      : `Staged import cancelled because the pasted text changed${when ? ` ${when}` : ""} — nothing was changed. Tap Review import to stage the current text.`;

  /** Read current device data whole; counts are null (never a lying
   *  0) when a store cannot be read. Loop28-2 m-a27: damaged
   *  stored bytes (present but unparseable/non-list) are
   *  distinguished from an unreadable store (the read itself
   *  failed) — damaged data can be explicitly, permanently
   *  replaced with no Undo; unreadable data blocks the import
   *  because what would be replaced is unknown. The
   *  fingerprint carries the exact damaged bytes, so a
   *  different damaged payload can never ride a stale confirm. */
  const readCurrent = async (): Promise<{
    profilesRaw: unknown;
    profilesState: "ok" | "damaged" | "unreadable";
    currentProfiles: number | null;
    history: LabHistoryEntry[];
    currentHistory: number | null;
    historyLoadFailed: boolean;
    fingerprint: string;
    undoProblem: string | null;
    blockedReason: string | null;
  }> => {
    let profilesRaw: unknown = null;
    let profilesState: "ok" | "damaged" | "unreadable" = "unreadable";
    let currentProfiles: number | null = null;
    let fingerprintProfiles: unknown = "unreadable";
    try {
      const raw = await AsyncStorage.getItem(PROFILES_KEY);
      let parsed: unknown = [];
      let parseOk = true;
      if (raw) {
        try { parsed = JSON.parse(raw); } catch { parseOk = false; }
      }
      if (!parseOk || !Array.isArray(parsed)) {
        profilesState = "damaged";
        profilesRaw = null;
        fingerprintProfiles = `damaged:${raw ?? ""}`;
      } else {
        profilesState = "ok";
        profilesRaw = parsed;
        fingerprintProfiles = parsed;
        // Loop26-2 m-a25: counts describe the deduped roster the
        // user sees (pre-fix twins count once). Loop27-2 m-c26:
        // when the roster cannot be represented whole
        // (invalid/over-cap/window-drop), count the distinct
        // stored records instead of raw bytes — unique profiles
        // including ones outside the visible roster, plus
        // invalid records verbatim — so the import confirm
        // never understates what Replace would remove.
        const exportable = backupExportProfiles(profilesRaw);
        currentProfiles = "profiles" in exportable ? exportable.profiles.length
          : dedupRestoreProfiles(profilesRaw as BackupProfile[]).length;
      }
    } catch {
      profilesState = "unreadable";
      profilesRaw = null;
      currentProfiles = null;
      fingerprintProfiles = "unreadable";
    }
    const hist = await loadHistoryResult().catch(() => null);
    const historyLoadFailed = !hist || hist.loadFailed;
    const history = hist && !hist.loadFailed ? hist.items : [];
    const blockedReason = profilesState === "unreadable"
      ? "the current stored profiles could not be read from this device, so what importing would replace is unknown"
      : historyLoadFailed
        ? "the current lab history could not be read whole from this device, so what importing would replace is unknown"
        : null;
    return {
      profilesRaw, profilesState, currentProfiles, history,
      currentHistory: historyLoadFailed ? null : history.length,
      historyLoadFailed,
      fingerprint: backupDataFingerprint(
        fingerprintProfiles, historyLoadFailed ? null : history),
      undoProblem: blockedReason ? null
        : backupSnapshotUndoProblem(profilesRaw, history),
      blockedReason,
    };
  };

  const doExport = async () => {
    if (!beginBusy()) return;
    setMessage("");
    try {
      // loop10 m4: profiles + history are read as ONE snapshot
      // inside the history serial queue, and profiles are re-read
      // to prove they did not change mid-export — file and count
      // message always describe the same snapshot.
      const snap = await runHistoryWriteExclusive(async () => {
        const raw1 = await AsyncStorage.getItem(PROFILES_KEY);
        const hist = await loadHistoryResult();
        const raw2 = await AsyncStorage.getItem(PROFILES_KEY);
        return { raw1, raw2, hist };
      });
      if (snap.raw1 !== snap.raw2) {
        setMessage("⚠ Backup NOT created: patient profiles changed while the backup was being read, so it would mix two snapshots. Nothing was downloaded — tap Export again.");
        return;
      }
      // Loop27-2 m-b26: corrupt stored bytes refuse truthfully
      // here, not as a generic "try again" from the catch —
      // retrying cannot fix damaged data, and it is left
      // untouched so nothing is silently lost.
      let profilesRaw: unknown;
      try {
        profilesRaw = snap.raw1 ? JSON.parse(snap.raw1) : [];
      } catch { profilesRaw = null; }
      if (!Array.isArray(profilesRaw)) {
        const damaged = backupExportProfiles(profilesRaw);
        setMessage(`⚠ Backup NOT created: ${"problem" in damaged ? damaged.problem : "the stored patient-profile data is damaged"}. Nothing was downloaded.`);
        return;
      }
      // Loop26-2 m-a25: export the canonical deduped roster
      // (the roster the profile list shows), not the raw
      // stored bytes — pre-fix twins / exact duplicates / NFD
      // ids no longer block Export until a save/delete heals
      // storage. Invalid or over-cap rosters still refuse
      // whole with the specific reason; nothing is omitted
      // silently.
      const exportable = backupExportProfiles(profilesRaw);
      if ("problem" in exportable) {
        setMessage(`⚠ Backup NOT created: ${exportable.problem}. Nothing was downloaded.`);
        return;
      }
      const profiles = exportable.profiles;
      const hist = snap.hist;
      if (hist.loadFailed) {
        setMessage("⚠ Backup NOT created: Lab Scan history could not be read from this device, so a backup would be silently incomplete. Nothing was downloaded — check device storage and try again.");
        return;
      }
      if (hist.dropped > 0) {
        setMessage(`⚠ Backup NOT created: ${hist.dropped} stored lab record(s) are unreadable and would be missing from the backup. Nothing was downloaded — open Lab Scan history to see the storage warning first.`);
        return;
      }
      const history = hist.items;
      const problem = backupExportProblem(profiles, history);
      if (problem) {
        setMessage(`⚠ Backup NOT created: ${problem}. Nothing was downloaded.`);
        return;
      }
      const text = serializeBackup(
        buildBackup(profiles, history as unknown as BackupLabEntry[], new Date().toISOString()),
      );
      if (!parseBackup(text).ok) {
        setMessage("⚠ Backup NOT created: the generated file failed the app's own import validation, so it would not restore. Nothing was downloaded.");
        return;
      }
      if (Platform.OS === "web" && typeof document !== "undefined") {
        const blob = new Blob([text], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "peadscal-backup.json";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        // loop12 m3: a web download cannot be verified from here —
        // a blocked/ignored download must not report as saved.
        setMessage(`Backup download started (${profiles.length} patient profiles, ${history.length} lab records) — check your downloads to confirm the browser actually saved peadscal-backup.json; the app cannot verify a web download. If it is not there, tap Export Backup again.`);
      } else {
        const shared = await Share.share({ message: text, title: "PeadsCal Backup" });
        // loop11 m4: a dismissed share sheet saved nothing — never
        // report the backup as ready/saved.
        if (shared.action === Share.dismissedAction)
          setMessage("⚠ The share sheet was dismissed, so the backup was NOT saved or sent anywhere. Tap Export Backup again and save it from the share sheet.");
        else
          setMessage(`Backup is ready (${profiles.length} patient profiles, ${history.length} lab records) — save it wherever you like from the share sheet.`);
      }
    } catch {
      setMessage("The backup could not be created — please try again.");
    } finally {
      endBusy();
    }
  };

  /** Stage an import: validate fully, show counts, change NOTHING
   *  until Replace. Generation-bound + busy-locked (loop10 M1). */
  const stageImport = async (text: string, source: "file" | "paste" = "paste") => {
    // loop11 W2: busy lock BEFORE the generation token — a file
    // callback landing during another staging must not bump the
    // generation and silently kill the in-flight staging.
    if (!beginBusy()) {
      // loop12 M4: deferred — the running action's completion
      // message must not overwrite this refusal.
      noteRefusal("⚠ Another backup action was still running, so this import was NOT staged. Wait for it to finish, then review the import again — nothing was changed.");
      return;
    }
    const token = stageGateRef.current.begin();
    try {
      const parsed = parseBackup(text);
      if (!parsed.ok) { setMessage(parsed.error); return; }
      // FULL history validation BEFORE any write.
      const cleanHistory = parsed.labHistory.map((e) => sanitizeHistoryEntry(e));
      if (cleanHistory.some((e) => e === null)) {
        setMessage("The backup file's lab history contains invalid records — nothing was changed (profiles and history are both untouched).");
        return;
      }
      if (new Set(cleanHistory.map((e) => e!.id)).size !== cleanHistory.length) {
        setMessage("The backup file contains duplicate lab records — nothing was changed. This is a file problem, not a storage failure.");
        return;
      }
      const current = await readCurrent();
      if (!stageGateRef.current.isCurrent(token)) {
        // loop12 M4: superseded staging (paste edited mid-review)
        // must say so — no staged card and no explanation reads as
        // a silent failure.
        setPendingImport(null);
        setMessage(stagingCancelledMsg(source, "while it was being reviewed"));
        return;
      }
      const replaced = pendingImport !== null;
      setPendingImport({
        source,
        profiles: parsed.profiles,
        labHistory: parsed.labHistory,
        cleanHistory: cleanHistory as LabHistoryEntry[],
        currentProfiles: current.currentProfiles,
        currentHistory: current.currentHistory,
        fingerprint: current.fingerprint,
        undoProblem: current.undoProblem,
        blockedReason: current.blockedReason,
      });
      setMessage(replaced
        ? "The previously staged import was replaced by this one — review the counts below before replacing. Nothing has been changed yet."
        : "");
    } catch {
      // loop12 W2/M4: staging failure is user-visible, never silent.
      setMessage("⚠ This import could NOT be staged — nothing was changed. Check device storage, then review the import again.");
    } finally {
      endBusy();
    }
  };

  const confirmImport = async () => {
    const pending = pendingImport;
    if (!pending || !beginBusy()) return;
    // loop11 W2: paste edits in ANY phase invalidate this token; an
    // edit mid-confirm aborts before any write.
    const token = stageGateRef.current.currentToken();
    // Loop29-2 m-b28: hold the whole-roster replace mutex
    // for the whole confirm, so damaged-data removal in the
    // Patients list cannot write over this import (or be
    // written over by it) mid-flight.
    let releaseReplace: (() => void) | null = null;
    try {
      releaseReplace = beginProfileDataReplace();
      if (!releaseReplace) {
        setMessage("⚠ Import NOT done — nothing was changed: damaged profile data removal (or another profile-data replace) is in progress. Wait for it to finish, then tap Replace again — the counts will be re-checked.");
        return;
      }
      // loop10 M1: counts/data are re-read at confirm; if they
      // changed since staging, re-show the card — never import
      // under stale counts.
      const current = await readCurrent();
      if (!stageGateRef.current.isCurrent(token)) {
        setPendingImport(null);
        setMessage(stagingCancelledMsg(pending.source, "before importing"));
        return;
      }
      if (current.fingerprint !== pending.fingerprint) {
        setPendingImport({
          ...pending,
          currentProfiles: current.currentProfiles,
          currentHistory: current.currentHistory,
          fingerprint: current.fingerprint,
          undoProblem: current.undoProblem,
          blockedReason: current.blockedReason,
        });
        setMessage("⚠ The data on this device changed since this import was staged, so the counts below were refreshed — review them and tap Replace again. Nothing has been changed yet.");
        return;
      }
      // loop10 W3 + loop28-2 m-a27: the Undo snapshot is taken
      // inside the history queue, immediately before the
      // write. An UNREADABLE store still BLOCKS the import
      // (what would be replaced is unknown). Known damaged /
      // malformed / over-cap current records — warned on the
      // confirm card as permanent with NO Undo — proceed
      // without a snapshot: that confirmed replace is the
      // in-app recovery path, never a silent one.
      let snapshot: SnapshotData | null = null;
      let undoProblem: string | null = pending.undoProblem;
      let snapshotProblem: string | null = null;
      let changedInQueue = false;
      let pasteChangedInQueue = false;
      let profilesFailed = false;
      const res = await replaceHistoryAndRun(
        pending.cleanHistory,
        async () => {
          try {
            await AsyncStorage.setItem(PROFILES_KEY, JSON.stringify(pending.profiles));
          } catch (e) { profilesFailed = true; throw e; }
        },
        {
          beforeReplace: async ({ history }) => {
            if (!stageGateRef.current.isCurrent(token)) {
              pasteChangedInQueue = true;
              return false;
            }
            let profilesRaw: unknown = null;
            let fingerprintProfiles: unknown = "unreadable";
            try {
              const raw = await AsyncStorage.getItem(PROFILES_KEY);
              let parsed: unknown = [];
              let parseOk = true;
              if (raw) {
                try { parsed = JSON.parse(raw); } catch { parseOk = false; }
              }
              if (!parseOk || !Array.isArray(parsed)) {
                profilesRaw = null;
                fingerprintProfiles = `damaged:${raw ?? ""}`;
              } else {
                profilesRaw = parsed;
                fingerprintProfiles = parsed;
              }
            } catch {
              // The read itself failed: unknown data blocks.
              snapshotProblem = "saved patient profiles could not be read whole";
              return false;
            }
            if (backupDataFingerprint(fingerprintProfiles, history) !== pending.fingerprint) {
              changedInQueue = true;
              return false;
            }
            // Fingerprint match proves this is exactly the
            // data the confirm card described, including its
            // Undo warning; re-derive the snapshot decision
            // from it rather than trusting the staged copy.
            undoProblem = backupSnapshotUndoProblem(profilesRaw, history);
            snapshot = undoProblem ? null : {
              profiles: profilesRaw as BackupProfile[],
              history,
            };
            return true;
          },
        },
      );
      if (!res.ok) {
        if (res.stage === "snapshot" && pasteChangedInQueue) {
          setPendingImport(null);
          setMessage(stagingCancelledMsg(pending.source, "just before importing"));
        }
        else if (res.stage === "snapshot" && snapshotProblem)
          setMessage(`⚠ Import BLOCKED — nothing was changed: ${snapshotProblem}, so what importing would replace is unknown. Check device storage, then review the import again.`);
        else if (res.stage === "snapshot" && changedInQueue) {
          const fresh = await readCurrent();
          setPendingImport({
            ...pending,
            currentProfiles: fresh.currentProfiles,
            currentHistory: fresh.currentHistory,
            fingerprint: fresh.fingerprint,
            undoProblem: fresh.undoProblem,
            blockedReason: fresh.blockedReason,
          });
          setMessage("⚠ The data on this device changed just before importing, so nothing was changed and the counts below were refreshed — review them and tap Replace again.");
        }
        else if (res.stage === "duplicate")
          setMessage("The backup file contains duplicate lab records — nothing was changed. This is a file problem, not a storage failure.");
        else if (res.stage === "invalid")
          setMessage("The backup file's lab history is invalid — nothing was changed.");
        else if (profilesFailed && res.rolledBack)
          setMessage("Patient profiles could NOT be restored (device storage failed) — the lab history restore was rolled back; nothing was changed.");
        else if (profilesFailed && !res.rolledBack)
          setMessage("⚠ Patient profiles could NOT be restored AND the lab-history rollback also failed (device storage) — lab history may already be the imported one while profiles are unchanged. Check Lab Scan history before relying on either; free up storage and import again.");
        else
          setMessage("Lab history could NOT be restored (device storage failed) — nothing was changed; profiles were not touched.");
        return;
      }
      // Loop28-2 m-b27: offer Undo only when it can actually
      // restore the snapshot; a known-unrestorable snapshot
      // (damaged/malformed/over-cap) gets no dead Undo button
      // and the result says so, as the confirm card warned.
      setRestore(snapshot ? {
        kind: "undo",
        target: snapshot,
        baseline: { profiles: pending.profiles, history: pending.cleanHistory },
        confirm: null,
      } : null);
      setPendingImport(null);
      // Loop30-2 m-b29: hold the replace mutex (finally
      // below) until the reload read settles — releasing it
      // over a still-pre-import session roster let damaged-
      // data removal resurrect the replaced profiles, and a
      // failed read-back diverged silently. Report that
      // failure truthfully instead of claiming the list is
      // back.
      const reload = await reloadProfiles();
      // Loop31-2 m-b30: a profile saved/deleted while this
      // confirm was in flight is deferred, so it no longer
      // aborts the import on fingerprint mismatch — the
      // reload merges/filters it on top of the backup. The
      // success count is therefore the LANDED roster size,
      // with the racing change named, never the staged
      // backup count stated as the total.
      const racingNote =
        `${reload.racingSaved > 0 ? ` ${reload.racingSaved} profile(s) saved on this device were kept alongside the backup.` : ""}` +
        `${reload.racingDeleted > 0 ? ` ${reload.racingDeleted} profile(s) deleted on this device stayed deleted.` : ""}`;
      setMessage(reload.landed
        ? `Backup restored ✓ — ${reload.profileCount !== null ? `the Patients list now has ${reload.profileCount} patient profiles` : "the Patients list was updated by a newer profile restore"} (the backup contained ${pending.profiles.length} patient profiles and ${pending.labHistory.length} lab records).${racingNote}${res.preservedDroppedRaw > 0 ? ` ${res.preservedDroppedRaw} unreadable stored record(s) were preserved (they expire after 30 days, or delete them via Lab Scan's purge).` : ""} ${snapshot ? "Undo is available below until you leave this screen, unless records added afterwards make restoring exceed the 200-record limit." : `Undo is NOT available for this import because ${undoProblem ?? "the previous data could not be snapshotted for restore"} — the previous profiles and readable lab history cannot be restored from this screen.`}`
        : `⚠ Backup written to storage ✓ — ${pending.profiles.length} patient profiles and ${pending.labHistory.length} lab records replaced the previous data, but the profiles could not be read back yet, so the Patients list may still show the previous profiles. Tap Retry reading stored profiles in the Patients list (drawer) before relying on that list.${reload.racingSaved + reload.racingDeleted > 0 ? " A profile change made on this device is kept in this session and will be applied when that retry lands." : ""}${snapshot ? " Undo is available below until you leave this screen, unless records added afterwards make restoring exceed the 200-record limit." : ` Undo is NOT available for this import because ${undoProblem ?? "the previous data could not be snapshotted for restore"} — the previous profiles and readable lab history cannot be restored from this screen.`}`);
      setPasteText("");
    } catch {
      setMessage("Something went wrong during restore — check profiles and Lab Scan history before relying on them, then try again.");
    } finally {
      releaseReplace?.();
      endBusy();
    }
  };

  /** Stage Undo/Redo confirm with fresh counts + kept additions. */
  const requestRestore = async () => {
    const state = restore;
    if (!state || !beginBusy()) return;
    try {
      const current = await readCurrent();
      const problem = backupSnapshotProblem(
        current.profilesRaw, current.historyLoadFailed);
      if (problem) {
        setMessage(current.profilesState === "damaged"
          ? `⚠ ${state.kind === "undo" ? "Undo" : "Redo"} NOT done — nothing was changed: the current stored profile data is damaged, so later additions could not be protected. Deleting shown profiles will not fix damaged stored data; remove the damaged data from the Patients list in the drawer, or import a backup (permanent replace, no Undo).`
          : `⚠ ${state.kind === "undo" ? "Undo" : "Redo"} NOT done — nothing was changed: current data could not be read whole (${problem}), so later additions could not be protected. Check device storage and try again.`);
        return;
      }
      // Loop26-2 m-a25: profile lists dedup canonical first-
      // wins before the merge — a verbatim pre-fix twin
      // snapshot (or twin current roster) must not refuse
      // Undo/Redo on duplicates the roster already folds.
      // History lists stay raw (duplicate lab records refuse).
      const currentProfiles = dedupRestoreProfiles(
        current.profilesRaw as BackupProfile[]);
      const mergedP = mergeRestoreAdditions(
        dedupRestoreProfiles(state.target.profiles),
        dedupRestoreProfiles(state.baseline.profiles),
        currentProfiles, 200);
      const mergedH = mergeRestoreAdditions(
        state.target.history, state.baseline.history, current.history, 200);
      const mergeProblem = mergedP.problem ?? mergedH.problem;
      if (mergeProblem) {
        // Loop28-2 m-b27: advice computed from the actual
        // lists — never the old blanket "remove the extra/
        // duplicate records", which no deletion could satisfy
        // for an over-cap/malformed snapshot target.
        const advice = mergedP.problem
          ? restoreRefusalAdvice(
              dedupRestoreProfiles(state.target.profiles),
              dedupRestoreProfiles(state.baseline.profiles),
              currentProfiles, 200, mergedP, "profiles")
          : restoreRefusalAdvice(
              state.target.history, state.baseline.history,
              current.history, 200, mergedH, "lab records");
        setMessage(`⚠ ${state.kind === "undo" ? "Undo" : "Redo"} NOT done — nothing was changed: ${mergeProblem}. ${advice}`);
        return;
      }
      setRestore({
        ...state,
        confirm: {
          mergedProfiles: mergedP.entries,
          mergedHistory: mergedH.entries,
          keptProfileAdditions: mergedP.keptAdditions,
          keptHistoryAdditions: mergedH.keptAdditions,
          keptProfileDeletions: mergedP.keptDeletions,
          keptHistoryDeletions: mergedH.keptDeletions,
          currentProfiles: currentProfiles.length,
          currentHistory: current.history.length,
          fingerprint: current.fingerprint,
        },
      });
      setMessage("");
    } catch {
      // loop12 W2: a malformed/corrupt current record (or any other
      // failure while checking) must surface — tapping Undo must
      // never silently do nothing.
      setMessage(`⚠ ${state.kind === "undo" ? "Undo" : "Redo"} NOT done — nothing was changed: the current data could not be checked safely (a stored record may be malformed). Check profiles and Lab Scan history, then try again.`);
    } finally {
      endBusy();
    }
  };

  const executeRestore = async () => {
    const state = restore;
    if (!state?.confirm || !beginBusy()) return;
    const confirm = state.confirm;
    // Loop29-2 m-b28: same whole-roster replace mutex as
    // confirmImport — removal must not land over Undo/Redo.
    let releaseReplace: (() => void) | null = null;
    try {
      releaseReplace = beginProfileDataReplace();
      if (!releaseReplace) {
        setMessage(`⚠ ${state.kind === "undo" ? "Undo" : "Redo"} NOT done — nothing was changed: damaged profile data removal (or another profile-data replace) is in progress. Wait for it to finish, then tap ${state.kind === "undo" ? "Undo" : "Redo"} again to review fresh counts.`);
        return;
      }
      let changedInQueue = false;
      const res = await replaceHistoryAndRun(
        confirm.mergedHistory,
        async () => {
          await AsyncStorage.setItem(
            PROFILES_KEY, JSON.stringify(confirm.mergedProfiles));
        },
        {
          beforeReplace: async ({ history }) => {
            let profilesRaw: unknown = null;
            try {
              const raw = await AsyncStorage.getItem(PROFILES_KEY);
              profilesRaw = raw ? JSON.parse(raw) : [];
            } catch { profilesRaw = null; }
            if (backupDataFingerprint(profilesRaw, history) !== confirm.fingerprint) {
              changedInQueue = true;
              return false;
            }
            return true;
          },
        },
      );
      if (!res.ok) {
        if (res.stage === "snapshot" && changedInQueue) {
          setRestore({ ...state, confirm: null });
          setMessage(`⚠ The data on this device changed just before ${state.kind === "undo" ? "Undo" : "Redo"}, so nothing was changed — tap ${state.kind === "undo" ? "Undo" : "Redo"} again to review fresh counts. Later additions are never overwritten.`);
        } else {
          setMessage(res.rolledBack
            ? `${state.kind === "undo" ? "Undo" : "Redo"} could NOT be completed (device storage failed) — the current data is still in place; nothing was half-restored.`
            : `⚠ ${state.kind === "undo" ? "Undo" : "Redo"} failed AND its rollback also failed (device storage) — check profiles and Lab Scan history before relying on either.`);
        }
        return;
      }
      const merged: SnapshotData = {
        profiles: confirm.mergedProfiles, history: confirm.mergedHistory,
      };
      setRestore({
        kind: state.kind === "undo" ? "redo" : "undo",
        target: state.baseline,
        baseline: merged,
        confirm: null,
      });
      // Loop30-2 m-b29: same mutex-until-reload-settles and
      // truthful read-back failure as confirmImport.
      const reload = await reloadProfiles();
      const kept = confirm.keptProfileAdditions + confirm.keptHistoryAdditions;
      const keptDel = confirm.keptProfileDeletions + confirm.keptHistoryDeletions;
      // Loop31-2 m-b30: the kept-additions/deletions note
      // above is computed from the pre-confirm snapshot; a
      // save/delete racing this execute is deferred and
      // merged/filtered by the reload on top of it, so name
      // it and state the landed profile count as well.
      const racingNote =
        `${reload.racingSaved > 0 ? ` ${reload.racingSaved} profile(s) saved on this device were kept alongside the restored profiles.` : ""}` +
        `${reload.racingDeleted > 0 ? ` ${reload.racingDeleted} profile(s) deleted on this device stayed deleted.` : ""}`;
      const keptNoteBase = `${kept > 0 ? ` ${kept} addition/edit(s) made since were kept, not overwritten.` : ""}${keptDel > 0 ? ` ${keptDel} deletion(s) made since were kept deleted, not restored.` : ""}`;
      const keptNote = `${keptNoteBase}${racingNote}`;
      const countNote = reload.profileCount !== null
        ? ` The Patients list now has ${reload.profileCount} patient profiles.`
        : "";
      setMessage(!reload.landed
        ? `⚠ ${state.kind === "undo" ? "Import undone" : "Import redone"} in storage ✓, but the profiles could not be read back yet, so the Patients list may still show the previous profiles. Tap Retry reading stored profiles in the Patients list (drawer) before relying on that list.${keptNoteBase}${reload.racingSaved + reload.racingDeleted > 0 ? " A profile change made on this device is kept in this session and will be applied when the retry lands." : ""} ${state.kind === "undo" ? "Redo" : "Undo"} is available below, unless records added afterwards make restoring exceed the 200-record limit.`
        : state.kind === "undo"
          ? `Import undone ✓ — the profiles and lab history from before the import are back.${countNote}${keptNote} Redo is available below, unless records added afterwards make restoring exceed the 200-record limit.`
          : `Import redone ✓ — the backup data is back.${countNote}${keptNote} Undo is available below, unless records added afterwards make restoring exceed the 200-record limit.`);
    } catch {
      setMessage(`${state.kind === "undo" ? "Undo" : "Redo"} could not be completed — check profiles and Lab Scan history before relying on them.`);
    } finally {
      releaseReplace?.();
      endBusy();
    }
  };

  const countText = (n: number | null): string =>
    n === null ? "an unknown number of (could not be read)" : String(n);

  return (
    <View style={{ gap: 12 }}>
      <View style={{ backgroundColor: "#F59E0B22", borderColor: "#F59E0B", borderWidth: 1, borderRadius: 12, padding: 12 }}>
        <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: isDark ? "#FCD34D" : "#92400E", lineHeight: Math.round(19 * ts) }}>
          {BACKUP_WARNING}
        </Text>
      </View>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Export — create a backup</CTitle>
        <Text style={{ fontSize: Math.round(13 * ts), color: p.tm, lineHeight: Math.round(19 * ts), marginBottom: 12 }}>
          Saved patient profiles and Lab Scan history are collected into one JSON file. The file is created only on this device — it is not uploaded anywhere.
        </Text>
        <TouchableOpacity
          onPress={doExport}
          disabled={busy}
          activeOpacity={0.8}
          style={{ backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, opacity: busy ? 0.6 : 1 }}
        >
          <Feather name="download" size={16} color="#FFF" />
          <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Export Backup</Text>
        </TouchableOpacity>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Import — restore a backup</CTitle>
        <Text style={{ fontSize: Math.round(13 * ts), color: p.tm, lineHeight: Math.round(19 * ts), marginBottom: 10 }}>
          Import replaces the current profiles and lab history with the backup's. The file is fully validated first — an invalid file changes nothing.
        </Text>
        {Platform.OS === "web" && (
          <TouchableOpacity
            onPress={() => {
              if (pickBusyRef.current) return;
              if (busyRef.current) {
                noteRefusal("⚠ Another backup action is still running, so the file picker was NOT opened and no import was staged — wait for it to finish, then choose the file again.");
                return;
              }
              pickBusyRef.current = true;
              const settle = () => { pickBusyRef.current = false; };
              const started = pickBackupFile(
                (t) => { settle(); void stageImport(t, "file"); },
                () => {
                  settle();
                  // loop12 M4: a read failure landing during another
                  // action is deferred, not overwritten by it.
                  if (busyRef.current)
                    noteRefusal("⚠ That backup file could not be read and was NOT staged — nothing was changed.");
                  else
                    setMessage("That backup file could not be read — nothing was changed.");
                },
                settle,
              );
              if (!started) settle();
            }}
            activeOpacity={0.8}
            style={{ borderColor: p.border, borderWidth: 1.5, borderRadius: 12, paddingVertical: 12, alignItems: "center", marginBottom: 10 }}
          >
            <Text style={{ color: p.tp, fontWeight: "800", fontSize: Math.round(13.5 * ts) }}>Choose the backup file</Text>
          </TouchableOpacity>
        )}
        <TextInput
          value={pasteText}
          editable={!busy}
          onChangeText={(t) => {
            setPasteText(t);
            // loop10 M1 + loop11 W2: editing the paste invalidates
            // in EVERY phase — staged, staging in flight, or confirm
            // running. Replace must never import different text than
            // the box shows / counts under review describe. (Input is
            // also disabled while busy; this is the backstop.)
            stageGateRef.current.invalidate();
            if (pendingImport) {
              const src = pendingImport.source;
              setPendingImport(null);
              setMessage(stagingCancelledMsg(src, ""));
            }
          }}
          placeholder="Or paste the backup file's text here…"
          placeholderTextColor={p.tm}
          multiline
          style={{
            minHeight: 90, textAlignVertical: "top", color: p.tp, backgroundColor: p.inputBg,
            borderColor: p.border, borderWidth: 1, borderRadius: 10, padding: 12,
            fontSize: Math.round(12.5 * ts),
          }}
        />
        <TouchableOpacity
          onPress={() => { void stageImport(pasteText, "paste"); }}
          disabled={busy || !pasteText.trim()}
          activeOpacity={0.8}
          style={{ backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 13, alignItems: "center", marginTop: 10, opacity: busy || !pasteText.trim() ? 0.5 : 1 }}
        >
          <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Review import</Text>
        </TouchableOpacity>
      </CCard>

      {pendingImport ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color="#DC2626">{pendingImport.undoProblem ? "Replace permanently — no Undo?" : "Replace current data?"}</CTitle>
          <Text style={{ fontSize: Math.round(13 * ts), color: p.tm, lineHeight: Math.round(19 * ts), marginBottom: 12 }}>
            This backup has {pendingImport.profiles.length} patient profile(s) and {pendingImport.labHistory.length} lab record(s).
            Importing REPLACES the current {countText(pendingImport.currentProfiles)} profile(s) and {countText(pendingImport.currentHistory)} lab record(s) on this device.
            Nothing has been changed yet.{" "}
            {pendingImport.blockedReason
              ? `⚠ Importing will be BLOCKED because ${pendingImport.blockedReason}. Check device storage, then review the import again — tapping Replace only re-checks and changes nothing while the data is unreadable; if it keeps failing, the stored data may be damaged.`
              : pendingImport.undoProblem
                ? `⚠ Undo will NOT be available after importing because ${pendingImport.undoProblem}. This permanently replaces the current profiles and readable lab history, and they cannot be restored from this screen. Cancel if you need to keep or export the current data first.`
                : "After importing, Undo stays available on this screen, unless records added afterwards make restoring exceed the 200-record limit."}
          </Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TouchableOpacity
              onPress={() => { void confirmImport(); }}
              disabled={busy}
              activeOpacity={0.8}
              style={{ flex: 1, backgroundColor: "#DC2626", borderRadius: 12, paddingVertical: 13, alignItems: "center", opacity: busy ? 0.6 : 1 }}
            >
              <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts), textAlign: "center" }}>{pendingImport.undoProblem ? "Replace permanently — no Undo" : "Replace with backup"}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => { stageGateRef.current.invalidate(); setPendingImport(null); setMessage("Import cancelled — nothing was changed."); }}
              disabled={busy}
              activeOpacity={0.8}
              style={{ flex: 1, borderColor: p.border, borderWidth: 1.5, borderRadius: 12, paddingVertical: 13, alignItems: "center" }}
            >
              <Text style={{ color: p.tp, fontWeight: "800", fontSize: Math.round(14 * ts) }}>Cancel — keep current</Text>
            </TouchableOpacity>
          </View>
        </CCard>
      ) : null}

      {restore && !restore.confirm ? (
        <TouchableOpacity
          onPress={() => { void requestRestore(); }}
          disabled={busy}
          activeOpacity={0.8}
          style={{ borderColor: "#D97706", borderWidth: 1.5, borderRadius: 12, paddingVertical: 13, alignItems: "center", opacity: busy ? 0.6 : 1 }}
        >
          <Text style={{ color: "#D97706", fontWeight: "800", fontSize: Math.round(14 * ts) }}>
            {restore.kind === "undo" ? "Undo import (restore previous data)" : "Redo import (restore backup data)"}
          </Text>
        </TouchableOpacity>
      ) : null}

      {restore?.confirm ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color="#D97706">
            {restore.kind === "undo" ? "Undo this import?" : "Redo this import?"}
          </CTitle>
          <Text style={{ fontSize: Math.round(13 * ts), color: p.tm, lineHeight: Math.round(19 * ts), marginBottom: 12 }}>
            This restores {restore.confirm.mergedProfiles.length} patient profile(s) and {restore.confirm.mergedHistory.length} lab record(s),
            replacing the current {restore.confirm.currentProfiles} profile(s) and {restore.confirm.currentHistory} lab record(s).
            {restore.confirm.keptProfileAdditions + restore.confirm.keptHistoryAdditions > 0
              ? ` ${restore.confirm.keptProfileAdditions + restore.confirm.keptHistoryAdditions} addition/edit(s) made since will be KEPT, not overwritten.`
              : restore.confirm.keptProfileDeletions + restore.confirm.keptHistoryDeletions > 0
                // loop12 M1: deletions ARE being kept — never claim
                // "nothing extra will be kept" alongside them.
                ? " No additions or edits were made since."
                : " No additions or edits were made since, so nothing extra will be kept."}
            {restore.confirm.keptProfileDeletions + restore.confirm.keptHistoryDeletions > 0
              ? ` ${restore.confirm.keptProfileDeletions + restore.confirm.keptHistoryDeletions} deletion(s) made since will stay DELETED, not restored.`
              : ""}
            {" "}Nothing has been changed yet.
          </Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TouchableOpacity
              onPress={() => { void executeRestore(); }}
              disabled={busy}
              activeOpacity={0.8}
              style={{ flex: 1, backgroundColor: "#D97706", borderRadius: 12, paddingVertical: 13, alignItems: "center", opacity: busy ? 0.6 : 1 }}
            >
              <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>
                {restore.kind === "undo" ? "Yes — Undo import" : "Yes — Redo import"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => { setRestore({ ...restore, confirm: null }); setMessage(`${restore.kind === "undo" ? "Undo" : "Redo"} cancelled — nothing was changed.`); }}
              disabled={busy}
              activeOpacity={0.8}
              style={{ flex: 1, borderColor: p.border, borderWidth: 1.5, borderRadius: 12, paddingVertical: 13, alignItems: "center" }}
            >
              <Text style={{ color: p.tp, fontWeight: "800", fontSize: Math.round(14 * ts) }}>Cancel — keep current</Text>
            </TouchableOpacity>
          </View>
        </CCard>
      ) : null}

      {message ? (
        <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: p.tp, textAlign: "center", lineHeight: Math.round(19 * ts) }}>
          {message}
        </Text>
      ) : null}

      <CRef isDark={isDark}>Backup happens only between this device and your own file — no server is involved.</CRef>
    </View>
  );
}
