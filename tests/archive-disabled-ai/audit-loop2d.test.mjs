/**
 * Audit 2026-12-12 Loop 2D regression tests — Study/Sims/Assistant/
 * Privacy/Branding (reaudit4-study-ui.md; torsades Emergency = Loop 2B).
 * Run: node tests/audit-loop2d.test.mjs
 * Covers: spelled-out unit names + J/kg/tablets/puffs/drops guard,
 * question-licensed echo, cross-entry dose attachment, CardiacSim MAP
 * pass gate, VentSim hyperoxia alarm/scoring + all-mode apnea watch,
 * privacy Firestore-sync disclosure, Indus branding absence across
 * app source, whatsNew truthful claim + derived counts, apkUrl gate.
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop2d-"));

try {
execFileSync(path.join(app, "node_modules/.bin/tsc"), [
  "lib/aiClient.ts", "lib/ventCalc.ts", "lib/ventSim.ts", "lib/cardiacSim.ts",
  "--outDir", out, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: app, stdio: "pipe" });
} catch (e) {
  // tsc emits JS despite the @/ alias error in aiClient (no tsconfig
  // paths in this ad-hoc compile); the require is stubbed below.
  if (!fs.existsSync(path.join(out, "lib/aiClient.js"))) throw e;
}

// Stub the two non-pure imports of aiClient in the emitted JS.
const aiJs = path.join(out, "lib/aiClient.js");
fs.writeFileSync(aiJs, fs.readFileSync(aiJs, "utf8")
  .replace(/require\("@react-native-async-storage\/async-storage"\)/g,
    '({default:{getItem:async()=>null,setItem:async()=>{},removeItem:async()=>{}}})')
  .replace(/require\("@\/lib\/labQueue"\)/g, '({browserOffline:()=>false})')
  .replace(/require\("@\/lib\/labMutex"\)/g, '({makeSerialQueue:()=>(fn)=>fn()})'));

const require = createRequire(import.meta.url);
const client = require(aiJs);
const vent = require(path.join(out, "lib/ventSim.js"));
const card = require(path.join(out, "lib/cardiacSim.js"));
const src = (rel) => fs.readFileSync(path.join(app, rel), "utf8");

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}

/* ── Wrong-2: spelled-out unit names + J/kg/tablets/puffs/drops ── */
const SRC = ["Paracetamol 10-15 mg/kg/dose PO q6h"];
test("guard: spelled-out unit names are checked like abbreviations", () => {
  assert.ok(client.numbersAreGrounded("Give fifteen milligrams per kilogram.", SRC));
  assert.ok(!client.numbersAreGrounded("Give twenty milligrams per kilogram.", SRC));
  assert.ok(!client.numbersAreGrounded("Give 15 micrograms per kilogram.", SRC));
  assert.ok(client.containsDosePattern("fifteen milligrams per kilogram"));
  assert.ok(client.containsDosePattern("ten micrograms per kilogram per minute"));
});
test("guard: J/kg, tablets, puffs, drops, capsules are dose patterns", () => {
  for (const s of ["shock at 4 J/kg", "give 2 tablets", "10 puffs via spacer",
    "10 drops in each eye", "one capsule daily", "half a tablet",
    "two joules per kilogram", "5 millilitres"]) {
    assert.ok(client.containsDosePattern(s), s);
  }
  assert.ok(!client.containsDosePattern("keep the child warm and reassess"));
});
test("guard: spelled pair must match value AND unit in source", () => {
  assert.ok(!client.numbersAreGrounded("Give 2 tablets.", SRC));
  assert.ok(client.numbersAreGrounded("Give 2 tablets.", ["Dose: 2 tablets PO"]));
  assert.ok(!client.numbersAreGrounded("Shock 4 J/kg.", ["Defibrillation 2 J/kg first"]));
  assert.ok(client.numbersAreGrounded("Shock 2 joules per kilogram.", ["Defibrillation 2 J/kg first"]));
  // /dose canonicalisation must not license a per-DAY restatement:
  assert.ok(!client.numbersAreGrounded("Give 15 mg/kg/day.", SRC));
  assert.ok(client.numbersAreGrounded("Give 15 mg/kg/dose.", SRC));
});

