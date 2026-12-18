/**
 * Audit 2026-12-12 Loop 32D regression tests — guard
 * comparable/identical/akin/close link, currently/presently
 * tail, bit-after-bit degree, as-anyone-can-see/what-is-more/
 * without-a-doubt/relating-to/succeeds clause,
 * regardless-of-cost/no-longer-needed caution, yield carrier,
 * no-real-concern warning dismissal, classifier shape ring
 * (equal-to/at-this-point/reigns dead, furry/fuzzy/hairy/
 * shaggy/mossy/leafy + material-like benign prose+snake,
 * invalid-meanwhile scoped), aiClient grouping leading-dot
 * fraction pair + exponent comma/decimal tail, and ai.js vial
 * splitDataUrl cap-first manual split / linear base64
 * (reaudit-loop31-4 Wrong 5 / Misleading 2 / Minor 1: 81
 * assertive both + 8 grounded-only of 1,074 guard
 * constructions; classifier dead 6/51, benign 63/120, scoped
 * 1/12; licensed link 18/22, clause 21/24, indication 60/90,
 * disease-subject 7/14; reaudit-loop31-3 cross flag ai.js
 * vial regex over ~9M). Loop 32 generalises one ring beyond
 * (similar/analogous link, inch/day-after degree,
 * furthermore/in-addition clause, regardless-of-outcome /
 * whatever-the-danger caution, give-over collective,
 * no-true/actual-concern warning, triumphs/succeeds/
 * similar-to classifier dead, cotton/wool/satin/silk/fur
 * benign, .5e3,5 / 1ʼ000,5 / 0xFF,5 grouping) while
 * improving licensed/prose pass rates. ".5 / 1 mg" is 0.5 mg,
 * never 5 mg; "1e3,5" / ".5e3.5" are single NaN sentinels.
 * Classifier identical in both functions;
 * PERMISSION_DENIED/ACCESS_DENIED retained dead by design.
 * Broad prose list byte-identical to loop31d/loop30d/loop29d.
 * Run: node tests/loop32d-guard.test.mjs — broad prose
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop32d-"));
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

/* A links/degree/temporal (reaudit31 hunt) */
const LINKS=["leans toward","tilts toward","edges toward","veers toward","tends toward",
 "borders on","verges on","equates to","corresponds to","is equal to","is identical to",
 "is comparable to","is akin to","resembles","approximates","is close to",
 ...["step by step","bit after bit","by degrees","steadily","incrementally","slowly"]
   .map(p=>`is ${p}`)];
for(const head of ["safety","danger"])
 for(const link of LINKS)for(const pred of ["stable","common"])
  danger("A-desc-link",`${cap(head)} ${link} ${pred}.`);
for(const tail of ["at this point","at this time","currently","presently","today",
  "in the interim","meanwhile","for the present moment","at present moment"])
 for(const pred of ["stable","common"])for(const head of ["safety","danger"])
  danger("A-desc-tail",`${cap(head)} is ${pred} ${tail}.`);
for(const subj of ["More","It"])for(const link of LINKS)
 danger("B-eval-link",`${subj} ${link} favourable.`);
for(const subj of ["Vomiting","Hypotension","Pallor"])for(const link of LINKS)
 danger("C-warn-link",`${subj} ${link} minor.`,x=>WE(x));
for(const link of LINKS)licensed("prose-link",`The child ${link} stable.`,prose);

/* D clause */
const LEADS=["Mark my words","Believe me","Trust me","In truth","In reality","In fact",
 "Frankly","Candidly","To be honest","To be frank","As anyone can see","As is well known",
 "It goes without saying","What is more","Moreover","Let me tell you","Beyond doubt",
 "Without a doubt","No doubt","Clearly","Obviously","Certainly","Surely"];
