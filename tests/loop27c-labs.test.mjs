/**
 * Loop 27C (labs/Lab Scan) — reaudit-loop26-3 found ZERO labs
 * Critical/Wrong/Misleading/Minor; its only residue was the OPTIONAL
 * unreachable direct-API residuals (§4). This loop closes them,
 * equivalence-preserving for every reachable (typed, finite) input:
 *  1. Prototype-key analyte ids ("__proto__"/"constructor"/…) must
 *     behave exactly like an unknown id — never throw, never accept
 *     an implausible value through an inherited map entry.
 *  2. Null/junk containers (combined/deltas/trend/interpretGas/
 *     panelNotes/flagValue/validate/dueReminders + siblings) must
 *     refuse/empty, never throw.
 *  3. interpretGas extreme-finite anion gap must never print
 *     Infinity; predictedPh stays finite at representable extremes.
 *  4. combinedAnionGap overflow-cancellation: a representable gap
 *     whose intermediate cl+hco3 overflows is computed, not refused;
 *     only a truly unrepresentable gap refuses.
 *  5. Junk primary unit / decimals / conversion factor refuse or
 *     clamp, never silently assume unitless / NaN / Infinity.
 * No lab range/flag changed; the unverified entries stay labelled (11 since 2026-12-20 adult tumour-marker removal).
 * Run: TMPDIR=~/workspace/.tmp-fix27-c node tests/loop27c-labs.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop27c-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/labRanges.ts", "constants/labUnits.ts", "lib/labParse.ts",
  "lib/labInterpret.ts", "lib/labCalc.ts", "lib/labActions.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = require(join(outDir, "constants/labRanges.js"));
const U = require(join(outDir, "constants/labUnits.js"));
const P = require(join(outDir, "lib/labParse.js"));
const I = require(join(outDir, "lib/labInterpret.js"));
const C = require(join(outDir, "lib/labCalc.js"));
const A = require(join(outDir, "lib/labActions.js"));
const BANDS = ["neonate", "infant", "child", "adolescent", "adult"];
const MAX = Number.MAX_VALUE;
let cases = 0, viol = 0;
const violations = [];
const check = (c, m) => { cases++; if (!c) { viol++; if (violations.length < 40) violations.push(m); } };
const clean = (x) => !/NaN|Infinity|undefined|\[object/.test(JSON.stringify(x) ?? "");
const noThrow = (fn, m) => { try { return fn(); } catch (e) { check(false, `${m} threw ${e && e.message}`); return undefined; } };
const all = R.LAB_PANELS.flatMap(p => p.analytes.map(a => ({ panel: p, a })));
const byId = (id) => all.find(x => x.a.id === id).a;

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
  console.log("PASS 27C-A census 22/180, 10 unverified labelled, 303 composites");
}

// --- B: prototype-key analyte ids ≡ unknown id, never throw/accept
{
  const PROTO = ["__proto__", "constructor", "toString", "hasOwnProperty",
    "valueOf", "__defineGetter__", "prototype", "__lookupGetter__"];
  const UNKNOWN = "no-such-analyte-27c";
  for (const id of PROTO) {
    for (const val of ["Positive", "Growth — organism reported", "", null, 5]) {
      check(noThrow(() => I.qualitativeAlert(id, val), `B qualAlert ${id}`) ===
        I.qualitativeAlert(UNKNOWN, val), `B qualAlert ${id} ${val}`);
      check(noThrow(() => I.qualitativeAttention(id, val), `B qualAttn ${id}`) ===
        I.qualitativeAttention(UNKNOWN, val), `B qualAttn ${id} ${val}`);
    }
    check(JSON.stringify(noThrow(() => U.scanAltUnits(id), `B scanAlt ${id}`)) ===
      JSON.stringify(U.scanAltUnits(UNKNOWN)), `B scanAlt ${id}`);
    check(noThrow(() => U.hasUnitRisk(id), `B unitRisk ${id}`) === U.hasUnitRisk(UNKNOWN),
      `B unitRisk ${id}`);
    for (const printed of [null, "mg/dL", "mmol/L", "__proto__", "constructor"]) {
      const r = noThrow(() => U.convertScannedValue(id, "mg/dL", 5, printed), `B convert ${id}`);
      const u = U.convertScannedValue(UNKNOWN, "mg/dL", 5, printed);
      check(JSON.stringify(r) === JSON.stringify(u), `B convert ${id} ${printed} -> ${JSON.stringify(r)}`);
    }
    // plausibility: an inherited entry must not accept -999
    check(noThrow(() => P.plausibilityError(id, -999), `B plaus ${id}`) ===
      P.plausibilityError(UNKNOWN, -999), `B plaus -999 ${id}`);
    check(P.plausibilityError(id, -999) !== null, `B plaus -999 accepted ${id}`);
    check(P.plausibilityError(id, 5) === P.plausibilityError(UNKNOWN, 5), `B plaus 5 ${id}`);
    check(noThrow(() => P.extremeValueWarning(id, -999), `B extreme ${id}`) ===
      P.extremeValueWarning(UNKNOWN, -999), `B extreme ${id}`);
    check(noThrow(() => P.cycleUnitValue(id, "5", -1), `B cycle ${id}`) === null, `B cycle ${id}`);
    check(noThrow(() => U.conflictPickValue("<5", id, 0), `B conflict ${id}`) ===
      U.conflictPickValue("<5", UNKNOWN, 0), `B conflict ${id}`);
    check(noThrow(() => U.isAmbiguousDotThousands(id), `B ambig ${id}`) === false, `B ambig ${id}`);
    // criticalActions with an own prototype qualitative key
    const qual = Object.fromEntries([[id, "Positive"]]);
    const cards = noThrow(() => A.criticalActions("cbc", {}, [], {}, { qualitative: qual }),
      `B criticalActions ${id}`);
    check(Array.isArray(cards) && !cards.some(c => c.id === `qual-${id}`),
      `B criticalActions card ${id}`);
  }
  // junk primary-unit strings that are prototype keys refuse, never throw
  for (const pu of PROTO) {
    const r = noThrow(() => U.convertScannedValue("glucose", pu, 5, "mg/dL"), `B primUnit ${pu}`);
    check(r && r.primaryValue === null && clean(r), `B primUnit ${pu} -> ${JSON.stringify(r)}`);
  }
  console.log("PASS 27C-B prototype-key ids ≡ unknown id");
}

// --- C: null/junk containers refuse/empty, never throw
{
  const JUNK = [null, undefined, 5, "x", true, [], [null], {}];
  // combinedAnionGap
  for (const j of JUNK) {
    check(noThrow(() => C.combinedAnionGap(j, {}), "C combined a junk") === null, `C combined a=${JSON.stringify(j)}`);
    check(noThrow(() => C.combinedAnionGap({}, j), "C combined b junk") === null, `C combined b=${JSON.stringify(j)}`);
    const r = noThrow(() => C.combinedAnionGap({ na: 140, cl: 104, hco3: 24 },
      { na: 140, cl: 104, hco3: 24 }, j), "C combined opts junk");
    check(r === null || (r && Number.isFinite(r.ag) && clean(r)), `C combined opts=${JSON.stringify(j)}`);
  }
  check(noThrow(() => C.combinedAnionGap({ na: 140, cl: 104, hco3: 24 }, {}, null), "C combined null opts")?.ag === 12, "C combined null opts ag12");
  const meta = (label, ts = 1000) => ({ ts, panelId: "abg", band: "child", sex: "unspecified", patientLabel: label, values: {} });
  for (const j of [5, null, {}, [], true]) {
    check(noThrow(() => C.combinedAnionGap({ na: 140, cl: 104, hco3: 24 }, {},
      { metaA: meta(j), metaB: meta(j) }), "C combined junk label") === null,
      `C combined junk label ${JSON.stringify(j)}`);
    check(noThrow(() => C.samePatient(meta(j), { patientLabel: j }), "C samePatient junk") === false,
      `C samePatient junk label ${JSON.stringify(j)}`);
  }
  check(noThrow(() => C.samePatient(null, { patientLabel: "Bed 1" }), "C samePatient null") === false, "C samePatient null entry");
  check(C.samePatient(meta("Bed 1"), { patientLabel: " bed  1 " }) === true, "C samePatient normal");
  // computeDeltas / trendSeries
  const id = { patientLabel: "Bed 1", band: "child", sex: "unspecified" };
  const entry = (ts, values) => ({ ts, panelId: "electrolytes", band: "child", sex: "unspecified", patientLabel: "Bed 1", values });
  for (const j of JUNK) {
    const d = noThrow(() => C.computeDeltas(j, "electrolytes", { na: 140 }, 2000, {}, id), "C deltas entries junk");
    check(d && typeof d === "object" && clean(d), `C deltas entries=${JSON.stringify(j)}`);
    const d2 = noThrow(() => C.computeDeltas([entry(1000, { na: 130 })], "electrolytes", j, 2000, {}, id), "C deltas current junk");
    check(d2 && Object.keys(d2).length === 0, `C deltas current=${JSON.stringify(j)}`);
    const d3 = noThrow(() => C.computeDeltas([entry(1000, { na: 130 })], "electrolytes", { na: 140 }, 2000, j, id), "C deltas censored junk");
    check(d3 && clean(d3), `C deltas censored=${JSON.stringify(j)}`);
    const t = noThrow(() => C.trendSeries(j, "electrolytes", "na", 5, undefined, id), "C trend entries junk");
    check(Array.isArray(t) && clean(t), `C trend entries=${JSON.stringify(j)}`);
  }
  const dMixed = noThrow(() => C.computeDeltas(
    [null, 5, "x", entry(900, null), entry(1000, { na: 130 })],
    "electrolytes", { na: 140 }, 2000, null, id), "C deltas mixed junk entries");
  check(dMixed && dMixed.na && dMixed.na.delta === 10, `C deltas mixed -> ${JSON.stringify(dMixed)}`);
  const tMixed = noThrow(() => C.trendSeries(
    [null, entry(900, null), entry(1000, { na: 130 })],
    "electrolytes", "na", 5, null, id), "C trend mixed junk entries");
  check(Array.isArray(tMixed) && tMixed.length === 1 && tMixed[0].value === 130,
    `C trend mixed -> ${JSON.stringify(tMixed)}`);
  // interpretGas null/junk + junk sample/band ≡ arterial/child, clean text
  for (const j of JUNK) {
    const out = noThrow(() => I.interpretGas(j), "C gas junk");
    check(Array.isArray(out) && clean(out), `C gas=${JSON.stringify(j)}`);
  }
  check(JSON.stringify(noThrow(() => I.interpretGas(null), "C gas null")) === JSON.stringify(I.interpretGas({})), "C gas null ≡ {}");
  const gas = { ph: 7.2, pco2: 30, hco3: 12, na: 140, cl: 104 };
  check(JSON.stringify(noThrow(() => I.interpretGas(gas, "junk", "junk"), "C gas junk enums")) ===
    JSON.stringify(I.interpretGas(gas, "arterial", "child")), "C gas junk sample/band ≡ arterial/child");
  check(clean(noThrow(() => I.interpretGas({ be: -5 }, null, { x: 1 }), "C gas BE junk")), "C gas BE junk band clean");
  // panelNotes null containers
  for (const j of JUNK) {
    const n1 = noThrow(() => I.panelNotes("electrolytes", j, { glucose: "critical-low" }), "C panel values junk");
    check(Array.isArray(n1) && clean(n1), `C panel values=${JSON.stringify(j)}`);
    const n2 = noThrow(() => I.panelNotes("electrolytes", { glucose: 40 }, j), "C panel flags junk");
    check(Array.isArray(n2) && clean(n2), `C panel flags=${JSON.stringify(j)}`);
    const n3 = noThrow(() => I.panelNotes("lft", { "bili-t": 10 }, { "bili-t": "normal" }, "neonate", j), "C panel censored junk");
    check(Array.isArray(n3) && clean(n3), `C panel censored=${JSON.stringify(j)}`);
  }
  check(clean(I.panelNotes("electrolytes", { glucose: 300 }, { glucose: "category-high" }, { x: 1 })),
    "C panel junk band clean");
  // flagValue / flagCensoredValue null analyte, junk band
  const bili = byId("bili-t");
  for (const j of [null, undefined, 5, "x", true]) {
    check(noThrow(() => I.flagValue(j, "child", 5), "C flag null analyte") === "none", `C flag analyte=${JSON.stringify(j)}`);
    check(noThrow(() => I.flagCensoredValue(j, "child", 5, "<"), "C flagCens null analyte") === "none",
      `C flagCens analyte=${JSON.stringify(j)}`);
    check(noThrow(() => R.getRange(j, "child"), "C getRange junk analyte") === null, `C getRange analyte=${JSON.stringify(j)}`);
    check(noThrow(() => R.isSexSpecific(j, "child"), "C isSex junk") === false, `C isSex analyte=${JSON.stringify(j)}`);
    check(noThrow(() => R.isSubAgeComposite(j, "child"), "C isSubAge junk") === false, `C isSubAge analyte=${JSON.stringify(j)}`);
  }
  for (const b of ["__proto__", "constructor", null, 5, {}]) {
    check(noThrow(() => I.flagValue(bili, b, 30), "C flag junk band") === "none", `C flag band=${JSON.stringify(b)}`);
    check(noThrow(() => R.getRange(bili, b), "C getRange junk band") === null, `C getRange band=${JSON.stringify(b)}`);
  }
  check(I.flagValue(bili, "child", 25) === "critical-high", "C flag bili 25 normal path");
  check(typeof noThrow(() => R.formatLabRange(null, { low: 1, high: 2 }), "C formatRange null") === "string",
    "C formatRange null analyte");
  // validateCustomRange null/junk
  const pub = { low: 3.5, high: 5.0, critLow: 2.8, critHigh: 6.5 };
  for (const j of JUNK) {
    const e = noThrow(() => P.validateCustomRange(j, pub), "C validate junk r");
    check(Array.isArray(e) && e.length > 0 && clean(e), `C validate r=${JSON.stringify(j)} -> ${JSON.stringify(e)}`);
    const e2 = noThrow(() => P.validateCustomRange({ low: 3.6, high: 4.9 }, j), "C validate junk published");
    check(Array.isArray(e2) && clean(e2), `C validate published=${JSON.stringify(j)}`);
  }
  check(P.validateCustomRange({ low: 3.6, high: 4.9, critLow: 2.8, critHigh: 6.5 }, pub).length === 0,
    "C validate normal path");
  // dueReminders / upcomingReminders
  for (const j of JUNK) {
    const due = noThrow(() => C.dueReminders(j, 1000), "C due junk list");
    check(Array.isArray(due) && clean(due), `C due list=${JSON.stringify(j)}`);
    const up = noThrow(() => C.upcomingReminders(j, 1000), "C upcoming junk list");
    check(Array.isArray(up) && clean(up), `C upcoming list=${JSON.stringify(j)}`);
  }
  const rems = [null, 5, { id: "a", dueTs: 500 }, { id: "b", dueTs: 1500 }, { id: "c", dueTs: NaN }, { id: "d" }];
  check(JSON.stringify(noThrow(() => C.dueReminders(rems, 1000), "C due mixed")?.map(r => r.id)) === '["a"]', "C due mixed");
  check(JSON.stringify(noThrow(() => C.upcomingReminders(rems, 1000), "C upcoming mixed")?.map(r => r.id)) === '["b"]', "C upcoming mixed");
  for (const now of [NaN, Infinity, -Infinity, null, "1000", {}]) {
    check((noThrow(() => C.dueReminders(rems, now), "C due now") ?? [1]).length === 0, `C due now=${String(now)}`);
    check((noThrow(() => C.upcomingReminders(rems, now), "C upcoming now") ?? [1]).length === 0, `C upcoming now=${String(now)}`);
  }
  // criticalActions null containers
  for (const j of JUNK) {
    const c1 = noThrow(() => A.criticalActions("electrolytes", j, [], {}, {}), "C actions flags junk");
    check(Array.isArray(c1) && clean(c1), `C actions flags=${JSON.stringify(j)}`);
    const c2 = noThrow(() => A.criticalActions("abg", {}, j, {}, {}), "C actions gasNotes junk");
    check(Array.isArray(c2) && clean(c2), `C actions gasNotes=${JSON.stringify(j)}`);
    const c3 = noThrow(() => A.criticalActions("electrolytes", {}, [], j, {}), "C actions values junk");
    check(Array.isArray(c3) && clean(c3), `C actions values=${JSON.stringify(j)}`);
    const c4 = noThrow(() => A.criticalActions("electrolytes", {}, [], {}, j), "C actions opts junk");
    check(Array.isArray(c4) && clean(c4), `C actions opts=${JSON.stringify(j)}`);
  }
  console.log("PASS 27C-C null/junk containers refuse/empty");
}

// --- D: interpretGas extreme-finite AG + predictedPh, never Infinity text
{
  const EXT = [MAX, -MAX, 1e308, -1e308, 8.9e307, -8.9e307, 0, 24, 104, 140];
  for (const na of EXT) for (const cl of EXT) for (const hco3 of [MAX, -MAX, 1e308, 24, 0]) {
    const out = noThrow(() => I.interpretGas({ na, cl, hco3 }), "D gas extreme AG");
    check(Array.isArray(out) && clean(out), `D gas AG na=${na} cl=${cl} hco3=${hco3} -> ${JSON.stringify(out)}`);
  }
  // cancellation: MAX - (MAX + MAX) is representable (-MAX), must warn negative
  const cancel = noThrow(() => I.interpretGas({ na: MAX, cl: MAX, hco3: MAX }), "D cancel") ?? [];
  check(cancel.some(s => /NEGATIVE anion gap/.test(s)) && clean(cancel),
    `D gas cancellation -> ${JSON.stringify(cancel)}`);
  // truly unrepresentable (2e308): clean refusal, no verdict from Infinity
  const unrep = noThrow(() => I.interpretGas({ na: 1e308, cl: -1e308, hco3: 24 }), "D unrep") ?? [];
  check(unrep.some(s => /could not be calculated/.test(s)) && clean(unrep) &&
    !unrep.some(s => /AG >20|primary high/.test(s)), `D gas unrepresentable -> ${JSON.stringify(unrep)}`);
  // albumin correction on a cancellation gap stays clean
  check(clean(I.interpretGas({ na: MAX, cl: MAX, hco3: MAX, albumin: 2.0 })), "D gas cancel+albumin clean");
  // compensation arithmetic overflow stays clean (consistent extreme gas)
  check(clean(I.interpretGas({ ph: 6.0, pco2: MAX, hco3: 4.28e307 })), "D gas respAcid extreme clean");
  check(clean(I.interpretGas({ ph: 7.4, pco2: 1.67e308, hco3: 1e308 })), "D gas metAlk extreme clean");
  check(clean(I.interpretGas({ ph: 7.4, pco2: 5e-324, hco3: MAX })), "D gas HH extreme clean");
  // predictedPh: finite at representable extremes, exact normal path
  for (const [pco2, hco3] of [[5e-324, MAX], [MAX, 5e-324], [5e-324, 5e-324], [MAX, MAX], [1e-300, 1e300], [1e300, 1e-300]]) {
    const p = I.predictedPh(pco2, hco3);
    check(Number.isFinite(p), `D predictedPh ${pco2}/${hco3} -> ${p}`);
  }
  check(Math.abs(I.predictedPh(40, 24) - (6.1 + Math.log10(24 / 1.2))) < 1e-12, "D predictedPh normal exact");
  check(Number.isNaN(I.predictedPh(0, 24)) && Number.isNaN(I.predictedPh(40, -1)), "D predictedPh invalid NaN");
  // normal gas unchanged: AG 12, Winter's appropriate
  const normal = I.interpretGas({ ph: 7.29, pco2: 23, hco3: 10, na: 140, cl: 118 });
  check(normal.some(s => /Anion gap = 140/.test(s)) && clean(normal), `D gas normal -> ${JSON.stringify(normal)}`);
  console.log("PASS 27C-D interpretGas extreme AG / predictedPh");
}

// --- E: combinedAnionGap cancellation + negative maxGapMs + delta no-skip
{
  // Exact oracle: doubles are rationals — sum them exactly with
  // BigInt (a scaled-double oracle itself absorbs small terms).
  const scaledAg = (na, cl, hco3) => {
    const dv = new DataView(new ArrayBuffer(8));
    const term = (x) => {
      dv.setFloat64(0, x);
      const bits = dv.getBigUint64(0);
      const sign = (bits >> 63n) ? -1n : 1n;
      const exp = Number((bits >> 52n) & 0x7ffn);
      const frac = bits & ((1n << 52n) - 1n);
      return exp === 0 ? sign * frac : sign * (((1n << 52n) + frac) << BigInt(exp - 1));
    };
    const sum = term(na) - term(cl) - term(hco3); // × 2^-1074
    if (sum === 0n) return 0;
    const neg = sum < 0n;
    let a = neg ? -sum : sum;
    let shift = a.toString(2).length - 53;
    if (shift > 0) {
      const rem = a & ((1n << BigInt(shift)) - 1n);
      const half = 1n << BigInt(shift - 1);
      a >>= BigInt(shift);
      if (rem > half || (rem === half && (a & 1n))) a += 1n;
      if (a.toString(2).length > 53) { a >>= 1n; shift++; }
    } else shift = 0;
    let v = Number(a), e = shift - 1074;
    while (e > 0) { const st = Math.min(e, 512); v *= 2 ** st; e -= st; if (!Number.isFinite(v)) break; }
    while (e < 0) { const st = Math.max(e, -512); v *= 2 ** st; e -= st; }
    return neg ? -v : v;
  };
  const EXT = [MAX, -MAX, 1e308, -1e308, 1.7e308, -1.7e308, 8.9e307, 0, 24, 140];
  for (const na of EXT) for (const cl of EXT) for (const hco3 of EXT) {
    const r = noThrow(() => C.combinedAnionGap({ na, cl, hco3 }, {}), "E combined extreme");
    const truth = scaledAg(na, cl, hco3);
    if (Number.isFinite(truth)) {
      check(r !== null && Number.isFinite(r.ag) && clean(r) &&
        Math.abs(r.ag - truth) <= Math.max(0.05, Math.abs(truth) * 1e-12),
        `E combined na=${na} cl=${cl} hco3=${hco3} -> ${JSON.stringify(r)} truth=${truth}`);
    } else {
      check(r === null, `E combined unrepresentable na=${na} cl=${cl} hco3=${hco3} -> ${JSON.stringify(r)}`);
    }
  }
  const cancel = C.combinedAnionGap({ na: MAX, cl: MAX, hco3: MAX }, {});
  check(cancel !== null && cancel?.ag === -MAX && /NEGATIVE/.test(cancel.verdict),
    `E combined cancellation -> ${JSON.stringify(cancel)}`);
  check(C.combinedAnionGap({ na: 140, cl: 104, hco3: 12 }, { na: 1, cl: 1, hco3: 30 })?.ag === 24,
    "E combined normal 24");
  // negative maxGapMs ≡ omitted (junk≡omitted house rule): near combines, far refuses
  const meta = (ts) => ({ ts, panelId: "abg", band: "child", sex: "unspecified", patientLabel: "Bed 1", values: {} });
  const near = C.combinedAnionGap({ na: 140, cl: 104, hco3: 24 }, {},
    { metaA: meta(1000), metaB: meta(1000), maxGapMs: -5 });
  check(near !== null && near.ag === 12, "E negative maxGapMs near combines");
  const far = C.combinedAnionGap({ na: 140, cl: 104, hco3: 24 }, {},
    { metaA: meta(0), metaB: meta(48 * 3600_000), maxGapMs: -5 });
  check(far === null, "E negative maxGapMs far refuses (default window)");
  check(C.combinedAnionGap({ na: 140, cl: 104, hco3: 24 }, {},
    { metaA: meta(1000), metaB: meta(1000), maxGapMs: 0 }) !== null, "E maxGapMs 0 same-ts combines");
  // computeDeltas: junk-string most-recent previous must not skip to older
  const id = { patientLabel: "Bed 1", band: "child", sex: "unspecified" };
  const entry = (ts, values) => ({ ts, panelId: "electrolytes", band: "child", sex: "unspecified", patientLabel: "Bed 1", values });
  for (const junkPrev of ["130", "junk", NaN, Infinity, null, true, {}]) {
    const d = C.computeDeltas([entry(500, { na: 120 }), entry(1000, { na: junkPrev })],
      "electrolytes", { na: 140 }, 2000, {}, id);
    check(!("na" in d), `E deltas junk most-recent ${String(junkPrev)} skipped -> ${JSON.stringify(d)}`);
  }
  const dOk = C.computeDeltas([entry(500, { na: 120 }), entry(1000, { cl: 100 })],
    "electrolytes", { na: 140 }, 2000, {}, id);
  check(dOk.na && dOk.na.previous === 120 && dOk.na.delta === 20, "E deltas absent analyte still finds older");
  console.log("PASS 27C-E combined cancellation / maxGapMs / delta no-skip");
}

// --- F: junk primary unit / decimals / factor
{
  for (const pu of [null, undefined, 5, {}, [], true]) {
    for (const printed of [null, "mg/dL"]) {
      const r = noThrow(() => U.convertScannedValue("glucose", pu, 5, printed), "F junk primary unit");
      check(r && r.primaryValue === null && r.status === "unknown-unit" && clean(r),
        `F primaryUnit=${JSON.stringify(pu)} printed=${printed} -> ${JSON.stringify(r)}`);
    }
  }
  for (const aid of [null, undefined, 5, {}, ""]) {
    const r = noThrow(() => U.convertScannedValue(aid, "mg/dL", 5, null), "F junk analyte id");
    check(r && r.primaryValue === null && clean(r), `F analyteId=${JSON.stringify(aid)} -> ${JSON.stringify(r)}`);
  }
  // legit unitless analyte unchanged
  const unitless = U.convertScannedValue("ph", "", 7.4, null);
  check(unitless.primaryValue === 7.4 && unitless.status === "primary", "F unitless ph unchanged");
  const si = U.convertScannedValue("glucose", "mg/dL", 5.5, "mmol/L");
  check(Math.abs(si.primaryValue - 5.5 / 0.0555) < 1e-9 && si.status === "converted", "F glucose SI unchanged");
  // roundBoundOutward decimals clamp (fmtNum precedent: finite→0..15 floor, junk→0)
  check(U.roundBoundOutward(1.234, NaN, null) === U.roundBoundOutward(1.234, 0, null), "F decimals NaN ≡ 0");
  check(U.roundBoundOutward(1.234, Infinity, null) === U.roundBoundOutward(1.234, 0, null), "F decimals Inf ≡ 0");
  check(U.roundBoundOutward(1.234, 400, null) === U.roundBoundOutward(1.234, 15, null), "F decimals 400 ≡ 15");
  check(U.roundBoundOutward(1.234, -5, null) === U.roundBoundOutward(1.234, 0, null), "F decimals -5 ≡ 0");
  check(U.roundBoundOutward(1.234, 2.9, null) === U.roundBoundOutward(1.234, 2, null), "F decimals floor");
  check(U.roundBoundOutward(2.99, 1, "<") === 2.9 && U.roundBoundOutward(2.91, 1, ">") === 3.0,
    "F roundBoundOutward normal unchanged");
  for (const dec of [NaN, Infinity, -Infinity, 400, -400, "2", null, {}]) {
    const v = noThrow(() => U.roundBoundOutward(1.234, dec, "<"), "F decimals junk");
    check(Number.isFinite(v), `F roundBoundOutward dec=${String(dec)} -> ${v}`);
    check(clean(U.formatNoteDecimal(1.234, dec)), `F formatNoteDecimal dec=${String(dec)}`);
  }
  // toAltUnit/fromAltUnit junk alt/factor → NaN sentinel (callers finite-check)
  for (const alt of [null, undefined, 5, "x", {}, { factor: 0 }, { factor: -2 },
    { factor: NaN }, { factor: Infinity }, { factor: "2" }]) {
    check(Number.isNaN(noThrow(() => U.toAltUnit(5, alt), "F toAlt junk")), `F toAlt alt=${JSON.stringify(alt)}`);
    check(Number.isNaN(noThrow(() => U.fromAltUnit(5, alt), "F fromAlt junk")), `F fromAlt alt=${JSON.stringify(alt)}`);
  }
  check(U.toAltUnit(100, { unit: "mmol/L", factor: 0.0555, decimals: 1 }) === 5.55, "F toAlt normal");
  check(Math.abs(U.fromAltUnit(5.55, { unit: "mmol/L", factor: 0.0555, decimals: 1 }) - 100) < 1e-9, "F fromAlt normal");
  console.log("PASS 27C-F junk primary unit / decimals / factor");
}

// --- G: equivalence spot-checks on reachable paths
{
  check(I.flagValue(byId("bili-t"), "neonate", 20) === "category-high", "G bili 20 category");
  check(I.flagCensoredValue(byId("bili-t"), "neonate", 30, "<") === "censored", "G bili <30 censored");
  check(P.cycleUnitValue("creat", "1.0", -1).shown === "88", "G cycle creat");
  check(I.qualitativeAlert("hiv", "Reactive") === true && I.qualitativeAlert("hiv", "Non-reactive") === false,
    "G qualitative normal");
  check(U.hasUnitRisk("glucose") === true && U.scanAltUnits("glucose").includes("mmol/L"), "G unit risk normal");
  const cards = A.criticalActions("electrolytes", { k: "critical-high" }, [], { k: 7.1 }, {});
  check(cards.some(c => c.id === "hyperkalaemia") && clean(cards), "G criticalActions hyperK");
  const notes = I.panelNotes("electrolytes", { glucose: 40 }, { glucose: "critical-low" });
  check(notes.some(s => /hypoglycaemia/.test(s)), "G panelNotes hypo");
  console.log("PASS 27C-G reachable-path equivalence spots");
}

// --- H: seeded junk fuzz — no throw, clean strings, finite-or-null
{
  let seed = 27_2026;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const POOL = [null, undefined, NaN, Infinity, -Infinity, MAX, -MAX, 1e308, -1e308,
    0, 1, -1, 7.4, 40, 140, "5", "x", "__proto__", "constructor", true, [], {}, [5]];
  const pick = () => POOL[Math.floor(rnd() * POOL.length)];
  const ids = ["glucose", "na", "hiv", "__proto__", "constructor", "no-such", null, 5];
  for (let i = 0; i < 60000; i++) {
    const g = noThrow(() => I.interpretGas(
      { ph: pick(), pco2: pick(), hco3: pick(), na: pick(), cl: pick(), albumin: pick(), be: pick() },
      pick(), pick()), "H gas fuzz");
    check(Array.isArray(g) && clean(g), `H gas fuzz ${i} -> ${JSON.stringify(g)}`);
    const aid = ids[Math.floor(rnd() * ids.length)];
    const cv = noThrow(() => U.convertScannedValue(aid, pick(), pick(), pick()), "H convert fuzz");
    check(cv && (cv.primaryValue === null || Number.isFinite(cv.primaryValue)) && clean(cv),
      `H convert fuzz ${i} -> ${JSON.stringify(cv)}`);
    const cb = noThrow(() => C.combinedAnionGap(
      { na: pick(), cl: pick(), hco3: pick(), albumin: pick() },
      { na: pick(), cl: pick(), hco3: pick(), albumin: pick() },
      rnd() < 0.5 ? pick() : {
        metaA: { ts: pick(), band: pick(), sex: pick(), patientLabel: pick(), values: {} },
        metaB: { ts: pick(), band: pick(), sex: pick(), patientLabel: pick(), values: {} },
        maxGapMs: pick(),
      }), "H combined fuzz");
    check(cb === null || (cb && Number.isFinite(cb.ag) && Number.isFinite(cb.effectiveAg) && clean(cb)),
      `H combined fuzz ${i} -> ${JSON.stringify(cb)}`);
    const pn = noThrow(() => I.panelNotes(pick(),
      { glucose: pick(), "bili-t": pick(), k: pick() },
      { glucose: pick(), "bili-t": pick(), k: pick() }, pick(),
      { "bili-t": pick() }), "H panel fuzz");
    check(Array.isArray(pn) && clean(pn), `H panel fuzz ${i} -> ${JSON.stringify(pn)}`);
  }
  console.log("PASS 27C-H seeded junk fuzz (gas/convert/combined/panel)");
}

console.log(`\nloop27c: ${cases} cases, ${viol} violations`);
if (viol) { console.log(violations.join("\n")); process.exit(1); }
