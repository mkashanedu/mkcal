/**
 * Loop 16C (labs/Lab Scan) regression tests — reaudit-loop15-3-labs
 * findings M1-M4, m1-m3 (Misleading 4, Minor 3, Wrong 0).
 * Behavioural probes on compiled modules + AI prompt probe + wiring.
 * Run: TMPDIR=~/workspace/.tmp-test node tests/audit-loop16c.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop16c-"));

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
  purgeDroppedHoldsChecked, addRestoreFailedHoldChecked,
} = R("lib/labQueue.js");
const { flagValue } = R("lib/labInterpret.js");
const fs = require("node:fs");
const readSrc = (rel) => fs.readFileSync(join(here, "..", rel), "utf8");
const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
const aiSrc = readSrc("netlify/functions/ai.js");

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
const img = "data:image/jpeg;base64,AAAA";
const img2 = "data:image/jpeg;base64,BBBB";
const scan = (id, ts, extra = {}) => ({
  id, ts, panelId: "cbc", band: "child", sex: "unspecified",
  images: [img], ...extra,
});
const analyte = (pid, aid) =>
  LAB_PANELS.find((p) => p.id === pid).analytes.find((a) => a.id === aid);

/* M1 — purge kept-valid split shown vs over-limit */
await atest("16C-M1 purge keptValid split: shown backup holds are not over-limit", async () => {
  const now = Date.now();
  const bad = scan("q-bad", now - 1000, { images: ["junk"] });
  // main = 1 malformed, backup holds = 3, all shown, none over-limit
  resetStore();
  globalThis.__labStore[HOLD] = JSON.stringify([bad]);
  globalThis.__labStore[BACKUP] = JSON.stringify({ v: 1, removed: [],
    holds: [0, 1, 2].map((i) => scan(`b${i}`, now - (i + 1) * 1000)) });
  let r = await loadRestoreFailedHolds();
  assert.equal(r.items.length, 3);
  assert.equal(r.preservedValid, 0);
  let purge = await purgeDroppedHoldsChecked();
  assert.equal(purge.ok, true);
  assert.equal(purge.keptValid, 3);
  assert.equal(purge.keptValidShown, 3, "all 3 shown in banner");
  assert.equal(purge.keptValidOverLimit, 0, "none over-limit/unrevealed");
  // main15 + backup10 -> 5 backup holds shown, 5 over-limit
  resetStore();
  globalThis.__labStore[HOLD] = JSON.stringify(Array.from(
    { length: 15 }, (_, i) => scan(`m${i}`, now - (i + 1) * 1000)));
  globalThis.__labStore[BACKUP] = JSON.stringify({ v: 1, removed: [],
    holds: Array.from({ length: 10 }, (_, i) =>
      scan(`b${i}`, now - (i + 1) * 2000, { images: [img2] })) });
  purge = await purgeDroppedHoldsChecked();
  assert.equal(purge.keptValid, 10);
  assert.equal(purge.keptValidShown, 5);
  assert.equal(purge.keptValidOverLimit, 5);
  r = await loadRestoreFailedHolds();
  assert.equal(r.items.length, 20, "post-purge shown agrees");
  assert.equal(r.preservedValid, 5, "post-purge over-limit agrees");
  // pool25, no main -> 20 shown + 5 over-limit
  resetStore();
  globalThis.__labStore[BACKUP] = JSON.stringify({ v: 1, holds: [],
    removed: [], droppedRaw: Array.from({ length: 25 }, (_, i) =>
      scan(`v${i}`, now - (i + 1) * 1000, { images: [img2] })) });
  purge = await purgeDroppedHoldsChecked();
  assert.equal(purge.keptValid, 25);
  assert.equal(purge.keptValidShown, 20);
  assert.equal(purge.keptValidOverLimit, 5);
  // UI wording from the split, never keptValid as over-limit
  assert.ok(/keptValidShown/.test(tool) && /keptValidOverLimit/.test(tool) &&
    /shown in the held banner/.test(tool), "purge message splits shown/over-limit");
  assert.ok(!/keptValid\} valid over-limit/.test(tool),
    "old keptValid=over-limit wording gone");
  assert.ok(/holdsValid: after\s*\n?\s*\? after\.preservedValid\s*\n?\s*: holds\.keptValidOverLimit/.test(tool),
    "banner fallback count is over-limit only");
  resetStore();
});

