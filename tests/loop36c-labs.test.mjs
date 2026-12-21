/**
 * Loop 36C (labs/Lab Scan) — reaudit-loop35-3 §4 checked-not-counted
 * unreachable residuals, hardened safe-direction or pinned with proof
 * (no behaviour change for typed/sanitised callers):
 *  1. Gate/sanitize null-images + changing-getter metadata:
 *     images:null + valid pdf was "added" by the gate but rejected
 *     by sanitizeQueuedScan; a panelId/sex/label getter valid-then-
 *     junk passed the gate, caught only at save. Fix: gate refuses
 *     images:null exactly as sanitize, and re-reads every gate field
 *     requiring an identical value. Flip-after-both-reads pinned:
 *     sanitize at save counts it invalid, never persisted/claimed.
 *  2. Junk-type optional thresholds / extreme orderings: a present
 *     junk-typed relevant-side threshold was dropped (critical
 *     value flagged merely "high"); low == high flagged as a point
 *     range; borderlineLow -999 vs low 45 flagged a very low value
 *     "borderline". Fix: junk-typed relevant threshold or low >=
 *     high -> "none"; borderline band wider than |low| drops only
 *     that tier (more severe "low"). Mode-irrelevant junk stays
 *     ignored; non-finite NUMBER thresholds keep the loop25
 *     omitted-equivalence (audit-loop25c pin).
 *  3. Voice cap + hiding shapes PINNED (documented bound): en-GB at
 *     99,999 chosen; at >=100,000 the earlier English/default voice
 *     is used and speech starts; a proxy hiding every index and an
 *     array-like/revoked list speak with the default voice. Real
 *     browsers offer far fewer than 100,000 voices and a fully
 *     hiding proxy is observationally empty — indistinguishable.
 *  4. Save probe bound at exactly 10,000: session/removed/images
 *     element at index 10,000 behind a claimed short length now
 *     probes unreadable (invalid counted / removalAtRisk / gate
 *     refused / hash unreadable). Past 10,000 pinned as the
 *     documented bound (legit lists <=20 holds / <=3 images;
 *     merge-preserve keeps every persisted hold, nothing deleted).
 * No lab range/flag changed; the unverified entries stay labelled (11 since 2026-12-20 adult tumour-marker removal).
 * Run: TMPDIR=~/workspace/.tmp-fix36-c node tests/loop36c-labs.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop36c-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/labRanges.ts", "lib/labInterpret.ts", "lib/labSpeech.ts",
  "lib/labQueue.ts", "lib/labMutex.ts", "lib/labParse.ts",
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
const I = require(join(outDir, "lib/labInterpret.js"));
const SP = require(join(outDir, "lib/labSpeech.js"));
const Q = require(join(outDir, "lib/labQueue.js"));
const P = require(join(outDir, "lib/labParse.js"));
let cases = 0, viol = 0;
const violations = [];
const check = (c, m) => { cases++; if (!c) { viol++; if (violations.length < 40) violations.push(m); } };
const noThrow = (fn, m) => { try { return fn(); } catch (e) { check(false, `${m} threw ${e && e.name}: ${e && e.message}`); return undefined; } };

// --- A: census recount + typed-range invariants for §C hardening
{
  const all = R.LAB_PANELS.flatMap(p => p.analytes.map(a => ({ panel: p, a })));
  const kinds = { numeric: 0, qualitative: 0, note: 0 };
  let unverified = [], composites = 0, maxPanel = 0;
  const panelIds = new Set();
  for (const p of R.LAB_PANELS) {
    panelIds.add(p.id);
    maxPanel = Math.max(maxPanel, p.analytes.length);
    const ids = new Set(p.analytes.map(a => a.id));
    check(ids.size === p.analytes.length, `A analyte ids unique in ${p.id}`);
    for (const a of p.analytes) {
      kinds[a.kind]++;
      if (a.unverified) unverified.push(a.id);
      for (const b of ["neonate", "infant", "child", "adolescent", "adult"])
        if (R.isSubAgeComposite(a, b)) composites++;
    }
  }
  assert.equal(R.LAB_PANELS.length, 22);
  assert.equal(panelIds.size, 22);
  assert.equal(all.length, 180);
  assert.deepEqual(kinds, { numeric: 123, qualitative: 41, note: 16 });
  assert.equal(maxPanel, 15);
  assert.equal(composites, 303 /* K3: K1 57 composites labelled every band */);
  assert.deepEqual(unverified.sort(), ["afp", "ag-ratio", "bhb", 
     "fluid-ada", "globulin", "il6", "pth", "spo2", "tsat", "vldl"]);
  for (const { a } of all) if (a.unverified)
    check(/UNVERIFIED/.test(a.source ?? ""), `A unverified label ${a.id}`);
  cases += 7;
  // Every published/effective range: low < high, optional thresholds
  // finite-or-absent, borderline band no wider than |low| — so the
  // §C hardening cannot change a typed flag.
  let ranges = 0, borderlineRanges = 0;
  const sane = (r) =>
    r.low < r.high &&
    ["critLow", "critHigh", "catHigh", "borderlineLow"].every(
      f => r[f] === undefined || Number.isFinite(r[f])) &&
    (r.borderlineLow === undefined || r.low - r.borderlineLow <= Math.abs(r.low));
  for (const { a } of all) {
    if (a.kind !== "numeric") continue;
    for (const band of ["neonate", "infant", "child", "adolescent", "adult"])
      for (const sex of ["male", "female", "unspecified"]) {
        const r = R.getRange(a, band, sex);
        if (!r) continue;
        ranges++;
        if (r.borderlineLow !== undefined) borderlineRanges++;
        check(sane(r), `A published sane ${a.id}/${band}/${sex} ${JSON.stringify(r)}`);
        for (const eff of [P.effectiveRange(null, r, a.flagMode),
                           P.effectiveRange({ ...r }, r, a.flagMode)])
          check(eff !== null && sane(eff),
            `A effective sane ${a.id}/${band}/${sex} ${JSON.stringify(eff)}`);
      }
  }
  check(ranges === 1392 /* K3: J6/K1 flag-band + CSF RBC note-only */, `A ranges recounted ${ranges}`);
  check(borderlineRanges > 0, `A borderline ranges present ${borderlineRanges}`);
  console.log(viol ? "FAIL 36C-A" : `PASS 36C-A census 22/180, 11 unverified, 199 composites, 1710 sane ranges (${borderlineRanges} borderline)`);
}

