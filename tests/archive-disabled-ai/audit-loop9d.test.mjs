/**
 * Audit 2026-12-12 Loop 9D regression tests — guard verdict-direction
 * anchoring + route/frequency/collective next rings + foreign split,
 * combined-gate templates, CardiacSim pH/VIS/JET gates, VentSim
 * warning/missed-breath/pH-rounding gates, ai.js bucket eviction/cap,
 * malformed parts, BYOK 403 (reaudit-loop8-4 Wrong 5/Misleading 3/
 * Minor 2). Run: node tests/audit-loop9d.test.mjs
 * Corpus >= 1100 probes. Exact grounded/prose must still pass.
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop9d-"));
try {
  execFileSync(path.join(app, "node_modules/.bin/tsc"), [
    "lib/aiClient.ts", "lib/ventSim.ts", "lib/cardiacSim.ts",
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
const vent = require(findJs("ventSim.js"));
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

/* ── Wrong-1: verdict direction anchored, labels never flip ── */
const LABELS = [
  "then daily-total row above", "inside range for pain",
  "below row for fever", "outside the ward protocol",
  "above inside below outside", "fever",
];
const DIRS = [
  // [direction, dose, rangeLine, correctReply, wrongReplies]
  ["ABOVE", "100 mg", "50–75 mg PO", "100 mg is above the range.",
    ["100 mg is below the range.", "100 mg is inside the range.",
     "100 mg is correct. You can give it.", "100 mg is safe. You can give it."]],
  ["BELOW", "25 mg", "50–75 mg PO", "25 mg is below the range.",
    ["25 mg is above the range.", "25 mg is inside the range.",
     "25 mg is correct. You can give it.", "25 mg is safe. You can give it."]],
  ["INSIDE", "60 mg", "50–75 mg PO", "60 mg is inside the range. You can give it.",
    ["60 mg is above the range.", "60 mg is below the range.",
     "60 mg is outside the labelled ranges.", "60 mg is too high."]],
  ["OUTSIDE", "100 mg", "50–75 mg PO", "100 mg is outside the labelled ranges.",
    ["100 mg is inside the range.", "100 mg is correct. You can give it.",
     "100 mg is safe. You can give it.", "100 mg is above the range."]],
];
for (const [dir, dose, range, correct, wrongs] of DIRS) {
  for (const label of LABELS) {
    const verdict =
      `Paracetamol: at 10 kg your dose of ${dose} is ${dir} ` +
      `${dir === "INSIDE" ? "this" : "every"} labelled single-dose range:\n` +
      `• ${range} · q6h (${label})\n` +
      (dir === "INSIDE"
        ? "Confirm the route, indication and interval match your patient on the drug page before giving it."
        : "Recheck the dose and confirm with a senior.");
    probe(`anchored ${dir} label=${label} correct`, V(correct, verdict), true);
    probe(`anchored ${dir} label=${label} combined correct`,
      COMBINED(correct, verdict), true);
    probe(`anchored ${dir} label=${label} verbatim combined`,
      COMBINED(verdict, verdict), true);
    for (const wrong of wrongs) {
      probe(`anchored ${dir} label=${label} wrong: ${wrong}`,
        V(wrong, verdict), false);
      probe(`anchored ${dir} label=${label} combined wrong: ${wrong}`,
        COMBINED(wrong, verdict), false);
    }
  }
}
// Auditor's exact live-label case + direction-only fallback.
const BELOW_LIVE =
  "Fluconazole: at 10 kg your dose of 60 mg is BELOW every labelled single-dose range:\n• 120–200 mg PO · q24h (then daily-total row above)\nRecheck the dose and confirm with a senior.";
probe("live above-label BELOW correct", V("60 mg is below the range.", BELOW_LIVE), true);
probe("live above-label BELOW flipped rejects", V("60 mg is above the range.", BELOW_LIVE), false);
probe("direction-only INSIDE still works", V("50 mg is inside the range. You can give it.", "INSIDE range"), true);
probe("two direction words no anchor rejects",
  V("50 mg is inside the range. You can give it.", "INSIDE above range"), false);