/* M2 — preservedAtRisk split valid vs unreadable */
await atest("16C-M2 at-risk split: malformed-only overflow is not valid scans at risk", async () => {
  const now = Date.now();
  const main20 = Array.from({ length: 20 }, (_, i) =>
    scan(`m${i}`, now - (i + 1) * 1000));
  // audit probe: main20 + 1 valid excess + 10 malformed, backup write fails
  resetStore();
  const malformed10 = Array.from({ length: 10 }, (_, i) =>
    scan(`bad${i}`, now - (i + 1) * 500, { images: ["junk"] }));
  globalThis.__labStore[HOLD] = JSON.stringify(
    [...main20, scan("excess1", now - 30000, { images: [img2] }), ...malformed10]);
  let r = await loadRestoreFailedHolds();
  assert.equal(r.items.length, 20);
  assert.equal(r.preservedValid, 1);
  assert.equal(r.preservedUnreadable, 10);
  globalThis.__labFail = { setKeys: [BACKUP] };
  let save = await saveRestoreFailedHoldsChecked(r.items);
  globalThis.__labFail = null;
  assert.equal(save.shownSaved, true);
  assert.equal(save.preservedAtRisk, 6);
  assert.equal(save.preservedAtRiskValid, 0,
    "valid excess fits main cap and is preserved");
  assert.equal(save.preservedAtRiskUnreadable, 6,
    "all at-risk payloads are malformed");
  r = await loadRestoreFailedHolds();
  assert.equal(r.preservedValid, 1, "valid excess still preserved on reload");
  assert.equal(r.preservedUnreadable, 4, "only malformed payloads were lost");
  // converse: valid-only overflow -> all at-risk are valid
  resetStore();
  const back10 = Array.from({ length: 10 }, (_, i) =>
    scan(`b${i}`, now - (i + 1) * 2000, { images: [img2] }));
  globalThis.__labStore[HOLD] = JSON.stringify([...main20, ...back10]);
  r = await loadRestoreFailedHolds();
  globalThis.__labFail = { setKeys: [BACKUP] };
  save = await saveRestoreFailedHoldsChecked(r.items);
  globalThis.__labFail = null;
  assert.equal(save.preservedAtRisk, 5);
  assert.equal(save.preservedAtRiskValid, 5);
  assert.equal(save.preservedAtRiskUnreadable, 0);
  // mixed overflow splits both ways
  resetStore();
  globalThis.__labStore[HOLD] = JSON.stringify(
    [...main20, ...back10.slice(0, 8), ...malformed10.slice(0, 4)]);
  r = await loadRestoreFailedHolds();
  globalThis.__labFail = { setKeys: [BACKUP] };
  save = await saveRestoreFailedHoldsChecked(r.items);
  globalThis.__labFail = null;
  assert.equal(save.preservedAtRisk,
    save.preservedAtRiskValid + save.preservedAtRiskUnreadable);
  assert.ok(save.preservedAtRiskValid > 0 && save.preservedAtRiskUnreadable > 0,
    `mixed split valid=${save.preservedAtRiskValid} unreadable=${save.preservedAtRiskUnreadable}`);
  // UI consumers word from the valid part only
  assert.ok(/save\.preservedAtRiskValid > 0/.test(tool),
    "mount holdMsg rescan wording keyed on valid at-risk");
  assert.ok(/no readable held scan is at risk/.test(tool),
    "unreadable-only at-risk says no readable scan at risk");
  assert.ok(/poolRiskNote\(holdPoolRisk\.valid, holdPoolRisk\.unreadable\)/.test(tool),
    "pool-risk banner uses composition state");
  assert.ok(/held\.save\.shownSaved \? ` It is saved on this device in the held list/.test(tool),
    "restore-failed pool-risk save not called memory-only");
  resetStore();
});

/* M3 — unreadable-key payloads counted preserved-unreadable */
await atest("16C-M3 unreadable main/backup keys count in purge counts", async () => {
  const now = Date.now();
  // unreadable main alone (+ its quarantine copy)
  resetStore();
  globalThis.__labStore[HOLD] = "{broken-main";
  let r = await loadRestoreFailedHolds();
  assert.equal(r.loadFailed, true);
  assert.equal(r.preservedUnreadable, 1, "broken main counts once");
  assert.equal(r.droppedPreserved, 1);
  // unreadable backup beside valid excess: banner must not say none
  resetStore();
  globalThis.__labStore[HOLD] = JSON.stringify(Array.from(
    { length: 25 }, (_, i) => scan(`m${i}`, now - (i + 1) * 1000)));
  globalThis.__labStore[BACKUP] = "{broken-backup";
  r = await loadRestoreFailedHolds();
  assert.equal(r.backupUnread, true);
  assert.equal(r.preservedValid, 5);
  assert.equal(r.preservedUnreadable, 1, "broken backup counts once");
  assert.equal(r.droppedPreserved, 6);
  // save beside it can succeed in main — counts still truthful
  const save = await saveRestoreFailedHoldsChecked(r.items);
  assert.equal(save.ok, true);
  assert.equal(save.backupUnread, true);
  assert.equal(save.preservedUnreadable, 1,
    "save result keeps unreadable backup in purge count");
  assert.equal(save.droppedPreserved,
    save.preservedUnreadable + save.preservedValid);
  // purge refuses blind; post-refusal load still counts it (banner stays)
  const purge = await purgeDroppedHoldsChecked();
  assert.equal(purge.ok, false);
  assert.equal(purge.refusedUnreadable, true);
  r = await loadRestoreFailedHolds();
  assert.equal(r.preservedUnreadable, 1,
    "refused purge data still counted — banner/button remain");
  // both keys unreadable -> 2
  resetStore();
  globalThis.__labStore[HOLD] = "{broken-main";
  globalThis.__labStore[BACKUP] = "{broken-backup";
  r = await loadRestoreFailedHolds();
  assert.equal(r.preservedUnreadable, 2, "main + backup each count");
  // main unreadable, save to backup: main key in save counts
  resetStore();
  globalThis.__labStore[HOLD] = "{broken-main";
  const save2 = await saveRestoreFailedHoldsChecked([scan("s1", now - 1000)]);
  assert.equal(save2.backupSaved, true);
  assert.equal(save2.preservedUnreadable, 1, "unreadable main in save count");
  // UI: post-purge counts from load even when loadFailed
  assert.ok(/holdsUnreadable: after\s*\n?\s*\? after\.preservedUnreadable/.test(tool),
    "purge refresh uses load counts incl. unreadable keys");
  resetStore();
});

/* M4 — u-rbc note: 4 HL-normal, 5 abnormal by HL too */
test("16C-M4 u-rbc note correct vs HL Table 19.1 (<5)", () => {
  const rbc = analyte("urine-stool", "u-rbc");
  assert.equal(getRange(rbc, "child").high, 3, "range unchanged");
  assert.ok(/4 flags High here though HL Table 19\.1 normal is <5 RBCs\/hpf; 5 or more is abnormal by HL too/.test(rbc.note));
  assert.ok(!/4–5 flags High/.test(rbc.note), "5 never implied HL-normal");
  assert.equal(flagValue(rbc, "child", 4, getRange(rbc, "child")), "high");
  assert.equal(flagValue(rbc, "child", 5, getRange(rbc, "child")), "high");
});

/* m1 — valid excess announced once, post-re-save */
test("16C-m1 valid excess announced once from post-re-save state", () => {
  assert.ok(!/r\.droppedOverCap > 0\)\s*\n\s*warn\(/.test(tool),
    "no duplicate load-time over-cap warning");
  assert.ok(/announced ONCE, from\s*\n?\s*\/\/ the post-re-save state/.test(tool));
  assert.ok(/notShownValid > 0/.test(tool) && /do not rescan them yet/.test(tool),
    "single holdMsg announcement keeps reveal-not-rescan wording");
});

/* m2 — held-list limit wording covers count OR total size */
test("16C-m2 limit wording names count or total size; char bound refuses", () => {
  assert.ok(/held-list limit \(\$\{MAX_RESTORE_HOLDS\} holds or total held size\)/.test(tool),
    "limit label covers char bound");
  assert.ok(!/held-list limit \(\$\{MAX_RESTORE_HOLDS\}\)/.test(tool),
    "no count-only limit wording left");
  assert.ok(/freeing count and size/.test(tool),
    "reveal instruction frees size as well as slots");
  assert.ok(/held-scan list is also full \(\$\{holdLimitLabel\}\)/.test(tool),
    "refused-full wording uses count-or-size label");
  // behavioural: char bound refuses well under the count bound
  const now = Date.now();
  const big = (id) => scan(id, now - 1000, { images: ["x".repeat(50_000_000)] });
  const one = addRestoreFailedHoldChecked([], big("big1"));
  assert.equal(one.outcome, "added");
  const two = addRestoreFailedHoldChecked(one.list, big("big2"));
  assert.equal(two.outcome, "refused-full",
    "2 holds refused on total size, not count (20)");
  assert.equal(two.list.length, 1, "existing hold never evicted");
});

/* m3 — AI explain disabled 2026-12-13: server rejects explain */
await atest("16C-m3 AI explain disabled server-side", async () => {
  assert.ok(!/callAi\("explain"/.test(tool), "no explain call in client");
  process.env.GEMINI_API_KEY = "test-key-for-suite";
  const { handler } = require(join(here, "..", "netlify", "functions", "ai.js"));
  let fetched = false;
  global.fetch = async () => { fetched = true; throw new Error("must not fetch"); };
  const res = await handler({ httpMethod: "POST", headers: {},
    body: JSON.stringify({ task: "explain", lang: "en",
      items: [{ name: "Potassium", value: 6.1, unit: "mmol/L", flag: "high" }], notes: [] }) });
  assert.equal(res.statusCode, 410);
  assert.equal(fetched, false);
});

console.log(results.join("\n"));
const failed = results.filter((x) => x.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} pass`);
if (failed.length) process.exit(1);
