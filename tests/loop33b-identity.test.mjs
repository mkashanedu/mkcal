/**
 * Re-audit loop 32-2 regression tests — FIX LOOP 33B
 * (identity/profiles). M-a32 (Misleading): a blocked
 * initial landing recovered the roster (m-a31) but never
 * disposed of the active-profile label it skipped.
 * Typed-before-load: the stored id survived an aborting
 * replace / kept-roster recovery, so on relaunch a
 * same-numbers different child wore the old profile's
 * name. Normal branch: the session marker was lost until
 * relaunch and re-saving the shown patient duplicated
 * it. Fix: carry the skipped disposition (branch kind +
 * stored active id) with the deferral and apply it when
 * the roster next lands kept (generic retry-merge,
 * recovery, identical reload), re-validated against the
 * patient and any session-set label; a directed replace
 * that removes the label discards it; the clear kind
 * removes the stored id at once so a relaunch before the
 * retry lands cannot resurrect it. Same ring: the
 * patient-retry blocked shapes carry theirs too.
 * Exact models vs compiled lib + source census.
 * Run: TMPDIR=~/workspace/.tmp-fix33-b node tests/loop33b-identity.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop33b-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/patientContext.ts", "lib/plausibility.ts", "lib/syncBackup.ts", "lib/backup.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const PC = require(join(outDir, "patientContext.js"));
const SB = require(join(outDir, "syncBackup.js"));
const src = (p) => readFileSync(join(appDir, p), "utf8");
const weight = src("context/WeightContext.tsx");
const tool = src("components/features/BackupTool.tsx");
const results = [];
const test = async (name, fn) => {
  try { await fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
};
const p = (id, w = 10, a = 5) => ({ id, name: id, weightKg: w, ageYears: a });
const patientOf = (w, a) =>
  PC.applyAgeYears(PC.applyWeightKg(PC.blankPatient, w), a);
const ids = (list) => list.map((x) => x.id).sort();

// ── Model mirroring the fixed wiring ────────────────────────
// deferredActiveLabelRef / labelDisposalGenRef (loop34 M-a33),
// applyDeferredActiveLabel, deferActiveLabelDisposition,
// setIdentity restore-supersede, generic-retry / recovery /
// reload landings mirror WeightContext.
const makeWorld = (stored, session, patient) => {
  const w = {
    stored: [...stored], session: [...session], patient,
    storedLabel: null, sessionLabel: null,
    loaded: false, readFailed: false, armed: false,
    mutex: false, reloadInFlight: 0,
    pending: null, directedDisposed: false,
    unpersisted: new Set(), waiters: [],
  };
  w.flush = () => {
    if (w.sessionLabel && !w.readFailed &&
        !w.unpersisted.has(w.sessionLabel))
      w.storedLabel = w.sessionLabel;
  };
  w.applyDeferred = (roster) => {
    const pending = w.pending;
    if (!pending) return;
    w.pending = null;
    if (w.sessionLabel) {
      const prof = roster.find((x) => x.id === w.sessionLabel);
      if (prof && PC.profileMatchesPatient(prof, w.patient)) {
        w.flush();
        return;
      }
    } else if (pending.kind === "restore-or-clear") {
      const active = roster.find(
        (x) => x.id === SB.canonicalActiveProfileId(pending.storedActiveId),
      ) ?? null;
      if (active && PC.profileMatchesPatient(active, w.patient)) {
        w.sessionLabel = active.id;
        w.flush();
        return;
      }
    }
    w.sessionLabel = null;
    w.storedLabel = null;
  };
  w.defer = (kind, storedActiveId) => {
    if (w.armed || w.directedDisposed) return;
    w.pending = { kind, storedActiveId };
    if (kind === "clear-unless-session" && storedActiveId)
      w.storedLabel = null; // immediate: relaunch-safe
    if (w.loaded && !w.readFailed && !w.mutex &&
        w.reloadInFlight === 0) {
      w.applyDeferred(w.session);
      return;
    }
    if (w.mutex || w.reloadInFlight > 0)
      w.waiters.push(() => {
        if (w.armed) { w.pending = null; return; }
        if (w.readFailed) { w.genericRetry(); return; }
        w.applyDeferred(w.session);
      });
  };
  // Blocked initial landing: m-a31 marking + M-a32 carry.
  w.deferBlockedInitial = (kind, storedActiveId) => {
    if (!w.loaded && !w.readFailed) {
      w.loaded = true; w.readFailed = true;
    }
    w.defer(kind, storedActiveId);
    if (w.readFailed && !w.armed && (w.mutex || w.reloadInFlight > 0))
      w.waiters.push(() => {
        if (w.readFailed && !w.armed) w.genericRetry();
      });
  };
  w.setIdentity = (id) => {
    if (w.pending?.kind === "restore-or-clear") w.pending = null;
    w.sessionLabel = id;
    if (id && !w.readFailed && !w.unpersisted.has(id))
      w.storedLabel = id;
    else if (!id) w.storedLabel = null;
  };
  w.markPersisted = (roster) => {
    roster.forEach((x) => w.unpersisted.delete(x.id));
    w.flush();
  };
  w.genericRetry = () => {
    if (!w.readFailed || w.mutex) return "waits";
    w.session = PC.mergeProfileRoster(w.stored, w.session, 200);
    w.loaded = true; w.readFailed = false;
    w.applyDeferred(w.session);
    w.markPersisted(w.session);
    return "landed";
  };
  w.recoveryLanding = (roster, partial = false) => {
    w.session = [...roster];
    w.loaded = true; w.readFailed = false;
    w.applyDeferred(w.session);
    if (!partial) w.markPersisted(w.session);
  };
  w.reloadLanding = (roster, identical) => {
    w.session = [...roster];
    w.loaded = true; w.readFailed = false; w.armed = false;
    if (identical) { w.applyDeferred(w.session); return; }
    w.directedDisposed = true;
    w.pending = null;
    w.storedLabel = null;
    w.sessionLabel = null;
  };
  w.reloadArmed = () => {
    w.armed = true; w.loaded = true; w.readFailed = true;
    w.directedDisposed = true;
    w.pending = null;
    w.storedLabel = null;
    w.sessionLabel = null;
  };
  w.releaseMutex = () => {
    w.mutex = false;
    const waiters = w.waiters; w.waiters = [];
    waiters.forEach((f) => f());
  };
  return w;
};

// ── M-a32 main shape: typed-before-load, replace aborts ─────
await test("M-a32 model: typed same-numbers, abort clears label", () => {
  const old = p("old");
  // Typed patient has EXACTLY the old profile's numbers —
  // a different child. Relaunch would honour the stored id.
  const w = makeWorld([old], [], patientOf(10, 5));
  assert.equal(PC.profileMatchesPatient(old, w.patient), true);
  w.storedLabel = "old";
  w.mutex = true; // replace in flight at initial landing
  w.deferBlockedInitial("clear-unless-session", "old");
  // Stored id removed at once: relaunch before the retry
  // lands cannot resurrect the old name.
  assert.equal(w.storedLabel, null);
  assert.equal(w.pending.kind, "clear-unless-session");
  assert.equal(w.readFailed, true); // m-a31 warning stands
  // Replace aborts; waiter generic retry lands the roster.
  w.releaseMutex();
  assert.deepEqual(ids(w.session), ["old"]);
  assert.equal(w.readFailed, false);
  assert.equal(w.sessionLabel, null);
  assert.equal(w.storedLabel, null);
  assert.equal(w.pending, null);
});
await test("M-a32 model: session save in window wins the label", () => {
  const w = makeWorld([p("old")], [], patientOf(10, 5));
  w.storedLabel = "old";
  w.mutex = true;
  w.deferBlockedInitial("clear-unless-session", "old");
  // Save the typed patient under a new name meanwhile.
  w.session = [p("racing")];
  w.unpersisted.add("racing");
  w.setIdentity("racing"); // clear disposition stands
  assert.equal(w.pending.kind, "clear-unless-session");
  assert.equal(w.storedLabel, null); // deferred write
  w.releaseMutex(); // abort -> generic merge landing
  assert.deepEqual(ids(w.session), ["old", "racing"]);
  assert.equal(w.sessionLabel, "racing");
  assert.equal(w.storedLabel, "racing"); // flushed at landing
  assert.equal(w.pending, null);
});
await test("M-a32 model: normal branch marker restored at landing", () => {
  const w = makeWorld([p("old")], [], patientOf(10, 5));
  w.storedLabel = "old";
  w.mutex = true;
  w.deferBlockedInitial("restore-or-clear", "old");
  assert.equal(w.sessionLabel, null); // lost in the window
  w.releaseMutex(); // abort -> generic merge landing
  assert.deepEqual(ids(w.session), ["old"]);
  // Marker back: drawer highlight + no duplicate re-save.
  assert.equal(w.sessionLabel, "old");
  assert.equal(w.storedLabel, "old");
  assert.equal(w.pending, null);
});
await test("M-a32 model: restore re-validated, superseded by session", () => {
  // Correction edit changes numbers before landing: the
  // stored label no longer matches and is cleared.
  const w = makeWorld([p("old")], [], patientOf(10, 5));
  w.storedLabel = "old";
  w.mutex = true;
  w.deferBlockedInitial("restore-or-clear", "old");
  w.patient = patientOf(11, 5);
  w.releaseMutex();
  assert.equal(w.sessionLabel, null);
  assert.equal(w.storedLabel, null);
  // Identity change then typing the SAME numbers back:
  // setIdentity superseded the restore, no resurrection.
  const w2 = makeWorld([p("old")], [], patientOf(10, 5));
  w2.storedLabel = "old";
  w2.mutex = true;
  w2.deferBlockedInitial("restore-or-clear", "old");
  w2.setIdentity(null); // manual identity change
  assert.equal(w2.pending, null);
  w2.patient = patientOf(10, 5); // same numbers, new child
  w2.releaseMutex();
  assert.equal(w2.sessionLabel, null);
  assert.equal(w2.storedLabel, null);
});
await test("M-a32 model: directed replace discards disposition", () => {
  // Import lands a same-id, same-numbers different child:
  // the carried restore must NOT resurrect its label.
  const w = makeWorld([p("old")], [], patientOf(10, 5));
  w.storedLabel = "old";
  w.mutex = true;
  w.deferBlockedInitial("restore-or-clear", "old");
  w.stored = [{ ...p("old"), name: "imported" }];
  w.reloadLanding(w.stored, false);
  w.releaseMutex();
  assert.equal(w.sessionLabel, null);
  assert.equal(w.storedLabel, null);
  assert.equal(w.pending, null);
  // Armed shape: label removed at arming, pending dropped;
  // the armed retry landing cannot restore it either.
  const w2 = makeWorld([p("old")], [], patientOf(10, 5));
  w2.storedLabel = "old";
  w2.mutex = true;
  w2.deferBlockedInitial("restore-or-clear", "old");
  w2.stored = [p("imp")];
  w2.reloadArmed();
  w2.releaseMutex();
  assert.equal(w2.pending, null);
  assert.equal(w2.storedLabel, null);
  w2.mutex = false;
  w2.reloadLanding([p("imp")], false); // armed retry lands
  assert.equal(w2.sessionLabel, null);
  assert.equal(w2.storedLabel, null);
  // Deferral AFTER a directed disposal registers nothing
  // and never clears a label set since the import.
  const w3 = makeWorld([p("imp")], [p("imp")], patientOf(10, 5));
  w3.loaded = true;
  w3.directedDisposed = true;
  w3.sessionLabel = "imp";
  w3.storedLabel = "imp";
  w3.defer("clear-unless-session", "old");
  assert.equal(w3.pending, null);
  assert.equal(w3.storedLabel, "imp");
  assert.equal(w3.sessionLabel, "imp");
});
await test("M-a32 model: recovery / identical / owner-gone shapes", () => {
  // Corrupt generic retry keeps the disposition carried;
  // recovery kept-roster then applies it.
  const w = makeWorld([p("old")], [], patientOf(10, 5));
  w.storedLabel = "old";
  w.mutex = true;
  w.deferBlockedInitial("restore-or-clear", "old");
  w.mutex = false; // waiter not drained: corrupt landing
  assert.equal(w.pending.kind, "restore-or-clear");
  w.recoveryLanding([p("old")]);
  assert.equal(w.sessionLabel, "old");
  assert.equal(w.storedLabel, "old");
  // Identical reload: roster/patient unchanged, applies.
  const w2 = makeWorld([p("old")], [p("old")], patientOf(10, 5));
  w2.storedLabel = "old";
  w2.mutex = true;
  w2.defer("restore-or-clear", "old");
  w2.reloadLanding([p("old")], true);
  assert.equal(w2.sessionLabel, "old");
  assert.equal(w2.pending, null);
  // Roster already landed kept, owner gone: immediate.
  const w3 = makeWorld([p("old")], [p("old")], patientOf(10, 5));
  w3.loaded = true;
  w3.storedLabel = "old";
  w3.defer("restore-or-clear", "old");
  assert.equal(w3.sessionLabel, "old");
  assert.equal(w3.pending, null);
  // Owner already gone, roster unread: clear is immediate,
  // button retry landing consumes the disposition.
  const w4 = makeWorld([p("old")], [], patientOf(10, 5));
  w4.storedLabel = "old";
  w4.deferBlockedInitial("clear-unless-session", "old");
  assert.equal(w4.storedLabel, null);
  assert.equal(w4.readFailed, true);
  assert.equal(w4.genericRetry(), "landed");
  assert.equal(w4.sessionLabel, null);
  assert.equal(w4.storedLabel, null);
  assert.equal(w4.pending, null);
  // Partial recovery: racing save label kept in session,
  // never flushed for a profile storage does not hold.
  const w5 = makeWorld([p("old")], [p("racing")], patientOf(10, 5));
  w5.storedLabel = "old";
  w5.mutex = true;
  w5.deferBlockedInitial("clear-unless-session", "old");
  w5.unpersisted.add("racing");
  w5.setIdentity("racing");
  w5.recoveryLanding([p("old"), p("racing")], true);
  assert.equal(w5.sessionLabel, "racing");
  assert.equal(w5.storedLabel, null);
  assert.equal(w5.pending, null);
});
await test("M-a32 sweep: no outcome resurrects or dangles a label", () => {
  let seed = 33;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const outcomes = ["abort", "recovery", "import", "identical",
    "armed", "gone"];
  const kinds = ["clear-unless-session", "restore-or-clear"];
  const actions = ["none", "save", "identity-clear"];
  for (let iter = 0; iter < 3000; iter++) {
    const outcome = outcomes[Math.floor(rnd() * outcomes.length)];
    const kind = kinds[Math.floor(rnd() * kinds.length)];
    const action = actions[Math.floor(rnd() * actions.length)];
    const w = makeWorld([p("old")],
      outcome === "identical" ? [p("old")] : [], patientOf(10, 5));
    w.storedLabel = "old";
    if (outcome !== "gone") w.mutex = true;
    w.deferBlockedInitial(kind, "old");
    if (action === "save") {
      w.session = [...w.session, p("racing")];
      w.unpersisted.add("racing");
      w.setIdentity("racing");
    } else if (action === "identity-clear") {
      w.setIdentity(null);
    }
    if (outcome === "recovery") {
      w.recoveryLanding(
        [...new Map([...w.stored, ...w.session]
          .map((x) => [x.id, x])).values()]);
    } else if (outcome === "import") {
      w.stored = [{ ...p("old"), name: "imported" },
        ...w.session.filter((x) => x.id === "racing")];
      w.reloadLanding(w.stored, false);
    } else if (outcome === "identical") {
      w.reloadLanding(w.session, true);
    } else if (outcome === "armed") {
      w.stored = [p("imp"),
        ...w.session.filter((x) => x.id === "racing")];
      w.reloadArmed();
    }
    if (w.mutex) w.releaseMutex();
    if (outcome === "gone") assert.equal(w.genericRetry(), "landed");
    if (outcome === "armed") {
      // Armed retry then lands the import + racing save.
      w.reloadLanding(w.stored, false);
    }
    const tag = `${outcome}/${kind}/${action}`;
    assert.equal(w.pending, null, tag);
    // A label never points outside the landed roster.
    if (w.sessionLabel)
      assert.ok(ids(w.session).includes(w.sessionLabel), tag);
    if (w.storedLabel)
      assert.ok(ids(w.session).includes(w.storedLabel), tag);
    // Typed-patient clear: old name never survives unless
    // the user explicitly saved/switched in the window.
    if (kind === "clear-unless-session" && action !== "save") {
      assert.notEqual(w.sessionLabel, "old", tag);
      assert.notEqual(w.storedLabel, "old", tag);
    }
    // Restore with no session action lands the marker on
    // kept/identical outcomes, never on directed ones.
    if (kind === "restore-or-clear" && action === "none") {
      if (["abort", "recovery", "identical", "gone"].includes(outcome))
        assert.equal(w.sessionLabel, "old", tag);
      else assert.equal(w.sessionLabel, null, tag);
    }
    if (action === "identity-clear") {
      assert.equal(w.sessionLabel, null, tag);
      assert.equal(w.storedLabel, null, tag);
    }
  }
});

// ── Wiring census ───────────────────────────────────────────
await test("M-a32 wiring: carry, apply and discard sites", () => {
  // Both initial-load blocked branches carry their kind.
  assert.match(weight, /deferBlockedInitialRoster\("clear-unless-session"\);/);
  assert.match(weight, /deferBlockedInitialRoster\("restore-or-clear"\);/);
  assert.match(weight, /deferActiveLabelDisposition\(kind, activeVal,\s+disposalGenAtLoad\);/); // loop34 M-a33
  // Patient-retry same ring: stored-blank clear + restore.
  assert.match(weight, /deferActiveLabelDisposition\(\s+"clear-unless-session", activeVal,\s+disposalGenAtReadStart\);/);
  assert.match(weight, /deferActiveLabelDisposition\("restore-or-clear", activeVal,\s+disposalGenAtReadStart\);/);
  // Deferral guards (loop34 M-a33): a disposal after the
  // read started registers nothing; clear removes the
  // stored id at once; landed
  // kept + no owner applies now; owner in flight waits.
  const defer = weight.slice(
    weight.indexOf("const deferActiveLabelDisposition"),
    weight.indexOf("// Local unit preference"));
  assert.match(defer, /if \(disposalGenAtReadStart !== labelDisposalGenRef\.current\)\s+return;/);
  assert.match(defer, /if \(kind === "clear-unless-session" && storedActiveId\)\s+AsyncStorage\.removeItem\("picu_active_profile"\);/);
  assert.match(defer, /applyDeferredActiveLabel\(profilesRef\.current\);/);
  assert.match(defer, /if \(deferredActiveLabelRef\.current !== pending\) return;/); // loop34 waiter identity
  assert.match(defer, /if \(profilesReadFailedRef\.current\) \{\s+void retryProfilesReadRef\.current\?\.\(\);/);
  // Apply: session label re-validated, restore matched
  // against the current patient, else session+stored clear.
  const apply = weight.slice(
    weight.indexOf("const applyDeferredActiveLabel"),
    weight.indexOf("const deferActiveLabelDisposition"));
  assert.match(apply, /profileMatchesPatient\(prof, patientRef\.current\)/);
  assert.match(apply, /canonicalActiveProfileId\(pending\.storedActiveId\)/);
  assert.match(apply, /profileMatchesPatient\(active, patientRef\.current\)/);
  assert.match(apply, /flushActiveProfileId\(\); \/\/ canonical heal, guarded/);
  // Landing sites: generic merge, recovery removed+partial,
  // identical reload. Directed sites discard + flag.
  assert.match(weight, /applyDeferredActiveLabel\(merged\);/);
  assert.match(weight, /applyDeferredActiveLabel\(keptSession\);/);
  assert.match(weight, /applyDeferredActiveLabel\(next\);/);
  assert.equal((weight.match(/labelDisposalGenRef\.current \+= 1;/g) ?? []).length, 2); // loop34 M-a33
  // 6 apply sites: defer-immediate, settle waiter,
  // identical reload, generic merge, recovery x2.
  assert.equal((weight.match(/applyDeferredActiveLabel\(/g) ?? []).length, 6);
  // Session choice/clear supersedes a carried restore
  // (setIdentity + whole-patient persist), never the clear.
  assert.equal((weight.match(
    /deferredActiveLabelRef\.current\?\.kind === "restore-or-clear"/g,
  ) ?? []).length, 2);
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
  // 7 previous + deferred apply + immediate clear (M-a32).
  assert.equal(activeRemoves.length, 9);
  assert.equal((tool.match(/beginProfileDataReplace\(\)/g) ?? []).length, 2);
  assert.match(weight, /const releaseReplace = beginProfileDataReplace\(\);/);
  assert.equal((weight.match(/profilesLoadedRef\.current = true;/g) ?? []).length, 11);
  // Branding rule in the edited file.
  assert.doesNotMatch(weight, /Indus|Cardiac Specialist/);
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
