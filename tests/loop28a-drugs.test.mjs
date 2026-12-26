/**
 * Loop-28A drugs regression tests (2026-12-12) — reaudit-loop27-1
 * Misleading 1-2 (cholestyramine suggested-maximum row non-calculable;
 * naloxone infusion HL child/adult recommended rate), Minor 1-3
 * (frequencies, label/indication residuals, cap structure/enforcement),
 * plus sample-50 offset-193 harvest (dornase 3-mo limited-data gate,
 * phenytoin 300 mg/day string-cap transplant, rufinamide structured
 * maxima, nitroglycerin frequencies).
 * Run: TMPDIR=<writable> node --test tests/loop28a-drugs.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop28a-"));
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

test("28A census: exact stats, violations 0, counts, caps, frequency", () => {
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
  console.log("Loop-28A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  // Net +3 calculable mapped: cholestyramine max rows -2 (non-calc),
  // hydralazine Q6/Q12 split +2, diltiazem QID +1, levothyroxine
  // complete-growth split +2. Non-calc +2 cholestyramine maxima.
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
  assert.equal(noCap(() => true), 659 /* 2026-12-22 duplicate rows -2 */ /* I chloramphenicol x2 */ /* 2026-12-20 splits, HL no-max rows */ /* 2026-12-20 dextrose 25 g caps x2 */ /* loop-37A */); // was 700
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined), 638 /* loop-37A */ /* loop-37A */); // was 666
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined), 635 /* loop-37A */); // was 663
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose), 554 /* loop-37A */); // was 585
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose
    && r.maxDailyDosePerKg_num === undefined), 477 /* loop-37A */); // unchanged
  assert.equal(all.filter((r) => !r.frequency).length, 43 /* I VZIG x12 */); // was 78
  assert.equal(all.filter((r) => r.min !== undefined && r.max !== undefined
    && r.min > r.max).length, 0);
});

test("28A Misleading 1: cholestyramine suggested maximum non-calculable both surfaces", () => {
  const c = get("fx-cholestyramine").doses;
  assert.equal(c.length, 6);
  assert.equal(c[5].calculable, false);
  assert.match(c[5].label, /non-calculable maximum only, not a dose/);
  assert.match(c[5].frequency, /Divided BID-TID/);
  assert.match(c[5].notes, /240 mg\/kg\/day PO divided BID-TID/);
  assert.equal(out(calculateDose(c[5], 25, 144)), "See notes"); // was 8-16 g/day
  // Weight-based pruritus dose still calculates (25 kg over 10 yr BID).
  assert.equal(out(calculateDose(c[3], 25, 144)), "3000 mg/dose");
  const f = fget("f-cholestyramine-syrup").dosing;
  assert.equal(f.length, 4);
  assert.equal(f[3].calculable, false);
  assert.match(f[3].label, /non-calculable maximum only, not a dose/);
  assert.equal(out(calculateFormularyDose(f[3], 25, 144)), "See notes");
  assert.equal(out(calculateFormularyDose(f[2], 25, 144)), "6000 mg/day");
});

test("28A Misleading 2: naloxone infusion HL child/adult recommended rate", () => {
  const n = get("naloxone");
  const r = n.doses[2];
  assert.equal(r.value, 0.0025); // HL recommended, was 0.005-0.02 headline
  assert.equal(r.min, undefined);
  assert.equal(r.minAgeMonths, 12); // HL child/adult, not all ages
  assert.match(r.label, /child\/adult 12 mo and over, HL recommended rate/);
  assert.match(r.notes, /0\.005 mg\/kg loading dose, then 0\.0025 mg\/kg\/hr recommended/);
  assert.match(r.notes, /range of 0\.0025-0\.16 mg\/kg\/hr has been reported/);
  assert.doesNotMatch(n.reference, /WHO/);
  assert.equal(out(calculateDose(r, 20, 60)), "0.05 mg/hr");
  assert.equal(calculateDose(r, 5, 6).dose, "—"); // infant gated out
});

