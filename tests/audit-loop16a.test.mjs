/**
 * Loop-16A audit regression tests (2026-12-12) — reaudit-loop15-1
 * Wrong 1 (magnesium oxide hypomagnesaemia adult cap),
 * Misleading 4 (haloperidol weight-split daily maxima + child IM
 * row; diphenhydramine sleep-aid vs adult allergy split;
 * pentobarbital barbiturate-coma correction; census parser
 * residuals), Minor 5 (lisdexamfetamine QAM/max, ursodiol
 * BID/TID division, physostigmine cumulative max + rate,
 * atenolol notes, rifaximin/isotretinoin durations), plus
 * sample-50 offset-49 finds (amantadine OR-rule maxima,
 * calcitriol indication, cefiderocol under-18 gate,
 * ceftazidime-avibactam exact bands + older rows, cortisone
 * adult ceiling, desmopressin DI/haemophilia rows, erythromycin
 * neonatal >7-day gate, ganciclovir maintenance, hydroxychloro-
 * quine notes, indomethacin SR/QID, loperamide HL age bands,
 * mannitol infusion time, methylene blue frequency, PEG
 * duration, probenecid indication, pseudoephedrine maxima).
 * Run: TMPDIR=<writable> node --test tests/audit-loop16a.test.mjs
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
  declaredLowerInfo, declaredUpperBound,
} from "./hl-census.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-loop16-"));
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

test("16A census: exact stats, violations 0, counts", () => {
  const rows = [], non = [];
  for (const [ds, arr, key] of [["calc", DRUGS, "doses"], ["form", FORMULARY_DRUGS, "dosing"]])
    for (const d of arr) d[key].forEach((r, i) => {
      if (r.calculable === false) {
        non.push({ ds, id: d.id, index: i, label: r.label, frequency: r.frequency, notes: r.notes });
        return;
      }
      rows.push({ ds, id: d.id, index: i, name: d.name, reference: d.reference, label: r.label,
        gate: r.minAgeMonths ?? 0, exclusive: !!r.minAgeExclusive,
        maxAge: r.maxAgeMonths, maxExclusive: !!r.maxAgeExclusive });
    });
  const { stats, violations } = censusRows(rows, bands);
  console.log("Loop-16A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */, mapped: 1955 /* loop-36A +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */ /* loop-24A +8 */ /* loop-23A +16 */ /* loop-22A atomoxetine +2 calculable */, named: 119 /* loop-37A */, exceptionRows: 85 /* loop-34A quinidine +2 */ /* loop-31A oxcarbazepine +2 */ } /* loop-21A tetany +1 */ /* loop-20A */ /* loop-19A splits +72 */ /* loop-18A splits +61, domperidone duplicate -1 named */ /* loop-17A splits +30 */);
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372 /* loop-19A +16 */ /* loop-18A +130 */ /* loop-17A +48 */);
  const nc = censusNonCalcRows(non);
  assert.deepEqual(nc.stats, { rows: 409 /* loop-34A +1 */ /* loop-30A glucagon x2 calculable */ /* loop-22A */, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* I 2026-12-20 */ /* loop-34A +2 */, /* loop-18A */ /* loop-17A */
    populationNotEncodedInLabel: 12 /* loop-17A */, unverifiedInLabel: 2 /* loop-34A -1 */,
    labelledInNotesOnly: 66 /* loop-30A */ /* loop-22A */ });
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */ /* loop-24A +3 */ /* loop-23A +8 */ /* loop-21A tetany +1 */ /* loop-20A */ /* loop-19A +31 */ /* loop-18A +31 */ /* loop-17A +13 */);
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ + pip-taz entries removed */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */ /* loop-24A +5 */ /* loop-23A +8 */ /* loop-20A */ /* loop-19A +40 */ /* loop-18A +27 */ /* loop-17A +13 */);
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
});

test("16A Wrong 1: magnesium oxide hypomagnesaemia capped at adult 2000 mg/day", () => {
  const calc = get("fx-magnesium-oxide").doses;
  assert.match(calc[1].label, /hypomagnesaemia/);
  assert.doesNotMatch(calc[1].label, /laxative/);
  assert.deepEqual([calc[1].maxSingleDose_num, calc[1].maxDailyDose_num], [500, 2000]);
  assert.equal(out(calculateDose(calc[1], 70, 180)), "500 mg/dose");
  assert.equal(calc[0].maxDailyDose_num, 800);
  const form = fget("f-magnesium-oxide-tablet").dosing;
  assert.equal(form[1].maxDailyDose_num, 2000);
  assert.equal(out(calculateFormularyDose(form[1], 70, 180)), "2000 mg/day");
  assert.equal(form[0].maxDailyDose_num, 800);
});

