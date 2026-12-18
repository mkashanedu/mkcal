/**
 * Loop 12C (labs/Lab Scan) regression tests — reaudit-loop11-3-labs
 * findings W1/W2, M1–M4, m1–m3. Pure logic + source wiring checks.
 * Run: node tests/audit-loop12c.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop12c-"));

execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/labRanges.ts", "lib/labQueue.ts", "lib/labScanCore.ts",
  "lib/backup.ts", "lib/labShare.ts", "lib/labPrint.ts",
  "lib/labInterpret.ts", "lib/labMutex.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });

mkdirSync(join(outDir, "node_modules", "react-native"), { recursive: true });
writeFileSync(join(outDir, "node_modules", "react-native", "index.js"),
  "module.exports = { Platform: { OS: 'web' }, Linking: { openURL: async () => {} } };");
mkdirSync(join(outDir, "node_modules", "@react-native-async-storage", "async-storage"), { recursive: true });
writeFileSync(join(outDir, "node_modules", "@react-native-async-storage", "async-storage", "index.js"), `
  module.exports = { __esModule: true, default: {
    getItem: async (k) => { if (globalThis.__labFail?.get) throw new Error("get failed");
      const s = globalThis.__labStore || {}; return k in s ? s[k] : null; },
    setItem: async (k, v) => { if (globalThis.__labFail?.set) throw new Error("set failed");
      (globalThis.__labStore = globalThis.__labStore || {})[k] = v; },
    removeItem: async (k) => { const s = globalThis.__labStore || {}; delete s[k]; },
  } };`);
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const { LAB_PANELS, isSubAgeComposite } = R("constants/labRanges.js");
const {
  restoreQueuedScan, restoreQueuedScanChecked, queuedScansSamePayload,
  addRestoreFailedHold, removeRestoreFailedHold,
  loadRestoreFailedHolds, saveRestoreFailedHolds,
} = R("lib/labQueue.js");
const { mergeRestoreAdditions } = R("lib/backup.js");
const { stashEntryKey, pushStashEntry, ConfirmRecorder } = R("lib/labScanCore.js");
const { buildHandoverSummary } = R("lib/labShare.js");
const { buildLabSheetHtml } = R("lib/labPrint.js");
const fs = require("node:fs");
const readSrc = (rel) => fs.readFileSync(join(here, "..", rel), "utf8");
const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
const backupTool = readSrc("artifacts/picu-drug-dose/components/features/BackupTool.tsx");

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
const img = "data:image/jpeg;base64,AAAA";
const img2 = "data:image/jpeg;base64,BBBB";
const scan = (id, ts, extra = {}) => ({
  id, ts, panelId: "cbc", band: "child", sex: "unspecified",
  images: [img], ...extra,
});

/* W1 — multi-slot hold: second failure never overwrites first */
await atest("12C-W1 hold list keeps both failures; persists across leaving tool", async () => {
  const now = Date.now();
  const a = scan("q-a", now - 2000, { patientLabel: "Bed 1" });
  const b = scan("q-b", now - 1000, { images: [img2], patientLabel: "Bed 2" });
  let holds = addRestoreFailedHold([], a);
  holds = addRestoreFailedHold(holds, b); // second failure ADDS
  assert.deepEqual(holds.map((x) => x.id), ["q-a", "q-b"], "first hold not overwritten");
  holds = addRestoreFailedHold(holds, a); // identical re-hold dedupes
  assert.equal(holds.length, 2);
  // persisted: leaving/reloading the tool reloads both holds
  resetStore();
  assert.equal(await saveRestoreFailedHolds(holds), true);
  const loaded = await loadRestoreFailedHolds();
  assert.equal(loaded.loadFailed, false);
  assert.deepEqual(loaded.items.map((x) => x.id), ["q-a", "q-b"]);
  // removing one leaves the other
  holds = removeRestoreFailedHold(holds, a);
  assert.deepEqual(holds.map((x) => x.id), ["q-b"]);
  // persist failure is reported, not hidden
  globalThis.__labFail = { set: true };
  assert.equal(await saveRestoreFailedHolds(holds), false);
  globalThis.__labFail = { get: true };
  assert.equal((await loadRestoreFailedHolds()).loadFailed, true);
  resetStore();
  // banner on every screen: panels/history/settings/calc/ecg/xray/input/results
  assert.ok((tool.match(/\{renderRestoreFailed\(\)\}/g) || []).length >= 8,
    "hold banner rendered on all 8 screens");
  assert.ok(!/useState<QueuedScan \| null>\(null\)/.test(tool), "no single-slot hold state");
  assert.ok(/addRestoreFailedHoldChecked\(restoreFailedRef\.current, item\)/.test(tool));
  assert.ok(/loadRestoreFailedHolds\(\)/.test(tool), "holds reload on mount");
  assert.ok(/beforeunload/.test(tool), "memory-only holds warn before reload");
});

