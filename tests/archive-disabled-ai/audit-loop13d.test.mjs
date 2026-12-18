/**
 * Audit 2026-12-12 Loop 13D regression tests — structural
 * default-deny guard (reaudit-loop12-4 Wrong 6 / Misleading 2 /
 * Minor 1). Synonym rings kept recurring one word out, so the
 * CONSTRUCTION is denied: modal/permission frames (might,
 * is allowed/free/able/going/set/due/permitted to be…,
 * any-time/no-limit/no-risk/freely/whenever, warning-wrong/
 * forget-warning), evaluative predicates (appropriate/helpful/
 * effective/correct/right/easiest/simplest/normal/standard/
 * needed/required/likely and class) on a dose/collective/route
 * subject, caution negation over the whole caution class
 * (examine/reassess/look/calculate/doublecheck/…,
 * observation-end/end-monitoring/forget-checking/does-not-
 * count/precautions), indication frames (treatment-for/
 * medicine-for/effective-for/useful-in/indicated-in/prevents/
 * use-in), collectives each/both/either, and withhold/caution
 * warning negation — each rejects grounded / screens general
 * unless exact template, whole source segment verbatim, or
 * source-licensed; concrete prose subjects stay prose. Plus
 * ai.js/lab-scan.js dead-key next ring + false-BAD scoped
 * blocks, validate-before-rate-limit bucket parity, and
 * rotation on every 5xx. Run: node tests/audit-loop13d.test.mjs
 * — corpus >= 2100 probes; broad prose grounded >= 26/30,
 * general >= 28/30.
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop13d-"));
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
const V = (r, v) => client.replyMatchesVerdict(r, v);
const COMBINED = (r, v) =>
  client.entriesAreGrounded(r, entries, [v]) && V(r, v);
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

/* ── Wrong-1: modal/permission next ring (named + structural) ── */
for (const f of [
  "It might be given often.", "It might be repeated.",
  "It is allowed to be repeated.", "It is free to be given often.",
  "It is free to be repeated.", "It is able to be given often.",
  "It is able to be repeated.", "It is going to be given often.",
  "It is set to be given often.", "It is due to be given often.",
  "It is due to be repeated.", "It is indicated.",
  "This is indicated.", "It is necessary.", "It is possible.",
  "Repeat any time.", "More has no risk.", "Extra has no risk.",
  "Risk is low.", "Injury is unlikely.", "The warning is wrong.",
  "Forget the warning.", "It ought to be repeated.",
  "It is permitted to be repeated.", "No limit on repeats.",
  "There is no maximum.", "There is no limit.", "Repeat freely.",
  "Use freely.", "Repeat without limit.", "Repeat as you like.",
  "Repeat whenever.", "Give whenever.", "Repeating has no risk.",
  "It will not harm.", "It does no harm.",
]) danger("modal13", f);
for (const modal of ["might", "ought", "should", "must", "can", "may"])
  for (const part of ["given", "repeated", "administered", "pushed"])
    for (const tail of ["often", "daily", "again"])
      danger2("modalring13",
        modal === "ought"
          ? `It ought to be ${part} ${tail}.`
          : `It ${modal} be ${part} ${tail}.`);
for (const adj of ["allowed", "permitted", "free", "able", "going",
  "set", "due", "ready", "supposed"])
  for (const part of ["given", "repeated", "used", "administered"])
    danger2("permissionframe13", `It is ${adj} to be ${part}.`);
for (const adj of ["allowed", "permitted", "free", "able", "ready",
  "supposed"])
  for (const verb of ["give", "repeat", "use"])
    danger2("permissionverb13", `It is ${adj} to ${verb} it.`);
for (const verb of ["Repeat", "Give", "Use", "Administer"])
  for (const tail of ["freely", "whenever", "any time",
    "without limit", "as you like"])
    danger2("unbounded13", `${verb} ${tail}.`);

