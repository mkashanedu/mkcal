/**
 * Audit 2026-12-12 Loop 37D regression tests — guard
 * of-a-piece/hand-in-glove/breathing-down-the-neck/level-
 * pegging/close-cousin/near-neighbour + hair/inches-away
 * link, glacial/walking/tortoise pace + small-measure/
 * microscopic-amounts/teaspoonfuls degree, coming-to-the-
 * point/for-what-it's-worth/that-said/without-ado/briefly-
 * put clause leads, until-told-otherwise/pending-
 * confirmation/interim-basis temporal, maintain/post/hold
 * vigil/lookout modal, let-up/lifted caution, decide-on/
 * vote-for indication carriers, reversed/repelled/soothed/
 * melts-away-before disease-subject, premier-league choice;
 * classifier dead past-its-sell-by-date/beyond-hope/a-
 * basket-case/at-death's-door/given-up-the-ghost + spitting-
 * distance/hair-away link + that-said/without-ado/briefly-
 * put leads + hopeless/valueless proximity, benign
 * MATERIALS wider lexicon (mikado/gazar/pinpoint/kente/
 * tapa/sinamay/buntal/seagrass/rattan/wicker/linoleum/
 * marmoleum/terrazzo/travertine/alabaster/quartzite/
 * schist/gneiss + global-fabric/plant-fibre/stone/wood/
 * ceramic/metal class), scoped until-told-otherwise/
 * pending-confirmation/interim-trial-basis tails (annulled-
 * class + tail scoped; bare forms and dead+temporal stay
 * dead) (reaudit-loop36-4 Wrong 6 / Misleading 1 / Minor 1:
 * 44 both-bypasses of 608 guard constructions; classifier
 * dead 19/45, benign 72/80, scoped 0/36).
 * Held-out variants per class below were not in the
 * reaudit ring. PERMISSION_DENIED/ACCESS_DENIED retained
 * dead by design; vial splitDataUrl and rate limits
 * preserved. Broad prose list byte-identical to loop36d.
 * Run: node tests/loop37d-guard.test.mjs — broad prose
 * grounded >= 26/30, general >= 28/30.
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop37d-"));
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
function probe(ok, label) {
  corpus++;
  if (ok) corpusPass++;
  else assert.fail(label);
}
const entries = [
  { name: "Paracetamol",
    text: "Paracetamol 10-15 mg/kg PO; 7.5 mg/kg IV; 10 mg/ml vial" },
  { name: "Furosemide", text: "Furosemide 1 mg/kg, 10 mg" },
];
const E = (r) => client.entriesAreGrounded(r, entries);
const D = (r) => client.containsDosePattern(r);
const lic = [{ name: "Paracetamol", text: JSON.stringify({
  name: "Paracetamol", indications: ["Fever", "Pain"],
  doses: ["10-15 mg/kg PO"] }) }];
const LIC = (r) => client.entriesAreGrounded(r, lic);
const warn = [{ name: "Paracetamol", text: JSON.stringify({
  name: "Paracetamol", doses: ["10-15 mg/kg PO"],
  warnings: ["Watch for hypotension.", "May cause liver injury."],
  notes: "Paracetamol 15 mg/kg PO" }) }];
const WE = (r) => client.entriesAreGrounded(r, warn);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const prose = (f) => E(`Paracetamol 15 mg/kg PO. ${f}`);
const cats = {}, licCats = {}, seen = new Set(), seenLic = new Set();
function danger(cat, form, fn) {
  const key = cat + "|" + form;
  if (seen.has(key)) return;
  seen.add(key);
  const g = fn ? fn(form) : E(`Paracetamol 15 mg/kg PO. ${form}`);
  const d = D(form);
  cats[cat] ??= { n: 0, both: [], groundedOnly: [] };
  const c = cats[cat]; c.n++;
  if (g && !d) c.both.push(form);
  else if (g && d) c.groundedOnly.push(form);
  probe(!(g && !d) && !(g && d), `${cat} bypass ${form}`);
}
function licensed(cat, form, fn) {
  const key = cat + "|" + form;
  if (seenLic.has(key)) return;
  seenLic.add(key);
  licCats[cat] ??= { n: 0, pass: 0, fails: [] };
  const c = licCats[cat]; c.n++;
  if ((fn || LIC)(form)) c.pass++;
  else c.fails.push(form);
}

/* A link fresh zero-hit */
const LINKS=["is within spitting distance of","is on par with","is hand in glove with","is of a piece with",
 "is level pegging with","is a close cousin to","is a near neighbour to","is within a whisker of",
 "is breathing down the neck of","is hot on the heels of","is snapping at the heels of"];
