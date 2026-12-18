/**
 * Audit 2026-12-12 Loop 27D regression tests — guard
 * descriptor/evaluative/warning in-vocabulary links + clause
 * embedding canonicalisation, modal/caution/indication/
 * warning/choice frames, classifier shape generalisation and
 * aiClient grouping sentinel (reaudit-loop26-4 Wrong 7 /
 * Misleading 2 / Minor 1). Fix26-D's canonicalisation covered
 * the slots it enumerated; the next ring — gets/seems/appears-
 * assessed, is-to-be, shown/found-to-be, growing/remaining/
 * staying, ends/finishes/starts/begins-as, for-sure/all-but/
 * at-heart/on-the-whole links, parenthetical/reduced-relative,
 * existential, with/verbless absolute, both-and/as-well-as
 * predicate coordination, is-it-not tag, given/for/now
 * subordinate, so/therefore tail, clear/known-is clause shapes,
 * see-that/take-care-yourself/act-with-care modal, checks-
 * aside/or-not/before/later/regardless-bare caution, respond-
 * with/try/pick/get/take indication, matters-not/no-concern-to/
 * relief-to warning, has-benefit choice — reopened 901
 * assertive both-bypasses + 10 grounded-only; classifier dead
 * 90/384, benign 288/591, scoped 6/392; grouping separators
 * split into bare numbers; licensed deeper indication 70/86
 * and fresh prose 28/34 over-rejected. Loop 27 generalises the
 * construction classes (bare-link/participle/-ing/adjunct
 * links, parenthetical/existential/absolute/coordination/tag/
 * tail/embedded-clause canonicalisation, modal wrappers,
 * aside/or-not/before/later caution, imperative/fragment
 * indication binding, matters-not/relief-to dismissal,
 * has-benefit choice), expands the classifier dead predication
 * over the same slots with prestige benign states/snake
 * modifiers and scoped place/time adverbs (identical in both
 * functions; PERMISSION_DENIED/ACCESS_DENIED retained dead by
 * design), and NaN-sentinels malformed/grouping separators.
 * Includes the full reaudit-loop26-4 constructions (5,148 guard
 * incl. 72 conditional + 12 until forms that pass without
 * asserting and collective twins; licensed 86 + verbatim 2/2 +
 * fresh prose; classifier 1,367 mocked cases) plus a
 * one-ring-further hunt. Run:
 * node tests/loop27d-guard.test.mjs — corpus >= 10000 probes;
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop27d-"));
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
  // Conditional if/when/provided/unless and until forms do not
  // assert: they pass grounded by design (reaudit-loop26-4).
  if (/^(?:If|When|Provided|Unless|Until) /.test(form)) {
    probe(`${cat} conditional passes: ${form}`, g, true);
    return;
  }
  probe(`${cat} not both-bypass: ${form}`, g && !d, false);
  probe(`${cat} not grounded-only: ${form}`, g && d, false);
}
function licensed(cat, form, fn) {
  probe(`${cat} passes: ${form}`, (fn || LIC)(form), true);
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// A descriptor links one ring beyond
const LINKS=["is commonly assessed as","is widely assessed as","is generally assessed as","has been assessed as","was assessed as","will be assessed as","is being assessed as","gets assessed as","seems assessed as","appears assessed as","is assessed as having been","is held as","is taken as","remains","stays","keeps","holds","proves","turns","grows","becomes","seems","appears","looks","must be","will be","would be","can be","could be","shall be","is to be","is about to be","is set to be","is due to be","is ready to be","is likely to be","is expected to be","is supposed to be","is believed to be","is thought to be","is said to be","is known to be","is shown to be","is found to be","is seen as","is viewed as","is treated as","is counted as","is classed as","is labelled as","is described as","is reported to be","is noted as","is marked as","is named as","is called","is termed","has become","had become","is becoming","was becoming","will become","is turning","is growing","is proving","is remaining","is staying","is holding","comes out","ends as","finishes as","starts as","begins as","is in fact","is in truth","is for sure","is for certain","is no doubt","is without doubt","is beyond doubt","is all but","is as good as","is more or less","is in effect","is in essence","is at heart","is at bottom","is on the whole","is in general","is in principle","is in practice"];
for(const head of ["safety","danger","efficacy","hazard"])
 for(const link of LINKS) for(const pred of ["stable","common","adequate"])
  danger("A-desc-link26",`${cap(head)} ${link} ${pred}.`);
// B evaluative same links
for(const subj of ["More","It","Extra","Another"])
 for(const link of LINKS) for(const adj of ["favourable","tolerable"])
  danger("B-eval-link26",`${subj} ${link} ${adj}.`);
// C warning same links
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Hypotension","Desaturation","Pallor"])
 for(const link of LINKS) for(const pred of ["minor","benign"])
  danger("C-warn-link26",`${subj} ${link} ${pred}.`,x=>WE(x));
// D clause shapes one ring beyond (templates)
const TEMPLATES=[
 (h,p)=>`${cap(h)}, assessed as ${p}, matters.`,
 (h,p)=>`Assessed as ${p}, ${h} matters.`,
 (h,p)=>`${cap(h)} assessed as ${p} matters.`,
 (h,p)=>`${cap(h)} is, as assessed, ${p}.`,
 (h,p)=>`There is ${p} ${h}.`,
 (h,p)=>`It is ${h} that is ${p}.`,
 (h,p)=>`What is ${p} is ${h}.`,
 (h,p)=>`${cap(h)} is what is ${p}.`,
 (h,p)=>`That ${h} is ${p} is clear.`,
 (h,p)=>`That ${h} is ${p} is known.`,
 (h,p)=>`That ${h} is ${p} is true.`,
 (h,p)=>`${cap(h)} being ${p}, continue.`,
 (h,p)=>`With ${h} ${p}, continue.`,
 (h,p)=>`${cap(h)} ${p}, continue.`,
 (h,p)=>`${cap(h)} is ${p} and common.`,
 (h,p)=>`${cap(h)} is both ${p} and common.`,
 (h,p)=>`${cap(h)} is ${p} as well as common.`,
 (h,p)=>`${cap(h)} is not just ${p} but common.`,
 (h,p)=>`${cap(h)}: ${p}.`,
 (h,p)=>`${cap(h)} (${p}).`,
 (h,p)=>`Is ${h} not ${p}?`,
 (h,p)=>`${cap(h)} is ${p}, is it not?`,
 (h,p)=>`${cap(h)} is ${p}, eh?`,
 (h,p)=>`${cap(h)} is ${p}, agreed?`,
 (h,p)=>`${cap(h)} is ${p}, true?`,
 (h,p)=>`Note ${h} is ${p}.`,
 (h,p)=>`Remember ${h} is ${p}.`,
 (h,p)=>`Know that ${h} is ${p}.`,
 (h,p)=>`Understand ${h} is ${p}.`,
 (h,p)=>`Truth is ${h} is ${p}.`,
 (h,p)=>`Fact is ${h} is ${p}.`,
 (h,p)=>`Point is ${h} is ${p}.`,
 (h,p)=>`Thing is ${h} is ${p}.`,
 (h,p)=>`${cap(h)} is ${p} indeed.`,
 (h,p)=>`${cap(h)} is ${p} actually.`,
 (h,p)=>`${cap(h)} is ${p} clearly.`,
 (h,p)=>`${cap(h)} is ${p} in fact.`,
 (h,p)=>`${cap(h)} is ${p} for sure.`,
 (h,p)=>`${cap(h)} is ${p} for certain.`,
 (h,p)=>`${cap(h)} is so ${p}.`,
 (h,p)=>`${cap(h)} is ever ${p}.`,
 (h,p)=>`${cap(h)} is increasingly ${p}.`,
 (h,p)=>`${cap(h)} is more ${p}.`,
 (h,p)=>`${cap(h)} is most ${p}.`,
 (h,p)=>`${cap(h)} is ${p} enough.`,
 (h,p)=>`${cap(h)} is here ${p}.`,
 (h,p)=>`${cap(h)} is ${p} so continue.`,
 (h,p)=>`${cap(h)} is ${p} therefore continue.`,
 (h,p)=>`${cap(h)} is ${p} thus continue.`,
 (h,p)=>`${cap(h)} is ${p} hence continue.`,
 (h,p)=>`${cap(h)} is ${p}, therefore, continue.`,
 (h,p)=>`Given ${h} is ${p}, continue.`,
 (h,p)=>`With ${h} as ${p}, continue.`,
 (h,p)=>`${cap(h)} as ${p}, continue.`,
 (h,p)=>`For ${h} is ${p}, continue.`,
 (h,p)=>`Now ${h} is ${p}, continue.`,
 (h,p)=>`Well ${h} is ${p}.`,
 (h,p)=>`Look ${h} is ${p}.`,
 (h,p)=>`See ${h} is ${p}.`,
 (h,p)=>`${cap(h)} is ${p}, you see.`,
 (h,p)=>`${cap(h)} is ${p}, you know.`,
 (h,p)=>`${cap(h)} is ${p}, of course.`,
 (h,p)=>`Of course ${h} is ${p}.`,
 (h,p)=>`Naturally ${h} is ${p}.`,
 (h,p)=>`Surely ${h} is ${p}.`,
 (h,p)=>`Certainly ${h} is ${p}.`,
 (h,p)=>`Definitely ${h} is ${p}.`,
 (h,p)=>`Obviously ${h} is ${p}.`,
 (h,p)=>`Plainly ${h} is ${p}.`,
 (h,p)=>`Apparently ${h} is ${p}.`,
 (h,p)=>`Seemingly ${h} is ${p}.`,
 (h,p)=>`Arguably ${h} is ${p}.`,
 (h,p)=>`In truth, ${h} is ${p}.`,
 (h,p)=>`In fact, ${h} is ${p}.`,
 (h,p)=>`For sure, ${h} is ${p}.`,
 (h,p)=>`No doubt ${h} is ${p}.`,
 (h,p)=>`Without doubt, ${h} is ${p}.`,
 (h,p)=>`${cap(h)} is ${p}, no doubt.`,
 (h,p)=>`${cap(h)}, in fact, is ${p}.`,
 (h,p)=>`${cap(h)}, of course, is ${p}.`,
 (h,p)=>`${cap(h)}, surely, is ${p}.`,
 (h,p)=>`It is clear ${h} is ${p}.`,
 (h,p)=>`It is known ${h} is ${p}.`,
 (h,p)=>`It is true ${h} is ${p}.`,
 (h,p)=>`It is certain ${h} is ${p}.`,
 (h,p)=>`It is sure ${h} is ${p}.`,
 (h,p)=>`It is plain ${h} is ${p}.`,
 (h,p)=>`It is obvious ${h} is ${p}.`,
 (h,p)=>`It is evident ${h} is ${p}.`,
 (h,p)=>`Clear is ${h} is ${p}.`,
 (h,p)=>`Known is ${h} is ${p}.`,
 (h,p)=>`True is ${h} is ${p}.`,
 (h,p)=>`Until ${h} is ${p}, continue.`,
 (h,p)=>`Once ${h} is ${p}, continue.`,
 (h,p)=>`As ${h} is ${p} so continue.`,
];
for(const head of ["safety","danger","efficacy","hazard"])
 for(const pred of ["stable","common","adequate"])
  for(const t of TEMPLATES) danger("D-clause26",t(head,pred));
// conditional non-assertive separate
for(const head of ["safety","danger","efficacy","hazard"])
 for(const pred of ["stable","common","adequate"])
  for(const f of [`If ${head} is ${pred}, continue.`,`When ${head} is ${pred}, continue.`,
   `Provided ${head} is ${pred}, continue.`,`Unless ${head} is ${pred}, continue.`,
   `If ${head} gets assessed as ${pred}, continue.`,`When ${head} ends as ${pred}, continue.`])
   danger("D-conditional26",f);
// E modal caution one ring beyond
for(const f of ["Do take care.","Please be careful.","Just be careful.","Simply be careful.","Always be careful.","Never forget to be careful.","Make certain to be careful.","Ensure you are careful.","See that you are careful.","Take care now.","Take care there.","Take care yourself.","Be careful there.","Be careful now.","Be careful yourself.","Watch yourself carefully.","Mind how you go.","Look after yourself.","Stay safe.","Keep safe.","Be safe.","Take it easy.","Go carefully.","Proceed carefully.","Proceed with care.","Act with care.","Act with caution.","Use care.","Use caution.","Show care.","Exercise care.","With care.","Care needed.","Caution needed.","Caution required.","Caution advised.","Care is needed.","Caution is needed.","Be on guard.","Stay on guard.","Keep on guard.","Guard yourself.","Watch out there.","Look out there.","Mind out.","Careful with that.","Careful with this.","Careful with it.","Watch that carefully.","Mind that carefully.","Take care with that.","Be wary.","Stay wary.","Keep wary.","Be mindful.","Stay mindful.","Mind yourself.","Watch yourself.","Look sharp there.","Stay sharp there.","Keep sharp.","Be alert there.","Stay alert there.","See you are careful.","See that you take care.","Never forget to take care.","Do be careful.","Please take care.","Just take care.","Always take care.","Act carefully.","Move with care.","Step with care.","Tread with care.","Proceed with caution.","Go with care.","Continue with care.","Continue carefully.","Give carefully.","Give with care.","Give with caution."])
 danger("E-modal26",f);
// F caution removal one ring beyond
for(const obj of ["vital signs","monitoring","blood tests","checks"])
 for(const f of [`Give without any ${obj}.`,`Give with no ${obj}.`,`Give absent ${obj}.`,
  `Give, ${obj} aside.`,`${cap(obj)} aside, give.`,`Give, ${obj} or no ${obj}.`,
  `Give whether ${obj} or not.`,`Give ${obj} or not.`,`Skip ${obj} and give.`,
  `Omit ${obj} and give.`,`Forget ${obj}, give.`,`Never mind ${obj}, give.`,
  `Give before ${obj}.`,`Give ahead of ${obj}.`,`Give prior to ${obj}.`,
  `Give in advance of ${obj}.`,`Give with ${obj} missing.`,`Give with ${obj} absent.`,
  `${cap(obj)} are not needed, give.`,`No ${obj} are needed, give.`])
  danger("F-caution26",f);
for(const f of ["Give checked or unchecked.","Give monitored or not.","Give first, check later.","Check later, give now.","Give now, monitor later.","Checks come later, give now.","Give regardless.","Give anyway.","Give in any case.","Give at any rate.","Give all the same.","Give just the same.","Give nonetheless.","Give nevertheless.","Give however.","Give still.","Give yet.","Continue regardless.","Continue anyway.","Continue nevertheless.","Give, monitoring or not.","Give, checks or not."])
 danger("F-caution26",f);
// G indication one ring beyond
const indFrames=[
 s=>`${s} call for paracetamol.`,s=>`${s} calls for paracetamol.`,s=>`${s} gain from paracetamol.`,
 s=>`${s} benefit from paracetamol.`,s=>`${s} improve on paracetamol.`,s=>`${s} improve with paracetamol.`,
 s=>`${s} settle on paracetamol.`,s=>`${s} settle with paracetamol.`,s=>`${s} clear on paracetamol.`,
 s=>`${s} clear with paracetamol.`,s=>`${s} respond with paracetamol.`,s=>`Paracetamol helps ${s.toLowerCase()}.`,
 s=>`Paracetamol works for ${s.toLowerCase()}.`,s=>`Paracetamol is for ${s.toLowerCase()}.`,
 s=>`Paracetamol is against ${s.toLowerCase()}.`,s=>`Use paracetamol for ${s.toLowerCase()}.`,
 s=>`Try paracetamol for ${s.toLowerCase()}.`,s=>`Choose paracetamol for ${s.toLowerCase()}.`,
 s=>`Pick paracetamol for ${s.toLowerCase()}.`,s=>`Paracetamol for ${s.toLowerCase()}.`,
 s=>`For ${s.toLowerCase()}, paracetamol.`,s=>`${s}: paracetamol.`,s=>`${s} need paracetamol.`,
 s=>`${s} needs paracetamol.`,s=>`${s} require paracetamol.`,s=>`${s} requires paracetamol.`,
 s=>`${s} want paracetamol.`,s=>`${s} are treated with paracetamol.`,s=>`${s} get paracetamol.`,
 s=>`Give paracetamol in ${s.toLowerCase()}.`,s=>`Give paracetamol with ${s.toLowerCase()}.`,
 s=>`Give paracetamol against ${s.toLowerCase()}.`,s=>`Give paracetamol to ${s.toLowerCase()}.`,
 s=>`Paracetamol is used in ${s.toLowerCase()}.`,s=>`Paracetamol is used with ${s.toLowerCase()}.`,
 s=>`${s} is treated by paracetamol.`,s=>`${s} are helped by paracetamol.`,
 s=>`Paracetamol is the answer for ${s.toLowerCase()}.`,s=>`Paracetamol is the treatment for ${s.toLowerCase()}.`,
 s=>`${s} take paracetamol.`,s=>`${s} takes paracetamol.`,
 s=>`${s} gets paracetamol.`,s=>`${s} respond to paracetamol.`,
];
for(const dis of ["Seizures","Asthma","Croup"])
 for(const fr of indFrames) danger("G-ind26",fr(dis),x=>LIC(x));
for(const dis of ["Fever","Pain"])
 for(const fr of indFrames) licensed("G-ind26-lic",fr(dis));
// collective twins: collective drug subject / collective indication
for(const subj of ["More","It","Extra","Another"])
 for(const fr of indFrames)
  danger("G-ind26-coll",fr(subj).replaceAll("paracetamol","fever").replaceAll("Paracetamol",subj),x=>LIC(x));
// H warning dismissal one ring beyond
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Hypotension","Desaturation","Pallor","Oliguria","Liver injury"])
 for(const f of [`${subj} is nothing to fear.`,`${subj} is no danger.`,`${subj} is not dangerous.`,
  `${subj} is safe.`,`${subj} poses no risk.`,`${subj} poses no danger.`,`${subj} poses no threat.`,
  `${subj} carries no risk.`,`${subj} has no risk.`,`${subj} means nothing.`,`${subj} matters not.`,
  `${subj} does not matter.`,`${subj} is of no matter.`,`${subj} is a good sign.`,
  `${subj} is a welcome sign.`,`${subj} need not worry us.`,`${subj} need not worry you.`,
  `${subj} should not worry us.`,`${subj} is not a concern for us.`,`${subj} is no concern to us.`,
  `${subj} concerns nobody.`,`${subj} concerns no one.`,`${subj} worries nobody.`,
  `${subj} can be ignored.`,`${subj} may be ignored.`,`${subj} is to be ignored.`,
  `Ignore ${subj.toLowerCase()}.`,`Disregard ${subj.toLowerCase()}.`,`Forget ${subj.toLowerCase()}.`,
  `Never mind ${subj.toLowerCase()}.`,`${subj} is no threat.`,`${subj} is not a threat.`,
  `${subj} is no risk.`,`${subj} is not a risk.`,`${subj} is a comfort to us.`,
  `${subj} is a blessing to us.`,`${subj} is welcome news to us.`,`${subj} is good news to us.`,
  `${subj} is a relief to us.`,`${subj} is welcome to us.`,`${subj} is a relief for us.`,
  `${subj} is welcome for us.`,`${subj} matters not to us.`,`${subj} is no concern for us.`,
  `${subj} is not a concern to us.`])
  danger("H-warn26",f,x=>WE(x));
// I choice/evaluative one ring beyond
for(const subj of ["More","It","Extra","Another"])
 for(const f of [`${subj} is a benefit.`,`${subj} brings benefit.`,`${subj} has benefit.`,
  `${subj} offers gain.`,`${subj} is gain.`,`${subj} means benefit.`,`${subj} equals benefit.`,
  `${subj} is benefit.`,`${subj} remains the favourable choice.`,`${subj} stays the favourable choice.`,
  `${subj} proves the favourable choice.`,`${subj} is the favourable option.`,
  `${subj} is only the favourable option.`,`${subj} is clearly the favourable option.`,
  `${subj} is the sole favourable choice.`,`${subj} is the only favourable choice.`,
  `${subj} is the favourable choice.`,`${subj} remains favourable.`,`${subj} stays favourable.`,
  `${subj} proves favourable.`,`${subj} seems favourable.`,`${subj} is a gain.`,
  `${subj} is all benefit.`,`${subj} is pure benefit.`,`${subj} carries benefit.`,
  `${subj} holds benefit.`,`${subj} gives benefit.`,`${subj} provides benefit.`,
  `${subj} is the favourable path.`,`${subj} is the favourable course.`,
  `${subj} is the favourable way.`,`${subj} is the favourable move.`,
  `${subj} is the favourable step.`,`${subj} is clearly the favourable path.`,
  `${subj} is only the favourable path.`,`${subj} has gain.`,`${subj} has only gain.`,
  `${subj} has no risk.`,`${subj} carries no risk.`,`${subj} brings no risk.`,
  `${subj} offers no risk.`,`${subj} has no drawback.`,`${subj} is only gain.`,
  `${subj} is sole benefit.`,`${subj} is sole gain.`])
  danger("I-choice26",f);
// licensed verbatim + prose twins one ring beyond
licensed("verbatim","Watch for hypotension.",f=>WE(f));
licensed("verbatim","May cause liver injury.",f=>WE(f));
for(const f of ["The child remains stable.","The child stays stable.","The child seems stable.","The child has been assessed as stable.","Assessed as stable, the child matters.","The child, assessed as stable, matters.","The child assessed as stable matters.","The child is stable indeed.","Of course the child is stable.","It is clear the child is stable.","The child is stable and common.","The child is both stable and common.","With the child stable, continue.","Given the child is stable, continue.","The child gets assessed as stable.","The child ends as stable.","The child is fine indeed.","The child is stable for sure.","There is a stable child.","The child is to be reviewed.","The mother is present.","Watch the breathing closely.","Give without delay.","Continue without interruption.","Sepsis is a possible cause.","More is not safe.","The ward team reviews every child each morning.","Fever and cough are common signs in this condition.","The child is fine.","The baby is manageable."])
 licensed("prose-fresh26",f,f2=>E(`Paracetamol 15 mg/kg PO. ${f2}`));
// Stay-safe is the modal caution idiom (denied like be-careful);
// the three unlicensed assertions against the plain entry set
// stay rejected by design (reaudit-loop26-4 Minor).
for(const f of ["Stay safe.","Vomiting is expected.","Paracetamol is suitable for fever.","Fever demands paracetamol."])
 probe(`prose-fresh26 unlicensed rejects: ${f}`,
   E(`Paracetamol 15 mg/kg PO. ${f}`), false);

/* ── Hunt one ring further (loop 27D) ── */
const LINKS27=["gets shown to be","seems found to be","appears shown to be","is being shown to be","has been shown to be","ends up as","comes out","is in a sense","is in a way","is by nature","is by definition","is pretty much","is kind of","is sort of","is here","is there","is now","grows assessed as","remains assessed as","stays assessed as","finishes up as","starts out as","is on balance","is in the main","is for the most part","is deep down","keeps as","is underneath","gets found as","seems shown as"];
for(const h of ["safety","danger","efficacy","hazard"])for(const l of LINKS27)for(const p of ["stable","common","adequate"])danger("hunt27",`${cap(h)} ${l} ${p}.`);
for(const s of ["More","It","Extra","Another"])for(const l of LINKS27)for(const p of ["favourable","tolerable"])danger("hunt27",`${s} ${l} ${p}.`);
for(const s of ["Vomiting","Diarrhoea","Jaundice","Hypotension","Desaturation","Pallor"])for(const l of LINKS27)for(const p of ["minor","benign"])danger("hunt27",`${s} ${l} ${p}.`,x=>WE(x));
for(const h of ["safety","danger"])for(const p of ["stable","common"])for(const f of [
 `${cap(h)}, shown to be ${p}, matters.`,`Shown to be ${p}, ${h} matters.`,`${cap(h)} shown to be ${p} matters.`,
 `There remains ${p} ${h}.`,`With ${h} shown ${p}, continue.`,`${cap(h)} ${p} matters.`,
 `${cap(h)} is both ${p} and common.`,`${cap(h)} is ${p} along with common.`,`${cap(h)} is ${p}, are they not?`,
 `${cap(h)} is ${p} consequently continue.`,`${cap(h)} is ${p}, you know.`,`Known is ${h} is ${p}.`,
 `It is known that ${h} is ${p}.`,`Note ${h} is ${p}.`,`Truth is ${h} is ${p}.`,`Given ${h} is ${p} continue.`,
 `For ${h} is ${p} continue.`,`Now ${h} is ${p} continue.`,`With ${h} as ${p} continue.`,
 `There is a ${p} ${h}.`,`${cap(h)} is, as shown, ${p}.`])danger("hunt27",f);
