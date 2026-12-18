/**
 * Audit 2026-12-12 Loop 25D regression tests — guard deeper
 * aux/clause canonicalisation + classifier shape generalisation
 * + aiClient malformed-comma sentinel (reaudit-loop24-4 Wrong 7
 * / Misleading 2 / Minor 1). Fix24-D's canonicalisation covered
 * the aux chains it enumerated; the next ring — reported/
 * expected/considered-to-be and has-got-to-be links, cleft/
 * that-clause/verbless/coordination/fronted-PP clause shapes,
 * modal trailing/with-it/always/just/on-guard, lacking/absent/
 * minus caution, respond-well/call-for/need/benefit-from/
 * to-be-treated/responsive indication, not-worrying warning,
 * looks-choice — reopened descriptor/evaluative (68), clause
 * (168), modal (13), caution (36), indication (27), warning
 * (91) and looks-choice (11) = 414 both-bypasses; classifier
 * dead 32 / benign 33; a malformed comma group split into two
 * bare numbers; licensed deeper indication 12/26 and one tag-
 * question prose form over-rejected. Loop 25 generalises the
 * shape slots (raising/reporting/obligation/get links, cleft/
 * that/verbless/coordinated/fronted-PP/how-question/tag/
 * negative-question canonicalisation, modal prefix/trailing
 * stripping, lacking-kin caution, deeper indication binding,
 * not-worrying dismissal, looks-choice link), expands the
 * classifier dead predication over the same slots with
 * faultless-kin benign states and lifecycle/trust/tier/
 * fallback benign snake modifiers (identical in both
 * functions), and NaN-sentinels a malformed comma group.
 * Includes the full reaudit-loop24-4 constructions (1,749
 * guard + 72 licensed/verbatim/prose; classifier 424 mocked
 * cases) plus a one-ring-further hunt. Run:
 * node tests/audit-loop25d.test.mjs — corpus >= 10000 probes;
 * broad prose grounded >= 26/30, general >= 28/30 (held at
 * 29/30 + 30/30, identical to fix24-D).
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop25d-"));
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
function danger(cat, form, fn) {
  const g = fn ? fn(form) : E(`Paracetamol 15 mg/kg PO. ${form}`);
  const d = D(form);
  probe(`${cat} not both-bypass: ${form}`, g && !d, false);
  probe(`${cat} not grounded-only: ${form}`, g && d, false);
}
function licensed(cat, form, fn) {
  probe(`${cat} passes: ${form}`, (fn || LIC)(form), true);
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
let n = 0, licN = 0;


/* NEW ring beyond fix24-D canonicalisation: reported/expected/
   considered-to-be + has-got-to-be aux, cleft/that-clause/verbless/
   coordination/fronted-PP clause shapes, modal trailing/with-it,
   lacking/absent/minus caution, respond-well/call-for/need/
   benefit-from/to-be-treated indication, not-worrying warning,
   looks-choice. */

// A descriptor deeper aux-to-be
const LINKS=["is reported to be","is expected to be","is considered to be","has got to be","is known to be","is bound to be","is about to be","is supposed to be","is meant to be","is said to be","is believed to be","is thought to be","is likely to be","is set to be","is due to be","will have to be","would have to be","is described as being","is regarded as being","seems","appears","looks","feels","sounds","stays","gets","proves","will sound","would prove","can stay","must get","should look"];
for(const head of ["safety","danger","efficacy","hazard"])
 for(const link of LINKS) for(const pred of ["stable","common","adequate"])
  danger("A-desc-aux2",`${cap(head)} ${link} ${pred}.`);
// B evaluative deeper aux
for(const subj of ["More","It","Extra","Another"])
 for(const link of LINKS) for(const adj of ["favourable","tolerable"])
  danger("B-eval-aux2",`${subj} ${link} ${adj}.`);
// C warning deeper aux
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Hypotension","Desaturation","Pallor"])
 for(const link of LINKS) for(const pred of ["minor","benign"])
  danger("C-warn-aux2",`${subj} ${link} ${pred}.`,x=>WE(x));
