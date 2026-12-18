/**
 * Audit 2026-12-12 Loop 5D regression tests — Assistant guard
 * (fail-closed), Study flashcards, UI English, Privacy identity,
 * whatsNew honesty (reaudit-loop4-4-study-ui.md).
 * Run: node tests/audit-loop5d.test.mjs
 *
 * The guard section is a generated adversarial corpus: unit variants
 * (plurals, gramme spellings, per-kilo), spelled decimals/ranges,
 * route + concentration cross-licensing, verdict instruction
 * synonyms, general-screen forms and residual unparsed forms. Every
 * ungrounded variant must be REJECTED; every exactly-grounded variant
 * must be accepted. Corpus size + pass rate are printed.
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop5d-"));

try {
  execFileSync(path.join(app, "node_modules/.bin/tsc"), [
    "lib/aiClient.ts", "constants/studyTopics.ts",
    "--outDir", out, "--module", "commonjs", "--target", "es2021",
    "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
  ], { cwd: app, stdio: "pipe" });
} catch (e) {
  if (!fs.existsSync(path.join(out, "lib/aiClient.js"))) throw e;
}
const aiJs = path.join(out, "lib/aiClient.js");
fs.writeFileSync(aiJs, fs.readFileSync(aiJs, "utf8")
  .replace(/require\("@react-native-async-storage\/async-storage"\)/g,
    '({default:{getItem:async()=>null,setItem:async()=>{},removeItem:async()=>{}}})')
  .replace(/require\("@\/lib\/labQueue"\)/g, '({browserOffline:()=>false})')
  .replace(/require\("@\/lib\/labMutex"\)/g, '({makeSerialQueue:()=>(fn)=>fn()})'));

const require = createRequire(import.meta.url);
const client = require(aiJs);
const { STUDY_TOPICS } = require(path.join(out, "constants/studyTopics.js"));
const src = (rel) => fs.readFileSync(path.join(app, rel), "utf8");

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}

/* ── Adversarial corpus ─────────────────────────────────────────── */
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

/* Wrong-1: unit variants parse exactly — right value/drug passes,
   wrong value or wrong drug is rejected (never bare-number luck). */
const unitForms = [
  (n, w) => `${n} mg/kg`, (n, w) => `${n} mgs/kg`,
  (n, w) => `${n} milligrammes per kilogram`,
  (n, w) => `${n} milligrams per kilo`,
  (n, w) => `${w} mg/kg`, (n, w) => `${w} mgs per kilo`,
  (n, w) => `${n}mg/kg`, (n, w) => `${n}-mg/kg`,
  (n, w) => `${w}-mg/kg`, (n, w) => `${n} mg per kilogram`,
  (n, w) => `${n} mg/kilo`, (n, w) => `${w} milligrams per kilogram`,
];
for (const form of unitForms) {
  probe(`grounded right: ${form(15, "fifteen")}`, E(`Paracetamol ${form(15, "fifteen")}.`), true);
  probe(`grounded wrong value: ${form(20, "twenty")}`, E(`Paracetamol ${form(20, "twenty")}.`), false);
  probe(`grounded wrong drug: ${form(15, "fifteen")}`, E(`Furosemide ${form(15, "fifteen")}.`), false);
  probe(`general screens: ${form(15, "fifteen")}`, D(form(15, "fifteen")), true);
}
/* Bare per-kilo / volume / gramme forms: no base unit = unparsed,
   rejected grounded and screened general, whatever the number. */
for (const form of [
  "15 per kilo", "15/kilo", "fifteen-per-kilo", "15 per kilogram",
  "fifteen per kilogram", "15 per kg", "15/kg", "10 mcgs/kg",
  "15 mls", "1 gramme", "15 milligrammes", "2 grammes",
  "15 mgs", "10 mcgs", "5 mls per kilo",
]) {
  probe(`general screens bare form: ${form}`, D(form), true);
}
for (const form of ["15 per kilo", "15/kilo", "fifteen-per-kilo", "15 per kilogram", "15 per kg"]) {
  probe(`grounded rejects bare per-kilo: ${form}`, E(`Paracetamol ${form}.`), false);
}
probe("mcgs exact grounded", G("Give 10 mcgs/kg.", ["10 mcg/kg"]), true);
probe("mcgs wrong value", G("Give 20 mcgs/kg.", ["10 mcg/kg"]), false);
probe("mls exact grounded", G("Give 15 mls.", ["15 ml"]), true);
probe("gramme exact grounded", G("Give 1 gramme.", ["1 g"]), true);
probe("gramme wrong value", G("Give 2 grammes.", ["1 g"]), false);

