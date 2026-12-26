/**
 * Second-review fix regression tests (2026-12-22).
 * Run: node --test tests/r-second-review.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-r-review-"));

execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/drugs.ts", "constants/formularyConverted.ts", "constants/allDrugs.ts",
  "constants/infusions.ts",
  "data/formularyData.ts", "data/hlNewDrugs1.ts", "data/hlNewDrugs2.ts",
  "data/hlNewDrugs3.ts", "data/hlNewDrugs4.ts", "data/allFormularyDrugs.ts",
  "lib/search.ts", "lib/formatDose.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });

const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const { DRUGS } = R("constants/allDrugs.js");
const { FORMULARY_DRUGS } = R("data/allFormularyDrugs.js");
const { INFUSION_DRUGS, formatDoseValue, convertDoseUnit } = R("constants/infusions.js");
const { DRUG_ALIASES, matchesDrugQuery } = R("lib/search.js");
const { formatDoseNum } = R("lib/formatDose.js");
const read = (p) => readFileSync(join(appDir, p), "utf8");

test("Kinz is nalbuphine only — no other drug carries the brand", () => {
  const kinz = DRUGS.filter((d) => /kinz/i.test(`${d.name} ${d.genericName ?? ""}`));
  assert.deepEqual(kinz.map((d) => d.id), ["nalbuphine"]);
  assert.equal(DRUG_ALIASES.kinz, "nalbuphine");
  // search behaviour: "kinz" matches nalbuphine, not ketamine/suxamethonium
  const hits = DRUGS.filter((d) =>
    matchesDrugQuery([d.name, d.genericName ?? "", ...(d.indications ?? [])], "kinz"));
  assert.ok(hits.some((d) => d.id === "nalbuphine"));
  assert.ok(!hits.some((d) => d.id.startsWith("ketamine") || d.id === "suxamethonium"),
    hits.map((d) => d.id).join(","));
});

test("converted vasopressin range never prints a repeating decimal", () => {
  assert.equal(formatDoseValue(0.01 / 60), "0.000167");
  assert.equal(formatDoseNum(0.01 / 60), "0.000167");
  assert.equal(formatDoseNum(0.12 / 60), "0.002");
  for (const d of INFUSION_DRUGS) {
    for (const u of [d.primaryUnit, ...(d.alternateUnits ?? [])]) {
      for (const v of [d.minDose, d.maxDose]) {
        const c = convertDoseUnit(v, d.primaryUnit, u, 20, { mmolPerMg: d.mmolPerMg });
        if (isFinite(c)) assert.ok(formatDoseValue(c).length <= 10, `${d.id} ${u} ${formatDoseValue(c)}`);
      }
    }
  }
});

test("acyclovir duplicate gone, no dose row lost, counts true", () => {
  assert.equal(DRUGS.length, 540);
  assert.equal(FORMULARY_DRUGS.length, 484);
  assert.equal(DRUGS.filter((d) => /aciclovir|acyclovir/i.test(d.name)).length, 2); // acyclovir + valacyclovir
  const ac = DRUGS.find((d) => d.id === "acyclovir");
  assert.equal(ac.doses.length, 6); // superset incl. both neonatal rows
  assert.ok(ac.doses.some((r) => r.value === 20 && /under 34 wk/.test(r.label)));
  assert.ok(ac.doses.some((r) => r.value === 20 && /34 wk postmenstrual age and over/.test(r.label)));
  const names = FORMULARY_DRUGS.filter((d) => /^acyclovir/i.test(d.name)).map((d) => d.name).sort();
  assert.deepEqual(names, ["Acyclovir (Oral)", "Acyclovir IV"]);
  assert.ok(read("public/manifest.json").includes("540 drug entries (426 with weight-based calculation"));
});

test("spelling: formoterol, vitamin B12/B3, mineral oil, HCl caps", () => {
  for (const d of [...DRUGS, ...FORMULARY_DRUGS]) {
    assert.ok(!/fomoterol/i.test(d.name), d.name);
    assert.ok(!/vitamin b(?![0-9])/i.test(d.name), d.name);
    assert.ok(!/\bOIL\b/.test(d.name), d.name);
    assert.ok(!/ HCL$/.test(d.name), d.name);
  }
  assert.ok(DRUGS.some((d) => /Formoterol/.test(d.name)));
  assert.ok(DRUGS.some((d) => d.name === "Cyanocobalamin/Vitamin B12"));
  assert.ok(DRUGS.some((d) => d.name === "Niacin/Vitamin B3"));
  assert.ok(DRUGS.some((d) => d.name === "Mineral Oil"));
});

test("desktop max-width column and labelled quick-weight chips", () => {
  assert.match(read("app/_layout.tsx"), /maxWidth: 600/);
  const calc = read("app/(tabs)/calculator.tsx");
  assert.ok(calc.indexOf("Quick weight (kg)") < calc.indexOf("Row 2 — Age"));
  assert.ok(calc.indexOf("QUICK_WEIGHTS.map") < calc.indexOf("Row 2 — Age"));
});
