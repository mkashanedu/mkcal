/**
 * Loop 29C (labs/Lab Scan) — reaudit-loop28-3 §2.5 CRITICAL:
 * fix28-C added `flagLabel` to LabScanTool's labInterpret import, but
 * the component already defined a local `const flagLabel` whose
 * English branch called `flagLabel(f)` — i.e. itself. The local
 * shadowed the import, so the results screen stack-overflowed
 * (RangeError) for 8 of 9 flags in the forced-English UI; tsc and
 * the lib-only suites could not see it. Fix: rename the local to
 * `flagLabelText` (its English branch now reaches the imported
 * flagLabel) and update its two call sites. This suite adds the
 * missing component-layer regression checks:
 *  B. Import-shadow scan (TypeScript AST) over ALL lab components —
 *     no local/parameter/catch declaration may shadow an imported
 *     name, and no shadowed local may call itself.
 *  C. Render-path execution — the verbatim `flagLabelText` extracted
 *     from LabScanTool source is executed for all 9 flags (en + ur),
 *     plus the three components' FLAG_COLORS maps; results-row
 *     label+colour rendering must never throw.
 *  D. reaudit-loop28-3 §4 optional residual — buildSpokenSummary
 *     routes flag words through flagLabel(); a junk flag ({}, NaN,
 *     "bogus", …) never throws and is never folded into an
 *     all-normal claim.
 * No lab range/flag changed; the unverified entries stay labelled (11 since 2026-12-20 adult tumour-marker removal).
 * Run: TMPDIR=~/workspace/.tmp-fix29-c node tests/loop29c-labs.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop29c-"));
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
const clean = (x) => !/NaN|Infinity|undefined|\[object/.test(String(x));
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
  console.log(viol?"FAIL 29C-A":"PASS 29C-A census 22/180, 10 unverified labelled, 303 composites");
}

// --- B: import-shadow scan over every lab component (TS AST)
const labDir = join(appDir, "components", "lab");
const labFiles = readdirSync(labDir).filter(f => f.endsWith(".tsx")).sort();
const parsed = new Map();
function bindingNames(node, out) {
  if (ts.isIdentifier(node)) out.push(node);
  else if (ts.isObjectBindingPattern(node) || ts.isArrayBindingPattern(node))
    for (const e of node.elements) if (ts.isBindingElement(e)) bindingNames(e.name, out);
}
for (const file of labFiles) {
  const src = readFileSync(join(labDir, file), "utf8");
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const imports = new Set();
  for (const st of sf.statements) {
    if (!ts.isImportDeclaration(st) || !st.importClause) continue;
    const c = st.importClause;
    if (c.name) imports.add(c.name.text);
    if (c.namedBindings) {
      if (ts.isNamespaceImport(c.namedBindings)) imports.add(c.namedBindings.name.text);
      else for (const e of c.namedBindings.elements) imports.add(e.name.text);
    }
  }
  const decls = [];
  const visit = (n) => {
    const add = (nameNode, kind, init) => {
      const ids = []; bindingNames(nameNode, ids);
      for (const id of ids) decls.push({
        name: id.text, kind, init,
        line: sf.getLineAndCharacterOfPosition(id.getStart(sf)).line + 1,
      });
    };
    if (ts.isVariableDeclaration(n)) add(n.name, "var", n.initializer);
    else if ((ts.isFunctionDeclaration(n) || ts.isClassDeclaration(n) ||
      ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n) ||
      ts.isEnumDeclaration(n)) && n.name) add(n.name, ts.SyntaxKind[n.kind], n);
    else if (ts.isParameter(n)) add(n.name, "param");
    else if (ts.isCatchClause(n) && n.variableDeclaration)
      add(n.variableDeclaration.name, "catch");
    else if (ts.isImportEqualsDeclaration(n)) add(n.name, "importEq");
    ts.forEachChild(n, visit);
  };
  visit(sf);
  parsed.set(file, { src, sf, imports, decls });
  check(imports.size > 0, `B ${file} imports parsed`);
  for (const d of decls)
    check(!imports.has(d.name),
      `B ${file}:${d.line} ${d.kind} '${d.name}' shadows an imported name`);
  // A shadowed local that calls itself is the exact §2.5 crash shape.
  for (const d of decls) {
    if (!imports.has(d.name) || !d.init) continue;
    let selfCall = false;
    const scan = (n) => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) &&
        n.expression.text === d.name) selfCall = true;
      ts.forEachChild(n, scan);
    };
    scan(d.init);
    check(!selfCall, `B ${file}:${d.line} shadowed '${d.name}' calls itself (recursion)`);
  }
}
check(labFiles.length === 7, `B expected 7 lab components, got ${labFiles.length}: ${labFiles}`);
console.log(`${viol?"FAIL":"PASS"} 29C-B import-shadow scan, ${labFiles.length} lab components`);

// --- C: render-path execution — verbatim flagLabelText + FLAG_COLORS
{
  const tool = parsed.get("LabScanTool.tsx");
  check(tool.imports.has("flagLabel"), "C LabScanTool imports flagLabel");
  check(!tool.decls.some(d => d.name === "flagLabel"),
    "C LabScanTool must not define a local flagLabel (shadow)");
  const local = tool.decls.find(d => d.name === "flagLabelText" && d.init);
  check(!!local, "C LabScanTool defines flagLabelText");
  // Call sites: results row + critical-reminder detail use the local;
  // the only bare flagLabel( call is inside flagLabelText itself.
  const bareCalls = [...tool.src.matchAll(/(?<![\w.])flagLabel\(/g)].length;
  const textCalls = [...tool.src.matchAll(/(?<![\w.])flagLabelText\(/g)].length;
  check(bareCalls === 1, `C exactly 1 bare flagLabel( call (inside flagLabelText), got ${bareCalls}`);
  check(textCalls === 2, `C exactly 2 flagLabelText( call sites (results + reminder), got ${textCalls}`);
  check(/flagLabelText\(f\)/.test(tool.src), "C results row renders flagLabelText(f)");
  check(/flagLabelText\(flags\[crit\.id\]\)/.test(tool.src),
    "C critical-reminder detail uses flagLabelText(flags[crit.id])");

  // Execute the verbatim extracted local (transpiled) with the real
  // imported flagLabel — this is the results-render label path.
  // (Guarded so a missing/renamed local is a counted violation, not
  // a harness crash that hides the shadow violations above.)
  const makeFn = (lang) => {
    if (!local) return () => undefined;
    const js = ts.transpileModule(
      `const flagLabelText = ${local.init.getText(tool.sf)};`,
      { compilerOptions: { target: ts.ScriptTarget.ES2021 } }).outputText;
    return new Function("lang", "lt", "flagLabel",
      `${js}; return flagLabelText;`)(lang, (_l, k) => k, I.flagLabel);
  };
  const en = makeFn("en"), ur = makeFn("ur");
  for (const f of FLAGS) {
    const label = noThrow(() => en(f), `C en flagLabelText(${f})`);
    check(label === (f === "none" ? "NO REF" : I.FLAG_LABEL[f]),
      `C en label ${f} -> ${JSON.stringify(label)}`);
    const urLabel = noThrow(() => ur(f), `C ur flagLabelText(${f})`);
    check(typeof urLabel === "string" && urLabel.length > 0 && clean(urLabel),
      `C ur label ${f} -> ${JSON.stringify(urLabel)}`);
  }
  // History/Compare use the imported flagLabel directly — all 9 safe.
  for (const file of ["LabHistoryView.tsx", "LabCompareView.tsx"]) {
    const p = parsed.get(file);
    check(p.imports.has("flagLabel") && /(?<![\w.])flagLabel\(f\)/.test(p.src),
      `C ${file} renders imported flagLabel(f)`);
    check(!p.decls.some(d => d.name === "flagLabel"), `C ${file} no local flagLabel`);
  }
  // FLAG_COLORS in all three components: every flag has a colour,
  // junk keys yield undefined (null-prototype), row render never throws.
  for (const file of ["LabScanTool.tsx", "LabHistoryView.tsx", "LabCompareView.tsx"]) {
    const p = parsed.get(file);
    const decl = p.decls.find(d => d.name === "FLAG_COLORS" && d.init);
    check(!!decl, `C ${file} defines FLAG_COLORS`);
    if (!decl) continue;
    const js = ts.transpileModule(`const FLAG_COLORS = ${decl.init.getText(p.sf)};`,
      { compilerOptions: { target: ts.ScriptTarget.ES2021 } }).outputText;
    const colors = new Function(`${js}; return FLAG_COLORS;`)();
    for (const f of FLAGS) {
      const row = noThrow(() => `${en(f)}|${colors[f]}|${colors[f]}22`,
        `C ${file} results row ${f}`);
      check(typeof colors[f] === "string" && colors[f].length > 0 && clean(row),
        `C ${file} FLAG_COLORS[${f}] -> ${JSON.stringify(colors[f])}`);
    }
    for (const k of ["__proto__", "constructor", "toString", "bogus"])
      check(colors[k] === undefined, `C ${file} FLAG_COLORS[${k}] must be undefined`);
  }
  console.log(viol?"FAIL 29C-C":"PASS 29C-C flagLabelText renders all 9 flags, no throw");
}

// --- D: buildSpokenSummary junk-flag hardening via flagLabel()
{
  const row = (flag, extra = {}) =>
    ({ name: "Potassium", display: "6.1 mmol/L", flag, ...extra });
  const spoken = (rows) => SP.buildSpokenSummary({ panelTitle: "Electrolytes", rows });
  // Valid flags: exact spoken words (flagLabel, lower-cased).
  const words = {
    "critical-low": "critical low", low: "low", borderline: "borderline",
    high: "high", "category-high": "high category",
    "critical-high": "critical high", censored: "censored — bound only",
  };
  for (const [f, w] of Object.entries(words)) {
    const s = noThrow(() => spoken([row(f)]), `D spoken ${f}`);
    check(s && s.includes(`— ${w}.`) && clean(s), `D spoken ${f} -> ${s}`);
  }
  check(/All entered values are within/.test(spoken([row("normal")])),
    "D normal still all-normal");
  check(/no reference range/.test(spoken([row("none")])) &&
    !/All entered values/.test(spoken([row("none")])), "D none still no-ref");
  check(/qualitative result/.test(spoken([row(null)])) &&
    !/All entered values/.test(spoken([row(null)])), "D null still qualitative");
  // Junk flags: never throw, never all-normal, never [object Object].
  const JUNK = [{}, [], ["high"], NaN, Infinity, 0, 5, true, undefined,
    "bogus", "__proto__", "constructor", "toString", ""];
  for (const j of JUNK) {
    const s = noThrow(() => spoken([row(j)]), `D spoken junk ${String(j)}`);
    check(typeof s === "string" && clean(s) &&
      !/All entered values are within/.test(s) &&
      /flag could not be read/.test(s),
      `D spoken junk ${String(j)} -> ${s}`);
    // Junk beside a normal value: normal counted, no all-normal claim.
    const mixed = noThrow(() => spoken([row("normal"), row(j)]),
      `D spoken junk+normal ${String(j)}`);
    check(typeof mixed === "string" && clean(mixed) &&
      !/All entered values/.test(mixed) &&
      /1 value is within the reference range/.test(mixed),
      `D spoken junk+normal ${String(j)} -> ${mixed}`);
    // Junk with alert/attention still speaks the alert, never throws.
    for (const extra of [{ alert: true }, { attention: true }]) {
      const s2 = noThrow(() => spoken([row(j, extra)]),
        `D spoken junk+${Object.keys(extra)[0]} ${String(j)}`);
      check(typeof s2 === "string" && clean(s2) &&
        (extra.alert ? /— alert\./ : /— attention\./).test(s2),
        `D spoken junk+alert/attention ${String(j)} -> ${s2}`);
    }
  }
  // Sweep: every flag/junk x alert/attention/unverified/composite.
  for (const f of [...FLAGS, null, {}, NaN, "bogus"])
    for (let mask = 0; mask < 16; mask++) {
      const extra = { alert: !!(mask & 1), attention: !!(mask & 2),
        unverified: !!(mask & 4), composite: !!(mask & 8) };
      const s = noThrow(() => spoken([row(f, extra)]),
        `D sweep ${String(f)} mask=${mask}`);
      check(typeof s === "string" && clean(s), `D sweep clean ${String(f)} mask=${mask}`);
    }
  console.log(viol?"FAIL 29C-D":"PASS 29C-D spoken summary junk-flag via flagLabel");
}

console.log(`loop29c: ${cases} cases, ${viol} violations`);
if (viol) { console.error(violations.join("\n")); process.exit(1); }
