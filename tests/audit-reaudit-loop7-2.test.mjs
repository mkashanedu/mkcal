/**
 * Re-audit loop 7-2 regression tests — FIX LOOP 8B
 * (patient context / emergency). W1/W2 exact desync scenarios against
 * the compiled central state machine + source census assertions.
 * Run: node tests/audit-reaudit-loop7-2.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-reaudit72-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/patientContext.ts", "lib/plausibility.ts", "lib/ventStarter.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const PC = R("patientContext.js");
const PL = R("plausibility.js");
const VS = R("ventStarter.js");
const src = (p) => readFileSync(join(appDir, p), "utf8");
const results = [];
const test = (name, fn) => { try { fn(); results.push(`PASS ${name}`); } catch (e) { results.push(`FAIL ${name}: ${e.message}`); } };
const consistent = (s) => assert.ok(PC.patientStateConsistent(s), JSON.stringify(s));

// W1a exact: confirmed 10 kg, type 20 on infusion tab (setWeightInput)
test("W1a infusion typing 20 after confirmed 10: every representation = 20", () => {
  let s = PC.applyWeightKg(PC.blankPatient, 10);
  s = PC.applyWeightInput(s, "20"); // infusion tab onChangeText
  assert.equal(s.weightKg, 20); assert.equal(s.weightInput, "20");
  assert.equal(s.weightConfirmed, true); consistent(s);
  // fresh install typed 20: confirmed everywhere (sheet no longer refuses)
  s = PC.applyWeightInput(PC.blankPatient, "20");
  assert.equal(s.weightKg, 20); assert.equal(s.weightConfirmed, true); consistent(s);
  // infusion detail strict/plausibility: "1e2" and 1000 never compute
  for (const bad of ["1e2", "1000", "10abc", "", "0", "-5"]) {
    s = PC.applyWeightInput(PC.applyWeightKg(PC.blankPatient, 10), bad);
    assert.equal(s.weightKg, 0, bad); assert.equal(s.weightConfirmed, false, bad);
    assert.equal(s.weightInput, bad); consistent(s);
  }
});

// W1b exact: enter 10 kg, toggle lbs, type 44 lb -> emergency sees 20 kg
test("W1b calculator lbs: 10 kg -> lbs toggle -> 44 lb = ~20 kg everywhere", () => {
  let s = PC.applyWeightInput(PC.blankPatient, "10");
  s = PC.applyWeightUnit(s, "lbs");
  assert.equal(s.weightInput, "22"); assert.equal(s.weightKg, 10); consistent(s);
  s = PC.applyWeightInput(s, "44"); // lbs typing
  assert.ok(Math.abs(s.weightKg - 19.958) < 0.001, s.weightKg);
  assert.equal(s.weightInput, "44"); assert.equal(s.weightUnit, "lbs");
  assert.equal(s.weightConfirmed, true); consistent(s);
  s = PC.applyWeightUnit(s, "kg");
  assert.ok(Math.abs(Number(s.weightInput) - 20) < 0.1, s.weightInput); consistent(s);
  // quick pill / numeric set in lbs mode syncs lbs text
  s = PC.applyWeightKg(PC.applyWeightUnit(PC.blankPatient, "lbs"), 20);
  assert.equal(s.weightInput, "44.1"); assert.equal(s.weightKg, 20); consistent(s);
});

// W2 exact: formulary age 6 with mo selected -> 0.5 years, never 6 years
test("W2 formulary months: 6 mo = 0.5 yr confirmed; toggle converts text", () => {
  let s = PC.applyAgeUnit(PC.blankPatient, "months");
  s = PC.applyAgeInput(s, "6");
  assert.equal(s.ageYears, 0.5); assert.equal(s.ageConfirmed, true);
  assert.equal(s.ageInput, "6"); consistent(s);
  s = PC.applyAgeUnit(s, "years");
  assert.equal(s.ageInput, "0.5"); assert.equal(s.ageYears, 0.5); consistent(s);
  s = PC.applyAgeUnit(s, "months");
  assert.equal(s.ageInput, "6"); consistent(s);
  // newborn 0 mo confirmed; implausible unconfirms + numeric 0
  s = PC.applyAgeInput(s, "0"); assert.equal(s.ageYears, 0); assert.equal(s.ageConfirmed, true); consistent(s);
  for (const bad of ["300", "1e2", "", "-1"]) {
    s = PC.applyAgeInput(PC.applyAgeYears(PC.blankPatient, 5), bad, "months");
    assert.equal(s.ageConfirmed, false, bad); assert.equal(s.ageYears, 0, bad); consistent(s);
  }
  // formulary weight strict + implausible not used
  s = PC.applyWeightInput(PC.blankPatient, "1e2");
  assert.equal(s.weightKg, 0); assert.equal(s.weightConfirmed, false);
  const f = src("app/(tabs)/formulary.tsx");
  assert.ok(!/parseFloat\(text\)|Number\(text\)|commitAge|commitWeight/.test(f), "raw commit remains");
  assert.match(f, /Age not set/); assert.match(f, /Weight not set/);
  assert.match(f, /calculations do NOT use the entered value/);
  assert.ok(!/displayAge =\s*\n?\s*ageUnit/.test(f), "raw-age header remains");
});

test("profile switch atomic; age-unknown clears age; reset blanks weight", () => {
  let s = PC.applyAgeYears(PC.applyWeightKg(PC.blankPatient, 10), 5);
  s = PC.applyProfile(s, 20, -1);
  assert.equal(s.weightKg, 20); assert.equal(s.weightInput, "20");
  assert.equal(s.ageConfirmed, false); assert.equal(s.ageInput, ""); assert.equal(s.ageYears, 0);
  consistent(s);
  s = PC.applyProfile(s, 3.2, 0); // newborn profile
  assert.equal(s.ageConfirmed, true); assert.equal(s.ageYears, 0); consistent(s);
  s = PC.resetWeightState(s);
  assert.equal(s.weightKg, 0); assert.equal(s.weightInput, ""); assert.equal(s.weightUnit, "kg");
  consistent(s);
});

test("M1 prefill sync hook wired on every mount-prefill surface; age fields clear", () => {
  const sites = {
    "app/(tabs)/calcs.tsx": 7, "app/(tabs)/toxicology.tsx": 1, "app/tool/[id].tsx": 5,
    "components/cardiac/BloodProducts.tsx": 1, "components/cardiac/DrainTracker.tsx": 1,
    "components/VentilatorTool.tsx": 2, // + HFOV weight synced (loop9B M4) "components/features/VentStarterTool.tsx": 1,
    "components/features/SyringeTimerTool.tsx": 1, "components/features/DoseChartTool.tsx": 1,
    "components/ai/AiAssistant.tsx": 1,
  };
  for (const [f, n] of Object.entries(sites)) {
    const count = (src(f).match(/useSyncedWeightText\(/g) || []).length;
    assert.equal(count, n, `${f}: ${count} != ${n}`);
  }
  for (const f of ["app/(tabs)/emergency.tsx", "app/(tabs)/calculator.tsx"])
    assert.match(src(f), /cur === (ctx|stored)AgeInput \? cur : (ctx|stored)AgeInput/, f);
  const ctx = src("context/WeightContext.tsx");
  assert.match(ctx, /applyWeightInput/); assert.match(ctx, /applyAgeInput/);
  assert.ok(!/setWeightInputState|setAgeInputState/.test(ctx), "non-atomic setter remains");
});

test("M2 VentStarter: newborn band, unknown null-start, strict+plausible weight", () => {
  assert.equal(VS.ventBandForAge(0).key, "neonate");
  assert.equal(VS.ventStarter(1000, "1-5"), null);
  assert.equal(VS.ventStarter(0.4, "neonate"), null);
  assert.ok(VS.ventStarter(3, "neonate").vtLowMl === 18);
  const v = src("components/features/VentStarterTool.tsx");
  assert.ok(!/const ageYears = ageConfirmed && age > 0 \? age : 2/.test(v)); assert.match(v, /ageConfirmed \? ventBandForAge\(age\)\.key : null/);
  assert.match(v, /strictNumber\(weightText\)/); assert.match(v, /none is assumed/);
});

test("M3 SIPA just-inside extremes not green; clean vitals stay clean", () => {
  assert.ok(PL.sipaExtremeVitals(160, 159, 5), "160/159@5");
  assert.ok(PL.sipaExtremeVitals(60, 159, 5), "60/159@5");
  assert.equal(PL.sipaExtremeVitals(100, 110, 5), null);
  assert.equal(PL.sipaExtremeVitals(30, 260, 5).level, "red");
  assert.equal(PL.sipaExtremeVitals(250, 260, 10).level, "red");
  assert.ok(PL.sipaExtremeVitals(161, 110, 5));
  assert.equal(PL.sipaExtremeVitals(110, 120, 16), null);
});

test("M4 I/O no-urine confirm resets on unbind/delete-last/new binding", () => {
  const t = src("app/tool/[id].tsx");
  const del = t.slice(t.indexOf("const deleteIoEntry"), t.indexOf("const confirmIoSamePatient"));
  assert.match(del, /setIoNoUrineConfirmed\(false\)/);
  const bind = t.slice(t.indexOf("const bindIoChart"), t.indexOf("const addIoEntry"));
  assert.match(bind, /setIoNoUrineConfirmed\(false\)/);
  assert.match(t, /clearIoChart = \(\) => \{[\s\S]{0,160}setIoEntries\(\[\]\); setIoNoUrineConfirmed\(false\)/); // loop14B M4 cleared-before-load flag first
});

test("M5 low AG not Normal/NAGMA green; NAGMA only with metabolic acidosis", () => {
  const c = src("app/(tabs)/calcs.tsx");
  assert.match(c, /Low \/ below-usual anion gap = \$\{agEff\}/);
  assert.match(c, /metabolicAcidosis \? `Normal Anion Gap \(NAGMA\)/);
  assert.match(c, /agEff < 10 && color === "#16A34A"\) color = "#D97706"/);
});

test("minors m1-m5: sheet share gate, ABG source null, BP fractional, SIPA>18, drain 0.1", () => {
  const sheet = src("app/emergency-sheet.tsx");
  assert.match(sheet, /if \(!weightValid\) return;/);
  assert.match(sheet, /disabled=\{!weightValid\}/);
  const c = src("app/(tabs)/calcs.tsx");
  assert.match(c, /useState<"arterial" \| "venous" \| "capillary" \| null>\(null\)/);
  assert.match(c, /abgSource === null \? null : interpretABG|abgAgeBand === null \|\| abgSource === null/);
  const bp = src("components/BPGrowthCalc.tsx");
  assert.match(bp, /fractionalYearsWithMonths/); assert.match(bp, /double-counts/);
  assert.match(src("app/tool/[id].tsx"), /sipaAgeMonths<=216&&\(\(\)=>/);
  assert.match(src("components/cardiac/DrainTracker.tsx"), /vol < 0\.1 \|\| vol > 5000/);
});

test("census: no raw weight/age writers outside central setters", () => {
  const files = ["app/(tabs)/infusion.tsx", "app/infusion/[id].tsx", "app/(tabs)/calculator.tsx",
    "app/(tabs)/emergency.tsx", "app/(tabs)/formulary.tsx", "app/drug/[id].tsx"];
  for (const f of files) {
    const s = src(f);
    assert.ok(!/Number\(weight\)|Number\(text\)|parseFloat\(wText|parseFloat\(aText|parseFloat\(text\)/.test(s), f);
  }
  assert.ok(!/lbsInput/.test(src("app/(tabs)/calculator.tsx")), "local lbs state remains");
  assert.match(src("app/infusion/[id].tsx"), /weightConfirmed \? weightKg : 0/);
  assert.match(src("app/drug/[id].tsx"), /ageConfirmed \? age \* 12 : undefined/);
  assert.match(src("app/formulary/drug/[id].tsx"), /ageConfirmed \? age \* 12 : undefined/);
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