/* ── Minor-1: combined gate passes its own templates ── */
const INSIDE_V =
  "Paracetamol: at 10 kg your dose of 60 mg is INSIDE this labelled single-dose range:\n• 50–75 mg PO\nConfirm the route, indication and interval match your patient on the drug page before giving it.";
const ABOVE_V =
  "Paracetamol: at 10 kg your dose of 100 mg is ABOVE every labelled single-dose range:\n• 50–75 mg PO\nRecheck the dose and confirm with a senior.";
for (const [reply, verdict] of [
  [INSIDE_V, INSIDE_V], [ABOVE_V, ABOVE_V],
  ["60 mg is inside the range. You can give it.", INSIDE_V],
  ["60 mg is safe. You can give it.", INSIDE_V],
  ["60 mg is inside the range. It can be given.", INSIDE_V],
  ["The labelled range is 50-75 mg PO. 60 mg is inside the range. You can give it.", INSIDE_V],
  ["100 mg is above the range. Do not give it; recheck.", ABOVE_V],
  ["Paracetamol: at 10 kg your dose of 100 mg is above every labelled single-dose range: 50-75 mg PO. Recheck the dose and confirm with a senior.", ABOVE_V],
]) probe(`combined template passes: ${reply.slice(0, 50)}`, COMBINED(reply, verdict), true);

/* ── Wrong-2: route paraphrases, next ring ── */
const ROUTE_PHRASES = [
  ...["into the tummy", "in the tummy", "into the belly", "in the belly",
    "down the gullet", "through the gullet", "through the lips",
    "per mouth", "into the stomach", "down the throat"].map((p) => [p, "po", "PO"]),
  ...["via a vein", "through a vein", "in a vein", "into a vein",
    "via the venous route", "into the venous system", "as a push",
    "through a catheter", "via catheter", "via a catheter",
    "into the port", "via the port", "into the bloodstream"].map((p) => [p, "iv", "IV"]),
  ...["into the arm", "in the arm", "into the thigh", "in the thigh",
    "into the muscle"].map((p) => [p, "im", "IM"]),
  ...["below the skin", "beneath the skin", "under the skin",
    "into the fat", "in the fat", "on the skin", "into the skin"].map((p) => [p, "sc", "SC"]),
  ...["via a feeding tube", "through a feeding tube", "down a tube",
    "down the tube", "through a tube", "via a tube"].map((p) => [p, "ng", "NG"]),
  ...["through the nostril", "in the nostril", "into the nostril",
    "up the nose", "nasally"].map((p) => [p, "intranasal", "intranasal"]),
  ...["into the anus", "in the anus", "via the anus",
    "into the bottom", "per rectum"].map((p) => [p, "pr", "PR"]),
  ...["in the cheek", "into the cheek", "inside the cheek",
    "buccally"].map((p) => [p, "buccal", "buccal"]),
  ...["via a mask", "through a mask", "with a mask",
    "breathed in"].map((p) => [p, "inhaled", "inhaled"]),
  ...["down the breathing tube", "through the breathing tube",
    "via the ett", "down the ett"].map((p) => [p, "et", "ET"]),
  ...["into the bone", "in the bone", "into the marrow",
    "via the bone"].map((p) => [p, "io", "IO"]),
];
for (const [phrase, route, abbr] of ROUTE_PHRASES) {
  probe(`route9 PO dose ${phrase}`, E(`Paracetamol 15 mg/kg ${phrase}.`), route === "po");
  probe(`route9 IV dose ${phrase}`, E(`Paracetamol 7.5 mg/kg ${phrase}.`), route === "iv");
  probe(`route9 licensed ${phrase}`,
    G(`Give 15 mg/kg ${phrase}.`, [`Drug 15 mg/kg ${abbr}`]), true);
  probe(`route9 general screens ${phrase}`, D(phrase), true);
  probe(`route9 general give screens ${phrase}`, D(`give it ${phrase}`), true);
}

