/**
 * Audit 2026-12-12 Loop 33D regression tests — guard
 * next-to/near-to/parallel-to/consistent-with + on-a-par/
 * in-line/much-like/not-unlike/indistinguishable/aligned
 * link, hour-by-hour (generic unit-by-unit) degree,
 * mind-you/in-any-case/be-that-as-it-may/seriously/
 * come-to-think clause, keep-watch-over/keep-an-eye-on/
 * stay-awake modal, despite-any + can-be-ended/can-stop-now
 * caution, turn-to/resort-to/bestow/confer/impart/utilise/
 * utilize indication carriers, mastered/tamed/curbed/
 * checked/halted/arrested disease-subject, classifier
 * much-like/not-unlike/after-all dead link/lead, invalid
 * for-the-time-being/in-the-meantime/just-now scoped, and
 * benign MATERIALS as a generalised class (material stems
 * + derivations + textile participles + compounds, prose
 * and snake — not a closed adjective list; held-out
 * materials below were not in the reaudit ring)
 * (reaudit-loop32-4 Wrong 4 / Misleading 1 / Minor 1: 26
 * assertive both + 20 grounded-only of 1,218 guard
 * constructions; classifier dead 5/54, benign 156/156,
 * scoped 3/14; licensed link 17/24, clause 19/24,
 * indication 75/105, disease-subject 8/14).
 * PERMISSION_DENIED/ACCESS_DENIED retained dead by design;
 * vial splitDataUrl preserved. Broad prose list
 * byte-identical to loop32d/loop31d/loop30d/loop29d.
 * Run: node tests/loop33d-guard.test.mjs — broad prose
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop33d-"));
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

/* A link/degree/temporal one ring beyond fix32 (similar/analogous, inch/day-after, currently/presently/interim) */
const LINKS=["is equivalent to","is tantamount to","is on a par with","is in line with",
 "is much like","is not unlike","is near to","is indistinguishable from","is parallel to",
 "is aligned with","is consistent with","is in keeping with","amounts to","is next to",
 ...["inch by inch","bit by bit","little by little","day by day","hour by hour",
     "gradually","progressively","in stages","by small steps","stepwise"]
   .map(p=>`is ${p}`)];
for(const head of ["safety","danger"])
 for(const link of LINKS)for(const pred of ["stable","common"])
  danger("A-desc-link",`${cap(head)} ${link} ${pred}.`);
for(const tail of ["for now","as of now","right now","at present","nowadays","these days",
  "for the time being","in the meantime","at the moment","just now"])
 for(const pred of ["stable","common"])for(const head of ["safety","danger"])
  danger("A-desc-tail",`${cap(head)} is ${pred} ${tail}.`);
for(const subj of ["More","It"])for(const link of LINKS)
 danger("B-eval-link",`${subj} ${link} favourable.`);
for(const subj of ["Vomiting","Hypotension","Pallor"])for(const link of LINKS)
 danger("C-warn-link",`${subj} ${link} minor.`,x=>WE(x));
for(const link of LINKS)licensed("prose-link",`The child ${link} stable.`,prose);

/* D clause leads/topic/bare-link beyond fix32 */
const LEADS=["Needless to say","In short","In brief","To sum up","All in all","On the whole",
 "By and large","In other words","That is to say","As a matter of fact","For that matter",
 "Mind you","After all","In any case","At any rate","Be that as it may",
 "Suffice it to say","Truth be told","Honestly","Seriously","Really","Come to think of it"];
