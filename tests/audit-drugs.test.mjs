/**
 * Domain A audit regression tests (2026-12-12) — drugs data + dose engines.
 * Run: node --test tests/audit-drugs.test.mjs   (also runnable directly)
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
import test from "node:test";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-audit-drugs-"));

execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/drugs.ts", "constants/formularyConverted.ts", "constants/allDrugs.ts",
  "data/formularyData.ts", "data/hlNewDrugs1.ts", "data/hlNewDrugs2.ts",
  "data/hlNewDrugs3.ts", "data/hlNewDrugs4.ts", "data/allFormularyDrugs.ts",
  "lib/renal.ts", "lib/highAlert.ts", "lib/indications.ts", "lib/lasa.ts", "lib/search.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });

const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const { DRUGS, calculateDose } = R("constants/allDrugs.js");
const { FORMULARY_DRUGS, calculateFormularyDose } = R("data/allFormularyDrugs.js");
const { renalCaution } = R("lib/renal.js");
const { isHighAlertDrug } = R("lib/highAlert.js");
const { CONDITION_GROUPS } = R("lib/indications.js");
const { LASA_PAIRS } = R("lib/lasa.js");
const { DRUG_ALIASES } = R("lib/search.js");

const get = (id) => DRUGS.find((d) => d.id === id);
const fget = (id) => FORMULARY_DRUGS.find((d) => d.id === id);

test("true counts after cleanup", () => {
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */ /* loop-20A duplicate Senna removed */ /* loop-19A duplicate HCQ removed */); // 4A: cipro/oseltamivir duplicates removed
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */ /* loop-20A duplicate Senna removed */ /* loop-19A duplicate HCQ + pip-taz entries removed */);
  assert.equal(new Set(DRUGS.map((d) => d.id)).size, DRUGS.length);
  assert.equal(new Set(FORMULARY_DRUGS.map((d) => d.id)).size, FORMULARY_DRUGS.length);
});

test("garbage and duplicate entries removed", () => {
  for (const id of ["fx-intravenous-use", "fx-note", "fx-ampicillin-sulbactam", "furosemide-respiratory"]) {
    assert.equal(get(id), undefined, id);
  }
  assert.ok(!DRUGS.some((d) => /^(intravenous use|note)$/i.test(d.name) || /tdd po/i.test(d.name)));
  assert.ok(!FORMULARY_DRUGS.some((d) => /^(intravenous use|note)$/i.test(d.name) || /tdd po/i.test(d.name)));
});

test("no zero / artefact / inverted rows anywhere", () => {
  for (const d of DRUGS) for (const r of d.doses) {
    for (const v of [r.value, r.min, r.max].filter((x) => x !== undefined)) assert.ok(v > 0, `${d.id} nonpositive`);
    if (r.min !== undefined && r.max !== undefined) assert.ok(r.min <= r.max, d.id);
    if (!r.perKg && /^g(\/dose)?$/i.test(r.unit)) assert.ok((r.value ?? r.max ?? 0) < 10, `${d.id} fixed gram`);
    if (r.maxDose) assert.match(r.maxDose.trim(), /^[\d,.]+\s*(mcg|mg|g|units?|mL|mEq|IU|mg PE)(\/kg)?(\/(dose|day|24 hr|hr)| \(single dose\))?$/i, `${d.id} garbled maxDose ${r.maxDose}`); // loop-21A: per-kg cap strings (e.g. 90 mg/kg/day) are stated maxima, not garbled
  }
  for (const d of FORMULARY_DRUGS) for (const r of d.dosing) {
    for (const v of [r.value, r.min, r.max].filter((x) => x !== undefined)) assert.ok(v > 0, `${d.id} nonpositive`);
    if (!r.perKg && /^g(\/dose)?$/i.test(r.unit)) assert.ok((r.value ?? r.max ?? 0) < 10, `${d.id} fixed gram`);
  }
});

test("engines never invert ranges and reject invalid weight/age", () => {
  for (const d of DRUGS) for (const r of d.doses) for (const w of [0.5, 3, 10, 30, 70, 100]) {
    const res = calculateDose(r, w, 60);
    const m = res.dose.match(/([\d.]+)\s*–\s*([\d.]+)/);
    if (m) assert.ok(+m[1] <= +m[2], `${d.id} ${w}kg ${res.dose}`);
    assert.ok(!/NaN|undefined|Infinity/.test(res.dose), d.id);
  }
  for (const d of FORMULARY_DRUGS) for (const r of d.dosing) for (const w of [0.5, 3, 10, 30, 70, 100]) {
    const res = calculateFormularyDose(r, w, 60);
    const m = res.calculated.match(/([\d.]+)\s*–\s*([\d.]+)/);
    if (m) assert.ok(+m[1] <= +m[2], `${d.id} ${w}kg ${res.calculated}`);
  }
  const para = get("paracetamol").doses[0];
  for (const w of [0, -5, NaN, Infinity, 1000]) assert.equal(calculateDose(para, w).dose, "—");
  assert.equal(calculateDose(para, 10, -1).dose, "—");
  assert.equal(calculateDose(para, 10, 999).dose, "—");
  assert.equal(calculateFormularyDose(FORMULARY_DRUGS[0].dosing[0], 0).calculated, "—");
  assert.equal(calculateFormularyDose(FORMULARY_DRUGS[0].dosing[0], -10).calculated, "—");
});

test("named critical artefacts fixed", () => {
  assert.match(calculateDose(get("fx-etomidate").doses[0], 10).dose, /^3 mg/);
  assert.equal(get("fx-etomidate").doses[0].route, "IV");
  assert.match(calculateDose(get("fx-warfarin").doses[0], 10, 60).dose, /^2 mg/); // loop8A: gated >=1 mo (HL infant/child)
  assert.ok(!JSON.stringify(get("fx-warfarin")).includes("1639"));
  assert.equal(get("fx-cefazolin").doses[0].route, "IV/IM");
  assert.ok(!get("fx-cefazolin").doses.some((r) => r.unit === "g"));
  assert.ok(get("fx-cidofovir").doses.some((r) => r.value === 5 && /mg\/kg/.test(r.unit)));
  assert.ok(get("fx-cidofovir").doses.some((r) => r.calculable === false && /probenecid/i.test(r.label)));
  assert.ok(!get("fx-methimazole").doses.some((r) => /IV/.test(r.route)));
  assert.match(calculateDose(get("fx-penicillin-g-preparations-benzathine").doses[0], 10, 24).dose, /250000/); // loop9: gated over 1 mo
  assert.match(calculateDose(get("fx-caffeine-citrate").doses[0], 1, 0).dose, /20 – 25 mg/); // neonatal age gate (2A W-5)
  assert.equal(get("fx-cyclopentolate").doses[0].route, "Ophthalmic");
  assert.equal(get("fx-cyclopentolate").doses[0].calculable, false);
  assert.ok(get("fx-epoetin-alfa").doses.every((r) => /units\/kg/.test(r.unit)));
  assert.ok(get("fx-sirolimus").doses.every((r) => r.calculable === false));
  assert.ok(get("fx-mycophenolate").doses.every((r) => r.calculable === false && /m²/.test(r.unit)));
  assert.match(calculateDose(get("fx-sodium-polystyrene-sulfonate").doses[0], 3, 12).dose, /^3 g/); // loop9: gated 1 mo and over
  assert.equal(get("fx-sodium-phosphate").doses[0].calculable, false);
  assert.match(calculateDose(get("fx-ivermectin").doses[0], 30, 120).dose, /4500 – 6000 mcg/); // loop8A: >=15 kg / >=2 yr gate, no 200 mcg cap
  assert.equal(get("fx-azelastine-and-fluticasone").doses[0].route, "Intranasal");
});

test("routes corrected", () => {
  const routeOf = (id) => get(id).doses.map((r) => r.route).join(" ");
  assert.match(routeOf("fx-enoxaparin"), /SC/);
  assert.doesNotMatch(routeOf("fx-enoxaparin"), /Oral/);
  assert.match(routeOf("fx-valganciclovir"), /Oral/);
  assert.doesNotMatch(routeOf("fx-valganciclovir"), /\bIV\b/);
  for (const id of ["fx-alteplase", "fx-alprostadil", "fx-isoproterenol", "fx-cefotaxime", "fx-cefepime"]) {
    if (get(id)) assert.doesNotMatch(routeOf(id), /Oral/, id);
  }
});

test("propranolol HL caps, starting dose, haemangioma, renal badge off", () => {
  const p = get("propranolol");
  assert.equal(calculateDose(p.doses[0], 20, 6).dose, "0.2 – 1 mg"); // infant cap 1 mg
  assert.equal(calculateDose(p.doses[1], 50, 120).dose, "0.5 – 3 mg"); // child cap 3 mg
  assert.ok(p.doses.some((r) => r.min === 0.5 && r.max === 1 && /starting/i.test(r.label)));
  assert.ok(p.doses.some((r) => r.min === 2 && r.max === 4 && r.maxDailyDose_num === 60));
  assert.ok(p.doses.some((r) => r.value === 1.7 && /haemangioma/i.test(r.label)));
  assert.equal(renalCaution(p), null);
  assert.ok(p.hepaticAdjustment);
});

test("cap basis: flumazenil, vancomycin, streptomycin, amoxicillin formulary", () => {
  assert.equal(calculateDose(get("flumazenil").doses[0], 80, 180).dose, "0.2 mg"); // 6A: row gated >=12 mo per HL
  const vanc = get("vancomycin").doses.find((r) => r.value === 15 && r.minAgeMonths === 1);
  assert.equal(vanc.value, 15);
  assert.equal(vanc.maxSingleDose_num, 2500);
  const strep = get("fx-streptomycin-sulfate").doses[0];
  assert.ok(!/2800/.test(calculateDose(strep, 70).dose));
  const amox = calculateFormularyDose(fget("f-amoxicillin-tab").dosing[0], 70, 120);
  assert.equal(amox.calculated, "1750 – 2625 mg/day"); // G2 2026-12-20: HL Q8-12, 875 mg single x3 conservative daily ceiling; not inverted
});

test("floors and age gates enforced", () => {
  assert.equal(calculateDose(get("atropine").doses[0], 2, 12).dose, "0.1 mg");
  assert.equal(calculateDose(get("tramadol").doses[0], 20, 60).dose, "—");
  assert.equal(calculateDose(get("tigecycline").doses[0], 20, 60).dose, "—");
  assert.equal(calculateDose(get("fx-levothyroxine").doses[4], 30, 150).dose, "120 – 150 mcg/day"); // loop-28A: 12.5 yr is HL 6-12 yr band
});

