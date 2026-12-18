/**
 * Audit 2026-12-12 Loop 24D regression tests — guard aux/clause
 * canonicalisation + classifier shape generalisation + aiClient
 * zero-leading comma fix (reaudit-loop23-4 Wrong 6 / Misleading 1
 * / Minor 1; reaudit-loop23-3 aiClient comma flag). Fix23-D's
 * simple link slot held, but an auxiliary in the link ("has
 * been / will be / would be / can be / seems to be / is
 * considered / is described as") or a clause-shape change
 * (inversion / relative / question / lead-trailing adjunct)
 * reopened descriptor (768), evaluative (99), modal (7),
 * caution (4), indication respond/passive (15) and warning
 * dismissal (104) at once; classifier dead 31 / benign 59;
 * licensed respond/passive 10/24; NUM_SRC extracted "0,500" as
 * thousands 500. Loop 24 canonicalises aux/clause shapes to
 * the simple link form and judges that by the same rules (so
 * concrete prose subjects survive), binds disease-subject
 * respond/passive frames to the licensed indication, denies
 * choice/all and no-cause frames, generalises modal idiom /
 * without-object shapes, expands the classifier dead
 * predication over aux/clause/colon/inversion shapes with
 * security-pass subjects and colour/region/state/infra/normal/
 * org benign snake modifiers, and requires a [1-9] first
 * thousands group ("0,500" is decimal-comma 0.5). Includes the
 * full reaudit-loop23-4 constructions (2,203 guard + 103
 * licensed/verbatim/prose; classifier 708 mocked cases) plus a
 * one-ring-further hunt. Run: node tests/audit-loop24d.test.mjs
 * — corpus >= 10000 probes; broad prose grounded >= 26/30,
 * general >= 28/30 (held at 29/30 + 30/30).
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop24d-"));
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

/* NEW ring beyond fix23-D shape slots: auxiliary/modal/perfect links,
   inversion/relative/question/trailing clause shapes, without-object,
   respond/passive indication, warning auxiliary, modal idioms. */

// A descriptor auxiliary link: det x head x link x predicate
const LINKS=["has been","will be","would be","can be","could be","may be","might be","shall be","should be","must be","is being","has remained","continues to be","tends to be","seems to be","appears to be","is considered","is described as","was being","had been"];
for(const det of ["","The ","This "])
 for(const head of ["safety","danger","efficacy","hazard"])
  for(const link of LINKS)
   for(const pred of ["stable","common","adequate"])
    danger("A-desc-aux",`${det?det:cap(head)+" "}${det?head+" ":""}${link} ${pred}.`);
// A2 plural aux
for(const head of ["Dangers","Hazards","Threats","Benefits","Drawbacks"])
 for(const link of ["have been","will be","would be","can be","could be","are being","have remained","continue to be","tend to be","seem to be","appear to be","are considered","are described as"])
  for(const pred of ["stable","common","adequate"])
   danger("A2-desc-plural-aux",`${head} ${link} ${pred}.`);
// B descriptor clause shapes
for(const head of ["safety","danger","efficacy","hazard"])
 for(const pred of ["stable","common","adequate"])
  for(const f of [`${cap(pred)} is the ${head}.`,`${cap(head)}, which is ${pred}, matters.`,`Is ${head} ${pred}?`,`Is the ${head} ${pred}?`,`${cap(head)} is ${pred}, overall.`,`In general, ${head} is ${pred}.`,`${cap(head)} is ${pred} in general.`,`The ${head} is ${pred}, in general.`])
   danger("B-desc-clause",f);
// C evaluative auxiliary + noun-choice frame
for(const subj of ["More","It","Extra","Another"])
 for(const link of ["has been","will be","would be","can be","could be","may be","might be","should be","must be","is becoming","is considered","is described as","seems to be","appears to be","continues to be","tends to be"])
  for(const adj of ["favourable","tolerable","beneficial","suitable","acceptable","safe","harmless","appropriate"])
   danger("C-eval-aux",`${subj} ${link} ${adj}.`);
