/**
 * Loop35-B study/emergency fresh verify.
 * Minor found+fixed: Tools tab + tool page hardcoded
 * "18 operations" for Lesion Post-Op Pathways while
 * LESIONS has 19 entries (Norwood included; the 18 is the
 * STUDY cardiac-lesion topic count, a different set).
 * Both labels now derive from LESIONS.length. Also fixed
 * 'UNSYNCHRONISED' typo in torsades pathway text.
 * All other counts/emergency/sims/branding/version
 * re-verified from data below — no churn.
 * Run: TMPDIR=~/workspace/.tmp-fix35-b node tests/loop35b-study.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop35b-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/studyTopics.ts", "constants/pearls.ts",
  "constants/lesionPathways.ts", "constants/whatsNew.ts",
  "lib/ventSim.ts", "lib/cardiacSim.ts", "lib/phoenix.ts",
  "lib/drainTracker.ts", "lib/tracerChecklists.ts", "lib/appInfo.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const S = require(join(outDir, "constants/studyTopics.js"));
const P = require(join(outDir, "constants/pearls.js"));
const L = require(join(outDir, "constants/lesionPathways.js"));
const W = require(join(outDir, "constants/whatsNew.js"));
const V = require(join(outDir, "lib/ventSim.js"));
const C = require(join(outDir, "lib/cardiacSim.js"));
const PH = require(join(outDir, "lib/phoenix.js"));
const D = require(join(outDir, "lib/drainTracker.js"));
const T = require(join(outDir, "lib/tracerChecklists.js"));
const AI = require(join(outDir, "lib/appInfo.js"));
const src = (p) => readFileSync(join(appDir, p), "utf8");
const results = [];
const test = (name, fn) => {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
};
const uniq = (a) => new Set(a).size === a.length;

test("counts recount: topics44 illustrated29 pearls30 pathways19 study-lesions18", () => {
  assert.equal(S.STUDY_TOPICS.length, 18);
  assert.equal(S.JCI_TOPICS.length, 9); // IPSG 01-05 + falls/mmu/pci/aop
  assert.equal(S.JCI_CHAPTER_TOPICS.length, 8);
  assert.equal(S.CLINICAL_TOPICS.length, 9);
  assert.equal(S.TOTAL_STUDY_TOPICS, 44);
  assert.equal(S.ILLUSTRATED_STUDY_TOPICS, 29);
  assert.equal(S.STUDY_TOPICS.filter((t) => t.diagram).length, 18);
  assert.equal(S.ALL_JCI_TOPICS.filter((t) => t.diagram).length, 3);
  assert.equal(S.CLINICAL_TOPICS.filter((t) => t.diagram).length, 8);
  assert.equal(P.PEARLS.length, 30);
  assert.ok(uniq(P.PEARLS.map((p) => p.prompt)));
  assert.equal(L.LESIONS.length, 19);
  assert.ok(uniq(L.LESIONS.map((x) => x.key)));
  assert.ok(L.LESIONS.some((x) => x.key === "norwood"));
  assert.equal(T.TRACER_AREAS.length, 8);
  assert.equal(T.TRACER_TOTAL_ITEMS, 43);
  assert.equal(T.TRACER_AREAS.reduce((a, x) => a + x.items.length, 0), 43);
});

test("flashcards109: deck composition + ids unique, StudyHub=Home scheme", () => {
  const re = /^(Centre-specific practice:|Fluid rates quoted per kg are starting rates)/;
  const ids = [];
  for (const t of S.STUDY_TOPICS) {
    ids.push(`lesion:${t.id}:spo2`);
    // StudyHub keeps key card only if a clinical keyPoint exists;
    // Home keeps it if any keyPoint exists — must agree today.
    assert.equal(t.keyPoints.some((k) => !re.test(k)), t.keyPoints.length > 0, t.id);
    ids.push(`lesion:${t.id}:key`);
  }
  for (const t of S.JCI_TOPICS) t.flashcards.forEach((_, i) => ids.push(`jci:${t.id}:${i}`));
  for (const t of S.JCI_CHAPTER_TOPICS) t.flashcards.forEach((_, i) => ids.push(`chapter:${t.id}:${i}`));
  for (const t of S.CLINICAL_TOPICS) if (t.keyPoints.length) ids.push(`clinical:${t.id}:key`);
  P.PEARLS.forEach((_, i) => ids.push(`pearl:${i}`));
  assert.equal(ids.length, 109); // 36 + 18 + 16 + 9 + 30
  assert.ok(uniq(ids));
});

test("rhythms16 antidotes35 IPSG5 from source census", () => {
  const rhythm = src("components/study/RhythmLibrary.tsx");
  const ids = [...rhythm.matchAll(/^\s+id: "([a-z0-9-]+)",/gm)].map((m) => m[1]);
  assert.equal(ids.length, 16, ids.join(","));
  assert.ok(uniq(ids) && ids.includes("torsades") && ids.includes("chb"));
  const tox = src("app/(tabs)/toxicology.tsx");
  const block = tox.slice(tox.indexOf("ANTIDOTE_OPTIONS"), tox.indexOf("// ─── Main screen"));
  const keys = [...block.matchAll(/\{ key: "([a-z0-9-]+)"/g)].map((m) => m[1]);
  assert.equal(keys.length, 35, keys.join(","));
  assert.ok(uniq(keys));
  assert.ok(tox.includes("{ANTIDOTE_OPTIONS.length} antidotes"));
  const ipsg = S.JCI_TOPICS.filter((t) => /^ipsg-0[1-5]$/.test(t.id));
  assert.equal(ipsg.length, 5);
  const hub = src("components/safety/PatientSafetyHub.tsx");
  for (const n of ["01", "02", "03", "04", "05"])
    assert.ok(hub.includes(`IPSG.${n}`), n);
  assert.ok(!/IPSG\.06/.test(hub + src("app/(tabs)/tools.tsx")));
  assert.ok(hub.includes("AOP.02.00"));
});

test("label fix: no hardcoded 18 operations; derived everywhere", () => {
  for (const f of ["app/(tabs)/tools.tsx", "app/tool/[id].tsx",
                   "app/(tabs)/index.tsx", "components/cardiac/PcicuHub.tsx"]) {
    const s = src(f);
    assert.ok(!s.includes("18 operations"), f);
    assert.ok(s.includes("LESIONS.length"), f);
  }
  // whatsNew v14 frozen literal: 18 = study cardiac lesions, truthful.
  assert.ok(src("constants/whatsNew.ts").includes("18 cardiac lesions"));
});

test("emergency criticals: torsades 2J/kg first, amiodarone caps, SE steps", () => {
  const em = src("app/(tabs)/emergency.tsx");
  assert.match(em, /unsync1st = Math\.min\(roundSmallDose\(2 \* weightKg\), 200\)/);
  assert.ok(em.includes("UNSYCHRONISED shock ${defib.unsync1st} J (2 J/kg"));
  assert.ok(!/TORSADES[^\n]*4 J\/kg\$\{capNoteFor\(4\)\}\) FIRST/.test(em));
  assert.match(em, /Magnesium sulfate \$\{mgLo\}–\$\{mgHi\} mg \(25–50 mg\/kg, max 2 g\)/);
  assert.match(em, /FIRST dose max 300 mg, SUBSEQUENT doses max 150 mg/);
  assert.match(em, /Math\.min\(Math\.round\(5 \* w\), 150\)/);
  const sheet = src("app/emergency-sheet.tsx");
  assert.match(sheet, /unsync1st: Math\.min\(roundSmallDose\(2 \* weightKg\), 200\)/);
  const calcs = src("app/(tabs)/calcs.tsx");
  for (const s of ["0–5 min", "5–15 min", "Maximum TWO benzodiazepine doses",
                   "Fosphenytoin PREFERRED 20 mg PE/kg", "Levetiracetam 60 mg/kg",
                   "Lorazepam 0.1 mg/kg IV"])
    assert.ok(calcs.includes(s), s);
});

test("Phoenix: sepsis>=2+infection, shock CV>=1, MAP bands, SF gate", () => {
  const base = { ageMonths: 24, suspectedInfection: true, support: "imv",
    pfRatio: 90, spo2: 85, vasoactiveCount: 0, lactate: 1, map: 60,
    platelets: 200, inr: 1, dDimer: 1, fibrinogen: 200, gcs: 15,
    fixedBilateralPupils: false };
  let r = PH.scorePhoenix(base);
  assert.equal(r.respiratory, 3); assert.equal(r.sepsis, true);
  assert.equal(r.septicShock, false); assert.equal(r.complete, true);
  r = PH.scorePhoenix({ ...base, vasoactiveCount: 1 });
  assert.equal(r.cardiovascular, 1); assert.equal(r.septicShock, true);
  r = PH.scorePhoenix({ ...base, suspectedInfection: false });
  assert.equal(r.sepsis, false);
  assert.equal(PH.phoenixMapPoints(6, 24), 2);
  assert.equal(PH.phoenixMapPoints(6, 25), 1);
  assert.equal(PH.phoenixMapPoints(6, 39), 0);
  r = PH.scorePhoenix({ ...base, pfRatio: undefined, sfRatio: 150, spo2: 98 });
  assert.ok(r.unmeasured.some((u) => u.includes("oxygenation")));
  assert.equal(PH.scorePhoenix({ ...base, ageMonths: 216 }).applicable, false);
});

test("drain: >=10 mL/kg rolling 60min all drains summed alerts", () => {
  const now = 1_700_000_000_000;
  const e = (ml, minAgo) => ({ volumeMl: ml, atMs: now - minAgo * 60000 });
  // 10 kg child: 60+40 mL in hour = 10 mL/kg exactly
  let w = D.drainWindowSums([e(60, 50), e(40, 5)], now, 10);
  assert.ok(w.worst60MlPerKg >= 10 && w.level === "red", JSON.stringify(w));
  w = D.drainWindowSums([e(60, 50), e(30, 5)], now, 10);
  assert.ok(w.worst60MlPerKg < 10);
  assert.ok(src("components/cardiac/DrainTracker.tsx").includes("10 mL/kg/hour"));
});

test("VentSim: all 5 cases solvable incl RDS gentle; C3 params present", () => {
  const solve = (c, settings) => {
    let s = V.initialVentState(c);
    s = { ...s, settings: { ...c.initial, apneaSec: 20, ...settings } };
    for (let i = 0; i < 8; i++) s = V.advanceVent(c, s);
    return V.scoreVent(c, s);
  };
  const byId = Object.fromEntries(V.VENT_CASES.map((c) => [c.id, c]));
  assert.equal(V.VENT_CASES.length, 5);
  assert.ok(solve(byId.rds, { mode: "volume", fio2: 0.5, peep: 7, vtMlKg: 5.5, rate: 55 }).passed);
  assert.ok(solve(byId.bronchiolitis, { mode: "volume", fio2: 0.5, peep: 6, vtMlKg: 7.5, rate: 30, tiSec: 0.5 }).passed);
  assert.ok(solve(byId.ards, { mode: "volume", fio2: 0.55, peep: 10, vtMlKg: 6, rate: 30 }).passed);
  assert.ok(solve(byId.pneumonia, { mode: "volume", fio2: 0.5, peep: 8, vtMlKg: 6.5, rate: 30 }).passed);
  assert.ok(solve(byId["postop-cardiac"], { mode: "volume", fio2: 0.45, peep: 11, vtMlKg: 6, rate: 35 }).passed);
  const ui = src("components/study/VentSim.tsx");
  for (const s of ["Pinsp (above PEEP)", "(S)CMV", "SIMV", "PCV+", "P ramp",
                   "ETS", "P limit", "Apnea time", "Hamilton C3",
                   "Pressure support (PS)"])
    assert.ok(ui.includes(s), s);
  // Pinsp above PEEP: PIP = Pinsp + PEEP in pressure mode
  const c = byId.rds;
  let st = V.initialVentState(c);
  const r = V.computeVent(c, st);
  assert.equal(Math.round(r.pip), c.initial.pinsp + c.initial.peep);
});

test("CardiacSim: 5 cases, ABG per case HH-consistent + SpO2-consistent", () => {
  assert.equal(C.CARDIAC_CASES.length, 5);
  const gases = new Set();
  for (const c of C.CARDIAC_CASES) {
    const r = C.computeCardiac(c, C.initialCardiacState(c));
    const hh = 6.1 + Math.log10(r.hco3 / (0.03 * r.paco2));
    assert.ok(Math.abs(r.ph - hh) <= 0.01, `${c.id} pH ${r.ph} vs ${hh}`);
    assert.equal(r.pao2, C.pao2FromSpo2(r.spo2), c.id);
    gases.add(`${r.ph}/${r.paco2}/${r.hco3}`);
  }
  assert.equal(gases.size, 5, "each case its own gas");
});

test("branding: only M. Kashan, RN; no hospital/title; HL24e no 2027", () => {
  const walk = (d) => readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
  const files = ["app", "components", "constants", "lib"]
    .flatMap((d) => walk(join(appDir, d)))
    .filter((p) => /\.(ts|tsx)$/.test(p));
  assert.ok(files.length > 100);
  for (const p of files) {
    const s = readFileSync(p, "utf8");
    assert.ok(!/Indus Hospital|Cardiac Specialist/.test(s), p);
    assert.ok(!/Harriet Lane[^\n"']*2027/.test(s), p);
  }
  assert.ok(src("components/ProfessionalFooter.tsx").includes("M. Kashan, RN"));
});

test("version truthful: whatsNew v16 = sw peadscal-v16; app 1.4/vc9", () => {
  assert.equal(W.CURRENT_WHATS_NEW.version, "v16");
  assert.ok(src("public/sw.js").includes('CACHE_NAME = "peadscal-v16"'));
  assert.equal(AI.APP_VERSION, "1.4");
  const appJson = JSON.parse(src("app.json"));
  assert.equal(appJson.expo.version, "1.4.0");
  assert.equal(appJson.expo.android.versionCode, 9);
  const av = JSON.parse(src("public/app-version.json"));
  assert.equal(av.versionCode, 9); assert.equal(av.versionName, "1.4");
  assert.equal(JSON.parse(src("package.json")).version, "1.4.0");
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
if (failed) process.exit(1);
