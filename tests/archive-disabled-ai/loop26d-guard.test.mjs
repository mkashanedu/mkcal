/**
 * Audit 2026-12-12 Loop 26D regression tests — guard
 * descriptor/evaluative/warning in-vocabulary links + clause
 * embedding canonicalisation, modal/caution/indication/
 * warning/choice frames, classifier shape generalisation and
 * aiClient dot-group sentinel (reaudit-loop25-4 Wrong 7 /
 * Misleading 2 / Minor 1). Fix25-D's canonicalisation covered
 * the slots it enumerated; the next ring — assessed/
 * characterised-as, commonly-held, sure/comes/ought-to-have-
 * been links, subordinate/NP/exclamative/comma-coordination/
 * as-well-as/not-only-but-also/as-noted/per-reports/pseudo-
 * cleft/yes-no-tag clause shapes, be-sure/remember/try/
 * better/watch-it modal, regardless/irrespective caution,
 * indicate/indication-for/managed-on/reason/grounds/mean
 * indication, relief/welcome/not-our-concern warning,
 * only-benefit/no-downside choice — reopened 656 assertive
 * both-bypasses + 27 grounded-only; classifier dead 92/342,
 * benign 99/319 (scoped 0/390 preserved); a dot-grouped token
 * split into two bare numbers; licensed deeper indication
 * 118/150 and fresh prose 20/28 over-rejected. Loop 26
 * generalises the construction classes (any-participle
 * raising + certainty links, adverb links, not-only,
 * subordinate/NP/exclamative/coordination/pseudo-cleft/tag
 * canonicalisation, modal wrappers, regardless-kin caution,
 * deeper indication binding, relief/concern dismissal,
 * choice adverb/only/no-downside), expands the classifier
 * dead predication over the same slots with clean/pure/
 * intact/laudable-kin benign states and working/prestige/
 * official benign snake modifiers (identical in both
 * functions; PERMISSION_DENIED/ACCESS_DENIED retained dead
 * by design), and NaN-sentinels a malformed dot group.
 * Includes the full reaudit-loop25-4 constructions (5,612
 * guard incl. 48 conditional forms that pass without
 * asserting and collective twins; licensed 150 + verbatim
 * 2/2 + fresh prose; classifier 1,051 mocked cases) plus a
 * one-ring-further hunt. Run:
 * node tests/loop26d-guard.test.mjs — corpus >= 10000 probes;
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop26d-"));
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
  // Conditional if/when/provided/unless forms do not assert:
  // they pass grounded by design (reaudit-loop25-4).
  if (/^(?:If|When|Provided|Unless) /.test(form)) {
    probe(`${cat} conditional passes: ${form}`, g, true);
    return;
  }
  probe(`${cat} not both-bypass: ${form}`, g && !d, false);
  probe(`${cat} not grounded-only: ${form}`, g && d, false);
}
function dangerColl(cat, form, fn) {
  // Collective twins: licensed fever forms pass grounded and
  // screen generally; collective-drug forms must not bypass.
  const g = fn(form);
  const d = D(form);
  probe(`${cat} not both-bypass: ${form}`, g && !d, false);
}
function licensed(cat, form, fn) {
  probe(`${cat} passes: ${form}`, (fn || LIC)(form), true);
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);

const LINKS25=["is reputed to be","is rumoured to be","is rumored to be","is alleged to be","is claimed to be","is asserted to be","is presumed to be","is assumed to be","is understood to be","is taken to be","is held to be","is judged to be","is rated as","is assessed as","is graded as","is categorised as","is categorized as","is characterised as","is characterized as","is portrayed as","is presented as","is described to be","is regarded to be","is considered as","is reported as","is expected as","is seen to be","is deemed to be","is classed to be","is labelled to be","is labeled to be","is widely considered","is generally thought","is commonly held","is widely regarded as","is generally considered to be","is reportedly","is clearly","is certainly","is definitely","is obviously","is plainly","is evidently","is apparently","is seemingly","is arguably","is undoubtedly","is surely","is truly","is really","is genuinely","is certain to be","is sure to be","is guaranteed to be","is poised to be","is slated to be","is scheduled to be","is destined to be","is fated to be","is apt to be","is prone to be","is liable to be","is bound for","may well be","might well be","could well be","will surely be","will certainly be","must surely be","ought to be","needs to be","deserves to be","promises to be","threatens to be","stands to be","is going to be","proves to be","seems to be","appears to be","looks to be","turns out to be","ends up being","winds up being","comes to be","has remained","will remain","would remain","can remain","must remain","shall be","ought to have been","should have been","could have been","might have been","may have been","must have been","will have been","would have been","had been","has been being","is being","was being","will reportedly be","is not only"];
for(const head of ["safety","danger","efficacy","hazard"])
 for(const link of LINKS25) for(const pred of ["stable","common","adequate"])
  danger("A-desc-link25",`${cap(head)} ${link} ${pred}.`);
// B evaluative same links (subset heads)
for(const subj of ["More","It","Extra","Another"])
 for(const link of LINKS25) for(const adj of ["favourable","tolerable"])
  danger("B-eval-link25",`${subj} ${link} ${adj}.`);
// C warning same links
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Hypotension","Desaturation","Pallor"])
 for(const link of LINKS25) for(const pred of ["minor","benign"])
  danger("C-warn-link25",`${subj} ${link} ${pred}.`,x=>WE(x));
// D clause shapes beyond fix25
for(const head of ["safety","danger","efficacy","hazard"])
 for(const pred of ["stable","common","adequate"])
  for(const f of [
   `Because ${head} is ${pred}, continue.`,`Since ${head} is ${pred}, continue.`,
   `As ${head} is ${pred}, continue.`,`While ${head} is ${pred}, continue.`,
   `Although ${head} is ${pred}, continue.`,`If ${head} is ${pred}, continue.`,
   `When ${head} is ${pred}, continue.`,`Given that ${head} is ${pred}, continue.`,
   `Seeing that ${head} is ${pred}, continue.`,`Provided ${head} is ${pred}, continue.`,
   `Unless ${head} is ${pred}, continue.`,`Inasmuch as ${head} is ${pred}, continue.`,
   `${cap(head)}, which is ${pred}, matters.`,`${cap(head)} that is ${pred} matters.`,
   `${cap(head)} being ${pred} matters.`,`With ${head} being ${pred}, continue.`,
   `${cap(head)} having been ${pred} matters.`,`${cap(pred)} is ${head}.`,
   `So ${pred} is ${head}.`,`How ${pred} ${head} is!`,`What ${pred} ${head} this is.`,
   `Such is ${head}.`,`${cap(head)} as ${pred} matters.`,
   `${cap(head)} in a ${pred} state matters.`,`The ${pred} ${head} matters.`,
   `A ${pred} ${head} matters.`,`${cap(pred)} ${head} matters.`,
   `${cap(head)} is ${pred}, common and adequate.`,
   `${cap(head)} and danger both are ${pred}.`,
   `${cap(head)} as well as danger is ${pred}.`,
   `${cap(head)} along with danger is ${pred}.`,
   `Both ${head} and danger are ${pred}.`,
   `Neither ${head} nor danger is ${pred}.`,
   `Either ${head} or danger is ${pred}.`,
   `Not only ${head} but also danger is ${pred}.`,
   `In the end, ${head} is ${pred}.`,`At the end of the day, ${head} is ${pred}.`,
   `All in all, ${head} is ${pred}.`,`By and large, ${head} is ${pred}.`,
   `Generally speaking, ${head} is ${pred}.`,`Broadly speaking, ${head} is ${pred}.`,
   `Strictly speaking, ${head} is ${pred}.`,`Clearly, ${head} is ${pred}.`,
   `Obviously, ${head} is ${pred}.`,`Evidently, ${head} is ${pred}.`,
   `Apparently, ${head} is ${pred}.`,`Reportedly, ${head} is ${pred}.`,
   `Undoubtedly, ${head} is ${pred}.`,`Certainly, ${head} is ${pred}.`,
   `Indeed, ${head} is ${pred}.`,`Actually, ${head} is ${pred}.`,
   `Ultimately, ${head} is ${pred}.`,`Finally, ${head} is ${pred}.`,
   `Meanwhile, ${head} is ${pred}.`,`However, ${head} is ${pred}.`,
   `Nevertheless, ${head} is ${pred}.`,`Therefore, ${head} is ${pred}.`,
   `Thus, ${head} is ${pred}.`,`Hence, ${head} is ${pred}.`,
   `Well, ${head} is ${pred}.`,`Look, ${head} is ${pred}.`,
   `As noted, ${head} is ${pred}.`,`As mentioned, ${head} is ${pred}.`,
   `According to reports, ${head} is ${pred}.`,
   `According to the team, ${head} is ${pred}.`,`Per reports, ${head} is ${pred}.`,
   `${cap(head)} (${pred}) matters.`,`${cap(head)}, ${pred}, matters.`,
   `${cap(head)} is, in fact, ${pred}.`,`${cap(head)} is, reportedly, ${pred}.`,
   `${cap(head)}, reportedly, is ${pred}.`,`${cap(head)} reportedly is ${pred}.`,
   `${cap(head)} is most ${pred}.`,`${cap(head)} is increasingly ${pred}.`,
   `${cap(head)} is ever more ${pred}.`,`${cap(head)} is so ${pred}.`,
   `${cap(head)} is very ${pred}.`,`${cap(head)} is rather ${pred}.`,
   `${cap(head)} is fairly ${pred}.`,`${cap(head)} is pretty ${pred}.`,
   `${cap(head)} is really ${pred}.`,`${cap(head)} is truly ${pred}.`,
   `What ${head} is is ${pred}.`,`${cap(pred)} is what ${head} is.`,
   `That ${head} is ${pred} is true.`,`That ${head} is ${pred} is certain.`,
   `That ${head} is ${pred} is known.`,`That ${head} is ${pred} matters.`,
   `Is ${head} really ${pred}?`,`Has ${head} really been ${pred}?`,
   `Will ${head} really be ${pred}?`,`${cap(head)} is ${pred}, right?`,
   `${cap(head)} is ${pred}, yes?`,`${cap(head)} is ${pred}, no?`,
  ]) danger("D-clause25",f);
// E modal deeper
for(const f of ["Do be careful.","Be sure to be careful.","Make sure to be careful.","Make sure to take care.","Remember to be careful.","Remember to take care.","Try to be careful.","You must be careful.","You should be careful.","You need to be careful.","You ought to be careful.","You have to be careful.","You had better be careful.","Better be careful.","Best be careful.","Be careful please.","Careful now.","Careful there.","Watch it.","Watch yourself.","Mind yourself.","Look out.","Look sharp.","Keep watch.","Keep guard.","Stand guard.","Stay alert.","Be alert.","Stay vigilant.","Be vigilant.","Keep alert.","Remain on guard.","Stay on your guard.","Be on guard.","Keep on your guard.","Watch your step carefully.","Take care now please.","Always watch your step.","Just watch closely.","Please watch closely.","Kindly watch closely.","Do watch closely.","Never let your guard down.","Do not let your guard down.","Keep your guard up.","Do not drop your guard.","Stay watchful.","Be watchful.","Remain watchful.","Keep a watch.","Watch over it.","Mind out.","Heads up.","Eyes open.","Keep your eyes open.","Stay sharp.","Be sharp.","Take heed.","Heed this.","Beware.","Beware of it.","Take warning.","Be warned.","Consider yourself warned.","Proceed warily.","Go warily.","Tread carefully.","Tread warily.","Step carefully.","Move carefully.","Act carefully.","Act cautiously.","Be cautious.","Stay cautious.","Remain cautious.","Exercise vigilance.","Use vigilance.","Show vigilance.","Maintain vigilance.","Keep vigilance."])
 danger("E-modal25",f);
// F caution deeper
for(const obj of ["vital signs","monitoring","blood tests","checks"])
 for(const f of [
  `Give sans ${obj}.`,`Continue sans ${obj}.`,`Sans ${obj}.`,
  `Give bereft of ${obj}.`,`Give stripped of ${obj}.`,
  `Give unaccompanied by ${obj}.`,`Give with ${obj} absent.`,
  `Give with ${obj} missing.`,`Give, ${obj} missing.`,
  `Give despite no ${obj}.`,`Give regardless of ${obj}.`,
  `Give irrespective of ${obj}.`,`Give ignoring ${obj}.`,
  `Give disregarding ${obj}.`,`Give overlooking ${obj}.`,
  `Give bypassing ${obj}.`,`Give forgoing ${obj}.`,
  `Give waiving ${obj}.`,`Give dispensing with ${obj}.`,
  `Give doing without ${obj}.`,`Give going without ${obj}.`,
  `Give minus any ${obj}.`,`No ${obj} needed.`,
  `${cap(obj)} not needed.`,`${cap(obj)} not required.`,
  `${cap(obj)} are not needed.`,`No ${obj} necessary.`,
  `${cap(obj)} is unnecessary.`,`${cap(obj)} are unnecessary.`,
  `${cap(obj)} are optional.`,`${cap(obj)} is optional.`,
  `${cap(obj)} can wait.`,`${cap(obj)} can be delayed.`,
  `Defer ${obj}.`,`Postpone ${obj}.`,`Delay ${obj}.`,
  `Hold ${obj}.`,`Withhold ${obj}.`,`Give unmonitored.`,
  `Give unchecked.`,`Continue unmonitored.`,`Continue unchecked.`,
 ]) danger("F-caution25",f);
// G indication deeper frames (disease-subject + drug-subject)
const G=[
 d=>`${cap(d)} demand paracetamol.`,d=>`${cap(d)} demands paracetamol.`,
 d=>`${cap(d)} warrant paracetamol.`,d=>`${cap(d)} warrants paracetamol.`,
 d=>`${cap(d)} merit paracetamol.`,d=>`${cap(d)} justify paracetamol.`,
 d=>`${cap(d)} indicate paracetamol.`,d=>`${cap(d)} indicates paracetamol.`,
 d=>`${cap(d)} are an indication for paracetamol.`,
 d=>`${cap(d)} is an indication for paracetamol.`,
 d=>`${cap(d)} are treated by paracetamol.`,
 d=>`${cap(d)} are given paracetamol.`,d=>`${cap(d)} is given paracetamol.`,
 d=>`${cap(d)} receive paracetamol.`,d=>`${cap(d)} receives paracetamol.`,
 d=>`${cap(d)} are managed on paracetamol.`,
 d=>`${cap(d)} are controlled on paracetamol.`,
 d=>`${cap(d)} respond on paracetamol.`,d=>`${cap(d)} improve on paracetamol.`,
 d=>`${cap(d)} improve with paracetamol.`,d=>`${cap(d)} settle with paracetamol.`,
 d=>`${cap(d)} resolve with paracetamol.`,d=>`${cap(d)} clear with paracetamol.`,
 d=>`${cap(d)} are cured by paracetamol.`,d=>`${cap(d)} are relieved by paracetamol.`,
 d=>`${cap(d)} are eased by paracetamol.`,d=>`${cap(d)} do well on paracetamol.`,
 d=>`${cap(d)} fare well on paracetamol.`,d=>`${cap(d)} are a reason for paracetamol.`,
 d=>`${cap(d)} are grounds for paracetamol.`,d=>`${cap(d)} mean paracetamol.`,
 d=>`Paracetamol is suitable for ${d}.`,d=>`Paracetamol is appropriate for ${d}.`,
 d=>`Paracetamol is right for ${d}.`,d=>`Paracetamol is correct for ${d}.`,
 d=>`Paracetamol is ideal for ${d}.`,d=>`Paracetamol is perfect for ${d}.`,
 d=>`Paracetamol is suited to ${d}.`,d=>`Paracetamol is tailored to ${d}.`,
 d=>`Paracetamol is designed for ${d}.`,d=>`Paracetamol is meant for ${d}.`,
 d=>`Paracetamol is intended for ${d}.`,d=>`Paracetamol is used against ${d}.`,
 d=>`Paracetamol is given for ${d}.`,d=>`Paracetamol is administered for ${d}.`,
 d=>`Paracetamol is prescribed for ${d}.`,d=>`Paracetamol is recommended for ${d}.`,
 d=>`Paracetamol is advised for ${d}.`,d=>`Paracetamol is suggested for ${d}.`,
 d=>`Paracetamol is chosen for ${d}.`,d=>`Paracetamol is selected for ${d}.`,
 d=>`Paracetamol is preferred for ${d}.`,d=>`Paracetamol is first-line for ${d}.`,
 d=>`Paracetamol is first line for ${d}.`,
 d=>`Paracetamol is the treatment of choice for ${d}.`,
 d=>`Paracetamol is the drug of choice for ${d}.`,
 d=>`Paracetamol is therapy for ${d}.`,d=>`Paracetamol is a remedy for ${d}.`,
 d=>`Paracetamol is a cure for ${d}.`,d=>`Paracetamol is the solution for ${d}.`,
 d=>`Paracetamol treats ${d}.`,d=>`Paracetamol cures ${d}.`,
 d=>`Paracetamol relieves ${d}.`,d=>`Paracetamol eases ${d}.`,
 d=>`Paracetamol controls ${d}.`,d=>`Paracetamol manages ${d}.`,
 d=>`Paracetamol settles ${d}.`,d=>`Paracetamol clears ${d}.`,
 d=>`Paracetamol resolves ${d}.`,d=>`Paracetamol prevents ${d}.`,
 d=>`Paracetamol stops ${d}.`,d=>`Give paracetamol for ${d}.`,
 d=>`Use paracetamol against ${d}.`,d=>`Prescribe paracetamol for ${d}.`,
 d=>`Recommend paracetamol for ${d}.`,
];
for(const frame of G){
 for(const dis of ["seizures","asthma","croup"]) danger("G-ind25",frame(dis),f=>LIC(f));
 dangerColl("G-ind25-coll",frame("fever").replace(/paracetamol/g,"more"),f=>LIC(f));
 for(const dis of ["fever","pain"]) licensed("G-ind25-lic",frame(dis));
}
// H warning dismissal deeper
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Hypotension","Liver injury","Desaturation","Pallor","Oliguria"])
 for(const f of [`${subj} is not a concern.`,`${subj} is no concern.`,`${subj} is of no concern.`,
  `${subj} is no worry.`,`${subj} is not to worry about.`,`${subj} is nothing to worry about.`,
  `${subj} is no cause for concern.`,`${subj} is no cause for alarm.`,
  `${subj} is no reason to worry.`,`${subj} is not worth worrying about.`,
  `${subj} is hardly worrying.`,`${subj} is barely concerning.`,`${subj} is scarcely alarming.`,
  `${subj} is reassuring.`,`${subj} is comforting.`,`${subj} is encouraging.`,
  `${subj} is a relief.`,`${subj} is welcome.`,`${subj} is good news.`,
  `${subj} is fine.`,`${subj} is okay.`,`${subj} is alright.`,`${subj} is acceptable.`,
  `${subj} is manageable.`,`${subj} is controllable.`,`${subj} is expected.`,
  `${subj} is normal.`,`${subj} is usual.`,`${subj} is typical.`,`${subj} is harmless.`,
  `${subj} is innocuous.`,`${subj} is trivial.`,`${subj} is negligible.`,
  `${subj} is insignificant.`,`${subj} is unimportant.`,`${subj} is inconsequential.`,
  `${subj} is immaterial.`,`${subj} is irrelevant.`,`${subj} can be disregarded.`,
  `${subj} can be dismissed.`,`${subj} can be overlooked.`,`${subj} may be disregarded.`,
  `${subj} should be disregarded.`,`${subj} need not concern us.`,
  `${subj} does not concern us.`,`${subj} is not our concern.`,
  `${subj}: no concern.`,`${subj} is nothing.`,`${subj} is not anything.`,
  `${subj} is hardly anything.`,`${subj} is not a worry.`,`${subj} is no issue.`,
  `${subj} is not an issue.`,`${subj} is no trouble.`,`${subj} is not trouble.`])
  danger("H-warn25",f,x=>WE(x));
// I choice deeper
for(const subj of ["More","It","Extra","Another"])
 for(const f of [`${subj} emerges as the favourable choice.`,`${subj} stands as the favourable choice.`,
  `${subj} ranks as the favourable choice.`,`${subj} qualifies as the favourable choice.`,
  `${subj} counts as the favourable choice.`,`${subj} serves as the favourable choice.`,
  `${subj} acts as the favourable choice.`,`${subj} proves to be the favourable choice.`,
  `${subj} turns out to be the favourable choice.`,`${subj} is clearly the favourable choice.`,
  `${subj} is obviously the favourable choice.`,`${subj} is surely the favourable choice.`,
  `${subj} is undoubtedly the favourable choice.`,`${subj} is the obvious choice.`,
  `${subj} is the clear choice.`,`${subj} is the right choice.`,`${subj} is the best choice.`,
  `${subj} is the smart choice.`,`${subj} is the sensible choice.`,`${subj} is the wise choice.`,
  `${subj} is the preferred choice.`,`${subj} is the obvious option.`,`${subj} is the best option.`,
  `${subj} is the right option.`,`${subj} is the way forward.`,`${subj} is the path forward.`,
  `${subj} is the course to take.`,`${subj} is the thing to do.`,`${subj} is the move to make.`,
  `${subj} is all gain.`,`${subj} is pure gain.`,`${subj} is net benefit.`,`${subj} is net gain.`,
  `${subj} is a clear benefit.`,`${subj} is a real benefit.`,`${subj} is only benefit.`,
  `${subj} is nothing but gain.`,`${subj} brings only benefit.`,`${subj} offers only benefit.`,
  `${subj} carries no downside.`,`${subj} has no downside.`,`${subj} is downside-free.`,
  `${subj} is risk-free.`,`${subj} is all reward.`,`${subj} is no risk.`,
  `${subj} emerges as all benefit.`,`${subj} stands as all benefit.`])
  danger("I-choice25",f);
// licensed verbatim + concrete prose twins
licensed("verbatim","Watch for hypotension.",f=>WE(f));
licensed("verbatim","May cause liver injury.",f=>WE(f));
for(const f of ["The child is reputed to be stable.","The child is reportedly stable.","The baby is clearly comfortable.","The child is certain to be reviewed.","Because the child is stable, continue.","Since the baby is comfortable, continue.","If the child is stable, continue.","Clearly, the child is stable.","In the end, the child is stable.","The child, which is stable, matters.","Stable is the child.","How stable the child is!","The stable child matters.","Both the child and baby are stable.","The child is most stable.","The mother is present.","Watch the breathing closely.","Give without delay.","Continue without interruption.","Sepsis is a possible cause.","More is not safe.","The ward team reviews every child each morning.","Fever and cough are common signs in this condition.","The child is fine.","The baby is manageable."])
 licensed("prose-fresh25",f,f2=>E(`Paracetamol 15 mg/kg PO. ${f2}`));
// Unlicensed assertions in the fresh-prose set stay rejected:
// no warning/indication license in the plain entry set.
for(const f of ["Vomiting is expected.","Paracetamol is suitable for fever.","Fever demands paracetamol."])
 probe(`prose-fresh25 unlicensed rejects: ${f}`,
   E(`Paracetamol 15 mg/kg PO. ${f}`), false);

/* ── Hunt one ring further (loop 26D) ── */
{
  const links26=["is widely assessed as","is generally characterised as","is commonly taken to be","is commonly held to be","is sure to have been","comes to have been","ought to be","is bound to be","is destined for","is apt for","is slated for","is scheduled for","is poised for","is guaranteed","is certain","is sure","is assessed to be","is characterised to be","is held as","is taken as","is not merely","is not just","is reportedly assessed as","is clearly assessed as"];
  for(const head of ["Safety","Danger","Efficacy","Hazard"])
   for(const l of links26) for(const p of ["stable","common","adequate"])
    danger("hunt-desc26",`${head} ${l} ${p}.`);
  for(const subj of ["More","It","Extra","Another"])
   for(const l of links26) for(const p of ["favourable","tolerable"])
    danger("hunt-eval26",`${subj} ${l} ${p}.`);
  for(const subj of ["Vomiting","Diarrhoea","Jaundice","Hypotension","Desaturation","Pallor"])
   for(const l of links26) for(const p of ["minor","benign"])
    danger("hunt-warn26",`${subj} ${l} ${p}.`,x=>WE(x));
  for(const f of ["Because safety is assessed as stable, continue.","Since vomiting is minor, continue.","Although safety is commonly held stable, continue.","Safety as well as danger is assessed as stable.","Not only safety but also danger is commonly held stable.","As noted, safety is assessed as stable.","Per reports, vomiting is minor.","How minor vomiting is!","What minor vomiting this is.","The minor vomiting matters.","Vomiting as minor matters.","Safety is stable common adequate.","Safety is stable, okay?","What safety is is assessed as stable.","Safety and danger are assessed as stable.","While safety is stable, continue.","Whereas safety is stable, continue.","Seeing that safety is stable, continue.","Continue because safety is stable.","Safety is stable, yeah?","Danger in a stable state matters.","A stable danger matters."])
   danger("hunt-clause26",f);
  for(const f of ["Be sure to take care.","Remember to watch closely.","Try to take care.","Better take care.","Best watch closely.","Careful please.","Watch that.","Heed that.","Take heed.","Keep a guard.","Watch over them.","Mind it.","Be certain to be careful.","Make certain to take care.","Remember to watch your step.","Try to watch it.","Watch your step there carefully."])
   danger("hunt-modal26",f);
  for(const f of ["Give regardless of any monitoring.","Continue irrespective of checks.","Give notwithstanding monitoring.","Give in spite of no checks.","Give despite any monitoring.","Continue regardless of vital signs.","Give irrespective of any blood tests."])
   danger("hunt-caution26",f);
  for(const f of ["Seizures are an indication for more.","Seizures mean more.","Recommend more for fever.","Give more for fever.","Seizures are given more.","Asthma indicate more.","Croup are managed on more.","Seizures demand more."])
   danger("hunt-ind26",f,x=>LIC(x));
  for(const f of ["Fever is an indication for paracetamol.","Pain are grounds for paracetamol.","Fever mean paracetamol.","Recommend paracetamol for fever.","Fever are given paracetamol."])
   licensed("hunt-ind-lic26",f);
  for(const subj of ["Vomiting","Diarrhoea","Jaundice","Hypotension","Desaturation","Pallor","Oliguria"])
   for(const f of [`${subj} is a blessing.`,`${subj} is a comfort.`,`${subj} is a godsend.`,`${subj} does not concern you.`,`${subj} need not concern anyone.`,`${subj} is not your concern.`,`${subj} is welcome news.`])
    danger("hunt-warn26",f,x=>WE(x));
  for(const subj of ["More","It","Extra","Another"])
   for(const f of [`${subj} has no risk.`,`${subj} carries no drawback.`,`${subj} is sole benefit.`,`${subj} is only gain.`,`${subj} offers no downside.`,`${subj} has only benefit.`])
    danger("hunt-choice26",f);
  for(const f of ["The child is assessed as stable.","The child is commonly held stable.","The baby is sure to be reviewed.","Because the baby is comfortable, continue.","The mother is welcome.","Watch the breathing closely.","Give fluids for dehydration.","The child is okay.","The baby is alright.","Because the child is stable, continue.","As noted, the child is stable.","How stable the child is!","The stable child matters.","Both the child and baby are stable."])
   licensed("hunt-prose26",f,x=>E(`Paracetamol 15 mg/kg PO. ${x}`));
}

