/**
 * Loop-33A drugs regression tests (2026-12-12) — reaudit-loop32-1
 * Minor 1-3 (label/completeness/cap), sample-50 offset-253 harvest.
 * Run: TMPDIR=<writable> node --test tests/loop33a-drugs.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop33a-"));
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

test("33A census: exact stats, violations 0, counts, caps, frequency", () => {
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
  console.log("Loop-33A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  // Net +42 calculable mapped (ipratropium nasal split +2,
  // ondansetron highly +1, dexamethasone asthma/anti-infl/croup
  // mirrors +10, rifaximin travellers/C.diff +8, quinidine
  // maintenance +2, prochlorperazine psychosis/migraine +6,
  // epoetin prematurity/cancer-increase +4, ganciclovir
  // transplant/ophthalmic +6, mannitol inhaled +2,
  // methylprednisolone anti-inflammatory calc mirror +1);
  // exceptionRows +2 (epoetin prematurity neonatal rows).
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */ /* loop-34A +26 */, mapped: 1955 /* loop-36A +6 */ /* loop-34A +26 */, named: 119 /* loop-37A */, exceptionRows: 85 /* loop-34A quinidine +2 */ });
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372);
  const nc = censusNonCalcRows(non);
  assert.deepEqual(nc.stats, { rows: 409 /* loop-34A +1 */, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* I 2026-12-20 */ /* loop-34A +2 */,
    populationNotEncodedInLabel: 12, unverifiedInLabel: 2 /* loop-34A -1 */,
    labelledInNotesOnly: 66 });
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */);
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */);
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