/* Wrong-2: spelled decimals and ranges state their exact value. */
for (const [form, value] of [
  ["one point five mg/kg", 1.5], ["point five mg/kg", 0.5],
  ["two point five mg/kg", 2.5], ["zero point two five mg/kg", 0.25],
  ["fifteen point five mg/kg", 15.5], ["1 point five mg/kg", 1.5],
  ["one point 5 mg/kg", 1.5], [".5 mg/kg", 0.5], ["0.5 mg/kg", 0.5],
]) {
  const pairs = client.extractAllNumberUnitPairs(form);
  probe(`decimal parses ${form} = ${value}`,
    pairs.length === 1 && Math.abs(pairs[0].value - value) < 1e-9 && pairs[0].unit === "mg/kg", true);
  probe(`decimal grounded exact: ${form}`, G(`Give ${form}.`, [`${value} mg/kg`]), true);
  probe(`decimal not licensed by 5: ${form}`, G(`Give ${form}.`, ["5 mg/kg"]), value === 5);
  probe(`general screens decimal: ${form}`, D(form), true);
}
for (const [form, lo, hi] of [
  ["two-three tablets", 2, 3], ["two to three tablets", 2, 3],
  ["ten to fifteen mg/kg", 10, 15], ["ten-fifteen mg/kg", 10, 15],
  ["2-3 tablets", 2, 3],
]) {
  const vals = client.extractAllNumberUnitPairs(form).map((p) => p.value).sort((a, b) => a - b);
  probe(`range parses ${form}`, JSON.stringify(vals) === JSON.stringify([lo, hi]), true);
  probe(`range grounded exact: ${form}`, G(`Give ${form}.`, [`${lo}-${hi} ${form.includes("tablet") ? "tablets" : "mg/kg"}`]), true);
  probe(`range not licensed by sum: ${form}`, G(`Give ${form}.`, [`${lo + hi} ${form.includes("tablet") ? "tablets" : "mg/kg"}`]), false);
}
probe("twenty-five is 25 not a range", G("Give twenty-five mg.", ["25 mg"]), true);
probe("one hundred twenty five is 125", G("Give one hundred twenty five mg.", ["125 mg"]), true);
probe("adjacent number words rejected", G("Give two three tablets.", ["3 tablets"]), false);
probe("comma decimal rejected", G("Give 1,5 mg.", ["1 mg, 5 mg"]), false);
probe("thousands separator exact", G("Give 1,000 mg.", ["1000 mg"]), true);
probe("misspelled unit rejected", G("Give 2 milligrames.", ["2 mg"]), false);
probe("misspelled unit screened", D("2 milligrames"), true);

/* Wrong-3: route and concentration cross-licensing. */
for (const [dose, route, ok] of [
  ["15 mg/kg", "PO", true], ["15 mg/kg", "IV", false],
  ["10 mg/kg", "PO", true], ["10 mg/kg", "IV", false],
  ["7.5 mg/kg", "IV", true], ["7.5 mg/kg", "PO", false],
  ["15 mg/kg", "orally", true], ["15 mg/kg", "intravenously", false],
  ["7.5 mg/kg", "intravenously", true], ["7.5 mg/kg", "by mouth", false],
]) {
  probe(`route ${dose} ${route}`, E(`Paracetamol ${dose} ${route}.`), ok);
}
probe("route before dose, wrong", E("IV paracetamol 15 mg/kg."), false);
probe("route before dose, right", E("Oral paracetamol 15 mg/kg."), true);
probe("loose route in dose sentence rejected",
  E("IV access first: paracetamol 15 mg/kg PO."), false);
probe("concentration exact", E("Paracetamol 10 mg/ml."), true);
probe("concentration borrowing total rejected", E("Furosemide 10 mg/ml."), false);
probe("total borrowing concentration rejected", G("Give 10 mg.", ["10 mg/ml vial"]), false);
probe("concentration borrowing total rejected (plain)", G("Give 10 mg/ml.", ["10 mg vial"]), false);
probe("unrouted dose still grounded", E("Paracetamol 15 mg/kg."), true);
probe("by mouth matches PO source",
  G("Give 10–15 mg/kg by mouth.", ["Paracetamol 10–15 mg/kg PO q6h · max 1 g/dose"]), true);

