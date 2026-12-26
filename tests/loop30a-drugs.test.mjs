/**
 * Loop-30A drugs regression tests (2026-12-12) — reaudit-loop29-1
 * Misleading 1-3 (glucagon >=20 kg calculable, sildenafil starting
 * ceiling vs HL weight bands, ketamine status-asthmaticus cap/source),
 * Minor 1-3 (frequency/notes, label/mirror incl. carbamazepine +
 * lamotrigine completeness rows, cap/gate incl. study-potassium
 * cross-reference), plus sample-50 offset-217 harvest.
 * Run: TMPDIR=<writable> node --test tests/loop30a-drugs.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop30a-"));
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

test("30A census: exact stats, violations 0, counts, caps, frequency", () => {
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
  console.log("Loop-30A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  // Net +23 calculable mapped: glucagon >=20 kg x2 surfaces,
  // carbamazepine maintenance +3 calc/+6 form, lamotrigine +5/+5,
  // chloramphenicol neonatal 50 row +1/+1.
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */ /* loop-34A +26 */ /* loop-31A +31 */, mapped: 1955 /* loop-36A +6 */ /* loop-34A +26 */ /* loop-31A +31 */, named: 119 /* loop-37A */, exceptionRows: 85 /* loop-34A quinidine +2 */ /* loop-31A oxcarbazepine +2 */ });
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372);
  const nc = censusNonCalcRows(non);
  assert.deepEqual(nc.stats, { rows: 409 /* loop-34A +1 */, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* I 2026-12-20 */ /* loop-34A +2 */,
    populationNotEncodedInLabel: 12, unverifiedInLabel: 2 /* loop-34A -1 */,
    labelledInNotesOnly: 66 });
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */);
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */);
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
  const noCap = (extra) => all.filter((r) =>
    r.maxSingleDose_num === undefined && r.maxDailyDose_num === undefined && extra(r)).length;
  assert.equal(all.length, 2074 /* 2026-12-20 G1+G2 */ /* loop-37A */);
  assert.equal(noCap(() => true), 659 /* 2026-12-22 duplicate rows -2 */ /* I chloramphenicol x2 */ /* 2026-12-20 splits, HL no-max rows */ /* 2026-12-20 dextrose 25 g caps x2 */ /* loop-37A */); // was 700: new capped rows + structured caps
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined), 638 /* loop-37A */ /* loop-37A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined), 635 /* loop-37A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose), 554 /* loop-37A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose
    && r.maxDailyDosePerKg_num === undefined), 477 /* loop-37A */);
  assert.equal(all.filter((r) => !r.frequency).length, 43 /* I VZIG x12 */); // was 66
  assert.equal(all.filter((r) => r.min !== undefined && r.max !== undefined
    && r.min > r.max).length, 0);
});

