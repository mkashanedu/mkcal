/**
 * Re-audit loop 24-2 regression tests — FIX LOOP 25B
 * (identity/emergency). m-d24: orphan combining marks + bare
 * keycap passed all four id gates (profile / favourite /
 * calc-favourite / history drugId, backup import included)
 * while rejecting as names/labels, and bare 4+U+20E3 passed
 * while the full keycap rejected. m-e24: stored-roster
 * canonical fold manufactured duplicate ids with no dedup
 * (+ stored active id compared raw). Exact scenarios vs
 * compiled lib + source census for the async wiring.
 * Run: TMPDIR=~/workspace/.tmp-loop25b-identity node tests/loop25b.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop25b-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/patientContext.ts", "lib/plausibility.ts", "lib/syncBackup.ts", "lib/backup.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const SB = require(join(outDir, "syncBackup.js"));
const BK = require(join(outDir, "backup.js"));
const PC = require(join(outDir, "patientContext.js"));
const src = (p) => readFileSync(join(appDir, p), "utf8");
const weight = src("context/WeightContext.tsx");
const results = [];
const test = async (name, fn) => {
  try { await fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
};
const profileIdOk = (id) => SB.validPatientProfile(
  { id, name: "Ali", weightKg: 10, ageYears: 5 });
const favIdKept = (id) => SB.sanitizeFavItems(
  [{ id, type: "drug", label: "X" }]).length === 1;
const calcIdKept = (id) => SB.canonicalCalcFavoriteIds([id]).length === 1;
const histIdOk = (drugId) => SB.validSyncHistoryEntry(
  { drugId, drugName: "X", weightKg: 10, summary: "x", at: Date.now() });

// ── m-d24 orphan/keycap at all four id gates ──────────────────
await test("m-d24 orphan marks + bare keycap reject at profile/fav/calc/history id gates", () => {
  const bad = [
    "\u0301Ali", "Ali \u0301Raza", "Bed4\u20e3", "A\u20e3",
    "\u20ddAli", "a \u064c b", "#\u20e3", "*\u20e3",
    "\u093eAli",            // Devanagari Mc orphan
    "Ali \u0e34Raza",       // Thai orphan after space
    "4\ufe0f\u20e3",        // full keycap: VS16 strict in ids (inversion closed)
    "Ali\u200cRaza",        // joiner: still strict in ids, no allowance
  ];
  for (const id of bad) {
    assert.equal(profileIdOk(id), false, `profile ${JSON.stringify(id)}`);
    assert.equal(favIdKept(id), false, `fav ${JSON.stringify(id)}`);
    assert.equal(calcIdKept(id), false, `calc ${JSON.stringify(id)}`);
    assert.equal(histIdOk(id), false, `history ${JSON.stringify(id)}`);
    // Load/import canonicaliser must not fold a spoof id in.
    assert.equal(SB.canonicalPatientProfile(
      { id, name: "Ali", weightKg: 10, ageYears: 5 }), null,
      `canonicalProfile ${JSON.stringify(id)}`);
  }
  // Padded orphan calc id: trim must not launder it.
  assert.deepEqual(SB.canonicalCalcFavoriteIds([" \u0301Ali ", " Bed4\u20e3 "]), []);
  // Orphan twin first must not block the legit id behind it.
  assert.deepEqual(SB.sanitizeFavItems([
    { id: "\u0301Ali", type: "drug", label: "spoof" },
    { id: "Ali", type: "drug", label: "real" },
  ]).map((x) => x.id), ["Ali"]);
  assert.deepEqual(
    SB.canonicalCalcFavoriteIds(["\u0301Ali", "Ali", "Bed4\u20e3", "Bed4"]),
    ["Ali", "Bed4"]);
});
await test("m-d24 marks on a real base + legit ids still pass all four gates", () => {
  for (const id of ["caf\u00e9", "\u0915\u094d\u0937", // Indic conjunct
                    "\u0639\u0644\u064a\u064c",       // Arabic harakat
                    "Ali\u20dd", "Bed4", "p1abc-2xyz"]) {
    assert.equal(profileIdOk(id), true, `profile ${JSON.stringify(id)}`);
    assert.equal(favIdKept(id), true, `fav ${JSON.stringify(id)}`);
    assert.equal(calcIdKept(id), true, `calc ${JSON.stringify(id)}`);
    assert.equal(histIdOk(id), true, `history ${JSON.stringify(id)}`);
  }
  // NFD mark-on-base folds (not orphan): fav/calc/profile-load.
  assert.deepEqual(SB.canonicalCalcFavoriteIds(["cafe\u0301"]), ["caf\u00e9"]);
  assert.equal(SB.sanitizeFavItems(
    [{ id: "cafe\u0301", type: "drug", label: "X" }])[0].id, "caf\u00e9");
  assert.equal(SB.canonicalPatientProfile(
    { id: "cafe\u0301", name: "Ali", weightKg: 10, ageYears: 5 }).id, "caf\u00e9");
});
await test("m-d24 backup import rejects orphan/bare-keycap profile id whole; export blocks it", () => {
  const mk = (profiles) => JSON.stringify({
    format: "peadscal-backup", version: 1, exportedAt: "x",
    profiles, labHistory: [],
  });
  for (const id of ["\u0301Ali", "Bed4\u20e3", "Ali \u0301Raza"]) {
    assert.equal(BK.parseBackup(mk(
      [{ id, name: "Ali", weightKg: 10, ageYears: 5 }])).ok, false,
      `import ${JSON.stringify(id)}`);
    assert.notEqual(BK.backupExportProblem(
      [{ id, name: "Ali", weightKg: 10, ageYears: 5 }], []), null,
      `export ${JSON.stringify(id)}`);
  }
  const good = BK.parseBackup(mk(
    [{ id: "caf\u00e9", name: "Ali", weightKg: 10, ageYears: 5 }]));
  assert.equal(good.ok, true, "mark-on-base id imports");
  assert.equal(BK.backupExportProblem(good.profiles, []), null);
});
await test("m-d24 wiring census: one strict id predicate, four gates, colour untouched", () => {
  const sb = src("lib/syncBackup.ts");
  // profile + calc + active-id + history + fav raw + fav canonical
  assert.equal((sb.match(/hasIdSpoofChars\(/g) ?? []).length, 6);
  assert.doesNotMatch(sb, /CONTROL_OR_BIDI_RE\.test\(v\.id\)/);
  assert.doesNotMatch(sb, /CONTROL_OR_BIDI_RE\.test\(v\.drugId\)/);
  assert.doesNotMatch(sb, /CONTROL_OR_BIDI_RE\.test\(it\.id\)/);
  // Colour is not identity (reaudit census): strict regex only.
  assert.match(sb, /!CONTROL_OR_BIDI_RE\.test\(it\.color\)/);
});

// ── m-e24 stored-roster dedup ─────────────────────────────────
await test("m-e24 canonical twins fold then dedup first-wins; export unblocked", () => {
  const stored = [
    { id: "caf\u00e9", name: "A", weightKg: 10, ageYears: 5 },
    { id: "cafe\u0301", name: "B", weightKg: 11, ageYears: 5 },
  ].map(SB.canonicalPatientProfile);
  assert.deepEqual(stored.map((p) => p.id), ["caf\u00e9", "caf\u00e9"],
    "fold manufactures the duplicate (precondition)");
  assert.notEqual(BK.backupExportProblem(stored, []), null,
    "pre-dedup export blocks (the m-e24 symptom)");
  const merged = PC.mergeProfileRoster(stored, [], 200);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].name, "A", "first wins, sanitize semantics");
  assert.equal(merged[0].weightKg, 10);
  assert.equal(BK.backupExportProblem(merged, []), null,
    "deduped roster exports");
  // Delete-by-id now removes exactly the one record.
  assert.equal(merged.filter((x) => x.id !== "caf\u00e9").length, 0);
});
await test("m-e24 exact dups, racing dups, cap-window twin survival", () => {
  const p = (id, name = id) => ({ id, name, weightKg: 10, ageYears: 5 });
  assert.deepEqual(
    PC.mergeProfileRoster([p("a"), p("a", "dup"), p("b")], [], 200)
      .map((x) => x.name), ["a", "b"]);
  // Racing: stored wins vs racing, first wins within racing.
  assert.deepEqual(
    PC.mergeProfileRoster([p("a")], [p("a", "racing"), p("c"), p("c", "dup2")], 200)
      .map((x) => x.name), ["a", "c"]);
  // Cap slice first: first twin outside newest-max window, its
  // in-window copy survives (dedup before slice would lose it).
  assert.deepEqual(
    PC.mergeProfileRoster([p("caf\u00e9", "old"), p("x"), p("caf\u00e9", "new")], [], 2)
      .map((x) => x.name), ["x", "new"]);
  // No-dup roster unchanged, racing into full roster still kept.
  const full = Array.from({ length: 200 }, (_, i) => p(`s${i}`));
  assert.equal(PC.mergeProfileRoster(full, [p("racing")], 200).length, 201);
  assert.deepEqual(
    PC.mergeProfileRoster([p("a"), p("b")], [], 200).map((x) => x.id), ["a", "b"]);
});
await test("m-e24 stored active id folds; spoof folds to null; label still patient-gated", () => {
  assert.equal(SB.canonicalActiveProfileId("cafe\u0301"), "caf\u00e9");
  assert.equal(SB.canonicalActiveProfileId("a  b"), "a b");
  assert.equal(SB.canonicalActiveProfileId(" caf\u00e9 "), "caf\u00e9");
  for (const bad of ["\u0301Ali", "Bed4\u20e3", "Ali\u202e", "", "  ", null, 42])
    assert.equal(SB.canonicalActiveProfileId(bad), null, JSON.stringify(bad));
  // Model: twin roster dedups to A (10 kg); NFD active id folds
  // to A and labels only when the patient matches A — a B
  // patient (11 kg) never wears A's label.
  const roster = PC.mergeProfileRoster([
    { id: "caf\u00e9", name: "A", weightKg: 10, ageYears: 5 },
    SB.canonicalPatientProfile(
      { id: "cafe\u0301", name: "B", weightKg: 11, ageYears: 5 }),
  ], [], 200);
  const active = roster.find(
    (x) => x.id === SB.canonicalActiveProfileId("cafe\u0301"));
  assert.equal(active.name, "A");
  const patientA = PC.applyProfile(PC.blankPatient, 10, 5);
  const patientB = PC.applyProfile(PC.blankPatient, 11, 5);
  assert.equal(PC.profileMatchesPatient(active, patientA), true);
  assert.equal(PC.profileMatchesPatient(active, patientB), false);
  // Wiring: both active-id find sites fold; 5 stored loads merge.
  assert.equal((weight.match(/canonicalActiveProfileId\(activeVal\)/g) ?? []).length, 2);
  assert.equal((weight.match(/storedProfiles\(arr\)/g) ?? []).length, 6); // loop26B m-a25: + stored-blank patient-retry roster load
  assert.equal((weight.match(/mergeProfileRoster\(/g) ?? []).length, 8); // loop26B site + loop28B recovery merges x2
});

// ── Hunt sweep: id gate vs name gate agreement ────────────────
await test("sweep: strict id gate never weaker than name gate on orphan/keycap fragments", () => {
  const alphabet = ["A", "e", " ", "\u0301", "\u20e3", "\ufe0f", "4",
                    "\u20dd", "\u064c", "\u0639", "#"];
  let seed = 0x25b;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  let checked = 0;
  for (let s = 0; s < 20000; s++) {
    const len = 1 + Math.floor(rnd() * 10);
    let raw = "";
    for (let k = 0; k < len; k++)
      raw += alphabet[Math.floor(rnd() * alphabet.length)];
    const id = raw.trim();
    if (id === "" || id !== id.normalize("NFC") || id.includes("  ")) continue;
    checked++;
    // If the name gate rejects for orphan/bare-keycap/control,
    // the id gate must reject too (ids are stricter: VS/joiner
    // allowances do not apply). Converse need not hold.
    if (SB.hasControlOrBidi(id))
      assert.equal(profileIdOk(id), false,
        `id weaker than name: ${JSON.stringify(id)}`);
    // Any id the profile gate accepts must survive fav/calc/history.
    if (profileIdOk(id)) {
      assert.equal(favIdKept(id), true, `fav drops accepted ${JSON.stringify(id)}`);
      assert.equal(calcIdKept(id), true, `calc drops accepted ${JSON.stringify(id)}`);
      assert.equal(histIdOk(id), true, `hist drops accepted ${JSON.stringify(id)}`);
    }
  }
  assert.ok(checked > 5000, `sweep covered ${checked}`);
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
