/**
 * Re-audit 2-2 regression tests — FIX LOOP 3B (emergency/DoseCheck).
 * Every probe from reaudit2-2-emergency.md (C1, W1-W2, M1-M5, m1-m3)
 * against compiled libs AND the real dataset. Run:
 *   node tests/audit-reaudit2-2.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-reaudit22-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/doseCheck.ts", "lib/phoenix.ts", "lib/pews.ts", "lib/drainTracker.ts",
  "lib/toxCalc.ts", "constants/allDrugs.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const { checkPreparedDose, allowedDosesPerDay } = R("lib/doseCheck.js");
const { scorePhoenix } = R("lib/phoenix.js");
const { scorePews, PEWS_AGE_BANDS } = R("lib/pews.js");
const { drainWindowSums } = R("lib/drainTracker.js");
const TC = R("lib/toxCalc.js");
const { DRUGS } = R("constants/allDrugs.js");
const src = (p) => readFileSync(join(appDir, p), "utf8");

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}

// ── C1 absolute per-day (and any non-perKg) rows never pass unbanded ──
test("C1 census: every non-perKg row at 3 kg/2 mo is cannot-verify or fail, never pass", () => {
  let nonPerKg = 0, absPerDay = 0, passes = [];
  for (const d of DRUGS) for (const r of d.doses) {
    if (r.perKg === true) continue;
    nonPerKg++;
    if (r.doseBasis === "per-day") absPerDay++;
    const dose = r.max ?? r.value ?? r.min;
    if (dose === undefined) continue;
    const allowed = r.doseBasis === "per-day" ? allowedDosesPerDay(r.frequency) : null;
    for (const ageMonths of [2, undefined]) {
      const res = checkPreparedDose({
        row: { ...r, unit: r.unit.split("/")[0].trim() },
        preparedDose: allowed ? dose / allowed[0] : dose,
        preparedUnit: r.unit.split("/")[0].trim(),
        weightKg: 3, ageMonths, routePrepared: r.route,
        dosesPerDay: allowed ? allowed[0] : undefined,
      });
      if (res.verdict === "pass") passes.push(`${d.name} ${r.doseBasis} ${dose} ${r.unit} age=${ageMonths}`);
    }
  }
  assert.ok(absPerDay >= 15, `expected ~17 absolute per-day rows after 3A containment (was ~37), got ${absPerDay}`);
  assert.deepEqual(passes, [], `absolute rows passing for infant: ${passes.join("; ")}`);
  assert.ok(nonPerKg > 200);
});
test("C1 named probes: amphetamine/fluoxetine/minoxidil absolute per-day cannot pass at 3 kg", () => {
  for (const [name, dose] of [["Amphetamine", 60], ["Fluoxetine Hydrochloride", 30], ["Minoxidil", 40], ["Sertraline", 25], ["Risperidone", 0.5], ["Lansoprazole", 15]]) {
    const d = DRUGS.find((x) => x.name === name);
    assert.ok(d, name);
    const r = d.doses.find((x) => (x.doseBasis === "per-day" || x.doseBasis === "non-calculable") && x.perKg !== true && /\/day/.test(x.unit));
    assert.ok(r, `${name} absolute per-day row`);
    const allowed = allowedDosesPerDay(r.frequency);
    const res = checkPreparedDose({
      row: { ...r, unit: r.unit.split("/")[0].trim() },
      preparedDose: allowed ? dose / allowed[0] : dose,
      preparedUnit: r.unit.split("/")[0].trim(),
      weightKg: 3, ageMonths: 2, routePrepared: r.route,
      dosesPerDay: allowed ? allowed[0] : undefined,
    });
    assert.notEqual(res.verdict, "pass", `${name} ${dose} passed for 3 kg infant`);
  }
});
test("C1 banded absolute row: passes only inside its band, fails outside, cannot without age", () => {
  const row = { value: 10, unit: "mg", perKg: false, route: "PO", doseBasis: "per-day", frequency: "Once daily", minAgeMonths: 72 };
  const base = { row, preparedDose: 10, preparedUnit: "mg", weightKg: 25, routePrepared: "PO", dosesPerDay: 1 };
  assert.equal(checkPreparedDose({ ...base, ageMonths: 96 }).verdict, "pass");
  assert.equal(checkPreparedDose({ ...base, ageMonths: 24, weightKg: 12 }).verdict, "fail");
  assert.equal(checkPreparedDose(base).verdict, "cannot-verify");
  const wRow = { ...row, minAgeMonths: undefined, minWeightKg: 40 };
  assert.equal(checkPreparedDose({ ...base, row: wRow, weightKg: 50, ageMonths: 180 }).verdict, "pass");
  assert.equal(checkPreparedDose({ ...base, row: wRow, weightKg: 20, ageMonths: 120 }).verdict, "fail");
});

// ── W1 Phoenix SF-invalid is unmeasured, never green-complete ─────────
const phxAllNormal = {
  ageMonths: 36, suspectedInfection: true, support: "imv", vasoactiveCount: 0,
  lactate: 1, map: 70, platelets: 300, inr: 1.0, dDimer: 0.5, fibrinogen: 300,
  gcs: 15, fixedBilateralPupils: false,
};
test("W1 SF 150 with SpO2 blank: respiratory 0 but complete=false, oxygenation unmeasured", () => {
  const r = scorePhoenix({ ...phxAllNormal, sfRatio: 150 });
  assert.equal(r.respiratory, 0);
  assert.equal(r.complete, false);
  assert.ok(r.unmeasured.some((u) => /oxygenation/.test(u)), r.unmeasured.join(","));
});
test("W1 SF 150 with SpO2 >97: ignored AND unmeasured; SpO2 95 scores sepsis", () => {
  const hi = scorePhoenix({ ...phxAllNormal, sfRatio: 150, spo2: 99 });
  assert.equal(hi.respiratory, 0);
  assert.equal(hi.complete, false);
  const ok = scorePhoenix({ ...phxAllNormal, sfRatio: 150, spo2: 95 });
  assert.equal(ok.respiratory, 2);
  assert.equal(ok.sepsis, true);
  assert.equal(ok.complete, true);
});
test("W1 valid PF alone still completes; implausible SF alone does not", () => {
  assert.equal(scorePhoenix({ ...phxAllNormal, pfRatio: 450 }).complete, true);
  const bad = scorePhoenix({ ...phxAllNormal, sfRatio: 9999, spo2: 95 });
  assert.equal(bad.complete, false);
});

// ── W2 drain any-window alerts (late-charted red hour) ────────────────
test("W2 60+60 mL at 10 kg charted 90-100 min ago alerts red (any window)", () => {
  const now = 100_000_000;
  const entries = [
    { volumeMl: 60, atMs: now - 100 * 60000 },
    { volumeMl: 60, atMs: now - 90 * 60000 },
  ];
  const r = drainWindowSums(entries, now, 10);
  assert.equal(r.level, "red");
  assert.equal(r.worst60MlPerKg, 12);
  assert.equal(r.sum60MlPerKg, 0); // trailing display stays honest
  assert.equal(r.worst60EndMs, now - 90 * 60000);
});
test("W2 any-window amber; spread-out losses do not alert; future entries ignored", () => {
  const now = 100_000_000;
  assert.equal(drainWindowSums([{ volumeMl: 55, atMs: now - 300 * 60000 }], now, 10).level, "amber");
  const spread = [0, 70, 140, 210].map((m) => ({ volumeMl: 30, atMs: now - m * 60000 }));
  assert.equal(drainWindowSums(spread, now, 10).level, "none");
  assert.equal(drainWindowSums([{ volumeMl: 500, atMs: now + 60000 }], now, 10).level, "none");
  const four = [0, 1, 2, 3].map(() => ({ volumeMl: 30, atMs: now - 50 * 60000 }));
  assert.equal(drainWindowSums(four, now, 10).level, "red");
});

// ── M1 uncapped per-dose pass carries the no-cap warning ──────────────
test("M1 uncapped row pass at 100 kg warns no adult max on record; capped row does not", () => {
  const uncapped = { min: 10, max: 15, unit: "mg", perKg: true, route: "PO", doseBasis: "per-dose" };
  const r = checkPreparedDose({ row: uncapped, preparedDose: 1500, preparedUnit: "mg", weightKg: 100, ageMonths: 180, routePrepared: "PO" });
  assert.equal(r.verdict, "pass");
  assert.ok(r.reasons.some((x) => /No adult\/maximum cap on record/.test(x)), r.reasons.join(" | "));
  const capped = { ...uncapped, adultMaxDose_num: 1000 };
  const r2 = checkPreparedDose({ row: capped, preparedDose: 1000, preparedUnit: "mg", weightKg: 100, ageMonths: 180, routePrepared: "PO" });
  assert.equal(r2.verdict, "pass");
  assert.ok(!r2.reasons.some((x) => /No adult\/maximum cap/.test(x)));
  // dataset census: uncapped per-dose per-kg rows exist and all warn
  let n = 0;
  for (const d of DRUGS) for (const row of d.doses) {
    if (row.doseBasis !== "per-dose" || row.perKg !== true) continue;
    if (row.maxSingleDose_num !== undefined || row.adultMaxDose_num !== undefined ||
        row.maxDailyDose_num !== undefined || row.maxDailyDosePerKg_num !== undefined ||
        row.maxCumulativeDose_num !== undefined || (row.ageSpecificMaxDose?.length)) continue;
    const dose = (row.max ?? row.value) * 100;
    if (!Number.isFinite(dose) || dose <= 0) continue;
    const res = checkPreparedDose({ row: { ...row, unit: row.unit.split("/")[0].trim() }, preparedDose: dose, preparedUnit: row.unit.split("/")[0].trim(), weightKg: 100, ageMonths: 180, routePrepared: row.route, cumulativeAlreadyGiven: 0 });
    if (res.verdict === "pass") { n++; assert.ok(res.reasons.some((x) => /No adult\/maximum cap/.test(x)), `${d.name} uncapped pass without warning`); }
  }
  assert.ok(n > 50, `uncapped passes checked: ${n}`);
});

// ── M2 drain binding UI (source) ──────────────────────────────────────
test("M2 drain: label locked with entries, new patient clears weight, dates shown, stale warning", () => {
  const s = src("components/cardiac/DrainTracker.tsx");
  assert.match(s, /editable=\{!labelLocked\}/);
  assert.match(s, /Label locked to/);
  assert.match(s, /setWeight\(""\);/);
  assert.match(s, /formatDateTime\(entry\.atMs\)/);
  assert.match(s, /previous day/);
  assert.match(s, /worst60MlPerKg/);
  assert.match(s, /confirm the surgeon was informed/);
});

// ── M3 PEWS extras completeness ───────────────────────────────────────
test("M3 PEWS incomplete until both +2 extras assessed; assessed-no completes", () => {
  const b = PEWS_AGE_BANDS.find((x) => x.key === "2-6");
  const base = { band: b, behaviour: 0, cvDescriptor: 0, hr: 110, rr: 25, effort: "none", grunting: false, o2Score: 0 };
  assert.equal(scorePews(base).complete, false);
  assert.equal(scorePews({ ...base, nebulisersQ15: false }).complete, false);
  assert.equal(scorePews({ ...base, nebulisersQ15: null, persistentVomiting: false }).complete, false);
  const done = scorePews({ ...base, nebulisersQ15: false, persistentVomiting: false });
  assert.equal(done.complete, true);
  assert.equal(done.total, 0);
  assert.equal(scorePews({ ...base, nebulisersQ15: true, persistentVomiting: true }).total, 4);
  const ui = src("components/features/PewsTool.tsx");
  assert.match(ui, /useState<boolean \| null>\(null\)/);
  assert.match(ui, /not assessed/);
  assert.ok(!ui.includes("useState(false)"), "extras still default false");
});

// ── M4 sync cardioversion cap + labels ────────────────────────────────
test("M4 sync capped at 200 J in emergency + sheet; cap labelled; RhythmLibrary cap note", () => {
  for (const f of ["app/(tabs)/emergency.tsx", "app/emergency-sheet.tsx"]) {
    const s = src(f);
    assert.match(s, /syncSub\s*[:=]\s*Math\.min\(roundSmallDose\(2 \* weightKg\), 200\)/, f); // loop5B m5
    assert.match(s, /sync1stHi:\s*Math\.min|sync1stHi = Math\.min/, f);
    assert.ok(!/sync2 = \+\(2 \* weightKg\)\.toFixed\(0\);/.test(s), `${f} pathway sync uncapped`);
  }
  const em = src("app/(tabs)/emergency.tsx");
  assert.match(em, /max 200 J adult max/);
  assert.match(em, /capped at 200 J adult max/); // reaudit3-2 M1: per-line capNoteFor wording
  assert.match(em, /Synchronized cardioversion .*max 200 J/);
  const rl = src("components/study/RhythmLibrary.tsx");
  assert.ok(!/\(max 10 J\/kg\)/.test(rl), "RhythmLibrary still bare max 10 J/kg");
  assert.match(rl, /capped at 200 J adult max/);
});

// ── M5 weight-for-age plausibility ────────────────────────────────────
test("M5 150 kg at 2 mo and 0.3 kg at 216 mo cannot pass; plausible pairs pass; no-age pass warns", () => {
  const row = { min: 10, max: 15, unit: "mg", perKg: true, route: "PO", doseBasis: "per-dose", maxSingleDose_num: 100000 };
  assert.equal(checkPreparedDose({ row, preparedDose: 1500, preparedUnit: "mg", weightKg: 150, ageMonths: 2, routePrepared: "PO" }).verdict, "cannot-verify");
  assert.equal(checkPreparedDose({ row, preparedDose: 4, preparedUnit: "mg", weightKg: 0.3, ageMonths: 216, routePrepared: "PO" }).verdict, "cannot-verify");
  assert.equal(checkPreparedDose({ row, preparedDose: 150, preparedUnit: "mg", weightKg: 10, ageMonths: 24, routePrepared: "PO" }).verdict, "pass");
  assert.equal(checkPreparedDose({ row, preparedDose: 600, preparedUnit: "mg", weightKg: 60, ageMonths: 180, routePrepared: "PO" }).verdict, "pass");
  const noAge = checkPreparedDose({ row, preparedDose: 150, preparedUnit: "mg", weightKg: 10, routePrepared: "PO" });
  assert.equal(noAge.verdict, "pass");
  assert.ok(noAge.reasons.some((x) => /Age not entered/.test(x)));
});

// ── m1 unknown basis / m2 charcoal >18 / m3 vaso >6 ───────────────────
test("m1 unknown doseBasis cannot-verify (weekly row never passes)", () => {
  const row = { value: 10, unit: "mg", perKg: true, route: "PO", doseBasis: "weekly" };
  assert.equal(checkPreparedDose({ row, preparedDose: 100, preparedUnit: "mg", weightKg: 10, ageMonths: 60, routePrepared: "PO" }).verdict, "cannot-verify");
});
test("m2 charcoal age >18: no dose, UI says adult band not covered (not 'Age needed')", () => {
  assert.equal(TC.charcoalDose(70, 25), null);
  assert.equal(TC.charcoalDose(70, 18).grams, 70);
  const s = src("app/(tabs)/toxicology.tsx");
  assert.match(s, /Adult — not covered/);
  assert.match(s, /adult charcoal band is not covered/);
});
test("m3 Phoenix vasoactiveCount >6 caps at 2 points, not ignored to 0", () => {
  const r = scorePhoenix({ ...phxAllNormal, pfRatio: 450, vasoactiveCount: 9 });
  assert.equal(r.cardiovascular, 2);
  assert.ok(r.notes.some((n) => /capped at 2 points/.test(n)));
  assert.equal(scorePhoenix({ ...phxAllNormal, pfRatio: 450, vasoactiveCount: -1 }).cardiovascular, 0);
  assert.equal(scorePhoenix({ ...phxAllNormal, pfRatio: 450, vasoactiveCount: 2.5 }).complete, false);
});

const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(results.join("\n"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
