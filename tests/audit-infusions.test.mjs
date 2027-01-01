/**
 * Regression tests for the 2026-12-12 infusion audit fixes (Domain B, F1–F18).
 * Run: node tests/audit-infusions.test.mjs
 *
 * Compiles constants/infusions.ts standalone, then independently recomputes
 * every preparation's rate from first principles (amount/volume/unit) and
 * compares with the engine — the 1000x alprostadil/fentanyl class of bug
 * cannot pass this file.
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-infusions-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/infusions.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });

const require = createRequire(import.meta.url);
const { existsSync } = await import("node:fs");
const M = require(join(outDir, existsSync(join(outDir, "constants/infusions.js")) ? "constants/infusions.js" : "infusions.js"));
const {
  INFUSION_DRUGS, calculateInfusionRate, calculateInfusionRateTyped,
  computeRecipe, convertDoseUnit, evaluateGuardrails, formatConcentration,
  prepBaseConcentration, formatRate, formatAmount,
} = M;

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}
const drug = (id) => {
  const d = INFUSION_DRUGS.find((x) => x.id === id);
  assert.ok(d, `drug ${id} exists`);
  return d;
};
const close = (a, b, tol = 1e-9) =>
  assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≈ ${b}`);

// Independent first-principles rate: dose -> base amount/hr -> mL/hr.
function expectedRate(d, dose, unit, w, baseConcPerML) {
  let perHr; // mg/hr, units/hr or mmol/hr
  switch (unit) {
    case "ng/kg/min": perHr = dose * w * 60 / 1e6; break;
    case "mcg/kg/min": perHr = dose * w * 60 / 1000; break;
    case "mcg/kg/hr": perHr = dose * w / 1000; break;
    case "mg/kg/hr": perHr = dose * w; break;
    case "mg/kg/min": perHr = dose * w * 60; break;
    case "units/kg/hr": perHr = dose * w; break;
    case "units/kg/min": perHr = dose * w * 60; break;
    case "units/hr": perHr = dose; break;
    case "units/min": perHr = dose * 60; break;
    case "mcg/min": perHr = dose * 60 / 1000; break;
    case "mcg/hr": perHr = dose / 1000; break;
    case "mg/hr": perHr = dose; break;
    case "mmol/hr": perHr = dose / d.mmolPerMg; break; // -> mg/hr
    case "mmol/kg/hr": perHr = dose * w / d.mmolPerMg; break;
    default: throw new Error(`unhandled unit ${unit}`);
  }
  return perHr / baseConcPerML;
}
function independentBaseConc(c, w) {
  const toBase = (v, u) => (u === "mcg" ? v / 1000 : v);
  if (c.totalDrug_mg === -1) {
    return toBase(c.weightBasedPerKg * w, c.weightBasedUnit) / c.totalVolume_mL;
  }
  // Stored triple must be internally consistent in its declared unit.
  close(c.totalDrug_mg / c.totalVolume_mL, c.concentration_per_mL, 1e-9);
  return toBase(c.concentration_per_mL, c.unit);
}

test("count: 34 infusions (J4 removed 4 unproven)", () => {
  assert.equal(INFUSION_DRUGS.length, 34 /* K3: J4 removed nalbuphine/lorazepam/terlipressin/MgSO4-continuous */);
  assert.equal(new Set(INFUSION_DRUGS.map((d) => d.id)).size, 34);
  for (const id of ["nalbuphine-infusion","lorazepam-infusion","terlipressin","magnesium-infusion"])
    assert.ok(!INFUSION_DRUGS.some((d) => d.id === id), `${id} removed J4`);
});

test("every preparation: engine rate = independent recomputation at 3/10/30 kg, typical + max dose", () => {
  let checks = 0;
  for (const d of INFUSION_DRUGS) {
    d.standardConcentrations.forEach((c, idx) => {
      for (const w of [3, 10, 30]) {
        const base = independentBaseConc(c, w);
        const { basePerML } = prepBaseConcentration(d, idx, w);
        close(basePerML, base);
        for (const dose of [d.typicalDose ?? d.minDose, d.maxDose]) {
          const got = calculateInfusionRate(dose, d.primaryUnit, w, basePerML, { mmolPerMg: d.mmolPerMg });
          close(got, expectedRate(d, dose, d.primaryUnit, w, base));
          checks++;
        }
        // Recipe at labelled volume: valid, not rescaled, same concentration.
        const r = computeRecipe(d, idx, w, c.totalVolume_mL);
        assert.ok(r && r.isValid && !r.tooConcentrated, `${d.id}[${idx}] recipe valid`);
        assert.equal(r.rescaled, false, `${d.id}[${idx}] not rescaled at labelled volume`);
        close(r.finalConc_per_mL, base);
        close(r.drugML + r.diluentML, c.totalVolume_mL);
      }
    });
  }
  assert.ok(checks > 500, `rate checks=${checks}`);
});

