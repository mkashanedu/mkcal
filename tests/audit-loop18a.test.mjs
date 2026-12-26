/**
 * Loop-18A audit regression tests (2026-12-12) — reaudit-loop17-1
 * Wrong 3 (theophylline preterm vs full-term formula,
 * cyproheptadine age maxima, chlorpromazine age+weight
 * maxima), Misleading 6 (minocycline IR/ER, loratadine/
 * pseudoephedrine components, bumetanide route, digoxin
 * 10-11 yr overlap, census parser residuals, cefuroxime
 * mild/moderate + 1-3 mo gap), Minor 6 (clindamycin stale
 * prose, metoclopramide route/cap, iron/levalbuterol/
 * oxybutynin frequency-floor-cap, cefazolin route/atropine
 * ET frequency, docusate page/sulfasalazine prose,
 * primidone titration labelling), plus sample-50 offset-73
 * finds (diazepam oral daily total, fluoxetine age split,
 * sildenafil Q6/Q8 starts, rifampicin TB/staph mirrors,
 * chlorothiazide calc age maxima, liraglutide indications,
 * magnesium hydroxide bands/frequency, micafungin stray
 * cap, PTU/tiagabine encoded bands, quetiapine XR notes,
 * salmeterol notes, naloxone infusion notes, pheniramine
 * structured cap, procainamide single-dose frequency,
 * surfactant initial label, ketorolac/hydromorphone PRN,
 * domperidone duplicate row).
 * Run: TMPDIR=<writable> node --test tests/audit-loop18a.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-loop18-"));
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

test("18A census: exact stats, violations 0, counts, reproducible cap definitions", () => {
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
  console.log("Loop-18A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */, mapped: 1955 /* loop-36A +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */ /* loop-24A +8 */ /* loop-23A +16 */ /* loop-22A atomoxetine +2 calculable */, named: 119 /* loop-37A */, exceptionRows: 85 /* loop-34A quinidine +2 */ /* loop-31A oxcarbazepine +2 */ } /* loop-21A tetany +1 */ /* loop-20A splits +15, phosphorus exception +1 */ /* loop-19A splits +72 */);
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372 /* loop-19A +16 */);
  const nc = censusNonCalcRows(non);
  assert.deepEqual(nc.stats, { rows: 409 /* loop-34A +1 */ /* loop-30A glucagon x2 calculable */ /* loop-22A */, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* I 2026-12-20 */ /* loop-34A +2 */,
    populationNotEncodedInLabel: 12, unverifiedInLabel: 2 /* loop-34A -1 */,
    labelledInNotesOnly: 66 /* loop-30A */ /* loop-22A */ });
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */ /* loop-20A duplicate Senna removed */ /* loop-19A duplicate HCQ removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */ /* loop-24A +3 */ /* loop-23A +8 */ /* loop-21A tetany +1 */ /* loop-20A +7 */ /* loop-19A +31 */);
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */ /* loop-20A duplicate Senna removed */ /* loop-19A duplicate HCQ + pip-taz entries removed */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */ /* loop-24A +5 */ /* loop-23A +8 */ /* loop-20A +8 */ /* loop-19A +40 */);
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
  const noCap = (extra) => all.filter((r) =>
    r.maxSingleDose_num === undefined && r.maxDailyDose_num === undefined && extra(r)).length;
  assert.equal(all.length, 2074 /* 2026-12-20 G1+G2 */ /* loop-37A */ /* loop-24A */ /* loop-23A */ /* loop-22A */ /* loop-21A */ /* loop-20A */) /* loop-19A */;
  assert.equal(noCap(() => true), 659 /* 2026-12-22 duplicate rows -2 */ /* I chloramphenicol x2 */ /* 2026-12-20 splits, HL no-max rows */ /* 2026-12-20 dextrose 25 g caps x2 */ /* loop-37A */ /* loop-36A */ /* loop-24A */ /* loop-23A */ /* loop-22A */ /* loop-21A cap harvest */ /* loop-20A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined), 638 /* loop-37A */ /* loop-37A */ /* loop-36A */ /* loop-24A */ /* loop-23A */ /* loop-22A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined), 635 /* loop-37A */ /* loop-36A */ /* loop-24A */ /* loop-23A */ /* loop-22A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose), 554 /* loop-37A */ /* loop-36A */ /* loop-23A */ /* loop-22A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose
    && r.maxDailyDosePerKg_num === undefined), 477 /* loop-37A */ /* loop-36A */ /* loop-23A */ /* loop-22A */);
  assert.equal(all.filter((r) => !r.frequency).length, 43 /* I VZIG x12 */ /* loop-24A */ /* loop-23A */ /* loop-22A */ /* loop-21A frequencies */ /* loop-20A */);
});

