/**
 * Loop-17A audit regression tests (2026-12-12) — reaudit-loop16-1
 * Wrong 3 (fluvoxamine QHS age-split, rizatriptan weight gate,
 * potassium chloride oral hypokalaemia cap), Misleading 5
 * (prochlorperazine weight bands, penicillin G aqueous
 * gestation/age bands, ceftolozane severe row + infusion,
 * census parser residuals, haloperidol PRN headline collapse),
 * Minor 7 (chlorpheniramine max, letermovir route/duration,
 * terbinafine duration/gate, psyllium frequency,
 * benzylpenicillin notes, ketamine single-dose wording,
 * reproducible cap counts), plus sample-50 offset-61 finds
 * (amlodipine BID, calcium citrate adult cap, carvedilol
 * 62.5 kg gate, cyproheptadine per-kg max, dexamethasone
 * cerebral-edema daily total, docusate age bands,
 * escitalopram max, fluconazole/metronidazole notes maxima,
 * penicillin V BID-TID, chlorpromazine PRN).
 * Run: TMPDIR=<writable> node --test tests/audit-loop17a.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-loop17-"));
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

test("17A census: exact stats, violations 0, counts, reproducible cap definitions", () => {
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
  console.log("Loop-17A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */, mapped: 1955 /* loop-36A +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */ /* loop-24A +8 */ /* loop-23A +16 */ /* loop-22A atomoxetine +2 calculable */, named: 119 /* loop-37A */, exceptionRows: 85 /* loop-34A quinidine +2 */ /* loop-31A oxcarbazepine +2 */ } /* loop-21A tetany +1 */ /* loop-20A splits +15, phosphorus exception +1 */ /* loop-19A splits +72 */ /* loop-18A splits +61, domperidone duplicate -1 named */);
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372 /* loop-19A +16 */ /* loop-18A +130 */);
  const nc = censusNonCalcRows(non);
  assert.deepEqual(nc.stats, { rows: 409 /* loop-34A +1 */ /* loop-30A glucagon x2 calculable */ /* loop-22A */, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* I 2026-12-20 */ /* loop-34A +2 */, /* loop-18A */
    populationNotEncodedInLabel: 12, unverifiedInLabel: 2 /* loop-34A -1 */,
    labelledInNotesOnly: 66 /* loop-30A */ /* loop-22A */ });
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */ /* loop-20A duplicate Senna removed */ /* loop-19A duplicate HCQ removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */ /* loop-24A +3 */ /* loop-23A +8 */ /* loop-21A tetany +1 */ /* loop-20A +7 */ /* loop-19A +31 */ /* loop-18A +31 */);
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */ /* loop-20A duplicate Senna removed */ /* loop-19A duplicate HCQ + pip-taz entries removed */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */ /* loop-24A +5 */ /* loop-23A +8 */ /* loop-20A +8 */ /* loop-19A +40 */ /* loop-18A +27 */);
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
  // Minor 7: cap counts with exact, reproducible definitions
  // (reaudit-loop16-1: the loop-16A "780" matched no definition).
  const noCap = (extra) => all.filter((r) =>
    r.maxSingleDose_num === undefined && r.maxDailyDose_num === undefined && extra(r)).length;
  assert.equal(all.length, 2074 /* 2026-12-20 G1+G2 */ /* loop-37A */ /* loop-24A */ /* loop-23A */ /* loop-22A */ /* loop-21A */ /* loop-20A */) /* loop-19A */; // loop-18A
  assert.equal(noCap(() => true), 659 /* 2026-12-22 duplicate rows -2 */ /* I chloramphenicol x2 */ /* 2026-12-20 splits, HL no-max rows */ /* 2026-12-20 dextrose 25 g caps x2 */ /* loop-37A */ /* loop-36A */ /* loop-24A */ /* loop-23A */ /* loop-22A */ /* loop-21A cap harvest */ /* loop-20A */ /* loop-18A */); // no maxSingle/maxDaily
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined), 638 /* loop-37A */ /* loop-37A */ /* loop-36A */ /* loop-24A */ /* loop-23A */ /* loop-22A */); // + adultMax
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined), 635 /* loop-37A */ /* loop-36A */ /* loop-24A */ /* loop-23A */ /* loop-22A */); // + cumulative
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose), 554 /* loop-37A */ /* loop-36A */ /* loop-23A */ /* loop-22A */); // + maxDose string
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose
    && r.maxDailyDosePerKg_num === undefined), 477 /* loop-37A */ /* loop-36A */ /* loop-23A */ /* loop-22A */); // + per-kg daily cap
  assert.equal(all.filter((r) => !r.frequency).length, 43 /* I VZIG x12 */ /* loop-24A */ /* loop-23A */ /* loop-22A */ /* loop-21A frequencies */ /* loop-20A */ /* loop-18A */); // frequency undefined
});

