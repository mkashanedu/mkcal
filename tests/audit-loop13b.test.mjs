/**
 * Re-audit loop 12-2 regression tests — FIX LOOP 13B
 * (emergency/identity). Wrong 1 / Misleading 4 / Minor 5 exact
 * scenarios vs compiled lib + source census for async guards.
 * Run: TMPDIR=~/workspace/.tmp-test node tests/audit-loop13b.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop13b-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/patientContext.ts", "lib/plausibility.ts", "lib/syncBackup.ts",
  "lib/ventCalc.ts", "lib/authSession.ts", "lib/epiTimer.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const PC = R("patientContext.js"), SB = R("syncBackup.js"),
  VC = R("ventCalc.js"), AS = R("authSession.js"), ET = R("epiTimer.js");
const src = (p) => readFileSync(join(appDir, p), "utf8");
const results = [];
const test = (name, fn) => { try { fn(); results.push(`PASS ${name}`); } catch (e) { results.push(`FAIL ${name}: ${e.message}`); } };

const prof = (w, a) => PC.applyProfile(PC.blankPatient, w, a);
const T0 = 1_700_000_000_000;
const step = (prev, next, tracker, opts = {}) => {
  const t = PC.identityTransition(prev, next, tracker, { nowMs: T0, ...opts });
  return { identity: t.identityChange, tracker: t.tracker };
};

// ── W1 AuthContext stale uid ─────────────────────────────────────
test("W1 slow getDoc for A cannot resurrect A after switch to B / sign-out", () => {
  const g = AS.createAuthGenerationGuard();
  const genA = g.begin("A");            // sign in A, getDoc slow
  const genB = g.begin("B");            // switch to B lands first
  assert.equal(g.isCurrent(genA, "A"), false, "A completion must be dropped");
  assert.equal(g.isCurrent(genB, "B"), true);
  const genOut = g.begin(null);         // sign out
  assert.equal(g.isCurrent(genB, "B"), false, "B completion after sign-out dropped");
  assert.equal(g.isCurrent(genOut, null), true);
  // imperative flows: apply only if Firebase current user matches
  assert.equal(AS.shouldApplyAuthResult("A", "B"), false);
  assert.equal(AS.shouldApplyAuthResult("A", null), false);
  assert.equal(AS.shouldApplyAuthResult("A", "A"), true);
});
test("W1 AuthContext: every setUser is generation/current-uid guarded (source)", () => {
  const a = src("context/AuthContext.tsx");
  assert.match(a, /createAuthGenerationGuard/);
  assert.match(a, /isCurrent\(generation, uid\)/);
  assert.doesNotMatch(a, /setUser\(await toAuthUser/);
  assert.doesNotMatch(a, /\.then\(setUser\)/);
  assert.match(a, /shouldApplyAuthResult\(authUser\.id, firebaseAuth\.currentUser/);
  assert.match(a, /if \(!firebaseAuth\.currentUser\)/); // logout guard
});

// ── M1 per-keystroke correction / completing ─────────────────────
test("M1 correction: arm -> clear -> type 1 -> 11 keeps identity (no wipe on 2nd digit)", () => {
  const a = prof(10, 5);
  let tr = { established: true, boundaryPending: false, establishedAtMs: T0 };
  const cleared = PC.applyWeightInput(a, "");
  let r = step(a, cleared, tr, { samePatientCorrection: true });
  assert.equal(r.identity, false); assert.equal(r.tracker.boundaryPending, true);
  const one = PC.applyWeightInput(cleared, "1");
  r = step(cleared, one, r.tracker, { samePatientCorrection: true, nowMs: T0 + 1000 });
  assert.equal(r.identity, false);
  assert.ok(r.tracker.typingSession, "consuming keystroke opens session, does not consume");
  const eleven = PC.applyWeightInput(one, "11");
  // even if the 60 s arm expired between digits, session exempts
  r = step(one, eleven, r.tracker, { nowMs: T0 + 2000 });
  assert.equal(r.identity, false, "second digit must not wipe code log");
  // settle consumes: boundary clears (both confirmed)
  const settled = PC.settleTypingSession(r.tracker, eleven);
  assert.equal(settled.boundaryPending, false);
  assert.equal(settled.typingSession, undefined);
  // after settle, a further unarmed change is identity again
  r = step(eleven, PC.applyWeightInput(eleven, "12"), settled, { nowMs: T0 + 3000 });
  assert.equal(r.identity, true);
});
test("M1 completing: weight-only, type age 1 -> 12 stays same patient; settle then change = identity", () => {
  const a = PC.applyWeightInput(PC.blankPatient, "10");
  let tr = { established: true, boundaryPending: false, establishedAtMs: T0 };
  const one = PC.applyAgeInput(a, "1");
  let r = step(a, one, tr, { nowMs: T0 + 1000 });
  assert.equal(r.identity, false);
  const twelve = PC.applyAgeInput(one, "12");
  r = step(one, twelve, r.tracker, { nowMs: T0 + 2000 });
  assert.equal(r.identity, false, "completing second digit exempt");
  const settled = PC.settleTypingSession(r.tracker, twelve);
  r = step(twelve, PC.applyAgeInput(twelve, "13"), settled, { nowMs: T0 + 3000 });
  assert.equal(r.identity, true);
});
test("M1 session expiry: digit after TYPING_SESSION_MS gap is identity (bounded)", () => {
  const a = PC.applyWeightInput(PC.blankPatient, "10");
  const one = PC.applyAgeInput(a, "1");
  let r = step(a, one, { established: true, boundaryPending: false, establishedAtMs: T0 }, { nowMs: T0 });
  const late = PC.applyAgeInput(one, "12");
  r = step(one, late, r.tracker, { nowMs: T0 + PC.TYPING_SESSION_MS + 1 });
  assert.equal(r.identity, true);
});
test("M1 completing session unconfined: weight change during age session = identity", () => {
  const a = PC.applyWeightInput(PC.blankPatient, "10");
  const one = PC.applyAgeInput(a, "1");
  let r = step(a, one, { established: true, boundaryPending: false, establishedAtMs: T0 }, { nowMs: T0 });
  r = step(one, PC.applyWeightInput(one, "20"), r.tracker, { nowMs: T0 + 1000 });
  assert.equal(r.identity, true);
});
test("M1 clear-only correction: no session, arm expiry leaves boundary (loop12 W1 kept)", () => {
  const a = prof(10, 5);
  const cleared = PC.applyWeightInput(a, "");
  let r = step(a, cleared, { established: true, boundaryPending: false, establishedAtMs: T0 },
    { samePatientCorrection: true });
  assert.equal(r.tracker.typingSession, undefined);
  assert.equal(r.tracker.boundaryPending, true);
  r = step(cleared, PC.applyWeightInput(cleared, "20"), r.tracker, { nowMs: T0 + 5 * 60 * 1000 });
  assert.equal(r.identity, true, "no composite across boundary");
});
test("M1 settle with a field blank keeps boundary (clear inside session)", () => {
  const a = prof(10, 5);
  const cleared = PC.applyWeightInput(a, "");
  let r = step(a, cleared, { established: true, boundaryPending: false, establishedAtMs: T0 },
    { samePatientCorrection: true });
  const one = PC.applyWeightInput(cleared, "1");
  r = step(cleared, one, r.tracker, { samePatientCorrection: true, nowMs: T0 + 1000 });
  const recleared = PC.applyWeightInput(one, "");
  r = step(one, recleared, r.tracker, { samePatientCorrection: true, nowMs: T0 + 2000 });
  const settled = PC.settleTypingSession(r.tracker, recleared);
  assert.equal(settled.boundaryPending, true, "blank field at settle = boundary stands");
});
test("M1 first establishment + boundary retype: one identity wipe per typing burst", () => {
  const one = PC.applyWeightInput(PC.blankPatient, "1");
  let r = step(PC.blankPatient, one, PC.initialIdentityTracker, { nowMs: T0 });
  assert.equal(r.identity, false);
  const eleven = PC.applyWeightInput(one, "11");
  r = step(one, eleven, r.tracker, { nowMs: T0 + 1000 });
  assert.equal(r.identity, false, "blank-patient 1->11 no wipe");
  // boundary: established cleared, type 2 (identity) then 20 (exempt)
  const a = prof(10, 5);
  const cleared = PC.applyWeightInput(a, "");
  r = step(a, cleared, { established: true, boundaryPending: false, establishedAtMs: T0 });
  assert.equal(r.identity, true);
  const two = PC.applyWeightInput(cleared, "2");
  r = step(cleared, two, r.tracker, { nowMs: T0 + 1000 });
  assert.equal(r.identity, true);
  r = step(two, PC.applyWeightInput(two, "20"), r.tracker, { nowMs: T0 + 2000 });
  assert.equal(r.identity, false, "second digit of new patient does not wipe again");
});
test("M1 WeightContext: settle debounce + manual finish commits (source)", () => {
  const w = src("context/WeightContext.tsx");
  assert.match(w, /scheduleSessionSettle/);
  assert.match(w, /settleTypingSession\(identityTracker\.current, patientRef\.current\)/);
  assert.match(w, /if \(!armed\) \{ settleSession\(\); disarmCorrection\(true\); return; \}/);
  assert.doesNotMatch(w, /correction && correctionExemptedConfirmedChange\(prev, next\)\) disarmCorrection/);
});

// ── M2 VentCalc resistance ───────────────────────────────────────
test("M2 Pplat<=PEEP warns incl. entered Pplat 0; resistance gated on Pplat>PEEP", () => {
  const w1 = VC.ventCrossFieldWarnings({ pinsp: 10, peep: 5, pplat: 3, totalPeep: 5 });
  assert.ok(w1.some((m) => m.startsWith("Driving pressure")), w1.join(";"));
  const w2 = VC.ventCrossFieldWarnings({ pinsp: 10, peep: 5, pplat: 0, totalPeep: 5 });
  assert.ok(w2.some((m) => m.startsWith("Driving pressure")), "Pplat 0 must warn: " + w2.join(";"));
  const ok = VC.ventCrossFieldWarnings({ pinsp: 10, peep: 5, pplat: 12, totalPeep: 5 });
  assert.ok(!ok.some((m) => m.startsWith("Driving pressure")));
  assert.match(src("components/features/VentCalcTool.tsx"), /ppeak > PPLAT && PPLAT > PEEP/);
});

// ── M3 Favorites toggle-before-load ──────────────────────────────
test("M3 launch-window toggle unions with stored favorites (none dropped)", () => {
  const stored = [{ id: "a" }, { id: "b" }];
  const merged = SB.mergeLoadedFavItems([{ id: "c" }], stored);
  assert.deepEqual(merged.map((x) => x.id), ["a", "b", "c"]);
  assert.deepEqual(SB.mergeLoadedFavItems([{ id: "a" }], stored).map((x) => x.id), ["a", "b"]);
  assert.deepEqual(SB.mergeLoadedFavItems([], stored).map((x) => x.id), ["a", "b"]);
  const f = src("context/FavoritesContext.tsx");
  assert.match(f, /mergeLoadedFavItems\(itemsRef\.current, stored\)/); // loop14B: ref-based merge + remote-applied flag
  assert.doesNotMatch(f, /prev\.length \? prev : stored/);
});

// ── M4 stale active profile typed-before-load ────────────────────
test("M4 typed-before-load clears stored active id unless set this session (source)", () => {
  const w = src("context/WeightContext.tsx");
  assert.match(w, /if \(!activeProfileIdRef\.current \|\|\s*\n?\s*!merged\.some/);
});

// ── m1 SIPA rounding ─────────────────────────────────────────────
test("m1 SIPA compares unrounded: 1.224/0.904/1.004 above threshold", () => {
  assert.ok(1.224 > 1.22 && +(1.224).toFixed(2) === 1.22);
  assert.ok(0.904 > 0.9 && +(0.904).toFixed(2) === 0.9);
  assert.ok(1.004 > 1.0 && +(1.004).toFixed(2) === 1.0);
  const t = src("app/tool/[id].tsx");
  assert.match(t, /sipaAlert = sipaSiRaw!==null&&sipaThresholdVal!==null&&sipaSiRaw>sipaThresholdVal/);
});

// ── m2 load-race group ───────────────────────────────────────────
test("m2 theme dirty / tracer ops / bundle dirty / growth defer (source)", () => {
  const th = src("context/ThemeContext.tsx");
  assert.match(th, /themeDirtyRef\.current = true/);
  assert.match(th, /if \(themeDirtyRef\.current\) return/);
  const tr = src("components/safety/TracerChecklists.tsx");
  assert.match(tr, /preLoadOpsRef/);
  assert.match(tr, /if \(op\.reset\) \{ merged\.clear\(\); resetSeen = true; \}/); // loop14B m6 net-zero semantics
  assert.match(tr, /if \(!loadedRef\.current\) return; \/\/ op recorded/);
  const t = src("app/tool/[id].tsx");
  assert.match(t, /bundleDirtyRef/);
  assert.match(t, /dirtyMerge\("fasthug"/);
  assert.match(t, /markBundleDirty\("fasthug",i,!fasthugChecked\[i\]\)/);
  assert.match(t, /growthDirtyBeforeLoadRef\.current = true; return;/);
});

// ── m3 drawer profileName ────────────────────────────────────────
test("m3 AppDrawer profileName resets on identity change (source)", () => {
  assert.match(src("components/AppDrawer.tsx"),
    /usePatientChangeReset\(\(\) => \{\s*setProfileName\(""\);\s*setProfileSaveMessage\(""\);\s*\}, "identity"\)/); // loop28B: save message identity-bound too
});

// ── m4 epi interval mid-code ─────────────────────────────────────
test("m4 epi interval change recomputes from anchor", () => {
  // q5 -> q3 after 200 s: due now, next deadline anchor+360 s
  let r = ET.recomputeEpiDeadline(T0, 180, T0 + 200_000);
  assert.equal(r.due, true); assert.equal(r.deadlineMs, T0 + 360_000);
  // q3 -> q5 after 200 s: deadline anchor+300 s, not due
  r = ET.recomputeEpiDeadline(T0, 300, T0 + 200_000);
  assert.equal(r.due, false); assert.equal(r.deadlineMs, T0 + 300_000);
  // long background: whole-interval catch-up
  r = ET.recomputeEpiDeadline(T0, 180, T0 + 1000_000);
  assert.equal(r.due, true); assert.equal(r.deadlineMs, T0 + 1080_000);
  const e = src("app/(tabs)/emergency.tsx");
  assert.match(e, /epiAnchorRef\.current = Date\.now\(\)/); // markEpiGiven anchor
  assert.match(e, /recomputeEpiDeadline\(epiAnchorRef\.current, epiIntervalSec, now\)/);
});

// ── m5 Favorites async owner ─────────────────────────────────────
test("m5 Favorites async completions recheck current uid (source)", () => {
  const f = src("context/FavoritesContext.tsx");
  assert.match(f, /if \(currentUidRef\.current !== user\.id\) return false; \/\/ switched mid-write/);
  assert.match(f, /if \(currentUidRef\.current !== uid\) return; \/\/ switched \(m5\)/);
  assert.match(f, /applyRemoteSnapshot\(remoteItems, user\.id\)/);
});

// ── Sweep census (async setState guards in scope) ────────────────
test("sweep: SyncBridge alive-guard + History/Preferences dirty/version guards present", () => {
  assert.match(src("components/SyncBridge.tsx"), /const alive = \(\) => sessionRef\.current === session && currentUidRef\.current === uid/);
  assert.match(src("context/HistoryContext.tsx"), /mergeLoadedHistory|localVersion/);
  assert.match(src("context/PreferencesContext.tsx"), /dirty/);
  assert.match(src("components/cardiac/DrainTracker.tsx"), /let alive = true/);
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
