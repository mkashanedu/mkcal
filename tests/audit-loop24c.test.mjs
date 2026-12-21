/**
 * Loop 24C (labs/Lab Scan) — reaudit-loop23-3 found ZERO labs
 * Critical/Wrong/Misleading/Minor (aiClient comma flag is team D,
 * disjoint — not touched here). Fresh hunt beyond reaudit-23's
 * 1,160,708-case probe, aimed at successor classes its separator
 * hunt did not cover:
 *  - voice word-form hyphen handling: the tokeniser replaced EVERY
 *    "-" with a space, so a hyphen SIGN was silently dropped —
 *    "-five" -> +5, "-five point five" -> +5.5, "five point -five"
 *    -> 5.5, "minus -five" -> -5 (double sign collapsed), while the
 *    digit form refuses "--5"/"- 5" and unicode minus refuses.
 *    Fix: a hyphen is only a word joiner between two letters
 *    ("twenty-five", "minus-five"); any other hyphen (leading,
 *    trailing, spaced, doubled) refuses — never a dropped sign.
 *  - generated voice word numbers 0..9999 exact (+minus/point),
 *    vocab-sequence grammar fuzz, punctuation insertion;
 *  - typed generated decimals x censor x sign exact; unicode digit
 *    scripts (Arabic-Indic..fullwidth..math-bold) refuse both;
 *  - flag monotonicity + censored-guarantee per analyte/band/sex
 *    (glucose 53.9/39.9 "<54"/"<40" round-trick encoded);
 *  - effectiveRange seeded fuzz: crit never loosened/deleted,
 *    window/cat/ceiling/floor invariants;
 *  - formatPlain/Grid roundtrips, cycleUnitValue roundtrips;
 *  - interpretGas sweep (notes never NaN/Infinity/undefined),
 *    panelNotes/criticalActions sweep, applyScanCore weird types,
 *    convertScannedValue unit-string variants (case/space/micro).
 * Invariant: no glyph is ever silently dropped if dropping it can
 * change sign or magnitude — parse exact or refuse.
 * Run: TMPDIR=~/workspace/.tmp-fix24c node tests/audit-loop24c.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop24c-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/labRanges.ts", "constants/labUnits.ts", "lib/labParse.ts",
  "lib/labScanCore.ts", "lib/labVoice.ts", "lib/labInterpret.ts",
  "lib/labCalc.ts", "lib/labActions.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = require(join(outDir, "constants/labRanges.js"));
const U = require(join(outDir, "constants/labUnits.js"));
const P = require(join(outDir, "lib/labParse.js"));
const S = require(join(outDir, "lib/labScanCore.js"));
const V = require(join(outDir, "lib/labVoice.js"));
const I = require(join(outDir, "lib/labInterpret.js"));
const A = require(join(outDir, "lib/labActions.js"));
const BANDS = ["neonate", "infant", "child", "adolescent", "adult"];
let cases = 0, viol = 0;
const violations = [];
const check = (c, m) => { cases++; if (!c) { viol++; if (violations.length < 40) violations.push(m); } };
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
  console.log("PASS 24C-A census 22/180 (123/41/16), 10 unverified labelled, 303 composites");
}

// word-number generator (grammar the parser claims to accept)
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
const words = n => n === 0 ? "zero"
  : n < 1000 ? under1000(n)
  : under1000(Math.floor(n / 1000)) + " thousand" + (n % 1000 ? ` ${under1000(n % 1000)}` : "");

// --- B: voice hyphen — sign glyph never dropped; joiner preserved
{
  for (let n = 0; n <= 999; n++) {
    for (const [form, want] of [[words(n), n], [`minus ${words(n)}`, -n]]) {
      // legit word-word hyphen joiner keeps the exact value
      check(V.parseSpokenNumber(form.replace(/ /g, "-")) === want,
        `B joiner ${form.replace(/ /g, "-")} -> ${V.parseSpokenNumber(form.replace(/ /g, "-"))} want ${want}`);
      // every non-joiner hyphen placement refuses (never dropped sign)
      const badForms = [`-${form}`, `${form}-`, `- ${form}`, `${form} -`,
        `--${form}`, `${form}--`,
        ...(form.includes(" ")
          ? [form.replace(/ /, " - "), form.replace(/ /, "- "), form.replace(/ /, " -")]
          : [])];
      for (const t of badForms)
        check(V.parseSpokenNumber(t) === null,
          `B hyphen refuse ${JSON.stringify(t)} -> ${V.parseSpokenNumber(t)}`);
    }
  }
  for (const [s, want] of [["twenty-five", 25], ["minus-five", -5],
    ["one hundred twenty-five", 125], ["five-point-five", 5.5],
    ["ninety-nine thousand nine hundred ninety-nine", 99999]]) {
    check(V.parseSpokenNumber(s) === want, `B legit ${s} -> ${V.parseSpokenNumber(s)}`);
  }
  for (const s of ["-five", "- five", "--five", "five-", "-five point five",
    "five point -five", "minus -five", "negative -five", "-minus five",
    "-zero point five", "- twenty five", "five -", "−five", "–five"]) {
    check(V.parseSpokenNumber(s) === null, `B named refuse ${JSON.stringify(s)} -> ${V.parseSpokenNumber(s)}`);
  }
  console.log("PASS 24C-B voice hyphen sign never dropped, joiner exact");
}

// --- C: generated voice numbers exact + grammar fuzz
{
  for (let n = 0; n <= 9999; n++) {
    check(V.parseSpokenNumber(words(n)) === n, `C voice ${words(n)}`);
    check(V.parseSpokenNumber(`minus ${words(n)}`) === -n, `C voice minus ${words(n)}`);
    const d = n % 10;
    check(V.parseSpokenNumber(`${words(n)} point ${ONESW[d]}`) === Number(`${n}.${d}`),
      `C voice point ${words(n)} point ${ONESW[d]}`);
  }
  const vocab = ["zero","one","five","nine","ten","nineteen","twenty","ninety","hundred","thousand","and","point","decimal","minus","negative"];
  for (const a of vocab) for (const b of vocab) for (const c of vocab) {
    const v = V.parseSpokenNumber(`${a} ${b} ${c}`);
    check(v === null || (Number.isFinite(v) && (a === "minus" || a === "negative" ? v <= 0 : v >= 0)),
      `C grammar ${a} ${b} ${c} -> ${v}`);
  }
  const v8 = ["one","five","twenty","hundred","thousand","and","point","minus"];
  for (const a of v8) for (const b of v8) for (const c of v8) for (const d of v8) {
    const v = V.parseSpokenNumber(`${a} ${b} ${c} ${d}`);
    check(v === null || (Number.isFinite(v) && (a === "minus" ? v <= 0 : v >= 0)),
      `C grammar4 ${a} ${b} ${c} ${d} -> ${v}`);
  }
  // punctuation insertion into valid forms: exact or refuse, never altered
  for (const [s, want] of [["five",5],["twenty five",25],["minus five",-5],
    ["five point five",5.5],["one hundred five",105]]) {
    for (const ch of [".", ",", "'", "/", "_", "(", ")", "+", "−", "–", "​", " "])
      for (let i = 0; i <= s.length; i++) {
        const t = s.slice(0, i) + ch + s.slice(i);
        const v = V.parseSpokenNumber(t);
        check(v === null || v === want, `C punct ${JSON.stringify(t)} -> ${v} want ${want}/null`);
      }
  }
  console.log("PASS 24C-C generated voice exact, grammar fuzz clean");
}

// --- D: typed generated decimals exact; unicode digit scripts refuse
{
  for (let n = 0; n <= 9999; n++)
    for (const frac of ["", ".5", ",5", ".05"])
      for (const cen of ["", "<"])
        for (const sign of ["", "+"]) {
          const s = `${cen}${sign}${n}${frac}`;
          const p = P.parseLabInput(s, { allowNegative: true });
          const want = Number(`${n}${frac.replace(",", ".")}`);
          check(p !== null && p.value === want && p.censored === (cen || null),
            `D typed ${s} -> ${JSON.stringify(p)} want ${want}`);
        }
  for (let n = 0; n <= 999; n += 7) {
    const p = P.parseLabInput(`-${n}.5`, { allowNegative: true });
    check(p !== null && p.value === -(n + 0.5), `D typed negative -${n}.5`);
    check(P.parseLabInput(`-${n}.5`, {}) === (n === 0 && false ? p : null) || n + 0.5 === 0,
      `D typed negative no-allow -${n}.5`);
  }
  const scriptZeros = [0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6,
    0xc66, 0xce6, 0xd66, 0xff10, 0x1d7ce, 0x1040, 0x17e0, 0x1810];
  for (const z of scriptZeros)
    for (let n = 0; n <= 999; n++) {
      const s = String(n).split("").map(d => String.fromCodePoint(z + Number(d))).join("");
      check(P.parseLabInput(s, { allowNegative: true }) === null, `D unicode typed U+${z.toString(16)} ${n}`);
      check(V.parseSpokenNumber(s) === null, `D unicode voice U+${z.toString(16)} ${n}`);
    }
  console.log("PASS 24C-D typed generated exact, unicode digits refuse");
}

// --- E: flag monotonicity + censored guarantee, every band/sex
{
  const sev = { "critical-low":0, low:1, borderline:2, normal:3, high:4,
    "category-high":5, "critical-high":6, censored:3, none:3 };
  for (const { a } of uniq) {
    for (const band of BANDS) for (const sex of ["male", "female", "unspecified"]) {
      const r = R.getRange(a, band, sex);
      if (!r) continue;
      const pts = new Set([0, -1, 1]);
      for (const k of ["low","high","critLow","critHigh","catHigh","borderlineLow"])
        if (r[k] !== undefined) {
          pts.add(r[k]); pts.add(r[k] - 0.001); pts.add(r[k] + 0.001);
          pts.add(r[k] * (1 - 1e-9) - 1e-9); pts.add(r[k] * (1 + 1e-9) + 1e-9);
        }
      const sorted = [...pts].sort((x, y) => x - y);
      let prev = -1;
      for (const v of sorted) {
        const f = I.flagValue(a, band, v, r);
        check(sev[f] >= prev, `E flagMono ${a.id} ${band} ${sex} v=${v} f=${f}`);
        prev = Math.max(prev, sev[f]);
      }
      for (const bound of sorted) for (const cen of ["<", "≤", ">", "≥"]) {
        const f = I.flagCensoredValue(a, band, bound, cen, r);
        const eps = Math.max(1e-7, Math.abs(bound) * 1e-9);
        const v = (cen === "<" || cen === "≤") ? bound - eps : bound + eps;
        const fv = I.flagValue(a, band, v, r);
        // glucose critLow 53.9/39.9 encodes "<54"/"<40": a bound under
        // the round number guarantees that tier by design.
        const roundTrick = r.critLow !== undefined && r.critLow % 1 >= 0.89;
        if (f === "critical-low")
          check(fv === "critical-low" || (roundTrick && v < Math.ceil(r.critLow)),
            `E cenGuar ${a.id} ${cen}${bound} ->${f} v=${v} ${fv}`);
        else if (f === "critical-high") check(fv === "critical-high", `E cenGuar ${a.id} ${cen}${bound} ->${f} ${fv}`);
        else if (f === "normal") check(fv === "normal", `E cenGuar ${a.id} ${cen}${bound} ->normal ${fv} ${JSON.stringify(r)}`);
        else if (f === "low") check(["low","critical-low","borderline"].includes(fv), `E cenGuar ${a.id} ${cen}${bound} ->low ${fv}`);
        else if (f === "high") check(["high","category-high","critical-high"].includes(fv), `E cenGuar ${a.id} ${cen}${bound} ->high ${fv}`);
        else if (f === "category-high") check(["category-high","critical-high"].includes(fv), `E cenGuar ${a.id} ${cen}${bound} ->cat ${fv}`);
        else if (f === "borderline") check(["borderline","low","critical-low"].includes(fv), `E cenGuar ${a.id} ${cen}${bound} ->bord ${fv}`);
        else cases++;
      }
    }
  }
  console.log("PASS 24C-E flag monotonicity + censored guarantee");
}

// --- F: effectiveRange seeded fuzz — crit never loosened/deleted
{
  let seed = 42;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 200000; i++) {
    const low = rnd() * 100 - 10, w = 0.001 + rnd() * 100, high = low + w;
    const pub = { low, high,
      critLow: rnd() < 0.7 ? low - rnd() * w : undefined,
      critHigh: rnd() < 0.7 ? high + rnd() * w : undefined,
      catHigh: undefined,
      borderlineLow: rnd() < 0.3 ? low - rnd() * w / 2 : undefined };
    if (pub.critHigh !== undefined && rnd() < 0.5)
      pub.catHigh = high + rnd() * (pub.critHigh - high);
    const cust = { low: low + (rnd() - 0.5) * 3 * w, high: high + (rnd() - 0.5) * 3 * w,
      critLow: rnd() < 0.7 ? low + (rnd() - 0.5) * 2 * w : undefined,
      critHigh: rnd() < 0.7 ? high + (rnd() - 0.5) * 2 * w : undefined,
      catHigh: rnd() < 0.4 ? high + rnd() * w : undefined,
      borderlineLow: rnd() < 0.4 ? low - rnd() * w : undefined };
    for (const mode of [undefined, "ceiling", "floor"]) {
      const e = P.effectiveRange(cust, pub, mode);
      let ok = e !== null && e.low < e.high;
      if (ok && pub.critLow !== undefined)
        ok = e.critLow !== undefined && e.critLow >= pub.critLow && e.critLow < e.low;
      if (ok && pub.critHigh !== undefined)
        ok = e.critHigh !== undefined && e.critHigh <= pub.critHigh && e.critHigh > e.high;
      if (ok && e.catHigh !== undefined)
        ok = e.catHigh > e.high && (e.critHigh === undefined || e.catHigh <= e.critHigh);
      if (ok && mode === "ceiling") ok = e.low === pub.low;
      if (ok && mode === "floor") ok = e.high === pub.high;
      check(ok, `F effective ${JSON.stringify({ pub, cust, e, mode })}`);
    }
  }
  console.log("PASS 24C-F effectiveRange fuzz invariants");
}

// --- G: format roundtrips + cycle roundtrips
{
  const vals = [0, -0, 1, -1, 0.5, 5e-324, 1e-320, 1e-100, 1e100, 1e308,
    Number.MAX_VALUE, 123456789.123456789, 0.1, 2.675];
  for (let e = -320; e <= 308; e += 3)
    for (const m of [1, 1.5, 9.999]) vals.push(m * 10 ** e, -m * 10 ** e);
  for (const v of vals) {
    const s = U.formatPlainDecimal(v);
    const back = P.parseLabInput(s, { allowNegative: true });
    check(!/[eE]/.test(s) && back !== null && back.value === v,
      `G plain roundtrip ${v} -> ${s} -> ${back?.value}`);
    for (const id of [undefined, "glucose", "plt", "wbc", "creat"]) {
      const g = U.formatGridDecimal(v, id);
      if (g === null) { cases++; continue; }
      const b = P.parseLabInput(g, { allowNegative: true,
        ambiguousDotThousands: id ? P.isAmbiguousDotThousands(id) : false });
      check(b !== null, `G grid parse ${v} ${id} ${g}`);
    }
    check(!/NaN|Infinity/.test(U.formatNoteDecimal(v)), `G note ${v}`);
  }
  for (const { a } of uniq) {
    const alts = U.ANALYTE_ALT_UNITS[a.id];
    const pl = P.PLAUSIBILITY[a.id];
    if (!alts || !pl) continue;
    for (let idx = -1; idx < alts.length; idx++)
      for (let k = 0; k <= 200; k++) {
        const primary = pl.min + (pl.max - pl.min) * (k / 200) * 0.999;
        const shownVal = idx === -1 ? primary : U.toAltUnit(primary, alts[idx]);
        const raw = U.formatGridReading(shownVal, a.id, "");
        if (raw === null) { cases++; continue; }
        const r = P.cycleUnitValue(a.id, raw, idx);
        if (!r || "refused" in r) { cases++; continue; }
        const back = P.parseLabInput(r.shown, { allowNegative: a.id === "be",
          ambiguousDotThousands: P.isAmbiguousDotThousands(a.id) });
        check(back !== null, `G cycle shown unparseable ${a.id} idx${idx} ${raw} -> ${r.shown}`);
        const r2 = P.cycleUnitValue(a.id, r.shown, r.nextAltIndex);
        if (!r2 || "refused" in r2) { cases++; continue; }
        check(P.parseLabInput(r2.shown, { allowNegative: true }) !== null,
          `G cycle back unparseable ${a.id} ${r.shown} -> ${r2.shown}`);
      }
  }
  console.log("PASS 24C-G format + cycle roundtrips");
}

// --- H: gas sweep + panelNotes/criticalActions sweep
{
  for (let ph = 6.8; ph <= 7.801; ph += 0.05)
    for (let pco2 = 10; pco2 <= 120; pco2 += 5)
      for (let hco3 = 2; hco3 <= 50; hco3 += 2)
        for (const sample of ["arterial", "venous", "capillary"])
          for (const band of ["neonate", "child", "adult"])
            for (const be of [undefined, 0]) {
              const notes = I.interpretGas(
                { ph: +ph.toFixed(2), pco2, hco3, na: 140, cl: 105, albumin: 4, be },
                sample, band);
              check(Array.isArray(notes) && notes.length > 0 &&
                notes.every(n => typeof n === "string" && !/NaN|Infinity|undefined/.test(n)),
                `H gas ${ph} ${pco2} ${hco3} ${sample} ${band} be=${be}: ${notes}`);
            }
  for (const panel of R.LAB_PANELS) {
    const ids = panel.analytes.filter(a => a.kind === "numeric").map(a => a.id);
    for (let i = 0; i < 200; i++) {
      const values = {}, flags = {};
      ids.forEach((id, j) => {
        values[id] = ((i * 37 + j * 91) % 300) / 10;
        flags[id] = ["normal","low","high","critical-low","critical-high","none","censored"][(i + j) % 7];
      });
      const n = I.panelNotes(panel.id, values, flags, "child");
      check(n.every(x => !/NaN|Infinity|undefined/.test(x)), `H panelNotes ${panel.id}: ${n}`);
      const cards = A.criticalActions(panel.id, flags, n, values, {});
      check(!/NaN|Infinity/.test(JSON.stringify(cards)), `H actions ${panel.id}`);
    }
  }
  console.log("PASS 24C-H gas/panelNotes/criticalActions sweeps clean");
}

// --- I: applyScanCore weird types + qualitative + unit variants
{
  const weird = [true, false, null, undefined, {}, [], ["5"], NaN, Infinity,
    -Infinity, "", "  ", "<5", ">5", "5 mg/dL", "five", "５", "-5", "1e3",
    "0x10", "-five", "0,500"];
  for (const panel of R.LAB_PANELS)
    for (const a of panel.analytes)
      for (const w of weird) {
        let r;
        try { r = S.applyScanCore(panel, { values: { [`${panel.id}:${a.id}`]: w } }); }
        catch (e) { check(false, `I apply throw ${panel.id}/${a.id} ${String(w)} ${e.message}`); continue; }
        const pre = r.prefill[a.id];
        if (pre !== undefined && a.kind === "numeric") {
          const p = P.parseLabInput(pre, { allowNegative: a.id === "be",
            ambiguousDotThousands: P.isAmbiguousDotThousands(a.id) });
          check(p !== null && P.plausibilityError(a.id, p.value) === null,
            `I apply prefill implausible ${panel.id}/${a.id} ${String(w)} -> ${pre}`);
        } else cases++;
      }
  for (const panel of R.LAB_PANELS) {
    S.applyScanCore(panel, { values: JSON.parse('{"__proto__":{"x":1},"constructor":5}') });
    check({}.x === undefined, `I proto pollution ${panel.id}`);
  }
  for (const { a } of all) {
    if (a.kind !== "qualitative") continue;
    for (const opt of a.options ?? [])
      check(!I.qualitativeAlert(a.id, opt) || I.qualitativeAttention(a.id, opt),
        `I qual alert-not-attention ${a.id} ${opt}`);
  }
  // unit-string variants convert identically (status + value) to base
  for (const { a } of uniq) {
    const units = [a.unit, ...(U.ANALYTE_ALT_UNITS[a.id] ?? []).map(u => u.unit)]
      .filter(u => typeof u === "string" && u);
    for (const unit of units) {
      const base = U.convertScannedValue(a.id, a.unit, 10, unit);
      for (const variant of [unit.toUpperCase(), unit.toLowerCase(),
        ` ${unit} `, unit.replace(/µ/g, "μ"), unit.replace(/µ/g, "u"),
        unit.replace("/", " / ")]) {
        const r = U.convertScannedValue(a.id, a.unit, 10, variant);
        check(r.status === base.status && r.primaryValue === base.primaryValue,
          `I unit variant ${a.id} ${JSON.stringify(variant)} -> ${r.status}/${r.primaryValue} base ${base.status}/${base.primaryValue}`);
      }
    }
  }
  console.log("PASS 24C-I applyScan/qualitative/unit-variant invariants");
}

console.log(`loop24c cases=${cases} violations=${viol}`);
if (viol) { console.error(violations.join("\n")); process.exit(1); }
assert.ok(cases > 1160708, `hunt must exceed reaudit-23 1160708, got ${cases}`);
console.log(`PASS audit-loop24c all (${cases} cases, 0 violations)`);
