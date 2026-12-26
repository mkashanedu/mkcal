/**
 * Loop-26A drugs regression tests (2026-12-12) — reaudit-loop25-1
 * Wrong 1 (glycopyrrolate reversal ratio cap), Misleading 1
 * (dexamethasone meningitis attribution -> Nelson 22e Hib regimen),
 * Minor 1-4 (clopidogrel age split, ciprofloxacin indication
 * split, isradipine BID-TID/daily ceiling, fluticasone >=12 yr
 * MDI/DPI split, hydroxocobalamin/propofol frequencies), plus
 * sample-50 offset-169 harvest (heparin line-patency concentration
 * non-calculable, methylphenidate ER age caps, cromoglycate
 * Q6-8 hr, omeprazole IV attribution).
 * Run: TMPDIR=<writable> node --test tests/loop26a-drugs.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop26a-"));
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

test("26A census: exact stats, violations 0, counts, caps, frequency", () => {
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
  console.log("Loop-26A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  // +8 calculable: clopidogrel +1 named, ciprofloxacin +5 mapped,
  // fluticasone +1, methylphenidate +2, heparin patency -1 mapped.
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */, mapped: 1955 /* loop-36A +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */, named: 119 /* loop-37A */, exceptionRows: 85 /* loop-34A quinidine +2 */ /* loop-31A oxcarbazepine +2 */ });
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372);
  const nc = censusNonCalcRows(non);
  assert.deepEqual(nc.stats, { rows: 409 /* loop-34A +1 */ /* loop-30A glucagon x2 calculable */, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* I 2026-12-20 */ /* loop-34A +2 */,
    populationNotEncodedInLabel: 12, unverifiedInLabel: 2 /* loop-34A -1 */,
    labelledInNotesOnly: 66 /* loop-30A */ });
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */);
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */);
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
  const noCap = (extra) => all.filter((r) =>
    r.maxSingleDose_num === undefined && r.maxDailyDose_num === undefined && extra(r)).length;
  assert.equal(all.length, 2074 /* 2026-12-20 G1+G2 */ /* loop-37A */);
  assert.equal(noCap(() => true), 659 /* 2026-12-22 duplicate rows -2 */ /* I chloramphenicol x2 */ /* 2026-12-20 splits, HL no-max rows */ /* 2026-12-20 dextrose 25 g caps x2 */ /* loop-37A */); // was 709
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined), 638 /* loop-37A */ /* loop-37A */); // was 673
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined), 635 /* loop-37A */); // was 670
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose), 554 /* loop-37A */); // was 585
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose
    && r.maxDailyDosePerKg_num === undefined), 477 /* loop-37A */); // was 512
  assert.equal(all.filter((r) => !r.frequency).length, 43 /* I VZIG x12 */); // was 91
  assert.equal(all.filter((r) => r.min !== undefined && r.max !== undefined
    && r.min > r.max).length, 0);
});

test("26A Wrong 1: glycopyrrolate reversal ratio, no 200 mcg cap", () => {
  const g = get("glycopyrrolate").doses;
  // Antisecretory row keeps the HL 200 mcg cap; reversal does not.
  assert.equal(g[0].maxSingleDose_num, 200);
  assert.match(g[0].frequency, /Single IV dose before ketamine/);
  assert.equal(out(calculateDose(g[0], 40, 144)), "160 – 200 mcg"); // I 2026-12-20: HL 4-10 mcg/kg, cap 200
  assert.equal(g[1].maxSingleDose_num, 1000); // DERIVED 5 mg neostigmine x 0.2
  assert.match(g[1].frequency, /Single IV dose with neostigmine/);
  assert.match(g[1].notes, /0\.2 mg IV for every 1 mg neostigmine/);
  assert.equal(out(calculateDose(g[1], 20, 120)), "200 mcg");
  assert.equal(out(calculateDose(g[1], 40, 144)), "400 mcg"); // was capped 200
  assert.equal(out(calculateDose(g[1], 120, 200)), "1000 mcg");
  const neo = get("neostigmine").doses[0];
  assert.equal(neo.maxSingleDose_num, 5);
  assert.match(neo.frequency, /Single IV dose with glycopyrrolate/);
  assert.equal(out(calculateDose(neo, 40, 144)), "2 – 2.8 mg");
  assert.equal(out(calculateDose(neo, 100, 200)), "5 mg");
});

test("26A Misleading 1: dexamethasone meningitis is Nelson Hib, 2 days", () => {
  const dex = get("dexamethasone");
  const m = dex.doses[1];
  assert.match(m.label, /H\. influenzae type b meningitis.*Nelson 22e/);
  assert.doesNotMatch(m.label, /\(HL\)/);
  assert.equal(m.frequency, "Every 6 hr × 2 days"); // Nelson, was x 4 days
  assert.deepEqual([m.minAgeMonths, m.minAgeExclusive], [1.5, true]); // over 6 weeks
  assert.match(m.notes, /no bacterial-meningitis regimen/);
  assert.match(dex.reference, /Nelson 22e Ch\.643/);
  assert.equal(out(calculateDose(m, 20, 12)), "3 mg/dose");
  assert.equal(out(calculateDose(m, 70, 180)), "10 mg/dose");
  assert.equal(calculateDose(m, 5, 1).dose, "—"); // under 6 weeks gated
});

