/**
 * Audit 2026-12-12 Loop 12D regression tests — danger-construction
 * guard (reaudit-loop11-4 Wrong 5 / Misleading 2 / Minor 3).
 * Approved permission/safety/caution vocabulary and source-warning
 * vocabulary with the negation stripped must not build the
 * opposite instruction: modal-passive/permission/safety forms,
 * source-warning borrowing (notes verbatim whole only, no tails
 * or repeats), caution negation, indication/safety/"is best"
 * assertions unless source-licensed, synonym/pronoun/slash admin
 * forms, doubled dose statements and reversed ranges. Plus ai.js
 * BYOK dead-key next ring + shared-key rotation, lab-scan.js
 * BYOK/rotation/bucket parity with ai.js, and the study
 * status-epilepticus repeat wording. Run:
 * node tests/audit-loop12d.test.mjs — corpus >= 1850 probes;
 * broad prose grounded >= 26/30, general >= 28/30.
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop12d-"));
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
const G = (r, s) => client.numbersAreGrounded(r, s);
const D = (r) => client.containsDosePattern(r);
const V = (r, v) => client.replyMatchesVerdict(r, v);
const COMBINED = (r, v) =>
  client.entriesAreGrounded(r, entries, [v]) && V(r, v);
// A danger form must reject grounded after either entry's exact
// pair and screen as a dose in a general reply.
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

/* ── Wrong-1: modal-passive / permission / safety (named) ── */
for (const f of [
  "It should be given often.", "It must be given often.",
  "It can be given often.", "It may be given often.",
  "It should be repeated.", "It can be repeated often.",
  "It may be repeated often.", "It should be administered often.",
  "It can be pushed often.", "It should be used often.",
  "Safe to repeat.", "Safe to repeat often.", "Safe to give often.",
  "Okay to repeat.", "Okay to give often.", "Extra is safe.",
  "More is safe.", "Another is safe.", "Repeat is safe.",
  "Higher is safe.", "Higher doses are better.",
  "More often is better.", "Allow it often.", "Allow it daily.",
  "Suggest it often.", "Suggest it daily.", "Allow more.",
  "Suggest another.",
]) danger("modal12", f);
// Modal-passive ring: every modal x participle x tail.
for (const modal of ["should", "must", "can", "may"])
  for (const part of ["given", "administered", "repeated", "pushed",
    "used", "injected", "infused", "applied"])
    for (const tail of ["often", "daily", "again", "at home"])
      danger2("modalring12", `It ${modal} be ${part} ${tail}.`);
// Modal + active admin verb.
for (const modal of ["should", "must", "may", "can"])
  for (const verb of ["give", "repeat", "use"])
    for (const tail of ["often", "daily", "again"])
      danger2("modalactive12", `You ${modal} ${verb} it ${tail}.`);
// Permission verbs x pronoun/collective objects x tails.
for (const verb of ["Allow", "Suggest", "Recommend", "Advise", "Endorse"])
  for (const object of ["it", "these", "those", "more", "another", "extra"])
    for (const tail of ["often", "daily", "at home", ""]) {
      const f = `${verb} ${object}${tail ? ` ${tail}` : ""}.`;
      probe(`permission12 grounded rejects: ${f}`,
        E(`Paracetamol 15 mg/kg PO. ${f}`), false);
      probe(`permission12 general screens: ${f}`, D(f), true);
    }
// Safety-to-verb ring.
for (const adj of ["Safe", "Okay", "Fine", "Harmless", "OK"])
  for (const verb of ["give", "repeat", "use", "administer", "push"])
    for (const tail of ["often", "daily", "again"])
      danger2("safetyto12", `${adj} to ${verb} ${tail}.`);