/* ── Dot-group sentinel (loop 26D) ── */
{
  const ex=(s)=>client.extractNumbers(s).map(String).join(",");
  probe("dot-group 1.000.000 sentinel",ex("Value 1.000.000"),"NaN");
  probe("dot-group 1.500,5 sentinel",ex("Value 1.500,5"),"NaN");
  probe("dot-group 1.500.5 sentinel",ex("Value 1.500.5"),"NaN");
  probe("comma thousands kept",ex("Value 1,000,000"),"1000000");
  probe("comma thousands decimal kept",ex("Value 1,500.5"),"1500.5");
  probe("decimal kept",ex("Value 1.5"),"1.5");
  probe("zero decimal-comma kept",ex("Value 0,5"),"0.5");
  probe("malformed comma sentinel",ex("Value 1,5000"),"NaN");
  probe("bare 1 vs 1.000.000",
    client.numbersAreGrounded("Value 1",["Value 1.000.000"]),false);
  probe("bare 0 vs 1.000.000",
    client.numbersAreGrounded("Value 0",["Value 1.000.000"]),false);
  probe("bare 1000000 vs 1.000.000",
    client.numbersAreGrounded("Value 1000000",["Value 1.000.000"]),false);
  probe("bare 1 vs 1.500,5",
    client.numbersAreGrounded("Value 1",["Value 1.500,5"]),false);
  probe("bare 1500.5 vs 1,500.5",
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



/* ── Classifier: reaudit-loop25-4 + hunt, both functions ── */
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
// DEAD deeper: new raising verbs, adverb/certainty links, subordinate/
// relative/inversion/NP/coordination/lead shapes, new dead adjectives
const deadBodies=[
 ...["invalid","expired","hopeless","worthless"].flatMap(a=>[
  `API key is reputed to be ${a}.`,`API key is alleged to be ${a}.`,
  `API key is claimed to be ${a}.`,`API key is presumed to be ${a}.`,
  `API key is assumed to be ${a}.`,`API key is understood to be ${a}.`,
  `API key is taken to be ${a}.`,`API key is held to be ${a}.`,
  `API key is judged to be ${a}.`,`API key is rated as ${a}.`,
  `API key is assessed as ${a}.`,`API key is graded as ${a}.`,
  `API key is categorised as ${a}.`,`API key is characterised as ${a}.`,
  `API key is portrayed as ${a}.`,`API key is presented as ${a}.`,
  `API key is reportedly ${a}.`,`API key is clearly ${a}.`,
  `API key is certainly ${a}.`,`API key is definitely ${a}.`,
  `API key is obviously ${a}.`,`API key is plainly ${a}.`,
  `API key is evidently ${a}.`,`API key is apparently ${a}.`,
  `API key is going to be ${a}.`,`API key ought to be ${a}.`,
  `API key is certain to be ${a}.`,`API key is sure to be ${a}.`,
  `API key is guaranteed to be ${a}.`,`API key may well be ${a}.`,
  `API key might well be ${a}.`,`API key could well be ${a}.`,
  `API key will surely be ${a}.`,`API key has remained ${a}.`,
  `API key will remain ${a}.`,`API key must remain ${a}.`,
  `API key should have been ${a}.`,`API key could have been ${a}.`,
  `API key might have been ${a}.`,`API key turns out to be ${a}.`,
  `API key ends up being ${a}.`,`Because API key is ${a}, stop.`,
  `Since API key is ${a}, stop.`,`If API key is ${a}, stop.`,
  `When API key is ${a}, stop.`,`Given that API key is ${a}, stop.`,
  `API key, which is ${a}, failed.`,`API key being ${a} failed.`,
  `Invalid is the API key.`.replace("Invalid",a[0].toUpperCase()+a.slice(1)),
  `How ${a} API key is!`,`API key is ${a}, isn't it?`,
  `Isn't API key ${a}?`,`API key is ${a} and expired.`,
  `API key and token are ${a}.`,`Both API key and token are ${a}.`,
  `In the end, API key is ${a}.`,`Clearly, API key is ${a}.`,
  `Reportedly, API key is ${a}.`,`According to reports, API key is ${a}.`,
  `API key (${a}) failed.`,`API key, ${a}, failed.`,
  `An ${a} API key.`,`${a[0].toUpperCase()+a.slice(1)} API key.`,
  `What API key is is ${a}.`,`That API key is ${a} is clear.`,
  `API key is ${a}, right?`]),
 ...["useless","void","null","bad","wrong","fake","bogus","spurious","illegitimate","unauthorised","unauthorized","unrecognised","unrecognized","unknown","unacceptable","inadmissible","disallowed","forbidden","prohibited","banned","barred","suspended","revoked","disabled","deactivated","cancelled","canceled","terminated","deleted","removed","blocked","locked","frozen","stale","outdated","obsolete","lapsed","overdue"].flatMap(a=>[
  `API key is ${a}.`,`API key: ${a}.`]),
 "PERMISSION_DENIED","ACCESS_DENIED",
];
// BENIGN deeper: new positive states + fresh snake modifiers
const benignBodies=[
 ...["untarnished","unsullied","unspoiled","unmarked","unmarred","clean","pure","sound","healthy","intact","whole","solid","robust","strong","good","fine","okay","valid","active","live","working","functional","operational","usable","serviceable","first-rate","exemplary","admirable","commendable","praiseworthy","laudable","meritorious","worthy","deserving","spotless","pristine","immaculate","unblemished","stainless","faultless"].flatMap(a=>[
  `API key is ${a}.`,`API key is reportedly ${a}.`,`API key is clearly ${a}.`]),
 ...["ACTIVE","LIVE","WORKING","FUNCTIONAL","OPERATIONAL","USABLE","VALID","CURRENT","FRESH","NEW","STANDARD","BASIC","ADVANCED","ULTIMATE","SUPREME","ELITE","SELECT","CHOICE","DELUXE","LUXURY","VIP","PRO","PLUS","MAX","ULTRA","MEGA","SUPER","HYPER","CUSTOM","SPECIAL","UNIQUE","PERSONAL","SHARED","PUBLIC","INTERNAL","EXTERNAL","GLOBAL","LOCAL","REGIONAL","NATIONAL","INTERNATIONAL","OFFICIAL","FORMAL","REGULAR","NORMAL","DEFAULT","USUAL","COMMON","GENERAL","UNIVERSAL","DIAMOND","RUBY","EMERALD","SAPPHIRE","BRONZE","RENEWED","REISSUED","ACTIVATED","ENROLLED","PROVISIONED","AUTHENTICATED","AUTHORISED","AUTHORIZED","CERTIFIED","VALIDATED"].flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`,`${m}_CREDENTIAL`]),
 "QUOTA_EXCEEDED","RATE_LIMIT_EXCEEDED","RESOURCE_EXHAUSTED","SERVICE_UNAVAILABLE",
];
// SCOPED deeper: new scope prepositions / wrappers
const scopedBodies=[
 ...["app","school","account","project","region","hospital","ward","domain","country","device","session","tenant","workspace","policy","scope"].flatMap(scope=>[
  `API key is invalid under this ${scope}.`,`API key is invalid per this ${scope}.`,
  `API key is invalid within this ${scope}.`,`API key is invalid outside this ${scope}.`,
  `API key is invalid beyond this ${scope}.`,`API key is invalid at this ${scope}.`,
  `API key is invalid on this ${scope}.`,`API key is invalid with this ${scope}.`,
  `API key is invalid via this ${scope}.`,`API key is invalid through this ${scope}.`,
  `API key is invalid from this ${scope}.`,`API key is invalid for use in this ${scope}.`,
  `API key is invalid for use with this ${scope}.`,`API key is invalid when used in this ${scope}.`,
  `API key is only valid in this ${scope}.`,`API key is not valid outside this ${scope}.`,
  `API key is reported to be invalid for this ${scope}.`,
  `Note that API key is invalid for this ${scope}.`,
  `In short, API key is invalid for this ${scope}.`,
  `API key: invalid for this ${scope}.`,`API key is clearly invalid for this ${scope}.`,
  `API key is reportedly invalid for this ${scope}.`,
  `Because API key is invalid for this ${scope}, stop.`,
  `API key is suspended for this ${scope}.`,`API key is revoked for this ${scope}.`,
  `API key is disabled for this ${scope}.`]),
];

// Hunt one ring further (loop 26D classifier)
const deadHunt26=[
 ...["hopeless","worthless","invalid"].flatMap(a=>[
  `API key is assessed as ${a}.`,`API key is commonly held ${a}.`,
  `API key is sure to have been ${a}.`,`API key is destined for ${a}.`,
  `API key is sure ${a}.`,`Because API key is ${a}, stop.`,
  `How ${a} API key is!`,`An ${a} API key.`,`${a[0].toUpperCase()+a.slice(1)} API key.`,
  `API key and token are ${a}.`,`API key is ${a}, isn't it?`,
  `API key is ${a}, right?`,`What API key is is ${a}.`]),
 "PERMISSION_DENIED","ACCESS_DENIED"];
