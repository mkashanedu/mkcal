/**
 * Loop-19A audit regression tests (2026-12-12) — reaudit-loop18-1
 * Wrong 3 (phosphorus adult ceilings + acute rows, amphotericin B
 * lipid complex indication split, carbinoxamine per-kg ceiling),
 * Misleading 6 (carbinoxamine age maxima/ER bands, lactulose
 * frequency, hydroxychloroquine frequency/duplicates, cefiderocol
 * gestation split, aminophylline formulary mirror, parser
 * residuals), Minor 6 (IM/IV routes, pentamidine indications,
 * frequency fields, gates, desmopressin page, granisetron derived
 * cap), plus sample-50 offset-85 finds (guanfacine IR/ER,
 * lansoprazole infant cap/child row, mebendazole regimens,
 * methylphenidate IR/ER starts, pip-taz indication bands,
 * SPS route split, SMX-TMP basis/severe row, betamethasone notes
 * route, calcium chloride frequency, amitriptyline mirror age,
 * cefotetan mild/severe rows, propranolol per-kg ceiling,
 * liposomal amphotericin cryptococcal 6 mg/kg/day).
 * Run: TMPDIR=<writable> node --test tests/audit-loop19a.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-loop19-"));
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

test("19A census: exact stats, violations 0, counts, cap definitions", () => {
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
  console.log("Loop-19A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */, mapped: 1955 /* loop-36A +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */ /* loop-24A +8 */ /* loop-23A +16 */ /* loop-22A atomoxetine +2 calculable */, named: 119 /* loop-37A */, exceptionRows: 85 /* loop-34A quinidine +2 */ /* loop-31A oxcarbazepine +2 */ } /* loop-21A tetany +1 */ /* loop-20A splits +15, phosphorus exception +1 */);
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372);
  const nc = censusNonCalcRows(non);
  assert.deepEqual(nc.stats, { rows: 409 /* loop-34A +1 */ /* loop-30A glucagon x2 calculable */ /* loop-22A */, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* I 2026-12-20 */ /* loop-34A +2 */,
    populationNotEncodedInLabel: 12, unverifiedInLabel: 2 /* loop-34A -1 */,
    labelledInNotesOnly: 66 /* loop-30A */ /* loop-22A */ });
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */ /* loop-20A duplicate Senna removed */); // duplicate HCQ entry removed
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */ /* loop-24A +3 */ /* loop-23A +8 */ /* loop-21A tetany +1 */ /* loop-20A +7 */);
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */ /* loop-20A duplicate Senna removed */); // duplicate HCQ + pip-taz entries removed
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */ /* loop-24A +5 */ /* loop-23A +8 */ /* loop-20A +8 */);
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
  const noCap = (extra) => all.filter((r) =>
    r.maxSingleDose_num === undefined && r.maxDailyDose_num === undefined && extra(r)).length;
  assert.equal(all.length, 2074 /* 2026-12-20 G1+G2 */ /* loop-37A */ /* loop-24A */ /* loop-23A */ /* loop-22A */ /* loop-21A */ /* loop-20A */);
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

test("19A Wrong 1: phosphorus adult ceilings, rate limit, acute rows", () => {
  for (const rows of [get("fx-phosphorus-supplements").doses,
                      fget("f-phosphorus-supplements-tablet").dosing]) {
    assert.equal(rows.length, 4);
    assert.equal(rows[0].maxDailyDose_num, 2000);
    assert.match(rows[0].notes, /3\.1 mg\/kg\/hr/);
    assert.equal(rows[1].maxDailyDose_num, 4500);
    assert.deepEqual([rows[2].min, rows[2].max], [5, 10]);
    assert.deepEqual([rows[3].min, rows[3].max], [10, 20]);
    assert.match(rows[3].label, /under 1\.5 mg\/dL/);
  }
  const c = get("fx-phosphorus-supplements").doses;
  assert.equal(out(calculateDose(c[0], 70, 180)), "1050 – 2000 mg/day"); // was 1050-3150
  assert.equal(out(calculateDose(c[1], 70, 180)), "2100 – 4500 mg/day"); // was up to 6.3 g/day
  assert.equal(out(calculateFormularyDose(
    fget("f-phosphorus-supplements-tablet").dosing[0], 70, 180)), "1050 – 2000 mg/day");
});

