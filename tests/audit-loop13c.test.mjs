/**
 * Loop 13C (labs/Lab Scan) regression tests — reaudit-loop12-3-labs
 * findings W1, M1–M3, m1–m3. Pure logic + source wiring checks.
 * Run: TMPDIR=~/workspace/.tmp-test node tests/audit-loop13c.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop13c-"));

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
    getItem: async (k) => { const f = globalThis.__labFail;
      if (f?.get || f?.getKeys?.includes(k)) throw new Error("get failed");
      const s = globalThis.__labStore || {}; return k in s ? s[k] : null; },
    setItem: async (k, v) => { const f = globalThis.__labFail;
      if (f?.set || f?.setKeys?.includes(k)) throw new Error("set failed");
      (globalThis.__labStore = globalThis.__labStore || {})[k] = v; },
    removeItem: async (k) => { const s = globalThis.__labStore || {}; delete s[k]; },
  } };`);
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const { LAB_PANELS, isSubAgeComposite } = R("constants/labRanges.js");
const {
  MAX_RESTORE_HOLDS, addRestoreFailedHoldChecked,
  loadRestoreFailedHolds, saveRestoreFailedHoldsChecked,
  purgeDroppedHolds,
} = R("lib/labQueue.js");
const { queueDeferredRefusal, appendDeferredRefusals } = R("lib/backup.js");
const { stashEntryKey, pushStashEntry } = R("lib/labScanCore.js");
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
const HOLD = "lab_scan_restore_hold_v1";
const BACKUP = "lab_scan_restore_hold_backup_v1";
const QUAR = "lab_scan_restore_hold_quarantine_v1";
const img = "data:image/jpeg;base64,AAAA";
const img2 = "data:image/jpeg;base64,BBBB";
const scan = (id, ts, extra = {}) => ({
  id, ts, panelId: "cbc", band: "child", sex: "unspecified",
  images: [img], ...extra,
});
const analyte = (pid, aid) =>
  LAB_PANELS.find((p) => p.id === pid).analytes.find((a) => a.id === aid);

/* W1a — dropped holds counted by reason; malformed preserved on save */
await atest("13C-W1 dropped expired/malformed counted; malformed preserved, not deleted by save", async () => {
  const now = Date.now();
  const good = scan("q-good", now - 1000);
  const malformed = scan("q-bad", now - 2000, { images: ["not-a-data-url"] });
  const expired = scan("q-old", now - 31 * 24 * 3600_000);
  resetStore();
  globalThis.__labStore[HOLD] = JSON.stringify([good, malformed, expired]);
  const r = await loadRestoreFailedHolds();
  assert.equal(r.loadFailed, false);
  assert.deepEqual(r.items.map((x) => x.id), ["q-good"]);
  assert.equal(r.droppedExpired, 1, "expired counted");
  assert.equal(r.droppedMalformed, 1, "malformed counted");
  assert.equal(r.droppedPreserved, 1, "recent malformed preserved");
  assert.equal(r.dropped, 2);
  // mount-merge re-save: expired removed (announced), malformed kept verbatim
  const save = await saveRestoreFailedHoldsChecked(r.items);
  assert.equal(save.ok, true);
  const stored = JSON.parse(globalThis.__labStore[HOLD]);
  assert.deepEqual(stored.map((x) => x.id), ["q-good", "q-bad"],
    "malformed payload preserved on write, expired gone");
  const r2 = await loadRestoreFailedHolds();
  assert.equal(r2.droppedMalformed, 1, "still announced until purge/expiry");
  // purge removes preserved payload, keeps readable hold
  assert.equal(await purgeDroppedHolds(), true);
  assert.deepEqual(JSON.parse(globalThis.__labStore[HOLD]).map((x) => x.id), ["q-good"]);
  resetStore();
});