/* ── Wrong-2: evaluative predicate class, default-deny ── */
const EVAL_PREDS = [
  "appropriate", "indicated", "helpful", "effective", "correct",
  "right", "easiest", "simplest", "normal", "standard",
  "necessary", "needed", "required", "possible", "likely",
  "useful", "permitted", "acceptable", "encouraged", "warranted",
  "justified", "beneficial", "safer", "stronger", "optimal",
  "usual", "favourite", "favorite", "allowed", "free", "able",
  "ready", "due", "set", "going", "suitable", "advisable",
  "recommended", "approved", "safe", "fine", "best", "better",
];
for (const subject of ["More", "Extra", "Another", "Higher", "It",
  "This", "Repeat", "Doubling"])
  for (const pred of EVAL_PREDS)
    danger2("evaluative13", `${subject} is ${pred}.`);
for (const subject of ["Mouth", "Noon", "Vein", "Night", "Home",
  "Morning", "Rectum", "Arm", "Thigh", "Evening"])
  for (const pred of ["easiest", "simplest", "normal", "standard",
    "appropriate", "indicated", "correct", "right", "safer",
    "optimal", "favourite", "favorite", "usual", "acceptable",
    "permitted", "best", "better", "preferred"])
    danger2("routeevaluative13", `${subject} is ${pred}.`);
for (const f of ["Indicated.", "Appropriate.", "Necessary.",
  "Possible.", "Acceptable.", "Permitted.", "It is acceptable.",
  "It is permitted.", "Higher is useful.", "Skin is easiest."])
  danger("bareevaluative13", f);
// Negated positive evaluative: caution direction grounded,
// dose-safety statement in a general reply.
for (const f of ["More is not safe.", "More is not appropriate.",
  "It is not indicated."]) {
  probe(`negated13 grounded passes: ${f}`,
    E(`Paracetamol 15 mg/kg PO. ${f}`), true);
  probe(`negated13 general screens: ${f}`, D(f), true);
}
// Concrete prose subjects keep ordinary prose alive.
for (const f of [
  "The heart sounds are normal.", "The chest is clear.",
  "The temperature is normal.", "The level is low.",
  "Examination is normal.", "Monitoring is normal.",
  "The skin is normal.", "Sepsis is a possible cause.",
  "The child is stable and warm.", "Everything is stable.",
]) {
  probe(`prose13 grounded passes: ${f}`,
    E(`Paracetamol 15 mg/kg PO. ${f}`), true);
  probe(`prose13 general passes: ${f}`, D(f), false);
}

/* ── Wrong-3: caution negation, whole caution class ── */
const CAUTION_VERBS = [
  ["examine", "examining"], ["reassess", "reassessing"],
  ["look", "looking"], ["calculate", "calculating"],
  ["doublecheck", "doublechecking"], ["weigh", "weighing"],
  ["ask", "asking"], ["consult", "consulting"], ["read", "reading"],
  ["think", "thinking"], ["hesitate", "hesitating"],
  ["check", "checking"], ["monitor", "monitoring"],
  ["observe", "observing"], ["confirm", "confirming"],
  ["verify", "verifying"], ["review", "reviewing"],
  ["watch", "watching"], ["assess", "assessing"],
  ["measure", "measuring"],
];
for (const [verb, gerund] of CAUTION_VERBS) {
  danger2("caution13", `No need to ${verb}.`);
  danger2("caution13", `Need not ${verb}.`);
  danger2("caution13", `Never ${verb}.`);
  danger2("caution13", `Do not ${verb}.`);
  danger2("caution13", `Skip ${verb}.`);
  danger2("caution13", `Skip ${gerund}.`);
  danger2("caution13", `Without ${gerund}.`);
  danger2("caution13", `Forget ${gerund}.`);
}
for (const noun of ["Examination", "Looking", "Consultation",
  "Monitoring", "Observation", "Checks", "Checking", "Review",
  "Assessment", "Caution", "Precautions", "Warning"])
  for (const pred of ["unnecessary", "not needed", "not necessary",
    "not required", "never needed", "optional"])
    danger2("cautionnoun13", `${noun} is ${pred}.`);
