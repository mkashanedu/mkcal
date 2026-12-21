/**
 * Loop 31C (labs/Lab Scan) — audit-labs 193/194 flag (reaudit-loop30-2)
 * vs labs-team 194/194 (reaudit-loop30-3), plus reaudit-loop30-3 §4
 * optional residuals.
 *
 * Root cause under test: sanitizeQueuedScan ran anchored base64
 * regexes over the WHOLE image/PDF data URL and only checked the
 * 14,000,000-char cap AFTER the regex. V8's irregexp execution on a
 * multi-MB string throws RangeError "Maximum call stack size
 * exceeded" depending on process state (deterministic in the full
 * audit-labs suite at the 15M oversize-PDF case, passing standalone;
 * --stack-size=8000 did not save the in-suite run), so an oversize
 * or near-cap payload could crash enqueue/load instead of being
 * refused/accepted. Fix: length cap first + linear manual base64
 * scan (no regex over payload-sized strings), same acceptance set.
 * Same class on the server: splitDataUrl/validBase64 regexes over
 * unbounded payloads before the size cap.
 * Optional §4 hardening: revoked rows proxy (Array.isArray throws),
 * lt junk key (inherited Object.prototype/function), hostile
 * speechSynthesis getters / junk speakText text.
 * No lab range/flag changed; the unverified entries stay labelled (11 since 2026-12-20 adult tumour-marker removal).
 * Run: TMPDIR=~/workspace/.tmp-fix31-c node tests/loop31c-labs.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop31c-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/labRanges.ts", "lib/labInterpret.ts", "lib/labSpeech.ts",
  "lib/labQueue.ts", "lib/labMutex.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
mkdirSync(join(outDir, "node_modules", "react-native"), { recursive: true });
writeFileSync(join(outDir, "node_modules", "react-native", "index.js"),
  "module.exports = { Platform: { OS: 'web' } };");
mkdirSync(join(outDir, "node_modules", "@react-native-async-storage", "async-storage"),
  { recursive: true });
writeFileSync(join(outDir, "node_modules", "@react-native-async-storage", "async-storage", "index.js"), `
  module.exports = { __esModule: true, default: {
    getItem: async (k) => { const s = globalThis.__labStore || {}; return k in s ? s[k] : null; },
    setItem: async (k, v) => { (globalThis.__labStore = globalThis.__labStore || {})[k] = v; },
    removeItem: async (k) => { if (globalThis.__labStore) delete globalThis.__labStore[k]; },
  } };`);
const require = createRequire(import.meta.url);
const R = require(join(outDir, "constants/labRanges.js"));
const SP = require(join(outDir, "lib/labSpeech.js"));
const Q = require(join(outDir, "lib/labQueue.js"));
const ts = require(join(appDir, "node_modules", "typescript"));
let cases = 0, viol = 0;
const violations = [];
const check = (c, m) => { cases++; if (!c) { viol++; if (violations.length < 40) violations.push(m); } };
const noThrow = (fn, m) => { try { return fn(); } catch (e) { check(false, `${m} threw ${e && e.name}: ${e && e.message}`); return undefined; } };
let seed = 0x31c31c;
const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed / 4294967296; };

// --- A: census + unverified 11 (2026-12-20: adult CEA/CA-125/CA 19-9/PSA removed) (unchanged, no invented ranges)
{
  const all = R.LAB_PANELS.flatMap(p => p.analytes.map(a => ({ panel: p, a })));
  const kinds = { numeric: 0, qualitative: 0, note: 0 };
  let unverified = [], composites = 0, maxPanel = 0;
  for (const p of R.LAB_PANELS) {
    maxPanel = Math.max(maxPanel, p.analytes.length);
    for (const a of p.analytes) {
      kinds[a.kind]++;
      if (a.unverified) unverified.push(a.id);
      for (const b of ["neonate", "infant", "child", "adolescent", "adult"])
        if (R.isSubAgeComposite(a, b)) composites++;
    }
  }
  assert.equal(R.LAB_PANELS.length, 22);
  assert.equal(all.length, 180);
  assert.deepEqual(kinds, { numeric: 123, qualitative: 41, note: 16 });
  assert.equal(maxPanel, 15);
  assert.equal(composites, 303 /* K3: K1 57 composites labelled every band */);
  assert.deepEqual(unverified.sort(), ["afp", "ag-ratio", "bhb", 
     "fluid-ada", "globulin", "il6", "pth", "spo2", "tsat", "vldl"]);
  for (const { a } of all) if (a.unverified)
    check(/UNVERIFIED/.test(a.source ?? ""), `A unverified label ${a.id}`);
  cases += 6;
  console.log(viol ? "FAIL 31C-A" : "PASS 31C-A census 22/180, 10 unverified labelled, 303 composites");
}

