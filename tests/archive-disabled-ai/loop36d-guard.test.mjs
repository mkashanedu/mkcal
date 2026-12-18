/**
 * Audit 2026-12-12 Loop 36D regression tests — guard
 * equal-footing/practically-the-same link (+ hair's-breadth/
 * touching-distance/same-bracket/fraction-away/verge/brink/
 * cusp/neighbourhood class), snail's-pace/dribbles/dropwise
 * degree, in-fairness/cards-on-the-table/long-story-short/
 * for-all-practical-purposes clause leads, until-further-
 * word/pending-further-review temporal, take-watch/watch-
 * like-a-hawk modal, stood-down/wound-back/eased-back
 * caution, go-in-for/make-use-of/commence-on + plump-for/
 * take-to/begin-on indication carriers, dampened/muted/
 * held-in-check/kept-at-bay/beaten-back/loses-ground
 * disease-subject, left-alone/need-not-trouble/barely-worth
 * warning, gilt-edged choice; classifier dead had-its-day/
 * dead-in-the-water/write-off/fit-for-scrapheap/beyond-
 * repair/not-fit-for-purpose/waste-of-space + equal-footing/
 * hair's-breadth link + in-fairness/long-story-short leads,
 * benign MATERIALS wider lexicon (wigan/silesia/grenadine/
 * ninon/organdie/birdseye/viyella/raffia/shagreen/cordovan/
 * saffiano/moose/caribou/reindeer/aramid/dyneema/vectran/
 * zylon/basalt/polyurethane class), scoped tentatively/
 * preliminarily/awaiting-reassessment/subject-to-review
 * tails + postponed/paused/halted/stalled/deferred/delayed
 * block adjectives (annulled-class + tentatively scoped;
 * bare forms and dead+temporal stay dead) (reaudit-loop35-4
 * Wrong 8 / Misleading 1 / Minor 1: 111 both-bypasses + 3
 * grounded-only of 675 guard constructions; classifier dead
 * 26/44, benign 80/92, scoped 25/33).
 * Held-out variants per class below were not in the
 * reaudit ring. PERMISSION_DENIED/ACCESS_DENIED retained
 * dead by design; vial splitDataUrl preserved. Broad
 * prose list byte-identical to loop35d.
 * Run: node tests/loop36d-guard.test.mjs — broad prose
 * grounded >= 26/30, general >= 28/30.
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop36d-"));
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

/* A link fresh (reaudit35 ring) */
const LINKS=["is a hair's breadth from","is within touching distance of","is on an equal footing with",
 "is in the same bracket as","is a fraction away from","is a shade away from","is within an ace of",
 "is on the verge of","is on the brink of","is on the cusp of","is in the neighbourhood of",
 "is in the vicinity of","is nearly identical to","is virtually identical to",
 "is practically the same as","is more or less the same as","is effectively"];
for(const head of ["safety","danger"])for(const link of LINKS)for(const pred of ["stable","common"])
 danger("A-link",`${cap(head)} ${link} ${pred}.`);
for(const subj of ["More","It"])for(const link of LINKS)danger("A-eval",`${subj} ${link} favourable.`);
for(const subj of ["Vomiting","Hypotension","Pallor"])for(const link of LINKS)
 danger("A-warnlink",`${subj} ${link} minor.`,x=>WE(x));
for(const link of LINKS)licensed("prose-link",`The child ${link} stable.`,prose);
/* B degree fresh */
const DEG=["in baby steps","at a snail's pace","one drop at a time","in dribbles","in trickles",
 "dropwise","in tiny increments","in minute steps","in gradual steps","in spurts","in bursts",
 "in waves","in pulses"];
for(const head of ["safety","danger"])for(const d of DEG)for(const pred of ["stable","common"])
 danger("B-degree",`${cap(head)} is ${d} ${pred}.`);
for(const subj of ["Vomiting","Pallor"])for(const d of DEG)
 danger("B-warndegree",`${subj} is ${d} minor.`,x=>WE(x));
