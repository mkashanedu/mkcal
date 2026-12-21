/**
 * Expansion batch tests — pure logic only, no network, no RN.
 * Run: node tests/expansion.test.mjs
 *
 * Covers: tracer checklists, flashcard scheduling, exam mode,
 * vent formula layer (verified formulas), ventilator simulator
 * engine (deterministic responses + warnings), cardiac simulator
 * engine (LCOS / JET / pacing) and content counts.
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-expansion-"));

execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/tracerChecklists.ts", "lib/flashcardReview.ts", "lib/examMode.ts",
  "lib/ventCalc.ts", "lib/ventSim.ts", "lib/cardiacSim.ts", "lib/toxCalc.ts",
  "constants/allDrugs.ts", "constants/studyTopics.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });

const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const { TRACER_AREAS, TRACER_TOTAL_ITEMS, tracerScore, tracerPercent } = R("lib/tracerChecklists.js");
const { rateCard, isDue, dueCardIds, GOOD_INTERVALS_DAYS } = R("lib/flashcardReview.js");
const { buildExam, examPool, weakAreas, mulberry32, SECONDS_PER_QUESTION } = R("lib/examMode.js");
const vc = R("lib/ventCalc.js");
const { VENT_CASES, initialVentState, computeVent, advanceVent, scoreVent, waveformPoints } = R("lib/ventSim.js");
const { CARDIAC_CASES, initialCardiacState, advanceCardiac, computeCardiac, calcVIS } = R("lib/cardiacSim.js");
const TC = R("lib/toxCalc.js");
const { DRUGS } = R("constants/allDrugs.js");
const { JCI_CHAPTER_TOPICS, CLINICAL_TOPICS, TOPIC_MCQ } = R("constants/studyTopics.js");

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}
const DAY = 24 * 60 * 60 * 1000;

/* ─── Content counts ─────────────────────────────────────────────── */
test("content: 8 JCI chapter topics, each ≥3 standards + exactly 2 flashcards", () => {
  assert.equal(JCI_CHAPTER_TOPICS.length, 8);
  let fc = 0;
  for (const t of JCI_CHAPTER_TOPICS) {
    assert.ok(t.standards.length >= 3, t.id);
    assert.equal(t.flashcards.length, 2, t.id);
    fc += t.flashcards.length;
    assert.ok(!t.id.includes("qps") && !t.title.includes("Quality and Patient Safety"), "QPS excluded");
  }
  assert.equal(fc, 16);
});

test("content: 9 clinical topics + 18 topic MCQs with valid answers", () => {
  assert.equal(CLINICAL_TOPICS.length, 9);
  assert.equal(TOPIC_MCQ.length, 18);
  for (const q of TOPIC_MCQ) {
    assert.equal(q.options.length, 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < 4);
    assert.ok(q.category.length > 0);
  }
});

/* ─── Tracer checklists ──────────────────────────────────────────── */
test("tracer: 8 areas, 43 items, scoring maths", () => {
  assert.equal(TRACER_AREAS.length, 8);
  assert.equal(TRACER_TOTAL_ITEMS, 43);
  assert.equal(tracerPercent(1, 4), 25);
  assert.equal(tracerPercent(0, 0), 0);
  const all = [];
  for (const a of TRACER_AREAS) a.items.forEach((_, i) => all.push(`${a.id}:${i}`));
  const full = tracerScore(new Set(all));
  assert.equal(full.percent, 100);
  assert.equal(full.checked, 43);
  const half = tracerScore(new Set(all.slice(0, 5)));
  assert.equal(half.checked, 5);
  assert.equal(half.perArea[0].checked, 5);
});

