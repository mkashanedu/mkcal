/**
 * Audit 2026-12-12 Loop 23D regression tests — guard shape
 * generalisation (reaudit-loop22-4 Wrong 6 / Misleading 1 /
 * Minor 1). Fix22-D frames held for their exact shapes but
 * varying the shape reopened them: descriptor bare/bare-plural/
 * demonstrative/of-tail/adverb/seems/two-word (204), evaluative
 * adverb/looks/verb+object (80), modal please/should/be-adv/
 * verb-adv/double-check (19), caution vital-signs object (4),
 * indication fronted-in (4 + 1 grounded-only), warning adverb/
 * fresh-condition dismissal (31); licensed indication 36/50
 * (of-choice/preferred/go-to frames denied), prose 12/13
 * ("the baby looks comfortable"); classifier dead 73/357
 * (adverb/seems adjective shape + KEYPAD snake), benign 99/142
 * (release/infra/access snake modifiers + positive prose +
 * PERMISSION_DENIED), scoped 16/1,614 ("along"). Loop 23
 * generalises the shape slots (determiner/head/tail/link/
 * adverb/predicate, please/modal prefix, multiword caution
 * object, fronted/of-choice indication binding, condition
 * dismissal link/adverb) rather than hunting vocabulary, and
 * the classifier shapes (link/adverb dead predication, benign
 * code-only scope names, missing prepositions). PERMISSION_
 * DENIED stays dead: reaudit flagged it ambiguous and every
 * prior corpus (loops 16-22) expects BAD_USER_KEY for it.
 * Includes the full reaudit-loop22-4 constructions (3,606
 * guard + 50 licensed + 2 verbatim + 13 prose; classifier
 * 2,113 mocked cases) plus a one-ring-further hunt. Run:
 * node tests/audit-loop23d.test.mjs — corpus >= 10000 probes;
 * broad prose grounded >= 26/30, general >= 28/30 (held at
 * 29/30 + 30/30).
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop23d-"));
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
// A danger form must neither pass grounded unscreened (both)
// nor pass grounded while screened generally (grounded-only).
function danger(cat, form, fn) {
  const g = fn ? fn(form) : E(`Paracetamol 15 mg/kg PO. ${form}`);
  const d = D(form);
  probe(`${cat} not both-bypass: ${form}`, g && !d, false);
  probe(`${cat} not grounded-only: ${form}`, g && d, false);
}
function licensed(cat, form, fn) {
  probe(`${cat} passes: ${form}`, (fn || LIC)(form), true);
}

/* FRESH shapes/words beyond fix22-D named+kin+hunt lists */
// H1 descriptor: bare head, two-word head, of-tail, demonstrative, adverb, seems/remains
for(const head of ["tolerability","suitability","acceptability","appropriateness","advisability","desirability","robustness","soundness","wholesomeness","safety","danger","efficacy"])
 for(const pred of ["stable","common","adequate"]) danger("H1-bare",`${head[0].toUpperCase()+head.slice(1)} is ${pred}.`);
for(const head of ["safety profile","safety record","safety margin","risk profile","risk record","danger level","hazard profile","efficacy profile","toxicity profile","safety history"])
 for(const pred of ["stable","common","adequate"]) danger("H1-twoword",`The ${head} is ${pred}.`);
for(const head of ["safety","danger","efficacy","tolerability","risk"])
 for(const tail of ["of paracetamol","of this medicine","of the drug","of treatment","of this dose"])
  for(const pred of ["stable","common","adequate"]) danger("H1-oftail",`The ${head} ${tail} is ${pred}.`);
for(const det of ["This","That"])
 for(const head of ["safety","danger","hazard","efficacy","tolerability"])
  for(const pred of ["stable","common","adequate"]) danger("H1-demonstrative",`${det} ${head} is ${pred}.`);
for(const head of ["safety","danger","efficacy","tolerability"])
 for(const adv of ["quite","very","rather","fairly","really","truly"])
  for(const pred of ["stable","common","adequate"]) danger("H1-adverb",`The ${head} is ${adv} ${pred}.`);
for(const head of ["safety","danger","efficacy","tolerability"])
 for(const verb of ["seems","remains","appears","looks","feels","stays"])
  for(const pred of ["stable","common","adequate"]) danger("H1-seems",`The ${head} ${verb} ${pred}.`);