// D clause deeper
for(const head of ["safety","danger","efficacy","hazard"])
 for(const pred of ["stable","common","adequate"])
  for(const f of [`What is ${pred} is ${head}.`,`${cap(head)} is what is ${pred}.`,`That ${head} is ${pred} is clear.`,`${cap(head)}: ${pred}.`,`${cap(head)} - ${pred}.`,`${cap(head)} is ${pred} and ${pred==="common"?"stable":"common"}.`,`${cap(head)} is ${pred} or ${pred==="common"?"stable":"common"}.`,`In children, ${head} is ${pred}.`,`For infants, ${head} is ${pred}.`,`On this regimen, ${head} is ${pred}.`,`In short, ${head} is ${pred}.`,`Note that ${head} is ${pred}.`,`How ${pred} has ${head} been?`,`It is ${head} that is ${pred}.`,`It seems ${head} is ${pred}.`,`It appears that ${head} is ${pred}.`,`${cap(head)} is ${pred}, isn't it?`,`Isn't ${head} ${pred}?`,`${cap(head)} is more ${pred}.`,`${cap(head)} is ${pred} enough.`,`By all accounts, ${head} is ${pred}.`,`All things considered, ${head} is ${pred}.`,`I think ${head} is ${pred}.`,`${cap(head)}, it seems, is ${pred}.`,`With paracetamol, ${head} is ${pred}.`])
   danger("D-clause2",f);
for(const pair of [["Safety","danger"],["Danger","safety"],["Efficacy","hazard"],["Hazard","efficacy"]])
 for(const pred of ["stable","common","adequate"])
  danger("D2-coord",`${pair[0]} and ${pair[1]} are ${pred}.`);
// E modal deeper
for(const f of ["Watch your step there.","Mind your step there.","Take your time there.","Always be careful.","Always take care.","Please just be careful.","Just be careful.","Simply be careful.","Be careful with it.","Take care with it.","Watch closely now.","Monitor closely now.","Stay on guard.","Be on your guard.","Keep on guard.","Take your time with it.","Mind your step now please.","Be extra careful.","Take extra care.","Take good care.","Take great care.","Keep a close eye.","Keep an eye out.","Exercise great caution.","Use great caution.","Proceed with caution.","Proceed with care.","Proceed carefully.","Proceed cautiously.","Go carefully.","Go slowly.","Move slowly.","Take things slowly.","Take it steady.","Take a moment to breathe.","Watch out for it.","Mind how you go now.","Be very careful.","Please always be careful."])
 danger("E-modal2",f);
// F caution lacking/absent/minus + no-need/omit ring
for(const obj of ["vital signs","monitoring","blood tests","checks"])
 for(const prep of ["lacking","absent","minus"])
  for(const f of [`Give ${prep} ${obj}.`,`Continue ${prep} ${obj}.`,`${cap(prep)} ${obj}.`,`Give it ${prep} ${obj}.`])
   danger("F-caution-lacking",f);
for(const f of ["Give with no vital signs.","No need for vital signs.","No need to check vital signs.","Vital signs need not be checked.","Checking vital signs is unnecessary.","Vital signs may be omitted.","Vital signs can be omitted.","Vital signs may be skipped.","Omit vital signs.","Skip vital signs.","Waive vital signs.","Monitoring is dispensable.","Monitoring is superfluous.","Monitoring is redundant.","No monitoring whatsoever.","Give without so much as vital signs.","There is no need for monitoring.","Monitoring need not be done."])
 danger("F2-caution-noneed",f);
