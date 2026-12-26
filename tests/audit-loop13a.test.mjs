/**
 * Loop-13A audit regression tests (2026-12-12) — reaudit-loop12-1
 * Wrong 3 / Misleading 8 / Minor 5: trazodone QHS + split caps,
 * furosemide PO adult-80 cap removal, ciprofloxacin child gate,
 * FIGURE_BANDS expanded to all split/mirrored rows, atovaquone /
 * acetylcysteine attribution, parser upper forms (not-for-over-X,
 * X maximum, ≤X), population-word ceilings (child rows never
 * calculate at 216 mo), specific infusion ageNotes for all 38
 * with clonidine/propofol/vecuronium/dex/midazolam range
 * reconciliation, uniform >12 convention with no overlapping
 * double answers, month-band + inclusive-maxAge under-X,
 * vitamin D insufficiency/deficiency split, non-calculable row
 * census, negative printed pages, famotidine notes, dex loading
 * cap removal.
 * Run: TMPDIR=<writable> node --test tests/audit-loop13a.test.mjs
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
  declaredLowerBound, declaredUpperBound,
} from "./hl-census.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-loop13-"));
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

test("13A census: exact stats, violations 0, non-calc census clean", () => {
  const { rows, non } = censusAll();
  const { stats, violations } = censusRows(rows, bands);
  console.log("Loop-13A HL census:", JSON.stringify(stats),
    "monographs:", Object.keys(bands).length, "figureBands:", Object.keys(FIGURE_BANDS).length);
  // 1515 = 1501 (loop-13A) + loop-14A split rows (14 net calculable)
  // + acetylcysteine split (2).
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */, mapped: 1955 /* loop-36A +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */ /* loop-24A +8 */ /* loop-23A +16 */ /* loop-22A atomoxetine +2 calculable */, named: 119 /* loop-37A */, exceptionRows: 85 /* loop-34A quinidine +2 */ /* loop-31A oxcarbazepine +2 */ } /* loop-21A tetany +1 */ /* loop-20A */ /* loop-19A splits +72 */ /* loop-18A splits +61, domperidone duplicate -1 named */ /* loop-17A splits +30 */ /* loop-16A splits +31 */ /* loop-15A splits +37 */ /* loop-14A splits +14 */);
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372 /* loop-19A +16 */ /* loop-18A +130 */ /* loop-17A +48 */) /* loop-16A +24 */ /* loop-15A +41 */; // loop-14A +22 split-band entries
  const nc = censusNonCalcRows(non);
  assert.deepEqual(nc.stats, { rows: 409 /* loop-34A +1 */ /* loop-30A glucagon x2 calculable */ /* loop-22A */, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* I 2026-12-20 */ /* loop-34A +2 */, /* loop-18A */ populationNotEncodedInLabel: 12, unverifiedInLabel: 2 /* loop-34A -1 */, labelledInNotesOnly: 66 /* loop-30A */ /* loop-22A */ } /* loop-17A noncalc rows encoded */ /* loop-15A label-only tiers */); // loop-14A pre-suffix tiers
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */ /* loop-24A +3 */ /* loop-23A +8 */ /* loop-21A tetany +1 */ /* loop-20A */ /* loop-19A +31 */ /* loop-18A +31 */ /* loop-17A +13 */) /* loop-16A +17 */ /* loop-15A +15 */ /* loop-14A +10 */;
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ + pip-taz entries removed */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */ /* loop-24A +5 */ /* loop-23A +8 */ /* loop-20A */ /* loop-19A +40 */ /* loop-18A +27 */ /* loop-17A +13 */) /* loop-16A +14 */ /* loop-15A +18 */ /* loop-14A +6 */;
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
});