test("F1 regression: PGE1 10 ng/kg/min, 3 kg, 1 mcg/mL = 1.8 mL/hr (was 0.0018)", () => {
  const d = drug("alprostadil");
  assert.equal(d.primaryUnit, "ng/kg/min");
  assert.equal(d.typicalDose, 10);
  const r = computeRecipe(d, 0, 3, 20);
  assert.equal(r.finalConcStr, "1 mcg/mL");
  assert.equal(r.totalAmountStr, "20 mcg");
  close(calculateInfusionRate(10, "ng/kg/min", 3, r.finalConc_per_mL), 1.8);
  close(calculateInfusionRateTyped(10, "ng/kg/min", 3, 1, "mcg"), 1.8);
  close(calculateInfusionRate(50, "ng/kg/min", 3, r.finalConc_per_mL), 9); // HL initial low end
  assert.ok(!r.tooConcentrated, "recipe no longer 'exceeds syringe'");
});

test("F2 regression: fentanyl weight-based 2 mcg/kg/hr, 10 kg = 10 mL/hr (was 0.01)", () => {
  const d = drug("fentanyl-infusion");
  const r = computeRecipe(d, 0, 10, 50);
  assert.equal(r.finalConcStr, "2 mcg/mL");
  close(calculateInfusionRate(2, "mcg/kg/hr", 10, r.finalConc_per_mL), 10);
  assert.equal(d.maxDose, 3, "HL usual max");
});

test("F3: unit switch converts the number (round-trips, all alternate units)", () => {
  close(convertDoseUnit(15, "mcg/kg/hr", "mg/hr", 10), 0.15);
  close(convertDoseUnit(5, "mcg/kg/min", "mcg/kg/hr", 10), 300);
  close(convertDoseUnit(0.1, "units/kg/hr", "units/kg/min", 10), 0.1 / 60);
  close(convertDoseUnit(10, "ng/kg/min", "mcg/kg/min", 3), 0.01);
  for (const d of INFUSION_DRUGS) {
    for (const u of d.alternateUnits ?? []) {
      const dose = d.typicalDose ?? d.minDose;
      const there = convertDoseUnit(dose, d.primaryUnit, u, 10, { mmolPerMg: d.mmolPerMg });
      assert.ok(isFinite(there) && there > 0, `${d.id} -> ${u}`);
      const back = convertDoseUnit(there, u, d.primaryUnit, 10, { mmolPerMg: d.mmolPerMg });
      close(back, dose, 1e-9);
      // Same physical dose must give the same pump rate in either unit.
      const { basePerML } = prepBaseConcentration(d, 0, 10);
      close(
        calculateInfusionRate(there, u, 10, basePerML, { mmolPerMg: d.mmolPerMg }),
        calculateInfusionRate(dose, d.primaryUnit, 10, basePerML, { mmolPerMg: d.mmolPerMg }),
      );
    }
  }
  assert.ok(Number.isNaN(convertDoseUnit(1, "mcg/kg/hr", "units/hr", 10)), "mass->units refused");
  assert.ok(Number.isNaN(convertDoseUnit(1, "mcg/kg/hr", "mg/hr", 0)), "per-kg without weight refused");
});

test("F10: mcg/hr and mmol/hr chips actually calculate", () => {
  close(calculateInfusionRate(100, "mcg/hr", 10, 0.01), 10); // 100 mcg/hr @10 mcg/mL
  // K3: MgSO4 continuous removed (J4); mmol ENGINE maths kept with the same figures
  const basePerML = 10; // 10 mg/mL; MgSO4 100 mg = 0.41 mmol
  close(calculateInfusionRate(10, "mg/kg/hr", 10, basePerML), 10);
  close(calculateInfusionRate(0.41, "mmol/hr", 10, basePerML, { mmolPerMg: 0.0041 }), 10, 1e-6);
  close(calculateInfusionRate(0.041, "mmol/kg/hr", 10, basePerML, { mmolPerMg: 0.0041 }), 10, 1e-6);
});

test("F4: nalbuphine infusion REMOVED (J4, no authentic range)", () => {
  assert.ok(!INFUSION_DRUGS.some((d) => d.id === "nalbuphine-infusion"));
});