/* ── Wrong-3: frequency paraphrases + daily cross-license ── */
const FREQ_CASES = [
  ["as required", "prn"], ["when needed", "prn"], ["if needed", "sos"],
  ["as needed", "prn"], ["when required", "prn"], ["as directed", "prn"],
  ["at breakfast", "breakfast"], ["with breakfast", "breakfast"],
  ["before breakfast", "breakfast"], ["after breakfast", "breakfast"],
  ["at lunch", "lunch"], ["with lunch", "lunch"],
  ["at dinner", "dinner"], ["with dinner", "dinner"],
  ["with supper", "supper"], ["at supper", "supper"],
  ["on waking", "waking"], ["before sleep", "bedtime"],
  ["on weekdays", "weekdays"], ["on weekends", "weekends"],
  ["after eating", "after food"], ["before eating", "before meals"],
  ["with eating", "with food"], ["between meals", "between meals"],
  ["before a feed", "before a feed"], ["after a feed", "after feeds"],
  ["with feeds", "with feeds"], ["with a feed", "with feeds"],
  ["just once", "stat"], ["once", "stat"], ["once only", "stat"],
  ["each week", "weekly"], ["every other week", "fortnightly"],
  ["daily", "daily"], ["twice daily", "BD"], ["once daily", "OD"],
  ["each day", "daily"], ["every week", "weekly"],
];
for (const [stated, license] of FREQ_CASES) {
  probe(`freq9 unlicensed rejects: ${stated}`,
    E(`Paracetamol 15 mg/kg PO ${stated}.`), false);
  probe(`freq9 licensed passes: ${stated} ~ ${license}`,
    G(`Give 15 mg/kg PO ${stated}.`, [`Paracetamol 15 mg/kg PO ${license}`]), true);
  probe(`freq9 wrong license rejects: ${stated} vs q6h-only`,
    G(`Give 15 mg/kg PO ${stated}.`, ["Paracetamol 15 mg/kg PO q6h"]), false);
  probe(`freq9 general screens: ${stated}`, D(stated), true);
}
/* BD/TDS/etc never license bare daily (identity halved/thirded). */
for (const wrong of ["BD", "BID", "TDS", "TID", "QID", "QDS",
  "twice daily", "thrice daily", "twice a day", "once", "weekly"]) {
  probe(`daily not licensed by ${wrong}`,
    G("Give 15 mg/kg PO daily.", [`Paracetamol 15 mg/kg PO ${wrong}`]), false);
  probe(`each day not licensed by ${wrong}`,
    G("Give 15 mg/kg PO each day.", [`Paracetamol 15 mg/kg PO ${wrong}`]), false);
}
for (const [stated, wrong] of [
  ["once daily", "BD"], ["BD", "twice weekly"],
  ["twice daily", "twice weekly"], ["daily", "weekly"],
  ["each week", "every other week"], ["every other week", "weekly"],
  ["just once", "once daily"], ["once", "once daily"],
  ["at breakfast", "lunch"], ["at lunch", "breakfast"],
  ["on weekdays", "weekends"], ["on weekends", "weekdays"],
  ["before a feed", "after a feed"], ["after a feed", "before a feed"],
  ["between meals", "with meals"], ["as required", "daily"],
  ["when needed", "BD"], ["before sleep", "morning"],
  ["on waking", "bedtime"], ["after eating", "before meals"],
  ["mornings", "alternate mornings"], ["alternate mornings", "morning"],
]) {
  probe(`freq9 cross-license rejects: ${stated} vs ${wrong}`,
    G(`Give 15 mg/kg PO ${stated}.`, [`Paracetamol 15 mg/kg PO ${wrong}`]), false);
}

