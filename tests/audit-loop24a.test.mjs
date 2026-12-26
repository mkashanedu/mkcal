/**
 * Loop-24A audit regression tests (2026-12-12) — reaudit-loop23-1
 * Misleading 1 (clarithromycin pharyngitis 500 mg/day cap +
 * H. pylori 20 mg/kg/day split by indication), Minor 1
 * (fluconazole invasive narrowed to 12 mg/kg/day), Minor 2
 * (cromolyn food-allergy/IBD vs mastocytosis split), Minor 3
 * (sample-139 frequency gaps + metolazone once daily-BID),
 * Minor 4 (nicardipine 4-5 mcg/kg/min ceiling), plus
 * sample-50 offset-145 cap/frequency harvest.
 * Run: TMPDIR=<writable> node --test tests/audit-loop24a.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
import test from "node:test";
import {
  FIGURE_BANDS, censusNonCalcRows, censusRows,
} from "./hl-census.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-loop24-"));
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

test("24A census: exact stats, violations 0, counts, cap definitions", () => {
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
  console.log("Loop-24A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  // +8 calculable: clarithromycin indication split +6
  // (calc 1->3, tab 1->3, syrup 1->3), cromolyn split +2.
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
  assert.equal(noCap(() => true), 659 /* 2026-12-22 duplicate rows -2 */ /* I chloramphenicol x2 */ /* 2026-12-20 splits, HL no-max rows */ /* 2026-12-20 dextrose 25 g caps x2 */ /* loop-37A */); // was 718
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined), 638 /* loop-37A */ /* loop-37A */); // was 682
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined), 635 /* loop-37A */); // was 679
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose), 554 /* loop-37A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose
    && r.maxDailyDosePerKg_num === undefined), 477 /* loop-37A */);
  assert.equal(all.filter((r) => !r.frequency).length, 43 /* I VZIG x12 */); // was 116
  assert.equal(all.filter((r) => r.min !== undefined && r.max !== undefined
    && r.min > r.max).length, 0);
});

test("24A Misleading 1: clarithromycin split by indication, all surfaces", () => {
  const c = get("fx-clarithromycin").doses;
  assert.equal(c.length, 3);
  assert.deepEqual(c.map((r) => [r.value, r.maxSingleDose_num, r.maxDailyDose_num]),
    [[7.5, 250, 500], [7.5, 500, 1000], [10, 500, 1000]]);
  assert.match(c[0].label, /pharyngitis\/tonsillitis.*max 500 mg\/day/);
  assert.match(c[2].label, /H\. pylori.*20 mg\/kg\/day/);
  // 70 kg pharyngitis no longer displays 500 mg/dose (1000 mg/day).
  assert.equal(out(calculateDose(c[0], 70, 180)), "250 mg/dose");
  assert.equal(out(calculateDose(c[1], 70, 180)), "500 mg/dose");
  assert.equal(out(calculateDose(c[2], 20, 60)), "200 mg/dose"); // 10 mg/kg/dose
  for (const id of ["f-clarithromycin-tab", "f-clarithromycin-syrup"]) {
    const f = fget(id).dosing;
    assert.equal(f.length, 3);
    assert.deepEqual(f.map((r) => [r.value, r.maxDailyDose_num]),
      [[15, 500], [15, 1000], [20, 1000]]);
    assert.equal(out(calculateFormularyDose(f[0], 70, 180)), "500 mg/day");
    assert.equal(out(calculateFormularyDose(f[1], 70, 180)), "1000 mg/day");
    assert.equal(out(calculateFormularyDose(f[2], 20, 60)), "400 mg/day"); // HL 20, was 15
    assert.doesNotMatch(f.map((r) => r.notes).join(" "), /7\.5 mg\/kg BID/);
  }
});

test("24A Minor 1: fluconazole invasive narrowed to 12 mg/kg/day", () => {
  const c = get("fluconazole").doses;
  assert.equal(c[0].value, 12); // was min 6 / max 12
  assert.equal(c[0].min, undefined);
  assert.equal(out(calculateDose(c[0], 70, 180)), "800 mg/day"); // was 420-800
  assert.equal(out(calculateDose(c[0], 20, 60)), "240 mg/day");
  const iv = fget("f-fluconazole-iv").dosing;
  // G2 2026-12-20: invented IV loading row removed; iv[0] is maintenance.
  assert.equal(iv.length, 2);
  assert.equal(iv[0].value, 12);
  assert.equal(out(calculateFormularyDose(iv[0], 70, 180)), "800 mg/day");
  assert.match(iv[0].notes, /no child loading dose/);
});