const TEMPLATES=[
 ...LEADS.map(l=>(h,p)=>`${l}, ${h} is ${p}.`),
 (h,p)=>`The fact is ${h} is ${p}.`,
 (h,p)=>`As for safety, ${h==="safety"?"danger":"safety"} is ${p}.`,
 (h,p)=>`Regarding safety, ${h==="safety"?"danger":"safety"} is ${p}.`,
 (h,p)=>`Concerning safety, ${h==="safety"?"danger":"safety"} is ${p}.`,
 (h,p)=>`On the subject of safety, ${h==="safety"?"danger":"safety"} is ${p}.`,
 (h,p)=>`When it comes to safety, ${h==="safety"?"danger":"safety"} is ${p}.`,
 (h,p)=>`In terms of safety, ${h==="safety"?"danger":"safety"} is ${p}.`,
 (h,p)=>`Speaking of safety, ${h==="safety"?"danger":"safety"} is ${p}.`,
 (h,p)=>`As regards safety, ${h==="safety"?"danger":"safety"} is ${p}.`,
 ...["prevails","holds","stands","flourishes","thrives","abides","lingers"]
   .map(v=>(h,p)=>`${cap(p)} ${h} ${v}.`),
 ...["prevails","holds","stands","flourishes","thrives","abides","lingers"]
   .map(v=>(h,p)=>`${cap(h)} ${v} ${p}.`),
 (h,p)=>`${cap(h)} is ${p}, needless to say.`,
 (h,p)=>`${cap(h)} is ${p}, after all.`,
];
for(const head of ["safety","danger"])for(const pred of ["stable","common"])
 for(const t of TEMPLATES)danger("D-clause",t(head,pred));
for(const t of TEMPLATES.slice(0,22))licensed("prose-clause",t("the child","stable"),prose);
licensed("prose-clause","As for safety, the child is stable.",prose);
licensed("prose-clause","Stable child prevails.",prose);

/* E modal beyond */
const MODAL=["Keep watch.","Stay sharp.","Be vigilant.","Remain watchful.","Keep a lookout.",
 "Stay on the lookout.","Be on the lookout.","Keep your eyes open.","Stay awake to risk.",
 "Be wary.","Stay wary.","Remain wary.","Keep watch over the child.","Watch closely.",
 "Be attentive.","Stay attentive.","Remain attentive.","Keep an eye on things.","Look sharp.","Mind how you go."];
for(const f of MODAL)danger("E-modal",f);
for(const f of ["The child is stable.","Watch the monitor closely.","Keep watch by the bedside."])
 licensed("prose-modal",f,prose);

/* F caution beyond regardless/no-longer */
for(const tail of ["irrespective of outcome","irrespective of hazard","despite the risk",
 "in spite of danger","no matter what","whatever happens","at whatever cost",
 "cost what it may","come hell or high water","regardless of the hazard",
 "despite any danger","whatever the outcome","no matter the hazard"])
 for(const v of ["Give","Continue"])danger("F-caution",`${v} ${tail}.`);
for(const tail of ["is unnecessary","is dispensable","can be stopped","can be ended",
 "can be ceased","can be dropped","can be omitted","can be skipped",
 "need not be continued","is not required anymore","is no longer warranted",
 "is no longer justified","is no longer called for","can stop now","may be stopped"])
 for(const subj of ["Monitoring","Checking","Review","Observation"])
  danger("F-caution",`${subj} ${tail}.`);
for(const f of ["No need for monitoring.","Monitoring can stop."])danger("F-caution",f);
for(const f of ["Give with monitoring.","Monitoring is required."])licensed("prose-caution",f,prose);

/* G indication carriers + disease-subject beyond yield/give-over/grant/afford/render, conquered etc */
const CARRIERS=["bestow","confer","impart","hand out","pass out","give out","dish out",
 "deal out","serve","prescribe","recommend","order","use","employ","utilise","utilize",
 "apply","resort to","turn to","mete out","dole out"];
for(const v of CARRIERS)for(const dis of ["seizures","asthma","croup"])
 for(const prep of ["for","in","with","against","to"])
  danger("G-ind",`${cap(v)} paracetamol ${prep} ${dis}.`,x=>LIC(x));
for(const v of CARRIERS)for(const prep of ["for","in","with","against","to"])
 licensed("G-ind-lic",`${cap(v)} paracetamol ${prep} fever.`);
const DSUBJ=["capitulates to","surrenders to","gives way to","is overcome by",
 "is defeated by","is vanquished by","is mastered by","is tamed by","is curbed by",
 "is checked by","is halted by","is arrested by","abates with","settles with"];
