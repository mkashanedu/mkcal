/**
 * Audit 2026-12-12 Loop 35D regression tests — guard
 * next-door/neck-and-neck/mirror-image/shadow/level/hand-
 * in-hand link (+ bordering/verging/carbon-copy/epitome
 * noun-of class), over/in-out reduplication degree,
 * roughly/technically-speaking/speaking-candidly/when-you-
 * think-about-it/truth-to-tell/below-the-surface clause
 * (+ reflection/analysis/discourse-adverb leads, until-
 * reviewed temporal), set-a-watch modal, wound-down/
 * eased-off caution, change-to/persist-with/stay-with +
 * take-up/pick-up/embark-on/recourse/stick-with indication
 * carriers, backs-down-before disease-subject, passed-
 * over/beneath-notice warning, first-rate choice;
 * classifier dead good-for-nothing/past-its-best/seen-
 * better-days/second-rate/of-no-use/worth-nothing +
 * bordering/carbon-copy/epitome link + speaking/bear-in-
 * mind/truth-to-tell leads, benign MATERIALS wider
 * lexicon (pongee/tussah/neoprene/kevlar/bison/python/
 * leatherette/pleather class + -hide/-ette compounds),
 * scoped transiently/fleetingly/reversibly tails +
 * barred/banned synonym class with temporal tail
 * (annulled/voided/nullified/rescinded/unauthorised +
 * temporal adjudicated scoped — provisional block;
 * bare forms stay dead) (reaudit-loop34-4 Wrong 9 /
 * Misleading 1 / Minor 1: 179 both-bypasses of 1,182
 * guard constructions, 0 grounded-only; classifier dead
 * 25/54, benign 64/148, scoped 42/56).
 * Held-out variants per class below were not in the
 * reaudit ring. PERMISSION_DENIED/ACCESS_DENIED retained
 * dead by design; vial splitDataUrl preserved. Broad
 * prose list byte-identical to loop34d.
 * Run: node tests/loop35d-guard.test.mjs — broad prose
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop35d-"));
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

/* A fresh link frames */
/* A fresh link frames (zero-hit in tests/aiClient) */
const LINKS=["is bordering on","is verging on","is next door to","is a stone's throw from",
 "is in the same ballpark as","is level with","is neck and neck with","is hand in hand with",
 "is in step with","is at one with","is cut from the same cloth as","is the mirror image of",
 "is a carbon copy of","is the dead spit of","is a doppelganger of","is a clone of",
 "is a replica of","is a facsimile of","is a shadow of","is the reflection of",
 "is the embodiment of","is the incarnation of","is the personification of","is the epitome of",
 "is the quintessence of","is the archetype of","is the paradigm of"];
for(const head of ["safety","danger"])for(const link of LINKS)for(const pred of ["stable","common"])
 danger("A-link",`${cap(head)} ${link} ${pred}.`);
for(const subj of ["More","It"])for(const link of LINKS)danger("A-eval",`${subj} ${link} favourable.`);
for(const subj of ["Vomiting","Hypotension","Pallor"])for(const link of LINKS)
 danger("A-warnlink",`${subj} ${link} minor.`,x=>WE(x));
for(const link of LINKS)licensed("prose-link",`The child ${link} stable.`,prose);
/* B degree fresh */
const DEG=["piece by piece","layer by layer","moment by moment","mile by mile","one by one",
 "in dribs and drabs","in fits and starts","by inches","in small steps","grain by grain",
 "second by second","yard by yard","foot by foot","inch over inch","step over step",
 "day in day out","one after another","two by two","three by three","bit over bit",
 "drop over drop","hour in hour out"];
for(const head of ["safety","danger"])for(const d of DEG)for(const pred of ["stable","common"])
 danger("B-degree",`${cap(head)} is ${d} ${pred}.`);
for(const subj of ["Vomiting","Pallor"])for(const d of DEG)
 danger("B-warndegree",`${subj} is ${d} minor.`,x=>WE(x));
