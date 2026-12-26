/**
 * Loop-15A audit regression tests (2026-12-12) — reaudit-loop14-1
 * Wrong 2 / Misleading 7 / Minor 4: phentolamine SC weight-banded
 * table (total max 5 mg), imipramine depression gate 8 yr +
 * enuresis QHS/maxima, non-calculable tiers label-only,
 * almotriptan repeat/cap, sertraline adolescent starting doses,
 * HCTZ formulary frequency + 12/13-yr boundary labels,
 * fluticasone MDI max 88 numeric (MDI/DPI split), parser
 * residuals (toddler/below/birthday/adults-children/0-28 days/
 * 18-and-under), cholestyramine/carvedilol/thioridazine notes,
 * minors (ketorolac partition, sumatriptan-naproxen frequency,
 * magnesium oxide TID-QID, chlorothiazide IV maxima), plus
 * sample-50 offset-37 finds (haloperidol oral/IM conflation,
 * fluticasone-salmeterol per-puff vs dose, digoxin TDD wording,
 * ciclesonide GINA bands, lithium/bumetanide frequency,
 * cetirizine 12-23 mo BID split, deferoxamine daily cap,
 * nifedipine initial cap, phenazopyridine label, rifabutin
 * indication, streptomycin calc split, atropine ET label,
 * tacrolimus organ labels).
 * Run: TMPDIR=<writable> node --test tests/audit-loop15a.test.mjs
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
  declaredLowerBound, declaredLowerInfo, declaredUpperBound,
} from "./hl-census.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-loop15-"));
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
const censusAll = () => {
  const rows = [], non = [];
  for (const [ds, arr, key] of [["calc", DRUGS, "doses"], ["form", FORMULARY_DRUGS, "dosing"]])
    for (const d of arr) d[key].forEach((r, i) => {
      if (r.calculable === false) {
        non.push({ ds, id: d.id, index: i, label: r.label, frequency: r.frequency, notes: r.notes });
        return;
      }
      rows.push({ ds, id: d.id, index: i, name: d.name, reference: d.reference, label: r.label,
        gate: r.minAgeMonths ?? 0, exclusive: !!r.minAgeExclusive,
        maxAge: r.maxAgeMonths, maxExclusive: !!r.maxAgeExclusive });
    });
  return { rows, non };
};

test("15A census: exact stats, violations 0, non-calc tiers label-only", () => {
  const { rows, non } = censusAll();
  const { stats, violations } = censusRows(rows, bands);
  console.log("Loop-15A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */, mapped: 1955 /* loop-36A +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */ /* loop-24A +8 */ /* loop-23A +16 */ /* loop-22A atomoxetine +2 calculable */, named: 119 /* loop-37A */, exceptionRows: 85 /* loop-34A quinidine +2 */ /* loop-31A oxcarbazepine +2 */ } /* loop-21A tetany +1 */ /* loop-20A */ /* loop-19A splits +72 */ /* loop-18A splits +61, domperidone duplicate -1 named */ /* loop-17A splits +30 */); // loop-16A superseded counts
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372 /* loop-19A +16 */ /* loop-18A +130 */ /* loop-17A +48 */); // loop-16A
  const nc = censusNonCalcRows(non);
  assert.deepEqual(nc.stats, { rows: 409 /* loop-34A +1 */ /* loop-30A glucagon x2 calculable */ /* loop-22A */, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* I 2026-12-20 */ /* loop-34A +2 */, /* loop-18A */ /* loop-17A */
    populationNotEncodedInLabel: 12 /* loop-17A */, unverifiedInLabel: 2 /* loop-34A -1 */,
    labelledInNotesOnly: 66 /* loop-30A */ /* loop-22A */ });
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */ /* loop-24A +3 */ /* loop-23A +8 */ /* loop-21A tetany +1 */ /* loop-20A */ /* loop-19A +31 */ /* loop-18A +31 */ /* loop-17A +13 */); // loop-16A
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ + pip-taz entries removed */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */ /* loop-24A +5 */ /* loop-23A +8 */ /* loop-20A */ /* loop-19A +40 */ /* loop-18A +27 */ /* loop-17A +13 */); // loop-16A
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
});