// --- B: queue sanitiser — acceptance set identical to the old regex
// oracle on small inputs; multi-MB inputs never throw (the 193/194 bug)
{
  const base = { id: "q1", ts: 2000, panelId: "cbc", band: "child", images: [] };
  const oldImageOk = (s) => {
    const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(s);
    return !!m && /^[A-Za-z0-9+/]+={0,2}$/.test(m[2]) &&
      m[2].length % 4 !== 1 && s.length <= 14_000_000;
  };
  const oldPdfOk = (s) => {
    const m = /^data:application\/pdf;base64,([A-Za-z0-9+/=]+)$/i.exec(s);
    return !!m && /^[A-Za-z0-9+/]+={0,2}$/.test(m[1]) &&
      m[1].length % 4 !== 1 && s.length <= 14_000_000;
  };
  const imgPrefixes = ["data:image/jpeg;base64,", "data:image/png;base64,",
    "data:image/webp;base64,", "DATA:IMAGE/JPEG;BASE64,", "Data:Image/Png;Base64,",
    "data:image/svg+xml;base64,", "data:image/gif;base64,", "data:image/jpeg,",
    "data:image/jpeg;charset=utf-8;base64,", "data:image/jpeg;base64",
    "data:image/jpegg;base64,", "data:application/pdf;base64,", "", "AAAA"];
  const pdfPrefixes = ["data:application/pdf;base64,", "DATA:APPLICATION/PDF;BASE64,",
    "data:application/pdf,", "data:application/x-pdf;base64,",
    "data:image/png;base64,", "", "data:application/pdf;base64"];
  const alphabet = "ABCabc012+/=!- \n\t";
  const randPayload = () => {
    const n = Math.floor(rnd() * 14);
    let s = "";
    for (let i = 0; i < n; i++) s += alphabet[Math.floor(rnd() * alphabet.length)];
    return s;
  };
  for (let i = 0; i < 20000; i++) {
    const s = imgPrefixes[Math.floor(rnd() * imgPrefixes.length)] + randPayload();
    const got = noThrow(() => Q.sanitizeQueuedScan({ ...base, images: [s] }, 2000),
      `B image fuzz ${JSON.stringify(s)}`);
    check((got !== null && got !== undefined) === oldImageOk(s),
      `B image equivalence ${JSON.stringify(s)} got=${!!got} want=${oldImageOk(s)}`);
  }
  for (let i = 0; i < 20000; i++) {
    const s = pdfPrefixes[Math.floor(rnd() * pdfPrefixes.length)] + randPayload();
    const got = noThrow(() => Q.sanitizeQueuedScan({ ...base, images: [], pdf: s }, 2000),
      `B pdf fuzz ${JSON.stringify(s)}`);
    check((got !== null && got !== undefined) === oldPdfOk(s),
      `B pdf equivalence ${JSON.stringify(s)} got=${!!got} want=${oldPdfOk(s)}`);
  }
  // Padding placement / length-mod-4 directed cases
  for (const p of ["A", "AA", "AAA", "AAAA", "AAAAA", "AA==", "AAA=", "A===", "====",
    "AA=A", "=AAA", "AA==AA", "QUJD", "QUJDRA==", "QUJDRA=", "QUJDRA"]) {
    const img = `data:image/png;base64,${p}`;
    check(!!Q.sanitizeQueuedScan({ ...base, images: [img] }, 2000) === oldImageOk(img),
      `B pad image ${p}`);
    const pdf = `data:application/pdf;base64,${p}`;
    check(!!Q.sanitizeQueuedScan({ ...base, images: [], pdf }, 2000) === oldPdfOk(pdf),
      `B pad pdf ${p}`);
  }
  // The exact audit-labs failure shape + neighbours, at scale:
  // oversize refused (null), at-cap accepted, never a RangeError.
  const bigPdf = "data:application/pdf;base64," + "A".repeat(15_000_000);
  check(noThrow(() => Q.sanitizeQueuedScan(
    { id: "x", ts: Date.now(), panelId: "cbc", band: "child", images: [], pdf: bigPdf }),
    "B 15M pdf") === null, "B 15M pdf refused");
  const bigImg = "data:image/png;base64," + "A".repeat(15_000_000);
  check(noThrow(() => Q.sanitizeQueuedScan(
    { id: "x", ts: Date.now(), panelId: "cbc", band: "child", images: [bigImg] }),
    "B 15M image") === null, "B 15M image refused");
  for (const [label, prefix, isPdf] of [
    ["pdf", "data:application/pdf;base64,", true],
    ["jpeg", "data:image/jpeg;base64,", false],
    ["png", "data:image/png;base64,", false],
  ]) {
    // payload length chosen so total == cap exactly (payload %4 != 1)
    let payloadLen = 14_000_000 - prefix.length;
    if (payloadLen % 4 === 1) payloadLen -= 1;
    const atCap = prefix + "A".repeat(payloadLen);
    const entry = isPdf
      ? { id: "x", ts: Date.now(), panelId: "cbc", band: "child", images: [], pdf: atCap }
      : { id: "x", ts: Date.now(), panelId: "cbc", band: "child", images: [atCap] };
    check(noThrow(() => Q.sanitizeQueuedScan(entry), `B at-cap ${label}`) !== null &&
      Q.sanitizeQueuedScan(entry) !== undefined, `B at-cap ${label} accepted (${atCap.length})`);
    const over = prefix + "A".repeat(payloadLen + 4);
    const overEntry = isPdf ? { ...entry, pdf: over } : { ...entry, images: [over] };
    check(noThrow(() => Q.sanitizeQueuedScan(overEntry), `B over-cap ${label}`) === null,
      `B over-cap ${label} refused`);
    // garbage at the very end of a near-cap payload still rejects
    const tail = prefix + "A".repeat(payloadLen - 1) + "!";
    const tailEntry = isPdf ? { ...entry, pdf: tail } : { ...entry, images: [tail] };
    check(noThrow(() => Q.sanitizeQueuedScan(tailEntry), `B tail-garbage ${label}`) === null,
      `B tail-garbage ${label} refused`);
  }
  // 3 near-cap images: total > 28M refuses (existing rule, no throw)
  const img14 = "data:image/jpeg;base64," + "A".repeat(13_999_900);
  check(noThrow(() => Q.sanitizeQueuedScan(
    { ...base, images: [img14, img14, img14] }, 2000), "B 3x14M") === null,
    "B 3x14M total refused");
  console.log(viol ? "FAIL 31C-B" : "PASS 31C-B queue sanitiser equivalence + multi-MB no-throw");
}

