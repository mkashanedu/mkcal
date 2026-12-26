/**
 * Loop-27A drugs regression tests (2026-12-12) — reaudit-loop26-1
 * Misleading 1-2 (azithromycin indication split; sodium bicarbonate
 * mirrors/formula), Minor 1-3 (pyrantel 1 g cap, frequencies,
 * label/notes mirrors), plus sample-50 offset-181 harvest
 * (carbamazepine suspension QID/notes, methylprednisolone asthma
 * cap transplant, milrinone frequency/route, lacosamide 1-mo gate).
 * Run: TMPDIR=<writable> node --test tests/loop27a-drugs.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop27a-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/drugs.ts", "constants/formularyConverted.ts", "constants/allDrugs.ts",
  "constants/infusions.ts",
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

test("27A census: exact stats, violations 0, counts, caps, frequency", () => {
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
  console.log("Loop-27A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  // +9 calculable mapped: azithromycin pharyngitis x3, enoxaparin
  // prophylaxis x6. Bicarbonate formula rows are non-calculable +2.
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */, mapped: 1955 /* loop-36A +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */, named: 119 /* loop-37A */, exceptionRows: 85 /* loop-34A quinidine +2 */ /* loop-31A oxcarbazepine +2 */ });
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372);
  const nc = censusNonCalcRows(non);
  assert.deepEqual(nc.stats, { rows: 409 /* loop-34A +1 */ /* loop-30A glucagon x2 calculable */, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* I 2026-12-20 */ /* loop-34A +2 */,
    populationNotEncodedInLabel: 12, unverifiedInLabel: 2 /* loop-34A -1 */,
    labelledInNotesOnly: 66 /* loop-30A */ });
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */);
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */);
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
  const noCap = (extra) => all.filter((r) =>
    r.maxSingleDose_num === undefined && r.maxDailyDose_num === undefined && extra(r)).length;
  assert.equal(all.length, 2074 /* 2026-12-20 G1+G2 */ /* loop-37A */);
  assert.equal(noCap(() => true), 659 /* 2026-12-22 duplicate rows -2 */ /* I chloramphenicol x2 */ /* 2026-12-20 splits, HL no-max rows */ /* 2026-12-20 dextrose 25 g caps x2 */ /* loop-37A */); // was 699: +9 rows, famotidine/methylpred caps removed
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined), 638 /* loop-37A */ /* loop-37A */); // was 664
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined), 635 /* loop-37A */); // was 661
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose), 554 /* loop-37A */); // was 581
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose
    && r.maxDailyDosePerKg_num === undefined), 477 /* loop-37A */); // was 508
  assert.equal(all.filter((r) => !r.frequency).length, 43 /* I VZIG x12 */); // was 85
  assert.equal(all.filter((r) => r.min !== undefined && r.max !== undefined
    && r.min > r.max).length, 0);
});

test("27A Misleading 1: azithromycin CAP/pertussis vs pharyngitis split", () => {
  const c = get("fx-azithromycin").doses;
  assert.equal(c.length, 2);
  assert.match(c[0].label, /CAP infant\/child 3 mo and over \/ pertussis 6 mo and over/);
  assert.match(c[0].notes, /Pharyngitis\/tonsillitis uses the separate 12 mg\/kg\/day row/);
  assert.deepEqual([c[1].value, c[1].maxDailyDose_num, c[1].minAgeMonths, c[1].maxAgeMonths],
    [12, 500, 24, 192]);
  assert.equal(out(calculateDose(c[0], 20, 60)), "200 mg/dose");
  assert.equal(out(calculateDose(c[1], 20, 60)), "240 mg/day"); // was 100 mg days 2-5
  assert.equal(out(calculateDose(c[1], 50, 120)), "500 mg/day");
  assert.equal(calculateDose(c[1], 20, 12).dose, "—"); // under 2 yr gated
  for (const id of ["f-azithromycin-tab", "f-azithromycin-syrup"]) {
    const f = fget(id).dosing;
    assert.equal(f.length, 2, id);
    assert.match(f[0].label, /CAP infant\/child 3 mo and over \/ pertussis 6 mo and over/, id);
    assert.doesNotMatch(f[0].notes, /CAP\/pharyngitis|Chlamydia: 20/, id);
    assert.deepEqual(f.map((r) => out(calculateFormularyDose(r, 20, 60))),
      ["200 mg/day", "240 mg/day"], id);
  }
});

test("27A Misleading 2: bicarbonate mirrors align, formula row non-calculable", () => {
  for (const [d, rows, calc] of [
    [get("sodium-bicarbonate"), get("sodium-bicarbonate").doses, calculateDose],
    [fget("f-sodium-bicarbonate-iv"), fget("f-sodium-bicarbonate-iv").dosing, calculateFormularyDose]]) {
    assert.equal(rows.length, 2);
    assert.deepEqual([rows[0].value, rows[0].maxSingleDose_num], [1, 50]);
    assert.match(rows[0].label, /acute clear-indication dose \(HL resuscitation card\)/);
    assert.match(rows[0].notes, /hyperkalaemia max single dose 50 mEq/);
    assert.match(rows[0].frequency, /Single acute dose/);
    assert.equal(out(calc(rows[0], 80, 120)), "50 mEq"); // was formulary 80-100 mmol
    assert.equal(rows[1].calculable, false);
    assert.match(rows[1].notes, /formula only - no fixed mEq\/kg figure and no maximum/);
    assert.match(rows[1].notes, /0\.3 x weight \(kg\) x base deficit/);
    assert.equal(out(calc(rows[1], 20, 60)), "See notes");
    assert.match(d.reference, /resuscitation card/);
    assert.doesNotMatch(d.reference, /WHO/);
  }
});