test("BSA / weight-band containment", () => {
  for (const id of ["fx-rivaroxaban", "fx-dabigatran-etexilate-mesylate", "fx-bosentan", "fx-posaconazole"]) {
    assert.ok(get(id).doses.every((r) => r.calculable === false), id);
    assert.equal(calculateDose(get(id).doses[0], 10).dose, "See notes");
  }
});

test("GTN alias resolves; streptokinase local protocol capped", () => {
  assert.ok(get("nitroglycerin"));
  assert.equal(DRUG_ALIASES.gtn, "nitroglycerin");
  const sk = get("streptokinase-intrapleural");
  assert.equal(calculateDose(sk.doses[1], 40, 60).dose, "250000 units");
  assert.match(sk.reference, /unit protocol confirmed by user decision/); // branding rule: no hospital name (loop 2D)
  assert.doesNotMatch(sk.reference, /Indus/);
});

test("renal and high-alert expansion", () => {
  assert.ok(DRUGS.filter((d) => renalCaution(d)).length >= 50);
  for (const id of ["propofol", "atracurium", "cisatracurium", "ceftriaxone", "rocuronium"]) {
    assert.equal(renalCaution(get(id)), null, id);
  }
  assert.ok(DRUGS.filter((d) => isHighAlertDrug(d)).length >= 100);
  for (const id of ["phenobarbital", "vancomycin", "gentamicin", "tramadol", "fx-etomidate"]) {
    assert.ok(isHighAlertDrug(get(id)), id);
  }
});

test("indication / LASA / alias targets all resolve", () => {
  const ids = new Set(DRUGS.map((d) => d.id));
  for (const g of CONDITION_GROUPS) for (const id of g.drugIds) assert.ok(ids.has(id), id);
  for (const p of LASA_PAIRS) { assert.ok(ids.has(p.a), p.a); assert.ok(ids.has(p.b), p.b); }
  const names = DRUGS.map((d) => `${d.name} ${d.genericName ?? ""}`.toLowerCase());
  for (const [alias, target] of Object.entries(DRUG_ALIASES)) {
    assert.ok(names.some((n) => n.includes(target.toLowerCase())), `${alias} -> ${target}`);
  }
});

test("no Roman Urdu clinical fragments in base entries", () => {
  const base = DRUGS.filter((d) => !d.id.startsWith("fx-"));
  const text = JSON.stringify(base);
  assert.doesNotMatch(text, /\b(karein|lazmi|bachon|saal|dafa|rozana|nahi|sakta|chahiye|rakhein|wala|shuru|baghair|ehtiyat|shadeed|umar|chhote|bukhar|khane|raat|hafte|waqt|tarjeeh|peshab|jild|laal|ahista|mashwara|daant|rangat|wajah|mukkammal|muddat|tayyar|khatarnak|doran|zyada|doosre|din me|me he|ho sakta)\b/i);
});

test("dexamethasone syrup concentration matches HL formulation", () => {
  assert.equal(fget("f-dexamethasone-syrup").concentrationMgPerMl, 0.1);
});

test("figure sweep (Domain H): wrong-basis / wrong-route artefacts stay fixed", () => {
  // base calculator basis fixes
  const mp = get("methylprednisolone").doses[0];
  assert.equal(mp.unit, "mg/kg/day"); assert.equal(mp.maxDailyDose_num, 60);
  assert.ok(get("aminophylline").doses.some((r) => r.min === 1 && r.max === 2 && r.unit === "mg/kg/dose"));
  assert.ok(!get("aminophylline").doses.some((r) => r.unit === "mg/kg/day"));
  assert.equal(get("protamine").doses[0].calculable, false);
  assert.ok(get("salbutamol").doses.some((r) => r.value === 15 && r.unit === "mcg/kg"));
  assert.equal(get("heparin").doses[0].maxSingleDose_num, 8000);
  // converted route/figure fixes
  for (const id of ["fx-cefotetan", "fx-cefoxitin", "fx-oxacillin", "fx-nafcillin"]) {
    assert.ok(!get(id).doses.some((r) => r.route === "Oral"), id);
  }
  assert.ok(!get("fx-cefpodoxime-proxetil").doses.some((r) => r.value === 15));
  assert.ok(!get("fx-cortisone-acetate").doses.some((r) => r.unit === "g"));
  assert.ok(get("fx-glycerin").doses.every((r) => r.route === "Rectal" && r.calculable === false));
  assert.ok(get("fx-mineral-oil").doses.every((r) => r.route !== "IV"));
  assert.ok(get("fx-carbamide-peroxide").doses.every((r) => r.route === "Otic"));
  assert.ok(get("fx-pimecrolimus").doses.every((r) => r.route === "Topical" && r.calculable === false));
  assert.ok(get("fx-silver-sulfadiazine").doses.every((r) => r.route === "Topical"));
  assert.ok(!get("fx-sucralfate").doses.some((r) => r.route === "IV"));
  assert.ok(!get("fx-phenazopyridine-hcl").doses.some((r) => r.route === "IV"));
  assert.ok(get("fx-sulfasalazine").doses.some((r) => r.unit === "mg/kg/day" && r.min === 30));
  assert.ok(get("fx-domperidone").doses.every((r) => r.max === 0.25));
  assert.ok(get("fx-formoterol-fumarate").doses.every((r) => r.calculable === false));
  // formulary fixes
  assert.equal(fget("f-milrinone-inotrope").dosing[0].value, 50);
  assert.equal(fget("f-aciclovir-iv").dosing[0].value, 20); // neonatal HSV row first (5A)
  assert.equal(fget("f-aciclovir-iv").dosing[0].adultMaxDose_num, undefined);
  assert.equal(fget("f-vancomycin-iv").dosing.find((r) => r.value === 15 && r.minAgeMonths === 1).maxSingleDose_num, 2500);
  assert.ok(!FORMULARY_DRUGS.some((d) => d.dosing.some((r) => /ampicillin/i.test(d.name) && r.min === 1 && r.max === 2 && r.unit === "mg/kg/day")));
  // no calculable oral dose for known topical/otic/ophthalmic-only products
  for (const name of [/pimecrolimus/i, /silver sulfadiazine/i, /carbamide peroxide/i, /tazarotene/i, /benzoyl peroxide/i]) {
    for (const d of DRUGS.filter((x) => name.test(x.name))) {
      assert.ok(!d.doses.some((r) => r.route === "Oral" && r.calculable !== false), d.id);
    }
  }
});

/* ---- Fix loop 2A (reaudit1 drugs/infusions) regression tests ---- */
import { readFileSync } from "node:fs";

test("2A C-1/C-2: clotrimazole and EMLA can never calculate as oral/IM gram doses", () => {
  for (const d of [get("fx-clotrimazole"), fget("f-clotrimazole-tablet")]) {
    const rows = d.doses ?? d.dosing;
    assert.ok(!rows.some((r) => r.route === "Oral" && (r.value ?? 0) >= 1 && r.unit === "g"), d.id);
    const vag = rows.find((r) => /intravaginal/i.test(r.route));
    assert.ok(vag && vag.calculable === false && vag.minAgeMonths === 156 /* loop-13A >12 */, d.id);
    const troche = rows.find((r) => r.value === 10 && r.unit === "mg");
    assert.ok(troche && troche.minAgeMonths === 36, d.id);
  }
  for (const d of [get("fx-lidocaine-and-prilocaine"), fget("f-lidocaine-and-prilocaine-tablet")]) {
    const rows = d.doses ?? d.dosing;
    assert.ok(rows.every((r) => /topical/i.test(r.route) && r.calculable === false), d.id);
    assert.ok(!rows.some((r) => /\bIM\b/.test(r.route)), d.id);
  }
});

test("2A W-1/W-2: fluoroquinolone systemic routes and valacyclovir oral-only", () => {
  assert.ok(!JSON.stringify(get("fx-ciprofloxacin")).includes("Otic/Ophthalmic"));
  assert.ok(get("fx-ciprofloxacin").doses.some((r) => r.route === "Oral" && r.calculable !== false));
  assert.ok(get("fx-ciprofloxacin").doses.some((r) => r.route === "IV" && r.calculable !== false)); // 4A: IV merged into canonical entry
  assert.ok(get("fx-levofloxacin").doses.every((r) => r.route === "IV/Oral"));
  assert.equal(calculateDose(get("fx-levofloxacin").doses[0], 10, 24).dose, "100 mg/dose");
  assert.equal(calculateDose(get("fx-levofloxacin").doses[0], 10, 120).dose, "—"); // age band
  for (const d of [get("fx-valacyclovir"), fget("f-valacyclovir-syrup")]) {
    const rows = d.doses ?? d.dosing;
    assert.ok(!rows.some((r) => /\bIV\b/.test(r.route)), d.id);
  }
  assert.equal(calculateDose(get("fx-valacyclovir").doses[0], 70, 120).dose, "1000 mg/dose"); // capped
});