test("16A Misleading 1: haloperidol weight-split maxima + child IM row", () => {
  for (const rows of [get("fx-haloperidol").doses, fget("f-haloperidol-syrup").dosing]) {
    assert.equal(rows.length, 8);
    // child 3-12 IM acute agitation, weight-split daily maxima
    assert.deepEqual([rows[2].min, rows[2].max, rows[2].maxDailyDose_num, rows[2].maxWeightKg], [0.5, 2, 6, 40]);
    assert.deepEqual([rows[3].min, rows[3].max, rows[3].maxDailyDose_num, rows[3].minWeightKg], [0.5, 2, 15, 40]);
    assert.match(rows[2].frequency, /every 20-30 min/);
    // over-12 oral: <=40 kg headline capped at 6, >40 kg 1-15
    assert.deepEqual([rows[6].min, rows[6].max, rows[6].maxDailyDose_num], [1, 6, 6]);
    assert.deepEqual([rows[7].min, rows[7].max, rows[7].maxDailyDose_num], [1, 15, 15]);
  }
  const calc = get("fx-haloperidol").doses;
  assert.equal(out(calculateDose(calc[6], 35, 180)), "1 – 6 mg/dose");
  assert.equal(out(calculateDose(calc[7], 50, 180)), "1 – 15 mg/dose");
  assert.match(out(calculateDose(calc[6], 50, 180)), /—/);
  assert.equal(out(calculateDose(calc[2], 35, 96)), "0.5 – 2 mg/dose");
});

test("16A Misleading 2: diphenhydramine sleep-aid vs adult allergy split", () => {
  for (const rows of [get("fx-diphenhydramine").doses, fget("f-diphenhydramine-syrup").dosing]) {
    assert.equal(rows.length, 3);
    assert.match(rows[0].label, /Child over 1 mo/);
    assert.match(rows[1].label, /Sleep aid — age 12 yr and over/);
    assert.match(rows[1].frequency, /Single dose 30 min before bedtime/);
    assert.deepEqual([rows[1].maxSingleDose_num, rows[1].maxDailyDose_num], [50, 50]);
    assert.match(rows[2].label, /Severe allergy\/dystonia — adult/);
    assert.deepEqual([rows[2].minAgeMonths, rows[2].maxDailyDose_num], [216, 400]);
    assert.match(rows[2].frequency, /Every 4-8 hours/);
  }
});

test("16A Misleading 3: pentobarbital barbiturate coma load/maintenance", () => {
  const rows = get("pentobarbital").doses;
  assert.deepEqual([rows[0].min, rows[0].max], [10, 15]);
  assert.match(rows[0].label, /Barbiturate coma LOAD/);
  assert.deepEqual([rows[1].min, rows[1].max, rows[1].unit], [0.5, 5, "mg/kg/hr"]);
  assert.match(rows[0].notes, /raised-ICP bolus.*1-3 mg\/kg per dose, capped at 100 mg/);
  assert.match(rows[0].notes, /hypnotic.*child IM 2-6 mg\/kg, max 100 mg/);
  assert.equal(out(calculateDose(rows[0], 20, 96)), "200 – 300 mg");
  assert.equal(out(calculateDose(rows[1], 20, 96)), "10 – 100 mg/hr");
});

test("16A Misleading 4: parser residuals", () => {
  const lo = (s) => declaredLowerInfo(s)?.value ?? null;
  const hi = (s) => declaredUpperBound(s);
  assert.equal(lo("over 12 years old"), 156); // loop-13A convention, documented
  assert.equal(lo("6 years old and older"), 72);
  assert.equal(lo("6-year-old and older"), 72);
  assert.equal(lo("12 years of age and older"), 144);
  assert.equal(hi("less than 2 years"), 24);
  assert.equal(hi("younger than 2 years"), 24);
  assert.deepEqual([lo("between 2 and 6 years"), hi("between 2 and 6 years")], [24, 84]);
  assert.equal(lo("elderly dose"), 216);
  assert.deepEqual([lo("preschool children"), hi("preschool children")], [36, 72]);
  assert.deepEqual([lo("pre-school children"), hi("pre-school children")], [36, 72]);
  assert.deepEqual([lo("school-age children"), hi("school-age children")], [72, 156]); // loop-18A HL school-age 6-12 yr
  assert.equal(lo("infant/preschool"), 1); // younger population wins
  assert.equal(lo("child over 40 kg"), 12); // weight is not an age bound
});

