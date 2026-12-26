/**
 * Loop-22A audit regression tests (2026-12-12) — reaudit-loop21-1
 * Misleading 1 (neomycin bowel-prep relabel, both surfaces),
 * Minor 1 (atomoxetine ≤70 kg per-kg bound + >70 kg fixed 40 mg
 * QAM calculable), Minor 2 (granisetron/heparin/levetiracetam/
 * lidocaine frequencies), plus sample-50 offset-121 cap harvest.
 * Run: TMPDIR=<writable> node --test tests/audit-loop22a.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-loop22-"));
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

test("22A census: exact stats, violations 0, counts, cap definitions", () => {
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
  console.log("Loop-22A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  // +2 calculable: atomoxetine >70 kg fixed row, both surfaces.
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */, mapped: 1955 /* loop-36A +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */ /* loop-24A +8 */ /* loop-23A +16 */, named: 119 /* loop-37A */, exceptionRows: 85 /* loop-34A quinidine +2 */ /* loop-31A oxcarbazepine +2 */ });
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372);
  const nc = censusNonCalcRows(non);
  assert.deepEqual(nc.stats, { rows: 409 /* loop-34A +1 */ /* loop-30A glucagon x2 calculable */, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* I 2026-12-20 */ /* loop-34A +2 */,
    populationNotEncodedInLabel: 12, unverifiedInLabel: 2 /* loop-34A -1 */,
    labelledInNotesOnly: 66 /* loop-30A */ });
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */ /* loop-24A +3 */ /* loop-23A +8 */);
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */ /* loop-24A +5 */ /* loop-23A +8 */);
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
  const noCap = (extra) => all.filter((r) =>
    r.maxSingleDose_num === undefined && r.maxDailyDose_num === undefined && extra(r)).length;
  assert.equal(all.length, 2074 /* 2026-12-20 G1+G2 */ /* loop-37A */ /* loop-24A */ /* loop-23A */);
  assert.equal(noCap(() => true), 659 /* 2026-12-22 duplicate rows -2 */ /* I chloramphenicol x2 */ /* 2026-12-20 splits, HL no-max rows */ /* 2026-12-20 dextrose 25 g caps x2 */ /* loop-37A */ /* loop-36A */ /* loop-24A */ /* loop-23A */); // was 802
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined), 638 /* loop-37A */ /* loop-37A */ /* loop-36A */ /* loop-24A */ /* loop-23A */); // was 763
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined), 635 /* loop-37A */ /* loop-36A */ /* loop-24A */ /* loop-23A */); // was 760
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose), 554 /* loop-37A */ /* loop-36A */ /* loop-23A */); // was 666
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose
    && r.maxDailyDosePerKg_num === undefined), 477 /* loop-37A */ /* loop-36A */ /* loop-23A */); // was 620
  assert.equal(all.filter((r) => !r.frequency).length, 43 /* I VZIG x12 */ /* loop-24A */ /* loop-23A */); // was 142
});

test("22A Misleading 1: neomycin bowel prep relabel, both surfaces", () => {
  for (const rows of [get("fx-neomycin-sulfate").doses,
                      fget("f-neomycin-sulfate-syrup").dosing]) {
    assert.match(rows[0].label, /hepatic encephalopathy oral divided Q6-8 hr x 5-6 days/);
    assert.equal(rows[0].maxDailyDose_num, 12000); // HL 12 g/day, unchanged
    assert.match(rows[1].label, /bowel prep with erythromycin/);
    assert.match(rows[1].label, /NOT hepatic coma/);
    assert.doesNotMatch(rows[1].label, /hepatic coma Q4/);
    assert.match(rows[1].notes, /bowel prep \(in combination with erythromycin base\)/);
    assert.match(rows[1].notes, /NOT the hepatic encephalopathy regimen/);
    assert.equal(rows[1].maxDailyDosePerKg_num, 90); // HL 90 mg/kg/24 hr
  }
  assert.equal(get("fx-neomycin-sulfate").doses[1].value, 15); // per-dose figure unchanged
  assert.equal(out(calculateDose(get("fx-neomycin-sulfate").doses[1], 20, 72)), "300 mg/dose");
  assert.equal(fget("f-neomycin-sulfate-syrup").dosing[1].value, 90);
});

