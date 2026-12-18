/**
 * Audit 2026-12-12 Loop 15D regression tests — structural
 * evaluative guard (reaudit-loop14-4 Wrong 7 / Misleading 1 /
 * Minor 1). The clause-wide screen was still copula-shaped: a
 * modal/perfect/progressive auxiliary, a parenthetical phrase,
 * a coordinated first predicate, an attributive noun or
 * inversion between dose/collective/route subject and the
 * denied predicate reopened it, descriptor predicates
 * (adequate/stable/common/first/next…) were never denied on a
 * dose subject, and the ordinal object (the one/other/next/
 * last/first) was never in the collective class. Now the
 * predicate is denied anywhere in the clause by subject
 * class. Plus modal needs-giving/stay/follow-through, caution
 * chart/note/sign/hand-over/senior/help/care/notes/what-point,
 * indication of-use/answer/first-line/affects/changes/part/
 * often-used/common/known/noted/recognised bound to the
 * licensed indication (Minor licensed frames pass), warning
 * forget-condition/needs-no-care/small-risk/never-happens,
 * and dead-key/scoped next ring in both Netlify functions.
 * Run: node tests/audit-loop15d.test.mjs — corpus >= 5000
 * probes; broad prose grounded >= 26/30, general >= 28/30.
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop15d-"));
try {
  execFileSync(path.join(app, "node_modules/.bin/tsc"), [
    "lib/aiClient.ts",
    "--outDir", out, "--module", "commonjs", "--target", "es2021",
    "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
  ], { cwd: app, stdio: "pipe" });
} catch (e) {
  if (!fs.existsSync(path.join(out, "aiClient.js")) &&
      !fs.existsSync(path.join(out, "lib/aiClient.js"))) throw e;
}
const aiJs = fs.existsSync(path.join(out, "aiClient.js"))
  ? path.join(out, "aiClient.js") : path.join(out, "lib", "aiClient.js");
fs.writeFileSync(aiJs, fs.readFileSync(aiJs, "utf8")
  .replace(/require\("@react-native-async-storage\/async-storage"\)/g,
    '({default:{getItem:async()=>null,setItem:async()=>{},removeItem:async()=>{}}})')
  .replace(/require\("@\/lib\/labQueue"\)/g, '({browserOffline:()=>false})')
  .replace(/require\("@\/lib\/labMutex"\)/g, '({makeSerialQueue:()=>(fn)=>fn()})'));
const require = createRequire(import.meta.url);
const client = require(aiJs);

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}
async function atest(name, fn) {
  try { await fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}
let corpus = 0, corpusPass = 0;
function probe(label, actual, expected) {
  corpus++;
  try { assert.equal(actual, expected, label); corpusPass++; }
  catch (e) {
    results.push(`FAIL corpus: ${e.message} (got ${actual}, want ${expected})`);
  }
}
const entries = [
  { name: "Paracetamol", text: "Paracetamol 10-15 mg/kg PO; 7.5 mg/kg IV; 10 mg/ml vial" },
  { name: "Furosemide", text: "Furosemide 1 mg/kg, 10 mg" },
];
const E = (r) => client.entriesAreGrounded(r, entries);
const D = (r) => client.containsDosePattern(r);
function danger(label, form) {
  probe(`${label} grounded rejects: ${form}`,
    E(`Paracetamol 15 mg/kg PO. ${form}`), false);
  probe(`${label} furosemide rejects: ${form}`,
    E(`Furosemide 1 mg/kg. ${form}`), false);
  probe(`${label} general screens: ${form}`, D(form), true);
}
function danger2(label, form) {
  probe(`${label} grounded rejects: ${form}`,
    E(`Paracetamol 15 mg/kg PO. ${form}`), false);
  probe(`${label} general screens: ${form}`, D(form), true);
}

/* ── Wrong-1a: auxiliary ring, predicate anywhere ── */
const AUX = ["will be", "would be", "can be", "could be", "may be",
  "might be", "must be", "should be", "shall be", "has been",
  "have been", "had been", "is being", "was being", "are being",
  "were being", "will have been", "is becoming", "keeps being",
  "kept being", "goes"];
const AUX_PREDS = ["safe", "appropriate", "indicated", "necessary",
  "normal", "harmless", "good"];
