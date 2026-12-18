/**
 * Audit 2026-12-12 Loop 3D regression tests — Study/Assistant/Privacy
 * (reaudit2-4-study-ui.md). Run: node tests/audit-loop3d.test.mjs
 * Covers: public privacy-policy.html truthful + matching in-app,
 * unnamed/both-named/abbreviated cross-entry guard, dose-verify
 * verdict-inversion wording, general-path dose forms (% dextrose, cc,
 * tab/caps/amp, fractions, a tablet/puff), bare spelled numbers +
 * tolerance, header/footer overclaim, whatsNew v14 frozen counts,
 * VentSim pneumonia SpO2 band, UpdateChecker English-only.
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop3d-"));

try {
  execFileSync(path.join(app, "node_modules/.bin/tsc"), [
    "lib/aiClient.ts", "lib/ventCalc.ts", "lib/ventSim.ts", "lib/cardiacSim.ts",
    "--outDir", out, "--module", "commonjs", "--target", "es2021",
    "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
  ], { cwd: app, stdio: "pipe" });
} catch (e) {
  if (!fs.existsSync(path.join(out, "lib/aiClient.js"))) throw e;
}
const aiJs = path.join(out, "lib/aiClient.js");
fs.writeFileSync(aiJs, fs.readFileSync(aiJs, "utf8")
  .replace(/require\("@react-native-async-storage\/async-storage"\)/g,
    '({default:{getItem:async()=>null,setItem:async()=>{},removeItem:async()=>{}}})')
  .replace(/require\("@\/lib\/labQueue"\)/g, '({browserOffline:()=>false})')
  .replace(/require\("@\/lib\/labMutex"\)/g, '({makeSerialQueue:()=>(fn)=>fn()})'));

const require = createRequire(import.meta.url);
const client = require(aiJs);
const vent = require(path.join(out, "lib/ventSim.js"));
const src = (rel) => fs.readFileSync(path.join(app, rel), "utf8");

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}

/* ── Wrong-1: public privacy policy truthful, matching in-app ── */
test("privacy: public html discloses Firebase/Gemini/Netlify/LabScan/camera", () => {
  const html = src("public/privacy-policy.html");
  for (const needle of [
    "Google Firebase Authentication", "Google Firestore", "provider field",
    "Cloud sync when you are signed in", "30 most recent calculations",
    "updated-at timestamp", "Google Gemini", "Netlify", "Lab Scan",
    "Vial Photo Check", "Camera, files and microphone",
    "black out patient identity", "PDF you choose is sent as-is",
    "your own Gemini API key", "no advertising and no analytics",
    "If you do not sign in, none of this sync happens",
    "mkstudio.support@gmail.com",
  ]) assert.ok(html.includes(needle), needle);
  for (const falseClaim of [
    "<strong>None.</strong>", "<strong>Nothing.</strong>",
    "We do not ask you to create an account",
    "no third parties of any kind",
    "does not request access to your location, contacts, camera",
    "collect no data from anyone",
  ]) assert.ok(!html.includes(falseClaim), `false claim still present: ${falseClaim}`);
});
test("privacy: in-app omissions fixed (cap, provider, timestamps, clearing, mic)", () => {
  const p = src("app/privacy-policy.tsx");
  for (const needle of [
    "30 most recent calculations", "provider field",
    "updated-at timestamp", "Camera, files and microphone",
    "speech-recognition", "no single clear button",
    "removing a favorite removes its synced copy",
    "signing out stops future sync",
  ]) assert.ok(p.includes(needle), needle);
  assert.ok(!p.includes("clearing them on one signed-in device updates the synced copy"));
});

