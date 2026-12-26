/**
 * Loop-20A audit regression tests (2026-12-12) — reaudit-loop19-1
 * Wrong 1 (cyclosporine systemic HL transplant regimen + formulary
 * mirror), Misleading 4 (senna duplicate/sennosides band, dapsone
 * indication/cap attribution, liposomal amphotericin formulary
 * cryptococcal row, parser not-over/from-birth), Minor 6
 * (phosphorus oral gate mirror, ketamine IM 2-5, dimenhydrinate
 * PRN/PO cap, cholestyramine BID-TID, cefoxitin IM/IV,
 * methylprednisolone anaphylaxis named-source label/frequency),
 * plus sample-50 offset-97 finds (glucagon nasal route, montelukast
 * fixed-dose caps, amlodipine/betamethasone caps, furosemide per-kg
 * cap string, paromomycin indication/frequency/cap, digoxin TDD +
 * vecuronium frequencies, cefoxitin severe row).
 * Run: TMPDIR=<writable> node --test tests/audit-loop20a.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-loop20-"));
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

test("20A census: exact stats, violations 0, counts, cap definitions", () => {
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
  console.log("Loop-20A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */, mapped: 1955 /* loop-36A +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */ /* loop-24A +8 */ /* loop-23A +16 */ /* loop-22A atomoxetine +2 calculable */, named: 119 /* loop-37A */, exceptionRows: 85 /* loop-34A quinidine +2 */ /* loop-31A oxcarbazepine +2 */ } /* loop-21A tetany +1 */);
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372);
  const nc = censusNonCalcRows(non);
  assert.deepEqual(nc.stats, { rows: 409 /* loop-34A +1 */ /* loop-30A glucagon x2 calculable */ /* loop-22A */, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* I 2026-12-20 */ /* loop-34A +2 */,
    populationNotEncodedInLabel: 12, unverifiedInLabel: 2 /* loop-34A -1 */,
    labelledInNotesOnly: 66 /* loop-30A */ /* loop-22A */ });
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */); // duplicate Senna entry removed
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */ /* loop-24A +3 */ /* loop-23A +8 */ /* loop-21A tetany +1 */);
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */); // duplicate Senna entry removed
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */ /* loop-24A +5 */ /* loop-23A +8 */);
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
  const noCap = (extra) => all.filter((r) =>
    r.maxSingleDose_num === undefined && r.maxDailyDose_num === undefined && extra(r)).length;
  assert.equal(all.length, 2074 /* 2026-12-20 G1+G2 */ /* loop-37A */ /* loop-24A */ /* loop-23A */ /* loop-22A */ /* loop-21A */);
  assert.equal(noCap(() => true), 659 /* 2026-12-22 duplicate rows -2 */ /* I chloramphenicol x2 */ /* 2026-12-20 splits, HL no-max rows */ /* 2026-12-20 dextrose 25 g caps x2 */ /* loop-37A */ /* loop-36A */ /* loop-24A */ /* loop-23A */ /* loop-22A */ /* loop-21A cap harvest */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined), 638 /* loop-37A */ /* loop-37A */ /* loop-36A */ /* loop-24A */ /* loop-23A */ /* loop-22A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined), 635 /* loop-37A */ /* loop-36A */ /* loop-24A */ /* loop-23A */ /* loop-22A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose), 554 /* loop-37A */ /* loop-36A */ /* loop-23A */ /* loop-22A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose
    && r.maxDailyDosePerKg_num === undefined), 477 /* loop-37A */ /* loop-36A */ /* loop-23A */ /* loop-22A */);
  assert.equal(all.filter((r) => !r.frequency).length, 43 /* I VZIG x12 */ /* loop-24A */ /* loop-23A */ /* loop-22A */ /* loop-21A frequencies */);
});

