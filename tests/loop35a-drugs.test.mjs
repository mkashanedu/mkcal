/**
 * Loop-35A drugs regression tests (2026-12-12) — reaudit-loop34-1
 * Minor 1-3 (label/mirror, completeness, cap-disclosure),
 * sample-50 offset-277 harvest.
 * Run: TMPDIR=<writable> node --test tests/loop35a-drugs.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
import test from "node:test";
import { FIGURE_BANDS, censusNonCalcRows, censusRows } from "./hl-census.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop35a-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/drugs.ts", "constants/formularyConverted.ts", "constants/allDrugs.ts",
  "constants/infusions.ts", "constants/studyTopics.ts",
  "data/formularyData.ts", "data/hlNewDrugs1.ts", "data/hlNewDrugs2.ts",
  "data/hlNewDrugs3.ts", "data/hlNewDrugs4.ts", "data/allFormularyDrugs.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const { DRUGS, calculateDose } = require(join(outDir, "constants/allDrugs.js"));
const { FORMULARY_DRUGS, calculateFormularyDose } = require(join(outDir, "data/allFormularyDrugs.js"));
const { INFUSION_DRUGS } = require(join(outDir, "constants/infusions.js"));
const get = (id) => DRUGS.find((d) => d.id === id);
const fget = (id) => FORMULARY_DRUGS.find((d) => d.id === id);
const out = (o) => o.dose ?? o.calculated;
const bands = JSON.parse(readFileSync(join(here, "hl-population-bands.json"), "utf8"));

test("35A census: exact stats, violations 0, counts, caps, frequency", () => {
  const rows = [], non = [], all = [];
  for (const [ds, arr, key] of [["calc", DRUGS, "doses"], ["form", FORMULARY_DRUGS, "dosing"]])
    for (const d of arr) d[key].forEach((r, i) => {
      if (r.calculable === false) {
        non.push({ ds, id: d.id, index: i, label: r.label, frequency: r.frequency, notes: r.notes });
        return;
      }
      all.push(r);
      rows.push({ ds, id: d.id, index: i, name: d.name, reference: d.reference, label: r.label,
        gate: r.minAgeMonths ?? 0, exclusive: !!r.minAgeExclusive,
        maxAge: r.maxAgeMonths, maxExclusive: !!r.maxAgeExclusive });
    });
  const { stats, violations } = censusRows(rows, bands);
  console.log("Loop-35A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  // Net +14 calculable mapped (etomidate hypotensive +2,
  // chlorothiazide IV-increase x2 + hyperinsulinemia, both
  // surfaces +6, ketorolac ophthalmic x3 both surfaces +6).
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */, mapped: 1955 /* loop-36A +6 */, named: 119 /* loop-37A */, exceptionRows: 85 });
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372);
  const nc = censusNonCalcRows(non);
  assert.deepEqual(nc.stats, { rows: 409, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* I 2026-12-20 */,
    populationNotEncodedInLabel: 12, unverifiedInLabel: 2,
    labelledInNotesOnly: 66 });
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */);
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */);
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
  const noCap = (extra) => all.filter((r) =>
    r.maxSingleDose_num === undefined && r.maxDailyDose_num === undefined && extra(r)).length;
  assert.equal(all.length, 2074 /* 2026-12-20 G1+G2 */ /* loop-37A */);
  assert.equal(noCap(() => true), 659 /* 2026-12-22 duplicate rows -2 */ /* I chloramphenicol x2 */ /* 2026-12-20 splits, HL no-max rows */ /* 2026-12-20 dextrose 25 g caps x2 */ /* loop-37A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined), 638 /* loop-37A */ /* loop-37A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined), 635 /* loop-37A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose), 554 /* loop-37A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose
    && r.maxDailyDosePerKg_num === undefined), 477 /* loop-37A */);
  assert.equal(all.filter((r) => !r.frequency).length, 43 /* I VZIG x12 */);
  assert.equal(all.filter((r) => r.min !== undefined && r.max !== undefined
    && r.min > r.max).length, 0);
});


