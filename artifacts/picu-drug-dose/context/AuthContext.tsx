/**
 * Firebase Auth context.
 *
 * Firebase owns the persistent session on web and native:
 * browserLocalPersistence on web, and AsyncStorage-backed persistence on
 * iOS/Android. Profile metadata such as clinical role is stored in Firestore.
 */
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

import { firebaseAuth, firestore } from "@/lib/firebase";
import { deleteAccount, isAccountDeleting, type DeletionOutcome } from "@/lib/accountDeletion";
import { createAuthGenerationGuard, shouldApplyAuthResult } from "@/lib/authSession";

export type ClinicalRole =
  | "physician"
  | "rn"
  | "respiratory_therapist"
  | "paramedic"
  | "other";

export const CLINICAL_ROLE_LABELS: Record<ClinicalRole, string> = {
  physician: "Physician / Medical Officer",
  rn: "Registered Nurse (RN)",
  respiratory_therapist: "Respiratory Therapist",
  paramedic: "Paramedic / EMS",
  other: "Other Clinical Professional",
};

export type AuthProvider = "local" | "google" | "apple";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: ClinicalRole;
  provider: AuthProvider;
}

interface AuthResult {
  success: boolean;
  error?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string, role?: ClinicalRole) => Promise<AuthResult>;
  register: (
    name: string,
    email: string,
    password: string,
    role: ClinicalRole
  ) => Promise<AuthResult>;
  loginSocial: (
    provider: "google" | "apple",
    name: string,
    email: string,
    role: ClinicalRole
  ) => Promise<AuthResult>;
  logout: () => Promise<void>;
  deleteMyAccount: (password: string) => Promise<DeletionOutcome>;
  updateRole: (role: ClinicalRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  isLoading: true,
  login: async () => ({ success: false }),
  register: async () => ({ success: false }),
  loginSocial: async () => ({ success: false }),
  logout: async () => {},
  deleteMyAccount: async () => ({ success: false, cloudDataDeleted: false, error: "Not signed in." }),
  updateRole: async () => {},
});

function getErrorMessage(error: unknown): string {
  const code = typeof error === "object" && error && "code" in error
    ? String((error as { code?: string }).code)
    : "";

  switch (code) {
    case "auth/email-already-in-use":
      return "An account with this email already exists.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email or password.";
    case "auth/weak-password":
      return "Password must be at least 6 characters.";
    case "auth/too-many-requests":
      return "Too many attempts. Please try again later.";
    case "auth/operation-not-allowed":
      return "Google sign-in is not enabled for this app yet. Use email and password, or ask the developer to enable Google in the Firebase console.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Google sign-in window was closed before finishing.";
    case "auth/popup-blocked":
      return "The browser blocked the Google sign-in window. Allow popups for this site and try again.";
    case "auth/argument-error":
    case "auth/operation-not-supported-in-this-environment":
      return "Google sign-in could not open in this browser. Please try again — or use email and password below.";
    case "auth/unauthorized-domain":
      return "This website is not authorised for sign-in yet. The developer must add it in the Firebase console (Authentication → Settings → Authorised domains).";
    default:
      return error instanceof Error ? error.message : "Authentication failed.";
  }
}

function providerFromUser(user: FirebaseUser): AuthProvider {
  const providerId = user.providerData[0]?.providerId;
  if (providerId === "google.com") return "google";
  if (providerId === "apple.com") return "apple";
  return "local";
}

async function toAuthUser(firebaseUser: FirebaseUser): Promise<AuthUser> {
  let data: Record<string, unknown> | undefined;
  try {
    const profileRef = doc(firestore, "users", firebaseUser.uid);
    const profile = await getDoc(profileRef);
    data = profile.data();
  } catch (error) {
    console.warn("[Auth] Could not load Firestore profile; using defaults.", error);
  }
  const role =
    data?.role === "physician" ||
    data?.role === "rn" ||
    data?.role === "respiratory_therapist" ||
    data?.role === "paramedic" ||
    data?.role === "other"
      ? data.role
      : "rn";

  return {
    id: firebaseUser.uid,
    name: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "Clinical User",
    email: firebaseUser.email || "",
    role,
    provider: providerFromUser(firebaseUser),
  };
}

/** Popup sign-in is unreliable on mobile browsers (it fails with
 *  auth/argument-error on Android Chrome / in-app WebViews), so Google
 *  sign-in uses the redirect flow there instead. */
