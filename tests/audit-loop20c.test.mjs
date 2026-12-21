/**
 * Loop 20C (labs/Lab Scan) — fresh hunt beyond reaudit-loop19's 728-case
 * probe (new seed/shapes; queue concurrency was saturated there, so this
 * loop goes exhaustive on flag/censored/parse/SI surfaces + overflow):
 *  A. Census 22/180 (123/41/16), 11 UNVERIFIED labelled, 199 composites.
 *  B. Exhaustive range sanity + flag monotonicity: every numeric analyte
 *     x 5 bands x 3 sexes, values around every threshold.
 *  C. Censored-bound guarantee: a non-"censored" flag must hold for every
 *     sampled true value satisfying the inequality.
 *  D. Parser fuzz (seeded): accepted input is finite, sign/censor rules
 *     hold, exact parse never accepts a censored bound.
 *  E. SI exhaustive: every manual alt unit round-trips through
 *     convertScannedValue; missing unit on unit-risk analyte refuses;
 *     unknown-unit fuzz refuses; overflow/underflow conversion refuses
 *     (never Infinity / false 0).
 *  F. Overflow shapes in applyScanCore / mergeTypedIntoPrefill /
 *     conflictPickValue / cycleUnitValue: prefilled strings must always
 *     parse back with parseLabInput and never collapse nonzero to 0.
 *  G. Concurrent queue ops not in loop19/reaudit19: enqueue x2 +
 *     removeQueuedScan + purgeQueue + load under get/set/remove faults
 *     and quota — an enqueue reporting ok is really on device (raw).
 * Run: TMPDIR=~/workspace/.tmp-test node tests/audit-loop20c.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop20c-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/labRanges.ts","constants/labUnits.ts","lib/labQueue.ts","lib/labMutex.ts",
  "lib/labInterpret.ts","lib/labCalc.ts","lib/labParse.ts","lib/labScanCore.ts",
  "--outDir", outDir, "--module","commonjs","--target","es2021","--moduleResolution","node","--skipLibCheck","--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
mkdirSync(join(outDir,"node_modules","react-native"),{recursive:true});
writeFileSync(join(outDir,"node_modules","react-native","index.js"),"module.exports={Platform:{OS:'web'},Linking:{openURL:async()=>{}}};");
mkdirSync(join(outDir,"node_modules","@react-native-async-storage","async-storage"),{recursive:true});
writeFileSync(join(outDir,"node_modules","@react-native-async-storage","async-storage","index.js"),`
module.exports={__esModule:true,default:{
 getItem:async(k)=>{const s=globalThis.__store||{}; if(globalThis.__fault&&globalThis.__fault("get",k)) throw new Error("get fault"); return k in s?s[k]:null;},
 setItem:async(k,v)=>{ if(globalThis.__fault&&globalThis.__fault("set",k,v)) throw new Error("QuotaExceededError");
   if(globalThis.__cap!=null){const s={...(globalThis.__store||{})}; s[k]=v; const tot=Object.values(s).reduce((n,x)=>n+x.length,0); if(tot>globalThis.__cap) throw new Error("QuotaExceededError cap");}
   (globalThis.__store=globalThis.__store||{})[k]=v;},
 removeItem:async(k)=>{ if(globalThis.__fault&&globalThis.__fault("remove",k)) throw new Error("remove fault"); delete (globalThis.__store||{})[k];},
}};`);
const require = createRequire(import.meta.url);
const Q = require(join(outDir,"lib/labQueue.js"));
const R = require(join(outDir,"constants/labRanges.js"));
const U = require(join(outDir,"constants/labUnits.js"));
const I = require(join(outDir,"lib/labInterpret.js"));
const P = require(join(outDir,"lib/labParse.js"));
const S = require(join(outDir,"lib/labScanCore.js"));
const BANDS = ["neonate","infant","child","adolescent","adult"];
let seed = 20001212;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
let cases = 0; const violations = [];
const check = (c, m) => { if (!c) violations.push(m); };
const allAnalytes = R.LAB_PANELS.flatMap(p => p.analytes.map(a => ({ panel: p, a })));

// --- A: census + unverified 11 (2026-12-20: adult CEA/CA-125/CA 19-9/PSA removed)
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
  assert.equal(allAnalytes.length, 180);
  assert.deepEqual(kinds, { numeric: 123, qualitative: 41, note: 16 });
  assert.equal(maxPanel, 15);
  assert.equal(composites, 303 /* K3: K1 57 composites labelled every band */);
  assert.deepEqual(unverified.sort(), ["afp","ag-ratio","bhb","fluid-ada","globulin","il6","pth","spo2","tsat","vldl"]);
  console.log("PASS 20C-A census 22/180 (123/41/16), 10 unverified labelled, 303 composites");
}

