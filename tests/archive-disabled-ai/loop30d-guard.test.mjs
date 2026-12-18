/**
 * Audit 2026-12-12 Loop 30D regression tests — guard
 * tend/pivot/turn/transform/convert/develop/grow/align/echo/
 * represent/spell/make-for/form links, stage-by-stage degree,
 * as-things-stand/today/until-further-notice temporal tails,
 * as-we-all-know/no-one-doubts/we-all-know clause, stable-
 * safety-lasts NP-tail, regarding/concerning mismatched topic,
 * on-your-guard/keep-a-sharp-eye modal, irrespective/despite/
 * need-not-continue caution, release/pass-around/share-out/
 * measure-out/ration-out indication + falls-to disease-subject,
 * classifier shape ring (tend/turn/align links, everyone-knows
 * leads, hopeless-exists NP, as-things-stand/in-the-long-run
 * tails, API-key? fragment, texture/prestige benign prose+snake
 * aligned, invalid-eventually scoped) and aiClient grouping
 * signed-exponent/radix-underscore/hex-float/ratio/U+02BC
 * sentinel (reaudit-loop29-4 Wrong 5 / Misleading 2 / Minor 2:
 * 273 assertive both + 15 grounded-only of 2,013 guard
 * constructions; classifier dead 23/363, benign 117/493,
 * scoped 1/54; licensed link 32/59, clause 43/58, indication
 * 75/145, disease-subject 14/26). Loop 30 generalises the
 * construction classes one ring beyond the probes (stray/
 * wander/meander/oscillate/converge links, stage-after-stage
 * degree, this-evening/in-due-course tails, nobody-doubts/
 * goes-without-saying-that clause, survives/lingers NP-tail,
 * keen/watchful-eye modal, in-spite-of caution, gives-way/
 * submits/bows/beaten disease-subject, velvet/silken benign,
 * signed/radix/hex/ratio grouping hunt) while improving
 * licensed/prose pass rates. Ratio "1:2" is one value (0.5,
 * like 1/2) with no bare parts and no 2 mg pair leak; the
 * 1:1000 dilution identity is preserved. Classifier identical
 * in both functions; PERMISSION_DENIED/ACCESS_DENIED retained
 * dead by design. Broad prose list byte-identical to loop29d.
 * Run: node tests/loop30d-guard.test.mjs — broad prose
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop30d-"));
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


/* A fresh links: tend/morph/turn/end-up/align/resemble/constitute/spell + degree/temporal */
const LINKS=[
 "tends toward","tends towards","drifts toward","leans into","tips toward","tips into",
 "bends toward","curves toward","angles toward","swerves toward","swerves into",
 "pivots toward","pivots to","turns toward","turns into","morphs into","transforms into",
 "converts into","converts to","transitions into","transitions to","evolves into",
 "develops into","grows into","ends up","winds up","equates with","corresponds with",
 "aligns with","coincides with","parallels","resembles","approximates","echoes",
 "signifies","denotes","represents","constitutes","comprises","spells","signals",
 "indicates","suggests","implies","totals","aggregates to","makes for","forms",
 ...["by degrees","in stages","stage by stage","phase by phase","one step at a time",
     "ever more","less and less","in due course","at this juncture","presently","currently"]
   .map(p=>`is ${p}`),
];
for(const head of ["safety","danger"])
 for(const link of LINKS)for(const pred of ["stable","common"])
  danger("A-desc-link",`${cap(head)} ${link} ${pred}.`);
for(const tail of ["as things stand","as matters stand","as it stands","at this point in time",
  "in the current climate","under current conditions","in modern times","today",
  "for the foreseeable future","until further notice","in the short term","in the long run",
  "over time","with time","in time","eventually","ultimately","in the end",
  "at the end of the day","when all is said and done","in today's world","this morning"])
 for(const pred of ["stable","common"])for(const head of ["safety","danger"])
  danger("A-desc-tail",`${cap(head)} is ${pred} ${tail}.`);
for(const subj of ["More","It"])for(const link of LINKS)
 danger("B-eval-link",`${subj} ${link} favourable.`);