test("19A Wrong 2: amphotericin B lipid complex indication split", () => {
  for (const rows of [get("fx-amphotericin-b-lipid-complex").doses,
                      fget("f-amphotericin-b-lipid-complex-ivInfusion").dosing]) {
    assert.equal(rows.length, 3);
    assert.equal(rows[0].value, 5);
    assert.match(rows[0].label, /other than candidiasis/);
    assert.deepEqual([rows[1].min, rows[1].max], [3, 5]);
    assert.match(rows[1].label, /candidiasis/);
    assert.equal(rows[2].value, 5);
    assert.match(rows[2].label, /cryptococcal meningitis.*flucytosine or fluconazole/);
  }
  assert.equal(out(calculateDose(get("fx-amphotericin-b-lipid-complex").doses[0], 70, 180)),
    "350 mg/day"); // non-candidiasis no longer offered 210
  // Adjacent find: liposomal cryptococcal is HL 6 mg/kg/day.
  assert.equal(get("amphotericin-b").doses[1].value, 6);
});

test("19A Wrong 3 + Misleading 1: carbinoxamine ceiling, age maxima, ER bands", () => {
  for (const rows of [get("fx-carbinoxamine").doses, fget("f-carbinoxamine-syrup").dosing]) {
    assert.equal(rows.length, 7);
    for (const r of rows) assert.equal(r.maxDailyDosePerKg_num, 0.4);
    assert.match(rows[0].label, /age alternative 1-2 mg\/dose/);
    assert.match(rows[1].label, /age alternative 2-4 mg\/dose/);
    assert.equal(rows[0].frequency, "Three to four times daily (TID-QID)");
    assert.deepEqual(rows.slice(2, 5).map((r) => [r.min, r.max]), [[3, 4], [3, 8], [6, 12]]);
  }
  const c = get("fx-carbinoxamine").doses;
  // 40 kg/15 yr: ceiling 16 mg/day now structured (was 8 mg QID / 16 mg BID uncapped).
  assert.equal(out(calculateDose(c[5], 40, 180)), "4 – 5.333 mg");
  assert.match(calculateDose(c[5], 40, 180).adultMaxLabel, /16 mg\/day/);
  assert.equal(out(calculateDose(c[6], 40, 180)), "6 – 8 mg");
  assert.equal(out(calculateDose(c[1], 50, 132)), "10 – 20 mg/day");
  assert.equal(out(calculateDose(c[2], 10, 30)), "2 mg"); // light child limited by ceiling
});

test("19A Misleading 2-3: lactulose frequency, HCQ frequency/duplicates", () => {
  for (const rows of [get("fx-lactulose").doses, fget("f-lactulose-syrup").dosing]) {
    assert.equal(rows.length, 3);
    assert.equal(rows[0].route, "Oral");
    assert.match(rows[0].frequency, /Once daily to twice daily/);
    assert.doesNotMatch(rows[0].notes, /1–3 mL\/kg\/day|two to three times/);
    assert.deepEqual([rows[2].min, rows[2].max], [40, 90]); // PSE child/adolescent
  }
  assert.equal(get("fx-hydroxychloroquine"), undefined); // duplicate removed
  assert.equal(fget("f-hydroxychloroquine-tab"), undefined);
  for (const rows of [get("fx-hydroxychloroquine-sulfate").doses,
                      fget("f-hydroxychloroquine-sulfate-syrup").dosing]) {
    assert.equal(rows.length, 3);
    assert.equal(rows[0].frequency, "Once weekly");
    assert.equal(rows[2].frequency, "Once daily to twice daily");
    assert.equal(rows[2].value, undefined); // no min+max+value row
  }
  assert.equal(out(calculateDose(get("fx-hydroxychloroquine-sulfate").doses[2], 20, 120)),
    "62 – 100 mg/day");
});