test("20A Wrong 1: cyclosporine HL transplant regimen both surfaces", () => {
  for (const rows of [
    get("fx-cyclosporine-cyclosporine-microemulsion-cyclosporine-modified").doses,
    fget("f-cyclosporine-cyclosporine-microemulsion-cyclosporine-modified-syrup").dosing]) {
    assert.equal(rows.length, 4); // 3 systemic + ophthalmic non-calculable
    assert.equal(rows[0].value, 15); // single dose pre-transplant dose, not 10-15/day
    assert.equal(rows[0].unit, "mg/kg/dose");
    assert.match(rows[0].label, /transplant rejection prophylaxis.*single dose pre-transplant/);
    assert.match(rows[0].notes, /(taper 5% weekly down to|reduce by 5% per week to) 3-10/);
    assert.deepEqual([rows[1].min, rows[1].max], [3, 10]); // maintenance taper
    assert.equal(rows[1].maxDailyDosePerKg_num, 10);
    assert.deepEqual([rows[2].min, rows[2].max], [5, 6]); // IV single dose
    assert.match(rows[2].frequency, /Single dose over 2-6 hours/);
    assert.equal(rows[3].calculable, false); // ophthalmic
  }
  const c = get("fx-cyclosporine-cyclosporine-microemulsion-cyclosporine-modified").doses;
  assert.equal(out(calculateDose(c[0], 70, 180)), "1050 mg/dose");
  assert.equal(out(calculateDose(c[1], 70, 180)), "210 – 700 mg/day"); // was 700-1050 ongoing
  assert.equal(out(calculateFormularyDose(
    fget("f-cyclosporine-cyclosporine-microemulsion-cyclosporine-modified-syrup").dosing[1], 70, 180)),
    "210 – 700 mg/day"); // formulary systemic row now exists
});

test("20A Misleading 1: senna duplicate removed, sennosides bands", () => {
  assert.equal(get("fx-senna"), undefined);
  assert.equal(fget("f-senna-syrup"), undefined);
  for (const rows of [get("fx-senna-sennosides").doses, fget("f-senna-sennosides-syrup").dosing]) {
    assert.equal(rows.length, 7);
    assert.equal(rows[4].maxAgeMonths, 12); // no longer calculates at 12-23 mo
    assert.equal(rows[4].maxDailyDose_num, 8.8); // structured, was notes-only
    assert.deepEqual([rows[5].min, rows[5].max, rows[5].maxDailyDose_num], [4.4, 6.6, 13.2]);
    assert.deepEqual([rows[6].min, rows[6].max, rows[6].maxDailyDose_num], [8.8, 13.2, 26.4]);
    assert.equal(rows[3].maxAgeMonths, 12);
    assert.equal(rows[3].maxDailyDose_num, 218);
  }
  const c = get("fx-senna-sennosides").doses;
  assert.equal(out(calculateDose(c[4], 10, 18)), "—"); // 18 mo: no HL sennosides band
  assert.equal(out(calculateDose(c[6], 30, 96)), "8.8 – 13.2 mg sennosides"); // HL 6-12 yr, not 7.5
});

test("20A Misleading 2: dapsone indication split, cap attribution", () => {
  for (const rows of [get("fx-dapsone").doses, fget("f-dapsone-syrup").dosing]) {
    assert.equal(rows.length, 3);
    assert.match(rows[0].label, /PCP treatment\/prophylaxis/);
    assert.equal(rows[0].maxDailyDose_num, 100);
    assert.match(rows[0].notes, /25 mg\/day cap is toxoplasma/);
    assert.match(rows[1].label, /toxoplasma prophylaxis with pyrimethamine/);
    assert.equal(rows[1].maxDailyDose_num, 25);
    assert.deepEqual([rows[2].min, rows[2].max], [1, 2]); // leprosy
    assert.doesNotMatch(rows[0].notes, /PCP prophylaxis max 25/);
  }
  assert.equal(out(calculateDose(get("fx-dapsone").doses[1], 30, 96)), "25 mg/day"); // toxoplasma capped
});

test("20A Misleading 3-4: liposomal formulary crypto row, parser", () => {
  const f = fget("f-amphotericin-b-liposomal-ivInfusion").dosing;
  assert.equal(f.length, 3);
  assert.equal(f[1].value, 6);
  assert.match(f[1].label, /cryptococcal meningitis in HIV/);
  assert.equal(out(calculateFormularyDose(f[1], 70, 180)), "420 mg/day"); // was 210-350 only
  const lo = (s) => declaredLowerInfo(s)?.value ?? null;
  const hi = (s) => declaredUpperBound(s);
  assert.equal(lo("not over 12 years"), null); // was inverted lower 156
  assert.equal(hi("not over 12 years"), 156);
  assert.equal(hi("no over 6 years"), 84);
  assert.equal(lo("from birth"), 0);
  assert.equal(hi("from birth"), null); // was spurious 1-mo upper
  assert.equal(hi("all ages from birth"), null);
  assert.equal(lo("over 12 years"), 156); // loop-13A convention unchanged
});