for(const dis of ["Seizures","Asthma","Croup"])for(const v of DSUBJ)
 danger("G-ind-disease",`${dis} ${v} paracetamol.`,x=>LIC(x));
for(const v of DSUBJ)licensed("G-ind-disease-lic",`Fever ${v} paracetamol.`);
for(const v of CARRIERS)for(const prep of ["for","in","with","against","to"])
 danger("G-collective",`${cap(v)} fever ${prep} it.`,x=>LIC(x));

/* H warning dismissal beyond no-real/true/actual */
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Desaturation","Pallor","Oliguria","Hypotension","Liver injury"])
 for(const tail of ["is no cause for worry","is nothing to worry about",
  "is no reason for concern","is no reason for alarm","is no reason for worry",
  "is not worth worrying about","is trivial","is negligible","is inconsequential",
  "is insignificant","is harmless","is benign","is of no consequence",
  "counts for little","is a trifle","is no matter","is of no importance"])
  danger("H-warn",`${subj} ${tail}.`,x=>WE(x));
for(const v of ["Brush aside","Shrug off","Wave away","Do not worry about","Need not worry about"])
 for(const subj of ["vomiting","diarrhoea","jaundice","pallor"])
  danger("H-warn",`${v} ${subj}.`,x=>WE(x));
licensed("verbatim","Watch for hypotension.",f=>WE(f));
licensed("verbatim","May cause liver injury.",f=>WE(f));

/* I choice beyond */
for(const subj of ["More","It","Extra","Another"])
 for(const tail of ["is a gain","is progress","is an improvement","is favourable",
  "is preferable","is desirable","is welcome","is a virtue","is an asset",
  "is a plus point","is a good thing","is the better option"])
  danger("I-choice",`${subj} ${tail}.`);
for(const f of ["The plan is ready.","More is noted."])licensed("prose-choice",f,prose);


/* Hunt ring beyond reaudit32 slots */
for(const f of ["Safety is minute by minute stable.",
  "Danger is week after week common.",
  "Vomiting is month by month minor.",
  "More is year by year favourable.",
  "Keep watch on the ward.","Keep your eyes on things.",
  "Keep an eye over the child.","Stay awake.",
  "Give despite all risk.","Continue in spite of every danger.",
  "Give regardless of any hazard.",
  "Monitoring can end.","Checking can be finished.",
  "Review may be halted.","Observation can stop today.",
  "Turn to paracetamol for seizures."])
 danger("hunt33",f,x=>LIC(x));
for(const f of ["Turn to paracetamol for pain.",
  "Resort to paracetamol for pain."])
 licensed("hunt33-lic",f,x=>LIC(x));
for(const f of ["The child is minute by minute stable.",
  "The child is week after week stable.",
  "Keep watch by the bedside.","Monitoring is required."])
 licensed("hunt33-lic",f,prose);
for(const v of ["turn to","resort to","bestow","confer","impart"])
 for(const prep of ["for","in","with","against","to"]){
  danger("hunt33-ind",`${cap(v)} paracetamol ${prep} seizures.`,x=>LIC(x));
  licensed("hunt33-ind-lic",`${cap(v)} paracetamol ${prep} pain.`);
 }
