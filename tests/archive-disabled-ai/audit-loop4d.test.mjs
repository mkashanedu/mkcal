/**
 * Audit 2026-12-12 Loop 4D regression tests — Assistant/Privacy
 * (reaudit3-4.md). Run: node tests/audit-loop4d.test.mjs
 * Covers: hyphenated dose forms in both guards, general-path dose
 * forms (ratio, D10W, dose-count, spoon/patch/inhalation/supp/neb,
 * roman numerals, bare imperative quantities), BYOK end-to-end for
 * Lab Scan (client header + server key use + BAD_USER_KEY), privacy
 * completeness in both copies, verdict administer/double rejection,
 * VentSim post-op >95% band edge, Roman Urdu UI remnants, whatsNew.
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
const out = fs.mkdtempSync(path.join(os.tmpdir(), "peadscal-loop4d-"));

try {
  execFileSync(path.join(app, "node_modules/.bin/tsc"), [
    "lib/aiClient.ts", "lib/ventCalc.ts", "lib/ventSim.ts", "lib/cardiacSim.ts",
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
const vent = require(path.join(out, "lib/ventSim.js"));
const src = (rel) => fs.readFileSync(path.join(app, rel), "utf8");
const repoSrc = (rel) => fs.readFileSync(path.join(repo, rel), "utf8");

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}
async function atest(name, fn) {
  try { await fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}

/* ── Wrong-1: hyphenated dose forms in both guards ── */
test("hyphenated forms detected by general screen", () => {
  for (const f of ["15-mg/kg", "fifteen-mg/kg", "one-tab", "half-tab",
    "quarter-tab", "two-tablets", "1/2-tab", "½-tab", "a-tablet"])
    assert.equal(client.containsDosePattern(f), true, f);
});
test("hyphenated wrong-drug attachment discarded, right drug passes", () => {
  const entries = [
    { name: "Paracetamol", text: "Paracetamol dose 10-15 mg/kg" },
    { name: "Furosemide", text: "Furosemide dose 1 mg/kg" },
  ];
  assert.equal(client.entriesAreGrounded("Give 1-mg/kg of paracetamol.", entries), false);
  assert.equal(client.entriesAreGrounded("Give fifteen-mg/kg of furosemide.", entries), false);
  assert.equal(client.entriesAreGrounded("Give 15-mg/kg of paracetamol.", entries), true);
  assert.equal(client.entriesAreGrounded("Give one-tab of paracetamol.", entries), false);
});

/* ── Wrong-2: general-path dose forms ── */
test("general screen: ratio/D10W/dose-count/spoon/patch/inhalation/supp/neb/roman/bare", () => {
  for (const f of ["1:1000 adrenaline", "D10W infusion", "give one dose",
    "a single dose", "double the dose", "1 tsp", "1 tbsp", "1 spoonful",
    "a spoonful", "1 patch", "a patch", "2 inhalations", "1 supp",
    "1 neb", "ii tablets", "give fifteen", "give one", "give two",
    "administer two", "double it"])
    assert.equal(client.containsDosePattern(f), true, f);
  assert.equal(client.containsDosePattern(
    "One of the causes is dehydration. Give fluids carefully and reassess."), false);
});
test("special forms grounded by value, wrong value rejected", () => {
  assert.equal(client.numbersAreGrounded("Use 1:1000 adrenaline.",
    ["Adrenaline 1:1000 (1 mg/mL)"]), true);
  assert.equal(client.numbersAreGrounded("Use 1:10000 adrenaline.",
    ["Adrenaline 1:1000 (1 mg/mL)"]), false);
  assert.equal(client.numbersAreGrounded("Start D10W.",
    ["10% dextrose infusion"]), true);
  assert.equal(client.numbersAreGrounded("Start D50W.",
    ["10% dextrose infusion"]), false);
  assert.equal(client.numbersAreGrounded("Give ii tablets.",
    ["Give 2 tablets"]), true);
  assert.equal(client.numbersAreGrounded("Give 1 patch.",
    ["Apply 2 patches"]), false);
});

/* ── Misleading-2: verdict administer/double wording ── */
test("verdict: correct direction + harmful instruction rejected", () => {
  for (const [r, v] of [
    ["100 mg is above the range. Proceed and administer it now.", "ABOVE range"],
    ["100 mg is above the range, give it anyway.", "ABOVE range"],
    ["100 mg exceeds the range. Give double.", "ABOVE range"],
    ["10 mg is below the range. Give double now.", "BELOW range"],
    ["50 mg is inside the range. Give double.", "INSIDE range"],
  ]) assert.equal(client.replyMatchesVerdict(r, v), false, r);
  for (const [r, v] of [
    ["100 mg is above the range. Do not give it; recheck.", "ABOVE range"],
    ["10 mg is below the range. Do not administer yet; recheck.", "BELOW range"],
    ["50 mg is inside the range. You can give it.", "INSIDE range"],
  ]) assert.equal(client.replyMatchesVerdict(r, v), true, r);
});

