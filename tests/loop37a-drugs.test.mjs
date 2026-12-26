/**
 * Loop-37A drugs regression tests (2026-12-12) — reaudit-loop36-1
 * Minor 1-3: ipratropium nasal indications, clindamycin indication
 * de-duplication, cortisone monograph attribution, morphine bolus +
 * phenobarbital maintenance no-maximum disclosures, penicillamine
 * notes/structured cap/provenance + formulary mirror, sample-50
 * offset-301 harvest.
 * Run: TMPDIR=<writable> node --test tests/loop37a-drugs.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop37a-"));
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

test("37A census: exact stats, violations 0, counts, caps, frequency", () => {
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
  console.log("Loop-37A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  // Net +1 calculable named row (penicillamine formulary mirror).
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */, mapped: 1955, named: 119, exceptionRows: 85 });
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372);
  const nc = censusNonCalcRows(non);
  assert.deepEqual(nc.stats, { rows: 409, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* I 2026-12-20 */,
    populationNotEncodedInLabel: 12, unverifiedInLabel: 2,
    labelledInNotesOnly: 66 });
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */);
  assert.equal(FORMULARY_DRUGS.length, 484);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */);
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
  const noCap = (extra) => all.filter((r) =>
    r.maxSingleDose_num === undefined && r.maxDailyDose_num === undefined && extra(r)).length;
  assert.equal(all.length, 2074 /* 2026-12-20 G1+G2 */);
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

