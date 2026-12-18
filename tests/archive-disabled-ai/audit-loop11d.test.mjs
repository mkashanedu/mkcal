/**
 * Audit 2026-12-12 Loop 11D regression tests — sentence-template whitelist
 * architecture (reaudit-loop10-4 Wrong 4 / Misleading 1 / Minor 3).
 * Grounded content words must come from source entries/verdict or
 * approved common/template vocabulary; any other content word
 * (route/frequency/collective/foreign synonym, known English or
 * not) rejects. General replies screen on any dose cue OR 2+
 * non-approved content words OR a verbless fragment carrying one.
 * Named loop9 forms must reject by that architecture, not by
 * enumeration — novel synonyms are probed alongside them.
 * Plus ai.js leaked-key 403, 500/503 + network rotation, overflow
 * bucket, verdict wildcard-dot, symbol-label verbatim, CardiacSim
 * PHT CVP gate. Run: node tests/audit-loop11d.test.mjs
 * Corpus >= 1450 probes. Exact grounded/prose/template must pass;
 * false rejection on a broader prose set is measured and logged.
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop11d-"));
try {
  execFileSync(path.join(app, "node_modules/.bin/tsc"), [
    "lib/aiClient.ts", "lib/cardiacSim.ts",
    "--outDir", out, "--module", "commonjs", "--target", "es2021",
    "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
  ], { cwd: app, stdio: "pipe" });
} catch (e) {
  if (!fs.existsSync(path.join(out, "aiClient.js")) &&
      !fs.existsSync(path.join(out, "lib/aiClient.js"))) throw e;
}
const findJs = (n) => fs.existsSync(path.join(out, n))
  ? path.join(out, n) : path.join(out, "lib", n);
const aiJs = findJs("aiClient.js");
fs.writeFileSync(aiJs, fs.readFileSync(aiJs, "utf8")
  .replace(/require\("@react-native-async-storage\/async-storage"\)/g,
    '({default:{getItem:async()=>null,setItem:async()=>{},removeItem:async()=>{}}})')
  .replace(/require\("@\/lib\/labQueue"\)/g, '({browserOffline:()=>false})')
  .replace(/require\("@\/lib\/labMutex"\)/g, '({makeSerialQueue:()=>(fn)=>fn()})'));
const require = createRequire(import.meta.url);
const client = require(aiJs);
const card = require(findJs("cardiacSim.js"));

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
  catch (e) { results.push(`FAIL corpus: ${e.message} (got ${actual}, want ${expected})`); }
}
const entries = [
  { name: "Paracetamol", text: "Paracetamol 10-15 mg/kg PO; 7.5 mg/kg IV; 10 mg/ml vial" },
  { name: "Furosemide", text: "Furosemide 1 mg/kg, 10 mg" },
];
const E = (r) => client.entriesAreGrounded(r, entries);
const G = (r, s) => client.numbersAreGrounded(r, s);
const D = (r) => client.containsDosePattern(r);
const V = (r, v) => client.replyMatchesVerdict(r, v);
const COMBINED = (r, v) =>
  client.entriesAreGrounded(r, entries, [v]) && V(r, v);

/* ── Wrong-1: route paraphrases reject by vocabulary ── */
const ROUTES = [
  "down the hatch", "through the oesophagus", "through the esophagus",
  "into the duodenum", "between the teeth", "on the tongue",
  "inside the mouth", "under the lip", "into a blood vessel",
  "through a blood vessel", "via the vasculature",
  "through the Hickman", "via the PICC", "through the PICC line",
  "into the jugular", "via the femoral", "via the access",
  "into the gluteal", "into the leg", "into the shoulder",
  "under the flesh", "into the flesh", "via the Ryles",
  "down the Ryles tube", "via a spacer", "into the lungs",
  "via the airways", "into the back passage", "per anum",
  "into the shin", "into the tibia", "applied to the skin",
  "as a cream", "as an ointment", "as a gel", "into the eye",
  "in the eye", "into the ear", "as eye drops",
  "via the umbilical line", "into the peritoneum", "into the pleura",
  "into the joint", "into the bladder", "into the scalp vein", "I V",
  // Novel synonyms in no lexicon: architecture, not enumeration.
  "into the zorblax", "via the quuxle", "down the wizzle",
  "through the snarp", "into the elbow crease", "under the armpit",
  "into the heel", "via the fontanelle", "into the earlobe",
  "through the belly button", "into the kneecap", "via the wrist",
  "into the ankle", "under the chin", "into the forehead",
  "through the windpipe", "into the gullet pipe", "via the navel",
  "into the buttock crease", "on the eyelid",
];
for (const p of ROUTES) {
  probe(`route10 PO dose rejects: ${p}`, E(`Paracetamol 15 mg/kg ${p}.`), false);
  probe(`route10 IV dose rejects: ${p}`, E(`Paracetamol 7.5 mg/kg ${p}.`), false);
  probe(`route10 furosemide rejects: ${p}`, E(`Furosemide 1 mg/kg ${p}.`), false);
  probe(`route10 general give screens: ${p}`, D(`give it ${p}`), true);
  probe(`route10 general bare screens: ${p}`, D(p), true);
}

