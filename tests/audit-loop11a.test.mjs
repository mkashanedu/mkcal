/**
 * Loop-11A audit regression tests (2026-12-12) — reaudit-loop10-1
 * Misleading 6 / Minor 4: census honesty. Parser negation and
 * subordinate-clause holes, upper-bound / gate-overshoot checks,
 * indication-correct bands, row-level exception registry with
 * truthful reasons, IVIG/norepinephrine named leaks, furosemide
 * neonatal mirror. See tests/hl-census.mjs.
 * Run: TMPDIR=<writable> node --test tests/audit-loop11a.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
import test from "node:test";
import { BAND_EXCEPTIONS, censusRows, declaredLowerBound, declaredUpperBound, monographOf } from "./hl-census.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-loop11-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/drugs.ts", "constants/formularyConverted.ts", "constants/allDrugs.ts",
  "data/formularyData.ts", "data/hlNewDrugs1.ts", "data/hlNewDrugs2.ts",
  "data/hlNewDrugs3.ts", "data/hlNewDrugs4.ts", "data/allFormularyDrugs.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const { DRUGS, calculateDose } = require(join(outDir, "constants/allDrugs.js"));
const { FORMULARY_DRUGS, calculateFormularyDose } = require(join(outDir, "data/allFormularyDrugs.js"));
const get = (id) => DRUGS.find((d) => d.id === id);
const fget = (id) => FORMULARY_DRUGS.find((d) => d.id === id);
const rowsOf = (id, f) => (f(id).doses ?? f(id).dosing);
const out = (o) => o.dose ?? o.calculated;
const bands = JSON.parse(readFileSync(join(here, "hl-population-bands.json"), "utf8"));
const censusAll = () => {
  const rows = [];
  for (const [ds, arr, key] of [["calc", DRUGS, "doses"], ["form", FORMULARY_DRUGS, "dosing"]])
    for (const d of arr) d[key].forEach((r, i) => {
      if (r.calculable === false) return;
      rows.push({ ds, id: d.id, index: i, name: d.name, reference: d.reference, label: r.label,
        gate: r.minAgeMonths ?? 0, exclusive: !!r.minAgeExclusive,
        maxAge: r.maxAgeMonths, maxExclusive: !!r.maxAgeExclusive });
    });
  return censusRows(rows, bands);
};

test("11A census: exact stats, violations 0, registry row-level", () => {
  const { stats, violations } = censusAll();
  console.log("Loop-11A HL census:", JSON.stringify(stats), "monographs:", Object.keys(bands).length);
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */, mapped: 1955 /* loop-36A +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */ /* loop-24A +8 */ /* loop-23A +16 */ /* loop-22A atomoxetine +2 calculable */, named: 119 /* loop-37A */, exceptionRows: 85 /* loop-34A quinidine +2 */ /* loop-31A oxcarbazepine +2 */ } /* loop-21A tetany +1 */ /* loop-20A */ /* loop-19A splits +72 */ /* loop-18A splits +61, domperidone duplicate -1 named */ /* loop-17A splits +30 */ /* loop-16A splits +31 */ /* loop-15A splits +37 */ /* loop-14A splits +14 */ /* loop-13A splits +6 */);
  assert.deepEqual(violations, []);
  // Row-level keys only — no id blanket; every key is a real row.
  assert.equal(Object.keys(BAND_EXCEPTIONS).length, 85 /* loop-34A quinidine maintenance +2 */ /* loop-33A epoetin prematurity +2 */ /* loop-31A oxcarbazepine +2 */ /* loop-20A phosphorus +1 */ /* loop-19A +6 */);
  for (const k of Object.keys(BAND_EXCEPTIONS)) assert.match(k, /^(calc|form):.+ \[\d+\]$|^(calc|form):.+\[\d+\]$/, k);
  // Truthful reasons: limited-data claimed only where HL states it.
  for (const id of ["fx-aminocaproic-acid", "fx-carnitine", "fx-diphenhydramine",
                    "fx-hydromorphone-hcl", "fx-phosphorus-supplements"])
    for (const [k, v] of Object.entries(BAND_EXCEPTIONS))
      if (k.includes(id)) assert.doesNotMatch(v, /limited data/i, k);
  assert.match(BAND_EXCEPTIONS["calc:fx-isradipine[0]"], /limited data/);
  assert.match(BAND_EXCEPTIONS["calc:dexmedetomidine[0]"], /limited data/);
});

