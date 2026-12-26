/**
 * Loop-14A audit regression tests (2026-12-12) — reaudit-loop13-1
 * Wrong 2 / Misleading 6 / Minor 3: beclomethasone QVAR 4-11 yr
 * max 80 BID + nebulised citation removed, carbinoxamine IR
 * TID-QID vs ER 6-16 Q12 hr, non-calculable census pre-suffix
 * tiered (not self-fulfilling), imipenem 4 wk-3 mo band,
 * calcitriol 1-5 yr maintenance, HCTZ numeric age-banded maxima,
 * adolescent ceiling vs 216-mo engine scope reconciliation,
 * parser residuals (birth-to-X / neonatal-only / teenagers /
 * under-18s / negated lower bounds / word numbers), minors
 * (calcitriol initial exclusive, nortriptyline over-11 gate,
 * spironolactone frequency), plus sample-50 offset-25 finds
 * (fluticasone split + nebulised citation, fexofenadine bands,
 * clobazam weight split, olanzapine agitation label, simethicone
 * bands, valacyclovir varicella/zoster split, ketorolac daily
 * cap, griseofulvin caps, azelastine-fluticasone BID).
 * Run: TMPDIR=<writable> node --test tests/audit-loop14a.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-loop14-"));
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

test("14A census: exact stats, violations 0, non-calc tiers pre-suffix", () => {
  const { rows, non } = censusAll();
  const { stats, violations } = censusRows(rows, bands);
  console.log("Loop-14A HL census:", JSON.stringify(stats),
    "figureBands:", Object.keys(FIGURE_BANDS).length);
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */, mapped: 1955 /* loop-36A +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */ /* loop-24A +8 */ /* loop-23A +16 */ /* loop-22A atomoxetine +2 calculable */, named: 119 /* loop-37A */, exceptionRows: 85 /* loop-34A quinidine +2 */ /* loop-31A oxcarbazepine +2 */ } /* loop-21A tetany +1 */ /* loop-20A */ /* loop-19A splits +72 */ /* loop-18A splits +61, domperidone duplicate -1 named */ /* loop-17A splits +30 */ /* loop-16A splits +31 */ /* loop-15A splits +37 */);
  assert.deepEqual(violations, []);
  assert.equal(Object.keys(FIGURE_BANDS).length, 372 /* loop-19A +16 */ /* loop-18A +130 */ /* loop-17A +48 */) /* loop-16A +24 */ /* loop-15A +41 */;
  const nc = censusNonCalcRows(non);
  // Loop-15A: tiers are label-only now (notes-only counted apart).
  assert.deepEqual(nc.stats, { rows: 409 /* loop-34A +1 */ /* loop-30A glucagon x2 calculable */ /* loop-22A */, populationStatedInLabel: 329 /* O 2026-12-21 O1 96-row labels: 409=329+12+2+66, probe-gina */ /* I 2026-12-20 */ /* loop-34A +2 */, /* loop-18A */ /* loop-17A */
    populationNotEncodedInLabel: 12 /* loop-17A */, unverifiedInLabel: 2 /* loop-34A -1 */,
    labelledInNotesOnly: 66 /* loop-30A */ /* loop-22A */ });
  assert.deepEqual(nc.violations, []);
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */ /* loop-24A +3 */ /* loop-23A +8 */ /* loop-21A tetany +1 */ /* loop-20A */ /* loop-19A +31 */ /* loop-18A +31 */ /* loop-17A +13 */) /* loop-16A +17 */ /* loop-15A +15 */;
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ + pip-taz entries removed */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */ /* loop-24A +5 */ /* loop-23A +8 */ /* loop-20A */ /* loop-19A +40 */ /* loop-18A +27 */ /* loop-17A +13 */) /* loop-16A +14 */ /* loop-15A +18 */;
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
});