test("35A Minor 1: indications, route labels, ivacaftor notes", () => {
  for (const d of [get("fx-chlorpromazine"), fget("f-chlorpromazine-tablet")]) {
    assert.ok(d.indications.some((s) => /Psychosis/.test(s)));
    assert.ok(d.indications.some((s) => /Antiemetic/.test(s)));
  }
  assert.match(fget("f-chlorpromazine-tablet").dosing[1].label, /NOT a tablet dose/);
  assert.ok(get("fx-ketorolac").indications.some((s) => /Ophthalmic/.test(s)));
  assert.match(fget("f-ketorolac-tablet").dosing[0].label, /NOT a tablet dose/);
  assert.match(fget("f-etomidate-tablet").dosing[0].label, /NOT a tablet dose/);
  assert.match(fget("f-chlorothiazide-syrup").dosing[1].label, /NOT a syrup dose/);
  assert.match(fget("f-chlorothiazide-syrup").dosing[5].label, /NOT a syrup dose/);
  for (const id of ["fx-carbinoxamine", "fx-chlorothiazide", "fx-etomidate", "fx-fluvoxamine", "fx-ivacaftor"])
    assert.ok(get(id).indications.length > 0, id);
  for (const id of ["f-carbinoxamine-syrup", "f-chlorothiazide-syrup", "f-etomidate-tablet", "f-fluvoxamine-tablet", "f-ivacaftor-tablet"])
    assert.ok(fget(id).indications.length > 0, id);
  assert.match(get("fx-ivacaftor").doses[0].notes, /HL ivacaftor granules under 2 mo and at least 3 kg: 5\.8 mg PO Q12 hr/);
  assert.match(fget("f-ivacaftor-tablet").dosing[2].notes, /4 to under 6 mo and at least 5 kg: 25 mg/);
});

test("35A Minor 2: completeness rows mirrored", () => {
  assert.equal(get("fx-etomidate").doses.length, 2);
  assert.equal(fget("f-etomidate-tablet").dosing.length, 2);
  assert.equal(out(calculateDose(get("fx-etomidate").doses[1], 20, 72)), "3 mg/dose");
  assert.equal(out(calculateDose(get("fx-etomidate").doses[1], 150, 180)), "20 mg/dose");
  assert.equal(get("fx-chlorothiazide").doses.length, 9);
  assert.equal(fget("f-chlorothiazide-syrup").dosing.length, 9);
  assert.equal(out(calculateDose(get("fx-chlorothiazide").doses[6], 5, 3)), "100 – 200 mg/day");
  assert.equal(out(calculateDose(get("fx-chlorothiazide").doses[7], 20, 72)), "400 mg/day");
  assert.equal(out(calculateDose(get("fx-chlorothiazide").doses[8], 3, 0)), "21 – 30 mg/day");
  assert.match(fget("f-chlorothiazide-syrup").dosing[6].label, /NOT a syrup dose/);
  assert.equal(get("fx-ketorolac").doses.length, 6);
  assert.equal(fget("f-ketorolac-tablet").dosing.length, 6);
  for (const r of get("fx-ketorolac").doses.slice(3))
    assert.equal(out(calculateDose(r, 20, 72)), "1 drop/dose");
  assert.match(fget("f-ketorolac-tablet").dosing[3].label, /NOT a tablet dose/);
  assert.equal(out(calculateDose(get("fx-ketorolac").doses[4], 20, 30)), "—"); // refractive row 3 yr+
});