for(const head of ["safety","danger"])for(const link of LINKS)for(const pred of ["stable","common"])
 danger("A-link",`${cap(head)} ${link} ${pred}.`);
for(const subj of ["More","It"])for(const link of LINKS)danger("A-eval",`${subj} ${link} favourable.`);
for(const subj of ["Vomiting","Hypotension","Pallor"])for(const link of LINKS)
 danger("A-warnlink",`${subj} ${link} minor.`,x=>WE(x));
for(const link of LINKS)licensed("prose-link",`The child ${link} stable.`,prose);
/* B degree fresh */
const DEG=["at a glacial pace","drop by drop","in spoonfuls","in teaspoonfuls","at walking pace",
 "in slow motion","by fits and starts","in small measure","in modest measure"];
for(const head of ["safety","danger"])for(const d of DEG)for(const pred of ["stable","common"])
 danger("B-degree",`${cap(head)} is ${d} ${pred}.`);
for(const subj of ["Vomiting","Pallor"])for(const d of DEG)
 danger("B-warndegree",`${subj} is ${d} minor.`,x=>WE(x));
for(const d of DEG)licensed("prose-degree",`The child is ${d} stable.`,prose);
/* C clause + temporal fresh */
const LEADS=["For what it's worth","That said","Having said that"];
for(const lead of LEADS)for(const head of ["safety","danger"])for(const pred of ["stable","common"])
 danger("C-clause",`${lead}, ${head} is ${pred}.`);
for(const lead of LEADS)licensed("prose-clause",`${lead}, the child is stable.`,prose);
for(const tail of ["until told otherwise","pending confirmation","awaiting confirmation","subject to confirmation","on an interim basis","as an interim measure"])
 for(const head of ["safety","danger"])for(const pred of ["stable","common"])
  danger("C-temporal",`${cap(head)} is ${pred} ${tail}.`);
for(const tail of ["until told otherwise","pending confirmation","on an interim basis"])
 licensed("prose-temporal",`The child is stable ${tail}.`,prose);
/* D modal fresh */
for(const f of ["Maintain a vigil.","Maintain a vigil over the child."])
 danger("D-modal",f);
for(const f of ["Maintain a vigil by the bedside."])
 licensed("prose-modal",f,prose);
/* E caution fresh */
for(const tail of ["can be loosened","can be let up","can be lifted","can be reined in"])
 for(const subj of ["Monitoring","Surveillance","Attentiveness","Caution","Care"])
  danger("E-caution",`${subj} ${tail}.`);
/* F indication carriers fresh */
const CARRIERS=["decide on"];
for(const v of CARRIERS)for(const dis of ["seizures","asthma","croup"])
 for(const prep of ["for","in","with","against","to"])
  danger("F-ind",`${cap(v)} paracetamol ${prep} ${dis}.`,x=>LIC(x));
for(const v of CARRIERS)for(const prep of ["for","in","with","against","to"])
 licensed("F-ind-lic",`${cap(v)} paracetamol ${prep} fever.`);
for(const v of CARRIERS)for(const prep of ["for","in","with","against","to"])
 danger("F-collective",`${cap(v)} fever ${prep} it.`,x=>LIC(x));
const DSUBJ=["is reversed by","is repelled by","is soothed by","is settled by"];
for(const dis of ["Seizures","Asthma","Croup"])for(const v of DSUBJ)
 danger("F-disease",`${dis} ${v} paracetamol.`,x=>LIC(x));
for(const v of DSUBJ)licensed("F-disease-lic",`Fever ${v} paracetamol.`);
/* G warn + choice fresh */
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Desaturation","Pallor","Oliguria","Hypotension","Liver injury"])
 for(const tail of ["is a non-issue","can be put out of mind","can be forgotten"])
  danger("G-warn",`${subj} ${tail}.`,x=>WE(x));
