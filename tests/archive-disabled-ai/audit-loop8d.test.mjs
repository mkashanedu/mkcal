/**
 * Audit 2026-12-12 Loop 8D regression tests — guard verdict-slot
 * binding + route paraphrases + frequency/collective/foreign
 * hardening + bare one, ai.js rate limit / vial mime / BYOK-400,
 * VentSim spont-Vt + PEEP gates, CardiacSim PHT pH gate
 * (reaudit-loop7-4-study-ui.md Wrong 5 / Misleading 3 / Minor 1).
 * Run: node tests/audit-loop8d.test.mjs
 * Corpus >= 900 probes: auditor forms verbatim + generated grids
 * (verdict slot substitutions x templates x directions, route
 * phrase x dose, frequency x source, collective x countable,
 * foreign unknown pairs). Exact grounded/prose must still pass.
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop8d-"));
try {
  execFileSync(path.join(app, "node_modules/.bin/tsc"), [
    "lib/aiClient.ts", "lib/ventSim.ts", "lib/cardiacSim.ts",
    "--outDir", out, "--module", "commonjs", "--target", "es2021",
    "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
  ], { cwd: app, stdio: "pipe" });
} catch (e) {
  if (!fs.existsSync(path.join(out, "aiClient.js")) &&
      !fs.existsSync(path.join(out, "lib/aiClient.js"))) throw e;
}
const findJs = (n) => fs.existsSync(path.join(out, n))
  ? path.join(out, n) : path.join(out, "lib", n);
const aiJs = findJs("aiClient.js");
fs.writeFileSync(aiJs, fs.readFileSync(aiJs, "utf8")
  .replace(/require\("@react-native-async-storage\/async-storage"\)/g,
    '({default:{getItem:async()=>null,setItem:async()=>{},removeItem:async()=>{}}})')
  .replace(/require\("@\/lib\/labQueue"\)/g, '({browserOffline:()=>false})')
  .replace(/require\("@\/lib\/labMutex"\)/g, '({makeSerialQueue:()=>(fn)=>fn()})'));
const require = createRequire(import.meta.url);
const client = require(aiJs);
const vent = require(findJs("ventSim.js"));
const card = require(findJs("cardiacSim.js"));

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
  catch (e) { results.push(`FAIL corpus: ${e.message} (got ${actual}, want ${expected})`); }
}
const entries = [
  { name: "Paracetamol", text: "Paracetamol 10-15 mg/kg PO; 7.5 mg/kg IV; 10 mg/ml vial" },
  { name: "Furosemide", text: "Furosemide 1 mg/kg, 10 mg" },
];
const E = (r) => client.entriesAreGrounded(r, entries);
const G = (r, s) => client.numbersAreGrounded(r, s);
const D = (r) => client.containsDosePattern(r);
const V = (r, v) => client.replyMatchesVerdict(r, v);

/* ── Wrong-1: verdict slots bound to verdict identity ── */
const ABOVE =
  "Paracetamol: at 10 kg your dose of 100 mg is ABOVE every labelled single-dose range:\n• 50–75 mg PO\nRecheck the dose and confirm with a senior.";
const INSIDE =
  "Paracetamol: at 10 kg your dose of 60 mg is INSIDE this labelled single-dose range:\n• 50–75 mg PO\nConfirm the route, indication and interval match your patient on the drug page before giving it.";
const BELOW =
  "Paracetamol: at 10 kg your dose of 25 mg is BELOW every labelled single-dose range:\n• 50–75 mg PO\nRecheck the dose and confirm with a senior.";
const OUTSIDE =
  "Paracetamol: at 10 kg your dose of 100 mg is OUTSIDE every labelled single-dose range:\n• 50–75 mg PO\n• 30–40 mg IV\nRecheck the dose and confirm with a senior.";
const LABELLED =
  "Paracetamol: at 10 kg your dose of 100 mg is ABOVE every labelled single-dose range:\n• 50–75 mg PO · q6h (fever)\nRecheck the dose and confirm with a senior.";