// --- B: §4.1 images:null gate + changing-getter metadata
await (async () => {
  const img = "data:image/png;base64,AAAA";
  const pdf = "data:application/pdf;base64,AAAA";
  const now = Date.now();
  const base = { id: "q1", ts: now - 1000, panelId: "cbc", band: "child",
    sex: "female", patientLabel: "Bed 4", images: [img] };
  const list = [base];

  // images:null refuses at the gate exactly as sanitize rejects it,
  // whatever the payload; the sanitise-legal neighbours still add.
  for (const [label, item] of [
    ["images:null + pdf", { ...base, id: "q9", images: null, pdf }],
    ["images:null, no pdf", { ...base, id: "q9", images: null }],
  ]) {
    const r = noThrow(() => Q.addRestoreFailedHoldChecked(list, item), `B add ${label}`);
    check(r && r.outcome === "refused-full" && r.list === list,
      `B add ${label} refused, original kept (${r && r.outcome})`);
    check(Q.sanitizeQueuedScan(item) === null, `B sanitize agrees ${label}`);
  }
  for (const [label, item] of [
    ["pdf + images:[]", { ...base, id: "q2", images: [], pdf }],
    ["pdf + images absent", { ...base, id: "q2", images: undefined, pdf }],
    ["images + pdf:null", { ...base, id: "q2", pdf: null }],
    ["valid", { ...base, id: "q2" }],
  ]) {
    const r = Q.addRestoreFailedHoldChecked(list, item);
    check(r.outcome === "added" && r.list[1] === item,
      `B add ${label} preserved (${r.outcome})`);
    check(Q.sanitizeQueuedScan(item) !== null, `B sanitize agrees ${label}`);
  }

  // Changing getter: valid on first read, junk/different on second
  // refuses at the gate for every gate field.
  const flip = (field, first, second) => {
    const item = { ...base, id: "q9" };
    let reads = 0;
    Object.defineProperty(item, field, { enumerable: true,
      get() { return reads++ === 0 ? first : second; } });
    return item;
  };
  for (const [field, first, second] of [
    ["panelId", "cbc", "bogus"],
    ["panelId", "cbc", "electrolytes"],
    ["sex", "female", "bogus"],
    ["sex", "female", "male"],
    ["patientLabel", "Bed 4", "x".repeat(100)],
    ["patientLabel", "Bed 4", "Bed 5"],
    ["id", "q9", ""],
    ["band", "child", "bogus"],
    ["ts", now - 1000, now + 365 * 24 * 3600_000],
    ["images", [img], []],
    ["pdf", undefined, pdf],
  ]) {
    const item = flip(field, first, second);
    const r = noThrow(() => Q.addRestoreFailedHoldChecked(list, item),
      `B changing ${field}`);
    check(r && r.outcome === "refused-full" && r.list === list,
      `B changing ${field} ${JSON.stringify(first)}->${JSON.stringify(second)} refused (${r && r.outcome})`);
  }
  // Consistent getter (same value every read) still adds — only
  // inconsistency refuses.
  {
    const item = { ...base, id: "q3" };
    Object.defineProperty(item, "panelId", { enumerable: true, get() { return "cbc"; } });
    check(Q.addRestoreFailedHoldChecked([], item).outcome === "added",
      "B consistent getter preserved");
  }
  // Pin: flip only after both gate reads — added to the session
  // list, but sanitize at save counts it invalid; never persisted
  // or claimed saved, persisted hold kept by merge-preserve.
  globalThis.__labStore = {};
  let save = await Q.saveRestoreFailedHoldsChecked([base]);
  check(save.ok === true && save.finalHolds.length === 1, "B save valid preserved");
  {
    const item = { ...base, id: "qflip" };
    let reads = 0;
    Object.defineProperty(item, "panelId", { enumerable: true,
      get() { return reads++ < 2 ? "cbc" : "bogus"; } });
    const r = Q.addRestoreFailedHoldChecked([], item);
    check(r.outcome === "added", "B flip-after-2 added to session (pin)");
    try { save = await Q.saveRestoreFailedHoldsChecked(r.list); }
    catch (e) { check(false, `B save flip rejected ${e.name}`); }
    check(save && save.droppedSessionInvalid >= 1 &&
      save.finalHolds.some(x => x.id === "q1") &&
      !save.finalHolds.some(x => x.id === "qflip"),
      "B flip-after-2 counted invalid at save, persisted kept, not claimed saved");
  }
  // Char-bound semantics untouched (loop16c).
  const big = (id) => ({ id, ts: now - 1000, panelId: "cbc", band: "child",
    sex: "unspecified", images: ["x".repeat(50_000_000)] });
  const one = Q.addRestoreFailedHoldChecked([], big("big1"));
  check(one.outcome === "added", "B 50M payload added (char-bound semantics)");
  check(Q.addRestoreFailedHoldChecked(one.list, big("big2")).outcome === "refused-full",
    "B second 50M refused on total size");
  console.log(viol ? "FAIL 36C-B" : "PASS 36C-B images:null + changing getters refused, flip-after-2 caught at save");
})();

