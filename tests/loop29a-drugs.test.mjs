/**
 * Loop-29A drugs regression tests (2026-12-12) — reaudit-loop28-1
 * Misleading 1-5 (KCl IV HL severe regimen, fosphenytoin maintenance
 * HL phenytoin age bands, digoxin IV neonatal maturity split, calcium
 * gluconate tetany adult ceiling, noradrenaline floor mirror), Minor
 * 1-3 (frequencies/notes, named-source labels, valproate string cap,
 * gate overlaps, haloperidol gate), plus sample-50 offset-205 harvest.
 * Run: TMPDIR=<writable> node --test tests/loop29a-drugs.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop29a-"));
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


test("29A census: exact stats, violations 0, counts, caps, frequency", () => {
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
  console.log("Loop-29A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  // Net +7 calculable mapped: fosphenytoin maintenance 1 row -> 7 HL
  // phenytoin age bands (+6), digoxin IV neonatal split (+1).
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
  assert.equal(noCap(() => true), 659 /* 2026-12-22 duplicate rows -2 */ /* I chloramphenicol x2 */ /* 2026-12-20 splits, HL no-max rows */ /* 2026-12-20 dextrose 25 g caps x2 */ /* loop-37A */); // was 698: +7 split rows, -5 structured caps
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined), 638 /* loop-37A */ /* loop-37A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined), 635 /* loop-37A */);
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose), 554 /* loop-37A */); // valproate string removed x3
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose
    && r.maxDailyDosePerKg_num === undefined), 477 /* loop-37A */);
  assert.equal(all.filter((r) => !r.frequency).length, 43 /* I VZIG x12 */); // was 69
  assert.equal(all.filter((r) => r.min !== undefined && r.max !== undefined
    && r.min > r.max).length, 0);
});

test("29A Misleading 1: KCl IV HL severe hypokalaemia regimen", () => {
  const k = get("potassium-chloride");
  const r = k.doses[0];
  assert.deepEqual([r.min, r.max, r.unit], [0.5, 1, "mEq/kg/dose"]); // was 0.25-0.5/hr
  assert.match(r.label, /Severe hypokalaemia IV correction/);
  assert.match(r.frequency, /over 1-2 hr at 0\.5 mEq\/kg\/hr/);
  assert.match(r.notes, /max IV infusion rate 1 mEq\/kg\/hr/);
  assert.match(r.notes, /central concentration 150-200 mEq\/L/);
  assert.match(r.notes, /20 figure is an adult ECG-monitor threshold, NOT a child cap/);
  assert.doesNotMatch(k.reference, /WHO/);
  assert.equal(out(calculateDose(r, 20, 60)), "10 – 20 mEq/dose");
  assert.equal(out(calculateDose(r, 50, 168)), "25 – 40 mEq/dose"); // disclosed 40 ceiling
  const f = fget("f-potassium-chloride-iv").dosing[0];
  assert.match(f.notes, /central concentration 150-200 mEq\/L/);
  assert.match(f.notes, /disclosed safety ceiling/);
});

test("29A Misleading 2 + Minor 1: fosphenytoin HL phenytoin age bands + loading rate", () => {
  const f = get("fosphenytoin").doses;
  assert.equal(f.length, 8);
  assert.match(f[0].frequency, /max 2 mg PE\/kg\/min, up to 150 mg PE\/min/);
  assert.match(f[0].notes, /see Phenytoin, 1 mg phenytoin = 1 mg PE/);
  assert.deepEqual(f.slice(1).map((r) => [r.min ?? r.value, r.max ?? r.value, r.minAgeMonths ?? 0]),
    [[4, 8, 0], [5, 5, 1], [8, 10, 6], [7.5, 9, 48], [7, 8, 84], [6, 7, 120], [4, 7, 204]]);
  assert.equal(out(calculateDose(f[1], 3, 0.5)), "12 – 24 mg PE/day"); // neonate usual
  assert.equal(out(calculateDose(f[3], 10, 12)), "80 – 100 mg PE/day"); // 6mo-3yr, was 40-60
  assert.equal(out(calculateDose(f[6], 50, 144)), "300 – 350 mg PE/day");
  assert.match(fget("f-phenytoin-iv").dosing[0].notes, /2 mg PE\/kg\/min up to 150 mg PE\/min/);
});

