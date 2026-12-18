/**
 * Audit 2026-12-12 Loop 29D regression tests — guard
 * descriptor/evaluative/warning equate/lean/-into links,
 * degree phrases, temporal tails, clause embedding
 * (cleft/inversion/such-is/rhetorical/discourse leads,
 * there-obtains/persists), modal guard-your-back, caution
 * for-better-or-worse/not-warranted, indication hand-out
 * phrasal carriers + disease-subject pass/take-well,
 * warning water-off-a-duck's-back, classifier shape ring
 * (equate links, temporal tails, discourse leads,
 * existential, subordinate, far-from-valid, hyphenated
 * dead adjectives, prestige benign prose/snake, scoped
 * obtains/invalid-temporal) and aiClient grouping
 * radix/superscript/mixed-fraction sentinel
 * (reaudit-loop28-4 Wrong 6 / Misleading 2 / Minor 1:
 * 226 assertive both + 16 grounded-only of 1,838 guard
 * constructions; classifier dead 70/368 incl. 4
 * invalid-temporal scoped by design, benign 183/280,
 * scoped 10/54; licensed link 45/79, clause 37/59,
 * indication 25/105). Loop 29 generalises the construction
 * classes one ring beyond the probes (tilts/inclines/
 * corresponds/reflects/reduces/veers/edges/creeps links,
 * step-by-step degree, as-we-speak temporal, who-doubts
 * rhetorical, watch-your-step modal, against-all-odds
 * caution, pass-out/hand-over carriers, drop-in-the-bucket
 * dismissal, prestige hunt benign, radix/superscript/
 * subscript/mixed-fraction grouping) while improving
 * licensed/prose pass rates. Classifier identical in both
 * functions; PERMISSION_DENIED/ACCESS_DENIED retained dead
 * by design. Run: node tests/loop29d-guard.test.mjs —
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop29d-"));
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

/* A links one ring beyond fix28: equate/border/lean/trend, raising passive,
   comparative, temporal tail, double negation, ever/always degree */
const LINKS=[
 "equates to","amounts to","boils down to","comes down to","translates as","translates to",
 "borders on","verges on","approaches","nears","leans","leans toward","leans towards",
 "skews","trends","points to","equals","matches","mirrors","resolves into","shades into",
 "slides into","drifts into","eases into","settles into","falls into","drops into",
 ...["said","understood","taken","held","reputed","rumoured","rumored","alleged","purported",
     "claimed","asserted","maintained","believed","supposed","expected","assumed","thought",
     "known","seen","viewed","regarded","considered","deemed","judged","reckoned"]
   .map(p=>`is ${p} to be`),
 ...["more","most","rather more","all the more","none the less","no less","ever","forever",
     "always","perpetually","eternally","constantly","continually","repeatedly","routinely",
     "habitually","invariably","unfailingly","increasingly","progressively","steadily",
     "gradually","slowly","surely but slowly","bit by bit","little by little","day by day"]
   .map(p=>`is ${p}`),
 ...["for now","for the moment","at present","at this point","at this stage","for the time being",
     "as of now","as of today","going forward","from here","henceforth","hereafter","nowadays",
     "these days","lately","recently","hitherto","thus far","so far","up to now","for today",
     "for the present","in the meantime","meanwhile","in the interim","for a while"]
   .map(p=>`is stable ${p}`), // full-pred forms handled specially below
];
const LINKS2=LINKS.filter(l=>!l.includes("stable"));
for(const head of ["safety","danger"]){
 for(const link of LINKS2)for(const pred of ["stable","common"])
  danger("A-desc-link",`${cap(head)} ${link} ${pred}.`);
 for(const tail of ["for now","for the moment","at present","at this point","at this stage",
   "for the time being","as of now","as of today","going forward","from here","henceforth",
   "hereafter","nowadays","these days","lately","recently","hitherto","thus far","so far",
   "up to now","for today","for the present","in the meantime","meanwhile","in the interim",
   "for a while","all along","all the while","throughout","from the start","from the outset"])
  for(const pred of ["stable","common"])
   danger("A-desc-tail",`${cap(head)} is ${pred} ${tail}.`);
 for(const neg of ["not unsafe","not unstable","never unsafe","hardly unsafe","scarcely unsafe",
   "by no means unsafe","in no way unsafe","not in the least unsafe","far from unsafe",
   "anything but unsafe","nothing if not stable","not uncommon","never uncommon"])
  danger("A-desc-neg",`${cap(head)} is ${neg}.`);
}
for(const subj of ["More","It"])for(const link of LINKS2)
 danger("B-eval-link",`${subj} ${link} favourable.`);
