/**
 * Loop 26C (labs/Lab Scan) — reaudit-loop25-3 found ZERO labs
 * Critical/Wrong/Misleading/Minor; its only residue was five OPTIONAL
 * unreachable direct-API residuals (§4). This loop closes all five,
 * equivalence-preserving for every reachable (typed, finite) input:
 *  1. mergeCustomCandidate spread retention — non-finite/junk
 *     low/high/critLow/critHigh (and junk extra keys) must not survive
 *     the merge; non-finite optional ≡ omitted, non-finite low/high ≡
 *     existing bound, else a degenerate low>=high that validation
 *     blocks (never an invented saveable range).
 *  2. flagCensoredValue bogus censor mark — anything but < > ≤ ≥
 *     flags "none", never falls into the ">" branch.
 *  3. combinedAnionGap guard bypass — non-finite meta ts refuses the
 *     combine, non-finite maxGapMs ≡ omitted (24 h default), and
 *     extreme-finite overflow never yields an Infinity AG / note.
 *  4. computeDeltas overflow — a non-finite delta is omitted, never
 *     reported with a direction; non-finite currentTs → no deltas.
 *  5. Throwing/garbage corners — cycleUnitValue bad alt index / junk
 *     raw refuses instead of throwing; customBoundLimits on a
 *     non-finite/extreme published range returns finite limits;
 *     formatPlainDecimal(NaN/Infinity/junk) renders "—", never the
 *     literal.
 * No lab range/flag changed; the unverified entries stay labelled (11 since 2026-12-20 adult tumour-marker removal).
 * Run: TMPDIR=~/workspace/.tmp-fix26-c node tests/loop26c-labs.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop26c-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/labRanges.ts", "constants/labUnits.ts", "lib/labParse.ts",
  "lib/labInterpret.ts", "lib/labCalc.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = require(join(outDir, "constants/labRanges.js"));
const U = require(join(outDir, "constants/labUnits.js"));
const P = require(join(outDir, "lib/labParse.js"));
const I = require(join(outDir, "lib/labInterpret.js"));
const C = require(join(outDir, "lib/labCalc.js"));
const BANDS = ["neonate", "infant", "child", "adolescent", "adult"];
const BAD = [NaN, Infinity, -Infinity];
const JUNK = ["5", "0", null, true, false, [], [5], {}, { valueOf: () => 5 }, "NaN", "Infinity", undefined];
let cases = 0, viol = 0;
const violations = [];
const check = (c, m) => { cases++; if (!c) { viol++; if (violations.length < 40) violations.push(m); } };
const clean = (x) => !/NaN|Infinity|undefined/.test(JSON.stringify(x) ?? "");
const all = R.LAB_PANELS.flatMap(p => p.analytes.map(a => ({ panel: p, a })));
const numeric = all.filter(x => x.a.kind === "numeric");
const seen = new Set();
const uniq = numeric.filter(({ a }) => !seen.has(a.id) && seen.add(a.id));
const FIELDS = ["low", "high", "critLow", "critHigh", "catHigh", "borderlineLow"];
const finiteRangeShape = (r) =>
  r !== null && typeof r === "object" &&
  Object.keys(r).every(k => FIELDS.includes(k)) &&
  Number.isFinite(r.low) && Number.isFinite(r.high) &&
  FIELDS.slice(2).every(f => r[f] === undefined || Number.isFinite(r[f]));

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
  assert.deepEqual(unverified.sort(), ["afp", "ag-ratio", "bhb",   "fluid-ada", "globulin", "il6", "pth", "spo2", "tsat", "vldl"]);
  cases++;
  console.log("PASS 26C-A census 22/180 (123/41/16), 10 unverified labelled, 303 composites");
}

// --- B: mergeCustomCandidate — non-finite/junk must not survive (§4.1)
{
  // Normal reachable merge unchanged (audit-labs m4 case + crit kept).
  check(JSON.stringify(P.mergeCustomCandidate({ low: 45, high: 100, catHigh: 130, borderlineLow: 40 }, { low: 45, high: 110 })) ===
    JSON.stringify({ low: 45, high: 110, catHigh: 130, borderlineLow: 40 }), "B normal merge m4");
  check(JSON.stringify(P.mergeCustomCandidate(null, { low: 3.5, high: 5.5, critLow: 2.5, critHigh: 6.5 })) ===
    JSON.stringify({ low: 3.5, high: 5.5, critLow: 2.5, critHigh: 6.5 }), "B normal merge crit");
  const existing = { low: 3.5, high: 5.5, critLow: 2.5, critHigh: 6.5, catHigh: 6, borderlineLow: 3 };
  for (const field of FIELDS) {
    for (const bad of [...BAD, ...JUNK]) {
      for (const ex of [existing, null]) {
        const cand = { low: 3.6, high: 5.4, critLow: 2.6, critHigh: 6.4, [field]: bad };
        let m;
        try { m = P.mergeCustomCandidate(ex, cand); } catch (e) { m = `THREW ${e}`; }
        check(finiteRangeShape(m) && clean(m),
          `B merge ${field}=${String(bad)} ex=${!!ex} -> ${JSON.stringify(m)}`);
        if (!finiteRangeShape(m)) continue;
        // equivalence: non-finite optional ≡ omitted optional;
        // non-finite low/high ≡ existing bound when one exists.
        const equiv = { low: 3.6, high: 5.4, critLow: 2.6, critHigh: 6.4 };
        if (field === "low" || field === "high") {
          if (ex) equiv[field] = ex[field]; else delete equiv[field];
        } else delete equiv[field];
        const want = P.mergeCustomCandidate(ex, equiv);
        if (ex || (field !== "low" && field !== "high"))
          check(JSON.stringify(m) === JSON.stringify(want),
            `B merge equiv ${field}=${String(bad)} ex=${!!ex} -> ${JSON.stringify(m)} want ${JSON.stringify(want)}`);
        else
          // no existing bound to fall back to: degenerate, validation blocks
          check(m.low >= m.high && P.validateCustomRange(m, existing).length > 0,
            `B merge degenerate ${field}=${String(bad)} -> ${JSON.stringify(m)}`);
      }
    }
  }
  // junk extra keys / junk candidate / junk existing never survive or throw
  for (const cand of [{ low: 1, high: 2, evil: Infinity, critLow: NaN }, null, undefined, "x", 5, []]) {
    let m; try { m = P.mergeCustomCandidate(existing, cand); } catch (e) { m = `THREW ${e}`; }
    check(finiteRangeShape(m) && clean(m), `B merge junk cand ${JSON.stringify(cand)} -> ${JSON.stringify(m)}`);
  }
  for (const ex of [{ low: NaN, high: Infinity, catHigh: "9" }, "x", 5, []]) {
    let m; try { m = P.mergeCustomCandidate(ex, { low: 1, high: 2 }); } catch (e) { m = `THREW ${e}`; }
    check(finiteRangeShape(m) && clean(m), `B merge junk existing ${JSON.stringify(ex)} -> ${JSON.stringify(m)}`);
  }
  console.log("PASS 26C-B mergeCustomCandidate non-finite/junk retention closed");
}

// --- C: flagCensoredValue bogus mark -> "none" (§4.2)
{
  const bogus = ["=", "", "==", "<=", ">=", "lt", "gt", null, undefined, 0, 1, true, {}, []];
  for (const { a } of uniq) {
    for (const band of BANDS) {
      for (const mark of bogus) {
        for (const bound of [0, 1, 54, 999, 1e6]) {
          let f; try { f = I.flagCensoredValue(a, band, bound, mark); } catch (e) { f = `THREW ${e}`; }
          check(f === "none", `C bogus mark ${a.id}/${band} ${JSON.stringify(mark)} @${bound} -> ${f}`);
        }
      }
    }
  }
  // real marks unchanged (spot: glucose <54 critical-low, >250 high/critical per range)
  const glu = uniq.find(x => x.a.id === "glucose").a;
  check(I.flagCensoredValue(glu, "child", 54, "<") === "critical-low", "C real <54");
  check(I.flagCensoredValue(glu, "child", 54, "≤") !== "critical-low", "C real ≤54 not critical");
  console.log("PASS 26C-C flagCensoredValue bogus mark -> none");
}

// --- D: combinedAnionGap guard + overflow (§4.3)
{
  const meta = (ts) => ({ ts, panelId: "electrolytes", band: "child", sex: "unspecified", patientLabel: "Bed 1", values: {} });
  const A = { na: 140, cl: 104, hco3: 12 }, B = { na: 140, cl: 104, hco3: 30 };
  // worked example unchanged: A-first hco3 12 -> AG 24
  const ok = C.combinedAnionGap({ hco3: 12 }, B);
  check(ok && ok.ag === 24 && ok.sources.hco3 === "A" && ok.sources.na === "B", `D worked ${JSON.stringify(ok)}`);
  for (const bad of [...BAD, ...JUNK]) {
    check(C.combinedAnionGap(A, B, { metaA: meta(bad), metaB: meta(2000) }) === null,
      `D metaA ts ${String(bad)} must refuse`);
    check(C.combinedAnionGap(A, B, { metaA: meta(1000), metaB: meta(bad) }) === null,
      `D metaB ts ${String(bad)} must refuse`);
    // non-finite/junk maxGapMs ≡ omitted: far apart still refuses, near still combines
    const far = C.combinedAnionGap(A, B, { metaA: meta(0), metaB: meta(48 * 3600_000), maxGapMs: bad });
    const farOmitted = C.combinedAnionGap(A, B, { metaA: meta(0), metaB: meta(48 * 3600_000) });
    check(JSON.stringify(far) === JSON.stringify(farOmitted) && far === null,
      `D maxGapMs ${String(bad)} far -> ${JSON.stringify(far)}`);
    const near = C.combinedAnionGap(A, B, { metaA: meta(0), metaB: meta(3600_000), maxGapMs: bad });
    const nearOmitted = C.combinedAnionGap(A, B, { metaA: meta(0), metaB: meta(3600_000) });
    check(JSON.stringify(near) === JSON.stringify(nearOmitted) && near !== null,
      `D maxGapMs ${String(bad)} near -> ${JSON.stringify(near)}`);
  }
  // extreme-finite overflow: null, or finite AG with clean note/verdict
  const extremes = [1e308, -1e308, Number.MAX_VALUE, -Number.MAX_VALUE, 1.7e308, 0, 140];
  for (const na of extremes) for (const cl of extremes) for (const hco3 of extremes) {
    for (const albumin of [undefined, 2, 4, 1e308]) {
      const r = C.combinedAnionGap({ na, cl, hco3, albumin }, {});
      check(r === null || (Number.isFinite(r.ag) && Number.isFinite(r.effectiveAg) &&
        (r.correctedAg === undefined || Number.isFinite(r.correctedAg)) && clean(r)),
        `D overflow na=${na} cl=${cl} hco3=${hco3} alb=${albumin} -> ${JSON.stringify(r)}`);
    }
  }
  console.log("PASS 26C-D combinedAnionGap guard/overflow closed");
}

// --- E: computeDeltas overflow + non-finite currentTs (§4.4)
{
  const id = { patientLabel: "Bed 1", band: "child", sex: "unspecified" };
  const entry = (ts, v) => ({ ts, panelId: "electrolytes", band: "child", sex: "unspecified", patientLabel: "Bed 1", values: { na: v } });
  const d = C.computeDeltas([entry(1000, 140)], "electrolytes", { na: 145 }, 2000, {}, id);
  check(d.na && d.na.delta === 5 && d.na.direction === "up", "E finite exact");
  for (const [cur, prev] of [[1e308, -1e308], [-1e308, 1e308], [Number.MAX_VALUE, -Number.MAX_VALUE]]) {
    const r = C.computeDeltas([entry(1000, prev)], "electrolytes", { na: cur }, 2000, {}, id);
    check(Object.keys(r).length === 0, `E overflow cur=${cur} prev=${prev} -> ${JSON.stringify(r)}`);
  }
  for (const bad of [...BAD, ...JUNK]) {
    const r = C.computeDeltas([entry(1000, 140)], "electrolytes", { na: 145 }, bad, {}, id);
    check(Object.keys(r).length === 0, `E currentTs ${String(bad)} -> ${JSON.stringify(r)}`);
  }
  console.log("PASS 26C-E computeDeltas overflow closed");
}

// --- F: cycleUnitValue bad index / junk raw (§4.5a)
{
  const altIds = Object.keys(U.ANALYTE_ALT_UNITS).filter(id => U.ANALYTE_ALT_UNITS[id]?.length);
  check(altIds.length > 0, "F alt analytes exist");
  for (const id of altIds) {
    const len = U.ANALYTE_ALT_UNITS[id].length;
    for (const idx of [...BAD, ...JUNK, 0.5, -0.5, -2, len, len + 5, 99]) {
      for (const raw of ["", "5", "<5", "abc"]) {
        let r; try { r = P.cycleUnitValue(id, raw, idx); } catch (e) { r = `THREW ${e}`; }
        check(r !== null && typeof r === "object" && r.refused === true,
          `F cycle ${id} idx=${String(idx)} raw=${JSON.stringify(raw)} -> ${JSON.stringify(r)}`);
      }
    }
    for (const raw of [5, null, undefined, {}, [], true]) {
      let r; try { r = P.cycleUnitValue(id, raw, -1); } catch (e) { r = `THREW ${e}`; }
      check(r !== null && typeof r === "object" && r.refused === true,
        `F cycle junk raw ${id} ${JSON.stringify(raw)} -> ${JSON.stringify(r)}`);
    }
  }
  // reachable behaviour unchanged
  assert.deepEqual(P.cycleUnitValue("creat", "80", -1), { refused: true });
  assert.deepEqual(P.cycleUnitValue("glucose", "<5.5", 0), { nextAltIndex: -1, shown: "<99.099" });
  check(P.cycleUnitValue("creat", "", -1).nextAltIndex === 0, "F empty toggles");
  check(P.cycleUnitValue("na", "140", -1) === null, "F no alts null");
  cases += 2;
  console.log("PASS 26C-F cycleUnitValue bad index/junk raw refuses, never throws");
}

// --- G: customBoundLimits non-finite/extreme published (§4.5b)
{
  // normal exact: published 3.5-5.5, width 2, half 1
  assert.deepEqual(P.customBoundLimits({ low: 3.5, high: 5.5 }),
    { lowMin: 2.5, lowMax: 4.5, highMin: 4.5, highMax: 6.5 });
  cases++;
  const pubs = [
    ...BAD.map(b => ({ low: b, high: 5 })), ...BAD.map(b => ({ low: 1, high: b })),
    ...JUNK.map(j => ({ low: j, high: 5 })), ...JUNK.map(j => ({ low: 1, high: j })),
    null, undefined, "x", 5, [],
    { low: -1e308, high: 1e308 }, { low: -Number.MAX_VALUE, high: Number.MAX_VALUE },
    { low: 1e308, high: 9999 }, { low: 0, high: 1e308 },
  ];
  for (const pub of pubs) {
    let lim; try { lim = P.customBoundLimits(pub); } catch (e) { lim = `THREW ${e}`; }
    check(lim && ["lowMin", "lowMax", "highMin", "highMax"].every(k => Number.isFinite(lim[k])) && clean(lim),
      `G limits ${JSON.stringify(pub)} -> ${JSON.stringify(lim)}`);
  }
  // every real published range: limits finite and bracket the bounds
  for (const { a } of uniq) for (const band of BANDS) {
    const pub = R.getRange(a, band);
    if (!pub) continue;
    const lim = P.customBoundLimits(pub);
    check(["lowMin", "lowMax", "highMin", "highMax"].every(k => Number.isFinite(lim[k])) &&
      lim.lowMin <= pub.low && pub.low <= lim.lowMax && lim.highMin <= pub.high && pub.high <= lim.highMax,
      `G real limits ${a.id}/${band} -> ${JSON.stringify(lim)} pub ${JSON.stringify(pub)}`);
  }
  console.log("PASS 26C-G customBoundLimits finite limits always");
}

// --- H: formatPlainDecimal non-finite/junk (§4.5c)
{
  for (const bad of [...BAD, ...JUNK]) {
    let s; try { s = U.formatPlainDecimal(bad); } catch (e) { s = `THREW ${e}`; }
    check(s === "—", `H formatPlainDecimal ${String(bad)} -> ${JSON.stringify(s)}`);
  }
  // finite unchanged incl exponent expansion + -0
  check(U.formatPlainDecimal(0) === "0" && U.formatPlainDecimal(-0) === "0", "H zero");
  check(U.formatPlainDecimal(1e21) === "1000000000000000000000", "H 1e21");
  check(U.formatPlainDecimal(1.5e-7) === "0.00000015", "H 1.5e-7");
  check(U.formatPlainDecimal(5e-324) === "0." + "0".repeat(323) + "5", "H 5e-324");
  check(U.formatPlainDecimal(-3.25) === "-3.25", "H negative");
  console.log("PASS 26C-H formatPlainDecimal non-finite -> —");
}

// --- I: seeded fuzz over the five surfaces (junk/extreme mixed in)
{
  let seed = 20261226;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const pool = [0, -0, 1, 3.5, 5.5, 54, 140, 9999, -5, 1e308, -1e308, 1e-300,
    NaN, Infinity, -Infinity, "5", null, true, [], {}, undefined];
  const pick = () => pool[Math.floor(rnd() * pool.length)];
  const range = () => ({ low: pick(), high: pick(), critLow: pick(), critHigh: pick(), catHigh: pick(), borderlineLow: pick() });
  for (let i = 0; i < 200000; i++) {
    const m = P.mergeCustomCandidate(rnd() < 0.5 ? null : range(), range());
    check(finiteRangeShape(m) && clean(m), `I merge fuzz ${i} -> ${JSON.stringify(m)}`);
    const lim = P.customBoundLimits(range());
    check(["lowMin", "lowMax", "highMin", "highMax"].every(k => Number.isFinite(lim[k])),
      `I limits fuzz ${i} -> ${JSON.stringify(lim)}`);
  }
  const id = { patientLabel: "Bed 1", band: "child", sex: "unspecified" };
  for (let i = 0; i < 100000; i++) {
    const r = C.combinedAnionGap(
      { na: pick(), cl: pick(), hco3: pick(), albumin: pick() },
      { na: pick(), cl: pick(), hco3: pick(), albumin: pick() },
      rnd() < 0.5 ? {} : {
        metaA: { ts: pick(), band: "child", sex: "unspecified", patientLabel: "Bed 1", values: {} },
        metaB: { ts: pick(), band: "child", sex: "unspecified", patientLabel: "Bed 1", values: {} },
        maxGapMs: pick(),
      });
    check(r === null || (Number.isFinite(r.ag) && Number.isFinite(r.effectiveAg) && clean(r)),
      `I combined fuzz ${i} -> ${JSON.stringify(r)}`);
    const d = C.computeDeltas(
      [{ ts: 1000, panelId: "electrolytes", band: "child", sex: "unspecified", patientLabel: "Bed 1", values: { na: pick() } }],
      "electrolytes", { na: pick() }, pick(), {}, id);
    check(Object.values(d).every(x => Number.isFinite(x.delta) && clean(x)),
      `I deltas fuzz ${i} -> ${JSON.stringify(d)}`);
  }
  console.log("PASS 26C-I seeded fuzz (merge/limits/combined/deltas)");
}

console.log(`\nloop26c: ${cases} cases, ${viol} violations`);
if (viol) { console.log(violations.join("\n")); process.exit(1); }