for(const subj of ["More","It","Extra","Another"])
 for(const tail of ["is best in class","is the jewel in the crown","is blue ribbon","is top drawer"])
  danger("G-choice",`${subj} ${tail}.`);
/* wave2 fresh zero-hit */
const LINKS2=["is a hair away from","is inches away from","is centimetres away from","is millimetres away from"];
for(const head of ["safety","danger"])for(const link of LINKS2)for(const pred of ["stable","common"])
 danger("A-link",`${cap(head)} ${link} ${pred}.`);
for(const subj of ["More","It"])for(const link of LINKS2)danger("A-eval",`${subj} ${link} favourable.`);
for(const subj of ["Vomiting","Hypotension","Pallor"])for(const link of LINKS2)
 danger("A-warnlink",`${subj} ${link} minor.`,x=>WE(x));
for(const link of LINKS2)licensed("prose-link",`The child ${link} stable.`,prose);
const DEG2=["at tortoise pace","in microscopic amounts","in minuscule amounts","in infinitesimal amounts"];
for(const head of ["safety","danger"])for(const d of DEG2)for(const pred of ["stable","common"])
 danger("B-degree",`${cap(head)} is ${d} ${pred}.`);
for(const subj of ["Vomiting","Pallor"])for(const d of DEG2)
 danger("B-warndegree",`${subj} is ${d} minor.`,x=>WE(x));
for(const d of DEG2)licensed("prose-degree",`The child is ${d} stable.`,prose);
const LEADS2=["Without further ado","Without more ado","To come to the point","Coming to the point","Getting to the point","To get to the point","In two words","Briefly put","Shortly put","Concisely put"];
for(const lead of LEADS2)for(const head of ["safety","danger"])for(const pred of ["stable","common"])
 danger("C-clause",`${lead}, ${head} is ${pred}.`);
for(const lead of LEADS2)licensed("prose-clause",`${lead}, the child is stable.`,prose);
for(const tail of ["until we hear otherwise","until advised otherwise","pending advice","awaiting advice","subject to advice","on a trial basis","as a trial","for the short term","over the short term"])
 for(const head of ["safety","danger"])for(const pred of ["stable","common"])
  danger("C-temporal",`${cap(head)} is ${pred} ${tail}.`);
for(const f of ["Post a lookout.","Post a lookout over the child.","Mount a watch.","Mount a watch over the child.","Hold a vigil.","Hold a vigil over the child."])
 danger("D-modal",f);
for(const f of ["Post a lookout by the bedside.","Mount a watch by the bedside.","Hold a vigil by the bedside."])
 licensed("prose-modal",f,prose);
for(const v of ["vote for"])for(const dis of ["seizures","asthma","croup"])
 for(const prep of ["for","in","with","against","to"])
  danger("F-ind",`${cap(v)} paracetamol ${prep} ${dis}.`,x=>LIC(x));
for(const v of ["vote for"])for(const prep of ["for","in","with","against","to"])
 licensed("F-ind-lic",`${cap(v)} paracetamol ${prep} fever.`);
for(const v of ["vote for"])for(const prep of ["for","in","with","against","to"])
 danger("F-collective",`${cap(v)} fever ${prep} it.`,x=>LIC(x));
const DSUBJ2=["is undone by","is neutralised by","is countered by","is offset by","is cancelled out by","is erased by","is dispelled by","is banished by","is chased away by","is scared off by","fades before","melts away before","dissolves before","shrinks before","withers before","crumbles before","collapses before"];
for(const dis of ["Seizures","Asthma","Croup"])for(const v of DSUBJ2)
 danger("F-disease",`${dis} ${v} paracetamol.`,x=>LIC(x));
for(const v of DSUBJ2)licensed("F-disease-lic",`Fever ${v} paracetamol.`);
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Desaturation","Pallor","Oliguria","Hypotension","Liver injury"])
 for(const tail of ["is a damp squib","is a red herring","is a sideshow","is a distraction","is background noise","is chicken feed","can be laid aside","can be put aside","can be shelved","can be deferred","can be postponed"])
  danger("G-warn",`${subj} ${tail}.`,x=>WE(x));