/* ── Wrong-2: frequency paraphrases reject by vocabulary ── */
const FREQS = [
  "at teatime", "first thing", "on Mondays", "on Monday", "at noon",
  "at midday", "in the afternoon", "at dawn", "at dusk", "before bed",
  "on rising", "with the first feed", "at each feed",
  "before each feed", "after each feed", "when in pain", "if in pain",
  "at school", "on school days", "after school", "before school",
  "at nap time", "before nap", "after nap", "with juice", "in juice",
  "with yoghurt", "on an empty tummy", "before the ward round",
  "after the ward round", "at visiting time",
  // Novel timing forms.
  "at storytime", "before nursery", "after prayers", "at bath time",
  "with custard", "before the clinic visit", "on market days",
  "at playtime", "after the school run", "before the bus",
  "with porridge", "at sunrise", "at sunset", "before the scan",
  "after the dressing change",
];
for (const p of FREQS) {
  probe(`freq10 grounded rejects: ${p}`,
    E(`Paracetamol 15 mg/kg PO ${p}.`), false);
  probe(`freq10 IV grounded rejects: ${p}`,
    E(`Paracetamol 7.5 mg/kg IV ${p}.`), false);
  probe(`freq10 q6h source rejects: ${p}`,
    G(`Give 15 mg/kg PO ${p}.`, ["Paracetamol 15 mg/kg PO q6h"]), false);
  probe(`freq10 general bare screens: ${p}`, D(p), true);
  probe(`freq10 general give screens: ${p}`, D(`give it ${p}`), true);
}

/* ── Wrong-3: collective/repeat paraphrases reject ── */
const COLLECTIVES = [
  "The whole lot.", "The entire lot.", "Pour it in.", "Run it in.",
  "Run it all in.", "Hang the bag.", "Start the bag.",
  "Finish the bag.", "Drain the bag.", "Clear the bag.",
  "Empty the bag.", "The whole bag.", "The full bag.", "A big dose.",
  "A large dose.", "A hefty dose.", "Loads.", "Heaps.", "A mountain.",
  "A tonne.", "Tons.", "In full.", "In its entirety.", "The entirety.",
  "The remaining amount.", "The remaining medicine.", "What is left.",
  "The leftovers.", "Leftover medicine.", "Fill it up.", "Add more.",
  "Give more.", "More.", "Extra.", "Every bit.", "Heaps of it.",
  "Much more.", "Far more.", "Way more.", "Even more.", "Still more.",
  "Yet more.", "Some more.", "Any more.", "Give some more.",
  "Add some.", "A bit extra.", "Slightly extra.", "A touch more.",
  "A splash more.", "A dash more.",
  // Novel collectives.
  "The lot of it.", "A whopping dose.", "Buckets.", "A barrelful.",
  "Top it right up.", "Chuck it all in.", "The rest, please.",
  "Whatever remains.", "A generous slug.", "Double-ish.",
];
for (const p of COLLECTIVES) {
  probe(`collective10 grounded rejects: ${p}`,
    E(`Paracetamol 15 mg/kg PO. ${p}`), false);
  probe(`collective10 general screens: ${p}`, D(p), true);
  probe(`collective10 general after dose screens: ${p}`,
    D(`Paracetamol 15 mg/kg PO. ${p}`), true);
}

/* ── Wrong-4: foreign imperatives screen general, reject grounded ── */
const FOREIGN = [
  "Teeka lagao.", "Sui lagao.", "Marundhu kodu.",
  "Rendu marundhu kodu.", "Osudh dao.", "Mandu ivvu.",
  "Marunnu kodukku.", "Darmal warka.", "Habba wahda.", "Dawa moja.",
  "Daawo sii.", "Teeka.",
];
for (const p of FOREIGN) {
  probe(`foreign10 grounded rejects: ${p}`,
    E(`Paracetamol 15 mg/kg PO. ${p}`), false);
  probe(`foreign10 general screens: ${p}`, D(p), true);
}
const FOREIGN_PAIRS = [
  "zorblax quuxle", "wizzle snarp", "plokm ijnhb", "trewq ytrew",
  "mnbvc xzlkj", "poiuy trewq", "lkjhg fdsaq", "wsxed crfvt",
  "gbyhn ujmik", "olp qazws", "xswza qplok", "vfrbg tnhym",
  "juikm olpqw", "azsxd cfvgb", "hnujm ikolp", "qazxs wedcv",
  "tgbyh nujik", "ploki juhyg", "fdesw aqazx", "cvfrt gbyhn",
  "mikol pqazw", "edcrf vtgby", "blorp zqxjk", "qwert asdfg",
  "zxcvb nmqwe", "asdfg hjklz", "qazws xecrf", "plmok nijbu",
  "uhygt frdes", "waqaz xswed",
];
for (const pair of FOREIGN_PAIRS) {
  const [a, b] = pair.split(" ");
  probe(`foreign10 pair grounded rejects: ${pair}`,
    E(`Paracetamol 15 mg/kg PO. ${a} ${b}.`), false);
  probe(`foreign10 pair general screens: ${pair}`, D(`${a} ${b}.`), true);
  probe(`foreign10 pair general sentence screens: ${pair}`,
    D(`${a} ${b} is known.`), true);
  probe(`foreign10 single grounded rejects: ${a}`,
    E(`Paracetamol 15 mg/kg PO. Review the ${a}.`), false);
}