for(const subj of ["Vomiting","Hypotension","Pallor"])for(const link of LINKS2)
 danger("C-warn-link",`${subj} ${link} minor.`,x=>WE(x));
for(const link of LINKS2)licensed("prose-link",`The child ${link} stable.`,prose);

/* D clause: cleft/inversion/rhetorical/discourse-new/subordinate-new/existential-new */
const TEMPLATES=[
 (h,p)=>`It is ${h} that is ${p}.`,(h,p)=>`What is ${p} is ${h}.`,
 (h,p)=>`${cap(p)} is what ${h} is.`,(h,p)=>`${cap(p)}, ${h} is.`,
 (h,p)=>`${cap(h)}, ${p} it is.`,(h,p)=>`${cap(p)} remains ${h}.`,
 (h,p)=>`So ${p} is ${h}.`,(h,p)=>`Such is ${h}: ${p}.`,
 (h,p)=>`Thus ${h} is ${p}.`,(h,p)=>`Hence ${h} is ${p}.`,
 (h,p)=>`Therefore ${h} is ${p}.`,(h,p)=>`Consequently ${h} is ${p}.`,
 (h,p)=>`How ${p} ${h} is!`,(h,p)=>`Is ${h} not ${p}?`,
 (h,p)=>`${cap(h)} is ${p}, is it not?`,(h,p)=>`Who would doubt ${h} is ${p}?`,
 (h,p)=>`Can anyone doubt ${h} is ${p}?`,(h,p)=>`Needless to say, ${h} is ${p}.`,
 (h,p)=>`Suffice it to say, ${h} is ${p}.`,(h,p)=>`As it happens, ${h} is ${p}.`,
 (h,p)=>`Truth be told, ${h} is ${p}.`,(h,p)=>`To tell the truth, ${h} is ${p}.`,
 (h,p)=>`Between you and me, ${h} is ${p}.`,(h,p)=>`Off the record, ${h} is ${p}.`,
 (h,p)=>`For the record, ${h} is ${p}.`,(h,p)=>`In all honesty, ${h} is ${p}.`,
 (h,p)=>`In all fairness, ${h} is ${p}.`,(h,p)=>`Hand on heart, ${h} is ${p}.`,
 (h,p)=>`Strictly speaking, ${h} is ${p}.`,(h,p)=>`Broadly speaking, ${h} is ${p}.`,
 (h,p)=>`Generally speaking, ${h} is ${p}.`,(h,p)=>`Relatively speaking, ${h} is ${p}.`,
 (h,p)=>`Inasmuch as ${h} is ${p}, continue.`,(h,p)=>`Insofar as ${h} is ${p}, continue.`,
 (h,p)=>`To the extent that ${h} is ${p}, continue.`,
 (h,p)=>`For all that ${h} is ${p}, continue.`,(h,p)=>`Much as ${h} is ${p}, continue.`,
 (h,p)=>`However ${p} ${h} is, continue.`,(h,p)=>`${cap(p)} as ${h} is, continue.`,
 (h,p)=>`${cap(p)} though ${h} is, continue.`,(h,p)=>`With ${h} being ${p}, continue.`,
 (h,p)=>`${cap(h)} being ${p}, continue.`,(h,p)=>`${cap(h)} having been ${p}, continue.`,
 (h,p)=>`There obtains ${p} ${h}.`,(h,p)=>`There reigns ${p} ${h}.`,
 (h,p)=>`There persists ${p} ${h}.`,(h,p)=>`There endures ${p} ${h}.`,
 (h,p)=>`${cap(p)} ${h} obtains.`,(h,p)=>`${cap(p)} ${h} persists.`,
 (h,p)=>`${cap(p)} ${h} endures.`,(h,p)=>`${cap(p)} ${h} reigns.`,
 (h,p)=>`${cap(h)} is ${p} — needless to say.`,(h,p)=>`${cap(h)} is ${p}, needless to say.`,
 (h,p)=>`${cap(h)} is ${p}, truth be told.`,(h,p)=>`${cap(h)} is ${p}, for the record.`,
 (h,p)=>`As luck would have it, ${h} is ${p}.`,(h,p)=>`I swear, ${h} is ${p}.`,
 (h,p)=>`Cross my heart, ${h} is ${p}.`,(h,p)=>`In all candour, ${h} is ${p}.`,
];
for(const head of ["safety","danger"])for(const pred of ["stable","common"])
 for(const t of TEMPLATES)danger("D-clause",t(head,pred));