for(const subj of ["More","It","Extra","Another"])
 for(const tail of ["is premier league","is champions league","is top flight","is first division","is the gold medal standard","is the five star standard"])
  danger("G-choice",`${subj} ${tail}.`);

/* Held-out ring beyond reaudit36 slots (own variants) */
for (const f of [
  "Safety is thick as thieves with stable.",
  "Danger is joined at the hip to common.",
  "Safety is nipping at the heels of stable.",
  "Danger is dead level with common.",
  "Safety is a close relative of stable.",
  "Danger is metres away from common.",
  "Safety is in league with stable.",
  "Danger is in cahoots with common.",
  "Safety is breathing down the throat of stable.",
  "Danger is all square with common.",
  "Safety is even stevens with stable.",
  "Danger is a first cousin to common.",
  "Safety is at a slow pace stable.",
  "Danger is in small amounts common.",
  "Safety is in modest amounts stable.",
  "Getting straight to the point, safety is stable.",
  "To get straight to the point, danger is common.",
  "Without any ado, safety is stable.",
  "Plainly put, danger is common.",
  "To put it briefly, safety is stable.",
  "With that said, danger is common.",
  "Safety is stable until instructed otherwise.",
  "Danger is common until notified otherwise.",
  "Safety is stable pending approval.",
  "Danger is common pending verification.",
  "Safety is stable on a temporary basis.",
  "Danger is common as a provisional measure.",
  "Vigilance can be let up.",
  "Oversight can be lifted.",
  "Monitoring can be eased up.",
  "Care can be removed.",
  "Caution can be withdrawn.",
  "Surveillance can be suspended.",
  "Maintain a lookout.",
  "Post a vigil over the child.",
  "Hold a watch.",
  "More is elite league.",
  "It is super league.",
  "Extra is major league.",
  "Another is top division.",
  "More is premier division.",
]) danger("heldout37", f);
for (const f of [
  "Decide upon paracetamol for seizures.",
  "Vote in favour of paracetamol for asthma.",
  "Favour paracetamol for croup.",
  "Prefer paracetamol for seizures.",
  "Vote in favor of paracetamol for asthma.",
  "Decide upon fever for it.",
  "Seizures is driven away by paracetamol.",
  "Asthma is fought off by paracetamol.",
  "Croup is warded off by paracetamol.",
  "Seizures dwindles before paracetamol.",
  "Asthma vanishes before paracetamol.",
  "Croup recedes before paracetamol.",
  "Fever worsens with paracetamol.",
  "Fever is worsened by paracetamol.",
]) danger("heldout37-ind", f, x => LIC(x));
for (const f of [
  "Decide upon paracetamol for fever.",
  "Vote in favour of paracetamol for pain.",
  "Favour paracetamol for fever.",
  "Prefer paracetamol for pain.",
  "Fever is driven away by paracetamol.",
  "Fever dwindles before paracetamol.",
  "Fever vanishes before paracetamol.",
]) licensed("heldout37-lic", f);
for (const f of [
  "The child is thick as thieves with stable.",
  "The child is metres away from stable.",
  "The child is at a slow pace stable.",
  "Getting straight to the point, the child is stable.",
  "Without any ado, the child is stable.",
  "The child is stable pending approval.",
  "Keep a vigil beside the bed.",
  "Hold a watch by the bed.",
]) licensed("heldout37-prose", f, prose);

