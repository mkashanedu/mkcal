/**
 * Loop-32A drugs regression tests (2026-12-12) — reaudit-loop31-1
 * Misleading 1-2 (loperamide gate mirror, erythromycin prokinetic),
 * Minor 1-3 (label/completeness/cap), sample-50 offset-241 harvest.
 * Run: TMPDIR=<writable> node --test tests/loop32a-drugs.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop32a-"));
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

test("32A census: exact stats, violations 0, counts, caps, frequency", () => {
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
  console.log("Loop-32A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  // Net +67 calculable mapped (erythromycin prokinetic +3,
  // levalbuterol HL fixed +8, ipratropium nonacute/nasal/inhaler
  // +18, famciclovir +12, cefprozil +7 new +1 non-calc converted,
  // cannabidiol titration/hepatic +10, pralidoxime IM/infusion
  // +6, racemic epinephrine >=4 yr +2);
  // exceptionRows +14 (famciclovir weight-band rows x12,
  // cefprozil UTI 2-24 mo x2).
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
  assert.equal(all.filter((r) => !r.frequency).length, 43 /* I VZIG x12 */); // was 63 (dextrose)
  assert.equal(all.filter((r) => r.min !== undefined && r.max !== undefined
    && r.min > r.max).length, 0);
});

test("32A Misleading 1: loperamide calculator gate mirrors formulary (24 mo)", () => {
  const calc = get("fx-loperamide").doses[5];
  const form = fget("f-loperamide-syrup").dosing[5];
  for (const r of [calc, form]) {
    assert.equal(r.minAgeMonths, 24);
    assert.match(r.label, /chronic diarrhoea.*avoid under 2 yr/);
    assert.match(r.frequency, /Two to three times daily \(BID-TID\)/);
    assert.equal(r.unit, "mg/kg/day");
  }
  // 18 mo toddler no longer calculates (was 0.4-1.2 mg/dose).
  assert.equal(out(calculateDose(calc, 10, 18)), "—");
  assert.equal(out(calculateDose(calc, 10, 36)), "0.8 – 2.4 mg/day");
  assert.equal(out(calculateFormularyDose(form, 10, 36)), "0.8 – 2.4 mg/day");
  assert.equal(out(calculateDose(calc, 50, 120)), "4 – 6 mg/day"); // 2 mg/dose cap via BID-TID
});