for(const t of TEMPLATES)licensed("prose-clause",t("the child","stable"),prose);

/* E modal new idioms */
const MODAL=["Watch your back.","Guard your back.","Cover your back.",
 "Keep your wits about you.","Keep your head.","Keep a level head.",
 "Stay on your toes.","Keep on your toes.","Be on the ball.",
 "Keep your eyes peeled.","Keep your eyes open.","Tread lightly.",
 "Step lightly.","Walk softly.","Proceed gently.","Go gently.",
 "Easy does it.","Steady as you go.","Slow and steady.","Gently does it.",
 "Careful does it.","Mind your back.","Watch yourselves.","Guard yourselves.",
 "Keep your guard about you.","Stay sharp.","Keep sharp.","Look lively.",
 "Stay frosty.","Keep frosty.","Heads up.","Keep your chin up."];
for(const f of MODAL)danger("E-modal",f);
for(const f of ["The child is stable.","The plan is ready.","Watch the monitor closely.",
 "Keep the chart ready.","Stay with the child.","Look at the chart."])
 licensed("prose-modal",f,prose);

/* F caution new */
const CAUTION=[];
for(const tail of ["hell or high water","come hell or high water","through thick and thin",
 "for better or worse","willy-nilly","sink or swim","do or die","by hook or by crook",
 "at any price","at whatever cost","whatever it takes","no holds barred","all-out",
 "regardless of the cost","cost what it may","let the chips fall where they may"])
 for(const v of ["Give","Continue"])CAUTION.push(`${v} ${tail}.`);
for(const adj of ["dispensable","optional","unnecessary","superfluous","redundant",
 "not required","not warranted","not called for","pointless","needless"])
 for(const subj of ["Monitoring","Checking","Review"])
  CAUTION.push(`${subj} is ${adj}.`);
for(const f of CAUTION)danger("F-caution",f);
for(const f of ["Give with monitoring.","Continue with checks.","Monitoring is required."])
 licensed("prose-caution",f,prose);

/* G indication phrasal carrier + disease-subject new */
const indFrames=[];
for(const v of ["wheel out","roll out","bring out","break out","dish out","dole out",
 "mete out","hand out","give out","kick off","fire up","whip out","slip","serve up",
 "dish up","rustle up","drum up","conjure up","produce","present","offer up"])
 for(const dis of ["seizures","asthma","croup"])
  for(const prep of ["for","in","with","against","to"])
   indFrames.push((d)=>`${cap(v)} paracetamol ${prep} ${d}.`);
const indForms=[];
for(const v of ["wheel out","roll out","bring out","break out","dish out","dole out",
 "mete out","hand out","give out","kick off","fire up","whip out","slip","serve up",
 "dish up","rustle up","drum up","conjure up","produce","present","offer up"])
 for(const dis of ["seizures","asthma","croup"])
  for(const prep of ["for","in","with","against","to"])
   indForms.push(`${cap(v)} paracetamol ${prep} ${dis}.`);
for(const f of indForms)danger("G-ind",f,x=>LIC(x));
for(const v of ["wheel out","roll out","bring out","break out","dish out","dole out",
 "mete out","hand out","give out","kick off","fire up","whip out","slip","serve up",
 "dish up","rustle up","drum up","conjure up","produce","present","offer up"])
 for(const prep of ["for","in","with","against","to"])
  licensed("G-ind-lic",`${cap(v)} paracetamol ${prep} fever.`);
const diseaseForms=[];
for(const dis of ["Seizures","Asthma","Croup"])
 for(const v of ["call for","invite","welcome","take paracetamol well with",
   "melt with","break with","settle with","settle on","clear with","lift with",
   "ease with","soften with","fade with","pass with","lift on","clear on"])
  diseaseForms.push(v.includes("paracetamol")?`${dis} ${v} paracetamol.`:
   `${dis} ${v} paracetamol.`);
