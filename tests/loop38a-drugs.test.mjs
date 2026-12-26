/**
 * Loop-38A drugs regression tests (2026-12-13) — final-audit1-clinical
 * Minor 1-3: ertapenem HL treatment indications, hydrochlorothiazide
 * formulary-notes frequency, cap disclosures/structured caps
 * (cyproheptadine, dexmedetomidine, imipramine,
 * fluticasone-salmeterol, gentamicin WHO row).
 * Run: TMPDIR=<writable> node --test tests/loop38a-drugs.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop38a-"));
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
const DISC = /HL states no mg maximum — no structured cap/;

test("38A census: exact stats, violations 0, counts, caps, frequency", () => {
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
  console.log("Loop-38A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  // Net +1 calculable named row (penicillamine formulary mirror).
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* J7 2026-12-20 splits minus unproven NC */, mapped: 1955, named: 119, exceptionRows: 85 });
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372 /* J7 PTU */);
  const nc = censusNonCalcRows(non);
  assert.deepEqual(nc.stats, { rows: 409, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* J7 unproven NC */,
    populationNotEncodedInLabel: 12, unverifiedInLabel: 2,
    labelledInNotesOnly: 66 });
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* J7 splits */);
  assert.equal(FORMULARY_DRUGS.length, 484);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* J7 splits */);
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
  const noCap = (extra) => all.filter((r) =>
    r.maxSingleDose_num === undefined && r.maxDailyDose_num === undefined && extra(r)).length;
  assert.equal(all.length, 2074 /* J7 */);
  assert.equal(noCap(() => true), 659 /* 2026-12-22 duplicate rows -2 */ /* I chloramphenicol x2 */ /* 2026-12-20 splits, HL no-max rows */ /* 2026-12-20 dextrose 25 g caps x2 */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined), 638);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined), 635);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose), 554);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose
    && r.maxDailyDosePerKg_num === undefined), 477);
  assert.equal(all.filter((r) => !r.frequency).length, 43 /* I VZIG x12 */);
  assert.equal(all.filter((r) => r.min !== undefined && r.max !== undefined
    && r.min > r.max).length, 0);
  assert.equal(DRUGS.filter((d) => !d.indications?.length).length, 0);
  assert.equal(FORMULARY_DRUGS.filter((d) => !d.indications?.length).length, 0);
});


test("38A Minor 1: ertapenem HL treatment indications, both surfaces", () => {
  for (const d of [get("fx-ertapenem"), fget("f-ertapenem-ivInfusion")]) {
    assert.equal(d.indications.length, 6, d.id);
    for (const s of [/Complicated intra-abdominal/, /skin\/skin-structure.*diabetic foot/,
      /Community-acquired pneumonia/, /Complicated urinary tract.*pyelonephritis/,
      /Acute pelvic infection/, /^Surgical prophylaxis$/])
      assert.ok(d.indications.some((x) => s.test(x)), `${d.id} ${s}`);
    const rows = d.doses ?? d.dosing;
    assert.deepEqual([rows[0].value, rows[0].frequency, rows[0].maxDailyDose_num],
      [15, "Every 12 hours", 1000], d.id);
  }
  assert.deepEqual(get("fx-ertapenem").indications,
    fget("f-ertapenem-ivInfusion").indications);
});

test("38A Minor 2: hydrochlorothiazide formulary notes frequency", () => {
  const rows = fget("f-hydrochlorothiazide-syrup").dosing
    .filter((r) => r.calculable !== false);
  assert.equal(rows.length, 4);
  for (const r of rows) {
    assert.equal(r.frequency, "Once daily to twice daily");
    assert.match(r.notes, /mg\/kg\/day Oral, Once daily to twice daily\./);
    assert.doesNotMatch(r.notes, /Oral, Once daily\./);
  }
  assert.equal(rows[0].maxDailyDose_num, 37.5);
});

test("38A Minor 3: cap disclosures / structured per-kg caps", () => {
  // Cyproheptadine 15 yr+: 0.5 mg/kg/day already structured per-kg;
  // label/notes now disclose the clamp on the fixed 12-16 mg/day range.
  for (const rows of [get("fx-cyproheptadine").doses, fget("f-cyproheptadine-syrup").dosing]) {
    assert.equal(rows[2].maxDailyDosePerKg_num, 0.5);
    assert.match(rows[2].label, /max 0\.5 mg\/kg\/day structured as per-kg daily cap/);
    assert.match(rows[2].label, /capped under 32 kg/);
    assert.match(rows[2].notes, /structured as the per-kg daily cap/);
  }
  assert.equal(out(calculateDose(get("fx-cyproheptadine").doses[2], 20, 180)), "10 mg/day");
  assert.equal(out(calculateFormularyDose(fget("f-cyproheptadine-syrup").dosing[2], 20, 180)), "10 mg/day");
  // Dexmedetomidine loading: no-cap disclosure in label, both surfaces.
  for (const r of [get("dexmedetomidine").doses[1], fget("f-dexmedetomidine-iv").dosing[0]]) {
    assert.match(r.label, /HL states no mcg maximum — no structured cap/);
    assert.equal(r.maxSingleDose_num, undefined);
    assert.equal(r.maxDailyDose_num, undefined);
  }
  // Imipramine titration max structured per-kg + label disclosure.
  for (const rows of [get("fx-imipramine").doses, fget("f-imipramine-tablet").dosing]) {
    assert.equal(rows[0].maxDailyDosePerKg_num, 5);
    assert.match(rows[0].label, /titration max 5 mg\/kg\/day structured as per-kg daily cap/);
    assert.match(rows[0].notes, /structured as the per-kg daily cap/);
  }
  // Fluticasone-salmeterol max strengths in labels, both surfaces.
  for (const rows of [get("fx-fluticasone-propionate-and-salmeterol").doses,
                      fget("f-fluticasone-propionate-and-salmeterol-nebulizer").dosing]) {
    assert.match(rows[0].label, /max 500\/50 one inhalation BID at 12 yr and over/);
    assert.match(rows[1].label, /max two inhalations BID of 230\/21/);
    assert.match(rows[2].label, /max 232\/14 one inhalation BID/);
    assert.deepEqual(rows.map((r) => r.value), [100, 90, 55]);
  }
  // J7: unproven gentamicin once-daily row replaced by HL conventional.
  const g = get("gentamicin").doses[0];
  assert.equal(g.value, 2.5);
  assert.match(g.label, /conventional|Conventional/);
  assert.match(g.notes, /7\.5 mg\/kg\/day divided q8h/);
  assert.equal(g.maxSingleDose_num, undefined);
  assert.equal(g.maxDailyDose_num, undefined);
});