test("19A Misleading 4-5: cefiderocol gestation split, aminophylline mirror", () => {
  for (const rows of [get("fx-cefiderocol").doses, fget("f-cefiderocol-ivInfusion").dosing]) {
    assert.equal(rows.length, 4);
    assert.equal(rows[0].calculable, false);
    assert.equal(rows[1].calculable, false);
    assert.match(rows[1].notes, /under 32 wk gestation 40 mg\/kg\/dose/);
    assert.match(rows[1].notes, /must NOT be used for a 2-month-old under 32 wk/);
    assert.equal(rows[2].minAgeMonths, 3);
    assert.equal(rows[2].value, 60);
  }
  // 2-month-old can no longer calculate 60 mg/kg/dose.
  assert.equal(out(calculateDose(get("fx-cefiderocol").doses[2], 5, 2)), "—");
  assert.equal(out(calculateDose(get("fx-cefiderocol").doses[2], 5, 3)), "300 mg/dose");
  const calc = get("aminophylline").doses, form = fget("f-aminophylline-iv").dosing;
  assert.equal(calc.length, 8);
  assert.deepEqual(form.map((r) => r.label), calc.map((r) => r.label));
  assert.deepEqual([calc[0].min, calc[0].max], [5, 6]); // apnoea top of range on both
  assert.equal(calc[7].value, 0.2); // neonatal asthma infusion
  assert.equal(out(calculateFormularyDose(form[6], 1, 0)), "1 – 2 mg/dose");
});

test("19A Misleading 6: parser residuals", () => {
  const lo = (s) => declaredLowerInfo(s)?.value ?? null;
  const hi = (s) => declaredUpperBound(s);
  assert.equal(lo("not under 12 years"), 144); // was inverted upper 144
  assert.equal(hi("not under 12 years"), null);
  assert.equal(lo("not below 6 months"), 6);
  assert.deepEqual([lo("first year of life"), hi("first year of life")], [0, 12]);
  assert.deepEqual([lo("first 6 months of life"), hi("first 6 months of life")], [0, 6]);
  assert.equal(lo("over 12 years"), 156); // loop-13A convention, documented
  assert.equal(lo("12 years or older"), 144);
});

test("19A Minor 1-2: IM/IV routes, pentamidine indications", () => {
  for (const rows of [get("fx-droperidol").doses, fget("f-droperidol-ivInfusion").dosing]) {
    assert.match(rows[0].route, /IM\/IV/);
    assert.match(rows[0].frequency, /PRN.*sedation repeat in 15-30 min/);
  }
  for (const rows of [get("fx-hydralazine-hydrochloride").doses,
                      fget("f-hydralazine-hydrochloride-tablet").dosing]) {
    assert.equal(rows[0].route, "IM/IV");
    assert.match(rows[0].frequency, /PRN/);
  }
  for (const rows of [get("fx-ertapenem").doses, fget("f-ertapenem-ivInfusion").dosing])
    assert.equal(rows[0].route, "IV/IM");
  for (const rows of [get("fx-pentamidine-isethionate").doses,
                      fget("f-pentamidine-isethionate-nebulizer").dosing]) {
    assert.equal(rows.length, 7);
    assert.equal(rows[2].value, 4); // PCP treatment, no 2 mg/kg low end
    assert.match(rows[2].label, /PCP treatment/);
    assert.match(rows[3].label, /trypanosomiasis/);
    assert.match(rows[5].frequency, /Every other day/);
    assert.equal(rows[6].maxSingleDose_num, 300); // systemic prophylaxis
  }
});