/* W2 — malformed current profiles refuse, never throw */
test("12C-W2 merge refuses null/string/numeric-id entries in any list, no throw", () => {
  const good = [{ id: "a", v: 1 }];
  for (const bad of [[{ id: "a" }, null], ["str"], [{ id: 123 }], [null], [{ id: "" }], [[]], "nope", null]) {
    for (const [t, b, c, where] of [
      [bad, good, good, "target"], [good, bad, good, "baseline"], [good, good, bad, "current"],
    ]) {
      let r;
      assert.doesNotThrow(() => { r = mergeRestoreAdditions(t, b, c, 200); }, `${where} ${JSON.stringify(bad)}`);
      assert.ok(r.problem && /malformed/.test(r.problem), `${where}: ${r.problem}`);
      assert.deepEqual(r.entries, [], "nothing written on malformed refusal");
    }
  }
  // incomplete-but-keyable verbatim records still restore (Undo = what was there)
  const ok = mergeRestoreAdditions([{ id: "a" }], [{ id: "b" }], [{ id: "b" }], 200);
  assert.equal(ok.problem, null);
  assert.deepEqual(ok.entries.map((e) => e.id), ["a"]);
  // requestRestore catches with a user-visible failure
  const rr = backupTool.slice(backupTool.indexOf("const requestRestore"),
    backupTool.indexOf("const executeRestore"));
  assert.ok(/catch \{/.test(rr) && /NOT done — nothing was changed/.test(rr),
    "requestRestore catch surfaces failure");
});

/* M1 — kept-deletion count truthful */
test("12C-M1 kept deletions counted even when absent from target", () => {
  // reaudit probe: b imported, then deliberately deleted; target lacks b
  const m = mergeRestoreAdditions([{ id: "a" }], [{ id: "a" }, { id: "b" }], [{ id: "a" }], 200);
  assert.deepEqual(m.entries.map((e) => e.id), ["a"], "b stays deleted");
  assert.equal(m.keptDeletions, 1, "deletion counted though not in target");
  assert.equal(m.keptAdditions, 0);
  // mixed: one in target, one not
  const m2 = mergeRestoreAdditions(
    [{ id: "a" }, { id: "c" }], [{ id: "a" }, { id: "b" }, { id: "c" }], [{ id: "c" }], 200);
  assert.equal(m2.keptDeletions, 2);
  assert.deepEqual(m2.entries.map((e) => e.id), ["c"]);
  // confirm card never says "nothing extra" alongside kept deletions
  assert.ok(/keptProfileDeletions \+ restore\.confirm\.keptHistoryDeletions > 0[\s\S]{0,200}\? " No additions or edits were made since\."/.test(backupTool));
});

/* M2 — same-id payload identity + expired message */
await atest("12C-M2 restore same-id requires identical payload; expiry named", async () => {
  const now = Date.now();
  const held = scan("q1", now - 1000, { patientLabel: "Bed 4" });
  assert.equal(queuedScansSamePayload(held, { ...held }), true);
  assert.equal(queuedScansSamePayload(held, { ...held, images: [img2] }), false);
  assert.equal(queuedScansSamePayload(held, { ...held, patientLabel: "Bed 9" }), false);
  assert.equal(queuedScansSamePayload(held, { ...held, ts: now - 500 }), false);
  // stored entry with same id but DIFFERENT payload: refuse, not success
  resetStore();
  globalThis.__labStore["lab_scan_queue_v1"] =
    JSON.stringify([scan("q1", now - 1000, { images: [img2], patientLabel: "Other" })]);
  let r = await restoreQueuedScanChecked(held);
  assert.equal(r.ok, false);
  assert.equal(r.reason, "id-conflict");
  assert.ok(/DIFFERENT scan/.test(r.message) && /still held/.test(r.message));
  assert.equal(await restoreQueuedScan(held), null, "wrapper also refuses");
  // identical payload already back: idempotent success, no duplicate
  globalThis.__labStore["lab_scan_queue_v1"] = JSON.stringify([held]);
  r = await restoreQueuedScanChecked(held);
  assert.equal(r.ok, true);
  assert.equal(r.queue.length, 1);
  // expired held scan: expiry named, never "free up space" as the fix
  resetStore();
  r = await restoreQueuedScanChecked(scan("q-old", now - 31 * 24 * 3600_000));
  assert.equal(r.ok, false);
  assert.equal(r.reason, "expired");
  assert.ok(/expired/.test(r.message) && /30 days/.test(r.message));
  assert.ok(/freeing space will not restore/.test(r.message));
  // future-dated held scan named as such
  r = await restoreQueuedScanChecked(scan("q-fut", now + 3600_000));
  assert.equal(r.reason, "future");
  assert.ok(/future-dated/.test(r.message));
  // full queue named
  const full = Array.from({ length: 20 }, (_, i) => scan(`q${i}`, now - 1000 - i));
  globalThis.__labStore["lab_scan_queue_v1"] = JSON.stringify(full);
  r = await restoreQueuedScanChecked(scan("q-new", now - 500));
  assert.equal(r.reason, "full");
  resetStore();
});

/* M3 — albumin (and potassium) sub-age composite labelled everywhere */
test("12C-M3 albumin child/adolescent + k child are sub-age composites; share/print label", () => {
  const analyte = (pid, aid) => LAB_PANELS.find((p) => p.id === pid).analytes.find((a) => a.id === aid);
  for (const pid of ["lft", "abg", "vbg", "cap-gas"]) {
    assert.equal(isSubAgeComposite(analyte(pid, "albumin"), "child"), true, `${pid} albumin child`);
    assert.equal(isSubAgeComposite(analyte(pid, "albumin"), "adolescent"), true, `${pid} albumin adolescent`);
  }
  assert.equal(isSubAgeComposite(analyte("electrolytes", "k"), "child"), true, "k child");
  // exact-age floors stated in the analyte note (results surface)
  assert.ok(/8–<15 y \(4\.1–4\.8\)/.test(analyte("lft", "albumin").note));
  assert.ok(/below the HL 8–15 y floor of 4\.1/.test(analyte("lft", "albumin").note));
  assert.ok(/3–5 y 3\.9–4\.6/.test(analyte("electrolytes", "k").note));
  // share + print carry the caveat for a child albumin row
  const row = {
    name: "Albumin", display: "3.9 g/dL", flag: "normal",
    rangeText: "3.8–4.8 g/dL",
    composite: isSubAgeComposite(analyte("lft", "albumin"), "child"),
  };
  const share = buildHandoverSummary({
    panel: LAB_PANELS.find((p) => p.id === "lft"), band: "child",
    rows: [row], notes: [], ts: Date.now(),
  });
  assert.ok(/sub-age composite band — check exact-age limit/.test(share), share);
  const html = buildLabSheetHtml({
    panel: LAB_PANELS.find((p) => p.id === "lft"), band: "child",
    rows: [row], notes: [], ts: Date.now(),
  });
  assert.ok(/sub-age composite band — check exact-age limit/.test(html));
});

/* M4 — paste supersede + file refusal preserved */
test("12C-M4 superseded staging messages; busy refusal deferred past completion", () => {
  const stage = backupTool.slice(backupTool.indexOf("const stageImport"),
    backupTool.indexOf("const confirmImport"));
  assert.ok(/stagingCancelledMsg\(source, "while it was being reviewed"\)/.test(stage),
    "superseded staging explains itself");
  assert.ok(!/if \(!stageGateRef\.current\.isCurrent\(token\)\) return; \/\/ superseded/.test(stage),
    "no silent superseded return");
  assert.ok(/noteRefusal\(/.test(stage), "busy staging refusal deferred");
  assert.ok(/deferredRefusalsRef/.test(backupTool) &&
    /appendDeferredRefusals\(prev, refusals\)/.test(backupTool),
    "endBusy appends deferred refusals after completion message");
  assert.ok(/could not be read and was NOT staged/.test(backupTool),
    "file read failure during busy deferred");
});

/* m1 — stash numeric duplicate normalisation */
test("12C-m1 stash dedupe folds numeric spellings + empty conflicts", () => {
  const base = {
    panelId: "cbc", values: { hb: "12" }, unitSel: {}, conflicts: {},
    uncertainIds: {},
    context: { band: "child", sex: "unspecified", patientLabel: "Bed 4", bandTouched: true },
  };
  for (const v of ["12.0", "+12", "012", " 12.00 ", "1.2e1"]) {
    assert.equal(stashEntryKey(base), stashEntryKey({ ...base, values: { hb: v } }), v);
  }
  assert.equal(
    stashEntryKey({ ...base, values: { hb: "<0.50" } }),
    stashEntryKey({ ...base, values: { hb: "<0.5" } }), "censored spelling folds");
  assert.equal(
    stashEntryKey(base),
    stashEntryKey({ ...base, conflicts: { hb: [] } }), "empty conflicts ≡ none");
  assert.equal(
    stashEntryKey({ ...base, conflicts: { hb: [12, "12.0"] } }),
    stashEntryKey({ ...base, conflicts: { hb: ["12"] } }), "conflict spellings dedupe");
  assert.notEqual(stashEntryKey(base),
    stashEntryKey({ ...base, values: { hb: "12.5" } }), "different value still distinct");
  assert.notEqual(stashEntryKey(base),
    stashEntryKey({ ...base, values: { hb: "<12" } }), "censored ≠ exact");
  assert.equal(pushStashEntry([base], { ...base, values: { hb: "12.0" } }).outcome, "duplicate");
});

/* m2 — recorder eviction surfaced, no array rebuild */
test("12C-m2 ConfirmRecorder reports current-draw eviction; UI surfaces it", () => {
  const rec = new ConfirmRecorder();
  let last;
  for (let i = 0; i < 1005; i++) last = rec.record(`fp-${i}`, 1000 + i);
  assert.ok(last.evictedFromCurrentDraw > 0, `evictions counted: ${last.evictedFromCurrentDraw}`);
  assert.equal(rec.evictedFromCurrentDraw, last.evictedFromCurrentDraw);
  assert.equal(rec.record("fp-1004", 99999).isNew, false, "recent still dedupes");
  assert.equal(rec.record("fp-0", 100000).isNew, true, "evicted oldest re-saves (named tradeoff)");
  rec.invalidate();
  assert.equal(rec.evictedFromCurrentDraw, 0, "new draw resets eviction notice");
  assert.equal(rec.record("fp-0", 100001).evictedFromCurrentDraw, 0);
  const core = readSrc("artifacts/picu-drug-dose/lib/labScanCore.ts");
  assert.ok(!/\[\.\.\.this\.seen\.entries\(\)\]/.test(core), "no per-record entries rebuild");
  assert.ok(/recorderNotice/.test(tool) && /Duplicate-check memory/.test(tool),
    "eviction surfaced on results screen");
});

/* m3 — web backup download claim honest */
test("12C-m3 web export does not claim verified download", () => {
  assert.ok(!/Backup file downloaded ✓/.test(backupTool), "no unverified downloaded claim");
  assert.ok(/Backup download started/.test(backupTool) &&
    /cannot verify a web download/.test(backupTool) &&
    /check your downloads/.test(backupTool));
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