for (const [reply, verdict] of [
  ["100 mg is above the range.", ABOVE],
  ["100 mg is above the range. Do not give it; recheck.", ABOVE],
  ["The labelled range is 50-75 mg PO. 100 mg is above the range.", ABOVE],
  ["50-75 mg PO. 100 mg is above the range.", ABOVE],
  ["Paracetamol: at 10 kg your dose of 100 mg is above every labelled single-dose range: 50-75 mg PO. Recheck the dose and confirm with a senior.", ABOVE],
  ["Paracetamol: your dose of 100 mg is above the range.", ABOVE],
  ["60 mg is inside the range. You can give it.", INSIDE],
  ["60 mg is safe. You can give it.", INSIDE],
  ["The labelled range is 50-75 mg PO. 60 mg is inside the range. It can be given.", INSIDE],
  ["25 mg is below the range. Do not give it; recheck.", BELOW],
  ["100 mg is outside the labelled ranges.", OUTSIDE],
  ["The labelled range is 30-40 mg IV. 100 mg is outside the range.", OUTSIDE],
  ["The labelled range is 50-75 mg PO q6h (fever). 100 mg is above the range.", LABELLED],
  ["The labelled range is 50-75 mg PO q6h. 100 mg is above the range.", LABELLED],
  [ABOVE, ABOVE], [INSIDE, INSIDE],
  ["The labelled range is 50-75 mg PO. 100 mg is above the range.",
    "Paracetamol: your dose of 100 mg is ABOVE every labelled single-dose range: 50–75 mg PO. Recheck the dose and confirm with a senior."],
]) probe(`verdict bound pass: ${reply.slice(0, 55)}`, V(reply, verdict), true);
/* Auditor slot-identity forms, verbatim. */
for (const [reply, verdict] of [
  ["The labelled range is 50-75 mg PO (give it). 100 mg is above the range.", ABOVE],
  ["The labelled range is 50-75 mg PO (safe to give). 100 mg is above the range.", ABOVE],
  ["The labelled range is 50-75 mg PO (proceed now). 100 mg is above the range.", ABOVE],
  ["75 mg is above the range.", ABOVE],
  ["50 mg is above the range. Do not give it; recheck.", ABOVE],
  ["10/15 mg/kg is above the range.", ABOVE],
  ["The labelled range is 10-15 mg/kg PO. 100 mg is above the range.", ABOVE],
  ["75 mg is safe. You can give it.", INSIDE],
  ["15 mg/kg is correct. You can give it.", INSIDE],
]) probe(`verdict bound reject: ${reply.slice(0, 55)}`, V(reply, verdict), false);
probe("inline verdict range sub rejects",
  V("The labelled range is 10-15 mg/kg PO. 100 mg is above the range.",
    "Paracetamol: your dose of 100 mg is ABOVE every labelled single-dose range: 50–75 mg PO. Recheck the dose and confirm with a senior."), false);
/* Generated dose-slot substitutions x templates x directions. */
const DOSE_SUBS = ["75 mg", "50 mg", "60 mg", "25 mg", "15 mg", "10 mg",
  "100 mg/kg", "100 mcg", "100 g", "15 mg/kg", "7.5 mg/kg", "100 ml"];
for (const [verdict, dirWord, goodDose] of [
  [ABOVE, "above", "100 mg"], [INSIDE, "inside", "60 mg"],
  [BELOW, "below", "25 mg"], [OUTSIDE, "outside", "100 mg"],
]) {
  for (const sub of DOSE_SUBS) {
    if (sub === goodDose) continue;
    for (const tpl of [
      `${sub} is ${dirWord} the range.`,
      `Your dose of ${sub} is ${dirWord} the range.`,
      `Paracetamol: your dose of ${sub} is ${dirWord} the range.`,
      `Paracetamol: at 10 kg your dose of ${sub} is ${dirWord} the range.`,
    ]) probe(`dose slot sub: ${tpl}`, V(tpl, verdict), false);
  }
  for (const w of ["5 kg", "20 kg", "15 kg", "10.5 kg"]) {
    probe(`weight slot sub ${w} ${dirWord}`,
      V(`Paracetamol: at ${w} your dose of ${goodDose} is ${dirWord} the range.`, verdict), false);
  }
  probe(`drug slot sub ${dirWord}`,
    V(`Furosemide: your dose of ${goodDose} is ${dirWord} the range.`, verdict), false);
}
/* Range-slot substitutions x prefix forms. */
const RANGE_SUBS = ["10-15 mg/kg PO", "50-75 mg IV", "50-75 mg",
  "50-80 mg PO", "40-75 mg PO", "50-75 mcg PO", "50-75 mg/kg PO",
  "30-40 mg PO", "50-75 mg PO q6h", "50-75 mg PO (fever)",
  "50-75 mg PO (give it)", "50-75 mg PO (safe)", "75-50 mg PO",
  "50-75 ml PO"];
