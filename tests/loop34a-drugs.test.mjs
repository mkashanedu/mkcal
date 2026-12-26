/**
 * Loop-34A drugs regression tests (2026-12-12) — reaudit-loop33-1
 * Minor 1-3 (label/gate/mirror, completeness, cap-disclosure),
 * sample-50 offset-265 harvest.
 * Run: TMPDIR=<writable> node --test tests/loop34a-drugs.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop34a-"));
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

test("34A census: exact stats, violations 0, counts, caps, frequency", () => {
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
  console.log("Loop-34A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  // Net +26 calculable mapped (dex cerebral loading calc+IV +2,
  // dex maintenance/Hib IV mirrors +2, ondansetron oral age rows
  // calc+form +4 and IV mirrors form +2, methylpred burst/IM/
  // spinal calc+form +12, anaphylaxis/pulse form mirrors +2,
  // propranolol haemangioma syrup mirrors +2);
  // exceptionRows +2 (quinidine maintenance 1-mo gates).
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */, mapped: 1955 /* loop-36A +6 */, named: 119 /* loop-37A */, exceptionRows: 85 });
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372);
  const nc = censusNonCalcRows(non);
  assert.deepEqual(nc.stats, { rows: 409, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* I 2026-12-20 */,
    populationNotEncodedInLabel: 12, unverifiedInLabel: 2,
    labelledInNotesOnly: 66 });
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */);
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */);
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

