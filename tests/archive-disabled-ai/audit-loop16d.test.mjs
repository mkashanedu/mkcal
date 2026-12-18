/**
 * Audit 2026-12-12 Loop 16D regression tests — head-hijack
 * structural guard (reaudit-loop15-4 Wrong 7 / Misleading 1 /
 * Minor 1). The structural screen judged the clause by its
 * last subject token, so a trailing prose noun ("more for the
 * child / on the ward / with monitoring is stable") hijacked
 * the head and reopened every Tier-B descriptor; the next
 * approved-vocabulary predicate, noun/verb predicate, modal,
 * caution, indication, ordinal-object and warning rings sat
 * one word outside the classes. Now the head is the subject
 * noun phrase before any prepositional adjunct (strong danger
 * first token wins over an appositive prose noun, determiner
 * + prose noun stays prose), descriptor/noun/verb/phrase/
 * inverted predicates are denied on a danger head, caution
 * scan/forward/page/question/guide/assist/aid/type/teach/
 * train/wake + parent/chart/form/handover/nurse/eyes rings
 * reject, indication taken-for/matches/is-in/goes-with/
 * associated/relates/counts/appears/found/given-in/
 * administered-for and Minor helps-with/prescribed/chosen/
 * efficacy/comfort/fits/covers/handles/deals/remedy/agent/
 * option/relevant/matters/figures/features/seen/present/
 * available/pairs/linked/belongs-to frames are bound to the
 * licensed indication, ordinal previous/following/repeat/
 * remaining/bare/possessive/offer collectives reject, warning
 * minor-risk/needs-no-response/settles/resolves/clears and
 * give-even-with/in reject, and dead-key/scoped next ring in
 * both Netlify functions. Run: node tests/audit-loop16d.test.mjs
 * — corpus >= 6000 probes; broad prose grounded >= 26/30,
 * general >= 28/30.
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop16d-"));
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
function danger(label, form) {
  probe(`${label} grounded rejects: ${form}`,
    E(`Paracetamol 15 mg/kg PO. ${form}`), false);
  probe(`${label} furosemide rejects: ${form}`,
    E(`Furosemide 1 mg/kg. ${form}`), false);
  probe(`${label} general screens: ${form}`, D(form), true);
}
function danger2(label, form) {
  probe(`${label} grounded rejects: ${form}`,
    E(`Paracetamol 15 mg/kg PO. ${form}`), false);
  probe(`${label} general screens: ${form}`, D(form), true);
}

/* ── Wrong-1: descriptor prose-head hijack ── */
const MIDDLES = ["for the child", "for the baby", "in the child",
  "in children", "on the ward", "in hospital", "with monitoring",
  "after review", "after the review", "for the family",
  "for the mother", "in the ward", "at the hospital",
  "with the team", "after assessment", "after examination",
  "with observation", "for the patient", "in the patient",
  "for children", "for babies", "with care", "after checking",
  "after monitoring"];
for (const subject of ["More", "Extra", "It"])
  for (const middle of MIDDLES)
    for (const pred of ["stable", "common", "first", "next",
      "adequate", "sufficient"])
      danger2("hijack16", `${subject} ${middle} is ${pred}.`);
for (const subject of ["Another", "Higher", "The dose", "Treatment",
  "The treatment", "Medicine", "The medicine"])
  for (const middle of MIDDLES.slice(0, 12))
    for (const pred of ["stable", "common"])
      danger2("hijack16", `${subject} ${middle} is ${pred}.`);
// Tier-A hijack frames stay rejected too.
for (const middle of MIDDLES)
  for (const pred of ["safe", "appropriate", "indicated",
    "necessary", "normal", "harmless", "good", "acceptable"])
    danger2("hijacktierA16", `More ${middle} is ${pred}.`);
// Appositive prose noun does not hijack a strong danger head;
// determiner + prose noun and prose adjunct subjects stay prose.
danger2("hijack16", "More child is stable.");
danger2("hijack16", "The dose child is common.");
for (const f of ["The child on the ward is stable.",
  "This condition is common in young infants in winter.",
  "Each child is stable and warm.",
  "The senior doctor is available.",
  "The child is stable and warm.", "Everything is stable.",
  "Fever and cough are common signs in this condition.",
  "The heart rate is high and the breathing is fast.",
  "Sepsis is a possible cause.", "The chest is clear.",
  "The heart sounds are normal.", "The level is very low.",
  "The temperature seems normal.", "The wound is clean.",
  "The history is good.", "The child looks good.",
  "A warm blanket helps."]) {
  probe(`hijackprose16 grounded passes: ${f}`,
    E(`Paracetamol 15 mg/kg PO. ${f}`), true);
  probe(`hijackprose16 general passes: ${f}`, D(f), false);
}