test("2A W-3: no calculable fixed dose >=250 mg without label + age/weight gate", () => {
  const mgEq = (r) => {
    const v = r.value ?? r.max ?? r.min; if (v == null) return 0;
    const u = r.unit.toLowerCase();
    if (/^g\b|^g\//.test(u)) return v * 1000;
    if (u.startsWith("mg")) return v;
    if (u.startsWith("mcg")) return v / 1000;
    return 0;
  };
  const gated = (r) => r.label && (r.minAgeMonths != null || r.maxAgeMonths != null || r.minWeightKg != null || r.maxWeightKg != null);
  for (const d of DRUGS) for (const r of d.doses) {
    if (!r.perKg && r.calculable !== false && mgEq(r) >= 250) assert.ok(gated(r), `${d.id} ${JSON.stringify(r)}`);
  }
  for (const d of FORMULARY_DRUGS) for (const r of d.dosing) {
    if (!r.perKg && r.calculable !== false && mgEq(r) >= 250) assert.ok(gated(r), `${d.id} ${JSON.stringify(r)}`);
  }
  // named examples calculate only inside their band
  assert.equal(calculateDose(get("fx-famciclovir").doses[0], 20, 120).dose, "—");
  assert.equal(calculateDose(get("fx-famciclovir").doses[0], 50, 180).dose, "500 mg");
  assert.equal(calculateDose(get("fx-letermovir").doses.find((r) => r.value === 480), 20, 120).dose, "—");
  assert.equal(calculateDose(get("fx-metformin").doses.find((r) => r.value === 500), 20, 60).dose, "—");
  assert.equal(calculateDose(get("fx-valsartan").doses.find((r) => !r.perKg), 30, 120).dose, "—");
  // albendazole deduplicated and gated in calculator too
  assert.equal(get("fx-albendazole").doses.filter((r) => r.value === 400).length, 1);
  assert.equal(calculateDose(get("fx-albendazole").doses[0], 8, 60).dose, "—"); // under 10 kg
  assert.equal(calculateDose(get("fx-albendazole").doses[0], 15, 60).dose, "400 mg");
  // ethambutol triple presentation gone
  assert.ok(!get("fx-ethambutol-hcl").doses.some((r) => r.unit === "mg/kg/day"));
});

test("2A W-5: population limits encoded (propranolol, voriconazole, caffeine, remdesivir)", () => {
  const haem = get("propranolol").doses.find((r) => r.value === 1.7);
  assert.equal(calculateDose(haem, 70, 180).dose, "—");
  assert.equal(calculateDose(haem, 5, 4).dose, "8.5 mg");
  const vori = get("fx-voriconazole");
  assert.ok(!vori.doses.some((r) => calculateDose(r, 70, 180).dose === "630 mg"));
  assert.ok(vori.doses.some((r) => calculateDose(r, 70, 180).dose === "400 mg/dose")); // adult load cap
  assert.equal(calculateDose(get("fx-caffeine-citrate").doses[0], 70, 180).dose, "—");
  assert.equal(calculateDose(get("fx-caffeine-citrate").doses[0], 1, 0).dose, "20 – 25 mg/dose");
  const rem = get("remdesivir");
  assert.equal(calculateDose(rem.doses[0], 70, 120).dose, "—"); // weight band
  assert.equal(calculateDose(rem.doses[2], 70, 120).dose, "200 mg"); // fixed >=40 kg
  assert.equal(calculateDose(rem.doses[0], 2, 12).dose, "—"); // under 3 kg
});

test("2A W-6 + cross-screen: cisatracurium/vecuronium aligned, GTN max, alprostadil conflict", () => {
  const cis = get("cisatracurium");
  assert.ok(!JSON.stringify(cis).includes("37.5 mcg/kg/hr ="));
  assert.ok(!/PALICC/.test(cis.reference));
  assert.equal(cis.doses[2].min, 1); assert.equal(cis.doses[2].max, 2); // J7 label range, 2 yr and over
  assert.equal(get("vecuronium").doses[2].min, 1);
  assert.equal(get("vecuronium").doses[2].max, 1.5); // G1: HL infant >7wk-1yr band
  assert.equal(get("vecuronium").doses[3].min, 1.5); assert.equal(get("vecuronium").doses[3].max, 2.5); // G1: HL >1yr
  assert.ok(get("nitroglycerin").doses.some((r) => r.value === 20 && /maximum/i.test(r.label)));
  const alp = get("fx-alprostadil");
  assert.ok(alp.doses.some((r) => r.value === 0.01 && /10 ng/.test(r.label)));
  assert.ok(/CONFLICT/.test(alp.doses[0].notes));
});

test("2A misleading: exact both-basis duplicates and unlabelled population rows", () => {
  const perDay = (f) => {
    if (!f) return null; const s = f.toLowerCase();
    const m = s.match(/q\s?(\d+)\s*(h|hr)/) || s.match(/every\s+(\d+)\s*(h|hr|hours)/);
    if (m) return 24 / +m[1];
    if (/four times|qid/.test(s)) return 4;
    if (/three times|tid/.test(s)) return 3;
    if (/twice|bid/.test(s) && !/once daily/.test(s)) return 2;
    if (/once daily|q24/.test(s)) return 1;
    return null;
  };
  for (const d of DRUGS) for (const day of d.doses) {
    if (!day.perKg || !(/\/day/.test(day.unit) || day.doseBasis === "per-day")) continue;
    for (const dose of d.doses) {
      if (dose === day || !dose.perKg || /\/day/.test(dose.unit) || dose.route !== day.route) continue;
      const f = perDay(dose.frequency); if (!f) continue;
      const dlo = dose.min ?? dose.value, dhi = dose.max ?? dose.value;
      const ylo = day.min ?? day.value, yhi = day.max ?? day.value;
      // 6A: age-disjoint rows (e.g. rimantadine 1-9 yr vs 10 yr+) are not duplicates
      const disjoint = (day.maxAgeMonths != null && dose.minAgeMonths != null && day.maxAgeMonths <= dose.minAgeMonths)
        || (dose.maxAgeMonths != null && day.minAgeMonths != null && dose.maxAgeMonths <= day.minAgeMonths);
      if (disjoint) continue;
      const close = (a, b) => Math.abs(a - b) <= Math.max(0.02, Math.abs(b) * 0.02);
      assert.ok(!(close(dlo * f, ylo) && close(dhi * f, yhi)), `${d.id} arithmetic duplicate remains`);
    }
  }
  for (const id of ["fx-ganciclovir", "fx-cefiderocol", "fx-flucytosine", "fx-fomepizole", "fx-oseltamivir", "fx-chloramphenicol"]) {
    assert.ok(get(id).doses.every((r) => r.label), `${id} rows labelled`);
  }
  assert.ok(get("fx-fomepizole").doses.some((r) => /HAEMODIALYSIS/.test(r.label) && r.calculable === false));
  assert.ok(get("digoxin").doses.filter((r) => /Maintenance/.test(r.label)).every((r) => r.minAgeMonths != null || r.maxAgeMonths != null));
  assert.ok(get("gentamicin").doses.some((r) => r.calculable === false && /PMA\/PNA/.test(r.label)));
});

test("2A citations/OCR/placeholders: no false strings, pages added, no continued artefacts", () => {
  const banned = /PADIS|SSC Pediatric 2024|BTS 2023|GINA 2024|Neurocritical Care Society 2024|PALICC 2023|Manufacturer dosing/;
  for (const d of [...DRUGS, ...FORMULARY_DRUGS]) {
    assert.ok(!banned.test(d.reference ?? ""), `${d.id} ${d.reference}`);
    assert.ok(!/continued/i.test(JSON.stringify(d)), `${d.id} OCR artefact`);
    assert.ok(!/^Refer to Harriet Lane/.test(d.drugClass ?? ""), d.id);
  }
  const bare = [...DRUGS, ...FORMULARY_DRUGS].filter((d) => d.reference === "Harriet Lane 24e").length;
  assert.ok(bare < 150, `bare HL citations down from 837 to ${bare}`);
  assert.match(get("fx-clotrimazole").reference, /p\.938/);
  assert.match(get("propranolol").reference, /p\.1185/);
});

test("2A guardrails: fixed doses need a valid weight in both engines", () => {
  const fixed = get("fx-famciclovir").doses[0];
  for (const w of [0, -5, NaN, Infinity]) assert.equal(calculateDose(fixed, w, 180).dose, "—");
  const fFixed = fget("f-metformin-tab").dosing[0];
  for (const w of [0, -5, NaN]) assert.equal(calculateFormularyDose(fFixed, w, 180).calculated, "—");
  assert.equal(calculateFormularyDose(fFixed, 40, 60).calculated, "—"); // under 10 yr
  assert.equal(calculateFormularyDose(fFixed, 40, 180).calculated, "500 mg/dose");
});

test("2A W-4: formulary screen passes age and hides placeholder sections", () => {
  const src = readFileSync(join(appDir, "app", "formulary", "drug", "[id].tsx"), "utf8");
  assert.match(src, /calculateFormularyDose\(dose, weightKg, ageMonths\)/);
  assert.match(src, /ageConfirmed/);
  assert.match(src, /Limited entry/);
  assert.ok(!/weight \?\? 10/.test(src), "no invented 10 kg fallback");
  // age-gated formulary rows calculate with age, refuse without
  const levo = fget("f-levothyroxine-tab").dosing[4]; // loop-28A 6-12 yr band
  assert.equal(calculateFormularyDose(levo, 30).calculated, "—");
  assert.equal(calculateFormularyDose(levo, 30, 150).calculated, "120 – 150 mcg/day");
});

// ---- Fix loop 3A (reaudit2-1) regression tests ----
test("3A C-1: NO fixed dose at any mg is ungated+unlabelled (no threshold)", () => {
  const gated = (r) => r.label && (r.minAgeMonths != null || r.maxAgeMonths != null || r.minWeightKg != null || r.maxWeightKg != null);
  for (const d of DRUGS) for (const r of d.doses) {
    if (!r.perKg && r.calculable !== false && (r.value != null || r.min != null))
      assert.ok(gated(r), `${d.id} ${JSON.stringify(r)}`);
  }
  for (const d of FORMULARY_DRUGS) for (const r of d.dosing) {
    if (!r.perKg && r.calculable !== false && (r.value != null || r.min != null))
      assert.ok(gated(r), `${d.id} ${JSON.stringify(r)}`);
  }
  // named worst cases at 0.5 kg / 0 mo
  assert.equal(calculateDose(get("fx-dimenhydrinate").doses[1], 0.5, 0).dose, "—");
  assert.equal(calculateDose(get("fx-dimenhydrinate").doses[0], 70, 180).dose, "—"); // child row age-capped
  assert.equal(calculateDose(get("fx-dimenhydrinate").doses[0], 20, 60).dose, "20 – 25 mg/dose"); // loop-20A: HL PRN — daily PO cap warns, does not truncate per-dose figure (loop-16 PRN semantics)
  assert.equal(calculateDose(get("fx-nevirapine").doses[0], 0.5, 0).dose, "See notes");
  assert.ok(!JSON.stringify(get("fx-nevirapine").doses).includes('"value":200'));
  const nir = get("fx-nirsevimab");
  assert.equal(calculateDose(nir.doses[0], 0.5, 0).dose, "50 mg"); // <5 kg first season
  assert.equal(calculateDose(nir.doses[1], 6, 2).dose, "100 mg"); // >=5 kg row exists
  assert.equal(calculateDose(nir.doses[2], 0.5, 0).dose, "—"); // 200 mg never neonatal
  assert.equal(calculateDose(get("fx-phenazopyridine-hcl").doses[1], 10, 60).dose, "—");
  assert.equal(calculateDose(get("fx-phenazopyridine-hcl").doses[0], 10, 96).dose, "40 mg/dose");
  assert.equal(calculateDose(get("fx-phenazopyridine-hcl").doses[0], 10, 12).dose, "—");
});

test("3A Wrong 1-4: zinc / aminocaproic / senna / calcium basis + caps", () => {
  const zn = get("fx-zinc-salts-systemic");
  assert.match(calculateDose(zn.doses[0], 20, 84).dose, /10 – 40 mg elemental Zn\/day/); // per-kg/day
  assert.equal(calculateDose(zn.doses[1], 20, 84).dose, "75 mg elemental Zn/day"); // per DAY not TID dose
  assert.equal(calculateDose(zn.doses[1], 20, 132).dose, "—");
  assert.equal(calculateDose(zn.doses[2], 40, 132).dose, "75 – 150 mg elemental Zn/day");
  const am = get("fx-aminocaproic-acid");
  assert.match(am.doses[0].label, /Loading/);
  assert.match(am.doses[1].label, /Maintenance/);
  assert.equal(calculateDose(am.doses[1], 70, 180).dose, "3500 – 5000 mg/dose"); // 4A: q4h cap binds (5 g x 6 = 30 g/day)
  const se = get("fx-senna-sennosides");
  assert.match(se.doses[0].unit, /mg senna\/kg/);
  assert.ok(se.doses.some((r) => /SENNA/.test(r.label)));
  assert.ok(se.doses.some((r) => /SENNOSIDES/.test(r.label)));
  assert.equal(calculateDose(se.doses[2], 70, 180).dose, "700 – 872 mg senna/dose"); // 4A: 5-15 yr age cap 872
  assert.equal(calculateDose(se.doses[3], 70, 180).dose, "—");
  const ca = get("calcium-maintenance");
  assert.ok(ca.doses.every((r) => calculateDose(r, 70, 180).dose === "—" || /8000 mg\/day/.test(calculateDose(r, 70, 180).dose)));
  assert.match(ca.doses[2].label, /infant 1 mo to under 1 yr/); // loop10A explicit bound
  assert.equal(calculateDose(ca.doses[2], 70, 180).dose, "—");
  assert.equal(calculateDose(ca.doses[3], 70, 180).dose, "8000 mg/day"); // child oral capped at adult max
});

test("3A Wrong 5-6: voriconazole bands close, levothyroxine dead band gone", () => {
  const v = get("fx-voriconazole");
  const dosesAt = (w, a) => v.doses.map((r) => calculateDose(r, w, a).dose);
  assert.ok(dosesAt(60, 150).includes("360 mg/dose")); // 12.5 yr/60 kg adult load 6 mg/kg
  assert.ok(!dosesAt(60, 150).some((d) => /540|480/.test(d)));
  assert.ok(dosesAt(60, 168).includes("360 mg/dose")); // 14 yr/60 kg calculates (no gap)
  assert.ok(dosesAt(30, 150).includes("270 mg/dose")); // 12.5 yr/<50 kg child load
  assert.ok(!dosesAt(30, 150).includes("180 mg/dose")); // no duplicate adult row
  assert.ok(dosesAt(70, 180).includes("400 mg/dose")); // adult cap
  const levo = get("fx-levothyroxine");
  for (const a of [60, 65, 71]) assert.ok(levo.doses.some((r) => calculateDose(r, 20, a).dose !== "—"), `age ${a}mo`);
});

test("3A Wrong 7: calculator screens accept confirmed age 0", () => {
  for (const f of ["app/drug/[id].tsx", "app/drug-chart.tsx", "app/emergency-sheet.tsx"]) {
    const src = readFileSync(join(appDir, f), "utf8");
    assert.match(src, /ageConfirmed && Number\.isFinite\(age\) && age >= 0|ageConfirmed \? age \* 12/, f); // canonical-years form also accepts confirmed 0
    assert.ok(!/ageConfirmed && Number\.isFinite\(age\) && age > 0/.test(src), f);
  }
  // neonatal age-gated row calculates at age 0 through the engine
  assert.match(calculateDose(get("fx-caffeine-citrate").doses[0], 1, 0).dose, /20 – 25 mg/);
});

test("3A Wrong 8-9: per-kg population caps/gates + cefpodoxime duplicate gone", () => {
  assert.equal(calculateDose(get("fx-valsartan").doses[1], 70, 120).dose, "70 – 160 mg/dose"); // 160 cap
  assert.equal(calculateDose(get("fx-valsartan").doses[0], 70, 120).dose, "—"); // infant row gated
  assert.equal(get("fx-cholestyramine").doses[0].maxDailyDose_num, 8000); // 4A: hyperchol cap; pruritus caps split by age
  assert.equal(calculateDose(get("fx-minocycline").doses[0], 70, 120).dose, "200 mg/dose");
  assert.match(get("fx-minocycline").doses[0].label, /Loading/);
  assert.equal(calculateDose(get("fx-amantadine-hydrochloride").doses[0], 70, 60).dose, "—"); // under 6 yr
  assert.match(get("fx-primidone").doses[0].label, /daily total/i);
  assert.equal(calculateDose(get("fx-ciprofloxacin").doses[0], 0.5, 0).dose, "—"); // oral child row not neonatal
  assert.equal(calculateDose(get("ampicillin-sulbactam").doses[0], 70, 180).dose, "—");
  assert.equal(calculateDose(get("fx-penicillin-g-preparations-aqueous-potassium-and-sodium").doses[0], 70, 180).dose, "—");
  assert.equal(calculateDose(get("heparin").doses[1], 70, 180).dose, "—"); // infant rate gated
  assert.equal(calculateDose(get("phenobarbital").doses[1], 70, 180).dose, "—"); // neonatal load gated
  assert.equal(calculateDose(get("suxamethonium").doses[1], 70, 180).dose, "—"); // infant 2 mg/kg gated
  const cef = fget("f-cefpodoxime-proxetil-syrup");
  assert.equal(cef.dosing.filter((r) => r.value === 10 && r.perKg).length, 2); // loop-31A otitis + pharyngitis rows
  assert.equal(calculateFormularyDose(cef.dosing[0], 70, 60).calculated, "400 mg/day");
  assert.ok(get("fx-ethambutol-hcl").doses[0].label);
});

test("3A Misleading 1/2/3/5: every row labelled, digoxin split, citations, application rows", () => {
  for (const d of DRUGS) for (const r of d.doses) assert.ok(r.label, `${d.id} unlabelled row`);
  for (const d of FORMULARY_DRUGS) for (const r of d.dosing) assert.ok(r.label, `${d.id} unlabelled row`);
  for (const d of [...DRUGS, ...FORMULARY_DRUGS]) {
    const rows = d.doses ?? d.dosing;
    for (const r of rows) if (r.value == null && r.min == null && r.max == null)
      assert.equal(r.calculable, false, `${d.id} application row must be non-calculable`);
    assert.notEqual(d.reference, "Harriet Lane 24e", `${d.id} bare citation`);
    assert.ok(!/ACURASYS|manufacturer dosing/i.test(JSON.stringify(d)), `${d.id} citation residue`);
  }
  const dig = get("digoxin");
  assert.ok(dig.doses.filter((r) => /10 yr and over/.test(r.label) && /Maintenance/ /* loop-18A over-10 band from 11 yr */.test(r.label)).every((r) => r.frequency === "Once daily"));
  assert.equal(dig.doses.find((r) => /TDD IV — 10 yr/.test(r.label)).maxWeightKg, 100);
  assert.equal(calculateDose(dig.doses.find((r) => /TDD IV — 10 yr/.test(r.label)), 150, 180).dose, "—");
  const fdig = fget("f-digoxin-syrup");
  assert.ok(fdig.dosing.length >= 5 && fdig.dosing.every((r) => r.minAgeMonths != null || r.maxAgeMonths != null));
  assert.equal(calculateFormularyDose(fdig.dosing[4], 40, 180).calculated, "100 – 200 mcg/day");
  // hollow placeholders gone from formulary data (UI hides empty fields)
  for (const d of FORMULARY_DRUGS)
    assert.ok(!/not stated in app data|not recorded in app data/i.test(JSON.stringify(d)), `${d.id} placeholder`);
  const src = readFileSync(join(appDir, "app", "formulary", "drug", "[id].tsx"), "utf8");
  assert.match(src, /!isPlaceholder\(drug\.drugClass\)/);
});

test("3A counts: rows after rebuilds", () => {
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */ /* loop-24A +3 */ /* loop-23A +8 */ /* loop-21A tetany +1 */ /* loop-20A +7 */ /* loop-19A +31 */ /* loop-18A +31 */ /* loop-17A +13 */) /* loop-16A +17 */ /* loop-15A +15 */ /* loop-14A +10 */; // loop-13A +4 // 8A neonatal fluconazole table row added
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */ /* loop-24A +5 */ /* loop-23A +8 */ /* loop-20A +8 */ /* loop-19A +40 */ /* loop-18A +27 */ /* loop-17A +13 */) /* loop-16A +14 */ /* loop-15A +18 */ /* loop-14A +6 */; // loop-13A +2 // 8A neonatal fluconazole table row added
});

