/**
 * Re-audit loop 27-2 regression tests — FIX LOOP 28B
 * (identity/profiles/export). m-b27: remedy/Undo wording
 * overpromised against the snapshot/restore gates (invalid
 * import-replace was itself blocked for malformed records;
 * "Undo stays available" then cap-refused on a 250-record
 * snapshot; "remove the extra records" could never fix it).
 * m-a27: damaged roster trapped with no in-app recovery and
 * saves over it silently session-only (active id persisted),
 * plus the pre-load racing-save/read-failure gap.
 * Fix: snapshot Undo preview at staging, explicitly
 * confirmed permanent no-Undo import replace for known
 * damaged/malformed/over-cap data (unreadable still blocks),
 * computed refusal advice, Patients-list warning + confirmed
 * damaged-record removal, save status, deferred active id,
 * immediate roster-read retry after failed initial load.
 * Exact scenarios vs compiled lib + source census for the
 * async wiring.
 * Run: TMPDIR=~/workspace/.tmp-fix28-b node tests/loop28b-identity.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop28b-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/patientContext.ts", "lib/plausibility.ts", "lib/syncBackup.ts", "lib/backup.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const SB = require(join(outDir, "syncBackup.js"));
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
const lab = (id) => ({ id, ts: 1, panelId: "cbc", band: "child", values: {} });

// ── m-b27 (1) malformed invalid: import remedy truthful ──────
await test("m-b27 malformed records: no-Undo remedy, not blocked-import wording", () => {
  const raw = [p("a"), null, { id: 42, name: "X", weightKg: 9, ageYears: 4 }, "str"];
  const msg = BK.backupExportProfiles(raw).problem;
  assert.match(msg, /3 stored patient-profile record\(s\) are malformed/);
  assert.match(msg, /deleting shown profiles will not remove/);
  assert.match(msg, /remove the damaged records from the Patients list/);
  assert.match(msg, /permanently replaces all current profiles and readable lab history with NO Undo/);
  assert.doesNotMatch(msg, /Undo stays available/);
  // Snapshot preview agrees: Undo cannot restore these.
  assert.match(BK.backupSnapshotUndoProblem(raw, []),
    /3 current stored profile record\(s\) are malformed/);
  // Empty-string id is malformed for restore too.
  assert.match(BK.backupSnapshotUndoProblem([{ id: "", name: "E" }], []),
    /malformed/);
  // Invalid-but-keyable record: snapshot/Undo CAN restore it,
  // and the export wording says exactly that (with cap caveat).
  const orphan = { id: "\u0301Ali", name: "A", weightKg: 10, ageYears: 5 };
  assert.equal(BK.backupSnapshotUndoProblem([p("a"), orphan], []), null);
  const invalidMsg = BK.backupExportProfiles([p("a"), orphan]).problem;
  assert.match(invalidMsg, /Undo then stays available/);
  assert.match(invalidMsg, /unless records added afterwards make restoring exceed/);
  assert.match(invalidMsg, /remove the invalid records from the Patients list/);
  // Duplicate invalid records: Undo preview refuses by name.
  assert.match(BK.backupSnapshotUndoProblem([orphan, { ...orphan }], []),
    /duplicate records/);
  // History side of the preview.
  assert.match(BK.backupSnapshotUndoProblem([], [lab("h"), lab("h")]),
    /duplicate records in the current lab history/);
  assert.match(BK.backupSnapshotUndoProblem([], [null]),
    /malformed records in the current lab history/);
  assert.match(BK.backupSnapshotUndoProblem(
    [], Array.from({ length: 201 }, (_, i) => lab(`h${i}`))),
    /201 current lab records, over the 200-record/);
  assert.equal(BK.backupSnapshotUndoProblem([p("a")], [lab("h")]), null);
});

// ── m-b27 (2) 250 snapshot: warned up front, advice truthful ─
await test("m-b27 250 snapshot: Undo preview refuses, deletion cannot fix", () => {
  const unique250 = Array.from({ length: 250 }, (_, i) => p(`u${i}`));
  assert.match(BK.backupSnapshotUndoProblem(unique250, []),
    /250 different current stored profile records, over the 200-record/);
  const baseline = [p("imp", "Imported")];
  const target = BK.dedupRestoreProfiles(unique250);
  const merged = BK.mergeRestoreAdditions(
    target, BK.dedupRestoreProfiles(baseline),
    BK.dedupRestoreProfiles(baseline), 200);
  assert.ok(merged.problem, "Undo cap-refuses as reaudit probed");
  const advice = BK.restoreRefusalAdvice(
    target, BK.dedupRestoreProfiles(baseline),
    BK.dedupRestoreProfiles(baseline), 200, merged, "profiles");
  assert.match(advice, /Deleting current profiles cannot fix this/);
  assert.match(advice, /still restore 250 records, over the 200-record limit/);
  assert.doesNotMatch(advice, /Remove the extra/);
  // Probe the claim: deleting every current profile still refuses.
  const afterDeleteAll = BK.mergeRestoreAdditions(
    target, BK.dedupRestoreProfiles(baseline), [], 200);
  assert.ok(afterDeleteAll.problem);
  assert.equal(afterDeleteAll.keptDeletions, 1);
});
await test("m-b27 cap advice: fixable only when deletion actually fits", () => {
  // Additions push a 200 target over: deleting them fixes it.
  const target200 = Array.from({ length: 200 }, (_, i) => p(`t${i}`));
  const baseline = [p("imp")];
  const current = [p("imp"), p("new1"), p("new2")];
  const merged = BK.mergeRestoreAdditions(target200, baseline, current, 200);
  assert.ok(merged.problem);
  const advice = BK.restoreRefusalAdvice(
    target200, baseline, current, 200, merged, "profiles");
  assert.match(advice, /Deleting at least 2 current profiles/);
  assert.equal(BK.mergeRestoreAdditions(
    target200, baseline, [p("imp")], 200).problem, null,
    "following the advice works");
  // Over-cap target with a large baseline: deleting enough
  // imported records (kept deletions) can fit it — advice
  // must not claim impossibility here.
  const target250 = Array.from({ length: 250 }, (_, i) => p(`u${i}`));
  // Baseline ids inside the target (kept deletions shrink it).
  const bigBaseline = target250.slice(0, 100);
  const merged2 = BK.mergeRestoreAdditions(
    target250, bigBaseline, bigBaseline, 200);
  assert.ok(merged2.problem);
  const advice2 = BK.restoreRefusalAdvice(
    target250, bigBaseline, bigBaseline, 200, merged2, "profiles");
  assert.match(advice2, /Deleting at least 50 current profiles/);
  assert.doesNotMatch(advice2, /cannot fix/);
  assert.equal(BK.mergeRestoreAdditions(
    target250, bigBaseline, bigBaseline.slice(50), 200).entries.length, 200,
    "following the advice works");
  // Malformed/duplicate: shown deletion cannot fix, said so.
  const malformed = BK.mergeRestoreAdditions(
    [{ id: "a" }, null], [], [], 200);
  assert.match(BK.restoreRefusalAdvice(
    [{ id: "a" }, null], [], [], 200, malformed, "profiles"),
    /Deleting shown profiles will not fix this/);
  const dup = BK.mergeRestoreAdditions(
    [{ id: "a" }, { id: "a" }], [], [], 200);
  assert.match(BK.restoreRefusalAdvice(
    [{ id: "a" }, { id: "a" }], [], [], 200, dup, "lab records"),
    /Deleting shown lab records will not fix this/);
  // No problem -> no advice.
  const ok = BK.mergeRestoreAdditions([p("a")], [], [], 200);
  assert.equal(BK.restoreRefusalAdvice([p("a")], [], [], 200, ok, "profiles"), "");
});

// ── m-a27 damaged bytes: recovery wording + removal model ────
await test("m-a27 damaged export wording offers recovery, warns session-only", () => {
  const msg = BK.backupExportProfiles(null).problem;
  assert.match(msg, /damaged.*left untouched/);
  assert.match(msg, /profiles saved now are session-only/);
  assert.match(msg, /remove the damaged data from the Patients list/);
  assert.match(msg, /permanently replaces the damaged data.*NO Undo/);
  assert.match(BK.backupSnapshotUndoProblem(null, []),
    /damaged.*cannot be snapshotted/);
});
await test("m-a27 removal model: invalid removed, valid shown+hidden kept", () => {
  // Mirror removeDamagedProfileRecords' list branch with the
  // compiled helpers: merge stored visible + session, keep
  // only canonical unrepresented records (hidden valid).
  const orphan = { id: "\u0301Ali", name: "A", weightKg: 10, ageYears: 5 };
  const raw = [orphan, null, "str", p("hidden", "Hidden", 8),
    ...Array.from({ length: 199 }, (_, i) => p(`s${i}`)), p("a", "A", 11)];
  const session = PC.mergeProfileRoster(
    raw.map(SB.canonicalPatientProfile).filter(Boolean), [], 200);
  const sessionSave = p("session", "Session", 7);
  const stored = raw.map(SB.canonicalPatientProfile).filter(Boolean);
  const next = PC.mergeProfileRoster(stored, [...session, sessionSave], 200);
  const kept = SB.unrepresentedProfileRecords(
    raw, new Set(next.map((x) => x.id)), 200)
    .filter((r) => SB.canonicalPatientProfile(r) !== null);
  const written = [...kept, ...next];
  assert.ok(written.every((r) => SB.canonicalPatientProfile(r)),
    "no invalid/malformed record survives recovery");
  assert.ok(written.some((r) => r.id === "session"),
    "session save is stored by recovery");
  assert.ok(written.some((r) => r.id === "hidden"),
    "hidden valid profile kept, not removed with the invalid");
  assert.ok(!written.some((r) => r.id === "\u0301Ali"));
  // After recovery the roster is representable or truthfully
  // over-cap — never invalid-trapped.
  const after = BK.backupExportProfiles(written);
  assert.ok("profiles" in after ||
    /different saved patient profiles/.test(after.problem),
    JSON.stringify(after).slice(0, 200));
  // Damaged-bytes branch model: session roster alone is kept.
  const damagedNext = [sessionSave];
  assert.equal(BK.backupExportProfiles(damagedNext).profiles.length, 1);
});

// ── Wiring census ─────────────────────────────────────────────
await test("m-b27 wiring: staging preview, permanent confirm, no dead Undo", () => {
  assert.doesNotMatch(tool, /Remove the extra\/duplicate records/);
  assert.doesNotMatch(tool,
    /Nothing has been changed yet\. After importing, Undo stays available on this screen\./);
  assert.doesNotMatch(backupLib, /Undo stays available on that screen when the current records can be snapshotted/);
  // Staging carries the preview + blocked classification.
  assert.match(tool, /undoProblem: current\.undoProblem/);
  assert.match(tool, /blockedReason: current\.blockedReason/);
  assert.match(tool, /backupSnapshotUndoProblem\(profilesRaw, history\)/);
  // Damaged vs unreadable distinguished; fingerprint exact bytes.
  assert.match(tool, /profilesState: "ok" \| "damaged" \| "unreadable"/);
  assert.equal((tool.match(/fingerprintProfiles = `damaged:\$\{raw \?\? ""\}`/g) ?? []).length, 2,
    "readCurrent + beforeReplace fingerprint damaged bytes");
  // Unreadable still blocks; known-damaged proceeds no-snapshot.
  assert.match(tool, /snapshotProblem = "saved patient profiles could not be read whole";\s+return false;/);
  assert.match(tool, /undoProblem = backupSnapshotUndoProblem\(profilesRaw, history\);\s+snapshot = undoProblem \? null : \{/);
  // Card + button + result all say permanent/no-Undo.
  assert.match(tool, /Replace permanently — no Undo\?/);
  assert.match(tool, /Undo will NOT be available after importing because/);
  assert.match(tool, /"Replace permanently — no Undo" : "Replace with backup"/);
  assert.match(tool, /setRestore\(snapshot \? \{/);
  assert.match(tool, /Undo is NOT available for this import because/);
  // Refusal advice wired for both lists.
  assert.equal((tool.match(/restoreRefusalAdvice\(/g) ?? []).length, 2);
  // Export corrupt refusal reuses the lib wording (one truth).
  assert.match(tool, /const damaged = backupExportProfiles\(profilesRaw\);/);
});
await test("m-a27 wiring: warning, save status, deferred label, retry, recovery", () => {
  // Warning state mirrors preservation; Patients list shows it.
  assert.match(weight, /profileStorageWarning/);
  assert.match(weight, /profiles saved now are NOT saved to storage/);
  assert.match(drawer, /profileStorageWarning \? \(/);
  assert.match(drawer, /Remove damaged profile data…/);
  assert.match(drawer, /Permanently remove/);
  assert.match(drawer, /Cancel — keep data/);
  assert.match(drawer, /Retry reading stored profiles/);
  // Save reports status; drawer keeps name on refused and
  // warns session-only/pending instead of silently clearing.
  assert.match(weight, /"session-only" as const/);
  assert.match(weight, /"pending" as const/);
  assert.match(drawer, /const status = saveCurrentAsProfile\(profileName\);/);
  assert.match(drawer, /Profile NOT saved to storage — it exists only for this session/);
  assert.doesNotMatch(drawer,
    /saveCurrentAsProfile\(profileName\); setProfileName\(""\)/);
  // Unpersisted marked before identity; label deferred while
  // damaged/unread/session-only; flushed only when persisted.
  assert.match(weight,
    /if \(status !== "saved"\) unpersistedProfileIdsRef\.current\.add\(prof\.id\);\s+persistProfiles\(updated\);\s+setIdentity\(prof\.id\)/);
  assert.match(weight,
    /!rosterPreservationRef\.current\.corrupt &&\s+!unpersistedProfileIdsRef\.current\.has\(id\)/);
  assert.equal((weight.match(/flushActiveProfileId\(\)/g) ?? []).length >= 3, true);
  // No unguarded active-id write for a session profile remains:
  // every setItem picu_active_profile is in setIdentity/flush/
  // heal sites, each guarded in the lines above it.
  const activeWrites = weight.match(
    /AsyncStorage\.setItem\("picu_active_profile", [^)]+\)/g) ?? [];
  assert.equal(activeWrites.length, 4, activeWrites.join(" | "));
  // Failed initial read: warn + immediate roster retry.
  assert.match(weight,
    /profilesReadFailedRef\.current = true; \/\/ M2c: roster unread[\s\S]{0,600}refreshProfileStorageWarning\(\);\s+retryProfilesRead\(\);/);
  // Retry merge: tombstones, corrupt suppression, mark persisted.
  assert.match(weight, /const retryProfilesRead = useCallback/);
  // Loop31-2 m-c30: tombstone is epoch-scoped (Map set).
  assert.match(weight, /deletedDuringReloadRef\.current\.set\(id,/);
  // Loop30-2 m-b29: tombstone condition also covers replace-in-flight.
  assert.match(weight, /profileDataReplaceInFlightRef\.current\)\s+deletedDuringReloadRef/);
  // Recovery: fresh re-read, gen invalidation, kept-valid
  // filter, success only after write, reconcile race.
  assert.match(weight, /const removeDamagedProfileRecords = useCallback/);
  assert.match(weight, /reloadGenRef\.current \+= 1;/);
  // Loop31-2 m-c30: kept records also exclude tombstoned ids.
  assert.match(weight,
    /return rec !== null && !tombstoned\.has\(rec\.id\);/);
  assert.match(weight, /sessionAtCompute/);
  assert.match(weight, /retryProfileStorage: retryProfilesRead/);
  // Write failures surface instead of silent session-only.
  assert.match(weight, /noteRosterWriteFailure/);
  assert.match(weight, /could not be written to device storage/);
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
