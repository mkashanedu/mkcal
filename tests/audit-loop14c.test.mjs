/**
 * Loop 14C (labs/Lab Scan) regression tests — reaudit-loop13-3-labs
 * findings W1-W3, M1-M4, m1-m3. Behavioural probes on compiled
 * modules + HL Table column-mapping samples + source wiring.
 * Run: TMPDIR=~/workspace/.tmp-test node tests/audit-loop14c.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop14c-"));

execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/labRanges.ts", "lib/labQueue.ts", "lib/labShare.ts",
  "lib/labPrint.ts", "lib/labInterpret.ts", "lib/labMutex.ts",
  "lib/labSpeech.ts",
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
const { LAB_PANELS, isSubAgeComposite, getRange } = R("constants/labRanges.js");
const {
  MAX_RESTORE_HOLDS, loadRestoreFailedHolds,
  saveRestoreFailedHoldsChecked, purgeDroppedHolds,
} = R("lib/labQueue.js");
const { buildHandoverSummary } = R("lib/labShare.js");
const { buildLabSheetHtml } = R("lib/labPrint.js");
const { buildSpokenSummary } = R("lib/labSpeech.js");
const fs = require("node:fs");
const readSrc = (rel) => fs.readFileSync(join(here, "..", rel), "utf8");
const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");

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
const ids = (list) => list.map((x) => x.id);

/* W1 — tombstone vs identical re-hold: sequence wins, reload keeps it */
await atest("14C-W1 discard then identical re-hold in backup path survives reload", async () => {
  const now = Date.now();
  const x = scan("q-x", now - 3000);
  resetStore();
  globalThis.__labStore[HOLD] = "{corrupt";
  let save = await saveRestoreFailedHoldsChecked([x]);
  assert.equal(save.backupSaved, true);
  save = await saveRestoreFailedHoldsChecked([], [x]); // discard -> tombstone
  assert.equal(save.backupSaved, true);
  assert.deepEqual(ids(JSON.parse(globalThis.__labStore[BACKUP]).holds), []);
  // identical scan re-held (same id/ts/payload): tombstone retired
  save = await saveRestoreFailedHoldsChecked([x]);
  assert.equal(save.backupSaved, true);
  assert.deepEqual(ids(save.finalHolds), ["q-x"]);
  const backup = JSON.parse(globalThis.__labStore[BACKUP]);
  assert.deepEqual(ids(backup.holds), ["q-x"]);
  assert.deepEqual(backup.removed, [], "tombstone retired by re-hold");
  const r = await loadRestoreFailedHolds();
  assert.deepEqual(ids(r.items), ["q-x"], "re-held scan survives reload");
  // discard again (explicit removal in this save) still wins
  save = await saveRestoreFailedHoldsChecked([], [x]);
  assert.deepEqual(ids(save.finalHolds), []);
  assert.deepEqual(ids((await loadRestoreFailedHolds()).items), []);
  // legacy buggy state: backup holds + tombstone together -> hold wins
  globalThis.__labStore[BACKUP] = JSON.stringify({
    v: 1, holds: [x],
    removed: JSON.parse(globalThis.__labStore[BACKUP]).removed,
  });
  assert.deepEqual(ids((await loadRestoreFailedHolds()).items), ["q-x"],
    "legacy hold+tombstone: presence in backup list is the later sequence");
  resetStore();
});

/* W2 — merge excess past cap: preserved in backup, counted, revealed */
await atest("14C-W2 main20+backup10 excess preserved (not deleted), revealed after discard", async () => {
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
  assert.equal(r.items.length, 20);
  assert.equal(r.droppedOverCap, 10, "load counts backup excess (m1)");
  assert.equal(r.droppedPreserved, 10);
  const save = await saveRestoreFailedHoldsChecked(r.items); // mount re-save
  assert.equal(save.ok, true);
  assert.equal(save.droppedOverCap, 10);
  assert.equal(save.preservedAtRisk, 0, "excess written somewhere");
  assert.ok(save.preservedInBackup >= 5, "overflow kept in backup key");
  assert.ok(globalThis.__labStore[BACKUP], "backup NOT cleared while excess unshown");
  r = await loadRestoreFailedHolds();
  assert.equal(r.items.length, 20, "reload still shows 20");
  assert.equal(r.droppedOverCap, 10, "all 10 excess still preserved, none deleted");
  // discard 10 shown -> excess revealed on next save/load
  const save2 = await saveRestoreFailedHoldsChecked(
    r.items.slice(10), r.items.slice(0, 10));
  assert.equal(save2.finalHolds.length, 20);
  assert.deepEqual(ids(save2.finalHolds).filter((i) => i.startsWith("b")).sort(),
    back10.map((x) => x.id).sort(), "excess holds revealed, not lost");
  r = await loadRestoreFailedHolds();
  assert.equal(r.items.length, 20);
  assert.equal(r.droppedOverCap, 0);
  resetStore();
});

