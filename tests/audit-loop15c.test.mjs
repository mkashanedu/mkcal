/**
 * Loop 15C (labs/Lab Scan) regression tests — reaudit-loop14-3-labs
 * findings M1-M4, m1-m3 (Misleading 4, Minor 3, Wrong 0).
 * Behavioural probes on compiled modules + AI prompt probe + wiring.
 * Run: TMPDIR=~/workspace/.tmp-test node tests/audit-loop15c.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop15c-"));

execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/labRanges.ts", "lib/labQueue.ts", "lib/labInterpret.ts",
  "lib/labMutex.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });

mkdirSync(join(outDir, "node_modules", "react-native"), { recursive: true });
writeFileSync(join(outDir, "node_modules", "react-native", "index.js"),
  "module.exports = { Platform: { OS: 'web' }, Linking: { openURL: async () => {} } };");
mkdirSync(join(outDir, "node_modules", "@react-native-async-storage", "async-storage"), { recursive: true });
writeFileSync(join(outDir, "node_modules", "@react-native-async-storage", "async-storage", "index.js"), `
  module.exports = { __esModule: true, default: {
    getItem: async (k) => { const f = globalThis.__labFail;
      if (f?.get || f?.getKeys?.includes(k)) throw new Error("get failed");
      const s = globalThis.__labStore || {}; return k in s ? s[k] : null; },
    setItem: async (k, v) => { const f = globalThis.__labFail;
      if (f?.set || f?.setKeys?.includes(k)) throw new Error("set failed");
      (globalThis.__labStore = globalThis.__labStore || {})[k] = v; },
    removeItem: async (k) => { const f = globalThis.__labFail;
      if (f?.removeKeys?.includes(k)) throw new Error("remove failed");
      const s = globalThis.__labStore || {}; delete s[k]; },
  } };`);
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const { LAB_PANELS, getRange } = R("constants/labRanges.js");
const {
  loadRestoreFailedHolds, saveRestoreFailedHoldsChecked,
  purgeDroppedHolds, purgeDroppedHoldsChecked,
} = R("lib/labQueue.js");
const { flagValue } = R("lib/labInterpret.js");
const fs = require("node:fs");
const readSrc = (rel) => fs.readFileSync(join(here, "..", rel), "utf8");
const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
const settings = readSrc("artifacts/picu-drug-dose/components/lab/LabSettingsView.tsx");

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}
async function atest(name, fn) {
  try { await fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}
const resetStore = () => { globalThis.__labStore = {}; globalThis.__labFail = null; };
const HOLD = "lab_scan_restore_hold_v1";
const BACKUP = "lab_scan_restore_hold_backup_v1";
const QUAR = "lab_scan_restore_hold_quarantine_v1";
const img = "data:image/jpeg;base64,AAAA";
const img2 = "data:image/jpeg;base64,BBBB";
const scan = (id, ts, extra = {}) => ({
  id, ts, panelId: "cbc", band: "child", sex: "unspecified",
  images: [img], ...extra,
});
const ids = (list) => list.map((x) => x.id);
const analyte = (pid, aid) =>
  LAB_PANELS.find((p) => p.id === pid).analytes.find((a) => a.id === aid);

/* M1 — pool-revealed holds are shown, not counted/announced dropped */
await atest("15C-M1 pool reveal counts: empty main + pool3, main15+pool10, +expired5", async () => {
  const now = Date.now();
  const pool10 = Array.from({ length: 10 }, (_, i) =>
    scan(`p${i}`, now - (i + 1) * 1000, { images: [img2] }));
  // empty main + pool of 3 -> all revealed, nothing dropped
  resetStore();
  globalThis.__labStore[BACKUP] = JSON.stringify(
    { v: 1, holds: [], removed: [], droppedRaw: pool10.slice(0, 3) });
  let r = await loadRestoreFailedHolds();
  assert.equal(r.items.length, 3, "pool holds revealed");
  assert.equal(r.poolRevealed, 3);
  assert.equal(r.droppedOverCap, 0, "revealed holds are not over-cap");
  assert.equal(r.droppedPreserved, 0);
  assert.equal(r.preservedValid, 0);
  assert.equal(r.dropped, 0, "nothing announced not-shown/rescan");
  // main15 + pool10 -> 20 shown (5 revealed), 5 preserved not shown
  resetStore();
  globalThis.__labStore[HOLD] = JSON.stringify(Array.from(
    { length: 15 }, (_, i) => scan(`m${i}`, now - (i + 1) * 2000)));
  globalThis.__labStore[BACKUP] = JSON.stringify(
    { v: 1, holds: [], removed: [], droppedRaw: pool10 });
  r = await loadRestoreFailedHolds();
  assert.equal(r.items.length, 20);
  assert.equal(r.poolRevealed, 5);
  assert.equal(r.droppedOverCap, 5, "only unrevealed excess counts");
  assert.equal(r.preservedValid, 5);
  assert.equal(r.droppedPreserved, 5);
  // mount re-save agrees with the load counts (no contradiction)
  const save = await saveRestoreFailedHoldsChecked(r.items);
  assert.equal(save.preservedValid, 5, "re-save preserved count matches load");
  assert.equal(save.preservedUnreadable, 0);
  // main15 + expired5 + pool10 -> expired announced, overCap still 5
  resetStore();
  const expired5 = Array.from({ length: 5 }, (_, i) =>
    scan(`e${i}`, now - 31 * 24 * 3600_000 - i * 1000));
  globalThis.__labStore[HOLD] = JSON.stringify([
    ...Array.from({ length: 15 }, (_, i) => scan(`m${i}`, now - (i + 1) * 2000)),
    ...expired5]);
  globalThis.__labStore[BACKUP] = JSON.stringify(
    { v: 1, holds: [], removed: [], droppedRaw: pool10 });
  r = await loadRestoreFailedHolds();
  assert.equal(r.items.length, 20);
  assert.equal(r.droppedExpired, 5);
  assert.equal(r.droppedOverCap, 5);
  // same malformed/expired payload in BOTH keys counts once (M2 dedupe)
  resetStore();
  const bad = scan("q-bad", now - 1000, { images: ["junk"] });
  const expired = scan("q-exp", now - 31 * 24 * 3600_000);
  globalThis.__labStore[HOLD] = JSON.stringify([bad, expired]);
  globalThis.__labStore[BACKUP] = JSON.stringify(
    { v: 1, holds: [bad, expired], removed: [], droppedRaw: [bad] });
  r = await loadRestoreFailedHolds();
  assert.equal(r.droppedMalformed, 1, "malformed deduped across keys");
  assert.equal(r.droppedExpired, 1, "expired deduped across keys");
  assert.equal(r.preservedUnreadable, 1);
  // mount wording: shown count from finalHolds, separate announcements
  assert.ok(/restoredShown/.test(tool) && /save\.finalHolds\.some/.test(tool),
    "restored count = holds actually shown after merge");
  assert.ok(!/unreadable or past the held-list limit and are not shown/.test(tool),
    "no combined unreadable/over-cap rescan announcement");
  assert.ok(/do not rescan them yet/.test(tool),
    "valid over-limit announcement says reveal, not rescan");
  resetStore();
});