test("22A Minor 1: atomoxetine ≤70 kg bound, >70 kg fixed 40 mg QAM", () => {
  const c = get("fx-atomoxetine").doses;
  assert.equal(c[0].maxWeightKg, 70); // was unbounded: 100 kg gave 50 mg/day start
  assert.match(c[0].label, /70 kg and under/);
  assert.equal(out(calculateDose(c[0], 70, 180)), "35 mg/dose"); // loop-23A QAM start, was 17.5 BID
  assert.equal(calculateDose(c[0], 71, 180).dose, "—"); // outside weight band
  assert.equal(c[2].calculable, undefined); // was non-calculable
  assert.equal(c[2].doseBasis, "fixed");
  assert.deepEqual([c[2].value, c[2].minWeightKg, c[2].minWeightExclusive,
    c[2].maxSingleDose_num, c[2].maxDailyDose_num], [40, 70, true, 40, 100]);
  assert.match(c[2].frequency, /Once daily in the morning \(QAM\)/); // was Twice daily
  assert.match(c[2].notes, /NOT 40 mg twice daily/);
  assert.equal(out(calculateDose(c[2], 100, 180)), "40 mg/dose");
  assert.equal(calculateDose(c[2], 70, 180).dose, "—"); // >70 only
  const f = fget("f-atomoxetine-tablet").dosing;
  assert.equal(f[0].maxWeightKg, 70);
  assert.equal(f[2].doseBasis, "fixed");
  assert.match(f[2].frequency, /Once daily in the morning \(QAM\)/);
  assert.equal(out(calculateFormularyDose(f[2], 100, 180)), "40 mg/dose");
});

test("22A Minor 2: granisetron/heparin/levetiracetam/lidocaine frequencies", () => {
  for (const rows of [get("fx-granisetron").doses, fget("f-granisetron-syrup").dosing]) {
    assert.match(rows[0].frequency, /15-60 min before chemotherapy; (up to 2-3 repeats after chemotherapy, at least 10 min apart|may repeat 2-3 times at ≥10-min intervals after chemotherapy)/);
    assert.deepEqual([rows[0].maxSingleDose_num, rows[0].maxDailyDose_num], [3000, 9000]);
  }
  const h = get("heparin").doses;
  assert.match(h[0].frequency, /Single IV loading dose, then continuous infusion/);
  assert.match(h[0].frequency, /omit loading if stroke or significant bleeding risk/);
  for (const r of h.slice(1, 3)) assert.match(r.frequency, /Continuous IV infusion/);
  // Loop-26A: line-patency row is an HL concentration (units/mL), non-calculable.
  assert.equal(h[3].calculable, false); assert.match(h[3].unit, /units\/mL/);
  const lev = get("levetiracetam").doses[0];
  assert.match(lev.frequency, /Single IV loading dose/);
  assert.equal(lev.maxSingleDose_num, 4500);
  assert.equal(out(calculateDose(lev, 80, 180)), "3200 – 4500 mg"); // cap binds
  const fl = fget("f-levetiracetam-iv").dosing[0];
  assert.match(fl.frequency, /Single IV loading dose once/);
  assert.equal(fl.maxSingleDose_num, 4500);
  const li = get("lidocaine").doses;
  assert.match(li[0].frequency, /may repeat in 10-15 min x 2/);
  assert.equal(li[0].maxSingleDose_num, 100);
  assert.match(li[1].frequency, /Continuous IV\/IO infusion/);
  assert.match(li[1].frequency, /do not exceed 20 mcg\/kg\/min with shock/);
});