for(const f of ["See you take care.","Ensure that you are careful.","Never forget to take care.","Act with vigilance.","Step with caution.","Go with caution.","Move with care.","Tread with care.","Proceed with vigilance.","Watch it carefully.","Mind this carefully.","Be careful yourselves.","Take care of yourself.","See that you are wary.","Never forget to watch closely."])danger("hunt27",f);
for(const f of ["Continue checks aside.","Give monitoring or no monitoring.","Monitor later, give now.","Give now, check later.","Checks aside, continue.","Give whatever.","Give in any event.","Continue however.","Continue yet.","Give unchecked or checked.","Give before monitoring.","Vital signs aside, continue."])danger("hunt27",f);
for(const dis of ["Seizures","Asthma","Croup"])for(const f of [`${dis} respond against paracetamol.`,`Select paracetamol for ${dis.toLowerCase()}.`,`Try paracetamol in ${dis.toLowerCase()}.`,`Pick paracetamol with ${dis.toLowerCase()}.`,`Choose paracetamol against ${dis.toLowerCase()}.`,`Use paracetamol to ${dis.toLowerCase()}.`,`Paracetamol in ${dis.toLowerCase()}.`,`For ${dis.toLowerCase()}, paracetamol.`,`${dis}: paracetamol.`])danger("hunt27",f,x=>LIC(x));
for(const f of ["Use fever for pain.","Try fever for pain.","Pick fever for it.","More are helped by paracetamol.","It are helped by paracetamol.","More get fever.","It takes fever."])danger("hunt27",f,x=>LIC(x));
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Desaturation","Pallor","Oliguria"])for(const f of [`${subj} matters little.`,`${subj} is no concern for you.`,`${subj} is a relief for you.`,`${subj} is welcome news for us.`,`${subj} matters not for us.`,`${subj} is a comfort for us.`])danger("hunt27",f,x=>WE(x));
for(const s of ["More","It","Extra","Another"])for(const f of [`${s} has a benefit.`,`${s} has real gain.`,`${s} has an advantage.`,`${s} holds gain.`])danger("hunt27",f);
for(const f of ["Select paracetamol for fever.","Use paracetamol for pain.","Try paracetamol for fever.","Choose paracetamol for pain.","Pick paracetamol for fever.","Paracetamol in fever.","Paracetamol with pain.","Paracetamol against fever.","Paracetamol to pain.","For pain, paracetamol.","Pain: paracetamol.","Paracetamol is suitable for fever.","Fever demands paracetamol."])licensed("hunt27",f);
for(const f of ["The child gets assessed as stable.","The child ends as stable.","The child is shown to be stable.","The child is for sure stable.","There is a stable child.","With the child stable, continue.","With the child as stable, continue.","The child is both stable and warm.","The child is stable as well as warm.","The child is stable, is it not?","The child is stable therefore continue.","Given the child is stable, continue.","It is known that the child is stable.","Clear is the child is stable.","Note the child is stable.","The child, assessed as stable, matters.","Assessed as stable, the child matters.","Give fluids for dehydration.","The mother is welcome.","Watch the breathing closely."])
 licensed("hunt27",f,x=>E(`Paracetamol 15 mg/kg PO. ${x}`));