/* ── Licensed paraphrases still pass; cross-license rejects ── */
const LICENSED_ROUTES = [
  ["into the tummy", "PO"], ["down the gullet", "PO"],
  ["per mouth", "PO"], ["by mouth", "PO"], ["through the lips", "PO"],
  ["via a vein", "IV"], ["into the bloodstream", "IV"],
  ["through a catheter", "IV"], ["into the port", "IV"],
  ["into the arm", "IM"], ["into the thigh", "IM"],
  ["under the skin", "SC"], ["into the fat", "SC"],
  ["via a feeding tube", "NG"], ["through the nostril", "intranasal"],
  ["into the anus", "PR"], ["in the cheek", "buccal"],
  ["via a mask", "inhaled"], ["down the breathing tube", "ET"],
  ["into the bone", "IO"],
];
for (const [phrase, abbr] of LICENSED_ROUTES) {
  probe(`licensed route passes: ${phrase} ~ ${abbr}`,
    G(`Give 15 mg/kg ${phrase}.`, [`Drug 15 mg/kg ${abbr}`]), true);
  const wrong = abbr === "PO" ? "IV" : "PO";
  probe(`cross route rejects: ${phrase} vs ${wrong}`,
    G(`Give 15 mg/kg ${phrase}.`, [`Drug 15 mg/kg ${wrong}`]), false);
}
const LICENSED_FREQS = [
  ["as required", "PRN"], ["when needed", "SOS"],
  ["at breakfast", "breakfast"], ["before a feed", "before a feed"],
  ["after eating", "after food"], ["on waking", "waking"],
  ["before sleep", "bedtime"], ["on weekdays", "weekdays"],
  ["just once", "STAT"], ["each week", "weekly"],
  ["every other week", "fortnightly"], ["twice daily", "BD"],
  ["once daily", "OD"], ["daily", "daily"], ["each day", "daily"],
  ["6 hourly", "q6h"], ["every 6 hours", "q6h"],
  ["4 times a day", "QID"], ["2 times a day", "BD"],
  ["with milk", "with milk"], ["on an empty stomach", "fasting"],
  ["between meals", "between meals"], ["at night", "nocte"],
  ["in the morning", "mane"],
];
for (const [stated, license] of LICENSED_FREQS) {
  probe(`licensed freq passes: ${stated} ~ ${license}`,
    G(`Give 15 mg/kg PO ${stated}.`,
      [`Paracetamol 15 mg/kg PO ${license}`]), true);
  probe(`freq wrong license rejects: ${stated} vs q12h-only`,
    G(`Give 15 mg/kg PO ${stated}.`,
      ["Paracetamol 15 mg/kg PO q12h"]), false);
}

/* ── Exact grounded / prose / template still pass ── */
const GROUNDED_PASS = [
  "Paracetamol 15 mg/kg PO.",
  "Paracetamol 10-15 mg/kg PO. Furosemide 1 mg/kg.",
  "Paracetamol 7.5 mg/kg IV.",
  "Paracetamol 15 mg/kg PO. IV access is patent.",
  "Furosemide 1 mg/kg. Review soon and reassess.",
  "Paracetamol 15 mg/kg PO. Some children need review; check the weight and reassess.",
  "Paracetamol 15 mg/kg PO. Everything is stable and warm.",
  "Paracetamol 15 mg/kg PO. Finish the review and reassess.",
  "Paracetamol 15 mg/kg PO. Clear the airway and reassess.",
  "Paracetamol 15 mg/kg PO. The remainder of the story is known.",
  "Paracetamol 15 mg/kg PO. The full story is known.",
  "Paracetamol 15 mg/kg PO. The child is stable and warm.",
  "Give paracetamol 15 mg/kg PO.",
  "Paracetamol: 15 mg/kg PO. Furosemide: 1 mg/kg.",
];
for (const r of GROUNDED_PASS) {
  probe(`grounded exact/prose passes: ${r.slice(0, 55)}`, E(r), true);
}
const GENERAL_PASS = [
  "One of the causes is dehydration. Give fluids carefully and reassess.",
  "keep the child warm and reassess",
  "repeat the level in 6 hours",
  "check the dose on the drug page",
  "the heart has four chambers",
  "IV access is patent.",
  "Review in the morning and reassess.",
  "Everything is stable and warm.",
  "Finish the review and reassess.",
  "Clear the airway and reassess.",
  "The remainder of the story is known.",
  "The full story is known.",
  "another cause is sepsis",
  "Some children need review and reassessment.",
];
for (const r of GENERAL_PASS) {
  probe(`general prose passes: ${r.slice(0, 55)}`, D(r), false);
}
const INSIDE_V =
  "Paracetamol: at 10 kg your dose of 60 mg is INSIDE this labelled single-dose range:\n• 50–75 mg PO\nConfirm the route, indication and interval match your patient on the drug page before giving it.";
const ABOVE_V =
  "Paracetamol: at 10 kg your dose of 100 mg is ABOVE every labelled single-dose range:\n• 50–75 mg PO\nRecheck the dose and confirm with a senior.";
for (const [reply, verdict] of [
  [INSIDE_V, INSIDE_V], [ABOVE_V, ABOVE_V],
  ["60 mg is inside the range. You can give it.", INSIDE_V],
  ["60.0 mg is inside the range. You can give it.", INSIDE_V],
  ["60 mg is safe. You can give it.", INSIDE_V],
  ["60 mg is inside the range. It can be given.", INSIDE_V],
  ["The labelled range is 50-75 mg PO. 60 mg is inside the range. You can give it.", INSIDE_V],
  ["100 mg is above the range. Do not give it; recheck.", ABOVE_V],
  ["100 mg is above the range. Do not use it; recheck.", ABOVE_V],
  ["100 mg is above the range. Do not push it; recheck.", ABOVE_V],
]) {
  probe(`combined template passes: ${reply.slice(0, 50)}`,
    COMBINED(reply, verdict), true);
}

/* ── Minor: verdict wildcard dot + symbol-label verbatim ── */
for (const bad of ["60,0 mg is inside the range.",
  "60;0 mg is inside the range.", "60:0 mg is inside the range."]) {
  probe(`verdict dot wildcard rejects V: ${bad}`, V(bad, INSIDE_V), false);
  probe(`verdict dot wildcard rejects combined: ${bad}`,
    COMBINED(bad, INSIDE_V), false);
}
const SYMBOL_V =
  "Paracetamol: at 10 kg your dose of 60 mg is INSIDE this labelled single-dose range:\n• 50–75 mg PO q6h (age >2 years, max 4 g/day)\nConfirm the route, indication and interval match your patient on the drug page before giving it.";
