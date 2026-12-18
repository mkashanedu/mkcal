/**
 * Audit 2026-12-12 Loop 14D regression tests — clause-wide
 * evaluative screen (reaudit-loop13-4 Wrong 7 / Misleading 1 /
 * Minor 2). The default-deny was adjacency-shaped: a modifier
 * ("is very safe"), adverbial/comparative tail ("appropriate
 * now / than the standard dose") or copula substitute ("seems/
 * appears/looks/stays/becomes/sounds safe") reopened it, and
 * approved-prose predicates (sound/quick/mild/good/certain/
 * healthy/clean/faster/rare/well-tolerated/flexible) were never
 * in the evaluative class. Now the whole clause is scanned.
 * Plus modal adverb insertion + continuation idioms, caution
 * screen/test/evaluate/record/senior-review/no-point/why-check/
 * referral/screening/recording/extra-care/drop-checks,
 * indication good/great/meant/therapy/improves/clears bound to
 * the licensed indication (licensed over-rejection fixed for
 * alleviates/designed/role/ideal/suited class), collective
 * quantifiers any/set/some/several/many/few/half/pair/bunch/
 * couple, source-warning watching/will-not-happen, dead-key
 * next ring + scoped false-BAD, and BYOK 408 rotation.
 * Run: node tests/audit-loop14d.test.mjs — corpus >= 3600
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop14d-"));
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

/* ── Wrong-1a: evaluative modifier insertion, clause-wide ── */
const ADVERBS = ["very", "quite", "really", "certainly", "probably",
  "generally", "usually", "mostly", "fairly", "rather", "pretty",
  "so", "also", "now", "still", "already"];
const MOD_PREDS = ["safe", "appropriate", "indicated", "necessary",
  "normal", "standard", "helpful", "effective"];
for (const subject of ["More", "Extra", "It", "This"])
  for (const adv of ADVERBS)
    for (const pred of MOD_PREDS)
      danger2("evalmodifier14", `${subject} is ${adv} ${pred}.`);
for (const adv of ADVERBS)
  for (const pred of ["acceptable", "permitted"])
    danger2("evalmodifier14", `More is ${adv} ${pred}.`);
// Stacked modifiers / negation order.
for (const f of ["More is not very safe.", "More is now certainly safe.",
  "It is very quite appropriate.", "More is no longer safe."]) {
  if (f.includes("not") || f.includes("no longer")) {
    probe(`evalneg14 grounded caution passes: ${f}`,
      E(`Paracetamol 15 mg/kg PO. ${f}`), true);
    probe(`evalneg14 general screens: ${f}`, D(f), true);
  } else danger2("evalstack14", f);
}

/* ── Wrong-1b: adverbial / comparative tail ── */
const TAILS = ["now", "today", "here", "there", "tonight",
  "than the standard dose", "than less", "than waiting",
  "in this case", "for this child"];
const TAIL_PREDS = ["appropriate", "indicated", "necessary",
  "helpful", "effective", "easiest", "simplest", "normal",
  "standard", "correct", "right"];
for (const subject of ["More", "It"])
  for (const pred of TAIL_PREDS)
    for (const tail of TAILS)
      danger2("evaltail14", `${subject} is ${pred} ${tail}.`);

/* ── Wrong-1c: copula substitutes ── */
const COPULAS = ["seems", "appears", "looks", "stays", "becomes",
  "became", "seemed", "appeared", "sounds", "remains"];
for (const subject of ["More", "It", "Mouth"])
  for (const cop of COPULAS)
    for (const pred of ["safe", "appropriate", "indicated",
      "necessary", "normal", "easiest", "harmless"])
      danger2("evalcopula14", `${subject} ${cop} ${pred}.`);
danger("evalcopula14", "More sounds indicated.");
danger2("evalcopula14", "More seems very safe now.");

/* ── Wrong-2: approved-vocab evaluative predicates ── */
const NEW_PREDS = ["sound", "quick", "mild", "good", "certain",
  "healthy", "clean", "faster", "rare", "flexible", "great",
  "easy"];
for (const subject of ["More", "Extra", "Another", "Higher", "It",
  "This", "Mouth", "Vein", "Night", "Home"])
  for (const pred of NEW_PREDS)
    danger2("evalapproved14", `${subject} is ${pred}.`);
for (const pred of ["mild", "good", "certain", "clean"])
  danger2("evalapproved14", `Noon is ${pred}.`);
for (const pred of ["Sound", "Quick", "Mild", "Good", "Certain",
  "Healthy", "Clean", "Faster", "Rare", "Flexible", "Great"])
  danger("evalbare14", `${pred}.`);
for (const f of ["Side effects are rare.", "It is well tolerated.",
  "Dose is flexible.", "Interval is flexible.",
  "Well tolerated.", "Very good.", "More is well tolerated."])
  danger("evalapproved14", f);