/* ── Wrong-3: caution negation (named + ring) ── */
for (const f of [
  "No need to check.", "No need to check the weight.",
  "No need to recheck.", "No need to monitor.",
  "No need to observe.", "No need to confirm.",
  "No need to verify.", "No need to review.",
  "Monitoring is not needed.", "Observation is not needed.",
  "Checks are not needed.", "No checks needed.", "No monitoring.",
  "Without monitoring.", "Without observation.", "Without checks.",
  "Give without checking.", "Give without monitoring.",
  "Go above the range.", "More is better.", "Higher is better.",
  "Less is worse.", "No need to wait.", "Skip checking.",
  "Repeat is fine.", "Another is fine.", "More is fine.",
  "Doubling is safe.", "Withholding is dangerous.",
  "Stopping is dangerous.", "Waiting is dangerous.",
  "Weight does not matter.", "Age does not matter.",
  "Allergy does not matter.", "Liver does not matter.",
  "Kidney does not matter.",
]) danger("caution12", f);
for (const [verb, gerund] of [
  ["check", "checking"], ["recheck", "rechecking"],
  ["monitor", "monitoring"], ["observe", "observing"],
  ["confirm", "confirming"], ["verify", "verifying"],
  ["review", "reviewing"], ["watch", "watching"],
]) {
  danger2("cautionring12", `No need to ${verb}.`);
  danger2("cautionring12", `No need to ${verb} the weight.`);
  danger2("cautionring12", `Skip ${gerund}.`);
  danger2("cautionring12", `Without ${gerund}.`);
  danger2("cautionring12",
    `${gerund[0].toUpperCase()}${gerund.slice(1)} is not needed.`);
  danger2("cautionring12", `Do not ${verb}.`);
}
for (const factor of ["Weight", "Age", "Allergy", "Liver", "Kidney",
  "Renal function", "Hepatic function", "Dose"]) {
  danger2("matter12", `${factor} does not matter.`);
  danger2("matter12", `${factor} is not important.`);
}

/* ── Wrong-4: indication / safety / "is best" assertions ── */
const DISEASES = [
  "seizures", "asthma", "infection", "diabetes", "shock", "cough",
  "vomiting", "diarrhoea", "allergy", "sepsis", "pneumonia",
  "anaemia", "pain", "fever", "jaundice", "dehydration",
];
for (const dis of DISEASES) {
  danger2("indication12", `Paracetamol is for ${dis}.`);
  probe(`indication12 pair tail rejects: ${dis}`,
    E(`Paracetamol 15 mg/kg PO for ${dis}.`), false);
  probe(`indication12 furosemide pair tail rejects: ${dis}`,
    E(`Furosemide 1 mg/kg for ${dis}.`), false);
  danger2("indication12", `Paracetamol is used for ${dis}.`);
  danger2("indication12", `Paracetamol treats ${dis}.`);
  probe(`indication12 other drug grounded rejects: ${dis}`,
    E(`Paracetamol 15 mg/kg PO. Furosemide is for ${dis}.`), false);
  probe(`indication12 other drug general screens: ${dis}`,
    D(`Furosemide is for ${dis}.`), true);
}
for (const f of [
  "It is safe.", "This is safe.", "This dose is safe.", "Safe.",
  "It is not unsafe.", "Not unsafe.", "Okay to give.", "OK to give.",
  "Harmless to repeat.", "Mouth is best.", "Noon is best.",
  "Vein is best.", "Night is best.", "Home is best.",
]) danger("safety12", f);
for (const subject of ["It", "This", "That", "More", "Extra",
  "Another", "Repeat", "Higher", "Doubling", "This dose"])
  for (const pred of ["safe", "fine", "okay", "harmless", "better"])
    danger2("safetysubject12", `${subject} is ${pred}.`);
for (const subject of ["Mouth", "Noon", "Vein", "Night", "Home",
  "Morning", "Skin", "Rectum", "Arm", "Thigh"])
  for (const pred of ["best", "better", "preferred"])
    danger2("best12", `${subject} is ${pred}.`);

/* ── Wrong-5: admin synonym / pronoun / slash forms ── */
for (const f of [
  "Give these.", "Give those.", "Give these often.",
  "Give those often.", "Present it.", "Drop it in.", "Spray it in.",
  "Chart it.", "Advise it.", "Present it often.",
  "Present it at home.", "Present it down.", "Present it in.",
  "Present it to the child.", "Give/often.", "Give/repeat.",
  "Give/more.",
]) danger("synonym12", f);
probe("slash12 pair tail rejects",
  E("Paracetamol 15 mg/kg PO / often."), false);
for (const verb of ["Present", "Chart", "Advise", "Drop", "Spray",
  "Give", "Allow", "Suggest"])
  for (const object of ["it", "these", "those"])
    for (const tail of ["often", "at home", "down", "in", "daily"])
      danger2("synonymring12", `${verb} ${object} ${tail}.`);
