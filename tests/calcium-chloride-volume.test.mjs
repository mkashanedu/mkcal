/**
 * Regression (2026-12-15): calcium chloride unit "mg/kg (0.2 mL/kg
 * of 10%)" displayed the per-kg volume as the total for any weight
 * (4 kg chart: "80 mg (0.2 mL of 10%)"). Correct: 20 mg/kg at
 * 100 mg/mL = 0.2 mL/kg, so 4 kg = 80 mg = 0.8 mL; the 1000 mg cap
 * = 10 mL. Volume must scale with the final capped dose.
 * Run: node --test tests/calcium-chloride-volume.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-cacl-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/drugs.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const { DRUGS, calculateDose } = require(join(outDir, "drugs.js"));

const ca = DRUGS.find((d) => d.id === "calcium-chloride");
assert.ok(ca, "calcium-chloride present");

test("4 kg: 80 mg = 0.8 mL of 10% (not 0.2 mL)", () => {
  assert.equal(calculateDose(ca.doses[0], 4).dose, "80 mg (0.8 mL of 10%)");
});

test("10 kg: 200 mg = 2 mL of 10%", () => {
  assert.equal(calculateDose(ca.doses[0], 10).dose, "200 mg (2 mL of 10%)");
});

test("60 kg: capped at 1000 mg = 10 mL of 10%", () => {
  assert.equal(calculateDose(ca.doses[0], 60).dose, "1000 mg (10 mL of 10%)");
});