test("15A Wrong 1: phentolamine SC weight-banded table, total max 5 mg", () => {
  for (const rows of [get("fx-phentolamine-mesylate").doses,
                      fget("f-phentolamine-mesylate-ivInfusion").dosing]) {
    assert.equal(rows.length, 10);
    assert.deepEqual(rows.slice(0, 8).map((r) => r.value),
      [0.1, 0.25, 0.5, 1, 2, 3, 4, 5]);
    for (const r of rows.slice(0, 8)) {
      assert.equal(r.route, "SC");
      assert.match(r.label, /TOTAL dose \(5 SC injections\)/);
      assert.match(r.frequency, /5 SC injections/);
      assert.ok(r.maxSingleDose_num <= 5);
    }
    // Pheochromocytoma diagnosis rows are HL child/adolescent fixed doses.
    assert.deepEqual([rows[8].value, rows[8].route, rows[8].minAgeMonths], [1, "IV", 12]);
    assert.deepEqual([rows[9].value, rows[9].route, rows[9].minAgeMonths], [3, "IM", 12]);
  }
  const p = get("fx-phentolamine-mesylate").doses;
  // The reaudit probe: 40 kg must give the 4 mg table total, never 4-8 mg IV/IM/SC.
  assert.equal(calculateDose(p[6], 40, 120).dose, "4 mg");
  assert.equal(calculateDose(p[5], 40, 120).dose, "—"); // 30-<40 band stops at 40
  assert.equal(calculateDose(p[7], 70, 180).dose, "5 mg"); // ceiling
  assert.equal(calculateDose(p[0], 2, 0).dose, "0.1 mg"); // neonate band calculates
  assert.equal(calculateDose(p[2], 7, 6).dose, "0.5 mg");
  const pf = fget("f-phentolamine-mesylate-ivInfusion").dosing;
  assert.equal(out(calculateFormularyDose(pf[6], 40, 120)), "4 mg");
  assert.match(p[6].notes, /0\.8 mL SC at each of 5 sites/);
  assert.match(p[6].notes, /neonate 2\.5 mg/);
});

test("15A Wrong 2 + Misleading 6: imipramine gate 8 yr, enuresis QHS/maxima", () => {
  const c = get("fx-imipramine").doses;
  assert.equal(c[0].minAgeMonths, 96);
  assert.match(c[0].label, /child 8 yr and over depression/);
  assert.equal(calculateDose(c[0], 20, 72).dose, "—"); // was 15 mg at 6 yr
  assert.equal(calculateDose(c[0], 20, 96).dose, "15 mg/dose");
  const f = fget("f-imipramine-tablet").dosing;
  assert.equal(f[0].minAgeMonths, 96); // mirrors agree
  for (const rows of [c, f]) {
    assert.equal(rows.length, 4);
    assert.match(rows[1].label, /Enuresis initial dose — age 6 yr and over, QHS/);
    assert.match(rows[1].frequency, /bedtime \(QHS\)/);
    assert.deepEqual([rows[1].min, rows[1].max], [10, 25]);
    assert.match(rows[2].label, /MAXIMUM ONLY \(not a starting dose\) — enuresis daily maximum, age 6 yr to under 12 yr, QHS/ /* loop-21A maximum-only label */);
    assert.deepEqual([rows[2].value, rows[2].maxDailyDose_num], [2.5, 50]);
    assert.match(rows[3].label, /MAXIMUM ONLY \(not a starting dose\) — enuresis daily maximum, age 12 yr and over, QHS/ /* loop-21A */);
    assert.equal(rows[3].value, 75);
    assert.match(rows[3].frequency, /QHS/);
  }
  // 6-12 yr maximum: lesser of 2.5 mg/kg or 50 mg.
  assert.equal(calculateDose(c[2], 10, 96).dose, "25 mg/day");
  assert.equal(calculateDose(c[2], 30, 96).dose, "50 mg/day");
  assert.equal(calculateDose(c[2], 30, 144).dose, "—");
  assert.equal(calculateDose(c[3], 30, 144).dose, "75 mg/day");
});

