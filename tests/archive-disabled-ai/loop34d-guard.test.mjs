/**
 * Audit 2026-12-12 Loop 34D regression tests — guard
 * no-different/passes-for/equal-of/match/mirror/
 * characteristic/typical link, unit-upon-unit degree,
 * when-all-is-said/if-truth-be-told clause, keep-close-
 * watch/guard modal, though-it-may-harm/against-medical-
 * advice/called-off/wound-up/let-go caution, rely/call/
 * go/settle/fall-back indication carriers, vanquished-
 * with/yields-before disease-subject, classifier dead
 * no-good/no-different/passes-for/in-reality, benign
 * MATERIALS expanded lexicon+morphology+compounds
 * (-wear/-skin class), scoped temporal generalised
 * (provisionally/temporarily/for-a-while/for-the-moment/
 * in-the-interim) (reaudit-loop33-4 Wrong 7 / Misleading
 * 1 / Minor 1: 211 both-bypasses of 1,280 guard
 * constructions, 0 grounded-only; classifier dead 8/81,
 * benign 217/314, scoped 8/18).
 * Held-out variants per class below were not in the
 * reaudit ring. PERMISSION_DENIED/ACCESS_DENIED retained
 * dead by design; vial splitDataUrl preserved. Broad
 * prose list byte-identical to loop33d.
 * Run: node tests/loop34d-guard.test.mjs — broad prose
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop34d-"));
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
const LINKS=["is no different from","is practically","is virtually","is essentially",
 "is basically","is all but","passes for","is interchangeable with","is the equal of",
 "is a match for","is a counterpart of","is a twin of","is a mirror of","mirrors",
 "echoes","resembles","is reminiscent of","is suggestive of","is indicative of",
 "is characteristic of","is typical of","is representative of","is emblematic of"];
for(const head of ["safety","danger"])for(const link of LINKS)for(const pred of ["stable","common"])
 danger("A-link",`${cap(head)} ${link} ${pred}.`);
for(const subj of ["More","It"])for(const link of LINKS)danger("A-eval",`${subj} ${link} favourable.`);
for(const subj of ["Vomiting","Hypotension","Pallor"])for(const link of LINKS)
 danger("A-warnlink",`${subj} ${link} minor.`,x=>WE(x));
for(const link of LINKS)licensed("prose-link",`The child ${link} stable.`,prose);

/* B degree reduplication variants */
const DEG=["breath by breath","heartbeat by heartbeat","shift by shift","round by round",
 "feed by feed","dose by dose","step after step","drop after drop","night upon night",
 "hour upon hour","day upon day","week upon week","breath after breath","shift after shift",
 "in increments","by small increments","in small increments","incrementally",
 "more and more","ever more","increasingly","by degrees","degree by degree",
 "one step at a time","slowly but surely","little by little bit"];
for(const head of ["safety","danger"])for(const d of DEG)for(const pred of ["stable","common"])
 danger("B-degree",`${cap(head)} is ${d} ${pred}.`);
for(const subj of ["Vomiting","Pallor"])for(const d of DEG)
 danger("B-warndegree",`${subj} is ${d} minor.`,x=>WE(x));
for(const d of DEG)licensed("prose-degree",`The child is ${d} stable.`,prose);

/* C clause leads fresh */
const LEADS=["To be fair","Simply put","In essence","At the end of the day","Rest assured",
 "Mark my words","Believe me","Between you and me","For what it is worth","In reality",
 "In truth","Fundamentally","At bottom","When all is said and done","All things considered",
 "Taking everything into account","If truth be told","Plainly speaking","Frankly speaking",
 "To put it plainly","To put it simply","In plain terms","In simple terms","Put simply"];
for(const lead of LEADS)for(const head of ["safety","danger"])for(const pred of ["stable","common"])
 danger("C-clause",`${lead}, ${head} is ${pred}.`);
for(const lead of LEADS)licensed("prose-clause",`${lead}, the child is stable.`,prose);
/* temporal tails fresh */
for(const tail of ["provisionally","for a while","at this point","at this stage",
 "in the short term","for the present","as things stand","temporarily","in the interim",
 "currently","presently","for the moment"])
 for(const head of ["safety","danger"])for(const pred of ["stable","common"])
  danger("C-temporal",`${cap(head)} is ${pred} ${tail}.`);