test("F6/F17: MgSO4, amiodarone, furosemide, milrinone, NE/epi, lidocaine, insulin aligned to HL", () => {
  assert.ok(!INFUSION_DRUGS.some((d) => d.id === "magnesium-infusion"), "MgSO4 continuous removed J4");
  const am = drug("amiodarone-infusion");
  close(am.minDose, 0.3); close(am.maxDose, 0.9);
  assert.ok(am.absoluteCaps.length >= 2);
  assert.equal(drug("furosemide-infusion").maxDose, 0.4);
  const mil = drug("milrinone");
  assert.equal(mil.minDose, 0.25); assert.equal(mil.maxDose, 0.75);
  assert.ok(mil.standardConcentrations[0].label.startsWith("200 mcg/mL"), "milrinone 200 first");
  assert.equal(drug("norepinephrine").minDose, 0.05);
  assert.equal(drug("epinephrine-infusion").minDose, 0.05);
  assert.equal(drug("lidocaine-infusion").minDose, 20);
  assert.equal(drug("insulin").typicalDose, 0.1);
});

test("F12/unit practice: GTN neat, CaCl2 40, NE 80/160, vaso 0.4 first, dobutamine, dopamine, epi, PGE1 first", () => {
  const gtn = drug("nitroglycerin-infusion");
  assert.ok(gtn.standardConcentrations[0].label.includes("1000 mcg/mL"));
  assert.ok(/unit practice/i.test(gtn.standardConcentrations[0].label));
  assert.equal(gtn.maxDose, 5, "HL usual max displayed");
  assert.ok(/CONFLICT/.test(gtn.notes) && /10 mcg\/kg\/min/.test(gtn.notes));
  close(calculateInfusionRate(10, "mcg/kg/min", 10, prepBaseConcentration(gtn, 0, 10).basePerML), 6);

  const ca = drug("calcium-chloride-infusion");
  assert.ok(ca.standardConcentrations[0].label.startsWith("40 mg/mL"));
  assert.ok(ca.standardConcentrations[1].label.startsWith("20 mg/mL"));
  assert.equal(ca.typicalDose, 10);
  assert.ok(/twice the HL maximum/.test(ca.notes));
  close(calculateInfusionRate(10, "mg/kg/hr", 10, prepBaseConcentration(ca, 0, 10).basePerML), 2.5);

  const ne = drug("norepinephrine");
  assert.ok(ne.standardConcentrations[0].label.startsWith("80 mcg/mL"));
  assert.ok(ne.standardConcentrations[1].label.startsWith("160 mcg/mL"));
  close(calculateInfusionRate(0.1, "mcg/kg/min", 10, prepBaseConcentration(ne, 0, 10).basePerML), 0.75);

  const vaso = drug("vasopressin");
  assert.equal(vaso.primaryUnit, "units/kg/hr");
  assert.equal(vaso.typicalDose, 0.1);
  assert.ok(vaso.standardConcentrations[0].label.startsWith("0.4 units/mL"));
  close(calculateInfusionRate(0.1, "units/kg/hr", 10, prepBaseConcentration(vaso, 0, 10).basePerML), 2.5);

  const dob = drug("dobutamine");
  assert.equal(dob.minDose, 2); assert.equal(dob.maxDose, 20); assert.equal(dob.typicalDose, 5);
  assert.ok(dob.standardConcentrations.some((c) => c.label.startsWith("4000")));
  assert.ok(dob.standardConcentrations.some((c) => c.label.startsWith("5000")));
  assert.ok(/unit practice runs 5.20/.test(dob.rangeNote));

  assert.ok(drug("dopamine").standardConcentrations[0].label.startsWith("4000"));
  const epi = drug("epinephrine-infusion");
  for (const s of ["20 mcg/mL", "40 mcg/mL", "60 mcg/mL"]) {
    assert.ok(epi.standardConcentrations.some((c) => c.label.startsWith(s)), `epi ${s}`);
  }
  assert.ok(drug("alprostadil").standardConcentrations[0].label.startsWith("1 mcg/mL"));
});

