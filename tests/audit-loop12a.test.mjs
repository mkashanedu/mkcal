/**
 * Loop-12A audit regression tests (2026-12-12) — reaudit-loop11-1
 * Wrong 2 / Misleading 8 / Minor 7: midazolam IV age bands,
 * furosemide PO interval + cap mirror, census figure-to-population
 * registry, parenthetical/second-clause uppers, parser negations
 * and indication words, neonate-only uppers, age-banded splits
 * (aminophylline/atovaquone/famotidine), vitamin D alias,
 * conservative-gate labels, infusion age labelling + printed-page
 * references, isoproterenol un-quarantine, through-year maxAge
 * convention, amantadine/hydroxychloroquine basis, exclusive
 * boundaries, nortriptyline/sulfadiazine bands.
 * Run: TMPDIR=<writable> node --test tests/audit-loop12a.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
import test from "node:test";
import { BAND_EXCEPTIONS, FIGURE_BANDS, censusRows, declaredLowerBound, declaredUpperBound, monographOf } from "./hl-census.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-loop12-"));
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

test("12A census: exact stats, violations 0, scope stated", () => {
  const { stats, violations } = censusAll();
  console.log("Loop-12A HL census:", JSON.stringify(stats), "monographs:", Object.keys(bands).length);
  // 1495 = 1474 + 13 calc band-split rows + 6 form mirror rows
  // + 2 isoproterenol rows un-quarantined. Mapped 1389 includes
  // vitamin D (2) mapped by alias to cholecalciferol.
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */, mapped: 1955 /* loop-36A +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */ /* loop-24A +8 */ /* loop-23A +16 */ /* loop-22A atomoxetine +2 calculable */, named: 119 /* loop-37A */, exceptionRows: 85 /* loop-34A quinidine +2 */ /* loop-31A oxcarbazepine +2 */ } /* loop-21A tetany +1 */ /* loop-20A */ /* loop-19A splits +72 */ /* loop-18A splits +61, domperidone duplicate -1 named */ /* loop-17A splits +30 */ /* loop-16A splits +31 */ /* loop-15A splits +37 */ /* loop-14A splits +14 */ /* loop-13A splits +6 */);
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(BAND_EXCEPTIONS).length, 85 /* loop-34A quinidine maintenance +2 */ /* loop-33A epoetin prematurity +2 */ /* loop-31A oxcarbazepine +2 */ /* loop-20A phosphorus +1 */ /* loop-19A +6 */);
  assert.equal(Object.keys(bands).length, 426); // 414 - 1 junk + 13 missing monographs
  assert.ok(!bands["mt 37 37 000 149 900 97 300"], "junk harvest key gone");
  assert.deepEqual(bands.docusate, [6, 36, 72]); // "<3 yr" is not a 0 floor
  assert.deepEqual(bands.lisinopril, [72, 216]); // HL dosing 6-17 yr
  assert.deepEqual(bands.isoproterenol, [0, 12, 216]);
  for (const k of ["adapalene benzoyl peroxide", "bosentan", "felbamate", "gatifloxacin",
                   "miconazole", "olopatadine", "oxymetazoline", "pancrelipase pancreatic enzymes",
                   "permethrin", "succimer", "trifluridine", "zidovudine"])
    assert.ok(bands[k], `band present: ${k}`);
});