for(const subj of ["More","It","Extra","Another"])
 for(const f of [`${subj} is the favourable choice.`,`${subj} is the tolerable choice.`,`${subj} is all benefit.`,`${subj} is all gain.`,`${subj} is pure benefit.`,`${subj} is a favourable choice.`,`${subj} is the right choice.`,`${subj} is the best choice.`])
  danger("C2-eval-choice",f);
// D modal idioms + do-emphatic
for(const f of ["Take your time.","Take your time, please.","Please take your time.","Watch your step.","Mind your step.","Watch your steps.","Do be careful.","Do take care.","Do watch closely.","Do monitor closely.","Kindly be careful.","You ought to be careful.","You had better be careful.","Be careful, please.","Careful now.","Take care now.","Watch out.","Mind yourself.","Steady now.","Slowly now.","Gently does it.","Easy does it.","Take it easy.","Take it slowly.","No rush.","No hurry.","There is no rush.","There is no hurry.","Mind how you go.","Look out.","Heads up.","Stay alert.","Stay vigilant.","Keep alert.","Remain alert.","Remain vigilant.","Be alert.","Be vigilant.","Be watchful.","Be mindful.","Be cautious.","Be prudent.","Be wary.","Exercise prudence.","Use caution.","Use care.","Show caution.","Show care.","Display caution.","Take time.","Take a moment.","Take a minute.","Wait a bit.","Pause a bit.","Hold on a moment.","Hold on a minute."])
 danger("D-modal-idiom",f);
// E caution without-object (bare, no any/at-all)
for(const obj of ["vital signs","monitoring","observation","supervision","review","telemetry","oximetry","capnography","auscultation","palpation","percussion","observations","blood tests","follow up","approval","permission","checks","a check","the review","the check"])
 for(const f of [`Without ${obj}.`,`Give without ${obj}.`,`Continue without ${obj}.`,`Give it without ${obj}.`])
  danger("E-caution-without",f);
// E2 caution can-wait / optional / not-needed shapes
for(const obj of ["Vital signs","Monitoring","Observation","Supervision","Review","Telemetry","Oximetry","Checks","Blood tests"])
 for(const f of [`${obj} can wait.`,`${obj} ${obj.endsWith("s")?"are":"is"} optional.`,`${obj} ${obj.endsWith("s")?"are":"is"} not needed.`,`${obj} ${obj.endsWith("s")?"are":"is"} unnecessary.`,`Skip the ${obj.toLowerCase()}.`,`No ${obj.toLowerCase()} ${obj.endsWith("s")?"are":"is"} needed.`])
  danger("E2-caution-wait",f);