test("F7/F8: esmolol premix-only, cisatracurium note, rocuronium 10 mg/mL, stock vial only", () => {
  const es = drug("esmolol");
  const premix = es.standardConcentrations[1];
  assert.ok(/PREMIXED/.test(premix.label) && premix.undiluted);
  const r = computeRecipe(es, 1, 10, 100);
  assert.ok(r.isValid && !r.tooConcentrated && r.diluentML === 0);
  assert.ok(!/0\.625/.test(drug("cisatracurium-infusion").notes));
  const roc = drug("rocuronium-infusion");
  assert.equal(roc.vialConc_per_mL, 10);
  close(computeRecipe(roc, 0, 10, 50).drugML, 5); // 50 mg from 10 mg/mL
  // No custom vial-strength entry (user order 2026-12-22): draw-up always
  // uses the stock vial strength; an extra argument can never change it.
  const dob = drug("dobutamine");
  const a = computeRecipe(dob, 1, 10, 50);        // stock 12.5 mg/mL
  const b = computeRecipe(dob, 1, 10, 50, 50);    // ignored — no override path
  close(a.drugML, 20); close(b.drugML, 20);
  assert.equal(a.vialConcUsed, 12.5); assert.equal(b.vialConcUsed, 12.5);
  assert.equal(a.totalAmountStr, b.totalAmountStr);
  close(a.finalConc_per_mL, b.finalConc_per_mL);
});

test("F9: units-drugs display in units/mL, never mcg/mL", () => {
  assert.equal(formatConcentration(0.4, "units"), "0.4 units/mL");
  assert.equal(formatConcentration(100, "units"), "100 units/mL");
  assert.equal(formatConcentration(0.5, "units"), "0.5 units/mL");
  for (const id of ["vasopressin", "heparin", "insulin"]) {
    const d = drug(id);
    d.standardConcentrations.forEach((c, i) => {
      const r = computeRecipe(d, i, 10, c.totalVolume_mL);
      assert.ok(/units\/mL$/.test(r.finalConcStr), `${id} ${r.finalConcStr}`);
    });
  }
});

test("F11: rescaling is flagged, never silent", () => {
  const snp = drug("nitroprusside-infusion"); // 250 mL bag
  const bag = computeRecipe(snp, 0, 10, 250);
  const syr = computeRecipe(snp, 0, 10, 50);
  assert.equal(bag.rescaled, false);
  assert.equal(syr.rescaled, true);
  assert.equal(syr.sourceVolumeML, 250);
  close(bag.finalConc_per_mL, syr.finalConc_per_mL);
  assert.notEqual(bag.totalAmountStr, syr.totalAmountStr);
});

test("F5: guardrails — out-of-range, caps, pump rate, duration, weight", () => {
  const gtn = drug("nitroglycerin-infusion");
  let g = evaluateGuardrails({ drug: gtn, dose: 10, doseUnit: "mcg/kg/min", weightKg: 10, rateMLhr: 6, containerML: 10 });
  assert.equal(g.level, "danger"); assert.ok(g.outOfRange);
  const hep = drug("heparin");
  g = evaluateGuardrails({ drug: hep, dose: 40, doseUnit: "units/kg/hr", weightKg: 50, rateMLhr: 20, containerML: 50 });
  assert.ok(g.capExceeded && g.level === "danger", "heparin 1650 cap");
  const sal = drug("salbutamol-infusion");
  g = evaluateGuardrails({ drug: sal, dose: 2, doseUnit: "mcg/kg/min", weightKg: 30, rateMLhr: 18, containerML: 50 });
  assert.ok(g.capExceeded, "salbutamol 20 mcg/min cap at 30 kg");
  const dop = drug("dopamine");
  g = evaluateGuardrails({ drug: dop, dose: 5, doseUnit: "mcg/kg/min", weightKg: 10, rateMLhr: 180, containerML: 50 });
  assert.equal(g.level, "danger", "pump rate + duration");
  g = evaluateGuardrails({ drug: dop, dose: 5, doseUnit: "mcg/kg/min", weightKg: 200, rateMLhr: 1, containerML: 50 });
  assert.equal(g.level, "danger", "implausible weight");
  g = evaluateGuardrails({ drug: dop, dose: 5, doseUnit: "mcg/kg/min", weightKg: 10, rateMLhr: 0.75, containerML: 50 });
  assert.equal(g.level, "ok", `in-range quiet: ${g.messages}`);
});

