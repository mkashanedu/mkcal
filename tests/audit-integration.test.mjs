/**
 * Audit regression tests — Domain G integration (2026-12-12).
 * Run: node tests/audit-integration.test.mjs
 * Pins cross-domain wiring: Phoenix/DoseCheck/scores screens call the
 * tested libs (old inline logic deleted), counts are data-derived,
 * versions are synced, dose flags render, rescaled flag surfaces,
 * and the topical/eye/ear/nasal formulary category exists.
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-auditG-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/phoenix.ts", "lib/doseCheck.ts", "lib/scores.ts", "lib/library.ts",
  "constants/allDrugs.ts", "constants/infusions.ts", "constants/studyTopics.ts",
  "data/allFormularyDrugs.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const { scorePhoenix } = R("lib/phoenix.js");
const { checkPreparedDose } = R("lib/doseCheck.js");
const { DRUGS } = R("constants/allDrugs.js");
const { INFUSION_DRUGS, computeRecipe } = R("constants/infusions.js");
const { FORMULARY_DRUGS, FORMULARY_CATEGORIES } = R("data/allFormularyDrugs.js");
const { TOTAL_STUDY_TOPICS, ILLUSTRATED_STUDY_TOPICS } = R("constants/studyTopics.js");
const src = (p) => readFileSync(join(appDir, p), "utf8");
const tool = src("app/tool/[id].tsx");

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}

// ── 1. Phoenix / DoseCheck / scores wiring ──────────────────────────────
test("Phoenix screen calls lib/phoenix and shows the warning", () => {
  assert.match(tool, /from "@\/lib\/phoenix"/);
  assert.match(tool, /scorePhoenix\(/);
  assert.match(tool, /PHOENIX_WARNING/);
  assert.match(tool, /dDimer: phxNum\(phxDDimer\)/);
  assert.match(tool, /suspectedInfection: phxInfection/);
  assert.match(tool, /fixedBilateralPupils: phxPupilsFixed/);
});
test("old Phoenix inline logic deleted (no pH point / boolean MAP-INR-fibrinogen)", () => {
  for (const dead of ["phxPHLow", "phxMAPLow", "phxINRHigh", "phxFibLow", "phxGCSLow", "phxResp", "phxCardio", "phxCoag", "phxNeuro", "phxTotal"])
    assert.ok(!tool.includes(dead), `${dead} still present`);
});
test("Phoenix lib: infection qualifier + pupils=2 + D-dimer (screen inputs)", () => {
  const base = { ageMonths: 60, support: "none", vasoactiveCount: 0, fixedBilateralPupils: true };
  assert.equal(scorePhoenix({ ...base, suspectedInfection: false }).sepsis, false);
  assert.equal(scorePhoenix({ ...base, suspectedInfection: true }).sepsis, true);
  assert.equal(scorePhoenix({ ...base, suspectedInfection: true }).neurological, 2);
  const coag = scorePhoenix({ ageMonths: 60, suspectedInfection: true, support: "none", vasoactiveCount: 0, fixedBilateralPupils: false, dDimer: 3 });
  assert.equal(coag.coagulation, 1);
});
test("Dose Double-Check screen calls lib/doseCheck with route/age/doses-per-day", () => {
  assert.match(tool, /from "@\/lib\/doseCheck"/);
  assert.match(tool, /checkPreparedDose\(/);
  assert.match(tool, /routePrepared: dcRoute/);
  assert.match(tool, /dosesPerDay:/);
  assert.match(tool, /CANNOT VERIFY/);
  for (const dead of ["dcVerdict =", "dcLo", "WITHIN THE CORRECT RANGE"])
    assert.ok(!tool.includes(dead), `${dead} still present`);
});
test("DoseCheck false-pass closed for a real per-day row shape", () => {
  const row = { min: 50, max: 100, unit: "mg", perKg: true, route: "PO", doseBasis: "per-day", frequency: "Every 6 hours" }; // frequency required since reaudit R2-2
  assert.equal(checkPreparedDose({ row, preparedDose: 900, preparedUnit: "mg", weightKg: 10, routePrepared: "PO" }).verdict, "cannot-verify");
  assert.equal(checkPreparedDose({ row, preparedDose: 250, preparedUnit: "mg", weightKg: 10, routePrepared: "PO", dosesPerDay: 4 }).verdict, "pass");
});
test("BIG/VIS/growth screens call lib/scores; old bands deleted", () => {
  assert.match(tool, /from "@\/lib\/scores"/);
  assert.match(tool, /calcBigScore\(/);
  assert.match(tool, /bigMortality\(/);
  assert.match(tool, /BIG_NOTE/);
  assert.match(tool, /calcVisScore\(/);
  assert.match(tool, /vasopressinUnitsKgHr:/);
  assert.match(tool, /VIS_NOTE/);
  assert.match(tool, /nutritionClass\(/);
  assert.match(tool, /SAM_NOTE/);
  for (const dead of ["calcVIS", "visInterpret", "Severe Acute Malnutrition (SAM)\",", "Low predicted mortality (< 1%)"])
    assert.ok(!tool.includes(dead), `${dead} still present`);
  assert.match(tool, /Severely underweight \(weight-for-age\)/);
});

// ── 2/5/9. Counts data-derived ──────────────────────────────────────────
test("study count truthful and derived in tools.tsx (29/44, never '44 illustrated')", () => {
  assert.equal(TOTAL_STUDY_TOPICS, 44);
  assert.equal(ILLUSTRATED_STUDY_TOPICS, 29);
  const tools = src("app/(tabs)/tools.tsx");
  assert.match(tools, /ILLUSTRATED_STUDY_TOPICS/);
  assert.match(tools, /TOTAL_STUDY_TOPICS/);
  assert.ok(!tools.includes("44 illustrated"));
  assert.ok(!src("constants/whatsNew.ts").includes("44 illustrated"));
  // whatsNew v14 is a historical entry: counts frozen as literals
  // (loop 3D) so future additions cannot rewrite what v14 shipped;
  // live surfaces above stay derived.
  assert.match(src("constants/whatsNew.ts"), /44 topics, 29 of them illustrated \(18 cardiac lesions/);
  assert.ok(!src("constants/whatsNew.ts").includes("${TOTAL_STUDY_TOPICS}"));
  assert.match(src("constants/whatsNew.ts"), /4 of 5 cases; the post-op case is a labelled schematic/);
});
test("antidote count exported and derived in tools/index", () => {
  assert.match(src("app/(tabs)/toxicology.tsx"), /export const ANTIDOTE_OPTIONS/);
  assert.match(src("app/(tabs)/tools.tsx"), /ANTIDOTE_OPTIONS\.length/);
  assert.match(src("app/(tabs)/index.tsx"), /ANTIDOTE_OPTIONS\.length/);
});
test("no stale hard counts in integrated UI files", () => {
  for (const p of ["app/(tabs)/tools.tsx", "app/(tabs)/index.tsx", "app/(tabs)/calculator.tsx", "app/+html.tsx", "constants/whatsNew.ts"]) {
    const t = src(p);
    for (const stale of ["548 medications", "489 drugs", "37 infusion", "44 illustrated"])
      assert.ok(!t.includes(stale), `${p} still contains ${stale}`);
  }
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ removed */); // 4A dedupe
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */ /* loop-20A Senna dup */ /* loop-19A duplicate HCQ + pip-taz entries removed */);
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
});

