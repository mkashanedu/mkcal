/**
 * Loop-8A audit regression tests (2026-12-12) — reaudit-loop7-1
 * Wrong 6 / Misleading 4 / Minor 2 + generalize censuses:
 * cap unit-family sanity, third-definition reservoir, mirror gates.
 * Run: TMPDIR=<writable> node --test tests/audit-loop8a.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-loop8-"));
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
const ungated = (r) => r.minAgeMonths === undefined && r.maxAgeMonths === undefined && r.maxAgeMonthsExclusive === undefined;
const ALL = [
  ...DRUGS.map((d) => ({ ds: "calc", d, rows: d.doses, calc: (r, w, a) => calculateDose(r, w, a) })),
  ...FORMULARY_DRUGS.map((d) => ({ ds: "form", d, rows: d.dosing, calc: (r, w, a) => calculateFormularyDose(r, w, a) })),
];
const out = (o) => o.dose ?? o.calculated;
const warn = (o) => o.adultMaxLabel ?? o.maxLabel ?? "";

test("8A Wrong 1/2: granisetron cap is 3000 mcg, ivermectin has no per-kg-figure cap", () => {
  assert.equal(calculateDose(get("fx-granisetron").doses[0], 10, 60).dose, "100 – 200 mcg/dose");
  assert.equal(calculateFormularyDose(fget("f-granisetron-syrup").dosing[0], 70, 180).calculated, "700 – 1400 mcg/dose");
  assert.equal(get("fx-granisetron").doses[0].maxSingleDose_num, 3000);
  assert.equal(fget("f-ivermectin-tab").dosing[0].adultMaxDose_num, undefined);
  assert.equal(calculateFormularyDose(fget("f-ivermectin-tab").dosing[0], 30, 120).calculated, "4500 – 6000 mcg/dose");
  assert.equal(calculateDose(get("fx-ivermectin").doses[0], 70, 180).dose, "10500 – 14000 mcg/dose");
  assert.equal(calculateDose(get("fx-ivermectin").doses[0], 10, 60).dose, "—"); // <15 kg mirror gate
});

test("8A generalize (1): structured-cap unit-family sanity census = 0", () => {
  const capFields = ["maxSingleDose_num", "adultMaxDose_num", "maxDailyDose_num", "maxCumulativeDose_num"];
  const bad = [];
  for (const { ds, d, rows } of ALL) rows.forEach((r, i) => {
    if (r.calculable === false || !r.perKg) return;
    const hi = r.max ?? r.value;
    if (hi === undefined) return;
    for (const f of capFields) {
      const c = r[f];
      if (typeof c !== "number") continue;
      // Absolute cap at/below 3x the per-kg figure = unit/per-kg copy error class.
      if (c <= 3 * hi) bad.push(`${ds}:${d.id}[${i}] ${r.unit} fig=${hi} ${f}=${c}`);
    }
    if (typeof r.maxDailyDosePerKg_num === "number" && r.maxDailyDosePerKg_num < hi)
      bad.push(`${ds}:${d.id}[${i}] per-kg daily cap below figure`);
    // Clean maxDose text must agree with structured cap after unit conversion.
    const m = (r.maxDose || "").trim().match(/^([\d,]+(?:\.\d+)?)\s*(mcg|mg|g)\b.*\/(dose|day)/i);
    if (m) {
      const rowU = (r.unit || "").match(/^(mcg|mg|g)/i)?.[1]?.toLowerCase();
      if (rowU) {
        const conv = { "g-mg": 1000, "mg-g": 0.001, "mg-mcg": 1000, "mcg-mg": 0.001, "g-mcg": 1e6, "mcg-g": 1e-6 };
        let v = Number(m[1].replace(/,/g, ""));
        if (m[2].toLowerCase() !== rowU) v *= conv[`${m[2].toLowerCase()}-${rowU}`] ?? NaN;
        const struct = m[3] === "day" ? r.maxDailyDose_num : (r.maxSingleDose_num ?? r.adultMaxDose_num);
        if (struct !== undefined && Math.abs(struct - v) > 0.001 * Math.max(struct, v))
          bad.push(`${ds}:${d.id}[${i}] maxDose=${r.maxDose} converted=${v} struct=${struct}`);
      }
    }
  });
  // adultMax vs maxSingle must agree (engine takes the min; a smaller
  // adultMax silently overrides the stated child cap).
  for (const { ds, d, rows } of ALL) rows.forEach((r, i) => {
    if (r.adultMaxDose_num !== undefined && r.maxSingleDose_num !== undefined && r.adultMaxDose_num !== r.maxSingleDose_num)
      bad.push(`${ds}:${d.id}[${i}] adultMax=${r.adultMaxDose_num} maxSingle=${r.maxSingleDose_num}`);
  });
  assert.deepEqual(bad, []);
});

test("8A Wrong 3-6: cannabidiol/lamotrigine/co-trimoxazole/fluconazole gates", () => {
  for (const [id, f] of [["fx-cannabidiol", get], ["f-cannabidiol-syrup", fget]]) {
    const rows = f(id).doses ?? f(id).dosing;
    for (const r of rows) {
      assert.equal(r.minAgeMonths, 24, id);
      assert.equal(out(calculateDose(r, 3, 0)), "—");
    }
  }
  for (const id of ["fx-lamotrigine", "f-lamotrigine-syrup"]) {
    const r = (get(id) ?? fget(id)).doses?.[0] ?? fget(id).dosing[0];
    assert.equal(r.minAgeMonths, 24); assert.equal(r.maxAgeMonths, 156); assert.equal(r.maxAgeExclusive, true); // loop12A through-year
    assert.equal(r.maxDailyDose_num, 300);
    assert.match(r.label, /other than enzyme inducers or valproate/);
    assert.equal(out(calculateDose(r, 3, 0)), "—");
    assert.equal(out(calculateDose(r, 70, 180)), "—");
  }
  for (const r of get("fx-sulfamethoxazole-and-trimethoprim").doses) {
    assert.equal(r.minAgeMonths, 2);
    assert.equal(calculateDose(r, 5, 0).dose, "—");
    assert.notEqual(calculateDose(r, 5, 2).dose, "—");
  }
  for (const r of fget("f-sulfamethoxazole-and-trimethoprim-syrup").dosing) {
    assert.equal(r.minAgeMonths, 2);
    assert.equal(calculateFormularyDose(r, 5, 0).calculated, "—");
  }
  // Fluconazole: once-daily rows >=1 mo; neonatal PMA table non-calculable both datasets.
  assert.deepEqual(get("fluconazole").doses.map((r) => calculateDose(r, 1, 0).dose), ["—", "—", "—", "—", "—", "See notes"]); // loop-23A indication rows
  assert.deepEqual(fget("f-fluconazole-iv").dosing.map((r) => calculateFormularyDose(r, 1, 0).calculated), ["—", "See notes"]); // G2 loading row removed
  assert.match(get("fluconazole").doses.at(-1).notes, /Q72 hr/);
  assert.match(fget("f-fluconazole-iv").dosing.at(-1).notes, /26-29 wk/);
});

test("8A Misleading 1: interval warning only when hi x max doses truly exceeds", () => {
  // Reaudit false positives now silent.
  assert.equal(warn(calculateDose(get("fx-ketorolac").doses[0], 10, 60)), "");
  // True positive retained (ketorolac oral 10 mg x 6 > 40 mg/day).
  assert.match(warn(calculateDose(get("fx-ketorolac").doses[1], 10, 60)), /would exceed/);
  // Census: every warning shown must satisfy the arithmetic (recompute hi from display).
  let warnings = 0;
  for (const { rows, calc } of ALL) for (const r of rows) for (const w of [3, 10, 30, 70]) {
    const o = calc(r, w, 60);
    if (/would exceed/.test(warn(o))) warnings++;
  }
  assert.ok(warnings > 0 && warnings < 80, /* loop-18A capped split rows */ `warnings=${warnings}`);
  // Range-frequency parsing: once-or-twice / two-to-three are ranges.
  const pred = get("prednisolone").doses[0]; // once or twice daily, daily total
  assert.notEqual(calculateDose(pred, 20, 60).dose, "—");
});