/* W2b — overflow write failure reported; purge keeps valid excess */
await atest("14C-W2 overflow backup-write failure = preservedAtRisk; purge keeps valid excess", async () => {
  const now = Date.now();
  resetStore();
  globalThis.__labStore[HOLD] = JSON.stringify(Array.from(
    { length: 20 }, (_, i) => scan(`m${i}`, now - (i + 1) * 1000)));
  globalThis.__labStore[BACKUP] = JSON.stringify({ v: 1, removed: [],
    holds: Array.from({ length: 10 }, (_, i) =>
      scan(`b${i}`, now - (i + 1) * 2000, { images: [img2] })) });
  const r = await loadRestoreFailedHolds();
  globalThis.__labFail = { setKeys: [BACKUP] };
  const save = await saveRestoreFailedHoldsChecked(r.items);
  globalThis.__labFail = null;
  assert.equal(save.ok, false, "overflow could not be written — not claimed ok");
  assert.ok(save.preservedAtRisk > 0, "at-risk count reported to UI");
  // successful save, then purge: valid excess must survive purge
  const save2 = await saveRestoreFailedHoldsChecked(r.items);
  assert.equal(save2.ok, true);
  assert.equal(await purgeDroppedHolds(), true);
  const r2 = await loadRestoreFailedHolds();
  assert.equal(r2.items.length, 20);
  assert.equal(r2.droppedOverCap, 10, "valid excess kept through purge");
  resetStore();
});

/* M1 — backup malformed preserved through saves, counted, purgeable */
await atest("14C-M1 backup malformed payload preserved on save + purgeable", async () => {
  const now = Date.now();
  const good = scan("q-good", now - 1000);
  const bad = scan("q-bad", now - 2000, { images: ["not-a-data-url"] });
  resetStore();
  globalThis.__labStore[HOLD] = "{corrupt";
  globalThis.__labStore[BACKUP] = JSON.stringify(
    { v: 1, holds: [bad, good], removed: [] });
  let r = await loadRestoreFailedHolds();
  assert.deepEqual(ids(r.items), ["q-good"]);
  assert.equal(r.droppedMalformed, 1);
  // loop16 M3: backup malformed + unreadable main key both count
  assert.equal(r.droppedPreserved, 2, "backup malformed + unreadable main counted preserved");
  const save = await saveRestoreFailedHoldsChecked(r.items);
  assert.equal(save.backupSaved, true);
  const backup = JSON.parse(globalThis.__labStore[BACKUP]);
  assert.ok(JSON.stringify(backup).includes("q-bad"),
    "malformed payload carried through backup save, not deleted");
  // main readable again: pool folds in, still preserved + purgeable
  globalThis.__labStore[HOLD] = JSON.stringify([]);
  r = await loadRestoreFailedHolds();
  assert.equal(r.droppedMalformed, 1);
  // preserved = backup malformed + the older quarantine copy of the
  // formerly-corrupt main store (differs from current main, M2)
  assert.equal(r.quarantineKept, true);
  assert.equal(r.droppedPreserved, 2);
  await saveRestoreFailedHoldsChecked(r.items);
  assert.ok(globalThis.__labStore[HOLD].includes("q-bad") ||
    (globalThis.__labStore[BACKUP] ?? "").includes("q-bad"));
  assert.equal(await purgeDroppedHolds(), true);
  assert.ok(!globalThis.__labStore[HOLD].includes("q-bad"));
  assert.ok(!(globalThis.__labStore[BACKUP] ?? "").includes("q-bad"),
    "purge reaches backup malformed payload");
  assert.deepEqual(ids((await loadRestoreFailedHolds()).items), ["q-good"]);
  resetStore();
});