test("22A sample offset-121: cap harvest and frequency finds", () => {
  // Benztropine: HL once daily-BID (was once daily), derived adult cap.
  for (const rows of [get("fx-benztropine-mesylate").doses,
                      fget("f-benztropine-mesylate-tablet").dosing]) {
    assert.equal(rows[0].frequency, "Once daily to twice daily");
    assert.equal(rows[0].maxSingleDose_num, 4);
    assert.match(rows[0].notes, /DERIVED from the HL adult range/);
  }
  // Fixed/banded caps structured (sampled row + mirrors).
  assert.equal(fget("f-cefpodoxime-proxetil-syrup").dosing[2].maxDailyDose_num, 400); // loop-31A indication rows
  for (const rows of [get("fx-cefuroxime-cefuroxime-axetil").doses,
                      fget("f-cefuroxime-iv-im-cefuroxime-axetil-po-tablet").dosing]) {
    assert.equal(rows[2].maxDailyDose_num, 4500); // derived 1500 x Q8
    assert.equal(rows[3].maxDailyDose_num, 6000); // derived 1500 x Q6
    assert.match(rows[2].notes, /DERIVED/);
  }
  for (const rows of [get("fx-clotrimazole").doses, fget("f-clotrimazole-tablet").dosing]) {
    assert.deepEqual([rows[2].maxSingleDose_num, rows[2].maxDailyDose_num], [10, 50]);
  }
  assert.match(get("dantrolene").doses[0].frequency, /cumulative maximum around 10 mg\/kg/);
  for (const rows of [get("fx-docusate").doses, fget("f-docusate-syrup").dosing])
    assert.deepEqual(rows.map((r) => r.maxDailyDose_num), [40, 60, 150, 400]);
  for (const rows of [get("fx-erythromycin-preparations").doses,
                      fget("f-erythromycin-preparations-syrup").dosing]) {
    assert.equal(rows[1].maxDailyDosePerKg_num, 40);
    assert.equal(rows[2].maxDailyDose_num, 4000);
  }
  for (const rows of [get("fx-gabapentin").doses, fget("f-gabapentin-tab").dosing,
                      fget("f-gabapentin-syrup").dosing]) {
    assert.deepEqual(rows.slice(0, 3).map((r) => r.maxDailyDosePerKg_num), [15, 50, 50]);
  }
  for (const rows of [get("fx-ivacaftor").doses, fget("f-ivacaftor-tablet").dosing])
    assert.deepEqual(rows.slice(0, 3).map((r) => [r.maxSingleDose_num, r.maxDailyDose_num]),
      [[5.8, 11.6], [13.4, 26.8], [25, 50]]); // loop-23A added >=6 mo bands after these
  for (const rows of [get("fx-lactulose").doses, fget("f-lactulose-syrup").dosing])
    assert.deepEqual(rows.slice(1).map((r) => r.maxDailyDose_num), [10, 90]);
  for (const rows of [get("fx-levocetirizine").doses, fget("f-levocetirizine-tab").dosing,
                      fget("f-levocetirizine-syrup").dosing])
    assert.deepEqual(rows.map((r) => r.maxDailyDose_num), [1.25, 2.5, 5]);
  for (const rows of [get("fx-magnesium-hydroxide").doses,
                      fget("f-magnesium-hydroxide-tablet").dosing])
    assert.deepEqual(rows.slice(0, 3).map((r) => r.maxDailyDose_num), [1200, 2400, 4800]);
  for (const rows of [get("fx-minocycline").doses, fget("f-minocycline-tablet").dosing])
    assert.deepEqual(rows.slice(2).map((r) => r.maxDailyDose_num),
      [45, 55, 65, 80, 90, 105, 115, 135]);
  assert.match(get("norepinephrine").doses[0].frequency, /Continuous IV infusion/);
  assert.match(fget("f-norepinephrine-bitartrate-inotrope").dosing[0].frequency,
    /Continuous IV infusion/);
  for (const rows of [get("fx-oseltamivir").doses, fget("f-oseltamivir-tab").dosing,
                      fget("f-oseltamivir-syrup").dosing,
                      fget("f-oseltamivir-phosphate-syrup").dosing])
    assert.deepEqual(rows.slice(1).map((r) => [r.maxSingleDose_num, r.maxDailyDose_num]),
      [[30, 60], [45, 90], [60, 120], [75, 150], [75, 150]]);
  assert.equal(fget("f-phenobarbital-iv").dosing[0].maxSingleDose_num, 1000);
  assert.deepEqual(fget("f-amphotericin-b-liposomal-ivInfusion").dosing
    .slice(0, 2).map((r) => r.maxDailyDosePerKg_num), [10, 10]); // HL suggested upper
  for (const rows of [get("fx-prochlorperazine").doses,
                      fget("f-prochlorperazine-tablet").dosing])
    assert.deepEqual(rows.slice(2, 4).map((r) => r.maxSingleDose_num), [2.5, 2.5]);
  assert.match(get("morphine").doses[8].frequency, /Continuous IV infusion/);
  assert.match(get("morphine").doses[9].frequency, /Continuous IV infusion/);
});