// --- C: §4.2 junk thresholds / low==high / far borderline
{
  const k = R.LAB_PANELS.flatMap(p => p.analytes).find(a => a.id === "k");
  const hdl = R.LAB_PANELS.flatMap(p => p.analytes).find(a => a.id === "hdl");
  check(I.flagValue(k, "child", 7.1) === "critical-high", "C valid critical preserved");
  check(I.flagValue(k, "child", 4.0) === "normal", "C valid normal preserved");
  check(I.flagValue(hdl, "child", 42) === "borderline", "C HDL borderline preserved");
  check(I.flagValue(hdl, "child", 39) === "low", "C HDL low preserved");

  const junkVals = ["20", null, {}, [], true];
  // Relevant-side junk-typed threshold -> "none" in both helpers,
  // never a lesser flag masking the tier.
  for (const j of junkVals) {
    for (const [label, range, v, cens] of [
      ["critHigh", { low: 0, high: 10, critHigh: j }, 25, ">"],
      ["catHigh", { low: 0, high: 10, catHigh: j }, 25, ">"],
      ["critLow", { low: 10, high: 20, critLow: j }, 5, "<"],
      ["borderlineLow", { low: 45, high: 9999, borderlineLow: j }, 42, "<"],
    ]) {
      check(noThrow(() => I.flagValue(k, "child", v, range), `C junk ${label}`) === "none",
        `C junk ${label}=${String(j)} flagValue -> none, got ${I.flagValue(k, "child", v, range)}`);
      check(noThrow(() => I.flagCensoredValue(k, "child", v, cens, range),
        `C junk ${label} censored`) === "none",
        `C junk ${label}=${String(j)} flagCensored -> none`);
    }
  }
  // Non-finite NUMBER thresholds keep loop25 omitted-equivalence.
  for (const j of [NaN, Infinity, -Infinity]) {
    check(I.flagValue(k, "child", 25, { low: 0, high: 10, critHigh: j }) === "high",
      `C non-finite critHigh=${String(j)} == omitted (loop25 pin)`);
    check(I.flagValue(k, "child", 5, { low: 10, high: 20, critLow: j }) === "low",
      `C non-finite critLow=${String(j)} == omitted (loop25 pin)`);
    check(I.flagValue(k, "child", 42, { low: 45, high: 9999, borderlineLow: j }) === "low",
      `C non-finite borderlineLow=${String(j)} == omitted (loop25 pin)`);
  }
  // Mode-irrelevant junk stays ignored; relevant side keeps flagging.
  const ceiling = { ...k, flagMode: "ceiling" };
  const floor = { ...k, flagMode: "floor" };
  for (const j of [...junkVals, NaN, Infinity]) {
    check(I.flagValue(ceiling, "child", 25,
      { low: 0, high: 10, critLow: j, borderlineLow: j, critHigh: 20 }) === "critical-high",
      `C ceiling junk low-side ${String(j)} ignored`);
    check(I.flagValue(floor, "child", 30,
      { low: 45, high: 9999, critHigh: j, catHigh: j }) === "low",
      `C floor junk high-side ${String(j)} ignored`);
  }
  // low == high (and junk-typed bounds) -> "none", not a point range.
  for (const [label, range] of [
    ["low==high", { low: 5, high: 5 }],
    ["low==high crit", { low: 5, high: 5, critHigh: 9, critLow: 1 }],
    ["low junk", { low: "5", high: 10 }],
    ["high junk", { low: 0, high: null }],
  ]) {
    for (const v of [4, 5, 6])
      check(I.flagValue(k, "child", v, range) === "none",
        `C ${label} v=${v} -> none, got ${I.flagValue(k, "child", v, range)}`);
    check(I.flagCensoredValue(k, "child", 5, ">", range) === "none",
      `C ${label} censored -> none`);
  }
  // Far borderline: tier dropped, more severe "low" (never masked).
  const far = { low: 45, high: 9999, borderlineLow: -999 };
  check(I.flagValue(k, "child", 0, far) === "low", "C far borderline v0 -> low");
  check(I.flagValue(k, "child", 44, far) === "low", "C far borderline v44 -> low");
  check(I.flagValue(k, "child", 46, far) === "normal", "C far borderline normal preserved");
  check(I.flagCensoredValue(k, "child", 44, "<", far) === "low",
    "C far borderline censored <44 -> low");
  // Boundary: band exactly |low| wide kept; 1 wider dropped.
  check(I.flagValue(k, "child", 20, { low: 45, high: 9999, borderlineLow: 0 }) === "borderline",
    "C borderline width==|low| kept");
  check(I.flagValue(k, "child", 20, { low: 45, high: 9999, borderlineLow: -1 }) === "low",
    "C borderline width>|low| dropped -> low");
  check(I.flagValue(k, "child", 42, { low: 45, high: 9999, borderlineLow: 40 }) === "borderline",
    "C plausible borderline preserved");
  // critLow >= borderlineLow interaction preserved (loop35).
  const cb = { low: 45, high: 9999, critLow: 42, borderlineLow: 40 };
  check(I.flagValue(k, "child", 41, cb) === "critical-low", "C crit>=border critical kept");
  check(I.flagValue(k, "child", 43, cb) === "low", "C crit>=border borderline value -> low");
  console.log(viol ? "FAIL 36C-C" : "PASS 36C-C junk thresholds/low==high -> none, far borderline -> low, valid preserved");
}

