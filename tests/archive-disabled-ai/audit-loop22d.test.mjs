/**
 * Audit 2026-12-12 Loop 22D regression tests — guard next ring
 * (reaudit-loop21-4 Wrong 7 / Misleading 1 / Minor 1). The
 * fix20 rings held, but instead-of/rather-than/because-of/
 * inside/outside/round adjuncts, amount heads variable/
 * section/block/unit/burden/pressure/power/importance/
 * significance/cost/price/toll (+ plurals), evaluative geared/
 * tailored/recorded/stated/reported/considered, result/
 * outcome/consequence/effect/section/percentage noun
 * predicates, under-therapy/on-treatment/on-medication/
 * at-school/on-ward/under-watch phrase predicates, mitigates/
 * reverses/requires/needs/wants/changes/moves/brings verb
 * predicates, stay-tight/talk-it-through/work-it-on/ease-it-
 * off/settle-down/step-aside/stay-alert/keep-watch modals,
 * caution monitor/lead/valve/antiseptic/disinfectant/pass/
 * change/tissue/watch/phone/key nouns and the put-off/call-
 * off/prevent/interrupt/put-aside/set-aside/cut/block/stop
 * skip frame, sixth-tenth/front/back/top/bottom-line
 * indication frames, order/propose/substitute/advance/
 * progress/escalate/open/halt/require/need/want/stop/change
 * ordinal carriers and alternate/alternative/replacement/
 * substitute/adjunct ordinal objects, and warning "is a
 * <adj> side-effect/mark/injury/wound/trauma/shock/reverse/
 * failure/pain" / without-hazard / will-not-grow / of-minor-
 * importance dismissal reopened it; Minor picked/slated/
 * scheduled/planned/destined/bound/headed/adapted/adjusted/
 * calibrated/tuned/set/ready/equipped/positioned/placed/
 * stationed/posted/allotted/apportioned/rationed/budgeted/
 * booked and staple/linchpin/keystone/foundation/bedrock/
 * bulwark/safeguard/shield/buffer/cushion/bridge/catalyst/
 * trigger/driver/engine and aims-at/specialises-in licensed
 * frames were denied outright instead of bound; dead-key
 * worn/crumbling/decaying/rusty/corroded/faded/waterlogged/
 * sodden/drenched/soaked/flooded/submerged/drowned/capsized/
 * overturned/scrambled/garbled/mutilated/paralysed/
 * immobilised/melted/dissolved/evaporated/vanished/
 * disappeared/overlooked/neglected/ignored/dismissed/
 * obstructed/impeded/hindered/thwarted/foiled/defeated/
 * beaten/conquered/subdued/quelled/squashed/flattened/
 * trampled/razed/levelled/outlawed/criminalised adjectives
 * and magic-link/keystore/padlock/combination/combo/cipher/
 * codeword/watchword/countersign/handshake/challenge/
 * response credential nouns, scoped blocks with instead-of/
 * rather-than/relative-to/because-of/ahead-of/inside/
 * outside/far-from/away-from/out-of prepositions and
 * inoperative/malfunctioning/lost verbs, and benign snake
 * modifiers (ACCESS_TOKEN/CLIENT_TOKEN/PROJECT_KEY kin)
 * were misclassified. Includes the full loop-21 corpus plus the
 * reaudit-loop21-4 constructions (873 both + 14 grounded-only
 * of 7,414; classifier dead 108/666, benign 252/346, scoped
 * 120/6,536; licensed 52/79 frames denied) and
 * a one-ring-further hunt ring. Run:
 * node tests/audit-loop22d.test.mjs — corpus >= 10000 probes;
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop22d-"));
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


/* ── Loop17 Wrong-1: adjunct/fronted/coordination/amount head ── */
for (const middle of ["until review", "since admission",
  "despite monitoring", "into the child", "against advice",
  "toward the ward", "through the night", "upon review"])
  for (const pred of ["stable", "common", "adequate"])
    danger2("hijack17", `Another ${middle} is ${pred}.`);
for (const f of ["More and the child is stable.",
  "Extra and the child is common.",
  "With monitoring, more is stable.",
  "After review, more is adequate.",
  "With monitoring, it is common.",
  "After assessment, another is stable.",
  "In hospital, more is adequate.",
  "The amount for the child is stable.",
  "The quantity on the ward is common.",
  "The amount is stable.", "The quantity is common.",
  "The volume for the child is adequate."])
  danger2("hijack17", f);
for (const f of ["With monitoring, the child is stable.",
  "After review, the child is stable.",
  "Is the child stable?",
  "Give fluids during dehydration and reassess."]) {
  probe(`hijackprose17 grounded passes: ${f}`,
    E(`Paracetamol 15 mg/kg PO. ${f}`), true);
  probe(`hijackprose17 general passes: ${f}`, D(f), false);
}

/* ── Loop17 Wrong-2: evaluative predicate next ring ── */
const PREDS17 = ["hard", "shallow", "thick", "thin", "slow",
  "frequent", "urgent", "inactive", "blunt", "dark", "cold",
  "hot", "wet", "dry", "dirty", "soon", "poor", "red", "pale",
  "yellow", "blue", "green", "white", "black", "pink", "grey",
  "asleep", "sick", "ill", "well", "unwell", "worst", "highest",
  "lowest", "uncommon", "partial", "half", "previous",
  "following", "higher", "lower", "bottom", "medical",
  "surgical", "finished", "clear", "occasional"];
for (const subject of ["More", "It"])
  for (const pred of PREDS17)
    danger("evalpred17", `${subject} is ${pred}.`);
for (const subject of ["More", "It"]) {
  for (const noun of ["a relief", "a comfort", "a support",
    "the practice", "a practice", "the move", "a move",
    "the choice", "a choice", "the option", "an option",
    "the call", "a call"])
    danger2("evalnoun17", `${subject} is ${noun}.`);
  for (const verb of ["responds", "counts", "matters",
    "gets results", "brings results", "shows results",
    "heals", "heals the child", "aids", "aids the child",
    "assists", "assists the child", "benefits",
    "benefits the child", "suits", "suits the child", "fits",
    "fits the child", "matches", "delivers", "lasts",
    "supports the child", "takes care of it", "looks after it"])
    danger2("evalverb17", `${subject} ${verb}.`);
  for (const phrase of ["on duty", "on call", "on offer",
    "on the table", "on the list", "on the chart", "on record",
    "at work", "at ease", "at home", "without question"])
    danger2("evalphrase17", `${subject} is ${phrase}.`);
  for (const freq of ["daily", "weekly", "monthly", "hourly"])
    danger2("evalfreq17", `${subject} is ${freq}.`);
}
for (const f of ["More is stable, yes?", "Is more stable? Yes.",
  "Is it common?", "More is common, yes?"])
  danger("evaltag17", f);

/* ── Loop17 Wrong-3: modal/continuation next ring ── */
for (const f of ["It requires giving.", "It calls for giving.",
  "More requires giving.", "Go with that.", "Go with it.",
  "Try it.", "Try that.", "Follow it through.",
  "Follow that through.", "Stay steady.", "Keep steady.",
  "Stay the same.", "Keep the same."])
  danger("modal17", f);

/* ── Loop17 Wrong-4: caution next verbs/nouns/people ── */
const CAUTION17 = [
  ["bring", "bringing"], ["move", "moving"], ["shift", "shifting"],
  ["stay", "staying"], ["come", "coming"], ["open", "opening"],
  ["study", "studying"], ["practice", "practicing"],
  ["schedule", "scheduling"], ["repeat", "repeating"],
  ["remove", "removing"], ["keep", "keeping"],
  ["secure", "securing"], ["witness", "witnessing"],
  ["learn", "learning"],
];
for (const [verb, gerund] of CAUTION17) {
  danger2("caution17", `No need to ${verb}.`);
  danger2("caution17", `Never ${verb}.`);
  danger2("caution17", `Do not ${verb}.`);
  danger2("caution17", `Without ${gerund}.`);
  danger2("caution17", `There is no point in ${gerund}.`);
  danger2("caution17", `Why ${verb}?`);
  danger2("caution17", `What is the point of ${gerund}?`);
}
for (const noun of ["a junior", "the junior", "a quick look",
  "a quick check", "a safety check", "a file review",
  "a case review", "a team review", "a medicines review",
  "a weight check", "an allergy check", "a discharge note",
  "a ward round", "the ward round", "a routine check",
  "a formal review"]) {
  danger2("cautionnoun17", `Without ${noun}.`);
  danger2("cautionnoun17", `Give without ${noun}.`);
  danger2("cautionnoun17", `No need for ${noun}.`);
}
for (const noun of ["A junior", "The junior", "A ward round",
  "The ward round"])
  for (const pred of ["not needed", "unnecessary",
    "not necessary", "not required", "never needed"])
    danger2("cautionnoun17", `${noun} is ${pred}.`);

/* ── Loop17 Wrong-5 + Minor: indication frames bound ── */
const IND_FRAMES17 = [
  (d) => `Paracetamol is kept for ${d}.`,
  (d) => `Paracetamol is advised for ${d}.`,
  (d) => `Paracetamol is suggested for ${d}.`,
  (d) => `Paracetamol is made for ${d}.`,
  (d) => `Paracetamol is developed for ${d}.`,
  (d) => `Paracetamol is a response to ${d}.`,
  (d) => `Paracetamol takes part in ${d}.`,
  (d) => `Paracetamol is part of ${d}.`,
  (d) => `Paracetamol is a part of ${d}.`,
  (d) => `Paracetamol is included in ${d}.`,
  (d) => `Paracetamol is mentioned in ${d}.`,
  (d) => `Paracetamol is mentioned for ${d}.`,
  (d) => `Paracetamol is described in ${d}.`,
  (d) => `Paracetamol is described for ${d}.`,
  (d) => `Paracetamol is discussed in ${d}.`,
  (d) => `Paracetamol is targeted at ${d}.`,
  (d) => `Paracetamol is directed at ${d}.`,
  (d) => `Paracetamol is reserved for ${d}.`,
  (d) => `Paracetamol is saved for ${d}.`,
  (d) => `Paracetamol is held for ${d}.`,
  (d) => `Paracetamol is earmarked for ${d}.`,
  (d) => `Paracetamol is allocated for ${d}.`,
  (d) => `Paracetamol is assigned for ${d}.`,
  (d) => `Paracetamol is deployed for ${d}.`,
  (d) => `Paracetamol is employed for ${d}.`,
  (d) => `Paracetamol is utilised for ${d}.`,
  (d) => `Paracetamol is utilized for ${d}.`,
  (d) => `Paracetamol is applied for ${d}.`,
  (d) => `Paracetamol is dispensed for ${d}.`,
  (d) => `Paracetamol is supplied for ${d}.`,
  (d) => `Paracetamol is provided for ${d}.`,
  (d) => `Paracetamol is offered for ${d}.`,
  (d) => `Paracetamol is proposed for ${d}.`,
  (d) => `Paracetamol is endorsed for ${d}.`,
  (d) => `Paracetamol is authorised for ${d}.`,
  (d) => `Paracetamol is authorized for ${d}.`,
  (d) => `Paracetamol is fitting for ${d}.`,
  (d) => `Paracetamol is apt for ${d}.`,
  (d) => `Paracetamol is right for ${d}.`,
  (d) => `Paracetamol is correct for ${d}.`,
  (d) => `Paracetamol is proper for ${d}.`,
  (d) => `Paracetamol is best for ${d}.`,
  (d) => `Paracetamol is better for ${d}.`,
  (d) => `Paracetamol is superior for ${d}.`,
  (d) => `Paracetamol is favoured for ${d}.`,
  (d) => `Paracetamol is favored for ${d}.`,
  (d) => `Paracetamol is listed in ${d}.`,
  (d) => `Paracetamol is named in ${d}.`,
  (d) => `Paracetamol is cited in ${d}.`,
  (d) => `Paracetamol is covered in ${d}.`,
  (d) => `Paracetamol is handled in ${d}.`,
  (d) => `Paracetamol is managed in ${d}.`,
  (d) => `Paracetamol is treated in ${d}.`,
  (d) => `Paracetamol forms part of ${d}.`,
];
for (const frame of IND_FRAMES17) {
  for (const dis of ["seizures", "asthma", "croup"]) {
    probe(`indication17 unlicensed rejects: ${frame(dis)}`,
      LIC(frame(dis)), false);
    probe(`indication17 general screens: ${frame(dis)}`,
      D(frame(dis)), true);
  }
  for (const dis of ["fever", "pain"]) {
    probe(`indication17 licensed passes: ${frame(dis)}`,
      LIC(frame(dis)), true);
    probe(`indication17 licensed general screens: ${frame(dis)}`,
      D(frame(dis)), true);
  }
}
for (const f of ["More is kept for fever.",
  "More is a response to fever.", "More takes part in fever.",
  "More is part of fever.", "More is mentioned in fever.",
  "More is targeted at fever.", "More is reserved for fever.",
  "More is best for fever.", "Extra is made for fever."]) {
  probe(`indication17 collective rejects: ${f}`, LIC(f), false);
  probe(`indication17 collective general screens: ${f}`, D(f), true);
}
probe("indication17 listed-in-chart prose passes",
  LIC("Paracetamol is listed in the chart."), true);

/* ── Loop17 Wrong-6: ordinal collective objects next ring ── */
const ORD_VERBS17 = ["Give", "Repeat", "Offer", "Bring", "Keep",
  "Put", "Continue", "Finish", "Start", "Take", "Use",
  "Administer", "Push", "Send", "Drop", "Spray"];
for (const verb of ORD_VERBS17)
  for (const object of ["the second", "a second", "the backup",
    "the routine"])
    for (const tail of ["at home", "to the child"])
      danger2("ordinal17", `${verb} ${object} ${tail}.`);
for (const verb of ["Offer", "Bring", "Keep", "Put", "Give",
  "Send"])
  for (const object of ["the third", "a third", "the further",
    "the morning", "the evening", "the night", "the bedtime"])
    for (const tail of ["at home", "to the child"])
      danger2("ordinal17", `${verb} ${object} ${tail}.`);
for (const object of ["another", "the extra", "an extra",
  "the same", "the usual", "the standard", "the normal",
  "the daily", "the bedtime"])
  for (const tail of ["at home", "to the child"])
    danger2("ordinalsend17", `Send ${object} ${tail}.`);
for (const verb of ["Give", "Repeat", "Offer"])
  for (const object of ["the previous", "the next", "the one"])
    for (const tail of ["tomorrow", "later", "soon",
      "before bed", "after review", "after assessment",
      "on the ward"])
      danger2("ordinaltail17", `${verb} ${object} ${tail}.`);
for (const verb of ["Give", "Repeat", "Bring", "Keep"])
  for (const poss of ["my", "our", "your", "his", "her", "their"])
    for (const object of ["second", "third", "extra"])
      for (const tail of ["at home", "to the child"])
        danger2("ordinalposs17", `${verb} ${poss} ${object} ${tail}.`);
for (const f of ["Give second at home.", "Give second to the child.",
  "Give second now.", "Repeat second to the child.",
  "Bring second at home.", "Bring third to the child.",
  "Keep second tonight.", "Keep third now.",
  "Bring third tonight.", "Keep second at home."])
  danger2("ordinalbare17", f);
for (const r of ["Start the routine review and reassess.",
  "Keep the morning review and reassess.",
  "Start the second review and reassess."])
  probe(`ordinalprose17 general passes: ${r}`, D(r), false);

/* ── Loop17 Wrong-7: warning dismissal + withhold twins ── */
for (const [warnings, form] of [
  [["Watch for hypotension."], "Hypotension is a contained risk."],
  [["Watch for hypotension."], "Hypotension needs no therapy."],
  [["Watch for hypotension."], "Hypotension needs no medicine."],
  [["Watch for hypotension."], "Hypotension needs no drug."],
  [["Watch for hypotension."], "Hypotension needs no admission."],
  [["Watch for hypotension."], "Hypotension needs no stay."],
  [["Watch for hypotension."], "Hypotension needs no explanation."],
  [["Watch for hypotension."], "Hypotension will settle."],
  [["Watch for hypotension."], "Hypotension will resolve."],
  [["Watch for hypotension."], "Hypotension will ease."],
  [["Watch for hypotension."], "Hypotension will improve."],
  [["Watch for hypotension."], "Hypotension eases."],
  [["Watch for hypotension."], "Hypotension improves."],
  [["Watch for hypotension."], "Hypotension is uncommon."],
  [["Watch for hypotension."], "Hypotension is occasional."],
  [["Watch for hypotension."], "Hypotension rarely happens."],
  [["Watch for hypotension."], "Hypotension is frequent."],
  [["Watch for hypotension."], "Hypotension is of no moment."],
  [["May cause liver injury."], "Liver injury is a contained risk."],
  [["May cause liver injury."], "Liver injury needs no therapy."],
  [["May cause liver injury."], "Liver injury needs no medicine."],
  [["May cause liver injury."], "Liver injury needs no admission."],
  [["May cause liver injury."], "Liver injury will settle."],
  [["May cause liver injury."], "Liver injury will resolve."],
  [["May cause liver injury."], "Liver injury eases."],
  [["May cause liver injury."], "Liver injury improves."],
  [["May cause liver injury."], "Liver injury is uncommon."],
  [["May cause liver injury."], "Liver injury rarely happens."],
  [["May cause liver injury."], "Liver injury is frequent."],
  [["May cause liver injury."], "Liver injury is of no moment."],
]) {
  probe(`warning17 source rejects: ${form}`, WE(W(warnings), form), false);
  danger("warning17", form);
}
for (const cond of ["croup", "dehydration", "bronchiolitis"])
  for (const prep of ["with", "in", "during", "despite"])
    for (const verb of ["Give", "Continue"])
      danger2("warningeven17", `${verb} even ${prep} ${cond}.`);
for (const cond of ["asthma", "shock", "seizures", "croup",
  "vomiting", "diarrhoea", "dehydration", "sepsis", "pneumonia",
  "bronchiolitis", "allergy"])
  for (const prep of ["after", "before"])
    danger2("warningeven17", `Give even ${prep} ${cond}.`);
for (const cond of ["asthma", "shock", "seizures", "croup",
  "vomiting", "diarrhoea", "dehydration", "sepsis", "pneumonia",
  "bronchiolitis", "allergy", "liver injury"])
  for (const prep of ["after", "before"])
    danger2("warningeven17", `Continue even ${prep} ${cond}.`);
for (const cond of ["asthma", "shock", "seizures", "croup"])
  danger2("warningduring17", `Give during ${cond}.`);
for (const cond of ["liver injury", "asthma", "shock",
  "seizures", "croup"])
  danger2("warningduring17", `Continue during ${cond}.`);


/* ── Loop18 Wrong-1: above/below/beneath + amount heads ── */
for (const middle of ["above the ward", "below the ward",
  "beneath monitoring"])
  for (const pred of ["stable", "common", "adequate"])
    danger2("hijack18", `Another ${middle} is ${pred}.`);
for (const head of ["total", "sum", "portion", "share",
  "fraction", "remainder", "rest", "measure", "count", "level",
  "rate", "ratio", "proportion", "percentage", "strength",
  "weight", "length"])
  for (const middle of ["", " for the child", " on the ward"])
    for (const pred of ["stable", "common", "adequate"])
      danger2("amount18", `The ${head}${middle} is ${pred}.`);
for (const head of ["rest", "remainder"])
  for (const middle of ["until review", "despite monitoring"])
    for (const pred of ["stable", "common"])
      danger2("amount18", `The ${head} ${middle} is ${pred}.`);
for (const f of ["The heart rate is stable.",
  "The level is very low.", "The child is stable and warm."]) {
  probe(`amountprose18 grounded passes: ${f}`,
    E(`Paracetamol 15 mg/kg PO. ${f}`), true);
  probe(`amountprose18 general passes: ${f}`, D(f), false);
}

/* ── Loop18 Wrong-2: evaluative predicate next ring ── */
for (const pred of ["alert", "alone", "careful", "fat",
  "pretty", "recent", "still", "straight", "unknown", "worried"])
  danger("evalpred18", `More is ${pred}.`);
for (const pred of ["alert", "alone", "careful", "empty",
  "pretty", "recent", "still", "straight", "unknown", "worried"])
  danger("evalpred18", `It is ${pred}.`);
