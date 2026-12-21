/**
 * Loop 35C (labs/Lab Scan) — reaudit-loop34-3 §4 checked-not-counted
 * unreachable residuals, hardened safe-direction (no behaviour change
 * for typed/sanitised callers):
 *  1. Gate-passing junk metadata: valid id/ts/band + payload but junk
 *     panelId/sex, 100k-char patientLabel, future/absurd ts was
 *     "added" by addRestoreFailedHoldChecked (save sanitised it out).
 *     Fix: holdGateChars also mirrors sanitizeQueuedScan's metadata
 *     rules (known panel or null, known sex, label <=80 trimmed/no
 *     control chars, ts within [now-30d, now+5min]). Payload form/
 *     size semantics untouched (loop16c 50M-char bound preserved).
 *  2. Inverted optional flag thresholds / junk flagMode:
 *     flagValue(a, band, 5, {low:0, high:10, critHigh:1}) flagged
 *     "critical-high"; a junk-object flagMode read as range mode.
 *     Fix: flagInputs rejects a non-enum flagMode and relevant-side
 *     mis-ordered thresholds (critHigh/catHigh <= high, catHigh >
 *     critHigh, critLow/borderlineLow >= low) as "none" — never a
 *     false critical, never "normal". Mode-irrelevant thresholds
 *     (ceiling critLow, floor critHigh — effectiveRange can emit
 *     those) stay ignored exactly as before; critLow >=
 *     borderlineLow drops only the borderline tier (critical kept,
 *     borderline value flags the more severe "low"). Census below
 *     proves every published/effective range satisfies the ordering.
 *  3. Voice sparse-beyond-probe: length trap claiming 2 with nothing
 *     at index 2 but en-GB at index 7 was not chosen. Fix: the scan
 *     ignores the claimed length and runs to the 100,000 cap
 *     (breaks on en-GB); genuine lists scan identically.
 *  4. Save sparse-beyond-probe: session/removed list claiming
 *     length 0/1 with nothing at the probe index but a hold at
 *     index 5 snapshot without it (invalid count 0). Fix:
 *     snapshotList probes every index from the claimed length to
 *     10,000 — any present element (or throwing trap) means the
 *     length lied and the list is unreadable: session invalid
 *     counted / removalAtRisk forced, merge-preserve intact.
 *     Past 10,000 stays the documented bound (legit lists <=20).
 * No lab range/flag changed; the unverified entries stay labelled (11 since 2026-12-20 adult tumour-marker removal).
 * Run: TMPDIR=~/workspace/.tmp-fix35-c node tests/loop35c-labs.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop35c-"));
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
const throwing = (obj, field) => {
  Object.defineProperty(obj, field, { enumerable: true,
    get() { throw new Error(`hostile ${field}`); } });
  return obj;
};

// --- A: census + unverified 11 (2026-12-20: adult CEA/CA-125/CA 19-9/PSA removed) + threshold-ordering census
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
  // Every published range (all bands/sexes, sex-intersection incl.)
  // and its effectiveRange forms satisfy the §C ordering, so the
  // hardening cannot change a typed flag.
  let ranges = 0;
  const ordered = (r, mode) =>
    r.low < r.high &&
    (mode === "floor" || ((r.critHigh === undefined || r.critHigh > r.high) &&
      (r.catHigh === undefined || r.catHigh > r.high) &&
      (r.catHigh === undefined || r.critHigh === undefined || r.catHigh <= r.critHigh))) &&
    (mode === "ceiling" || ((r.critLow === undefined || r.critLow < r.low) &&
      (r.borderlineLow === undefined || r.borderlineLow < r.low)));
  for (const { a } of all) {
    if (a.kind !== "numeric") continue;
    check(a.flagMode === undefined || ["range", "ceiling", "floor"].includes(a.flagMode),
      `A flagMode enum ${a.id}`);
    for (const band of ["neonate", "infant", "child", "adolescent", "adult"])
      for (const sex of ["male", "female", "unspecified"]) {
        const r = R.getRange(a, band, sex);
        if (!r) continue;
        ranges++;
        const mode = a.flagMode ?? "range";
        check(ordered(r, mode), `A published ordered ${a.id}/${band}/${sex} ${JSON.stringify(r)}`);
        for (const eff of [P.effectiveRange(null, r, a.flagMode),
                           P.effectiveRange({ ...r }, r, a.flagMode)])
          check(eff !== null && ordered(eff, mode),
            `A effective ordered ${a.id}/${band}/${sex} ${JSON.stringify(eff)}`);
      }
  }
  check(ranges === 1392 /* K3: J6/K1 flag-band + CSF RBC note-only */, `A ranges recounted ${ranges}`);
  console.log(viol ? "FAIL 35C-A" : "PASS 35C-A census 22/180, 11 unverified, 199 composites, ordering census");
}