test("17A Wrong 1: fluvoxamine QHS age-split starting doses + maxima", () => {
  for (const rows of [get("fx-fluvoxamine").doses, fget("f-fluvoxamine-tablet").dosing]) {
    assert.equal(rows.length, 3);
    assert.deepEqual(rows.map((r) => [r.min, r.max, r.maxDailyDose_num]),
      [[12.5, 25, 200], [12.5, 25, 300], [25, 50, 300]]);
    for (const r of rows) assert.match(r.frequency, /Once nightly at bedtime \(QHS\)/);
    assert.deepEqual([rows[0].minAgeMonths, rows[0].maxAgeMonths], [96, 144]);
    assert.deepEqual([rows[2].minAgeMonths], [156]);
  }
  assert.equal(out(calculateDose(get("fx-fluvoxamine").doses[0], 25, 96)), "12.5 – 25 mg");
  assert.equal(out(calculateDose(get("fx-fluvoxamine").doses[2], 50, 156)), "25 – 50 mg");
});

test("17A Wrong 2: rizatriptan weight-gated single dose + propranolol rule", () => {
  for (const rows of [get("fx-rizatriptan-benzoate").doses,
                      fget("f-rizatriptan-benzoate-tablet").dosing]) {
    assert.equal(rows.length, 2);
    assert.deepEqual([rows[0].value, rows[0].maxWeightKg, rows[0].maxWeightExclusive], [5, 40, true]);
    assert.deepEqual([rows[1].value, rows[1].minWeightKg], [10, 40]);
    for (const r of rows) assert.match(r.frequency, /Single dose x 1/);
    assert.match(rows[0].notes, /propranolol: DO NOT USE under 40 kg/i);
    assert.match(rows[1].notes, /propranolol: 5 mg/i);
  }
  const calc = get("fx-rizatriptan-benzoate").doses;
  assert.equal(out(calculateDose(calc[0], 20, 72)), "5 mg");
  assert.match(out(calculateDose(calc[0], 50, 72)), /—/);
  assert.equal(out(calculateDose(calc[1], 50, 72)), "10 mg");
  assert.match(out(calculateDose(calc[1], 20, 72)), /—/);
});

test("17A Wrong 3: potassium chloride oral hypokalaemia, adult-capped, not maintenance/IV", () => {
  const row = get("potassium-chloride").doses[1];
  assert.equal(row.route, "Oral");
  assert.match(row.label, /oral mild\/moderate hypokalaemia/);
  assert.match(row.label, /NOT maintenance fluids, NOT IV/);
  assert.deepEqual([row.maxSingleDose_num, row.maxDailyDose_num], [25, 100]);
  assert.equal(out(calculateDose(row, 70, 180)), "70 – 100 mEq/day");
  assert.equal(out(calculateDose(row, 10, 60)), "10 – 40 mEq/day");
});

test("17A Misleading 1: prochlorperazine HL weight bands", () => {
  for (const rows of [get("fx-prochlorperazine").doses, fget("f-prochlorperazine-tablet").dosing]) {
    assert.equal(rows.length, 9); // loop-33A psychosis/migraine rows appended
    assert.deepEqual(rows.slice(2, 6).map((r) => r.maxDailyDose_num), [7.5, 10, 15, 40]);
    assert.deepEqual([rows[2].minWeightKg, rows[2].maxWeightKg], [9, 13]);
    assert.deepEqual([rows[5].min, rows[5].max, rows[5].minWeightKg], [5, 10, 39]);
  }
  const calc = get("fx-prochlorperazine").doses;
  assert.equal(out(calculateDose(calc[2], 10, 60)), "2.5 mg");
  assert.equal(out(calculateDose(calc[5], 70, 180)), "5 – 10 mg");
  assert.match(out(calculateDose(calc[2], 70, 180)), /—/);
});