function isMobileBrowser(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator?.userAgent ?? "";
  return /Android|webOS|iPhone|iPad|iPod|Mobile/i.test(ua) || window.innerWidth <= 820;
}

/** True when the web build is running inside an embedded environment —
 *  the Android APK's WebView, another app's in-app browser, or an
 *  installed standalone (home-screen) web app. Firebase refuses BOTH
 *  Google sign-in flows there (popup and redirect fail with
 *  auth/operation-not-supported-in-this-environment / auth/argument-error),
 *  so the login screen must not offer Google as if it works; email and
 *  password remain fully available.
 *
 *  The markers are the same ones UpdateChecker uses to recognise the
 *  installed wrapper: the injected window.PeadsCalNative bridge, the
 *  "PeadsCalApp/<version>" user-agent suffix, and the generic Android
 *  WebView "; wv)" user-agent marker. */
export function isEmbeddedBrowser(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const w = window as unknown as { PeadsCalNative?: unknown };
    if (w.PeadsCalNative) return true;
  } catch {
    // Bridge lookup threw — fall through to the UA checks.
  }
  let ua = "";
  try {
    ua = window.navigator?.userAgent ?? "";
  } catch {
    ua = "";
  }
  if (ua.includes("; wv)") || ua.includes("PeadsCalApp/")) return true;
  try {
    if (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(display-mode: standalone)").matches
    ) {
      return true;
    }
    const nav = window.navigator as Navigator & { standalone?: boolean };
    if (nav?.standalone === true) return true; // iOS home-screen web app
  } catch {
    // matchMedia unavailable — the UA/bridge checks above already ran.
  }
  return false;
}

const AUTH_ERROR_STORAGE_KEY = "peadscal_auth_error";

/** Remember a friendly auth error (e.g. from a failed redirect return)
 *  so the login screen can show it once instead of failing silently. */
function stashAuthError(message: string): void {
  try {
    sessionStorage.setItem(AUTH_ERROR_STORAGE_KEY, message);
  } catch {}
}

/** Read-and-clear a stashed auth error. Returns null when none is waiting. */
export function consumeStashedAuthError(): string | null {
  try {
    const message = sessionStorage.getItem(AUTH_ERROR_STORAGE_KEY);
    if (message) sessionStorage.removeItem(AUTH_ERROR_STORAGE_KEY);
    return message;
  } catch {
    return null;
  }
}

/** Imperative sign-in suppressed by a switch/sign-out during its
 *  awaits (loop13-2 m4): never report success for an account that
 *  is no longer the current one. */
const AUTH_INTERRUPTED = {
  success: false,
  error: "Sign-in was interrupted by an account change. Please try again.",
} as const;