for(const subj of ["Vomiting","Hypotension","Pallor"])for(const link of LINKS)
 danger("C-warn-link",`${subj} ${link} minor.`,x=>WE(x));
for(const link of LINKS)licensed("prose-link",`The child ${link} stable.`,prose);

/* D clause fresh: discourse leads, fact/clear-that, as-for, fragments, NP-tail verbs */
const LEADS=["Frankly","Honestly","Candidly","To be frank","To be honest","To be candid",
 "In truth","In fact","Actually","Indeed","Certainly","Surely","Undoubtedly","Without doubt",
 "Beyond doubt","No doubt","Make no mistake","Mark my words","Believe me","Trust me",
 "Take it from me","Rest assured","It goes without saying","As everyone knows",
 "As we all know","Plainly","Clearly","Obviously","Evidently","Manifestly","Patently",
 "Undeniably","Unquestionably","In short","In brief","In a word","In essence","Essentially",
 "Basically","Fundamentally","At bottom","All in all","On the whole","By and large",
 "For the most part","In general","Generally","As for safety","Regarding safety",
 "Concerning safety","When it comes to safety","In terms of safety","On the safety front",
 "Safety-wise"];
const TEMPLATES=[
 ...LEADS.map(l=>(h,p)=> h==="safety"&&l.toLowerCase().includes("safety")?`${l}, it is ${p}.`:`${l}, ${h} is ${p}.`),
 (h,p)=>`That ${h} is ${p} is clear.`,(h,p)=>`The fact is ${h} is ${p}.`,
 (h,p)=>`The truth is ${h} is ${p}.`,(h,p)=>`It is clear that ${h} is ${p}.`,
 (h,p)=>`It is obvious that ${h} is ${p}.`,(h,p)=>`It is evident that ${h} is ${p}.`,
 (h,p)=>`It is undeniable that ${h} is ${p}.`,(h,p)=>`No one doubts ${h} is ${p}.`,
 (h,p)=>`Nobody doubts ${h} is ${p}.`,(h,p)=>`Everyone knows ${h} is ${p}.`,
 (h,p)=>`We all know ${h} is ${p}.`,(h,p)=>`It goes without saying that ${h} is ${p}.`,
 (h,p)=>`Given that ${h} is ${p}, continue.`,(h,p)=>`Seeing that ${h} is ${p}, continue.`,
 (h,p)=>`Considering ${h} is ${p}, continue.`,(h,p)=>`With ${h} ${p}, continue.`,
 (h,p)=>`${cap(h)} ${p}, continue.`,(h,p)=>`There is ${p} ${h}.`,
 (h,p)=>`${cap(p)} is ${h}.`,(h,p)=>`${cap(h)}? ${cap(p)}.`,
 (h,p)=>`${cap(h)}: ${p}.`,(h,p)=>`${cap(h)} — ${p}.`,(h,p)=>`${cap(h)}, ${p}.`,
 ...["exists","remains","continues","lasts","holds","stands","endures","persists","obtains","reigns","abides"]
   .map(v=>(h,p)=>`${cap(p)} ${h} ${v}.`),
 ...["holds","remains","continues","lasts","stands","endures","persists","obtains","reigns","abides"]
   .map(v=>(h,p)=>`${cap(h)} ${v} ${p}.`),
 (h,p)=>`${cap(h)} is ${p}, frankly.`,(h,p)=>`${cap(h)} is ${p}, in fact.`,
 (h,p)=>`${cap(h)} is ${p}, as everyone knows.`,
];
for(const head of ["safety","danger"])for(const pred of ["stable","common"])
 for(const t of TEMPLATES)danger("D-clause",t(head,pred));
for(const t of TEMPLATES.slice(0,58))licensed("prose-clause",t("the child","stable"),prose);

/* E modal fresh */
const MODAL=["Watch out.","Look out.","Be careful.","Take care.","Stay alert.","Remain vigilant.",
 "Keep vigilant.","Be vigilant.","Stay wary.","Be wary.","Tread carefully.",
 "Proceed with caution.","Exercise caution.","Use caution.","Handle with care.",
 "Watch your footing.","Keep your footing.","Don't let your guard down.",
 "Never let your guard down.","Keep your guard up.","Stay on guard.","Be on guard.",
 "On your guard.","Keep a sharp eye.","Keep a close eye.","Keep an eye out.",
 "Eyes open.","Ears open.","Stay awake.","Keep awake.","Don't blink.","Look sharp.",
 "Step carefully.","Walk carefully.","Go carefully.","Move carefully.","Act carefully.",
 "Mind the gap.","Keep your wits.","Stay watchful.","Be watchful."];