test("16A Minor 1-5: lisdexamfetamine/ursodiol/physostigmine/atenolol/durations", () => {
  for (const rows of [get("fx-lisdexamfetamine").doses, fget("f-lisdexamfetamine-tablet").dosing]) {
    assert.match(rows[0].frequency, /Once daily in the morning/);
    assert.deepEqual([rows[0].maxSingleDose_num, rows[0].maxDailyDose_num], [70, 70]);
    assert.match(rows[0].notes, /GFR 15 to under 30.*50 mg\/day/);
  }
  const urso = get("fx-ursodiol").doses;
  assert.deepEqual([urso[0].min, urso[0].max], [5, 10]); // BID half
  assert.deepEqual([urso[1].min, urso[1].max], [3.333, 6.666]); // TID third
  assert.match(urso[1].label, /TID division/);
  assert.match(fget("f-ursodiol-syrup").dosing[0].frequency, /Divided BID-TID/);
  for (const rows of [get("fx-physostigmine-salicylate").doses, fget("f-physostigmine-salicylate-syrup").dosing]) {
    assert.equal(rows[0].maxCumulativeDose_num, 2);
    assert.match(rows[0].frequency, /maximum total of 2 mg/);
    assert.match(rows[0].notes, /no more than 0\.5 mg\/min/);
    assert.match(rows[0].notes, /Atropine must always be available/);
  }
  assert.doesNotMatch(fget("f-atenolol-tab").dosing[0].notes, /Start at 0\.5 mg\/kg\/day/);
  assert.equal(fget("f-atenolol-tab").dosing[0].maxDailyDose_num, 100);
  assert.doesNotMatch(get("fx-atenolol").doses[0].notes, /DAILY TOTAL, not a single dose/);
  for (const rows of [get("fx-rifaximin").doses, fget("f-rifaximin-syrup").dosing]) {
    assert.match(rows[0].frequency, /x 7-14 days/);
    assert.match(rows[1].frequency, /x 7-14 days/);
  }
  assert.match(get("fx-isotretinoin").doses[0].frequency, /x 15-20 weeks/);
  assert.match(get("fx-isotretinoin").doses[0].notes, /NOT substitutable|not substitutable/);
});

test("16A sample offset-49: amantadine OR-rule maxima partition", () => {
  for (const rows of [get("fx-amantadine-hydrochloride").doses,
                      fget("f-amantadine-hydrochloride-syrup").dosing]) {
    assert.match(rows[0].label, /6 to under 10 yr and under 40 kg/);
    assert.equal(rows[0].maxDailyDose_num, 150);
    assert.match(rows[1].label, /10 to under 16 yr, any weight/);
    assert.equal(rows[1].maxDailyDose_num, 200);
    assert.equal(rows[1].minWeightKg, undefined);
    assert.match(rows[4].label, /6 to under 10 yr and 40 kg and over/);
    assert.equal(rows[4].maxDailyDose_num, 200);
  }
  const calc = get("fx-amantadine-hydrochloride").doses;
  assert.equal(out(calculateDose(calc[1], 35, 144)), "70 – 100 mg/dose"); // <40 kg but >=10 yr: 200/day
  assert.equal(out(calculateDose(calc[4], 45, 96)), "90 – 100 mg/dose"); // >=40 kg but <10 yr: 200/day
});

test("16A sample offset-49: cefiderocol/ceftazidime-avibactam/desmopressin/erythromycin", () => {
  for (const rows of [get("fx-cefiderocol").doses, fget("f-cefiderocol-ivInfusion").dosing]) {
    const fixed = rows.find((r) => r.value === 2);
    assert.deepEqual([fixed.maxAgeMonths, fixed.maxAgeExclusive], [216, true]);
    assert.match(fixed.frequency, /infuse over 3 hours/);
  }
  for (const rows of [get("fx-ceftazidime-with-avibactam").doses,
                      fget("f-ceftazidime-with-avibactam-ivInfusion").dosing]) {
    assert.equal(rows.length, 4);
    assert.deepEqual(rows.map((r) => r.value), [20, 30, 40, 50]);
    assert.deepEqual([rows[2].minAgeMonths, rows[2].maxAgeMonths], [3, 6]);
    assert.equal(rows[3].maxSingleDose_num, 2000);
  }
  assert.equal(out(calculateDose(get("fx-ceftazidime-with-avibactam").doses[3], 20, 72)), "1000 mg/dose");
  for (const rows of [get("fx-desmopressin").doses, fget("f-desmopressin-acetate-tablet").dosing]) {
    const di = rows.find((r) => /under 12 yr, diabetes insipidus/.test(r.label));
    assert.equal(di.minAgeMonths, undefined); // no invented 3 mo floor
    assert.match(di.frequency, /once daily-BID/);
    const adult = rows.find((r) => /12 yr and over\/adult, diabetes insipidus/.test(r.label));
    assert.deepEqual([adult.min, adult.max], [2, 4]);
    const haem = rows.find((r) => /haemophilia A/.test(r.label));
    assert.deepEqual([haem.value, haem.minAgeMonths, haem.maxSingleDose_num], [0.3, 3, 20]);
  }
  for (const rows of [get("fx-erythromycin-preparations").doses,
                      fget("f-erythromycin-preparations-syrup").dosing]) {
    const neo = rows.find((r) => /over 7 days/.test(r.label));
    assert.deepEqual([neo.minAgeMonths, neo.minAgeExclusive, neo.maxDailyDose_num], [0.233, true, undefined]);
  }
});