// --- B2: enqueue path (the audit-labs 6C-W2/W3 shape) end to end
await (async () => {
  globalThis.__labStore = {};
  const imgUrl = "data:image/png;base64,AAAA";
  const entry = (panelId) => ({ panelId, band: "child", images: [imgUrl] });
  const [r1, r2] = await Promise.all([
    Q.enqueueScanChecked(entry("cbc")), Q.enqueueScanChecked(entry("lft"))]);
  check(r1.ok && r2.ok, "B2 concurrent enqueues ok");
  check((await Q.loadQueueResult()).items.length === 2, "B2 queue holds 2");
  const bigPdf = "data:application/pdf;base64," + "A".repeat(15_000_000);
  let over;
  try {
    over = await Q.enqueueScanChecked({ panelId: "cbc", band: "child", images: [], pdf: bigPdf });
  } catch (e) {
    check(false, `B2 oversize enqueue threw ${e.name}: ${e.message}`);
  }
  check(over && over.ok === false && over.reason === "invalid",
    `B2 oversize pdf refused invalid, got ${JSON.stringify(over && { ok: over.ok, reason: over.reason })}`);
  check((await Q.loadQueueResult()).items.length === 2, "B2 queue still holds 2");
  // a valid multi-MB pdf enqueues and loads back (near-cap path)
  globalThis.__labStore = {};
  const pdf10 = "data:application/pdf;base64," + "A".repeat(10_000_000);
  let ok10;
  try {
    ok10 = await Q.enqueueScanChecked({ panelId: "cbc", band: "child", images: [], pdf: pdf10 });
  } catch (e) {
    check(false, `B2 10M enqueue threw ${e.name}: ${e.message}`);
  }
  check(ok10 && ok10.ok === true, "B2 10M pdf enqueued");
  const loaded = await Q.loadQueueResult();
  check(loaded.items.length === 1 && loaded.items[0].pdf === pdf10,
    "B2 10M pdf loads back intact");
  globalThis.__labStore = {};
  console.log(viol ? "FAIL 31C-B2" : "PASS 31C-B2 enqueue oversize refused, 10M round-trips");
})();

