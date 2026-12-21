/**
 * Loop 30C (labs/Lab Scan) — reaudit-loop29-3 §4 optional unreachable
 * residuals, hardened safely (no lab range/flag changed):
 *  B. Urdu `flagLabelText` had no borderline/censored case — both fell
 *     to the flagNoRef ("NO REF") wording, unlike English
 *     Borderline / CENSORED — bound only / NO REF. Fix: flagBorderline
 *     + flagCensored i18n keys (lt is English-only today, so the values
 *     match FLAG_LABEL exactly; a future Urdu table fills them in),
 *     explicit "none" case, junk flag -> "—" (as English).
 *  C. buildSpokenSummary threw on junk CONTAINERS (rows: null, a null
 *     row, non-string display/name/panelTitle/firstNote incl. Symbol).
 *     Fix: coerce containers/fields like the flag — junk is spoken
 *     "could not be read", never throws, never folds into all-normal.
 *  D. An alert/attention row also carrying flag "normal" was spoken as
 *     alert/attention AND counted in "1 other value is normal".
 *     Fix: normalCount excludes alert/attention (and unreadable) rows.
 *  E. Valid typed-input speech/labels byte-preserved.
 * No lab range/flag changed; the unverified entries stay labelled (11 since 2026-12-20 adult tumour-marker removal).
 * Run: TMPDIR=~/workspace/.tmp-fix30-c node tests/loop30c-labs.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop30c-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/labRanges.ts", "lib/labInterpret.ts", "lib/labSpeech.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
mkdirSync(join(outDir, "node_modules", "react-native"), { recursive: true });
writeFileSync(join(outDir, "node_modules", "react-native", "index.js"),
  "module.exports = { Platform: { OS: 'web' } };");
const require = createRequire(import.meta.url);
const R = require(join(outDir, "constants/labRanges.js"));
const I = require(join(outDir, "lib/labInterpret.js"));
const SP = require(join(outDir, "lib/labSpeech.js"));
const ts = require(join(appDir, "node_modules", "typescript"));
const BANDS = ["neonate", "infant", "child", "adolescent", "adult"];
const FLAGS = ["critical-low", "low", "borderline", "normal", "high",
  "category-high", "critical-high", "censored", "none"];
let cases = 0, viol = 0;
const violations = [];
const check = (c, m) => { cases++; if (!c) { viol++; if (violations.length < 40) violations.push(m); } };
const clean = (x) => typeof x === "string" && x.length > 0 &&
  !/NaN|Infinity|undefined|\[object/.test(x);
const noThrow = (fn, m) => { try { return fn(); } catch (e) { check(false, `${m} threw ${e && e.name}: ${e && e.message}`); return undefined; } };

// --- A: census + unverified 11 (2026-12-20: adult CEA/CA-125/CA 19-9/PSA removed) (unchanged, no invented ranges)
{
  const all = R.LAB_PANELS.flatMap(p => p.analytes.map(a => ({ panel: p, a })));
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
  console.log(viol ? "FAIL 30C-A" : "PASS 30C-A census 22/180, 10 unverified labelled, 303 composites");
}

// --- B: Urdu flagLabelText borderline/censored distinct from NO REF
{
  const src = readFileSync(join(appDir, "components/lab/LabScanTool.tsx"), "utf8");
  const sf = ts.createSourceFile("LabScanTool.tsx", src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let localInit = null, localFlagLabel = false;
  const visit = (n) => {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name)) {
      if (n.name.text === "flagLabelText") localInit = n.initializer;
      if (n.name.text === "flagLabel") localFlagLabel = true;
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  check(!!localInit, "B LabScanTool defines flagLabelText");
  check(!localFlagLabel, "B no local flagLabel shadow (loop29 regression)");
  const bare = [...src.matchAll(/(?<![\w.])flagLabel\(/g)].length;
  const text = [...src.matchAll(/(?<![\w.])flagLabelText\(/g)].length;
  check(bare === 1, `B exactly 1 bare flagLabel( call, got ${bare}`);
  check(text === 2, `B exactly 2 flagLabelText( call sites, got ${text}`);

  // Real EN strings from labI18n (lt is English-only: lt(lang,key)=EN[key]).
  const i18n = readFileSync(join(appDir, "lib/labI18n.ts"), "utf8");
  const EN = {};
  for (const m of i18n.matchAll(/^\s{2}(\w+):\s*"([^"]*)",?$/gm)) EN[m[1]] = m[2];
  for (const k of ["flagLow", "flagNormal", "flagHigh", "flagCritLow",
    "flagCritHigh", "flagNoRef", "flagBorderline", "flagCensored"])
    check(typeof EN[k] === "string" && EN[k].length > 0, `B labI18n EN.${k} exists`);
  check(EN.flagBorderline === I.FLAG_LABEL.borderline,
    `B EN.flagBorderline ${JSON.stringify(EN.flagBorderline)} === FLAG_LABEL.borderline`);
  check(EN.flagCensored === I.FLAG_LABEL.censored,
    `B EN.flagCensored ${JSON.stringify(EN.flagCensored)} === FLAG_LABEL.censored`);
  // Keys must also be in the LabStringKey union (else tsc rejects callers).
  check(/"flagBorderline"/.test(i18n) && /"flagCensored"/.test(i18n),
    "B flagBorderline/flagCensored in LabStringKey union");

  const makeFn = (lang) => {
    if (!localInit) return () => undefined;
    const js = ts.transpileModule(`const flagLabelText = ${localInit.getText(sf)};`,
      { compilerOptions: { target: ts.ScriptTarget.ES2021 } }).outputText;
    return new Function("lang", "lt", "flagLabel",
      `${js}; return flagLabelText;`)(lang, (_l, k) => EN[k], I.flagLabel);
  };
  const en = makeFn("en"), ur = makeFn("ur");
  for (const f of FLAGS) {
    const want = f === "none" ? "NO REF" : I.FLAG_LABEL[f];
    check(noThrow(() => en(f), `B en ${f}`) === want, `B en label ${f}`);
    // Urdu path (lt English-only today) must distinguish every flag the
    // same way English does — borderline/censored/none all distinct.
    check(noThrow(() => ur(f), `B ur ${f}`) === want,
      `B ur label ${f} -> ${JSON.stringify(noThrow(() => ur(f), `B ur ${f} again`))}, want ${JSON.stringify(want)}`);
  }
  check(ur("borderline") !== ur("none") && ur("censored") !== ur("none") &&
    ur("borderline") !== ur("censored"), "B ur borderline/censored/none pairwise distinct");
  // Junk flag in Urdu: "—" like English, never NO REF, never throw.
  for (const j of [null, undefined, {}, [], NaN, 0, true, "bogus", "__proto__",
    "constructor", Symbol("x"), 10n]) {
    check(noThrow(() => ur(j), `B ur junk ${String(j)}`) === "—",
      `B ur junk ${String(j)} -> ${JSON.stringify(noThrow(() => ur(j), "B ur junk again"))}`);
    check(noThrow(() => en(j), `B en junk ${String(j)}`) === "—",
      `B en junk ${String(j)}`);
  }
  console.log(viol ? "FAIL 30C-B" : "PASS 30C-B Urdu borderline/censored distinct, junk —");
}

// --- C: speech junk containers/fields never throw, never all-normal
{
  const row = (flag, extra = {}) =>
    ({ name: "Potassium", display: "6.1 mmol/L", flag, ...extra });
  const spoken = (opts) => SP.buildSpokenSummary(opts);
  const base = { panelTitle: "Electrolytes", rows: [row("normal")] };
  const JUNK = [null, undefined, {}, [], ["x"], NaN, Infinity, -Infinity, 0, 5,
    true, false, "bogus", "", "   ", Symbol("x"), 10n, () => 1,
    new Date(0), /re/];
  const tail = /Decision support only — verify against the printed report\.$/;

  // Whole-opts junk + rows-container junk: unreadable, not empty/all-normal.
  const containerCases = [
    ...JUNK.map(j => ["opts", j]),
    ...JUNK.filter(j => !Array.isArray(j)).map(j =>
      ["rows", { panelTitle: "Electrolytes", rows: j }]),
    ["rows-missing", { panelTitle: "Electrolytes" }],
    ["opts-array", [row("normal")]],
  ];
  for (const [kind, opts] of containerCases) {
    const s = noThrow(() => spoken(opts), `C ${kind} junk`);
    check(clean(s) && tail.test(s) && /could not be read/.test(s) &&
      !/All entered values/.test(s) && !/No values were entered/.test(s),
      `C ${kind} junk -> ${s}`);
  }
  // Junk row elements (incl. sparse hole): spoken unreadable beside normal.
  const junkRows = [...JUNK.filter(j => typeof j !== "object" || j === null ||
    Array.isArray(j) || j instanceof Date || j instanceof RegExp),
    , /* hole */];
  for (const j of junkRows) {
    for (const rows of [[j], [row("normal"), j]]) {
      const s = noThrow(() => spoken({ panelTitle: "Electrolytes", rows }),
        `C junk row ${String(j)}`);
      check(clean(s) && tail.test(s) && /could not be read/.test(s) &&
        !/All entered values/.test(s),
        `C junk row ${String(j)} x${rows.length} -> ${s}`);
    }
  }
  // For TEXT fields a non-blank string / finite number is readable;
  // everything else (incl. blank string, NaN, Symbol) is junk.
  const TEXT_JUNK = JUNK.filter(j =>
    !(typeof j === "string" && j.trim() !== "") &&
    !(typeof j === "number" && Number.isFinite(j)));
  // Non-string name/display: unreadable row, never all-normal even if
  // flag says normal/none/null; abnormal flag still spoken as abnormal.
  for (const field of ["name", "display"]) {
    for (const j of TEXT_JUNK) {
      for (const f of ["normal", "none", null, "high"]) {
        const s = noThrow(() => spoken({ panelTitle: "Electrolytes",
          rows: [{ ...row(f), [field]: j }] }), `C ${field} junk flag=${f}`);
        check(clean(s) && tail.test(s) && !/All entered values/.test(s) &&
          (f === "high" ? /— high\./.test(s) : /could not be read/.test(s)),
          `C ${field}=${String(j)} flag=${f} -> ${s}`);
      }
    }
    // Finite-number coercion is readable and exact.
    const sNum = noThrow(() => spoken({ panelTitle: "Electrolytes",
      rows: [{ ...row("high"), [field]: 5 }] }), `C ${field}=5`);
    check(clean(sNum) && /— high\./.test(sNum) && sNum.includes("5"),
      `C ${field}=5 coerced -> ${sNum}`);
  }
  // panelTitle / firstNote junk: placeholder, values still classified.
  for (const j of TEXT_JUNK) {
    const s = noThrow(() => spoken({ panelTitle: j, rows: [row("high")] }),
      `C panelTitle junk ${String(j)}`);
    check(clean(s) && /Panel name could not be read/.test(s) && /— high\./.test(s),
      `C panelTitle=${String(j)} -> ${s}`);
    const s2 = noThrow(() => spoken({ ...base, firstNote: j }),
      `C firstNote junk ${String(j)}`);
    // Absent-like notes (undefined/null/false/""/0/whitespace) stay omitted;
    // any other junk note is spoken as unreadable, never silently dropped.
    const absent = j === undefined || j === null || j === false || j === 0 ||
      (typeof j === "string" && j.trim() === "");
    check(clean(s2) && tail.test(s2) &&
      (absent ? !/Note could not be read/.test(s2)
              : /Note could not be read/.test(s2)),
      `C firstNote=${String(j)} -> ${s2}`);
  }
  // Throwing getters: row / panelTitle / rows / firstNote.
  const evil = (key) => { const o = { ...base }; Object.defineProperty(o, key,
    { get() { throw new Error("boom"); } }); return o; };
  for (const key of ["panelTitle", "rows", "firstNote"]) {
    const s = noThrow(() => spoken(evil(key)), `C throwing ${key} getter`);
    check(clean(s) && tail.test(s) && !/All entered values/.test(s) ||
      (key !== "rows" && clean(s) && tail.test(s)),
      `C throwing ${key} getter -> ${s}`);
    check(clean(s) && /could not be read/.test(s),
      `C throwing ${key} getter unreadable -> ${s}`);
  }
  const evilRow = { display: "6.1 mmol/L", flag: "normal" };
  Object.defineProperty(evilRow, "name", { get() { throw new Error("boom"); } });
  const sEvil = noThrow(() => spoken({ panelTitle: "Electrolytes", rows: [evilRow] }),
    "C throwing row getter");
  check(clean(sEvil) && /could not be read/.test(sEvil) &&
    !/All entered values/.test(sEvil), `C throwing row getter -> ${sEvil}`);
  console.log(viol ? "FAIL 30C-C" : "PASS 30C-C speech junk containers unreadable, no throw");
}