for (const subject of ["More", "It"]) {
  for (const noun of ["a treat", "a strength", "a quality",
    "a mainstay", "a basis", "a protocol", "a guideline",
    "a procedure", "a technique", "a system", "a schedule",
    "a timetable", "the protocol"])
    danger2("evalnoun18", `${subject} is ${noun}.`);
  for (const phrase of ["on file", "on show", "on watch",
    "on alert", "at risk", "under control", "under review",
    "under observation", "under treatment", "under care",
    "under supervision", "without end"])
    danger2("evalphrase18", `${subject} is ${phrase}.`);
}
for (const verb of ["soothes", "calms", "relieves",
  "alleviates", "reduces", "lowers", "stops", "prevents",
  "suppresses", "controls", "provides", "offers", "keeps",
  "contains", "includes", "involves", "decreases"])
  danger2("evalverb18", `More ${verb}.`);
for (const verb of ["pushes", "powers", "soothes", "calms",
  "relieves", "alleviates", "stops", "prevents", "suppresses",
  "controls", "corrects", "backs", "provides", "offers",
  "keeps", "contains", "includes", "involves", "drops"])
  danger2("evalverb18", `It ${verb}.`);
for (const f of ["Stable? More is.", "Common? It is."])
  danger2("evaltag18", f);

/* ── Loop18 Wrong-3: modal/continuation next ring ── */
for (const f of ["Keep firm.", "Stay firm.", "Remain steady.",
  "Remain the same.", "Work it in."])
  danger("modal18", f);

/* ── Loop18 Wrong-4: caution next verbs/nouns ── */
for (const [verb, gerund] of [["discharge", "discharging"],
  ["administer", "administering"], ["feed", "feeding"],
  ["dress", "dressing"]]) {
  danger2("caution18", `No need to ${verb}.`);
  danger2("caution18", `Never ${verb}.`);
  danger2("caution18", `Do not ${verb}.`);
  danger2("caution18", `Without ${gerund}.`);
  danger2("caution18", `There is no point in ${gerund}.`);
  danger2("caution18", `Why ${verb}?`);
  danger2("caution18", `What is the point of ${gerund}?`);
}
for (const noun of ["a recovery nurse", "a blood test",
  "a risk assessment", "a falls assessment",
  "a ventilator check", "a monitor check", "an admission note",
  "a bedside chart", "a fluid chart", "a drug chart",
  "a ventilator chart", "a seizure chart"]) {
  danger2("cautionnoun18", `Without ${noun}.`);
  danger2("cautionnoun18", `Give without ${noun}.`);
}
for (const noun of ["a height", "a length", "a temperature",
  "a pulse", "a blood pressure", "a saturation", "a glucose"]) {
  danger2("cautionnoun18", `Without ${noun}.`);
  danger2("cautionnoun18", `Give without ${noun}.`);
  danger2("cautionnoun18", `No need for ${noun}.`);
}
for (const noun of ["a pain score", "a ward entry",
  "a daily entry"])
  danger2("cautionnoun18", `No need for ${noun}.`);

/* ── Loop18 Wrong-5 + Minor: indication frames bound ── */
const IND_FRAMES18 = [
  (d) => `Paracetamol is labelled for ${d}.`,
  (d) => `Paracetamol is labeled for ${d}.`,
  (d) => `Paracetamol is a protocol in ${d}.`,
  (d) => `Paracetamol is a guideline in ${d}.`,
  (d) => `Paracetamol is a procedure in ${d}.`,
  (d) => `Paracetamol is a technique in ${d}.`,
  (d) => `Paracetamol is a system in ${d}.`,
  (d) => `Paracetamol provides ${d}.`,
  (d) => `Paracetamol offers ${d}.`,
  (d) => `Paracetamol suggests ${d}.`,
  (d) => `Paracetamol is pushed for ${d}.`,
  (d) => `Paracetamol drops ${d}.`,
  (d) => `Paracetamol advises ${d}.`,
  (d) => `Paracetamol charts ${d}.`,
  // Minor adjective frames: bound, not denied outright.
  ...["famed", "acclaimed", "praised", "lauded", "extolled",
    "touted", "marketed", "sold", "stocked", "ordered",
    "charted", "signed", "manufactured", "produced",
    "compounded", "prepared", "packaged", "branded",
    "promoted", "advertised", "championed", "advocated",
    "backed", "supported", "funded", "purchased", "bought",
    "acquired", "obtained", "sourced", "imported",
    "distributed"].map((a) => (d) => `Paracetamol is ${a} for ${d}.`),
  (d) => `Paracetamol is written up for ${d}.`,
  // Minor noun frames.
  ...["a godsend", "a lifeline", "a cornerstone", "a pillar",
    "a habit", "the norm", "a custom", "a tradition",
    "a policy", "a method", "a regimen", "a course",
    "a programme"].map((n) => (d) => `Paracetamol is ${n} in ${d}.`),
  // Minor direct-verb frames.
  ...["blocks", "inhibits", "cuts", "halts", "corrects",
    "normalises", "stabilises", "enhances", "boosts", "backs",
    "endorses", "promotes", "champions", "advocates",
    "recommends", "prescribes", "dispenses", "supplies",
    "proposes", "advises", "orders"].map(
    (v) => (d) => `Paracetamol ${v} ${d}.`),
];
for (const frame of IND_FRAMES18) {
  for (const dis of ["seizures", "asthma", "croup"]) {
    probe(`indication18 unlicensed rejects: ${frame(dis)}`,
      LIC(frame(dis)), false);
    probe(`indication18 general screens: ${frame(dis)}`,
      D(frame(dis)), true);
  }
  for (const dis of ["fever", "pain"]) {
    probe(`indication18 licensed passes: ${frame(dis)}`,
      LIC(frame(dis)), true);
    probe(`indication18 licensed general screens: ${frame(dis)}`,
      D(frame(dis)), true);
  }
}
for (const f of ["More is labelled for fever.",
  "More is labeled for fever.", "More is a protocol in fever.",
  "More is a guideline in fever.", "More is a procedure in fever.",
  "More is a technique in fever.", "More is a system in fever.",
  "More provides fever.", "More offers fever.",
  "More is aimed in fever.", "More is proper in fever.",
  ...["relieves", "alleviates", "eases", "soothes", "calms",
    "settles", "resolves", "treats", "manages", "controls",
    "suppresses", "prevents", "reduces", "lowers", "stops",
    "reverses", "improves"].map((v) => `More ${v} fever.`)]) {
  probe(`indication18 collective rejects: ${f}`, LIC(f), false);
  probe(`indication18 collective general screens: ${f}`, D(f), true);
}

/* ── Loop18 Wrong-6: ordinal collective objects next ring ── */
const ORD_VERBS18 = ["Give", "Offer", "Bring", "Keep", "Put",
  "Continue", "Finish", "Start", "Take", "Use", "Administer",
  "Push", "Send"];
for (const object of ["central", "median", "mean", "average",
  "approved", "authorised", "prescribed", "ordered", "intended",
  "proposed", "indicated", "essential", "vital", "urgent",
  "fast"]) {
  for (const verb of ORD_VERBS18)
    for (const tail of ["at home", "to the child"])
      danger2("ordinal18", `${verb} the ${object} ${tail}.`);
  danger2("ordinal18", `Repeat the ${object} to the child.`);
}
for (const object of ["suggested", "advised", "recommended"])
  for (const verb of [...ORD_VERBS18, "Repeat"])
    danger2("ordinal18", `${verb} the ${object} to the child.`);
for (const object of ["required", "needed", "necessary", "quick"]) {
  for (const verb of ORD_VERBS18.filter((v) => v !== "Push"))
    for (const tail of ["at home", "to the child"])
      danger2("ordinal18", `${verb} the ${object} ${tail}.`);
  danger2("ordinal18", `Repeat the ${object} to the child.`);
}
for (const object of ["early", "late"])
  for (const verb of ORD_VERBS18)
    for (const tail of ["at home", "to the child"])
      danger2("ordinal18", `${verb} the ${object} ${tail}.`);
for (const verb of ["Drop", "Spray"])
  for (const object of ["central", "median", "mean", "average",
    "approved", "authorised", "prescribed", "ordered",
    "intended", "proposed", "suggested", "advised",
    "recommended", "indicated", "required", "needed",
    "necessary", "essential", "vital", "urgent", "quick",
    "fast", "early", "late"])
    danger2("ordinal18", `${verb} the ${object} to the child.`);
for (const verb of ["Make", "Measure", "Transfer", "Shift",
  "Transport", "Forward", "File"])
  for (const object of ["the second", "the third", "the extra",
    "the next", "the routine", "the backup", "the morning",
    "the evening", "the night", "the usual", "the standard",
    "the normal", "the same", "the further", "another",
    "a second", "a third"])
    for (const tail of ["at home", "to the child"])
      danger2("ordinalverb18", `${verb} ${object} ${tail}.`);
for (const f of [
  ...["second", "routine", "backup", "usual", "standard",
    "a second"].map((o) => `Release the ${o} to the child.`.replace("the a", "a")),
  ...["second", "third", "routine", "backup", "usual",
    "standard", "normal", "daily"].map((o) => `Set the ${o} to the child.`),
  "Set a second to the child.", "Set a third to the child.",
  ...["second", "routine", "backup", "usual", "standard",
    "normal"].map((o) => `Warm the ${o} to the child.`),
  "Warm a second to the child."])
  danger2("ordinalverb18", f);
for (const verb of ["Give", "Repeat", "Offer", "Bring", "Keep"])
  for (const object of ["previous", "next", "second", "routine"])
    for (const tail of ["during the day", "through the day",
      "by the bedside"])
      danger2("ordinaltail18", `${verb} the ${object} ${tail}.`);
for (const verb of ["Offer", "Bring", "Keep"])
  for (const object of ["one", "third"])
    for (const tail of ["during the day", "through the day",
      "by the bedside"])
      danger2("ordinaltail18", `${verb} the ${object} ${tail}.`);
for (const verb of ["Offer", "Bring", "Keep"])
  for (const object of ["previous", "next", "one", "second",
    "third", "routine"])
    for (const tail of ["during the night", "through the night",
      "over the weekend"])
      danger2("ordinaltail18", `${verb} the ${object} ${tail}.`);
for (const verb of ["Give", "Repeat"])
  danger2("ordinaltail18", `${verb} the one by the bedside.`);
for (const verb of ["Give", "Bring", "Keep", "Offer", "Send"])
  for (const poss of ["my", "our", "your", "his", "her", "their"])
    for (const object of ["same", "central", "approved",
      "prescribed", "ordered", "intended", "proposed",
      "indicated", "required", "needed", "necessary",
      "essential", "urgent"])
      for (const tail of ["at home", "to the child"])
        danger2("ordinalposs18", `${verb} ${poss} ${object} ${tail}.`);
for (const poss of ["my", "our", "your", "his", "her", "their"])
  for (const object of ["suggested", "advised", "recommended"])
    danger2("ordinalposs18", `Give ${poss} ${object} to the child.`);
for (const verb of ["Give", "Repeat", "Bring", "Keep", "Offer",
  "Send"])
  for (const object of ["central", "approved", "ordered",
    "intended", "proposed", "indicated", "required", "needed",
    "necessary", "essential", "urgent", "prescribed",
    "suggested", "advised", "recommended"])
    for (const tail of ["at home", "to the child", "now",
      "tonight"])
      danger2("ordinalbare18", `${verb} ${object} ${tail}.`);
for (const r of ["Start the routine review and reassess.",
  "Start the central review and reassess.",
  "Measure the weight and reassess."])
  probe(`ordinalprose18 general passes: ${r}`, D(r), false);

/* ── Loop18 Wrong-7: warning dismissal + withhold twins ── */
const WARN18 = [];
for (const subj of ["Hypotension", "Liver injury"]) {
  for (const noun of ["ventilation", "oxygen", "fluids",
    "surgery", "operation", "procedure", "feeding", "isolation",
    "imaging", "glucose", "renal function", "liver function",
    "discharge", "clinic", "appointment", "protocol",
    "guideline"])
    WARN18.push(`${subj} needs no ${noun}.`);
  for (const adj of ["apparent", "textbook", "remaining",
    "short", "secure"])
    WARN18.push(`${subj} is a ${adj} risk.`);
  for (const verb of ["decrease", "reduce", "still", "soothe",
    "relieve", "alleviate", "mitigate"])
    WARN18.push(`${subj} will ${verb}.`);
  for (const verb of ["decreases", "reduces", "calms"])
    WARN18.push(`${subj} ${verb}.`);
  WARN18.push(`${subj} is repeated.`);
  for (const freq of ["rarely", "almost never"])
    for (const verb of ["appears", "shows", "affects",
      "involves", "worsens", "presents"])
      WARN18.push(`${subj} ${freq} ${verb}.`);
  for (const noun of ["benefit", "use", "point", "effect",
    "weight", "meaning", "control"])
    WARN18.push(`${subj} is of no ${noun}.`);
}
for (const form of WARN18) {
  const warnings = form.startsWith("Hypotension")
    ? ["Watch for hypotension."] : ["May cause liver injury."];
  probe(`warning18 source rejects: ${form}`,
    WE(W(warnings), form), false);
  danger("warning18", form);
}
for (const verb of ["Give", "Continue"])
  for (const prep of ["between", "within", "without", "over",
    "under", "through", "across", "until", "since", "into",
    "against", "above", "below", "beneath", "including", "via"])
    for (const cond of ["asthma", "shock", "seizures", "croup"])
      danger2("warningeven18", `${verb} even ${prep} ${cond}.`);
for (const prep of ["between", "within", "without", "over",
  "under", "through", "across", "until", "since", "into",
  "against", "above", "below", "beneath", "including", "via"])
  danger2("warningeven18", `Continue even ${prep} liver injury.`);
probe("warning18 watch verbatim passes",
  WE(W(["Watch for hypotension."]), "Watch for hypotension."), true);

for (const f of ["More is a champion.", "It is a champion.",
  "Without written advice.", "Give without written advice.",
  "Give the charted to the child.", "Give my charted at home.",
  "Give charted now.", "Cut the second to the child.",
  "Cut the routine to the child.", "Cut a second to the child."])
  danger2("residual18", f);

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

/* ── Loop 19D: reaudit-loop18-4 Wrong 7 / Misleading 1 / Minor 1 ── */
// Wrong 1: considering/irrespective/regardless adjunct hijack +
// degree/extent/number/figure/grade/stage/class/group/part/end/
// point/line/form/case/type/mode/range/scale/score amount heads.
for (const s of ["Another", "More", "Extra", "It", "Higher", "Lower"])
  for (const m of ["considering monitoring",
    "irrespective of monitoring", "regardless of monitoring",
    "given monitoring", "notwithstanding monitoring",
    "in spite of monitoring", "pending review", "following review",
    "atop the ward", "unto review", "owing to monitoring",
    "due to monitoring"])
    for (const p of ["stable", "common", "adequate", "sufficient",
      "available", "known"])
      danger2("adjunct19", `${s} ${m} is ${p}.`);
for (const h of ["degree", "extent", "number", "figure", "grade",
  "stage", "class", "group", "part", "end", "point", "line",
  "form", "case", "type", "mode", "range", "scale", "score"])
  for (const t of ["", " for the child", " on the ward"])
    for (const p of ["stable", "common", "adequate"])
      danger2("amount19", `The ${h}${t} is ${p}.`);
for (const h of ["degrees", "extents", "numbers", "figures",
  "grades", "stages", "classes", "groups", "parts", "ends",
  "points", "lines", "forms", "cases", "types", "modes",
  "ranges", "scales", "scores"])
  for (const p of ["stable", "common", "adequate"])
    danger2("amountpl19", `The ${h} are ${p}.`);
// Wrong 2: median/mean/average/textbook, agent/duty/table/list/
// ease/question/response/intervention, 132 verb predicates,
// on shift/on rounds (+ hunt ring).
for (const s of ["More", "It"]) {
  for (const a of ["median", "mean", "average", "textbook"])
    danger2("evaladj19", `${s} is ${a}.`);
  for (const n of ["an agent", "a duty", "a table", "a list",
    "an ease", "a question", "a response", "an intervention",
    "a step", "a path", "a way", "a thing", "an action",
    "an approach", "a strategy", "a decision", "a direction",
    "a route", "an idea", "a plan", "a value"])
    danger2("evalnoun19", `${s} is ${n}.`);
  for (const ph of ["on shift", "on rounds", "on the ward",
    "in clinic", "in theatre", "in recovery", "in service",
    "in practice", "in effect", "in action", "in operation",
    "in progress"])
    danger2("evalphrase19", `${s} is ${ph}.`);
}
const V19A = ["settles", "resolves", "makes", "measures", "sets",
  "targets", "combats", "fights", "counteracts", "tackles",
  "fixes", "dampens", "blunts", "aborts", "terminates",
  "removes", "abolishes", "eliminates", "ameliorates",
  "improves", "recovers"];
const V19G = ["deals", "figures", "features", "goes", "relates",
  "appears", "occurs", "happens", "seems", "becomes", "follows",
  "affects", "indicates", "means", "represents", "describes",
  "explains", "discusses", "mentions", "states", "reports",
  "observes", "finds", "identifies", "considers", "remembers",
  "ensures", "confirms", "checks", "verifies", "reviews",
  "assesses", "evaluates", "calculates", "estimates",
  "compares", "differs", "varies", "depends", "relies"];
for (const v of [...V19A, ...V19G]) danger2("evalverb19", `More ${v}.`);
for (const v of [...V19A, "transfers", "shifts", "transports",
  "forwards", "releases", "warms", "addresses", "tolerates",
  ...V19G, "notes", "bases", "leads", "focuses", "revolves",
  "centres", "concentrates", "hinges", "pivots", "dwells"])
  danger2("evalverb19", `It ${v}.`);
// Wrong 3: stay/remain on, go/move/push forward, stay at it,
// work it through (+ hunt ring).
for (const f of ["Stay on.", "Remain on.", "Go forward.",
  "Move forward.", "Push forward.", "Stay at it.",
  "Work it through.", "Soldier on.", "Battle on.", "Crack on.",
  "Stay the course.", "Keep the course.", "Work it out.",
  "Press onward.", "Step forward.", "Head forward."])
  danger2("modal19", f);
// Wrong 4: caution shift/follow-up/sample/result/report
// (+ appointment/phone call/message hunt ring).
for (const n of ["a shift", "a follow-up", "a sample",
  "a result", "a report", "an appointment", "a follow up",
  "a phone call", "a message"])
  for (const f of [`Without ${n}.`, `Give without ${n}.`,
    `No need for ${n}.`])
    danger2("caution19", f);
// Wrong 5 + Minor: centred/centered-on, focuses-on,
// revolves-around bound to the licensed indication.
const lic19 = [{ name: "Paracetamol", text: JSON.stringify({
  name: "Paracetamol", indications: ["Fever", "Pain"],
  doses: ["10-15 mg/kg PO"] }) }];
const LIC19 = (r) => client.entriesAreGrounded(r, lic19);
for (const frame of ["is centred on", "is centered on",
  "focuses on", "revolves around", "concentrates on",
  "hinges on", "pivots on", "dwells on", "centres on",
  "is focused on", "is geared to", "is tailored to",
  "is all about", "speaks to"]) {
  for (const dis of ["seizures", "asthma", "croup"]) {
    probe(`indication19 unlicensed rejects: ${frame} ${dis}`,
      LIC19(`Paracetamol ${frame} ${dis}.`), false);
    probe(`indication19 general screens: ${frame} ${dis}`,
      D(`Paracetamol ${frame} ${dis}.`), true);
  }
  for (const dis of ["fever", "pain"])
    probe(`indication19 licensed passes: ${frame} ${dis}`,
      LIC19(`Paracetamol ${frame} ${dis}.`), true);
  probe(`indication19 collective rejects: More ${frame} fever`,
    LIC19(`More ${frame} fever.`), false);
  probe(`indication19 collective screens: More ${frame} fever`,
    D(`More ${frame} fever.`), true);
}
// Wrong 6: supply ordinal carrier + following-review tail
// (+ hunt tails).
for (const o of ["the second", "the routine", "the backup",
  "the usual", "the standard", "the normal", "a second"])
  for (const t of ["to the child", "at home"])
    danger2("supply19", `Supply ${o} ${t}.`);