// --- B: exhaustive range sanity + monotonicity
{
  const rank = {"critical-low":0,low:1,borderline:2,normal:3,high:4,"category-high":5,"critical-high":6};
  let combos = 0, nullRanges = 0;
  for (const { a } of allAnalytes) {
    if (a.kind !== "numeric") continue;
    for (const band of BANDS) for (const sex of ["unspecified","male","female"]) {
      combos++; cases++;
      const r = R.getRange(a, band, sex);
      if (!r) { nullRanges++; check(I.flagValue(a, band, 50) === "none", `B null-range ${a.id} must flag none`); continue; }
      check(Number.isFinite(r.low) && Number.isFinite(r.high) && r.low <= r.high, `B low<=high ${a.id} ${band} ${JSON.stringify(r)}`);
      if (r.critLow !== undefined) check(r.critLow < r.low, `B critLow<low ${a.id} ${band}`);
      if (r.borderlineLow !== undefined) check(r.borderlineLow < r.low && (r.critLow === undefined || r.borderlineLow > r.critLow), `B borderline ${a.id} ${band}`);
      if (r.catHigh !== undefined) check(r.catHigh > r.high, `B catHigh>high ${a.id} ${band}`);
      if (r.critHigh !== undefined) check(r.critHigh > r.high && (r.catHigh === undefined || r.critHigh >= r.catHigh), `B critHigh ${a.id} ${band}`);
      const pts = [r.critLow, r.borderlineLow, r.low, r.high, r.catHigh, r.critHigh].filter(x => x !== undefined && x < 9000);
      const vals = new Set([-1000, 0, 1e6]);
      for (const x of pts) { vals.add(x); vals.add(x - Math.max(1e-6, Math.abs(x) * 1e-9)); vals.add(x + Math.max(1e-6, Math.abs(x) * 1e-9)); }
      let prev = -1;
      for (const v of [...vals].sort((x, y) => x - y)) {
        const f = I.flagValue(a, band, v);
        check(f in rank, `B flag ${f} ${a.id} ${band} v=${v}`);
        if (f in rank) { check(rank[f] >= prev, `B non-monotonic ${a.id} ${band} ${sex} v=${v} ${f} after rank ${prev}`); prev = rank[f]; }
      }
      // non-finite never flags
      check(I.flagValue(a, band, NaN) === "none" && I.flagValue(a, band, Infinity) === "none", `B non-finite ${a.id}`);
    }
  }
  console.log(`PASS 20C-B exhaustive flag monotonicity (${combos} analyte-band-sex combos, ${nullRanges} null-range)`);
}

// --- C: censored guarantee
{
  const rank = {"critical-low":0,low:1,borderline:2,normal:3,high:4,"category-high":5,"critical-high":6};
  let n = 0;
  for (const { a } of allAnalytes) {
    if (a.kind !== "numeric") continue;
    for (const band of ["neonate","child","adult"]) {
      const r = R.getRange(a, band); if (!r) continue;
      const bounds = [r.critLow, r.borderlineLow, r.low, (r.low + Math.min(r.high, 9000)) / 2, r.high, r.catHigh, r.critHigh]
        .filter(x => x !== undefined && x < 9000);
      for (const b of bounds) for (const cen of ["<",">","≤","≥"]) {
        n++; cases++;
        const f = I.flagCensoredValue(a, band, b, cen);
        const d = Math.max(1, Math.abs(b));
        const trues = cen === "<" ? [b - 1e-6, b - d, b - 100 * d]
          : cen === "≤" ? [b, b - d]
          : cen === ">" ? [b + 1e-6, b + d, b + 100 * d]
          : [b, b + d];
        for (const t of trues) {
          if (f === "censored" || f === "none") continue;
          const tf = I.flagValue(a, band, t);
          if (f === "normal") check(tf === "normal", `C cens normal but true ${tf}: ${a.id} ${band} ${cen}${b} true=${t}`);
          else if (rank[f] < 3) check(rank[tf] <= rank[f], `C cens ${f} but true ${tf}: ${a.id} ${band} ${cen}${b} true=${t}`);
          else check(rank[tf] >= rank[f], `C cens ${f} but true ${tf}: ${a.id} ${band} ${cen}${b} true=${t}`);
        }
      }
    }
  }
  console.log(`PASS 20C-C censored guarantee (${n} bound cases)`);
}