/* M2 — overflow-write failure: shown saved, pool at risk, dedupe */
await atest("15C-M2 overflow failure = shownSaved + pool at risk; reload dedupes stale backup", async () => {
  const now = Date.now();
  const main20 = Array.from({ length: 20 }, (_, i) =>
    scan(`m${i}`, now - (i + 1) * 1000));
  const back10 = Array.from({ length: 10 }, (_, i) =>
    scan(`b${i}`, now - (i + 1) * 2000, { images: [img2] }));
  resetStore();
  globalThis.__labStore[HOLD] = JSON.stringify(main20);
  globalThis.__labStore[BACKUP] = JSON.stringify(
    { v: 1, holds: back10, removed: [] });
  let r = await loadRestoreFailedHolds();
  globalThis.__labFail = { setKeys: [BACKUP] };
  let save = await saveRestoreFailedHoldsChecked(r.items);
  globalThis.__labFail = null;
  assert.equal(save.ok, false, "pool not fully written — not claimed ok");
  assert.equal(save.shownSaved, true, "shown holds DID land in main store");
  assert.equal(save.backupSaved, false);
  assert.equal(save.preservedAtRisk, 5);
  assert.equal(save.removalAtRisk, false);
  assert.equal(JSON.parse(globalThis.__labStore[HOLD]).length, 25,
    "20 shown + 5 preserved in main");
  // reload: 10 distinct excess, not 15 (main pool vs stale backup dedupe)
  r = await loadRestoreFailedHolds();
  assert.equal(r.items.length, 20);
  assert.equal(r.droppedOverCap, 10, "deduped excess count");
  assert.equal(r.preservedValid, 10);
  assert.equal(r.droppedPreserved, 10);
  // discard a shown hold while backup write still fails: removal
  // landed in main, discarded scan is not in the stale backup
  globalThis.__labFail = { setKeys: [BACKUP] };
  save = await saveRestoreFailedHoldsChecked(r.items.slice(1), [r.items[0]]);
  globalThis.__labFail = null;
  assert.equal(save.shownSaved, true);
  assert.equal(save.removalAtRisk, false,
    "no false may-reappear for a removal that landed");
  r = await loadRestoreFailedHolds();
  assert.ok(!ids(r.items).includes("m0"), "discarded hold stays discarded");
  assert.equal(r.items.length, 20, "excess revealed into the freed slot");
  // converse: no prior backup, overflow from main pool, write fails
  // -> excess really is lost on reload, but announced at save time
  resetStore();
  globalThis.__labStore[HOLD] = JSON.stringify([...main20, ...back10]);
  r = await loadRestoreFailedHolds();
  assert.equal(r.preservedValid, 10);
  globalThis.__labFail = { setKeys: [BACKUP] };
  save = await saveRestoreFailedHoldsChecked(r.items);
  globalThis.__labFail = null;
  assert.equal(save.shownSaved, true);
  assert.equal(save.preservedAtRisk, 5, "loss announced via preservedAtRisk");
  r = await loadRestoreFailedHolds();
  assert.equal(r.items.length, 20, "shown holds survive reload");
  assert.equal(r.preservedValid, 5, "only the announced at-risk excess is gone");
  // stale backup DOES hold the removed scan -> removal honestly at risk
  resetStore();
  globalThis.__labStore[HOLD] = JSON.stringify(main20);
  globalThis.__labStore[BACKUP] = JSON.stringify(
    { v: 1, holds: [main20[0], ...back10], removed: [] });
  r = await loadRestoreFailedHolds();
  globalThis.__labFail = { setKeys: [BACKUP] };
  save = await saveRestoreFailedHoldsChecked(
    r.items.filter((x) => x.id !== "m0"), [main20[0]]);
  globalThis.__labFail = null;
  assert.equal(save.removalAtRisk, true,
    "stale backup copy of removed scan = may reappear, honestly");
  // UI state: pool-risk, not memory-only; beforeunload memory-only
  assert.ok(/"pool-risk"/.test(tool) && /result\.shownSaved \? "pool-risk"/.test(tool));
  assert.ok(/holdSaveState !== "memory"/.test(tool),
    "beforeunload warning only for memory-only holds");
  assert.ok(/saved on this device in this held list, so leaving Lab Scan will not lose it — but \$\{poolRiskNote\(holdPoolRisk\.valid, holdPoolRisk\.unreadable\)\}/.test(tool) &&
    /some over-limit held scans could NOT all be preserved/.test(tool),
    "pool-risk banner says shown saved, excess at risk (loop16 M2 composition)");
  resetStore();
});