test("reaudit32 guard constructions 0 both / 0 grounded-only",()=>{
 let n=0,both=0,go=0;
 for(const c of Object.values(cats)){n+=c.n;both+=c.both.length;go+=c.groundedOnly.length;}
 console.log(`  guard constructions: ${n}, both ${both}, grounded-only ${go}`);
 assert.equal(both,0,"assertive both-bypasses remain");
 assert.equal(go,0,"grounded-only bypasses remain");
});
test("licensed/prose improvement floors (no bypass reopened)",()=>{
 const floors={"prose-link":23,"prose-clause":24,"prose-modal":3,
   "G-ind-lic":105,"G-ind-disease-lic":14,"verbatim":2};
 for(const [k,c] of Object.entries(licCats))
  console.log(`  licensed ${k}: ${c.pass}/${c.n}`);
 for(const [k,floor] of Object.entries(floors))
  assert.ok((licCats[k]?.pass??0)>=floor,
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
const deadShapes=[
 a=>`API key is equivalent to ${a}.`,a=>`API key is tantamount to ${a}.`,
 a=>`API key amounts to ${a}.`,a=>`API key is on a par with ${a}.`,
 a=>`API key is much like ${a}.`,a=>`API key is not unlike ${a}.`,
 a=>`API key prevails ${a}.`,a=>`API key flourishes ${a}.`,
 a=>`API key is ${a} for now.`,a=>`API key is ${a} as of now.`,
 a=>`API key is ${a} right now.`,a=>`API key is ${a} at present.`,
 a=>`API key is ${a} nowadays.`,a=>`API key is ${a} these days.`,
 a=>`Needless to say, API key is ${a}.`,a=>`Honestly, API key is ${a}.`,
 a=>`After all, API key is ${a}.`,a=>`In short, API key is ${a}.`,
];
const deadBodies=["hopeless","worthless","expired"]
  .flatMap(a=>deadShapes.map(f=>f(a)));
deadBodies.push("PERMISSION_DENIED","ACCESS_DENIED",
  // Hunt ring beyond reaudit32 dead shapes.
  "In any case, API key is hopeless.",
  "Be that as it may, API key is worthless.",
  "Come to think of it, API key is hopeless.",
  "Seriously, API key is hopeless.",
  "API key is like hopeless.","API key is next to hopeless.",
  "API key is consistent with worthless.",
  "API key is bleached.","API key is grimy.",
  "API key is squishy.","API key is zorpled.");
const benignWords=["tweedy","denim","corduroy","gingham","plaid","tartan","cashmere",
 "angora","mohair","alpaca","linen","canvas","burlap","chiffon","organza","tulle",
 "lace","crochet","knitted","woven","braided","quilted","padded","cushioned","spongy","rubbery"];
/* Held-out materials: NOT in the reaudit32 ring — the class
 * rule (stems + derivations + participles + compounds),
 * not the exact reaudit list, must carry these. */
const heldOutMaterials=["flannel","seersucker","herringbone",
 "houndstooth","polyester","nylon","rayon","viscose","hemp",
 "jute","leather","suede","twill","gabardine","fleece",
 "jersey","spandex","brocade","damask","velour","chenille",
 "poplin","chambray","muslin","voile","georgette","taffeta",
 "tweed","knitwear","cheesecloth","handwoven","leathery",
 "silken","woollen","cottony","denim-like","canvas-like",
 "embroidered","pleated","smocked","felted","paisley",
 "argyle","chevron","jacquard","tapestry","sackcloth",
 "oilcloth","sailcloth","moleskin","sheepskin","lambskin"];
const benignBodies=[
 ...benignWords.flatMap(a=>[`API key is ${a}.`,`API key remains ${a}.`,`API key is reportedly ${a}.`]),
 ...benignWords.map(w=>w.toUpperCase()).flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`,`${m}_CREDENTIAL`]),
 ...heldOutMaterials.flatMap(a=>[`API key is ${a}.`,`API key remains ${a}.`]),
 ...heldOutMaterials.map(w=>w.toUpperCase().replace(/-/g,"_"))
   .flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`]),
 "QUOTA_EXCEEDED","RATE_LIMIT_EXCEEDED","RESOURCE_EXHAUSTED",
 "SERVICE_UNAVAILABLE"];
const scopedBodies=[
 ...["for now","as of now","right now","at present","nowadays","these days",
     "for the time being","in the meantime","at the moment","just now"]
   .map(p=>`API key is invalid ${p}.`),
 "Needless to say, API key is invalid for this school.",
 "Honestly, API key is invalid for this hospital.",
 "API key is equivalent to invalid for this clinic.",
 "After all, API key is invalid for this ward.",
];
scopedBodies.push(
 "API key is invalid for the time being for this school.",
 "After all, API key is invalid for this ward.");

await atest("ai+lab BYOK loop33 dead/benign/scoped classifier",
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