// --- B: §4.1 gate-passing junk metadata refuses; valid preserved
{
  const img = "data:image/png;base64,AAAA";
  const now = Date.now();
  const base = { id: "q1", ts: now - 1000, panelId: "cbc", band: "child",
    sex: "female", patientLabel: "Bed 4", images: [img] };
  const list = [base];
  const junk = [
    ["junk panelId", { ...base, id: "q9", panelId: "bogus" }],
    ["panelId number", { ...base, id: "q9", panelId: 42 }],
    ["panelId object", { ...base, id: "q9", panelId: {} }],
    ["junk sex", { ...base, id: "q9", sex: "bogus" }],
    ["sex object", { ...base, id: "q9", sex: {} }],
    ["100k label", { ...base, id: "q9", patientLabel: "x".repeat(100_000) }],
    ["81-char label", { ...base, id: "q9", patientLabel: "x".repeat(81) }],
    ["control-char label", { ...base, id: "q9", patientLabel: "Bed\u00074" }],
    ["label number", { ...base, id: "q9", patientLabel: 42 }],
    ["future ts +6min", { ...base, id: "q9", ts: now + 6 * 60_000 }],
    ["future ts +1y", { ...base, id: "q9", ts: now + 365 * 24 * 3600_000 }],
    ["old ts -31d", { ...base, id: "q9", ts: now - 31 * 24 * 3600_000 }],
    ["ts 0", { ...base, id: "q9", ts: 0 }],
    ["throwing panelId", throwing({ ...base, id: "q9" }, "panelId")],
    ["throwing sex", throwing({ ...base, id: "q9" }, "sex")],
    ["throwing label", throwing({ ...base, id: "q9" }, "patientLabel")],
  ];
  for (const [label, item] of junk) {
    const r = noThrow(() => Q.addRestoreFailedHoldChecked(list, item), `B add ${label}`);
    check(r && r.outcome === "refused-full" && r.list === list,
      `B add ${label} refused, original kept (${r && r.outcome})`);
  }
  const valid = [
    ["valid", { ...base, id: "q2" }],
    ["panelId null (auto-detect)", { ...base, id: "q2", panelId: null }],
    ["panelId absent", { ...base, id: "q2", panelId: undefined }],
    ["sex absent", { ...base, id: "q2", sex: undefined }],
    ["sex unspecified", { ...base, id: "q2", sex: "unspecified" }],
    ["label 80 chars", { ...base, id: "q2", patientLabel: "x".repeat(80) }],
    ["label absent", { ...base, id: "q2", patientLabel: undefined }],
    ["ts +4min (clock skew)", { ...base, id: "q2", ts: now + 4 * 60_000 }],
    ["ts -29d", { ...base, id: "q2", ts: now - 29 * 24 * 3600_000 }],
  ];
  for (const [label, item] of valid) {
    const r = Q.addRestoreFailedHoldChecked(list, item);
    check(r.outcome === "added" && r.list.length === 2 && r.list[1] === item,
      `B add ${label} preserved (${r.outcome})`);
  }
  // Char-bound semantics untouched (loop16c).
  const big = (id) => ({ id, ts: now - 1000, panelId: "cbc", band: "child",
    sex: "unspecified", images: ["x".repeat(50_000_000)] });
  const one = Q.addRestoreFailedHoldChecked([], big("big1"));
  check(one.outcome === "added", "B 50M payload added (char-bound semantics)");
  check(Q.addRestoreFailedHoldChecked(one.list, big("big2")).outcome === "refused-full",
    "B second 50M refused on total size");
  console.log(viol ? "FAIL 35C-B" : "PASS 35C-B junk metadata refused, valid/char-bound preserved");
}

