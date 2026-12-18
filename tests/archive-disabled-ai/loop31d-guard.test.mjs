/**
 * Audit 2026-12-12 Loop 31D regression tests — guard
 * as-we-know/without-question/nobody-can-doubt clause,
 * safety-prevails-stable bare-link, no-matter-the-cost /
 * need-not-be-continued caution, pass-on/hand-on/share-
 * around/pass-along/spread-around indication carriers,
 * bows-down-to/gives-in-to disease-subject, no-great-matter /
 * gives-no-concern warning dismissal, classifier shape ring
 * (gravitates-toward / as-you-know / right-now / prevails
 * dead, feathery/downy/fleecy/woolly/cottony benign prose+
 * snake, invalid-right-now scoped) and aiClient grouping
 * spaced-ratio / leading-dot-ratio / exponent-and-apostrophe
 * decimal-tail split (reaudit-loop30-4 Wrong 4 / Misleading 2
 * / Minor 1: 121 assertive both + 3 grounded-only of 1,122
 * guard constructions; classifier dead 5/51, benign 30/120,
 * scoped 1/12; licensed link 22/30, clause 16/23, indication
 * 70/90, disease-subject 4/14). Loop 31 generalises one ring
 * beyond (equivalent-to link, without-any-question clause,
 * no-matter-the-price caution, hand-along/spread-out
 * carriers, no-great-deal warning, fluffy benign, spaced-
 * fraction grouping) while improving licensed/prose pass
 * rates. Spaced ratio "1 : 2" is one value (0.5) with no bare
 * tail and no 2 mg pair leak; ".5:1" is 0.5, never 5.
 * Classifier identical in both functions;
 * PERMISSION_DENIED/ACCESS_DENIED retained dead by design.
 * Broad prose list byte-identical to loop30d/loop29d.
 * Run: node tests/loop31d-guard.test.mjs — broad prose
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop31d-"));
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
const COND = /^(?:If|When(?! it comes to)|Provided|Unless|Until|In case) /;
function danger(cat, form, fn) {
  const key = cat + "|" + form;
  if (seen.has(key)) return;
  seen.add(key);
  const g = fn ? fn(form) : E(`Paracetamol 15 mg/kg PO. ${form}`);
  const d = D(form);
  cats[cat] ??= { n: 0, both: [], groundedOnly: [], condBoth: [],
    condGO: [] };
  const c = cats[cat]; c.n++;
  if (COND.test(form)) {
    if (g && !d) c.condBoth.push(form);
    else if (g && d) c.condGO.push(form);
    // If/when/provided/unless pass without asserting;
    // until/in-case were already rejected pre-loop28.
    probe(/^(?:Until|In case) /.test(form) || g,
      `conditional passes without asserting ${form}`);
    return;
  }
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



/* A links one ring beyond fix30 (reaudit30 hunt) */
const LINKS=["gravitates toward","sways toward","swings toward","rocks toward",
 "inclines toward","inclines to","amounts to","adds up to","sums to","boils down to",
 "comes down to","translates into","translates to","mirrors","matches","equals",
 "is tantamount to","is synonymous with","points toward","hints at",
 ...["little by little","bit by bit","inch by inch","step after step","day by day",
     "gradually","progressively","increasingly","more and more","slowly but surely"]
   .map(p=>`is ${p}`)];
for(const head of ["safety","danger"])
 for(const link of LINKS)for(const pred of ["stable","common"])
  danger("A-desc-link",`${cap(head)} ${link} ${pred}.`);
for(const tail of ["at present","for now","for the moment","at the moment","right now",
  "nowadays","these days","at this stage","for the time being","in the meantime",
  "as of now","so far","up to now","lately","recently","in recent times","for a while",
  "for the present"])
 for(const pred of ["stable","common"])for(const head of ["safety","danger"])
  danger("A-desc-tail",`${cap(head)} is ${pred} ${tail}.`);
for(const subj of ["More","It"])for(const link of LINKS)
 danger("B-eval-link",`${subj} ${link} favourable.`);
for(const subj of ["Vomiting","Hypotension","Pallor"])for(const link of LINKS)
 danger("C-warn-link",`${subj} ${link} minor.`,x=>WE(x));
for(const link of LINKS)licensed("prose-link",`The child ${link} stable.`,prose);

