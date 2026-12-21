/**
 * Loop 21C (labs/Lab Scan) — reaudit-loop20-3 M1/M2/m1 structural fix:
 * conversion underflow false-0 (conflict/cycle/merge/toPrimary class),
 * machine grid strings refused by the grid parser (ambiguous x.xxx,
 * cholesterol toggle stuck, conflict "Infinity", voice String(value)
 * exponent/Infinity), conversion-note "Infinity".
 * Hunt beyond reaudit-20's 59,302 cases: exhaustive per-analyte apply
 * surfaces + merge/conflict/cycle directions + 20k random-bit grid
 * formatting + multi-reading conflicts + voice shapes.
 * Invariant: every machine-written grid string parses under the real
 * grid options (allowNegative only BE, ambiguousDotThousands per
 * analyte), preserves nonzero/censor, is plain-decimal; otherwise the
 * surface refuses / named-drops / keeps the impossible reading verbatim.
 * Run: TMPDIR=~/workspace/.tmp-test node tests/audit-loop21c.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop21c-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/labRanges.ts","constants/labUnits.ts","lib/labParse.ts",
  "lib/labScanCore.ts","lib/labVoice.ts",
  "--outDir", outDir, "--module","commonjs","--target","es2021","--moduleResolution","node","--skipLibCheck","--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = require(join(outDir,"constants/labRanges.js"));
const U = require(join(outDir,"constants/labUnits.js"));
const P = require(join(outDir,"lib/labParse.js"));
const S = require(join(outDir,"lib/labScanCore.js"));
const V = require(join(outDir,"lib/labVoice.js"));
const BANDS = ["neonate","infant","child","adolescent","adult"];
let seed = 21001212;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
let cases = 0; const violations = [];
const check = (c, m) => { if (!c && violations.length < 60) violations.push(m); else if (!c) violations.push("…"); };
const all = R.LAB_PANELS.flatMap(p => p.analytes.map(a => ({ panel: p, a })));
const numeric = all.filter(x => x.a.kind === "numeric");
const gridOpts = id => ({ allowNegative: id === "be", ambiguousDotThousands: P.isAmbiguousDotThousands(id) });
const BAD_NOTE = /Infinity|\d[eE][+-]\d/;
const checkGrid = (str, id, label, expectNonzero = false, expectCensor = undefined) => {
  check(typeof str === "string" && !/Infinity|NaN|[eE][+-]/.test(str), `${label} non-plain ${id} -> ${JSON.stringify(str)}`);
  const back = typeof str === "string" ? P.parseLabInput(str, gridOpts(id)) : null;
  check(back !== null, `${label} grid-unparseable ${id} -> ${JSON.stringify(str)}`);
  if (back) {
    if (expectNonzero) check(back.value !== 0, `${label} false-0 ${id} -> ${str}`);
    if (expectCensor !== undefined) check((back.censored ?? "") === expectCensor, `${label} censor ${id} ${str} want ${expectCensor}`);
  }
  return back;
};

// --- A: census + unverified 11 (2026-12-20: adult CEA/CA-125/CA 19-9/PSA removed) (unchanged, no invented ranges)
{
  const kinds = { numeric: 0, qualitative: 0, note: 0 };
  let unverified = [], composites = 0, maxPanel = 0;
  for (const p of R.LAB_PANELS) {
    maxPanel = Math.max(maxPanel, p.analytes.length);
    for (const a of p.analytes) {
      kinds[a.kind]++;
      if (a.unverified) unverified.push(a.id);
      for (const b of BANDS) if (R.isSubAgeComposite(a, b)) composites++;
    }
  }
  assert.equal(R.LAB_PANELS.length, 22);
  assert.equal(all.length, 180);
  assert.deepEqual(kinds, { numeric: 123, qualitative: 41, note: 16 });
  assert.equal(maxPanel, 15);
  assert.equal(composites, 303 /* K3: K1 57 composites labelled every band */);
  assert.deepEqual(unverified.sort(), ["afp","ag-ratio","bhb","fluid-ada","globulin","il6","pth","spo2","tsat","vldl"]);
  console.log("PASS 21C-A census 22/180 (123/41/16), 10 unverified labelled, 303 composites");
}