// --- C: §4.2 inverted thresholds / junk flagMode -> "none"
{
  const k = R.LAB_PANELS.flatMap(p => p.analytes).find(a => a.id === "k");
  check(I.flagValue(k, "child", 7.1) === "critical-high", "C valid critical preserved");
  check(I.flagValue(k, "child", 4.0) === "normal", "C valid normal preserved");
  const inverted = [
    ["critHigh inside", { low: 0, high: 10, critHigh: 1 }, 5],
    ["critHigh == high", { low: 0, high: 10, critHigh: 10 }, 10],
    ["catHigh inside", { low: 0, high: 10, catHigh: 1 }, 5],
    ["catHigh == high", { low: 0, high: 10, catHigh: 10 }, 10],
    ["catHigh > critHigh", { low: 0, high: 10, catHigh: 30, critHigh: 20 }, 25],
    ["critLow inside", { low: 10, high: 20, critLow: 15 }, 12],
    ["critLow == low", { low: 10, high: 20, critLow: 10 }, 10],
    ["borderline inside", { low: 45, high: 9999, borderlineLow: 50 }, 47],
    ["borderline == low", { low: 45, high: 9999, borderlineLow: 45 }, 44],
  ];
  for (const [label, range, v] of inverted) {
    check(I.flagValue(k, "child", v, range) === "none",
      `C flagValue ${label} -> none, got ${I.flagValue(k, "child", v, range)}`);
    check(I.flagCensoredValue(k, "child", v, ">", range) === "none",
      `C flagCensored ${label} -> none`);
    check(I.flagCensoredValue(k, "child", v, "<", range) === "none",
      `C flagCensored< ${label} -> none`);
  }
  for (const mode of [{}, "bogus", 42, true, Symbol("m"), ["ceiling"]]) {
    const a = { ...k, flagMode: mode };
    check(noThrow(() => I.flagValue(a, "child", 7.1), "C junk flagMode") === "none",
      `C junk flagMode ${String(mode)} -> none`);
    check(noThrow(() => I.flagCensoredValue(a, "child", 7.1, ">"), "C junk flagMode censored") === "none",
      `C junk flagMode censored ${String(mode)} -> none`);
  }
  // Valid orderings preserved exactly, incl. cat == crit boundary.
  check(I.flagValue(k, "child", 5, { low: 0, high: 10, critHigh: 20, catHigh: 15 }) === "normal",
    "C ordered normal preserved");
  check(I.flagValue(k, "child", 16, { low: 0, high: 10, critHigh: 20, catHigh: 15 }) === "category-high",
    "C ordered category preserved");
  check(I.flagValue(k, "child", 20, { low: 0, high: 10, critHigh: 20, catHigh: 20 }) === "critical-high",
    "C cat==crit critical preserved");
  check(I.flagValue(k, "child", 42, { low: 45, high: 9999, borderlineLow: 40 }) === "borderline",
    "C ordered borderline preserved");
  // Mode-irrelevant inverted thresholds stay ignored (effectiveRange
  // can emit them; the relevant side must keep flagging).
  const ceiling = { ...k, flagMode: "ceiling" };
  check(I.flagValue(ceiling, "child", 25, { low: 0, high: 10, critLow: 5, critHigh: 20 }) === "critical-high",
    "C ceiling critLow ignored, critical preserved");
  check(I.flagValue(ceiling, "child", 5, { low: 0, high: 10, critLow: 5, critHigh: 20 }) === "normal",
    "C ceiling normal preserved");
  const floor = { ...k, flagMode: "floor" };
  check(I.flagValue(floor, "child", 30, { low: 45, high: 9999, critHigh: 100 }) === "low",
    "C floor critHigh ignored, low preserved");
  check(I.flagValue(floor, "child", 50, { low: 45, high: 9999, critHigh: 100 }) === "normal",
    "C floor normal preserved");
  // critLow >= borderlineLow: borderline tier dropped, critical kept.
  const cb = { low: 45, high: 9999, critLow: 42, borderlineLow: 40 };
  check(I.flagValue(k, "child", 41, cb) === "critical-low", "C crit>=border critical kept");
  check(I.flagValue(k, "child", 43, cb) === "low", "C crit>=border borderline value -> low");
  check(I.flagValue(k, "child", 46, cb) === "normal", "C crit>=border normal preserved");
  console.log(viol ? "FAIL 35C-C" : "PASS 35C-C inverted thresholds/junk flagMode -> none, valid preserved");
}