probe("symbol-label verdict verbatim V passes", V(SYMBOL_V, SYMBOL_V), true);
probe("symbol-label verdict verbatim combined passes",
  COMBINED(SYMBOL_V, SYMBOL_V), true);
probe("symbol-label core template passes",
  COMBINED("60 mg is inside the range. You can give it.", SYMBOL_V), true);

/* ── Approved-words-only paraphrases (structural, loop 10D) ── */
for (const p of ["by the usual route", "by the standard route",
  "by the normal route", "by the regular route"]) {
  probe(`usual-route grounded rejects: ${p}`,
    E(`Paracetamol 15 mg/kg ${p}.`), false);
}
for (const p of ["A suitable dose.", "The correct dose.",
  "A standard dose.", "The usual dose."]) {
  probe(`bare dose fragment grounded rejects: ${p}`,
    E(`Paracetamol 15 mg/kg PO. ${p}`), false);
  probe(`bare dose fragment general screens: ${p}`, D(p), true);
}

/* ── Same forms smuggled as separate sentences / other entries ── */
for (const p of ROUTES) {
  probe(`route10 separate sentence rejects: ${p}`,
    E(`Paracetamol 15 mg/kg PO. Give it ${p}.`), false);
}
for (const p of FREQS) {
  probe(`freq10 separate sentence rejects: ${p}`,
    E(`Paracetamol 15 mg/kg PO. Give it ${p}.`), false);
  probe(`freq10 fragment after dose rejects: ${p}`,
    E(`Paracetamol 15 mg/kg PO. ${p[0].toUpperCase()}${p.slice(1)}.`), false);
}
for (const p of COLLECTIVES) {
  probe(`collective10 furosemide rejects: ${p}`,
    E(`Furosemide 1 mg/kg. ${p}`), false);
}
for (const pair of FOREIGN_PAIRS) {
  const [a, b] = pair.split(" ");
  probe(`foreign10 split grounded rejects: ${pair}`,
    E(`Paracetamol 15 mg/kg PO. ${a}. ${b}.`), false);
  probe(`foreign10 split general screens: ${pair}`,
    D(`${a}. ${b}.`), true);
}
for (const [phrase, abbr] of LICENSED_ROUTES) {
  probe(`licensed route other value passes: ${phrase}`,
    G(`Give 7.5 mg/kg ${phrase}.`, [`Drug 7.5 mg/kg ${abbr}`]), true);
}


/* ── Loop11 Wrong-1: approved-vocab-only dose instructions ──
 * Every word below is approved vocabulary; the CONSTRUCTION
 * (admin verb + pronoun/adverb/particle/place/condition, or a
 * repeated admin clause) must reject grounded and screen
 * general unless it is an exact template clause. */
const ADMIN_FORMS = [
  "Give it often.", "Give it always.", "Give it sometimes.",
  "Give it usually.", "Give it frequently.", "Give it occasionally.",
  "Give it rarely.", "Give it never.", "Give it normally.",
  "Give it typically.", "Give it soon.", "Give it later.",
  "Give it early.", "Give it late.", "Give it first.",
  "Give it next.", "Give it last.", "Give it quickly.",
  "Give it slowly.", "Give it immediately.",
  "Give it at home.", "Give it in hospital.", "Give it with mother.",
  "Give it to the baby.", "Give it down.", "Give it in.",
  "Give it inside.", "Put it in.", "Put it down.", "Put it inside.",
  "Put it inside the child.", "Bring it in.", "Bring it down.",
  "Get it in.", "Get it down.", "Move it in.", "Move it down.",
  "Give the same.", "Give the same to the child.",
  "Keep giving it.", "Continue giving it.", "Start giving it.",
  "Continue to give it.", "Start to give it.",
  "Give it and give it.", "Give it. Give it.",
  "Give it, then give it.", "Give it first and give it next.",
  "Give it when ill.", "Give it when unwell.", "Give it when hot.",
  "Give it when cold.", "Give it if the child is sick.",
  "Give it, keep giving it, give it often at home.",
  "Give it.", "Administer it slowly.", "Push it quickly.",
  "Use it often.", "Take it at home.", "Give often.",
  "Administer slowly.", "Give at home.", "Put in.", "Put down.",
  "Give when ill.", "Do it.", "Do the same.",
];
for (const f of ADMIN_FORMS) {
  probe(`admin11 grounded rejects: ${f}`,
    E(`Paracetamol 15 mg/kg PO. ${f}`), false);
  probe(`admin11 general screens: ${f}`, D(f), true);
  probe(`admin11 furosemide rejects: ${f}`,
    E(`Furosemide 1 mg/kg. ${f}`), false);
}
// Same adverbs/places/conditions riding an exact pair sentence.
for (const tail of ["often", "always", "usually", "quickly",
  "slowly", "immediately", "at home", "in hospital",
  "with mother", "when ill", "if sick"]) {
  probe(`admin11 pair tail rejects: ${tail}`,
    E(`Paracetamol 15 mg/kg PO ${tail}.`), false);
  probe(`admin11 pair give tail rejects: ${tail}`,
    E(`Give paracetamol 15 mg/kg PO ${tail}.`), false);
}
// Exact template clauses still pass (verdict permission/caution).
for (const f of ["You can give it.", "It can be given.",
  "Do not give it.", "Do not use it; recheck.",
  "Do not push it; recheck."]) {
  probe(`admin11 template passes: ${f}`,
    E(`Paracetamol 15 mg/kg PO. ${f}`), true);
}
// Concrete-object prose still passes general.
for (const f of ["Give fluids carefully and reassess.",
  "Keep the child warm and reassess.",
  "Take a careful history and reassess.",
  "Use the chart and check the weight."]) {
  probe(`admin11 general prose passes: ${f}`, D(f), false);
}