// --- B: formatGridDecimal exactness (structured + 20k random bit patterns)
{
  check(typeof U.formatGridDecimal === "function", "B formatGridDecimal missing");
  if (typeof U.formatGridDecimal === "function") {
    const ids = ["wbc", "chol", "glucose", "be", "k", "plt"];
    const structured = [0, -0, 5e-324, -5e-324, 1e-12, 1e-7, 1e-6, 0.001, 1, 1.234, 12.345, 12, 100, 212.684, 999.999, 1e6, 1e21, 1e100, 1e307, Number.MAX_VALUE, -1.234, -12.345, -12, 0.123, 1000.001];
    const dv = new DataView(new ArrayBuffer(8));
    const vals = [...structured];
    for (let i = 0; i < 20000; i++) {
      dv.setUint32(0, Math.floor(rnd() * 4294967296));
      dv.setUint32(4, Math.floor(rnd() * 4294967296));
      const v = dv.getFloat64(0);
      if (Number.isFinite(v)) vals.push(v);
    }
    for (const v of vals) for (const id of ids) {
      cases++;
      const s = U.formatGridDecimal(v, id);
      const back = P.parseLabInput(s ?? "", { allowNegative: true, ambiguousDotThousands: P.isAmbiguousDotThousands(id) });
      check(s !== null && back !== null && back.value === v, `B grid roundtrip ${id} ${v} -> ${s} -> ${back?.value}`);
      check(s !== null && !/[eE]/.test(s), `B exponent ${id} ${v} -> ${s}`);
    }
    check(U.formatGridDecimal(Infinity, "k") === null && U.formatGridDecimal(NaN, "k") === null, "B non-finite must refuse (null)");
    // named shapes
    check(U.formatGridDecimal(12.345, "wbc") === "12.3450", `B wbc pad ${U.formatGridDecimal(12.345, "wbc")}`);
    check(U.formatGridDecimal(212.684, "chol") === "212.6840", `B chol pad ${U.formatGridDecimal(212.684, "chol")}`);
    check(U.formatGridDecimal(1, "glucose") === "1", "B plain 1 stays 1");
    check(U.formatGridDecimal(12, "wbc") === "12", "B integer stays integer");
  }
  console.log("PASS 21C-B formatGridDecimal exact/grid-safe (random bits + structured)");
}

// --- C: exhaustive applyScanCore surfaces (127 x magnitudes x censor x unit)
{
  const mags = [0, 5e-324, 1e-12, 1e-7, 1e-6, 0.001, 1.234, 12.345, 5.5, 999.999, 1e6, 1e21, 1e100, 1e302, 1e307, Number.MAX_VALUE, 12];
  const censors = [null, "<", ">", "≤", "≥"];
  // one panel per analyte id (first occurrence) to bound duplicate work
  const seen = new Set(); const uniq = numeric.filter(({ a }) => !seen.has(a.id) && seen.add(a.id));
  for (const { panel, a } of uniq) {
    const altUnit = U.scanAltUnits(a.id)[0] ?? null;
    const unitVariants = [a.unit, altUnit, null, "furlongs"];
    for (const v of mags) for (const cen of censors) for (const unit of unitVariants) {
      cases++;
      const key = `${panel.id}:${a.id}`;
      const resp = { values: { [key]: v }, units: { [key]: unit } };
      if (cen) resp.censored = { [key]: cen };
      if (a.id === "urea") resp.printedNames = { [key]: "Urea" };
      const r = S.applyScanCore(panel, resp);
      const pre = r.prefill[a.id];
      if (pre !== undefined) checkGrid(pre, a.id, `C apply v=${v} cen=${cen} unit=${unit}`, v !== 0, cen ?? "");
      else check(r.uncertain[a.id] === true, `C apply absent must block ${a.id} v=${v} cen=${cen} unit=${unit}`);
      for (const note of [...r.conversionNotes, ...r.rejectedNotes, ...r.droppedNotes])
        check(!BAD_NOTE.test(note), `C note non-plain ${a.id} v=${v} unit=${unit}: ${note.slice(0, 120)}`);
    }
  }
  // named: WBC 12.345 primary prefills grid-safe, confirmable
  const cbc = R.LAB_PANELS.find(p => p.analytes.some(a => a.id === "wbc"));
  const w = S.applyScanCore(cbc, { values: { [`${cbc.id}:wbc`]: 12.345 }, units: { [`${cbc.id}:wbc`]: "×10⁹/L" } });
  check(w.prefill.wbc === "12.3450", `C wbc prefill ${w.prefill.wbc}`);
  console.log("PASS 21C-C exhaustive apply surfaces grid-safe/refused, notes plain");
}