test("12A Wrong 1: midazolam IV procedural sedation age bands (HL)", () => {
  const m = get("midazolam").doses;
  // 6 mo-5 yr 0.05-0.1; 6-12 yr 0.025-0.05; >12-18 fixed 0.5-2.5 mg.
  assert.deepEqual([m[0].min, m[0].max, m[0].minAgeMonths, m[0].maxAgeMonths, m[0].maxAgeExclusive],
    [0.05, 0.1, 6, 72, true]);
  assert.deepEqual([m[1].min, m[1].max, m[1].minAgeMonths, m[1].maxAgeMonths, m[1].maxAgeExclusive],
    [0.025, 0.05, 72, 156, true]);
  assert.deepEqual([m[2].min, m[2].max, m[2].perKg, m[2].minAgeMonths], [0.5, 2.5, false, 156]);
  // The reaudit probes: 30 kg/8 yr must not get the 6mo-5yr figure;
  // 70 kg adult must not calculate a per-kg sedation dose.
  assert.equal(calculateDose(m[0], 30, 96).dose, "—");
  assert.equal(calculateDose(m[1], 30, 96).dose, "0.75 – 1.5 mg");
  assert.equal(calculateDose(m[0], 70, 216).dose, "—");
  assert.equal(calculateDose(m[1], 70, 216).dose, "—");
  // PO premedication: HL >=6 mo, adolescent <16 yr.
  const po = m[5];
  assert.deepEqual([po.minAgeMonths, po.maxAgeMonths, po.maxAgeExclusive], [6, 192, true]);
  assert.equal(calculateDose(po, 70, 216).dose, "—");
});

test("12A Wrong 2 + Misleading 4: furosemide PO Q12-24, cap mirror, infusion gate", () => {
  const calc = get("furosemide").doses;
  assert.match(calc[1].frequency, /12–24/); // PO interval, was Q6-12
  assert.match(calc[0].frequency, /6–12/); // IV Q6-12 is HL-correct
  for (const id of ["f-furosemide-tab", "f-furosemide-syrup"])
    assert.match(fget(id).dosing[0].frequency, /12–24/, id);
  // Cap mirror: IV 200 mg both datasets (HL max 6 mg/kg/dose
  // not exceeding 200 mg/dose); 30 kg/8 yr agrees both surfaces.
  assert.equal(calc[0].maxSingleDose_num, 200);
  assert.equal(fget("f-furosemide-iv").dosing[0].maxSingleDose_num, 200);
  assert.equal(calculateDose(calc[0], 30, 96).dose, "15 – 60 mg");
  assert.equal(out(calculateFormularyDose(fget("f-furosemide-iv").dosing[0], 30, 96)), "15 – 60 mg/dose");
  // Loop-13A (reaudit-loop12-1 Wrong 2): the PO 80 mg was the HL
  // ADULT usual dose, not a cap — removed; HL infant/child max
  // is 6 mg/kg/dose with no mg cap.
  assert.equal(calc[1].maxSingleDose_num, undefined);
  assert.equal(fget("f-furosemide-tab").dosing[0].maxSingleDose_num, undefined);
  // Infusion surface: population labelled, neonatal exclusion explicit.
  const inf = INFUSION_DRUGS.find((d) => d.id === "furosemide-infusion");
  assert.equal(inf.minAgeMonths, 1);
  assert.match(inf.ageNote, /1 mo and over.*[Nn]o HL neonatal infusion/);
});

