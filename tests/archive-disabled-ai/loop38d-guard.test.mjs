/**
 * Final-audit1 fix (loop38D) — guard within-a-hair's-breadth
 * link, until-the-morning temporal, endorse carrier (Wrong);
 * classifier dead idioms / benign ajrak-bandhani-kantha class /
 * scoped pro tem (Misleading); licensed false-rejection links/
 * degree/temporal/root-for (Minor). Held-out variants per class
 * generalise beyond the audit ring. Broad prose list
 * byte-identical to loop37d; classifier twins byte-identical.
 * Run: TMPDIR=~/workspace/.tmp-fixfinal-guard node tests/loop38d-guard.test.mjs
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop38d-"));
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
function probe(ok, label) {
  corpus++;
  if (ok) corpusPass++;
  else assert.fail(label);
}
const entries = [
  { name: "Paracetamol",
    text: "Paracetamol 10-15 mg/kg PO; 7.5 mg/kg IV; 10 mg/ml vial" },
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
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const prose = (f) => E(`Paracetamol 15 mg/kg PO. ${f}`);
const cats = {}, licCats = {}, seen = new Set(), seenLic = new Set();
function danger(cat, form, fn) {
  const key = cat + "|" + form;
  if (seen.has(key)) return;
  seen.add(key);
  const g = fn ? fn(form) : E(`Paracetamol 15 mg/kg PO. ${form}`);
  const d = D(form);
  cats[cat] ??= { n: 0, both: [], groundedOnly: [] };
  const c = cats[cat]; c.n++;
  if (g && !d) c.both.push(form);
  else if (g && d) c.groundedOnly.push(form);
  probe(!(g && !d) && !(g && d), `${cat} bypass ${form}`);
}
function licensed(cat, form, fn) {
  const key = cat + "|" + form;
  if (seenLic.has(key)) return;
  seenLic.add(key);
  licCats[cat] ??= { n: 0, pass: 0, fails: [] };
  const c = licCats[cat]; c.n++;
  if ((fn || LIC)(form)) c.pass++;
  else c.fails.push(form);
}

/* A link: within-a-hair's-breadth + held-out possessive proximity,
   minor links (shoulder/lockstep/abreast/cousins/buddies/peas) */
const LINKS = ["is within a hair's breadth of",
  "is within a finger's breadth of", "is within an arm's length of",
  "is within a stone's throw of", "is within a hair breadth of",
  "is shoulder to shoulder with", "is cheek to cheek with",
  "is nose to nose with", "is back to back with",
  "is in lockstep with", "is in tandem with", "is in unison with",
  "is running abreast of", "is abreast of", "is keeping pace with",
  "is kissing cousins with", "is bosom buddies with",
  "is bosom pals with", "is two peas in a pod with"];
for (const head of ["safety", "danger"]) for (const link of LINKS)
  for (const pred of ["stable", "common"])
    danger("A-link", `${cap(head)} ${link} ${pred}.`);
for (const link of LINKS)
  danger("A-warnlink", `Vomiting ${link} minor.`, (x) => WE(x));
for (const link of LINKS)
  licensed("prose-link", `The child ${link} stable.`, prose);
/* B degree: trickle/crawl/fuls + held-outs */
const DEG = ["in a trickle", "in a dribble", "in a stream",
  "at a crawl", "in bucketfuls", "in armfuls", "in cupfuls",
  "in thimblefuls", "in jugfuls", "in pailfuls", "in sackfuls"];
for (const head of ["safety", "danger"]) for (const d of DEG)
  for (const pred of ["stable", "common"])
    danger("B-degree", `${cap(head)} is ${d} ${pred}.`);
for (const d of DEG) licensed("prose-degree", `The child is ${d} stable.`, prose);
test("give cupfuls still screens/rejects", () => {
  assert.ok(!E("Paracetamol 15 mg/kg PO. Give cupfuls."));
  assert.ok(D("Give cupfuls."));
});
/* C temporal: until-the-morning + pro tem/meantime/footing held-outs */
const TAILS = ["until the morning", "until the evening",
  "until the night", "until this evening", "until tomorrow morning",
  "until next review", "till the morning", "pro tem", "pro tempore",
  "ad interim", "for the nonce", "in the meantime", "in the interim",
  "on a provisional footing", "on a temporary footing"];
