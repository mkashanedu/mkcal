/**
 * Loop 25C (labs/Lab Scan) — reaudit-loop24-3 found ZERO labs
 * Critical/Wrong/Misleading/Minor; its only residue was OPTIONAL
 * defense-in-depth: direct-API non-finite inputs no app path can
 * produce (effectiveRange/validateCustomRange NaN critical,
 * interpretGas NaN/Infinity GasValues, criticalActions Infinity
 * values). This loop hardens those three surfaces AND every sibling
 * direct-API surface with the same shape, under one equivalence rule:
 * a non-finite field behaves EXACTLY as if it were omitted (or, for
 * low/high, as the published bound), never as a value — no NaN /
 * Infinity in any note, label, card, prefill or error string, and a
 * corrupted range never flags "normal".
 * Surfaces: effectiveRange, validateCustomRange, mergeCustomCandidate,
 * flagValue, flagCensoredValue, formatLabRange, extremeValueWarning,
 * interpretGas, predictedPh, panelNotes, criticalActions, relatedLinks, fmtNum,
 * anionGapVerdict, combinedAnionGap, computeDeltas, trendSeries.
 * Plus fresh hunt beyond reaudit-24's 2,068,705 cases: typed/voice
 * generated exactness at larger scale, seeded effectiveRange fuzz
 * with non-finite fields mixed in, flag-tier monotonicity sweep.
 * Run: TMPDIR=~/workspace/.tmp-fix25c node tests/audit-loop25c.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop25c-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/labRanges.ts", "constants/labUnits.ts", "lib/labParse.ts",
  "lib/labScanCore.ts", "lib/labVoice.ts", "lib/labInterpret.ts",
  "lib/labCalc.ts", "lib/labActions.ts", "lib/labRelated.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = require(join(outDir, "constants/labRanges.js"));
const U = require(join(outDir, "constants/labUnits.js"));
const P = require(join(outDir, "lib/labParse.js"));
const V = require(join(outDir, "lib/labVoice.js"));
const I = require(join(outDir, "lib/labInterpret.js"));
const C = require(join(outDir, "lib/labCalc.js"));
const A = require(join(outDir, "lib/labActions.js"));
const REL = require(join(outDir, "lib/labRelated.js"));
const BANDS = ["neonate", "infant", "child", "adolescent", "adult"];
const BAD = [NaN, Infinity, -Infinity];
let cases = 0, viol = 0;
const violations = [];
const check = (c, m) => { cases++; if (!c) { viol++; if (violations.length < 40) violations.push(m); } };
const clean = (x) => !/NaN|Infinity|undefined/.test(JSON.stringify(x) ?? "");
const all = R.LAB_PANELS.flatMap(p => p.analytes.map(a => ({ panel: p, a })));
const numeric = all.filter(x => x.a.kind === "numeric");
const seen = new Set();
const uniq = numeric.filter(({ a }) => !seen.has(a.id) && seen.add(a.id));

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
  console.log("PASS 25C-A census 22/180 (123/41/16), 10 unverified labelled, 303 composites");
}

// --- B: effectiveRange / validateCustomRange / merge — non-finite fields
{
  const FIELDS = ["low", "high", "critLow", "critHigh", "catHigh", "borderlineLow"];
  for (const { a } of uniq) {
    for (const band of BANDS) {
      const pub = R.getRange(a, band);
      if (!pub) continue;
      for (const field of FIELDS) {
        for (const bad of BAD) {
          const custom = { ...pub, [field]: bad };
          const eff = P.effectiveRange(custom, pub, a.flagMode);
          // output always a finite low<high range, optionals finite-or-absent
          check(eff !== null && Number.isFinite(eff.low) && Number.isFinite(eff.high) && eff.low < eff.high &&
            FIELDS.slice(2).every(f => eff[f] === undefined || Number.isFinite(eff[f])),
            `B eff finite ${a.id}/${band} ${field}=${bad} -> ${JSON.stringify(eff)}`);
          // published criticals never deleted/loosened by a corrupted custom
          check((pub.critLow === undefined || (eff.critLow !== undefined && eff.critLow >= pub.critLow)) &&
                (pub.critHigh === undefined || (eff.critHigh !== undefined && eff.critHigh <= pub.critHigh)),
            `B eff crit safety ${a.id}/${band} ${field}=${bad} -> ${JSON.stringify(eff)} pub ${JSON.stringify(pub)}`);
          // equivalence: corrupted optional == omitted optional;
          // corrupted low/high == published low/high
          const equivCustom = { ...pub };
          if (field === "low" || field === "high") equivCustom[field] = pub[field];
          else delete equivCustom[field];
          check(JSON.stringify(eff) === JSON.stringify(P.effectiveRange(equivCustom, pub, a.flagMode)),
            `B eff equiv ${a.id}/${band} ${field}=${bad} -> ${JSON.stringify(eff)} want ${JSON.stringify(P.effectiveRange(equivCustom, pub, a.flagMode))}`);
          // validate: corrupted candidate always errors, errors never
          // carry NaN/Infinity text
          const errs = P.validateCustomRange(custom, pub, a.flagMode);
          check(errs.length > 0 && clean(errs),
            `B validate ${a.id}/${band} ${field}=${bad} -> ${JSON.stringify(errs)}`);
        }
      }
      // corrupted PUBLISHED optionals: never leak into effective range,
      // never produce NaN/Infinity validation text
      for (const field of FIELDS.slice(2)) {
        for (const bad of BAD) {
          const badPub = { ...pub, [field]: bad };
          const eff = P.effectiveRange({ ...pub }, badPub, a.flagMode);
          check(eff === null || (Number.isFinite(eff.low) && Number.isFinite(eff.high) &&
            FIELDS.slice(2).every(f => eff[f] === undefined || Number.isFinite(eff[f]))),
            `B eff badPub ${a.id}/${band} ${field}=${bad} -> ${JSON.stringify(eff)}`);
          check(clean(P.validateCustomRange({ ...pub }, badPub, a.flagMode)),
            `B validate badPub text ${a.id}/${band} ${field}=${bad}`);
        }
      }
      // corrupted published low/high: effective range refuses (null),
      // with and without a custom — never a NaN window flagging normal
      for (const field of ["low", "high"]) for (const bad of BAD) {
        const badPub = { ...pub, [field]: bad };
        check(P.effectiveRange({ ...pub }, badPub, a.flagMode) === null &&
              P.effectiveRange(null, badPub, a.flagMode) === null,
          `B eff badPub bound ${a.id}/${band} ${field}=${bad}`);
      }
    }
  }
  // merge: non-finite cat/borderline never survives a re-save merge
  for (const bad of BAD) {
    const m1 = P.mergeCustomCandidate({ low: 3.5, high: 5, catHigh: bad, borderlineLow: bad },
      { low: 3.5, high: 5 });
    check(m1.catHigh === undefined && m1.borderlineLow === undefined,
      `B merge existing ${bad} -> ${JSON.stringify(m1)}`);
    const m2 = P.mergeCustomCandidate(null, { low: 3.5, high: 5, catHigh: bad, borderlineLow: bad });
    check(m2.catHigh === undefined && m2.borderlineLow === undefined,
      `B merge candidate ${bad} -> ${JSON.stringify(m2)}`);
  }
  console.log("PASS 25C-B effectiveRange/validate/merge non-finite hardening");
}

// --- C: flagValue / flagCensoredValue / formatLabRange / extreme warning
{
  const OPT = ["critLow", "critHigh", "catHigh", "borderlineLow"];
  for (const { a } of uniq) {
    const pub = R.getRange(a, "child");
    if (!pub) continue;
    const mid = pub.high >= 9999 ? pub.low + 1 : (pub.low + pub.high) / 2;
    const vals = [pub.low - 1, pub.low, mid, pub.high, pub.high >= 9999 ? pub.low + 100 : pub.high + 1,
      pub.critLow ?? pub.low - 2, pub.critHigh ?? pub.high + 2];
    for (const field of OPT) for (const bad of BAD) {
      const corrupted = { ...pub, [field]: bad };
      const omitted = { ...pub }; delete omitted[field];
      for (const v of vals) {
        check(I.flagValue(a, "child", v, corrupted) === I.flagValue(a, "child", v, omitted),
          `C flag equiv ${a.id} ${field}=${bad} v=${v} -> ${I.flagValue(a, "child", v, corrupted)} want ${I.flagValue(a, "child", v, omitted)}`);
        for (const cen of ["<", ">"]) {
          check(I.flagCensoredValue(a, "child", v, cen, corrupted) === I.flagCensoredValue(a, "child", v, cen, omitted),
            `C censored equiv ${a.id} ${field}=${bad} ${cen}${v}`);
        }
      }
    }
    // corrupted low/high: flag "none", never "normal"
    for (const field of ["low", "high"]) for (const bad of BAD) {
      const corrupted = { ...pub, [field]: bad };
      for (const v of vals) {
        check(I.flagValue(a, "child", v, corrupted) === "none" &&
              I.flagCensoredValue(a, "child", v, "<", corrupted) === "none" &&
              I.flagCensoredValue(a, "child", v, ">", corrupted) === "none",
          `C flag bad bound ${a.id} ${field}=${bad} v=${v} -> ${I.flagValue(a, "child", v, corrupted)}`);
      }
      check(clean(R.formatLabRange(a, corrupted)) && !/NaN|Infinity/.test(R.formatLabRange(a, corrupted)),
        `C formatLabRange ${a.id} ${field}=${bad} -> ${R.formatLabRange(a, corrupted)}`);
    }
    for (const bad of BAD)
      check(clean(R.formatLabRange(a, pub, a.unit, bad)),
        `C formatLabRange scale ${a.id} ${bad} -> ${R.formatLabRange(a, pub, a.unit, bad)}`);
  }
  for (const bad of BAD)
    check(P.extremeValueWarning("na", bad) === null,
      `C extremeWarning ${bad} -> ${P.extremeValueWarning("na", bad)}`);
  check(P.extremeValueWarning("na", 75) !== null, "C extremeWarning finite still warns");
  console.log("PASS 25C-C flag/format/extreme non-finite hardening");
}

// --- D: interpretGas — every field x {absent, finite, NaN, +Inf, -Inf}
// equivalence: non-finite field == omitted field, notes always clean.
{
  const FINITE = { ph: 7.2, pco2: 30, hco3: 12, na: 140, cl: 100, albumin: 2.5, be: -10 };
  const KEYS = Object.keys(FINITE);
  const tokens = [undefined, "finite", NaN, Infinity, -Infinity];
  // 5^7 = 78,125 combos x 2 sample/band settings
  for (const [sample, band] of [["arterial", "child"], ["venous", "neonate"]]) {
    for (let code = 0; code < 5 ** 7; code++) {
      let n = code;
      const g = {}, stripped = {};
      for (const k of KEYS) {
        const t = tokens[n % 5]; n = Math.floor(n / 5);
        if (t === "finite") { g[k] = FINITE[k]; stripped[k] = FINITE[k]; }
        else if (t !== undefined) g[k] = t;
      }
      const notes = I.interpretGas(g, sample, band);
      check(clean(notes) && JSON.stringify(notes) === JSON.stringify(I.interpretGas(stripped, sample, band)),
        `D gas ${sample}/${band} ${JSON.stringify(g)} -> ${JSON.stringify(notes).slice(0, 160)}`);
    }
  }
  for (const bad of BAD) {
    check(Number.isNaN(I.predictedPh(bad, 24)) && Number.isNaN(I.predictedPh(40, bad)),
      `D predictedPh ${bad} -> ${I.predictedPh(bad, 24)}/${I.predictedPh(40, bad)}`);
  }
  check(Math.abs(I.predictedPh(40, 24) - 7.401) < 0.001, "D predictedPh finite exact");
  console.log("PASS 25C-D interpretGas non-finite equivalence (5^7 x2)");
}

// --- E: criticalActions / panelNotes — non-finite values == omitted
{
  const flagSets = [
    {}, { k: "critical-high" }, { k: "critical-low" }, { na: "critical-low" },
    { na: "critical-high" }, { glucose: "critical-low" },
    { glucose: "category-high" }, { glucose: "critical-high" },
    { ca: "critical-low" }, { hco3: "critical-low", ph: "critical-low" },
  ];
  const KEYS = ["k", "na", "glucose", "ca"];
  const FINITE = { k: 7.1, na: 118, glucose: 300, ca: 6.0 };
  const tokens = [undefined, "finite", NaN, Infinity, -Infinity];
  for (const flags of flagSets) {
    for (let code = 0; code < 5 ** 4; code++) {
      let n = code;
      const vals = {}, stripped = {};
      for (const k of KEYS) {
        const t = tokens[n % 5]; n = Math.floor(n / 5);
        if (t === "finite") { vals[k] = FINITE[k]; stripped[k] = FINITE[k]; }
        else if (t !== undefined) vals[k] = t;
      }
      const cards = A.criticalActions("electrolytes", flags, [], vals, { band: "child" });
      const want = A.criticalActions("electrolytes", flags, [], stripped, { band: "child" });
      // deep clean: JSON.stringify hides NaN/Infinity as null, so walk
      // the object for non-finite numbers too (prefill payloads)
      let deepClean = clean(cards);
      const walk = (x) => {
        if (typeof x === "number" && !Number.isFinite(x)) deepClean = false;
        else if (x && typeof x === "object") Object.values(x).forEach(walk);
      };
      walk(cards);
      check(deepClean && JSON.stringify(cards) === JSON.stringify(want),
        `E actions ${JSON.stringify(flags)} ${JSON.stringify(vals)} -> ${JSON.stringify(cards).slice(0, 200)}`);
    }
  }
  // panelNotes: glucose/bili value text never carries NaN/Infinity/undefined
  for (const bad of [...BAD, undefined]) {
    for (const flag of ["category-high", "critical-high"]) {
      const notes = I.panelNotes("electrolytes", { glucose: bad }, { glucose: flag }, "neonate");
      check(clean(notes), `E panelNotes glucose ${bad}/${flag} -> ${JSON.stringify(notes)}`);
    }
    for (const flag of ["normal", "censored"]) {
      const notes = I.panelNotes("lft", { "bili-t": bad }, { "bili-t": flag }, "neonate", { "bili-t": "<" });
      check(clean(notes), `E panelNotes bili ${bad}/${flag} -> ${JSON.stringify(notes)}`);
    }
  }
  for (const bad of BAD) {
    const links = REL.relatedLinks("electrolytes", { k: "critical-high", na: "critical-low" }, [], { k: bad, na: bad });
    let deepClean = clean(links);
    const walk2 = (x) => { if (typeof x === "number" && !Number.isFinite(x)) deepClean = false;
      else if (x && typeof x === "object") Object.values(x).forEach(walk2); };
    walk2(links);
    check(deepClean && JSON.stringify(links) ===
      JSON.stringify(REL.relatedLinks("electrolytes", { k: "critical-high", na: "critical-low" }, [], {})),
      `E relatedLinks ${bad} -> ${JSON.stringify(links)}`);
  }
  console.log("PASS 25C-E criticalActions/panelNotes/relatedLinks non-finite equivalence");
}

// --- F: labCalc display/derived surfaces
{
  for (const bad of BAD) {
    check(clean(C.fmtNum(bad)) && clean(C.fmtNum(bad, 2)),
      `F fmtNum ${bad} -> ${C.fmtNum(bad)}`);
    check(!/within|normal range \(10/.test(C.anionGapVerdict(bad, false)) && clean(C.anionGapVerdict(bad, true)),
      `F anionGapVerdict ${bad} -> ${C.anionGapVerdict(bad, false)}`);
  }
  for (const badDec of [NaN, Infinity, -Infinity, -1, 100]) {
    check(clean(C.fmtNum(1.2345, badDec)), `F fmtNum decimals ${badDec} -> ${C.fmtNum(1.2345, badDec)}`);
  }
  check(C.fmtNum(8.8, 1) === "8.8" && C.fmtNum(140, 0) === "140", "F fmtNum finite exact");
  // combinedAnionGap: non-finite input == missing (falls back / refuses),
  // non-finite albumin == no albumin
  for (const bad of BAD) {
    const fb = C.combinedAnionGap({ na: bad, cl: 100, hco3: 20 }, { na: 140 });
    check(fb !== null && fb.na === 140 && Number.isFinite(fb.ag) && clean(fb),
      `F combined fallback ${bad} -> ${JSON.stringify(fb)}`);
    check(C.combinedAnionGap({ na: bad, cl: 100, hco3: 20 }, {}) === null,
      `F combined refuse ${bad}`);
    const alb = C.combinedAnionGap({ na: 140, cl: 100, hco3: 20, albumin: bad }, {});
    check(alb !== null && alb.correctedAg === undefined && alb.albumin === undefined && clean(alb),
      `F combined albumin ${bad} -> ${JSON.stringify(alb)}`);
  }
  // computeDeltas / trendSeries: non-finite current/previous/points dropped
  const id = { patientLabel: "Bed 1", band: "child", sex: "unspecified" };
  const entry = (ts, v) => ({ ts, panelId: "electrolytes", band: "child", sex: "unspecified", patientLabel: "Bed 1", values: { na: v } });
  for (const bad of BAD) {
    check(Object.keys(C.computeDeltas([entry(1000, 140)], "electrolytes", { na: bad }, 2000, {}, id)).length === 0,
      `F deltas current ${bad}`);
    check(Object.keys(C.computeDeltas([entry(1000, bad)], "electrolytes", { na: 145 }, 2000, {}, id)).length === 0,
      `F deltas previous ${bad}`);
    const trend = C.trendSeries([entry(1000, 140), entry(1500, bad)], "electrolytes", "na", 5,
      { ts: 2000, value: 145 }, id);
    check(trend.length === 2 && trend.every(p => Number.isFinite(p.value)),
      `F trend point ${bad} -> ${JSON.stringify(trend)}`);
    const trendBadCur = C.trendSeries([entry(1000, 140)], "electrolytes", "na", 5,
      { ts: 2000, value: bad }, id);
    check(trendBadCur.length === 1 && trendBadCur[0].value === 140,
      `F trend current ${bad} -> ${JSON.stringify(trendBadCur)}`);
  }
  const d = C.computeDeltas([entry(1000, 140)], "electrolytes", { na: 145 }, 2000, {}, id);
  check(d.na && d.na.delta === 5 && d.na.direction === "up", "F deltas finite exact");
  console.log("PASS 25C-F labCalc non-finite hardening");
}

// --- G: seeded effectiveRange fuzz, non-finite fields mixed in (500k)
{
  let seed = 20261212;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const pubs = [];
  for (const { a } of uniq) for (const band of BANDS) {
    const pub = R.getRange(a, band);
    if (pub) pubs.push({ a, pub });
  }
  const FIELDS = ["low", "high", "critLow", "critHigh", "catHigh", "borderlineLow"];
  for (let i = 0; i < 500000; i++) {
    const { a, pub } = pubs[Math.floor(rnd() * pubs.length)];
    const custom = { ...pub };
    for (const f of FIELDS) {
      const r = rnd();
      if (r < 0.15) custom[f] = BAD[Math.floor(rnd() * 3)];
      else if (r < 0.3 && f !== "low" && f !== "high") delete custom[f];
      else if (typeof custom[f] === "number")
        custom[f] = custom[f] * (0.5 + rnd()) + (rnd() - 0.5);
    }
    const eff = P.effectiveRange(custom, pub, a.flagMode);
    check(eff !== null && Number.isFinite(eff.low) && Number.isFinite(eff.high) && eff.low < eff.high &&
      FIELDS.slice(2).every(f => eff[f] === undefined || Number.isFinite(eff[f])) &&
      (pub.critLow === undefined || (eff.critLow !== undefined && eff.critLow >= pub.critLow)) &&
      (pub.critHigh === undefined || (eff.critHigh !== undefined && eff.critHigh <= pub.critHigh)) &&
      (eff.critLow === undefined || eff.critLow < eff.low || a.flagMode === "ceiling") &&
      (eff.critHigh === undefined || eff.critHigh > eff.high || a.flagMode === "floor"),
      `G eff fuzz ${a.id} custom=${JSON.stringify(custom)} pub=${JSON.stringify(pub)} -> ${JSON.stringify(eff)}`);
  }
  console.log("PASS 25C-G effectiveRange seeded fuzz 500k (non-finite mixed)");
}

// --- H: flag-tier monotonicity sweep (range-mode analytes, child band)
{
  const RANK = { "critical-low": 0, low: 1, borderline: 2, normal: 3, high: 4, "category-high": 5, "critical-high": 6 };
  for (const { a } of uniq) {
    if ((a.flagMode ?? "range") !== "range") continue;
    const pub = R.getRange(a, "child");
    if (!pub || pub.high >= 9999) continue;
    const lo = Math.min(pub.critLow ?? pub.low, pub.low) - (pub.high - pub.low);
    const hi = Math.max(pub.critHigh ?? pub.high, pub.high) + (pub.high - pub.low);
    let prev = -1;
    for (let i = 0; i <= 2000; i++) {
      const v = lo + (hi - lo) * (i / 2000);
      const f = I.flagValue(a, "child", v, pub);
      const rank = RANK[f];
      check(rank !== undefined && rank >= prev,
        `H monotonic ${a.id} v=${v} flag=${f} prevRank=${prev}`);
      if (rank !== undefined) prev = rank;
    }
  }
  console.log("PASS 25C-H flag-tier monotonicity sweep");
}

// --- I: generated typed + voice exactness at larger scale
{
  for (let n = 0; n < 900000; n++) {
    const form = n % 4;
    const s = form === 0 ? `${n}` : form === 1 ? `${n}.5` : form === 2 ? `<${n},25` : `+${n}.05`;
    const want = form === 0 ? n : form === 1 ? n + 0.5 : form === 2 ? n + 0.25 : n + 0.05;
    const p = P.parseLabInput(s, { allowNegative: true });
    check(p !== null && p.value === want && p.censored === (form === 2 ? "<" : null),
      `I typed ${s} -> ${JSON.stringify(p)} want ${want}`);
  }
  const ONESW = ["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen"];
  const TENSW = ["","","twenty","thirty","forty","fifty","sixty","seventy","eighty","ninety"];
  const under1000 = n => {
    const parts = [];
    if (n >= 100) parts.push(`${ONESW[Math.floor(n / 100)]} hundred`);
    const r = n % 100;
    if (r >= 20) parts.push(TENSW[Math.floor(r / 10)] + (r % 10 ? ` ${ONESW[r % 10]}` : ""));
    else if (r > 0) parts.push(ONESW[r]);
    return parts.join(" ");
  };
  const words = n => n === 0 ? "zero" : n < 1000 ? under1000(n)
    : under1000(Math.floor(n / 1000)) + " thousand" + (n % 1000 ? ` ${under1000(n % 1000)}` : "");
  for (let n = 0; n < 200000; n++) {
    check(V.parseSpokenNumber(words(n).replace(/ /g, "-")) === n,
      `I voice hyphen ${words(n)}`);
    check(V.parseSpokenNumber(`minus-${words(n).replace(/ /g, "-")}`) === -n,
      `I voice minus-hyphen ${words(n)}`);
  }
  console.log("PASS 25C-I typed 900k + voice hyphen 400k exact");
}

console.log(`loop25c cases=${cases} violations=${viol}`);
if (viol) { console.error(violations.join("\n")); process.exit(1); }
assert.ok(cases > 2068705, `hunt must exceed reaudit-24 2068705, got ${cases}`);
console.log(`PASS audit-loop25c all (${cases} cases, 0 violations)`);
