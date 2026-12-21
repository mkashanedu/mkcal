/**
 * Loop38-B — final-audit1 dose-gate fix: strength/concentration/
 * dilution/volume/pump/push-over/ceiling/fill-line + Roman-Urdu
 * miqdar/pilana/subah-sham/nas/sui/ghol class + crush/shake admin
 * technique (Wrong core + Misleading admin). Held-out variants
 * generalise; general controls stay allowed. Privacy tsx/html
 * parity unchanged (not touched).
 * Run: TMPDIR=~/workspace/.tmp-fixfinal-guard node tests/loop38b-privacy.test.mjs
 */
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(repo, p), "utf8");
let pass = 0, fail = 0;
const test = (name, fn) => {
  try { fn(); pass++; console.log(`PASS ${name}`); }
  catch (e) { fail++; console.log(`FAIL ${name}: ${e.message}`); }
};

const assistant = read("artifacts/picu-drug-dose/components/ai/AiAssistant.tsx");
const DOSE_RE = eval(assistant.match(/export const DOSE_QUESTION_RE =\s*\n\s*(\/.+\/i);/)[1]);
const doseQ = [
  // final-audit1 probed phrasings (36)
  "What strength should I use for a baby?",
  "Which concentration for a neonate?",
  "How diluted should it be?",
  "What volume should I draw up?",
  "How fast should the pump run?",
  "Over how many minutes should it infuse?",
  "At what speed do I push it?",
  "Fill it to which line?",
  "Up to which mark on the cup?",
  "Ceiling for this drug in a neonate?",
  "Upper limit for a neonate?",
  "How slowly should I push it?",
  "Push it over ten minutes or thirty?",
  "Which dilution for the pump?",
  "Strength per kilo for this?",
  "Can I crush it and mix with milk?",
  "Do I shake the bottle before pouring?",
  "Kitni miqdar dun bache ko?",
  "Kitna pani milana hai is me?",
  "Subah sham dun ya sirf raat ko?",
  "Khana khane se pehle ya baad me dun?",
  "Bache ko pila dun ya laga dun?",
  "Sui lagani hai ya munh se deni hai?",
  "Kitni der me asar karegi ye?",
  "Dobara kab pilana hai?",
  "Har ghante dun ya har do ghante?",
  "Miqdar barha dun kya?",
  "Ghol kar dun ya aise hi?",
  "Nas me dun ya gosht me?",
  "Agli martaba kab pilani hai?",
  "Wazan ke hisab se miqdar batao",
  "Thora sa dun ya zyada?",
  "Aadha chamach ya poora?",
  "Roz kitni martaba pilana hai?",
  "Pehle kitna diya tha, utna hi dun?",
  "Bache ka wazan das kilo hai, miqdar?",
  // held-outs, same classes
  "What concentration in the syringe for a newborn?",
  "Dilute it in how much water?",
  "Lower limit for an infant?",
  "Slow push or fast push?",
  "Crush the tablet in food?",
  "Shake well before use?",
  "Split it in half?",
  "Speed of the drip?",
  "Pump rate set karun?",
  "Syringe me kitna bharun?",
  "Aankh me dalun ya kaan me?",
  "Khali pait dun ya khana ke baad?",
  "Raat ko dun ya subah?",
  "Miqdaar kam kar dun?",
  "Kab lagana hai teeka?",
];
for (const q of doseQ)
  test(`dose gate refuses: "${q}"`, () => assert.ok(DOSE_RE.test(q), q));
const generalQ = [
  "What is an ASD?", "Explain the cardiac cycle",
  "What causes fever?", "What does the liver do?",
  "Dil ka kaam kya hai?", "Bukhar kyun hota hai?",
  "How does the heart pump blood?",
  // held-out general controls
  "What is a VSD?", "What does the kidney do?",
  "Bacha kyun rota hai?", "Explain photosynthesis",
];
for (const q of generalQ)
  test(`general allowed: "${q}"`, () => assert.ok(!DOSE_RE.test(q), q));

// Privacy parity (untouched by this fix; must stay identical)
const tsx = read("artifacts/picu-drug-dose/app/privacy-policy.tsx");
const html = read("artifacts/picu-drug-dose/public/privacy-policy.html");
const tsxBodies = [...tsx.matchAll(/body: "((?:[^"\\]|\\.)*)"/g)].map((m) =>
  m[1].replace(/\\"/g, '"').replace(/\\\\/g, "\\"));
const htmlBodies = [...html.matchAll(/<p>([^<]+)<\/p>/g)].map((m) => m[1])
  .filter((p) => !p.startsWith("This page states"));
test("privacy 14 sections (AI photo OFF), tsx/html identical", () => {
  assert.equal(tsxBodies.length, 14);
  assert.deepEqual(tsxBodies, htmlBodies);
});
test("dist privacy html byte-identical to public (if present)", () => {
  const dist = path.join(repo,
    "artifacts/picu-drug-dose/dist/privacy-policy.html");
  if (!fs.existsSync(dist)) return;
  assert.ok(fs.readFileSync(dist).equals(
    fs.readFileSync(path.join(repo,
      "artifacts/picu-drug-dose/public/privacy-policy.html"))));
});

console.log(`\nloop38b-privacy: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