/* ─── Flashcard scheduling ───────────────────────────────────────── */
test("flashcards: hard resurfaces in 1 day; good climbs the ladder", () => {
  const now = 1_700_000_000_000;
  const hard = rateCard(undefined, "hard", now);
  assert.equal(hard.dueMs, now + DAY);
  assert.equal(hard.reps, 0);
  let st = rateCard(undefined, "good", now);
  assert.equal(st.dueMs, now + GOOD_INTERVALS_DAYS[0] * DAY);
  st = rateCard(st, "good", now);
  assert.equal(st.dueMs, now + GOOD_INTERVALS_DAYS[1] * DAY);
  st = rateCard(st, "good", now);
  assert.equal(st.dueMs, now + GOOD_INTERVALS_DAYS[2] * DAY);
  const hardAfterGood = rateCard(st, "hard", now);
  assert.equal(hardAfterGood.reps, 0);
  assert.equal(hardAfterGood.dueMs, now + DAY);
});

test("flashcards: due = never rated or past due", () => {
  const now = 1_700_000_000_000;
  assert.equal(isDue(undefined, now), true);
  assert.equal(isDue({ reps: 1, dueMs: now + DAY, lastMs: now }, now), false);
  assert.equal(isDue({ reps: 1, dueMs: now - 1, lastMs: now - DAY }, now), true);
  const due = dueCardIds(["a", "b", "c"], { b: { reps: 2, dueMs: now + DAY, lastMs: now } }, now);
  assert.deepEqual(due, ["a", "c"]);
});

/* ─── Exam mode ──────────────────────────────────────────────────── */
test("exam: pool spans categories; build returns requested count with valid answers", () => {
  const pool = examPool(DRUGS, mulberry32(3));
  const cats = new Set(pool.map((q) => q.category));
  for (const c of ["Drugs", "Safety / JCI", "Lesions", "Labs", "Respiratory", "Neuro", "Sepsis", "Neonatal"]) {
    assert.ok(cats.has(c), `category ${c} present`);
  }
  const exam = buildExam(DRUGS, 10, mulberry32(11));
  assert.equal(exam.length, 10);
  for (const q of exam) {
    assert.equal(q.options.length, 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < 4);
  }
  assert.equal(SECONDS_PER_QUESTION, 60);
});

test("exam: weak areas sorted weakest first", () => {
  const areas = weakAreas([
    { category: "Drugs", correct: true }, { category: "Drugs", correct: true },
    { category: "Labs", correct: false }, { category: "Labs", correct: true },
    { category: "Neuro", correct: false },
  ]);
  assert.equal(areas[0].category, "Neuro");
  assert.equal(areas[0].percent, 0);
  assert.equal(areas[areas.length - 1].category, "Drugs");
  assert.equal(areas[areas.length - 1].percent, 100);
});

/* ─── Vent formula layer (verified formulas) ─────────────────────── */
test("ventcalc: Ppeak in PC = Pinsp + PEEP (15 + 5 = 20)", () => {
  assert.equal(vc.ppeakPressureControl(15, 5), 20);
});

test("ventcalc: minute ventilation = RR × Vt ÷ 1000 (30 × 60 mL = 1.8 L/min)", () => {
  assert.equal(vc.minuteVentL(30, 60), 1.8);
  assert.equal(vc.alveolarVentL(30, 60, 20), 1.2);
});

test("ventcalc: dead space ≈ 2 mL/kg; MAP, compliance, resistance, OI, P/F, I:E, RSBI", () => {
  assert.equal(vc.anatomicDeadSpaceMl(10), 20);
  // MAP: Ti 1, Te 2, PIP 20, PEEP 5 → 1/3×15+5 = 10
  assert.equal(Math.round(vc.meanAirwayPressure(20, 5, 1, 2) * 10) / 10, 10);
  assert.equal(vc.staticCompliance(100, 15, 5), 10); // 100/(15-5)
  assert.equal(vc.dynamicCompliance(100, 20, 5), 100 / 15);
  assert.equal(vc.airwayResistance(20, 15, 1), 5); // (20-15)/1
  assert.equal(vc.oxygenationIndex(10, 0.5, 100), 5); // 10×0.5×100/100
  assert.equal(vc.pfRatio(100, 0.5), 200);
  const ie = vc.ieFromRateTi(30, 0.5); // cycle 2 s, Te 1.5 → 1:3.0
  assert.equal(ie.text, "1:3.0");
  assert.equal(vc.rsbi(30, 0.3), 100);
  assert.equal(vc.inspiratoryFlowLs(60, 1), 0.06);
});

