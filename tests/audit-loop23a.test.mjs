/**
 * Loop-23A audit regression tests (2026-12-12) — reaudit-loop22-1
 * Minor 1 (fluconazole indication caps 400/600/800), Minor 2
 * (heparin 1650 units/hr initial-rate cap on calculator row),
 * Minor 3 (atomoxetine QAM start, BID only at target), Minor 4
 * (dexmedetomidine/ketamine/quinine frequencies, guanfacine ER
 * maxima structured by age, ivacaftor >=6 mo bands added), plus
 * sample-50 offset-133 cap/frequency harvest.
 * Run: TMPDIR=<writable> node --test tests/audit-loop23a.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-loop23-"));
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

test("23A census: exact stats, violations 0, counts, cap definitions", () => {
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
  console.log("Loop-23A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  // +16 calculable: fluconazole indication rows +4, atomoxetine
  // target +2, guanfacine ER age split +2, ivacaftor >=6 mo +8.
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */, mapped: 1955 /* loop-36A +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */ /* loop-24A +8 */, named: 119 /* loop-37A */, exceptionRows: 85 /* loop-34A quinidine +2 */ /* loop-31A oxcarbazepine +2 */ });
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372);
  const nc = censusNonCalcRows(non);
  assert.deepEqual(nc.stats, { rows: 409 /* loop-34A +1 */ /* loop-30A glucagon x2 calculable */, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* I 2026-12-20 */ /* loop-34A +2 */,
    populationNotEncodedInLabel: 12, unverifiedInLabel: 2 /* loop-34A -1 */,
    labelledInNotesOnly: 66 /* loop-30A */ });
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */ /* loop-24A +3 */);
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */ /* loop-24A +5 */);
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
  const noCap = (extra) => all.filter((r) =>
    r.maxSingleDose_num === undefined && r.maxDailyDose_num === undefined && extra(r)).length;
  assert.equal(all.length, 2074 /* 2026-12-20 G1+G2 */ /* loop-37A */ /* loop-24A */);
  assert.equal(noCap(() => true), 659 /* 2026-12-22 duplicate rows -2 */ /* I chloramphenicol x2 */ /* 2026-12-20 splits, HL no-max rows */ /* 2026-12-20 dextrose 25 g caps x2 */ /* loop-37A */ /* loop-36A */ /* loop-24A */); // was 725
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined), 638 /* loop-37A */ /* loop-37A */ /* loop-36A */ /* loop-24A */); // was 689
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined), 635 /* loop-37A */ /* loop-36A */ /* loop-24A */); // was 686
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose), 554 /* loop-37A */); // was 593
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose
    && r.maxDailyDosePerKg_num === undefined), 477 /* loop-37A */); // was 532
  assert.equal(all.filter((r) => !r.frequency).length, 43 /* I VZIG x12 */ /* loop-24A */); // was 127
  assert.equal(all.filter((r) => r.min !== undefined && r.max !== undefined
    && r.min > r.max).length, 0);
});

test("23A Minor 1: fluconazole indication caps 400/600/800, both surfaces", () => {
  const c = get("fluconazole").doses;
  assert.deepEqual(c.slice(0, 3).map((r) => r.maxDailyDose_num), [800, 400, 600]);
  assert.match(c[0].label, /Invasive candidiasis/);
  assert.match(c[1].label, /Oropharyngeal candidiasis.*max 400/);
  assert.match(c[2].label, /Esophageal candidiasis.*max 600/);
  // 70 kg oropharyngeal no longer displays up to 800 mg.
  assert.equal(out(calculateDose(c[1], 70, 180)), "400 mg/day");
  assert.equal(out(calculateDose(c[2], 70, 180)), "420 – 600 mg/day");
  assert.equal(out(calculateDose(c[0], 70, 180)), "800 mg/day" /* loop-24A: invasive narrowed to HL 12 mg/kg/day */);
  const f = fget("f-fluconazole-tab").dosing;
  assert.equal(f.length, 3); // was one indication-blind row
  assert.deepEqual(f.map((r) => r.maxDailyDose_num), [400, 600, 800]);
  assert.equal(out(calculateFormularyDose(f[0], 70, 180)), "400 mg/day");
  assert.equal(out(calculateFormularyDose(f[1], 70, 180)), "420 – 600 mg/day");
  assert.equal(out(calculateFormularyDose(f[2], 70, 180)), "800 mg/day"); // HL invasive 12 mg/kg
});

test("23A Minor 2: heparin calculator 1650 units/hr initial-rate cap", () => {
  const h = get("heparin").doses;
  assert.equal(h[2].maxSingleDose_num, 1650);
  assert.match(h[2].label, /max initial 1650 units\/hr/);
  assert.match(h[2].notes, /MAXIMUM INITIAL rate 1650 units\/hr/);
  assert.equal(out(calculateDose(h[2], 100, 180)), "1650 units/hr"); // was 2000
  assert.equal(out(calculateDose(h[2], 50, 180)), "1000 units/hr");
  assert.match(fget("f-heparin-iv").dosing[0].notes,
    /maximum INITIAL rate 1650 units\/hr/);
});