test("11A parser: negation variants and subordinate bounds declare correctly", () => {
  const cases = [
    ["Non-neonatal child dose", 12], ["Child dose — neonates excluded", 12],
    ["Child dose, except neonates", 12], ["Beyond the neonatal period — infant dose", 1],
    ["Contraindicated in neonates; child dose", 12], ["Post-neonatal infant", 1],
    ["Preterm-corrected child", 12], ["Child dose (infant dose in notes)", 12],
    ["Infant dose (child dose in notes)", 1], ["Child dose from 2 days of therapy", 12],
    ["0–1 mo figure in notes; child figure", 12],
    // Minor 3 gate-overshoot relabels now parse the primary bound:
    ["Mucolytic — over 6 yr (2-6 yr: 100 mg BID-TID)", 72],
    ["Nebulized — age 5 yr and over (3 mo-5 yr limited data)", 60],
    ["Oral — over 16 yr/adult (child 2-16 yr: weight-based, max 10 mg/dose)", 192],
    ["Age 12 yr and over/adult (6 to under 12 yr: weight-based row)", 144],
    ["≤16 yr", null], ["10-20 kg", null], ["age-banded per product", null],
  ];
  for (const [label, want] of cases) assert.equal(declaredLowerBound(label), want, label);
  assert.equal(declaredUpperBound("child 2-16 yr maintenance"), 204);
  assert.equal(declaredUpperBound("child 3 mo to 12 yr"), 156);
  assert.equal(declaredUpperBound("child 2 months to under 18 yr"), 216);
  assert.equal(declaredUpperBound("child 2 yr and over (hepatic risk under 2 yr)"), 216); // loop-13A child ceiling; risk clause is not an upper
});

test("11A census seeded false-passes must fail", () => {
  const seed = (row) => censusRows([{ ds: "calc", id: "seed", index: 0, name: "Cholestyramine",
    reference: "Harriet Lane 24e Ch.31 (Cholestyramine monograph)", gate: 12, ...row }], bands).violations;
  // Negation / subordinate seeds from reaudit-loop10-1:
  assert.ok(seed({ label: "Non-neonatal child dose", gate: 0 }).length, "non-neonatal ungated");
  assert.ok(seed({ label: "Child dose — neonates excluded", gate: 1 }).length, "excluded, infant gate");
  assert.ok(seed({ label: "Child dose (infant dose in notes)", gate: 1 }).length, "subordinate infant");
  assert.ok(seed({ label: "Child dose from 2 days of therapy", gate: 1 }).length, "duration bound");
  assert.ok(seed({ label: "0–1 mo figure in notes; child figure", gate: 1 }).length, "notes figure");
  // Upper bound / adult overshoot:
  assert.ok(seed({ label: "Child 2-16 yr maintenance", gate: 24 }).length, "upper unenforced");
  assert.ok(seed({ label: "Child 2-16 yr maintenance", gate: 24, maxAge: 216 }).length, "adult past upper");
  assert.ok(seed({ label: "Age 12-17 yr", gate: 144, maxAge: 228 }).length, "past 17yr through-year upper"); // loop12A through-year convention
  assert.equal(seed({ label: "Age 12-17 yr", gate: 144, maxAge: 216, maxExclusive: true }).length, 0);
  // Gate overshoot (label/gate mismatch):
  assert.ok(seed({ label: "Child under 12 yr", gate: 24, maxAge: 144 }).length, "overshoot");
  // Id-blanket: a new row under an excepted id is NOT covered.
  assert.ok(censusRows([{ ds: "calc", id: "hydrocortisone", index: 99, name: "Hydrocortisone",
    reference: "Harriet Lane 24e Ch.31 (Hydrocortisone monograph)",
    label: "Infant/child 1 mo and over", gate: 1 }], bands).violations.length, "id blanket");
  // Reference-string bypass: relabelling an HL drug as named-source
  // still maps by name/alias and is checked against the monograph.
  assert.ok(censusRows([{ ds: "calc", id: "seed-norepi", index: 0, name: "Norepinephrine",
    reference: "PALS 2025", label: "Infant/child 1 mo and over infusion", gate: 1 }], bands)
    .violations.some((v) => v.startsWith("declared-below")), "norepinephrine relabel");
  assert.ok(censusRows([{ ds: "calc", id: "seed-ivig", index: 0, name: "Immunoglobulin (IVIG)",
    reference: "No Harriet Lane 24e monograph", label: "Neonate/infant/child, all ages", gate: 0 }], bands)
    .violations.length === 0, "ivig maps, declared 0 within band");
  // Named row without a stated source fails.
  assert.ok(censusRows([{ ds: "calc", id: "seed-named", index: 0, name: "Nonexistent Drug",
    reference: "see reference", label: "Child 12 mo and over", gate: 12 }], bands)
    .violations.some((v) => v.startsWith("named-source-unstated")), "named unstated");
});