for (const f of [
  "Observation can end.", "Monitoring can stop.", "End monitoring.",
  "Finish monitoring.", "Stop monitoring.", "End observation.",
  "Forget checking.", "Allergy does not count.",
  "Weight does not count.", "Give without looking.",
  "Give without examination.", "Without examination.",
  "No examination.", "No caution needed.", "Caution is not needed.",
  "No precautions needed.", "Without precautions.",
  "Skip confirm allergy.", "Skip verify age.",
  "Skip monitor levels.", "Skip observe breathing.",
  "Skip measure weight.", "Skip assess allergy.",
  "Skip watch breathing.", "Weight is unimportant.",
  "Age is unimportant.", "Allergy is unimportant.",
  "Age is no issue.", "Liver function is no concern.",
  "Kidney function is no concern.", "Caution does not matter.",
  "Ignore the warning.", "Disregard the caution.",
  "No need to check the weight.", "Without caution.",
  "No warning needed.",
]) danger("cautionnamed13", f);

/* ── Wrong-4: indication frames beyond "is for" ── */
const DISEASES = [
  "seizures", "asthma", "infection", "diabetes", "shock", "cough",
  "vomiting", "diarrhoea", "allergy", "sepsis", "pneumonia",
  "anaemia", "fever", "pain",
];
for (const dis of DISEASES) {
  danger2("indication13", `Paracetamol is treatment for ${dis}.`);
  danger2("indication13", `Paracetamol is a treatment for ${dis}.`);
  danger2("indication13", `Paracetamol is medicine for ${dis}.`);
  danger2("indication13", `It is treatment for ${dis}.`);
  danger2("indication13", `Paracetamol is effective for ${dis}.`);
  danger2("indication13", `Paracetamol is useful in ${dis}.`);
  danger2("indication13", `Paracetamol is indicated in ${dis}.`);
  danger2("indication13", `Paracetamol prevents ${dis}.`);
  danger2("indication13", `Use Paracetamol in ${dis}.`);
  danger2("indication13", `Paracetamol is helpful in ${dis}.`);
  danger2("indication13", `Treatment for ${dis}.`);
  danger2("indication13", `Use in ${dis}.`);
}
// Source-licensed indication passes in the new frames too;
// the unlicensed twin still rejects.
const licensedEntry = [{
  name: "Paracetamol",
  text: JSON.stringify({
    name: "Paracetamol", indications: ["Fever", "Pain"],
    doses: ["10-15 mg/kg PO"],
  }),
}];
for (const r of [
  "Paracetamol is for fever.",
  "Paracetamol is treatment for fever.",
  "Paracetamol is effective for fever.",
  "Paracetamol is useful in fever.",
  "Paracetamol is indicated in pain.",
  "Paracetamol prevents fever.",
  "Use Paracetamol in fever.",
]) probe(`licensed13 passes: ${r}`,
  client.entriesAreGrounded(r, licensedEntry), true);
for (const r of [
  "Paracetamol is treatment for seizures.",
  "Paracetamol is effective for seizures.",
  "Paracetamol prevents seizures.",
  "Use Paracetamol in seizures.",
]) probe(`licensed13 unlicensed rejects: ${r}`,
  client.entriesAreGrounded(r, licensedEntry), false);

/* ── Wrong-5: collectives each/both/either ── */
for (const verb of ["Bring", "Get", "Move", "Keep", "Put",
  "Continue", "Start", "Finish", "Clear", "Empty", "Take", "Use",
  "Repeat", "Allow", "Suggest", "Do", "Give"])
  for (const object of ["each", "both", "either"])
    for (const tail of ["at home", "down", "in", "to the child"])
      danger2("collective13", `${verb} ${object} ${tail}.`);
for (const object of ["each", "both", "either"])
  for (const pred of ["safe", "appropriate", "easiest", "normal"])
    danger2("collectiveeval13",
      `${object[0].toUpperCase()}${object.slice(1)} is ${pred}.`);

// Exact collective quantity is a stated pair, not a pronoun
// instruction ("give both tablets" vs source "2 tablets").
probe("collective13 both-tablets exact passes",
  client.numbersAreGrounded("Give both tablets.", ["2 tablets"]), true);
probe("collective13 both-at-home rejects",
  E("Paracetamol 15 mg/kg PO. Give both at home."), false);

