/**
 * Audit Domain D (Labs + Lab Scan) regression tests — pure logic, no network.
 * Run: node tests/audit-labs.test.mjs
 * Covers F-01 SI-unit scan conversion, F-02 neonatal bilirubin, F-03/04/05
 * gas engine (venous, mixed, Henderson–Hasselbalch), F-06/07 delta ratio +
 * albumin-corrected anion gap, F-08 platelet direction, F-09 action cards
 * by analyte, F-10 category tier, F-11/25-30 HL range spot checks,
 * F-17 strict parsing, F-18 custom-range safety net, duplicate-ID keys,
 * unverified labelling, and the lab-scan server sanitiser (mocked fetch).
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-labs-"));

execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/labRanges.ts", "constants/labUnits.ts",
  "lib/labInterpret.ts", "lib/labParse.ts", "lib/labActions.ts", "lib/labRelated.ts",
  "lib/labVoice.ts", "lib/labCalc.ts", "lib/labScanCore.ts",
  "lib/labStore.ts", "lib/labQueue.ts", "lib/labShare.ts", "lib/labPrint.ts",
  "lib/labSpeech.ts", "lib/labMutex.ts", "lib/labReminders.ts", "lib/backup.ts", "lib/draftGuard.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });

// Runtime stubs so compiled RN-adjacent pure modules load in Node.
mkdirSync(join(outDir, "node_modules", "react-native"), { recursive: true });
writeFileSync(join(outDir, "node_modules", "react-native", "index.js"),
  "module.exports = { Platform: { OS: 'web' }, Linking: { openURL: async () => {} } };");
mkdirSync(join(outDir, "node_modules", "@react-native-async-storage", "async-storage"), { recursive: true });
writeFileSync(join(outDir, "node_modules", "@react-native-async-storage", "async-storage", "index.js"), `
  const delay = () => new Promise((r) => setTimeout(r, globalThis.__labDelay || 0));
  module.exports = { __esModule: true, default: {
    getItem: async (k) => { await delay(); if (globalThis.__labFail && globalThis.__labFail.get) throw new Error("storage get failed");
      const s = globalThis.__labStore || {}; return k in s ? s[k] : null; },
    setItem: async (k, v) => { await delay(); if (globalThis.__labFail && globalThis.__labFail.set) throw new Error("storage set failed");
      (globalThis.__labStore = globalThis.__labStore || {})[k] = v; },
    removeItem: async (k) => { await delay(); if (globalThis.__labFail && globalThis.__labFail.set) throw new Error("storage remove failed");
      if (globalThis.__labStore) delete globalThis.__labStore[k]; },
  } };`);
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const { LAB_PANELS, getRange, analyteKey, formatLabRange, isSexSpecific, isSubAgeComposite } = R("constants/labRanges.js");
const { convertScannedValue, scanAltUnits, classifyUreaPrintedName, resolveUreaPrintedUnit, conflictPickValue, hasUnitRisk, roundBoundOutward } = R("constants/labUnits.js");
const { flagValue, flagCensoredValue, interpretGas, panelNotes, qualitativeAlert, qualitativeAttention } = R("lib/labInterpret.js");
const { parseSpokenNumber, startVoiceEntry } = R("lib/labVoice.js");
const { computeDeltas, trendSeries, combinedAnionGap, anionGapVerdict } = R("lib/labCalc.js");
const { applyScanCore, QueuedSendGate, ScanGate, mergeTypedIntoPrefill, ConfirmRecorder, redactRectValid, burnedRectPixels, mergeScanMarks, preservedUnitSel, pushStashEntry, MAX_STASH_ENTRIES, scanContextsMatch, scanLandingDecision, droppedReadingsNote, conflictChipValues, conflictChips, emptyExtractionDetail, loadFailedCaveat, stashEntryKey } = R("lib/labScanCore.js");
const { getCustomRange, sanitizeHistoryEntry, saveHistoryEntryChecked, loadHistoryResult, replaceHistory, deleteHistoryEntry, loadCustomRangesResult, saveCustomRanges, loadPanelNotesResult, savePanelNotes, sanitizeCustomRanges, sanitizePanelNotes, purgeDroppedHistory, purgeDroppedCustomRanges, purgeDroppedPanelNotes, replaceHistoryAndRun } = R("lib/labStore.js");
const { sanitizeQueuedScan, enqueueScanChecked, loadQueueResult, removeQueuedScan, restoreQueuedScan, purgeDroppedQueue } = R("lib/labQueue.js");
const { buildHandoverSummary, shareSummaryText, openWhatsAppShare } = R("lib/labShare.js");
const { buildLabSheetHtml } = R("lib/labPrint.js");
const { buildSpokenSummary } = R("lib/labSpeech.js");
const { parseLabInput, parseExactLabInput, parseRangeBound, cycleUnitValue, extremeValueWarning, isAmbiguousDotThousands, albuminCorrectionState, mergeCustomCandidate, plausibilityError, validateCustomRange, effectiveRange, PLAUSIBILITY } = R("lib/labParse.js");
const { criticalActions } = R("lib/labActions.js");
const { addReminderChecked, loadRemindersResult, armAllReminders, armedReminderIds, disarmReminder, sanitizeReminder, armReminder, removeReminder, purgeDroppedReminders } = R("lib/labReminders.js");
const { scanFailureOutcome } = R("lib/labScanCore.js");
const { backupExportProblem, parseBackup, buildBackup, serializeBackup, BackupStageGate, backupSnapshotProblem, mergeRestoreAdditions, backupDataFingerprint } = R("lib/backup.js");
const { relatedLinks } = R("lib/labRelated.js");
const { completionDraftIsCurrent } = R("lib/draftGuard.js");
const fs = require("node:fs");
const readSrc = (rel) => fs.readFileSync(join(here, "..", rel), "utf8");

const results = [];
function test(name, fn) {
  try { fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}
async function atest(name, fn) {
  try { await fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
}
const panel = (id) => LAB_PANELS.find((p) => p.id === id);
const analyte = (pid, aid) => panel(pid).analytes.find((a) => a.id === aid);
const flag = (pid, aid, band, v) => flagValue(analyte(pid, aid), band, v);
const approx = (a, b, tol = 0.6) => Math.abs(a - b) <= tol;

/* F-01 SI-unit scan conversion */
test("F-01 glucose 5.5 mmol/L converts to ~99 mg/dL, not 5.5 mg/dL", () => {
  const r = convertScannedValue("glucose", "mg/dL", 5.5, "mmol/L");
  assert.equal(r.status, "converted");
  assert.ok(approx(r.primaryValue, 99.1, 1), String(r.primaryValue));
});
test("F-01 creatinine 80 µmol/L converts to ~0.9 mg/dL", () => {
  const r = convertScannedValue("creat", "mg/dL", 80, "µmol/L");
  assert.ok(approx(r.primaryValue, 0.905, 0.02), String(r.primaryValue));
});
test("F-01 Hb 120 g/L converts to 12 g/dL; bilirubin 250 µmol/L to ~14.6 mg/dL", () => {
  assert.ok(approx(convertScannedValue("hb", "g/dL", 120, "g/L").primaryValue, 12, 0.01));
  assert.ok(approx(convertScannedValue("bili-t", "mg/dL", 250, "umol/L").primaryValue, 14.6, 0.2));
});
test("F-01 calcium 2.4 mmol/L and albumin 35 g/L convert explicitly", () => {
  assert.ok(approx(convertScannedValue("ca", "mg/dL", 2.4, "mmol/L").primaryValue, 9.6, 0.1));
  assert.ok(approx(convertScannedValue("albumin", "g/dL", 35, "g/L").primaryValue, 3.5, 0.01));
});
test("F-01 unknown printed unit refuses the value; missing unit is uncertain", () => {
  const u = convertScannedValue("glucose", "mg/dL", 5.5, "furlongs");
  assert.equal(u.primaryValue, null);
  assert.equal(u.status, "unknown-unit");
  const m = convertScannedValue("glucose", "mg/dL", 99, null);
  assert.equal(m.status, "uncertain");
  const ok = convertScannedValue("glucose", "mg/dL", 99, "mg/dL");
  assert.equal(ok.status, "primary");
  const kpa = convertScannedValue("pco2", "mmHg", 5.3, "kPa");
  assert.ok(approx(kpa.primaryValue, 39.8, 0.5), String(kpa.primaryValue));
});

/* F-02 neonatal bilirubin */
test("F-02 neonatal bilirubin 30 flags CRITICAL HIGH + action card; 21 category", () => {
  assert.equal(flag("lft", "bili-t", "neonate", 30), "critical-high");
  assert.equal(flag("lft", "bili-t", "neonate", 21), "category-high");
  const cards = criticalActions("lft", { "bili-t": "critical-high" }, [], { "bili-t": 30 });
  assert.ok(cards.some((c) => c.id === "neonatal-hyperbilirubinaemia"));
});

/* F-03/04/05 gas engine */
test("F-03 normal VBG 7.33/48/25 is not called respiratory acidosis", () => {
  const notes = interpretGas({ ph: 7.33, pco2: 48, hco3: 25 }, "venous").join(" ");
  assert.ok(!/respiratory acidosis/i.test(notes), notes);
  assert.ok(/venous/i.test(notes));
});
test("F-04 mixed disorder pH 7.50 pCO2 20 HCO3 15 names metabolic acidosis", () => {
  const notes = interpretGas({ ph: 7.5, pco2: 20, hco3: 15 }, "arterial").join(" ");
  assert.ok(/metabolic acidosis/i.test(notes), notes);
});
test("F-05 impossible gas 7.40/80/24 is rejected, not interpreted", () => {
  const notes = interpretGas({ ph: 7.4, pco2: 80, hco3: 24 }, "arterial").join(" ");
  assert.ok(/INCONSISTENT GAS/.test(notes), notes);
  assert.ok(!/Primary|additional metabolic/i.test(notes), notes);
});
test("F-04 both primaries same direction = mixed (7.10/60/18)", () => {
  const notes = interpretGas({ ph: 7.1, pco2: 60, hco3: 18 }, "arterial").join(" ");
  assert.ok(/MIXED DISORDER/.test(notes), notes);
});

/* F-06/07 anion gap + delta */
test("F-07 AG 15 with albumin 2.0 corrects to 20 and flags AGMA", () => {
  // Na 140 Cl 110 HCO3 15 => AG 15; corrected = 15 + 2.5*2 = 20
  const notes = interpretGas({ ph: 7.3, pco2: 31, hco3: 15, na: 140, cl: 110, albumin: 2.0 }, "arterial").join(" ");
  assert.ok(/Albumin-corrected AG/.test(notes), notes);
  assert.ok(/Raised anion gap|primary high-anion-gap/i.test(notes), notes);
  assert.ok(!/Normal anion gap/.test(notes), notes);
});
test("F-06 delta ratio 0.5 = combined high+normal AG, not pure", () => {
  // AG 18 (140-110-12), HCO3 12 => DR = 6/12 = 0.5
  const notes = interpretGas({ ph: 7.25, pco2: 28, hco3: 12, na: 140, cl: 110 }, "arterial").join(" ");
  assert.ok(/combined high-AG and normal-AG/i.test(notes), notes);
  assert.ok(/Delta gap/.test(notes), notes);
});

/* F-08 platelet direction */
test("F-08 platelets 1200 critical-high with thrombocytosis card, not bleeding", () => {
  assert.equal(flag("cbc", "plt", "child", 1200), "critical-high");
  const cards = criticalActions("cbc", { plt: "critical-high" }, [], { plt: 1200 });
  const card = cards.find((c) => c.id === "thrombocytosis-critical");
  assert.ok(card && /clotting/i.test(card.title + card.steps.join(" ")));
});

/* F-09 action cards by analyte, moderate tiers, age criticals */
test("F-09 ABG Na 115 gets hyponatraemia card (not panel-gated)", () => {
  const cards = criticalActions("abg", { na: "critical-low" }, [], { na: 115 });
  assert.ok(cards.some((c) => c.id === "hyponatraemia"));
});
test("F-09 K 6.2 (below crit 6.5) gets hyperkalaemia card; Na 123 moderate card", () => {
  assert.ok(criticalActions("electrolytes", { k: "high" }, [], { k: 6.2 }).some((c) => c.id === "hyperkalaemia"));
  assert.ok(criticalActions("electrolytes", { na: "low" }, [], { na: 123 }).some((c) => c.id === "hyponatraemia-moderate"));
});
test("F-09 neonatal glucose 300 critical-high; neonatal Hb 8 critical-low; WBC 80 critical-high", () => {
  assert.equal(flag("electrolytes", "glucose", "neonate", 300), "critical-high");
  assert.equal(flag("cbc", "hb", "neonate", 8), "critical-low");
  assert.equal(flag("cbc", "wbc", "child", 80), "critical-high");
  assert.ok(criticalActions("cbc", { hb: "critical-low" }, [], { hb: 8 }).some((c) => c.id === "severe-anaemia"));
  assert.ok(criticalActions("abg", { lactate: "critical-high" }, [], { lactate: 5 }).some((c) => c.id === "hyperlactataemia"));
});

/* F-10 category tier */
test("F-10 HbA1c 6.5 / cholesterol 210 / BDG 90 are HIGH CATEGORY not CRITICAL", () => {
  assert.equal(flag("endocrine", "hba1c", "child", 6.5), "category-high");
  assert.equal(flag("extended-lipid", "chol", "child", 210), "category-high");
  assert.equal(flag("microbiology", "bdg", "child", 90), "category-high");
  assert.equal(flag("electrolytes", "glucose", "child", 300), "category-high");
});

/* F-11/F-25-30 HL range spot checks */
test("F-11 ALT 38 child High (HL ULN 25); creatinine 0.7 child High (HL 0.61)", () => {
  assert.equal(flag("lft", "alt", "child", 38), "high");
  assert.equal(flag("rft", "creat", "child", 0.7), "high");
});
test("F-25 Mg 2.6 child Normal, 1.8 Low; PO4 7.5 infant Normal; K 5.0 child High", () => {
  assert.equal(flag("electrolytes", "mg", "child", 2.6), "normal");
  assert.equal(flag("electrolytes", "mg", "child", 1.8), "low");
  assert.equal(flag("electrolytes", "po4", "infant", 7.5), "normal");
  assert.equal(flag("electrolytes", "k", "child", 5.0), "high");
});
test("F-27 neonatal TIBC 150 Normal; ESR 15 child Normal; ferritin 300 infant Normal", () => {
  assert.equal(flag("anemia", "tibc", "neonate", 150), "normal");
  assert.equal(flag("anemia", "esr", "child", 15), "normal");
  assert.equal(flag("anemia", "ferritin", "infant", 300), "normal");
});
test("F-29 lipase 55 child High (HL 39); CSF protein 40 child High; ammonia 110 neonate High", () => {
  assert.equal(flag("metabolic-crisis", "lipase", "child", 55), "high");
  assert.equal(flag("csf", "csf-protein", "child", 40), "high");
  assert.equal(flag("metabolic-crisis", "ammonia", "neonate", 110), "high");
});
test("F-16 APTT 44 child Normal (HL up to 43.8~), PT 14.5 infant Normal; INR 0.85 adult Normal", () => {
  assert.equal(flag("coag", "aptt", "child", 43), "normal");
  assert.equal(flag("coag", "pt", "infant", 14.5), "normal");
  assert.equal(flag("coag", "inr", "adult", 0.85), "normal");
});
test("F-12 TG 85 child High (HL 0-9y desirable <75); HDL 42 child Borderline, 38 Low", () => {
  assert.equal(flag("extended-lipid", "tg", "child", 85), "high");
  assert.equal(flag("extended-lipid", "hdl", "child", 42), "borderline");
  assert.equal(flag("extended-lipid", "hdl", "child", 38), "low");
});
test("F-13/F-30 vancomycin 18 High, note has no 15-20 target; amik trough 7 Normal; genta trough 1.5 Normal", () => {
  assert.equal(flag("tdm-tox", "vanco-trough", "child", 18), "high");
  const note = analyte("tdm-tox", "vanco-trough").note;
  assert.ok(/Do NOT target 15–20/.test(note) && /AUC/.test(note), note);
  assert.equal(flag("tdm-tox", "amik-trough", "child", 7), "normal");
  assert.equal(flag("tdm-tox", "genta-trough", "child", 1.5), "normal");
});
test("F-14 D-dimer 1.3 neonate Normal, 0.45 adult High; F-15 vitD 70 category, lactate 2.8 infant Normal", () => {
  assert.equal(flag("dic", "ddimer", "neonate", 1.3), "normal");
  assert.equal(flag("dic", "ddimer", "adult", 0.45), "high");
  assert.equal(flag("endocrine", "vitd", "child", 70), "category-high");
  assert.equal(flag("abg", "lactate", "infant", 2.8), "normal");
});
test("F-21 glucose 54 not critical (ADA <54), 53 critical-low", () => {
  assert.notEqual(flag("electrolytes", "glucose", "child", 54), "critical-low");
  assert.equal(flag("electrolytes", "glucose", "child", 53), "critical-low");
});

/* F-17 strict parsing */
test("F-17 parse: 1,000→1000, 5,9→5.9, <0.5 censored, garbage/negative rejected", () => {
  assert.equal(parseLabInput("1,000").value, 1000);
  assert.equal(parseLabInput("13,200").value, 13200);
  assert.equal(parseLabInput("5,9").value, 5.9);
  const c = parseLabInput("<0.5");
  assert.equal(c.value, 0.5); assert.equal(c.censored, "<");
  assert.equal(parseLabInput(">1000").censored, ">");
  assert.equal(parseLabInput("5.9abc"), null);
  assert.equal(parseLabInput("-5"), null);
  assert.equal(parseLabInput("-5", { allowNegative: true }).value, -5);
  assert.equal(parseLabInput("1e3"), null);
  assert.ok(plausibilityError("ph", 74));
  assert.ok(plausibilityError("k", 65));
  assert.equal(plausibilityError("k", 6.5), null);
});

/* F-18 custom ranges */
test("F-18 custom range cannot delete/loosen critical flagging", () => {
  const published = { low: 3.8, high: 4.9, critLow: 2.5, critHigh: 6.5 };
  const eff = effectiveRange({ low: 3.5, high: 5.5 }, published);
  assert.equal(eff.critLow, 2.5);
  assert.equal(eff.critHigh, 6.5);
  const eff2 = effectiveRange({ low: 3.5, high: 5.5, critLow: 2.0, critHigh: 7.5 }, published);
  assert.equal(eff2.critLow, 2.5);
  assert.equal(eff2.critHigh, 6.5);
  const errs = validateCustomRange({ low: 5, high: 4, critLow: 6 }, published);
  assert.ok(errs.length >= 2, errs.join(";"));
});

/* duplicates + unverified + structure */
test("duplicate IDs are panel-scoped keys; counts recount", () => {
  assert.equal(analyteKey("abg", "na"), "abg:na");
  const entries = LAB_PANELS.flatMap((p) => p.analytes.map((a) => analyteKey(p.id, a.id)));
  assert.equal(new Set(entries).size, entries.length, "panel:analyte keys unique");
  assert.equal(LAB_PANELS.length, 22);
});
test("unverified analytes are labelled; no range has crit inside reference", () => {
  let unverified = 0;
  for (const p of LAB_PANELS) for (const a of p.analytes) {
    if (a.unverified) unverified++;
    if (!a.ranges) continue;
    for (const r of Object.values(a.ranges)) {
      assert.ok(r.low < r.high || (a.id === "csf-rbc" && r.low === 0 && r.high === 0), `${p.id}:${a.id}`); // K3: J6 normal CSF has no RBCs (0-0)
      if (r.critLow !== undefined) assert.ok(r.critLow < r.low, `${p.id}:${a.id} critLow`);
      if (r.critHigh !== undefined) assert.ok(r.critHigh > r.high, `${p.id}:${a.id} critHigh`);
      if (r.catHigh !== undefined) assert.ok(r.catHigh > r.high, `${p.id}:${a.id} catHigh`);
    }
  }
  assert.equal(unverified, 10 /* K3 J6 */, `unverified=${unverified}`);
});

/* server sanitiser */
process.env.GEMINI_API_KEY = "test-key";
const { handler } = require("../netlify/functions/lab-scan.js");
// v1 2026-12-21: shipped default is OFF (410); engine tests below run
// with the env explicitly enabled so the maths stays covered.
delete process.env.AI_PHOTO_FEATURES_ENABLED;
await atest("lab-scan DISABLED default -> 410 FEATURE_DISABLED, no fetch", async () => {
  let calls = 0; global.fetch = async () => { calls++; throw new Error("must not fetch"); };
  const r = await handler({ httpMethod: "POST", headers: {}, body: JSON.stringify({ image: "data:image/jpeg;base64,AAAA", panel: "cbc", analytes: [] }) });
  assert.equal(r.statusCode, 410);
  assert.equal(JSON.parse(r.body).code, "FEATURE_DISABLED");
  assert.equal(calls, 0);
});
process.env.AI_PHOTO_FEATURES_ENABLED = "true";
function mockFetch(text) {
  global.fetch = async () => ({
    status: 200, ok: true,
    json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }),
  });
}
await atest("F-01/F-17 server returns printed units + censored, validates qualitative", async () => {
  mockFetch(JSON.stringify({
    detectedPanel: "electrolytes",
    values: {
      "electrolytes:glucose": 5.5,
      "electrolytes:k": "<0.5",
      "serology:hbsag": "Banana",
      "electrolytes:na": "140abc",
    },
    units: { "electrolytes:glucose": "mmol/L", "electrolytes:k": "mmol/L" },
    uncertain: [],
  }));
  const r = await handler({
    httpMethod: "POST",
    body: JSON.stringify({
      image: "data:image/jpeg;base64,AAAA",
      panel: "electrolytes",
      analytes: [
        { key: "electrolytes:glucose", name: "Glucose", unit: "mg/dL", kind: "numeric" },
        { key: "electrolytes:k", name: "Potassium", unit: "mmol/L", kind: "numeric" },
        { key: "electrolytes:na", name: "Sodium", unit: "mmol/L", kind: "numeric" },
        { key: "serology:hbsag", name: "HBsAg", unit: "", kind: "qualitative", options: ["Non-reactive", "Reactive"] },
      ],
    }),
  });
  assert.equal(r.statusCode, 200);
  const b = JSON.parse(r.body);
  assert.equal(b.values["electrolytes:glucose"], 5.5);
  assert.equal(b.units["electrolytes:glucose"], "mmol/L");
  assert.equal(b.values["electrolytes:k"], 0.5);
  assert.equal(b.censored["electrolytes:k"], "<");
  // m4: other panels' values are filtered out server-side
  assert.equal(b.values["serology:hbsag"], undefined);
  assert.equal(b.values["electrolytes:na"], null);
});