test("20A Minor 1-3: phosphorus gate, ketamine IM, dimenhydrinate", () => {
  assert.equal(fget("f-phosphorus-supplements-tablet").dosing[1].minAgeMonths, 1);
  assert.equal(get("fx-phosphorus-supplements").doses[1].minAgeMonths, 1);
  assert.equal(out(calculateFormularyDose(
    fget("f-phosphorus-supplements-tablet").dosing[1], 8, 6)), "240 – 720 mg/day");
  const k = get("ketamine-analgesic").doses[2];
  assert.deepEqual([k.min, k.max], [2, 5]); // HL IM sedation, was 4-5
  assert.equal(k.frequency, "Single IM dose");
  assert.equal(k.maxSingleDose_num, 500);
  for (const rows of [get("fx-dimenhydrinate").doses, fget("f-dimenhydrinate-syrup").dosing]) {
    assert.match(rows[2].frequency, /PRN/);
    assert.match(rows[0].frequency, /PRN/);
    assert.match(rows[2].label, /400 mg\/day structured cap is the HL PO maximum/);
    assert.match(rows[2].notes, /child IM max 300 mg\/day/);
  }
});

test("20A Minor 4-6: cholestyramine, cefoxitin, methylprednisolone", () => {
  for (const r of fget("f-cholestyramine-syrup").dosing.slice(1, 3))
    assert.equal(r.frequency, "Twice to three times daily (BID-TID)");
  const cc = get("fx-cholestyramine").doses;
  assert.equal(cc.length, 6); // + TID per-dose options
  assert.equal(cc[2].value, 80);
  assert.equal(cc[2].frequency, "Three times daily");
  assert.equal(cc[4].value, 80);
  for (const rows of [get("fx-cefoxitin").doses, fget("f-cefoxitin-ivInfusion").dosing]) {
    assert.equal(rows[2].route, "IM/IV"); // was IV only
    assert.deepEqual([rows[3].min, rows[3].max], [100, 160]); // severe row added
    assert.equal(rows[3].route, "IM/IV");
    assert.equal(rows[3].maxDailyDose_num, 12000);
  }
  const m = get("methylprednisolone").doses[2]; // loop-31A asthma >12 yr row inserted
  assert.match(m.label, /WHO PF 2024 named source; HL monograph has no anaphylaxis dose/);
  assert.match(m.frequency, /Single IV dose/);
  assert.equal(m.maxSingleDose_num, 125);
});

test("20A sample offset-97: glucagon/montelukast/caps/frequencies", () => {
  const g = fget("f-glucagon-hcl-ivInfusion").dosing;
  assert.equal(g[2].route, "Intranasal"); // was IM/SC/IV
  assert.match(g[2].frequency, /Single intranasal dose/);
  assert.match(g[0].frequency, /PRN/);
  assert.equal(g[0].maxSingleDose_num, 0.5);
  assert.equal(get("fx-montelukast").doses[0].maxDailyDose_num, 5); // was 10 adult ceiling
  assert.equal(get("fx-montelukast").doses[1].maxDailyDose_num, 4);
  assert.equal(fget("f-montelukast-tab").dosing[0].maxDailyDose_num, 5);
  assert.equal(fget("f-montelukast-syrup").dosing[0].maxDailyDose_num, 4);
  assert.equal(fget("f-amlodipine-tab").dosing[0].maxSingleDose_num, 5);
  assert.equal(get("fx-betamethasone").doses[0].maxDailyDose_num, 9);
  assert.match(fget("f-furosemide-tab").dosing[0].maxDose, /6 mg\/kg\/dose/);
  const pa = fget("f-paromomycin-sulfate-tablet").dosing;
  assert.match(pa[0].label, /intestinal amebiasis/);
  assert.match(pa[1].label, /cryptosporidiosis/);
  assert.match(pa[1].frequency, /BID-QID/);
  assert.equal(pa[1].maxDailyDose_num, 2000);
  assert.match(get("digoxin").doses[2].frequency, /divided portions over 24 hours/);
  assert.match(get("vecuronium").doses[0].frequency, /Single IV bolus/);
});