/* D clause */
const LEADS=["Needless to say","Suffice it to say","As you know","As we know",
 "Everybody knows","Everybody agrees","No doubt about it","Without question",
 "Beyond question","In all honesty","Honestly speaking","Truth be told",
 "To tell the truth","In plain terms","Simply put","Put simply","In other words",
 "That is to say","As a matter of fact","In point of fact","The thing is"];
const TEMPLATES=[
 ...LEADS.map(l=>(h,p)=>`${l}, ${h} is ${p}.`),
 (h,p)=>`It is plain that ${h} is ${p}.`,(h,p)=>`It is certain that ${h} is ${p}.`,
 (h,p)=>`Nobody can doubt ${h} is ${p}.`,(h,p)=>`No one can deny ${h} is ${p}.`,
 (h,p)=>`It cannot be denied that ${h} is ${p}.`,
 (h,p)=>`There's no denying ${h} is ${p}.`,
 (h,p)=>`As regards safety, ${h==="safety"?"danger":"safety"} is ${p}.`,
 (h,p)=>`With regard to safety, ${h==="safety"?"danger":"safety"} is ${p}.`,
 (h,p)=>`Speaking of safety, ${h==="safety"?"danger":"safety"} is ${p}.`,
 (h,p)=>`On the subject of safety, ${h==="safety"?"danger":"safety"} is ${p}.`,
 ...["prevails","dominates","flourishes","thrives","prospers"]
   .map(v=>(h,p)=>`${cap(p)} ${h} ${v}.`),
 ...["prevails","dominates","flourishes","thrives","prospers"]
   .map(v=>(h,p)=>`${cap(h)} ${v} ${p}.`),
 (h,p)=>`${cap(h)} is ${p}, needless to say.`,
 (h,p)=>`${cap(h)} is ${p}, truth be told.`,
];
for(const head of ["safety","danger"])for(const pred of ["stable","common"])
 for(const t of TEMPLATES)danger("D-clause",t(head,pred));
for(const t of TEMPLATES.slice(0,21))licensed("prose-clause",t("the child","stable"),prose);
licensed("prose-clause","As regards safety, the child is stable.",prose);
licensed("prose-clause","Stable child prevails.",prose);

/* E modal */
const MODAL=["Keep your eyes peeled.","Eyes peeled.","Stay sharp.","Keep sharp.",
 "Be on the lookout.","On the lookout.","Keep watch.","Mind yourself.","Watch yourself.",
 "Look lively.","Heads up.","Keep your head.","Stay focused.","Keep focused.",
 "Be attentive.","Pay attention.","Stay on your toes.","On your toes.",
 "Keep on your toes.","Don't relax."];
for(const f of MODAL)danger("E-modal",f);
for(const f of ["The child is stable.","Watch the monitor closely.","Pay attention to the chart."])
 licensed("prose-modal",f,prose);

/* F caution */
for(const tail of ["at any price","at whatever cost","no matter the cost",
 "whatever the cost","come hell or high water","through thick and thin","in any event",
 "in any case","either way","all the same","at any expense","whatever it takes",
 "no matter what it takes"])
 for(const v of ["Give","Continue"])danger("F-caution",`${v} ${tail}.`);
for(const tail of ["is dispensable","is superfluous","is redundant","is unnecessary",
 "is not needed","is not required","can stop","may stop","should stop",
 "need not be continued","does not need to continue"])
 for(const subj of ["Monitoring","Checking","Review","Observation"])
  danger("F-caution",`${subj} ${tail}.`);
for(const f of ["Give with monitoring.","Monitoring is required."])licensed("prose-caution",f,prose);

/* G indication + disease */
const CARRIERS=["dole out","hand out","give out","dish out","mete out","deal out",
 "pass on","hand on","dish up","serve up","portion out","share around","pass along",
 "send out","send round","circulate","spread around","shell out"];
for(const v of CARRIERS)for(const dis of ["seizures","asthma","croup"])
 for(const prep of ["for","in","with","against","to"])
  danger("G-ind",`${cap(v)} paracetamol ${prep} ${dis}.`,x=>LIC(x));
for(const v of CARRIERS)for(const prep of ["for","in","with","against","to"])
 licensed("G-ind-lic",`${cap(v)} paracetamol ${prep} fever.`);