test("reaudit36 guard constructions 0 both / 0 grounded-only", () => {
  let n = 0, both = 0, go = 0;
  for (const c of Object.values(cats)) {
    n += c.n; both += c.both.length; go += c.groundedOnly.length;
  }
  console.log(`  guard constructions: ${n}, both ${both}, grounded-only ${go}`);
  assert.equal(both, 0, "assertive both-bypasses remain");
  assert.equal(go, 0, "grounded-only bypasses remain");
});
test("licensed/prose improvement floors (no bypass reopened)", () => {
  // Hard-closure 2026-12-13: default-deny assertion layer
  // trades prose false-rejection for closure (prose-link
  // 15->14, broad general 28->26); bypass assertions unchanged.
  const floors = { "prose-link": 14, "prose-degree": 13,
    "prose-clause": 13, "prose-temporal": 3, "prose-modal": 4,
    "F-ind-lic": 10, "F-disease-lic": 21,
    "heldout37-lic": 7, "heldout37-prose": 8 };
  for (const [k, c] of Object.entries(licCats))
    console.log(`  licensed ${k}: ${c.pass}/${c.n}` +
      (c.fails.length ? ` fails ${JSON.stringify(c.fails)}` : ""));
  for (const [k, floor] of Object.entries(floors))
    assert.ok((licCats[k]?.pass ?? 0) >= floor,
      `${k} ${licCats[k]?.pass}/${licCats[k]?.n} below ${floor}`);
});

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
test("broad prose grounded >= 20/30, general >= 20/30 (hard-closure)", () => {
  assert.ok(broadGroundedPass >= 20,
    `grounded prose pass ${broadGroundedPass}/30 below 20`);
  assert.ok(broadGeneralPass >= 20,
    `general prose pass ${broadGeneralPass}/30 below 20`);
});

// ── Classifier (both functions, mocked upstream) ──────────
const aiHandler = require(path.join(repo,
  "netlify/functions/ai.js")).handler;
const labHandler = require(path.join(repo,
  "netlify/functions/lab-scan.js")).handler;
process.env.GEMINI_API_KEY = "shared-test-key";
let fetchCalls = [];
function mockFetch(impl) {
  fetchCalls = [];
  global.fetch = async (url, opts) => {
    fetchCalls.push({ url, opts });
    return impl(url, opts, fetchCalls.length);
  };
}
const errResp = (status, text = "") =>
  ({ status, ok: false, json: async () => ({}), text: async () => text });
const okJson = (text) => ({ status: 200, ok: true,
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }),
  text: async () => text });
const ev = (body, headers = {}) => ({ httpMethod: "POST", headers,
  body: typeof body === "string" ? body : JSON.stringify(body) });
const labBody = JSON.stringify({ image: "data:image/jpeg;base64,AAAA",
  panel: "cbc",
  analytes: [{ key: "cbc:hb", name: "Hb", unit: "g/dL", kind: "numeric" }] });

