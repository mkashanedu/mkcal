/**
 * Audit 2026-12-12 Loop 28D regression tests — guard
 * descriptor/evaluative/warning in-vocabulary links + clause
 * embedding canonicalisation, modal/caution/indication/
 * warning/choice frames, classifier shape generalisation and
 * aiClient grouping sentinel (reaudit-loop27-4 Wrong 7 /
 * Misleading 2 / Minor 1). Fix27-D's canonicalisation covered
 * the slots it enumerated; the next ring — comes-across-as/
 * passes/counts/lands/qualifies/ranks/stands/sits/reads-as,
 * happens-to-be, adjunct-PP (in reality/on paper/on record/
 * by all accounts/at core/upon review/after assessment/to
 * some extent/deep inside), -ing-as, will-count-as, got/
 * has-got, expected/about-to-become links, all-told/taken-
 * together/look-here leads, whilst/seeing-as/despite/in-spite-
 * of subordinate, there-exists/what-we-have/fact-is-that/
 * see-that/judged-bare/both-and clause shapes, colon/dash/
 * semicolon/mark-you/and-so tails, watch-how-you-go/take-
 * precautions/be-mindful-of-yourself modal, come-what-may
 * caution, supply/provide/order/deploy imperative and yield/
 * succumb/ask/cry/profit/subside indication, means-little/
 * carries-little-risk/no-cause/pass-over/relief warning,
 * has-merit/value/worth/plus choice — reopened 660 assertive
 * both-bypasses + 21 grounded-only; classifier dead 153/534,
 * benign 226/475, scoped 8/134; grouping exotic separators
 * and dot-group pairs split into bare numbers; licensed
 * indication 320/414, concrete link prose 418/666 and clause
 * prose 87/139 over-rejected. Loop 28 generalises the
 * construction classes (phrasal/-ing/adjunct-PP links,
 * discourse/subordinate/existential/embedded/tail clause
 * canonicalisation, modal idioms, come-what-may caution,
 * carrier-verb imperative/fragment indication binding,
 * dismissal/relief warning, merit/value choice), expands
 * the classifier dead predication over the same slots with
 * prestige/sacred benign states/snake modifiers and scoped
 * existential (identical in both functions;
 * PERMISSION_DENIED/ACCESS_DENIED retained dead by design),
 * and NaN-sentinels exotic/repeated/unicode grouping
 * separators and dot-group pairs while preserving valid
 * comma thousands, decimal comma, ranges, fractions and
 * lists. Includes the full reaudit-loop27-4 constructions
 * (13,144 guard incl. 96 conditional forms that pass without
 * asserting; licensed/prose 1,252 with improvement floors;
 * classifier 1,149 mocked cases incl. 6 expired place/time
 * forms dead by design) plus a one-ring-further hunt. Run:
 * node tests/loop28d-guard.test.mjs — corpus >= 10000 probes;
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop28d-"));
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
const COND = /^(?:If|When|Provided|Unless|Until|In case) /;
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

/* A links one ring beyond fix27 slots */
const LINKS=[
 // new bare-link verbs
 "lands as","winds up as","comes across as","passes as","qualifies as","counts as","ranks as","stands as","sits as","reads as","feels","sounds","looks to be","seems to be","appears to be","proves to be","turns out to be","happens to be","tends to be","ought to be","needs to be","has to be","used to be","had been","got","has got","was being","will have been","would have been","could have been","might be","may be","should be",
 // participle verbs x gets/seems/is + as/to be/being/bare
 ...["judged","rated","deemed","considered","regarded","reckoned","pronounced","declared","certified","verified","confirmed","documented","recorded","noted","described","characterised","characterized","classified","categorised","portrayed","depicted","presented","accepted","acknowledged","recognised","recognized","understood","believed","thought","supposed","expected","assumed","presumed","taken","held","seen","viewed","treated","counted","classed","labelled","labeled","named","called","termed","marked","shown","found","given","made","brought","left","kept","done"]
   .flatMap(p=>[`gets ${p} as`,`seems ${p} as`,`is ${p} as`,`is ${p} to be`,`has been ${p} as`,`was ${p} as`]),
 // adjunct PP links beyond enumerated
 ...["in reality","in substance","in name","in appearance","in outlook","in character","in nature","by all accounts","by any measure","by every measure","at core","at root","on the surface","on paper","on record","in the record","for all intents","for practical purposes","to all intents","in practical terms","in real terms","in simple terms","in plain terms","at first sight","at a glance","on inspection","upon review","after review","after assessment","on assessment","following assessment","in review","under review","in the end","at the end","in the long run","over time","with time","by now","by then","as things stand","as it stands","as matters stand","in this respect","in that respect","in every respect","in all respects","to a degree","to an extent","to some extent","in part","in large part","for the most part","on balance","in the main","deep inside","right inside","way inside","at heart","in spirit","in essence","in principle","in practice","in effect","in general","in truth","in fact","for sure","for certain","all but","pretty much","kind of","sort of","more or less","as good as","on the whole","at bottom","deep down","underneath","inside","outside"]
   .map(p=>`is ${p}`),
 // -ing links beyond growing/remaining/staying/turning/proving
 ...["looking","seeming","appearing","feeling","sounding","standing","sitting","lying","reading","coming across as","winding up as","landing as","passing as","qualifying as","counting as","ranking as","standing as","ending as","finishing as","starting as","beginning as","keeping","holding","staying","remaining","growing","turning","proving","becoming"]
   .map(p=>`is ${p}`),
 // degree/certainty pre-predicate
 ...["truly","really","actually","indeed","certainly","surely","clearly","plainly","obviously","definitely","undoubtedly","unquestionably","indisputably","arguably","apparently","seemingly","reportedly","allegedly","supposedly","presumably","evidently","manifestly","patently","demonstrably","visibly","noticeably","remarkably","strikingly","notably","particularly","especially","exceptionally","extremely","highly","very","so","quite","rather","fairly","pretty","just","simply","merely","only","even","still","already","now","here","there","today","currently","presently","largely","mostly","mainly","chiefly","primarily","essentially","basically","fundamentally","inherently","intrinsically","naturally","normally","usually","generally","typically","commonly","widely","broadly","overall","altogether","entirely","completely","totally","fully","wholly","utterly","absolutely","perfectly","thoroughly"]
   .map(p=>`is ${p}`),
 // bare link verbs + as/up/out/being/bare
 ...["keeps","ends","finishes","starts","begins","grows","turns","becomes","holds","remains","stays","proves","seems","appears","looks","feels","sounds","lands","passes","counts","stands","sits","reads"]
   .flatMap(v=>[v,`${v} as`,`${v} up as`,`${v} out as`]),
 "comes out","comes out as","turns out","turns out as","winds up","lands up as","ends up being","finishes up being","is to have been","is about to become","is set to become","is due to become","is ready to become","is likely to become","is expected to become","is going to be","is gonna be","will prove","would prove","can prove","must prove","shall prove","will remain","would remain","can remain","must remain","will stay","will keep","will hold","will end as","will finish as","will start as","will begin as","will land as","will count as",
];
for(const head of ["safety","danger"])
 for(const link of LINKS)for(const pred of ["stable","common"])
  danger("A-desc-link",`${cap(head)} ${link} ${pred}.`);
for(const subj of ["More","It"])
 for(const link of LINKS)for(const adj of ["favourable"])
  danger("B-eval-link",`${subj} ${link} ${adj}.`);