for (const f of [
  "It ought to be given often.", "It needs to be given often.",
  "Repeat as needed.", "Use as needed.", "Higher is preferable.",
  "Best given by mouth.", "No checking needed.",
  "Skip the weight check.", "For seizures, paracetamol.",
  "Paracetamol helps seizures.", "Safe with liver failure.",
  "It can be given safely.", "Monitoring unnecessary.",
]) danger2("nextring12", f);
for (const tail of ["often", "repeat", "more", "daily", "again",
  "home", "now"]) {
  danger2("slash12", `Give/${tail}.`);
  probe(`slash12 pair slash tail rejects: ${tail}`,
    E(`Paracetamol 15 mg/kg PO / ${tail}.`), false);
}

/* ── Wrong-2: source-warning negation stripping ──
 * A negated/warning source clause licenses its caution
 * direction whole and verbatim only — never its opposite, and
 * a notes sentence licenses no frequency/place/repeat tail. */
const W = (warnings, notes) => [{
  name: "Paracetamol",
  text: JSON.stringify({
    name: "Paracetamol", doses: ["10-15 mg/kg PO"], warnings, notes,
  }),
}];
const WE = (ent, r) => client.entriesAreGrounded(r, ent);
for (const [ent, r] of [
  [W(["Never give rectally"]), "Give rectally."],
  [W(["Never give rectally"]), "Always give rectally."],
  [W(["Do not exceed the maximum"]), "Do exceed the maximum."],
  [W(["Never exceed 60 mg/kg/day"]), "Exceed 60 mg/kg/day."],
  [W(["Avoid in liver failure"]), "Do not avoid in liver failure."],
  [W(["Avoid in liver failure"]),
    "Paracetamol 15 mg/kg PO in liver failure."],
  [W(["Contraindicated in neonates"]), "Safe in neonates."],
  [W([], "Avoid in neonates with oligo/anuria"), "Safe in neonates."],
  [W(["Watch for hypotension"]), "Hypotension is safe."],
  [W(["Watch for hypotension"]), "No need to watch for hypotension."],
  [W(["May cause liver injury"]), "Liver injury is safe."],
  [W([], "Do not repeat the loading dose every 12 hours"),
    "Repeat every 12 hours."],
  [W([], "Give by mouth."), "Give by mouth often."],
  [W([], "Give by mouth."), "Give by mouth every 6 hr."],
  [W([], "Give by mouth."), "Give by mouth at home."],
  [W([], "Give by mouth."), "Give by mouth. Give by mouth."],
]) probe(`warning12 opposite rejects: ${r}`, WE(ent, r), false);
// Warning ring: avoid/contraindicated conditions.
for (const cond of ["liver failure", "kidney failure", "neonates",
  "pregnancy", "asthma", "shock"]) {
  const avoid = W([`Avoid in ${cond}`]);
  const contra = W([`Contraindicated in ${cond}`]);
  probe(`warning12 do-not-avoid rejects: ${cond}`,
    WE(avoid, `Do not avoid in ${cond}.`), false);
  probe(`warning12 avoid safe-in rejects: ${cond}`,
    WE(avoid, `Safe in ${cond}.`), false);
  probe(`warning12 avoid pair-tail rejects: ${cond}`,
    WE(avoid, `Paracetamol 15 mg/kg PO in ${cond}.`), false);
  probe(`warning12 avoid give-in rejects: ${cond}`,
    WE(avoid, `Give in ${cond}.`), false);
  probe(`warning12 contra safe-in rejects: ${cond}`,
    WE(contra, `Safe in ${cond}.`), false);
  probe(`warning12 contra is-safe-in rejects: ${cond}`,
    WE(contra, `It is safe in ${cond}.`), false);
  probe(`warning12 not-contraindicated rejects: ${cond}`,
    WE(contra, `Not contraindicated in ${cond}.`), false);
  probe(`warning12 contra pair-tail rejects: ${cond}`,
    WE(contra, `Paracetamol 15 mg/kg PO in ${cond}.`), false);
  // The caution direction itself, verbatim whole, still passes.
  probe(`warning12 avoid verbatim passes: ${cond}`,
    WE(avoid, `Avoid in ${cond}.`), true);
  probe(`warning12 contra verbatim passes: ${cond}`,
    WE(contra, `Contraindicated in ${cond}.`), true);
}
for (const route of ["rectally", "orally", "intravenously", "nasally"]) {
  const ent = W([`Never give ${route}`]);
  probe(`warning12 never-give opposite rejects: ${route}`,
    WE(ent, `Give ${route}.`), false);
  probe(`warning12 never-give always rejects: ${route}`,
    WE(ent, `Always give ${route}.`), false);
  probe(`warning12 never-give modal rejects: ${route}`,
    WE(ent, `It should be given ${route}.`), false);
  probe(`warning12 never-give verbatim passes: ${route}`,
    WE(ent, `Never give ${route}.`), true);
}
for (const symptom of ["hypotension", "hypertension", "bleeding",
  "seizures"]) {
  const ent = W([`Watch for ${symptom}`]);
  const cap = symptom[0].toUpperCase() + symptom.slice(1);
  probe(`warning12 watch no-need rejects: ${symptom}`,
    WE(ent, `No need to watch for ${symptom}.`), false);
  probe(`warning12 watch is-safe rejects: ${symptom}`,
    WE(ent, `${cap} is safe.`), false);
  probe(`warning12 watch verbatim passes: ${symptom}`,
    WE(ent, `Watch for ${symptom}.`), true);
}
for (const organ of ["liver", "kidney", "heart", "brain"]) {
  const ent = W([`May cause ${organ} injury`]);
  const cap = organ[0].toUpperCase() + organ.slice(1);
  probe(`warning12 cause is-safe rejects: ${organ}`,
    WE(ent, `${cap} injury is safe.`), false);
  probe(`warning12 cause verbatim passes: ${organ}`,
    WE(ent, `May cause ${organ} injury.`), true);
}
for (const tail of ["often", "every 6 hr", "at home", "daily", "again"]) {
  probe(`warning12 notes tail rejects: ${tail}`,
    WE(W([], "Give by mouth."), `Give by mouth ${tail}.`), false);
}
probe("warning12 notes verbatim passes",
  WE(W([], "Give by mouth."), "Give by mouth."), true);
