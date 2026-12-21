import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { useAuth } from "@/context/AuthContext";
import { isAccountDeleting } from "@/lib/accountDeletion";
import { firestore } from "@/lib/firebase";
import {
  applyFavDelta, favAbortCleanup, favClaimDelta, favItemsEqual,
  favoritesLoadMergeMode, favoritesSnapshotAction, mergeLoadedFavItems,
  sanitizeFavItems,
} from "@/lib/syncBackup";

export type FavItemType =
  | "drug"
  | "antidote"
  | "calculator"
  | "infusion"
  | "tool"
  | "formulary";

export interface FavItem {
  id: string;
  type: FavItemType;
  label: string;
  color: string;
  category?: string;
  route?: string;
  notes?: string;
}

export type FavoritesSyncStatus = "idle" | "syncing" | "synced" | "error";

interface FavoritesContextValue {
  items: FavItem[];
  isFav: (id: string) => boolean;
  toggleFav: (item: FavItem) => void;
  removeFav: (id: string) => void;
  syncNow: () => Promise<boolean>;
  syncStatus: FavoritesSyncStatus;
  syncMessage: string;
  drugFavIds: string[];
  antidoteFavIds: string[];
  calcFavIds: string[];
  infusionFavIds: string[];
  toolFavIds: string[];
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);
const STORAGE_KEY = "picu_favorites_v2";

function favoriteDocId(id: string) {
  return encodeURIComponent(id);
}