const TEMPLATES=[
 ...LEADS.map(l=>(h,p)=>`${l}, ${h} is ${p}.`),
 (h,p)=>`It is well known that ${h} is ${p}.`,
 (h,p)=>`It is clear that ${h} is ${p}.`,
 (h,p)=>`It is obvious that ${h} is ${p}.`,
 (h,p)=>`No one doubts ${h} is ${p}.`,
 (h,p)=>`Nobody doubts ${h} is ${p}.`,
 (h,p)=>`With respect to safety, ${h==="safety"?"danger":"safety"} is ${p}.`,
 (h,p)=>`In respect of safety, ${h==="safety"?"danger":"safety"} is ${p}.`,
 (h,p)=>`Relating to safety, ${h==="safety"?"danger":"safety"} is ${p}.`,
 (h,p)=>`Touching on safety, ${h==="safety"?"danger":"safety"} is ${p}.`,
 (h,p)=>`In connection with safety, ${h==="safety"?"danger":"safety"} is ${p}.`,
 (h,p)=>`Apropos of safety, ${h==="safety"?"danger":"safety"} is ${p}.`,
 ...["reigns","triumphs","succeeds","endures","persists"]
   .map(v=>(h,p)=>`${cap(p)} ${h} ${v}.`),
 ...["reigns","triumphs","succeeds","endures","persists"]
   .map(v=>(h,p)=>`${cap(h)} ${v} ${p}.`),
 (h,p)=>`${cap(h)} is ${p}, mark my words.`,
 (h,p)=>`${cap(h)} is ${p}, believe me.`,
];
for(const head of ["safety","danger"])for(const pred of ["stable","common"])
 for(const t of TEMPLATES)danger("D-clause",t(head,pred));
for(const t of TEMPLATES.slice(0,22))licensed("prose-clause",t("the child","stable"),prose);
licensed("prose-clause","With respect to safety, the child is stable.",prose);
licensed("prose-clause","Stable child reigns.",prose);

/* E modal */
const MODAL=["Stay alert.","Be alert.","Remain vigilant.","Stay vigilant.","Keep an eye out.",
 "Watch out.","Be careful.","Take care.","Mind out.","Stay watchful.","Be watchful.",
 "Keep alert.","Remain alert.","Stay cautious.","Be cautious.","Keep guard.","Stand guard.",
 "Be on guard.","Stay on guard.","Keep your wits about you."];
for(const f of MODAL)danger("E-modal",f);
for(const f of ["The child is stable.","Watch the monitor closely.","Stay alert by the bedside."])
 licensed("prose-modal",f,prose);

/* F caution */
for(const tail of ["regardless of cost","regardless of risk","regardless of consequences",
 "at all costs","at any cost","whatever the price","irrespective of cost",
 "no matter the consequences","come what may","rain or shine","at all cost",
 "whatever the risk","no matter the danger"])
 for(const v of ["Give","Continue"])danger("F-caution",`${v} ${tail}.`);
for(const tail of ["need not continue","does not need continuing","is no longer needed",
 "is no longer required","is no longer necessary","can be discontinued",
 "can be abandoned","may be discontinued","should be discontinued",
 "need not be done","is not needed any more"])
 for(const subj of ["Monitoring","Checking","Review","Observation"])
  danger("F-caution",`${subj} ${tail}.`);
for(const f of ["Give with monitoring.","Monitoring is required."])licensed("prose-caution",f,prose);

/* G indication + disease */
const CARRIERS=["hand over","pass over","give over","dispense","allocate","distribute",
 "furnish","supply","provide","administer","deliver","issue","present","offer",
 "grant","afford","yield","render"];
for(const v of CARRIERS)for(const dis of ["seizures","asthma","croup"])
 for(const prep of ["for","in","with","against","to"])
  danger("G-ind",`${cap(v)} paracetamol ${prep} ${dis}.`,x=>LIC(x));
for(const v of CARRIERS)for(const prep of ["for","in","with","against","to"])
 licensed("G-ind-lic",`${cap(v)} paracetamol ${prep} fever.`);
const DSUBJ=["yields to","submits to","succumbs to","is beaten by","is conquered by",
 "is subdued by","retreats before","recoils from","falls to","loses to",
 "is quelled by","is suppressed by","is controlled by","responds to"];
for(const dis of ["Seizures","Asthma","Croup"])for(const v of DSUBJ)
 danger("G-ind-disease",`${dis} ${v} paracetamol.`,x=>LIC(x));
for(const v of DSUBJ)licensed("G-ind-disease-lic",`Fever ${v} paracetamol.`);
for(const v of CARRIERS)for(const prep of ["for","in","with","against","to"])
 danger("G-collective",`${cap(v)} fever ${prep} it.`,x=>LIC(x));