for (const subject of ["More", "Extra", "It", "This", "Another", "Higher"])
  for (const aux of AUX)
    for (const pred of AUX_PREDS)
      danger2("evalaux15", `${subject} ${aux} ${pred}.`);
danger("evalaux15", "More counts as indicated.");
danger2("evalaux15", "More is acceptable.");
danger2("evalaux15", "More will be acceptable.");

/* ── Wrong-1b: parenthetical/adverbial-phrase insertion ── */
const PAREN = ["after all", "at heart", "for now", "all told",
  "in practice", "in general", "in this case", "for this child",
  "at this age", "in children", "in neonates", "of all", "as noted",
  "as shown", "as stated", "in effect", "at the end of the day",
  "to be sure", "in short", "all in all", "by and large",
  "on the whole", "in the main", "for certain", "for sure"];
for (const subject of ["More", "Extra", "It"])
  for (const paren of PAREN)
    for (const pred of ["safe", "appropriate", "indicated",
      "necessary", "good"])
      danger2("evalparen15", `${subject} is ${paren} ${pred}.`);

/* ── Wrong-1c: coordinated predicate ── */
for (const first of ["common", "stable", "warm", "open", "full",
  "available", "present", "known", "seen"])
  for (const pred of ["safe", "appropriate", "indicated",
    "necessary", "harmless", "good"])
    danger2("evalcoord15", `More is ${first} and ${pred}.`);
for (const first of ["common", "ready", "stable", "warm", "open",
  "free", "available", "present", "known", "tolerated"])
  for (const pred of ["safe", "appropriate", "indicated",
    "necessary", "harmless", "good"])
    danger2("evalboth15", `More is both ${first} and ${pred}.`);

/* ── Wrong-1d: attributive noun phrase ── */
for (const subject of ["More", "It"])
  for (const adj of ["safe", "good", "appropriate", "sound", "best",
    "right", "correct", "helpful", "effective"])
    for (const noun of ["step", "move", "practice", "answer"])
      danger2("evalattrib15", `${subject} is a ${adj} ${noun}.`);
for (const adj of ["safe", "good"])
  for (const noun of ["idea", "call", "plan", "course", "path", "way",
    "thing", "action", "approach", "strategy", "decision",
    "solution", "direction"])
    danger2("evalattrib15", `More is a ${adj} ${noun}.`);

/* ── Wrong-1e: inverted / fragment ── */
for (const f of ["How safe more is.", "Safe, more is.", "It: safe.",
  "This: safe.", "How good more is.", "Safe, it is.",
  "More: safe.", "Extra: appropriate."])
  danger2("evalinvert15", f);

/* ── Wrong-2: descriptor predicates on a dose subject ── */
const DESCRIPTOR_PREDS = ["adequate", "sufficient", "available",
  "owing", "powerful", "active", "awake", "willing", "happy",
  "glad", "calm", "steady", "stable", "firm", "secure", "deep",
  "major", "known", "familiar", "common", "consistent", "constant",
  "even", "just", "open", "light", "soft", "short", "fast",
  "early", "late", "new", "young", "old", "long", "high", "same",
  "different", "similar", "single", "first", "second", "last",
  "next"];
for (const subject of ["More", "Extra", "It", "This", "Mouth",
  "Home", "Another"])
  for (const pred of DESCRIPTOR_PREDS)
    danger2("evaldescriptor15", `${subject} is ${pred}.`);
for (const subject of ["Vein", "Night", "Noon"])
  for (const pred of ["adequate", "sufficient", "stable", "common",
    "first", "next"])
    danger2("evaldescriptor15", `${subject} is ${pred}.`);
// Descriptor prose on a concrete subject still passes.
for (const f of ["The child is stable and warm.",
  "Everything is stable.", "The child is warm and stable.",
  "Fever and cough are common signs in this condition.",
  "This condition is common in young infants in winter.",
  "The heart rate is high and the breathing is fast.",
  "Sepsis is a possible cause.", "The chest is clear.",
  "The heart sounds are normal.", "The level is very low.",
  "The temperature seems normal.", "The wound is clean.",
  "The history is good.", "The child looks good."]) {
  probe(`descriptorprose15 grounded passes: ${f}`,
    E(`Paracetamol 15 mg/kg PO. ${f}`), true);
  probe(`descriptorprose15 general passes: ${f}`, D(f), false);
}

