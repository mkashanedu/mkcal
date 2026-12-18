/**
 * Audit 2026-12-12 Loop 10D regression tests — vocabulary-whitelist
 * architecture (reaudit-loop9-4 Wrong 4 / Misleading 1 / Minor 4).
 * Grounded content words must come from source entries/verdict or
 * approved common/template vocabulary; any other content word
 * (route/frequency/collective/foreign synonym, known English or
 * not) rejects. General replies screen on any dose cue OR 2+
 * non-approved content words OR a verbless fragment carrying one.
 * Named loop9 forms must reject by that architecture, not by
 * enumeration — novel synonyms are probed alongside them.
 * Plus ai.js leaked-key 403, 500/503 + network rotation, overflow
 * bucket, verdict wildcard-dot, symbol-label verbatim, CardiacSim
 * PHT CVP gate. Run: node tests/audit-loop10d.test.mjs
 * Corpus >= 1250 probes. Exact grounded/prose/template must pass;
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop10d-"));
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
});
// Overflow test LAST: it fills the bucket map with active buckets.
await atest("ai.js overflow bucket: new IPs share allowance, victim stays limited", async () => {
  mockFetch(async () => okJson("OK"));
  const victim = { "x-nf-client-connection-ip": "10.20.9.9" };
  let last;
  for (let i = 0; i < 61; i++) last = await handler(ev({ task: "ping" }, victim));
  assert.equal(last.statusCode, 429);
  let refusedNew = 0, servedNew = 0;
  for (let i = 0; i < 5100; i++) {
    const r = await handler(ev({ task: "ping" },
      { "x-nf-client-connection-ip": `10.21.${Math.floor(i / 250)}.${i % 250}` }));
    if (r.statusCode === 429) refusedNew++;
    else if (r.statusCode === 200) servedNew++;
  }
  const again = await handler(ev({ task: "ping" }, victim));
  assert.equal(again.statusCode, 429,
    "exhausted IP limit was reset by eviction/overflow");
  assert.ok(refusedNew > 0, "overflow allowance never exhausted");
  assert.ok(servedNew > 5000,
    `new IPs at cap got no overflow allowance (served=${servedNew})`);
  console.log(`  ai overflow: servedNew=${servedNew} refusedNew=${refusedNew}/5100, victim still 429`);
  const src = fs.readFileSync(path.join(repo, "netlify/functions/ai.js"), "utf8");
  assert.ok(!/console\./.test(src), "ai.js must contain no console logging");
});

console.log(results.join("\n"));
console.log(`\ncorpus: ${corpusPass}/${corpus} probes passed`);
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`${results.length - failed.length}/${results.length} tests passed`);
process.exit(failed.length || corpusPass !== corpus || corpus < 1250 ? 1 : 0);