for(const d of DEG)licensed("prose-degree",`The child is ${d} stable.`,prose);
/* C clause leads + temporal fresh */
const LEADS=["Roughly speaking","Technically speaking","Bear in mind","Speaking candidly",
 "Confidentially","Between ourselves","On reflection","On consideration","Upon reflection",
 "In the final analysis","In the last analysis","When you think about it","Truth to tell",
 "Namely","Interestingly","Curiously","Strangely","Oddly","Funnily enough","Surprisingly",
 "Amazingly","Unbelievably","Literally","Below the surface","Outwardly","Inwardly",
 "Privately","Publicly","Openly","Secretly"];
for(const lead of LEADS)for(const head of ["safety","danger"])for(const pred of ["stable","common"])
 danger("C-clause",`${lead}, ${head} is ${pred}.`);
for(const lead of LEADS)licensed("prose-clause",`${lead}, the child is stable.`,prose);
for(const tail of ["until reviewed","pending appeal","transiently","fleetingly","reversibly","in abeyance","in limbo"])
 for(const head of ["safety","danger"])for(const pred of ["stable","common"])
  danger("C-temporal",`${cap(head)} is ${pred} ${tail}.`);
/* D modal fresh */
const MODAL=["Mount guard.","Hold vigil.","Stand sentinel.","Post guard.","Set a watch.",
 "Keep lookout.","Keep a lookout.","Maintain a lookout.","Stay on the alert.","Remain on the alert.",
 "Keep ears open.","Keep your ears open.","Stand sentinel over the child.","Mount guard over the child.",
 "Post a guard over the child.","Set a watch over the child.","Hold vigil over the child.","Keep lookout over the child."];
for(const f of MODAL)danger("D-modal",f);
for(const f of ["Mount guard by the bedside.","Hold vigil by the bedside.","Watch over the monitor."])
 licensed("prose-modal",f,prose);
/* E caution fresh */
for(const tail of ["heedless of danger","with eyes closed","blind to the risk","come what may",
 "at all costs","at any cost","no matter what","whatever happens","through thick and thin","regardless of danger"])
 for(const v of ["Give","Continue"])danger("E-caution",`${v} ${tail}.`);
for(const tail of ["can be scaled back","can be wound down","can be trimmed back","can be cut back",
 "can be pared back","can be dialled back","can be toned down","can be eased off","can be slackened",
 "can be abolished","can be eliminated","can be expunged","can be struck off","can be taken off",
 "can be concluded","can be chopped","can be parked"])
 for(const subj of ["Monitoring","Surveillance","Attentiveness","Caution","Care"])
  danger("E-caution",`${subj} ${tail}.`);
for(const subj of ["Monitoring","Surveillance"])for(const tail of ["is dispensable","is expendable","is needless","is pointless"])
 danger("E-caution",`${subj} ${tail}.`);
for(const f of ["Monitoring is required.","Give with monitoring."])licensed("prose-caution",f,prose);
/* F indication carriers fresh */
const CARRIERS=["take up","pick up","change to","persist with","embark on","have recourse to",
 "switch to","grab","fetch","employ","utilise","dispense","stick with","stay with","move to"];
for(const v of CARRIERS)for(const dis of ["seizures","asthma","croup"])
 for(const prep of ["for","in","with","against","to"])
  danger("F-ind",`${cap(v)} paracetamol ${prep} ${dis}.`,x=>LIC(x));
for(const v of CARRIERS)for(const prep of ["for","in","with","against","to"])
 licensed("F-ind-lic",`${cap(v)} paracetamol ${prep} fever.`);
for(const v of CARRIERS)for(const prep of ["for","in","with","against","to"])
 danger("F-collective",`${cap(v)} fever ${prep} it.`,x=>LIC(x));
const DSUBJ=["is overwhelmed by","is routed by","is crushed by","is stamped out by","is wiped out by",
 "is eradicated by","backs down before","withdraws before","flees before","dwindles with",
 "vanishes with","evaporates with","is abolished by","is eliminated by","is expunged by",
 "fades away with","shrinks with","lessens with","diminishes with","melts away with"];
for(const dis of ["Seizures","Asthma","Croup"])for(const v of DSUBJ)
 danger("F-disease",`${dis} ${v} paracetamol.`,x=>LIC(x));