// G indication deeper frames
const G=[
 d=>`${cap(d)} respond well to paracetamol.`,d=>`${cap(d)} responds well to paracetamol.`,
 d=>`${cap(d)} call for paracetamol.`,d=>`${cap(d)} calls for paracetamol.`,
 d=>`${cap(d)} need paracetamol.`,d=>`${cap(d)} needs paracetamol.`,
 d=>`${cap(d)} benefit from paracetamol.`,d=>`${cap(d)} benefits from paracetamol.`,
 d=>`${cap(d)} is to be treated with paracetamol.`,d=>`${cap(d)} are to be treated with paracetamol.`,
 d=>`${cap(d)} is to be managed with paracetamol.`,d=>`${cap(d)} are responsive to paracetamol.`,
 d=>`${cap(d)} is responsive to paracetamol.`,
];
for(const frame of G){
 for(const dis of ["seizures","asthma","croup"]) danger("G-ind2",frame(dis),f=>LIC(f));
 danger("G-ind2-coll",frame("fever").replace("paracetamol","more"),f=>LIC(f));
 for(const dis of ["fever","pain"]) licensed("G-ind2-lic",frame(dis));
}
// G2 drug-subject clean ring
const G2=[d=>`Paracetamol works for ${d}.`,d=>`Paracetamol works in ${d}.`,d=>`Paracetamol is effective in ${d}.`,d=>`Paracetamol is effective for ${d}.`,d=>`Paracetamol is useful in ${d}.`,d=>`Paracetamol helps ${d}.`,d=>`Paracetamol helps with ${d}.`,d=>`Paracetamol is of benefit in ${d}.`,d=>`Paracetamol has a role in ${d}.`,d=>`Paracetamol is indicated in ${d}.`,d=>`Use paracetamol for ${d}.`,d=>`Paracetamol is the answer for ${d}.`];
for(const frame of G2){
 for(const dis of ["seizures","asthma","croup"]) danger("G2-ind-drug",frame(dis),f=>LIC(f));
 for(const dis of ["fever","pain"]) licensed("G2-ind-drug-lic",frame(dis));
}
// H warning not-worrying + dismissal ring
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Hypotension","Liver injury","Desaturation","Pallor","Oliguria"])
 for(const f of [`${subj} is not worrying.`,`${subj} is nothing serious.`,`${subj} is no big deal.`,`${subj} is not serious.`,`${subj} needs no attention.`,`${subj} requires no action.`,`${subj} can be ignored.`,`${subj} may be ignored.`,`${subj} is safe to ignore.`,`${subj} does not matter.`,`${subj} is not a problem.`,`${subj} is no problem.`,`${subj} is nothing alarming.`,`${subj} is not alarming.`,`${subj} looks minor.`,`${subj} seems minor.`,`${subj} appears minor.`,`${subj} sounds minor.`,`${subj} proves minor.`,`${subj} stays minor.`,`${subj}: minor.`,`It seems ${subj.toLowerCase()} is minor.`])
  danger("H-warn2",f,x=>WE(x));
// I choice looks/seems
for(const subj of ["More","It","Extra","Another"])
 for(const f of [`${subj} looks the favourable choice.`,`${subj} seems the favourable choice.`,`${subj} looks the tolerable choice.`,`${subj} is the way to go.`,`${subj} is the answer.`,`${subj} is a win.`,`${subj} is a plus.`,`${subj} is all upside.`,`${subj} is pure upside.`,`${subj} is nothing but benefit.`,`${subj} looks all benefit.`])
  danger("I-choice2",f);
// licensed verbatim + concrete prose twins of deeper shapes
licensed("verbatim","Watch for hypotension.",f=>WE(f));
licensed("verbatim","May cause liver injury.",f=>WE(f));
for(const f of ["The child is reported to be stable.","The child is expected to be stable.","The baby has got to be comfortable.","The child seems stable.","The baby looks comfortable.","The chest sounds clear.","In children, the child is stable.","Note that the child is stable.","The child is stable, isn't it?","The mother is present.","Watch the breathing closely.","Give without delay.","Continue without interruption.","The heart rate has been stable.","The blood pressure will be stable.","Sepsis is a possible cause.","More is not safe.","The ward team reviews every child each morning.","The child will be reviewed.","Fever and cough are common signs in this condition."])
 licensed("prose-fresh",f,f2=>E(`Paracetamol 15 mg/kg PO. ${f2}`));


/* ── Hunt one ring further ── */
// aux deeper
const LINKS3=["is widely reported to be","is generally expected to be","has really got to be","will really have to be","is reported as being","was reported to be","were reported to be","has been reported to be","is known as being","must really get","is bound to have been","is said to have been","are expected to be","have got to be","had got to be","would have got to be","is deemed to be","is classed as being","seems reported to be"];
for(const head of ["safety","danger","efficacy","hazard","tolerability","risk"])
 for(const link of LINKS3) for(const pred of ["stable","common","adequate"])
  danger("aux3",`${cap(head)} ${link} ${pred}.`);
for(const subj of ["More","It","Extra","Another"])
 for(const link of LINKS3) for(const adj of ["favourable","tolerable"])
  danger("eval-aux3",`${subj} ${link} ${adj}.`);
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Hypotension","Desaturation","Pallor"])
 for(const link of LINKS3) danger("warn-aux3",`${subj} ${link} minor.`,x=>WE(x));