/* ── Re-audit 3 fix loop 2C regressions ─────────────────────────────────── */
test("H1 iCa 2.4 mEq/L converts to 1.2 mmol/L (divalent), not critical", () => {
  const r = convertScannedValue("ica", "mmol/L", 2.4, "mEq/L");
  assert.equal(r.status, "converted");
  assert.ok(approx(r.primaryValue, 1.2, 0.001), String(r.primaryValue));
  assert.equal(flag("metabolic-crisis", "ica", "child", r.primaryValue), "normal");
  // monovalent identity still holds; iCa mg/dL and Ca/Mg mEq/L convert
  assert.equal(convertScannedValue("na", "mmol/L", 140, "mEq/L").primaryValue, 140);
  assert.ok(approx(convertScannedValue("ica", "mmol/L", 4.8, "mg/dL").primaryValue, 1.198, 0.01));
  assert.ok(approx(convertScannedValue("ca", "mg/dL", 5, "mEq/L").primaryValue, 10.02, 0.05));
});
test("H2 BUN identity: mg/dL (as BUN) 14 -> urea ~30; plain urea mg/dL stays", () => {
  assert.ok(approx(convertScannedValue("urea", "mg/dL", 14, "mg/dL (as BUN)").primaryValue, 29.96, 0.1));
  assert.equal(convertScannedValue("urea", "mg/dL", 30, "mg/dL").primaryValue, 30);
  assert.ok(scanAltUnits("urea").includes("mg/dL (as BUN)"));
});
test("H3 missing unit on unit-risk analytes is NOT prefilled", () => {
  for (const [id, unit, v] of [
    ["glucose", "mg/dL", 5.5], ["ca", "mg/dL", 2.4], ["pco2", "mmHg", 5.3],
    ["trop-i", "ng/mL", 50], ["fibrinogen", "mg/dL", 3], ["vitd", "ng/mL", 75],
    ["uric-acid", "mg/dL", 300], ["chol", "mg/dL", 5.2], ["urea", "mg/dL", 5],
  ]) {
    const r = convertScannedValue(id, unit, v, null);
    assert.equal(r.primaryValue, null, `${id} prefilled ${r.primaryValue}`);
    assert.equal(r.status, "uncertain");
  }
  // no unit risk: still prefilled but amber-uncertain; unitless is primary
  assert.equal(convertScannedValue("k", "mmol/L", 4.5, null).primaryValue, 4.5);
  assert.equal(convertScannedValue("ph", "", 7.4, null).status, "primary");
});
test("M8 TSH mIU/mL is 1000x, µIU/mL identical", () => {
  assert.ok(approx(convertScannedValue("tsh", "mIU/L", 0.0025, "mIU/mL").primaryValue, 2.5, 0.001));
  assert.equal(convertScannedValue("tsh", "mIU/L", 2.5, "µIU/mL").primaryValue, 2.5);
});
test("M1 bilirubin note at normal neonatal value; infant 30 critical + card", () => {
  const notes = panelNotes("lft", { "bili-t": 15 }, { "bili-t": "normal" }, "neonate").join(" ");
  assert.ok(/hour/i.test(notes) && /does NOT clear/i.test(notes), notes);
  assert.equal(flag("lft", "bili-t", "infant", 30), "critical-high");
  assert.ok(criticalActions("lft", { "bili-t": "critical-high" }, [], { "bili-t": 30 }, { band: "infant" })
    .some((c) => c.id === "neonatal-hyperbilirubinaemia"));
});
test("M2 delta gap computed when HCO3 >= 24 (concurrent met alkalosis named)", () => {
  const notes = interpretGas({ ph: 7.4, pco2: 40, hco3: 24, na: 140, cl: 91 }, "arterial").join(" ");
  assert.ok(/Delta gap 13/.test(notes), notes);
  assert.ok(/metabolic alkalosis/i.test(notes), notes);
  const alk = interpretGas({ ph: 7.45, pco2: 48, hco3: 32, na: 140, cl: 90 }, "arterial").join(" ");
  assert.ok(/Delta gap/.test(alk), alk);
});
test("M3 normal-pH gas names one primary; absent pH names none", () => {
  const n = interpretGas({ ph: 7.35, pco2: 60, hco3: 32 }, "arterial").join(" ");
  assert.ok(!/Metabolic alkalosis \(HCO/.test(n), n);
  assert.ok(/Respiratory acidosis/.test(n), n);
  const a = interpretGas({ pco2: 60, hco3: 18 }, "arterial").join(" ");
  assert.ok(/pH not entered/.test(a), a);
  assert.ok(!/Normal pH/.test(a), a);
  assert.ok(!/^Metabolic acidosis \(/m.test(a), a);
});
test("M4 age-banded gas thresholds; venous pCO2 38 not resp alkalosis; VBG pO2 unflagged", () => {
  const neo = interpretGas({ ph: 7.35, pco2: 35, hco3: 18 }, "arterial", "neonate").join(" ");
  assert.ok(!/metabolic acidosis/i.test(neo), neo);
  const vbg = interpretGas({ ph: 7.38, pco2: 38, hco3: 22 }, "venous").join(" ");
  assert.ok(!/respiratory alkalosis/i.test(vbg), vbg);
  const vbgPanel = panel("vbg");
  assert.equal(vbgPanel.analytes.find((a) => a.id === "po2").ranges, null);
  assert.equal(flag("abg", "pco2", "neonate", 42), "high");
  assert.equal(flag("abg", "hco3", "neonate", 18), "normal");
});
test("M5 action cards for previously card-less criticals; neonatal glucose title", () => {
  const cases = [
    [{ ph: "critical-low" }, "ph-critical"], [{ pco2: "critical-high" }, "pco2-critical"],
    [{ spo2: "critical-low" }, "hypoxaemia-critical"], [{ po2: "critical-low" }, "hypoxaemia-critical"],
    [{ wbc: "critical-high" }, "wbc-critical"], [{ fibrinogen: "critical-low" }, "fibrinogen-critical-low"],
    [{ pct: "critical-high" }, "procalcitonin-critical"], [{ digoxin: "critical-high" }, "digoxin-toxic"],
    [{ phenytoin: "critical-high" }, "phenytoin-toxic"], [{ "vanco-trough": "critical-high" }, "antimicrobial-level-critical"],
    [{ "amik-trough": "critical-high" }, "antimicrobial-level-critical"], [{ scvo2: "critical-low" }, "scvo2-critical"],
    [{ albumin: "critical-low" }, "albumin-critical-low"], [{ tg: "critical-high" }, "triglycerides-critical"],
    [{ vitd: "critical-high" }, "vitamin-d-critical"],
  ];
  for (const [flags, id] of cases)
    assert.ok(criticalActions("x", flags, [], {}).some((c) => c.id === id), id);
  const neo = criticalActions("electrolytes", { glucose: "critical-high" }, [], { glucose: 160 }, { band: "neonate" });
  assert.ok(!/≥250/.test(neo[0].title), neo[0].title);
  const dka = criticalActions("electrolytes", { glucose: "category-high" }, [], { glucose: 300 });
  assert.ok(/≥250/.test(dka[0].title), dka[0].title);
  // generic fallback: no critical flag is card-less
  assert.ok(criticalActions("x", { creat: "critical-high" }, [], {}).length > 0);
});
test("M6 censored flagging uses the guarantee, not the bound", () => {
  const cf = (pid, aid, band, v, c) => flagCensoredValue(analyte(pid, aid), band, v, c);
  assert.equal(cf("inflammatory", "pct", "child", 2, "<"), "censored");
  assert.equal(cf("metabolic-crisis", "bhb", "child", 3, "<"), "none"); // K3: J6 unverified, flagging band
  assert.equal(cf("abg", "lactate", "child", 4, "<"), "censored");
  assert.equal(cf("electrolytes", "glucose", "child", 54, "<"), "critical-low");
  assert.equal(cf("electrolytes", "glucose", "neonate", 40, "<"), "critical-low");
  assert.equal(cf("cbc", "plt", "child", 1000, ">"), "critical-high");
  assert.equal(cf("tdm-tox", "vanco-trough", "child", 30, "≤"), "censored");
  // censored glucose <54 still fires the hypoglycaemia card
  assert.ok(criticalActions("electrolytes", { glucose: "low" }, [], { glucose: 54 }, { censored: { glucose: "<" } })
    .some((c) => c.id === "hypoglycaemia"));
  // deltas/trends skip censored bounds
  const hist = [{ ts: 1, panelId: "cbc", values: { hb: 10 }, censored: { hb: "<" } }];
  assert.deepEqual(computeDeltas(hist, "cbc", { hb: 12 }, 2), {});
  assert.equal(trendSeries(hist, "cbc", "hb", 5).length, 0);
});
test("M7 custom low/high clamped; decimal-slip custom cannot mask", () => {
  const published = { low: 135, high: 142, critLow: 120, critHigh: 160 };
  const eff = effectiveRange({ low: 120, high: 142 }, published);
  assert.ok(eff.low >= 131.5, String(eff.low));
  assert.ok(validateCustomRange({ low: 1, high: 10 }, { low: 3.8, high: 4.9, critLow: 2.5, critHigh: 6.5 }).length > 0);
  // L5 cat above crit rejected
  assert.ok(validateCustomRange({ low: 0, high: 10, catHigh: 30, critHigh: 20 }, null)
    .some((e) => /Category/.test(e)));
});
test("M9 five-band corrections spot-check", () => {
  assert.equal(flag("csf", "csf-protein", "infant", 60), "high");
  assert.equal(flag("inflammatory", "pct", "infant", 0.4), "high");
  assert.equal(flag("lft", "alp", "neonate", 400), "high");
  assert.equal(flag("coag", "pt", "adolescent", 15), "normal");
  assert.equal(flag("coag", "aptt", "adolescent", 30), "low");
  assert.equal(flag("cbc", "wbc", "child", 14), "normal");
  assert.equal(flag("anemia", "b12", "adolescent", 260), "normal");
  const creat = analyte("rft", "creat");
  assert.equal(flagValue(creat, "adolescent", 1.0, getRange(creat, "adolescent", "male")), "normal");
  assert.equal(flagValue(creat, "adolescent", 1.0, getRange(creat, "adolescent", "female")), "high");
  const cpk = analyte("cardiac-shock", "cpk");
  assert.equal(flagValue(cpk, "adolescent", 600, getRange(cpk, "adolescent", "female")), "high");
  assert.equal(flagValue(cpk, "adolescent", 600, getRange(cpk, "adolescent", "male")), "normal");
  const biliD = analyte("lft", "bili-d");
  assert.equal(flagValue(biliD, "adolescent", 0.4, getRange(biliD, "adolescent", "male")), "normal");
  assert.equal(flag("extended-lipid", "tprotein", "infant", 7.5), "high");
});
test("M12 qualitative alerts + cards", () => {
  assert.ok(qualitativeAlert("bc-aerobic", "Growth — organism reported"));
  assert.ok(qualitativeAlert("malaria-smear", "Parasites seen — species reported"));
  assert.ok(qualitativeAlert("hiv", "Reactive"));
  assert.ok(qualitativeAlert("genexpert", "MTB detected — RIF resistant"));
  assert.ok(qualitativeAlert("crossmatch", "Incompatible"));
  assert.ok(!qualitativeAlert("bc-aerobic", "No growth"));
  assert.ok(!qualitativeAlert("hiv", "Non-reactive"));
  assert.ok(criticalActions("microbiology", {}, [], {}, { qualitative: { "bc-aerobic": "Growth — organism reported" } })
    .some((c) => c.id === "culture-growth"));
  assert.ok(criticalActions("blood-bank", {}, [], {}, { qualitative: { crossmatch: "Incompatible" } })
    .some((c) => c.id === "crossmatch-incompatible"));
});
test("L1 common printed forms convert", () => {
  assert.equal(convertScannedValue("ddimer", "mg/L FEU", 0.8, "mg/L").primaryValue, 0.8);
  assert.ok(/ASSUMED FEU/.test(convertScannedValue("ddimer", "mg/L FEU", 0.8, "mg/L").note));
  assert.equal(convertScannedValue("bnp", "pg/mL", 120, "ng/L").primaryValue, 120);
  assert.ok(approx(convertScannedValue("trop-i", "ng/mL", 50, "pg/mL").primaryValue, 0.05, 0.001));
  assert.ok(approx(convertScannedValue("wbc", "×10⁹/L", 13200, "/cmm").primaryValue, 13.2, 0.01));
  assert.equal(convertScannedValue("esr", "mm/hr", 20, "mm/h").primaryValue, 20);
  assert.ok(approx(convertScannedValue("lactate", "mmol/L", 18, "mg/dL").primaryValue, 2.0, 0.02));
  assert.ok(approx(convertScannedValue("hb", "g/dL", 7.45, "mmol/L").primaryValue, 12.0, 0.05));
  assert.ok(approx(convertScannedValue("hct", "%", 0.42, "L/L").primaryValue, 42, 0.01));
  assert.ok(approx(convertScannedValue("ft4", "ng/dL", 15.4, "pmol/L").primaryValue, 1.2, 0.02));
  assert.ok(approx(convertScannedValue("hba1c", "%", 48, "mmol/mol").primaryValue, 6.54, 0.02));
  assert.ok(approx(convertScannedValue("folate", "ng/mL", 22.7, "nmol/L").primaryValue, 10.0, 0.05));
  assert.ok(approx(convertScannedValue("salicylate", "mg/dL", 300, "mg/L").primaryValue, 30, 0.01));
  assert.ok(approx(convertScannedValue("phenytoin", "mg/L", 59.5, "µmol/L").primaryValue, 15.0, 0.05));
  assert.ok(approx(convertScannedValue("valproate", "mg/L", 416, "µmol/L").primaryValue, 60.0, 0.1));
  // DDU still refused
  assert.equal(convertScannedValue("ddimer", "mg/L FEU", 0.4, "mg/L DDU").primaryValue, null);
});
test("L3/L4/L6/L7 voice, parse ambiguity, boundaries, BE noise", () => {
  assert.equal(parseSpokenNumber("minus five"), -5);
  assert.equal(parseSpokenNumber("minus two point five"), -2.5);
  assert.equal(parseSpokenNumber("potassium 5 sodium 140"), null);
  assert.equal(parseSpokenNumber("seven point three five"), 7.35);
  assert.equal(parseLabInput("1.000"), null);
  assert.equal(parseLabInput("1.0").value, 1.0);
  assert.equal(parseLabInput("≤0.5").censored, "≤");
  assert.equal(flag("electrolytes", "glucose", "neonate", 40), "low");
  assert.equal(flag("electrolytes", "glucose", "neonate", 39), "critical-low");
  // G3 2026-12-20 Nelson 22e: neonate BE -10..-2, infant -7..-1,
  // so 0 flags high (reference interval, not a treatment trigger).
  assert.equal(flag("abg", "be", "neonate", 0), "high");
  assert.equal(flag("abg", "be", "infant", 0), "high");
  assert.equal(flag("abg", "be", "neonate", -5), "normal");
});
test("M11 scanAltUnits tells the model every conversion", () => {
  assert.ok(scanAltUnits("ddimer").includes("ng/mL FEU"));
  assert.ok(scanAltUnits("plt").includes("/µL"));
  assert.ok(scanAltUnits("ammonia").includes("µg/dL"));
  assert.ok(scanAltUnits("ica").includes("mEq/L"));
});

await atest("H2/M11 server: BUN printed name forces BUN identity; per-element units/censored", async () => {
  mockFetch(JSON.stringify({
    detectedPanel: "rft",
    values: { "rft:urea": 14, "rft:creat": [80, 0.9], "rft:pct": ["<2", 2] },
    units: { "rft:urea": "mg/dL", "rft:creat": ["µmol/L", "mg/dL"] },
    censored: {},
    printedNames: { "rft:urea": "BUN" },
    uncertain: [],
  }));
  const r = await handler({
    httpMethod: "POST",
    body: JSON.stringify({
      image: "data:image/jpeg;base64,AAAA",
      panel: "rft",
      analytes: [
        { key: "rft:urea", name: "Urea", unit: "mg/dL", kind: "numeric" },
        { key: "rft:creat", name: "Creatinine", unit: "mg/dL", kind: "numeric" },
        { key: "rft:pct", name: "Procalcitonin", unit: "ng/mL", kind: "numeric" },
      ],
    }),
  });
  const b = JSON.parse(r.body);
  assert.equal(b.units["rft:urea"], "mg/dL (as BUN)");
  assert.deepEqual(b.units["rft:creat"], ["µmol/L", "mg/dL"]);
  assert.deepEqual(b.values["rft:pct"], [2, 2]);
  assert.deepEqual(b.censored["rft:pct"], ["<", null]);
});

/* ── Re-audit 2 loop 3C regressions (25 findings) ─────────────────────── */
test("C1 conflicts block results; edits do not clear marks (source)", () => {
  const src = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/unresolvedConflicts > 0\) return/.test(src), "showResults conflict guard");
  assert.ok(/Resolve the \$\{unresolvedConflicts\} conflicting/.test(src));
  assert.ok(!/editing a value clears its uncertain mark/.test(src));
  assert.ok(/onPickConflict=\{\(v\) => \{ stopVoice\(\); resolveConflict/.test(src));
});
test("C2 BUN name variants classify; ambiguous/missing never urea", () => {
  for (const n of ["BUN", "B.U.N.", "Urea Nitrogen", "Blood Urea Nitrogen", "Serum Urea Nitrogen"])
    assert.equal(classifyUreaPrintedName(n), "bun", n);
  assert.equal(classifyUreaPrintedName("Urea"), "urea");
  assert.equal(classifyUreaPrintedName("Serum Urea"), "urea");
  assert.equal(classifyUreaPrintedName("Urea (BUN)"), "ambiguous");
  assert.equal(classifyUreaPrintedName(null), "missing");
  assert.equal(classifyUreaPrintedName(""), "missing");
  // client printedNames defence, behaviourally through the core:
  const a = applyScanCore(panel("rft"), {
    values: { "rft:urea": 14 }, units: { "rft:urea": "mg/dL" },
    printedNames: { "rft:urea": "Urea (BUN)" }, uncertain: [],
  });
  assert.equal(a.prefill["urea"], undefined);
  assert.ok(a.uncertain["urea"]);
});
test("W1/m1 missing-unit refusal + conversions for remaining analytes", () => {
  for (const [id, unit, v] of [
    ["bhb", "mmol/L", 30], ["digoxin", "ng/mL", 2], ["pth", "pg/mL", 10],
    ["c3", "mg/dL", 1.2], ["c4", "mg/dL", 0.2], ["u-protein-24h", "mg/day", 1.5],
    ["cortisol", "µg/dL", 500],
  ]) assert.equal(convertScannedValue(id, unit, v, null).primaryValue, null, id);
  assert.ok(approx(convertScannedValue("bhb", "mmol/L", 31.2, "mg/dL").primaryValue, 3.0, 0.05));
  assert.ok(approx(convertScannedValue("digoxin", "ng/mL", 2.56, "nmol/L").primaryValue, 2.0, 0.02));
  assert.ok(approx(convertScannedValue("pth", "pg/mL", 10.6, "pmol/L").primaryValue, 100, 2));
  assert.ok(approx(convertScannedValue("c3", "mg/dL", 1.2, "g/L").primaryValue, 120, 0.1));
  assert.ok(approx(convertScannedValue("u-protein-24h", "mg/day", 1.5, "g/day").primaryValue, 1500, 1));
  assert.ok(approx(convertScannedValue("cortisol", "µg/dL", 552, "nmol/L").primaryValue, 20, 0.2));
});
test("W2 every critical flag in every panel/band/sex has a card; HCO3/Hb covered", () => {
  const missing = [];
  for (const p of LAB_PANELS) for (const a of p.analytes) {
    if (a.kind !== "numeric") continue;
    for (const band of ["neonate", "infant", "child", "adolescent", "adult"]) {
      for (const sex of ["unspecified", "male", "female"]) {
        const r = getRange(a, band, sex);
        if (!r) continue;
        for (const [thr, f] of [[r.critLow, "critical-low"], [r.critHigh, "critical-high"]]) {
          if (thr === undefined) continue;
          const cards = criticalActions(p.id, { [a.id]: f }, [], { [a.id]: thr }, { band });
          if (cards.length === 0) missing.push(`${p.id}:${a.id}:${band}:${sex}:${f}`);
        }
      }
    }
  }
  assert.deepEqual(missing, []);
  // capitalised note + no Na/Cl still cards; HCO3 crit-high cards; Hb neo high cards
  const notes = interpretGas({ ph: 7.10, pco2: 30, hco3: 9 }, "arterial");
  assert.ok(criticalActions("abg", { ph: "critical-low", hco3: "critical-low" }, notes, { hco3: 9 })
    .some((c) => c.id === "metabolic-acidosis"));
  assert.ok(criticalActions("abg", { hco3: "critical-high" }, [], { hco3: 45 })
    .some((c) => c.id === "hco3-critical-high"));
  assert.equal(flag("cbc", "hb", "neonate", 24), "critical-high");
  assert.ok(criticalActions("cbc", { hb: "critical-high" }, [], { hb: 24 }, { band: "neonate" })
    .some((c) => c.id === "hb-critical-high"));
});
test("W3 censored bounds do not drive value-keyed cards or prefill", () => {
  assert.ok(!criticalActions("electrolytes", { k: "high" }, [], { k: 6.5 }, { censored: { k: "<" } })
    .some((c) => c.id === "hyperkalaemia"));
  assert.ok(criticalActions("electrolytes", { k: "high" }, [], { k: 6.0 }, { censored: { k: ">" } })
    .some((c) => c.id === "hyperkalaemia"));
  assert.ok(!criticalActions("electrolytes", { na: "high" }, [], { na: 160 }, { censored: { na: "<" } })
    .some((c) => c.id === "hypernatraemia-moderate"));
  assert.ok(!criticalActions("electrolytes", { na: "low" }, [], { na: 120 }, { censored: { na: ">" } })
    .some((c) => c.id === "hyponatraemia-moderate"));
  const card = criticalActions("electrolytes", { k: "critical-high" }, [], { k: 6.8 }, { censored: { k: ">" } })
    .find((c) => c.id === "hyperkalaemia");
  assert.ok(!/pre-filled/.test(card.links.map((l) => l.label).join(" ")), "no bound prefill");
  const links = relatedLinks("electrolytes", { k: "high" }, [], { k: 6.5 }, { k: "<" });
  assert.ok(!/pre-filled/.test(links.map((l) => l.label).join(" ")));
  const src = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  const parseSrc = readSrc("artifacts/picu-drug-dose/lib/labParse.ts");
  assert.ok(/roundBoundOutward\(shownValue, dec, censor\)/.test(parseSrc) && /formatGridReading\(/.test(parseSrc), "unit toggle keeps inequality, outward, grid-safe (cycleUnitValue, loop21)");
  assert.ok(/setSessionVals\(exactVals\)/.test(src), "calc seeding exact+replace");
});
test("W4 flagCensored respects flagMode and equality guarantees", () => {
  const cf = (pid, aid, band, v, c) => flagCensoredValue(analyte(pid, aid), band, v, c);
  assert.notEqual(cf("abg", "lactate", "child", 0, "<"), "low");
  assert.equal(cf("abg", "lactate", "child", 0, "<"), "normal");
  assert.equal(cf("extended-lipid", "hdl", "child", 45, "<"), "borderline");
  assert.equal(cf("extended-lipid", "hdl", "child", 40, "<"), "low");
  assert.equal(cf("extended-lipid", "hdl", "child", 40, "≤"), "borderline");
  assert.equal(cf("electrolytes", "k", "child", 3.8, "≤"), "censored"); // may equal low (normal)
  assert.equal(cf("electrolytes", "k", "child", 4.9, "≥"), "censored"); // may equal high (normal)
  assert.equal(cf("electrolytes", "k", "child", 4.9, ">"), "high");
  assert.equal(cf("anemia", "b12", "child", 252, ">"), "normal"); // floor guarantee
  // every ceiling analyte: "<0" never Low
  for (const p of LAB_PANELS) for (const a of p.analytes) {
    if (a.flagMode !== "ceiling") continue;
    assert.notEqual(flagCensoredValue(a, "child", 0, "<"), "low", `${p.id}:${a.id}`);
  }
});
test("W5 queue never auto-drains; context stored (source)", () => {
  const src = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(!/drainQueue/.test(src), "no auto-drain");
  assert.ok(/nothing opens automatically/.test(src));
  assert.ok(/bandTouched: false/.test(src), "queued band re-confirmed");
  const q = readSrc("artifacts/picu-drug-dose/lib/labQueue.ts");
  assert.ok(/sanitizeQueuedScan/.test(q) && /LAB_PANELS\.some/.test(q));
});
test("W6 gas thresholds age-banded; Winter/delta-gap HL as written (loop5 W2)", () => {
  const neo = interpretGas({ ph: 7.53, pco2: 20, hco3: 16 }, "arterial", "neonate").join(" ");
  assert.ok(!/PLUS a concurrent metabolic acidosis/.test(neo), neo);
  const vbg = interpretGas({ ph: 7.30, pco2: 45, hco3: 21 }, "venous", "neonate").join(" ");
  assert.ok(!/acidaemia/.test(vbg), vbg);
  const dg = interpretGas({ ph: 7.40, pco2: 34, hco3: 20, na: 140, cl: 95 }, "arterial", "neonate").join(" ");
  // HL Eq.11.15 as written: (25-12)-(24-20)=9 — NOT the old age-anchored 13.
  assert.ok(/Delta gap 9 /.test(dg), dg);
});
test("W7 sex-unspecified conservative; HDL adult sex ranges; sex required (source)", () => {
  const alp = analyte("lft", "alp");
  assert.equal(getRange(alp, "adolescent").high, 280);
  assert.equal(flagValue(alp, "adolescent", 400, getRange(alp, "adolescent")), "high");
  const hdl = analyte("extended-lipid", "hdl");
  assert.ok(isSexSpecific(hdl, "adult"));
  assert.equal(flagValue(hdl, "adult", 45, getRange(hdl, "adult", "female")), "low");
  assert.equal(flagValue(hdl, "adult", 45, getRange(hdl, "adult")), "low");
  assert.equal(flagValue(hdl, "adult", 45, getRange(hdl, "adult", "male")), "normal");
  const ferr = analyte("anemia", "ferritin");
  assert.equal(flagValue(ferr, "adolescent", 100, getRange(ferr, "adolescent")), "high");
  assert.equal(flagValue(ferr, "adolescent", 70, getRange(ferr, "adolescent")), "high");
  const src = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/sexRequired\) return/.test(src));
});
test("W8/m6 custom ranges sex-keyed, ceiling low pinned, borderline dropped", () => {
  const pctPub = { low: 0, high: 0.15, critHigh: 2 };
  const eff = effectiveRange({ low: 0.25, high: 0.15 }, pctPub, "ceiling");
  assert.equal(eff.low, 0);
  assert.ok(validateCustomRange({ low: 0.25, high: 0.15 }, pctPub, "ceiling").length > 0);
  const hdlPub = { low: 45, high: 9999, borderlineLow: 40 };
  assert.equal(effectiveRange({ low: 50, high: 9999 }, hdlPub, "floor").borderlineLow, undefined);
  assert.equal(effectiveRange({ low: 45, high: 9999 }, hdlPub, "floor").borderlineLow, 40);
  const store = readSrc("artifacts/picu-drug-dose/lib/labStore.ts");
  assert.ok(/Partial<Record<LabSex, RangeSet>>/.test(store));
  const settings = readSrc("artifacts/picu-drug-dose/components/lab/LabSettingsView.tsx");
  assert.ok(/getRange\(analyte, band, sex\)/.test(settings));
});
test("M-1 censored bilirubin AAP note; category note age-worded", () => {
  const notes = panelNotes("lft", { "bili-t": 16 }, { "bili-t": "censored" }, "neonate").join(" ");
  assert.ok(/hour/i.test(notes), notes);
  const adol = panelNotes("lft", { "bili-t": 21 }, { "bili-t": "category-high" }, "adolescent").join(" ");
  assert.ok(!/neonatal/i.test(adol), adol);
});
test("M-2 sentinel ranges never displayed", () => {
  assert.equal(formatLabRange(analyte("anemia", "b12"), getRange(analyte("anemia", "b12"), "child")), "≥ 252 pg/mL");
  assert.equal(formatLabRange(analyte("extended-lipid", "hdl"), getRange(analyte("extended-lipid", "hdl"), "child")), "≥ 45 mg/dL");
  assert.equal(formatLabRange(analyte("lft", "bili-t"), getRange(analyte("lft", "bili-t"), "neonate")), "≤ 16.6 mg/dL");
  for (const f of ["components/lab/LabScanTool.tsx", "components/lab/LabHistoryView.tsx",
                   "components/lab/LabCompareView.tsx", "components/lab/LabSettingsView.tsx"]) {
    const src = readSrc("artifacts/picu-drug-dose/" + f);
    assert.ok(!/\$\{(r|def|existing)\.low\}–\$\{(r|def|existing)\.high\}/.test(src), f);
  }
});
test("M-3 qualitative alerts + card for every alert", () => {
  for (const [id, v] of [
    ["u-nitrite", "Positive"], ["u-le", "Positive"], ["u-blood", "Positive"],
    ["u-glucose", "Positive"], ["stool-ob", "Positive"], ["hpylori-ag", "Positive"],
    ["ana", "Positive"], ["anca", "Positive"], ["dengue-igg", "Positive"],
    ["u-protein", "++"],
  ]) assert.ok(qualitativeAlert(id, v), id);
  // every alert option in the data produces a card
  for (const p of LAB_PANELS) for (const a of p.analytes) {
    if (a.kind !== "qualitative") continue;
    for (const o of a.options ?? []) {
      if (!qualitativeAlert(a.id, o)) continue;
      const cards = criticalActions(p.id, {}, [], {}, { qualitative: { [a.id]: o } });
      assert.ok(cards.length > 0, `${p.id}:${a.id}:${o} card-less`);
    }
  }
});
test("M-4/M-5/M-8 context kept, fingerprint label, count excludes censored/borderline (source)", () => {
  const src = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/kept across panels for the same patient/.test(src));
  assert.ok(/New patient/.test(src));
  assert.ok(/patientLabel\.trim\(\)\}\|/.test(src), "fingerprint includes label");
  assert.ok(/censored \(bound only\)/.test(src));
  assert.ok(!/callAi\("explain"/.test(src), "AI explain disabled 2026-12-13");
});
test("M-6 sub-age composites marked", () => {
  assert.ok(isSubAgeComposite(analyte("endocrine", "tsh"), "child"));
  assert.ok(isSubAgeComposite(analyte("endocrine", "ft4"), "infant"));
  assert.ok(isSubAgeComposite(analyte("anemia", "ferritin"), "infant"));
});
test("M-7 implausible albumin cannot un-raise the gap", () => {
  assert.ok(plausibilityError("albumin", 8.0));
  const notes = interpretGas({ ph: 7.30, pco2: 31, hco3: 15, na: 140, cl: 99, albumin: 8.0 }, "arterial").join(" ");
  assert.ok(/correction NOT applied/.test(notes), notes);
  assert.ok(/AG >20|primary high-anion-gap/.test(notes), notes); // raw AG 26 stands
});
test("m2/m3 parse + voice strictness; censor chips (source)", () => {
  assert.equal(parseLabInput("1.500", { ambiguousDotThousands: true }), null);
  assert.equal(parseLabInput("1.500").value, 1.5); // iCa-style 3dp still fine
  assert.equal(parseSpokenNumber("K is 5.9"), null);
  assert.equal(parseSpokenNumber("five point nine"), 5.9);
  const src = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/\["<", ">", "≤", "≥"\]/.test(src), "censor prefix chips");
});
test("m5 dropped qualitative blocks until acknowledged (behavioural)", () => {
  const a = applyScanCore(panel("microbiology"), {
    values: { "microbiology:bc-aerobic": null },
    uncertain: ["microbiology:bc-aerobic"],
  });
  assert.ok(a.uncertain["bc-aerobic"]);
  assert.ok(a.droppedNotes.some((n) => /leave blank/.test(n)));
});