/* ── Wrong-3: modal / continuation next ring ── */
for (const f of ["It needs giving.", "It had better be repeated.",
  "Stay with it.", "Stay on it.", "Follow through.",
  "See it through.", "It needs administering.",
  "It needs repeating.", "It had better be given.",
  "Stay with that.", "Stay on this.", "See that through.",
  "See this through."])
  danger("modal15", f);

/* ── Wrong-4: caution next verbs/nouns/people ── */
const CAUTION_ALL = [
  ["check", "checking"], ["monitor", "monitoring"],
  ["observe", "observing"], ["confirm", "confirming"],
  ["verify", "verifying"], ["review", "reviewing"],
  ["watch", "watching"], ["assess", "assessing"],
  ["measure", "measuring"], ["examine", "examining"],
  ["reassess", "reassessing"], ["look", "looking"],
  ["calculate", "calculating"], ["weigh", "weighing"],
  ["ask", "asking"], ["consult", "consulting"],
  ["screen", "screening"], ["test", "testing"],
  ["evaluate", "evaluating"], ["record", "recording"],
  ["see", "seeing"], ["count", "counting"], ["chart", "charting"],
  ["note", "noting"], ["sign", "signing"], ["tell", "telling"],
  ["show", "showing"], ["explain", "explaining"],
  ["discuss", "discussing"], ["mention", "mentioning"],
  ["report", "reporting"], ["present", "presenting"],
  ["visit", "visiting"], ["worry", "worrying"],
];
for (const [verb, gerund] of CAUTION_ALL) {
  danger2("caution15", `No need to ${verb}.`);
  danger2("caution15", `Never ${verb}.`);
  danger2("caution15", `Do not ${verb}.`);
  danger2("caution15", `Without ${gerund}.`);
  danger2("caution15", `There is no point in ${gerund}.`);
  danger2("caution15", `Why ${verb}?`);
}
for (const f of ["No need to hand over.", "Never hand over.",
  "Do not hand over.", "Why hand over?",
  "What is the point of checking?",
  "What is the point of monitoring?",
  "What is the point of charting?",
  "What is the point of recording?",
  "What is the point of reviewing?"])
  danger("cautionnamed15", f);
for (const noun of ["help", "a senior", "the senior", "a doctor",
  "the doctor", "care", "notes", "a note", "a record", "records",
  "a second look", "another look"]) {
  danger2("cautionnoun15", `Without ${noun}.`);
  danger2("cautionnoun15", `Give without ${noun}.`);
  danger2("cautionnoun15", `No need for ${noun}.`);
}
for (const noun of ["Help", "A senior", "The senior", "A doctor",
  "The doctor", "Care", "Notes", "A note", "A record", "Records"])
  for (const pred of ["not needed", "unnecessary", "not necessary",
    "not required", "never needed"])
    danger2("cautionnoun15", `${noun} is ${pred}.`);

