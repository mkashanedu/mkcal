/**
 * Re-audit 3-2 regression tests — FIX LOOP 4B (emergency/DoseCheck).
 * Every probe from reaudit3-2.md (W1-W3, M1-M3, m1-m5; 0 critical)
 * against compiled libs, the real dataset, and UI source.
 * Run: node tests/audit-reaudit3-2.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-reaudit32-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/doseCheck.ts", "lib/phoenix.ts", "lib/pews.ts", "lib/drainTracker.ts",
  "constants/allDrugs.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const { checkPreparedDose, allowedDosesPerDay } = R("lib/doseCheck.js");
const { scorePhoenix } = R("lib/phoenix.js");
const { scorePews, PEWS_AGE_BANDS } = R("lib/pews.js");
const { drainWindowSums } = R("lib/drainTracker.js");
const { DRUGS } = R("constants/allDrugs.js");
const src = (p) => readFileSync(join(appDir, p), "utf8");

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}

// ── W1 drain bound weight authoritative (UI source + lib alert) ───────
test("W1 drain alerts divide by boundWeight; weight field locked; cleared field still warns", () => {
  const s = src("components/cardiac/DrainTracker.tsx");
  assert.match(s, /const alertWeightKg = entries\.length > 0 && boundWeightKg > 0 \? boundWeightKg : weightKg;/);
  assert.match(s, /drainWindowSums\([\s\S]*?alertWeightKg,/);
  assert.match(s, /editable=\{!labelLocked\}/); // label AND weight inputs
  assert.equal((s.match(/editable=\{!labelLocked\}/g) || []).length, 2);
  // mismatch warning no longer requires a non-empty field (clear = warn)
  assert.match(s, /const weightMismatch = entries\.length > 0 && boundWeight !== "" && boundWeight !== weight;/);
  assert.match(s, /still use the BOUND/);
  assert.match(s, /alertWeightKg > 0 && windows\.level === "red"/);
  assert.ok(!/weightKg > 0 && windows\.level/.test(s), "alert gate still on editable weight");
  // the alert itself: red at bound 10 kg stays red (lib given bound weight)
  const now = 100_000_000;
  const entries = [{ volumeMl: 60, atMs: now - 100 * 60000 }, { volumeMl: 60, atMs: now - 90 * 60000 }];
  assert.equal(drainWindowSums(entries, now, 10).level, "red");
});

// ── W2 Phoenix SF/PF vs SpO2 cross-check ──────────────────────────────
const phxAllNormal = {
  ageMonths: 36, suspectedInfection: true, support: "imv", vasoactiveCount: 0,
  lactate: 1, map: 70, platelets: 300, inr: 1.0, dDimer: 0.5, fibrinogen: 300,
  gcs: 15, fixedBilateralPupils: false,
};
test("W2 SF 500 + SpO2 60 and PF 500 + SpO2 60: incomplete, never green-complete", () => {
  for (const extra of [{ sfRatio: 500, spo2: 60 }, { pfRatio: 500, spo2: 60 }]) {
    const r = scorePhoenix({ ...phxAllNormal, ...extra });
    assert.equal(r.complete, false, JSON.stringify(extra));
    assert.ok(r.unmeasured.some((u) => /oxygenation/.test(u)), r.unmeasured.join(","));
    assert.ok(r.notes.some((n) => /contradicts the entered SpO/.test(n)), r.notes.join(" | "));
  }
  // consistent pairs still score/complete
  const okSf = scorePhoenix({ ...phxAllNormal, sfRatio: 150, spo2: 95 }); // FiO2 0.63
  assert.equal(okSf.respiratory, 2); assert.equal(okSf.complete, true);
  const airSf = scorePhoenix({ ...phxAllNormal, sfRatio: 462, spo2: 97 }); // FiO2 0.21
  assert.equal(airSf.complete, true);
  const okPf = scorePhoenix({ ...phxAllNormal, pfRatio: 450, spo2: 98 });
  assert.equal(okPf.complete, true);
  const lowPfHiSpo2 = scorePhoenix({ ...phxAllNormal, pfRatio: 50, spo2: 99 });
  assert.equal(lowPfHiSpo2.complete, false);
});

// ── W3 PEWS apnoea / contradictory RR ─────────────────────────────────
const band26 = PEWS_AGE_BANDS.find((x) => x.key === "2-6");
const pewsBase = { band: band26, behaviour: 0, cvDescriptor: 0, hr: 110, effort: "none", grunting: false, o2Score: 0, nebulisersQ15: false, persistentVomiting: false };
test("W3 RR 0 no-WOB is red respiratory 3, never complete green 0", () => {
  const r = scorePews({ ...pewsBase, rr: 0 });
  assert.equal(r.respiratory, 3);
  assert.equal(r.band, "red");
  assert.equal(r.anyCategory3, true);
  assert.ok(r.warnings.some((w) => /apnoea/i.test(w)), r.warnings.join(" | "));
  assert.ok(!r.actions.some((a) => /routine observations/.test(a)));
  assert.equal(scorePews({ ...pewsBase, rr: 5 }).band, "red");
});
test("W3 RR well below low limit without WOB: incomplete + amber floor + warning; normal RR green complete", () => {
  const r = scorePews({ ...pewsBase, rr: 15 }); // low limit 25, >=5 below
  assert.equal(r.complete, false);
  assert.notEqual(r.band, "green");
  assert.ok(r.warnings.some((w) => /contradictory/i.test(w)));
  const withWob = scorePews({ ...pewsBase, rr: 15, effort: "retractions" });
  assert.equal(withWob.respiratory, 3); assert.equal(withWob.band, "red");
  const normal = scorePews({ ...pewsBase, rr: 25 });
  assert.equal(normal.complete, true); assert.equal(normal.band, "green"); assert.equal(normal.total, 0);
  const ui = src("components/features/PewsTool.tsx");
  assert.match(ui, /result\.complete/);
  assert.match(ui, /result\?\.warnings/); // loop6B: result null until age band chosen
});

// ── M1 defib cap-note all lines/weights ───────────────────────────────
test("M1 capNoteFor per J/kg line in emergency + sheet; RhythmLibrary SVT max 200 J", () => {
  const em = src("app/(tabs)/emergency.tsx");
  for (const j of [1, 2, 4, 10]) assert.ok(em.includes(`capNoteFor(${j})`), `emergency capNoteFor(${j})`);
  assert.match(em, /const capNoteFor = \(jPerKg: number\) => jPerKg \* weightKg > 200/);
  assert.ok(!/const capNote = 2 \* weightKg > 200/.test(em), "old >100 kg-only note remains");
  // every shock line carries a note: vf x3, postop, sync, torsades x2
  assert.ok((em.match(/capNoteFor\(/g) || []).length >= 9, "shock lines missing cap notes");
  const sheet = src("app/emergency-sheet.tsx");
  for (const j of [1, 2, 4, 10]) assert.ok(sheet.includes(`capNoteFor(${j})`), `sheet capNoteFor(${j})`);
  const rl = src("components/study/RhythmLibrary.tsx");
  assert.match(rl, /synchronised cardioversion 0\.5–1 J\/kg, then 2 J\/kg \(max 200 J adult max\)/);
  // numeric sanity at 60 kg: 4 and 10 J/kg cap, 2 does not
  const note = (j, w) => j * w > 200;
  assert.deepEqual([note(2, 60), note(4, 60), note(10, 60), note(10, 21), note(4, 50)], [false, true, true, true, false]);
});

// ── M2 daily-only cap warning ─────────────────────────────────────────
test("M2 daily-only-cap per-dose pass warns; single-cap pass does not; dataset census", () => {
  const row = { min: 50, max: 100, unit: "mg", perKg: true, route: "PO", doseBasis: "per-dose", maxDailyDose_num: 30000 };
  const r = checkPreparedDose({ row, preparedDose: 10000, preparedUnit: "mg", weightKg: 100, ageMonths: 180, routePrepared: "PO" });
  assert.equal(r.verdict, "pass");
  assert.ok(r.reasons.some((x) => /Only a DAILY maximum cap/.test(x)), r.reasons.join(" | "));
  const single = checkPreparedDose({ row: { ...row, maxSingleDose_num: 10000 }, preparedDose: 10000, preparedUnit: "mg", weightKg: 100, ageMonths: 180, routePrepared: "PO" });
  assert.equal(single.verdict, "pass");
  assert.ok(!single.reasons.some((x) => /Only a DAILY/.test(x)));
  let n = 0;
  for (const d of DRUGS) for (const rw of d.doses) {
    if (rw.doseBasis !== "per-dose" || rw.perKg !== true) continue;
    const dailyOnly = (rw.maxDailyDose_num !== undefined || rw.maxDailyDosePerKg_num !== undefined) &&
      rw.maxSingleDose_num === undefined && rw.adultMaxDose_num === undefined && !(rw.ageSpecificMaxDose?.length);
    if (!dailyOnly) continue;
    const dose = (rw.max ?? rw.value) * 100;
    if (!Number.isFinite(dose) || dose <= 0) continue;
    const res = checkPreparedDose({ row: { ...rw, unit: rw.unit.split("/")[0].trim() }, preparedDose: dose, preparedUnit: rw.unit.split("/")[0].trim(), weightKg: 100, ageMonths: 180, routePrepared: rw.route, cumulativeAlreadyGiven: 0 });
    if (res.verdict === "pass") { n++; assert.ok(res.reasons.some((x) => /Only a DAILY maximum cap/.test(x)), `${d.name} daily-only pass without warning`); }
  }
  assert.ok(n >= 5, `daily-only passes checked: ${n}`);
});

// ── M3 plausibility warn tier ─────────────────────────────────────────
test("M3 10.5 kg @2 mo and 18 kg @216 mo pass WITH warning; normal pair no warning", () => {
  const row = { min: 10, max: 15, unit: "mg", perKg: true, route: "PO", doseBasis: "per-dose", maxSingleDose_num: 100000 };
  const a = checkPreparedDose({ row, preparedDose: 150, preparedUnit: "mg", weightKg: 10.5, ageMonths: 2, routePrepared: "PO" });
  assert.equal(a.verdict, "pass");
  assert.ok(a.reasons.some((x) => /unusual for age/.test(x)), a.reasons.join(" | "));
  const b = checkPreparedDose({ row, preparedDose: 200, preparedUnit: "mg", weightKg: 18, ageMonths: 216, routePrepared: "PO" });
  assert.equal(b.verdict, "pass");
  assert.ok(b.reasons.some((x) => /unusual for age/.test(x)));
  const c = checkPreparedDose({ row, preparedDose: 150, preparedUnit: "mg", weightKg: 10, ageMonths: 24, routePrepared: "PO" });
  assert.equal(c.verdict, "pass");
  assert.ok(!c.reasons.some((x) => /unusual for age/.test(x)));
});

// ── m1 invalid structured caps ────────────────────────────────────────
test("m1 NaN/negative caps (single, daily, cumulative, age-specific) cannot-verify", () => {
  const base = { min: 10, max: 15, unit: "mg", perKg: true, route: "PO", doseBasis: "per-dose" };
  const inp = { preparedDose: 150, preparedUnit: "mg", weightKg: 10, ageMonths: 60, routePrepared: "PO", cumulativeAlreadyGiven: 0 };
  for (const bad of [
    { maxSingleDose_num: NaN }, { maxSingleDose_num: -5 }, { adultMaxDose_num: NaN },
    { maxDailyDose_num: NaN }, { maxDailyDosePerKg_num: Infinity },
    { maxCumulativeDose_num: NaN }, { minSingleDose_num: NaN },
    { ageSpecificMaxDose: [{ label: "x", maxDose: NaN }] },
    { minAgeMonths: NaN },
  ]) {
    const r = checkPreparedDose({ ...inp, row: { ...base, ...bad } });
    assert.equal(r.verdict, "cannot-verify", JSON.stringify(bad));
    assert.ok(!r.reasons.some((x) => /≤ NaN|NaN mg total/.test(x)));
  }
  // valid caps still pass
  assert.equal(checkPreparedDose({ ...inp, row: { ...base, maxSingleDose_num: 1000 } }).verdict, "pass");
});

// ── m2 frequency parser ───────────────────────────────────────────────
test("m2 weekly frequencies null; word ranges parse both ends; dataset weekly rows never daily", () => {
  assert.equal(allowedDosesPerDay("twice weekly"), null);
  assert.equal(allowedDosesPerDay("three times weekly"), null);
  assert.equal(allowedDosesPerDay("once weekly"), null);
  assert.deepEqual(allowedDosesPerDay("Once daily to twice daily"), [1, 2]);
  assert.deepEqual(allowedDosesPerDay("three to four times daily"), [3, 4]);
  assert.deepEqual(allowedDosesPerDay("once daily to three times daily"), [1, 2, 3]);
  assert.deepEqual(allowedDosesPerDay("2-3 times daily"), [2, 3]);
  assert.deepEqual(allowedDosesPerDay("every 8 hours"), [3]);
  for (const d of DRUGS) for (const rw of d.doses) {
    if (rw.frequency && /weekly|times?\s+(a\s+)?week|every\s+\d+(\s*-\s*\d+)?\s*weeks?\b/i.test(rw.frequency))
      assert.equal(allowedDosesPerDay(rw.frequency), null, `${d.name}: ${rw.frequency}`);
  }
});

// ── m3 PEWS descriptor validation ─────────────────────────────────────
test("m3 PEWS NaN/-5/99 descriptors: incomplete, finite total, warning", () => {
  for (const bad of [{ behaviour: NaN }, { behaviour: -5 }, { cvDescriptor: 99 }, { o2Score: 99 }, { o2Score: 1.5 }]) {
    const r = scorePews({ ...pewsBase, rr: 25, ...bad });
    assert.equal(r.complete, false, JSON.stringify(bad));
    assert.ok(Number.isFinite(r.total) && r.total >= 0 && r.total <= 13, `total ${r.total}`);
    assert.ok(r.warnings.length > 0);
  }
});

// ── m4 one-sided absolute band ────────────────────────────────────────
test("m4 ceiling-only absolute band cannot pass infant; lower-bounded band still works", () => {
  const row = { value: 60, unit: "mg", perKg: false, route: "PO", doseBasis: "per-day", frequency: "Once daily" };
  const inp = { preparedDose: 60, preparedUnit: "mg", weightKg: 3, ageMonths: 2, routePrepared: "PO", dosesPerDay: 1 };
  assert.equal(checkPreparedDose({ ...inp, row: { ...row, maxAgeMonths: 216 } }).verdict, "cannot-verify");
  assert.equal(checkPreparedDose({ ...inp, row: { ...row, maxWeightKg: 150 } }).verdict, "cannot-verify");
  assert.equal(checkPreparedDose({ ...inp, row: { ...row, minAgeMonths: 72 }, weightKg: 25, ageMonths: 96 }).verdict, "pass");
  assert.equal(checkPreparedDose({ ...inp, row: { ...row, minWeightKg: 20 }, weightKg: 25, ageMonths: 96 }).verdict, "pass");
});

// ── m5 drain storage/future entries ───────────────────────────────────
test("m5 drain lib counts excluded future/negative entries; UI discards+shows, delete-last clears weight", () => {
  const now = 100_000_000;
  const r = drainWindowSums([
    { volumeMl: 50, atMs: now - 60000 },
    { volumeMl: -20, atMs: now - 60000 },
    { volumeMl: 500, atMs: now + 3600000 },
    { volumeMl: NaN, atMs: now },
  ], now, 10);
  assert.equal(r.excludedEntries, 3);
  assert.equal(r.worst60MlPerKg, 5);
  assert.equal(drainWindowSums([{ volumeMl: 10, atMs: now }], now, 10).excludedEntries, 0);
  const s = src("components/cardiac/DrainTracker.tsx");
  assert.match(s, /e\.volume > 0/);
  assert.match(s, /e\.atMs <= now/);
  assert.match(s, /discardedEntries/);
  assert.match(s, /windows\.excludedEntries/);
  assert.match(s, /next\.length === 0 && prev\.length > 0/);
});

const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(results.join("\n"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