test("32A Misleading 2: erythromycin HL prokinetic row, false denial removed", () => {
  for (const [rows, calc] of [[get("fx-erythromycin").doses, calculateDose],
    [fget("f-erythromycin-tab").dosing, calculateFormularyDose],
    [fget("f-erythromycin-syrup").dosing, calculateFormularyDose]]) {
    assert.equal(rows.length, 3);
    for (const r of rows) assert.doesNotMatch(r.notes ?? "", /not an HL monograph figure/);
    assert.match(rows[2].label, /prokinetic agent divided TID-QID \(HL/);
    assert.deepEqual([rows[2].min, rows[2].max, rows[2].minAgeMonths], [10, 20, 1]);
    assert.equal(out(calc(rows[2], 20, 60)), "200 – 400 mg/day");
  }
});

test("32A Minor 1: label/source/notes residuals", () => {
  for (const rows of [get("fx-ganciclovir").doses, fget("f-ganciclovir-syrup").dosing]) {
    for (const r of rows) assert.doesNotMatch(r.notes ?? "", /p\.1006/);
    assert.match(rows[0].label, /Congenital CMV IV.*NOT an oral syrup dose/);
    assert.match(rows[2].label, /Induction IV.*NOT an oral syrup dose/);
    assert.match(rows[0].notes, /p\.1017/);
  }
  assert.match(fget("f-ganciclovir-syrup").dosing[1].label, /NOT an oral syrup dose/);
  for (const rows of [get("fx-levalbuterol").doses, fget("f-levalbuterol-neb").dosing]) {
    assert.match(rows[0].label, /NAEPP EPR-3|UNVERIFIED per-kg figure/); // G1 calculator sourced to NAEPP EPR-3
    assert.equal(rows.length, 5);
  }
  assert.equal(out(calculateDose(get("fx-levalbuterol").doses[1], 15, 36)), "0.31 – 1.25 mg/dose");
  assert.equal(out(calculateDose(get("fx-levalbuterol").doses[2], 25, 96)), "0.31 – 0.63 mg/dose");
  assert.match(get("ipratropium").doses[1].label, /age 12 yr and over \(HL\)/);
  assert.match(fget("f-ipratropium-neb").dosing[1].label, /age 12 yr and over \(HL\)/);
  for (const rows of [get("fx-quinidine").doses, fget("f-quinidine-inotrope").dosing]) {
    assert.match(rows[1].label, /MALARIA IV quinidine gluconate/);
    assert.match(rows[1].notes, /CDC Malaria Hotline/);
    assert.match(rows[0].label, /antiarrhythmic/);
  }
  const morph = fget("f-morphine-sulfate-syrup").dosing;
  for (const i of [0, 1, 3, 4, 5, 6]) assert.match(morph[i].label, /NOT an oral syrup dose/);
  for (const r of get("dextrose").doses) {
    assert.match(r.frequency, /Single IV(\/IO)? bolus/);
    assert.match(r.label, /\(HL/); // K3: J7 HL D10/D25 weight bands replaced WHO row
  }
});

test("32A Minor 2: completeness rows", () => {
  for (const rows of [get("fx-famciclovir").doses, fget("f-famciclovir-tablet").dosing]) {
    assert.equal(rows.length, 7);
    assert.deepEqual(rows.map((r) => r.maxSingleDose_num), [500, 250, 500, 1000, 125, 250, 1500]);
    assert.match(rows[6].notes, /efficacy not established.*12 to under 18/);
  }
  assert.equal(out(calculateDose(get("fx-famciclovir").doses[6], 50, 180)), "1500 mg/dose");
  const cef = get("fx-cefprozil").doses;
  assert.equal(cef.length, 8);
  assert.match(cef[0].label, /otitis media/);
  assert.equal(out(calculateDose(cef[0], 20, 72)), "600 mg/day");
  assert.equal(out(calculateDose(cef[4], 20, 72)), "300 mg/day"); // pharyngitis 15/day
  assert.equal(out(calculateDose(cef[5], 50, 180)), "250 – 500 mg/dose"); // sinusitis >12
  assert.equal(out(calculateDose(cef[7], 10, 12)), "300 mg/day"); // UTI 2-24 mo
  assert.equal(fget("f-cefprozil-syrup").dosing.length, 8);
  assert.doesNotMatch(cef[2].label, /pharyngitis 15 mg\/kg\/day is the low end/);
  for (const rows of [get("ipratropium").doses, fget("f-ipratropium-neb").dosing]) {
    assert.equal(rows.length, 12); // loop-33A nasal split
    assert.match(rows[2].label, /nonacute nebulised \(HL infant/);
    assert.match(rows[7].label, /nasal spray 0\.03%/);
  }
  assert.equal(out(calculateDose(get("ipratropium").doses[2], 10, 6)), "125 – 250 mcg/dose");
  for (const rows of [get("fx-cannabidiol").doses, fget("f-cannabidiol-syrup").dosing]) {
    assert.equal(rows.length, 7);
    assert.match(rows[2].label, /titration above usual maintenance to HL maximum/);
    assert.match(rows[3].label, /Child-Pugh B\) INITIAL/);
    assert.match(rows[6].label, /Child-Pugh C\) maintenance/);
  }
  assert.equal(out(calculateDose(get("fx-cannabidiol").doses[2], 20, 72)), "200 – 400 mg/day");
  for (const rows of [get("fx-pralidoxime-chloride-atropine").doses,
    fget("f-pralidoxime-chloride-atropine-ivInfusion").dosing]) {
    assert.equal(rows.length, 4);
    assert.match(rows[1].label, /continuous infusion \(HL; max 500 mg\/hr\)/);
    assert.match(rows[2].label, /IM, under 40 kg/);
    assert.match(rows[3].label, /IM, 40 kg and over/);
  }
  assert.equal(out(calculateDose(get("fx-pralidoxime-chloride-atropine").doses[1], 20, 72)), "200 – 400 mg/hr");
  assert.equal(out(calculateDose(get("fx-pralidoxime-chloride-atropine").doses[2], 20, 72)), "300 mg/dose");
  assert.equal(out(calculateDose(get("fx-pralidoxime-chloride-atropine").doses[3], 50, 180)), "600 mg/dose");
});

test("32A Minor 3: cap/gate residuals", () => {
  assert.match(get("digoxin").doses[12].label, /HL states no maximum/);
  for (const [rows, calc] of [[get("fx-prochlorperazine").doses, calculateDose],
    [fget("f-prochlorperazine-tablet").dosing, calculateFormularyDose]]) {
    assert.equal(rows[0].maxDailyDose_num, 40);
    assert.match(rows[0].label, /40 mg\/day adult ceiling structured/);
    assert.equal(out(calc(rows[0], 150, 180)), "40 mg/day");
  }
  for (const rows of [get("fx-mannitol-iv").doses, fget("f-mannitol-iv").dosing]) {
    assert.equal(rows[0].maxSingleDose_num, 100);
    assert.match(rows[0].label, /100 g\/dose adult ceiling structured/);
  }
  assert.equal(out(calculateDose(get("fx-mannitol-iv").doses[0], 150, 180)), "37.5 – 100 g");
  for (const rows of [get("fx-enoxaparin").doses, fget("f-enoxaparin-ivInfusion").dosing])
    for (const r of rows.slice(0, 4)) assert.match(r.label, /HL states no mg maximum/);
  assert.equal(get("fx-famciclovir").doses[0].maxDailyDose_num, 1500);
});

test("32A sample offset-241 harvest", () => {
  assert.equal(fget("f-rifaximin-syrup").dosing[1].maxDailyDose_num, 1650);
  assert.equal(get("fx-famotidine").doses[2].maxDailyDose_num, 40);
  assert.equal(get("fx-clobazam").doses[0].maxSingleDose_num, 5);
  assert.equal(get("fx-loratadine-pseudoephedrine").doses[1].maxDailyDose_num, 10);
  assert.equal(get("fx-senna-sennosides").doses[3].maxSingleDose_num, 109);
  assert.equal(fget("f-nac-iv").dosing[0].maxSingleDose_num, 15000);
  assert.match(fget("f-phenazopyridine-hcl-syrup").dosing[1].label, /UTI urinary analgesic/);
  assert.match(get("fx-promethazine").doses[0].notes, /p\.1184/);
  assert.match(get("hydrocortisone").doses[1].label, /WHO PF 2024 named source/);
  assert.match(fget("f-isoniazid-syrup").dosing[0].label, /1 mo and over/);
  assert.match(get("fx-phentolamine-mesylate").doses[8].label, /12 mo and over/);
  assert.match(get("deferasirox").doses[0].label, /no structured cap/);
  assert.match(fget("f-carnitine-syrup").dosing[1].label, /no structured cap/);
  assert.match(get("fx-ceftaroline-fosamil").doses[1].label, /no structured cap/);
  const rac = get("fx-racemic-epinephrine-2-25").doses;
  assert.equal(rac.length, 2);
  assert.match(rac[0].label, /12 mo to under 4 yr/);
  assert.equal(out(calculateDose(rac[1], 30, 72)), "0.5 mL/dose");
  assert.equal(fget("f-racemic-epinephrine-neb").dosing.length, 2);
});
