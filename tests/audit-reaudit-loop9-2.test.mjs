/**
 * Re-audit loop 9-2 regression tests — FIX LOOP 10B
 * (identity/sync). W1-W4, M1-M6, m1-m5 exact scenarios vs compiled
 * lib + source census. Run: node tests/audit-reaudit-loop9-2.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-reaudit92-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/patientContext.ts", "lib/plausibility.ts", "lib/backup.ts",
  "lib/syncBackup.ts", "lib/ventCalc.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const PC = R("patientContext.js");
const PL = R("plausibility.js");
const BK = R("backup.js");
const SB = R("syncBackup.js");
const VC = R("ventCalc.js");
const src = (p) => readFileSync(join(appDir, p), "utf8");
const results = [];
const test = (name, fn) => { try { fn(); results.push(`PASS ${name}`); } catch (e) { results.push(`FAIL ${name}: ${e.message}`); } };

// Simulate WeightContext.update epoch decision with the pure machine.
function sim(states, optsList = []) {
  let tracker = PC.initialIdentityTracker;
  let prev = PC.blankPatient;
  const out = [];
  states.forEach((next, i) => {
    const t = PC.identityTransition(prev, next, tracker, optsList[i] ?? {});
    tracker = t.tracker;
    out.push(t.identityChange);
    prev = next;
  });
  return out;
}
const prof = (w, a) => PC.applyProfile(PC.blankPatient, w, a);

// W3 unnamed clear+retype is identity; reset clears age too
test("W3 unnamed A(10kg) clear -> B(20kg): identity at clear and retype", () => {
  const a = prof(10, -1);
  const cleared = PC.applyWeightInput(a, "");
  const b = PC.applyWeightInput(cleared, "20");
  // established via initial entry first
  assert.deepEqual(sim([a, cleared, b]), [false, true, true]);
});
test("W3 reset clears weight AND age (no composite next patient)", () => {
  const s = PC.resetWeightState(prof(10, 5));
  assert.equal(s.weightConfirmed, false); assert.equal(s.ageConfirmed, false);
  assert.equal(s.weightInput, ""); assert.equal(s.ageInput, "");
});
test("W3 direct unnamed change 10->20 identity; correction-armed is not", () => {
  assert.deepEqual(sim([prof(10, 5), prof(20, 5)]), [false, true]);
  assert.deepEqual(sim([prof(10, 5), prof(20, 5)], [{}, { samePatientCorrection: true }]), [false, false]);
  // clear+retype under correction also survives
  const a = prof(10, 5), c = PC.applyWeightInput(a, ""), b = PC.applyWeightInput(c, "12");
  assert.deepEqual(sim([a, c, b], [{}, { samePatientCorrection: true }, { samePatientCorrection: true }]),
    [false, false, false]);
});
test("completing entry (weight then age) is not identity; clear-weight+retype with age kept IS", () => {
  const wOnly = prof(10, -1), full = prof(10, 5);
  assert.deepEqual(sim([wOnly, full]), [false, false]);
  const cleared = PC.applyWeightInput(full, "");
  const retyped = PC.applyWeightInput(cleared, "20"); // age 5 still confirmed
  assert.deepEqual(sim([full, cleared, retyped]), [false, true, true]);
});

// W4 same-numbers switch identity; identical reapply not (m2)
test("W4 same-numbers profile switch identity; identical sync reapply not", () => {
  const a = prof(10, 5), b = prof(10, 5);
  assert.deepEqual(sim([a, b], [{}, { explicit: true }]), [false, true]);
  assert.deepEqual(sim([a, b], [{}, { identicalReapply: true }]), [false, false]);
  const ctx = src("context/WeightContext.tsx");
  assert.match(ctx, /if \(t\.identityChange\) \{[\s\S]{0,200}setPatientEpoch/, "identity bumps patientEpoch too");
  assert.match(ctx, /activeProfileIdRef\.current === id && profileMatchesPatient/, "switch to self no-op (m2)");
});

// W1 sync composite detection
test("W1 sync: local 10kg age-unknown + cloud 10kg/5yr differs (confirm)", () => {
  const local = { weightConfirmed: true, weightKg: 10, ageConfirmed: false, ageYears: 0, weightEntered: true, ageEntered: false };
  assert.equal(SB.syncedPatientDiffers(local, { weightKg: 10, age: 5 }), true);
  // mirror: local age-only + cloud weight
  const local2 = { weightConfirmed: false, weightKg: 0, ageConfirmed: true, ageYears: 5, weightEntered: false, ageEntered: true };
  assert.equal(SB.syncedPatientDiffers(local2, { weightKg: 10, age: 5 }), true);
  // typed implausible local replaced by cloud
  const local3 = { weightConfirmed: false, weightKg: 0, ageConfirmed: false, ageYears: 0, weightEntered: true, ageEntered: false };
  assert.equal(SB.syncedPatientDiffers(local3, { weightKg: 10, age: 5 }), true);
  // identical = no confirm; blank local + cloud = differs? blank has nothing to lose but
  // applying cloud to blank device is restore: differs true would prompt on new phone.
  const ident = { weightConfirmed: true, weightKg: 10, ageConfirmed: true, ageYears: 5, weightEntered: true, ageEntered: true };
  assert.equal(SB.syncedPatientDiffers(ident, { weightKg: 10, age: 5 }), false);
  const blank = { weightConfirmed: false, weightKg: 0, ageConfirmed: false, ageYears: 0, weightEntered: false, ageEntered: false };
  assert.equal(SB.syncedPatientDiffers(blank, { weightKg: 0, age: null }), false);
  assert.equal(SB.syncedPatientDiffers(blank, { weightKg: 10, age: 5 }), false, "blank device restore, no composite risk");
});

// W2 pull/push gate + declined applies nothing (source)
test("W2 aborted/failed pull never pushes; declined applies nothing", () => {
  assert.equal(SB.pullAllowsPush("aborted-mutation"), false);
  assert.equal(SB.pullAllowsPush("failed"), false);
  assert.equal(SB.pullAllowsPush(null), false);
  assert.equal(SB.pullAllowsPush("applied"), true);
  assert.equal(SB.pullAllowsPush("declined"), true);
  assert.equal(SB.pullAllowsPush("no-backup"), true);
  const sb = src("components/SyncBridge.tsx");
  assert.match(sb, /if \(!pullAllowsPush\(pullOutcome\.current\)\) return;/);
  const declinedBlock = sb.slice(sb.indexOf('outcome = "declined"') - 400, sb.indexOf('outcome = "declined"') + 200);
  assert.doesNotMatch(declinedBlock, /replaceFavorites|replaceAll|setTextSize/, "declined applies nothing");
  assert.match(sb, /lastPushUid/, "per-uid push state (m2)");
});

// M6 validation
test("M6 validateSyncBackup: bogus enums/history filtered, never throws", () => {
  const v = SB.validateSyncBackup({
    weightKg: 10, age: 5, textSize: "huge", startupScreen: "mars",
    calcFavorites: ["a", 42, null, "a", ""],
    history: [null, { drugId: 1 }, { drugId: "x", drugName: "X", weightKg: 10, summary: "s", at: 1 },
      { drugId: "y", drugName: "Y", weightKg: 999, summary: "s", at: 1 },
      { drugId: "z", drugName: "Z", weightKg: 10, summary: 5, at: 1 }],
  });
  assert.equal(v.textSize, null); assert.equal(v.startupScreen, null);
  assert.deepEqual(v.calcFavorites, ["a"]);
  assert.equal(v.history.length, 1); assert.equal(v.history[0].drugId, "x");
  assert.equal(SB.validateSyncBackup(null), null);
  assert.equal(SB.validateSyncBackup({ weightKg: 1000, age: 25 }), null); // loop11-B M2: corrupt patient fails whole pull
  const ctx = src("context/WeightContext.tsx");
  assert.match(ctx, /replaceFavorites[\s\S]{0,200}favoritesVersion\.current !== expectedVersion/, "favorites fresh guard");
});

// M2 deep link
test("M2 deep-link labs only on exact wt match; never re-apply (source)", () => {
  assert.equal(SB.deepLinkPrefillAllowed(10, 10, true), true);
  assert.equal(SB.deepLinkPrefillAllowed(20, 10, true), false);
  assert.equal(SB.deepLinkPrefillAllowed(NaN, 10, true), false);
  assert.equal(SB.deepLinkPrefillAllowed(10, 0, false), false);
  const calcs = src("app/(tabs)/calcs.tsx");
  assert.doesNotMatch(calcs, /appliedPrefillRef\.current = ""; \/\/ same link/);
  assert.match(calcs, /deepLinkPrefillAllowed\(wt, ctxWeight, ctxWeightConfirmed\)/);
});

// M1 census source assertions
test("M1 census resets present across components", () => {
  const calcs = src("app/(tabs)/calcs.tsx");
  for (const x of ["setKChecklist", "setAbgPH(\"\")", "setAbgLactate", "setTranHct", "setPge1ConcChoice(1)", "setBurnBsa"])
    assert.ok(calcs.includes(x), `calcs ${x}`);
  const tool = src("app/tool/[id].tsx");
  for (const x of ["setGrowthMuac", "setGrowthEdema", "setGcsMode(null)", "setSipaHR", "setPhxLactate", "setGirBand(null)", "setDcAmount", "setVis(", "setFlacc("])
    assert.ok(tool.includes(x), `tool ${x}`);
  assert.ok(src("components/BPGrowthCalc.tsx").includes("usePatientChangeReset"), "BPGrowth bound");
  assert.ok(src("components/BPGrowthCalc.tsx").includes("useSyncedWeightText(setWtStr)"), "BPGrowth weight syncs");
  assert.ok(src("app/(tabs)/toxicology.tsx").includes('setDigLevel("")'), "tox digoxin clears");
  assert.ok(src("components/features/PewsTool.tsx").includes("usePatientChangeReset"), "PEWS resets");
  // 2026-12-26 cardiac rewrite: PostOpCards is static guidance (BP
  // calculator removed) — no patient-bound state exists to reset.
  // Pin the absence: if state/input returns, usePatientChangeReset
  // must return with it.
  const postOp = src("components/cardiac/PostOpCards.tsx");
  assert.ok(!/TextInput|useState|useRef/.test(postOp),
    "PostOp static: nothing patient-bound to reset (else reset hook required)");
});

// M3 drain/IO labels
test("M3 drain delete-last clears label; IO confirm binds label+date (source)", () => {
  const drain = src("components/cardiac/DrainTracker.tsx");
  assert.match(drain, /setBoundLabel\(""\);\s*\n\s*setBoundWeight\(""\);\s*\n\s*setPatientLabel\(""\);/);
  assert.match(drain, /if \(kept\.length > 0\) \{[\s\S]{0,200}setPatientLabel\(parsed\.patientLabel\)/); // loop14B M4 stored chart wins whole
  const tool = src("app/tool/[id].tsx");
  assert.match(tool, /ioNoUrineKey/);
  assert.match(tool, /confirmIoSamePatient[\s\S]{0,160}setIoNoUrineConfirmed\(false\)/);
  assert.match(tool, /if\(kept\.length>0\)\{[\s\S]{0,300}setIoPatientLabel\(typeof parsed\.patientLabel/); // loop14B M4
});

// M4 vent cross-field
test("M4 vent cross-field: OI impossible, Vt/kg, Ppeak, Vt<=Vd", () => {
  const w1 = VC.ventCrossFieldWarnings({ map: 60, fio2Fraction: 0.21, pao2: 700 });
  assert.ok(w1.some((m) => m.startsWith("P/F")), JSON.stringify(w1));
  const w2 = VC.ventCrossFieldWarnings({ weightKg: 0.5, vtMl: 1500 });
  assert.ok(w2.some((m) => m.includes("mL/kg")));
  const w3 = VC.ventCrossFieldWarnings({ pinsp: 50, peep: 30 });
  assert.ok(w3.some((m) => m.includes("Ppeak 80")));
  const w4 = VC.ventCrossFieldWarnings({ weightKg: 10, vtMl: 15 }); // Vd=20
  assert.ok(w4.some((m) => m.includes("dead space")));
  assert.deepEqual(VC.ventCrossFieldWarnings({ weightKg: 10, vtMl: 70, pinsp: 12, peep: 5, fio2Fraction: 0.4, pao2: 90 }), []);
  assert.ok(src("components/VentilatorTool.tsx").includes('peep.trim() !== "" ? peepNum >= 5'), "PEEP 0 flags");
});

// M5 SIPA just-inside
test("M5 SIPA just-inside bands amber, normals clean", () => {
  for (const [hr, sbp, age] of [[140, 119, 6], [130, 129, 10], [120, 149, 14], [90, 80, 5]])
    assert.notEqual(PL.sipaExtremeVitals(hr, sbp, age), null, `${hr}/${sbp}/${age}`);
  assert.equal(PL.sipaExtremeVitals(100, 110, 8), null);
  assert.equal(PL.sipaExtremeVitals(90, 100, 12), null);
});

// m1 backup profiles
test("m1 backup: age -0.5 and newline name rejected; cap alignment (source)", () => {
  const mk = (profiles) => JSON.stringify({ format: "peadscal-backup", version: 1, exportedAt: "x", profiles, labHistory: [] });
  assert.equal(BK.parseBackup(mk([{ id: "a", name: "A", weightKg: 10, ageYears: -0.5 }])).ok, false);
  assert.equal(BK.parseBackup(mk([{ id: "a", name: "A\nB", weightKg: 10, ageYears: 5 }])).ok, false);
  assert.equal(BK.parseBackup(mk([{ id: "a", name: "A", weightKg: 10, ageYears: -1 }])).ok, true);
  assert.match(src("context/WeightContext.tsx"), /MAX_PROFILES = 200/);
  assert.doesNotMatch(src("context/WeightContext.tsx"), /slice\(-12\)/);
});

// m3/m4/m5 source
test("m3 races, m4 log gate/AG rounding, m5 BP precision/DoseChart", () => {
  const ctx = src("context/WeightContext.tsx");
  assert.match(ctx, /MERGE stored roster|merged = \[\.\.\.stored/);
  assert.match(ctx, /reloadGenRef/);
  const em = src("app/(tabs)/emergency.tsx");
  assert.match(em, /logEpi = \(\) => \{\s*\n\s*if \(!cpr\.running\) return;/);
  assert.match(em, /logShock = \(\) => \{\s*\n\s*if \(!cpr\.running\) return;/);
  assert.match(src("app/(tabs)/calcs.tsx"), /ag = \+\(na - \(cl \+ hco3\)\)\.toFixed\(1\)/);
  assert.match(src("components/BPGrowthCalc.tsx"), /toFixed\(3\)/);
  assert.match(src("components/features/DoseChartTool.tsx"), /usePatientChangeReset\(\(\) => \{ setSelectedId\(activeProfileId\)/);
  // correction affordance mounted
  for (const f of ["components/AppDrawer.tsx", "app/(tabs)/emergency.tsx", "app/(tabs)/calculator.tsx"])
    assert.ok(src(f).includes("SamePatientCorrection"), f);
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