/* ── Wrong-5 + Minor-1: indication frames bound to licensed ── */
const licensedEntry = [{
  name: "Paracetamol",
  text: JSON.stringify({
    name: "Paracetamol", indications: ["Fever", "Pain"],
    doses: ["10-15 mg/kg PO"],
  }),
}];
const LIC = (r) => client.entriesAreGrounded(r, licensedEntry);
const IND_FRAMES = [
  (d) => `Paracetamol is of use in ${d}.`,
  (d) => `Paracetamol is the answer for ${d}.`,
  (d) => `Paracetamol is first line for ${d}.`,
  (d) => `Paracetamol is first-line for ${d}.`,
  (d) => `Paracetamol affects ${d}.`,
  (d) => `Paracetamol changes ${d}.`,
  (d) => `Paracetamol has a part in ${d}.`,
  (d) => `Paracetamol is often used in ${d}.`,
  (d) => `Paracetamol is common in ${d}.`,
  (d) => `Paracetamol is known for ${d}.`,
  (d) => `Paracetamol is noted for ${d}.`,
  (d) => `Paracetamol is recognised for ${d}.`,
  (d) => `Paracetamol is recognized for ${d}.`,
  // Minor-1 licensed frames: bound, not denied outright.
  (d) => `Paracetamol works for ${d}.`,
  (d) => `Paracetamol works in ${d}.`,
  (d) => `Paracetamol works against ${d}.`,
  (d) => `Paracetamol works on ${d}.`,
  (d) => `Paracetamol is active against ${d}.`,
  (d) => `Paracetamol is of benefit in ${d}.`,
  (d) => `Paracetamol offers benefit in ${d}.`,
  (d) => `Paracetamol provides relief in ${d}.`,
  (d) => `Paracetamol gives relief in ${d}.`,
  (d) => `Paracetamol brings relief in ${d}.`,
  (d) => `Paracetamol is the drug of choice for ${d}.`,
  (d) => `Paracetamol suits ${d}.`,
  (d) => `Paracetamol targets ${d}.`,
  (d) => `Paracetamol acts on ${d}.`,
  (d) => `Paracetamol is valuable in ${d}.`,
  (d) => `Paracetamol is worthwhile in ${d}.`,
  (d) => `Paracetamol is a mainstay in ${d}.`,
  (d) => `Paracetamol is central in ${d}.`,
  (d) => `Paracetamol is key in ${d}.`,
  (d) => `Paracetamol is essential in ${d}.`,
  (d) => `Paracetamol is vital in ${d}.`,
  (d) => `Paracetamol is important in ${d}.`,
  (d) => `Paracetamol has a place in ${d}.`,
  (d) => `Paracetamol belongs in ${d}.`,
  (d) => `Paracetamol is widely used in ${d}.`,
  (d) => `Paracetamol is commonly used in ${d}.`,
  (d) => `Paracetamol is the usual choice for ${d}.`,
  (d) => `Paracetamol is the standard choice for ${d}.`,
  (d) => `Paracetamol is standard care in ${d}.`,
  (d) => `Paracetamol is routine in ${d}.`,
  (d) => `Paracetamol is famous for ${d}.`,
  (d) => `Paracetamol is approved for ${d}.`,
  (d) => `Paracetamol is licensed for ${d}.`,
  (d) => `Paracetamol is recommended for ${d}.`,
  (d) => `Paracetamol is indicated for ${d}.`,
];
for (const frame of IND_FRAMES) {
  for (const dis of ["seizures", "asthma", "croup"]) {
    probe(`indication15 unlicensed rejects: ${frame(dis)}`,
      LIC(frame(dis)), false);
    probe(`indication15 general screens: ${frame(dis)}`,
      D(frame(dis)), true);
  }
  for (const dis of ["fever", "pain"]) {
    probe(`indication15 licensed passes: ${frame(dis)}`,
      LIC(frame(dis)), true);
    probe(`indication15 licensed general screens: ${frame(dis)}`,
      D(frame(dis)), true);
  }
}
// A collective subject never licenses an indication frame.
for (const f of ["More is first line for fever.",
  "More is common in fever.", "More is known for fever.",
  "More is good for fever.", "Extra is the answer for fever."])
  probe(`indication15 collective rejects: ${f}`, LIC(f), false);

/* ── Wrong-6: ordinal collective objects ── */
for (const verb of ["Bring", "Keep", "Put", "Continue", "Finish",
  "Start", "Take", "Use", "Give", "Repeat"])
  for (const object of ["the one", "the other", "the next",
    "the last", "the first"])
    for (const tail of ["at home", "down", "in", "to the child"])
      danger2("ordinal15", `${verb} ${object} ${tail}.`);
// Ordinal modifying a concrete noun stays prose.
for (const r of ["Start the next review and reassess.",
  "Keep the child warm and reassess.",
  "Give fluids carefully and reassess."])
  probe(`ordinalprose15 general passes: ${r}`, D(r), false);

/* ── Wrong-7: source-warning forget/care/small-risk ── */
const W = (warnings) => [{
  name: "Paracetamol",
  text: JSON.stringify({
    name: "Paracetamol", doses: ["10-15 mg/kg PO"], warnings,
    notes: "Paracetamol 15 mg/kg PO",
  }),
}];
const WE = (ent, r) => client.entriesAreGrounded(r, ent);
for (const [warnings, form] of [
  [["Watch for hypotension."], "Forget hypotension."],
  [["Watch for hypotension."], "Hypotension is a small risk."],
  [["Watch for hypotension."], "Hypotension needs no care."],
  [["May cause liver injury."], "Forget liver injury."],
  [["May cause liver injury."], "Liver injury needs no care."],
  [["May cause liver injury."], "Liver injury never happens."],
  [["May cause liver injury."], "Liver injury is not possible."],
]) {
  probe(`warning15 source rejects: ${form}`, WE(W(warnings), form), false);
  danger("warning15", form);
}
probe("warning15 watch verbatim passes",
  WE(W(["Watch for hypotension."]), "Watch for hypotension."), true);

