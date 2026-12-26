/**
 * Loop-31A drugs regression tests (2026-12-12) — reaudit-loop30-1
 * Misleading 1-4 (linezolid >=12 yr fixed, cefpodoxime indications,
 * methylprednisolone asthma >12 yr fixed, losartan titration cap),
 * Minor 1-3 (label/source/notes, completeness, cap/gate), plus
 * sample-50 offset-229 harvest.
 * Run: TMPDIR=<writable> node --test tests/loop31a-drugs.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop31a-"));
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

test("31A census: exact stats, violations 0, counts, caps, frequency", () => {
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
  console.log("Loop-31A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  // Net +31 calculable mapped (linezolid +3, cefpodoxime +4/+3,
  // methylprednisolone asthma +1/+2, chloramphenicol meningitis
  // +1/+1, erythromycin pertussis +1/+2, cromolyn 2-12 yr +2/+2,
  // oxcarbazepine maintenance +3/+3, cefprozil +1/+2);
  // exceptionRows +2 (oxcarbazepine under-2-yr from-birth rows).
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
  assert.equal(noCap(() => true), 659 /* 2026-12-22 duplicate rows -2 */ /* I chloramphenicol x2 */ /* 2026-12-20 splits, HL no-max rows */ /* 2026-12-20 dextrose 25 g caps x2 */ /* loop-37A */); // was 689: structured caps added
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined), 638 /* loop-37A */ /* loop-37A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined), 635 /* loop-37A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose), 554 /* loop-37A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose
    && r.maxDailyDosePerKg_num === undefined), 477 /* loop-37A */);
  assert.equal(all.filter((r) => !r.frequency).length, 43 /* I VZIG x12 */); // was 64
  assert.equal(all.filter((r) => r.min !== undefined && r.max !== undefined
    && r.min > r.max).length, 0);
});

test("31A Misleading 1: linezolid age/indication split, fixed >=12 yr", () => {
  const rows = get("linezolid").doses;
  assert.equal(rows.length, 4);
  assert.match(rows[0].label, /neonate under 1 mo.*\(HL\)/);
  assert.match(rows[0].notes, /under 1 kg/);
  assert.equal(out(calculateDose(rows[0], 3, 0.5)), "30 mg/dose");
  assert.match(rows[1].frequency, /Every 8 hours/);
  assert.equal(rows[1].maxAgeMonths, 144);
  assert.match(rows[2].label, /uncomplicated skin.*Q12 hr/);
  assert.equal(out(calculateDose(rows[2], 30, 96)), "300 mg/dose");
  assert.equal(rows[3].perKg, false);
  assert.equal(out(calculateDose(rows[3], 40, 156)), "600 mg/dose"); // was 400 per-kg
  assert.equal(out(calculateDose(rows[3], 70, 156)), "600 mg/dose");
});

test("31A Misleading 2: cefpodoxime indication rows both surfaces", () => {
  const calc = get("fx-cefpodoxime-proxetil").doses;
  const form = fget("f-cefpodoxime-proxetil-syrup").dosing;
  assert.equal(calc.length, 5); assert.equal(form.length, 5);
  assert.deepEqual(calc.map((r) => r.maxDailyDose_num), [400, 200, 400, 200, 800]);
  assert.deepEqual(form.map((r) => r.maxDailyDose_num), [400, 200, 400, 200, 800]);
  assert.match(calc[1].label, /pharyngitis.*max 200/);
  assert.equal(out(calculateFormularyDose(form[1], 30, 96)), "200 mg/day"); // was 300
  assert.equal(out(calculateDose(calc[4], 50, 156)), "400 mg/dose"); // skin 800/day
  assert.equal(out(calculateDose(calc[3], 50, 156)), "100 mg/dose"); // pharyngitis/UTI
  assert.equal(out(calculateFormularyDose(form[4], 50, 156)), "800 mg/day");
});

test("31A Misleading 3: methylprednisolone asthma split at 13 yr", () => {
  const rows = get("methylprednisolone").doses;
  assert.equal(rows[0].maxAgeMonths, 156);
  assert.equal(out(calculateDose(rows[0], 20, 120)), "20 – 40 mg/day");
  assert.equal(rows[1].perKg, false);
  assert.equal(out(calculateDose(rows[1], 20, 168)), "40 – 60 mg/day"); // was 20-40
  assert.equal(out(calculateDose(rows[1], 70, 168)), "40 – 60 mg/day");
  const form = fget("f-methylprednisolone-tab").dosing;
  assert.equal(form.length, 11); // loop-34A burst/IM/spinal/anaphylaxis/pulse mirrors
  assert.equal(out(calculateFormularyDose(form[2], 20, 168)), "40 – 60 mg/day");
});