// --- D: parser fuzz
{
  const alphabet = "0123456789.,+-<>≤≥=eE \tabc/%µ";
  let accepted = 0;
  for (let i = 0; i < 4000; i++) {
    cases++;
    const len = 1 + Math.floor(rnd() * 14);
    let s = ""; for (let j = 0; j < len; j++) s += alphabet[Math.floor(rnd() * alphabet.length)];
    const allowNeg = rnd() < 0.3;
    const p = P.parseLabInput(s, { allowNegative: allowNeg, ambiguousDotThousands: rnd() < 0.3 });
    if (p) {
      accepted++;
      check(Number.isFinite(p.value), `D finite ${JSON.stringify(s)}`);
      check(allowNeg || p.value >= 0, `D sign ${JSON.stringify(s)}`);
      check(!/[eE]/.test(s.trim().replace(/^[<>=≤≥]+/, "")), `D exponent accepted ${JSON.stringify(s)}`);
      if (p.censored) check(P.parseExactLabInput(s, { allowNegative: allowNeg }) === undefined, `D exact accepted censored ${JSON.stringify(s)}`);
    }
    // structured numeric strings round-trip
    const v = Math.floor(rnd() * 100000) / pick([1, 10, 100, 1000]);
    const q = P.parseLabInput(String(v));
    check(q && Math.abs(q.value - v) < 1e-9, `D roundtrip ${v}`);
  }
  // overflow digit strings refuse, never Infinity
  check(P.parseLabInput("9".repeat(400)) === null, "D 400-digit must refuse");
  check(P.parseLabInput("<" + "9".repeat(400)) === null, "D censored 400-digit must refuse");
  console.log(`PASS 20C-D parser fuzz (4000 strings, ${accepted} accepted)`);
}

// --- E: SI exhaustive + missing/unknown/overflow
{
  let altCount = 0;
  for (const { a } of allAnalytes) {
    if (a.kind !== "numeric") continue;
    for (const alt of U.ANALYTE_ALT_UNITS[a.id] ?? []) {
      altCount++; cases++;
      const primary = 37.5;
      const altVal = U.toAltUnit(primary, alt);
      const res = U.convertScannedValue(a.id, a.unit, altVal, alt.unit);
      check(res.primaryValue !== null && Math.abs(res.primaryValue - primary) < 1e-6 * primary,
        `E roundtrip ${a.id} ${alt.unit}: ${JSON.stringify(res)}`);
    }
    // missing unit
    cases++;
    const miss = U.convertScannedValue(a.id, a.unit, 5, null);
    if (U.hasUnitRisk(a.id)) check(miss.primaryValue === null, `E missing-unit risk must refuse ${a.id}`);
    else check(miss.primaryValue === 5, `E missing-unit no-risk prefills uncertain ${a.id}`);
  }
  // unknown-unit fuzz: invented units never convert
  const units = ["furlongs","mg/mL","g/mL","mol/L","IU/dL","units","per litre","ng/dLx","mmol","/mL","ppm","%w/v","kU/mL","mEq/dL"];
  for (let i = 0; i < 600; i++) {
    cases++;
    const { a } = pick(allAnalytes.filter(x => x.a.kind === "numeric"));
    const res = U.convertScannedValue(a.id, a.unit, 5, pick(units));
    check(res.primaryValue === null, `E unknown unit accepted ${a.id} ${JSON.stringify(res)}`);
  }
  // overflow / underflow conversion must refuse, never Infinity/false-0
  const ov = U.convertScannedValue("glucose", "mg/dL", 1e308, "mmol/L");
  check(ov.primaryValue === null, `E overflow glucose -> ${JSON.stringify(ov)}`);
  const ov2 = U.convertScannedValue("hba1c", "%", 1e308, "mmol/mol");
  check(ov2.primaryValue === null || Number.isFinite(ov2.primaryValue), `E hba1c overflow finite-or-null`);
  const un = U.convertScannedValue("trop-i", "ng/mL", 5e-324, "ng/L");
  check(un.primaryValue === null, `E underflow trop -> ${JSON.stringify(un)}`);
  console.log(`PASS 20C-E SI exhaustive (${altCount} alt units) + missing/unknown/overflow`);
}

