/**
 * Re-audit loop 30-2 regression tests — FIX LOOP 31B
 * (identity/profiles). m-a30: patient-retry starting during
 * an in-flight import reload merged the pre-import session
 * roster over the imported stored roster and wrote the
 * union back. m-b30: save/delete during confirm (deferred
 * persist) silently changed the restored count the success
 * message stated. m-c30: a delete tombstone from an
 * aborted/failed replace rode into the next import and
 * deleted a same-id restored profile. m-d30: retry tapped
 * during a replace settled instantly to a stale
 * "still could not be read" message.
 * Exact models vs compiled lib + source census for the
 * async wiring.
 * Run: TMPDIR=~/workspace/.tmp-fix31-b node tests/loop31b-identity.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop31b-"));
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
const ids = (list) => list.map((x) => x.id).sort();

// ── Shared models mirroring the fixed wiring ────────────────
// m-c30: tombstone map id -> replace epoch | null.
const reloadTombstones = (map, epoch) => new Set(
  [...map].filter(([, e]) => e === null || e === epoch)
    .map(([id]) => id));
// performProfileReload landed outcome (m-b30/m-c30).
const reloadOutcome = (stored, session, startIds, map, epoch) => {
  const tombstoned = reloadTombstones(map, epoch);
  const racingDeleted =
    stored.filter((x) => tombstoned.has(x.id)).length;
  const keptStored = stored.filter((x) => !tombstoned.has(x.id));
  const racing = session.filter(
    (x) => !startIds.has(x.id) && !tombstoned.has(x.id));
  const next = PC.mergeProfileRoster(keptStored, racing, 200);
  const storedIds = new Set(keptStored.map((x) => x.id));
  return {
    next, profileCount: next.length, racingDeleted,
    racingSaved: racing.filter((x) => !storedIds.has(x.id) &&
      next.some((y) => y.id === x.id)).length,
  };
};

// ── m-a30 patient-retry during in-flight reload ─────────────
await test("m-a30 model: owned-at-start blocks the union write", () => {
  // Import stored [imp1, imp2]; session still pre-import
  // [old1, old2]; patient+roster reads had failed, a partial
  // edit triggers the patient retry DURING the reload.
  const stored = [p("imp1"), p("imp2")];
  const session = [p("old1"), p("old2")];
  // Old guard (gen captured after the bump, nothing armed):
  // whole-session merge written back = union resurrection.
  const union = PC.mergeProfileRoster(stored, session, 200);
  assert.deepEqual(ids(union), ["imp1", "imp2", "old1", "old2"]);
  // Fixed: rosterOwnedAtStart (reload in flight / mutex
  // held / armed) blocks roster+label landing; the reload
  // lands session = imported roster, storage untouched.
  const ownedAtStart = (reloadInFlight, mutex, armed) =>
    reloadInFlight > 0 || mutex || armed;
  assert.equal(ownedAtStart(1, true, false), true);
  assert.equal(ownedAtStart(0, true, false), true);
  assert.equal(ownedAtStart(0, false, true), true);
  assert.equal(ownedAtStart(0, false, false), false);
  const startIds = new Set(["old1", "old2"]);
  const landed = reloadOutcome(stored, session, startIds, new Map(), 1);
  assert.deepEqual(ids(landed.next), ["imp1", "imp2"]);
});
await test("m-a30 wiring: owned-at-start + landing-time guards", () => {
  const retry = weight.slice(
    weight.indexOf("const retryPatientRead"),
    weight.indexOf("const persist = useCallback"));
  assert.match(retry, /const rosterOwnedAtStart = reloadInFlightRef\.current > 0 \|\|\s+profileDataReplaceInFlightRef\.current \|\|\s+pendingReloadStartIdsRef\.current !== null;/);
  // Stored-blank roster landing + label landing both gated
  // at start AND at landing time.
  assert.equal((retry.match(/!rosterOwnedAtStart &&/g) ?? []).length, 2);
  assert.equal((retry.match(/reloadInFlightRef\.current === 0 &&/g) ?? []).length, 2);
  assert.match(retry, /const rosterOwnedByReload = rosterOwnedAtStart \|\|/);
  // Initial load same ring.
  assert.match(weight, /const rosterOwnedAtLoad = reloadInFlightRef\.current > 0 \|\|/);
  assert.match(weight, /\(rosterOwnedAtLoad && profilesLoadedRef\.current\)/);
  // Tombstoned directed deletes stay deleted through the
  // patient-retry merges (same ring as m-c30).
  assert.equal((retry.match(/storedProfs\.filter\(\(x\) => !tombstoned\.has\(x\.id\)\)/g) ?? []).length, 2);
});

// ── m-b30 landed count vs staged count ──────────────────────
await test("m-b30 model: racing save/delete change the landed count", () => {
  const backup = [p("imp1"), p("imp2"), p("imp3")];
  const startIds = new Set(["old1", "imp2"]);
  // Save during confirm: kept on top of the backup.
  const saved = reloadOutcome(
    backup, [p("old1"), p("imp2"), p("new1")], startIds, new Map(), 1);
  assert.equal(saved.profileCount, 4);
  assert.equal(saved.racingSaved, 1);
  assert.equal(saved.racingDeleted, 0);
  // Delete during confirm of a same-id profile: filtered
  // out of the imported roster.
  const deleted = reloadOutcome(
    backup, [p("old1")], startIds, new Map([["imp2", 1]]), 1);
  assert.equal(deleted.profileCount, 2);
  assert.equal(deleted.racingSaved, 0);
  assert.equal(deleted.racingDeleted, 1);
  // Both racing: total is backup ± delta, delta named.
  const both = reloadOutcome(
    backup, [p("old1"), p("new1")], startIds,
    new Map([["imp2", 1]]), 1);
  assert.equal(both.profileCount, 3);
  assert.equal(both.racingSaved, 1);
  assert.equal(both.racingDeleted, 1);
  // Calm confirm: landed count is exactly the backup count.
  const calm = reloadOutcome(
    backup, [p("old1"), p("imp2")], startIds, new Map(), 1);
  assert.equal(calm.profileCount, 3);
  assert.equal(calm.racingSaved + calm.racingDeleted, 0);
});
await test("m-b30 wiring: outcome carries landed count, messages state it", () => {
  assert.match(weight, /export interface ProfileReloadOutcome \{/);
  assert.match(weight, /reloadProfiles: \(\) => Promise<ProfileReloadOutcome>;/);
  assert.match(weight, /profileCount: next\.length,/);
  // Read-failed / superseded: count unknown, never staged.
  assert.equal((weight.match(/profileCount: null,/g) ?? []).length, 2);
  assert.equal((tool.match(/const reload = await reloadProfiles\(\);/g) ?? []).length, 2);
  assert.doesNotMatch(tool, /reloadLanded/);
  // Import success states the landed total + racing note;
  // the staged count is only "the backup contained".
  assert.match(tool, /the Patients list now has \$\{reload\.profileCount\} patient profiles/);
  assert.doesNotMatch(tool, /\$\{pending\.profiles\.length\} patient profiles and \$\{pending\.labHistory\.length\} lab records are back/);
  // Undo/Redo states landed count + racing note on top of
  // the pre-confirm kept-additions/deletions note.
  assert.match(tool, /The Patients list now has \$\{reload\.profileCount\} patient profiles\./);
  assert.equal((tool.match(/const racingNote =/g) ?? []).length, 2);
  assert.match(tool, /saved on this device were kept alongside the backup/);
  assert.match(tool, /deleted on this device stayed deleted/);
});

// ── m-c30 tombstone lifetime ────────────────────────────────
await test("m-c30 model: aborted-replace tombstone cannot filter next import", () => {
  // Delete during replace epoch 1, import aborts, deferred
  // flush persists session without it. Next import (epoch
  // 2) restores a same-id profile: it must appear.
  const stale = new Map([["x", 1]]);
  const nextImport = reloadOutcome(
    [p("x"), p("imp1")], [p("old1")], new Set(["old1"]), stale, 2);
  assert.deepEqual(ids(nextImport.next), ["imp1", "x"]);
  assert.equal(nextImport.racingDeleted, 0);
  // Delete during THIS import (epoch 2) still filters it.
  const directed = reloadOutcome(
    [p("x"), p("imp1")], [p("old1")], new Set(["old1"]),
    new Map([["x", 2]]), 2);
  assert.deepEqual(ids(directed.next), ["imp1"]);
  assert.equal(directed.racingDeleted, 1);
  // Unscoped delete (while unread/armed) still filters.
  const unscoped = reloadOutcome(
    [p("x"), p("imp1")], [p("old1")], new Set(["old1"]),
    new Map([["x", null]]), 2);
  assert.deepEqual(ids(unscoped.next), ["imp1"]);
  // Recovery / generic retry-merge honour every tombstone:
  // stored∪session never resurrects the directed delete.
  const all = new Set(stale.keys());
  const merged = PC.mergeProfileRoster(
    [p("x"), p("imp1")].filter((x) => !all.has(x.id)),
    [p("old1")], 200);
  assert.deepEqual(ids(merged), ["imp1", "old1"]);
});
await test("m-c30 sweep: epoch scoping exact under any tombstone mix", () => {
  let seed = 31;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let iter = 0; iter < 2000; iter++) {
    const epoch = 1 + Math.floor(rnd() * 5);
    const map = new Map();
    for (const id of ["a", "b", "c", "d"]) {
      if (rnd() < 0.5) continue;
      map.set(id, rnd() < 0.3 ? null
        : epoch + Math.floor(rnd() * 3) - 1);
    }
    const stored = ["a", "b", "c", "d", "imp"].map(p);
    const out = reloadOutcome(
      stored, [p("old")], new Set(["old"]), map, epoch);
    const expected = stored.filter((x) => {
      const e = map.get(x.id);
      return e === undefined || (e !== null && e !== epoch);
    });
    assert.deepEqual(ids(out.next), ids(expected));
    assert.equal(out.profileCount, expected.length);
    assert.equal(out.racingDeleted, stored.length - expected.length);
  }
});
await test("m-c30 wiring: epoch-scoped set, flush clears, recovery honours all", () => {
  assert.match(weight, /useRef<Map<string, number \| null>>\(new Map\(\)\)/);
  assert.match(weight, /profileReplaceEpochRef\.current \+= 1;/);
  assert.match(weight, /deletedDuringReloadRef\.current\.set\(id,\s+profileDataReplaceInFlightRef\.current\s+\? profileReplaceEpochRef\.current : null\);/);
  // Reload filters null/current-epoch only, then drops all.
  assert.match(weight, /\.filter\(\(\[, epoch\]\) => epoch === null \|\|\s+epoch === profileReplaceEpochRef\.current\)/);
  // Deferred flush success drops the tombstones it persisted.
  assert.match(weight, /const tombstonesAtRelease =\s+\[\.\.\.deletedDuringReloadRef\.current\.keys\(\)\];/);
  assert.match(weight, /tombstonesAtRelease\.forEach\(\(id\) =>\s+deletedDuringReloadRef\.current\.delete\(id\)\);/);
  // No unscoped Set tombstone store left.
  assert.doesNotMatch(weight, /deletedDuringReloadRef\.current = new Set\(\)/);
  assert.doesNotMatch(weight, /deletedDuringReloadRef\.current\.add\(id\)/);
  // Recovery merge + kept records honour every tombstone.
  const recovery = weight.slice(
    weight.indexOf("const removeDamagedProfileRecordsLocked"));
  assert.match(recovery, /const tombstoned =\s+new Set\(deletedDuringReloadRef\.current\.keys\(\)\);/);
  assert.match(recovery, /return rec !== null && !tombstoned\.has\(rec\.id\);/);
});

// ── m-d30 retry during replace ──────────────────────────────
await test("m-d30 model: retry waits out the replace, settles truthfully", async () => {
  // Mirror the waiter: retry during replace resolves only
  // after release, from the post-replace state; the drawer
  // message stays kind "retry" until that outcome, so no
  // stale failure can stand beside the imported list.
  const makeWorld = (postReplaceReadFailed) => {
    let waiters = [];
    let message = { text: "Retrying stored profiles…", kind: "retry" };
    const retry = () => new Promise((resolve) => {
      waiters.push(() => resolve(
        postReplaceReadFailed ? "failed" : "landed"));
    });
    const outcome = retry().then((o) => {
      if (message.kind === "retry")
        message = o === "failed"
          ? { text: "still could not be read", kind: "other" }
          : { text: "", kind: "other" };
      return o;
    });
    return {
      outcome, getMessage: () => message,
      release: () => { const w = waiters; waiters = []; w.forEach((f) => f()); },
    };
  };
  // Replace reload lands: retry resolves landed, message clears.
  const ok = makeWorld(false);
  assert.equal(ok.getMessage().kind, "retry");
  ok.release();
  assert.equal(await ok.outcome, "landed");
  assert.equal(ok.getMessage().text, "");
  // Replace aborts, still unread: fresh retry fails again,
  // failure message stands beside the still-failed warning.
  const bad = makeWorld(true);
  bad.release();
  assert.equal(await bad.outcome, "failed");
  assert.equal(bad.getMessage().text, "still could not be read");
});
await test("m-d30 wiring: waiter, no instant failed, drain after flush", () => {
  const retry = weight.slice(
    weight.indexOf("const retryProfilesRead = useCallback"),
    weight.indexOf("retryProfilesReadRef.current = retryProfilesRead;"));
  // No instant failure while a replace is in flight.
  assert.doesNotMatch(retry,
    /if \(profileDataReplaceInFlightRef\.current\)\s+return Promise\.resolve\("failed" as const\);/);
  assert.match(retry, /replaceSettleWaitersRef\.current\.push\(\(\) => \{/);
  assert.match(retry, /resolve\(retryProfilesReadRef\.current\?\.\(\) \?\?/);
  // Same ring: replace claimed during the retry read.
  assert.equal((retry.match(/return await waitOutReplace\(ownPromise\);/g) ?? []).length, 2);
  // Join ref cleared before the fresh retry (no self-join).
  assert.match(retry, /if \(profilesRetryPromiseRef\.current === waitPromise\)\s+profilesRetryPromiseRef\.current = null;/);
  assert.match(weight, /retryProfilesReadRef\.current = retryProfilesRead;/);
  // Release drains waiters, after the deferred flush settles.
  const begin = weight.slice(
    weight.indexOf("const beginProfileDataReplace"),
    weight.indexOf("// Local unit preference"));
  assert.match(begin, /const drainWaiters = \(\) => \{/);
  assert.match(begin, /\.catch\(noteRosterWriteFailure\)\s+\.then\(drainWaiters\);/);
  assert.equal((begin.match(/drainWaiters\(\);/g) ?? []).length, 3);
  // Drawer still settles only its own "retry" message.
  assert.match(drawer, /cur\.kind !== "retry" \? cur/);
});

// ── Census ──────────────────────────────────────────────────
await test("census: profile/active-id writes and mutex claim sites", () => {
  const profileWrites = weight.match(
    /AsyncStorage\.setItem\("picu_profiles_v1"/g) ?? [];
  assert.equal(profileWrites.length, 12, profileWrites.join(" | "));
  assert.equal((tool.match(/setItem\(\s*PROFILES_KEY/g) ?? []).length, 2);
  const activeWrites = weight.match(
    /AsyncStorage\.setItem\("picu_active_profile", [^)]+\)/g) ?? [];
  assert.equal(activeWrites.length, 4, activeWrites.join(" | "));
  const activeRemoves = weight.match(
    /AsyncStorage\.removeItem\("picu_active_profile"\)/g) ?? [];
  // Loop33 M-a32: + deferred-disposition apply + immediate clear.
  assert.equal(activeRemoves.length, 9);
  assert.equal((tool.match(/beginProfileDataReplace\(\)/g) ?? []).length, 2);
  assert.match(weight, /const releaseReplace = beginProfileDataReplace\(\);/);
  // Both BackupTool releases still after the reload settles.
  let idx = tool.indexOf("const reload = await reloadProfiles();");
  assert.ok(idx >= 0);
  while (idx >= 0) {
    assert.ok(tool.indexOf("releaseReplace?.();", idx) > idx);
    idx = tool.indexOf("const reload = await reloadProfiles();", idx + 1);
  }
  for (const f of ["components/AppDrawer.tsx"]) {
    assert.doesNotMatch(src(f), /picu_profiles_v1/);
  }
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