test("11A bands indication-correct; manufactured exceptions retired", () => {
  assert.deepEqual(bands.mannitol, [0, 72, 216]); // ICP unqualified, CF inhaled >=6yr
  assert.deepEqual(bands.dantrolene, [1, 12, 60, 216]); // MH infant/child/adult, spasticity >=5yr
  assert.deepEqual(bands["nortriptyline hydrochloride"], [72, 96, 132, 144, 216]); // enuresis from 6yr
  assert.deepEqual(bands["valproic acid valproate sodium"], [0, 60, 204, 216]); // seizures unqualified
  assert.deepEqual(bands.psyllium, [12, 72, 144, 216]); // <6yr figure is not a 0 floor
  assert.deepEqual(bands.oxcarbazepine, [1, 24, 48, 72, 216]); // child <2yr, floor 1mo
  assert.deepEqual(bands.simethicone, [1, 24, 144, 216]);
  assert.deepEqual(bands.sulfadiazine, [0, 2, 216]); // congenital toxoplasmosis from birth
  assert.deepEqual(bands["varicella zoster immune globulin"], [0, 12, 144]);
  assert.deepEqual(bands.neostigmine, [0, 12, 216]); // reversal all ages
  assert.deepEqual(bands.dexmedetomidine, [12, 216]); // HL Child limited, no infant band
  for (const k of Object.keys(BAND_EXCEPTIONS))
    assert.doesNotMatch(k, /mannitol|valpro|nortriptyline|sulfadiazine|varicella|simethicone|neostigmine/, k);
  // Simethicone now gated 1mo both datasets (HL infant/child <2yr).
  for (const [id, f] of [["fx-simethicone", get], ["f-simethicone-syrup", fget]]) {
    assert.equal(rowsOf(id, f)[2].minAgeMonths, 1, id); // loop-14A band split: infant row now [2]
    assert.equal(out(calculateDose(rowsOf(id, f)[2], 3, 0)), "—", id);
  }
});

test("11A IVIG / norepinephrine named leaks fixed", () => {
  const ivig = get("immunoglobulin-ivig");
  assert.match(ivig.reference, /Immune Globulin monograph/);
  assert.doesNotMatch(ivig.reference, /No Harriet Lane/);
  assert.equal(monographOf(ivig.name, ivig.reference, bands), "immune globulin");
  const norepi = get("norepinephrine");
  assert.match(norepi.reference, /Norepinephrine bitartrate monograph/);
  assert.equal(monographOf(norepi.name, "PALS 2025", bands), "norepinephrine bitartrate");
  assert.ok(BAND_EXCEPTIONS["calc:norepinephrine[0]"]);
});

test("11A furosemide neonatal bands mirror both datasets", () => {
  const calc = get("furosemide").doses;
  for (const r of calc) {
    assert.equal(r.minAgeMonths, 1, r.label);
    assert.match(r.label, /infant\/child 1 mo and over/);
    assert.equal(calculateDose(r, 3, 0).dose, "—", r.label); // no neonatal calc on infant/child figures
    assert.notEqual(calculateDose(r, 5, 6).dose, "—", r.label);
  }
  assert.deepEqual([calc[0].min, calc[0].max], [0.5, 2]); // IV infant/child
  assert.match(calc[0].notes, /Neonate 0\.5-1 mg\/kg\/dose Q12-24 hr/);
  assert.equal(calc[1].value, 2); // loop-30A HL starting dose, PO mirrors formulary
  assert.match(calc[1].notes, /Neonate PO 1-3 mg\/kg\/dose once daily-BID/);
  assert.deepEqual([calc[2].min, calc[2].max], [0.05, 0.4]); // infusion infant/child
  const fiv = fget("f-furosemide-iv").dosing[0];
  assert.deepEqual([fiv.min, fiv.max, fiv.minAgeMonths], [0.5, 2, 1]); // floor was 1, HL 0.5
  assert.equal(out(calculateFormularyDose(fiv, 3, 0)), "—");
  for (const id of ["f-furosemide-tab", "f-furosemide-syrup"]) {
    const r = fget(id).dosing[0];
    assert.deepEqual([r.value, r.minAgeMonths], [2, 1], id); // loop-30A starting dose
  }
});