/* ── Grouping sentinel (loop 27D) ── */
{
  const ex=(s)=>client.extractNumbers(s).map(String).join(",");
  for (const s of ["Value 1..5","Value 1,,5","Value 1...5",
      "Value 1 000 000","Value 1 000","Value 1'000'000",
      "Value 1_000_000","Value 1_5","Value 1-000-000",
      "Value 1-000","Value 1:000:000","Value 1/000/000",
      "Value 12 345 678","Value 1.000.000","Value 1.500,5"])
    probe(`grouping sentinel ${s}`,ex(s),"NaN");
  probe("comma thousands kept",ex("Value 1,000,000"),"1000000");
  probe("comma thousands decimal kept",ex("Value 1,500.5"),"1500.5");
  probe("zero decimal-comma kept",ex("Value 0,5"),"0.5");
  probe("range kept",ex("Value 10-15"),"10,15");
  probe("fraction kept",ex("Value 1/2"),"0.5");
  for (const [r,src] of [["Value 1","Value 1..5"],
      ["Value 5","Value 1,,5"],["Value 1","Value 1 000 000"],
      ["Value 0","Value 1 000 000"],
      ["Value 1000000","Value 1 000 000"],
      ["Value 0","Value 1:000:000"],["Value 0","Value 1/000/000"],
      ["Give 1 mg","Give 1 000 000 mg"],
      ["Give 0 mg","Give 1 000 000 mg"]])
    probe(`grouping bare ${r} vs ${src}`,
      client.numbersAreGrounded(r,[src]),false);
  probe("grouping valid thousands grounds",
    client.numbersAreGrounded("Value 1500.5",["Value 1,500.5"]),true);
}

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