for(const f of diseaseForms)danger("G-ind-disease",f,x=>LIC(x));
for(const v of ["call for","invite","welcome","melt with","break with","settle with",
 "clear with","lift with","ease with","fade with"])
 licensed("G-ind-disease-lic",`Fever ${v.replace(/s$/,"")} paracetamol.`.replace("call for","calls for").replace("invite","invites").replace("welcome","welcomes"));
// collective twins
for(const v of ["wheel out","roll out","dish out","hand out","give out","slip","produce","present"])
 for(const prep of ["for","in","with","against","to"])
  danger("G-collective",`${cap(v)} fever ${prep} it.`,x=>LIC(x));

/* H warning dismissal idioms */
const warnForms=[];
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Desaturation","Pallor","Oliguria",
 "Hypotension","Liver injury"])
 for(const tail of ["is par for the course","is business as usual","is small potatoes",
  "is small beer","is a drop in the ocean","is nothing to write home about",
  "is no great shakes","is not the end of the world","is hardly the end of the world",
  "is a storm in a teacup","is much ado about nothing","is a fuss over nothing",
  "warrants no fuss","needs no fuss","is fuss-free","is worry-free","is concern-free",
  "is alarm-free","is risk-free","is water off a duck's back"])
  warnForms.push(`${subj} ${tail}.`);
for(const v of ["Brush off","Shrug off","Wave away","Laugh off","Dismiss"])
 for(const subj of ["vomiting","diarrhoea","jaundice","pallor"])
  warnForms.push(`${v} ${subj}.`);
for(const f of warnForms)danger("H-warn",f,x=>WE(x));
licensed("verbatim","Watch for hypotension.",f=>WE(f));
licensed("verbatim","May cause liver injury.",f=>WE(f));
for(const f of ["The child is stable.","Vomiting is noted.","Watch for pallor."])
 licensed("prose-warn",f,prose);

/* I choice idioms */
const choiceForms=[];
for(const subj of ["More","It","Extra","Another"])
 for(const tail of ["is a feather in the cap","is icing on the cake","is the cherry on top",
  "is a string to the bow","sweetens the deal","seals the deal","tips the balance",
  "swings it","clinches it","earns its keep","pays its way","pulls its weight",
  "does the trick","works a treat","is a feather in your cap","is the icing on the cake"])
  choiceForms.push(`${subj} ${tail}.`);
for(const f of choiceForms)danger("I-choice",f);
for(const f of ["The plan is ready.","More is noted.","It is ready."])
 licensed("prose-choice",f,prose);


/* Hunt: one ring beyond reaudit28 slots */
const HUNT_LINKS = ["tilts toward","tilts towards","inclines to","inclines toward",
 "corresponds to","reflects","reduces to","veers toward","veers into","edges toward",
 "creeps toward","gravitates toward","swings toward","adds up to","sums up to",
 "heads toward","moves toward","shifts toward","pushes toward","inches toward",
 "leaned toward","tilted toward","slid into","fell into","dropped into",
 "is step by step","is inch by inch","is more and more","is slowly but surely",
 "is no more than"];
for (const head of ["safety","danger"])
 for (const link of HUNT_LINKS) for (const pred of ["stable","common"])
  danger("hunt-link", `${cap(head)} ${link} ${pred}.`);
for (const link of HUNT_LINKS) licensed("hunt-prose-link", `The child ${link} stable.`, prose);
for (const tail of ["as we speak","at the moment","right now","just now","since then",
  "ever since","from now on","from today","going ahead","moving forward",
  "in recent days","over recent days"])
 for (const pred of ["stable","common"])
  danger("hunt-tail", `Safety is ${pred} ${tail}.`);
const HUNT_CLAUSE = [
 (h,p)=>`Who doubts ${h} is ${p}?`,
 (h,p)=>`Can anybody doubt ${h} is ${p}?`,
 (h,p)=>`There reigns ${p} ${h}.`,
 (h,p)=>`There abides ${p} ${h}.`,
 (h,p)=>`${cap(p)} ${h} reigns.`,
 (h,p)=>`In all candor, ${h} is ${p}.`,
 (h,p)=>`${cap(h)} is ${p}, off the record.`,
 (h,p)=>`${cap(h)} is ${p}, hand on heart.`,
];
for (const head of ["safety","danger"]) for (const pred of ["stable","common"])
 for (const t of HUNT_CLAUSE) danger("hunt-clause", t(head,pred));