test("15A Misleading 1: non-calc tiers count label wording only", () => {
  // Bare label + population/reason words only in notes lands in
  // labelledInNotesOnly, never populationStatedInLabel.
  const seed = censusNonCalcRows([
    { ds: "calc", id: "seed", index: 0, frequency: "Once daily",
      label: "Dose — non-calculable: confirm age/population band in notes",
      notes: "Confirm indication and organ function before prescribing." },
    { ds: "calc", id: "seed", index: 1, frequency: "Once daily",
      label: "Fixed figure (see notes)",
      notes: "Specialist child protocol dose; confirm population band." },
    { ds: "calc", id: "seed", index: 2, frequency: "Once daily",
      label: "UNVERIFIED figure — child 4 yr and over, do not use",
      notes: "No source." },
  ]);
  assert.deepEqual(seed.stats, { rows: 3, populationStatedInLabel: 0,
    populationNotEncodedInLabel: 0, unverifiedInLabel: 1,
    labelledInNotesOnly: 1 });
  assert.equal(seed.violations.length, 2, JSON.stringify(seed.violations));
});

test("15A Misleading 2: almotriptan single dose, repeat rule, 25 mg cap", () => {
  for (const rows of [get("fx-almotriptan-malate").doses,
                      fget("f-almotriptan-malate-tablet").dosing]) {
    assert.doesNotMatch(rows[0].frequency, /^Daily$/);
    assert.match(rows[0].frequency, /repeat once after 2 hr \(max 2 doses and 25 mg per 24 hr\)/);
    assert.equal(rows[0].maxDailyDose_num, 25);
    assert.match(rows[0].notes, /NOT a scheduled daily dose/);
  }
});

test("15A Misleading 3: sertraline depression/OCD age split", () => {
  for (const rows of [get("fx-sertraline").doses, fget("f-sertraline-tab").dosing,
                      fget("f-sertraline-syrup").dosing]) {
    assert.equal(rows.length, 4);
    assert.deepEqual([rows[0].min, rows[0].max, rows[0].minAgeMonths, rows[0].maxAgeMonths],
      [12.5, 25, 72, 156]);
    assert.deepEqual([rows[1].min, rows[1].max, rows[1].minAgeMonths], [25, 50, 156]);
    assert.deepEqual([rows[2].value, rows[2].minAgeMonths], [25, 72]);
    assert.deepEqual([rows[3].value, rows[3].minAgeMonths], [50, 156]);
    for (const r of rows) assert.equal(r.maxDailyDose_num, 200);
  }
  const s = get("fx-sertraline").doses;
  assert.equal(calculateDose(s[3], 50, 180).dose, "50 mg/day"); // adolescent OCD start
  assert.equal(calculateDose(s[1], 50, 180).dose, "25 – 50 mg/day");
  assert.equal(calculateDose(s[0], 30, 180).dose, "—"); // child row stops at 13 yr
});

test("15A Misleading 4: HCTZ formulary frequency + boundary labels", () => {
  const hf = fget("f-hydrochlorothiazide-syrup").dosing;
  for (const r of hf) if (r.calculable !== false)
    assert.equal(r.frequency, "Once daily to twice daily");
  const h = get("fx-hydrochlorothiazide").doses;
  for (const rows of [h, [hf[0], hf[1], hf[3], hf[4]]]) {
    assert.match(rows[2].label, /child 2-12 yr \(through 12th year, to under 13 yr\)/);
    assert.match(rows[3].label, /adolescent 13 yr and over/);
    assert.deepEqual([rows[2].maxAgeMonths, rows[3].minAgeMonths], [156, 156]);
  }
  assert.equal(calculateDose(h[2], 70, 150).dose, "70 – 100 mg/day"); // 12.5 yr: child cap, label says so
  assert.equal(calculateDose(h[3], 70, 150).dose, "—");
  assert.equal(calculateDose(h[3], 70, 156).dose, "70 – 140 mg/day");
});