await atest("C2 server: BUN variants force, ambiguous/missing fail safe", async () => {
  const analytes = [{ key: "rft:urea", name: "Urea", unit: "mg/dL", kind: "numeric" }];
  const run = async (printedNames, unit = "mg/dL") => {
    mockFetch(JSON.stringify({
      detectedPanel: "rft", values: { "rft:urea": 14 },
      units: { "rft:urea": unit }, censored: {}, printedNames, uncertain: [],
    }));
    const r = await handler({ httpMethod: "POST", headers: {},
      body: JSON.stringify({ image: "data:image/jpeg;base64,AAAA", panel: "rft", analytes }) });
    return JSON.parse(r.body);
  };
  for (const n of ["Urea Nitrogen", "B.U.N.", "Serum Urea Nitrogen", "Blood Urea Nitrogen"])
    assert.equal((await run({ "rft:urea": n })).units["rft:urea"], "mg/dL (as BUN)", n);
  assert.equal((await run({ "rft:urea": "Urea" })).units["rft:urea"], "mg/dL");
  const amb = await run({ "rft:urea": "Urea (BUN)" });
  assert.equal(amb.units["rft:urea"], null);
  assert.ok(amb.uncertain.includes("rft:urea"));
  const missing = await run({});
  assert.equal(missing.units["rft:urea"], null);
  assert.ok(missing.uncertain.includes("rft:urea"));
});
await atest("m4 server: negatives/comma strings dropped, be negative kept", async () => {
  mockFetch(JSON.stringify({
    detectedPanel: "electrolytes",
    values: { "electrolytes:k": -5, "electrolytes:na": "1,000", "abg:be": -5 },
    units: {}, censored: {}, printedNames: {}, uncertain: [],
  }));
  const r = await handler({ httpMethod: "POST", headers: {},
    body: JSON.stringify({ image: "data:image/jpeg;base64,AAAA", panel: "auto",
      panels: [{ id: "electrolytes", title: "Electrolytes" }, { id: "abg", title: "ABG" }],
      analytes: [
        { key: "electrolytes:k", name: "K", unit: "mmol/L", kind: "numeric" },
        { key: "electrolytes:na", name: "Na", unit: "mmol/L", kind: "numeric" },
        { key: "abg:be", name: "BE", unit: "mmol/L", kind: "numeric" },
      ] }) });
  const b = JSON.parse(r.body);
  // loop8 W4: every reading dropped/other-panel -> EMPTY_SCAN
  assert.equal(r.statusCode, 422);
  assert.equal(b.code, "EMPTY_SCAN");
});


/* ── Re-audit 3 fix loop 4C regressions (24 findings, behavioural) ─────── */
test("4C-C1 conflict chip pick converts primary reading into displayed unit", () => {
  // creatinine alt index 0 = µmol/L: chip "1.8" mg/dL -> 159 µmol/L, not 1.8
  assert.equal(conflictPickValue("1.8", "creat", 0), "159");
  assert.equal(conflictPickValue("1.8", "creat", -1), "1.8");
  assert.equal(conflictPickValue("<180", "glucose", 0), "<9.9"); // mmol/L, censor kept + outward (6C-W1)
  assert.equal(conflictPickValue("No growth", "bc-aerobic", 0), "No growth");
});
test("4C-C2 classifier: Urea-N/Nitrogen,Urea are BUN; ratios ambiguous", () => {
  for (const n of ["Urea-N", "Urea N", "Nitrogen, Urea", "Blood Urea Nitrogen (BUN)", "Urea Nitrogen (BUN)"])
    assert.equal(classifyUreaPrintedName(n), "bun", n);
  for (const n of ["BUN/Creatinine Ratio", "Urea-N/Cr Ratio", "BUN/Creatinine"])
    assert.equal(classifyUreaPrintedName(n), "ambiguous", n);
  assert.equal(classifyUreaPrintedName("Plasma Urea"), "urea");
  assert.equal(classifyUreaPrintedName("S. Urea"), "urea");
});
test("4C-C2 resolveUreaPrintedUnit never invents/overwrites a unit", () => {
  assert.deepEqual(resolveUreaPrintedUnit("BUN", "mg/dL"), { unit: "mg/dL (as BUN)", uncertain: false });
  const missing = resolveUreaPrintedUnit("BUN", null);
  assert.equal(missing.unit, null); assert.ok(missing.uncertain);
  const gl = resolveUreaPrintedUnit("BUN", "g/L");
  assert.equal(gl.unit, "g/L"); assert.ok(gl.uncertain);
  const contra = resolveUreaPrintedUnit("Urea", "mg/dL (as BUN)");
  assert.equal(contra.unit, null); assert.ok(contra.uncertain);
  assert.equal(resolveUreaPrintedUnit("Urea", "mg/dL").unit, "mg/dL");
  assert.ok(resolveUreaPrintedUnit(null, "mg/dL").uncertain);
});
await atest("4C-C2 server dedup keeps identity conflict, names stay aligned", async () => {
  const analytes = [{ key: "rft:urea", name: "Urea", unit: "mg/dL", kind: "numeric" }];
  const run = async (payload) => {
    mockFetch(JSON.stringify({ detectedPanel: "rft", uncertain: [], ...payload }));
    const r = await handler({ httpMethod: "POST", headers: {},
      body: JSON.stringify({ image: "data:image/jpeg;base64,AAAA", panel: "rft", analytes }) });
    return JSON.parse(r.body);
  };
  // identity conflict: same number, BUN vs Urea -> both kept
  let b = await run({ values: { "rft:urea": [14, 14] },
    units: { "rft:urea": ["mg/dL", "mg/dL"] },
    printedNames: { "rft:urea": ["BUN", "Urea"] }, censored: {} });
  assert.deepEqual(b.values["rft:urea"], [14, 14]);
  assert.deepEqual(b.units["rft:urea"], ["mg/dL (as BUN)", "mg/dL"]);
  assert.deepEqual(b.printedNames["rft:urea"], ["BUN", "Urea"]);
  // misalignment probe: dropped duplicate must not lend its name to 30
  b = await run({ values: { "rft:urea": [14, 14, 30] },
    units: { "rft:urea": ["mg/dL", "mg/dL", "mg/dL"] },
    printedNames: { "rft:urea": ["Urea", "BUN", "Urea"] }, censored: {} });
  assert.deepEqual(b.values["rft:urea"], [14, 14, 30]);
  assert.deepEqual(b.units["rft:urea"], ["mg/dL", "mg/dL (as BUN)", "mg/dL"]);
  assert.deepEqual(b.printedNames["rft:urea"], ["Urea", "BUN", "Urea"]);
  // identical duplicates collapse quietly, no uncertain
  b = await run({ values: { "rft:urea": [14, 14] },
    units: { "rft:urea": ["mg/dL", "mg/dL"] },
    printedNames: { "rft:urea": ["BUN", "BUN"] }, censored: {} });
  assert.equal(b.values["rft:urea"], 14);
  assert.ok(!b.uncertain.includes("rft:urea"));
  // invented unit probes
  b = await run({ values: { "rft:urea": 5 }, units: { "rft:urea": null },
    printedNames: { "rft:urea": "BUN" }, censored: {} });
  assert.equal(b.units["rft:urea"], null);
  assert.ok(b.uncertain.includes("rft:urea"));
  b = await run({ values: { "rft:urea": 0.14 }, units: { "rft:urea": "g/L" },
    printedNames: { "rft:urea": "BUN" }, censored: {} });
  assert.equal(b.units["rft:urea"], "g/L");
  assert.ok(b.uncertain.includes("rft:urea"));
  b = await run({ values: { "rft:urea": 14 }, units: { "rft:urea": "mg/dL (as BUN)" },
    printedNames: { "rft:urea": "Urea" }, censored: {} });
  assert.equal(b.units["rft:urea"], null);
  assert.ok(b.uncertain.includes("rft:urea"));
});
test("4C-W1 dropped/invalid readings block on the real client path", () => {
  const micro = panel("microbiology");
  // server shape: null + uncertain
  let a = applyScanCore(micro, { values: { "microbiology:bc-aerobic": null },
    uncertain: ["microbiology:bc-aerobic"] });
  assert.ok(a.uncertain["bc-aerobic"], "null+uncertain blocks");
  assert.equal(a.prefill["bc-aerobic"], undefined);
  // invalid beside valid qualitative
  a = applyScanCore(micro, { values: { "microbiology:bc-aerobic": ["No growth", "Growth - organism"] },
    uncertain: [] });
  assert.equal(a.prefill["bc-aerobic"], "No growth");
  assert.ok(a.uncertain["bc-aerobic"], "invalid beside valid blocks");
  // invalid beside valid numeric (client-side shape)
  const elec = panel("electrolytes");
  a = applyScanCore(elec, { values: { "electrolytes:k": [5.9, "garbage"] },
    units: { "electrolytes:k": ["mmol/L", "mmol/L"] }, uncertain: [] });
  assert.equal(a.prefill["k"], "5.9");
  assert.ok(a.uncertain["k"]);
  // loop9 W4: absent analyte with an uncertain mark is a dropped
  // reading and BLOCKS (was: stray mark ignored)
  a = applyScanCore(elec, { values: {}, uncertain: ["electrolytes:k"] });
  assert.equal(a.uncertain.k, true);
  // null without uncertain = not present, no block
  a = applyScanCore(elec, { values: { "electrolytes:k": null }, uncertain: [] });
  assert.deepEqual(a.uncertain, {});
});
await atest("4C-W1/m1 server invalid-beside-valid + cap overflow are uncertain", async () => {
  const run = async (payload, analytes, panelId) => {
    mockFetch(JSON.stringify({ detectedPanel: panelId, uncertain: [], ...payload }));
    const r = await handler({ httpMethod: "POST", headers: {},
      body: JSON.stringify({ image: "data:image/jpeg;base64,AAAA", panel: panelId, analytes }) });
    return JSON.parse(r.body);
  };
  let b = await run(
    { values: { "microbiology:bc-aerobic": ["No growth", "Growth - organism"] }, units: {}, censored: {}, printedNames: {} },
    [{ key: "microbiology:bc-aerobic", name: "Blood Culture", unit: "", kind: "qualitative", options: ["No growth", "Growth — organism reported"] }],
    "microbiology");
  assert.equal(b.values["microbiology:bc-aerobic"], "No growth");
  assert.ok(b.uncertain.includes("microbiology:bc-aerobic"));
  b = await run(
    { values: { "electrolytes:k": [5.9, "garbage", -5] }, units: { "electrolytes:k": "mmol/L" }, censored: {}, printedNames: {} },
    [{ key: "electrolytes:k", name: "K", unit: "mmol/L", kind: "numeric" }], "electrolytes");
  assert.equal(b.values["electrolytes:k"], 5.9);
  assert.ok(b.uncertain.includes("electrolytes:k"));
  // 5th conflicting reading: capped at 4 + uncertain, never silent
  b = await run(
    { values: { "electrolytes:k": [4, 4.5, 5, 5.5, 6] }, units: { "electrolytes:k": "mmol/L" }, censored: {}, printedNames: {} },
    [{ key: "electrolytes:k", name: "K", unit: "mmol/L", kind: "numeric" }], "electrolytes");
  assert.equal(b.values["electrolytes:k"].length, 4);
  assert.ok(b.uncertain.includes("electrolytes:k"));
  // dropped numeric alone: EMPTY_SCAN (loop8 W4), never empty grid
  b = await run(
    { values: { "electrolytes:k": "garbage" }, units: {}, censored: {}, printedNames: {} },
    [{ key: "electrolytes:k", name: "K", unit: "mmol/L", kind: "numeric" }], "electrolytes");
  assert.equal(b.code, "EMPTY_SCAN");
});
test("4C-W2 pH flag range matches gas engine per band/sample", () => {
  const cf = (pid, band, v) => flag(pid, "ph", band, v);
  assert.equal(cf("vbg", "neonate", 7.30), "normal");
  assert.equal(cf("vbg", "infant", 7.30), "normal");
  assert.equal(cf("vbg", "child", 7.30), "low");
  assert.equal(cf("abg", "neonate", 7.32), "normal");
  assert.equal(cf("abg", "child", 7.32), "low");
  assert.equal(cf("cap-gas", "neonate", 7.32), "normal");
  assert.equal(formatLabRange(analyte("vbg", "ph"), getRange(analyte("vbg", "ph"), "neonate")), "7.26–7.42");
});
test("4C-W3 censored equality, HbA1c note, AG bounds, calc exact parse", () => {
  const cf = (pid, aid, band, v, c) => flagCensoredValue(analyte(pid, aid), band, v, c);
  assert.notEqual(cf("electrolytes", "glucose", "child", 54, "≤"), "critical-low");
  assert.equal(cf("electrolytes", "glucose", "child", 54, "<"), "critical-low");
  assert.equal(cf("electrolytes", "glucose", "child", 53, "≤"), "critical-low");
  assert.notEqual(cf("electrolytes", "glucose", "neonate", 40, "≤"), "critical-low");
  assert.equal(cf("electrolytes", "glucose", "neonate", 40, "<"), "critical-low");
  // card trigger respects the same equality
  assert.ok(!criticalActions("electrolytes", { glucose: "low" }, [], { glucose: 54 },
    { censored: { glucose: "≤" } }).some((c) => c.id === "hypoglycaemia"));
  assert.ok(criticalActions("electrolytes", { glucose: "low" }, [], { glucose: 54 },
    { censored: { glucose: "<" } }).some((c) => c.id === "hypoglycaemia"));
  // HbA1c "<7" prints no diabetes note; exact 7 does
  assert.ok(!/diabetes range/.test(panelNotes("endocrine", { hba1c: 7 }, { hba1c: "censored" }, "child", { hba1c: "<" }).join(" ")));
  assert.ok(/diabetes range/.test(panelNotes("endocrine", { hba1c: 7 }, { hba1c: "category-high" }, "child").join(" ")));
  // combined AG refuses censored inputs (falls back to exact other side)
  assert.equal(combinedAnionGap({ na: 140, cl: 100, hco3: 20 }, {}, { censoredA: { na: "<" } }), null);
  assert.equal(combinedAnionGap({ na: 140, cl: 100, hco3: 20 }, { na: 138 }, { censoredA: { na: "<" } }).na, 138);
  // calc fields refuse bounds
  assert.equal(parseExactLabInput("<5"), undefined);
  assert.equal(parseExactLabInput("5"), 5);
});
await atest("4C-W4 queue gate: single-flight, unidentified kept, remove-fail unopened", async () => {
  const gate = new QueuedSendGate();
  const elec = panel("electrolytes");
  let release;
  const slow = gate.send({ id: "1" }, {
    request: () => new Promise((res) => { release = () => res({ values: {} }); }),
    identify: () => elec, remove: async () => [], apply: () => {},
  });
  const busy = await gate.send({ id: "2" }, {
    request: async () => ({ values: {} }), identify: () => elec,
    remove: async () => [], apply: () => { throw new Error("must not apply"); },
  });
  assert.equal(busy, "busy");
  release();
  assert.equal(await slow, "opened");
  // unidentified: remove never called
  let removed = false, applied = false;
  const un = await gate.send({ id: "3" }, {
    request: async () => ({ values: {} }), identify: () => null,
    remove: async () => { removed = true; return []; },
    apply: () => { applied = true; },
  });
  assert.equal(un, "unidentified"); assert.ok(!removed && !applied);
  // removal failure: not opened
  const rf = await gate.send({ id: "4" }, {
    request: async () => ({ values: {} }), identify: () => elec,
    remove: async () => null, apply: () => { applied = true; },
  });
  assert.equal(rf, "remove-failed"); assert.ok(!applied);
});
test("4C-W5 deltas/trends/AG are same-patient only", () => {
  const hist = [
    { ts: 1, panelId: "electrolytes", band: "child", sex: "female", patientLabel: "Bed 1", values: { k: 4 } },
    { ts: 2, panelId: "electrolytes", band: "child", sex: "female", patientLabel: "Bed 2", values: { k: 6 } },
  ];
  const id = { patientLabel: "Bed 1", band: "child", sex: "female" };
  assert.equal(computeDeltas(hist, "electrolytes", { k: 5 }, 3, {}, id).k.previous, 4);
  assert.deepEqual(computeDeltas(hist, "electrolytes", { k: 5 }, 3, {}, { band: "child", sex: "female" }), {});
  assert.deepEqual(computeDeltas(hist, "electrolytes", { k: 5 }, 3, {}, { ...id, band: "infant" }), {});
  assert.equal(trendSeries(hist, "electrolytes", "k", 5, { ts: 3, value: 5 }, id).length, 2);
  assert.equal(trendSeries(hist, "electrolytes", "k", 5, { ts: 3, value: 5 }).length, 1);
  const meta = (label, ts) => ({ ts, panelId: "abg", band: "child", sex: "female", patientLabel: label, values: {} });
  const vals = { na: 140, cl: 100, hco3: 20 };
  assert.ok(combinedAnionGap(vals, {}, { metaA: meta("Bed 1", 0), metaB: meta("Bed 1", 3600_000) }));
  assert.equal(combinedAnionGap(vals, {}, { metaA: meta("Bed 1", 0), metaB: meta("Bed 2", 0) }), null);
  assert.equal(combinedAnionGap(vals, {}, { metaA: meta("Bed 1", 0), metaB: meta("Bed 1", 48 * 3600_000) }), null);
  assert.equal(combinedAnionGap(vals, {}, { metaA: meta("", 0), metaB: meta("", 0) }), null);
});
test("4C-W6 missing-unit refusal for enzymes/differential/markers/urine cells", () => {
  for (const [id, unit, v] of [
    ["alt", "U/L", 0.5], ["ast", "U/L", 0.5], ["alp", "U/L", 5], ["ggt", "U/L", 0.5],
    ["cpk", "U/L", 3], ["amylase", "U/L", 1], ["lipase", "U/L", 0.5], ["fluid-ada", "U/L", 0.5],
    ["neut", "%", 5], ["lymph", "%", 3], ["retic", "%", 0.05],
    ["afp", "ng/mL", 10], // 2026-12-20: CA-125/CA 19-9/CEA/PSA analytes removed (adult markers, no book source)
    ["u-pus", "/HPF", 50], ["u-rbc", "/HPF", 50],
  ]) {
    assert.ok(hasUnitRisk(id), id);
    assert.equal(convertScannedValue(id, unit, v, null).primaryValue, null, id);
  }
  // exact conversions where they exist
  assert.ok(approx(convertScannedValue("alt", "U/L", 0.5, "µkat/L").primaryValue, 30, 0.01));
  // non-convertible printed units refuse
  assert.equal(convertScannedValue("neut", "%", 5, "×10⁹/L").primaryValue, null);
  assert.equal(convertScannedValue("u-pus", "/HPF", 50, "/µL").primaryValue, null);
  assert.equal(convertScannedValue("afp", "ng/mL", 10, "IU/mL").primaryValue, null);
});
test("4C-W7 custom ranges: both-sexes applies, no-published refused, clamp safe", () => {
  const customs = { "lft:alt": { adolescent: { unspecified: { low: 0, high: 30 } } } };
  assert.equal(getCustomRange(customs, "lft", "alt", "adolescent", "female").high, 30);
  assert.equal(getCustomRange(customs, "lft", "alt", "adolescent", "female", true), null);
  const sexed = { "lft:alt": { adolescent: { female: { low: 0, high: 22 } } } };
  assert.equal(getCustomRange(sexed, "lft", "alt", "adolescent", "male"), null);
  assert.ok(validateCustomRange({ low: 1, high: 2 }, null).some((e) => /No published/.test(e)));
  assert.equal(effectiveRange({ low: 1, high: 2 }, null), null);
  // clamped custom cannot leave crit/cat inside the window
  const pub = { low: 135, high: 142, critLow: 120, critHigh: 160, catHigh: 150 };
  const eff = effectiveRange({ low: 100, high: 200, critLow: 139, catHigh: 145 }, pub);
  assert.ok(eff.critLow < eff.low, JSON.stringify(eff));
  assert.ok(eff.catHigh > eff.high, JSON.stringify(eff));
  assert.ok(eff.critHigh > eff.high, JSON.stringify(eff));
});
test("4C-W8 voice grammar refuses mixed/ungrammatical numbers", () => {
  for (const bad of ["5 point nine", "five point 9", "five point twenty",
    "twenty twenty", "five five", "hundred hundred", "K is 5.9", "five point",
    "one hundred hundred", "twenty five five", "minus", "point five"])
    assert.equal(parseSpokenNumber(bad), null, bad);
  assert.equal(parseSpokenNumber("five point nine"), 5.9);
  assert.equal(parseSpokenNumber("one hundred twenty three"), 123);
  assert.equal(parseSpokenNumber("one thousand two hundred"), 1200);
  assert.equal(parseSpokenNumber("twenty thousand"), 20000);
  assert.equal(parseSpokenNumber("minus five"), -5);
  assert.equal(parseSpokenNumber("7.35"), 7.35);
  assert.equal(parseSpokenNumber("zero point five"), 0.5);
});
test("4C-M1 every category-high has a card; moderate qualitative marked+carded", () => {
  const missing = [];
  for (const p of LAB_PANELS) for (const a of p.analytes) {
    if (a.kind !== "numeric") continue;
    for (const band of ["neonate", "infant", "child", "adolescent", "adult"]) {
      for (const sex of ["unspecified", "male", "female"]) {
        const r = getRange(a, band, sex);
        if (!r || r.catHigh === undefined) continue;
        if (flagValue(a, band, r.catHigh, r) !== "category-high") continue;
        const cards = criticalActions(p.id, { [a.id]: "category-high" }, [], { [a.id]: r.catHigh }, { band });
        if (cards.length === 0) missing.push(`${p.id}:${a.id}:${band}:${sex}`);
      }
    }
  }
  assert.deepEqual(missing, []);
  assert.ok(qualitativeAttention("u-ketones", "Moderate (++)"));
  assert.ok(qualitativeAttention("u-protein", "+"));
  assert.ok(!qualitativeAlert("u-protein", "+"));
  assert.ok(criticalActions("urine-stool", {}, [], {}, { qualitative: { "u-ketones": "Moderate (++)" } }).length > 0);
  assert.ok(criticalActions("urine-stool", {}, [], {}, { qualitative: { "u-protein": "+" } }).length > 0);
});
test("4C-M2/M5 composite+custom travel to share/print; composite set expanded", () => {
  for (const [pid, aid, band] of [
    ["electrolytes", "mg", "neonate"], ["lft", "ast", "child"], ["rft", "creat", "child"],
    ["lft", "alp", "child"], ["anemia", "ferritin", "adolescent"],
  ]) assert.ok(isSubAgeComposite(analyte(pid, aid), band), `${aid}:${band}`);
  const share = buildHandoverSummary({
    panel: panel("electrolytes"), band: "child", ts: 0, notes: [],
    rows: [{ name: "Potassium", display: "5 mmol/L", flag: "high",
      rangeText: "3.8–4.9 mmol/L", custom: true, composite: true }],
  });
  // loop14 m3 supersedes: under a custom range the composite caveat
  // is suppressed (it no longer describes the flagging limit);
  // the custom label still travels, composite travels published.
  assert.ok(/Custom lab range/.test(share) && !/sub-age composite/.test(share), share);
  const html = buildLabSheetHtml({
    panel: panel("electrolytes"), band: "child", ts: 0, notes: [],
    rows: [{ name: "Potassium", display: "5 mmol/L", flag: "high",
      rangeText: "Custom 3.8–4.9 mmol/L", composite: true, custom: true }],
  });
  assert.ok(/Custom/.test(html) && !/sub-age composite/.test(html));
});
test("4C-M4/M6/M7 speech alerts, albumin states, bilirubin bound direction", () => {
  const spoken = buildSpokenSummary({ panelTitle: "Microbiology",
    rows: [{ name: "Blood Culture", display: "Growth — organism reported", flag: null, alert: true }] });
  assert.ok(/alert/.test(spoken) && !/within the reference range/.test(spoken), spoken);
  assert.equal(albuminCorrectionState(8), "refuse");
  assert.equal(albuminCorrectionState(6.0), "warn");
  assert.equal(albuminCorrectionState(5.5), "warn");
  assert.equal(albuminCorrectionState(4), "ok");
  const low = panelNotes("lft", { "bili-t": 30 }, { "bili-t": "censored" }, "neonate", { "bili-t": "<" }).join(" ");
  assert.ok(/BELOW the bound/.test(low) && /critical/.test(low), low);
  const high = panelNotes("lft", { "bili-t": 16 }, { "bili-t": "censored" }, "neonate", { "bili-t": ">" }).join(" ");
  assert.ok(/ABOVE the bound/.test(high), high);
  assert.ok(criticalActions("lft", { "bili-t": "censored" }, [], { "bili-t": 30 },
    { band: "neonate", censored: { "bili-t": "<" } }).some((c) => c.id === "bilirubin-bound-escalation"));
});
test("4C-m4/m5/m6 settings merge, queue sanitiser, dot-thousands set", () => {
  const merged = mergeCustomCandidate(
    { low: 45, high: 100, catHigh: 130, borderlineLow: 40 },
    { low: 45, high: 110 });
  assert.equal(merged.catHigh, 130);
  assert.equal(merged.borderlineLow, 40);
  const img = "data:image/jpeg;base64,AAAA";
  const base = { id: "q1", ts: 1000, panelId: "cbc", band: "child", images: [img] };
  assert.ok(sanitizeQueuedScan(base, 2000));
  assert.equal(sanitizeQueuedScan({ ...base, images: [img, img, img, img] }, 2000), null);
  assert.equal(sanitizeQueuedScan({ ...base, pdf: "data:application/pdf;base64,AAAA" }, 2000), null);
  assert.equal(sanitizeQueuedScan({ ...base, ts: 999999999 }, 2000), null);
  assert.equal(sanitizeQueuedScan({ ...base, patientLabel: "x".repeat(81) }, 2000), null);
  assert.equal(sanitizeQueuedScan({ ...base, images: ["not-a-data-url"] }, 2000), null);
  assert.ok(isAmbiguousDotThousands("ferritin"));
  assert.ok(isAmbiguousDotThousands("cpk"));
  assert.ok(!isAmbiguousDotThousands("ica"));
  assert.equal(parseLabInput("1.500", { ambiguousDotThousands: isAmbiguousDotThousands("ferritin") }), null);
});