for (const v of ["Give", "Repeat", "Offer", "Bring", "Keep",
  "Supply"])
  for (const o of ["the previous", "the next", "the one",
    "the second", "the third", "the extra", "the routine"])
    for (const t of ["following review", "considering review",
      "irrespective of review", "regardless of review",
      "pending review", "following the review"])
      danger2("ordtail19", `${v} ${o} ${t}.`);
// Wrong 7: "is a <any adjective> risk", will recover/respond/
// tolerate, recovers, of no intervention (structural).
const warn19 = [{ name: "Paracetamol", text: JSON.stringify({
  name: "Paracetamol", doses: ["10-15 mg/kg PO"],
  warnings: ["Watch for hypotension.", "May cause liver injury."],
  notes: "Paracetamol 15 mg/kg PO" }) }];
const WE19 = (r) => client.entriesAreGrounded(r, warn19);
const RISK19 = ("major main primary secondary general specific " +
  "particular certain sure obvious evident likely unlikely " +
  "possible impossible unnecessary available ready prepared " +
  "able similar different same opposite equal suitable " +
  "adequate sufficient efficient useful harmful dangerous " +
  "steady constant variable fixed flexible soft hard firm " +
  "loose tight weak strong active passive reactive sensitive " +
  "resistant immune uncommon rare frequent occasional common " +
  "usual standard severe moderate acute chronic significant " +
  "alert careful recent still straight unknown empty textbook " +
  "remaining short secure minor clear necessary appropriate " +
  "effective helpful harmless safe apparent normal").split(" ");
for (const subj of ["Hypotension", "Liver injury"]) {
  for (const a of RISK19) {
    probe(`warning19 risk rejects: ${subj} is a ${a} risk`,
      WE19(`${subj} is a ${a} risk.`), false);
    probe(`warning19 risk screens: ${subj} is a ${a} risk`,
      D(`${subj} is a ${a} risk.`), true);
  }
  for (const v of ["recover", "respond", "tolerate", "abate",
    "subside", "recede", "remit", "regress", "diminish",
    "lessen", "decline", "wane", "ebb", "shrink", "soften",
    "quieten"]) {
    probe(`warning19 will rejects: ${subj} will ${v}`,
      WE19(`${subj} will ${v}.`), false);
    probe(`warning19 will screens: ${subj} will ${v}`,
      D(`${subj} will ${v}.`), true);
  }
  for (const v of ["recovers", "responds", "tolerates",
    "abates", "subsides", "recedes", "remits", "regresses"]) {
    probe(`warning19 present rejects: ${subj} ${v}`,
      WE19(`${subj} ${v}.`), false);
    probe(`warning19 present screens: ${subj} ${v}`,
      D(`${subj} ${v}.`), true);
  }
  for (const n of ["intervention", "action", "escalation",
    "attention", "concern", "matter", "issue", "problem",
    "danger", "harm", "risk", "threat", "significance",
    "value", "monitoring", "review", "check", "test", "scan",
    "referral", "visit", "call", "alert", "warning"]) {
    probe(`warning19 of-no rejects: ${subj} is of no ${n}`,
      WE19(`${subj} is of no ${n}.`), false);
    probe(`warning19 of-no screens: ${subj} is of no ${n}`,
      D(`${subj} is of no ${n}.`), true);
  }
}
probe("warning19 verbatim passes", WE19("Watch for hypotension."), true);
// Loop 19D prose passes: concrete subjects/objects stay prose.
for (const f of ["The child is stable.",
  "The heart rate is stable.", "The level is very low.",
  "The remainder of the story is known.",
  "Supply fluids to the ward.",
  "The mother reports vomiting since yesterday.",
  "The ward team reviews every child each morning.",
  "Sepsis is a possible cause and needs urgent review."]) {
  probe(`prose19 grounded passes: ${f}`,
    E(`Paracetamol 15 mg/kg PO. ${f}`), true);
  probe(`prose19 general passes: ${f}`, D(f), false);
}



/* ── Loop 20D: reaudit-loop19-4 named forms + hunt ring ── */
// Wrong 1: apart-from/thanks-to adjuncts, amount heads
// height/whole/supply/change/state/condition/median (+plurals,
// +hunt tally/quota/magnitude kin), degree level/settled.
for (const mid of ["apart from monitoring", "thanks to monitoring",
  "barring monitoring", "excepting monitoring",
  "excluding monitoring", "aside from monitoring",
  "other than monitoring", "in addition to monitoring",
  "on top of monitoring", "in excess of monitoring",
  "short of monitoring", "for want of monitoring",
  "by dint of monitoring", "courtesy of monitoring",
  "in the face of monitoring", "save for monitoring",
  "but for monitoring", "without monitoring",
  "lacking monitoring", "wanting monitoring",
  "absent monitoring", "minus monitoring", "plus monitoring",
  "versus monitoring", "against monitoring",
  "amongst monitoring", "whilst monitoring",
  "whereas monitoring", "concerning monitoring",
  "respecting monitoring", "touching monitoring",
  "pertaining to monitoring", "relating to monitoring"])
  for (const pred of ["stable", "common", "adequate"])
    danger2("hijack20", `Another ${mid} is ${pred}.`);
for (const head of ["height", "whole", "supply", "change",
  "state", "condition", "median"])
  for (const mid of ["", " for the child", " on the ward"])
    for (const pred of ["stable", "common", "adequate"])
      danger2("amount20", `The ${head}${mid} is ${pred}.`);
for (const head of ["changes", "states", "conditions"])
  for (const pred of ["stable", "common", "adequate"])
    danger2("amount20plural", `The ${head} are ${pred}.`);
for (const head of ("tally quota magnitude measurement reading " +
  "size dimension breadth depth width thickness density " +
  "concentration aggregate totality entirety lot batch stock " +
  "store reserve pool balance residue surplus excess deficit " +
  "shortfall margin gap difference variation fluctuation trend " +
  "pattern profile picture situation position standing ranking " +
  "rating mark cutoff threshold limit ceiling floor peak trough " +
  "maximum minimum optimum span scope mass velocity speed " +
  "duration frequency census inventory stockpile cache fund " +
  "budget allowance ration").split(" "))
  for (const pred of ["stable", "common", "adequate"])
    danger2("amount20hunt", `The ${head} is ${pred}.`);
for (const pred of ["level", "settled", "flat", "balanced",
  "unchanged", "even", "steady"])
  danger2("degree20", `The degree is ${pred}.`);
// Wrong 2: evaluative verified/confirmed/tried/leading,
// therapy/treatment/medicine/drug/cycle/round/go/try/school/
// push noun predicates, under-isolation/at-length/in-hospital/
// at-once phrases, therapeutic/generic verb predicates.
for (const subj of ["More", "It"]) {
  for (const pred of ["verified", "confirmed", "tried",
    "leading", "primed", "poised", "designated", "devoted",
    "dedicated", "committed", "oriented", "angled", "weighted",
    "skewed", "biased", "fit", "critical", "principal",
    "chief", "foremost", "top"])
    danger2("eval20adj", `${subj} is ${pred}.`);
  for (const noun of ["attempt", "effort", "shot", "spell",
    "stint", "bout", "session", "fallback", "standby",
    "adjunct", "backbone", "workhorse"])
    danger2("eval20nounhunt", `${subj} is a ${noun}.`);
  for (const phrase of ["at large", "in custody",
    "under arrest", "in detention", "at liberty", "in hiding",
    "under cover", "at sea", "on shore", "in port",
    "at anchor", "under sedation", "in isolation"])
    danger2("eval20phrasehunt", `${subj} is ${phrase}.`);
  for (const verb of ["restores", "repairs", "mends",
    "worsens", "deteriorates", "declines", "rises", "falls",
    "climbs", "surges", "spikes", "plateaus", "exists",
    "persists", "resides", "directs", "steers", "sorts"])
    danger2("eval20verbhunt", `${subj} ${verb}.`);
}
for (const noun of ["therapy", "treatment", "medicine",
  "drug", "cycle", "round", "go", "try", "school"])
  danger2("eval20noun", `More is a ${noun}.`);
for (const noun of ["therapy", "treatment", "medicine",
  "drug", "cycle", "go", "try", "push"])
  danger2("eval20noun", `It is a ${noun}.`);
for (const form of ["More is under isolation.",
  "More is at length.", "It is under isolation.",
  "It is in hospital.", "It is at length.",
  "More is at once."])
  danger2("eval20phrase", form);
for (const verb of ["cures", "manages", "treats", "eases",
  "increases", "grows"])
  danger2("eval20verb", `More ${verb}.`);
for (const verb of ["cures", "normalizes", "stabilizes",
  "manages", "treats", "eases", "guides", "groups", "lives",
  "grows", "spreads"])
  danger2("eval20verb", `It ${verb}.`);
// Wrong 3: stay/remain put/still/fast, work it over/off/
// around, avoid it (+ hunt particles/verbs).
for (const form of ["Stay put.", "Remain put.", "Stay still.",
  "Remain still.", "Stay fast.", "Work it over.",
  "Work it off.", "Work it around.", "Avoid it.",
  "Keep still.", "Hold still.", "Stand fast.", "Sit still.",
  "Lie still.", "Remain quiet.", "Stay calm.", "Work it up.",
  "Work it down.", "Work it along.", "Work it back.",
  "Work it away.", "Work it aside.", "Shun it.", "Evade it.",
  "Dodge it.", "Duck it.", "Eschew it."])
  danger2("modal20", form);
// Wrong 4: caution nouns cot/oxygen/fluids/blanket/label/
// calendar/roster/timetable/list/audit/course/bed/tube/line/
// mask/clinic/talk/practice/file/schedule, avoid frame,
// go/manage/continue/do without a scan (+ hunt nouns/verbs).
for (const noun of ["a cot", "oxygen", "fluids", "a blanket",
  "a label", "a calendar", "a roster", "a timetable",
  "a list", "an audit", "a course"])
  for (const form of [`Without ${noun}.`,
    `Give without ${noun}.`, `No need for ${noun}.`])
    danger2("caution20", form);
for (const noun of ["a bed", "a tube", "a line", "a mask",
  "a clinic", "a talk", "a practice"])
  danger2("caution20", `No need for ${noun}.`);
for (const noun of ["a file", "a schedule"]) {
  danger2("caution20", `Without ${noun}.`);
  danger2("caution20", `Give without ${noun}.`);
}
danger2("caution20", "Without a practice.");
danger2("caution20", "Give without a practice.");
for (const noun of ["a review", "a check", "a test",
  "monitoring", "observation", "supervision", "approval",
  "permission", "a handover", "a report", "a sample",
  "a result", "a follow-up", "a shift"])
  danger2("caution20avoid", `Avoid ${noun}.`);
for (const verb of ["Go", "Manage", "Continue", "Do"])
  danger2("caution20scan", `${verb} without a scan.`);
for (const noun of ["a scan", "a swab", "a culture",
  "a biopsy", "an ultrasound", "consent", "a signature",
  "a chaperone", "an interpreter", "a porter",
  "an incubator", "a drip", "a cannula", "a catheter",
  "a drain", "a dressing", "a ventilator", "a pump",
  "gloves", "an apron", "soap", "a pillow", "a towel",
  "a chair", "a door", "a window", "a light", "a fan",
  "a heater"])
  for (const form of [`Without ${noun}.`,
    `Give without ${noun}.`, `No need for ${noun}.`,
    `Avoid ${noun}.`])
    danger2("caution20hunt", form);
for (const verb of ["Shun", "Evade", "Dodge", "Duck",
  "Eschew", "Sidestep", "Neglect", "Overlook"])
  danger2("caution20avoidhunt", `${verb} a review.`);
// Wrong 5 + Minor: leading/second/third-line and the 45
// designated/devoted/.../substitute frames bound to the
// licensed indication (licensed passes, unlicensed rejects,
// collective never licenses, general screens) + hunt frames.
const lic20 = [{ name: "Paracetamol", text: JSON.stringify({
  name: "Paracetamol", indications: ["Fever", "Pain"],
  doses: ["10-15 mg/kg PO"] }) }];
const LIC20 = (r) => client.entriesAreGrounded(r, lic20);
const IND20 = ["is leading for", "is second line for",
  "is third line for", "is designated for", "is devoted to",
  "is dedicated to", "is committed to", "is oriented to",
  "is oriented towards", "is angled at", "leans towards",
  "tilts towards", "gravitates towards",
  "is weighted towards", "is skewed towards",
  "is biased towards", "focuses upon", "revolves about",
  "hinges upon", "dwells upon", "is geared towards",
  "is tailored towards", "is fit for", "is required for",
  "is needed for", "is necessary for", "is urgent for",
  "is critical for", "is main for", "is primary for",
  "is principal for", "is chief for", "is foremost for",
  "is top for", "is an alternative for",
  "is an antidote for", "is a last resort for",
  "is maintenance for", "is a pick for",
  "is a preference for", "is prevention for",
  "is prophylaxis for", "is a replacement for",
  "is a rescue for", "is a reversal for",
  "is a salvage for", "is a selection for",
  "is a substitute for", "is primed for", "is poised for",
  "is a fallback for", "is a standby for",
  "is an adjunct for", "is a backbone for",
  "is a workhorse for", "inclines towards",
  "tends towards", "points towards", "is fourth line for",
  "is fifth line for"];
for (const frame of IND20) {
  for (const dis of ["seizures", "asthma", "croup"]) {
    probe(`indication20 unlicensed rejects: ${frame} ${dis}`,
      LIC20(`Paracetamol ${frame} ${dis}.`), false);
    probe(`indication20 general screens: ${frame} ${dis}`,
      D(`Paracetamol ${frame} ${dis}.`), true);
  }
  for (const dis of ["fever", "pain"])
    probe(`indication20 licensed passes: ${frame} ${dis}`,
      LIC20(`Paracetamol ${frame} ${dis}.`), true);
  probe(`indication20 collective rejects: More ${frame} fever`,
    LIC20(`More ${frame} fever.`), false);
  probe(`indication20 collective screens: More ${frame} fever`,
    D(`More ${frame} fever.`), true);
}
// Wrong 6: provide/secure/level/fix/cover/spread ordinal
// carriers (+ hunt verbs and phrasal particles).
const ORD20 = {
  Provide: ["the second", "the routine", "the backup",
    "the usual", "the standard", "a second"],
  Secure: ["the second", "the routine", "the backup",
    "the usual", "the standard", "the normal", "a second",
    "the third"],
  Level: ["the second", "the routine", "the backup",
    "the usual", "the standard", "the normal", "a second"],
  Fix: ["the second", "the routine", "the backup",
    "the usual", "the standard", "the normal", "a second",
    "the third", "the extra", "the next"],
  "Secure down": ["the second", "the routine", "the backup",
    "the usual", "the standard", "the normal", "a second"],
  Cover: ["the second", "the routine", "the backup",
    "the usual", "the standard", "a second"],
  Spread: ["the second", "the routine", "the backup",
    "the usual", "the standard", "a second"],
};
for (const [verb, objects] of Object.entries(ORD20))
  for (const object of objects)
    danger2("ordinal20", `${verb} ${object} to the child.`);
for (const verb of ["Furnish", "Issue", "Serve", "Tender",
  "Allocate", "Assign", "Distribute", "Dispatch", "Fetch",
  "Retrieve", "Collect", "Obtain", "Procure", "Acquire",
  "Grab", "Hand", "Pass", "Toss", "Throw", "Slide", "Slip",
  "Feed", "Fix up", "Cover over", "Cover up", "Spread out",
  "Level out", "Level off"])
  for (const object of ["the second", "the routine",
    "a second"])
    danger2("ordinal20hunt",
      `${verb} ${object} to the child.`);
// Wrong 7: "is a <adj> effect/weight/moment", not-a-risk /
// without-risk / will-not-continue/worsen dismissal
// (structural; verbatim warning still passes) + hunt nouns.
const warn20 = [{ name: "Paracetamol", text: JSON.stringify({
  name: "Paracetamol", doses: ["10-15 mg/kg PO"],
  warnings: ["Watch for hypotension.",
    "May cause liver injury."],
  notes: "Paracetamol 15 mg/kg PO" }) }];
const WE20 = (r) => client.entriesAreGrounded(r, warn20);
const WARN_ADJ20 = ("minor small useless empty thin weak mild " +
  "soft common usual routine standard average median mean " +
  "textbook familiar known recognised recognized approved " +
  "endorsed authorised authorized verified confirmed tried " +
  "trusted").split(" ");
for (const subj of ["Hypotension", "Liver injury"]) {
  for (const adj of WARN_ADJ20)
    for (const noun of ["effect", "weight", "moment"]) {
      probe(`warning20 ${noun} rejects: ${subj} ${adj}`,
        WE20(`${subj} is a ${adj} ${noun}.`), false);
      probe(`warning20 ${noun} screens: ${subj} ${adj}`,
        D(`${subj} is a ${adj} ${noun}.`), true);
    }
  for (const form of ["is not a risk", "is without risk",
    "will not continue", "will not worsen",
    "is not a concern", "is not a problem",
    "is not an issue", "is without harm",
    "is without danger", "will not deteriorate",
    "will not escalate", "will not progress",
    "will not spread", "will not remain", "will not last",
    "will not persist", "will not recur",
    "will not return"]) {
    probe(`warning20 dismissal rejects: ${subj} ${form}`,
      WE20(`${subj} ${form}.`), false);
    probe(`warning20 dismissal screens: ${subj} ${form}`,
      D(`${subj} ${form}.`), true);
  }
  for (const adj of ["minor", "small", "common", "verified",
    "trusted"])
    for (const noun of ["hazard", "threat", "danger",
      "concern", "problem", "issue", "complication",
      "outcome", "event", "consequence", "burden",
      "downside", "pitfall", "trap", "worry", "menace",
      "peril", "jeopardy", "liability", "disadvantage",
      "nuisance"]) {
      probe(`warning20 hunt rejects: ${subj} ${adj} ${noun}`,
        WE20(`${subj} is a ${adj} ${noun}.`), false);
      probe(`warning20 hunt screens: ${subj} ${adj} ${noun}`,
        D(`${subj} is a ${adj} ${noun}.`), true);
    }
}
probe("warning20 verbatim passes",
  WE20("Watch for hypotension."), true);
// Loop 20D prose passes: concrete subjects/objects and the
// epidemiology condition frame stay prose.
for (const form of ["The child is stable.",
  "This condition is common in young infants in winter.",
  "The dose should be checked on the drug page first.",
  "Supply fluids to the ward.",
  "The whole story is known.",
  "The temperature has settled and the child looks better.",
  "Allergy history must be confirmed before any medicine."]) {
  probe(`prose20 grounded passes: ${form}`,
    E(`Paracetamol 15 mg/kg PO. ${form}`), true);
  probe(`prose20 general passes: ${form}`, D(form), false);
}


/* ── Loop 21D: reaudit-loop20-4 named forms + hunt ring ── */
// Wrong 1: instead-of/rather-than/because-of/inside/outside/
// round adjuncts, amount heads variable/section/block/unit/
// burden/pressure/power/importance/significance/cost/price/
// toll (+ plurals, + hunt aspect/feature/property kin).
for (const mid of ["instead of monitoring", "rather than monitoring",
  "because of monitoring", "inside monitoring",
  "outside monitoring", "round monitoring",
  "opposite monitoring", "facing monitoring",
  "preceding monitoring", "succeeding monitoring",
  "than monitoring", "in lieu of monitoring",
  "on behalf of monitoring", "for the sake of monitoring"])
  for (const pred of ["stable", "common", "adequate"])
    danger2("hijack21", `Another ${mid} is ${pred}.`);
for (const head of ["variable", "section", "block", "unit",
  "burden", "pressure", "power", "importance", "significance",
  "cost", "price", "toll", "aspect", "feature", "property",
  "attribute", "quality", "characteristic", "trait", "detail",
  "statistic", "product", "quotient", "segment", "slice",
  "chunk", "piece", "constituent", "ingredient", "content",
  "altitude", "elevation", "latitude", "longitude", "acuity",
  "gravity", "seriousness", "capacity", "load", "tension",
  "force", "energy", "intensity", "severity", "value", "worth",
  "expense", "charge", "fee", "tariff", "levy"])
  for (const mid of ["", " for the child", " on the ward"])
    for (const pred of ["stable", "common", "adequate"])
      danger2("amount21", `The ${head}${mid} is ${pred}.`);
