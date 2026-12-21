/**
 * SyncBridge — cloud backup for the signed-in user (P5).
 *
 * What is backed up (Firestore: users/{uid}/appBackup):
 *  - last weight + age (+ units) from WeightContext
 *  - calculator favorites (WeightContext store)
 *  - display preferences (text size, startup screen)
 *  - calculation history
 * The separate Favorites store (FavoritesContext) already syncs itself
 * per-item; it is not duplicated here.
 *
 * Behaviour:
 *  - On sign-in, if a cloud backup exists it is applied to this device
 *    (restore scenario: new phone → sign in → everything comes back).
 *  - After that, local changes are pushed (debounced) so the cloud copy
 *    stays current. Signed-out use is fully local and unchanged.
 *  - No patient data is ever included — only the clinician's own
 *    settings, favorites and history.
 *
 * StartupRedirect — one-time-per-session redirect to the user's chosen
 * startup screen (P3).
 */
import { doc, getDoc, setDoc } from "firebase/firestore";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Alert, Platform } from "react-native";

import { useAuth } from "@/context/AuthContext";
import { useHistory, type HistoryEntry } from "@/context/HistoryContext";
import { usePreferences, type StartupScreen, type TextSize } from "@/context/PreferencesContext";
import { useWeight } from "@/context/WeightContext";
import { isAccountDeleting } from "@/lib/accountDeletion";
import { firestore } from "@/lib/firebase";
import {
  localPatientLabel, pullAllowsPush, syncPatientLabel,
  syncedPatientDiffers, validateSyncBackup, type PullOutcome,
} from "@/lib/syncBackup";

interface BackupShape {
  weightKg?: number;
  age?: number | null;
  ageUnit?: "years" | "months";
  weightUnit?: "kg" | "lbs";
  calcFavorites?: string[];
  textSize?: TextSize;
  startupScreen?: StartupScreen;
  history?: HistoryEntry[];
  updatedAt?: string;
}