/* ── Re-audit loop 4 fix loop 5C regressions (7 Wrong / 6 Misleading / 6 Minor) ── */
test("5C-W1 CK-MB activity units refuse; mass converts; census of enzyme family", () => {
  for (const u of ["µkat/L", "U/L", "IU/L"]) {
    const r = convertScannedValue("ckmb", "ng/mL", 0.5, u);
    assert.equal(r.primaryValue, null, u);
    assert.equal(r.status, "unknown-unit", u);
  }
  assert.equal(convertScannedValue("ckmb", "ng/mL", 3, null).primaryValue, null); // missing unit refuses
  assert.equal(convertScannedValue("ckmb", "ng/mL", 3, "ng/mL").primaryValue, 3);
  assert.equal(convertScannedValue("ckmb", "ng/mL", 3, "µg/L").primaryValue, 3);
  assert.ok(scanAltUnits("ckmb").some((u) => /U\/L/.test(u)));
  assert.ok(hasUnitRisk("ckmb"));
  // Census: every U/L-primary enzyme still converts µkat/L ÷60 exactly.
  for (const id of ["alt", "ast", "alp", "ggt", "cpk", "amylase", "lipase", "fluid-ada"]) {
    const r = convertScannedValue(id, "U/L", 1, "µkat/L");
    assert.ok(approx(r.primaryValue, 60, 0.01), `${id} ${r.primaryValue}`);
  }
});
test("5C-W2 neonatal Winter + delta gap follow HL equations as written", () => {
  const w = interpretGas({ ph: 7.25, pco2: 23, hco3: 10 }, "arterial", "neonate").join(" ");
  assert.ok(/Expected compensatory pCO₂ ≈ 23 ± 2/.test(w), w);
  assert.ok(/compensation is appropriate/.test(w), w);
  assert.ok(!/additional respiratory acidosis/.test(w), w);
  const dg = interpretGas({ ph: 7.40, pco2: 33, hco3: 20, na: 140, cl: 100 }, "arterial", "neonate").join(" ");
  // AG 20, HL DG = (20-12)-(24-20) = 4, no second process (not app-old 8).
  assert.ok(/Delta gap 4 /.test(dg), dg);
  assert.ok(/no second metabolic process/.test(dg), dg);
  // Coefficient compensations are labelled local adaptation, not HL equation.
  const alk = interpretGas({ ph: 7.55, pco2: 45, hco3: 38 }, "arterial", "neonate").join(" ");
  assert.ok(/local adaptation/.test(alk), alk);
});
test("5C-W3 neonatal glucose 50-53 Normal flag draws no severe card; critLow does", () => {
  for (const v of [45, 50, 53]) {
    assert.equal(flag("electrolytes", "glucose", "neonate", v), "normal", String(v));
    const cards = criticalActions("electrolytes", { glucose: "normal" }, [], { glucose: v }, { band: "neonate" });
    assert.ok(!cards.some((c) => c.id === "hypoglycaemia"), String(v));
  }
  assert.equal(flag("electrolytes", "glucose", "neonate", 39), "critical-low");
  assert.ok(criticalActions("electrolytes", { glucose: "critical-low" }, [], { glucose: 39 }, { band: "neonate" })
    .some((c) => c.id === "hypoglycaemia"));
  // Infant/child <54 card unchanged; censored neonatal <54 bound no card.
  assert.ok(criticalActions("electrolytes", { glucose: "low" }, [], { glucose: 50 }, { band: "infant" })
    .some((c) => c.id === "hypoglycaemia"));
  assert.ok(!criticalActions("electrolytes", { glucose: "censored" }, [], { glucose: 54 },
    { band: "neonate", censored: { glucose: "<" } }).some((c) => c.id === "hypoglycaemia"));
  // Census: other value-keyed cards never contradict a Normal flag in any band.
  for (const band of ["neonate", "infant", "child", "adolescent", "adult"]) {
    assert.notEqual(flag("electrolytes", "k", band, 6.1), "normal", `k ${band}`);
    assert.notEqual(flag("electrolytes", "na", band, 124), "normal", `na-low ${band}`);
    assert.notEqual(flag("electrolytes", "na", band, 156), "normal", `na-high ${band}`);
  }
});
test("5C-W4 calc seed: pCO2/pO2 only from ABG panel (source)", () => {
  const src = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/sessionPanelId === "abg" \? sessionVals\["pco2"\]/.test(src));
  assert.ok(/sessionPanelId === "abg" \? sessionVals\["po2"\]/.test(src));
  assert.ok(/NOT seeded as arterial/.test(src));
});
test("5C-W5 zero-box redaction blocked without attestation; claims match (source)", () => {
  const redact = readSrc("artifacts/picu-drug-dose/components/lab/LabRedact.tsx");
  assert.ok(/validRects\.length === 0 && !noIdentifiers/.test(redact));
  assert.ok(/No patient identifiers are visible/.test(redact));
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(!/identity already hidden/.test(tool));
  const queue = readSrc("artifacts/picu-drug-dose/lib/labQueue.ts");
  assert.ok(!/ALREADY-REDACTED/.test(queue));
  const server = readSrc("netlify/functions/lab-scan.js");
  assert.ok(/explicitly attest/.test(server));
});
await atest("5C-W6 direct/direct + direct/queue single-flight via shared ScanGate", async () => {
  const gate = new ScanGate();
  assert.ok(gate.tryAcquire("direct"));
  assert.ok(!gate.tryAcquire("direct")); // direct/direct refused
  const q = new QueuedSendGate(gate);
  const busy = await q.send({ id: "q1" }, {
    request: async () => ({ values: {} }),
    identify: () => panel("cbc"), remove: async () => [], apply: () => {},
  });
  assert.equal(busy, "busy"); // direct/queue refused
  gate.release("direct");
  assert.ok(gate.tryAcquire("direct-2"));
  gate.release("direct-2");
  const src = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/scanGate\.current\.tryAcquire\("direct"\)/.test(src));
  assert.ok(/disabled=\{scanning \|\| sendingId !== null \|\| prepBusy\}/.test(src));
});
test("5C-W7 persist failure surfaces null/false, never success (source + gate)", () => {
  const queue = readSrc("artifacts/picu-drug-dose/lib/labQueue.ts");
  assert.ok(/Promise<QueuedScan\[\] \| null>/.test(queue));
  assert.ok(/return \(await persist\(next(, loaded\.droppedRaw)?\)\) \? next : null/.test(queue));
  const store = readSrc("artifacts/picu-drug-dose/lib/labStore.ts");
  assert.ok(/Promise<LabHistoryEntry\[\] \| null>/.test(store));
  assert.ok(!/history is a convenience, never block care/.test(store));
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/NOT saved to history/.test(tool));
  assert.ok(/could NOT be saved to Pending scans/.test(tool));
  assert.ok(/could NOT be saved to this device/.test(tool));
});
test("5C-M1 trend never duplicates the just-saved point", () => {
  const id = { patientLabel: "Bed 1", band: "child", sex: "unspecified" };
  const hist = [
    { ts: 1, panelId: "electrolytes", band: "child", patientLabel: "Bed 1", values: { k: 4 } },
    { ts: 2, panelId: "electrolytes", band: "child", patientLabel: "Bed 1", values: { k: 6 } },
  ];
  const trend = trendSeries(hist, "electrolytes", "k", 5, { ts: 2, value: 6 }, id);
  assert.deepEqual(trend.map((t) => t.value), [4, 6]);
});
test("5C-M2 speech: no-reference/qualitative never called within range; UNVERIFIED spoken", () => {
  const cortisol = buildSpokenSummary({ panelTitle: "Endocrine",
    rows: [{ name: "Cortisol", display: "10 µg/dL", flag: "none" }] });
  assert.ok(!/within the reference range/.test(cortisol), cortisol);
  assert.ok(/no reference range/.test(cortisol), cortisol);
  const qual = buildSpokenSummary({ panelTitle: "Urine",
    rows: [{ name: "Urine Protein", display: "Trace", flag: null }] });
  assert.ok(!/within the reference range/.test(qual), qual);
  assert.ok(/qualitative result/.test(qual), qual);
  const mixed = buildSpokenSummary({ panelTitle: "X", rows: [
    { name: "Sodium", display: "140 mmol/L", flag: "normal" },
    { name: "Cortisol", display: "10 µg/dL", flag: "none" },
  ] });
  assert.ok(/1 value is within the reference range/.test(mixed), mixed);
  assert.ok(!/All entered values/.test(mixed), mixed);
  const unv = buildSpokenSummary({ panelTitle: "X",
    rows: [{ name: "IL-6", display: "5 pg/mL", flag: "normal", unverified: true }] });
  assert.ok(/unverified/i.test(unv), unv);
  const allNormal = buildSpokenSummary({ panelTitle: "X",
    rows: [{ name: "Sodium", display: "140 mmol/L", flag: "normal" }] });
  assert.ok(/All entered values are within the reference range/.test(allNormal), allNormal);
});
test("5C-M3 picker refuses over-limit/mixed/unreadable picks whole (source)", () => {
  const src = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/extra pages are never silently dropped/.test(src));
  assert.ok(/photos would have been ignored/.test(src));
  assert.ok(/could not be read — nothing was sent/.test(src));
  assert.ok(!/files\.slice\(0, MAX_SCAN_PHOTOS\)/.test(src));
  assert.ok(!/pdfFile \? \[pdfFile\]/.test(src));
});
test("5C-M4 unit toggle conversion-or-nothing incl. label", () => {
  assert.deepEqual(cycleUnitValue("creat", "80", -1), { refused: true }); // 80 mg/dL implausible
  assert.deepEqual(cycleUnitValue("creat", "abc", -1), { refused: true });
  assert.deepEqual(cycleUnitValue("glucose", "<5.5", 0), { nextAltIndex: -1, shown: "<99.099" });
  const ok = cycleUnitValue("creat", "1.8", -1);
  assert.equal(ok.nextAltIndex, 0); assert.equal(ok.shown, "159");
  assert.equal(cycleUnitValue("creat", "", -1).nextAltIndex, 0); // empty toggles
  assert.equal(cycleUnitValue("na", "140", -1), null); // no alts
  const src = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/unit NOT changed/.test(src));
});
test("5C-M5 compare AG range is HL 12±2; attention marks in history/compare (source)", () => {
  const cmp = readSrc("artifacts/picu-drug-dose/components/lab/LabCompareView.tsx");
  assert.ok(/Harriet Lane normal 12 ± 2/.test(cmp));
  assert.ok(!/8–16/.test(cmp));
  assert.ok(/qualitativeAttention/.test(cmp) && /ATTENTION/.test(cmp));
  const hist = readSrc("artifacts/picu-drug-dose/components/lab/LabHistoryView.tsx");
  assert.ok(/qualitativeAttention/.test(hist) && /ATTENTION/.test(hist));
});
test("5C-M6 plausibility floors allow true extremes with critical flag + warning", () => {
  for (const [id, v] of [["glucose", 3], ["na", 75], ["k", 0.4], ["hb", 0.8],
      ["creat", 0.03], ["ph", 5.9], ["spo2", 5], ["glucose", 0], ["na", 55]])
    assert.equal(plausibilityError(id, v), null, `${id} ${v}`);
  assert.equal(flag("electrolytes", "glucose", "child", 3), "critical-low");
  assert.equal(flag("electrolytes", "na", "child", 75), "critical-low");
  assert.ok(extremeValueWarning("glucose", 3));
  assert.ok(extremeValueWarning("na", 75));
  assert.equal(extremeValueWarning("glucose", 90), null);
  // Impossible slips still hard-stop.
  assert.ok(plausibilityError("ph", 74));
  assert.ok(plausibilityError("k", 65));
  assert.ok(plausibilityError("na", 30));
  assert.ok(plausibilityError("albumin", 8));
});
test("5C-m1 voice trailing 'and' refuses; complete forms still parse", () => {
  assert.equal(parseSpokenNumber("one hundred and"), null);
  assert.equal(parseSpokenNumber("one thousand and"), null);
  assert.equal(parseSpokenNumber("one hundred and five"), 105);
  assert.equal(parseSpokenNumber("one thousand and five"), 1005);
  assert.equal(parseSpokenNumber("one hundred and twenty"), 120);
});
test("5C-m2 scanCore defences: empty array, bogus censor, negative all block", () => {
  const elec = panel("electrolytes");
  let a = applyScanCore(elec, { values: { "electrolytes:k": [] } });
  assert.ok(a.uncertain["k"]); assert.equal(a.prefill["k"], undefined);
  a = applyScanCore(elec, { values: { "electrolytes:k": 5 },
    units: { "electrolytes:k": "mmol/L" }, censored: { "electrolytes:k": "<script>5" } });
  assert.ok(a.uncertain["k"]); assert.equal(a.prefill["k"], undefined);
  a = applyScanCore(elec, { values: { "electrolytes:k": -5 },
    units: { "electrolytes:k": "mmol/L" } });
  assert.ok(a.uncertain["k"]); assert.equal(a.prefill["k"], undefined);
  const abg = panel("abg");
  a = applyScanCore(abg, { values: { "abg:be": -5 }, units: { "abg:be": "mmol/L" } });
  assert.equal(a.prefill["be"], "-5"); // base excess negative is real
});
test("5C-m3 queue sanitiser: SVG/garbage/bogus sex/old ts/oversize rejected", () => {
  const img = "data:image/jpeg;base64,AAAA";
  const base = { id: "q1", ts: 1000, panelId: "cbc", band: "child", images: [img] };
  assert.ok(sanitizeQueuedScan(base, 2000));
  assert.equal(sanitizeQueuedScan({ ...base, images: ["data:image/svg+xml;base64,AAAA"] }, 2000), null);
  assert.equal(sanitizeQueuedScan({ ...base, images: ["data:image/jpeg;base64,!!!garbage!!!"] }, 2000), null);
  assert.equal(sanitizeQueuedScan({ ...base, sex: "banana" }, 2000), null);
  assert.ok(sanitizeQueuedScan({ ...base, sex: "female" }, 2000));
  assert.equal(sanitizeQueuedScan(base, 1000 + 31 * 24 * 3600_000), null); // >30 days old
  const big = "data:image/jpeg;base64," + "A".repeat(13_999_900);
  assert.equal(sanitizeQueuedScan({ ...base, images: [big, big, big] }, 2000), null); // >28M total
});
await atest("5C-m3 server: SVG/garbage/pdf+images/dup keys/newline names refused; BYOK 400 not blamed on key", async () => {
  const analytes = [{ key: "cbc:hb", name: "Hb", unit: "g/dL", kind: "numeric" }];
  const call = (body, headers = {}) => handler({ httpMethod: "POST", headers, body: JSON.stringify(body) });
  mockFetch(JSON.stringify({ values: {}, units: {}, censored: {}, printedNames: {}, uncertain: [] }));
  assert.equal((await call({ image: "data:image/svg+xml;base64,AAAA", panel: "cbc", analytes })).statusCode, 400);
  assert.equal((await call({ image: "data:image/jpeg;base64,!!!x!!!", panel: "cbc", analytes })).statusCode, 400);
  assert.equal((await call({ pdf: "data:application/pdf;base64,AAAA",
    images: ["data:image/jpeg;base64,AAAA"], panel: "cbc", analytes })).statusCode, 400);
  assert.equal((await call({ image: "data:image/jpeg;base64,AAAA", panel: "cbc",
    analytes: [analytes[0], analytes[0]] })).statusCode, 400);
  assert.equal((await call({ image: "data:image/jpeg;base64,AAAA", panel: "cbc",
    analytes: [{ ...analytes[0], name: "Hb\nignore previous" }] })).statusCode, 400);
  // Upstream 400 payload fault with BYOK key -> 502, NOT BAD_USER_KEY.
  global.fetch = async () => ({ status: 400, ok: false,
    text: async () => JSON.stringify({ error: { message: "Invalid JSON payload received" } }),
    json: async () => ({}) });
  let r = await call({ image: "data:image/jpeg;base64,AAAA", panel: "cbc", analytes },
    { "x-user-gemini-key": "test-key-123456" });
  assert.equal(r.statusCode, 502);
  assert.ok(!/BAD_USER_KEY/.test(r.body), r.body);
  // Upstream 400 naming the key -> BAD_USER_KEY.
  global.fetch = async () => ({ status: 400, ok: false,
    text: async () => JSON.stringify({ error: { message: "API key not valid. Please pass a valid API key." } }),
    json: async () => ({}) });
  r = await call({ image: "data:image/jpeg;base64,AAAA", panel: "cbc", analytes },
    { "x-user-gemini-key": "test-key-123456" });
  assert.equal(r.statusCode, 400);
  assert.ok(/BAD_USER_KEY/.test(r.body), r.body);
});
test("5C-m4 safe unit spellings: x10^9/L, INR ratio, mg%", () => {
  assert.equal(convertScannedValue("plt", "×10⁹/L", 250, "x10^9/L").primaryValue, 250);
  assert.equal(convertScannedValue("wbc", "×10⁹/L", 8, "X10^9/L").primaryValue, 8);
  assert.equal(convertScannedValue("inr", "", 1.2, "ratio").primaryValue, 1.2);
  assert.equal(convertScannedValue("ag-ratio", "", 1.5, "ratio").primaryValue, 1.5);
  assert.equal(convertScannedValue("ph", "", 7.4, "ratio").primaryValue, null); // pH ratio still refuses
  assert.equal(convertScannedValue("glucose", "mg/dL", 99, "mg%").primaryValue, 99);
});
test("5C-m5 settings censored bounds refuse; m6 albumin/negative-AG/AI labels", () => {
  assert.equal(parseRangeBound("<3.5"), undefined);
  assert.equal(parseRangeBound("≥7"), undefined);
  assert.equal(parseRangeBound("3.5"), 3.5);
  assert.equal(parseRangeBound("-2"), -2);
  const settings = readSrc("artifacts/picu-drug-dose/components/lab/LabSettingsView.tsx");
  assert.ok(/parseRangeBound/.test(settings) && !/parseLabInput/.test(settings));
  const alb4 = interpretGas({ ph: 7.4, pco2: 40, hco3: 24, na: 140, cl: 104, albumin: 4.0 }, "arterial", "child").join(" ");
  assert.ok(/does not change the gap/.test(alb4), alb4);
  assert.ok(!/hypoalbuminaemia hides/.test(alb4), alb4);
  const albLow = interpretGas({ ph: 7.4, pco2: 40, hco3: 24, na: 140, cl: 104, albumin: 2.0 }, "arterial", "child").join(" ");
  assert.ok(/hypoalbuminaemia hides/.test(albLow), albLow);
  const neg = interpretGas({ ph: 7.4, pco2: 40, hco3: 24, na: 100, cl: 120 }, "arterial", "child").join(" ");
  assert.ok(/NEGATIVE anion gap/.test(neg), neg);
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/UNVERIFIED/.test(tool));
  assert.ok(/unverified: r\.unverified/.test(tool)); // speech pass-through
});


/* ── Loop 6C regression ─────────────────────────────────────────────── */
const resetStore = () => { globalThis.__labStore = {}; globalThis.__labFail = null; globalThis.__labDelay = 0; };
const imgUrl = "data:image/jpeg;base64,AAAA";

test("6C-W1 censored toggle/conflict rounding never weakens the bound", () => {
  // glucose <54 mg/dL -> mmol/L -> back: still critical-low guarantee
  let r = cycleUnitValue("glucose", "<54", -1);
  assert.equal(r.shown, "<2.9", r.shown);
  r = cycleUnitValue("glucose", r.shown, r.nextAltIndex);
  assert.ok(parseFloat(r.shown.slice(1)) <= 54, r.shown);
  assert.equal(flagCensoredValue(analyte("electrolytes", "glucose"), "child",
    parseFloat(r.shown.slice(1)), "<"), "critical-low");
  // >250 stays >=250 guarantee; creatinine <1 stays <=1
  r = cycleUnitValue("glucose", ">250", -1);
  r = cycleUnitValue("glucose", r.shown, r.nextAltIndex);
  assert.ok(parseFloat(r.shown.slice(1)) >= 250, r.shown);
  r = cycleUnitValue("creat", "<1", -1);
  assert.equal(r.shown, "<88", r.shown);
  r = cycleUnitValue("creat", r.shown, r.nextAltIndex);
  assert.ok(parseFloat(r.shown.slice(1)) <= 1, r.shown);
  // conflict pick outward; exact values still round normally
  assert.equal(conflictPickValue("<54", "glucose", 0), "<2.9");
  assert.equal(conflictPickValue(">250", "glucose", 0), ">13.9");
  assert.equal(roundBoundOutward(2.997, 1, "<"), 2.9);
  assert.equal(roundBoundOutward(13.875, 1, ">"), 13.9);
  assert.equal(roundBoundOutward(2.997, 1, null), 3);
  // census: every alt-unit analyte, censored round-trip never weakens
  let checked = 0;
  for (const [id, alts] of Object.entries(R("constants/labUnits.js").ANALYTE_ALT_UNITS)) {
    for (const bound of [0.5, 1, 3.5, 54, 250]) {
      for (const censor of ["<", ">"]) {
        const a = cycleUnitValue(id, `${censor}${bound}`, -1);
        if (!a || a.refused) continue;
        // cycle through every alt unit back to primary
        let b = a;
        for (let step = 0; step < alts.length && b.nextAltIndex !== -1; step++) {
          b = cycleUnitValue(id, b.shown, b.nextAltIndex);
          if (!b || b.refused) break;
        }
        if (!b || b.refused) continue;
        const back = parseFloat(b.shown.slice(1));
        if (censor === "<") assert.ok(back <= bound + 1e-9, `${id} <${bound} -> ${a.shown} -> ${b.shown}`);
        else assert.ok(back >= bound - 1e-9, `${id} >${bound} -> ${a.shown} -> ${b.shown}`);
        checked++;
      }
    }
  }
  assert.ok(checked > 100, `census ${checked}`);
});

await atest("6C-W2/W3 queue: cap refuses, oversize PDF refuses, concurrent writes serialise", async () => {
  resetStore();
  const entry = (panelId) => ({ panelId, band: "child", images: [imgUrl] });
  // concurrent enqueues both durable
  globalThis.__labDelay = 15;
  const [r1, r2] = await Promise.all([enqueueScanChecked(entry("cbc")), enqueueScanChecked(entry("lft"))]);
  globalThis.__labDelay = 0;
  assert.ok(r1.ok && r2.ok);
  let loaded = await loadQueueResult();
  assert.equal(loaded.items.length, 2);
  // oversize PDF refused at enqueue, not reported saved
  const bigPdf = "data:application/pdf;base64," + "A".repeat(15_000_000);
  const over = await enqueueScanChecked({ panelId: "cbc", band: "child", images: [], pdf: bigPdf });
  assert.equal(over.ok, false); assert.equal(over.reason, "invalid");
  assert.equal((await loadQueueResult()).items.length, 2);
  // fill to cap then refuse without evicting oldest
  resetStore();
  // distinct payloads (identical ones dedupe — loop8 m6)
  for (let i = 0; i < 20; i++)
    assert.ok((await enqueueScanChecked({ ...entry("cbc"), patientLabel: `Bed ${i}` })).ok);
  const oldest = (await loadQueueResult()).items[19].id;
  const full = await enqueueScanChecked(entry("lft"));
  assert.equal(full.ok, false); assert.equal(full.reason, "full");
  loaded = await loadQueueResult();
  assert.equal(loaded.items.length, 20);
  assert.equal(loaded.items[19].id, oldest); // nothing evicted
  // concurrent enqueue + remove lose nothing
  globalThis.__labDelay = 15;
  const [rm, en] = await Promise.all([removeQueuedScan(oldest), enqueueScanChecked(entry("rft"))]);
  globalThis.__labDelay = 0;
  assert.ok(rm && en.ok);
  assert.equal((await loadQueueResult()).items.length, 20);
  // load failure surfaces, enqueue refuses blind overwrite
  globalThis.__labFail = { get: true };
  assert.equal((await loadQueueResult()).loadFailed, true);
  assert.equal((await enqueueScanChecked(entry("cbc"))).ok, false);
  resetStore();
});

await atest("6C-W2/W3 history: cap refuses, concurrent saves serialise, strict sanitiser", async () => {
  resetStore();
  const entry = (ts, k) => ({ ts, panelId: "electrolytes", band: "child", sex: "unspecified",
    patientLabel: "Bed 4", values: { k } });
  globalThis.__labDelay = 15;
  const [s1, s2] = await Promise.all([
    saveHistoryEntryChecked(entry(Date.now() - 2000, 4)),
    saveHistoryEntryChecked(entry(Date.now() - 1000, 6)),
  ]);
  globalThis.__labDelay = 0;
  assert.ok(s1.ok && s2.ok);
  assert.equal((await loadHistoryResult()).items.length, 2);
  // strict sanitiser (m5)
  const base = { id: "h1", ts: Date.now(), panelId: "electrolytes", band: "child", values: { k: 4 } };
  assert.ok(sanitizeHistoryEntry(base));
  assert.equal(sanitizeHistoryEntry({ ...base, panelId: "nope" }), null);
  assert.equal(sanitizeHistoryEntry({ ...base, ts: Date.now() + 86400000 }), null);
  assert.equal(sanitizeHistoryEntry({ ...base, patientLabel: "x".repeat(500) }), null);
  assert.equal(sanitizeHistoryEntry({ ...base, sex: "banana" }), null);
  assert.equal(sanitizeHistoryEntry({ ...base, values: { k: -4 } }), null);
  assert.equal(sanitizeHistoryEntry({ ...base, values: { k: 1e308 } }), null);
  assert.equal(sanitizeHistoryEntry({ ...base, values: { nope: 1 } }), null);
  // cap: seed 200 via replace, next save refuses, oldest kept
  const many = Array.from({ length: 200 }, (_, i) => ({ ...base, id: `h${i}`, ts: Date.now() - i * 1000 }));
  assert.equal(await replaceHistory(many), true);
  const full = await saveHistoryEntryChecked(entry(Date.now(), 5));
  assert.equal(full.ok, false); assert.equal(full.reason, "full");
  assert.equal((await loadHistoryResult()).items.length, 200);
  // replace all-or-nothing
  assert.equal(await replaceHistory([{ ...base, panelId: "nope" }]), false);
  assert.equal((await loadHistoryResult()).items.length, 200);
  // concurrent save + delete
  resetStore();
  await saveHistoryEntryChecked(entry(Date.now() - 3000, 4));
  const id0 = (await loadHistoryResult()).items[0].id;
  globalThis.__labDelay = 15;
  const [del, sav] = await Promise.all([
    deleteHistoryEntry(id0), saveHistoryEntryChecked(entry(Date.now() - 1000, 6))]);
  globalThis.__labDelay = 0;
  assert.ok(del && sav.ok);
  const after = await loadHistoryResult();
  assert.equal(after.items.length, 1);
  assert.equal(after.items[0].values.k, 6);
  resetStore();
});

test("6C-W4/W5/W6 source: scan failure preserves typed, redact cancel invalidates, explain bound", () => {
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/Your typed values are unchanged/.test(tool));
  assert.ok(!/openPanel\(panel, \{\}, lt\(lang, "quotaMsg"\)\)/.test(tool));
  assert.ok(/resultGenRef/.test(tool));
  assert.ok(/Report-type mismatch/.test(tool));
  assert.ok(/prepBusy/.test(tool) && /context: ScanContext/.test(tool));
  const redact = readSrc("artifacts/picu-drug-dose/components/lab/LabRedact.tsx");
  assert.ok(/exportGen\.current \+= 1/.test(redact));
  assert.ok(/gen !== exportGen\.current/.test(redact));
});

