/**
 * S — Lab Ranges exact-age UI wiring tests (2026-12-26).
 * Run: node tests/lab-exact-age.test.mjs
 * Pins: exact-age parse/format, UI flag path (exact vs labelled
 * composite vs custom-wins), CSF RBC stays unflagged, ageDays in
 * history/queue sanitizers, context identity, share/print labels,
 * and source wiring in LabScanTool. Engine figures themselves are
 * pinned by tests/lab-subage.test.mjs — none are changed here.
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-exactage-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/labRanges.ts", "constants/labUnits.ts",
  "lib/labInterpret.ts", "lib/labCalc.ts", "lib/labParse.ts",
  "lib/labSubAge.ts", "lib/labScanCore.ts",
  "lib/labStore.ts", "lib/labQueue.ts", "lib/labShare.ts", "lib/labPrint.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
mkdirSync(join(outDir, "node_modules", "react-native"), { recursive: true });
writeFileSync(join(outDir, "node_modules", "react-native", "index.js"),
  "module.exports = { Platform: { OS: 'web' }, Linking: { openURL: async () => {} } };");
mkdirSync(join(outDir, "node_modules", "@react-native-async-storage", "async-storage"), { recursive: true });
writeFileSync(join(outDir, "node_modules", "@react-native-async-storage", "async-storage", "index.js"),
  "module.exports = { __esModule: true, default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } };");
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const { LAB_PANELS, getRange, isSubAgeComposite } = R("constants/labRanges.js");
const { flagValue } = R("lib/labInterpret.js");
const { effectiveRange } = R("lib/labParse.js");
const S = R("lib/labSubAge.js");
const { sanitizeHistoryEntry } = R("lib/labStore.js");
const { sanitizeQueuedScan } = R("lib/labQueue.js");
const { scanContextsMatch, stashEntryKey } = R("lib/labScanCore.js");
const { buildHandoverSummary } = R("lib/labShare.js");
const { buildLabSheetHtml } = R("lib/labPrint.js");
const Y = 365.25;
const find = (p, id) => LAB_PANELS.find((x) => x.id === p).analytes.find((a) => a.id === id);
let n = 0;
const eq = (got, want, msg) => { assert.equal(got, want, msg); n++; };
const ok = (v, msg) => { assert.ok(v, msg); n++; };

// ── parse / format ──────────────────────────────────────────────────────────
eq(S.parseExactAge("", "days").ageDays, null, "empty = no exact age");
eq(S.parseExactAge("", "days").error, null, "empty is not an error");
eq(S.parseExactAge(" 15 ", "days").ageDays, 15, "15 days");
eq(S.parseExactAge("6", "months").ageDays, 6 * (Y / 12), "6 months lands on HL 6-mo boundary");
eq(S.parseExactAge("4.5", "years").ageDays, 4.5 * Y, "4.5 years");
eq(S.parseExactAge("0", "days").ageDays, 0, "day 0 newborn");
for (const junk of ["abc", "-3", "1.2.3", "15d", "1,5", "NaN", "1e3"])
  ok(S.parseExactAge(junk, "days").error, `junk refused: ${junk}`);
ok(S.parseExactAge("121", "years").error, ">120 y refused");
eq(S.parseExactAge("120", "years").error, null, "120 y accepted (adult band)");
eq(S.formatAgeDays(15), "15 days", "format days");
eq(S.formatAgeDays(1), "1 day", "format 1 day");
eq(S.formatAgeDays(6 * (Y / 12)), "6 months", "format months");
eq(S.formatAgeDays(4.5 * Y), "4.5 years", "format years");
eq(S.exactAgeInputParts(15).unit, "days", "refill unit days");
eq(S.exactAgeInputParts(13 * Y).text, "13", "refill 13 years");

// ── UI flag path: exact vs composite (same calls LabScanTool makes) ────────
const uiFlag = (panelId, id, band, ageDays, v, sex = "unspecified", custom = null) => {
  const a = find(panelId, id);
  const exact = ageDays !== null && !custom ? S.subAgeRange(a, ageDays, sex) : null;
  const range = custom
    ? effectiveRange(custom, getRange(a, band, sex), a.flagMode)
    : effectiveRange(null, exact ? exact.range : getRange(a, band, sex), a.flagMode);
  return {
    flag: flagValue(a, band, v, range), exact,
    composite: !custom && !exact && isSubAgeComposite(a, band, panelId),
  };
};
// CSF protein 40 d, 60 mg/dL: composite infant ceiling 25 flags High;
// exact HL 29-60 d ceiling 91 is Normal and the composite label drops.
let r = uiFlag("csf", "csf-protein", "infant", null, 60);
eq(r.flag, "high", "no exact age: CSF protein composite High");
eq(r.composite, true, "no exact age: composite label shown");
r = uiFlag("csf", "csf-protein", "infant", 40, 60);
eq(r.flag, "normal", "40 d exact: CSF protein Normal");
eq(r.composite, false, "exact used: composite label dropped");
ok(r.exact.label.includes("29-60"), "exact label is HL sub-age");
// Creatinine 13 y male 1.0: composite male ceiling 1.08 Normal;
// exact 12-<15 y ceiling 0.81 High.
eq(uiFlag("rft", "creat", "adolescent", null, 1.0, "male").flag, "normal", "creat composite Normal");
eq(uiFlag("rft", "creat", "adolescent", 13 * Y, 1.0, "male").flag, "high", "creat exact High");
// HL gap (Na under 3 y): exact age entered but no HL band -> composite stays.
r = uiFlag("electrolytes", "na", "child", 2 * Y, 140);
eq(r.exact, null, "Na 2 y HL gap: no exact range");
eq(r.composite, true, "Na 2 y: composite label stays");
// Custom lab range wins over exact age.
r = uiFlag("csf", "csf-protein", "infant", 40, 60, "unspecified", { low: 0, high: 25 });
eq(r.exact, null, "custom present: exact not used");
eq(r.flag, "high", "custom ceiling flags");
// CSF RBC: never auto-flagged, exact age or not, any band.
for (const [band, days] of [["neonate", 5], ["infant", 40], ["child", 3 * Y], ["adult", null]]) {
  const a = find("csf", "csf-rbc");
  eq(a.ranges, null, "CSF RBC ranges null");
  eq(days === null ? null : S.subAgeRange(a, days), null, "CSF RBC no sub-age table");
  eq(uiFlag("csf", "csf-rbc", band, days, 500).flag, "none", `CSF RBC unflagged ${band}`);
}
// Adult exact age: engine refines paediatrics only.
eq(S.subAgeRange(find("rft", "creat"), 30 * Y, "male"), null, "adult exact age: no sub-age");
eq(S.ageBandForDays(30 * Y), "adult", "adult band derived");

// ── history / queue sanitizers carry ageDays ────────────────────────────────
const hist = {
  id: "h1", ts: Date.now() - 1000, panelId: "csf", band: "infant",
  sex: "unspecified", ageDays: 40, values: { "csf-protein": 60 },
};
eq(sanitizeHistoryEntry(hist)?.ageDays, 40, "history keeps ageDays");
eq(sanitizeHistoryEntry({ ...hist, ageDays: undefined })?.ageDays, undefined, "legacy history ok");
eq(sanitizeHistoryEntry({ ...hist, band: "child" }), null, "history band/age mismatch rejected");
eq(sanitizeHistoryEntry({ ...hist, ageDays: "40" }), null, "history junk ageDays rejected");
eq(sanitizeHistoryEntry({ ...hist, ageDays: -1 }), null, "history negative ageDays rejected");
const img = "data:image/jpeg;base64,AAAA";
const q = {
  id: "q1", ts: Date.now() - 1000, panelId: "csf", band: "infant",
  sex: "unspecified", ageDays: 40, images: [img],
};
eq(sanitizeQueuedScan(q)?.ageDays, 40, "queue keeps ageDays");
eq(sanitizeQueuedScan({ ...q, band: "neonate" }), null, "queue band/age mismatch rejected");
eq(sanitizeQueuedScan({ ...q, ageDays: NaN }), null, "queue NaN ageDays rejected");

// ── context identity ────────────────────────────────────────────────────────
const ctx = { band: "infant", sex: "unspecified", patientLabel: "", ageDays: 40 };
eq(scanContextsMatch(ctx, { ...ctx }), true, "same exact age matches");
eq(scanContextsMatch(ctx, { ...ctx, ageDays: 180 }), false, "different exact age never merges");
eq(scanContextsMatch(ctx, { ...ctx, ageDays: null }), false, "exact vs band-only never merges");
eq(scanContextsMatch(ctx, { band: "infant", sex: "unspecified", patientLabel: "" }), true, "legacy context without ageDays still matches");
const stash = {
  panelId: "csf", values: { "csf-protein": "60" }, unitSel: {},
  conflicts: {}, uncertainIds: {},
  context: { band: "infant", sex: "unspecified", patientLabel: "", bandTouched: true, ageDays: 40 },
};
ok(stashEntryKey(stash) !== stashEntryKey({
  ...stash, context: { ...stash.context, ageDays: 180 },
}), "stash identity includes exact age");

// ── share / print labels ────────────────────────────────────────────────────
const panel = LAB_PANELS.find((x) => x.id === "csf");
const shareExact = buildHandoverSummary({
  panel, band: "infant", ageText: "40 days", ts: Date.now(), notes: [],
  rows: [{ name: "CSF Protein", display: "60 mg/dL", flag: "normal",
    rangeText: "≤91 mg/dL", composite: true,
    exactLabel: "29-60 days (95th percentile) (Harriet Lane 24e Table 29.2)" }],
});
ok(shareExact.includes("exact age 40 days"), "share header exact age");
ok(shareExact.includes("exact age: 29-60 days"), "share row exact label");
ok(!shareExact.includes("sub-age composite"), "share exact row: no composite warning");
const shareComposite = buildHandoverSummary({
  panel, band: "infant", ts: Date.now(), notes: [],
  rows: [{ name: "CSF Protein", display: "60 mg/dL", flag: "high",
    rangeText: "≤25 mg/dL", composite: true }],
});
ok(shareComposite.includes("sub-age composite band"), "share composite warning without exact age");
const printExact = buildLabSheetHtml({
  panel, band: "infant", ageText: "40 days", ts: Date.now(), notes: [],
  rows: [{ name: "CSF Protein", display: "60 mg/dL", flag: "normal",
    rangeText: "Ref ≤91 mg/dL", composite: true, exactLabel: "29-60 days" }],
});
ok(printExact.includes("exact age 40 days"), "print header exact age");
ok(printExact.includes("exact age: 29-60 days"), "print row exact label");
ok(!printExact.includes("sub-age composite"), "print exact row: no composite warning");

// ── source wiring (LabScanTool) ─────────────────────────────────────────────
const src = readFileSync(join(appDir, "components/lab/LabScanTool.tsx"), "utf8");
for (const needle of [
  "renderExactAgeInput(false)", "renderExactAgeInput(true)",
  "subAgeRange(a, exactAgeDays, sex)", "compositeFor(panel, a)",
  "exactLabelFor(panel, a)", "ageDays: exactAgeDays ?? undefined",
  "if (ageError) return;", "pickBand(b.id, false)", "pickBand(b.id, true)",
  "ageDays: item.ageDays ?? null", "ageDays: ctx.ageDays ?? undefined",
]) ok(src.includes(needle), `wiring present: ${needle}`);
ok(!/setExactAgeDays\([^)]*weight/i.test(src), "exact age never auto-filled from weight");

console.log(`lab-exact-age: ${n} assertions OK`);