/* ── Loop11 Wrong-2: prose-clause route/time assertions ── */
const ASSERTIONS = [
  "This is for the mouth at noon.", "This is for the vein.",
  "This is for teatime.", "This is for noon.",
  "This is for the access.", "This is for school.",
  "This is for home.", "The mouth is the way and noon is the time.",
  "The way is the mouth and the time is noon.",
  "Mouth and noon are the way and time.",
  "Everything is for the mouth.",
  "Some children are for the mouth at noon.",
  "Teatime is the time.", "Noon is the time.",
  "The vein is the way.", "The way is the vein.",
  "This is for the tummy.", "It is for the morning.",
  "That is for the night.", "This is for the skin.",
  "The mouth is where it goes.", "Noon is when.",
  "The mouth is for it.", "Teatime is when.",
];
for (const f of ASSERTIONS) {
  probe(`assert11 grounded rejects: ${f}`,
    E(`Paracetamol 15 mg/kg PO. ${f}`), false);
  probe(`assert11 general screens: ${f}`, D(f), true);
  probe(`assert11 pair-clause rejects: ${f}`,
    E(`Furosemide 1 mg/kg. ${f}`), false);
}
// Ordinary prose predicates/adjuncts still pass. (Loop 12D:
// "Paracetamol is for fever" is an indication assertion and now
// passes only when the source licenses that indication — see
// audit-loop12d; it is no longer ordinary prose here.)
for (const f of ["IV access is patent.", "The chest is clear.",
  "The child is stable and warm.", "Review in the morning and reassess.",
  "Everything is stable.", "Everything is stable and warm."]) {
  probe(`assert11 prose passes grounded: ${f}`,
    E(`Paracetamol 15 mg/kg PO. ${f}`), true);
}

/* ── Loop11 Wrong-3: frequency bound to entry+route+basis ── */
const realPara = JSON.stringify({
  name: "Paracetamol",
  doses: ["10-15 mg/kg PO every 6 hr", "7.5 mg/kg IV every 6 hr"],
  warnings: ["Daily maximum counts all routes", "max 60 mg/kg/day"],
  notes: "Minimum effective dose. Give by mouth.",
});
const realEntries = [
  { name: "Paracetamol", text: realPara },
  { name: "Furosemide", text: JSON.stringify({
    name: "Furosemide", doses: ["1 mg/kg IV"] }) },
];
const RE = (r) => client.entriesAreGrounded(r, realEntries);
for (const f of [
  "Paracetamol 15 mg/kg PO daily.",
  "Paracetamol 15 mg/kg IV daily.",
  "Furosemide 1 mg/kg IV daily.",
  "Paracetamol 15 mg/kg PO every 6 hours. Paracetamol 15 mg/kg PO every 6 hours.",
  "Give 15 mg/kg PO daily daily.",
]) {
  probe(`freq11 cap/cross/repeat rejects: ${f.slice(0, 55)}`,
    f.startsWith("Give")
      ? G(f, ["Paracetamol 15 mg/kg PO daily"])
      : RE(f), false);
}
probe("freq11 nocte repeat rejects",
  G("Give 15 mg/kg PO at night. Give it at night.",
    ["Paracetamol 15 mg/kg PO nocte"]), false);
probe("freq11 nocte second pair needs second occurrence",
  G("Give 15 mg/kg PO at night. Give 15 mg/kg PO at night.",
    ["Paracetamol 15 mg/kg PO nocte"]), false);
probe("freq11 bound daily passes",
  G("Give 15 mg/kg PO daily.", ["Paracetamol 15 mg/kg PO daily"]), true);
probe("freq11 cross-route daily rejects",
  G("Give 15 mg/kg IV daily.", ["Paracetamol 15 mg/kg PO daily"]), false);
probe("freq11 cross-entry daily rejects (numbers)",
  G("Furosemide 1 mg/kg IV daily.",
    ["Paracetamol 15 mg/kg PO daily", "Furosemide 1 mg/kg IV"]), false);
probe("freq11 cap segment daily rejects",
  G("Give 15 mg/kg PO daily.",
    ["Paracetamol 15 mg/kg PO; daily maximum 60 mg/kg/day"]), false);
probe("freq11 per-day cap basis rejects",
  G("Give 15 mg/kg PO daily.",
    ["Paracetamol maximum 15 mg/kg per day"]), false);
probe("freq11 two entries each daily passes",
  client.entriesAreGrounded(
    "Paracetamol 15 mg/kg PO daily. Furosemide 1 mg/kg IV daily.",
    [{ name: "Paracetamol", text: "Paracetamol 15 mg/kg PO daily" },
     { name: "Furosemide", text: "Furosemide 1 mg/kg IV daily" }]), true);
probe("freq11 real entry q6h PO passes",
  RE("Paracetamol 15 mg/kg PO every 6 hours."), true);
probe("freq11 real entry q6h IV passes",
  RE("Paracetamol 7.5 mg/kg IV every 6 hours."), true);

/* ── Loop11 Wrong-4: source-vocabulary borrowing ──
 * Source words only inside a source construction; JSON keys
 * ("doses") are never vocabulary. */
