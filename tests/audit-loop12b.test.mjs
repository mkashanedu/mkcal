/**
 * Re-audit loop 11-2 regression tests — FIX LOOP 12B
 * (emergency/identity-sync/calculators). W1-W2, M1-M5, m1-m5 exact
 * scenarios vs compiled lib + source census + SIPA/VentSim/
 * CardiacSim verification probes.
 * Run: node tests/audit-loop12b.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop12b-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/patientContext.ts", "lib/plausibility.ts",
  "lib/syncBackup.ts", "lib/ventCalc.ts", "lib/ventSim.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const PC = R("patientContext.js");
const PL = R("plausibility.js");
const SB = R("syncBackup.js");
const VC = R("ventCalc.js");
const VS = R("ventSim.js");
const src = (p) => readFileSync(join(appDir, p), "utf8");
const results = [];
const test = (name, fn) => { try { fn(); results.push(`PASS ${name}`); } catch (e) { results.push(`FAIL ${name}: ${e.message}`); } };

const prof = (w, a) => PC.applyProfile(PC.blankPatient, w, a);
const T0 = 1_700_000_000_000;
function step(prev, next, tracker, opts = {}) {
  const t = PC.identityTransition(prev, next, tracker, { nowMs: T0, ...opts });
  return { identity: t.identityChange, tracker: t.tracker };
}

// ── W1 correction arm must not erase boundaryPending ──────────────
test("W1 arm->clear (non-consuming) creates boundary; expiry then 20kg is identity, no composite", () => {
  const a = prof(10, 5);
  let tr = { established: true, boundaryPending: false, establishedAtMs: T0 };
  const cleared = PC.applyWeightInput(a, "");
  let r = step(a, cleared, tr, { samePatientCorrection: true });
  assert.equal(r.identity, false);
  assert.equal(r.tracker.boundaryPending, true, "exempted clear must leave boundary standing");
  // arm expired/finished: type another child's 20 kg, age 5 kept
  r = step(cleared, PC.applyWeightInput(cleared, "20"), r.tracker, { nowMs: T0 + 5 * 60 * 1000 });
  assert.equal(r.identity, true, "completing must not fire across the boundary");
});
test("W1 arm-after-clear + identical age retype preserves pre-existing boundary", () => {
  const a = prof(10, 5);
  const cleared = PC.applyWeightInput(a, "");
  let tr = { established: true, boundaryPending: true, establishedAtMs: T0 };
  let r = step(cleared, PC.applyAgeInput(cleared, "5"), tr, { samePatientCorrection: true });
  assert.equal(r.tracker.boundaryPending, true);
  r = step(cleared, PC.applyWeightInput(cleared, "20"), r.tracker, { nowMs: T0 + 60000 });
  assert.equal(r.identity, true);
});
test("W1 consumed correction clears boundary (clear+retype while armed = same patient)", () => {
  const a = prof(10, 5);
  let tr = { established: true, boundaryPending: false, establishedAtMs: T0 };
  const cleared = PC.applyWeightInput(a, "");
  let r = step(a, cleared, tr, { samePatientCorrection: true });
  r = step(cleared, PC.applyWeightInput(cleared, "11"), r.tracker, { samePatientCorrection: true });
  assert.equal(r.identity, false);
  // Loop13B M1: consumption is on settle, not first keystroke —
  // boundary clears when the typing session settles.
  assert.equal(PC.settleTypingSession(r.tracker, PC.applyWeightInput(cleared, "11")).boundaryPending,
    false, "settled exemption clears boundary");
});
test("W1 direct confirmed change consumes; unit toggle while armed preserves boundary", () => {
  const a = prof(10, 5);
  let tr = { established: true, boundaryPending: true, establishedAtMs: T0 };
  let r = step(a, PC.applyWeightUnit(a, "lbs"), tr, { samePatientCorrection: true });
  assert.equal(r.tracker.boundaryPending, true, "toggle non-consuming");
  r = step(a, prof(11, 5), tr, { samePatientCorrection: true });
  assert.equal(PC.settleTypingSession(r.tracker, prof(11, 5)).boundaryPending, false,
    "direct change consumed on settle (loop13B M1)");
  // consumed + other field lost in same transition: boundary stands
  r = step(a, PC.applyAgeInput(prof(11, 5), ""), tr, { samePatientCorrection: true });
  assert.equal(r.tracker.boundaryPending, true, "lost field re-creates boundary");
});

// ── W2 sync load gates ────────────────────────────────────────────
test("W2 pull+push gated on patient/favorites/history/prefs load; apply belt refuses pre-load", () => {
  const sb = src("components/SyncBridge.tsx");
  assert.match(sb, /!w\.patientLoaded \|\|\s*\n?\s*!w\.favoritesLoaded \|\| !hist\.historyLoaded/);
  assert.match(sb, /w\.patientLoaded, w\.favoritesLoaded, hist\.historyLoaded/);
  const wc = src("context/WeightContext.tsx");
  assert.match(wc, /if \(!patientLoadedRef\.current\) return false;/);
  assert.match(wc, /patientLoaded, favoritesLoaded,/);
  const hc = src("context/HistoryContext.tsx");
  assert.match(hc, /historyLoaded/);
});
test("W2/M4 history clear/replace-before-load wins; favorites replace-before-load wins, toggles union", () => {
  assert.deepEqual(SB.mergeLoadedHistory(1, [], [{ drugId: "x" }]), [], "clear not resurrected");
  assert.deepEqual(SB.mergeLoadedHistory(2, [{ drugId: "y" }], [{ drugId: "x" }]), [{ drugId: "y" }]);
  assert.deepEqual(SB.mergeLoadedHistory(0, [], [{ drugId: "x" }]), [{ drugId: "x" }]);
  assert.deepEqual(SB.mergeLoadedFavorites(["a"], ["a", "b"], true), ["a"], "replace not resurrected");
  assert.deepEqual(SB.mergeLoadedFavorites(["c"], ["a", "b"], false).sort(), ["a", "b", "c"], "toggle union");
});

// ── M1 VentCalcTool wiring ────────────────────────────────────────
test("M1 vent lib: Pplat>PIP and driving<=0 warn; MAP<PEEP warns", () => {
  assert.ok(VC.ventCrossFieldWarnings({ pinsp: 10, peep: 5, pplat: 20, totalPeep: 5 })
    .some((m) => m.startsWith("Pplat 20")));
  assert.ok(VC.ventCrossFieldWarnings({ pplat: 5, totalPeep: 5 })
    .some((m) => m.startsWith("Driving pressure")));
  assert.ok(VC.ventCrossFieldWarnings({ map: 4, peep: 5 })
    .some((m) => m.includes("below PEEP")));
  assert.deepEqual(VC.ventCrossFieldWarnings({ pinsp: 10, peep: 5, pplat: 14, totalPeep: 5, map: 9 }), []);
});
test("M1 VentCalcTool passes pplat/totalPeep/map, blank PEEP not 0, OI needs Ti<cycle (source)", () => {
  const v = src("components/features/VentCalcTool.tsx");
  assert.match(v, /pplat: pplatOk \? PPLAT : undefined/);
  assert.match(v, /totalPeep: peepOk \? PEEP : undefined/);
  assert.match(v, /map: mapOk \? meanAirwayPressure/);
  assert.match(v, /const peepOk = peep\.trim\(\) !== ""/);
  assert.match(v, /const mapOk = ieOk && pinspOk && peepOk/);
  assert.match(v, /mapOk && has\(FIO2, PAO2\) \? `\$\{oxygenationIndex/);
  assert.match(v, /pplatOk && peepOk && PPLAT > PEEP/);
  assert.doesNotMatch(v, /has\(F, TI, PINSP, FIO2, PAO2\)/);
});

// ── M2 census survivors ───────────────────────────────────────────
test("M2 CChecklist identity reset + formulary concentration reset/strict (source)", () => {
  const ui = src("components/cardiac/CardiacUI.tsx");
  assert.match(ui, /usePatientChangeReset\(\(\) => setDone\(items\.map\(\(\) => false\)\), "identity"\)/);
  const f = src("app/formulary/drug/[id].tsx");
  assert.match(f, /usePatientChangeReset\(\(\) => setConcInput\(defaultConcStr\)\)/);
  assert.match(f, /strictNumber\(concInput\)/);
  assert.doesNotMatch(f, /parseFloat\(concInput\)/);
});

// ── M3 account switch ─────────────────────────────────────────────
test("M3 SyncBridge resets applyingRemote on ANY uid change incl A->B (source)", () => {
  const sb = src("components/SyncBridge.tsx");
  assert.match(sb, /prevUidRef\.current !== uid/);
  assert.match(sb, /applyingRemote\.current = false;/);
  const fc = src("context/FavoritesContext.tsx");
  assert.match(fc, /ownerRef\.current !== uid/);
  assert.match(fc, /if \(!loaded\) return; \/\/ never clobber stored before load/); // loop14B m2a: loaded is state so persist re-runs on flip
});

// ── M4 prefs ──────────────────────────────────────────────────────
test("M4 prefs per-field dirty guards + serialized persist chain (source)", () => {
  const p = src("context/PreferencesContext.tsx");
  for (const f of ["textSize", "startupScreen", "highAlertConfirm", "biometricEnabled"])
    assert.match(p, new RegExp(`dirtyRef\\.current\\.${f}`), f);
  assert.match(p, /persistChainRef\.current = persistChainRef\.current\.then/);
});

// ── M5 roster ─────────────────────────────────────────────────────
test("M5 mergeProfileRoster: racing save kept into full roster, no stored drop, one cap rule", () => {
  const stored = Array.from({ length: 200 }, (_, i) => ({ id: "s" + i }));
  const merged = PC.mergeProfileRoster(stored, [{ id: "racing" }], 200);
  assert.equal(merged.length, 201);
  assert.ok(merged.some((x) => x.id === "racing"), "racing save not dropped");
  assert.ok(merged.some((x) => x.id === "s0"), "oldest stored not sliced away");
  const over = PC.mergeProfileRoster([...stored, { id: "s200" }], [], 200);
  assert.equal(over.length, 200);
  assert.equal(over[0].id, "s1", "stored capped to newest");
  assert.deepEqual(PC.mergeProfileRoster([{ id: "a" }], [{ id: "a" }, { id: "b" }], 200).map((x) => x.id), ["a", "b"]);
  const wc = src("context/WeightContext.tsx");
  assert.equal((wc.match(/mergeProfileRoster\(/g) || []).length, 8, "load x2 + reload + read-failure retry + patient-retry roster merge x2 + loop28B recovery merges x2 share the rule");
  assert.doesNotMatch(wc, /\.slice\(0, MAX_PROFILES\)/);
  // Loop30-2 m-b29: snapshot excludes unpersisted session-only saves.
  assert.match(wc, /const startIds = new Set\(profilesRef\.current\s+\.filter\(\(x\) => !unpersistedProfileIdsRef\.current\.has\(x\.id\)\)/);
});

// ── minors ────────────────────────────────────────────────────────
test("m1 correction banner auto-expires via timer (source)", () => {
  const wc = src("context/WeightContext.tsx");
  assert.match(wc, /correctionTimerRef\.current = setTimeout\(\(\) => disarmCorrection\(\), 60000\)/);
});
test("m2 dead prefillBoundEpochRef removed (source)", () => {
  assert.doesNotMatch(src("app/(tabs)/calcs.tsx"), /prefillBoundEpochRef/);
});
test("m3 identical sync re-apply does not erase typed implausible age", () => {
  const prev = PC.applyAgeInput(prof(10, 5), "100"); // typed implausible, weight confirmed
  const next = PC.applySyncedPatient(prev, { weightKg: 10, age: null });
  assert.equal(PC.sameConfirmedPatient(prev, next), true);
  assert.equal(PC.identicalSyncedPatient(prev, next), false, "typed age would be erased");
  const same = PC.applySyncedPatient(prof(10, 5), { weightKg: 10, age: 5 });
  assert.equal(PC.identicalSyncedPatient(prof(10, 5), same), true);
  const blank = PC.applySyncedPatient(PC.blankPatient, { weightKg: 0, age: null });
  assert.equal(PC.identicalSyncedPatient(PC.blankPatient, blank), true);
});
test("m4 CPR timers wall-clock deadlines + catch-up (source)", () => {
  const e = src("app/(tabs)/emergency.tsx");
  assert.match(e, /cprDeadlineRef\.current = now \+ CPR_CYCLE_SECS \* 1000/);
  assert.match(e, /epiDeadlineRef\.current = now \+ epiIntervalRef\.current \* 1000/);
  assert.match(e, /Math\.floor\(\(now - cprDeadlineRef\.current\)/);
  assert.doesNotMatch(e, /prev <= 1/);
});
test("m5 I/O + drain add gated on load, load merges (source)", () => {
  const t = src("app/tool/[id].tsx");
  assert.match(t, /if\(!ioLoaded\)\{ setIoEntryError\("Chart is still loading/);
  assert.match(t, /storedEntries\.filter/);
  const d = src("components/cardiac/DrainTracker.tsx");
  assert.match(d, /if \(!loaded\) \{ setEntryError\("Chart is still loading/);
});

// ── SIPA verification (Acker 2015) ────────────────────────────────
test("SIPA thresholds in tool match Acker 2015 (4-6:1.22, 7-12:1.0, 13-16:0.9, outside null)", () => {
  const t = src("app/tool/[id].tsx");
  assert.match(t, /if \(ageMonths < 48 \|\| ageMonths >= 204\) return null;/);
  assert.match(t, /if \(ageMonths < 84\) return 1\.22;/);
  assert.match(t, /if \(ageMonths < 156\) return 1\.0;/);
  assert.match(t, /return 0\.9;/);
  // extreme-vitals override still fires on peri-arrest combos, normals null
  assert.equal(PL.sipaExtremeVitals(30, 260, 5).level, "red");
  assert.equal(PL.sipaExtremeVitals(100, 110, 5), null);
  assert.equal(PL.sipaExtremeVitals(130, 110, 5)?.level, "amber");
  assert.match(t, /SIPA below age threshold \(ratio only/);
});

// ── VentSim / CardiacSim physiology probes ────────────────────────
test("VentSim: dissociation curve, FiO2/rate monotonicity, pressure-mode Pinsp above PEEP", () => {
  assert.equal(VS.spo2FromPao2(26.6), 50, "P50 anchor");
  assert.ok(VS.spo2FromPao2(60) > VS.spo2FromPao2(40));
  const c = VS.VENT_CASES[0];
  const base = VS.initialVentState(c);
  const lo = VS.computeVent(c, { ...base, settings: { ...base.settings, fio2: 0.3 } });
  const hi = VS.computeVent(c, { ...base, settings: { ...base.settings, fio2: 0.9 } });
  assert.ok(hi.pao2 > lo.pao2 && hi.spo2 >= lo.spo2, "FiO2 up -> PaO2 up");
  const slow = VS.computeVent(c, { ...base, settings: { ...base.settings, rate: 15 } });
  const fast = VS.computeVent(c, { ...base, settings: { ...base.settings, rate: 35 } });
  assert.ok(fast.paco2 < slow.paco2, "rate up -> PaCO2 down");
  const pc = VS.computeVent(c, { ...base, settings: { ...base.settings, mode: "pressure", pinsp: 12, peep: 6 } });
  assert.equal(pc.pip, 18, "Ppeak = Pinsp + PEEP (Hamilton convention)");
  assert.ok(pc.pplat <= pc.pip && pc.driving >= 0);
});
test("CardiacSim VIS formula + pressure consistency (source-traced coefficients)", () => {
  const s = src("lib/cardiacSim.ts");
  // Gaies VIS: dopa + dobu + 100 epi + 10 milrinone + 10000 vasopressin(u/kg/min) + 100 norepi
  assert.match(s, /100 \* \(d\.epinephrine \?\? 0\)/);
  assert.match(s, /10 \* \(d\.milrinone \?\? 0\)/);
  assert.match(s, /10000 \* \(d\.vasopressin \?\? 0\)/);
  assert.match(s, /100 \* \(d\.norepinephrine \?\? 0\)/);
  assert.match(s, /26\.6 \* Math\.pow\(s \/ \(1 - s\), 1 \/ 2\.7\)/, "inverse Hill P50 26.6");
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
