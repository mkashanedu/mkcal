/**
 * Re-audit loop 15-2 regression tests — FIX LOOP 16B
 * (identity/emergency). Misleading 2 / Minor 8 exact scenarios vs
 * compiled lib + source census for async persist guards.
 * Run: TMPDIR=~/workspace/.tmp-test node tests/audit-loop16b.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop16b-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/patientContext.ts", "lib/plausibility.ts", "lib/syncBackup.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const PC = R("patientContext.js"), SB = R("syncBackup.js");
const src = (p) => readFileSync(join(appDir, p), "utf8");
const results = [];
const test = (name, fn) => { try { fn(); results.push(`PASS ${name}`); } catch (e) { results.push(`FAIL ${name}: ${e.message}`); } };

const prof = (w, a) => PC.applyProfile(PC.blankPatient, w, a);
const T0 = 1_700_000_000_000;
const step = (prev, next, tracker, opts = {}) => {
  const t = PC.identityTransition(prev, next, tracker, { nowMs: T0, ...opts });
  return { identity: t.identityChange, tracker: t.tracker };
};

// ── M-A syncNow delete-all resurrection ──────────────────────────
test("M-A syncNow applies favoritesSnapshotAction: same-owner empty applies, migrate/keep upload", () => {
  const act = SB.favoritesSnapshotAction;
  // delete-all on another device raced by manual sync: apply, never upload
  assert.equal(act({ remoteCount: 0, localCount: 3, owner: "u1", uid: "u1", alreadyMigrated: false }), "apply");
  assert.equal(act({ remoteCount: 0, localCount: 3, owner: null, uid: "u1", alreadyMigrated: false }), "migrate");
  assert.equal(act({ remoteCount: 0, localCount: 3, owner: "u1", uid: "u1", alreadyMigrated: true }), "keep");
  const f = src("context/FavoritesContext.tsx");
  const syncNow = f.slice(f.indexOf("const syncNow"));
  assert.match(syncNow, /const action = favoritesSnapshotAction\(/);
  assert.match(syncNow, /if \(action === "migrate" \|\| action === "keep"\)/);
  assert.doesNotMatch(syncNow, /remoteItems\.length === 0 && captured\.length > 0/);
  // apply branch replays sync-window toggles as a delta over empty
  assert.match(syncNow, /applyFavDelta\(remoteItems, captured, itemsRef\.current\)/);
});

// ── M-B read-failure suppression is not once-only ────────────────
test("M-B no once-only suppression remains; every store suppress+retry-merges (source)", () => {
  const files = {
    fav: src("context/FavoritesContext.tsx"),
    weight: src("context/WeightContext.tsx"),
    tool: src("app/tool/[id].tsx"),
    tracer: src("components/safety/TracerChecklists.tsx"),
  };
  for (const [name, s] of Object.entries(files))
    assert.doesNotMatch(s, /suppressPersistOnce|suppress once|suppressed once/i, name);
  assert.match(files.fav, /retryReadAfterFailure/);
  // Loop25B: stale census updated — fix20-B wrapped the retry
  // in retryAndSurface (surfaces the flight result, strictly
  // stronger); suppress-and-return shape is unchanged.
  assert.match(files.fav, /const retryAndSurface = \(\) => \{[\s\S]*?retryReadAfterFailure\(\)\.then/);
  assert.match(files.fav, /if \(readFailedRef\.current\) \{ retryAndSurface\(\); return; \}/);
  assert.match(files.weight, /retryCalcFavoritesRead/);
  assert.match(files.tool, /retryGrowthRead/);
  assert.match(files.tool, /bundlesLoadFailedRef\.current\)\{/);
  assert.match(files.tool, /ioLoadFailedRef\.current && !ioClearedBeforeLoadRef\.current/);
  assert.match(files.tracer, /tracerReadFailedRef/);
  // explicit clear/replace still wins whole in each store
  assert.match(files.weight, /explicit replace wins \(M-B\)/);
  assert.match(files.tool, /explicit clear wins \(M-B\)/);
  assert.match(files.tracer, /explicitReset.*explicit clear wins \(M-B\)/s);
});
test("M-B retry merges union additions and replay only post-failure removals (source)", () => {
  const f = src("context/FavoritesContext.tsx");
  assert.match(f, /removedIds = new Set\(readFailedBaseRef\.current/);
  assert.match(f, /still unread: keep suppressing/);
  const w = src("context/WeightContext.tsx");
  assert.match(w, /favoritesReadFailedBaseRef\.current\.filter/);
  assert.match(w, /gen !== favoritesReplaceGenRef\.current/); // replace wins over in-flight retry
  const t = src("app/tool/[id].tsx");
  assert.match(t, /unticked since failure wins/);
  assert.match(t, /bundleExplicitResetRef\.current\.size>=4/); // reset-all wins whole
});

// ── m1 settle-blank keeps pre-existing boundary ──────────────────
test("m1 exact probe: reset -> type 1 -> clear -> settle keeps boundary; next entry is identity", () => {
  const p = prof(10, 5);
  let r = step(p, PC.blankPatient, { established: true, boundaryPending: false, establishedAtMs: T0 },
    { explicit: true, nowMs: T0 });
  assert.equal(r.tracker.boundaryPending, true);
  const one = PC.applyWeightInput(PC.blankPatient, "1");
  r = step(PC.blankPatient, one, r.tracker, { nowMs: T0 + 1000 });
  assert.equal(r.identity, true);
  assert.equal(r.tracker.typingSession.boundaryBeforeSession, true);
  const blank = PC.applyWeightInput(one, "");
  r = step(one, blank, r.tracker, { nowMs: T0 + 2000 });
  assert.equal(r.identity, false, "clear-to-blank stays in the burst");
  const settled = PC.settleTypingSession(r.tracker, blank, T0 + 3000);
  assert.equal(settled.established, false);
  assert.equal(settled.boundaryPending, true, "pre-existing boundary must survive settle-blank");
  r = step(blank, PC.applyWeightInput(blank, "20"), settled, { nowMs: T0 + 4000 });
  assert.equal(r.identity, true, "typing after blank window is a new patient");
});
test("m1 regression: first-establishment typo still settles to fresh blank", () => {
  const one = PC.applyAgeInput(PC.blankPatient, "1");
  let r = step(PC.blankPatient, one, PC.initialIdentityTracker, { nowMs: T0 });
  const blank = PC.applyAgeInput(one, "");
  r = step(one, blank, r.tracker, { nowMs: T0 + 1000 });
  const settled = PC.settleTypingSession(r.tracker, blank, T0 + 2000);
  assert.equal(settled.boundaryPending, false);
  r = step(blank, PC.applyAgeInput(blank, "11"), settled, { nowMs: T0 + 3000 });
  assert.equal(r.identity, false);
});

// ── m2 armed non-consuming edit preserves completing session ─────
test("m2 exact probe: armed implausible other-field edit preserves completing session exactly", () => {
  const a = PC.applyWeightInput(PC.blankPatient, "10");
  const one = PC.applyAgeInput(a, "1");
  let r = step(a, one, { established: true, boundaryPending: false, establishedAtMs: T0 },
    { nowMs: T0 + 1000 });
  assert.equal(r.tracker.typingSession.kind, "completing");
  const until = r.tracker.typingSession.untilMs;
  const badWeight = PC.applyWeightInput(one, "999"); // implausible, non-consuming
  r = step(one, badWeight, r.tracker, { samePatientCorrection: true, nowMs: T0 + 2000 });
  assert.equal(r.identity, false);
  assert.equal(r.tracker.typingSession.kind, "completing", "session must not be dropped");
  assert.equal(r.tracker.typingSession.field, "age");
  assert.equal(r.tracker.typingSession.untilMs, until, "session must not extend");
  assert.equal(r.tracker.boundaryPending, true, "lost weight arms the boundary");
  // confined append after arm expiry stays exempt inside the session
  const twelve = PC.applyAgeInput(badWeight, "12");
  r = step(badWeight, twelve, r.tracker, { nowMs: T0 + 3000 });
  assert.equal(r.identity, false);
  const settled = PC.settleTypingSession(r.tracker, twelve, T0 + 4000);
  assert.equal(settled.boundaryPending, true, "weight still missing: boundary stands");
});

// ── m3 decimal-pause extension capped ────────────────────────────
test("m3 alternating 1. / 1.0 cannot renew the session indefinitely", () => {
  const a = PC.applyWeightInput(PC.blankPatient, "10");
  const one = PC.applyAgeInput(a, "1");
  let r = step(a, one, { established: true, boundaryPending: false, establishedAtMs: T0 },
    { nowMs: T0 + 1000 });
  let cur = one;
  const fiddle = (text, at) => {
    const next = PC.applyAgeInput(cur, text);
    r = step(cur, next, r.tracker, { nowMs: at });
    cur = next;
    return r.tracker.typingSession.untilMs;
  };
  assert.equal(fiddle("1.", T0 + 9000), T0 + 19000); // extension 1
  assert.equal(fiddle("1.0", T0 + 18000), T0 + 28000); // extension 2
  assert.equal(fiddle("1.", T0 + 27000), T0 + 28000); // capped: no renewal
  assert.equal(fiddle("1.0", T0 + 27900), T0 + 28000); // capped
  // after the capped deadline an append is a new entry (identity)
  const appended = PC.applyAgeInput(cur, "1.05");
  r = step(cur, appended, r.tracker, { nowMs: T0 + 28500 });
  assert.equal(r.identity, true);
});
test("m3 regression: single decimal pause still extends for 1.5", () => {
  const a = PC.applyWeightInput(PC.blankPatient, "10");
  const one = PC.applyAgeInput(a, "1");
  let r = step(a, one, { established: true, boundaryPending: false, establishedAtMs: T0 },
    { nowMs: T0 + 1000 });
  const dot = PC.applyAgeInput(one, "1.");
  r = step(one, dot, r.tracker, { nowMs: T0 + 9000 });
  r = step(dot, PC.applyAgeInput(dot, "1.5"), r.tracker, { nowMs: T0 + 15000 });
  assert.equal(r.identity, false);
});

// ── m4 preserve flag clears on sign-out ──────────────────────────
test("m4 sign-out clears preserve, skips clear-persist, toggle surfaces held local copy (source)", () => {
  const f = src("context/FavoritesContext.tsx");
  assert.match(f, /if \(prev && !uid && preserveStoredRef\.current\)/);
  assert.match(f, /skipSignOutClearPersistRef\.current = true/);
  assert.match(f, /sign-out clear itself never erases the preserved list/);
  assert.match(f, /local copy held until sync completes/);
});

// ── m5 sanitize control/bidi ─────────────────────────────────────
test("m5 control/bidi chars rejected in id/label; optional fields dropped", () => {
  const out = SB.sanitizeFavItems([
    { id: "a\nb", type: "drug", label: "X" },
    { id: "ok1", type: "drug", label: "X\u202eY" },
    { id: "ok2", type: "drug", label: "Adrenaline", category: "a\u0007b",
      route: "IV", notes: "n\u2066x", color: "#F00" },
    { id: "ok3", type: "tool", label: "Calc", color: "red\n" },
  ]);
  assert.deepEqual(out.map((x) => x.id), ["ok2", "ok3"]);
  assert.equal(out[0].category, undefined);
  assert.equal(out[0].notes, undefined);
  assert.equal(out[0].route, "IV");
  assert.equal(out[1].color, "#64748B");
  // calc favorites in sync backup reject control ids too
  const v = SB.validateSyncBackup({ weightKg: 10, age: 5, calcFavorites: ["a\nb", "fine"] });
  assert.deepEqual(v.calcFavorites, ["fine"]);
});

// ── m6 patient read failure ──────────────────────────────────────
test("m6 patient persist suppresses after failed read until complete/explicit; retry restores (source)", () => {
  const w = src("context/WeightContext.tsx");
  assert.match(w, /patientReadFailedRef\.current = true; \/\/ m6: stored patient unread/);
  assert.match(w, /explicitBoundary \|\| \(s\.weightConfirmed && s\.ageConfirmed\)/);
  assert.match(w, /persist\(next, !!opts\.identityChange\)/);
  assert.match(w, /const retryPatientRead = useCallback/);
  assert.match(w, /partial typed patient: keep suppressing/);
  assert.match(w, /else if \(!patientReadFailedRef\.current\) AsyncStorage\.removeItem\("picu_active_profile"\)/);
});

// ── m7 register updateProfile rejection ──────────────────────────
test("m7 register updateProfile wrapped; account-created success stands (source)", () => {
  const a = src("context/AuthContext.tsx");
  assert.match(a, /try \{\s*if \(shouldApplyAuthResult\(result\.user\.uid, firebaseAuth\.currentUser\?\.uid\)\)\s*await updateProfile/);
  assert.match(a, /Account created, but profile name sync failed/);
});

// ── m8 stale notices clear; profiles retry race ──────────────────
test("m8 stale notices clear on first tick/reset; profiles retry gen-guarded (source)", () => {
  const t = src("app/tool/[id].tsx");
  assert.match(t, /markBundleDirty = \(list:string,idx:number,val:boolean\)=>\{\s*setBundlesStaleNotice\(false\)/);
  assert.match(t, /markBundleReset = \(list:string,len:number\)=>\{\s*setBundlesStaleNotice\(false\)/);
  const tr = src("components/safety/TracerChecklists.tsx");
  assert.ok((tr.match(/setTracerStaleNotice\(false\)/g) ?? []).length >= 2,
    "tracer notice clears on toggle and reset");
  const w = src("context/WeightContext.tsx");
  assert.match(w, /gen !== reloadGenRef\.current \|\| !profilesReadFailedRef\.current/);
});

// ── regression: migration/sync semantics intact ──────────────────
test("regression: snapshot migration actions + syncNow delta unchanged", () => {
  const act = SB.favoritesSnapshotAction;
  assert.equal(act({ remoteCount: 2, localCount: 3, owner: null, uid: "u1", alreadyMigrated: false }), "apply");
  assert.equal(act({ remoteCount: 0, localCount: 0, owner: null, uid: "u1", alreadyMigrated: false }), "apply");
  const a = { id: "a" }, b = { id: "b" }, c = { id: "c" };
  assert.deepEqual(SB.applyFavDelta([], [a, b], [a, b, c]).map((x) => x.id), ["c"],
    "same-owner delete-all applies; sync-window addition survives");
  assert.deepEqual(SB.applyFavDelta([], [a, b], []).map((x) => x.id), []);
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