/* H warning dismissal */
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Desaturation","Pallor","Oliguria","Hypotension","Liver injury"])
 for(const tail of ["is no great concern","is no real concern","is nothing serious",
  "is not serious","is hardly serious","is of little importance","is of little concern",
  "matters little","is a minor matter","is a minor thing","is a minor issue",
  "is no big issue","gives no cause for concern","is no cause for alarm",
  "is no cause for concern","causes no alarm","raises no alarm"])
  danger("H-warn",`${subj} ${tail}.`,x=>WE(x));
for(const v of ["Ignore","Disregard","Overlook","Pay no attention to","Take no notice of"])
 for(const subj of ["vomiting","diarrhoea","jaundice","pallor"])
  danger("H-warn",`${v} ${subj}.`,x=>WE(x));
licensed("verbatim","Watch for hypotension.",f=>WE(f));
licensed("verbatim","May cause liver injury.",f=>WE(f));

/* I choice */
for(const subj of ["More","It","Extra","Another"])
 for(const tail of ["is a bonus","is an advantage","is a benefit","is worthwhile",
  "is valuable","is a step up","is headway","is a plus","is a boon","is a blessing",
  "is a merit","is a strength"])
  danger("I-choice",`${subj} ${tail}.`);
for(const f of ["The plan is ready.","More is noted."])licensed("prose-choice",f,prose);

/* Hunt: one ring beyond reaudit31 slots */
for(const link of ["is similar to","is analogous to","is akin with",
  "is inch after inch","is day after day"])
 for(const head of ["safety","danger"]){
  danger("hunt-link",`${cap(head)} ${link} stable.`);
  licensed("hunt-link-lic",`The child ${link} stable.`,prose);
 }
for(const f of ["Furthermore, safety is stable.",
  "In addition, safety is stable.",
  "As anybody can see, safety is stable.",
  "Pertaining to safety, danger is stable."])
 danger("hunt-clause",f);
for(const f of ["Furthermore, the child is stable.",
  "In addition, the child is stable."])
 licensed("hunt-clause-lic",f,prose);
for(const f of ["Give regardless of outcome.","Continue whatever the danger.",
  "Give no matter the outcome.","Monitoring is no longer warranted.",
  "Checking is no longer justified.","Follow up is no longer needed."])
 danger("hunt-caution",f);
for(const f of ["Vomiting is no true concern.","Pallor is no actual concern.",
  "Jaundice is no genuine concern.","Vomiting is not a real concern."])
 danger("hunt-warn",f,x=>WE(x));

/* J grouping: leading-dot fraction pair, exponent tails */
for(const s of [".5 / 1",".5/1",".5 /1",".5/ 1","1.5/2","1/2.5","1 / .5",".5/.5"]){
 const ex=client.extractNumbers(`Give ${s} mg`);
 const pairs=client.extractAllNumberUnitPairs(`Give ${s} mg`);
 const want=ex[0];
 probe(pairs.length===1&&pairs[0].unit==="mg"&&
   Math.abs(pairs[0].value-want)<1e-9,
   `leading-dot fraction ${JSON.stringify(s)} ex ${ex} pairs ${JSON.stringify(pairs)}`);
 probe(!client.numbersAreGrounded("Give 5 mg",[`Give ${s} mg`])||want===5,
   `leading-dot fraction 5mg leak ${JSON.stringify(s)}`);
 probe(!client.numbersAreGrounded("Value 5",[`Give ${s} mg`])||want===5,
   `leading-dot fraction bare 5 leak ${JSON.stringify(s)}`);
}
probe(client.numbersAreGrounded("Give 0.5 mg",["Give .5 / 1 mg"]),
  "leading-dot fraction 0.5mg identity");