test("28A Minor 1: esmolol/cholestyramine/labetalol frequencies", () => {
  for (const [r, calc] of [[get("fx-esmolol-hcl").doses[0], calculateDose],
    [fget("f-esmolol-hcl-inotrope").dosing[0], calculateFormularyDose]]) {
    assert.match(r.frequency, /Single loading dose over 1 min, then maintenance infusion/);
    assert.match(r.notes, /maintenance infusion 25-100 mcg\/kg\/min/);
    assert.equal(out(calc(r, 20, 60)), "2000 – 10000 mcg");
  }
  assert.equal(get("labetalol").doses[1].frequency,
    "Continuous IV infusion, titrate to effect");
  assert.match(get("fx-cholestyramine").doses[5].frequency, /maximum, not a dose/);
  assert.match(fget("f-cholestyramine-syrup").dosing[3].frequency, /maximum, not a dose/);
});

test("28A Minor 2: calcitriol/levothyroxine/montelukast labels", () => {
  for (const rows of [get("fx-calcitriol").doses, fget("f-calcitriol-syrup").dosing]) {
    assert.match(rows[1].label, /Hypoparathyroidism maintenance/);
    assert.match(rows[2].label, /hypoparathyroidism maintenance/);
    assert.match(rows[3].label, /Hypoparathyroidism maintenance range — over 5 yr/);
    assert.match(rows[3].notes, /HL hypoparathyroidism maintenance over 5 yr/);
  }
  for (const [rows, calc] of [[get("fx-levothyroxine").doses, calculateDose],
    [fget("f-levothyroxine-tab").dosing, calculateFormularyDose]]) {
    assert.equal(rows.length, 7);
    assert.deepEqual([rows[4].minAgeMonths, rows[4].maxAgeMonths], [72, 156]);
    assert.match(rows[4].label, /Age 6-12 yr/);
    assert.match(rows[5].label, /incomplete growth\/prepuberty/);
    assert.deepEqual([rows[5].min, rows[5].max, rows[5].minAgeMonths], [2, 3, 156]);
    assert.match(rows[6].label, /complete growth\/puberty/);
    assert.deepEqual([rows[6].value, rows[6].minAgeMonths], [1.7, 156]);
    assert.match(rows[5].notes, /200 mcg\/day ceiling is the HL adult usual upper dose/);
    // Exactly 12 yr now in the 4-5 band; 13 yr splits by growth/puberty.
    assert.equal(out(calc(rows[4], 30, 144)), "120 – 150 mcg/day");
    assert.equal(out(calc(rows[5], 50, 156)), "100 – 150 mcg/day");
    assert.equal(out(calc(rows[6], 50, 156)), "85 mcg/day");
  }
  for (const rows of [get("fx-montelukast").doses]) {
    assert.match(rows[0].label, /Asthma\/allergic rhinitis — age 6-14 yr/);
    assert.match(rows[1].label, /Asthma\/allergic rhinitis — age 6 mo-5 yr/);
    assert.match(rows[1].label, /asthma minimum age 12 mo/);
  }
  assert.match(fget("f-montelukast-tab").dosing[0].label, /Asthma\/allergic rhinitis/);
  assert.match(fget("f-montelukast-syrup").dosing[0].label,
    /Asthma\/allergic rhinitis — age 6 mo-5 yr/);
  assert.match(fget("f-montelukast-syrup").dosing[0].notes, /asthma minimum age 12 mo/);
});