test("18A Wrong 1: theophylline preterm-only rows + full-term formula row", () => {
  for (const rows of [get("fx-theophylline").doses, fget("f-theophylline-syrup").dosing]) {
    assert.equal(rows.length, 4);
    assert.match(rows[0].label, /preterm neonate\/infant under 24 days.*preterm ONLY/i);
    assert.match(rows[1].label, /preterm infant 24 days and over.*preterm ONLY/i);
    assert.equal(rows[2].calculable, false);
    assert.match(rows[2].label, /full-term neonate\/infant under 12 mo.*age in weeks/i);
    assert.match(rows[2].notes, /\(0\.2 x age in weeks\) \+ 5/);
    assert.match(rows[2].notes, /131 mg\/day divided Q6 hr/);
    assert.match(rows[2].notes, /NOT the preterm 1\.5 mg\/kg\/dose/);
  }
  assert.equal(out(calculateDose(get("fx-theophylline").doses[2], 9, 11)), "See notes");
});

test("18A Wrong 2: cyproheptadine age maxima on antihistaminic + appetite rows", () => {
  for (const rows of [get("fx-cyproheptadine").doses, fget("f-cyproheptadine-syrup").dosing]) {
    assert.equal(rows.length, 6);
    assert.deepEqual(rows.map((r) => r.maxDailyDose_num), [12, 16, undefined, 12, 16, 32]);
    assert.equal(rows[2].maxDailyDosePerKg_num, 0.5);
  }
  const calc = get("fx-cyproheptadine").doses;
  assert.equal(out(calculateDose(calc[0], 50, 72)), "12 mg/day"); // was 12.5
  assert.equal(out(calculateDose(calc[4], 70, 168)), "16 mg/day"); // was 17.5
  assert.equal(out(calculateDose(calc[5], 70, 180)), "17.5 mg/day"); // under 32 cap
  assert.equal(out(calculateFormularyDose(fget("f-cyproheptadine-syrup").dosing[0], 50, 72)), "12 mg/day");
});

test("18A Wrong 3: chlorpromazine age+weight maxima quadrants", () => {
  for (const rows of [get("fx-chlorpromazine").doses, fget("f-chlorpromazine-tablet").dosing]) {
    assert.equal(rows.length, 9);
    assert.deepEqual(rows.slice(1).map((r) => r.maxDailyDose_num),
      [40, 40, 40, 75, 40, 40, 40, 75]);
    assert.match(rows[3].notes, /LOWER 40 mg\/day/);
  }
  const calc = get("fx-chlorpromazine").doses;
  // Small older child: 40 cap row only (was 50-75 headline).
  assert.equal(out(calculateDose(calc[3], 20, 72)), "40 mg/day");
  assert.match(out(calculateDose(calc[4], 20, 72)), /—/);
  // Large younger child: lower cap applies, stated in notes.
  assert.equal(out(calculateDose(calc[2], 30, 48)), "40 mg/day");
  // Both criteria met: 75 cap.
  assert.equal(out(calculateDose(calc[4], 70, 180)), "75 mg/day");
  assert.equal(out(calculateDose(calc[8], 70, 180)), "35 – 70 mg/dose");
});