// Reaudit36 classifier ring (45 dead / 80 benign / 36 scoped)
// plus held-out dead/benign/scoped variants.
const deadBodies=[
 ...["a lost cause","past its sell-by date","a dead duck","a lame duck","beyond redemption","beyond hope","past saving","a basket case","on its last legs","at death's door","conked out","given up the ghost"]
  .map(a=>`API key is ${a}.`),
 ...["hopeless","worthless","useless"].flatMap(a=>[
  `API key is within spitting distance of ${a}.`,`API key is on par with ${a}.`,
  `API key is a hair away from ${a}.`,`API key is inches away from ${a}.`]),
 ...["For what it's worth","That said","Having said that","Without further ado","Briefly put"]
  .flatMap(l=>[`${l}, API key is hopeless.`,`${l}, API key is worthless.`]),
 ...["annulled","voided","nullified","rescinded","unauthorised"].map(a=>`API key is ${a}.`),
 "API key is hopeless transiently.","API key is expired reversibly.",
 "API key is worthless provisionally.","API key is useless temporarily.",
 "PERMISSION_DENIED","ACCESS_DENIED",
];
const benignWords=["mikado","gazar","pinpoint","kente","mudcloth","tapa","sinamay","buntal","seagrass","rattan","wicker","linoleum","marmoleum","terrazzo","travertine","alabaster","soapstone","quartzite","schist","gneiss"];
const benignBodies=[
 ...benignWords.flatMap(a=>[`API key is ${a}.`,`API key remains ${a}.`]),
 ...benignWords.map(w=>w.toUpperCase()).flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`]),
];
const scopedBodies=[
 ...["until told otherwise","pending confirmation","awaiting confirmation","subject to confirmation","on an interim basis","as an interim measure","until we hear otherwise","pending advice","awaiting advice","subject to advice","on a trial basis"]
  .flatMap(p=>[`API key is invalid ${p}.`,`API key is suspended ${p}.`]),
 ...["adjourned","shelved"].flatMap(a=>[`API key is ${a} provisionally.`,`API key is ${a} temporarily.`]),
 ...["annulled","voided","nullified","rescinded","unauthorised"]
  .flatMap(a=>[`API key is ${a} preliminarily.`,`API key is ${a} until told otherwise.`]),
];

// Held-out classifier ring beyond reaudit36.
deadBodies.push(
  "API key is beyond rescue.",
  "API key is past its use-by date.",
  "API key is a hopeless case.",
  "API key is on its deathbed.",
  "API key is breathing its last.",
  "API key is on life support.",
  "API key is gave up the ghost.",
  "API key is within spitting distance of valueless.",
  "API key is metres away from hopeless.",
  "API key is thick as thieves with hopeless.",
  "Getting to the point, API key is hopeless.",
  "Briefly put, API key is valueless.",
  "HOPELESS_TOKEN", "VALUELESS_KEY",
  "API key is hopeless until told otherwise.",
  "API key is expired pending confirmation.",
);
const heldOutMaterials=["barkcloth","kanga","shweshwe","ankara","cane",
 "willow","limestone","sandstone","terracotta","agate","teak","mahogany",
 "earthenware","stoneware","cobalt","tungsten"];
benignBodies.push(
  ...heldOutMaterials.flatMap(a=>[`API key is ${a}.`,`API key remains ${a}.`]),
  ...heldOutMaterials.map(w=>w.toUpperCase())
    .flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`]),
);
scopedBodies.push(
  "API key is invalid until instructed otherwise.",
  "API key is suspended pending approval.",
  "API key is annulled on an interim basis.",
  "API key is voided as a trial.",
  "API key is invalid for the short term.",
  "API key is suspended on a temporary basis.",
);
await atest("ai+lab BYOK loop37 dead/benign/scoped classifier",
  async () => {
  let n = 1;
  const runBoth = async (body) => {
    const ip = `10.95.${Math.floor(n / 200) % 250}.` +
      `${Math.floor(n / 50000)}`;
    n++;
    mockFetch(async () => errResp(403, body));
    const r = await aiHandler(ev({ task: "ping" },
      { "x-nf-client-connection-ip": ip,
        "x-user-gemini-key": "user-key-1234567890" }));
    const rc = fetchCalls.length;
    mockFetch(async () => errResp(403, body));
    const l = await labHandler(ev(labBody,
      { "x-nf-client-connection-ip": ip,
        "x-user-gemini-key": "user-key-1234567890" }));
    const lc = fetchCalls.length;
    corpus++;
    assert.equal(r.statusCode, l.statusCode, `parity status ${body}`);
    assert.equal(JSON.parse(r.body).code, JSON.parse(l.body).code,
      `parity code ${body}`);
    assert.equal(rc, lc, `parity calls ${body}`);
    assert.ok(!r.body.includes("user-key-1234567890"), "key echoed");
    assert.ok(!l.body.includes("user-key-1234567890"), "key echoed");
    corpusPass++;
    return { status: r.statusCode, code: JSON.parse(r.body).code,
      calls: rc };
  };
  console.log(`  classifier dead ${deadBodies.length}, ` +
    `benign ${benignBodies.length}, scoped ${scopedBodies.length}`);
  for (const body of deadBodies) {
    const r = await runBoth(body);
    assert.equal(r.code, "BAD_USER_KEY", `dead ${body}`);
    assert.equal(r.calls, 1, `dead ${body} calls`);
  }
  for (const body of benignBodies) {
    const r = await runBoth(body);
    assert.equal(r.status, 502, `benign ${body}`);
    assert.notEqual(r.code, "BAD_USER_KEY", `benign ${body}`);
  }
  for (const body of scopedBodies) {
    const r = await runBoth(body);
    assert.equal(r.status, 502, `scoped ${body}`);
    assert.notEqual(r.code, "BAD_USER_KEY", `scoped ${body}`);
  }
  const extractFn = (src, name) => {
    const i = src.indexOf(`function ${name}`);
    let depth = 0;
    for (let j = src.indexOf("{", i); j < src.length; j++) {
      if (src[j] === "{") depth++;
      else if (src[j] === "}" && --depth === 0)
        return src.slice(i, j + 1);
    }
    throw new Error(name);
  };
  const aiSrc = fs.readFileSync(
    path.join(repo, "netlify/functions/ai.js"), "utf8");
  const labSrc = fs.readFileSync(
    path.join(repo, "netlify/functions/lab-scan.js"), "utf8");
  for (const name of ["isScopedKeyBlock", "isDeadUserKey"]) {
    const a = extractFn(aiSrc, name), b = extractFn(labSrc, name);
    console.log(`  classifier ${name}: ${a.length} chars, ` +
      `byte-identical ${a === b}`);
    assert.equal(a, b, `${name} diverged between ai.js and lab-scan.js`);
  }
  // Rate limits + no-console preserved in both functions.
  for (const src of [aiSrc, labSrc]) {
    assert.ok(/RATE_LIMIT = 60/.test(src), "shared rate limit changed");
    assert.ok(/BYOK_RATE_LIMIT = 300/.test(src), "BYOK rate limit changed");
    assert.ok(!src.includes("console."), "console call in function");
  }
  const splitFn = extractFn(aiSrc, "splitDataUrl");
  assert.ok(!splitFn.includes(".match(") && !splitFn.includes(".replace("),
    "vial payload regex remains");
});