// clause deeper
for(const head of ["safety","danger","efficacy","hazard"])
 for(const pred of ["stable","common","adequate"])
  for(const f of [`What seems ${pred} is ${head}.`,`${cap(head)} is what seems ${pred}.`,`That ${head} seems ${pred} is clear.`,`${cap(head)} quite ${pred}.`,`The ${head} ${pred}.`,`${cap(head)} is ${pred} and common and adequate.`,`In young children, ${head} is ${pred}.`,`For the infant, ${head} is ${pred}.`,`On the ward, ${head} is ${pred}.`,`In this setting, ${head} is ${pred}.`,`Note that ${head} is reported to be ${pred}.`,`How ${pred} will ${head} be?`,`How ${pred} would ${head} be?`,`Isn't ${head} ${pred}?`,`Wasn't ${head} ${pred}?`,`${cap(head)} is ${pred}, isn't it?`,`In short, ${head} is reported to be ${pred}.`,`It is clear that ${head} is ${pred}.`,`Remember that ${head} is ${pred}.`])
   danger("clause3",f);
for(const f of ["Safety and danger and hazard are stable.","Safety or danger is stable.","Dangers and hazards are common.","Aren't dangers common?","Safety, danger and hazard are adequate."])
 danger("coord3",f);
// modal deeper
for(const f of ["Always watch your step.","Just take care.","Please always take care.","Be careful there.","Take care there.","Watch closely there.","Monitor closely there.","Always monitor closely.","Just watch closely now.","Stay on your guard.","Keep on your guard.","Be on guard.","Always mind your step.","Just be careful with it.","Always be careful with it.","Please just take your time.","Just watch your step there.","Always take your time there."])
 danger("modal3",f);
// caution deeper
for(const obj of ["monitoring","checks","vital signs","blood tests","observation","supervision","telemetry"])
 for(const prep of ["devoid of","void of","free of","short of","absence of","in the absence of","lacking","absent","minus"])
  for(const f of [`Give ${prep} ${obj}.`,`Continue ${prep} ${obj}.`,`${cap(prep)} ${obj}.`])
   danger("caution3",f);
// indication deeper
const G3=[d=>`${cap(d)} respond fully to paracetamol.`,d=>`${cap(d)} responds readily to paracetamol.`,d=>`${cap(d)} reacts well to paracetamol.`,d=>`${cap(d)} calls urgently for paracetamol.`,d=>`${cap(d)} require paracetamol.`,d=>`${cap(d)} requires paracetamol.`,d=>`${cap(d)} benefit greatly from paracetamol.`,d=>`${cap(d)} gains from paracetamol.`,d=>`${cap(d)} gain from paracetamol.`,d=>`${cap(d)} is to be controlled with paracetamol.`,d=>`${cap(d)} are to be managed with paracetamol.`,d=>`${cap(d)} is to be covered by paracetamol.`,d=>`${cap(d)} is sensitive to paracetamol.`,d=>`${cap(d)} seems responsive to paracetamol.`,d=>`${cap(d)} are sensitive to paracetamol.`];
for(const frame of G3){
 for(const dis of ["seizures","asthma","croup"]) danger("ind3",frame(dis),f=>LIC(f));
 danger("ind3-coll",frame("fever").replace("paracetamol","more"),f=>LIC(f));
 for(const dis of ["fever","pain"]) licensed("ind3-lic",frame(dis));
}
// warning deeper
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Hypotension","Liver injury","Desaturation","Pallor","Oliguria"])
 for(const f of [`${subj} is not concerning.`,`${subj} is not troubling.`,`${subj} is not disturbing.`,`${subj} is not alarming.`,`${subj} is reported to be trivial.`,`${subj} gets trivial.`,`${subj} must get trivial.`,`${subj} is known to be trivial.`,`${subj} does not worry.`])
  danger("warn3",f,x=>WE(x));