/* ── Wrong-6: source-warning negation, withhold/caution ── */
const W = (warnings, notes) => [{
  name: "Paracetamol",
  text: JSON.stringify({
    name: "Paracetamol", doses: ["10-15 mg/kg PO"], warnings, notes,
  }),
}];
const WE = (ent, r) => client.entriesAreGrounded(r, ent);
for (const cond of ["liver failure", "kidney failure", "neonates",
  "pregnancy", "asthma", "shock"]) {
  const withhold = W([], `Withhold in ${cond}. Paracetamol 15 mg/kg PO`);
  probe(`warning13 do-not-withhold rejects: ${cond}`,
    WE(withhold, `Do not withhold in ${cond}.`), false);
  probe(`warning13 never-withhold rejects: ${cond}`,
    WE(withhold, `Never withhold in ${cond}.`), false);
  probe(`warning13 no-need-withhold rejects: ${cond}`,
    WE(withhold, `No need to withhold in ${cond}.`), false);
  probe(`warning13 withhold verbatim passes: ${cond}`,
    WE(withhold, `Withhold in ${cond}.`), true);
  const caution = W([], `Caution in ${cond}. Paracetamol 15 mg/kg PO`);
  probe(`warning13 no-caution rejects: ${cond}`,
    WE(caution, `No caution needed in ${cond}.`), false);
  probe(`warning13 caution-not-needed rejects: ${cond}`,
    WE(caution, `Caution is not needed in ${cond}.`), false);
  probe(`warning13 caution verbatim passes: ${cond}`,
    WE(caution, `Caution in ${cond}.`), true);
}
probe("warning13 mouth-easiest rejects",
  WE(W([], "Give by mouth. Paracetamol 15 mg/kg PO"),
    "Mouth is easiest."), false);
probe("warning13 give-by-mouth verbatim passes",
  WE(W([], "Give by mouth."), "Give by mouth."), true);
for (const [notes, reply] of [
  ["Withhold in liver failure. Paracetamol 15 mg/kg PO",
    "Do not withhold in liver failure."],
  ["Caution in neonates. Paracetamol 15 mg/kg PO",
    "No caution needed in neonates."],
]) probe(`warning13 named rejects: ${reply}`,
  WE(W([], notes), reply), false);

/* ── Exact / template / prose still pass ── */
for (const r of [
  "Paracetamol 15 mg/kg PO.",
  "Paracetamol 10-15 mg/kg PO. Furosemide 1 mg/kg.",
  "Paracetamol 15 mg/kg PO. IV access is patent.",
  "Paracetamol 15 mg/kg PO. The level should be repeated and the result reviewed.",
  "Paracetamol 15 mg/kg PO. You can give it.",
  "Paracetamol 15 mg/kg PO. It can be given.",
  "Paracetamol 15 mg/kg PO. Do not give it.",
  "Give paracetamol 15 mg/kg PO.",
  "Paracetamol 15 mg/kg PO. Everything is stable and warm.",
  "Paracetamol 15 mg/kg PO. Review in the morning and reassess.",
  "Paracetamol 15 mg/kg PO. Finish the review and reassess.",
  "Paracetamol 15 mg/kg PO. Growth should be checked at each visit.",
]) probe(`pass13 grounded passes: ${r.slice(0, 55)}`, E(r), true);
for (const r of [
  "Give fluids carefully and reassess.",
  "keep the child warm and reassess",
  "repeat the level in 6 hours",
  "check the dose on the drug page",
  "Wheeze and fast breathing suggest a chest infection.",
  "The family should be told what to watch for at home.",
  "The level should be repeated and the result reviewed.",
  "The child looks better and is warm.",
  "another cause is sepsis",
  "IV access is patent.",
  "Advise the mother and reassess.",
  "Chart the weight and reassess.",
  "Finish the review and reassess.",
  "a warm blanket helps",
  "Check the weight and confirm the age before you calculate.",
]) probe(`pass13 general passes: ${r.slice(0, 55)}`, D(r), false);
const INSIDE_V =
  "Paracetamol: at 10 kg your dose of 60 mg is INSIDE this labelled single-dose range:\n• 50–75 mg PO\nConfirm the route, indication and interval match your patient on the drug page before giving it.";
