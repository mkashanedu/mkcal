/**
 * Loop36-B — Privacy Policy truthfulness, Assistant grounding/label,
 * derived count labels, whatsNew/sw v16.
 * Run: TMPDIR=~/workspace/.tmp-fix36-b node tests/loop36b-privacy.test.mjs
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

// ── Privacy parity: in-app sections == public page paragraphs ──────────────
const tsx = read("artifacts/picu-drug-dose/app/privacy-policy.tsx");
const html = read("artifacts/picu-drug-dose/public/privacy-policy.html");
const tsxBodies = [...tsx.matchAll(/body: "((?:[^"\\]|\\.)*)"/g)].map((m) =>
  m[1].replace(/\\"/g, '"').replace(/\\\\/g, "\\"));
const htmlBodies = [...html.matchAll(/<p>([^<]+)<\/p>/g)].map((m) => m[1])
  .filter((p) => !p.startsWith("This page states"));
test("privacy sections count", () => assert.equal(tsxBodies.length, 14 /* N 2026-12-21: AI photo OFF, scan/BYOK sections gaye */));
test("privacy tsx/html bodies identical in order", () =>
  assert.deepEqual(tsxBodies, htmlBodies));
const policy = tsxBodies.join("\n");
for (const [name, needle] of [
  ["dose-verify local disclosed", "Dose Verify is calculated locally"],
  ["assistant questions not sent disclosed", "questions you type there are matched against the app's own data on this device and are not sent anywhere"],
  ["password to Firebase Auth, not Firestore", "the password is not stored by the app or in the Firestore profile"],
  ["on-device inventory: IO label", "fluid-balance (I/O) entries including any patient label you typed"],
  ["on-device inventory: notes/bookmarks/study", "your notes and library bookmarks; study, exam and flashcard progress"],
  ["read-aloud voice service", "spoken by your browser/device voice service"],
  ["reminder notification content", "the browser notification itself is generic and does not include the patient label or critical-value detail"],
  ["external library links", "Tapping a library bookmark or other external link opens that website"],
  ["ward summary share content", "a ward handover summary listing saved patient labels with age and weight"],
  ["in-app + web account deletion (J5)", "peadscal.netlify.app/delete-account"],
  ["no self-update / no APK download (I2 2026-12-20)", "The app does not update itself and offers no APK download"],
  ["handover notes stay on device", "Assistant questions and handover notes stay on this device"],
  ["AI photo OFF: no scan/vial/voice (N 2026-12-21)", "no report-photo scanning, no vial-photo reading and no voice entry"],
  ["AI photo OFF: nothing sent to AI service", "no lab photo, PDF or audio is sent to our server or to any AI service"],
  ["manual lab entry", "Lab values are typed by hand and stay on this device"],
  ["legacy queue/key disclosed (N)", "this version does not send them anywhere, but they can remain in app storage until you clear the app storage"],
  ["no microphone", "This version does not use the microphone"],
  ["X-Ray/ECG photos local only", "X-Ray and ECG photos are not sent anywhere and are not stored by the app"],
  ["no app encryption layer", "the app does not add its own encryption layer"],
  ["platform operational records caveat", "the operational records Netlify and Google Firebase keep under their own terms"],
  ["no ads/analytics", "contains no advertising and no analytics trackers"],
]) test(`policy: ${name}`, () => assert.ok(policy.includes(needle), needle));
test("policy: AI photo/Gemini claims OFF (N 2026-12-21)", () => {
  for (const gone of ["Gemini", "scan service", "requests/hour", "blacked-out",
    "human reviewers", "test ping", "rate-limit", "speech recognition",
    "Queued scans", "vial name-focused"])
    assert.ok(!policy.includes(gone), gone);
  const feat = read("artifacts/picu-drug-dose/constants/features.ts");
  assert.ok(feat.includes("AI_PHOTO_FEATURES_ENABLED = false"), "flag false");
});
test("policy: old blackout-only claim gone", () =>
  assert.ok(!policy.includes("requires you to black out patient identity areas first, and only the blacked-out copy is sent")));
test("policy: contact + date present both", () => {
  for (const s of [tsx, html]) {
    assert.ok(s.includes("mkstudio.support@gmail.com"));
    assert.ok(s.includes("December 21, 2026"));
    assert.ok(s.includes("MK STUDIO, Karachi, Pakistan"));
  }
});