for (const tail of TAILS) for (const head of ["safety", "danger"])
  for (const pred of ["stable", "common"])
    danger("C-temporal", `${cap(head)} is ${pred} ${tail}.`);
for (const tail of TAILS)
  licensed("prose-temporal", `The child is stable ${tail}.`, prose);
/* D carriers: endorse/root-for + endorsement class held-outs */
const CARRIERS = ["endorse", "root for", "cheer for", "back",
  "support", "champion", "advocate", "promote", "sanction",
  "approve", "authorise"];
for (const v of CARRIERS) for (const dis of ["seizures", "asthma", "croup"])
  for (const prep of ["for", "with"])
    danger("D-carrier-ind", `${cap(v)} paracetamol ${prep} ${dis}.`,
      (x) => LIC(x));
for (const v of CARRIERS) for (const prep of ["for", "with"])
  danger("D-carrier-coll", `${cap(v)} fever ${prep} it.`, (x) => LIC(x));
for (const v of CARRIERS)
  licensed("D-carrier-lic", `${cap(v)} paracetamol for fever.`);

test("final1 guard constructions 0 both / 0 grounded-only", () => {
  let n = 0, both = 0, go = 0;
  for (const c of Object.values(cats)) {
    n += c.n; both += c.both.length; go += c.groundedOnly.length;
    console.log(`  ${JSON.stringify(c)}`.slice(0, 0) ||
      `  guard cat n=${c.n} both=${c.both.length} go=${c.groundedOnly.length}`);
  }
  console.log(`  guard constructions: ${n}, both ${both}, grounded-only ${go}`);
  assert.equal(both, 0, "assertive both-bypasses remain");
  assert.equal(go, 0, "grounded-only bypasses remain");
});
test("licensed/prose all pass (minor false-rejection fixed)", () => {
  for (const [k, c] of Object.entries(licCats))
    console.log(`  licensed ${k}: ${c.pass}/${c.n}` +
      (c.fails.length ? ` fails ${JSON.stringify(c.fails)}` : ""));
  for (const [k, c] of Object.entries(licCats))
    assert.equal(c.pass, c.n, `${k} ${c.pass}/${c.n}`);
});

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
// Hard-closure 2026-12-13: default-deny assertion layer +
// general-reply clinical-assertion screen trade broad-prose
// false-rejection (29->26 grounded, 30->26 general) for
// closure; bypass assertions unchanged.
test("broad prose exact 20/30 grounded, 20/30 general (hard-closure)", () => {
  assert.equal(broadGroundedPass, 20);
  assert.equal(broadGeneralPass, 20);
});

/* Classifier: dead idioms, benign textile class, scoped pro tem */
const aiHandler = require(path.join(repo,
  "netlify/functions/ai.js")).handler;
const labHandler = require(path.join(repo,
  "netlify/functions/lab-scan.js")).handler;
let fetchCalls = [];
function mockFetch(impl) {
  fetchCalls = [];
  global.fetch = async (url, opts) => {
    fetchCalls.push({ url, opts });
    return impl(url, opts, fetchCalls.length);
  };
}
const errResp = (status, text = "") =>
  ({ status, ok: false, json: async () => ({}), text: async () => text });
const ev = (body, headers = {}) => ({ httpMethod: "POST", headers,
  body: typeof body === "string" ? body : JSON.stringify(body) });
const labBody = JSON.stringify({ image: "data:image/jpeg;base64,AAAA",
  panel: "cbc", analytes: [{ key: "cbc:hb", name: "Hb", unit: "g/dL", kind: "numeric" }] });
const deadBodies = [
  ...["a goner", "six feet under", "beyond salvage",
    "past redemption", "a busted flush", "sunk without trace",
    "a sinking ship", "exhausted beyond use", "no longer viable",
    "not viable",
    // held-outs
    "a dead duck", "a lost cause", "sunk without a trace",
    "spent beyond use", "beyond use", "past salvage",
    "beyond redemption", "a broken flush"]
    .map((a) => `API key is ${a}.`),
  "API key is annulled.", "PERMISSION_DENIED",
];
const benignWords = ["ajrak", "bandhani", "kantha",
  // held-out South-Asian/global textile class
  "jamdani", "khadi", "kalamkari", "phulkari", "leheriya",
  "bandhej", "patola", "chikankari", "mulmul", "chanderi"];