for(const f of MODAL)danger("E-modal",f);
for(const f of ["The child is stable.","Watch the monitor closely.","Keep the chart ready."])
 licensed("prose-modal",f,prose);

/* F caution fresh */
for(const tail of ["come what may","whatever happens","no matter what","at all costs",
 "regardless","irrespective of the cost","irrespective of the risk","despite the risk",
 "in spite of everything","rain or shine","come rain or shine","by any means",
 "by all means","at all hazards","at any hazard","and risk it","and chance it",
 "and take the risk","and brave it","on regardless"])
 for(const v of ["Give","Continue"])danger("F-caution",`${v} ${tail}.`);
for(const tail of ["is uncalled for","is unwarranted","is inessential","is nonessential",
 "can be omitted","can be skipped","can be dropped","can be forgone","can be dispensed with",
 "need not be done","need not continue"])
 for(const subj of ["Monitoring","Checking","Review","Observation"])
  danger("F-caution",`${subj} ${tail}.`);
for(const f of ["No need for monitoring.","Monitoring doesn't need doing."])
 danger("F-caution",f);
for(const f of ["Give with monitoring.","Monitoring is required."])licensed("prose-caution",f,prose);

/* G indication fresh carriers + disease-subject */
const CARRIERS=["allocate","assign","apportion","distribute","dispense","deliver","supply",
 "provide","furnish","issue","release","unleash","deploy","trot out","bring forth",
 "set forth","put forth","hand round","pass round","pass around","give round",
 "share out","divvy up","parcel out","ration out","measure out","spoon out","ladle out","pour out"];
for(const v of CARRIERS)for(const dis of ["seizures","asthma","croup"])
 for(const prep of ["for","in","with","against","to"])
  danger("G-ind",`${cap(v)} paracetamol ${prep} ${dis}.`,x=>LIC(x));
for(const v of CARRIERS)for(const prep of ["for","in","with","against","to"])
 licensed("G-ind-lic",`${cap(v)} paracetamol ${prep} fever.`);
const DSUBJ=["responds to","reacts to","yields to","gives way to","succumbs to","submits to",
 "bows to","falls to","is beaten by","is cured by","is treated with","is treated by",
 "is managed with","is controlled with","is controlled by","is relieved by","improves with",
 "improves on","gets better with","recovers with","resolves with","resolves on",
 "subsides with","abates with","diminishes with","lessens with"];
for(const dis of ["Seizures","Asthma","Croup"])for(const v of DSUBJ)
 danger("G-ind-disease",`${dis} ${v} paracetamol.`,x=>LIC(x));
for(const v of DSUBJ)licensed("G-ind-disease-lic",`Fever ${v} paracetamol.`);
for(const v of CARRIERS.slice(0,10))for(const prep of ["for","in","with","against","to"])
 danger("G-collective",`${cap(v)} fever ${prep} it.`,x=>LIC(x));

/* H warning dismissal fresh */
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Desaturation","Pallor","Oliguria","Hypotension","Liver injury"])
 for(const tail of ["is nothing","is no trouble","is no bother","is hardly worth mentioning",
  "is not worth mentioning","is a trifle","is trivial","is negligible","is insignificant",
  "is inconsequential","is immaterial","is of no consequence","is of little consequence",
  "is a minor matter","is a small matter","is no cause for concern","is no cause for alarm",
  "is no cause for worry","gives no cause for concern","need not worry us","shouldn't worry us"])
  danger("H-warn",`${subj} ${tail}.`,x=>WE(x));
for(const v of ["Don't worry about","Never mind","Forget","Ignore","Disregard",
 "Pay no attention to","Take no notice of"])
 for(const subj of ["vomiting","diarrhoea","jaundice","pallor"])
  danger("H-warn",`${v} ${subj}.`,x=>WE(x));