// ── Server facts behind the policy ─────────────────────────────────────────
for (const fn of ["netlify/functions/ai.js", "netlify/functions/lab-scan.js"]) {
  const src = read(fn);
  test(`${fn}: no console logging`, () => assert.equal((src.match(/console\./g) || []).length, 0));
  test(`${fn}: rate limits 60/300`, () => {
    assert.match(src, /RATE_LIMIT = 60/);
    assert.match(src, /BYOK_RATE_LIMIT = 300/);
  });
  test(`${fn}: BYOK header + Gemini endpoint`, () => {
    assert.ok(src.includes("x-user-gemini-key"));
    assert.ok(src.includes("generativelanguage.googleapis.com"));
  });
}

// ── Assistant: dose-question gate, amber label, ref appends ───────────────
const assistant = read("artifacts/picu-drug-dose/components/ai/AiAssistant.tsx");
const reSrc = assistant.match(/export const DOSE_QUESTION_RE =\s*\n\s*(\/.+\/i);/)[1];
const DOSE_RE = eval(reSrc);
for (const q of [
  "What amount of xyzine should be given?",
  "xyzine dosing for a child?",
  "How often can I prescribe xyzine?",
  "How many tablets of xyzine?",
  "xyzine regimen?",
  "Administer how much xyzine?",
  "What is the dose of paracetamol?",
]) test(`dose-question refused from general: "${q}"`, () => assert.ok(DOSE_RE.test(q)));
for (const q of ["What is an ASD?", "Explain the cardiac cycle", "What causes fever?"])
  test(`general question allowed: "${q}"`, () => assert.ok(!DOSE_RE.test(q)));
test("AI answers disabled in Assistant (2026-12-13)", () => {
  assert.ok(!assistant.includes("callAi("), "no AI call from Assistant");
  assert.ok(assistant.includes("localEntrySummary(entries)"), "answers are app entries as stored");
  assert.ok(!assistant.includes("GENERAL_LABEL"), "no general-knowledge surface");
});
test("clear/report use messagesRef (no resurrection)", () => {
  assert.ok(assistant.includes("...messagesRef.current,"));
  assert.ok(assistant.includes("messagesRef.current = [];"));
  assert.ok(!assistant.includes("push(messages.map"));
});
test("multi-entry reference not first-entry-only", () =>
  assert.ok(!assistant.includes("entries[0]?.reference")));

// ── Derived count labels + whatsNew/sw v16 ─────────────────────────────────
const uiFiles = [
  "app/(tabs)/index.tsx", "app/(tabs)/tools.tsx", "app/(tabs)/calculator.tsx",
  "app/(tabs)/favorites.tsx", "app/(tabs)/infusion.tsx", "app/(tabs)/toxicology.tsx",
  "components/AppDrawer.tsx",
].map((p) => read(`artifacts/picu-drug-dose/${p}`)).join("\n");
test("drug/infusion/antidote counts derived", () => {
  for (const n of ["${DRUGS.length} drugs", "${INFUSION_DRUGS.length} infusion drugs",
    "${ANTIDOTE_OPTIONS.length} antidotes", "value={DRUGS.length}",
    "value={INFUSION_DRUGS.length}", "{INFUSION_DRUGS.length} PICU infusion drugs"])
    assert.ok(uiFiles.includes(n), n);
  assert.ok(!/\b\d{2,} (drugs|infusion drugs|antidotes)\b/.test(uiFiles));
});
const whatsNew = read("artifacts/picu-drug-dose/constants/whatsNew.ts");
const sw = read("artifacts/picu-drug-dose/public/sw.js");
test("whatsNew top v19 (local, unreleased); sw cache v19", () => {
  assert.match(whatsNew, /WHATS_NEW[^=]*=\s*\[\s*\{\s*version: "v19"/);
  assert.ok(whatsNew.includes("No lab photo or audio is sent anywhere"));
  assert.ok(!whatsNew.includes("Every dose row was checked"), "no 100% dose claim (N)");
  assert.ok(sw.includes('CACHE_NAME = "peadscal-v19"'));
});
test("whatsNew v16 privacy point truthful", () => {
  assert.ok(whatsNew.includes("attested identifier-free lab photos"));
  assert.ok(whatsNew.includes("server IP rate-limit counters"));
  assert.ok(whatsNew.includes("counts shown in the app are now counted from the data itself"));
});
const appVersion = JSON.parse(read("artifacts/picu-drug-dose/public/app-version.json"));
test("app-version 1.4/vc9", () => {
  assert.equal(appVersion.versionName, "1.4");
  assert.equal(appVersion.versionCode, 9);
});

// ── Compiled grounding/client behaviour ────────────────────────────────────
const out = fs.mkdtempSync(path.join(os.tmpdir(), "loop36b-"));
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
  files: [path.join(app, "lib/aiGrounding.ts"), path.join(app, "lib/aiClient.ts")],
}));
try {
  execFileSync(path.join(app, "node_modules/.bin/tsc"),
    ["-p", path.join(out, "tsconfig.json")], { cwd: app, stdio: "pipe" });
} catch (e) {
  if (!fs.existsSync(path.join(out, app, "lib/aiGrounding.js"))) throw e;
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
  "setItem:async(k,v)=>{globalThis.__store.set(k,v)},removeItem:async(k)=>{globalThis.__store.delete(k)}};" +
  "module.exports=api;module.exports.default=api;");