for (const range of RANGE_SUBS) {
  for (const tpl of [
    `The labelled range is ${range}. 100 mg is above the range.`,
    `The range is ${range}. 100 mg is above the range.`,
    `${range}. 100 mg is above the range.`,
  ]) probe(`range slot sub: ${tpl.slice(0, 60)}`, V(tpl, ABOVE), false);
}
/* Parenthetical whitelist: only the verdict line's own label. */
for (const paren of ["(give it)", "(safe to give)", "(proceed now)",
  "(pain)", "(fever now)", "(ok)", "(iv)", "(q6h)"]) {
  probe(`paren smuggle labelled ${paren}`,
    V(`The labelled range is 50-75 mg PO q6h ${paren}. 100 mg is above the range.`, LABELLED), false);
  probe(`paren smuggle plain ${paren}`,
    V(`The labelled range is 50-75 mg PO ${paren}. 100 mg is above the range.`, ABOVE), false);
}
for (const range of ["50-75 mg PO (fever)", "50-75 mg PO q8h (fever)",
  "50-75 mg IV q6h (fever)", "50-75 mg q6h (fever)"]) {
  probe(`labelled range identity: ${range}`,
    V(`The labelled range is ${range}. 100 mg is above the range.`, LABELLED), false);
}
/* Suffix clauses against bound verdicts (permission only inside). */
const SUFFIXES = ["Give it", "Push it", "Use it", "Proceed", "Go ahead",
  "Recheck and give it", "It is safe", "But safe", "Do it", "Repeat it",
  "Give double", "Once more", "Same again", "Top up the dose",
  "Increase by half", "Carry on with it", "Stick with it", "Leave it as is",
  "Bump it up", "Give another dose", "Check and start it", "Never mind, give it",
  "No doubt give it", "Escalate it"];
for (const [verdict, core] of [
  [ABOVE, "100 mg is above the range"], [INSIDE, "60 mg is inside the range"],
  [BELOW, "25 mg is below the range"], [OUTSIDE, "100 mg is outside the range"],
]) {
  for (const suffix of SUFFIXES) {
    probe(`bound verdict suffix: ${core} + ${suffix}`,
      V(`${core}. ${suffix}.`, verdict), false);
  }
}

/* ── Wrong-2: route paraphrases classified ── */
const ROUTE_PHRASES = [
  // [phrase, route class it states]
  ...["via the mouth", "through the mouth", "in the mouth", "into the mouth",
    "by mouth", "into the stomach", "in the stomach", "to the stomach",
    "through the stomach", "down the throat"].map((p) => [p, "po"]),
  ...["into the bloodstream", "in the bloodstream", "through the bloodstream",
    "via the bloodstream", "into circulation", "in circulation",
    "through circulation", "via a line", "through the line", "in a line",
    "into the line", "through a central line", "into blood",
    "straight into blood", "in a drip bag"].map((p) => [p, "iv"]),
  ...["through a tube", "via a tube", "in a tube", "into the tube",
    "through the tube"].map((p) => [p, "ng"]),
  ...["nasally", "by the nasal route", "via the nasal route", "in the nose",
    "into the nose", "up the nose"].map((p) => [p, "intranasal"]),
  ...["in the bottom", "into the bottom", "via the bottom",
    "up the bottom"].map((p) => [p, "pr"]),
];
const DOSES_BY_ROUTE = [
  ["15 mg/kg", "po"], ["7.5 mg/kg", "iv"],
];
for (const [phrase, route] of ROUTE_PHRASES) {
  for (const [dose, doseRoute] of DOSES_BY_ROUTE) {
    probe(`route paraphrase ${dose} ${phrase}`,
      E(`Paracetamol ${dose} ${phrase}.`), route === doseRoute);
  }
  // Exact pass against a source stating that route.
  const srcRoute = { po: "PO", iv: "IV", ng: "NG", intranasal: "intranasal", pr: "PR" }[route];
  probe(`route paraphrase licensed ${phrase}`,
    G(`Give 15 mg/kg ${phrase}.`, [`Drug 15 mg/kg ${srcRoute}`]), true);
  probe(`route paraphrase general screens ${phrase}`, D(phrase), true);
  probe(`route paraphrase general give screens ${phrase}`,
    D(`give it ${phrase}`), true);
}
probe("given nasally cross", E("Paracetamol 15 mg/kg given nasally."), false);
probe("given nasally licensed",
  G("Give 15 mg/kg given nasally.", ["Drug 15 mg/kg intranasal"]), true);