test("29A Misleading 3: digoxin IV neonatal premature/full-term split", () => {
  const d = get("digoxin").doses;
  assert.equal(d.length, 15);
  assert.deepEqual([d[5].min, d[5].max], [3, 4]);
  assert.match(d[5].label, /premature neonate/);
  assert.deepEqual([d[6].min, d[6].max], [6, 8]);
  assert.match(d[6].label, /full-term neonate/);
  assert.equal(out(calculateDose(d[5], 3, 0.5)), "9 – 12 mcg/day"); // was 9-24 merged
  assert.equal(out(calculateDose(d[6], 3, 0.5)), "18 – 24 mcg/day");
});

test("29A Misleading 4: calcium gluconate tetany adult ceiling", () => {
  const r = get("calcium-gluconate").doses[1];
  assert.deepEqual([r.maxSingleDose_num, r.adultMaxDose_num, r.maxDailyDosePerKg_num], [2000, 2000, 500]);
  assert.match(r.label, /max 2000 mg\/dose adult ceiling/);
  assert.match(r.notes, /disclosed safety ceiling/);
  assert.equal(out(calculateDose(r, 50, 168)), "2000 mg"); // was 5000-10000
  assert.equal(out(calculateDose(r, 10, 60)), "1000 – 2000 mg");
});

test("29A Misleading 5: noradrenaline formulary floor mirrors HL", () => {
  const r = fget("f-noradrenaline-inotrope").dosing[0];
  assert.deepEqual([r.min, r.max], [0.05, 2]); // was 0.01-2
  assert.match(r.label, /HL start 0\.05-0\.1 titrate to max 2/);
  assert.match(r.notes, /no lower unnamed protocol floor/);
  assert.equal(out(calculateFormularyDose(r, 20, 60)), "1 – 40 mcg/min"); // was 0.2-40
  assert.equal(get("norepinephrine").doses[0].min, 0.05);
  assert.equal(fget("f-norepinephrine-bitartrate-inotrope").dosing[0].min, 0.05);
});

test("29A Minor 1: ethosuximide/meropenem/dexamethasone frequency-notes", () => {
  const e = fget("f-ethosuximide-syrup").dosing[1];
  assert.match(e.frequency, /BID-TID/);
  assert.doesNotMatch(e.notes, /Oral, Twice daily/);
  for (const [r] of [[get("meropenem").doses[3]], [fget("f-meropenem-iv").dosing[3]]]) {
    assert.match(r.notes, /over 14 days old/);
    assert.doesNotMatch(r.notes, /q8h once over/);
  }
  const d = get("dexamethasone").doses[0];
  assert.equal(d.frequency, "Single dose");
  assert.equal(d.maxSingleDose_num, 16);
  assert.equal(out(calculateDose(d, 50, 168)), "16 mg");
});

test("29A Minor 2: named-source / component labels", () => {
  assert.match(get("budesonide-nebulized").doses[0].label, /WHO PF 2024; HL budesonide is asthma/);
  assert.match(fget("f-budesonide-neb").dosing[0].label, /WHO PF 2024.*HL/);
  assert.match(get("cephradine").doses[0].label, /product label; no HL monograph/);
  for (const rows of [get("fx-levocetirizine").doses, fget("f-levocetirizine-tab").dosing,
    fget("f-levocetirizine-syrup").dosing])
    for (const r of rows) assert.match(r.label, /product label/);
  assert.match(get("salbutamol").doses[2].label, /WHO PF 2024/);
  assert.match(get("gentamicin").doses[0].label, /Conventional — child over 1 mo, divided Q8 hr \(HL; TDM\)/); // K3: J7 unproven once-daily row removed
  assert.match(get("gentamicin").doses[0].notes, /once-daily.*no longer calculated|no longer calculated/);
  for (const rows of [get("fx-fexofenadine-pseudoephedrine").doses,
    fget("f-fexofenadine-pseudoephedrine-syrup").dosing])
    for (const r of rows.slice(1)) {
      assert.match(r.label, /component ONLY/);
      assert.match(r.label, /NOT the pseudoephedrine combination/);
    }
});