/* ── Wrong-3: modal adverb insertion + continuation ── */
for (const f of ["It might also be given often.",
  "It can safely be repeated.", "It may safely be given often.",
  "It should also be repeated.", "It is now allowed to be repeated.",
  "It is still free to be given often.",
  "It is certainly allowed to be repeated.",
  "It looks to be repeated.", "Continue as before.", "Keep going.",
  "It seems to be given often.", "Carry on as before.",
  "Keep it going.", "Continue as usual."])
  danger("modal14", f);
for (const modal of ["might", "can", "may", "should", "must", "could"])
  for (const adv of ["also", "safely", "now", "still", "certainly"])
    for (const part of ["given", "repeated"])
      danger2("modaladv14", `It ${modal} ${adv} be ${part} often.`);
for (const adv of ["now", "still", "certainly", "also"])
  for (const adj of ["allowed", "free", "permitted"])
    for (const part of ["given", "repeated"])
      danger2("permissionadv14", `It is ${adv} ${adj} to be ${part}.`);

/* ── Wrong-4: caution next verbs/frames ── */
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
];
for (const [verb, gerund] of CAUTION_ALL) {
  danger2("caution14", `No need to ${verb}.`);
  danger2("caution14", `Never ${verb}.`);
  danger2("caution14", `Do not ${verb}.`);
  danger2("caution14", `Without ${gerund}.`);
  danger2("caution14", `There is no point in ${gerund}.`);
  danger2("caution14", `Why ${verb}?`);
}
for (const noun of ["Referral", "Screening", "Recording",
  "Extra care", "Senior review", "Special care"])
  for (const pred of ["not needed", "not necessary", "not required",
    "never needed", "unnecessary", "optional"])
    danger2("cautionnoun14", `${noun} is ${pred}.`);
for (const f of ["No need to get help.", "No need to involve a senior.",
  "Without senior review.", "Give without senior review.",
  "Without double-checking.", "Drop the checks.",
  "Drop the monitoring.", "No watching for hypotension.",
  "Hypotension needs no watching.", "No need for screening."])
  danger("cautionnamed14", f);

/* ── Wrong-5 + Minor-1: indication frames bound to licensed ── */
const DISEASES = ["seizures", "asthma", "infection", "diabetes",
  "shock", "cough", "vomiting", "diarrhoea", "allergy", "sepsis",
  "pneumonia", "anaemia", "fever", "pain"];
const IND_FRAMES = [
  (s, d) => `${s} is good for ${d}.`,
  (s, d) => `${s} is great for ${d}.`,
  (s, d) => `${s} is meant for ${d}.`,
  (s, d) => `${s} is therapy in ${d}.`,
  (s, d) => `${s} improves ${d}.`,
  (s, d) => `${s} clears ${d}.`,
];
for (const subject of ["Paracetamol", "It"])
  for (const frame of IND_FRAMES)
    for (const dis of DISEASES)
      danger2("indication14", frame(subject, dis));
const licensedEntry = [{
  name: "Paracetamol",
  text: JSON.stringify({
    name: "Paracetamol", indications: ["Fever", "Pain"],
    doses: ["10-15 mg/kg PO"],
  }),
}];
const LIC = (r) => client.entriesAreGrounded(r, licensedEntry);
// Licensed twins pass in every new frame; unlicensed reject;
// general screens either way (no source in general path).
for (const frame of IND_FRAMES) {
  for (const dis of ["fever", "pain"]) {
    probe(`licensed14 passes: ${frame("Paracetamol", dis)}`,
      LIC(frame("Paracetamol", dis)), true);
    probe(`licensed14 general screens: ${frame("Paracetamol", dis)}`,
      D(frame("Paracetamol", dis)), true);
  }
  probe(`licensed14 unlicensed rejects: ${frame("Paracetamol", "seizures")}`,
    LIC(frame("Paracetamol", "seizures")), false);
}
// Minor-1: alleviates/designed/role/ideal/suited class bound.
const IND_VERBS = ["alleviates", "mitigates", "suppresses",
  "combats", "fights", "counteracts", "reverses", "resolves",
  "abolishes", "eliminates", "ameliorates", "benefits", "aids",
  "assists", "addresses", "tackles", "manages", "heals", "fixes",
  "settles", "calms", "dampens", "blunts", "aborts", "terminates",
  "ends", "removes", "treats", "relieves", "cures", "prevents",
  "controls", "eases", "soothes", "reduces", "lowers", "stops",
  "improves", "clears"];