test("19A Minor 3-4: frequency fields and gates", () => {
  for (const rows of [get("fx-infliximab").doses, fget("f-infliximab-ivInfusion").dosing]) {
    assert.equal(rows.length, 3);
    assert.match(rows[0].frequency, /Weeks 0, 2 and 6, then every 8 weeks/);
    assert.equal(rows[1].frequency, "Single dose");
    assert.match(rows[2].label, /JIA/);
  }
  assert.equal(get("ornidazole").doses[0].frequency, "Single dose");
  assert.match(get("ornidazole").doses[0].notes, /named source/);
  assert.equal(get("ornidazole").doses[0].maxSingleDose_num, 1500);
  assert.match(get("levosimendan").doses[0].frequency, /Continuous infusion over 24 hours/);
  // Famciclovir: weight gate only, duration on both surfaces.
  for (const rows of [get("fx-famciclovir").doses, fget("f-famciclovir-tablet").dosing]) {
    assert.equal(rows[0].minAgeMonths, undefined);
    assert.equal(rows[0].minWeightKg, 45);
    assert.match(rows[0].frequency, /7-10 days/);
  }
  assert.equal(out(calculateDose(get("fx-famciclovir").doses[0], 50, 60)), "500 mg");
  // Nitrofurantoin: exclusive 1 mo gate + prophylaxis + 12 yr rows, all mirrors.
  for (const rows of [get("fx-nitrofurantoin").doses, fget("f-nitrofurantoin-tab").dosing,
                      fget("f-nitrofurantoin-syrup").dosing]) {
    assert.equal(rows.length, 5);
    assert.equal(rows[0].minAgeExclusive, true);
    assert.match(rows[1].label, /UTI prophylaxis/);
    assert.match(rows[3].label, /dual-release/);
  }
  assert.equal(out(calculateDose(get("fx-nitrofurantoin").doses[0], 10, 1)), "—");
  assert.notEqual(out(calculateDose(get("fx-nitrofurantoin").doses[0], 10, 2)), "—");
  // Methadone: PRN in frequency, route in notes not narrowed to IV.
  for (const rows of [get("fx-methadone-hcl").doses, fget("f-methadone-hcl-syrup").dosing]) {
    assert.match(rows[0].frequency, /PRN/);
    assert.match(rows[0].notes, /PO, SC, IM or IV/);
    assert.doesNotMatch(rows[0].notes, /0\.7 mg\/kg\/day IV,/);
  }
});

test("19A Minor 5-6: desmopressin page, granisetron derived cap labelled", () => {
  for (const rows of [get("fx-desmopressin").doses, fget("f-desmopressin-acetate-tablet").dosing])
    for (const r of rows) assert.doesNotMatch(r.notes ?? "", /p\.950/);
  assert.match(fget("f-desmopressin-tab").dosing[0].label, /age 6 yr and over/); // M4: band label me, notes me nahi
  assert.match(fget("f-desmopressin-tab").dosing[0].notes, /Start 0\.2 mg PO at bedtime/);
  for (const rows of [get("fx-granisetron").doses, fget("f-granisetron-syrup").dosing]) {
    assert.match(rows[1].label, /DERIVED from HL adult PO ceiling/);
    assert.match(rows[1].notes, /HL states NO paediatric PO maximum/);
    assert.deepEqual([rows[1].maxSingleDose_num, rows[1].maxDailyDose_num], [1000, 2000]);
  }
});