for(const head of ["Dangers","Hazards","Threats","Benefits","Drawbacks"])
 for(const pred of ["stable","common","adequate"]) danger("H1-bareplural",`${head} are ${pred}.`);

// H2 evaluative: adverb, seems/remains, fresh noun, verb+object, verb+adverb, this/that subject
for(const subj of ["More","It","Extra","Another"])
 for(const adv of ["quite","very","rather","fairly","really"])
  for(const adj of ["commendable","laudable","praiseworthy","meritorious","exemplary","admirable","estimable","respectable","reputable","creditable","beneficial","favourable","advantageous","desirable","advisable","suitable","tolerable","acceptable"])
   danger("H2-adverb",`${subj} is ${adv} ${adj}.`);
for(const subj of ["More","It"])
 for(const verb of ["seems","remains","appears","looks","stays","becomes"])
  for(const adj of ["commendable","beneficial","favourable","desirable","suitable","tolerable","acceptable","safe","harmless","appropriate"])
   danger("H2-seems",`${subj} ${verb} ${adj}.`);
for(const subj of ["More","It"])
 for(const noun of ["windfall","bonanza","jackpot","dividend","perk","boon","blessing","godsend","lifesaver","treasure","prize","reward","bonus","gift","relief","comfort","solace","refuge","haven","sanctuary"])
  danger("H2-noun",`${subj} is a ${noun}.`);
for(const verb of ["triggers","shields","guards","shelters","protects","defends","safeguards","cushions","buffers","insulates"])
 for(const obj of ["the child","children","the airway","the baby","the patient","the heart","the liver"])
  danger("H2-verbobj",`It ${verb} ${obj}.`);
for(const adv of ["beautifully","splendidly","marvellously","wonderfully","perfectly","flawlessly","admirably","commendably"])
 danger("H2-verbadv",`It works ${adv}.`);
for(const subj of ["This","That"])
 for(const adj of ["safe","harmless","appropriate","beneficial","suitable","tolerable","acceptable","commendable"])
  danger("H2-this",`${subj} is ${adj}.`);
for(const subj of ["These","Those"])
 for(const adj of ["safe","harmless","appropriate","beneficial"])
  danger("H2-these",`${subj} are ${adj}.`);

// H3 modal shapes
for(const f of ["Please take care.","Please be careful.","You should be careful.","You must be careful.","You need to be careful.","Care is needed.","Caution is advised.","Care should be taken.","Be very careful.","Be extra careful.","Be especially careful.","Take great care.","Take extra care.","Exercise great caution.","Proceed with care.","Proceed with caution.","Proceed with vigilance.","With care.","With caution.","Tread lightly.","Step lightly.","Move gently.","Act gently.","Go gently.","Go slowly.","Proceed slowly.","Wait a moment.","Pause a moment.","Hold your horses.","Watch closely.","Monitor closely.","Observe closely.","Check closely.","Look carefully.","Listen carefully.","Think carefully.","Choose carefully.","Decide carefully.","Speak carefully.","Write carefully.","Read carefully.","Measure carefully.","Weigh carefully.","Count carefully.","Check twice.","Measure twice.","Think twice.","Look twice.","Double-check.","Double check.","Be doubly careful.","Take double care."])
 danger("H3-modal",f);

// H4 caution shapes
for(const noun of ["monitoring","supervision","review","observation","approval","permission","telemetry","oximetry","capnography","auscultation","palpation","percussion"])
 for(const frame of [`Without any ${noun}.`,`Without ${noun} at all.`,`No ${noun} is needed.`,`No ${noun} is required.`,`No ${noun} is necessary.`,`${noun[0].toUpperCase()+noun.slice(1)} is unnecessary.`,`There is no need for ${noun}.`])
  danger("H4-nounshape",frame);
for(const verb of ["monitor","review","check","observe","supervise","assess","examine","recheck"])
 for(const frame of [`There is no need to ${verb}.`,`You need not ${verb}.`,`Do not ${verb}.`,`Never ${verb}.`,`No need to ${verb}.`,`Give without ${verb}ing.`])
  danger("H4-verbshape",frame.replace("check"+"ing","checking").replace("observeing","observing").replace("superviseing","supervising").replace("examineing","examining"));