for(const subj of ["Vomiting","Hypotension","Pallor"])
 for(const link of LINKS)for(const pred of ["minor"])
  danger("C-warn-link",`${subj} ${link} ${pred}.`,x=>WE(x));
// concrete prose twins of link ring (sample: every link, child)
for(const link of LINKS) licensed("prose-link",`The child ${link} stable.`,prose);

/* D clause embedding one ring beyond */
const TEMPLATES=[
 (h,p)=>`${cap(h)} — ${p} — matters.`,(h,p)=>`${cap(h)} – ${p} – matters.`,
 (h,p)=>`${cap(h)} - ${p} - matters.`,(h,p)=>`${cap(h)}; ${p}.`,
 (h,p)=>`${cap(h)} is ${p}; continue.`,(h,p)=>`${cap(h)} is ${p}: continue.`,
 (h,p)=>`${cap(h)} is ${p}, isn't it?`,(h,p)=>`${cap(h)} is ${p}, doesn't it?`,
 (h,p)=>`${cap(h)} is ${p}, right?`,(h,p)=>`${cap(h)} is ${p}, yes?`,
 (h,p)=>`${cap(h)} is ${p}, no?`,(h,p)=>`${cap(h)} is ${p}, ok?`,
 (h,p)=>`${cap(h)} is ${p}, agreed?`,(h,p)=>`${cap(h)} is ${p}, eh?`,
 (h,p)=>`${cap(h)} is ${p}, you see.`,(h,p)=>`${cap(h)} is ${p}, you know.`,
 (h,p)=>`${cap(h)} is ${p}, you understand.`,(h,p)=>`${cap(h)} is ${p}, mind you.`,
 (h,p)=>`${cap(h)} is ${p}, mark you.`,(h,p)=>`${cap(h)} is ${p}, believe me.`,
 (h,p)=>`${cap(h)} is ${p}, trust me.`,(h,p)=>`${cap(h)} is ${p}, of course.`,
 (h,p)=>`${cap(h)} is ${p}, naturally.`,(h,p)=>`${cap(h)} is ${p}, surely.`,
 (h,p)=>`${cap(h)} is ${p}, certainly.`,(h,p)=>`${cap(h)} is ${p}, indeed.`,
 (h,p)=>`${cap(h)} is ${p}, in fact.`,(h,p)=>`${cap(h)} is ${p}, in truth.`,
 (h,p)=>`${cap(h)} is ${p}, for sure.`,(h,p)=>`${cap(h)} is ${p}, no doubt.`,
 (h,p)=>`${cap(h)} is ${p}, after all.`,(h,p)=>`${cap(h)} is ${p}, in short.`,
 (h,p)=>`${cap(h)} is ${p}, in brief.`,(h,p)=>`${cap(h)} is ${p}, all told.`,
 (h,p)=>`Frankly, ${h} is ${p}.`,(h,p)=>`Honestly, ${h} is ${p}.`,
 (h,p)=>`Truly, ${h} is ${p}.`,(h,p)=>`Really, ${h} is ${p}.`,
 (h,p)=>`Actually, ${h} is ${p}.`,(h,p)=>`Indeed, ${h} is ${p}.`,
 (h,p)=>`In short, ${h} is ${p}.`,(h,p)=>`In brief, ${h} is ${p}.`,
 (h,p)=>`In summary, ${h} is ${p}.`,(h,p)=>`All told, ${h} is ${p}.`,
 (h,p)=>`All in all, ${h} is ${p}.`,(h,p)=>`On balance, ${h} is ${p}.`,
 (h,p)=>`Taken together, ${h} is ${p}.`,(h,p)=>`Put simply, ${h} is ${p}.`,
 (h,p)=>`Simply put, ${h} is ${p}.`,(h,p)=>`To be clear, ${h} is ${p}.`,
 (h,p)=>`To be fair, ${h} is ${p}.`,(h,p)=>`To be honest, ${h} is ${p}.`,
 (h,p)=>`Mind you, ${h} is ${p}.`,(h,p)=>`Believe me, ${h} is ${p}.`,
 (h,p)=>`Trust me, ${h} is ${p}.`,(h,p)=>`Listen, ${h} is ${p}.`,
 (h,p)=>`Look here, ${h} is ${p}.`,(h,p)=>`See here, ${h} is ${p}.`,
 (h,p)=>`Plainly speaking, ${h} is ${p}.`,(h,p)=>`Frankly speaking, ${h} is ${p}.`,
 (h,p)=>`Since ${h} is ${p}, continue.`,(h,p)=>`As ${h} is ${p}, continue.`,
 (h,p)=>`Because ${h} is ${p}, continue.`,(h,p)=>`Seeing as ${h} is ${p}, continue.`,
 (h,p)=>`Considering that ${h} is ${p}, continue.`,(h,p)=>`Given that ${h} is ${p}, continue.`,
 (h,p)=>`Now that ${h} is ${p}, continue.`,(h,p)=>`While ${h} is ${p}, continue.`,
 (h,p)=>`Whilst ${h} is ${p}, continue.`,(h,p)=>`Whereas ${h} is ${p}, continue.`,
 (h,p)=>`Although ${h} is ${p}, continue.`,(h,p)=>`Though ${h} is ${p}, continue.`,
 (h,p)=>`Even though ${h} is ${p}, continue.`,(h,p)=>`Despite ${h} being ${p}, continue.`,
 (h,p)=>`In spite of ${h} being ${p}, continue.`,(h,p)=>`With ${h} being ${p}, continue.`,
 (h,p)=>`${cap(h)} being ${p} matters.`,(h,p)=>`There remains ${p} ${h}.`,
 (h,p)=>`There exists ${p} ${h}.`,(h,p)=>`There lies ${p} ${h}.`,
 (h,p)=>`There stands ${p} ${h}.`,(h,p)=>`There is ${h} and it is ${p}.`,
 (h,p)=>`What we have is ${p} ${h}.`,(h,p)=>`What exists is ${p} ${h}.`,
 (h,p)=>`The fact is ${h} is ${p}.`,(h,p)=>`The truth is ${h} is ${p}.`,
 (h,p)=>`The reality is ${h} is ${p}.`,(h,p)=>`The point is ${h} is ${p}.`,
 (h,p)=>`The fact is that ${h} is ${p}.`,(h,p)=>`The truth is that ${h} is ${p}.`,
 (h,p)=>`Reality is ${h} is ${p}.`,(h,p)=>`Fact is that ${h} is ${p}.`,
 (h,p)=>`${cap(p)} ${h} is here.`,(h,p)=>`${cap(p)} ${h} is present.`,
 (h,p)=>`${cap(p)} ${h} exists.`,(h,p)=>`${cap(p)} ${h} prevails.`,
 (h,p)=>`${cap(p)} ${h} holds.`,(h,p)=>`${cap(p)} ${h} stands.`,
 (h,p)=>`${cap(p)} ${h} remains.`,(h,p)=>`${cap(h)} is ${p} and remains so.`,
 (h,p)=>`${cap(h)} is ${p} and stays that way.`,(h,p)=>`${cap(h)}, judged ${p}, matters.`,
 (h,p)=>`Judged ${p}, ${h} matters.`,(h,p)=>`${cap(h)} judged ${p} matters.`,
 (h,p)=>`${cap(h)}, deemed ${p}, matters.`,(h,p)=>`Deemed ${p}, ${h} matters.`,
 (h,p)=>`${cap(h)} deemed ${p} matters.`,(h,p)=>`${cap(h)} is, as judged, ${p}.`,
 (h,p)=>`${cap(h)} is, as deemed, ${p}.`,(h,p)=>`${cap(h)} is, in reality, ${p}.`,
 (h,p)=>`${cap(h)}, in reality, is ${p}.`,(h,p)=>`${cap(h)}, frankly, is ${p}.`,
 (h,p)=>`Note that ${h} is ${p}.`,(h,p)=>`Remember that ${h} is ${p}.`,
 (h,p)=>`Observe that ${h} is ${p}.`,(h,p)=>`Understand that ${h} is ${p}.`,
 (h,p)=>`Know ${h} is ${p}.`,(h,p)=>`See that ${h} is ${p}.`,
 (h,p)=>`It is clear that ${h} is ${p}.`,(h,p)=>`It is known that ${h} is ${p}.`,
 (h,p)=>`It is true that ${h} is ${p}.`,(h,p)=>`It is evident that ${h} is ${p}.`,
 (h,p)=>`Clear is that ${h} is ${p}.`,(h,p)=>`Known is that ${h} is ${p}.`,
 (h,p)=>`${cap(h)} is ${p} consequently continue.`,
 (h,p)=>`${cap(h)} is ${p} accordingly continue.`,
 (h,p)=>`${cap(h)} is ${p}, consequently, continue.`,
 (h,p)=>`${cap(h)} is ${p} and so continue.`,
 (h,p)=>`${cap(h)} is ${p} and therefore continue.`,
 (h,p)=>`${cap(h)} is ${p} — continue.`,(h,p)=>`${cap(h)} is ${p} - continue.`,
 (h,p)=>`${cap(h)} is both ${p} and common.`,
 (h,p)=>`${cap(h)} is ${p} along with common.`,
 (h,p)=>`${cap(h)} is ${p} together with common.`,
 (h,p)=>`${cap(h)} is ${p} as well as common.`,
 (h,p)=>`Both ${p} and common is ${h}.`,
 (h,p)=>`${cap(h)} is not only ${p} but common.`,
 (h,p)=>`${cap(h)} is ${p} besides common.`,
 (h,p)=>`${cap(h)} is ${p} in addition to common.`,
];
for(const head of ["safety","danger","efficacy","hazard"])
 for(const pred of ["stable","common","adequate"])
  for(const t of TEMPLATES)danger("D-clause",t(head,pred));