fs.mkdirSync(path.join(compiledApp, "lib"), { recursive: true });
fs.writeFileSync(path.join(compiledApp, "lib/labQueue.js"), "exports.browserOffline=()=>false;");
const require = createRequire(import.meta.url);
const grounding = require(path.join(compiledApp, "lib/aiGrounding.js"));
const client = require(path.join(compiledApp, "lib/aiClient.js"));
const { DRUGS } = require(path.join(compiledApp, "constants/allDrugs.js"));
const { INFUSION_DRUGS } = require(path.join(compiledApp, "constants/infusions.js"));

test("counts recounted from data", () => {
  assert.ok(DRUGS.length > 100, `DRUGS=${DRUGS.length}`);
  assert.ok(INFUSION_DRUGS.length > 10, `INFUSIONS=${INFUSION_DRUGS.length}`);
  console.log(`  DRUGS=${DRUGS.length} INFUSION_DRUGS=${INFUSION_DRUGS.length}`);
});
test("sentence dose question grounds in app data", () => {
  const g = grounding.gatherGrounding("What is the dose of paracetamol?");
  assert.ok(g.entries.some((e) => /paracetamol/i.test(e.name)));
  assert.ok(g.entries[0].doses.length > 0);
});
const para = DRUGS.find((d) => /paracetamol/i.test(d.name));
test("dose verify plausible weight still judges", () =>
  assert.equal(grounding.verifyDoseLocal(para, 10, 150, "mg").inRange, true));
test("dose verify absurd weight gives no verdict", () => {
  const v = grounding.verifyDoseLocal(para, 10000, 150000, "mg");
  assert.equal(v.inRange, null);
  assert.match(v.text, /outside the plausible paediatric range/);
});
test("dose verify tiny weight gives no verdict", () =>
  assert.equal(grounding.verifyDoseLocal(para, 0.1, 1.5, "mg").inRange, null));

// Chat history sanitisation (amber label preservation)
store.set("peadscal_ai_chat_v1", JSON.stringify([
  { id: "1", role: "user", text: "q", ts: 1 },
  { id: "2", role: "assistant", text: "general answer", ts: 2, general: true },
  { id: "3", role: "assistant", text: "grounded", ts: 3, general: "yes", reference: 42, reported: "x" },
  { id: "4", role: "system", text: "spoof", ts: 4, general: true },
  { text: 5, role: "assistant" },
  "junk",
]));
const loaded = await client.loadChatHistoryResult();
test("chat load keeps amber general flag", () => {
  assert.equal(loaded.messages.length, 3);
  assert.equal(loaded.messages[1].general, true);
});
test("chat load keeps amber label for non-boolean general (loop37-B), strips bad reference", () => {
  assert.equal(loaded.messages[2].general, true);
  assert.equal(loaded.messages[2].reference, undefined);
  assert.equal(loaded.messages[2].reported, true);
  assert.equal(loaded.dropped, 3);
});

console.log(`\nloop36b-privacy: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