test("18A Misleading 1-3: minocycline IR/ER, loratadine-PE, bumetanide route", () => {
  for (const rows of [get("fx-minocycline").doses, fget("f-minocycline-tablet").dosing]) {
    assert.equal(rows.length, 10);
    assert.equal(rows[1].frequency, "Once daily to twice daily");
    assert.match(rows[1].label, /immediate-release/i);
    assert.deepEqual(rows.slice(2).map((r) => r.value), [45, 55, 65, 80, 90, 105, 115, 135]);
  }
  assert.equal(out(calculateDose(get("fx-minocycline").doses[3], 55, 180)), "55 mg");
  for (const rows of [get("fx-loratadine-pseudoephedrine").doses,
                      fget("f-loratadine-pseudoephedrine-syrup").dosing]) {
    assert.equal(rows.length, 2);
    assert.match(rows[0].label, /5 mg loratadine \+ 120 mg pseudoephedrine\) BID/);
    assert.match(rows[1].label, /10 mg loratadine \+ 240 mg pseudoephedrine\) once daily/);
  }
  for (const rows of [get("fx-bumetanide").doses, fget("f-bumetanide-tablet").dosing])
    for (const r of rows) assert.equal(r.route, "PO/IM/IV");
});

test("18A Misleading 4: digoxin 2-10 yr vs over-10 yr rows no longer overlap", () => {
  const calc = get("digoxin").doses;
  // K3: J7 conservative 120-mo boundary - lower older band from 10th birthday, no overlap
  assert.equal(out(calculateDose(calc[12], 40, 119)), "320 – 400 mcg/day");
  assert.match(out(calculateDose(calc[12], 40, 126)), /—/);
  assert.equal(out(calculateDose(calc[13], 40, 126)), "100 – 200 mcg/day");
  assert.equal(out(calculateDose(calc[4], 40, 126)), "320 – 480 mcg total loading"); // TDD older band
  assert.equal(out(calculateDose(calc[13], 40, 132)), "100 – 200 mcg/day");
  for (const id of ["f-digoxin-tab", "f-digoxin-syrup"]) {
    const rows = fget(id).dosing;
    assert.equal(out(calculateFormularyDose(rows[3], 40, 119)), "320 – 400 mcg/day");
    assert.match(out(calculateFormularyDose(rows[3], 40, 126)), /—/);
    assert.equal(out(calculateFormularyDose(rows[4], 40, 126)), "100 – 200 mcg/day");
  }
});

test("18A Misleading 5: parser residuals", () => {
  const lo = (s) => declaredLowerInfo(s)?.value ?? null;
  const hi = (s) => declaredUpperBound(s);
  assert.deepEqual([lo("between 2 years and 6 months"), hi("between 2 years and 6 months")], [6, 36]);
  assert.equal(hi("at most 12 years"), 156);
  assert.equal(hi("through 12 years"), 156);
  assert.equal(lo("12+ years"), 144);
  assert.deepEqual([lo("school-age"), hi("school-age")], [72, 156]);
  assert.equal(hi("up to 12 years"), 156);
  assert.equal(hi("up to 1 mo"), 1); // month uppers stay exact
  assert.equal(hi("12 years or younger"), 156); // convention unchanged
});

test("18A Misleading 6: cefuroxime mild/moderate row + 1-3 mo gap row", () => {
  for (const rows of [get("fx-cefuroxime-cefuroxime-axetil").doses,
                      fget("f-cefuroxime-iv-im-cefuroxime-axetil-po-tablet").dosing]) {
    assert.equal(rows.length, 7 /* loop-25A oral indication split +2 */);
    assert.match(rows[0].notes, /under 1 kg - 8-14 days 100/);
    assert.equal(rows[1].calculable, false);
    assert.match(rows[1].label, /1 to 3 mo.*no HL dose stated/i);
    assert.deepEqual([rows[2].min, rows[2].max, rows[2].maxSingleDose_num], [75, 100, 1500]);
    assert.deepEqual([rows[3].min, rows[3].max], [100, 150]);
  }
  assert.equal(out(calculateDose(get("fx-cefuroxime-cefuroxime-axetil").doses[2], 20, 60)),
    "1500 – 2000 mg/day");
});

