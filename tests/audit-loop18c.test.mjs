/**
 * Loop 18C (labs/Lab Scan) regression test — reaudit-loop17-3-labs
 * Wrong W1: an `ok` purge could hide a shown valid hold when the
 * best-effort tombstone clear failed. Triple state: main hold X is
 * tombstoned, but the backup list also holds X, so load shows X
 * (backup-hold exception) and purge keeps X in main while excluding
 * it from the rewritten backup list as a keptMain duplicate. The
 * first backup write kept X's tombstone verbatim and clearing it
 * after the main write was best-effort; if that clear failed, purge
 * still returned ok, the post-purge load filtered X as tombstoned
 * (exception gone — rewritten backup list lacks X), X reappeared
 * only as preservedUnreadable, and a second purge deleted it.
 * Fix: retire tombstones matching kept payloads (keptMain +
 * validCandidates) in the FIRST backup write; tombstones for
 * discarded payloads stay, so a partial purge (main write fails)
 * still filters discarded copies in the stale main store.
 * Fault injection: fail the backup clear only AFTER the main store
 * write has landed (the old best-effort seam), via both its
 * removeItem and setItem variants, plus a main-write failure for
 * the partial path.
 * Run: TMPDIR=~/workspace/.tmp-test node tests/audit-loop18c.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop18c-"));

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
      if (globalThis.__labFault && globalThis.__labFault("set", k))
        throw new Error("injected setItem failure: " + k);
      (globalThis.__labStore = globalThis.__labStore || {})[k] = v; },
    removeItem: async (k) => {
      if (globalThis.__labFault && globalThis.__labFault("remove", k))
        throw new Error("injected removeItem failure: " + k);
      const s = globalThis.__labStore || {};
      delete s[k]; },
  } };`);
const require = createRequire(import.meta.url);
const {
  loadRestoreFailedHolds, purgeDroppedHoldsChecked, holdPayloadHash,
} = require(join(outDir, "lib/labQueue.js"));
const fs = require("node:fs");
const queueSrc = fs.readFileSync(
  join(appDir, "lib", "labQueue.ts"), "utf8");

const results = [];
async function atest(name, fn) {
  try { await fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
  finally { globalThis.__labFault = null; globalThis.__labStore = {}; }
}
const HOLD = "lab_scan_restore_hold_v1";
const BACKUP = "lab_scan_restore_hold_backup_v1";
const scan = (id, ts, ch) => ({ id, ts, panelId: "cbc", band: "child",
  sex: "unspecified",
  images: [`data:image/jpeg;base64,${ch.repeat(400)}`] });
const tomb = (q) => ({ id: q.id, ts: q.ts, hash: holdPayloadHash(q) });
const malformed = (ts) => ({ id: "bad", ts, band: "child",
  panelId: "cbc", images: ["not-a-data-url"] });
/* Fail `op` on the backup key only once the main store write has
 * been attempted — i.e. exactly the old best-effort tombstone-clear
 * seam, never the first backup write. */
const failBackupClearAfterMain = (op) => {
  let mainWritten = false;
  return (o, k) => {
    if (o === "set" && k === HOLD) mainWritten = true;
    return mainWritten && o === op && k === BACKUP;
  };
};

await atest("18C-W1 audit probe: failed tombstone-clear removeItem cannot hide kept hold", async () => {
  const now = Date.now();
  const x = scan("x", now - 1000, "A");
  // Triple state: main [X, malformed], backup {holds:[X],
  // removed:[tombstone X]}. Load shows X, malformed purgeable.
  globalThis.__labStore = {};
  globalThis.__labStore[HOLD] = JSON.stringify([x, malformed(now - 2000)]);
  globalThis.__labStore[BACKUP] = JSON.stringify(
    { v: 1, holds: [x], removed: [tomb(x)], droppedRaw: [] });
  const before = await loadRestoreFailedHolds();
  assert.deepEqual(before.items.map((h) => h.id), ["x"],
    "before purge: X shown via backup-hold exception");
  assert.equal(before.preservedUnreadable, 1, "malformed preserved");
  globalThis.__labFault = failBackupClearAfterMain("remove");
  const purge = await purgeDroppedHoldsChecked();
  globalThis.__labFault = null;
  assert.equal(purge.ok, true);
  assert.equal(purge.deletedUnreadable, 1);
  const after = await loadRestoreFailedHolds();
  assert.deepEqual(after.items.map((h) => h.id), ["x"],
    "after ok purge: X still shown, not hidden as unreadable");
  assert.equal(after.preservedUnreadable, 0);
  const purge2 = await purgeDroppedHoldsChecked();
  assert.equal(purge2.ok, true);
  assert.equal(purge2.deletedUnreadable, 0,
    "second purge deletes nothing — X is not reclassified unreadable");
  const after2 = await loadRestoreFailedHolds();
  assert.deepEqual(after2.items.map((h) => h.id), ["x"]);
});

