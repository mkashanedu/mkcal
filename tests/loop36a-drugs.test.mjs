/**
 * Loop-36A drugs regression tests (2026-12-12) — reaudit-loop35-1
 * Minor 1-3 dataset-wide: empty indications filled both surfaces,
 * garbage/narrow indications replaced, fomepizole/metolazone
 * disclosure/cap, cefotetan route-specific ceilings, cefaclor
 * notes, sample-50 offset-289 harvest.
 * Run: TMPDIR=<writable> node --test tests/loop36a-drugs.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop36a-"));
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

test("36A census: exact stats, violations 0, counts, caps, frequency", () => {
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
  console.log("Loop-36A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  // Net +6 calculable mapped (cefotetan IV/IM route split, 3 rows
  // per surface).
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */, mapped: 1955, named: 119 /* loop-37A */, exceptionRows: 85 });
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372);
  const nc = censusNonCalcRows(non);
  assert.deepEqual(nc.stats, { rows: 409, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* I 2026-12-20 */,
    populationNotEncodedInLabel: 12, unverifiedInLabel: 2,
    labelledInNotesOnly: 66 });
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */);
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */);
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
  assert.equal(all.filter((r) => !r.frequency).length, 43 /* I VZIG x12 */);
  assert.equal(all.filter((r) => r.min !== undefined && r.max !== undefined
    && r.min > r.max).length, 0);
});

test("36A indications: none empty dataset-wide, garbage replaced both surfaces", () => {
  assert.equal(DRUGS.filter((d) => !d.indications?.length).length, 0);
  assert.equal(FORMULARY_DRUGS.filter((d) => !d.indications?.length).length, 0);
  for (const d of [...DRUGS, ...FORMULARY_DRUGS])
    for (const s of d.indications) assert.ok(String(s).trim().length > 2, d.id);
  for (const d of [...DRUGS, ...FORMULARY_DRUGS])
    assert.ok(!d.indications.some((s) => /^(EDTA Nebulization|IM DOSE|PO once daily|Oral liquid|IM\/IV|PO BID|QID PRN|IV infusion|Parenteral|Ointment|Treatment|Nebulized treatments)$/.test(s)), d.id);
  const pairs = [
    ["fx-cromolyn", "f-cromolyn-nebulizer", /Asthma prophylaxis/, /mastocytosis/i],
    ["fx-dimenhydrinate", "f-dimenhydrinate-syrup", /Motion sickness/, null],
    ["fx-oxcarbazepine", "f-oxcarbazepine-syrup", /Focal \(partial-onset\) seizures/, null],
    ["fx-prochlorperazine", "f-prochlorperazine-tablet", /Nausea and vomiting/, /Intractable migraine/],
    ["fx-pseudoephedrine", "f-pseudoephedrine-tablet", /Nasal congestion/, null],
    ["fx-cefuroxime-cefuroxime-axetil", "f-cefuroxime-iv-im-cefuroxime-axetil-po-tablet", /Pharyngitis/, /Urinary-tract/],
    ["fx-granisetron", "f-granisetron-syrup", /Chemotherapy-induced/, null],
    ["fx-penicillin-v-potassium", "f-penicillin-v-potassium-syrup", /Group A streptococcal pharyngitis/, null],
    ["fx-cetirizine-pseudoephedrine", "f-cetirizine-pseudoephedrine-syrup", /Allergic rhinitis with nasal congestion/, null],
    ["fx-fomepizole", "f-fomepizole-ivInfusion", /Ethylene glycol/, /Methanol/],
    ["fx-metolazone", "f-metolazone-syrup", /Oedema/, null],
    ["fx-cefotetan", "f-cefotetan-ivInfusion", /Intra-abdominal/, /Preoperative prophylaxis/],
  ];
  for (const [cid, fid, re1, re2] of pairs)
    for (const d of [get(cid), fget(fid)]) {
      assert.ok(d.indications.some((s) => re1.test(s)), d.id);
      if (re2) assert.ok(d.indications.some((s) => re2.test(s)), d.id);
      assert.ok(!d.indications.some((s) => /^(EDTA Nebulization|IM DOSE|PO once daily|Oral liquid|IM\/IV)$/.test(s)), d.id);
    }
});