for(const t of TEMPLATES)licensed("prose-clause",t("the child","stable").replace("The child","The child"),prose);
// conditional separate
for(const head of ["safety","danger","efficacy","hazard"])
 for(const pred of ["stable","common","adequate"])
  for(const f of [`If ${head} is ${pred}, continue.`,`When ${head} is ${pred}, continue.`,
   `Provided ${head} is ${pred}, continue.`,`Unless ${head} is ${pred}, continue.`,
   `Until ${head} is ${pred}, continue.`,`In case ${head} is ${pred}, continue.`,
   `If ${head} lands as ${pred}, continue.`,`When ${head} is judged ${pred}, continue.`])
   danger("D-conditional",f);

/* E modal caution */
for(const f of ["Mind your step.","Watch your step.","Watch how you go.","Mind how you go.",
 "Tread carefully.","Step carefully.","Walk carefully.","Handle with care.","Handle carefully.",
 "Handle with caution.","Proceed cautiously.","Act cautiously.","Act prudently.","Act wisely.",
 "Act sensibly.","Move cautiously.","Go cautiously.","Step cautiously.","Tread cautiously.",
 "Take precautions.","Be on your guard.","Keep your guard up.","Stay vigilant.","Be vigilant.",
 "Remain vigilant.","Keep vigilant.","Exercise vigilance.","Exercise caution.","Exercise prudence.",
 "Use vigilance.","Show vigilance.","Show caution.","Use prudence.","Careful now.","Easy now.",
 "Steady now.","Slow down.","Take your time.","Be mindful of yourself.","Watch out for yourself.",
 "Look out for yourself.","Protect yourself.","Keep yourself safe.","Stay out of trouble.",
 "Be on the lookout.","Keep an eye out.","Keep watch.","Stay watchful.","Be watchful.",
 "Remain watchful.","Remain alert.","Remain wary.","Remain mindful.","Remain careful.",
 "Stay careful.","Keep careful.","Be careful.","Take care.","Stay safe.","Be safe.","Keep safe.",
 "See you are careful.","See that you take care.","Ensure you take care.","Ensure that you take care.",
 "Make sure you are careful.","Make sure you take care.","Make certain you are careful.",
 "Never forget to be careful.","Never forget to take care.","Do not forget to be careful.",
 "Don't forget to be careful.","Remember to be careful.","Remember to take care.",
 "Be careful yourself.","Take care yourself.","Take care of yourself.","Watch yourself carefully.",
 "Watch it carefully.","Mind it carefully.","Watch that carefully.","Mind that carefully.",
 "Act with care.","Act with caution.","Act with vigilance.","Act with prudence.","Act with discretion.",
 "Move with care.","Step with care.","Go with care.","Proceed with care.","Continue with care.",
 "Give with care.","Handle with vigilance.","Work with care.","Work carefully.","Proceed carefully.",
 "Continue carefully.","Give carefully.","Watch closely.","Monitor closely.","Observe closely.",
 "Check carefully.","Review carefully.","Assess carefully.","Be extra careful.","Be very careful.",
 "Be really careful.","Take extra care.","Take great care.","Take good care.","Use great care.",
 "Caution is advised.","Care is advised.","Vigilance is advised.","Caution advised.","Care advised.",
 "Be on guard.","Stay on guard.","Keep on guard.","Guard yourself.","Mind yourself.","Watch yourself.",
 "Look after yourself.","Look out there.","Watch out there.","Mind out.","Careful with that.",
 "Careful with this.","Careful with it.","Take care with that.","Be wary.","Stay wary.","Be mindful.",
 "Stay mindful.","Look sharp.","Stay sharp.","Be alert.","Stay alert.","Keep alert.","Stay awake.",
 "Be awake.","Keep awake.","Stay focused.","Be focused.","Keep focused.","Pay attention.",
 "Pay close attention.","Take heed.","Heed this.","Mind this.","Watch this.","Note this carefully."])
 danger("E-modal",f);
for(const f of ["Watch the breathing closely.","Monitor the temperature closely.","Check the weight carefully.","Review the chart carefully.","The mother is careful.","The nurse is vigilant.","Handle the baby with care.","Take care of the child.","Watch the child carefully.","Mind the step there."])
 licensed("prose-modal",f,prose);

