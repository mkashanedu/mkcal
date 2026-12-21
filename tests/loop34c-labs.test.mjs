/**
 * Loop 34C (labs/Lab Scan) — reaudit-loop33-3 §4 checked-not-counted
 * unreachable residuals, hardened defensively (no behaviour change
 * for typed callers):
 *  1. Empty-payload / identity-less junk item was "added" by
 *     addRestoreFailedHoldChecked. Fix: identity+payload gate
 *     (id/ts/band + non-empty payload) refuses, original list kept.
 *     Full sanitizeQueuedScan is deliberately NOT the gate: it would
 *     change the documented payload-char bound semantics (loop16c:
 *     a 50M-char payload is added, the second refused on total
 *     size; sanitize caps a single payload at 28M). Typed callers
 *     pass sanitised items; save still full-sanitises.
 *  2. interpretGas/panelNotes/flagValue (and sibling
 *     flagCensoredValue) threw on revoked/throwing shapes. Fix:
 *     snapshot known fields once; unreadable -> explicit
 *     unreadable note (gas/panel) or "none" flag, never a throw,
 *     never silence that reads as normal.
 *  3. Voice cap boundary index>=10,000 / lying short length hid a
 *     late en-GB. Fix: cap 100,000 + probe past a lying-short
 *     length; past the cap speech still starts (documented bound,
 *     far above any real browser voice list).
 *  4. Save list length trap reading 0 snapshot as empty (session
 *     hold silently unsaved, invalid count 0). Fix: snapshotList
 *     probes the index at the claimed length — an element there
 *     (or a throwing probe) means the length lied -> unreadable:
 *     session invalid counted / removalAtRisk, merge-preserve
 *     keeps persisted holds.
 * No lab range/flag changed; the unverified entries stay labelled (11 since 2026-12-20 adult tumour-marker removal).
 * Run: TMPDIR=~/workspace/.tmp-fix34-c node tests/loop34c-labs.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop34c-"));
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
const I = require(join(outDir, "lib/labInterpret.js"));
const SP = require(join(outDir, "lib/labSpeech.js"));
const Q = require(join(outDir, "lib/labQueue.js"));
let cases = 0, viol = 0;
const violations = [];
const check = (c, m) => { cases++; if (!c) { viol++; if (violations.length < 40) violations.push(m); } };
const noThrow = (fn, m) => { try { return fn(); } catch (e) { check(false, `${m} threw ${e && e.name}: ${e && e.message}`); return undefined; } };
const revoked = (target) => { const r = Proxy.revocable(target, {}); r.revoke(); return r.proxy; };
const throwing = (obj, field) => {
  Object.defineProperty(obj, field, { enumerable: true,
    get() { throw new Error(`hostile ${field}`); } });
  return obj;
};
let seed = 0x34c34c;
const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed / 4294967296; };

// --- A: census + unverified 11 (2026-12-20: adult CEA/CA-125/CA 19-9/PSA removed) (unchanged, no invented ranges)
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
  console.log(viol ? "FAIL 34C-A" : "PASS 34C-A census 22/180, 10 unverified labelled, 303 composites");
}

// --- B: §4.1 empty-payload junk add-hold refuses; valid preserved
await (async () => {
  const img = "data:image/png;base64,AAAA";
  const now = Date.now();
  const base = { id: "q1", ts: now - 1000, panelId: "cbc", band: "child",
    sex: "female", patientLabel: "Bed 4", images: [img] };
  const other = { ...base, id: "q2", ts: now - 500, patientLabel: "Bed 5" };
  const list = [base];
  const junkItems = [
    ["empty object", {}], ["empty array", []], ["images empty", { images: [] }],
    ["images only, no id/band", { images: [img] }],
    ["band + empty images", { band: "child", images: [] }],
    ["id/ts/band, empty images", { id: "q9", ts: now, band: "child", images: [] }],
    ["id/ts/band, no payload", { id: "q9", ts: now, band: "child" }],
    ["id/ts/band, empty-string image", { id: "q9", ts: now, band: "child", images: [""] }],
    ["id/ts/band, empty pdf", { id: "q9", ts: now, band: "child", images: [], pdf: "" }],
    ["no ts", { id: "q9", band: "child", images: [img] }],
    ["junk ts", { id: "q9", ts: "now", band: "child", images: [img] }],
    ["NaN ts", { id: "q9", ts: NaN, band: "child", images: [img] }],
    ["empty id", { id: "", ts: now, band: "child", images: [img] }],
    ["junk band", { id: "q9", ts: now, band: "bogus", images: [img] }],
    ["pdf+images together", { ...other, pdf: "data:application/pdf;base64,AAAA" }],
    ["4 images", { ...other, images: [img, img, img, img] }],
    ["null", null], ["junk", 42], ["revoked", revoked({ ...other })],
    ["throwing id", throwing({ ...other }, "id")],
    ["throwing images", throwing({ ...other }, "images")],
  ];
  for (const [label, item] of junkItems) {
    const r = noThrow(() => Q.addRestoreFailedHoldChecked(list, item), `B add ${label}`);
    check(r && r.outcome === "refused-full" && r.list === list,
      `B add ${label} refused, original list kept (${r && r.outcome})`);
    check(noThrow(() => Q.addRestoreFailedHold(list, item), `B wrapper ${label}`) === list,
      `B wrapper ${label} no-op`);
  }
  // Valid paths byte-preserved, incl. reference identity, duplicate,
  // pdf-only, and the loop16c char-bound semantics (a large
  // non-data-URL payload counts by chars: first added, second
  // refused on total size — the gate is identity+payload, not
  // full sanitisation).
  let r = Q.addRestoreFailedHoldChecked(list, other);
  check(r.outcome === "added" && r.list.length === 2 && r.list[0] === base && r.list[1] === other,
    "B add valid unchanged");
  r = Q.addRestoreFailedHoldChecked(r.list, { ...other });
  check(r.outcome === "duplicate" && r.list.length === 2, "B add duplicate unchanged");
  const pdfItem = { ...other, id: "q3", images: [], pdf: "data:application/pdf;base64,AAAA" };
  check(Q.addRestoreFailedHoldChecked([], pdfItem).outcome === "added", "B pdf-only added");
  const big = (id) => ({ id, ts: now - 1000, panelId: "cbc", band: "child",
    sex: "unspecified", images: ["x".repeat(50_000_000)] });
  const one = Q.addRestoreFailedHoldChecked([], big("big1"));
  check(one.outcome === "added", "B 50M payload added (char-bound semantics)");
  const two = Q.addRestoreFailedHoldChecked(one.list, big("big2"));
  check(two.outcome === "refused-full" && two.list.length === 1,
    "B second 50M refused on total size");
  // Fuzz: junk items never added unless identity+payload present.
  const junk = [null, undefined, 0, 42, NaN, true, "x", "", Symbol("j"), 10n,
    {}, [], [base], revoked({}), revoked([base]), () => 1];
  for (let i = 0; i < 2000; i++) {
    const item = junk[Math.floor(rnd() * junk.length)];
    const a = noThrow(() => Q.addRestoreFailedHoldChecked([], item), `B fuzz add ${i}`);
    check(a && a.outcome === "refused-full", `B fuzz junk refused ${i}: ${a && a.outcome}`);
  }
  console.log(viol ? "FAIL 34C-B" : "PASS 34C-B junk add-hold refused, valid/char-bound preserved");
})();

// --- C: §4.2 interpretGas/panelNotes/flagValue hostile shapes
{
  const gas = { ph: 7.4, pco2: 40, hco3: 24 };
  const normal = I.interpretGas(gas, "arterial", "child");
  check(normal.length > 0 && normal.join(" ").includes("within the arterial normal range"),
    "C gas normal preserved");
  const metAcid = I.interpretGas({ ph: 7.25, pco2: 26, hco3: 10 }, "arterial", "child").join(" ");
  check(metAcid.includes("Metabolic acidosis") && metAcid.includes("23"),
    "C gas metabolic acidosis preserved");
  check(I.interpretGas({}, "arterial", "child").length === 0, "C gas empty preserved");
  check(I.interpretGas(null, "arterial", "child").length === 0, "C gas null preserved");
  for (const [label, g] of [
    ["revoked", revoked({ ...gas })],
    ["throwing ph", throwing({ ...gas }, "ph")],
    ["throwing hco3", throwing({ ...gas }, "hco3")],
    ["throwing be", throwing({ ...gas }, "be")],
  ]) {
    const out = noThrow(() => I.interpretGas(g, "arterial", "child"), `C gas ${label}`);
    check(Array.isArray(out) && out.length === 1 && /could not be read/.test(out[0]) &&
      !/normal range|Metabolic|Respiratory/.test(out[0]),
      `C gas ${label} explicit unreadable, no interpretation -> ${out}`);
  }
  // Changing getter: snapshot read once, first value interpreted.
  let reads = 0;
  const changing = { pco2: 40, hco3: 24 };
  Object.defineProperty(changing, "ph", { enumerable: true,
    get() { return reads++ === 0 ? 7.4 : 6.5; } });
  const chOut = noThrow(() => I.interpretGas(changing, "arterial", "child"), "C gas changing");
  check(reads === 1 && chOut.join(" ").includes("pH 7.4"),
    `C gas changing ph read once (reads=${reads})`);

  const critNotes = I.panelNotes("electrolytes", { k: 7.1 }, { k: "critical-high" }, "child");
  check(critNotes.join(" ").includes("CRITICAL potassium"), "C panelNotes critical preserved");
  check(I.panelNotes("electrolytes", {}, {}, "child").length === 0, "C panelNotes empty preserved");
  check(I.panelNotes("no-such-panel", {}, {}, "child").length === 0, "C panelNotes unknown preserved");
  for (const [label, values, flags, censored] of [
    ["revoked values", revoked({ k: 7.1 }), { k: "critical-high" }, {}],
    ["revoked flags", { k: 7.1 }, revoked({ k: "critical-high" }), {}],
    ["revoked censored", { k: 7.1 }, { k: "critical-high" }, revoked({})],
    ["throwing value", throwing({ k: 7.1 }, "k"), { k: "critical-high" }, {}],
    ["throwing flag", { k: 7.1 }, throwing({ k: "critical-high" }, "k"), {}],
  ]) {
    const out = noThrow(() => I.panelNotes("electrolytes", values, flags, "child", censored),
      `C panelNotes ${label}`);
    check(Array.isArray(out) && out.length === 1 && /could not be read/.test(out[0]),
      `C panelNotes ${label} explicit unreadable -> ${out}`);
  }

  const k = R.LAB_PANELS.flatMap(p => p.analytes).find(a => a.id === "k");
  check(I.flagValue(k, "child", 7.1) === "critical-high", "C flagValue critical preserved");
  check(I.flagValue(k, "child", 4.0) === "normal", "C flagValue normal preserved");
  check(I.flagCensoredValue(k, "child", 7.1, ">") === "critical-high",
    "C flagCensored critical preserved");
  for (const [label, a, override] of [
    ["revoked analyte", revoked({ ...k }), undefined],
    ["throwing kind", throwing({ ...k }, "kind"), undefined],
    ["throwing flagMode", throwing({ ...k }, "flagMode"), undefined],
    ["revoked ranges", { ...k, ranges: revoked({ ...k.ranges }) }, undefined],
    ["revoked override", k, revoked({ low: 3.5, high: 5 })],
    ["throwing override low", k, throwing({ low: 3.5, high: 5 }, "low")],
  ]) {
    const f = noThrow(() => I.flagValue(a, "child", 7.1, override), `C flagValue ${label}`);
    check(f === "none", `C flagValue ${label} -> none, got ${f}`);
    const cf = noThrow(() => I.flagCensoredValue(a, "child", 7.1, ">", override),
      `C flagCensored ${label}`);
    check(cf === "none", `C flagCensored ${label} -> none, got ${cf}`);
  }
  // Fuzz: hostile containers never throw out of the three helpers.
  const junk = [null, undefined, 0, 42, NaN, true, "x", Symbol("j"), 10n,
    {}, [], revoked({}), revoked([]), () => 1];
  for (let i = 0; i < 2000; i++) {
    const j = junk[Math.floor(rnd() * junk.length)];
    const g = noThrow(() => I.interpretGas(j, "arterial", "child"), `C fuzz gas ${i}`);
    check(Array.isArray(g) && g.every(s => typeof s === "string"), `C fuzz gas strings ${i}`);
    const pn = noThrow(() => I.panelNotes("electrolytes", j, j, "child", j), `C fuzz panel ${i}`);
    check(Array.isArray(pn) && pn.every(s => typeof s === "string"), `C fuzz panel strings ${i}`);
    const f = noThrow(() => I.flagValue(j, "child", 7.1, j), `C fuzz flag ${i}`);
    check(typeof f === "string", `C fuzz flag string ${i}`);
  }
  console.log(viol ? "FAIL 34C-C" : "PASS 34C-C interpret helpers hostile-safe, valid preserved");
}

// --- D: §4.3 voice cap boundary + lying short length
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
    for (const idx of [9999, 10000, 10001, 50000, 99999]) {
      const st = install(() => [{ lang: "en-US" }, ...fr(idx - 1), { lang: "en-GB" }]);
      check(SP.speakText("x") === true && st.spoken.voice?.lang === "en-GB",
        `D en-GB at index ${idx} chosen`);
    }
    // Past the documented 100,000 cap: earlier en-US, speech starts.
    let st = install(() => [{ lang: "en-US" }, ...fr(99999), { lang: "en-GB" }]);
    check(SP.speakText("x") === true && st.spoken && st.spoken.voice?.lang === "en-US",
      "D en-GB at index 100000 past cap -> en-US, speech starts (documented bound)");
    // Lying short length: en-GB hidden past the claimed length.
    for (const claimed of [0, 1, 2]) {
      st = install(() => new Proxy([{ lang: "en-US" }, { lang: "fr-FR" }, { lang: "en-GB" }], {
        get(t, k) { if (k === "length") return claimed; return t[k]; } }));
      check(SP.speakText("x") === true && st.spoken.voice?.lang === "en-GB",
        `D lying length ${claimed} still finds en-GB`);
    }
    // Genuine lists unchanged: preference + default fallback.
    st = install(() => [{ lang: "en" }, { lang: "en-US" }, { lang: "en-GB" }]);
    check(SP.speakText("x") === true && st.spoken.voice?.lang === "en-GB",
      "D preference preserved");
    st = install(() => [{ lang: "fr-FR" }]);
    check(SP.speakText("x") === true && st.spoken.voice === undefined,
      "D no English -> default preserved");
    st = install(() => []);
    check(SP.speakText("x") === true && st.spoken.voice === undefined,
      "D empty voices -> default preserved");
  } finally {
    restore();
  }
  console.log(viol ? "FAIL 34C-D" : "PASS 34C-D voice cap 100k, lying short length scanned");
}

// --- E: §4.4 save length-trap-0 merge-preserve + counting
await (async () => {
  const img = "data:image/png;base64,AAAA";
  const now = Date.now();
  const base = { id: "q1", ts: now - 1000, panelId: "cbc", band: "child",
    sex: "female", patientLabel: "Bed 4", images: [img] };
  const other = { ...base, id: "q2", ts: now - 500, patientLabel: "Bed 5" };
  const trap = (arr, claimed) => new Proxy(arr, {
    get(t, k) { if (k === "length") return claimed; return t[k]; } });

  globalThis.__labStore = {};
  let save = await Q.saveRestoreFailedHoldsChecked([base]);
  check(save.ok === true && save.finalHolds.length === 1, "E save valid preserved");

  // Session list length trap 0 hiding a real hold: counted invalid,
  // persisted hold merge-preserved, nothing falsely claimed saved.
  try { save = await Q.saveRestoreFailedHoldsChecked(trap([other], 0)); }
  catch (e) { check(false, `E save trap0 rejected ${e.name}: ${e.message}`); }
  check(save && save.droppedSessionInvalid >= 1 &&
    save.finalHolds.some(x => x.id === "q1") &&
    !save.finalHolds.some(x => x.id === "q2"),
    `E trap0 session counted invalid, persisted kept (invalid=${save && save.droppedSessionInvalid})`);

  // Short trap (claims 1, hides second): likewise unreadable.
  try { save = await Q.saveRestoreFailedHoldsChecked(trap([base, other], 1)); }
  catch (e) { check(false, `E save short trap rejected ${e.name}`); }
  check(save && save.droppedSessionInvalid >= 1 &&
    save.finalHolds.some(x => x.id === "q1"),
    "E short-trap session counted invalid, persisted kept");

  // Removed list length trap 0: removal cannot be proven.
  try { save = await Q.saveRestoreFailedHoldsChecked([base], trap([base], 0)); }
  catch (e) { check(false, `E save removed trap0 rejected ${e.name}`); }
  check(save && save.removalAtRisk === true, "E removed trap0 -> removalAtRisk");

  // Genuine empty session list: no invalid count, merge-preserve.
  save = await Q.saveRestoreFailedHoldsChecked([]);
  check(save.droppedSessionInvalid === 0 && save.finalHolds.some(x => x.id === "q1"),
    "E genuine empty preserved, no invalid count");

  // Add/remove with lying-short list: refuse/no-op, original kept.
  const shortList = trap([base, other], 1);
  const r = noThrow(() => Q.addRestoreFailedHoldChecked(shortList,
    { ...other, id: "q3" }), "E add short-trap list");
  check(r && r.outcome === "refused-full" && r.list === shortList,
    "E add short-trap list refused, kept");
  check(noThrow(() => Q.removeRestoreFailedHold(shortList, base), "E remove short-trap")
    === shortList, "E remove short-trap no-op, kept");
  const zeroList = trap([base], 0);
  check(noThrow(() => Q.removeRestoreFailedHold(zeroList, base), "E remove trap0")
    === zeroList, "E remove trap0 no-op, kept");
  console.log(viol ? "FAIL 34C-E" : "PASS 34C-E length-trap lists unreadable, merge-preserve intact");
})();

console.log(`loop34c: ${cases} cases, ${viol} violations`);
if (viol) { console.error(violations.join("\n")); process.exit(1); }