test("13A Wrong 1 + Misleading 6: trazodone QHS, split caps 25/50", () => {
  for (const rows of [get("fx-trazodone").doses, fget("f-trazodone-syrup").dosing]) {
    assert.equal(rows.length, 3);
    for (const r of rows) assert.match(r.frequency, /QHS/);
    assert.equal(rows[0].maxSingleDose_num, 25); // 18 mo-<3 yr
    assert.deepEqual([rows[0].minAgeMonths, rows[0].maxAgeMonths], [18, 36]);
    assert.equal(rows[1].maxSingleDose_num, 50); // 3-5 yr
    assert.deepEqual([rows[1].minAgeMonths, rows[1].maxAgeMonths], [36, 72]);
    assert.deepEqual([rows[2].min, rows[2].max, rows[2].minAgeMonths], [25, 50, 72]);
    assert.doesNotMatch(rows[2].frequency, /BID/);
  }
  const t = get("fx-trazodone").doses;
  assert.equal(calculateDose(t[0], 20, 24).dose, "20 – 25 mg/dose"); // capped 25, not 20-40
  assert.equal(calculateDose(t[0], 20, 48).dose, "—");
  assert.equal(calculateDose(t[1], 20, 48).dose, "20 – 40 mg/dose");
  assert.equal(calculateDose(t[2], 30, 72).dose, "25 – 50 mg");
});

test("13A Wrong 2: furosemide PO adult 80 mg cap removed (HL 6 mg/kg)", () => {
  const calc = get("furosemide").doses;
  assert.equal(calc[1].maxSingleDose_num, undefined);
  assert.match(calc[1].notes, /6 mg\/kg\/dose/);
  assert.match(calc[1].notes, /adult.*NOT a cap/i);
  assert.equal(calc[0].maxSingleDose_num, 200); // IV cap retained
  for (const id of ["f-furosemide-tab", "f-furosemide-syrup"]) {
    assert.equal(fget(id).dosing[0].maxSingleDose_num, undefined, id);
    assert.equal(fget(id).dosing[0].adultMaxDose_num, undefined, id);
  }
  // 70 kg adolescent: loop-30A HL starting dose 2 mg/kg, not truncated at adult 80.
  assert.equal(calculateDose(calc[1], 70, 180).dose, "140 mg");
});

test("13A Wrong 3: ciprofloxacin child figure gated at 12 mo, all mirrors", () => {
  const c = get("fx-ciprofloxacin").doses;
  const childRows = c.filter((r) => /child\/adolescent 12 mo and over/.test(r.label));
  assert.equal(childRows.length, 4); // loop-26A complicated-UTI split
  for (const r of childRows) {
    assert.equal(r.minAgeMonths, 12);
    assert.equal(calculateDose(r, 5, 1).dose, "—");
    assert.equal(calculateDose(r, 5, 11).dose, "—");
    assert.notEqual(calculateDose(r, 10, 12).dose, "—");
  }
  for (const id of ["f-ciprofloxacin-tab", "f-ciprofloxacin-syrup", "f-ciprofloxacin-iv"]) {
    assert.equal(fget(id).dosing[0].minAgeMonths, 12, id);
    assert.match(fget(id).dosing[0].label, /12 mo and over/, id);
  }
});

test("13A Misleading 1: figure bands cover mirrors; seeded relabels fail", () => {
  const seed = (ds, id, index, label) => {
    const d = ds === "calc" ? get(id) : fget(id);
    const r = (d.doses ?? d.dosing)[index];
    return censusRows([{ ds, id, index, name: d.name, reference: d.reference, label,
      gate: r.minAgeMonths ?? 0, exclusive: !!r.minAgeExclusive,
      maxAge: r.maxAgeMonths, maxExclusive: !!r.maxAgeExclusive }], bands).violations;
  };
  // Formulary atovaquone 45 mg/kg/day row relabelled infant 1 mo+.
  const atova = fget("f-atovaquone-syrup").dosing;
  const i45 = atova.findIndex((r) => r.minAgeMonths === 4 && /45/.test(r.label + (r.notes ?? "")));
  assert.ok(i45 >= 0);
  assert.ok(seed("form", "f-atovaquone-syrup", i45, "infant 1 mo and over").length > 0);
  // Calc atovaquone 25 mo+ row relabelled infant.
  const atovaC = get("fx-atovaquone").doses;
  const i25 = atovaC.findIndex((r) => r.minAgeMonths === 25);
  assert.ok(i25 >= 0);
  assert.ok(seed("calc", "fx-atovaquone", i25, "infant 25 mo and over").length > 0);
  // Formulary famotidine per-kg row relabelled infant 1 mo+.
  const fam = fget("f-famotidine-tab").dosing;
  const iFam = fam.findIndex((r) => r.minAgeMonths === 12);
  assert.ok(seed("form", "f-famotidine-tab", iFam, "infant 1 mo and over").length > 0);
  // Ciprofloxacin child row relabelled from 1 mo.
  const cip = get("fx-ciprofloxacin").doses;
  const iCip = cip.findIndex((r) => r.minAgeMonths === 12);
  assert.ok(seed("calc", "fx-ciprofloxacin", iCip, "infant 1 mo and over").length > 0);
  // Trazodone / vitamin D / acetylcysteine mirrors registered.
  for (const k of ["calc:fx-trazodone[0]", "form:f-trazodone-syrup[2]",
                   "calc:vitamin-d[1]", "calc:fx-acetylcysteine[0]",
                   "form:f-acetylcysteine-syrup[1]", "form:f-ciprofloxacin-iv[0]"])
    assert.ok(FIGURE_BANDS[k], k);
});