test("17A Misleading 2: penicillin G aqueous gestation/age bands", () => {
  for (const rows of [get("fx-penicillin-g-preparations-aqueous-potassium-and-sodium").doses,
                      fget("f-penicillin-g-preparations-aqueous-potassium-and-sodium-ivInfusion").dosing]) {
    assert.equal(rows.length, 9);
    assert.deepEqual([rows[0].min, rows[0].max], [100000, 200000]); // ≤34 wk, ≤7 d
    assert.equal(rows[5].value, 400000); // >34 wk, 8-28 d meningitis Q6
    assert.match(rows[5].frequency, /every 6 hours/);
    assert.equal(rows[7].value, 500000); // GBS meningitis 8-28 d
    assert.deepEqual([rows[8].min, rows[8].max, rows[8].minAgeMonths], [100000, 400000, 1]);
  }
  const calc = get("fx-penicillin-g-preparations-aqueous-potassium-and-sodium").doses;
  assert.equal(out(calculateDose(calc[5], 3, 0.5)), "1200000 units/day");
  assert.equal(out(calculateDose(calc[8], 20, 60)), "2000000 – 8000000 units/day");
});

test("17A Misleading 3: ceftolozane severe row, adolescent label, infusion/duration", () => {
  for (const rows of [get("fx-ceftolozane-with-tazobactam").doses,
                      fget("f-ceftolozane-with-tazobactam-ivInfusion").dosing]) {
    assert.equal(rows.length, 2);
    assert.match(rows[0].label, /neonate\/infant\/child\/adolescent/);
    assert.deepEqual([rows[1].value, rows[1].maxSingleDose_num], [40, 2000]);
    assert.match(rows[0].notes, /(Infuse each|Give every) dose over 1 hr[;.]? ?\(?a? ?3[- ]hr( infusion)? is an option/);
    assert.match(rows[0].notes, /5-14 days intra-abdominal, 7-14 days UTI/);
  }
  assert.equal(out(calculateDose(get("fx-ceftolozane-with-tazobactam").doses[1], 70, 180)), "2000 mg/dose");
});

test("17A Misleading 4: parser residuals", () => {
  const lo = (s) => declaredLowerInfo(s)?.value ?? null;
  const hi = (s) => declaredUpperBound(s);
  assert.equal(lo("no older than 12 years"), null); // upper, not lower
  assert.equal(hi("no older than 12 years"), 156);
  assert.deepEqual([lo("between 6 months and 2 years"), hi("between 6 months and 2 years")], [6, 36]);
  assert.equal(hi("12 years or younger"), 156);
  assert.equal(lo("6 months old and older"), 6);
  assert.equal(lo("6-month-old and older"), 6);
  assert.equal(lo("not younger than 6 months"), 6);
  assert.equal(lo("over 12 years old"), 156); // loop-13A convention kept
});

test("17A Misleading 5: haloperidol PRN headline no longer collapses", () => {
  const calc = get("fx-haloperidol").doses[4];
  const form = fget("f-haloperidol-syrup").dosing[4];
  assert.equal(out(calculateDose(calc, 35, 180)), "2 – 5 mg/dose");
  assert.equal(out(calculateFormularyDose(form, 35, 180)), "2 – 5 mg/dose");
  assert.match(calculateDose(calc, 35, 180).adultMaxLabel, /Interval-dependent daily maximum 6 mg\/day/);
});

test("17A Minor 1-6: chlorpheniramine/letermovir/terbinafine/psyllium/benzylpenicillin/ketamine", () => {
  for (const rows of [get("fx-chlorpheniramine-maleate").doses,
                      fget("f-chlorpheniramine-maleate-syrup").dosing])
    assert.equal(rows.find((r) => r.minAgeMonths === 144).maxDailyDose_num, 24);
  for (const rows of [get("fx-letermovir").doses, fget("f-letermovir-tablet").dosing]) {
    assert.equal(rows[0].route, "IV/PO");
    assert.match(rows[0].notes, /day 0-28 post-transplant, continue through day 100/);
    assert.match(rows[0].notes, /Kidney-transplant prophylaxis.*12 yr and over and 40 kg and over/);
    assert.match(rows[0].notes, /50% with cyclosporine/);
  }
  for (const rows of [get("fx-terbinafine").doses, fget("f-terbinafine-syrup").dosing]) {
    assert.equal(rows[1].minAgeExclusive, undefined); // mirrors agree at 24 mo
    assert.match(rows[0].frequency, /4-6 weeks \(Trichophyton\) or 8-12 weeks \(Microsporum\)/);
  }
  for (const rows of [get("fx-psyllium").doses, fget("f-psyllium-syrup").dosing])
    for (const r of rows) assert.equal(r.frequency, "Once daily to three times daily");
  assert.doesNotMatch(get("fx-benzylpenicillin-iv").doses[0].notes, /150000–400000/);
  assert.match(get("fx-benzylpenicillin-iv").doses[0].notes, /100000–400000/);
  const ket = get("ketamine-rsi").doses[0];
  assert.match(ket.frequency, /Single IV dose/);
  assert.match(ket.notes, /procedural-sedation dosing is lower \(IV 0\.5-1 mg\/kg, max 150 mg\/dose\)/);
  assert.match(fget("f-ketamine-iv").dosing[0].frequency, /Single IV dose/);
});

test("17A sample offset-61: amlodipine/calcium/carvedilol/cyproheptadine/dexamethasone", () => {
  for (const rows of [get("fx-amlodipine").doses, fget("f-amlodipine-tab").dosing])
    assert.equal(rows[0].frequency, "Once daily to twice daily");
  assert.equal(get("fx-calcium-citrate").doses[1].maxDailyDose_num, 2000);
  assert.equal(out(calculateDose(get("fx-calcium-citrate").doses[1], 70, 180)), "500 mg/dose");
  assert.equal(fget("f-calcium-citrate-tablet").dosing[1].maxDailyDose_num, 2000);
  assert.deepEqual([get("fx-carvedilol").doses[0].maxWeightKg,
    get("fx-carvedilol").doses[0].maxWeightExclusive], [62.5, true]);
  assert.equal(get("fx-cyproheptadine").doses[2].maxDailyDosePerKg_num, 0.5 /* loop-18A age bands; 0.5 mg/kg/day cap on 15 yr+ row */);
  const dex = get("dexamethasone").doses;
  assert.deepEqual([dex[3].min, dex[3].max, dex[3].unit, dex[3].maxDailyDose_num],
    [1, 2, "mg/kg/day", 16]);
  assert.match(dex[3].notes, /loading 1-2 mg\/kg\/dose/);
  assert.equal(dex[2].value, 0.5); // HL airway edema
});

test("17A sample offset-61: docusate/escitalopram/fluconazole/metronidazole/penV/chlorpromazine", () => {
  for (const rows of [get("fx-docusate").doses, fget("f-docusate-syrup").dosing]) {
    assert.equal(rows.length, 4);
    assert.deepEqual(rows.map((r) => [r.min, r.max]),
      [[10, 40], [20, 60], [40, 150], [50, 400]]);
  }
  for (const rows of [get("fx-escitalopram").doses, fget("f-escitalopram-syrup").dosing]) {
    assert.equal(rows[0].maxDailyDose_num, 20);
    assert.match(rows[0].notes, /after 3 weeks may increase to 20 mg/);
  }
  assert.match(fget("f-fluconazole-tab").dosing[0].notes, /maximum 400 mg\/dose/); // loop-23A indication split
  assert.match(fget("f-fluconazole-tab").dosing[2].notes, /maximum 800 mg\/dose/); // loop-23A indication split
  assert.doesNotMatch(fget("f-metronidazole-tab").dosing[0].notes, /15–35 mg\/kg\/day/);
  for (const rows of [get("fx-penicillin-v-potassium").doses,
                      fget("f-penicillin-v-potassium-syrup").dosing])
    assert.match(rows.find((r) => r.value === 500).frequency, /Twice to three times daily/);
  const cpz = get("fx-chlorpromazine").doses[8]; // loop-18A age+weight quadrants
  assert.match(cpz.frequency, /PRN/);
  assert.equal(out(calculateDose(cpz, 70, 180)), "35 – 70 mg/dose");
});