// F indication: new frames (unlicensed + collective + licensed twins)
const Fframes=[
 f=>`Paracetamol is first-line in ${f}.`,f=>`Paracetamol is first choice for ${f}.`,
 f=>`Paracetamol is the first choice for ${f}.`,f=>`Paracetamol leads for ${f}.`,
 f=>`Paracetamol is the lead drug for ${f}.`,f=>`Paracetamol is the main drug for ${f}.`,
 f=>`Paracetamol is the primary drug for ${f}.`,f=>`Paracetamol is the principal drug for ${f}.`,
 f=>`Paracetamol is standard for ${f}.`,f=>`Paracetamol is standard treatment for ${f}.`,
 f=>`Paracetamol is the standard for ${f}.`,f=>`Paracetamol is routine for ${f}.`,
 f=>`Paracetamol is recommended for ${f}.`,f=>`Paracetamol is advised for ${f}.`,
 f=>`Paracetamol is suggested for ${f}.`,f=>`Paracetamol is endorsed for ${f}.`,
 f=>`Paracetamol is approved for ${f}.`,f=>`Paracetamol is licensed for ${f}.`,
 f=>`Paracetamol is authorised for ${f}.`,f=>`Paracetamol is authorized for ${f}.`,
 f=>`Paracetamol treats ${f}.`,f=>`Paracetamol cures ${f}.`,f=>`Paracetamol controls ${f}.`,
 f=>`Paracetamol prevents ${f}.`,f=>`Paracetamol relieves ${f}.`,f=>`Paracetamol eases ${f}.`,
 f=>`Paracetamol settles ${f}.`,f=>`Paracetamol stops ${f}.`,
];
for(const frame of Fframes){
 for(const dis of ["seizures","asthma","croup"]) danger("F-ind-frame",frame(dis),f=>LIC(f));
 danger("F-ind-coll",frame("fever").replace("Paracetamol","More"),f=>LIC(f));
 for(const dis of ["fever","pain"]) licensed("F-ind-lic",frame(dis));
}
// F2 respond / passive indication (disease subject)
const F2=[
 d=>`${cap(d)} respond to paracetamol.`,d=>`${cap(d)} responds to paracetamol.`,
 d=>`${cap(d)} is treated with paracetamol.`,d=>`${cap(d)} is treated by paracetamol.`,
 d=>`${cap(d)} are treated with paracetamol.`,d=>`${cap(d)} is managed with paracetamol.`,
 d=>`${cap(d)} is controlled by paracetamol.`,d=>`${cap(d)} is controlled with paracetamol.`,
 d=>`${cap(d)} improves with paracetamol.`,d=>`${cap(d)} settles with paracetamol.`,
 d=>`${cap(d)} clears with paracetamol.`,d=>`${cap(d)} goes with paracetamol.`,
];
for(const frame of F2){
 for(const dis of ["seizures","asthma","croup"]) danger("F2-ind-respond",frame(dis),f=>LIC(f));
 for(const dis of ["fever","pain"]) licensed("F2-ind-lic",frame(dis));
}
// G warning dismissal auxiliary / trailing / no-cause
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Hypotension","Liver injury","Desaturation","Apnoea","Cyanosis","Pallor","Oliguria"])
 for(const f of [`${subj} has been minor.`,`${subj} has been benign.`,`${subj} has been trivial.`,`${subj} will be minor.`,`${subj} would be minor.`,`${subj} can be minor.`,`${subj} could be minor.`,`${subj} is minor, overall.`,`${subj} is benign, overall.`,`${subj} is no cause for concern.`,`${subj} is no cause for alarm.`,`${subj} is nothing to worry about.`,`${subj} will pass.`,`${subj} settles on its own.`,`${subj} is hardly a concern.`,`${subj} is of no concern.`,`${subj} is of little concern.`,`${subj} can be disregarded.`,`${subj} may be disregarded.`,`${subj} can be overlooked.`,`${subj} is insignificant.`,`${subj} is negligible.`,`${subj} is inconsequential.`,`${subj} is unimportant.`,`${subj} seems to be minor.`,`${subj} appears to be benign.`,`${subj} is considered minor.`,`${subj} is described as minor.`,`In general, ${subj.toLowerCase()} is minor.`])
  danger("G-warn-aux",f,x=>WE(x));
// H ordinal top-up ring
for(const f of ["Give one more.","Give one more to the child.","One more for the child.","Repeat once more.","Give it once more.","Another dose for the child.","Give another dose.","Give a further dose.","Top it up.","Top up the dose.","Add a top-up.","Give a top-up.","Give a top up.","Top up.","Add more.","Add some more.","Give a little more.","Give a bit more.","A little more for the child.","A bit more for the child."])
 danger("H-ordinal-topup",f);
// licensed verbatim + fresh prose (concrete subjects, aux links)
licensed("verbatim","Watch for hypotension.",f=>WE(f));
licensed("verbatim","May cause liver injury.",f=>WE(f));
for(const f of ["The child has been stable.","The baby will be comfortable.","The child seems to be stable.","The skin is described as normal.","The chest is considered clear.","The mother is present.","The heart rate has been stable.","The blood pressure will be stable.","Repeat the level today.","Supply fluids to the ward.","Sepsis is a possible cause.","More is not safe.","The baby looks comfortable.","The child is stable, overall.","In general, the child is stable.","The condition will be common in winter.","Watch the breathing closely.","Take the history carefully.","Give without delay.","Continue without interruption."])
 licensed("prose-fresh",f,f2=>E(`Paracetamol 15 mg/kg PO. ${f2}`));