/* ── Wrong-3: question echo + cross-entry attachment ── */
test("guard: question is not a source (callers must not pass it)", () => {
  const assistant = src("components/ai/AiAssistant.tsx");
  assert.ok(!assistant.includes("[question, JSON.stringify(entries)]"));
  assert.ok(!assistant.includes("[verdict.text, userText"));
  assert.ok(assistant.includes("entriesAreGrounded"));
  // The probe from the audit, with the fixed call shape (entries only):
  const entries = [{ name: "Paracetamol", text: "Paracetamol 10-15 mg/kg/dose" }];
  assert.ok(!client.entriesAreGrounded("Yes, 100 mg/kg is correct.", entries));
});
test("guard: cross-entry dose attachment rejected, own-entry accepted", () => {
  const entries = [
    { name: "Paracetamol", text: "Paracetamol 10-15 mg/kg/dose PO" },
    { name: "Furosemide", text: "Furosemide 1 mg/kg IV" },
  ];
  assert.ok(!client.entriesAreGrounded("Give 1 mg/kg of paracetamol.", entries));
  assert.ok(client.entriesAreGrounded("Give 10 mg/kg of paracetamol.", entries));
  assert.ok(client.entriesAreGrounded("Furosemide is 1 mg/kg IV. Paracetamol is 10 mg/kg PO.", entries));
  // Pronoun attachment to the last-named entry:
  assert.ok(!client.entriesAreGrounded("Paracetamol is first line. Give 1 mg/kg.", entries));
  assert.ok(client.entriesAreGrounded("Paracetamol is first line. Give 10 mg/kg.", entries));
});
test("server prompt: question numbers unverified, per-entry attribution", () => {
  const ai = fs.readFileSync(path.join(repo, "netlify/functions/ai.js"), "utf8");
  assert.ok(ai.includes("Numbers in the QUESTION are not verified data"));
  assert.ok(ai.includes("Attribute every dose to its own ENTRY"));
  assert.ok(ai.includes("fifteen milligrams per kilogram"));
  assert.ok(ai.includes("10 puffs"));
});

/* ── Wrong-4: CardiacSim MAP pass gate ── */
test("cardiac: LCOS max-support overshoot cannot pass", () => {
  const c = card.CARDIAC_CASES.find((x) => x.id === "lcos");
  let s = card.initialCardiacState(c);
  s = { ...s, map: 95, lactate: 1.2, uop: 1.5,
    settings: { ...s.settings, infusions: { ...s.settings.infusions, milrinone: 0.75, epinephrine: 0.3 } } };
  const sc = card.scoreCardiac(c, s);
  assert.ok(!sc.passed, `score=${sc.score} passed=${sc.passed}`);
  assert.ok(sc.feedback.some((f) => f.includes("Pass gate")));
  // Same markers with MAP in band still cannot pass at VIS 37.5
  // (loop 9D VIS <= 30 gate); weaned support passes:
  const visGated = card.scoreCardiac(c, { ...s, map: 55 });
  assert.ok(!visGated.passed, visGated.feedback.join(" | "));
  assert.ok(visGated.feedback.some((f) => f.includes("Pass gate") && f.includes("VIS")));
  const ok = card.scoreCardiac(c, { ...s, map: 55,
    settings: { ...s.settings, infusions: { milrinone: 0.375, epinephrine: 0.05 } } });
  assert.ok(ok.passed, ok.feedback.join(" | "));
  // Hypotension also gated:
  assert.ok(!card.scoreCardiac(c, { ...s, map: 30 }).passed);
});