/* W1b — corrupt main store + new hold: no blind overwrite, quarantine+backup+merge */
await atest("13C-W1 corrupt hold store + new hold: main untouched, backup holds, later merge folds both", async () => {
  const now = Date.now();
  const old = scan("q-old-hold", now - 5000, { patientLabel: "Bed 1" });
  const fresh = scan("q-new-hold", now - 1000, { images: [img2], patientLabel: "Bed 2" });
  resetStore();
  globalThis.__labStore[HOLD] = "{corrupt-json";
  let r = await loadRestoreFailedHolds();
  assert.equal(r.loadFailed, true);
  assert.deepEqual(r.items, []);
  assert.equal(globalThis.__labStore[QUAR], "{corrupt-json", "raw payload quarantined");
  // new hold while main unreadable: goes to backup, main NOT overwritten
  const save = await saveRestoreFailedHoldsChecked([fresh]);
  assert.equal(save.ok, false);
  assert.equal(save.backupSaved, true);
  assert.equal(save.mainUnread, true);
  assert.equal(globalThis.__labStore[HOLD], "{corrupt-json",
    "unread persisted holds never blind-overwritten");
  assert.deepEqual(JSON.parse(globalThis.__labStore[BACKUP]).holds.map((x) => x.id),
    ["q-new-hold"]);
  // reload while still corrupt: backup hold recovered, still loadFailed
  r = await loadRestoreFailedHolds();
  assert.equal(r.loadFailed, true);
  assert.deepEqual(r.items.map((x) => x.id), ["q-new-hold"]);
  assert.equal(r.backupRestored, 1);
  // main becomes readable again (older hold inside): merge both
  globalThis.__labStore[HOLD] = JSON.stringify([old]);
  r = await loadRestoreFailedHolds();
  assert.equal(r.loadFailed, false);
  assert.deepEqual(r.items.map((x) => x.id).sort(), ["q-new-hold", "q-old-hold"]);
  const merged = await saveRestoreFailedHoldsChecked(r.items);
  assert.equal(merged.ok, true);
  assert.deepEqual(JSON.parse(globalThis.__labStore[HOLD]).map((x) => x.id).sort(),
    ["q-new-hold", "q-old-hold"], "merged list in main store");
  assert.equal(globalThis.__labStore[BACKUP], undefined, "backup cleared after merge");
  // loop14 M2 supersedes: quarantine "{corrupt-json" differs from
  // the merged main payload, so it is KEPT (may be the only copy),
  // not auto-cleared; only an identical copy auto-clears.
  assert.equal(globalThis.__labStore[QUAR], "{corrupt-json",
    "differing quarantine kept after merge (loop14 M2)");
  assert.equal(merged.quarantineKept, true);
  resetStore();
});

/* W1c — removal tombstone: discard while main unreadable cannot resurrect */
await atest("13C-W1/M3 discard tombstone blocks resurrection from unread main store", async () => {
  const now = Date.now();
  const a = scan("q-a", now - 3000);
  const b = scan("q-b", now - 2000, { images: [img2] });
  resetStore();
  // session holds a+b in backup, main corrupt; discard a
  globalThis.__labStore[HOLD] = "not json at all";
  let save = await saveRestoreFailedHoldsChecked([a, b]);
  assert.equal(save.backupSaved, true);
  save = await saveRestoreFailedHoldsChecked([b], [a]);
  assert.equal(save.ok, false);
  assert.equal(save.backupSaved, true, "removal recorded in backup, not claimed saved to main");
  // main readable again and still contains a+b: a must not resurrect
  globalThis.__labStore[HOLD] = JSON.stringify([a, b]);
  const r = await loadRestoreFailedHolds();
  assert.deepEqual(r.items.map((x) => x.id), ["q-b"], "discarded hold stays discarded");
  save = await saveRestoreFailedHoldsChecked(r.items, [a]);
  assert.equal(save.ok, true);
  assert.deepEqual(JSON.parse(globalThis.__labStore[HOLD]).map((x) => x.id), ["q-b"]);
  // main write failure falls back to backup (removal still recorded)
  globalThis.__labFail = { setKeys: [HOLD] };
  save = await saveRestoreFailedHoldsChecked([], [b]);
  assert.equal(save.ok, false);
  assert.equal(save.backupSaved, true);
  globalThis.__labFail = null;
  const r2 = await loadRestoreFailedHolds();
  assert.deepEqual(r2.items, [], "put-back/discarded hold not resurrected from stale main");
  resetStore();
});