test("12A Misleading 1/2: figure bands, parenthetical uppers, parser negations", () => {
  // Figure-to-population: a child figure relabelled infant fails
  // even though the monograph has an infant band elsewhere.
  const seedFig = censusRows([{ ds: "calc", id: "midazolam", index: 0, name: "Midazolam",
    reference: "Harriet Lane 24e Ch.31, p.1110 (Midazolam monograph)",
    label: "IV procedural sedation — infant/child 1 mo and over", gate: 1 }], bands).violations;
  assert.ok(seedFig.some((v) => v.startsWith("figure-band")), seedFig.join(";"));
  assert.ok(Object.keys(FIGURE_BANDS).length >= 18);
  // Parenthetical / second-clause uppers declare.
  assert.equal(declaredUpperBound("Child 2 yr and over (max age 12 yr)"), 144);
  assert.equal(declaredUpperBound("Child 2 yr and over; up to 12 yr only"), 156);
  assert.equal(declaredUpperBound("IV sedation — child 6 mo and over (HL 6 mo-5 yr figure; older child lower)"), 72);
  assert.equal(declaredUpperBound("child 2 yr and over (hepatic risk under 2 yr)"), 216); // loop-13A child ceiling; risk clause is not an upper
  const seedUpper = censusRows([{ ds: "calc", id: "seed", index: 0, name: "Cholestyramine",
    reference: "Harriet Lane 24e Ch.31 (Cholestyramine monograph)",
    label: "Child 2 yr and over (max age 12 yr)", gate: 24 }], bands).violations;
  assert.ok(seedUpper.some((v) => v.startsWith("upper-bound-unenforced")), seedUpper.join(";"));
  // Negations / indication words / quoted clauses declare nothing.
  const cases = [
    ["Not recommended in neonates; child dose", 12],
    ["Never in neonates; infant dose", 1],
    ["Unsuitable in neonates; child dose", 12],
    ["Not established in neonates; infant dose", 1],
    ["Other than neonates, infant dose", 1],
    ["Neonates: do not use; infant dose", 1],
    ["Infantile spasms — child dose", 12],
    ["Neonatal abstinence — infant dose", 1],
    ["Infant figure quoted for comparison; child dose", 12],
  ];
  for (const [label, want] of cases) assert.equal(declaredLowerBound(label), want, label);
  // Through-year undershoot + exclusive boundary seeds fail.
  const seedUnder = censusRows([{ ds: "calc", id: "seed", index: 0, name: "Cholestyramine",
    reference: "Harriet Lane 24e Ch.31 (Cholestyramine monograph)",
    label: "Child 2-16 yr maintenance", gate: 24, maxAge: 192 }], bands).violations;
  assert.ok(seedUnder.some((v) => v.startsWith("maxAge-undershoots")), seedUnder.join(";"));
  const seedExcl = censusRows([{ ds: "calc", id: "seed", index: 0, name: "Cholestyramine",
    reference: "Harriet Lane 24e Ch.31 (Cholestyramine monograph)",
    label: "Child over 2 yr", gate: 24 }], bands).violations;
  assert.ok(seedExcl.some((v) => v.startsWith("exclusive-boundary")), seedExcl.join(";"));
  // Population-word upper seed: neonate-only without maxAge fails.
  const seedNeo = censusRows([{ ds: "calc", id: "seed", index: 0, name: "Cholestyramine",
    reference: "Harriet Lane 24e Ch.31 (Cholestyramine monograph)",
    label: "Neonate maintenance", gate: 0 }], bands).violations;
  assert.ok(seedNeo.some((v) => v.startsWith("upper-bound-unenforced")), seedNeo.join(";"));
});

test("12A Misleading 3: neonate-only rows carry maxAge", () => {
  const amino = get("aminophylline").doses;
  const neo = amino[6]; // loop-19A neonatal asthma infusion row appended at [7]
  assert.equal(neo.maxAgeMonths, 1);
  assert.equal(calculateDose(neo, 70, 216).dose, "—");
  for (const [id, f] of [["fx-alprostadil", get], ["f-alprostadil-ivInfusion", fget]])
    for (const r of rowsOf(id, f)) {
      assert.equal(r.maxAgeMonths, 1, `${id} ${r.label}`);
      assert.equal(out(calculateDose(r, 70, 216)), "—", id);
    }
});