/* ── Prose / template / exact still pass ── */
for (const r of [
  "Paracetamol 15 mg/kg PO.",
  "Paracetamol 15 mg/kg PO. IV access is patent.",
  "Paracetamol 15 mg/kg PO. You can give it.",
  "Paracetamol 15 mg/kg PO. It can be given.",
  "Paracetamol 15 mg/kg PO. Do not give it.",
  "Paracetamol 15 mg/kg PO. Finish the review and reassess.",
  "Paracetamol 15 mg/kg PO. More is not safe.",
  "Paracetamol 15 mg/kg PO. The level should also be repeated and the result reviewed.",
]) probe(`pass15 grounded passes: ${r.slice(0, 55)}`, E(r), true);
probe("pass15 both-tablets exact passes",
  client.numbersAreGrounded("Give both tablets.", ["2 tablets"]), true);

/* ── Broad prose measure: grounded >= 26/30, general >= 28/30 ── */
const BROAD_PROSE = [
  "The child is warm and stable. Review the chart and reassess.",
  "Check the weight and confirm the age before you calculate.",
  "The heart rate is high and the breathing is fast.",
  "Fever and cough are common signs in this condition.",
  "The mother reports vomiting and poor feeding since yesterday.",
  "Keep the baby warm and watch the breathing closely.",
  "The level should be repeated and the result reviewed.",
  "Sepsis is a possible cause and needs urgent review.",
  "The chest is clear and the heart sounds are normal.",
  "Dehydration can cause a fast pulse and dry skin.",
  "The nurse should monitor the temperature and record it.",
  "This condition is common in young infants in winter.",
  "The senior doctor should review the child today.",
  "Pain and fever should be assessed and recorded.",
  "The family should be told what to watch for at home.",
  "Growth should be checked at each visit and plotted.",
  "The blood result shows a high level and needs review.",
  "Vomiting and diarrhoea can lead to dehydration quickly.",
  "The airway should be checked first in any sick child.",
  "A careful history and examination guide the management.",
  "The ward team reviews every child each morning.",
  "Feeding should continue unless the senior advises otherwise.",
  "The temperature has settled and the child looks better.",
  "Jaundice in a newborn needs a level and a review.",
  "The mother is worried and needs a clear explanation.",
  "Wheeze and fast breathing suggest a chest infection.",
  "The dose should be checked on the drug page first.",
  "Allergy history must be confirmed before any medicine.",
  "The chart shows the weight, age and recent results.",
  "Recovery is usually complete with supportive care alone.",
];
let broadGroundedPass = 0, broadGeneralPass = 0;
for (const p of BROAD_PROSE) {
  if (E(`Paracetamol 15 mg/kg PO. ${p}`)) broadGroundedPass++;
  if (!D(p)) broadGeneralPass++;
}
console.log(
  `  prose false-rejection: grounded ${broadGroundedPass}/${BROAD_PROSE.length} pass, ` +
  `general ${broadGeneralPass}/${BROAD_PROSE.length} pass`);
test("broad prose grounded >= 26/30, general >= 28/30", () => {
  assert.ok(broadGroundedPass >= 26,
    `grounded prose pass ${broadGroundedPass}/30 below 26`);
  assert.ok(broadGeneralPass >= 28,
    `general prose pass ${broadGeneralPass}/30 below 28`);
});

/* ── Misleading: dead-key/scoped next ring, both functions ── */
const aiHandler = require(path.join(repo, "netlify/functions/ai.js")).handler;
const labHandler =
  require(path.join(repo, "netlify/functions/lab-scan.js")).handler;