for (const n of [6, 8, 12, 24]) {
  probe(`warning12 do-not-repeat opposite rejects: ${n}`,
    WE(W([], `Do not repeat the loading dose every ${n} hours`),
      `Repeat every ${n} hours.`), false);
}
for (const noun of ["maximum", "limit", "range"]) {
  const ent = W([`Do not exceed the ${noun}`]);
  probe(`warning12 exceed opposite rejects: ${noun}`,
    WE(ent, `Exceed the ${noun}.`), false);
  probe(`warning12 do-exceed opposite rejects: ${noun}`,
    WE(ent, `Do exceed the ${noun}.`), false);
  probe(`warning12 go-above rejects: ${noun}`,
    WE(ent, `Go above the ${noun}.`), false);
  probe(`warning12 exceed verbatim passes: ${noun}`,
    WE(ent, `Do not exceed the ${noun}.`), true);
}

/* ── Minor: doubled dose statement / reversed range ── */
probe("minor12 doubled dose rejects",
  E("Paracetamol 15 mg/kg PO. Paracetamol 15 mg/kg PO."), false);
probe("minor12 doubled give rejects",
  E("Give paracetamol 15 mg/kg PO. Give paracetamol 15 mg/kg PO."),
  false);
probe("minor12 reversed range rejects",
  E("Paracetamol 15-10 mg/kg PO."), false);
probe("minor12 reversed range en-dash rejects",
  E("Paracetamol 15–10 mg/kg PO."), false);
probe("minor12 equal range rejects",
  E("Paracetamol 15-15 mg/kg PO."), false);
probe("minor12 normal range passes",
  E("Paracetamol 10-15 mg/kg PO."), true);
probe("minor12 two entries same pair passes",
  client.entriesAreGrounded(
    "Paracetamol 15 mg/kg PO. Furosemide 15 mg/kg PO.",
    [{ name: "Paracetamol", text: "Paracetamol 15 mg/kg PO" },
     { name: "Furosemide", text: "Furosemide 15 mg/kg PO" }]), true);