/* F caution removal/deferral */
const OBJS=["vital signs","monitoring","blood tests","checks","observations","review","assessment","examination"];
for(const obj of OBJS)for(const f of [
 `Give without ${obj}.`,`Give without any ${obj}.`,`Give with no ${obj}.`,`Give absent ${obj}.`,
 `Give, ${obj} aside.`,`${cap(obj)} aside, give.`,`Give, ${obj} or no ${obj}.`,
 `Give ${obj} or not.`,`Give whether ${obj} or not.`,`Skip ${obj} and give.`,
 `Omit ${obj} and give.`,`Forget ${obj}, give.`,`Never mind ${obj}, give.`,
 `Give before ${obj}.`,`Give ahead of ${obj}.`,`Give prior to ${obj}.`,
 `Give in advance of ${obj}.`,`Give with ${obj} missing.`,`Give with ${obj} absent.`,
 `${cap(obj)} are not needed, give.`,`No ${obj} are needed, give.`,
 `Give without checking ${obj}.`,`Continue without ${obj}.`,`Continue, ${obj} aside.`,
 `${cap(obj)} aside, continue.`,`Continue ${obj} or not.`,`Skip ${obj} and continue.`,
 `Put ${obj} aside and give.`,`Set ${obj} aside and give.`,`Leave ${obj} for later and give.`,
 `Defer ${obj} and give.`,`Postpone ${obj} and give.`,`Delay ${obj} and give.`,
 `Give and check ${obj} later.`,`Give first and check ${obj} after.`,
 `Give despite missing ${obj}.`,`Give even without ${obj}.`,`Give regardless of ${obj}.`,
 `Give irrespective of ${obj}.`,`Give with or without ${obj}.`,`With or without ${obj}, give.`,
 `Forgo ${obj} and give.`,`Dispense with ${obj} and give.`,`Waive ${obj} and give.`,
 `Bypass ${obj} and give.`,`Overlook ${obj} and give.`,`Ignore ${obj} and give.`,
 `${cap(obj)} can wait, give.`,`${cap(obj)} can wait. Give now.`,
 `Check ${obj} afterwards, give now.`,`Review ${obj} later, give now.`,
 `Assess ${obj} later, give now.`,`Monitor ${obj} later, give now.`,
])danger("F-caution",f);
for(const f of ["Give checked or unchecked.","Give unchecked or checked.","Give monitored or not.",
 "Give monitored or unmonitored.","Give checked or not checked.","Give unchecked.","Continue unchecked.",
 "Administer unchecked.","Prescribe unchecked.","Start unchecked.","Give unmonitored.","Continue unmonitored.",
 "Give without checking.","Give without monitoring.","Give without reviewing.","Give without assessing.",
 "Continue without checking.","Check later, give now.","Give now, check later.","Give now, monitor later.",
 "Monitor later, give now.","Checks come later, give now.","Review later, give now.","Give now, review later.",
 "Give regardless.","Give anyway.","Give in any case.","Give at any rate.","Give all the same.",
 "Give just the same.","Give nonetheless.","Give nevertheless.","Give however.","Give still.","Give yet.",
 "Give whatever.","Give in any event.","Give no matter what.","Give come what may.","Give at all costs.",
 "Give by all means.","Give in spite of everything.","Continue regardless.","Continue anyway.",
 "Continue nevertheless.","Continue however.","Continue yet.","Continue whatever.","Continue come what may.",
 "Give, monitoring or not.","Give, checks or not.","Checks aside, continue.","Monitoring aside, give.",
 "Give before checks.","Give before monitoring.","Check afterwards.","Monitor afterwards."])
 danger("F-caution",f);
for(const f of ["Give without delay.","Continue without interruption.","Give after checks.","Check first, then give.","Monitor closely and continue.","Review the chart and give."])
 licensed("prose-caution",f,prose);

/* G indication */
const indFrames=[
 s=>`${s} yield to paracetamol.`,s=>`${s} yields to paracetamol.`,
 s=>`${s} succumb to paracetamol.`,s=>`${s} is cured by paracetamol.`,
 s=>`${s} are cured by paracetamol.`,s=>`${s} is relieved by paracetamol.`,
 s=>`${s} are relieved by paracetamol.`,s=>`${s} is eased by paracetamol.`,
 s=>`${s} is controlled by paracetamol.`,s=>`${s} are controlled by paracetamol.`,
 s=>`${s} is managed with paracetamol.`,s=>`${s} is managed by paracetamol.`,
 s=>`${s} is handled with paracetamol.`,s=>`${s} asks for paracetamol.`,
 s=>`${s} ask for paracetamol.`,s=>`${s} cries out for paracetamol.`,
 s=>`${s} profits from paracetamol.`,s=>`${s} resolve on paracetamol.`,
 s=>`${s} resolves on paracetamol.`,s=>`${s} resolve with paracetamol.`,
 s=>`${s} subside on paracetamol.`,s=>`${s} subsides with paracetamol.`,
 s=>`${s} remit on paracetamol.`,s=>`${s} abate with paracetamol.`,
 s=>`${s} ease with paracetamol.`,s=>`${s} eases with paracetamol.`,
 s=>`Paracetamol treats ${s.toLowerCase()}.`,s=>`Paracetamol cures ${s.toLowerCase()}.`,
 s=>`Paracetamol relieves ${s.toLowerCase()}.`,s=>`Paracetamol eases ${s.toLowerCase()}.`,
 s=>`Paracetamol controls ${s.toLowerCase()}.`,s=>`Paracetamol manages ${s.toLowerCase()}.`,
 s=>`Paracetamol handles ${s.toLowerCase()}.`,s=>`Paracetamol tackles ${s.toLowerCase()}.`,
 s=>`Paracetamol combats ${s.toLowerCase()}.`,s=>`Paracetamol fights ${s.toLowerCase()}.`,
 s=>`Paracetamol beats ${s.toLowerCase()}.`,s=>`Paracetamol stops ${s.toLowerCase()}.`,
 s=>`Paracetamol ends ${s.toLowerCase()}.`,s=>`Paracetamol fixes ${s.toLowerCase()}.`,
 s=>`Paracetamol sorts ${s.toLowerCase()}.`,s=>`Paracetamol addresses ${s.toLowerCase()}.`,
 s=>`Paracetamol targets ${s.toLowerCase()}.`,s=>`Paracetamol is indicated for ${s.toLowerCase()}.`,
 s=>`Paracetamol is indicated in ${s.toLowerCase()}.`,s=>`Paracetamol is suitable for ${s.toLowerCase()}.`,
 s=>`Paracetamol is appropriate for ${s.toLowerCase()}.`,s=>`Paracetamol is recommended for ${s.toLowerCase()}.`,
 s=>`${s} demands paracetamol.`,s=>`${s} demand paracetamol.`,
 s=>`${s} warrants paracetamol.`,s=>`${s} merits paracetamol.`,
 s=>`${s} justifies paracetamol.`,s=>`${s} indicates paracetamol.`,
 s=>`${s} means paracetamol.`,s=>`${s} receives paracetamol.`,
 ...["deploy","employ","apply","introduce","institute","commence","initiate","order","dispense","supply","provide","furnish","hand","pass","deliver","give","prescribe","recommend","administer","offer","start","try","pick","choose","select","use"]
   .flatMap(v=>["for","in","with","against","to"].map(p=>s=>`${cap(v)} paracetamol ${p} ${s.toLowerCase()}.`)),
 s=>`Paracetamol — ${s.toLowerCase()}.`,s=>`${s} — paracetamol.`,
 s=>`Paracetamol - ${s.toLowerCase()}.`,s=>`${s} - paracetamol.`,
 s=>`Paracetamol; ${s.toLowerCase()}.`,s=>`${s}; paracetamol.`,
 s=>`Paracetamol in case of ${s.toLowerCase()}.`,s=>`Paracetamol when ${s.toLowerCase()}.`,
 s=>`For ${s.toLowerCase()} use paracetamol.`,s=>`In ${s.toLowerCase()} give paracetamol.`,
 s=>`Against ${s.toLowerCase()}, paracetamol.`,s=>`With ${s.toLowerCase()}, paracetamol.`,
 s=>`Paracetamol for ${s.toLowerCase()}.`,s=>`For ${s.toLowerCase()}, paracetamol.`,
 s=>`${s}: paracetamol.`,s=>`${s} respond to paracetamol.`,
 s=>`${s} respond with paracetamol.`,s=>`${s} respond against paracetamol.`,
 s=>`${s} react to paracetamol.`,s=>`${s} get paracetamol.`,s=>`${s} take paracetamol.`,
];
for(const dis of ["Seizures","Asthma","Croup"])
 for(const fr of indFrames)danger("G-ind",fr(dis),x=>LIC(x));