test("13A Misleading 1: atovaquone + acetylcysteine attribution", () => {
  const a = get("fx-atovaquone").doses;
  const ext = a.find((r) => /NOT calculated \(no HL treatment band\)/.test(r.label)); // K3: J7 non-calculable, extrapolation named in notes
  assert.ok(ext && ext.calculable === false && /SPECIALIST EXTRAPOLATION/.test(ext.notes), "1-<4 mo treatment row non-calculable extrapolation");
  assert.match(ext.notes, /not an HL band|NOT.*Harriet Lane/i);
  for (const rows of [a, fget("f-atovaquone-syrup").dosing])
    for (const r of rows.filter((x) => x.minAgeMonths === 25))
      assert.match(r.label, /25 mo and over/);
  for (const d of [get("fx-acetylcysteine"), fget("f-acetylcysteine-syrup")]) {
    assert.match(d.reference, /Product label/);
    const rows = d.doses ?? d.dosing;
    assert.equal(rows.length, 2);
    assert.deepEqual(rows.map((r) => [r.value, r.minAgeMonths]), [[100, 24], [200, 84]]);
    for (const r of rows) assert.match(r.notes, /NOT a Harriet Lane figure/);
  }
});

test("13A Misleading 2: parser upper/lower forms, negations, risk clause", () => {
  assert.equal(declaredUpperBound("not for children over 12 yr"), 156);
  assert.equal(declaredUpperBound("child (≤12 years of age)"), 156);
  assert.equal(declaredUpperBound("child 12 yr maximum"), 156);
  assert.equal(declaredUpperBound("child 2 yr and over; hepatic risk under 2 yr"), 216);
  assert.equal(declaredUpperBound("child 2 yr and over (hepatic risk under 2 yr)"), 216);
  assert.equal(declaredUpperBound("child 2 yr and over (max age 12 yr)"), 144);
  assert.equal(declaredUpperBound("infant 4-24 mo"), 24.001); // month bands exact
  assert.equal(declaredUpperBound("infant/child 4 mo to under 25 mo"), 25);
  assert.equal(declaredLowerBound("more than 2 yr"), 24);
  assert.equal(declaredLowerBound("aged 2 years and above"), 24);
  assert.equal(declaredLowerBound("over 12 yr maintenance"), 156); // >12 convention
  assert.equal(declaredLowerBound("over 2 yr"), 24);
  assert.equal(declaredLowerBound("not suitable for neonates; child dose"), 12);
  assert.equal(declaredLowerBound("infants should not receive this; child dose"), 12);
  assert.equal(declaredLowerBound("infantile colic — child dose"), 12);
});