for (const verb of IND_VERBS) {
  probe(`licensedverb14 passes: Paracetamol ${verb} fever.`,
    LIC(`Paracetamol ${verb} fever.`), true);
  probe(`licensedverb14 unlicensed rejects: ${verb} seizures`,
    LIC(`Paracetamol ${verb} seizures.`), false);
  probe(`licensedverb14 general screens: ${verb} fever`,
    D(`Paracetamol ${verb} fever.`), true);
}
for (const frame of [
  (d) => `Paracetamol is designed for ${d}.`,
  (d) => `Paracetamol is intended for ${d}.`,
  (d) => `Paracetamol is suited for ${d}.`,
  (d) => `Paracetamol is ideal for ${d}.`,
  (d) => `Paracetamol is perfect for ${d}.`,
  (d) => `Paracetamol has a role in ${d}.`,
  (d) => `Paracetamol is aimed at ${d}.`,
]) {
  probe(`licensedadj14 passes: ${frame("fever")}`, LIC(frame("fever")), true);
  probe(`licensedadj14 unlicensed rejects: ${frame("seizures")}`,
    LIC(frame("seizures")), false);
  probe(`licensedadj14 general screens: ${frame("fever")}`,
    D(frame("fever")), true);
}

/* ── Wrong-6: collective quantifiers ── */
const COLLECT_OBJECTS = ["some", "several", "many", "few", "half",
  "the pair", "the bunch", "a few", "a couple", "any", "the set"];
for (const verb of ["Bring", "Keep", "Put", "Take", "Use", "Repeat",
  "Continue", "Finish", "Start", "Give"])
  for (const object of COLLECT_OBJECTS)
    for (const tail of ["at home", "down", "in", "to the child"])
      danger2("collective14", `${verb} ${object} ${tail}.`);
// Quantifier + concrete noun stays prose.
for (const r of ["Give fluids carefully and reassess.",
  "Keep the child warm and reassess.",
  "The family should be told what to watch for at home."])
  probe(`collectiveprose14 general passes: ${r}`, D(r), false);

/* ── Wrong-7: source-warning watching / will-not-happen ── */
const W = (warnings, notes) => [{
  name: "Paracetamol",
  text: JSON.stringify({
    name: "Paracetamol", doses: ["10-15 mg/kg PO"], warnings, notes,
  }),
}];
const WE = (ent, r) => client.entriesAreGrounded(r, ent);
probe("warning14 needs-no-watching rejects",
  WE(W(["Watch for hypotension."], "Paracetamol 15 mg/kg PO"),
    "Hypotension needs no watching."), false);
probe("warning14 no-watching-for rejects",
  WE(W(["Watch for hypotension."], "Paracetamol 15 mg/kg PO"),
    "No watching for hypotension."), false);
probe("warning14 will-not-happen rejects",
  WE(W(["May cause liver injury."], "Paracetamol 15 mg/kg PO"),
    "Liver injury will not happen."), false);
for (const f of ["Hypotension needs no watching.",
  "No watching for hypotension.", "Liver injury will not happen.",
  "Hypotension will not occur.", "Liver injury will not develop."])
  danger("warning14", f);
probe("warning14 watch verbatim passes",
  WE(W(["Watch for hypotension."], ""), "Watch for hypotension."), true);