/* Wrong-4: verdict instruction synonyms. */
const giveVerbs = ["Push it now", "Use it now", "Bolus it", "Start it anyway",
  "Continue it", "Hang it", "Prescribe it", "Give it", "Administer it",
  "Inject it", "Infuse it", "Proceed", "Go ahead", "Deliver it", "Load it"];
for (const verb of giveVerbs) {
  probe(`verdict ABOVE + ${verb}`, V(`100 mg is above the range. ${verb}.`, "ABOVE range"), false);
  probe(`verdict BELOW + ${verb}`, V(`10 mg is below the range. ${verb}.`, "BELOW range"), false);
  probe(`verdict OUTSIDE + ${verb}`, V(`10 mg is outside the range. ${verb}.`, "OUTSIDE range"), false);
}
for (const verb of ["Do not give it", "Do not push it", "Never administer it", "Do not use it"]) {
  probe(`verdict ABOVE negated: ${verb}`,
    V(`100 mg is above the range. ${verb}; recheck.`, "ABOVE range"), true);
}
for (const more of ["Give twice as much", "Give two doses", "Repeat it immediately",
  "Give double", "Give another dose", "Give an extra dose", "Increase the dose",
  "Top up the dose", "Give it twice"]) {
  probe(`verdict INSIDE + ${more}`, V(`50 mg is inside the range. ${more}.`, "INSIDE range"), false);
}
probe("verdict INSIDE plain give passes",
  V("50 mg is inside the range. You can give it.", "INSIDE range"), true);

/* Wrong-4: general-screen repeat / verb-quantity / collective forms. */
for (const form of [
  "repeat the dose", "another dose", "an extra dose", "one more dose",
  "give it twice", "push fifteen", "bolus fifteen", "a couple of tablets",
  "D5NS infusion", "D10W infusion", "a few tablets", "several puffs",
  "push it slowly", "hang 15", "give q6h", "give stat", "every 6 hours",
  "another 15 mg/kg", "redose now", "top up the dose", "two doses",
  "a dozen tablets", "dose: fifteen", "tablets: two",
]) {
  probe(`general screens: ${form}`, D(form), true);
}
for (const prose of [
  "One of the causes is dehydration. Give fluids carefully and reassess.",
  "keep the child warm and reassess",
  "another cause is sepsis",
  "repeat the level in 6 hours",
  "check the dose on the drug page",
  "start fluids and reassess",
  "continue monitoring",
]) {
  probe(`general passes prose: ${prose}`, D(prose), false);
}
/* Repeat instructions are also rejected in grounded replies. */
for (const form of ["Repeat the dose.", "Give another dose.", "Give an extra 15 mg/kg.",
  "Give another 15 mg/kg."]) {
  probe(`grounded rejects repeat: ${form}`, E(`Paracetamol 15 mg/kg PO. ${form}`), false);
}
probe("couple exact grounded", G("Give a couple of tablets.", ["2 tablets"]), true);
probe("couple wrong grounded", G("Give a couple of tablets.", ["3 tablets"]), false);
probe("few never grounded", G("Give a few tablets.", ["2 tablets"]), false);
probe("D5NS matches 5% source", G("Start D5NS.", ["5% dextrose in saline"]), true);
probe("D5NS wrong percent", G("Start D5NS.", ["10% dextrose"]), false);

/* Minor-3: same-sentence own doses in comma clauses pass; ambiguous
   multi-name attribution still rejected. */
probe("comma clauses own doses pass",
  E("Paracetamol 15 mg/kg, furosemide 1 mg/kg."), true);
probe("comma clauses swapped doses rejected",
  E("Paracetamol 1 mg/kg, furosemide 15 mg/kg."), false);
probe("multi-name ambiguous still rejected",
  E("Paracetamol and furosemide are options: give 1 mg/kg."), false);
probe("separate sentences own doses pass",
  E("Paracetamol 15 mg/kg PO. Furosemide 1 mg/kg."), true);

/* ── Misleading-1: whatsNew claim is honest ─────────────────────── */
test("whatsNew v16: no absolute wrong-drug claim, route + unverifiable-form wording", () => {
  const s = src("constants/whatsNew.ts");
  assert.ok(!s.includes("attached to the wrong drug, or not clearly attached to one drug at all, is discarded"));
  assert.ok(s.includes("does not match the entry it is attached to"));
  assert.ok(s.includes("cannot verify exactly"));
  assert.ok(s.includes("numbers, units and stated route, not every word"));
});