export function SyncBridge() {
  const { user } = useAuth();
  const w = useWeight();
  const prefs = usePreferences();
  const hist = useHistory();

  const lastPushJson = useRef<string>("");
  const lastPushUid = useRef<string | null>(null);
  const applyingRemote = useRef(false);
  const pulledForUid = useRef<string | null>(null);
  const pullOutcome = useRef<PullOutcome | null>(null);
  const pullInFlight = useRef(false);
  const [pushTick, setPushTick] = useState(0);
  // Session/sequence guards (loop10-2 W3): every sign-in is a new
  // session that must pull (and confirm) before it may push;
  // sign-out resets ALL pull state; in-flight pull/push work from a
  // previous session/account can never apply or land afterwards.
  const sessionRef = useRef(0);
  const currentUidRef = useRef<string | null>(null);
  const pushSeqRef = useRef(0);
  const pushChainRef = useRef<Promise<void>>(Promise.resolve());

  const prevUidRef = useRef<string | null>(null);
  useEffect(() => {
    const uid = user?.id ?? null;
    currentUidRef.current = uid;
    // ANY account change resets pull/push state (loop11-2 M3):
    // sign-out AND direct A->B switch. Previously only sign-out
    // reset, so A's pending applyingRemote timeout no-opped on
    // session mismatch and B never pushed for the session.
    if (prevUidRef.current !== uid) {
      prevUidRef.current = uid;
      sessionRef.current += 1; // invalidate in-flight pull/push
      pushSeqRef.current += 1;
      pulledForUid.current = null;
      pullOutcome.current = null;
      pullInFlight.current = false;
      applyingRemote.current = false;
      lastPushJson.current = "";
      lastPushUid.current = null;
    }
  }, [user?.id]);

  const confirmReplacePatient = (localLabel: string, cloudLabel: string) =>
    new Promise<boolean>((resolve) => {
      const msg = `A patient is already set on this device (${localLabel}). Signing in found a different saved patient (${cloudLabel}). Replace the current patient with the saved one? Keeping the current patient applies NOTHING from the cloud backup (favorites/history/preferences included) and this device will overwrite the cloud copy.`;
      if (Platform.OS === "web") {
        const c = (globalThis as any).confirm;
        resolve(typeof c === "function" ? !!c(msg) : false);
        return;
      }
      Alert.alert("Replace current patient?", msg, [
        { text: "Keep current patient", style: "cancel", onPress: () => resolve(false) },
        { text: "Replace", style: "destructive", onPress: () => resolve(true) },
      ], { cancelable: true, onDismiss: () => resolve(false) });
    });

  // ── Pull once per sign-in session ──────────────────────────────────────
  useEffect(() => {
    // W2: pull gated on ALL local loads (patient/favorites/history/
    // prefs) — applying over a not-yet-loaded local patient bypassed
    // the replace confirm (blank snapshot) and the load discarded
    // the stored patient; favorites/history loads resurrected over
    // the synced copy.
    if (!user || !prefs.prefsLoaded || !w.patientLoaded ||
        !w.favoritesLoaded || !hist.historyLoaded) return;
    if (pulledForUid.current === user.id) return;
    pulledForUid.current = user.id;
    const session = ++sessionRef.current;
    const uid = user.id;
    const alive = () => sessionRef.current === session && currentUidRef.current === uid;
    // Per-uid push state (m2): a second account must receive its own
    // backup even if the snapshot text happens to match the first.
    if (lastPushUid.current !== uid) { lastPushJson.current = ""; lastPushUid.current = uid; }
    pullOutcome.current = null;
    pullInFlight.current = true;
    const snap0 = w.getPatientSnapshot();
    const favVersion0 = w.getFavoritesVersion();
    // Real fresh guards (W2): versions from refs, not render
    // closures compared against themselves.
    const prefsVersion0 = prefs.getPrefsVersion();
    const histVersion0 = hist.getHistoryVersion();

    (async () => {
      let outcome: PullOutcome = "failed";
      try {
        const snap = await getDoc(doc(firestore, "users", uid, "appBackup", "data"));
        if (!alive()) return; // signed out / account switched mid-pull
        const data = snap.exists() ? snap.data() : null;
        const rawBackup: unknown = data ??
          (await (async () => {
            const top = await getDoc(doc(firestore, "users", uid));
            const t = top.exists() ? (top.data() as { appBackup?: unknown }) : null;
            return t?.appBackup ?? null;
          })());
        if (!alive()) return;

        if (!rawBackup) { outcome = "no-backup"; return; }
        // Validate at the boundary (M6): corrupt history/prefs can
        // never throw mid-apply or persist bogus enums; a corrupt
        // patient field fails the whole pull (M2).
        const backup = validateSyncBackup(rawBackup);
        if (!backup) { outcome = "failed"; return; }

        if (w.getPatientSnapshot().mutationVersion !== snap0.mutationVersion) {
          // W2: aborted pull — cloud backup is NOT superseded; push
          // stays blocked for this sign-in (pullAllowsPush=false).
          console.warn("[Sync] Local patient changed during restore; cloud backup left untouched, push blocked.");
          outcome = "aborted-mutation";
          return;
        }

        const cloudWt = backup.patient.weightKg;
        const cloudAge = backup.patient.age;
        // W1: ANY change incl. adding age/weight to a partial local
        // patient or replacing a typed entry requires confirm.
        // Labels name age-only / typed patients honestly (M2).
        const differs = syncedPatientDiffers(snap0, backup.patient);
        if (differs && !(await confirmReplacePatient(
          localPatientLabel(snap0),
          syncPatientLabel(cloudWt, cloudAge),
        ))) {
          if (!alive()) return;
          // Declined (M6): apply NOTHING — no favorites/history/prefs.
          // Local state is the user's explicit choice and will push
          // over the cloud copy (not marked as already-pushed).
          outcome = "declined";
          lastPushJson.current = "";
          return;
        }
        if (!alive()) return;
        const patientApplied = w.applySyncedPatient(
          { weightKg: cloudWt, age: cloudAge, weightUnit: backup.weightUnit, ageUnit: backup.ageUnit },
          snap0.mutationVersion,
        );
        if (!patientApplied) {
          console.warn("[Sync] Patient changed during confirm; nothing applied, push blocked.");
          outcome = "aborted-mutation";
          return;
        }

        applyingRemote.current = true;
        // Fresh-state guards (W2): each section applies only if its
        // real version is unchanged since pull start; a section the
        // user changed mid-pull keeps the local (newer) value and
        // the push below uploads it over the cloud copy.
        if (backup.calcFavorites) w.replaceFavorites(backup.calcFavorites, favVersion0);
        prefs.applySyncPreferences(
          { textSize: backup.textSize, startupScreen: backup.startupScreen }, prefsVersion0);
        if (backup.history) hist.replaceAll(backup.history, histVersion0);

        outcome = "applied";
        // lastPush = what the CLOUD holds after this pull, built
        // from fresh ref snapshots (never stale closures). A
        // section kept local by a guard differs from this, so the
        // next push uploads the user's newer local value.
        const freshPrefs = prefs.getPrefsSnapshot();
        lastPushJson.current = JSON.stringify({
          weightKg: cloudWt,
          age: cloudAge,
          ageUnit: backup.ageUnit,
          weightUnit: backup.weightUnit,
          calcFavorites: backup.calcFavorites ?? w.getFavorites(),
          textSize: backup.textSize ?? freshPrefs.textSize,
          startupScreen: backup.startupScreen ?? freshPrefs.startupScreen,
          history: backup.history ?? hist.getEntries(),
        });
        lastPushUid.current = uid;
        setTimeout(() => {
          if (!alive()) return;
          applyingRemote.current = false;
          setPushTick((n) => n + 1);
        }, 1600);
      } catch (error) {
        // W2: failed pull never pushes local over cloud.
        console.warn("[Sync] Backup restore failed; cloud backup left untouched, push blocked this sign-in.", error);
        outcome = "failed";
      } finally {
        if (alive()) {
          pullOutcome.current = outcome;
          pullInFlight.current = false;
          setPushTick((n) => n + 1);
        }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, prefs.prefsLoaded, w.patientLoaded, w.favoritesLoaded, hist.historyLoaded]);

  // ── Push on change (debounced, serialized, sequence-guarded) ─────────
  const snapshot: BackupShape = {
    weightKg: w.weight,
    age: w.ageConfirmed ? w.age : null,
    ageUnit: w.ageUnit,
    weightUnit: w.weightUnit,
    calcFavorites: w.favorites,
    textSize: prefs.textSize,
    startupScreen: prefs.startupScreen,
    history: hist.entries,
  };
  const snapshotJson = JSON.stringify(snapshot);

  useEffect(() => {
    if (!user || !prefs.prefsLoaded || !w.patientLoaded ||
        !w.favoritesLoaded || !hist.historyLoaded) return;
    if (pulledForUid.current !== user.id) return;
    if (pullInFlight.current) return;
    // W2 hard gate: aborted/failed pull => never push over cloud.
    if (!pullAllowsPush(pullOutcome.current)) return;
    if (applyingRemote.current) return;
    if (snapshotJson === lastPushJson.current && lastPushUid.current === user.id) return;

    const uid = user.id;
    const session = sessionRef.current;
    const t = setTimeout(() => {
      const seq = ++pushSeqRef.current;
      // Serialize pushes (W3): a slow earlier push settles before a
      // later one is issued, so it can never land last and win; a
      // superseded or previous-account push is skipped entirely.
      pushChainRef.current = pushChainRef.current.then(async () => {
        if (seq !== pushSeqRef.current) return; // superseded snapshot
        if (currentUidRef.current !== uid || sessionRef.current !== session) return;
        if (!pullAllowsPush(pullOutcome.current)) return;
        if (isAccountDeleting(uid)) return; // deletion in progress — never recreate docs
        try {
          await setDoc(
            doc(firestore, "users", uid, "appBackup", "data"),
            { ...snapshot, updatedAt: new Date().toISOString() },
            { merge: true }
          );
          if (seq === pushSeqRef.current && currentUidRef.current === uid) {
            lastPushJson.current = snapshotJson;
            lastPushUid.current = uid;
          }
        } catch (error) {
          console.warn("[Sync] Backup push failed; will retry on next change.", error);
        }
      });
    }, 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, snapshotJson, prefs.prefsLoaded, w.patientLoaded, w.favoritesLoaded, hist.historyLoaded, pushTick]);

  return null;
}

// ── Startup screen redirect (once per app session) ──────────────────────────
let startupRedirectDone = false;

const STARTUP_ROUTES: Record<StartupScreen, string> = {
  home: "/",
  calculator: "/calculator",
  emergency: "/emergency",
  formulary: "/formulary",
};

export function StartupRedirect() {
  const { startupScreen, prefsLoaded } = usePreferences();

  useEffect(() => {
    if (startupRedirectDone || !prefsLoaded) return;
    startupRedirectDone = true;
    if (startupScreen !== "home") {
      // Defer a tick so the navigator is mounted before replacing.
      const t = setTimeout(() => {
        router.replace(STARTUP_ROUTES[startupScreen] as never);
      }, 50);
      return () => clearTimeout(t);
    }
  }, [prefsLoaded, startupScreen]);

  return null;
}