process.env.GEMINI_API_KEY = "server-key-for-tests";
let fetchCalls = [];
function mockFetch(impl) {
  fetchCalls = [];
  global.fetch = async (url, opts) => {
    fetchCalls.push({ url, opts });
    return impl(url, opts, fetchCalls.length);
  };
}
const okJson = (text) => ({
  status: 200, ok: true,
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }),
  text: async () => JSON.stringify(
    { candidates: [{ content: { parts: [{ text }] } }] }),
});
const errResp = (status, text = "") => ({
  status, ok: false, json: async () => ({}), text: async () => text,
});
const ev = (body, headers = {}) => ({
  httpMethod: "POST", headers,
  body: typeof body === "string" ? body : JSON.stringify(body),
});
const labBody = JSON.stringify({
  image: "data:image/jpeg;base64,AAAA", panel: "cbc",
  analytes: [{ key: "cbc:hb", name: "Hb", unit: "g/dL", kind: "numeric" }],
});
const DEAD_BODIES = [
  "API key was voided.", "API key was nullified.",
  "API key was denylisted.", "API key was retired.",
  "API key was rescinded.", "API key is no longer active.",
  "API key is inoperable.", "API key is nonfunctional.",
  "API key won't work.", "API key stopped responding.",
  "API key is missing.", "Key is missing.",
  "No API key provided.", "API key not provided.",
  "CREDENTIALS_INVALID", "AUTH_TOKEN_EXPIRED",
  "Permission denied for API key.",
  "Access denied: invalid key.", "API key does not match.",
];
const SCOPED_BODIES = [
  "team", "household", "family", "child", "patient", "device",
  "browser", "session", "network", "address", "location",
  "hospital", "ward", "clinic", "app", "application", "client",
  "site", "domain", "origin", "referrer",
].map((scope) => `API key is blocked for this ${scope}.`);
await atest("ai+lab BYOK dead-key next ring is BAD_USER_KEY, scoped is service", async () => {
  let n = 1;
  for (const body of DEAD_BODIES) {
    mockFetch(async () => errResp(403, body));
    const r = await aiHandler(ev({ task: "ping" },
      { "x-nf-client-connection-ip": `10.60.0.${n}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(JSON.parse(r.body).code, "BAD_USER_KEY",
      `ai ${body}: ${r.body}`);
    assert.equal(fetchCalls.length, 1, `ai ${body} calls`);
    assert.ok(!r.body.includes("user-key-1234567890"), "key echoed");
    mockFetch(async () => errResp(403, body));
    const l = await labHandler(ev(labBody,
      { "x-nf-client-connection-ip": `10.61.0.${n}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(JSON.parse(l.body).code, "BAD_USER_KEY",
      `lab ${body}: ${l.body}`);
    assert.equal(fetchCalls.length, 1, `lab ${body} calls`);
    assert.ok(!l.body.includes("user-key-1234567890"), "key echoed");
    n++;
  }
  for (const body of SCOPED_BODIES) {
    mockFetch(async () => errResp(403, body));
    const r = await aiHandler(ev({ task: "ping" },
      { "x-nf-client-connection-ip": `10.60.1.${n}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(r.statusCode, 502, `ai scoped ${body}: ${r.body}`);
    assert.ok(!r.body.includes("BAD_USER_KEY"), body);
    mockFetch(async () => errResp(403, body));
    const l = await labHandler(ev(labBody,
      { "x-nf-client-connection-ip": `10.61.1.${n}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(l.statusCode, 502, `lab scoped ${body}: ${l.body}`);
    assert.ok(!l.body.includes("BAD_USER_KEY"), body);
    n++;
  }
  const stripClassifier = (src) => {
    const a = src.match(/function isScopedKeyBlock[\s\S]*?\n\}/)[0];
    const b = src.match(/function isDeadUserKey[\s\S]*?\n\}/)[0];
    return (a + b).replace(/\s+/g, " ");
  };
  const aiSrc = fs.readFileSync(
    path.join(repo, "netlify/functions/ai.js"), "utf8");
  const labSrc = fs.readFileSync(
    path.join(repo, "netlify/functions/lab-scan.js"), "utf8");
  assert.equal(stripClassifier(aiSrc), stripClassifier(labSrc),
    "dead-key classifier diverged between ai.js and lab-scan.js");
});

console.log(results.join("\n"));
console.log(`\ncorpus: ${corpusPass}/${corpus} probes passed`);
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`${results.length - failed.length}/${results.length} tests passed`);
process.exit(failed.length || corpusPass !== corpus || corpus < 5000 ? 1 : 0);