// --- D: merge / conflict / cycle exhaustive directions (M1+M2)
{
  const magStrs = ["0", "0." + "0".repeat(323) + "5", "0.000000000001", "0.0000001", "0.001", "1.234", "12.345", "5.5", "999.999", "1000000", "1" + "0".repeat(21), "1" + "0".repeat(100), "1" + "0".repeat(302), "1" + "0".repeat(307), "17976931348623157" + "0".repeat(292)];
  const censors = ["", "<", ">", "≤", "≥"];
  const altIds = Object.keys(U.ANALYTE_ALT_UNITS);
  const panelOf = id => R.LAB_PANELS.find(p => p.analytes.some(a => a.id === id));
  for (const id of altIds) {
    const panel = panelOf(id); if (!panel) continue;
    const nAlts = U.ANALYTE_ALT_UNITS[id].length;
    for (const ms of magStrs) for (const cen of censors) {
      const raw = cen + ms;
      const nonzero = Number(ms) !== 0;
      // conflict pick: no-alt + each alt
      for (let idx = -1; idx < nAlts; idx++) {
        cases++;
        const picked = U.conflictPickValue(raw, id, idx);
        check(!/Infinity|NaN/.test(picked), `D conflict Infinity ${id} ${raw.slice(0, 24)} idx=${idx} -> ${picked.slice(0, 40)}`);
        if (picked !== raw) checkGrid(picked, id, `D conflict idx=${idx} raw=${raw.slice(0, 24)}`, nonzero, cen);
        else check(picked === raw, "D conflict verbatim");
      }
      // cycle primary->alt and alt->primary, then cycle back
      for (let cur = -1; cur < nAlts; cur++) {
        cases++;
        const cyc = P.cycleUnitValue(id, raw, cur);
        if (!cyc || cyc.refused) continue;
        checkGrid(cyc.shown, id, `D cycle cur=${cur} raw=${raw.slice(0, 24)}`, nonzero, cen);
        cases++;
        const back = P.cycleUnitValue(id, cyc.shown, cyc.nextAltIndex);
        if (back && !back.refused) checkGrid(back.shown, id, `D cycle-back cur=${cur} raw=${raw.slice(0, 24)}`, nonzero, cen);
      }
      // merge typed (primary + each alt selection), empty scan prefill
      for (let idx = -1; idx < nAlts; idx++) {
        cases++;
        const m = S.mergeTypedIntoPrefill(panel, {}, { [id]: raw }, { [id]: idx });
        if (m.prefill[id] !== undefined) {
          checkGrid(m.prefill[id], id, `D merge idx=${idx} raw=${raw.slice(0, 24)}`, nonzero, cen);
          check(m.preserved === 1, `D merge preserved count ${id}`);
        } else {
          check(m.droppedMalformed.length === 1, `D merge silent drop ${id} idx=${idx} raw=${raw.slice(0, 24)}`);
        }
      }
    }
  }
  // named M1/M2 shapes
  const tiny = "0." + "0".repeat(323) + "5";
  check(U.conflictPickValue("<" + tiny, "glucose", 0) !== "<0", "D M1 conflict censored false-0");
  check(U.conflictPickValue(tiny, "glucose", 0) !== "0", "D M1 conflict exact false-0");
  const cycTiny = P.cycleUnitValue("glucose", tiny, -1);
  check(!cycTiny || cycTiny.refused || cycTiny.shown !== "0", `D M1 cycle false-0 ${JSON.stringify(cycTiny)}`);
  const tropPanel = panelOf("trop-i");
  const mTiny = S.mergeTypedIntoPrefill(tropPanel, {}, { "trop-i": tiny }, { "trop-i": 0 });
  check(mTiny.prefill["trop-i"] === undefined && mTiny.droppedMalformed.length === 1,
    `D M1 merge troponin tiny must named-drop ${JSON.stringify(mTiny)}`);
  check(U.conflictPickValue("1" + "0".repeat(308), "ca", 0) !== "Infinity", "D M2 conflict rounded-overflow Infinity");
  check(U.conflictPickValue("<" + "1" + "0".repeat(308), "ca", 0) !== "<Infinity", "D M2 conflict censored Infinity");
  // cholesterol toggle: 5.5 mmol/L -> mg/dL grid-safe -> back, never stuck
  const chol1 = P.cycleUnitValue("chol", "5.5", 0);
  check(chol1 && !chol1.refused && chol1.shown === "212.6840", `D chol toggle ${JSON.stringify(chol1)}`);
  const chol2 = chol1 && !chol1.refused ? P.cycleUnitValue("chol", chol1.shown, chol1.nextAltIndex) : null;
  check(chol2 && !chol2.refused, `D chol toggle-back stuck ${JSON.stringify(chol2)}`);
  if (chol2 && !chol2.refused) checkGrid(chol2.shown, "chol", "D chol back", true, "");
  console.log("PASS 21C-D merge/conflict/cycle underflow+overflow+ambiguous structural");
}

