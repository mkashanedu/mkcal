/**
 * Re-audit loop 33-2 regression tests — FIX LOOP 34B
 * (identity/profiles). M-a33 (Misleading): the directed-
 * disposal flag directedReplaceDisposedLabelRef was set by
 * any directed replace and never reset, so a later,
 * unrelated blocked patient-retry disposition in the same
 * session was discarded as if that earlier import had
 * disposed of its label — the session marker was never
 * flushed/restored at the kept landing. Fix: capture-time
 * disposal generation (labelDisposalGenRef). Each directed
 * removal (armed / non-identical landed reload) bumps the
 * generation and drops any carried disposition; a label
 * read captures the generation when it starts (initial
 * load / patient retry) and its blocked disposition is
 * discarded only if a disposal landed after that capture.
 * A read started after the disposal carries and applies
 * normally. Not a landing-time reset (that would reopen
 * same-id imported-profile label resurrection).
 * Exact models vs compiled lib + source census.
 * Run: TMPDIR=~/workspace/.tmp-fix34-b node tests/loop34b-identity.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop34b-"));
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

// ── Model mirroring the fixed wiring ────────────────────────
// labelDisposalGenRef / deferredActiveLabelRef {kind,
// storedActiveId, disposalGen}, deferActiveLabelDisposition
// capture gate + waiter identity, applyDeferredActiveLabel,
// directed disposal sites, setIdentity/persist supersede.
const makeWorld = (session, patient) => {
  const w = {
    session: [...session], patient,
    storedLabel: null, sessionLabel: null,
    loaded: true, readFailed: false, armed: false,
    owner: false, gen: 0, pending: null, waiters: [],
    unpersisted: new Set(),
  };
  w.capture = () => w.gen; // read starts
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
        w.flush(); return;
      }
    } else if (pending.kind === "restore-or-clear") {
      const active = roster.find((x) =>
        x.id === SB.canonicalActiveProfileId(pending.storedActiveId)) ?? null;
      if (active && PC.profileMatchesPatient(active, w.patient)) {
        w.sessionLabel = active.id; w.flush(); return;
      }
    }
    w.sessionLabel = null; w.storedLabel = null;
  };
  w.defer = (kind, storedActiveId, genAtReadStart) => {
    if (genAtReadStart !== w.gen) return; // disposed since read
    const pending = { kind, storedActiveId, disposalGen: genAtReadStart };
    w.pending = pending;
    if (kind === "clear-unless-session" && storedActiveId)
      w.storedLabel = null; // immediate remove
    if (w.loaded && !w.readFailed && !w.owner) {
      w.applyDeferred(w.session); return;
    }
    if (w.owner) w.waiters.push(() => {
      if (w.pending !== pending) return;
      if (pending.disposalGen !== w.gen) { w.pending = null; return; }
      if (w.readFailed) { w.genericRetry(); return; }
      w.applyDeferred(w.session);
    });
  };
  // Directed disposal: armed reload / non-identical landed.
  w.dispose = () => {
    w.gen += 1; w.pending = null;
    w.storedLabel = null; w.sessionLabel = null;
  };
  w.nonIdenticalReload = (roster) => {
    w.session = [...roster]; w.loaded = true;
    w.readFailed = false; w.armed = false; w.dispose();
  };
  w.armedReloadFail = () => {
    w.armed = true; w.loaded = true; w.readFailed = true; w.dispose();
  };
  w.identicalReload = () => { // roster/patient unchanged
    w.loaded = true; w.readFailed = false; w.armed = false;
    w.applyDeferred(w.session);
  };
  w.genericRetry = () => { // merge landing (kept roster)
    if (w.armed) { w.identicalReload(); return; } // armed semantics
    w.loaded = true; w.readFailed = false;
    w.applyDeferred(w.session);
  };
  w.recovery = () => { // kept-roster recovery landing
    w.loaded = true; w.readFailed = false;
    w.applyDeferred(w.session);
  };
  w.abortReplace = () => { // owner settles, wrote nothing
    w.owner = false;
    const waiters = w.waiters; w.waiters = [];
    waiters.forEach((fn) => fn());
  };
  w.setIdentity = (id) => {
    if (w.pending?.kind === "restore-or-clear") w.pending = null;
    w.sessionLabel = id;
  };
  w.persistWholePatient = () => {
    if (w.pending?.kind === "restore-or-clear") w.pending = null;
  };
  return w;
};

await test("M-a33 repro: later unrelated disposition applies after earlier import", () => {
  // (1) initial load failed; (2) import lands non-identical
  // (label removed, disposal gen 1, roster imported);
  // (3) typed patient saved as Y, session label Y, stored
  // write deferred (patient unread); (4) patient retry read
  // starts AFTER the import, lands stored-blank while a
  // second replace is in flight; (5) second replace aborts.
  const w = makeWorld([p("old")], patientOf(10, 5));
  w.storedLabel = "old";
  w.nonIdenticalReload([p("imp"), p("y")]);
  assert.equal(w.gen, 1); assert.equal(w.storedLabel, null);
  w.sessionLabel = "y"; // saved post-import, write deferred
  const cap = w.capture(); // retry read starts post-disposal
  w.owner = true; // second replace in flight
  w.defer("clear-unless-session", null, cap);
  assert.ok(w.pending, "disposition must carry, not be discarded");
  w.abortReplace(); // wrote nothing; roster stands kept
  assert.equal(w.sessionLabel, "y");
  assert.equal(w.storedLabel, "y", "session marker flushed at kept landing");
  assert.equal(w.pending, null);
});

await test("capture before disposal: its own disposition still discarded", () => {
  // Initial-load read saw pre-import label "x"; import lands
  // a same-id different profile; blocked disposition must
  // not resurrect the label over it.
  const w = makeWorld([p("x", 10, 5)], patientOf(10, 5));
  const cap = w.capture(); // gen 0, before import
  w.nonIdenticalReload([p("x", 10, 5)]); // same id/numbers, imported
  w.defer("restore-or-clear", "x", cap);
  assert.equal(w.pending, null);
  w.genericRetry(); w.recovery(); w.identicalReload();
  assert.equal(w.sessionLabel, null);
  assert.equal(w.storedLabel, null);
});

await test("carried disposition disposed by the next directed replace", () => {
  const w = makeWorld([p("y")], patientOf(10, 5));
  w.sessionLabel = "y"; w.owner = true;
  w.defer("clear-unless-session", "old", w.capture());
  assert.ok(w.pending); assert.equal(w.storedLabel, null);
  w.nonIdenticalReload([p("imp")]); // disposing replace
  assert.equal(w.pending, null);
  w.owner = false; w.abortReplace(); // stale waiter no-ops
  w.genericRetry();
  assert.equal(w.sessionLabel, null);
  assert.equal(w.storedLabel, null);
});

await test("multiple directed replaces: only post-last-disposal reads carry", () => {
  const w = makeWorld([p("a")], patientOf(10, 5));
  w.nonIdenticalReload([p("b"), p("y")]); // gen 1
  const capMid = w.capture();
  w.nonIdenticalReload([p("c"), p("y")]); // gen 2
  w.sessionLabel = "y"; w.owner = true;
  w.defer("clear-unless-session", null, capMid); // predates gen 2
  assert.equal(w.pending, null);
  w.defer("clear-unless-session", null, w.capture()); // gen 2 read
  assert.ok(w.pending);
  w.nonIdenticalReload([p("d")]); // gen 3 disposes carried
  assert.equal(w.pending, null);
  w.session = [p("d"), p("y")]; w.sessionLabel = "y"; w.owner = true;
  w.defer("clear-unless-session", null, w.capture()); // gen 3 read
  w.abortReplace();
  assert.equal(w.storedLabel, "y");
});

await test("restore captured after disposal: match restores, mismatch clears", () => {
  const w = makeWorld([p("imp")], patientOf(10, 5));
  w.nonIdenticalReload([p("imp"), p("y")]);
  w.storedLabel = "y"; // label written post-import
  w.owner = true;
  w.defer("restore-or-clear", "y", w.capture());
  w.abortReplace();
  assert.equal(w.sessionLabel, "y"); assert.equal(w.storedLabel, "y");
  const w2 = makeWorld([p("imp")], patientOf(20, 5)); // patient moved
  w2.nonIdenticalReload([p("imp"), p("y")]);
  w2.storedLabel = "y"; w2.owner = true;
  w2.defer("restore-or-clear", "y", w2.capture());
  w2.abortReplace();
  assert.equal(w2.sessionLabel, null); assert.equal(w2.storedLabel, null);
});

await test("armed shapes: post-arming read carries to armed landing", () => {
  // Identical armed landing applies.
  const w = makeWorld([p("y")], patientOf(10, 5));
  w.armedReloadFail(); // disposal gen 1, retry armed
  w.sessionLabel = "y"; // saved while armed, write deferred
  w.defer("clear-unless-session", null, w.capture()); // no owner
  assert.ok(w.pending, "armed gate must not discard post-arming read");
  w.identicalReload();
  assert.equal(w.storedLabel, "y");
  // Non-identical armed landing disposes it.
  const w2 = makeWorld([p("y")], patientOf(10, 5));
  w2.armedReloadFail();
  w2.sessionLabel = "y";
  w2.defer("clear-unless-session", null, w2.capture());
  w2.nonIdenticalReload([p("imp")]);
  assert.equal(w2.pending, null); assert.equal(w2.storedLabel, null);
  // Re-armed failure disposes it too.
  const w3 = makeWorld([p("y")], patientOf(10, 5));
  w3.armedReloadFail();
  w3.sessionLabel = "y";
  w3.defer("clear-unless-session", null, w3.capture());
  w3.armedReloadFail();
  assert.equal(w3.pending, null); assert.equal(w3.gen, 2);
  // Read that started BEFORE arming is discarded.
  const w4 = makeWorld([p("x")], patientOf(10, 5));
  const cap = w4.capture();
  w4.armedReloadFail();
  w4.defer("restore-or-clear", "x", cap);
  assert.equal(w4.pending, null);
});

await test("generic-retry and recovery landings apply post-disposal disposition", () => {
  for (const land of ["genericRetry", "recovery"]) {
    const w = makeWorld([p("y")], patientOf(10, 5));
    w.nonIdenticalReload([p("imp"), p("y")]);
    w.sessionLabel = "y"; w.readFailed = true; w.owner = true;
    w.defer("clear-unless-session", null, w.capture());
    w.owner = false;
    // Corrupt generic landing keeps it carried (no apply).
    assert.ok(w.pending);
    w[land]();
    assert.equal(w.storedLabel, "y", land);
    assert.equal(w.pending, null, land);
  }
  // Already-landed kept, no owner: applies at defer time.
  const w = makeWorld([p("y")], patientOf(10, 5));
  w.nonIdenticalReload([p("imp"), p("y")]);
  w.sessionLabel = "y";
  w.defer("clear-unless-session", null, w.capture());
  assert.equal(w.storedLabel, "y"); assert.equal(w.pending, null);
});

await test("session supersede / clear intact after a disposal", () => {
  const w = makeWorld([p("y"), p("z")], patientOf(10, 5));
  w.nonIdenticalReload([p("y"), p("z")]);
  w.owner = true;
  w.defer("restore-or-clear", "y", w.capture());
  w.setIdentity("z"); // choice supersedes carried restore
  assert.equal(w.pending, null);
  w.abortReplace();
  assert.equal(w.sessionLabel, "z");
  const w2 = makeWorld([p("y")], patientOf(10, 5));
  w2.nonIdenticalReload([p("y")]);
  w2.owner = true;
  w2.defer("restore-or-clear", "y", w2.capture());
  w2.persistWholePatient(); // whole-patient replace supersedes
  assert.equal(w2.pending, null);
  const w3 = makeWorld([p("y")], patientOf(10, 5));
  w3.nonIdenticalReload([p("y")]);
  w3.owner = true;
  w3.defer("clear-unless-session", "old", w3.capture());
  w3.setIdentity("y"); // clear stands; new label flushes at landing
  assert.ok(w3.pending);
  w3.abortReplace();
  assert.equal(w3.storedLabel, "y");
});

await test("waiter identity: superseded disposition's waiter cannot kill the newer one", () => {
  const w = makeWorld([p("y"), p("z")], patientOf(10, 5));
  w.owner = true; w.sessionLabel = "y";
  w.defer("clear-unless-session", null, w.capture());
  w.sessionLabel = "z";
  w.defer("clear-unless-session", null, w.capture()); // newer read
  w.abortReplace(); // both waiters drain
  assert.equal(w.sessionLabel, "z");
  assert.equal(w.storedLabel, "z");
  assert.equal(w.pending, null);
});

await test("outcome sweep: capture timing x landing x kind", () => {
  let cases = 0;
  for (const timing of ["before", "after"]) {
    for (const landing of ["abort", "identical", "generic", "recovery", "nonIdentical"]) {
      for (const kind of ["clear-unless-session", "restore-or-clear"]) {
        cases++;
        const w = makeWorld([p("y")], patientOf(10, 5));
        const capBefore = w.capture();
        w.nonIdenticalReload([p("imp"), p("y")]); // disposal
        if (kind === "clear-unless-session") w.sessionLabel = "y";
        else if (timing === "after") w.storedLabel = "y"; // written post-import; before-read label was removed by disposal
        w.owner = true;
        w.defer(kind, kind === "restore-or-clear" ? "y" : null,
          timing === "before" ? capBefore : w.capture());
        if (landing === "abort") w.abortReplace();
        else if (landing === "identical") { w.owner = false; w.identicalReload(); }
        else if (landing === "generic") { w.owner = false; w.readFailed = true; w.genericRetry(); }
        else if (landing === "recovery") { w.owner = false; w.recovery(); }
        else w.nonIdenticalReload([p("imp2")]);
        const applied = timing === "after" && landing !== "nonIdentical";
        assert.equal(w.storedLabel, applied ? "y" : null,
          `${timing}/${landing}/${kind}`);
        if (applied) assert.equal(w.sessionLabel, "y",
          `${timing}/${landing}/${kind}`);
      }
    }
  }
  assert.equal(cases, 20);
});

await test("wiring: generation capture, disposal and defer sites", () => {
  assert.ok(!weight.includes("directedReplaceDisposedLabelRef"),
    "session-permanent flag must be gone");
  // Exactly 2 disposal bumps: armed + non-identical landed.
  assert.equal((weight.match(/labelDisposalGenRef\.current \+= 1;/g) ?? []).length, 2);
  // Exactly 2 capture sites: patient-retry + initial load.
  assert.equal((weight.match(/const disposalGenAtReadStart = labelDisposalGenRef\.current;/g) ?? []).length, 1);
  assert.equal((weight.match(/const disposalGenAtLoad = labelDisposalGenRef\.current;/g) ?? []).length, 1);
  // Capture precedes each read's Promise.all.
  const retryCap = weight.indexOf("const disposalGenAtReadStart");
  assert.ok(retryCap < weight.indexOf('AsyncStorage.getItem("picu_weight")', retryCap));
  const loadCap = weight.indexOf("const disposalGenAtLoad");
  assert.ok(loadCap < weight.indexOf('AsyncStorage.getItem("picu_weight")', loadCap));
  // 3 defer call sites, each carrying its captured generation.
  assert.equal((weight.match(/deferActiveLabelDisposition\(/g) ?? []).length, 3);
  assert.match(weight, /deferActiveLabelDisposition\(kind, activeVal,\s+disposalGenAtLoad\);/);
  assert.match(weight, /deferActiveLabelDisposition\(\s+"clear-unless-session", activeVal,\s+disposalGenAtReadStart\);/);
  assert.match(weight, /deferActiveLabelDisposition\("restore-or-clear", activeVal,\s+disposalGenAtReadStart\);/);
  // Gate is capture-time generation equality, no armed/flag gate.
  const defer = weight.slice(
    weight.indexOf("const deferActiveLabelDisposition"),
    weight.indexOf("// Local unit preference"));
  assert.match(defer, /if \(disposalGenAtReadStart !== labelDisposalGenRef\.current\)\s+return;/);
  assert.ok(!defer.includes("pendingReloadStartIdsRef"),
    "armed state alone must not discard a post-arming read");
  assert.match(defer, /if \(deferredActiveLabelRef\.current !== pending\) return;/);
  assert.match(defer, /if \(pending\.disposalGen !== labelDisposalGenRef\.current\)/);
  // Disposal sites still drop carried + remove label.
  assert.equal((weight.match(/deferredActiveLabelRef\.current = null;/g) ?? []).length >= 4, true);
  // Session supersede sites intact (setIdentity + persist).
  assert.equal((weight.match(
    /deferredActiveLabelRef\.current\?\.kind === "restore-or-clear"/g,
  ) ?? []).length, 2);
});

await test("census: writes/removes/mutex/loaded/apply + branding", () => {
  assert.equal((weight.match(/AsyncStorage\.setItem\("picu_profiles_v1"/g) ?? []).length, 12);
  assert.equal((tool.match(/AsyncStorage\.setItem\(PROFILES_KEY/g) ?? []).length +
    (tool.match(/PROFILES_KEY, JSON\.stringify\(confirm\.mergedProfiles\)/g) ?? []).length, 2);
  assert.equal((weight.match(/AsyncStorage\.setItem\("picu_active_profile"/g) ?? []).length, 4);
  assert.equal((weight.match(/AsyncStorage\.removeItem\("picu_active_profile"\)/g) ?? []).length, 9);
  assert.equal((weight.match(/beginProfileDataReplace\(\)/g) ?? []).length, 1);
  assert.equal((tool.match(/beginProfileDataReplace\(\)/g) ?? []).length, 2);
  assert.equal((weight.match(/profilesLoadedRef\.current = true/g) ?? []).length, 11);
  assert.equal((weight.match(/applyDeferredActiveLabel\(/g) ?? []).length, 6);
  assert.ok(!/Indus|Cardiac Specialist/.test(weight), "branding");
  assert.ok(!/Harriet Lane 24e \(2027\)/.test(weight), "branding year");
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
if (failed) process.exit(1);