const REDIRECT_FALLBACK_CODES = new Set([
  "auth/argument-error",
  "auth/popup-blocked",
  "auth/operation-not-supported-in-this-environment",
]);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // Generation guard (loop12-2 W1): a slow profile getDoc for
  // account A must never resurrect A after a switch to B or a
  // sign-out landed first. Every emission begins a generation;
  // async completions apply only while still current.
  const authGuardRef = useRef(createAuthGenerationGuard());
  // Returns whether the result was applied (loop13-2 m4): when a
  // switch/sign-out during the await suppresses it, imperative
  // callers must not report success or navigate as this account.
  // Applying also clears isLoading — beginning a new generation
  // here used to strand a listener completion's setIsLoading(false)
  // and leave isLoading stuck true.
  const applyAuthUser = useCallback((authUser: AuthUser): boolean => {
    if (!shouldApplyAuthResult(authUser.id, firebaseAuth.currentUser?.uid)) return false;
    authGuardRef.current.begin(authUser.id);
    setUser(authUser);
    setIsLoading(false);
    return true;
  }, []);

  useEffect(() => {
    return onAuthStateChanged(firebaseAuth, (firebaseUser) => {
      const generation = authGuardRef.current.begin(firebaseUser?.uid ?? null);
      if (!firebaseUser) {
        setUser(null);
        setIsLoading(false);
        return;
      }
      const uid = firebaseUser.uid;
      toAuthUser(firebaseUser)
        .then((authUser) => {
          if (authGuardRef.current.isCurrent(generation, uid)) setUser(authUser);
        })
        .catch(() => {
          if (!authGuardRef.current.isCurrent(generation, uid)) return;
          setUser({
            id: firebaseUser.uid,
            name: firebaseUser.displayName || "Clinical User",
            email: firebaseUser.email || "",
            role: "rn",
            provider: providerFromUser(firebaseUser),
          });
        })
        .finally(() => {
          if (authGuardRef.current.isCurrent(generation, uid)) setIsLoading(false);
        });
    });
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string, role: ClinicalRole) => {
      const trimmedName = name.trim();
      const trimmedEmail = email.trim().toLowerCase();
      if (!trimmedName) return { success: false, error: "Name is required." };

      try {
        const result = await createUserWithEmailAndPassword(
          firebaseAuth,
          trimmedEmail,
          password
        );
        // Profile-doc writes are uid-checked at write time
        // (loop14-2 m7): a switch/sign-out during the awaits must
        // not write this account's profile under a new session.
        // updateProfile rejection must not report failure for an
        // account that was created and signed in (loop15-2 m7) —
        // wrapped like the setDoc below it.
        try {
          if (shouldApplyAuthResult(result.user.uid, firebaseAuth.currentUser?.uid))
            await updateProfile(result.user, { displayName: trimmedName });
        } catch (error) {
          console.warn("[Auth] Account created, but profile name sync failed.", error);
        }
        try {
          if (shouldApplyAuthResult(result.user.uid, firebaseAuth.currentUser?.uid))
          await setDoc(
            doc(firestore, "users", result.user.uid),
            {
              uid: result.user.uid,
              name: trimmedName,
              email: trimmedEmail,
              role,
              createdAt: new Date().toISOString(),
            },
            { merge: true }
          );
        } catch (error) {
          console.warn("[Auth] Account created, but profile sync failed.", error);
        }
        if (!applyAuthUser({
          id: result.user.uid,
          name: trimmedName,
          email: trimmedEmail,
          role,
          provider: "local",
        })) return AUTH_INTERRUPTED; // switched/signed out during the awaits (m4)
        return { success: true };
      } catch (error) {
        return { success: false, error: getErrorMessage(error) };
      }
    },
    [applyAuthUser]
  );

  const login = useCallback(
    async (email: string, password: string, role?: ClinicalRole) => {
      try {
        const result = await signInWithEmailAndPassword(
          firebaseAuth,
          email.trim().toLowerCase(),
          password
        );
        if (role && shouldApplyAuthResult(result.user.uid, firebaseAuth.currentUser?.uid)) {
          try {
            await setDoc(doc(firestore, "users", result.user.uid), { role }, { merge: true });
          } catch (error) {
            console.warn("[Auth] Login succeeded, but role sync failed.", error);
          }
        }
        if (!applyAuthUser(await toAuthUser(result.user))) return AUTH_INTERRUPTED;
        return { success: true };
      } catch (error) {
        return { success: false, error: getErrorMessage(error) };
      }
    },
    [applyAuthUser]
  );

  const logout = useCallback(async () => {
    await signOut(firebaseAuth);
    // A new sign-in during the signOut await owns the state now.
    if (!firebaseAuth.currentUser) {
      authGuardRef.current.begin(null);
      setUser(null);
      setIsLoading(false); // never strand loading on sign-out (m4)
    }
  }, []);

  const deleteMyAccount = useCallback(async (password: string): Promise<DeletionOutcome> => {
    const current = firebaseAuth.currentUser;
    if (!current) return { success: false, cloudDataDeleted: false, error: "You are not signed in." };
    const res = await deleteAccount(current, password);
    if (res.success && !firebaseAuth.currentUser) {
      authGuardRef.current.begin(null);
      setUser(null);
      setIsLoading(false);
    }
    return res;
  }, []);

  const updateRole = useCallback(
    async (role: ClinicalRole) => {
      if (!user) return;
      try {
        if (shouldApplyAuthResult(user.id, firebaseAuth.currentUser?.uid) && !isAccountDeleting(user.id))
          await setDoc(doc(firestore, "users", user.id), { role }, { merge: true });
      } catch (error) {
        console.warn("[Auth] Role update could not be synced.", error);
      }
      // Functional + uid-checked: a switch during the await must
      // not stamp the old account's role onto the new user.
      if (shouldApplyAuthResult(user.id, firebaseAuth.currentUser?.uid))
        setUser((prev) => (prev && prev.id === user.id ? { ...prev, role } : prev));
    },
    [user]
  );

  const loginSocial = useCallback(
    async (provider: "google" | "apple", _name: string, _email: string, role: ClinicalRole) => {
      if (provider !== "google") {
        return {
          success: false,
          error: "Apple sign-in is not available yet. Use Google or email and password.",
        };
      }
      // Embedded environments (the APK's WebView, in-app browsers,
      // installed standalone web apps): Firebase refuses both Google
      // flows there, so fail fast with the way out instead of sending
      // the user into a flow that can only break. The login screen
      // hides the Google button in these environments; this guard is
      // the backstop for any other caller.
      if (isEmbeddedBrowser()) {
        return {
          success: false,
          error:
            "Google sign-in can't run inside the app. Use email & password — or open peadscal.netlify.app in your phone's Chrome browser to sign in with Google.",
        };
      }
      const googleProvider = new GoogleAuthProvider();
      googleProvider.setCustomParameters({ prompt: "select_account" });
      // Mobile browsers: redirect flow (popups fail there with
      // auth/argument-error). The mount effect below finishes the sign-in
      // when Google sends the user back.
      if (isMobileBrowser()) {
        try {
          sessionStorage.setItem("peadscal_google_role", role);
        } catch {}
        try {
          await signInWithRedirect(firebaseAuth, googleProvider);
          return { success: true };
        } catch (error) {
          return { success: false, error: getErrorMessage(error) };
        }
      }
      try {
        const result = await signInWithPopup(firebaseAuth, googleProvider);
        // Create/refresh the Firestore profile, preserving any existing role.
        try {
          const profileRef = doc(firestore, "users", result.user.uid);
          const existing = await getDoc(profileRef);
          if (shouldApplyAuthResult(result.user.uid, firebaseAuth.currentUser?.uid))
          await setDoc(
            profileRef,
            {
              uid: result.user.uid,
              name: result.user.displayName || "Clinical User",
              email: (result.user.email || "").toLowerCase(),
              provider: "google",
              ...(!existing.exists() ? { role, createdAt: new Date().toISOString() } : {}),
            },
            { merge: true }
          );
        } catch (error) {
          console.warn("[Auth] Google sign-in succeeded, but profile sync failed.", error);
        }
        if (!applyAuthUser(await toAuthUser(result.user))) return AUTH_INTERRUPTED;
        return { success: true };
      } catch (error) {
        const code =
          typeof error === "object" && error && "code" in error
            ? String((error as { code?: string }).code)
            : "";
        if (REDIRECT_FALLBACK_CODES.has(code)) {
          try {
            sessionStorage.setItem("peadscal_google_role", role);
            await signInWithRedirect(firebaseAuth, googleProvider);
            return { success: true };
          } catch {}
        }
        return { success: false, error: getErrorMessage(error) };
      }
    },
    [applyAuthUser]
  );

  // Finish a redirect-based Google sign-in (mobile browsers) on return.
  useEffect(() => {
    if (typeof window === "undefined") return;
    getRedirectResult(firebaseAuth)
      .then(async (result) => {
        if (!result?.user) return;
        let role: ClinicalRole = "rn";
        try {
          const saved = sessionStorage.getItem("peadscal_google_role");
          if (
            saved === "physician" ||
            saved === "rn" ||
            saved === "respiratory_therapist" ||
            saved === "paramedic" ||
            saved === "other"
          ) {
            role = saved;
          }
          sessionStorage.removeItem("peadscal_google_role");
        } catch {}
        try {
          const profileRef = doc(firestore, "users", result.user.uid);
          const existing = await getDoc(profileRef);
          if (shouldApplyAuthResult(result.user.uid, firebaseAuth.currentUser?.uid))
          await setDoc(
            profileRef,
            {
              uid: result.user.uid,
              name: result.user.displayName || "Clinical User",
              email: (result.user.email || "").toLowerCase(),
              provider: "google",
              ...(!existing.exists() ? { role, createdAt: new Date().toISOString() } : {}),
            },
            { merge: true }
          );
        } catch (error) {
          console.warn("[Auth] Google redirect sign-in succeeded, but profile sync failed.", error);
        }
        applyAuthUser(await toAuthUser(result.user));
      })
      .catch((error) => {
        // A redirect sign-in can fail AFTER Google sends the user back
        // (e.g. auth/unauthorized-domain). Never fail silently: stash
        // the friendly message so the login screen can show it once.
        // Only Firebase-coded errors are stashed — anything else is
        // environment noise, not a sign-in failure the user caused.
        const code =
          typeof error === "object" && error && "code" in error
            ? String((error as { code?: string }).code)
            : "";
        if (code) stashAuthError(getErrorMessage(error));
      });
  }, [applyAuthUser]);

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, register, loginSocial, logout, deleteMyAccount, updateRole }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}