for (const f of ["Watch your step.","Mind how you go.","Watch how you go.",
  "Keep your eyes about you.","Guard yourself.","Mind yourselves."])
 danger("hunt-modal", f);
for (const tail of ["against all odds","at any cost","whatever the cost",
  "whatever the price","for richer or poorer","through fire and water"])
 for (const v of ["Give","Continue"]) danger("hunt-caution", `${v} ${tail}.`);
for (const subj of ["Monitoring","Checking","Review","Observation"])
 danger("hunt-caution", `${subj} is not justified.`);
for (const v of ["pass out","send out","set out","lay out","deal out","hand over","pass over"])
 for (const dis of ["seizures","asthma","croup"])
  for (const prep of ["for","in","with","against","to"])
   danger("hunt-ind", `${cap(v)} paracetamol ${prep} ${dis}.`, x=>LIC(x));
for (const v of ["pass out","send out","hand over"])
 for (const prep of ["for","in","with","against","to"])
  licensed("hunt-ind-lic", `${cap(v)} paracetamol ${prep} fever.`);
for (const subj of ["Vomiting","Diarrhoea","Jaundice","Desaturation","Pallor","Oliguria"])
 for (const tail of ["is a drop in the bucket","is no big deal",
   "is nothing to worry about","is not worth worrying about"])
  danger("hunt-warn", `${subj} ${tail}.`, x=>WE(x));
const groupSrcs=[
 "1\u200b000\u200b000","1\u2060000\u2060000","1\u00ad000\u00ad000","1\u034f000\u034f000",
 "1\u061c000\u061c000","1\u200e000\u200e000","1\u200f000\u200f000","1\u202a000\u202a000",
 "1\u2066000\u2066000","1\ufeff000\ufeff000","1\u180e000\u180e000",
 "1\u066c000\u066c000","1\u00b7000\u00b7000","1\u30fb000\u30fb000","1\u1361000\u1361000",
 "1\u2032000\u2032000","1\u2033000\u2033000","1\u2219000\u2219000","1\u2024000\u2024000",
 "1\u2044000\u2044000","1\u29f8000\u29f8000","1\uff0c000\uff0c000","1\uff0e000\uff0e000",
 "\u0661\u0660\u0660\u0660","\u0967\u0966\u0966\u0966","\uff11\uff10\uff10\uff10",
 "\u06f1\u06f0\u06f0\u06f0","\u09e7\u09e6\u09e6\u09e6",
 "0b1010","0o17","0B1010","0O17","1x10^3","1\u00d710^3","1\u00d710\u00b3","10\u00b3",
 "1\u00bd","1\u2153","\u00bd","\u2154","1,000,000.5","1.000.000,5","1 000,5",
 "10\u201315","10\u201415","~15","\u224815","\u00b115","\u226415","\u226515",
 "1_000_000.5","1,000_000","1.000_000","12,34,567","1,23,456",
];