// --- C: server lab-scan — same regex-before-cap class, status preserved
await (async () => {
  process.env.GEMINI_API_KEY = "loop31c-dummy";
  const { handler } = require(join(here, "..", "netlify", "functions", "lab-scan.js"));
  // v1 2026-12-21: default OFF proven, then env on for engine semantics.
  delete process.env.AI_PHOTO_FEATURES_ENABLED;
  check((await handler({ httpMethod: "POST", headers: {}, body: "{}" })).statusCode === 410,
    "C lab-scan disabled default -> 410");
  process.env.AI_PHOTO_FEATURES_ENABLED = "true";
  global.fetch = async () => ({
    status: 200, ok: true,
    json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(
      { detectedPanel: "cbc", values: {}, uncertain: [] }) }] } }] }),
  });
  const analytes = [{ key: "cbc:hb", name: "Hb", unit: "g/dL", kind: "numeric" }];
  const call = async (body) => {
    try {
      return await handler({ httpMethod: "POST", headers: {}, body: JSON.stringify(body) });
    } catch (e) {
      check(false, `C handler threw ${e.name}: ${e.message}`);
      return { statusCode: 0 };
    }
  };
  const bigPdf = "data:application/pdf;base64," + "A".repeat(15_000_000);
  check((await call({ pdf: bigPdf, panel: "cbc", analytes })).statusCode === 413,
    "C oversize valid pdf -> 413");
  const bigGarbage = "data:application/pdf;base64," + "!".repeat(15_000_000);
  check((await call({ pdf: bigGarbage, panel: "cbc", analytes })).statusCode === 400,
    "C oversize garbage pdf -> 400");
  const bigImg = "data:image/png;base64," + "A".repeat(15_000_000);
  check((await call({ image: bigImg, panel: "cbc", analytes })).statusCode === 413,
    "C oversize valid image -> 413");
  // directed splitDataUrl / validBase64 semantics (pre-fix behaviour)
  // 422 = reached upstream, mock extraction empty (EMPTY_SCAN) —
  // i.e. the payload shape was ACCEPTED, unlike the 400 refusals.
  const directed = [
    [{ image: "data:image/jpeg;base64,AAAA" }, 422, "jpeg data url"],
    [{ image: "AAAA" }, 422, "raw base64"],
    [{ image: "data:IMAGE/JPEG;base64,AAAA" }, 422, "mime case-insensitive at caller"],
    [{ image: "DATA:image/jpeg;base64,AAAA" }, 400, "DATA: prefix not split"],
    [{ image: "data:image/jpeg;BASE64,AAAA" }, 400, ";BASE64, not split"],
    [{ image: "data:image/svg+xml;base64,AAAA" }, 400, "svg refused"],
    [{ image: "data:image/jpeg;charset=utf-8;base64,AAAA" }, 400, "charset param not split"],
    [{ image: "data:image/jpeg;base64,QU JD" }, 400, "space + len%4==1"],
    [{ image: "data:image/jpeg;base64,QUJD RA==" }, 400, "space len%4==1"],
    [{ image: "data:image/jpeg;base64,QUJDRA==  " }, 422, "trailing spaces stripped"],
    [{ image: "data:image/jpeg;base64,QQ==QQ" }, 400, "pad mid-payload"],
    [{ image: "data:image/jpeg;base64,QQ=" }, 400, "len%4==1 pad"],
    [{ pdf: "data:application/pdf;base64,AAAA" }, 422, "pdf data url"],
    [{ pdf: "AAAA" }, 422, "pdf raw base64"],
    [{ pdf: "data:image/png;base64,AAAA" }, 400, "pdf wrong mime"],
  ];
  for (const [body, want, label] of directed) {
    const r = await call({ ...body, panel: "cbc", analytes });
    check(r.statusCode === want, `C ${label}: got ${r.statusCode} want ${want}`);
  }
  console.log(viol ? "FAIL 31C-C" : "PASS 31C-C server oversize 413/400, split semantics preserved");
})();