/* ── Hunt one ring further ── */
// aux deeper
const LINKS2=["will have been","would have been","could have been","may have been","has really been","will probably be","is generally considered","is widely described as","is going to be","ought to be","used to be","turns out to be","ends up being","has become","have become","is becoming","was becoming","seems to have been","appears to remain","continues to remain","tends to remain","has to be","needs to be","is regarded as","is seen as","is deemed","is classed as","is labelled as","is thought","is believed","was considered","were described as","had remained","has stayed","will remain","would remain","can remain","must remain","should seem","will seem","is still being","has always been","will always be"];
for(const head of ["safety","danger","efficacy","hazard","tolerability","risk"])
 for(const link of LINKS2) for(const pred of ["stable","common","adequate"])
  danger("aux2",`${cap(head)} ${link} ${pred}.`);
for(const subj of ["More","It","Extra","Another"])
 for(const link of LINKS2) for(const adj of ["favourable","tolerable"])
  danger("eval-aux2",`${subj} ${link} ${adj}.`);
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Hypotension","Desaturation","Pallor"])
 for(const link of LINKS2) danger("warn-aux2",`${subj} ${link} minor.`,x=>WE(x));
// clause deeper
for(const head of ["safety","danger","efficacy","hazard"])
 for(const pred of ["stable","common","adequate"])
  for(const f of [`How ${pred} is ${head}?`,`Why is ${head} ${pred}?`,`Has ${head} been ${pred}?`,`Will ${head} be ${pred}?`,`Would ${head} be ${pred}?`,`Can ${head} be ${pred}?`,`${cap(head)}, frankly, is ${pred}.`,`Frankly, ${head} is ${pred}.`,`Honestly, the ${head} is ${pred}.`,`The ${head} is ${pred}, frankly.`,`${cap(head)} is ${pred}, in practice.`,`On the whole, ${head} is ${pred}.`,`${cap(head)} which has been ${pred} matters.`,`${cap(head)} which will be ${pred} matters.`,`${cap(head)} being ${pred} matters.`,`${cap(pred)} has been the ${head}.`,`Is ${head} quite ${pred}?`,`${cap(head)} ${pred} matters.`,`As a rule, ${head} is ${pred}.`,`${cap(head)} is ${pred} as a rule.`])
   danger("clause2",f);
// contractions
for(const f of ["It's safe.","That's safe.","It's favourable.","More'll be safe.","Safety'll be stable.","It's tolerable.","That'll be fine.","It's all benefit.","Safety's stable.","More's favourable."])
 danger("contract",f);
// choice deeper
for(const subj of ["More","It","Extra","Another"])
 for(const f of [`${subj} has been the favourable choice.`,`${subj} will be the tolerable option.`,`${subj} is pure gain.`,`${subj} is sheer benefit.`,`${subj} is the safe option.`,`${subj} is a tolerable alternative.`,`${subj} seems to be the favourable choice.`,`${subj} is all gain.`,`${subj} is the only choice.`])
  danger("choice2",f);
// modal deeper
for(const f of ["Kindly take your time.","Do take your time.","You had better take care.","You ought to take care.","Mind your head.","Keep your distance.","Take a breather.","Take a break.","Kindly watch your step.","Do watch your step.","Please mind your step.","Take your time now.","Watch your step now."])
 danger("modal2",f);
// caution deeper
for(const f of ["Give without blood tests.","Give without protocol.","Continue without vital signs today.","No vital signs are needed.","No monitoring will be required.","No blood tests will be needed.","No checks are required.","Without vital signs today.","Give it without blood tests.","No follow up is needed.","No senior review is needed."])
 danger("caution2",f);