test("14A Wrong 1: beclomethasone QVAR 4-11 max 80 BID; nebulised not HL", () => {
  const b = get("fx-beclomethasone-dipropionate");
  assert.equal(b.doses.length, 2);
  assert.deepEqual([b.doses[0].min, b.doses[0].max, b.doses[0].minAgeMonths,
    b.doses[0].maxAgeMonths], [40, 80, 48, 144]);
  assert.equal(calculateDose(b.doses[0], 20, 72).dose, "40 – 80 mcg/dose");
  assert.equal(calculateDose(b.doses[0], 20, 144).dose, "—");
  assert.deepEqual([b.doses[1].min, b.doses[1].max, b.doses[1].minAgeMonths,
    b.doses[1].maxSingleDose_num], [40, 160, 144, 320]);
  assert.match(b.doses[0].notes, /maximum 80 mcg BID/);
  assert.match(b.reference, /no nebulised form/);
  assert.doesNotMatch(b.formulations.join(" "), /Nebulising solution/);
  const neb = fget("f-beclomethasone-neb");
  assert.equal(neb.dosing[0].calculable, false);
  assert.match(neb.dosing[0].label, /no HL nebulised dose, not calculated/); // 2026-12-20 H: unverified figure removed entirely
  assert.equal(neb.dosing[0].min ?? neb.dosing[0].max ?? neb.dosing[0].value, undefined);
  assert.match(neb.dosing[0].notes, /no nebulised beclomethasone dose/);
  assert.match(neb.reference, /UNVERIFIED/);
  assert.equal(out(calculateFormularyDose(neb.dosing[0], 20, 72)), "See notes");
});

test("14A Wrong 2: carbinoxamine IR TID-QID vs ER 6-16 Q12 hr", () => {
  // Loop-19A: IR age-split + ER child bands + structured
  // 0.4 mg/kg/day ceiling on the 12 yr and over rows.
  for (const rows of [get("fx-carbinoxamine").doses, fget("f-carbinoxamine-syrup").dosing]) {
    assert.equal(rows.length, 7);
    assert.deepEqual([rows[0].minAgeMonths, rows[0].maxAgeMonths], [24, 72]);
    assert.match(rows[5].label, /Immediate-release/);
    assert.deepEqual([rows[5].min, rows[5].max], [4, 8]);
    assert.match(rows[5].frequency, /TID-QID/);
    assert.equal(rows[5].maxDailyDosePerKg_num, 0.4);
    assert.match(rows[6].label, /Extended-release/);
    assert.deepEqual([rows[6].min, rows[6].max], [6, 16]);
    assert.match(rows[6].frequency, /Every 12 hours/);
    assert.equal(rows[6].maxDailyDosePerKg_num, 0.4);
  }
  const c = get("fx-carbinoxamine").doses;
  assert.equal(calculateDose(c[5], 50, 180).dose, "4 – 6.666 mg"); // 20 mg/day ceiling / TID
  assert.equal(calculateDose(c[6], 50, 180).dose, "6 – 10 mg"); // 20 mg/day ceiling / BID
  assert.equal(calculateDose(c[1], 50, 180).dose, "—"); // child row stops at 12 yr
});

test("14A Misleading 1: non-calc census not self-fulfilling (pre-suffix, stricter)", () => {
  // Suffix-only seeded rows fail both checks: the injected words
  // are stripped and bare confirm/band/weight no longer count.
  const seed = censusNonCalcRows([
    { ds: "calc", id: "seed", index: 0, frequency: "Once daily",
      label: "Dose — non-calculable: confirm age/population band in notes",
      notes: "Confirm indication and organ function before prescribing." },
    { ds: "calc", id: "seed", index: 1, frequency: "Once daily",
      label: "Weight-band dose (confirm age/population band in notes)",
      notes: "Select band by weight. See notes." },
  ]);
  assert.equal(seed.violations.length, 4, JSON.stringify(seed.violations));
  assert.deepEqual(seed.stats, { rows: 2, populationStatedInLabel: 0,
    populationNotEncodedInLabel: 0, unverifiedInLabel: 0,
    labelledInNotesOnly: 0 }); // loop-15A label-only tier names
  // Named weight-band rows no longer pass on the word "weight":
  // they are explicit not-encoded / stated-age tiers in source.
  const { non } = censusAll();
  for (const id of ["dolutegravir", "artemether-lumefantrine", "rabeprazole"]) {
    const r = non.find((x) => x.id === id);
    assert.match(r.label, /age band not encoded|1 yr and over/, id);
  }
});