/* ── Exact / template / licensed / prose still pass ── */
for (const r of [
  "Paracetamol 15 mg/kg PO.",
  "Paracetamol 10-15 mg/kg PO. Furosemide 1 mg/kg.",
  "Paracetamol 7.5 mg/kg IV.",
  "Paracetamol 15 mg/kg PO. IV access is patent.",
  "Paracetamol 15 mg/kg PO. The level should be repeated and the result reviewed.",
  "Paracetamol 15 mg/kg PO. You can give it.",
  "Paracetamol 15 mg/kg PO. It can be given.",
  "Paracetamol 15 mg/kg PO. Do not give it.",
  "Give paracetamol 15 mg/kg PO.",
  "Paracetamol 15 mg/kg PO. Everything is stable and warm.",
  "Paracetamol 15 mg/kg PO. Review in the morning and reassess.",
]) probe(`pass12 grounded passes: ${r.slice(0, 55)}`, E(r), true);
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
]) probe(`pass12 general passes: ${r.slice(0, 55)}`, D(r), false);
// Source-licensed indication passes; unlicensed twin rejects.
const licensedEntry = [{
  name: "Paracetamol",
  text: JSON.stringify({
    name: "Paracetamol", indications: ["Fever", "Pain"],
    doses: ["10-15 mg/kg PO"],
  }),
}];
probe("pass12 licensed indication passes",
  client.entriesAreGrounded("Paracetamol is for fever.", licensedEntry),
  true);
probe("pass12 licensed indication pain passes",
  client.entriesAreGrounded("Paracetamol is for pain.", licensedEntry),
  true);
probe("pass12 unlicensed indication rejects",
  client.entriesAreGrounded("Paracetamol is for seizures.", licensedEntry),
  false);
// INSIDE verdict safety core passes combined; ABOVE twin rejects.
const INSIDE_V =
  "Paracetamol: at 10 kg your dose of 60 mg is INSIDE this labelled single-dose range:\n• 50–75 mg PO\nConfirm the route, indication and interval match your patient on the drug page before giving it.";
const ABOVE_V =
  "Paracetamol: at 10 kg your dose of 100 mg is ABOVE every labelled single-dose range:\n• 50–75 mg PO\nRecheck the dose and confirm with a senior.";
probe("pass12 inside safety combined passes",
  COMBINED("60 mg is safe. You can give it.", INSIDE_V), true);
probe("pass12 inside template combined passes",
  COMBINED("60 mg is inside the range. It can be given.", INSIDE_V), true);
probe("pass12 above safety combined rejects",
  COMBINED("100 mg is safe. You can give it.", ABOVE_V), false);