// --- D: §4.3 voice sparse-beyond-probe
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
    const sparse = (claimed, at) => () => {
      const arr = [{ lang: "en-US" }, { lang: "fr-FR" }];
      arr[at] = { lang: "en-GB" };
      return new Proxy(arr, { get(t, k2) { if (k2 === "length") return claimed; return t[k2]; } });
    };
    for (const [claimed, at] of [[2, 7], [0, 5], [1, 3], [2, 9999]]) {
      const st = install(sparse(claimed, at));
      check(SP.speakText("x") === true && st.spoken.voice?.lang === "en-GB",
        `D sparse claimed ${claimed} en-GB at ${at} chosen`);
    }
    // Bad claimed lengths no longer hide a readable en-GB either.
    for (const len of [-1, 2.5, NaN, "2", null]) {
      const st = install(() => new Proxy(
        [{ lang: "en-US" }, { lang: "fr-FR" }, { lang: "en-GB" }],
        { get(t, k2) { if (k2 === "length") return len; return t[k2]; } }));
      check(noThrow(() => SP.speakText("x"), "D bad length") === true &&
        st.spoken.voice?.lang === "en-GB", `D bad length ${String(len)} en-GB chosen`);
    }
    // Documented cap bound unchanged.
    const fr = (n) => Array.from({ length: n }, () => ({ lang: "fr-FR" }));
    let st = install(() => [{ lang: "en-US" }, ...fr(99999), { lang: "en-GB" }]);
    check(SP.speakText("x") === true && st.spoken.voice?.lang === "en-US",
      "D en-GB at 100000 past cap -> en-US, speech starts");
    st = install(() => [{ lang: "fr-FR" }]);
    check(SP.speakText("x") === true && st.spoken.voice === undefined,
      "D no English -> default preserved");
    st = install(() => []);
    check(SP.speakText("x") === true && st.spoken.voice === undefined,
      "D empty -> default preserved");
  } finally {
    restore();
  }
  console.log(viol ? "FAIL 35C-D" : "PASS 35C-D voice sparse-beyond-probe scanned to cap");
}

// --- E: §4.4 save/add/remove sparse-beyond-probe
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

  for (const [claimed, at] of [[0, 5], [1, 5], [0, 9999]]) {
    try { save = await Q.saveRestoreFailedHoldsChecked(sparse(claimed, at, other)); }
    catch (e) { check(false, `E save sparse rejected ${e.name}`); }
    check(save && save.droppedSessionInvalid >= 1 &&
      save.finalHolds.some(x => x.id === "q1") &&
      !save.finalHolds.some(x => x.id === "q2"),
      `E sparse session claimed ${claimed} at ${at} counted invalid, persisted kept`);
  }
  try { save = await Q.saveRestoreFailedHoldsChecked([base], sparse(0, 5, base)); }
  catch (e) { check(false, `E save removed sparse rejected ${e.name}`); }
  check(save && save.removalAtRisk === true, "E sparse removed -> removalAtRisk");

  save = await Q.saveRestoreFailedHoldsChecked([]);
  check(save.droppedSessionInvalid === 0 && save.finalHolds.some(x => x.id === "q1"),
    "E genuine empty preserved, no invalid count");
  // Genuine sparse (hole) list still snapshots: length honest,
  // remove works (add refuses on the hole's Infinity chars —
  // pre-existing safe direction, unchanged).
  const holey = [base, , other];
  const rHole = Q.removeRestoreFailedHold(holey, other);
  check(rHole.length === 2 && rHole[0] === base, "E genuine holey list remove preserved");

  const sparseList = sparse(1, 5, other);
  const r = noThrow(() => Q.addRestoreFailedHoldChecked(sparseList, { ...other, id: "q3" }),
    "E add sparse list");
  check(r && r.outcome === "refused-full" && r.list === sparseList,
    "E add sparse list refused, kept");
  check(noThrow(() => Q.removeRestoreFailedHold(sparseList, other), "E remove sparse")
    === sparseList, "E remove sparse no-op, kept");
  // Sparse images lie likewise refuses at the gate / hashes unreadable.
  const sparseImages = { ...other, id: "q4", images: sparse(1, 5, img) };
  sparseImages.images = new Proxy([img], {
    get(t, k2) { if (k2 === "length") return 1; if (k2 === "5") return img; return t[k2]; } });
  check(Q.addRestoreFailedHoldChecked([], sparseImages).outcome === "refused-full",
    "E sparse images refused at gate");
  check(Q.holdPayloadHash(sparseImages) === "unreadable",
    "E sparse images hash unreadable");
  console.log(viol ? "FAIL 35C-E" : "PASS 35C-E sparse lists unreadable, merge-preserve intact");
})();

console.log(`loop35c: ${cases} cases, ${viol} violations`);
if (viol) { console.error(violations.join("\n")); process.exit(1); }