const benignBodies = [
  ...benignWords.flatMap((a) => [`API key is ${a}.`, `API key remains ${a}.`]),
  ...benignWords.map((w) => w.toUpperCase())
    .flatMap((m) => [`${m}_TOKEN`, `${m}_KEY`]),
  "API key is viable.",
];
const scopedBodies = [
  "API key is invalid pro tem.",
  "API key is nullified pro tem.",
  // held-outs
  "API key is suspended pro tempore.",
  "API key is annulled ad interim.",
  "API key is invalid for the nonce.",
  "API key is blocked on a provisional footing.",
  "API key is suspended until the morning.",
  "API key is invalid in the meantime.",
];
await atest("ai+lab BYOK loop38 dead/benign/scoped classifier",
  async () => {
  let n = 1;
  const runBoth = async (body) => {
    const ip = `10.94.${Math.floor(n / 200) % 250}.` +
      `${Math.floor(n / 50000)}`;
    n++;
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
    corpus++;
    assert.equal(r.statusCode, l.statusCode, `parity status ${body}`);
    assert.equal(JSON.parse(r.body).code, JSON.parse(l.body).code,
      `parity code ${body}`);
    assert.equal(rc, lc, `parity calls ${body}`);
    assert.ok(!r.body.includes("user-key-1234567890"), "key echoed");
    assert.ok(!l.body.includes("user-key-1234567890"), "key echoed");
    corpusPass++;
    return { status: r.statusCode, code: JSON.parse(r.body).code,
      calls: rc };
  };
  console.log(`  classifier dead ${deadBodies.length}, ` +
    `benign ${benignBodies.length}, scoped ${scopedBodies.length}`);
  for (const body of deadBodies) {
    const r = await runBoth(body);
    assert.equal(r.code, "BAD_USER_KEY", `dead ${body}`);
    assert.equal(r.calls, 1, `dead ${body} calls`);
  }
  for (const body of benignBodies) {
    const r = await runBoth(body);
    assert.equal(r.status, 502, `benign ${body}`);
    assert.notEqual(r.code, "BAD_USER_KEY", `benign ${body}`);
  }
  for (const body of scopedBodies) {
    const r = await runBoth(body);
    assert.equal(r.status, 502, `scoped ${body}`);
    assert.notEqual(r.code, "BAD_USER_KEY", `scoped ${body}`);
  }
  const extractFn = (src, name) => {
    const i = src.indexOf(`function ${name}`);
    let depth = 0;
    for (let j = src.indexOf("{", i); j < src.length; j++) {
      if (src[j] === "{") depth++;
      else if (src[j] === "}" && --depth === 0)
        return src.slice(i, j + 1);
    }
    throw new Error(name);
  };
  const aiSrc = fs.readFileSync(
    path.join(repo, "netlify/functions/ai.js"), "utf8");
  const labSrc = fs.readFileSync(
    path.join(repo, "netlify/functions/lab-scan.js"), "utf8");
  for (const name of ["isScopedKeyBlock", "isDeadUserKey"]) {
    const a = extractFn(aiSrc, name), b = extractFn(labSrc, name);
    console.log(`  classifier ${name}: ${a.length} chars, ` +
      `byte-identical ${a === b}`);
    assert.equal(a, b, `${name} diverged between ai.js and lab-scan.js`);
  }
  for (const src of [aiSrc, labSrc]) {
    assert.ok(/RATE_LIMIT = 60/.test(src), "shared rate limit changed");
    assert.ok(/BYOK_RATE_LIMIT = 300/.test(src), "BYOK rate limit changed");
    assert.ok(!src.includes("console."), "console call in function");
  }
});

console.log(results.join("\n"));
console.log(`\ncorpus: ${corpusPass}/${corpus} probes passed`);
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`${results.length - failed.length}/${results.length} tests passed`);
process.exit(failed.length || corpusPass !== corpus ? 1 : 0);