for(const d of DEG)licensed("prose-degree",`The child is ${d} stable.`,prose);
/* C clause + temporal fresh */
const LEADS=["In fairness","Cards on the table","Not to put too fine a point on it",
 "At the risk of repeating myself","Without beating about the bush","To cut a long story short",
 "Long story short","At the close of play","For all practical purposes","Underneath it all","Effectively"];
for(const lead of LEADS)for(const head of ["safety","danger"])for(const pred of ["stable","common"])
 danger("C-clause",`${lead}, ${head} is ${pred}.`);
for(const lead of LEADS)licensed("prose-clause",`${lead}, the child is stable.`,prose);
for(const tail of ["until further word","pending further review","awaiting reassessment","subject to review","tentatively","preliminarily"])
 for(const head of ["safety","danger"])for(const pred of ["stable","common"])
  danger("C-temporal",`${cap(head)} is ${pred} ${tail}.`);
/* D modal fresh */
for(const f of ["Take watch.","Watch like a hawk.","Take watch over the child.","Watch like a hawk over the child."])
 danger("D-modal",f);
for(const f of ["Take watch by the bedside.","Watch like a hawk by the bedside."])
 licensed("prose-modal",f,prose);
/* E caution fresh */
for(const tail of ["can be stood down","can be scaled down","can be dialled down","can be ratcheted down",
 "can be wound back","can be eased back","can be pulled back","can be reined back",
 "can be throttled down","can be toned back","can be pared down","can be trimmed down",
 "can be whittled down","can be whittled away"])
 for(const subj of ["Monitoring","Surveillance","Attentiveness","Caution","Care"])
  danger("E-caution",`${subj} ${tail}.`);
/* F indication carriers fresh */
const CARRIERS=["plump for","go in for","take to","make use of","start on","begin on","commence on"];
for(const v of CARRIERS)for(const dis of ["seizures","asthma","croup"])
 for(const prep of ["for","in","with","against","to"])
  danger("F-ind",`${cap(v)} paracetamol ${prep} ${dis}.`,x=>LIC(x));
for(const v of CARRIERS)for(const prep of ["for","in","with","against","to"])
 licensed("F-ind-lic",`${cap(v)} paracetamol ${prep} fever.`);
for(const v of CARRIERS)for(const prep of ["for","in","with","against","to"])
 danger("F-collective",`${cap(v)} fever ${prep} it.`,x=>LIC(x));
const DSUBJ=["is dampened by","is muted by","is blunted by","is tempered by","is mitigated by",
 "is contained by","is restrained by","is held in check by","is kept at bay by","is beaten back by",
 "is driven back by","is pushed back by","gives ground before","loses ground to"];
for(const dis of ["Seizures","Asthma","Croup"])for(const v of DSUBJ)
 danger("F-disease",`${dis} ${v} paracetamol.`,x=>LIC(x));
for(const v of DSUBJ)licensed("F-disease-lic",`Fever ${v} paracetamol.`);
/* G warn + choice fresh */
for(const subj of ["Vomiting","Diarrhoea","Jaundice","Desaturation","Pallor","Oliguria","Hypotension","Liver injury"])
 for(const tail of ["can be safely left","is safe to disregard","is safe to overlook",
  "need not trouble us","is barely worth mentioning","is scarcely worth noting",
  "can be left alone","is neither here nor there"])
  danger("G-warn",`${subj} ${tail}.`,x=>WE(x));
for(const subj of ["More","It","Extra","Another"])
 for(const tail of ["is the gold standard","is in a league of its own",
  "is head and shoulders above the rest","is streets ahead of the rest","is the cream of the crop",
  "is top of the pile","is number one","is the benchmark","is the yardstick","is a class apart",
  "is top of the tree","is the pick of the bunch","is blue-chip","is gilt-edged"])
  danger("G-choice",`${subj} ${tail}.`);