test("13A Misleading 2/5: population ceilings — child never at 216 mo", () => {
  const { rows } = censusAll();
  let child = 0, adol = 0, infant = 0;
  for (const [ds, arr, key] of [["calc", DRUGS, "doses"], ["form", FORMULARY_DRUGS, "dosing"]])
    for (const d of arr) for (const r of d[key]) {
      if (r.calculable === false) continue;
      const primary = r.label.replace(/\([^)]*\)/g, " ").split(";")[0].toLowerCase();
      const calc = ds === "calc"
        ? (age) => calculateDose(r, 20, age).dose
        : (age) => out(calculateFormularyDose(r, 20, age));
      if (/\bchild/.test(primary) && !/adolescent|adult|all ages/.test(primary)
          && (r.maxAgeMonths === undefined || r.maxAgeMonths === 216)) {
        child++;
        assert.equal(calc(216), "—", `${ds}:${d.id} ${r.label}`);
      }
      if (/adolescent/.test(primary) && !/adult|all ages/.test(primary)
          && (r.maxAgeMonths === undefined || r.maxAgeMonths === 216)) { // loop-14A effective ceiling 216 inclusive
        adol++;
        assert.equal(calc(228), "—", `${ds}:${d.id} ${r.label}`);
      }
      if (/\binfant/.test(primary) && !/child|adolescent|adult|all ages/.test(primary)
          && (r.maxAgeMonths === undefined || r.maxAgeMonths === 12)) {
        infant++;
        assert.equal(calc(12), "—", `${ds}:${d.id} ${r.label}`);
      }
    }
  console.log("population-ceiling rows checked:", { child, adol, infant, censusRows: rows.length });
  assert.ok(child > 100 && adol > 0);
});

test("13A Misleading 4: >12 uniform, no overlapping double answers", () => {
  const live = (rows, age, wt = 30) =>
    rows.filter((r) => r.calculable !== false && calculateDose(r, wt, age).dose !== "—");
  // Phenobarbital maintenance: 12.5 yr one answer, 13 yr the over-12 row.
  const pheno = get("phenobarbital").doses.filter((r) => /[Mm]aintenance/.test(r.label));
  assert.equal(live(pheno, 150).length, 1);
  assert.match(live(pheno, 156)[0].label, /over 12/);
  // Atovaquone treatment at 24.5 mo: only the 45 mg/kg/day band.
  const atovaTx = get("fx-atovaquone").doses.filter((r) => /treatment/i.test(r.label));
  assert.equal(live(atovaTx, 24.5, 10).length, 1);
  // Aminophylline maintenance at 9.5 yr: only the 0.9 band.
  const amino = get("aminophylline").doses.filter((r) => /maintenance/i.test(r.label));
  const at95 = live(amino, 114);
  assert.equal(at95.length, 1);
  assert.match(at95[0].label, /9-12|9 yr/);
  // Famotidine: 12.5 yr per-kg only; 13 yr fixed only.
  const fam = get("fx-famotidine").doses;
  assert.equal(live(fam, 150).length, 1);
  assert.match(live(fam, 150)[0].label, /per-kg|1-12|1 yr to under 13/);
  assert.match(live(fam, 156).map((r) => r.label).join(" "), /13 yr and over/);
  // Over-12 rows gated 156 everywhere named in the reaudit.
  for (const id of ["phenobarbital"]) {
    const r = get(id).doses.find((x) => /over 12/.test(x.label));
    assert.equal(r.minAgeMonths, 156, id);
  }
});

test("13A Misleading 5: inclusive maxAge under-X blocked at exactly X", () => {
  const seed = censusRows([{ ds: "calc", id: "seed", index: 0, name: "Seed",
    reference: "Harriet Lane 24e Ch.31 (Seed monograph)",
    label: "child under 6 yr", gate: 0, exclusive: false,
    maxAge: 72, maxExclusive: false }], bands).violations;
  assert.ok(seed.length > 0, "inclusive maxAge=X with under-X label fails census");
  // Budesonide croup row: under 6 yr, blocked at 72 mo.
  const bud = get("budesonide-nebulized").doses[0];
  assert.deepEqual([bud.maxAgeMonths, bud.maxAgeExclusive], [72, true]);
  assert.equal(calculateDose(bud, 20, 72).dose, "—");
  assert.notEqual(calculateDose(bud, 20, 71).dose, "—");
});

test("13A Misleading 7: vitamin D insufficiency/deficiency split", () => {
  const v = get("vitamin-d").doses;
  assert.equal(v.length, 4);
  assert.deepEqual(v.map((r) => [r.min ?? r.value, r.max ?? r.value]),
    [[1000, 1000], [2000, 4000], [2000, 2000], [5000, 6000]]);
  assert.match(v[0].label, /Insufficiency.*neonate\/infant under 1 yr/);
  assert.match(v[1].label, /Deficiency.*neonate\/infant under 1 yr/);
  assert.notEqual(calculateDose(v[1], 4, 0).dose, "—"); // neonate included
  assert.equal(calculateDose(v[1], 10, 12).dose, "—");
  assert.match(v[3].notes, /50,000 IU once weekly/);
});

