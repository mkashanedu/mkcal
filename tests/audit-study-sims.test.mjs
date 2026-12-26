/**
 * Audit 2026-12-12 Domain E regression tests — Study/JCI/Rhythm/Sims.
 * Run: node tests/audit-study-sims.test.mjs
 * Covers: torsades energy, Glenn/delta/KDIGO/Phoenix/PALICC/GCS text,
 * JCI code/quote single-source, flashcard-front uniqueness (data
 * level), MCQ explanations, illustrated count, vent solvability grid
 * (RDS neonatal + ARDS rate ≤30), surfactant compliance, trigger/Ti
 * guards, cardiac MAP overshoot + PHT pH scoring + learner-started
 * inotrope, ART/pleth scaling, library validation (source-level,
 * AsyncStorage import), print-sheet credit/intro.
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-auditE-"));

execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/ventCalc.ts", "lib/ventSim.ts", "lib/cardiacSim.ts",
  "lib/quiz.ts", "lib/examMode.ts", "lib/studyPrint.ts",
  "lib/tracerChecklists.ts",
  "constants/studyTopics.ts", "constants/pearls.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });

const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const ST = R("constants/studyTopics.js");
const { PEARLS } = R("constants/pearls.js");
const vent = R("lib/ventSim.js");
const card = R("lib/cardiacSim.js");
const print = R("lib/studyPrint.js");
const exam = R("lib/examMode.js");
// Minimal fake formulary (avoid compiling the whole drug dataset,
// which other fix domains are editing concurrently).
const DRUGS = Array.from({ length: 12 }, (_, i) => ({
  id: `fake-${i}`, name: `FakeDrug${i}`, reference: "Test reference",
  doses: [{ perKg: true, min: i + 1, max: i + 3, unit: "mg/kg", route: "IV", label: "test" }],
}));
const src = (rel) => readFileSync(join(appDir, rel), "utf8");

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}
const allTopicText = JSON.stringify([ST.STUDY_TOPICS, ST.CLINICAL_TOPICS]);

/* ── Clinical text corrections ── */
test("torsades first shock 2 J/kg, no 4 J/kg first shock", () => {
  const r = src("components/study/RhythmLibrary.tsx");
  assert.ok(r.includes("defibrillation 2 J/kg first, then 4 J/kg"));
  assert.ok(!r.includes("unsynchronised shock (4 J/kg"));
  assert.ok(r.includes("stop QT-prolonging drugs"));
});
test("Glenn end-to-side, Fontan selective, CAVSD/truncus/late-TGA wording", () => {
  assert.ok(allTopicText.includes("end-to-side to the undivided right pulmonary artery"));
  assert.ok(!allTopicText.includes("anastomosed end-to-end to the proximal right pulmonary artery"));
  assert.ok(allTopicText.includes("selectively, not always"));
  assert.ok(!allTopicText.includes("common straddling AV valve"));
  assert.ok(allTopicText.includes("classic Rastelli operation is for TGA"));
  assert.ok(!allTopicText.includes("cannot undergo the arterial switch without planned cardiac ECMO"));
});
test("prostin context, mech-AVR INR, Ross aspirin: unsourced figures removed, context kept", () => {
  // 2026-12-26 cardiac/study copyright rewrite: folder-derived
  // figures (prostin dose, apnoea %, mech-AVR INR target, Ross
  // aspirin duration) deliberately removed — pin them absent so
  // they cannot creep back unsourced.
  assert.ok(!allTopicText.includes("usual initial dose is 50–100 nanograms/kg/min"));
  assert.ok(!allTopicText.includes("apnoea (about 10–12%"));
  assert.ok(!allTopicText.includes("INR of about 2.5–3.5"));
  assert.ok(!allTopicText.includes("commonly 3–6 months"));
  // Clinical context stays, targets left to the treating team.
  assert.ok(allTopicText.includes("prostin is required pre-operatively to maintain duct patency"));
  assert.ok(allTopicText.includes("therapeutic anticoagulation therapy that is continued throughout life"));
  assert.ok(allTopicText.includes("No APTT or INR figure is stated here"));
  assert.ok(allTopicText.includes("no long-term anticoagulation"));
});
test("delta ratio bands, GCS bands, PALICC-2, KDIGO, Phoenix, jaundice, RDS", () => {
  assert.ok(allTopicText.includes("0.4–0.8 combined high-gap + normal-gap"));
  assert.ok(allTopicText.includes("13–15 mild · 9–12 moderate · ≤ 8 severe"));
  assert.ok(allTopicText.includes("SpO₂ 92–97% in mild–moderate PARDS"));
  assert.ok(allTopicText.includes("severe is OI ≥ 16 or OSI ≥ 12"));
  assert.ok(!allTopicText.includes("7.15 acceptable in severe PARDS"));
  assert.ok(allTopicText.includes("KDIGO urine-output criterion itself is < 0.5 mL/kg/hr for 6 hours"));
  assert.ok(allTopicText.includes("suspected or confirmed infection PLUS a total score of ≥ 2"));
  assert.ok(allTopicText.includes("cardiovascular domain score of ≥ 1"));
  assert.ok(allTopicText.includes("within 3 hours after evaluation"));
  assert.ok(allTopicText.includes("within about 2 mg/dL of the exchange"));
  assert.ok(!allTopicText.includes("total serum bilirubin ≥ 25 mg/dL is an emergency"));
  assert.ok(allTopicText.includes("initial dose 200 mg/kg"));
  assert.ok(allTopicText.includes("maximum 2 further doses"));
  assert.ok(!allTopicText.includes("for infants < 27 weeks, give within 30 minutes"));
});
test("status epilepticus max doses, rectal bands, glucose, no thiopental default", () => {
  assert.ok(allTopicText.includes("bedside glucose"));
  assert.ok(allTopicText.includes("0.5 mg/kg (2–5 years)"));
  assert.ok(allTopicText.includes("max 4,500 mg"));
  assert.ok(allTopicText.includes("pentobarbital or propofol"));
  assert.ok(!allTopicText.includes("thiopental RSI and intubation"));
});