test("34A Minor 1: gates, frequency headline, indications, pulse source", () => {
  const prop = get("propranolol").doses;
  assert.equal(prop[4].minAgeMonths, 1.25); // 5 wk, HL/Hemangeol start
  assert.equal(prop[5].minAgeMonths, 1.25);
  assert.match(prop[4].label, /5 wk to 5 mo and at least 2 kg/);
  assert.equal(out(calculateDose(prop[4], 5, 1)), "—"); // 1 mo gated out
  assert.equal(out(calculateDose(prop[4], 5, 2)), "3 mg");
  const syrup = fget("f-propranolol-syrup").dosing;
  assert.equal(syrup.length, 4);
  assert.equal(syrup[2].minAgeMonths, 1.25);
  assert.match(syrup[3].label, /haemangioma maintenance/);
  for (const rows of [get("fx-quinidine").doses, fget("f-quinidine-inotrope").dosing]) {
    assert.equal(rows[2].minAgeMonths, 1); // matches loading gate
    assert.match(rows[2].label, /1 mo and over, MALARIA maintenance/);
  }
  assert.equal(out(calculateDose(get("fx-quinidine").doses[2], 20, 6)), "0.4 mg/min");
  const ond = get("ondansetron").doses;
  assert.equal(ond[0].frequency,
    "30 min before and 4 and 8 hr after emetogenic drugs, then every 4 hr PRN");
  assert.equal(ond[0].maxSingleDose_num, 8);
  assert.equal(out(calculateDose(ond[0], 60, 120)), "8 mg");
  // dexamethasone formulary indications now match rows present
  assert.ok(!fget("f-dexamethasone-tab").indications.some((s) => /meningitis \(adjunct/i.test(s)));
  assert.ok(!fget("f-dexamethasone-iv").indications.some((s) => /anaphylaxis/i.test(s)));
  assert.ok(fget("f-dexamethasone-iv").indications.some((s) => /cerebral/i.test(s)));
  const mp = get("methylprednisolone").doses;
  assert.equal(mp[3].maxSingleDose_num, 1000);
  assert.match(mp[3].notes, /Nelson 22e gives IV pulse.*30 mg\/kg\/day/);
  assert.match(mp[3].label, /HL monograph has no pulse figure/);
  assert.equal(out(calculateDose(mp[3], 100, 120)), "1000 mg");
  assert.match(fget("f-carbamazepine-syrup").dosing[1].label,
    /maintenance divided TID-QID for suspension/);
  assert.match(get("fx-loratadine").doses[0].notes, /HL loratadine: 6 yr and over/);
  assert.match(fget("f-levothyroxine-tab").dosing[1].notes, /HL age-banded/);
});

test("34A Minor 2: completeness rows (ondansetron oral, dex loading, methylpred)", () => {
  const ond = get("ondansetron").doses;
  assert.equal(ond.length, 5);
  assert.equal(ond[2].calculable, false); // BSA-banded oral
  assert.match(ond[2].label, /BSA-banded/);
  assert.equal(out(calculateDose(ond[3], 20, 72)), "4 mg/dose"); // 4-11 yr
  assert.equal(out(calculateDose(ond[4], 50, 156)), "8 mg/dose"); // 12 yr+
  const fsyrup = fget("f-ondansetron-syrup").dosing;
  assert.equal(fsyrup.length, 5);
  assert.equal(fsyrup[0].calculable, false);
  assert.match(fsyrup[3].label, /MODERATELY emetogenic.*NOT a syrup dose/);
  assert.match(fsyrup[4].label, /HIGHLY emetogenic.*NOT a syrup dose/);
  assert.equal(out(calculateFormularyDose(fsyrup[1], 20, 72)), "4 mg/dose");
  const dex = get("dexamethasone").doses;
  assert.equal(dex.length, 8);
  assert.match(dex[7].label, /cerebral edema LOADING/);
  assert.equal(out(calculateDose(dex[7], 20, 72)), "20 – 40 mg/dose");
  const fiv = fget("f-dexamethasone-iv").dosing;
  assert.equal(fiv.length, 7);
  assert.match(fiv[4].label, /cerebral edema LOADING/);
  assert.match(fiv[5].label, /cerebral edema maintenance/);
  assert.match(fiv[6].label, /H\. influenzae type b meningitis.*Nelson/);
  const mp = get("methylprednisolone").doses;
  assert.equal(mp.length, 11);
  assert.equal(out(calculateDose(mp[5], 20, 72)), "20 – 40 mg/day"); // burst ≤12
  assert.match(mp[6].label, /outpatient asthma burst fixed/);
  assert.equal(out(calculateDose(mp[7], 15, 36)), "112.5 mg/dose"); // IM ≤4 yr
  assert.equal(out(calculateDose(mp[7], 40, 36)), "240 mg/dose"); // capped
  assert.equal(out(calculateDose(mp[8], 30, 96)), "240 mg/dose"); // IM 5 yr+
  assert.equal(out(calculateDose(mp[9], 20, 72)), "600 mg/dose"); // spinal load
  assert.equal(out(calculateDose(mp[10], 20, 72)), "108 mg/hr"); // spinal inf
  const ftab = fget("f-methylprednisolone-tab").dosing;
  assert.equal(ftab.length, 11);
  assert.match(ftab[9].label, /Anaphylaxis adjunct.*NOT a tablet dose|Anaphylaxis adjunct/);
  assert.match(ftab[10].label, /Pulse therapy/);
  assert.equal(ftab[10].maxSingleDose_num, 1000);
});

test("34A Minor 3: cap disclosures", () => {
  for (const rows of [get("fx-pentamidine-isethionate").doses,
    fget("f-pentamidine-isethionate-nebulizer").dosing])
    for (const r of rows.slice(2, 6))
      assert.match(r.label, /HL states no treatment maximum — no structured cap/);
  assert.ok(!get("fx-pentamidine-isethionate").indications
    .some((s) => /hypnotic/i.test(s)));
  for (const r of [get("fx-methylene-blue").doses[0],
    fget("f-methylene-blue-ivInfusion").dosing[0]])
    assert.match(r.label, /HL states no maximum — no structured cap/);
  for (const r of [get("furosemide").doses[1],
    fget("f-furosemide-tab").dosing[0], fget("f-furosemide-syrup").dosing[0]])
    assert.match(r.label, /HL states no mg maximum — no structured cap/);
  assert.equal(out(calculateDose(get("furosemide").doses[1], 100, 120)), "200 mg");
});

test("34A sample offset-265 harvest", () => {
  const clon = get("fx-clonazepam").doses[0];
  assert.deepEqual([clon.min, clon.max], [0.01, 0.03]); // HL initial, not max
  assert.equal(clon.maxDailyDosePerKg_num, 0.05);
  assert.equal(out(calculateDose(clon, 20, 72)), "0.2 – 0.6 mg/day");
  assert.deepEqual([fget("f-clonazepam-tab").dosing[0].max,
    fget("f-clonazepam-syrup").dosing[0].max], [0.03, 0.03]);
  assert.deepEqual([get("fx-carbinoxamine").doses[2].maxSingleDose_num,
    get("fx-carbinoxamine").doses[2].maxDailyDose_num], [4, 8]);
  assert.deepEqual([get("fx-loratadine-pseudoephedrine").doses[0].maxSingleDose_num,
    get("fx-loratadine-pseudoephedrine").doses[0].maxDailyDose_num], [5, 10]);
  assert.equal(fget("f-olanzapine-tablet").dosing[0].maxSingleDose_num, 10);
  assert.equal(get("fx-gabapentin").doses[3].maxSingleDose_num, 300);
  assert.equal(get("fx-fluvoxamine").doses[2].maxSingleDose_num, 50);
  assert.match(get("fx-ceftazidime-with-avibactam").doses[2].label, /no structured cap/);
  assert.match(fget("f-phosphorus-supplements-tablet").dosing[2].label, /no structured cap/);
  assert.match(get("fx-propylthiouracil").doses[0].label, /no structured cap/);
  assert.match(get("hydrocortisone").doses[1].notes, /WHO PF 2024 named-source/);
  const pam = get("pamidronate").doses[0];
  assert.equal(pam.maxSingleDose_num, 90);
  assert.match(pam.frequency, /specialist protocol cycle/);
  assert.match(get("ivabradine").doses[0].notes, /FDA pediatric labeling/);
  assert.match(get("fx-levocetirizine").doses[1].notes, /Product-label/);
});