/* W1d — merge-preserve: save with session list missing a persisted hold keeps it */
await atest("13C-W1 save merge-preserves persisted holds the session had not read", async () => {
  const now = Date.now();
  const persisted = scan("q-persisted", now - 4000);
  const session = scan("q-session", now - 1000, { images: [img2] });
  resetStore();
  globalThis.__labStore[HOLD] = JSON.stringify([persisted]);
  const save = await saveRestoreFailedHoldsChecked([session]);
  assert.equal(save.ok, true);
  assert.deepEqual(save.finalHolds.map((x) => x.id).sort(),
    ["q-persisted", "q-session"], "unread persisted hold merged in, not overwritten");
  assert.deepEqual(JSON.parse(globalThis.__labStore[HOLD]).map((x) => x.id).sort(),
    ["q-persisted", "q-session"]);
  // purge refuses an unreadable main store (blind purge could delete valid holds)
  globalThis.__labStore[HOLD] = "{broken";
  assert.equal(await purgeDroppedHolds(), false);
  assert.equal(globalThis.__labStore[HOLD], "{broken");
  resetStore();
  // UI wiring: dropped counts + load-failure wording + purge include holds
  assert.ok(/droppedExpired/.test(tool) && /expired under the 30-day/.test(tool));
  assert.ok(/separate backup list so saving them cannot overwrite/.test(tool));
  // loop15 M4: purge counts split unreadable/valid, checked purge
  assert.ok(/purgeDroppedHoldsChecked\(\)/.test(tool) &&
    /holdsUnreadable: r\.preservedUnreadable/.test(tool) &&
    /holdsValid: r\.preservedValid/.test(tool));
});

/* M1 — albumin adolescent sex-split + K 1-<3 gap in notes */
test("13C-M1 albumin 15-<19 sex-split and potassium 1-<3 gap stated in notes/source", () => {
  for (const pid of ["lft", "abg", "vbg", "cap-gas"]) {
    const note = analyte(pid, "albumin").note;
    assert.ok(/15–<19 y (is )?male 4\.1–5\.1 \/ female 4\.0–4\.9/.test(note), `${pid} albumin note`);
    assert.ok(/16-year-old male at 5\.0 flags High/.test(note), `${pid} albumin example`);
    assert.ok(/16-year-old female at 4\.05 flags Low/.test(note), `${pid} albumin example F`);
  }
  assert.ok(/15–<19 y M 4\.1–5\.1 \/ F 4\.0–4\.9/.test(analyte("lft", "albumin").source));
  const k = analyte("electrolytes", "k");
  assert.ok(/NO 1–<3 y potassium interval/.test(k.note), "K gap in note");
  assert.ok(/applied to 1–2-year-olds with no HL interval/.test(k.note));
  assert.ok(/NO 1–<3 y interval listed/.test(k.source));
});