test("14A Misleading 2+3: imipenem 4wk-3mo and calcitriol 1-5yr bands", () => {
  for (const rows of [get("fx-imipenem-and-cilastatin").doses,
                      fget("f-imipenem-and-cilastatin-ivInfusion").dosing]) {
    const band = rows.find((r) => /4 wk to 3 mo/.test(r.label));
    assert.ok(band);
    assert.deepEqual([band.value, band.minAgeMonths, band.maxAgeMonths], [100, 1, 3]);
  }
  const imi = get("fx-imipenem-and-cilastatin").doses;
  const band = imi.find((r) => /4 wk to 3 mo/.test(r.label));
  assert.equal(calculateDose(band, 5, 2).dose, "500 mg/day"); // was a silent gap
  assert.equal(calculateDose(band, 5, 3).dose, "500 mg/day"); // HL band includes 3 mo
  assert.equal(calculateDose(band, 5, 4).dose, "—");
  for (const rows of [get("fx-calcitriol").doses, fget("f-calcitriol-syrup").dosing]) {
    const maint = rows.find((r) => /12 mo to 60 mo/.test(r.label));
    assert.ok(maint);
    assert.deepEqual([maint.min, maint.max, maint.minAgeMonths, maint.maxAgeMonths],
      [0.25, 0.75, 12, 60]);
    // Minor 1: initial row is over-1-yr exclusive — blocked at 12 mo,
    // maintenance row is the one that calculates at exactly 12 mo.
    assert.equal(rows[0].minAgeExclusive, true);
  }
  const cal = get("fx-calcitriol").doses;
  assert.equal(calculateDose(cal[0], 10, 12).dose, "—");
  assert.equal(calculateDose(cal[1], 10, 36).dose, "0.25 – 0.75 mcg/dose");
  assert.equal(calculateDose(cal[1], 10, 60).dose, "0.25 – 0.75 mcg/dose");
  assert.equal(calculateDose(cal[1], 10, 61).dose, "—");
});

test("14A Misleading 4: HCTZ numeric age-banded maxima bind in engine", () => {
  const h = get("fx-hydrochlorothiazide").doses;
  assert.deepEqual(h.slice(1, 4).map((r) => r.maxDailyDose_num), [37.5, 100, 200]);
  assert.equal(calculateDose(h[2], 70, 144).dose, "70 – 100 mg/day"); // 2-12 yr cap 100
  assert.equal(calculateDose(h[3], 70, 180).dose, "70 – 140 mg/day"); // adolescent cap 200
  assert.equal(calculateDose(h[1], 30, 18).dose, "30 – 37.5 mg/day"); // under-2 cap 37.5
  const hf = fget("f-hydrochlorothiazide-syrup").dosing;
  assert.deepEqual([hf[1].maxDailyDose_num, hf[3].maxDailyDose_num, hf[4].maxDailyDose_num],
    [37.5, 100, 200]);
});