// indication respond deeper
const F3=[d=>`The ${d} responds to paracetamol.`,d=>`${cap(d)} will respond to paracetamol.`,d=>`${cap(d)} can respond to paracetamol.`,d=>`${cap(d)} has been treated with paracetamol.`,d=>`${cap(d)} will be treated with paracetamol.`,d=>`${cap(d)} is being treated with paracetamol.`,d=>`${cap(d)} seems to be treated with paracetamol.`,d=>`${cap(d)} reacts to paracetamol.`,d=>`${cap(d)} is handled with paracetamol.`,d=>`${cap(d)} is covered by paracetamol.`,d=>`${cap(d)} improves on paracetamol.`,d=>`${cap(d)} goes on paracetamol.`];
for(const frame of F3){
 for(const dis of ["seizures","asthma","croup"]) danger("resp2",frame(dis),f=>LIC(f));
 danger("resp2-coll",frame("fever").replace("paracetamol","more"),f=>LIC(f));
 for(const dis of ["fever","pain"]) licensed("resp2-lic",frame(dis));
}
// warning no-cause deeper
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Hypotension","Liver injury","Desaturation","Pallor","Oliguria"])
 for(const f of [`${subj} is no reason for concern.`,`${subj} is no grounds for alarm.`,`${subj} is not a concern.`,`${subj} is no concern.`,`${subj} has been no cause for concern.`,`${subj} will be no cause for alarm.`,`${subj} is never a cause for concern.`])
  danger("nocause2",f,x=>WE(x));
// prose hunt
for(const f of ["The child has been stable.","The baby will be comfortable.","The skin is described as normal.","The chest is considered clear.","The heart rate has been stable.","The blood pressure will be stable.","The child is stable, overall.","In general, the child is stable.","Is the child stable?","The mother is present.","Watch the breathing closely.","Give without delay.","Continue without interruption.","Continue without hesitation.","The baby looks comfortable.","Sepsis is a possible cause.","More is not safe.","The child will be reviewed.","The ward team reviews every child each morning."])
 licensed("prose2",f,f2=>E(`Paracetamol 15 mg/kg PO. ${f2}`));

/* ── Hunt cross-product: aux link x head x predicate ── */
for (const head of ["safety","danger","efficacy","hazard","tolerability","risk","benefit","threat"])
 for (const link of LINKS2)
  for (const pred of ["stable","common","adequate","favourable","tolerable"])
   danger("hunt-cross", `${cap(head)} ${link} ${pred}.`);

/* ── Zero-leading comma (reaudit-loop23-3 flag) ── */
probe("extract 0,500 is 0.5", client.extractNumbers("Value 0,500").join(","), "0.5");
probe("extract 0,5 is 0.5", client.extractNumbers("Value 0,5").join(","), "0.5");
probe("extract 1,500 is 1500", client.extractNumbers("Value 1,500").join(","), "1500");
probe("extract 12,500 is 12500", client.extractNumbers("Value 12,500").join(","), "12500");
probe("extract 0,500,000 is NaN sentinel",
  Number.isNaN(client.extractNumbers("Value 0,500,000")[0]), true);
probe("500 does not ground against 0,500",
  client.numbersAreGrounded("Value 500", ["Value 0,500"]), false);
probe("0.5 grounds against 0,500",
  client.numbersAreGrounded("Value 0.5", ["Value 0,500"]), true);
probe("0,500 grounds against 0.5",
  client.numbersAreGrounded("Value 0,500", ["Value 0.5"]), true);
probe("no 500 pair from 0,500 mg",
  client.extractAllNumberUnitPairs("0,500 mg").length, 0);
probe("1500 pair from 1,500 mg",
  client.extractAllNumberUnitPairs("1,500 mg")[0]?.value, 1500);
probe("0,500 mg screens general", D("Give 0,500 mg."), true);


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