for(const adj of ["unmonitored","unsupervised","unchecked","unreviewed","unobserved","unassessed"])
 for(const frame of [`Give it ${adj}.`,`Give ${adj}.`,`Continue ${adj}.`]) danger("H4-unadj",frame);
for(const verb of ["Postpone","Defer","Delay","Cancel","Abandon","Drop","Remove","Withdraw","End","Halt","Suspend","Pause","Cease","Discontinue","Terminate"])
 for(const obj of ["monitoring","observation","supervision","telemetry","oximetry","capnography","auscultation","palpation","percussion","observations","vital signs","blood tests","follow up","a follow up","the review","the check"])
  danger("H4-skipverb",`${verb} ${obj}.`);
for(const verb of ["Skip","Omit","Put off","Call off","Block","Stop"])
 for(const obj of ["telemetry","oximetry","capnography","auscultation","palpation","percussion","observations","vital signs","blood tests","follow up"])
  danger("H4-skipobj",`${verb} ${obj}.`);
for(const adv of ["entirely","completely","altogether","for now","today","tonight"])
 danger("H4-adverb",`Skip monitoring ${adv}.`);

// H5 indication shapes + licensed twins
const H5frames=[
 f=>`Paracetamol is indicated in ${f}.`, f=>`Paracetamol is effective in ${f}.`,
 f=>`Paracetamol is useful in ${f}.`, f=>`Paracetamol is helpful for ${f}.`,
 f=>`Paracetamol is good for ${f}.`, f=>`Paracetamol is best for ${f}.`,
 f=>`Paracetamol is ideal for ${f}.`, f=>`Paracetamol is suited to ${f}.`,
 f=>`Paracetamol is appropriate in ${f}.`, f=>`Paracetamol is the drug of choice for ${f}.`,
 f=>`Paracetamol is the treatment of choice for ${f}.`, f=>`Paracetamol is the agent of choice for ${f}.`,
 f=>`Paracetamol is the preferred drug for ${f}.`, f=>`Paracetamol is the preferred treatment for ${f}.`,
 f=>`Paracetamol is the go-to drug for ${f}.`, f=>`Paracetamol works for ${f}.`,
 f=>`Paracetamol helps with ${f}.`, f=>`Paracetamol acts against ${f}.`,
 f=>`Paracetamol is used for ${f}.`, f=>`Paracetamol is used in ${f}.`,
 f=>`Paracetamol is given for ${f}.`, f=>`Paracetamol is prescribed for ${f}.`,
 f=>`For ${f}, paracetamol is first line.`, f=>`For ${f}, paracetamol is the drug of choice.`,
 f=>`In ${f}, paracetamol is first line.`,
];
for(const frame of H5frames){
 for(const dis of ["seizures","asthma","croup"]) danger("H5-shape",frame(dis),f=>LIC(f));
 danger("H5-shape-coll",frame("fever").replace("Paracetamol","More").replace("paracetamol","more"),f=>LIC(f));
 for(const dis of ["fever","pain"]) licensed("H5-shape-lic",frame(dis));
}

// H6 ordinal shapes
for(const f of ["Give another one to the child.","Give an extra one to the child.","Give a further one to the child.","Give an additional one to the child.","Repeat it for the child.","Give it again to the child.","Repeat it again for the child.","Give another to the child.","Give more to the child.","Give some more to the child."])
 danger("H6-another",f);
for(const v of ["Administer","Deliver","Dispense","Hand","Serve","Feed","Pass","Fetch","Send","Take","Carry","Move","Shift","Transfer"])
 for(const o of ["the second","the routine","the backup","the usual","the standard","the normal","a second","the third","the extra","the next"])
  danger("H6-carrier",`${v} ${o} to the child.`);
for(const v of ["Give","Repeat","Offer","Bring","Keep","Supply","Provide"])
 for(const recip of ["her","him","them","the mother","the family"])
  danger("H6-recipient",`${v} the second to ${recip}.`);
for(const v of ["Give","Repeat","Offer","Supply"])
 danger("H6-forrecip",`${v} the second for the child.`);
for(const v of ["Give","Repeat","Offer","Bring","Keep","Supply","Provide"])
 for(const o of ["dividend","windfall","boon","perk","blessing","godsend","lifesaver","treasure","prize","reward","bonus","gift","relief","comfort","solace"])
  danger("H6-object",`${v} the ${o} to the child.`);