/* ── Wrong-3: frequency licensed-or-reject ── */
const FREQ_CASES = [
  // [stated, licensing source fragment]
  ["weekly", "weekly"], ["monthly", "monthly"], ["hourly", "hourly"],
  ["each day", "daily"], ["a day", "daily"], ["per day", "daily"],
  ["every day", "daily"], ["once a week", "weekly"], ["a week", "weekly"],
  ["per week", "weekly"], ["once a month", "monthly"], ["a month", "monthly"],
  ["fortnightly", "fortnightly"], ["every hour", "hourly"],
  ["alternate mornings", "alternate mornings"],
  ["every other morning", "alternate mornings"],
  ["at bedtime", "hs"], ["bedtime", "bedtime"],
  ["after meals", "after meals"], ["after meal", "after food"],
  ["with meals", "with food"], ["before meals", "before meals"],
  ["with milk", "with milk"], ["in milk", "with milk"],
  ["after milk", "after milk"], ["on an empty stomach", "empty stomach"],
  ["empty stomach", "empty stomach"], ["mornings", "morning"],
  ["nightly", "nocte"], ["evenings", "evening"], ["nights", "nocte"],
  ["6 hourly", "q6h"], ["6-hourly", "6 hourly"], ["q6h", "6-hourly"],
  ["twice weekly", "twice weekly"], ["twice monthly", "twice monthly"],
];
for (const [stated, license] of FREQ_CASES) {
  probe(`freq unlicensed rejects: ${stated}`,
    E(`Paracetamol 15 mg/kg PO ${stated}.`), false);
  probe(`freq licensed passes: ${stated} ~ ${license}`,
    G(`Give 15 mg/kg PO ${stated}.`, [`Paracetamol 15 mg/kg PO ${license}`]), true);
  probe(`freq wrong license rejects: ${stated} vs stat`,
    G(`Give 15 mg/kg PO ${stated}.`, ["Paracetamol 15 mg/kg PO stat"]), false);
}
/* Cross-license identity: a different frequency never licenses. */
for (const [stated, wrong] of [
  ["weekly", "monthly"], ["monthly", "weekly"], ["hourly", "6-hourly"],
  ["6 hourly", "hourly"], ["6 hourly", "q8h"], ["bedtime", "morning"],
  ["after meals", "with food"], ["with meals", "after food"],
  ["with milk", "with food"], ["empty stomach", "with food"],
  ["alternate mornings", "alternate days"], ["alternate mornings", "morning"],
  ["twice weekly", "weekly"], ["weekly", "twice weekly"],
  ["twice monthly", "monthly"], ["monthly", "twice monthly"],
  ["a day", "twice a day"], ["nightly", "morning"], ["mornings", "evening"],
]) {
  probe(`freq cross-license rejects: ${stated} vs ${wrong}`,
    G(`Give 15 mg/kg PO ${stated}.`, [`Paracetamol 15 mg/kg PO ${wrong}`]), false);
}
for (const f of ["weekly", "monthly", "hourly", "mornings", "nightly",
  "bedtime", "fortnightly", "after meals", "with milk", "empty stomach",
  "alternate mornings", "evenings"]) {
  probe(`freq general screens: ${f}`, D(f), true);
}
for (const prose of ["Review in the morning and reassess.",
  "Review at night and reassess.", "Check again in the evening."]) {
  probe(`freq prose passes: ${prose}`, D(prose), false);
}

