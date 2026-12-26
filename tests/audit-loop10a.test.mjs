/**
 * Loop-10A audit regression tests (2026-12-12) — reaudit-loop9-1
 * Wrong 6 / Misleading 6 / Minor 3 + census rebuild: declared
 * lower bound must parse explicitly and the gate must enforce
 * it; upper-bound / weight-only / "age-banded" labels never
 * pass; HL-referenced rows must map to a hand-checked
 * monograph band or fail (tests/hl-census.mjs).
 * Run: TMPDIR=<writable> node --test tests/audit-loop10a.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
import test from "node:test";
import { censusRows, declaredLowerBound, monographOf } from "./hl-census.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-loop10-"));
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
const ALL = [
  ...DRUGS.map((d) => ({ ds: "calc", d, rows: d.doses })),
  ...FORMULARY_DRUGS.map((d) => ({ ds: "form", d, rows: d.dosing })),
];

test("10A Wrong 1-4: aluminum hydroxide / cholestyramine / pentamidine / terbinafine", () => {
  for (const [id, f] of [["fx-aluminum-hydroxide", get], ["f-aluminum-hydroxide-syrup", fget]]) {
    const r = rowsOf(id, f)[1];
    assert.match(r.label, /Hyperphosphatemia — child 12 mo and over/, id);
    assert.doesNotMatch(r.label, /^Antacid/);
    assert.equal(r.minAgeMonths, 12, id);
    assert.equal(r.maxDailyDose_num, 3000, id); // HL max all ages 3000 mg/24 hr
    assert.equal(out(calculateDose(r, 3, 0)), "—");
    assert.equal(out(calculateDose(r, 70, 180)), "3000 mg/day"); // capped, not 3500-10500
  }
  for (const [id, f] of [["fx-cholestyramine", get], ["f-cholestyramine-syrup", fget]]) {
    const r = rowsOf(id, f)[1]; // pruritus row, HL Child
    assert.equal(r.minAgeMonths, 12, id);
    assert.match(r.label, /child 12 mo to 10 yr/, id);
    assert.equal(out(calculateDose(r, 3, 0)), "—");
    assert.notEqual(out(calculateDose(r, 20, 24)), "—");
  }
  for (const [id, f] of [["fx-pentamidine-isethionate", get], ["f-pentamidine-isethionate-nebulizer", fget]]) {
    const r = rowsOf(id, f)[0]; // inhaled prophylaxis, HL child/adult
    assert.equal(r.minAgeMonths, 12, id);
    assert.match(r.label, /child 12 mo to under 5 yr/, id);
    assert.equal(out(calculateDose(r, 3, 0)), "—");
    assert.notEqual(out(calculateDose(r, 15, 24)), "—");
  }
  for (const [id, f] of [["fx-terbinafine", get], ["f-terbinafine-syrup", fget]]) {
    const r = rowsOf(id, f)[1]; // weight-band row mirrors per-kg gate
    assert.equal(r.minAgeMonths, 24, id);
    assert.match(r.label, /Child 2 yr and over/, id);
    assert.equal(out(calculateDose(r, 10, 6)), "—"); // 10 kg infant no longer calculates
    assert.equal(out(calculateDose(r, 15, 36)), "62.5 mg");
  }
});

test("10A Wrong 5-6: indomethacin >=2 yr; amoxicillin child figure >=3 mo", () => {
  const ind = get("fx-indomethacin").doses[0];
  assert.equal(ind.minAgeMonths, 24); // HL child >=2 yr; formulary mirror
  assert.equal(fget("f-indomethacin-syrup").dosing[0].minAgeMonths, 24);
  assert.equal(calculateDose(ind, 10, 12).dose, "—");
  assert.notEqual(calculateDose(ind, 10, 24).dose, "—");
  const amox = get("fx-amoxicillin").doses[0];
  assert.equal(amox.minAgeMonths, 3); // 25-45/day is child >=3 mo
  assert.match(amox.label, /child 3 mo and over.*neonate to 3 mo is 20-30 mg\/kg\/day/);
  assert.equal(calculateDose(amox, 5, 1).dose, "—");
  assert.equal(calculateDose(amox, 5, 2).dose, "—");
  assert.notEqual(calculateDose(amox, 5, 3).dose, "—");
});

test("10A Misleading 2-5: epoetin / oxycodone / chlorothiazide / vecuronium / miltefosine", () => {
  for (const [id, f] of [["fx-epoetin-alfa", get], ["f-epoetin-alfa-ivInfusion", fget]]) {
    const r = rowsOf(id, f)[0];
    assert.equal(r.minAgeMonths, 3, id); // HL reported range from 3 mo
    assert.match(r.label, /3 mo to 16 yr/, id);
    assert.equal(out(calculateDose(r, 3, 0)), "—");
  }
  for (const [id, f] of [["fx-oxycodone", get], ["f-oxycodone-syrup", fget]]) {
    const r = rowsOf(id, f)[0];
    assert.equal(r.minAgeMonths, 1, id); // infant = >=1 mo convention
    assert.equal(out(calculateDose(r, 3, 0)), "—");
    assert.notEqual(out(calculateDose(r, 5, 3)), "—");
  }
  const chl = fget("f-chlorothiazide-syrup").dosing;
  // loop-18A: HL under-6-mo band includes neonates (gate 0), both surfaces.
  assert.equal(chl[0].minAgeMonths, undefined); assert.equal(chl[1].minAgeMonths, undefined);
  assert.equal(get("fx-chlorothiazide").doses[0].minAgeMonths, undefined); // mirror
  assert.notEqual(out(calculateFormularyDose(chl[0], 3, 0)), "—");
  const vec = get("vecuronium").doses;
  assert.deepEqual([vec[0].min, vec[0].max], [0.08, 0.1]); // HL neonate 0.1, infant/child 0.08-0.1
  assert.match(vec[0].notes, /neonate 0\.1 mg\/kg.*0\.08-0\.1/);
  assert.equal(vec[2].minAgeMonths, 1.75); // infusion: infant >7 wk, no HL neonatal infusion
  assert.equal(calculateDose(vec[2], 3, 0).dose, "—");
  const mil = get("miltefosine").doses;
  for (const r of mil) {
    assert.equal(r.minAgeMonths, 144); // FDA Impavido >=12 yr and >=30 kg
    assert.match(r.label, /12 yr and over/);
  }
  assert.equal(calculateDose(mil[0], 35, 120).dose, "—");
  assert.equal(calculateDose(mil[0], 35, 180).dose, "100 mg/day");
});

test("10A Minor 1: tiagabine / trimethobenzamide / famotidine mirror alignment", () => {
  assert.equal(get("fx-tiagabine").doses[1].minAgeMonths, 24); // HL child >=2 yr, formulary right
  assert.equal(fget("f-tiagabine-syrup").dosing[1].minAgeMonths, 24);
  assert.equal(get("fx-trimethobenzamide-hcl").doses[0].minAgeMonths, 12); // HL child, avoid infants
  assert.equal(fget("f-trimethobenzamide-hcl-ivInfusion").dosing[0].minAgeMonths, 12);
  const fam = get("fx-famotidine").doses[0]; // loop12A age-band split
  assert.equal(fam.minAgeMonths, 3);
  assert.match(fam.label, /3 mo to under 1 yr/);
  assert.match(get("fx-famotidine").doses[1].label, /1 yr to under 13 yr.*1-12 yr 1-1\.2 mg\/kg\/day/);
});

test("10A census rebuild: strict declared-bound + gate + mapping, violations 0", () => {
  const bands = JSON.parse(readFileSync(join(here, "hl-population-bands.json"), "utf8"));
  // Band-parse corrections hand-checked vs HL headings.
  assert.deepEqual(bands.naloxone, [0, 1, 12, 60, 144, 216]);
  assert.deepEqual(bands.losartan, [72, 204, 216]);
  assert.deepEqual(bands.lamotrigine, [1, 24, 144, 216]);
  assert.deepEqual(bands.ethosuximide, [12, 72, 216]);
  assert.deepEqual(bands.lidocaine, [1, 24, 36, 144, 216]);
  assert.deepEqual(bands.levothyroxine, [0, 3, 6, 12, 72, 144, 216]);
  assert.equal(bands.adult, undefined); assert.equal(bands["and sodium"], undefined);
  // Mapping errors fixed: plain vs combination / sibling monographs.
  assert.equal(monographOf("Loratadine", "Harriet Lane 24e (Loratadine ± pseudoephedrine monograph)", bands), "loratadine");
  assert.equal(monographOf("Loratadine / Pseudoephedrine", "", bands), "loratadine pseudoephedrine");
  assert.equal(monographOf("Fluticasone Propionate", "", bands), "fluticasone propionate");
  assert.equal(monographOf("Iron Oral Preparations", "", bands), "iron oral preparations");
  assert.equal(monographOf("Benzylpenicillin (Penicillin G) IV", "", bands),
    "penicillin g preparations aqueous potassium and sodium");
  // Previously unmapped HL-referenced drugs now mapped.
  for (const n of ["Protamine Sulfate", "Dopamine", "Dobutamine", "Insulin (Regular)",
    "Insulin Aspart", "Levocarnitine", "Surfactant (Beractant)", "Vitamin K (Phytomenadione)"])
    assert.ok(monographOf(n, "Harriet Lane 24e Ch.31", bands), n);
  const rows = [];
  for (const { ds, d, rows: rs } of ALL) rs.forEach((r, i) => {
    if (r.calculable === false) return;
    rows.push({ ds, id: d.id, index: i, name: d.name, reference: d.reference,
      label: r.label, gate: r.minAgeMonths ?? 0, exclusive: !!r.minAgeExclusive,
      maxAge: r.maxAgeMonths, maxExclusive: !!r.maxAgeExclusive });
  });
  const { stats, violations } = censusRows(rows, bands);
  console.log("Strict HL census:", JSON.stringify(stats), "monographs:", Object.keys(bands).length);
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */, mapped: 1955 /* loop-36A +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */ /* loop-24A +8 */ /* loop-23A +16 */ /* loop-22A atomoxetine +2 calculable */, named: 119 /* loop-37A */, exceptionRows: 85 /* loop-34A quinidine +2 */ /* loop-31A oxcarbazepine +2 */ } /* loop-21A tetany +1 */ /* loop-20A */ /* loop-19A splits +72 */ /* loop-18A splits +61, domperidone duplicate -1 named */ /* loop-17A splits +30 */ /* loop-16A splits +31 */ /* loop-15A splits +37 */ /* loop-14A splits +14 */ /* loop-13A splits +6 */); // loop11A census hardening
  assert.deepEqual(violations, []);
});