test("18A Minor 1-2: clindamycin prose, metoclopramide route/caps/antiemetic", () => {
  assert.doesNotMatch(get("fx-clindamycin-iv").doses[0].notes, /25–40 mg\/kg\/day/);
  assert.match(get("fx-clindamycin-iv").doses[0].notes, /20–40 mg\/kg\/day/);
  assert.doesNotMatch(fget("f-clindamycin-iv").dosing[0].notes, /Standard: 25–40/);
  for (const rows of [get("fx-metoclopramide").doses, fget("f-metoclopramide-tab").dosing]) {
    assert.equal(rows.length, 2);
    assert.equal(rows[0].route, "IV/IM/PO");
    assert.deepEqual([rows[0].maxSingleDose_num, rows[0].maxDailyDosePerKg_num], [10, 0.8]);
    assert.deepEqual([rows[1].min, rows[1].max], [1, 2]);
  }
});

test("18A Minor 3: iron frequency, levalbuterol floor/cap, oxybutynin BID-TID/ER", () => {
  for (const rows of [get("fx-iron-injectable-preparations").doses,
                      fget("f-iron-injectable-preparations-ivInfusion").dosing])
    assert.equal(rows[2].frequency, "Every 7 days x 2 doses");
  assert.equal(out(calculateDose(get("fx-levalbuterol").doses[0], 10, 60)), "1.25 mg");
  assert.equal(out(calculateFormularyDose(fget("f-levalbuterol-neb").dosing[0], 10, 60)), "1.25 mg");
  assert.equal(fget("f-levalbuterol-neb").dosing[0].maxSingleDose_num, 5);
  for (const rows of [get("fx-oxybutynin-chloride").doses,
                      fget("f-oxybutynin-chloride-syrup").dosing]) {
    assert.equal(rows.length, 3);
    assert.equal(rows[0].frequency, "Twice to three times daily");
    assert.match(rows[1].label, /Immediate-release — child over 5 yr/);
    assert.match(rows[2].label, /Extended-release starting dose — age 6 yr and over/);
  }
});

test("18A Minor 4-6: cefazolin/atropine, docusate/sulfasalazine, primidone", () => {
  assert.equal(get("fx-cefazolin").doses[3].route, "IV/IM");
  assert.match(fget("f-atropine-sulfate-nebulizer").dosing[3].frequency,
    /Single ET dose; may repeat once/);
  for (const rows of [get("fx-docusate").doses, fget("f-docusate-syrup").dosing])
    for (const r of rows) assert.match(r.notes, /p\.967/);
  for (const rows of [get("fx-sulfasalazine").doses, fget("f-sulfasalazine-syrup").dosing]) {
    assert.equal(rows.length, 4);
    assert.deepEqual(rows.map((r) => [r.min, r.max]), [[40, 50], [50, 75], [30, 70], [30, 50]]);
    assert.doesNotMatch(rows[0].notes, /^Daily total — NOT a single dose\. 40–50 mg\/kg\/day Oral, Every 4-6/);
  }
  for (const rows of [get("fx-primidone").doses, fget("f-primidone-tablet").dosing]) {
    assert.equal(rows.length, 4);
    assert.match(rows[2].label, /Titration step \(NOT maintenance\)/);
    assert.match(rows[2].frequency, /TITRATION STEP only/);
    assert.equal(rows[3].value, 250);
  }
});