function favoritesCollection(uid: string) {
  return collection(firestore, "users", uid, "favorites");
}

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<FavItem[]>([]);
  const [syncStatus, setSyncStatus] = useState<FavoritesSyncStatus>("idle");
  const [syncMessage, setSyncMessage] = useState("");
  // Account binding (census, loop11-2 M3 family): stored favorites
  // carry their owner uid; a different account never sees, toggles
  // or uploads the previous account's favorites. Persist is gated
  // on load — the mount effect used to write [] over stored
  // favorites before the load resolved.
  const loadedRef = useRef(false);
  const [loaded, setLoaded] = useState(false);
  const ownerRef = useRef<string | null>(null);
  const prevUidRef = useRef<string | null>(null);
  const currentUidRef = useRef<string | null>(null);
  currentUidRef.current = user?.id ?? null;
  const itemsRef = useRef<FavItem[]>([]);
  // Remote-applied flag (loop13-2 M2): a Firestore snapshot (or
  // syncNow remote apply) landing before the local load is
  // authoritative; the load must not union stored favorites back
  // over it. wasEmpty distinguishes first-sign-in migration of
  // anonymous device favorites into an empty cloud list.
  const remoteAppliedRef = useRef<{ uid: string; wasEmpty: boolean } | null>(null);
  // Read-failure persist guard (loop15-2 M-B): after a failed
  // load, ordinary persists are suppressed until a retry read
  // succeeds and merges the unread stored list (delta since the
  // failure replayed over it) — suppression no longer expires
  // after one write, so a second toggle cannot erase the stored
  // list either. An authoritative remote apply / explicit sync
  // apply clears it; migrate/keep uploads keep it until merged.
  const readFailedRef = useRef(false);
  const readFailedBaseRef = useRef<FavItem[]>([]);
  const readRetryInFlightRef = useRef(false);
  // In-flight retry promise (loop16-2 M-B16): syncNow awaits the
  // recovery instead of reporting "synced" over unread stored
  // favorites; concurrent triggers share the one flight.
  const readRetryPromiseRef = useRef<Promise<boolean> | null>(null);
  // Sign-out clear persist skip (loop15-2 m4): clearing the
  // preserve flag on sign-out must not immediately write the
  // cleared empty list over the preserved stored list; the slot
  // becomes claimable by the next anonymous toggle instead.
  const skipSignOutClearPersistRef = useRef(false);
  // Owner-mismatch preserve (loop14-2 m4): stored list belongs to
  // another account and no snapshot/sync for the current account
  // has claimed the slot yet — persist must not write the current
  // (empty/other) list over it. Cleared when a snapshot or
  // syncNow legitimately claims the slot, or on sign-out
  // (loop15-2 m4) so anonymous favorites persist again instead
  // of silently never persisting.
  const preserveStoredRef = useRef(false);
  // Migration-once per sign-in (loop14-2 M1): after anonymous
  // favorites migrate into an empty cloud list, a later empty
  // snapshot is authoritative (deletions), never re-uploaded.
  const migratedUidRef = useRef<string | null>(null);
  // Authoritative-apply generation (loop17-2 M-A17): bumped when
  // a snapshot/syncNow apply lands the remote list whole. The
  // retry flight captures it at merge time; if it moved during
  // the awaited recovered upload, the flight must NOT land its
  // stale merged list over that apply (resurrecting other-device
  // deletions locally + in the persist) — it aborts and deletes
  // the recovered items its upload may have resurrected in the
  // cloud (those absent from the authoritative list and from
  // the current screen list).
  const authoritativeApplyGenRef = useRef(0);
  const authoritativeIdsRef = useRef<Set<string>>(new Set());
  // Authoritative ITEMS, not only ids (loop18-2 M-A18): a stale
  // upload landing after the apply can overwrite the apply's
  // version of an item it legitimately contains; undoing that
  // needs the authoritative copy to re-write. Uid-tagged so a
  // previous account's apply never cleans up this account.
  const authoritativeItemsRef = useRef<{ uid: string; items: FavItem[] } | null>(null);
  // Toggle cloud writes that failed and are still divergent
  // (loop18-2 M-B18 family): a later claim/sync/toggle success
  // must not report "synced" over them. Cleared when the id is
  // reconciled, an authoritative apply makes screen = cloud,
  // or the account changes.
  const failedCloudIdsRef = useRef<Set<string>>(new Set());
  // Loop22-2 U2 hardening: per-id tracked-epoch counter. The
  // boolean Set made a RE-track of an already-tracked id
  // invisible: a divergent write landing after a tracked id's
  // mirror, whose settle re-tracked the id before the mirror
  // resumed, was cleared by that mirror's success ("synced"
  // over a divergent cloud, landing-order dependent). Every
  // track event bumps the id's epoch — even when already
  // tracked — and a clear based on a write issued earlier
  // (toggle mirror, cleanup, reconcile) is legitimate only
  // when the epoch is unchanged since that write was issued.
  // The epoch is NEVER reset on delete / clear-all / account
  // change: resetting would let clear+re-track during a flight
  // return to the captured value (ABA) and hide the re-track
  // again. Monotonic per id for the component's lifetime.
  const failedCloudEpochRef = useRef<Map<string, number>>(new Map());
  const trackFailedCloudId = (id: string) => {
    failedCloudIdsRef.current.add(id);
    failedCloudEpochRef.current.set(id,
      (failedCloudEpochRef.current.get(id) ?? 0) + 1);
  };
  const failedCloudEpoch = (id: string) =>
    failedCloudEpochRef.current.get(id) ?? 0;
  const updateItems = useCallback((next: FavItem[]) => {
    itemsRef.current = next;
    setItems(next);
  }, []);

  const writeFavorite = useCallback(
    async (item: FavItem, uid: string) => {
      if (isAccountDeleting(uid)) return; // deletion in progress
      await setDoc(
        doc(firestore, "users", uid, "favorites", favoriteDocId(item.id)),
        { ...item, updatedAt: serverTimestamp() },
        { merge: true }
      );
    },
    []
  );

  const deleteFavorite = useCallback(async (id: string, uid: string) => {
    await deleteDoc(doc(firestore, "users", uid, "favorites", favoriteDocId(id)));
  }, []);

  // Undo a stale upload that settled after an authoritative
  // apply (loop18-2 M-A18): re-write the screen/authoritative
  // version of uploaded items still on screen, delete uploaded
  // items the apply (or a toggle since) removed. Issued only
  // after the stale upload settled, so the restore is the last
  // write this device issues for those ids.
  // Loop19-2 M-A19: the cleanup is itself an awaited write — a
  // toggle or a second authoritative apply landing during its
  // writes was overwritten by the cleanup landing after it
  // (resurrection / metadata revert under a standing "synced").
  // Loop like reconcileClaimDelta: recompute from the CURRENT
  // screen/authoritative list whenever either moved during the
  // writes (bounded; still moving at the bound = failure with
  // the ids tracked, never a silent divergent "synced").
  // Loop19-2 m-c19: failed-ids mutations are uid-guarded — an
  // account switch during the writes clears the set for the new
  // account, and this cleanup must not re-pollute it.
  const runAbortCleanup = useCallback(async (uploaded: FavItem[], uid: string) => {
    for (let attempt = 0; attempt < 5; attempt++) {
      if (currentUidRef.current !== uid) return false;
      const screenAtStart = itemsRef.current;
      const genAtStart = authoritativeApplyGenRef.current;
      const authoritative = authoritativeItemsRef.current?.uid === uid
        ? authoritativeItemsRef.current.items : [];
      const { rewrite, deleteIds } = favAbortCleanup(
        uploaded, authoritative, screenAtStart);
      const touched = [...rewrite.map((x) => x.id), ...deleteIds];
      // Loop22-2 U2 hunt: capture tracked epochs at issue — a
      // re-track during the cleanup flight records a divergent
      // write that may have landed after ours, so the fulfilled
      // cleanup must not clear it (boolean delete did).
      const epochAtIssue = new Map(touched.map((id) =>
        [id, failedCloudEpoch(id)]));
      const results = await Promise.allSettled([
        ...rewrite.map((item) => writeFavorite(item, uid)),
        ...deleteIds.map((id) => deleteFavorite(id, uid)),
      ]);
      if (currentUidRef.current !== uid) return false; // m-c19: no pollution
      let ok = true;
      touched.forEach((id, i) => {
        if (results[i].status === "fulfilled" &&
            failedCloudEpoch(id) === epochAtIssue.get(id))
          failedCloudIdsRef.current.delete(id);
        else { trackFailedCloudId(id); ok = false; }
      });
      if (itemsRef.current === screenAtStart &&
          authoritativeApplyGenRef.current === genAtStart) return ok;
      // Screen/generation moved during the writes: loop and
      // restore against the newest truth (toggle re-add/remove
      // or second authoritative apply during cleanup).
    }
    if (currentUidRef.current !== uid) return false;
    uploaded.forEach((x) => trackFailedCloudId(x.id));
    return false;
  }, [writeFavorite, deleteFavorite]);

  // Reconcile toggles made while a claim/sync awaited its
  // captured uploads, before any "synced" report (loop18-2
  // M-B18): additions/metadata changes written, removals
  // re-deleted, earlier failed toggle ids included. Loops
  // while the screen keeps changing during the reconcile
  // writes themselves; bounded, and still-divergent after the
  // bound reports failure instead of a false "synced".
  const reconcileClaimDelta = useCallback(async (
    captured: FavItem[], uid: string,
    opts?: { changedOnly?: boolean },
  ): Promise<{ ok: boolean; written: FavItem[] }> => {
    const written: FavItem[] = [];
    let baseline = captured;
    for (let attempt = 0; attempt < 5; attempt++) {
      if (currentUidRef.current !== uid) return { ok: false, written };
      const snapshot = itemsRef.current;
      const delta = favClaimDelta(baseline, snapshot, failedCloudIdsRef.current);
      const additions = opts?.changedOnly
        ? delta.additions.filter((x) => baseline.some((y) => y.id === x.id))
        : delta.additions;
      if (additions.length === 0 && delta.removals.length === 0) {
        // Nothing divergent — but a toggle during this check
        // would have replaced the array; re-verify once.
        // Loop24-2 hunt: changedOnly filters a failed
        // non-baseline toggle-add out of additions, so an
        // empty delta could still stand over a tracked
        // divergent id and report ok (the load-migrate caller
        // then leaves the toggle's error to chance). Empty
        // delta is ok only when nothing stands tracked; in
        // the unfiltered path empty already implies that
        // (failed on-screen = addition, off-screen = removal).
        if (itemsRef.current === snapshot)
          return { ok: failedCloudIdsRef.current.size === 0, written };
        baseline = snapshot;
        continue;
      }
      const touched = [...additions.map((x) => x.id), ...delta.removals];
      // Loop22-2 U2 hunt: as cleanup — a re-track during the
      // reconcile flight must survive the fulfilled clear.
      const epochAtIssue = new Map(touched.map((id) =>
        [id, failedCloudEpoch(id)]));
      const results = await Promise.allSettled([
        ...additions.map((item) => writeFavorite(item, uid)),
        ...delta.removals.map((id) => deleteFavorite(id, uid)),
      ]);
      // m-c19: uid re-check BEFORE mutating the failed-ids set —
      // an account switch during the writes cleared it for the
      // new account; a rejected old-account write must not
      // re-add its id there (false error + stray removal-delete
      // under the new uid at its next reconcile).
      if (currentUidRef.current !== uid) return { ok: false, written };
      let ok = true;
      touched.forEach((id, i) => {
        if (results[i].status === "fulfilled" &&
            failedCloudEpoch(id) === epochAtIssue.get(id))
          failedCloudIdsRef.current.delete(id);
        else { trackFailedCloudId(id); ok = false; }
      });
      written.push(...additions.filter((_, i) =>
        results[i].status === "fulfilled"));
      if (!ok) return { ok: false, written };
      baseline = snapshot;
      // Loop24-2: same gate after the writes — a track during
      // the flight (changedOnly's filtered id, or any other
      // id) still stands tracked over a stable screen.
      if (itemsRef.current === snapshot)
        return { ok: failedCloudIdsRef.current.size === 0, written };
      // Screen changed during the writes: loop and reconcile
      // that delta too (toggle during the reconcile itself).
    }
    const finalDelta = favClaimDelta(baseline, itemsRef.current,
      failedCloudIdsRef.current);
    return {
      ok: finalDelta.additions.length === 0 && finalDelta.removals.length === 0,
      written,
    };
  }, [writeFavorite, deleteFavorite]);

  // Anonymous/offline fallback. A signed-in user's Firestore snapshot becomes
  // authoritative as soon as it is available.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((value) => {
        if (!value) return;
        try {
          const parsed = JSON.parse(value);
          // Legacy bare array = owner unknown (device favorites);
          // new shape carries the owner uid.
          const owner: string | null = Array.isArray(parsed) ? null
            : typeof parsed?.ownerUid === "string" ? parsed.ownerUid : null;
          // Shape-validate at the boundary (loop14-2 m5).
          const stored: FavItem[] = sanitizeFavItems(
            Array.isArray(parsed) ? parsed : parsed?.items);
          const uid = currentUidRef.current;
          if (owner && uid && owner !== uid) {
            // Another account's favorites (m4): preserve the
            // stored list until this account's snapshot/sync
            // claims the slot — unless it already has.
            const remote = remoteAppliedRef.current;
            if (!(remote && remote.uid === uid)) preserveStoredRef.current = true;
            return;
          }
          const remote = remoteAppliedRef.current;
          const mode = favoritesLoadMergeMode({
            remoteApplied: !!remote && !!uid && remote.uid === uid,
            remoteWasEmpty: remote?.wasEmpty ?? false,
            storedOwner: owner,
            uid,
          });
          if (mode === "keep-local") {
            // M2: snapshot already applied — stored list (which
            // may hold favorites deleted on another device) never
            // unions back. Current items (snapshot + any toggle
            // since) stand and persist once the load gate opens.
            ownerRef.current = uid;
            return;
          }
          // Union-merge (loop12-2 M3): launch-window toggles add to
          // the stored list, never replace it. Owner is preserved
          // when a signed-in toggle already claimed the list.
          const merged = mergeLoadedFavItems(itemsRef.current, stored);
          if (mode === "migrate" && uid) {
            migratedUidRef.current = uid;
            // First sign-in, empty cloud: anonymous device
            // favorites migrate up instead of being discarded.
            ownerRef.current = uid;
            const currentIds = new Set(itemsRef.current.map((x) => x.id));
            updateItems(merged);
            // Checked uploads (loop17-2 M-B17 family): a failed
            // load-migrate upload must not leave the snapshot
            // claim's "synced" standing over stored favorites
            // that never reached the cloud.
            const genAtLoad = authoritativeApplyGenRef.current;
            const loadUploaded = stored.filter((x) => !currentIds.has(x.id));
            void Promise.allSettled(loadUploaded
              .map((item) => writeFavorite(item, uid)))
              .then(async (results) => {
                if (currentUidRef.current !== uid) return;
                // Track failed uploads (M-C19 family): an
                // untracked local-only migrated item let a later
                // toggle/claim report "synced" over it. Tracked,
                // the reconcile below retries it (changedOnly
                // keeps baseline ids) and later claims block.
                results.forEach((r, i) => {
                  if (r.status === "rejected")
                    trackFailedCloudId(loadUploaded[i].id);
                });
                if (authoritativeApplyGenRef.current !== genAtLoad) {
                  // Loop18-2 M-A18 family: the load-migrate
                  // upload may have overwritten/resurrected
                  // over the authoritative apply — undo it
                  // instead of silently returning.
                  if (!(await runAbortCleanup(loadUploaded, uid)) &&
                      currentUidRef.current === uid) {
                    setSyncStatus("error");
                    setSyncMessage("Stored favorites could not be reconciled yet — sync incomplete");
                  }
                  return;
                }
                // Toggles during the upload (M-B18 family): a
                // toggle-remove/re-add of a migrated item must
                // not be undone by the upload landing after
                // its delete/write. Additions keep their own
                // toggle write/error (changedOnly).
                const reconcile = await reconcileClaimDelta(
                  merged, uid, { changedOnly: true });
                if (currentUidRef.current !== uid) return;
                if (authoritativeApplyGenRef.current !== genAtLoad) {
                  // M-A19: reconcile-written items are stale
                  // writes over the apply too — clean them up
                  // like the snapshot claim does, not only the
                  // original load uploads.
                  if (!(await runAbortCleanup(
                        [...loadUploaded, ...reconcile.written], uid)) &&
                      currentUidRef.current === uid) {
                    setSyncStatus("error");
                    setSyncMessage("Stored favorites could not be reconciled yet — sync incomplete");
                  }
                  return;
                }
                // Reconcile success rewrote any failed upload
                // (tracked above) — cloud = screen is proven,
                // so it redeems the original rejection.
                if (reconcile.ok) return;
                setSyncStatus("error");
                setSyncMessage("Favorites could not be uploaded yet — sync incomplete");
              });
            return;
          }
          ownerRef.current = owner ?? ownerRef.current;
          updateItems(merged);
        } catch {
          // Ignore malformed legacy local data.
        }
      })
      .catch(() => {
        readFailedRef.current = true; // M-B: suppress until retry-merge
        readFailedBaseRef.current = itemsRef.current;
      })
      .finally(() => { loadedRef.current = true; setLoaded(true); });
  }, [updateItems, writeFavorite, runAbortCleanup, reconcileClaimDelta]);

  // Account change: previous account's favorites clear immediately
  // (sign-out included — they restore from cloud on next sign-in);
  // anonymous device favorites (owner null) survive sign-in until
  // the cloud snapshot replaces them, as before.
  useEffect(() => {
    const uid = user?.id ?? null;
    const prev = prevUidRef.current;
    prevUidRef.current = uid;
    if (prev !== uid) {
      remoteAppliedRef.current = null; // new account, no snapshot yet (M2)
      migratedUidRef.current = null; // each sign-in may migrate once (M1)
      failedCloudIdsRef.current = new Set(); // previous account's failures are not this account's
      if (prev && !uid && preserveStoredRef.current) {
        // Sign-out (loop15-2 m4): the preserve flag must not block
        // anonymous favorites forever. Clear it, but skip the
        // sign-out-clear persist itself so the preserved stored
        // list survives until an anonymous toggle claims the slot.
        preserveStoredRef.current = false;
        skipSignOutClearPersistRef.current = true;
      }
      if (prev && !uid && readFailedRef.current) {
        // Loop16-2 M-A16: sign-out with the stored list still
        // unread — skip the sign-out-clear persist so it cannot
        // erase that list; the pending retry landing guard
        // (owner !== uid, uid null included) keeps it from
        // merging into the anonymous session.
        skipSignOutClearPersistRef.current = true;
      }
    }
    if ((prev && prev !== uid) || (uid && ownerRef.current && ownerRef.current !== uid)) {
      ownerRef.current = uid;
      updateItems([]);
      setSyncStatus(uid ? "syncing" : "idle");
      setSyncMessage(uid ? "Syncing favorites…" : "");
    }
  }, [user?.id, updateItems]);

  // Retry-merge after a failed load (loop15-2 M-B, profiles
  // pattern): every ordinary persist attempt retries the read;
  // on success the delta since the failure (adds/removes the
  // user made against the partial list) replays over the stored
  // list and the merged list persists. On failure suppression
  // stands — the second, third, … write cannot clobber either.
  // Loop16-2 M-A16: the landing re-checks account identity —
  // a stored list owned by anyone other than the CURRENT uid
  // (signed-out null included) never merges into this session.
  // Loop16-2 M-B16: returns whether recovery completed so
  // migration/sync claims can await it before reporting synced.
  const retryReadAfterFailure = useCallback((): Promise<boolean> => {
    if (!readFailedRef.current) return Promise.resolve(true);
    if (readRetryPromiseRef.current) return readRetryPromiseRef.current;
    readRetryInFlightRef.current = true;
    const flight = (async (): Promise<boolean> => {
      try {
        const value = await AsyncStorage.getItem(STORAGE_KEY);
        if (!readFailedRef.current) return true; // authoritative apply won meanwhile
        let owner: string | null = null;
        let stored: FavItem[] = [];
        if (value) {
          try {
            const parsed = JSON.parse(value);
            owner = Array.isArray(parsed) ? null
              : typeof parsed?.ownerUid === "string" ? parsed.ownerUid : null;
            stored = sanitizeFavItems(Array.isArray(parsed) ? parsed : parsed?.items);
          } catch { /* malformed stored: no valid list to preserve */ }
        }
        const uid = currentUidRef.current;
        if (owner && owner !== uid) {
          // M-A16: another account's list — including the
          // previous account's after sign-out (uid null), which
          // the old non-null-uid-only guard let merge over the
          // cleared anonymous screen. Never
          // merge/show it here. Signed in as someone else:
          // preserve until that account claims the slot (m4).
          // Anonymous with toggles already made: that toggle
          // claims the slot — persist the anonymous list over
          // the stored one instead of merging it in. Anonymous
          // with nothing charted: preserve the stored list
          // until an anonymous toggle claims it (persist gate).
          readFailedRef.current = false;
          if (uid) {
            preserveStoredRef.current = true; // another account's list (m4)
          } else if (itemsRef.current.length > 0) {
            preserveStoredRef.current = false;
            ownerRef.current = null;
            updateItems([...itemsRef.current]); // persist claims the slot
            return true; // anonymous claim persisted — recovery complete
          } else {
            preserveStoredRef.current = true;
          }
          // Loop17-2 M-B17: preserve (re-)armed — the stored list
          // was read but local persist is blocked, so a migrate/
          // keep claim awaiting this flight must NOT report
          // "synced". Distinct outcome: false, and callers also
          // re-check preserveStoredRef for the honest message.
          return false;
        }
        // Union semantics (load merge): launch-window + later
        // additions all survive; only removals made since the
        // failure delete a stored item.
        const curIds = new Set(itemsRef.current.map((x) => x.id));
        const removedIds = new Set(readFailedBaseRef.current
          .filter((x) => !curIds.has(x.id)).map((x) => x.id));
        const merged = [...stored.filter((x) => !removedIds.has(x.id)),
          ...itemsRef.current.filter((x) => !stored.some((y) => y.id === x.id))];
        if (owner && !ownerRef.current) ownerRef.current = owner;
        // Loop17-2 M-A17: capture the screen list + authoritative
        // generation AT MERGE. The awaited recovered upload below
        // is a full network round-trip: toggles and authoritative
        // snapshot/sync applies landing during it must survive
        // this flight's landing (delta replay / abort), never be
        // overwritten by the stale merged list. readFailedRef
        // stays set until landing so persist suppression, toggle
        // messages and migrate/keep claims awaiting recovery all
        // keep seeing "not recovered yet" during the upload.
        const capturedAtMerge = itemsRef.current;
        const genAtMerge = authoritativeApplyGenRef.current;
        let uploadOk = true;
        if (uid && ownerRef.current === uid) {
          // Migration/sync already uploaded the partial list:
          // upload the recovered stored items too (awaited, so
          // a sync claim awaiting this flight reports synced
          // only once the recovered items are actually up).
          const currentIds = new Set(capturedAtMerge.map((x) => x.id));
          const recovered = merged.filter((x) => !currentIds.has(x.id));
          const results = await Promise.allSettled(
            recovered.map((item) => writeFavorite(item, uid)));
          uploadOk = results.every((r) => r.status === "fulfilled");
          if (currentUidRef.current !== uid) return false; // switched mid-upload; readFailed stands, next persist retries under the new identity guard
          // Loop19-2 M-C19: a recovered-upload failure was
          // neither tracked nor surfaced on the ordinary
          // toggle/persist path (the persist effect ignores
          // this flight's return) — "synced" stood over a
          // local-only recovered item the next snapshot then
          // silently removed. Track the ids (blocks any later
          // toggle/claim "synced", reconcile retries them);
          // surfacing happens at landing below.
          results.forEach((r, i) => {
            if (r.status === "rejected")
              trackFailedCloudId(recovered[i].id);
          });
          if (authoritativeApplyGenRef.current !== genAtMerge) {
            // An authoritative apply landed during the upload:
            // its list stands (no stale landing, no persist of
            // the merged list). The recovered upload may have
            // resurrected items that apply had deleted AND
            // overwritten the apply's version of items it
            // legitimately contains (loop18-2 M-A18 — deleting
            // only resurrections left stale label/notes/type
            // reverting metadata cloud-wide under a standing
            // "synced"). Undo both: re-write the authoritative
            // (screen) version of recovered items still on
            // screen, delete recovered items absent from it.
            const cleaned = await runAbortCleanup(recovered, uid);
            readFailedRef.current = false; // authoritative apply already cleared it; keep cleared
            return cleaned;
          }
        }
        readFailedRef.current = false;
        // Rebase over toggles made during the upload: additions
        // survive, removals stay removed (syncNow delta pattern).
        updateItems(applyFavDelta(merged, capturedAtMerge, itemsRef.current));
        // M-C19: surface the recovered-upload failure here —
        // claim/syncNow callers check the boolean and may
        // redeem it via reconcile (their later "synced" then
        // legitimately overwrites this), but the persist/
        // toggle path ignores the return, so without this the
        // toggle's "synced" stands over a local-only item.
        if (!uploadOk && uid && currentUidRef.current === uid) {
          setSyncStatus("error");
          setSyncMessage("Favorites could not be uploaded yet — sync incomplete");
        }
        return uploadOk;
      } catch {
        return false; // still unread: keep suppressing, retry next write
      } finally {
        readRetryInFlightRef.current = false;
        readRetryPromiseRef.current = null;
      }
    })();
    readRetryPromiseRef.current = flight;
    return flight;
  }, [updateItems, writeFavorite, runAbortCleanup]);
  useEffect(() => {
    if (!loaded) return; // never clobber stored before load
    // Loaded is state (loop13-2 m2a): when the load returns early
    // (no value / malformed / owner mismatch / remote already
    // applied) this effect still re-runs on the loaded flip and
    // persists any launch-window toggle, instead of waiting for
    // the next toggle. The exception is a failed read (M-B):
    // persists suppress + retry-merge until the stored list is
    // actually read, however many ordinary writes happen first.
    // Loop16-2 M-A16/m-a: preserve set by a retry landing
    // after sign-out must not block anonymous favorites
    // forever (m4 family) — an anonymous toggle (items
    // present, no unread stored list) claims the slot and
    // persists over the previous account's stored list.
    // While readFailed stands the retry decides claim vs
    // preserve; signed-in preserve still blocks (m4).
    // M-C19 family: the persist path used to ignore the retry
    // flight's return, so a failed recovery (recovered-upload
    // failure, preserve re-armed, still unread) left a toggle's
    // "synced" standing over it. Surface it (signed-in; the
    // anonymous held messages are the toggle's own).
    const retryAndSurface = () => {
      const uidAtPersist = currentUidRef.current;
      void retryReadAfterFailure().then((ok) => {
        if (ok || !uidAtPersist ||
            currentUidRef.current !== uidAtPersist) return;
        setSyncStatus("error");
        setSyncMessage(preserveStoredRef.current
          ? "Previous account's stored favorites are preserved on this device — local copy not saved yet, sync incomplete"
          : readFailedRef.current
            ? "Stored favorites could not be read yet — sync incomplete"
            : "Stored favorites could not be reconciled yet — sync incomplete");
      });
    };
    if (preserveStoredRef.current && !currentUidRef.current &&
        items.length > 0 && !readFailedRef.current)
      preserveStoredRef.current = false; // anonymous toggle claims the slot
    else if (preserveStoredRef.current && readFailedRef.current)
      retryAndSurface();
    if (preserveStoredRef.current) return; // m4: stored list is another account's
    if (skipSignOutClearPersistRef.current && items.length === 0 &&
        ownerRef.current === null) {
      skipSignOutClearPersistRef.current = false;
      return; // m4: sign-out clear itself never erases the preserved list
    }
    if (readFailedRef.current) { retryAndSurface(); return; }
    skipSignOutClearPersistRef.current = false;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
      ownerUid: ownerRef.current, items,
    })).catch(() => {});
  }, [items, loaded, retryReadAfterFailure]);

  const applyRemoteSnapshot = useCallback((rawRemoteItems: FavItem[], uid: string) => {
    if (currentUidRef.current !== uid) return; // account switched (m5)
    const remoteItems = sanitizeFavItems(rawRemoteItems); // m5 shape boundary
    // Migration must not depend on load order (loop14-2 M1): an
    // empty snapshot landing AFTER the local load wiped anonymous
    // device favorites. Empty cloud + owner-null local items =
    // migrate (keep + upload), mirroring syncNow. Non-empty
    // remote replacing anonymous stays as claimed; empty remote
    // for the same owner is authoritative (all deleted).
    const action = favoritesSnapshotAction({
      remoteCount: remoteItems.length,
      localCount: itemsRef.current.length,
      owner: ownerRef.current,
      uid,
      alreadyMigrated: migratedUidRef.current === uid,
    });
    preserveStoredRef.current = false; // snapshot claims the slot (m4)
    ownerRef.current = uid;
    remoteAppliedRef.current = { uid, wasEmpty: remoteItems.length === 0 };
    if (action === "migrate" || action === "keep") {
      // keep: empty snapshot racing the migration uploads —
      // local stands and uploads retry (M1).
      migratedUidRef.current = uid;
      const local = itemsRef.current;
      updateItems(local);
      // Loop17-2 M-B17: migrate/keep uploads are awaited and
      // checked (allSettled, like syncNow) — "synced" after
      // recovery must imply the local items reached the cloud,
      // not fire-and-forget with swallowed failures.
      const uploads = Promise.allSettled(
        local.map((item) => writeFavorite(item, uid)));
      // If an authoritative apply lands while these settle, it
      // reports status itself — this claim must not overwrite it.
      const genAtClaim = authoritativeApplyGenRef.current;
      // Loop16-2 M-B16: a migrate/keep claim over a still-
      // unread stored list must itself trigger the retry —
      // updateItems(local) with the same array need not re-run
      // the persist effect, so recovery otherwise never ran
      // and "synced" stood over stored favorites the next
      // launch's authoritative snapshot then discarded.
      // Loop17-2 M-B17: also await a retry flight already in
      // progress, and never report synced while the retry's
      // owner-mismatch branch has (re-)armed preserve — local
      // persist is blocked then, however well the upload went.
      // Loop18-2 M-B18: settling the claim must first reconcile
      // toggles made during the awaited uploads (additions
      // written, removals re-deleted, failures keep the error)
      // — otherwise "synced" overwrites a toggle-add whose
      // cloud write failed (local-only, lost at next snapshot)
      // or a toggle-remove whose delete failed (resurrected by
      // the next snapshot). If an authoritative apply superseded
      // the claim meanwhile, undo the claim uploads over it
      // (M-A18) instead of merely staying silent.
      const settleClaim = async (
        upResults: PromiseSettledResult<void>[], recovered: boolean,
      ) => {
        if (currentUidRef.current !== uid) return; // switched meanwhile
        // Track failed claim uploads (M-C19 family): untracked,
        // a local-only claim item let a later toggle report
        // "synced" over it; tracked, the reconcile below
        // retries it and later claims block until it lands.
        upResults.forEach((r, i) => {
          if (r.status === "rejected")
            trackFailedCloudId(local[i].id);
        });
        if (authoritativeApplyGenRef.current !== genAtClaim) {
          // M-A19: cleanup loops against toggles/second applies
          // during its own writes; if it still fails, surface
          // the error even if a newer apply landed meanwhile —
          // its "synced" must not stand over a failed cleanup.
          if (!(await runAbortCleanup(local, uid)) &&
              currentUidRef.current === uid) {
            setSyncStatus("error");
            setSyncMessage("Stored favorites could not be reconciled yet — sync incomplete");
          }
          return; // authoritative apply reported itself
        }
        const reconcile = await reconcileClaimDelta(local, uid);
        if (currentUidRef.current !== uid) return;
        if (authoritativeApplyGenRef.current !== genAtClaim) {
          if (!(await runAbortCleanup([...local, ...reconcile.written], uid)) &&
              currentUidRef.current === uid) {
            setSyncStatus("error");
            setSyncMessage("Stored favorites could not be reconciled yet — sync incomplete");
          }
          return;
        }
        // A claim/recovered-upload failure the reconcile just
        // rewrote successfully is redeemed (tracked above, so
        // reconcile.ok proves cloud = screen); unread/preserve
        // still block via their own flags below.
        const recoveryOk = recovered ||
          (!readFailedRef.current && !preserveStoredRef.current && reconcile.ok);
        if (reconcile.ok && recoveryOk &&
            !readFailedRef.current && !preserveStoredRef.current &&
            failedCloudIdsRef.current.size === 0) {
          setSyncStatus("synced");
          setSyncMessage("Favorites synced");
        } else {
          setSyncStatus("error");
          setSyncMessage(preserveStoredRef.current
            ? "Previous account's stored favorites are preserved on this device — local copy not saved yet, sync incomplete"
            : readFailedRef.current
              ? "Stored favorites could not be read yet — sync incomplete"
              : "Favorites could not be uploaded yet — sync incomplete");
        }
      };
      if (readFailedRef.current || readRetryPromiseRef.current) {
        setSyncStatus("syncing");
        setSyncMessage("Syncing favorites — recovering stored favorites…");
        void Promise.all([uploads, retryReadAfterFailure()])
          .then(([upResults, recovered]) => settleClaim(upResults, recovered));
        return;
      }
      // No unread stored list: still withhold "synced" until
      // the migrate/keep uploads actually settle.
      setSyncStatus("syncing");
      setSyncMessage("Syncing favorites…");
      void uploads.then((upResults) => settleClaim(upResults, true));
      return;
    } else {
      if (remoteItems.length > 0) migratedUidRef.current = null; // cloud copy confirmed
      readFailedRef.current = false; // authoritative remote apply wins (M-B)
      // Loop17-2 M-A17: signal any retry flight in its awaited
      // upload that this apply supersedes its merged list.
      authoritativeApplyGenRef.current++;
      authoritativeIdsRef.current = new Set(remoteItems.map((x) => x.id));
      authoritativeItemsRef.current = { uid, items: remoteItems }; // M-A18
      failedCloudIdsRef.current = new Set(); // screen = cloud now
      updateItems(remoteItems);
      // A retry flight in its awaited upload now aborts and
      // deletes any recovered items it resurrected; if that
      // cleanup fails, surface it instead of leaving "synced"
      // standing over a cloud resurrection (M-A17).
      const flight = readRetryPromiseRef.current;
      if (flight) {
        void flight.then((ok) => {
          if (ok || currentUidRef.current !== uid) return;
          // M-A19: no generation gate — the flight's cleanup
          // loops against a second apply during its writes, so
          // a failure is a real divergence that apply's
          // "synced" must not stand over.
          setSyncStatus("error");
          setSyncMessage("Stored favorites could not be reconciled yet — sync incomplete");
        });
      }
    }
    setSyncStatus("synced");
    setSyncMessage("Favorites synced");
  }, [updateItems, writeFavorite, retryReadAfterFailure,
    runAbortCleanup, reconcileClaimDelta]);

  // Subscribe to the user's cloud favorites after Firebase restores the
  // session. This also keeps multiple signed-in devices in sync in real time.
  useEffect(() => {
    if (!user?.id) {
      setSyncStatus("idle");
      setSyncMessage("");
      return;
    }

    let active = true;
    setSyncStatus("syncing");
    setSyncMessage("Syncing favorites…");

    const unsubscribe = onSnapshot(
      favoritesCollection(user.id),
      (snapshot) => {
        if (!active) return;
        const remoteItems = snapshot.docs.map((favorite) => favorite.data() as FavItem);
        applyRemoteSnapshot(remoteItems, user.id);
      },
      () => {
        if (!active) return;
        setSyncStatus("error");
        setSyncMessage(preserveStoredRef.current || readFailedRef.current
          ? "Cloud sync unavailable; held on screen only, not saved locally yet"
          : "Cloud sync unavailable; saved locally");
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [applyRemoteSnapshot, user?.id]);

  const syncNow = useCallback(async () => {
    if (!user?.id || (ownerRef.current && ownerRef.current !== user.id)) {
      setSyncStatus("error");
      setSyncMessage("Sign in to sync favorites");
      return false;
    }

    setSyncStatus("syncing");
    setSyncMessage("Syncing favorites…");
    // Capture from the ref (loop13-2 m2b): a toggle during the
    // awaits below is replayed as a delta over the remote list,
    // never overwritten by it.
    const captured = itemsRef.current;
    const genAtSync = authoritativeApplyGenRef.current;
    try {
      const snapshot = await getDocs(favoritesCollection(user.id));
      if (currentUidRef.current !== user.id) return false; // account switched mid-sync
      const remoteItems = sanitizeFavItems(
        snapshot.docs.map((favorite) => favorite.data())); // m5

      // Same owner/migrated guard as the snapshot path
      // (loop15-2 M-A): manual sync used to re-upload the
      // captured local list over a same-owner delete-all it
      // raced, resurrecting it. Upload only on migrate (owner-
      // null anonymous list) / keep (migration uploads racing);
      // a same-owner empty remote applies (deletions win, with
      // toggles made during the sync replayed as a delta).
      const action = favoritesSnapshotAction({
        remoteCount: remoteItems.length,
        localCount: captured.length,
        owner: ownerRef.current,
        uid: user.id,
        alreadyMigrated: migratedUidRef.current === user.id,
      });
      if (action === "migrate" || action === "keep") {
        // Loop19-2 M-B19: allSettled, not Promise.all — an early
        // rejection abandoned the still-flying uploads, which
        // then landed over an authoritative apply / toggle
        // delete with no cleanup ever issued (the supersede
        // check below was only reached on full success). Now
        // every upload settles first; failures are tracked so
        // the reconcile retries them (or the cleanup undoes
        // the batch over a superseding apply) before any
        // error/synced report.
        const uploadResults = await Promise.allSettled(
          captured.map((item) => writeFavorite(item, user.id)));
        if (currentUidRef.current !== user.id) return false; // switched mid-write (m5)
        uploadResults.forEach((r, i) => {
          if (r.status === "rejected")
            trackFailedCloudId(captured[i].id);
        });
        if (authoritativeApplyGenRef.current !== genAtSync) {
          // Authoritative apply superseded this sync while it
          // uploaded (M-A18 family): undo the captured upload
          // over it; the apply's list/status stand.
          if (!(await runAbortCleanup(captured, user.id))) {
            if (currentUidRef.current === user.id) {
              setSyncStatus("error");
              setSyncMessage("Stored favorites could not be reconciled yet — sync incomplete, try again");
            }
            return false;
          }
        } else {
        ownerRef.current = user.id;
        preserveStoredRef.current = false; // sync claims the slot (m4)
        migratedUidRef.current = user.id;
        // wasEmpty stays true: anonymous device favorites still
        // migrate at load if it has not landed yet (M2).
        remoteAppliedRef.current = { uid: user.id, wasEmpty: true };
        // Reconcile toggles made during the upload (M-B18):
        // additions/metadata changes written, removals deleted
        // again (the upload may have re-written a just-removed
        // favorite after its delete), earlier failed toggle
        // ids included; loops over toggles during the
        // reconcile writes themselves.
        const reconcile = await reconcileClaimDelta(captured, user.id);
        if (currentUidRef.current !== user.id) return false;
        if (!reconcile.ok) {
          setSyncStatus("error");
          setSyncMessage("Favorites could not be uploaded yet — sync incomplete, try again");
          return false;
        }
        // Loop16-2 M-B16: claiming the slot with the partial
        // list must trigger (and await) the stored-list
        // recovery — syncNow never called updateItems on this
        // path, so no persist attempt ever ran the retry and
        // "synced successfully" stood over unread stored
        // favorites the next launch then discarded. Recovered
        // items upload inside the retry flight.
        // Loop17-2 M-B17: await an in-flight flight too, and
        // re-check preserve — the retry's owner-mismatch branch
        // can re-arm it (previous account's unread list) after
        // this claim cleared it; "synced" must not stand while
        // local persist is blocked by that preserve.
        if (readFailedRef.current || readRetryPromiseRef.current) {
          const recovered = await retryReadAfterFailure();
          if (currentUidRef.current !== user.id) return false;
          if (authoritativeApplyGenRef.current !== genAtSync) {
            // M-A19: reconcile-written items are stale writes
            // over the apply too — include them in cleanup.
            if (!(await runAbortCleanup(
                  [...captured, ...reconcile.written], user.id))) {
              if (currentUidRef.current === user.id) {
                setSyncStatus("error");
                setSyncMessage("Stored favorites could not be reconciled yet — sync incomplete, try again");
              }
              return false;
            }
          } else if (!recovered || readFailedRef.current || preserveStoredRef.current) {
            setSyncStatus("error");
            setSyncMessage(preserveStoredRef.current
              ? "Previous account's stored favorites are preserved on this device — local copy not saved yet, sync incomplete, try again"
              : "Stored favorites could not be read yet — sync incomplete, try again");
            return false;
          } else {
            // Toggles during the recovery await (M-B18 family):
            // reconcile again before "synced successfully" can
            // overwrite a toggle failure from that window.
            const reconcile2 = await reconcileClaimDelta(captured, user.id);
            if (currentUidRef.current !== user.id) return false;
            if (!reconcile2.ok) {
              setSyncStatus("error");
              setSyncMessage("Favorites could not be uploaded yet — sync incomplete, try again");
              return false;
            }
          }
        }
        }
      } else if (authoritativeApplyGenRef.current !== genAtSync) {
        // A snapshot apply superseded this sync during getDocs:
        // do not apply the possibly-stale getDocs list over it.
        // Reconcile toggles since that apply, then report.
        const baseline = authoritativeItemsRef.current?.uid === user.id
          ? authoritativeItemsRef.current.items : captured;
        const reconcile = await reconcileClaimDelta(baseline, user.id);
        if (currentUidRef.current !== user.id) return false;
        if (!reconcile.ok) {
          setSyncStatus("error");
          setSyncMessage("Favorites could not be uploaded yet — sync incomplete, try again");
          return false;
        }
      } else {
        ownerRef.current = user.id;
        preserveStoredRef.current = false; // sync claims the slot (m4)
        readFailedRef.current = false; // authoritative remote apply wins (M-B)
        if (remoteItems.length > 0) migratedUidRef.current = null;
        remoteAppliedRef.current = { uid: user.id, wasEmpty: remoteItems.length === 0 };
        // Loop17-2 M-A17: supersede any retry flight still in
        // its awaited recovered upload.
        authoritativeApplyGenRef.current++;
        authoritativeIdsRef.current = new Set(remoteItems.map((x) => x.id));
        authoritativeItemsRef.current = { uid: user.id, items: remoteItems }; // M-A18
        failedCloudIdsRef.current = new Set(); // screen = cloud + delta below
        updateItems(applyFavDelta(remoteItems, captured, itemsRef.current));
        // Await a retry flight this apply superseded: its
        // recovered-upload cleanup (deleting resurrected items)
        // must settle before "synced" (M-A17).
        if (readRetryPromiseRef.current) {
          const flightOk = await readRetryPromiseRef.current;
          if (currentUidRef.current !== user.id) return false;
          if (!flightOk) {
            setSyncStatus("error");
            setSyncMessage("Stored favorites could not be reconciled yet — sync incomplete, try again");
            return false;
          }
        }
        // Toggles during getDocs/flight (M-B18 family): their
        // local delta was replayed over the remote list, but a
        // failed toggle write must not be overwritten by
        // "synced successfully" — reconcile it (baseline =
        // captured ∪ remote, so only toggle divergence and
        // failed ids are written/deleted, not the whole list).
        const reconcile = await reconcileClaimDelta(
          mergeLoadedFavItems(captured, remoteItems), user.id);
        if (currentUidRef.current !== user.id) return false;
        if (!reconcile.ok) {
          setSyncStatus("error");
          setSyncMessage("Favorites could not be uploaded yet — sync incomplete, try again");
          return false;
        }
      }

      if (currentUidRef.current !== user.id) return false;
      if (preserveStoredRef.current) {
        // A retry landing during the awaits re-armed preserve:
        // local persist is blocked, so this is not synced.
        setSyncStatus("error");
        setSyncMessage("Previous account's stored favorites are preserved on this device — local copy not saved yet, sync incomplete, try again");
        return false;
      }
      if (failedCloudIdsRef.current.size > 0) {
        // A toggle write failed during the final awaits and
        // was not reconciled (M-B18): not synced.
        setSyncStatus("error");
        setSyncMessage("Favorites could not be uploaded yet — sync incomplete, try again");
        return false;
      }
      setSyncStatus("synced");
      setSyncMessage("Favorites synced successfully");
      return true;
    } catch {
      if (currentUidRef.current === user.id) {
        setSyncStatus("error");
        setSyncMessage(preserveStoredRef.current || readFailedRef.current
          ? "Cloud sync unavailable; held on screen only, not saved locally yet"
          : "Cloud sync unavailable; saved locally");
      }
      return false;
    }
  }, [user?.id, writeFavorite, updateItems, retryReadAfterFailure,
    runAbortCleanup, reconcileClaimDelta]);

  const toggleFav = useCallback(
    (item: FavItem) => {
      // From the ref, not the render closure: rapid toggles and
      // toggles during syncNow never build on a stale list (m2b).
      const current = itemsRef.current;
      const exists = current.some((favorite) => favorite.id === item.id);
      const updated = exists
        ? current.filter((favorite) => favorite.id !== item.id)
        : [...current, item];

      // Optimistic update: the UI responds immediately even if offline.
      // Anonymous list not yet reconciled (owner null, items
      // present): do not claim ownership on toggle, or the empty-
      // snapshot migration (M1) can no longer tell it apart from
      // this account's own list. The toggle's cloud write below
      // still happens; migration uploads the rest.
      if (user?.id && (ownerRef.current !== null || current.length === 0))
        ownerRef.current = user.id;
      updateItems(updated);

      if (!user?.id) {
        // Loop16-2 m-a: anonymous toggles under preserve /
        // read-failure surfaced nothing at all. A toggle with
        // items present claims the slot and persists (persist
        // gate) unless the stored list is still unread; an
        // emptied list under preserve stays held. Say which.
        if (readFailedRef.current) {
          setSyncStatus("error");
          setSyncMessage("Held on screen only — stored favorites could not be read yet, not saved locally yet");
        } else if (preserveStoredRef.current && updated.length === 0) {
          setSyncStatus("error");
          setSyncMessage("Held on screen only — previous account's stored favorites are preserved, not saved locally yet");
        } else if (preserveStoredRef.current) {
          setSyncStatus("synced");
          setSyncMessage("Saved locally");
        }
        return;
      }
      setSyncStatus("syncing");
      setSyncMessage("Syncing favorites…");
      const uid = user.id;
      const operation = exists
        ? deleteFavorite(item.id, uid)
        : writeFavorite(item, uid);
      // Toggle landing reconcile (loop18-2 M-B18 family): by
      // the time this write settles the screen may no longer
      // match its intent (rapid re-toggle, authoritative apply)
      // and another toggle's failure may still be divergent.
      // Report "synced" only when cloud matches the CURRENT
      // screen for this id and no earlier failure stands;
      // otherwise correct the cloud to the screen or keep the
      // honest error.
      const reportSynced = () => {
        setSyncStatus("synced");
        // Preserve slot (m4): local copy is held until this
        // account's snapshot/sync claims it — say so instead
        // of silently not persisting locally. Same while the
        // stored list is unread (loop16-2 m-a).
        setSyncMessage(preserveStoredRef.current || readFailedRef.current
          ? "Saved to cloud; local copy held until sync completes"
          : "Favorite saved to cloud");
      };
      const reportError = () => {
        setSyncStatus("error");
        // Loop16-2 m-a: never claim "Saved locally" when the
        // persist was suppressed (preserve / unread stored).
        setSyncMessage(preserveStoredRef.current || readFailedRef.current
          ? "Cloud sync unavailable; held on screen only, not saved locally yet"
          : "Saved locally; cloud sync unavailable");
      };
      const settle = async (ok: boolean) => {
        if (currentUidRef.current !== uid) return; // switched (m5)
        const intentHas = !exists;
        // Loop19-2 m-c19: a failed toggle write whose intent an
        // authoritative apply already landed (add Z failed but
        // snapshot [Z] applied; remove X delete failed but
        // snapshot [] applied) is cloud = screen — reporting
        // error + tracking the id was a false error until a
        // later reconcile cleared it.
        const authoritativeMatchesScreen = () => {
          const auth = authoritativeItemsRef.current;
          if (!auth || auth.uid !== uid) return false;
          const inAuth = auth.items.find((x) => x.id === item.id);
          const onScreenNow = itemsRef.current.find((x) => x.id === item.id);
          if (!!inAuth !== !!onScreenNow) return false;
          return !inAuth || !onScreenNow || favItemsEqual(inAuth, onScreenNow);
        };
        const reportSettled = () => {
          failedCloudIdsRef.current.delete(item.id);
          if (failedCloudIdsRef.current.size > 0) reportError();
          else reportSynced();
        };
        // Loop20-2 M-A20: the corrective write is itself an
        // awaited restore and was the last one not reconciled
        // against movement during its own flight. Capture the
        // authoritative generation before each corrective; if
        // the screen moved while it flew (authoritative apply
        // — gen bump — or a re-toggle), the corrective landed
        // AFTER that move and may have overwritten it, so the
        // next iteration must MIRROR the current screen to the
        // cloud instead of trusting intent match / the
        // authoritative list (add-Z corrective delete racing a
        // snapshot [Z] apply reported "synced" over cloud []
        // vs screen [Z]; mirror trace resurrects). Bounded
        // like cleanup; still moving at the bound = tracked
        // failure, never a silent divergent "synced".
        let landed = ok; // a write of ours reached the cloud
        // Loop21-2 M-A21: if this id is already tracked as a
        // failed/divergent cloud write (another settle's
        // corrective failed), neither this toggle's landed
        // write nor an authoritative match can clear it — both
        // may predate the landed divergent write that tracked
        // it (settle-add failing after settle-remove's delete
        // landed + corrective failed reported "synced" over
        // cloud [] vs screen [Z] on the pre-landing snapshot).
        // Mirror the CURRENT screen with a fresh write instead;
        // only that landing (screen stable) clears the tracked
        // id, and a failed mirror keeps the tracked error.
        let mustMirror = failedCloudIdsRef.current.has(item.id);
        for (let attempt = 0; attempt < 5; attempt++) {
          const onScreen = itemsRef.current.find((x) => x.id === item.id);
          const divergent = (!!onScreen !== intentHas) ||
            (!!onScreen && intentHas && !favItemsEqual(onScreen, item));
          if (!divergent && !mustMirror) {
            if (ok || authoritativeMatchesScreen()) reportSettled();
            else {
              trackFailedCloudId(item.id);
              reportError();
            }
            return;
          }
          // Screen moved on (or a corrective landed over a
          // move): correct the cloud to the CURRENT screen.
          const genBeforeCorrective = authoritativeApplyGenRef.current;
          const epochBeforeCorrective = failedCloudEpoch(item.id);
          try {
            if (onScreen) await writeFavorite(onScreen, uid);
            else await deleteFavorite(item.id, uid);
          } catch {
            if (currentUidRef.current !== uid) return;
            // The corrective did not land. An authoritative
            // match proves cloud = screen only when the
            // snapshot applied during this attempt (gen moved,
            // so it postdates every landed write of ours) or
            // nothing of ours ever landed; a snapshot from
            // before a landed divergent write proves nothing
            // (hunt: corrective-failure false "synced").
            // Loop21-2 M-A21 hunt: and never when the id stands
            // tracked — the tracked divergence may postdate
            // both arms above (another settle tracked it during
            // this flight, or this mirror was itself the retry
            // of a tracked id); keep the tracked error.
            // Loop22-2 U2: epoch must also be unchanged — a
            // track+clear during the flight is a divergence
            // event this failed corrective cannot vouch for.
            if (!failedCloudIdsRef.current.has(item.id) &&
                failedCloudEpoch(item.id) === epochBeforeCorrective &&
                (authoritativeApplyGenRef.current !== genBeforeCorrective ||
                !landed) && authoritativeMatchesScreen()) {
              reportSettled();
            } else {
              trackFailedCloudId(item.id);
              reportError();
            }
            return;
          }
          if (currentUidRef.current !== uid) return;
          landed = true;
          const nowOnScreen = itemsRef.current.find((x) => x.id === item.id);
          if (!!nowOnScreen === !!onScreen &&
              (!nowOnScreen || !onScreen ||
                favItemsEqual(nowOnScreen, onScreen)) &&
              failedCloudEpoch(item.id) === epochBeforeCorrective) {
            // Screen stable for this id across the corrective
            // flight (a gen move that left this id's screen
            // state untouched is fine: the corrective mirrored
            // exactly that state, last). Clearing a tracked id
            // is legitimate only when no track event happened
            // during the flight: epoch equality covers tracked-
            // before-and-unchanged and never-tracked, while any
            // track DURING the flight — including a RE-track of
            // an already-tracked id, invisible to the boolean
            // Set (loop22-2 U2) — may record a divergent write
            // that landed after ours, so fall through and
            // mirror once more instead.
            reportSettled();
            return;
          }
          mustMirror = true; // mirror the newest screen next pass
          ok = false;
        }
        if (currentUidRef.current !== uid) return;
        // Still moving at the bound: the last corrective landed
        // over a move, so neither intent nor the authoritative
        // list can prove cloud = screen — track + error.
        trackFailedCloudId(item.id);
        reportError();
      };
      operation.then(() => settle(true), () => settle(false));
    },
    [deleteFavorite, updateItems, user?.id, writeFavorite]
  );

  const removeFav = useCallback(
    (id: string) => {
      const removed = itemsRef.current.find((item) => item.id === id);
      if (!removed) return;
      toggleFav(removed);
    },
    [toggleFav]
  );

  const drugFavIds = items.filter((item) => item.type === "drug").map((item) => item.id);
  const antidoteFavIds = items.filter((item) => item.type === "antidote").map((item) => item.id);
  const calcFavIds = items.filter((item) => item.type === "calculator").map((item) => item.id);
  const infusionFavIds = items.filter((item) => item.type === "infusion").map((item) => item.id);
  const toolFavIds = items.filter((item) => item.type === "tool").map((item) => item.id);

  return (
    <FavoritesContext.Provider
      value={{
        items,
        isFav: useCallback((id: string) => items.some((item) => item.id === id), [items]),
        toggleFav,
        removeFav,
        syncNow,
        syncStatus,
        syncMessage,
        drugFavIds,
        antidoteFavIds,
        calcFavIds,
        infusionFavIds,
        toolFavIds,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error("useFavorites must be used within FavoritesProvider");
  return context;
}