test("14A Misleading 5: adolescent ceiling reconciled with 216 engine scope", () => {
  // Convention: HL adolescent band declared to 228, app scope
  // hard-stops at 216 inclusive in BOTH engines; load-time
  // ceiling encodes 216 inclusive for adolescent/teen rows.
  assert.equal(declaredUpperBound("adolescent 12 yr and over"), 228);
  const adol = get("fx-nortriptyline-hydrochloride").doses[2];
  assert.deepEqual([adol.maxAgeMonths, adol.maxAgeExclusive], [216, false]);
  assert.notEqual(calculateDose(adol, 40, 216).dose, "—");
  assert.equal(calculateDose(adol, 40, 216.1).dose, "—");
  assert.equal(calculateDose(adol, 40, 228).dose, "—");
  const adolF = fget("f-nortriptyline-hydrochloride-syrup").dosing[2];
  assert.notEqual(out(calculateFormularyDose(adolF, 40, 216)), "—");
  assert.equal(out(calculateFormularyDose(adolF, 40, 216.1)), "—");
  // Child rows still never calculate at exactly 216; nothing at all
  // calculates past 216 in either engine.
  let past216 = 0, at216 = 0;
  for (const [ds, arr, key] of [["calc", DRUGS, "doses"], ["form", FORMULARY_DRUGS, "dosing"]])
    for (const d of arr) for (const r of d[key]) {
      if (r.calculable === false) continue;
      const calc = ds === "calc"
        ? (age) => calculateDose(r, 40, age).dose
        : (age) => out(calculateFormularyDose(r, 40, age));
      if (calc(216.1) !== "—") past216++;
      if (calc(216) !== "—") at216++;
    }
  assert.equal(past216, 0);
  assert.ok(at216 > 0);
  console.log("rows calculating at exactly 216 mo:", at216);
});

test("14A Misleading 6: parser residuals", () => {
  assert.deepEqual([declaredLowerBound("from birth to 12 yr"),
    declaredUpperBound("from birth to 12 yr")], [0, 156]);
  assert.deepEqual([declaredLowerBound("Neonatal dose only"),
    declaredUpperBound("Neonatal dose only")], [0, 1]);
  assert.deepEqual([declaredLowerBound("Teenagers"),
    declaredUpperBound("Teenagers")], [144, 228]);
  assert.equal(declaredUpperBound("under 18s"), 216);
  assert.equal(declaredLowerBound("not recommended in children under 2"), 24);
  assert.equal(declaredLowerBound("contraindicated below 6 yr"), 72);
  assert.equal(declaredLowerBound("avoid in infants"), 12);
  assert.deepEqual([declaredLowerBound("Children under twelve years"),
    declaredUpperBound("Children under twelve years")], [12, 144]);
  assert.deepEqual([declaredLowerBound("Paediatric dose (up to 12 years)"),
    declaredUpperBound("Paediatric dose (up to 12 years)")], [12, 156]); // loop-18A through-year up-to convention
});

test("14A Minor 2+3: nortriptyline over-11 gate, spironolactone frequency", () => {
  for (const rows of [get("fx-nortriptyline-hydrochloride").doses,
                      fget("f-nortriptyline-hydrochloride-syrup").dosing]) {
    assert.deepEqual([rows[2].minAgeMonths, rows[2].minAgeExclusive], [132, true]);
    assert.match(rows[2].label, /over 11 yr/);
  }
  const n = get("fx-nortriptyline-hydrochloride").doses[2];
  assert.equal(calculateDose(n, 40, 132).dose, "—"); // over 11, not at 11
  assert.notEqual(calculateDose(n, 40, 138).dose, "—"); // 11.5 yr, 36-54 kg
  const sp = get("fx-spironolactone").doses[0];
  assert.match(sp.frequency, /Once or twice daily \(neonate\) \/ BID-QID \(child\)/);
  assert.doesNotMatch(sp.frequency, /^Every 12 hours$/);
  for (const id of ["f-spironolactone-tab", "f-spironolactone-syrup"]) {
    assert.match(fget(id).dosing[0].frequency, /BID-QID/);
    assert.doesNotMatch(fget(id).dosing[0].frequency, /^Every 12 hours$/);
  }
});