test("12A Misleading 5: age-banded ranges split (aminophylline/atovaquone/famotidine)", () => {
  const amino = get("aminophylline").doses.slice(1, 6);
  assert.deepEqual(amino.map((r) => [r.value ?? r.min, r.max ?? r.value, r.minAgeMonths, r.maxAgeMonths ?? null]),
    [[0.5, 0.5, 1.5, 6], [0.6, 0.7, 6, 12], [1, 1.2, 12, 108] /* loop-13A: partitioned at 9th birthday, no overlap */, [0.9, 0.9, 108, 156], [0.7, 0.7, 156, null]]);
  // 2-month-old cannot get the 1-9 yr rate.
  assert.equal(calculateDose(amino[2], 5, 2).dose, "—");
  const ato = get("fx-atovaquone").doses;
  assert.equal(ato[1].value, 22.5); // 4-24 mo treatment per-dose half of 45/day
  assert.equal(ato[5].value, 45); // 4-24 mo prophylaxis
  assert.deepEqual([ato[5].minAgeMonths, ato[5].maxAgeMonths], [4, 25]);
  const fato = fget("f-atovaquone-syrup").dosing;
  assert.ok(fato.some((r) => r.value === 45 && r.minAgeMonths === 4 && /treatment/.test(r.label)));
  const fam = get("fx-famotidine").doses;
  assert.deepEqual(fam.map((r) => [r.value ?? r.min, r.max ?? r.value, r.minAgeMonths, r.maxAgeMonths ?? null]),
    [[0.5, 0.5, 3, 12], [0.5, 0.6, 12, 156], [20, 20, 156, null]] /* loop-13A >12 convention */);
  assert.equal(calculateDose(fam[1], 70, 216).dose, "—"); // no per-kg at 18 yr
  for (const id of ["f-famotidine-tab", "f-famotidine-syrup"]) {
    const rows = fget(id).dosing;
    assert.ok(rows.some((r) => r.minAgeMonths === 3 && r.maxAgeMonths === 12), id);
    assert.ok(rows.some((r) => r.value === 20 && r.minAgeMonths === 156) /* loop-13A */, id);
    assert.ok(rows.some((r) => r.maxAgeMonths === 156 && r.maxAgeExclusive), id);
  }
});

test("12A Misleading 6/7: vitamin D alias, conservative labels, dex/norepi ranges", () => {
  const vitD = get("vitamin-d");
  assert.equal(monographOf(vitD.name, vitD.reference, bands), "cholecalciferol");
  assert.match(vitD.reference, /Cholecalciferol monograph/);
  assert.equal(monographOf("Vitamin D", "WHO PF 2024", bands), "cholecalciferol");
  // Conservative gates state the HL population accurately.
  assert.match(get("neostigmine").doses[0].label, /HL all-ages figure.*conservative 1 mo gate/);
  assert.match(get("fx-mannitol-iv").doses[0].label, /HL unqualified ICP figure; conservative 1 mo gate/);
  assert.match(fget("f-mannitol-iv").dosing[0].label, /conservative 1 mo gate/);
  assert.match(get("immunoglobulin-ivig").doses[0].label, /HL unqualified figure; conservative 1 mo gate/);
  assert.match(get("fx-diazoxide").doses[0].label, /newborn\/infant usual 5-15 specialist, excluded here/);
  // Dexmedetomidine: one range across surfaces (HL child 0.2-1).
  assert.equal(get("dexmedetomidine").doses[0].max, 1);
  assert.match(get("dexmedetomidine").doses[0].notes, /above 1 is specialist-only/);
  assert.equal(INFUSION_DRUGS.find((d) => d.id === "dexmedetomidine-infusion").maxDose, 1);
  // Norepinephrine calculator min = HL start.
  assert.equal(get("norepinephrine").doses[0].min, 0.05);
});

test("12A Misleading 8 + Minor 6: infusion scope, isoproterenol, printed pages", () => {
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
  for (const d of INFUSION_DRUGS) {
    assert.ok(d.ageNote && d.ageNote.length > 20, `${d.id} ageNote`);
    assert.doesNotMatch(d.reference ?? "", /PDF p/, `${d.id} printed-page reference`);
  }
  assert.match(INFUSION_DRUGS.find((d) => d.id === "dopamine").reference, /p\.968/);
  assert.match(INFUSION_DRUGS.find((d) => d.id === "midazolam-infusion").ageNote, /neonate 30-60 mcg\/kg\/hr.*infant\/child 60-120/);
  assert.equal(INFUSION_DRUGS.find((d) => d.id === "alprostadil").maxAgeMonths, 1);
  // Isoproterenol un-quarantined per HL neonate-child 0.05-2.
  for (const [id, f] of [["fx-isoproterenol", get], ["f-isoproterenol-inotrope", fget]]) {
    const r = rowsOf(id, f)[0];
    assert.notEqual(r.calculable, false, id);
    assert.deepEqual([r.min, r.max, r.maxAgeMonths, r.maxAgeExclusive], [0.05, 2, 216, true], id);
    assert.doesNotMatch(r.label + r.notes, /UNVERIFIED|could not be verified/, id);
    assert.notEqual(out(calculateDose(r, 10, 60)), "—", id);
    assert.equal(out(calculateDose(r, 70, 216)), "—", id);
  }
});