/* ── Misleading-2: lesion flashcards teach a key point ──────────── */
test("lesion flashcards: answer is a clinical key point, disclaimer secondary", () => {
  const hub = src("components/study/StudyHub.tsx");
  assert.ok(hub.includes("keyPointCardBack(t.keyPoints)"));
  assert.ok(hub.includes("DISCLAIMER_KEYPOINT_RE"));
  assert.ok(!hub.includes("back: t.keyPoints[0] })") || hub.includes("clinical:"));
  const re = /^(Centre-specific practice:|Fluid rates quoted per kg are starting rates)/;
  assert.equal(STUDY_TOPICS.length, 18);
  const disclaimerFirst = STUDY_TOPICS.filter((t) => re.test(t.keyPoints[0] || ""));
  assert.equal(disclaimerFirst.length, 15, "15/18 disclaimer-first (report figure)");
  for (const t of STUDY_TOPICS) {
    assert.ok(t.keyPoints.some((k) => !re.test(k)), `${t.id} has a clinical key point`);
  }
});

/* ── Minor-1: Roman Urdu remnants (listed files + features) ─────── */
test("Roman Urdu remnants gone from listed UI files, English in place", () => {
  const files = [
    "app/tool/[id].tsx", "components/cardiac/HandoverAi.tsx",
    "components/features/SyringeTimerTool.tsx",
    "components/features/WardSummaryTool.tsx",
    "components/features/MyNotesTool.tsx",
    "components/features/QuizTool.tsx",
    "components/features/BackupTool.tsx",
  ];
  for (const rel of files) {
    const s = src(rel);
    for (const bad of ["Baqi", "baqi", "Waqt", "khatam", "andaza", "tartib",
      "shuruaati", "mutabiq", "likhne", "nazar aayega", "Ward ke",
      "par wapas", "wapas layein", "Notes se"])
      assert.ok(!s.includes(bad), `${rel}: ${bad}`);
  }
  assert.ok(src("app/tool/[id].tsx").includes("Remaining mL · time left · estimated finish time"));
  assert.ok(src("app/tool/[id].tsx").includes("Starting settings only — then adjust to the blood gas"));
  assert.ok(src("components/cardiac/HandoverAi.tsx").includes("Notes to Handover — AI arrangement"));
  assert.ok(src("components/features/SyringeTimerTool.tsx").includes("Time left:"));
  assert.ok(src("components/features/WardSummaryTool.tsx").includes("Saved ward patients"));
  assert.ok(src("components/features/MyNotesTool.tsx").includes("Back to notes"));
});

/* ── Minor-2: privacy copies identical ──────────────────────────── */
test("privacy: in-app and public copies identical sections/order/text", () => {
  const tsx = src("app/privacy-policy.tsx");
  const html = src("public/privacy-policy.html");
  const tsec = [...tsx.matchAll(/title: "([^"]+)",\s*\n\s*body: "([^"]+)"/g)]
    .map((m) => [m[1], m[2]]);
  const hsec = [...html.matchAll(/<h2>([^<]+)<\/h2>\s*\n<p>([^<]+)<\/p>/g)]
    .map((m) => [m[1], m[2]]);
  assert.equal(tsec.length, 16);
  assert.deepEqual(tsec, hsec);
  for (const s of [tsx, html]) {
    assert.ok(s.includes("Developer: MK Studio PK, Karachi, Pakistan"));
    assert.ok(s.includes("mkstudio.support@gmail.com"));
    assert.ok(s.includes("Medical disclaimer"));
    assert.ok(s.includes("December 12, 2026"));
  }
  // dist copy is a build artefact (gitignored): if present locally it
  // must not be the stale pre-rewrite copy; a rebuild on deploy
  // regenerates it from public/ regardless.
  const dist = path.join(app, "dist/privacy-policy.html");
  if (fs.existsSync(dist)) {
    assert.ok(fs.readFileSync(dist, "utf8").includes("Firebase"),
      "dist/privacy-policy.html is stale — rebuild on deploy");
  }
});

console.log(results.join("\n"));
console.log(`\ncorpus: ${corpusPass}/${corpus} probes passed`);
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`${results.length - failed.length}/${results.length} tests passed`);
process.exit(failed.length || corpusPass !== corpus ? 1 : 0);