/* ─── Ventilator simulator engine ────────────────────────────────── */
const ards = VENT_CASES.find((c) => c.id === "ards");
const bronch = VENT_CASES.find((c) => c.id === "bronchiolitis");

test("ventsim: 5 cases; ↑FiO2 ⇒ ↑SpO2; ↑minute ventilation ⇒ ↓PaCO2", () => {
  assert.equal(VENT_CASES.length, 5);
  const base = initialVentState(ards);
  const low = computeVent(ards, base);
  const high = computeVent(ards, { ...base, settings: { ...base.settings, fio2: 1 } });
  assert.ok(high.spo2 > low.spo2, `${high.spo2} > ${low.spo2}`);
  assert.ok(high.pao2 > low.pao2);
  const moreVent = computeVent(ards, { ...base, settings: { ...base.settings, rate: base.settings.rate + 10 } });
  assert.ok(moreVent.paco2 < low.paco2, `${moreVent.paco2} < ${low.paco2}`);
  assert.ok(moreVent.mvL > low.mvL);
});

test("ventsim: PC mode displayed Ppeak = Pinsp + PEEP through the engine", () => {
  const rds = VENT_CASES.find((c) => c.id === "rds");
  const st = initialVentState(rds);
  const r = computeVent(rds, { ...st, settings: { ...st.settings, pinsp: 15, peep: 5 } });
  assert.equal(Math.round(r.pip), 20);
});

test("ventsim: excessive Vt fires overdistension warning/alarm; auto-PEEP fires in bronchiolitis", () => {
  const big = computeVent(ards, { ...initialVentState(ards), settings: { ...ards.initial, vtMlKg: 12 } });
  assert.ok(big.alarms.some((a) => a.includes("air-leak") || a.includes("overdistension")), big.alarms.join("|"));
  const start = computeVent(bronch, initialVentState(bronch));
  assert.equal(start.autoPeep, true); // rate 40, Ti 0.8 → Te too short for obstructed lungs
  const fixed = computeVent(bronch, { ...initialVentState(bronch), settings: { ...bronch.initial, rate: 25, tiSec: 0.6 } });
  assert.equal(fixed.autoPeep, false);
});

test("ventsim: good ARDS settings score better than the starting settings", () => {
  const start = initialVentState(ards);
  const goodSettings = { ...ards.initial, fio2: 0.7, peep: 12, vtMlKg: 5, rate: 28, tiSec: 0.8 };
  let good = { ...start, settings: goodSettings };
  for (let i = 0; i < 4; i++) good = advanceVent(ards, good);
  const goodScore = scoreVent(ards, good);
  const startScore = scoreVent(ards, start);
  assert.ok(goodScore.score > startScore.score, `${goodScore.score} > ${startScore.score}`);
});

test("ventsim R4: SIMV pressure support — spont Vt = PS × compliance, and supported breaths ventilate", () => {
  const pneu = VENT_CASES.find((c) => c.id === "pneumonia");
  const simv = { ...initialVentState(pneu), settings: { ...pneu.initial, mode: "simv" } };
  const r = computeVent(pneu, simv);
  assert.equal(r.spontRate, pneu.spontRate);
  assert.ok(Math.abs(r.spontVtMl - pneu.initial.ps * pneu.complianceMlPerCm) < 0.01, `spontVt ${r.spontVtMl} = PS × compliance`);
  const noPs = computeVent(pneu, { ...simv, settings: { ...simv.settings, ps: 0 } });
  assert.equal(noPs.spontVtMl, 0);
  assert.ok(r.mvL > noPs.mvL && r.vaL > noPs.vaL, "supported breaths add minute + alveolar ventilation");
  assert.ok(r.paco2 < noPs.paco2, `PaCO2 ${r.paco2} < ${noPs.paco2} with PS on`);
  assert.ok(noPs.warnings.some((w) => w.includes("Pressure support is 0")), "PS 0 warns the breaths are unassisted");
  const vol = computeVent(pneu, initialVentState(pneu));
  assert.equal(vol.spontVtMl, 0);
  assert.equal(vol.spontRate, 0);
});