test("13A Misleading 3 + Minor 1/3/4: infusion ageNotes + reconciliation", () => {
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
  for (const d of INFUSION_DRUGS) {
    assert.ok(d.ageNote && d.ageNote.length > 40, d.id);
    assert.doesNotMatch(d.ageNote, /verify the monograph population\/age band for this child/, d.id);
    assert.doesNotMatch(d.reference ?? "", /p\.-/, d.id);
  }
  const inf = (id) => INFUSION_DRUGS.find((d) => d.id === id);
  assert.match(inf("clonidine-infusion").ageNote, /NO calculator\/formulary counterpart/);
  assert.match(inf("clonidine-infusion").ageNote, /PO\/transdermal\/epidural only/);
  assert.equal(inf("propofol-infusion").minAgeMonths, 36);
  assert.match(inf("propofol-infusion").reference, /p\.34/);
  assert.match(inf("propofol-infusion").ageNote, /refractory status epilepticus only/i);
  assert.match(inf("ketamine-infusion").reference, /p\.23/);
  assert.match(inf("ketamine-infusion").ageNote, /status asthmaticus.*1 mg\/kg\/hr/);
  assert.match(inf("vecuronium-infusion").ageNote, /1-1\.5 mcg\/kg\/min/);
  assert.match(inf("vecuronium-infusion").ageNote, /1\.5-2\.5 mcg\/kg\/min/);
  assert.match(inf("vecuronium-infusion").notes, /0\.06-0\.09 mg\/kg\/hr/);
  assert.equal(inf("dexmedetomidine-infusion").minAgeMonths, 1);
  assert.deepEqual([inf("dexmedetomidine-infusion").minDose,
                    inf("dexmedetomidine-infusion").maxDose], [0.2, 1]);
  assert.equal(inf("midazolam-infusion").maxDose, 120);
  assert.match(inf("midazolam-infusion").ageNote, /60-120 mcg\/kg\/hr/);
  assert.equal(inf("labetalol-infusion").minAgeMonths, 12);
  assert.equal(inf("milrinone").minAgeMonths, 1);
  assert.equal(inf("vasopressin").minAgeMonths, 1);
  assert.equal(inf("esmolol").minAgeMonths, 1);
  // Calculator/formulary midazolam sedation = 60-120 mcg/kg/hr.
  const mid = get("midazolam").doses.find((r) => /infusion/i.test(r.label));
  assert.deepEqual([mid.min, mid.max], [0.06, 0.12]);
  const midF = fget("f-midazolam-iv").dosing.find((r) => r.min === 0.06);
  assert.ok(midF && midF.max === 0.12);
  // Procedural max-total is cumulative, not a single-dose cap.
  const proc = get("midazolam").doses.slice(0, 3);
  assert.deepEqual(proc.map((r) => r.maxCumulativeDose_num), [6, 10, 10]);
  for (const r of proc) assert.equal(r.maxSingleDose_num, undefined);
  const po = get("midazolam").doses.find((r) => /premedication/i.test(r.label));
  assert.match(po.notes, /younger.*1 mg\/kg|6 mo-5 yr.*1 mg\/kg/);
  // Dex loading: no invented cap on either surface.
  const dexC = get("dexmedetomidine").doses.find((r) => /loading/i.test(r.label));
  const dexF = fget("f-dexmedetomidine-iv").dosing.find((r) => /loading/i.test(r.label));
  for (const r of [dexC, dexF]) {
    assert.match(r.notes, /no mcg cap/i);
    assert.equal(r.adultMaxDose_num, undefined);
  }
  assert.notEqual(calculateDose(dexC, 70, 180).dose, "—");
});

test("13A Minor 2: famotidine formulary notes de-duplicated, no stale cap", () => {
  for (const id of ["f-famotidine-tab", "f-famotidine-syrup"]) {
    const notes = fget(id).dosing.map((r) => r.notes ?? "").join(" ");
    assert.doesNotMatch(notes, /max 40 mg\/dose BID/, id);
    assert.match(notes, /40 mg\/day/, id);
  }
  const fixed = get("fx-famotidine").doses.find((r) => /13 yr and over/.test(r.label));
  assert.equal(fixed.minAgeMonths, 156);
});
