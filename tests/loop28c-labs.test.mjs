/**
 * Loop 28C (labs/Lab Scan) — reaudit-loop27-3 found ZERO labs
 * Critical/Wrong/Misleading/Minor; its only residue was the OPTIONAL
 * unreachable direct-API residuals (§4). This loop closes them,
 * equivalence-preserving for every reachable (typed, finite) input:
 *  1. Sibling-helper null/junk containers — relatedLinks, drugHints,
 *     conflictChips/conflictChipValues, scanLandingDecision,
 *     emptyExtractionDetail, scanContextsMatch must refuse/empty or
 *     fail safe (stash, never merge), never throw.
 *  2. BUN-qualifier over-acceptance — "bun<alt>"/"<alt> (BUN)" printed
 *     units convert ONLY for urea, never for any other analyte.
 *  3. Junk-flag / overflow formatting — FLAG_LABEL has no prototype
 *     (junk flag never yields Object.prototype), flagLabel() is the
 *     safe consumer, share/print rows with a junk flag stay clean;
 *     formatLabRange never prints Infinity/NaN/[object] or a false 0
 *     from an overflow/underflow scale.
 *  4. Calc-helper junk inputs — eGFR/alveolar/corrected/osmolality
 *     helpers return the NaN sentinel (fmtNum renders "—") for
 *     non-finite or out-of-domain inputs, never Infinity; in-domain
 *     results stay bit-exact with the published formulas.
 * No lab range/flag changed; the unverified entries stay labelled (11 since 2026-12-20 adult tumour-marker removal).
 * Run: TMPDIR=~/workspace/.tmp-fix28-c node tests/loop28c-labs.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop28c-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/labRanges.ts", "constants/labUnits.ts", "lib/labParse.ts",
  "lib/labInterpret.ts", "lib/labCalc.ts", "lib/labRelated.ts",
  "lib/labDrugHints.ts", "lib/labScanCore.ts", "lib/labShare.ts",
  "lib/labPrint.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
// Runtime stubs: react-native (share/print) + "@/lib" alias (drugHints).
mkdirSync(join(outDir, "node_modules", "react-native"), { recursive: true });
writeFileSync(join(outDir, "node_modules", "react-native", "index.js"),
  "module.exports = { Platform: { OS: 'web' }, Linking: { openURL: async () => {} } };");
mkdirSync(join(outDir, "node_modules", "@", "lib"), { recursive: true });
writeFileSync(join(outDir, "node_modules", "@", "lib", "labInterpret.js"),
  "module.exports = require('../../../lib/labInterpret.js');");
const require = createRequire(import.meta.url);
const R = require(join(outDir, "constants/labRanges.js"));
const U = require(join(outDir, "constants/labUnits.js"));
const I = require(join(outDir, "lib/labInterpret.js"));
const C = require(join(outDir, "lib/labCalc.js"));
const REL = require(join(outDir, "lib/labRelated.js"));
const DH = require(join(outDir, "lib/labDrugHints.js"));
const S = require(join(outDir, "lib/labScanCore.js"));
const SH = require(join(outDir, "lib/labShare.js"));
const PR = require(join(outDir, "lib/labPrint.js"));
const BANDS = ["neonate", "infant", "child", "adolescent", "adult"];
const MAX = Number.MAX_VALUE;
let cases = 0, viol = 0;
const violations = [];
const check = (c, m) => { cases++; if (!c) { viol++; if (violations.length < 40) violations.push(m); } };
const clean = (x) => !/NaN|Infinity|undefined|\[object/.test(JSON.stringify(x) ?? "");
const noThrow = (fn, m) => { try { return fn(); } catch (e) { check(false, `${m} threw ${e && e.message}`); return undefined; } };
const all = R.LAB_PANELS.flatMap(p => p.analytes.map(a => ({ panel: p, a })));
const byId = (id) => all.find(x => x.a.id === id).a;
const JUNK = [null, undefined, 0, "x", true, [], [null], {}, "__proto__", 5, NaN];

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
  assert.deepEqual(unverified.sort(), ["afp", "ag-ratio", "bhb", 
     "fluid-ada", "globulin", "il6", "pth", "spo2", "tsat", "vldl"]);
  for (const { a } of all) if (a.unverified)
    check(/UNVERIFIED/.test(a.source ?? ""), `A unverified label ${a.id}`);
  cases += 6;
  console.log("PASS 28C-A census 22/180, 10 unverified labelled, 303 composites");
}

// --- B: sibling-helper null/junk containers refuse/empty, never throw
{
  for (const j of JUNK) {
    for (const panel of ["electrolytes", "rft", "abg", "metabolic-crisis", j]) {
      const links = noThrow(() => REL.relatedLinks(panel, j, j, j, j), `B relatedLinks ${panel} ${String(j)}`);
      check(Array.isArray(links) && clean(links), `B relatedLinks clean ${panel} ${String(j)}`);
      const hints = noThrow(() => DH.drugHints(panel, j), `B drugHints ${panel} ${String(j)}`);
      check(Array.isArray(hints) && clean(hints), `B drugHints clean ${panel} ${String(j)}`);
    }
    // junk gasNotes beside a real flag must not invent the vent link,
    // and junk flags beside real notes must not throw
    check(noThrow(() => REL.relatedLinks("abg", {}, j), "B gasNotes junk")?.length === 0,
      `B gasNotes junk ${String(j)}`);
    const mixed = noThrow(() => REL.relatedLinks("abg", {}, [j, 5, null, "Metabolic acidosis present"]),
      "B gasNotes mixed");
    check(mixed?.length === 2, `B gasNotes mixed keeps real note ${String(j)} -> ${JSON.stringify(mixed)}`);
    // conflict chips: non-iterable list / non-string current / junk entries
    for (const cur of [j, "5.5", ""]) {
      const chips = noThrow(() => S.conflictChips(j, cur), `B conflictChips ${String(j)}`);
      check(Array.isArray(chips) && clean(chips), `B conflictChips clean ${String(j)} cur=${String(cur)}`);
      const vals = noThrow(() => S.conflictChipValues(j, cur), `B conflictChipValues ${String(j)}`);
      check(Array.isArray(vals) && clean(vals), `B conflictChipValues clean ${String(j)} cur=${String(cur)}`);
    }
    const junkEntries = noThrow(() => S.conflictChips([j, NaN, Infinity, -Infinity, {}, [], null, "300", 6.4], "6.4"),
      "B conflictChips junk entries");
    check(clean(junkEntries) && junkEntries.every(c => typeof c.value === "string" && c.value !== ""),
      `B conflictChips junk entries -> ${JSON.stringify(junkEntries)}`);
    // landing / context / empty-detail junk
    const dec = noThrow(() => S.scanLandingDecision(j), `B landing ${String(j)}`);
    check(dec === "none", `B landing junk -> none, got ${dec}`);
    const det = noThrow(() => S.emptyExtractionDetail(j), `B emptyDetail ${String(j)}`);
    check(det === "", `B emptyDetail junk -> "", got ${JSON.stringify(det)}`);
    check(noThrow(() => S.scanContextsMatch(j, { patientLabel: "Bed 1" }), "B ctx live junk") === false,
      `B ctx live junk ${String(j)} must not match`);
    // non-object scan junk never matches; an object container is the
    // typed "all fields unspecified" context and keeps its semantics
    check(noThrow(() => S.scanContextsMatch({ patientLabel: "Bed 1" }, j), "B ctx scan junk") ===
      (j !== null && typeof j === "object"),
      `B ctx scan junk ${String(j)}`);
  }
  // junk fields inside otherwise-shaped containers
  check(noThrow(() => S.emptyExtractionDetail({ droppedNotes: [null, 5, {}, "real note"], rejectedNotes: "x" }), "B emptyDetail mixed")
    === " (real note)", "B emptyDetail filters junk entries");
  check(S.emptyExtractionDetail({ droppedNotes: ["a"], rejectedNotes: ["b"] }) === " (a; b)",
    "B emptyDetail legit unchanged");
  check(S.scanContextsMatch({ band: "child", sex: "male", patientLabel: " Bed 1 " },
    { band: "child", sex: "male", patientLabel: "Bed 1" }) === true, "B ctx legit match");
  check(noThrow(() => S.scanContextsMatch({ patientLabel: 5 }, { patientLabel: "Bed 1" }), "B ctx junk live") === false,
    "B ctx junk live label never matches a named patient");
  check(noThrow(() => S.scanContextsMatch({ patientLabel: "Bed 1" }, { patientLabel: 5 }), "B ctx junk scan") === false,
    "B ctx junk scan label never matches");
  check(S.scanContextsMatch({}, {}) === true, "B ctx both unspecified (typed semantics kept)");
  const base = { livePanelId: "electrolytes", targetPanelId: "electrolytes",
    liveContext: { band: "child" }, scanContext: { band: "child" }, hasWork: true };
  check(S.scanLandingDecision(base) === "merge", "B landing legit merge");
  check(S.scanLandingDecision({ ...base, hasWork: false }) === "none", "B landing no work");
  check(noThrow(() => S.scanLandingDecision({ ...base, liveContext: null }), "B landing junk ctx") === "stash",
    "B landing junk live context stashes, never merges");
  check(noThrow(() => S.scanLandingDecision({ ...base, livePanelId: null }), "B landing null panel") === "stash",
    "B landing work with no panel stashes (preserve), never merges/none");
  check(noThrow(() => S.scanLandingDecision({ ...base, targetPanelId: null }), "B landing junk target") === "stash",
    "B landing junk target stashes");
  // legit relatedLinks/drugHints/chips equivalence
  const links = REL.relatedLinks("electrolytes", { k: "high", na: "low" }, [], { k: 6.5, na: 120 }, {});
  check(links.length >= 3 && clean(links) && /K⁺ 6.5/.test(JSON.stringify(links)),
    `B relatedLinks legit ${JSON.stringify(links)}`);
  check(DH.drugHints("electrolytes", { k: "critical-high" })[0]?.id === "hyperkalaemia-drugs",
    "B drugHints legit");
  check(JSON.stringify(S.conflictChips(["300", "450"], "300")) ===
    JSON.stringify([{ value: "300", source: "conflict" }, { value: "450", source: "conflict" },
      { value: "300", source: "current" }]), "B conflictChips legit identity chips");
  check(JSON.stringify(S.conflictChipValues(["5.9", "6.4"], "6.1")) === '["5.9","6.4","6.1"]',
    "B conflictChipValues legit");
  console.log("PASS 28C-B sibling-helper junk containers");
}

// --- C: BUN qualifier converts ONLY for urea
{
  const seen = new Set();
  let altAnalytes = 0;
  for (const { a } of all) {
    if (a.kind !== "numeric" || seen.has(a.id)) continue;
    seen.add(a.id);
    const alts = U.ANALYTE_ALT_UNITS[a.id] ?? [];
    for (const alt of alts) {
      altAnalytes++;
      const bare = alt.unit.replace(/\s*\(.*\)\s*/, "");
      for (const printed of [`BUN ${bare}`, `${bare} (BUN)`, `bun${bare}`, `${bare}(bun)`]) {
        const r = noThrow(() => U.convertScannedValue(a.id, a.unit, 171, printed),
          `C bun-qual ${a.id} ${printed}`);
        if (a.id === "urea") {
          check(r.primaryValue !== null && Number.isFinite(r.primaryValue),
            `C urea bun form converts ${printed} -> ${JSON.stringify(r)}`);
        } else {
          check(r.primaryValue === null,
            `C bun-qual must refuse ${a.id} printed "${printed}" -> ${JSON.stringify(r)}`);
        }
      }
      // plain alt unit still converts for every analyte (equivalence)
      const plain = U.convertScannedValue(a.id, a.unit, 10, alt.unit);
      check(plain.primaryValue !== null && Math.abs(plain.primaryValue - 10 / alt.factor) < 1e-9,
        `C plain alt converts ${a.id} ${alt.unit}`);
    }
  }
  check(altAnalytes > 30, `C alt sweep covered ${altAnalytes} alt units`);
  // named audit examples + urea exactness
  check(U.convertScannedValue("bili-t", "mg/dL", 171, "bunµmol/L").primaryValue === null,
    "C bilirubin bunµmol/L refuses");
  check(U.convertScannedValue("bili-t", "mg/dL", 171, "µmol/L (BUN)").primaryValue === null,
    "C bilirubin µmol/L (BUN) refuses");
  check(Math.abs(U.convertScannedValue("bili-t", "mg/dL", 171, "µmol/L").primaryValue - 10) < 1e-9,
    "C bilirubin plain µmol/L still 171 -> 10");
  check(Math.abs(U.convertScannedValue("urea", "mg/dL", 20, "mg/dL (as BUN)").primaryValue - 42.8) < 1e-9,
    "C urea BUN 20 -> 42.8 exact");
  check(Math.abs(U.convertScannedValue("urea", "mg/dL", 20, "BUN mg/dL").primaryValue - 42.8) < 1e-9,
    "C urea 'BUN mg/dL' still converts");
  console.log("PASS 28C-C BUN qualifier scoped to urea");
}