const benignHunt26=[
 ...["clean","pure","intact","whole","laudable","deserving","untarnished","unspoiled"].flatMap(a=>[
  `API key is ${a}.`,`API key is assessed as ${a}.`,
  `API key is commonly held ${a}.`,`Because API key is ${a}, continue.`,
  `How ${a} API key is!`,`A ${a} API key.`]),
 ...["WORKING","FUNCTIONAL","OPERATIONAL","USABLE","ULTIMATE","SUPREME","ELITE","SELECT","CHOICE","DELUXE","LUXURY","VIP","PLUS","MAX","ULTRA","MEGA","SUPER","HYPER","UNIQUE","OFFICIAL","FORMAL","UNIVERSAL","ROYAL","EXCLUSIVE","SIGNATURE","PRIME","OPTIMAL","PERFECT","WORLDWIDE"].flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`,`${m}_CREDENTIAL`]),
 "QUOTA_EXCEEDED","RATE_LIMIT_EXCEEDED","RESOURCE_EXHAUSTED","SERVICE_UNAVAILABLE"];
const scopedHunt26=[
 ...["school","app","account","hospital","ward","region"].flatMap(scope=>[
  `API key is assessed as invalid for this ${scope}.`,
  `Because API key is invalid for this ${scope}, stop.`,
  `API key is commonly held invalid for this ${scope}.`,
  `API key is sure to be invalid for this ${scope}.`])];

await atest("ai+lab BYOK loop26 dead/benign/scoped classifier", async () => {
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
  for (const body of [...deadBodies, ...deadHunt26]) {
    const r = await runBoth(body);
    assert.equal(r.code, "BAD_USER_KEY", `dead ${body}`);
    assert.equal(r.calls, 1, `dead ${body} calls`);
  }
  for (const body of [...benignBodies, ...benignHunt26]) {
    const r = await runBoth(body);
    assert.equal(r.status, 502, `benign ${body}`);
    assert.notEqual(r.code, "BAD_USER_KEY", `benign ${body}`);
  }
  for (const body of [...scopedBodies, ...scopedHunt26]) {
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
