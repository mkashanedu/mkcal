/**
 * Re-audit loop 23-2 regression tests — FIX LOOP 24B
 * (identity/emergency). Re-audit was zero findings (U1/U2
 * carried); hunt one layer out in epoch/tag/name/sync found:
 * m-a24 canonical-equivalence twins (NFD vs NFC, Hangul jamo,
 * Angstrom/Ohm, mark order) + double-space twins passing
 * every identity gate as distinct records; m-b24 orphan
 * combining marks + bare keycap; m-c24 changedOnly reconcile
 * ok over a tracked failed id. Exact scenarios vs compiled
 * lib + source census for the async wiring.
 * Run: TMPDIR=~/workspace/.tmp-loop24b-identity node tests/loop24b.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert";

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop24b-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/patientContext.ts", "lib/plausibility.ts", "lib/syncBackup.ts", "lib/backup.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const SB = require(join(outDir, "syncBackup.js"));
const BK = require(join(outDir, "backup.js"));
const src = (p) => readFileSync(join(appDir, p), "utf8");
const fav = src("context/FavoritesContext.tsx");
const weight = src("context/WeightContext.tsx");
const backup = src("lib/backup.ts");
const results = [];
const test = async (name, fn) => {
  try { await fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
};
const profileOk = (name, id = "p1") => SB.validPatientProfile(
  { id, name, weightKg: 10, ageYears: 5 });
const favLabelOk = (label) => SB.sanitizeFavItems(
  [{ id: "ok", type: "drug", label }]).length === 1;

// ── m-a24 canonical-equivalence + double-space twins ──────────
await test("m-a24 NFD/jamo/Angstrom/Ohm/mark-order twins reject at validator, fold in normalise", () => {
  const twins = [
    ["Al\u00ed", "Ali\u0301"],            // NFC vs NFD
    ["\u00c5", "\u212b"],                // Å vs Angstrom
    ["\u03a9", "\u2126"],                // Ω vs Ohm
    ["\ud55c", "\u1112\u1161\u11ab"],    // Hangul syllable vs jamo
    ["\u00e1\u0327x", "a\u0327\u0301x"], // mark order
    ["Ali Raza", "Ali  Raza"],           // double space
    ["Ali Raza", "Ali   Raza"],
  ];
  for (const [canonical, twin] of twins) {
    assert.equal(profileOk(canonical), true, JSON.stringify(canonical));
    assert.equal(profileOk(twin), false, `twin passes: ${JSON.stringify(twin)}`);
    assert.equal(SB.normalizeProfileName(twin), canonical,
      `normalise folds ${JSON.stringify(twin)}`);
    assert.equal(SB.normalizeProfileName(canonical), canonical);
  }
  // Ids are canonical too (profile id, history drugId/name).
  assert.equal(profileOk("Ali", "cafe\u0301"), false);
  assert.equal(profileOk("Ali", "a  b"), false);
  const hist = (drugId, drugName) => SB.validSyncHistoryEntry(
    { drugId, drugName, weightKg: 10, summary: "x", at: Date.now() });
  assert.equal(hist("caf\u00e9", "Caf\u00e9"), true);
  assert.equal(hist("cafe\u0301", "Caf\u00e9"), false);
  assert.equal(hist("caf\u00e9", "Cafe\u0301"), false);
  assert.equal(hist("a  b", "A"), false);
  // Compatibility/homoglyph forms render distinctly: not folded.
  assert.equal(profileOk("\uff21li"), true, "fullwidth stays");
  assert.equal(SB.normalizeProfileName("\uff21li"), "\uff21li");
  assert.equal(profileOk("\u0639\u0644\u064a"), true, "Arabic yeh stays");
  assert.equal(profileOk("\u0639\u0644\u06cc"), true, "Farsi yeh stays");
});
await test("m-a24 fav/calc twins fold to ONE record (sanitize + calc ids + sync backup)", () => {
  const out = SB.sanitizeFavItems([
    { id: "caf\u00e9", type: "drug", label: "Caf\u00e9  X", category: "A  B", notes: "keep  spacing cafe\u0301" },
    { id: "cafe\u0301", type: "drug", label: "Cafe\u0301 X" },
    { id: "a  b", type: "drug", label: "AB" },
    { id: "a b", type: "drug", label: "AB twin" },
  ]);
  assert.equal(out.length, 2, "NFC/NFD and double-space id twins dedup");
  assert.equal(out[0].id, "caf\u00e9");
  assert.equal(out[0].label, "Caf\u00e9 X", "label canonical");
  assert.equal(out[0].category, "A B");
  assert.equal(out[0].notes, "keep  spacing caf\u00e9",
    "notes NFC only, spacing preserved");
  assert.deepEqual(
    SB.canonicalCalcFavoriteIds([" caf\u00e9 ", "cafe\u0301", "a  b", "a b", "x\ny", 42, ""]),
    ["caf\u00e9", "a b"]);
  const v = SB.validateSyncBackup(
    { calcFavorites: ["caf\u00e9", "cafe\u0301", "a  b", "a b"] });
  assert.deepEqual(v.calcFavorites, ["caf\u00e9", "a b"]);
});
await test("m-a24 load/import canonicalise instead of vanishing; twin-id backup rejects whole", () => {
  // Pre-canonical stored/backup profile folds, does not vanish.
  assert.deepEqual(
    SB.canonicalPatientProfile(
      { id: "cafe\u0301", name: "Ali\u0301  Raza", weightKg: 10, ageYears: 5 }),
    { id: "caf\u00e9", name: "Al\u00ed Raza", weightKg: 10, ageYears: 5 });
  // Every other rule still rejects: padding, control, implausible.
  assert.equal(SB.canonicalPatientProfile(
    { id: "p1", name: " Ali", weightKg: 10, ageYears: 5 }), null);
  assert.equal(SB.canonicalPatientProfile(
    { id: "p1", name: "Ali\u202e", weightKg: 10, ageYears: 5 }), null);
  assert.equal(SB.canonicalPatientProfile(
    { id: "p1", name: "Ali", weightKg: 300, ageYears: 5 }), null);
  const mk = (profiles) => JSON.stringify({
    format: "peadscal-backup", version: 1, exportedAt: "x",
    profiles, labHistory: [],
  });
  const folded = BK.parseBackup(mk(
    [{ id: "cafe\u0301", name: "Ali\u0301", weightKg: 10, ageYears: 5 }]));
  assert.equal(folded.ok, true, "pre-canonical backup imports folded");
  assert.equal(folded.profiles[0].id, "caf\u00e9");
  assert.equal(folded.profiles[0].name, "Al\u00ed");
  assert.equal(BK.parseBackup(mk([
    { id: "caf\u00e9", name: "A", weightKg: 10, ageYears: 5 },
    { id: "cafe\u0301", name: "B", weightKg: 10, ageYears: 5 },
  ])).ok, false, "NFC/NFD twin ids are duplicates, whole file rejects");
  // Wiring: WeightContext load sites + calc sites use the one
  // canonical gate; no drifted CONTROL_OR_BIDI_RE copies remain.
  assert.equal((weight.match(/storedProfiles\(arr\)/g) ?? []).length, 6); // loop26B m-a25: + stored-blank patient-retry roster load
  assert.equal((weight.match(/canonicalCalcFavoriteIds\(/g) ?? []).length, 3);
  assert.doesNotMatch(weight, /CONTROL_OR_BIDI_RE/);
  assert.match(backup, /raw\.profiles\.map\(canonicalPatientProfile\)/);
});
await test("m-a24 strip-created double space collapses; canonical at 60-char cap saves", () => {
  // Strip replaces gated chars with spaces: the normalise
  // pipeline must not then produce a validator-rejected
  // double-space name (save silently refusing, m-a18 family).
  for (const raw of ["Ali\u200c\ufe0fRaza", "Ali\ufe0f\u200dRaza",
                     "Ali\u00a0\u00a0Raza", "Ali\u0301  Raza"]) {
    const n = SB.normalizeProfileName(raw);
    assert.ok(!n.includes("  "), JSON.stringify(n));
    assert.equal(profileOk(n), true, `${JSON.stringify(raw)} -> ${JSON.stringify(n)}`);
  }
  const cut = SB.normalizeProfileName("A".repeat(58) + "e\u0301x");
  assert.ok(cut.length <= 60 && profileOk(cut), JSON.stringify(cut));
});

// ── m-b24 orphan marks + bare keycap ──────────────────────────
await test("m-b24 orphan combining marks reject; marks on a real base pass", () => {
  for (const bad of ["\u0301Ali", "Ali \u0301Raza", "Ali  \u064cRaza",
                     "\u20ddAli", " \u0301"]) {
    assert.equal(SB.hasControlOrBidi(bad), true, JSON.stringify(bad));
    assert.equal(profileOk(bad.trim()), false, JSON.stringify(bad));
    assert.equal(favLabelOk(bad.trim()), false, JSON.stringify(bad));
  }
  for (const good of ["Ali\u0301", "\u0915\u094d\u0937", // Indic conjunct
                      "\u0639\u0644\u064a\u064c",       // Arabic harakat
                      "\u05d0\u05b8",                    // Hebrew point
                      "Ali\u20dd",                       // enclosing on base
                      "\u0e01\u0e34"]) {                 // Thai mark
    assert.equal(SB.hasControlOrBidi(good), false, JSON.stringify(good));
  }
  // Normalise drops the orphan instead of silently refusing.
  assert.equal(SB.normalizeProfileName("\u0301Ali"), "Ali");
  assert.equal(SB.normalizeProfileName("Ali \u0301Raza"), "Ali Raza");
});
await test("m-b24 bare keycap rejects/strips; full keycap sequence passes", () => {
  for (const bad of ["Bed4\u20e3", "A\u20e3", "#\u20e3", "*\u20e3"]) {
    assert.equal(SB.hasControlOrBidi(bad), true, JSON.stringify(bad));
    assert.equal(profileOk(bad), false, JSON.stringify(bad));
  }
  for (const good of ["Bed4\ufe0f\u20e3", "#\ufe0f\u20e3", "*\ufe0f\u20e3"]) {
    assert.equal(SB.hasControlOrBidi(good), false, JSON.stringify(good));
    assert.equal(profileOk(good), true, JSON.stringify(good));
    assert.equal(SB.normalizeProfileName(good), good);
  }
  assert.equal(SB.normalizeProfileName("Bed4\u20e3"), "Bed4");
});

// ── m-c24 changedOnly reconcile ok gate ───────────────────────
await test("m-c24 changedOnly empty delta is not ok while a failed id stands (model + wiring)", () => {
  // Model: baseline [A], screen [A, X], X tracked failed.
  // changedOnly filters X (non-baseline) out of additions, so
  // the delta is empty — ok must still be false.
  const item = (id) => ({ id, type: "drug", label: id, color: "#DC2626" });
  const delta = SB.favClaimDelta([item("A")], [item("A"), item("X")], ["X"]);
  const changedOnly = delta.additions.filter(
    (x) => [item("A")].some((y) => y.id === x.id));
  assert.equal(changedOnly.length, 0);
  assert.equal(delta.removals.length, 0);
  const body = fav.slice(fav.indexOf("const reconcileClaimDelta"),
    fav.indexOf("// Anonymous/offline fallback"));
  assert.equal((body.match(
    /return \{ ok: failedCloudIdsRef\.current\.size === 0, written \};/g) ?? []).length,
    2, "empty-delta and post-write returns both gated");
  assert.doesNotMatch(body, /return \{ ok: true, written \};/);
});

// ── Sweep: canonical/mark fragments never strand ──────────────
await test("sweep: strip never strands; normalise output canonical + validator-clean", () => {
  const alphabet = [
    "A", "e", " ", "  ", "\u0301", "\u0327", "\u20e3", "\ufe0f", "4",
    "\u200c", "\u200d", "\u{1f3f4}", "\u{e0067}", "\u{e0062}",
    "\u{e0065}", "\u{e006e}", "\u{e007f}", "\u212b", "\u1112",
    "\u1161", "\u11ab", "\u00a0", "\u064c", "\u0639",
  ];
  let seed = 0x24b;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  let checked = 0;
  for (let s = 0; s < 20000; s++) {
    const len = 1 + Math.floor(rnd() * 16);
    let raw = "";
    for (let k = 0; k < len; k++)
      raw += alphabet[Math.floor(rnd() * alphabet.length)];
    assert.equal(SB.hasControlOrBidi(SB.stripControlOrBidi(raw)), false,
      `strip stranded: ${JSON.stringify(raw)}`);
    const n = SB.normalizeProfileName(raw);
    if (n === "") continue;
    checked++;
    assert.equal(n, n.normalize("NFC"), `non-NFC: ${JSON.stringify(n)}`);
    assert.ok(!n.includes("  "), `double space: ${JSON.stringify(n)}`);
    assert.equal(profileOk(n), true,
      `validator rejects normalise output ${JSON.stringify(raw)} -> ${JSON.stringify(n)}`);
  }
  assert.ok(checked > 10000, `sweep covered ${checked}`);
  const sb = src("lib/syncBackup.ts");
  assert.match(sb, /canonicalIdentityText/);
  assert.match(sb, /orphanMarkAt/);
  assert.match(sb, /bareKeycapAt/);
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