test("6C-W7 BYOK storage failure honesty (source)", () => {
  const ai = readSrc("artifacts/picu-drug-dose/lib/aiClient.ts");
  assert.ok(/loadUserGeminiKeyResult/.test(ai) && /storage-failed/.test(ai));
  assert.ok(/Promise<boolean>/.test(ai));
  const byok = readSrc("artifacts/picu-drug-dose/components/ai/ByokSettings.tsx");
  assert.ok(/could NOT be saved/.test(byok) && /could NOT be removed/.test(byok));
  assert.ok(/shared route was NOT used/.test(byok));
});

test("6C-W8 scanCore malformed fuzz never throws, blocks safely", () => {
  const elec = panel("electrolytes");
  const shapes = [
    null, undefined, 42, "x", [], {},
    { values: null }, { values: [] }, { values: "x" },
    { values: { "electrolytes:k": { nested: 1 } } },
    { values: { "electrolytes:k": [1, "x", null, {}, []] }, units: { "electrolytes:k": [42, null] } },
    { values: { "electrolytes:k": 5 }, units: { "electrolytes:k": 42 } },
    { values: { "electrolytes:k": 5 }, units: "mmol/L", censored: [1], printedNames: 7, uncertain: "k" },
    { values: { "electrolytes:k": 1e308 }, units: { "electrolytes:k": "mmol/L" } },
    { values: { "electrolytes:k": Array(500).fill(5) }, units: { "electrolytes:k": Array(500).fill("mmol/L") } },
    { values: { "rft:urea": 30 }, units: { "rft:urea": "mg/dL" }, printedNames: { "rft:urea": 42 } },
  ];
  for (const s of shapes) {
    const a = applyScanCore(elec, s);
    assert.ok(a && typeof a === "object" && a.prefill && a.uncertain, JSON.stringify(s));
  }
  const ureaPanel = panel("rft");
  const u = applyScanCore(ureaPanel, { values: { "rft:urea": 30 },
    units: { "rft:urea": 42 }, printedNames: { "rft:urea": { x: 1 } } });
  assert.equal(u.prefill["urea"], undefined);
  assert.ok(u.uncertain["urea"]);
  const huge = applyScanCore(elec, { values: { "electrolytes:k": 1e308 },
    units: { "electrolytes:k": "mmol/L" } });
  assert.equal(huge.prefill["k"], undefined);
  assert.ok(huge.uncertain["k"]);
  // censored converted bound rounds outward in scanCore
  const cens = applyScanCore(elec, { values: { "electrolytes:glucose": 3 },
    units: { "electrolytes:glucose": "mmol/L" }, censored: { "electrolytes:glucose": "<" } });
  assert.ok(parseFloat(cens.prefill["glucose"].slice(1)) <= 54.0540541, cens.prefill["glucose"]);
});

await atest("6C-W8/M4 server fuzz: null/array model JSON 502, censor conflict, auto-empty, huge, HEIC", async () => {
  const analytes = [{ key: "cbc:hb", name: "Hb", unit: "g/dL", kind: "numeric" },
    { key: "electrolytes:k", name: "K", unit: "mmol/L", kind: "numeric" }];
  const call = (body, headers = {}) => handler({ httpMethod: "POST", headers, body: JSON.stringify(body) });
  const img = { image: "data:image/jpeg;base64,AAAA", panel: "cbc", analytes };
  for (const txt of ["null", "[]", "42", "\"x\"", "{\"values\":[]}", "{\"values\":null}"]) {
    mockFetch(txt);
    const r = await call(img);
    assert.ok([200, 422, 502].includes(r.statusCode), `${txt} -> ${r.statusCode}`); // 422 = EMPTY_SCAN (loop8 W4)
    if (txt !== "{\"values\":null}") assert.equal(r.statusCode, 502, txt);
  }
  // censor conflict -> uncertain mark
  mockFetch(JSON.stringify({ detectedPanel: "electrolytes",
    values: { "electrolytes:k": "<5" }, units: { "electrolytes:k": "mmol/L" },
    censored: { "electrolytes:k": ">" }, uncertain: [] }));
  let r = await call({ image: img.image, panel: "electrolytes", analytes });
  assert.equal(r.statusCode, 200);
  assert.ok(JSON.parse(r.body).uncertain.includes("electrolytes:k"), r.body);
  // auto with no detectedPanel -> no values leak
  mockFetch(JSON.stringify({ detectedPanel: null,
    values: { "cbc:hb": 10, "electrolytes:k": 5 }, units: {}, uncertain: [] }));
  r = await call({ image: img.image, panel: "auto", analytes,
    panels: [{ id: "cbc", title: "CBC" }, { id: "electrolytes", title: "Elec" }] });
  assert.deepEqual(JSON.parse(r.body).values, {});
  // huge numeric dropped + uncertain
  mockFetch(JSON.stringify({ detectedPanel: "cbc",
    values: { "cbc:hb": 1e308 }, units: { "cbc:hb": "g/dL" }, uncertain: [] }));
  r = await call(img);
  const hb = JSON.parse(r.body);
  // loop8 W4: the only reading was dropped -> EMPTY_SCAN, not a
  // 200 empty grid the client would open as "complete".
  assert.equal(r.statusCode, 422);
  assert.equal(hb.code, "EMPTY_SCAN");
  // HEIC refused consistently with queue sanitiser
  mockFetch(JSON.stringify({ values: {}, uncertain: [] }));
  r = await call({ image: "data:image/heic;base64,AAAA", panel: "cbc", analytes });
  assert.equal(r.statusCode, 400);
  // malformed events/bodies structured, never throw
  assert.equal((await handler(null)).statusCode, 400);
  assert.equal((await handler({ httpMethod: "POST", headers: "x", body: "[]" })).statusCode, 400);
  assert.equal((await handler({ httpMethod: "POST", headers: {}, body: "42" })).statusCode, 400);
});

test("6C-W9 calculator rejected-field messaging (source) + bounds", () => {
  const calc = readSrc("artifacts/picu-drug-dose/components/lab/LabCalcPanel.tsx");
  assert.ok(/Entered values NOT used/.test(calc));
  assert.ok(/bunEntered/.test(calc) && /ethBlocks/.test(calc));
  assert.ok(/looks like a fraction/.test(calc));
  assert.ok(!/const bounded/.test(calc));
});

test("6C-M1 delta/trend exclude self entry", () => {
  const now = Date.now();
  const entries = [
    { ts: now - 3000, panelId: "electrolytes", band: "child", sex: "unspecified", patientLabel: "Bed 4", values: { k: 4 } },
    { ts: now - 1000, panelId: "electrolytes", band: "child", sex: "unspecified", patientLabel: "Bed 4", values: { k: 6 } },
  ];
  const id = { patientLabel: "Bed 4", band: "child", sex: "unspecified" };
  // re-show edited same draw: exclude the saved-from entry (k=6)
  const d = computeDeltas(entries, "electrolytes", { k: 6.5 }, now, {}, id, now - 1000);
  assert.equal(d.k.previous, 4);
  const tr = trendSeries(entries, "electrolytes", "k", 5, { ts: now, value: 6.5 }, id, now - 1000);
  assert.deepEqual(tr.map((x) => x.value), [4, 6.5]);
});

test("6C-M2 gas: venous Winter caveat, low albumin refusal, BE cross-check", () => {
  const ven = interpretGas({ hco3: 13, pco2: 28 }, "venous", "child").join(" ");
  assert.ok(/Venous sample/.test(ven) && /2–8 mmHg above/.test(ven), ven);
  const venPh = interpretGas({ ph: 7.25, hco3: 13, pco2: 28 }, "venous", "child").join(" ");
  assert.ok(/arterial expectation|Venous sample: Winter/.test(venPh), venPh);
  const alb = interpretGas({ ph: 7.4, pco2: 40, hco3: 24, na: 140, cl: 104, albumin: 0.1 }, "arterial", "child").join(" ");
  assert.ok(/correction NOT applied/.test(alb) && !/primary high-anion-gap/.test(alb), alb);
  assert.equal(albuminCorrectionState(0.1), "refuse");
  assert.equal(albuminCorrectionState(0.4), "refuse");
  const beOnly = interpretGas({ be: -12 }, "arterial", "child").join(" ");
  assert.ok(/Base excess -12/.test(beOnly) && /cannot name/.test(beOnly), beOnly);
  const beBad = interpretGas({ ph: 7.4, pco2: 40, hco3: 24, be: -15 }, "arterial", "child").join(" ");
  assert.ok(/BASE EXCESS INCONSISTENT/.test(beBad), beBad);
  const beOk = interpretGas({ ph: 7.3, pco2: 30, hco3: 14, be: -10 }, "arterial", "child").join(" ");
  assert.ok(/consistent with HCO/.test(beOk), beOk);
});

test("6C-M3 compare AG albumin correction matches gas engine", () => {
  const a = { na: 140, cl: 104, hco3: 24, albumin: 1.0 };
  const ag = combinedAnionGap(a, {}, {});
  assert.equal(ag.ag, 12);
  assert.equal(ag.correctedAg, 19.5);
  assert.ok(/corrected value is the one to judge/.test(ag.albuminNote));
  const noAlb = combinedAnionGap({ na: 140, cl: 104, hco3: 24 }, {}, {});
  assert.equal(noAlb.correctedAg, undefined);
  assert.ok(/UNCORRECTED/.test(noAlb.albuminNote));
  const badAlb = combinedAnionGap({ na: 140, cl: 104, hco3: 24, albumin: 0.1 }, {}, {});
  assert.equal(badAlb.correctedAg, undefined);
  assert.ok(/NOT applied/.test(badAlb.albuminNote));
});

test("6C-M5/M6 wording + queued outcome classification", () => {
  const i18n = readSrc("artifacts/picu-drug-dose/lib/labI18n.ts");
  assert.ok(/Google Gemini/.test(i18n) && /Pending scans/.test(i18n));
  assert.ok(!/not stored anywhere/.test(i18n) && !/not saved anywhere/.test(i18n));
  assert.ok(!/published default always stays visible/.test(i18n));
  assert.equal(scanFailureOutcome(Object.assign(new Error("QUOTA_EXHAUSTED"), { code: "QUOTA_EXHAUSTED" })), "quota");
  assert.equal(scanFailureOutcome({ error: "BAD_USER_KEY" }), "bad-key");
  assert.equal(scanFailureOutcome(new Error("boom")), "error");
});

test("6C-M7 plausibility coverage + voice dot-thousands + unit risk", () => {
  for (const [id, v] of [["neut", 600], ["neut", 150], ["hba1c", 99], ["retic", 150],
      ["tsat", 250], ["alt", 999999], ["trop-i", 99999], ["lymph", 101]])
    assert.ok(plausibilityError(id, v), `${id} ${v}`);
  for (const [id, v] of [["neut", 85], ["hba1c", 12], ["alt", 5000], ["trop-i", 50]])
    assert.equal(plausibilityError(id, v), null, `${id} ${v}`);
  assert.equal(parseSpokenNumber("1.500", { ambiguousDotThousands: true }), null);
  assert.equal(parseSpokenNumber("1.500"), 1.5);
  assert.equal(parseSpokenNumber("1.000"), null);
  for (const id of ["spo2", "scvo2", "tsat", "cystatin-c", "pct", "bnp", "ferritin", "tacrolimus"])
    assert.ok(hasUnitRisk(id), id);
  assert.equal(convertScannedValue("spo2", "%", 0.98, null).primaryValue, null);
  assert.equal(convertScannedValue("cystatin-c", "mg/L", 0.1, "mg/dL").primaryValue, 1);
  assert.equal(convertScannedValue("pct", "ng/mL", 500, "pg/mL").primaryValue, 0.5);
});

await atest("6C-M8 reminders: cap refuses keeping overdue, dedupe, disarm on dismiss", async () => {
  resetStore();
  const rem = (dueTs, detail = "K 6.8") => ({ panelId: "electrolytes", panelTitle: "Electrolytes",
    patientLabel: "Bed 4", detail, dueTs });
  const r1 = await addReminderChecked(rem(Date.now() + 3600000));
  assert.ok(r1.ok && !r1.duplicate);
  const dup = await addReminderChecked(rem(Date.now() + 3601000));
  assert.ok(dup.ok && dup.duplicate);
  assert.equal((await loadRemindersResult()).items.length, 1);
  // arm then armAll without it -> disarmed
  const item = (await loadRemindersResult()).items[0];
  armAllReminders([item], () => {});
  assert.ok(armedReminderIds().includes(item.id));
  armAllReminders([], () => {});
  assert.ok(!armedReminderIds().includes(item.id));
  // sanitiser
  assert.equal(sanitizeReminder({ ...item, panelId: "nope" }), null);
  assert.equal(sanitizeReminder({ ...item, detail: 42 }), null);
  // cap: 50 seeded incl overdue, next refuses, overdue kept
  resetStore();
  for (let i = 0; i < 50; i++) {
    const due = Date.now() - 86400000 + i * 3600000;
    assert.ok((await addReminderChecked({ ...rem(due, `detail ${i}`), createdTs: Math.min(due - 3600000, Date.now() - 60000) })).ok); // createdTs never future (loop8 m4)
  }
  const full = await addReminderChecked(rem(Date.now() + 7200000, "new one"));
  assert.equal(full.ok, false); assert.equal(full.reason, "full");
  const items = (await loadRemindersResult()).items;
  assert.equal(items.length, 50);
  assert.equal(items[0].detail, "detail 0"); // most overdue kept
  resetStore();
});

test("6C-m1/m2 spellings, speech censored words + caution order", () => {
  assert.equal(convertScannedValue("iron", "µg/dL", 50, "mcg/dL").primaryValue, 50);
  assert.equal(convertScannedValue("cortisol", "µg/dL", 10, "mcg/dL").primaryValue, 10);
  assert.equal(convertScannedValue("plt", "×10⁹/L", 250, "10⁹/L").primaryValue, 250);
  assert.equal(convertScannedValue("csf-wbc", "/µL", 5, "/mm3").primaryValue, 5);
  assert.equal(convertScannedValue("pco2", "mmHg", 40, "torr").primaryValue, 40);
  assert.equal(convertScannedValue("osmolality", "mOsm/kg", 290, "mOsm/L").primaryValue, 290);
  const spoken = buildSpokenSummary({ panelTitle: "Electrolytes", rows: [
    { name: "Glucose", display: "<54 mg/dL", flag: "critical-low" },
    { name: "AFP", display: "5 ng/mL", flag: "normal", unverified: true },
  ]});
  assert.ok(/less than 54/.test(spoken), spoken);
  const allNormal = buildSpokenSummary({ panelTitle: "Markers", rows: [
    { name: "AFP", display: "5 ng/mL", flag: "normal", unverified: true },
  ]});
  assert.ok(allNormal.indexOf("unverified") < allNormal.indexOf("within the reference range"), allNormal);
});

await atest("6C-m6 share cancel never copies; whatsapp failure surfaces", async () => {
  let copied = false;
  const prevNav = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: {
    share: async () => { const e = new Error("cancel"); e.name = "AbortError"; throw e; },
    clipboard: { writeText: async () => { copied = true; } },
  }});
  try {
    assert.equal(await shareSummaryText("summary"), "cancelled");
    assert.equal(copied, false);
  } finally {
    if (prevNav) Object.defineProperty(globalThis, "navigator", prevNav);
    else delete globalThis.navigator;
  }
});

test("6C-u1 unverified census + confirm-grid gap label", () => {
  const unverified = [];
  for (const p of LAB_PANELS) for (const a of p.analytes) if (a.unverified) unverified.push(`${p.id}:${a.id}`);
  assert.equal(unverified.length, 10 /* K3 J6 csf-rbc verified */, unverified.join(","));
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/Ref verification pending · UNVERIFIED/.test(tool));
  const ranges = readSrc("artifacts/picu-drug-dose/constants/labRanges.ts");
  assert.ok(/180 panel entries/.test(ranges));
  const entries = LAB_PANELS.reduce((n, p) => n + p.analytes.length, 0);
  assert.equal(entries, 180);
});


/* ── Loop 7C regression ─────────────────────────────────────────────── */

test("7C-W1/M4/M5 source: pick-time context, stash, voice binding, merge accounting", () => {
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/applyScanResponse\(r, panel, context\)/.test(tool), "direct scan threads snapshot");
  assert.ok(/bandTouched,\s*\n\s*panelId: panel\?\.id/.test(tool), "snapshot incl bandTouched+panel");
  assert.ok(/stashedTyped/.test(tool) && /Restore typed entry/.test(tool));
  assert.ok(/mergeTypedIntoPrefill/.test(tool) && /droppedMalformed/.test(tool) && /overwritten/.test(tool));
  assert.ok(/const goScreen/.test(tool) && /stopVoice\(\); \/\/ voice never crosses/.test(tool));
  assert.ok(/boundPanelId/.test(tool) && /Voice result discarded/.test(tool));
  assert.ok(!/setScreen\(\{ kind: "history" \}\)/.test(tool));
});

test("7C-M4 merge: malformed typed named, overwritten named, preserved kept", () => {
  const elec = panel("electrolytes");
  const m = mergeTypedIntoPrefill(elec, { k: "6.1", na: "140" },
    { k: "5.9", na: "140", glucose: "5.9abc", cl: "100" }, {});
  assert.equal(m.prefill.k, "6.1");
  assert.equal(m.prefill.cl, "100");
  assert.equal(m.preserved, 1);
  assert.deepEqual(m.overwritten, ["Potassium (K⁺)"]);
  assert.deepEqual(m.droppedMalformed, ["Glucose"]);
});

test("7C-W5 ConfirmRecorder: double-tap same ts, late callback cannot stamp", () => {
  const rec = new ConfirmRecorder();
  const a = rec.record("fp1", 1000);
  const dup = rec.record("fp1", 2000); // double-tap inside save window
  assert.equal(a.isNew, true); assert.equal(dup.isNew, false);
  assert.equal(dup.ts, 1000); assert.equal(dup.token, a.token);
  const gen = rec.generation;
  const edited = rec.record("fp2", 3000); // edit + re-show
  assert.equal(edited.isNew, true); assert.equal(edited.previousTs, 1000);
  assert.equal(rec.maySettle(a.token, gen), false, "stale save cannot stamp");
  assert.equal(rec.maySettle(edited.token, gen), true);
  rec.invalidate(); // new patient
  assert.equal(rec.maySettle(edited.token, gen), false);
  assert.equal(rec.recorded, null);
  const retry = rec.record("fp2", 4000);
  rec.forget(retry.token); // save failed -> re-confirm retries
  assert.equal(rec.record("fp2", 5000).isNew, true);
});

await atest("7C-W2 customs/notes load failure never overwrites stored on save", async () => {
  resetStore();
  const customs = { "electrolytes:k": { child: { unspecified: { low: 3.5, high: 5.5, critLow: 2.5, critHigh: 6.5 } } } };
  assert.equal(await saveCustomRanges(customs), true);
  assert.equal(await savePanelNotes({ electrolytes: "call consultant" }), true);
  // failing read: load surfaces, save refuses, stored bytes untouched
  const beforeC = globalThis.__labStore["lab_scan_custom_ranges_v1"];
  const beforeN = globalThis.__labStore["lab_scan_panel_notes_v1"];
  globalThis.__labFail = { get: true };
  assert.equal((await loadCustomRangesResult()).loadFailed, true);
  assert.equal((await loadPanelNotesResult()).loadFailed, true);
  assert.equal(await saveCustomRanges({ "cbc:hb": { child: { unspecified: { low: 11, high: 15 } } } }), false);
  assert.equal(await savePanelNotes({ cbc: "new note" }), false);
  globalThis.__labFail = null;
  assert.equal(globalThis.__labStore["lab_scan_custom_ranges_v1"], beforeC);
  assert.equal(globalThis.__labStore["lab_scan_panel_notes_v1"], beforeN);
  assert.ok((await loadCustomRangesResult()).items["electrolytes:k"]);
  assert.equal((await loadPanelNotesResult()).items.electrolytes, "call consultant");
  // corrupt JSON also refuses blind save
  globalThis.__labStore["lab_scan_custom_ranges_v1"] = "{corrupt";
  assert.equal((await loadCustomRangesResult()).loadFailed, true);
  assert.equal(await saveCustomRanges(customs), false);
  assert.equal(globalThis.__labStore["lab_scan_custom_ranges_v1"], "{corrupt");
  resetStore();
});

test("7C-m3 settings sanitisers: unknown keys, unbounded bounds, note limits", () => {
  const clean = sanitizeCustomRanges({
    "electrolytes:k": { child: { unspecified: { low: 3.5, high: 5.5 } } },
    "nope:k": { child: { unspecified: { low: 1, high: 2 } } },
    "electrolytes:nope": { child: { unspecified: { low: 1, high: 2 } } },
    "cbc:hb": { child: { unspecified: { low: 1, high: 999999 } } },
    "rft:creat": { child: { unspecified: { low: 0.3, high: 1.0, critHigh: "high" } } },
  });
  assert.deepEqual(Object.keys(clean), ["electrolytes:k"]);
  const notes = sanitizePanelNotes({
    electrolytes: "  ok note  ", nope: "x", cbc: "y".repeat(5000), lft: 42,
  });
  assert.deepEqual(notes, { electrolytes: "ok note" });
});

await atest("7C-m6 dropped entries preserved on write (history/queue/reminders/customs)", async () => {
  resetStore();
  const now = Date.now();
  const goodHist = { id: "h-good", ts: now - 1000, panelId: "electrolytes", band: "child", values: { k: 4 } };
  const badHist = { id: "h-bad", ts: now - 2000, panelId: "nope", band: "child", values: { k: 4 } };
  globalThis.__labStore["lab_scan_history_v1"] = JSON.stringify([goodHist, badHist]);
  let lh = await loadHistoryResult();
  assert.equal(lh.items.length, 1); assert.equal(lh.dropped, 1);
  assert.ok((await saveHistoryEntryChecked({ ts: now, panelId: "electrolytes", band: "child", values: { k: 5 } })).ok);
  lh = await loadHistoryResult();
  assert.equal(lh.items.length, 2); assert.equal(lh.dropped, 1, "dropped preserved, not permanently deleted");
  assert.ok(globalThis.__labStore["lab_scan_history_v1"].includes("h-bad"));
  // queue: malformed preserved, expired policy-dropped
  const goodQ = { id: "q-good", ts: now - 1000, panelId: "cbc", band: "child", images: [imgUrl] };
  const badQ = { id: "q-bad", ts: now - 1000, panelId: "nope", band: "child", images: [imgUrl] };
  const expQ = { id: "q-exp", ts: now - 40 * 86400000, panelId: "cbc", band: "child", images: [imgUrl] };
  globalThis.__labStore["lab_scan_queue_v1"] = JSON.stringify([goodQ, badQ, expQ]);
  let lq = await loadQueueResult();
  assert.equal(lq.items.length, 1); assert.equal(lq.dropped, 2);
  assert.ok((await enqueueScanChecked({ panelId: "lft", band: "child", images: [imgUrl] })).ok);
  assert.ok(globalThis.__labStore["lab_scan_queue_v1"].includes("q-bad"));
  assert.ok(!globalThis.__labStore["lab_scan_queue_v1"].includes("q-exp"), "expired dropped by policy");
  // reminders
  const goodR = { id: "r-good", panelId: "cbc", panelTitle: "CBC", detail: "x", createdTs: now - 1000, dueTs: now + 3600000 };
  const badR = { id: "r-bad", panelId: "nope", panelTitle: "X", detail: "x", createdTs: now, dueTs: now + 3600000 };
  globalThis.__labStore["lab_scan_reminders_v1"] = JSON.stringify([goodR, badR]);
  assert.equal((await loadRemindersResult()).dropped, 1);
  assert.ok((await addReminderChecked({ panelId: "cbc", panelTitle: "CBC", detail: "y", dueTs: now + 7200000 })).ok);
  assert.ok(globalThis.__labStore["lab_scan_reminders_v1"].includes("r-bad"));
  // customs dropped key preserved under a save
  globalThis.__labStore["lab_scan_custom_ranges_v1"] = JSON.stringify({
    "unknown:thing": { child: { unspecified: { low: 1, high: 2 } } },
  });
  assert.equal((await loadCustomRangesResult()).dropped, 1);
  assert.equal(await saveCustomRanges({ "electrolytes:k": { child: { unspecified: { low: 3.5, high: 5.5 } } } }), true);
  assert.ok(globalThis.__labStore["lab_scan_custom_ranges_v1"].includes("unknown:thing"));
  resetStore();
});

test("7C-W3/m5 redact busy-lock + thin box (source)", () => {
  const redact = readSrc("artifacts/picu-drug-dose/components/lab/LabRedact.tsx");
  assert.ok(/busyRef\.current/.test(redact) && /boxes are frozen/.test(redact));
  assert.ok(/const snapshot = rects\.map/.test(redact));
  assert.ok(/disabled=\{rects\.length === 0 \|\| busy\}/.test(redact));
  assert.ok(/redactRectValid\(last\)/.test(redact), "min width AND height (loop8 W3)");
  assert.ok(/too thin\/small to black anything out/.test(redact));
});

await atest("7C-W4/m4 server: invalid censor/unit/name -> uncertain, dedup, alignment", async () => {
  const analytes = [
    { key: "electrolytes:na", name: "Sodium", unit: "mmol/L", kind: "numeric" },
    { key: "electrolytes:k", name: "Potassium", unit: "mmol/L", kind: "numeric" },
  ];
  const call = (body, headers = {}) => handler({ httpMethod: "POST", headers, body: JSON.stringify(body) });
  const img = { image: imgUrl, panel: "electrolytes", analytes };
  // invalid censor "lt" must not vanish into exact
  mockFetch(JSON.stringify({ detectedPanel: "electrolytes",
    values: { "electrolytes:k": 5 }, units: { "electrolytes:k": "mmol/L" },
    censored: { "electrolytes:k": "lt" }, uncertain: [] }));
  let b = JSON.parse((await call(img)).body);
  assert.ok(b.uncertain.includes("electrolytes:k"), JSON.stringify(b));
  // non-string + over-long unit -> uncertain (Na would amber-prefill)
  for (const badUnit of [42, "x".repeat(60), ""]) {
    mockFetch(JSON.stringify({ detectedPanel: "electrolytes",
      values: { "electrolytes:na": 140 }, units: { "electrolytes:na": badUnit }, uncertain: [] }));
    b = JSON.parse((await call(img)).body);
    assert.ok(b.uncertain.includes("electrolytes:na"), `unit ${JSON.stringify(badUnit)}`);
    assert.equal(b.units["electrolytes:na"], null);
  }
  // invalid printed name + malformed uncertain field -> uncertain
  mockFetch(JSON.stringify({ detectedPanel: "electrolytes",
    values: { "electrolytes:na": 140 }, units: { "electrolytes:na": "mmol/L" },
    printedNames: { "electrolytes:na": 42 }, uncertain: [] }));
  b = JSON.parse((await call(img)).body);
  assert.ok(b.uncertain.includes("electrolytes:na"));
  mockFetch(JSON.stringify({ detectedPanel: "electrolytes",
    values: { "electrolytes:na": 140 }, units: { "electrolytes:na": "mmol/L" },
    uncertain: "electrolytes:na" }));
  b = JSON.parse((await call(img)).body);
  assert.ok(b.uncertain.includes("electrolytes:na"), "malformed uncertain blocks");
  // same value/unit, different printed names -> ONE reading, no conflict
  mockFetch(JSON.stringify({ detectedPanel: "electrolytes",
    values: { "electrolytes:na": [140, 140] },
    units: { "electrolytes:na": ["mmol/L", "mmol/L"] },
    printedNames: { "electrolytes:na": ["Sodium", "Na+"] }, uncertain: [] }));
  b = JSON.parse((await call(img)).body);
  assert.equal(b.values["electrolytes:na"], 140);
  // misaligned units array -> uncertain
  mockFetch(JSON.stringify({ detectedPanel: "electrolytes",
    values: { "electrolytes:k": [5, 6] }, units: { "electrolytes:k": ["mmol/L"] }, uncertain: [] }));
  b = JSON.parse((await call(img)).body);
  assert.ok(b.uncertain.includes("electrolytes:k"));
});