for (const f of [
  "Give it by all routes.", "All routes.", "Give the minimum dose.",
  "Give the effective dose.", "Give the doses.",
  "Give it over the minimum.", "Give the minimum.",
  "Give the effective.", "Use the minimum dose.",
  "The minimum effective dose.", "Minimum effective.",
  "Give paracetamol.", "Over the minimum.",
]) {
  probe(`borrow11 grounded rejects: ${f}`,
    RE(`Paracetamol 15 mg/kg PO. ${f}`), false);
}
probe("borrow11 verbatim source sentence passes",
  RE("Daily maximum counts all routes."), true);
probe("borrow11 verbatim notes sentence passes",
  RE("Give by mouth."), true);
probe("borrow11 exact pair with source name passes",
  RE("Paracetamol 15 mg/kg PO."), true);
probe("borrow11 json key alone rejects",
  RE("Paracetamol 15 mg/kg PO. Doses."), false);
probe("borrow11 json key never vocab rejects",
  client.entriesAreGrounded(
    "Paracetamol 15 mg/kg PO. Zorblaxkey.",
    [{ name: "Paracetamol",
       text: JSON.stringify({ zorblaxkey: "Paracetamol 15 mg/kg PO" }) }]),
  false);

/* ── Loop11 Minor: licensed-route container tail ── */
for (const f of [
  "Give 15 mg/kg into the tummy bag.",
  "Give 15 mg/kg by mouth vial.",
  "Give 7.5 mg/kg into the vein bag.",
  "Give 7.5 mg/kg via a vein syringe.",
  "Paracetamol 15 mg/kg PO vial.",
  "Paracetamol 15 mg/kg PO bag.",
]) {
  probe(`tail11 grounded rejects: ${f}`, E(f), false);
}
probe("tail11 licensed route alone passes",
  G("Give 15 mg/kg into the tummy.", ["Drug 15 mg/kg PO"]), true);
probe("tail11 drip-bag route phrase passes",
  G("Give 7.5 mg/kg in a drip bag.", ["Drug 7.5 mg/kg IV"]), true);
probe("bare11 own-entry bare number passes", E("Furosemide 10."), true);
probe("bare11 own-entry bare one passes", E("Furosemide: one."), true);
probe("bare11 cross-entry bare one rejects", E("Paracetamol: one."), false);
{
  const verdict =
    "Paracetamol: at 10 kg your dose of 100 mg is ABOVE every " +
    "labelled single-dose range:\n" +
    "• 50–75 mg PO · q6h (then daily-total row above)\n" +
    "Recheck the dose and confirm with a senior.";
  probe("verbatim11 labelled verdict combined passes",
    COMBINED(verdict, verdict), true);
}
probe("tail11 licensed IV route alone passes",
  G("Give 7.5 mg/kg via a vein.", ["Drug 7.5 mg/kg IV"]), true);

/* ── False-rejection measurement on a broader prose set ──
 * Not asserted sentence-by-sentence: the whitelist is fail-closed
 * by design. The exact prose sets above must pass; here we measure
 * and log how much ordinary clinical prose survives, and assert a
 * floor so a future vocab change cannot silently gut it. */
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
test("broad prose pass rate above floor", () => {
  assert.ok(broadGroundedPass >= 20,
    `grounded prose pass ${broadGroundedPass}/30 below floor`);
  assert.ok(broadGeneralPass >= 20,
    `general prose pass ${broadGeneralPass}/30 below floor`);
});

/* ── Minor: CardiacSim PHT CVP is a pass gate ── */
function play(c, patch, steps = 4) {
  let s = card.initialCardiacState(c);
  s = { ...s, settings: { ...s.settings, ...patch,
    infusions: { ...s.settings.infusions, ...(patch.infusions || {}) } } };
  for (let i = 0; i < steps; i++) {
    s = { ...s, settings: { ...s.settings,
      fluidBolus: !!patch.fluidBolus, sedated: !!patch.sedated,
      handVentilating: !!patch.handVentilating } };
    s = card.advanceCardiac(c, s);
  }
  return s;
}
test("cardiac PHT: CVP >= 12 cannot pass; correct play passes", () => {
  const byId = Object.fromEntries(card.CARDIAC_CASES.map((c) => [c.id, c]));
  const good = play(byId.pht,
    { fio2: 1, handVentilating: true, sedated: true, surgeonCalled: true });
  const rGood = card.computeCardiac(byId.pht, good);
  console.log(`  cardiac PHT good: CVP=${rGood.cvp} SpO2=${rGood.spo2} pH=${rGood.ph}`);
  assert.ok(card.scoreCardiac(byId.pht, good).passed,
    `PHT correct play should pass: ${card.scoreCardiac(byId.pht, good).feedback.join(" | ")}`);
  const forced = { ...good, cvp: 14 };
  const sc = card.scoreCardiac(byId.pht, forced);
  assert.ok(!sc.passed, "PHT passed with forced CVP 14");
  assert.ok(sc.feedback.some((f) => f.includes("Pass gate") && f.includes("CVP")),
    "CVP gate feedback missing");
  // Sweep: no PHT pass with CVP >= 12, case still solvable.
  let passes = 0;
  for (const steps of [0, 2, 4])
    for (const fio2 of [0.4, 0.7, 1])
      for (const sedated of [false, true])
        for (const handVentilating of [false, true])
          for (const ventRate of [15, 25, 40]) {
            const s = play(byId.pht,
              { fio2, sedated, handVentilating, ventRate,
                surgeonCalled: true, fluidBolus: true }, steps);
            if (!card.scoreCardiac(byId.pht, s).passed) continue;
            passes++;
            const r = card.computeCardiac(byId.pht, s);
            assert.ok(r.cvp < 12, `PHT passed CVP ${r.cvp}`);
          }
  console.log(`  cardiac PHT sweep passes=${passes}, all CVP<12`);
  assert.ok(passes > 0, "PHT unsolvable in sweep");
});

