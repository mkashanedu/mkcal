/**
 * Re-audit loop 26-2 regression tests — FIX LOOP 27B
 * (identity/profiles/export). m-a26: Undo dedup ignored the
 * cap window and restored the outside-window twin copy.
 * m-b26: non-heal whole-roster writes bypassed the lossless
 * guard (invalid dropped / over-cap truncated / corrupt
 * overwritten with no roster action). m-c26: over-cap export
 * message misdescribed the window-drop subcase and its
 * delete instruction silently dropped invisible profiles.
 * Fix: cap-window-aware dedupRestoreProfiles (roster/export
 * copy, never truncates), unrepresentedProfileRecords
 * preservation on every necessary whole-roster write with
 * corrupt-byte suppression, distinct counted over-cap vs
 * window-drop export messages. Exact scenarios vs compiled
 * lib + source census for the async wiring.
 * Run: TMPDIR=~/workspace/.tmp-fix27-b node tests/loop27b-identity.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop27b-"));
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
// Cap-window twin roster (reaudit m-a26 probe): 201 raw, the
// roster/export copy is new/11 kg inside the newest-200 window.
const capWindowTwin = () => [
  p("caf\u00e9", "old", 10),
  ...Array.from({ length: 199 }, (_, i) => p(`s${i}`)),
  { id: "cafe\u0301", name: "new", weightKg: 11, ageYears: 5 },
];
const visibleRoster = (raw, max = 200) => PC.mergeProfileRoster(
  raw.map(SB.canonicalPatientProfile).filter(Boolean), [], max);
// Records are noted ONCE at read time (WeightContext
// rosterPreservationRef); a later save/delete writes those
// records ahead of the updated visible roster — recomputing
// from raw after a delete would wrongly re-add the deleted id.
const loadRecords = (raw, visible, max = 200) =>
  SB.unrepresentedProfileRecords(
    raw, new Set(visible.map((x) => x.id)), max);
const preservedWrite = (raw, visible, max = 200) => [
  ...loadRecords(raw, visible, max), ...visible,
];
const writeAfter = (records, visible) => [...records, ...visible];

// ── m-a26 Undo dedup keeps the roster/export copy ─────────────
await test("m-a26 cap-window twin Undo restores in-window copy, not outside", () => {
  const raw = capWindowTwin();
  const deduped = BK.dedupRestoreProfiles(raw);
  assert.equal(deduped.length, 200);
  const cafe = deduped.find((x) => x.id === "caf\u00e9");
  assert.equal(cafe.name, "new");
  assert.equal(cafe.weightKg, 11);
  // Exactly the roster/export copy, byte for byte.
  assert.deepEqual(deduped, SB.canonicalProfileRoster(raw, 200).profiles);
  assert.deepEqual(deduped, BK.backupExportProfiles(raw).profiles);
  assert.deepEqual(deduped, visibleRoster(raw));
  // Undo over an imported baseline writes new/11 kg.
  const baseline = [p("imp", "Imported")];
  const merged = BK.mergeRestoreAdditions(
    deduped, BK.dedupRestoreProfiles(baseline),
    BK.dedupRestoreProfiles(baseline), 200);
  assert.equal(merged.problem, null);
  assert.equal(merged.entries.length, 200);
  assert.equal(
    merged.entries.find((x) => x.id === "caf\u00e9").weightKg, 11);
});
await test("m-a26 current-side kept addition is the in-window copy too", () => {
  const baseline = [p("imp", "Imported")];
  const merged = BK.mergeRestoreAdditions(
    BK.dedupRestoreProfiles(baseline),
    BK.dedupRestoreProfiles(baseline),
    BK.dedupRestoreProfiles(capWindowTwin()), 200);
  // Imported profile deleted since (kept deleted), 200
  // current additions kept — including new/11, not old/10.
  assert.equal(merged.problem, null, JSON.stringify(merged));
  assert.equal(merged.entries.length, 200);
  assert.equal(
    merged.entries.find((x) => x.id === "caf\u00e9").weightKg, 11);
  const current = BK.dedupRestoreProfiles(capWindowTwin());
  assert.equal(current.find((x) => x.id === "caf\u00e9").name, "new");
  // Smaller cap, same shape, merge succeeds keeping new.
  const small = [
    p("caf\u00e9", "old", 10), p("a"), p("b"),
    { id: "cafe\u0301", name: "new", weightKg: 11, ageYears: 5 },
  ];
  const kept = BK.mergeRestoreAdditions(
    BK.dedupRestoreProfiles([p("imp")], 3),
    BK.dedupRestoreProfiles([p("imp")], 3),
    BK.dedupRestoreProfiles(small, 3), 3);
  assert.equal(kept.problem, null, JSON.stringify(kept));
  assert.equal(
    kept.entries.find((x) => x.id === "caf\u00e9").weightKg, 11);
});
await test("m-a26 dedup never truncates; anti-laundering preserved", () => {
  // 250 unique: stays 250, merge cap refuses truthfully.
  const unique250 = Array.from({ length: 250 }, (_, i) => p(`u${i}`));
  assert.equal(BK.dedupRestoreProfiles(unique250).length, 250);
  assert.ok(BK.mergeRestoreAdditions(
    BK.dedupRestoreProfiles(unique250), [], [], 200).problem);
  // Window-drop shape: all 200 unique kept (lossless restore).
  const truncating = [
    ...Array.from({ length: 50 }, (_, i) => p(`old${i}`)),
    ...Array.from({ length: 150 }, (_, i) => p(`s${i}`)),
    ...Array.from({ length: 50 }, (_, i) => p(`s${i}`, "dup")),
  ];
  const deduped = BK.dedupRestoreProfiles(truncating);
  assert.equal(deduped.length, 200);
  assert.equal(new Set(deduped.map((x) => x.id)).size, 200);
  // Invalid entry + cap-window twin: twin keeps in-window
  // copy, invalid stays verbatim and uncounted.
  const orphan = { id: "\u0301Ali", name: "A", weightKg: 10, ageYears: 5 };
  const mixed = BK.dedupRestoreProfiles([orphan, ...capWindowTwin()]);
  assert.deepEqual(mixed[0], orphan);
  assert.equal(mixed.find((x) => x.id === "caf\u00e9").name, "new");
  // Malformed duplicates and valid+padded same-id still refuse.
  assert.ok(BK.mergeRestoreAdditions(
    BK.dedupRestoreProfiles([{ id: "a" }, { id: "a" }]), [], [], 200).problem);
  const padded = BK.mergeRestoreAdditions(
    BK.dedupRestoreProfiles(
      [p("a", "A"), { id: "a", name: " A ", weightKg: 10, ageYears: 5 }]),
    [], [], 200);
  assert.ok(padded.problem, "padded duplicate still refuses");
});
await test("m-a26 sweep: ok => roster exactly; unique/invalid never lost", () => {
  let seed = 0x27b;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const ids = ["a", "b", "caf\u00e9", "cafe\u0301", "c", "a  b", "a b"];
  const orphan = { id: "\u0301x", name: "O", weightKg: 9, ageYears: 4 };
  for (let s = 0; s < 3000; s++) {
    const max = 1 + Math.floor(rnd() * 6);
    const raw = Array.from({ length: Math.floor(rnd() * 14) },
      (_, i) => rnd() < 0.1 ? { ...orphan }
        : p(ids[Math.floor(rnd() * ids.length)], `n${i}`));
    const deduped = BK.dedupRestoreProfiles(raw, max);
    const canonical = raw.map(SB.canonicalPatientProfile);
    const uniqueIds = [...new Set(
      canonical.filter(Boolean).map((x) => x.id))].sort();
    assert.deepEqual(
      deduped.filter((x) => SB.canonicalPatientProfile(x))
        .map((x) => x.id).sort(),
      uniqueIds, "every unique canonical id kept exactly once");
    assert.equal(
      deduped.filter((x) => !SB.canonicalPatientProfile(x)).length,
      canonical.filter((x) => !x).length, "invalid verbatim count kept");
    const roster = SB.canonicalProfileRoster(raw, max);
    if (roster.ok) assert.deepEqual(deduped, roster.profiles);
  }
});

// ── m-b26 preservation: no silent loss on whole-roster writes ─
await test("m-b26 invalid/over-cap/window-drop records preserved on write", () => {
  const orphan = { id: "\u0301Ali", name: "A", weightKg: 10, ageYears: 5 };
  const invalidRaw = [orphan, p("a"), p("b")];
  const invalidVisible = visibleRoster(invalidRaw);
  assert.equal(invalidVisible.length, 2);
  const invalidWrite = preservedWrite(invalidRaw, invalidVisible);
  assert.deepEqual(invalidWrite[0], orphan, "invalid verbatim re-attached");
  assert.equal(invalidWrite.length, 3);
  // Export still refuses invalid truthfully after the write.
  assert.match(BK.backupExportProfiles(invalidWrite).problem,
    /not shown in the profile list/);
  // 250 unique: visible 200, 50 hidden preserved ahead.
  const unique250 = Array.from({ length: 250 }, (_, i) => p(`u${i}`));
  const visible = visibleRoster(unique250);
  assert.equal(visible.length, 200);
  assert.equal(visible[0].id, "u50");
  const write = preservedWrite(unique250, visible);
  assert.equal(write.length, 250);
  assert.deepEqual(write.map((x) => x.id), unique250.map((x) => x.id));
  // Delete 1 shown (directed): 249 remain, hidden kept.
  const afterDelete = writeAfter(loadRecords(unique250, visible),
    visible.filter((x) => x.id !== "u50"));
  assert.equal(afterDelete.length, 249);
  assert.ok(afterDelete.some((x) => x.id === "u0"), "hidden kept");
  assert.ok(!afterDelete.some((x) => x.id === "u50"));
  // Truncating/window-drop: 50 invisible preserved.
  const truncating = [
    ...Array.from({ length: 50 }, (_, i) => p(`old${i}`)),
    ...Array.from({ length: 150 }, (_, i) => p(`s${i}`)),
    ...Array.from({ length: 50 }, (_, i) => p(`s${i}`, "dup")),
  ];
  const tVisible = visibleRoster(truncating);
  assert.equal(tVisible.length, 150);
  const tWrite = preservedWrite(truncating, tVisible);
  assert.equal(tWrite.length, 200);
  assert.equal(new Set(tWrite.map((x) => x.id)).size, 200);
});
await test("m-b26 sweep: preserved write keeps every unique + invalid", () => {
  let seed = 0x27c;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const ids = ["a", "b", "caf\u00e9", "cafe\u0301", "c", "d", "e"];
  const orphan = { id: "\u0301x", name: "O", weightKg: 9, ageYears: 4 };
  for (let s = 0; s < 3000; s++) {
    const max = 1 + Math.floor(rnd() * 6);
    const raw = Array.from({ length: Math.floor(rnd() * 14) },
      (_, i) => rnd() < 0.1 ? { ...orphan }
        : p(ids[Math.floor(rnd() * ids.length)], `n${i}`));
    const visible = visibleRoster(raw, max);
    const write = preservedWrite(raw, visible, max);
    const canonical = raw.map(SB.canonicalPatientProfile);
    const uniqueIds = [...new Set(
      canonical.filter(Boolean).map((x) => x.id))].sort();
    assert.deepEqual(
      [...new Set(write.map(SB.canonicalPatientProfile)
        .filter(Boolean).map((x) => x.id))].sort(),
      uniqueIds, "no unique id lost on preserved write");
    assert.equal(
      write.filter((x) => !SB.canonicalPatientProfile(x)).length,
      canonical.filter((x) => !x).length, "invalid verbatim kept");
    // Visible roster is the tail: window keeps showing it.
    assert.deepEqual(write.slice(write.length - visible.length), visible);
    // Idempotent: re-reading the written bytes preserves the
    // same records (no growth, no drift).
    const visible2 = visibleRoster(write, max);
    const write2 = preservedWrite(write, visible2, max);
    assert.deepEqual(
      [...new Set(write2.map(SB.canonicalPatientProfile)
        .filter(Boolean).map((x) => x.id))].sort(), uniqueIds);
  }
});

// ── m-c26 truthful counted messages + delete flow ─────────────
await test("m-c26 over-cap message counted, hidden warned, flow works", () => {
  const unique201 = Array.from({ length: 201 }, (_, i) => p(`s${i}`));
  const msg201 = BK.backupExportProfiles(unique201).problem;
  assert.match(msg201, /201 different saved patient profiles/);
  assert.match(msg201, /over the 200-profile backup limit/);
  assert.match(msg201, /shows 200; the other 1 are stored but not shown/);
  assert.match(msg201, /does NOT delete those hidden ones/);
  assert.match(msg201, /Delete at least 1 shown profile/);
  // Following the instruction: delete 1 shown with
  // preservation, export succeeds with the hidden profile.
  const visible = visibleRoster(unique201);
  const after = writeAfter(loadRecords(unique201, visible),
    visible.filter((x) => x.id !== visible[0].id));
  const out = BK.backupExportProfiles(after);
  assert.equal(out.profiles.length, 200);
  assert.ok(out.profiles.some((x) => x.id === "s0"), "hidden exported");
  // 250 unique: delete 50 shown in total, then export 200.
  const unique250 = Array.from({ length: 250 }, (_, i) => p(`u${i}`));
  assert.match(BK.backupExportProfiles(unique250).problem,
    /Delete at least 50 shown profile/);
  const v250 = visibleRoster(unique250);
  const after50 = writeAfter(loadRecords(unique250, v250), v250.slice(50));
  assert.equal(BK.backupExportProfiles(after50).profiles.length, 200);
  // Roster reasons split with counts.
  assert.deepEqual(
    (({ reason, uniqueCount, visibleCount }) =>
      ({ reason, uniqueCount, visibleCount }))(
      SB.canonicalProfileRoster(unique250, 200)),
    { reason: "over-cap", uniqueCount: 250, visibleCount: 200 });
});
await test("m-c26 window-drop message truthful; delete-one flow exports hidden", () => {
  const truncating = [
    ...Array.from({ length: 50 }, (_, i) => p(`old${i}`)),
    ...Array.from({ length: 150 }, (_, i) => p(`s${i}`)),
    ...Array.from({ length: 50 }, (_, i) => p(`s${i}`, "dup")),
  ];
  assert.deepEqual(
    (({ reason, uniqueCount, visibleCount }) =>
      ({ reason, uniqueCount, visibleCount }))(
      SB.canonicalProfileRoster(truncating, 200)),
    { reason: "window-drop", uniqueCount: 200, visibleCount: 150 });
  const msg = BK.backupExportProfiles(truncating).problem;
  assert.match(msg, /200 different saved patient profiles, within the 200-profile/);
  assert.match(msg, /50 of them are stored outside/);
  assert.match(msg, /Delete any one shown profile/);
  assert.match(msg, /hidden profiles are kept, not discarded/);
  assert.doesNotMatch(msg, /exceed|over the 200-profile/);
  // Following it: delete 1 shown, export 199 incl. all hidden.
  const visible = visibleRoster(truncating);
  const after = writeAfter(loadRecords(truncating, visible),
    visible.filter((x) => x.id !== visible[0].id));
  const out = BK.backupExportProfiles(after);
  assert.equal(out.profiles.length, 199);
  assert.equal(
    out.profiles.filter((x) => x.id.startsWith("old")).length, 50);
  // Invalid / not-list messages truthful about remedy.
  assert.match(BK.backupExportProfiles([p("a", "A", 300)]).problem,
    /deleting shown profiles will not remove those records/);
  assert.match(BK.backupExportProfiles("corrupt").problem,
    /damaged.*left untouched.*will not overwrite/);
});

// ── Wiring census: every whole-roster write guarded ───────────
await test("m-b26 wiring: all WeightContext writes guarded, BackupTool explicit", () => {
  // Loop28-2 superseded counts: persist-retry write moved
  // into retryProfilesRead, +1 confirmed-recovery write
  // (its reconcile rewrite is censused in loop28b) = 10
  // single-line writes here, all still guarded variables.
  // Loop30-2 m-b29: +1 deferred-persist flush on mutex release.
  const writes = weight.match(
    /AsyncStorage\.setItem\("picu_profiles_v1", [^)]+\)/g) ?? [];
  assert.equal(writes.length, 11, writes.join(" | "));
  for (const w of writes)
    assert.match(w, /(rosterText|mergedText|healLoad|racingText|text|nextText|healReload)/,
      `guarded write: ${w}`);
  assert.doesNotMatch(weight,
    /setItem\("picu_profiles_v1", JSON\.stringify\((roster|merged|mergedLoad|updated|next)\)\)/,
    "no direct whole-roster write remains");
  // Preservation noted at every stored-roster read site:
  // retry x2 + mutation-before-load + initial + persist-retry
  // + reload = 6; guarded text built at 7 write sites
  // (heal x2 keep the canonical-ok gate).
  assert.equal((weight.match(/rosterPreservation\(/g) ?? []).length, 6);
  // Loop30-2 m-b29: +1 deferred-persist flush text.
  assert.equal((weight.match(/preservedRosterText\(/g) ?? []).length, 8);
  assert.equal((weight.match(/rosterHealWrite\(rawArr, (mergedLoad|next)\)/g) ?? []).length, 2);
  assert.equal((weight.match(/storedProfiles\(arr\)/g) ?? []).length, 6);
  // Loop28-2: +2 recovery merges (initial + reconcile).
  assert.equal((weight.match(/mergeProfileRoster\(/g) ?? []).length, 8);
  // Mutation-before-load writes only for a racing save;
  // pre-load save/delete persist is gated until load lands.
  assert.match(weight, /if \(racing\.length > 0 && mergedText/);
  assert.match(weight, /if \(!profilesLoadedRef\.current\) return;/);
  // Corrupt suppression: persist normal + persist-retry.
  // Loop28-2: corrupt noting goes through
  // noteRosterPreservation (warning state mirrors the ref).
  assert.match(weight, /if \(val && !rawArr\) \{\s+noteRosterPreservation\(\{ records: \[\], corrupt: true \}\);/);
  assert.match(weight, /const text = preservedRosterText\(pres, updated\);\s+if \(text\)\s+AsyncStorage\.setItem/);
  // BackupTool: exactly the 2 explicit replace/restore writes.
  assert.equal((tool.match(/AsyncStorage\.setItem\(\s*PROFILES_KEY/g) ?? []).length, 2);
  assert.match(tool, /JSON\.stringify\(pending\.profiles\)/);
  assert.match(tool, /JSON\.stringify\(confirm\.mergedProfiles\)/);
  // Counts describe distinct records; corrupt export refusal
  // is truthful, not the generic retry message.
  // Loop28-2: +2 dedup sites in restore-refusal advice.
  assert.equal((tool.match(/dedupRestoreProfiles\(/g) ?? []).length, 6,
    "readCurrent count + target/baseline/current + advice x2");
  assert.match(tool, /stored patient-profile data is damaged/);
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