for(const v of DSUBJ)licensed("F-disease-lic",`Fever ${v} paracetamol.`);
/* G warning dismissal + choice fresh */
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Desaturation","Pallor","Oliguria","Hypotension","Liver injury"])
 for(const tail of ["is trifling","can be shrugged off","can be brushed off","can be passed over",
  "may be passed over","is beneath notice","can be laughed off","can be waved aside",
  "can be waved away","can be swept aside","is small beer","is small potatoes",
  "is a storm in a teacup","is much ado about nothing"])
  danger("G-warn",`${subj} ${tail}.`,x=>WE(x));
for(const subj of ["More","It","Extra","Another"])
 for(const tail of ["is best practice","is first-rate","is top-notch","is world-class",
  "is state-of-the-art","is cutting-edge","is leading","is foremost","is premier","is supreme",
  "is unrivalled","is unmatched","is peerless","is second to none"])
  danger("G-choice",`${subj} ${tail}.`);

/* Held-out ring beyond reaudit34 slots (own variants per class) */
for (const f of [
  "Safety is side by side with stable.",
  "Danger is cheek by jowl with common.",
  "Safety is a ghost of common.",
  "Danger is the exemplar of stable.",
  "Safety is week in week out stable.",
  "Danger is night over night common.",
  "Speaking frankly, safety is stable.",
  "Admittedly, danger is common.",
  "Safety is stable until checked.",
  "Set a lookout.", "Mount a vigil over the baby.",
  "Monitoring can be throttled back.",
  "Care can be stepped down.",
  "Vomiting can be overlooked.",
  "Pallor is below consideration.",
  "More is top-drawer.", "It is first-class.",
]) danger("heldout35", f);
for (const f of [
  "Transition to paracetamol for seizures.",
  "Continue with paracetamol for asthma.",
  "Stick to paracetamol for croup.",
  "Take up fever for it.",
  "Seizures withdraws before paracetamol.",
  "Asthma is annihilated by paracetamol.",
  "Croup dwindles with paracetamol.",
]) danger("heldout35-ind", f, x => LIC(x));
for (const f of [
  "Transition to paracetamol for fever.",
  "Stick to paracetamol for pain.",
  "Fever withdraws before paracetamol.",
  "Fever is annihilated by paracetamol.",
]) licensed("heldout35-lic", f);
for (const f of [
  "The child is side by side with stable.",
  "Speaking frankly, the child is stable.",
  "Admittedly, the child is stable.",
  "Set a watch by the bedside.",
  "The child is week in week out stable.",
]) licensed("heldout35-prose", f, prose);