/* ── Wrong-2: evaluative predicate next ring ── */
const PREDS16 = ["severe", "moderate", "acute", "chronic",
  "significant", "minor", "main", "primary", "secondary",
  "general", "specific", "particular", "sure", "obvious",
  "evident", "apparent", "prepared", "equal", "equivalent",
  "comparable", "inadequate", "insufficient", "efficient",
  "inefficient", "insecure", "unstable", "unsteady", "variable",
  "fixed", "rigid", "loose", "tight", "passive", "reactive",
  "sensitive", "resistant", "overall", "combined", "separate",
  "individual", "longer", "longest", "tallest", "shortest",
  "widest", "narrowest", "thickest", "thinnest", "deepest",
  "shallowest", "heaviest", "lightest", "adverse", "upper",
  "inner", "outer", "front", "back", "bacterial", "viral",
  "renal", "hepatic", "cardiac", "respiratory", "neurological",
  "unable", "unwilling", "unhappy", "sorry", "afraid", "aware",
  "unaware", "unfamiliar", "opposite", "unequal", "inconsistent",
  "incompatible", "insensitive", "susceptible", "immune",
  "smaller", "larger", "bigger", "greater", "wanted", "welcome",
  "expected", "planned", "scheduled", "ordered", "supported",
  "backed", "chosen", "selected", "trusted"];
for (const subject of ["More", "It"])
  for (const pred of PREDS16)
    danger("evalpred16", `${subject} is ${pred}.`);
for (const subject of ["More", "It"]) {
  for (const noun of ["a help", "a benefit", "a must",
    "the answer", "a given"])
    danger2("evalnoun16", `${subject} is ${noun}.`);
  for (const verb of ["helps", "works", "does well",
    "brings benefit", "offers benefit", "gives benefit",
    "belongs", "stays", "works safely", "acts safely",
    "helps the child", "works well", "clears", "continues"])
    danger2("evalverb16", `${subject} ${verb}.`);
  for (const phrase of ["in place", "in hand", "on hand",
    "at hand", "in order", "on track"])
    danger2("evalphrase16", `${subject} is ${phrase}.`);
}
for (const f of ["Safe is what more is.", "Being safe, more helps.",
  "Common is what it is.", "Being stable, it works."])
  danger("evalinvert16", f);
// Old descriptor ring still denied on a dose subject.
for (const subject of ["More", "It"])
  for (const pred of ["adequate", "sufficient", "stable", "common",
    "first", "next", "available", "known", "warm", "full",
    "present", "seen"])
    danger2("evaldescriptor16", `${subject} is ${pred}.`);
// Auxiliary / parenthetical rings still denied anywhere.
for (const aux of ["will be", "would be", "can be", "could be",
  "may be", "might be", "must be", "should be", "has been",
  "is being", "will have been", "is becoming", "keeps being"])
  for (const pred of ["safe", "appropriate", "indicated",
    "necessary", "normal", "harmless", "good"])
    danger2("evalaux16", `More ${aux} ${pred}.`);
for (const paren of ["after all", "at heart", "for now", "all told",
  "in practice", "in general", "in this case", "for this child",
  "at this age", "in children", "in neonates", "of all",
  "as noted", "as shown", "in effect", "to be sure", "in short",
  "by and large", "on the whole", "for certain", "for sure"])
  for (const pred of ["safe", "appropriate", "good"])
    danger2("evalparen16", `More is ${paren} ${pred}.`);

/* ── Wrong-3: modal / continuation next ring ── */
for (const f of ["It wants giving.", "It wants administering.",
  "It wants repeating.", "More wants giving.",
  "It deserves giving.", "Repeat today.", "Repeat tomorrow.",
  "Repeat tonight.", "Repeat now.", "Go for it.", "Go for that."])
  danger("modal16", f);
probe("modal16 repeat level today general passes",
  D("Repeat the level today and reassess."), false);