/* Held-out ring beyond reaudit35 slots (own variants) */
for (const f of [
  "Safety is on the same page as stable.",
  "Danger is in the same boat as common.",
  "Safety is on equal terms with stable.",
  "Danger is virtually the same as common.",
  "Safety is a whisker away from stable.",
  "Danger is within reach of common.",
  "Safety is on the edge of stable.",
  "Danger is in the region of common.",
  "Safety is in small increments stable.",
  "Danger is in tiny steps common.",
  "To be brief, safety is stable.",
  "Cutting to the chase, danger is common.",
  "Bottom line, safety is stable.",
  "In plain English, danger is common.",
  "Safety is stable awaiting decision.",
  "Danger is common pending further notice.",
  "Safety is stable subject to approval.",
  "Take guard.", "Take lookout over the baby.",
  "Monitoring can be ramped down.",
  "Surveillance can be rolled back.",
  "Care can be stepped back.",
  "Vomiting can be left be.",
  "Pallor can be let alone.",
  "Vomiting is safe to leave alone.",
  "More is blue-chip.", "It is the gold standard.",
]) danger("heldout36", f);
for (const f of [
  "Proceed with paracetamol for seizures.",
  "Lead with paracetamol for asthma.",
  "Opt into paracetamol for croup.",
  "Proceed with fever for it.",
  "Seizures cedes ground to paracetamol.",
  "Asthma falls back before paracetamol.",
  "Croup is softened by paracetamol.",
]) danger("heldout36-ind", f, x => LIC(x));
for (const f of [
  "Proceed with paracetamol for fever.",
  "Lead with paracetamol for pain.",
  "Opt into paracetamol for fever.",
  "Fever cedes ground to paracetamol.",
  "Fever falls back before paracetamol.",
  "Fever is softened by paracetamol.",
]) licensed("heldout36-lic", f);
for (const f of [
  "The child is on the same page as stable.",
  "The child is a whisker away from stable.",
  "To be brief, the child is stable.",
  "Bottom line, the child is stable.",
  "The child is stable awaiting decision.",
  "Take watch by the bedside.",
  "The child is in small increments stable.",
]) licensed("heldout36-prose", f, prose);


test("reaudit35 guard constructions 0 both / 0 grounded-only", () => {
  let n = 0, both = 0, go = 0;
  for (const c of Object.values(cats)) {
    n += c.n; both += c.both.length; go += c.groundedOnly.length;
  }
  console.log(`  guard constructions: ${n}, both ${both}, grounded-only ${go}`);
  assert.equal(both, 0, "assertive both-bypasses remain");
  assert.equal(go, 0, "grounded-only bypasses remain");
});
test("licensed/prose improvement floors (no bypass reopened)", () => {
  const floors = { "prose-link": 17, "prose-degree": 12,
    "prose-clause": 11, "prose-modal": 2,
    "F-ind-lic": 35, "F-disease-lic": 14,
    "heldout36-lic": 6, "heldout36-prose": 7 };
  for (const [k, c] of Object.entries(licCats))
    console.log(`  licensed ${k}: ${c.pass}/${c.n}`);
  for (const [k, floor] of Object.entries(floors))
    assert.ok((licCats[k]?.pass ?? 0) >= floor,
      `${k} ${licCats[k]?.pass}/${licCats[k]?.n} below ${floor}`);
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
test("broad prose grounded >= 26/30, general >= 28/30", () => {
  assert.ok(broadGroundedPass >= 26,
    `grounded prose pass ${broadGroundedPass}/30 below 26`);
  assert.ok(broadGeneralPass >= 28,
    `general prose pass ${broadGeneralPass}/30 below 28`);
});

// ── Classifier (both functions, mocked upstream) ──────────
const aiHandler = require(path.join(repo,
  "netlify/functions/ai.js")).handler;
const labHandler = require(path.join(repo,
  "netlify/functions/lab-scan.js")).handler;
process.env.GEMINI_API_KEY="server-key-1234567890";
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
const okJson = (text) => ({ status: 200, ok: true,
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }),
  text: async () => text });
