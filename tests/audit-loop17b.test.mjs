/**
 * Re-audit loop 16-2 regression tests — FIX LOOP 17B
 * (identity/emergency). Misleading 2 / Minor 4 exact scenarios vs
 * compiled lib + source census for async persist guards.
 * Run: TMPDIR=~/workspace/.tmp-test node tests/audit-loop17b.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop17b-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/patientContext.ts", "lib/plausibility.ts", "lib/syncBackup.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const R = (p) => require(join(outDir, p));
const SB = R("syncBackup.js");
const src = (p) => readFileSync(join(appDir, p), "utf8");
const results = [];
const test = (name, fn) => { try { fn(); results.push(`PASS ${name}`); } catch (e) { results.push(`FAIL ${name}: ${e.message}`); } };
const fav = src("context/FavoritesContext.tsx");
const weight = src("context/WeightContext.tsx");
const tool = src("app/tool/[id].tsx");
const retryBlock = fav.slice(fav.indexOf("const retryReadAfterFailure"),
  fav.indexOf("if (!loaded) return; // never clobber"));

// ── M-A16 retry must not land across sign-out ────────────────────
test("M-A16 retry landing guard is owner !== uid (uid null included), old guard gone", () => {
  assert.match(retryBlock, /if \(owner && owner !== uid\) \{/);
  assert.doesNotMatch(retryBlock, /owner && uid && owner !== uid/);
  // merge path is only reachable past that guard
  assert.ok(retryBlock.indexOf("owner !== uid") < retryBlock.indexOf("const merged ="),
    "identity guard must precede the merge");
});
test("M-A16 mismatch branches: signed-in preserve, anonymous toggle claims, empty preserves", () => {
  assert.match(retryBlock, /if \(uid\) \{\s*preserveStoredRef\.current = true;/);
  assert.match(retryBlock, /else if \(itemsRef\.current\.length > 0\) \{[^}]*ownerRef\.current = null;[^}]*updateItems\(\[\.\.\.itemsRef\.current\]\)/s);
  assert.match(retryBlock, /\} else \{\s*preserveStoredRef\.current = true;\s*\}/);
  // no merge/show of the other account's list on any mismatch branch
  const mismatch = retryBlock.slice(retryBlock.indexOf("if (owner && owner !== uid)"),
    retryBlock.indexOf("// Union semantics"));
  assert.doesNotMatch(mismatch, /updateItems\(merged\)|ownerRef\.current = owner/);
});
test("M-A16 sign-out with unread stored list skips clear-persist; anonymous claim in persist gate", () => {
  assert.match(fav, /if \(prev && !uid && readFailedRef\.current\) \{[^}]*skipSignOutClearPersistRef\.current = true;/s);
  assert.match(fav, /if \(preserveStoredRef\.current && !currentUidRef\.current &&\s*items\.length > 0 && !readFailedRef\.current\)\s*preserveStoredRef\.current = false; \/\/ anonymous toggle claims the slot/);
  // preserve still blocks signed-in / read-failed persists
  assert.match(fav, /else if \(preserveStoredRef\.current && readFailedRef\.current\)\s*retryAndSurface\(\);\s*if \(preserveStoredRef\.current\) return; \/\/ m4/);
});

// ── M-B16 migrate/keep claim triggers + awaits recovery ──────────
test("M-B16 snapshot migrate/keep triggers retry and withholds synced while unread", () => {
  const snap = fav.slice(fav.indexOf("const applyRemoteSnapshot"),
    fav.indexOf("// Subscribe to the user's cloud favorites"));
  assert.match(snap, /if \(action === "migrate" \|\| action === "keep"\) \{/);
  assert.match(snap, /if \(readFailedRef\.current \|\| readRetryPromiseRef\.current\) \{[^}]*setSyncMessage\("Syncing favorites — recovering stored favorites…"\)[^}]*Promise\.all\(\[uploads, retryReadAfterFailure\(\)\]\)/s); // loop18B M-B17 strengthened
  assert.match(snap, /Stored favorites could not be read yet — sync incomplete/);
});
test("M-B16 syncNow migrate/keep awaits retry; incomplete recovery is not synced", () => {
  const syncNow = fav.slice(fav.indexOf("const syncNow"), fav.indexOf("const toggleFav"));
  assert.match(syncNow, /if \(readFailedRef\.current \|\| readRetryPromiseRef\.current\) \{\s*const recovered = await retryReadAfterFailure\(\);/); // loop18B M-B17 strengthened
  assert.match(syncNow, /if \(!recovered \|\| readFailedRef\.current \|\| preserveStoredRef\.current\) \{[^}]*sync incomplete, try again"[^}]*return false;/s); // loop18B M-B17 preserve re-check
  // the await sits before the synced-success report
  assert.ok(syncNow.indexOf("await retryReadAfterFailure()") <
    syncNow.indexOf('setSyncMessage("Favorites synced successfully")'));
  // recovered uploads are awaited inside the retry flight
  assert.match(retryBlock, /await Promise\.allSettled\(\s*recovered\.map\(\(item\) => writeFavorite\(item, uid\)\)\)/);
  // concurrent triggers share one flight
  assert.match(retryBlock, /if \(readRetryPromiseRef\.current\) return readRetryPromiseRef\.current;/);
});

// ── m-a honest toggle messages ───────────────────────────────────
test("m-a toggle catch/success never claim saved-locally under preserve/read-failed", () => {
  const toggle = fav.slice(fav.indexOf("const toggleFav"));
  assert.match(toggle, /preserveStoredRef\.current \|\| readFailedRef\.current\s*\? "Cloud sync unavailable; held on screen only, not saved locally yet"\s*: "Saved locally; cloud sync unavailable"/);
  assert.match(toggle, /preserveStoredRef\.current \|\| readFailedRef\.current\s*\? "Saved to cloud; local copy held until sync completes"/);
});
test("m-a anonymous toggles under preserve/read-failed surface a message", () => {
  const toggle = fav.slice(fav.indexOf("const toggleFav"));
  const anon = toggle.slice(toggle.indexOf("if (!user?.id) {"), toggle.indexOf('setSyncStatus("syncing")'));
  assert.match(anon, /readFailedRef\.current/);
  assert.match(anon, /not saved locally yet/);
  assert.match(anon, /preserveStoredRef\.current && updated\.length === 0/);
  assert.match(anon, /else if \(preserveStoredRef\.current\) \{[^}]*setSyncMessage\("Saved locally"\)/s);
  // same false claim removed from snapshot/syncNow error paths
  assert.equal((fav.match(/held on screen only, not saved locally yet/g) ?? []).length, 3);
});

// ── m-b I/O delete-last in held state = clear ────────────────────
test("m-b held stored+new state tracked; delete-last discards stored like clear", () => {
  assert.match(tool, /const ioHeldStoredRef = useRef\(false\);/);
  assert.match(tool, /ioHeldStoredRef\.current = true; \/\/ m-b: held state entered/);
  assert.match(tool, /Clear the chart \(or delete all new entries\) to discard the stored chart/);
  const del = tool.slice(tool.indexOf("const deleteIoEntry"), tool.indexOf("const confirmIoSamePatient"));
  assert.match(del, /if\(ioHeldStoredRef\.current &&\s*ioEntriesRef\.current\.filter\(x=>x\.id!==id\)\.length===0\)\{[^}]*ioClearedBeforeLoadRef\.current = true;[^}]*ioLoadFailedRef\.current = false;/s);
  const clear = tool.slice(tool.indexOf("const clearIoChart"), tool.indexOf("const startIoEdit"));
  assert.match(clear, /ioHeldStoredRef\.current = false;/);
  // retry landing still aborts after that discard
  assert.match(tool, /if\(!ioLoadFailedRef\.current \|\| ioClearedBeforeLoadRef\.current\) return;/);
});

// ── m-c patient retry label + deferred identity write ────────────
test("m-c retryPatientRead re-reads active profile + roster and validates the label", () => {
  const retry = weight.slice(weight.indexOf("const retryPatientRead"),
    weight.indexOf("const persist = useCallback"));
  assert.match(retry, /AsyncStorage\.getItem\("picu_active_profile"\)/);
  assert.match(retry, /AsyncStorage\.getItem\("picu_profiles_v1"\)/);
  // Loop25B m-e24: stored active id folds canonical before find.
  assert.match(retry, /const active = roster\.find\(\(p\) => p\.id === canonicalActiveProfileId\(activeVal\)\) \?\? null;/);
  // Loop30-2 m-b29: label restore also gated on no reload owning roster.
  assert.match(retry, /if \(!rosterOwnedByReload && active && profileMatchesPatient\(active, s\)\) \{[^}]*setActiveProfileId\(active\.id\)/s);
  assert.match(retry, /\} else if \(activeVal && !rosterOwnedByReload\) \{[^}]*AsyncStorage\.removeItem\("picu_active_profile"\)/s);
  // stored-blank: dangling id removed, session-set id flushed
  // Loop28B m-a27: flush is guarded (damaged/unread/session-only defer).
  assert.match(retry, /if \(activeProfileIdRef\.current\) flushActiveProfileId\(\);\s*else if \(activeVal\) AsyncStorage\.removeItem\("picu_active_profile"\);/);
});
test("m-c setIdentity defers the active-id write while stored patient unread; persist flushes", () => {
  const setId = weight.slice(weight.indexOf("const setIdentity"),
    weight.indexOf("One mutation path"));
  // Loop28B m-a27: deferral also covers damaged/unread roster + session-only.
  assert.match(setId, /if \(id && !patientReadFailedRef\.current &&\s*!profilesReadFailedRef\.current &&\s*!rosterPreservationRef\.current\.corrupt &&\s*!unpersistedProfileIdsRef\.current\.has\(id\)\)\s*AsyncStorage\.setItem\("picu_active_profile", id\);/);
  assert.doesNotMatch(setId, /if \(id\) AsyncStorage\.setItem/);
  const persist = weight.slice(weight.indexOf("const persist = useCallback"),
    weight.indexOf("const setIdentity"));
  assert.match(persist, /explicitBoundary \|\| \(s\.weightConfirmed && s\.ageConfirmed\)\) \{\s*patientReadFailedRef\.current = false;[^}]*if \(activeProfileIdRef\.current\)[^}]*else AsyncStorage\.removeItem\("picu_active_profile"\);/s);
});

// ── m-d sanitize invisible/bidi + padding (exact probes) ─────────
test("m-d U+061C/200B-200D/2060/FEFF rejected in id/label; optional fields dropped", () => {
  const bad = ["\u061c", "\u200b", "\u200c", "\u200d", "\u2060", "\ufeff", "\u180e"];
  for (const ch of bad) {
    assert.equal(SB.sanitizeFavItems([{ id: `a${ch}b`, type: "drug", label: "X" }]).length, 0,
      `id with U+${ch.codePointAt(0).toString(16)} must drop`);
    // loop20B m-b19: a single ZWNJ/ZWJ between letters is legit
    // orthography in a LABEL (id above stays strict); edge
    // joiners still drop.
    if (ch === "\u200c" || ch === "\u200d") {
      assert.equal(SB.sanitizeFavItems([{ id: "ok", type: "drug", label: `X${ch}Y` }]).length, 1);
      assert.equal(SB.sanitizeFavItems([{ id: "ok", type: "drug", label: `X${ch}` }]).length, 0);
    } else {
      assert.equal(SB.sanitizeFavItems([{ id: "ok", type: "drug", label: `X${ch}Y` }]).length, 0,
        `label with U+${ch.codePointAt(0).toString(16)} must drop`);
    }
    assert.ok(SB.CONTROL_OR_BIDI_RE.test(ch));
  }
  const out = SB.sanitizeFavItems([{ id: "ok2", type: "drug", label: "Adrenaline",
    category: "a\u200bb", route: "IV", notes: "n\u061cx", color: "#F00" }]);
  assert.equal(out[0].category, undefined);
  assert.equal(out[0].notes, undefined);
  assert.equal(out[0].route, "IV");
});
test("m-d space-padded id/label normalize and dedupe; calc ids normalize", () => {
  const out = SB.sanitizeFavItems([
    { id: " c ", type: "drug", label: " Z ", category: " Cat ", route: " IV ", notes: " note " },
    { id: "c", type: "drug", label: "Duplicate" },
  ]);
  assert.deepEqual(out, [{ id: "c", type: "drug", label: "Z", color: "#64748B",
    category: "Cat", route: "IV", notes: "note" }]);
  const v = SB.validateSyncBackup({ weightKg: 10, age: 5,
    calcFavorites: [" a ", "a", "b\u200bc", "  "] });
  assert.deepEqual(v.calcFavorites, ["a"]);
  // history ids/names padded or invisible-marked are corrupt
  assert.equal(SB.validSyncHistoryEntry({ drugId: " a", drugName: "A", weightKg: 10, summary: "", at: 1 }), false);
  assert.equal(SB.validSyncHistoryEntry({ drugId: "a", drugName: "A\u061cB", weightKg: 10, summary: "", at: 1 }), false);
  // WeightContext boundaries share the one expanded regex
  assert.match(weight, /canonicalCalcFavoriteIds, canonicalPatientProfile,/); // loop24B canonical gate // loop18B m-a17 shared validator; loop19B m-a18 normaliser
  assert.doesNotMatch(weight, /\\u200e\\u200f\\u202a/);
});
test("regression: ordinary favorites/history/backup sanitize unchanged", () => {
  const out = SB.sanitizeFavItems([
    { id: "adrenaline", type: "drug", label: "Adrenaline", color: "#DC2626", route: "IV" },
    { id: "gcs", type: "tool", label: "GCS Calculator" },
  ]);
  assert.deepEqual(out.map((x) => x.id), ["adrenaline", "gcs"]);
  assert.equal(out[0].color, "#DC2626");
  assert.equal(SB.validSyncHistoryEntry(
    { drugId: "a", drugName: "Adrenaline", weightKg: 10, summary: "0.1 mg", at: Date.now() }), true);
  const v = SB.validateSyncBackup({ weightKg: 10, age: 5, calcFavorites: ["x", "y"] });
  assert.deepEqual(v.calcFavorites, ["x", "y"]);
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