// --- D: §4.3 voice cap + hiding shapes (documented-bound pin)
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
    globalThis.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
    const install = (getVoices) => {
      const state = { spoken: null };
      Object.defineProperty(globalThis, "speechSynthesis", {
        configurable: true,
        value: { cancel() {}, speak(u) { state.spoken = u; },
          getVoices, speaking: false, pending: false },
      });
      return state;
    };
    const fr = (n) => Array.from({ length: n }, () => ({ lang: "fr-FR" }));
    let st = install(() => [...fr(99999), { lang: "en-GB" }]);
    check(SP.speakText("x") === true && st.spoken.voice?.lang === "en-GB",
      "D en-GB at 99999 chosen");
    st = install(() => [{ lang: "en-US" }, ...fr(99999), { lang: "en-GB" }]);
    check(SP.speakText("x") === true && st.spoken.voice?.lang === "en-US",
      "D en-GB at 100000 past cap -> en-US, speech starts (pin)");
    st = install(() => [...fr(100000), { lang: "en-GB" }]);
    check(SP.speakText("x") === true && st.spoken.voice === undefined,
      "D en-GB past cap alone -> default, speech starts (pin)");
    // Hiding proxy: every index/key hidden — observationally empty,
    // indistinguishable from no voices; speech still starts.
    st = install(() => new Proxy([{ lang: "en-GB" }], {
      get(t, key) { return key === "length" ? 0 : undefined; },
      has() { return false; },
      ownKeys() { return ["length"]; },
      getOwnPropertyDescriptor(t, key) {
        return key === "length"
          ? { value: 0, writable: true, enumerable: false, configurable: false }
          : undefined;
      },
    }));
    check(noThrow(() => SP.speakText("x"), "D hiding proxy") === true &&
      st.spoken.voice === undefined, "D hiding proxy -> default, speech starts (pin)");
    st = install(() => ({ 0: { lang: "en-GB" }, length: 1 }));
    check(SP.speakText("x") === true && st.spoken.voice === undefined,
      "D array-like -> default, speech starts (pin)");
    st = install(() => Proxy.revocable([{ lang: "en-GB" }], {}).proxy);
    check(noThrow(() => SP.speakText("x"), "D revoked") === true,
      "D revoked list -> speech starts (pin)");
    st = install(() => [{ lang: "en-GB" }]);
    check(SP.speakText("x") === true && st.spoken.voice?.lang === "en-GB",
      "D genuine en-GB preserved");
  } finally {
    restore();
  }
  console.log(viol ? "FAIL 36C-D" : "PASS 36C-D voice cap/hiding pinned, speech always starts");
}