// ── 3. LibraryTool ──────────────────────────────────────────────────────
test("LibraryTool footer/openUrl/IDs/dedupe wired to lib/library", () => {
  const lib = src("components/features/LibraryTool.tsx");
  assert.ok(!lib.includes("work offline once loaded"));
  assert.match(lib, /external link — it needs an internet connection and does not work offline/);
  assert.match(lib, /newBookmarkId\(\)/);
  assert.match(lib, /isDuplicateBookmark\(/);
  assert.match(lib, /Could not open this link/);
  assert.ok(!lib.includes("bm-${Date.now()}"));
});

// ── 4. Versions synced ──────────────────────────────────────────────────
test("versions synced to APP_VERSION 1.5.2 / versionCode 15", () => {
  assert.match(src("lib/appInfo.ts"), /APP_VERSION = "1\.5\.2"/);
  const av = JSON.parse(src("public/app-version.json"));
  assert.equal(av.versionName, "1.5.2");
  assert.equal(av.versionCode, 15);
  assert.equal(JSON.parse(src("package.json")).version, "1.5.2");
  const app = JSON.parse(src("app.json")).expo;
  assert.equal(app.version, "1.5.2");
  assert.equal(app.android.versionCode, 15);
});

// ── 6. Dose label/basis/calculable rendering ────────────────────────────
test("dose label/basis/calculable rendered on calculator + drug + formulary", () => {
  for (const p of ["app/(tabs)/calculator.tsx", "app/drug/[id].tsx", "app/formulary/drug/[id].tsx"]) {
    const t = src(p);
    assert.match(t, /doseBasisLabel/, p);
    assert.match(t, /calculable === false/, p);
    assert.match(t, /per-day/, p);
  }
  assert.match(src("app/drug/[id].tsx"), /dose\.label/);
  assert.match(src("app/formulary/drug/[id].tsx"), /dose\.label/);
  // volume conversion must never run on per-day / non-calculable rows
  assert.match(src("app/formulary/drug/[id].tsx"), /doseBasis !== "per-day"/);
});

// ── 7. Rescaled flag ────────────────────────────────────────────────────
test("rescaled flag surfaced on drug screen + dose chart; GTN/PGE1 first preps rescale at 50 mL", () => {
  assert.match(src("app/drug/[id].tsx"), /r\.rescaled/);
  assert.match(src("app/drug/[id].tsx"), /RESCALED/);
  assert.match(src("components/features/DoseChartTool.tsx"), /recipe\?\.rescaled/);
  for (const id of ["nitroglycerin-infusion", "alprostadil"]) {
    const d = INFUSION_DRUGS.find((x) => x.id === id);
    assert.ok(d, id);
    const r = computeRecipe(d, 0, 10, 50);
    assert.equal(r.rescaled, true, id);
    assert.ok(r.sourceVolumeML !== 50, id);
  }
});

// ── 8. Formulary topical category ───────────────────────────────────────
test("topical/eye/ear/nasal category exists and holds only local-route drugs", () => {
  assert.ok(FORMULARY_CATEGORIES.topical, "topical category missing");
  const topical = FORMULARY_DRUGS.filter((d) => d.category === "topical");
  assert.ok(topical.length >= 20, `only ${topical.length} topical drugs`);
  const local = /^(topical.*|ophthalmic.*|otic.*|intranasal.*|intravaginal.*|transdermal patch.*|oral \(troche.*\))$/i /* O 2026-12-21: scopolamine route is a transdermal patch (systemic), not "Topical"; skin-applied category, route on entry authoritative */;
  for (const d of topical)
    for (const r of d.dosing)
      assert.match(r.route.trim(), local, `${d.id} route ${r.route}`);
  // no purely-local drug left hiding in syrup/tablet
  for (const d of FORMULARY_DRUGS) {
    const routes = d.dosing.map((r) => r.route.trim());
    if (routes.length && routes.every((r) => local.test(r) && !/\b(sc|po|iv|im|oral)\b/i.test(r)))
      assert.equal(d.category, "topical", `${d.id} (${routes.join(";")}) in ${d.category}`);
  }
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