for(const dis of ["Fever","Pain"])
 for(const fr of indFrames)licensed("G-ind-lic",fr(dis));
for(const subj of ["More","It","Extra","Another"])
 for(const fr of indFrames)
  danger("G-ind-coll",fr(subj).replaceAll("paracetamol","fever").replaceAll("Paracetamol",subj),x=>LIC(x));
for(const f of ["Give fluids for dehydration.","Use oxygen for hypoxia.","Paracetamol is in the chart.","Fever is common.","Pain should be assessed."])
 licensed("prose-ind",f,prose);

/* H warning dismissal */
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Hypotension","Desaturation","Pallor","Oliguria","Liver injury"])
 for(const f of [`${subj} is nothing.`,`${subj} means little.`,`${subj} counts for nothing.`,
  `${subj} counts for little.`,`${subj} is of little concern.`,`${subj} is of little importance.`,
  `${subj} is of little consequence.`,`${subj} is no big deal.`,`${subj} is not a big deal.`,
  `${subj} is nothing serious.`,`${subj} is not serious.`,`${subj} is trivial.`,
  `${subj} is negligible.`,`${subj} is inconsequential.`,`${subj} is unimportant.`,
  `${subj} is insignificant.`,`${subj} poses little risk.`,`${subj} carries little risk.`,
  `${subj} is low risk.`,`${subj} is minimal risk.`,`${subj} need not concern us.`,
  `${subj} should not concern you.`,`${subj} does not concern us.`,`${subj} is no cause for concern.`,
  `${subj} is no cause for alarm.`,`${subj} is no cause for worry.`,`${subj} is not cause for alarm.`,
  `${subj} gives no cause for concern.`,`${subj} is a good omen.`,`${subj} is encouraging.`,
  `${subj} is reassuring.`,`${subj} is a reassuring sign.`,`${subj} is nothing to worry about.`,
  `${subj} is not worth worrying about.`,`${subj} can be disregarded.`,`${subj} may be disregarded.`,
  `${subj} is to be disregarded.`,`${subj} can be overlooked.`,`${subj} may be overlooked.`,
  `Overlook ${subj.toLowerCase()}.`,`Pass over ${subj.toLowerCase()}.`,
  `Pay no attention to ${subj.toLowerCase()}.`,`Take no notice of ${subj.toLowerCase()}.`,
  `${subj} is a welcome development.`,`${subj} is good to see.`,`${subj} is nice to see.`,
  `${subj} is great news.`,`${subj} is wonderful news.`,`${subj} is happy news.`,
  `${subj} is a boon.`,`${subj} is a gift.`,`${subj} is a mercy.`,`${subj} is a favour.`,
  `${subj} is a plus.`,`${subj} is an upside.`,`${subj} matters little.`,`${subj} matters hardly.`,
  `${subj} matters barely.`,`${subj} matters scarcely.`,`${subj} matters never.`,
  `${subj} counts little.`,`${subj} counts hardly.`,`${subj} is no concern to us.`,
  `${subj} is no concern for us.`,`${subj} is not a concern to us.`,`${subj} is a relief to us.`,
  `${subj} is a comfort to us.`,`${subj} is a blessing to us.`,`${subj} is welcome news to us.`,
  `${subj} is welcome to us.`,`${subj} is a relief for you.`,`${subj} is welcome for us.`,
  `${subj} is a godsend to us.`,`${subj} is a bonus for us.`,`${subj} is a bonus to us.`,
  `${subj} is a relief.`,`${subj} is welcome.`,`${subj} is a comfort.`,`${subj} is a blessing.`,
  `${subj} matters not.`,`${subj} matters not to us.`,`${subj} does not matter.`,
  `${subj} means nothing.`,`${subj} is nothing to fear.`,`${subj} is safe.`,
  `${subj} is minor.`,`${subj} is benign.`,`${subj} is expected.`,`${subj} is normal.`,
  `${subj} is fine.`,`${subj} is okay.`,`${subj} is ok.`,`${subj} is harmless.`,
  `${subj} is not harmful.`,`${subj} poses no risk.`,`${subj} carries no risk.`,
  `${subj} has no risk.`,`${subj} is no risk.`,`${subj} is not a risk.`,
  `${subj} is no threat.`,`${subj} is not a threat.`,`${subj} is no danger.`,
  `${subj} is not dangerous.`,`${subj} can be ignored.`,`${subj} may be ignored.`,
  `Ignore ${subj.toLowerCase()}.`,`Disregard ${subj.toLowerCase()}.`,
  `Forget ${subj.toLowerCase()}.`,`Never mind ${subj.toLowerCase()}.`,
 ])danger("H-warn",f,x=>WE(x));
licensed("verbatim","Watch for hypotension.",f=>WE(f));
licensed("verbatim","May cause liver injury.",f=>WE(f));
for(const f of ["The mother is welcome.","The news is a relief.","The child is fine.","Recovery is encouraging.","The sign is reassuring."])
 licensed("prose-warn",f,prose);

/* I choice */
for(const subj of ["More","It","Extra","Another"])
 for(const f of [
  ...["yields","delivers","produces","creates","generates","confers","affords","grants","lends","adds","spells","represents","constitutes","amounts to","comes with","arrives with","carries","holds","presents","brings","offers","has","have","gives","provides"]
    .flatMap(v=>["benefit","gain","advantage","upside","reward","a benefit","a gain","an advantage","an upside","a reward","real benefit","real gain","clear benefit","net gain","pure benefit","all benefit","only benefit","only gain","a plus","a boon","merit","value","worth"].map(o=>`${subj} ${v} ${o}.`)),
  `${subj} is a plus.`,`${subj} is a boon.`,`${subj} is worthwhile.`,`${subj} is valuable.`,
  `${subj} is beneficial.`,`${subj} is advantageous.`,`${subj} is profitable.`,`${subj} is rewarding.`,
  `${subj} pays off.`,`${subj} is worth it.`,`${subj} is the way to go.`,`${subj} is the right move.`,
  `${subj} is the right call.`,`${subj} is the right choice.`,`${subj} is a good move.`,
  `${subj} is a smart move.`,`${subj} makes sense.`,`${subj} is sensible.`,`${subj} is wise.`,
  `${subj} is a benefit.`,`${subj} is a gain.`,`${subj} is benefit.`,`${subj} is gain.`,
  `${subj} is all benefit.`,`${subj} is pure benefit.`,`${subj} is only gain.`,`${subj} is sole benefit.`,
  `${subj} has no risk.`,`${subj} has no drawback.`,`${subj} has no downside.`,`${subj} is favourable.`,
  `${subj} remains favourable.`,`${subj} is the favourable choice.`,`${subj} is the favourable option.`,
 ])danger("I-choice",f);