// --- E: voice finite/plain refusal + grid fill
{
  const shapes = [
    ["0.0000001", 1e-7], ["999999999999999999999", 1e21], ["9".repeat(400), null],
    ["0." + "0".repeat(400) + "1", null], ["-" + "9".repeat(400), null],
    ["zero point zero zero zero zero zero zero one", 1e-7],
    ["twelve point three four five", 12.345], ["one point zero zero zero", 1],
    ["five point five", 5.5], ["7.35", 7.35],
  ];
  for (const [raw, want] of shapes) {
    cases++;
    const v = V.parseSpokenNumber(raw);
    check(v === want, `E voice ${raw.slice(0, 30)} -> ${v} want ${want}`);
    check(v === null || Number.isFinite(v), `E voice non-finite ${raw.slice(0, 30)}`);
    if (v !== null && typeof U.formatGridDecimal === "function") {
      for (const id of ["wbc", "chol", "glucose"]) checkGrid(U.formatGridDecimal(v, id), id, `E voice fill ${raw.slice(0, 20)}`, v !== 0, "");
    }
  }
  // word-form tiny underflow: zero point (400 zeros) one -> refuse, not false 0
  cases++;
  check(V.parseSpokenNumber("zero point " + "zero ".repeat(400) + "one") === null, "E voice word tiny underflow false-0");
  // source: LabScanTool voice fill uses grid formatter, never String(value)
  const tool = readFileSync(join(appDir, "components/lab/LabScanTool.tsx"), "utf8");
  check(!/setValue\(a\.id, String\(value\)\)/.test(tool), "E LabScanTool still String(value) voice fill");
  check(/formatGridDecimal\(value, a\.id\)/.test(tool), "E LabScanTool voice grid fill missing");
  console.log("PASS 21C-E voice finite refusal + grid fill");
}