// --- D: alert/attention + normal double-count excluded
{
  const row = (flag, extra = {}) =>
    ({ name: "Potassium", display: "6.1 mmol/L", flag, ...extra });
  const spoken = (rows) => SP.buildSpokenSummary({ panelTitle: "Electrolytes", rows });
  for (const extra of [{ alert: true }, { attention: true },
    { alert: true, attention: true }]) {
    const word = extra.alert ? "alert" : "attention";
    const alone = noThrow(() => spoken([row("normal", extra)]), `D ${word}+normal`);
    check(clean(alone) && new RegExp(`— ${word}\\.`).test(alone) &&
      !/other value/.test(alone) && !/All entered values/.test(alone) &&
      !/1 value is within/.test(alone),
      `D ${word}+normal alone -> ${alone}`);
    const plus = noThrow(() => spoken([row("normal", extra),
      { name: "Sodium", display: "140 mmol/L", flag: "normal" }]),
      `D ${word}+normal+normal`);
    check(clean(plus) && /1 other value is normal\./.test(plus) &&
      !/2 other/.test(plus), `D ${word}+normal + plain normal -> ${plus}`);
    const two = noThrow(() => spoken([row("normal", extra),
      { name: "Sodium", display: "140 mmol/L", flag: "normal" },
      { name: "Calcium", display: "2.4 mmol/L", flag: "normal" }]),
      `D ${word}+normal+2normal`);
    check(clean(two) && /2 other values are normal\./.test(two),
      `D ${word}+normal + 2 plain normal -> ${two}`);
  }
  // Fuzz: normal phrase count === plain readable normal rows; all-normal
  // iff >=1 row and every row plain normal (no alert/attention/junk).
  let seed = 30;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const pool = [...FLAGS, null, {}, NaN, "bogus", Symbol("x")];
  for (let t = 0; t < 20000; t++) {
    const n = Math.floor(rnd() * 5);
    const rows = [], plainNormal = { c: 0 };
    let allPlainNormal = n > 0;
    for (let i = 0; i < n; i++) {
      const f = pool[Math.floor(rnd() * pool.length)];
      const extra = { alert: rnd() < 0.25, attention: rnd() < 0.25,
        unverified: rnd() < 0.2, composite: rnd() < 0.2 };
      if (f === "normal" && !extra.alert && !extra.attention) plainNormal.c++;
      else allPlainNormal = false;
      rows.push({ name: `A${i}`, display: `${i + 1} unit`, flag: f, ...extra });
    }
    const s = noThrow(() => spoken(rows), `D fuzz ${t}`);
    if (!clean(s)) { check(false, `D fuzz ${t} clean -> ${s}`); continue; }
    const m = s.match(/(\d+) (?:other values? (?:is|are) normal|values? (?:is|are) within the reference range)\./);
    const claimed = /All entered values/.test(s) ? plainNormal.c
      : m ? Number(m[1]) : 0;
    check(claimed === plainNormal.c,
      `D fuzz ${t} normal claimed ${claimed} != plain ${plainNormal.c} -> ${s}`);
    check(/All entered values/.test(s) === allPlainNormal,
      `D fuzz ${t} all-normal iff -> ${s}`);
    check(/No values were entered/.test(s) === (n === 0),
      `D fuzz ${t} empty iff -> ${s}`);
  }
  console.log(viol ? "FAIL 30C-D" : "PASS 30C-D alert/attention normal not double-counted (20k fuzz)");
}

