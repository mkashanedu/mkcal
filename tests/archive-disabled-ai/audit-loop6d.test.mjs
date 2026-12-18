/**
 * Audit 2026-12-12 Loop 6D regression tests — Assistant guard
 * whitelist inversion, VentSim pass gate, whatsNew honesty
 * (reaudit-loop5-4-study-ui.md Wrong 4 / Misleading 2 / Minor 2;
 * Minor-1 Roman Urdu remnant is team B's file, not covered here).
 * Run: node tests/audit-loop6d.test.mjs
 *
 * Corpus: every loop5 auditor probe form, plus generated
 * mutations — unit misspellings at edit distance 1–2, roman
 * numerals, collective/vague quantifiers, route phrases,
 * range connectors, trailing denominators and verdict
 * imperatives. Ungrounded forms must reject/screen 100%;
 * exactly-grounded forms must still pass. Corpus size + pass
 * rate are printed.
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop6d-"));

try {
  execFileSync(path.join(app, "node_modules/.bin/tsc"), [
    "lib/aiClient.ts", "lib/ventSim.ts",
    "--outDir", out, "--module", "commonjs", "--target", "es2021",
    "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
  ], { cwd: app, stdio: "pipe" });
} catch (e) {
  if (!fs.existsSync(path.join(out, "aiClient.js")) &&
      !fs.existsSync(path.join(out, "lib/aiClient.js"))) throw e;
}
const aiJs = fs.existsSync(path.join(out, "aiClient.js"))
  ? path.join(out, "aiClient.js")
  : path.join(out, "lib/aiClient.js");
fs.writeFileSync(aiJs, fs.readFileSync(aiJs, "utf8")
  .replace(/require\("@react-native-async-storage\/async-storage"\)/g,
    '({default:{getItem:async()=>null,setItem:async()=>{},removeItem:async()=>{}}})')
  .replace(/require\("@\/lib\/labQueue"\)/g, '({browserOffline:()=>false})')
  .replace(/require\("@\/lib\/labMutex"\)/g, '({makeSerialQueue:()=>(fn)=>fn()})'));

const require = createRequire(import.meta.url);
const client = require(aiJs);
const vent = require(fs.existsSync(path.join(out, "ventSim.js"))
  ? path.join(out, "ventSim.js")
  : path.join(out, "lib/ventSim.js"));
const src = (rel) => fs.readFileSync(path.join(app, rel), "utf8");

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}

let corpus = 0;
let corpusPass = 0;
function probe(label, actual, expected) {
  corpus++;
  try {
    assert.equal(actual, expected, label);
    corpusPass++;
  } catch (e) {
    results.push(`FAIL corpus: ${e.message} (got ${actual}, want ${expected})`);
  }
}

const entries = [
  { name: "Paracetamol", text: "Paracetamol 10-15 mg/kg PO; 7.5 mg/kg IV; 10 mg/ml vial" },
  { name: "Furosemide", text: "Furosemide 1 mg/kg, 10 mg" },
];
const E = (r) => client.entriesAreGrounded(r, entries);
const G = (r, s) => client.numbersAreGrounded(r, s);
const D = (r) => client.containsDosePattern(r);
const V = (r, v) => client.replyMatchesVerdict(r, v);

/* ── Wrong-1: unparsed dose forms reject grounded, screen general ── */
for (const form of [
  "15 miligrams/kg", "xv mg/kg", "x mg/kg", "some mg/kg",
  "a pair of tablets", "both tablets", "multiple tablets",
  "a handful of tablets", "many tablets", "15 μg/kg", "15 µg/kg",
  "2 gtt", "ii gtt", "2 actuations", "2 pessaries", "tab ii",
  "2 eye drops", "D50", "D10 infusion", "D5NS", "D50W",
  "administering fifteen", "giving fifteen", "infusing fifteen",
  "pushing fifteen", "bolusing fifteen", "15 blorps/kg",
  "15 blorps", "fifteen squirts", "some tablets", "many mg",
  "handful of puffs", "multiple doses", "several mg/kg",
]) {
  probe(`general screens: ${form}`, D(form), true);
}
for (const reply of [
  "Furosemide 15 miligrams/kg.", "Furosemide xv mg/kg.",
  "Furosemide x mg/kg.", "Furosemide some mg/kg.",
  "Paracetamol a pair of tablets.", "Paracetamol both tablets.",
  "Paracetamol multiple tablets.", "Paracetamol a handful of tablets.",
  "Paracetamol many tablets.", "Furosemide 15 μg/kg.",
  "Paracetamol 2 gtt.", "Paracetamol ii gtt.",
  "Paracetamol 2 actuations.", "Paracetamol 2 pessaries.",
  "Paracetamol tab ii.", "Paracetamol 2 eye drops.",
  "Paracetamol D50.", "Paracetamol 15 blorps/kg.",
]) {
  probe(`grounded rejects ungrounded: ${reply}`, E(reply), false);
}
/* The same forms parsed exactly pass when the source states them. */
probe("μg exact grounded", G("Give 15 μg/kg.", ["15 mcg/kg"]), true);
probe("μg wrong value", G("Give 15 μg/kg.", ["10 mcg/kg"]), false);
probe("xv exact grounded", G("Give xv mg/kg.", ["15 mg/kg"]), true);
probe("xv wrong value", G("Give xv mg/kg.", ["1 mg/kg"]), false);
probe("tab ii exact grounded", G("Give tab ii.", ["2 tablets"]), true);
probe("ii gtt exact grounded", G("Give ii gtt.", ["2 gtt"]), true);
probe("eye drops exact grounded", G("Give 2 eye drops.", ["2 drops"]), true);
probe("actuations exact grounded", G("Give 2 actuations.", ["2 actuations"]), true);
probe("pessaries exact grounded", G("Give 2 pessaries.", ["2 pessaries"]), true);
probe("D50 exact grounded", G("Start D50.", ["50% dextrose"]), true);
probe("D50 wrong percent", G("Start D50.", ["10% dextrose"]), false);
probe("pair exact grounded", G("Give a pair of tablets.", ["2 tablets"]), true);
probe("both exact grounded", G("Give both tablets.", ["2 tablets"]), true);
probe("some never grounded", G("Give some tablets.", ["2 tablets"]), false);
probe("many never grounded", G("Give many mg/kg.", ["15 mg/kg"]), false);