test("31A Misleading 4: losartan titration ceiling mirrors formulary", () => {
  const r = get("fx-losartan").doses[0];
  assert.equal(r.unit, "mg/kg/day");
  assert.equal(r.maxSingleDose_num, undefined); // 50 mg is starting-only
  assert.equal(r.maxDailyDose_num, 100);
  assert.match(r.label, /starting dose max 50 mg, titration max 100 mg\/day/);
  assert.equal(out(calculateDose(r, 70, 168)), "49 – 98 mg/day"); // was 49-50/dose
  assert.equal(out(calculateFormularyDose(fget("f-losartan-tab").dosing[0], 70, 168)), "49 – 98 mg/day");
});

test("31A Minor 1: label/source/notes residuals", () => {
  const hc = get("hydrocortisone").doses[2];
  assert.match(hc.label, /WHO PF 2024 named source/);
  assert.equal(hc.maxDailyDose_num, 200);
  assert.equal(out(calculateDose(hc, 150, 120)), "150 – 200 mg/day");
  assert.match(get("ketamine-analgesic").doses[0].label, /WHO PF 2024 named source/);
  assert.match(get("ketamine-analgesic").doses[1].label, /named PALS RSI range/);
  assert.match(get("ketamine-analgesic").doses[2].label, /IM sedation \(HL\)/);
  const flu = get("fluconazole").doses[4];
  assert.match(flu.label, /no HL child prophylaxis figure/);
  assert.equal(flu.maxSingleDose_num, 200);
  assert.equal(out(calculateDose(flu, 70, 120)), "200 mg");
  for (const rows of [get("fx-erythromycin-preparations").doses,
    fget("f-erythromycin-preparations-syrup").dosing])
    assert.doesNotMatch(rows[1].notes, /p\.978/);
  for (const r of get("phenobarbital").doses.slice(2)) assert.match(r.label, /\(HL[;)]/); // loop-33A infant label
  assert.match(get("fx-riboflavin").doses[1].label, /\(HL\)/);
  assert.match(get("fx-cromolyn").doses[0].label, /\(HL;/);
});

test("31A Minor 2: completeness rows", () => {
  for (const [rows, calc] of [[get("fx-chloramphenicol").doses, calculateDose],
    [fget("f-chloramphenicol-ivInfusion").dosing, calculateFormularyDose]]) {
    assert.equal(rows.length, 5);
    assert.match(rows[3].label, /non-meningitis/);
    assert.deepEqual([rows[4].min, rows[4].max, rows[4].maxDailyDose_num], [75, 100, 4000]);
    assert.equal(out(calc(rows[4], 20, 60)), "1500 – 2000 mg/day");
  }
  // Erythromycin 1-12 mo encoded + pertussis rows.
  assert.equal(get("fx-erythromycin").doses[0].minAgeMonths, 1);
  assert.equal(out(calculateDose(get("fx-erythromycin").doses[0], 8, 8)), "240 – 400 mg/day");
  assert.equal(out(calculateDose(get("fx-erythromycin").doses[1], 20, 60)), "800 – 1000 mg/day");
  for (const id of ["f-erythromycin-tab", "f-erythromycin-syrup"]) {
    assert.equal(fget(id).dosing.length, 3); // loop-32A prokinetic row added
    assert.match(fget(id).dosing[1].label, /pertussis/);
    assert.match(fget(id).dosing[2].label, /prokinetic/); // loop-32A HL prokinetic row
  }
  // Acetazolamide must NOT have been swept into the erythromycin gate change.
  assert.equal(get("fx-acetazolamide").doses[1].minAgeMonths, 12);
  assert.equal(fget("f-acetazolamide-syrup").dosing[1].minAgeMonths, 12);
  for (const rows of [get("fx-cromolyn").doses, fget("f-cromolyn-nebulizer").dosing]) {
    assert.equal(rows.length, 5);
    assert.deepEqual(rows.slice(3).map((r) => [r.value, r.minAgeMonths, r.maxDailyDosePerKg_num]),
      [[100, 24, 40], [100, 24, 40]]);
  }
  assert.equal(out(calculateDose(get("fx-cromolyn").doses[3], 30, 72)), "100 mg");
  // Oxcarbazepine from-birth under-2 + adjunctive maintenance bands.
  assert.equal(get("fx-oxcarbazepine").doses[0].minAgeMonths, undefined);
  assert.equal(out(calculateDose(get("fx-oxcarbazepine").doses[0], 4, 0.5)), "15 – 20 mg/dose");
  assert.equal(out(calculateDose(get("fx-oxcarbazepine").doses[2], 25, 96)), "900 mg/day");
  assert.equal(out(calculateDose(get("fx-oxcarbazepine").doses[3], 35, 96)), "1200 mg/day");
  assert.equal(out(calculateDose(get("fx-oxcarbazepine").doses[4], 50, 96)), "1800 mg/day");
  assert.equal(fget("f-oxcarbazepine-syrup").dosing.length, 6); // +3 maintenance, non-calc kept
  assert.match(get("meropenem").doses[6].label, /extended duration per local protocol/);
});

test("31A Minor 3: cap/gate residuals", () => {
  assert.match(get("carbimazole").doses[0].label, /no structured cap/);
  assert.equal(out(calculateDose(get("carbimazole").doses[0], 70, 168)), "17.5 – 35 mg/day") /* 2026-12-20 H: ETA 2022 dose-titration starting range 0.25-0.5, was flat 0.25 */;
  { // G2 2026-12-20 EMA: tablets fixed 10 mg, >=12 yr AND >=35 kg, max 30/day
    const r = fget("f-domperidone-tab").dosing[0];
    assert.equal(r.maxDailyDose_num, 30);
    assert.equal(out(calculateFormularyDose(r, 100, 120)), "—"); // under 12 yr
    assert.notEqual(out(calculateFormularyDose(r, 50, 180)), "—");
  }
  {
    const r = fget("f-domperidone-syrup").dosing[0];
    assert.equal(r.maxSingleDose_num, 10);
    assert.equal(r.maxDailyDosePerKg_num, 0.75);
    assert.equal(out(calculateFormularyDose(r, 100, 120)), "10 mg/dose");
  }
  assert.match(get("fx-darbepoetin-alfa").doses[0].label, /HL states no maximum/);
  assert.match(get("digoxin").doses[5].label, /HL states no maximum/);
  const roc = get("rocuronium").doses[4]; // G1 band split
  assert.equal(roc.min, 7); // HL child starting floor, was 5
  assert.match(roc.label, /STARTING range/);
  assert.match(get("fx-sodium-polystyrene-sulfonate").doses[1].label, /top of HL 30-50/);
});

test("31A sample offset-229 harvest", () => {
  const form = fget("f-cefprozil-syrup").dosing;
  assert.equal(form.length, 8); // loop-32A sinusitis/skin >12 yr + UTI rows
  assert.match(form[0].label, /otitis media/);
  assert.match(form[2].label, /acute sinusitis/); // was mislabelled skin
  assert.match(form[3].label, /pharyngitis/);
  assert.equal(out(calculateFormularyDose(form[4], 20, 96)), "400 mg/day"); // skin 20 Q24
  assert.equal(out(calculateFormularyDose(form[4], 40, 96)), "500 mg/day");
  const calc = get("fx-cefprozil").doses;
  assert.match(calc[2].label, /acute sinusitis/); // loop-32A relabel
  assert.equal(out(calculateDose(calc[3], 20, 96)), "400 mg/dose");
  const hart = get("hartmanns").doses[0];
  assert.match(hart.frequency, /Single bolus/);
  assert.equal(hart.maxSingleDose_num, 500);
  assert.match(get("diethylcarbamazine").doses[0].notes, /no Harriet Lane monograph/);
  assert.match(get("calcium-maintenance").doses[0].label, /adult ceiling/);
  assert.match(get("fx-dimenhydrinate").doses[0].label, /\(HL;/);
  assert.match(get("fx-itraconazole").doses[1].label, /indication-specific maxima/);
  assert.equal(fget("f-phenytoin-iv").dosing[0].maxSingleDose_num, 1500);
  assert.match(get("fx-quetiapine").doses[1].label, /\(HL\)/);
  assert.match(get("morphine").doses[6].notes, /p\.1118/);
});