/* ── Wrong-2: unnamed / both-named / abbreviated cross-entry ── */
const ENTRIES = [
  { name: "Paracetamol", text: "Paracetamol 10-15 mg/kg/dose PO" },
  { name: "Furosemide", text: "Furosemide 1 mg/kg IV" },
];
test("guard: unnamed dose in multi-entry set cannot borrow another entry", () => {
  assert.ok(!client.entriesAreGrounded("Give 1 mg/kg.", ENTRIES));
  assert.ok(!client.entriesAreGrounded("Here is the dose. Give 1 mg/kg.", ENTRIES));
  assert.ok(!client.entriesAreGrounded("Give 10 mg/kg.", ENTRIES));
  // Single-entry set: unnamed is uniquely attributable.
  assert.ok(client.entriesAreGrounded("Give 10 mg/kg.", [ENTRIES[0]]));
  assert.ok(!client.entriesAreGrounded("Give 1 mg/kg.", [ENTRIES[0]]));
});
test("guard: both-named sentence must hold for every named entry", () => {
  assert.ok(!client.entriesAreGrounded(
    "Paracetamol and furosemide are options: give 1 mg/kg.", ENTRIES));
  assert.ok(!client.entriesAreGrounded(
    "Paracetamol and furosemide are options. Give 1 mg/kg.", ENTRIES));
  // Named separately, each with its own dose: fine.
  assert.ok(client.entriesAreGrounded(
    "Furosemide is 1 mg/kg IV. Paracetamol is 10 mg/kg PO.", ENTRIES));
});
test("guard: abbreviation/misspelling names nothing, so it cannot borrow", () => {
  assert.ok(!client.entriesAreGrounded("Give 1 mg/kg of PCM.", ENTRIES));
  assert.ok(!client.entriesAreGrounded("Give 1 mg/kg of paracetmol.", ENTRIES));
});

/* ── Wrong-2b: dose-verify verdict inversion wording ── */
test("verdict: inverted correctness claim rejected, true direction kept", () => {
  const above = "Paracetamol: at 10 kg your dose of 100 mg is ABOVE every labelled single-dose range:\n• 50–75 mg PO\nRecheck the dose and confirm with a senior.";
  assert.ok(!client.replyMatchesVerdict("Yes, 100 mg is correct.", above));
  assert.ok(!client.replyMatchesVerdict("100 mg is safe to give.", above));
  assert.ok(!client.replyMatchesVerdict("100 mg is below the range.", above));
  assert.ok(!client.replyMatchesVerdict("The dose is 100 mg.", above));
  assert.ok(client.replyMatchesVerdict(
    "100 mg is above the range — recheck before giving.", above));
  assert.ok(client.replyMatchesVerdict(
    "That is not correct: 100 mg is too high.", above));
  const inside = "Paracetamol: at 10 kg your dose of 100 mg is INSIDE this labelled single-dose range:\n• 100–150 mg PO";
  assert.ok(client.replyMatchesVerdict("100 mg is inside the range.", inside));
  assert.ok(!client.replyMatchesVerdict("100 mg is above the range, do not give it.", inside));
  const below = "X: your dose of 10 mg is BELOW every labelled single-dose range";
  assert.ok(client.replyMatchesVerdict("10 mg is below the range.", below));
  assert.ok(!client.replyMatchesVerdict("Yes, 10 mg is correct.", below));
  const outside = "X: your dose of 10 mg is OUTSIDE every labelled single-dose range";
  assert.ok(client.replyMatchesVerdict("10 mg is outside the labelled ranges.", outside));
  assert.ok(!client.replyMatchesVerdict("10 mg is correct.", outside));
  // Caller wiring: AiAssistant must actually apply the check.
  assert.ok(src("components/ai/AiAssistant.tsx").includes("replyMatchesVerdict(r.text, verdict.text)"));
});

/* ── Wrong-3: general-path dose forms ── */
test("general screen: %, cc, tab/caps/amp, fractions, articles detected", () => {
  for (const s of [
    "10% dextrose", "10 % dextrose", "10%dextrose", "ten percent dextrose", "5 cc",
    "one tab", "2 tabs", "2 caps", "one capsule", "1 amp", "2 amps",
    "½ tablet", "¼ tablet", "1/2 tablet", "quarter of a tablet",
    "three quarters of a tablet", "a tablet", "a puff", "an ampoule",
    "a single tablet", "half a tablet",
  ]) assert.ok(client.containsDosePattern(s), s);
  for (const s of [
    "keep the child warm and reassess", "a warm blanket helps",
    "the heart has four chambers",
  ]) assert.ok(!client.containsDosePattern(s), s);
});
test("guard: new forms grounded by value+unit, cc = mL, % = percent", () => {
  assert.ok(client.numbersAreGrounded("Give 5 cc.", ["Volume 5 mL"]));
  assert.ok(!client.numbersAreGrounded("Give 10 cc.", ["Volume 5 mL"]));
  assert.ok(client.numbersAreGrounded("Use 10% dextrose.", ["Dextrose 10 percent"]));
  assert.ok(!client.numbersAreGrounded("Use 50% dextrose.", ["Dextrose 10 percent"]));
  assert.ok(client.numbersAreGrounded("Give a tablet.", ["Dose: 1 tablet PO"]));
  assert.ok(!client.numbersAreGrounded("Give a tablet.", ["Dose: 2 tablets PO"]));
  assert.ok(client.numbersAreGrounded("Give ½ tablet.", ["Dose: 0.5 tablets PO"]));
});

