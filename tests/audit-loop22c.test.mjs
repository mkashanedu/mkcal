/**
 * Loop 22C (labs/Lab Scan) — reaudit-loop21-3 M1/m1 structural fix:
 * parser-level underflow (typed string with >=324 decimal places
 * underflows inside Number() itself, so conversion guards saw a
 * genuine 0 and "<0"/"0" was confirmable) + leading-zero bypass of
 * the ambiguous dot-thousands rule in typed and voice parsers.
 * Hunt beyond reaudit-21's 370,246 cases: exhaustive per-analyte
 * tiny-string shapes (censor x sign x decimal-comma x leading-zero
 * integer x digit x depth), leading-zero ambiguous shapes (pad x
 * base x fraction x sign x censor x opts, typed + voice), downstream
 * conflict/cycle/merge surfaces, genuine-zero + subnormal-boundary
 * preservation, grid-format random-bit round-trip.
 * Invariants: a parsed 0 must come from an all-zero digit string;
 * an ambiguous x.xxx / x.000 shape (integer part >= 1, any leading
 * zeros) must refuse; downstream surfaces never emit a parseable
 * false 0 — they refuse / named-drop / keep the reading verbatim
 * (grid-blocked). Genuine zeros and 0.xxx decimals still parse.
 * Run: TMPDIR=~/workspace/.tmp-fix22c node tests/audit-loop22c.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop22c-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/labRanges.ts", "constants/labUnits.ts", "lib/labParse.ts",
  "lib/labScanCore.ts", "lib/labVoice.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = require(join(outDir, "constants/labRanges.js"));
const U = require(join(outDir, "constants/labUnits.js"));
const P = require(join(outDir, "lib/labParse.js"));
const S = require(join(outDir, "lib/labScanCore.js"));
const V = require(join(outDir, "lib/labVoice.js"));
const BANDS = ["neonate", "infant", "child", "adolescent", "adult"];
let seed = 22001212;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
let cases = 0, viol = 0;
const violations = [];
const check = (c, m) => { if (!c) { viol++; if (violations.length < 40) violations.push(m); } };
const all = R.LAB_PANELS.flatMap(p => p.analytes.map(a => ({ panel: p, a })));
const numeric = all.filter(x => x.a.kind === "numeric");
const seen = new Set();
const uniq = numeric.filter(({ a }) => !seen.has(a.id) && seen.add(a.id));
const gridOpts = id => ({ allowNegative: id === "be", ambiguousDotThousands: P.isAmbiguousDotThousands(id) });
const tiny = (zeros, digit) => "0." + "0".repeat(zeros) + digit;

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
  console.log("PASS 22C-A census 22/180 (123/41/16), 10 unverified labelled, 303 composites");
}

// --- B: parser underflow, exhaustive per unique numeric analyte
{
  const depths = [];
  for (let z = 320; z <= 340; z++) depths.push(z);
  depths.push(345, 350, 360, 380, 400, 450, 500);
  const forms = [
    (z, d) => tiny(z, d),                                   // 0.000...d
    (z, d) => "." + "0".repeat(z) + d,                      // .000...d
    (z, d) => "00." + "0".repeat(z) + d,                    // leading-zero integer
    (z, d) => "0," + "0".repeat(z) + d,                     // decimal comma
  ];
  const censors = ["", "<", ">", "≤", "≥"];
  for (const { a } of uniq) for (const z of depths) for (const d of ["1", "2", "5", "9"])
    for (const cen of censors) for (const f of forms) {
      cases++;
      const s = cen + f(z, d);
      const p = P.parseLabInput(s, gridOpts(a.id));
      // Mathematically nonzero: either refused, or a nonzero subnormal.
      check(p === null || p.value !== 0, `B false-0 ${a.id} ${cen}zeros=${z} d=${d} -> ${JSON.stringify(p)}`);
      if (p && cen) check(p.censored === cen, `B censor ${a.id} ${s.slice(0, 12)}`);
    }
  // signed / spaced / trailing-zero / multi-digit-tail variants
  const variants = [
    "-" + tiny(324, "5"), "+" + tiny(324, "5"), "< " + tiny(324, "5"),
    "<= " + tiny(330, "1"), ">= " + tiny(400, "9"), tiny(324, "5") + "0".repeat(50),
    "0." + "0".repeat(324) + "12345", "-0," + "0".repeat(324) + "5",
    "000." + "0".repeat(324) + "5", "<-0." + "0".repeat(324) + "5",
  ];
  for (const s of variants) for (const opts of [{}, { allowNegative: true }, { ambiguousDotThousands: true }, { allowNegative: true, ambiguousDotThousands: true }]) {
    cases++;
    const p = P.parseLabInput(s, opts);
    check(p === null || p.value !== 0, `B variant false-0 ${s.slice(0, 16)}… ${JSON.stringify(opts)} -> ${JSON.stringify(p)}`);
  }
  // exact/calc/range-bound wrappers inherit the refusal
  for (const s of [tiny(324, "5"), "<" + tiny(324, "5"), "0001.000", tiny(400, "1")]) {
    cases += 2;
    check(P.parseExactLabInput(s, { allowNegative: true }) === undefined, `B parseExact ${s.slice(0, 12)}`);
    check(P.parseRangeBound(s) === undefined, `B parseRangeBound ${s.slice(0, 12)}`);
  }
  console.log("PASS 22C-B parser underflow refused per-analyte (all censor/form/depth)");
}

// --- C: leading-zero ambiguous dot, typed + voice exhaustive
{
  const intParts = ["0", "00", "000", "0000"];
  for (let pad = 0; pad <= 6; pad++)
    for (const base of ["1", "9", "10", "12", "99", "100", "123", "1000"])
      intParts.push("0".repeat(pad) + base);
  const fracs = [];
  for (let f = 0; f <= 999; f += 7) fracs.push(String(f).padStart(3, "0"));
  fracs.push("000", "500", "999", "001");
  for (const ip of intParts) for (const fr of fracs)
    for (const sign of ["", "+", "-"]) for (const cen of ["", "<"])
      for (const amb of [true, false]) {
        cases++;
        const s = `${cen}${sign}${ip}.${fr}`;
        const intVal = Number(ip);
        const mustRefuse = intVal >= 1 && (fr === "000" || amb);
        const p = P.parseLabInput(s, { allowNegative: true, ambiguousDotThousands: amb });
        if (mustRefuse) check(p === null, `C typed ambiguous ${s} amb=${amb} -> ${JSON.stringify(p)}`);
        else check(p !== null && p.value === Number(`${sign}${ip}.${fr}`), `C typed legit ${s} amb=${amb} -> ${JSON.stringify(p)}`);
      }
  for (const ip of intParts) for (const fr of fracs) for (const amb of [true, false]) {
    cases++;
    const s = `${ip}.${fr}`;
    const mustRefuse = Number(ip) >= 1 && (fr === "000" || amb);
    const v = V.parseSpokenNumber(s, { ambiguousDotThousands: amb });
    if (mustRefuse) check(v === null, `C voice ambiguous ${s} amb=${amb} -> ${v}`);
    else check(v === Number(s), `C voice legit ${s} amb=${amb} -> ${v}`);
  }
  // voice sign-word + thousands-comma leading-zero forms (safe refusal)
  for (const s of ["minus 012.345", "negative 0001.000", "001,500.000", "01,500.500", "0,012.345"]) {
    cases++;
    check(V.parseSpokenNumber(s, { ambiguousDotThousands: true }) === null, `C voice form ${s}`);
  }
  console.log("PASS 22C-C leading-zero ambiguous dot refused typed+voice, 0.xxx legit");
}

// --- D: downstream conflict / cycle / merge never emit parseable false 0
{
  const shapes = [];
  for (const z of [324, 330, 400]) for (const d of ["1", "5"])
    for (const cen of ["", "<", ">", "≤", "≥"])
      shapes.push(cen + tiny(z, d), cen + "00." + "0".repeat(z) + d);
  for (const { a } of uniq) {
    const alts = U.ANALYTE_ALT_UNITS[a.id] ?? [];
    for (let idx = -1; idx < alts.length; idx++) for (const s of shapes) {
      cases++;
      const picked = U.conflictPickValue(s, a.id, idx);
      const back = P.parseLabInput(picked, gridOpts(a.id));
      check(back === null || back.value !== 0, `D conflict false-0 ${a.id} idx=${idx} ${s.slice(0, 10)}… -> ${picked.slice(0, 20)}`);
      check(picked === s || back === null || back.value !== 0, `D conflict rewritten ${a.id} -> ${picked.slice(0, 20)}`);
    }
    if (alts.length) for (let cur = -1; cur < alts.length; cur++) for (const s of shapes) {
      cases++;
      const r = P.cycleUnitValue(a.id, s, cur);
      check(r !== null && "refused" in r, `D cycle not refused ${a.id} cur=${cur} ${s.slice(0, 10)}… -> ${JSON.stringify(r)?.slice(0, 40)}`);
    }
  }
  // leading-zero ambiguous through cycle (ambiguous analytes with alts)
  for (const id of ["chol", "tg", "hdl", "ldl", "vldl", "fibrinogen"]) {
    cases += 3;
    check("refused" in (P.cycleUnitValue(id, "012.345", -1) ?? {}), `D cycle leading-zero amb ${id}`);
    check("refused" in (P.cycleUnitValue(id, "0001.000", -1) ?? {}), `D cycle leading-zero .000 ${id}`);
    const ok = P.cycleUnitValue(id, "000.500", -1);
    check(ok !== null && !("refused" in ok), `D cycle legit 000.500 ${id} -> ${JSON.stringify(ok)}`);
  }
  // merge typed: tiny typed values named-dropped per panel; incoming
  // tiny prefill stays verbatim + grid-blocked, never re-emitted "0"
  for (const panel of R.LAB_PANELS) for (const s of shapes.slice(0, 20)) {
    const typed = {}, incoming = {};
    for (const a of panel.analytes) if (a.kind === "numeric") { typed[a.id] = s; incoming[a.id] = s; }
    const m1 = S.mergeTypedIntoPrefill(panel, {}, typed, {});
    const m2 = S.mergeTypedIntoPrefill(panel, incoming, {}, {});
    for (const a of panel.analytes) if (a.kind === "numeric") {
      cases += 2;
      check(m1.prefill[a.id] === undefined && m1.droppedMalformed.includes(a.name),
        `D merge typed ${panel.id}/${a.id} ${s.slice(0, 10)}… -> ${m1.prefill[a.id]?.slice(0, 20)} dropped=${m1.droppedMalformed.includes(a.name)}`);
      const inc = m2.prefill[a.id];
      const back = inc === undefined ? null : P.parseLabInput(inc, gridOpts(a.id));
      check(back === null || back.value !== 0, `D merge incoming false-0 ${panel.id}/${a.id} -> ${inc?.slice(0, 20)}`);
    }
  }
  console.log("PASS 22C-D conflict/cycle/merge refuse-or-verbatim, never false 0");
}

// --- E: genuine zero + subnormal boundary preserved (no over-refusal)
{
  const zeros = ["0", "<0", ">0", "0.0", "0.000", "00.000", "<0.000", "0,000", ".0", "000"];
  for (const s of zeros) for (const amb of [true, false]) {
    cases++;
    const p = P.parseLabInput(s, { ambiguousDotThousands: amb });
    check(p !== null && p.value === 0, `E genuine zero ${s} amb=${amb} -> ${JSON.stringify(p)}`);
  }
  cases += 6;
  check(P.parseLabInput("-0", { allowNegative: true })?.value === 0, "E -0 be");
  check(P.parseLabInput("000.500", { ambiguousDotThousands: true })?.value === 0.5, "E 000.500 amb legit");
  check(P.parseLabInput("0.500", { ambiguousDotThousands: true })?.value === 0.5, "E 0.500 amb legit");
  check(V.parseSpokenNumber("000.500", { ambiguousDotThousands: true }) === 0.5, "E voice 000.500");
  check(V.parseSpokenNumber("zero") === 0 && V.parseSpokenNumber("0.000") === 0, "E voice zero");
  const sub = P.parseLabInput(tiny(323, "5"), {});
  check(sub !== null && sub.value === 5e-324, `E subnormal boundary 5e-324 -> ${sub?.value}`);
  const sub2 = P.parseLabInput("0." + "0".repeat(322) + "5", {});
  check(sub2 !== null && sub2.value !== 0, `E 5e-323 nonzero -> ${sub2?.value}`);
  // conflict pick of genuine zero + subnormal stays exact/nonzero
  for (const [s, id, idx] of [["0", "glucose", 0], ["<0", "glucose", 0], ["0.000", "k", -1], [tiny(323, "5"), "glucose", -1], ["<" + tiny(323, "5"), "trop-i", 0]]) {
    cases++;
    const picked = U.conflictPickValue(s, id, idx);
    const back = P.parseLabInput(picked, gridOpts(id));
    check(back !== null && (s.includes("5") && s.length > 10 ? back.value !== 0 : back.value === 0),
      `E conflict boundary ${id} ${s.slice(0, 10)}… -> ${picked.slice(0, 24)}`);
  }
  // voice tiny digit + word forms refuse; unicode/exponent typed refuse
  const voiceTiny = [tiny(324, "5"), "minus " + tiny(324, "5"),
    "zero point " + "zero ".repeat(330) + "one",
    "zero point " + "zero ".repeat(400) + "five"];
  for (const s of voiceTiny) { cases++; check(V.parseSpokenNumber(s) === null, `E voice tiny ${s.slice(0, 20)}…`); }
  for (const s of ["1e-400", "0x0", "٥", "５", "−5", "0." + "0".repeat(324) + "٥"]) {
    cases++;
    check(P.parseLabInput(s, { allowNegative: true }) === null, `E typed exotic refuse ${JSON.stringify(s.slice(0, 14))}`);
  }
  console.log("PASS 22C-E genuine zero/subnormal preserved, exotic forms refused");
}

// --- F: grid-format random-bit round-trip under real grid opts
{
  const ids = ["wbc", "chol", "glucose", "be", "k", "plt"];
  const dv = new DataView(new ArrayBuffer(8));
  for (let i = 0; i < 15000; i++) {
    dv.setUint32(0, Math.floor(rnd() * 4294967296));
    dv.setUint32(4, Math.floor(rnd() * 4294967296));
    const v = dv.getFloat64(0);
    if (!Number.isFinite(v)) continue;
    for (const id of ids) {
      cases++;
      const s = U.formatGridDecimal(v, id);
      const back = s === null ? null : P.parseLabInput(s, { allowNegative: true, ambiguousDotThousands: P.isAmbiguousDotThousands(id) });
      check(s !== null && back !== null && back.value === v, `F grid roundtrip ${id} ${v} -> ${s?.slice(0, 24)}`);
    }
  }
  cases += 2;
  check(U.formatGridDecimal(12.345, "wbc") === "12.3450", "F wbc pad");
  check(U.formatGridDecimal(1, "glucose") === "1", "F plain 1");
  console.log("PASS 22C-F formatGridDecimal exact/grid-safe (random bits)");
}

console.log(`loop22c cases=${cases} violations=${viol}`);
if (viol) { console.error(violations.join("\n")); process.exit(1); }
assert.ok(cases > 370246, `hunt must exceed reaudit-21 370246, got ${cases}`);
console.log(`PASS audit-loop22c all (${cases} cases, 0 violations)`);