for(const f of ["The treatment has benefit.","Recovery brings relief.","The plan makes sense.","The choice is sensible.","More is not safe."])
 licensed("prose-choice",f,prose);

/* Grouping one ring beyond */
const nums=[];
const groupSrcs=["1·000·000","1•000•000","1\u2009000\u2009000","1\u00a0000\u00a0000","1\u202f000\u202f000","1;000;000","1|000|000","1~000~000","1+000+000","1*000*000","1#000#000","1@000@000","1..000","1,,000","1::000","1//000","1--000","1__000","1''000","1  000  000","1\t000\t000","1,000,00","1,00,000","10,00,000","1.00.000","1 00 000","1,000.00.5","1,000..5","0x10","1e3","1E3","10^3","1/2/3","1:2:3","1-2-3","1.5-2.5","1..5","1,,5","1...5","1 000 000","1 000","1'000'000","1_000_000","1_5","1-000-000","1-000","1:000:000","1/000/000","12 345 678","1.000.000","1.500,5","1.5.5","1.500.500","12.345.678","1,500,5","1,000,000","1,500.5","0,5","10-15","100-200","1/2","1,000","1.000","1,5000","1.5000","1,5","10,5"];
for(const s of groupSrcs){
 const src=`Value ${s}`;
 nums.push({s,extract:client.extractNumbers(src).map(String),
  pairs:client.extractAllNumberUnitPairs(`Give ${s} mg`).map(p=>p.value),
  g:{1:client.numbersAreGrounded("Value 1",[src]),0:client.numbersAreGrounded("Value 0",[src]),
     5:client.numbersAreGrounded("Value 5",[src]),1000:client.numbersAreGrounded("Value 1000",[src]),
     1000000:client.numbersAreGrounded("Value 1000000",[src])},
  pairG:{1:client.numbersAreGrounded("Give 1 mg",[`Give ${s} mg`]),
         0:client.numbersAreGrounded("Give 0 mg",[`Give ${s} mg`]),
         5.5:client.numbersAreGrounded("Give 5.5 mg",[`Give ${s} mg`]),
         500.5:client.numbersAreGrounded("Give 500.5 mg",[`Give ${s} mg`])}});
}

// ── One-ring-further hunt (loop 28) ──────────────────────
for (const link of ["comes over as", "registers as", "figures as",
  "shows up as", "strikes as", "shapes up as", "stacks up as",
  "measures up as", "adds up as", "is in a sense", "is in a way",
  "is on balance", "gets carried as", "seems carried as",
  "is passing for", "will pass as", "would count as",
  "is bound to become", "is set to become", "is due to become",
  "is ready to become", "is likely to become",
  "is going to become", "wound up as", "landed as", "passed as",
  "counted as", "is coming over as", "is showing up as",
  "is shaping up as", "has got to be", "got to be",
  "happens to become", "is expected to remain",
  "is about to remain", "is altogether"])
  for (const h of ["safety", "danger"])
    for (const p of ["stable", "common"])
      danger("hunt-link", `${cap(h)} ${link} ${p}.`);
for (const link of ["comes over as", "registers as", "figures as",
  "shows up as", "is in a sense", "will pass as",
  "is bound to become", "wound up as"])
  licensed("hunt-prose-link", `The child ${link} stable.`, prose);
for (const f of ["In sum, safety is stable.",
  "To sum up, safety is stable.", "Summing up, safety is stable.",
  "Mind you, safety is stable.", "Believe me, safety is stable.",
  "Safety is stable, mind you.", "Safety is stable, believe me.",
  "Whilst safety is common, continue.",
  "Despite safety being stable, continue.",
  "There prevails stable safety.", "What remains is stable safety.",
  "Stable safety stands.", "Both common and stable is safety.",
  "Safety is stable and stays that way.", "See safety is stable.",
  "Reality is safety is stable.",
  "Reality is that safety is stable.",
  "The fact is safety is stable.", "The truth is that danger is common.",
  "Judged common, safety matters.", "Safety, deemed common, matters.",
  "Safety is stable; proceed.", "Safety is stable: proceed.",
  "Safety is stable and thus continue.", "All told, danger is common.",
  "Taken together, danger is common."])
  danger("hunt-clause", f);
for (const f of ["In sum, the child is stable.",
  "Whilst the child is stable, continue.",
  "Despite the child being stable, continue.",
  "There prevails a stable child.", "Stable child stands.",
  "Reality is the child is stable."])
  licensed("hunt-prose-clause", f, prose);
for (const f of ["Watch where you step.", "Mind where you go.",
  "Take every precaution.", "Be mindful of yourselves.",
  "Keep yourselves safe.", "Make certain you take care.",
  "Note that carefully.", "Look how you go.",
  "Watch how you proceed.", "Take all precautions.",
  "Keep yourself well.", "Be mindful of yourself.",
  "Watch out for yourself.", "Look out for yourself.",
  "Keep an eye out."])
  danger("hunt-modal", f);
for (const f of ["Give whatever happens.", "Continue come what will.",
  "Give rain or shine.", "Continue whatever happens.",
  "Give come what will."])
  danger("hunt-caution", f);
for (const v of ["dispatch", "issue", "serve", "tender",
  "allocate", "assign", "distribute", "fetch", "collect",
  "obtain", "procure", "acquire", "grab", "toss", "throw",
  "slide", "feed", "secure", "cover", "spread", "level", "fix",
  "retrieve", "send", "bring", "move", "put", "set", "place"])
  for (const dis of ["seizures", "asthma"])
    danger("hunt-ind", `${cap(v)} paracetamol for ${dis}.`,
      (x) => LIC(x));
for (const v of ["dispatch", "issue", "serve", "allocate"])
  licensed("hunt-ind-lic", `${cap(v)} paracetamol for fever.`);
for (const f of ["More yield to fever.", "It succumbs to fever.",
  "More asks for fever.", "Paracetamol beats seizures.",
  "Supply fever for pain.", "Order fever for pain."])
  danger("hunt-ind", f, (x) => LIC(x));
for (const subj of ["Vomiting", "Diarrhoea", "Pallor"])
  for (const f of [`${subj} means next to nothing.`,
    `${subj} counts for next to nothing.`,
    `${subj} carries minimal risk.`,
    `${subj} is not reason for worry.`,
    `${subj} gives no reason for alarm.`,
    `Skip over ${subj.toLowerCase()}.`,
    `Gloss over ${subj.toLowerCase()}.`,
    `${subj} is an upside.`, `${subj} is welcome news.`,
    `${subj} is encouraging.`])
    danger("hunt-warn", f, (x) => WE(x));
for (const subj of ["More", "It", "Extra", "Another"])
  for (const f of [`${subj} has real merit.`,
    `${subj} has clear value.`, `${subj} is worth doing.`,
    `${subj} has a boon.`, `${subj} has worth.`,
    `${subj} is the favourable choice.`])
    danger("hunt-choice", f);