test("26A Minor 1: clopidogrel split by first year", () => {
  const c = get("clopidogrel").doses;
  assert.equal(c.length, 2);
  assert.deepEqual(c.map((r) => [r.value, r.maxDailyDose_num]), [[0.2, 75], [1, 75]]);
  assert.equal(out(calculateDose(c[0], 8, 6)), "1.6 mg/day"); // was up to 8
  assert.equal(out(calculateDose(c[0], 8, 18)), "1.6 mg/day"); // G1 PICOLO boundary is 24 mo, not 12
  assert.equal(calculateDose(c[1], 8, 18).dose, "—");
  assert.equal(out(calculateDose(c[1], 20, 60)), "20 mg/day");
  assert.equal(out(calculateDose(c[1], 90, 180)), "75 mg/day");
});

test("26A Minor 2: ciprofloxacin indication split, both surfaces", () => {
  const c = get("fx-ciprofloxacin").doses;
  assert.deepEqual(c.slice(0, 3).map((r) => out(calculateDose(r, 40, 120))),
    ["400 mg/dose", "600 – 750 mg/dose", "400 – 750 mg/dose"]);
  assert.match(c[2].label, /complicated UTI\/pyelonephritis/);
  assert.match(c[2].notes, /no HL 20-30 mg\/kg\/day UTI band/);
  for (const id of ["f-ciprofloxacin-tab", "f-ciprofloxacin-syrup"]) {
    const f = fget(id).dosing;
    assert.equal(f.length, 3, id);
    assert.deepEqual(f.map((r) => [r.value ?? null, r.min ?? null, r.max ?? null,
      r.maxDailyDose_num, r.maxSingleDose_num ?? null]),
      [[20, null, null, 1000, null], [null, 30, 40, 1500, null],
       [null, 20, 40, 1500, null]], id);
    assert.deepEqual(f.map((r) => out(calculateFormularyDose(r, 40, 120))),
      ["800 mg/day", "1200 – 1500 mg/day", "800 – 1500 mg/day"], id);
    assert.match(f[2].notes, /no HL 20-30 mg\/kg\/day UTI band/);
  }
});

test("26A Minor 3: isradipine BID-TID/daily ceiling, fluticasone split", () => {
  for (const rows of [get("fx-isradipine").doses, fget("f-isradipine-syrup").dosing]) {
    assert.match(rows[0].frequency, /BID-TID/);
    assert.deepEqual([rows[0].maxDailyDose_num, rows[0].maxDailyDosePerKg_num,
      rows[0].maxSingleDose_num ?? null], [10, 0.6, null]);
  }
  assert.equal(out(calculateDose(get("fx-isradipine").doses[0], 70, 180)),
    "3.5 – 5 mg/dose");
  const f = get("fx-fluticasone-propionate").doses;
  assert.equal(f.length, 4);
  assert.deepEqual(f.slice(2).map((r) => [r.route, r.min, r.max,
    r.maxSingleDose_num, r.maxDailyDose_num]),
    [["Inhaled (MDI)", 88, 220, 440, 880],
     ["Inhaled (DPI)", 100, 250, 1000, 2000]]);
});

test("26A Minor 4: hydroxocobalamin/propofol frequencies structured", () => {
  const h = get("hydroxocobalamin").doses[0];
  assert.match(h.frequency, /Single IV dose over 15 min/);
  assert.equal(h.maxSingleDose_num, 5000);
  assert.equal(out(calculateDose(h, 80, 180)), "5000 mg");
  assert.deepEqual(get("propofol").doses.map((r) => r.frequency),
    ["Single IV dose, titrate to effect",
     "Continuous IV infusion, titrate to effect (max 48 hr)"]);
});

test("26A sample offset-169: heparin/methylphenidate/cromoglycate/omeprazole", () => {
  const hep = get("heparin").doses[3];
  assert.equal(hep.calculable, false);
  assert.match(hep.unit, /units\/mL in line fluid/);
  assert.match(hep.label, /NOT units\/kg\/hr/);
  assert.equal(calculateDose(hep, 10, 24).dose, "See notes");
  for (const rows of [get("fx-methylphenidate-hcl").doses,
    fget("f-methylphenidate-hcl-syrup").dosing]) {
    assert.deepEqual([rows[1].maxDailyDose_num, rows[1].minAgeMonths,
      rows[1].maxAgeMonths], [54, 72, 156]);
    assert.deepEqual([rows[2].maxDailyDose_num, rows[2].maxDailyDosePerKg_num,
      rows[2].minAgeMonths, rows[2].maxAgeMonths], [72, 2, 156, 216]);
    assert.equal(rows[3].calculable, false);
  }
  for (const rows of [get("fx-sodium-cromoglycate").doses,
    fget("f-sodium-cromoglycate-neb").dosing]) {
    assert.match(rows[0].frequency, /Every 6-8 hours.*10-15 min pre-exercise/);
    assert.deepEqual([rows[0].maxSingleDose_num, rows[0].maxDailyDose_num], [20, 80]);
  }
  for (const d of [get("fx-omeprazole-iv"), fget("f-omeprazole-iv")]) {
    assert.match(d.reference, /named source.*no HL IV dose/);
    assert.match((d.doses ?? d.dosing)[0].notes, /not an HL/);
  }
});