test("7C-m5 scanCore malformed uncertain/censored blocks prefill", () => {
  const elec = panel("electrolytes");
  const a = applyScanCore(elec, { values: { "electrolytes:k": 5 },
    units: { "electrolytes:k": "mmol/L" }, uncertain: "k" });
  assert.equal(a.prefill.k, "5");
  assert.ok(a.uncertain.k, "malformed uncertain must block");
  const c = applyScanCore(elec, { values: { "electrolytes:k": 5 },
    units: { "electrolytes:k": "mmol/L" }, censored: [1] });
  assert.ok(c.uncertain.k, "malformed censored must block");
});

test("7C-M1/M2 BYOK honesty + privacy wording (source)", () => {
  const byok = readSrc("artifacts/picu-drug-dose/components/ai/ByokSettings.tsx");
  assert.ok(/testCandidateGeminiKey/.test(byok));
  assert.ok(/previous key is still saved and still active/.test(byok));
  assert.ok(/Key status unknown/.test(byok));
  assert.ok(!/callAi\("ping"/.test(byok), "no save-first ping");
  const ai = readSrc("artifacts/picu-drug-dose/lib/aiClient.ts");
  assert.ok(/testCandidateGeminiKey/.test(ai) && /chatLoadFailed/.test(ai));
  const i18n = readSrc("artifacts/picu-drug-dose/lib/labI18n.ts");
  assert.ok(/saved on THIS device under Pending scans \(as-is/.test(i18n));
  assert.ok(/comfortable sending to Google Gemini/.test(i18n));
  assert.ok(!/processed in memory only and is not stored/.test(i18n));
  assert.ok(/key in use is finished/.test(i18n));
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(!/Explain in simple words/.test(tool), "AI explain card removed 2026-12-13");
});

test("7C-M3 calculator withheld explanations (source)", () => {
  const calc = readSrc("artifacts/picu-drug-dose/components/lab/LabCalcPanel.tsx");
  for (const v of ["withheldCa", "withheldNa", "withheldOsm", "withheldAa", "withheldExpAa", "withheldEgfr"])
    assert.ok(calc.includes(v), v);
  assert.ok(/not above 100 mg\/dL/.test(calc));
  assert.ok(/under 1 year/.test(calc) && /needs sex selected/.test(calc));
  assert.ok(/FiO₂ was cleared/.test(calc));
});

test("7C-M6 fibrinogen bound + BDG unit risk/conversion + plausibility census", () => {
  assert.ok(plausibilityError("fibrinogen", 999999));
  assert.equal(plausibilityError("fibrinogen", 800), null);
  assert.equal(sanitizeHistoryEntry({ id: "x", ts: Date.now(), panelId: "coag",
    band: "child", values: { fibrinogen: 999999 } }), null);
  assert.ok(hasUnitRisk("bdg"));
  assert.equal(convertScannedValue("bdg", "pg/mL", 0.08, null).primaryValue, null,
    "missing-unit BDG refuses");
  assert.equal(convertScannedValue("bdg", "pg/mL", 0.08, "ng/mL").primaryValue, 80);
  assert.equal(convertScannedValue("bdg", "pg/mL", 80, "pg/mL").primaryValue, 80);
  assert.ok(scanAltUnits("bdg").includes("ng/mL"));
  // census: every unique numeric analyte has a plausibility entry
  const ids = new Set();
  for (const p of LAB_PANELS) for (const a of p.analytes)
    if (a.kind === "numeric") ids.add(a.id);
  const missing = [...ids].filter((id) => !PLAUSIBILITY[id]);
  assert.deepEqual(missing, [], `no plausibility: ${missing}`);
});

test("7C-M7 compare AG: one verdict from corrected value, albumin source", () => {
  // albumin >4 lowers corrected below thresholds: verdict must follow corrected
  const ag = combinedAnionGap(
    { na: 140, cl: 100, hco3: 20, albumin: 5.5 }, {}, {});
  assert.equal(ag.ag, 20);
  assert.equal(ag.correctedAg, 16.3);
  assert.equal(ag.effectiveAg, 16.3);
  assert.ok(/Albumin-corrected AG >15/.test(ag.verdict), ag.verdict);
  assert.ok(!/>20/.test(ag.verdict));
  assert.ok(/corrected value is the one to judge/.test(ag.albuminNote));
  // albumin preferred from majority-input report (B supplies na/cl)
  const ag2 = combinedAnionGap(
    { hco3: 24, albumin: 1.0 }, { na: 140, cl: 104, albumin: 4.0 }, {});
  assert.equal(ag2.albuminSource, "B");
  assert.equal(ag2.albumin, 4.0);
  assert.ok(/different reports/.test(ag2.albuminNote));
  assert.ok(/within the Harriet Lane normal/.test(anionGapVerdict(12, false)));
  const view = readSrc("artifacts/picu-drug-dose/components/lab/LabCompareView.tsx");
  assert.ok(/ag\.verdict/.test(view) && !/Corrected AG >20/.test(view));
});

await atest("7C-m1 reminders: future bound + setTimeout overflow chunk", async () => {
  const now = Date.now();
  const base = { id: "r1", panelId: "cbc", panelTitle: "CBC", detail: "x",
    createdTs: now, dueTs: now + 3600000 };
  assert.ok(sanitizeReminder(base, now));
  assert.equal(sanitizeReminder({ ...base, dueTs: now + 40 * 86400000 }, now), null);
  assert.equal(sanitizeReminder({ ...base, createdTs: now + 86400000 }, now), null);
  // arm far-future directly: must not fire immediately
  let fired = false;
  armReminder({ ...base, id: "r-far", dueTs: now + 40 * 86400000 }, () => { fired = true; });
  assert.ok(armedReminderIds().includes("r-far"));
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(fired, false);
  disarmReminder("r-far");
});

test("7C-m2 backup honesty (source) + parse caps", () => {
  const tool = readSrc("artifacts/picu-drug-dose/components/features/BackupTool.tsx");
  assert.ok(/loadHistoryResult/.test(tool) && /silently incomplete/.test(tool));
  assert.ok(/sanitizeHistoryEntry/.test(tool) && /BEFORE any write|before any write/i.test(tool) || /FULL history validation BEFORE/.test(tool));
  assert.ok(tool.indexOf("sanitizeHistoryEntry") < tool.indexOf("replaceHistoryAndRun("),
    "validate before write");
  const backup = readSrc("artifacts/picu-drug-dose/lib/backup.ts");
  assert.ok(/too many records/.test(backup) && /duplicate records/.test(backup));
});



await atest("7C-m4 server BYOK fake key is rate-limited per IP", async () => {
  mockFetch(JSON.stringify({ detectedPanel: "cbc",
    values: { "cbc:hb": 10 }, units: { "cbc:hb": "g/dL" }, uncertain: [] }));
  const body = JSON.stringify({ image: imgUrl, panel: "cbc",
    analytes: [{ key: "cbc:hb", name: "Hb", unit: "g/dL", kind: "numeric" }] });
  const headers = { "x-user-gemini-key": "fakefakefake123",
    "x-nf-client-connection-ip": "203.0.113.77" };
  let last = null;
  for (let i = 0; i < 301; i++)
    last = await handler({ httpMethod: "POST", headers, body });
  assert.equal(last.statusCode, 429);
  assert.equal(JSON.parse(last.body).code, "RATE_LIMITED");
});


/* ── Loop 8C regression ─────────────────────────────────────────────── */

test("8C-W1/M7 prep guard from first tap, redact identity, in-flight banner (source)", () => {
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  const prepAt = tool.indexOf("prepRef.current = { id: prepId }");
  const pickAt = tool.indexOf("pickScanFiles(async");
  assert.ok(prepAt > 0 && pickAt > prepAt, "guard acquired before file dialog");
  assert.ok(/if \(!isCurrent\(\)\) return; \/\/ cancelled\/superseded/.test(tool));
  assert.ok(/cancelled during quality check/.test(tool));
  assert.ok(/key=\{`\$\{redact\.prepId\}:\$\{redact\.done\.length\}/.test(tool),
    "redact keyed by prep/photo identity, not done.length alone");
  assert.ok(!/key=\{redact\.done\.length\}/.test(tool));
  assert.ok(/renderInFlight\(\)/.test(tool) && /Cancel preparation/.test(tool));
  assert.ok(/calcDraftRef|settingsDraftRef|historyDraftRef|ecgDraftRef/.test(tool),
    "other work preserved across landing");
  const redact = readSrc("artifacts/picu-drug-dose/components/lab/LabRedact.tsx");
  assert.ok(/photoIdentity !== dataUrl/.test(redact), "boxes/attestation reset per photo");
});

test("8C-W2 stash stack + restore swap (source)", () => {
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/useState<StashedEntry\[\]>\(\[\]\)/.test(tool), "multi-slot stash");
  assert.ok(/pushStash\(captured\)/.test(tool));
  assert.ok(/Restore = SWAP/.test(tool) && /captureLiveGrid\(\)/.test(tool));
  assert.ok(!/setStashedTyped\(\{/.test(tool), "no single-slot overwrite");
  assert.ok(!/setStashedTyped\(null\)/.test(tool), "new patient does not wipe stash");
});

test("8C-W3 zero-area redaction box invalid; burned pixels verified", () => {
  assert.equal(redactRectValid({ x: 0.1, y: 0.1, w: 0.5, h: 0 }), false, "line");
  assert.equal(redactRectValid({ x: 0.1, y: 0.1, w: 0, h: 0.5 }), false);
  assert.equal(redactRectValid({ x: 0.1, y: 0.1, w: 0.5, h: 0.02 }), true, "real strip");
  assert.equal(burnedRectPixels({ x: 0.1, y: 0.1, w: 0.5, h: 0 }, 1600, 1600), null);
  const b = burnedRectPixels({ x: 0.1, y: 0.1, w: 0.5, h: 0.02 }, 1600, 1600);
  assert.ok(b && b.w >= 3 && b.h >= 3, JSON.stringify(b));
  const redact = readSrc("artifacts/picu-drug-dose/components/lab/LabRedact.tsx");
  assert.ok(/getImageData/.test(redact) && /burn verification failed/.test(redact));
  assert.ok(/validRects\.length === 0 && !noIdentifiers/.test(redact),
    "send enabled only by valid boxes or attestation");
});

test("8C-W4/M3 scanCore: empty/unknown zero usable; alignment + sibling malformed block", () => {
  const elec = panel("electrolytes");
  let a = applyScanCore(elec, { values: {}, units: {}, uncertain: [] });
  assert.equal(a.usableCount, 0);
  a = applyScanCore(elec, { values: { "cbc:hb": 10, "nope:x": 1 }, uncertain: [] });
  assert.equal(a.usableCount, 0);
  assert.equal(a.unknownKeys.length, 2);
  assert.ok(a.droppedNotes.some((n) => /did not match this report type/.test(n)));
  // units array longer than scalar value -> uncertain
  a = applyScanCore(elec, { values: { "electrolytes:k": 5 },
    units: { "electrolytes:k": ["mmol/L", "mmol/L"] }, uncertain: [] });
  assert.equal(a.uncertain.k, true);
  // short censored array: later reading must not stay exact
  a = applyScanCore(elec, { values: { "electrolytes:k": [5, 6] },
    units: { "electrolytes:k": ["mmol/L", "mmol/L"] },
    censored: { "electrolytes:k": ["<"] }, uncertain: [] });
  assert.equal(a.uncertain.k, true);
  // null + malformed sibling blocks
  a = applyScanCore(elec, { values: { "electrolytes:k": null },
    units: { "electrolytes:k": 42 }, uncertain: [] });
  assert.equal(a.uncertain.k, true);
  assert.equal(a.usableCount, 0);
  // qualitative + malformed censor sibling blocks
  const ser = panel("serology") || LAB_PANELS.find((x) => x.analytes.some((y) => y.kind === "qualitative"));
  const qa = ser.analytes.find((y) => y.kind === "qualitative");
  a = applyScanCore(ser, { values: { [`${ser.id}:${qa.id}`]: qa.options[0] },
    censored: { [`${ser.id}:${qa.id}`]: "lt" }, uncertain: [] });
  assert.equal(a.uncertain[qa.id], true);
});

await atest("8C-W4 queued empty scan kept; removal only after validation", async () => {
  const gate = new QueuedSendGate(new ScanGate());
  let removed = false, applied = false;
  const elec = panel("electrolytes");
  const outcome = await gate.send({ id: "q1" }, {
    request: async () => ({ detectedPanel: "electrolytes", values: {}, uncertain: [] }),
    identify: () => elec,
    validate: (r, t) => applyScanCore(t, r).usableCount > 0,
    remove: async () => { removed = true; return []; },
    apply: () => { applied = true; return true; },
  });
  assert.equal(outcome, "empty");
  assert.equal(removed, false, "queue entry kept");
  assert.equal(applied, false);
  // usable scan: validate -> remove -> apply -> opened
  const order = [];
  const outcome2 = await gate.send({ id: "q2" }, {
    request: async () => ({ detectedPanel: "electrolytes",
      values: { "electrolytes:k": 5 }, units: { "electrolytes:k": "mmol/L" }, uncertain: [] }),
    identify: () => elec,
    validate: (r, t) => { order.push("validate"); return applyScanCore(t, r).usableCount > 0; },
    remove: async () => { order.push("remove"); return []; },
    apply: () => { order.push("apply"); return true; },
  });
  assert.equal(outcome2, "opened");
  assert.deepEqual(order, ["validate", "remove", "apply"]);
});

await atest("8C-W4/M3 server: empty/unknown EMPTY_SCAN; null/qualitative sibling uncertain", async () => {
  const analytes = [
    { key: "electrolytes:na", name: "Sodium", unit: "mmol/L", kind: "numeric" },
    { key: "serology:hbsag", name: "HBsAg", unit: "", kind: "qualitative", options: ["Non-reactive", "Reactive"] },
  ];
  const call = (body) => handler({ httpMethod: "POST", headers: {},
    body: JSON.stringify({ image: imgUrl, panel: "electrolytes", analytes, ...body }) });
  mockFetch(JSON.stringify({ detectedPanel: "electrolytes", values: {}, uncertain: [] }));
  let r = await call({});
  assert.equal(r.statusCode, 422); assert.equal(JSON.parse(r.body).code, "EMPTY_SCAN");
  mockFetch(JSON.stringify({ detectedPanel: "electrolytes",
    values: { "unknown:x": 1, "cbc:hb": 10 }, uncertain: [] }));
  r = await call({});
  assert.equal(r.statusCode, 422);
  assert.ok(JSON.parse(r.body).droppedUnknownKeys >= 2);
  // usable + unknown: 200 with count named
  mockFetch(JSON.stringify({ detectedPanel: "electrolytes",
    values: { "electrolytes:na": 140, "unknown:x": 1 },
    units: { "electrolytes:na": "mmol/L" }, uncertain: [] }));
  r = await call({});
  assert.equal(r.statusCode, 200);
  assert.equal(JSON.parse(r.body).droppedUnknownKeys, 1);
  // null + malformed unit -> uncertain (and empty overall -> 422 keeps mark info out, code only)
  mockFetch(JSON.stringify({ detectedPanel: "electrolytes",
    values: { "electrolytes:na": 140, "electrolytes:k": null },
    units: { "electrolytes:na": "mmol/L", "electrolytes:k": 42 }, uncertain: [] }));
  r = await call({ analytes: [...analytes,
    { key: "electrolytes:k", name: "K", unit: "mmol/L", kind: "numeric" }] });
  assert.ok(JSON.parse(r.body).uncertain.includes("electrolytes:k"), r.body);
  // qualitative + malformed censor -> uncertain
  mockFetch(JSON.stringify({ detectedPanel: "serology",
    values: { "serology:hbsag": "Reactive" },
    censored: { "serology:hbsag": "lt" }, uncertain: [] }));
  r = await handler({ httpMethod: "POST", headers: {}, body: JSON.stringify({
    image: imgUrl, panel: "serology", analytes }) });
  assert.ok(JSON.parse(r.body).uncertain.includes("serology:hbsag"), r.body);
});

test("8C-W5 voice bound to unit; unit cycle stops voice (source)", () => {
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/const boundUnitIdx = altIndex\(a\)/.test(tool));
  assert.ok(/unitSelRef\.current\[a\.id\] \?\? -1\) !== boundUnitIdx/.test(tool));
  assert.ok(/const cycleUnit = \(a: Analyte\) => \{\n    stopVoice\(\)/.test(tool));
});

test("8C-W6 load-pending blocks settings saves; stale loads ignored (source)", () => {
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/loadsPending\.customs/.test(tool) && /loadsPending\.notes/.test(tool));
  assert.ok(/sessionWrittenRef\.current\.history\) return/.test(tool));
  assert.ok(/sessionWrittenRef\.current\.queue\) return/.test(tool));
  const settings = readSrc("artifacts/picu-drug-dose/components/lab/LabSettingsView.tsx");
  assert.ok(/loadPending/.test(settings) && /saving is blocked until the load finishes/.test(settings));
});

test("8C-M1 BYOK generation/busy-ref/draft-dirty/load-pending (source)", () => {
  const byok = readSrc("artifacts/picu-drug-dose/components/ai/ByokSettings.tsx");
  assert.ok(/busyRef\.current/.test(byok) && /genRef/.test(byok));
  assert.ok(/draftDirtyRef/.test(byok) && /if \(!draftDirtyRef\.current\) setDraftBoth\(key\)/.test(byok));
  assert.ok(/disabled=\{busy \|\| loadPending\}/.test(byok), "remove disabled during test/load");
  assert.ok(/previous key is still saved and still active/.test(byok));
  assert.ok(/changed while it was being tested/.test(byok));
});

test("8C-M2 ConfirmRecorder A-B-A session set + chain exclusion", () => {
  const rec = new ConfirmRecorder();
  const a = rec.record("A", 1000);
  rec.markSaved(a.token);
  const b = rec.record("B", 2000);
  const a2 = rec.record("A", 3000);
  assert.equal(a2.isNew, false, "A again is same draw");
  assert.equal(a2.ts, 1000);
  assert.equal(a2.saved, true);
  assert.deepEqual([...a2.excludeTs].sort((x, y) => x - y), [1000, 2000]);
  rec.invalidate(); // loop9 W1: panel re-open / New patient = new draw instance
  const a3 = rec.record("A", 4000);
  assert.equal(a3.isNew, true, "identical values in a new draw SAVE again");
  assert.equal(a3.ts, 4000);
  const c = rec.record("C", 5000);
  assert.equal(c.isNew, true);
  assert.deepEqual([...c.excludeTs].sort((x, y) => x - y), [4000, 5000],
    "new draw chain excludes only its own entries");
  // delta/trend exclude whole chain
  const now = Date.now();
  const entries = [3000, 2000, 1000].map((off, i) => ({
    ts: now - off, panelId: "electrolytes", band: "child", sex: "unspecified",
    patientLabel: "Bed 4", values: { k: 4 + i },
  }));
  const id = { patientLabel: "Bed 4", band: "child", sex: "unspecified" };
  const d = computeDeltas(entries, "electrolytes", { k: 9 }, now, {}, id,
    [now - 2000, now - 1000]);
  assert.equal(d.k.previous, 4, "delta vs pre-chain entry only");
});

test("8C-M4 timeout wording distinct; HTTP never queued as offline (source)", () => {
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/SCAN_TIMEOUT/.test(tool) && /may already have processed it and used quota/.test(tool));
  assert.ok(/SCAN_HTTP/.test(tool) && /!errorCode\(e\)/.test(tool));
  assert.ok(/res\.duplicate/.test(tool));
});

test("8C-M5 low AG verdict + calc gates invalid-vs-missing, FiO2 default", () => {
  assert.ok(/BELOW the Harriet Lane normal range/.test(anionGapVerdict(2, false)));
  assert.ok(/BELOW/.test(anionGapVerdict(9.9, true)));
  assert.ok(/within the Harriet Lane normal/.test(anionGapVerdict(10, false)));
  const gas = interpretGas({ na: 140, cl: 120, hco3: 18, pco2: 35, ph: 7.32 }, "arterial", "child").join(" ");
  assert.ok(/LOW anion gap/.test(gas), gas);
  assert.ok(!/Normal anion gap/.test(gas), gas);
  const calc = readSrc("artifacts/picu-drug-dose/components/lab/LabCalcPanel.tsx");
  assert.ok(/fio2Touched/.test(calc), "default FiO2 is not an entered input");
  assert.ok(/fixMsg/.test(calc) && /not simply missing/.test(calc));
});

await atest("8C-M6/m1/m5/m6 dropped purge+cap, partial customs, proto note, delete-nonexistent, queue dedupe", async () => {
  resetStore();
  const now = Date.now();
  // queue: future/missing-ts payloads not preserved; purge works
  globalThis.__labStore["lab_scan_queue_v1"] = JSON.stringify([
    { id: "q-good", ts: now - 1000, panelId: "cbc", band: "child", images: [imgUrl] },
    { id: "q-future", ts: now + 86400000, panelId: "nope", band: "child", images: [imgUrl] },
    { id: "q-nots", panelId: "nope", band: "child", images: [imgUrl] },
    { id: "q-bad", ts: now - 1000, panelId: "nope", band: "child", images: [imgUrl] },
  ]);
  let lq = await loadQueueResult();
  assert.equal(lq.dropped, 3);
  assert.equal(lq.droppedRaw.length, 1, "only recent malformed preserved");
  assert.equal(await purgeDroppedQueue(), true);
  assert.ok(!globalThis.__labStore["lab_scan_queue_v1"].includes("q-bad"));
  assert.ok(globalThis.__labStore["lab_scan_queue_v1"].includes("q-good"));
  // queue dedupe identical payload
  const e1 = await enqueueScanChecked({ panelId: "cbc", band: "child", images: [imgUrl] });
  assert.equal(e1.ok, true);
  const e2 = await enqueueScanChecked({ panelId: "cbc", band: "child", images: [imgUrl] });
  assert.equal(e2.ok, true); assert.equal(e2.duplicate, true);
  assert.equal((await loadQueueResult()).items.length, 1);
  assert.equal(await removeQueuedScan("no-such-id"), null, "delete nonexistent not success");
  // history delete nonexistent + purge
  globalThis.__labStore["lab_scan_history_v1"] = JSON.stringify([
    { id: "h-good", ts: now - 1000, panelId: "electrolytes", band: "child", values: { k: 4 } },
    { id: "h-bad", ts: now - 2000, panelId: "nope", band: "child", values: { k: 4 } },
  ]);
  assert.equal(await deleteHistoryEntry("no-such-id"), null);
  assert.equal(await purgeDroppedHistory(), true);
  assert.ok(!globalThis.__labStore["lab_scan_history_v1"].includes("h-bad"));
  // partial customs slot counted + preserved on save; purge removes
  globalThis.__labStore["lab_scan_custom_ranges_v1"] = JSON.stringify({
    "electrolytes:k": { child: {
      unspecified: { low: 3.5, high: 5.5 },
      female: { low: "bad", high: 5.5 },
    } },
  });
  let lc = await loadCustomRangesResult();
  assert.ok(lc.dropped >= 1, `partial slot counted, dropped=${lc.dropped}`);
  assert.equal(await saveCustomRanges(lc.items), true);
  assert.ok(globalThis.__labStore["lab_scan_custom_ranges_v1"].includes('"bad"'),
    "invalid slot preserved, not silently lost");
  assert.equal(await purgeDroppedCustomRanges(), true);
  assert.ok(!globalThis.__labStore["lab_scan_custom_ranges_v1"].includes('"bad"'));
  // __proto__ note counted + preserved as data + purge
  globalThis.__labStore["lab_scan_panel_notes_v1"] =
    '{"__proto__":"x","electrolytes":"call consultant"}';
  let ln = await loadPanelNotesResult();
  assert.equal(ln.dropped, 1, "__proto__ counted");
  assert.equal(await savePanelNotes(ln.items), true);
  assert.ok(globalThis.__labStore["lab_scan_panel_notes_v1"].includes("__proto__"));
  assert.equal({}.polluted, undefined);
  assert.equal(await purgeDroppedPanelNotes(), true);
  assert.ok(!globalThis.__labStore["lab_scan_panel_notes_v1"].includes("__proto__"));
  // reminders purge
  globalThis.__labStore["lab_scan_reminders_v1"] = JSON.stringify([
    { id: "r-bad", panelId: "nope", panelTitle: "X", detail: "x", createdTs: now, dueTs: now + 3600000 },
  ]);
  assert.equal(await purgeDroppedReminders(), true);
  assert.ok(!globalThis.__labStore["lab_scan_reminders_v1"].includes("r-bad"));
  resetStore();
});

test("8C-m2 busy refs everywhere (source census)", () => {
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  for (const ref of ["reminderBusyRef", "shareBusyRef", "queueActionBusyRef",
                     "historyActionBusyRef", "purgeBusyRef"])
    assert.ok(tool.includes(ref), ref);
  const settings = readSrc("artifacts/picu-drug-dose/components/lab/LabSettingsView.tsx");
  assert.ok(/busyRef/.test(settings));
  const backup = readSrc("artifacts/picu-drug-dose/components/features/BackupTool.tsx");
  assert.ok(/busyRef/.test(backup) && /replaceHistoryAndRun/.test(backup),
    "backup import inside history serial queue");
});

await atest("8C-m2 backup import atomic vs concurrent confirm-save", async () => {
  resetStore();
  const now = Date.now();
  const imported = [{ id: "h-imp", ts: now - 5000, panelId: "electrolytes",
    band: "child", sex: "unspecified", values: { k: 4 } }];
  // confirm-save racing the import: either wholly before (snapshot
  // includes it, rollback would restore it) or wholly after (lands
  // on imported history) — never rolled back over / lost silently
  // while reporting success.
  const [importOk, saveRes] = await Promise.all([
    replaceHistoryAndRun(imported, async () => {
      await new Promise((r) => setTimeout(r, 5));
    }),
    saveHistoryEntryChecked({ ts: now, panelId: "electrolytes", band: "child", values: { k: 5 } }),
  ]);
  assert.equal(importOk.ok, true);
  const hist = await loadHistoryResult();
  assert.ok(hist.items.some((e) => e.id === "h-imp"), "import present");
  if (saveRes.ok)
    assert.ok(hist.items.some((e) => e.values.k === 5), "concurrent save not lost");
  // profiles-write failure rolls history back byte-for-byte
  const before = globalThis.__labStore["lab_scan_history_v1"];
  const ok2 = await replaceHistoryAndRun(
    [{ id: "h-x", ts: now - 4000, panelId: "electrolytes", band: "child", values: { k: 9 } }],
    async () => { throw new Error("profiles failed"); });
  assert.equal(ok2.ok, false);
  assert.equal(ok2.rolledBack, true);
  assert.equal(globalThis.__labStore["lab_scan_history_v1"], before);
  resetStore();
});

test("8C-m3 merge preserves typed precision; m4 reminder sanitiser; m6 trend", () => {
  const elec = panel("electrolytes");
  const m = mergeTypedIntoPrefill(elec, {}, { k: "0.12345" }, {});
  assert.equal(m.prefill.k, "0.12345", "no silent 3dp rounding");
  const now = Date.now();
  const base = { id: "r1", panelId: "cbc", panelTitle: "CBC", detail: "x",
    createdTs: now - 3600000, dueTs: now + 3600000 };
  assert.ok(sanitizeReminder(base, now));
  assert.equal(sanitizeReminder({ ...base, dueTs: base.createdTs - 1 }, now), null,
    "due before created rejected");
  assert.ok(sanitizeReminder({ ...base, dueTs: now - 60000 }, now),
    "recently overdue kept");
  assert.equal(sanitizeReminder({ ...base, createdTs: now - 40 * 86400000,
    dueTs: now - 39 * 86400000 }, now), null, "stale expired");
  const rem = readSrc("artifacts/picu-drug-dose/lib/labReminders.ts");
  assert.ok(/NO patient label \/ critical detail on the lock/.test(rem));
  assert.ok(!/body: `\$\{r\.panelTitle\}/.test(rem), "generic notification body");
  // trend: future excluded, same-ts different value kept
  const entries = [
    { ts: now - 2000, panelId: "electrolytes", band: "child", sex: "unspecified", patientLabel: "Bed 4", values: { k: 4 } },
    { ts: now - 1000, panelId: "electrolytes", band: "child", sex: "unspecified", patientLabel: "Bed 4", values: { k: 5 } },
    { ts: now + 86400000, panelId: "electrolytes", band: "child", sex: "unspecified", patientLabel: "Bed 4", values: { k: 9 } },
  ];
  const id = { patientLabel: "Bed 4", band: "child", sex: "unspecified" };
  const tr = trendSeries(entries, "electrolytes", "k", 5, { ts: now - 1000, value: 6 }, id);
  assert.deepEqual(tr.map((x) => x.value), [4, 5, 6], "future out, same-ts kept");
});

test("8C-m5 privacy wording + history delete confirm (source)", () => {
  const i18n = readSrc("artifacts/picu-drug-dose/lib/labI18n.ts");
  assert.ok(/cannot promise Google-side retention/.test(i18n));
  assert.ok(/no patient label or result detail is shown on the lock screen/.test(i18n));
  const hist = readSrc("artifacts/picu-drug-dose/components/lab/LabHistoryView.tsx");
  assert.ok(/confirmDeleteId/.test(hist) && /Delete\?/.test(hist));
});


/* ── Loop 9C regression ─────────────────────────────────────────────── */

test("9C-W1 confirm identity session+patient+draw; failure retry always", () => {
  const rec = new ConfirmRecorder();
  const a = rec.record("same-values", 1000);
  rec.markSaved(a.token);
  assert.equal(rec.record("same-values", 1100).isNew, false, "double-tap same draw dedupes");
  rec.invalidate(); // New patient / new draw instance
  const again = rec.record("same-values", 2000);
  assert.equal(again.isNew, true, "repeat identical draw saves");
  assert.equal(again.ts, 2000);
  // save failure after navigating away / confirming B: forget by
  // token always re-arms retry for A in the same draw.
  const rec2 = new ConfirmRecorder();
  const a2 = rec2.record("A", 1000);
  rec2.record("B", 2000);
  rec2.forget(a2.token);
  const retry = rec2.record("A", 3000);
  assert.equal(retry.isNew, true, "failed save retries");
  assert.equal(retry.saved, false);
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  const forgetAt = tool.indexOf("confirmRecorder.current.forget(rec.token);");
  const settleAt = tool.indexOf("if (!confirmRecorder.current.maySettle(rec.token, recGen)) return;", forgetAt);
  assert.ok(forgetAt > 0 && settleAt > forgetAt, "forget unconditional, maySettle gates UI only");
  assert.ok(/resetForNewPatient/.test(tool) && /confirmRecorder\.current\.invalidate\(\)/.test(tool));
});

test("9C-W2 same-panel merge mark-union + unitSel preservation", () => {
  const merged = mergeScanMarks(
    { na: [140, 141] }, { na: true },
    { k: ["5.9", "6.4"], na: [139] }, { k: true, ca: true },
  );
  assert.equal(merged.uncertain.k, true, "live amber survives landing");
  assert.equal(merged.uncertain.ca, true);
  assert.deepEqual(merged.conflicts.k, ["5.9", "6.4"], "live conflict survives");
  assert.deepEqual(merged.conflicts.na, [139, 140, 141], "conflicts union distinct");
  assert.deepEqual(
    preservedUnitSel({ k: "5.5", na: "" }, { k: 0, na: 0, ca: 1 }),
    { na: 0, ca: 1 }, "unitSel only for still-empty fields");
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/mergeScanMarks\(/.test(tool) && /hasMarks/.test(tool), "marks-only grid not wiped");
});

test("9C-W3 stash full-identity dedupe + bound refusal", () => {
  const base = { panelId: "electrolytes", values: { k: "5.5" }, unitSel: {},
    conflicts: {}, uncertainIds: {},
    context: { band: "child", sex: "unspecified", patientLabel: "Bed 4", bandTouched: true } };
  let list = [];
  for (const variant of [
    base,
    { ...base, unitSel: { k: 0 } },                       // same digits, alt unit
    { ...base, conflicts: { k: ["5.5", "6.1"] } },
    { ...base, uncertainIds: { k: true } },
    { ...base, context: { ...base.context, bandTouched: false } },
  ]) {
    const r = pushStashEntry(list, variant);
    assert.equal(r.outcome, "added", JSON.stringify(variant));
    list = r.list;
  }
  assert.equal(list.length, 5, "no variant destroyed by dedupe");
  assert.equal(pushStashEntry(list, base).outcome, "duplicate");
  const full = Array.from({ length: MAX_STASH_ENTRIES }, (_, i) =>
    ({ ...base, values: { k: String(i) } }));
  const refused = pushStashEntry(full, { ...base, values: { k: "99" } });
  assert.equal(refused.outcome, "refused-full");
  assert.equal(refused.list.length, MAX_STASH_ENTRIES, "nothing evicted");
});

test("9C-W4 client scalar-vs-array + absent sibling/uncertain blocks", () => {
  const elec = panel("electrolytes");
  let a = applyScanCore(elec, {
    values: { "electrolytes:k": [6.8, 4.0] },
    units: { "electrolytes:k": "mmol/L" },
    censored: { "electrolytes:k": ">" }, uncertain: [],
  });
  assert.equal(a.uncertain.k, true, "scalar censor/unit beside array = amber");
  a = applyScanCore(elec, {
    values: { "electrolytes:na": 140 },
    units: { "electrolytes:na": "mmol/L", "electrolytes:k": "mmol/L" },
    uncertain: ["electrolytes:ca", "unknown:x"],
  });
  assert.equal(a.uncertain.k, true, "unit without value = dropped reading blocks");
  assert.equal(a.uncertain.ca, true, "uncertain without value blocks");
  assert.ok(a.unknownKeys.includes("unknown:x"), "unknown uncertain key counted");
  assert.ok(a.droppedNotes.some((n) => /no value for it/.test(n)));
});

await atest("9C-W4 server scalar-vs-array + absent sibling uncertain + unknown counted", async () => {
  const analytes = [
    { key: "electrolytes:k", name: "K", unit: "mmol/L", kind: "numeric" },
    { key: "electrolytes:na", name: "Na", unit: "mmol/L", kind: "numeric" },
    { key: "electrolytes:ca", name: "Ca", unit: "mg/dL", kind: "numeric" },
  ];
  const call = () => handler({ httpMethod: "POST", headers: { "x-nf-client-connection-ip": "198.51.100.9" },
    body: JSON.stringify({ image: imgUrl, panel: "electrolytes", analytes }) });
  mockFetch(JSON.stringify({ detectedPanel: "electrolytes",
    values: { "electrolytes:k": [6.8, 4.0] },
    units: { "electrolytes:k": "mmol/L" }, censored: { "electrolytes:k": ">" },
    uncertain: [] }));
  let b = JSON.parse((await call()).body);
  assert.ok(b.uncertain.includes("electrolytes:k"), JSON.stringify(b));
  mockFetch(JSON.stringify({ detectedPanel: "electrolytes",
    values: { "electrolytes:na": 140 },
    units: { "electrolytes:na": "mmol/L", "electrolytes:k": "mmol/L", "unknown:x": "mg/dL" },
    uncertain: ["electrolytes:ca"] }));
  b = JSON.parse((await call()).body);
  assert.equal(b.values["electrolytes:k"], null, "absent sibling surfaces as null");
  assert.ok(b.uncertain.includes("electrolytes:k"));
  assert.ok(b.uncertain.includes("electrolytes:ca"), "absent uncertain kept");
  assert.ok(b.droppedUnknownKeys >= 1, "unknown sibling counted");
});

await atest("9C-W5 backup confirm/undo honesty, dropped-raw preserved, duplicate named", async () => {
  resetStore();
  const now = Date.now();
  globalThis.__labStore["lab_scan_history_v1"] = JSON.stringify([
    { id: "h-good", ts: now - 1000, panelId: "electrolytes", band: "child", values: { k: 4 } },
    { id: "h-bad", ts: now - 2000, panelId: "nope", band: "child", values: { k: 4 } },
  ]);
  const imp = [{ id: "h-imp", ts: now - 500, panelId: "electrolytes", band: "child", values: { k: 5 } }];
  const res = await replaceHistoryAndRun(imp, async () => {});
  assert.equal(res.ok, true);
  assert.equal(res.preservedDroppedRaw, 1, "dropped-raw preserved across import");
  assert.ok(globalThis.__labStore["lab_scan_history_v1"].includes("h-bad"));
  // duplicate ids: named stage, not storage failure
  const dup = await replaceHistoryAndRun([imp[0], imp[0]], async () => {});
  assert.deepEqual([dup.ok, dup.stage], [false, "duplicate"]);
  // rollback failure reported truthfully
  const res2 = await replaceHistoryAndRun(
    [{ id: "h-x", ts: now - 400, panelId: "electrolytes", band: "child", values: { k: 9 } }],
    async () => { globalThis.__labFail = { set: true }; throw new Error("profiles failed"); });
  globalThis.__labFail = null;
  assert.equal(res2.ok, false);
  assert.equal(res2.rolledBack, false, "rollback failure never claimed as nothing-changed");
  const tool = readSrc("artifacts/picu-drug-dose/components/features/BackupTool.tsx");
  assert.ok(/pendingImport/.test(tool) && /Replace with backup/.test(tool) &&
            /Undo import/.test(tool) && /rolledBack/.test(tool), "confirm counts + undo + honesty");
  assert.ok(/stageImport/.test(tool), "picking a file only stages");
  resetStore();
});

test("9C-M1/M2 load-pending interpretation block; New patient stops scan/clears drafts (source)", () => {
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/if \(loadsPending\.customs \|\| loadsPending\.history\) return;/.test(tool));
  assert.ok(/Still loading custom ranges\/history/.test(tool));
  assert.ok(/setDroppedCounts\(\(prev\) => \(\{ \.\.\.prev, history: r\.dropped \}\)\);[\s\S]{0,120}if \(sessionWrittenRef/.test(tool),
    "dropped counts always recorded");
  assert.ok(/patientGenRef\.current \+= 1/.test(tool) && /scanCancelRef\.current\?\.\(\)/.test(tool));
  assert.ok(/held in the preserved-entry banner/.test(tool), "landing after New patient held labelled");
  assert.ok(/calcDraftRef\.current = null/.test(tool) && /ecgDraftRef\.current = null/.test(tool) &&
            /historyDraftRef\.current = null/.test(tool) && /setXrayPhoto\(null\)/.test(tool),
    "cross-patient drafts cleared");
});

test("9C-M3 voice once-guard + disclosure", () => {
  const heard = [];
  let rec;
  globalThis.SpeechRecognition = class {
    constructor() { rec = this; }
    start() {}
    stop() {}
  };
  const session = startVoiceEntry((v) => heard.push(v), () => {});
  assert.ok(session);
  rec.onresult({ results: [[{ transcript: "5.5" }]] });
  rec.onresult({ results: [[{ transcript: "9.9" }]] });
  assert.deepEqual(heard, [5.5], "second transcript never overwrites");
  const heard2 = [];
  startVoiceEntry((v) => heard2.push(v), () => {});
  rec.onerror(new Error("no-speech"));
  rec.onresult({ results: [[{ transcript: "7" }]] });
  assert.deepEqual(heard2, [], "result after error discarded");
  delete globalThis.SpeechRecognition;
  const i18n = readSrc("artifacts/picu-drug-dose/lib/labI18n.ts");
  assert.ok(/browser's speech recognition/.test(i18n) && /Google's speech service/.test(i18n));
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/Speak only the number, never a patient name/.test(tool), "disclosure at mic");
});

test("9C-M4 edit-during-save settings/BYOK (source)", () => {
  const settings = readSrc("artifacts/picu-drug-dose/components/lab/LabSettingsView.tsx");
  assert.ok(/editable=\{!settingsBusy\}/.test(settings), "inputs disabled while saving");
  assert.ok(/guardSwitch/.test(settings) && /Unsaved .* edits will be discarded/.test(settings));
  assert.ok(/cur === submittedNote \? "" : cur/.test(settings), "clear-note never wipes later edits");
  const byok = readSrc("artifacts/picu-drug-dose/components/ai/ByokSettings.tsx");
  assert.ok(/mountedRef/.test(byok) && /unmounting mid-test must not write/.test(byok));
  assert.ok(/text changed while saving/.test(byok), "save-await edit named");
  assert.ok(/editable=\{!busy\}/.test(byok));
});

await atest("9C-M5 queue dedupe refreshes expiry; reminder dismiss failure re-arms", async () => {
  resetStore();
  const e1 = await enqueueScanChecked({ panelId: "cbc", band: "child", images: [imgUrl] });
  assert.equal(e1.ok, true);
  const stored = JSON.parse(globalThis.__labStore["lab_scan_queue_v1"]);
  stored[0].ts = Date.now() - 29 * 86400000; // 29 days old
  globalThis.__labStore["lab_scan_queue_v1"] = JSON.stringify(stored);
  const e2 = await enqueueScanChecked({ panelId: "cbc", band: "child", images: [imgUrl] });
  assert.equal(e2.ok, true); assert.equal(e2.duplicate, true);
  assert.ok(e2.queue[0].ts > Date.now() - 60000, "dedupe refreshed timestamp");
  // reminder dismiss storage failure -> still stored AND re-armed
  const due = Date.now() + 3600000;
  const add = await addReminderChecked({ panelId: "cbc", panelTitle: "CBC",
    detail: "x", dueTs: due, createdTs: Date.now() - 1000 });
  assert.equal(add.ok, true);
  const rid = add.reminders[0].id;
  armReminder(add.reminders[0], () => {});
  assert.ok(armedReminderIds().includes(rid));
  globalThis.__labFail = { set: true };
  const removed = await removeReminder(rid);
  globalThis.__labFail = null;
  assert.equal(removed, null, "dismiss failed honestly");
  assert.ok(armedReminderIds().includes(rid), "failed dismiss re-arms timer");
  disarmReminder(rid);
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/if \(!r\.loadFailed\) setReminders\(r\.items\); \/\/ loop9 M5/.test(tool),
    "session write is not a reload failure");
  resetStore();
});

await atest("9C-M6 scan timeout covers body; cancel offered (server rotation + source)", async () => {
  let calls = 0;
  global.fetch = async () => {
    calls++;
    if (calls === 1)
      return { status: 200, ok: true,
        text: async () => { const e = new Error("aborted"); e.name = "AbortError"; throw e; } };
    return { status: 200, ok: true,
      text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({
        detectedPanel: "electrolytes", values: { "electrolytes:k": 5 },
        units: { "electrolytes:k": "mmol/L" }, uncertain: [] }) }] } }] }) };
  };
  const r = await handler({ httpMethod: "POST",
    headers: { "x-nf-client-connection-ip": "198.51.100.10" },
    body: JSON.stringify({ image: imgUrl, panel: "electrolytes",
      analytes: [{ key: "electrolytes:k", name: "K", unit: "mmol/L", kind: "numeric" }] }) });
  assert.equal(r.statusCode, 200, "hung body rotates to next model");
  assert.equal(calls, 2);
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/Cancel scan/.test(tool) && /SCAN_CANCELLED/.test(tool));
  assert.ok(tool.indexOf("await res.json()") < tool.indexOf("clearTimeout(timer)"),
    "client timer armed until body parsed");
});

