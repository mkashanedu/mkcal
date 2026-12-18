/**
 * Re-audit loop 13-2 regression tests — FIX LOOP 14B
 * (identity/emergency). Wrong 1 / Misleading 4 / Minor 6 exact
 * scenarios vs compiled lib + source census for load races.
 * Run: TMPDIR=~/workspace/.tmp-test node tests/audit-loop14b.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop14b-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/patientContext.ts", "lib/plausibility.ts", "lib/syncBackup.ts",
  "lib/epiTimer.ts", "lib/authSession.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const PC = R("patientContext.js"), SB = R("syncBackup.js"), ET = R("epiTimer.js");
const src = (p) => readFileSync(join(appDir, p), "utf8");
const results = [];
const test = (name, fn) => { try { fn(); results.push(`PASS ${name}`); } catch (e) { results.push(`FAIL ${name}: ${e.message}`); } };

const prof = (w, a) => PC.applyProfile(PC.blankPatient, w, a);
const T0 = 1_700_000_000_000;
const step = (prev, next, tracker, opts = {}) => {
  const t = PC.identityTransition(prev, next, tracker, { nowMs: T0, ...opts });
  return { identity: t.identityChange, tracker: t.tracker };
};

// ── W1 session migration via unit toggle ─────────────────────────
test("W1 exact probe: age session + kg->lbs toggle cannot migrate; 22->220 lbs is identity", () => {
  const a = PC.applyWeightInput(PC.blankPatient, "10"); // weight-only 10 kg
  let tr = { established: true, boundaryPending: false, establishedAtMs: T0 };
  const one = PC.applyAgeInput(a, "1"); // completing, session=age
  let r = step(a, one, tr, { nowMs: T0 + 1000 });
  assert.equal(r.identity, false);
  assert.equal(r.tracker.typingSession.field, "age");
  const until = r.tracker.typingSession.untilMs;
  const toggled = PC.applyWeightUnit(one, "lbs"); // routine adjacent tap
  r = step(one, toggled, r.tracker, { nowMs: T0 + 2000 });
  assert.equal(r.identity, false, "toggle itself is not identity");
  assert.equal(r.tracker.typingSession.field, "age", "session must NOT migrate to weight");
  assert.equal(r.tracker.typingSession.untilMs, until, "toggle must not extend session");
  const drastic = PC.applyWeightInput(toggled, toggled.weightInput + "0"); // 22 -> 220 lbs
  assert.ok(Math.abs(drastic.weightKg - 99.8) < 0.1, `probe weight ${drastic.weightKg}`);
  r = step(toggled, drastic, r.tracker, { nowMs: T0 + 3000 });
  assert.equal(r.identity, true, "unarmed ~10x weight change must wipe (code log)");
});
test("W1 age-unit toggle during weight session neither migrates nor extends; weight append still exempt", () => {
  const a = PC.applyAgeInput(PC.blankPatient, "5"); // age-only
  let tr = { established: true, boundaryPending: false, establishedAtMs: T0 };
  const one = PC.applyWeightInput(a, "1"); // completing weight
  let r = step(a, one, tr, { nowMs: T0 + 1000 });
  assert.equal(r.tracker.typingSession.field, "weight");
  const until = r.tracker.typingSession.untilMs;
  const toggled = PC.applyAgeUnit(one, "months");
  r = step(one, toggled, r.tracker, { nowMs: T0 + 2000 });
  assert.equal(r.identity, false);
  assert.equal(r.tracker.typingSession.field, "weight");
  assert.equal(r.tracker.typingSession.untilMs, until);
  r = step(toggled, PC.applyWeightInput(toggled, "11"), r.tracker, { nowMs: T0 + 3000 });
  assert.equal(r.identity, false, "session-field append after toggle stays exempt");
});
test("W1 unarmed correction session is confined: other-field append after arm expiry is identity", () => {
  const a = prof(10, 5);
  const cleared = PC.applyWeightInput(a, "");
  let r = step(a, cleared, { established: true, boundaryPending: false, establishedAtMs: T0 },
    { samePatientCorrection: true });
  const eleven = PC.applyWeightInput(cleared, "11");
  r = step(cleared, eleven, r.tracker, { samePatientCorrection: true, nowMs: T0 + 1000 });
  assert.equal(r.tracker.typingSession.field, "weight");
  // arm expired: appending to age 5 -> 55 must not ride the weight session
  r = step(eleven, PC.applyAgeInput(eleven, "55"), r.tracker, { nowMs: T0 + 2000 });
  assert.equal(r.identity, true);
});

// ── M1 unit toggle wipes correction session / stranded boundary ──
test("M1 correction session survives kg/lbs toggle; settle consumes, next digit is identity", () => {
  const a = prof(10, 5);
  const cleared = PC.applyWeightInput(a, "");
  let r = step(a, cleared, { established: true, boundaryPending: false, establishedAtMs: T0 },
    { samePatientCorrection: true });
  const eleven = PC.applyWeightInput(cleared, "11");
  r = step(cleared, eleven, r.tracker, { samePatientCorrection: true, nowMs: T0 + 1000 });
  assert.equal(r.tracker.boundaryPending, true);
  const until = r.tracker.typingSession.untilMs;
  const toggled = PC.applyWeightUnit(eleven, "lbs");
  r = step(eleven, toggled, r.tracker, { nowMs: T0 + 2000 }); // toggle is not a manual edit
  assert.equal(r.identity, false);
  assert.ok(r.tracker.typingSession, "session must not be wiped by toggle");
  assert.equal(r.tracker.typingSession.field, "weight");
  assert.equal(r.tracker.typingSession.untilMs, until);
  // manual finish / debounce settle now actually consumes
  const settled = PC.settleTypingSession(r.tracker, toggled, T0 + 3000);
  assert.equal(settled.boundaryPending, false);
  assert.equal(settled.typingSession, undefined);
  r = step(toggled, PC.applyWeightInput(toggled, toggled.weightInput + "0"), settled,
    { nowMs: T0 + 4000 });
  assert.equal(r.identity, true, "post-settle change is identity again");
});
test("M1 same-value retype form (age 1->01) and age-unit toggle preserve completing session", () => {
  const a = PC.applyWeightInput(PC.blankPatient, "10");
  const one = PC.applyAgeInput(a, "1");
  let r = step(a, one, { established: true, boundaryPending: false, establishedAtMs: T0 },
    { nowMs: T0 + 1000 });
  const until = r.tracker.typingSession.untilMs;
  const retyped = PC.applyAgeInput(one, "01");
  r = step(one, retyped, r.tracker, { nowMs: T0 + 2000 });
  assert.equal(r.identity, false);
  assert.equal(r.tracker.typingSession?.field, "age", "retype form must not wipe session");
  assert.equal(r.tracker.typingSession.untilMs, until);
  const toggled = PC.applyAgeUnit(retyped, "months");
  r = step(retyped, toggled, r.tracker, { nowMs: T0 + 3000 });
  assert.equal(r.tracker.typingSession?.field, "age");
  assert.equal(r.tracker.typingSession.untilMs, until);
});
test("M1 expired session + unit toggle settles instead of stranding boundary", () => {
  const a = prof(10, 5);
  const cleared = PC.applyWeightInput(a, "");
  let r = step(a, cleared, { established: true, boundaryPending: false, establishedAtMs: T0 },
    { samePatientCorrection: true });
  const eleven = PC.applyWeightInput(cleared, "11");
  r = step(cleared, eleven, r.tracker, { samePatientCorrection: true, nowMs: T0 + 1000 });
  const late = T0 + 1000 + PC.TYPING_SESSION_MS + 1;
  r = step(eleven, PC.applyWeightUnit(eleven, "lbs"), r.tracker, { nowMs: late });
  assert.equal(r.identity, false);
  assert.equal(r.tracker.typingSession, undefined);
  assert.equal(r.tracker.boundaryPending, false, "expired session settles, boundary not stranded");
});
test("M1 related: weight-only correction settles, missing age then completes (bounded window)", () => {
  const a = PC.applyWeightInput(PC.blankPatient, "10"); // weight-only, restored (no establishedAt)
  const cleared = PC.applyWeightInput(a, "");
  let r = step(a, cleared, { established: true, boundaryPending: false },
    { samePatientCorrection: true, nowMs: T0 });
  const eleven = PC.applyWeightInput(cleared, "11");
  r = step(cleared, eleven, r.tracker, { samePatientCorrection: true, nowMs: T0 + 1000 });
  const settled = PC.settleTypingSession(r.tracker, eleven, T0 + 2000);
  assert.equal(settled.boundaryPending, false, "corrected field confirmed at settle clears boundary");
  assert.equal(settled.establishedAtMs, T0 + 2000, "settle re-establishes for completing window");
  r = step(eleven, PC.applyAgeInput(eleven, "5"), settled, { nowMs: T0 + 60_000 });
  assert.equal(r.identity, false, "adding missing age after correction is completing, not wipe");
  r = step(eleven, PC.applyAgeInput(eleven, "5"), settled,
    { nowMs: T0 + 2000 + PC.COMPLETING_ENTRY_WINDOW_MS + 1 });
  assert.equal(r.identity, true, "completing window stays bounded");
});
test("M1 related: settle with session field blank still leaves boundary (composite guard)", () => {
  const a = prof(10, 5);
  const cleared = PC.applyWeightInput(a, "");
  let r = step(a, cleared, { established: true, boundaryPending: false, establishedAtMs: T0 },
    { samePatientCorrection: true });
  const one = PC.applyWeightInput(cleared, "1");
  r = step(cleared, one, r.tracker, { samePatientCorrection: true, nowMs: T0 + 1000 });
  const recleared = PC.applyWeightInput(one, "");
  r = step(one, recleared, r.tracker, { samePatientCorrection: true, nowMs: T0 + 2000 });
  const settled = PC.settleTypingSession(r.tracker, recleared, T0 + 3000);
  assert.equal(settled.boundaryPending, true);
});
test("M1 WeightContext: settle debounce only reschedules when session opens/extends (source)", () => {
  const w = src("context/WeightContext.tsx");
  assert.match(w, /untilMs !== prevSessionUntil\) scheduleSessionSettle\(\)/);
});

// ── M2 favorites remote-before-load ──────────────────────────────
test("M2 remote-applied flag: snapshot before load wins; only empty-cloud device list migrates", () => {
  const mode = SB.favoritesLoadMergeMode;
  // deleted on another device: snapshot applied, stored owner = uid
  assert.equal(mode({ remoteApplied: true, remoteWasEmpty: false, storedOwner: "u1", uid: "u1" }), "keep-local");
  assert.equal(mode({ remoteApplied: true, remoteWasEmpty: true, storedOwner: "u1", uid: "u1" }), "keep-local",
    "empty snapshot for same owner is authoritative (all deleted)");
  // first sign-in migration: anonymous device favorites + empty cloud
  assert.equal(mode({ remoteApplied: true, remoteWasEmpty: true, storedOwner: null, uid: "u1" }), "migrate");
  assert.equal(mode({ remoteApplied: true, remoteWasEmpty: false, storedOwner: null, uid: "u1" }), "keep-local",
    "non-empty cloud replaces anonymous device favorites");
  assert.equal(mode({ remoteApplied: false, remoteWasEmpty: false, storedOwner: "u1", uid: "u1" }), "union");
  assert.equal(mode({ remoteApplied: true, remoteWasEmpty: false, storedOwner: null, uid: null }), "union");
  const f = src("context/FavoritesContext.tsx");
  assert.match(f, /remoteAppliedRef\.current = \{ uid, wasEmpty: remoteItems\.length === 0 \}/);
  assert.match(f, /mode === "keep-local"/);
  assert.match(f, /mode === "migrate"/);
  assert.match(f, /writeFavorite\(item, uid\)/); // migration upload
  assert.match(f, /if \(prev !== uid\) \{\s*remoteAppliedRef\.current = null/); // loop15B: block also resets migration-once
});

// ── M3 unit toggle before load ───────────────────────────────────
test("M3 unit toggle before load is not a patient mutation; dirty unit merges at load (source)", () => {
  const w = src("context/WeightContext.tsx");
  assert.match(w, /if \(next === prev\) return false;/); // already-selected unit tap = no-op
  assert.match(w, /opts\.unitToggle && !patientLoadedRef\.current && mutationVersion\.current === 0/);
  assert.match(w, /preLoadWeightUnitRef\.current = next\.weightUnit/);
  assert.match(w, /preLoadAgeUnitRef\.current = next\.ageUnit/);
  assert.match(w, /weightUnit: preLoadWeightUnitRef\.current \?\?/);
  assert.match(w, /ageUnit: preLoadAgeUnitRef\.current \?\?/);
  assert.match(w, /if \(dirtyUnits\) persist\(s\);/);
  assert.match(w, /\{ unitToggle: "weight" \}/);
  assert.match(w, /\{ unitToggle: "age" \}/);
});

// ── M4 drain / I-O clear-before-load ─────────────────────────────
test("M4 drain+I/O cleared-before-load wins; stored chart wins whole over typed fields (source)", () => {
  const d = src("components/cardiac/DrainTracker.tsx");
  assert.match(d, /clearedBeforeLoadRef\.current = true; \/\/ M4: clear wins over load/);
  assert.match(d, /if \(clearedBeforeLoadRef\.current\) \{/);
  assert.match(d, /setPatientLabel\(parsed\.patientLabel\);/); // stored wins whole, no composite
  assert.doesNotMatch(d, /setPatientLabel\(\(prev\) => prev === "" \? parsed\.patientLabel : prev\)/);
  const t = src("app/tool/[id].tsx");
  assert.match(t, /ioClearedBeforeLoadRef\.current = true; \/\/ M4\/M-B: explicit clear wins whole/); // loop16b: clear also wins after a failed read
  assert.match(t, /if\(ioClearedBeforeLoadRef\.current\)\{ ioLoadedRef\.current = true; setIoLoaded\(true\); return; \}/);
  assert.match(t, /setIoHours\(typeof parsed\.hours==="string"\?parsed\.hours:""\);/);
  assert.doesNotMatch(t, /setIoPatientLabel\(prev=>prev===""\?parsed\.patientLabel:prev\)/);
});

// ── m1 growth clear-then-save ────────────────────────────────────
test("m1 growth clear-then-save before load persists merged (source)", () => {
  const t = src("app/tool/[id].tsx");
  assert.match(t, /if \(growthDirtyBeforeLoadRef\.current\)\s*\n\s*AsyncStorage\.setItem\("growth_entries_v1",JSON\.stringify\(merged\)\)/);
  assert.doesNotMatch(t, /growthDirtyBeforeLoadRef\.current && !growthClearedBeforeLoadRef\.current/);
});

// ── m2 favorites persist / syncNow ───────────────────────────────
test("m2a favorites persist re-runs on loaded flip incl. early-return loads (source)", () => {
  const f = src("context/FavoritesContext.tsx");
  assert.match(f, /const \[loaded, setLoaded\] = useState\(false\);/);
  assert.match(f, /\}, \[items, loaded, retryReadAfterFailure\]\);/); // loop16b: retry-merge dep
  assert.match(f, /readFailedRef/); // failed-read guard (loop16b: suppress+retry, not once-only)
});
test("m2b syncNow toggle delta: additions survive, removals stay removed", () => {
  const a = { id: "a" }, b = { id: "b" }, c = { id: "c" };
  // toggle add c during getDocs; remote captured before it
  assert.deepEqual(SB.applyFavDelta([a, b], [a, b], [a, b, c]).map((x) => x.id), ["a", "b", "c"]);
  // toggle remove b during getDocs; union would resurrect it
  assert.deepEqual(SB.applyFavDelta([a, b], [a, b], [a]).map((x) => x.id), ["a"]);
  // no toggle: remote wins whole
  assert.deepEqual(SB.applyFavDelta([b], [a], [a]).map((x) => x.id), ["b"]);
  const f = src("context/FavoritesContext.tsx");
  assert.match(f, /const captured = itemsRef\.current;/);
  assert.match(f, /applyFavDelta\(remoteItems, captured, itemsRef\.current\)/);
  assert.match(f, /const current = itemsRef\.current;/); // toggle from ref
});

// ── m3 epi chips reachable mid-code ──────────────────────────────
test("m3 epi interval chips render while code runs; recompute from anchor", () => {
  const e = src("app/(tabs)/emergency.tsx");
  assert.doesNotMatch(e, /\{!cpr\.running && \(\s*\n\s*<View style=\{styles\.statusChips\}>/);
  assert.match(e, /recomputeEpiDeadline\(epiAnchorRef\.current, epiIntervalSec, now\)/);
  const r = ET.recomputeEpiDeadline(T0, 180, T0 + 200_000); // q5->q3 at 200 s
  assert.equal(r.due, true); assert.equal(r.deadlineMs, T0 + 360_000);
});

// ── m4 auth leftovers ────────────────────────────────────────────
test("m4 auth isLoading/imperative/login-screen leftovers (source)", () => {
  const a = src("context/AuthContext.tsx");
  assert.match(a, /const applyAuthUser = useCallback\(\(authUser: AuthUser\): boolean => \{/);
  assert.match(a, /setUser\(authUser\);\s*\n\s*setIsLoading\(false\);/);
  assert.equal((a.match(/return AUTH_INTERRUPTED;/g) || []).length, 3,
    "register+login+Google popup all fail when apply suppressed");
  assert.match(a, /setUser\(null\);\s*\n\s*setIsLoading\(false\); \/\/ never strand loading/);
  const l = src("app/login.tsx");
  assert.match(l, /setProfileRole\(user\?\.role \?\? "rn"\);/);
  assert.match(l, /prevUserIdRef\.current === uid/);
  assert.match(l, /setLEmail\(""\); setLPass\(""\);/);
  assert.match(l, /setEditingRole\(false\);/);
});

// ── m5 profile delete during reload ──────────────────────────────
test("m5 profile deleted during reloadProfiles is tombstoned for that reload (source)", () => {
  const w = src("context/WeightContext.tsx");
  // Loop28B m-a27: deletes while roster unread tombstone too.
  // Loop30-2 m-b29: deletes during a whole-roster replace
  // tombstone too, and the in-flight count settles in finally.
  // Loop31-2 m-c30: tombstone scoped to the replace epoch.
  assert.match(w, /if \(reloadInFlightRef\.current > 0 \|\| profilesReadFailedRef\.current \|\|\s+profileDataReplaceInFlightRef\.current\)\s+deletedDuringReloadRef\.current\.set\(id,/);
  assert.match(w, /stored = stored\.filter\(\(x\) => !tombstoned\.has\(x\.id\)\);/);
  assert.match(w, /reloadInFlightRef\.current \+= 1;/);
  assert.match(w, /finally \{\s+reloadInFlightRef\.current -= 1;/);
});

// ── m6 tracer / bundle net-zero pre-load toggle ──────────────────
test("m6 tracer tick-then-untick pre-load preserves stored; reset explicit (source)", () => {
  const tr = src("components/safety/TracerChecklists.tsx");
  assert.match(tr, /else if \(resetSeen\) merged\.delete\(op\.key\);/);
  assert.doesNotMatch(tr, /else merged\.delete\(op\.key\)/);
  assert.match(tr, /new Set\(tickedRef\.current\)/);
  const t = src("app/tool/[id].tsx");
  assert.match(t, /else bundleDirtyRef\.current\[list\]\.delete\(idx\);/); // bundle net-zero
  assert.match(t, /bundleResetRef\.current\.add\(list\)/);
});

// ── Sweep: load-race class across identity stores ────────────────
test("sweep census: every identity store has a pre-load guard (source)", () => {
  // Weight calc favorites: persist gated + dirty persisted at load settle
  const w = src("context/WeightContext.tsx");
  assert.match(w, /favoritesDirtyBeforeLoadRef\.current = true; return;/);
  assert.match(w, /favoritesReplacedBeforeLoadRef/);
  // History: explicit clear/replace wins whole, add blocked pre-load
  const h = src("context/HistoryContext.tsx");
  assert.match(h, /mergeLoadedHistory\(versionRef\.current/);
  assert.match(h, /if \(!loadedRef\.current\) return;/);
  // Preferences per-field dirty + serialized persist chain
  const p = src("context/PreferencesContext.tsx");
  assert.match(p, /dirtyRef\.current\.highAlertConfirm/);
  assert.match(p, /persistChainRef/);
  // Theme dirty wins
  assert.match(src("context/ThemeContext.tsx"), /if \(themeDirtyRef\.current\) return;/);
  // Drain/I-O/bundle/tracer/growth read-failure persist guards
  assert.match(src("components/cardiac/DrainTracker.tsx"), /loadFailedRef\.current && entries\.length === 0/);
  const t = src("app/tool/[id].tsx");
  assert.match(t, /ioLoadFailedRef\.current && !ioClearedBeforeLoadRef\.current/); // loop16b: any ordinary persist suppresses, not only empty chart
  assert.match(t, /bundlesLoadFailedRef\.current/);
  assert.match(src("components/safety/TracerChecklists.tsx"), /readFailed && !hadReset/);
  // Disclaimer/WhatsNew: load-only, UI hidden until load (no pre-load mutation)
  assert.match(src("components/DisclaimerModal.tsx"), /if \(!val\) setVisible\(true\);/);
  assert.match(src("components/WhatsNewCard.tsx"), /if \(seen !== entry\.version\) setVisible\(true\);/);
  // BackupTool staging generation-bound
  assert.match(src("components/features/BackupTool.tsx"), /generation-bound/);
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