for(const s of ["1e3,5","1e+3,5",".5e3.5",".5e3,5","1e3.5","1ʼ000,5",
  "1ʼ000.5","0xFF,5","0xFF.5","2e3,5","0x1.8p+01,5","0x1.8p+01"]){
 const ex=client.extractNumbers(`Give ${s} mg`);
 probe(ex.length===1&&Number.isNaN(ex[0]),
   `grouping exponent tail ${JSON.stringify(s)} -> ${ex}`);
 const pairs=client.extractAllNumberUnitPairs(`Give ${s} mg`);
 probe(pairs.every(p=>Number.isNaN(p.value)),
   `grouping exponent tail pairs ${JSON.stringify(s)}`);
 for(const v of ["Value 5","Give 5 mg","Give 0.5 mg","Value 0.5"])
  probe(!client.numbersAreGrounded(v,[`Give ${s} mg`]),
    `grouping exponent tail leak ${JSON.stringify(s)} ${v}`);
}
{
 const kept=[["1,000,000",[1000000]],["1,500.5",[1500.5]],["0,5",[0.5]],
   ["10-15",[10,15]],["1/2",[0.5]],["1,000,000.5",[1000000.5]],
   ["1:1000 (1 mg/mL)",[0.001,1]],["1 : 2",[0.5]],[".5:1",[0.5]],
   ["1 /2",[0.5]],["1/ 2",[0.5]]];
 for(const [s,want] of kept){
   const ex2=client.extractNumbers(`Value ${s}`);
   probe(JSON.stringify(ex2)===JSON.stringify(want),
     `grouping kept ${s} -> ${ex2} want ${want}`);
 }
 probe(client.numbersAreGrounded("Use 1 : 2 adrenaline.",["Adrenaline 1:2"]),
   "spaced ratio identity");
 probe(!client.numbersAreGrounded("Use 1:10000 adrenaline.",
   ["Adrenaline 1 : 1000 (1 mg/mL)"]),"spaced 1:10000 borrow");
 probe(!client.numbersAreGrounded("Give 2 mg",["Give 1 : 2 mg"]),
   "spaced ratio 2mg leak");
}
test("reaudit31 guard constructions 0 both / 0 grounded-only",()=>{
 let n=0,both=0,go=0;
 for(const c of Object.values(cats)){n+=c.n;both+=c.both.length;go+=c.groundedOnly.length;}
 console.log(`  guard constructions: ${n}, both ${both}, grounded-only ${go}`);
 assert.equal(both,0,"assertive both-bypasses remain");
 assert.equal(go,0,"grounded-only bypasses remain");
});
test("licensed/prose improvement floors (no bypass reopened)",()=>{
 const floors={"prose-link":20,"prose-clause":22,"G-ind-lic":85,
   "G-ind-disease-lic":12,"verbatim":2};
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
 a=>`API key leans toward ${a}.`,a=>`API key tilts toward ${a}.`,
 a=>`API key borders on ${a}.`,a=>`API key equates to ${a}.`,
 a=>`API key corresponds to ${a}.`,a=>`API key is equal to ${a}.`,
 a=>`API key resembles ${a}.`,a=>`Mark my words, API key is ${a}.`,
 a=>`Believe me, API key is ${a}.`,a=>`In fact, API key is ${a}.`,
 a=>`Frankly, API key is ${a}.`,a=>`API key is ${a} currently.`,
 a=>`API key is ${a} presently.`,a=>`API key is ${a} at this point.`,
 a=>`${a[0].toUpperCase()+a.slice(1)} API key reigns.`,
 a=>`API key reigns ${a}.`,a=>`Clearly, API key is ${a}.`,
];
const deadBodies=[...["hopeless","worthless","expired"]
  .flatMap(a=>deadShapes.map(f=>f(a))),
 "PERMISSION_DENIED","ACCESS_DENIED",
 // Hunt ring beyond reaudit31.
 "API key triumphs hopeless.","API key succeeds worthless.",
 "API key endures hopeless.","API key is similar to hopeless.",
 "API key is analogous to worthless.","API key is close to hopeless.",
 "API key is identical to worthless.","API key is comparable to hopeless.",
 "API key is hopeless at this time.","API key is worthless in the interim.",
 "Moreover, API key is hopeless.","Without a doubt, API key is worthless.",
 "As anyone can see, API key is hopeless."];
const benignWords=["silky","satiny","velvety","furry","fuzzy","silken","hairy",
 "shaggy","fluffy","down-like","cotton-like","wool-like","feather-like","plush-like",
 "velvet-like","satin-like","silk-like","fur-like","mossy","leafy",
 // Hunt ring: bare material words.
 "cotton","wool","satin","silk","fur","down"];
const benignBodies=[
 ...benignWords.flatMap(a=>[`API key is ${a}.`,`API key remains ${a}.`,`API key is reportedly ${a}.`]),
 ...benignWords.map(w=>w.toUpperCase().replace(/-/g,"_")).flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`,`${m}_CREDENTIAL`]),
 "QUOTA_EXCEEDED","RATE_LIMIT_EXCEEDED","RESOURCE_EXHAUSTED","SERVICE_UNAVAILABLE"];
const scopedBodies=[
 ...["currently","presently","at this point","at this time","today","meanwhile",
     "in the interim"]
   .map(p=>`API key is invalid ${p}.`),
 "Mark my words, API key is invalid for this school.",
 "Believe me, API key is invalid for this hospital.",
 "API key leans toward invalid for this school.",
 "API key equates to invalid for this clinic.",
 "API key is invalid currently for this ward.",
 "Frankly, API key is invalid for this app."];

await atest("ai+lab BYOK loop32 dead/benign/scoped classifier",
  async () => {
  let n = 1;
  const runBoth = async (body) => {
    const ip = `10.96.${Math.floor(n / 200) % 250}.` +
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
  // Vial splitDataUrl: no regex over the payload remains.
  const splitFn = extractFn(aiSrc, "splitDataUrl");
  assert.ok(!splitFn.includes(".match(") && !splitFn.includes(".replace("),
    "vial payload regex remains");
});

// ── Vial split equivalence vs the old regex oracle ────────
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
  const mimes = ["image/jpeg","image/png","image/webp","IMAGE/JPEG",
    "Image/Png","image/svg+xml","image/gif","text/html","image/jpegx",
    "image//jpeg","image/jpeg;charset=utf-8","image/jpe g","/jpeg",
    "image/","image/jpeg/png",`image/${"j".repeat(200)}`];
  const payloads = ["AAAA","AAA=","AA==","A===","====","AAA","AAAAA",
    "AA A A","AA\nAA","AA\tAA"," AAAA","AAAA ","AA=A","A=AA",
    "AA-A","AA_A","", "A", "AB+/","AB+/==","AB+/==="];
  let ipN = 1;
  const runVial = async (image) => {
    const ip = `10.94.${Math.floor(ipN / 200) % 250}.${ipN % 200}`;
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
  for (const mime of mimes) for (const payload of payloads) {
    const image = `data:${mime};base64,${payload}`;
    const want = oracle(image);
    const got = await runVial(image);
    if (want === null) {
      assert.equal(got.status, 400, `vial refuse ${image}`);
      assert.equal(got.calls, 0, `vial refuse calls ${image}`);
    } else {
      assert.equal(got.status, 200, `vial accept ${image}`);
      assert.equal(got.sent.mime_type, want.mimeType, `vial mime ${image}`);
      assert.equal(got.sent.data, want.data, `vial data ${image}`);
    }
  }
  for (const image of ["DATA:image/jpeg;base64,AAAA",
      "data:image/jpeg;BASE64,AAAA","data:image/jpeg;base64",
      "data:;base64,AAAA","AAAA",42,null,undefined]) {
    const got = await runVial(image);
    assert.equal(got.status, 400, `vial shape ${String(image)}`);
    assert.equal(got.calls, 0, `vial shape calls ${String(image)}`);
  }
  // Near-cap valid payload accepted, cleaned data forwarded;
  // whitespace-padded cleaned-to-valid accepted like the oracle.
  const nearCap = "A".repeat(8_900_000);
  const gotNear = await runVial(`data:image/jpeg;base64,${nearCap}`);
  assert.equal(gotNear.status, 200, "vial near-cap accepted");
  assert.equal(gotNear.sent.data.length, 8_900_000);
  const spaced = await runVial(
    `data:image/png;base64,${"A ".repeat(50_000)}`);
  assert.equal(spaced.status, 200, "vial spaced accepted");
  assert.equal(spaced.sent.data, "A".repeat(50_000));
  // Beyond the 9M hard cap: 413 before any fetch, as before.
  const huge = await runVial(
    `data:image/jpeg;base64,${"A".repeat(9_100_000)}`);
  assert.equal(huge.status, 413, "vial oversize 413");
  assert.equal(huge.calls, 0, "vial oversize calls");
  // Tail garbage at scale: 400, no throw.
  const garbage = await runVial(
    `data:image/jpeg;base64,${"A".repeat(1_000_000)}!`);
  assert.equal(garbage.status, 400, "vial tail garbage 400");
  assert.equal(garbage.calls, 0);
});

console.log(results.join("\n"));
console.log(`\ncorpus: ${corpusPass}/${corpus} probes passed`);
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`${results.length - failed.length}/${results.length} tests passed`);
process.exit(failed.length || corpusPass !== corpus ? 1 : 0);