test("30A Misleading 1: glucagon >=20 kg calculable, 25 kg label gone", () => {
  for (const [rows, calc] of [[get("fx-glucagon-hcl").doses, calculateDose],
    [fget("f-glucagon-hcl-ivInfusion").dosing, calculateFormularyDose]]) {
    assert.equal(rows[1].calculable, undefined);
    assert.equal(rows[1].minWeightKg, 20);
    assert.match(rows[1].label, /20 kg and over, hypoglycaemia 1 mg\/dose \(HL/);
    assert.doesNotMatch(rows[1].label, /25 kg/);
    assert.equal(out(calc(rows[1], 30, 96)), "1 mg/dose"); // was See notes
    assert.equal(out(calc(rows[1], 15, 96)), "—"); // weight-gated out
    assert.equal(out(calc(rows[0], 15, 96)), "0.3 – 0.45 mg/dose");
  }
});

test("30A Misleading 2: sildenafil starting ceiling vs HL weight bands", () => {
  for (const rows of [get("fx-sildenafil").doses, fget("f-sildenafil-syrup").dosing]) {
    for (const r of rows) {
      assert.equal(r.maxSingleDose_num, 20);
      assert.match(r.label, /starting ceiling 20 mg\/dose/);
      assert.match(r.notes, /10 mg TID \(8-20 kg\), 20 mg TID \(over 20-45 kg\)/);
      assert.match(r.notes, /increased mortality risk/);
    }
  }
  assert.equal(out(calculateDose(get("fx-sildenafil").doses[1], 50, 180)), "20 mg/dose"); // was 25
  assert.equal(out(calculateDose(get("fx-sildenafil").doses[1], 80, 180)), "20 mg/dose"); // was 40
  assert.equal(out(calculateDose(get("fx-sildenafil").doses[0], 50, 180)), "12.5 mg/dose");
  const tab = fget("f-sildenafil-tab").dosing[0];
  assert.equal(tab.maxSingleDose_num, 20);
  assert.match(tab.notes, /weight-band maintenance/);
});

test("30A Misleading 3: ketamine status asthmaticus cap + source", () => {
  const r = get("ketamine-rsi").doses[1];
  assert.equal(r.maxSingleDose_num, 200);
  assert.match(r.label, /named PALS RSI range; HL asthma load in notes; max 200 mg/);
  assert.match(r.notes, /HL status asthmaticus table load is 1-2 mg\/kg/);
  assert.equal(out(calculateDose(r, 150, 180)), "200 mg"); // was 225-300
});

test("30A Minor 1: frequency/notes residuals", () => {
  for (const r of [get("fx-isoproterenol").doses[0], fget("f-isoproterenol-inotrope").dosing[0]])
    assert.match(r.frequency, /Continuous IV infusion; start at minimum, increase q5-10 min/);
  for (const rows of [get("fx-prochlorperazine").doses, fget("f-prochlorperazine-tablet").dosing]) {
    assert.match(rows[1].frequency, /BID-TID PRN/);
    assert.equal(rows[1].minWeightKg, 9);
    assert.match(rows[1].label, /9 kg and over/);
  }
  assert.equal(calculateDose(get("fx-prochlorperazine").doses[1], 8, 36).dose, "—"); // was 0.8-1.2
  assert.equal(out(calculateDose(get("fx-prochlorperazine").doses[1], 10, 36)), "1 – 1.5 mg/dose");
  assert.equal(get("fx-prochlorperazine").doses[0].minWeightKg, 9);
  const rif = fget("f-rifampicin-syrup").dosing[0];
  assert.match(rif.frequency, /Divided every 12-24 hours/);
  assert.doesNotMatch(rif.notes, /TB: 10–20/);
  assert.match(rif.notes, /HL TB infant\/child\/adolescent daily therapy 15-20/);
  assert.match(get("praziquantel").doses[0].label, /Schistosomiasis.*FDA label species dose/); // K3: J7 species split, named label source
  for (const r of get("digoxin").doses.slice(0, 5)) assert.match(r.label, /^TDD IV —/);
});

test("30A Minor 2: label/mirror + carbamazepine/lamotrigine completeness", () => {
  const cet = fget("f-cetirizine-syrup").dosing[3];
  assert.equal(cet.maxDailyDose_num, 10);
  assert.match(cet.label, /Age 6 yr and over \(HL; max 10 mg\/day\)/);
  assert.match(fget("f-cetirizine-tab").dosing[3].label, /HL; max 10 mg\/day/);
  for (const rows of [get("fx-levofloxacin").doses, fget("f-levofloxacin-syrup").dosing]) {
    assert.match(rows[0].label, /systemic \(HL; max 500 mg\/day\)/);
    assert.match(rows[1].label, /systemic \(HL; max 750 mg\/day\)/);
  }
  for (const rows of [get("fx-oseltamivir").doses, fget("f-oseltamivir-tab").dosing,
    fget("f-oseltamivir-syrup").dosing, fget("f-oseltamivir-phosphate-syrup").dosing])
    assert.match(rows[5].label, /age 13 yr and over \(HL\)/);
  for (const r of [get("fx-salmeterol").doses[0], fget("f-salmeterol-nebulizer").dosing[0]])
    assert.match(r.label, /persistent asthma with inhaled corticosteroid, never monotherapy\/acute \(HL\)/);
  for (const rows of [get("fx-fluticasone-propionate-and-salmeterol").doses,
    fget("f-fluticasone-propionate-and-salmeterol-nebulizer").dosing])
    for (const r of rows) assert.match(r.label, /figure = fluticasone component only/);
  for (const rows of [get("fx-micafungin-sodium").doses, fget("f-micafungin-sodium-ivInfusion").dosing]) {
    assert.match(rows[0].label, /invasive candidiasis trial dose.*manufacturer 4 mg\/kg/);
    assert.match(rows[2].label, /manufacturer dose \(HL; invasive-candidiasis trial 7-10/);
  }
  assert.equal(fget("f-micafungin-sodium-ivInfusion").dosing[2].maxDose, undefined);
  // Carbamazepine maintenance bands all surfaces.
  for (const rows of [get("fx-carbamazepine").doses, fget("f-carbamazepine-tab").dosing,
    fget("f-carbamazepine-syrup").dosing]) {
    assert.equal(rows.length, 4);
    assert.deepEqual(rows.slice(1).map((r) => [r.min, r.max, r.minAgeMonths, r.maxDailyDose_num]),
      [[20, 30, 72, 1000], [800, 1000, 156, 1000], [800, 1200, 192, 1200]]);
  }
  assert.equal(out(calculateDose(get("fx-carbamazepine").doses[1], 30, 96)), "600 – 900 mg/day");
  assert.equal(out(calculateDose(get("fx-carbamazepine").doses[2], 60, 168)), "800 – 1000 mg/day");
  assert.equal(out(calculateDose(get("fx-carbamazepine").doses[3], 60, 204)), "800 – 1200 mg/day");
  // Lamotrigine maintenance regimens both surfaces.
  for (const rows of [get("fx-lamotrigine").doses, fget("f-lamotrigine-syrup").dosing]) {
    assert.equal(rows.length, 6);
    assert.deepEqual(rows.slice(1).map((r) => [r.min, r.max, r.minAgeMonths, r.maxDailyDose_num]),
      [[5, 15, 24, 400], [1, 5, 24, 200], [225, 375, 156, 375], [300, 500, 156, 500], [100, 400, 156, 400]]);
  }
  assert.equal(out(calculateDose(get("fx-lamotrigine").doses[1], 20, 72)), "100 – 300 mg/day");
  assert.equal(out(calculateDose(get("fx-lamotrigine").doses[2], 20, 72)), "20 – 100 mg/day");
  assert.equal(out(calculateDose(get("fx-lamotrigine").doses[3], 60, 180)), "225 – 375 mg/day");
});

test("30A Minor 3: KCl gate, study potassium, furosemide, spironolactone", () => {
  const k = get("potassium-chloride").doses[0];
  assert.equal(k.minAgeMonths, 1); // aligned with formulary mirror
  assert.match(k.label, /1 mo and over.*neonatal use is specialist and not calculated/);
  assert.equal(calculateDose(k, 3, 0.5).dose, "—"); // was 1.5-3 neonatal
  assert.equal(out(calculateDose(k, 10, 24)), "5 – 10 mEq/dose");
  const study = readFileSync(join(appDir, "constants/studyTopics.ts"), "utf8");
  assert.match(study, /conservative app limits for routine correction — NOT the Harriet Lane severe-hypokalaemia maxima/);
  assert.match(study, /severe-hypokalaemia regimen \(Harriet Lane 24e p\.1177\) is 0\.5-1 mEq\/kg\/dose/);
  assert.match(study, /central 150-200 mEq\/L/);
  for (const [r, calc] of [[get("furosemide").doses[1], calculateDose],
    [fget("f-furosemide-tab").dosing[0], calculateFormularyDose],
    [fget("f-furosemide-syrup").dosing[0], calculateFormularyDose]]) {
    assert.equal(r.value, 2);
    assert.match(r.label, /STARTING dose.*HL start 2 mg\/kg\/dose; HL range 1-6/);
    assert.match(out(calc(r, 10, 24)), /^20 mg/);
  }
  assert.match(get("fx-spironolactone").doses[0].label, /100 mg\/day cap is hypertension maximum/);
  assert.match(get("fx-spironolactone").doses[0].notes, /edema maximum is lesser of 4-6 mg\/kg\/day or 400 mg\/day, specialist-only/);
  for (const id of ["f-spironolactone-tab", "f-spironolactone-syrup"])
    assert.match(fget(id).dosing[0].label, /100 mg\/day cap is hypertension maximum, edema specialist/);
});

test("30A sample offset-217 harvest", () => {
  const cef = get("fx-cefepime").doses;
  assert.equal(cef[1].maxSingleDose_num, 2000);
  assert.equal(out(calculateDose(cef[1], 50, 120)), "2000 mg/dose"); // was 2500
  for (const [rows, calc] of [[get("fx-chloramphenicol").doses, calculateDose],
    [fget("f-chloramphenicol-ivInfusion").dosing, calculateFormularyDose]]) {
    assert.equal(rows.length, 5); // loop-31A meningitis row added
    assert.match(rows[1].label, /25 mg\/kg\/day band \(HL; 7 days or under/);
    assert.deepEqual([rows[2].value, rows[2].minWeightKg, rows[2].minWeightExclusive], [50, 2, true]);
    assert.equal(out(calc(rows[2], 3, 0.33)), "150 mg/day");
  }
  assert.equal(get("dicloxacillin").doses[0].maxDailyDose_num, 4000);
  assert.match(get("dicloxacillin").doses[0].notes, /BNF for Children\/product label; no Harriet Lane/);
  assert.equal(out(calculateDose(get("dicloxacillin").doses[0], 100, 180)), "2500 – 4000 mg/day");
  assert.equal(get("methyldopa").doses[0].maxDailyDose_num, 3000);
  assert.match(get("methyldopa").doses[0].notes, /BNF for Children\/product label; no Harriet Lane/);
  assert.equal(out(calculateDose(get("methyldopa").doses[0], 100, 180)), "1000 – 3000 mg/day");
  for (const rows of [get("fx-enoxaparin").doses, fget("f-enoxaparin-ivInfusion").dosing]) {
    assert.match(rows[2].label, /DVT treatment — 2 months to under 6 years \(HL; anti-Xa/);
    assert.match(rows[3].label, /DVT treatment — 6 years and older \(HL 6 yr to adult; anti-Xa/);
  }
  assert.equal(fget("f-promethazine-syrup").dosing[0].maxSingleDose_num, 25);
  assert.equal(out(calculateFormularyDose(fget("f-promethazine-syrup").dosing[0], 100, 180)), "25 mg/dose");
  assert.match(get("fx-gabapentin").doses[3].label, /starting dose \(HL\)/);
  assert.match(fget("f-morphine-sulfate-syrup").dosing[5].label, /NOT an oral syrup dose/);
  assert.equal(fget("f-racemic-epinephrine-neb").dosing[0].maxSingleDose_num, 0.5);
  assert.match(fget("f-streptomycin-sulfate-ivInfusion").dosing[0].label, /older 40-kg-and-under use not age-encoded/);
});