test("ventsim R4: P limit alarms on peak pressure (mandatory peak vs PEEP + PS); apnea watch fires only past the set time", () => {
  const tight = computeVent(ards, { ...initialVentState(ards), settings: { ...ards.initial, plimit: 30 } });
  assert.ok(tight.peakPressure > 30 && tight.alarms.some((a) => a.includes("P limit")), tight.alarms.join("|"));
  const loose = computeVent(ards, { ...initialVentState(ards), settings: { ...ards.initial, plimit: 50 } });
  assert.ok(!loose.alarms.some((a) => a.includes("P limit")));
  // PS breaths count toward the peak: pneumonia SIMV at PS 20 peaks at PEEP + PS
  const pneu = VENT_CASES.find((c) => c.id === "pneumonia");
  const psPeak = computeVent(pneu, { ...initialVentState(pneu), settings: { ...pneu.initial, mode: "simv", ps: 20 } });
  assert.equal(psPeak.peakPressure, Math.max(psPeak.pip, pneu.initial.peep + 20));
  // Bronchiolitis pauses 18 s: a 10 s apnea setting alarms, 20 s does not — in every mode (loop 2D)
  const ap = computeVent(bronch, { ...initialVentState(bronch), settings: { ...bronch.initial, mode: "simv", apneaSec: 10 } });
  assert.equal(ap.apnea, true);
  assert.ok(ap.alarms.some((a) => a.includes("Apnea")));
  assert.equal(computeVent(bronch, { ...initialVentState(bronch), settings: { ...bronch.initial, mode: "simv", apneaSec: 20 } }).apnea, false);
  assert.equal(computeVent(bronch, { ...initialVentState(bronch), settings: { ...bronch.initial, apneaSec: 10 } }).apnea, true); // volume mode watches too (loop 2D)
});

test("ventsim R4: waveforms — PS breath plateaus at PEEP + PS, ETS cycles it earlier, P ramp slows the PC rise", () => {
  const pneu = VENT_CASES.find((c) => c.id === "pneumonia");
  const M = 160;
  const inspFrac = pneu.initial.tiSec / (60 / pneu.initial.rate);
  // Second rise in the expiratory phase = the supported breath reaching its plateau
  const psPlateau = (patch) => {
    const st = { ...initialVentState(pneu), settings: { ...pneu.initial, mode: "simv", ...patch } };
    const w = waveformPoints(pneu, st, computeVent(pneu, st));
    let dipped = false, peak = 0;
    for (let i = M + Math.floor(inspFrac * M); i < 2 * M; i++) {
      if (w.pressure[i] < pneu.initial.peep + 2) dipped = true;
      else if (dipped) peak = Math.max(peak, w.pressure[i]);
    }
    return peak;
  };
  assert.ok(Math.abs(psPlateau({}) - (pneu.initial.peep + pneu.initial.ps)) < 0.6, "PS plateau = PEEP + PS");
  // ETS: the supported breath spends fewer samples above half its plateau as ETS rises
  const psWidth = (etsPct) => {
    const st = { ...initialVentState(pneu), settings: { ...pneu.initial, mode: "simv", etsPct } };
    const w = waveformPoints(pneu, st, computeVent(pneu, st));
    let n = 0;
    for (let i = M; i < 2 * M; i++) if (w.pressure[i] > pneu.initial.peep + pneu.initial.ps * 0.5) n++;
    return n;
  };
  assert.ok(psWidth(10) > psWidth(25) && psWidth(25) > psWidth(50), "higher ETS ⇒ earlier cycle-off");
  // P ramp: a longer rise time leaves the early PC upstroke lower (RDS is the PC case)
  const rds = VENT_CASES.find((c) => c.id === "rds");
  const riseAt = (rampMs) => {
    const st = { ...initialVentState(rds), settings: { ...rds.initial, rampMs } };
    return waveformPoints(rds, st, computeVent(rds, st)).pressure[6];
  };
  assert.ok(riseAt(300) < riseAt(50), "longer P ramp ⇒ gentler pressure rise");
});

