/**
 * Audit regression tests — Domain I (leftover clinical), PeadsCal 2026-12-12.
 * Run: node tests/audit-leftover.test.mjs
 * Covers: BP table rebuild (HL Tables 19.5/19.6), fluids C-5/C-6,
 * bundles/renal/GIR C-10, streptokinase C-11, GCS/FOUR S-8,
 * COMFORT-B/WAT-1 S-9, defaults S-7, lesion absolutes, Y-site UI,
 * dose-chart rescaled flag, Phoenix/BIG/VIS/dose-check wiring.
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-auditI-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/scores.ts", "constants/lesionPathways.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const { bpClass13Plus, nutritionClass, visScore } = require(join(outDir, "lib/scores.js"));
const { LESION_PATHWAY_SOURCE_NOTE } = require(join(outDir, "constants/lesionPathways.js"));
const src = (p) => readFileSync(join(appDir, p), "utf8");
const tool = src("app/tool/[id].tsx");
const bp = src("components/BPGrowthCalc.tsx");
const ysite = src("app/ysite.tsx");
const lesion = src("constants/lesionPathways.ts");
const doseChart = src("lib/doseChart.ts");

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}

// ── BP table rebuild ──
function tableRows(name) {
  const m = bp.match(new RegExp(`const ${name}: Record<number,BPRows> = \\{([\\s\\S]*?)\\n\\};`));
  assert(m, `${name} not found`);
  const ages = [...m[1].matchAll(/^\s*(\d+):\[\[(.*)\]\],$/gm)];
  return ages.map(a => a[2].split("],[").flatMap(r => r.split(",").map(x => parseInt(x))));
}
test("BP tables: 17 ages x 4 rows x 7 height columns each", () => {
  for (const n of ["SBP_G", "DBP_G", "SBP_B", "DBP_B"]) {
    const rows = tableRows(n);
    assert.equal(rows.length, 17, n);
    for (const r of rows) assert.equal(r.length, 28, `${n} row width`);
  }
});
test("BP spot cells match HL Tables 19.5/19.6 (50% height column)", () => {
  // row layout: [50th x7, 90th x7, 95th x7, 95th+12 x7]; 50% height = index 3,17,24
  const g = tableRows("SBP_G"), b = tableRows("SBP_B");
  assert.equal(g[0][17], 103); assert.equal(g[0][24], 115); // girl 1yr 95th/+12
  assert.equal(b[0][17], 103); assert.equal(b[0][24], 115); // boy 1yr
  assert.equal(b[4][17], 109); assert.equal(b[4][24], 121); // boy 5yr
});
test("BP: no 99th-percentile row, no Fourth Report, estimate labelled", () => {
  assert(bp.includes("NO 99th-percentile row"));
  assert(!/Fourth Report/.test(bp) || /replaced|supersed/i.test(bp));
  assert(/estimate/i.test(bp));
  assert(/19\.5/.test(bp) && /19\.6/.test(bp));
});
test("BP >=13 fixed thresholds; DBP 80-89 is stage 1, never elevated", () => {
  assert.equal(bpClass13Plus(119, 79), "normal");
  assert.equal(bpClass13Plus(125, 75), "elevated");
  assert.equal(bpClass13Plus(125, 85), "stage1");
  assert.equal(bpClass13Plus(135, 75), "stage1");
  assert.equal(bpClass13Plus(140, 70), "stage2");
});

// ── Fluids C-5/C-6 ──
test("Fluids: isotonic maintenance, no co-equal hypotonic", () => {
  assert(!tool.includes("D5 0.45% NaCl or D5 0.9%"));
  assert(tool.includes("isotonic"));
  assert(tool.includes("Urine output established"));
});
test("Fluids: true 4-2-1 distinct from daily/24, 120 ceiling, deficit 24h", () => {
  assert(tool.includes("hourly421"));
  assert(tool.includes("daily ÷ 24"));
  assert(tool.includes("120 mL/hr"));
  assert(tool.includes("Remaining deficit"));
  assert(tool.includes("10 mL/kg per loose stool"));
  assert(tool.includes("Table 18.3"));
  assert(!tool.includes("Math.min(parseFloat(fluidWt)||0,100)"));
  assert(tool.includes("DKA"));
});

// ── Renal/bundles/GIR C-10 ──
test("Renal: ranitidine removed, eGFR != CrCl, G1-G5 + chronicity", () => {
  assert(!tool.includes("Ranitidine / Omeprazole"));
  assert(tool.includes("NOT absolute CrCl"));
  assert(/G1/.test(tool) && /G5/.test(tool));
  assert(tool.includes("No abbreviated adjustment table is shown")); // K3: J7 UNVERIFIED renal/hepatic table removed
});
test("Bundles: adult-derived labelled + persisted", () => {
  assert(tool.includes("ADULT-derived"));
  assert(tool.includes("picu_bundles_v1"));
  assert(tool.includes("adult target 140–180") || tool.includes("140–180"));
});
test("GIR: HL neonatal bands only, older child no fake normal", () => {
  assert(tool.includes("term neonate ≈3–5"));
  assert(tool.includes("preterm neonate ≈5–6"));
  assert(!tool.includes("Normal neonatal/infant range"));
  assert(tool.includes("12.5%"));
});

// ── Streptokinase C-11 ──
test("Streptokinase: local protocol, cap, no false IAP/HL claim", () => {
  // M1: wording strengthened to LOCAL / UNIT + not-a-published-reference,
  // one shared constant with the drug page (tests/m1-dose-ordering.test.mjs).
  assert(tool.includes("LOCAL / UNIT PROTOCOL — NOT A PUBLISHED REFERENCE"));
  assert(tool.includes("STREPTOKINASE_LOCAL_PROTOCOL_WARNING"));
  assert(tool.includes("250,000"));
  assert(!tool.includes("IAP Standard Treatment Guidelines 2022"));
});

// ── Scores S-7/S-8/S-9 ──
test("GCS split child/infant descriptors (HL Table 1.9)", () => {
  assert(tool.includes("Coos or babbles"));
  assert(tool.includes("Follows commands"));
  assert(tool.includes("Normal, spontaneous movements"));
  assert(!tool.includes("VERBAL_OPTIONS"));
  assert(tool.includes("13–15 mild") || tool.includes("Mild (13–15)"));
});
test("Defaults: no pre-scored normal totals", () => {
  assert(tool.includes("useState<number|null>(null)"));
  assert(!tool.includes("useState<number[]>([4,4,4,4,4,4,4])"));
  assert(!tool.includes("useState<number[]>([0,0,0,0,0])"));
  assert(!tool.includes("useState<number[]>([1,1,1,1,1,1])"));
  assert(tool.includes("apgarComplete"));
});
test("COMFORT-B citation + pain cutoff; WAT-1 qualifiers", () => {
  assert(tool.includes("Pediatr Crit Care Med 2005"));
  assert(!tool.includes("Intensive Care Med 2005"));
  assert(tool.includes("≥17"));
  assert(tool.includes("majority of the previous 12 hr") || tool.includes("majority of previous 12"));
});
test("FOUR bands removed, adult-derived labelled; SIPA English", () => {
  assert(!tool.includes("Awake / Coma recovery"));
  assert(tool.includes("adult-derived"));
  assert(!/Validated sirf/.test(tool));
});

// ── Wiring (Phoenix/BIG/VIS/dose-check/growth) ──
test("Phoenix/BIG/VIS/dose-check wired to lib logic", () => {
  assert(tool.includes("scorePhoenix("));
  assert(tool.includes("PHOENIX_WARNING"));
  assert(tool.includes("calcBigScore"));
  assert(tool.includes("bigMortality"));
  assert(tool.includes("calcVisScore"));
  assert(tool.includes("checkPreparedDose("));
  assert(tool.includes("nutritionClass("));
});
test("VIS vasopressin units/kg/hr converted /60", () => {
  const v = visScore({ vasopressinUnitsKgHr: 0.06 });
  assert(Math.abs(v - 10) < 1e-9, `got ${v}`);
});
test("SAM by MUAC/oedema only", () => {
  assert.equal(nutritionClass({ muacMm: 110, ageMonths: 24 }), "SAM");
  assert.equal(nutritionClass({ bilateralOedema: true }), "SAM");
});

// ── Lesion absolutes + Y-site + dose chart ──
test("Lesion absolutes softened + source note", () => {
  assert(/folder/i.test(LESION_PATHWAY_SOURCE_NOTE));
  assert(!/fenestration is always/i.test(lesion));
  assert(!/diuretics are always/i.test(lesion));
  assert(!/NEVER bolus/i.test(lesion));
});
test("Y-site UI unverified banner", () => {
  assert(/UNVERIFIED/.test(ysite));
  assert(ysite.includes("COMPATIBLE (unverified)"));
});
test("Dose chart rescaled flag surfaced", () => {
  assert(doseChart.includes("RESCALED"));
});

for (const r of results) console.log(r);
const fails = results.filter(r => r.startsWith("FAIL"));
console.log(`\n${results.length - fails.length}/${results.length} passed`);
process.exit(fails.length ? 1 : 0);