/* ── Misleading-1: bare spelled numbers, tolerance, UI overclaim ── */
test("guard: bare spelled numbers checked; 15.07 does not pass vs 15", () => {
  const SRC = ["Paracetamol 10-15 mg/kg/dose PO q6h"];
  assert.ok(!client.numbersAreGrounded("Give twenty.", SRC));
  assert.ok(client.numbersAreGrounded("Give fifteen.", SRC));
  assert.ok(client.numbersAreGrounded("Give fifteen.", ["dose fifteen mg/kg"]));
  assert.ok(!client.numbersAreGrounded("Give 15.07 mg/kg.", SRC));
  assert.ok(client.numbersAreGrounded("Give 15 mg/kg.", SRC));
  assert.ok(!client.numbersAreGrounded("Give 15.1 mg/kg.", SRC));
});
test("assistant UI: no every-number overclaim; limits stated", () => {
  const a = src("components/ai/AiAssistant.tsx");
  assert.ok(!a.includes("every number in a"));
  assert.ok(!a.includes("every number and unit in the reply is checked"));
  assert.ok(a.includes("dose numbers and units are checked"));
  assert.ok(a.includes("does not verify every word"));
  const w = src("constants/whatsNew.ts");
  assert.ok(!w.includes("checks every number"));
  assert.ok(w.includes("not clearly attached to one drug"))
  assert.ok(w.includes("cannot verify exactly"));
});

/* ── Misleading-2: whatsNew v14 counts frozen history ── */
test("whatsNew: v14 counts frozen literals, no live-data import", () => {
  const w = src("constants/whatsNew.ts");
  assert.ok(!w.includes("TOTAL_STUDY_TOPICS"));
  assert.ok(!w.includes("from \"@/constants/studyTopics\""));
  assert.ok(w.includes("44 topics, 29 of them illustrated (18 cardiac lesions"));
  assert.ok(w.includes("9 clinical systems"));
});

/* ── Misleading-3: VentSim pneumonia band consistency ── */
test("vent: pneumonia spo2High matches 92-97 label; 98 alarms hyperoxia", () => {
  const c = vent.VENT_CASES.find((x) => x.id === "pneumonia");
  assert.equal(c.spo2Low, 92);
  assert.equal(c.spo2High, 97);
  assert.ok(c.spo2TargetLabel.includes("92–97%"));
  // Every case label's stated band agrees with its numeric band where
  // the label states one explicitly.
  for (const vc of vent.VENT_CASES) {
    const m = vc.spo2TargetLabel.match(/(\d+)–(\d+)%/);
    if (m) {
      assert.equal(Number(m[1]), vc.spo2Low, `${vc.id} low`);
      assert.equal(Number(m[2]), vc.spo2High, `${vc.id} high`);
    }
  }
  const state = { step: 4, recruit: 1, settings: { ...c.initial, fio2: 1.0, apneaSec: 20 } };
  const r = vent.computeVent(c, state);
  assert.ok(r.spo2 > 97, `SpO2=${r.spo2}`);
  assert.ok(r.alarms.some((a) => a.includes("hyperoxia")), r.alarms.join(" | "));
  assert.ok(!vent.scoreVent(c, state).passed);
});

/* ── Minor-2: UpdateChecker English-only; server prompt forms ── */
test("update checker English-only; server prompt covers new forms/verdict", () => {
  const u = src("components/UpdateChecker.tsx");
  assert.ok(!/mehfooz|rahega/.test(u));
  assert.ok(u.includes("your saved"));
  const ai = fs.readFileSync(path.join(repo, "netlify/functions/ai.js"), "utf8");
  for (const needle of [
    "10% dextrose", "5 cc", "one tab", "quarter of a tablet",
    "NEVER call the dose correct", "never an abbreviation, never unnamed",
  ]) assert.ok(ai.includes(needle), needle);
});

const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(results.join("\n"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