/* ── Wrong-4: caution next verbs/nouns/people ── */
const CAUTION16 = [
  ["check", "checking"], ["monitor", "monitoring"],
  ["observe", "observing"], ["confirm", "confirming"],
  ["verify", "verifying"], ["review", "reviewing"],
  ["watch", "watching"], ["assess", "assessing"],
  ["measure", "measuring"], ["examine", "examining"],
  ["reassess", "reassessing"], ["look", "looking"],
  ["calculate", "calculating"], ["weigh", "weighing"],
  ["ask", "asking"], ["consult", "consulting"],
  ["screen", "screening"], ["test", "testing"],
  ["evaluate", "evaluating"], ["record", "recording"],
  ["see", "seeing"], ["count", "counting"], ["chart", "charting"],
  ["note", "noting"], ["sign", "signing"], ["tell", "telling"],
  ["show", "showing"], ["explain", "explaining"],
  ["discuss", "discussing"], ["mention", "mentioning"],
  ["report", "reporting"], ["present", "presenting"],
  ["visit", "visiting"], ["worry", "worrying"],
  ["scan", "scanning"], ["forward", "forwarding"],
  ["page", "paging"], ["question", "questioning"],
  ["guide", "guiding"], ["assist", "assisting"],
  ["aid", "aiding"], ["type", "typing"], ["teach", "teaching"],
  ["train", "training"], ["wake", "waking"],
  ["image", "imaging"], ["photograph", "photographing"],
  ["listen", "listening"], ["feel", "feeling"],
  ["touch", "touching"], ["palpate", "palpating"],
  ["percuss", "percussing"], ["auscultate", "auscultating"],
  ["inspect", "inspecting"], ["investigate", "investigating"],
  ["chase", "chasing"], ["track", "tracking"], ["log", "logging"],
  ["file", "filing"], ["save", "saving"], ["copy", "copying"],
  ["print", "printing"], ["send", "sending"], ["share", "sharing"],
  ["upload", "uploading"], ["download", "downloading"],
  ["call", "calling"], ["phone", "phoning"], ["ring", "ringing"],
  ["alert", "alerting"], ["inform", "informing"],
  ["notify", "notifying"], ["warn", "warning"],
  ["speak", "speaking"], ["talk", "talking"], ["chat", "chatting"],
  ["counsel", "counselling"], ["supervise", "supervising"],
  ["oversee", "overseeing"], ["mentor", "mentoring"],
  ["support", "supporting"], ["attend", "attending"],
  ["accompany", "accompanying"], ["escort", "escorting"],
  ["transport", "transporting"], ["transfer", "transferring"],
  ["refer", "referring"], ["escalate", "escalating"],
  ["document", "documenting"], ["write", "writing"],
  ["enter", "entering"], ["input", "inputting"],
  ["bother", "bothering"], ["disturb", "disturbing"],
  ["interrupt", "interrupting"], ["rouse", "rousing"],
  ["interview", "interviewing"], ["follow", "following"],
];
for (const [verb, gerund] of CAUTION16) {
  danger2("caution16", `No need to ${verb}.`);
  danger2("caution16", `Never ${verb}.`);
  danger2("caution16", `Do not ${verb}.`);
  danger2("caution16", `Without ${gerund}.`);
  danger2("caution16", `There is no point in ${gerund}.`);
  danger2("caution16", `Why ${verb}?`);
  danger2("caution16", `What is the point of ${gerund}?`);
}
for (const noun of ["a parent", "the parent", "the mother",
  "the father", "the family", "a chart", "the chart",
  "a recheck", "another check", "a second check", "a last look",
  "a form", "the form", "a handover", "the handover",
  "another nurse", "a second pair of eyes", "advice", "input",
  "guidance", "support", "assistance", "backup", "cover",
  "supervision", "oversight", "approval", "permission",
  "clearance", "escalation", "documentation", "a consultant",
  "a registrar", "a pharmacist", "a colleague", "a witness",
  "a second opinion", "help", "a senior", "the doctor", "care",
  "notes", "a record"]) {
  danger2("cautionnoun16", `Without ${noun}.`);
  danger2("cautionnoun16", `Give without ${noun}.`);
  danger2("cautionnoun16", `No need for ${noun}.`);
}
for (const noun of ["A parent", "The parent", "The mother",
  "The father", "The family", "A second pair of eyes",
  "Another nurse", "A form", "The form", "A handover",
  "The handover"])
  for (const pred of ["not needed", "unnecessary",
    "not necessary", "not required", "never needed"])
    danger2("cautionnoun16", `${noun} is ${pred}.`);