/* ── JCI ── */
test("JCI codes equal quoted standards; 81 unique quotes; single-source map", () => {
  let total = 0; const codes = new Set();
  for (const t of ST.ALL_JCI_TOPICS) {
    assert.deepEqual([...t.codes].sort(), t.standards.map((x) => x.code).sort(), t.id);
    for (const s of t.standards) { total++; assert.ok(!codes.has(s.code), s.code); codes.add(s.code); }
  }
  assert.equal(total, 81);
  // K3: J3 verbatim JCI wording removed (copyright) - code+topic+link only
  assert.match(ST.jciStandard("IPSG.03.00").text, /^Topic: Goal 3: Improve the Safety of Medications\. The official wording is not reproduced/);
  assert.ok(!/implements a process/.test(ST.jciStandard("IPSG.03.00").text));
  assert.throws(() => ST.jciStandard("XXX.99.99"));
  const hub = src("components/safety/PatientSafetyHub.tsx");
  assert.equal((hub.match(/jciStandard\("/g) || []).length, 17);
  assert.ok(hub.includes("IPSG.03 — Improve the Safety of Medications"));
  assert.ok(!hub.includes("Safety of High-Alert Medications"));
  assert.ok(!allTopicText.includes("four measurable elements"));
  assert.ok(ST.JCI_ATTRIBUTION.includes("official wording is not reproduced") && ST.JCI_ATTRIBUTION.includes("not affiliated"));
});
test("hand-hygiene counter clamped in hub source", () => {
  const hub = src("components/safety/PatientSafetyHub.tsx");
  assert.ok(hub.includes("Math.min(opportunities, v + 1)"));
  assert.ok(hub.includes("Math.max(actions, v - 1)"));
});

/* ── Counts / flashcards / MCQs ── */
test("illustrated count truthful: 44 total, 29 illustrated", () => {
  assert.equal(ST.TOTAL_STUDY_TOPICS, 44);
  assert.equal(ST.ILLUSTRATED_STUDY_TOPICS, 29);
});
test("flashcard fronts unique at data level (pearl prompts + topic fronts)", () => {
  const fronts = [];
  for (const t of ST.STUDY_TOPICS) {
    fronts.push(`${t.title} — target SpO2?`);
    if (t.keyPoints.length) fronts.push(`${t.title} (${t.subtitle}) — recall its first key point`);
  }
  for (const t of ST.ALL_JCI_TOPICS) for (const f of t.flashcards) fronts.push(f.front);
  for (const t of ST.CLINICAL_TOPICS) if (t.keyPoints.length) fronts.push(`${t.title} (${t.system}) — recall its first key point`);
  for (const p of PEARLS) fronts.push(p.prompt);
  assert.equal(fronts.length, 109, `fronts=${fronts.length}`);
  assert.equal(new Set(fronts).size, fronts.length, "duplicate fronts remain");
  assert.ok(src("components/study/StudyHub.tsx").includes("front: pearl.prompt"));
});
test("every MCQ has an explanation; safety quiz shuffles", () => {
  for (const q of [...ST.SAFETY_MCQ, ...ST.TOPIC_MCQ]) {
    assert.ok(q.explanation && q.explanation.length > 20, q.question);
    assert.equal(q.options.length, 4);
  }
  assert.ok(src("components/study/StudyHub.tsx").includes("Options are shuffled per question"));
});
test("exam lesion questions: one per distinct SpO2 target, explanations present", () => {
  const qs = exam.lesionQuestions(exam.mulberry32(7));
  const targets = new Set(ST.STUDY_TOPICS.map((t) => t.spo2Target));
  assert.equal(qs.length, targets.size);
  assert.ok(qs.length < 18);
  for (const q of qs) assert.ok(q.explanation.length > 20);
  const pool = exam.examPool(DRUGS, exam.mulberry32(11));
  for (const q of pool) assert.ok(q.explanation && q.explanation.length > 10, q.question);
});
test("pearls: unit-practice labels present", () => {
  const text = JSON.stringify(PEARLS);
  assert.ok(text.includes("furosemide 0.5–1 mg/kg up to 6-hourly (unit practice"));
  assert.ok(text.includes("Hb around 12–14 for oxygen delivery (unit practice"));
  assert.ok(text.includes("lactate target not in Harriet Lane 24e"));
});

/* ── Print / library ── */
test("print sheet carries intro + image credit, no one-page claim", () => {
  const html = print.buildStudySheetHtml({
    title: "ASD Closure", subtitle: "sub", intro: ["Intro paragraph here."],
    diagramCaption: "Anatomical diagram (in app).",
    imageCredit: "Blausen · CC BY 3.0 · Licence: https://creativecommons.org/licenses/by/3.0/",
    sections: [{ heading: "Key", points: ["<b>point</b>"] }], reference: "ref",
  });
  assert.ok(html.includes("Intro paragraph here."));
  assert.ok(html.includes("Image credit: Blausen"));
  assert.ok(html.includes("&lt;b&gt;point"));
  const text = print.buildStudySheetText({
    title: "T", subtitle: "S", intro: ["Intro."], imageCredit: "Credit line",
    sections: [], reference: "r",
  });
  assert.ok(text.includes("Image credit: Credit line"));
  assert.ok(!src("components/study/StudyHub.tsx").includes("One-Page Sheet"));
});
test("library: https-only, dedupe, revalidate, external honesty (source)", () => {
  const lib = src("lib/library.ts");
  assert.ok(lib.includes('parsed.protocol === "https:"'));
  assert.ok(lib.includes("sanitiseBookmarks"));
  assert.ok(lib.includes("isDuplicateBookmark"));
  assert.ok(lib.includes("newBookmarkId"));
  assert.ok(lib.includes("does not work offline"));
  assert.ok(!lib.includes("https?:"));
});

/* ── VentSim solvability grid ── */
function gridPass(c, { maxRate }) {
  const modes = ["volume", "pressure", "simv"];
  for (const mode of modes)
    for (const fio2 of [0.3, 0.4, 0.5, 0.6, 0.8, 1.0])
      for (const peep of [5, 6, 8, 10, 12])
        for (const vtMlKg of [4, 4.5, 5, 5.5, 6, 7, 8])
          for (const pinsp of [6, 8, 10, 12, 14])
            for (let rate = 16; rate <= maxRate; rate += 2)
              for (const tiSec of [0.35, 0.5, 0.7, 0.9]) {
                if (tiSec >= 60 / rate - 0.2) continue;
                const settings = { ...c.initial, mode, fio2, peep, vtMlKg, pinsp, rate, tiSec, plimit: 40, apneaSec: 20 }; // apnea watch is all-modes (loop 2D); learner sets it above the case pause
                const state = { step: 4, recruit: 1, settings };
                const sc = vent.scoreVent(c, state);
                if (sc.passed) return { settings, score: sc.score, r: vent.computeVent(c, state) };
              }
  return null;
}
test("vent cases all passable; RDS neonatal, ARDS rate ≤30", () => {
  const caps = { bronchiolitis: 40, ards: 30, pneumonia: 35, "postop-cardiac": 40, rds: 60 };
  for (const c of vent.VENT_CASES) {
    const hit = gridPass(c, { maxRate: caps[c.id] });
    assert.ok(hit, `${c.id} unpassable within rate cap ${caps[c.id]}`);
    console.log(`  grid ${c.id}: pass score=${hit.score} mode=${hit.settings.mode} rate=${hit.settings.rate} vt=${hit.r.vtMlKg.toFixed(1)} pH=${hit.r.ph} SpO2=${hit.r.spo2}`);
  }
});
test("explicit sensible passes: RDS rate 45 neonatal, ARDS rate 28", () => {
  const rds = vent.VENT_CASES.find((x) => x.id === "rds");
  const r1 = { step: 4, recruit: 1, settings: { ...rds.initial, mode: "pressure", pinsp: 6, peep: 6, rate: 45, tiSec: 0.35, fio2: 0.6 } };
  const sc1 = vent.scoreVent(rds, r1);
  console.log(`  RDS explicit: score=${sc1.score} Vt=${vent.computeVent(rds, r1).vtMlKg.toFixed(1)} pH=${vent.computeVent(rds, r1).ph}`);
  assert.ok(sc1.passed, sc1.feedback.join(" | "));
  const ards = vent.VENT_CASES.find((x) => x.id === "ards");
  const r2 = { step: 4, recruit: 1, settings: { ...ards.initial, mode: "volume", vtMlKg: 5.5, peep: 10, rate: 28, tiSec: 0.7, fio2: 0.6 } };
  const sc2 = vent.scoreVent(ards, r2);
  console.log(`  ARDS explicit: score=${sc2.score} pH=${vent.computeVent(ards, r2).ph} driving=${vent.computeVent(ards, r2).driving.toFixed(1)}`);
  assert.ok(sc2.passed, sc2.feedback.join(" | "));
});
test("RDS surfactant: compliance rises, Vt rises at fixed Pinsp", () => {
  const c = vent.VENT_CASES.find((x) => x.id === "rds");
  const settings = { ...c.initial, mode: "pressure", pinsp: 10, peep: 6, rate: 45, fio2: 0.4 };
  const early = vent.computeVent(c, { step: 0, recruit: 0, settings });
  const late = vent.computeVent(c, { step: 4, recruit: 1, settings });
  assert.ok(late.vtMl > early.vtMl * 1.5, `${early.vtMl} -> ${late.vtMl}`);
});
test("vent trigger wired in SIMV; Ti guard alarm; ABG responds to VA", () => {
  const c = vent.VENT_CASES.find((x) => x.id === "bronchiolitis");
  const base = { ...c.initial, mode: "simv", rate: 24, tiSec: 0.5 };
  const sensitive = vent.computeVent(c, { step: 0, recruit: 0, settings: { ...base, triggerLMin: 0.5 } });
  const insensitive = vent.computeVent(c, { step: 0, recruit: 0, settings: { ...base, triggerLMin: 5 } });
  assert.ok(insensitive.spontRate < sensitive.spontRate);
  assert.ok(insensitive.warnings.some((w) => w.includes("missed")));
  const bad = vent.computeVent(c, { step: 0, recruit: 0, settings: { ...c.initial, rate: 60, tiSec: 1.5 } });
  assert.ok(bad.alarms.some((a) => a.includes("Invalid combination")));
});

/* ── CardiacSim ── */
function play(c, settingsPatch, steps = 4) {
  let s = card.initialCardiacState(c);
  s = { ...s, settings: { ...s.settings, ...settingsPatch, infusions: { ...s.settings.infusions, ...(settingsPatch.infusions || {}) } } };
  for (let i = 0; i < steps; i++) {
    // re-apply one-step actions each step like a learner would
    s = { ...s, settings: { ...s.settings, fluidBolus: !!settingsPatch.fluidBolus, sedated: !!settingsPatch.sedated, handVentilating: !!settingsPatch.handVentilating } };
    s = card.advanceCardiac(c, s);
  }
  return s;
}
test("cardiac correct treatment passes without MAP overshoot; PHT pH scored", () => {
  const byId = Object.fromEntries(card.CARDIAC_CASES.map((c) => [c.id, c]));
  const plays = {
    lcos: play(byId.lcos, { infusions: { milrinone: 0.375, epinephrine: 0.05 }, fluidBolus: true }),
    jet: play(byId.jet, { cooled: true, amiodarone: true, electrolytesCorrected: true, infusions: { epinephrine: 0.05 } }),
    pht: play(byId.pht, { fio2: 1, handVentilating: true, sedated: true, surgeonCalled: true }),
    chb: play(byId.chb, { pacing: { mode: "DDD", rate: 110, outputMa: 8 } }),
    tamponade: play(byId.tamponade, { surgeonCalled: true, fluidBolus: true }),
  };
  for (const [id, s] of Object.entries(plays)) {
    const r = card.computeCardiac(byId[id], s);
    const sc = card.scoreCardiac(byId[id], s);
    console.log(`  cardiac ${id}: score=${sc.score} MAP=${r.map} lactate=${r.lactate} pH=${r.ph} SpO2=${r.spo2}`);
    assert.ok(r.map <= byId[id].mapHigh, `${id} MAP overshoot ${r.map}`);
    assert.ok(sc.passed, `${id} should pass: ${sc.feedback.join(" | ")}`);
  }
  const phtR = card.computeCardiac(byId.pht, plays.pht);
  assert.ok(phtR.ph >= 7.35 && phtR.ph <= 7.5, `PHT pH ${phtR.ph}`);
});
test("cardiac overshoot warned + unscored; pre-existing dopamine earns no points", () => {
  const c = card.CARDIAC_CASES.find((x) => x.id === "lcos");
  let s = card.initialCardiacState(c);
  s = { ...s, map: 92, lactate: 1.2, uop: 1.5 };
  const r = card.computeCardiac(c, s);
  assert.ok(r.warnings.some((w) => w.includes("overshoot hypertension")));
  const sc = card.scoreCardiac(c, s);
  assert.ok(sc.feedback.some((f) => f.includes("overshoot hypertension")));
  assert.ok(sc.feedback.some((f) => f.includes("already running")), sc.feedback.join("|"));
  assert.ok(sc.score < 70, `score ${sc.score}`);
});
test("ART trace scaled to MAP; pleth amplitude scaled", () => {
  assert.deepEqual(card.artPressures(34), { systolic: 49, diastolic: 27 });
  const hi = card.artPressures(70);
  assert.ok(hi.systolic > 90 && hi.diastolic > 50);
  assert.ok(card.plethAmplitude(82, 40) < card.plethAmplitude(99, 60));
  const mon = src("components/study/SimMonitor.tsx");
  assert.ok(mon.includes("artCycle(map"));
  assert.ok(mon.includes('throw new Error(`rhythmStrip: unknown rhythm id'));
  assert.ok(src("components/study/CardiacSim.tsx").includes("artCycle(r.map)"));
  assert.ok(src("components/study/CardiacSim.tsx").includes("curve-derived from SpO₂, not measured"));
});
test("INF_RANGES single-sourced from infusions data", () => {
  const lib = src("lib/cardiacSim.ts");
  assert.ok(lib.includes('from "../constants/infusions"'));
  for (const [id, r] of Object.entries(card.INF_RANGES)) {
    assert.ok(r.min < r.max && r.typical >= r.min && r.typical <= r.max, id);
  }
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