/* M2 — composite set complete sweep */
test("13C-M2 named five + systematic sweep composites; caveat travels; note shown when Normal", () => {
  const named = [
    ["cardiac-shock", "ntprobnp", "adolescent"],
    ["metabolic-crisis", "amylase", "infant"],
    ["cbc", "mcv", "infant"],
    ["cardiac-shock", "bnp", "neonate"],
    ["extended-lipid", "tg", "child"],
  ];
  // K3: J6/K1 some are now flagging-band (ranges null: NT-proBNP/BNP) - stronger; rest composite
  const compositeOrBand = (pid, aid, band) =>
    analyte(pid, aid).ranges === null || isSubAgeComposite(analyte(pid, aid), band);
  for (const [pid, aid, band] of named)
    assert.ok(compositeOrBand(pid, aid, band), `${aid}:${band}`);
  // representative sweep additions across every panel family
  const sweep = [
    ["abg", "ph", "neonate"], ["abg", "po2", "neonate"], ["abg", "spo2", "neonate"],
    ["electrolytes", "glucose", "neonate"], ["electrolytes", "k", "neonate"],
    ["electrolytes", "po4", "child"], ["electrolytes", "po4", "adolescent"],
    ["cbc", "hb", "child"], ["cbc", "hct", "infant"], ["cbc", "neut", "child"],
    ["cbc", "lymph", "infant"], ["cbc", "wbc", "adolescent"],
    ["lft", "bili-t", "child"], ["lft", "bili-t", "adolescent"],
    ["lft", "bili-d", "neonate"], ["lft", "alt", "adolescent"],
    ["lft", "ast", "neonate"], ["lft", "alp", "neonate"], ["lft", "albumin", "neonate"],
    ["rft", "urea", "adolescent"], ["rft", "creat", "adolescent"],
    ["coag", "pt", "child"], ["coag", "aptt", "neonate"], ["coag", "inr", "adolescent"],
    ["dic", "ddimer", "child"], ["dic", "fibrinogen", "infant"],
    ["cardiac-shock", "trop-i", "neonate"], ["cardiac-shock", "cpk", "child"],
    ["cardiac-shock", "ntprobnp", "adult"],
    ["metabolic-crisis", "ammonia", "child"], ["metabolic-crisis", "amylase", "neonate"],
    ["metabolic-crisis", "osmolality", "adolescent"],
    ["csf", "csf-wbc", "infant"], ["csf", "csf-protein", "child"],
    ["csf", "csf-glucose", "infant"],
    ["anemia", "retic", "infant"], ["anemia", "esr", "adult"],
    ["anemia", "iron", "adolescent"], ["anemia", "tibc", "infant"],
    ["endocrine", "ft4", "adolescent"], ["endocrine", "ft3", "child"],
    ["extended-lipid", "ggt", "child"], ["extended-lipid", "uric-acid", "neonate"],
    ["extended-lipid", "cystatin-c", "child"],
    ["autoimmune-tumor", "c3", "child"], ["autoimmune-tumor", "c4", "infant"],
    // 2026-12-20: psa analyte removed with adult cancer markers
  ];
  for (const [pid, aid, band] of sweep)
    assert.ok(compositeOrBand(pid, aid, band), `sweep ${aid}:${band}`);
  // exact-cover bands are NOT composites (criterion is sub-age split)
  for (const [pid, aid, band] of [
    ["electrolytes", "ca", "child"], ["lft", "alt", "child"],
    ["metabolic-crisis", "lipase", "infant"], // K3: plt/pct now composite every band (K1)
    ["metabolic-crisis", "ica", "child"],
  ])
    assert.equal(isSubAgeComposite(analyte(pid, aid), band), false, `exact ${aid}:${band}`);
  // invariant: every composite analyte carries note or source with age detail
  const bands = ["neonate", "infant", "child", "adolescent", "adult"];
  let compositeCount = 0;
  for (const p of LAB_PANELS) for (const a of p.analytes) for (const band of bands) {
    if (!isSubAgeComposite(a, band)) continue;
    compositeCount++;
    assert.ok(a.note || a.source, `${p.id}:${a.id}:${band} composite without note/source`);
  }
  assert.ok(compositeCount >= 100, `composite census ${compositeCount}`);
  // share + print carry caveat for a named-five row (NT-proBNP adolescent)
  const row = {
    name: "NT-proBNP", display: "230 pg/mL", flag: "normal",
    rangeText: "≤ 242 pg/mL",
    composite: isSubAgeComposite(analyte("cbc", "hb"), "child"), // K3: NT-proBNP flag-band; caveat travel tested on a live composite
  };
  const share = buildHandoverSummary({
    panel: LAB_PANELS.find((p) => p.id === "cardiac-shock"),
    band: "adolescent", rows: [row], notes: [], ts: Date.now(),
  });
  assert.ok(/sub-age composite band — check exact-age limit/.test(share), share);
  const html = buildLabSheetHtml({
    panel: LAB_PANELS.find((p) => p.id === "cardiac-shock"),
    band: "adolescent", rows: [row], notes: [], ts: Date.now(),
  });
  assert.ok(/sub-age composite band — check exact-age limit/.test(html));
  // results screen shows the note for composite rows even when Normal
  // 2026-12-26 exact-age UI: composite caveat now via compositeFor —
  // suppressed under custom range AND when an HL exact-age limit was
  // used (stronger than the old custom-only suppression).
  assert.ok(/const compositeFor = \(panel: LabPanel, a: Analyte\): boolean =>\s*!isCustom\(panel, a\) && !exactFor\(panel, a\) &&\s*isSubAgeComposite\(a, band, panel\.id\)/.test(tool),
    "compositeFor suppresses under custom + exact-age");
  assert.ok(/a\.id === "bili-t" \|\| compositeFor\(panel, a\)/.test(tool),
    "composite note shown when flag Normal");
  assert.ok(/check the note\/source below for the exact-age limit/.test(tool));
});

