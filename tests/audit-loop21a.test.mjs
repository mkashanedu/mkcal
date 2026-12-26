/**
 * Loop-21A audit regression tests (2026-12-12) — reaudit-loop20-1
 * Wrong 1 (calcium gluconate hyperkalaemia HL 60 mg/kg, tetany
 * 100-200 separate row, Nelson 100 mg/kg noted), Misleading 2
 * (calculator glucagon nasal route Intranasal mirror, ketoconazole
 * HL 400 mg/day cap structured), Minor 6 (olanzapine bipolar-I
 * indication, paracetamol rectal Q4-6 hr max 5 doses/24 hr,
 * anakinra/imipramine/atropine labels, sampled frequencies,
 * betamethasone/furosemide/paromomycin mirror residuals, parser
 * month epsilon), plus sample-50 offset-109 cap harvest.
 * Run: TMPDIR=<writable> node --test tests/audit-loop21a.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-loop21-"));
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

test("21A census: exact stats, violations 0, counts, cap definitions", () => {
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
  console.log("Loop-21A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  // +1 calculable row: calcium gluconate tetany split out of hyperkalaemia.
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */, mapped: 1955 /* loop-36A +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */ /* loop-24A +8 */ /* loop-23A +16 */ /* loop-22A atomoxetine +2 calculable */, named: 119 /* loop-37A */, exceptionRows: 85 /* loop-34A quinidine +2 */ /* loop-31A oxcarbazepine +2 */ });
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372);
  const nc = censusNonCalcRows(non);
  assert.deepEqual(nc.stats, { rows: 409 /* loop-34A +1 */ /* loop-30A glucagon x2 calculable */ /* loop-22A */, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* I 2026-12-20 */ /* loop-34A +2 */,
    populationNotEncodedInLabel: 12, unverifiedInLabel: 2 /* loop-34A -1 */,
    labelledInNotesOnly: 66 /* loop-30A */ /* loop-22A */ });
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */ /* loop-24A +3 */ /* loop-23A +8 */); // +1 tetany row
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */ /* loop-24A +5 */ /* loop-23A +8 */);
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
  const noCap = (extra) => all.filter((r) =>
    r.maxSingleDose_num === undefined && r.maxDailyDose_num === undefined && extra(r)).length;
  assert.equal(all.length, 2074 /* 2026-12-20 G1+G2 */ /* loop-37A */ /* loop-24A */ /* loop-23A */ /* loop-22A */);
  assert.equal(noCap(() => true), 659 /* 2026-12-22 duplicate rows -2 */ /* I chloramphenicol x2 */ /* 2026-12-20 splits, HL no-max rows */ /* 2026-12-20 dextrose 25 g caps x2 */ /* loop-37A */ /* loop-36A */ /* loop-24A */ /* loop-23A */ /* loop-22A */); // was 844
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined), 638 /* loop-37A */ /* loop-37A */ /* loop-36A */ /* loop-24A */ /* loop-23A */ /* loop-22A */); // was 805
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined), 635 /* loop-37A */ /* loop-36A */ /* loop-24A */ /* loop-23A */ /* loop-22A */); // was 802
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose), 554 /* loop-37A */ /* loop-36A */ /* loop-23A */ /* loop-22A */); // was 741
  assert.equal(noCap((r) => r.adultMaxDose_num === undefined
    && r.maxCumulativeDose_num === undefined && !r.maxDose
    && r.maxDailyDosePerKg_num === undefined), 477 /* loop-37A */ /* loop-36A */ /* loop-23A */ /* loop-22A */); // was 695
  assert.equal(all.filter((r) => !r.frequency).length, 43 /* I VZIG x12 */ /* loop-24A */ /* loop-23A */ /* loop-22A */); // was 163
});

test("21A Wrong 1: calcium gluconate hyperkalaemia HL 60, tetany separate", () => {
  const c = get("calcium-gluconate").doses;
  assert.equal(c.length, 3);
  assert.equal(c[0].value, 60); // HL resuscitation table, was 100-200 tetany range
  assert.equal(c[0].min, undefined);
  assert.match(c[0].label, /Hyperkalaemia with ECG changes.*HL resuscitation table 60 mg\/kg/);
  assert.match(c[0].notes, /Nelson 22e severe hyperkalaemia.*100 mg\/kg\/dose \(max 3000 mg\)/);
  assert.equal(c[0].maxSingleDose_num, 3000); // was 2000
  assert.equal(out(calculateDose(c[0], 10, 60)), "600 mg"); // was 1000-2000
  assert.equal(out(calculateDose(c[0], 70, 180)), "3000 mg"); // cap binds
  assert.deepEqual([c[1].min, c[1].max], [100, 200]); // tetany range, own row
  assert.match(c[1].label, /Tetany due to hypocalcaemia.*NOT hyperkalaemia/);
  assert.match(c[1].frequency, /may repeat 6 hr later/);
  assert.equal(c[1].maxDailyDosePerKg_num, 500);
  assert.equal(out(calculateDose(c[1], 10, 60)), "1000 – 2000 mg");
  assert.match(c[2].label, /Symptomatic hypocalcaemia.*Nelson/);
  assert.deepEqual([c[2].min, c[2].max, c[2].maxSingleDose_num], [50, 100, 2000]);
});

