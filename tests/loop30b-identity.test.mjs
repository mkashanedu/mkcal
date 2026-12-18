/**
 * Re-audit loop 29-2 regression tests — FIX LOOP 30B
 * (identity/profiles). m-a29: reconcile failure branch
 * overwrote the session with the pre-write snapshot,
 * dropping a save / resurrecting a delete that landed
 * during the failed write. m-b29: replace mutex released
 * before the import reload landed (recovery could
 * resurrect the replaced roster) and a failed reload
 * diverged silently. m-c29: retryPatientRead stored-blank
 * branch mirrored read-failed stale (dead retry revived)
 * and a failed-again retry left "Retrying…" standing.
 * Exact models vs compiled lib + source census for the
 * async wiring.
 * Run: TMPDIR=~/workspace/.tmp-fix30-b node tests/loop30b-identity.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop30b-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/patientContext.ts", "lib/plausibility.ts", "lib/syncBackup.ts", "lib/backup.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const PC = require(join(outDir, "patientContext.js"));
const src = (p) => readFileSync(join(appDir, p), "utf8");
const weight = src("context/WeightContext.tsx");
const tool = src("components/features/BackupTool.tsx");
const drawer = src("components/AppDrawer.tsx");
const results = [];
const test = async (name, fn) => {
  try { await fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
};
const p = (id) => ({ id, name: id, weightKg: 10, ageYears: 5 });
const ids = (list) => list.map((x) => x.id);

// ── m-a29 failure-branch model ──────────────────────────────
// Mirror the partial branch: stored = next (last successful
// write), reconciled = merge(next - deleted, extra); a
// mutation lands during the FAILED reconciled write.
const partialKept = (next, accounted, sessionNow, sessionAfter) => {
  const nowIds = new Set(ids(sessionNow));
  const deleted = new Set(accounted
    .filter((x) => !nowIds.has(x.id)).map((x) => x.id));
  const nextIds = new Set(ids(next));
  const extra = sessionNow.filter(
    (x) => !nextIds.has(x.id) && !deleted.has(x.id));
  const reconciled = PC.mergeProfileRoster(
    next.filter((x) => !deleted.has(x.id)), extra, 200);
  const afterIds = new Set(ids(sessionAfter));
  const deletedDuringFailedWrite = new Set(sessionNow
    .filter((x) => !afterIds.has(x.id)).map((x) => x.id));
  const reconciledIds = new Set(ids(reconciled));
  const extraAfterFailure = sessionAfter.filter(
    (x) => !reconciledIds.has(x.id));
  const keptSession = [
    ...reconciled.filter((x) => !deletedDuringFailedWrite.has(x.id)),
    ...extraAfterFailure,
  ];
  const unpersisted = keptSession
    .filter((x) => !nextIds.has(x.id)).map((x) => x.id);
  return { keptSession, unpersisted };
};

await test("m-a29 model: save+delete during failed write both survive", () => {
  // Stored next holds a stored-only profile too (read-failed
  // recovery); extra saved during write 1; during the failed
  // reconcile write: save2 lands and a is deleted.
  const next = [p("a"), p("b"), p("storedOnly")];
  const accounted = [p("a"), p("b")];
  const sessionNow = [p("a"), p("b"), p("extra")];
  const sessionAfter = [p("b"), p("extra"), p("save2")];
  const { keptSession, unpersisted } =
    partialKept(next, accounted, sessionNow, sessionAfter);
  assert.deepEqual(ids(keptSession).sort(),
    ["b", "extra", "save2", "storedOnly"]);
  // Every not-in-stored session save is marked, exactly.
  assert.deepEqual(unpersisted.sort(), ["extra", "save2"]);
});
await test("m-a29 model: deleting the extra during failed write unmarks it", () => {
  const next = [p("a"), p("b")];
  const accounted = [p("a"), p("b")];
  const sessionNow = [p("a"), p("b"), p("extra")];
  // During failed write: extra and b deleted, nothing saved.
  const sessionAfter = [p("a")];
  const { keptSession, unpersisted } =
    partialKept(next, accounted, sessionNow, sessionAfter);
  assert.deepEqual(ids(keptSession), ["a"]);
  assert.deepEqual(unpersisted, []);
  // No mutation during failed write: pre-write delta stands.
  const calm = partialKept(next, accounted, sessionNow, sessionNow);
  assert.deepEqual(ids(calm.keptSession).sort(), ["a", "b", "extra"]);
  assert.deepEqual(calm.unpersisted, ["extra"]);
});
await test("m-a29 model sweep: kept session exact under any failed-window mutation", () => {
  let seed = 30;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let iter = 0; iter < 2000; iter++) {
    const storedOnly = rnd() < 0.5 ? [p("storedOnly")] : [];
    const base = ["a", "b", "c"].filter(() => rnd() < 0.8).map(p);
    const next = [...base, ...storedOnly];
    const accounted = base;
    // Mutation during write 1: delete some, save extra.
    let sessionNow = base.filter(() => rnd() < 0.8);
    if (rnd() < 0.7) sessionNow = [...sessionNow, p("extra")];
    // Mutation during the failed write: delete some, save save2.
    let sessionAfter = sessionNow.filter(() => rnd() < 0.8);
    if (rnd() < 0.7) sessionAfter = [...sessionAfter, p("save2")];
    const { keptSession, unpersisted } =
      partialKept(next, accounted, sessionNow, sessionAfter);
    const keptIds = new Set(ids(keptSession));
    // No duplicates, every surviving session profile kept,
    // every failed-window delete gone, stored-only preserved.
    assert.equal(keptIds.size, keptSession.length);
    for (const x of sessionAfter) assert.ok(keptIds.has(x.id), x.id);
    for (const x of sessionNow)
      if (!sessionAfter.some((y) => y.id === x.id))
        assert.ok(!keptIds.has(x.id), `resurrected ${x.id}`);
    if (storedOnly.length) assert.ok(keptIds.has("storedOnly"));
    // Unpersisted = exactly kept ids storage does not hold.
    const nextIds = new Set(ids(next));
    assert.deepEqual(new Set(unpersisted),
      new Set(keptSession.filter((x) => !nextIds.has(x.id)).map((x) => x.id)));
  }
});
await test("m-a29 wiring: failure branch recomputes against current session", () => {
  const branch = weight.slice(
    weight.indexOf("Loop30-2 m-a29: a save/delete landing during THIS"));
  assert.match(branch, /const sessionAfterFailure = profilesRef\.current;/);
  assert.match(branch, /deletedDuringFailedWrite/);
  assert.match(branch, /extraAfterFailure/);
  assert.match(branch, /profilesRef\.current = keptSession;/);
  assert.doesNotMatch(branch.slice(0, 4000),
    /profilesRef\.current = reconciled;/);
  assert.match(branch,
    /unpersistedProfileIdsRef\.current = new Set\(keptSession/);
  assert.match(branch, /keptAfterFailure/);
  // Racing save's label removed when storage does not hold it.
  assert.match(branch,
    /if \(activeProfileIdRef\.current &&\s+!nextIds\.has\(activeProfileIdRef\.current\)\)\s+AsyncStorage\.removeItem\("picu_active_profile"\);/);
  assert.match(branch, /return "partial";/);
});

// ── m-b29 mutex / reload failure ────────────────────────────
await test("m-b29 model: armed retry re-runs reload semantics, no resurrection", () => {
  // Import stored [imp1, imp2]; session still pre-import
  // [old1, old2] plus a session-only save (excluded from
  // startIds) and a save during the divergence; old1
  // deleted during divergence (tombstoned).
  const stored = [p("imp1"), p("imp2")];
  const startIds = new Set(["old1", "old2"]);
  const session = [p("old2"), p("sessionOnly"), p("new1")];
  const tombstoned = new Set(["old1"]);
  const racing = session.filter(
    (x) => !startIds.has(x.id) && !tombstoned.has(x.id));
  const next = PC.mergeProfileRoster(
    stored.filter((x) => !tombstoned.has(x.id)), racing, 200);
  assert.deepEqual(ids(next).sort(),
    ["imp1", "imp2", "new1", "sessionOnly"]);
  // The generic whole-session merge would resurrect old2.
  const generic = PC.mergeProfileRoster(stored, session, 200);
  assert.ok(ids(generic).includes("old2"));
});
await test("m-b29 wiring: mutex held until reload settles, truthful failure", () => {
  // No fire-and-forget reload left in BackupTool.
  assert.equal((tool.match(/await reloadProfiles\(\)/g) ?? []).length, 2);
  assert.doesNotMatch(tool, /^\s+reloadProfiles\(\);/m);
  // Each await precedes its finally release.
  // Loop31-2 m-b30: reload resolves the landed-count outcome.
  for (const marker of ["const reload = await reloadProfiles();"]) {
    let idx = tool.indexOf(marker);
    assert.ok(idx >= 0);
    while (idx >= 0) {
      const release = tool.indexOf("releaseReplace?.();", idx);
      assert.ok(release > idx, "release after reload settles");
      idx = tool.indexOf(marker, idx + 1);
    }
  }
  assert.match(tool, /could not be read back yet, so the Patients list may still show the previous profiles/);
  assert.match(weight, /reloadProfiles: \(\) => Promise<ProfileReloadOutcome>;/);
  assert.match(weight, /const performProfileReload = useCallback\(async \(/);
  // One automatic re-read, then arm pending + read-failed.
  assert.match(weight, /for \(let attempt = 0; attempt < 2 && !readLanded; attempt\+\+\)/);
  assert.match(weight, /pendingReloadStartIdsRef\.current = startIds;/);
  assert.match(weight, /profilesReadFailedRef\.current = true;/);
  // Identity + stored label cleared on failure, divergence warned.
  const perform = weight.slice(weight.indexOf("const performProfileReload"));
  const failIdx = perform.indexOf("if (!readLanded)");
  const failBranch = perform.slice(failIdx, failIdx + 2600);
  assert.match(failBranch, /AsyncStorage\.removeItem\("picu_active_profile"\);/);
  assert.match(failBranch, /setIdentity\(null\);/);
  assert.match(failBranch, /refreshProfileStorageWarning\(\);/);
  assert.match(failBranch, /return \{ landed: false, profileCount: null,/);
  assert.match(weight,
    /Profiles were replaced in storage by a backup import\/restore but could not be read back yet/);
  // Stale pre-import preservation suppressed while armed.
  assert.match(weight, /setProfileStorageDamaged\(pres\.corrupt && !pendingReload\);/);
  assert.match(weight, /setInvalidProfileRecordCount\(pendingReload \? 0 : invalid\);/);
  // Pending cleared only when a reload lands.
  assert.match(perform, /pendingReloadStartIdsRef\.current = null;/);
});
await test("m-b29 wiring: retry/recovery/patient paths respect armed reload", () => {
  // Retry re-runs reload with the snapshot, before generic merge.
  const retry = weight.slice(weight.indexOf("const retryProfilesRead"));
  const pendingIdx = retry.indexOf("if (pendingStartIds)");
  const genericIdx = retry.indexOf("const merged = mergeProfileRoster(");
  assert.ok(pendingIdx >= 0 && genericIdx > pendingIdx);
  assert.match(retry, /performProfileReload\(\s+pendingStartIds, gen, true\)/);
  // No retry-merge while a replace is in flight.
  // Loop31-2 m-d30: it waits the replace out instead of
  // settling instantly to "failed" (stale drawer message).
  assert.match(retry, /if \(profileDataReplaceInFlightRef\.current\) \{\s+let waitPromise!/);
  // Recovery refused while armed, truthfully.
  assert.match(weight,
    /if \(pendingReloadStartIdsRef\.current\) \{\s+refreshProfileStorageWarning\(\{ kind: "other", text:\s+"⚠ Damaged profile data was NOT removed:/);
  // Patient retry / initial load do not land roster over reload.
  // Loop31-2 m-a30: owned-at-start guard joins the gen check.
  assert.match(weight, /!rosterOwnedAtStart &&[\s\S]{0,300}reloadGenRef\.current === reloadGenAtStart/);
  assert.match(weight, /const rosterOwnedByReload =/);
  assert.match(weight, /reloadGenRef\.current !== reloadGenAtLoad/);
});
await test("m-b29 wiring: save/delete during replace deferred, not dropped", () => {
  assert.match(weight,
    /if \(profileDataReplaceInFlightRef\.current\) \{\s+rosterPersistDeferredRef\.current = true;\s+return;\s+\}/);
  // Release flushes, but never over an armed reload/unread roster.
  // Loop31-2 m-d30: settle waiters drain on that path too.
  assert.match(weight, /if \(pendingReloadStartIdsRef\.current \|\|\s+profilesReadFailedRef\.current \|\|\s+!profilesLoadedRef\.current\) \{ drainWaiters\(\); return; \}/);
  // Save during replace is pending + unpersisted, never "saved".
  assert.match(weight,
    /!profilesLoadedRef\.current \|\| profilesReadFailedRef\.current \|\|\s+profileDataReplaceInFlightRef\.current\s+\? "pending" as const/);
  // Delete during replace tombstones.
  assert.match(weight,
    /reloadInFlightRef\.current > 0 \|\| profilesReadFailedRef\.current \|\|\s+profileDataReplaceInFlightRef\.current/);
  // Reload snapshot excludes unpersisted session-only saves.
  assert.match(weight,
    /\.filter\(\(x\) => !unpersistedProfileIdsRef\.current\.has\(x\.id\)\)/);
});

// ── m-c29 stale mirror / retrying message ───────────────────
await test("m-c29 wiring: stored-blank clears read-failed before noting", () => {
  const patientRetry = weight.slice(
    weight.indexOf("const retryPatientRead"),
    weight.indexOf("const persist = useCallback"));
  // Both roster-landing branches: ref cleared before note.
  const landings = patientRetry.split("noteRosterPreservation(pres);");
  assert.equal(landings.length, 3, "two landing sites");
  for (const before of landings.slice(0, 2)) {
    const clearIdx = before.lastIndexOf(
      "profilesReadFailedRef.current = false;");
    assert.ok(clearIdx >= 0, "read-failed cleared before note");
    // No note before the clear within the same branch tail.
    assert.ok(!before.slice(clearIdx).includes("noteRosterPreservation"));
  }
  assert.match(patientRetry, /Loop30-2 m-c29: clear read-failed BEFORE noting/);
});
await test("m-c29 wiring: retry outcome settles the Retrying message", () => {
  assert.match(weight,
    /retryProfileStorage: \(\) => Promise<"landed" \| "failed">;/);
  // In-flight retry is joined, not no-oped.
  assert.match(weight,
    /if \(profilesRetryPromiseRef\.current\)\s+return profilesRetryPromiseRef\.current;/);
  assert.match(weight, /return "failed";/);
  assert.match(weight, /return "landed";/);
  // Drawer settles from outcome, only over its own message.
  assert.match(drawer, /void retryProfileStorage\(\)\.then\(\(outcome\) => \{/);
  assert.match(drawer, /cur\.kind !== "retry" \? cur/);
  assert.match(drawer,
    /Stored profiles still could not be read — see the warning above/);
  assert.match(drawer, /setProfileSaveMessage\("Retrying stored profiles…", "retry"\);/);
});

// ── Census ──────────────────────────────────────────────────
await test("census: profile/active-id writes and mutex claim sites", () => {
  const profileWrites = weight.match(
    /AsyncStorage\.setItem\("picu_profiles_v1"/g) ?? [];
  // 11 previous + deferred-persist flush on mutex release.
  assert.equal(profileWrites.length, 12, profileWrites.join(" | "));
  assert.equal((tool.match(/setItem\(\s*PROFILES_KEY/g) ?? []).length, 2);
  const activeWrites = weight.match(
    /AsyncStorage\.setItem\("picu_active_profile", [^)]+\)/g) ?? [];
  assert.equal(activeWrites.length, 4, activeWrites.join(" | "));
  const activeRemoves = weight.match(
    /AsyncStorage\.removeItem\("picu_active_profile"\)/g) ?? [];
  // 5 previous + reload-failure clear + partial racing label.
  // Loop33 M-a32: + deferred-disposition apply + immediate clear.
  assert.equal(activeRemoves.length, 9);
  assert.equal((tool.match(/beginProfileDataReplace\(\)/g) ?? []).length, 2);
  assert.match(weight, /const releaseReplace = beginProfileDataReplace\(\);/);
  // No other picu_profiles_v1 access in app code.
  for (const f of ["components/AppDrawer.tsx"]) {
    assert.doesNotMatch(src(f), /picu_profiles_v1/);
  }
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
