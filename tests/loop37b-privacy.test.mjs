/**
 * Loop37-B — reaudit-loop36-2 fixes: dose gate forms/frequency/Roman
 * Urdu, reply repeat-after-hours screen, DoseVerify strict parsing,
 * clear-chat in-flight discard + load race + serialised writes,
 * policy truth (generic notification, IP prune, displayName/auth
 * persistence, resend count, queue 30d), truncation screen + lab
 * explain, non-boolean general label.
 * Run: TMPDIR=~/workspace/.tmp-fix37-b node tests/loop37b-privacy.test.mjs
 */
import assert from "node:assert";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const app = path.join(repo, "artifacts/picu-drug-dose");
const read = (p) => fs.readFileSync(path.join(repo, p), "utf8");
let pass = 0, fail = 0;
const test = (name, fn) => {
  try { fn(); pass++; console.log(`PASS ${name}`); }
  catch (e) { fail++; console.log(`FAIL ${name}: ${e.message}`); }
};
const atest = async (name, fn) => {
  try { await fn(); pass++; console.log(`PASS ${name}`); }
  catch (e) { fail++; console.log(`FAIL ${name}: ${e.message}`); }
};

// ── Wrong 1: dose-question gate (all reaudit probed phrasings) ─────────────
const assistant = read("artifacts/picu-drug-dose/components/ai/AiAssistant.tsx");
const DOSE_RE = eval(assistant.match(/export const DOSE_QUESTION_RE =\s*\n\s*(\/.+\/i);/)[1]);
for (const q of [
  "xyzine injection for newborn?", "xyzine syrup for baby?",
  "xyzine twice daily?", "xyzine BD?", "xyzine q6h?",
  "when to repeat xyzine?", "maximum xyzine?", "loading xyzine?",
  "titrate xyzine?", "xyzine suppository?", "xyzine nebulise?",
  "xyzine eye ointment?", "one spoon of xyzine?", "xyzine per day?",
  "xyzine ki khurak?", "xyzine kab dun?", "xyzine TDS?",
  "xyzine teeka kab dun?", "kitni goli dun?", "ek chamach xyzine?",
  "xyzine IV for a child?", "xyzine suspension for infant?",
]) test(`dose gate refuses: "${q}"`, () => assert.ok(DOSE_RE.test(q)));
for (const q of ["What is an ASD?", "Explain the cardiac cycle", "What causes fever?"])
  test(`general allowed: "${q}"`, () => assert.ok(!DOSE_RE.test(q)));

// ── Wrong 2/3 + load race: source shape ────────────────────────────────────
test("DoseVerify strictNumber, no parseFloat", () => {
  assert.ok(assistant.includes("strictNumber(vWeight)"));
  assert.ok(assistant.includes("strictNumber(vDose)"));
  assert.ok(!assistant.includes("parseFloat(vWeight)"));
  assert.ok(!assistant.includes("parseFloat(vDose)"));
});
test("clear discards in-flight (generation) + load race guarded", () => {
  assert.ok(assistant.includes("generationRef.current += 1"));
  assert.ok(assistant.includes("generation !== generationRef.current) return"));
  assert.ok(assistant.includes("clearedBeforeLoadRef"));
  assert.ok(assistant.includes("addExchange("));
});
const clientSrc = read("artifacts/picu-drug-dose/lib/aiClient.ts");
test("chat writes serialised", () => {
  assert.ok(clientSrc.includes("serialChatWrite"));
  assert.ok(clientSrc.includes("chatWriteChain"));
});