// --- D: FLAG_LABEL prototype + flagLabel + share/print + formatLabRange
{
  const PROTO = ["__proto__", "constructor", "prototype", "toString", "valueOf",
    "hasOwnProperty", "__defineGetter__", "__lookupGetter__"];
  for (const k of PROTO) {
    check(I.FLAG_LABEL[k] === undefined, `D FLAG_LABEL[${k}] must be undefined, got ${typeof I.FLAG_LABEL[k]}`);
    check(typeof I.flagLabel === "function" && I.flagLabel(k) === "—", `D flagLabel(${k})`);
  }
  for (const j of [...JUNK, "bogus-flag", "HIGH"]) {
    check(noThrow(() => I.flagLabel(j), "D flagLabel") === "—", `D flagLabel junk ${String(j)}`);
  }
  const EXPECTED = { "critical-low": "CRITICAL LOW", low: "Low", borderline: "Borderline",
    normal: "Normal", high: "High", "category-high": "HIGH CATEGORY",
    "critical-high": "CRITICAL HIGH", censored: "CENSORED — bound only", none: "—" };
  for (const [f, label] of Object.entries(EXPECTED)) {
    check(I.FLAG_LABEL[f] === label && noThrow(() => I.flagLabel(f), "D flagLabel") === label, `D label ${f} unchanged`);
  }
  // share/print rows carrying a junk flag: clean, no throw, no [object]
  const panel = R.LAB_PANELS[0];
  for (const f of [...PROTO, "bogus", 5, {}, null]) {
    const rows = [{ name: "X", display: "1 mg/dL", flag: f, rangeText: "1–2 mg/dL" }];
    const summary = noThrow(() => SH.buildHandoverSummary(
      { panel, band: "child", rows, notes: [], ts: 0 }), `D share junk flag ${String(f)}`);
    check(typeof summary === "string" && clean(summary), `D share clean ${String(f)}`);
    const html = noThrow(() => PR.buildLabSheetHtml(
      { panel, band: "child", rows, notes: [], ts: 0 }), `D print junk flag ${String(f)}`);
    check(typeof html === "string" && !/\[object|undefined/.test(html), `D print clean ${String(f)}`);
  }
  const okRows = [{ name: "K", display: "6.5 mmol/L", flag: "critical-high", rangeText: "3.5–5" }];
  check(/CRITICAL HIGH/.test(SH.buildHandoverSummary({ panel, band: "child", rows: okRows, notes: [], ts: 0 })),
    "D share legit flag label");
  check(/CRITICAL HIGH/.test(PR.buildLabSheetHtml({ panel, band: "child", rows: okRows, notes: [], ts: 0 })),
    "D print legit flag label");
  // formatLabRange overflow/underflow/junk scale+unit
  const a = byId("glucose");
  for (const scale of [MAX, 1e308, 1e300, 1e-320, 5e-324, NaN, Infinity, 0, -1, "x", null, {}]) {
    const s = noThrow(() => R.formatLabRange(a, { low: 70, high: 140 }, "mg/dL", scale),
      `D formatRange scale ${String(scale)}`);
    check(typeof s === "string" && clean(s) && s !== "0–0 mg/dL",
      `D formatRange scale ${String(scale)} -> ${s}`);
  }
  check(R.formatLabRange(a, { low: 10, high: 20 }, "x", MAX) === "Ref verification pending",
    "D formatRange overflow scale refuses (audit example)");
  check(R.formatLabRange(a, { low: 1e308, high: MAX }, "x", 10) === "Ref verification pending",
    "D formatRange overflow bound refuses");
  check(R.formatLabRange(a, { low: 70, high: 140 }, {}, 1).includes("[object") === false,
    "D formatRange junk unit clean");
  check(R.formatLabRange(a, { low: 140, high: 70 }, "mg/dL", 1) === "Ref verification pending",
    "D formatRange inverted range refuses");
  // legit formatting unchanged, incl. alt-scale and ceiling/floor
  check(R.formatLabRange(a, { low: 70, high: 140 }) === `70–140 ${a.unit}`, "D formatRange legit");
  check(R.formatLabRange(a, { low: 70, high: 140 }, "mmol/L", 0.0555) === "3.885–7.77 mmol/L",
    "D formatRange alt scale legit");
  check(R.formatLabRange({ flagMode: "ceiling", unit: "mg/dL" }, { low: 0, high: 16.6 }) === "≤ 16.6 mg/dL",
    "D formatRange ceiling legit");
  check(R.formatLabRange({ flagMode: "floor", unit: "pg/mL" }, { low: 252, high: 9999 }) === "≥ 252 pg/mL",
    "D formatRange floor legit");
  // every published range in every band formats clean at scale 1 and alt scales
  for (const { a: an } of all) {
    if (an.kind !== "numeric") continue;
    for (const b of BANDS) {
      const r = R.getRange(an, b);
      const s = R.formatLabRange(an, r);
      check(clean(s), `D formatRange published ${an.id} ${b} -> ${s}`);
      for (const alt of U.ANALYTE_ALT_UNITS[an.id] ?? []) {
        const s2 = R.formatLabRange(an, r, alt.unit, alt.factor);
        check(clean(s2), `D formatRange alt ${an.id} ${b} ${alt.unit} -> ${s2}`);
      }
    }
  }
  console.log("PASS 28C-D FLAG_LABEL proto + formatLabRange overflow");
}

// --- E: calc-helper junk inputs -> NaN sentinel, never Infinity
{
  const isNaNsentinel = (v) => typeof v === "number" && Number.isNaN(v);
  const JNUM = [NaN, Infinity, -Infinity, "5", null, undefined, {}, [], true];
  for (const j of JNUM) {
    check(isNaNsentinel(noThrow(() => C.correctedCalcium(j, 2.5), "E corrCa")), `E corrCa junk ${String(j)}`);
    check(isNaNsentinel(C.correctedCalcium(7.6, j)), `E corrCa alb junk ${String(j)}`);
    const na = C.correctedSodium(j, 600);
    check(isNaNsentinel(na.katz) && isNaNsentinel(na.hillier), `E corrNa junk ${String(j)}`);
    check(isNaNsentinel(C.calculatedOsmolality(j, 90, 14)), `E osm junk ${String(j)}`);
    check(isNaNsentinel(C.calculatedOsmolality(140, 90, 14, j === undefined ? NaN : j)),
      `E osm ethanol junk ${String(j)}`);
    check(isNaNsentinel(C.osmolarGap(j, 140, 90, 14)), `E gap junk ${String(j)}`);
    check(isNaNsentinel(C.ureaToBun(j)), `E ureaToBun junk ${String(j)}`);
    check(isNaNsentinel(C.alveolarPO2(j, 40)), `E PAO2 fio2 junk ${String(j)}`);
    check(isNaNsentinel(C.alveolarPO2(0.21, j)), `E PAO2 paco2 junk ${String(j)}`);
    check(isNaNsentinel(C.aaGradient(0.21, 40, j)), `E aa junk ${String(j)}`);
    check(isNaNsentinel(C.expectedAaGradient(j)), `E expAa junk ${String(j)}`);
    check(isNaNsentinel(C.egfrSchwartz(j, 0.55)), `E schwartz ht junk ${String(j)}`);
    check(isNaNsentinel(C.egfrSchwartz(110, j)), `E schwartz scr junk ${String(j)}`);
    check(isNaNsentinel(C.egfrCkdEpi2021(j, 40, false)), `E ckd scr junk ${String(j)}`);
    check(isNaNsentinel(C.egfrCkdEpi2021(1.0, j, false)), `E ckd age junk ${String(j)}`);
  }
  // out-of-domain zeros/negatives (audit examples first)
  check(isNaNsentinel(C.egfrSchwartz(110, 0)), "E schwartz Scr 0 (audit)");
  check(isNaNsentinel(C.egfrCkdEpi2021(0, 40, false)), "E ckd Scr 0 (audit)");
  check(isNaNsentinel(C.alveolarPO2(0.21, 40, 760, 47, 0)), "E PAO2 rq 0 (audit)");
  check(isNaNsentinel(C.correctedCalcium(NaN, 2.5)), "E corrCa NaN (audit)");
  for (const bad of [0, -1, -0.5]) {
    check(isNaNsentinel(C.egfrSchwartz(110, bad)), `E schwartz scr ${bad}`);
    check(isNaNsentinel(C.egfrSchwartz(bad, 0.55)), `E schwartz ht ${bad}`);
    check(isNaNsentinel(C.egfrCkdEpi2021(bad, 40, true)), `E ckd scr ${bad}`);
    check(isNaNsentinel(C.alveolarPO2(0.21, 40, 760, 47, bad)), `E PAO2 rq ${bad}`);
  }
  check(isNaNsentinel(C.egfrCkdEpi2021(1.0, -5, false)), "E ckd negative age");
  check(isNaNsentinel(C.egfrCkdEpi2021(1.0, 40, "yes")), "E ckd junk sex flag");
  check(isNaNsentinel(C.calculatedOsmolality(140, 90, 14, -46)), "E osm negative ethanol not silently dropped");
  // extreme-finite overflow -> NaN, never Infinity
  check(isNaNsentinel(C.correctedCalcium(MAX, -MAX)), "E corrCa overflow");
  check(isNaNsentinel(C.correctedSodium(MAX, MAX).katz), "E corrNa overflow");
  check(isNaNsentinel(C.calculatedOsmolality(MAX, MAX, MAX)), "E osm overflow");
  check(isNaNsentinel(C.osmolarGap(MAX, -MAX, 0, 0)), "E gap overflow");
  check(isNaNsentinel(C.alveolarPO2(MAX, 40)), "E PAO2 overflow");
  check(isNaNsentinel(C.egfrSchwartz(MAX, 5e-324)), "E schwartz overflow");
  check(Number.isFinite(C.egfrCkdEpi2021(5e-324, 40, false)),
    "E ckd subnormal Scr is the finite formula value, never Infinity");
  check(C.fmtNum(C.egfrSchwartz(110, 0)) === "—", "E NaN sentinel renders as dash");
  // worked examples exact (header values, reaudit-27 §3)
  check(Math.abs(C.correctedCalcium(7.6, 2.5) - 8.8) < 1e-12, "E corrCa worked 8.8");
  const naW = C.correctedSodium(128, 600);
  check(Math.abs(naW.katz - 136) < 1e-12 && Math.abs(naW.hillier - 140) < 1e-12, "E corrNa worked");
  check(Math.abs(C.calculatedOsmolality(140, 90, 14) - 290) < 1e-12, "E osm worked 290");
  check(Math.abs(C.calculatedOsmolality(140, 90, 14, 46) - 300) < 1e-12, "E osm ethanol worked");
  check(Math.abs(C.alveolarPO2(0.21, 40) - 99.73) < 0.01, "E PAO2 worked ~99.7");
  check(Math.abs(C.egfrSchwartz(110, 0.55) - 82.6) < 1e-9, "E schwartz worked 82.6");
  check(Math.abs(C.egfrCkdEpi2021(1.0, 40, false) - 97.6) < 0.15, "E ckd worked ~97.6");
  check(Math.abs(C.ureaToBun(42.8) - 20) < 1e-12, "E ureaToBun exact");
  // randomised in-bounds exactness vs independent formula restatement
  let seed = 28;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < 20000; i++) {
    const ca = 4 + rnd() * 10, alb = 0.5 + rnd() * 5.5;
    check(C.correctedCalcium(ca, alb) === ca + 0.8 * (4.0 - alb), "E corrCa exact sweep");
    const ht = 40 + rnd() * 160, scr = 0.1 + rnd() * 5;
    check(C.egfrSchwartz(ht, scr) === (0.413 * ht) / scr, "E schwartz exact sweep");
    const fio2 = 0.21 + rnd() * 0.79, paco2 = 10 + rnd() * 90;
    check(C.alveolarPO2(fio2, paco2) === fio2 * (760 - 47) - paco2 / 0.8, "E PAO2 exact sweep");
    const age = 18 + Math.floor(rnd() * 80), female = rnd() < 0.5, s2 = 0.3 + rnd() * 4;
    const k = female ? 0.7 : 0.9, al = female ? -0.241 : -0.302, ratio = s2 / k;
    let expect = 142 * Math.pow(Math.min(ratio, 1), al) * Math.pow(Math.max(ratio, 1), -1.2) *
      Math.pow(0.9938, age);
    if (female) expect *= 1.012;
    check(C.egfrCkdEpi2021(s2, age, female) === expect, "E ckd exact sweep");
    const v = C.calculatedOsmolality(100 + rnd() * 80, rnd() * 900, rnd() * 150);
    check(Number.isFinite(v) && v > 0, "E osm finite sweep");
  }
  console.log("PASS 28C-E calc-helper junk inputs");
}

console.log(`\nloop28c: ${cases} cases, ${viol} violations`);
if (viol) { console.log(violations.join("\n")); process.exit(1); }