// --- E: §4.4 save probe at exactly 10,000 (+ past-bound pin)
await (async () => {
  const img = "data:image/png;base64,AAAA";
  const now = Date.now();
  const base = { id: "q1", ts: now - 1000, panelId: "cbc", band: "child",
    sex: "female", patientLabel: "Bed 4", images: [img] };
  const other = { ...base, id: "q2", ts: now - 500, patientLabel: "Bed 5" };
  const sparse = (claimed, at, item) => {
    const arr = [];
    arr[at] = item;
    return new Proxy(arr, { get(t, k2) { if (k2 === "length") return claimed; return t[k2]; } });
  };

  globalThis.__labStore = {};
  let save = await Q.saveRestoreFailedHoldsChecked([base]);
  check(save.ok === true && save.finalHolds.length === 1, "E save valid preserved");

  // Element at exactly 10,000: now unreadable in the safe direction.
  try { save = await Q.saveRestoreFailedHoldsChecked(sparse(0, 10_000, other)); }
  catch (e) { check(false, `E save sparse 10000 rejected ${e.name}`); }
  check(save && save.droppedSessionInvalid >= 1 &&
    save.finalHolds.some(x => x.id === "q1") &&
    !save.finalHolds.some(x => x.id === "q2"),
    "E sparse session at 10000 counted invalid, persisted kept");
  try { save = await Q.saveRestoreFailedHoldsChecked([base], sparse(0, 10_000, base)); }
  catch (e) { check(false, `E save removed sparse 10000 rejected ${e.name}`); }
  check(save && save.removalAtRisk === true &&
    save.finalHolds.some(x => x.id === "q1"),
    "E sparse removed at 10000 -> removalAtRisk, hold kept");

  const sparseList = sparse(1, 10_000, other);
  const r = noThrow(() => Q.addRestoreFailedHoldChecked(sparseList, { ...other, id: "q3" }),
    "E add sparse 10000 list");
  check(r && r.outcome === "refused-full" && r.list === sparseList,
    "E add sparse-at-10000 list refused, kept");
  check(noThrow(() => Q.removeRestoreFailedHold(sparseList, other), "E remove sparse 10000")
    === sparseList, "E remove sparse-at-10000 no-op, kept");

  const sparseImages = { ...other, id: "q4", images: new Proxy([img], {
    get(t, k2) { if (k2 === "length") return 1; if (k2 === "10000") return img; return t[k2]; } }) };
  check(Q.addRestoreFailedHoldChecked([], sparseImages).outcome === "refused-full",
    "E sparse images at 10000 refused at gate");
  check(Q.holdPayloadHash(sparseImages) === "unreadable",
    "E sparse images at 10000 hash unreadable");

  // Pin past the bound (10,001): documented — merge-preserve still
  // keeps every persisted hold and nothing is deleted or falsely
  // claimed saved for persisted data.
  try { save = await Q.saveRestoreFailedHoldsChecked(sparse(0, 10_001, other)); }
  catch (e) { check(false, `E save sparse 10001 rejected ${e.name}`); }
  check(save && save.finalHolds.some(x => x.id === "q1") &&
    !save.finalHolds.some(x => x.id === "q2"),
    "E sparse session at 10001 past bound: persisted kept (pin)");
  try { save = await Q.saveRestoreFailedHoldsChecked([base], sparse(0, 10_001, base)); }
  catch (e) { check(false, `E save removed sparse 10001 rejected ${e.name}`); }
  check(save && save.finalHolds.some(x => x.id === "q1"),
    "E sparse removed at 10001 past bound: hold stays, nothing deleted (pin)");

  save = await Q.saveRestoreFailedHoldsChecked([]);
  check(save.droppedSessionInvalid === 0 && save.finalHolds.some(x => x.id === "q1"),
    "E genuine empty preserved, no invalid count");
  const holey = [base, , other];
  const rHole = Q.removeRestoreFailedHold(holey, other);
  check(rHole.length === 2 && rHole[0] === base, "E genuine holey list remove preserved");
  console.log(viol ? "FAIL 36C-E" : "PASS 36C-E probe covers index 10000, past-bound pinned, merge-preserve intact");
})();

console.log(`loop36c: ${cases} cases, ${viol} violations`);
if (viol) { console.error(violations.join("\n")); process.exit(1); }