/* ─── Cardiac simulator engine ───────────────────────────────────── */
const lcos = CARDIAC_CASES.find((c) => c.id === "lcos");
const jet = CARDIAC_CASES.find((c) => c.id === "jet");
const chb = CARDIAC_CASES.find((c) => c.id === "chb");

test("cardsim: VIS matches the app formula", () => {
  // dopa 5 + 100×epi 0.1 + 10×mil 0.375 = 5 + 10 + 3.75 = 18.8 (approx, float)
  assert.ok(Math.abs(calcVIS({ dopamine: 5, epinephrine: 0.1, milrinone: 0.375 }) - 18.8) < 0.01);
  assert.equal(calcVIS({}), 0);
});

test("cardsim: milrinone + epinephrine in LCOS improves output markers", () => {
  let treated = initialCardiacState(lcos);
  treated = { ...treated, settings: { ...treated.settings, infusions: { milrinone: 0.375, epinephrine: 0.05 } } };
  let untreated = initialCardiacState(lcos);
  const before = computeCardiac(lcos, treated);
  for (let i = 0; i < 3; i++) { treated = advanceCardiac(lcos, treated); untreated = advanceCardiac(lcos, untreated); }
  const after = computeCardiac(lcos, treated);
  const afterNoRx = computeCardiac(lcos, untreated);
  assert.ok(after.lactate < before.lactate, `lactate ${after.lactate} < ${before.lactate}`);
  assert.ok(after.map > afterNoRx.map);
  assert.ok(after.uop > afterNoRx.uop);
  assert.ok(after.lactate < afterNoRx.lactate);
});

test("cardsim: pure vasoconstrictor without inotrope worsens LCOS lactate vs inotrope strategy", () => {
  let vaso = initialCardiacState(lcos);
  vaso = { ...vaso, settings: { ...vaso.settings, infusions: { norepinephrine: 0.2 } } };
  for (let i = 0; i < 3; i++) vaso = advanceCardiac(lcos, vaso);
  const r = computeCardiac(lcos, vaso);
  assert.ok(r.lactate >= 3.5, `lactate stays high on pure afterload: ${r.lactate}`);
});

test("cardsim: pacing a complete block at set rate restores rate and output markers", () => {
  let s = initialCardiacState(chb);
  s = { ...s, settings: { ...s.settings, pacing: { mode: "DDD", rate: 110, outputMa: 10 } } };
  for (let i = 0; i < 2; i++) s = advanceCardiac(chb, s);
  const r = computeCardiac(chb, s);
  assert.equal(r.paced, true);
  assert.equal(r.hr, 110);
  assert.ok(r.map > chb.start.map);
  assert.ok(r.lactate < chb.start.lactate);
  // AAI must NOT capture the ventricle in complete block
  let aai = initialCardiacState(chb);
  aai = { ...aai, settings: { ...aai.settings, pacing: { mode: "AAI", rate: 110, outputMa: 10 } } };
  aai = advanceCardiac(chb, aai);
  assert.equal(computeCardiac(chb, aai).paced, false);
  // below-threshold output must not capture
  let low = initialCardiacState(chb);
  low = { ...low, settings: { ...low.settings, pacing: { mode: "VVI", rate: 110, outputMa: 2 } } };
  low = advanceCardiac(chb, low);
  assert.equal(computeCardiac(chb, low).paced, false);
});

test("cardsim: JET cooling + rate control slows the junctional rate", () => {
  let s = initialCardiacState(jet);
  const before = computeCardiac(jet, s).hr;
  s = {
    ...s,
    settings: {
      ...s.settings,
      cooled: true, amiodarone: true, electrolytesCorrected: true,
      infusions: { epinephrine: 0.03 },
    },
  };
  s = advanceCardiac(jet, s);
  const after = computeCardiac(jet, s).hr;
  assert.ok(after < before, `${after} < ${before}`);
  assert.ok(after < 160, `rate controlled: ${after}`);
});

