/**
 * Loop 32C (labs/Lab Scan) — reaudit-loop31-3 §4 optional residuals:
 *  1. Hostile queue-entry shapes threw out of sanitizeQueuedScan
 *     (revoked entry proxy, throwing id/images getters, revoked
 *     images proxy). Fix: snapshot each field once inside a try —
 *     hostile entry reads as invalid (null), never throws, and a
 *     changing getter cannot swap a validated field for an
 *     unvalidated one. Immediate deref-before-sanitise callers
 *     (queuedScansSamePayload, restore) are likewise safe.
 *  2. Sparse spoken bound: exactly 10,000 sparse rows built a
 *     1,170,075-char summary. Fix: rows bound 200 (> 180 total
 *     analytes, >13x the largest panel of 15), at most 30
 *     abnormal/unflagged rows enumerated with an honest remainder
 *     count, caution name lists capped, absurdly long
 *     title/name/display/note fields spoken as unreadable/too-long
 *     instead of verbatim — total summary length is bounded.
 *     Legitimate panel speech (<=15 rows) is byte-preserved.
 *  3. Hostile voices array: getVoices() proxy with a throwing
 *     length getter made speakText return false without speaking.
 *     Fix: voice selection/assignment failure falls back to the
 *     default voice and still speaks; scan is capped.
 * Cross-team note only (NOT edited here, D/guard domain):
 * netlify/functions/ai.js splitDataUrl still regexes the vial
 * photo payload under its 9,000,000-char hard cap — same V8
 * irregexp class closed labs-side in loop31; flagged in
 * fix32-C-labs.md for the guard team.
 * No lab range/flag changed; the unverified entries stay labelled (11 since 2026-12-20 adult tumour-marker removal).
 * Run: TMPDIR=~/workspace/.tmp-fix32-c node tests/loop32c-labs.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop32c-"));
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
let cases = 0, viol = 0;
const violations = [];
const check = (c, m) => { cases++; if (!c) { viol++; if (violations.length < 40) violations.push(m); } };
const noThrow = (fn, m) => { try { return fn(); } catch (e) { check(false, `${m} threw ${e && e.name}: ${e && e.message}`); return undefined; } };
let seed = 0x32c32c;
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
  console.log(viol ? "FAIL 32C-A" : "PASS 32C-A census 22/180, 10 unverified labelled, 303 composites");
}

// --- B: hostile queue entry — invalid (null), never throw, snapshot-once
await (async () => {
  const img = "data:image/png;base64,AAAA";
  const pdf = "data:application/pdf;base64,AAAA";
  const base = { id: "q1", ts: 2000, panelId: "cbc", band: "child", sex: "female",
    patientLabel: "Bed 4", images: [img] };
  // Valid entry preserved exactly. (2026-12-26 exact-age: sanitizer
  // always carries ageDays — undefined for a legacy band-only entry,
  // same as pdf: undefined; identity checks treat it as no exact age.)
  assert.deepEqual(Q.sanitizeQueuedScan(base, 2000),
    { id: "q1", ts: 2000, panelId: "cbc", band: "child", sex: "female",
      patientLabel: "Bed 4", ageDays: undefined, images: [img], pdf: undefined });
  cases++;

  const revoked = (target) => { const r = Proxy.revocable(target, {}); r.revoke(); return r.proxy; };
  const hostile = [
    ["revoked entry", revoked({ ...base })],
    ["revoked images", { ...base, images: revoked([img]) }],
    ["revoked pdf-entry", { ...base, images: [], pdf: revoked({}) }],
  ];
  for (const field of ["id", "ts", "sex", "band", "panelId", "images", "pdf", "patientLabel"]) {
    const e = { ...base };
    Object.defineProperty(e, field, { enumerable: true,
      get() { throw new Error(`hostile ${field}`); } });
    hostile.push([`throwing ${field} getter`, e]);
  }
  // images array proxy: throwing length / element / iterator traps
  hostile.push(["images length trap", { ...base, images: new Proxy([img], {
    get(t, k) { if (k === "length") throw new Error("length"); return t[k]; } }) }]);
  hostile.push(["images element trap", { ...base, images: new Proxy([img], {
    get(t, k) { if (k === "0") throw new Error("element"); return t[k]; } }) }]);
  const evilArr = [img];
  Object.defineProperty(evilArr, "0", { get() { throw new Error("element getter"); } });
  hostile.push(["images element getter", { ...base, images: evilArr }]);
  for (const [label, entry] of hostile) {
    const got = noThrow(() => Q.sanitizeQueuedScan(entry, 2000), `B ${label}`);
    check(got === null, `B ${label} -> null, got ${JSON.stringify(got)}`);
  }
  // Junk `now` (incl. hostile coercion) refuses, never throws/accepts.
  for (const now of [NaN, Infinity, -Infinity, null, "2000", {}, [],
    { valueOf() { throw new Error("valueOf"); } }, Symbol("n"), 10n]) {
    const got = noThrow(() => Q.sanitizeQueuedScan(base, now), `B now=${String(now)}`);
    check(got === null, `B now=${String(now)} -> null, got ${JSON.stringify(got)}`);
  }
  // Changing getters: the VALIDATED snapshot is what is stored —
  // a second read must never substitute an unvalidated value.
  const changing = (field, first, later, extra = {}) => {
    let reads = 0;
    const e = { ...base, ...extra };
    Object.defineProperty(e, field, { enumerable: true,
      get() { return reads++ === 0 ? first : later; } });
    return e;
  };
  let got = noThrow(() => Q.sanitizeQueuedScan(
    changing("id", "q1", "x".repeat(500)), 2000), "B changing id");
  check(got && got.id === "q1", `B changing id stores validated snapshot -> ${got && got.id}`);
  got = noThrow(() => Q.sanitizeQueuedScan(
    changing("pdf", pdf, "data:application/pdf;base64,!!!!", { images: [] }), 2000),
    "B changing pdf");
  check(got && got.pdf === pdf, "B changing pdf stores validated snapshot");
  got = noThrow(() => Q.sanitizeQueuedScan(
    changing("images", [img], ["not-a-data-url"]), 2000), "B changing images");
  check(got && got.images.length === 1 && got.images[0] === img,
    "B changing images stores validated snapshot");
  got = noThrow(() => Q.sanitizeQueuedScan(
    changing("band", "child", "banana"), 2000), "B changing band");
  check(got && got.band === "child", "B changing band stores validated snapshot");
  const changingEl = [];
  let elReads = 0;
  Object.defineProperty(changingEl, "0", { enumerable: true,
    get() { return elReads++ === 0 ? img : "not-a-data-url"; } });
  changingEl.length = 1;
  got = noThrow(() => Q.sanitizeQueuedScan({ ...base, images: changingEl }, 2000),
    "B changing element");
  check(got && got.images[0] === img, "B changing element stores validated snapshot");

  // Immediate callers that dereferenced the entry before sanitising.
  check(noThrow(() => Q.queuedScansSamePayload(revoked({ ...base }), base),
    "B samePayload revoked") === false, "B samePayload revoked -> false");
  check(noThrow(() => Q.queuedScansSamePayload(base, revoked({ ...base })),
    "B samePayload revoked b") === false, "B samePayload revoked b -> false");
  const evilTs = { ...base };
  Object.defineProperty(evilTs, "ts", { get() { throw new Error("ts"); } });
  check(noThrow(() => Q.queuedScansSamePayload(evilTs, base),
    "B samePayload throwing ts") === false, "B samePayload throwing ts -> false");
  check(Q.queuedScansSamePayload(base, { ...base }) === true,
    "B samePayload identical valid -> true");
  globalThis.__labStore = {};
  let restore;
  try {
    restore = await Q.restoreQueuedScanChecked(revoked({ ...base, ts: Date.now() }));
  } catch (e) { check(false, `B restore revoked rejected ${e.name}: ${e.message}`); }
  check(restore && restore.ok === false && restore.reason === "invalid",
    `B restore revoked -> invalid, got ${JSON.stringify(restore && { ok: restore.ok, reason: restore.reason })}`);
  try {
    restore = await Q.restoreQueuedScanChecked(evilTs);
  } catch (e) { check(false, `B restore throwing ts rejected ${e.name}: ${e.message}`); }
  check(restore && restore.ok === false,
    `B restore throwing ts -> refused, got ${JSON.stringify(restore && { ok: restore.ok, reason: restore.reason })}`);

  // Fuzz: random junk fields / proxies never throw; any accepted
  // entry re-sanitises to itself (stored form is stable + valid).
  const junk = [null, undefined, 0, 42, NaN, true, "x", "", Symbol("j"), 10n,
    {}, [], [img], revoked({}), () => 1, new Date(0)];
  const fields = ["id", "ts", "sex", "band", "panelId", "images", "pdf", "patientLabel"];
  for (let i = 0; i < 20000; i++) {
    const e = { ...base };
    const n = 1 + Math.floor(rnd() * 3);
    for (let k = 0; k < n; k++)
      e[fields[Math.floor(rnd() * fields.length)]] =
        junk[Math.floor(rnd() * junk.length)];
    const out = noThrow(() => Q.sanitizeQueuedScan(e, 2000), `B fuzz ${i}`);
    if (out !== null && out !== undefined) {
      const again = noThrow(() => Q.sanitizeQueuedScan(out, 2000), `B fuzz re-sanitise ${i}`);
      check(JSON.stringify(again) === JSON.stringify(out),
        `B fuzz accepted entry stable ${i}: ${JSON.stringify(out)} vs ${JSON.stringify(again)}`);
    } else {
      check(out === null, `B fuzz refusal is null ${i}`);
    }
  }
  console.log(viol ? "FAIL 32C-B" : "PASS 32C-B hostile queue entry -> null, snapshot-once, callers safe");
})();

// --- C: sparse spoken bound + enumeration/caution/field caps
{
  const spoken = (opts) => SP.buildSpokenSummary(opts);
  const tail = "Decision support only — verify against the printed report.";
  // Sparse at/over the bound: bounded length, honest remainder,
  // never all-normal; over-bound reads unreadable (short).
  for (const n of [15, 30, 31, 100, 200, 201, 10_000, 1_000_000]) {
    const s = noThrow(() => spoken({ panelTitle: "CBC", rows: new Array(n) }),
      `C sparse ${n}`);
    check(typeof s === "string" && s.length < 6000 && s.endsWith(tail) &&
      !s.includes("All entered values") && !s.includes("No values were entered"),
      `C sparse ${n} bounded len=${s && s.length}`);
    if (n > 200)
      check(s.includes("could not be read") && s.length < 1000,
        `C sparse ${n} over-bound unreadable len=${s && s.length}`);
    if (n === 200)
      check(s.includes("170 more"), `C sparse 200 remainder count -> ...${s.slice(-260)}`);
    if (n === 31)
      check(s.includes("1 more"), `C sparse 31 remainder count -> ...${s.slice(-260)}`);
  }
  // Legitimate panel (largest = 15) fully enumerated, no remainder.
  const rows15 = Array.from({ length: 15 }, (_, i) =>
    ({ name: `Analyte${i}`, display: `${i + 1} unit`, flag: "high" }));
  const s15 = spoken({ panelTitle: "Panel", rows: rows15 });
  check(rows15.every(r => s15.includes(`${r.name}:`)) && !/more .*not read aloud/.test(s15),
    "C 15 abnormal all enumerated, no remainder");
  // 40 abnormal: first 30 spoken (priority order), remainder named.
  const rows40 = Array.from({ length: 40 }, (_, i) =>
    ({ name: `Analyte${i}`, display: `${i + 1} unit`, flag: "critical-high" }));
  const s40 = spoken({ panelTitle: "Panel", rows: rows40 });
  check(s40.includes("Analyte0:") && s40.includes("Analyte29:") &&
    !s40.includes("Analyte30:") && s40.includes("10 more") &&
    s40.length < 6000,
    `C 40 abnormal capped with remainder len=${s40.length}`);
  // Caution name lists capped (unverified + composite), caution
  // still precedes any all-normal claim.
  const unv200 = Array.from({ length: 200 }, (_, i) =>
    ({ name: `Marker${i}`, display: "1 unit", flag: "normal", unverified: true }));
  const sUnv = spoken({ panelTitle: "Markers", rows: unv200 });
  check(sUnv.length < 6000 && sUnv.includes("190 more") &&
    sUnv.indexOf("Caution:") < sUnv.indexOf("All entered values") &&
    !sUnv.includes("Marker199"),
    `C unverified caution capped len=${sUnv.length}`);
  const comp200 = Array.from({ length: 200 }, (_, i) =>
    ({ name: `Band${i}`, display: "1 unit", flag: "normal", composite: true }));
  const sComp = spoken({ panelTitle: "Bands", rows: comp200 });
  check(sComp.length < 6000 && sComp.includes("190 more") && !sComp.includes("Band199"),
    `C composite caution capped len=${sComp.length}`);
  // Absurdly long fields: bounded total, critical flag still spoken,
  // long note named too-long instead of read verbatim / dropped.
  const long = "x".repeat(100_000);
  const sLong = noThrow(() => spoken({ panelTitle: long,
    rows: [{ name: long, display: long, flag: "critical-high" }],
    firstNote: long }), "C long fields");
  check(typeof sLong === "string" && sLong.length < 6000 &&
    sLong.includes("critical high") && !sLong.includes(long) &&
    /too long to read aloud/.test(sLong) && sLong.endsWith(tail),
    `C long fields bounded len=${sLong && sLong.length}`);
  const sLongNormal = spoken({ panelTitle: "CBC",
    rows: [{ name: long, display: "1 unit", flag: "normal" }] });
  check(sLongNormal.length < 6000 && !sLongNormal.includes("All entered values"),
    "C long-name normal row not all-normal");
  // Valid speech byte-preserved.
  const row = (flag, extra = {}) => ({ name: "Potassium", display: "6.1 mmol/L", flag, ...extra });
  check(spoken({ panelTitle: "Electrolytes", rows: [row("normal")] }) ===
    `Lab result. Electrolytes. All entered values are within the reference range. ${tail}`,
    "C exact all-normal");
  check(spoken({ panelTitle: "Electrolytes", rows: [row("high")],
      firstNote: "Recheck in 6 hours." }) ===
    `Lab result. Electrolytes. Potassium: 6.1 mmol/L — high. Recheck in 6 hours. ${tail}`,
    "C exact high + note");
  check(spoken({ panelTitle: "Electrolytes", rows: [row("normal", { unverified: true })] })
    .includes("Caution: the reference range for Potassium is unverified"),
    "C exact single unverified caution");
  console.log(viol ? "FAIL 32C-C" : "PASS 32C-C sparse spoken bound + caps, valid speech preserved");
}

// --- D: hostile voices array — fall back to default voice, still speak
{
  const savedSynth = Object.getOwnPropertyDescriptor(globalThis, "speechSynthesis");
  const savedUtt = Object.getOwnPropertyDescriptor(globalThis, "SpeechSynthesisUtterance");
  const restore = () => {
    if (savedSynth) Object.defineProperty(globalThis, "speechSynthesis", savedSynth);
    else delete globalThis.speechSynthesis;
    if (savedUtt) Object.defineProperty(globalThis, "SpeechSynthesisUtterance", savedUtt);
    else delete globalThis.SpeechSynthesisUtterance;
  };
  try {
    let uttered = null;
    globalThis.SpeechSynthesisUtterance = class { constructor(t) { uttered = t; } };
    const install = (getVoices) => {
      const state = { spoken: null, cancelled: 0 };
      Object.defineProperty(globalThis, "speechSynthesis", {
        configurable: true,
        value: {
          cancel() { state.cancelled++; },
          speak(u) { state.spoken = u; },
          getVoices, speaking: false, pending: false,
        },
      });
      return state;
    };
    const revokedVoices = (() => {
      const r = Proxy.revocable([{ lang: "en-GB" }], {}); r.revoke(); return r.proxy;
    })();
    const hostileVoices = [
      ["length getter throws", () => new Proxy([{ lang: "en-GB" }], {
        get(t, k) { if (k === "length") throw new Error("length"); return t[k]; } })],
      ["element getter throws", () => new Proxy([{ lang: "en-GB" }], {
        get(t, k) { if (k === "0") throw new Error("element"); return t[k]; } })],
      ["revoked voices proxy", () => revokedVoices],
      ["getVoices throws", () => { throw new Error("getVoices"); }],
      ["getVoices non-function", "not-a-function"],
      ["getVoices returns junk", () => ({ length: 3 })],
      ["huge junk voices", () => Array.from({ length: 100_000 }, () => ({ lang: "fr-FR" }))],
    ];
    for (const [label, gv] of hostileVoices) {
      uttered = null;
      const st = install(gv);
      const ok = noThrow(() => SP.speakText("Lab result."), `D ${label}`);
      check(ok === true && st.spoken && uttered === "Lab result." && st.cancelled === 1,
        `D ${label} still speaks with default voice (ok=${ok})`);
    }
    // Voice assignment itself throwing must not silence speech.
    uttered = null;
    globalThis.SpeechSynthesisUtterance = class {
      constructor(t) { uttered = t; }
      set voice(v) { throw new Error("voice setter"); }
    };
    let st = install(() => [{ lang: "en-GB" }]);
    check(noThrow(() => SP.speakText("Lab result."), "D voice setter") === true &&
      st.spoken && uttered === "Lab result.",
      "D throwing voice setter still speaks");
    globalThis.SpeechSynthesisUtterance = class { constructor(t) { uttered = t; } };
    // Valid preference preserved: en-GB > en-US > en, junk skipped.
    st = install(() => [null, { lang: 42 }, { lang: "en" }, { lang: "en-US" }, { lang: "en-GB" }]);
    check(SP.speakText("x") === true && st.spoken.voice.lang === "en-GB",
      "D en-GB preferred");
    st = install(() => [{ lang: "fr-FR" }, { lang: "en" }, { lang: "en-US" }]);
    check(SP.speakText("x") === true && st.spoken.voice.lang === "en-US",
      "D en-US preferred over en");
    st = install(() => [{ lang: "fr-FR" }, { lang: "en-AU" }]);
    check(SP.speakText("x") === true && st.spoken.voice.lang === "en-AU",
      "D en fallback chosen");
    st = install(() => [{ lang: "fr-FR" }]);
    check(SP.speakText("x") === true && st.spoken.voice === undefined,
      "D no English voice -> default");
  } finally {
    restore();
  }
  console.log(viol ? "FAIL 32C-D" : "PASS 32C-D hostile voices fall back, speech still starts");
}

console.log(`loop32c: ${cases} cases, ${viol} violations`);
if (viol) { console.error(violations.join("\n")); process.exit(1); }