test("23A Minor 3: atomoxetine QAM start, BID only at target", () => {
  const c = get("fx-atomoxetine").doses;
  assert.equal(c[0].value, 0.5); // was 0.25 divided BID
  assert.match(c[0].frequency, /Once daily in the morning \(QAM\) — starting dose/);
  assert.match(c[0].label, /STARTING dose QAM once daily/);
  assert.equal(out(calculateDose(c[0], 70, 180)), "35 mg/dose"); // was 17.5 BID
  assert.equal(c[1].value, 1.2); // HL target daily total
  assert.match(c[1].frequency, /QAM or divided BID/);
  assert.equal(out(calculateDose(c[1], 70, 180)), "84 mg/day");
  assert.equal(c[2].value, 40); // >70 kg fixed start unchanged
  assert.match(c[2].frequency, /QAM/);
  const f = fget("f-atomoxetine-tablet").dosing;
  assert.match(f[0].frequency, /Once daily in the morning \(QAM\) — starting dose/);
  assert.equal(out(calculateFormularyDose(f[0], 70, 180)), "35 mg/day");
  assert.equal(f[1].value, 1.2);
  assert.match(f[1].frequency, /QAM or divided BID/);
  assert.equal(f[2].value, 40);
});

test("23A Minor 4: frequencies, guanfacine ER maxima, ivacaftor bands", () => {
  const dex = get("dexmedetomidine").doses;
  assert.match(dex[0].frequency, /Continuous IV infusion/);
  assert.match(dex[1].frequency, /Single IV loading dose x 1 over 10 min/);
  assert.match(fget("f-dexmedetomidine-iv").dosing[0].frequency,
    /Single IV loading dose x 1 over 10 min/);
  const ket = get("ketamine-analgesic").doses;
  assert.match(ket[0].frequency, /Single IV dose \(sub-dissociative analgesia\)/);
  assert.match(ket[3].frequency, /Continuous IV infusion/);
  const q = get("quinine").doses;
  assert.match(q[0].frequency, /Single IV loading dose over 4 hr \(WHO\)/);
  assert.equal(q[0].maxSingleDose_num, 1400);
  for (const rows of [get("fx-guanfacine").doses, fget("f-guanfacine-tablet").dosing]) {
    assert.equal(rows.length, 4); // ER split by age
    assert.deepEqual([rows[2].maxDailyDose_num, rows[2].minAgeMonths, rows[2].maxAgeMonths],
      [4, 72, 156]);
    assert.deepEqual([rows[3].maxDailyDose_num, rows[3].minAgeMonths, rows[3].maxAgeMonths],
      [7, 156, 216]);
  }
  for (const rows of [get("fx-ivacaftor").doses, fget("f-ivacaftor-tablet").dosing]) {
    assert.equal(rows.length, 7); // was 3 (<6 mo only)
    assert.deepEqual(rows.map((r) => [r.value, r.maxSingleDose_num, r.maxDailyDose_num]),
      [[5.8, 5.8, 11.6], [13.4, 13.4, 26.8], [25, 25, 50],
       [25, 25, 50], [50, 50, 100], [75, 75, 150], [150, 150, 300]]);
  }
  const iva = get("fx-ivacaftor").doses;
  assert.equal(out(calculateDose(iva[3], 6, 12)), "25 mg"); // 6 mo-<6 yr, 5-<7 kg
  assert.equal(out(calculateDose(iva[4], 10, 24)), "50 mg"); // 7-<14 kg
  assert.equal(out(calculateDose(iva[5], 20, 36)), "75 mg"); // >=14 kg
  assert.equal(out(calculateDose(iva[6], 30, 84)), "150 mg"); // >=6 yr tabs
  assert.equal(calculateDose(iva[6], 30, 60).dose, "—"); // under 6 yr: granules
  assert.equal(calculateDose(iva[4], 14, 24).dose, "—"); // 14 kg is the 75 mg band
});

test("23A sample offset-133: cap harvest and frequency finds", () => {
  // Infusion frequencies structured (sampled rows + mirrors).
  assert.match(get("atracurium").doses[2].frequency, /Continuous IV infusion/);
  assert.match(get("cisatracurium").doses[2].frequency, /Continuous IV infusion/);
  assert.match(get("fentanyl").doses[2].frequency, /Continuous IV infusion/);
  assert.match(get("fentanyl").doses[3].frequency, /Continuous IV infusion/);
  assert.match(fget("f-fentanyl-iv").dosing[1].frequency, /Continuous IV infusion/);
  // Ketamine IM induction cap structured (was string only).
  assert.equal(get("ketamine-rsi").doses[2].maxSingleDose_num, 500);
  // Per-kg daily ceilings structured, both surfaces.
  assert.equal(get("fx-bismuth-subsalicylate").doses[1].maxDailyDosePerKg_num, 8);
  assert.equal(fget("f-bismuth-subsalicylate-tablet").dosing[1].maxDailyDosePerKg_num, 8);
  for (const rows of [get("fx-foscarnet").doses, fget("f-foscarnet-ivInfusion").dosing])
    assert.deepEqual(rows.map((r) => r.maxDailyDosePerKg_num), [180, 120]);
  for (const rows of [get("fx-ganciclovir").doses, fget("f-ganciclovir-syrup").dosing])
    assert.deepEqual(rows.map((r) => r.maxDailyDosePerKg_num), [12, 6, 10, 10, 6, undefined]); // loop-33A transplant/ophthalmic rows
  // Cromolyn oral derived daily ceiling, labelled DERIVED, both surfaces.
  for (const rows of [get("fx-cromolyn").doses, fget("f-cromolyn-nebulizer").dosing]) {
    assert.equal(rows[1].maxDailyDose_num, 1600);
    assert.match(rows[1].notes, /DERIVED daily ceiling 1600/);
  }
});