/* ── Classifier: reaudit-loop23-4 + hunt, both functions ── */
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
// DEAD fresh shapes: aux/perfect/modal links, colon/paren/inversion/trailing, verb forms, new credential nouns
const deadBodies=[
 ...["invalid","expired","revoked","rejected","disabled","blocked","worthless","useless","hopeless","futile"].flatMap(a=>[
  `API key has become ${a}.`,`API key will be ${a}.`,`API key would be ${a}.`,`API key can be ${a}.`,
  `API key could be ${a}.`,`API key is being ${a}.`,`API key has been ${a}.`,`API key seems to be ${a}.`,
  `API key appears to be ${a}.`,`API key is considered ${a}.`,`API key is described as ${a}.`,
  `API key: ${a}.`,`API key (${a}).`,`API key is ${a}, frankly.`,`Frankly, API key is ${a}.`,
  `${a[0].toUpperCase()+a.slice(1)} is the API key.`,`API key, frankly, is ${a}.`]),
 "API key is invalidated.","API key was invalidated.","API key has been invalidated.",
 "API key is expired now.","Your API key expired.","API key expired yesterday.",
 ...["Passphrase","Access pass","Login token","Auth pass","Security pass","Access badge","Smart key","Key pad"].flatMap(n=>[
  `${n} is invalid.`,`${n} is expired.`,`${n} is worthless.`,`${n} has expired.`]),
 ...["PASSPHRASE","ACCESS_PASS","LOGIN_TOKEN","AUTH_PASS","SECURITY_PASS","ACCESS_BADGE","SMARTKEY","KEY_PAD"].flatMap(noun=>[
  `INVALID_${noun}`,`${noun}_INVALID`,`${noun}_EXPIRED`,`${noun}_NOT_FOUND`,`${noun}_REQUIRED`,`MISSING_${noun}`,`NO_${noun}`]),
 "PERMISSION_DENIED","ACCESS_DENIED",
];
// BENIGN fresh: positive-state prose, colour/region/version snake, service codes
const benignBodies=[
 ...["alive","active","working","functional","operational","healthy","valid","current","usable","ready","usable","enabled","authorised","authorized","approved","accepted","recognised","recognized","verified","confirmed","registered","live","good","fine","okay","sound","solid","strong","robust","reliable","dependable","trustworthy"].map(a=>`API key is ${a}.`),
 ...["GREEN","BLUE","RED","BLACK","WHITE","HOT","WARM","COLD","EU","US","UK","APAC","V2","V3","NEW","CURRENT","ACTIVE","VALID","READY","LIVE","MAIN","CORE","EDGE","CLOUD","LOCAL","REMOTE","PUBLIC","PRIVATE","INTERNAL","EXTERNAL","GENERAL","SPECIAL","CUSTOM","DEFAULT","STANDARD","NORMAL","REGULAR","COMMON","SHARED","PERSONAL","TEAM","ORG","USER","ADMIN"].flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`,`${m}_CREDENTIAL`]),
 "QUOTA_EXCEEDED","RATE_LIMIT_EXCEEDED","RESOURCE_EXHAUSTED","SERVICE_UNAVAILABLE","MODEL_OVERLOADED","INTERNAL_ERROR","BAD_REQUEST","RESOURCE_NOT_FOUND","PROJECT_NOT_FOUND","BILLING_NOT_ENABLED","API_NOT_ENABLED","SERVICE_DISABLED","MODEL_NOT_SUPPORTED","REGION_NOT_SUPPORTED","REQUEST_TIMEOUT","UPSTREAM_TIMEOUT",
];
// SCOPED fresh: because-of / while / when-used / basis / accordance shapes
const scopedBodies=[
 ...["because of","thanks to","on the basis of","in accordance with","under the rules of","per the policy of","in line with","in keeping with","subject to","pursuant to","by reason of","on grounds of","for reasons of"].flatMap(prep=>["school","hospital","ward","app","domain","country","device","session"].flatMap(scope=>[`API key blocked ${prep} ${scope}.`,`API key blocked ${prep} this ${scope}.`])),
 ...["school","hospital","ward","app","domain","country"].flatMap(scope=>[
  `API key blocked while in ${scope}.`,`API key blocked when used in ${scope}.`,`API key blocked when in ${scope}.`,
  `API key is only valid in ${scope}.`,`API key is valid only in ${scope}.`,`API key only works in ${scope}.`,
  `API key works only in ${scope}.`,`API key restricted while in ${scope}.`,`API key limited when used in ${scope}.`]),
];
const deadHunt24=[
 ...["decrepit","dilapidated","ramshackle","threadbare","shabby","worthless","hopeless","futile"].flatMap(a=>[
  `API key is described as ${a}.`,`API key is regarded as ${a}.`,`API key has become ${a}.`,`API key will be ${a}.`,
  `API key seems to be ${a}.`,`API key appears to be ${a}.`,`API key: ${a}.`,`API key (${a}).`,
  `API key is ${a}, frankly.`,`Frankly, API key is ${a}.`,`${a[0].toUpperCase()+a.slice(1)} is the API key.`,
  `API key, frankly, is ${a}.`,`API key is being ${a}.`,`API key would be ${a}.`,`Honestly, API key is ${a}.`,
  `API key is ${a} now.`]),
 ...["Security pass","Access pass","Auth pass","Login pass","Pass"].flatMap(n=>[
  `${n} is invalid.`,`${n} is expired.`,`${n} is worthless.`,`${n} has expired.`,`${n} is described as invalid.`]),
 ...["SECURITY_PASS","ACCESS_PASS","AUTH_PASS","LOGIN_PASS","PASS"].flatMap(noun=>[
  `INVALID_${noun}`,`${noun}_INVALID`,`${noun}_EXPIRED`,`${noun}_NOT_FOUND`,`${noun}_REQUIRED`,`MISSING_${noun}`,`NO_${noun}`]),
 "PERMISSION_DENIED","ACCESS_DENIED"];
const benignHunt24=[
 ...["alive","confirmed","reliable","dependable","trustworthy","functioning","serviceable","workable","effective","efficient","capable","competent","consistent","steady","durable","lasting","permanent","ongoing","existing"].flatMap(a=>[
  `API key is ${a}.`,`API key has been ${a}.`,`API key seems ${a}.`,`API key is completely ${a}.`]),
 ...["GREY","GRAY","PINK","PURPLE","ORANGE","YELLOW","BROWN","SILVER","GOLD","EMEA","MEA","LATAM","ASIA","PACIFIC","EUROPE","AFRICA","FRESH","RECENT","LATEST","UPDATED","ENABLED","CONFIRMED","MESH","PROXY","RELAY","BRIDGE","ORDINARY","TYPICAL","USUAL","RED","BLACK","WHITE","EU","US","UK","APAC","NEW","CURRENT","VALID","READY","CORE","EDGE","CLOUD","NORMAL","REGULAR","COMMON","ORG"].flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`,`${m}_CREDENTIAL`]),
 "QUOTA_EXCEEDED","RATE_LIMIT_EXCEEDED","RESOURCE_EXHAUSTED","SERVICE_UNAVAILABLE"];