test("11A upper gates + Minor 1/2/4 + sample-50 residuals", () => {
  // Topiramate calculator caps like formulary; no adult calculation.
  for (const r of get("fx-topiramate").doses) {
    assert.equal(r.maxAgeMonths, 204); assert.equal(r.maxAgeExclusive, true); // loop12A through-year
    assert.equal(calculateDose(r, 70, 216).dose, "—");
  }
  // Cefuroxime axetil 3mo-12yr (loop-18A row [4]) and cefiderocol under-18 enforced.
  for (const [id, f] of [["fx-cefuroxime-cefuroxime-axetil", get],
                         ["f-cefuroxime-iv-im-cefuroxime-axetil-po-tablet", fget]]) {
    const r = rowsOf(id, f)[4];
    assert.deepEqual([r.maxAgeMonths, r.maxAgeExclusive], [156, true], id);
    assert.equal(out(calculateDose(r, 70, 216)), "—", id);
  }
  for (const [id, f] of [["fx-cefiderocol", get], ["f-cefiderocol-ivInfusion", fget]]) {
    const r = rowsOf(id, f)[2];
    assert.deepEqual([r.minAgeMonths, r.maxAgeMonths, r.maxAgeExclusive], [3, 216, true], id); // loop-19A gestation split under 3 mo
    assert.equal(out(calculateDose(r, 20, 216)), "—", id);
  }
  // Minor 1: pseudoephedrine / rimantadine labels state the gate.
  // Loop-16A: HL pseudoephedrine 6-12 yr fixed row (30 mg, max 120 mg/day)
  // inserted at [2] both surfaces; child 2-<12 yr row shifted [2] -> [3].
  assert.match(get("fx-pseudoephedrine").doses[3].label, /child 2 yr to under 6 yr/ /* loop-25A age split */);
  assert.match(fget("f-pseudoephedrine-tablet").dosing[3].label, /child 2 yr to under 6 yr/ /* loop-25A age split */);
  assert.match(get("fx-rimantadine").doses[1].label, /age 10 yr and over, under 40 kg/);
  // Minor 2: ethambutol weight bands no longer claim infant at 40kg+.
  for (const [id, f] of [["fx-ethambutol-hcl", get], ["f-ethambutol-hcl-syrup", fget]])
    for (const r of rowsOf(id, f).slice(1)) {
      assert.doesNotMatch(r.label, /infant\/child\/adolescent\/adult/, id);
      assert.match(r.label, /age 1 mo and over at this weight/, id);
    }
  // Minor 4: plain loratadine cites the loratadine section.
  for (const [id, f] of [["fx-loratadine", get], ["f-loratadine-tab", fget], ["f-loratadine-syrup", fget]]) {
    assert.match(f(id).reference, /Loratadine section of Loratadine ± pseudoephedrine monograph/, id);
    assert.equal(monographOf(f(id).name, f(id).reference, bands), "loratadine", id);
  }
  assert.match(get("fx-loratadine-pseudoephedrine").reference, /\(Loratadine ± pseudoephedrine monograph\)/);
  // Dexmedetomidine registered exception + truthful label; omeprazole cap basis.
  assert.match(get("dexmedetomidine").doses[0].label, /HL child figure, limited data; deliberate infant gate/);
  assert.match(get("fx-omeprazole").doses[0].notes, /40 mg\/day cap.*adult ceiling.*starting dose must not exceed 20 mg\/day/);
});

test("11A counts unchanged", () => {
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */ /* loop-24A +3 */ /* loop-23A +8 */ /* loop-21A tetany +1 */ /* loop-20A */ /* loop-19A +31 */ /* loop-18A +31 */ /* loop-17A +13 */) /* loop-16A +17 */ /* loop-15A +15 */ /* loop-14A +10 */; // loop-13A +4
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ + pip-taz entries removed */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */ /* loop-24A +5 */ /* loop-23A +8 */ /* loop-20A */ /* loop-19A +40 */ /* loop-18A +27 */ /* loop-17A +13 */) /* loop-16A +14 */ /* loop-15A +18 */ /* loop-14A +6 */; // loop-13A +2
});