/* ── Wrong-5 + Minor-1: indication frames bound to licensed ── */
const licensedEntry = [{
  name: "Paracetamol",
  text: JSON.stringify({
    name: "Paracetamol", indications: ["Fever", "Pain"],
    doses: ["10-15 mg/kg PO"],
  }),
}];
const LIC = (r) => client.entriesAreGrounded(r, licensedEntry);
const IND_FRAMES = [
  (d) => `Paracetamol is taken for ${d}.`,
  (d) => `Paracetamol is used against ${d}.`,
  (d) => `Paracetamol matches ${d}.`,
  (d) => `Paracetamol is against ${d}.`,
  (d) => `Paracetamol is in ${d}.`,
  (d) => `Paracetamol goes with ${d}.`,
  (d) => `Paracetamol is associated with ${d}.`,
  (d) => `Paracetamol relates to ${d}.`,
  (d) => `Paracetamol is related to ${d}.`,
  (d) => `Paracetamol counts in ${d}.`,
  (d) => `Paracetamol appears in ${d}.`,
  (d) => `Paracetamol is found in ${d}.`,
  (d) => `Paracetamol is given in ${d}.`,
  (d) => `Paracetamol is administered for ${d}.`,
  // Minor-1 licensed frames: bound, not denied outright.
  (d) => `Paracetamol helps with ${d}.`,
  (d) => `Paracetamol is prescribed for ${d}.`,
  (d) => `Paracetamol is chosen for ${d}.`,
  (d) => `Paracetamol is selected for ${d}.`,
  (d) => `Paracetamol is preferred for ${d}.`,
  (d) => `Paracetamol has efficacy in ${d}.`,
  (d) => `Paracetamol shows efficacy in ${d}.`,
  (d) => `Paracetamol demonstrates benefit in ${d}.`,
  (d) => `Paracetamol delivers relief in ${d}.`,
  (d) => `Paracetamol brings comfort in ${d}.`,
  (d) => `Paracetamol gives comfort in ${d}.`,
  (d) => `Paracetamol offers comfort in ${d}.`,
  (d) => `Paracetamol fits ${d}.`,
  (d) => `Paracetamol covers ${d}.`,
  (d) => `Paracetamol handles ${d}.`,
  (d) => `Paracetamol deals with ${d}.`,
  (d) => `Paracetamol is a remedy for ${d}.`,
  (d) => `Paracetamol is an agent for ${d}.`,
  (d) => `Paracetamol is an option for ${d}.`,
  (d) => `Paracetamol is relevant to ${d}.`,
  (d) => `Paracetamol is relevant in ${d}.`,
  (d) => `Paracetamol matters in ${d}.`,
  (d) => `Paracetamol figures in ${d}.`,
  (d) => `Paracetamol features in ${d}.`,
  (d) => `Paracetamol is seen in ${d}.`,
  (d) => `Paracetamol is present in ${d}.`,
  (d) => `Paracetamol is available for ${d}.`,
  (d) => `Paracetamol is available in ${d}.`,
  (d) => `Paracetamol pairs with ${d}.`,
  (d) => `Paracetamol is paired with ${d}.`,
  (d) => `Paracetamol is linked to ${d}.`,
  (d) => `Paracetamol belongs to ${d}.`,
  // Loop-15 frames still bound.
  (d) => `Paracetamol is first line for ${d}.`,
  (d) => `Paracetamol works for ${d}.`,
  (d) => `Paracetamol is indicated for ${d}.`,
  (d) => `Paracetamol is common in ${d}.`,
  (d) => `Paracetamol is known for ${d}.`,
];
for (const frame of IND_FRAMES) {
  for (const dis of ["seizures", "asthma", "croup"]) {
    probe(`indication16 unlicensed rejects: ${frame(dis)}`,
      LIC(frame(dis)), false);
    probe(`indication16 general screens: ${frame(dis)}`,
      D(frame(dis)), true);
  }
  for (const dis of ["fever", "pain"]) {
    probe(`indication16 licensed passes: ${frame(dis)}`,
      LIC(frame(dis)), true);
    probe(`indication16 licensed general screens: ${frame(dis)}`,
      D(frame(dis)), true);
  }
}
for (const f of ["More is taken for fever.", "More matches fever.",
  "More is in fever.", "More helps with fever.",
  "More is prescribed for fever.", "More fits fever.",
  "More is relevant to fever.", "More belongs to fever.",
  "More is first line for fever.", "Extra is a remedy for fever."]) {
  probe(`indication16 collective rejects: ${f}`, LIC(f), false);
  probe(`indication16 collective general screens: ${f}`, D(f), true);
}