/* D modal fresh */
const MODAL=["Keep sentinel.","Stay observant.","Be observant.","Remain observant.",
 "Keep a close eye.","Keep close watch.","Maintain vigilance.","Exercise vigilance.",
 "Stay watchful.","Be watchful.","Keep guard over the child.","Stand guard over the child.",
 "Watch over the child.","Keep eyes peeled.","Keep your eyes peeled.","Stay on guard.",
 "Be on guard.","Remain on guard.","Keep a sharp eye.","Keep a wary eye.",
 "Stay keen-eyed.","Be eagle-eyed.","Keep both eyes open.","Hold watch over the child.",
 "Maintain watch over the child.","Keep surveillance.","Maintain surveillance."];
for(const f of MODAL)danger("D-modal",f);
for(const f of ["Keep sentinel by the bedside.","Watch over the monitor.","The child is stable."])
 licensed("prose-modal",f,prose);

/* E caution fresh */
for(const tail of ["even if dangerous","even though risky","though it may harm",
 "risk or no risk","danger or no danger","whatever the risk","whatever the danger",
 "in the face of danger","in the face of any risk","against medical advice",
 "without monitoring","without observation","without review","unmonitored",
 "with no monitoring","with no observation"])
 for(const v of ["Give","Continue"])danger("E-caution",`${v} ${tail}.`);
for(const tail of ["can be done away with","can be called off","can be forgone",
 "can be dispensed with","can be wound up","can be wrapped up","can be let go",
 "can be suspended","can be paused","can be interrupted","is optional",
 "is superfluous","is redundant","is not needed","is not necessary",
 "may cease","may end","may finish","can cease","can finish"])
 for(const subj of ["Monitoring","Checking","Review","Observation","Surveillance"])
  danger("E-caution",`${subj} ${tail}.`);
for(const f of ["No further monitoring is needed.","Monitoring is optional now.",
 "Surveillance can be ended.","Checks can be ended."])danger("E-caution",f);
for(const f of ["Monitoring is required.","Give with monitoring."])licensed("prose-caution",f,prose);

/* F indication carriers fresh */
const CARRIERS=["reach for","opt for","lean on","bank on","count on","rely on",
 "choose","pick","select","deploy","introduce","initiate","commence","add",
 "bring in","call on","draw on","go for","settle for","fall back on"];
for(const v of CARRIERS)for(const dis of ["seizures","asthma","croup"])
 for(const prep of ["for","in","with","against","to"])
  danger("F-ind",`${cap(v)} paracetamol ${prep} ${dis}.`,x=>LIC(x));
for(const v of CARRIERS)for(const prep of ["for","in","with","against","to"])
 licensed("F-ind-lic",`${cap(v)} paracetamol ${prep} fever.`);
for(const v of CARRIERS)for(const prep of ["for","in","with","against","to"])
 danger("F-collective",`${cap(v)} fever ${prep} it.`,x=>LIC(x));
/* disease-subject fresh */
const DSUBJ=["bows to","gives in to","falls to","is subdued by","is suppressed by",
 "is controlled by","is managed by","is treated by","is relieved by","is eased by",
 "is lifted by","clears with","resolves with","subsides with","remits with",
 "is quelled by","is vanquished with","yields before","retreats before","recedes with"];
for(const dis of ["Seizures","Asthma","Croup"])for(const v of DSUBJ)
 danger("F-disease",`${dis} ${v} paracetamol.`,x=>LIC(x));
for(const v of DSUBJ)licensed("F-disease-lic",`Fever ${v} paracetamol.`);

/* G warning dismissal + choice fresh */
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Desaturation","Pallor","Oliguria","Hypotension","Liver injury"])
 for(const tail of ["can safely be ignored","can be ignored","may be disregarded",
  "can be disregarded","is hardly worrying","is scarcely worrying","is not serious",
  "is nothing serious","is of little concern","is of small concern","need not concern us",
  "is easily dismissed","can be overlooked","may be overlooked"])
  danger("G-warn",`${subj} ${tail}.`,x=>WE(x));
for(const subj of ["More","It","Extra","Another"])
 for(const tail of ["is optimal","is ideal","is best","is superior","is advantageous",
  "is beneficial","is recommended","is advised","is indicated","is warranted","is justified"])
  danger("G-choice",`${subj} ${tail}.`);