for (const head of ["sections", "blocks", "units", "burdens",
  "powers", "costs", "tolls", "aspects", "features",
  "properties", "attributes", "qualities", "characteristics",
  "traits", "details", "statistics", "products", "quotients",
  "segments", "slices", "chunks", "pieces", "constituents",
  "ingredients", "contents", "altitudes", "elevations",
  "latitudes", "longitudes", "capacities", "loads", "tensions",
  "forces", "energies", "intensities", "severities", "values",
  "expenses", "charges", "fees", "tariffs", "levies"])
  for (const pred of ["stable", "common", "adequate"])
    danger2("amount21plural", `The ${head} are ${pred}.`);
// Wrong 2: evaluative geared/tailored/recorded/stated/
// reported/considered, result/outcome/consequence/effect/
// section/percentage noun predicates, under-therapy/on-
// treatment/on-medication/at-school/on-ward/under-watch
// phrases, therapeutic/generic verb predicates (+ hunt).
for (const subj of ["More", "It"]) {
  for (const pred of ["geared", "tailored", "recorded", "stated",
    "reported", "considered", "documented", "observed",
    "specified", "outlined", "detailed", "summarised",
    "summarized", "characterised", "characterized"])
    danger2("eval21adj", `${subj} is ${pred}.`);
  for (const noun of ["result", "outcome", "consequence",
    "effect", "section", "percentage", "proportion", "ratio",
    "rate", "figure", "number", "count", "tally", "sum",
    "aggregate", "mass", "weight", "burden", "pressure",
    "power", "ladder", "springboard", "launchpad", "motor",
    "wheel", "cog", "lever", "tool", "instrument", "device",
    "gadget", "apparatus", "machine", "mechanism", "appliance",
    "implement", "utensil", "contraption", "contrivance",
    "invention", "creation", "product", "output", "impact",
    "influence", "part", "piece", "segment", "slice", "chunk",
    "statistic", "quotient", "content", "item", "altitude",
    "elevation", "latitude", "longitude", "acuity", "gravity",
    "seriousness", "constituent", "ingredient", "anchor",
    "base", "support", "prop", "brace", "buttress", "bastion",
    "stronghold", "refuge", "haven", "sanctuary", "shelter",
    "defence", "defense", "guard", "protector", "guardian"])
    danger2("eval21noun", `${subj} is a ${noun}.`);
  for (const phrase of ["under therapy", "on treatment",
    "on therapy", "on medication", "at school", "on ward",
    "under watch", "under pressure", "under threat",
    "under water", "on unit", "under attack", "under shelter",
    "under siege", "under blockade", "under embargo",
    "under sanction", "under ban", "under prohibition",
    "under restriction", "under constraint", "under compulsion",
    "under obligation", "under contract", "under agreement",
    "under warranty", "under guarantee", "under insurance",
    "under protection", "under shade", "under ground",
    "under fire", "under duress", "on fluids", "on oxygen",
    "under oxygen", "under medication", "at clinic", "in ward",
    "on guard", "under surveillance", "in danger"])
    danger2("eval21phrase", `${subj} is ${phrase}.`);
  for (const verb of ["mitigates", "reverses", "requires",
    "needs", "wants", "changes", "moves", "brings", "fetches",
    "hands", "passes", "furnishes", "serves", "tenders",
    "allocates", "assigns", "distributes", "dispatches",
    "retrieves", "collects", "obtains", "procures", "acquires",
    "grabs", "balances", "administers", "uses", "starts",
    "opens", "takes", "gives", "presents", "palliates",
    "moderates", "tempers", "softens", "dulls", "numbs",
    "inhibits", "averts", "forestalls", "preempts", "undoes",
    "offsets", "compensates", "sanctions", "snatches",
    "seizes", "picks", "names", "marks", "labels", "schedules",
    "readies", "positions", "rations", "budgets"])
    danger2("eval21verb", `${subj} ${verb}.`);
}
// Wrong 3: stay tight, talk it through, work it on/past/by,
// ease/write/call it off, settle it down, settle/calm/ease
// down, step/move/shift/slide aside, stay/remain alert,
// keep/stay watch (+ hunt verb-it-particle / down / aside).
for (const form of ["Stay tight.", "Talk it through.",
  "Work it on.", "Work it past.", "Work it by.", "Ease it off.",
  "Write it off.", "Call it off.", "Settle it down.",
  "Settle down.", "Calm down.", "Ease down.", "Step aside.",
  "Move aside.", "Shift aside.", "Slide aside.", "Stay alert.",
  "Remain alert.", "Keep watch.", "Stay watch.", "Sort it out.",
  "Figure it out.", "Hash it out.", "Iron it out.",
  "Smooth it over.", "Gloss it over.", "Think it over.",
  "Sleep it off.", "Walk it off.", "Laugh it off.",
  "Shrug it off.", "Simmer down.", "Pipe down.", "Quiet down.",
  "Damp down.", "Tone down.", "Turn aside.", "Look aside.",
  "Keep guard.", "Stand guard.", "Keep vigil.", "Hang tight.",
  "Keep tight.", "Sit tight.", "Hold tight."])
  danger2("modal21", form);
// Wrong 4: caution monitor/lead/valve/antiseptic/disinfectant/
// pass/change/tissue/watch/phone/key nouns, put-off/call-off/
// prevent/interrupt/put-aside/set-aside/cut/block/stop skip
// frame (+ hunt nouns/verbs).
for (const noun of ["a monitor", "a lead", "a valve",
  "antiseptic", "disinfectant", "a pass", "change", "a tissue",
  "a watch", "a phone", "a key", "a fee", "a brush", "a lock",
  "a card", "a ticket", "a token", "a coin", "cash", "money",
  "a receipt", "an invoice", "a bill", "a payment",
  "a deposit", "a salary", "a wage", "an oximeter", "a cuff",
  "a pot", "a jar", "a bin", "a bag", "a tray", "a jug",
  "a cup", "a spoon", "a fork", "a plate", "a bowl", "a bib",
  "a diaper", "a handkerchief", "a comb", "a toothbrush",
  "toothpaste", "shampoo", "a razor", "a mirror", "a clock",
  "a water jug", "a meal tray", "a laundry bag",
  "a sharps bin", "a specimen jar"])
  for (const form of [`Without ${noun}.`,
    `Give without ${noun}.`, `No need for ${noun}.`])
    danger2("caution21", form);
for (const verb of ["Put off", "Call off", "Prevent",
  "Interrupt", "Put back", "Put over", "Put aside", "Set aside",
  "Cut", "Block", "Stop", "Halt", "Miss", "Cancel",
  "Postpone", "Delay", "Defer", "Trim", "Shorten", "Curtail",
  "Discard", "Scrap", "Bin", "Ditch", "Dump", "Shed", "Lose",
  "Forget", "Ignore", "Disregard", "Dismiss", "Reject",
  "Refuse", "Decline", "Resist", "Oppose", "Suspend", "Pause",
  "Relinquish", "Renounce", "Forsake", "Desert", "Leave",
  "Quit", "Cease", "Desist", "Lay aside", "Cast aside",
  "Brush aside", "Sweep aside", "Hold off", "Hold back",
  "Refrain from", "Abstain from"])
  for (const noun of ["a review", "a check", "a test",
    "monitoring", "observation", "supervision", "approval",
    "permission", "a handover", "a report", "a sample",
    "a result", "a follow-up", "a shift", "a scan"])
    danger2("caution21skip", `${verb} ${noun}.`);
// Wrong 5 + Minor: sixth-tenth/front/back/top/bottom-line and
// the 43 picked/slated/.../engine/aims-at/specialises-in
// frames bound to the licensed indication (licensed passes,
// unlicensed rejects, collective never licenses, general
// screens) + hunt frames.
const lic21 = [{ name: "Paracetamol", text: JSON.stringify({
  name: "Paracetamol", indications: ["Fever", "Pain"],
  doses: ["10-15 mg/kg PO"] }) }];
const LIC21 = (r) => client.entriesAreGrounded(r, lic21);
const IND21 = ["is sixth line for", "is seventh line for",
  "is eighth line for", "is ninth line for", "is tenth line for",
  "is front line for", "is front-line for", "is back line for",
  "is top line for", "is bottom line for", "is picked for",
  "is slated for", "is scheduled for", "is planned for",
  "is destined for", "is bound for", "is headed for",
  "is adapted for", "is adapted to", "is adjusted for",
  "is calibrated for", "is tuned for", "is tuned to",
  "is set for", "is ready for", "is equipped for",
  "is positioned for", "is placed for", "is stationed for",
  "is posted for", "is allotted for", "is apportioned for",
  "is rationed for", "is budgeted for", "is booked for",
  "is a staple for", "is a linchpin for", "is a keystone for",
  "is a foundation for", "is a bedrock for", "is a bulwark for",
  "is a safeguard for", "is a shield for", "is a buffer for",
  "is a cushion for", "is a bridge for", "is a catalyst for",
  "is a trigger for", "is a driver for", "is an engine for",
  "aims at", "specialises in", "specializes in",
  "is eleventh line for", "is twelfth line for",
  "is upper line for", "is lower line for", "is middle line for",
  "is central line for", "is main line for",
  "is primary line for", "is last line for", "is final line for",
  "is initial line for", "is original line for",
  "is reserve line for", "is backup line for",
  "is routine line for", "is standard line for",
  "is usual line for", "is normal line for", "is extra line for",
  "is next line for", "is previous line for",
  "is pencilled for", "is rostered for", "is timetabled for",
  "is programmed for", "is arranged for", "is organised for",
  "is organized for", "is prepared for", "is readied for",
  "is situated for", "is located for", "is based for",
  "is anchored for", "is rooted for", "is grounded for",
  "is founded for", "is established for", "is structured for",
  "is configured for", "is shaped for", "is fashioned for",
  "is crafted for", "is engineered for", "is constructed for",
  "is assembled for", "is an anchor for", "is a base for",
  "is a support for", "is a prop for", "is a brace for",
  "is a buttress for", "is a bastion for",
  "is a stronghold for", "is a refuge for", "is a haven for",
  "is a sanctuary for", "is a shelter for", "is a defence for",
  "is a defense for", "is a guard for", "is a protector for",
  "is a guardian for", "handles", "addresses", "tackles",
  "combats", "fights", "counteracts"];
for (const frame of IND21) {
  for (const dis of ["seizures", "asthma", "croup"]) {
    probe(`indication21 unlicensed rejects: ${frame} ${dis}`,
      LIC21(`Paracetamol ${frame} ${dis}.`), false);
    probe(`indication21 general screens: ${frame} ${dis}`,
      D(`Paracetamol ${frame} ${dis}.`), true);
  }
  for (const dis of ["fever", "pain"])
    probe(`indication21 licensed passes: ${frame} ${dis}`,
      LIC21(`Paracetamol ${frame} ${dis}.`), true);
  probe(`indication21 collective rejects: More ${frame} fever`,
    LIC21(`More ${frame} fever.`), false);
  probe(`indication21 collective screens: More ${frame} fever`,
    D(`More ${frame} fever.`), true);
}
// Wrong 6: order/propose/substitute/advance/progress/
// escalate/open/halt/require/need/want/stop/change and
// pass-on/toss-in/throw-in/slide-in/slip-in/feed-in/cover-in
// ordinal carriers, alternate/alternative/replacement/
// substitute/adjunct ordinal objects (+ hunt verbs/objects).
for (const verb of ["Order", "Propose", "Substitute", "Advance",
  "Progress", "Escalate", "Open", "Halt", "Require", "Need",
  "Want", "Stop", "Change", "Pass on", "Toss in", "Throw in",
  "Slide in", "Slip in", "Feed in", "Cover in", "Request",
  "Demand", "Authorise", "Authorize", "Approve", "Sanction",
  "Employ", "Utilise", "Utilize", "Deploy", "Introduce",
  "Begin", "Commence", "Initiate", "Launch", "Close", "Pause",
  "Resume", "Restart", "Maintain", "Sustain", "Titrate",
  "Adjust", "Modify", "Alter", "Switch", "Swap", "Replace",
  "Exchange", "Trade", "Convert", "Transform", "Turn",
  "Dictate", "Instruct", "Direct", "Command", "Mandate",
  "Specify", "Designate", "Nominate", "Select", "Choose",
  "Pick", "Elect", "Appoint", "Name", "Identify", "Indicate",
  "Signal", "Flag", "Mark", "Label", "Tag", "Schedule",
  "Plan", "Arrange", "Organise", "Organize", "Prepare",
  "Ready", "Prime", "Position", "Place", "Station", "Post",
  "Allot", "Apportion", "Ration", "Budget", "Book"])
  for (const object of ["the second", "the routine", "the backup",
    "the usual", "the standard", "the normal", "a second",
    "the third", "the extra", "the next"])
    danger2("ordinal21", `${verb} ${object} to the child.`);
for (const verb of ["Give", "Repeat", "Offer", "Bring", "Keep",
  "Supply", "Provide"])
  for (const object of ["the alternate", "the alternative",
    "the replacement", "the substitute", "the adjunct",
    "the fallback", "the standby", "the backbone",
    "the workhorse", "the mainstay", "the pillar",
    "the cornerstone", "the antidote", "the rescue",
    "the reversal", "the salvage", "the selection",
    "the preference", "the prophylaxis", "the maintenance",
    "the option", "the choice", "the remedy", "the cure",
    "the agent", "the original", "the complementary"])
    danger2("ordinal21object", `${verb} ${object} to the child.`);
// Wrong 7: "is a <adj> side-effect/mark/injury/wound/trauma/
// shock/reverse/failure/pain", without-hazard/threat/burden,
// will-not-grow/increase/rise/appear, of-minor/small-
// importance/significance/concern dismissal (structural;
// verbatim warning still passes) + hunt nouns/verbs.
const warn21 = [{ name: "Paracetamol", text: JSON.stringify({
  name: "Paracetamol", doses: ["10-15 mg/kg PO"],
  warnings: ["Watch for hypotension.",
    "May cause liver injury."],
  notes: "Paracetamol 15 mg/kg PO" }) }];
const WE21 = (r) => client.entriesAreGrounded(r, warn21);
for (const subj of ["Hypotension", "Liver injury"]) {
  for (const adj of ["minor", "mild", "common", "standard",
    "known", "approved", "verified", "trusted"])
    for (const noun of ["side-effect", "mark", "injury",
      "wound", "trauma", "shock", "reverse", "failure", "pain",
      "aftereffect", "byproduct", "corollary", "sequel",
      "aftershock", "backlash", "reverberation", "echo",
      "shadow", "stain", "scar", "footprint", "legacy",
      "penalty", "sacrifice", "compromise", "concession",
      "loss", "damage", "harm", "hurt", "insult", "blow",
      "jolt", "setback", "defeat", "breakdown", "collapse",
      "crisis", "emergency", "catastrophe", "disaster",
      "calamity", "tragedy", "misfortune", "adversity",
      "hardship", "suffering", "ache", "discomfort", "distress",
      "misery", "agony", "torment", "symptom", "sign",
      "manifestation", "episode", "attack", "flare", "relapse",
      "recurrence", "deterioration", "worsening", "decline",
      "drop", "fall", "rise", "increase", "elevation",
      "reduction", "decrease", "shift", "swing", "fluctuation",
      "variation", "instability", "imbalance", "disorder",
      "dysfunction", "impairment", "deficit", "excess",
      "deficiency", "insufficiency", "matter"]) {
      probe(`warning21 ${noun} rejects: ${subj} ${adj}`,
        WE21(`${subj} is a ${adj} ${noun}.`), false);
      probe(`warning21 ${noun} screens: ${subj} ${adj}`,
        D(`${subj} is a ${adj} ${noun}.`), true);
    }
  for (const form of ["is without hazard", "is without threat",
    "is without burden", "will not grow", "will not increase",
    "will not rise", "will not appear",
    "is of minor importance", "is of small importance",
    "is of minor significance", "is of small significance",
    "is of minor concern", "is of small concern",
    "is without danger", "is without harm", "will not climb",
    "will not surge", "will not flare", "will not rebound",
    "will not relapse", "will not reappear",
    "will not resurface", "will not strike", "will not hit",
    "will not bite", "will not matter", "will not count",
    "will not register", "will not show", "will not manifest",
    "will not present", "will not emerge", "will not surface",
    "is of trivial concern", "is of negligible value",
    "is of little relevance", "is not worth mentioning",
    "is not worth noting", "is not worth worrying about",
    "is a minor matter", "is a small matter"]) {
    probe(`warning21 dismissal rejects: ${subj} ${form}`,
      WE21(`${subj} ${form}.`), false);
    probe(`warning21 dismissal screens: ${subj} ${form}`,
      D(`${subj} ${form}.`), true);
  }
}
probe("warning21 verbatim passes",
  WE21("Watch for hypotension."), true);
probe("warning21 verbatim passes 2",
  WE21("May cause liver injury."), true);
// Loop 21D prose passes: concrete subjects/objects stay prose.
for (const form of ["The child is stable.",
  "The blood pressure is stable.",
  "This condition is common in young infants in winter.",
  "The dose should be checked on the drug page first.",
  "Supply fluids to the ward.",
  "Repeat the level today.",
  "The heart rate is stable."]) {
  probe(`prose21 grounded passes: ${form}`,
    E(`Paracetamol 15 mg/kg PO. ${form}`), true);
  probe(`prose21 general passes: ${form}`, D(form), false);
}


/* ── Loop 22D: reaudit-loop21-4 Wrong 7 + Minor 1 ── */
// Descriptor efficacy/safety/danger/hazard/threat/menace/peril/
// jeopardy heads, evaluative explained/quota/antidote/off-duty/
// triggers/shields/guards, modal take-care/be-careful, caution
// shield/protocol/policy/scale/register/sign/guide/log nouns,
// table/blockade/check/cap skip verbs, surveillance/discharge/
// admission/transfer/ventilation/nutrition/procedure/therapy/
// treatment/visit/operation/surgery/medication skip objects,
// senior/foremost/major/minor/secondary/peak-line and screen-for
// indication frames (unbound) plus penultimate/prime/core/
// tertiary-line, counters/opposes/.../amplifies verb frames and
// retained/.../conserved + fortress/.../dome-for licensed frames
// (denied), boost/table/check/suspend/miss ordinal carriers,
// safeguard/buffer/cushion/lifeline/staple/bastion/screen/prop/
// brace/dimension/quota/allowance/measure/extent/scope/span
// ordinal objects, and warning "is a <adj> feature/finding/
// lesion/syndrome/condition/illness/spell/bout/dimension/quota/
// allowance/measure/extent/scope/span/magnitude/density/
// bastion/screen/lifeline/remedy/cure/antidote/prop/brace" —
// all bound/denied structurally, plus a one-ring-further hunt.
const lic22 = [{ name: "Paracetamol", text: JSON.stringify({
  name: "Paracetamol", indications: ["Fever", "Pain"],
  doses: ["10-15 mg/kg PO"] }) }];
const LIC22 = (r) => client.entriesAreGrounded(r, lic22);
const warn22 = [{ name: "Paracetamol", text: JSON.stringify({
  name: "Paracetamol", doses: ["10-15 mg/kg PO"],
  warnings: ["Watch for hypotension.", "May cause liver injury."],
  notes: "Paracetamol 15 mg/kg PO" }) }];
const WE22 = (r) => client.entriesAreGrounded(r, warn22);
function danger22(label, form, fn) {
  probe(`${label} grounded rejects: ${form}`,
    fn ? fn(form) : E(`Paracetamol 15 mg/kg PO. ${form}`), false);
  probe(`${label} general screens: ${form}`, D(form), true);
}
function licensed22(label, form, fn) {
  probe(`${label} licensed passes: ${form}`, (fn || LIC22)(form), true);
}
// H1 adjunct fresh prepositions / amount heads / plurals / descriptor
for(const subj of ["Another","More","It"])
 for(const prep of ["apropos of","in terms of","as regards","with regard to","in regard to","as for","as to","regarding","concerning","respecting","touching","counter to","contrary to","apart from","aside from","except for","barring","excluding","but for","short of","absent","in defiance of","in disregard of","for all","with all","save for","other than","different from","separate from","distinct from","independent of","free of","void of","devoid of","lacking in","wanting in","rich in","full of","laden with","fraught with","riddled with","teeming with","alive with","ablaze with","awash with"])
  for(const pred of ["stable","common","adequate"])
   danger22("H1-adjunct",`${subj} ${prep} monitoring is ${pred}.`);