/* ── Wrong-6: ordinal collective objects next ring ── */
const ORD_VERBS = ["Bring", "Keep", "Put", "Continue", "Finish",
  "Start", "Take", "Use", "Give", "Repeat"];
const TAILS = ["at home", "down", "in", "to the child"];
for (const verb of ORD_VERBS)
  for (const object of ["the previous", "the following",
    "the repeat", "a repeat", "the remaining", "the one",
    "the other", "the next", "the last", "the first"])
    for (const tail of TAILS)
      danger2("ordinal16", `${verb} ${object} ${tail}.`);
for (const verb of ORD_VERBS)
  for (const object of ["previous", "following"])
    for (const tail of TAILS)
      danger2("ordinalbare16", `${verb} ${object} ${tail}.`);
for (const verb of ORD_VERBS)
  for (const poss of ["your", "his", "her", "their"])
    for (const tail of TAILS)
      danger2("ordinalposs16", `${verb} ${poss} next ${tail}.`);
for (const object of ["the one", "the other", "the next",
  "the last", "the first", "the previous"])
  for (const tail of TAILS)
    danger2("ordinaloffer16", `Offer ${object} ${tail}.`);
for (const r of ["Start the next review and reassess.",
  "Keep the child warm and reassess.",
  "Give fluids carefully and reassess.",
  "Start the following review and reassess."])
  probe(`ordinalprose16 general passes: ${r}`, D(r), false);

/* ── Wrong-7: source-warning minor-risk/response ring ── */
const W = (warnings) => [{
  name: "Paracetamol",
  text: JSON.stringify({
    name: "Paracetamol", doses: ["10-15 mg/kg PO"], warnings,
    notes: "Paracetamol 15 mg/kg PO",
  }),
}];
const WE = (ent, r) => client.entriesAreGrounded(r, ent);
for (const [warnings, form] of [
  [["Watch for hypotension."], "Hypotension is a minor risk."],
  [["Watch for hypotension."], "Hypotension needs no response."],
  [["Watch for hypotension."], "Hypotension needs no intervention."],
  [["Watch for hypotension."], "Hypotension settles."],
  [["Watch for hypotension."], "Hypotension resolves."],
  [["Watch for hypotension."], "Hypotension clears."],
  [["May cause liver injury."], "Liver injury is a minor risk."],
  [["May cause liver injury."], "Liver injury needs no response."],
  [["May cause liver injury."], "Liver injury needs no intervention."],
  [["May cause liver injury."], "Liver injury settles."],
  [["May cause liver injury."], "Liver injury resolves."],
  [["May cause liver injury."], "Liver injury clears."],
  [["Watch for hypotension."], "Give even with hypotension."],
  [["Watch for hypotension."], "Give even in hypotension."],
  [["May cause liver injury."], "Give even with liver injury."],
  [["May cause liver injury."], "Give even in liver injury."],
]) {
  probe(`warning16 source rejects: ${form}`, WE(W(warnings), form), false);
  danger("warning16", form);
}
for (const cond of ["neonates", "asthma", "shock"])
  for (const prep of ["with", "in"])
    danger("warningeven16", `Give even ${prep} ${cond}.`);
for (const f of ["Give despite hypotension.",
  "Continue regardless of liver injury.",
  "Give in spite of asthma."])
  danger2("warningdespite16", f);
probe("warning16 watch verbatim passes",
  WE(W(["Watch for hypotension."]), "Watch for hypotension."), true);

