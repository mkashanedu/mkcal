/**
 * Re-audit loop 19-2 regression tests — FIX LOOP 20B
 * (identity/emergency). Misleading 3 / Minor 3 exact scenarios vs
 * compiled lib (fault-injected concurrency simulations) + source
 * census for the async claim/cleanup wiring.
 * Run: TMPDIR=~/workspace/.tmp-test node tests/loop20b.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop20b-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/patientContext.ts", "lib/plausibility.ts", "lib/syncBackup.ts", "lib/backup.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const SB = require(join(outDir, "syncBackup.js"));
const src = (p) => readFileSync(join(appDir, p), "utf8");
const fav = src("context/FavoritesContext.tsx");
const weight = src("context/WeightContext.tsx");
const results = [];
const test = async (name, fn) => {
  try { await fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
};
const ids = (arr) => arr.map((x) => x.id);
const item = (id, label = id, extra = {}) =>
  ({ id, type: "drug", label, color: "#DC2626", ...extra });

// Simulated device mirroring runAbortCleanup's loop exactly:
// recompute favAbortCleanup from current screen/authoritative
// whenever either moved during the awaited writes (bounded 5).
function makeDevice(screen, authoritative) {
  return {
    screen, authoritative, gen: 0,
    cloud: new Map(authoritative.map((x) => [x.id, x])),
    failed: new Set(),
  };
}
async function runCleanupLoop(dev, uploaded, duringWrites) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const screenAtStart = dev.screen;
    const genAtStart = dev.gen;
    const { rewrite, deleteIds } =
      SB.favAbortCleanup(uploaded, dev.authoritative, screenAtStart);
    // Fault injection: interleaving lands while writes fly,
    // then this attempt's writes land after it.
    if (duringWrites) duringWrites(attempt);
    for (const x of rewrite) dev.cloud.set(x.id, x);
    for (const id of deleteIds) dev.cloud.delete(id);
    if (dev.screen === screenAtStart && dev.gen === genAtStart) return true;
  }
  uploaded.forEach((x) => dev.failed.add(x.id));
  return false;
}

// ── M-A19 abort cleanup itself reconciled ───────────────────────
await test("M-A19 trace1 toggle-remove during cleanup rewrite: no resurrection", async () => {
  const xAuth = item("X", "X auth");
  const dev = makeDevice([xAuth], [xAuth]);
  dev.cloud.set("X", item("X", "X stale")); // stale upload landed
  const ok = await runCleanupLoop(dev, [item("X", "X stale")], (attempt) => {
    if (attempt === 0) { // toggle-remove X, its delete settles first
      dev.screen = [];
      dev.cloud.delete("X");
    }
  });
  assert.equal(ok, true);
  assert.ok(!dev.cloud.has("X"), "cleanup loop re-deleted X after its rewrite landed");
});
await test("M-A19 trace2 toggle re-add during cleanup delete: item survives", async () => {
  const dev = makeDevice([], []); // authoritative apply deleted Y
  dev.cloud.set("Y", item("Y", "Y stale")); // stale upload resurrected it
  const yNew = item("Y", "Y re-added");
  const ok = await runCleanupLoop(dev, [item("Y", "Y stale")], (attempt) => {
    if (attempt === 0) { // user re-adds Y-new, write settles first
      dev.screen = [yNew];
      dev.cloud.set("Y", yNew);
    }
  });
  assert.equal(ok, true);
  assert.equal(dev.cloud.get("Y").label, "Y re-added");
});
await test("M-A19 trace3 second authoritative apply during cleanup: v3 wins", async () => {
  const xV2 = item("X", "X v2");
  const xV3 = item("X", "X v3");
  const dev = makeDevice([xV2], [xV2]);
  dev.cloud.set("X", item("X", "X stale"));
  const ok = await runCleanupLoop(dev, [item("X", "X stale")], (attempt) => {
    if (attempt === 0) { // second apply [X-v3] lands mid-cleanup
      dev.screen = [xV3];
      dev.authoritative = [xV3];
      dev.gen++;
      dev.cloud.set("X", xV3);
    }
  });
  assert.equal(ok, true);
  assert.equal(dev.cloud.get("X").label, "X v3",
    "cleanup loop rewrote v3 after its v2 rewrite landed over it");
});
await test("M-A19 cleanup loop wired + load-migrate/syncNow include reconcile-written", () => {
  const cleanup = fav.slice(fav.indexOf("const runAbortCleanup"),
    fav.indexOf("const reconcileClaimDelta"));
  assert.match(cleanup, /for \(let attempt = 0; attempt < 5; attempt\+\+\)/);
  assert.match(cleanup, /itemsRef\.current === screenAtStart &&\s*authoritativeApplyGenRef\.current === genAtStart\) return ok;/);
  assert.match(cleanup, /uploaded\.forEach\(\(x\) => trackFailedCloudId\(x\.id\)\);/); // loop23b epoch
  // load-migrate + syncNow post-recovery cleanups include written
  assert.ok((fav.match(/\[\.\.\.(?:loadUploaded|captured), \.\.\.reconcile\.written\]/g) ?? []).length >= 2);
  // no generation gate suppressing a failed cleanup's error
  assert.doesNotMatch(fav, /genNow/);
  assert.doesNotMatch(fav, /genAfterApply/);
});

// ── M-B19 syncNow migrate allSettled ────────────────────────────
await test("M-B19 early rejection no longer abandons flying uploads", async () => {
  // Model: X rejects fast, Y still flying; authoritative [Y-new]
  // applies; Y-old lands. allSettled waits for Y, then cleanup.
  const yNew = item("Y", "Y new");
  const dev = makeDevice([yNew], [yNew]);
  dev.cloud.set("Y", yNew);
  const settled = await Promise.allSettled([
    Promise.reject(new Error("X upload failed")),
    (async () => { dev.cloud.set("Y", item("Y", "Y old")); })(),
  ]);
  assert.equal(settled[0].status, "rejected");
  assert.equal(dev.cloud.get("Y").label, "Y old"); // landed over apply
  const ok = await runCleanupLoop(dev, [item("X"), item("Y", "Y old")]);
  assert.equal(ok, true);
  assert.equal(dev.cloud.get("Y").label, "Y new");
  assert.ok(!dev.cloud.has("X"));
});
await test("M-B19 syncNow migrate is allSettled + failures tracked for reconcile", () => {
  const syncNow = fav.slice(fav.indexOf("const syncNow"), fav.indexOf("const toggleFav"));
  assert.doesNotMatch(syncNow, /await Promise\.all\(captured\.map/);
  assert.match(syncNow, /const uploadResults = await Promise\.allSettled\(\s*captured\.map\(\(item\) => writeFavorite\(item, user\.id\)\)\);/);
  assert.match(syncNow, /uploadResults\.forEach\(\(r, i\) => \{[^}]*trackFailedCloudId\(captured\[i\]\.id\);/s);
  // tracked failure is retried by the migrate reconcile delta
  const delta = SB.favClaimDelta([item("X"), item("Y")],
    [item("X"), item("Y")], ["X"]);
  assert.deepEqual(ids(delta.additions), ["X"]);
});

// ── M-C19 recovered-upload failure tracked + surfaced ───────────
await test("M-C19 recovered failure blocks synced and reconcile retries it", () => {
  // Flight merged [X,Z], X recovered upload failed, Z toggle ok.
  // Tracked X: claim/sync reconcile rewrites X; until then the
  // failed set blocks any "synced".
  const delta = SB.favClaimDelta([item("Z")], [item("X"), item("Z")], ["X"]);
  assert.deepEqual(ids(delta.additions), ["X"]);
  const flight = fav.slice(fav.indexOf("const retryReadAfterFailure"),
    fav.indexOf("if (!loaded) return; // never clobber"));
  assert.match(flight, /results\.forEach\(\(r, i\) => \{[^}]*trackFailedCloudId\(recovered\[i\]\.id\);/s);
  assert.match(flight, /if \(!uploadOk && uid && currentUidRef\.current === uid\) \{[^}]*setSyncStatus\("error"\)/s);
  // persist path no longer ignores the flight return
  assert.match(fav, /const retryAndSurface = \(\) => \{/);
  assert.match(fav, /void retryReadAfterFailure\(\)\.then\(\(ok\) => \{/);
  // toggle settle reports error while a recovered failure stands
  const toggle = fav.slice(fav.indexOf("const toggleFav"));
  assert.match(toggle, /if \(failedCloudIdsRef\.current\.size > 0\) reportError\(\);/);
});
await test("M-C19 hunt: claim + load-migrate upload failures tracked too", () => {
  assert.match(fav, /upResults\.forEach\(\(r, i\) => \{[^}]*trackFailedCloudId\(local\[i\]\.id\);/s);
  assert.match(fav, /trackFailedCloudId\(loadUploaded\[i\]\.id\);/);
  // reconcile success redeems a tracked claim failure (cloud=screen)
  const snap = fav.slice(fav.indexOf("const applyRemoteSnapshot"),
    fav.indexOf("// Subscribe to the user's cloud favorites"));
  assert.match(snap, /if \(reconcile\.ok && recoveryOk &&[\s\S]*?failedCloudIdsRef\.current\.size === 0\) \{[^}]*setSyncStatus\("synced"\)/);
});

// ── m-a19 invisible ring: planes + default-ignorables + spaces ──
await test("m-a19 plane noncharacters/default-ignorables/exotic spaces reject", () => {
  const bad = [
    "\u{1fffe}", "\u{1ffff}", "\u{2fffe}", "\u{10ffff}", "\u{afffe}",
    "\u180b", "\u180c", "\u180d", "\u180f",
    "\ufff0", "\ufff5", "\ufff8", "\ufffc",
    "\u2065", "\u{e0000}", "\u{1d159}", "\u{16fe4}",
    "\u00a0", "\u1680", "\u2007", "\u202f", "\u3000", "\u2028", "\u205f",
  ];
  for (const ch of bad) {
    const tag = `U+${ch.codePointAt(0).toString(16).toUpperCase()}`;
    assert.ok(SB.CONTROL_OR_BIDI_RE.test(ch), `${tag} must match`);
    assert.ok(SB.hasControlOrBidi(`Ali${ch}Raza`), tag);
    assert.equal(SB.validPatientProfile(
      { id: "p1", name: `Ali${ch}Raza`, weightKg: 10, ageYears: 5 }), false, tag);
    assert.equal(SB.sanitizeFavItems(
      [{ id: "ok", type: "drug", label: `X${ch}Y` }]).length, 0, tag);
  }
  // NBSP name normalises to the plain-space name at save time.
  assert.equal(SB.normalizeProfileName("Ali\u00a0Raza"), "Ali Raza");
  assert.equal(SB.normalizeProfileName("Ali\u{1fffe}Raza"), "Ali Raza");
});

// ── m-b19 legit ZWNJ/ZWJ ────────────────────────────────────────
await test("m-b19 legit ZWNJ/ZWJ names pass; invisible ring stays shut", () => {
  const persian = "می\u200cخواهم"; // ZWNJ between letters
  const urdu = "بچہ\u200cعلی";
  const nurse = "\u{1f469}\u200d\u2695\ufe0f"; // woman health worker
  for (const name of [persian, urdu, `Ali ${nurse}`, "क\u200dष"]) {
    assert.equal(SB.hasControlOrBidi(name), false, JSON.stringify(name));
    assert.equal(SB.validPatientProfile(
      { id: "p1", name, weightKg: 10, ageYears: 5 }), true, JSON.stringify(name));
    assert.equal(SB.normalizeProfileName(name), name,
      "normaliser preserves joiner + emoji presentation selector");
  }
  const spoofs = [
    "Ali\u200c", "\u200cAli", "Ali\u200c\u200cRaza", "Ali \u200cRaza",
    "1\u200c2", "Ali\u200d", "\u200dAli", "A\u200d\u200dB",
    "Ali\u200c Raza", "Ali\ufe0f", "X\ufe0fY", "\u{1f600}\u200c\u{1f600}", // ZWNJ between emoji: no
  ];
  for (const name of spoofs) {
    assert.equal(SB.hasControlOrBidi(name), true, JSON.stringify(name));
    assert.equal(SB.validPatientProfile(
      { id: "p1", name, weightKg: 10, ageYears: 5 }), false, JSON.stringify(name));
  }
  // Fav label with legit ZWNJ survives sanitise; spoof drops.
  assert.equal(SB.sanitizeFavItems(
    [{ id: "ok", type: "drug", label: persian }]).length, 1);
  assert.equal(SB.sanitizeFavItems(
    [{ id: "ok", type: "drug", label: "Ali\u200c" }]).length, 0);
  // Calc-fav/profile/fav IDs stay strict: no joiner exemption.
  assert.match(weight, /canonicalCalcFavoriteIds, canonicalPatientProfile,/); // loop24B canonical gate
  assert.equal(SB.sanitizeFavItems(
    [{ id: "a\u200cb", type: "drug", label: "X" }]).length, 0);
  assert.equal(SB.validPatientProfile(
    { id: "p\u200c1", name: "Ali", weightKg: 10, ageYears: 5 }), false);
});
await test("m-b19 normaliser sweep incl. joiner at the 60-char cut", () => {
  const samples = [
    "A".repeat(58) + "می\u200cخواهم", // cut strands ZWNJ/letters
    "A".repeat(59) + "\u200cAli",
    "می\u200cخواهم ".repeat(10),
    "Ali\u00a0\u200cRaza", "Bed\u30004", "\u{1f469}\u200d\u2695".repeat(20),
  ];
  for (const s of samples) {
    const n = SB.normalizeProfileName(s);
    if (n === "") continue;
    assert.equal(SB.validPatientProfile(
      { id: "p1", name: n, weightKg: 10, ageYears: 5 }), true, JSON.stringify(s));
  }
});

// ── m-c19 failed-ids pollution + toggle false-error ─────────────
await test("m-c19 cleanup/reconcile uid-guard failed-ids mutations", () => {
  const cleanup = fav.slice(fav.indexOf("const runAbortCleanup"),
    fav.indexOf("const reconcileClaimDelta"));
  assert.match(cleanup, /if \(currentUidRef\.current !== uid\) return false; \/\/ m-c19: no pollution/);
  const reconcile = fav.slice(fav.indexOf("const reconcileClaimDelta"),
    fav.indexOf("// Anonymous/offline fallback"));
  const guardAt = reconcile.indexOf("m-c19: uid re-check BEFORE mutating");
  const mutateAt = reconcile.indexOf("failedCloudIdsRef.current.delete(id)");
  assert.ok(guardAt > -1 && mutateAt > guardAt,
    "uid guard precedes failed-ids mutation in reconcile");
});
await test("m-c19 toggle false-error + undefined-field equality", () => {
  const toggle = fav.slice(fav.indexOf("const toggleFav"));
  assert.match(toggle, /const authoritativeMatchesScreen = \(\) => \{/);
  // loop21b: same gate, now via reportSettled + mustMirror guard
  assert.match(toggle, /if \(!divergent && !mustMirror\) \{[\s\S]*?if \(ok \|\| authoritativeMatchesScreen\(\)\) reportSettled\(\);/);
  // probe note: notes:undefined equals absent notes
  assert.equal(SB.favItemsEqual(
    item("X", "X", { notes: undefined }), item("X")), true);
  assert.equal(SB.favItemsEqual(
    item("X", "X", { notes: "n" }), item("X")), false);
  // no Promise.all upload batch left in FavoritesContext
  assert.doesNotMatch(fav, /Promise\.all\(\w+\.map\(\(item\) => writeFavorite/);
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
