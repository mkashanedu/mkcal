/**
 * Loop-25A audit regression tests (2026-12-12) — reaudit-loop24-1
 * Minor 1 (pseudoephedrine age maxima structured by split),
 * Minor 2 (fexofenadine 2-11 yr max 60 mg/day both surfaces),
 * Minor 3 (epinephrine infusion + secnidazole frequencies,
 * prochlorperazine formulary notes), plus sample-50 offset-157
 * harvest (cefuroxime axetil indication split, rimantadine
 * frequency, phenazopyridine caps).
 * Run: TMPDIR=<writable> node --test tests/audit-loop25a.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-loop25-"));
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

test("25A census: exact stats, violations 0, counts, cap definitions", () => {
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
  console.log("Loop-25A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  // +6 calculable: pseudoephedrine age split +2, cefuroxime
  // axetil indication split +4.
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
  assert.equal(noCap(() => true), 659 /* 2026-12-22 duplicate rows -2 */ /* I chloramphenicol x2 */ /* 2026-12-20 splits, HL no-max rows */ /* 2026-12-20 dextrose 25 g caps x2 */ /* loop-37A */); // was 714
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined), 638 /* loop-37A */ /* loop-37A */); // was 678
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined), 635 /* loop-37A */); // was 675
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose), 554 /* loop-37A */); // was 588
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose
    && r.maxDailyDosePerKg_num === undefined), 477 /* loop-37A */); // was 515
  assert.equal(all.filter((r) => !r.frequency).length, 43 /* I VZIG x12 */); // was 93
  assert.equal(all.filter((r) => r.min !== undefined && r.max !== undefined
    && r.min > r.max).length, 0);
});

test("25A Minor 1: pseudoephedrine age maxima structured by split", () => {
  const c = get("fx-pseudoephedrine").doses;
  assert.equal(c.length, 5);
  assert.deepEqual(c.slice(3).map((r) => [r.minAgeMonths, r.maxAgeMonths,
    r.maxSingleDose_num, r.maxDailyDose_num]), [[24, 72, 15, 60], [72, 144, 30, 120]]);
  // Reaudit probes no longer display above the age maximum.
  assert.equal(out(calculateDose(c[3], 20, 60)), "15 mg/dose"); // was 20 (80/day)
  assert.equal(out(calculateDose(c[4], 40, 132)), "30 mg/dose"); // was 40 (160/day)
  const f = fget("f-pseudoephedrine-tablet").dosing;
  assert.equal(f.length, 5);
  assert.deepEqual(f.slice(3).map((r) => [r.minAgeMonths, r.maxAgeMonths, r.maxDailyDose_num]),
    [[24, 72, 60], [72, 144, 120]]);
  assert.equal(out(calculateFormularyDose(f[3], 20, 60)), "60 mg/day");
  assert.equal(out(calculateFormularyDose(f[4], 40, 132)), "120 mg/day");
});

test("25A Minor 2: fexofenadine 2-11 yr max 60 mg/day both surfaces", () => {
  const c = get("fx-fexofenadine").doses[0];
  assert.deepEqual([c.maxDose, c.maxSingleDose_num, c.maxDailyDose_num], ["60 mg/day", 30, 60]);
  assert.equal(out(calculateDose(c, 20, 60)), "30 mg/dose");
  const f = fget("f-fexofenadine-tab").dosing[0];
  assert.deepEqual([f.maxDose, f.maxSingleDose_num, f.maxDailyDose_num], ["60 mg/day", 30, 60]);
  assert.equal(out(calculateFormularyDose(f, 20, 60)), "30 mg/dose");
});

test("25A Minor 3: epi/secnidazole frequencies, prochlorperazine notes", () => {
  assert.match(get("epinephrine").doses[2].frequency, /Continuous IV infusion/);
  const sec = get("secnidazole").doses[0];
  assert.equal(sec.frequency, "Single dose");
  assert.equal(sec.maxSingleDose_num, 2000);
  assert.equal(out(calculateDose(sec, 70, 180)), "2000 mg");
  const notes = fget("f-prochlorperazine-tablet").dosing[0].notes;
  assert.doesNotMatch(notes, /Once daily/);
  assert.match(notes, /divided three to four times daily PRN/);
  assert.match(fget("f-prochlorperazine-tablet").dosing[0].frequency, /Three to four times daily/);
});

test("25A sample offset-157: cefuroxime split, rimantadine, phenazopyridine", () => {
  for (const rows of [get("fx-cefuroxime-cefuroxime-axetil").doses,
    fget("f-cefuroxime-iv-im-cefuroxime-axetil-po-tablet").dosing]) {
    const oral = rows.slice(-3);
    assert.deepEqual(oral.map((r) => [r.value ?? null, r.min ?? null, r.max ?? null, r.maxDailyDose_num]),
      [[20, null, null, 500], [30, null, null, 1000], [null, 20, 30, 1000]]);
    assert.match(oral[0].label, /pharyngitis\/tonsillitis.*max 500 mg\/day/);
  }
  // 40 kg pharyngitis no longer displays up to 1000 mg/day.
  const c = get("fx-cefuroxime-cefuroxime-axetil").doses;
  assert.equal(out(calculateDose(c.at(-3), 40, 96)), "500 mg/day");
  assert.equal(out(calculateDose(c.at(-2), 40, 96)), "1000 mg/day");
  assert.equal(out(calculateDose(c.at(-1), 40, 96)), "800 – 1000 mg/day");
  for (const rows of [get("fx-rimantadine").doses, fget("f-rimantadine-syrup").dosing])
    assert.match(rows[0].frequency, /Divided once daily-BID/);
  for (const rows of [get("fx-phenazopyridine-hcl").doses,
    fget("f-phenazopyridine-hcl-syrup").dosing])
    assert.deepEqual([rows[1].maxSingleDose_num, rows[1].maxDailyDose_num], [200, 600]);
});