test("35A Minor 3: cap disclosures and structured caps", () => {
  assert.match(get("fx-paromomycin-sulfate").doses[0].label, /HL states no maximum for this indication — no structured cap/);
  assert.match(fget("f-paromomycin-sulfate-tablet").dosing[0].label, /no structured cap/);
  assert.equal(out(calculateDose(get("fx-paromomycin-sulfate").doses[0], 100, 180)), "833.3 – 1166.6 mg/dose");
  for (const rows of [get("fx-chlorothiazide").doses, fget("f-chlorothiazide-syrup").dosing])
    for (const i of [1, 5, 6, 7]) assert.match(rows[i].label, /HL states no IV mg maximum — no structured cap/);
  assert.equal(out(calculateDose(get("fx-chlorothiazide").doses[5], 100, 180)), "500 – 1000 mg/day");
  assert.deepEqual(get("fx-carbinoxamine").doses.slice(3).map((r) => [r.maxSingleDose_num, r.maxDailyDose_num]),
    [[8, 16], [12, 24], [8, 32], [16, 32]]);
  assert.deepEqual(fget("f-carbinoxamine-syrup").dosing.slice(3).map((r) => r.maxSingleDose_num), [8, 12, 8, 16]);
  for (const rows of [get("fx-gabapentin").doses, fget("f-gabapentin-tab").dosing, fget("f-gabapentin-syrup").dosing])
    for (const i of [0, 1, 2]) assert.match(rows[i].label, /HL states no mg maximum/);
  assert.equal(out(calculateDose(get("fx-gabapentin").doses[0], 100, 96)), "1000 – 1500 mg/day");
  assert.match(get("norepinephrine").doses[0].label, /HL max 2 mcg\/kg\/min/);
  assert.match(fget("f-noradrenaline-inotrope").dosing[0].label, /max 2 mcg\/kg\/min/);
  assert.match(fget("f-norepinephrine-bitartrate-inotrope").dosing[0].label, /max 2 mcg\/kg\/min/);
  assert.ok(!fget("f-norepinephrine-bitartrate-inotrope").indications.some((s) => /Cg\/kg/.test(s)));
  for (const r of [get("morphine").doses[8], get("morphine").doses[9], get("fentanyl").doses[2], get("fentanyl").doses[3],
    fget("f-morphine-iv").dosing[0], fget("f-morphine-iv").dosing[1],
    fget("f-fentanyl-iv").dosing[0], fget("f-fentanyl-iv").dosing[1]]) {
    assert.match(r.label, /HL states no mg maximum — no structured cap/);
    assert.ok(r.maxDose, r.label);
  }
  const cis = get("cisatracurium").doses[0];
  assert.match(cis.frequency, /Single IV bolus/);
  assert.equal(cis.maxSingleDose_num, 20);
  assert.equal(out(calculateDose(cis, 100, 180)), "10 – 15 mg"); // K3: J7 label range 0.1-0.15 mg/kg, 1 mo and over
});

test("35A sample offset-277 harvest", () => {
  assert.equal(get("fx-cetirizine").doses[3].maxSingleDose_num, 10);
  assert.deepEqual([get("fx-fluoxetine-hydrochloride").doses[0].maxSingleDose_num,
    get("fx-fluoxetine-hydrochloride").doses[1].maxSingleDose_num], [10, 20]);
  assert.equal(get("fx-minocycline").doses[1].maxSingleDose_num, 100);
  assert.deepEqual(get("fx-nirsevimab").doses.map((r) => r.maxSingleDose_num), [50, 100, 200]);
  assert.deepEqual(get("fx-nortriptyline-hydrochloride").doses.map((r) => r.maxSingleDose_num), [20, 10, 35]);
  assert.match(get("fx-nortriptyline-hydrochloride").doses[0].notes, /HL nocturnal enuresis 8-11 yr/);
  assert.deepEqual([get("fx-primidone").doses[2].maxSingleDose_num, get("fx-primidone").doses[2].maxDailyDose_num], [125, 375]);
  assert.match(get("fx-primidone").doses[0].label, /HL states no mg maximum/);
  assert.match(fget("f-granisetron-syrup").dosing[0].label, /NOT a syrup dose/);
  assert.match(get("quinine").doses[1].notes, /WHO severe-malaria maintenance: 10 mg\/kg/);
  assert.match(get("propofol").doses[0].label, /no mg maximum stated/);
  assert.match(get("dantrolene").doses[1].notes, /HL post-crisis regimen differs/);
  assert.match(get("diethylcarbamazine").doses[0].label, /WHO states no mg maximum/);
  assert.match(get("fx-foscarnet").doses[0].label, /HL states no mg maximum/);
  for (const id of ["fx-foscarnet", "fx-nirsevimab", "fx-primidone"])
    assert.ok(get(id).indications.length > 0, id);
});