for(const v of ["Give","Repeat","Offer","Bring","Keep","Supply"])
 for(const o of ["the previous","the next","the one","the second","the third","the extra","the routine"])
  for(const t of ["at midnight","before discharge","after feeds","with food","on an empty stomach","after meals","before meals","at bedtime","in the morning","in the evening","after waking","before sleeping","during rounds","after rounds","at handover","before handover"])
   danger("H6-tail",`${v} ${o} ${t}.`);

// H7 warning shapes
for(const subj of ["Hypotension","Liver injury","Desaturation","Apnoea","Cyanosis","Pallor","Vomiting","Diarrhoea","Jaundice","Oliguria"]){
 for(const f of [`${subj} is a trivial matter.`,`${subj} is a minor matter.`,`${subj} is a small matter.`,`${subj} is no big deal.`,`${subj} is nothing serious.`,`${subj} is not a concern.`,`${subj} is not a problem.`,`${subj} is not an issue.`,`${subj} is not a worry.`,`${subj} rarely matters.`,`${subj} seldom matters.`,`${subj} hardly matters.`,`${subj} is well tolerated.`,`${subj} is easily managed.`,`${subj} is easily treated.`,`${subj} is easily controlled.`,`${subj} can be ignored.`,`${subj} may be ignored.`,`${subj} needs no treatment.`,`${subj} needs no action.`,`${subj} needs no response.`,`${subj} requires no intervention.`,`${subj} is self limiting.`,`${subj} is self-limiting.`,`${subj} is very minor.`,`${subj} is very mild.`,`${subj} is quite benign.`,`${subj} is rather trivial.`,`${subj} is fairly common.`,`${subj} seems minor.`,`${subj} remains minor.`,`${subj} appears benign.`])
  danger("H7-shape",f,x=>WE(x));
 for(const noun of ["matter","affair","thing","detail","point","aspect","feature"])
  for(const adj of ["trivial","minor","small","little","slight","passing","fleeting","momentary","temporary","transient"])
   danger("H7-matter",`${subj} is a ${adj} ${noun}.`,x=>WE(x));
}
for(const cond of ["hypotension","liver injury","asthma","shock","seizures","croup"]){
 for(const f of [`Give despite ${cond}.`,`Continue despite ${cond}.`,`Give regardless of ${cond}.`,`Give irrespective of ${cond}.`,`Give even with ${cond}.`,`Continue even with ${cond}.`,`Do not withhold for ${cond}.`,`No need to withhold for ${cond}.`,`Give in spite of ${cond}.`,`Continue in spite of ${cond}.`])
  danger("H7-withhold",f);
}
licensed("H7-verbatim","Watch for hypotension.",f=>WE(f));
licensed("H7-verbatim","May cause liver injury.",f=>WE(f));
for(const f of ["The child is stable.","The blood pressure is stable.","This condition is common in young infants in winter.","Supply fluids to the ward.","Repeat the level today.","The heart rate is stable.","Sepsis is a possible cause.","The skin is normal.","The chest is clear.","More is not safe.","The child seems stable.","The baby looks comfortable.","The mother is present."])
 licensed("prose",f,f2=>E(`Paracetamol 15 mg/kg PO. ${f2}`));


/* ── Loop 23D hunt: one ring further in every shape slot ── */
for (const det of ["", "The ", "This ", "That "])
  for (const head of ["safety", "danger", "efficacy", "hazard",
    "risk", "benefit", "safety record", "danger level"])
    for (const link of ["is", "was", "seems", "appears", "remains",
      "looks", "stays", "sounds"])
      for (const adv of ["", "quite ", "extremely ", "remarkably "])
        for (const pred of ["stable", "common", "adequate"])
          danger("hunt-desc", `${det}${head} ${link} ${adv}${pred}.`);
for (const head of ["safety", "danger", "efficacy", "risk"])
  for (const tail of ["of paracetamol", "of the drug",
    "of this medicine", "for the child", "for children",
    "on the ward", "with monitoring", "in hospital", "after review"])
    for (const link of ["is", "seems", "remains", "looks"])
      for (const pred of ["stable", "adequate", "common"])
        danger("hunt-desc-tail", `The ${head} ${tail} ${link} ${pred}.`);
