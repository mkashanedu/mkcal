/**
 * Unit tests for the 12-feature batch's pure logic — no network, no RN.
 * Run: node tests/features.test.mjs
 *
 * The pure libs are compiled with the app's own TypeScript into a temp
 * dir (relative imports only, so they compile standalone), then tested:
 *   - quiz: the generated correct option ALWAYS equals the data value
 *   - syringe timer maths
 *   - PEWS: hand-computed Brighton cases incl. band boundaries
 *   - backup: export → import round-trip equality + strict rejection
 *   - dose chart: values equal calculateDose / infusion-engine outputs
 *   - vent starter, vial compare, ward summary, pearls rotation
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-features-"));

execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/pews.ts", "lib/ventStarter.ts", "lib/syringeTimer.ts", "lib/quiz.ts",
  "lib/doseChart.ts", "lib/backup.ts", "lib/wardSummary.ts", "lib/vialCompare.ts",
  "constants/pearls.ts", "lib/plausibility.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });

const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const { DRUGS, calculateDose } = R("constants/drugs.js");
const { INFUSION_DRUGS, calculateInfusionRate, computeRecipe, formatRate } = R("constants/infusions.js");
const { generateQuiz, formatDoseRange, mulberry32, quizPool } = R("lib/quiz.js");
const { syringeStatus, formatDuration } = R("lib/syringeTimer.js");
const { PEWS_AGE_BANDS, pewsHrScore, pewsRrScore, scorePews } = R("lib/pews.js");
const { buildBackup, serializeBackup, parseBackup } = R("lib/backup.js");
const { buildDoseChart, COMMON_INFUSION_IDS } = R("lib/doseChart.js");
const { ventStarter, ventBandForAge } = R("lib/ventStarter.js");
const { concentrationTokens, knownInfoForDrug, compareVial } = R("lib/vialCompare.js");
const { ageBandLabel, buildWardSummary } = R("lib/wardSummary.js");
const { PEARLS, pearlForDate } = R("constants/pearls.js");
const { cappedDextroseMl } = R("lib/plausibility.js");

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push(`PASS ${name}`);
  } catch (e) {
    results.push(`FAIL ${name}: ${e.message}`);
  }
}
const band = (key) => PEWS_AGE_BANDS.find((b) => b.key === key);

// ─── Quiz ────────────────────────────────────────────────────────────────────
test("quiz pool is substantial", () => {
  assert.ok(quizPool(DRUGS).length > 100, `pool=${quizPool(DRUGS).length}`);
});

test("quiz: correct option always equals the exact data value", () => {
  const qs = generateQuiz(DRUGS, 10, mulberry32(42));
  assert.equal(qs.length, 10);
  for (const q of qs) {
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4, "options must be unique");
    assert.equal(q.options[q.correctIndex], q.correctText);
    const drug = DRUGS.find((d) => d.id === q.drugId);
    assert.ok(drug, `drug ${q.drugId} exists`);
    assert.ok(
      drug.doses.some((d) => formatDoseRange(d) === q.correctText),
      `${q.correctText} must be a real dose of ${drug.name}`,
    );
  }
});

test("quiz: deterministic for a fixed seed", () => {
  const a = generateQuiz(DRUGS, 5, mulberry32(7));
  const b = generateQuiz(DRUGS, 5, mulberry32(7));
  assert.deepEqual(a, b);
});

// ─── Syringe timer ───────────────────────────────────────────────────────────
test("syringe: basic remaining/time/finish maths", () => {
  const s = syringeStatus({ totalVolumeMl: 50, infusedMl: 10, rateMlPerHr: 4, nowMs: 0 });
  assert.equal(s.remainingMl, 40);
  assert.equal(s.hoursLeft, 10);
  assert.equal(s.finishMs, 36_000_000);
  assert.equal(s.overRun, false);
});

test("syringe: empty syringe and over-run", () => {
  const empty = syringeStatus({ totalVolumeMl: 20, infusedMl: 20, rateMlPerHr: 5, nowMs: 1000 });
  assert.equal(empty.remainingMl, 0);
  assert.equal(empty.hoursLeft, 0);
  const over = syringeStatus({ totalVolumeMl: 50, infusedMl: 60, rateMlPerHr: 5, nowMs: 0 });
  assert.equal(over.remainingMl, 0);
  assert.equal(over.overRun, true);
});

test("syringe: invalid inputs → null", () => {
  assert.equal(syringeStatus({ totalVolumeMl: 50, infusedMl: 0, rateMlPerHr: 0, nowMs: 0 }), null);
  assert.equal(syringeStatus({ totalVolumeMl: 0, infusedMl: 0, rateMlPerHr: 5, nowMs: 0 }), null);
  assert.equal(syringeStatus({ totalVolumeMl: 50, infusedMl: -1, rateMlPerHr: 5, nowMs: 0 }), null);
});

test("syringe: duration formatting", () => {
  assert.equal(formatDuration(2.5), "2 h 30 min");
  assert.equal(formatDuration(0.5), "30 min");
  assert.equal(formatDuration(3), "3 h");
  assert.equal(formatDuration(0), "0 min");
});

// ─── PEWS (Brighton) — hand-computed ─────────────────────────────────────────
test("pews 1: settled child scores 0, green", () => {
  const r = scorePews({ band: band("2-6"), behaviour: 0, cvDescriptor: 0, hr: 138, rr: 28, effort: "none", grunting: false, o2Score: 0, nebulisersQ15: false, persistentVomiting: false });
  assert.equal(r.total, 0);
  assert.equal(r.band, "green");
});

test("pews 2: mixed signs score 4, RED (Monaghan call criterion >=4, audit S-2)", () => {
  // behaviour 1 (sleeping) + CV 2 (HR 165 = +25 over 140) + resp 1 (RR 45 = +15 over 30; accessory = 1)
  const r = scorePews({ band: band("2-6"), behaviour: 1, cvDescriptor: 0, hr: 165, rr: 45, effort: "accessory", grunting: false, o2Score: 0, nebulisersQ15: false, persistentVomiting: false });
  assert.equal(r.cardiovascular, 2);
  assert.equal(r.respiratory, 1);
  assert.equal(r.total, 4);
  assert.equal(r.band, "red");
});

test("pews 3: HR boundaries +20 → 2, +30 → 3, bradycardia → 3, +19 → 0", () => {
  const b = band("2-6"); // normal 95–140
  assert.equal(pewsHrScore(b, 160), 2);
  assert.equal(pewsHrScore(b, 170), 3);
  assert.equal(pewsHrScore(b, 94), 3);
  assert.equal(pewsHrScore(b, 159), 0);
});

test("pews 4: RR boundaries +10 → 1, +20 → 2, low-rate rule needs retractions/grunting", () => {
  const b = band("0-1"); // normal 30–40
  assert.equal(pewsRrScore(b, 50, "none", false), 1);
  assert.equal(pewsRrScore(b, 60, "none", false), 2);
  assert.equal(pewsRrScore(b, 25, "retractions", false), 3); // 30−5 with retractions
  assert.equal(pewsRrScore(b, 25, "none", false), 0); // same rate, no retractions/grunting → no points
  assert.equal(pewsRrScore(b, 24, "none", true), 3); // grunting satisfies the rule
});

test("pews 5: +2 modifiers push a 3 to red at 5, and stack to 5 from 1", () => {
  const base = { band: band("2-6"), behaviour: 1, cvDescriptor: 1, effort: "none", grunting: false, o2Score: 1, nebulisersQ15: false, persistentVomiting: false };
  const plain = scorePews(base);
  assert.equal(plain.total, 3);
  assert.equal(plain.band, "amber");
  const withNebs = scorePews({ ...base, nebulisersQ15: true });
  assert.equal(withNebs.total, 5);
  assert.equal(withNebs.band, "red");
  const stacked = scorePews({ ...base, behaviour: 1, cvDescriptor: 0, o2Score: 0, nebulisersQ15: true, persistentVomiting: true });
  assert.equal(stacked.total, 5);
  assert.equal(stacked.band, "red");
});

test("pews 6: a single category at 3 is red even at total 3", () => {
  const r = scorePews({ band: band("6-12"), behaviour: 3, cvDescriptor: 0, effort: "none", grunting: false, o2Score: 0, nebulisersQ15: false, persistentVomiting: false });
  assert.equal(r.total, 3);
  assert.equal(r.anyCategory3, true);
  assert.equal(r.band, "red");
});

test("pews 7: FiO2 top tier alone makes respiratory 3 → red", () => {
  const r = scorePews({ band: band("1-2"), behaviour: 0, cvDescriptor: 0, effort: "none", grunting: false, o2Score: 3, nebulisersQ15: false, persistentVomiting: false });
  assert.equal(r.respiratory, 3);
  assert.equal(r.band, "red");
});

test("pews 8: total 3 with no category at 3 stays amber", () => {
  const r = scorePews({ band: band("12+"), behaviour: 1, cvDescriptor: 1, effort: "none", grunting: false, o2Score: 1, nebulisersQ15: false, persistentVomiting: false });
  assert.equal(r.total, 3);
  assert.equal(r.anyCategory3, false);
  assert.equal(r.band, "amber");
});

// ─── Backup ──────────────────────────────────────────────────────────────────
const sampleProfiles = [
  { id: "p1", name: "Bed 4", weightKg: 12.5, ageYears: 4 },
  { id: "p2", name: "Bed 7", weightKg: 8, ageYears: 1.5 },
];
const sampleHistory = [
  { id: "h1", ts: 1730000000000, panelId: "cbc", band: "child", patientLabel: "Bed 4", values: { hb: 11.2, wbc: "high" } },
  { id: "h2", ts: 1730000100000, panelId: "abg", band: "infant", values: { ph: 7.32 } },
];

test("backup: export → import round-trip is equal", () => {
  const text = serializeBackup(buildBackup(sampleProfiles, sampleHistory, "2026-12-08T00:00:00.000Z"));
  const parsed = parseBackup(text);
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.profiles, sampleProfiles);
  assert.deepEqual(parsed.labHistory, sampleHistory);
});

test("backup: invalid files are rejected whole", () => {
  assert.equal(parseBackup("not json at all").ok, false);
  assert.equal(parseBackup(JSON.stringify({ format: "other", version: 1, profiles: [], labHistory: [] })).ok, false);
  assert.equal(parseBackup(JSON.stringify({ format: "peadscal-backup", version: 2, profiles: [], labHistory: [] })).ok, false);
  const badProfile = buildBackup([{ id: "x", name: "B", weightKg: -3, ageYears: 2 }], [], "t");
  assert.equal(parseBackup(serializeBackup(badProfile)).ok, false);
  const badEntry = buildBackup([], [{ id: "h", ts: 1, panelId: "cbc", band: "alien", values: {} }], "t");
  assert.equal(parseBackup(serializeBackup(badEntry)).ok, false);
  const badValue = buildBackup([], [{ id: "h", ts: 1, panelId: "cbc", band: "child", values: { x: null } }], "t");
  assert.equal(parseBackup(serializeBackup(badValue)).ok, false);
});

// ─── Dose chart ──────────────────────────────────────────────────────────────
test("dose chart: emergency values equal calculateDose outputs (10 kg)", () => {
  const chart = buildDoseChart(DRUGS, INFUSION_DRUGS, 10, 48);
  assert.ok(chart.emergency.length > 0);
  const first = DRUGS.filter((d) => d.category === "emergency")[0];
  const line = chart.emergency.find((l) => l.name === first.name);
  assert.ok(line, "first emergency drug is on the chart");
  const expected = first.doses.map((dose) => {
    const calc = calculateDose(dose, 10, 48);
    let s = `${dose.label ? dose.label + " · " : ""}${dose.route}: ${calc.dose}`; // indication label first (audit F16)
    if (calc.range && calc.range !== "(fixed dose)") s += ` ${calc.range}`;
    if (dose.frequency) s += ` · ${dose.frequency}`;
    if (dose.maxDose) s += ` · max ${dose.maxDose}`;
    return s;
  }).join("\n");
  assert.equal(line.detail, expected);
});

test("dose chart: infusion rates equal the infusion engine (5/10/20 kg)", () => {
  for (const w of [5, 10, 20]) {
    const chart = buildDoseChart(DRUGS, INFUSION_DRUGS, w, 24);
    assert.ok(chart.infusions.length >= 8, `weight ${w}: ${chart.infusions.length} infusions`);
    for (const id of COMMON_INFUSION_IDS) {
      const drug = INFUSION_DRUGS.find((d) => d.id === id);
      if (!drug) continue;
      const line = chart.infusions.find((l) => l.name === drug.name);
      assert.ok(line, `${drug.name} on chart at ${w} kg`);
      const recipe = computeRecipe(drug, 0, w, 50);
      const dose = drug.typicalDose ?? drug.minDose;
      const rate = calculateInfusionRate(dose, drug.primaryUnit, w, recipe.finalConc_per_mL);
      assert.equal(line.detail, `${dose} ${drug.primaryUnit} → ${formatRate(rate)}`);
    }
  }
});

// ─── Vent starter ────────────────────────────────────────────────────────────
test("vent starter: sourced numbers only (Vt 6–8 mL/kg, PEEP 5, age RR guide)", () => {
  const r = ventStarter(10, "1-5");
  assert.equal(r.vtLowMl, 60);
  assert.equal(r.vtHighMl, 80);
  assert.equal(r.rateLow, 20);
  assert.equal(r.rateHigh, 30);
  assert.equal(r.peepStart, 5);
  assert.equal(ventStarter(0, "1-5"), null);
  assert.equal(ventBandForAge(0.5).key, "infant");
  assert.equal(ventBandForAge(8).key, "6-11");
});

// ─── Vial compare ────────────────────────────────────────────────────────────
test("vial: concentration tokens are extracted", () => {
  assert.ok(concentrationTokens("Adrenaline 1 mg/mL ampoule").includes("1 mg/ml"));
  assert.ok(concentrationTokens("10 mg/2 mL").includes("10 mg"));
  assert.deepEqual(concentrationTokens("no numbers here"), []);
});

test("vial: match / farq verdicts against known presentations", () => {
  const known = knownInfoForDrug({ name: "TestDrug", formulations: ["10 mg/mL vial"] }, undefined);
  assert.equal(compareVial("10 mg/mL", known).kind, "match");
  assert.equal(compareVial("5 mg/mL", known).kind, "mismatch");
  assert.equal(compareVial("unclear", known).kind, "mismatch");
  assert.equal(compareVial("10 mg/mL", null).kind, "mismatch");
});

// ─── Ward summary ────────────────────────────────────────────────────────────
test("ward summary: age bands + sheet contents", () => {
  assert.equal(ageBandLabel(0.05), "Neonate");
  assert.equal(ageBandLabel(0.5), "Infant");
  assert.equal(ageBandLabel(5), "Child");
  assert.equal(ageBandLabel(15), "Adolescent");
  assert.equal(ageBandLabel(30), "Adult");
  const sheet = buildWardSummary(sampleProfiles, new Date(1730000000000));
  assert.ok(sheet.includes("Bed 4"));
  assert.ok(sheet.includes("12.5 kg"));
  assert.ok(buildWardSummary([], new Date()).includes("No saved patients."));
});

// ─── Pearls ──────────────────────────────────────────────────────────────────
test("pearls: 30 in-app pearls, daily rotation stays in range", () => {
  assert.equal(PEARLS.length, 30);
  for (const p of PEARLS) {
    assert.ok(p.text.length > 10 && p.source.length > 0);
  }
  const picked = pearlForDate(new Date(2026, 11, 8));
  assert.ok(PEARLS.includes(picked));
});

// ─── Emergency audit fixes (2026-12-10, dataset level) ──────────────────────
const drugById = (id) => DRUGS.find((d) => d.id === id);

test("emergency P1: atropine cap is 0.5 mg single dose at every age/weight", () => {
  const dose0 = drugById("atropine").doses[0];
  assert.equal(dose0.ageSpecificMaxDose, undefined);
  assert.equal(dose0.maxDose, "0.5 mg (single dose)");
  // infant, 30 kg × 8 mo: raw 0.6 mg — the old 1 mg infant cap must NOT apply
  const infant = calculateDose(dose0, 30, 8);
  assert.equal(infant.doseCap, 0.5);
  assert.equal(infant.dose, "0.5 mg");
  assert.equal(infant.exceedsAdultMax, true);
  // adolescent, 40 kg × 15 yr: raw 0.8 mg — the old 3 mg cap must NOT apply
  const teen = calculateDose(dose0, 40, 180);
  assert.equal(teen.doseCap, 0.5);
  assert.equal(teen.dose, "0.5 mg");
  // no age on record: fallback cap is still 0.5, not the old 1 mg
  const noAge = calculateDose(dose0, 30);
  assert.equal(noAge.doseCap, 0.5);
  assert.equal(noAge.dose, "0.5 mg");
  // under the cap: 10 kg → 0.2 mg, uncapped
  const small = calculateDose(dose0, 10, 60);
  assert.equal(small.dose, "0.2 mg");
  assert.equal(small.exceedsAdultMax, false);
});

test("emergency P3: naloxone headline dose is full reversal 0.1 mg/kg, cap 2 mg", () => {
  const n = drugById("naloxone");
  assert.match(n.doses[0].label, /^Full reversal — opioid overdose/); // loop9: population declared in label
  assert.ok(n.doses[1].label.startsWith("Titration"));
  assert.match(n.doses[2].label, /^Continuous infusion/); // loop9: population declared
  assert.equal(calculateDose(n.doses[0], 10).dose, "1 mg");
  const big = calculateDose(n.doses[0], 30);
  assert.equal(big.doseCap, 2);
  assert.equal(big.dose, "2 mg");
  assert.equal(big.exceedsAdultMax, true);
  // titration is HL 1-5 mcg/kg (audit F17), labelled titration only
  assert.equal(calculateDose(n.doses[1], 10).dose, "0.01 – 0.05 mg");
});

test("dextrose HL 25 GRAM single-dose cap (2026-12-20; was uncapped, old test locked a 25 mL misreading)", () => {
  const dex = drugById("dextrose");
  // 25 g, never 25 mL: D10 250 mL, D25 100 mL (HL 24e front card)
  assert.ok(!/max 25 mL/i.test(dex.doses.map((d) => `${d.label} ${d.notes ?? ""}`).join(" ")));
  assert.match(dex.doses[0].label, /max single dose 25 g = 250 mL of D10/);
  assert.match(dex.doses[1].label, /max single dose 25 g = 100 mL of D25/);
  assert.equal(dex.doses[0].maxSingleDose_num, 250);
  assert.equal(dex.doses[1].maxSingleDose_num, 100);
  // below the ceiling the weight-based range is untouched
  const d25 = calculateDose(dex.doses[1], 20, 60);
  assert.equal(d25.doseCap, 100);
  assert.equal(d25.dose, "40 – 80 mL of D25");
  assert.equal(d25.exceedsAdultMax, false);
  // 25 kg = exactly 25 g at the high end, not over
  assert.equal(calculateDose(dex.doses[1], 25, 60).dose, "50 – 100 mL of D25");
  // above 25 kg the high end stops; 50 kg collapses to the cap
  const big = calculateDose(dex.doses[1], 30, 60);
  assert.equal(big.dose, "60 – 100 mL of D25");
  assert.equal(big.exceedsAdultMax, true);
  assert.match(big.adultMaxLabel, /capped at 100 mL of D25/);
  assert.equal(calculateDose(dex.doses[1], 50, 60).dose, "100 mL of D25");
  assert.equal(calculateDose(dex.doses[1], 150, 60).dose, "100 mL of D25");
  assert.equal(calculateDose(dex.doses[0], 4, 0).dose, "8 – 16 mL of D10");
  // emergency tab / sheet helper — same ceiling, capped flag for UI
  assert.deepEqual(cappedDextroseMl(5, 10, 10, 250), { text: "50–100", capped: false, lo: 50, hi: 100 });
  assert.deepEqual(cappedDextroseMl(5, 10, 30, 250), { text: "150–250", capped: true, lo: 150, hi: 250 });
  assert.deepEqual(cappedDextroseMl(2, 4, 30, 100), { text: "60–100", capped: true, lo: 60, hi: 100 });
  assert.deepEqual(cappedDextroseMl(5, 10, 50, 250), { text: "250", capped: true, lo: 250, hi: 250 });
  assert.deepEqual(cappedDextroseMl(2, 4, 150, 100), { text: "100", capped: true, lo: 100, hi: 100 });
  assert.deepEqual(cappedDextroseMl(2, 2, 4, 250), { text: "8", capped: false, lo: 8, hi: 8 });
  // band maths (grams = mL/kg x concentration)
  const gPerKg = (mlPerKg, gPerMl) => +(mlPerKg * gPerMl).toFixed(2);
  assert.equal(gPerKg(5, 0.1), 0.5);
  assert.equal(gPerKg(10, 0.1), 1);
  assert.equal(gPerKg(2, 0.25), 0.5);
  assert.equal(gPerKg(4, 0.25), 1);
  assert.equal(gPerKg(2, 0.1), 0.2);
});

test("emergency P6: amiodarone subsequent-dose max 150 mg (PALS 2025, audit F2) + no D5W-only wording", () => {
  const am = drugById("amiodarone");
  // Dataset clause is Domain A; emergency surfaces state it independently
  // (asserted in tests/audit-emergency.test.mjs). Here: no D5W-only wording.
  assert.ok(!/D5W only, NOT NS/.test(am.doses[0].notes));
  assert.ok(!/D5W ONLY/.test(am.warnings.join(" ")));
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