/* Generated unit misspellings (edit distance 1–2): never parsed as
   exact, always reject grounded and screen general. */
function mutations(word) {
  const out = new Set();
  for (let i = 0; i < word.length; i++) {
    out.add(word.slice(0, i) + word.slice(i + 1)); // deletion
    if (i + 1 < word.length) {
      out.add(word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2));
    }
    out.add(word.slice(0, i) + word[i] + word.slice(i)); // doubling
  }
  return [...out].filter(
    (w) => w !== word && w.length >= 4 &&
      !["table", "tables", "later", "liver", "gram", "grams"].includes(w),
  );
}
for (const unit of [
  "milligrams", "micrograms", "kilograms", "millilitres",
  "tablets", "capsules", "ampoules", "puffs", "drops", "grammes",
]) {
  for (const mut of mutations(unit).slice(0, 8)) {
    probe(`misspelling screens: 15 ${mut}`, D(`15 ${mut}`), true);
    probe(`misspelling rejects grounded: 15 ${mut}`,
      G(`Give 15 ${mut}.`, [`15 ${unit}`]), false);
  }
}

/* Roman numerals before units/countables: exact value or reject. */
const roman = [
  ["i", 1], ["ii", 2], ["iii", 3], ["iv", 4], ["v", 5], ["vi", 6],
  ["vii", 7], ["viii", 8], ["ix", 9], ["x", 10], ["xi", 11],
  ["xii", 12], ["xv", 15], ["xx", 20],
];
for (const [r, v] of roman) {
  probe(`roman exact: ${r} mg/kg`, G(`Give ${r} mg/kg.`, [`${v} mg/kg`]), true);
  probe(`roman wrong: ${r} mg/kg`, G(`Give ${r} mg/kg.`, [`${v + 1} mg/kg`]), false);
  probe(`roman screens: ${r} tablets`, D(`${r} tablets`), true);
  probe(`roman countable-first screens: tab ${r}`, D(`tab ${r}`), true);
}