// ---- Fix loop 4A (reaudit3-1) regression tests ----
test("4A C-1/W1: gate direction — no child fixed dose in a neonate, no infant dose in an adolescent", () => {
  const allowedCalc = new Set(["pyridoxine", "vitamin-k", "zinc-sulfate", "vitamin-d", "fx-nirsevimab", "fx-simethicone", "fx-varicella-zoster-immune-globulin", "fx-phentolamine-mesylate", "fx-desmopressin"]); // loop-16A: HL DI under-12 limited data has no lower age bound // loop-15A: HL extravasation table has a <2.5 kg neonatal band
  for (const d of DRUGS) for (const r of d.doses) {
    if (!r.perKg && r.calculable !== false && calculateDose(r, 0.5, 0).dose !== "—" && calculateDose(r, 0.5, 0).dose !== "See notes")
      assert.ok(allowedCalc.has(d.id), `calc fixed leak ${d.id} ${r.label}`);
  }
  const allowedForm = new Set(["f-nirsevimab-ivInfusion", "f-simethicone-syrup", "f-varicella-zoster-immune-globulin-human-ivInfusion", "f-phentolamine-mesylate-ivInfusion", "f-desmopressin-acetate-tablet"]); // loop-16A // loop-15A neonatal weight band
  for (const d of FORMULARY_DRUGS) for (const r of d.dosing) {
    if (!r.perKg && r.calculable !== false && calculateFormularyDose(r, 0.5, 0).calculated !== "—" && calculateFormularyDose(r, 0.5, 0).calculated !== "See notes")
      assert.ok(allowedForm.has(d.id), `form fixed leak ${d.id} ${r.label}`);
  }
  // named: oseltamivir / penicillin V / psyllium / salbutamol MDI / nirsevimab
  for (const id of ["fx-oseltamivir", "fx-penicillin-v-potassium", "fx-psyllium"]) {
    assert.ok(get(id).doses.filter((r) => !r.perKg).every((r) => calculateDose(r, 0.5, 0).dose === "—"), id);
  }
  assert.equal(calculateDose(get("salbutamol").doses[2], 0.5, 0).dose, "—");
  assert.equal(calculateDose(get("fx-nirsevimab").doses[1], 70, 180).dose, "—");
  assert.equal(calculateDose(get("fx-nirsevimab").doses[1], 150, 216).dose, "—");
  assert.equal(calculateFormularyDose(fget("f-nirsevimab-ivInfusion").dosing[1], 70, 180).calculated, "—");
  assert.equal(calculateFormularyDose(fget("f-oseltamivir-tab").dosing[1], 0.5, 0).calculated, "—");
});