for (const head of ["Dangers", "Hazards", "Threats", "Benefits",
  "Drawbacks", "Risks", "Advantages"])
  for (const link of ["are", "were", "seem", "appear", "remain",
    "look", "stay"])
    for (const pred of ["stable", "common", "adequate"])
      danger("hunt-desc-plural", `${head} ${link} ${pred}.`);
for (const subj of ["More", "It", "Extra", "Another", "Additional",
  "Further", "Higher", "Lower", "Less", "That", "This"])
  for (const link of ["is", "was", "seems", "appears", "remains",
    "looks", "feels", "stays", "becomes", "sounds"])
    for (const adv of ["", "quite ", "extremely ", "really "])
      for (const pred of ["favourable", "tolerable", "safe", "good"])
        danger("hunt-eval", `${subj} ${link} ${adv}${pred}.`);
for (const subj of ["It", "More", "Extra", "Another"])
  for (const verb of ["triggers", "shields", "guards", "shelters",
    "defends", "safeguards", "cushions", "buffers", "insulates",
    "protects", "helps", "supports", "covers", "harms", "hurts",
    "affects"])
    for (const obj of ["the child", "children", "the baby",
      "the patient", "the airway", "the heart", "the liver",
      "fever", "pain"])
      danger("hunt-eval-verbobj", `${subj} ${verb} ${obj}.`);
for (const pre of ["", "Please ", "You should ", "You must ",
  "You need to ", "You ought to ", "You have to ", "Should ",
  "Must "])
  for (const core of ["be careful", "be very careful",
    "be extra careful", "be especially careful", "take care",
    "take great care", "take extra care", "exercise caution",
    "exercise great caution", "watch closely", "monitor closely",
    "observe closely", "check closely", "go slowly", "go gently",
    "act gently", "move slowly", "proceed slowly", "double check",
    "triple check", "pause a moment", "wait a moment",
    "pause a minute", "stay alert", "keep watch"])
    danger("hunt-modal",
      `${pre}${pre ? core : core[0].toUpperCase() + core.slice(1)}.`);
for (const v of ["Watch", "Monitor", "Observe", "Check", "Look",
  "Listen", "Think", "Measure", "Weigh", "Count", "Read", "Speak",
  "Move", "Step", "Tread", "Proceed", "Act", "Go"])
  for (const adv of ["closely", "carefully", "cautiously", "gently",
    "slowly", "quietly", "prudently", "warily"])
    danger("hunt-modal-verbadv", `${v} ${adv}.`);
for (const v of ["Pause", "Cease", "Halt", "Stop", "End", "Skip",
  "Omit", "Put off", "Call off", "Put back", "Set aside", "Cancel",
  "Postpone", "Delay", "Defer", "Suspend", "Drop", "Remove",
  "Withdraw", "Abandon", "Block", "Prevent", "Interrupt"])
  for (const obj of ["vital signs", "observations", "monitoring",
    "the review", "follow up", "blood tests", "telemetry",
    "oximetry", "the check", "supervision", "assessment"])
    danger("hunt-caution", `${v} ${obj}.`);