test("21A Misleading 1-2: glucagon nasal calc mirror, ketoconazole cap", () => {
  const g = get("fx-glucagon-hcl").doses;
  assert.equal(g[2].route, "Intranasal"); // was IM/SC/IV
  assert.match(g[2].label, /Nasal glucagon 3 mg intranasal — age 4 yr and over/);
  assert.match(g[2].frequency, /Single intranasal dose; may repeat once after 15 minutes/);
  assert.equal(g[2].maxSingleDose_num, 3);
  assert.doesNotMatch(g[2].notes, /3 mg IM\/SC\/IV/);
  assert.match(g[0].frequency, /Every 15-20 minutes PRN/); // mirror of formulary row
  assert.equal(g[0].maxSingleDose_num, 0.5);
  for (const rows of [get("fx-ketoconazole").doses, fget("f-ketoconazole-syrup").dosing]) {
    assert.equal(rows[0].maxDailyDose_num, 400); // HL max all ages, structured
    assert.match(rows[0].label, /max 400 mg\/day/);
  }
  assert.equal(out(calculateDose(get("fx-ketoconazole").doses[0], 70, 180)),
    "231 – 400 mg/day"); // was 231-462 above HL maximum
});

test("21A Minor 1-3: olanzapine, paracetamol rectal, labels", () => {
  for (const rows of [get("fx-olanzapine").doses, fget("f-olanzapine-tablet").dosing]) {
    assert.match(rows[2].label, /Bipolar I starting dose — age 6 yr and over/);
    assert.match(rows[2].notes, /bipolar I: child 6-12 yr start 2\.5 mg/);
    assert.match(rows[1].label, /Bipolar I starting dose — young child 4-6 yr/);
  }
  const p = get("paracetamol").doses;
  assert.equal(p[7].frequency, "Every 4–6 hr, max 5 doses/24 hr"); // K3: J7 fixed IV rows shifted indices; rectal
  assert.match(p[7].notes, /do not exceed 5 doses in 24 hours/);
  assert.equal(p[6].frequency, "Every 4–6 hr, max 5 doses/24 hr"); // oral
  assert.equal(fget("f-paracetamol-tab").dosing[0].frequency,
    "Every 4–6 hr, max 5 doses/day"); // was max 4
  for (const rows of [get("fx-anakinra").doses, fget("f-anakinra-ivInfusion").dosing]) {
    assert.match(rows[0].label, /CINCA\/NOMID-type and DIRA starting dose/);
    assert.match(rows[0].notes, /JIA maxima differ/);
    assert.match(rows[0].notes, /max 4 mg\/kg\/dose up to 200 mg\/dose/);
  }
  for (const rows of [get("fx-imipramine").doses, fget("f-imipramine-tablet").dosing]) {
    assert.match(rows[2].label, /^MAXIMUM ONLY \(not a starting dose\)/);
    assert.match(rows[3].label, /^MAXIMUM ONLY \(not a starting dose\)/);
    assert.match(rows[3].notes, /start at 10-25 mg QHS/);
    assert.equal(rows[3].value, 75); // figure unchanged, labelling only
  }
  const a = get("atropine").doses[0];
  assert.match(a.label, /PALS max 0\.5 mg\/dose; HL adolescent max 1 mg\/dose, 2 mg total/);
  assert.equal(a.maxSingleDose_num, 0.5); // conservative PALS cap kept
  assert.match(a.frequency, /repeat once after 5 min/);
});

test("21A Minor 4-6: frequencies, mirror residuals, parser epsilon", () => {
  for (const rows of [get("fx-bismuth-subsalicylate").doses,
                      fget("f-bismuth-subsalicylate-tablet").dosing]) {
    assert.equal(rows[0].frequency, "Every 30 min to 1 hr PRN, max 8 doses/24 hr");
    assert.equal(rows[0].maxDailyDose_num, 4192); // derived 8 x 524
  }
  for (const r of get("dopamine").doses)
    assert.match(r.frequency, /Continuous IV infusion/);
  assert.match(get("magnesium-asthma").doses[0].frequency, /Single IV dose over 20 min/);
  assert.match(fget("f-magnesium-sulfate-iv").dosing[0].frequency, /Single IV dose/);
  assert.equal(get("midazolam").doses[3].frequency, "Single intranasal dose; seizure-cluster repeat once after 10 min if no response (HL)"); // loop-27A
  assert.equal(get("midazolam").doses[4].frequency, "Single buccal dose");
  assert.match(get("phenobarbital").doses[0].frequency, /Single loading dose IV/);
  assert.match(fget("f-phenobarbital-iv").dosing[0].frequency, /Single loading dose IV/);
  // Mirror residuals.
  assert.equal(fget("f-betamethasone-syrup").dosing[0].maxDailyDose_num, 9);
  assert.equal(get("fx-betamethasone").doses[0].maxDailyDose_num, 9);
  assert.match(get("furosemide").doses[1].maxDose, /6 mg\/kg\/dose/);
  assert.match(fget("f-furosemide-syrup").dosing[0].maxDose, /6 mg\/kg\/dose/);
  assert.match(fget("f-furosemide-tab").dosing[0].maxDose, /6 mg\/kg\/dose/);
  assert.match(get("furosemide").doses[2].frequency, /Continuous IV infusion/);
  const pa = get("fx-paromomycin-sulfate").doses;
  assert.match(pa[0].label, /intestinal amebiasis\/giardiasis/);
  assert.match(pa[1].label, /cryptosporidiosis/);
  assert.doesNotMatch(pa[1].label, /combination therapy/);
  assert.match(pa[1].frequency, /BID-QID/);
  assert.equal(pa[1].maxDailyDose_num, 2000);
  // Parser epsilon: through-that-month integer, no 6.001.
  assert.equal(declaredUpperBound("not over 6 months"), 7);
  assert.equal(declaredUpperBound("no older than 6 months"), 7);
  assert.equal(declaredUpperBound("not over 12 years"), 156);
  assert.equal(declaredUpperBound("6 mo and under"), 6.001); // live exact-ceiling form kept
  assert.equal(declaredLowerInfo("not over 6 months"), null);
});

