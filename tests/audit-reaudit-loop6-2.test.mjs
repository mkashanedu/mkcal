/**
 * Re-audit loop 6-2 regression tests — FIX LOOP 7B
 * (emergency/scores/tox/calcs). Every finding from
 * reaudit-loop6-2-emergency.md (W1, M1-M5, m1-m6; 0 critical) +
 * generalisation censuses (seeded defaults, persisted-chart binding,
 * Number()/parse bypass, extreme-vital green), against compiled libs
 * and UI source.
 * Run: node tests/audit-reaudit-loop6-2.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-reaudit62-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/plausibility.ts", "lib/doseCheck.ts", "lib/toxCalc.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const PL = R("lib/plausibility.js");
const { allowedDosesPerDay } = R("lib/doseCheck.js");
const TC = R("lib/toxCalc.js");
const src = (p) => readFileSync(join(appDir, p), "utf8");

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}

// ── W1 albumin-corrected AG contradiction, both directions ───────────
test("W1 corrected AG -9 and 43.8 flagged; raw-only and clean cases unchanged", () => {
  // Probed replica: Na130 Cl110 HCO3 24 raw -4, albumin 6.0 -> -9
  assert.equal(PL.abgImpossibleCombos({ ag: -4, agCorrected: -9 }).length, 1);
  assert.match(PL.abgImpossibleCombos({ ag: -4, agCorrected: -9 })[0], /Albumin-corrected anion gap -9/);
  // Mirror: raw 35, albumin 0.5 -> corrected 43.8
  assert.equal(PL.abgImpossibleCombos({ ag: 35, agCorrected: 43.8 }).length, 1);
  // Both impossible = both warnings; boundaries clean
  assert.equal(PL.abgImpossibleCombos({ ag: -104, agCorrected: -99 }).length, 2);
  assert.deepEqual(PL.abgImpossibleCombos({ ag: 12, agCorrected: 12 }), []);
  assert.deepEqual(PL.abgImpossibleCombos({ ag: -5, agCorrected: 40 }), []);
  assert.deepEqual(PL.abgImpossibleCombos({ ag: 12, agCorrected: null }), []);
  const s = src("app/(tabs)/calcs.tsx");
  assert.match(s, /abgImpossibleCombos\(\{ ag, agCorrected, pfRatio, aaGradient \}\)/);
  assert.match(s, /IMPOSSIBLE anion gap = \$\{agCorrected/);
  assert.match(s, /Low \/ below-usual anion gap = \$\{agEff\}/); // loop9B M6: <10, stronger than loop8B <8
  assert.ok(!/abgImpossibleCombos\(\{ ag, pfRatio/.test(s), "raw-only call remains");
});

// ── M1 WeightContext unconfirmed seed ────────────────────────────────
test("M1 fresh install: no seeded 10kg/2yr patient; weightConfirmed flag; reset = blank", () => {
  const s = src("context/WeightContext.tsx");
  assert.ok(!/useState\(10\)|useState\("10"\)|useState\(2\)|useState\("2"\)/.test(s), "seeded patient remains");
  assert.match(s, /useState<PatientState>\(blankPatient\)/); // loop8B atomic state
  assert.match(s, /weightConfirmed: boolean/);
  assert.match(s, /applyWeightInput/);
  assert.match(s, /isPlausibleWeightKg\(w\)/); // stored load
  // reset clears, never re-seeds
  const reset = s.slice(s.indexOf("const resetWeight"), s.indexOf("const setAgeInput"));
  assert.match(reset, /resetWeightState/);
  assert.ok(!/"10"/.test(reset));
  // implausible entered weight not persisted as confirmed
  assert.match(s, /if \(s\.weightConfirmed\) AsyncStorage\.setItem\("picu_weight"/);
  assert.match(s, /else AsyncStorage\.removeItem\("picu_weight"\)/);
  // profile save requires confirmed; unconfirmed age = -1 sentinel
  assert.match(s, /!cur\.weightConfirmed \|\| !isPlausibleWeightKg\(cur\.weightKg\)/); // loop9B ref snapshot
  assert.match(s, /ageYears: cur\.ageConfirmed && isPlausibleAgeYears\(cur\.ageYears\) \? cur\.ageYears : -1/);
  // sheet prints nothing patient-specific unconfirmed
  const sheet = src("app/emergency-sheet.tsx");
  assert.match(sheet, /weightValid = weightConfirmed && isPlausibleWeightKg\(weight\)/);
  // prefills confirmed-only across domain surfaces
  for (const f of ["app/(tabs)/calcs.tsx", "app/(tabs)/toxicology.tsx", "app/tool/[id].tsx",
                   "components/cardiac/BloodProducts.tsx", "components/cardiac/DrainTracker.tsx"]) {
    assert.ok(!/ctxWeight > 0 \? ctxWeight|weight>0\?weight\.toString/.test(src(f)), `${f} prefills unconfirmed weight`);
  }
});

// ── M2 emergency age bound + strictNumber census ─────────────────────
test("M2 age 0-18 gate + strictNumber everywhere typed (emergency/calculator/context)", () => {
  assert.equal(PL.isPlausibleAgeYears(0), true);
  assert.equal(PL.isPlausibleAgeYears(18), true);
  assert.equal(PL.isPlausibleAgeYears(18.1), false);
  assert.equal(PL.isPlausibleAgeYears(100), false);
  assert.equal(PL.isPlausibleAgeYears(-1), false);
  assert.ok(Number.isNaN(PL.strictNumber("1e2")));
  assert.ok(Number.isNaN(PL.strictNumber("0x10")));
  const em = src("app/(tabs)/emergency.tsx");
  assert.match(em, /const ageInputIsValid = ctxAgeConfirmed;/); // loop8B canonical
  assert.match(em, /ageEnteredImplausible/);
  assert.match(em, /outside the plausible paediatric range \(0–18 years/);
  const calc = src("app/(tabs)/calculator.tsx");
  assert.match(calc, /ageEnteredImplausible/);
  assert.match(calc, /strictNumber\(weightInput\)/);
  const ctx = src("context/WeightContext.tsx");
  assert.match(ctx, /applyAgeInput/);
  assert.match(src("lib/patientContext.ts"), /isPlausibleAgeYears\(yrs\)/);
  const sheet = src("app/emergency-sheet.tsx");
  assert.match(sheet, /age >= 0 && age <= 18/);
  // Number()/parse census on typed input in domain files: only own-
  // string formatting remains (calculator Number(converted.toFixed),
  // emergency parseFloat of its own dose string).
  for (const f of ["app/(tabs)/emergency.tsx", "app/(tabs)/calculator.tsx", "context/WeightContext.tsx",
                   "app/(tabs)/calcs.tsx", "app/(tabs)/toxicology.tsx", "app/tool/[id].tsx",
                   "components/BPGrowthCalc.tsx", "components/cardiac/DrainTracker.tsx"]) {
    const s = src(f);
    assert.ok(!/= Number\((text|ageInput|weightInput|value|val)\)/.test(s), `${f} parses typed input with Number()`);
    assert.ok(!/parseFloat\((text|value|val)\)/.test(s), `${f} parseFloat typed input`);
  }
});

// ── M3 BP implausible bars/highlights, months overflow, ht-age ───────
test("M3 BP bars/highlights gated on bpPlausible; months>=12 blocks; height-age warning", () => {
  const s = src("components/BPGrowthCalc.tsx");
  assert.match(s, /sbpEstPct = thresholds&&bpPlausible/);
  assert.match(s, /dbpEstPct = thresholds&&bpPlausible/);
  assert.match(s, /const sbpHit = bpPlausible &&/);
  assert.match(s, /const dbpHit = bpPlausible &&/);
  assert.ok(!/sbpHit = sbp>0/.test(s) && !/thresholds&&sbp>0/.test(s), "implausible-BP bar/highlight remains");
  assert.match(s, /monthsOverflow = moStr\.trim\(\) !== "" && months >= 12/);
  assert.match(s, /Months must be 0–11/);
  assert.match(s, /htContradiction/);
  assert.match(s, /Height \{htCm\} cm contradicts age/);
  assert.match(s, /not a plain number and was NOT used/);
});

// ── M4 I/O chart binding ─────────────────────────────────────────────
test("M4 I/O v2 patient/date/bound-weight binding; stale/unbound no verdict/share; net/kg gated", () => {
  const s = src("app/tool/[id].tsx");
  assert.match(s, /picu_io_chart_v2/);
  assert.match(s, /ioLegacyUnbound/);
  assert.match(s, /ioVerdictAllowed = ioChartBound && !ioStale/);
  assert.match(s, /ioUop = ioVerdictAllowed&&/);
  assert.match(s, /ioNetPerKg = ioVerdictAllowed&&isPlausibleWeightKg\(ioEffWtNum\)/);
  assert.ok(!/ioNet\/ioWtNum/.test(s), "net/kg divides by raw field weight");
  assert.match(s, /if\(!ioVerdictAllowed\) return; \/\/ stale\/unbound/);
  assert.match(s, /ioEntries\.length>0&&ioVerdictAllowed\?\(/); // share button gate
  assert.match(s, /STALE CHART/);
  assert.match(s, /Confirm: same patient — chart continues today/);
  assert.match(s, /Patient: \$\{ioBoundLabel\} · Chart date: \$\{ioBoundDate\}/);
  assert.match(s, /const \[ioHours,setIoHours\] = useState\(""\)/); // no 12h seed
  assert.match(s, /ioWtImplausible/);
  assert.match(s, /deleteIoEntry/); // last-delete unbinds
});

// ── M5 SIPA extreme vitals ───────────────────────────────────────────
test("M5 SIPA extreme vitals never green; normal vitals unaffected", () => {
  assert.equal(PL.sipaExtremeVitals(30, 260, 5).level, "red");
  assert.equal(PL.sipaExtremeVitals(250, 260, 10).level, "red");
  assert.equal(PL.sipaExtremeVitals(100, 110, 5), null);
  assert.equal(PL.sipaExtremeVitals(170, 120, 8).level, "amber");
  assert.equal(PL.sipaExtremeVitals(90, 75, 10).level, "red"); // below PALS 90
  assert.equal(PL.sipaExtremeVitals(90, 165, 12).level, "amber");
  assert.match(PL.sipaExtremeVitals(30, 260, 5).label, /does NOT clear this child/);
  const s = src("app/tool/[id].tsx");
  assert.match(s, /sipaExtremeVitals\(sipaHrNum,sipaSbpNum,sipaAgeMonths\/12\)/);
  assert.match(s, /SIPA ratio below threshold — but see vitals warning/);
});

// ── m1 Urdu UI ───────────────────────────────────────────────────────
test("m1 EPI/SHOCK buttons English; Urdu comment gone", () => {
  const em = src("app/(tabs)/emergency.tsx");
  assert.match(em, /EPI GIVEN ✓/);
  assert.match(em, /SHOCK GIVEN ⚡/);
  assert.ok(!/DIYA/.test(em));
  assert.ok(!/sirf|saal ke liye/.test(src("app/tool/[id].tsx")));
});

// ── m2 frequency forms ───────────────────────────────────────────────
test("m2 frequency: once-or-twice, divided ranges, N-hourly parse; weekly still null", () => {
  assert.deepEqual(allowedDosesPerDay("once or twice daily"), [1, 2]);
  assert.deepEqual(allowedDosesPerDay("Once or twice daily"), [1, 2]);
  assert.deepEqual(allowedDosesPerDay("twice or three times daily"), [2, 3]);
  assert.deepEqual(allowedDosesPerDay("2-3 divided doses"), [2, 3]);
  assert.deepEqual(allowedDosesPerDay("divided into 2-3 doses"), [2, 3]);
  assert.deepEqual(allowedDosesPerDay("4 hourly"), [6]);
  assert.deepEqual(allowedDosesPerDay("6-8 hourly"), [3, 4]);
  assert.deepEqual(allowedDosesPerDay("6 hourly"), [4]);
  assert.equal(allowedDosesPerDay("once or twice weekly"), null);
  assert.deepEqual(allowedDosesPerDay("Once daily, or divided twice daily"), [1, 2]);
  assert.deepEqual(allowedDosesPerDay("twice daily"), [2]);
});

// ── m3 charcoal newborn + tox cap cross-check ────────────────────────
test("m3 charcoal 0.5kg newborn dosed; contradiction still blocks; tox raw>150 blocks", () => {
  assert.equal(TC.charcoalDose(0.5, 0).grams, 0.5);
  assert.equal(TC.charcoalDose(0.5, 14), null);
  assert.equal(TC.charcoalDose(0.5, 0.5), null); // 6 mo: still contradiction
  assert.equal(TC.charcoalDose(20, 5).grams, 20);
  assert.equal(PL.weightAgeContradiction(0.5, 0), null);
  assert.ok(PL.weightAgeContradiction(0.5, 14) !== null);
  const s = src("app/(tabs)/toxicology.tsx");
  assert.match(s, /toxWtImplausible = toxWtRaw > 150/);
  assert.match(s, /toxWtN = toxWtRaw >= 0\.5 && !toxWtImplausible/);
  assert.match(s, /weightAgeContradiction\(toxWtRaw, ageY\)/); // raw, not capped
  assert.match(s, /Very small infant \(<1 kg\)/);
});

// ── m4 labelled defaults census ──────────────────────────────────────
test("m4 defaults: COMFORT-B vent null-start; maintenance/io-hours/calcs defaults labelled", () => {
  const s = src("app/tool/[id].tsx");
  assert.match(s, /useState<boolean\|null>\(null\)/);
  assert.match(s, /comfortTotal = comfortVent!==null&&/);
  assert.match(s, /chooseComfortVent/);
  assert.match(s, /100% \(Full — default\)/);
  assert.match(s, /Maintenance Target \(100% pre-selected/);
  const calcs = src("app/(tabs)/calcs.tsx");
  for (const label of ["default 4.0", "default 135", "default 0.75", "default 5,", "default/unit start 0.01"])
    assert.ok(calcs.includes(label), `calcs default unlabelled: ${label}`);
  // sex never pre-selected (seeded-default census)
  assert.match(src("components/BPGrowthCalc.tsx"), /useState<"M"\|"F"\|null>\(null\)/);
  assert.match(s, /growthSex, setGrowthSex\] = useState<"M"\|"F"\|null>\(null\)/);
  // vitals blank-start
  assert.match(s, /const \[sipaHR,setSipaHR\] = useState\(""\)/);
});

// ── m5 empty-state labels ────────────────────────────────────────────
test("m5 ETT confirmed age-0 not 'Enter age'; sheet link no 0.0 kg", () => {
  const em = src("app/(tabs)/emergency.tsx");
  assert.match(em, /if \(!ageKnown\) \{/);
  assert.ok(!/!ageKnown \|\| !\(ageYears > 0\)/.test(em));
  assert.match(em, /Printable Emergency Sheet\{weightValid \?/);
  assert.ok(!/Printable Emergency Sheet — \{displayWeightKg/.test(em));
});

// ── m6 drain load filter + persisted-chart census ────────────────────
test("m6 drain load re-applies entry gate; growth/bundles persisted binding", () => {
  const d = src("components/cardiac/DrainTracker.tsx");
  assert.match(d, /e\.volume >= 0\.1 && e\.volume <= 5000/);
  assert.match(d, /bw >= 0\.3 && bw <= 150/);
  const s = src("app/tool/[id].tsx");
  // growth: validated load + same-child confirm gates trend
  assert.match(s, /growthSameChild/);
  assert.match(s, /growthTrendOk = growthSameChild&&/);
  assert.match(s, /not patient-bound/);
  // bundles: date-bound restore
  assert.match(s, /b\.date!==new Date\(\)\.toDateString\(\)/); // loop15B M3 fresh date at load-landing
  assert.match(s, /NOT restored/);
});

const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(results.join("\n"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