test("37A Minor 1: ipratropium nasal indications, clindamycin dedupe, cortisone attribution", () => {
  for (const d of [get("ipratropium"), fget("f-ipratropium-neb")]) {
    assert.ok(d.indications.some((s) => /Allergic and nonallergic rhinitis \(nasal spray rows\)/.test(s)), d.id);
    assert.ok(d.indications.some((s) => /Rhinitis with common cold \(nasal spray rows\)/.test(s)), d.id);
    assert.ok(d.indications.some((s) => /Seasonal-allergy rhinitis \(nasal spray rows\)/.test(s)), d.id);
    // 5 nasal-spray rows present on each surface.
    const rows = d.doses ?? d.dosing;
    assert.equal(rows.filter((r) => /nasal spray/i.test(r.route ?? "")).length, 5, d.id);
  }
  const clin = get("fx-clindamycin").indications;
  assert.equal(clin.length, 6);
  assert.equal(clin.filter((s) => /MRSA/.test(s)).length, 1);
  assert.equal(clin.filter((s) => /Osteomyelitis/.test(s)).length, 1);
  assert.equal(clin.filter((s) => /Streptococcal/.test(s)).length, 1);
  assert.equal(new Set(clin).size, clin.length);
  for (const d of [get("fx-cortisone-acetate"), fget("f-cortisone-acetate-tablet")]) {
    assert.ok(!d.indications.some((s) => /Adrenal insufficiency replacement \(monograph use\)/.test(s)), d.id);
    assert.ok(d.indications.some((s) => /Anti-inflammatory \/ immunosuppressive therapy \(HL monograph use/.test(s)), d.id);
  }
});

test("37A Minor 2: morphine bolus + phenobarbital maintenance disclosures", () => {
  for (const rows of [get("morphine").doses, fget("f-morphine-sulfate-syrup").dosing])
    for (const i of [0, 1, 2]) {
      assert.match(rows[i].label, DISC, `morphine[${i}]`);
      assert.equal(rows[i].maxSingleDose_num, undefined);
      assert.equal(rows[i].maxDailyDose_num, undefined);
    }
  assert.equal(out(calculateFormularyDose(fget("f-morphine-sulfate-syrup").dosing[0], 3, 0)), "0.15 – 0.3 mg/dose");
  // Phenobarbital maintenance: calc rows 2-6, tablet/syrup rows 0-4.
  for (const r of get("phenobarbital").doses.slice(2)) assert.match(r.label, DISC, r.label);
  for (const id of ["f-phenobarbital-tab", "f-phenobarbital-syrup"])
    for (const r of fget(id).dosing) assert.match(r.label, DISC, `${id} ${r.label}`);
  assert.equal(out(calculateDose(get("phenobarbital").doses[4], 30, 36)), "180 – 240 mg/day");
  assert.equal(out(calculateFormularyDose(fget("f-phenobarbital-syrup").dosing[2], 30, 36)), "180 – 240 mg/day");
});

test("37A Minor 3: penicillamine notes, structured cap, provenance mirror", () => {
  const calc = get("penicillamine").doses[0];
  const form = fget("f-penicillamine-tablet");
  assert.ok(form, "formulary mirror exists");
  const frow = form.dosing[0];
  for (const r of [calc, frow]) {
    assert.equal(r.maxDailyDose_num, 1000);
    assert.equal(r.maxDose, "1000 mg/day");
    assert.match(r.notes, /Named-source row \(no Harriet Lane 24e monograph\)/);
    assert.match(r.notes, /Nelson 22e Wilson disease child dose 20 mg\/kg\/day/);
    assert.match(r.notes, /maximum 1 g\/day structured as 1000 mg\/day/);
    assert.match(r.label, /named Nelson\/BNFc source; max 1000 mg\/day structured/);
  }
  assert.equal(calc.notes, frow.notes);
  assert.equal(calc.label, frow.label);
  assert.deepEqual(get("penicillamine").indications, form.indications);
  assert.equal(get("penicillamine").reference, form.reference);
  assert.equal(out(calculateDose(calc, 100, 180)), "1000 mg/day");
  assert.equal(out(calculateFormularyDose(frow, 100, 180)), "1000 mg/day");
});

test("37A sample offset-301 harvest", () => {
  // Chlorothiazide under-6-mo oral disclosure, both surfaces.
  for (const rows of [get("fx-chlorothiazide").doses, fget("f-chlorothiazide-syrup").dosing])
    assert.match(rows[0].label, /HL states no mg maximum — no structured cap for this age band/);
  // Clobazam HL daily ceilings structured, both surfaces.
  for (const rows of [get("fx-clobazam").doses, fget("f-clobazam-syrup").dosing]) {
    assert.deepEqual([rows[0].maxSingleDose_num, rows[0].maxDailyDose_num], [5, 20]);
    assert.deepEqual([rows[1].maxSingleDose_num, rows[1].maxDailyDose_num], [20, 40]);
  }
  // Epoetin CKD + prematurity disclosure labels, both surfaces.
  for (const rows of [get("fx-epoetin-alfa").doses, fget("f-epoetin-alfa-ivInfusion").dosing])
    for (const i of [0, 2]) assert.match(rows[i].label, /HL states no unit maximum — no structured cap/);
  // Guanfacine IR <=45 kg weight-banded maxima disclosure, both surfaces.
  for (const rows of [get("fx-guanfacine").doses, fget("f-guanfacine-tablet").dosing])
    assert.match(rows[0].label, /HL weight-banded max 2 mg\/day at 27-40\.5 kg, 3 mg\/day at 40\.5-45 kg/);
  // Cyclosporine single-dose pre-transplant disclosures, both surfaces.
  const cyc = "fx-cyclosporine-cyclosporine-microemulsion-cyclosporine-modified";
  for (const rows of [get(cyc).doses, fget(`f-${cyc.slice(3)}-syrup`).dosing])
    for (const i of [0, 2]) assert.match(rows[i].label, DISC);
  // Dipyridamole + insulin aspart provenance notes (calculator-only).
  const dip = get("dipyridamole").doses[0];
  assert.match(dip.notes, /Named-source row \(BNF for Children; no Harriet Lane 24e monograph, Nelson 22e checked\)/);
  assert.match(dip.label, /no structured cap/);
  const ins = get("insulin-aspart").doses[0];
  assert.match(ins.notes, /Named-source row \(ISPAD 2022/);
  assert.match(ins.label, /no structured cap — sliding scale only/);
  // Ketamine analgesic/ICU + levosimendan disclosures.
  assert.match(get("ketamine-analgesic").doses[0].label, /no structured cap/);
  assert.match(get("ketamine-analgesic").doses[0].notes, /no structured mg cap/);
  assert.match(get("ketamine-analgesic").doses[3].label, /titration range is its own ceiling, no structured cap/);
  assert.match(get("levosimendan").doses[0].label, /titration range is its own ceiling, no structured cap/);
});