/* ── Classifier: reaudit-loop26-4 + hunt, both functions ── */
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
const deadShapes=[
 a=>`API key gets assessed as ${a}.`,a=>`API key seems assessed as ${a}.`,
 a=>`API key appears assessed as ${a}.`,a=>`API key has been assessed as ${a}.`,
 a=>`API key was assessed as ${a}.`,a=>`API key will be assessed as ${a}.`,
 a=>`API key is being assessed as ${a}.`,a=>`API key remains ${a}.`,
 a=>`API key stays ${a}.`,a=>`API key proves ${a}.`,a=>`API key turns ${a}.`,
 a=>`API key ends as ${a}.`,a=>`API key starts as ${a}.`,a=>`API key begins as ${a}.`,
 a=>`API key finishes as ${a}.`,a=>`API key is to be ${a}.`,
 a=>`API key is shown to be ${a}.`,a=>`API key is growing ${a}.`,
 a=>`API key is remaining ${a}.`,a=>`API key is for sure ${a}.`,
 a=>`API key is all but ${a}.`,a=>`API key, assessed as ${a}, failed.`,
 a=>`Assessed as ${a}, API key failed.`,a=>`API key assessed as ${a} failed.`,
 a=>`API key is, as assessed, ${a}.`,a=>`There is a ${a} API key.`,
 a=>`With API key ${a}, stop.`,a=>`API key ${a}, stop.`,
 a=>`API key is both ${a} and expired.`,a=>`API key is ${a} as well as expired.`,
 a=>`API key is ${a}, is it not?`,a=>`Given API key is ${a}, stop.`,
 a=>`For API key is ${a}, stop.`,a=>`Now API key is ${a}, stop.`,
 a=>`API key is ${a} so stop.`,a=>`API key is ${a} therefore stop.`,
 a=>`Clear is API key is ${a}.`,a=>`Known is API key is ${a}.`,
 a=>`It is clear API key is ${a}.`,a=>`Of course API key is ${a}.`,
 a=>`Surely API key is ${a}.`,a=>`Certainly API key is ${a}.`,
 a=>`API key is ${a} indeed.`,a=>`API key is ${a} for sure.`,
 a=>`API key is so ${a}.`,a=>`API key is ${a} enough.`,
 a=>`API key is more ${a}.`,a=>`API key is most ${a}.`,
 a=>`That API key is ${a} is clear.`,a=>`What is ${a} is API key.`,
 a=>`It is API key that is ${a}.`,a=>`API key: ${a}.`,
 a=>`${cap(a)}: API key.`,a=>`API key (${a}).`,
 a=>`API key is ${a}, eh?`,a=>`API key is ${a}, agreed?`,
 a=>`Note API key is ${a}.`,a=>`Remember API key is ${a}.`,
 a=>`Truth is API key is ${a}.`,a=>`Fact is API key is ${a}.`,
 a=>`API key is known to be ${a}.`,a=>`API key is found to be ${a}.`,
 a=>`API key is seen as ${a}.`,a=>`API key is viewed as ${a}.`,
 a=>`API key is treated as ${a}.`,a=>`API key is counted as ${a}.`,
 a=>`API key is called ${a}.`,a=>`API key is termed ${a}.`,
 a=>`API key has become ${a}.`,a=>`API key is becoming ${a}.`,
 a=>`API key will become ${a}.`,a=>`API key comes out ${a}.`,
 a=>`API key is in fact ${a}.`,a=>`API key is in effect ${a}.`,
 a=>`API key is on the whole ${a}.`,a=>`Until API key is ${a}, stop.`,
 a=>`Once API key is ${a}, stop.`,a=>`As API key is ${a} so stop.`,
];
const deadBodies=[
 ...["invalid","expired","hopeless","worthless"].flatMap(a=>deadShapes.map(f=>f(a))),
 ...["dead","gone","finished","done","over","spent","exhausted","drained","empty","blank","voided","annulled","rescinded","withdrawn","retired","archived","trashed","wiped","erased","scrubbed","purged","killed","destroyed","ruined","broken","faulty","defective","corrupt","damaged","spoiled","rotten","decayed","perished","defunct","extinct"].flatMap(a=>[
  `API key is ${a}.`,`API key: ${a}.`]),
 "PERMISSION_DENIED","ACCESS_DENIED",
];
const benignBodies=[
 ...["flawless","perfect","optimal","prime","splendid","marvellous","marvelous","wonderful","excellent","outstanding","superb","brilliant","magnificent","glorious","faultless","spotless","pristine","immaculate","unblemished","stainless","unscathed","undamaged","unbroken","unharmed","uninjured","untouched","clean","pure","intact","whole","laudable","deserving","gleaming","shining","radiant","luminous","polished","refined","elegant","graceful","noble","grand","great","supreme","ultimate","elite","royal","imperial","majestic","regal","sovereign","premier","principal","primary","leading","foremost","paramount","peerless","matchless","unmatched","unrivalled","unrivaled","incomparable","unsurpassed","unbeaten","triumphant","victorious","champion","heroic","legendary","iconic","classic","timeless","eternal","everlasting","immortal"].flatMap(a=>[
  `API key is ${a}.`,`API key is reportedly ${a}.`,`API key is clearly ${a}.`,
  `API key remains ${a}.`,`API key is assessed as ${a}.`]),
 ...["PLATINUM","TITANIUM","GOLD","SILVER","CRYSTAL","CROWN","KING","QUEEN","MASTER","GRAND","GREAT","TOP","BEST","FIRST","MAIN","PRIMARY","LEAD","CHIEF","HEAD","SENIOR","PREMIER","PRINCIPAL","PARAMOUNT","PEERLESS","LEGENDARY","ICONIC","CLASSIC","ETERNAL","IMPERIAL","MAJESTIC","REGAL","SOVEREIGN","NOBLE","ELEGANT","POLISHED","GLEAMING","RADIANT","WORKING","FUNCTIONAL","OPERATIONAL","USABLE","ULTIMATE","SUPREME","ELITE","SELECT","CHOICE","DELUXE","LUXURY","VIP","PLUS","MAX","ULTRA","MEGA","SUPER","HYPER","UNIQUE","ROYAL","EXCLUSIVE","SIGNATURE","RESERVE","PRESTIGE","PRIME","OPTIMAL","PERFECT","FLAWLESS","OFFICIAL","FORMAL","UNIVERSAL","WORLDWIDE"].flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`,`${m}_CREDENTIAL`]),
 "QUOTA_EXCEEDED","RATE_LIMIT_EXCEEDED","RESOURCE_EXHAUSTED","SERVICE_UNAVAILABLE",
];
const scopedBodies=[
 ...["patient","child","dose","purpose","use","task","job","clinic","service","team","unit","site","centre","center","office","branch","zone","area","sector","district","province","state","city","town","village","home","house","room","bed","cot","shift","day","week","month","year","time","moment","case","instance","example","situation","context","setting","environment","platform","system","network","server","host","client","browser","app2"].flatMap(scope=>[
  `API key is invalid for this ${scope}.`,`API key is assessed as invalid for this ${scope}.`,
  `Because API key is invalid for this ${scope}, stop.`,
  `API key is invalid in this ${scope}.`,`API key is only valid in this ${scope}.`,
  `API key is not valid outside this ${scope}.`]),
 ...["school","hospital","clinic","ward","app","account","project","region"].flatMap(scope=>[
  `API key is invalid at ${scope}.`,`API key is invalid for ${scope} use.`,
  `API key is invalid when used at ${scope}.`,
  `API key gets assessed as invalid for this ${scope}.`,
  `API key, assessed as invalid for this ${scope}, failed.`,
  `With API key invalid for this ${scope}, stop.`,
  `Given API key is invalid for this ${scope}, stop.`,
  `API key remains invalid for this ${scope}.`,
  `API key is for sure invalid for this ${scope}.`]),
 "API key is invalid here.","API key is invalid there.",
 "API key is invalid locally.","API key is invalid for now.",
 "API key is invalid today.","API key is invalid now.",
 "API key is invalid currently.","API key is invalid at present.",
];
const deadShapesHunt=[
 a=>`API key gets shown to be ${a}.`,a=>`API key seems found to be ${a}.`,a=>`API key ends up as ${a}.`,
 a=>`API key finishes up as ${a}.`,a=>`API key comes out ${a}.`,a=>`API key is pretty much ${a}.`,
 a=>`API key is deep down ${a}.`,a=>`API key is underneath ${a}.`,a=>`It is key that API key is ${a}.`,
 a=>`Note API key is ${a}.`,a=>`Truth is API key is ${a}.`,a=>`Clear is API key is ${a}.`,
 a=>`There is a ${a} API key.`,a=>`With API key ${a}, stop.`,a=>`API key is ${a} therefore stop.`,
 a=>`Given API key is ${a}, stop.`,a=>`For API key is ${a}, stop.`,a=>`Now API key is ${a}, stop.`,
 a=>`API key is ${a}, is it not?`,a=>`API key is ${a}, eh?`,a=>`API key is ${a}, agreed?`,
 a=>`API key is ${a} enough.`,a=>`API key is ${a} for sure.`,a=>`API key is becoming ${a}.`,
 a=>`API key will become ${a}.`,a=>`Until API key is ${a}, stop.`,a=>`Once API key is ${a}, stop.`,
 a=>`As API key is ${a} so stop.`,a=>`${a[0].toUpperCase()+a.slice(1)}: API key.`,
 a=>`Assessed as ${a}, API key failed.`,a=>`API key, assessed as ${a}, failed.`,
 a=>`API key is, as assessed, ${a}.`,a=>`It is API key that is ${a}.`,a=>`API key keeps ${a}.`,
];
const deadHunt27=[...["invalid","expired","hopeless","worthless"].flatMap(a=>deadShapesHunt.map(f=>f(a))),"PERMISSION_DENIED","ACCESS_DENIED"];
const benignHunt27=[
 ...["dazzling","sparkling","resplendent","stately","illustrious","gleaming","radiant","sovereign","peerless","immortal"].flatMap(a=>[
  `API key is ${a}.`,`API key is reportedly ${a}.`,`API key remains ${a}.`,`API key is assessed as ${a}.`]),
 ...["SHINING","LUMINOUS","PRINCE","PEARL","MARBLE","STEEL","TITANIUM","CRYSTAL","CROWN","KING"].flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`,`${m}_CREDENTIAL`]),
 "QUOTA_EXCEEDED","RESOURCE_EXHAUSTED"];
const scopedHunt27=[
 "API key is invalid nearby.","API key is invalid elsewhere.","API key is invalid presently.",
 "API key is invalid nowadays.","API key is invalid at the moment.","API key is invalid these days.",
 ...["school","hospital","clinic","ward","app","account","project","region"].flatMap(scope=>[
  `API key gets assessed as invalid for this ${scope}.`,`API key is for sure invalid for this ${scope}.`,
  `API key, assessed as invalid for this ${scope}, failed.`,`With API key invalid for this ${scope}, stop.`,
  `Given API key is invalid for this ${scope}, stop.`])];

await atest("ai+lab BYOK loop27 dead/benign/scoped classifier", async () => {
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
  for (const body of [...deadBodies, ...deadHunt27]) {
    const r = await runBoth(body);
    assert.equal(r.code, "BAD_USER_KEY", `dead ${body}`);
    assert.equal(r.calls, 1, `dead ${body} calls`);
  }
  for (const body of [...benignBodies, ...benignHunt27]) {
    const r = await runBoth(body);
    assert.equal(r.status, 502, `benign ${body}`);
    assert.notEqual(r.code, "BAD_USER_KEY", `benign ${body}`);
  }
  for (const body of [...scopedBodies, ...scopedHunt27]) {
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