// --- D: reaudit-loop30-3 §4 optional residuals
{
  // §4.1 revoked rows proxy: spoken unreadable, never throw/all-normal
  const rev = Proxy.revocable([], {});
  rev.revoke();
  const spokenRev = noThrow(() => SP.buildSpokenSummary(
    { panelTitle: "CBC", rows: rev.proxy }), "D revoked rows");
  check(typeof spokenRev === "string" &&
    spokenRev.includes("could not be read") &&
    !spokenRev.includes("All entered values") &&
    !spokenRev.includes("No values were entered"),
    `D revoked rows unreadable -> ${spokenRev}`);
  const revOpts = Proxy.revocable({}, {});
  revOpts.revoke();
  check(typeof noThrow(() => SP.buildSpokenSummary(revOpts.proxy), "D revoked opts") === "string",
    "D revoked opts spoken");
  const revRow = Proxy.revocable({ name: "Hb", display: "9", flag: "low" }, {});
  revRow.revoke();
  const spokenRevRow = noThrow(() => SP.buildSpokenSummary(
    { panelTitle: "CBC", rows: [revRow.proxy] }), "D revoked row");
  check(typeof spokenRevRow === "string" && !spokenRevRow.includes("All entered values"),
    `D revoked row not all-normal -> ${spokenRevRow}`);
  // absurd rows length: unreadable, not a hang/OOM loop
  const spokenHuge = noThrow(() => SP.buildSpokenSummary(
    { panelTitle: "CBC", rows: new Array(1_000_000) }), "D huge sparse rows");
  check(typeof spokenHuge === "string" && spokenHuge.length < 1000 &&
    !spokenHuge.includes("All entered values"),
    `D huge sparse rows bounded -> len ${spokenHuge && spokenHuge.length}`);

  // §4.3 hostile speechSynthesis getters + junk text
  const savedSynth = Object.getOwnPropertyDescriptor(globalThis, "speechSynthesis");
  const savedUtt = Object.getOwnPropertyDescriptor(globalThis, "SpeechSynthesisUtterance");
  const restore = () => {
    if (savedSynth) Object.defineProperty(globalThis, "speechSynthesis", savedSynth);
    else delete globalThis.speechSynthesis;
    if (savedUtt) Object.defineProperty(globalThis, "SpeechSynthesisUtterance", savedUtt);
    else delete globalThis.SpeechSynthesisUtterance;
  };
  try {
    Object.defineProperty(globalThis, "speechSynthesis", {
      configurable: true,
      get() { throw new Error("hostile getter"); },
    });
    check(noThrow(() => SP.speechSynthesisSupported(), "D supported hostile") === false,
      "D supported hostile getter -> false");
    check(noThrow(() => SP.speakText("hello"), "D speak hostile") === false,
      "D speak hostile getter -> false");
    check(noThrow(() => SP.stopSpeaking(), "D stop hostile") === undefined,
      "D stop hostile getter -> no-op");
    check(noThrow(() => SP.isSpeaking(), "D isSpeaking hostile") === false,
      "D isSpeaking hostile getter -> false");

    // throwing speaking/pending getters
    Object.defineProperty(globalThis, "speechSynthesis", {
      configurable: true,
      value: {
        cancel() {}, speak() {}, getVoices: () => [],
        get speaking() { throw new Error("hostile speaking"); },
        get pending() { throw new Error("hostile pending"); },
      },
    });
    check(noThrow(() => SP.isSpeaking(), "D isSpeaking throwing props") === false,
      "D isSpeaking throwing speaking -> false");
    check(noThrow(() => SP.speechSynthesisSupported(), "D supported fake") === true,
      "D supported fake synth -> true");

    // junk text never reaches the utterance constructor
    let uttered = null;
    globalThis.SpeechSynthesisUtterance = class { constructor(t) { uttered = t; } };
    for (const junk of [Symbol("x"), null, undefined, {}, [], 42, true]) {
      uttered = null;
      check(noThrow(() => SP.speakText(junk), `D speak junk ${String(junk)}`) === false &&
        uttered === null, `D speak junk ${String(junk)} refused pre-utterance`);
    }
    // valid path still speaks, English voice preferred, junk voices safe
    let spokenU = null, cancelled = 0;
    Object.defineProperty(globalThis, "speechSynthesis", {
      configurable: true,
      value: {
        cancel() { cancelled++; },
        speak(u) { spokenU = u; },
        getVoices: () => [null, { lang: 42 }, { lang: "fr-FR" }, { lang: "en-GB" }],
        speaking: false, pending: false,
      },
    });
    check(noThrow(() => SP.speakText("Lab result."), "D speak valid") === true &&
      spokenU && uttered === "Lab result." && spokenU.voice &&
      spokenU.voice.lang === "en-GB" && cancelled === 1,
      "D speak valid with en-GB voice among junk voices");
    Object.defineProperty(globalThis, "speechSynthesis", {
      configurable: true,
      value: {
        cancel() {}, speak(u) { spokenU = u; },
        getVoices: () => null, speaking: true, pending: false,
      },
    });
    check(noThrow(() => SP.speakText("again"), "D getVoices null") === true,
      "D getVoices null still speaks");
    check(noThrow(() => SP.isSpeaking(), "D isSpeaking true") === true,
      "D isSpeaking true");
  } finally {
    restore();
  }
  console.log(viol ? "FAIL 31C-D" : "PASS 31C-D revoked proxy + speechSynthesis hardening");
}