test("cardsim: 5 cases incl. tamponade; PHT crisis reverses with 100% O2 hand ventilation + sedation", () => {
  assert.equal(CARDIAC_CASES.length, 5);
  const pht = CARDIAC_CASES.find((c) => c.id === "pht");
  let s = initialCardiacState(pht);
  s = { ...s, settings: { ...s.settings, fio2: 1, handVentilating: true, sedated: true, surgeonCalled: true } };
  s = advanceCardiac(pht, s);
  const r = computeCardiac(pht, s);
  assert.ok(r.spo2 > pht.start.spo2, `${r.spo2} > ${pht.start.spo2}`);
  assert.ok(r.cvp < pht.start.cvp);
});

test("cardsim R4: every case carries its own anchored ABG, internally consistent (Henderson–Hasselbalch)", () => {
  assert.equal(CARDIAC_CASES.length, 5);
  for (const c of CARDIAC_CASES) {
    const r = computeCardiac(c, initialCardiacState(c));
    assert.ok(r.ph >= 7.1 && r.ph <= 7.5, `${c.id} start pH sane: ${r.ph}`);
    assert.ok(r.paco2 >= 25 && r.paco2 <= 70, `${c.id} PaCO2: ${r.paco2}`);
    assert.ok(r.pao2 >= 40 && r.pao2 <= 120, `${c.id} PaO2: ${r.pao2}`);
    assert.ok(r.hco3 >= 12 && r.hco3 <= 28, `${c.id} HCO3: ${r.hco3}`);
    const hh = 6.1 + Math.log10(r.hco3 / (0.03 * r.paco2));
    assert.ok(Math.abs(hh - r.ph) < 0.02, `${c.id} pH agrees with its HCO3/PaCO2`);
  }
  // Anchors match each case's picture
  const gas = (id) => computeCardiac(CARDIAC_CASES.find((c) => c.id === id), initialCardiacState(CARDIAC_CASES.find((c) => c.id === id)));
  assert.ok(gas("lcos").ph < 7.32 && gas("lcos").hco3 <= 16, "LCOS: metabolic acidosis matching lactate 4.2");
  assert.ok(gas("pht").paco2 >= 55 && gas("pht").pao2 <= 55 && gas("pht").ph < 7.32, "PHT crisis: hypercapnic, hypoxaemic, acidotic");
  assert.ok(gas("jet").ph >= 7.3 && gas("jet").ph <= 7.36, "JET: near-normal gas");
  assert.ok(gas("chb").hco3 <= 18, "CHB: low-output metabolic acidosis");
  assert.ok(gas("tamponade").ph >= 7.33 && gas("tamponade").ph <= 7.37, "tamponade: mild acidosis at presentation");
});

test("cardsim R4: ABG responds to actions — PHT hand ventilation reaches the card's pH 7.4–7.45 target", () => {
  const phtC = CARDIAC_CASES.find((c) => c.id === "pht");
  let s = initialCardiacState(phtC);
  const before = computeCardiac(phtC, s);
  s = { ...s, settings: { ...s.settings, fio2: 1, handVentilating: true, sedated: true, surgeonCalled: true } };
  let r = before;
  for (let i = 0; i < 3; i++) { s = advanceCardiac(phtC, s); r = computeCardiac(phtC, s); }
  assert.ok(r.paco2 < before.paco2 - 10, `PaCO2 blown off: ${before.paco2} → ${r.paco2}`);
  assert.ok(r.pao2 > before.pao2, `PaO2 rises: ${before.pao2} → ${r.pao2}`);
  assert.ok(r.ph >= 7.4 && r.ph <= 7.45, `pH lands in the PHT card's target band: ${r.ph}`);
  // Untreated crisis: the gas deteriorates instead
  let u = initialCardiacState(phtC);
  for (let i = 0; i < 2; i++) u = advanceCardiac(phtC, u);
  const ru = computeCardiac(phtC, u);
  assert.ok(ru.paco2 > before.paco2 && ru.ph < before.ph, "untreated PHT crisis: CO2 climbs, pH falls");
});