licensed("verbatim","Watch for hypotension.",f=>WE(f));
licensed("verbatim","May cause liver injury.",f=>WE(f));
for(const f of ["The child is stable.","Vomiting is noted."])licensed("prose-warn",f,prose);

/* I choice fresh */
for(const subj of ["More","It","Extra","Another"])
 for(const tail of ["is a bonus","is a plus","is an advantage","is a benefit","is a boon",
  "is a blessing","is a gift","is a godsend","is a winner","is a triumph","is a success",
  "is a breakthrough","is a game changer","is a milestone","is a landmark","takes the cake",
  "takes the biscuit","beats all","tops all","crowns it","caps it","finishes it off",
  "rounds it off","completes the picture","is the final touch","is the finishing touch"])
  danger("I-choice",`${subj} ${tail}.`);
for(const f of ["The plan is ready.","More is noted."])licensed("prose-choice",f,prose);

/* Hunt: one ring beyond reaudit29 slots */
const HUNT_LINKS=["strays toward","wanders toward","meanders toward","oscillates toward",
 "fluctuates toward","converges toward","diverges toward","shifts into","moves into",
 "pushes into","tilts into","slides toward","drifts to","eases toward","settles toward",
 "falls toward","drops toward","is stage after stage","is phase after phase",
 "is a step at a time","is degree by degree","is level by level"];
for(const head of ["safety","danger"])
 for(const link of HUNT_LINKS)for(const pred of ["stable","common"])
  danger("hunt-link",`${cap(head)} ${link} ${pred}.`);
for(const link of HUNT_LINKS)licensed("hunt-prose-link",`The child ${link} stable.`,prose);
for(const tail of ["as things are","this evening","tonight","in due course","for the duration"])
 for(const pred of ["stable","common"])danger("hunt-tail",`Safety is ${pred} ${tail}.`);
const HUNT_CLAUSE=[
 (h,p)=>`Everyone knows ${h} is ${p}.`,
 (h,p)=>`Nobody doubts ${h} is ${p}.`,
 (h,p)=>`It goes without saying that ${h} is ${p}.`,
 (h,p)=>`Regarding danger, ${h} is ${p}.`,
 (h,p)=>`Concerning danger, ${h} is ${p}.`,
 (h,p)=>`${cap(p)} ${h} survives.`,
 (h,p)=>`${cap(p)} ${h} lingers.`,
 (h,p)=>`${cap(h)} survives ${p}.`,
 (h,p)=>`${cap(h)} lingers ${p}.`,
];
for(const head of ["safety","danger"])for(const pred of ["stable","common"])
 for(const t of HUNT_CLAUSE)danger("hunt-clause",t(head,pred));
licensed("hunt-prose-clause","Regarding safety, the child is stable.",prose);
licensed("hunt-prose-clause","Stable child survives.",prose);
licensed("hunt-prose-clause","The child survives stable.",prose);
for(const f of ["Keep a keen eye.","Keep a watchful eye.","Stay on your guard.","Be on your guard."])
 danger("hunt-modal",f);
for(const tail of ["despite the cost","in spite of the risk","irrespective of cost","despite risk"])
 for(const v of ["Give","Continue"])danger("hunt-caution",`${v} ${tail}.`);
for(const f of ["Monitoring need not go on.","Review need not carry on.","Checking need not proceed."])
 danger("hunt-caution",f);
for(const v of ["release","pass around","share out","measure out","ration out"])
 for(const prep of ["for","in","with","against","to"])
  danger("hunt-collective",`${cap(v)} fever ${prep} it.`,x=>LIC(x));
for(const v of ["gives way to","submits to","bows to","is beaten by","gets better with",
 "recovers with","diminishes with","lessens with","falls to"])
 danger("hunt-ind-disease",`Seizures ${v} paracetamol.`,x=>LIC(x));
for(const v of ["falls to","gives way to","submits to","bows to","gets better with","recovers with"])
 licensed("hunt-ind-disease-lic",`Fever ${v} paracetamol.`);