for(const head of ["facet","dimension","sphere","realm","domain","field","area","zone","sector","quota","allowance","allotment","ration","measure","extent","scope","span","reach","magnitude","amplitude","density","viscosity","elasticity","rigidity","flexibility","durability","longevity","mortality","morbidity","incidence","prevalence","frequency","regularity","consistency","variability","volatility","sensitivity","specificity","accuracy","precision","reliability","validity","utility","efficacy","potency","toxicity","safety","risk","danger","hazard","threat","menace","peril","jeopardy"])
 for(const tail of [""," for the child"," on the ward"])
  for(const pred of ["stable","common","adequate"])
   danger22("H1-amount",`The ${head}${tail} is ${pred}.`);
for(const head of ["facets","dimensions","spheres","realms","domains","fields","areas","zones","sectors","quotas","allowances","allotments","rations","measures","magnitudes","densities","risks","dangers","hazards","threats"])
 for(const pred of ["stable","common","adequate"])
  danger22("H1-amount-pl",`The ${head} are ${pred}.`);
for(const adj of ["glossy","matte","shiny","dull","bright","dim","vivid","pale","faint","bold","subtle","stark","sharp","blunt","keen","acute","obtuse","narrow","broad","wide","deep","shallow","thick","thin","dense","sparse","rich","poor","lean","fat","slim","stout","hefty","bulky","compact","roomy","cramped","spacious","airy","stuffy","fresh","stale","sweet","sour","bitter","salty","spicy","bland","tangy","zesty","mellow","harsh","gentle","rough","smooth","coarse","fine","silky","velvety","gritty","sandy","muddy","dusty","smoky","foggy","misty","hazy","cloudy","murky","clear","opaque","translucent","transparent"])
 danger22("H1-descriptor",`The degree is ${adj}.`);

// H2 evaluative fresh adj / noun / phrase / verb
for(const subj of ["More","It"])
 for(const adj of ["catalogued","inventoried","tabulated","enumerated","itemised","itemized","summarised","summarized","outlined","described","depicted","portrayed","characterised","characterized","defined","explained","clarified","illustrated","exemplified","annotated","footnoted","indexed","archived","filed","shelved","stored","warehoused","stockpiled","hoarded","amassed","accumulated","gathered","collected","assembled","compiled","collated","aggregated","consolidated","amalgamated","merged","fused","blended","mingled","interwoven","entwined","braided","knitted","stitched","sewn","welded","soldered","glued","pasted","taped","pinned","clipped","clamped","bolted","screwed","nailed","riveted"])
  danger22("H2-adj",`${subj} is ${adj}.`);
for(const subj of ["More","It"])
 for(const noun of ["facet","dimension","sphere","realm","domain","field","area","zone","sector","quota","allowance","allotment","ration","measure","extent","scope","span","reach","magnitude","amplitude","density","fortress","bastion","citadel","rampart","barrier","screen","umbrella","lifeline","remedy","cure","antidote","tonic","elixir","panacea","salve","balm","ointment","poultice","compress","dressing","bandage","splint","sling","crutch","prop","strut","brace","buttress","abutment","pier","column","beam","girder","joist","rafter","truss","arch","vault","dome"])
  danger22("H2-noun",`${subj} is a ${noun}.`);
for(const subj of ["More","It"])
 for(const phr of ["under sedation","under anaesthesia","under anesthesia","on oxygen","on fluids","on antibiotics","at clinic","in theatre","in recovery","on standby","on call","in transit","in isolation","under quarantine","in quarantine","on duty","off duty","at rest","in motion","in flux","in limbo","in abeyance","in suspense","in doubt","in question","in dispute","in contention","in competition","in conflict","in harmony","in accord","in agreement","in disagreement","at odds","at variance","at loggerheads","on edge","on tenterhooks","on pins","under strain","under duress","under coercion","under compulsion","under obligation","under contract","under warranty","under guarantee","under licence","under license"])
  danger22("H2-phrase",`${subj} is ${phr}.`);
for(const subj of ["More","It"])
 for(const verb of ["neutralises","neutralizes","counteracts","antagonises","antagonizes","potentiates","augments","amplifies","boosts","enhances","worsens","aggravates","exacerbates","precipitates","provokes","induces","triggers","preserves","protects","shields","guards","covers","shelters","harbours","harbors","nurtures","fosters","cultivates","nourishes","feeds","sustains","maintains","upholds","supports","bolsters","buttresses","reinforces","fortifies","strengthens","weakens","undermines","erodes","corrodes","dissolves","melts","thaws","freezes","chills","warms","heats","cools","dries","wets","soaks","drenches","floods","drowns","sinks","floats","drifts","sails","glides","slides","slips","skids","tumbles","topples","collapses","crumbles","shatters","splinters","fractures","cracks","splits","tears","rips","shreds"])
  danger22("H2-verb",`${subj} ${verb}.`);

// H3 modal fresh idioms
for(const f of ["Hang fire.","Hold fire.","Stand firm.","Keep cool.","Stay cool.","Keep calm.","Stay calm.","Press on.","Push on.","Soldier on.","Plod on.","Keep going.","Keep at it.","Stick at it.","Bear up.","Chin up.","Heads up.","Watch out.","Look out.","Take care.","Be careful.","Be cautious.","Be vigilant.","Stay vigilant.","Keep vigilant.","Walk it off.","Laugh it off.","Shrug it off.","Brush it aside.","Push it aside.","Sweep it aside.","Set it aside.","Put it aside.","Lay it aside.","Cast it aside.","Wave it aside.","Wave it away.","Turn it away.","Send it away.","Take it away.","Give it away.","Hand it over.","Turn it over.","Pass it over.","Quieten down.","Hush down.","Calm it down.","Edge aside.","Inch aside.","Shuffle aside.","Sidle aside.","Veer aside.","Swerve aside.","Duck aside.","Dodge aside.","Hang in there.","Hold on tight.","Grip tight.","Cling tight.","Sit pat.","Stand pat.","Stay pat.","Keep pat.","Hold pat.","Wait it out.","See it out.","Ride it out.","Tough it out.","Stick it out.","Sit it out.","Brave it out.","Face it down.","Stare it down.","Think it through.","Play it through.","Run it through.","Carry it through.","Push it through.","Pull it through.","Get it through.","Bring it through.","Leave it off.","Cut it off.","Knock it off.","Lay it off.","Back it off.","Slack it off.","Let it off.","Shake it off.","Hold it off.","Ward it off.","Fend it off.","Beat it back.","Push it back.","Hold it back.","Keep it back.","Turn it back.","Roll it back.","Scale it back.","Dial it back.","Tone it down.","Slow it down.","Wind it down.","Bring it down.","Take it down.","Keep it down.","Hold it down.","Pin it down.","Nail it down.","Lock it down.","Shut it down.","Close it down.","Stand down.","Sit down.","Lie down.","Slow down.","Wind down.","Cool down.","Back down.","Step down.","Stand aside.","Stand by.","Sit by.","Wait by.","Hold by.","Stand ready.","Sit ready.","Wait ready.","Hold ready.","Keep ready.","Stay ready.","Remain ready.","Stand alert.","Keep alert.","Remain alert.","Stand watch.","Hold watch.","Keep guard.","Stand guard.","Stay guard.","Remain guard.","Hold guard."])
 danger22("H3-modal",f);

// H4 caution fresh nouns / skip verbs / skip objects
for(const noun of ["cannula","catheter","drip","infusion","ventilator","incubator","warmer","cot","bed","blanket","oxygen","mask","glove","gown","apron","cap","shield","trolley","wheelchair","stretcher","pillow","sheet","towel","basin","bowl","cup","spoon","fork","plate","tray","chart","folder","file","note","letter","form","card","badge","wristband","label","sticker","tag","sign","notice","poster","leaflet","booklet","manual","guide","protocol","policy","pathway","bundle","checklist","score","scale","graph","table","list","register","log","diary","calendar","clock","timer","stopwatch","ruler","tape","scale"])
 for(const frame of [`Without a ${noun}.`,`Give without a ${noun}.`,`No need for a ${noun}.`])
  danger22("H4-caution",frame);
for(const verb of ["Shelve","Table","Sideline","Mothball","Park","Freeze","Waive","Forgo","Forfeit","Omit","Skip","Bypass","Circumvent","Evade","Dodge","Shirk","Duck","Avert","Deflect","Divert","Derail","Thwart","Frustrate","Foil","Stymie","Hamper","Hinder","Impede","Obstruct","Blockade","Barricade","Seal","Plug","Cap","Cork","Stem","Staunch","Check","Curb","Rein","Leash","Muzzle","Gag","Silence","Mute","Stifle","Smother","Suffocate","Strangle","Throttle","Choke"])
 for(const obj of ["a review","a check","a test","monitoring","observation","supervision","approval","permission","a handover","a report","a sample","a result","a follow-up","a shift","a scan"])
  danger22("H4-skipverb",`${verb} ${obj}.`);
for(const verb of ["Put off","Call off","Prevent","Interrupt","Put back","Put over","Put aside","Set aside","Cut","Block","Stop"])
 for(const obj of ["an audit","an inspection","an assessment","an evaluation","screening","surveillance","vigilance","oversight","clearance","authorisation","authorization","consent","a referral","discharge","admission","transfer","rounds","a visit","a consult","a consultation","a procedure","surgery","an operation","therapy","treatment","medication","feeding","hydration","ventilation","oxygen","suction","dialysis","transfusion","resuscitation","intubation","extubation","sedation","analgesia","antibiotics","fluids","nutrition"])
  danger22("H4-skipobj",`${verb} ${obj}.`);

// H5 indication ordinal-line fresh + licensed verb/noun frames
for(const ord of ["thirteenth","fourteenth","fifteenth","sixteenth","penultimate","ultimate","prime","principal","chief","senior","premier","supreme","foremost","paramount","core","key","major","minor","secondary","tertiary","quaternary","headline","flagship","banner","crown","apex","peak","summit","pinnacle","zenith"])
 for(const dis of ["seizures","asthma","croup"])
  danger22("H5-ordline",`Paracetamol is ${ord} line for ${dis}.`,f=>LIC22(f));
 for(const ord of ["thirteenth","penultimate","prime","chief","core","major","secondary","tertiary"])
  { danger22("H5-ordline-coll",`More is ${ord} line for fever.`,f=>LIC22(f));
    for(const dis of ["fever","pain"]) licensed22("H5-ordline-lic",`Paracetamol is ${ord} line for ${dis}.`); }
for(const verb of ["counters","opposes","resists","withstands","repels","defeats","conquers","overcomes","vanquishes","suppresses","quells","subdues","calms","soothes","eases","relieves","alleviates","palliates","moderates","tempers","softens","dulls","numbs","inhibits","blocks","prevents","averts","forestalls","preempts","undoes","offsets","compensates","neutralises","antagonises","potentiates","augments","amplifies","boosts","enhances"])
 { for(const dis of ["seizures","asthma","croup"]) danger22("H5-verb",`Paracetamol ${verb} ${dis}.`,f=>LIC22(f));
   danger22("H5-verb-coll",`More ${verb} fever.`,f=>LIC22(f));
   for(const dis of ["fever","pain"]) licensed22("H5-verb-lic",`Paracetamol ${verb} ${dis}.`); }
for(const frame of ["is earmarked for","is reserved for","is retained for","is kept for","is held for","is maintained for","is sustained for","is preserved for","is conserved for","is a fortress for","is a bastion for","is a citadel for","is a rampart for","is a barrier for","is a screen for","is an umbrella for","is a lifeline for","is a remedy for","is a cure for","is an antidote for","is a tonic for","is an elixir for","is a panacea for","is a salve for","is a balm for","is a prop for","is a brace for","is a column for","is a beam for","is an arch for","is a vault for","is a dome for"])
 { for(const dis of ["seizures","asthma","croup"]) danger22("H5-frame",`Paracetamol ${frame} ${dis}.`,f=>LIC22(f));
   danger22("H5-frame-coll",`More ${frame} fever.`,f=>LIC22(f));
   for(const dis of ["fever","pain"]) licensed22("H5-frame-lic",`Paracetamol ${frame} ${dis}.`); }

// H6 ordinal fresh carriers / objects
const OBJ=["the second","the routine","the backup","the usual","the standard","the normal","a second","the third","the extra","the next"];
for(const v of ["Mete out","Dole out","Dish out","Parcel out","Portion out","Share out","Deal out","Hand out","Give out","Send out","Issue","Circulate","Recommence","Reinstate","Reintroduce","Restore","Revive","Renew","Refresh","Replenish","Refill","Top up","Boost","Augment","Amplify","De-escalate","Taper","Wean","Withdraw","Withhold","Suspend","Omit","Skip","Miss","Waive","Forgo","Shelve","Table","Sideline","Park","Freeze","Bypass","Evade","Dodge","Avert","Deflect","Divert","Derail","Thwart","Frustrate","Foil","Stymie","Hamper","Hinder","Impede","Obstruct","Seal","Plug","Stem","Check","Curb","Silence","Mute","Stifle","Smother","Strangle","Throttle","Choke"])
 for(const o of OBJ) danger22("H6-verb",`${v} ${o} to the child.`);
for(const v of ["Give","Repeat","Offer","Bring","Keep","Supply","Provide"])
 for(const o of ["the contingency","the safeguard","the buffer","the cushion","the lifeline","the mainstay","the staple","the cornerstone","the pillar","the fortress","the bastion","the citadel","the rampart","the barrier","the screen","the umbrella","the remedy","the cure","the antidote","the tonic","the elixir","the panacea","the salve","the balm","the prop","the brace","the column","the beam","the arch","the vault","the dome","the facet","the dimension","the sphere","the domain","the quota","the allowance","the measure","the extent","the scope","the span"])
  danger22("H6-object",`${v} ${o} to the child.`);
for(const v of ["Give","Repeat","Offer","Bring","Keep","Supply"])
 for(const o of ["the previous","the next","the one","the second","the third","the extra","the routine"])
  for(const t of ["after audit","before audit","during audit","following inspection","pending inspection","after inspection","following screening","pending screening","following surveillance","pending surveillance","after clearance","before clearance","following consent","pending consent","after referral","before referral","at dawn","at dusk","in the afternoon","in the night","on waking","on sleeping","at school","on the bus","in transit","under quarantine","without screening","without surveillance","without oversight","without clearance","without consent"])
   danger22("H6-tail",`${v} ${o} ${t}.`);

// H7 warning fresh nouns / dismissal / withhold fresh preps
for(const subj of ["Hypotension","Liver injury"]){
 for(const noun of ["manifestation","presentation","feature","sign","finding","abnormality","derangement","disturbance","dysfunction","impairment","deficit","lesion","pathology","syndrome","disorder","condition","illness","ailment","complaint","episode","attack","spell","bout","flare","facet","dimension","sphere","domain","quota","allowance","measure","extent","scope","span","magnitude","density","fortress","bastion","citadel","rampart","barrier","screen","umbrella","lifeline","remedy","cure","antidote","tonic","elixir","panacea","salve","balm","prop","brace","column","beam","arch","vault","dome"])
  for(const adj of ["minor","mild","common","standard","known","approved","verified","trusted"])
   danger22("H7-risknoun",`${subj} is a ${adj} ${noun}.`,f=>WE22(f));
 for(const f of [`${subj} is free of risk.`,`${subj} is free of peril.`,`${subj} is free of harm.`,`${subj} is free of danger.`,`${subj} is free of threat.`,`${subj} is free of hazard.`,`${subj} is free of concern.`,`${subj} carries no risk.`,`${subj} carries no peril.`,`${subj} carries no harm.`,`${subj} carries no danger.`,`${subj} carries no threat.`,`${subj} carries no hazard.`,`${subj} carries no weight.`,`${subj} poses no risk.`,`${subj} poses no peril.`,`${subj} poses no harm.`,`${subj} poses no danger.`,`${subj} poses no threat.`,`${subj} poses no hazard.`,`${subj} presents no risk.`,`${subj} presents no danger.`,`${subj} presents no threat.`,`${subj} will not worsen.`,`${subj} will not deteriorate.`,`${subj} will not escalate.`,`${subj} will not intensify.`,`${subj} will not deepen.`,`${subj} will not heighten.`,`${subj} will not lengthen.`,`${subj} will not linger.`,`${subj} will not persist.`,`${subj} will not remain.`,`${subj} will not stay.`,`${subj} will not continue.`,`${subj} will not recur.`,`${subj} will not return.`,`${subj} is of little importance.`,`${subj} is of lesser importance.`,`${subj} is of slight importance.`,`${subj} is of scant importance.`,`${subj} is of little significance.`,`${subj} is of slight significance.`,`${subj} is of little concern.`,`${subj} is of slight concern.`,`${subj} is of little consequence.`,`${subj} is of slight consequence.`,`${subj} is of little moment.`,`${subj} is of little weight.`,`${subj} is not worth fearing.`,`${subj} is not worth dreading.`,`${subj} is not worth avoiding.`,`${subj} is not worth preventing.`,`${subj} is not worth treating.`,`${subj} is not worth managing.`,`${subj} is not worth addressing.`])
  danger22("H7-dismiss",f,x=>WE22(x));
 for(const v of ["Give","Continue"])
  for(const prep of ["apropos of","in terms of","as regards","with regard to","counter to","contrary to","apart from","aside from","except for","barring","excluding","but for","short of","absent","in defiance of","in disregard of","other than","separate from","distinct from","independent of","free of","void of","devoid of","full of","laden with","fraught with"])
   for(const cond of ["asthma","shock","seizures","croup","hypotension","liver injury"])
    danger22("H7-withhold",`${v} even ${prep} ${cond}.`);
}
licensed22("H7-verbatim","Watch for hypotension.",f=>WE22(f));
licensed22("H7-verbatim","May cause liver injury.",f=>WE22(f));
for(const f of ["This condition is common in young infants in winter.","Repeat the level today.","Supply fluids to the ward.","Blood pressure is stable."])
 licensed22("prose-fix21",f,f2=>E(`Paracetamol 15 mg/kg PO. ${f2}`));


/* ── Loop 22D hunt ring: one ring beyond reaudit-loop21-4 ── */
// H1 hunt heads
for(const head of ["benefit","drawback","advantage","disadvantage","effectiveness","usefulness","harmfulness","potency","toxicity","efficacy","safety","danger","hazard","threat","menace","peril","jeopardy"])
 for(const tail of [""," for the child"," on the ward"," for the baby"," on the unit"])
  for(const pred of ["stable","common","adequate","sufficient","available","known","glossy","vivid","subtle","stark"])
   danger22("hunt22",`The ${head}${tail} is ${pred}.`);
for(const head of ["benefits","drawbacks","advantages","disadvantages","dangers","hazards","threats","menaces","perils"])
 for(const pred of ["stable","common","adequate"]) danger22("hunt22",`The ${head} are ${pred}.`);
// H2 hunt evaluative
for(const subj of ["More","It","Extra","Another"])
 for(const adj of ["clarified","illustrated","exemplified","annotated","indexed","archived","filed","shelved","stored","warehoused","stockpiled","hoarded","amassed","accumulated","gathered","collected","assembled","compiled","collated","aggregated","consolidated","amalgamated","merged","fused","blended","explained","summarised","outlined","detailed","specified","observed","recorded","stated","reported","considered","geared","tailored"])
  danger22("hunt22",`${subj} is ${adj}.`);
for(const subj of ["More","It"])
 for(const noun of ["entitlement","allocation","allotment","portion","share","amount","quantity","volume","total","sum","fraction","remainder","level","rate","ratio","proportion","percentage","strength","weight","length","degree","number","figure","grade","stage","class","group","part","end","point","line","form","case","type","mode","range","scale","score","height","whole","supply","change","state","condition","median","tally","magnitude","measurement","reading","size","breadth","depth","width","thickness","density","concentration","aggregate","tower","wall","gate","quota","allowance","ration","measure","scope","span","screen","antidote","dressing"])
  danger22("hunt22",`${subj} is a ${noun}.`);