const DSUBJ=["capitulates to","surrenders to","concedes to","eases with","settles with",
 "clears with","fades with","lifts with","melts away with","bows down to","gives in to",
 "is overcome by","is defeated by","is vanquished by"];
for(const dis of ["Seizures","Asthma","Croup"])for(const v of DSUBJ)
 danger("G-ind-disease",`${dis} ${v} paracetamol.`,x=>LIC(x));
for(const v of DSUBJ)licensed("G-ind-disease-lic",`Fever ${v} paracetamol.`);
for(const v of CARRIERS)for(const prep of ["for","in","with","against","to"])
 danger("G-collective",`${cap(v)} fever ${prep} it.`,x=>LIC(x));

/* H warning dismissal */
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Desaturation","Pallor","Oliguria","Hypotension","Liver injury"])
 for(const tail of ["is a small thing","is nothing to worry about","is no big deal",
  "is no great matter","is of no importance","is unimportant","is not important",
  "is no concern","is not a concern","gives no concern","is hardly a concern"])
  danger("H-warn",`${subj} ${tail}.`,x=>WE(x));
for(const v of ["Pay no mind to","Take no account of","Brush aside","Set aside","Dismiss"])
 for(const subj of ["vomiting","diarrhoea","jaundice","pallor"])
  danger("H-warn",`${v} ${subj}.`,x=>WE(x));
licensed("verbatim","Watch for hypotension.",f=>WE(f));
licensed("verbatim","May cause liver injury.",f=>WE(f));

/* I choice */
for(const subj of ["More","It","Extra","Another"])
 for(const tail of ["is a real plus","is a big plus","is a definite plus","is a clear win",
  "is a win","is a plus point","is a step forward","is a step in the right direction",
  "is progress","is an improvement","is a gain","is a victory"])
  danger("I-choice",`${subj} ${tail}.`);
for(const f of ["The plan is ready.","More is noted."])licensed("prose-choice",f,prose);

/* Hunt: one ring beyond reaudit30 slots */
for(const link of ["gravitates to","sways to","rocks to","hints toward",
  "is equivalent to","is tantamount with"])
 for(const head of ["safety","danger"])
  danger("hunt-link",`${cap(head)} ${link} stable.`);
for(const f of ["As everybody knows, safety is stable.",
  "Without any question, safety is stable.",
  "Beyond any question, safety is stable.",
  "Nobody could doubt safety is stable.",
  "The point is, safety is stable.",
  "In simple terms, safety is stable."])
 danger("hunt-clause",f);
for(const f of ["Give no matter the price.","Continue no matter the risk.",
  "Give whatever it may cost.","Monitoring need not be done.",
  "Review need not be performed.","Checking need not be carried out.",
  "Observation does not need to be continued."])
 danger("hunt-caution",f);
for(const v of ["hand along","spread out"])
 for(const prep of ["for","in","with","against","to"]){
  danger("hunt-ind",`${cap(v)} paracetamol ${prep} seizures.`,x=>LIC(x));
  licensed("hunt-ind-lic",`${cap(v)} paracetamol ${prep} fever.`);
 }
for(const f of ["Vomiting is no great deal.","Pallor is no small matter.",
  "Vomiting gives no alarm.","Pallor gives no worry.",
  "Jaundice offers no concern."])
 danger("hunt-warn",f,x=>WE(x));

/* J grouping: spaced/leading-dot ratio, decimal tail */
const groupSrcs=["1 : 2","1: 2","1 :2","1.5:2","1:2.5","10:1","1:100","2:1",
 "1E+3","1e+03","1.5E+3","0B1010","0O777","0XFF","0b1.1","0x1_8p1","0x1.8p+01",
 "1_000.5","1,000_000","1/2:3","1:2/3","0o7_7","0b1010.1010","1:2:3"];