test("4A W2: label-only populations gated", () => {
  const cap = get("captopril");
  assert.equal(calculateDose(cap.doses[0], 70, 180).dose, "—"); // neonate row
  assert.equal(calculateDose(cap.doses[2], 0.5, 0).dose, "—"); // child row
  assert.match(calculateDose(cap.doses[0], 3, 0).dose, /0\.03 – 0\.15 mg\/dose/);
  const dex = get("dextrose");
  assert.equal(calculateDose(dex.doses[0], 70, 180).dose, "—");
  assert.equal(calculateDose(dex.doses[1], 0.5, 0).dose, "—"); // no D25 neonate
  const art = get("artesunate");
  assert.equal(calculateDose(art.doses[0], 0.5, 0).dose, "—");
  assert.equal(calculateDose(art.doses[1], 70, 180).dose, "—");
  for (const id of ["fx-probenecid", "fx-thioridazine"]) {
    assert.ok(get(id).doses.every((r) => calculateDose(r, 0.5, 0).dose === "—"), id);
  }
  assert.equal(calculateDose(get("fx-epoetin-alfa").doses[1], 10, 24).dose, "—"); // cancer 5-18 yr
  assert.equal(calculateDose(get("fx-primidone").doses[1], 0.5, 0).dose, "—"); // child maint not neonate
  assert.match(calculateDose(get("fx-primidone").doses[0], 3, 0).dose, /36 – 60 mg\/day/); // neonate row
  assert.equal(calculateDose(get("fx-ethambutol-hcl").doses[0], 70, 180).dose, "—");
  assert.equal(calculateDose(get("ivabradine").doses[0], 5, 0).dose, "—");
  assert.equal(calculateDose(get("tenofovir").doses[0], 0.5, 0).dose, "—");
  assert.ok(get("miltefosine").doses.every((r) => calculateDose(r, 0.5, 0).dose === "—"));
  assert.equal(calculateDose(get("miltefosine").doses[0], 35, 120).dose, "—"); // loop10A: FDA >=12 yr
  assert.equal(calculateDose(get("miltefosine").doses[0], 35, 180).dose, "100 mg/day");
  // census: no ungated row whose label names a population/age band
  for (const d of [...DRUGS, ...FORMULARY_DRUGS]) for (const r of (d.doses ?? d.dosing)) {
    if (r.calculable === false) continue;
    const gated = r.minAgeMonths != null || r.maxAgeMonths != null || r.minWeightKg != null || r.maxWeightKg != null;
    // loop10A: strict declared-bound census lives in hl-census.mjs;
    // ungated rows must declare from-birth (neonate/newborn/all ages).
    if (!gated) assert.ok(/neonat|newborn|all ages|from birth/i.test(r.label ?? ""), `${d.id} ${r.label}`);
  }
});

test("4A W3: stated maxima encoded as caps", () => {
  assert.equal(calculateDose(get("fx-probenecid").doses[0], 70, 120).dose, "500 mg"); // not 1750
  assert.equal(calculateDose(get("sugammadex").doses[2], 70, 180).dose, "1000 mg"); // not 1120
  assert.equal(calculateDose(get("sugammadex").doses[2], 150, 216).dose, "1000 mg");
  assert.match(calculateDose(get("levocarnitine").doses[0], 70, 180).dose, /3000 mg\/day/);
  assert.equal(calculateDose(get("mefenamic-acid").doses[0], 70, 180).dose, "1000 mg/day");
  assert.match(calculateDose(get("cephradine").doses[0], 150, 216).dose, /4000 mg\/day/);
  assert.match(calculateDose(get("fx-zinc-salts-systemic").doses[0], 70, 180).dose, /35 – 140/);
  assert.match(calculateDose(get("fx-zinc-salts-systemic").doses[0], 150, 180).dose /* loop-13A child ceiling at 216 */, /75 – 150/); // capped
  // census: no per-kg row states a max in text without a cap field
  for (const d of [...DRUGS, ...FORMULARY_DRUGS]) for (const r of (d.doses ?? d.dosing)) {
    if (r.calculable === false || !r.perKg) continue;
    const txt = `${r.frequency ?? ""} ${r.notes ?? ""} ${r.maxDose ?? ""}`;
    if (/max(?:imum|\.)?\s*(?:dose:?\s*)?[\d,.]+\s*(mg|g|mcg)\s*(?:\/|per\s*)(day|24\s*hr|dose)/i.test(txt))
      assert.ok(r.maxSingleDose_num || r.maxDailyDose_num || r.adultMaxDose_num || r.maxDailyDosePerKg_num || r.ageSpecificMaxDose, `${d.id} ${r.label}`);
  }
});

test("4A W4: emergency tab age 0 — CPR start + blade", () => {
  const src = readFileSync(join(appDir, "app", "(tabs)", "emergency.tsx"), "utf8");
  assert.match(src, /const inputsValid = weightValid && ageInputIsValid/);
  assert.ok(!/inputsValid = weightValid && ageYears > 0/.test(src));
  assert.match(src, /function calcBlade[\s\S]{0,200}ageYears >= 0/);
  assert.match(src, /checkWeightAge\(weightKg, ageYears, ageInputIsValid\)/);
});

test("4A W5/W6: ciprofloxacin label + duplicates gone; oseltamivir bands display", () => {
  assert.equal(get("fx-ciprofloxacin-iv"), undefined);
  assert.equal(get("fx-oseltamivir-phosphate"), undefined);
  const cip = get("fx-ciprofloxacin");
  const iv = cip.doses.find((r) => r.route === "IV" && r.calculable !== false);
  assert.equal(iv.doseBasis, "per-dose");
  assert.match(iv.label, /PER DOSE/);
  assert.equal(calculateDose(iv, 10, 24).dose, "100 mg/dose");
  const fiv = fget("f-ciprofloxacin-iv").dosing[0];
  assert.equal(fiv.doseBasis, "per-dose");
  assert.match(fiv.label, /PER DOSE/);
  // oseltamivir bands calculate at every weight/age in both datasets
  for (const [w, a, want] of [[10, 24, "30"], [20, 60, "45"], [40, 120, "60"], [70, 180, "75"]]) {
    assert.ok(get("fx-oseltamivir").doses.some((r) => calculateDose(r, w, a).dose.startsWith(want)), `calc ${w}kg/${a}mo`);
    assert.ok(fget("f-oseltamivir-tab").dosing.some((r) => calculateFormularyDose(r, w, a).calculated.startsWith(want)), `form tab ${w}kg/${a}mo`);
    assert.ok(fget("f-oseltamivir-syrup").dosing.some((r) => calculateFormularyDose(r, w, a).calculated.startsWith(want)), `form syrup ${w}kg/${a}mo`);
  }
  assert.match(calculateDose(get("fx-oseltamivir").doses[0], 0.5, 0).dose, /1\.5 mg\/dose/); // neonatal per-kg, not 30 mg
});

test("4A Misleading 1-4 + Minor: both-basis labels, hollow class, compound citations, cap tensions", () => {
  const basis = (r) => r.doseBasis ?? (/\/day|\/24/.test(r.unit) ? "per-day" : r.perKg ? "per-dose" : "fixed");
  for (const d of [...DRUGS, ...FORMULARY_DRUGS]) {
    const rows = d.doses ?? d.dosing;
    const bs = new Set(rows.filter((r) => r.calculable !== false).map(basis));
    if (bs.has("per-day") && (bs.has("per-dose") || bs.has("fixed"))) {
      for (const r of rows) {
        if (r.calculable === false) continue;
        if (basis(r) === "per-day") assert.match(r.label, /daily total|per day|\/day|24 hr/i, `${d.id} ${r.label}`);
        if (basis(r) === "per-dose") assert.match(r.label, /per dose|single dose|loading|not the daily|per hour/i, `${d.id} ${r.label}`);
      }
    }
    // compound bare HL citation: any HL mention must carry a chapter/page or an explicit no-monograph statement
    const ref = d.reference ?? "";
    if (/Harriet Lane 24e/.test(ref))
      assert.ok(/Ch\.\d+|no .*monograph|no paediatric|no single/i.test(ref), `${d.id} compound bare citation: ${ref}`);
  }
  assert.ok(FORMULARY_DRUGS.every((d) => d.drugClass), "drugClass hollow rows remain");
  // aminocaproic maintenance cap binds at max frequency; senna age caps; cholestyramine indication caps
  const am = get("fx-aminocaproic-acid");
  assert.equal(calculateDose(am.doses[1], 70, 180).dose, "3500 – 5000 mg/dose"); // q4h cap 5 g x6 = 30 g/day
  assert.equal(calculateDose(am.doses[2], 70, 180).dose, "3500 – 7000 mg/dose"); // q6h
  const se = get("fx-senna-sennosides");
  assert.equal(calculateDose(se.doses[0], 20, 6).dose, "200 – 218 mg senna/dose"); // 1mo-<2yr cap 218
  assert.equal(calculateDose(se.doses[0], 0.5, 0).dose, "—");
  const ch = get("fx-cholestyramine");
  assert.equal(ch.doses[0].maxDailyDose_num, 8000); // hypercholesterolaemia
  assert.ok(ch.doses.some((r) => r.maxDailyDose_num === 16000 && /pruritus/i.test(r.label)));
  // dimenhydrinate 400 mg is PO max >=12 yr, not IM
  const dim = get("fx-dimenhydrinate");
  const maxRow = dim.doses.find((r) => r.value === 400);
  assert.equal(maxRow.route, "Oral");
  assert.equal(maxRow.minAgeMonths, 144);
  // voriconazole child-load note
  assert.match(get("fx-voriconazole").doses[0].notes, /exceeds the 400 mg adult-regimen cap/);
});