/* M2 — purge completeness + quarantine identity */
await atest("14C-M2 purge drops tombstoned main + backup malformed + quarantine; older quarantine kept on merge", async () => {
  const now = Date.now();
  const a = scan("q-a", now - 3000);
  const b = scan("q-b", now - 2000, { images: [img2] });
  const bad = scan("q-bad2", now - 1500, { images: ["junk"] });
  resetStore();
  // discard a via backup tombstone (main still holds a+b), backup malformed
  globalThis.__labStore[HOLD] = JSON.stringify([a, b]);
  globalThis.__labStore[BACKUP] = JSON.stringify({ v: 1, holds: [b, bad], removed: [] });
  let save = await saveRestoreFailedHoldsChecked([b], [a]);
  assert.equal(save.ok, true);
  // simulate stale main again (tombstone path) + quarantine copy
  globalThis.__labStore[HOLD] = JSON.stringify([a, b]);
  globalThis.__labStore[BACKUP] = JSON.stringify({
    v: 1, holds: [b, bad],
    removed: JSON.parse(JSON.stringify(save.finalHolds)) && undefined,
  });
  // rebuild tombstone properly via a discard save on corrupt main
  globalThis.__labStore[HOLD] = "{corrupt";
  globalThis.__labStore[BACKUP] = JSON.stringify({ v: 1, holds: [a, b, bad], removed: [] });
  save = await saveRestoreFailedHoldsChecked([b], [a]);
  assert.equal(save.backupSaved, true);
  globalThis.__labStore[HOLD] = JSON.stringify([a, b]); // stale main returns
  globalThis.__labStore[QUAR] = "{older-quarantine";
  let r = await loadRestoreFailedHolds();
  assert.deepEqual(ids(r.items), ["q-b"], "tombstoned a not shown");
  assert.equal(r.quarantineKept, true, "older quarantine reported");
  assert.ok(r.droppedPreserved >= 2, "tombstoned + malformed + quarantine counted");
  // merged save must NOT auto-clear the differing quarantine
  save = await saveRestoreFailedHoldsChecked(r.items);
  assert.equal(save.ok, true);
  assert.equal(save.quarantineKept, true);
  assert.equal(globalThis.__labStore[QUAR], "{older-quarantine",
    "older quarantine not silently cleared by merge");
  // purge: rebuild discard-via-backup state (tombstone in backup,
  // stale main still holding a, backup malformed, quarantine copy)
  globalThis.__labStore[HOLD] = "{corrupt-again";
  globalThis.__labStore[BACKUP] = JSON.stringify({ v: 1, holds: [a, b, bad], removed: [] });
  save = await saveRestoreFailedHoldsChecked([b], [a]);
  assert.equal(save.backupSaved, true);
  globalThis.__labStore[HOLD] = JSON.stringify([a, b]); // stale main
  globalThis.__labStore[QUAR] = "{older-quarantine";
  assert.equal(await purgeDroppedHolds(), true);
  assert.deepEqual(ids(JSON.parse(globalThis.__labStore[HOLD])), ["q-b"],
    "tombstoned payload deleted from main by purge");
  assert.ok(!(globalThis.__labStore[BACKUP] ?? "").includes("q-bad2"));
  assert.ok(!(globalThis.__labStore[BACKUP] ?? "").includes("q-a"));
  assert.equal(globalThis.__labStore[QUAR], undefined, "quarantine purged");
  // identical quarantine IS auto-cleared by merged save
  const mainRaw = JSON.stringify([b]);
  globalThis.__labStore[HOLD] = mainRaw;
  globalThis.__labStore[QUAR] = mainRaw;
  save = await saveRestoreFailedHoldsChecked([b]);
  assert.equal(save.quarantineKept, false);
  assert.equal(globalThis.__labStore[QUAR], undefined);
  // purge refuses unreadable backup (no partial-complete claim)
  globalThis.__labStore[BACKUP] = "{broken-backup";
  assert.equal(await purgeDroppedHolds(), false);
  assert.equal(globalThis.__labStore[HOLD], JSON.stringify([b]),
    "refused purge writes nothing");
  resetStore();
});