test("29A Minor 3: valproate/fluoxetine caps, gate overlaps, haloperidol", () => {
  for (const [r, calc] of [[get("fx-sodium-valproate").doses[0], calculateDose],
    [fget("f-sodiumvalproate-tab").dosing[0], calculateFormularyDose],
    [fget("f-sodiumvalproate-syrup").dosing[0], calculateFormularyDose]]) {
    assert.equal(r.maxDose, undefined); // HL states no 3000 ceiling
    assert.equal(r.maxDailyDosePerKg_num, 60);
    assert.match(r.notes, /NO 3000 mg\/day ceiling/);
    assert.match(r.notes, /100 mg\/kg\/day/);
    assert.equal(out(calc(r, 100, 168)), "3000 – 6000 mg/day"); // was capped 3000
  }
  for (const rows of [get("fx-fluoxetine-hydrochloride").doses,
    fget("f-fluoxetine-hydrochloride-syrup").dosing]) {
    assert.equal(rows[2].maxDailyDose_num, 60);
    assert.match(rows[2].notes, /structured 60 mg\/day ceiling/);
  }
  // Cholestyramine: 10-11 yr only the through-10th-year 10 g/day rows.
  const c = get("fx-cholestyramine").doses;
  assert.equal(c[3].minAgeMonths, 132);
  assert.equal(calculateDose(c[3], 40, 126).dose, "—");
  assert.equal(out(calculateDose(c[1], 40, 126)), "4800 mg/dose");
  assert.equal(out(calculateDose(c[3], 40, 132)), "4800 mg/dose");
  assert.equal(fget("f-cholestyramine-syrup").dosing[2].minAgeMonths, 132);
  // Calcitriol: exactly 60 mo only the 1-5 yr row (already partitioned).
  for (const [rows, calc] of [[get("fx-calcitriol").doses, calculateDose],
    [fget("f-calcitriol-syrup").dosing, calculateFormularyDose]]) {
    assert.match(rows[3].label, /exactly 60 mo uses the 1-5 yr row/);
    assert.equal(calc(rows[3], 20, 60).dose ?? calc(rows[3], 20, 60).calculated, "—");
    assert.equal(out(calc(rows[1], 20, 60)), "0.25 – 0.75 mcg/dose");
    assert.equal(out(calc(rows[3], 20, 61)), "0.5 – 2 mcg/dose");
  }
  for (const rows of [get("fx-haloperidol").doses, fget("f-haloperidol-syrup").dosing])
    for (const r of rows.slice(4)) {
      assert.equal(r.minAgeMonths, 156);
      assert.match(r.label, /156-mo gate; child rows run through the 12th year/);
    }
});

test("29A sample offset-205 harvest", () => {
  assert.match(get("bupivacaine").doses[1].label, /Marcaine product label/);
  assert.match(get("bupivacaine").doses[1].notes, /HL local-anaesthetic table lists higher/);
  const g = get("glucose-insulin").doses[0];
  assert.match(g.frequency, /Single IV infusion over 30 min/);
  assert.match(g.label, /HL front card/); assert.equal(g.value, 0.5); assert.equal(g.maxSingleDose_num, 25); // G1
  const m = fget("f-metformin-tab").dosing[0];
  assert.equal(m.maxDailyDose_num, 2000);
  assert.match(m.notes, /HL child 10-16 yr/);
  assert.match(get("prednisolone").doses[0].label, /Asthma exacerbation/);
  assert.match(get("prednisolone").doses[0].notes, /GINA age maxima are lower/);
  const s = fget("f-spironolactone-syrup").dosing[0];
  assert.equal((s.notes.match(/hypertension max lesser/g) || []).length, 1); // deduped
  assert.match(fget("f-morphine-sulfate-syrup").dosing[0].notes, /HL neonate analgesia/);
});