/* ── Wrong-5 + Minor-1: VentSim hyperoxia + apnea all modes ── */
test("vent: hyperoxia alarms and cannot pass (ARDS + RDS FiO2 1.0)", () => {
  for (const id of ["ards", "rds"]) {
    const c = vent.VENT_CASES.find((x) => x.id === id);
    const state = { step: 4, recruit: 1, settings: { ...c.initial, fio2: 1.0, apneaSec: 20 } };
    const r = vent.computeVent(c, state);
    assert.ok(r.spo2 > c.spo2High, `${id} SpO2=${r.spo2} high=${c.spo2High}`);
    assert.ok(r.alarms.some((a) => a.includes("hyperoxia")), `${id} alarms: ${r.alarms}`);
    assert.ok(!vent.scoreVent(c, state).passed, `${id} must not pass hyperoxic`);
  }
});
test("vent: apnea watch fires in volume and pressure modes too", () => {
  const c = vent.VENT_CASES.find((x) => x.id === "bronchiolitis"); // pause 18s
  for (const mode of ["volume", "pressure", "simv"]) {
    const r = vent.computeVent(c, { step: 0, recruit: 0,
      settings: { ...c.initial, mode, apneaSec: 15 } });
    assert.ok(r.apnea, `${mode} apnea should fire`);
    assert.ok(r.alarms.some((a) => a.includes("Apnea watch")), mode);
    const quiet = vent.computeVent(c, { step: 0, recruit: 0,
      settings: { ...c.initial, mode, apneaSec: 20 } });
    assert.ok(!quiet.apnea, `${mode} apnea quiet at 20s`);
  }
});

/* ── Wrong-1: privacy Firestore sync disclosure ── */
test("privacy: Firestore sync fields disclosed, no device-only claim", () => {
  const p = src("app/privacy-policy.tsx");
  for (const needle of ["Cloud sync when you are signed in", "last weight and age",
    "calculator favorites", "text size and startup screen", "calculation history",
    "drug ID and name", "dose summary", "favorites list, item by item",
    "Google Firestore", "If you do not sign in, none of this sync happens"]) {
    assert.ok(p.includes(needle), needle);
  }
  assert.ok(!p.includes("Your preferences, favorites, Assistant chat history"));
  // Public html must tell the same story (loop 3D Wrong-1):
  const html = src("public/privacy-policy.html");
  assert.ok(html.includes("Cloud sync when you are signed in"));
  assert.ok(html.includes("Google Gemini") && html.includes("Lab Scan"));
  assert.ok(!html.includes("no third parties of any kind"));
});

/* ── Wrong-6: branding absence across app source ── */
test("branding: no Indus anywhere in app source (absence, not presence)", () => {
  const dirs = ["app", "components", "constants", "data", "lib", "context", "public"];
  const offenders = [];
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const d of dirs) {
    for (const f of walk(path.join(app, d))) {
      if (!/\.(ts|tsx|js|json|html)$/.test(f)) continue; // .html included loop 3D
      if (/indus/i.test(fs.readFileSync(f, "utf8"))) offenders.push(path.relative(app, f));
    }
  }
  assert.deepStrictEqual(offenders, []);
  assert.ok(src("app/privacy-policy.tsx").includes("M. Kashan, RN"));
});

/* ── Misleading-1/3: whatsNew truthful + derived counts ── */
test("whatsNew: no every-number claim, v14 counts frozen history (loop 3D)", () => {
  const w = src("constants/whatsNew.ts");
  assert.ok(!w.includes("checks every number and unit"));
  assert.ok(!w.includes("35 antidotes") && !w.includes("16 heart rhythms"));
  // Historical entry: frozen literals, NOT derived from current data —
  // future topic additions must not rewrite what v14 shipped.
  assert.ok(!w.includes("${TOTAL_STUDY_TOPICS}"));
  assert.ok(w.includes("44 topics, 29 of them illustrated (18 cardiac lesions"));
  assert.ok(w.includes("signed-in cloud sync"));
});

/* ── Misleading-2: apkUrl stale handling ── */
test("apk: no stale APK advertised; checker requires matching apkVersionCode", () => {
  const v = JSON.parse(src("public/app-version.json"));
  assert.ok(v.apkUrl === "" || v.apkVersionCode === v.versionCode,
    `apkUrl=${v.apkUrl} apkVersionCode=${v.apkVersionCode} versionCode=${v.versionCode}`);
  const checker = src("components/UpdateChecker.tsx");
  assert.ok(checker.includes("j.apkVersionCode === j.versionCode"));
  assert.ok(checker.includes('j.apkUrl.startsWith("https://")'));
});

const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(results.join("\n"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
