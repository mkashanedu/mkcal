/**
 * Re-audit loop 8-2 regression tests — FIX LOOP 9B
 * (patient identity / sync). W1-W3 exact scenarios against the
 * compiled state machine + source census assertions.
 * Run: node tests/audit-reaudit-loop8-2.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-reaudit82-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/patientContext.ts", "lib/plausibility.ts", "lib/backup.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const PC = R("patientContext.js");
const PL = R("plausibility.js");
const BK = R("backup.js");
const src = (p) => readFileSync(join(appDir, p), "utf8");
const results = [];
const test = (name, fn) => { try { fn(); results.push(`PASS ${name}`); } catch (e) { results.push(`FAIL ${name}: ${e.message}`); } };

// W1 exact: profile A 10 kg, type 20 -> name must not label 20 kg
test("W1 profileMatchesPatient: A(10kg,5yr) matches only exact state", () => {
  const A = { weightKg: 10, ageYears: 5 };
  let s = PC.applyProfile(PC.blankPatient, 10, 5);
  assert.equal(PC.profileMatchesPatient(A, s), true);
  s = PC.applyWeightInput(s, "20"); // manual typing anywhere
  assert.equal(s.weightKg, 20);
  assert.equal(PC.profileMatchesPatient(A, s), false, "20 kg must not print as A");
  s = PC.applyProfile(PC.blankPatient, 10, 5);
  s = PC.applyAgeInput(s, "6");
  assert.equal(PC.profileMatchesPatient(A, s), false, "age change breaks identity");
  s = PC.resetWeightState(PC.applyProfile(PC.blankPatient, 10, 5));
  assert.equal(PC.profileMatchesPatient(A, s), false, "reset breaks identity");
  // age-unknown profile matches only unconfirmed age
  const B = { weightKg: 10, ageYears: -1 };
  assert.equal(PC.profileMatchesPatient(B, PC.applyProfile(PC.blankPatient, 10, -1)), true);
  assert.equal(PC.profileMatchesPatient(B, PC.applyProfile(PC.blankPatient, 10, 5)), false);
  // unit toggle keeps identity (numeric unchanged)
  s = PC.applyWeightUnit(PC.applyProfile(PC.blankPatient, 10, 5), "lbs");
  assert.equal(PC.profileMatchesPatient(A, s), true);
});

test("W1 identity cleared on manual/reset/sync/import/relaunch paths (source census)", () => {
  const ctx = src("context/WeightContext.tsx");
  for (const fn of ["setWeightInput", "setWeight", "resetWeight", "setAgeInput", "setAge"])
    assert.match(ctx, new RegExp(`${fn} = useCallback[\\s\\S]{0,160}manual: true`), fn);
  assert.match(ctx, /applySyncedPatient[\s\S]{0,600}identityChange: true/, "sync identity (clears inside update; identical reapply excepted loop9-2 m2)");
  // Loop30-2 m-b29: reload body lives in performProfileReload.
  assert.match(ctx, /performProfileReload[\s\S]{0,6000}setIdentity\(null\)/, "import clears (identical roster excepted)");
  assert.match(ctx, /profileMatchesPatient\(active, s\)/, "relaunch validates match");
  assert.match(ctx, /AsyncStorage\.removeItem\("picu_active_profile"\)/, "clear persisted");
  const chart = src("app/drug-chart.tsx");
  assert.match(chart, /profileMatchesPatient\(namedProfile/, "chart name gated on match");
  assert.ok(!/const patient = profiles\.find/.test(chart), "ungated chart name remains");
});

// W2 exact: cleared on A stays cleared on B; no composite age
test("W2 applySyncedPatient tombstone + composite-never", () => {
  let s = PC.applyProfile(PC.blankPatient, 10, 5); // device B patient
  s = PC.applySyncedPatient(s, { weightKg: 0, age: null, weightUnit: "kg", ageUnit: "years" });
  assert.equal(s.weightConfirmed, false); assert.equal(s.weightKg, 0); assert.equal(s.weightInput, "");
  assert.equal(s.ageConfirmed, false); assert.equal(s.ageInput, "");
  // backup with weight but no age: new weight + NO age (not previous 5 yr)
  s = PC.applySyncedPatient(PC.applyProfile(PC.blankPatient, 10, 5), { weightKg: 20, age: null });
  assert.equal(s.weightKg, 20); assert.equal(s.ageConfirmed, false); assert.equal(s.ageYears, 0);
  // absent fields clear too; age-only backup clears weight
  s = PC.applySyncedPatient(PC.applyProfile(PC.blankPatient, 10, 5), {});
  assert.equal(s.weightConfirmed, false); assert.equal(s.ageConfirmed, false);
  s = PC.applySyncedPatient(PC.applyProfile(PC.blankPatient, 10, 5), { age: 3 });
  assert.equal(s.weightConfirmed, false); assert.equal(s.ageYears, 3);
  // implausible cloud values unconfirm, never compute
  s = PC.applySyncedPatient(PC.blankPatient, { weightKg: 1000, age: 100 });
  assert.equal(s.weightConfirmed, false); assert.equal(s.weightKg, 0);
  assert.equal(s.ageConfirmed, false);
  assert.ok(PC.patientStateConsistent(s));
});

test("W2 SyncBridge mutation guard + sign-in swap confirm (source census)", () => {
  const sb = src("components/SyncBridge.tsx");
  assert.match(sb, /getPatientSnapshot\(\)/, "snapshot captured pre-fetch");
  assert.match(sb, /mutationVersion !== snap0\.mutationVersion/, "mutation during pull aborts");
  assert.match(sb, /confirmReplacePatient/, "swap confirm exists");
  assert.match(sb, /Replace current patient\?/);
  assert.match(sb, /applySyncedPatient\(/, "atomic apply");
  assert.ok(!/w\.setWeight\(backup|w\.setAge\(backup/.test(sb), "piecemeal restore remains");
  assert.match(sb, /pullInFlight/, "push never overwrites restore in flight");
});

// W3 exact hook behaviour (source) + I/O delete-last
test("W3 useSyncedWeightText resyncs after disabled; ioWt cleared on delete-last", () => {
  const ctx = src("context/WeightContext.tsx");
  assert.match(ctx, /if \(!enabled\) \{ wasEnabled\.current = false; return; \}/, "lastCtx not advanced while bound");
  assert.match(ctx, /if \(reEnabled \|\| prev !== text\) setLocal\(text\)/, "re-enable force-resyncs");
  const tool = src("app/tool/[id].tsx");
  const del = tool.slice(tool.indexOf("const deleteIoEntry"), tool.indexOf("const confirmIoSamePatient"));
  assert.match(del, /setIoWt\(""\)/, "delete-last clears ioWt");
  assert.match(del, /setIoPatientLabel\(""\)/);
});

// M1 local fields reset on patient change
test("M1 local age/assessment resets wired (calcs/tool/tox/emergency/ventstarter)", () => {
  const calcs = src("app/(tabs)/calcs.tsx");
  assert.match(calcs, /usePatientChangeReset\(\(\) => \{[\s\S]{0,1600}setAirAge/); // census-wide reset is longer (loop9-2 M1)
  assert.match(calcs, /setAbgSource\(null\)/); assert.match(calcs, /setBurnAge/);
  assert.match(calcs, /setSeAge/); assert.match(calcs, /setActualK\(""\)/, "prefilled labs clear");
  const tool = src("app/tool/[id].tsx");
  assert.match(tool, /usePatientChangeReset\(\(\) => \{[\s\S]{0,700}setGrowthSex\(null\)/);
  assert.match(tool, /setSipaAge\(ageTxt\)/); assert.match(tool, /setStrepAge\(ageTxt\)/);
  assert.match(src("app/(tabs)/toxicology.tsx"), /usePatientChangeReset\(\(\) => \{ setToxAgeYears/);
  const em = src("app/(tabs)/emergency.tsx");
  assert.match(em, /usePatientChangeReset\(\(\) => \{[\s\S]{0,120}clearCodeState\(\); setPathway\("vf"\); cpr\.reset\(\);[\s\S]{0,160}setMetroOn\(false\);[\s\S]{0,40}\}, "identity"\)/); // loop11-B m4: full CPR reset + metronome off
  assert.match(em, /const startNewCode/, "new code clears counts");
  assert.match(src("components/features/VentStarterTool.tsx"), /usePatientChangeReset\(\(\) => setManualBandKey\(null\)\)/);
});

// M2 local toggles convert
test("M2 convertWeightText/convertAgeText exact scenarios", () => {
  assert.equal(PC.convertWeightText("44", "lbs", "kg"), "19.958");
  assert.ok(Math.abs(Number(PC.convertWeightText("44", "kg", "lbs")) - 97) < 0.1);
  assert.equal(PC.convertAgeText("5", "years", "months"), "60");
  assert.equal(PC.convertAgeText("60", "months", "years"), "5");
  assert.equal(PC.convertAgeText("", "years", "months"), "");
  assert.equal(PC.convertWeightText("abc", "kg", "lbs"), "abc");
  assert.match(src("components/BPGrowthCalc.tsx"), /convertWeightText\(cur,wtUnit,u\)/);
  const tool = src("app/tool/[id].tsx");
  assert.match(tool, /convertAgeText\(cur,growthAgeUnit,u\)/);
  assert.match(tool, /convertAgeText\(cur,sipaAgeUnit,"years"\)/);
  assert.match(tool, /convertAgeText\(cur,sipaAgeUnit,"months"\)/);
});

// M3 SIPA low HR
test("M3 SIPA low-HR age-banded: (65,100,4) and (61,80,4) amber, normals clean", () => {
  assert.equal(PL.sipaExtremeVitals(65, 100, 4)?.level, "amber");
  assert.equal(PL.sipaExtremeVitals(61, 80, 4)?.level, "amber");
  assert.equal(PL.sipaExtremeVitals(100, 110, 5), null);
  assert.equal(PL.sipaExtremeVitals(80, 110, 10), null);
  assert.equal(PL.sipaExtremeVitals(58, 110, 16)?.level, "amber"); // <60 floor
  assert.equal(PL.sipaExtremeVitals(160, 159, 5)?.level, "amber"); // loop8 high side intact
});

// M4 vent seeds/plausibility
test("M4 VentCalc unseeded+strict+gated; VentilatorTool pathology/FiO2/PEEP/HFOV guards", () => {
  const vc = src("components/features/VentCalcTool.tsx");
  assert.ok(!/useState\("(10|70|25|15|5|18|0\.8|0\.5|90)"\)/.test(vc), "seeded example remains");
  assert.ok(!/parseFloat/.test(vc), "parseFloat remains");
  assert.match(vc, /gated\(weight, 0\.5, 150\)/);
  assert.match(vc, /useSyncedWeightText\(setWeight\)/);
  const vt = src("components/VentilatorTool.tsx");
  assert.match(vt, /useState<Pathology \| null>\(null\)/, "pathology assumed");
  assert.ok(!/parseFloat/.test(vt), "parseFloat remains");
  assert.match(vt, /fio2IsFraction/, "FiO2 fraction guard");
  assert.match(vt, /gated\(peep, 0, 30\)/, "PEEP 100 gated");
  assert.match(vt, /useSyncedWeightText\(setHfovWt\)/, "HFOV weight synced");
  assert.match(vt, /gated\(hfovWt, 0\.3, 150\)/);
});

// M5 deep link + M6 AG
test("M5 deep-link wt cannot override; M6 AG 8-9.9 below-usual + neonate delta base", () => {
  const calcs = src("app/(tabs)/calcs.tsx");
  assert.match(calcs, /deepLinkPrefillAllowed\(wt, ctxWeight, ctxWeightConfirmed\)/, "whole-prefill gate (loop9-2 M2)");
  assert.ok(!/wt <= 250/.test(calcs), "250 kg link weight remains");
  assert.match(calcs, /agEff < 10 \? `Low \/ below-usual anion gap/);
  assert.ok(!/agEff < 8/.test(calcs), "old <8 gate remains");
  assert.match(calcs, /const denom = hco3Base - hco3/);
});

// Minors
test("m1 unit-toggle rounding drift fixed from canonical numeric", () => {
  let s = PC.applyWeightKg(PC.blankPatient, 150);
  s = PC.applyWeightUnit(s, "lbs"); s = PC.applyWeightUnit(s, "kg");
  assert.equal(s.weightInput, "150"); assert.equal(s.weightKg, 150);
  s = PC.applyWeightKg(PC.blankPatient, 0.5);
  s = PC.applyWeightUnit(s, "lbs"); s = PC.applyWeightUnit(s, "kg");
  assert.equal(s.weightInput, "0.5");
  assert.match(src("app/(tabs)/formulary.tsx"), /\(age \* 12\)\.toFixed\(1\)/);
});

test("m2 drug page live typing; m3 epi tap logs, expiry does not count", () => {
  const drug = src("app/drug/[id].tsx");
  assert.ok(!/commitWeight|commitAge|onBlur=\{commit/.test(drug), "commit-on-blur remains");
  assert.match(drug, /onChangeText=\{\(txt\) => setWeightInput/);
  const em = src("app/(tabs)/emergency.tsx");
  assert.match(em, /onPress=\{logEpi\} style=\{\{ alignItems: "center" \}\}/, "TAP=GIVEN logs");
  const timer = em.slice(em.indexOf("setEpiSecs((prev)"), em.indexOf("return () => {", em.indexOf("setEpiSecs((prev)")));
  assert.ok(!/setEpiCount/.test(timer), "expiry still counts ungiven epi");
});

test("m4 backup validation aligned: age -1 imports, 300kg/25yr/0.4kg rejected", () => {
  const mk = (profiles) => JSON.stringify({ format: "peadscal-backup", version: 1, exportedAt: "x", profiles, labHistory: [] });
  assert.equal(BK.parseBackup(mk([{ id: "a", name: "A", weightKg: 10, ageYears: -1 }])).ok, true);
  assert.equal(BK.parseBackup(mk([{ id: "a", name: "A", weightKg: 300, ageYears: 5 }])).ok, false);
  assert.equal(BK.parseBackup(mk([{ id: "a", name: "A", weightKg: 10, ageYears: 25 }])).ok, false);
  assert.equal(BK.parseBackup(mk([{ id: "a", name: "A", weightKg: 0.4, ageYears: 5 }])).ok, false);
  assert.equal(BK.parseBackup(mk([{ id: "a", name: "A", weightKg: 150, ageYears: 18 }])).ok, true);
});

test("m5 DoseChart deleted-profile clears; I/O confirm/hours rules", () => {
  const dc = src("components/features/DoseChartTool.tsx");
  assert.match(dc, /!profiles\.some\(\(pr\) => pr\.id === selectedId\)\) setSelectedId\(null\)/);
  const tool = src("app/tool/[id].tsx");
  assert.match(tool, /ioNoUrineKey/, "confirm binds label+date (loop9-2 M3)");
  assert.match(tool, /confirmIoSamePatient = \(\) => \{ setIoBoundDate\(ioTodayStr\); setIoHours\(""\)/, "stale hours cleared");
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