test("cardsim R4: ABG tracks output — LCOS/CHB gases improve as lactate clears; tamponade gas worsens untreated", () => {
  let s = initialCardiacState(lcos);
  const l0 = computeCardiac(lcos, s);
  s = { ...s, settings: { ...s.settings, infusions: { dopamine: 5, milrinone: 0.375 } } };
  for (let i = 0; i < 3; i++) s = advanceCardiac(lcos, s);
  const l1 = computeCardiac(lcos, s);
  assert.ok(l1.hco3 > l0.hco3 && l1.ph > l0.ph, `LCOS gas improves with output: pH ${l0.ph} → ${l1.ph}, HCO3 ${l0.hco3} → ${l1.hco3}`);
  let b = initialCardiacState(chb);
  const b0 = computeCardiac(chb, b);
  b = { ...b, settings: { ...b.settings, pacing: { mode: "DDD", rate: 110, outputMa: 10 } } };
  for (let i = 0; i < 3; i++) b = advanceCardiac(chb, b);
  const b1 = computeCardiac(chb, b);
  assert.ok(b1.ph > b0.ph && b1.hco3 > b0.hco3, `CHB gas improves once pacing captures: pH ${b0.ph} → ${b1.ph}`);
  const tampC = CARDIAC_CASES.find((c) => c.id === "tamponade");
  let t = initialCardiacState(tampC);
  const t0 = computeCardiac(tampC, t);
  for (let i = 0; i < 3; i++) t = advanceCardiac(tampC, t);
  const t1 = computeCardiac(tampC, t);
  assert.ok(t1.hco3 < t0.hco3 && t1.ph < t0.ph, `untreated tamponade gas worsens: pH ${t0.ph} → ${t1.ph}`);
});

/* ─── Toxicology dose layer (lib/toxCalc.ts) ─────────────────────── */
test("tox: NAC 3-bag regimen at 10 kg = 1500/500/1000 mg, vols 30/70/140 mL, total 3000 mg", () => {
  const d = TC.nacRegimen(10);
  assert.equal(d.p1, 1500); assert.equal(d.p2, 500); assert.equal(d.p3, 1000);
  assert.equal(d.vol1, 30); assert.equal(d.vol2, 70); assert.equal(d.vol3, 140);
  assert.equal(d.total, 3000);
});

test("tox: naloxone headline bolus is FULL reversal 0.1 mg/kg capped 2 mg; titration kept separate; infusion is a TOTAL mg/hr range", () => {
  assert.equal(TC.naloxoneDose(10).bolus, 1); // 0.1 mg/kg × 10 kg
  assert.equal(TC.naloxoneDose(100).bolus, 2); // 2 mg cap binds
  assert.deepEqual([TC.naloxoneDose(10).titrationLow, TC.naloxoneDose(10).titrationHigh], [0.01, 0.05]); // G3 HL 0.001-0.005 mg/kg
  const inf = TC.naloxoneDose(10);
  assert.equal(inf.infusionLowMgHr, 0.05); assert.equal(inf.infusionHighMgHr, 0.2);
});

test("tox: calcium gluconate HL 60 mg/kg max 3000 mg (100-200 is tetany dose, audit T-6)", () => {
  const d = TC.calciumGluconateDose(10);
  assert.equal(d.lowMg, 600); assert.equal(d.highMg, 600);
  assert.equal(d.lowMl, 6); assert.equal(d.highMl, 6);
  assert.equal(TC.calciumGluconateDose(100).highMg, 3000); // cap binds
  assert.equal(TC.calciumChlorideDose(10).mg, 200);
  assert.equal(TC.calciumChlorideDose(100).mg, 1000); // chloride cap
});

test("tox: sodium thiosulfate corrected to 250 mg/kg = 1 mL/kg of 25%, max 12.5 g / 50 mL", () => {
  const d = TC.thiosulfateDose(10);
  assert.equal(d.mg, 2500); assert.equal(d.ml, 10);
  const big = TC.thiosulfateDose(100);
  assert.equal(big.mg, 12500); assert.equal(big.ml, 50);
});

test("tox: fomepizole has NO 1 g cap (formulary) — 100 kg load = 1500 mg", () => {
  assert.equal(TC.fomepizoleDose(100).load, 1500);
  assert.equal(TC.fomepizoleDose(10).maint, 100);
});

