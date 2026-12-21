/**
 * Loop 23C (labs/Lab Scan) — reaudit-loop22-3 M1 structural fix:
 * zero-leading comma-thousands ("0,500" -> 500, "01,500" -> 1500)
 * read decimal-comma values 1000x in BOTH parsers. A thousands
 * first group never starts with 0 (same rule fix22 applied to the
 * dot form), so the thousands-comma alternative now requires a
 * first group [1-9]\d{0,2}: typed zero-leading single comma falls
 * through to decimal-comma ("0,500" -> 0.5, consistent with
 * "0,50"), voice refuses (no decimal-comma grammar there — safe
 * direction), multi-group / comma+dot-tail zero-leading forms
 * refuse in both.
 * Hunt beyond reaudit-22's 709,220 cases: exhaustive zero-leading
 * heads (pad x base) x all 1000 tails x censor x sign x ambiguous
 * opts typed; same heads x tails x sign-word x opts voice; legit
 * thousands preservation (all 999 first groups x tails typed,
 * voice subset, multi-group, decimal tail); neighbour consistency
 * (fraction lengths 1/2/4/5), multi-group/dot-tail/exotic-separator
 * refusals, genuine-zero + underflow interaction, downstream
 * conflict/cycle/merge/applyScan/exact/range-bound per analyte.
 * Invariant: a comma form whose first group starts with 0 is NEVER
 * read as thousands — typed it is the decimal-comma value or a
 * refusal, voice always a refusal; legit [1-9]-head thousands
 * unchanged.
 * Run: TMPDIR=~/workspace/.tmp-fix23c node tests/audit-loop23c.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop23c-"));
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
let cases = 0, viol = 0;
const violations = [];
const check = (c, m) => { if (!c) { viol++; if (violations.length < 40) violations.push(m); } };
const all = R.LAB_PANELS.flatMap(p => p.analytes.map(a => ({ panel: p, a })));
const numeric = all.filter(x => x.a.kind === "numeric");
const seen = new Set();
const uniq = numeric.filter(({ a }) => !seen.has(a.id) && seen.add(a.id));
const gridOpts = id => ({ allowNegative: id === "be", ambiguousDotThousands: P.isAmbiguousDotThousands(id) });

// zero-leading heads: 1-4 leading zeros x base (incl. empty = all-zero head)
const zeroHeads = [];
for (let z = 1; z <= 4; z++)
  for (const base of ["", "1", "2", "9", "10", "99", "100", "123", "999"])
    zeroHeads.push("0".repeat(z) + base);
const tails3 = [];
for (let t = 0; t <= 999; t++) tails3.push(String(t).padStart(3, "0"));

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
  console.log("PASS 23C-A census 22/180 (123/41/16), 10 unverified labelled, 303 composites");
}

// --- B: typed zero-leading single comma = decimal-comma, exhaustive
{
  for (const head of zeroHeads) for (const tail of tails3)
    for (const cen of ["", "<", ">"]) for (const sign of ["", "+", "-"])
      for (const amb of [false, true]) {
        cases++;
        const s = `${cen}${sign}${head},${tail}`;
        const p = P.parseLabInput(s, { allowNegative: true, ambiguousDotThousands: amb });
        const want = Number(`${sign}${head}.${tail}`);
        check(p !== null && p.value === want && p.censored === (cen || null),
          `B typed ${s} amb=${amb} -> ${JSON.stringify(p)} want ${want}`);
      }
  // remaining censors + spaced censor + no-allowNegative refusal
  for (const head of zeroHeads) for (const tail of ["000", "001", "500", "999"])
    for (const cen of ["≤", "≥", "<=", ">=", "< ", "≤ "]) {
      cases++;
      const p = P.parseLabInput(`${cen}${head},${tail}`, {});
      const wantCen = cen.trim() === "<=" ? "≤" : cen.trim() === ">=" ? "≥" : cen.trim();
      check(p !== null && p.value === Number(`${head}.${tail}`) && p.censored === wantCen,
        `B censor ${cen}${head},${tail} -> ${JSON.stringify(p)}`);
    }
  for (const s of ["-0,500", "-01,500", "<-0,001"]) {
    cases++;
    check(P.parseLabInput(s, {}) === null, `B negative no-allow ${s}`);
    cases++;
    check(P.parseLabInput(s, { allowNegative: true })?.value === Number(s.replace(/[<,]/g, m => m === "," ? "." : "")), `B negative allow ${s}`);
  }
  console.log("PASS 23C-B typed zero-leading comma = decimal-comma (exhaustive)");
}

// --- C: voice zero-leading comma always refuses, exhaustive
{
  for (const head of zeroHeads) for (const tail of tails3)
    for (const sign of ["", "minus ", "negative ", "-"])
      for (const amb of [false, true]) {
        cases++;
        const s = `${sign}${head},${tail}`;
        check(V.parseSpokenNumber(s, { ambiguousDotThousands: amb }) === null,
          `C voice ${s} amb=${amb} -> ${V.parseSpokenNumber(s, { ambiguousDotThousands: amb })}`);
      }
  console.log("PASS 23C-C voice zero-leading comma refused (exhaustive)");
}

// --- D: legit thousands preserved ([1-9] first group), typed + voice
{
  const tailSample = tails3.filter((_, i) => i % 7 === 0).concat(["000", "001", "500", "999"]);
  for (let h = 1; h <= 999; h++) for (const tail of tailSample) {
    cases++;
    const s = `${h},${tail}`;
    const p = P.parseLabInput(s, { ambiguousDotThousands: true });
    check(p !== null && p.value === h * 1000 + Number(tail), `D typed legit ${s} -> ${JSON.stringify(p)}`);
  }
  for (let h = 1; h <= 999; h += 3) for (const tail of tailSample) {
    cases++;
    const s = `${h},${tail}`;
    check(V.parseSpokenNumber(s, { ambiguousDotThousands: true }) === h * 1000 + Number(tail),
      `D voice legit ${s} -> ${V.parseSpokenNumber(s)}`);
  }
  // multi-group + decimal tail, legit head
  for (const [s, want] of [["1,000,000", 1000000], ["13,200", 13200], ["1,500.5", 1500.5],
    ["1,500.500", 1500.5], ["999,999,999", 999999999], ["<1,500", 1500], ["+1,500", 1500]]) {
    cases++;
    check(P.parseLabInput(s, { ambiguousDotThousands: true })?.value === want, `D typed multi ${s}`);
  }
  for (const [s, want] of [["1,000,000", 1000000], ["13,200", 13200], ["1,500.5", 1500.5], ["minus 1,500", -1500]]) {
    cases++;
    check(V.parseSpokenNumber(s, { ambiguousDotThousands: true }) === want, `D voice multi ${s}`);
  }
  // voice ambiguous-dot interaction unchanged: comma-stripped x.000 refuses
  for (const s of ["1,500.000", "001,500.000", "01,500.500", "0,012.345"]) {
    cases++;
    check(V.parseSpokenNumber(s, { ambiguousDotThousands: true }) === null, `D voice amb-dot ${s}`);
  }
  // general comma ambiguity (reaudit-3 L4, accepted design) unchanged
  cases++;
  check(P.parseLabInput("5,900")?.value === 5900, "D accepted 5,900 thousands");
  console.log("PASS 23C-D legit thousands preserved typed+voice");
}

// --- E: neighbour consistency + malformed zero-leading forms refuse
{
  // fraction lengths 1/2/4/5 agree with the 3-digit decimal reading
  for (const head of zeroHeads) for (const frac of ["5", "50", "5000", "50000", "1", "10", "1000", "0010", "999", "9990"]) {
    cases++;
    const p = P.parseLabInput(`${head},${frac}`, {});
    check(p !== null && p.value === Number(`${head}.${frac}`), `E neighbour ${head},${frac} -> ${JSON.stringify(p)}`);
  }
  // multi-group / comma+dot-tail zero-leading: refuse typed AND voice
  const bad = [];
  for (const head of zeroHeads) {
    bad.push(`${head},500,000`, `${head},000,500`, `${head},500.5`, `${head},500.500`, `${head},500.000`);
  }
  bad.push("0,500,000.5", "01,500,000", "0 500", "0'500", "0_500", "0.500.000",
    "0,50,0", "0,,500", ",500", "0,", "0,500abc", "0,500.5.5");
  for (const s of bad) {
    cases += 2;
    check(P.parseLabInput(s, { allowNegative: true, ambiguousDotThousands: true }) === null, `E typed refuse ${s} -> ${JSON.stringify(P.parseLabInput(s, { allowNegative: true }))}`);
    check(V.parseSpokenNumber(s, { ambiguousDotThousands: true }) === null, `E voice refuse ${s}`);
  }
  // genuine zero comma + underflow interaction (loop22 M1 preserved)
  for (const s of ["0,000", "00,000", "<0,000", "000,000"]) {
    cases++;
    check(P.parseLabInput(s, {})?.value === 0, `E genuine zero ${s}`);
  }
  for (const z of [323, 324, 330, 400]) for (const d of ["1", "5"]) {
    cases++;
    const p = P.parseLabInput("0," + "0".repeat(z) + d, {});
    check(p === null || p.value !== 0, `E comma underflow z=${z} d=${d} -> ${JSON.stringify(p)}`);
  }
  // overflow legit thousands refuse (Infinity never confirmable)
  for (const s of ["999,".repeat(120) + "999", "1," + "000,".repeat(120) + "000"]) {
    cases += 2;
    check(P.parseLabInput(s, {}) === null, "E typed overflow thousands");
    check(V.parseSpokenNumber(s) === null, "E voice overflow thousands");
  }
  console.log("PASS 23C-E neighbours consistent, malformed zero-leading refused");
}

// --- F: downstream per analyte — merge/cycle/conflict/apply/exact/bound
{
  const shapes = [["0,500", 0.5], ["0,001", 0.001], ["01,500", 1.5], ["00,250", 0.25],
    ["<0,500", 0.5], [">0,001", 0.001], ["000,999", 0.999], ["09,500", 9.5]];
  for (const { panel, a } of uniq) for (const [s, want] of shapes) {
    cases++;
    const p = P.parseLabInput(s, gridOpts(a.id));
    check(p !== null && p.value === want, `F parse ${a.id} ${s} -> ${JSON.stringify(p)}`);
    // conflict chip verbatim -> grid parse is the decimal value, never 1000x
    const alts = U.ANALYTE_ALT_UNITS[a.id] ?? [];
    for (let idx = -1; idx < alts.length; idx++) {
      cases++;
      const picked = U.conflictPickValue(s, a.id, idx);
      const back = P.parseLabInput(picked, gridOpts(a.id));
      check(back !== null && back.value === want, `F conflict ${a.id} idx=${idx} ${s} -> ${picked}`);
    }
    // cycle: refused only when decimal implausible; else shown is the
    // decimal converted (within display rounding), never thousands-derived
    if (alts.length) {
      cases++;
      const r = P.cycleUnitValue(a.id, s, -1);
      if (r && "refused" in r) {
        check(P.plausibilityError(a.id, want) !== null, `F cycle refused-but-plausible ${a.id} ${s}`);
      } else {
        const shown = r ? P.parseLabInput(r.shown, gridOpts(a.id)) : null;
        const expectAlt = want * alts[0].factor;
        const tol = Math.pow(10, -alts[0].decimals) + Math.abs(expectAlt) * 1e-9 + 1e-12;
        check(shown !== null && Math.abs(shown.value - expectAlt) <= tol,
          `F cycle ${a.id} ${s} -> ${r?.shown} expectAlt ${expectAlt}`);
      }
    }
    // applyScanCore string reading: prefill decimal or blocked, never 1000x
    cases++;
    const applied = S.applyScanCore(panel, { values: { [`${panel.id}:${a.id}`]: s } });
    const pre = applied.prefill[a.id];
    if (pre !== undefined) {
      const back = P.parseLabInput(pre, gridOpts(a.id));
      check(back !== null && back.value === want, `F apply ${a.id} ${s} -> ${pre}`);
    } else {
      check(applied.uncertain[a.id] === true || applied.rejectedNotes.length + applied.droppedNotes.length > 0,
        `F apply absent-unmarked ${a.id} ${s}`);
    }
  }
  // merge typed per panel: prefill is decimal value; incoming verbatim grid-decimal
  for (const panel of R.LAB_PANELS) for (const [s, want] of shapes) {
    const typed = {}, incoming = {};
    for (const a of panel.analytes) if (a.kind === "numeric") { typed[a.id] = s; incoming[a.id] = s; }
    const m1 = S.mergeTypedIntoPrefill(panel, {}, typed, {});
    const m2 = S.mergeTypedIntoPrefill(panel, incoming, {}, {});
    for (const a of panel.analytes) if (a.kind === "numeric") {
      cases += 2;
      const back1 = m1.prefill[a.id] === undefined ? null : P.parseLabInput(m1.prefill[a.id], gridOpts(a.id));
      check(back1 !== null && back1.value === want, `F merge typed ${panel.id}/${a.id} ${s} -> ${m1.prefill[a.id]}`);
      const back2 = m2.prefill[a.id] === undefined ? null : P.parseLabInput(m2.prefill[a.id], gridOpts(a.id));
      check(back2 !== null && back2.value === want, `F merge incoming ${panel.id}/${a.id} ${s} -> ${m2.prefill[a.id]}`);
    }
  }
  // exact / range-bound wrappers inherit decimal reading; censored refused
  for (const [s, want] of shapes) {
    cases += 2;
    if (s.startsWith("<") || s.startsWith(">")) {
      check(P.parseExactLabInput(s, { allowNegative: true }) === undefined, `F exact censored ${s}`);
      check(P.parseRangeBound(s) === undefined, `F bound censored ${s}`);
    } else {
      check(P.parseExactLabInput(s, { allowNegative: true }) === want, `F exact ${s}`);
      check(P.parseRangeBound(s) === want, `F bound ${s}`);
    }
  }
  // reaudit-22 named examples, exact
  cases += 6;
  check(P.parseLabInput("0,500")?.value === 0.5, "F named 0,500");
  check(P.parseLabInput("<0,500")?.value === 0.5 && P.parseLabInput("<0,500")?.censored === "<", "F named <0,500");
  check(P.parseLabInput("0,001")?.value === 0.001, "F named 0,001");
  check(P.parseLabInput("01,500")?.value === 1.5, "F named 01,500");
  check(V.parseSpokenNumber("0,500") === null, "F named voice 0,500");
  check(V.parseSpokenNumber("0,500", { ambiguousDotThousands: true }) === null, "F named voice amb 0,500");
  const cyc = P.cycleUnitValue("glucose", "0,500", -1);
  cases++;
  check(cyc !== null && !("refused" in cyc) && Math.abs(P.parseLabInput(cyc.shown).value - 0.5 * 0.0555) <= 0.1,
    `F cycle glucose 0,500 -> ${JSON.stringify(cyc)}`);
  console.log("PASS 23C-F downstream decimal everywhere, never 1000x");
}

console.log(`loop23c cases=${cases} violations=${viol}`);
if (viol) { console.error(violations.join("\n")); process.exit(1); }
assert.ok(cases > 709220, `hunt must exceed reaudit-22 709220, got ${cases}`);
console.log(`PASS audit-loop23c all (${cases} cases, 0 violations)`);
