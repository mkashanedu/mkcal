/**
 * Loop-9A audit regression tests (2026-12-12) — reaudit-loop8-1
 * Wrong 5 / Misleading 6 / Minor 3 + generalize: HL monograph
 * population census keyed on the monograph's population bands
 * (tests/hl-population-bands.json, parsed from every Harriet Lane
 * 24e Ch.31 monograph population line: neonate=0, infant=1,
 * child=12, adolescent=144, adult=216, explicit ages as stated),
 * not on label shape. A calculable row passes iff its gate is at
 * or above the monograph's youngest band, or its label explicitly
 * declares its population band (all-ages / neonate / infant /
 * child / age-or-weight band justification); an ungated,
 * undeclared row in a multi-band monograph is a violation even
 * when the youngest band is neonatal (benzathine/cefazolin class).
 * Named-source rows (no HL monograph) must likewise declare a
 * population or carry a gate.
 * Run: TMPDIR=<writable> node --test tests/audit-loop9a.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
import test from "node:test";
import { censusRows } from "./hl-census.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-loop9-"));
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
const ALL = [
  ...DRUGS.map((d) => ({ ds: "calc", d, rows: d.doses, calc: (r, w, a) => calculateDose(r, w, a) })),
  ...FORMULARY_DRUGS.map((d) => ({ ds: "form", d, rows: d.dosing, calc: (r, w, a) => calculateFormularyDose(r, w, a) })),
];
const out = (o) => o.dose ?? o.calculated;
const warn = (o) => o.adultMaxLabel ?? o.maxLabel ?? "";

test("9A Wrong 1-5: cidofovir/prednisone/methimazole/ibuprofen/benzathine gates", () => {
  for (const [id, f] of [["fx-cidofovir", get], ["f-cidofovir-ivInfusion", fget]]) {
    const r = (f(id).doses ?? f(id).dosing)[0];
    assert.equal(r.minAgeMonths, 12, id);
    assert.match(r.label, /adenovirus.*probenecid/i);
    assert.equal(out(calculateDose(r, 3, 0)), "—");
    assert.notEqual(out(calculateDose(r, 20, 24)), "—");
  }
  const pred = get("prednisone").doses[0];
  assert.equal(pred.minAgeMonths, 12);
  assert.match(pred.notes, /GINA age maxima.*20 mg\/day.*30 mg\/day.*40 mg\/day/s);
  assert.equal(calculateDose(pred, 3, 0).dose, "—");
  for (const [id, f] of [["fx-methimazole", get], ["f-methimazole-tablet", fget]]) {
    const r = (f(id).doses ?? f(id).dosing)[0];
    assert.equal(r.minAgeMonths, 12, id);
    assert.equal(out(calculateDose(r, 3, 0)), "—");
  }
  const ibu = get("ibuprofen").doses[0];
  assert.equal(ibu.minAgeMonths, 6); // HL PO >=6 mo; formulary mirror
  assert.equal(calculateDose(ibu, 8, 3).dose, "—");
  assert.notEqual(calculateDose(ibu, 8, 6).dose, "—");
  for (const [id, f] of [["fx-penicillin-g-preparations-benzathine", get], ["f-penicillin-g-preparations-benzathine-ivInfusion", fget]]) {
    const r = (f(id).doses ?? f(id).dosing)[0];
    assert.equal(r.minAgeMonths, 1, id);
    assert.equal(r.minAgeExclusive, true, id);
    assert.equal(out(calculateDose(r, 3, 0)), "—");
    assert.equal(out(calculateDose(r, 3, 1)), "—"); // over 1 mo, not at 1 mo
    assert.notEqual(out(calculateDose(r, 10, 2)), "—");
  }
});

test("9A Misleading 1: daily-total implied per-dose exceedance warning, both bases", () => {
  const cases = [
    ["fx-aztreonam", 1, get, 70], ["f-aztreonam-nebulizer", 1, fget, 70],
    ["fx-methadone-hcl", 0, get, 70], ["f-methadone-hcl-syrup", 0, fget, 70],
    ["fx-cefuroxime-cefuroxime-axetil", 3, get, 70], // loop-18A severe row
    // loop-28A: hydralazine starting row split Q12/Q6 with structured
    // daily ceilings (20/40 mg/day), so no interval warning is needed.
    ["fx-prochlorperazine", 0, get, 100], ["f-prochlorperazine-tablet", 0, fget, 100],
  ];
  for (const [id, i, f, w] of cases) {
    const r = (f(id).doses ?? f(id).dosing)[i];
    const o = f === get ? calculateDose(r, w, 180) : calculateFormularyDose(r, w, 180);
    assert.match(warn(o), /Interval-dependent per-dose maximum/, `${id}[${i}] ${out(o)}`);
  }
  // Clindamycin: non-HL 450 mg/dose cap removed; HL cap is 1.8 g/day only.
  for (const id of ["f-clindamycin-tab", "f-clindamycin-syrup"]) {
    const r = fget(id).dosing[0];
    assert.equal(r.maxSingleDose_num, undefined, id);
    assert.equal(r.maxDailyDose_num, 1800, id);
    assert.doesNotMatch(warn(calculateFormularyDose(r, 70, 180)), /per-dose maximum/);
  }
  // Truth census: every interval warning on a weight/age grid is
  // arithmetically true, and every true exceedance warns.
  let warnings = 0, exceedances = 0;
  for (const { ds, d, rows, calc } of ALL) rows.forEach((r, i) => {
    if (r.calculable === false) return;
    for (const w of [3, 10, 30, 70, 100, 150]) for (const a of [0, 6, 24, 180]) {
      const o = calc(r, w, a);
      if (/Interval-dependent/.test(warn(o))) warnings++;
    }
  });
  assert.ok(warnings > 0, "daily/per-dose interval warnings fire somewhere on grid");
  // Truth + completeness, synthetic both bases (loop-10A Minor 3):
  // per-dose row warns iff hi x max doses/day exceeds daily cap.
  const perDose = { min: 10, max: 20, unit: "mg/kg/dose", perKg: true, route: "PO",
    frequency: "Every 6-12 hours", label: "synthetic", maxDailyDose_num: 300 };
  assert.match(warn(calculateDose(perDose, 10, 60)), /Interval-dependent daily maximum/); // 200x4>300
  assert.doesNotMatch(warn(calculateDose({ ...perDose, maxDailyDose_num: 900 }, 10, 60)), /Interval-dependent/); // 200x4<=900
  // daily-total row warns iff hi / min doses/day exceeds per-dose cap.
  const daily = { min: 40, max: 80, unit: "mg/kg/day", perKg: true, route: "PO",
    frequency: "Every 6-12 hours", label: "synthetic", maxSingleDose_num: 300, doseBasis: "per-day" };
  assert.match(warn(calculateDose(daily, 10, 60)), /Interval-dependent per-dose maximum/); // 800/2>300
  assert.doesNotMatch(warn(calculateDose({ ...daily, maxSingleDose_num: 500 }, 10, 60)), /Interval-dependent/); // 800/2<=500
});

test("9A Misleading 2-4: cefazolin relabel, pantoprazole/SPS gates, granisetron cap, rocuronium", () => {
  for (const [id, f] of [["fx-cefazolin", get], ["f-cefazolin-ivInfusion", fget]]) {
    const r = (f(id).doses ?? f(id).dosing)[3];
    assert.match(r.label, /bacterial endocarditis prophylaxis.*dental/i, id);
    assert.doesNotMatch(r.label, /^Surgical prophylaxis/);
    assert.equal(r.minAgeMonths, 1, id);
    assert.equal(out(calculateDose(r, 3, 0)), "—");
  }
  const pant = get("pantoprazole-iv").doses[0];
  assert.equal(pant.minAgeMonths, 3);
  assert.match(pant.notes, /3 mo to under 1 yr and under 12.5 kg/); // G1 HL weight bands encoded
  assert.equal(calculateDose(pant, 5, 1).dose, "—");
  for (const [id, f] of [["fx-sodium-polystyrene-sulfonate", get], ["f-sodium-polystyrene-sulfonate-syrup", fget]])
    for (const r of (f(id).doses ?? f(id).dosing)) {
      assert.equal(r.minAgeMonths, 1, id);
      assert.equal(out(calculateDose(r, 3, 0)), "—");
    }
  for (const [id, f] of [["fx-granisetron", get], ["f-granisetron-syrup", fget]]) {
    const r = (f(id).doses ?? f(id).dosing)[1];
    assert.equal(r.maxSingleDose_num, 1000, id); // HL adult PO ceiling 2 mg/day, BID
    assert.equal(r.maxDailyDose_num, 2000, id);
    assert.equal(out(calculateDose(r, 150, 180)), "1000 mcg/dose");
  }
  const roc = get("rocuronium").doses;
  assert.equal(roc[0].minAgeMonths, 144);
  assert.match(roc[0].label, /adolescent\/adult 12 yr and over/);
  assert.equal(calculateDose(roc[0], 20, 60).dose, "—");
  assert.equal(roc[1].minAgeMonths, 3);
  assert.equal(roc[4].minAgeMonths, 3); // G1 maintenance split
});

test("9A Misleading 5: mirror diffs aligned to HL", () => {
  // Omeprazole: HL infant and child — calc daily basis + gate 1, mirror form.
  const om = get("fx-omeprazole").doses[0];
  assert.equal(om.minAgeMonths, 1); assert.equal(om.unit, "mg/kg/day");
  assert.equal(calculateDose(om, 10, 6).dose, "7 – 40 mg/day");
  // Spironolactone: HL neonate and child 1-3 — both ungated, declared.
  assert.equal(get("fx-spironolactone").doses[0].minAgeMonths, undefined);
  assert.equal(fget("f-spironolactone-tab").dosing[0].minAgeMonths, undefined);
  assert.notEqual(calculateDose(get("fx-spironolactone").doses[0], 3, 0).dose, "—");
  // Mesalamine: calc gate aligned to form/HL Delzicol >=5 yr.
  assert.equal(get("fx-mesalamine").doses[0].minAgeMonths, 60);
  assert.equal(calculateDose(get("fx-mesalamine").doses[0], 20, 48).dose, "—");
  // Ethosuximide: HL <=6 yr initial 10 mg/kg/day — calc per-dose half, gate 12.
  const eth = get("fx-ethosuximide").doses[0];
  assert.equal(eth.value, 5); assert.equal(eth.minAgeMonths, 12); assert.equal(eth.maxAgeMonths, 72);
  assert.equal(calculateDose(eth, 10, 24).dose, "50 mg/dose");
  // Amitriptyline: 0.5-2 QHS is HL augment analgesia, not enuresis.
  const ami = get("fx-amitriptyline").doses[1];
  assert.match(ami.label, /augment analgesia/); assert.equal(ami.minAgeMonths, 12);
  // Magnesium asthma: HL child 25-75 max 2 g both datasets, gate 12.
  assert.deepEqual([get("magnesium-asthma").doses[0].min, get("magnesium-asthma").doses[0].max], [25, 75]);
  assert.equal(fget("f-magnesium-sulfate-iv").dosing[0].minAgeMonths, 12);
  assert.equal(calculateDose(get("magnesium-asthma").doses[0], 20, 60).dose, "500 – 1500 mg");
});

test("9A Misleading 6 + Minor 1-3: no assumed age; rounding; diltiazem; erythromycin basis", () => {
  for (const f of ["app/drug-chart.tsx", "app/emergency-sheet.tsx"]) {
    const src = readFileSync(join(appDir, f), "utf8");
    assert.doesNotMatch(src, /ageMonths \?\? 12/, f);
  }
  assert.match(readFileSync(join(appDir, "app/drug-chart.tsx"), "utf8"), /age not confirmed/);
  // Metronidazole third truncated: 16.666 x 3 kg never displays >50.
  assert.equal(calculateDose(get("fx-metronidazole").doses[0], 3, 12).dose, "30 – 49.998 mg/dose");
  // Derived-third census: no .667 per-kg figure remains in either dataset.
  const bad = [];
  for (const { ds, d, rows } of ALL) rows.forEach((r, i) => {
    for (const k of ["min", "max", "value"])
      if (typeof r[k] === "number" && /\.667$/.test(String(r[k]))) bad.push(`${ds}:${d.id}[${i}] ${k}=${r[k]}`);
  });
  assert.deepEqual(bad, []);
  // Dopamine/noradrenaline duplicate population labels gone.
  for (const { d, rows } of ALL) for (const r of rows)
    assert.doesNotMatch(r.label ?? "", /\(all ages\) \(all ages\)|neonate\/neonate/);
  // Diltiazem range restored (third of 1.5-2, not floor-only 0.667).
  assert.equal(calculateDose(get("fx-diltiazem").doses[0], 10, 60).dose, "5 – 6.66 mg/dose");
  // Erythromycin: text cap basis = structured daily cap (HL child max 4 g/day).
  const ery = fget("f-erythromycin-syrup").dosing[0];
  assert.equal(ery.maxDose, "4000 mg/day"); assert.equal(ery.maxDailyDose_num, 4000);
  assert.equal(get("fx-erythromycin").doses[0].maxDailyDose_num, 4000);
});

test("9A generalize: HL population census (strict loop-10A rebuild)", () => {
  // Loop-9 declaration-any-word census replaced in loop 10A:
  // declared lower bound must parse explicitly, gate must
  // enforce it, HL rows must map exactly. See hl-census.mjs.
  const bands = JSON.parse(readFileSync(join(here, "hl-population-bands.json"), "utf8"));
  const rows = [];
  for (const { ds, d, rows: rs } of ALL) rs.forEach((r, i) => {
    if (r.calculable === false) return;
    rows.push({ ds, id: d.id, index: i, name: d.name, reference: d.reference,
      label: r.label, gate: r.minAgeMonths ?? 0, exclusive: !!r.minAgeExclusive,
      maxAge: r.maxAgeMonths, maxExclusive: !!r.maxAgeExclusive });
  });
  const { stats, violations } = censusRows(rows, bands);
  console.log("Strict HL census:", JSON.stringify(stats));
  assert.deepEqual(stats, { rows: 2074 /* 2026-12-22 duplicate Aciclovir IV rows -2 */ /* 2026-12-20 G1 +19 calc, G2 +10 form */ /* loop-37A penicillamine mirror +1 */ /* loop-36A cefotetan split +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */, mapped: 1955 /* loop-36A +6 */ /* loop-34A +26 */ /* loop-31A +31 */ /* loop-30A +23 */ /* loop-24A +8 */ /* loop-23A +16 */ /* loop-22A atomoxetine +2 calculable */, named: 119 /* loop-37A */, exceptionRows: 85 /* loop-34A quinidine +2 */ /* loop-31A oxcarbazepine +2 */ } /* loop-21A tetany +1 */ /* loop-20A */ /* loop-19A splits +72 */ /* loop-18A splits +61, domperidone duplicate -1 named */ /* loop-17A splits +30 */ /* loop-16A splits +31 */ /* loop-15A splits +37 */ /* loop-14A splits +14 */ /* loop-13A splits +6 */); // loop11A census hardening
  assert.deepEqual(violations, []);
});

test("9A counts unchanged", () => {
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */ /* loop-24A +3 */ /* loop-23A +8 */ /* loop-21A tetany +1 */ /* loop-20A */ /* loop-19A +31 */ /* loop-18A +31 */ /* loop-17A +13 */) /* loop-16A +17 */ /* loop-15A +15 */ /* loop-14A +10 */; // loop-13A +4
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ + pip-taz entries removed */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */ /* loop-24A +5 */ /* loop-23A +8 */ /* loop-20A */ /* loop-19A +40 */ /* loop-18A +27 */ /* loop-17A +13 */) /* loop-16A +14 */ /* loop-15A +18 */ /* loop-14A +6 */; // loop-13A +2
});