test("4A counts: entries/rows after dedupe + band splits", () => {
  assert.equal(DRUGS.length, 540 /* 2026-12-22 duplicate Aciclovir IV removed */ /* loop-20A duplicate Senna removed */ /* loop-19A duplicate HCQ removed */);
  assert.equal(FORMULARY_DRUGS.length, 484 /* loop-37A penicillamine mirror */ /* loop-20A duplicate Senna removed */ /* loop-19A duplicate HCQ + pip-taz entries removed */);
  assert.equal(DRUGS.reduce((a, d) => a + d.doses.length, 0), 1326 /* 2026-12-22 duplicate Aciclovir IV -2 rows */ /* G1 2026-12-20 +19 band-split rows */ /* loop-36A +3 */ /* loop-34A +10 */ /* loop-31A +16 */ /* loop-30A +9 */ /* loop-24A +3 */ /* loop-23A +8 */ /* loop-21A tetany +1 */ /* loop-20A +7 */ /* loop-19A +31 */ /* loop-18A +31 */ /* loop-17A +13 */) /* loop-16A +17 */ /* loop-15A +15 */ /* loop-14A +10 */; // loop-13A +4 // 8A neonatal fluconazole row
  assert.equal(FORMULARY_DRUGS.reduce((a, d) => a + d.dosing.length, 0), 1157 /* 2026-12-20 G2 +10 */ /* loop-37A +1 */ /* loop-36A +3 */ /* loop-34A +17 */ /* loop-31A +15 */ /* loop-30A +12 */ /* loop-24A +5 */ /* loop-23A +8 */ /* loop-20A +8 */ /* loop-19A +40 */ /* loop-18A +27 */ /* loop-17A +13 */) /* loop-16A +14 */ /* loop-15A +18 */ /* loop-14A +6 */; // loop-13A +2 // 8A neonatal fluconazole row
});

// ── Fix loop 5A (reaudit-loop4 team 1) ──────────────────────────────

test("5A C-1: calculator morphine age-banded to HL infant doses, mirrors agree", () => {
  const m = get("morphine");
  // 5 kg / 2 mo: HL infant IV 0.025-0.03, PO 0.08-0.1 mg/kg/dose
  const ivInfant = m.doses.find((r) => /infant over 1 to 6 mo.*IV/i.test(r.label));
  assert.equal(calculateDose(ivInfant, 5, 2).dose, "0.125 – 0.15 mg/dose");
  const poInfant = m.doses.find((r) => /infant over 1 to 6 mo.*oral/i.test(r.label));
  assert.equal(calculateDose(poInfant, 5, 2).dose, "0.4 – 0.5 mg/dose");
  // no morphine row calculates the old ungated figures at 2 mo
  for (const r of m.doses) {
    const out = calculateDose(r, 5, 2).dose;
    assert.ok(!/^0\.25 – 0\.5/.test(out) && !/^1 – 2\.5/.test(out), `${r.label}: ${out}`);
  }
  // neonatal + older-child bands and initial caps
  const neo = m.doses.find((r) => /neonate, 1 mo and under, analgesia/i.test(r.label));
  assert.equal(calculateDose(neo, 3, 0).dose, "0.15 – 0.3 mg/dose");
  assert.equal(calculateDose(neo, 3, 2).dose, "—");
  const child = m.doses.find((r) => /over 1 yr to under 6 yr/i.test(r.label));
  assert.equal(calculateDose(child, 70, 60).dose, "4 mg/dose"); // initial cap binds
  const infNeo = m.doses.find((r) => /infusion — neonate/i.test(r.label));
  assert.equal(calculateDose(infNeo, 3, 0).dose, "0.03 – 0.06 mg/hr");
  assert.equal(calculateDose(infNeo, 3, 2).dose, "—");
  // formulary mirror carries the same infant figures
  const fm = fget("f-morphine-sulfate-syrup");
  assert.ok(fm.dosing.some((r) => r.min === 0.025 && r.max === 0.03 && r.minAgeMonths === 1));
  assert.ok(fm.dosing.some((r) => r.maxSingleDose_num === 2 && r.maxAgeMonths === 12));
});

test("5A W-1: gram/mcg-stated caps convert in the calculator engine (census)", () => {
  // named rows from reaudit-loop4 Wrong 1
  const named = [
    ["sodium-thiosulfate", 70, 60, 12500], ["hydroxocobalamin", 100, 60, 5000],
    ["tinidazole", 70, 60, 2000], ["secnidazole", 70, 60, 2000],
    ["ornidazole", 70, 60, 1500], ["methyldopa", 70, 60, 3000],
  ];
  for (const [id, w, age, cap] of named) {
    for (const r of get(id).doses) {
      const out = calculateDose(r, w, age).dose;
      const hi = Math.max(...[...out.matchAll(/([\d.]+)/g)].map((x) => +x[1]), 0);
      assert.ok(hi <= cap, `${id} ${r.label}: ${out} > ${cap}`);
    }
  }
  // synthetic cross-unit caps both engines: g cap on mg row, mcg cap on mg row, mg cap on mcg row
  const synth = { value: 50, unit: "mg/kg", perKg: true, route: "IV", maxDose: "2 g", label: "synth" };
  assert.equal(calculateDose(synth, 70, 60).dose, "2000 mg");
  assert.equal(calculateDose({ ...synth, maxDose: "500000 mcg" }, 70, 60).dose, "500 mg");
  assert.equal(calculateDose({ value: 50, unit: "mcg/kg", perKg: true, route: "IV", maxDose: "2 mg", label: "synth" }, 70, 60).dose, "2000 mcg");
  assert.equal(calculateDose({ ...synth, maxDose: "875 mg amoxicillin/dose" }, 70, 60).dose, "875 mg");
  assert.equal(calculateDose({ ...synth, maxDose: "0.5 mg (single dose)" }, 70, 60).dose, "0.5 mg");
  // per-kg cap text is NOT an absolute cap
  assert.equal(calculateDose({ ...synth, maxDose: "6 mg/kg/dose" }, 70, 60).dose, "3500 mg");
  assert.equal(calculateFormularyDose({ value: 50, unit: "mg/kg", perKg: true, route: "IV", maxDose: "2 g", label: "synth" }, 70, 60).calculated, "2000 mg");
  assert.equal(calculateFormularyDose({ value: 50, unit: "mg/kg", perKg: true, route: "IV", maxDose: "6 mg/kg/dose", label: "synth" }, 70, 60).calculated, "3500 mg");

  // full census: every row with a stated maxDose, probed at high weight,
  // must never display above its stated maximum (either dataset)
  const FACTOR = { g: 1000, mg: 1, mcg: 0.001, "μg": 0.001, "µg": 0.001, ml: 1, meq: 1, iu: 1, unit: 1, units: 1, mgpe: 1, mmol: 1 };
  const tok = (u) => { const m = String(u).match(/(mg\s*PE|mcg|μg|µg|mg|g|mEq|mL|IU|units?|mmol)/i); return m ? m[1].toLowerCase().replace(/\s+/g, "") : null; };
  const parseMax = (t) => { const m = t?.trim().match(/^(?:max\.?\s*(?:dose:?\s*)?)?([\d,]+(?:\.\d+)?)\s*(mg\s*PE|mcg|μg|µg|mg|g|mEq|mL|IU|units?|mmol)(?:\s+[a-z][a-z ]*?)?\s*(?:\/\s*(dose|day|24\s*hr|loading\s*dose)|\((single\s*dose)\)|loading\s*dose|total(?:\s*\([^)]*\))?)?\s*\.?$/i);
    return m ? { value: Number(m[1].replace(/,/g, "")), unit: m[2].toLowerCase().replace(/\s+/g, ""), basis: m[3] && /day|24/i.test(m[3]) ? "day" : "dose" } : null; };
  const ageFor = (r) => r.minAgeMonths !== undefined ? (r.minAgeExclusive ? r.minAgeMonths + 1 : r.minAgeMonths)
    : r.maxAgeMonths !== undefined ? Math.min(60, r.maxAgeExclusive ? r.maxAgeMonths - 1 : r.maxAgeMonths) : 60;
  let checked = 0;
  for (const [list, rowsOf, calc] of [
    [DRUGS, (d) => d.doses, (r, w, a) => calculateDose(r, w, a).dose],
    [FORMULARY_DRUGS, (d) => d.dosing, (r, w, a) => calculateFormularyDose(r, w, a).calculated],
  ]) {
    for (const d of list) for (const r of rowsOf(d)) {
      if (!r.maxDose) continue;
      const cap = parseMax(r.maxDose);
      if (!cap) continue; // per-kg cap text etc. — covered by structured caps
      const rowTok = tok(r.unit);
      const mass = ["g", "mg", "mcg", "μg", "µg"];
      const compat = (mass.includes(cap.unit) && mass.includes(rowTok)) || cap.unit === rowTok ||
        (cap.unit === "units" && rowTok === "unit") || (cap.unit === "unit" && rowTok === "units");
      assert.ok(compat, `${d.id}: cap ${r.maxDose} incompatible with unit ${r.unit}`);
      const isDaily = r.doseBasis === "per-day" || /\/day|\/24/.test(r.unit);
      if (cap.basis === "dose" && isDaily) continue;
      checked++;
      const capInRowUnit = cap.value * FACTOR[cap.unit] / FACTOR[rowTok];
      for (const w of [40, 70, 100, 150]) {
        const out = calc(r, w, ageFor(r));
        if (out === "—" || out === "See notes") continue;
        const hi = Math.max(...[...out.matchAll(/([\d.]+)/g)].map((x) => +x[1]));
        assert.ok(hi <= capInRowUnit * 1.001 + 0.001, `${d.id} w=${w}: displayed ${out} exceeds stated max ${r.maxDose} (${r.label})`);
      }
    }
  }
  assert.ok(checked > 500, `census checked ${checked} rows`);
});