/* M3 — discard/put-back removal save failure surfaced (source wiring) */
test("13C-M3 discard/put-back messages depend on removal save result", () => {
  assert.ok(/holdRemovalNote/.test(tool));
  assert.ok(/discarded on screen/.test(tool), "discard claim qualified on save failure");
  assert.ok(/may reappear in the held banner/.test(tool));
  assert.ok(/await applyRestoreFailedScans\(\s*removeRestoreFailedHold/.test(tool),
    "put-back awaits removal save");
  assert.ok(!/const msg = "The held scan was discarded/.test(tool),
    "no unconditional discarded claim");
  assert.ok(!/const msg = "The scan is back under Pending scans/.test(tool),
    "no unconditional put-back claim");
});

/* m1 — deferred refusal queue */
test("13C-m1 two refusals during one action both survive; exact dup folds", () => {
  let q = [];
  q = queueDeferredRefusal(q, "file could not be read");
  q = queueDeferredRefusal(q, "picker was NOT opened");
  assert.deepEqual(q, ["file could not be read", "picker was NOT opened"],
    "second refusal does not overwrite first");
  q = queueDeferredRefusal(q, "file could not be read");
  assert.equal(q.length, 2, "exact duplicate folds");
  assert.equal(
    appendDeferredRefusals("Backup restored ✓.", q),
    "Backup restored ✓. file could not be read picker was NOT opened");
  assert.equal(appendDeferredRefusals("", q),
    "file could not be read picker was NOT opened", "empty completion message");
  assert.equal(
    appendDeferredRefusals("file could not be read", q),
    "file could not be read picker was NOT opened", "already-shown refusal not repeated");
  assert.ok(/deferredRefusalsRef = useRef<string\[\]>\(\[\]\)/.test(backupTool),
    "queue, not single slot");
  assert.ok(!/deferredRefusalRef = useRef<string \| null>/.test(backupTool));
});

/* m2a — stash fold exact */
test("13C-m2 stash numeric fold is exact (huge digits, -0, huge exponent)", () => {
  const base = {
    panelId: "cbc", values: { hb: "12" }, unitSel: {}, conflicts: {},
    uncertainIds: {},
    context: { band: "child", sex: "unspecified", patientLabel: "Bed 4", bandTouched: true },
  };
  const key = (v) => stashEntryKey({ ...base, values: { hb: v } });
  // spelling folds still work
  for (const v of ["12.0", "+12", "012", "1.2e1", "120e-1", "0.12e2"])
    assert.equal(key("12"), key(v), v);
  assert.equal(key("<0.50"), key("<0.5"));
  assert.equal(key("<=0.50"), key("≤0.5"));
  // exactness: distinct huge-digit readings stay distinct
  assert.notEqual(key("123456789012345678"), key("123456789012345679"),
    "huge-digit readings not folded by double rounding");
  assert.equal(key("123456789012345678.0"), key("123456789012345678"));
  assert.notEqual(key("-0"), key("0"), "-0 distinct from 0");
  assert.equal(key("-0.00"), key("-0"));
  assert.equal(key("+0"), key("0"));
  assert.equal(key("1e999"), key("10e998"), "huge exponent folds exactly");
  assert.notEqual(key("1e999"), key("2e999"));
  assert.notEqual(key("12"), key("<12"), "censored ≠ exact");
  assert.equal(pushStashEntry([base], { ...base, values: { hb: "12.0" } }).outcome, "duplicate");
  assert.equal(
    pushStashEntry([{ ...base, values: { hb: "123456789012345678" } }],
      { ...base, values: { hb: "123456789012345679" } }).outcome,
    "added", "distinct huge reading is a distinct stash entry");
});

/* m2b — hold list bound */
await atest("13C-m2 hold list bounded by count and payload; refusal never evicts", async () => {
  const now = Date.now();
  let list = [];
  for (let i = 0; i < MAX_RESTORE_HOLDS; i++) {
    const r = addRestoreFailedHoldChecked(list, scan(`q${i}`, now - i * 1000));
    assert.equal(r.outcome, "added");
    list = r.list;
  }
  const refused = addRestoreFailedHoldChecked(list, scan("q-over", now));
  assert.equal(refused.outcome, "refused-full");
  assert.equal(refused.list.length, MAX_RESTORE_HOLDS, "no eviction to make room");
  assert.equal(refused.list[0].id, "q0", "oldest hold kept");
  const huge = scan("q-huge", now, { images: ["x".repeat(84_000_001)] });
  assert.equal(addRestoreFailedHoldChecked([], huge).outcome, "refused-full",
    "payload-char bound");
  // stored over-cap list: excess counted + preserved, not deleted
  resetStore();
  const stored = Array.from({ length: MAX_RESTORE_HOLDS + 1 },
    (_, i) => scan(`s${i}`, now - i * 1000));
  globalThis.__labStore[HOLD] = JSON.stringify(stored);
  const r = await loadRestoreFailedHolds();
  assert.equal(r.items.length, MAX_RESTORE_HOLDS);
  assert.equal(r.droppedOverCap, 1);
  assert.equal(r.droppedPreserved, 1, "over-cap hold preserved verbatim");
  const save = await saveRestoreFailedHoldsChecked(r.items);
  assert.equal(save.ok, true);
  assert.equal(JSON.parse(globalThis.__labStore[HOLD]).length, MAX_RESTORE_HOLDS + 1,
    "over-cap payload still in store after save");
  resetStore();
  assert.ok(/held-scan list is also full/.test(tool) && /could NOT be held/.test(tool),
    "bound refusal surfaced in UI");
});

/* m3 — staging message accurate for file vs paste */
test("13C-m3 superseded FILE staging says re-choose file, paste says Review import", () => {
  assert.ok(/stageImport\(t, "file"\)/.test(backupTool), "file source tracked");
  assert.ok(/stageImport\(pasteText, "paste"\)/.test(backupTool), "paste source tracked");
  assert.ok(/source: "file" \| "paste"/.test(backupTool), "pending import carries source");
  assert.ok(/came from a chosen FILE and is no longer staged; choose the file again/.test(backupTool),
    "file cancellation wording");
  assert.ok(/stagingCancelledMsg\(pending\.source/.test(backupTool),
    "confirm cancellation uses staged source");
  assert.ok(/stagingCancelledMsg\(src, ""\)/.test(backupTool),
    "paste-edit invalidation uses staged source");
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