test("24A Minor 2: cromolyn food-allergy/IBD vs mastocytosis split", () => {
  for (const rows of [get("fx-cromolyn").doses, fget("f-cromolyn-nebulizer").dosing]) {
    assert.equal(rows.length, 5); // loop-31A 2-12 yr rows added
    assert.match(rows[1].label, /food allergy\/IBD 200-400 mg QID \(HL\)/);
    assert.deepEqual([rows[1].min, rows[1].max, rows[1].maxDailyDose_num], [200, 400, 1600]);
    assert.match(rows[2].label, /systemic mastocytosis 200 mg QID, max 40 mg\/kg\/day \(HL\)/);
    assert.deepEqual([rows[2].value, rows[2].maxDailyDose_num, rows[2].maxDailyDosePerKg_num],
      [200, 800, 40]);
  }
  // 15 kg mastocytosis: 40 mg/kg/day = 600 mg/day, QID -> 150 mg/dose.
  assert.equal(out(calculateDose(get("fx-cromolyn").doses[2], 15, 180)), "150 mg");
  assert.equal(out(calculateDose(get("fx-cromolyn").doses[2], 70, 180)), "200 mg");
});

test("24A Minor 3+4: sample-139 frequencies, metolazone, nicardipine ceiling", () => {
  const atr = fget("f-atropine-sulfate-nebulizer").dosing;
  assert.match(atr[0].frequency, /Single dose before other premedications/);
  assert.match(atr[1].frequency, /Single dose; may repeat once/);
  assert.match(atr[2].frequency, /Single dose; may repeat once/);
  assert.match(get("budesonide-nebulized").doses[0].frequency, /Single nebulized dose/);
  assert.match(get("calcium-gluconate").doses[2].frequency, /Single IV dose/);
  assert.match(get("fx-deferoxamine-mesylate").doses[0].frequency, /Continuous IV infusion/);
  assert.match(fget("f-deferoxamine-mesylate-ivInfusion").dosing[0].frequency,
    /Continuous IV infusion/);
  assert.match(fget("f-phenytoin-iv").dosing[0].frequency, /Single IV loading dose/);
  assert.match(get("potassium-chloride").doses[0].frequency, /Single IV infusion over 1-2 hr/); // loop-29A HL severe regimen
  assert.match(fget("f-potassium-chloride-iv").dosing[0].frequency, /Single IV infusion/);
  const sal = get("salbutamol").doses;
  assert.match(sal[1].frequency, /Continuous nebulization/);
  assert.match(sal[3].frequency, /Single slow IV dose/); // G1 BNFc 12-23 mo
  assert.match(sal[5].frequency, /Continuous IV infusion/); // G1 bolus split
  for (const rows of [get("fx-metolazone").doses, fget("f-metolazone-syrup").dosing])
    assert.match(rows[0].frequency, /Divided once daily-BID/);
  for (const rows of [get("fx-nicardipine").doses, fget("f-nicardipine-ivInfusion").dosing]) {
    assert.match(rows[0].frequency, /Continuous IV infusion/);
    assert.match(rows[0].label, /STARTING rate 0\.5-1 mcg\/kg\/min \(HL max 4-5 mcg\/kg\/min\)/);
    assert.match(rows[0].notes, /(ceiling|maximum of) 4-5 mcg\/kg\/min/);
    assert.deepEqual([rows[0].min, rows[0].max], [0.5, 1]); // starting range unchanged
  }
});

test("24A sample offset-145: frequency and cap harvest", () => {
  const bup = get("bupivacaine").doses;
  assert.match(bup[0].frequency, /Single maximum dose/);
  assert.match(bup[1].frequency, /Single maximum dose/);
  assert.equal(bup[0].maxSingleDose_num, 175); // was string only
  assert.equal(out(calculateDose(bup[0], 100, 180)), "175 mg");
  const hyd = get("hydrocortisone").doses;
  assert.match(hyd[0].frequency, /Single IV bolus immediately/);
  assert.equal(hyd[0].maxSingleDose_num, 100); // was string only
  for (const rows of [get("fx-nortriptyline-hydrochloride").doses,
    fget("f-nortriptyline-hydrochloride-syrup").dosing]) {
    assert.match(rows[0].frequency, /Once daily at bedtime \(QHS\)/);
    assert.match(rows[2].frequency, /Once daily at bedtime \(QHS\)/);
  }
  assert.match(fget("f-imipramine-tablet").dosing[0].frequency, /Divided BID-TID/);
  for (const rows of [get("fx-mesalamine").doses, fget("f-mesalamine-syrup").dosing])
    assert.match(rows[0].frequency, /Divided once daily-BID/);
  assert.match(fget("f-sildenafil-tab").dosing[0].frequency, /Every 6-8 hours/);
  const pred = get("prednisolone").doses;
  assert.deepEqual([pred[0].maxDailyDose_num, pred[1].maxDailyDose_num], [60, 60]);
  assert.equal(out(calculateDose(pred[0], 70, 144)), "60 mg/day");
});
