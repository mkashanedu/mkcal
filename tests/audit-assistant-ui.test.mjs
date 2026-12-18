/**
 * Audit 2026-12-12 Domain F regression tests — Assistant grounding,
 * numeric guard, dose-verify.
 * Run: node tests/audit-assistant-ui.test.mjs
 *
 * Compiles lib/aiGrounding.ts + lib/aiClient.ts (and their pure data
 * dependencies) with the app's own tsc into a temp dir, stubs the two
 * React-Native imports, and probes the real functions. No network.
 */
import assert from "node:assert";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const app = process.env.PEADSCAL_APP_DIR || path.join(repo, "artifacts/picu-drug-dose");
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-audit-f-"));

// Lab ranges / pearls are stubbed: this suite tests grounding logic,
// not lab data (other domains own and test those datasets).
fs.writeFileSync(path.join(out, "stub-labRanges.ts"),
  'export const LAB_PANELS=[{title:"Electrolytes",reference:"stub",analytes:[' +
  '{id:"potassium",name:"Potassium",unit:"mmol/L",kind:"numeric",ranges:{child:{low:3.5,high:5}}}]}];');
fs.writeFileSync(path.join(out, "stub-pearls.ts"), "export const PEARLS=[];");
fs.writeFileSync(path.join(out, "tsconfig.json"), JSON.stringify({
  compilerOptions: {
    outDir: out, rootDir: "/", module: "commonjs", target: "es2020",
    moduleResolution: "node", esModuleInterop: true, skipLibCheck: true,
    baseUrl: app,
    paths: {
      "@/constants/labRanges": [path.join(out, "stub-labRanges.ts")],
      "@/constants/pearls": [path.join(out, "stub-pearls.ts")],
      "@/*": ["./*"],
    },
  },
  files: [path.join(app, "lib/aiGrounding.ts"), path.join(app, "lib/aiClient.ts")],
}));
try {
  execFileSync(process.env.PEADSCAL_TSC || path.join(app, "node_modules/.bin/tsc"), ["-p", path.join(out, "tsconfig.json")],
    { cwd: app, stdio: "pipe" });
} catch (e) {
  // tsc still emits JS on type errors; only a syntax-broken data file
  // (another domain mid-edit) makes the emitted JS unusable.
  const emitted = path.join(out, app, "lib/aiGrounding.js");
  if (!fs.existsSync(emitted)) throw e;
  console.log("note: tsc reported errors (see full typecheck); probing emitted JS");
}