await atest("9C-M7 share failure never reroutes to clipboard/WhatsApp", async () => {
  let copied = false;
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: {
    share: async () => { const e = new Error("denied"); e.name = "NotAllowedError"; throw e; },
    clipboard: { writeText: async () => { copied = true; } },
  } });
  assert.equal(await shareSummaryText("summary"), "failed");
  assert.equal(copied, false, "no silent clipboard fallback");
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: undefined });
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/Tap WhatsApp below if you want/.test(tool), "user chooses fallback, labelled");
  assert.ok(!/outcome === "unavailable"\) \{\s*const opened = await openWhatsAppShare/.test(tool));
});

await atest("9C-m1 queued apply throw restores pending scan", async () => {
  const gate = new QueuedSendGate(new ScanGate());
  let restored = false;
  const outcome = await gate.send({ id: "q-throw" }, {
    request: async () => ({ detectedPanel: "electrolytes",
      values: { "electrolytes:k": 5 }, units: { "electrolytes:k": "mmol/L" }, uncertain: [] }),
    identify: () => panel("electrolytes"),
    validate: () => true,
    remove: async () => [],
    apply: () => { throw new Error("apply boom"); },
    restore: async () => { restored = true; return []; },
  });
  assert.equal(outcome, "error");
  assert.equal(restored, true, "entry restored after apply throw");
});

await atest("9C-m2/m3/m4/m5/m6 redact attestation, history confirm, dead customs, export, ECG, trend", async () => {
  const redact = readSrc("artifacts/picu-drug-dose/components/lab/LabRedact.tsx");
  assert.ok(/drawing voids a prior attestation/.test(redact));
  assert.ok((redact.match(/setNoIdentifiers\(false\)/g) || []).length >= 3,
    "draw/undo/clear all void attestation");
  const hist = readSrc("artifacts/picu-drug-dose/components/lab/LabHistoryView.tsx");
  assert.ok(/10_000/.test(hist) && /prev\.filter\(\(id\) => ids\.has\(id\)\)/.test(hist),
    "confirm expires + selection pruned");
  // dead customs key rejected + counted
  const clean = sanitizeCustomRanges({
    "electrolytes:k:extra": { child: { unspecified: { low: 3.5, high: 5.5 } } },
    "electrolytes:k": { child: { unspecified: { low: 3.5, high: 5.5 } } },
  });
  assert.deepEqual(Object.keys(clean), ["electrolytes:k"]);
  // dropped-raw expiry: 40-day-old unreadable history not preserved
  resetStore();
  globalThis.__labStore["lab_scan_history_v1"] = JSON.stringify([
    { id: "h-old-bad", ts: Date.now() - 40 * 86400000, panelId: "nope", band: "child", values: { k: 4 } },
  ]);
  const lh = await loadHistoryResult();
  assert.equal(lh.dropped, 1);
  assert.equal(lh.droppedRaw.length, 0, "stale dropped payload expires");
  resetStore();
  // export validation: invalid/duplicate profiles refused; roundtrip ok
  assert.ok(backupExportProblem([{ id: "p1" }], []), "unvalidated profile refused");
  const prof = { id: "p1", name: "Bed 4", weightKg: 10, ageYears: 2 };
  assert.ok(backupExportProblem([prof, prof], []), "duplicate profile refused");
  assert.equal(backupExportProblem([prof], []), null);
  assert.equal(parseBackup(serializeBackup(buildBackup([prof], [], new Date().toISOString()))).ok, true);
  const ecg = readSrc("artifacts/picu-drug-dose/components/lab/EcgHelper.tsx");
  assert.ok(/manualRateNum >= 10 && manualRateNum <= 300/.test(ecg), "manual rate bounded");
  assert.ok(/entered manually; counted/.test(ecg), "both rates named");
  // trend: old current does not admit later entries
  const now = Date.now();
  const entries = [
    { ts: now - 10000, panelId: "electrolytes", band: "child", sex: "unspecified", patientLabel: "Bed 4", values: { k: 4 } },
    { ts: now - 1000, panelId: "electrolytes", band: "child", sex: "unspecified", patientLabel: "Bed 4", values: { k: 9 } },
  ];
  const tr = trendSeries(entries, "electrolytes", "k", 5,
    { ts: now - 10000, value: 4 },
    { patientLabel: "Bed 4", band: "child", sex: "unspecified" });
  assert.deepEqual(tr.map((x) => x.value), [4], "later entry excluded for old current");
});

await atest("9C-m6 server rejected/invalid requests do not consume rate bucket", async () => {
  mockFetch(JSON.stringify({ detectedPanel: "electrolytes",
    values: { "electrolytes:k": 5 }, units: { "electrolytes:k": "mmol/L" }, uncertain: [] }));
  const headers = { "x-nf-client-connection-ip": "198.51.100.11" };
  for (let i = 0; i < 70; i++) {
    const bad = await handler({ httpMethod: "POST", headers,
      body: JSON.stringify({ image: imgUrl, panel: "electrolytes", analytes: [] }) });
    assert.equal(bad.statusCode, 400);
  }
  const good = await handler({ httpMethod: "POST", headers,
    body: JSON.stringify({ image: imgUrl, panel: "electrolytes",
      analytes: [{ key: "electrolytes:k", name: "K", unit: "mmol/L", kind: "numeric" }] }) });
  assert.equal(good.statusCode, 200, "invalid requests never lock out legitimate scan");
});


/* ── Loop 10C regression ────────────────────────────────────────────── */

test("10C-W1 merge binds panel+patient context; unitSel no cross-panel leak", () => {
  const scanCtx = { band: "child", sex: "female", patientLabel: "Bed 4", bandTouched: true };
  assert.equal(scanContextsMatch({ ...scanCtx }, scanCtx), true);
  assert.equal(scanContextsMatch({ ...scanCtx, patientLabel: "Bed 9" }, scanCtx), false, "label change = other patient");
  assert.equal(scanContextsMatch({ ...scanCtx, band: "infant" }, scanCtx), false);
  assert.equal(scanContextsMatch({ ...scanCtx, sex: "male" }, scanCtx), false);
  assert.equal(scanContextsMatch({ ...scanCtx, bandTouched: false }, scanCtx), true, "confirming same band is not a change");
  const base = { livePanelId: "electrolytes", targetPanelId: "electrolytes",
    liveContext: { ...scanCtx }, scanContext: scanCtx, hasWork: true };
  assert.equal(scanLandingDecision(base), "merge");
  assert.equal(scanLandingDecision({ ...base,
    liveContext: { ...scanCtx, patientLabel: "Bed 9" } }), "stash",
    "same panel, changed context stashes — never merges");
  assert.equal(scanLandingDecision({ ...base, targetPanelId: "cbc" }), "stash");
  assert.equal(scanLandingDecision({ ...base, hasWork: false }), "none");
  // probed leak: {k:0} must not survive into another panel/context grid
  assert.deepEqual(preservedUnitSel({ glucose: "99" }, { k: 0 }, false), {});
  assert.deepEqual(preservedUnitSel({ glucose: "99", k: "" }, { k: 0 }, true), { k: 0 });
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/scanLandingDecision\(\{/.test(tool) && /decision === "merge"/.test(tool));
  assert.ok(/preservedUnitSel\(\s*prefill, unitSelRef\.current, decision === "merge"\)/.test(tool),
    "unitSel gated on merge decision");
});

test("10C-W2 picker stash/confirm + stash-full landing refuses preserving grid", () => {
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/onPress=\{\(\) => openPanelFromPicker\(panel\)\}/.test(tool), "picker never bare-openPanel");
  assert.ok(!/onPress=\{\(\) => openPanel\(panel\)\}/.test(tool));
  assert.ok(/was NOT opened: your current/.test(tool), "picker stash-full refuses navigation");
  assert.ok(/scan was read but NOT opened/.test(tool), "landing stash-full refuses opening");
  assert.ok(/return "refused-full";/.test(tool));
  assert.ok(/scan panel was NOT reopened over it/.test(tool), "failOpen stash-full refuses reopening");
  // behavioural bound still: full stash refuses, nothing evicted
  const base = { panelId: "electrolytes", values: { k: "1" }, unitSel: {},
    conflicts: {}, uncertainIds: {},
    context: { band: "child", sex: "unspecified", patientLabel: "", bandTouched: true } };
  const full = Array.from({ length: MAX_STASH_ENTRIES }, (_, i) =>
    ({ ...base, values: { k: String(i) } }));
  assert.equal(pushStashEntry(full, { ...base, values: { k: "99" } }).outcome, "refused-full");
});