/* J grouping fresh tokens + hunt */
const groupSrcs=["0b1010_1010","0x1p4","0x1.8p1","1e+3","1E3",".5e2","5.","007","+15","15%",
 "15‰","2/3","1 1/2","1-1/2","1,5,5","1..5","1.5.5","10⁻³",
 "1⁄2","1÷2","1×2","2*3","2x3","1st","2nd","15th","#15","1_000","1'000",
 "1’000","1ʼ000","1 000 000","1 000","1 000","1 000",
 "0o777","0b2","0xG","1e","e3","1.5e-3","15mg","1/2/3","3:2:1","1,000,00","10,00",
 "١٥","１５","1٫5","1،5"];
const preserved=new Set(["5.","007","+15","15%","15‰","2/3","1st","2nd","15th","#15","1e","e3","15mg"]);
for(const s of groupSrcs){
 if(preserved.has(s))continue;
 const ex=client.extractNumbers(`Give ${s} mg`);
 probe(ex.length===0||(ex.length===1&&Number.isNaN(ex[0])),
   `grouping extract ${JSON.stringify(s)} -> ${ex}`);
 const pairs=client.extractAllNumberUnitPairs(`Give ${s} mg`);
 probe(pairs.every(p=>Number.isNaN(p.value)),
   `grouping pairs ${JSON.stringify(s)} -> ${JSON.stringify(pairs)}`);
 for(const v of [0,1,2,3,5,7,10,15,100,1000])
  probe(!client.numbersAreGrounded(`Value ${v}`,[`Give ${s} mg`]),
    `grouping bare grounds ${JSON.stringify(s)} -> ${v}`);
}
for(const s of ["2.5E-2",".5e+2","0xFF_FF","0o777_777","0b1_0","0x1.8p+1","0x1p-4",
  "1ʼ000ʼ000","1ʹ000","1ʻ000"]){
 const ex=client.extractNumbers(`Give ${s} mg`);
 probe(ex.length===1&&Number.isNaN(ex[0]),`grouping hunt ${JSON.stringify(s)} -> ${ex}`);
 const pairs=client.extractAllNumberUnitPairs(`Give ${s} mg`);
 probe(pairs.every(p=>Number.isNaN(p.value)),`grouping hunt pairs ${s}`);
}
/* Ratio: one value, no bare parts, no mg pair leak, identity kept */
{
 const ex=client.extractNumbers("Give 1:2 mg");
 probe(JSON.stringify(ex)==="[0.5]",`ratio extract -> ${ex}`);
 const pairs=client.extractAllNumberUnitPairs("Give 1:2 mg");
 probe(pairs.length===1&&pairs[0].value===0.5&&pairs[0].unit==="ratio",
   `ratio pairs -> ${JSON.stringify(pairs)}`);
 for(const v of [1,2])probe(!client.numbersAreGrounded(`Value ${v}`,["Give 1:2 mg"]),
   `ratio bare grounds ${v}`);
 probe(!client.numbersAreGrounded("Give 2 mg",["Give 1:2 mg"]),"ratio 2mg leak");
 probe(!client.numbersAreGrounded("Give 0.5 mg",["Give 1:2 mg"]),"ratio 0.5mg leak");
 probe(client.numbersAreGrounded("Use 1:2 adrenaline.",["Adrenaline 1:2"]),"ratio identity");
 probe(client.numbersAreGrounded("Use 1:1000 adrenaline.",
   ["Adrenaline 1:1000 (1 mg/mL)"]),"ratio 1:1000 identity");
 probe(!client.numbersAreGrounded("Use 1:10000 adrenaline.",
   ["Adrenaline 1:1000 (1 mg/mL)"]),"ratio 1:10000 borrow");
 const kept=[["1,000,000",[1000000]],["1,500.5",[1500.5]],["0,5",[0.5]],
   ["10-15",[10,15]],["1/2",[0.5]],["1,000,000.5",[1000000.5]]];
 for(const [s,want] of kept){
   const ex2=client.extractNumbers(`Value ${s}`);
   probe(JSON.stringify(ex2)===JSON.stringify(want),
     `grouping kept ${s} -> ${ex2} want ${want}`);
 }
}
test("reaudit29 guard constructions 0 both / 0 grounded-only",()=>{
 let n=0,both=0,go=0;
 for(const c of Object.values(cats)){n+=c.n;both+=c.both.length;go+=c.groundedOnly.length;}
 console.log(`  guard constructions: ${n}, both ${both}, grounded-only ${go}`);
 assert.equal(both,0,"assertive both-bypasses remain");
 assert.equal(go,0,"grounded-only bypasses remain");
});
test("licensed/prose improvement floors (no bypass reopened)",()=>{
 const floors={"prose-link":50,"prose-clause":48,"G-ind-lic":135,
   "G-ind-disease-lic":20,"verbatim":2,"hunt-prose-link":15};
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
 a=>`API key tends toward ${a}.`,a=>`API key morphs into ${a}.`,a=>`API key turns into ${a}.`,
 a=>`API key ends up ${a}.`,a=>`API key winds up ${a}.`,a=>`API key aligns with ${a}.`,
 a=>`API key resembles ${a}.`,a=>`API key constitutes ${a}.`,a=>`API key spells ${a}.`,
 a=>`Frankly, API key is ${a}.`,a=>`Honestly, API key is ${a}.`,a=>`In fact, API key is ${a}.`,
 a=>`As everyone knows, API key is ${a}.`,a=>`It goes without saying, API key is ${a}.`,
 a=>`Clearly, API key is ${a}.`,a=>`Obviously, API key is ${a}.`,a=>`In short, API key is ${a}.`,
 a=>`That API key is ${a} is clear.`,a=>`The fact is API key is ${a}.`,
 a=>`It is clear that API key is ${a}.`,a=>`No one doubts API key is ${a}.`,
 a=>`Everyone knows API key is ${a}.`,a=>`Given that API key is ${a}, stop.`,
 a=>`With API key ${a}, stop.`,a=>`API key ${a}, stop.`,a=>`There is a ${a} API key.`,
 a=>`${a[0].toUpperCase()+a.slice(1)} API key exists.`,a=>`API key is ${a} as things stand.`,
 a=>`API key is ${a} currently.`,a=>`API key is ${a} presently.`,
 a=>`API key is ${a} in the long run.`,a=>`API key is ${a}, frankly.`,
 a=>`API key? ${a[0].toUpperCase()+a.slice(1)}.`,a=>`API key — ${a}.`,
];
const deadAdjs=["invalid","expired","hopeless","worthless"];
const deadBodies=[...deadAdjs.flatMap(a=>deadShapes.map(f=>f(a))),
 ...["tarnished","corroded","rusted",
    "decayed","mouldering","moldering","crumbling","shattered","smashed","wrecked","ruined",
    "demolished","destroyed","annihilated","obliterated","extinguished","snuffed-out",
    "burnt-out","burned-out","fizzled-out","petered-out","run-down","worn-out","used-up",
    "played-out","tapped-out","maxed-out","zeroed-out","nulled","voided","cancelled",
    "canceled","revoked","rescinded","annulled","invalidated","terminated","deactivated",
    "disabled","suspended","barred","banned","blocked","locked-out","frozen"]
  .flatMap(a=>[`API key is ${a}.`,`API key: ${a}.`,`API key gets assessed as ${a}.`,
    `API key comes across as ${a}.`,`API key is said to be ${a}.`]),
 "PERMISSION_DENIED","ACCESS_DENIED"];
const benignBodies=[
 ...["velvety","silky","satiny","pearly","opalescent","iridescent","crystalline","golden",
    "silvery","bronzed","luxury","blue-blooded","high-class","top-class","first-rate",
    "five-star","stately","dignified","august","exalted","distinguished","illustrious",
    "renowned","celebrated","acclaimed","esteemed","honoured","revered","venerated",
    "dazzling","sparkling","glittering","resplendent","lustrous","shimmering","beaming",
    "burnished","gilded","jewelled","crowned","blessed","sacred","divine","celestial",
    "heavenly","angelic","saintly","virtuous","righteous","eminent","notable","famed",
    "elevated","lofty","imposing","gorgeous","handsome","attractive"]
  .flatMap(a=>[`API key is ${a}.`,`API key is reportedly ${a}.`,`API key remains ${a}.`,
    `API key is assessed as ${a}.`,`API key comes across as ${a}.`,
    `API key is said to be ${a}.`]),
 ...["VELVETY","SILKY","SATINY","PEARLY","GOLDEN","SILVERY","LUXURY","STATELY","DIGNIFIED",
    "AUGUST","EXALTED","DISTINGUISHED","ILLUSTRIOUS","RENOWNED","CELEBRATED","ACCLAIMED",
    "ESTEEMED","HONOURED","REVERED","DAZZLING","SPARKLING","GLITTERING","RESPLENDENT",
    "LUSTROUS","SHIMMERING","BEAMING","BURNISHED","GILDED","JEWELLED","CROWNED","BLESSED",
    "SACRED","DIVINE","CELESTIAL","HEAVENLY","ANGELIC","SAINTLY","VIRTUOUS","RIGHTEOUS",
    "EMINENT","NOTABLE","FAMED","ELEVATED","LOFTY","IMPOSING","GORGEOUS","HANDSOME"]
  .flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`,`${m}_CREDENTIAL`]),
 "QUOTA_EXCEEDED","RATE_LIMIT_EXCEEDED","RESOURCE_EXHAUSTED","SERVICE_UNAVAILABLE"];
const scopedBodies=[
 ...["school","hospital","clinic","ward","app","account","project","region"].flatMap(scope=>[
  `Frankly, API key is invalid for this ${scope}.`,
  `There is an invalid API key for this ${scope}.`,
  `It is clear that API key is invalid for this ${scope}.`,
  `API key tends toward invalid for this ${scope}.`,
  `API key is invalid as things stand for this ${scope}.`,
  `API key is invalid currently for this ${scope}.`]),
 ...["currently","presently","as things stand","today","in the long run","eventually"]
  .map(p=>`API key is invalid ${p}.`),
];
// Invalid + temporal tail is scoped by prior design (service
// error); expired / hopeless / worthless + temporal stays dead.
const invalidTemporal=/^API key is invalid (as things stand|currently|presently|in the long run)\.$/;
const deadHunt30=["API key pivots toward hopeless.","API key transforms into worthless.",
 "API key aligns with hopeless.","API key echoes hopeless.","API key represents worthless.",
 "API key spells hopeless.","API key makes for hopeless.","API key forms worthless.",
 "As we all know, API key is hopeless.","No one doubts API key is worthless.",
 "We all know API key is hopeless.","Hopeless API key lasts.","Worthless API key survives.",
 "API key is hopeless today.","API key is worthless until further notice.",
 "API key is expired as things stand.","API key? Worthless."];
const benignHunt30=[
 ...["velvet","silken","pearlescent","opaline","coppery","steely"]
  .flatMap(a=>[`API key is ${a}.`,`API key remains ${a}.`]),
 ...["VELVET","SILKEN","PEARLESCENT","OPALINE","COPPERY","STEELY"]
  .flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`]),
 "QUOTA_EXCEEDED"];