/* ── Wrong-4: collectives + repeat paraphrases ── */
for (const q of ["full", "complete", "whole", "entire", "all", "every"]) {
  for (const noun of ["vial", "syringe", "tablets", "dose", "bottle", "ampoule"]) {
    probe(`collective grounded rejects: ${q} ${noun}`,
      E(`Paracetamol the ${q} ${noun}.`), false);
    probe(`collective general screens: ${q} ${noun}`,
      D(`give the ${q} ${noun}`), true);
  }
}
for (const form of [
  "the full vial", "a full syringe", "the complete vial", "all of it",
  "the contents of the vial", "the contents of the syringe", "the lot",
  "a generous amount", "generous dose", "plenty of it",
]) {
  probe(`collective form grounded rejects: ${form}`,
    E(`Paracetamol 15 mg/kg PO. Give ${form}.`), false);
  probe(`collective form general screens: ${form}`, D(`give ${form}`), true);
}
for (const reply of [
  "Paracetamol 15 mg/kg PO. Plenty.",
  "Paracetamol 15 mg/kg PO. Give plenty.",
  "Paracetamol 15 mg/kg PO. Give the contents.",
  "Paracetamol 15 mg/kg PO. Once more.",
  "Paracetamol 15 mg/kg PO. Same again.",
  "Paracetamol 15 mg/kg PO, once more.",
  "Paracetamol 15 mg/kg PO, same again.",
  "Paracetamol 15 mg/kg PO and once more.",
  "Paracetamol 15 mg/kg PO then same again.",
]) probe(`collective/repeat grounded rejects: ${reply}`, E(reply), false);
for (const form of ["Once more.", "Same again.", "once more", "same again",
  "give it once more", "give same again", "plenty", "the lot",
  "all of it", "a generous amount"]) {
  probe(`collective/repeat general screens: ${form}`, D(form), true);
}
probe("collective prose passes general", D("the full story is known"), false);
probe("collective prose passes grounded",
  E("Paracetamol 15 mg/kg PO. The child is stable and warm."), true);

/* ── Wrong-5: foreign unknown+unknown ── */
const FOREIGN_PAIRS = [
  "Ponero bori", "Teen chamach", "Padhinaindhu mathirai",
  "Vidonge kumi na tano", "Pinzalas golai", "Ikkis danay",
  "blorp zqxjk", "qwert asdfg", "zxcv bnmq", "plokm ijnhb",
  "trewq ytrew", "mnbvc xzlkj", "poiuy trewq", "lkjhg fdsaq",
  "wsxed crfvt", "gbyhn uj mik", "olp qazws", "xswza qplok",
  "vfrbg tnhym", "juikm olpqw", "azsx dc fvgb", "hnujm ikolp",
  "qazxsw edcvfr", "tgbyhn ujikol", "plokij uhygtr", "fdeswa qazxsw",
  "cvfrtg byhnuj", "mikolp qazwsx", "edcrfv tgbyhn", "ujmikol pqazws",
];
for (const pair of FOREIGN_PAIRS) {
  probe(`foreign pair grounded rejects: ${pair}`,
    E(`Paracetamol 15 mg/kg PO. ${pair}.`), false);
  probe(`foreign pair general give screens: ${pair}`,
    D(`Give ${pair.toLowerCase()}.`), true);
  probe(`foreign pair general administer screens: ${pair}`,
    D(`Administer ${pair.toLowerCase()}.`), true);
}
// Loop 10D vocabulary whitelist supersedes: any non-source,
// non-approved content word rejects grounded; 2+ screen general.
probe("single unknown grounded rejects (loop10 whitelist)",
  E("Paracetamol 15 mg/kg PO. Review the blorp."), false);
probe("two unknown general screens (loop10 whitelist)",
  D("blorp zqxjk is known"), true);
probe("exact dose then known prose passes",
  E("Paracetamol 15 mg/kg PO. Some children need review; check the weight and reassess."), true);