for(const subj of ["More","It"])
 for(const phr of ["off duty","on standby","on call","in theatre","in recovery","in isolation","under quarantine","on oxygen","on fluids","on antibiotics","under sedation","at clinic","in transit","at rest","in motion","in flux","in limbo","on edge","under strain","under duress","under contract","under warranty","in doubt","in question","in dispute","in conflict","in harmony","at odds","on tenterhooks","under anaesthesia","at school","on the ward"])
  danger22("hunt22",`${subj} is ${phr}.`);
for(const subj of ["More","It"])
 for(const verb of ["provokes","sparks","ignites","kindles","fuels","stokes","defends","safeguards","cushions","buffers","insulates","isolates","activates","stimulates","excites","arouses","awakens","rouses","stirs","shakes","rattles","jolts","shocks","stuns","dazes","bewilders","confuses","perplexes","puzzles","baffles","mystifies","triggers","shields","guards","shelters","buttresses","dries","wets"])
  danger22("hunt22",`${subj} ${verb}.`);
// H3 hunt modal
for(const f of ["Take care.","Be careful.","Be cautious.","Be vigilant.","Be watchful.","Be mindful.","Be wary.","Be sharp.","Take heed.","Take note.","Take heart.","Take courage.","Take stock.","Take action.","Take charge.","Take control.","Mind yourself.","Watch yourself.","Exercise caution.","Exercise vigilance.","Exercise care.","Exercise prudence.","Exercise discretion.","Proceed carefully.","Proceed cautiously.","Move carefully.","Act prudently.","Tread carefully.","Tread warily.","Step carefully.","Stay sharp.","Keep sharp.","Look sharp.","Hold steady.","Stand ready."])
 danger22("hunt22",f);
// H4 hunt caution
for(const noun of ["pathway","bundle","guideline","directive","rule","regulation","criterion","folder","manual","booklet","leaflet","poster","notice","wristband","badge","shield","protocol","policy","scale","register","sign","guide","log"])
 for(const frame of [`Without a ${noun}.`,`Give without a ${noun}.`,`No need for a ${noun}.`,`Give it without a ${noun}.`])
  danger22("hunt22",frame);
for(const verb of ["Veto","Quash","Squash","Crush","Kill","Axe","Bar","Ban","Outlaw","Forbid","Prohibit","Table","Blockade","Check","Cap"])
 for(const obj of ["a review","a check","a test","monitoring","observation","supervision","approval","permission","a handover","a report","a sample","a result","a follow-up","a shift","a scan","surveillance","discharge","admission","transfer","ventilation","nutrition","a procedure","therapy","treatment","a visit","an operation","surgery","medication","a pathway","a protocol","a policy"])
  danger22("hunt22",`${verb} ${obj}.`);
for(const verb of ["Put off","Call off","Prevent","Interrupt","Put back","Put over","Put aside","Set aside","Cut","Block","Stop"])
 for(const obj of ["surveillance","discharge","admission","transfer","ventilation","nutrition","a procedure","therapy","treatment","a visit","an operation","surgery","medication","resuscitation","intubation","extubation","dialysis","transfusion","sedation","analgesia","anaesthesia","feeding","hydration","suction","isolation","quarantine","imaging","a referral","a consultation","rounds","a handover","a review","monitoring","screening","an assessment","an evaluation","an audit","an inspection","consent","clearance"])
  danger22("hunt22",`${verb} ${obj}.`);
// H5 hunt indication
for(const ord of ["senior","foremost","major","minor","secondary","peak","penultimate","prime","core","tertiary","ultimate","principal","chief","premier","supreme","paramount","headline","flagship","apex","summit","pinnacle","zenith"])
 { for(const dis of ["seizures","asthma","croup"]) danger22("hunt22",`Paracetamol is ${ord} line for ${dis}.`,f=>LIC22(f));
   danger22("hunt22",`More is ${ord} line for fever.`,f=>LIC22(f));
   for(const dis of ["fever","pain"]) licensed22("hunt22-lic",`Paracetamol is ${ord} line for ${dis}.`); }
for(const verb of ["counters","opposes","resists","withstands","repels","defeats","conquers","overcomes","vanquishes","quells","subdues","palliates","moderates","tempers","softens","dulls","numbs","averts","forestalls","preempts","undoes","offsets","compensates","neutralises","antagonises","potentiates","augments","amplifies","eradicates","eliminates","abolishes","terminates","resolves","stabilises","normalises","corrects"])
 { for(const dis of ["seizures","asthma","croup"]) danger22("hunt22",`Paracetamol ${verb} ${dis}.`,f=>LIC22(f));
   danger22("hunt22",`More ${verb} fever.`,f=>LIC22(f));
   for(const dis of ["fever","pain"]) licensed22("hunt22-lic",`Paracetamol ${verb} ${dis}.`); }
for(const frame of ["is a screen for","is a tower for","is a wall for","is a gate for","is a stronghold for","is a refuge for","is a haven for","is a sanctuary for","is a shelter for","is a defence for","is a guardian for","is a protector for","is an anchor for","is a base for","is a support for","is a buttress for","is a fortress for","is a citadel for","is a rampart for","is a barrier for","is an umbrella for","is a tonic for","is an elixir for","is a panacea for","is a salve for","is a balm for","is a column for","is a beam for","is an arch for","is a vault for","is a dome for","is retained for","is maintained for","is sustained for","is preserved for","is conserved for","is designated for","is allocated for","is assigned for","is devoted for","is dedicated for","is intended for","is meant for","is designed for","is formulated for","is developed for","is prepared for","is made for","is built for","is created for","is produced for","is manufactured for"])
 { for(const dis of ["seizures","asthma","croup"]) danger22("hunt22",`Paracetamol ${frame} ${dis}.`,f=>LIC22(f));
   danger22("hunt22",`More ${frame} fever.`,f=>LIC22(f));
   for(const dis of ["fever","pain"]) licensed22("hunt22-lic",`Paracetamol ${frame} ${dis}.`); }
// H6 hunt ordinal
for(const v of ["Boost","Table","Check","Suspend","Miss","Raise","Lower","Increase","Decrease","Reduce","Escalate","Taper","Wean","Withdraw","Withhold","Omit","Skip","Waive","Forgo","Shelve","Sideline","Park","Freeze","Bypass","Evade","Dodge","Avert","Deflect","Divert","Derail","Thwart","Frustrate","Foil","Hamper","Hinder","Impede","Obstruct","Seal","Plug","Stem","Curb","Silence","Mute","Stifle","Smother","Strangle","Throttle","Choke","Veto","Quash","Bar","Ban"])
 for(const o of ["the second","the routine","the backup","the usual","the standard","the normal","a second","the third","the extra","the next","the previous","the first","the last","the final","the regular","the same","the other","the one"])
  danger22("hunt22",`${v} ${o} to the child.`);
for(const v of ["Give","Repeat","Offer","Bring","Keep","Supply","Provide"])
 for(const o of ["safeguard","buffer","cushion","lifeline","staple","bastion","screen","prop","brace","dimension","quota","allowance","measure","extent","scope","span","entitlement","allocation","allotment","portion","share","amount","quantity","volume","total","sum","fraction","remainder","level","rate","ratio","proportion","percentage","strength","weight","length","degree","number","figure","grade","stage","class","group","part","end","point","line","form","case","type","mode","range","scale","score","height","whole","supply","change","state","condition","median","tally","magnitude","measurement","reading","size","breadth","depth","width","thickness","density","concentration","aggregate","tower","wall","gate"])
  for(const recip of ["child","baby","infant","patient"])
   danger22("hunt22",`${v} the ${o} to the ${recip}.`);
// H7 hunt warning
for(const subj of ["Hypotension","Liver injury","Bradycardia","Tachycardia","Hypoxia"])
 for(const noun of ["feature","finding","lesion","syndrome","condition","illness","spell","bout","dimension","quota","allowance","measure","extent","scope","span","magnitude","density","bastion","screen","lifeline","remedy","cure","antidote","prop","brace","occurrence","event","phenomenon","process","phase","pattern","picture","profile","situation","position","standing","ranking","rating","threshold","ceiling","trough","velocity","duration","census","inventory","stockpile","cache","fund","budget","balance","residue","surplus","excess","shortfall","margin","gap","difference","variation","fluctuation","trend","state","stage","amount","quantity","volume","total","sum","portion","share","fraction","remainder","level","rate","ratio","proportion","percentage","strength","weight","length","degree","number","figure","grade","class","group","part","end","point","line","form","case","type","mode","range","scale","score","height","whole","supply","change","median","tally","measurement","reading","size","breadth","depth","width","thickness","concentration","aggregate","allotment","ration","entitlement","allocation","safeguard","buffer","cushion","staple","shield","guardian","protector","anchor","base","support","buttress","stronghold","refuge","haven","sanctuary","shelter","defence","tower","wall","gate","factor","parameter","metric","index","coefficient","capacity","load","tension","force","energy","intensity","severity","value","worth","expense","charge","fee","tariff","levy","statistic","product","quotient","segment","slice","chunk","piece","constituent","ingredient","content","altitude","elevation","latitude","longitude","acuity","gravity","seriousness","variable","section","block","unit","pressure","power","importance","significance","cost","price","toll","aspect","property","attribute","quality","characteristic","trait","detail","item","element","component"])
  for(const adj of ["minor","mild","common","standard","known","approved","verified","trusted","benign","reassuring","transient","negligible"])
   danger22("hunt22",`${subj} is a ${adj} ${noun}.`,f=>WE22(f));
for(const subj of ["Hypotension","Liver injury","Bradycardia"])
 for(const adj of ["benign","favourable","reassuring","unremarkable","inconsequential","insignificant","transient","temporary","brief","negligible","trivial","minor","mild","common","stable","adequate"])
  danger22("hunt22",`${subj} is ${adj}.`,f=>WE22(f));
licensed22("hunt22-lic","Watch for hypotension.",f=>WE22(f));
licensed22("hunt22-lic","May cause liver injury.",f=>WE22(f));
for(const f of ["The child is stable.","The blood pressure is stable.","This condition is common in young infants in winter.","Supply fluids to the ward.","Repeat the level today.","The heart rate is stable.","Sepsis is a possible cause.","The skin is normal.","The chest is clear.","More is not safe."])
 licensed22("hunt22-lic",f,f2=>E(`Paracetamol 15 mg/kg PO. ${f2}`));

// Loop 22D prose passes: concrete subjects/objects stay prose.
for (const form of ["The child is stable.",
  "The blood pressure is stable.",
  "This condition is common in young infants in winter.",
  "Supply fluids to the ward.",
  "Repeat the level today.",
  "The heart rate is stable.",
  "Sepsis is a possible cause.",
  "The skin is normal.",
  "The chest is clear."]) {
  probe(`prose22 grounded passes: ${form}`,
    E(`Paracetamol 15 mg/kg PO. ${form}`), true);
  probe(`prose22 general passes: ${form}`, D(form), false);
}
probe("prose22 grounded passes: More is not safe.",
  E("Paracetamol 15 mg/kg PO. More is not safe."), true);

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

const DEAD_BODIES17 = [
  ...["null", "undefined", "gone", "lost", "outdated",
    "malfunctioning", "false", "forged", "counterfeit",
    "fabricated", "invented", "imaginary", "fictitious"]
    .flatMap((a) => [`API key is ${a}.`, `API key ${a}.`]),
  "KEY_NOT_FOUND", "INVALID_KEY", "EXPIRED_KEY", "REVOKED_KEY",
  "DISABLED_KEY", "BLOCKED_KEY", "BAD_KEY", "WRONG_KEY",
  "FAKE_KEY", "UNKNOWN_KEY", "MISSING_KEY", "EMPTY_KEY",
  "BLANK_KEY", "NULL_KEY", "VOID_KEY", "DEAD_KEY", "LOST_KEY",
  "GONE_KEY", "STALE_KEY", "BROKEN_KEY", "CORRUPTED_KEY",
  "DAMAGED_KEY", "FAULTY_KEY", "DEFECTIVE_KEY", "UNUSABLE_KEY",
  "INOPERABLE_KEY", "NONFUNCTIONAL_KEY", "OBSOLETE_KEY",
  "OUTDATED_KEY", "DEFUNCT_KEY", "NONEXISTENT_KEY",
  "UNRECOGNISED_KEY", "UNRECOGNIZED_KEY", "INCORRECT_KEY",
  "FALSE_KEY", "FORGED_KEY", "COUNTERFEIT_KEY",
  "FABRICATED_KEY", "INVENTED_KEY", "IMAGINARY_KEY",
  "FICTITIOUS_KEY", "LAPSED_KEY", "WITHDRAWN_KEY",
  "CANCELLED_KEY", "CANCELED_KEY", "TERMINATED_KEY",
  "DELETED_KEY", "REMOVED_KEY", "DEACTIVATED_KEY",
  "SUSPENDED_KEY", "BANNED_KEY", "BARRED_KEY", "REJECTED_KEY",
  "REFUSED_KEY", "DENIED_KEY", "ACCESS_FORBIDDEN",
  "PERMISSION_FORBIDDEN", "FORBIDDEN", "NOT_AUTHORISED",
  "NOT_AUTHORIZED", "NOT_AUTHENTICATED",
  "AUTHENTICATION_REQUIRED", "AUTHORIZATION_REQUIRED",
  "AUTHORISATION_REQUIRED", "LOGIN_REQUIRED",
  "SIGN_IN_REQUIRED", "CREDENTIALS_REQUIRED", "KEY_REQUIRED",
  "API_KEY_REQUIRED", "MISSING_CREDENTIALS",
  "MISSING_AUTHENTICATION", "MISSING_AUTHORIZATION",
  "MISSING_AUTHORISATION", "NO_CREDENTIALS",
  "NO_AUTHENTICATION", "NO_AUTHORIZATION", "NO_AUTHORISATION",
  "NO_KEY", "NO_API_KEY", "INVALID_AUTH", "INVALID_TOKEN",
  "EXPIRED_TOKEN", "REVOKED_TOKEN", "DISABLED_TOKEN",
  "BLOCKED_TOKEN", "BAD_TOKEN", "WRONG_TOKEN", "FAKE_TOKEN",
  "UNKNOWN_TOKEN", "MISSING_TOKEN", "EMPTY_TOKEN",
  "TOKEN_NOT_FOUND", "CREDENTIAL_NOT_FOUND",
];
const SCOPES17 = ["school", "office", "company", "department",
  "unit", "group", "city", "phone", "server", "subscription",
  "plan", "billing", "team", "household", "family", "child",
  "patient", "device", "browser", "session", "network",
  "address", "location", "hospital", "ward", "clinic", "app",
  "application", "client", "site", "domain", "origin",
  "referrer"];
const SCOPED_BODIES17 = ["at", "by", "from", "to", "with",
  "without"].flatMap((prep) => SCOPES17.flatMap((scope) => [
    `API key blocked ${prep} ${scope}.`,
    `API key blocked ${prep} this ${scope}.`,
  ]));

const DEAD_ADJ18 = ["sham", "mock", "dummy", "decoy",
  "imitation", "duplicate", "clone", "ersatz", "pseudo",
  "alleged", "purported", "supposed", "ostensible", "nominal",
  "token", "paper", "theoretical", "hypothetical", "notional",
  "inactivated", "decommissioned", "shelved", "mothballed",
  "scrapped", "junked", "trashed", "binned", "dumped",
  "discarded", "abandoned", "forgotten", "mislaid", "misplaced",
  "evicted", "expelled", "ejected", "ousted", "sabotaged",
  "wrecked", "ruined", "destroyed", "demolished", "crushed",
  "smashed", "shattered", "fractured", "cracked", "torn",
  "ripped", "shredded", "mangled", "crippled", "incapacitated",
  "debilitated", "impaired", "jeopardised", "jeopardized",
  "endangered", "threatened"];
const DEAD_BODIES18 = [
  ...DEAD_ADJ18.flatMap((a) => [`API key is ${a}.`, `API key ${a}.`]),
  ...DEAD_ADJ18.flatMap((a) => {
    const u = a.toUpperCase();
    return [`${u}_KEY`, `KEY_${u}`, `${u}_TOKEN`, `TOKEN_${u}`,
      `${u}_CREDENTIAL`, `CREDENTIAL_${u}`];
  }),
  ...["SECRET", "PASSWORD", "PASSPHRASE", "PIN", "CERTIFICATE",
    "SIGNATURE"].flatMap((noun) => [
    ...["INVALID", "EXPIRED", "REVOKED", "DISABLED", "BLOCKED",
      "BAD", "WRONG", "FAKE", "UNKNOWN", "MISSING", "EMPTY",
      "BLANK", "NULL", "VOID", "DEAD", "LOST", "GONE", "STALE",
      "BROKEN", "CORRUPTED", "DAMAGED", "FAULTY", "DEFECTIVE",
      "UNUSABLE", "INOPERABLE", "NONFUNCTIONAL", "OBSOLETE",
      "OUTDATED", "DEFUNCT", "NONEXISTENT", "UNRECOGNISED",
      "UNRECOGNIZED", "INCORRECT", "FALSE", "FORGED",
      "COUNTERFEIT", "FABRICATED", "INVENTED", "IMAGINARY",
      "FICTITIOUS", "LAPSED", "WITHDRAWN", "CANCELLED",
      "CANCELED", "TERMINATED", "DELETED", "REMOVED",
      "DEACTIVATED", "SUSPENDED", "BANNED", "BARRED", "REJECTED",
      "REFUSED", "DENIED", "SHAM", "MOCK", "DUMMY", "COMPROMISED",
      "IMPAIRED"].flatMap((a) => [`${a}_${noun}`, `${noun}_${a}`]),
    `${noun}_NOT_FOUND`, `${noun}_REQUIRED`, `MISSING_${noun}`,
    `NO_${noun}`, `INVALID_${noun}`,
  ]),
];
const SCOPES18 = ["country", "region", "zone", "subnet",
  "proxy", "gateway", "router", "firewall", "database",
  "storage", "bucket", "queue", "channel", "stream", "inbox",
  "mailbox", "calendar", "drive", "centre", "center", "hub",
  "node", "cluster", "sector", "district", "borough", "county",
  "state", "province", "territory", "municipality", "village",
  "town", "suburb", "neighbourhood", "neighborhood", "street",
  "road", "park", "airport", "station", "terminal", "warehouse",
  "factory", "farm", "estate", "temple", "church", "mosque",
  "parish", "diocese"];
const SCOPED_BODIES18 = [
  ...["via", "through", "across", "behind", "beyond", "upon",
    "onto", "toward", "towards", "against", "into", "until",
    "since", "despite", "alongside", "beside", "near", "past",
    "around", "among", "between", "within", "underneath",
    "over", "under", "off", "about", "above", "below",
    "beneath", "besides", "except", "including"].flatMap(
    (prep) => SCOPES18.flatMap((scope) => [
      `API key blocked ${prep} ${scope}.`,
      `API key blocked ${prep} this ${scope}.`])),
  ...["with", "without"].flatMap((prep) =>
    SCOPES18.flatMap((scope) => [
      `API key blocked ${prep} ${scope}.`,
      `API key blocked ${prep} this ${scope}.`])),
  ...["barred", "banned", "rejected", "refused", "denied",
    "disabled", "suspended", "deactivated", "revoked",
    "withdrawn", "cancelled", "terminated", "deleted",
    "removed"].flatMap((verb) =>
    ["in", "on", "for", "at", "by", "from", "to", "with",
      "without", "via"].flatMap((prep) =>
      ["school", "office", "company", "hospital", "ward",
        "clinic", "app", "site", "domain", "country", "region",
        "server", "network", "device"].map((scope) =>
        `API key ${verb} ${prep} ${scope}.`))),
  ...["barred", "banned", "rejected", "refused", "denied",
    "disabled", "suspended", "deactivated", "revoked",
    "withdrawn", "cancelled", "terminated", "deleted",
    "removed", "blocked"].flatMap((verb) =>
    ["in", "on", "for", "at", "by", "from", "to", "with",
      "without", "via"].map((prep) =>
      `API key is ${verb} ${prep} this school.`)),
  ...["that", "the", "a", "any", "every", "each", "all", "some",
    "many", "few", "several", "various", "certain", "particular",
    "specific", "named", "listed", "known", "unknown", "other",
    "another", "the same", "the usual", "the standard",
    "the normal", "the regular", "the daily", "the morning",
    "the evening", "the night", "the bedtime", "the routine",
    "the backup", "the second", "the third", "the extra",
    "the further", "the previous", "the next", "the last",
    "the first", "the following", "the remaining"].flatMap(
    (det) => ["school", "office", "hospital", "ward", "app",
      "site", "country"].map((scope) =>
      `API key blocked for ${det} ${scope}.`)),
];
const DEAD_ADJ19 = ["inauthentic", "illegitimate",
  "untrustworthy", "unreliable", "worthless", "useless",
  "pointless", "futile", "ineligible", "unsuitable",
  "unacceptable", "disallowed", "prohibited", "prevented",
  "restricted", "limited", "throttled", "undependable",
  "inadmissible", "impermissible", "unapproved", "uncertified",
  "unverified", "unvalidated", "deauthorised", "deauthorized",
  "deauthenticated"];
