/**
 * Re-audit loop 14-2 regression tests — FIX LOOP 15B
 * (identity/emergency). Misleading 3 / Minor 8 exact scenarios vs
 * compiled lib + source census for load races.
 * Run: TMPDIR=~/workspace/.tmp-test node tests/audit-loop15b.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop15b-"));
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

// ── M1 favorites migration order ─────────────────────────────────
test("M1 empty snapshot after load migrates anonymous favorites; same-owner empty applies", () => {
  const act = SB.favoritesSnapshotAction;
  // normal order: anonymous loaded (owner null), sign in, empty cloud
  assert.equal(act({ remoteCount: 0, localCount: 3, owner: null, uid: "u1", alreadyMigrated: false }), "migrate");
  // same owner, all deleted on another device: authoritative
  assert.equal(act({ remoteCount: 0, localCount: 3, owner: "u1", uid: "u1", alreadyMigrated: false }), "apply");
  // non-empty cloud replaces anonymous as claimed
  assert.equal(act({ remoteCount: 2, localCount: 3, owner: null, uid: "u1", alreadyMigrated: false }), "apply");
  // nothing local: nothing to migrate
  assert.equal(act({ remoteCount: 0, localCount: 0, owner: null, uid: "u1", alreadyMigrated: false }), "apply");
  // empty snapshot racing migration uploads: keep local, never wipe
  assert.equal(act({ remoteCount: 0, localCount: 3, owner: "u1", uid: "u1", alreadyMigrated: true }), "keep");
  const f = src("context/FavoritesContext.tsx");
  assert.match(f, /favoritesSnapshotAction\(/);
  assert.match(f, /action === "migrate"/);
  assert.match(f, /const uploads = Promise\.allSettled\(\s*local\.map\(\(item\) => writeFavorite\(item, uid\)\)\);/); // migration upload, awaited+checked (loop18B M-B17)
  // toggle must not claim ownership of an unreconciled anonymous list
  assert.match(f, /ownerRef\.current !== null \|\| current\.length === 0/);
});

// ── M2 read-failure clobber group ────────────────────────────────
test("M2 calc favorites / growth / profile roster read-failure guards (source)", () => {
  const w = src("context/WeightContext.tsx");
  assert.match(w, /favoritesPersistSuppressRef\.current = true/); // failed read arms suppress
  assert.match(w, /favoritesPersistSuppressRef\.current &&\s*!favoritesReplacedBeforeLoadRef\.current/); // dirty toggle-only suppressed, replace wins
  assert.match(w, /First ordinary toggle after a failed read: suppress/);
  assert.match(w, /profilesReadFailedRef\.current = true; \/\/ M2c/);
  assert.match(w, /const persistProfiles = useCallback/); // retry-read merge or suppress
  assert.match(w, /mergeProfileRoster\(stored, profilesRef\.current, MAX_PROFILES\)/);
  assert.match(w, /persistProfiles\(updated\);/);
  const t = src("app/tool/[id].tsx");
  assert.match(t, /growthPersistSuppressRef/);
  assert.match(t, /growthClearedBeforeLoadRef\.current\) \{\s*if \(growthDirtyBeforeLoadRef\.current\)/); // only clear-then-save persists on failed read
  assert.doesNotMatch(t, /\}\)\.catch\(\(\)=>\{\s*growthLoadedRef\.current = true;\s*if \(growthDirtyBeforeLoadRef\.current\)\s*AsyncStorage\.setItem/);
});

// ── M3 bundles midnight / I-O verdict lag / tracer date ──────────
test("M3 bundles date captured in state + midnight rollover reset; I/O clock tick (source)", () => {
  const t = src("app/tool/[id].tsx");
  assert.match(t, /const \[bundleDateStr,setBundleDateStr\] = useState/);
  assert.doesNotMatch(t, /const bundleDateStr = new Date\(\)\.toDateString\(\);/);
  assert.match(t, /setInterval\(\(\)=>\{\s*setClockTick/); // 60 s tick re-derives ioTodayStr
  assert.match(t, /Midnight rollover while mounted/);
  assert.match(t, /if \(hadTicks\) setBundlesStaleNotice\(true\)/);
  assert.match(t, /b\.date!==new Date\(\)\.toDateString\(\)/); // fresh date at load-landing
  const tr = src("components/safety/TracerChecklists.tsx");
  assert.match(tr, /date: tracerDateRef\.current, ticks:/); // date-bound storage
  assert.match(tr, /parsed\?\.date === new Date\(\)\.toDateString\(\)/); // stale/undated not restored
  assert.match(tr, /tracerStaleNotice/);
});

// ── m1 same-field toggle then append ─────────────────────────────
test("m1 exact probes: completing toggle then append on converted text is identity", () => {
  // age "1" yr -> months "12" -> append "2" = 122 months = 10.2 yr
  const a = PC.applyWeightInput(PC.blankPatient, "10");
  const one = PC.applyAgeInput(a, "1");
  let r = step(a, one, { established: true, boundaryPending: false, establishedAtMs: T0 }, { nowMs: T0 + 1000 });
  const toggled = PC.applyAgeUnit(one, "months");
  assert.equal(toggled.ageInput, "12");
  r = step(one, toggled, r.tracker, { nowMs: T0 + 2000 });
  assert.equal(r.identity, false, "toggle itself is not identity");
  assert.equal(r.tracker.typingSession.convertedFromUnit, "years");
  const appended = PC.applyAgeInput(toggled, "122");
  r = step(toggled, appended, r.tracker, { nowMs: T0 + 3000 });
  assert.equal(r.identity, true, "append on converted text must wipe (code log)");
  // weight "1" kg -> lbs "2.2" -> append "1" = 2.21 lbs
  const b = PC.applyAgeInput(PC.blankPatient, "5");
  const w1 = PC.applyWeightInput(b, "1");
  r = step(b, w1, { established: true, boundaryPending: false, establishedAtMs: T0 }, { nowMs: T0 + 1000 });
  const wt = PC.applyWeightUnit(w1, "lbs");
  r = step(w1, wt, r.tracker, { nowMs: T0 + 2000 });
  r = step(wt, PC.applyWeightInput(wt, wt.weightInput + "1"), r.tracker, { nowMs: T0 + 3000 });
  assert.equal(r.identity, true, "weight converted append is identity");
});
test("m1 toggle back to original unit clears flag; armed correction append stays exempt", () => {
  const a = PC.applyWeightInput(PC.blankPatient, "10");
  const one = PC.applyAgeInput(a, "1");
  let r = step(a, one, { established: true, boundaryPending: false, establishedAtMs: T0 }, { nowMs: T0 + 1000 });
  const months = PC.applyAgeUnit(one, "months");
  r = step(one, months, r.tracker, { nowMs: T0 + 2000 });
  const back = PC.applyAgeUnit(months, "years");
  r = step(months, back, r.tracker, { nowMs: T0 + 3000 });
  assert.equal(r.tracker.typingSession.convertedFromUnit, undefined);
  r = step(back, PC.applyAgeInput(back, "12"), r.tracker, { nowMs: T0 + 4000 });
  assert.equal(r.identity, false, "append in original unit stays exempt");
  // armed correction: explicit same-patient declaration, toggle + append exempt
  const p = prof(10, 5);
  const cleared = PC.applyWeightInput(p, "");
  r = step(p, cleared, { established: true, boundaryPending: false, establishedAtMs: T0 },
    { samePatientCorrection: true, nowMs: T0 });
  const eleven = PC.applyWeightInput(cleared, "11");
  r = step(cleared, eleven, r.tracker, { samePatientCorrection: true, nowMs: T0 + 1000 });
  const lbs = PC.applyWeightUnit(eleven, "lbs");
  r = step(eleven, lbs, r.tracker, { nowMs: T0 + 2000 });
  r = step(lbs, PC.applyWeightInput(lbs, lbs.weightInput + "0"), r.tracker,
    { samePatientCorrection: true, nowMs: T0 + 3000 });
  assert.equal(r.identity, false, "armed correction continues in lbs");
});

// ── m2 armed non-consuming other-field edit ──────────────────────
test("m2 exact probe: armed implausible other-field edit neither migrates nor extends session", () => {
  const p = prof(10, 5);
  const cleared = PC.applyWeightInput(p, "");
  let r = step(p, cleared, { established: true, boundaryPending: false, establishedAtMs: T0 },
    { samePatientCorrection: true, nowMs: T0 });
  const eleven = PC.applyWeightInput(cleared, "11");
  r = step(cleared, eleven, r.tracker, { samePatientCorrection: true, nowMs: T0 + 1000 });
  assert.equal(r.tracker.typingSession.field, "weight");
  const until = r.tracker.typingSession.untilMs;
  const badAge = PC.applyAgeInput(eleven, "99"); // implausible, non-consuming
  r = step(eleven, badAge, r.tracker, { samePatientCorrection: true, nowMs: T0 + 2000 });
  assert.equal(r.identity, false);
  assert.equal(r.tracker.typingSession.field, "weight", "session must not migrate to age");
  assert.equal(r.tracker.typingSession.untilMs, until, "session must not extend");
  // arm expired: backspace "99"->"9" is not exempt (age 5->9 wipes)
  r = step(badAge, PC.applyAgeInput(badAge, "9"), r.tracker, { nowMs: T0 + 3000 });
  assert.equal(r.identity, true);
  // clearing the other field while armed: same preservation
  const p2 = prof(10, 5);
  const c2 = PC.applyWeightInput(p2, "");
  r = step(p2, c2, { established: true, boundaryPending: false, establishedAtMs: T0 },
    { samePatientCorrection: true, nowMs: T0 });
  const e2 = PC.applyWeightInput(c2, "11");
  r = step(c2, e2, r.tracker, { samePatientCorrection: true, nowMs: T0 + 1000 });
  const until2 = r.tracker.typingSession.untilMs;
  r = step(e2, PC.applyAgeInput(e2, ""), r.tracker, { samePatientCorrection: true, nowMs: T0 + 2000 });
  assert.equal(r.tracker.typingSession.field, "weight");
  assert.equal(r.tracker.typingSession.untilMs, until2);
});

// ── m3 typing-session edges ──────────────────────────────────────
test("m3 clear-to-blank mid-session is exempt; retype stays in burst; settle guards", () => {
  const a = PC.applyWeightInput(PC.blankPatient, "10");
  const one = PC.applyAgeInput(a, "1");
  let r = step(a, one, { established: true, boundaryPending: false, establishedAtMs: T0 }, { nowMs: T0 + 1000 });
  const blank = PC.applyAgeInput(one, "");
  r = step(one, blank, r.tracker, { nowMs: T0 + 2000 });
  assert.equal(r.identity, false, "clearing typo mid-session must not wipe");
  assert.equal(r.tracker.boundaryPending, true, "boundary armed while blank");
  const five = PC.applyAgeInput(blank, "5");
  r = step(blank, five, r.tracker, { nowMs: T0 + 3000 });
  assert.equal(r.identity, false, "retype inside session exempt");
  const settled = PC.settleTypingSession(r.tracker, five, T0 + 4000);
  assert.equal(settled.boundaryPending, false, "both confirmed at settle clears boundary");
  // settle blank with surviving field: boundary stands
  const a2 = PC.applyWeightInput(PC.blankPatient, "10");
  const o2 = PC.applyAgeInput(a2, "1");
  r = step(a2, o2, { established: true, boundaryPending: false, establishedAtMs: T0 }, { nowMs: T0 + 1000 });
  const b2 = PC.applyAgeInput(o2, "");
  r = step(o2, b2, r.tracker, { nowMs: T0 + 2000 });
  assert.equal(PC.settleTypingSession(r.tracker, b2, T0 + 3000).boundaryPending, true);
});
test("m3 first-establishment clear-to-blank settles to fresh blank; decimal pause extends", () => {
  const one = PC.applyAgeInput(PC.blankPatient, "1");
  let r = step(PC.blankPatient, one, PC.initialIdentityTracker, { nowMs: T0 });
  assert.equal(r.identity, false);
  const blank = PC.applyAgeInput(one, "");
  r = step(one, blank, r.tracker, { nowMs: T0 + 1000 });
  assert.equal(r.identity, false, "first-establishment typo clear must not wipe");
  const settled = PC.settleTypingSession(r.tracker, blank, T0 + 2000);
  assert.equal(settled.established, false);
  assert.equal(settled.boundaryPending, false);
  r = step(blank, PC.applyAgeInput(blank, "11"), settled, { nowMs: T0 + 3000 });
  assert.equal(r.identity, false, "fresh first establishment after cleared typo");
  // decimal pause: "1" -> "1." extends, "1.5" after original expiry exempt
  const a = PC.applyWeightInput(PC.blankPatient, "10");
  const o = PC.applyAgeInput(a, "1");
  r = step(a, o, { established: true, boundaryPending: false, establishedAtMs: T0 }, { nowMs: T0 + 1000 });
  const until = r.tracker.typingSession.untilMs;
  const dot = PC.applyAgeInput(o, "1.");
  r = step(o, dot, r.tracker, { nowMs: T0 + 9000 });
  assert.ok(r.tracker.typingSession.untilMs > until, "decimal point extends session");
  r = step(dot, PC.applyAgeInput(dot, "1.5"), r.tracker, { nowMs: until + 5000 });
  assert.equal(r.identity, false, "1.5 after pause stays one burst");
});

// ── m4 favorites owner-mismatch persist ──────────────────────────
test("m4 owner-mismatch load preserves stored list until snapshot/sync claims slot (source)", () => {
  const f = src("context/FavoritesContext.tsx");
  assert.match(f, /preserveStoredRef\.current = true/);
  assert.match(f, /if \(preserveStoredRef\.current\) return; \/\/ m4/);
  assert.ok((f.match(/preserveStoredRef\.current = false/g) ?? []).length >= 3,
    "snapshot + both syncNow branches claim the slot");
});

// ── m5 favorites shape validation ────────────────────────────────
test("m5 malformed favorites items dropped at boundary, never upload as undefined", () => {
  const out = SB.sanitizeFavItems([
    { id: "a", type: "drug", label: "Adrenaline", color: "#F00" },
    { type: "drug", label: "No id" },
    { id: "b", label: "No type" },
    { id: "c", type: "bogus", label: "Bad type" },
    { id: "d", type: "tool", label: "" },
    { id: "a", type: "drug", label: "Duplicate" },
    "garbage", null, 42,
    { id: "e", type: "calculator", label: "Calc", updatedAt: "x", evil: 1 },
  ]);
  assert.deepEqual(out.map((x) => x.id), ["a", "e"]);
  assert.equal(out[1].color, "#64748B"); // missing color defaulted
  assert.equal("updatedAt" in out[1], false); // unknown fields stripped
  assert.deepEqual(SB.sanitizeFavItems("nope"), []);
  const f = src("context/FavoritesContext.tsx");
  assert.ok((f.match(/sanitizeFavItems\(/g) ?? []).length >= 3, "load + snapshot + syncNow sanitized");
});

// ── m6 unit toggle during sync pull ──────────────────────────────
test("m6 unit toggle does not bump mutationVersion; local unit preference wins over cloud (source)", () => {
  const w = src("context/WeightContext.tsx");
  assert.match(w, /if \(!\(opts\.unitToggle && sameConfirmedPatient\(prev, next\)\)\)\s*mutationVersion\.current \+= 1;/);
  assert.match(w, /unitPreferenceRef\.current\.weight \?\? b\.weightUnit/);
  assert.match(w, /unitPreferenceRef\.current\.age \?\? b\.ageUnit/);
  assert.match(w, /clearUnitPreference: true/); // reset clears preference
});

// ── m7 auth profile-doc writes + role pickers ────────────────────
test("m7 every profile-doc write uid-checked; login role pickers reset (source)", () => {
  const a = src("context/AuthContext.tsx");
  const guards = (a.match(/shouldApplyAuthResult\(result\.user\.uid, firebaseAuth\.currentUser\?\.uid\)/g) ?? []).length;
  assert.ok(guards >= 5, `register/updateProfile/social/redirect guards: ${guards}`);
  assert.match(a, /shouldApplyAuthResult\(user\.id, firebaseAuth\.currentUser\?\.uid\) && !isAccountDeleting\(user\.id\)\)\s*await setDoc\(doc\(firestore, "users", user\.id\)/);
  const l = src("app/login.tsx");
  assert.match(l, /setLRole\("rn"\); setRRole\("rn"\);/);
});

// ── m8 expired-session settle disarms ────────────────────────────
test("m8 transition settle of expired correction session disarms arm (source + lib)", () => {
  const w = src("context/WeightContext.tsx");
  assert.match(w, /prevSession\?\.kind === "correction" && !t\.tracker\.typingSession &&\s*!t\.identityChange\) disarmCorrection\(true\)/);
  // lib: toggle after expiry settles (session gone, boundary cleared)
  const p = prof(10, 5);
  const cleared = PC.applyWeightInput(p, "");
  let r = step(p, cleared, { established: true, boundaryPending: false, establishedAtMs: T0 },
    { samePatientCorrection: true, nowMs: T0 });
  const eleven = PC.applyWeightInput(cleared, "11");
  r = step(cleared, eleven, r.tracker, { samePatientCorrection: true, nowMs: T0 + 1000 });
  const late = T0 + 1000 + PC.TYPING_SESSION_MS + 1;
  r = step(eleven, PC.applyWeightUnit(eleven, "lbs"), r.tracker, { nowMs: late });
  assert.equal(r.tracker.typingSession, undefined);
  assert.equal(r.tracker.boundaryPending, false);
});

// ── regression: loop14 W1/M1 session confinement intact ──────────
test("regression W1/M1: other-field toggle preserves session; correction toggle survives", () => {
  const a = PC.applyWeightInput(PC.blankPatient, "10");
  const one = PC.applyAgeInput(a, "1");
  let r = step(a, one, { established: true, boundaryPending: false, establishedAtMs: T0 }, { nowMs: T0 + 1000 });
  const until = r.tracker.typingSession.untilMs;
  const toggled = PC.applyWeightUnit(one, "lbs");
  r = step(one, toggled, r.tracker, { nowMs: T0 + 2000 });
  assert.equal(r.tracker.typingSession.field, "age");
  assert.equal(r.tracker.typingSession.untilMs, until);
  assert.equal(r.tracker.typingSession.convertedFromUnit, undefined, "other-field toggle not converted");
  r = step(toggled, PC.applyWeightInput(toggled, toggled.weightInput + "0"), r.tracker, { nowMs: T0 + 3000 });
  assert.equal(r.identity, true, "220 lbs still identity");
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