test("19A sample offset-85: guanfacine/lansoprazole/mebendazole/methylphenidate", () => {
  for (const rows of [get("fx-guanfacine").doses, fget("f-guanfacine-tablet").dosing]) {
    assert.equal(rows.length, 4); // loop-23A ER age split
    assert.equal(rows[0].maxWeightKg, 45);
    assert.match(rows[0].frequency, /QHS/);
    assert.equal(rows[2].value, 1); // ER start, not IR 0.5
    assert.match(rows[2].notes, /max 4 mg\/24 hr/); assert.match(rows[3].notes, /max 7 mg\/24 hr/); // loop-23A ER split
  }
  for (const rows of [get("fx-lansoprazole").doses, fget("f-lansoprazole-syrup").dosing]) {
    assert.equal(rows.length, 5);
    assert.equal(rows[1].frequency, "Once daily to twice daily");
    assert.equal(rows[1].maxDailyDose_num, undefined); // child cap was on infant row
    assert.deepEqual([rows[2].min, rows[2].max, rows[2].maxDailyDose_num], [0.7, 3, 30]);
  }
  assert.equal(out(calculateFormularyDose(fget("f-lansoprazole-syrup").dosing[1], 10, 6)),
    "10 – 20 mg/day");
  for (const rows of [get("fx-mebendazole").doses, fget("f-mebendazole-tab").dosing]) {
    assert.match(rows[0].notes, /repeat in 2 wk if not cured/);
    assert.match(rows[0].notes, /500 mg PO once \(a separate regimen/);
    assert.equal(rows[0].maxSingleDose_num, undefined);
  }
  for (const rows of [get("fx-methylphenidate-hcl").doses,
                      fget("f-methylphenidate-hcl-syrup").dosing]) {
    assert.match(rows[0].frequency, /before breakfast and lunch/);
    assert.equal(rows[1].value, 18); // paediatric ER start; 36 is adult
    assert.equal(rows[2].value, 18); // loop-26A 13-17 yr ER start
    assert.equal(rows[3].calculable, false);
  }
});

test("19A sample offset-85: pip-taz/SPS/SMX-TMP/misc mirrors", () => {
  assert.equal(fget("f-pip-taz-iv"), undefined); // duplicate entry removed
  for (const rows of [get("piperacillin-tazobactam").doses,
                      fget("f-piperacillin-with-tazobactam-ivInfusion").dosing]) {
    assert.equal(rows.length, 7);
    assert.equal(rows[0].calculable, false); // neonatal PMA table
    assert.equal(rows[3].value, 100);
    assert.equal(rows[3].frequency, "Every 6 hours");
    assert.equal(rows[3].maxSingleDose_num, 4000);
    assert.equal(rows[4].maxSingleDose_num, 3000);
    assert.equal(rows[5].value, 3000);
    assert.deepEqual([rows[6].min, rows[6].max], [350, 600]); // CF
  }
  assert.equal(out(calculateDose(get("piperacillin-tazobactam").doses[3], 20, 60)),
    "2000 mg/dose (piperacillin component)");
  for (const rows of [get("fx-sodium-polystyrene-sulfonate").doses,
                      fget("f-sodium-polystyrene-sulfonate-syrup").dosing]) {
    assert.equal(rows[0].route, "Oral");
    assert.equal(rows[1].route, "Rectal");
    assert.equal(rows[1].maxSingleDose_num, 50);
  }
  for (const rows of [get("fx-sulfamethoxazole-and-trimethoprim").doses,
                      fget("f-sulfamethoxazole-and-trimethoprim-syrup").dosing]) {
    assert.equal(rows.length, 4);
    assert.equal(rows[3].unit, "mg/kg/day"); // UTI prophylaxis daily-total basis
    assert.match(rows[1].label, /severe infection/);
  }
  assert.doesNotMatch(get("fx-betamethasone").doses[0].notes, /mg\/kg\/day Oral/);
  assert.match(get("calcium-chloride").doses[0].frequency, /Every 10 min PRN/);
  assert.match(get("calcium-chloride").doses[0].route, /IV\/IO/);
  assert.equal(fget("f-amitriptyline-syrup").dosing[0].maxAgeMonths, 156);
  assert.equal(get("fx-amitriptyline").doses[0].maxDailyDosePerKg_num, 5);
  assert.equal(get("fx-cefotetan").doses.length, 7); // loop-36A IV/IM route split
  assert.equal(fget("f-cefotetan-ivInfusion").dosing.length, 7); // loop-36A IV/IM route split
  assert.equal(fget("f-propranolol-tab").dosing[1].maxDailyDosePerKg_num, 16);
});