/* W3 + HL column-mapping systematic sample */
test("14C-W3/HL D-dimer + Table 14.11/14.1/14.7/10.3/15.6/29.1 note columns", () => {
  const dd = analyte("dic", "ddimer");
  // HL 14.11 columns: preterm(blank) termD1 D3 1mo-1y 1-5 6-10 11-16 adult
  assert.ok(/term day 1 mean 1\.47, range 0\.41–2\.47; day 3 mean 1\.34, range 0\.58–2\.74/.test(dd.source), dd.source);
  assert.ok(/term day 1 2\.47, day 3 2\.74, 1 mo–1 y 0\.42, 1–5 y 0\.53, 6–10 y 0\.56, 11–16 y 0\.39, adult 0\.42/.test(dd.note), dd.note);
  assert.ok(/14-year-old at 0\.45 flags Normal here \(adolescent ceiling 0\.50\) but is above the HL 11–16 y limit of 0\.39/.test(dd.note));
  assert.ok(/8-year-old at 0\.52 flags High here though below the HL 6–10 y ceiling of 0\.56/.test(dd.note));
  assert.ok(!/6–10 y 0\.39/.test(dd.note + dd.source), "old column shift gone");
  // sibling 14.11 rows (same column order, preterm present except INR)
  assert.ok(/term day 1 14\.4–16\.4, day 3 13\.5–16\.4, 1 mo–1 y 11\.5–15\.3, 1–5 y 12\.1–14\.5, 6–10 y 11\.7–15\.1, 11–16 y 12\.7–16\.1, adult 11\.5–14\.5/.test(analyte("coag", "pt").note));
  assert.ok(/day 1 34\.3–44\.8, day 3 29\.5–42\.2, 1 mo–1 y 35\.1–46\.3, 1–5 y 33\.6–43\.8, 6–10 y 31\.8–43\.7, 11–16 y 33\.9–46\.1, adult 28\.6–38\.2/.test(analyte("coag", "aptt").note));
  assert.ok(/term day 1 1\.15–1\.35; day 3 1\.05–1\.35; 1 mo–1 y 0\.86–1\.22; 1–5 y 0\.92–1\.14; 6–10 y 0\.87–1\.20; 11–16 y 0\.97–1\.30; adult 0\.80–1\.20/.test(analyte("coag", "inr").source));
  assert.ok(/term day 1 192–374, day 3 283–401, 1 mo–1 y 82–383, 1–5 y 162–401, 6–10 y 199–409, 11–16 y 212–433/.test(analyte("dic", "fibrinogen").note));
  // Table 14.1 rows (mean -2SD floors, age rows in order)
  assert.ok(/cord 13\.5, 1–3 d 14\.5, 2 wk 13\.4, 1 mo 10\.7, 2 mo 9\.4 \(physiological nadir\), 6 mo 11\.1, 6 mo–2 y 10\.5, 2–12 y 11\.5/.test(analyte("cbc", "hb").note));
  assert.ok(/1–3 d 45, 2 wk 41, 1 mo 33, 2 mo 28, 6 mo 31, 6 mo–2 y 33, 2–6 y 34, 6–12 y 35%/.test(analyte("cbc", "hct").note));
  assert.ok(/cord 108\/98, 1 mo 101\/91, 6 mo–2 y 78\/70, 2–6 y 81\/75, 6–12 y 86\/77/.test(analyte("cbc", "mcv").note));
  assert.ok(/term cord 3–7%, 1–3 d 1\.8–4\.6%, 1 mo 0\.1–1\.7%, 6 mo 0\.7–2\.3%, 2–18 y 0\.5–1\.0%/.test(analyte("anemia", "retic").note));
  // Table 14.7 differential means
  assert.ok(/birth 61, 1 wk 45, 1 mo 35, 6 mo 32, 1 y 31, 2 y 33, 4 y 42, 6 y 51, 10 y 54, 16 y 57%/.test(analyte("cbc", "neut").note));
  assert.ok(/birth 31, 1 wk 41, 1 mo 56, 6 mo 61, 1 y 61, 2 y 59, 4 y 50, 6 y 42, 10 y 38, 16 y 35%/.test(analyte("cbc", "lymph").note));
  // Table 10.3 FT4 age rows
  assert.ok(/birth–3 d 0\.66–2\.71, 4–30 d 0\.83–3\.09, 31 d–12 mo 0\.48–2\.34, 13 mo–5 y 0\.85–1\.75, 6–10 y 0\.90–1\.67, 11–19 y 0\.93–1\.60/.test(analyte("endocrine", "ft4").note));
  // Table 15.6 complement 95% CIs
  assert.ok(/1 mo 53–124, 6 mo 74–171, 1 y 84–174, 3 y 77–171, 6–8 y 88–155, 9–10 y 89–195, adult 83–177/.test(analyte("autoimmune-tumor", "c3").note));
  assert.ok(/1 mo 7–25, 6 mo 8\.6–42, 1 y 12–40, 3 y 9\.7–36, 6–8 y 12–32, 9–10 y 10–40, adult 15–45/.test(analyte("autoimmune-tumor", "c4").note));
  // Table 29.1 sub-age rows
  assert.ok(/0–14 d 16\.6, 15 d–<1 y 0\.68, 1–<9 y 0\.40, 9–<12 y 0\.55, 12–<15 y 0\.70, 15–<19 y 0\.84/.test(analyte("lft", "bili-t").note));
  assert.ok(/0–14 d 0\.71, 15 d–<1 y 0\.30, 1–<9 y 0\.20, 9–<13 y 0\.29, 13–<19 y F 0\.39 \/ M 0\.42/.test(analyte("lft", "bili-d").note));
  assert.ok(/0–14 d 95, 15 d–6 y 68, >6 y 72/.test(analyte("metabolic-crisis", "ammonia").note));
});

