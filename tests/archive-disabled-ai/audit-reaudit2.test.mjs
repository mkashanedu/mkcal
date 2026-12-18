/**
 * Re-audit 2 regression tests — FIX LOOP 2B (emergency/doseCheck).
 * Every probe from reaudit2-emergency.md + reaudit4 torsades critical,
 * against compiled libs AND the real dataset. Run:
 *   node tests/audit-reaudit2.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-reaudit2-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/doseCheck.ts", "lib/phoenix.ts", "lib/pews.ts", "lib/scores.ts",
  "lib/toxCalc.ts", "lib/doseChart.ts", "constants/allDrugs.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const { checkPreparedDose, allowedDosesPerDay } = R("lib/doseCheck.js");
const { scorePhoenix } = R("lib/phoenix.js");
const { scorePews, PEWS_AGE_BANDS } = R("lib/pews.js");
const { bpClass13Plus } = R("lib/scores.js");
const TC = R("lib/toxCalc.js");
const { buildDoseChart } = R("lib/doseChart.js");
const { DRUGS } = R("constants/allDrugs.js");
const src = (p) => readFileSync(join(appDir, p), "utf8");

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}
const rowOf = (drugName, pred) => {
  const d = DRUGS.find((x) => x.name === drugName);
  assert.ok(d, `drug ${drugName} not found`);
  const r = d.doses.find(pred);
  assert.ok(r, `row not found for ${drugName}`);
  return { ...r, unit: r.unit.split("/")[0].trim() };
};

// ── R2-1 fixed rows can never pass (real dataset) ─────────────────────
test("R2-1 all fixed rows cannot-verify; adult fixed dose never passes for infant", () => {
  let fixed = 0;
  for (const d of DRUGS) for (const r of d.doses) {
    if (r.doseBasis !== "fixed") continue;
    fixed++;
    const dose = r.value ?? r.min ?? r.max;
    if (dose === undefined) continue;
    const res = checkPreparedDose({
      row: { ...r, unit: r.unit.split("/")[0].trim() },
      preparedDose: dose, preparedUnit: r.unit.split("/")[0].trim(),
      weightKg: 3, ageMonths: 2, routePrepared: r.route,
    });
    assert.equal(res.verdict, "cannot-verify", `${d.name} fixed row passed/failed instead of cannot-verify`);
  }
  assert.ok(fixed >= 100, `expected ~108 fixed rows after 3A containment (was ~191), got ${fixed}`);
  for (const [name, dose] of [["Metformin", 500], ["Albendazole", 400], ["Loratadine", 10]]) {
    const d = DRUGS.find((x) => x.name === name);
    if (!d) continue;
    const r = d.doses.find((x) => x.doseBasis === "fixed");
    if (!r) continue;
    const res = checkPreparedDose({ row: { ...r, unit: r.unit.split("/")[0].trim() }, preparedDose: dose, preparedUnit: r.unit.split("/")[0].trim(), weightKg: 3, ageMonths: 2, routePrepared: r.route });
    assert.equal(res.verdict, "cannot-verify", `${name} ${dose} passed for 3 kg infant`);
  }
});

// ── R2-2 per-day frequency enforcement (real methylprednisolone row) ──
test("R2-2 methylprednisolone q12h: doses/day=1 or 0.5 cannot pass whole daily total", () => {
  const row = rowOf("Methylprednisolone", (r) => r.doseBasis === "per-day");
  const base = { row, preparedDose: 20, preparedUnit: "mg", weightKg: 10, ageMonths: 60, routePrepared: row.route }; // loop8A: row gated >=12 mo
  assert.equal(checkPreparedDose(base).verdict, "cannot-verify");
  assert.equal(checkPreparedDose({ ...base, dosesPerDay: 2 }).verdict, "fail");
  assert.equal(checkPreparedDose({ ...base, dosesPerDay: 1 }).verdict, "cannot-verify");
  assert.equal(checkPreparedDose({ ...base, dosesPerDay: 0.5 }).verdict, "cannot-verify");
  assert.equal(checkPreparedDose({ ...base, dosesPerDay: 3 }).verdict, "cannot-verify");
  assert.equal(checkPreparedDose({ ...base, preparedDose: 10, dosesPerDay: 2 }).verdict, "pass");
});
test("R2-2 frequency parser covers dataset forms; unparseable blocks", () => {
  assert.deepEqual(allowedDosesPerDay("Divided every 12 hr"), [2]);
  assert.deepEqual(allowedDosesPerDay("Every 6-8 hours"), [3, 4]);
  assert.deepEqual(allowedDosesPerDay("Every 8–12 hours (titrate slowly)"), [2, 3]);
  assert.deepEqual(allowedDosesPerDay("Once daily"), [1]);
  assert.deepEqual(allowedDosesPerDay("Once daily or divided BID"), [1, 2]);
  assert.deepEqual(allowedDosesPerDay("2–3 times daily"), [2, 3]);
  assert.deepEqual(allowedDosesPerDay("BID–TID (titrate to response)"), [2, 3]);
  assert.deepEqual(allowedDosesPerDay("Divided every 4–6 hr"), [4, 5, 6]);
  assert.equal(allowedDosesPerDay("Every other day"), null);
  assert.equal(allowedDosesPerDay(undefined), null);
  assert.equal(allowedDosesPerDay("Once daily or ÷ q8–12 hr"), null);
  // every per-day row in the dataset: parser result is null or sane
  for (const d of DRUGS) for (const r of d.doses) {
    if (r.doseBasis !== "per-day") continue;
    const a = allowedDosesPerDay(r.frequency);
    assert.ok(a === null || (a.length > 0 && a.every((n) => Number.isInteger(n) && n >= 1 && n <= 12)), `${d.name}: ${r.frequency}`);
  }
});
test("R2-2 per-day row without frequency cannot pass on trusted entry", () => {
  const row = { min: 40, max: 90, unit: "mg", perKg: true, route: "PO", doseBasis: "per-day" };
  assert.equal(checkPreparedDose({ row, preparedDose: 250, preparedUnit: "mg", weightKg: 10, routePrepared: "PO", dosesPerDay: 3 }).verdict, "cannot-verify");
});

// ── W1 NaN age / weight plausibility / cumulative / cap labels ────────
test("W1 NaN age cannot bypass gabapentin age>=5yr band", () => {
  const row = rowOf("Gabapentin", (r) => r.doseBasis === "per-day");
  const base = { row, preparedDose: 100, preparedUnit: "mg", weightKg: 10, routePrepared: row.route, dosesPerDay: 3 };
  assert.equal(checkPreparedDose({ ...base, ageMonths: NaN }).verdict, "cannot-verify");
  assert.equal(checkPreparedDose({ ...base, ageMonths: 24 }).verdict, "fail");
  assert.equal(checkPreparedDose({ ...base, ageMonths: -1 }).verdict, "cannot-verify");
  assert.equal(checkPreparedDose({ ...base, ageMonths: 300 }).verdict, "cannot-verify");
});
test("M7 weight plausibility: 1000 kg cannot pass", () => {
  const row = { min: 10, max: 15, unit: "mg", perKg: true, route: "PO", doseBasis: "per-dose" };
  assert.equal(checkPreparedDose({ row, preparedDose: 15000, preparedUnit: "mg", weightKg: 1000, routePrepared: "PO" }).verdict, "cannot-verify");
  assert.equal(checkPreparedDose({ row, preparedDose: 150, preparedUnit: "mg", weightKg: 10, routePrepared: "PO" }).verdict, "pass");
});
test("M7 cumulative caps enforced; unknown cumulative cannot pass", () => {
  const flu = { value: 0.01, unit: "mg", perKg: true, route: "IV", doseBasis: "per-dose", maxSingleDose_num: 0.2, maxCumulativeDose_num: 1 };
  const base = { row: flu, preparedDose: 0.2, preparedUnit: "mg", weightKg: 20, routePrepared: "IV" };
  assert.equal(checkPreparedDose(base).verdict, "cannot-verify");
  assert.equal(checkPreparedDose({ ...base, cumulativeAlreadyGiven: 0.9 }).verdict, "fail");
  assert.equal(checkPreparedDose({ ...base, cumulativeAlreadyGiven: 0.6 }).verdict, "pass");
  assert.equal(checkPreparedDose({ ...base, preparedDose: 1.2, cumulativeAlreadyGiven: 0 }).verdict, "fail");
  const ver = { min: 0.1, max: 0.2, unit: "mg", perKg: true, route: "IV", doseBasis: "per-dose", maxCumulativeDose_num: 15 };
  assert.equal(checkPreparedDose({ row: ver, preparedDose: 10, preparedUnit: "mg", weightKg: 50, routePrepared: "IV", cumulativeAlreadyGiven: 10 }).verdict, "fail");
});
test("M7 daily cap label only claims per-dose share when divided", () => {
  const row = { min: 10, max: 15, unit: "mg", perKg: true, route: "PO", doseBasis: "per-dose", maxDailyDose_num: 100 };
  const r = checkPreparedDose({ row, preparedDose: 100, preparedUnit: "mg", weightKg: 10, routePrepared: "PO" });
  assert.ok(!r.reasons.some((x) => x.includes("(per-dose share)")), r.reasons.join(" | "));
});

// ── W2 amiodarone dataset row ──────────────────────────────────────────
test("W2 amiodarone row states 300 first / 150 subsequent / 15 mg/kg total", () => {
  const d = DRUGS.find((x) => x.id === "amiodarone");
  const rows = d.doses.filter((x) => /pulseless/i.test(x.label ?? ""));
  assert.ok(rows.some((r) => /300 mg/.test(r.maxDose)), "1st-dose 300 mg cap row");
  assert.ok(rows.some((r) => /150 mg/.test(r.maxDose)), "subsequent-dose 150 mg cap row");
  assert.match(rows[0].notes, /total max 15 mg\/kg/);
  assert.match(rows[0].notes, /calcium/);
});
test("m2 dose-chart amiodarone line has no duplicated max append", () => {
  const chart = buildDoseChart(DRUGS, [], 70);
  const line = chart.emergency.find((l) => l.name === "Amiodarone");
  assert.ok(line);
  assert.ok(!/max 300 mg 1st dose/.test(line.detail), line.detail);
  assert.match(line.detail, /300 mg 1st \(max 300\) · then 150 mg \(max 150\)/);
});

// ── W3/M1 Phoenix plausibility, SF gate, unmeasured ───────────────────
const phxBase = { ageMonths: 36, suspectedInfection: true, support: "none", vasoactiveCount: 0, fixedBilateralPupils: false };
test("W3 SF without entered SpO2 scores nothing", () => {
  const r = scorePhoenix({ ...phxBase, support: "imv", sfRatio: 200 });
  assert.equal(r.respiratory, 0);
  assert.ok(r.notes.some((n) => /enter the SpO₂/.test(n)));
  assert.equal(scorePhoenix({ ...phxBase, support: "imv", sfRatio: 200, spo2: 95 }).respiratory, 2);
  assert.equal(scorePhoenix({ ...phxBase, support: "imv", sfRatio: 200, spo2: 99 }).respiratory, 0);
});
test("W3 implausible values never manufacture points", () => {
  const r = scorePhoenix({ ...phxBase, map: -10, platelets: -5, gcs: 0 });
  assert.equal(r.cardiovascular, 0);
  assert.equal(r.coagulation, 0);
  assert.equal(r.neurological, 0);
  assert.equal(r.sepsis, false);
  assert.ok(r.notes.filter((n) => /implausible/.test(n)).length >= 3);
  assert.equal(scorePhoenix({ ...phxBase, gcs: 16 }).neurological, 0);
  assert.equal(scorePhoenix({ ...phxBase, lactate: -3 }).cardiovascular, 0);
});
test("M1 unmeasured listed; age>=18 not applicable with right reason", () => {
  const r = scorePhoenix({ ageMonths: 36 });
  assert.equal(r.complete, false);
  assert.ok(r.unmeasured.includes("infection status"));
  assert.ok(r.unmeasured.includes("respiratory support"));
  assert.equal(r.sepsis, false);
  const adult = scorePhoenix({ ...phxBase, ageMonths: 216, platelets: 80, inr: 1.5 });
  assert.equal(adult.applicable, false);
  assert.equal(adult.sepsis, false);
  assert.ok(!adult.notes.some((n) => /without suspected infection/.test(n)));
  assert.ok(adult.notes.some((n) => /does not apply/.test(n)));
});

// ── W5 defib cap + torsades (source assertions across surfaces) ───────
test("W5 defibrillation capped at HL 200 J adult max everywhere", () => {
  for (const f of ["app/(tabs)/emergency.tsx", "app/emergency-sheet.tsx"]) {
    const s = src(f);
    assert.ok(!s.includes("360"), `${f} still contains 360`);
    assert.match(s, /Math\.min\(roundSmallDose\(4 \* weightKg\), 200\)/); // loop5B m5 small-weight rounding, cap unchanged
    assert.match(s, /Math\.min\(roundSmallDose\(10 \* weightKg\), 200\)/);
  }
  assert.match(src("app/(tabs)/emergency.tsx"), /max 200 J adult max, HL24e/);
});
test("reaudit4 torsades: first shock 2 J/kg + stable/unstable split", () => {
  const s = src("app/(tabs)/emergency.tsx");
  assert.ok(!/TORSADES[^`]*unsyncSub\} J \(4 J\/kg\) \+ CPR/.test(s), "torsades still first-shock 4 J/kg");
  assert.match(s, /TORSADES \(polymorphic VT, prolonged QT\) → PULSELESS or unstable: UNSYNCHRONISED shock \$\{defib\.unsync1st\} J \(2 J\/kg\$\{capNoteFor\(2\)\}\) FIRST/); // reaudit3-2 M1 cap note
  assert.match(s, /TORSADES with a pulse and STABLE/);
});

// ── W4/M4 fluids, W6 drain, M2/M3 defaults (source) ───────────────────
test("W4 KCl chip never asserts urine output", () => {
  const s = src("app/tool/[id].tsx");
  assert.ok(!s.includes("if(!urineEstablished){setUrineEstablished(true);}"), "KCl still auto-sets urine");
  assert.match(s, /KCl NOT added: confirm urine output/);
});
test("M4 neonatal scenario hides HS/bolus/deficit; severity unselected", () => {
  const s = src("app/tool/[id].tsx");
  assert.match(s, /maintenance&&scenario!=="neonatal"/);
  assert.match(s, /useState<5\|10\|15\|null>\(null\)/);
  assert.match(s, /no severity is assumed/);
});
test("W6 drain binding: label+weight required, incremental, explicit return mark", () => {
  const s = src("components/cardiac/DrainTracker.tsx");
  assert.match(s, /patient label \(bed \/ initials\) first/);
  assert.match(s, /incremental, NOT the cumulative/);
  assert.match(s, /Mark return from theatre = now/);
  assert.ok(!s.includes("if (!startMs) setStartMs(atMs)"), "return time still inferred from first entry");
});
test("M2 PEWS incomplete without HR/RR/effort; M3 WAT-1/growth unassessed", () => {
  const b = PEWS_AGE_BANDS.find((x) => x.key === "2-6");
  const partial = scorePews({ band: b, behaviour: 0, cvDescriptor: 0, o2Score: 0, nebulisersQ15: false, persistentVomiting: false });
  assert.equal(partial.complete, false);
  const full = scorePews({ band: b, behaviour: 0, cvDescriptor: 0, hr: 110, rr: 25, effort: "none", grunting: false, o2Score: 0, nebulisersQ15: false, persistentVomiting: false });
  assert.equal(full.complete, true);
  const tool = src("app/tool/[id].tsx");
  assert.match(tool, /WAT-1 — not yet scored/);
  assert.ok(!tool.includes('useState<"M"|"F">("M")'), "growth sex still pre-selected");
  assert.match(src("components/features/PewsTool.tsx"), /useState<PewsEffort \| null>\(null\)/);
});
test("M1 Phoenix UI nothing pre-selected; unmeasured verdict text", () => {
  const s = src("app/tool/[id].tsx");
  assert.match(s, /useState<boolean\|null>\(null\); \/\/ not pre-selected/);
  assert.match(s, /useState<"none"\|"any"\|"imv"\|null>\(null\)/);
  assert.match(s, /Unmeasured \/ not assessed \(score 0\)/);
  assert.match(s, /Phoenix does not apply at this age/);
});

// ── W7 charcoal / m2 penicillamine ────────────────────────────────────
test("W7 charcoal: Nelson computed consistently, age required", () => {
  assert.equal(TC.charcoalDose(70), null); // no age, no dose
  assert.equal(TC.charcoalDose(70, 14).grams, 70); // adolescent band, not capped 50
  assert.equal(TC.charcoalDose(40, 14).grams, 50); // clamped into 50-100
  assert.equal(TC.charcoalDose(120, 16).grams, 100);
  assert.equal(TC.charcoalDose(3, 0.5).grams, 3); // Nelson 1 g/kg infant
  assert.equal(TC.charcoalDose(60, 10).grams, 50); // child cap
  const s = src("app/(tabs)/toxicology.tsx");
  assert.ok(!s.includes("≤1 yr 10–25 g"), "StatPearls band label still on charcoal screen");
  assert.match(s, /Age \(years\) — required for charcoal band/);
});
test("m2 penicillamine range never inverts", () => {
  for (const wt of [10, 50, 100, 150, 200]) {
    const d = TC.penicillamineDose(wt);
    assert.ok(d.lowDay <= d.highDay && d.highDay <= 1000, `${wt} kg: ${d.lowDay}-${d.highDay}`);
  }
});

// ── M5 PRBC, M6 sheet, M8 BP ──────────────────────────────────────────
test("M5 PRBC target not prefilled; Hct plausibility gate", () => {
  const s = src("app/(tabs)/calcs.tsx");
  assert.ok(!s.includes('useState("35")'), "target Hct still prefilled 35");
  assert.match(s, /actualHctN >= 5 && actualHctN <= 70 && targetHctN >= 10 && targetHctN <= 60/);
  assert.match(s, /exceeds the standard 10–15 mL\/kg/);
});
test("M6 sheet unknown-age dextrose shows both rows; bolus capped; no verified claim", () => {
  const s = src("app/emergency-sheet.tsx");
  assert.match(s, /AGE NOT SET, confirm age first/);
  assert.match(s, /max 1 L per bolus/);
  assert.ok(!s.includes("verified dataset"));
});
test("M8/M3 BP: height plausibility, DBP required, weight age gate", () => {
  const s = src("components/BPGrowthCalc.tsx");
  assert.match(s, /htCm>=50 && htCm<=210/);
  assert.match(s, /BP is not classified on SBP alone/);
  assert.match(s, /totalMonths>216/);
  assert.equal(bpClass13Plus(118, 0), null);
  assert.equal(bpClass13Plus(118, 85), "stage1");
  assert.equal(bpClass13Plus(90, 95), null);
});
test("m1 lesion count comments say 19", () => {
  assert.ok(!src("app/(tabs)/index.tsx").includes("18 lesion"));
  assert.ok(!src("lib/examMode.ts").includes("18 lesions"));
});

const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(results.join("\n"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