test("5A W-2: cetirizine/levocetirizine gated from 6 mo in every entry", () => {
  for (const id of ["fx-cetirizine", "fx-levocetirizine"]) {
    for (const r of get(id).doses) {
      assert.equal(calculateDose(r, 0.5, 0).dose, "—", `${id} ${r.label}`);
      assert.equal(calculateDose(r, 5, 2).dose, "—", `${id} ${r.label}`);
      assert.ok(r.minAgeMonths >= 6, `${id} ${r.label} gate`);
    }
  }
  for (const id of ["f-cetirizine-tab", "f-levocetirizine-tab", "f-cetirizine-syrup", "f-levocetirizine-syrup"]) {
    for (const r of fget(id).dosing) {
      assert.equal(calculateFormularyDose(r, 5, 2).calculated, "—", `${id} ${r.label}`);
      assert.ok(r.minAgeMonths >= 6, `${id} ${r.label} gate`);
    }
  }
  assert.equal(calculateDose(get("fx-cetirizine").doses[1], 8, 12).dose, "2.5 mg/dose"); // loop-15A split: 12-<24 mo row
  assert.equal(calculateDose(get("fx-levocetirizine").doses[0], 8, 12).dose, "1.25 mg/dose");
});

test("5A W-3/W-4: ceftriaxone, meropenem, vancomycin neonatal gates/intervals", () => {
  for (const [entry, calc] of [[get("ceftriaxone"), (r, w, a) => calculateDose(r, w, a).dose],
                               [fget("f-ceftriaxone-iv"), (r, w, a) => calculateFormularyDose(r, w, a).calculated]]) {
    const rows = entry.doses ?? entry.dosing;
    const std = rows.find((r) => /mild\/moderate/i.test(r.label));
    assert.equal(std.max, 75); assert.equal(std.maxDailyDose_num, 2000);
    assert.equal(calc(std, 0.5, 0), "—");
    assert.equal(calc(std, 70, 60), "2000 mg/day");
    const sev = rows.find((r) => /severe infection \/ meningitis/i.test(r.label));
    assert.equal(calc(sev, 0.5, 0), "—");
    const neo = rows.find((r) => /gonococcal/i.test(r.label));
    assert.equal(calc(neo, 3, 0), "75 – 150 mg/dose");
    assert.equal(calc(neo, 3, 2), "—");
  }
  for (const [entry, calc] of [[get("meropenem"), (r, w, a) => calculateDose(r, w, a).dose],
                               [fget("f-meropenem-iv"), (r, w, a) => calculateFormularyDose(r, w, a).calculated]]) {
    const rows = entry.doses ?? entry.dosing;
    // no q8h standard row calculates for a 3-day-old
    for (const r of rows.filter((x) => /standard \(non-meningitis\)/i.test(x.label)))
      assert.equal(calc(r, 3, 0), "—", r.label);
    const q12 = rows.find((r) => /2 kg or under and under 0\.5 mo \(q12h\)/i.test(r.label));
    assert.equal(calc(q12, 1.5, 0), "60 mg/dose");
    assert.equal(calc(q12, 3, 0), "—"); // weight band
    const table = rows.find((r) => /under 3 mo — non-CNS/i.test(r.label));
    assert.equal(table.calculable, false);
    assert.match(table.notes, /q12h/);
  }
  for (const [entry, calc] of [[get("vancomycin"), (r, w, a) => calculateDose(r, w, a).dose],
                               [fget("f-vancomycin-iv"), (r, w, a) => calculateFormularyDose(r, w, a).calculated]]) {
    const rows = entry.doses ?? entry.dosing;
    for (const r of rows.filter((x) => /every 6 hr/i.test(x.frequency ?? "")))
      assert.equal(calc(r, 0.5, 0), "—", r.label); // q6h never at neonatal age
    const neo = rows.find((r) => /neonate.*bacteraemia/i.test(r.label));
    assert.equal(neo.calculable, false);
    assert.match(neo.notes, /PMA 29 wk or under.*q18h/);
  }
});

test("5A W-5 + Misleading 3/4: amantadine label, citations, paracetamol IV, vasopressin display", () => {
  const am = get("fx-amantadine-hydrochloride").doses[0];
  assert.match(am.label, /PER DOSE/);
  assert.doesNotMatch(am.label, /\(daily total, divided BID\)/);
  assert.equal(calculateDose(am, 20, 96).dose, "40 – 60 mg/dose"); // 6A: <10 yr row, suggested max 150 mg/day encoded
  // citation residue closed
  assert.match(get("fx-zonisamide").reference, /p\.1283/);
  assert.match(fget("f-zonisamide-syrup").reference, /p\.1283/);
  assert.match(get("insulin-regular").reference, /Ch\.31, p\.1043/);
  assert.match(get("fx-baclofen").reference, /Ch\.31, p\.881/);
  for (const d of [...DRUGS, ...FORMULARY_DRUGS])
    assert.ok(!/p\.1285 \(Zonisamide/.test(d.reference ?? ""), d.id);
  // paracetamol IV neonatal/infant daily caps both datasets
  for (const [entry, calc] of [[get("paracetamol"), (r, w, a) => calculateDose(r, w, a).dose],
                               [fget("f-paracetamol-iv"), (r, w, a) => calculateFormularyDose(r, w, a).calculated]]) {
    const rows = entry.doses ?? entry.dosing;
    const neo = rows.find((r) => /IV — neonate/i.test(r.label));
    assert.equal(neo.calculable, false);
    assert.match(neo.notes, /40 mg\/kg\/day/);
    assert.match(neo.notes, /50 mg\/kg\/day/);
    const inf = rows.find((r) => /under 2 yr \(max 60/i.test(r.label));
    assert.equal(inf.maxDailyDosePerKg_num, 60);
    assert.equal(calc(inf, 10, 12), "150 mg/dose");
    assert.equal(calc(inf, 0.5, 0), "—");
  }
  // vasopressin never displays a zero lower bound
  const vaso = get("vasopressin").doses[0];
  // 7A: HL range aligned both datasets, gated >=1 mo (infant/child/adolescent)
  assert.equal(calculateDose(vaso, 0.5, 0).dose, "—");
  assert.equal(calculateDose(vaso, 1, 1).dose, "0.00017 – 0.008 units/min");
  // zero-display census, both engines
  for (const [list, rowsOf, calc] of [
    [DRUGS, (d) => d.doses, (r, w, a) => calculateDose(r, w, a).dose],
    [FORMULARY_DRUGS, (d) => d.dosing, (r, w, a) => calculateFormularyDose(r, w, a).calculated],
  ]) for (const d of list) for (const r of rowsOf(d)) for (const [w, a] of [[0.5, 0], [1, 1], [3, 3], [10, 24]]) {
    const out = calc(r, w, a);
    assert.ok(!/^0\s*(–|\s)/.test(out), `${d.id} w=${w}: ${out}`);
  }
});

test("5A Minor 2 + census: population rows gated at bottom end; basis labels agree", () => {
  for (const id of ["fx-aminocaproic-acid", "fx-cefazolin", "fx-diphenhydramine", "fx-calcium-citrate"])
    for (const r of get(id).doses.filter((x) => /child/i.test(x.label ?? "")))
      assert.equal(calculateDose(r, 0.5, 0).dose, "—", `${id} ${r.label}`);
  assert.ok(get("fx-cefazolin").doses.some((r) => /neonate.*table/i.test(r.label) && r.calculable === false));
  assert.ok(fget("f-cefazolin-ivInfusion").dosing.some((r) => /neonate.*table/i.test(r.label)));
  // basis census: no daily-total label on a per-dose figure (amantadine pattern)
  for (const [list, rowsOf] of [[DRUGS, (d) => d.doses], [FORMULARY_DRUGS, (d) => d.dosing]])
    for (const d of list) for (const r of rowsOf(d)) {
      const label = (r.label ?? "").toLowerCase()
        .replace(/not (a |the )?daily total[^)]*/g, "").replace(/half the [^,)]*daily total/g, "");
      if (/daily total/.test(label) && r.doseBasis === "per-dose")
        assert.ok(/\/day|\/24/.test(r.unit), `${d.id}: ${r.label} unit=${r.unit}`);
    }
  // Roman-Urdu remnants translated in drug data
  const blob = JSON.stringify([get("methyldopa"), get("tenofovir"), get("rabeprazole")]);
  assert.ok(!/khaas|lambi|achanak|asar|nazar/i.test(blob), blob.slice(0, 200));
  assert.match(get("methyldopa").indications[0], /especially pregnancy-related/);
});

test("5A census: mirror figures agree (aciclovir, ipratropium, fluconazole)", () => {
  const ac = fget("f-aciclovir-iv");
  assert.equal(calculateFormularyDose(ac.dosing[0], 3, 0).calculated, "60 mg/dose"); // neonatal 20 mg/kg
  assert.equal(calculateFormularyDose(ac.dosing[0], 10, 6).calculated, "—");
  const ip = get("ipratropium"), fip = fget("f-ipratropium-neb");
  assert.equal(calculateDose(ip.doses[0], 15, 60).dose, "250 – 500 mcg/dose");
  assert.equal(calculateFormularyDose(fip.dosing[0], 15, 60).calculated, "250 – 500 mcg/dose");
  assert.equal(calculateDose(ip.doses[1], 50, 180).dose, "500 mcg/dose");
  assert.ok(get("fluconazole").doses.some((r) => /loading dose/i.test(r.label) && r.value === 12));
  assert.ok(fget("f-fluconazole-iv").dosing.some((r) => /maintenance/i.test(r.label) && r.min === 6 && r.max === 12));
});

// ── Fix loop 6A (reaudit-loop5 team 1): reservoir sweep + named fixes ──
test("6A reservoir census: no generic-labelled ungated row remains", () => {
  let genericUngated = 0, genericExact = 0;
  for (const [list, rowsOf] of [[DRUGS, (d) => d.doses], [FORMULARY_DRUGS, (d) => d.dosing]])
    for (const d of list) for (const r of rowsOf(d)) {
      const generic = /^weight-based/i.test(r.label ?? "");
      const ungated = r.minAgeMonths == null && r.maxAgeMonths == null;
      if (generic && ungated) genericUngated++;
      if (/^weight-based (per dose|infusion rate)$/i.test((r.label ?? "").trim())) genericExact++;
      assert.ok(r.label && r.label.trim().length > 3, `${d.id} row without explicit label`);
    }
  assert.equal(genericUngated, 0); // was 208 calc + 152 formulary
  assert.equal(genericExact, 0);
});