/* M3 — speech caveat + gas panel scoping + VBG pH note */
test("14C-M3 speech composite caution; po2 panel-scoped; VBG pH venous note", () => {
  const allNormal = buildSpokenSummary({
    panelTitle: "Cardiac", rows: [
      { name: "Troponin I", display: "0.02 ng/mL", flag: "normal", composite: true },
      { name: "Sodium", display: "140 mmol/L", flag: "normal" },
    ],
  });
  assert.ok(/sub-age composite band/.test(allNormal), allNormal);
  assert.ok(allNormal.indexOf("sub-age composite") <
    allNormal.indexOf("All entered values are within"),
    "caution before all-normal claim");
  const abnormal = buildSpokenSummary({
    panelTitle: "Cardiac", rows: [
      { name: "Troponin I", display: "0.02 ng/mL", flag: "normal", composite: true },
      { name: "Potassium", display: "6.1 mmol/L", flag: "high" },
    ],
  });
  assert.ok(/sub-age composite band/.test(abnormal));
  const plain = buildSpokenSummary({
    panelTitle: "X", rows: [{ name: "Sodium", display: "140", flag: "normal" }],
  });
  assert.ok(!/composite/.test(plain));
  // po2: ABG flagged composite; VBG/capillary unflagged, no caveat
  assert.equal(isSubAgeComposite(analyte("abg", "po2"), "neonate", "abg"), true);
  assert.equal(isSubAgeComposite(analyte("vbg", "po2"), "neonate", "vbg"), false);
  assert.equal(isSubAgeComposite(analyte("cap-gas", "po2"), "neonate", "cap-gas"), false);
  assert.equal(getRange(analyte("vbg", "po2"), "neonate"), null);
  // pH notes: venous vs arterial
  assert.ok(/VENOUS band \(7\.26–7\.42\)/.test(analyte("vbg", "ph").note));
  assert.ok(/venous pH runs slightly lower than arterial/.test(analyte("vbg", "ph").note));
  assert.ok(/HL arterial pH is 7\.11–7\.36 at birth/.test(analyte("abg", "ph").note));
  assert.ok(!/VENOUS/.test(analyte("abg", "ph").note));
  assert.ok(/composite: r\.composite/.test(tool), "speech caller passes composite");
});

/* M4 — troponin/CK-MB composites at every paediatric band */
test("14C-M4 trop-i/trop-t/ckmb composite neonate..adolescent, not adult; census", () => {
  for (const aid of ["trop-i", "trop-t", "ckmb"]) {
    // K3: J6 flagging BAND (assay/age percentiles) - stronger than composite label
    assert.equal(analyte("cardiac-shock", aid).ranges, null, `${aid} flagging band`);
  }
  const bands = ["neonate", "infant", "child", "adolescent", "adult"];
  const unique = new Set();
  let rows = 0;
  for (const p of LAB_PANELS) for (const a of p.analytes) for (const band of bands) {
    if (!isSubAgeComposite(a, band, p.id)) continue;
    rows++;
    unique.add(`${a.id}:${band}`);
    assert.ok(getRange(a, band), `${p.id}:${a.id}:${band} composite with no range`);
  }
  assert.equal(unique.size, 228 /* K3 K1 every-band composites */, `unique composite keys ${unique.size}`);
  assert.equal(rows, 303 /*K3 K1*/, `panel-entry composite rows ${rows}`);
});