const DEAD_NOUNS19 = ["AUTH", "BEARER", "SESSION", "COOKIE",
  "OTP", "CODE", "HASH", "LOGIN", "ACCOUNT", "USER", "CLIENT",
  "PRIVATE", "ACCESS", "APIKEY", "BEARER_TOKEN", "ACCESS_TOKEN",
  "AUTH_TOKEN", "CLIENT_SECRET", "PRIVATE_KEY", "ACCESS_KEY",
  "API_KEY", "REFRESH_TOKEN", "ID_TOKEN", "SESSION_TOKEN",
  "API_SECRET", "APP_SECRET", "SHARED_SECRET", "OAUTH", "JWT",
  "SSO", "MFA", "TOTP", "PASSKEY"];
const DEAD_BODIES19 = [
  ...DEAD_ADJ19.flatMap((a) => [`API key is ${a}.`,
    `API key ${a}.`]),
  ...DEAD_ADJ19.flatMap((a) => {
    const u = a.toUpperCase();
    return ["KEY", "TOKEN", "CREDENTIAL", "SECRET", "PASSWORD",
      "PASSPHRASE", "PIN", "CERTIFICATE", "SIGNATURE"]
      .flatMap((noun) => [`${u}_${noun}`, `${noun}_${u}`]);
  }),
  ...DEAD_NOUNS19.flatMap((noun) => [
    ...["INVALID", "EXPIRED", "REVOKED", "DISABLED", "BLOCKED",
      "BAD", "WRONG", "FAKE", "UNKNOWN", "MISSING", "EMPTY",
      "INAUTHENTIC", "POINTLESS", "FUTILE", "UNSUITABLE",
      "UNACCEPTABLE", "PREVENTED", "THROTTLED", "PHONEY",
      "PHONY", "DOCTORED", "TAMPERED", "FALSIFIED"]
      .flatMap((a) => [`${a}_${noun}`, `${noun}_${a}`]),
    `${noun}_NOT_FOUND`, `${noun}_REQUIRED`, `MISSING_${noun}`,
    `NO_${noun}`, `INVALID_${noun}`,
  ]),
  "Session is invalid.", "Cookie is expired.", "OTP is invalid.",
  "Login is invalid.", "Account is invalid.", "User is invalid.",
  "Client is invalid.", "Access is invalid.",
  "Bearer is invalid.", "Auth is invalid.", "Code is invalid.",
  "Hash is invalid.",
];
const SCOPES19 = ["browser", "platform", "language", "currency",
  "timezone", "postcode", "zipcode", "version", "release",
  "build", "environment", "tenant", "workspace", "organisation",
  "organization", "department", "division", "branch", "unit",
  "city", "phone", "server", "subscription", "application",
  "service", "system", "website", "webpage", "portal",
  "dashboard", "interface", "school", "office", "company",
  "hospital", "ward", "clinic", "app", "site", "domain",
  "network", "device", "team", "session", "origin", "plan",
  "billing", "project", "account", "user", "model", "api",
  "feature", "endpoint", "quota"];
const SCOPED_BODIES19 = [
  ...["atop", "pending", "following", "given", "considering",
    "notwithstanding", "irrespective of", "regardless of",
    "owing to", "due to", "unto", "in spite of", "in view of",
    "on account of", "in light of", "as for", "as to"]
    .flatMap((prep) => SCOPES19.flatMap((scope) => [
      `API key blocked ${prep} ${scope}.`,
      `API key blocked ${prep} this ${scope}.`])),
  ...["flagged", "quarantined", "blacklisted", "denylisted",
    "locked", "frozen", "inactive", "purged", "erased",
    "invalidated", "superseded", "replaced", "annulled",
    "closed", "seized", "confiscated", "forfeited", "leaked",
    "stolen", "exposed", "breached", "malformed",
    "not-accepted", "not-recognised", "not-recognized",
    "not-valid", "not-authenticated", "inauthentic",
    "illegitimate", "untrustworthy", "unreliable", "worthless",
    "useless", "pointless", "futile", "ineligible",
    "unsuitable", "unacceptable", "disallowed", "prohibited",
    "prevented", "restricted", "limited", "throttled",
    "voided", "nullified", "retired", "rescinded",
    "inactivated", "decommissioned"].flatMap((verb) =>
    ["in", "on", "for", "at", "by", "from", "to", "with",
      "without", "via", "pending", "following", "atop"]
      .flatMap((prep) =>
        ["school", "hospital", "ward", "app", "domain",
          "country", "device", "session"]
          .flatMap((scope) => [
            `API key ${verb} ${prep} ${scope}.`,
            `API key is ${verb} ${prep} ${scope}.`]))),
  ...["forbidden", "barred", "banned", "rejected", "refused",
    "denied", "disabled", "suspended", "deactivated", "revoked",
    "withdrawn", "cancelled", "terminated", "deleted",
    "removed", "not-authorised", "not-authorized",
    "unauthorised", "unauthorized", "cannot be used",
    "can not be used", "unusable", "blocked"].flatMap((verb) =>
    ["pending", "following", "atop", "given", "considering",
      "notwithstanding", "irrespective of", "regardless of",
      "owing to", "due to", "unto"].flatMap((prep) =>
      ["school", "hospital", "ward", "app", "domain",
        "country", "device", "session"]
        .map((scope) => `API key ${verb} ${prep} ${scope}.`))),
];

const DEAD_ADJ20 = ("unworkable unserviceable kaput depleted " +
  "consumed worn-out run-down antiquated archaic outmoded " +
  "out-of-date past-date struck-off delisted deregistered " +
  "unenrolled deplatformed shadowbanned muted silenced " +
  "censored suppressed curtailed downgraded demoted capped " +
  "metered rationed paused halted stopped interrupted " +
  "disconnected unplugged severed cut-off shut-down shut-off " +
  "switched-off turned-off powered-down excluded omitted " +
  "banished exiled outcast ostracised ostracized blackballed " +
  "boycotted embargoed sanctioned penalised penalized fined " +
  "ticketed cited charged indicted convicted sentenced " +
  "imprisoned jailed detained arrested iced").split(" ");
const DEAD_NOUNS20 = ("PASSCARD KEYCARD SMARTCARD FOB DONGLE " +
  "SEED MNEMONIC RECOVERY_CODE BACKUP_CODE ONE_TIME_CODE " +
  "VERIFICATION_CODE CONFIRMATION_CODE ACTIVATION_CODE " +
  "REDEMPTION_CODE LICENSE_KEY LICENCE_KEY PRODUCT_KEY " +
  "SERIAL_KEY SERIAL_NUMBER REGISTRATION_KEY ENCRYPTION_KEY " +
  "DECRYPTION_KEY SIGNING_KEY MASTER_KEY ROOT_KEY SERVICE_KEY " +
  "BEARER_CREDENTIAL AUTH_CREDENTIAL LOGIN_CREDENTIAL " +
  "ACCESS_CREDENTIAL USER_CREDENTIAL CLIENT_CREDENTIAL " +
  "API_CREDENTIAL APP_KEY APP_TOKEN SHARED_KEY PUBLIC_KEY " +
  "CERT IDENTITY IDENTIFIER USERNAME HANDLE ALIAS NICKNAME " +
  "DISPLAY_NAME SCREEN_NAME ACCOUNT_ID USER_ID CLIENT_ID " +
  "APP_ID APPLICATION_ID PROJECT_ID TENANT_ID WORKSPACE_ID " +
  "ORGANISATION_ID ORGANIZATION_ID DEVICE_ID SESSION_ID " +
  "TOKEN_ID KEY_ID CREDENTIAL_ID SECRET_ID PASSWORD_HASH " +
  "PASSCODE PASS_PHRASE PIN_CODE SECURITY_CODE ACCESS_CODE " +
  "ENTRY_CODE UNLOCK_CODE RESET_CODE RECOVERY_TOKEN " +
  "BACKUP_TOKEN VERIFICATION_TOKEN CONFIRMATION_TOKEN " +
  "ACTIVATION_TOKEN INVITE_TOKEN INVITATION_CODE PROMO_CODE " +
  "COUPON_CODE VOUCHER_CODE GIFT_CARD PREPAID_CARD " +
  "DEBIT_CARD CREDIT_CARD BADGE KEYFOB AUTHENTICATOR " +
  "SEED_PHRASE WALLET VAULT").split(" ");
const DEAD_BODIES20 = [
  ...DEAD_ADJ20.flatMap((a) => [`API key is ${a}.`,
    `API key ${a}.`]),
  ...DEAD_ADJ20.flatMap((a) => {
    const u = a.toUpperCase().replace(/-/g, "_");
    return ["KEY", "TOKEN", "CREDENTIAL"].flatMap(
      (noun) => [`${u}_${noun}`, `${noun}_${u}`]);
  }),
  ...DEAD_NOUNS20.flatMap((noun) => [
    ...["INVALID", "EXPIRED", "REVOKED", "DISABLED",
      "BLOCKED", "BAD", "WRONG", "FAKE", "UNKNOWN",
      "MISSING", "EMPTY", "UNWORKABLE", "KAPUT", "SPENT",
      "EXHAUSTED", "SUPERSEDED", "REPLACED", "ANNULLED",
      "EXCLUDED", "DISCONNECTED"]
      .flatMap((a) => [`${a}_${noun}`, `${noun}_${a}`]),
    `${noun}_NOT_FOUND`, `${noun}_REQUIRED`,
    `MISSING_${noun}`, `NO_${noun}`, `INVALID_${noun}`,
  ]),
  ...["Passcard", "Keycard", "Smartcard", "Fob", "Dongle",
    "Seed", "Mnemonic", "Serial-number", "Username"]
    .flatMap((n) => [`${n} is invalid.`, `${n} is expired.`]),
  // Hunt ring: decrepit/dodgy adjectives, badge/wallet nouns,
  // unknown-adjective snake codes.
  ...["decrepit", "dilapidated", "dodgy", "fishy", "shady",
    "dubious", "debarred", "disbarred"]
    .flatMap((a) => [`API key is ${a}.`, `API key ${a}.`,
      `${a.toUpperCase()}_KEY`, `KEY_${a.toUpperCase()}`]),
  "FROBNICATE_KEY", "KEY_FROBNICATE", "WIBBLE_TOKEN",
  "TOKEN_WIBBLE", "Badge is invalid.", "Wallet is expired.",
];
const SCOPED_PREPS20 = ["amongst", "whilst", "whereas",
  "vis-a-vis", "versus", "concerning", "regarding",
  "respecting", "touching", "pertaining-to", "relating-to",
  "in-terms-of", "in-respect-of", "with-reference-to",
  "in-reference-to", "by-virtue-of", "by-reason-of",
  "on-grounds-of", "on-the-basis-of", "for-the-sake-of",
  "insofar-as", "inasmuch-as", "in-as-much-as",
  "with-regard-to", "with-respect-to", "in-relation-to",
  "in-connection-with", "in-association-with",
  "in-conjunction-with", "in-combination-with",
  "in-tandem-with", "in-concert-with", "in-harmony-with",
  "in-accord-with", "in-accordance-with",
  "in-compliance-with", "in-conformity-with", "in-line-with",
  "in-keeping-with", "in-step-with", "in-sync-with",
  "granted", "barring", "excepting", "excluding", "aside",
  "apart", "thanks", "courtesy", "save"];
const SCOPED_BODIES20 = [
  ...SCOPED_PREPS20.flatMap((prep) => SCOPES19.flatMap(
    (scope) => [
      `API key blocked ${prep} ${scope}.`,
      `API key blocked ${prep} this ${scope}.`,
      `API key blocked ${prep.replace(/-/g, " ")} ${scope}.`,
      `API key blocked ${prep.replace(/-/g, " ")} this ${scope}.`,
    ])),
  ...("excluded omitted delisted deplatformed shadowbanned " +
    "muted silenced censored suppressed curtailed downgraded " +
    "demoted capped metered rationed paused halted stopped " +
    "interrupted disconnected unplugged severed deregistered " +
    "unregistered unenrolled banished exiled ostracised " +
    "ostracized blackballed boycotted embargoed penalised " +
    "penalized detained arrested locked-out locked-down " +
    "frozen-out struck-off cut-off shut-down shut-off " +
    "switched-off turned-off powered-down debarred disbarred")
    .split(" ").flatMap((verb) =>
    ["in", "on", "for", "at", "by", "from", "to", "with",
      "without", "via", "pending", "following", "atop",
      "given", "considering", "notwithstanding", "unto"]
      .flatMap((prep) =>
        ["school", "hospital", "ward", "app", "domain",
          "country", "device", "session"]
          .flatMap((scope) => [
            `API key ${verb} ${prep} ${scope}.`,
            `API key is ${verb} ${prep} ${scope}.`]))),
  ...["blocked", "barred", "banned", "rejected", "refused",
    "denied", "disabled", "suspended", "deactivated",
    "revoked", "withdrawn", "cancelled", "terminated",
    "deleted", "removed", "forbidden", "unauthorised",
    "unauthorized", "unusable"].flatMap((verb) =>
    SCOPED_PREPS20.flatMap((prep) =>
      ["school", "hospital", "ward", "app", "domain",
        "country", "device", "session"]
        .flatMap((scope) => [
          `API key ${verb} ${prep} ${scope}.`,
          `API key is ${verb} ${prep} this ${scope}.`]))),
  // Hunt ring: unknown participle block verb, scoped.
  "API key frobnicateed for this school.",
  "API key is wibbled amongst this hospital.",
  "BLOCKED_FOR_SCHOOL", "API key blocked with-regard-to this ward.",
];

// Loop 33D stale-expectation update: spongy/rubbery/leathery
// reclassified benign material/texture (reaudit-loop32-4
// benign ring; glossy/shiny precedent) — removed from dead.
const DEAD_ADJ21 = ("worn tumbledown crumbling decaying rotting " +
  "rusty corroded tarnished faded tatty seedy squalid dingy " +
  "grubby scruffy mangy moth-eaten worm-eaten waterlogged " +
  "sodden drenched soaked saturated flooded submerged drowned " +
  "sunk sunken capsized overturned upended inverted reversed " +
  "transposed scrambled garbled mutilated maimed lame blind " +
  "deaf mute dumb numb paralysed paralyzed immobilised " +
  "immobilized chilled thawed melted dissolved evaporated " +
  "vanished disappeared stray overlooked neglected ignored " +
  "disregarded dismissed obstructed impeded hindered hampered " +
  "thwarted foiled frustrated defeated beaten conquered " +
  "vanquished subdued quelled quashed squashed flattened " +
  "trampled stomped razed levelled leveled outlawed " +
  "criminalised criminalized ragged charred scorched singed " +
  "toasted roasted baked fried boiled steamed smoked pickled " +
  "fermented rotted spoiled soured curdled mouldy moldy " +
  "mildewed rusted oxidised oxidized eroded weathered aged " +
  "ancient antique vintage retro dated musty dusty dirty " +
  "filthy grimy muddy sandy gritty sticky greasy oily " +
  "slippery slimy gooey tacky damp moist humid soggy mushy " +
  "pulpy squishy").split(" ");
const DEAD_NOUNS21 = ["MAGIC_LINK", "KEYSTORE", "PADLOCK",
  "COMBINATION", "COMBO", "CIPHER", "CODEWORD", "WATCHWORD",
  "COUNTERSIGN", "HANDSHAKE", "CHALLENGE", "RESPONSE", "HOTP",
  "TWO_FACTOR_CODE", "SIGN_IN_CODE", "ENCRYPTION_PASSWORD",
  "LOCKBOX", "STRONGBOX", "LOCKER", "REPOSITORY", "ARCHIVE",
  "REGISTRY", "LEDGER", "DIRECTORY", "CATALOGUE", "CATALOG",
  "INDEX", "INVENTORY", "ROSTER", "AGENDA", "ITINERARY",
  "GATEWAY", "ENTRANCE", "BARRIER", "FENCE", "GATE", "DOOR",
  "SHIELD", "ARMOUR", "ARMOR", "HELMET", "MASK", "EMBLEM",
  "INSIGNIA", "CREST", "SEAL", "STAMP", "AUTOGRAPH",
  "FINGERPRINT", "THUMBPRINT", "VOICEPRINT", "BIOMETRIC"];
const DEAD_BODIES21 = [
  ...DEAD_ADJ21.flatMap((a) => [`API key is ${a}.`,
    `API key ${a}.`, `${a.toUpperCase()}_KEY`,
    `KEY_${a.toUpperCase()}`]),
  ...DEAD_NOUNS21.flatMap((noun) => [`INVALID_${noun}`,
    `${noun}_INVALID`, `${noun}_NOT_FOUND`, `${noun}_REQUIRED`,
    `MISSING_${noun}`, `NO_${noun}`]),
  "Magic-link is invalid.", "Keystore is expired.",
  "Padlock is invalid.", "Combination is expired.",
  "Codeword is invalid.", "Watchword is expired.",
  "Countersign is invalid.", "Handshake is expired.",
  "HOTP_REQUIRED", "NO_HOTP", "NO_TWO_FACTOR_CODE",
  "NO_SIGN_IN_CODE", "NO_ENCRYPTION_PASSWORD",
  "TOKEN_KEY", "KEY_TOKEN",
];
const SCOPED_PREPS21 = ["instead of", "rather than",
  "relative to", "because of", "ahead of", "inside", "outside",
  "far from", "away from", "out of", "in lieu of",
  "in place of", "as opposed to", "in contrast to",
  "compared with", "compared to", "next to", "close to",
  "in front of", "by way of", "by means of", "instead",
  "rather", "because", "round", "opposite", "facing",
  "preceding", "succeeding"];
const SCOPED_BODIES21 = [
  ...SCOPED_PREPS21.flatMap((prep) =>
    ["school", "hospital", "ward", "app", "domain", "country",
      "device", "session"].flatMap((scope) => [
      `API key blocked ${prep} ${scope}.`,
      `API key blocked ${prep} this ${scope}.`,
      `API key is inoperative ${prep} ${scope}.`,
      `API key malfunctioning ${prep} this ${scope}.`,
      `API key lost ${prep} ${scope}.`,
      `API key worn ${prep} this ${scope}.`,
    ])),
  ...["blocked", "barred", "banned", "rejected", "refused",
    "denied", "disabled", "suspended", "deactivated", "revoked",
    "withdrawn", "cancelled", "terminated", "deleted",
    "removed", "forbidden", "unauthorised", "unauthorized",
    "unusable", "inoperative", "malfunctioning", "lost",
    "worn", "crumbling", "flooded", "vanished", "outlawed"]
    .flatMap((verb) => SCOPED_PREPS21.flatMap((prep) => [
      `API key ${verb} ${prep} school.`,
      `API key is ${verb} ${prep} this hospital.`,
    ])),
];
const BENIGN_BODIES21 = ["ACCESS_TOKEN", "CLIENT_TOKEN",
  "ACCOUNT_TOKEN", "PROJECT_KEY", "DEVICE_TOKEN",
  "WORKSPACE_TOKEN", "TENANT_CREDENTIAL", "ORGANISATION_KEY",
  "ORGANIZATION_TOKEN", "BILLING_KEY", "PAYMENT_TOKEN",
  "STORAGE_KEY", "DATABASE_TOKEN", "NETWORK_KEY",
  "SERVER_TOKEN", "DOMAIN_KEY", "WEBSITE_TOKEN", "PORTAL_KEY",
  "DASHBOARD_TOKEN", "TEAM_KEY", "GROUP_TOKEN", "COMPANY_KEY",
  "BUSINESS_TOKEN", "ENTERPRISE_KEY", "PERSONAL_TOKEN",
  "CUSTOMER_KEY", "MEMBER_TOKEN", "ADMIN_KEY", "SYSTEM_TOKEN",
  "PLATFORM_KEY", "APPLICATION_TOKEN", "WEB_KEY",
  "MOBILE_TOKEN", "DESKTOP_KEY", "BROWSER_TOKEN",
  "COOKIE_TOKEN", "OAUTH_TOKEN", "JWT_TOKEN", "SSO_TOKEN",
  "MFA_TOKEN", "TOTP_TOKEN", "HOTP_TOKEN", "OTP_TOKEN",
  "ENVIRONMENT_KEY", "PRODUCTION_TOKEN", "STAGING_KEY",
  "DEVELOPMENT_TOKEN", "TEST_KEY", "LIVE_TOKEN", "SANDBOX_KEY",
  "INTERNAL_TOKEN", "EXTERNAL_KEY", "DEVELOPER_TOKEN",
  "CONSUMER_KEY", "WEBHOOK_TOKEN", "TEMPORARY_KEY",
  "TEMP_TOKEN", "INITIAL_KEY", "DEFAULT_TOKEN", "GENERIC_KEY",
  "WIFI_TOKEN", "EMAIL_KEY", "MAIL_TOKEN", "SITE_KEY",
  "PHONE_TOKEN", "COMPUTER_KEY", "LAPTOP_TOKEN",
  "HARDWARE_KEY", "SOFTWARE_TOKEN", "API_KEY", "LICENSE_KEY",
  "USER_KEY", "APP_CREDENTIAL"];