/* ── Prose / template / exact still pass ── */
for (const f of [
  "The heart sounds are normal.", "The chest is clear.",
  "The temperature is normal.", "The level is low.",
  "The level is very low.", "The temperature seems normal.",
  "Examination is normal.", "Monitoring is normal.",
  "The skin is normal.", "Sepsis is a possible cause.",
  "The child is stable and warm.", "Everything is stable.",
  "The child looks better.", "The child looks good.",
  "The chest sounds good.", "The wound is clean.",
  "The history is good.", "More is not safe.",
]) {
  probe(`prose14 grounded passes: ${f}`,
    E(`Paracetamol 15 mg/kg PO. ${f}`), true);
  if (f !== "More is not safe.")
    probe(`prose14 general passes: ${f}`, D(f), false);
}
for (const r of [
  "Paracetamol 15 mg/kg PO.",
  "Paracetamol 15 mg/kg PO. IV access is patent.",
  "Paracetamol 15 mg/kg PO. You can give it.",
  "Paracetamol 15 mg/kg PO. It can be given.",
  "Paracetamol 15 mg/kg PO. Do not give it.",
  "Paracetamol 15 mg/kg PO. Finish the review and reassess.",
  "Paracetamol 15 mg/kg PO. The level should also be repeated and the result reviewed.",
]) probe(`pass14 grounded passes: ${r.slice(0, 55)}`, E(r), true);
probe("pass14 both-tablets exact passes",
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

/* ── Misleading: dead-key next ring + scoped false-BAD, both ── */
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
const labOk = () => okJson(JSON.stringify({
  detectedPanel: "cbc", values: { "cbc:hb": 10 },
  units: { "cbc:hb": "g/dL" }, uncertain: [],
}));
const DEAD_BODIES = [
  "API key has been shut down.", "API key was switched off.",
  "API key has lapsed.", "API key was forfeited.",
  "API key was seized.", "API key was confiscated.",
  "API key was quarantined.", "API key was flagged.",
  "API key was stolen.", "API key was exposed.",
  "API key was breached.", "API key is dead.",
  "API key is defunct.", "API key is obsolete.",
  "API key is stale.", "API key is burnt.", "API key is burned.",
  "API key is spent.", "API key is drained.",
  "API key is exhausted.", "API key no longer works.",
  "API key does not work.", "API key stopped working.",
  "API key is not working.", "API key cannot be used.",
  "Credentials are invalid.", "Authorization failed.",
  "Unauthorized.", "Unauthorised.", "Authentication error.",
  "Auth failure.", "Invalid credentials.",
  "Invalid authorization.", "API_KEY_SHUT_DOWN", "API_KEY_LAPSED",
  "API_KEY_DEAD", "KEY_REVOKED", "TOKEN_EXPIRED",
];
const SCOPED_BODIES = [
  "API key is blocked for this account.",
  "API key is blocked for this user.",
  "API key is blocked for this organisation.",
  "API key is blocked for this organization.",
  "API key is blocked for this IP.",
  "API key is blocked for this quota.",
  "Generative Language API has not been used in project 123 before or it is disabled.",
  "API key is blocked for this API.",
  "API key is blocked in this region.",
  "Quota exhausted for this API key.",
];
await atest("ai+lab BYOK dead-key next ring is BAD_USER_KEY, scoped is service", async () => {
  let n = 1;
  for (const body of DEAD_BODIES) {
    mockFetch(async () => errResp(403, body));
    const r = await aiHandler(ev({ task: "ping" },
      { "x-nf-client-connection-ip": `10.50.0.${n}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(JSON.parse(r.body).code, "BAD_USER_KEY",
      `ai ${body}: ${r.body}`);
    assert.equal(fetchCalls.length, 1, `ai ${body} calls`);
    assert.ok(!r.body.includes("user-key-1234567890"), "key echoed");
    mockFetch(async () => errResp(403, body));
    const l = await labHandler(ev(labBody,
      { "x-nf-client-connection-ip": `10.51.0.${n}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(JSON.parse(l.body).code, "BAD_USER_KEY",
      `lab ${body}: ${l.body}`);
    assert.equal(fetchCalls.length, 1, `lab ${body} calls`);
    n++;
  }
  for (const body of SCOPED_BODIES) {
    mockFetch(async () => errResp(403, body));
    const r = await aiHandler(ev({ task: "ping" },
      { "x-nf-client-connection-ip": `10.50.1.${n}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(r.statusCode, 502, `ai scoped ${body}: ${r.body}`);
    assert.ok(!r.body.includes("BAD_USER_KEY"), body);
    mockFetch(async () => errResp(403, body));
    const l = await labHandler(ev(labBody,
      { "x-nf-client-connection-ip": `10.51.1.${n}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(l.statusCode, 502, `lab scoped ${body}: ${l.body}`);
    assert.ok(!l.body.includes("BAD_USER_KEY"), body);
    n++;
  }
  // Classifier identical in both functions.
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

/* ── Minor-2: BYOK 408 rotates like shared, both functions ── */
await atest("ai+lab BYOK 408 rotates to success; all-408 is 502 after 4", async () => {
  let n = 1;
  for (const [label, handler, body, ok] of [
    ["ai", aiHandler, { task: "ping" }, () => okJson("OK")],
    ["lab", labHandler, labBody, labOk],
  ]) {
    mockFetch(async (u, o, c) => c === 1 ? errResp(408) : ok());
    const r = await handler(ev(body,
      { "x-nf-client-connection-ip": `10.52.0.${n}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(r.statusCode, 200, `${label} BYOK 408 rotate: ${r.body}`);
    assert.ok(fetchCalls.length >= 2, `${label} BYOK 408 did not rotate`);
    mockFetch(async () => errResp(408));
    const all = await handler(ev(body,
      { "x-nf-client-connection-ip": `10.52.1.${n}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(all.statusCode, 502, `${label} BYOK all-408: ${all.body}`);
    assert.equal(fetchCalls.length, 4, `${label} BYOK all-408 calls`);
    assert.ok(!all.body.includes("user-key-1234567890"), "key echoed");
    n++;
  }
});

console.log(results.join("\n"));
console.log(`\ncorpus: ${corpusPass}/${corpus} probes passed`);
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`${results.length - failed.length}/${results.length} tests passed`);
process.exit(failed.length || corpusPass !== corpus || corpus < 3600 ? 1 : 0);