// --- F: overflow/tiny shapes at prefill surfaces
{
  const elec = R.LAB_PANELS.find(p => p.analytes.some(a => a.id === "k"));
  const gluc = R.LAB_PANELS.find(p => p.analytes.some(a => a.id === "glucose"));
  const shapes = [
    [elec, "k", 1e308, "mmol/L", "<"], [elec, "k", 1e21, "mmol/L", ">"],
    [elec, "k", 1e-7, "mmol/L", "<"], [elec, "k", 1e-7, "mmol/L", null],
    [elec, "k", 5e-324, "mmol/L", ">"], [gluc, "glucose", 1e308, "mmol/L", ">"],
    [gluc, "glucose", 1e308, "mmol/L", null], [elec, "k", 999999999999999999999, "mmol/L", ">"],
  ];
  for (const [panel, id, v, unit, cen] of shapes) {
    cases++;
    const resp = { values: { [`${panel.id}:${id}`]: v }, units: { [`${panel.id}:${id}`]: unit } };
    if (cen) resp.censored = { [`${panel.id}:${id}`]: cen };
    const r = S.applyScanCore(panel, resp);
    const pre = r.prefill[id];
    if (pre !== undefined) {
      const back = P.parseLabInput(pre, { allowNegative: id === "be" });
      check(back !== null, `F prefill unparseable ${id} ${v} ${cen} -> ${JSON.stringify(pre)}`);
      check(!(back && back.value === 0 && v !== 0), `F prefill collapsed to 0 ${id} ${v} -> ${pre}`);
    } else {
      check(r.uncertain[id] === true, `F refused shape must block uncertain ${id} ${v} ${cen}`);
    }
  }
  // mergeTyped: typed tiny/huge preserved parseably or named-dropped
  for (const typed of ["0.0000001", "1000000000000000000000", "<0.0000001", "5.5"]) {
    cases++;
    const m = S.mergeTypedIntoPrefill(elec, {}, { k: typed }, {});
    if (m.prefill.k !== undefined)
      check(P.parseLabInput(m.prefill.k) !== null, `F mergeTyped unparseable ${typed} -> ${m.prefill.k}`);
    else check(m.droppedMalformed.length === 1, `F mergeTyped silent drop ${typed}`);
  }
  // conflict pick + unit cycle never write exponent/Infinity/false-0
  for (const [reading, id, idx] of [["<0.001","glucose",0],[">1000000000000000000000","glucose",0],["9".repeat(400),"glucose",0],["0.001","glucose",0]]) {
    cases++;
    const picked = U.conflictPickValue(reading, id, idx);
    check(!/Infinity|e\+|e-/.test(picked), `F conflictPick ${reading.slice(0,20)} -> ${picked}`);
    // parseable, or the impossible reading verbatim (grid validation
    // blocks visibly) — never a silently cleared/falsified field
    if (picked) check(P.parseLabInput(picked) !== null || picked === reading, `F conflictPick unparseable ${picked}`);
  }
  const cyc = P.cycleUnitValue("glucose", "0.001", -1);
  check(!cyc || cyc.refused || (cyc.shown !== "0" && P.parseLabInput(cyc.shown) !== null), `F cycle collapse ${JSON.stringify(cyc)}`);
  console.log("PASS 20C-F overflow/tiny prefill shapes");
}

// --- G: concurrent queue ops (enqueue/remove/purge/load) under faults+quota
{
  const QUEUE = "lab_scan_queue_v1";
  const scan = (id, ts, ch) => ({ id, ts, panelId: "cbc", band: "child", sex: "unspecified", images: [`data:image/jpeg;base64,${ch.repeat(400)}`] });
  for (let trial = 0; trial < 300; trial++) {
    cases++;
    const now = Date.now();
    const keep = scan("keep" + trial, now - 1000, "K"), drop = scan("drop" + trial, now - 2000, "D");
    globalThis.__store = { [QUEUE]: JSON.stringify([keep, drop]) };
    globalThis.__cap = rnd() < 0.4 ? 1200 + Math.floor(rnd() * 3000) : null;
    const failAt = rnd() < 0.5 ? -1 : Math.floor(rnd() * 8);
    let ops = 0;
    globalThis.__fault = () => ops++ === failAt;
    const enq = () => Q.enqueueScanChecked({ panelId: "cbc", band: "child", sex: "unspecified", images: [`data:image/jpeg;base64,${"E".repeat(400)}`] });
    const fns = [enq, enq, () => Q.removeQueuedScan(drop.id), () => Q.purgeDroppedQueue(), () => Q.loadQueueResult()];
    const order = [...fns].sort(() => rnd() - 0.5);
    const results = await Promise.all(order.map(f => f().catch(e => ({ threw: e.message }))));
    globalThis.__fault = null; globalThis.__cap = null;
    const raw = JSON.stringify(globalThis.__store);
    // keep was never asked to be removed: must survive raw somewhere
    check(raw.includes("keep" + trial), `G${trial} keep lost failAt=${failAt}`);
    const enqOk = results.filter(r => r && r.ok === true && "queue" in r).length;
    const load = await Q.loadQueueResult();
    check(!load.loadFailed, `G${trial} queue loadFailed after ops`);
    if (enqOk > 0) check(load.items.length >= 1 || raw.includes("E".repeat(50)), `G${trial} enqueue ok but nothing on device`);
  }
  console.log("PASS 20C-G concurrent enqueue/remove/purge/load (300 cases)");
}

if (violations.length) {
  console.error(`FAIL 20C ${violations.length} violations:\n` + violations.slice(0, 30).join("\n"));
  process.exit(1);
}
console.log(`\n7/7 pass (${cases} probe cases, 0 violations)`);