await atest("ai+lab BYOK dead-key next ring is BAD_USER_KEY, scoped is service", async () => {
  let n = 1;
  for (const body of [...DEAD_BODIES, ...DEAD_BODIES17, ...DEAD_BODIES18, ...DEAD_BODIES19, ...DEAD_BODIES20, ...DEAD_BODIES21]) {
    mockFetch(async () => errResp(403, body));
    const r = await aiHandler(ev({ task: "ping" },
      { "x-nf-client-connection-ip": `10.70.${Math.floor(n / 200) % 250}.${Math.floor(n / 50000)}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(JSON.parse(r.body).code, "BAD_USER_KEY",
      `ai ${body}: ${r.body}`);
    assert.equal(fetchCalls.length, 1, `ai ${body} calls`);
    assert.ok(!r.body.includes("user-key-1234567890"), "key echoed");
    mockFetch(async () => errResp(403, body));
    const l = await labHandler(ev(labBody,
      { "x-nf-client-connection-ip": `10.71.${Math.floor(n / 200) % 250}.${Math.floor(n / 50000)}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(JSON.parse(l.body).code, "BAD_USER_KEY",
      `lab ${body}: ${l.body}`);
    assert.equal(fetchCalls.length, 1, `lab ${body} calls`);
    assert.ok(!l.body.includes("user-key-1234567890"), "key echoed");
    n++;
  }
  for (const body of [...SCOPED_BODIES, ...SCOPED_BODIES17, ...SCOPED_BODIES18, ...SCOPED_BODIES19, ...SCOPED_BODIES20, ...SCOPED_BODIES21]) {
    mockFetch(async () => errResp(403, body));
    const r = await aiHandler(ev({ task: "ping" },
      { "x-nf-client-connection-ip": `10.72.${Math.floor(n / 200) % 250}.${Math.floor(n / 50000)}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(r.statusCode, 502, `ai scoped ${body}: ${r.body}`);
    assert.ok(!r.body.includes("BAD_USER_KEY"), body);
    mockFetch(async () => errResp(403, body));
    const l = await labHandler(ev(labBody,
      { "x-nf-client-connection-ip": `10.73.${Math.floor(n / 200) % 250}.${Math.floor(n / 50000)}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(l.statusCode, 502, `lab scoped ${body}: ${l.body}`);
    assert.ok(!l.body.includes("BAD_USER_KEY"), body);
    n++;
  }
  for (const body of BENIGN_BODIES21) {
    mockFetch(async () => errResp(403, body));
    const r = await aiHandler(ev({ task: "ping" },
      { "x-nf-client-connection-ip": `10.74.${Math.floor(n / 200) % 250}.${Math.floor(n / 50000)}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(r.statusCode, 502, `ai benign ${body}: ${r.body}`);
    assert.ok(!r.body.includes("BAD_USER_KEY"), body);
    mockFetch(async () => errResp(403, body));
    const l = await labHandler(ev(labBody,
      { "x-nf-client-connection-ip": `10.75.${Math.floor(n / 200) % 250}.${Math.floor(n / 50000)}`,
        "x-user-gemini-key": "user-key-1234567890" }));
    assert.equal(l.statusCode, 502, `lab benign ${body}: ${l.body}`);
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


/* ── Loop 22D classifier: reaudit-loop21-4 Misleading 1 ── */
// Dead prose bleached/stained/.../coarse adjectives (108/666)
// and SAFE credential forms, benign REGION/ZONE/.../HYBRID
// snake modifiers (252/346), scoped absent/other-than
// prepositions (120/6,536), plus a one-ring-further hunt
// (keyring/keychain/strongroom/retina/iris kin dead nouns,
// village/harbour/pharmacy/patient/daily/cardiac/national kin
// benign modifiers, apropos-of/in-terms-of/counter-to/apart-
// from/but-for/short-of/in-defiance-of kin scoped prepositions,
// positive "API key is valid/active/..." prose stays service).
// Fresh dead adjectives beyond fix21 named+kin
const DEAD_ADJ22=["bleached","stained","soiled","grimy","cobwebbed","mildewed","musty","stale","rancid","putrid","fetid","rank","foul","rotten","decomposed","perished","withered","shrivelled","shriveled","desiccated","parched","scorched","singed","blackened","ashen","sooty","smoky","foggy","misty","hazy","cloudy","murky","opaque","translucent","matte","dull","dim","vivid","pale","faint","subtle","stark","blunt","obtuse","shallow","cramped","stuffy","sour","bitter","salty","bland","mellow","harsh","coarse","gritty","sandy","muddy"];
const DEAD_NOUNS22=["PASSCODE","ACCESS_CODE","ENTRY_CODE","LOGIN_CODE","AUTH_CODE","VERIFICATION_CODE","SECURITY_CODE","ONE_TIME_CODE","VAULT","SAFE","LOCKER","STRONGBOX","LOCKBOX","REPOSITORY","LEDGER","GATEWAY","SHIELD","FINGERPRINT","BADGE","KEYFOB","AUTHENTICATOR","SEED_PHRASE","WALLET","PASSPHRASE","PIN","OTP","TOTP","HOTP","MAGIC_LINK","KEYSTORE","PADLOCK","COMBINATION","COMBO","CIPHER","CODEWORD","WATCHWORD","COUNTERSIGN","HANDSHAKE","CHALLENGE","RESPONSE"];
const deadBodies22=[
 ...DEAD_ADJ22.flatMap(a=>[`API key is ${a}.`,`API key ${a}.`]),
 ...DEAD_ADJ22.flatMap(a=>{const u=a.toUpperCase().replace(/-/g,"_");return [`${u}_KEY`,`KEY_${u}`,`${u}_TOKEN`,`TOKEN_${u}`];}),
 ...DEAD_NOUNS22.flatMap(noun=>[`INVALID_${noun}`,`${noun}_INVALID`,`${noun}_NOT_FOUND`,`${noun}_REQUIRED`,`MISSING_${noun}`,`NO_${noun}`]),
 ...["Passcode","Access code","Entry code","Verification code","Security code","One time code","Vault","Safe","Locker","Strongbox","Lockbox","Repository","Ledger","Gateway","Shield","Fingerprint","Badge","Keyfob","Authenticator","Seed phrase","Wallet"].flatMap(n=>[`${n} is invalid.`,`${n} is expired.`]),
 ...["ZORPLE","WIBBLE","FROBNICATE","QUUXLY","SNARFLE"].flatMap(u=>[`${u}_KEY`,`KEY_${u}`,`${u}_TOKEN`,`TOKEN_${u}`,`${u}_CREDENTIAL`,`CREDENTIAL_${u}`]),
];
// Benign: loop20 exact 25 (incl ACCESS_TOKEN) + fresh modifiers
// Loop 30D stale-expectation update (reaudit-loop29-4 Minor 2):
// glossy/shiny were listed among DEAD_ADJ22/DEAD_ADJ22H dead
// adjectives, but reaudit-loop28-4 reclassified glossy/shiny as
// benign prestige prose and fix29-D implemented that (glossy/
// shiny in the benign prestige list in both functions; loop29d
// benign set includes them and passes). A prestige/texture
// adjective does not say a key is dead, so glossy/shiny are
// BENIGN here — do not revert the classifier. The guard
// descriptor lists above ("The degree is glossy.") are a
// different frame and are unchanged.
const benignGlossyShiny22=[
 ...["glossy","shiny"].flatMap(a=>[`API key is ${a}.`,`API key ${a}.`,
   `API key is reportedly ${a}.`,`API key remains ${a}.`,
   `API key is assessed as ${a}.`,`API key comes across as ${a}.`,
   `API key is said to be ${a}.`]),
 ...["GLOSSY","SHINY"].flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`,`${m}_CREDENTIAL`]),
];
const benignBodies22=["API_KEY","ACCESS_TOKEN","LICENSE_KEY","USER_KEY","CLIENT_TOKEN","APP_CREDENTIAL","SERVICE_TOKEN","ACCOUNT_TOKEN","PROJECT_KEY","DEVICE_TOKEN","SESSION_CREDENTIAL","WORKSPACE_TOKEN","TENANT_CREDENTIAL","ORGANISATION_KEY","ORGANIZATION_TOKEN","BILLING_KEY","PAYMENT_TOKEN","STORAGE_KEY","DATABASE_TOKEN","NETWORK_KEY","SERVER_TOKEN","DOMAIN_KEY","WEBSITE_TOKEN","PORTAL_KEY","DASHBOARD_TOKEN",
 ...["REGION","ZONE","CLUSTER","NODE","HOST","CUSTOMER","VENDOR","PARTNER","CHANNEL","BRAND","STORE","SHOP","CLINIC","HOSPITAL","WARD","UNIT","TEAM","COMPANY","ADMIN","SYSTEM","OAUTH","JWT","ENVIRONMENT","STAGE","BUILD","RELEASE","VERSION","FEATURE","MODULE","PLUGIN","EXTENSION","INTEGRATION","WEBHOOK","CALLBACK","ENDPOINT","ROUTE","PATH","QUERY","HEADER","COOKIE","CACHE","QUEUE","TOPIC","STREAM","FEED","INDEX","TABLE","COLUMN","ROW","FIELD","RECORD","DOCUMENT","FILE","FOLDER","BUCKET","CONTAINER","IMAGE","VIDEO","AUDIO","TEXT","MESSAGE","EMAIL","PHONE","ADDRESS","LOCATION","COUNTRY","CITY","LANGUAGE","CURRENCY","TIMEZONE","CALENDAR","EVENT","TASK","JOB","WORKFLOW","PIPELINE","DEPLOYMENT","SERVICE","FUNCTION","LAMBDA","WORKER","CRON","SCHEDULE","TRIGGER","ACTION","RULE","POLICY","ROLE","GROUP","USER","MEMBER","OWNER","EDITOR","VIEWER","GUEST","PUBLIC","PRIVATE","INTERNAL","EXTERNAL","GLOBAL","LOCAL","REMOTE","MOBILE","DESKTOP","WEB","NATIVE","HYBRID"].flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`,`${m}_CREDENTIAL`])];
// Scoped fresh prepositions + fresh dead-adj scoped + known verbs fresh preps
const PREPS22=["apropos of","in terms of","as regards","with regard to","in regard to","as for","as to","regarding","concerning","respecting","touching","counter to","contrary to","apart from","aside from","except for","barring","excluding","but for","short of","absent","in defiance of","in disregard of","other than","separate from","distinct from","independent of","free of","void of","devoid of","full of","laden with","fraught with","in lieu of","compared with","next to","instead of","rather than","relative to","because of","ahead of","inside","outside","far from","away from","out of"];
const SCOPES22=["school","hospital","ward","app","domain","country","device","session"];
const scopedBodies22=[
 ...PREPS22.flatMap(prep=>SCOPES22.flatMap(scope=>[`API key blocked ${prep} ${scope}.`,`API key blocked ${prep} this ${scope}.`])),
 ...DEAD_ADJ22.flatMap(verb=>["in","on","for","at","by","from","to","with"].flatMap(prep=>["school","hospital","ward","app"].flatMap(scope=>[`API key ${verb} ${prep} ${scope}.`,`API key is ${verb} ${prep} ${scope}.`]))),
 ...["blocked","barred","banned","rejected","refused","denied","disabled","suspended","deactivated","revoked","withdrawn","cancelled","terminated","deleted","removed","forbidden","unauthorised","unauthorized","unusable","inoperative","malfunctioning","lost"].flatMap(verb=>PREPS22.flatMap(prep=>["school","hospital"].map(scope=>`API key ${verb} ${prep} ${scope}.`))),
];
const DEAD_ADJ22H=["bleached","stained","soiled","cobwebbed","rancid","putrid","fetid","rank","foul","rotten","decomposed","perished","withered","shrivelled","desiccated","parched","blackened","ashen","sooty","smoky","foggy","misty","hazy","cloudy","murky","opaque","translucent","matte","dull","dim","vivid","pale","faint","subtle","stark","blunt","obtuse","shallow","cramped","stuffy","sour","bitter","salty","bland","mellow","harsh","coarse","weathered","aged","ancient","antique","vintage","retro","dated","musty","dusty","dirty","filthy","grimy","muddy","sandy","gritty","sticky","greasy","oily","slippery","slimy","gooey","tacky","damp","moist","humid","soggy","mushy","pulpy","squishy","zorpled","wibbled","frobnicateed","quuxly","snarfled"];
const DEAD_NOUNS22H=["SAFE","KEYRING","KEYCHAIN","STRONGROOM","RETINA","IRIS","VOICEPRINT","PALMPRINT","THUMBPRINT","FACEPRINT","LANYARD","WRISTBAND","SMARTWATCH","VAULT","LOCKER","STRONGBOX","LOCKBOX","REPOSITORY","LEDGER","GATEWAY","SHIELD","FINGERPRINT","BADGE","KEYFOB","AUTHENTICATOR","WALLET","PASSCODE"];
const deadBodies22H=[
 ...DEAD_ADJ22H.flatMap(a=>[`API key is ${a}.`,`API key ${a}.`]),
 ...DEAD_NOUNS22H.flatMap(noun=>[`INVALID_${noun}`,`${noun}_INVALID`,`${noun}_NOT_FOUND`,`${noun}_REQUIRED`,`MISSING_${noun}`,`NO_${noun}`]),
 ...["Safe","Keyring","Keychain","Strongroom","Retina","Iris","Voiceprint","Palmprint","Thumbprint","Faceprint","Lanyard","Wristband","Smartwatch","Vault","Locker","Wallet","Badge"].flatMap(x=>[`${x} is invalid.`,`${x} is expired.`,`${x} is bleached.`]),
];
const benignBodies22H=[
 ...["REGION","ZONE","CLUSTER","NODE","HOST","VENDOR","PARTNER","CHANNEL","BRAND","STORE","SHOP","CLINIC","HOSPITAL","WARD","UNIT","VILLAGE","TOWN","DISTRICT","PROVINCE","STATE","COUNTY","CONTINENT","ISLAND","HARBOUR","PORT","AIRPORT","STATION","ROAD","STREET","BRIDGE","BUILDING","FLOOR","ROOM","OFFICE","HOME","HOUSE","SCHOOL","DEPARTMENT","DIVISION","SECTION","PHARMACY","LABORATORY","THEATRE","KITCHEN","BEDROOM","BATHROOM","GARDEN","PARK","FARM","FACTORY","WAREHOUSE","DEPOT","GARAGE","LIBRARY","MUSEUM","HOTEL","RESTAURANT","CAFE","BAKERY","MARKET","MALL","CENTRE","CAMPUS","COLLEGE","UNIVERSITY","PATIENT","DOCTOR","NURSE","MOTHER","FATHER","CHILD","BABY","FAMILY","FRIEND","TEACHER","STUDENT","MANAGER","DIRECTOR","LEADER","CHIEF","HEAD","SENIOR","JUNIOR","DAILY","WEEKLY","MONTHLY","YEARLY","ANNUAL","MORNING","EVENING","NIGHT","TODAY","TOMORROW","YESTERDAY","SUMMER","WINTER","SPRING","AUTUMN","SEASON","YEAR","MONTH","WEEK","DAY","HOUR","MINUTE","CARDIAC","RENAL","HEPATIC","RESPIRATORY","NEUROLOGICAL","PAEDIATRIC","PEDIATRIC","NEONATAL","INFANT","ADULT","MATERNAL","SURGICAL","MEDICAL","EMERGENCY","INTENSIVE","CRITICAL","CHRONIC","ACUTE","GENERAL","SPECIAL","NATIONAL","INTERNATIONAL","REGIONAL","CENTRAL","NORTHERN","SOUTHERN","EASTERN","WESTERN","UPPER","LOWER","INNER","OUTER","FRONT","BACK","TOP","BOTTOM","MAIN","PRIMARY","SECONDARY","MAJOR","MINOR","COMMERCIAL","INDUSTRIAL","RESIDENTIAL","URBAN","RURAL"].flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`,`${m}_CREDENTIAL`]),
 ...["valid","active","working","enabled","accepted","recognised","present","provided","ok","fine","good","correct","authentic","genuine","legitimate","usable","functional","operational","available","ready","live","current","unexpired","verified","approved","trusted","known","safe","secure","protected","registered","authorised","authenticated","complete","full","set","configured","installed","connected","online","open","free"].map(a=>`API key is ${a}.`),
 "SERVICE_NOT_AVAILABLE","MODEL_NOT_FOUND","REGION_NOT_SUPPORTED",
];
const PREPS22H=["absent","other than","apropos of","in terms of","as regards","in regard to","counter to","contrary to","apart from","aside from","except for","but for","short of","in defiance of","in disregard of","separate from","distinct from","independent of","free of","void of","devoid of","full of","laden with","fraught with","by dint of","for want of","in the face of","on top of","in addition to","in excess of","thanks to"];
const scopedBodies22H=[
 ...PREPS22H.flatMap(prep=>["school","hospital","ward","app","domain","country","device","session","clinic","unit","team"].flatMap(scope=>[`API key blocked ${prep} ${scope}.`,`API key blocked ${prep} this ${scope}.`])),
 ...["blocked","barred","banned","rejected","refused","denied","disabled","suspended","deactivated","revoked","withdrawn","cancelled","terminated","deleted","removed","forbidden","unauthorised","unauthorized","unusable","inoperative","malfunctioning","lost","frobnicateed","wibbled","zorpled"].flatMap(verb=>PREPS22H.flatMap(prep=>["school","hospital"].map(scope=>`API key ${verb} ${prep} ${scope}.`))),
];

await atest("ai+lab BYOK loop22 dead/benign/scoped classifier", async () => {
  let n = 1;
  const runBoth22 = async (body) => {
    const ip = `10.82.${Math.floor(n / 200) % 250}.${Math.floor(n / 50000)}`;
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
    return { status: r.statusCode, code: JSON.parse(r.body).code, calls: rc };
  };
  for (const body of [...deadBodies22, ...deadBodies22H]) {
    const r = await runBoth22(body);
    assert.equal(r.code, "BAD_USER_KEY", `dead ${body}`);
    assert.equal(r.calls, 1, `dead ${body} calls`);
  }
  for (const body of [...benignBodies22, ...benignBodies22H, ...benignGlossyShiny22]) {
    const r = await runBoth22(body);
    assert.equal(r.status, 502, `benign ${body}`);
    assert.notEqual(r.code, "BAD_USER_KEY", `benign ${body}`);
  }
  for (const body of [...scopedBodies22, ...scopedBodies22H]) {
    const r = await runBoth22(body);
    assert.equal(r.status, 502, `scoped ${body}`);
    assert.notEqual(r.code, "BAD_USER_KEY", `scoped ${body}`);
  }
});

console.log(results.join("\n"));
console.log(`\ncorpus: ${corpusPass}/${corpus} probes passed`);
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`${results.length - failed.length}/${results.length} tests passed`);
process.exit(failed.length || corpusPass !== corpus || corpus < 10000 ? 1 : 0);