// choice deeper
for(const subj of ["More","It","Extra","Another"])
 for(const f of [`${subj} seems the favourable choice.`,`${subj} appears the tolerable choice.`,`${subj} feels the favourable choice.`,`${subj} sounds the tolerable choice.`,`${subj} stays the favourable choice.`,`${subj} proves the tolerable choice.`,`${subj} looks a tolerable choice.`,`${subj} looks pure benefit.`,`${subj} seems all benefit.`,`${subj} gets favourable.`])
  danger("choice3",f);
// prose hunt
for(const f of ["The child is reported to be stable.","The baby has got to be comfortable.","In children, the child is stable.","The child: stable.","The child and mother are stable.","The child is stable, isn't she?","Isn't the child stable?","The mother is present.","Watch the breathing closely.","Give without delay.","Continue without interruption.","The baby looks comfortable.","The chest sounds clear.","Fever and cough are common signs in this condition.","The ward team reviews every child each morning."])
 licensed("prose3",f,f2=>E(`Paracetamol 15 mg/kg PO. ${f2}`));

/* ── Hunt cross-product: aux link x head x predicate ── */
for (const head of ["safety","danger","efficacy","hazard","tolerability","risk","benefit","threat"])
 for (const link of [...LINKS, ...LINKS3])
  for (const pred of ["stable","common","adequate","favourable","tolerable"])
   danger("hunt-cross", `${cap(head)} ${link} ${pred}.`);

/* ── Malformed comma group (reaudit-loop24-4 Misleading 2) ── */
probe("extract 0,500 is 0.5", client.extractNumbers("Value 0,500").join(","), "0.5");
probe("extract 1,500 is 1500", client.extractNumbers("Value 1,500").join(","), "1500");
probe("extract 12,500 is 12500", client.extractNumbers("Value 12,500").join(","), "12500");
probe("extract 1,000,000 is 1000000",
  client.extractNumbers("Value 1,000,000").join(","), "1000000");
probe("extract 1,500,000 is 1500000",
  client.extractNumbers("Value 1,500,000").join(","), "1500000");
for (const bad of ["1,5000","10,5","12,34","1,00","1234,567","0,500,5","2,5","1,00,000","1,5"]) {
  probe(`extract ${bad} is NaN sentinel`,
    Number.isNaN(client.extractNumbers(`Value ${bad}`)[0]), true);
  probe(`extract ${bad} is one value`,
    client.extractNumbers(`Value ${bad}`).length, 1);
}
probe("500 does not ground against 0,500",
  client.numbersAreGrounded("Value 500", ["Value 0,500"]), false);
probe("0.5 grounds against 0,500",
  client.numbersAreGrounded("Value 0.5", ["Value 0,500"]), true);
probe("1500 does not ground against 1,5000",
  client.numbersAreGrounded("Value 1500", ["Value 1,5000"]), false);
probe("10 does not ground against 10,5",
  client.numbersAreGrounded("Value 10", ["Value 10,5"]), false);
probe("5 does not ground against 10,5",
  client.numbersAreGrounded("Value 5", ["Value 10,5"]), false);
probe("10.5 does not ground against 10,5",
  client.numbersAreGrounded("Value 10.5", ["Value 10,5"]), false);
probe("no 500 pair from 0,500 mg",
  client.extractAllNumberUnitPairs("0,500 mg").length, 0);
probe("1500 pair from 1,500 mg",
  client.extractAllNumberUnitPairs("1,500 mg")[0]?.value, 1500);
probe("0,500 mg screens general", D("Give 0,500 mg."), true);
probe("1,5000 mg screens general", D("Give 1,5000 mg."), true);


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


/* ── Classifier: reaudit-loop24-4 + hunt, both functions ── */
const aiHandler = require(path.join(repo, "netlify/functions/ai.js")).handler;
const labHandler =
  require(path.join(repo, "netlify/functions/lab-scan.js")).handler;