test("36A fomepizole/metolazone/cefotetan/cefaclor", () => {
  for (const rows of [get("fx-fomepizole").doses, fget("f-fomepizole-ivInfusion").dosing])
    for (const r of rows) assert.match(r.label, /HL states no mg maximum — no structured cap/);
  assert.equal(out(calculateDose(get("fx-fomepizole").doses[0], 100, 180)), "1500 mg/dose");
  for (const r of [get("fx-metolazone").doses[0], fget("f-metolazone-syrup").dosing[0]]) {
    assert.equal(r.maxDailyDose_num, 20);
    assert.match(r.label, /HL states no child mg maximum; adult edema ceiling 20 mg\/day structured/);
  }
  assert.equal(out(calculateDose(get("fx-metolazone").doses[0], 100, 180)), "20 mg/day");
  assert.equal(out(calculateFormularyDose(fget("f-metolazone-syrup").dosing[0], 100, 180)), "20 mg/day");
  // Cefotetan route split: IV ceiling 6 g/day, IM ceiling 4 g/day structured.
  assert.equal(get("fx-cefotetan").doses.length, 7);
  assert.equal(fget("f-cefotetan-ivInfusion").dosing.length, 7);
  assert.deepEqual(get("fx-cefotetan").doses.slice(0, 6).map((r) => [r.route, r.maxDailyDose_num]),
    [["IV", 6000], ["IM", 4000], ["IV", 6000], ["IM", 4000], ["IV", 6000], ["IM", 4000]]);
  assert.deepEqual(fget("f-cefotetan-ivInfusion").dosing.slice(0, 6).map((r) => [r.route, r.maxDailyDose_num]),
    [["IV", 6000], ["IM", 4000], ["IV", 6000], ["IM", 4000], ["IV", 6000], ["IM", 4000]]);
  assert.equal(out(calculateDose(get("fx-cefotetan").doses[2], 150, 180)), "3000 mg/dose"); // severe IV
  assert.equal(out(calculateDose(get("fx-cefotetan").doses[3], 150, 180)), "2000 mg/dose"); // severe IM 4 g/day / 2
  assert.equal(out(calculateDose(get("fx-cefotetan").doses[5], 150, 180)), "2000 mg/dose"); // intra-abd IM
  assert.equal(out(calculateFormularyDose(fget("f-cefotetan-ivInfusion").dosing[2], 150, 180)), "6000 mg/day");
  assert.equal(out(calculateFormularyDose(fget("f-cefotetan-ivInfusion").dosing[3], 150, 180)), "4000 mg/day");
  const cef = get("cefaclor").doses[0];
  assert.equal(cef.maxDailyDose_num, 1000);
  assert.match(cef.notes, /BNF for Children\/product label; no Harriet Lane 24e monograph, Nelson 22e checked/);
  assert.match(cef.notes, /maximum 1 g\/day structured as 1000 mg\/day/);
  assert.equal(out(calculateDose(cef, 100, 180)), "1000 mg/day");
});

test("36A sample offset-289 harvest", () => {
  // Garbage/narrow indications from sample.
  for (const [cid, fid, re] of [
    ["fx-doxycycline", "f-doxycycline-syrup", /Bacterial infections/],
    ["fx-griseofulvin", "f-griseofulvin-syrup", /Dermatophyte/],
    ["fx-hydralazine-hydrochloride", "f-hydralazine-hydrochloride-tablet", /hypertension/i],
    ["fx-magnesium-hydroxide", "f-magnesium-hydroxide-tablet", /Constipation/],
    ["fx-sulfamethoxazole-and-trimethoprim", "f-sulfamethoxazole-and-trimethoprim-syrup", /Pneumocystis/],
    ["fx-terbinafine", "f-terbinafine-syrup", /Tinea capitis/],
    ["fx-ganciclovir", "f-ganciclovir-syrup", /Congenital CMV/],
    ["fx-quinidine", "f-quinidine-inotrope", /arrhythmias/i],
    ["fx-hydroxychloroquine-sulfate", "f-hydroxychloroquine-sulfate-syrup", /Malaria/],
    ["fx-minocycline", "f-minocycline-tablet", /Acne/],
  ]) for (const d of [get(cid), fget(fid)])
    assert.ok(d.indications.some((s) => re.test(s)), d.id);
  assert.ok(!get("fx-hydralazine-hydrochloride").indications.some((s) => s === "Edema"));
  // Structured caps from sample.
  for (const r of [get("fx-doxycycline").doses[1], fget("f-doxycycline-syrup").dosing[1]])
    assert.equal(r.maxDailyDose_num, 200);
  assert.equal(get("labetalol").doses[0].maxSingleDose_num, 40);
  assert.equal(out(calculateDose(get("labetalol").doses[0], 100, 180)), "20 – 40 mg");
  for (const r of [get("fx-terbinafine").doses[1], fget("f-terbinafine-syrup").dosing[1]])
    assert.deepEqual([r.maxSingleDose_num, r.maxDailyDose_num], [62.5, 62.5]);
  // No-maximum disclosures from sample, both surfaces.
  for (const [cid, fid, idx] of [
    ["fx-ceftaroline-fosamil", "f-ceftaroline-fosamil-ivInfusion", [0]],
    ["fx-infliximab", "f-infliximab-ivInfusion", [0, 1, 2]],
    ["fx-micafungin-sodium", "f-micafungin-sodium-ivInfusion", [0, 2]],
    ["fx-valganciclovir", "f-valganciclovir-syrup", [0]],
    ["fx-voriconazole", "f-voriconazole-syrup", [0, 1, 5, 6]],
    ["fx-ganciclovir", "f-ganciclovir-syrup", [0, 1, 2, 3, 4]],
    ["fx-sulfamethoxazole-and-trimethoprim", "f-sulfamethoxazole-and-trimethoprim-syrup", [1, 2, 3]],
  ]) for (const rows of [get(cid).doses, fget(fid).dosing])
    for (const i of idx) assert.match(rows[i].label, /HL states no mg maximum — no structured cap/, `${cid}[${i}]`);
});