test("28A Minor 3: hydralazine/diltiazem/famotidine cap structure", () => {
  for (const [rows, calc] of [[get("fx-hydralazine-hydrochloride").doses, calculateDose],
    [fget("f-hydralazine-hydrochloride-tablet").dosing, calculateFormularyDose]]) {
    assert.equal(rows.length, 4);
    assert.deepEqual(rows.slice(1, 3).map((r) => [r.frequency, r.maxSingleDose_num, r.maxDailyDose_num]),
      [["Every 12 hours (Q12 hr division)", 10, 20],
       ["Every 6 hours (Q6 hr division)", 10, 40]]);
    // 40 kg: Q12 division capped at 20/day (10/dose), Q6 at 30-40/day.
    assert.equal(out(calc(rows[1], 40, 120)), "20 mg/day");
    assert.equal(out(calc(rows[2], 40, 120)), "30 – 40 mg/day");
    assert.equal(out(calc(rows[1], 20, 120)), "15 – 20 mg/day");
  }
  const d = get("fx-diltiazem").doses;
  assert.equal(d.length, 2);
  assert.deepEqual(d.map((r) => [r.min, r.max, r.maxDailyDosePerKg_num]),
    [[0.5, 0.666, 3.5], [0.375, 0.5, 3.5]]);
  assert.match(d[0].frequency, /TID/);
  assert.match(d[1].frequency, /QID/);
  assert.match(d[1].notes, /alternative max 6 mg\/kg\/day up to 360 mg\/day.*not calculated/);
  assert.equal(out(calculateDose(d[0], 20, 120)), "10 – 13.32 mg/dose");
  assert.equal(out(calculateDose(d[1], 20, 120)), "7.5 – 10 mg/dose");
  const fd = fget("f-diltiazem-tablet").dosing[0];
  assert.equal(fd.maxDailyDosePerKg_num, 3.5);
  assert.match(fd.frequency, /TID-QID/);
  // Famotidine IV under-3-mo: transplanted adult 40 cap removed.
  for (const [r, calc] of [[get("fx-famotidine-iv").doses[0], calculateDose],
    [fget("f-famotidine-iv").dosing[0], calculateFormularyDose]]) {
    assert.equal(r.adultMaxDose_num, undefined);
    assert.equal(r.maxSingleDose_num, undefined);
    assert.equal(r.maxDose, undefined);
    assert.match(r.notes, /HL states NO maximum for this band/);
    assert.equal(out(calc(r, 5, 2)), "1.25 – 2.5 mg/dose");
  }
});

test("28A sample offset-193: dornase/phenytoin/rufinamide/nitroglycerin", () => {
  for (const [r, calc] of [[get("fx-dornase-alfa").doses[0], calculateDose],
    [get("fx-dornase-alfa-dnase").doses[0], calculateDose],
    [fget("f-dornase-alfa-neb").dosing[0], calculateFormularyDose],
    [fget("f-dornase-alfa-dnase-tablet").dosing[0], calculateFormularyDose]]) {
    assert.equal(r.minAgeMonths, 3); // HL 3 mo-<5 yr limited data
    assert.match(r.label, /Cystic fibrosis nebulized — age 3 mo and over/);
    assert.match(r.notes, /3 mo to under 5 yr \(limited data\)/);
    assert.equal(out(calc(r, 8, 6)), "2.5 mg"); // was gated out under 5 yr
  }
  { // 2026-12-20 H: calculator mirrors formulary HL bands (start 5 + 4 usual bands)
    const rows = get("fx-phenytoin").doses;
    assert.equal(rows.length, 5);
    assert.equal(rows[0].maxDose, undefined);
    assert.match(rows[0].notes, /HL states no child mg maximum/);
    assert.equal(out(calculateDose(rows[0], 50, 120)), "250 mg/day");
    assert.equal(out(calculateDose(rows[4], 50, 120)), "300 – 350 mg/day"); // 10-16 yr 6-7
    assert.equal(calculateDose(rows[1], 50, 120).dose, "—"); // 6 mo-3 yr band gated out
  }
  for (const id of ["f-phenytoin-tab", "f-phenytoin-syrup"]) {
    // G2 2026-12-20: formulary start 5 mg/kg/day + HL usual age bands
    const rows = fget(id).dosing;
    assert.equal(rows[0].maxDose, undefined, id);
    assert.match(rows[0].notes, /HL states no child mg maximum/, id);
    assert.equal(out(calculateFormularyDose(rows[0], 50, 120)), "250 mg/day", id);
  }
  for (const [r, calc] of [[get("fx-rufinamide").doses[0], calculateDose],
    [fget("f-rufinamide-syrup").dosing[0], calculateFormularyDose]]) {
    assert.deepEqual([r.maxDailyDosePerKg_num, r.maxDailyDose_num], [45, 3200]);
    assert.match(r.notes, /not to exceed 3200 mg\/day/);
    assert.equal(out(calc(r, 20, 120)), "200 mg/day");
  }
  assert.deepEqual(get("nitroglycerin").doses.map((r) => r.frequency),
    Array(4).fill("Continuous IV infusion, titrate to effect"));
});