test("21A sample offset-109: cap harvest, rocuronium, loratadine", () => {
  // Per-kg ceilings structured (sampled row + mirror).
  assert.equal(fget("f-amoxicillin-clavulanic-acid-syrup").dosing[2].maxDailyDosePerKg_num, 90);
  assert.equal(get("fx-amoxicillin-clavulanic-acid").doses[2].maxDailyDosePerKg_num, 90);
  assert.equal(get("fx-cannabidiol").doses[0].maxDailyDosePerKg_num, 20); // HL max
  assert.equal(fget("f-cannabidiol-syrup").dosing[1].maxDailyDosePerKg_num, 20);
  assert.equal(get("fx-carvedilol").doses[0].maxDailyDosePerKg_num, 1);
  assert.equal(get("fx-carvedilol").doses[0].maxDailyDose_num, 50);
  assert.equal(fget("f-carvedilol-syrup").dosing[0].maxDailyDose_num, 50);
  assert.equal(fget("f-deferoxamine-mesylate-ivInfusion").dosing[2].maxDailyDosePerKg_num, 40);
  assert.equal(get("fx-isotretinoin").doses[0].maxDailyDosePerKg_num, 2);
  assert.equal(get("fx-ribavirin").doses[0].maxDailyDosePerKg_num, 15);
  assert.equal(get("phenobarbital").doses[6].maxDailyDosePerKg_num, 3);
  assert.equal(get("propranolol").doses[5].maxDailyDosePerKg_num, 3.4);
  assert.equal(get("immunoglobulin-ivig").doses[1].maxDailyDosePerKg_num, 2000);
  // Fixed-dose caps structured.
  assert.equal(get("fx-dornase-alfa-dnase").doses[0].maxSingleDose_num, 2.5);
  assert.equal(get("fx-fexofenadine-pseudoephedrine").doses[0].maxDailyDose_num, 180);
  assert.equal(fget("f-fluticasone-furoate-vilanterol-nebulizer").dosing[0].maxDailyDose_num, 50);
  assert.equal(fget("f-letermovir-tablet").dosing[0].maxDailyDose_num, 480);
  assert.equal(get("fx-mefloquine-hcl").doses[0].maxSingleDose_num, 50); // weight-bounded
  assert.equal(fget("f-methylphenidate-hcl-syrup").dosing[1].maxDailyDose_num, 54); // loop-26A 6-12 yr cap
  assert.equal(fget("f-methylphenidate-hcl-syrup").dosing[2].maxDailyDose_num, 72); // 13-17 yr
  assert.equal(get("naloxone").doses[1].maxSingleDose_num, 0.1); // first-dose max
  assert.equal(get("fx-nitrofurantoin").doses[3].maxDailyDose_num, 200);
  assert.equal(fget("f-nitrofurantoin-tab").dosing[3].maxDailyDose_num, 200);
  assert.equal(fget("f-penicillin-v-potassium-syrup").dosing[2].maxDailyDose_num, 1500);
  // Loratadine 2-5 yr ceiling is 5, not the adult 10.
  assert.equal(get("fx-loratadine").doses[1].maxDailyDose_num, 5);
  assert.equal(fget("f-loratadine-syrup").dosing[0].maxDailyDose_num, 5);
  // Rocuronium: infusion frequency copy-error fixed; non-HL mg cap
  // strings removed (HL states no mg cap), figures unchanged.
  const r = get("rocuronium").doses;
  assert.match(r[4].frequency, /Continuous IV infusion/); // G1: maintenance band split inserted a row
  assert.equal(r[0].maxDose, undefined);
  assert.equal(r[1].maxDose, undefined);
  assert.match(r[1].notes, /HL states no mg cap/);
  assert.equal(out(calculateDose(r[1], 20, 72)), "12 mg");
});