// --- E: valid typed-input speech byte-preserved
{
  const row = (flag, extra = {}) =>
    ({ name: "Potassium", display: "6.1 mmol/L", flag, ...extra });
  const spoken = (rows, firstNote) => SP.buildSpokenSummary(
    { panelTitle: "Electrolytes", rows, firstNote });
  const tail = "Decision support only — verify against the printed report.";
  check(spoken([row("normal")]) ===
    `Lab result. Electrolytes. All entered values are within the reference range. ${tail}`,
    `E exact all-normal -> ${spoken([row("normal")])}`);
  check(spoken([]) === `Lab result. Electrolytes. No values were entered. ${tail}`,
    `E exact empty -> ${spoken([])}`);
  check(spoken([row("high")]) ===
    `Lab result. Electrolytes. Potassium: 6.1 mmol/L — high. ${tail}`,
    `E exact high -> ${spoken([row("high")])}`);
  check(spoken([row("normal", { alert: true })]) ===
    `Lab result. Electrolytes. Potassium: 6.1 mmol/L — alert. ${tail}`,
    `E exact alert+normal (no double count) -> ${spoken([row("normal", { alert: true })])}`);
  const words = { "critical-low": "critical low", low: "low",
    borderline: "borderline", high: "high", "category-high": "high category",
    "critical-high": "critical high", censored: "censored — bound only" };
  for (const [f, w] of Object.entries(words))
    check(spoken([row(f)]).includes(`— ${w}.`), `E spoken ${f} -> ${spoken([row(f)])}`);
  check(/no reference range in the app/.test(spoken([row("none")])), "E none wording");
  check(/qualitative result/.test(spoken([row(null)])), "E null wording");
  check(spoken([{ name: "CRP", display: "<54 mg/L", flag: "censored" }])
    .includes("less than 54 mg/L"), "E censored display in words");
  check(spoken([row("normal")], "Recheck in 6 hours.").includes("Recheck in 6 hours."),
    "E firstNote spoken");
  const unv = spoken([row("normal", { unverified: true })]);
  check(unv.indexOf("Caution:") < unv.indexOf("All entered values"),
    `E unverified caution before all-normal -> ${unv}`);
  console.log(viol ? "FAIL 30C-E" : "PASS 30C-E valid speech preserved");
}

console.log(`loop30c: ${cases} cases, ${viol} violations`);
if (viol) { console.error(violations.join("\n")); process.exit(1); }