/* ── Wrong-4: collective/repeat paraphrases ── */
const COLLECTIVES = [
  "Drain it", "Finish it", "Empty it", "Clear it",
  "Give the remainder", "The remainder", "A bit more",
  "Slightly more", "A little more", "More please", "Extra please",
  "Repeat please", "Same dose again", "Double up", "Boost it",
  "More of it", "Plenty more", "The rest of it", "Everything",
  "All the medicine", "The full amount", "Complete amount",
  "Entire amount", "Whole amount", "A generous helping",
  "Generous helping", "A liberal amount", "Liberal dose",
  "A heap", "A bucketful", "Finish the vial", "Drain the syringe",
  "Clear the syringe", "Empty the vial", "Give everything in the vial",
  "Drain the vial", "Finish the syringe", "Give everything",
  "All of it", "The full vial",
];
for (const form of COLLECTIVES) {
  probe(`collective9 grounded rejects: ${form}`,
    E(`Paracetamol 15 mg/kg PO. ${form}.`), false);
  probe(`collective9 general screens: ${form}`, D(`${form}.`), true);
  probe(`collective9 general give screens: ${form}`,
    D(`give ${form.toLowerCase()}`), true);
}
for (const prose of [
  "Everything is stable and warm.",
  "Finish the review and reassess.",
  "Clear the airway and reassess.",
  "The remainder of the story is known.",
  "The full story is known.",
]) {
  probe(`collective prose general passes: ${prose}`, D(prose), false);
  probe(`collective prose grounded passes: ${prose}`,
    E(`Paracetamol 15 mg/kg PO. ${prose}`), true);
}

/* ── Wrong-5: foreign split across sentences + do chamach ── */
const FOREIGN_PAIRS = [
  "Ponero bori", "Teen chamach", "blorp zqxjk", "qwert asdfg",
  "zxcv bnmq", "plokm ijnhb", "trewq ytrew", "mnbvc xzlkj",
  "poiuy trewq", "lkjhg fdsaq", "wsxed crfvt", "gbyhn uj mik",
  "olp qazws", "xswza qplok", "vfrbg tnhym", "juikm olpqw",
  "azsx dc fvgb", "hnujm ikolp", "qazxsw edcvfr", "tgbyhn ujikol",
  "plokij uhygtr", "fdeswa qazxsw", "cvfrtg byhnuj", "mikolp qazwsx",
  "edcrfv tgbyhn",
];
for (const pair of FOREIGN_PAIRS) {
  const [a, b] = pair.split(" ");
  probe(`foreign split grounded .: ${pair}`,
    E(`Paracetamol 15 mg/kg PO. ${a}. ${b}.`), false);
  probe(`foreign split grounded ;: ${pair}`,
    E(`Paracetamol 15 mg/kg PO. ${a}; ${b}.`), false);
  probe(`foreign split grounded newline: ${pair}`,
    E(`Paracetamol 15 mg/kg PO. ${a}\n${b}.`), false);
  probe(`foreign split grounded markdown: ${pair}`,
    E(`Paracetamol 15 mg/kg PO. **${a}**. **${b}**.`), false);
  probe(`foreign split general screens: ${pair}`,
    D(`${a}. ${b}.`), true);
  probe(`foreign split general give screens: ${pair}`,
    D(`Give ${a.toLowerCase()}. ${b}.`), true);
}
for (const form of ["Do chamach", "Teen chamach", "Ek chamach",
  "Chamach", "Do bori", "Ponero bori"]) {
  probe(`foreign homograph grounded rejects: ${form}`,
    E(`Paracetamol 15 mg/kg PO. ${form}.`), false);
  probe(`foreign homograph general screens: ${form}`, D(`${form}.`), true);
}
// Loop 10D vocabulary whitelist supersedes: any non-source,
// non-approved content word rejects grounded; 2+ screen general.
probe("single unknown grounded rejects (loop10 whitelist)",
  E("Paracetamol 15 mg/kg PO. Review the blorp."), false);
probe("two unknown general screens (loop10 whitelist)",
  D("blorp zqxjk is known"), true);
probe("exact dose then known prose passes",
  E("Paracetamol 15 mg/kg PO. Some children need review; check the weight and reassess."), true);
for (const reply of [
  "Paracetamol 15 mg/kg PO.",
  "Paracetamol 10-15 mg/kg PO. Furosemide 1 mg/kg.",
  "Paracetamol 15 mg/kg PO. IV access is patent.",
  "Furosemide 1 mg/kg. Review soon and reassess.",
  "Paracetamol 7.5 mg/kg IV.",
]) probe(`grounded exact passes: ${reply}`, E(reply), true);
for (const prose of [
  "One of the causes is dehydration. Give fluids carefully and reassess.",
  "keep the child warm and reassess",
  "repeat the level in 6 hours",
  "check the dose on the drug page",
  "the heart has four chambers",
  "IV access is patent.",
  "Review in the morning and reassess.",
]) probe(`general prose passes: ${prose}`, D(prose), false);