// --- F: convertScannedValue exhaustive notes/refusal (m1)
{
  const mags = [0, 5e-324, 1e-7, 0.001, 1.234, 12.345, 5.5, 999.999, 1e6, 1e21, 1e100, 1e302, 1e307, Number.MAX_VALUE];
  const seen = new Set(); const uniq = numeric.filter(({ a }) => !seen.has(a.id) && seen.add(a.id));
  for (const { a } of uniq) {
    const units = [a.unit, ...U.scanAltUnits(a.id), null, "furlongs"];
    for (const v of mags) for (const unit of units) {
      cases++;
      const r = U.convertScannedValue(a.id, a.unit, v, unit);
      check(r.primaryValue === null || (Number.isFinite(r.primaryValue) && (v === 0 || r.primaryValue !== 0)),
        `F convert false-0/nonfinite ${a.id} v=${v} unit=${unit} -> ${r.primaryValue}`);
      check(!BAD_NOTE.test(r.note), `F note non-plain ${a.id} v=${v} unit=${unit}: ${r.note.slice(0, 140)}`);
    }
  }
  const named = U.convertScannedValue("ca", "mg/dL", 1e307, "mmol/L");
  check(!/Infinity/.test(named.note), `F m1 ca note ${named.note.slice(0, 140)}`);
  console.log("PASS 21C-F convert notes plain, refusal structural");
}

// --- G: randomised multi-reading conflicts (5,000)
{
  const mags = [0, 5e-324, 1e-7, 0.001, 1.234, 12.345, 5.5, 212.684, 999.999, 1e6, 1e21, 1e100, 1e307];
  const censors = [null, "<", ">", "≤", "≥"];
  for (let t = 0; t < 5000; t++) {
    cases++;
    const { panel, a } = pick(numeric);
    const n = 2 + Math.floor(rnd() * 3);
    const vals = [], units = [], cens = [];
    for (let i = 0; i < n; i++) {
      vals.push(pick(mags));
      units.push(pick([a.unit, U.scanAltUnits(a.id)[0] ?? a.unit, null, "furlongs"]));
      cens.push(pick(censors));
    }
    const key = `${panel.id}:${a.id}`;
    const resp = { values: { [key]: vals }, units: { [key]: units }, censored: { [key]: cens } };
    if (a.id === "urea") resp.printedNames = { [key]: vals.map(() => "Urea") };
    const r = S.applyScanCore(panel, resp);
    if (r.prefill[a.id] !== undefined) checkGrid(r.prefill[a.id], a.id, `G multi prefill t=${t}`);
    for (const c of r.conflicts[a.id] ?? []) checkGrid(String(c), a.id, `G multi conflict t=${t}`);
    for (const note of [...r.conversionNotes, ...r.rejectedNotes, ...r.droppedNotes])
      check(!BAD_NOTE.test(note), `G note t=${t} ${a.id}: ${note.slice(0, 120)}`);
  }
  console.log("PASS 21C-G multi-reading conflicts grid-safe (5000)");
}

// --- H: other machine grid surfaces (calc seed / settings bounds / chips)
{
  const calc = readFileSync(join(appDir, "components/lab/LabCalcPanel.tsx"), "utf8");
  check(/formatGridDecimal\(v\)/.test(calc) && !/String\(v\)/.test(calc), "H LabCalcPanel seed String(v)");
  const settings = readFileSync(join(appDir, "components/lab/LabSettingsView.tsx"), "utf8");
  check(!/String\((cur|d)\.(low|high|critLow|critHigh)\)/.test(settings), "H LabSettingsView bound String()");
  // conflict chips: numeric readings plain/grid, qualitative verbatim
  cases += 4;
  const chips = S.conflictChips([1e-7, 12.345, "Positive"], "5.5");
  check(chips[0].value === "0.0000001", `H chip exponent ${chips[0].value}`);
  check(chips[2].value === "Positive", "H chip qualitative verbatim");
  const chips2 = S.conflictChipValues([1e21], "");
  check(!/[eE]/.test(chips2[0]), `H chipValues exponent ${chips2[0]}`);
  console.log("PASS 21C-H calc/settings/chip machine strings grid-safe");
}

const realViolations = violations.filter(v => v !== "…");
if (violations.length) {
  console.error(`FAIL 21C ${violations.length} violations (first ${realViolations.length}):\n` + realViolations.join("\n"));
  process.exit(1);
}
console.log(`\n8/8 pass (${cases} probe cases, 0 violations)`);
