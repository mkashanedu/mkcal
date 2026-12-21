/**
 * Loop 33C (labs/Lab Scan) — reaudit-loop32-3 §4 optional residuals:
 *  1. Sibling exported queue/hold helpers threw on revoked shapes
 *     (holdPayloadChars/Hash, add/removeRestoreFailedHold,
 *     enqueueScanChecked spread, saveRestoreFailedHoldsChecked
 *     list). Fix: snapshot/try-wrap like sanitizeQueuedScan —
 *     hostile shapes refuse/no-op with the original list kept,
 *     never throw/reject, nothing unvalidated stored.
 *  2. Lying rows-length trap (-1/null) spoke "No values were
 *     entered" with a critical row behind it. Fix: length must be
 *     an integer 0..200 or the result speaks unreadable.
 *  3. Enumeration cap could hide a late critical (31st abnormal
 *     only in the remainder). Fix: on overflow (>30 abnormal)
 *     selection is severity-prioritised (alert/critical first,
 *     stable, spoken in row order); <=30 speech byte-preserved.
 *  4. Voice scan cap 200 could miss a late en-GB voice. Fix: cap
 *     raised to 10,000 (far above any real browser list) with a
 *     validated integer length; hostile lists still speak.
 * No lab range/flag changed; the unverified entries stay labelled (11 since 2026-12-20 adult tumour-marker removal).
 * Run: TMPDIR=~/workspace/.tmp-fix33-c node tests/loop33c-labs.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop33c-"));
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
const revoked = (target) => { const r = Proxy.revocable(target, {}); r.revoke(); return r.proxy; };
let seed = 0x33c33c;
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
  console.log(viol ? "FAIL 33C-A" : "PASS 33C-A census 22/180, 10 unverified labelled, 303 composites");
}

// --- B: sibling helpers — revoked/hostile shapes never throw
await (async () => {
  const img = "data:image/png;base64,AAAA";
  const now = Date.now();
  const base = { id: "q1", ts: now - 1000, panelId: "cbc", band: "child",
    sex: "female", patientLabel: "Bed 4", images: [img] };
  const other = { ...base, id: "q2", ts: now - 500, patientLabel: "Bed 5" };

  // holdPayloadChars: exact for valid, Infinity (refuse-direction)
  // for anything unreadable/junk — never NaN, never throw.
  check(Q.holdPayloadChars(base) === img.length, "B chars valid exact");
  check(Q.holdPayloadChars({ ...base, images: [], pdf: "data:application/pdf;base64,AAAA" }) ===
    "data:application/pdf;base64,AAAA".length, "B chars pdf exact");
  check(Q.holdPayloadChars({ ...base, images: undefined, pdf: undefined }) === 0,
    "B chars absent payload 0");
  const hostileItems = [
    ["revoked item", revoked({ ...base })],
    ["null item", null], ["junk item", 42], ["string item", "x"],
    ["revoked images", { ...base, images: revoked([img]) }],
    ["images non-array", { ...base, images: "nope" }],
    ["image element junk", { ...base, images: [42] }],
    ["pdf junk", { ...base, images: [], pdf: 42 }],
    ["images length trap", { ...base, images: new Proxy([img], {
      get(t, k) { if (k === "length") return -1; return t[k]; } }) }],
    ["images huge length trap", { ...base, images: new Proxy([img], {
      get(t, k) { if (k === "length") return 1e9; return t[k]; } }) }],
  ];
  for (const field of ["images", "pdf"]) {
    const e = { ...base };
    Object.defineProperty(e, field, { enumerable: true,
      get() { throw new Error(`hostile ${field}`); } });
    hostileItems.push([`throwing ${field} getter`, e]);
  }
  for (const [label, item] of hostileItems) {
    const got = noThrow(() => Q.holdPayloadChars(item), `B chars ${label}`);
    check(got === Infinity, `B chars ${label} -> Infinity, got ${got}`);
  }

  // holdPayloadHash: stable + payload-sensitive for valid (persisted
  // tombstone format preserved); "unreadable" for hostile/junk —
  // a value no valid payload hashes to, so no wrongful tombstone.
  const h = Q.holdPayloadHash(base);
  check(/^[0-9a-z]+\.[0-9a-z]+\.\d+$/.test(h), `B hash valid format ${h}`);
  check(Q.holdPayloadHash({ ...base }) === h, "B hash stable");
  check(Q.holdPayloadHash(other) !== h, "B hash payload-sensitive");
  check(Q.holdPayloadHash({ ...base, id: "zzz", ts: 1 }) === h,
    "B hash ignores id/ts (tombstone identity)");
  for (const [label, item] of hostileItems) {
    const got = noThrow(() => Q.holdPayloadHash(item), `B hash ${label}`);
    check(got === "unreadable", `B hash ${label} -> unreadable, got ${got}`);
  }
  check(noThrow(() => Q.holdPayloadHash({ ...base, images: [img, img, img, img] }),
    "B hash >3 images") === "unreadable", "B hash >3 images unreadable");

  // add/remove: hostile list/item refuse/no-op, original list kept
  // by reference (nothing evicted, no removal claimed); valid paths
  // unchanged.
  const list = [base];
  let r = noThrow(() => Q.addRestoreFailedHoldChecked(list, revoked({ ...other })),
    "B add revoked item");
  check(r && r.outcome === "refused-full" && r.list === list,
    `B add revoked item refused, list kept (${r && r.outcome})`);
  const revokedList = revoked([base]);
  r = noThrow(() => Q.addRestoreFailedHoldChecked(revokedList, other), "B add revoked list");
  check(r && r.outcome === "refused-full" && r.list === revokedList,
    "B add revoked list refused, list kept");
  for (const [label, badList] of [
    ["null list", null], ["junk list", {}],
    ["lying length list", new Proxy([base], {
      get(t, k) { if (k === "length") return -1; return t[k]; } })],
    ["huge length list", new Proxy([base], {
      get(t, k) { if (k === "length") return 1e9; return t[k]; } })],
    ["throwing element list", new Proxy([base], {
      get(t, k) { if (k === "0") throw new Error("element"); return t[k]; } })],
  ]) {
    r = noThrow(() => Q.addRestoreFailedHoldChecked(badList, other), `B add ${label}`);
    check(r && r.outcome === "refused-full" && r.list === badList,
      `B add ${label} refused, list kept`);
    const rem = noThrow(() => Q.removeRestoreFailedHold(badList, base), `B remove ${label}`);
    check(rem === badList, `B remove ${label} no-op, list kept`);
  }
  check(noThrow(() => Q.removeRestoreFailedHold(revokedList, base), "B remove revoked list")
    === revokedList, "B remove revoked list no-op");
  check(noThrow(() => Q.removeRestoreFailedHold(list, revoked({ ...base })),
    "B remove revoked item") === list, "B remove revoked item no-op");
  r = Q.addRestoreFailedHoldChecked(list, other);
  check(r.outcome === "added" && r.list.length === 2 && r.list[0] === base && r.list[1] === other,
    "B add valid unchanged");
  r = Q.addRestoreFailedHoldChecked(r.list, { ...other });
  check(r.outcome === "duplicate" && r.list.length === 2, "B add duplicate unchanged");
  check(Q.removeRestoreFailedHold([base, other], base).length === 1, "B remove valid unchanged");
  check(Q.addRestoreFailedHold([], base).length === 1, "B add wrapper valid");

  // enqueue: revoked/throwing entry -> named invalid, no write;
  // changing getters store only the validated snapshot; extra
  // fields dropped; valid enqueue unchanged.
  globalThis.__labStore = {};
  const entry = { panelId: "cbc", band: "child", sex: "female",
    patientLabel: "Bed 4", images: [img] };
  let enq;
  try { enq = await Q.enqueueScanChecked(revoked({ ...entry })); }
  catch (e) { check(false, `B enqueue revoked rejected ${e.name}: ${e.message}`); }
  check(enq && enq.ok === false && enq.reason === "invalid",
    `B enqueue revoked -> invalid, got ${JSON.stringify(enq && { ok: enq.ok, reason: enq.reason })}`);
  check((await Q.loadQueueResult()).items.length === 0, "B enqueue revoked wrote nothing");
  for (const field of ["panelId", "band", "sex", "patientLabel", "images", "pdf"]) {
    const e = { ...entry };
    Object.defineProperty(e, field, { enumerable: true,
      get() { throw new Error(`hostile ${field}`); } });
    try { enq = await Q.enqueueScanChecked(e); }
    catch (err) { check(false, `B enqueue throwing ${field} rejected ${err.name}`); }
    check(enq && enq.ok === false && enq.reason === "invalid",
      `B enqueue throwing ${field} -> invalid`);
  }
  check((await Q.loadQueueResult()).items.length === 0, "B enqueue hostile wrote nothing");
  let reads = 0;
  const changing = { ...entry, extraJunk: "drop me" };
  Object.defineProperty(changing, "images", { enumerable: true,
    get() { return reads++ === 0 ? [img] : ["not-a-data-url"]; } });
  try { enq = await Q.enqueueScanChecked(changing); }
  catch (e) { check(false, `B enqueue changing rejected ${e.name}`); }
  check(enq && enq.ok === true && enq.queue[0].images[0] === img &&
    !("extraJunk" in enq.queue[0]),
    "B enqueue changing images stores validated snapshot, extras dropped");
  const stored = (await Q.loadQueueResult()).items;
  check(stored.length === 1 && stored[0].images[0] === img, "B enqueue stored snapshot reloads");

  // save holds: revoked list / removed never reject; persisted
  // holds preserved; unreadable removed flags removalAtRisk.
  globalThis.__labStore = {};
  let save = await Q.saveRestoreFailedHoldsChecked([base]);
  check(save.ok === true && save.finalHolds.length === 1, "B save valid unchanged");
  try { save = await Q.saveRestoreFailedHoldsChecked(revoked([other])); }
  catch (e) { check(false, `B save revoked list rejected ${e.name}: ${e.message}`); }
  check(save && save.droppedSessionInvalid >= 1 &&
    save.finalHolds.some(x => x.id === "q1"),
    `B save revoked list: session invalid counted, persisted kept (invalid=${save && save.droppedSessionInvalid})`);
  try { save = await Q.saveRestoreFailedHoldsChecked([base], revoked([other])); }
  catch (e) { check(false, `B save revoked removed rejected ${e.name}: ${e.message}`); }
  check(save && save.removalAtRisk === true, "B save revoked removed -> removalAtRisk");
  try { save = await Q.saveRestoreFailedHoldsChecked([revoked({ ...other })], [revoked({ ...base })]); }
  catch (e) { check(false, `B save revoked items rejected ${e.name}: ${e.message}`); }
  check(save && save.droppedSessionInvalid >= 1, "B save revoked items counted invalid");

  // Fuzz: junk items/lists never throw out of the sibling helpers.
  const junk = [null, undefined, 0, 42, NaN, true, "x", "", Symbol("j"), 10n,
    {}, [], [base], revoked({}), revoked([base]), () => 1];
  for (let i = 0; i < 5000; i++) {
    const item = junk[Math.floor(rnd() * junk.length)];
    const lst = junk[Math.floor(rnd() * junk.length)];
    const c = noThrow(() => Q.holdPayloadChars(item), `B fuzz chars ${i}`);
    check(typeof c === "number" && !Number.isNaN(c) && c >= 0, `B fuzz chars sane ${i}: ${c}`);
    const hh = noThrow(() => Q.holdPayloadHash(item), `B fuzz hash ${i}`);
    check(typeof hh === "string" && hh.length > 0, `B fuzz hash sane ${i}`);
    const a = noThrow(() => Q.addRestoreFailedHoldChecked(lst, item), `B fuzz add ${i}`);
    check(a && ["added", "duplicate", "refused-full"].includes(a.outcome),
      `B fuzz add outcome ${i}`);
    noThrow(() => Q.removeRestoreFailedHold(lst, item), `B fuzz remove ${i}`);
    cases++; // remove no-throw counted
  }
  console.log(viol ? "FAIL 33C-B" : "PASS 33C-B sibling helpers hostile-safe, valid paths preserved");
})();

// --- C: lying rows length + late-critical enumeration
{
  const spoken = (opts) => SP.buildSpokenSummary(opts);
  const tail = "Decision support only — verify against the printed report.";
  const crit = { name: "Potassium", display: "7.1 mmol/L", flag: "critical-high" };
  for (const len of [-1, null, "1", 2.5, 1n, NaN, Infinity, 201, undefined, {}]) {
    const rows = new Proxy([crit], {
      get(t, k) { if (k === "length") return len; return t[k]; } });
    const s = noThrow(() => spoken({ panelTitle: "Electrolytes", rows }),
      `C lying length ${String(len)}`);
    check(typeof s === "string" && s.includes("could not be read") &&
      !s.includes("No values were entered") && !s.includes("All entered values") &&
      s.endsWith(tail),
      `C lying length ${String(len)} unreadable -> ${s}`);
  }
  const throwLen = new Proxy([crit], {
    get(t, k) { if (k === "length") throw new Error("length"); return t[k]; } });
  check(spoken({ panelTitle: "Electrolytes", rows: throwLen }).includes("could not be read"),
    "C throwing length unreadable");
  check(spoken({ panelTitle: "Electrolytes", rows: [] }).includes("No values were entered."),
    "C genuine empty rows preserved");
  check(spoken({ panelTitle: "Electrolytes", rows: [crit] })
    .includes("Potassium: 7.1 mmol/L — critical high."), "C genuine critical preserved");

  // 31 abnormal, 31st critical: critical named, remainder honest.
  const rows31 = Array.from({ length: 30 }, (_, i) =>
    ({ name: `Analyte${i}`, display: "1 unit", flag: "high" }));
  rows31.push({ name: "LateCritical", display: "9 unit", flag: "critical-high" });
  const s31 = spoken({ panelTitle: "Panel", rows: rows31 });
  check(s31.includes("LateCritical: 9 unit — critical high.") &&
    s31.includes("1 more value was not read aloud") && s31.length < 6000,
    `C 31st critical named with remainder -> ...${s31.slice(-220)}`);
  check(!s31.includes("Analyte29:"), "C overflow omits a lower-severity row, not the critical");
  // 31st alert likewise; attention beats borderline on overflow.
  const rowsAlert = Array.from({ length: 30 }, (_, i) =>
    ({ name: `Border${i}`, display: "1 unit", flag: "borderline" }));
  rowsAlert.push({ name: "LateAlert", display: "positive", flag: null, alert: true });
  const sAlert = spoken({ panelTitle: "Panel", rows: rowsAlert });
  check(sAlert.includes("LateAlert: positive — alert.") &&
    sAlert.includes("1 more value was not read aloud"),
    "C 31st alert named with remainder");
  // All-critical overflow keeps first 30 (loop32 behaviour).
  const rows40 = Array.from({ length: 40 }, (_, i) =>
    ({ name: `Analyte${i}`, display: "1 unit", flag: "critical-high" }));
  const s40 = spoken({ panelTitle: "Panel", rows: rows40 });
  check(s40.includes("Analyte29:") && !s40.includes("Analyte30:") &&
    s40.includes("10 more"), "C 40 critical first-30 + remainder preserved");
  // <=30 abnormal: order and wording byte-preserved (no reordering).
  const mixed = [
    { name: "FirstHigh", display: "1 unit", flag: "high" },
    { name: "SecondCritical", display: "2 unit", flag: "critical-high" },
  ];
  check(spoken({ panelTitle: "Panel", rows: mixed }) ===
    `Lab result. Panel. FirstHigh: 1 unit — high. SecondCritical: 2 unit — critical high. ${tail}`,
    "C <=30 order byte-preserved");
  const rows15 = Array.from({ length: 15 }, (_, i) =>
    ({ name: `Analyte${i}`, display: `${i + 1} unit`, flag: "high" }));
  const s15 = spoken({ panelTitle: "Panel", rows: rows15 });
  check(rows15.every(r => s15.includes(`${r.name}:`)) && !/more .*not read aloud/.test(s15),
    "C 15 abnormal all enumerated preserved");
  console.log(viol ? "FAIL 33C-C" : "PASS 33C-C lying length unreadable, late critical named");
}

// --- D: voice scan cap + lying voices length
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
    const fr = (n) => Array.from({ length: n }, () => ({ lang: "fr-FR" }));
    // en-GB past the old 200 cap is now chosen.
    let st = install(() => [...fr(201), { lang: "en-US" }, { lang: "en-GB" }]);
    check(SP.speakText("x") === true && st.spoken.voice?.lang === "en-GB",
      "D en-GB at 203 chosen");
    st = install(() => [...fr(9999), { lang: "en-GB" }]);
    check(SP.speakText("x") === true && st.spoken.voice?.lang === "en-GB",
      "D en-GB at 10000 chosen");
    // Huge junk list still speaks promptly with the earlier en-US.
    st = install(() => [{ lang: "en-US" }, ...fr(100_000), { lang: "en-GB" }]);
    check(noThrow(() => SP.speakText("x"), "D huge voices") === true &&
      st.spoken && st.spoken.voice?.lang === "en-US",
      "D huge voices still speaks (scan bounded)");
    // Lying length traps: speech still starts, default voice.
    for (const len of [-1, null, "2", 2.5, NaN, Infinity, 1n, {}]) {
      uttered = null;
      st = install(() => new Proxy([{ lang: "en-GB" }], {
        get(t, k) { if (k === "length") return len; return t[k]; } }));
      const ok = noThrow(() => SP.speakText("Lab result."), `D lying length ${String(len)}`);
      check(ok === true && st.spoken && uttered === "Lab result.",
        `D lying length ${String(len)} still speaks`);
    }
    // Valid preference preserved.
    st = install(() => [null, { lang: 42 }, { lang: "en" }, { lang: "en-US" }, { lang: "en-GB" }]);
    check(SP.speakText("x") === true && st.spoken.voice?.lang === "en-GB",
      "D en-GB preferred preserved");
    st = install(() => [{ lang: "fr-FR" }]);
    check(SP.speakText("x") === true && st.spoken.voice === undefined,
      "D no English voice -> default preserved");
  } finally {
    restore();
  }
  console.log(viol ? "FAIL 33C-D" : "PASS 33C-D voice scan cap raised, lying length still speaks");
}

console.log(`loop33c: ${cases} cases, ${viol} violations`);
if (viol) { console.error(violations.join("\n")); process.exit(1); }