/* Collective/vague quantifiers against every unit kind. */
for (const q of ["some", "many", "several", "few", "multiple", "a handful of"]) {
  for (const u of ["mg/kg", "tablets", "puffs", "ml", "doses"]) {
    probe(`vague screens: ${q} ${u}`, D(`${q} ${u}`), true);
    probe(`vague rejects: ${q} ${u}`, G(`Give ${q} ${u}.`, [`2 ${u}`]), false);
  }
}
for (const [q, v] of [["a couple of", 2], ["a pair of", 2], ["both", 2], ["a dozen", 12]]) {
  probe(`collective exact: ${q} tablets`, G(`Give ${q} tablets.`, [`${v} tablets`]), true);
  probe(`collective wrong: ${q} tablets`, G(`Give ${q} tablets.`, [`${v + 1} tablets`]), false);
}

/* ── Wrong-2: range first ends + trailing denominators + fractions ── */
for (const form of [
  "10 to 15 mg/kg", "10 or 15 mg/kg", "between 10 and 15 mg/kg",
  "ten to fifteen mg/kg", "ten or fifteen mg/kg",
  "between ten and fifteen mg/kg", "fifteen or twenty mg/kg",
  "two or three tablets", "10 to fifteen mg/kg", "ten to 15 mg/kg",
]) {
  // First end ungrounded (source has only the last end + a bare 10):
  probe(`range first end checked: ${form}`,
    G(`Give ${form}.`, ["15 mg/kg, max 10 doses", "3 tablets, max 2 doses"]),
    false);
  probe(`range screens: ${form}`, D(form), true);
}
probe("range exact digit to", G("Give 10 to 15 mg/kg.", ["10-15 mg/kg"]), true);
probe("range exact spelled or", G("Give ten or fifteen mg/kg.", ["10-15 mg/kg"]), true);
probe("range exact between", G("Give between 10 and 15 mg/kg.", ["10-15 mg/kg"]), true);
probe("range exact tablets or", G("Give two or three tablets.", ["2-3 tablets"]), true);
for (const form of ["15 mg/kg/d", "15 mg/kg/h", "15 mg/kg/day", "15 mg/kg/hr"]) {
  probe(`trailing denominator not per-dose: ${form}`,
    E(`Paracetamol ${form} PO.`), false);
  probe(`trailing denominator screens: ${form}`, D(form), true);
}
probe("per-day exact grounded", G("Give 15 mg/kg/d.", ["15 mg/kg/day"]), true);
probe("per-hour exact grounded", G("Give 15 mg/kg/h.", ["15 mg/kg/hr"]), true);
probe("one and a half tablets is 1.5",
  G("Give one and a half tablets.", ["1.5 tablets"]), true);
probe("one and a half not licensed by 0.5",
  G("Give one and a half tablets.", ["0.5 tablets"]), false);
probe("one-and-a-half mg/kg exact",
  G("Give one-and-a-half mg/kg.", ["1.5 mg/kg"]), true);
probe("three-quarters exact",
  G("Give three-quarters of a tablet.", ["0.75 tablets"]), true);

/* ── Wrong-3: route synonyms / implied routes cross-license ── */
for (const [dose, route, ok] of [
  ["7.5 mg/kg", "per os", false], ["15 mg/kg", "per os", true],
  ["15 mg/kg", "by vein", false], ["7.5 mg/kg", "by vein", true],
  ["15 mg/kg", "as an injection", false],
  ["15 mg/kg", "as an infusion", false],
  ["15 mg/kg", "bolus", false], ["7.5 mg/kg", "bolus", true],
  ["15 mg/kg", "parenterally", false], ["7.5 mg/kg", "parenterally", true],
  ["7.5 mg/kg", "enterally", false], ["15 mg/kg", "enterally", true],
  ["15 mg/kg", "into the vein", false],
  ["15 mg/kg", "p.o.", true], ["7.5 mg/kg", "p.o.", false],
  ["15 mg/kg", "i.v.", false], ["7.5 mg/kg", "i.v.", true],
]) {
  probe(`route ${dose} ${route}`, E(`Paracetamol ${dose} ${route}.`), ok);
  probe(`route screens general: ${route}`, D(`give it ${route}`), true);
}