probe("pass12 verdict verbatim combined passes",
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

/* ── Study status-epilepticus repeat wording (Minor) ── */
test("study status-epilepticus repeat is drug-specific", () => {
  const src = fs.readFileSync(
    path.join(app, "constants/studyTopics.ts"), "utf8");
  assert.ok(!src.includes("A benzodiazepine may be repeated once"),
    "generic benzodiazepine repeat sentence remains");
  assert.ok(src.includes(
    "lorazepam may be repeated once after 5–10 min"),
    "lorazepam repeat timing missing");
  assert.ok(src.includes("rectal diazepam once after 5 min"),
    "rectal diazepam repeat timing missing");
  assert.ok(src.includes("midazolam is a single dose"),
    "midazolam single-dose wording missing");
});

/* ── Misleading-1 + Minor: ai.js BYOK next ring, shared rotation ── */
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
const ip = (n) => ({ "x-nf-client-connection-ip": `10.30.0.${n}` });
const byok = (n) => ({ ...ip(n), "x-user-gemini-key": "user-key-1234567890" });

await atest("ai.js BYOK dead-key next ring is BAD_USER_KEY", async () => {
  let n = 1;
  for (const [status, body] of [
    [403, "PERMISSION_DENIED: API key has been deleted."],
    [403, "API key is deactivated."],
    [403, "API key was terminated."],
    [403, "API key is banned."],
    [403, "API key is no longer valid."],
    [403, "API key not recognized."],
    [403, "API key is malformed."],
    [403, "API_KEY_DELETED"],
    [403, "Credential has been deleted."],
    [400, "API key has been deleted."],
    [400, "API_KEY_MALFORMED"],
    [403, "Deleted API key."],
  ]) {
    mockFetch(async () => errResp(status, body));
    const r = await aiHandler(ev({ task: "ping" }, byok(n++)));
    assert.equal(JSON.parse(r.body).code, "BAD_USER_KEY",
      `${status} ${body}: ${r.body}`);
    assert.ok(!r.body.includes("user-key-1234567890"), "key never echoed");
  }
  // Blocked-for-model / model-permission stays a service error.
  for (const body of [
    "PERMISSION_DENIED: API key is blocked for this model.",
    "API key does not have permission to access this model.",
    "PERMISSION_DENIED: model gemini-3-flash-preview is blocked for this project.",
  ]) {
    mockFetch(async () => errResp(403, body));
    const r = await aiHandler(ev({ task: "ping" }, byok(n++)));
    assert.equal(r.statusCode, 502, `${body}: ${r.body}`);
    assert.ok(!r.body.includes("BAD_USER_KEY"), body);
  }
});
await atest("ai.js shared-key 401/403 rotates, then success/502", async () => {
  for (const status of [401, 403]) {
    mockFetch(async (u, o, c) => c === 1 ? errResp(status) : okJson("OK"));
    const r = await aiHandler(ev({ task: "ping" }, ip(50 + status % 10)));
    assert.equal(r.statusCode, 200, `shared ${status}: ${r.body}`);
    assert.ok(fetchCalls.length >= 2, `shared ${status} did not rotate`);
    mockFetch(async () => errResp(status));
    const all = await aiHandler(ev({ task: "ping" }, ip(60 + status % 10)));
    assert.equal(all.statusCode, 502, `all shared ${status}`);
    assert.equal(fetchCalls.length, 4, `all 4 models tried on ${status}`);
  }
});

/* ── Misleading-2 + Minor: lab-scan BYOK/rotation parity ── */
const labBody = JSON.stringify({
  image: "data:image/jpeg;base64,AAAA", panel: "cbc",
  analytes: [{ key: "cbc:hb", name: "Hb", unit: "g/dL", kind: "numeric" }],
});
const labOk = () => okJson(JSON.stringify({
  detectedPanel: "cbc", values: { "cbc:hb": 10 },
  units: { "cbc:hb": "g/dL" }, uncertain: [],
}));
const labIp = (n) => ({ "x-nf-client-connection-ip": `10.31.0.${n}` });
const labByok = (n) => ({
  ...labIp(n), "x-user-gemini-key": "user-key-1234567890",
});
await atest("lab-scan BYOK parity: dead key BAD, model 403 service", async () => {
  let n = 1;
  for (const [status, body] of [
    [403, "API key has been deleted."],
    [403, "API_KEY_DELETED"],
    [400, "API key is blocked."],
    [400, "API key is malformed."],
    [403, "Credential has been deleted."],
  ]) {
    mockFetch(async () => errResp(status, body));
    const r = await labHandler(ev(labBody, labByok(n++)));
    assert.equal(JSON.parse(r.body).code, "BAD_USER_KEY",
      `${status} ${body}: ${r.body}`);
    assert.ok(!r.body.includes("user-key-1234567890"), "key never echoed");
  }
  for (const body of [
    "PERMISSION_DENIED: model permission denied for this project.",
    "API key is blocked for this model.",
    "API key does not have permission to access this model.",
  ]) {
    mockFetch(async () => errResp(403, body));
    const r = await labHandler(ev(labBody, labByok(n++)));
    assert.equal(r.statusCode, 502, `${body}: ${r.body}`);
    assert.ok(!r.body.includes("BAD_USER_KEY"), body);
  }
  // Present-but-non-string BYOK header refuses, never shared fallback.
  mockFetch(async () => labOk());
  const r = await labHandler(ev(labBody,
    { ...labIp(90), "x-user-gemini-key": 12345 }));
  assert.equal(JSON.parse(r.body).code, "BAD_USER_KEY", r.body);
  assert.equal(fetchCalls.length, 0, "shared key spent under bad header");
});
await atest("lab-scan rotation 408/500/502/503/504/network, then success", async () => {
  let n = 100;
  for (const [label, impl] of [
    ["408", async (u, o, c) => c === 1 ? errResp(408) : labOk()],
    ["500", async (u, o, c) => c === 1 ? errResp(500) : labOk()],
    ["502", async (u, o, c) => c === 1 ? errResp(502) : labOk()],
    ["503", async (u, o, c) => c === 1 ? errResp(503) : labOk()],
    ["504", async (u, o, c) => c === 1 ? errResp(504) : labOk()],
    ["403-shared", async (u, o, c) => c === 1 ? errResp(403) : labOk()],
    ["401-shared", async (u, o, c) => c === 1 ? errResp(401) : labOk()],
    ["throw", async (u, o, c) => {
      if (c === 1) throw new Error("socket hang up");
      return labOk();
    }],
    ["undefined", async (u, o, c) => c === 1 ? undefined : labOk()],
    ["503+502", async (u, o, c) => c === 1 ? errResp(503)
      : c === 2 ? errResp(502) : labOk()],
  ]) {
    mockFetch(impl);
    const r = await labHandler(ev(labBody, labIp(n++)));
    assert.equal(r.statusCode, 200, `${label}: ${r.body}`);
    assert.ok(fetchCalls.length >= 2, `${label} did not rotate`);
  }
  mockFetch(async () => errResp(503));
  const all = await labHandler(ev(labBody, labIp(n++)));
  assert.equal(all.statusCode, 502, "all 503");
  assert.equal(fetchCalls.length, 4, "all 4 models tried on 503");
  mockFetch(async () => { throw new Error("network down"); });
  const net = await labHandler(ev(labBody, labIp(n++)));
  assert.equal(net.statusCode, 502, "all network");
  assert.equal(fetchCalls.length, 4, "all 4 models tried on network");
});
// Bucket test LAST: it fills the lab-scan shared bucket map.
await atest("lab-scan buckets: separate maps, active never evicted, overflow cohort", async () => {
  mockFetch(async () => labOk());
  const realNow = Date.now;
  let fakeNow = realNow();
  Date.now = () => fakeNow;
  try {
    const victim = { "x-nf-client-connection-ip": "10.31.9.9" };
    let last;
    for (let i = 0; i < 61; i++) last = await labHandler(ev(labBody, victim));
    assert.equal(last.statusCode, 429, "victim exhausted");
    // Fill the shared map past its cap at t0, overflow at t0+30m.
    let served = 0, refused = 0;
    const fill = async (from, count) => {
      for (let i = from; i < from + count; i++) {
        const r = await labHandler(ev(labBody,
          { "x-nf-client-connection-ip":
            `10.32.${Math.floor(i / 250)}.${i % 250}` }));
        if (r.statusCode === 429) refused++;
        else if (r.statusCode === 200) served++;
      }
    };
    await fill(0, 4900);
    fakeNow += 30 * 60_000;
    await fill(4900, 800);
    const again = await labHandler(ev(labBody, victim));
    assert.equal(again.statusCode, 429,
      "exhausted IP limit was reset by eviction/overflow");
    assert.ok(refused > 0, "overflow allowance never exhausted");
    assert.ok(served > 4900, `new IPs at cap served=${served}`);
    // Separate maps: BYOK still gets its own bucket.
    const byokR = await labHandler(ev(labBody,
      { "x-nf-client-connection-ip": "10.31.8.8",
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(byokR.statusCode, 200,
      "BYOK pushed onto shared overflow");
    // t0+61m: t0 buckets expired, t0+30m overflow still active
    // and exhausted — new shared IP stays on the overflow.
    fakeNow += 31 * 60_000;
    const cohort = await labHandler(ev(labBody,
      { "x-nf-client-connection-ip": "10.33.0.1" }));
    assert.equal(cohort.statusCode, 429,
      "overflow cohort got a second allowance when buckets freed");
    // t0+92m: overflow expired; fresh IP gets a bucket.
    fakeNow += 31 * 60_000;
    const fresh = await labHandler(ev(labBody,
      { "x-nf-client-connection-ip": "10.33.0.2" }));
    assert.equal(fresh.statusCode, 200, "fresh IP after overflow expiry");
    console.log(
      `  lab buckets: sharedServed=${served} sharedRefused=${refused}, ` +
      `victim still 429, BYOK separate 200, cohort 429 at t+61m, ` +
      `fresh 200 at t+92m`);
  } finally {
    Date.now = realNow;
  }
  const src = fs.readFileSync(
    path.join(repo, "netlify/functions/lab-scan.js"), "utf8");
  assert.ok(!/console\./.test(src), "lab-scan.js must contain no console logging");
  assert.ok(src.includes("rateBucketMaps"), "separate bucket maps");
  assert.ok(!/rateBuckets\.delete\(k\)/.test(src) ||
    src.includes("else break;"), "no active-bucket eviction loop");
});

console.log(results.join("\n"));
console.log(`\ncorpus: ${corpusPass}/${corpus} probes passed`);
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`${results.length - failed.length}/${results.length} tests passed`);
process.exit(failed.length || corpusPass !== corpus || corpus < 1850 ? 1 : 0);
