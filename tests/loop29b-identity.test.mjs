/**
 * Re-audit loop 28-2 regression tests — FIX LOOP 29B
 * (identity/profiles/export). m-a28: export invalid remedy
 * promised Undo for duplicated/over-cap invalid rosters the
 * snapshot preview refuses; restore advice named previous-
 * import records whose deletion does not shrink the restore.
 * m-b28: recovery reconcile was single-pass (mutation during
 * the second write lost/resurrected), its failure message
 * claimed NOT removed after removal, and import could race
 * recovery. m-c28: stale save messages + dead retry button.
 * m-d28: stored active id survived import/Undo reload while
 * the stored patient was unread.
 * Exact scenarios vs compiled lib + source census for the
 * async wiring.
 * Run: TMPDIR=~/workspace/.tmp-fix29-b node tests/loop29b-identity.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop29b-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/patientContext.ts", "lib/plausibility.ts", "lib/syncBackup.ts", "lib/backup.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const BK = require(join(outDir, "backup.js"));
const PC = require(join(outDir, "patientContext.js"));
const src = (p) => readFileSync(join(appDir, p), "utf8");
const weight = src("context/WeightContext.tsx");
const tool = src("components/features/BackupTool.tsx");
const drawer = src("components/AppDrawer.tsx");
const backupLib = src("lib/backup.ts");
const results = [];
const test = async (name, fn) => {
  try { await fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
};
const p = (id, name = id, weightKg = 10) =>
  ({ id, name, weightKg, ageYears: 5 });
const orphan = { id: "\u0301Ali", name: "A", weightKg: 10, ageYears: 5 };

// ── m-a28 (1) export remedy consults the Undo preview ───────
await test("m-a28 export: duplicated/over-cap invalid = permanent no-Undo wording", () => {
  // Probe 1: duplicated invalid record.
  const dupMsg = BK.backupExportProfiles([orphan, { ...orphan }]).problem;
  assert.match(dupMsg, /permanently replaces all current profiles and readable lab history with NO Undo/);
  assert.match(dupMsg, /duplicate records among the current stored profiles cannot be restored by Undo/);
  assert.doesNotMatch(dupMsg, /Undo then stays available/);
  assert.match(dupMsg, /remove the invalid records from the Patients list/);
  // Probe 2: 250 valid + 1 invalid = 251 deduped, over cap.
  const over = [...Array.from({ length: 250 }, (_, i) => p(`u${i}`)), orphan];
  const overMsg = BK.backupExportProfiles(over).problem;
  assert.match(overMsg, /NO Undo/);
  assert.match(overMsg, /251 different current stored profile records, over the 200-record restore limit/);
  assert.doesNotMatch(overMsg, /Undo then stays available/);
  // Boundary: 200 valid + 1 invalid = 201, also no Undo.
  const edge = [...Array.from({ length: 200 }, (_, i) => p(`u${i}`)), orphan];
  assert.match(BK.backupExportProfiles(edge).problem, /NO Undo/);
  // 199 valid + 1 invalid = 200: Undo CAN restore, said so.
  const fits = [...Array.from({ length: 199 }, (_, i) => p(`u${i}`)), orphan];
  assert.equal(BK.backupSnapshotUndoProblem(fits, []), null);
  assert.match(BK.backupExportProfiles(fits).problem, /Undo then stays available/);
  // Single invalid (loop28b shape) unchanged.
  assert.match(BK.backupExportProfiles([p("a"), orphan]).problem,
    /Undo then stays available/);
  // Invalid record sharing a valid record's id: duplicate in
  // the snapshot, so no Undo promise either.
  const twin = BK.backupExportProfiles(
    [p("a"), { id: "a", name: "A", weightKg: 10000, ageYears: 5 }]).problem;
  assert.match(twin, /NO Undo/);
  assert.doesNotMatch(twin, /Undo then stays available/);
});
await test("m-a28 export/preview agreement sweep over combined shapes", () => {
  // For every invalid-branch roster, the export wording
  // promises Undo exactly when the snapshot preview allows it.
  let checked = 0;
  for (const validCount of [0, 1, 50, 198, 199, 200, 201, 250]) {
    for (const invalidCopies of [1, 2, 3]) {
      const raw = [
        ...Array.from({ length: validCount }, (_, i) => p(`u${i}`)),
        ...Array.from({ length: invalidCopies }, () => ({ ...orphan })),
      ];
      const msg = BK.backupExportProfiles(raw).problem;
      const preview = BK.backupSnapshotUndoProblem(raw, []);
      assert.equal(/Undo then stays available/.test(msg), preview === null,
        `valid=${validCount} invalid=${invalidCopies} preview=${preview}`);
      if (preview !== null) assert.match(msg, /NO Undo/);
      checked++;
    }
  }
  assert.equal(checked, 24);
});

// ── m-a28 (2) advice names only helpful deletions ───────────
await test("m-a28 advice: audit probe — only the addition is named", () => {
  const target = Array.from({ length: 200 }, (_, i) => p(`t${i}`));
  const baseline = [p("imp1"), p("imp2")];
  const current = [...baseline, p("new1")];
  const merged = BK.mergeRestoreAdditions(target, baseline, current, 200);
  assert.ok(merged.problem);
  const advice = BK.restoreRefusalAdvice(
    target, baseline, current, 200, merged, "profiles");
  assert.match(advice,
    /Deleting at least 1 current profiles that were added\/edited since/);
  assert.doesNotMatch(advice, /previous import\/restore/);
  // Deleting the named addition fits; deleting imp1 does not.
  assert.equal(BK.mergeRestoreAdditions(
    target, baseline, baseline, 200).problem, null);
  assert.ok(BK.mergeRestoreAdditions(
    target, baseline, [p("imp2"), p("new1")], 200).problem);
});
await test("m-a28 advice: mixed additions + in-target previous records", () => {
  // Target 12 (cap 10) incl. 5 baseline records, baseline
  // also has imp-out (not in target), current adds 1:
  // wouldBe 13, needed 3, additions 1 -> mixed wording.
  const target = [
    ...Array.from({ length: 5 }, (_, i) => p(`imp${i}`)),
    ...Array.from({ length: 7 }, (_, i) => p(`t${i}`))];
  const baseline = [
    ...Array.from({ length: 5 }, (_, i) => p(`imp${i}`)), p("imp-out")];
  const current = [...baseline, p("new1")];
  const merged = BK.mergeRestoreAdditions(target, baseline, current, 10);
  assert.ok(merged.problem);
  const advice = BK.restoreRefusalAdvice(
    target, baseline, current, 10, merged, "profiles");
  assert.match(advice, /Deleting at least 3 current profiles/);
  assert.match(advice,
    /Delete the 1 added\/edited since that are not also in the data being restored first, plus at least 2 current profiles that came from the previous import\/restore and are also in the data being restored/);
  // Following it fits; deleting imp-out instead does not.
  assert.equal(BK.mergeRestoreAdditions(
    target, baseline,
    baseline.filter((x) => !["imp0", "imp1"].includes(x.id)),
    10).problem, null);
  assert.ok(BK.mergeRestoreAdditions(
    target, baseline,
    [...baseline.filter((x) => !["imp-out", "imp0"].includes(x.id))],
    10).problem);
  // needed = additions exactly: additions-only branch.
  const target10 = Array.from({ length: 10 }, (_, i) => p(`t${i}`));
  const advice2 = BK.restoreRefusalAdvice(
    target10, [p("imp-out")], [p("imp-out"), p("new1"), p("new2")], 10,
    BK.mergeRestoreAdditions(
      target10, [p("imp-out")], [p("imp-out"), p("new1"), p("new2")], 10),
    "profiles");
  assert.match(advice2,
    /added\/edited since and are not also in the data being restored could bring/);
  assert.doesNotMatch(advice2, /previous import\/restore/);
  // No additions: previous-import deletions must be in-target.
  const target250 = Array.from({ length: 250 }, (_, i) => p(`u${i}`));
  const bigBaseline = [...target250.slice(0, 100), p("imp-out")];
  const merged3 = BK.mergeRestoreAdditions(
    target250, bigBaseline, bigBaseline, 200);
  const advice3 = BK.restoreRefusalAdvice(
    target250, bigBaseline, bigBaseline, 200, merged3, "profiles");
  assert.match(advice3, /Deleting at least 50 current profiles/);
  assert.match(advice3,
    /at least 50 current profiles that came from the previous import\/restore and are also in the data being restored/);
  assert.match(advice3,
    /deleting a previous-import\/restore record that is not in the restored data will not shrink the restore/);
  // Following it (delete 50 in-target baseline) fits;
  // deleting imp-out instead of one of them does not.
  assert.equal(BK.mergeRestoreAdditions(
    target250, bigBaseline, bigBaseline.slice(50), 200).entries.length, 200);
  assert.ok(BK.mergeRestoreAdditions(
    target250, bigBaseline,
    [...bigBaseline.slice(49, 100)], 200).problem);
});
await test("m-a28 advice sweep: named deletions always sufficient + minimal", () => {
  // Small-cap brute force: whenever advice says deleting N
  // could fit, deleting all additions + (N-additions)
  // in-target unchanged baseline records fits, and N is the
  // brute-force minimum over all current deletions.
  let seed = 29;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  let fixable = 0;
  for (let iter = 0; iter < 4000; iter++) {
    const cap = 6;
    const ids = Array.from({ length: 10 }, (_, i) => `i${i}`);
    const pick = () => ids.filter(() => rnd() < 0.55).map((id) => p(id));
    const target = pick();
    const baseline = pick();
    const baseIds = new Set(baseline.map((x) => x.id));
    const current = baseline
      .filter(() => rnd() < 0.8)
      .map((x) => (rnd() < 0.25 ? p(x.id, "Edited") : x));
    for (const id of ids)
      if (!baseIds.has(id) && rnd() < 0.3) current.push(p(id));
    const merged = BK.mergeRestoreAdditions(target, baseline, current, cap);
    if (!merged.problem) continue;
    const advice = BK.restoreRefusalAdvice(
      target, baseline, current, cap, merged, "profiles");
    const m = advice.match(/Deleting at least (\d+) current profiles/);
    if (!m) {
      assert.match(advice, /cannot fix this|will not fix this/);
      // Brute force: no deletion subset fits.
      for (let mask = 0; mask < (1 << current.length); mask++) {
        const kept = current.filter((_, i) => !(mask & (1 << i)));
        assert.ok(BK.mergeRestoreAdditions(
          target, baseline, kept, cap).problem,
          `advice said unfixable but a deletion fits: ${advice}`);
      }
      continue;
    }
    fixable++;
    const needed = Number(m[1]);
    // Brute-force minimum deletions that fit.
    let min = Infinity;
    for (let mask = 0; mask < (1 << current.length); mask++) {
      const kept = current.filter((_, i) => !(mask & (1 << i)));
      const deletions = current.length - kept.length;
      if (deletions < min &&
          !BK.mergeRestoreAdditions(target, baseline, kept, cap).problem)
        min = deletions;
    }
    assert.equal(needed, min, `needed=${needed} min=${min}`);
    // The named categories suffice: additions first, then
    // in-target unchanged baseline records.
    const baseById = new Map(baseline.map((x) => [x.id, x]));
    const targetIds = new Set(target.map((x) => x.id));
    const isAddition = (x) => {
      const b = baseById.get(x.id);
      return !b || JSON.stringify(b) !== JSON.stringify(x);
    };
    const additions = current.filter(isAddition);
    // Helpful additions: edited baseline records, or pure
    // additions whose id is not in the target (deleting a
    // pure addition in the target lets its target copy back).
    const helpfulAdditions = additions.filter(
      (x) => baseById.has(x.id) || !targetIds.has(x.id));
    const helpfulPrev = current.filter(
      (x) => !isAddition(x) && targetIds.has(x.id));
    assert.ok(helpfulAdditions.length + helpfulPrev.length >= needed);
    const deleteIds = new Set([
      ...helpfulAdditions.slice(0, needed),
      ...helpfulPrev.slice(
        0, Math.max(0, needed - helpfulAdditions.length)),
    ].map((x) => x.id));
    const kept = current.filter((x) => !deleteIds.has(x.id));
    assert.equal(BK.mergeRestoreAdditions(
      target, baseline, kept, cap).problem, null,
      `following advice must fit: ${advice}`);
    if (helpfulAdditions.length >= needed)
      assert.doesNotMatch(advice, /previous import\/restore/);
  }
  assert.ok(fixable > 100, `sweep covered fixable cases: ${fixable}`);
});

// ── m-b28 recovery loop model + wiring ──────────────────────
await test("m-b28 reconcile loop model: mutation in every write window survives", () => {
  // Mirror the locked recovery loop with the compiled merge:
  // save during write 1, delete during write 2, save during
  // write 3 — final stored roster = session + hidden kept.
  const hidden = p("hidden", "Hidden", 8);
  let session = [p("a"), p("b")];
  let next = [p("a"), p("b")];
  let keptRecords = [hidden];
  let accounted = session;
  let stored = [...keptRecords, ...next];
  const mutations = [
    () => { session = [...session, p("save1")]; },
    () => { session = session.filter((x) => x.id !== "a"); },
    () => { session = [...session, p("save2")]; },
  ];
  let writes = 0;
  // First write already landed; mutation 0 lands during it.
  mutations[0]();
  while (session !== accounted) {
    const sessionNow = session;
    const nowIds = new Set(sessionNow.map((x) => x.id));
    const deleted = new Set(accounted
      .filter((x) => !nowIds.has(x.id)).map((x) => x.id));
    const nextIds = new Set(next.map((x) => x.id));
    const extra = sessionNow.filter(
      (x) => !nextIds.has(x.id) && !deleted.has(x.id));
    const reconciled = PC.mergeProfileRoster(
      next.filter((x) => !deleted.has(x.id)), extra, 200);
    const reconciledKept = keptRecords.filter(
      (r) => !deleted.has(r.id));
    writes++;
    if (mutations[writes]) mutations[writes](); // during this write
    stored = [...reconciledKept, ...reconciled];
    next = reconciled;
    keptRecords = reconciledKept;
    accounted = sessionNow;
  }
  const storedIds = stored.map((x) => x.id).sort();
  assert.deepEqual(storedIds, ["b", "hidden", "save1", "save2"]);
  assert.deepEqual(session.map((x) => x.id).sort(),
    ["b", "save1", "save2"]);
});
await test("m-b28 wiring: loop, partial truth, replace mutex both sides", () => {
  assert.match(weight, /while \(profilesRef\.current !== accountedSession\)/);
  assert.match(weight, /accountedSession = sessionNow;/);
  assert.doesNotMatch(weight,
    /if \(profilesRef\.current !== sessionAtCompute\) \{/);
  assert.match(weight, /return "partial";/);
  assert.match(weight, /return "removed";/);
  // Loop30-2: + armed-reload recovery refusal, + retry outcome.
  assert.equal((weight.match(/return "failed";/g) ?? []).length, 5);
  // Loop30-2 m-a29 superseded the extra-only marking: every
  // kept-session profile not in the stored roster is marked.
  assert.match(weight,
    /unpersistedProfileIdsRef\.current = new Set\(keptSession/);
  // Mutex: defined once, claimed by recovery + import + restore.
  assert.match(weight, /const beginProfileDataReplace = useCallback/);
  assert.match(weight, /profileDataReplaceInFlightRef/);
  assert.match(weight, /beginProfileDataReplace,/);
  assert.equal((tool.match(/beginProfileDataReplace\(\)/g) ?? []).length, 2);
  assert.equal((tool.match(/releaseReplace\?\.\(\);/g) ?? []).length, 2);
  assert.match(tool, /Import NOT done — nothing was changed: damaged profile data removal/);
  assert.match(tool, /NOT done — nothing was changed: damaged profile data removal/);
  // Drawer reports partial truthfully, never as NOT removed.
  assert.match(drawer, /result === "partial"/);
  assert.match(drawer,
    /Damaged profile data removed ✓ — shown profiles are stored, but a profile change made during removal could not be written/);
  assert.doesNotMatch(drawer, /then\(\(ok\) =>/);
});

// ── m-c28 stale message + dead retry ────────────────────────
await test("m-c28 wiring: warning kind/read-failed, gated retry, message refresh", () => {
  assert.match(weight, /profileStorageWarningKind/);
  assert.match(weight, /profileStorageReadFailed/);
  assert.match(weight,
    /setProfileStorageReadFailed\(profilesReadFailedRef\.current\)/);
  // Write failure persists across refreshes until a write lands;
  // its text no longer points at a retry-read button.
  assert.match(weight, /rosterWriteFailedRef\.current = true;/);
  assert.match(weight, /rosterWriteFailedRef\.current = false;/);
  assert.doesNotMatch(weight, /save\/delete again or retry below/);
  assert.match(weight, /save or delete a profile again to retry writing/);
  // Retry button only while a read has actually failed.
  assert.match(drawer, /\) : profileStorageReadFailed \? \(/);
  assert.match(drawer, /Retry reading stored profiles/);
  // Save message kinded + refreshed on warning-kind change.
  assert.match(drawer, /setProfileSaveMessageState/);
  assert.match(drawer, /prevWarningKindRef/);
  assert.match(drawer, /Profile storage status changed/);
  assert.match(drawer, /cur\.kind === "pending" \|\| cur\.kind === "session-only"/);
  assert.match(drawer, /session\.",\s+status\);/);
});

// ── m-d28 stored label cleared on roster replace ────────────
await test("m-d28 wiring: reload replace removes stored active id pre-identity", () => {
  // Loop30-2 m-b29 moved the reload body into
  // performProfileReload; reloadProfiles is the wrapper.
  const reload = weight.slice(weight.indexOf("const performProfileReload"));
  // Loop31-2 m-b30: identical roster returns the outcome.
  // Loop33-2 M-a32: identical first applies any carried
  // label disposition (roster/patient unchanged).
  const identicalIdx = reload.indexOf("if (identical) {");
  assert.match(reload, /if \(identical\) \{\s+(\/\/[^\n]*\n\s+)*applyDeferredActiveLabel\(next\);\s+return outcome;/);
  // Loop30-2 m-b29: the failure branch removes the label
  // earlier still; census the success-path removal here.
  const removeIdx = reload.indexOf(
    'AsyncStorage.removeItem("picu_active_profile");', identicalIdx);
  const identityIdx = reload.indexOf("setIdentity(null);", identicalIdx);
  assert.ok(identicalIdx >= 0 && removeIdx > identicalIdx,
    "identical roster keeps the label; changed roster clears it");
  assert.ok(removeIdx < identityIdx,
    "stored label removed even while patient unread");
  assert.match(reload, /Loop29-2 m-d28/);
  // setIdentity's unread-patient suppression itself unchanged
  // (correct when the roster is untouched).
  assert.match(weight,
    /else if \(!patientReadFailedRef\.current\) AsyncStorage\.removeItem\("picu_active_profile"\)/);
  // Active-id writes still exactly the 4 guarded sites.
  const activeWrites = weight.match(
    /AsyncStorage\.setItem\("picu_active_profile", [^)]+\)/g) ?? [];
  assert.equal(activeWrites.length, 4, activeWrites.join(" | "));
  // Export advice wording census: preview consulted in lib.
  assert.match(backupLib,
    /const undoProblem = backupSnapshotUndoProblem\(rawList, \[\], max\);/);
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