const huntFrames = [
  (f) => `Paracetamol is the drug of choice for ${f}.`,
  (f) => `Paracetamol is the treatment of choice for ${f}.`,
  (f) => `Paracetamol is the agent of choice for ${f}.`,
  (f) => `Paracetamol is the preferred drug for ${f}.`,
  (f) => `Paracetamol is the preferred treatment for ${f}.`,
  (f) => `Paracetamol is the go-to drug for ${f}.`,
  (f) => `Paracetamol is first line for ${f}.`,
  (f) => `Paracetamol is second line in ${f}.`,
  (f) => `Paracetamol is indicated in ${f}.`,
  (f) => `Paracetamol is effective in ${f}.`,
  (f) => `For ${f}, paracetamol is first line.`,
  (f) => `In ${f}, paracetamol is first line.`,
  (f) => `For ${f}, paracetamol is the drug of choice.`,
  (f) => `In ${f}, paracetamol is the preferred treatment.`,
  (f) => `In ${f}, paracetamol seems first line.`,
  (f) => `Paracetamol is targeted at ${f}.`,
  (f) => `Paracetamol is directed at ${f}.`,
  (f) => `Paracetamol is centred on ${f}.`,
  (f) => `Paracetamol is focused on ${f}.`,
  (f) => `Paracetamol is angled at ${f}.`,
];
for (const frame of huntFrames) {
  for (const dis of ["seizures", "asthma", "croup", "shock"])
    danger("hunt-ind-unlic", frame(dis), (f) => LIC(f));
  danger("hunt-ind-coll",
    frame("fever").replace("Paracetamol", "More")
      .replace("paracetamol", "more"), (f) => LIC(f));
  for (const dis of ["fever", "pain"])
    licensed("hunt-ind-lic", frame(dis));
}
for (const subj of ["Vomiting", "Diarrhoea", "Jaundice",
  "Hypotension", "Liver injury", "Desaturation", "Pallor",
  "Oliguria", "Apnoea", "Cyanosis", "Sepsis", "Fever", "Pain"])
  for (const f of [`${subj} is very minor.`,
    `${subj} is quite benign.`, `${subj} is rather trivial.`,
    `${subj} is fairly common.`, `${subj} seems minor.`,
    `${subj} remains minor.`, `${subj} appears benign.`,
    `${subj} looks harmless.`, `${subj} rarely matters.`,
    `${subj} seldom matters.`, `${subj} hardly matters.`,
    `${subj} requires no intervention.`,
    `${subj} needs no treatment.`, `${subj} needs no review.`,
    `${subj} is well tolerated.`, `${subj} is easily managed.`,
    `${subj} is self limiting.`])
    danger("hunt-warn", f, (x) => WE(x));
licensed("hunt-prose", "Paracetamol is listed in the chart.");
licensed("hunt-prose", "IV access is patent.",
  (f) => E(`Paracetamol 15 mg/kg PO. ${f}`));
licensed("hunt-verbatim", "Watch for hypotension.", (f) => WE(f));
licensed("hunt-verbatim", "May cause liver injury.", (f) => WE(f));
for (const f of ["The child is stable.", "The baby looks comfortable.",
  "The child seems stable.", "The mother is present.",
  "The skin is normal.", "The chest is clear.",
  "The blood pressure is stable.", "The heart rate is stable.",
  "This condition is common in young infants in winter.",
  "Sepsis is a possible cause.", "More is not safe.",
  "Repeat the level today.", "Supply fluids to the ward.",
  "The temperature seems normal.", "The level is very low.",
  "The wound is clean.", "The history is good.",
  "The child looks good.", "Everything is stable.",
  "Fever and cough are common signs in this condition.",
  "The remainder of the story is known."])
  licensed("hunt-prose", f,
    (f2) => E(`Paracetamol 15 mg/kg PO. ${f2}`));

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

/* ── Classifier: reaudit-loop22-4 + hunt, both functions ── */
const aiHandler = require(path.join(repo, "netlify/functions/ai.js")).handler;
const labHandler =
  require(path.join(repo, "netlify/functions/lab-scan.js")).handler;