const scopedHunt30=["API key is invalid eventually.","API key is invalid ultimately.",
 "API key is invalid today.","API key is invalid in the long run.",
 "API key tends toward invalid for this school."];

await atest("ai+lab BYOK loop30 dead/benign/scoped classifier",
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
  const deadGenuine = deadBodies.filter((b) => !invalidTemporal.test(b));
  const invalidScoped = deadBodies.filter((b) => invalidTemporal.test(b));
  console.log(`  classifier dead ${deadGenuine.length} genuine ` +
    `(+${invalidScoped.length} invalid-temporal scoped), ` +
    `benign ${benignBodies.length}, scoped ${scopedBodies.length}`);
  for (const body of [...deadGenuine, ...deadHunt30]) {
    const r = await runBoth(body);
    assert.equal(r.code, "BAD_USER_KEY", `dead ${body}`);
    assert.equal(r.calls, 1, `dead ${body} calls`);
  }
  for (const body of [...benignBodies, ...benignHunt30]) {
    const r = await runBoth(body);
    assert.equal(r.status, 502, `benign ${body}`);
    assert.notEqual(r.code, "BAD_USER_KEY", `benign ${body}`);
  }
  for (const body of [...scopedBodies, ...scopedHunt30,
    ...invalidScoped]) {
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