test("10A census seeded false-pass cases must fail", () => {
  const bands = JSON.parse(readFileSync(join(here, "hl-population-bands.json"), "utf8"));
  const seed = (label, gate, name = "Cholestyramine", reference = "Harriet Lane 24e Ch.31 (Cholestyramine monograph)") =>
    censusRows([{ ds: "calc", id: "seed", index: 0, name, reference, label, gate }], bands).violations;
  // The exact loop-9 false passes:
  assert.ok(seed("Antacid — oral, age-banded per product", 0).length, "age-banded");
  assert.ok(seed("Pruritus — 10 yr and under", 0).length, "upper bound only");
  assert.ok(seed("PCP prophylaxis inhaled (<5 yr)", 0).length, "<5 yr");
  assert.ok(seed("Weight band 10-20 kg", 0).length, "weight only");
  assert.ok(seed("Starting dose (≤16 yr)", 0, "Epoetin Alfa",
    "Harriet Lane 24e Ch.31 (Epoetin Alfa monograph)").length, "≤16 yr");
  assert.ok(seed("Child dose", 0).length, "child label, no gate");
  assert.ok(seed("Infant dose", 0).length, "infant label, no gate");
  assert.ok(seed("Adolescent dose", 12).length, "adolescent label, child gate");
  assert.ok(seed("Dose — 12 mo and over", 0).length, "explicit bound, no gate");
  // HL-referenced but unmapped must fail, not fall to named bucket:
  assert.ok(seed("Child 12 mo and over", 12, "Nonexistent Drug",
    "Harriet Lane 24e Ch.31 (Nonexistent Drug monograph)").length, "hl unmapped");
  // Declared below monograph youngest without exception must fail:
  assert.ok(seed("Infant/child 1 mo and over", 1).length, "below youngest, no exception");
  // And the parser itself: upper/weight tokens declare nothing.
  assert.equal(declaredLowerBound("≤16 yr"), null);
  assert.equal(declaredLowerBound("10-20 kg"), null);
  assert.equal(declaredLowerBound("age-banded per product"), null);
  assert.equal(declaredLowerBound("child 12 mo to 10 yr"), 12);
  assert.equal(declaredLowerBound("neonate/infant/child, all ages"), 0);
});

test("10A counts unchanged", () => {
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */ /* loop-24A +3 */ /* loop-23A +8 */ /* loop-21A tetany +1 */ /* loop-20A */ /* loop-19A +31 */ /* loop-18A +31 */ /* loop-17A +13 */) /* loop-16A +17 */ /* loop-15A +15 */ /* loop-14A +10 */; // loop-13A +4
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ + pip-taz entries removed */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */ /* loop-24A +5 */ /* loop-23A +8 */ /* loop-20A */ /* loop-19A +40 */ /* loop-18A +27 */ /* loop-17A +13 */) /* loop-16A +14 */ /* loop-15A +18 */ /* loop-14A +6 */; // loop-13A +2
});