test("12A Minor 1-5,7: through-year, basis labels, exclusive, bands, sample residuals", () => {
  // Through-year: topiramate 2-16 yr reaches 204 exclusive both datasets.
  for (const r of get("fx-topiramate").doses) {
    assert.deepEqual([r.maxAgeMonths, r.maxAgeExclusive], [204, true]);
    assert.notEqual(calculateDose(r, 40, 198).dose, "—"); // 16.5 yr included
    assert.equal(calculateDose(r, 70, 216).dose, "—");
  }
  // Amantadine formulary daily-total labels; hydroxychloroquine basis.
  const am = fget("f-amantadine-hydrochloride-syrup").dosing;
  for (const i of [1, 4]) {
    assert.match(am[i].label, /^DAILY TOTAL/, `amantadine[${i}]`);
    assert.equal(am[i].doseBasis, "per-day");
  }
  assert.equal(get("fx-hydroxychloroquine-sulfate").doses[2].doseBasis, "per-day");
  // Exclusive boundaries enforced at exactly X.
  assert.equal(calculateDose(get("vecuronium").doses[1], 10, 1.75).dose, "—");
  assert.equal(calculateDose(get("fx-albendazole").doses[0], 15, 24).dose, "—");
  assert.equal(calculateDose(get("fx-omeprazole-iv").doses[0], 15, 12).dose, "—");
  assert.equal(get("fx-calcitriol").doses[0].minAgeExclusive, true); // loop-14A initial row; 1-5yr maintenance at [1]
  // Nortriptyline enuresis bands + weight gates.
  for (const [id, f] of [["fx-nortriptyline-hydrochloride", get],
                         ["f-nortriptyline-hydrochloride-syrup", fget]]) {
    const rows = rowsOf(id, f);
    assert.deepEqual([rows[0].minAgeMonths, rows[0].maxAgeMonths, rows[0].minWeightKg, rows[0].maxWeightKg],
      [96, 144, 26, 35], id);
    assert.equal(out(calculateDose(rows[0], 70, 216)), "—", id);
    assert.ok(rows.some((r) => r.value === 10 && r.minAgeMonths === 72 && r.maxWeightKg === 25), id);
  }
  // Sulfadiazine: 12 mo is course duration, not an age cap.
  for (const [id, f] of [["fx-sulfadiazine", get], ["f-sulfadiazine-syrup", fget]]) {
    const r = rowsOf(id, f)[1];
    assert.deepEqual([r.maxAgeMonths, r.maxAgeExclusive], [24, true], id);
    assert.match(r.notes, /treatment duration/);
    assert.notEqual(out(calculateDose(r, 9, 13)), "—", id); // course continuing past 12 mo
  }
  // Sample-50 residuals already labelled/conservative; chlorpromazine
  // antiemetic gate is over 6 mo (not 5 yr) with age-banded maxima.
  const chlor = get("fx-chlorpromazine").doses;
  assert.equal(chlor[0].minAgeMonths, 6);
  assert.ok(chlor.some((r) => r.maxAgeMonths === 60 && r.maxDailyDose_num === 40));
  assert.ok(chlor.some((r) => r.minAgeMonths === 60 && r.maxDailyDose_num === 75));
});

test("12A counts", () => {
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */ /* loop-24A +3 */ /* loop-23A +8 */ /* loop-21A tetany +1 */ /* loop-20A */ /* loop-19A +31 */ /* loop-18A +31 */ /* loop-17A +13 */) /* loop-16A +17 */ /* loop-15A +15 */ /* loop-14A +10 */; // loop-13A +4
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ + pip-taz entries removed */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */ /* loop-24A +5 */ /* loop-23A +8 */ /* loop-20A */ /* loop-19A +40 */ /* loop-18A +27 */ /* loop-17A +13 */) /* loop-16A +14 */ /* loop-15A +18 */ /* loop-14A +6 */; // loop-13A +2
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
});
