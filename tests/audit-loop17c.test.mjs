/**
 * Loop 17C (labs/Lab Scan) regression test — reaudit-loop16-3-labs
 * Misleading M1: purge kept-valid split miscounted under the char
 * bound because the simulation offered candidates in candidate
 * order while the purge writes them reordered (backupHolds first,
 * overflowRaw last) and the post-purge load offers that written
 * order. Behavioural probes on the compiled module with mixed
 * payload sizes where an overflow candidate precedes a smaller
 * backup candidate; the purge split must agree with the actual
 * post-purge load.
 * Run: TMPDIR=~/workspace/.tmp-test node tests/audit-loop17c.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop17c-"));

execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/labRanges.ts", "lib/labQueue.ts", "lib/labMutex.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });

mkdirSync(join(outDir, "node_modules", "react-native"), { recursive: true });
writeFileSync(join(outDir, "node_modules", "react-native", "index.js"),
  "module.exports = { Platform: { OS: 'web' }, Linking: { openURL: async () => {} } };");
mkdirSync(join(outDir, "node_modules", "@react-native-async-storage", "async-storage"), { recursive: true });
writeFileSync(join(outDir, "node_modules", "@react-native-async-storage", "async-storage", "index.js"), `
  module.exports = { __esModule: true, default: {
    getItem: async (k) => { const s = globalThis.__labStore || {};
      return k in s ? s[k] : null; },
    setItem: async (k, v) => {
      (globalThis.__labStore = globalThis.__labStore || {})[k] = v; },
    removeItem: async (k) => { const s = globalThis.__labStore || {};
      delete s[k]; },
  } };`);
const require = createRequire(import.meta.url);
const {
  loadRestoreFailedHolds, purgeDroppedHoldsChecked,
} = require(join(outDir, "lib/labQueue.js"));
const fs = require("node:fs");
const queueSrc = fs.readFileSync(
  join(appDir, "lib", "labQueue.ts"), "utf8");

const results = [];
async function atest(name, fn) {
  try { await fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}
const HOLD = "lab_scan_restore_hold_v1";
const BACKUP = "lab_scan_restore_hold_backup_v1";
const PREFIX = "data:image/jpeg;base64,";
/* A valid held scan whose total payload is ~m million chars
 * (split over 2 images, each under the 14M per-image cap; a small
 * epsilon under mM so an exact-fit against the 84M bound fits). */
const bigScan = (id, ts, m) => {
  const total = m * 1_000_000 - 2000;
  const first = Math.ceil(total / 2);
  // base64 part length a multiple of 4 (sanitiser rejects %4==1)
  const img = (n) => PREFIX +
    "A".repeat(Math.floor((n - PREFIX.length) / 4) * 4);
  return { id, ts, panelId: "cbc", band: "child",
    sex: "unspecified", images: [img(first), img(total - first)] };
};

await atest("17C-M1 audit probe: purge split = post-purge load under char bound", async () => {
  const now = Date.now();
  // main = 1 kept hold ~20M chars; backup droppedRaw = 7 valid
  // holds ~17/16/8/28/19/17/6M chars (reaudit-loop16 probe).
  // Candidate-order simulation claims shown 4 / over-limit 3;
  // written order (backupHolds 17,16,8,28,6 then overflow 19,17)
  // actually shows 5, only 2 over-limit.
  globalThis.__labStore = {};
  globalThis.__labStore[HOLD] = JSON.stringify([bigScan("main", now - 1000, 20)]);
  const sizes = [17, 16, 8, 28, 19, 17, 6];
  globalThis.__labStore[BACKUP] = JSON.stringify({ v: 1, holds: [],
    removed: [], droppedRaw: sizes.map((m, i) =>
      bigScan(`c${i}`, now - (i + 2) * 1000, m)) });
  const purge = await purgeDroppedHoldsChecked();
  assert.equal(purge.ok, true);
  assert.equal(purge.keptValid, 7);
  assert.equal(purge.keptValidShown, 5,
    "shown counted in written (backupHolds -> overflow) order");
  assert.equal(purge.keptValidOverLimit, 2);
  const r = await loadRestoreFailedHolds();
  assert.equal(r.items.length, 6, "post-purge load: main + 5 shown");
  assert.deepEqual(r.items.map((h) => h.id),
    ["main", "c0", "c1", "c2", "c6", "c5"],
    "smaller backup hold c6 and overflow c5 revealed, c3/c4 not");
  assert.equal(r.preservedValid, purge.keptValidOverLimit,
    "purge over-limit agrees with post-purge load");
  assert.equal(r.preservedUnreadable, 0);
  globalThis.__labStore = {};
});

await atest("17C-M1 second mixed-size case: split agrees with load", async () => {
  const now = Date.now();
  // main ~16M; candidates 25/25/22/15/4/7/28/28M. Purge writes
  // backupHolds 25,25,22,4,7 + overflow 15,28,28; written-order
  // load shows 25,25,4,7 (4 shown / 4 over-limit), candidate
  // order would claim 3 shown.
  globalThis.__labStore = {};
  globalThis.__labStore[HOLD] = JSON.stringify([bigScan("main", now - 1000, 16)]);
  const sizes = [25, 25, 22, 15, 4, 7, 28, 28];
  globalThis.__labStore[BACKUP] = JSON.stringify({ v: 1, holds: [],
    removed: [], droppedRaw: sizes.map((m, i) =>
      bigScan(`c${i}`, now - (i + 2) * 1000, m)) });
  const purge = await purgeDroppedHoldsChecked();
  assert.equal(purge.ok, true);
  assert.equal(purge.keptValid, 8);
  assert.equal(purge.keptValidShown, 4);
  assert.equal(purge.keptValidOverLimit, 4);
  const r = await loadRestoreFailedHolds();
  assert.deepEqual(r.items.map((h) => h.id),
    ["main", "c0", "c1", "c4", "c5"]);
  assert.equal(r.preservedValid, purge.keptValidOverLimit,
    "purge over-limit agrees with post-purge load");
  globalThis.__labStore = {};
});

await atest("17C-M1 simulation iterates written order, not candidate order", async () => {
  assert.ok(/for \(const q of \[\.\.\.backupHolds, \.\.\.overflowRaw\]\)/
    .test(queueSrc), "kept-valid split simulates backupHolds -> overflowRaw");
});

console.log(results.join("\n"));
const failed = results.filter((x) => x.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} pass`);
if (failed.length) process.exit(1);