// --- E: lt junk key (§4.2) + all real keys intact
{
  const src = readFileSync(join(appDir, "lib/labI18n.ts"), "utf8");
  const js = ts.transpileModule(src, {
    compilerOptions: { target: ts.ScriptTarget.ES2021, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const mod = { exports: {} };
  new Function("require", "exports", "module", js)(() => ({}), mod.exports, mod);
  const lt = mod.exports.lt;
  check(typeof lt === "function", "E lt exported");
  // every union key resolves to a clean non-empty string
  const union = [...src.matchAll(/"([A-Za-z]+)"/g)].map(m => m[1]);
  const keys = [...new Set(union)].filter(k =>
    new RegExp(`^\\s{2}${k}:`, "m").test(src));
  check(keys.length === 124, `E census 124 keys, got ${keys.length}`);
  for (const k of keys) {
    const v = noThrow(() => lt("en", k), `E lt ${k}`);
    check(typeof v === "string" && v.length > 0, `E lt ${k} non-empty`);
    check(lt("ur", k) === v, `E lt ur==en ${k}`);
  }
  for (const junk of ["bogus", "__proto__", "constructor", "toString",
    "hasOwnProperty", "valueOf", "", null, undefined, 0, 42, true,
    Symbol("x"), {}, [], 10n]) {
    const v = noThrow(() => lt("en", junk), `E lt junk ${String(junk)}`);
    check(v === "", `E lt junk ${String(junk)} -> ${JSON.stringify(v)} (want "")`);
  }
  check(lt("en", "flagBorderline") === "Borderline", "E flagBorderline exact");
  check(lt("en", "flagCensored") === "CENSORED — bound only", "E flagCensored exact");
  check(lt("en", "flagNoRef") === "NO REF", "E flagNoRef exact");
  console.log(viol ? "FAIL 31C-E" : "PASS 31C-E lt junk key -> \"\", 124 keys intact");
}

// --- F: valid speech byte-preserved
{
  const tail = "Decision support only — verify against the printed report.";
  const row = (flag, extra = {}) => ({ name: "Potassium", display: "6.1 mmol/L", flag, ...extra });
  const spoken = (rows, firstNote) => SP.buildSpokenSummary(
    { panelTitle: "Electrolytes", rows, firstNote });
  check(spoken([row("normal")]) ===
    `Lab result. Electrolytes. All entered values are within the reference range. ${tail}`,
    "F exact all-normal");
  check(spoken([]) === `Lab result. Electrolytes. No values were entered. ${tail}`,
    "F exact empty");
  check(spoken([row("high")]) ===
    `Lab result. Electrolytes. Potassium: 6.1 mmol/L — high. ${tail}`, "F exact high");
  check(spoken([row("normal", { alert: true })]) ===
    `Lab result. Electrolytes. Potassium: 6.1 mmol/L — alert. ${tail}`,
    "F exact alert+normal");
  console.log(viol ? "FAIL 31C-F" : "PASS 31C-F valid speech preserved");
}

console.log(`loop31c: ${cases} cases, ${viol} violations`);
if (viol) { console.error(violations.join("\n")); process.exit(1); }