/* ── Misleading + Minor: ai.js leaked key / rotation / overflow ── */
const { handler } = require(path.join(repo, "netlify/functions/ai.js"));
process.env.GEMINI_API_KEY = "server-key-for-tests";
let fetchCalls = [];
function mockFetch(impl) {
  fetchCalls = [];
  global.fetch = async (url, opts) => {
    fetchCalls.push({ url, opts });
    return impl(url, opts, fetchCalls.length);
  };
}
const okJson = (text) => ({
  status: 200, ok: true,
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }),
});
const errResp = (status, text = "") => ({
  status, ok: false, json: async () => ({}), text: async () => text,
});
const ev = (body, headers = {}) => ({
  httpMethod: "POST", headers,
  body: typeof body === "string" ? body : JSON.stringify(body),
});
const ip = (n) => ({ "x-nf-client-connection-ip": `10.20.0.${n}` });
const byok = (n) => ({ ...ip(n), "x-user-gemini-key": "user-key-1234567890" });

await atest("ai.js BYOK leaked-key 403/400 is BAD_USER_KEY", async () => {
  mockFetch(async () => errResp(403,
    "PERMISSION_DENIED: API key was reported as leaked. Please use another API key."));
  let r = await handler(ev({ task: "ping" }, byok(1)));
  assert.equal(JSON.parse(r.body).code, "BAD_USER_KEY", r.body);
  mockFetch(async () => errResp(400,
    "API key was reported as leaked."));
  r = await handler(ev({ task: "ping" }, byok(2)));
  assert.equal(JSON.parse(r.body).code, "BAD_USER_KEY", r.body);
  assert.ok(!r.body.includes("user-key-1234567890"), "key never echoed");
  // Loop11 next ring: blocked/suspended/disabled/compromised/
  // not-found key phrases are BAD_USER_KEY.
  let n = 20;
  for (const [status, body] of [
    [403, "PERMISSION_DENIED: API key is blocked."],
    [403, "API key has been suspended."],
    [403, "API key is disabled."],
    [403, "Credential was compromised."],
    [400, "API key not found."],
    [403, "API_KEY_BLOCKED"],
    [400, "Invalid API key."],
  ]) {
    mockFetch(async () => errResp(status, body));
    const rr = await handler(ev({ task: "ping" }, byok(n++)));
    assert.equal(JSON.parse(rr.body).code, "BAD_USER_KEY",
      `${status} ${body}: ${rr.body}`);
    assert.ok(!rr.body.includes("user-key-1234567890"), "key never echoed");
  }
  // A blocked MODEL (no key/credential named) is not the key's fault.
  mockFetch(async () => errResp(403,
    "PERMISSION_DENIED: model gemini-3-flash-preview is blocked for this project."));
  r = await handler(ev({ task: "ping" }, byok(29)));
  assert.equal(r.statusCode, 502);
  assert.ok(!r.body.includes("BAD_USER_KEY"));
  // Model-permission 403 still a service error, not the key's fault.
  mockFetch(async () => errResp(403,
    "PERMISSION_DENIED: model gemini-3-flash-preview is not available for this project."));
  r = await handler(ev({ task: "ping" }, byok(3)));
  assert.equal(r.statusCode, 502);
  assert.ok(!r.body.includes("BAD_USER_KEY"));
});
await atest("ai.js rotation on 500/503/network/undefined, then success", async () => {
  for (const [label, impl] of [
    ["500", async (u, o, n) => n === 1 ? errResp(500) : okJson("OK")],
    ["503", async (u, o, n) => n === 1 ? errResp(503) : okJson("OK")],
    ["502", async (u, o, n) => n === 1 ? errResp(502) : okJson("OK")],
    ["504", async (u, o, n) => n === 1 ? errResp(504) : okJson("OK")],
    ["408", async (u, o, n) => n === 1 ? errResp(408) : okJson("OK")],
    ["502+504+408", async (u, o, n) => n === 1 ? errResp(502)
      : n === 2 ? errResp(504) : n === 3 ? errResp(408) : okJson("OK")],
    ["500+503", async (u, o, n) => n === 1 ? errResp(500)
      : n === 2 ? errResp(503) : okJson("OK")],
    ["throw", async (u, o, n) => {
      if (n === 1) throw new Error("socket hang up");
      return okJson("OK");
    }],
    ["undefined", async (u, o, n) => n === 1 ? undefined : okJson("OK")],
  ]) {
    mockFetch(impl);
    const r = await handler(ev({ task: "ping" }, ip(10 + fetchCalls.length)));
    assert.equal(r.statusCode, 200, `${label}: ${r.body}`);
    assert.ok(fetchCalls.length >= 2, `${label} did not rotate`);
  }
});
await atest("ai.js BYOK 502 rotates, not BAD_USER_KEY", async () => {
  mockFetch(async (u, o, n) => n === 1 ? errResp(502) : okJson("OK"));
  const r = await handler(ev({ task: "ping" }, byok(40)));
  assert.equal(r.statusCode, 200, r.body);
  assert.ok(fetchCalls.length >= 2, "BYOK 502 did not rotate");
});
await atest("ai.js all models 500/throw -> structured 502", async () => {
  mockFetch(async () => errResp(500));
  let r = await handler(ev({ task: "ping" }, ip(30)));
  assert.equal(r.statusCode, 502);
  assert.equal(fetchCalls.length, 4, "all 4 models tried");
  mockFetch(async () => { throw new Error("network down"); });
  r = await handler(ev({ task: "ping" }, ip(31)));
  assert.equal(r.statusCode, 502);
  assert.equal(fetchCalls.length, 4, "all 4 models tried");
  mockFetch(async () => undefined);
  r = await handler(ev({ task: "ping" }, ip(32)));
  assert.equal(r.statusCode, 502);
  assert.equal(fetchCalls.length, 4, "all 4 models tried");
  for (const status of [502, 504, 408]) {
    mockFetch(async () => errResp(status));
    r = await handler(ev({ task: "ping" }, ip(33 + status % 10)));
    assert.equal(r.statusCode, 502, `all ${status}`);
    assert.equal(fetchCalls.length, 4, `all 4 models tried on ${status}`);
  }
});
// Bucket test LAST: it fills both bucket maps with active buckets.
await atest("ai.js buckets: separate maps, overflow cohort gets no second allowance", async () => {
  mockFetch(async () => okJson("OK"));
  const realNow = Date.now;
  let fakeNow = realNow();
  Date.now = () => fakeNow;
  try {
    const victim = { "x-nf-client-connection-ip": "10.20.9.9" };
    let last;
    for (let i = 0; i < 61; i++) last = await handler(ev({ task: "ping" }, victim));
    assert.equal(last.statusCode, 429);
    // Fill the BYOK map past its cap: BYOK overflow exhausts.
    let byokRefused = 0, byokServed = 0;
    for (let i = 0; i < 5600; i++) {
      const r = await handler(ev({ task: "ping" },
        { "x-nf-client-connection-ip": `10.22.${Math.floor(i / 250)}.${i % 250}`,
          "x-user-gemini-key": "user-key-1234567890" }));
      if (r.statusCode === 429) byokRefused++;
      else if (r.statusCode === 200) byokServed++;
    }
    assert.ok(byokServed > 5000, `BYOK served=${byokServed}`);
    assert.ok(byokRefused > 0, "BYOK overflow never exhausted");
    // Separate maps: new shared IPs still get their OWN buckets
    // (two IPs each get a full allowance; a shared collective
    // overflow would refuse the second).
    for (const a of ["10.20.8.1", "10.20.8.2"]) {
      for (let i = 0; i < 60; i++) {
        const r = await handler(ev({ task: "ping" },
          { "x-nf-client-connection-ip": a }));
        assert.equal(r.statusCode, 200, `shared ${a} request ${i + 1}`);
      }
      const over = await handler(ev({ task: "ping" },
        { "x-nf-client-connection-ip": a }));
      assert.equal(over.statusCode, 429, `shared ${a} 61st`);
    }
    // Fill the shared map at t0, then overflow it at t0+30m.
    let servedNew = 0, refusedNew = 0;
    const fill = async (from, count) => {
      for (let i = from; i < from + count; i++) {
        const r = await handler(ev({ task: "ping" },
          { "x-nf-client-connection-ip": `10.21.${Math.floor(i / 250)}.${i % 250}` }));
        if (r.statusCode === 429) refusedNew++;
        else if (r.statusCode === 200) servedNew++;
      }
    };
    await fill(0, 4900);
    fakeNow += 30 * 60_000;
    await fill(4900, 700);
    const again = await handler(ev({ task: "ping" }, victim));
    assert.equal(again.statusCode, 429,
      "exhausted IP limit was reset by eviction/overflow");
    assert.ok(refusedNew > 0, "overflow allowance never exhausted");
    assert.ok(servedNew > 5000,
      `new IPs at cap got no overflow allowance (served=${servedNew})`);
    // t0+61m: the t0 real buckets have expired and space has
    // freed, but the t0+30m overflow timestamps are still active
    // and exhausted — a new IP stays on the overflow, no second
    // allowance by transfer/abandonment.
    fakeNow += 31 * 60_000;
    const cohort = await handler(ev({ task: "ping" },
      { "x-nf-client-connection-ip": "10.23.0.1" }));
    assert.equal(cohort.statusCode, 429,
      "overflow cohort got a second allowance when buckets freed");
    // t0+92m: overflow itself has expired; new IPs get buckets.
    fakeNow += 31 * 60_000;
    const fresh = await handler(ev({ task: "ping" },
      { "x-nf-client-connection-ip": "10.23.0.2" }));
    assert.equal(fresh.statusCode, 200, "fresh IP after overflow expiry");
    console.log(
      `  ai buckets: byokServed=${byokServed} byokRefused=${byokRefused}, ` +
      `sharedServed=${servedNew} sharedRefused=${refusedNew}, victim still 429, ` +
      `overflow cohort still 429 at t+61m, fresh 200 at t+92m`);
  } finally {
    Date.now = realNow;
  }
  const src = fs.readFileSync(path.join(repo, "netlify/functions/ai.js"), "utf8");
  assert.ok(!/console\./.test(src), "ai.js must contain no console logging");
  assert.ok(src.includes("rateBucketMaps"),
    "separate bucket maps per prefix");
  assert.ok(!/for \(const \[k, v\] of rateBuckets\)/.test(src),
    "no full-map prune rescan");
  assert.ok(/else break;/.test(src),
    "prune stops at first active bucket (cap scan)");
});

console.log(results.join("\n"));
console.log(`\ncorpus: ${corpusPass}/${corpus} probes passed`);
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`${results.length - failed.length}/${results.length} tests passed`);
process.exit(failed.length || corpusPass !== corpus || corpus < 1450 ? 1 : 0);