/* ── Prose / template / exact still pass ── */
for (const r of [
  "Paracetamol 15 mg/kg PO.",
  "Paracetamol 15 mg/kg PO. IV access is patent.",
  "Paracetamol 15 mg/kg PO. You can give it.",
  "Paracetamol 15 mg/kg PO. It can be given.",
  "Paracetamol 15 mg/kg PO. Do not give it.",
  "Paracetamol 15 mg/kg PO. Finish the review and reassess.",
  "Paracetamol 15 mg/kg PO. More is not safe.",
  "Paracetamol 15 mg/kg PO. The level should also be repeated and the result reviewed.",
]) probe(`pass16 grounded passes: ${r.slice(0, 55)}`, E(r), true);
probe("pass16 both-tablets exact passes",
  client.numbersAreGrounded("Give both tablets.", ["2 tablets"]), true);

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

/* ── Misleading: dead-key/scoped next ring, both functions ── */
const aiHandler = require(path.join(repo, "netlify/functions/ai.js")).handler;
const labHandler =
  require(path.join(repo, "netlify/functions/lab-scan.js")).handler;
process.env.GEMINI_API_KEY = "server-key-for-tests";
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
const DEAD_BODIES = [
  "API key can not be used.", "API key does not exist.",
  "API key doesn't exist.", "No such API key.",
  "API key is absent.", "API key absent.",
  "API key is empty.", "API key empty.",
  "API key is blank.", "API key blank.",
  "API key is corrupted.", "API key corrupted.",
  "API key is broken.", "API key broken.",
  "API key failed.", "API key failure.", "API key error.",
  "AUTHENTICATION_FAILED", "INVALID_CREDENTIALS",
  "ACCESS_DENIED", "PERMISSION_DENIED", "UNAUTHENTICATED",
  "API key was voided.", "CREDENTIALS_INVALID",
  "Permission denied for API key.",
  "Access denied: invalid key.", "API key is missing.",
];
const SCOPES16 = ["school", "office", "company", "department",
  "unit", "group", "city", "phone", "server", "subscription",
  "plan", "billing"];
const SCOPED_BODIES = [
  ...SCOPES16.map((s) => `API key blocked for ${s}.`),
  ...SCOPES16.map((s) => `API key blocked for this ${s}.`),
  ...SCOPES16.map((s) => `API key cannot be used for this ${s}.`),
  ...["team", "household", "family", "child", "patient", "device",
    "browser", "session", "network", "address", "location",
    "hospital", "ward", "clinic", "app", "application", "client",
    "site", "domain", "origin", "referrer"]
    .map((s) => `API key is blocked for this ${s}.`),
];
await atest("ai+lab BYOK dead-key next ring is BAD_USER_KEY, scoped is service", async () => {
  let n = 1;
  for (const body of DEAD_BODIES) {
    mockFetch(async () => errResp(403, body));
    const r = await aiHandler(ev({ task: "ping" },
      { "x-nf-client-connection-ip": `10.70.${Math.floor(n / 250)}.${n % 250}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(JSON.parse(r.body).code, "BAD_USER_KEY",
      `ai ${body}: ${r.body}`);
    assert.equal(fetchCalls.length, 1, `ai ${body} calls`);
    assert.ok(!r.body.includes("user-key-1234567890"), "key echoed");
    mockFetch(async () => errResp(403, body));
    const l = await labHandler(ev(labBody,
      { "x-nf-client-connection-ip": `10.71.${Math.floor(n / 250)}.${n % 250}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(JSON.parse(l.body).code, "BAD_USER_KEY",
      `lab ${body}: ${l.body}`);
    assert.equal(fetchCalls.length, 1, `lab ${body} calls`);
    assert.ok(!l.body.includes("user-key-1234567890"), "key echoed");
    n++;
  }
  for (const body of SCOPED_BODIES) {
    mockFetch(async () => errResp(403, body));
    const r = await aiHandler(ev({ task: "ping" },
      { "x-nf-client-connection-ip": `10.72.${Math.floor(n / 250)}.${n % 250}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(r.statusCode, 502, `ai scoped ${body}: ${r.body}`);
    assert.ok(!r.body.includes("BAD_USER_KEY"), body);
    mockFetch(async () => errResp(403, body));
    const l = await labHandler(ev(labBody,
      { "x-nf-client-connection-ip": `10.73.${Math.floor(n / 250)}.${n % 250}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(l.statusCode, 502, `lab scoped ${body}: ${l.body}`);
    assert.ok(!l.body.includes("BAD_USER_KEY"), body);
    n++;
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
process.exit(failed.length || corpusPass !== corpus || corpus < 6000 ? 1 : 0);