/* M3 — AI explain composite/custom caveat (wiring + prompt probe) */
await atest("15C-M3 AI explain labels composite/custom; normal composite travels; prompt honours labels", async () => {
  assert.ok(!/callAi\("explain"/.test(tool),
    "AI explain disabled 2026-12-13");
  // 2026-12-26 exact-age UI: compositeFor centralises suppression
  // (custom range OR HL exact-age limit used).
  assert.ok(/const compositeFor = \(panel: LabPanel, a: Analyte\): boolean =>\s*!isCustom\(panel, a\) && !exactFor\(panel, a\) &&\s*isSubAgeComposite\(a, band, panel\.id\)/.test(tool),
    "compositeFor suppresses under custom + exact-age");
  assert.ok(/composite: compositeFor\(panel, a\)/.test(tool),
    "composite suppressed under custom, as other surfaces");
  assert.ok(!/aiContextNotes/.test(tool),
    "AI explain context removed 2026-12-13");
  // server rejects explain outright (AI answers disabled)
  process.env.GEMINI_API_KEY = "test-key-for-suite";
  const { handler } = require(join(here, "..", "netlify", "functions", "ai.js"));
  let fetched = false;
  global.fetch = async () => { fetched = true; throw new Error("must not fetch"); };
  const res = await handler({ httpMethod: "POST", headers: {},
    body: JSON.stringify({ task: "explain", lang: "en",
      items: [{ name: "Potassium", value: 5.6, unit: "mmol/L", flag: "high" }] }) });
  assert.equal(res.statusCode, 410);
  assert.equal(fetched, false);
});

/* M4 — purge banner count fresh + labels split */
await atest("15C-M4 purge counts refresh per save; banner/message split unreadable vs valid", async () => {
  const now = Date.now();
  resetStore();
  const bad = scan("q-bad", now - 1000, { images: ["junk"] });
  const main15 = Array.from({ length: 15 }, (_, i) =>
    scan(`m${i}`, now - (i + 1) * 1000));
  const pool10 = Array.from({ length: 10 }, (_, i) =>
    scan(`p${i}`, now - (i + 1) * 2000, { images: [img2] }));
  globalThis.__labStore[HOLD] = JSON.stringify([...main15, bad]);
  globalThis.__labStore[BACKUP] = JSON.stringify(
    { v: 1, holds: [], removed: [], droppedRaw: pool10 });
  const r = await loadRestoreFailedHolds();
  assert.equal(r.preservedUnreadable, 1, "malformed split out");
  assert.equal(r.preservedValid, 5, "valid excess split out (post-reveal)");
  const save = await saveRestoreFailedHoldsChecked(r.items);
  assert.equal(save.preservedUnreadable, 1);
  assert.equal(save.preservedValid, 5);
  assert.equal(save.droppedPreserved, 6);
  // wiring: counts refreshed in applyRestoreFailedScans, banner split
  assert.ok(/holdsUnreadable: result\.preservedUnreadable/.test(tool),
    "purge counts refresh from every save result");
  assert.ok(/holdsValid: result\.preservedValid/.test(tool));
  assert.ok(/valid held scan\(s\) are past the \$\{holdLimitLabel\}/.test(tool) &&
    /held-list limit \(\$\{MAX_RESTORE_HOLDS\} holds or total held size\)/.test(tool) &&
    /are NOT deleted by purging/.test(tool),
    "banner labels valid holds readable/kept, not unreadable");
  assert.ok(!/unreadable stored lab item\(s\) are preserved on this device \(capped\)/.test(tool),
    "old capped/unreadable banner gone");
  assert.ok(/No unreadable stored lab data was found to delete/.test(tool),
    "valid-only purge does not announce a deletion");
  assert.ok(/unreadable > 0 \? \(/.test(tool),
    "delete button only when unreadable data exists");
  resetStore();
});

/* m1 — urine RBC/pus/SG vs HL Table 19.1 disclosed, ranges unchanged */
test("15C-m1 urine microscopy/SG deviation from HL 19.1 disclosed in source+note", () => {
  const rbc = analyte("urine-stool", "u-rbc");
  const pus = analyte("urine-stool", "u-pus");
  const sg = analyte("urine-stool", "u-sg");
  const ph = analyte("urine-stool", "u-ph");
  assert.equal(getRange(rbc, "child").high, 3, "range unchanged");
  assert.equal(getRange(pus, "child").high, 5, "range unchanged");
  assert.equal(getRange(sg, "infant").low, 1.005, "range unchanged");
  assert.equal(getRange(sg, "neonate").low, 1.001);
  assert.equal(getRange(sg, "neonate").high, 1.025);
  assert.ok(/HL Table 19\.1/.test(rbc.source) && /<5 RBCs\/hpf/.test(rbc.source) &&
    /≤3/.test(rbc.source), "u-rbc source discloses HL <5 vs app ≤3");
  // loop16 M4: 4 is HL-normal (<5), 5 is abnormal by HL too
  assert.ok(/4 flags High here though HL Table 19\.1 normal is <5 RBCs\/hpf; 5 or more is abnormal by HL too/.test(rbc.note));
  assert.ok(!/4–5 flags High/.test(rbc.note), "5 never called HL-normal");
  assert.ok(/HL Table 19\.1/.test(pus.source) && /<5 WBCs\/hpf/.test(pus.source) &&
    /≤5/.test(pus.source), "u-pus source discloses HL <5 vs app ≤5");
  assert.ok(/exactly 5 is borderline by HL/.test(pus.note));
  assert.ok(/HL Table 19\.1 normal SG 1\.003–1\.030/.test(sg.source),
    "u-sg source cites HL range");
  assert.ok(/1\.003–1\.004 flags Low here though HL/.test(sg.note) &&
    /not an HL Table 19\.1 value/.test(sg.note),
    "u-sg note discloses neonate + infant-floor deviation");
  assert.ok(/HL Table 19\.1 normal pH 4\.5–8/.test(ph.source));
  // flag semantics the notes describe are the real ones
  assert.equal(flagValue(rbc, "child", 4, getRange(rbc, "child")), "high");
  assert.equal(flagValue(pus, "child", 5, getRange(pus, "child")), "normal");
  assert.equal(flagValue(sg, "infant", 1.004, getRange(sg, "infant")), "low");
});

/* m2 — purge partial honesty + bounded backup list */
await atest("15C-m2 purge partial reported; backup list bounded; retry completes", async () => {
  const now = Date.now();
  const bad = scan("q-bad", now - 1000, { images: ["junk"] });
  const good = scan("q-good", now - 2000);
  resetStore();
  globalThis.__labStore[HOLD] = JSON.stringify([good, bad]);
  globalThis.__labStore[QUAR] = "{older-quarantine";
  // backup stage lands, main write fails -> partial, not plain false
  globalThis.__labFail = { setKeys: [HOLD] };
  let purge = await purgeDroppedHoldsChecked();
  globalThis.__labFail = null;
  assert.equal(purge.ok, false);
  assert.equal(purge.partial, true, "partial deletion reported as partial");
  assert.ok(purge.deletedUnreadable >= 2, "malformed + quarantine counted");
  assert.ok(globalThis.__labStore[HOLD].includes("q-bad"),
    "main malformed still there after partial");
  // retry completes cleanly
  purge = await purgeDroppedHoldsChecked();
  assert.equal(purge.ok, true);
  assert.equal(purge.partial, false);
  assert.ok(!globalThis.__labStore[HOLD].includes("q-bad"));
  assert.equal(globalThis.__labStore[QUAR], undefined);
  assert.deepEqual(ids((await loadRestoreFailedHolds()).items), ["q-good"]);
  // first-stage failure deletes nothing -> not partial
  resetStore();
  globalThis.__labStore[HOLD] = JSON.stringify([good, bad]);
  globalThis.__labFail = { setKeys: [BACKUP], removeKeys: [BACKUP] };
  purge = await purgeDroppedHoldsChecked();
  globalThis.__labFail = null;
  assert.equal(purge.ok, false);
  assert.equal(purge.partial, false, "nothing deleted yet");
  assert.ok(globalThis.__labStore[HOLD].includes("q-bad"));
  // bounded backup list: 25 valid pool -> 20 backup holds + 5 overflow
  resetStore();
  const pool25 = Array.from({ length: 25 }, (_, i) =>
    scan(`v${i}`, now - (i + 1) * 1000, { images: [img2] }));
  globalThis.__labStore[BACKUP] = JSON.stringify(
    { v: 1, holds: [], removed: [], droppedRaw: pool25 });
  purge = await purgeDroppedHoldsChecked();
  assert.equal(purge.ok, true);
  assert.equal(purge.keptValid, 25, "valid holds kept, none deleted");
  const backup = JSON.parse(globalThis.__labStore[BACKUP]);
  assert.equal(backup.holds.length, 20, "backup holds bounded at 20");
  assert.equal(backup.droppedRaw.length, 5, "overflow preserved in droppedRaw");
  const r = await loadRestoreFailedHolds();
  assert.equal(r.items.length, 20);
  assert.equal(r.preservedValid, 5, "reload counts stay correct");
  assert.equal(await purgeDroppedHolds(), true, "boolean wrapper kept");
  // UI partial wording
  assert.ok(/only partly completed/.test(tool) &&
    /some unreadable payloads were already permanently deleted/.test(tool),
    "partial purge announced honestly in UI");
  resetStore();
});

/* m3 — composite caveat on confirm grid + settings */
test("15C-m3 composite marker on confirm-grid hint and settings default line", () => {
  assert.ok(/composite=\{compositeFor\(panel, a\)\}/.test(tool),
    "confirm grid passes composite (suppressed under custom/exact-age)");
  assert.ok(/⚠ sub-age composite — exact-age limit may differ/.test(tool),
    "rangeHint carries exact-age marker");
  assert.ok(/isSubAgeComposite\(analyte, band, panel\.id\)/.test(settings) &&
    /sub-age composite band — the published range spans several exact ages/.test(settings),
    "settings default-range line carries composite marker");
});

console.log(results.join("\n"));
const failed = results.filter((x) => x.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} pass`);
if (failed.length) process.exit(1);
