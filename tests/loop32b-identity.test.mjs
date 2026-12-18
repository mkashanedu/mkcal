/**
 * Re-audit loop 31-2 regression tests — FIX LOOP 32B
 * (identity/profiles). m-a31: the initial roster load
 * landing while a whole-roster replace still held the
 * mutex was blocked from landing; if that replace then
 * aborted without writing profiles or landing a reload,
 * nothing re-triggered the load — profilesLoaded and
 * profilesReadFailed both stayed false, so the Patients
 * list was silently empty, no warning/retry button stood,
 * and a later save reported "pending" forever until
 * relaunch. Fix: a blocked landing marks the roster
 * read-failed (warning + retry button, truthful pending)
 * and registers a settle waiter; mutex release (after the
 * deferred flush) or a mutex-less reload settling drains
 * it, and it re-runs the retry-merge only if the replace
 * wrote nothing (a landed reload/recovery clears
 * read-failed and an armed reload retry owns the roster —
 * both make the waiter stand down).
 * Exact models vs compiled lib + source census.
 * Run: TMPDIR=~/workspace/.tmp-fix32-b node tests/loop32b-identity.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop32b-"));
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

// ── Model mirroring the fixed wiring ────────────────────────
// State: loaded / readFailed / pendingArmed / mutex /
// reloadInFlight / session roster / stored roster /
// tombstones / load waiters. deferBlockedInitialRoster,
// mutex-release drain, generic retry-merge and armed
// reload semantics mirror WeightContext.
const makeWorld = (stored, session) => {
  const w = {
    stored: [...stored], session: [...session],
    loaded: false, readFailed: false, pendingArmed: null,
    mutex: false, reloadInFlight: 0,
    tombstones: new Map(), loadWaiters: [], writes: [],
  };
  w.genericRetry = () => {
    if (!w.readFailed) return "landed";
    if (w.mutex) return "waits"; // m-d30 waiter, not modelled
    if (w.pendingArmed) { // armed reload semantics
      const startIds = w.pendingArmed;
      const tomb = new Set([...w.tombstones]
        .filter(([, e]) => e === null || e === w.epoch)
        .map(([id]) => id));
      const kept = w.stored.filter((x) => !tomb.has(x.id));
      const racing = w.session.filter(
        (x) => !startIds.has(x.id) && !tomb.has(x.id));
      w.session = PC.mergeProfileRoster(kept, racing, 200);
      w.tombstones.clear();
      w.pendingArmed = null;
      w.loaded = true; w.readFailed = false;
      return "landed";
    }
    const tomb = new Set(w.tombstones.keys());
    const kept = w.stored.filter((x) => !tomb.has(x.id));
    w.tombstones.clear();
    w.session = PC.mergeProfileRoster(kept, w.session, 200);
    w.loaded = true; w.readFailed = false;
    w.writes.push(ids(w.session));
    return "landed";
  };
  w.deferBlocked = () => {
    if (!w.loaded && !w.readFailed) {
      w.loaded = true; w.readFailed = true; // warning + button
    }
    if (!w.readFailed || w.pendingArmed) return;
    if (w.mutex || w.reloadInFlight > 0)
      w.loadWaiters.push(() => {
        if (w.readFailed && !w.pendingArmed) w.genericRetry();
      });
  };
  w.releaseMutex = () => {
    w.mutex = false;
    const waiters = w.loadWaiters; w.loadWaiters = [];
    waiters.forEach((f) => f());
  };
  w.epoch = 1;
  return w;
};
const silentlyUnloaded = (w) => !w.loaded && !w.readFailed;

// ── m-a31 main shape: abort after blocked landing ───────────
await test("m-a31 model: aborting replace, waiter re-runs retry-merge", () => {
  const w = makeWorld([p("a"), p("b")], []);
  w.mutex = true; // import confirm / recovery in flight
  w.deferBlocked(); // initial load lands, roster blocked
  // No longer silent: warning + retry button stand, a save
  // in this window is truthfully pending and deferred.
  assert.equal(silentlyUnloaded(w), false);
  assert.equal(w.readFailed, true);
  assert.equal(w.loadWaiters.length, 1);
  w.session = [p("racing")]; // save during the replace
  w.tombstones.set("b", 1); // delete directed under it
  w.session = w.session.filter((x) => x.id !== "b");
  // Replace aborts (fingerprint/token/snapshot refusal,
  // changed-in-queue, recovery read/first-write failure):
  // nothing written, no reload landed, mutex released.
  w.releaseMutex();
  // Waiter retry-merge landed the stored roster, kept the
  // racing save, honoured the directed delete, and the
  // merged roster is what gets written back.
  assert.deepEqual(ids(w.session), ["a", "racing"]);
  assert.equal(w.loaded, true);
  assert.equal(w.readFailed, false);
  assert.deepEqual(w.writes, [["a", "racing"]]);
  assert.equal(w.loadWaiters.length, 0);
});
await test("m-a31 model: landed replace, waiter stands down", () => {
  const w = makeWorld([p("old1"), p("old2")], []);
  w.mutex = true;
  w.deferBlocked();
  // Import writes + reload lands: session = imported
  // roster, read-failed cleared by the reload itself.
  w.stored = [p("imp1"), p("imp2")];
  w.session = [p("imp1"), p("imp2")];
  w.loaded = true; w.readFailed = false;
  w.releaseMutex();
  // No generic whole-session merge ran over the import.
  assert.deepEqual(ids(w.session), ["imp1", "imp2"]);
  assert.deepEqual(w.writes, []);
  assert.equal(silentlyUnloaded(w), false);
});
await test("m-a31 model: armed reload owns it, waiter stands down", () => {
  const w = makeWorld([p("old1")], []);
  w.mutex = true;
  w.deferBlocked();
  w.session = [p("racing")]; // save during confirm
  // Import written, read-back failed: armed start-ids +
  // read-failed divergence warning own the roster.
  w.stored = [p("imp1"), p("imp2")];
  w.pendingArmed = new Set(["old1"]);
  w.loaded = true; w.readFailed = true;
  w.releaseMutex();
  // Waiter did NOT generic-merge the pre-import session
  // over the import; the armed warning/button stand.
  assert.deepEqual(ids(w.session), ["racing"]);
  assert.equal(w.readFailed, true);
  assert.ok(w.pendingArmed);
  assert.deepEqual(w.writes, []);
  // The armed retry (button) then lands import + racing.
  assert.equal(w.genericRetry(), "landed");
  assert.deepEqual(ids(w.session), ["imp1", "imp2", "racing"]);
  assert.equal(w.readFailed, false);
});
await test("m-a31 model: owner already gone, read-failed recoverable", () => {
  // Recovery first-write failure after its generation
  // bump, mutex already released when the load lands:
  // blocked by generation alone, nothing in flight to
  // wait on. Marking alone must leave it recoverable —
  // warning + retry button, never silently unloaded.
  const w = makeWorld([p("a"), p("b")], []);
  w.deferBlocked();
  assert.equal(w.loadWaiters.length, 0);
  assert.equal(w.loaded, true);
  assert.equal(w.readFailed, true);
  assert.equal(silentlyUnloaded(w), false);
  // Button / persist-triggered retry lands the roster.
  assert.equal(w.genericRetry(), "landed");
  assert.deepEqual(ids(w.session), ["a", "b"]);
  assert.equal(w.readFailed, false);
});
await test("m-a31 sweep: no outcome leaves the roster silently unloaded", () => {
  let seed = 32;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const outcomes = ["abort", "landed", "armed", "recovery-ok", "gone"];
  for (let iter = 0; iter < 2000; iter++) {
    const outcome = outcomes[Math.floor(rnd() * outcomes.length)];
    const racingSave = rnd() < 0.5;
    const w = makeWorld([p("a"), p("b")], []);
    if (outcome !== "gone") w.mutex = true;
    w.deferBlocked();
    if (racingSave) w.session = [p("racing")];
    if (outcome === "landed" || outcome === "recovery-ok") {
      w.stored = [p("imp1")];
      w.session = PC.mergeProfileRoster(
        [p("imp1")], racingSave ? [p("racing")] : [], 200);
      w.loaded = true; w.readFailed = false;
    } else if (outcome === "armed") {
      w.stored = [p("imp1")];
      w.pendingArmed = new Set(["a", "b"]);
      w.loaded = true; w.readFailed = true;
    }
    if (w.mutex) w.releaseMutex();
    // Invariant after settle: never silently unloaded, and
    // either the roster landed or a warning state stands.
    assert.equal(silentlyUnloaded(w), false, outcome);
    if (outcome === "abort" || outcome === "gone") {
      if (outcome === "abort") {
        assert.deepEqual(ids(w.session),
          racingSave ? ["a", "b", "racing"] : ["a", "b"]);
        assert.equal(w.readFailed, false);
      } else {
        assert.equal(w.readFailed, true); // button stands
      }
    }
    if (outcome === "landed" || outcome === "recovery-ok") {
      assert.deepEqual(ids(w.session),
        racingSave ? ["imp1", "racing"] : ["imp1"]);
      assert.equal(w.readFailed, false);
    }
    if (outcome === "armed") {
      assert.equal(w.readFailed, true);
      assert.ok(w.pendingArmed);
      // Pre-import stored ids never resurrected by waiter.
      assert.ok(!ids(w.session).includes("a"));
    }
  }
});

// ── Wiring census ───────────────────────────────────────────
await test("m-a31 wiring: both blocked branches defer, marking + waiter", () => {
  const loadStart = weight.indexOf("const rosterOwnedAtLoad");
  const load = weight.slice(loadStart,
    weight.indexOf('AsyncStorage.getItem("picu_favorites")', loadStart));
  // Helper defined once, called from BOTH blocked branches
  // (mutation early-return and normal roster-skip).
  // Loop33 M-a32: each call also carries its label kind.
  assert.equal((load.match(/const deferBlockedInitialRoster = \(/g) ?? []).length, 1);
  assert.equal((load.match(/deferBlockedInitialRoster\("clear-unless-session"\);/g) ?? []).length, 1);
  assert.equal((load.match(/deferBlockedInitialRoster\("restore-or-clear"\);/g) ?? []).length, 1);
  assert.match(load, /deferActiveLabelDisposition\(kind, activeVal,\s+disposalGenAtLoad\);/); // loop34 M-a33 capture gen
  // Marking only when nobody landed/armed yet.
  assert.match(load, /if \(!profilesLoadedRef\.current &&\s+!profilesReadFailedRef\.current\) \{\s+profilesLoadedRef\.current = true;\s+profilesReadFailedRef\.current = true;\s+refreshProfileStorageWarning\(\);/);
  // No waiter when read-failed already cleared or an armed
  // reload owns the roster.
  assert.match(load, /if \(!profilesReadFailedRef\.current \|\|\s+pendingReloadStartIdsRef\.current !== null\) return;/);
  // Waiter only while a mutex/reload is actually in flight,
  // and it re-checks read-failed + armed at drain time.
  assert.match(load, /if \(profileDataReplaceInFlightRef\.current \|\|\s+reloadInFlightRef\.current > 0\)\s+rosterLoadSettleWaitersRef\.current\.push\(\(\) => \{\s+if \(profilesReadFailedRef\.current &&\s+pendingReloadStartIdsRef\.current === null\)\s+void retryProfilesRead\(\);/);
  // The blocked shapes themselves are unchanged.
  assert.match(load, /\(rosterOwnedAtLoad && profilesLoadedRef\.current\)/);
  assert.match(load, /if \(!rosterOwnedByReload\) \{/);
});
await test("m-a31 wiring: drain on release-after-flush and reload settle", () => {
  assert.match(weight, /const rosterLoadSettleWaitersRef = useRef<Array<\(\) => void>>\(\[\]\);/);
  const begin = weight.slice(
    weight.indexOf("const beginProfileDataReplace"),
    weight.indexOf("// Local unit preference"));
  // Load waiters drain inside the same drainWaiters the
  // deferred flush settles into — never ahead of the flush.
  assert.match(begin, /const loadWaiters = rosterLoadSettleWaitersRef\.current;\s+rosterLoadSettleWaitersRef\.current = \[\];\s+loadWaiters\.forEach\(\(w\) => w\(\)\);/);
  assert.match(begin, /\.catch\(noteRosterWriteFailure\)\s+\.then\(drainWaiters\);/);
  // Mutex-less reload settle drains load waiters only when
  // the last reload finished and no mutex is held (the
  // BackupTool reloads drain via mutex release instead).
  const perform = weight.slice(
    weight.indexOf("const performProfileReload"),
    weight.indexOf("// Retry the failed roster read"));
  assert.match(perform, /reloadInFlightRef\.current -= 1;\s+(\/\/[^\n]*\n\s+)*if \(reloadInFlightRef\.current === 0 &&\s+!profileDataReplaceInFlightRef\.current\) \{/);
  assert.match(perform, /const loadWaiters = rosterLoadSettleWaitersRef\.current;/);
  // Initial-load catch already marks + retries, and that
  // retry waits out a held mutex (m-d30) — same ring.
  const loadCatch = weight.slice(weight.indexOf("}).catch(() => {"));
  assert.match(loadCatch, /profilesReadFailedRef\.current = true; \/\/ M2c: roster unread/);
  assert.match(loadCatch, /refreshProfileStorageWarning\(\);\s+retryProfilesRead\(\);/);
  // The read-failed mark surfaces warning + retry button.
  assert.match(drawer, /profileStorageReadFailed \? \(/);
  assert.match(drawer, /Retry reading stored profiles/);
});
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
  // Every profilesLoadedRef set site is landed or paired
  // with read-failed — no silent-unloaded landing remains:
  // the m-a31 mark is the only new set site.
  assert.equal((weight.match(/profilesLoadedRef\.current = true;/g) ?? []).length, 11);
  for (const f of ["components/AppDrawer.tsx"]) {
    assert.doesNotMatch(src(f), /picu_profiles_v1/);
  }
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