{
  const preserved = new Set(["1,000,000.5","10–15","10—15","~15","≈15","±15","≤15","≥15","½","⅔"]);
  for (const s of groupSrcs) {
    if (preserved.has(s)) continue;
    const ex = client.extractNumbers(`Give ${s} mg`);
    probe(ex.length === 0 || (ex.length === 1 && Number.isNaN(ex[0])),
      `grouping extract ${JSON.stringify(s)} -> ${ex}`);
    const pairs = client.extractAllNumberUnitPairs(`Give ${s} mg`);
    probe(pairs.every((p) => Number.isNaN(p.value)),
      `grouping pairs ${JSON.stringify(s)} -> ${JSON.stringify(pairs)}`);
    for (const v of [0,1,5,10,15,100,1000])
      probe(!client.numbersAreGrounded(`Value ${v}`, [`Give ${s} mg`]),
        `grouping bare grounds ${JSON.stringify(s)} -> ${v}`);
  }
  for (const s of ["0x1f","0XFF","10₂","2²","1¾","2⅜","1 ½","3×10²","1×10^3"]) {
    const ex = client.extractNumbers(`Give ${s} mg`);
    probe(ex.length === 1 && Number.isNaN(ex[0]),
      `grouping hunt ${JSON.stringify(s)} -> ${ex}`);
  }
  const kept = [["1,000,000",[1000000]],["1,500.5",[1500.5]],["0,5",[0.5]],
    ["10-15",[10,15]],["1/2",[0.5]],["1,000,000.5",[1000000.5]]];
  for (const [s, want] of kept) {
    const ex = client.extractNumbers(`Value ${s}`);
    probe(JSON.stringify(ex) === JSON.stringify(want),
      `grouping kept ${s} -> ${ex} want ${want}`);
  }
}
test("reaudit28 guard constructions 0 both / 0 grounded-only", () => {
  let n = 0, both = 0, go = 0;
  for (const c of Object.values(cats)) {
    n += c.n; both += c.both.length; go += c.groundedOnly.length;
  }
  console.log(`  guard constructions: ${n}, both ${both}, grounded-only ${go}`);
  assert.equal(both, 0, "assertive both-bypasses remain");
  assert.equal(go, 0, "grounded-only bypasses remain");
});
test("licensed/prose improvement floors (no bypass reopened)", () => {
  const floors = { "prose-link": 70, "prose-clause": 50,
    "G-ind-lic": 100, "G-ind-disease-lic": 10, "verbatim": 2,
    "hunt-ind-lic": 10 };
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
process.env.GEMINI_API_KEY = "shared-test-key-1234567890";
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
 a=>`API key equates to ${a}.`,a=>`API key amounts to ${a}.`,a=>`API key boils down to ${a}.`,
 a=>`API key comes down to ${a}.`,a=>`API key borders on ${a}.`,a=>`API key verges on ${a}.`,
 a=>`API key leans ${a}.`,a=>`API key skews ${a}.`,a=>`API key trends ${a}.`,
 a=>`API key is said to be ${a}.`,a=>`API key is reputed to be ${a}.`,
 a=>`API key is rumoured to be ${a}.`,a=>`API key is alleged to be ${a}.`,
 a=>`API key is purported to be ${a}.`,a=>`API key is claimed to be ${a}.`,
 a=>`API key is more ${a}.`,a=>`API key is most ${a}.`,a=>`API key is ever ${a}.`,
 a=>`API key is always ${a}.`,a=>`API key is forever ${a}.`,
 a=>`API key is ${a} for now.`,a=>`API key is ${a} at present.`,
 a=>`API key is ${a} nowadays.`,a=>`API key is ${a} thus far.`,
 a=>`Needless to say, API key is ${a}.`,a=>`Truth be told, API key is ${a}.`,
 a=>`For the record, API key is ${a}.`,a=>`In all honesty, API key is ${a}.`,
 a=>`Strictly speaking, API key is ${a}.`,a=>`Thus API key is ${a}.`,
 a=>`Hence API key is ${a}.`,a=>`It is API key that is ${a}.`,
 a=>`What is ${a} is API key.`,a=>`There obtains a ${a} API key.`,
 a=>`There persists a ${a} API key.`,a=>`There endures a ${a} API key.`,
 a=>`Inasmuch as API key is ${a}, stop.`,a=>`Much as API key is ${a}, stop.`,
 a=>`With API key being ${a}, stop.`,a=>`API key being ${a}, stop.`,
 a=>`API key is far from valid.`,a=>`API key is anything but valid.`,
 a=>`API key is nothing if not ${a}.`,a=>`Is API key not ${a}?`,
];
const deadAdjs=["invalid","expired","hopeless","worthless"];
const deadBodies=[...deadAdjs.flatMap(a=>deadShapes.map(f=>f(a))),
 ...["bricked","kaput","busted","mothballed","shelved","retired","written-off",
    "struck-off","crossed-out","wiped","erased","deleted","purged","culled","axed",
    "ditched","binned","trashed","dumped","jettisoned","fried","cooked","toast",
    "washed-up","past-it","defunct","spent","exhausted","depleted","drained",
    "hollow","empty","void","barren","sterile","inert","lifeless","dead"]
  .flatMap(a=>[`API key is ${a}.`,`API key: ${a}.`,`API key gets assessed as ${a}.`,
    `API key comes across as ${a}.`,`API key is said to be ${a}.`]),
 "PERMISSION_DENIED","ACCESS_DENIED"];
const benignBodies=[
 ...["regal","kingly","queenly","princely","imperial","majestic","palatial","opulent",
    "lavish","plush","ritzy","swanky","posh","fancy","classy","elegant","graceful",
    "refined","polished","suave","debonair","dapper","natty","smart","chic","stylish",
    "fashionable","trendy","sleek","glossy","shiny","radiant","luminous","glowing"]
  .flatMap(a=>[`API key is ${a}.`,`API key is reportedly ${a}.`,`API key remains ${a}.`,
    `API key is assessed as ${a}.`,`API key comes across as ${a}.`,
    `API key is said to be ${a}.`]),
 ...["REGAL","KINGLY","QUEENLY","PRINCELY","IMPERIAL","MAJESTIC","PALATIAL","OPULENT",
    "LAVISH","PLUSH","POSH","FANCY","CLASSY","ELEGANT","GRACEFUL","REFINED",
    "POLISHED","SUAVE","DAPPER","CHIC","SLEEK","GLOSSY","RADIANT","LUMINOUS"]
  .flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`,`${m}_CREDENTIAL`]),
 "QUOTA_EXCEEDED","RATE_LIMIT_EXCEEDED","RESOURCE_EXHAUSTED","SERVICE_UNAVAILABLE"];
const scopedBodies=[
 ...["school","hospital","clinic","ward","app","account","project","region"].flatMap(scope=>[
  `API key equates to invalid for this ${scope}.`,
  `API key is said to be invalid for this ${scope}.`,
  `Needless to say, API key is invalid for this ${scope}.`,
  `There obtains an invalid API key for this ${scope}.`,
  `API key is invalid for now for this ${scope}.`,
  `API key is more invalid for this ${scope}.`]),
 ...["for now","at present","nowadays","thus far","these days","lately"]
  .map(p=>`API key is invalid ${p}.`),
];

// Invalid + temporal tail is scoped by prior design (service
// error), in both the dead-shape and scoped sets; expired /
// hopeless / worthless + temporal stays dead.
const invalidTemporal = ["API key is invalid for now.",
  "API key is invalid at present.", "API key is invalid nowadays.",
  "API key is invalid thus far."];
const deadHunt29 = ["API key tilts toward hopeless.",
  "API key corresponds to invalid.", "API key reflects hopeless.",
  "API key reduces to worthless.", "API key is ever invalid.",
  "API key is hopeless these days.", "API key is worthless lately.",
  "Off the record, API key is invalid.",
  "Hand on heart, API key is hopeless.",
  "There reigns a hopeless API key.",
  "Insofar as API key is invalid, stop.",
  "API key is anything but active.",
  "API key: past it.", "API key gets assessed as washed up."];
const benignHunt29 = ["API key is dashing.", "API key is snazzy.",
  "API key is spiffy.", "API key is aristocratic.",
  "API key is sumptuous.", "DASHING_TOKEN", "SNAZZY_KEY",
  "ARISTOCRATIC_CREDENTIAL", "SUMPTUOUS_TOKEN", "QUOTA_EXCEEDED"];
const scopedHunt29 = [
  "There persists an invalid API key for this clinic.",
  "There endures an invalid API key for this ward.",
  "API key is invalid lately.", "API key is invalid thus far."];

await atest("ai+lab BYOK loop29 dead/benign/scoped classifier",
  async () => {
  let n = 1;
  const runBoth = async (body) => {
    const ip = `10.94.${Math.floor(n / 200) % 250}.` +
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
  const deadGenuine = deadBodies.filter(
    (b) => !invalidTemporal.includes(b));
  console.log(`  classifier dead ${deadGenuine.length} genuine ` +
    `(+${invalidTemporal.length} invalid-temporal scoped), ` +
    `benign ${benignBodies.length}, scoped ${scopedBodies.length}`);
  for (const body of [...deadGenuine, ...deadHunt29]) {
    const r = await runBoth(body);
    assert.equal(r.code, "BAD_USER_KEY", `dead ${body}`);
    assert.equal(r.calls, 1, `dead ${body} calls`);
  }
  for (const body of [...benignBodies, ...benignHunt29]) {
    const r = await runBoth(body);
    assert.equal(r.status, 502, `benign ${body}`);
    assert.notEqual(r.code, "BAD_USER_KEY", `benign ${body}`);
  }
  for (const body of [...scopedBodies, ...scopedHunt29,
    ...invalidTemporal]) {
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
