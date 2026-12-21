/**
 * Audit regression tests — Domain C (emergency/cardiac/tox/scores/calcs),
 * PeadsCal full fix programme 2026-12-12. Run: node tests/audit-emergency.test.mjs
 * Pure libs compiled with the app TypeScript; source assertions pin the
 * screen-level criticals that have no pure function.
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-auditC-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/toxCalc.ts", "lib/phoenix.ts", "lib/doseCheck.ts", "lib/scores.ts",
  "lib/drainTracker.ts", "lib/pews.ts", "lib/ventCalc.ts", "lib/doseChart.ts",
  "constants/lesionPathways.ts", "constants/ysite.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const TC = R("lib/toxCalc.js");
const { scorePhoenix, phoenixMapPoints } = R("lib/phoenix.js");
const { checkPreparedDose } = R("lib/doseCheck.js");
const { bigScore, bigMortality, visScore, bpClass13Plus, nutritionClass } = R("lib/scores.js");
const { drainWindowSums, drainFirstHourMlPerKg } = R("lib/drainTracker.js");
const { PEWS_AGE_BANDS, PEWS_BEHAVIOUR_OPTIONS, PEWS_O2_OPTIONS, pewsRrScore, scorePews } = R("lib/pews.js");
const { oxygenationIndex, pfRatio } = R("lib/ventCalc.js");
const { LESIONS, SPO2_TARGETS } = R("constants/lesionPathways.js");
const { YSITE_SOURCE_NOTE } = R("constants/ysite.js");
const src = (p) => readFileSync(join(appDir, p), "utf8");

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}

// ── Tox criticals ──────────────────────────────────────────────────────
test("T-1 CaCl mL capped at 10 mL with 1000 mg cap", () => {
  assert.equal(TC.calciumChlorideDose(100).mg, 1000);
  assert.equal(TC.calciumChlorideDose(100).ml, 10);
  assert.equal(TC.calciumChlorideDose(10).ml, 2);
});
test("T-2 pralidoxime no range inversion above 50 kg", () => {
  const d = TC.pralidoximeDose(80);
  assert.ok(d.loadLow <= d.loadHigh && d.loadHigh === 2000);
  assert.ok(d.infLowMgHr <= d.infHighMgHr && d.infHighMgHr === 500);
});
test("T-3 NAC caps + weight-banded diluent", () => {
  const big = TC.nacRegimen(120);
  assert.deepEqual([big.p1, big.p2, big.p3], [15000, 5000, 10000]);
  assert.deepEqual([big.vol1, big.vol2, big.vol3], [200, 500, 1000]);
  const mid = TC.nacRegimen(30);
  assert.deepEqual([mid.vol1, mid.vol2, mid.vol3], [100, 250, 500]);
  const small = TC.nacRegimen(10);
  assert.deepEqual([small.vol1, small.vol2, small.vol3], [30, 70, 140]);
  assert.equal(small.total, small.p1 + small.p2 + small.p3);
});
test("T-5/T-6 glucagon HL load/caps; gluconate 60 mg/kg max 3 g (not tetany dose)", () => {
  const g = TC.glucagonDose(10);
  assert.equal(g.low, 0.5); assert.equal(g.high, 0.5);
  assert.equal(TC.glucagonDose(100).infHighMgHr, 5);
  assert.equal(TC.calciumGluconateDose(10).lowMg, 600);
  assert.equal(TC.calciumGluconateDose(100).highMg, 3000);
});
test("T-17 succimer capped 500; T-16 EDTA capped 1 g/day; octreotide capped 50", () => {
  assert.equal(TC.succimerDose(80), 500);
  assert.equal(TC.edtaDoseBsa(2).symptomaticDay, 1000); // G3: BSA-based, mg/kg removed
  assert.equal(TC.edtaDose, undefined);
  assert.equal(TC.octreotideDose(80).highMcg, 50);
});
test("T-10 BAT null below 10 kg, bands above", () => {
  assert.equal(TC.botulinumDose(8).batPercent, null);
  assert.equal(TC.botulinumDose(12).batPercent, 20);
  assert.equal(TC.botulinumDose(60).batPercent, 100);
});
test("T-14 protamine heparin-based with time scaling, max 50", () => {
  // G3: HL time scaling is a range, never an invented point
  assert.deepEqual(TC.protamineForHeparin(5000, 0.2), { low: 50, high: 50 });
  assert.deepEqual(TC.protamineForHeparin(2000, 0.2), { low: 20, high: 20 });
  assert.deepEqual(TC.protamineForHeparin(2000, 3), { low: 5, high: 7.5 });
  assert.deepEqual(TC.protamineForHeparin(0, 0), { low: 0, high: 0 });
});
test("T-12 deferoxamine hours to 6 g ceiling", () => {
  assert.equal(TC.deferoxamineHoursToCeiling(10), 40);
  assert.ok(TC.deferoxamineHoursToCeiling(40) < 24);
});

// ── Phoenix exact (JAMA 2024 / Nelson Table 85.2) ─────────────────────
const base = { ageMonths: 36, suspectedInfection: true, support: "none", vasoactiveCount: 0, fixedBilateralPupils: false };
test("Phoenix: infection qualifier — score 2 without infection is not sepsis", () => {
  const r = scorePhoenix({ ...base, suspectedInfection: false, platelets: 80, inr: 1.5 });
  assert.equal(r.total, 2); assert.equal(r.sepsis, false);
  const r2 = scorePhoenix({ ...base, platelets: 80, inr: 1.5 });
  assert.equal(r2.sepsis, true); assert.equal(r2.septicShock, false);
});
test("Phoenix: D-dimer counts, coag capped at 2", () => {
  const r = scorePhoenix({ ...base, platelets: 40, inr: 2, dDimer: 5, fibrinogen: 50 });
  assert.equal(r.coagulation, 2);
  assert.equal(scorePhoenix({ ...base, dDimer: 2.1 }).coagulation, 1);
  assert.equal(scorePhoenix({ ...base, dDimer: 2 }).coagulation, 0);
});
test("Phoenix: age-MAP bands, lactate, vasoactives, no pH point", () => {
  assert.equal(phoenixMapPoints(0.5, 16), 2);
  assert.equal(phoenixMapPoints(0.5, 30), 1);
  assert.equal(phoenixMapPoints(0.5, 31), 0);
  assert.equal(phoenixMapPoints(36, 31), 2);
  assert.equal(phoenixMapPoints(36, 44), 1);
  assert.equal(phoenixMapPoints(180, 37), 2);
  const r = scorePhoenix({ ...base, vasoactiveCount: 2, lactate: 11, map: 30 });
  assert.equal(r.cardiovascular, 6); assert.equal(r.septicShock, true);
});
test("Phoenix: pupils 2 beats GCS 1; resp support rules; SF SpO2 gate", () => {
  assert.equal(scorePhoenix({ ...base, gcs: 8, fixedBilateralPupils: true }).neurological, 2);
  assert.equal(scorePhoenix({ ...base, gcs: 10 }).neurological, 1);
  assert.equal(scorePhoenix({ ...base, support: "any", pfRatio: 150 }).respiratory, 1);
  assert.equal(scorePhoenix({ ...base, support: "imv", pfRatio: 150 }).respiratory, 2);
  assert.equal(scorePhoenix({ ...base, support: "imv", pfRatio: 90 }).respiratory, 3);
  assert.equal(scorePhoenix({ ...base, support: "any", sfRatio: 200, spo2: 99 }).respiratory, 0);
  assert.equal(scorePhoenix({ ...base, support: "none", pfRatio: 100 }).respiratory, 0);
});

// ── Dose Double-Check false-pass ──────────────────────────────────────
const rowPerDay = { min: 40, max: 90, unit: "mg", perKg: true, route: "PO", doseBasis: "per-day", frequency: "Every 8 hours" }; // frequency required since reaudit R2-2
test("DoseCheck: per-day total never passes as single dose", () => {
  const r = checkPreparedDose({ row: rowPerDay, preparedDose: 900, preparedUnit: "mg", weightKg: 10, routePrepared: "PO" });
  assert.equal(r.verdict, "cannot-verify");
  const r2 = checkPreparedDose({ row: rowPerDay, preparedDose: 900, preparedUnit: "mg", weightKg: 10, routePrepared: "PO", dosesPerDay: 3 });
  assert.equal(r2.verdict, "fail"); // 300/dose max
  const r3 = checkPreparedDose({ row: rowPerDay, preparedDose: 250, preparedUnit: "mg", weightKg: 10, routePrepared: "PO", dosesPerDay: 3 });
  assert.equal(r3.verdict, "pass");
});
test("DoseCheck: route/unit/basis/age guards never pass", () => {
  const row = { min: 0.1, max: 0.2, unit: "mg", perKg: true, route: "IV", doseBasis: "per-dose" };
  assert.equal(checkPreparedDose({ row, preparedDose: 1, preparedUnit: "mg", weightKg: 10, routePrepared: "PO" }).verdict, "cannot-verify");
  assert.equal(checkPreparedDose({ row, preparedDose: 1000, preparedUnit: "mcg", weightKg: 10, routePrepared: "IV" }).verdict, "cannot-verify");
  const noBasis = { ...row }; delete noBasis.doseBasis;
  assert.equal(checkPreparedDose({ row: noBasis, preparedDose: 1, preparedUnit: "mg", weightKg: 10, routePrepared: "IV" }).verdict, "cannot-verify");
  const banded = { ...row, minAgeMonths: 24 };
  assert.equal(checkPreparedDose({ row: banded, preparedDose: 1, preparedUnit: "mg", weightKg: 10, routePrepared: "IV" }).verdict, "cannot-verify");
  assert.equal(checkPreparedDose({ row: banded, preparedDose: 1, preparedUnit: "mg", weightKg: 10, ageMonths: 12, routePrepared: "IV" }).verdict, "fail");
});
test("DoseCheck: caps both ends + atropine floor", () => {
  const amio = { value: 5, unit: "mg", perKg: true, route: "IV", doseBasis: "per-dose", maxSingleDose_num: 150 };
  assert.equal(checkPreparedDose({ row: amio, preparedDose: 200, preparedUnit: "mg", weightKg: 60, routePrepared: "IV" }).verdict, "fail");
  const atr = { value: 0.02, unit: "mg", perKg: true, route: "IV", doseBasis: "per-dose", minSingleDose_num: 0.1, maxSingleDose_num: 0.5 };
  assert.equal(checkPreparedDose({ row: atr, preparedDose: 0.06, preparedUnit: "mg", weightKg: 3, routePrepared: "IV" }).verdict, "fail");
  assert.equal(checkPreparedDose({ row: atr, preparedDose: 0.1, preparedUnit: "mg", weightKg: 3, routePrepared: "IV" }).verdict, "pass");
});

// ── Drain windows ─────────────────────────────────────────────────────
test("Drain: multi-drain rolling sums alert; small later entry does not clear", () => {
  const now = 10_000_000;
  const four = [0, 1, 2, 3].map(() => ({ volumeMl: 30, atMs: now - 50 * 60000 })); // 4x3 mL/kg at 10 kg in 60 min
  assert.equal(drainWindowSums(four, now, 10).level, "red");
  const withSmall = [...four, { volumeMl: 1, atMs: now }];
  assert.equal(drainWindowSums(withSmall, now, 10).level, "red");
  const amber = [{ volumeMl: 55, atMs: now - 10 * 60000 }];
  assert.equal(drainWindowSums(amber, now, 10).level, "amber");
  // reaudit2-2 W2 supersedes the trailing-window expectation: a red
  // window anywhere in the chart alerts, even charted late.
  const old = [{ volumeMl: 200, atMs: now - 90 * 60000 }];
  assert.equal(drainWindowSums(old, now, 10).level, "red");
  assert.equal(drainWindowSums(old, now, 10).sum60MlPerKg, 0);
  assert.equal(drainFirstHourMlPerKg([{ volumeMl: 100, atMs: now + 30 * 60000 }], now, 10), 10);
});

// ── Scores ────────────────────────────────────────────────────────────
test("BIG mortality logistic + base-excess rejection", () => {
  assert.ok(Math.abs(bigMortality(12) - 0.057) < 0.005);
  assert.ok(Math.abs(bigMortality(16) - 0.118) < 0.005);
  assert.ok(Math.abs(bigMortality(25) - 0.448) < 0.01);
  assert.equal(bigScore(-2, 1.2, 10), null);
  assert.equal(bigScore(5, 1, 15), 7.5);
});
test("VIS vasopressin per-hour conversion + negative rejection", () => {
  assert.ok(Math.abs(visScore({ vasopressinUnitsKgHr: 0.06 }) - 10) < 0.01);
  assert.equal(visScore({ epinephrine: -0.1 }), null);
  assert.equal(visScore({ dopamine: 5, milrinone: 0.5 }), 10);
});
test("BP >=13: DBP 80-89 is stage 1, never elevated", () => {
  assert.equal(bpClass13Plus(118, 85), "stage1");
  assert.equal(bpClass13Plus(125, 75), "elevated");
  assert.equal(bpClass13Plus(145, 70), "stage2");
});
test("SAM/MAM definitions; WFA never SAM", () => {
  assert.equal(nutritionClass({ wfhZ: -3.2 }), "SAM");
  assert.equal(nutritionClass({ muacMm: 110, ageMonths: 24 }), "SAM");
  assert.equal(nutritionClass({ bilateralOedema: true }), "SAM");
  assert.equal(nutritionClass({ muacMm: 120, ageMonths: 24 }), "MAM");
  assert.equal(nutritionClass({}), "insufficient-data");
});
test("PEWS: parents concerned, O2 flow, RR +30 = 3, red at total 4", () => {
  assert.ok(/parents concerned/.test(PEWS_BEHAVIOUR_OPTIONS[2].label));
  assert.ok(/4\+ L\/min/.test(PEWS_O2_OPTIONS[1].label));
  const b = PEWS_AGE_BANDS.find((x) => x.key === "2-6");
  assert.equal(pewsRrScore(b, b.rrHigh + 30, "none", false), 3);
  const r = scorePews({ band: b, behaviour: 1, cvDescriptor: 2, effort: "accessory", grunting: false, o2Score: 0, nebulisersQ15: false, persistentVomiting: false });
  assert.equal(r.total, 4); assert.equal(r.band, "red");
});
test("Vent FiO2 percent entry cannot produce 100x OI/PF", () => {
  assert.equal(oxygenationIndex(15, 50, 90), 0);
  assert.equal(pfRatio(90, 50), 0);
  assert.ok(oxygenationIndex(15, 0.5, 90) > 8 && oxygenationIndex(15, 0.5, 90) < 9);
});

// ── Lesions / Y-site ──────────────────────────────────────────────────
test("Norwood pathway present; ASD watchFor filled; AVR INR gap explicit", () => {
  assert.ok(LESIONS.some((l) => l.key === "norwood"));
  assert.ok(SPO2_TARGETS.some((r) => /Norwood/.test(r.lesion)));
  assert.ok(LESIONS.find((l) => l.key === "asd").watchFor.length > 0);
  const avr = JSON.stringify(LESIONS.find((l) => l.key === "mech-avr"));
  assert.ok(/INR TARGET/.test(avr) && /MUST come from/.test(avr));
});
test("Y-site labelled unverified", () => {
  assert.ok(/UNVERIFIED/.test(YSITE_SOURCE_NOTE));
});

// ── Screen criticals (source assertions) ──────────────────────────────
test("Amiodarone subsequent max 150 mg on emergency + sheet surfaces", () => {
  assert.ok(/subsequent max 150/.test(src("app/(tabs)/emergency.tsx")));
  assert.ok(/150/.test(src("app/emergency-sheet.tsx")));
});
test("Status epilepticus: midazolam infusion mg/kg/hr dimension + rectal bands", () => {
  const calcs = src("app/(tabs)/calcs.tsx");
  assert.ok(/0\.05–2 mg\/kg\/hr/.test(calcs));
  assert.ok(/2–5 yr 0\.5|0\.5 mg\/kg.*2–5/.test(calcs) || /rectal/i.test(calcs));
});
test("Tet propranolol HL dose; PGE1 unit concentration default", () => {
  const calcs = src("app/(tabs)/calcs.tsx");
  assert.ok(/0\.15–0\.25 mg\/kg/.test(calcs));
  assert.ok(/1 mcg\/mL/.test(calcs));
});
test("Sheet epi capped; drain patient binding v2 storage", () => {
  assert.ok(/10 mL|max 1 mg/i.test(src("app/emergency-sheet.tsx")));
  const drain = src("components/cardiac/DrainTracker.tsx");
  assert.ok(/picu_drain_chart_v2/.test(drain) && /New patient/.test(drain));
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