/* m1 — load counts backup over-cap exactly */
await atest("14C-m1 load counts main20+backup5 as droppedOverCap 5", async () => {
  const now = Date.now();
  resetStore();
  globalThis.__labStore[HOLD] = JSON.stringify(Array.from(
    { length: 20 }, (_, i) => scan(`m${i}`, now - (i + 1) * 1000)));
  globalThis.__labStore[BACKUP] = JSON.stringify({ v: 1, removed: [],
    holds: Array.from({ length: 5 }, (_, i) =>
      scan(`b${i}`, now - (i + 1) * 2000, { images: [img2] })) });
  const r = await loadRestoreFailedHolds();
  assert.equal(r.items.length, MAX_RESTORE_HOLDS);
  assert.equal(r.backupRestored, 0);
  assert.equal(r.droppedOverCap, 5);
  assert.equal(r.dropped, 5);
  assert.equal(r.droppedPreserved, 5);
  resetStore();
});

/* m2 — save sanitises session list */
await atest("14C-m2 expired/invalid session hold not claimed saved", async () => {
  const now = Date.now();
  const good = scan("q-good", now - 1000);
  const expired = scan("q-exp", now - 31 * 24 * 3600_000);
  const invalid = scan("q-inv", now - 500, { images: ["junk"] });
  resetStore();
  const save = await saveRestoreFailedHoldsChecked([good, expired, invalid]);
  assert.equal(save.ok, true);
  assert.deepEqual(ids(save.finalHolds), ["q-good"],
    "expired/invalid excluded from finalHolds");
  assert.equal(save.droppedSessionExpired, 1);
  assert.equal(save.droppedSessionInvalid, 1);
  assert.deepEqual(ids(JSON.parse(globalThis.__labStore[HOLD])), ["q-good"]);
  assert.deepEqual(ids((await loadRestoreFailedHolds()).items), ["q-good"],
    "no vanish-on-reload surprise");
  assert.ok(/could NOT be held in the banner/.test(tool),
    "UI names not-held instead of claiming banner hold");
  resetStore();
});

/* m3 — custom range suppresses composite caveat (share/print/results) */
test("14C-m3 custom range suppresses composite caveat; published keeps it", () => {
  const panel = LAB_PANELS.find((p) => p.id === "cardiac-shock");
  const row = { name: "Troponin I", display: "0.02 ng/mL", flag: "normal",
    rangeText: "≤ 0.04 ng/mL", composite: true };
  const sharePub = buildHandoverSummary(
    { panel, band: "child", rows: [row], notes: [], ts: Date.now() });
  assert.ok(/sub-age composite band/.test(sharePub));
  const shareCustom = buildHandoverSummary(
    { panel, band: "child", rows: [{ ...row, custom: true }], notes: [], ts: Date.now() });
  assert.ok(/Custom lab range/.test(shareCustom));
  assert.ok(!/sub-age composite/.test(shareCustom), shareCustom);
  const printPub = buildLabSheetHtml(
    { panel, band: "child", rows: [row], notes: [], ts: Date.now() });
  assert.ok(/sub-age composite band/.test(printPub));
  const printCustom = buildLabSheetHtml(
    { panel, band: "child", rows: [{ ...row, custom: true }], notes: [], ts: Date.now() });
  assert.ok(!/sub-age composite/.test(printCustom));
  // 2026-12-26 exact-age UI: suppression centralised in compositeFor
  // (custom range OR HL exact-age limit used -> no composite caveat).
  assert.ok(/const compositeFor = \(panel: LabPanel, a: Analyte\): boolean =>\s*!isCustom\(panel, a\) && !exactFor\(panel, a\) &&\s*isSubAgeComposite\(a, band, panel\.id\)/.test(tool),
    "compositeFor suppresses under custom + exact-age");
  assert.ok(/\{compositeFor\(panel, a\) \? " · ⚠ sub-age composite band/.test(tool),
    "results screen caveat gated by compositeFor");
  assert.ok(/composite: compositeFor\(panel, a\)/.test(tool),
    "share/print rows suppress under custom/exact + panel-scoped");
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