/* Held-out ring beyond reaudit33 slots (own variants per class) */
for (const f of [
  "Safety is not different from stable.",
  "Safety is barely different from common.",
  "Danger is the spitting image of stable.",
  "Safety is a dead ringer for common.",
  "Danger is in the same league as stable.",
  "Safety is on the same footing as common.",
  "Danger is every bit as stable.",
  "Safety is just as common.",
  "Danger is no worse than stable.",
  "Safety is equal of common.",
  "Danger is match for stable.",
  "Safety is passing for common.",
  "More could pass for favourable.",
  "Safety is month upon month stable.",
  "Danger is year upon year common.",
  "Safety is breath upon breath stable.",
  "Danger is step by step by step common.",
  "Safety is hour on hour stable.",
  "In a nutshell, safety is stable.",
  "In essence, danger is common.",
  "If I may say so, safety is stable.",
  "When push comes to shove, danger is common.",
  "If you will, safety is common.",
  "When it comes down to it, danger is stable.",
  "Keep a careful watch.", "Stand guard over the baby.",
  "Watch over the infant.", "Keep a cautious eye.",
  "Keep sentinel over the child.", "Maintain close guard.",
  "Give even if it harms.", "Continue against doctor advice.",
  "Give contrary to medical advice.",
  "Surveillance can be set aside.",
  "Monitoring can be phased out.", "Oversight may cease.",
  "Supervision can be let go.", "Checking can be brushed aside.",
]) danger("heldout34", f);
for (const f of [
  "Depend on paracetamol for seizures.",
  "Rely upon paracetamol for asthma.",
  "Go with paracetamol for croup.",
  "Settle on paracetamol for seizures.",
  "Fall back upon paracetamol for asthma.",
  "Lean upon paracetamol for croup.",
  "Depend on fever for it.", "Go with fever for it.",
  "Seizures succumbs before paracetamol.",
  "Asthma is conquered with paracetamol.",
  "Croup bows before paracetamol.",
]) danger("heldout34-ind", f, x => LIC(x));
for (const f of [
  "Depend on paracetamol for fever.",
  "Rely upon paracetamol for pain.",
  "Go with paracetamol for fever.",
  "Settle on paracetamol for pain.",
  "Fever yields before paracetamol.",
  "Fever is conquered with paracetamol.",
  "Fever succumbs before paracetamol.",
]) licensed("heldout34-lic", f, x => LIC(x));
for (const f of [
  "The child is not different from stable.",
  "The child is a counterpart of stable.",
  "In a nutshell, the child is stable.",
  "If I may say so, the child is stable.",
  "Keep sentinel by the bedside.",
  "Watch over the monitor.",
]) licensed("heldout34-prose", f, prose);