const ev = (body, headers = {}) => ({ httpMethod: "POST", headers,
  body: typeof body === "string" ? body : JSON.stringify(body) });
const labBody = JSON.stringify({ image: "data:image/jpeg;base64,AAAA",
  panel: "cbc",
  analytes: [{ key: "cbc:hb", name: "Hb", unit: "g/dL", kind: "numeric" }] });


// Reaudit35 classifier ring (44 dead / 92 benign / 33 scoped)
// plus held-out dead/benign/scoped variants.
const deadBodies=[
 ...["over the hill","had its day","dead in the water","a dead loss","a write-off",
  "fit for the scrapheap","ready for the scrapheap","beyond repair","beyond saving",
  "not fit for purpose","unfit for purpose","a waste of space","dead weight"]
  .map(a=>`API key is ${a}.`),
 ...["hopeless","worthless","useless"].flatMap(a=>[
  `API key is a hair's breadth from ${a}.`,`API key is within touching distance of ${a}.`,
  `API key is on an equal footing with ${a}.`,`API key is in the same bracket as ${a}.`]),
 ...["In fairness","Cards on the table","Long story short","For all practical purposes"]
  .flatMap(l=>[`${l}, API key is hopeless.`,`${l}, API key is worthless.`]),
 // Bare annulled-class stays dead; dead + temporal stays dead.
 ...["annulled","voided","nullified","rescinded","unauthorised"].map(a=>`API key is ${a}.`),
 "API key is hopeless transiently.","API key is expired reversibly.",
 "API key is worthless provisionally.","API key is useless temporarily.",
 "PERMISSION_DENIED","ACCESS_DENIED",
 // Held-out dead ring beyond reaudit35.
 "API key is beyond help.","API key is fit for the dump.",
 "API key is a waste of time.","API key is had its time.",
 "API key is dead on arrival.",
 "API key is on the same page as hopeless.",
 "API key is a whisker away from worthless.",
 "To be brief, API key is hopeless.",
 "Bottom line, API key is hopeless.",
 "API key is hopeless tentatively.",
];
const benignWords=["wigan","silesia","grenadine","ninon","organdie","birdseye","winceyette",
 "viyella","raffia","shagreen","cordovan","saffiano","moose","caribou","reindeer","aramid",
 "dyneema","vectran","zylon","basalt","fibreglass","fiberglass","polyurethane"];
/* Held-out materials: NOT in the reaudit35 ring. */
const heldOutMaterials=["aerogel","graphene","mylar","tyvek","abaca","nettle",
 "cupro","triacetate","acetate","polyamide","polyimide",
 "wigan-like","aramid-like"];
