/**
 * Re-audit loop 5-2 regression tests — FIX LOOP 6B
 * (emergency/cardiac/scores/tox/calculators).
 * Every finding from reaudit-loop5-2-emergency.md (W1-W3, M1-M6,
 * m1-m7; 0 critical) + generalisation censuses (age-unknown defaults,
 * impossible combos, parse truncation, empty-state findings), against
 * compiled libs and UI source.
 * Run: node tests/audit-reaudit-loop5-2.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-reaudit52-"));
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
const { bigScore, nutritionClass } = R("lib/scores.js");
const TC = R("lib/toxCalc.js");
const PL = R("lib/plausibility.js");
const { DRUGS } = R("constants/allDrugs.js");
const src = (p) => readFileSync(join(appDir, p), "utf8");

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}

// ── W1 post-ROSC age-unknown ──────────────────────────────────────────
test("W1 ROSC banner: age unknown shows bands + AGE NOT ENTERED, never neonatal 60 default", () => {
  const s = src("app/(tabs)/emergency.tsx");
  assert.match(s, /ageInputIsValid \? `the PALS hypotension threshold for this age is \$\{targetVitals\.minSBP\}/);
  assert.match(s, /AGE NOT ENTERED — no single threshold applies: PALS hypotension is SBP <60 neonate \(<1 mo\) · <70 infant \(1–12 mo\) · <70 \+ 2×age/);
  assert.ok(!/threshold for this age is \{targetVitals\.minSBP\}/.test(s), "unconditional threshold remains");
});

// ── W2 ABG impossible combos ──────────────────────────────────────────
test("W2 abgImpossibleCombos: AG -104 / PF 3333 / A-a -600 flagged; normal + boundaries clean", () => {
  assert.equal(PL.abgImpossibleCombos({ ag: -104 }).length, 1);
  assert.equal(PL.abgImpossibleCombos({ pfRatio: 3333, aaGradient: -600 }).length, 2);
  assert.deepEqual(PL.abgImpossibleCombos({ ag: 12, pfRatio: 400, aaGradient: 10 }), []);
  assert.deepEqual(PL.abgImpossibleCombos({ ag: -5, pfRatio: 700, aaGradient: 0 }), []);
  assert.equal(PL.abgImpossibleCombos({ ag: -6 }).length, 1);
  assert.equal(PL.abgImpossibleCombos({ ag: 41 }).length, 1);
  assert.equal(PL.abgImpossibleCombos({ pfRatio: 701 }).length, 1);
  assert.equal(PL.abgImpossibleCombos({ aaGradient: -0.1 }).length, 1);
  assert.deepEqual(PL.abgImpossibleCombos({}), []);
  const s = src("app/(tabs)/calcs.tsx");
  assert.match(s, /abgImpossibleCombos\(\{ ag, agCorrected, pfRatio, aaGradient \}\)/);
  assert.match(s, /Contradictory values — re-check entries, do NOT interpret as normal/);
  assert.match(s, /IMPOSSIBLE anion gap/);
  assert.match(s, /IMPOSSIBLE P\/F/);
  assert.match(s, /color = "#DC2626"/);
  // HH-inconsistent normal bands also never green
  assert.match(s, /Values inconsistent \(Henderson–Hasselbalch\) — not normal/);
});

// ── W3 charcoal cross-check ───────────────────────────────────────────
test("W3 charcoal weight/age contradiction: 0.5kg+14yr and 100kg+11yr no dose; consistent doses unchanged", () => {
  assert.equal(TC.charcoalDose(0.5, 14), null);
  assert.equal(TC.charcoalDose(100, 11), null);
  assert.equal(TC.charcoalDose(20, 5).grams, 20);
  assert.equal(TC.charcoalDose(60, 14).grams, 60);
  assert.equal(TC.charcoalDose(50, 12).grams, 50);
  assert.equal(TC.charcoalDose(3, 0.08).grams, 3);
  assert.ok(PL.weightAgeContradiction(0.5, 14));
  assert.equal(PL.weightAgeContradiction(20, 5), null);
  const s = src("app/(tabs)/toxicology.tsx");
  assert.match(s, /Weight\/age contradiction — no dose/);
});

// ── M1 blocking weight gates ──────────────────────────────────────────
test("M1 emergency/sheet/SE weight gate BLOCKS (not warn-only) at absurd weight", () => {
  const e = src("app/(tabs)/emergency.tsx");
  assert.match(e, /const weightValid = ctxWeightConfirmed && isPlausibleWeightKg\(weightKg\);/); // loop8B: confirmed-only
  assert.match(e, /Weight-based emergency calculations are DISABLED/);
  assert.ok(!/calculations use the entered value\./.test(e.replace(/\/\/.*$/gm, "")), "warn-only text remains in UI");
  const sh = src("app/emergency-sheet.tsx");
  assert.match(sh, /const weightValid = weightConfirmed && isPlausibleWeightKg\(weight\);/);
  assert.match(sh, /No sheet is built from an implausible weight/);
  const c = src("app/(tabs)/calcs.tsx");
  assert.match(c, /const seWtPlausible = isPlausibleWeightKg\(seWtRaw\);/);
  assert.match(c, /const seWtN = seWtPlausible \? seWtRaw : 0;/);
  assert.match(c, /NO status-epilepticus dose is calculated/);
  assert.ok(!/doses below use the entered weight/.test(c));
});

// ── M2 neonatal validated weight ──────────────────────────────────────
test("M2 neonatal mL/day only from plausible weight consistent with birthweight", () => {
  const s = src("app/tool/[id].tsx");
  assert.match(s, /const neoWtConsistent = fluidWtPlausible && neoBirthKg > 0 && neoWtKg >= neoBirthKg \* 0\.7 && neoWtKg <= neoBirthKg \* 1\.6;/);
  assert.match(s, /neoWtConsistent\?` = \$\{Math\.round\(neoRange\.lo\*neoWtKg\)\}/);
  assert.ok(!/fluidWtNum>0\?` = \$\{Math\.round\(neoRange\.lo\*fluidWtNum\)\}/.test(s), "unvalidated mL/day remains");
  assert.match(s, /No mL\/day total/);
  assert.match(s, /neoEnteredInvalid/);
});

// ── M3 BIG parseInt + parse census ────────────────────────────────────
test("M3 BIG fractional GCS rejected (no parseInt truncation); strictNumber census", () => {
  assert.equal(bigScore(8, 1.2, 15.5), null);
  assert.equal(bigScore(8, 1.2, 3.9), null);
  assert.ok(bigScore(8, 1.2, 15) !== null);
  assert.equal(PL.strictNumber("15.5"), 15.5);
  assert.ok(Number.isNaN(PL.strictNumber("15abc")));
  assert.ok(Number.isNaN(PL.strictNumber("1,000")));
  assert.ok(Number.isNaN(PL.strictNumber("")));
  assert.equal(PL.strictNumber(" .5 "), 0.5);
  assert.equal(PL.strictNumber("-3"), -3);
  const s = src("app/tool/[id].tsx");
  assert.match(s, /bigGCSNum=strictNumber\(bigGCS\)/);
  assert.ok(!/parseInt\(bigGCS\)/.test(s));
  // Census: no parseFloat/parseInt on typed input in domain UI files.
  // (emergency.tsx parseFloat(epi.dose) parses an internally generated
  // dose string, not typed input; doseCheck parseInt works on regex
  // digit captures only.)
  const domainUi = [
    "app/(tabs)/calcs.tsx", "app/(tabs)/toxicology.tsx", "app/tool/[id].tsx",
    "app/emergency-sheet.tsx", "components/BPGrowthCalc.tsx",
    "components/features/PewsTool.tsx", "components/cardiac/BloodProducts.tsx",
    "components/cardiac/DrainTracker.tsx", "components/cardiac/PostOpCards.tsx",
  ];
  for (const f of domainUi) {
    const body = src(f).replace(/\/\/.*$/gm, "");
    assert.ok(!/parseFloat\(|parseInt\(/.test(body), `${f} still truncates typed input`);
    // 2026-12-26 cardiac rewrite: PostOpCards is static guidance now
    // (BP-limit calculator + typed inputs removed), so strictNumber
    // has nothing to parse there. Pin the absence instead: if typed
    // input/state returns, this fails and strictNumber must return.
    if (f === "components/cardiac/PostOpCards.tsx") {
      assert.ok(!/TextInput|useState|useRef/.test(body),
        "PostOp static: no typed input/state (else strictNumber required)");
    } else if (f !== "app/emergency-sheet.tsx") assert.match(body, /strictNumber/, f); // sheet has no typed input
  }
});

// ── M4 empty I/O ──────────────────────────────────────────────────────
test("M4 empty I/O chart is not oliguria; UOP needs urine entry or explicit confirm", () => {
  const s = src("app/tool/[id].tsx");
  assert.match(s, /const ioUop = ioVerdictAllowed&&\(ioHasUrineEntry\|\|ioNoUrineConfirmed\)&&isPlausibleWeightKg/);
  assert.match(s, /no urine entry charted — not measured zero/);
  assert.match(s, /not assessed — no urine entry charted \(not measured zero\)/);
  assert.match(s, /Confirm: NO urine at all this period/);
});

// ── M5 MUAC silent ────────────────────────────────────────────────────
test("M5 MUAC entered-but-unusable warns (cm entry, blank age, age 60mo); assessed-normal labelled", () => {
  assert.equal(nutritionClass({ muacMm: 11.5, ageMonths: 24 }), "insufficient-data");
  assert.equal(nutritionClass({ muacMm: 100 }), "insufficient-data");
  assert.equal(nutritionClass({ muacMm: 100, ageMonths: 60 }), "insufficient-data");
  const s = src("app/tool/[id].tsx");
  assert.match(s, /growthMuacWarning/);
  assert.match(s, /SAM\/MAM was NOT assessed/);
  assert.match(s, /MUAC assessed \(6–59 mo\): not SAM\/MAM by MUAC/);
});

// ── M6 ABG optional silently ignored ──────────────────────────────────
test("M6 ABG entered-but-implausible warns; FiO2 fraction converted + labelled", () => {
  assert.ok(PL.enteredImplausibleWarning("Albumin", "40", 0.5, 6, " g/dL"));
  assert.ok(PL.enteredImplausibleWarning("Lactate", "0", 0.1, 40));
  assert.ok(PL.enteredImplausibleWarning("Base deficit", "-5", 0, 40));
  assert.ok(PL.enteredImplausibleWarning("pH", "74", 6.5, 7.9));
  assert.equal(PL.enteredImplausibleWarning("Albumin", "3.5", 0.5, 6), null);
  assert.equal(PL.enteredImplausibleWarning("Albumin", "", 0.5, 6), null);
  const s = src("app/(tabs)/calcs.tsx");
  assert.match(s, /abgEnteredWarnings/);
  assert.match(s, /abgFiO2IsFraction/);
  assert.match(s, /read as \{abgFiO2Pct\}% for P\/F/);
});

// ── m1 PEWS grunting + effort ─────────────────────────────────────────
const band26 = PEWS_AGE_BANDS.find((x) => x.key === "2-6");
const pewsBase = { band: band26, behaviour: 0, cvDescriptor: 0, hr: 110, rr: 28, effort: "none", grunting: false, o2Score: 0, nebulisersQ15: false, persistentVomiting: false };
test("m1 PEWS grunting+accessory/retractions: amber floor + warning, never green routine", () => {
  const a = scorePews({ ...pewsBase, grunting: true, effort: "accessory" });
  assert.equal(a.total, 1); assert.equal(a.band, "amber"); assert.equal(a.complete, true);
  assert.ok(a.warnings.some((w) => /Grunting present/.test(w)));
  assert.ok(!a.actions.some((x) => /routine observations/i.test(x)));
  const r = scorePews({ ...pewsBase, grunting: true, effort: "retractions" });
  assert.equal(r.total, 2); assert.equal(r.band, "amber");
  assert.ok(r.warnings.some((w) => /Grunting/.test(w)));
  const none = scorePews({ ...pewsBase, grunting: true });
  assert.equal(none.complete, false); assert.notEqual(none.band, "green");
  assert.equal(scorePews(pewsBase).band, "green");
});

// ── m2 DoseCheck floor over cap ───────────────────────────────────────
test("m2 DoseCheck floor above cap cannot-verify; floor below cap still passes at floor", () => {
  const bad = checkPreparedDose({
    row: { min: 0.001, max: 0.002, unit: "mg", perKg: true, route: "IV", doseBasis: "per-dose", minSingleDose_num: 0.1, maxSingleDose_num: 0.05 },
    preparedDose: 0.1, preparedUnit: "mg", weightKg: 10, ageMonths: 36, routePrepared: "IV",
  });
  assert.equal(bad.verdict, "cannot-verify");
  assert.ok(bad.reasons.some((x) => /floor.*exceeds its maximum cap/.test(x)), bad.reasons.join(" | "));
  const ok = checkPreparedDose({
    row: { min: 0.001, max: 0.002, unit: "mg", perKg: true, route: "IV", doseBasis: "per-dose", minSingleDose_num: 0.1, maxSingleDose_num: 0.5 },
    preparedDose: 0.1, preparedUnit: "mg", weightKg: 10, ageMonths: 36, routePrepared: "IV",
  });
  assert.equal(ok.verdict, "pass");
});

// ── m3 frequency gaps ─────────────────────────────────────────────────
test("m3 frequency: 5/six times daily, 3 times a day, divided doses, once-or-twice parse; weekly still null", () => {
  assert.deepEqual(allowedDosesPerDay("5 times daily"), [5]);
  assert.deepEqual(allowedDosesPerDay("six times daily"), [6]);
  assert.deepEqual(allowedDosesPerDay("3 times a day"), [3]);
  assert.deepEqual(allowedDosesPerDay("in 2 divided doses"), [2]);
  assert.deepEqual(allowedDosesPerDay("divided into 3 doses"), [3]);
  assert.deepEqual(allowedDosesPerDay("Once daily, or divided twice daily"), [1, 2]);
  assert.equal(allowedDosesPerDay("twice a week"), null);
  assert.deepEqual(allowedDosesPerDay("once daily for 4 weeks"), [1]);
  // dataset census: weekly/monthly rows still null
  let weekly = 0;
  for (const d of DRUGS) for (const rw of d.doses ?? []) {
    if (rw.frequency && /weekly|fortnightly|times?\s+(a\s+|per\s+)?week|per\s+week|monthly|times?\s+(a\s+|per\s+)?month|per\s+month/i.test(rw.frequency)) {
      weekly++;
      assert.equal(allowedDosesPerDay(rw.frequency), null, `${d.name}: ${rw.frequency}`);
    }
  }
  assert.ok(weekly >= 0);
});

// ── m4/m5/m6 ──────────────────────────────────────────────────────────
test("m4 DigiFab no 0 mg; m5 tox invalid weight warns; m6 SIPA age-blank prompt", () => {
  const t = src("app/(tabs)/toxicology.tsx");
  assert.match(t, /d\.vials > 0 \? `\$\{d\.mg\} mg` : "— enter a plausible digoxin level first/);
  assert.ok(!/value=\{`\$\{d\.mg\} mg`\}/.test(t));
  assert.match(t, /toxWtInvalid/);
  assert.match(t, /Weight is not a valid number — no dose calculated/);
  const s = src("app/tool/[id].tsx");
  assert.match(s, /Enter the child's age above — SIPA thresholds are age-banded/);
});

// ── m7 defaults/boundaries ────────────────────────────────────────────
test("m7 LMA blank, lbs rounding, Phoenix PF/SF contradiction + PF>700, drain boundary labelled", () => {
  const e = src("app/(tabs)/emergency.tsx");
  assert.match(e, /if \(!isPlausibleWeightKg\(weightKg\)\) return "—";/);
  assert.match(e, /lma === "—" \? "Enter weight"/);
  assert.match(e, /ARREST — ONE SCREEN · \{displayWeightKg\.toFixed\(1\)\} KG/);
  assert.ok(!/favorites se/.test(e), "Urdu remnant remains");
  assert.match(e, /print \(from favorites\)/);
  const phxNormal = {
    ageMonths: 36, suspectedInfection: true, vasoactiveCount: 0, lactate: 1,
    map: 70, platelets: 300, inr: 1.0, dDimer: 0.5, fibrinogen: 300,
    gcs: 15, fixedBilateralPupils: false, support: "any",
  };
  const contra = scorePhoenix({ ...phxNormal, pfRatio: 100, sfRatio: 462, spo2: 97 });
  assert.equal(contra.complete, false);
  assert.ok(contra.notes.some((n) => /contradict each other/.test(n)), contra.notes.join(" | "));
  assert.ok(contra.unmeasured.some((u) => /oxygenation/.test(u)));
  const pf900 = scorePhoenix({ ...phxNormal, support: "none", pfRatio: 900, spo2: 99 });
  assert.equal(pf900.complete, false);
  assert.ok(pf900.notes.some((n) => /implausible/.test(n)), pf900.notes.join(" | "));
  // consistent pair still complete
  assert.equal(scorePhoenix({ ...phxNormal, support: "none", pfRatio: 450, sfRatio: 462, spo2: 97 }).complete, true);
  const d = src("components/cardiac/DrainTracker.tsx");
  assert.match(d, /window endpoints inclusive/);
});

// ── Census 1: age-unknown defaults ────────────────────────────────────
test("census age defaults: ABG/GIR/GCS/burns/PEWS band start unselected, no silent neonate/child", () => {
  assert.match(src("app/(tabs)/calcs.tsx"), /useState<"neonate" \| "child" \| null>\(null\)/);
  assert.match(src("app/(tabs)/calcs.tsx"), /useState<"child" \| "infant" \| null>\(null\)/);
  const t = src("app/tool/[id].tsx");
  assert.match(t, /useState<"term"\|"preterm"\|"older"\|null>\(null\)/);
  assert.match(t, /useState<"child"\|"infant"\|null>\(null\)/);
  const pw = src("components/features/PewsTool.tsx");
  assert.ok(!/PEWS_AGE_BANDS\[2\]/.test(pw), "default PEWS band remains");
  assert.match(pw, /\?\? null; \/\/ no default age band/);
});

// ── Census 2/4: impossible combos + empty states (source sweep) ──────
test("census impossible/empty: BIG invalid warns, I/O volume gate, drain volume gate, bolus>deficit warns", () => {
  const t = src("app/tool/[id].tsx");
  assert.match(t, /fractional GCS is rejected, never truncated/);
  assert.match(t, /ioVolumeInvalid/);
  assert.match(t, /Bolus already given.*exceeds the calculated deficit/);
  assert.match(src("components/cardiac/DrainTracker.tsx"), /vol > 5000/);
});

const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(results.join("\n"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