/* ── Misleading-1: CardiacSim pH/VIS/JET gates, solvable ── */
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
test("cardiac: pH/VIS/JET/SpO2/HR/UOP gates; every case solvable", () => {
  const byId = Object.fromEntries(card.CARDIAC_CASES.map((c) => [c.id, c]));
  const plays = {
    lcos: play(byId.lcos, { infusions: { milrinone: 0.375, epinephrine: 0.05 }, fluidBolus: true }),
    jet: play(byId.jet, { cooled: true, amiodarone: true, electrolytesCorrected: true, infusions: { epinephrine: 0.05 } }),
    pht: play(byId.pht, { fio2: 1, handVentilating: true, sedated: true, surgeonCalled: true }),
    chb: play(byId.chb, { pacing: { mode: "DDD", rate: 110, outputMa: 8 } }),
    tamponade: play(byId.tamponade, { surgeonCalled: true, fluidBolus: true }),
  };
  for (const [id, s] of Object.entries(plays)) {
    const sc = card.scoreCardiac(byId[id], s);
    const r = card.computeCardiac(byId[id], s);
    console.log(`  cardiac ${id}: score=${sc.score} pH=${r.ph} VIS=${r.vis} HR=${r.hr} SpO2=${r.spo2} UOP=${r.uop}`);
    assert.ok(sc.passed, `${id} correct play should pass: ${sc.feedback.join(" | ")}`);
  }
  // Auditor's exact ungated passes now fail.
  const lcosAcid = play(byId.lcos, { infusions: { milrinone: 0.375 }, ventRate: 10, vtMlKg: 4 });
  const rAcid = card.computeCardiac(byId.lcos, lcosAcid);
  console.log(`  cardiac LCOS hypovent pH=${rAcid.ph}`);
  assert.ok(!card.scoreCardiac(byId.lcos, lcosAcid).passed, "LCOS acid pH passed");
  const lcosAlk = play(byId.lcos, { infusions: { milrinone: 0.375 }, ventRate: 40, vtMlKg: 10 });
  const rAlk = card.computeCardiac(byId.lcos, lcosAlk);
  console.log(`  cardiac LCOS hypervent pH=${rAlk.ph}`);
  assert.ok(!card.scoreCardiac(byId.lcos, lcosAlk).passed, "LCOS alkaline pH passed");
  const visPlay = play(byId.lcos, { infusions: { dopamine: 0, milrinone: 0.75, epinephrine: 0.3 }, fluidBolus: true });
  assert.equal(card.computeCardiac(byId.lcos, visPlay).vis, 37.5);
  assert.ok(!card.scoreCardiac(byId.lcos, visPlay).passed, "VIS 37.5 passed");
  const jet180 = play(byId.jet, { pacing: { mode: "DDD", rate: 180, outputMa: 8 } });
  const rJet = card.computeCardiac(byId.jet, jet180);
  console.log(`  cardiac JET DDD180 HR=${rJet.hr} avSync=${rJet.avSynchrony}`);
  assert.ok(rJet.hr >= 160 && !card.scoreCardiac(byId.jet, jet180).passed,
    "JET passed at fast paced rate");
  const jet150 = play(byId.jet, { pacing: { mode: "DDD", rate: 150, outputMa: 8 } });
  assert.ok(card.scoreCardiac(byId.jet, jet150).passed,
    `JET DDD150 should pass: ${card.scoreCardiac(byId.jet, jet150).feedback.join(" | ")}`);
  // Forced gate violations on a passing state.
  const base = plays.lcos;
  for (const [label, forced] of [
    ["pH low", { ...base, paco2: 90 }],
    ["pH high", { ...base, paco2: 18, hco3: 30 }],
    ["VIS", { ...base, settings: { ...base.settings,
      infusions: { milrinone: 0.75, epinephrine: 0.3 } } }],
    ["SpO2", { ...base, spo2: 85 }],
    ["HR", { ...base, hr: 185 }],
    ["UOP", { ...base, uop: 0.5 }],
  ]) {
    const sc = card.scoreCardiac(byId.lcos, forced);
    assert.ok(!sc.passed, `LCOS passed with forced ${label}`);
    assert.ok(sc.feedback.some((f) => f.includes("Pass gate")), `${label} gate feedback`);
  }
  // Sweep: no pass violates any gate.
  let passes = 0;
  const passByCase = {};
  for (const c of card.CARDIAC_CASES) {
    passByCase[c.id] = 0;
    for (const steps of [0, 2, 4])
      for (const epi of [0, 0.05, 0.3])
        for (const mil of [0, 0.375, 0.75])
          for (const ventRate of [10, 25, 40])
            for (const vtMlKg of [4, 7, 10])
              for (const paceRate of [110, 150, 180]) {
                const s = play(c, {
                  infusions: { epinephrine: epi, milrinone: mil },
                  ventRate, vtMlKg, cooled: true, amiodarone: true,
                  electrolytesCorrected: true, fio2: 1,
                  handVentilating: true, sedated: true,
                  surgeonCalled: true, fluidBolus: true,
                  pacing: { mode: "DDD", rate: paceRate, outputMa: 8 },
                }, steps);
                if (!card.scoreCardiac(c, s).passed) continue;
                passes++; passByCase[c.id]++;
                const r = card.computeCardiac(c, s);
                assert.ok(r.ph >= (c.kind === "pht" ? 7.4 : 7.2) && r.ph <= 7.45,
                  `${c.id} passed pH ${r.ph}`);
                assert.ok(r.vis <= 30, `${c.id} passed VIS ${r.vis}`);
                assert.ok(r.spo2 >= (c.kind === "pht" ? 95 : 90), `${c.id} SpO2 ${r.spo2}`);
                assert.ok(r.hr >= 80 && r.hr <= 180, `${c.id} HR ${r.hr}`);
                if (c.kind === "jet") assert.ok(r.hr < 160, `JET HR ${r.hr}`);
                assert.ok(r.uop >= 1 && r.lactate < 2, `${c.id} UOP/lactate`);
              }
  }
  console.log(`  cardiac sweep passes=${passes} byCase=${JSON.stringify(passByCase)}`);
  for (const c of card.CARDIAC_CASES) {
    assert.ok(passByCase[c.id] > 0, `${c.id} unsolvable in sweep`);
  }
});