test("6A Wrong 1: oxacillin leaked row gone, 12 g/day cap both datasets", () => {
  for (const [entry, calc] of [[get("fx-oxacillin"), (r, w, a) => calculateDose(r, w, a).dose],
                               [fget("f-oxacillin-ivInfusion"), (r, w, a) => calculateFormularyDose(r, w, a).calculated]]) {
    const rows = entry.doses ?? entry.dosing;
    assert.ok(!rows.some((r) => r.min === 7.5 && r.max === 10), "leaked oxcarbazepine row");
    const daily = rows.find((r) => r.min === 100 && r.max === 200);
    assert.equal(daily.maxDailyDose_num, 12000);
    assert.equal(calc(daily, 100, 180), "10000 – 12000 mg/day");
    assert.equal(calc(daily, 3, 0), "—"); // neonate: GA/PNA table row only
    assert.ok(rows.some((r) => r.calculable === false && /GA\/PNA/.test(r.label)));
  }
});

test("6A Wrong 2: atropine formulary ET vs IV, caps, nebulised row", () => {
  const rows = fget("f-atropine-sulfate-nebulizer").dosing;
  const iv = rows.find((r) => /child bradycardia/.test(r.label));
  assert.equal(calculateFormularyDose(iv, 70, 120).calculated, "0.5 mg/dose");
  const adol = rows.find((r) => /adolescent bradycardia/.test(r.label));
  assert.equal(calculateFormularyDose(adol, 70, 180).calculated, "1 mg/dose");
  const et = rows.find((r) => /ET TUBE ONLY/.test(r.label));
  assert.match(et.route, /ET/);
  assert.ok(!rows.some((r) => r.min === 0.04 && /IV/.test(r.route) && !/ET/.test(r.route)));
  const neb = rows.find((r) => /nebulised/.test(r.label));
  assert.equal(neb.maxSingleDose_num, 2.5);
  assert.equal(calculateFormularyDose(neb, 70, 180).calculated, "1.75 – 2.5 mg/dose");
  assert.ok(rows.some((r) => /neonate preintubation/.test(r.label) && r.maxAgeMonths === 1));
});

test("6A Wrong 3: amikacin neonatal table + NTM label/gate", () => {
  for (const [entry, calc] of [[get("fx-amikacin-sulfate"), (r, w, a) => calculateDose(r, w, a).dose],
                               [get("fx-amikacin-iv"), (r, w, a) => calculateDose(r, w, a).dose],
                               [fget("f-amikacin-iv"), (r, w, a) => calculateFormularyDose(r, w, a).calculated]]) {
    const rows = entry.doses ?? entry.dosing;
    const neo = rows.find((r) => /PCA\/PNA/.test(r.label));
    assert.equal(neo.calculable, false);
    assert.match(neo.notes, /48 hr/);
    const ntm = rows.filter((r) => /NONTUBERCULOUS/.test(r.label));
    assert.equal(ntm.length, 2);
    assert.ok(ntm.every((r) => r.maxDailyDose_num === 1500 && r.minAgeMonths != null));
    const conv = rows.find((r) => /conventional/.test(r.label));
    assert.equal(calc(conv, 3, 0), "—");
    assert.equal(calc(conv, 10, 24), "50 – 75 mg/dose");
  }
});

test("6A Wrong 4: gabapentin age gating + missing rows", () => {
  for (const [entry, calc] of [[get("fx-gabapentin"), (r, w, a) => calculateDose(r, w, a).dose],
                               [fget("f-gabapentin-tab"), (r, w, a) => calculateFormularyDose(r, w, a).calculated],
                               [fget("f-gabapentin-syrup"), (r, w, a) => calculateFormularyDose(r, w, a).calculated]]) {
    const rows = entry.doses ?? entry.dosing;
    assert.ok(rows.every((r) => calc(r, 3, 0) === "—"), entry.id);
    const young = rows.find((r) => /3-4 yr/.test(r.label));
    assert.equal(calc(young, 15, 48), "600 mg/day");
    const older = rows.find((r) => /5 to under 12/.test(r.label));
    assert.equal(calc(older, 20, 96), "500 – 700 mg/day");
    const fixed = rows.find((r) => /12 yr and over/.test(r.label));
    assert.equal(calc(fixed, 50, 180), "300 mg/dose");
  }
});

test("6A Wrong 5: VZIG HL weight bands", () => {
  const rows = get("fx-varicella-zoster-immune-globulin").doses;
  const at = (w) => rows.map((r) => calculateDose(r, w, 24).dose).filter((x) => x !== "—");
  assert.deepEqual(at(1), ["62.5 units"]);
  assert.deepEqual(at(5), ["125 units"]);
  assert.deepEqual(at(15), ["250 units"]);
  assert.deepEqual(at(25), ["375 units"]);
  assert.deepEqual(at(35), ["500 units"]);
  assert.deepEqual(at(45), ["625 units"]);
  assert.equal(fget("f-varicella-zoster-immune-globulin-human-ivInfusion").dosing.length, 6);
});

test("6A Wrong 6: vasopressin formulary ceiling transposition fixed", () => {
  const row = fget("f-vasopressin-inotrope").dosing[0];
  assert.equal(row.unit, "units/kg/min");
  assert.equal(row.min, 0.00017);
  assert.equal(row.max, 0.008);
  assert.ok(!/DO NOT exceed 0\.04/.test(JSON.stringify(fget("f-vasopressin-inotrope"))));
});

test("6A Misleading 3/4/5/6: phenobarbital, propranolol, fentanyl, acyclovir, levetiracetam", () => {
  const ph = fget("f-phenobarbital-tab").dosing;
  assert.equal(ph.length, 5);
  assert.equal(calculateFormularyDose(ph.find((r) => /1-5 yr/.test(r.label)), 10, 24).calculated, "60 – 80 mg/day");
  assert.equal(calculateFormularyDose(ph.find((r) => /over 12/.test(r.label)), 70, 180).calculated, "70 – 210 mg/day");
  const pr = fget("f-propranolol-tab").dosing;
  assert.equal(calculateFormularyDose(pr.find((r) => /usual/.test(r.label)), 70, 180).calculated, "60 mg/day");
  assert.ok(pr.every((r) => calculateFormularyDose(r, 3, 0).calculated === "—"));
  const fe = get("fentanyl").doses;
  assert.equal(calculateDose(fe.find((r) => /intranasal/.test(r.label)), 10, 6).dose, "—");
  assert.equal(calculateDose(fe.find((r) => /older infant\/child over 6 mo, usual/.test(r.label)), 10, 24).dose, "10 – 30 mcg/hr");
  assert.equal(calculateDose(fe.find((r) => /neonate\/younger infant 6 mo and under \(HL titration range/.test(r.label)), 10, 24).dose, "—");
  const ac = fget("f-acyclovir-tab").dosing[0];
  assert.equal(ac.maxDailyDose_num, 3200);
  assert.equal(calculateFormularyDose(ac, 10, 12).calculated, "—");
  assert.equal(calculateFormularyDose(ac, 70, 180).calculated, "800 mg/dose");
  const sev = get("acyclovir").doses.find((r) => /severe varicella/.test(r.label));
  assert.equal(calculateDose(sev, 3, 0).dose, "—");
  const lev = fget("f-levetiracetam-iv").dosing[0];
  assert.equal(lev.min, 60); assert.equal(lev.max, 60);
  assert.match(lev.label, /refractory status epilepticus/);
});

test("7A Wrong 4: per-dose figure primacy, max-doses honoured, interval warning", () => {
  // Supersedes 6A shortest-interval truncation (reaudit-loop6 Wrong 4):
  // HL per-dose figure stands when an allowed interval keeps the daily
  // total within cap; the engine warns about the shortest interval.
  const iv = get("paracetamol").doses.find((r) => /50 kg and over/.test(r.label));
  assert.equal(calculateDose(iv, 70, 144).dose, "875 – 1000 mg/dose"); // 12.5-15 mg/kg, 1 g cap; q6h = 4 g/day
  const fiv = fget("f-paracetamol-iv").dosing.find((r) => /50 kg and over/.test(r.label));
  assert.match(calculateFormularyDose(fiv, 70, 144).calculated, /1000 mg\/dose$/);
  const tab = fget("f-paracetamol-tab").dosing[0];
  assert.equal(calculateFormularyDose(tab, 10, 60).calculated, "150 mg"); // max 4 doses/day honoured, not 125
  const ket = get("fx-ketorolac").doses.find((r) => /oral analgesia/.test(r.label));
  const ketRes = calculateDose(ket, 10, 60);
  assert.equal(ketRes.dose, "10 mg/dose"); // HL 1 mg/kg, not 6.667
  assert.match(ketRes.adultMaxLabel, /Interval-dependent daily maximum 40 mg\/day/);
});

test("6A Minor 2/3/4: amantadine caps, penicillin citation, weight bounds", () => {
  const am = get("fx-amantadine-hydrochloride").doses;
  assert.equal(calculateDose(am[0], 35, 96).dose, "70 – 75 mg/dose"); // 150/day cap / BID
  assert.equal(calculateDose(am[1], 70, 180).dose, "100 mg/dose"); // 200/day cap / BID
  assert.ok(am.some((r) => r.value === 150 && r.minAgeMonths === 192));
  assert.match(fget("f-penicillin-g-benzathine-procaine").reference, /p\.1158/);
  const oral = get("paracetamol").doses.find((r) => /^Oral/.test(r.label)); // loop8A: label now states population
  assert.equal(calculateDose(oral, 0.3, 24).dose, "—");
  assert.equal(calculateDose(oral, 200, 216).dose, "—");
  assert.equal(calculateDose(oral, 0.4, 24).dose, "—"); // loop8A: engine floor aligned to plausible 0.5 kg (reaudit-loop7-1 M3)
  assert.notEqual(calculateDose(oral, 0.5, 24).dose, "—");
  assert.notEqual(calculateDose(oral, 150, 216).dose, "—");
  const ftab = fget("f-paracetamol-tab").dosing[0];
  assert.equal(calculateFormularyDose(ftab, 0.3, 24).calculated, "—");
  assert.equal(calculateFormularyDose(ftab, 200, 216).calculated, "—");
});