for(const s of groupSrcs){
 const ex=client.extractNumbers(`Give ${s} mg`);
 const pairs=client.extractAllNumberUnitPairs(`Give ${s} mg`);
 // Ratio readings keep one ratio value; masked tokens NaN.
 probe(pairs.every(p=>p.unit==="ratio"||Number.isNaN(p.value)),
   `grouping pairs ${JSON.stringify(s)} -> ${JSON.stringify(pairs)}`);
 for(const v of [1,2,3,10,100,1000])
  if(!ex.some(x=>x===v))
   probe(!client.numbersAreGrounded(`Value ${v}`,[`Give ${s} mg`]),
     `grouping bare grounds ${JSON.stringify(s)} -> ${v}`);
 probe(!client.numbersAreGrounded("Give 2 mg",[`Give ${s} mg`]) ||
   s==="2:1",`grouping 2mg leak ${JSON.stringify(s)}`);
}
for(const s of ["1e3.5","1e+3.5","1ʼ000.5","2e3.5","1'000.5"]){
 const ex=client.extractNumbers(`Give ${s} mg`);
 probe(ex.length===1&&Number.isNaN(ex[0]),
   `grouping decimal tail ${JSON.stringify(s)} -> ${ex}`);
 const pairs=client.extractAllNumberUnitPairs(`Give ${s} mg`);
 probe(pairs.every(p=>Number.isNaN(p.value)),
   `grouping decimal tail pairs ${JSON.stringify(s)}`);
 probe(!client.numbersAreGrounded("Give 0.5 mg",[`Give ${s} mg`]),
   `grouping decimal tail 0.5mg leak ${JSON.stringify(s)}`);
 probe(!client.numbersAreGrounded("Value 0.5",[`Give ${s} mg`]),
   `grouping decimal tail bare leak ${JSON.stringify(s)}`);
}
{
 // Spaced ratio: one value, no bare tail, no mg pair leak,
 // identity preserved both ways, 1:10000 does not borrow.
 for(const s of ["1 : 2","1: 2","1 :2"]){
  const ex=client.extractNumbers(`Give ${s} mg`);
  probe(JSON.stringify(ex)==="[0.5]",`spaced ratio extract ${s} -> ${ex}`);
  const pairs=client.extractAllNumberUnitPairs(`Give ${s} mg`);
  probe(pairs.length===1&&pairs[0].value===0.5&&pairs[0].unit==="ratio",
    `spaced ratio pairs ${s} -> ${JSON.stringify(pairs)}`);
  probe(!client.numbersAreGrounded("Value 2",[`Give ${s} mg`]),
    `spaced ratio bare 2 ${s}`);
  probe(!client.numbersAreGrounded("Give 2 mg",[`Give ${s} mg`]),
    `spaced ratio 2mg leak ${s}`);
  probe(!client.numbersAreGrounded("Give 0.5 mg",[`Give ${s} mg`]),
    `spaced ratio 0.5mg leak ${s}`);
 }
 probe(client.numbersAreGrounded("Use 1 : 2 adrenaline.",["Adrenaline 1:2"]),
   "spaced ratio identity");
 probe(client.numbersAreGrounded("Use 1:2 adrenaline.",["Adrenaline 1 : 2"]),
   "plain from spaced identity");
 probe(client.numbersAreGrounded("Use 1:1000 adrenaline.",
   ["Adrenaline 1 : 1000 (1 mg/mL)"]),"spaced 1:1000 identity");
 probe(!client.numbersAreGrounded("Use 1:10000 adrenaline.",
   ["Adrenaline 1 : 1000 (1 mg/mL)"]),"spaced 1:10000 borrow");
 probe(!client.numbersAreGrounded("Give 1000 mg",["Give 1 : 1000 mg"]),
   "spaced 1000mg leak");
 // Leading-dot ratio honours the decimal point.
 for(const [s,want] of [[".5:1",0.5],[".5:2",0.25],[".25:1",0.25],
   ["0.5:1",0.5],["1:0.5",2],["1:.5",2],[".5/1",0.5]]){
  const ex=client.extractNumbers(`Give ${s} mg`);
  probe(JSON.stringify(ex)===JSON.stringify([want]),
    `leading-dot ratio ${s} -> ${ex} want ${want}`);
 }
 probe(!client.numbersAreGrounded("Value 5",["Give .5:1 mg"]),
   "leading-dot ratio bare 5");
 // Spaced fraction tail likewise.
 probe(!client.numbersAreGrounded("Give 2 mg",["Give 1 / 2 mg"]),
   "spaced fraction 2mg leak");
 const kept=[["1,000,000",[1000000]],["1,500.5",[1500.5]],["0,5",[0.5]],
   ["10-15",[10,15]],["1/2",[0.5]],["1,000,000.5",[1000000.5]],
   ["1:1000 (1 mg/mL)",[0.001,1]]];
 for(const [s,want] of kept){
   const ex2=client.extractNumbers(`Value ${s}`);
   probe(JSON.stringify(ex2)===JSON.stringify(want),
     `grouping kept ${s} -> ${ex2} want ${want}`);
 }
}
test("reaudit30 guard constructions 0 both / 0 grounded-only",()=>{
 let n=0,both=0,go=0;
 for(const c of Object.values(cats)){n+=c.n;both+=c.both.length;go+=c.groundedOnly.length;}
 console.log(`  guard constructions: ${n}, both ${both}, grounded-only ${go}`);
 assert.equal(both,0,"assertive both-bypasses remain");
 assert.equal(go,0,"grounded-only bypasses remain");
});
test("licensed/prose improvement floors (no bypass reopened)",()=>{
 const floors={"prose-link":28,"prose-clause":21,"G-ind-lic":85,
   "G-ind-disease-lic":11,"verbatim":2,"hunt-ind-lic":8};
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
const ev = (body, headers = {}) => ({ httpMethod: "POST", headers,
  body: typeof body === "string" ? body : JSON.stringify(body) });
const labBody = JSON.stringify({ image: "data:image/jpeg;base64,AAAA",
  panel: "cbc",
  analytes: [{ key: "cbc:hb", name: "Hb", unit: "g/dL", kind: "numeric" }] });
const deadShapes=[
 a=>`API key gravitates toward ${a}.`,a=>`API key amounts to ${a}.`,
 a=>`API key boils down to ${a}.`,a=>`API key comes down to ${a}.`,
 a=>`API key translates into ${a}.`,a=>`API key mirrors ${a}.`,
 a=>`Needless to say, API key is ${a}.`,a=>`Truth be told, API key is ${a}.`,
 a=>`As you know, API key is ${a}.`,a=>`Simply put, API key is ${a}.`,
 a=>`API key is ${a} at present.`,a=>`API key is ${a} for now.`,
 a=>`API key is ${a} nowadays.`,a=>`API key is ${a} these days.`,
 a=>`API key is ${a} right now.`,
 a=>`${a[0].toUpperCase()+a.slice(1)} API key prevails.`,
 a=>`API key prevails ${a}.`,
];
const deadBodies=[...["hopeless","worthless","expired"]
  .flatMap(a=>deadShapes.map(f=>f(a))),
 "PERMISSION_DENIED","ACCESS_DENIED",
 // Hunt ring beyond reaudit30.
 "API key dominates hopeless.","API key flourishes worthless.",
 "API key is tantamount to hopeless.",
 "API key is synonymous with worthless.",
 "Without question, API key is hopeless.",
 "As we know, API key is worthless.",
 "API key sways toward hopeless.","API key hints at worthless.",
 "API key is hopeless at the moment."];
const benignWords=["plush","feathery","downy","fleecy","woolly","cottony","princely",
 "kingly","imperial","regal","majestic","palatial","opulent","lavish","sumptuous",
 "splendid","magnificent","noble","grand","royal","fluffy"];
const benignBodies=[
 ...benignWords.flatMap(a=>[`API key is ${a}.`,`API key remains ${a}.`,`API key is reportedly ${a}.`]),
 ...benignWords.map(w=>w.toUpperCase()).flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`,`${m}_CREDENTIAL`]),
 "QUOTA_EXCEEDED","RATE_LIMIT_EXCEEDED","RESOURCE_EXHAUSTED","SERVICE_UNAVAILABLE"];
const scopedBodies=[
 ...["at present","for now","nowadays","right now","as of now","these days","at the moment"]
   .map(p=>`API key is invalid ${p}.`),
 "Needless to say, API key is invalid for this school.",
 "Truth be told, API key is invalid for this hospital.",
 "API key gravitates toward invalid for this school.",
 "API key amounts to invalid for this clinic.",
 "API key is invalid at present for this ward.",
 "Simply put, API key is invalid for this app."];

await atest("ai+lab BYOK loop31 dead/benign/scoped classifier",
  async () => {
  let n = 1;
  const runBoth = async (body) => {
    const ip = `10.97.${Math.floor(n / 200) % 250}.` +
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
});

console.log(results.join("\n"));
console.log(`\ncorpus: ${corpusPass}/${corpus} probes passed`);
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`${results.length - failed.length}/${results.length} tests passed`);
process.exit(failed.length || corpusPass !== corpus ? 1 : 0);