await atest("18C-W1 setItem clear variant: backupHolds non-empty, clear fails", async () => {
  const now = Date.now();
  const x = scan("x", now - 1000, "A");
  const y = scan("y", now - 2000, "B");
  // X triple state plus a second valid backup hold Y, so the
  // rewritten backup list is non-empty and the old clear was a
  // setItem(backup, removed: []).
  globalThis.__labStore = {};
  globalThis.__labStore[HOLD] = JSON.stringify([x, malformed(now - 3000)]);
  globalThis.__labStore[BACKUP] = JSON.stringify(
    { v: 1, holds: [x, y], removed: [tomb(x)], droppedRaw: [] });
  const before = await loadRestoreFailedHolds();
  assert.deepEqual(before.items.map((h) => h.id), ["x", "y"]);
  assert.equal(before.preservedUnreadable, 1);
  globalThis.__labFault = failBackupClearAfterMain("set");
  const purge = await purgeDroppedHoldsChecked();
  globalThis.__labFault = null;
  assert.equal(purge.ok, true);
  assert.equal(purge.deletedUnreadable, 1);
  assert.equal(purge.keptValid, 1, "Y kept via backup list");
  const after = await loadRestoreFailedHolds();
  assert.deepEqual(after.items.map((h) => h.id), ["x", "y"],
    "after ok purge: both X and Y still shown");
  assert.equal(after.preservedUnreadable, 0);
});

await atest("18C-W1 partial purge: discarded copy stays filtered, kept hold stays shown", async () => {
  const now = Date.now();
  const x = scan("x", now - 1000, "A");
  const z = scan("z", now - 2000, "C");
  // X kept (triple state), Z discarded (tombstone only, copy still
  // in main), plus a malformed entry. Fail the main-store write so
  // purge is partial after the first backup write: retiring ALL
  // tombstones up front would resurrect Z from the stale main
  // store; retiring none would hide X (backup list rewritten
  // without it). Only kept-payload tombstones may retire early.
  globalThis.__labStore = {};
  globalThis.__labStore[HOLD] =
    JSON.stringify([x, z, malformed(now - 3000)]);
  globalThis.__labStore[BACKUP] = JSON.stringify(
    { v: 1, holds: [x], removed: [tomb(x), tomb(z)], droppedRaw: [] });
  const before = await loadRestoreFailedHolds();
  assert.deepEqual(before.items.map((h) => h.id), ["x"]);
  assert.equal(before.preservedUnreadable, 2,
    "discarded Z copy + malformed preserved");
  let mainWrites = 0;
  globalThis.__labFault = (o, k) =>
    o === "set" && k === HOLD && ++mainWrites === 1;
  const purge = await purgeDroppedHoldsChecked();
  globalThis.__labFault = null;
  assert.equal(purge.ok, false);
  assert.equal(purge.partial, true, "main write failed after backup write");
  const mid = await loadRestoreFailedHolds();
  assert.deepEqual(mid.items.map((h) => h.id), ["x"],
    "partial: X shown, discarded Z still tombstone-filtered");
  assert.equal(mid.preservedUnreadable, 2,
    "partial: Z copy + malformed still purgeable, banner honest");
  const retry = await purgeDroppedHoldsChecked();
  assert.equal(retry.ok, true);
  assert.equal(retry.deletedUnreadable, 2);
  const after = await loadRestoreFailedHolds();
  assert.deepEqual(after.items.map((h) => h.id), ["x"]);
  assert.equal(after.preservedUnreadable, 0);
});

await atest("18C-W1 kept-payload tombstones retire in first backup write", async () => {
  assert.ok(/remainingTombstones = backup\.removed\.filter\(/.test(queueSrc),
    "purge computes tombstones remaining after kept-payload retirement");
  assert.ok(/\[\.\.\.keptMain, \.\.\.validCandidates\]/.test(queueSrc),
    "retirement covers keptMain + validCandidates payloads");
  assert.ok(/removed: remainingTombstones/.test(queueSrc),
    "first backup write carries only remaining tombstones");
});

console.log(results.join("\n"));
const failed = results.filter((x) => x.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} pass`);
if (failed.length) process.exit(1);