test("18A sample offset-73: diazepam/fluoxetine/sildenafil/rifampicin", () => {
  for (const rows of [get("fx-diazepam").doses, fget("f-diazepam-tab").dosing]) {
    assert.deepEqual([rows[0].min, rows[0].max, rows[0].unit], [0.12, 0.8, "mg/kg/day"]);
    assert.deepEqual([rows[1].min, rows[1].max], [0.05, 0.2]);
  }
  assert.equal(out(calculateDose(get("fx-diazepam").doses[0], 20, 60)), "2.4 – 16 mg/day");
  for (const rows of [get("fx-fluoxetine-hydrochloride").doses,
                      fget("f-fluoxetine-hydrochloride-syrup").dosing]) {
    assert.equal(rows.length, 3);
    assert.deepEqual(rows.map((r) => r.maxDailyDose_num), [40, 60, 60]); // loop-29A OCD ceiling
  }
  for (const rows of [get("fx-sildenafil").doses, fget("f-sildenafil-syrup").dosing]) {
    assert.deepEqual(rows.map((r) => [r.value, r.frequency]),
      [[0.25, "Every 6 hours"], [0.5, "Every 8 hours"]]);
    assert.equal(rows[0].adultMaxDose_num, undefined);
  }
  for (const rows of [get("fx-rifampicin").doses, fget("f-rifampicin-tab").dosing]) {
    assert.equal(rows.length, 2);
    assert.match(rows[0].frequency, /12-24 hours/);
    assert.deepEqual([rows[0].min, rows[0].max], [15, 20]);
  }
});

test("18A sample offset-73: chlorothiazide/MgOH/micafungin/PTU/tiagabine/misc", () => {
  assert.equal(get("fx-chlorothiazide").doses.length, 9);
  assert.equal(out(calculateDose(get("fx-chlorothiazide").doses[3], 20, 60)), "200 – 800 mg/day");
  assert.equal(get("fx-chlorothiazide").doses[0].maxAgeMonths, 6);
  for (const rows of [get("fx-magnesium-hydroxide").doses,
                      fget("f-magnesium-hydroxide-tablet").dosing]) {
    assert.equal(rows.length, 4);
    for (const r of rows) assert.match(r.frequency, /Once daily to four times daily/);
    assert.deepEqual([rows[1].min, rows[1].max], [1200, 2400]);
  }
  assert.equal(get("fx-micafungin-sodium").doses[2].maxDailyDose_num, undefined);
  assert.match(get("fx-micafungin-sodium").doses[2].notes, /150 mg\/day maximum belongs/);
  for (const rows of [get("fx-propylthiouracil").doses, fget("f-propylthiouracil-syrup").dosing]) {
    assert.equal(rows.length, 4); // K3: J7 fixed 6-<11 yr band added
    assert.deepEqual([rows[2].min, rows[2].max, rows[2].minAgeMonths], [50, 150, 72]);
    assert.deepEqual([rows[3].min, rows[3].max, rows[3].minAgeMonths], [150, 300, 132]);
  }
  for (const rows of [get("fx-tiagabine").doses, fget("f-tiagabine-syrup").dosing]) {
    assert.equal(rows[0].value, 4);
    assert.equal(rows[0].maxDailyDose_num, 32);
  }
  assert.match(get("fx-quetiapine").doses[1].notes, /XR titration from 50 mg/);
  assert.match(get("fx-salmeterol").doses[0].notes, /never as monotherapy/);
  assert.match(get("naloxone").doses[2].notes, /0\.005 mg\/kg loading/);
  assert.equal(get("pheniramine").doses[0].maxDailyDosePerKg_num, 3);
  assert.match(get("procainamide").doses[0].frequency, /Single loading dose/);
  assert.match(get("surfactant").doses[1].label, /initial/);
  assert.match(get("fx-ketorolac").doses[2].frequency, /PRN/);
  assert.equal(get("fx-ketorolac").doses[0].route, "IM/IV");
  assert.match(get("fx-hydromorphone-hcl").doses[0].frequency, /PRN/);
  assert.equal(get("fx-domperidone").doses.length, 1); // duplicate removed
  assert.match(get("fx-liraglutide").doses[0].notes, /weight management.*12 yr and over/i);
});