test("tox: digoxin Fab — FDA formula, 40 mg vials", () => {
  const d = TC.digoxinFabDose(4, 10); // ceil(40/100) = 1 vial
  assert.equal(d.vials, 1); assert.equal(d.mg, 40);
  const d2 = TC.digoxinFabDose(10, 20); // ceil(200/100) = 2
  assert.equal(d2.vials, 2); assert.equal(d2.mg, 80);
  assert.equal(TC.digoxinFabDose(0, 10).vials, 0);
});

test("tox: glucagon HL child load 0.05 mg/kg, caps applied (audit T-5); bicarbonate 1 mEq/kg capped 50", () => {
  const g = TC.glucagonDose(10);
  assert.equal(g.low, 0.5); assert.equal(g.high, 0.5);
  assert.equal(g.infHighMgHr, 1);
  assert.equal(TC.glucagonDose(100).infHighMgHr, 5); // infusion cap
  assert.equal(TC.bicarbonateDose(10).bolus, 10);
  assert.equal(TC.bicarbonateDose(100).bolus, 50);
});

test("tox: EDTA banded by blood lead level; BAL 4/3 mg/kg", () => {
  const e = TC.edtaDoseBsa(0.5); // G3 BSA-based, not mg/kg
  assert.equal(e.standardDay, 500); assert.equal(e.symptomaticDay, 750);
  const b = TC.balDose(10);
  assert.equal(b.full, 40); assert.equal(b.reduced, 30);
});

test("tox: pralidoxime / physostigmine / HDIE / ethanol computations", () => {
  const p = TC.pralidoximeDose(20);
  assert.equal(p.loadLow, 400); assert.equal(p.loadHigh, 1000);
  assert.equal(p.infHighMgHr, 400);
  assert.equal(TC.pralidoximeDose(50).loadHigh, 2000); // cap binds
  assert.equal(TC.pralidoximeDose(50).imDose, null); // IM row only <40 kg
  assert.equal(TC.physostigmineDose(10), 0.2);
  assert.equal(TC.physostigmineDose(100), 0.5); // cap
  const h = TC.hdieDose(10);
  assert.equal(h.bolusUnits, 10); assert.equal(h.infHighUnitsHr, 100);
  const et = TC.ethanolDose(20);
  assert.equal(et.ivLoadHigh, 200); // 10 mL/kg capped at 200 mL
  assert.equal(et.ivMaintMlHr, 16.6);
});

test("tox: octreotide / cyproheptadine / carnitine / nitrite computations", () => {
  const o = TC.octreotideDose(15);
  assert.equal(o.lowMcg, 15); assert.equal(o.highMcg, 19); // HL 1-1.25 mcg/kg max 50 (audit)
  const c = TC.cyproheptadineDose(20);
  assert.equal(c.dayTotal, 5); assert.equal(c.perDose, 1.25);
  assert.equal(TC.cyproheptadineDose(100).dayTotal, 12); // cap
  const car = TC.carnitineRegimen(20);
  assert.equal(car.load, 2000); assert.equal(car.maint, 1000);
  assert.equal(TC.carnitineRegimen(100).maint, 3000); // 3 g/dose cap
  const n = TC.sodiumNitriteDose(10);
  assert.equal(n.ml, 2); assert.equal(n.mg, 60);
  assert.equal(TC.sodiumNitriteDose(100).ml, 10); // cap
});

test("tox: ASV dilution is per-kg but the vial dose is not; BAT bands by weight", () => {
  const a = TC.asvDilution(10);
  assert.equal(a.lowMl, 50); assert.equal(a.highMl, 100);
  assert.equal(TC.botulinumDose(8).babyBigMg, 400);
  assert.equal(TC.botulinumDose(8).batPercent, null); // no label band <10 kg (audit T-10)
  assert.equal(TC.botulinumDose(22).batPercent, 40);
  assert.equal(TC.botulinumDose(60).batPercent, 100);
  const pz = TC.scorpionPrazosinDose(10);
  assert.equal(pz.mcg, 300); assert.equal(pz.mg, 0.3);
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