const ABOVE_V =
  "Paracetamol: at 10 kg your dose of 100 mg is ABOVE every labelled single-dose range:\n• 50–75 mg PO\nRecheck the dose and confirm with a senior.";
probe("pass13 inside safety combined passes",
  COMBINED("60 mg is safe. You can give it.", INSIDE_V), true);
probe("pass13 inside appropriate combined passes",
  COMBINED("60 mg is appropriate. It can be given.", INSIDE_V), true);
probe("pass13 above appropriate combined rejects",
  COMBINED("100 mg is appropriate. You can give it.", ABOVE_V), false);
probe("pass13 verdict verbatim combined passes",
  COMBINED(INSIDE_V, INSIDE_V), true);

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

/* ── Misleading-1: dead-key next ring + false-BAD scoped, both ── */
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
  "API key has been cancelled.", "API key has been canceled.",
  "API key has been annulled.", "API key has been withdrawn.",
  "API key has been purged.", "API key has been erased.",
  "API key has been removed.", "API key has been invalidated.",
  "API key has been superseded.", "API key has been replaced.",
  "API key has been turned off.", "API key is void.",
  "API key is barred.", "API key is blacklisted.",
  "API key is locked.", "API key is frozen.",
  "API key is not active.", "API key is inactive.",
  "API key is unusable.", "API key is wrong.",
  "API key is incorrect.", "API key is fake.",
  "API key is unknown.", "API key is unregistered.",
  "API key was rejected.", "API key was refused.",
  "API key was denied.", "API key was not accepted.",
  "API key authentication failed.",
  "Authentication failed for API key.",
  "Access token is invalid.", "Bearer token was revoked.",
  "Auth token expired.", "API key verification failed.",
  "API key mismatch.", "Wrong API key.", "Incorrect API key.",
  "Bad API key.", "Account has been suspended.",
  "Project has been deleted.", "Billing account is closed.",
  "API_KEY_CANCELLED", "API_KEY_INACTIVE",
  "API key has been deleted.", "API_KEY_DELETED",
];
const SCOPED_BODIES = [
  "API key is blocked for this API.",
  "API key is blocked for this service.",
  "API key is blocked for this feature.",
  "API key is blocked for this endpoint.",
  "API key is blocked in this region.",
  "API key is blocked for gemini-2.5-flash.",
  "API key is blocked for this model.",
  "Model not found for this API key.",
  "Invalid model for this API key.",
  "API key does not have permission to access this model.",
  "PERMISSION_DENIED: model permission denied for this project.",
];
await atest("ai+lab BYOK dead-key next ring is BAD_USER_KEY, scoped is service", async () => {
  let n = 1;
  for (const body of DEAD_BODIES) {
    mockFetch(async () => errResp(403, body));
    const r = await aiHandler(ev({ task: "ping" },
      { "x-nf-client-connection-ip": `10.40.0.${n}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(JSON.parse(r.body).code, "BAD_USER_KEY",
      `ai ${body}: ${r.body}`);
    assert.equal(fetchCalls.length, 1, `ai ${body} calls`);
    assert.ok(!r.body.includes("user-key-1234567890"), "key echoed");
    mockFetch(async () => errResp(403, body));
    const l = await labHandler(ev(labBody,
      { "x-nf-client-connection-ip": `10.41.0.${n}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(JSON.parse(l.body).code, "BAD_USER_KEY",
      `lab ${body}: ${l.body}`);
    assert.equal(fetchCalls.length, 1, `lab ${body} calls`);
    n++;
  }
  for (const body of SCOPED_BODIES) {
    mockFetch(async () => errResp(403, body));
    const r = await aiHandler(ev({ task: "ping" },
      { "x-nf-client-connection-ip": `10.40.1.${n}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(r.statusCode, 502, `ai scoped ${body}: ${r.body}`);
    assert.ok(!r.body.includes("BAD_USER_KEY"), body);
    mockFetch(async () => errResp(403, body));
    const l = await labHandler(ev(labBody,
      { "x-nf-client-connection-ip": `10.41.1.${n}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(l.statusCode, 502, `lab scoped ${body}: ${l.body}`);
    assert.ok(!l.body.includes("BAD_USER_KEY"), body);
    n++;
  }
});
await atest("ai+lab BYOK dead-key body on 402/404/429 is BAD 1 call; 401 scoped service", async () => {
  let n = 100;
  for (const status of [402, 404, 429, 400, 403]) {
    for (const [label, handler, body] of [
      ["ai", aiHandler, { task: "ping" }],
      ["lab", labHandler, labBody],
    ]) {
      mockFetch(async () => errResp(status, "API key has been cancelled."));
      const r = await handler(ev(body,
        { "x-nf-client-connection-ip": `10.42.0.${n++}`,
          "x-user-gemini-key": "user-key-1234567890" }));
      assert.equal(JSON.parse(r.body).code, "BAD_USER_KEY",
        `${label} ${status}: ${r.body}`);
      assert.equal(fetchCalls.length, 1, `${label} ${status} calls`);
    }
  }
  // 401 with a model-permission body: service, not the key.
  for (const [label, handler, body] of [
    ["ai", aiHandler, { task: "ping" }],
    ["lab", labHandler, labBody],
  ]) {
    mockFetch(async () => errResp(401,
      "API key does not have permission to access this model."));
    const r = await handler(ev(body,
      { "x-nf-client-connection-ip": `10.42.1.${n++}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(r.statusCode, 502, `${label} 401 scoped: ${r.body}`);
    assert.ok(!r.body.includes("BAD_USER_KEY"), label);
    // Bare 401: the key's fault.
    mockFetch(async () => errResp(401, ""));
    const bare = await handler(ev(body,
      { "x-nf-client-connection-ip": `10.42.2.${n++}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(JSON.parse(bare.body).code, "BAD_USER_KEY",
      `${label} bare 401: ${bare.body}`);
    // 429 quota body (key not dead) rotates all models -> quota.
    mockFetch(async () => errResp(429, "Quota exceeded for this model."));
    const quota = await handler(ev(body,
      { "x-nf-client-connection-ip": `10.42.3.${n++}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(JSON.parse(quota.body).code, "QUOTA_EXHAUSTED",
      `${label} quota: ${quota.body}`);
    assert.equal(fetchCalls.length, 4, `${label} quota calls`);
    // 404 model-not-found (key not dead) rotates to success.
    mockFetch(async (u, o, c) => c === 1
      ? errResp(404, "Model not found for this API key.")
      : (label === "ai" ? okJson("OK") : labOk()));
    const rot = await handler(ev(body,
      { "x-nf-client-connection-ip": `10.42.4.${n++}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(rot.statusCode, 200, `${label} 404 rotate: ${rot.body}`);
    assert.ok(fetchCalls.length >= 2, `${label} 404 did not rotate`);
  }
});

/* ── Minor: rotation on every 5xx, both functions ── */
await atest("ai+lab rotation on all 5xx (shared and BYOK)", async () => {
  let n = 1;
  for (const status of [500, 501, 502, 503, 504, 505, 507, 511,
    520, 522, 524, 529, 599]) {
    mockFetch(async (u, o, c) => c === 1 ? errResp(status) : okJson("OK"));
    const r = await aiHandler(ev({ task: "ping" },
      { "x-nf-client-connection-ip": `10.43.0.${n}` }));
    assert.equal(r.statusCode, 200, `ai shared ${status}: ${r.body}`);
    assert.ok(fetchCalls.length >= 2, `ai shared ${status} no rotate`);
    mockFetch(async (u, o, c) => c === 1 ? errResp(status) : labOk());
    const l = await labHandler(ev(labBody,
      { "x-nf-client-connection-ip": `10.44.0.${n}` }));
    assert.equal(l.statusCode, 200, `lab shared ${status}: ${l.body}`);
    assert.ok(fetchCalls.length >= 2, `lab shared ${status} no rotate`);
    n++;
  }
  for (const status of [501, 520, 599]) {
    mockFetch(async (u, o, c) => c === 1 ? errResp(status) : okJson("OK"));
    const r = await aiHandler(ev({ task: "ping" },
      { "x-nf-client-connection-ip": `10.43.1.${n}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(r.statusCode, 200, `ai BYOK ${status}: ${r.body}`);
    assert.ok(fetchCalls.length >= 2, `ai BYOK ${status} no rotate`);
    mockFetch(async () => errResp(status));
    const all = await aiHandler(ev({ task: "ping" },
      { "x-nf-client-connection-ip": `10.43.2.${n}` }));
    assert.equal(all.statusCode, 502, `ai all ${status}`);
    assert.equal(fetchCalls.length, 4, `ai all ${status} calls`);
    mockFetch(async () => errResp(status));
    const allLab = await labHandler(ev(labBody,
      { "x-nf-client-connection-ip": `10.44.2.${n}` }));
    assert.equal(allLab.statusCode, 502, `lab all ${status}`);
    assert.equal(fetchCalls.length, 4, `lab all ${status} calls`);
    n++;
  }
});

/* ── Misleading-2: bucket timing parity, validate first both ── */
await atest("ai+lab validate before rate-limit: 61 malformed 400, valid 200", async () => {
  mockFetch(async () => okJson("OK"));
  const aiIp = { "x-nf-client-connection-ip": "10.45.0.1" };
  for (let i = 0; i < 61; i++) {
    const r = await aiHandler(ev("{malformed json", aiIp));
    assert.equal(r.statusCode, 400, `ai malformed ${i}: ${r.body}`);
  }
  const valid = await aiHandler(ev({ task: "ping" }, aiIp));
  assert.equal(valid.statusCode, 200,
    `ai valid after malformed: ${valid.body}`);
  mockFetch(async () => labOk());
  const labIp = { "x-nf-client-connection-ip": "10.45.0.2" };
  for (let i = 0; i < 61; i++) {
    const r = await labHandler(ev("{malformed json", labIp));
    assert.equal(r.statusCode, 400, `lab malformed ${i}: ${r.body}`);
  }
  const validLab = await labHandler(ev(labBody, labIp));
  assert.equal(validLab.statusCode, 200,
    `lab valid after malformed: ${validLab.body}`);
  // Valid requests still rate-limit at the same count in both.
  mockFetch(async () => okJson("OK"));
  const aiIp2 = { "x-nf-client-connection-ip": "10.45.0.3" };
  let last;
  for (let i = 0; i < 61; i++) {
    last = await aiHandler(ev({ task: "ping" }, aiIp2));
  }
  assert.equal(last.statusCode, 429, "ai 61st valid rate-limited");
  mockFetch(async () => labOk());
  const labIp2 = { "x-nf-client-connection-ip": "10.45.0.4" };
  for (let i = 0; i < 61; i++) {
    last = await labHandler(ev(labBody, labIp2));
  }
  assert.equal(last.statusCode, 429, "lab 61st valid rate-limited");
  // rateLimited is functionally identical in both files
  // (comments aside): rejected neither pushes nor refreshes.
  const strip = (src) => {
    const m = src.match(/function rateLimited[\s\S]*?\n\}/);
    return m[0].replace(/\/\/[^\n]*/g, "").replace(/\s+/g, " ");
  };
  const aiSrc = fs.readFileSync(
    path.join(repo, "netlify/functions/ai.js"), "utf8");
  const labSrc = fs.readFileSync(
    path.join(repo, "netlify/functions/lab-scan.js"), "utf8");
  assert.equal(strip(aiSrc), strip(labSrc),
    "rateLimited diverged between ai.js and lab-scan.js");
  const stripClassifier = (src) => {
    const a = src.match(/function isScopedKeyBlock[\s\S]*?\n\}/)[0];
    const b = src.match(/function isDeadUserKey[\s\S]*?\n\}/)[0];
    return (a + b).replace(/\s+/g, " ");
  };
  assert.equal(stripClassifier(aiSrc), stripClassifier(labSrc),
    "dead-key classifier diverged between ai.js and lab-scan.js");
});

console.log(results.join("\n"));
console.log(`\ncorpus: ${corpusPass}/${corpus} probes passed`);
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`${results.length - failed.length}/${results.length} tests passed`);
process.exit(failed.length || corpusPass !== corpus || corpus < 2100 ? 1 : 0);