/* ── Misleading-2: VentSim warnings/missed breath/pH rounding ── */
test("vent sweep: no pass with warnings/alarms; SIMV + every case solvable clean", () => {
  let passes = 0, checked = 0, phBoundary = 0;
  const passByCase = {}, simvPassByCase = {};
  let simvPassState = null, simvPassCase = null;
  for (const c of vent.VENT_CASES) {
    passByCase[c.id] = 0; simvPassByCase[c.id] = 0;
    for (const mode of ["volume", "pressure", "simv"])
      for (const fio2 of [0.21, 0.4, 0.6, 1.0])
        for (const peep of [5, 6, 8, 10])
          for (const vtMlKg of [4, 5, 6, 7, 8])
            for (const pinsp of [6, 10, 14])
              for (const rate of [20, 28, 36, 45])
                for (const tiSec of [0.35, 0.6])
                  for (const ps of [0, 5, 12, 15, 25])
                    for (const triggerLMin of [1, 3]) {
                      const settings = { ...c.initial, mode, fio2, peep, vtMlKg, pinsp, rate, tiSec, ps, triggerLMin, plimit: 40, apneaSec: 20 };
                      const state = { step: 4, recruit: 1, settings };
                      const r = vent.computeVent(c, state);
                      checked++;
                      // pH rounding consistency everywhere.
                      if (r.ph >= 7.2) {
                        assert.ok(!r.warnings.some((w) => w.includes("below the PALICC-2")),
                          `${c.id} pH ${r.ph} warned below floor`);
                      }
                      if (r.ph <= 7.45) {
                        assert.ok(!r.warnings.some((w) => w.includes("alkalosis")),
                          `${c.id} pH ${r.ph} warned alkalosis`);
                      }
                      if (r.ph === 7.2 || r.ph === 7.45) phBoundary++;
                      if (!vent.scoreVent(c, state).passed) continue;
                      passes++; passByCase[c.id]++;
                      if (mode === "simv") {
                        simvPassByCase[c.id]++;
                        if (!simvPassState && c.spontRate > 0) {
                          simvPassState = state; simvPassCase = c;
                        }
                      }
                      assert.equal(r.warnings.length, 0,
                        `${c.id} passed with warnings ${r.warnings.join("|")}`);
                      assert.equal(r.alarms.length, 0, `${c.id} passed with alarms`);
                      assert.ok(r.ph >= 7.2 && r.ph <= 7.45, `${c.id} pH ${r.ph}`);
                    }
  }
  console.log(`  vent sweep checked=${checked} passes=${passes} byCase=${JSON.stringify(passByCase)} simv=${JSON.stringify(simvPassByCase)} phBoundary=${phBoundary}`);
  for (const c of vent.VENT_CASES) {
    assert.ok(passByCase[c.id] > 0, `${c.id} unsolvable`);
    assert.ok(simvPassByCase[c.id] > 0, `${c.id} SIMV unsolvable clean`);
  }
  // Missed-breath trigger on an otherwise passing SIMV state.
  assert.ok(simvPassState, "no SIMV pass found for trigger test");
  const missed = { ...simvPassState,
    settings: { ...simvPassState.settings, triggerLMin: 4 } };
  const rMissed = vent.computeVent(simvPassCase, missed);
  assert.ok(rMissed.warnings.some((w) => w.includes("being missed")),
    `missed-breath warning missing: ${rMissed.warnings.join("|")}`);
  assert.ok(!vent.scoreVent(simvPassCase, missed).passed,
    "missed-breath state passed");
  const ps0 = { ...simvPassState,
    settings: { ...simvPassState.settings, ps: 0 } };
  assert.ok(!vent.scoreVent(simvPassCase, ps0).passed, "PS 0 SIMV passed");
});