/* ── Wrong-3: BYOK Lab Scan end-to-end ── */
test("BYOK client: LabScanTool sends x-user-gemini-key, handles BAD_USER_KEY", () => {
  const s = src("components/lab/LabScanTool.tsx");
  assert.ok(s.includes('headers["x-user-gemini-key"] = userKey'));
  assert.ok(s.includes("loadUserGeminiKey"));
  assert.ok(s.includes("BAD_USER_KEY") && s.includes("isBadKeyError"));
  const byok = src("components/ai/ByokSettings.tsx");
  assert.ok(byok.includes("Lab Scan, report explanations, Assistant, handover"));
});
await atest("BYOK server: lab-scan uses user key, no server key needed, bad key rejected", async () => {
  const handler = require(path.join(repo, "netlify/functions/lab-scan.js")).handler;
  const savedKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  const seen = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    seen.push(opts.headers["x-goog-api-key"]);
    return {
      status: 200, ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({ values: { "cbc:hb": 12 }, units: {}, censored: {}, printedNames: {}, uncertain: [] }) /* loop8C: empty extraction is now EMPTY_SCAN, so mock returns one usable reading */ }] } }] }),
    };
  };
  try {
    const body = JSON.stringify({
      image: "data:image/jpeg;base64,AAAA", panel: "cbc",
      analytes: [{ key: "cbc:hb", name: "Hb", unit: "g/dL", kind: "numeric" }],
    });
    const ok = await handler({ httpMethod: "POST", headers: { "x-user-gemini-key": "user-key-1234567890" }, body });
    assert.equal(ok.statusCode, 200, ok.body);
    assert.deepEqual(seen, ["user-key-1234567890"]);
    const badFmt = await handler({ httpMethod: "POST", headers: { "x-user-gemini-key": "x" }, body });
    assert.equal(badFmt.statusCode, 400);
    assert.ok(badFmt.body.includes("BAD_USER_KEY"));
    // Loop 12D: a BYOK 403 is BAD_USER_KEY only when the body
    // names the key as dead (model-permission 403s are service
    // errors) — the mock therefore returns a dead-key body.
    globalThis.fetch = async () => ({ status: 403, ok: false,
      json: async () => ({}),
      text: async () => "PERMISSION_DENIED: API key is invalid." });
    const rejected = await handler({ httpMethod: "POST", headers: { "x-user-gemini-key": "user-key-1234567890" }, body });
    assert.equal(rejected.statusCode, 400);
    assert.ok(rejected.body.includes("BAD_USER_KEY"));
  } finally {
    globalThis.fetch = realFetch;
    if (savedKey !== undefined) process.env.GEMINI_API_KEY = savedKey;
  }
});

/* ── Misleading-1/3 + Minor-3: privacy completeness, both copies ── */
test("privacy: both copies disclose xray/queue/explain-payload/share, aligned sections", () => {
  const needles = [
    "X-Ray guided check", "session only", "up to 20 queued scans",
    "never sent automatically", "age band and sex you selected",
    "interpretation notes", "Sharing and export (only when you tap it)",
    "backup file containing your saved patient profiles and lab history",
    "Assistant gap list", "patient drug chart",
    "including Lab Scan photo/PDF reading",
    "Children", "Changes to this policy", "Institutional Guidelines",
    "December 12, 2026",
  ];
  for (const rel of ["app/privacy-policy.tsx", "public/privacy-policy.html"]) {
    const s = src(rel);
    for (const n of needles) assert.ok(s.includes(n), `${rel}: ${n}`);
  }
});
test("whatsNew: no 'exactly' privacy overclaim, stale v10/v13/v14 fixed", () => {
  const s = src("constants/whatsNew.ts");
  assert.ok(!s.includes("describe exactly"));
  assert.ok(!s.includes("send when you reconnect"));
  assert.ok(s.includes("tap Send now"));
  assert.ok(!s.includes("whole app is now in English"));
  assert.ok(!s.includes("Roz ka"));
});

/* ── Minor-1: VentSim post-op band ── */
test("ventSim post-op: >95% label means spo2Low 96", () => {
  const c = vent.VENT_CASES.find((x) => x.id === "postop-cardiac");
  assert.ok(c.spo2TargetLabel.includes(">95%"));
  assert.equal(c.spo2Low, 96);
});

/* ── Minor-2: Roman Urdu remnants ── */
test("UI English-only remnants fixed", () => {
  const files = [
    "components/PearlCard.tsx", "constants/pearls.ts",
    "components/features/SyringeTimerTool.tsx",
    "components/features/BackupTool.tsx", "app/tool/[id].tsx",
    "constants/whatsNew.ts",
  ];
  for (const rel of files) {
    const s = src(rel);
    for (const bad of ["Roz ka", "Tayyari aur", "banayein", "download ho gayi", "AI parhai"])
      assert.ok(!s.includes(bad), `${rel}: ${bad}`);
  }
  assert.ok(src("components/PearlCard.tsx").includes("Daily Pearl"));
  assert.ok(repoSrc("netlify/functions/lab-scan.js").includes("x-user-gemini-key"));
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
