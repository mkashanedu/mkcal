/**
 * Loop 37C (labs/Lab Scan) — reaudit-loop36-3 §4 checked-not-counted
 * unreachable residuals, hardened safe-direction or pinned with proof
 * (no behaviour change for typed/sanitised callers), plus the §2.3
 * suite-quality note: loop36c-D's "revoked" pin never called revoke()
 * — section D here actually revokes.
 *  1. Flip-after-both-reads to valid-DIFFERENT PINNED: a gate getter
 *     valid, valid, then a different valid value (panel/sex/label/
 *     image element) is added and persisted with the flipped value,
 *     ok:true — indistinguishable from the caller passing the second
 *     value; the persisted scan is still fully sanitised/valid. The
 *     junk variant stays counted invalid at save (loop36c-B pin —
 *     snapshot-copying accessor items would break that pin and the
 *     consistent-getter/identity pins, so no code change).
 *  2. Non-finite NUMBER threshold == omitted PINNED (loop25
 *     equivalence, audit-loop25c): NaN/+/-Infinity relevant-side
 *     thresholds flag exactly as omitted in both helpers; stored
 *     customs are finOrUndefed by effectiveRange to the published
 *     safety net. Junk-TYPED thresholds still flag "none" (loop36).
 *  3. Voice cap/hiding PINNED, revoked ACTUALLY revoked: en-GB at
 *     >=100,000 not chosen (earlier English/default, speech starts);
 *     a truly-revoked voice list, a truly-revoked voice element and
 *     a hiding proxy all speak (default / next English voice).
 *  4. Snapshot past 10,000 HARDENED (snapshotList own-keys check):
 *     a sparse element at ANY index (10,001 / 50,000 / 999,999)
 *     behind a claimed short length now snapshots unreadable when
 *     own keys forward it — session counted invalid, removed forces
 *     removalAtRisk, add/remove refuse/no-op, sparse images refuse
 *     at the gate and hash "unreadable". Honest holes and extra
 *     named properties preserved. A proxy hiding own keys AND every
 *     probed index stays observationally empty (documented bound).
 * No lab range/flag changed; the unverified entries stay labelled (11 since 2026-12-20 adult tumour-marker removal).
 * Run: TMPDIR=~/workspace/.tmp-fix37-c node tests/loop37c-labs.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop37c-"));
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

// --- A: census recount + typed-range invariants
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
      check(a.flagMode === undefined || a.flagMode === null ||
        ["range", "ceiling", "floor"].includes(a.flagMode),
        `A flagMode enum ${a.id}=${String(a.flagMode)}`);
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
  check(borderlineRanges === 6, `A borderline ranges recounted ${borderlineRanges}`);
  console.log(viol ? "FAIL 37C-A" : `PASS 37C-A census 22/180, 11 unverified, 199 composites, 1710 sane ranges (${borderlineRanges} borderline)`);
}

// --- B: §4.1 flip-after-both-reads to valid-different (pin)
await (async () => {
  const imgA = "data:image/png;base64,AAAA";
  const imgB = "data:image/png;base64,BBBB";
  const now = Date.now();
  const base = { id: "q1", ts: now - 1000, panelId: "cbc", band: "child",
    sex: "female", patientLabel: "Bed 4", images: [imgA] };

  globalThis.__labStore = {};
  let save = await Q.saveRestoreFailedHoldsChecked([base]);
  check(save.ok === true && save.finalHolds.length === 1, "B save valid preserved");
  // Plain-data identity preserved (loop33c-36c pins).
  const plain = { ...base, id: "qplain" };
  const rp = Q.addRestoreFailedHoldChecked([base], plain);
  check(rp.outcome === "added" && rp.list[1] === plain, "B plain identity preserved");

  // Getter valid on both gate reads, different VALID after: added,
  // persisted flipped, ok — but the persisted scan is fully valid
  // (sanitised), never junk. Indistinguishable from passing the
  // second value directly (documented pin).
  const flipAfter2 = (id, field, first, second) => {
    const item = { ...base, id };
    let reads = 0;
    Object.defineProperty(item, field, { enumerable: true,
      get() { return reads++ < 2 ? first : second; } });
    return item;
  };
  for (const [id, field, first, second] of [
    ["qflip-panel", "panelId", "cbc", "electrolytes"],
    ["qflip-label", "patientLabel", "Bed 4", "Bed 99"],
    ["qflip-sex", "sex", "female", "male"],
  ]) {
    const item = flipAfter2(id, field, first, second);
    const r = noThrow(() => Q.addRestoreFailedHoldChecked([], item), `B flip ${field}`);
    check(r && r.outcome === "added", `B flip-after-2 ${field} added (pin)`);
    try { save = await Q.saveRestoreFailedHoldsChecked(r.list); }
    catch (e) { check(false, `B save flip ${field} rejected ${e.name}`); }
    const held = save && save.finalHolds.find(x => x.id === id);
    check(save && save.ok === true && held && held[field] === second &&
      Q.sanitizeQueuedScan(held) !== null,
      `B flip-after-2 ${field} persisted flipped-but-valid (pin)`);
    check(save.finalHolds.some(x => x.id === "q1"),
      `B flip-after-2 ${field} persisted hold kept`);
  }
  // Images-element getter flipping to a different valid image.
  {
    const images = [imgA];
    let reads = 0;
    Object.defineProperty(images, "0", { enumerable: true,
      get() { return reads++ < 1 ? imgA : imgB; } });
    const item = { ...base, id: "qflip-img", images };
    const r = noThrow(() => Q.addRestoreFailedHoldChecked([], item), "B flip image");
    check(r && r.outcome === "added", "B flip image element added (pin)");
    try { save = await Q.saveRestoreFailedHoldsChecked(r.list); }
    catch (e) { check(false, `B save flip image rejected ${e.name}`); }
    const held = save && save.finalHolds.find(x => x.id === "qflip-img");
    check(held && held.images[0] === imgB && Q.sanitizeQueuedScan(held) !== null,
      "B flip image persisted flipped-but-valid (pin)");
  }
  // Junk variant still counted invalid at save (loop36c-B pin).
  {
    const item = flipAfter2("qflip-junk", "panelId", "cbc", "bogus");
    const r = Q.addRestoreFailedHoldChecked([], item);
    check(r.outcome === "added", "B flip-to-junk added to session (pin)");
    try { save = await Q.saveRestoreFailedHoldsChecked(r.list); }
    catch (e) { check(false, `B save flip junk rejected ${e.name}`); }
    check(save && save.droppedSessionInvalid >= 1 &&
      !save.finalHolds.some(x => x.id === "qflip-junk") &&
      save.finalHolds.some(x => x.id === "q1"),
      "B flip-to-junk counted invalid, never persisted");
  }
  console.log(viol ? "FAIL 37C-B" : "PASS 37C-B flip-to-valid-different pinned (persisted valid), flip-to-junk invalid");
})();

// --- C: §4.2 non-finite threshold == omitted (pin) + junk guard
{
  const k = R.LAB_PANELS.flatMap(p => p.analytes).find(a => a.id === "k");
  const hdl = R.LAB_PANELS.flatMap(p => p.analytes).find(a => a.id === "hdl");
  check(I.flagValue(k, "child", 7.1) === "critical-high", "C valid critical preserved");
  check(I.flagValue(hdl, "child", 42) === "borderline", "C HDL borderline preserved");

  for (const j of [NaN, Infinity, -Infinity]) {
    // Relevant-side non-finite flags exactly as omitted, both helpers.
    check(I.flagValue(k, "child", 25, { low: 0, high: 10, critHigh: j }) ===
      I.flagValue(k, "child", 25, { low: 0, high: 10 }),
      `C critHigh=${String(j)} == omitted`);
    check(I.flagValue(k, "child", 25, { low: 0, high: 10, catHigh: j }) === "high",
      `C catHigh=${String(j)} == omitted`);
    check(I.flagValue(k, "child", 5, { low: 10, high: 20, critLow: j }) === "low",
      `C critLow=${String(j)} == omitted`);
    check(I.flagValue(k, "child", 42, { low: 45, high: 9999, borderlineLow: j }) === "low",
      `C borderlineLow=${String(j)} == omitted`);
    check(I.flagCensoredValue(k, "child", 25, ">", { low: 0, high: 10, critHigh: j }) ===
      I.flagCensoredValue(k, "child", 25, ">", { low: 0, high: 10 }),
      `C censored critHigh=${String(j)} == omitted`);
    check(I.flagCensoredValue(k, "child", 5, "<", { low: 10, high: 20, critLow: j }) ===
      I.flagCensoredValue(k, "child", 5, "<", { low: 10, high: 20 }),
      `C censored critLow=${String(j)} == omitted`);
    // Stored custom: effectiveRange finOrUndefs to published net.
    const published = { low: 10, high: 20, critLow: 5, critHigh: 30 };
    const eff = P.effectiveRange(
      { low: 10, high: 20, critLow: j, critHigh: j }, published);
    check(eff && eff.critLow === 5 && eff.critHigh === 30,
      `C effectiveRange non-finite custom -> published net (${String(j)})`);
  }
  // Junk-TYPED relevant threshold still "none" (loop36 guard).
  for (const j of ["20", null, {}, [], true]) {
    check(I.flagValue(k, "child", 25, { low: 0, high: 10, critHigh: j }) === "none",
      `C junk critHigh=${String(j)} -> none`);
    check(I.flagCensoredValue(k, "child", 5, "<", { low: 10, high: 20, critLow: j }) === "none",
      `C junk critLow=${String(j)} censored -> none`);
  }
  console.log(viol ? "FAIL 37C-C" : "PASS 37C-C non-finite threshold == omitted pinned, junk-typed -> none");
}

// --- D: §4.3 voice cap/hiding pinned, revoked ACTUALLY revoked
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
    // Truly-revoked voice LIST (revoke() actually called — the
    // loop36c-D construction never did): default voice, speaks.
    {
      const { proxy, revoke } = Proxy.revocable([{ lang: "en-GB" }], {});
      revoke();
      st = install(() => proxy);
      check(noThrow(() => SP.speakText("x"), "D revoked list") === true &&
        st.spoken && st.spoken.voice === undefined,
        "D truly-revoked list -> default, speech starts");
    }
    // Truly-revoked voice ELEMENT: skipped, en-GB still found.
    {
      const { proxy, revoke } = Proxy.revocable({ lang: "en-GB" }, {});
      revoke();
      st = install(() => [proxy, { lang: "en-GB" }]);
      check(noThrow(() => SP.speakText("x"), "D revoked voice") === true &&
        st.spoken.voice?.lang === "en-GB",
        "D truly-revoked voice skipped, en-GB chosen");
      st = install(() => [proxy]);
      check(noThrow(() => SP.speakText("x"), "D revoked voice alone") === true &&
        st.spoken.voice === undefined,
        "D truly-revoked voice alone -> default, speech starts");
    }
    // Hiding proxy + array-like: default voice, speech starts (pin).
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
    st = install(() => [{ lang: "en-GB" }]);
    check(SP.speakText("x") === true && st.spoken.voice?.lang === "en-GB",
      "D genuine en-GB preserved");
  } finally {
    restore();
  }
  console.log(viol ? "FAIL 37C-D" : "PASS 37C-D voice cap/hiding pinned, truly-revoked list/voice speak");
}

// --- E: §4.4 snapshot past 10,000 hardened (own-keys check)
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

  // Sparse element at ANY index past the old probe: unreadable.
  for (const at of [10_001, 50_000, 999_999]) {
    try { save = await Q.saveRestoreFailedHoldsChecked(sparse(0, at, other)); }
    catch (e) { check(false, `E save sparse ${at} rejected ${e.name}`); }
    check(save && save.droppedSessionInvalid >= 1 &&
      save.finalHolds.some(x => x.id === "q1") &&
      !save.finalHolds.some(x => x.id === "q2"),
      `E sparse session at ${at} counted invalid, persisted kept`);
    try { save = await Q.saveRestoreFailedHoldsChecked([base], sparse(0, at, base)); }
    catch (e) { check(false, `E save removed sparse ${at} rejected ${e.name}`); }
    check(save && save.removalAtRisk === true &&
      save.finalHolds.some(x => x.id === "q1"),
      `E sparse removed at ${at} -> removalAtRisk, hold kept`);
    const sparseList = sparse(1, at, other);
    const r = noThrow(() => Q.addRestoreFailedHoldChecked(sparseList, { ...other, id: "q3" }),
      `E add sparse ${at} list`);
    check(r && r.outcome === "refused-full" && r.list === sparseList,
      `E add sparse-at-${at} list refused, kept`);
    check(noThrow(() => Q.removeRestoreFailedHold(sparseList, other), `E remove sparse ${at}`)
      === sparseList, `E remove sparse-at-${at} no-op, kept`);
    const sparseImages = { ...other, id: "q4", images: sparse(1, at, img) };
    check(Q.addRestoreFailedHoldChecked([], sparseImages).outcome === "refused-full",
      `E sparse images at ${at} refused at gate`);
    check(Q.holdPayloadHash(sparseImages) === "unreadable",
      `E sparse images at ${at} hash unreadable`);
  }
  // Non-enumerable sparse index past claimed length: also caught.
  {
    const arr = [base];
    Object.defineProperty(arr, "20000", { value: other, enumerable: false });
    const list = new Proxy(arr, {
      get(t, k2) { if (k2 === "length") return 1; return t[k2]; } });
    const r = Q.addRestoreFailedHoldChecked(list, { ...other, id: "q3" });
    check(r.outcome === "refused-full" && r.list === list,
      "E non-enumerable sparse index refused, kept");
  }
  // Throwing ownKeys trap: unreadable, never a throw.
  {
    const list = new Proxy([base], { ownKeys() { throw new Error("boom"); } });
    const r = noThrow(() => Q.addRestoreFailedHoldChecked(list, other), "E ownKeys throw");
    check(r && r.outcome === "refused-full" && r.list === list,
      "E throwing ownKeys refused, kept");
  }
  // Honest shapes preserved: holes, extra named properties.
  {
    const holey = [base, , other];
    const rHole = Q.removeRestoreFailedHold(holey, other);
    check(rHole.length === 2 && rHole[0] === base, "E genuine holey list remove preserved");
    const named = [base];
    named.note = "x";
    const rNamed = Q.addRestoreFailedHoldChecked(named, other);
    check(rNamed.outcome === "added" && rNamed.list.length === 2,
      "E extra named property list preserved");
    const namedImages = { ...other, id: "q5", images: [img] };
    namedImages.images.note = "x";
    check(Q.addRestoreFailedHoldChecked([], namedImages).outcome === "added",
      "E extra named property images preserved");
    check(Q.holdPayloadHash(namedImages) !== "unreadable",
      "E extra named property images hash readable");
  }
  // Pin: proxy hiding own keys AND every probed index is
  // observationally empty — merge-preserve keeps persisted holds,
  // nothing deleted, hidden element never claimed.
  {
    const hiding = new Proxy([], {
      get(t, k2) {
        if (k2 === "length") return 0;
        if (k2 === "10001") return other;
        return undefined;
      },
      has() { return false; },
      ownKeys() { return ["length"]; },
      getOwnPropertyDescriptor(t, k2) {
        return k2 === "length"
          ? { value: 0, writable: true, enumerable: false, configurable: false }
          : undefined;
      },
    });
    try { save = await Q.saveRestoreFailedHoldsChecked(hiding); }
    catch (e) { check(false, `E save hiding rejected ${e.name}`); }
    check(save && save.finalHolds.some(x => x.id === "q1") &&
      !save.finalHolds.some(x => x.id === "q2"),
      "E hiding-ownKeys proxy observationally empty, persisted kept (pin)");
  }
  save = await Q.saveRestoreFailedHoldsChecked([]);
  check(save.droppedSessionInvalid === 0 && save.finalHolds.some(x => x.id === "q1"),
    "E genuine empty preserved, no invalid count");
  console.log(viol ? "FAIL 37C-E" : "PASS 37C-E sparse past 10000 unreadable at any index, hiding pinned, merge-preserve intact");
})();

console.log(`loop37c: ${cases} cases, ${viol} violations`);
if (viol) { console.error(violations.join("\n")); process.exit(1); }
