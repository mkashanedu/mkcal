/**
 * Loop-7A audit regression tests (2026-12-12) — substance reservoir,
 * duplicate-mirroring census, named Wrong/Misleading/Minor fixes.
 * Run: node --test tests/audit-loop7a.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
import test from "node:test";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-loop7-"));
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

test("7A substance reservoir = 0 under BOTH definitions", () => {
  for (const [list, key] of [[DRUGS, "doses"], [FORMULARY_DRUGS, "dosing"]]) {
    const substance = list.flatMap((d) => d[key].filter((r) =>
      r.calculable !== false && ungated(r) && /^(Per dose|Daily total)/.test(r.label ?? "")).map((r) => `${d.id}:${r.label}`));
    assert.deepEqual(substance, []);
    const old = list.flatMap((d) => d[key].filter((r) =>
      r.calculable !== false && ungated(r) && /^weight-based/i.test(r.label ?? "")).map((r) => `${d.id}:${r.label}`));
    assert.deepEqual(old, []);
  }
});

test("7A duplicate-mirroring census: groups checked, named mirrors agree", () => {
  const norm = (n) => n.toLowerCase().replace(/\(.*?\)/g, " ")
    .replace(/\b(sulfate|sulphate|hydrochloride|hcl|sodium|potassium|maleate|mesylate|phosphate|succinate|tartrate|fumarate|besylate|besilate|acetate|nitrate|bromide|chloride|syrup|tablet|tablets|capsule|injection|solution|suspension|cream|ointment|drops|iv|oral|po)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
  const alias = { acetaminophen: "paracetamol", albuterol: "salbutamol", rifampin: "rifampicin", epinephrine: "adrenaline", chlorpheniramine: "chlorphenamine", ursodiol: "ursodeoxycholic acid", "valproic acid": "sodium valproate", "sulfamethoxazole trimethoprim": "co trimoxazole", "penicillin g": "benzylpenicillin" };
  const groups = new Map();
  for (const d of [...DRUGS, ...FORMULARY_DRUGS]) {
    let k = norm(d.name); k = alias[k] ?? k;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(d.id);
  }
  const multi = [...groups.values()].filter((g) => g.length > 1);
  assert.ok(groups.size >= 500 && multi.length >= 400, `groups=${groups.size} multi=${multi.length}`);
  const fig = (r) => [r.min ?? r.value, r.max ?? r.value, r.unit, r.minAgeMonths ?? null];
  assert.deepEqual(fig(fget("f-amikacin-sulfate-ivInfusion").dosing[1]), fig(fget("f-amikacin-iv").dosing[1]));
  assert.deepEqual(fig(fget("f-sulfadiazine-syrup").dosing[0]), fig(get("fx-sulfadiazine").doses[0]));
  assert.deepEqual(fig(fget("f-rimantadine-syrup").dosing[0]), fig(get("fx-rimantadine").doses[0]));
  assert.ok(get("fx-maintenance-iv-fluids").doses.every((r) => r.calculable === false));
  assert.ok(fget("f-maintenance-fluid-iv").dosing.every((r) => r.calculable === false));
});

test("7A named Wrong/Misleading/Minor fixes", () => {
  assert.ok(fget("f-amikacin-sulfate-ivInfusion").dosing.every((r) => ["See notes", "—"].includes(calculateFormularyDose(r, 1, 0).calculated)));
  assert.equal(calculateFormularyDose(fget("f-sulfadiazine-syrup").dosing[0], 70, 180).calculated, "4000 mg/dose");
  assert.equal(calculateFormularyDose(fget("f-sulfadiazine-syrup").dosing[0], 5, 1).calculated, "—");
  assert.equal(calculateFormularyDose(fget("f-citrate-mixtures-syrup").dosing[0], 10, 60).calculated, "See notes");
  assert.equal(calculateFormularyDose(fget("f-trimethoprim-syrup").dosing[0], 10, 60).calculated, "See notes");
  assert.equal(calculateDose(get("fx-terbutaline-sulfate").doses[0], 10, 60).dose, "See notes");
  assert.equal(fget("f-doxycycline-syrup").dosing[2].calculable, false);
  assert.equal(calculateFormularyDose(fget("f-atomoxetine-tablet").dosing[0], 10, 0).calculated, "—");
  assert.match(calculateDose(get("fx-alteplase").doses[1], 70, 180).dose, /25 mg\/hr$/);
  assert.match(calculateFormularyDose(fget("f-alteplase-ivInfusion").dosing[1], 70, 180).calculated, /25 mg\/hr$/);
  assert.equal(calculateDose(get("fx-cefepime").doses[0], 3, 0).dose, "See notes");
  assert.equal(calculateFormularyDose(fget("f-metronidazole-iv").dosing[0], 1, 0).calculated, "See notes");
  assert.equal(calculateDose(get("fentanyl").doses[2], 10, 6).dose, "10 – 50 mcg/hr");
  assert.equal(calculateFormularyDose(fget("f-fentanyl-iv").dosing[0], 10, 6).calculated, "10 – 50 mcg/hr");
  assert.equal(calculateDose(get("vasopressin").doses[0], 10, 0).dose, "—");
  assert.equal(calculateDose(get("vasopressin").doses[0], 10, 60).dose,
    calculateFormularyDose(fget("f-vasopressin-inotrope").dosing[0], 10, 60).calculated);
  assert.equal(calculateDose(get("fx-ethambutol-hcl").doses[0], 3, 0).dose, "—");
  assert.equal(calculateDose(get("fx-oxybutynin-chloride").doses[0], 3, 0).dose, "—");
  assert.equal(calculateDose(get("fx-oxcarbazepine").doses[0], 3, 0).dose, "11.25 – 15 mg/dose"); // loop-31A HL under-2-yr, no lower bound
  // Loop-16A: amantadine TBI maxima repartitioned (HL p.852: >=10 yr
  // max 200 mg/day, 150 only if <10 yr AND <40 kg); the 10-<16 yr row
  // is doses[1] (at(-1) is now the 6-<10 yr >=40 kg row, gated out at
  // 144 mo), so 30 kg/144 mo = 60-90 mg/dose, not capped at 75.
  assert.equal(calculateDose(get("fx-amantadine-hydrochloride").doses[1], 30, 144).dose, "60 – 90 mg/dose");
  assert.equal(calculateDose(get("fx-varicella-zoster-immune-globulin").doses[0], 2, 60).dose, "62.5 units");
});

test("7A gated rows label age explicitly; child rows do not calculate at 0 mo", () => {
  const ageRe = /(neonat|infant|child|adolescent|adult|all ages|\d+\s*(mo|yr|years?|months?|kg|days?|weeks?)|age)/i;
  for (const [list, key, calc] of [[DRUGS, "doses", (r) => calculateDose(r, 3, 0).dose],
                                   [FORMULARY_DRUGS, "dosing", (r) => calculateFormularyDose(r, 3, 0).calculated]])
    for (const d of list) for (const r of d[key]) {
      if (r.calculable !== false && !ungated(r)) assert.match(r.label ?? "", ageRe, `${d.id}: ${r.label}`);
      if (r.calculable !== false && /child/i.test(r.label ?? "") && !/neonate|all ages/i.test(r.label))
        assert.ok(["—", "See notes"].includes(calc(r)), `${d.id}: ${r.label} -> ${calc(r)}`);
    }
});
