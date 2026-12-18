/**
 * Re-audit loop 25-2 regression tests — FIX LOOP 26B
 * (identity/profiles/export). m-a25: loop25 deduped the stored
 * roster only in memory; the normal initial-load branch never
 * persisted it and backup export read raw picu_profiles_v1, so
 * pre-fix twins still blocked Export until a save/delete.
 * Fix: heal-persist the deduped roster on initial load +
 * reload (lossless guard), export the canonical deduped
 * roster, dedup Undo/Redo profile lists, land the roster on
 * the stored-blank patient retry, and heal the folded active
 * id. Exact scenarios vs compiled lib + source census for the
 * async wiring.
 * Run: TMPDIR=~/workspace/.tmp-fix26-b node tests/loop26b-identity.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop26b-"));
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
const tool = src("components/features/BackupTool.tsx");
const results = [];
const test = async (name, fn) => {
  try { await fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
};
const p = (id, name = id, weightKg = 10) =>
  ({ id, name, weightKg, ageYears: 5 });
const twins = () => [
  { id: "caf\u00e9", name: "A", weightKg: 10, ageYears: 5 },
  { id: "cafe\u0301", name: "B", weightKg: 11, ageYears: 5 },
];

// ── m-a25 export uses the deduped roster ──────────────────────
await test("m-a25 raw stored twins export deduped first-wins, file re-imports", () => {
  const raw = twins();
  // Precondition: the raw bytes still fail the strict gate —
  // that was the surviving Export block.
  assert.notEqual(BK.backupExportProblem(raw, []), null);
  const out = BK.backupExportProfiles(raw);
  assert.ok("profiles" in out, JSON.stringify(out));
  assert.equal(out.profiles.length, 1);
  assert.equal(out.profiles[0].name, "A", "first wins, roster semantics");
  assert.equal(out.profiles[0].weightKg, 10);
  assert.equal(BK.backupExportProblem(out.profiles, []), null);
  const text = BK.serializeBackup(
    BK.buildBackup(out.profiles, [], "2026-12-12T00:00:00.000Z"));
  const back = BK.parseBackup(text);
  assert.equal(back.ok, true, "exported file passes own import");
  assert.equal(back.profiles.length, 1);
});
await test("m-a25 exact dups / NFD single / double-space fold at export", () => {
  const exact = BK.backupExportProfiles([p("a", "A"), p("a", "dup"), p("b")]);
  assert.deepEqual(exact.profiles.map((x) => x.name), ["A", "b"]);
  const nfd = BK.backupExportProfiles(
    [{ id: "cafe\u0301", name: "Ali  Raza", weightKg: 10, ageYears: 5 }]);
  assert.equal(nfd.profiles[0].id, "caf\u00e9");
  assert.equal(nfd.profiles[0].name, "Ali Raza");
  assert.deepEqual(BK.backupExportProfiles([]), { profiles: [] });
  // Already-canonical roster exports byte-identical content.
  const clean = [p("a"), p("b")];
  assert.deepEqual(BK.backupExportProfiles(clean).profiles, clean);
});
await test("m-a25 invalid entries refuse whole, never silently omitted", () => {
  const bad = [
    [{ id: "\u0301Ali", name: "A", weightKg: 10, ageYears: 5 }],   // orphan id
    [{ id: "Bed4\u20e3", name: "A", weightKg: 10, ageYears: 5 }], // bare keycap
    [p("a", "A", 300)],                                            // implausible
    [{ id: "a", name: " A ", weightKg: 10, ageYears: 5 }],         // padded name
    [...twins(), { id: "\u0301x", name: "C", weightKg: 9, ageYears: 4 }],
    [null], ["a"], [{ id: "a" }],
  ];
  for (const raw of bad) {
    const out = BK.backupExportProfiles(raw);
    assert.ok("problem" in out, JSON.stringify(raw));
    assert.match(out.problem, /incomplete\/invalid|malformed/); // loop28B m-b27: malformed split from invalid
  }
  assert.match(BK.backupExportProfiles("nope").problem, /could not be read as a list/);
  assert.match(BK.backupExportProfiles(null).problem, /could not be read as a list/);
});
await test("m-a25 over-cap refuses truthfully; cap-window twin survives in-window", () => {
  const unique201 = Array.from({ length: 201 }, (_, i) => p(`s${i}`));
  assert.match(BK.backupExportProfiles(unique201).problem, /over the 200-profile/); // loop27B m-c26 counted message
  // 201 raw folding to 200 unique exports.
  const folded = BK.backupExportProfiles([...unique201.slice(0, 200), p("s0", "dup")]);
  assert.equal(folded.profiles.length, 200);
  // Cap-window twin: first copy outside newest-200, in-window
  // copy is the roster record (mergeProfileRoster semantics).
  const windowRaw = [p("caf\u00e9", "old", 10),
    ...Array.from({ length: 199 }, (_, i) => p(`s${i}`)),
    { id: "cafe\u0301", name: "new", weightKg: 11, ageYears: 5 }];
  const windowOut = BK.backupExportProfiles(windowRaw);
  assert.equal(windowOut.profiles.length, 200);
  assert.equal(windowOut.profiles.find((x) => x.id === "caf\u00e9").name, "new");
  assert.deepEqual(windowOut.profiles, PC.mergeProfileRoster(
    windowRaw.map(SB.canonicalPatientProfile), [], 200),
    "export roster == in-memory roster");
  // Deduped count fits but the cap slice would drop unique
  // ids whole (50 old unique + 150 unique stored twice):
  // refuse rather than truncate the backup.
  const truncating = [
    ...Array.from({ length: 50 }, (_, i) => p(`old${i}`)),
    ...Array.from({ length: 150 }, (_, i) => p(`s${i}`)),
    ...Array.from({ length: 50 }, (_, i) => p(`s${i}`, "dup")),
  ];
  assert.equal(truncating.length, 250);
  assert.match(BK.backupExportProfiles(truncating).problem, /within the 200-profile/); // loop27B m-c26 window-drop split
});

// ── canonicalProfileRoster == mergeProfileRoster stored half ──
await test("m-a25 canonicalProfileRoster mirrors mergeProfileRoster; ok => lossless", () => {
  let seed = 0x26b;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const ids = ["a", "b", "caf\u00e9", "cafe\u0301", "c", "a  b", "a b"];
  for (let s = 0; s < 3000; s++) {
    const max = 1 + Math.floor(rnd() * 6);
    const raw = Array.from({ length: Math.floor(rnd() * 12) },
      (_, i) => p(ids[Math.floor(rnd() * ids.length)], `n${i}`));
    const roster = SB.canonicalProfileRoster(raw, max);
    const canonical = raw.map(SB.canonicalPatientProfile);
    const dedupedIds = [...new Set(canonical.map((x) => x.id))];
    if (roster.ok) {
      assert.deepEqual(roster.profiles,
        PC.mergeProfileRoster(canonical, [], max));
      assert.deepEqual(
        [...roster.profiles.map((x) => x.id)].sort(), [...dedupedIds].sort(),
        "no unique id lost when ok");
      assert.ok(roster.profiles.length <= max);
      for (const prof of roster.profiles)
        assert.equal(SB.validPatientProfile(prof), true);
    } else {
      assert.ok(["over-cap", "window-drop"].includes(roster.reason)); // loop27B m-c26 split
      const merged = PC.mergeProfileRoster(canonical, [], max);
      assert.ok(dedupedIds.length > max || merged.length !== dedupedIds.length,
        "over-cap only when representation would lose a unique id");
    }
  }
});

// ── Undo/Redo restore dedup (same class, one ring out) ────────
await test("m-a25 Undo twin snapshot dedups instead of refusing forever", () => {
  const baseline = [p("imp", "Imported")];
  const merged = BK.mergeRestoreAdditions(
    BK.dedupRestoreProfiles(twins()),
    BK.dedupRestoreProfiles(baseline),
    BK.dedupRestoreProfiles(baseline), 200);
  assert.equal(merged.problem, null);
  assert.deepEqual(merged.entries.map((x) => x.name), ["A"]);
  // Post-import addition still kept over a twin target.
  const withAddition = BK.mergeRestoreAdditions(
    BK.dedupRestoreProfiles(twins()),
    BK.dedupRestoreProfiles(baseline),
    BK.dedupRestoreProfiles([...baseline, p("new", "New")]), 200);
  assert.equal(withAddition.problem, null);
  assert.deepEqual(withAddition.entries.map((x) => x.name), ["A", "New"]);
  assert.equal(withAddition.keptAdditions, 1);
  // Exact duplicates fold too.
  assert.deepEqual(
    BK.dedupRestoreProfiles([p("a", "A"), p("a", "dup")]).map((x) => x.name),
    ["A"]);
});
await test("m-a25 restore folding never launders malformed/invalid/history dups", () => {
  // Malformed duplicate records still refuse by name.
  const malformed = BK.mergeRestoreAdditions(
    BK.dedupRestoreProfiles([{ id: "a" }, { id: "a" }]), [], [], 200);
  assert.ok(malformed.problem, "malformed dup still refuses");
  // Non-canonical entry stays verbatim (Undo restores what was
  // there; reload/export gate it), not folded or dropped.
  const orphan = { id: "\u0301Ali", name: "A", weightKg: 10, ageYears: 5 };
  assert.deepEqual(BK.dedupRestoreProfiles([orphan]), [orphan]);
  // Lab-history duplicate refusal is untouched (lists not deduped).
  const hist = BK.mergeRestoreAdditions(
    [{ id: "h1" }, { id: "h1" }], [], [], 200);
  assert.ok(hist.problem, "history duplicates still refuse");
});

// ── Wiring census: persistence + export + active-id ───────────
await test("m-a25 wiring: heal-persist initial+reload, export deduped, counts deduped", () => {
  // Heal decision + both call sites write the merged roster.
  assert.match(weight, /const rosterHealWrite = \(/);
  assert.match(weight, /canonicalProfileRoster\(rawArr, MAX_PROFILES\)\.ok/);
  assert.equal((weight.match(/rosterHealWrite\(rawArr, (mergedLoad|next)\)/g) ?? []).length, 2,
    "initial load + reload heal sites");
  assert.match(weight, /const healLoad = rosterHealWrite\(rawArr, mergedLoad\);/);
  assert.match(weight, /const healReload = rosterHealWrite\(rawArr, next\);/);
  // Stored-blank patient retry lands the roster too: 6 load
  // sites, every one merging/deduping.
  assert.equal((weight.match(/storedProfiles\(arr\)/g) ?? []).length, 6);
  // Loop28B m-a27: +2 recovery merges (initial + reconcile).
  assert.equal((weight.match(/mergeProfileRoster\(/g) ?? []).length, 8);
  // Folded active id re-persisted canonical at both find sites.
  assert.equal((weight.match(/activeVal !== active\.id/g) ?? []).length, 2);
  // Export gates/writes the deduped roster, never raw bytes;
  // import counts use it too; restore dedups all 3 profile lists.
  // Loop28B: doExport corrupt refusal reuses the lib wording.
  assert.equal((tool.match(/backupExportProfiles\(/g) ?? []).length, 3,
    "readCurrent count + doExport corrupt + doExport");
  assert.match(tool, /const profiles = exportable\.profiles;/);
  assert.doesNotMatch(tool, /buildBackup\(profilesRaw/);
  // Loop28B m-b27: +2 dedup sites in restore-refusal advice.
  assert.equal((tool.match(/dedupRestoreProfiles\(/g) ?? []).length, 6,
    "target + baseline + current + readCurrent count + advice x2");
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