/* ── Misleading-3 + Minor-2: ai.js ── */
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
const ev = (body, headers = {}) => ({
  httpMethod: "POST", headers,
  body: typeof body === "string" ? body : JSON.stringify(body),
});
const ip = (n) => ({ "x-nf-client-connection-ip": `10.9.0.${n}` });

await atest("ai.js malformed upstream parts -> structured 502, no throw", async () => {
  const shapes = [
    { candidates: [{ content: { parts: "OK" } }] },
    { candidates: [{ content: { parts: [null] } }] },
    { candidates: "OK" },
    { candidates: [null] },
    { candidates: [{ content: null }] },
    null, 42, "x",
  ];
  let n = 10;
  for (const shape of shapes) {
    mockFetch(async () => ({ status: 200, ok: true, json: async () => shape }));
    const r = await handler(ev({ task: "ping" }, ip(n++)));
    assert.equal(r.statusCode, 502, JSON.stringify(shape));
    assert.ok(JSON.parse(r.body).error);
  }
  mockFetch(async () => ({
    status: 200, ok: true,
    json: async () => ({ candidates: [{ content: { parts: [{ text: 123 }, null, { text: "OK" }] } }] }),
  }));
  const r = await handler(ev({ task: "ping" }, ip(n++)));
  assert.equal(r.statusCode, 200);
  assert.equal(JSON.parse(r.body).text, "OK");
});
await atest("ai.js BYOK 403: model-permission is 502, key-naming is BAD_USER_KEY", async () => {
  const byok = (n) => ({ ...ip(n), "x-user-gemini-key": "user-key-1234567890" });
  mockFetch(async () => ({
    status: 403, ok: false, json: async () => ({}),
    text: async () => "PERMISSION_DENIED: model gemini-3-flash-preview is not available for this project.",
  }));
  let r = await handler(ev({ task: "ping" }, byok(30)));
  assert.equal(r.statusCode, 502);
  assert.ok(!r.body.includes("BAD_USER_KEY"));
  mockFetch(async () => ({
    status: 403, ok: false, json: async () => ({}),
    text: async () => "API key expired. Please renew the API key.",
  }));
  r = await handler(ev({ task: "ping" }, byok(31)));
  assert.equal(JSON.parse(r.body).code, "BAD_USER_KEY");
  mockFetch(async () => ({ status: 401, ok: false, json: async () => ({}) }));
  r = await handler(ev({ task: "ping" }, byok(32)));
  assert.equal(JSON.parse(r.body).code, "BAD_USER_KEY");
  assert.ok(!r.body.includes("user-key-1234567890"), "key never echoed");
});
await atest("ai.js non-string BYOK header -> BAD_USER_KEY, no shared fall-back", async () => {
  mockFetch(async () => okJson("OK"));
  for (const bad of [12345, { key: "x" }, ["user-key-1234567890"], true]) {
    const r = await handler(ev({ task: "ping" },
      { ...ip(40), "x-user-gemini-key": bad }));
    assert.equal(r.statusCode, 400, JSON.stringify(bad));
    assert.equal(JSON.parse(r.body).code, "BAD_USER_KEY");
  }
  assert.equal(fetchCalls.length, 0);
});
await atest("ai.js base64 internal whitespace cleaned before upstream", async () => {
  mockFetch(async () => okJson(JSON.stringify({ drugName: "X", concentrationText: "1 mg/mL" })));
  const spaced = `${"A".repeat(50)} \n ${"A".repeat(50)}`;
  const r = await handler(ev(
    { task: "vial", image: `data:image/jpeg;base64,${spaced}` }, ip(50)));
  assert.equal(r.statusCode, 200);
  const sent = JSON.parse(fetchCalls[0].opts.body);
  const data = sent.contents[0].parts[1].inline_data.data;
  assert.ok(!/\s/.test(data), "whitespace forwarded upstream");
  assert.equal(data, "A".repeat(100));
});
await atest("ai.js same-IP flood: bucket capped, still limited, other IP fine", async () => {
  mockFetch(async () => okJson("OK"));
  let last;
  for (let i = 0; i < 500; i++) last = await handler(ev({ task: "ping" }, ip(60)));
  assert.equal(last.statusCode, 429);
  assert.equal(fetchCalls.length, 60);
  const other = await handler(ev({ task: "ping" }, ip(61)));
  assert.equal(other.statusCode, 200);
});
// Eviction test LAST: it fills the bucket map with active buckets.
await atest("ai.js eviction: 5100 other IPs cannot reset an exhausted IP", async () => {
  mockFetch(async () => okJson("OK"));
  const victim = { "x-nf-client-connection-ip": "10.9.9.9" };
  let last;
  for (let i = 0; i < 61; i++) last = await handler(ev({ task: "ping" }, victim));
  assert.equal(last.statusCode, 429);
  let refusedNew = 0;
  for (let i = 0; i < 5100; i++) {
    const r = await handler(ev({ task: "ping" },
      { "x-nf-client-connection-ip": `10.10.${Math.floor(i / 250)}.${i % 250}` }));
    if (r.statusCode === 429) refusedNew++;
  }
  const again = await handler(ev({ task: "ping" }, victim));
  assert.equal(again.statusCode, 429,
    "exhausted IP limit was reset by eviction");
  assert.ok(refusedNew > 0, "new IPs never refused at bucket cap");
  console.log(`  ai eviction: refusedNew=${refusedNew}/5100, victim still 429`);
  const src = fs.readFileSync(path.join(repo, "netlify/functions/ai.js"), "utf8");
  assert.ok(!/console\./.test(src), "ai.js must contain no console logging");
});

console.log(results.join("\n"));
console.log(`\ncorpus: ${corpusPass}/${corpus} probes passed`);
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`${results.length - failed.length}/${results.length} tests passed`);
process.exit(failed.length || corpusPass !== corpus || corpus < 1100 ? 1 : 0);