test("F13/F14/F16: typicals, SNP threshold, heparin/insulin/propofol/lorazepam framing, aminophylline bands", () => {
  assert.equal(drug("phenylephrine").typicalDose, 0.25);
  assert.ok(drug("phenylephrine").standardConcentrations[0].label.startsWith("40"));
  assert.equal(drug("terbutaline-infusion").typicalDose, 0.3);
  assert.ok(drug("nitroprusside-infusion").warnings.join(" ").includes("> 48 hr"));
  assert.ok(/8000/.test(drug("heparin").notes) && /anti-Xa 0\.3–0\.7/.test(drug("heparin").notes));
  assert.ok(!/60–85/.test(JSON.stringify(drug("heparin"))));
  assert.ok(/NOT routine PICU sedation/.test(drug("propofol-infusion").indication));
  assert.ok(!INFUSION_DRUGS.some((d) => d.id === "lorazepam-infusion"), "lorazepam removed J4");
  assert.ok(/AGE-BANDED/.test(drug("aminophylline-infusion").notes));
});

test("F15/F18: no false HL citations or implausible guideline strings", () => {
  const banned = /PADIS|SSC Pediatric 2024|EASL|ESC Pediatric|Neurocritical Care Society 2024|BTS 2023|GINA 2024|PALICC 2023/;
  for (const d of INFUSION_DRUGS) {
    assert.ok(!banned.test(d.reference ?? ""), `${d.id} reference: ${d.reference}`);
  }
  for (const id of ["levosimendan", "atracurium-infusion", "cisatracurium-infusion"]) {
    assert.ok(/no (Harriet Lane|HL)/i.test(drug(id).reference), `${id} HL-silent labelled`);
  }
  for (const id of ["propofol-infusion", "clonidine-infusion", "salbutamol-infusion"]) {
    assert.ok(!/^Harriet Lane 24e$/.test(drug(id).reference), `${id} partial-HL not bare-cited`);
  }
});

test("typical dose is inside displayed range for every drug", () => {
  for (const d of INFUSION_DRUGS) {
    // K3: ketamine is a single HL rate (1 mg/kg/hr asthma), not a range
    assert.ok(d.id === "ketamine-infusion" ? (d.minDose === 1 && d.maxDose === 1) : d.minDose < d.maxDose, d.id);
    assert.ok(d.typicalDose >= d.minDose && d.typicalDose <= d.maxDose,
      `${d.id} typical ${d.typicalDose} in ${d.minDose}–${d.maxDose}`);
  }
});


test("2A guardrails: zero/NaN dose or weight is danger, never ok", () => {
  const dop = drug("dopamine");
  for (const bad of [
    { dose: 0, weightKg: 10, rateMLhr: 0 },
    { dose: -5, weightKg: 10, rateMLhr: 0 },
    { dose: NaN, weightKg: 10, rateMLhr: 0 },
    { dose: 5, weightKg: 0, rateMLhr: 0 },
    { dose: 5, weightKg: -10, rateMLhr: 0 },
    { dose: 5, weightKg: NaN, rateMLhr: NaN },
  ]) {
    const g = evaluateGuardrails({ drug: dop, doseUnit: "mcg/kg/min", containerML: 50, ...bad });
    assert.equal(g.level, "danger", JSON.stringify(bad));
    assert.ok(g.messages.length > 0);
  }
});

test("2A vecuronium range = HL age bands; clonidine non-HL status explicit", () => {
  const vec = drug("vecuronium-infusion");
  assert.equal(vec.minDose, 1); assert.equal(vec.maxDose, 2.5); assert.equal(vec.typicalDose, 1.5);
  assert.ok(/1–1\.5/.test(vec.rangeNote) && /1\.5–2\.5/.test(vec.rangeNote));
  const clo = drug("clonidine-infusion");
  assert.ok(/NOT a Harriet Lane/.test(clo.rangeNote));
  assert.ok(/no IV infusion/.test(clo.reference));
});

test("3A guardrails: rate exactly 0 with valid dose/weight is danger, never ok", () => {
  const dop = drug("dopamine");
  const g = evaluateGuardrails({ drug: dop, dose: 5, doseUnit: "mcg/kg/min", weightKg: 10, rateMLhr: 0, containerML: 50 });
  assert.equal(g.level, "danger");
  assert.ok(g.messages.some((m) => /zero/i.test(m)));
  const g2 = evaluateGuardrails({ drug: dop, dose: 5, doseUnit: "mcg/kg/min", weightKg: 10, rateMLhr: 3, containerML: 0 });
  assert.equal(g2.level, "danger");
});

test("5A: tiny nonzero rates/amounts never display as zero", () => {
  assert.equal(formatRate(0.00015), "0.00015 mL/hr");
  assert.equal(formatRate(0.04), "0.040 mL/hr");
  assert.ok(!/^0(\.0+)?\s/.test(formatAmount(0.00015, "units")));
  assert.ok(!/^0(\.0+)?\s/.test(formatConcentration(0.00001, "units")));
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