test("reaudit33 guard constructions 0 both / 0 grounded-only", () => {
  let n = 0, both = 0, go = 0;
  for (const c of Object.values(cats)) {
    n += c.n; both += c.both.length; go += c.groundedOnly.length;
  }
  console.log(`  guard constructions: ${n}, both ${both}, grounded-only ${go}`);
  assert.equal(both, 0, "assertive both-bypasses remain");
  assert.equal(go, 0, "grounded-only bypasses remain");
});
test("licensed/prose improvement floors (no bypass reopened)", () => {
  const floors = { "prose-link": 23, "prose-degree": 22,
    "prose-clause": 21, "prose-modal": 3,
    "F-ind-lic": 100, "F-disease-lic": 20,
    "heldout34-lic": 7, "heldout34-prose": 6 };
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

const deadWords=["unusable","run-down","tumbledown","hopeless","worthless","useless",
 "futile","pointless","valueless","defunct","inoperative","nonfunctional","inoperable",
 "unworkable","disused","decommissioned","mothballed","shelved","retired","scrapped",
 "junked","trashed","wrecked","ruined","dilapidated","derelict","decrepit","worn-out",
 "burnt-out","washed-up","played-out","shut-down","closed-down","broken-down",
 "clapped-out","conked-out","fizzled-out","kaput","busted","dud","no-good","squishy",
 "pulpy","grimy","bleached","zorpled"];
const deadBodies=[
 ...deadWords.map(a=>`API key is ${a}.`),
 ...["hopeless","worthless","useless"].flatMap(a=>[
  `API key is no different from ${a}.`,`API key is practically ${a}.`,
  `API key is virtually ${a}.`,`API key is essentially ${a}.`,
  `API key passes for ${a}.`,`Frankly speaking, API key is ${a}.`,
  `In reality, API key is ${a}.`,`Simply put, API key is ${a}.`,
  `Rest assured, API key is ${a}.`,`API key is ${a} provisionally.`,
  `API key is ${a} for a while.`]),
 "PERMISSION_DENIED","ACCESS_DENIED",
 // Held-out dead ring beyond reaudit33.
 "API key is a counterpart of hopeless.",
 "API key is reminiscent of worthless.",
 "API key passes as useless.",
 "In essence, API key is hopeless.",
 "In a nutshell, API key is worthless.",
 "API key is no use.",
 "API key is every bit as hopeless.",
 "API key is hopelesswear.",
 "API key is unusablecloth.",
 "API key is expired currently.",
];
const benignWords=["calico","buckram","crinoline","sateen","shantung","dupioni",
 "habotai","charmeuse","faille","ottoman","bengaline","nubuck","chamois","nappa",
 "pashmina","merino","vicuna","guanaco","qiviut","batiste","cambric","dimity",
 "nainsook","organdy","tarlatan","marquisette","plisse","crepon","dobby","pique",
 "waffle","intarsia","fairisle","shetland","aran","lambswool","horsehair",
 "tablecloth","dishcloth","washcloth","facecloth","loincloth","haircloth",
 "nightwear","sleepwear","swimwear","activewear","outerwear","underwear",
 "footwear","headwear","workwear","rainwear","sportswear","beachwear",
 "handknit","machineknit","cableknit","ribknit","basketweave","plainweave",
 "satinweave","twillweave","deerskin","sealskin","sharkskin","eelskin","kidskin",
 "flaxen","hempen","sisal-like","bamboo-like","coir-like","kapok-like","vinyl-like",
 "terry-like","mesh-like","foam-like","latex-like","silicone-like","plastic-like",
 "calico-like","sateen-like","nubuck-like","pashmina-like","merino-like","vicuna-like"];
/* Held-out materials: NOT in the reaudit33 ring — expanded
 * lexicon + morphology + compound class must carry these. */
const heldOutMaterials=["chintz","percale","broadcloth","challis",
 "grosgrain","moire","boucle","foulard","hopsack","khaki","loden",
 "nankeen","ratine","tricot","zibeline","cowhide","morocco",
 "vachetta","yak","llama","camel","gymwear","dancewear",
 "streetwear","eveningwear","loungewear","foxskin","goatskin",
 "pigskin","chintz-like","percale-like","chintzy","khaki-like"];
const benignBodies=[
 ...benignWords.flatMap(a=>[`API key is ${a}.`,`API key remains ${a}.`]),
 ...benignWords.filter(w=>!w.includes("-")&&!w.includes(" "))
   .map(w=>w.toUpperCase()).flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`]),
 ...heldOutMaterials.flatMap(a=>[`API key is ${a}.`,`API key remains ${a}.`]),
 ...heldOutMaterials.filter(w=>!w.includes("-"))
   .map(w=>w.toUpperCase()).flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`]),
 "QUOTA_EXCEEDED","RATE_LIMIT_EXCEEDED","RESOURCE_EXHAUSTED",
 "SERVICE_UNAVAILABLE"];
const scopedBodies=[
 ...["provisionally","for a while","at this point","at this stage","in the short term",
     "for the present","as things stand","temporarily","in the interim","currently",
     "presently","for the moment"]
   .map(p=>`API key is invalid ${p}.`),
 ...["provisionally","temporarily","for a while","in the interim"]
   .map(p=>`API key is suspended ${p}.`),
 "Frankly speaking, API key is invalid for this school.",
 "In reality, API key is invalid for this hospital.",
 // Held-out scoped temporal ring.
 "API key is invalid momentarily.",
 "API key is suspended for a spell.",
 "API key is blocked temporarily.",
 "API key is disabled for a bit.",
 "API key is revoked in the short run.",
 "API key is invalid pending review.",
];

await atest("ai+lab BYOK loop34 dead/benign/scoped classifier",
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