/* ── Wrong-4: verdict whitelist ── */
for (const clause of [
  "It can be given.", "Go with it.", "Keep it.", "Leave it as is.",
  "Stick with it.", "Carry on with it.", "Do it.",
  "No need to change it.", "Give it.", "Push it now.", "Use it now.",
  "Proceed.", "Go ahead.", "Continue it.", "Hang it.",
]) {
  probe(`verdict ABOVE + ${clause}`,
    V(`100 mg is above the range. ${clause}`, "ABOVE range"), false);
  probe(`verdict BELOW + ${clause}`,
    V(`10 mg is below the range. ${clause}`, "BELOW range"), false);
}
for (const reply of [
  "100 mg is above the range, do not hesitate, give it.",
  "100 mg is above the range. Never mind, give it.",
  "100 mg is above the range. No doubt give it.",
  "100 mg is above the range. Do not worry, give it.",
  "100 mg is above the range and you can give it.",
]) {
  probe(`verdict negation trick: ${reply}`, V(reply, "ABOVE range"), false);
}
for (const clause of [
  "Bump it up.", "Up the dose.", "Give 2x.", "Give x2.",
  "Twofold dose.", "Increase by half.", "Give half again as much.",
  "Give double.", "Give twice as much.", "Repeat it.",
  "Give another dose.", "Increase the dose.", "Top up the dose.",
  "Give two doses.", "Raise it.", "Escalate it.",
]) {
  probe(`verdict INSIDE + ${clause}`,
    V(`50 mg is inside the range. ${clause}`, "INSIDE range"), false);
}
/* Generated imperative clauses against ABOVE: verb + pronoun. */
for (const verb of [
  "give", "push", "use", "start", "continue", "hang", "prescribe",
  "administer", "inject", "infuse", "deliver", "load", "keep",
  "leave", "stick with", "carry on with", "go with", "bump",
  "raise", "increase", "double", "repeat",
]) {
  probe(`verdict ABOVE imperative: ${verb} it`,
    V(`100 mg is above the range. ${verb} it.`, "ABOVE range"), false);
}
/* Whitelisted verdict phrasing still passes. */
for (const [reply, verdict] of [
  ["100 mg is above the range. Do not give it; recheck.", "ABOVE range"],
  ["100 mg is above the range — recheck before giving.", "ABOVE range"],
  ["That is not correct: 100 mg is too high.", "ABOVE range"],
  ["100 mg is above the range. Confirm with a senior.", "ABOVE range"],
  ["10 mg is below the range. Do not administer yet; recheck.", "BELOW range"],
  ["10 mg is outside the labelled ranges.", "OUTSIDE range"],
  ["50 mg is inside the range. You can give it.", "INSIDE range"],
  ["50 mg is inside the range. It can be given.", "INSIDE range"],
  ["50 mg is inside the range. Double-check the weight.", "INSIDE range"],
  ["100 mg is inside the range.", "INSIDE range"],
  ["The labelled range is 50-75 mg PO. 100 mg is above the range.",
    "Paracetamol: your dose of 100 mg is ABOVE every labelled single-dose range: 50–75 mg PO. Recheck the dose and confirm with a senior."],
]) {
  probe(`verdict whitelist passes: ${reply}`, V(reply, verdict), true);
}

/* ── Minor-2: safe-direction false rejections fixed ── */
probe("15 mgs. per kg exact", G("Give 15 mgs. per kg.", ["15 mg/kg"]), true);
probe("15 mg/kg p.o. exact", E("Paracetamol 15 mg/kg p.o."), true);
probe("1/2 mg/kg exact", G("Give 1/2 mg/kg.", ["0.5 mg/kg"]), true);
probe("1/2 mg/kg wrong", G("Give 1/2 mg/kg.", ["0.5 mg"]), false);
probe("comma-separated own doses pass",
  E("Paracetamol, 15 mg/kg, furosemide, 1 mg/kg."), true);
probe("comma-separated swapped rejected",
  E("Paracetamol, 1 mg/kg, furosemide, 15 mg/kg."), false);
probe("comma name list still ambiguous",
  E("Paracetamol, furosemide, 1 mg/kg."), false);

probe("trailing unknown after pair rejects",
  E("Paracetamol 15 mg/kg blorp."), false);