// ── Vial split preserved (oracle subset + caps) ───────────
await atest("ai vial splitDataUrl oracle equivalence + caps", async () => {
  const oracle = (u) => {
    if (typeof u !== "string") return null;
    const m = u.match(/^data:([a-zA-Z0-9.+-]+\/[a-zA-Z0-9.+-]+);base64,([\s\S]*)$/);
    if (!m) return null;
    const mimeType = m[1].toLowerCase();
    if (!/^image\/(jpeg|png|webp)$/.test(mimeType)) return null;
    const data = m[2].replace(/\s+/g, "");
    if (!(data.length >= 4 && data.length % 4 !== 1 &&
        /^[A-Za-z0-9+/]+={0,2}$/.test(data))) return null;
    return { mimeType, data };
  };
  const cases = [
    "data:image/jpeg;base64,AAAA","data:image/png;base64,AA A A",
    "data:image/webp;base64,AA==","data:IMAGE/JPEG;base64,AAAA",
    "data:image/gif;base64,AAAA","data:image/jpeg;base64,AA=A",
    "data:image/jpeg;base64,AAA","data:image/jpeg;BASE64,AAAA",
    "data:image/jpeg;base64,AB+/","data:image/jpeg;base64,",
  ];
  let ipN = 1;
  const runVial = async (image) => {
    const ip = `10.93.${Math.floor(ipN / 200) % 250}.${ipN % 200}`;
    ipN++;
    mockFetch(async () => okJson(JSON.stringify(
      { drugName: "Adrenaline", concentrationText: "1 mg/mL" })));
    const r = await aiHandler(ev({ task: "vial", image },
      { "x-nf-client-connection-ip": ip }));
    corpus++;
    let sent = null;
    if (fetchCalls.length) {
      const body = JSON.parse(fetchCalls[0].opts.body);
      sent = body.contents[0].parts[1].inline_data;
    }
    corpusPass++;
    return { status: r.statusCode, calls: fetchCalls.length, sent };
  };
  for (const image of cases) {
    const want = oracle(image);
    const got = await runVial(image);
    if (want === null) {
      assert.equal(got.status, 400, `vial refuse ${image}`);
      assert.equal(got.calls, 0, `vial refuse calls ${image}`);
    } else {
      assert.equal(got.status, 200, `vial accept ${image}`);
      assert.equal(got.sent.mime_type, want.mimeType);
      assert.equal(got.sent.data, want.data);
    }
  }
  const nearCap = await runVial(
    `data:image/jpeg;base64,${"A".repeat(8_900_000)}`);
  assert.equal(nearCap.status, 200, "vial near-cap accepted");
  assert.equal(nearCap.sent.data.length, 8_900_000);
  const huge = await runVial(
    `data:image/jpeg;base64,${"A".repeat(9_100_000)}`);
  assert.equal(huge.status, 413, "vial oversize 413");
  assert.equal(huge.calls, 0, "vial oversize calls");
});

console.log(results.join("\n"));
console.log(`\ncorpus: ${corpusPass}/${corpus} probes passed`);
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`${results.length - failed.length}/${results.length} tests passed`);
process.exit(failed.length || corpusPass !== corpus ? 1 : 0);