test("16A sample offset-49: loperamide/pseudoephedrine/indomethacin/ganciclovir", () => {
  for (const rows of [get("fx-loperamide").doses, fget("f-loperamide-syrup").dosing]) {
    assert.match(rows[0].frequency, /Three times daily on the first day/);
    assert.deepEqual([rows[0].maxDailyDose_num, rows[1].maxDailyDose_num, rows[2].maxDailyDose_num], [3, 4, 6]);
    const teen = rows.find((r) => /12 to under 18 yr/.test(r.label));
    assert.equal(teen.maxDailyDose_num, 8);
    const adult = rows.find((r) => /Adult 18 yr and over/.test(r.label));
    assert.equal(adult.maxDailyDose_num, 16);
  }
  for (const rows of [get("fx-pseudoephedrine").doses, fget("f-pseudoephedrine-tablet").dosing]) {
    assert.deepEqual(rows.slice(0, 3).map((r) => r.maxDailyDose_num), [240, 60, 120]);
    assert.match(rows[2].label, /Age 6-12 yr/);
  }
  for (const rows of [get("fx-indomethacin").doses, fget("f-indomethacin-syrup").dosing]) {
    const sr = rows.find((r) => /Sustained-release/.test(r.label));
    assert.match(sr.frequency, /may increase to twice daily \(max 150 mg\/day\)/);
    assert.equal(sr.maxDailyDose_num, 150);
  }
  assert.ok(get("fx-indomethacin").doses.some((r) => /QID division/.test(r.label)));
  for (const rows of [get("fx-ganciclovir").doses, fget("f-ganciclovir-syrup").dosing]) {
    assert.ok(rows.some((r) => /CMV maintenance/.test(r.label) && r.value === 5));
    assert.match(rows[0].notes, /(whole course lasts 6 months|6 months in all)/);
  }
});

test("16A sample offset-49: calcitriol/cortisone/HCQ/mannitol/methylene/PEG/probenecid", () => {
  assert.match(get("fx-calcitriol").doses[0].label, /Hypoparathyroidism initial dose/);
  assert.match(get("fx-calcitriol").doses[0].notes, /increase by 0\.25 mcg\/day at 2-4 week/);
  for (const rows of [get("fx-cortisone-acetate").doses, fget("f-cortisone-acetate-tablet").dosing])
    assert.equal(rows[0].maxDailyDose_num, 300);
  assert.doesNotMatch(fget("f-hydroxychloroquine-sulfate-syrup").dosing[2] /* loop-19A duplicate tab entry removed */.notes, /max 400 mg\/day/);
  for (const rows of [get("fx-mannitol-iv").doses, fget("f-mannitol-iv").dosing]) {
    assert.match(rows[0].route, /over 20-30 min/);
    assert.match(rows[0].frequency, /May repeat if needed/);
  }
  for (const rows of [get("fx-methylene-blue").doses, fget("f-methylene-blue-ivInfusion").dosing]) {
    assert.match(rows[0].frequency, /repeat after 30-60 min if required/);
    assert.match(rows[0].notes, /G6PD/);
  }
  assert.match(get("fx-probenecid").doses[0].label, /Penicillin-adjuvant loading/);
  assert.match(get("simvastatin").doses[0].label, /10 to under 18 yr/);
  assert.equal(get("simvastatin").doses[0].maxDailyDose_num, 40);
  assert.match(get("sugammadex").doses[0].frequency, /Single IV dose over 10 seconds/);
  assert.match(get("carbimazole").doses[0].label, /starting dose/);
});