await atest("10C-W3 backup snapshot failure blocks; undo confirm+redo keep additions", async () => {
  assert.ok(backupSnapshotProblem(null, false), "profile parse failure blocks");
  assert.ok(backupSnapshotProblem("nope", false));
  assert.ok(backupSnapshotProblem([], true), "history load failure blocks");
  assert.equal(backupSnapshotProblem([], false), null);
  // additions/edits after baseline survive restore, counted
  const target = [{ id: "a", v: 1 }, { id: "b", v: 2 }];
  const baseline = [{ id: "a", v: 9 }, { id: "b", v: 2 }];
  const current = [{ id: "a", v: 10 }, { id: "b", v: 2 }, { id: "c", v: 3 }];
  const merged = mergeRestoreAdditions(target, baseline, current, 200);
  assert.equal(merged.keptAdditions, 2, "edit a + addition c kept");
  assert.deepEqual(merged.entries.map((e) => [e.id, e.v]),
    [["b", 2], ["a", 10], ["c", 3]], "no overwrite of additions/edits");
  assert.ok(mergeRestoreAdditions(target, baseline, current, 2).problem, "over-cap refuses");
  // snapshot hook aborts inside queue with nothing written
  resetStore();
  const now = Date.now();
  const before = JSON.stringify([{ id: "h1", ts: now - 1000, panelId: "electrolytes", band: "child", values: { k: 4 } }]);
  globalThis.__labStore["lab_scan_history_v1"] = before;
  const res = await replaceHistoryAndRun(
    [{ id: "h2", ts: now - 500, panelId: "electrolytes", band: "child", values: { k: 5 } }],
    async () => { throw new Error("must not run"); },
    { beforeReplace: async () => false });
  assert.deepEqual([res.ok, res.stage, res.rolledBack], [false, "snapshot", true]);
  assert.equal(globalThis.__labStore["lab_scan_history_v1"], before, "nothing written");
  const tool = readSrc("artifacts/picu-drug-dose/components/features/BackupTool.tsx");
  assert.ok(/Import BLOCKED/.test(tool) && /beforeReplace/.test(tool), "snapshot failure blocks import");
  assert.ok(/Undo this import\?/.test(tool) && /Redo this import\?/.test(tool), "undo+redo confirmed with counts");
  assert.ok(/KEPT, not overwritten/.test(tool));
  resetStore();
});

await atest("10C-W4 droppedUnknownKeys named client+server; absent sibling named on 422", async () => {
  const elec = panel("electrolytes");
  const a = applyScanCore(elec, {
    values: { "electrolytes:na": 140 },
    units: { "electrolytes:na": "mmol/L" },
    uncertain: [], droppedUnknownKeys: 2,
    droppedUnknownKeyNames: ["cbc:hb", "unknown:x"],
  });
  assert.ok(a.unknownKeys.includes("cbc:hb"), "server-stripped names surfaced");
  assert.ok(a.droppedNotes.some((n) => /2 reading\(s\).*cbc:hb/.test(n)), a.droppedNotes.join("|"));
  assert.ok(/cbc:hb/.test(droppedReadingsNote(1, ["cbc:hb"], [])));
  assert.ok(/electrolytes:k/.test(droppedReadingsNote(0, [], ["electrolytes:k"])),
    "absent-sibling analyte named");
  const analytes = [
    { key: "electrolytes:k", name: "K", unit: "mmol/L", kind: "numeric" },
    { key: "electrolytes:na", name: "Na", unit: "mmol/L", kind: "numeric" },
  ];
  const call = () => handler({ httpMethod: "POST", headers: { "x-nf-client-connection-ip": "198.51.100.21" },
    body: JSON.stringify({ image: imgUrl, panel: "electrolytes", analytes }) });
  mockFetch(JSON.stringify({ detectedPanel: "electrolytes",
    values: { "electrolytes:na": 140, "cbc:hb": 12 },
    units: { "electrolytes:na": "mmol/L", "cbc:hb": "g/dL", "unknown:x": "mg/dL" },
    uncertain: [] }));
  let r = await call();
  let b = JSON.parse(r.body);
  assert.equal(r.statusCode, 200);
  assert.ok(b.droppedUnknownKeyNames.includes("cbc:hb"), JSON.stringify(b));
  assert.ok(b.droppedUnknownKeyNames.includes("unknown:x"));
  assert.equal(b.droppedUnknownKeys, b.droppedUnknownKeyNames.length, "distinct count");
  // absent-sibling-only scan: 422 names the dropped analyte
  mockFetch(JSON.stringify({ detectedPanel: "electrolytes",
    values: {}, units: { "electrolytes:k": "mmol/L" }, uncertain: [] }));
  r = await call(); b = JSON.parse(r.body);
  assert.equal(r.statusCode, 422);
  assert.ok(b.droppedReadingKeys.includes("electrolytes:k"), JSON.stringify(b));
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/droppedUnknownKeyNames/.test(tool) && /emptyScanNote\(e\)/.test(tool),
    "client reads + surfaces names incl. empty path");
});

test("10C-M1 backup staging generation, paste invalidation, honest counts", () => {
  const gate = new BackupStageGate();
  const t1 = gate.begin(); const t2 = gate.begin();
  assert.equal(gate.isCurrent(t1), false, "late staging cannot replace newer");
  assert.equal(gate.isCurrent(t2), true);
  gate.invalidate();
  assert.equal(gate.isCurrent(t2), false, "paste edit invalidates");
  assert.notEqual(backupDataFingerprint([], []), backupDataFingerprint([{ id: "p" }], []));
  const tool = readSrc("artifacts/picu-drug-dose/components/features/BackupTool.tsx");
  assert.ok(/could not be read/.test(tool) && /currentProfiles: number \| null/.test(tool),
    "counts null, never lying 0");
  assert.ok(/changed since this import was staged/.test(tool), "confirm re-reads counts");
  assert.ok(/Staged import cancelled because the pasted text changed/.test(tool));
});

test("10C-M2 load-failed banner on input/results (source)", () => {
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/historyLoadFailed/.test(tool) && /renderLoadFailed/.test(tool));
  assert.ok((tool.match(/\{renderLoadFailed\(\)\}/g) || []).length >= 2,
    "banner on input AND results");
  assert.ok(/flags below use PUBLISHED ranges only/.test(tool));
  assert.ok(/delta\/trend comparison below may be incomplete/.test(tool));
});

await atest("10C-M3 cancel pre-fetch, queued cancelled class, enqueue recheck", async () => {
  assert.equal(scanFailureOutcome(Object.assign(new Error("SCAN_CANCELLED"),
    { code: "SCAN_CANCELLED" })), "cancelled");
  const gate = new QueuedSendGate(new ScanGate());
  const outcome = await gate.send({ id: "q-cancel" }, {
    request: async () => { const e = new Error("SCAN_CANCELLED"); e.code = "SCAN_CANCELLED"; throw e; },
    identify: () => panel("electrolytes"), remove: async () => [], apply: () => true,
  });
  assert.equal(outcome, "cancelled", "not still-unreachable");
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(tool.indexOf("registerCancel?.(() => { userCancelled = true;") <
            tool.indexOf("await loadUserGeminiKeyResult()"),
    "cancel registered before BYOK await");
  assert.ok(/if \(userCancelled\) \{ registerCancel\?\.\(null\); throw cancelledError\(\); \}/.test(tool),
    "cancel during key load never sends");
  assert.ok(/cancelRequested \|\| patientGenRef\.current !== startPatientGen/.test(tool),
    "enqueue await rechecked");
});

test("10C-M4 settings draft baseline, reset-on-persist, BYOK remove clears parent draft", () => {
  const settings = readSrc("artifacts/picu-drug-dose/components/lab/LabSettingsView.tsx");
  assert.ok(/loadedFields\?: string/.test(settings) && /draft\?\.loadedFields/.test(settings),
    "baseline persisted with draft");
  assert.ok(/loadedFields: loadedFieldsRef\.current/.test(settings));
  assert.ok(/refill from published defaults ONLY when the reset/.test(settings));
  assert.ok(/loadedFieldsRef\.current = published\.join/.test(settings));
  const byok = readSrc("artifacts/picu-drug-dose/components/ai/ByokSettings.tsx");
  assert.ok(/clear the PARENT draft even if this view unmounted/.test(byok));
  assert.ok(byok.indexOf('onDraftChange?.("");') < byok.indexOf("if (!mountedRef.current || gen !== genRef.current) return;"),
    "parent draft cleared regardless of mount");
});

test("10C-M5 dropped-raw expiry wording matches behaviour (source)", () => {
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/preserved \(capped\) for up to 30 days/.test(tool));
  assert.ok(/no\/old timestamp, or a future timestamp \(more than 5 minutes ahead\), are not preserved and are deleted on the next history write/.test(tool));
  assert.ok(!/preserved \(capped\) until you purge them below/.test(tool),
    "no purge-only promise");
  const backup = readSrc("artifacts/picu-drug-dose/components/features/BackupTool.tsx");
  assert.ok(/expire after 30 days/.test(backup));
});

test("10C-m1 confirm eviction never duplicates current draw; new-draw affordance", () => {
  const rec = new ConfirmRecorder();
  const first = rec.record("fp-0", 1000); rec.markSaved(first.token);
  for (let i = 1; i < 60; i++) rec.record(`fp-${i}`, 1000 + i);
  const again = rec.record("fp-0", 5000);
  assert.equal(again.isNew, false, "oldest in current draw still dedupes after 50+");
  assert.equal(again.ts, 1000);
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/New draw — same values \(repeat sample\)/.test(tool));
});

test("10C-m2/m3 stash dedupe order-insensitive; conflict chips include current", () => {
  const base = { panelId: "electrolytes", values: { k: "4" }, unitSel: {},
    conflicts: { k: [4, 6] }, uncertainIds: {},
    context: { band: "child", sex: "unspecified", patientLabel: "", bandTouched: true } };
  assert.equal(stashEntryKey(base),
    stashEntryKey({ ...base, conflicts: { k: [6, 4] } }), "[4,6] == [6,4]");
  assert.equal(pushStashEntry([base],
    { ...base, conflicts: { k: ["6", "4"] } }).outcome, "duplicate");
  assert.deepEqual(conflictChipValues(["5.9", "6.4"], "6.1"), ["5.9", "6.4", "6.1"],
    "current scan reading is a chip");
  assert.deepEqual(conflictChipValues(["5.9", "6.4"], "5.9"), ["5.9", "6.4"]);
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/Use current field value/.test(tool) && !/Use typed value/.test(tool));
});

test("10C-m4 backup export single snapshot inside history queue (source)", () => {
  const tool = readSrc("artifacts/picu-drug-dose/components/features/BackupTool.tsx");
  assert.ok(/runHistoryWriteExclusive\(async \(\) => \{\s*const raw1/.test(tool),
    "profiles read inside queue");
  assert.ok(/snap\.raw1 !== snap\.raw2/.test(tool), "mid-export profile change refuses");
});

/* ── Loop 11C regression ────────────────────────────────────────────── */

await atest("11C-W1 queued restore failure surfaced; payload preserved with retry; restore keeps id/ts/order", async () => {
  const resp = { detectedPanel: "electrolytes",
    values: { "electrolytes:k": 5 }, units: { "electrolytes:k": "mmol/L" }, uncertain: [] };
  const mk = (restore, apply) => new QueuedSendGate(new ScanGate()).send({ id: "q1" }, {
    request: async () => resp, identify: () => panel("electrolytes"),
    validate: () => true, remove: async () => [], apply, restore });
  // apply refused (stash-full) + restore returns null -> restore-failed, NOT empty
  assert.equal(await mk(async () => null, () => false), "restore-failed");
  // apply throws + restore throws -> restore-failed, NOT error
  assert.equal(await mk(async () => { throw new Error("storage"); },
    () => { throw new Error("apply"); }), "restore-failed");
  // restore succeeds -> original outcomes stand
  assert.equal(await mk(async () => [], () => false), "empty");
  assert.equal(await mk(async () => [], () => { throw new Error("apply"); }), "error");
  // restoreQueuedScan: original id/ts, timestamp order, full refuses
  resetStore();
  const now = Date.now();
  const older = { id: "q-old", ts: now - 2000, panelId: "cbc", band: "child",
    sex: "unspecified", images: [imgUrl] };
  const newer = { id: "q-new", ts: now - 1000, panelId: "cbc", band: "child",
    sex: "unspecified", images: ["data:image/jpeg;base64,BBBB"] };
  globalThis.__labStore["lab_scan_queue_v1"] = JSON.stringify([newer]);
  const back = await restoreQueuedScan(older);
  assert.deepEqual(back.map((x) => x.id), ["q-new", "q-old"], "order by original ts");
  assert.equal(back[1].ts, older.ts, "original timestamp kept");
  assert.deepEqual((await restoreQueuedScan(older)).map((x) => x.id),
    ["q-new", "q-old"], "already-back is idempotent, no duplicate");
  globalThis.__labFail = { set: true };
  assert.equal(await restoreQueuedScan({ ...older, id: "q-x" }), null,
    "storage failure = restore failure, named");
  globalThis.__labFail = null;
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/restore-failed/.test(tool) && /could NOT be put back/.test(tool));
  assert.ok(/renderRestoreFailed/.test(tool) && /Put it back under Pending scans/.test(tool),
    "payload held in banner with retry");
  assert.ok(!/applyRefusedFull[\s\S]{0,200}stays under Pending scans — restore or discard a preserved entry, then send it again/.test(tool)
    || /outcome === "restore-failed"/.test(tool));
  resetStore();
});

test("11C-W2 backup paste edit invalidates all phases; busy lock before stage token", () => {
  const gate = new BackupStageGate();
  const staging = gate.begin();
  gate.invalidate(); // paste edit while staging in flight
  assert.equal(gate.isCurrent(staging), false, "in-flight staging invalidated");
  const confirmToken = gate.currentToken();
  gate.invalidate(); // paste edit while confirm running
  assert.equal(gate.isCurrent(confirmToken), false, "running confirm invalidated");
  const tool = readSrc("artifacts/picu-drug-dose/components/features/BackupTool.tsx");
  const stage = tool.slice(tool.indexOf("const stageImport"));
  assert.ok(stage.indexOf("if (!beginBusy())") < stage.indexOf("stageGateRef.current.begin()"),
    "busy lock taken before generation token");
  assert.ok(/was NOT staged/.test(tool), "refused staging explained, not silent");
  assert.ok(/editable=\{!busy\}/.test(tool), "paste disabled while busy");
  const onChange = tool.slice(tool.indexOf("onChangeText={(t) => {"));
  assert.ok(onChange.indexOf("stageGateRef.current.invalidate();") <
            onChange.indexOf("if (pendingImport)"),
    "invalidation unconditional, not pending-only");
  assert.ok(/pasteChangedInQueue/.test(tool) && /currentToken\(\)/.test(tool),
    "confirm checks token before writing");
});

test("11C-W3 picker grid context is a real stamp; home change resets tick + blocks resume", () => {
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/gridContextRef/.test(tool), "grid stamp exists");
  assert.ok(/context: \{ \.\.\.\(gridContextRef\.current \?\? contextRef\.current\) \}/.test(tool),
    "capture uses stamp, not capture-time context");
  assert.ok(/scanContextsMatch\(captured\.context, contextRef\.current\)/.test(tool),
    "stamp compared against current home context");
  assert.ok(/liveContext: liveGridContext\(\)/.test(tool), "merge binds stamp");
  assert.ok(/patient context changed since that/.test(tool),
    "changed-context same-panel grid stashed labelled, fresh grid opens");
  // home chips reset confirm tick exactly like input chips
  // (2026-12-26: the band chip goes through pickBand, which resets
  // the tick and clears a contradicting exact age — count it too)
  const home = tool.slice(tool.indexOf('if (screen.kind === "panels")'),
    tool.indexOf('if (screen.kind === "history")'));
  assert.ok((home.match(/setConfirmed\(false\)|pickBand\(b\.id, false\)/g) || []).length >= 4,
    "home band + sex chips reset the confirm tick");
  assert.ok(/const pickBand = \(b: AgeBand, onGrid: boolean\) => \{[\s\S]*?setConfirmed\(false\)/.test(tool),
    "pickBand itself resets the confirm tick");
  // behavioural identity: stamp vs changed home context never matches
  const stamp = { band: "child", sex: "female", patientLabel: "Bed 4" };
  assert.equal(scanContextsMatch(stamp, { ...stamp, band: "infant" }), false);
  assert.equal(scanContextsMatch(stamp, { ...stamp, sex: "male" }), false);
  assert.equal(scanContextsMatch(stamp, { ...stamp }), true);
});

test("11C-W4 undo/redo never resurrect deletions; duplicate ids refused", () => {
  // probed case: a deleted after import stays deleted
  const m = mergeRestoreAdditions(
    [{ id: "a", v: 1 }, { id: "b", v: 2 }],
    [{ id: "a", v: 1 }, { id: "b", v: 9 }],
    [{ id: "b", v: 9 }], 200);
  assert.deepEqual(m.entries.map((e) => e.id), ["b"], "deletion kept, not resurrected");
  assert.equal(m.keptDeletions, 1);
  assert.equal(m.keptAdditions, 0);
  // deletion + addition + edit together
  const m2 = mergeRestoreAdditions(
    [{ id: "a", v: 1 }, { id: "b", v: 2 }, { id: "c", v: 3 }],
    [{ id: "a", v: 1 }, { id: "b", v: 2 }, { id: "c", v: 3 }],
    [{ id: "b", v: 20 }, { id: "d", v: 4 }], 200);
  assert.deepEqual(m2.entries.map((e) => [e.id, e.v]), [["b", 20], ["d", 4]]);
  assert.equal(m2.keptDeletions, 2, "a and c stay deleted");
  assert.equal(m2.keptAdditions, 2, "edit b + addition d kept");
  // duplicate ids anywhere refuse before writing
  for (const [t, b, c] of [
    [[{ id: "a" }, { id: "a" }], [], []],
    [[], [{ id: "a" }, { id: "a" }], []],
    [[{ id: "a", v: 1 }], [{ id: "a", v: 1 }], [{ id: "a", v: 1 }, { id: "a", v: 2 }]],
  ]) {
    const r = mergeRestoreAdditions(t, b, c, 200);
    assert.ok(r.problem && /duplicate/.test(r.problem), "duplicate ids refused");
    assert.deepEqual(r.entries, [], "nothing written on duplicate refusal");
  }
  const tool = readSrc("artifacts/picu-drug-dose/components/features/BackupTool.tsx");
  assert.ok(/keptProfileDeletions/.test(tool) && /stay DELETED, not restored/.test(tool),
    "deletions counted on confirm card");
  assert.ok(/kept deleted, not restored/.test(tool), "deletions named in result");
});

test("11C-M1 load-failed caveat travels to share/print/AI", () => {
  assert.equal(loadFailedCaveat(false, false), "");
  assert.ok(/PUBLISHED ranges only/.test(loadFailedCaveat(true, false)));
  assert.ok(/delta\/trend/.test(loadFailedCaveat(false, true)));
  assert.ok(/PUBLISHED/.test(loadFailedCaveat(true, true)) &&
            /delta\/trend/.test(loadFailedCaveat(true, true)));
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/notes: exportNotes/.test(tool), "share + print carry caveat notes");
  assert.ok((tool.match(/notes: exportNotes/g) || []).length >= 2);
  assert.ok(!/aiContextNotes/.test(tool), "AI explain context removed 2026-12-13");
});

test("11C-M2 empty-scan failOpen keeps dropped + rejected notes", () => {
  const elec = panel("electrolytes");
  const a = applyScanCore(elec, {
    values: { "electrolytes:k": 5 },
    units: { "electrolytes:k": "furlongs" },
    uncertain: [], droppedUnknownKeys: 1, droppedUnknownKeyNames: ["cbc:hb"],
  });
  assert.equal(a.usableCount, 0, "unknown-unit only = empty extraction");
  const detail = emptyExtractionDetail(a);
  assert.ok(/cbc:hb/.test(detail), `dropped name in detail: ${detail}`);
  assert.ok(a.rejectedNotes.length === 0 || detail.includes(a.rejectedNotes[0]),
    "rejected-unit note in detail");
  assert.ok(detail.length > 2, "detail non-empty");
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/lastEmptyDetailRef\.current = emptyExtractionDetail\(applied\)/.test(tool));
  assert.ok(/no usable values were extracted\$\{lastEmptyDetailRef\.current\}/.test(tool),
    "failOpen message carries the detail");
});

test("11C-M3 settings/BYOK completion never clobbers a newer draft", () => {
  const submitted = { panelId: "cbc", analyteId: "hb", low: "10", loadedFields: "9|" };
  assert.equal(completionDraftIsCurrent(submitted, { ...submitted }), true);
  assert.equal(completionDraftIsCurrent(submitted,
    { ...submitted, loadedFields: "10|" }), true, "baseline move is not an edit");
  assert.equal(completionDraftIsCurrent(submitted,
    { ...submitted, analyteId: "wbc", low: "4" }), false, "newer edit wins");
  assert.equal(completionDraftIsCurrent("AIza-old", "AIza-old"), true);
  assert.equal(completionDraftIsCurrent("AIza-old", "AIza-new-typed"), false,
    "newer BYOK draft never cleared by old remove");
  const settings = readSrc("artifacts/picu-drug-dose/components/lab/LabSettingsView.tsx");
  assert.ok(/emitCompletionDraft\(submittedDraft/.test(settings));
  assert.ok(/currentDraft/.test(settings) && /currentByokDraft/.test(settings));
  const byok = readSrc("artifacts/picu-drug-dose/components/ai/ByokSettings.tsx");
  assert.ok(/completionDraftIsCurrent\(submittedDraft, currentDraft\(\)\)/.test(byok));
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/currentDraft=\{\(\) => settingsDraftRef\.current\}/.test(tool));
  assert.ok(/currentByokDraft=\{\(\) => byokDraftRef\.current\}/.test(tool));
});

test("11C-M4 conflict chip identity: alt-unit digits never impersonate primary", () => {
  // B12 field 300 pmol/L (current) vs conflict 300 pg/mL (primary)
  const chips = conflictChips(["300", "450"], "300");
  assert.deepEqual(chips, [
    { value: "300", source: "conflict" },
    { value: "450", source: "conflict" },
    { value: "300", source: "current" },
  ], "equal digits are separate chips by identity");
  assert.deepEqual(conflictChips(["5.9", "6.4"], ""), [
    { value: "5.9", source: "conflict" }, { value: "6.4", source: "conflict" },
  ], "no current chip when field empty");
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/conflictChips\(conflictValues, value\)/.test(tool));
  assert.ok(/selected=\{isCurrent\}/.test(tool), "only current chip selected");
  assert.ok(!/selected=\{cv === value\.trim\(\)\}/.test(tool),
    "no string-equality selection");
  assert.ok(/\(current field\)/.test(tool), "current chip labelled");
});

test("11C-M5 dropped-raw wording: reminders + future timestamps (source)", () => {
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(!/preserved \(capped\) until purged below/.test(tool),
    "no purge-only reminder promise");
  assert.ok(/stored reminder\(s\) were unreadable[\s\S]{0,200}up to 30 days/.test(tool));
  assert.ok(/future timestamp \(more than 5 minutes ahead\)/.test(tool),
    "future-ts expiry named");
  assert.ok((tool.match(/future timestamp \(more than 5 minutes ahead\)/g) || []).length >= 3,
    "history + queue + purge banner all name it");
  assert.ok(!/other items stay until purged/.test(tool),
    "purge banner no longer lumps reminders into purge-only");
});

test("11C-m1 stash dedupe semantic: cosmetic differences are one entry", () => {
  const base = { panelId: "cbc", values: { hb: "1" }, unitSel: {},
    conflicts: {}, uncertainIds: {},
    context: { band: "child", sex: "unspecified", patientLabel: "Bed 4", bandTouched: true } };
  assert.equal(stashEntryKey(base), stashEntryKey({ ...base,
    values: { hb: "1 ", wbc: "" }, uncertainIds: { hb: false },
    unitSel: { hb: -1 },
    context: { ...base.context, patientLabel: " Bed 4 " } }),
    "trim/false/-1/empty/label-trim all dedupe");
  assert.notEqual(stashEntryKey(base), stashEntryKey({ ...base,
    uncertainIds: { hb: true } }), "real uncertain mark still distinct");
  assert.notEqual(stashEntryKey(base), stashEntryKey({ ...base,
    unitSel: { hb: 0 } }), "real alt-unit still distinct");
  assert.equal(pushStashEntry([base], { ...base, values: { hb: " 1" } }).outcome,
    "duplicate");
});

test("11C-m2 ConfirmRecorder bounded; recent draw still dedupes", () => {
  const rec = new ConfirmRecorder();
  rec.record("fp-0", 1000);
  for (let i = 1; i < 5000; i++) rec.record(`fp-${i}`, 1000 + i);
  const recent = rec.record("fp-4999", 99999);
  assert.equal(recent.isNew, false, "recent fingerprint dedupes");
  assert.equal(recent.excludeTs.length <= 1000, true,
    `chain bounded: ${recent.excludeTs.length}`);
  const oldest = rec.record("fp-0", 100000);
  assert.equal(oldest.isNew, true, "oldest evicted past hard cap (bounded, named)");
});

await atest("11C-m3 dropped-name accounting + queued cancel during removal", async () => {
  // server: two distinct long keys sharing an 80-char prefix count as 2
  const prefix = "x".repeat(85);
  mockFetch(JSON.stringify({ detectedPanel: "electrolytes",
    values: { "electrolytes:na": 140, [`${prefix}a`]: 1, [`${prefix}b`]: 2 },
    units: { "electrolytes:na": "mmol/L" }, uncertain: [] }));
  let r = await handler({ httpMethod: "POST",
    headers: { "x-nf-client-connection-ip": "198.51.100.31" },
    body: JSON.stringify({ image: imgUrl, panel: "electrolytes",
      analytes: [{ key: "electrolytes:na", name: "Na", unit: "mmol/L", kind: "numeric" }] }) });
  let b = JSON.parse(r.body);
  assert.equal(r.statusCode, 200);
  assert.equal(b.droppedUnknownKeys, 2, "full-key dedupe: distinct long keys count 2");
  assert.ok(b.droppedUnknownKeyNames.every((n) => n.length <= 80), "names truncated");
  assert.equal(typeof b.droppedReadingCount, "number", "total dropped count present");
  // client note shows total beyond capped names
  const note = droppedReadingsNote(0, [], ["electrolytes:k"], 25);
  assert.ok(/25 reading\(s\)/.test(note), note);
  // cancel during removal: not opened, entry restored, cancelled outcome
  let cancelled = false, restored = false, applied = false;
  const outcome = await new QueuedSendGate(new ScanGate()).send({ id: "q-c" }, {
    request: async () => ({ detectedPanel: "electrolytes",
      values: { "electrolytes:k": 5 }, units: { "electrolytes:k": "mmol/L" }, uncertain: [] }),
    identify: () => panel("electrolytes"), validate: () => true,
    isCancelled: () => cancelled,
    remove: async () => { cancelled = true; return []; },
    apply: () => { applied = true; return true; },
    restore: async () => { restored = true; return []; },
  });
  assert.equal(outcome, "cancelled");
  assert.equal(applied, false, "cancel during removal never opens");
  assert.equal(restored, true, "entry put back");
});

test("11C-m4 stash swap net-zero at full stash; share dismissed not ready (source)", () => {
  const tool = readSrc("artifacts/picu-drug-dose/components/lab/LabScanTool.tsx");
  assert.ok(/swap is net-zero/.test(tool));
  assert.ok(tool.indexOf("stashRef.current = stashRef.current.filter((e) => e.id !== st.id);") <
            tool.indexOf("pushStash(current) === \"refused-full\""),
    "restored entry leaves before current grid enters");
  const backup = readSrc("artifacts/picu-drug-dose/components/features/BackupTool.tsx");
  assert.ok(/Share\.dismissedAction/.test(backup) &&
            /share sheet was dismissed, so the backup was NOT saved/.test(backup),
    "dismissed share never reported ready");
});


console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
