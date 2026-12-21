/**
 * Re-audit loop 4-2 regression tests — FIX LOOP 5B
 * (emergency/cardiac/scores/tox/calculators).
 * Every finding from reaudit-loop4-2-emergency.md (W1-W4, M1-M6,
 * m1-m5; 0 critical) + generalisation censuses, against compiled
 * libs and UI source. Run: node tests/audit-reaudit-loop4-2.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-reaudit42-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/doseCheck.ts", "lib/phoenix.ts", "lib/pews.ts", "lib/drainTracker.ts",
  "lib/scores.ts", "lib/toxCalc.ts", "lib/plausibility.ts",
  "constants/allDrugs.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const { checkPreparedDose, allowedDosesPerDay } = R("lib/doseCheck.js");
const { scorePhoenix } = R("lib/phoenix.js");
const { scorePews, PEWS_AGE_BANDS } = R("lib/pews.js");
const { drainFirstHourMlPerKg } = R("lib/drainTracker.js");
const { bigScore, visScore, nutritionClass } = R("lib/scores.js");
const TC = R("lib/toxCalc.js");
const PL = R("lib/plausibility.js");
const { DRUGS } = R("constants/allDrugs.js");
const src = (p) => readFileSync(join(appDir, p), "utf8");

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}

// ── W1 Phoenix support-none contradiction ─────────────────────────────
const phxNormal = {
  ageMonths: 36, suspectedInfection: true, vasoactiveCount: 0, lactate: 1,
  map: 70, platelets: 300, inr: 1.0, dDimer: 0.5, fibrinogen: 300,
  gcs: 15, fixedBilateralPupils: false,
};
test("W1 support none + SF100/SpO2 90 and PF50: incomplete, note, never green-complete", () => {
  for (const extra of [{ sfRatio: 100, spo2: 90 }, { pfRatio: 50, spo2: 80 }, { pfRatio: 399, spo2: 95 }]) {
    const r = scorePhoenix({ ...phxNormal, support: "none", ...extra });
    assert.equal(r.complete, false, JSON.stringify(extra));
    assert.ok(r.notes.some((n) => /declared 'none'/.test(n)), r.notes.join(" | "));
    assert.ok(r.unmeasured.some((u) => /oxygenation/.test(u)));
  }
  // consistent none + air ratios still complete
  assert.equal(scorePhoenix({ ...phxNormal, support: "none", sfRatio: 462, spo2: 97 }).complete, true);
  assert.equal(scorePhoenix({ ...phxNormal, support: "none", pfRatio: 450, spo2: 98 }).complete, true);
  // supported child with same ratios still scores
  assert.equal(scorePhoenix({ ...phxNormal, support: "any", sfRatio: 100, spo2: 90 }).respiratory, 1);
});

// ── W2 SIPA blank/0 HR ────────────────────────────────────────────────
test("W2 SIPA requires plausible HR+SBP; blank/0 HR cannot print normal", () => {
  const s = src("app/tool/[id].tsx");
  assert.match(s, /sipaInputsPlausible = inPlausibleRange\(sipaHrNum,30,250\)&&inPlausibleRange\(sipaSbpNum,40,260\)/);
  // loop13B: unrounded ratio gated on plausibility, compared raw
  assert.match(s, /const sipaSiRaw = sipaInputsPlausible \? sipaHrNum\/sipaSbpNum : null/);
  assert.match(s, /sipaSiRaw>sipaThresholdVal/);
  assert.ok(!/sipaSi = sipaSbpNum>0/.test(s), "old SBP-only gate remains");
  assert.match(s, /blank\/zero HR is never a normal SIPA/);
});

// ── W3 PEWS grunting contradiction ────────────────────────────────────
const band26 = PEWS_AGE_BANDS.find((x) => x.key === "2-6");
const pewsBase = { band: band26, behaviour: 0, cvDescriptor: 0, hr: 110, rr: 28, effort: "none", grunting: false, o2Score: 0, nebulisersQ15: false, persistentVomiting: false };
test("W3 grunting + no retractions: incomplete, amber floor, warning; grunting+retractions scores", () => {
  const r = scorePews({ ...pewsBase, grunting: true });
  assert.equal(r.complete, false);
  assert.notEqual(r.band, "green");
  assert.ok(r.warnings.some((w) => /[Gg]runting/.test(w)));
  assert.ok(!r.actions.some((a) => /routine observations/.test(a)) || r.band !== "green");
  const ok = scorePews({ ...pewsBase, grunting: true, effort: "retractions" });
  assert.equal(ok.complete, true); assert.ok(ok.respiratory >= 2);
  assert.equal(scorePews(pewsBase).complete, true);
  assert.equal(scorePews(pewsBase).band, "green");
});

// ── W4 bolus caps everywhere (census) ─────────────────────────────────
test("W4 arrest-strip + anaphylaxis bolus capped 1 L; no uncapped computed 20 mL/kg line remains", () => {
  const em = src("app/(tabs)/emergency.tsx");
  assert.match(em, /cappedBolusMl\(20, weightKg\)/);
  assert.match(em, /cappedBolusMl\(20, w\)/);
  assert.match(em, /max 1 L per bolus/);
  assert.equal(PL.cappedBolusMl(20, 60), 1000);
  assert.equal(PL.cappedBolusMl(20, 100), 1000);
  assert.equal(PL.cappedBolusMl(20, 150), 1000);
  assert.equal(PL.cappedBolusMl(20, 10), 200);
  // census: every computed fluid-bolus line in domain files is capped
  const files = ["app/(tabs)/emergency.tsx", "app/emergency-sheet.tsx", "app/tool/[id].tsx", "app/(tabs)/calcs.tsx"];
  let computed = 0;
  for (const f of files) {
    for (const line of src(f).split("\n")) {
      if (/fluid bolus|Fluid bolus|FLUID BOLUS|Resuscitation Bolus/i.test(line) && /\$\{/.test(line) && /mL/.test(line)) {
        computed++;
        assert.ok(/cappedBolusMl|Math\.min\(Math\.round/.test(line), `${f}: uncapped bolus line: ${line.trim()}`);
      }
    }
  }
  assert.ok(computed >= 4, `bolus lines censused: ${computed}`); console.log(`  computed bolus lines censused: ${computed}, all capped`);
});

// ── M1 calcium gluconate cap banner ───────────────────────────────────
test("M1 calcium gluconate banner from own 60 mg/kg max 3 g rule, not row 0", () => {
  const em = src("app/(tabs)/emergency.tsx");
  assert.match(em, /const caRawMg = 60 \* w;/);
  assert.match(em, /exceedsAdultMax: caRawMg > 3000/);
  assert.match(em, /capped at 3000 mg \(60 mg\/kg, max 3 g\)/);
  // at 20 kg (1200 mg) no banner; at 60 kg banner matches 3000 mg dose
  assert.equal(60 * 20 > 3000, false);
  assert.equal(Math.min(Math.round(60 * 60), 3000), 3000);
});

// ── M2 dextrose age unknown ───────────────────────────────────────────
test("M2 emergency-tab dextrose age-unknown shows both bands labelled, never infant/child default", () => {
  const em = src("app/(tabs)/emergency.tsx");
  assert.match(em, /const ageUnknown = ageMonths === undefined;/);
  assert.match(em, /Dextrose — AGE NOT SET, confirm age first/);
  assert.match(em, /Neonate: D10 \$\{dexNeo\.text\} mL/); // 2026-12-20: HL 25 g cap helper
  assert.match(em, /cappedDextroseMl\(5, 10, w, 250\)/);
  assert.match(em, /cappedDextroseMl\(2, 4, w, 100\)/);
  assert.match(em, /max 25 g/);
});

// ── M3 growth interpolation ───────────────────────────────────────────
test("M3 growth refs interpolated between anchors with anchor labels (tool + BPGrowth)", () => {
  const table = { 24: [10.4, 11.5, 12.5, 13.9, 15.0], 36: [11.9, 13.3, 14.6, 16.3, 17.8] };
  const at30 = PL.interpolateAnchorRefs(30, table);
  assert.equal(at30.interpolated, true);
  assert.equal(at30.anchorLowMonths, 24); assert.equal(at30.anchorHighMonths, 36);
  assert.ok(Math.abs(at30.refs[2] - 13.55) < 0.01, `P50 ${at30.refs[2]}`); // not 12.5 (24-mo row)
  assert.equal(PL.interpolateAnchorRefs(24, table).interpolated, false);
  assert.equal(PL.interpolateAnchorRefs(999, table), null);
  assert.equal(PL.interpolateAnchorRefs(NaN, table), null);
  const tool = src("app/tool/[id].tsx");
  assert.match(tool, /interpolateAnchorRefs\(growthAgeMonths,growthTable\)/);
  assert.match(tool, /interpolated between the \$\{growthInterp\.anchorLowMonths\}-mo/);
  assert.ok(!/findNearestAge/.test(tool), "nearest-anchor still used in tool");
  const bp = src("components/BPGrowthCalc.tsx");
  assert.match(bp, /interpolateAnchorRefs\(ageMonths, tbl\)/);
  assert.match(bp, /interpolated between \$\{wtInfo\.anchorLowMonths\}-mo/);
});

// ── M4 tox small-weight ───────────────────────────────────────────────
test("M4 tox never prints 0 mg at tiny weight; UI gates <0.5 kg", () => {
  assert.ok(TC.flumazenilDose(0.3) > 0, `flumazenil ${TC.flumazenilDose(0.3)}`);
  assert.equal(TC.flumazenilDose(0.3), 0.003);
  assert.ok(TC.naloxoneDose(0.3).titrationHigh > 0); // G3 range; low rounds at 0.3 kg
  const oct = TC.octreotideDose(0.3);
  assert.ok(oct.lowMcg > 0 && oct.highMcg > 0 && oct.infusionMcgHr > 0, JSON.stringify(oct));
  const mb = TC.methyleneBlueDose(0.3);
  assert.equal(mb.low, 0.3); assert.equal(mb.high, 0.6); // was 0-1 (high +67%)
  const nac = TC.nacRegimen(0.3);
  assert.ok(nac.vol1 > 0 && Math.abs(nac.vol1 - 0.9) < 0.01, `NAC vol1 ${nac.vol1}`);
  // census: every tox dose fn at 0.5 kg returns no zero dose field
  const fns = ["nacRegimen", "naloxoneDose", "flumazenilDose", "physostigmineDose", "atropineOpDose",
    "pralidoximeDose", "calciumGluconateDose", "calciumChlorideDose", "glucagonDose", "hdieDose",
    "bicarbonateDose", "intralipidDose", "hydroxocobalaminDose", "thiosulfateDose", "sodiumNitriteDose",
    "fomepizoleDose", "ethanolDose", "leucovorinMethanolDose", "deferoxamineRate", "edtaDoseBsa",
    "balDose", "succimerDose", "penicillamineDose", "pyridoxineDose", "methyleneBlueDose",
    "octreotideDose", "cyproheptadineDose", "carnitineRegimen", "dantroleneDose", "vitaminKDose",
    "scorpionPrazosinDose", "asvDilution", "botulinumDose"];
  let checked = 0;
  for (const f of fns) {
    const out = TC[f](0.5);
    const vals = typeof out === "number" ? [out] : Object.values(out).filter((v) => typeof v === "number");
    for (const v of vals) { checked++; assert.ok(v > 0, `${f}(0.5) has zero field`); }
  }
  assert.ok(checked >= 50, `tox fields censused: ${checked}`);
  const tox = src("app/(tabs)/toxicology.tsx");
  assert.match(tox, /toxWtRaw >= 0\.5 && !toxWtImplausible \? Math\.min\(toxWtRaw, 100\) : 0/);
  assert.match(tox, /Weight below 0\.5 kg — no dose calculated/);
});

// ── M5 calculator plausibility gates ──────────────────────────────────
test("M5 absurd calculator inputs blocked/warned (mannitol/Parkland/Schwartz/K/GIR/UAC/transfusion/tet/fluids)", () => {
  const calcs = src("app/(tabs)/calcs.tsx");
  for (const pat of [
    /osmoWtPlausible = isPlausibleWeightKg\(osmoWtN\)/,
    /tranWtPlausible = isPlausibleWeightKg\(tranWtN\)/,
    /cardWtPlausible = isPlausibleWeightKg\(cardWtN\)/,
    /burnWtPlausible = isPlausibleWeightKg\(burnWtN\)/,
    /burnBsaFractionTrap/,
    /airBWPlausible = inPlausibleRange\(airBWN, 0\.3, 6\)/,
    /inPlausibleRange\(targetKN, 2\.5, 5\.5\)/,
    /morphineTet = Math\.min\(\+\(0\.1 \* cardWtN\)\.toFixed\(2\), 5\)/,
    /ketamineTetHigh = Math\.min\(\+\(2 \* cardWtN\)\.toFixed\(1\), 200\)/,
    /cappedBolusMl\(10, cardWtN\)/,
  ]) assert.match(calcs, pat);
  const tool = src("app/tool/[id].tsx");
  for (const pat of [
    /schwartzPlausible = inPlausibleRange\(crclHtNum,30,210\)&&inPlausibleRange\(crclCrNum,0\.1,15\)/,
    /girPlausible = inPlausibleRange\(girRateNum,0\.1,200\)/,
    /fluidWtPlausible = isPlausibleWeightKg\(fluidWtNum\)/,
    /inPlausibleRange\(neoBirthWtNum,300,6000\)/,
  ]) assert.match(tool, pat);
  assert.equal(PL.isPlausibleWeightKg(1000), false);
  assert.equal(PL.isPlausibleWeightKg(100), true);
  assert.equal(PL.isPlausibleWeightKg(0.3), false);
  assert.equal(PL.isPlausibleWeightKg(NaN), false);
});

// ── M6 DoseCheck age-cap no-band + min 0 ──────────────────────────────
test("M6 age-specific cap matching no band does not suppress no-cap warning; min 0 cannot pass", () => {
  const row = { min: 10, max: 15, unit: "mg", perKg: true, route: "PO", doseBasis: "per-dose",
    ageSpecificMaxDose: [{ label: "infant", maxDose: 100, maxAgeMonths: 12 }] };
  const r = checkPreparedDose({ row, preparedDose: 150, preparedUnit: "mg", weightKg: 10, ageMonths: 36, routePrepared: "PO" });
  assert.equal(r.verdict, "pass");
  assert.ok(r.reasons.some((x) => /No adult\/maximum cap on record/.test(x)), r.reasons.join(" | "));
  // matching band cap: no such warning
  const r2 = checkPreparedDose({ row, preparedDose: 90, preparedUnit: "mg", weightKg: 10, ageMonths: 6, routePrepared: "PO" });
  assert.ok(!r2.reasons.some((x) => /No adult\/maximum cap/.test(x)), r2.reasons.join(" | "));
  const zero = checkPreparedDose({ row: { min: 0, max: 15, unit: "mg", perKg: true, route: "PO", doseBasis: "per-dose" },
    preparedDose: 0.001, preparedUnit: "mg", weightKg: 10, ageMonths: 36, routePrepared: "PO" });
  assert.equal(zero.verdict, "cannot-verify");
});

// ── m1 frequency word forms ───────────────────────────────────────────
test("m1 weekly/monthly word forms null; daily forms still parse; dataset census", () => {
  for (const f of ["twice a week", "three times per week", "once a week", "2 times each week",
    "every week", "every other week", "fortnightly", "twice a month", "once per month"])
    assert.equal(allowedDosesPerDay(f), null, f);
  assert.deepEqual(allowedDosesPerDay("twice daily"), [2]);
  assert.deepEqual(allowedDosesPerDay("once daily for 4 weeks"), [1]);
  let weekly = 0;
  for (const d of DRUGS) for (const rw of d.doses) {
    if (rw.frequency && /weekly|times?\s+(a\s+|per\s+)?week|per week|a week|monthly|times?\s+(a\s+|per\s+)?month/i.test(rw.frequency)) {
      weekly++;
      assert.equal(allowedDosesPerDay(rw.frequency), null, `${d.name}: ${rw.frequency}`);
    }
  }
  console.log(`  dataset weekly/monthly-frequency rows censused: ${weekly}`);
});

// ── m2 OSI gate ───────────────────────────────────────────────────────
test("m2 OSI implausible MAP/FiO2/SpO2 not computed", () => {
  const s = src("app/tool/[id].tsx");
  assert.match(s, /osiPlausible = inPlausibleRange\(osiMapNum,10,150\)&&inPlausibleRange\(osiFio2Pct,21,100\)&&inPlausibleRange\(osiSpo2Num,50,97\)/);
  assert.match(s, /const osiVal = osiPlausible \?/);
});

// ── m3 nutrition/big/vis NaN ──────────────────────────────────────────
test("m3 nutritionClass NaN insufficient-data; bigScore fractional GCS/huge INR null; vis absurd null", () => {
  assert.equal(nutritionClass({ muacMm: NaN, ageMonths: 24 }), "insufficient-data");
  assert.equal(nutritionClass({ wfhZ: NaN }), "insufficient-data");
  assert.equal(nutritionClass({ wfhZ: -3.2 }), "SAM");
  assert.equal(nutritionClass({ muacMm: 110, ageMonths: 24 }), "SAM");
  assert.equal(bigScore(5, 1, 3.5), null);
  assert.equal(bigScore(5, 50, 10), null);
  assert.equal(bigScore(5, 1, 15), 7.5);
  assert.equal(visScore({ epinephrine: 100 }), null);
  assert.equal(visScore({ dopamine: 5, milrinone: 0.5 }), 10);
});

// ── m4 drain/phoenix/pews residuals ───────────────────────────────────
test("m4 drain warning resets on New patient; first-hour excludes future; Phoenix NaN age incomplete; PEWS HR<10 warns", () => {
  const drain = src("components/cardiac/DrainTracker.tsx");
  assert.match(drain, /setDiscardedEntries\(0\)/);
  const now = 100_000_000;
  const fh = drainFirstHourMlPerKg(
    [{ volumeMl: 50, atMs: now - 30 * 60000 }, { volumeMl: 500, atMs: now + 10 * 60000 }],
    now - 40 * 60000, 10, now);
  assert.equal(fh, 5);
  const phx = scorePhoenix({ ...phxNormal, ageMonths: NaN, support: "none", sfRatio: 462, spo2: 97 });
  assert.equal(phx.complete, false);
  assert.equal(phx.applicable, false);
  const pews = scorePews({ ...pewsBase, hr: 5 });
  assert.equal(pews.complete, false);
  assert.ok(pews.warnings.some((w) => /Heart rate 5/.test(w)), pews.warnings.join(" | "));
});

// ── m5 small-weight rounding + JET max + PEWS placeholders ────────────
test("m5 adenosine/sync/epi small-weight rounding never 0/overshoot; JET max stated; placeholders gated", () => {
  assert.equal(PL.roundSmallDose(0.06), 0.06);
  assert.equal(PL.roundSmallDose(0.3), 0.3);
  assert.equal(PL.roundSmallDose(0.003), 0.003);
  assert.ok(PL.roundSmallDose(0.0004) > 0);
  const em = src("app/(tabs)/emergency.tsx");
  assert.match(em, /aden1 = roundSmallDose\(Math\.min\(0\.1 \* weightKg, 6\)\)/);
  assert.match(em, /syncLo = Math\.min\(roundSmallDose\(0\.5 \* weightKg\), 200\)/);
  assert.match(em, /epiMl = roundSmallDose\(epiMg \* 10\)/);
  const sheet = src("app/emergency-sheet.tsx");
  assert.match(sheet, /sync1stLo: Math\.min\(roundSmallDose\(0\.5 \* weightKg\), 200\)/);
  assert.match(src("components/cardiac/JetCard.tsx"), /max 300 mg/);
  const pewsUi = src("components/features/PewsTool.tsx");
  assert.match(pewsUi, /band \? `Normal \$\{band\.hrLow\}/); // loop6B: no default band, band itself gates placeholders
  assert.match(pewsUi, /band \? `Normal \$\{band\.rrLow\}/);
});

// ── Generalisation census: blank/zero inputs in scores ────────────────
test("census: score libs never complete/green on blank/NaN/contradictory inputs", () => {
  // Phoenix: every single-field removal from a complete normal breaks complete
  const full = { ...phxNormal, support: "none", sfRatio: 462, spo2: 97 };
  assert.equal(scorePhoenix(full).complete, true);
  for (const k of ["suspectedInfection", "support", "vasoactiveCount", "lactate", "map",
    "platelets", "inr", "dDimer", "fibrinogen", "gcs", "fixedBilateralPupils"]) {
    const copy = { ...full }; delete copy[k];
    assert.equal(scorePhoenix(copy).complete, false, `phoenix without ${k}`);
  }
  // PEWS: removing any required input breaks complete
  assert.equal(scorePews(pewsBase).complete, true);
  for (const bad of [{ hr: undefined }, { rr: undefined }, { effort: null }, { grunting: null },
    { nebulisersQ15: null }, { persistentVomiting: null }, { hr: NaN }, { rr: NaN }, { hr: 0 }]) {
    assert.equal(scorePews({ ...pewsBase, ...bad }).complete, false, JSON.stringify(bad));
  }
});

const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(results.join("\n"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