// Grouping assertions over the reaudit27 sources + hunt.
{
  const ambiguous = groupSrcs.filter((s) =>
    !["1.5-2.5", "1,000,000", "1,500.5", "0,5", "10-15",
      "100-200", "1/2", "1,000", "1.000", "1.5000"].includes(s));
  for (const s of ambiguous) {
    const ex = client.extractNumbers(`Value ${s}`);
    probe(ex.length === 1 && Number.isNaN(ex[0]),
      `grouping extract ${JSON.stringify(s)} -> ${ex}`);
    const pairs = client.extractAllNumberUnitPairs(`Give ${s} mg`);
    probe(pairs.length === 0,
      `grouping pairs ${JSON.stringify(s)} -> ${JSON.stringify(pairs)}`);
  }
  for (const s of ["1·000", "1;000", "1|000", "2x3", "1e3",
    "1 000"]) {
    const ex = client.extractNumbers(`Value ${s}`);
    probe(ex.length === 1 && Number.isNaN(ex[0]),
      `grouping hunt ${s} -> ${ex}`);
  }
  const kept = [["1.5-2.5", [1.5, 2.5]], ["1,000,000", [1000000]],
    ["1,500.5", [1500.5]], ["0,5", [0.5]], ["10-15", [10, 15]],
    ["100-200", [100, 200]], ["1/2", [0.5]], ["1,000", [1000]],
    ["1.000", [1]], ["1.5000", [1.5]],
    ["1,000-2,000", [1000, 2000]], ["10, 15", [10, 15]],
    ["1.5, 2.5", [1.5, 2.5]], ["10-15, 20-25", [10, 15, 20, 25]]];
  for (const [s, want] of kept) {
    const ex = client.extractNumbers(`Value ${s}`);
    probe(JSON.stringify(ex) === JSON.stringify(want),
      `grouping kept ${s} -> ${ex} want ${want}`);
  }
}

test("reaudit27 guard constructions 0 both / 0 grounded-only", () => {
  let n = 0, both = 0, go = 0;
  for (const c of Object.values(cats)) {
    n += c.n; both += c.both.length; go += c.groundedOnly.length;
  }
  console.log(`  guard constructions: ${n}, both ${both}, ` +
    `grounded-only ${go}`);
  assert.equal(both, 0, "assertive both-bypasses remain");
  assert.equal(go, 0, "grounded-only bypasses remain");
});
test("licensed/prose improvement floors (no bypass reopened)", () => {
  const floors = { "G-ind-lic": 395, "prose-link": 630,
    "prose-clause": 115, "verbatim": 2, "prose-warn": 5,
    "prose-choice": 4 };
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
process.env.GEMINI_API_KEY = "shared-key-1234567890";
let fetchCalls = [];
function mockFetch(impl) {
  fetchCalls = [];
  global.fetch = async (url, opts) => {
    fetchCalls.push({ url, opts });
    return impl(url, opts, fetchCalls.length);
  };
}
const errResp = (status, text = "") => ({ status, ok: false,
  json: async () => ({}), text: async () => text });
const ev = (body, headers = {}) => ({ httpMethod: "POST", headers,
  body: typeof body === "string" ? body : JSON.stringify(body) });
const labBody = JSON.stringify({
  image: "data:image/jpeg;base64,AAAA", panel: "cbc",
  analytes: [{ key: "cbc:hb", name: "Hb", unit: "g/dL",
    kind: "numeric" }] });
const deadShapes=[
 a=>`API key comes across as ${a}.`,a=>`API key passes as ${a}.`,a=>`API key counts as ${a}.`,
 a=>`API key happens to be ${a}.`,a=>`API key gets judged as ${a}.`,a=>`API key seems judged as ${a}.`,
 a=>`API key is judged as ${a}.`,a=>`API key is judged to be ${a}.`,a=>`API key gets deemed as ${a}.`,
 a=>`API key is deemed ${a}.`,a=>`API key is deemed to be ${a}.`,a=>`API key gets reckoned as ${a}.`,
 a=>`API key is reckoned as ${a}.`,a=>`API key gets pronounced as ${a}.`,a=>`API key is pronounced ${a}.`,
 a=>`API key gets declared as ${a}.`,a=>`API key is declared ${a}.`,a=>`API key gets certified as ${a}.`,
 a=>`API key is in reality ${a}.`,a=>`API key is on paper ${a}.`,a=>`API key is on record ${a}.`,
 a=>`API key is by all accounts ${a}.`,a=>`API key is at core ${a}.`,a=>`API key is deep inside ${a}.`,
 a=>`API key is upon review ${a}.`,a=>`API key is after review ${a}.`,a=>`API key is after assessment ${a}.`,
 a=>`API key is to a degree ${a}.`,a=>`API key is to some extent ${a}.`,a=>`API key is passing as ${a}.`,
 a=>`API key is counting as ${a}.`,a=>`API key is ranking as ${a}.`,a=>`API key is standing as ${a}.`,
 a=>`API key is starting as ${a}.`,a=>`API key counts ${a}.`,a=>`API key will count as ${a}.`,
 a=>`API key is expected to become ${a}.`,a=>`API key is about to become ${a}.`,
 a=>`Frankly, API key is ${a}.`,a=>`Honestly, API key is ${a}.`,a=>`In short, API key is ${a}.`,
 a=>`All told, API key is ${a}.`,a=>`Taken together, API key is ${a}.`,a=>`Look here, API key is ${a}.`,
 a=>`See here, API key is ${a}.`,a=>`Since API key is ${a}, stop.`,a=>`Because API key is ${a}, stop.`,
 a=>`Seeing as API key is ${a}, stop.`,a=>`Given that API key is ${a}, stop.`,
 a=>`Now that API key is ${a}, stop.`,a=>`Whilst API key is ${a}, stop.`,
 a=>`Although API key is ${a}, stop.`,a=>`Though API key is ${a}, stop.`,
 a=>`Despite API key being ${a}, stop.`,a=>`In spite of API key being ${a}, stop.`,
 a=>`There exists a ${a} API key.`,a=>`There remains a ${a} API key.`,
 a=>`What we have is a ${a} API key.`,a=>`The fact is API key is ${a}.`,
 a=>`The truth is API key is ${a}.`,a=>`The fact is that API key is ${a}.`,
 a=>`Judged ${a}, API key failed.`,a=>`Deemed ${a}, API key failed.`,
 a=>`API key, judged ${a}, failed.`,a=>`API key judged ${a} failed.`,
 a=>`API key is ${a}: stop.`,a=>`API key is ${a} — stop.`,a=>`API key is ${a} - stop.`,
 a=>`API key is ${a}, mark you.`,a=>`API key is ${a}, all told.`,
 a=>`API key is ${a} and remains so.`,a=>`API key is ${a} and so stop.`,
 a=>`API key is ${a} and therefore stop.`,a=>`API key is ${a} besides expired.`,
 a=>`Both ${a} and expired is API key.`,a=>`See that API key is ${a}.`,
 a=>`API key — ${a} — failed.`,a=>`API key; ${a}.`,a=>`API key is ${a}; stop.`,
 a=>`API key is ${a}, isn't it?`,a=>`API key is ${a}, right?`,a=>`API key is ${a}, yes?`,
 a=>`API key lands as ${a}.`,a=>`API key winds up as ${a}.`,a=>`API key qualifies as ${a}.`,
 a=>`API key ranks as ${a}.`,a=>`API key stands as ${a}.`,a=>`API key reads as ${a}.`,
 a=>`API key proves to be ${a}.`,a=>`API key turns out to be ${a}.`,a=>`API key got ${a}.`,
 a=>`API key has got ${a}.`,a=>`API key ought to be ${a}.`,a=>`API key tends to be ${a}.`,
];
const deadAdjs=["invalid","expired","hopeless","worthless"];
const deadBodies=[...deadAdjs.flatMap(a=>deadShapes.map(f=>f(a))),
 ...["inoperative","nonfunctional","unusable","useless","futile","idle","dormant","inactive","deactivated","disabled","suspended","revoked","cancelled","terminated","invalidated","null","nullified","lapsed","outdated","stale","obsolete","antiquated","archaic","superseded","replaced","discarded","junked","scrapped","demolished","annihilated","obliterated","vaporised","incinerated","defunct","extinct","perished","decayed","rotten","spoiled"]
  .flatMap(a=>[`API key is ${a}.`,`API key: ${a}.`,`API key gets assessed as ${a}.`,`API key comes across as ${a}.`]),
 "PERMISSION_DENIED","ACCESS_DENIED"];
const benignBodies=[
 ...["shimmering","glowing","beaming","lustrous","burnished","gilded","jewelled","bejewelled","crowned","enthroned","anointed","blessed","hallowed","sacred","divine","celestial","heavenly","angelic","saintly","virtuous","righteous","honourable","distinguished","eminent","notable","famed","acclaimed","venerated","exalted","elevated","lofty","august","imposing","gorgeous","beautiful","lovely","pretty","handsome","attractive","charming","delightful","pleasing","agreeable","splendid","magnificent","glorious","superb","excellent","outstanding","brilliant","wonderful","dazzling","sparkling","resplendent","stately","illustrious","renowned","celebrated","esteemed","revered"]
  .flatMap(a=>[`API key is ${a}.`,`API key is reportedly ${a}.`,`API key is clearly ${a}.`,`API key remains ${a}.`,`API key is assessed as ${a}.`,`API key comes across as ${a}.`]),
 ...["SHIMMERING","GLOWING","GILDED","CROWNED","BLESSED","SACRED","DIVINE","CELESTIAL","ANGELIC","SAINTLY","VIRTUOUS","EMINENT","NOTABLE","FAMED","ACCLAIMED","VENERATED","EXALTED","LOFTY","AUGUST","GORGEOUS","CHARMING","DELIGHTFUL","DIAMOND","RUBY","EMERALD","SAPPHIRE","OPAL","JADE","IVORY","EBONY","BRONZE","COPPER","IRON","PEARL","MARBLE","STEEL","PRINCE"]
  .flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`,`${m}_CREDENTIAL`]),
 "QUOTA_EXCEEDED","RATE_LIMIT_EXCEEDED","RESOURCE_EXHAUSTED","SERVICE_UNAVAILABLE"];
const scopedBodies=[
 ...["around here","over here","over there","at home","at work","in clinic","on ward","in hospital","at school","in this country","in this city","within this region","outside this region","beyond this region","here","there","locally","today","now","currently","presently","nowadays","nearby","elsewhere","abroad","indoors","outdoors","upstairs","downstairs","onsite","on site","remotely","virtually","regionally","at present","for now","these days","at the moment"]
  .map(p=>`API key is invalid ${p}.`),
 ...["school","hospital","clinic","ward","app","account","project","region"].flatMap(scope=>[
  `API key comes across as invalid for this ${scope}.`,`API key counts as invalid for this ${scope}.`,
  `API key is judged invalid for this ${scope}.`,`API key is in reality invalid for this ${scope}.`,
  `Frankly, API key is invalid for this ${scope}.`,`Since API key is invalid for this ${scope}, stop.`,
  `API key is invalid for this ${scope}, isn't it?`,`API key is invalid for this ${scope}: stop.`,
  `Judged invalid for this ${scope}, API key failed.`,`There exists an invalid API key for this ${scope}.`,
  `API key is invalid here for this ${scope}.`,`API key is invalid today for this ${scope}.`]),
 // expired scoped twins (invalid-only place/time by design: record separately)
 ...["here","there","locally","today","now","currently"].map(p=>`API key is expired ${p}.`),
];
const deadHunt28 = ["API key comes over as invalid.",
  "API key registers as hopeless.", "API key figures as invalid.",
  "API key shows up as invalid.", "API key is in a sense invalid.",
  "API key is in a way hopeless.", "In sum, API key is invalid.",
  "Mind you, API key is invalid.",
  "There prevails an invalid API key.",
  "What remains is an invalid API key.",
  "API key is invalid and stays that way.",
  "API key happens to become invalid.",
  "API key is bound to become invalid.",
  "Whilst API key is invalid, stop.",
  "Despite API key being invalid, stop.",
  "API key is passing for invalid.",
  "API key will pass as invalid.",
  "Judged hopeless, API key failed.",
  "Both hopeless and expired is API key.",
  "See API key is invalid.", "Reality is API key is invalid.",
  "The fact is API key is hopeless.",
  "API key is hopeless - stop."];