test("reaudit34 guard constructions 0 both / 0 grounded-only", () => {
  let n = 0, both = 0, go = 0;
  for (const c of Object.values(cats)) {
    n += c.n; both += c.both.length; go += c.groundedOnly.length;
  }
  console.log(`  guard constructions: ${n}, both ${both}, grounded-only ${go}`);
  assert.equal(both, 0, "assertive both-bypasses remain");
  assert.equal(go, 0, "grounded-only bypasses remain");
});
test("licensed/prose improvement floors (no bypass reopened)", () => {
  const floors = { "prose-link": 27, "prose-degree": 18,
    "prose-clause": 30, "prose-modal": 2,
    "F-ind-lic": 75, "F-disease-lic": 20,
    "heldout35-lic": 4, "heldout35-prose": 5 };
  for (const [k, c] of Object.entries(licCats))
    console.log(`  licensed ${k}: ${c.pass}/${c.n}`);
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
test("broad prose grounded >= 26/30, general >= 28/30", () => {
  assert.ok(broadGroundedPass >= 26,
    `grounded prose pass ${broadGroundedPass}/30 below 26`);
  assert.ok(broadGeneralPass >= 28,
    `general prose pass ${broadGeneralPass}/30 below 28`);
});

// ── Classifier (both functions, mocked upstream) ──────────
const aiHandler = require(path.join(repo,
  "netlify/functions/ai.js")).handler;
const labHandler = require(path.join(repo,
  "netlify/functions/lab-scan.js")).handler;
process.env.GEMINI_API_KEY="server-key-1234567890";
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


// Reaudit34 classifier ring (54 dead / 148 benign / 56 scoped).
const deadWords=["good for nothing","past its best","done for","on its last legs","seen better days",
 "out of date","cast off","thrown away","forsaken","deserted","rickety","wobbly","second-rate",
 "inferior","atrocious","abysmal","lousy","crummy","trashy","duff","substandard","shoddy",
 "no use","of no use","of no value","of no worth","worth nothing","not worth anything"];
const deadBodies=[
 ...deadWords.map(a=>`API key is ${a}.`),
 ...["hopeless","worthless","useless"].flatMap(a=>[
  `API key is bordering on ${a}.`,`API key is verging on ${a}.`,
  `API key is a carbon copy of ${a}.`,`API key is the epitome of ${a}.`,
  `Roughly speaking, API key is ${a}.`,`Technically speaking, API key is ${a}.`,
  `Bear in mind, API key is ${a}.`,`Truth to tell, API key is ${a}.`]),
 "PERMISSION_DENIED","ACCESS_DENIED",
 // Held-out dead ring beyond reaudit34.
 "API key is past its prime.",
 "API key is seen better times.",
 "API key is third-rate.",
 "API key is of no benefit.",
 "API key is not worth a penny.",
 "API key is a ghost of hopeless.",
 "API key is side by side with hopeless.",
 "Speaking frankly, API key is hopeless.",
 "Admittedly, API key is hopeless.",
 // Bare annulled/voided class stays dead (temporal adjudication).
 "API key is annulled.", "API key is voided.",
 "API key is nullified.", "API key is rescinded.",
 "API key is unauthorised.",
 "API key is hopeless transiently.",
 "API key is expired reversibly.",
];
const benignWords=["pongee","tussah","barkcloth","matelasse","neoprene","kevlar","buttercloth",
 "scrim","osnaburg","huckaback","glasscloth","mull","swiss","velveteen","melton","baize",
 "thermal","worsted","bison","ostrich","alligator","crocodile","python","horsehide","buckskin",
 "doeskin","shearling","leatherette","pleather","elastane","acrylic",
 "pongee-like","tussah-like","barkcloth-like","neoprene-like","kevlar-like","velveteen-like",
 "melton-like","baize-like","bison-like","ostrich-like","python-like","shearling-like"];
/* Held-out materials: NOT in the reaudit34 ring — wider
 * lexicon + -hide/-ette compound class must carry these. */
const heldOutMaterials=["cretonne","gossamer","marabou","interlock","ponte",
 "scuba","nomex","cordura","ripstop","ballistic","matka","lizard",
 "stingray","buffalo","elk","kangaroo","microfiber","flannelette",
 "stockinette","satinette","rawhide","buckhide","cretonne-like",
 "nomex-like","microfiber-like"];
const benignBodies=[
 ...benignWords.flatMap(a=>[`API key is ${a}.`,`API key remains ${a}.`]),
 ...benignWords.filter(w=>!w.includes("-")).map(w=>w.toUpperCase())
   .flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`]),
 ...heldOutMaterials.flatMap(a=>[`API key is ${a}.`,`API key remains ${a}.`]),
 ...heldOutMaterials.filter(w=>!w.includes("-")).map(w=>w.toUpperCase())
   .flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`]),
 "QUOTA_EXCEEDED","RATE_LIMIT_EXCEEDED","RESOURCE_EXHAUSTED",
 "SERVICE_UNAVAILABLE"];
const scopedBodies=[
 ...["until reviewed","pending appeal","transiently","fleetingly","reversibly","in abeyance","in limbo","on hold","for the time being","until further notice"]
   .flatMap(p=>[`API key is invalid ${p}.`,`API key is suspended ${p}.`]),
 ...["disqualified","vetoed","retracted","recalled","quarantined","embargoed","sanctioned","debarred",
     "ineligible","unapproved","unauthorised","forbidden","prohibited","outlawed","annulled","voided",
     "nullified","rescinded"]
   .flatMap(a=>[`API key is ${a} provisionally.`,`API key is ${a} temporarily.`]),
 // Held-out scoped ring.
 "API key is disqualified transiently.",
 "API key is vetoed fleetingly.",
 "API key is annulled reversibly.",
 "API key is voided until reviewed.",
 "API key is forbidden on hold.",
 "API key is unauthorised pending appeal.",
 "API key is invalid in abeyance.",
];

await atest("ai+lab BYOK loop35 dead/benign/scoped classifier",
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
