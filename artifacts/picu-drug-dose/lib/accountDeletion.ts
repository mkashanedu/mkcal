/**
 * Real account deletion (Play requirement, J5 2026-12-20).
 *
 * Order matters:
 *  1. Block this uid's sync writes (SyncBridge + Favorites check the
 *     guard below) so a debounced push cannot recreate deleted docs.
 *  2. Reauthenticate (Firebase requires a recent login to delete a user).
 *  3. Delete every Firestore location the app writes for the uid —
 *     users/{uid}/favorites/*, users/{uid}/appBackup/data, users/{uid}
 *     (the only three; verified by grep over the app) — then READ BACK
 *     and confirm they are gone. An in-flight write issued before the
 *     guard can still land mid-deletion, so the delete+verify pass
 *     repeats up to 3 times.
 *  4. Only then delete the Firebase Auth user, and clear this device's
 *     PeadsCal storage.
 *
 * No server function is involved: the signed-in user deletes their own
 * documents under Firestore rules, so no admin credential exists in the
 * app or on Netlify. If a step fails, the caller is told exactly how
 * far it got — never a fake "deleted".
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  type User as FirebaseUser,
} from "firebase/auth";
import { collection, deleteDoc, doc, getDoc, getDocs, writeBatch } from "firebase/firestore";

import { firestore } from "@/lib/firebase";

const deletingUids = new Set<string>();

/** Sync writers must not write for a uid whose deletion has started. */
export function isAccountDeleting(uid: string | null | undefined): boolean {
  return !!uid && deletingUids.has(uid);
}

export interface DeletionOutcome {
  success: boolean;
  /** True when cloud data was already removed but a later step failed. */
  cloudDataDeleted: boolean;
  error?: string;
}

async function deleteCloudData(uid: string): Promise<void> {
  const favs = await getDocs(collection(firestore, "users", uid, "favorites"));
  for (let i = 0; i < favs.docs.length; i += 400) {
    const batch = writeBatch(firestore);
    favs.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
  await deleteDoc(doc(firestore, "users", uid, "appBackup", "data"));
  await deleteDoc(doc(firestore, "users", uid));
}

async function cloudDataGone(uid: string): Promise<boolean> {
  const [favs, backup, profile] = await Promise.all([
    getDocs(collection(firestore, "users", uid, "favorites")),
    getDoc(doc(firestore, "users", uid, "appBackup", "data")),
    getDoc(doc(firestore, "users", uid)),
  ]);
  return favs.empty && !backup.exists() && !profile.exists();
}

async function clearLocalData(): Promise<void> {
  // AsyncStorage is localStorage on web; clear both spellings plus the
  // session flags. The service-worker cache holds only the app shell.
  try { await AsyncStorage.clear(); } catch {}
  try { window.localStorage.clear(); } catch {}
  try { window.sessionStorage.clear(); } catch {}
}

/**
 * Delete `user`'s account. `password` is required for email/password
 * accounts; Google accounts reauthenticate in a popup (web browser —
 * Google sign-in cannot run inside the installed app, so a Google user
 * deletes from the website, which the delete-account page says).
 */
export async function deleteAccount(
  user: FirebaseUser,
  password: string
): Promise<DeletionOutcome> {
  const uid = user.uid;
  const providerId = user.providerData[0]?.providerId ?? "password";
  deletingUids.add(uid);
  let cloudDataDeleted = false;
  let cloudDeleteStarted = false;
  try {
    if (providerId === "google.com") {
      const p = new GoogleAuthProvider();
      p.setCustomParameters({ prompt: "select_account" });
      await reauthenticateWithPopup(user, p);
    } else {
      if (!user.email) throw new Error("This account has no email address to reauthenticate with.");
      if (!password) throw new Error("Enter your password to confirm deletion.");
      await reauthenticateWithCredential(
        user,
        EmailAuthProvider.credential(user.email, password)
      );
    }

    for (let attempt = 0; attempt < 3; attempt++) {
      cloudDeleteStarted = true;
      await deleteCloudData(uid);
      if (await cloudDataGone(uid)) { cloudDataDeleted = true; break; }
      // A write issued before the guard landed after the delete — wait
      // for stragglers, then delete again rather than claim success.
      await new Promise((r) => setTimeout(r, 700));
    }
    if (!cloudDataDeleted) {
      return {
        success: false,
        cloudDataDeleted: false,
        error:
          "Your cloud data could not be confirmed deleted (a sync write may still be landing). Nothing was claimed deleted — wait a minute and try again, or email mkstudio.support@gmail.com.",
      };
    }

    await deleteUser(user);
    await clearLocalData();
    return { success: true, cloudDataDeleted: true };
  } catch (error) {
    const code =
      typeof error === "object" && error && "code" in error
        ? String((error as { code?: string }).code)
        : "";
    // Only release the sync guard when nothing was deleted yet; after a
    // partial deletion sync stays blocked for this session so the app
    // cannot quietly re-upload what the user just deleted.
    if (!cloudDeleteStarted) deletingUids.delete(uid);
    const message =
      code === "auth/invalid-credential" || code === "auth/wrong-password"
        ? "That password is not correct. Nothing was deleted."
        : code === "auth/too-many-requests"
          ? "Too many attempts. Please try again later."
          : code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request"
            ? "The Google confirmation window was closed. Nothing was deleted."
            : code === "auth/operation-not-supported-in-this-environment" || code === "auth/argument-error"
              ? "Google confirmation cannot run inside the app. Open peadscal.netlify.app/delete-account in your phone's Chrome browser and delete there."
              : code === "auth/requires-recent-login"
                ? "Firebase needs a fresh sign-in first. Sign out, sign in again, then delete."
                : error instanceof Error
                  ? error.message
                  : "Deletion failed.";
    return {
      success: false,
      cloudDataDeleted,
      error: cloudDataDeleted
        ? `Your cloud data was deleted, but the account itself could not be removed: ${message} Try Delete again, or email mkstudio.support@gmail.com from the account email.`
        : message,
    };
  }
}