test("27A Minor 1-2: pyrantel cap, midazolam-seizure frequencies", () => {
  for (const [r, calc] of [[get("fx-pyrantel-pamoate").doses[0], calculateDose],
    [fget("f-pyrantel-pamoate-syrup").dosing[0], calculateFormularyDose]]) {
    assert.equal(r.maxSingleDose_num, 1000);
    assert.match(r.frequency, /Single dose \(repeat pinworm dose at 2 wk\)/);
    assert.equal(out(calc(r, 100, 120)), "1000 mg/dose"); // was 1100
  }
  const m = get("midazolam-seizure").doses;
  assert.match(m[0].frequency, /may repeat once after 10 min/);
  assert.equal(m[0].maxSingleDose_num, 10);
  assert.equal(m[1].frequency, "Single IM dose");
  assert.equal(m[1].maxSingleDose_num, 10);
  assert.match(m[1].notes, /PALS 2025 IM seizure dose \(named source\)/);
  assert.equal(out(calculateDose(m[0], 50, 60)), "10 mg");
  assert.equal(out(calculateDose(m[1], 50, 60)), "5 – 10 mg");
});

test("27A Minor 3: propranolol/enoxaparin/omeprazole/famotidine/methylphenidate mirrors", () => {
  const p = get("propranolol").doses;
  assert.match(p[2].label, /Oral arrhythmia/);
  assert.match(p[3].label, /Oral arrhythmia/);
  assert.match(p[3].notes, /Hypertension max is 8 mg\/kg\/day/);
  for (const rows of [get("fx-enoxaparin").doses, fget("f-enoxaparin-ivInfusion").dosing]) {
    assert.equal(rows.length, 7);
    assert.match(rows[0].label, /under 37 wk postmenstrual age \(PMA/);
    assert.match(rows[1].label, /full-term neonate\/infant \(37 wk PMA and over\) under 2 months/);
    assert.deepEqual(rows.slice(4).map((r) => [r.value, r.maxSingleDose_num ?? null]),
      [[0.75, null], [0.5, 30], [1, 40]]);
    assert.match(rows[6].frequency, /twice-daily dosing contraindicated/);
  }
  assert.equal(out(calculateDose(get("fx-enoxaparin").doses[5], 70, 180)), "30 mg/dose");
  assert.equal(out(calculateDose(get("fx-enoxaparin").doses[6], 70, 180)), "40 mg/dose");
  for (const id of ["f-omeprazole-tab", "f-omeprazole-syrup"]) {
    const n = fget(id).dosing[0].notes;
    assert.doesNotMatch(n, /0\.7–1\.4|1–3\.3|H\. pylori: 1/, id);
    assert.match(n, /max initial 20 mg\/day/, id);
  }
  // Famotidine infant: no transplanted 40 mg/day cap on any surface.
  assert.equal(get("fx-famotidine").doses[0].maxDailyDose_num, undefined);
  assert.equal(fget("f-famotidine-tab").dosing[1].maxDailyDose_num, undefined);
  assert.equal(fget("f-famotidine-syrup").dosing[1].maxDailyDose_num, undefined);
  assert.match(get("fx-famotidine").doses[0].notes, /HL states NO maximum for this infant band/);
  assert.equal(out(calculateDose(get("fx-famotidine").doses[0], 8, 6)), "4 mg/dose");
  // Methylphenidate ER: 108 mg/day over-50-kg allowance disclosed, caps unchanged.
  for (const rows of [get("fx-methylphenidate-hcl").doses,
    fget("f-methylphenidate-hcl-syrup").dosing]) {
    assert.match(rows[1].notes, /over 50 kg may use a higher extended-release max of 108 mg\/24 hr/);
    assert.match(rows[2].notes, /108 mg\/24 hr/);
    assert.deepEqual([rows[1].maxDailyDose_num, rows[2].maxDailyDose_num], [54, 72]);
  }
});

test("27A sample offset-181: carbamazepine/methylprednisolone/milrinone/lacosamide", () => {
  const syrup = fget("f-carbamazepine-syrup").dosing[0];
  assert.match(syrup.frequency, /Four times daily \(QID for suspension\)/);
  assert.doesNotMatch(syrup.notes, /Start at 5 mg\/kg\/day/);
  assert.doesNotMatch(fget("f-carbamazepine-tab").dosing[0].notes, /Start at 5/);
  const mp = fget("f-methylprednisolone-tab").dosing[0];
  assert.equal(mp.maxDailyDose_num, undefined); // asthma 60 cap not transplanted
  assert.match(mp.notes, /HL states no maximum for this indication/);
  assert.equal(out(calculateFormularyDose(mp, 50, 120)), "25 – 85 mg/day");
  assert.deepEqual(get("milrinone").doses.map((r) => r.frequency),
    ["Single optional loading dose over 15 min (HL); omit/reduce if hypotensive",
     "Continuous IV infusion, titrate to effect"]);
  assert.match(fget("f-milrinone-inotrope").dosing[0].frequency, /over 15 min \(HL\)/);
  assert.match(get("milrinone").doses[0].notes, /slower 30-60 min administration is local practice/);
  const lac = get("fx-lacosamide").doses[0];
  assert.equal(lac.minAgeMonths, 1); // HL 1 mo, was gated 1 yr
  assert.equal(out(calculateDose(lac, 10, 6)), "10 mg/dose");
});