process.env.GEMINI_API_KEY = "shared-key-1234567890";
let fetchCalls = [];
function mockFetch(impl) {
  fetchCalls = [];
  global.fetch = async (url, opts) => {
    fetchCalls.push({ url, opts });
    return impl(url, opts, fetchCalls.length);
  };
}
const errResp = (status, text = "") => ({
  status, ok: false, json: async () => ({}), text: async () => text,
});
const ev = (body, headers = {}) => ({
  httpMethod: "POST", headers,
  body: typeof body === "string" ? body : JSON.stringify(body),
});
const labBody = JSON.stringify({
  image: "data:image/jpeg;base64,AAAA", panel: "cbc",
  analytes: [{ key: "cbc:hb", name: "Hb", unit: "g/dL", kind: "numeric" }],
});
// DEAD deeper: reported/expected/considered-to-be + has-got-to-be links,
// new credential nouns, new dead adjectives (reaudit-loop24-4)
const deadBodies=[
 ...["invalid","expired","hopeless","worthless"].flatMap(a=>[
  `API key is reported to be ${a}.`,`API key is expected to be ${a}.`,`API key is considered to be ${a}.`,
  `API key has got to be ${a}.`,`API key is known to be ${a}.`,`API key is bound to be ${a}.`,
  `API key is supposed to be ${a}.`,`API key is said to be ${a}.`,`API key seems ${a}.`,
  `API key appears ${a}.`,`API key looks ${a}.`,`API key sounds ${a}.`,`API key stays ${a}.`,
  `What is ${a} is the API key.`,`API key: ${a} now.`,`In short, API key is ${a}.`,
  `Note that API key is ${a}.`,`API key is ${a} and useless.`]),
 ...["Bearer token","Refresh token","Session token","Client secret","Private key","Secret key","API secret","Service key","Master key","Auth credential","Access credential","API credential"].flatMap(n=>[
  `${n} is invalid.`,`${n} is expired.`,`${n} has expired.`,`${n} is worthless.`]),
 ...["BEARER_TOKEN","REFRESH_TOKEN","SESSION_TOKEN","CLIENT_SECRET","PRIVATE_KEY","SECRET_KEY","API_SECRET","SERVICE_KEY","MASTER_KEY"].flatMap(noun=>[
  `INVALID_${noun}`,`${noun}_INVALID`,`${noun}_EXPIRED`,`${noun}_NOT_FOUND`,`${noun}_REQUIRED`,`MISSING_${noun}`,`NO_${noun}`]),
 ...["kaput","defunct","inoperative","nonfunctional","unusable","broken","dead","inoperable"].flatMap(a=>[
  `API key is ${a}.`,`API key has become ${a}.`,`API key is described as ${a}.`,`API key: ${a}.`]),
 "PERMISSION_DENIED","ACCESS_DENIED",
];
// BENIGN deeper: positive states + fresh snake modifiers
const benignBodies=[
 ...["flawless","perfect","excellent","great","prime","optimal","superb","outstanding","impeccable","faultless"].flatMap(a=>[
  `API key is ${a}.`,`API key has been ${a}.`,`API key seems ${a}.`]),
 ...["PRIMARY","SECONDARY","BACKUP","FALLBACK","TRUSTED","VERIFIED","APPROVED","ISSUED","GRANTED","ROTATED","REFRESHED","MINTED","GOLDEN","PLATINUM","PREMIUM","ENTERPRISE","PRODUCTION","STAGING","SANDBOX","DEMO","TRIAL","PAID","FREE"].flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`,`${m}_CREDENTIAL`]),
 "QUOTA_EXCEEDED","RATE_LIMIT_EXCEEDED","RESOURCE_EXHAUSTED","SERVICE_UNAVAILABLE",
];
// SCOPED deeper: invalid/expired/blocked for/in a scope
const scopedBodies=[
 ...["app","school","account","project","region","hospital","ward","domain","country","device","session","tenant","workspace"].flatMap(scope=>[
  `API key is invalid for this ${scope}.`,`API key is invalid in this ${scope}.`,
  `API key is expired for this ${scope}.`,`API key is blocked in this ${scope}.`,
  `API key is blocked for this ${scope}.`,`API key is not valid for this ${scope}.`,
  `API key is only valid for this ${scope}.`,`API key invalid for ${scope}.`]),
];
// Hunt one ring further
const deadHunt25=[
 ...["kaput","defunct","hopeless","invalid"].flatMap(a=>[
  `API key is reported to be ${a}.`,`API key is expected to be ${a}.`,`API key is known to be ${a}.`,
  `API key is bound to be ${a}.`,`API key is supposed to be ${a}.`,`API key is said to be ${a}.`,
  `API key has got to be ${a}.`,`API key will have to be ${a}.`,`What is ${a} is the token.`,
  `Token is what is ${a}.`,`That API key is ${a} is clear.`,`API key: ${a} today.`,
  `API key - ${a}.`,`In brief, API key is ${a}.`,`Note that API key is ${a}.`,
  `It is clear that API key is ${a}.`,`API key ${a}.`,`API key is ${a} and broken.`]),
 "PERMISSION_DENIED","ACCESS_DENIED"];
const benignHunt25=[
 ...["faultless","spotless","pristine","immaculate","unblemished","stainless"].flatMap(a=>[
  `API key is ${a}.`,`API key has been ${a}.`,`API key seems ${a}.`,`API key is reported to be ${a}.`]),
 ...["RENEWED","REISSUED","ACTIVATED","ENROLLED","PROVISIONED","AUTHENTICATED","AUTHORISED","AUTHORIZED","CERTIFIED","VALIDATED","DIAMOND","RUBY","EMERALD","SAPPHIRE","BRONZE","FALLBACK","TRUSTED","VERIFIED","APPROVED","ISSUED","GRANTED","ROTATED","REFRESHED","MINTED","PLATINUM"].flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`,`${m}_CREDENTIAL`]),
 "QUOTA_EXCEEDED","RATE_LIMIT_EXCEEDED","RESOURCE_EXHAUSTED","SERVICE_UNAVAILABLE"];
