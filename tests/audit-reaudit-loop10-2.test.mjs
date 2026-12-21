/**
 * Re-audit loop 10-2 regression tests — FIX LOOP 11B
 * (identity/sync). W1-W5, M1-M6, m1-m5 exact scenarios vs compiled
 * lib + source census. Run: node tests/audit-reaudit-loop10-2.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-reaudit102-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/patientContext.ts", "lib/plausibility.ts",
  "lib/syncBackup.ts", "lib/ventCalc.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const PC = R("patientContext.js");
const PL = R("plausibility.js");
const SB = R("syncBackup.js");
const VC = R("ventCalc.js");
const src = (p) => readFileSync(join(appDir, p), "utf8");
const results = [];
const test = (name, fn) => { try { fn(); results.push(`PASS ${name}`); } catch (e) { results.push(`FAIL ${name}: ${e.message}`); } };

const prof = (w, a) => PC.applyProfile(PC.blankPatient, w, a);
function sim(steps) { // steps: [state, opts]
  let tracker = PC.initialIdentityTracker, prev = PC.blankPatient;
  const out = [];
  for (const [next, opts = {}] of steps) {
    const t = PC.identityTransition(prev, next, tracker, opts);
    tracker = t.tracker; out.push(t.identityChange); prev = next;
  }
  return { out, tracker };
}

// W1 correction arm bound/consumed/disarm
test("W1 consume rule: clear does not consume, retyped confirmed does; identical/toggle do not", () => {
  const a = prof(10, 5);
  const cleared = PC.applyWeightInput(a, "");
  assert.equal(PC.correctionExemptedConfirmedChange(a, cleared), false, "clear spans");
  assert.equal(PC.correctionExemptedConfirmedChange(cleared, PC.applyWeightInput(cleared, "12")), true, "retype consumes");
  assert.equal(PC.correctionExemptedConfirmedChange(a, prof(20, 5)), true, "direct change consumes");
  assert.equal(PC.correctionExemptedConfirmedChange(a, prof(10, 5)), false, "identical no consume");
  assert.equal(PC.correctionExemptedConfirmedChange(a, PC.applyWeightUnit(a, "lbs")), false, "toggle no consume");
});
test("W1 arm bound to identity epoch, disarmed on identity/explicit, blank arm refused (source)", () => {
  const ctx = src("context/WeightContext.tsx");
  assert.match(ctx, /correctionBoundEpoch\.current = identityEpochRef\.current/);
  assert.match(ctx, /correctionBoundEpoch\.current === identityEpochRef\.current/);
  assert.match(ctx, /if \(t\.identityChange \|\| opts\.identityChange\) disarmCorrection\(true\)/);
  assert.match(ctx, /scheduleSessionSettle\(\)/);
  assert.match(ctx, /No confirmed patient = nothing to correct/);
  assert.match(ctx, /disarmCorrection\(\); \/\/ import boundary kills the arm/);
});

// W2 fresh guards real snapshot
test("W2 history/prefs guards are real version refs; lastPush from fresh snapshots (source)", () => {
  const sb = src("components/SyncBridge.tsx");
  assert.match(sb, /const prefsVersion0 = prefs\.getPrefsVersion\(\)/);
  assert.match(sb, /const histVersion0 = hist\.getHistoryVersion\(\)/);
  assert.match(sb, /applySyncPreferences\(\s*\{ textSize: backup\.textSize, startupScreen: backup\.startupScreen \}, prefsVersion0\)/);
  assert.match(sb, /hist\.replaceAll\(backup\.history, histVersion0\)/);
  assert.ok(!/prefs\.textSize === prefs0/.test(sb), "stale closure guard gone");
  assert.ok(!/JSON\.stringify\(hist\.entries\) === histJson0/.test(sb), "stale hist guard gone");
  assert.match(sb, /calcFavorites: backup\.calcFavorites \?\? w\.getFavorites\(\)/);
  assert.match(sb, /history: backup\.history \?\? hist\.getEntries\(\)/);
  assert.match(src("context/HistoryContext.tsx"), /versionRef\.current !== expectedVersion\) return false/);
  assert.match(src("context/PreferencesContext.tsx"), /versionRef\.current !== expectedVersion\) return false/);
});

// W3 sign-out reset + sequence/account push guard + re-login pull
test("W3 pull state resets on sign-out; push serialized+sequence/account guarded (source)", () => {
  const sb = src("components/SyncBridge.tsx");
  const reset = sb.slice(sb.indexOf("prevUidRef.current !== uid"), sb.indexOf("}, [user?.id]);")); // loop12B: any uid change
  for (const k of ["pulledForUid.current = null", "pullOutcome.current = null",
    "pullInFlight.current = false", "lastPushJson.current = \"\"",
    "sessionRef.current += 1", "pushSeqRef.current += 1"])
    assert.ok(reset.includes(k), k);
  assert.match(sb, /pushChainRef\.current = pushChainRef\.current\.then/);
  assert.match(sb, /if \(seq !== pushSeqRef\.current\) return; \/\/ superseded/);
  assert.match(sb, /currentUidRef\.current !== uid \|\| sessionRef\.current !== session/);
  assert.match(sb, /if \(!alive\(\)\) return; \/\/ signed out \/ account switched/);
});

// W4 boundaryPending not consumed by toggle/identical
test("W4 clear -> unit toggle -> retype 20kg age kept: identity at clear AND retype", () => {
  const full = prof(10, 5);
  const cleared = PC.applyWeightInput(full, "");
  const toggled = PC.applyWeightUnit(cleared, "lbs");
  const retyped = PC.applyWeightInput(toggled, "44.1"); // ~20 kg
  const { out } = sim([[full], [cleared], [toggled], [retyped]]);
  assert.deepEqual(out, [false, true, false, true]);
});
test("W4 identical re-apply of age-only patient preserves boundaryPending", () => {
  const full = prof(10, 5);
  const cleared = PC.applyWeightInput(full, ""); // age-only, boundary
  const reapplied = PC.applySyncedPatient(cleared, { weightKg: 0, age: 5 });
  const retyped = PC.applyWeightInput(reapplied, "20");
  const { out, tracker } = sim([[full], [cleared], [reapplied, { identicalReapply: true }], [retyped]]);
  assert.deepEqual(out, [false, true, false, true]);
  assert.equal(tracker.boundaryPending, false);
});

// W5 deep-link first-eval reject, identity-bound
test("W5 deep-link consumed at first evaluation either way; no retry into later child (source)", () => {
  const calcs = src("app/(tabs)/calcs.tsx");
  assert.doesNotMatch(calcs, /prefillBoundEpochRef/); // loop12B m2 dead ref removed
  assert.match(calcs, /appliedPrefillRef\.current = prefillKey;/);
  assert.ok(!/retries once the patient confirms/.test(calcs), "retry path gone");
  assert.equal(SB.deepLinkPrefillAllowed(10, 0, false), false);
  assert.equal(SB.deepLinkPrefillAllowed(10, 10, true), true);
});

// M1 initial load epoch + favorites merge
test("M1 initial load bumps both epochs + mutation; favorites merge (source)", () => {
  const ctx = src("context/WeightContext.tsx");
  const load = ctx.slice(ctx.indexOf("Initial-load epoch"), ctx.indexOf("identityTracker.current = {", ctx.indexOf("Initial-load epoch")));
  assert.match(load, /mutationVersion\.current \+= 1/);
  assert.match(load, /identityEpochRef\.current \+= 1/);
  assert.match(load, /setPatientEpoch/);
  assert.match(ctx, /mergeLoadedFavorites\(/); // loop12B W2 union/replace-wins
});

// M2 sync dialog labels + corrupt patient fails pull
test("M2 age-only labelled; corrupt weight/age fails whole pull", () => {
  assert.equal(SB.syncPatientLabel(0, 5), "age 5 yr only (no weight)");
  assert.equal(SB.syncPatientLabel(10, null), "10 kg, no age");
  assert.equal(SB.syncPatientLabel(0, null), "no patient (cleared)");
  assert.equal(SB.validateSyncBackup({ weightKg: 1000, age: 5 }), null);
  assert.equal(SB.validateSyncBackup({ weightKg: 10, age: 100 }), null);
  assert.equal(SB.validateSyncBackup({ weightKg: "10", age: 5 }), null);
  const ok = SB.validateSyncBackup({ weightKg: 0, age: 5 });
  assert.deepEqual(ok.patient, { weightKg: 0, age: 5 });
  const typed = SB.localPatientLabel({ weightConfirmed: false, weightKg: 0, ageConfirmed: true, ageYears: 5, weightEntered: true, ageEntered: true });
  assert.match(typed, /age 5 yr only.*typed unconfirmed/);
});

// M3 census survivors
test("M3 AiAssistant/SyringeTimer/doseRevealed/HandoverAi reset on patient change (source)", () => {
  assert.match(src("components/ai/AiAssistant.tsx"), /usePatientChangeReset\(\(\) => \{\s*setVerifyOpen\(false\); setVDrugQuery\(""\); setVDrug\(null\);/);
  assert.match(src("components/features/SyringeTimerTool.tsx"), /usePatientChangeReset\(\(\) => \{\s*setQuery\(""\); setDrugId\(""\); setConcIdx\(0\); setDoseText\(""\);/);
  assert.match(src("app/drug/[id].tsx"), /usePatientChangeReset\(\(\) => \{ setDoseRevealed\(false\); setShowOtherBands\(false\); \}\)/); // M1: other-bands bhi reset
  const hand = src("components/cardiac/HandoverAi.tsx");
  assert.match(hand, /usePatientChangeReset\(\(\) => \{[\s\S]{0,160}setRaw\(""\); setFields\(\{\}\)/);
  assert.ok(!hand.includes("callAi("), "handover AI disabled 2026-12-13");
});

// M4 vent MAP/Pplat/driving, bands withheld on any cross warning
test("M4 MAP<PEEP, Pplat>PIP, driving<=0 warn; OI/OSI withheld on any cross warning", () => {
  assert.ok(VC.ventCrossFieldWarnings({ map: 4, peep: 10, fio2Fraction: 0.21, pao2: 100 })
    .some((m) => /below PEEP/.test(m)));
  assert.ok(VC.ventCrossFieldWarnings({ ppeak: 20, pplat: 25 })
    .some((m) => /above PIP/.test(m)));
  assert.ok(VC.ventCrossFieldWarnings({ pplat: 8, totalPeep: 10 })
    .some((m) => /Driving pressure -2/.test(m)));
  assert.ok(VC.ventCrossFieldWarnings({ pplat: 10, totalPeep: 10 })
    .some((m) => /zero\/negative/.test(m)));
  assert.deepEqual(VC.ventCrossFieldWarnings(
    { weightKg: 10, vtMl: 70, peep: 5, ppeak: 17, pplat: 15, totalPeep: 5, map: 9, fio2Fraction: 0.4, pao2: 90 }), []);
  const vent = src("components/VentilatorTool.tsx");
  assert.match(vent, /const oiBand = oi === null \|\| crossWithheld \? null/);
  assert.match(vent, /const osiBand = osi === null \|\| crossWithheld \? null/);
  assert.match(vent, /ok=\{drivingPressure > 0 && drivingPressure <= 15\}/);
});

// M5 SIPA bands
test("M5 SIPA just-below-band greens now amber; normal stays null", () => {
  for (const hr of [130, 135, 139])
    assert.equal(PL.sipaExtremeVitals(hr, 100, 5)?.level, "amber", `HR${hr}@5`);
  assert.equal(PL.sipaExtremeVitals(65, 100, 8)?.level, "amber", "HR65@8");
  assert.equal(PL.sipaExtremeVitals(65, 100, 10)?.level, "amber", "HR65@10");
  assert.equal(PL.sipaExtremeVitals(100, 110, 5), null);
  assert.equal(PL.sipaExtremeVitals(80, 110, 10), null);
  assert.equal(PL.sipaExtremeVitals(110, 120, 16), null);
});

// M6 completing-entry time bound
test("M6 completing within 15min same patient; hours later / unknown establishment = identity", () => {
  const t0 = 1_000_000;
  const wOnly = prof(10, -1), full = prof(10, 5);
  assert.deepEqual(sim([[wOnly, { nowMs: t0 }], [full, { nowMs: t0 + 5 * 60 * 1000 }]]).out, [false, false]);
  assert.deepEqual(sim([[wOnly, { nowMs: t0 }], [full, { nowMs: t0 + 3 * 3600 * 1000 }]]).out, [false, true]);
  // restored partial patient: tracker established, time unknown
  const t = PC.identityTransition(wOnly, full,
    { established: true, boundaryPending: false, establishedAtMs: undefined }, { nowMs: t0 });
  assert.equal(t.identityChange, true);
  assert.equal(PC.COMPLETING_ENTRY_WINDOW_MS, 15 * 60 * 1000);
});

// m1 typed + tombstone differs
test("m1 typed implausible + cloud tombstone requires confirm", () => {
  const local = { weightConfirmed: false, weightKg: 0, ageConfirmed: false, ageYears: 0, weightEntered: true, ageEntered: false };
  assert.equal(SB.syncedPatientDiffers(local, { weightKg: 0, age: null }), true);
  const blank = { ...local, weightEntered: false };
  assert.equal(SB.syncedPatientDiffers(blank, { weightKg: 10, age: 5 }), false, "blank restore silent");
});

// m2 history future/control, profile id/bidi
test("m2 future/control history rejected; profile id unique + bidi rejected (source)", () => {
  const base = { drugId: "x", drugName: "Drug", weightKg: 10, summary: "1 mg", at: Date.now() };
  assert.equal(SB.validSyncHistoryEntry(base), true);
  assert.equal(SB.validSyncHistoryEntry({ ...base, at: Date.now() + 100 * 365 * 86400e3 }), false);
  assert.equal(SB.validSyncHistoryEntry({ ...base, summary: "a\nb" }), false);
  assert.equal(SB.validSyncHistoryEntry({ ...base, drugName: "Dr\u202eg" }), false);
  const ctx = src("context/WeightContext.tsx");
  assert.match(ctx, /profileIdCounter\.current/);
  // Loop25B hunt: stale census — loop24B deleted the drifted
  // CONTROL_OR_BIDI_RE copies from WeightContext; the one
  // canonical gate in syncBackup is the shared rule now.
  assert.doesNotMatch(ctx, /CONTROL_OR_BIDI_RE/);
  assert.match(ctx, /canonicalCalcFavoriteIds/);
});

// m3 drain/IO inherit nothing + drain stale block
test("m3 drain delete-last/new-patient + I/O delete-last clear inputs; drain stale-day blocked (source)", () => {
  const drain = src("components/cardiac/DrainTracker.tsx");
  assert.match(drain, /setDrainSite\(DRAIN_SITES\[0\]\); \/\/ m3: next chart inherits nothing/);
  assert.match(drain, /if \(staleBlocked\) \{ setEntryError\("This chart contains entries from a previous day/);
  assert.match(drain, /Same patient — continue this chart today/);
  const tool = src("app/tool/[id].tsx");
  assert.match(tool, /setIoVolume\(""\); setIoTime\(""\); setIoKind\("in"\); setIoType\(IO_INTAKE_TYPES\[0\]\); setIoEntryError\(""\); \/\/ m3/);
});

// m4 emergency full reset + drug history debounce/age
test("m4 identity reset clears CPR counts/metronome; drug history debounced + age re-log (source)", () => {
  const em = src("app/(tabs)/emergency.tsx");
  assert.match(em, /const reset = useCallback\(\(\) => \{[\s\S]{0,200}setCprCycle\(0\);[\s\S]{0,120}setEpiCount\(0\);/);
  assert.match(em, /clearCodeState\(\); setPathway\("vf"\); cpr\.reset\(\);[\s\S]{0,160}setMetroOn\(false\)/);
  const drug = src("app/drug/[id].tsx");
  assert.match(drug, /const t = setTimeout\(\(\) => \{[\s\S]{0,400}addEntry/);
  assert.match(drug, /\}, \[drug\?\.id, weight, ageMonths\]\);/);
});

// m5 profile merge never drops stored; full roster save refused
test("m5 load merge keeps stored roster; full-roster save refused (source)", () => {
  const ctx = src("context/WeightContext.tsx");
  // Loop12B M5 stronger rule: mergeProfileRoster keeps stored AND
  // racing save (no slice(0,MAX) drop, no dangling active id).
  assert.equal((ctx.match(/mergeProfileRoster\(/g) || []).length, 8); // + patient-retry merges + loop28B recovery merges x2
  assert.doesNotMatch(ctx, /\.slice\(0, MAX_PROFILES\)/);
  assert.match(ctx, /if \(profilesRef\.current\.length >= MAX_PROFILES\) return "refused" as const;/);
});

console.log(results.join("\n"));
const fails = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - fails.length}/${results.length} passed`);
if (fails.length) process.exit(1);