// ── Policy parity + truth ──────────────────────────────────────────────────
const tsx = read("artifacts/picu-drug-dose/app/privacy-policy.tsx");
const html = read("artifacts/picu-drug-dose/public/privacy-policy.html");
const tsxBodies = [...tsx.matchAll(/body: "((?:[^"\\]|\\.)*)"/g)].map((m) =>
  m[1].replace(/\\"/g, '"').replace(/\\\\/g, "\\"));
const htmlBodies = [...html.matchAll(/<p>([^<]+)<\/p>/g)].map((m) => m[1])
  .filter((p) => !p.startsWith("This page states"));
test("privacy 16 sections, tsx/html identical", () => {
  assert.equal(tsxBodies.length, 16);
  assert.deepEqual(tsxBodies, htmlBodies);
});
const policy = tsxBodies.join("\n");
for (const [name, needle] of [
  ["generic notification, no label/detail", "the browser notification itself is generic and does not include the patient label or critical-value detail"],
  ["IP prune truth", "expired entries are pruned when later requests arrive (if no later request arrives, an entry can remain in the idle server instance's memory until that instance ends)"],
  ["displayName to Firebase Auth", "your name (as the account display name), email and password are sent to Firebase Authentication to create the account"],
  ["auth session persistence on device", "Firebase Authentication also keeps your signed-in session on this device (browser local storage on web, app storage in the installed app) so you stay signed in until you sign out"],
  ["resend count up to 8 / 4", "the server may send the same request to up to 4 Gemini models in turn"],
  ["resend up to 4 models", "the server may send the same request to up to 4 Gemini models in turn (a vial name-focused re-read is a second send)"],
  ["queue 30-day expiry", "Queued scans and restore holds expire after 30 days and are then removed"],
  ["unreadable queue preservation", "a recent queued entry the app cannot read may be preserved as-is on this device (capped, and under the same 30-day bound)"],
]) test(`policy: ${name}`, () => assert.ok(policy.includes(needle), needle));
for (const gone of [
  "shown in the browser notification when it fires",
  "request timestamps for up to an hour",
  "sent again to another Gemini model or retried once",
]) test(`policy old claim gone: ${gone.slice(0, 40)}`, () => assert.ok(!policy.includes(gone)));

// ── Server: prune + finishAtSentence + model count ─────────────────────────
for (const fn of ["netlify/functions/ai.js", "netlify/functions/lab-scan.js"]) {
  const src = read(fn);
  test(`${fn}: pruneExpiredBuckets on every request`, () => {
    assert.ok(src.includes("function pruneExpiredBuckets(now)"));
    assert.ok(src.includes("pruneExpiredBuckets(now);"));
  });
  test(`${fn}: 4 models`, () =>
    assert.equal((src.match(/const MODELS = \[([^\]]+)\]/)[1].match(/gemini/g) || []).length, 4));
}
test("ai.js finishAtSentence returns empty, never truncated text", () => {
  const src = read("netlify/functions/ai.js");
  assert.ok(src.includes('return "";'));
  assert.ok(!/if \(\/\[.!?…\].*\n  return t;\n\}/.test(src));
});
test("lab AI explain disabled (2026-12-13)", () => {
  const lab = read("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(!lab.includes('callAi("explain"'), "no explain AI call");
  assert.ok(!lab.includes("runExplain"), "explain surface removed");
});

// ── Compiled behaviour ─────────────────────────────────────────────────────
const out = fs.mkdtempSync(path.join(os.tmpdir(), "loop37b-"));
fs.writeFileSync(path.join(out, "stub-labRanges.ts"),
  'export const LAB_PANELS=[{title:"Electrolytes",reference:"stub",analytes:[' +
  '{id:"potassium",name:"Potassium",unit:"mmol/L",kind:"numeric",ranges:{child:{low:3.5,high:5}}}]}];');
fs.writeFileSync(path.join(out, "stub-pearls.ts"), "export const PEARLS=[];");
fs.writeFileSync(path.join(out, "tsconfig.json"), JSON.stringify({
  compilerOptions: {
    outDir: out, rootDir: "/", module: "commonjs", target: "es2020",
    moduleResolution: "node", esModuleInterop: true, skipLibCheck: true, baseUrl: app,
    paths: {
      "@/constants/labRanges": [path.join(out, "stub-labRanges.ts")],
      "@/constants/pearls": [path.join(out, "stub-pearls.ts")],
      "@/*": ["./*"],
    },
  },
  files: [path.join(app, "lib/aiGrounding.ts"), path.join(app, "lib/aiClient.ts"),
          path.join(app, "lib/plausibility.ts")],
}));
try {
  execFileSync(path.join(app, "node_modules/.bin/tsc"),
    ["-p", path.join(out, "tsconfig.json")], { cwd: app, stdio: "pipe" });
} catch (e) {
  if (!fs.existsSync(path.join(out, app, "lib/aiClient.js"))) throw e;
}
const compiledApp = path.join(out, app);
const walk = (d) => fs.readdirSync(d, { withFileTypes: true })
  .flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
for (const f of walk(out)) {
  if (!f.endsWith(".js")) continue;
  fs.writeFileSync(f, fs.readFileSync(f, "utf8")
    .replace(/require\("@\/constants\/labRanges"\)/g, `require("${path.join(out, out, "stub-labRanges.js")}")`)
    .replace(/require\("@\/constants\/pearls"\)/g, `require("${path.join(out, out, "stub-pearls.js")}")`)
    .replace(/require\("@\//g, `require("${compiledApp}/`));
}
fs.mkdirSync(path.join(compiledApp, "node_modules/@react-native-async-storage/async-storage"), { recursive: true });
const store = new Map();
globalThis.__store = store;
fs.writeFileSync(
  path.join(compiledApp, "node_modules/@react-native-async-storage/async-storage/index.js"),
  "const api={getItem:async(k)=>globalThis.__store.get(k)??null," +
  "setItem:async(k,v)=>{await new Promise(r=>setTimeout(r,5));globalThis.__store.set(k,v)}," +
  "removeItem:async(k)=>{globalThis.__store.delete(k)}};" +
  "module.exports=api;module.exports.default=api;");
fs.mkdirSync(path.join(compiledApp, "lib"), { recursive: true });
fs.writeFileSync(path.join(compiledApp, "lib/labQueue.js"), "exports.browserOffline=()=>false;");
const require = createRequire(import.meta.url);
const client = require(path.join(compiledApp, "lib/aiClient.js"));
const grounding = require(path.join(compiledApp, "lib/aiGrounding.js"));
const { strictNumber } = require(path.join(compiledApp, "lib/plausibility.js"));
const { DRUGS } = require(path.join(compiledApp, "constants/allDrugs.js"));
const para = DRUGS.find((d) => /paracetamol/i.test(d.name));

test("reply screen: repeat-after-hours discarded", () => {
  assert.ok(client.containsDosePattern("Repeat after four hours."));
  assert.ok(client.containsDosePattern("Repeat in 6 hours."));
  assert.ok(client.containsDosePattern("Give it again after 8 hours."));
  assert.ok(client.containsDosePattern("Next dose after four hours."));
  assert.ok(!client.containsDosePattern("keep the child warm and reassess."));
});
test("strictNumber comma/letters are NaN, no verdict", () => {
  assert.ok(Number.isNaN(strictNumber("10,000")));
  assert.ok(Number.isNaN(strictNumber("150,000")));
  assert.ok(Number.isNaN(strictNumber("10abc")));
  assert.equal(strictNumber("10.5"), 10.5);
  assert.equal(grounding.verifyDoseLocal(para, strictNumber("10,000"), strictNumber("150,000"), "mg").inRange, null);
  assert.equal(grounding.verifyDoseLocal(para, strictNumber("10"), strictNumber("150"), "mg").inRange, true);
});
test("looksTruncated broadened", () => {
  for (const t of ["Monitor the child closely", "…poor feeding,",
    "It affects the left side. The right side", "", "Check (the chart"])
    assert.ok(client.looksTruncated(t), JSON.stringify(t));
  for (const t of ["Monitor the child closely.", "Is the child feeding?",
    "Watch for poor feeding!", "Rest and reassess…"])
    assert.ok(!client.looksTruncated(t), JSON.stringify(t));
});
store.set("peadscal_ai_chat_v1", JSON.stringify([
  { id: "1", role: "assistant", text: "g1", ts: 1, general: "true" },
  { id: "2", role: "assistant", text: "g2", ts: 2, general: 1 },
  { id: "3", role: "assistant", text: "grounded", ts: 3 },
]));
await atest("non-boolean general keeps amber label", async () => {
  const loaded = await client.loadChatHistoryResult();
  assert.equal(loaded.messages[0].general, true);
  assert.equal(loaded.messages[1].general, true);
  assert.equal(loaded.messages[2].general, undefined);
});
await atest("serialised save-then-clear ends cleared; clear-then-save ends saved", async () => {
  const msg = [{ id: "x", role: "user", text: "q", ts: 1 }];
  const p1 = client.saveChatHistory(msg);
  const p2 = client.clearChatHistory();
  await Promise.all([p1, p2]);
  assert.equal(store.get("peadscal_ai_chat_v1"), undefined);
  const p3 = client.clearChatHistory();
  const p4 = client.saveChatHistory(msg);
  await Promise.all([p3, p4]);
  assert.ok(store.get("peadscal_ai_chat_v1").includes('"q"'));
});

console.log(`\nloop37b-privacy: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