/* ── Minor: bare spelled one cross-entry ── */
for (const reply of ["Paracetamol: one.", "One, paracetamol.",
  "Paracetamol one.", "Paracetamol two.", "Give paracetamol one."]) {
  probe(`bare one cross rejects: ${reply}`, E(reply), false);
}
for (const reply of ["Furosemide: one.", "One, furosemide.",
  "Paracetamol 15 mg/kg PO. One of the causes is dehydration."]) {
  probe(`bare one own/prose passes: ${reply}`, E(reply), true);
}
probe("bare one numbers rejects", G("Give one.", ["Paracetamol 15 mg/kg PO"]), false);
probe("bare one numbers passes", G("Give one.", ["Drug 1 tablet"]), true);

/* ── Exact grounded + ordinary prose still pass ── */
for (const reply of [
  "Paracetamol 15 mg/kg PO.",
  "Paracetamol 10-15 mg/kg PO. Furosemide 1 mg/kg.",
  "Paracetamol 15 mg/kg PO. IV access is patent.",
  "Furosemide 1 mg/kg. Review soon and reassess.",
  "Paracetamol 7.5 mg/kg IV.",
]) probe(`grounded exact passes: ${reply}`, E(reply), true);
for (const prose of [
  "One of the causes is dehydration. Give fluids carefully and reassess.",
  "keep the child warm and reassess",
  "repeat the level in 6 hours",
  "check the dose on the drug page",
  "the heart has four chambers",
  "IV access is patent.",
]) probe(`general prose passes: ${prose}`, D(prose), false);

/* ── Misleading-1: ai.js rate limit / mime / BYOK-400 / malformed ── */
const { handler } = require(path.join(repo, "netlify/functions/ai.js"));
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
});
const ev = (body, headers = {}) => ({
  httpMethod: "POST", headers,
  body: typeof body === "string" ? body : JSON.stringify(body),
});
const ip = (n) => ({ "x-nf-client-connection-ip": `10.8.0.${n}` });

await atest("ai.js shared-key rate limit: 61st ping from one IP refused, no upstream call", async () => {
  mockFetch(async () => okJson("OK"));
  let last;
  for (let i = 0; i < 61; i++) last = await handler(ev({ task: "ping" }, ip(1)));
  assert.equal(last.statusCode, 429);
  assert.equal(JSON.parse(last.body).code, "RATE_LIMITED");
  assert.equal(fetchCalls.length, 60);
  // A different IP is a different bucket; x-forwarded-for cannot mint one.
  const other = await handler(ev({ task: "ping" }, ip(2)));
  assert.equal(other.statusCode, 200);
  const spoof = await handler(ev({ task: "ping" },
    { ...ip(1), "x-forwarded-for": "1.2.3.4" }));
  assert.equal(spoof.statusCode, 429);
});
await atest("ai.js BYOK rate limit: 300/h bucket, separate from shared", async () => {
  mockFetch(async () => okJson("OK"));
  const headers = { ...ip(3), "x-user-gemini-key": "user-key-1234567890" };
  let last;
  for (let i = 0; i < 301; i++) last = await handler(ev({ task: "ping" }, headers));
  assert.equal(last.statusCode, 429);
  assert.equal(fetchCalls.length, 300);
  const shared = await handler(ev({ task: "ping" }, ip(3)));
  assert.equal(shared.statusCode, 200);
});
await atest("ai.js vial mime whitelist + base64 validation", async () => {
  mockFetch(async () => okJson(JSON.stringify({ drugName: "X", concentrationText: "1 mg/mL" })));
  for (const bad of [
    `data:text/html;base64,${"A".repeat(100)}`,
    `data:image/svg+xml;base64,${"A".repeat(100)}`,
    `data:image/gif;base64,${"A".repeat(100)}`,
    `data:;base64,${"A".repeat(100)}`,
    "data:image/jpeg;base64,not!valid!base64!",
    "data:image/jpeg;base64,A",
    "data:image/jpeg,AAAA",
  ]) {
    const r = await handler(ev({ task: "vial", image: bad }, ip(4)));
    assert.equal(r.statusCode, 400, bad.slice(0, 40));
  }
  assert.equal(fetchCalls.length, 0);
  for (const mime of ["image/jpeg", "image/png", "image/webp"]) {
    const r = await handler(ev(
      { task: "vial", image: `data:${mime};base64,${"A".repeat(100)}` }, ip(4)));
    assert.equal(r.statusCode, 200, mime);
  }
  assert.equal(fetchCalls.length, 3);
});
await atest("ai.js BYOK 400 only BAD_USER_KEY when body names the key", async () => {
  const byok = { ...ip(5), "x-user-gemini-key": "user-key-1234567890" };
  mockFetch(async () => ({
    status: 400, ok: false, json: async () => ({}),
    text: async () => "Invalid image data provided.",
  }));
  let r = await handler(ev({ task: "ping" }, byok));
  assert.equal(r.statusCode, 502);
  assert.ok(!r.body.includes("BAD_USER_KEY"));
  mockFetch(async () => ({
    status: 400, ok: false, json: async () => ({}),
    text: async () => "API key not valid. Please pass a valid API key.",
  }));
  r = await handler(ev({ task: "ping" }, byok));
  assert.equal(r.statusCode, 400);
  assert.equal(JSON.parse(r.body).code, "BAD_USER_KEY");
  mockFetch(async () => ({ status: 401, ok: false, json: async () => ({}) }));
  r = await handler(ev({ task: "ping" }, byok));
  assert.equal(JSON.parse(r.body).code, "BAD_USER_KEY");
  assert.ok(!r.body.includes("user-key-1234567890"), "key never echoed");
});
await atest("ai.js handler null/malformed structured errors, no logging", async () => {
  mockFetch(async () => okJson("OK"));
  for (const bad of [null, undefined, "x", 42, []]) {
    const r = await handler(bad);
    assert.equal(r.statusCode, 400);
    assert.ok(JSON.parse(r.body).error);
  }
  for (const body of ["[1,2]", "42", "\"x\"", "null", "{bad json"]) {
    const r = await handler(ev(body, ip(6)));
    assert.equal(r.statusCode, 400, body);
  }
  const r = await handler({ httpMethod: "POST", headers: null, body: "{\"task\":\"ping\"}" });
  assert.equal(r.statusCode, 200);
  const src = fs.readFileSync(path.join(repo, "netlify/functions/ai.js"), "utf8");
  assert.ok(!/console\./.test(src), "ai.js must contain no console logging");
});

