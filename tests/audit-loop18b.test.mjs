/**
 * Re-audit loop 17-2 regression tests — FIX LOOP 18B
 * (identity/emergency). Misleading 2 / Minor 1 exact scenarios vs
 * compiled lib + source census for async persist guards.
 * Run: TMPDIR=~/workspace/.tmp-test node tests/audit-loop18b.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop18b-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/patientContext.ts", "lib/plausibility.ts", "lib/syncBackup.ts", "lib/backup.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const SB = R("syncBackup.js");
const BK = R("backup.js");
const src = (p) => readFileSync(join(appDir, p), "utf8");
const results = [];
const test = (name, fn) => { try { fn(); results.push(`PASS ${name}`); } catch (e) { results.push(`FAIL ${name}: ${e.message}`); } };
const fav = src("context/FavoritesContext.tsx");
const weight = src("context/WeightContext.tsx");
const backup = src("lib/backup.ts");
const retryBlock = fav.slice(fav.indexOf("const retryReadAfterFailure"),
  fav.indexOf("if (!loaded) return; // never clobber"));
const snap = fav.slice(fav.indexOf("const applyRemoteSnapshot"),
  fav.indexOf("// Subscribe to the user's cloud favorites"));
const syncNow = fav.slice(fav.indexOf("const syncNow"), fav.indexOf("const toggleFav"));
const ids = (arr) => arr.map((x) => x.id);

// ── M-A17 retry flight must not land stale over toggles ──────────
test("M-A17 delta rebase: toggle-add during upload survives, toggle-remove stays removed", () => {
  // Audit trace 1: stored [X,Y], screen [X] at merge, merged [X,Y],
  // recovered [Y] upload slow; user adds Z / removes X meanwhile.
  const merged = [{ id: "X" }, { id: "Y" }];
  const captured = [{ id: "X" }];
  assert.deepEqual(ids(SB.applyFavDelta(merged, captured, [{ id: "X" }, { id: "Z" }])),
    ["X", "Y", "Z"], "Z added during upload must not be erased by the landing");
  assert.deepEqual(ids(SB.applyFavDelta(merged, captured, [])),
    ["Y"], "X removed during upload must not be resurrected by the landing");
  // No toggle during upload: merged lands whole.
  assert.deepEqual(ids(SB.applyFavDelta(merged, captured, captured)), ["X", "Y"]);
});
test("M-A17 flight captures screen+gen at merge, rebases landing, readFailed stands during upload", () => {
  assert.match(retryBlock, /const capturedAtMerge = itemsRef\.current;/);
  assert.match(retryBlock, /const genAtMerge = authoritativeApplyGenRef\.current;/);
  assert.match(retryBlock,
    /updateItems\(applyFavDelta\(merged, capturedAtMerge, itemsRef\.current\)\);/);
  assert.doesNotMatch(retryBlock, /updateItems\(merged\)/);
  // readFailed is NOT cleared before the awaited upload any more:
  // the only clears are mismatch branch, gen-abort, and landing.
  const uploadAt = retryBlock.indexOf("await Promise.allSettled(");
  const mergeAt = retryBlock.indexOf("const merged =");
  assert.doesNotMatch(retryBlock.slice(mergeAt, uploadAt), /readFailedRef\.current = false;/);
  assert.ok(retryBlock.indexOf("readFailedRef.current = false;", uploadAt) > uploadAt);
});
test("M-A17 authoritative apply during upload aborts landing + deletes cloud resurrection", () => {
  assert.match(retryBlock,
    /if \(authoritativeApplyGenRef\.current !== genAtMerge\) \{/);
  const abort = retryBlock.slice(
    retryBlock.indexOf("if (authoritativeApplyGenRef.current !== genAtMerge)"),
    retryBlock.indexOf("readFailedRef.current = false;\n        // Rebase"));
  // Loop19B M-A18 strengthened: abort cleanup re-writes the
  // authoritative version of recovered items still on screen
  // AND deletes resurrections (favAbortCleanup, loop19b suite).
  assert.match(abort, /const cleaned = await runAbortCleanup\(recovered, uid\);/);
  assert.match(fav, /const \{ rewrite, deleteIds \} = favAbortCleanup\(/);
  assert.doesNotMatch(abort, /updateItems\(/); // authoritative list stands, no stale landing/persist
  // both authoritative apply paths bump the generation + record ids
  assert.equal((fav.match(/authoritativeApplyGenRef\.current\+\+;/g) ?? []).length, 2);
  assert.equal((fav.match(/authoritativeIdsRef\.current = new Set\(remoteItems\.map/g) ?? []).length, 2);
  // cleanup failure surfaces instead of leaving "synced" standing
  assert.match(snap, /Stored favorites could not be reconciled yet — sync incomplete/);
  assert.match(syncNow, /const flightOk = await readRetryPromiseRef\.current;/);
});

// ── M-B17 migrate/keep must not report synced while preserve ─────
test("M-B17 retry mismatch branch returns distinct false when preserve (re-)armed", () => {
  const mismatch = retryBlock.slice(retryBlock.indexOf("if (owner && owner !== uid)"),
    retryBlock.indexOf("// Union semantics"));
  // anonymous claim persisted = true; preserve branches = false
  assert.match(mismatch, /updateItems\(\[\.\.\.itemsRef\.current\]\); \/\/ persist claims the slot\s*return true;/);
  assert.match(mismatch, /\} else \{\s*preserveStoredRef\.current = true;\s*\}[\s\S]*return false;/);
  assert.doesNotMatch(mismatch, /preserveStoredRef\.current = true;[^}]*return true;/s);
});
test("M-B17 snapshot claim awaits uploads+recovery and re-checks preserve before synced", () => {
  // uploads awaited/checked, no fire-and-forget in the claim path
  assert.match(snap, /const uploads = Promise\.allSettled\(\s*local\.map\(\(item\) => writeFavorite\(item, uid\)\)\);/);
  assert.doesNotMatch(snap, /forEach\(\(item\) => \{ writeFavorite\(item, uid\)\.catch/);
  assert.match(snap, /Promise\.all\(\[uploads, retryReadAfterFailure\(\)\]\)/);
  // Loop19B M-B18 strengthened: synced also requires the
  // toggle-delta reconcile and no failed toggle ids outstanding.
  assert.match(snap, /if \(reconcile\.ok && recoveryOk &&[\s\S]*?!preserveStoredRef\.current &&\s*failedCloudIdsRef\.current\.size === 0\) \{[^}]*setSyncStatus\("synced"\)/);
  assert.match(snap, /Previous account's stored favorites are preserved on this device — local copy not saved yet, sync incomplete/);
  // no-unread path also withholds synced until uploads settle
  assert.match(snap, /void uploads\.then\(\(upResults\) => settleClaim\(upResults, true\)\);/);
  // a later authoritative apply reports itself; claim must not overwrite
  // Loop19B: superseded claim undoes its uploads (M-A18), then returns.
  assert.match(snap, /if \(authoritativeApplyGenRef\.current !== genAtClaim\) \{[\s\S]*?runAbortCleanup\(local, uid\)/);
});
test("M-B17 syncNow re-checks preserve after recovery and before synced-success", () => {
  assert.match(syncNow,
    /if \(!recovered \|\| readFailedRef\.current \|\| preserveStoredRef\.current\) \{[^}]*return false;/s);
  const finalGuard = syncNow.slice(syncNow.indexOf("if (preserveStoredRef.current) {",
    syncNow.indexOf("flightOk")));
  assert.ok(finalGuard.indexOf("return false;") <
    finalGuard.indexOf('setSyncMessage("Favorites synced successfully")'),
    "preserve guard must precede the synced-success report");
  assert.match(syncNow, /if \(readFailedRef\.current \|\| readRetryPromiseRef\.current\) \{\s*const recovered = await retryReadAfterFailure\(\);/);
});

// ── m-a17 one shared profile validator at both boundaries ────────
test("m-a17 audit probes: padded/bidi/control id+name profiles reject at import", () => {
  const mk = (profiles) => BK.parseBackup(JSON.stringify({
    format: "peadscal-backup", version: 1, profiles, labHistory: [],
  }));
  const base = { id: "p1", name: "Ali", weightKg: 10, ageYears: 5 };
  assert.equal(mk([base]).ok, true);
  for (const bad of [
    { ...base, id: " p1 " }, { ...base, name: " Ali " },
    { ...base, name: "Ali\u200b" }, { ...base, name: "Ali\u202e" },
    { ...base, id: "p\n1" }, { ...base, id: "p\u200b1" },
    { ...base, id: "x".repeat(81) }, { ...base, name: "Ali\u061c" },
  ]) assert.equal(mk([bad]).ok, false, JSON.stringify(bad));
  // export gate agrees (own export never rejected by own import)
  assert.equal(BK.backupExportProblem([base], []), null);
  assert.ok(BK.backupExportProblem([{ ...base, name: " Ali " }], []));
  assert.ok(BK.backupExportProblem([{ ...base, id: "p\u200b1" }], []));
});
test("m-a17 validPatientProfile is the single gate in WeightContext + backup", () => {
  assert.match(weight, /arr\.map\(canonicalPatientProfile\)/); // loop24B load canonicaliser
  assert.match(backup, /import \{ canonicalPatientProfile, canonicalProfileRoster, validPatientProfile \} from "\.\/syncBackup";/); // loop24B + loop26B m-a25 roster
  assert.match(backup, /function validProfile\(v: unknown\): v is BackupProfile \{\s*return validPatientProfile\(v\);\s*\}/);
  // old drifted copies gone: backup control-only regex, WeightContext id-unchecked copy
  assert.doesNotMatch(backup, /\\u0000-\\u001f\\u007f/);
  assert.doesNotMatch(weight, /p\.id\.length > 0 &&\s*typeof p\.name/);
  // behavioural identity: same verdicts the store reload would give
  for (const p of [
    { id: "p1", name: "Ali", weightKg: 10, ageYears: -1 },
    { id: " p1", name: "Ali", weightKg: 10, ageYears: 5 },
    { id: "p1", name: "Ali ", weightKg: 10, ageYears: 5 },
    { id: "p1", name: "Ali", weightKg: 0.4, ageYears: 5 },
    { id: "p1", name: "Ali", weightKg: 10, ageYears: -0.5 },
  ]) assert.equal(SB.validPatientProfile(p),
    BK.parseBackup(JSON.stringify({ format: "peadscal-backup", version: 1,
      profiles: [p], labHistory: [] })).ok, JSON.stringify(p));
});
test("m-a17 probe ring: U+00AD/034F/206A/FE0F/tag chars rejected in fav id/label + profile", () => {
  const bad = ["\u00ad", "\u034f", "\u206a", "\u206f", "\ufe0f", "\u{E0041}"];
  for (const ch of bad) {
    assert.ok(SB.CONTROL_OR_BIDI_RE.test(ch),
      `U+${ch.codePointAt(0).toString(16)} must match`);
    assert.equal(SB.sanitizeFavItems([{ id: `a${ch}b`, type: "drug", label: "X" }]).length, 0);
    assert.equal(SB.sanitizeFavItems([{ id: "ok", type: "drug", label: `X${ch}Y` }]).length, 0);
    assert.equal(SB.validPatientProfile(
      { id: "p1", name: `Ali${ch}`, weightKg: 10, ageYears: 5 }), false);
  }
});
test("regression: ordinary profiles/favorites/backup round-trip unchanged", () => {
  const prof = { id: "pabc-123", name: "Ali Raza", weightKg: 12.5, ageYears: 4 };
  assert.equal(SB.validPatientProfile(prof), true);
  const parsed = BK.parseBackup(BK.serializeBackup(
    BK.buildBackup([prof], [], new Date().toISOString())));
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.profiles, [prof]);
  const out = SB.sanitizeFavItems([
    { id: "adrenaline", type: "drug", label: "Adrenaline", color: "#DC2626", route: "IV" },
  ]);
  assert.deepEqual(ids(out), ["adrenaline"]);
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