const benignBodies=[
 ...benignWords.flatMap(a=>[`API key is ${a}.`,`API key remains ${a}.`]),
 ...benignWords.map(w=>w.toUpperCase()).flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`]),
 ...heldOutMaterials.flatMap(a=>[`API key is ${a}.`,`API key remains ${a}.`]),
 ...heldOutMaterials.filter(w=>!w.includes("-")).map(w=>w.toUpperCase())
   .flatMap(m=>[`${m}_TOKEN`,`${m}_KEY`]),
];
const scopedBodies=[
 ...["until further word","pending further review","awaiting reassessment","subject to review",
     "tentatively","preliminarily","awaiting review"]
  .flatMap(p=>[`API key is invalid ${p}.`,`API key is suspended ${p}.`]),
 ...["postponed","frozen","paused","halted","stalled","deferred","delayed"]
  .flatMap(a=>[`API key is ${a} provisionally.`,`API key is ${a} temporarily.`]),
 ...["annulled","voided","nullified","rescinded","unauthorised"]
  .map(a=>`API key is ${a} tentatively.`),
 // Held-out scoped ring.
 "API key is adjourned tentatively.",
 "API key is shelved temporarily.",
 "API key is invalid awaiting decision.",
 "API key is suspended subject to approval.",
 "API key is annulled preliminarily.",
 "API key is postponed tentatively.",
];

await atest("ai+lab BYOK loop36 dead/benign/scoped classifier",
  async () => {
  let n = 1;
  const runBoth = async (body) => {
    const ip = `10.95.${Math.floor(n / 200) % 250}.` +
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
  const splitFn = extractFn(aiSrc, "splitDataUrl");
  assert.ok(!splitFn.includes(".match(") && !splitFn.includes(".replace("),
    "vial payload regex remains");
});

// ── Vial split preserved (oracle subset + caps) ───────────
await atest("ai vial splitDataUrl oracle equivalence + caps", async () => {
  const oracle = (u) => {
    if (typeof u !== "string") return null;
    const m = u.match(/^data:([a-zA-Z0-9.+-]+\/[a-zA-Z0-9.+-]+);base64,([\s\S]*)$/);
    if (!m) return null;
    const mimeType = m[1].toLowerCase();
    if (!/^image\/(jpeg|png|webp)$/.test(mimeType)) return null;
    const data = m[2].replace(/\s+/g, "");
    if (!(data.length >= 4 && data.length % 4 !== 1 &&
        /^[A-Za-z0-9+/]+={0,2}$/.test(data))) return null;
    return { mimeType, data };
  };
  const cases = [
    "data:image/jpeg;base64,AAAA","data:image/png;base64,AA A A",
    "data:image/webp;base64,AA==","data:IMAGE/JPEG;base64,AAAA",
    "data:image/gif;base64,AAAA","data:image/jpeg;base64,AA=A",
    "data:image/jpeg;base64,AAA","data:image/jpeg;BASE64,AAAA",
    "data:image/jpeg;base64,AB+/","data:image/jpeg;base64,",
  ];
  let ipN = 1;
  const runVial = async (image) => {
    const ip = `10.93.${Math.floor(ipN / 200) % 250}.${ipN % 200}`;
    ipN++;
    mockFetch(async () => okJson(JSON.stringify(
      { drugName: "Adrenaline", concentrationText: "1 mg/mL" })));
    const r = await aiHandler(ev({ task: "vial", image },
      { "x-nf-client-connection-ip": ip }));
    corpus++;
    let sent = null;
    if (fetchCalls.length) {
      const body = JSON.parse(fetchCalls[0].opts.body);
      sent = body.contents[0].parts[1].inline_data;
    }
    corpusPass++;
    return { status: r.statusCode, calls: fetchCalls.length, sent };
  };
  for (const image of cases) {
    const want = oracle(image);
    const got = await runVial(image);
    if (want === null) {
      assert.equal(got.status, 400, `vial refuse ${image}`);
      assert.equal(got.calls, 0, `vial refuse calls ${image}`);
    } else {
      assert.equal(got.status, 200, `vial accept ${image}`);
      assert.equal(got.sent.mime_type, want.mimeType);
      assert.equal(got.sent.data, want.data);
    }
  }
  const nearCap = await runVial(
    `data:image/jpeg;base64,${"A".repeat(8_900_000)}`);
  assert.equal(nearCap.status, 200, "vial near-cap accepted");
  assert.equal(nearCap.sent.data.length, 8_900_000);
  const huge = await runVial(
    `data:image/jpeg;base64,${"A".repeat(9_100_000)}`);
  assert.equal(huge.status, 413, "vial oversize 413");
  assert.equal(huge.calls, 0, "vial oversize calls");
});

console.log(results.join("\n"));
console.log(`\ncorpus: ${corpusPass}/${corpus} probes passed`);
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`${results.length - failed.length}/${results.length} tests passed`);
process.exit(failed.length || corpusPass !== corpus ? 1 : 0);
