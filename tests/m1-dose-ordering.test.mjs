/**
 * M1 (2026-12-21) — dose-card ordering + streptokinase local-protocol label.
 * Display order only: rows matching the entered age/weight first, other
 * bands collapsed. These tests prove (a) the classifier can never drift
 * from either dose engine, (b) the partition loses/reorders nothing it
 * should not, (c) the paracetamol 6-year-old case from K3 and several
 * others, (d) no dose figure is touched by ordering, and (e) the UI
 * surfaces actually use it. They do NOT prove any dose is clinically
 * correct — figures are only compared against the engines' own output.
 * Run: node --test tests/m1-dose-ordering.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
import test from "node:test";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-m1-ordering-"));

execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/drugs.ts", "constants/formularyConverted.ts", "constants/allDrugs.ts",
  "data/formularyData.ts", "data/hlNewDrugs1.ts", "data/hlNewDrugs2.ts",
  "data/hlNewDrugs3.ts", "data/hlNewDrugs4.ts", "data/allFormularyDrugs.ts",
  "lib/doseOrdering.ts", "lib/doseChart.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });

const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const { DRUGS, calculateDose } = R("constants/allDrugs.js");
const { FORMULARY_DRUGS, calculateFormularyDose } = R("data/allFormularyDrugs.js");
const { doseBandStatus, partitionDoseRows, STREPTOKINASE_LOCAL_PROTOCOL_WARNING, otherBandsLabel } =
  R("lib/doseOrdering.js");
const { buildDoseChart } = R("lib/doseChart.js");
const { INFUSION_DRUGS } = R("constants/infusions.js");

const src = (p) => readFileSync(join(appDir, p), "utf8");
const engineStatus = (text) =>
  text.startsWith("Outside recommended age range") ? "outside-age"
  : text.startsWith("Outside recommended weight range") ? "outside-weight"
  : "in-band-or-unknown";

// Every patient shape the pages can pass, plus each row's own boundaries.
const PATIENTS = [
  [3.5, 0.5], [3, 0], [5, 1], [8, 6], [10, 12], [12, 24], [20, 72],
  [23, 72], [30, 120], [50, 156], [55, 180], [70, 215], [80, 216],
  [20, undefined], [0, 72], [0, undefined], [20, 999], [20, -1], [1.2, 0.2],
];
function boundaryPatients(row) {
  const pts = [];
  const ages = new Set();
  for (const a of [row.minAgeMonths, row.maxAgeMonths])
    if (a !== undefined) for (const d of [-0.5, 0, 0.5]) if (a + d >= 0 && a + d <= 216) ages.add(a + d);
  const wts = new Set([20]);
  for (const w of [row.minWeightKg, row.maxWeightKg])
    if (w !== undefined) for (const d of [-0.5, 0, 0.5]) if (w + d > 0) wts.add(w + d);
  for (const a of ages.size ? ages : [72]) for (const w of wts) pts.push([w, a]);
  return pts;
}

test("classifier == calculator engine, every row, patients + own boundaries", () => {
  let n = 0, outside = 0;
  for (const d of DRUGS) for (const row of d.doses)
    for (const [w, a] of [...PATIENTS, ...boundaryPatients(row)]) {
      const mine = doseBandStatus(row, w, a);
      const theirs = engineStatus(calculateDose(row, w, a).range);
      assert.equal(mine, theirs, `${d.id} @${w}kg ${a}mo ${row.label ?? row.route}`);
      n++; if (mine !== "in-band-or-unknown") outside++;
    }
  assert.ok(n > 30000 && outside > 3000, `checked ${n}, outside ${outside}`);
});

test("classifier == formulary engine, every row, patients + own boundaries", () => {
  let n = 0, outside = 0;
  for (const d of FORMULARY_DRUGS) for (const row of d.dosing)
    for (const [w, a] of [...PATIENTS, ...boundaryPatients(row)]) {
      const mine = doseBandStatus(row, w, a);
      const theirs = engineStatus(calculateFormularyDose(row, w, a).formula);
      assert.equal(mine, theirs, `${d.id} @${w}kg ${a}mo ${row.label ?? row.route}`);
      n++; if (mine !== "in-band-or-unknown") outside++;
    }
  assert.ok(n > 25000 && outside > 3000, `checked ${n}, outside ${outside}`);
});

test("partition is complete, stable, and changes no engine figure", () => {
  for (const [w, a] of PATIENTS) {
    for (const d of DRUGS) {
      const before = d.doses.map((r) => JSON.stringify(calculateDose(r, w, a)));
      const { primary, otherBands } = partitionDoseRows(d.doses, w, a);
      assert.equal(primary.length + otherBands.length, d.doses.length, d.id);
      assert.deepEqual(
        [...primary, ...otherBands].map((r) => r.index).sort((x, y) => x - y),
        d.doses.map((_, i) => i), d.id);
      for (const g of [primary, otherBands]) // stable inside each group
        assert.deepEqual(g.map((r) => r.index), [...g.map((r) => r.index)].sort((x, y) => x - y), d.id);
      for (const r of [...primary, ...otherBands]) {
        assert.equal(r.row, d.doses[r.index]); // same object, not a copy
        assert.equal(JSON.stringify(calculateDose(r.row, w, a)), before[r.index], `${d.id}[${r.index}] figure changed`);
      }
      // Nothing outside may sit in primary, nothing in-band may be buried.
      for (const r of primary) assert.equal(engineStatus(calculateDose(r.row, w, a).range), "in-band-or-unknown", d.id);
      for (const r of otherBands) assert.notEqual(engineStatus(calculateDose(r.row, w, a).range), "in-band-or-unknown", d.id);
    }
    for (const d of FORMULARY_DRUGS) {
      const { primary, otherBands } = partitionDoseRows(d.dosing, w, a);
      assert.equal(primary.length + otherBands.length, d.dosing.length, d.id);
      for (const r of primary) assert.equal(engineStatus(calculateFormularyDose(r.row, w, a).formula), "in-band-or-unknown", d.id);
      for (const r of otherBands) assert.notEqual(engineStatus(calculateFormularyDose(r.row, w, a).formula), "in-band-or-unknown", d.id);
    }
  }
});

test("K3 case: paracetamol 20 kg / 6 yr — child IV first, neonate collapsed", () => {
  const d = DRUGS.find((x) => x.id === "paracetamol");
  const { primary, otherBands } = partitionDoseRows(d.doses, 20, 72);
  assert.deepEqual(primary.map((r) => r.index), [2, 6, 7]);
  assert.deepEqual(otherBands.map((r) => r.index), [0, 1, 3, 4, 5]);
  assert.match(primary[0].row.label, /child 2 yr and over, under 50 kg/);
  assert.equal(calculateDose(primary[0].row, 20, 72).dose, "250 – 300 mg/dose");
  assert.match(otherBands[0].row.label, /neonate/);
  // ...and the neonate still gets the neonate row first.
  const neo = partitionDoseRows(d.doses, 3.5, 0.5);
  assert.equal(neo.primary[0].index, 0);
  // Formulary mirror behaves the same.
  const f = FORMULARY_DRUGS.find((x) => x.id === "f-paracetamol-iv");
  assert.deepEqual(partitionDoseRows(f.dosing, 20, 72).primary.map((r) => r.index), [2]);
});

test("more banded drugs, both surfaces (6 yr / 20 kg unless stated)", () => {
  // NB: sentinel, not a default — undefined age is a real case under test.
  const P = (list, id, rows, w = 20, a = "six-years") =>
    partitionDoseRows(rows(list.find((x) => x.id === id)), w, a === "six-years" ? 72 : a === "no-age" ? undefined : a);
  // Levothyroxine: 7 age bands, exactly the 6-12 yr one up front.
  let r = P(FORMULARY_DRUGS, "f-levothyroxine-tab", (d) => d.dosing);
  assert.deepEqual(r.primary.map((x) => x.index), [4]);
  assert.equal(r.otherBands.length, 6);
  // Enoxaparin: treatment + prophylaxis rows for this age, neonate bands down.
  r = P(FORMULARY_DRUGS, "f-enoxaparin-ivInfusion", (d) => d.dosing);
  assert.deepEqual(r.primary.map((x) => x.index), [3, 5, 6]);
  // Dextrose: D25 child band only; neonatal D10 never leads for a 6-year-old.
  r = P(DRUGS, "dextrose", (d) => d.doses);
  assert.deepEqual(r.primary.map((x) => x.index), [2]);
  assert.equal(calculateDose(r.primary[0].row, 20, 72).dose, "40 – 80 mL of D25");
  // Oseltamivir weight bands: only over-15-to-23 kg.
  r = P(DRUGS, "fx-oseltamivir", (d) => d.doses);
  assert.deepEqual(r.primary.map((x) => x.index), [2]);
  // Age NOT entered: "Age required" rows are never buried, weight band unjudged.
  r = P(DRUGS, "fx-oseltamivir", (d) => d.doses, 20, "no-age");
  assert.equal(r.otherBands.length, 0);
  assert.equal(r.primary.length, 6);
  // No matching row at all (caffeine citrate for a 6-year-old): empty
  // primary, so the page must show its no-matching-row notice.
  r = P(DRUGS, "fx-caffeine-citrate", (d) => d.doses);
  assert.equal(r.primary.length, 0);
  assert.ok(r.otherBands.length > 0);
});

test("printed emergency chart: matching rows before the not-this-patient heading", () => {
  const chart = buildDoseChart(DRUGS, INFUSION_DRUGS, 20, 72);
  let headed = 0;
  for (const line of chart.emergency) {
    const rows = line.detail.split("\n");
    const h = rows.findIndex((x) => x.includes("NOT for this patient"));
    if (h === -1) {
      assert.ok(!rows.some((x) => /Outside recommended (age|weight) range/.test(x)), line.name);
      continue;
    }
    headed++;
    assert.ok(!rows.slice(0, h).some((x) => /Outside recommended (age|weight) range/.test(x)),
      `${line.name}: outside row above heading`);
  }
  assert.ok(headed > 0, "expected some emergency drugs with other bands at 6 yr");
});

test("streptokinase: figures untouched, local/unit label everywhere", () => {
  const d = DRUGS.find((x) => x.id === "streptokinase-intrapleural");
  // Unit protocol exactly as it was — ordering/labelling changed no figure.
  assert.deepEqual(d.doses.map((r) => [r.min ?? r.value, r.max ?? r.value, r.unit, r.maxSingleDose_num]),
    [[10000, 15000, "units/kg", 250000], [20000, 20000, "units/kg", 250000]]); // under-1yr range confirmed by user 26 Dec 2026
  assert.equal(calculateDose(d.doses[1], 20, 72).dose, "250000 units"); // capped, as before
  assert.match(calculateDose(d.doses[0], 7, 6).dose, /70000/); assert.match(calculateDose(d.doses[0], 7, 6).dose, /105000/);
  assert.deepEqual(partitionDoseRows(d.doses, 20, 72).primary.map((r) => r.index), [1]);
  assert.deepEqual(partitionDoseRows(d.doses, 7, 6).primary.map((r) => r.index), [0]);
  assert.match(STREPTOKINASE_LOCAL_PROTOCOL_WARNING, /LOCAL \/ UNIT PROTOCOL ONLY/);
  assert.match(STREPTOKINASE_LOCAL_PROTOCOL_WARNING, /NOT a published reference dose/);
  assert.match(STREPTOKINASE_LOCAL_PROTOCOL_WARNING, /mandatory/);
  // Tool figures still present and unchanged in source.
  const tool = src("app/tool/[id].tsx");
  for (const fig of ["10,000–15,000 units/kg", "20,000 units/kg", "250,000", "50 mL"])
    assert.ok(tool.includes(fig), `tool figure ${fig}`);
  assert.match(tool, /LOCAL \/ UNIT PROTOCOL — NOT A PUBLISHED REFERENCE/);
  assert.ok(!/>\s*ICU PROTOCOL\s*</.test(tool), "old ICU PROTOCOL badge must be gone");
  for (const p of ["app/(tabs)/index.tsx", "app/(tabs)/tools.tsx"]) {
    const line = src(p).split("\n").find((l) => l.includes("streptokinase-empyema"));
    assert.match(line, /Local Protocol/); assert.match(line, /not published reference/);
  }
});

test("UI surfaces use the shared ordering (calculator, formulary, charts)", () => {
  const calc = src("app/drug/[id].tsx");
  const form = src("app/formulary/drug/[id].tsx");
  for (const [name, s] of [["calculator", calc], ["formulary", form]]) {
    assert.match(s, /partitionDoseRows\(/, name);
    assert.match(s, /otherBandsLabel\(doseRows\.otherBands\.length\)/, name);
    assert.match(s, /NO_MATCHING_DOSE_ROW/, name);
    assert.match(s, /showOtherBands/, name);
    assert.match(s, /accessibilityState=\{\{ expanded: showOtherBands \}\}/, name);
    // collapsed by default + re-collapsed on patient change
    assert.match(s, /useState\(false\)/, name);
    assert.match(s, /usePatientChangeReset\(.*setShowOtherBands\(false\)/, name);
    // share text labels other bands too
    assert.match(s, /NOT for this patient:/, name);
  }
  assert.ok(!calc.includes("{drug.doses.map("), "raw calculator order must be gone");
  assert.ok(!form.includes("{drug.dosing.map("), "raw formulary order must be gone");
  // History headline is a matching row, not doses[0].
  assert.match(calc, /partitionDoseRows\(drug\.doses, calcWeight, ageMonths\)\.primary\[0\]/);
  // Streptokinase banner above the high-alert reveal gate.
  assert.ok(calc.indexOf("isStreptokinaseLocalProtocol && (") < calc.indexOf("HIGH ALERT — dose hidden"));
  // Patient drug chart: no raw first-3 truncation left.
  const chart = src("app/drug-chart.tsx");
  assert.ok(!/^[^/]*\.doses\.slice\(0, 3\)/m.test(chart), "old slice(0,3) code must be gone (comment may name it)");
  assert.match(chart, /partitionDoseRows/);
  assert.match(otherBandsLabel(5), /outside this patient's entered age\/weight \(5\)/);
});