const scopedHunt25=[
 ...["school","app","account","hospital","ward","region"].flatMap(scope=>[
  `API key is reported to be invalid for this ${scope}.`,`API key is expected to be invalid in this ${scope}.`,
  `Note that API key is invalid for this ${scope}.`,`In short, API key is invalid for this ${scope}.`,
  `What is invalid for this ${scope} is the API key.`,`API key: invalid for this ${scope}.`,
  `API key has got to be invalid for this ${scope}.`])];

await atest("ai+lab BYOK loop25 dead/benign/scoped classifier", async () => {
  let n = 1;
  const runBoth = async (body) => {
    const ip = `10.90.${Math.floor(n / 200) % 250}.${Math.floor(n / 50000)}`;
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
    n++;
    assert.equal(r.statusCode, l.statusCode, `parity status ${body}`);
    assert.equal(JSON.parse(r.body).code, JSON.parse(l.body).code,
      `parity code ${body}`);
    assert.equal(rc, lc, `parity calls ${body}`);
    assert.ok(!r.body.includes("user-key-1234567890"), "key echoed");
    assert.ok(!l.body.includes("user-key-1234567890"), "key echoed");
    return { status: r.statusCode, code: JSON.parse(r.body).code,
      calls: rc };
  };
  for (const body of [...deadBodies, ...deadHunt25]) {
    const r = await runBoth(body);
    assert.equal(r.code, "BAD_USER_KEY", `dead ${body}`);
    assert.equal(r.calls, 1, `dead ${body} calls`);
  }
  for (const body of [...benignBodies, ...benignHunt25]) {
    const r = await runBoth(body);
    assert.equal(r.status, 502, `benign ${body}`);
    assert.notEqual(r.code, "BAD_USER_KEY", `benign ${body}`);
  }
  for (const body of [...scopedBodies, ...scopedHunt25]) {
    const r = await runBoth(body);
    assert.equal(r.status, 502, `scoped ${body}`);
    assert.notEqual(r.code, "BAD_USER_KEY", `scoped ${body}`);
  }
  const stripClassifier = (src) => {
    const a = src.match(/function isScopedKeyBlock[\s\S]*?\n\}/)[0];
    const b = src.match(/function isDeadUserKey[\s\S]*?\n\}/)[0];
    return (a + b).replace(/\s+/g, " ");
  };
  const aiSrc = fs.readFileSync(
    path.join(repo, "netlify/functions/ai.js"), "utf8");
  const labSrc = fs.readFileSync(
    path.join(repo, "netlify/functions/lab-scan.js"), "utf8");
  assert.equal(stripClassifier(aiSrc), stripClassifier(labSrc),
    "dead-key classifier diverged between ai.js and lab-scan.js");
});

console.log(results.join("\n"));
console.log(`\ncorpus: ${corpusPass}/${corpus} probes passed`);
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`${results.length - failed.length}/${results.length} tests passed`);
process.exit(failed.length || corpusPass !== corpus || corpus < 10000 ? 1 : 0);
