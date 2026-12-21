/**
 * M3 exact-age (age-in-days) lab sub-age engine tests.
 * Run: node tests/lab-subage.test.mjs
 * Pins: HL 24e sub-age intervals, HL gaps stay gaps, unflagged bands stay
 * unflagged, critical/category tiers never die, 57-entry census.
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-subage-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/labRanges.ts", "lib/labInterpret.ts", "lib/labCalc.ts",
  "lib/labSubAge.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const { LAB_PANELS, getRange } = require(join(outDir, "constants/labRanges.js"));
const { flagValue } = require(join(outDir, "lib/labInterpret.js"));
const S = require(join(outDir, "lib/labSubAge.js"));
const Y = 365.25, MO = Y / 12;
const find = (p, id) => LAB_PANELS.find((x) => x.id === p).analytes.find((a) => a.id === id);
const F = (p, id, days, v, sex) => S.flagValueForAgeDays(find(p, id), days, v, sex);
let n = 0;
const eq = (got, want, msg) => { assert.equal(got, want, msg); n++; };

// Exact-age fixes the composite errors named in the analyte notes
eq(F("abg", "lactate", 60, 3.4).flag, "normal", "60 d lactate 3.4 HL 0-90 d");
eq(F("abg", "lactate", 18 * MO, 3.0).flag, "normal", "18 mo lactate 3.0");
eq(F("abg", "lactate", 3 * Y, 3.0).flag, "high", "3 y lactate 3.0");
eq(F("rft", "creat", 13 * Y, 1.0, "male").flag, "high", "13 y M creat 1.0 > HL 0.81");
eq(F("rft", "creat", 20, 0.5).flag, "high", "20 d creat 0.5 > HL 0.36");
eq(F("csf", "csf-protein", 40, 60).flag, "normal", "40 d CSF protein 60 <= 91");
eq(F("csf", "csf-protein", 8 * MO, 60).flag, "high", "8 mo CSF protein 60");
eq(F("inflammatory", "pct", 42, 0.4).flag, "normal", "6 wk PCT 0.4 < 0.5");
eq(F("inflammatory", "pct", 90, 0.4).flag, "high", "90 d PCT 0.4");
eq(F("metabolic-crisis", "amylase", 42, 40).flag, "high", "6 wk amylase 40 > 22");
eq(F("abg", "albumin", 16 * Y, 5.0, "male").flag, "normal", "16 y M albumin 5.0");
eq(F("electrolytes", "po4", 17 * Y, 5.5).flag, "high", "17 y PO4 5.5 > 5.0");
eq(F("dic", "ddimer", 14 * Y, 0.45).flag, "high", "14 y D-dimer 0.45 > 0.39");
eq(F("dic", "ddimer", 8 * Y, 0.52).flag, "normal", "8 y D-dimer 0.52 <= 0.56");
eq(F("anemia", "iron", 12 * Y, 30).flag, "normal", "12 y iron 30 HL 16-128");
eq(F("metabolic-crisis", "osmolality", 17 * Y, 275).flag, "low", "17 y osm 275 < 280");

// HL gaps / point ages: no exact range, labelled composite kept
for (const [p, id, d] of [
  ["electrolytes", "na", 2 * Y], ["electrolytes", "k", 2 * Y],
  ["electrolytes", "cl", 6 * MO], ["csf", "csf-protein", 4 * MO],
  ["cardiac-shock", "cpk", 3 * MO], ["coag", "pt", 10],
  ["coag", "inr", 17.5 * Y], ["cbc", "wbc", 9 * Y], ["cbc", "hb", 2 * Y],
  ["abg", "ph", 2], ["abg", "hco3", 2], ["electrolytes", "glucose", 2],
  ["csf", "csf-glucose", 40], ["endocrine", "ft3", 2 * Y],
  ["autoimmune-tumor", "c3", 2 * Y], ["anemia", "b12", 2],
]) eq(S.subAgeRange(find(p, id), d), null, `gap/label ${id} @${Math.round(d)}d`);

// Unflagged bands stay unflagged; adult/junk age never exact
eq(S.subAgeRange(find("inflammatory", "pct"), 10), null, "neonate PCT unflagged");
eq(F("inflammatory", "pct", 10, 5).flag, "none", "neonate PCT no flag");
eq(S.subAgeRange(find("cardiac-shock", "cpk"), 10), null, "neonate CK");
eq(S.subAgeRange(find("anemia", "iron"), 10), null, "neonate iron");
eq(S.subAgeRange(find("rft", "creat"), 30 * Y), null, "adult not paeds table");
eq(S.flagValueForAgeDays(find("rft", "creat"), NaN, 1).flag, "none", "junk age");
eq(S.flagValueForAgeDays(null, 100, 1).flag, "none", "junk analyte");

// CRITICAL tiers survive exact age (before/after probe, every age sample)
const critCases = [
  ["abg", "lactate", 4.0, "critical-high"], ["electrolytes", "na", 119, "critical-low"],
  ["electrolytes", "na", 161, "critical-high"], ["electrolytes", "k", 6.6, "critical-high"],
  ["electrolytes", "k", 2.4, "critical-low"], ["lft", "bili-t", 25, "critical-high"],
  ["lft", "bili-t", 21, "category-high"], ["abg", "ph", 7.1, "critical-low"],
  ["electrolytes", "glucose", 30, "critical-low"], ["cbc", "plt", 40, "critical-low"],
  ["cbc", "wbc", 55, "critical-high"], ["electrolytes", "mg", 5, "critical-high"],
];
for (const [p, id, v, want] of critCases)
  for (const d of [2, 20, 60, 200, 2 * Y, 7 * Y, 13 * Y, 17 * Y]) {
    const a = find(p, id), band = S.ageBandForDays(d);
    const before = flagValue(a, band, v, getRange(a, band));
    if (before === "none") continue; // unflagged band
    eq(F(p, id, d, v).flag, before === want ? want : before,
      `critical preserved ${id} @${Math.round(d)}d (was ${before})`);
  }

// No sub-age range may be inverted or swallow a critical tier
for (const panel of LAB_PANELS) for (const a of panel.analytes)
  for (let d = 0; d < 18 * Y; d += 17) for (const sex of ["male", "female", "unspecified"]) {
    const s = S.subAgeRange(a, d, sex);
    if (!s) continue;
    assert.ok(s.range.low < s.range.high, `${a.id} inverted`);
    const base = getRange(a, S.ageBandForDays(d), sex);
    assert.equal(s.range.critHigh, base.critHigh); assert.equal(s.range.critLow, base.critLow);
    assert.equal(s.range.catHigh, base.catHigh);
  }
n++;

// 57-entry census (J6/K1 list): pakka / partial / label
const ENTRIES = `abg:ph abg:po2 abg:hco3 abg:lactate abg:na abg:cl abg:albumin
vbg:ph vbg:hco3 vbg:lactate vbg:na vbg:cl vbg:albumin
cap-gas:ph cap-gas:hco3 cap-gas:lactate cap-gas:na cap-gas:cl cap-gas:albumin
electrolytes:na electrolytes:k electrolytes:cl electrolytes:mg electrolytes:po4 electrolytes:glucose
cbc:hb cbc:hct cbc:wbc cbc:plt cbc:mcv lft:bili-t lft:bili-d rft:urea rft:creat
coag:pt coag:aptt coag:inr inflammatory:pct cardiac-shock:cpk dic:ddimer
metabolic-crisis:ammonia metabolic-crisis:amylase metabolic-crisis:osmolality
csf:csf-wbc csf:csf-protein csf:csf-glucose anemia:retic anemia:iron anemia:tibc
anemia:b12 endocrine:ft4 endocrine:ft3 extended-lipid:ggt extended-lipid:tprotein
extended-lipid:cystatin-c autoimmune-tumor:c3 autoimmune-tumor:c4`.split(/\s+/);
eq(ENTRIES.length, 57, "57 entries");
const census = { pakka: [], partial: [], label: [] };
for (const e of ENTRIES) {
  const [p, id] = e.split(":"); const a = find(p, id);
  assert.ok(a, e);
  if (!S.SUBAGE_TABLES[id]) { census.label.push(e); continue; }
  let gap = false;
  for (let d = 0; d < 18 * Y; d += 1) {
    if (getRange(a, S.ageBandForDays(d)) && !S.subAgeRange(a, d)) { gap = true; break; }
  }
  census[gap ? "partial" : "pakka"].push(e);
}
console.log(JSON.stringify(Object.fromEntries(
  Object.entries(census).map(([k, v]) => [k, { n: v.length, v }])), null, 1));
console.log(`lab-subage: ${n} assertions OK`);