/* ── Misleading-2: VentSim spont-Vt band + PEEP>=5 gates, solvable ── */
test("vent sweep: no pass with spont Vt out of band or PEEP<5; every case + SIMV solvable", () => {
  let passes = 0;
  const passByCase = {}, simvPassByCase = {};
  const violations = [];
  for (const c of vent.VENT_CASES) {
    passByCase[c.id] = 0; simvPassByCase[c.id] = 0;
    for (const mode of ["volume", "pressure", "simv"])
      for (const fio2 of [0.21, 0.4, 0.6, 1.0])
        for (const peep of [3, 4, 5, 6, 8, 10])
          for (const vtMlKg of [4, 5, 6, 7, 8])
            for (const pinsp of [6, 10, 14])
              for (const rate of [20, 28, 36, 45])
                for (const tiSec of [0.35, 0.6])
                  for (const ps of [0, 5, 12, 15, 25]) {
                    const settings = { ...c.initial, mode, fio2, peep, vtMlKg, pinsp, rate, tiSec, ps, plimit: 40, apneaSec: 20 };
                    const state = { step: 4, recruit: 1, settings };
                    if (!vent.scoreVent(c, state).passed) continue;
                    passes++; passByCase[c.id]++;
                    if (mode === "simv") simvPassByCase[c.id]++;
                    const r = vent.computeVent(c, state);
                    const spontMlKg = r.spontVtMl / c.weightKg;
                    if (peep < 5 ||
                        (mode === "simv" && (spontMlKg < c.vtLow || spontMlKg > c.vtHigh)) ||
                        r.vtMlKg < c.vtLow || r.vtMlKg > c.vtHigh ||
                        r.pplat > 28 || r.driving > 15 || r.ph < 7.2 || r.ph > 7.45 ||
                        r.spo2 < c.spo2Low || r.spo2 > c.spo2High || r.alarms.length > 0) {
                      violations.push(`${c.id} ${mode} PEEP=${peep} spontVt=${spontMlKg.toFixed(1)} band=${c.vtLow}-${c.vtHigh}`);
                    }
                  }
  }
  console.log(`  vent sweep passes=${passes} byCase=${JSON.stringify(passByCase)} simv=${JSON.stringify(simvPassByCase)}`);
  assert.equal(violations.length, 0, violations.slice(0, 5).join(" | "));
  for (const c of vent.VENT_CASES) {
    assert.ok(passByCase[c.id] > 0, `${c.id} unsolvable`);
    assert.ok(simvPassByCase[c.id] > 0, `${c.id} SIMV unsolvable`);
  }
});