test("15A Misleading 5: fluticasone MDI max 88 numeric, DPI split", () => {
  const f = get("fx-fluticasone-propionate").doses;
  assert.equal(f.length, 4); // loop-26A >=12 yr MDI/DPI split
  assert.deepEqual([f[0].min, f[0].max, f[0].maxSingleDose_num, f[0].maxDailyDose_num],
    [44, 88, 88, 176]);
  assert.match(f[0].label, /MDI — child 4-11 yr BID \(HL; MDI max 88/);
  assert.deepEqual([f[1].min, f[1].max, f[1].maxSingleDose_num, f[1].maxDailyDose_num],
    [50, 100, 100, 200]);
  assert.match(f[1].label, /DPI — child 4-11 yr BID/);
  assert.equal(calculateDose(f[0], 20, 72).dose, "44 – 88 mcg/dose");
  assert.equal(calculateDose(f[1], 20, 72).dose, "50 – 100 mcg/dose");
});

test("15A Misleading 7: parser residuals", () => {
  assert.deepEqual(declaredLowerInfo("over 2 years"), { value: 24, exclusive: true });
  assert.equal(declaredLowerBound("adults and children over 12"), 156);
  assert.deepEqual([declaredLowerBound("toddler dose"), declaredUpperBound("toddler dose")], [12, 36]);
  assert.deepEqual([declaredLowerBound("below 1 month"), declaredUpperBound("below 1 month")], [null, 1]); // upper only, rule 1
  assert.deepEqual([declaredLowerBound("first month of life"),
    declaredUpperBound("first month of life")], [0, 1]);
  assert.deepEqual([declaredLowerBound("up to 6th birthday"),
    declaredUpperBound("up to 6th birthday")], [null, 72]);
  assert.deepEqual([declaredLowerBound("before 6th birthday"),
    declaredUpperBound("before 6th birthday")], [null, 72]);
  assert.deepEqual(declaredLowerInfo("after 6th birthday"), { value: 72, exclusive: true });
  assert.equal(declaredLowerBound("from 6th birthday"), 72);
  assert.equal(declaredLowerBound("0-28 days"), 0);
  assert.ok(Math.abs(declaredUpperBound("0-28 days") - 0.934) < 0.01);
  assert.deepEqual([declaredLowerBound("18 years and under"),
    declaredUpperBound("18 years and under")], [null, 216.001]);
  assert.equal(declaredUpperBound("≤18 yr"), 216.001);
  // Guards: weight/duration forms must not declare years.
  assert.equal(declaredLowerBound("child over 40 kg"), 12);
  assert.equal(declaredLowerBound("infant over 1 to 6 mo"), 1);
  assert.equal(declaredLowerBound("child SVT dose IV over 1 min (age: at least 1 mo)"), 1);
});

test("15A Misleading 7 adjacent: cholestyramine/carvedilol/thioridazine", () => {
  // loop-20A: calculator gained TID per-dose rows (indices 2,4)
  for (const [rows, hi] of [[get("fx-cholestyramine").doses, 3], [fget("f-cholestyramine-syrup").dosing, 2]]) {
    assert.doesNotMatch(rows[1].notes, /Capped here at 8 g\/day/);
    assert.doesNotMatch(rows[hi].notes, /Capped here at 8 g\/day/);
    assert.match(rows[1].notes, /cap on THIS row is 10 g\/day|cap is 10 g\/day/);
    assert.match(rows[hi].notes, /cap on THIS row is 16 g\/day|cap is 16 g\/day/);
    assert.deepEqual([rows[1].maxDailyDose_num, rows[hi].maxDailyDose_num], [10000, 16000]);
  }
  for (const rows of [get("fx-carvedilol").doses, fget("f-carvedilol-syrup").dosing])
    assert.match(rows[0].frequency, /every 8 hours if under 4 yr/);
  assert.match(get("fx-carvedilol").doses[0].label, /under 4 yr divide Q8 hr/);
  for (const rows of [get("fx-thioridazine").doses, fget("f-thioridazine-tablet").dosing]) {
    assert.equal(rows[0].maxDailyDose_num, undefined); // adult 800 removed
    assert.equal(rows[0].maxDailyDosePerKg_num, 3);
    assert.match(rows[0].notes, /800 mg\/24 hr figure is the ADULT maximum/);
  }
});

test("15A Minor 1-4: ketorolac/sumatriptan-naproxen/MgO/chlorothiazide", () => {
  for (const rows of [get("fx-ketorolac").doses, fget("f-ketorolac-tablet").dosing]) {
    assert.equal(rows[2].minAgeMonths, 204);
    assert.match(rows[2].label, /age 17 yr and over/);
  }
  const k = get("fx-ketorolac").doses;
  assert.notEqual(calculateDose(k[1], 60, 200).dose, "—"); // 16.7 yr weight row
  assert.equal(calculateDose(k[2], 60, 200).dose, "—"); // no overlap
  assert.equal(calculateDose(k[2], 60, 204).dose, "10 mg");
  for (const rows of [get("fx-sumatriptan-succinate").doses,
                      fget("f-sumatriptan-succinate-syrup").dosing]) {
    const r = rows.find((x) => /naproxen/i.test(x.label));
    assert.match(r.frequency, /max 1 tablet per 24 hr/);
    assert.match(r.notes, /does NOT apply at 12-17 yr/);
  }
  assert.match(get("fx-magnesium-oxide").doses[0].frequency, /TID-QID/);
  assert.match(fget("f-magnesium-oxide-tablet").dosing[0].frequency, /TID-QID/);
  const chl = get("fx-chlorothiazide").doses;
  assert.match(chl[1].label, /IV starting dose only.*oral maxima do not transfer/);
  assert.match(chl[1].notes, /must not be assumed to transfer to IV/);
  assert.deepEqual([chl[0].maxAgeMonths, chl[2].minAgeMonths], [6, 6]);
  const chf = fget("f-chlorothiazide-syrup").dosing;
  const iv6 = chf.find((r) => /6 mo and over, IV starting/.test(r.label));
  assert.ok(iv6);
  assert.deepEqual([iv6.min, iv6.max, iv6.minAgeMonths], [5, 10, 6]);
  assert.match(chf[3].label, /through 12th year/);
  assert.match(chf[4].label, /13 yr and over/);
});

test("15A sample offset-37: haloperidol/fluticasone-salmeterol/digoxin", () => {
  for (const rows of [get("fx-haloperidol").doses, fget("f-haloperidol-syrup").dosing]) {
    assert.equal(rows.length, 8); // loop-16A weight-split + child IM rows
    assert.deepEqual([rows[1].value, rows[1].unit, rows[1].minAgeMonths, rows[1].maxAgeMonths],
      [0.5, "mg/day", 36, 156]);
    assert.match(rows[1].label, /child 3-12 yr oral initial/);
    assert.match(rows[4].frequency, /repeat in 1 hr PRN; psychosis: every 4-8 hours/); // loop-16A index shift
    assert.deepEqual([rows[7].min, rows[7].max, rows[7].minAgeMonths], [1, 15, 156]); // loop-16A >40 kg oral row
  }
  for (const rows of [get("fx-fluticasone-propionate-and-salmeterol").doses,
                      fget("f-fluticasone-propionate-and-salmeterol-nebulizer").dosing]) {
    assert.match(rows[0].label, /DPI \(Advair Diskus 100\/50\)/);
    assert.deepEqual([rows[1].value, rows[1].frequency], [90, "Two inhalations twice daily"]);
    assert.match(rows[1].notes, /45 mcg is the per-puff strength, not the dose/);
    assert.match(rows[2].label, /AirDuo 55\/14/);
  }
  const dig = get("digoxin").doses;
  for (const r of dig.slice(0, 5)) {
    assert.match(r.label, /TOTAL loading dose, divided \(not a single dose\)/);
    assert.doesNotMatch(r.label, /per dose, not the daily total/);
  }
});

test("15A sample offset-37: ciclesonide/lithium/bumetanide/cetirizine", () => {
  for (const rows of [get("fx-ciclesonide").doses, fget("f-ciclesonide-syrup").dosing]) {
    assert.match(rows[0].notes, /GINA bands/);
    assert.match(rows[0].notes, /up to 640 mcg\/day/);
  }
  assert.match(fget("f-lithium-syrup").dosing[0].frequency, /TID-QID/);
  for (const rows of [get("fx-bumetanide").doses, fget("f-bumetanide-tablet").dosing]) {
    assert.match(rows[0].frequency, /every other day/);
    assert.match(rows[1].frequency, /four times daily/);
  }
  for (const rows of [get("fx-cetirizine").doses, fget("f-cetirizine-syrup").dosing,
                      fget("f-cetirizine-tab").dosing]) {
    assert.deepEqual([rows[0].maxAgeMonths, rows[0].maxDailyDose_num], [12, 2.5]);
    assert.deepEqual([rows[1].minAgeMonths, rows[1].maxAgeMonths, rows[1].maxDailyDose_num],
      [12, 24, 5]);
    assert.match(rows[1].frequency, /twice daily/);
  }
});

test("15A sample offset-37: deferoxamine/nifedipine/phenazopyridine/rifabutin", () => {
  for (const rows of [get("fx-deferoxamine-mesylate").doses,
                      fget("f-deferoxamine-mesylate-ivInfusion").dosing])
    assert.equal(rows[0].maxDailyDose_num, 6000);
  for (const rows of [get("fx-nifedipine").doses, fget("f-nifedipine-syrup").dosing]) {
    assert.equal(rows[0].maxDailyDose_num, 60);
    assert.match(rows[0].notes, /STARTING row is the 60 mg\/day initial maximum/);
  }
  const nif = get("fx-nifedipine").doses[0];
  assert.equal(calculateDose(nif, 70, 120).dose, "14 – 35 mg/day");
  assert.match(fget("f-phenazopyridine-hcl-syrup").dosing[0].label, /^DAILY TOTAL/);
  assert.match(get("fx-phenazopyridine-hcl").doses[0].frequency, /up to 2 days/);
  for (const rows of [get("fx-rifabutin").doses, fget("f-rifabutin-syrup").dosing]) {
    assert.match(rows[0].label, /primary prophylaxis/);
    assert.match(rows[1].label, /secondary prophylaxis/);
  }
});

test("15A sample offset-37: streptomycin/atropine/tacrolimus/famciclovir", () => {
  const st = get("fx-streptomycin-sulfate").doses;
  assert.equal(st.length, 2);
  assert.deepEqual([st[0].min, st[0].max, st[0].maxAgeMonths], [20, 40, 180]);
  assert.deepEqual([st[1].min, st[1].max, st[1].minAgeMonths], [15, 20, 180]);
  assert.equal(calculateDose(st[0], 70, 200).dose, "—"); // was 20-40 at 16.7 yr
  assert.equal(calculateDose(st[1], 50, 200).dose, "750 – 1000 mg/day");
  assert.match(fget("f-streptomycin-sulfate-ivInfusion").dosing[1].label,
    /younger over-40-kg use is specialist/);
  const atr = fget("f-atropine-sulfate-nebulizer").dosing[3];
  assert.match(atr.label, /child 1 mo and over, ET TUBE ONLY/);
  assert.equal((atr.label.match(/ET maximum/g) ?? []).length, 1);
  assert.deepEqual([atr.maxAgeMonths, atr.maxAgeExclusive], [216, true]);
  assert.match(get("fx-tacrolimus").doses[0].label, /LIVER transplantation/);
  const tac = fget("f-tacrolimus-syrup").dosing;
  assert.match(tac[1].label, /LIVER transplantation/);
  assert.match(tac[2].label, /RENAL transplantation/);
  assert.match(fget("f-famciclovir-tablet").dosing[0].frequency, /7-10 days/);
});