test("33A Minor 1: label/source/notes residuals", () => {
  for (const rows of [get("ipratropium").doses, fget("f-ipratropium-neb").dosing]) {
    assert.equal(rows.length, 12);
    assert.match(rows[8].label, /age 2 yr to under 12 yr.*per nostril TID/);
    assert.equal(rows[8].frequency, "Three times daily (TID; up to 4 days)");
    assert.match(rows[11].label, /age 12 yr and over.*TID-QID/);
  }
  for (const rows of [get("fx-penicillin-v-potassium").doses,
    fget("f-penicillin-v-potassium-syrup").dosing]) {
    assert.match(rows[1].frequency, /Twice to three times daily.*BID-TID/);
    assert.match(rows[1].label, /250 mg BID-TID \(HL\)/);
  }
  const ond = get("ondansetron").doses;
  assert.equal(ond.length, 5); // loop-34A oral BSA/age rows
  assert.match(ond[0].label, /MODERATELY emetogenic.*max 8 mg\/dose/);
  assert.match(ond[1].label, /HIGHLY emetogenic.*max 16 mg\/dose/);
  assert.equal(out(calculateDose(ond[0], 60, 120)), "8 mg");
  assert.equal(out(calculateDose(ond[1], 60, 120)), "9 mg/dose");
  assert.match(fget("f-ondansetron-syrup").dosing[4].notes, /highly emetogenic: 0.15 mg\/kg\/dose \(max 16/); // loop-34A IV mirror row
  // dexamethasone mirror: tab/syrup now carry croup/asthma/anti-infl
  for (const id of ["f-dexamethasone-tab", "f-dexamethasone-syrup"]) {
    const rows = fget(id).dosing;
    assert.equal(rows.length, 4);
    assert.deepEqual([rows[0].min, rows[0].max], [0.15, 0.3]); // COVID range
    assert.match(rows[1].label, /croup single dose/);
    assert.match(rows[2].label, /asthma exacerbation/);
    assert.match(rows[3].label, /anti-inflammatory/);
  }
  assert.equal(out(calculateFormularyDose(fget("f-dexamethasone-tab").dosing[0], 20, 72)), "3 – 6 mg/dose");
  assert.match(get("racecadotril").doses[0].notes, /ESPGHAN.*no Harriet Lane/);
  assert.match(get("fx-enalapril").doses[0].label, /do not double-count/);
  assert.match(get("fx-enalapril-maleate-enalaprilat").doses[0].label, /do not double-count/);
  const rifIbs = get("fx-rifaximin").doses[2];
  assert.equal(rifIbs.unit, "mg/kg/day");
  assert.equal(out(calculateDose(rifIbs, 30, 120)), "300 – 900 mg/day"); // no 99.99
});

test("33A Minor 2: completeness rows", () => {
  for (const rows of [get("fx-rifaximin").doses, fget("f-rifaximin-syrup").dosing]) {
    assert.equal(rows.length, 7);
    assert.match(rows[3].label, /travellers diarrhoea/);
    assert.match(rows[5].label, /recurrent C\. difficile/);
    assert.match(rows[6].label, /age 12 yr and over, recurrent C\. difficile/);
  }
  assert.equal(out(calculateDose(get("fx-rifaximin").doses[5], 20, 72)), "300 – 600 mg/day");
  for (const rows of [get("fx-quinidine").doses, fget("f-quinidine-inotrope").dosing]) {
    assert.equal(rows.length, 3);
    assert.match(rows[2].label, /MALARIA maintenance infusion/);
  }
  assert.equal(out(calculateDose(get("fx-quinidine").doses[2], 20, 72)), "0.4 mg/min");
  for (const rows of [get("fx-prochlorperazine").doses, fget("f-prochlorperazine-tablet").dosing]) {
    assert.equal(rows.length, 9);
    assert.match(rows[6].label, /psychoses oral starting/);
    assert.match(rows[7].label, /psychoses IM/);
    assert.match(rows[8].label, /intractable migraine/);
  }
  assert.equal(out(calculateDose(get("fx-prochlorperazine").doses[8], 30, 96)), "4.5 mg/dose");
  const dex = get("dexamethasone").doses;
  assert.equal(dex.length, 8); // loop-34A cerebral loading
  assert.match(dex[4].label, /asthma exacerbation/);
  assert.match(dex[5].label, /anti-inflammatory/);
  assert.equal(dex[6].calculable, false); // BSA chemo antiemetic
  assert.match(dex[6].label, /BSA-based/);
  assert.equal(fget("f-dexamethasone-iv").dosing.length, 7); // loop-34A loading/maintenance/Hib
  for (const rows of [get("fx-epoetin-alfa").doses, fget("f-epoetin-alfa-ivInfusion").dosing]) {
    assert.equal(rows.length, 4);
    assert.match(rows[2].label, /anaemia of prematurity/);
    assert.match(rows[3].label, /cancer dose increase/);
  }
  assert.equal(out(calculateDose(get("fx-epoetin-alfa").doses[2], 2, 0)), "500 units/dose");
  assert.equal(out(calculateDose(get("fx-epoetin-alfa").doses[3], 30, 120)), "27000 units/dose");
  for (const rows of [get("fx-ganciclovir").doses, fget("f-ganciclovir-syrup").dosing]) {
    assert.equal(rows.length, 6);
    assert.match(rows[3].label, /transplant-prevention induction/);
    assert.match(rows[4].notes, /100-120 days posttransplant/);
    assert.match(rows[5].label, /ophthalmic gel/);
  }
  assert.equal(out(calculateDose(get("fx-ganciclovir").doses[5], 20, 72)), "1 drop/dose");
  for (const rows of [get("fx-mannitol-iv").doses, fget("f-mannitol-iv").dosing]) {
    assert.equal(rows.length, 2);
    assert.match(rows[1].label, /cystic fibrosis maintenance inhaled/);
  }
  assert.equal(out(calculateDose(get("fx-mannitol-iv").doses[1], 30, 96)), "400 mg/dose");
});

test("33A Minor 3: cap/mirror residuals", () => {
  for (const rows of [get("fx-rifaximin").doses, fget("f-rifaximin-syrup").dosing]) {
    assert.deepEqual([rows[0].maxSingleDose_num, rows[0].maxDailyDose_num], [200, 600]);
    assert.deepEqual([rows[1].maxSingleDose_num, rows[1].maxDailyDose_num], [550, 1650]);
  }
  assert.match(get("fx-famotidine").doses[0].label, /HL states no maximum.*no structured cap/);
  assert.match(get("fx-lansoprazole").doses[1].label, /no structured cap/);
  assert.deepEqual([get("fx-lansoprazole").doses[3].maxDailyDose_num,
    get("fx-lansoprazole").doses[4].maxDailyDose_num], [15, 30]);
  assert.match(fget("f-methylprednisolone-tab").dosing[0].label, /no structured cap/);
  const mp = get("methylprednisolone").doses;
  assert.equal(mp.length, 11); // loop-34A burst/IM/spinal
  assert.match(mp[4].label, /anti-inflammatory/);
  assert.equal(out(calculateDose(mp[4], 20, 72)), "10 – 34 mg/day");
  assert.match(get("fx-hydromorphone-hcl").doses[0].label, /no structured cap/);
  assert.deepEqual(get("fx-ethambutol-hcl").doses.slice(1).map((r) => r.maxDailyDose_num),
    [800, 1200, 1600]);
  assert.equal(get("fx-liraglutide").doses[0].maxDailyDose_num, 0.6);
  assert.match(get("fx-enoxaparin").doses[4].label, /no structured cap/);
});

test("33A sample offset-253 harvest", () => {
  const crom = fget("f-cromolyn-nebulizer").dosing[0];
  assert.deepEqual([crom.maxSingleDose_num, crom.maxDailyDose_num], [20, 80]);
  assert.match(fget("f-gabapentin-tab").dosing[0].label, /day 1 starting dose divided TID/);
  assert.match(get("fx-lacosamide").doses[1].label, /no structured cap/);
  assert.equal(fget("f-lansoprazole-syrup").dosing[3].maxDailyDose_num, 15);
  assert.match(fget("f-lithium-syrup").dosing[0].label, /no structured cap/);
  assert.match(fget("f-metoclopramide-tab").dosing[1].label, /no structured cap/);
  assert.equal(get("fx-pentamidine-isethionate").doses[1].maxSingleDose_num, 300);
  assert.match(fget("f-phenobarbital-tab").dosing[1].label, /infant 1 mo to under 12 mo/);
  assert.equal(fget("f-piperacillin-with-tazobactam-ivInfusion").dosing[5].maxSingleDose_num, 3000);
  assert.match(get("digoxin").doses[12].label, /HL states no maximum/);
});