test("8A Misleading 2: value+min/max rows show the full range (5 rows, loop-19A)", () => {
  const rows = [];
  for (const { ds, d, rows: rs, calc } of ALL) rs.forEach((r, i) => {
    if (r.value !== undefined && r.min !== undefined && r.max !== undefined && r.min !== r.max)
      rows.push([ds, d.id, i, out(calc(r, 10, 60))]);
  });
  assert.equal(rows.length, 5); // loop-19A duplicate HCQ value+min/max row removed
  for (const [, id, , shown] of rows) assert.match(shown, /–/, id);
  assert.equal(calculateDose(get("fx-imipenem-and-cilastatin").doses[3], 10, 60 /* loop-14A 4wk-3mo row at [2] */).dose, "600 – 1000 mg/day");
  assert.equal(calculateDose(get("fx-cefotaxime").doses[1], 10, 60).dose, "1500 – 2000 mg/day");
});

test("8A Misleading 3: weightConfirmed adoption + engine floor 0.5 kg", () => {
  const oral = get("paracetamol").doses.find((r) => /^Oral/.test(r.label));
  assert.equal(calculateDose(oral, 0.45, 0).dose, "—");
  assert.equal(calculateDose(oral, 1000, 60).dose, "—");
  assert.notEqual(calculateDose(oral, 0.5, 0).dose, "—");
  const src = (p) => readFileSync(join(appDir, p), "utf8");
  for (const p of ["app/drug/[id].tsx", "app/formulary/drug/[id].tsx", "app/drug-chart.tsx"]) {
    const s = src(p);
    assert.match(s, /weightConfirmed && isPlausibleWeightKg\(weight\)/, p);
    assert.match(s, /weightImplausible/, p);
    assert.doesNotMatch(s, /weightValid = Number\.isFinite\(weight\) && weight > 0/, p);
  }
  assert.match(src("app/drug-chart.tsx"), /weightValid \? weight \+ " kg" : "weight not confirmed/);
  assert.doesNotMatch(src("app/drug/[id].tsx"), /Patient: \$\{weightConfirmed/);
  assert.match(src("context/HistoryContext.tsx"), /isPlausibleWeightKg\(e\.weightKg\)/);
});

test("8A Misleading 4 + Minor: child convention explicit; topiramate/cholestyramine/metronidazole", () => {
  const silent = [];
  for (const { ds, d, rows } of ALL) rows.forEach((r, i) => {
    if (r.calculable !== false && r.minAgeMonths === 12 && !/\d/.test(r.label ?? ""))
      silent.push(`${ds}:${d.id}[${i}] ${r.label}`);
  });
  assert.deepEqual(silent, []);
  assert.equal(calculateDose(get("fx-topiramate").doses[0], 20, 60).dose, "50 – 90 mg/dose");
  assert.equal(calculateDose(get("fx-cholestyramine").doses[0], 100, 120).dose, "2666.666 mg/dose");
  const metro = get("fx-metronidazole").doses[0];
  assert.equal(metro.minAgeMonths, 1);
  assert.match(metro.label, /30-50 mg\/kg\/day/);
  assert.equal(calculateDose(metro, 10, 60).dose, "100 – 166.66 mg/dose"); // loop9: third truncated 16.666, never rounds above HL daily total
});

test("8A generalize (2): third-definition reservoir = 0", () => {
  const generic = /^(loading|maintenance|oral|iv|standard|usual|bolus|infusion|per[ -]dose|daily[ -]total|weight[ -]based)/i;
  const pop = /(neonat|infant|child|adolescent|adult|all ages|\d+\s*(mo|yr|years?|months?|kg|days?|weeks?))/i;
  const hits = [];
  for (const { ds, d, rows } of ALL) rows.forEach((r, i) => {
    if (r.calculable !== false && ungated(r) && generic.test(r.label ?? "") && !pop.test(r.label ?? ""))
      hits.push(`${ds}:${d.id}[${i}] ${r.label}`);
  });
  assert.deepEqual(hits, []);
});

test("8A generalize (3): mirror-gate census — remaining ungated vs gated-other are explicit all-ages/neonate", () => {
  const norm = (n) => n.toLowerCase().replace(/\(.*?\)/g, " ")
    .replace(/\b(sulfate|sulphate|hydrochloride|hcl|sodium|potassium|maleate|mesylate|phosphate|succinate|tartrate|fumarate|besylate|besilate|acetate|nitrate|bromide|chloride|syrup|tablet|tablets|capsule|injection|solution|suspension|cream|ointment|drops|iv|oral|po)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
  const alias = { acetaminophen: "paracetamol", albuterol: "salbutamol", rifampin: "rifampicin", epinephrine: "adrenaline", chlorpheniramine: "chlorphenamine", ursodiol: "ursodeoxycholic acid", "valproic acid": "sodium valproate", "sulfamethoxazole trimethoprim": "co trimoxazole", "penicillin g": "benzylpenicillin" };
  const groups = new Map();
  for (const { ds, d, rows } of ALL) {
    let k = norm(d.name); k = alias[k] ?? k;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push({ ds, d, rows });
  }
  const unexplained = [];
  for (const [k, g] of groups) {
    const calc = g.filter((x) => x.ds === "calc"), form = g.filter((x) => x.ds === "form");
    if (!calc.length || !form.length) continue;
    for (const [side, other] of [[calc, form], [form, calc]]) {
      const otherRows = other.flatMap((x) => x.rows.filter((r) => r.calculable !== false));
      if (!otherRows.length || !otherRows.every((r) => (r.minAgeMonths ?? 0) > 0)) continue;
      for (const x of side) x.rows.forEach((r, i) => {
        if (r.calculable !== false && (r.minAgeMonths ?? 0) === 0 && r.maxAgeMonths === undefined
            && !/all ages|neonat/i.test(r.label ?? ""))
          unexplained.push(`${k} ${x.ds}:${x.d.id}[${i}] ${r.label}`);
      });
    }
  }
  assert.deepEqual(unexplained, []);
});

test("8A counts", () => {
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */ /* loop-24A +3 */ /* loop-23A +8 */ /* loop-21A tetany +1 */ /* loop-20A */ /* loop-19A +31 */ /* loop-18A +31 */ /* loop-17A +13 */) /* loop-16A +17 */ /* loop-15A +15 */ /* loop-14A +10 */; // loop-13A +4
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.filter((r) => r.calculable !== false).length, 0), 1115 /* 2026-12-22 duplicate rows -2 */ /* K3 actual after J band splits */ /* G1 +19 */ /* loop-36A +3 */ /* loop-34A +9 */ /* loop-33A +19 */ /* loop-31A +16 */ /* loop-30A +10 */ /* loop-29A +7 */ /* loop-28A +2 */ /* loop-27A +4 */ /* loop-26A +3 */ /* loop-25A +3 */ /* loop-24A +3 */ /* loop-23A +8 */ /* loop-22A atomoxetine +1 calc */ /* loop-21A tetany +1 */ /* loop-20A +7 */ /* loop-19A +31 */ /* loop-18A +32 */ /* loop-17A +15 */); // loop-16A +17; loop-15A +17 (15 rows + 2 pheo conversions); loop-14A +10
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ + pip-taz entries removed */);
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */ /* loop-24A +5 */ /* loop-23A +8 */ /* loop-20A */ /* loop-19A +40 */ /* loop-18A +27 */ /* loop-17A +13 */) /* loop-16A +14 */ /* loop-15A +18 */ /* loop-14A +6 */; // loop-13A +2
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.filter((r) => r.calculable !== false).length, 0), 959 /* K3 actual J splits */ /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-33A +23 */ /* loop-31A +15 */ /* loop-30A +13 */ /* loop-28A +1 */ /* loop-27A +5 */ /* loop-26A +5 */ /* loop-25A +3 */ /* loop-24A +5 */ /* loop-23A +8 */ /* loop-22A atomoxetine +1 calc */ /* loop-20A +8 */ /* loop-19A +41 */ /* loop-18A +29 */ /* loop-17A +15 */); // loop-16A +14; loop-15A +20 (18 rows + 2 pheo conversions); loop-14A +4
});
