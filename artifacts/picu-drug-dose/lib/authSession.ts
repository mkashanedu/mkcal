/**
 * Auth emission generation guard (reaudit-loop12-2 W1).
 *
 * onAuthStateChanged fires per auth change, but resolving the
 * Firestore profile is async: sign in A (slow getDoc) -> switch to B
 * or sign out -> A's getDoc resolves last and must NOT resurrect A.
 * Every emission begins a new generation; an async completion may
 * apply only while its generation is still current AND its uid is
 * still the latest emitted uid.
 */
export interface AuthGenerationGuard {
  /** Record a new auth emission (uid, or null for sign-out).
   *  Returns the generation token for this emission. */
  begin: (uid: string | null) => number;
  /** True only if `generation` is the latest emission and `uid`
   *  is still the emitted uid. */
  isCurrent: (generation: number, uid: string | null) => boolean;
  currentUid: () => string | null;
}

export function createAuthGenerationGuard(): AuthGenerationGuard {
  let generation = 0;
  let uid: string | null = null;
  return {
    begin(nextUid) {
      uid = nextUid;
      generation += 1;
      return generation;
    },
    isCurrent(gen, forUid) {
      return gen === generation && forUid === uid;
    },
    currentUid: () => uid,
  };
}

/** Imperative flows (login/register/social/redirect) resolve after
 *  awaits during which a logout/switch may have happened: apply the
 *  result only if Firebase's current user is still that uid. */
export function shouldApplyAuthResult(
  capturedUid: string,
  currentUid: string | null | undefined,
): boolean {
  return !!capturedUid && capturedUid === currentUid;
}