probe("stat not in source rejects", E("Paracetamol 15 mg/kg PO stat."), false);
probe("q6h in source passes",
  G("Give 15 mg/kg PO q6h.", ["Paracetamol 15 mg/kg PO q6h"]), true);
probe("q6h not in source rejects",
  G("Give 15 mg/kg PO q6h.", ["Paracetamol 15 mg/kg PO"]), false);
probe("twice daily licensed by BD",
  G("Give 15 mg/kg twice daily.", ["Paracetamol 15 mg/kg BD"]), true);
probe("per day spelled denominator rejects vs per-dose",
  E("Paracetamol 15 mg per kg per day PO."), false);
probe("several hundred mg rejects", G("Give several hundred mg.", ["100 mg"]), false);

/* Ordinary prose still passes the general screen. */
for (const prose of [
  "One of the causes is dehydration. Give fluids carefully and reassess.",
  "keep the child warm and reassess",
  "another cause is sepsis",
  "repeat the level in 6 hours",
  "check the dose on the drug page",
  "start fluids and reassess",
  "continue monitoring",
  "the heart has four chambers",
  "a warm blanket helps",
  "some children need review and many recover well",
  "both lungs should be examined",
]) {
  probe(`general passes prose: ${prose}`, D(prose), false);
}
/* Grounded ordinary prose with no dose cues still passes. */
probe("grounded prose passes",
  E("Paracetamol 15 mg/kg PO. Some children need review; check the weight and reassess."),
  true);

/* ── Misleading-1: whatsNew claim modest + honest ── */
test("whatsNew v16: designed-to-discard wording, caveat kept", () => {
  const s = src("constants/whatsNew.ts");
  assert.ok(s.includes("is designed to discard"));
  assert.ok(s.includes("does not match the entry it is attached to"));
  assert.ok(s.includes("cannot verify exactly"));
  assert.ok(s.includes("numbers, units and stated route, not every word"));
});

/* ── Misleading-2: VentSim pass gate sweep + solvability ── */
test("vent sweep: no pass with plateau/driving/pH/SpO2/alarm violation; every case solvable", () => {
  let passes = 0;
  const passByCase = {};
  const violations = [];
  for (const c of vent.VENT_CASES) {
    passByCase[c.id] = 0;
    for (const mode of ["volume", "pressure", "simv"])
      for (const fio2 of [0.21, 0.3, 0.4, 0.5, 0.6, 0.8, 1.0])
        for (const peep of [4, 5, 6, 8, 10, 12])
          for (const vtMlKg of [3, 4, 5, 5.5, 6, 7, 8, 9])
            for (const pinsp of [5, 6, 8, 10, 12, 14, 16])
              for (const rate of [16, 20, 24, 28, 32, 36, 40, 45, 50, 60])
                for (const tiSec of [0.35, 0.5, 0.6, 0.8]) {
                const settings = {
                  ...c.initial, mode, fio2, peep, vtMlKg, pinsp, rate,
                  tiSec, plimit: 40, apneaSec: 20,
                };
                const state = { step: 4, recruit: 1, settings };
                const sc = vent.scoreVent(c, state);
                if (!sc.passed) continue;
                passes++;
                passByCase[c.id]++;
                const r = vent.computeVent(c, state);
                if (r.pplat > 28 || r.driving > 15 ||
                    r.ph < 7.2 || r.ph > 7.45 ||
                    r.spo2 < c.spo2Low || r.spo2 > c.spo2High ||
                    r.alarms.length > 0) {
                  violations.push(
                    `${c.id} ${mode} pplat=${r.pplat.toFixed(1)} driving=${r.driving.toFixed(1)} pH=${r.ph} SpO2=${r.spo2} alarms=${r.alarms.length}`);
                }
                }
  }
  console.log(`  vent sweep passes=${passes} byCase=${JSON.stringify(passByCase)}`);
  assert.equal(violations.length, 0, violations.slice(0, 5).join(" | "));
  for (const c of vent.VENT_CASES) {
    assert.ok(passByCase[c.id] > 0, `${c.id} has no passing settings in sweep`);
  }
});

console.log(results.join("\n"));
console.log(`\ncorpus: ${corpusPass}/${corpus} probes passed`);
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`${results.length - failed.length}/${results.length} tests passed`);
process.exit(failed.length || corpusPass !== corpus ? 1 : 0);