// Rewrite "@/..." requires to the compiled tree; stub RN-only modules.
const compiledApp = path.join(out, app);
for (const f of walk(out)) {
  if (!f.endsWith(".js")) continue;
  const s = fs.readFileSync(f, "utf8")
    .replace(/require\("@\/constants\/labRanges"\)/g, `require("${path.join(out, out, "stub-labRanges.js")}")`)
    .replace(/require\("@\/constants\/pearls"\)/g, `require("${path.join(out, out, "stub-pearls.js")}")`)
    .replace(/require\("@\//g, `require("${compiledApp}/`);
  fs.writeFileSync(f, s);
}
fs.mkdirSync(path.join(compiledApp, "node_modules/@react-native-async-storage/async-storage"), { recursive: true });
fs.writeFileSync(
  path.join(compiledApp, "node_modules/@react-native-async-storage/async-storage/index.js"),
  "module.exports={default:{getItem:async()=>null,setItem:async()=>{},removeItem:async()=>{}}};",
);
fs.mkdirSync(path.join(compiledApp, "lib"), { recursive: true });
fs.writeFileSync(path.join(compiledApp, "lib/labQueue.js"), "exports.browserOffline=()=>false;");

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)],
  );
}

const require = createRequire(import.meta.url);
const grounding = require(path.join(compiledApp, "lib/aiGrounding.js"));
const client = require(path.join(compiledApp, "lib/aiClient.js"));
const { DRUGS } = require(path.join(compiledApp, "constants/allDrugs.js"));

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}

// ── Finding 5: sentence-form dose questions must ground ─────────────────────
for (const [q, expect] of [
  ["What is the dose of paracetamol?", /paracetamol/i],
  ["Furosemide — dose and preparation?", /furosemide/i],
  ["paracetamol dose", /paracetamol/i],
  ["furosemide dose", /furosemide/i],
  ["vancomycin dose", /vancomycin/i],
  ["milrinone infusion", /milrinone/i],
  ["Adrenaline dose in cardiac arrest?", /epinephrine/i],
  ["What is an ASD?", /asd|atrial septal/i],
  ["how much paracetamol for a 10 kg child", /paracetamol/i],
  ["What is the dose of acetaminophen?", /paracetamol/i],
]) {
  test(`grounds: "${q}"`, () => {
    const { entries } = grounding.gatherGrounding(q);
    assert.ok(entries.length > 0, "no entries");
    assert.ok(entries.some((e) => expect.test(e.name)), `entries: ${entries.map((e) => e.name)}`);
  });
}

test("lesion aliases beyond ASD/VSD/TOF (TAPVC, Glenn, Ross-Konno)", () => {
  assert.match(grounding.gatherGrounding("what is TAPVC?").entries[0].name, /TAPVC/);
  assert.match(grounding.gatherGrounding("Glenn shunt post op care").entries[0].name, /Glenn/);
  assert.match(grounding.gatherGrounding("Ross-Konno procedure").entries[0].name, /Konno/);
});

test("grounding cap reports dropped kinds instead of dropping silently", () => {
  const g = grounding.gatherGrounding("paracetamol furosemide vancomycin dose and ASD potassium");
  assert.ok(g.entries.length <= 5);
  assert.ok(Array.isArray(g.droppedKinds));
  assert.ok(g.kinds.length >= 1);
});

// ── Critical 1: dose-verify must not bless a per-day total as one dose ────
test("cefoperazone-sulbactam 800 mg at 10 kg is NOT inside (per-day range)", () => {
  const drug = DRUGS.find((d) => /cefoperazone/i.test(d.name));
  assert.ok(drug, "drug present");
  const v = grounding.verifyDoseLocal(drug, 10, 800, "mg");
  assert.notStrictEqual(v.inRange, true, v.text);
  assert.match(v.text, /per DAY|per-day/);
});

test("paracetamol single dose inside / above labelled range", () => {
  const drug = DRUGS.find((d) => /^paracetamol/i.test(d.name));
  assert.ok(drug, "drug present");
  const inside = grounding.verifyDoseLocal(drug, 10, 150, "mg");
  assert.strictEqual(inside.inRange, true, inside.text);
  const above = grounding.verifyDoseLocal(drug, 10, 5000, "mg");
  assert.strictEqual(above.inRange, false, above.text);
});

// ── Finding 6: numeric guard checks number+unit and spelled-out numbers ───
const SRC = ["Paracetamol 10–15 mg/kg PO q6h · max 1 g/dose"];
test("guard accepts faithful restatement", () => {
  assert.ok(client.numbersAreGrounded("Give 10–15 mg/kg by mouth.", SRC));
});
test("guard rejects mg→mcg unit swap (1000x)", () => {
  assert.ok(!client.numbersAreGrounded("Give 10 mcg/kg by mouth.", SRC));
});
test("guard rejects per-kg figure restated as total dose", () => {
  assert.ok(!client.numbersAreGrounded("Give 15 mg now.", SRC));
});
test("guard rejects spelled-out invented dose", () => {
  assert.ok(!client.numbersAreGrounded("Give twenty mg per kg.", SRC));
  assert.ok(client.numbersAreGrounded("Give fifteen mg per kg.", SRC));
});
test("guard rejects invented digit number", () => {
  assert.ok(!client.numbersAreGrounded("Give 20 mg/kg.", SRC));
});
test("containsDosePattern screens totals and spelled-out doses", () => {
  assert.ok(client.containsDosePattern("give 150 mg"));
  assert.ok(client.containsDosePattern("fifteen mg per kg"));
  assert.ok(client.containsDosePattern("0.1 units/kg/hr"));
  assert.ok(!client.containsDosePattern("keep the child warm and reassess"));
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