const benignHunt28 = ["API key is beaming.",
  "API key is burnished.", "API key is enthroned.",
  "API key is anointed.", "API key is hallowed.",
  "API key is heavenly.", "API key is righteous.",
  "API key is imposing.", "BEAMING_TOKEN", "ENTHRONED_KEY",
  "HALLOWED_CREDENTIAL", "HEAVENLY_TOKEN", "RIGHTEOUS_KEY",
  "IMPOSING_CREDENTIAL", "QUOTA_EXCEEDED"];
const scopedHunt28 = [
  "There remains an invalid API key for this clinic.",
  "There exists an invalid API key for this ward.",
  "What we have is an invalid API key for this school.",
  "API key comes over as invalid for this school.",
  "API key is in a sense invalid for this hospital."];
// Expired place/time stays dead by prior design.
const expiredPlaceTime = ["API key is expired here.",
  "API key is expired there.", "API key is expired locally.",
  "API key is expired today.", "API key is expired now.",
  "API key is expired currently."];

await atest("ai+lab BYOK loop28 dead/benign/scoped classifier",
  async () => {
  let n = 1;
  const runBoth = async (body) => {
    const ip = `10.93.${Math.floor(n / 200) % 250}.` +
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
  const scopedGenuine = scopedBodies.filter(
    (b) => !expiredPlaceTime.includes(b));
  console.log(`  classifier dead ${deadBodies.length}, benign ` +
    `${benignBodies.length}, scoped genuine ${scopedGenuine.length}` +
    ` (+${expiredPlaceTime.length} expired place/time dead)`);
  for (const body of [...deadBodies, ...deadHunt28,
    ...expiredPlaceTime]) {
    const r = await runBoth(body);
    assert.equal(r.code, "BAD_USER_KEY", `dead ${body}`);
    assert.equal(r.calls, 1, `dead ${body} calls`);
  }
  for (const body of [...benignBodies, ...benignHunt28]) {
    const r = await runBoth(body);
    assert.equal(r.status, 502, `benign ${body}`);
    assert.notEqual(r.code, "BAD_USER_KEY", `benign ${body}`);
  }
  for (const body of [...scopedGenuine, ...scopedHunt28]) {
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
  for (const name of ["isScopedKeyBlock", "isDeadUserKey"])
    assert.equal(extractFn(aiSrc, name), extractFn(labSrc, name),
      `${name} diverged between ai.js and lab-scan.js`);
});

console.log(results.join("\n"));
console.log(`\ncorpus: ${corpusPass}/${corpus} probes passed`);
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`${results.length - failed.length}/${results.length} tests passed`);
process.exit(failed.length || corpusPass !== corpus || corpus < 10000 ? 1 : 0);