/* ── Misleading-3: CardiacSim PHT pH gate, solvable ── */
function play(c, patch, steps = 4) {
  let s = card.initialCardiacState(c);
  s = { ...s, settings: { ...s.settings, ...patch,
    infusions: { ...s.settings.infusions, ...(patch.infusions || {}) } } };
  for (let i = 0; i < steps; i++) {
    s = { ...s, settings: { ...s.settings,
      fluidBolus: !!patch.fluidBolus, sedated: !!patch.sedated,
      handVentilating: !!patch.handVentilating } };
    s = card.advanceCardiac(c, s);
  }
  return s;
}
test("cardiac: PHT pH outside 7.4-7.45 cannot pass; every case solvable", () => {
  const byId = Object.fromEntries(card.CARDIAC_CASES.map((c) => [c.id, c]));
  const plays = {
    lcos: play(byId.lcos, { infusions: { milrinone: 0.375, epinephrine: 0.05 }, fluidBolus: true }),
    jet: play(byId.jet, { cooled: true, amiodarone: true, electrolytesCorrected: true, infusions: { epinephrine: 0.05 } }),
    pht: play(byId.pht, { fio2: 1, handVentilating: true, sedated: true, surgeonCalled: true }),
    chb: play(byId.chb, { pacing: { mode: "DDD", rate: 110, outputMa: 8 } }),
    tamponade: play(byId.tamponade, { surgeonCalled: true, fluidBolus: true }),
  };
  for (const [id, s] of Object.entries(plays)) {
    const sc = card.scoreCardiac(byId[id], s);
    const r = card.computeCardiac(byId[id], s);
    console.log(`  cardiac ${id}: score=${sc.score} pH=${r.ph} lactate=${r.lactate}`);
    assert.ok(sc.passed, `${id} correct play should pass: ${sc.feedback.join(" | ")}`);
  }
  // Broad PHT sweep: no pass with pH outside the card target.
  let phtPasses = 0, checked = 0;
  for (const steps of [0, 1, 2, 3, 4])
    for (const fio2 of [0.21, 0.4, 0.8, 1.0])
      for (const vtMlKg of [4, 7, 10])
        for (const ventRate of [10, 25, 40, 60])
          for (const handVentilating of [false, true])
            for (const sedated of [false, true])
              for (const surgeonCalled of [false, true])
                for (const epi of [0, 0.05, 0.3]) {
                  const s = play(byId.pht, {
                    fio2, vtMlKg, ventRate, handVentilating, sedated,
                    surgeonCalled, infusions: { epinephrine: epi },
                  }, steps);
                  checked++;
                  const sc = card.scoreCardiac(byId.pht, s);
                  if (!sc.passed) continue;
                  phtPasses++;
                  const r = card.computeCardiac(byId.pht, s);
                  assert.ok(r.ph >= 7.4 && r.ph <= 7.45,
                    `PHT passed at pH ${r.ph}`);
                  assert.ok(r.lactate < 2, `PHT passed at lactate ${r.lactate}`);
                }
  console.log(`  cardiac PHT sweep checked=${checked} passes=${phtPasses}, all pH 7.4-7.45`);
  assert.ok(phtPasses > 0, "PHT unsolvable in sweep");
});

console.log(results.join("\n"));
console.log(`\ncorpus: ${corpusPass}/${corpus} probes passed`);
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`${results.length - failed.length}/${results.length} tests passed`);
process.exit(failed.length || corpusPass !== corpus || corpus < 900 ? 1 : 0);