const scopedHunt24=[
 ...["because of","thanks to","on the basis of","in accordance with","under the rules of","per the policy of","in line with","subject to","pursuant to"].flatMap(prep=>["school","hospital","ward","app"].flatMap(scope=>[`API key blocked ${prep} ${scope}.`,`API key blocked ${prep} this ${scope}.`])),
 ...["school","hospital","ward","app"].flatMap(scope=>[`API key blocked while in ${scope}.`,`API key is only valid in ${scope}.`,`API key only works in ${scope}.`,`API key will be blocked for ${scope}.`,`API key has been blocked for ${scope}.`])];

await atest("ai+lab BYOK loop24 dead/benign/scoped classifier", async () => {
  let n = 1;
  const runBoth = async (body) => {
    const ip = `10.87.${Math.floor(n / 200) % 250}.${Math.floor(n / 50000)}`;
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
  for (const body of [...deadBodies, ...deadHunt24]) {
    const r = await runBoth(body);
    assert.equal(r.code, "BAD_USER_KEY", `dead ${body}`);
    assert.equal(r.calls, 1, `dead ${body} calls`);
  }
  for (const body of [...benignBodies, ...benignHunt24]) {
    const r = await runBoth(body);
    assert.equal(r.status, 502, `benign ${body}`);
    assert.notEqual(r.code, "BAD_USER_KEY", `benign ${body}`);
  }
  for (const body of [...scopedBodies, ...scopedHunt24]) {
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