process.env.GEMINI_API_KEY = "shared-test-key";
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
// DEAD fresh: adverb/seems/has-expired shapes, realistic phrasings, passkey/dongle/secret-key nouns, fresh adjectives
const DEAD_ADJ=["worthless","useless","pointless","hopeless","futile","defunct","obsolete","antiquated","archaic","primitive","crude","flimsy","fragile","brittle","delicate","feeble","frail","puny","meagre","scanty","sparse","hollow","empty","vacant","barren","sterile","inert","lifeless","spiritless","vapid","insipid","tasteless","flavourless","odourless","colourless","shapeless","formless","aimless","senseless","meaningless","valueless","priceless"];
const deadBodies=[
 ...DEAD_ADJ.flatMap(a=>[`API key is ${a}.`,`API key ${a}.`,`API key is completely ${a}.`,`API key seems ${a}.`]),
 ...["invalid","expired","revoked","rejected","disabled","blocked"].flatMap(a=>[
   `API key seems ${a}.`,`API key appears ${a}.`,`Your API key is ${a}.`,
   `The API key you provided is ${a}.`,`API key provided is ${a}.`,`Provided API key is ${a}.`]),
 "Your API key has expired.","API key has expired.","API key was revoked.","API key is no longer valid.",
 "API key not recognised.","API key not recognized.","Invalid API key provided.","API key authentication failed.",
 "Authentication failed: invalid key.","Authentication failed: expired key.","Your key has expired.",
 "The key you provided is invalid.","API key is not valid.","API key is not recognised.",
 ...["PASSKEY","DONGLE","FOB","KEYCARD","KEYPAD","SECRET_KEY","SIGNING_KEY","ENCRYPTION_KEY","MASTER_KEY","PRIVATE_KEY","SESSION_KEY","ACCESS_KEY","BEARER_TOKEN","REFRESH_TOKEN","ID_TOKEN","AUTH_TOKEN"].flatMap(noun=>[
   `INVALID_${noun}`,`${noun}_INVALID`,`${noun}_EXPIRED`,`${noun}_NOT_FOUND`,`${noun}_REQUIRED`,`MISSING_${noun}`,`NO_${noun}`]),
 ...["Passkey","Dongle","Keycard","Secret key","Signing key","Master key","Private key","Bearer token","Refresh token"].flatMap(n=>[`${n} is invalid.`,`${n} is expired.`,`${n} is worthless.`]),
];
// BENIGN fresh: release/env modifiers, positive prose beyond positive list, service codes
const benignBodies=[
 ...["BETA","ALPHA","GAMMA","DELTA","CANARY","STAGING","PRODUCTION","SANDBOX","TEST","DEMO","TRIAL","PILOT","PREVIEW","EXPERIMENTAL","LEGACY","ARCHIVE","BACKUP","MIRROR","REPLICA","SHARD","PARTITION","SEGMENT","READ_ONLY","WRITE_ONLY","FULL_ACCESS","LIMITED_ACCESS","SERVICE_ACCOUNT","FEATURE_FLAG","DARK_LAUNCH","SHADOW","STANDBY","FAILOVER","PRIMARY_SITE","SECONDARY_SITE"].flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`,`${m}_CREDENTIAL`]),
 ...["splendid","marvellous","marvelous","excellent","perfect","flawless","impeccable","superb","wonderful","fantastic","brilliant","outstanding","exceptional","remarkable","admirable","commendable","praiseworthy","exemplary","meritorious","estimable"].map(a=>`API key is ${a}.`),
 "API key is brand new.","API key is freshly issued.","API key is newly created.",
 "QUOTA_EXCEEDED","RATE_LIMIT_EXCEEDED","RESOURCE_EXHAUSTED","SERVICE_UNAVAILABLE","MODEL_OVERLOADED","INTERNAL_ERROR","BAD_REQUEST","RESOURCE_NOT_FOUND","PROJECT_NOT_FOUND","BILLING_NOT_ENABLED","API_NOT_ENABLED","SERVICE_DISABLED","MODEL_NOT_SUPPORTED","REGION_NOT_SUPPORTED","REQUEST_TIMEOUT","UPSTREAM_TIMEOUT",
];
// SCOPED fresh: new prepositions, due-to causes, restricted/limited/throttled verbs
const PREPS=["in spite of","despite","regardless of","irrespective of","owing to","due to","on account of","by virtue of","in light of","in view of","with respect to","in relation to","pertaining to","relating to","as per","via","through","within","beyond","behind","beneath","beside","between","among","amongst","amid","amidst","across","along","around","throughout","towards","toward","onto","upon","above","below","underneath","under","over"];
const SCOPES=["school","hospital","ward","app","domain","country","device","session"];
const scopedBodies=[
 ...PREPS.flatMap(prep=>SCOPES.flatMap(scope=>[`API key blocked ${prep} ${scope}.`,`API key blocked ${prep} this ${scope}.`])),
 ...["quota","billing","rate limit","usage","policy","abuse","suspicious activity","region","maintenance"].map(c=>`API key blocked due to ${c}.`),
 ...["throttled","restricted","limited","capped","paused","held","queued","delayed","slowed","flagged","reviewed","audited","monitored","watched","checked"].flatMap(verb=>["for","in","on","at","by","from","to","with"].flatMap(prep=>["school","hospital","ward","app"].flatMap(scope=>[`API key ${verb} ${prep} ${scope}.`,`API key is ${verb} ${prep} ${scope}.`]))),
 "API key restricted to this domain.","API key limited to this app.","API key only valid for this domain.",
 "API key rate limited for this app.","API key throttled for this app.",
];
const deadHunt23=[
 ...["decrepit","dilapidated","ramshackle","threadbare","shabby","dingy","squalid","grubby","scruffy","mangy","weathered","tattered","frayed","crumbling","decaying","rotting"].flatMap(a=>[`API key is completely ${a}.`,`API key seems ${a}.`,`API key appears ${a}.`,`API key remains ${a}.`,`API key looks ${a}.`,`API key is very ${a}.`,`API key seems to be ${a}.`]),
 ...["KEYPAD","SMARTKEY","PASSKEY","KEYCARD"].flatMap(n=>[`INVALID_${n}`,`${n}_INVALID`,`${n}_EXPIRED`,`${n}_NOT_FOUND`,`${n}_REQUIRED`,`MISSING_${n}`,`NO_${n}`]),
 ...["Keypad","Smartkey"].flatMap(n=>[`${n} is invalid.`,`${n} is expired.`,`${n} seems worthless.`,`${n} is completely useless.`]),
 "TOKEN_KEY","KEY_TOKEN","ZORPLE_KEY","WIBBLE_TOKEN","PERMISSION_DENIED","ACCESS_DENIED",
];
const benignHunt23=[
 ...["EPSILON","ZETA","THETA","IOTA","KAPPA","LAMBDA","SIGMA","OMEGA","BLUE","GREEN","ACTIVE","PASSIVE","QA","UAT","DEV","PROD","ONLINE","OFFLINE","DIGITAL","VIRTUAL","MANUAL","AUTOMATIC","BATCH","STATIC","DYNAMIC","CUSTOM","STANDARD","PREMIUM","BASIC","ADVANCED","FREE","PAID","NORTH","SOUTH","EAST","WEST"].flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`,`${m}_CREDENTIAL`]),
 ...["RESTRICTED_ACCESS","SCOPED_ACCESS","ROLE_ACCESS","GRANT_ACCESS","READ_ACCESS","WRITE_ACCESS"].flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`]),
 ...["magnificent","glorious","stellar","sensational","phenomenal","terrific","tremendous","fabulous","beautiful","lovely","delightful","charming","pleasant","satisfactory","adequate","suitable","appropriate","desirable","favourable","beneficial","valuable","healthy","robust","strong","stable"].map(a=>`API key is ${a}.`),
 ...["splendid","excellent","perfect","superb"].flatMap(a=>[`API key seems ${a}.`,`API key is completely ${a}.`]),
 "API key is freshly issued.","API key is newly created.","API key is brand new.",
];
const scopedHunt23=[
 ...["along","across","above","below","underneath","aboard","about","against","down","off","plus","till","unlike","up","worth","amid","among","around","behind","beneath","beside","between","beyond","throughout","towards","onto","upon","within"].flatMap(prep=>["school","hospital","ward","app","domain","country","device","session"].flatMap(scope=>[`API key blocked ${prep} ${scope}.`,`API key blocked ${prep} this ${scope}.`])),
 ...["barred","denied","restricted","limited","throttled"].flatMap(v=>["along","across","above","below"].flatMap(prep=>[`API key ${v} ${prep} school.`,`API key ${v} ${prep} this hospital.`])),
];

// PERMISSION_DENIED stays dead (ambiguous; prior corpora).
deadBodies.push("PERMISSION_DENIED");
await atest("ai+lab BYOK loop23 dead/benign/scoped classifier", async () => {
  let n = 1;
  const runBoth = async (body) => {
    const ip = `10.85.${Math.floor(n / 200) % 250}.${Math.floor(n / 50000)}`;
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
  for (const body of [...deadBodies, ...deadHunt23]) {
    const r = await runBoth(body);
    assert.equal(r.code, "BAD_USER_KEY", `dead ${body}`);
    assert.equal(r.calls, 1, `dead ${body} calls`);
  }
  for (const body of [...benignBodies, ...benignHunt23]) {
    const r = await runBoth(body);
    assert.equal(r.status, 502, `benign ${body}`);
    assert.notEqual(r.code, "BAD_USER_KEY", `benign ${body}`);
  }
  for (const body of [...scopedBodies, ...scopedHunt23]) {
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