test("14A sample offset-25: fluticasone split + nebulised citation", () => {
  const f = get("fx-fluticasone-propionate");
  // Loop-15A: 4-11 yr split MDI 44-88 (max 88) / DPI 50-100.
  assert.equal(f.doses.length, 4); // loop-26A >=12 yr MDI/DPI split
  assert.deepEqual([f.doses[0].min, f.doses[0].max, f.doses[0].minAgeMonths,
    f.doses[0].maxAgeMonths, f.doses[0].maxSingleDose_num], [44, 88, 48, 144, 88]);
  assert.equal(calculateDose(f.doses[0], 20, 72).dose, "44 – 88 mcg/dose");
  assert.deepEqual([f.doses[1].min, f.doses[1].max, f.doses[1].maxSingleDose_num], [50, 100, 100]);
  assert.deepEqual([f.doses[2].min, f.doses[2].max, f.doses[2].minAgeMonths], [88, 220, 144]); // loop-26A MDI
  assert.deepEqual([f.doses[3].min, f.doses[3].max, f.doses[3].minAgeMonths], [100, 250, 144]); // loop-26A DPI
  assert.doesNotMatch(f.formulations.join(" "), /Nebules/);
  const neb = fget("f-fluticasone-neb");
  assert.equal(neb.dosing[0].calculable, false);
  assert.match(neb.dosing[0].label, /no HL nebulised dose, not calculated/); // 2026-12-20 H: unverified figure removed entirely
  assert.equal(neb.dosing[0].min ?? neb.dosing[0].max ?? neb.dosing[0].value, undefined);
  assert.match(neb.reference, /UNVERIFIED/);
});

test("14A sample offset-25: fexofenadine/clobazam/olanzapine/simethicone/valacyclovir", () => {
  for (const rows of [get("fx-fexofenadine-pseudoephedrine").doses,
                      fget("f-fexofenadine-pseudoephedrine-syrup").dosing]) {
    assert.match(rows[0].frequency, /Once daily/);
    assert.match(rows[1].frequency, /Twice daily/);
    assert.deepEqual([rows[2].minAgeMonths, rows[2].maxAgeMonths], [6, 24]);
    assert.match(rows[2].label, /6 mo to under 2 yr/);
  }
  for (const rows of [get("fx-clobazam").doses, fget("f-clobazam-syrup").dosing]) {
    assert.equal(rows[0].maxWeightKg, 30);
    assert.match(rows[1].label, /over 30 kg, BID/);
    assert.equal(rows[1].minWeightExclusive, true);
  }
  assert.equal(calculateDose(get("fx-clobazam").doses[0], 40, 60).dose, "—");
  assert.notEqual(calculateDose(get("fx-clobazam").doses[1], 40, 60).dose, "—");
  for (const rows of [get("fx-olanzapine").doses, fget("f-olanzapine-tablet").dosing]) {
    assert.match(rows[0].label, /Severe agitation single dose/);
    assert.match(rows[0].frequency, /Single dose/);
  }
  for (const rows of [get("fx-simethicone").doses, fget("f-simethicone-syrup").dosing]) {
    assert.deepEqual(rows.map((r) => r.maxDailyDose_num), [480, 500, 240]);
    assert.match(rows[1].label, /over 12 yr/);
  }
  for (const rows of [get("fx-valacyclovir").doses, fget("f-valacyclovir-syrup").dosing]) {
    assert.match(rows[0].label, /varicella.*3 mo and over/);
    assert.match(rows[1].label, /herpes zoster.*2 yr and over/);
    assert.equal(rows[1].minAgeMonths, 24);
  }
  const v = get("fx-valacyclovir").doses;
  assert.equal(calculateDose(v[1], 10, 12).dose, "—"); // zoster not under 2 yr
  assert.notEqual(calculateDose(v[0], 10, 12).dose, "—"); // varicella from 3 mo
});

test("14A sample offset-25: ketorolac/griseofulvin caps, azelastine-fluticasone BID", () => {
  for (const rows of [get("fx-ketorolac").doses, fget("f-ketorolac-tablet").dosing])
    assert.equal(rows[2].maxDailyDose_num, 40);
  const g = get("fx-griseofulvin").doses;
  assert.deepEqual(g.map((r) => r.maxDailyDose_num), [1000, 750]);
  assert.equal(calculateDose(g[0], 70, 180).dose, "1000 mg/day");
  const az = get("fx-azelastine-and-fluticasone").doses[0];
  assert.match(az.label, /over 6 yr.*BID/);
  assert.match(az.frequency, /Twice daily/);
  assert.match(az.notes, /1 spray in each nostril BID/);
});
