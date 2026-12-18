/**
 * Re-audit loop 18-2 regression tests — FIX LOOP 19B
 * (identity/emergency). Misleading 2 / Minor 2 exact scenarios vs
 * compiled lib (fault-injected concurrency simulations) + source
 * census for the async claim/toggle wiring.
 * Run: TMPDIR=~/workspace/.tmp-test node tests/loop19b.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop19b-"));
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
const drawer = src("components/AppDrawer.tsx");
const ids = (arr) => arr.map((x) => x.id);
const item = (id, label = id, extra = {}) =>
  ({ id, type: "drug", label, color: "#DC2626", ...extra });

// Simulated cloud: id -> item. Writes/deletes applied in issue
// order by the test, modelling the audit's local-write-vs-
// snapshot interleaving (Firebase server ordering = U2).
const cloudOf = (items) => new Map(items.map((x) => [x.id, x]));
const applyCleanup = (cloud, cleanup) => {
  for (const x of cleanup.rewrite) cloud.set(x.id, x);
  for (const id of cleanup.deleteIds) cloud.delete(id);
};

// ── M-A18 abort cleanup restores authoritative metadata ─────────
test("M-A18 stale recovered upload overwriting authoritative X-new is undone", () => {
  const xOld = item("X", "Old label", { notes: "old notes" });
  const xNew = item("X", "New label", { notes: "new notes" });
  const cloud = cloudOf([xNew]); // other device renamed; snapshot applied
  cloud.set("X", xOld); // slow recovered upload lands over it
  assert.equal(cloud.get("X").label, "Old label"); // pre-cleanup: silent revert
  const cleanup = SB.favAbortCleanup([xOld], [xNew], [xNew]);
  assert.deepEqual(ids(cleanup.rewrite), ["X"]);
  assert.equal(cleanup.rewrite[0].label, "New label");
  assert.deepEqual(cleanup.deleteIds, []);
  applyCleanup(cloud, cleanup);
  assert.equal(cloud.get("X").label, "New label");
  assert.equal(cloud.get("X").notes, "new notes");
});
test("M-A18 resurrection delete + toggle divergence since apply preserved", () => {
  const yOld = item("Y", "Y old");
  const xNew = item("X", "X new");
  // Y deleted by authoritative apply, resurrected by upload: delete.
  let cleanup = SB.favAbortCleanup([yOld], [xNew], [xNew]);
  assert.deepEqual(cleanup.deleteIds, ["Y"]);
  assert.deepEqual(cleanup.rewrite, []);
  // X toggle-removed after the apply: delete, never rewrite.
  cleanup = SB.favAbortCleanup([item("X", "X old")], [xNew], []);
  assert.deepEqual(cleanup.deleteIds, ["X"]);
  // X remove-and-re-added with a new label after the apply:
  // the toggle version wins over stale upload AND authoritative.
  const xReadded = item("X", "X re-added");
  cleanup = SB.favAbortCleanup([item("X", "X old")], [xNew], [xReadded]);
  assert.equal(cleanup.rewrite[0].label, "X re-added");
  // Recovered id absent from authoritative but legitimately
  // re-added on screen: rewrite screen version, do not delete.
  cleanup = SB.favAbortCleanup([yOld], [xNew], [xNew, item("Y", "Y re-added")]);
  assert.deepEqual(ids(cleanup.rewrite), ["Y"]);
  assert.equal(cleanup.rewrite[0].label, "Y re-added");
  assert.deepEqual(cleanup.deleteIds, []);
});
test("M-A18 authoritative ITEMS kept and cleanup wired on every stale-upload path", () => {
  assert.equal((fav.match(/authoritativeItemsRef\.current = \{ uid(?:: user\.id)?, items: remoteItems \}/g) ?? []).length, 2,
    "both authoritative apply paths record items, not only ids");
  // retry flight abort, snapshot claim settle, syncNow supersede, load-migrate
  assert.ok((fav.match(/runAbortCleanup\(/g) ?? []).length >= 6,
    "abort cleanup on retry/claim/syncNow/load-migrate paths");
  const retryBlock = fav.slice(fav.indexOf("const retryReadAfterFailure"),
    fav.indexOf("if (!loaded) return; // never clobber"));
  assert.match(retryBlock, /const cleaned = await runAbortCleanup\(recovered, uid\);/);
  assert.doesNotMatch(retryBlock, /resurrect\.map/); // delete-only cleanup gone
});

// ── M-B18 claim delta reconcile before synced ───────────────────
test("M-B18 toggle-add during claim uploads reconciled (no local-only loss)", () => {
  const captured = [item("X")];
  const cloud = cloudOf(captured); // claim uploads settled
  const z = item("Z");
  // Toggle-add Z during the await; its own cloud write FAILED.
  const delta = SB.favClaimDelta(captured, [item("X"), z]);
  assert.deepEqual(ids(delta.additions), ["Z"]);
  assert.deepEqual(delta.removals, []);
  for (const x of delta.additions) cloud.set(x.id, x); // reconcile write
  assert.ok(cloud.has("Z"), "Z reached cloud before synced is reported");
});
test("M-B18 toggle-remove during claim uploads re-deleted (no resurrection)", () => {
  const captured = [item("X"), item("Y")];
  const cloud = cloudOf(captured);
  // Toggle-remove X during the await; its delete FAILED.
  const delta = SB.favClaimDelta(captured, [item("Y")]);
  assert.deepEqual(delta.additions, []);
  assert.deepEqual(delta.removals, ["X"]);
  for (const id of delta.removals) cloud.delete(id);
  assert.ok(!cloud.has("X") && cloud.has("Y"));
});
test("M-B18 changed metadata + stale failed ids reconciled; no delta = no writes", () => {
  const captured = [item("X", "old")];
  // Remove-and-re-add same id, new label, during the await.
  let delta = SB.favClaimDelta(captured, [item("X", "new")]);
  assert.deepEqual(ids(delta.additions), ["X"]);
  assert.equal(delta.additions[0].label, "new");
  // Earlier failed toggle for an unchanged item: rewritten so a
  // later sync can clear the failure instead of blocking forever.
  delta = SB.favClaimDelta(captured, [item("X", "old")], ["X"]);
  assert.deepEqual(ids(delta.additions), ["X"]);
  // Earlier failed add-then-remove: delete issued.
  delta = SB.favClaimDelta(captured, [item("X", "old")], ["Q"]);
  assert.deepEqual(delta.removals, ["Q"]);
  // Quiet claim: nothing to reconcile.
  delta = SB.favClaimDelta(captured, [item("X", "old")]);
  assert.deepEqual(delta, { additions: [], removals: [] });
});
test("M-B18 settle paths reconcile before synced; toggle failures tracked", () => {
  const snap = fav.slice(fav.indexOf("const applyRemoteSnapshot"),
    fav.indexOf("// Subscribe to the user's cloud favorites"));
  assert.match(snap, /const settleClaim = async/);
  assert.match(snap, /const reconcile = await reconcileClaimDelta\(local, uid\);/);
  // synced only after reconcile ok + no failed ids outstanding
  assert.match(snap, /if \(reconcile\.ok && recoveryOk &&[\s\S]*?failedCloudIdsRef\.current\.size === 0\) \{[^}]*setSyncStatus\("synced"\)/);
  const syncNow = fav.slice(fav.indexOf("const syncNow"), fav.indexOf("const toggleFav"));
  // migrate reconcile, post-recovery reconcile, apply-branch reconcile
  assert.ok((syncNow.match(/reconcileClaimDelta\(/g) ?? []).length >= 4,
    "syncNow reconciles on migrate/recovery/apply/superseded paths");
  assert.match(syncNow, /if \(failedCloudIdsRef\.current\.size > 0\) \{[^}]*return false;/s);
  const toggle = fav.slice(fav.indexOf("const toggleFav"));
  assert.match(toggle, /trackFailedCloudId\(item\.id\)/); // loop23b epoch track
  assert.match(toggle, /if \(failedCloudIdsRef\.current\.size > 0\) reportError\(\);/);
  // reconcile loops over toggles during its own writes, bounded
  assert.match(fav, /for \(let attempt = 0; attempt < 5; attempt\+\+\)/);
});
test("probe note: remove-re-add during await lands toggle label, not stale merged", () => {
  const merged = [item("X", "old"), item("Y")];
  const captured = [item("X", "old")];
  const current = [item("X", "re-added")];
  const landed = SB.applyFavDelta(merged, captured, current);
  assert.equal(landed.find((x) => x.id === "X").label, "re-added");
  assert.deepEqual(ids(landed), ["X", "Y"]);
  // Unchanged id still takes the remote/merged version (rename lands).
  const renamed = SB.applyFavDelta([item("X", "remote rename")],
    captured, [item("X", "old")]);
  assert.equal(renamed[0].label, "remote rename");
});

// ── m-a18 profile save pipeline vs shared validator ─────────────
test("m-a18 60-char cap leaves no trailing padding; profile passes validator", () => {
  const name = "A".repeat(59) + " Ali"; // 60th char is a space (audit probe)
  const n = SB.normalizeProfileName(name);
  assert.equal(n, "A".repeat(59));
  assert.equal(n, n.trim());
  const prof = { id: "p1", name: n, weightKg: 10, ageYears: 5 };
  assert.equal(SB.validPatientProfile(prof), true);
  assert.equal(BK.backupExportProblem([prof], []), null);
});
test("m-a18 cap never splits a surrogate pair; lone surrogate rejected", () => {
  // Emoji straddling the cap: pair dropped whole, no lone surrogate.
  let n = SB.normalizeProfileName("A".repeat(59) + "\u{1F600}B");
  assert.equal(n, "A".repeat(59));
  assert.equal(SB.CONTROL_OR_BIDI_RE.test(n), false);
  // Emoji fitting exactly at 60 units: kept whole.
  n = SB.normalizeProfileName("A".repeat(58) + "\u{1F600}");
  assert.equal(n.length, 60);
  assert.equal(SB.validPatientProfile(
    { id: "p1", name: n, weightKg: 10, ageYears: -1 }), true);
  // A lone surrogate in stored/imported data now rejects.
  assert.equal(SB.validPatientProfile(
    { id: "p1", name: "Ali\ud83d", weightKg: 10, ageYears: 5 }), false);
});
test("m-a18 anything normalisable savable passes the shared validator (sweep)", () => {
  const samples = [
    "Bed 4", "  Ali Raza  ", "A".repeat(200), "بچہ علی",
    "Ali\u200bRaza", "Ali\u3164", "\u2800\u2800", "x ".repeat(80),
    "A".repeat(57) + " \u{1F600} tail", "Name\u202eSpoof",
    "Tab\tName", "Line\nBreak", "é".repeat(70),
  ];
  for (const s of samples) {
    const n = SB.normalizeProfileName(s);
    if (n === "") continue; // empty refuses save, never persists
    assert.ok(n.length <= 60 && n === n.trim(), JSON.stringify(s));
    assert.equal(SB.validPatientProfile(
      { id: "p1", name: n, weightKg: 10, ageYears: 5 }), true, JSON.stringify(s));
  }
  // All-invisible name normalises to empty = save refused.
  assert.equal(SB.normalizeProfileName("\u3164\u2800\u200b"), "");
});
test("m-a18 save pipeline + input wired to normaliser/validator/maxLength", () => {
  assert.match(weight, /const n = normalizeProfileName\(name\);/);
  assert.match(weight, /if \(!validPatientProfile\(prof\)\) return "refused" as const;/); // loop28B: save status reported
  assert.doesNotMatch(weight, /trim\(\)\.slice\(0, 60\)/);
  assert.doesNotMatch(weight, /CONTROL_OR_BIDI_RE\.source/); // u-flag safe
  assert.match(drawer, /maxLength=\{60\}/);
});

// ── m-b18 structural invisible/filler class ─────────────────────
test("m-b18 audit ring + Cf/Cs/fillers reject at every identity gate", () => {
  const bad = [
    "\u115f", "\u1160", "\u3164", "\uffa0", "\u2800", "\u17b4", "\u17b5",
    "\ufff9", "\ufffa", "\ufffb", "\u{1bca0}", "\u{1d173}", "\u{1d17a}",
    "\u00ad", "\u061c", "\u200b", "\u202e", "\u2060", "\ufeff",
    "\u034f", "\ufe0f", "\u{e0100}", "\u{e0041}", "\ufdd0", "\ufffe",
    "\u0085", "\ud83d", // C1 control, lone surrogate
  ];
  for (const ch of bad) {
    const tag = `U+${ch.codePointAt(0).toString(16).toUpperCase()}`;
    assert.ok(SB.CONTROL_OR_BIDI_RE.test(ch), `${tag} must match`);
    assert.equal(SB.sanitizeFavItems(
      [{ id: `a${ch}b`, type: "drug", label: "X" }]).length, 0, tag);
    assert.equal(SB.sanitizeFavItems(
      [{ id: "ok", type: "drug", label: `X${ch}Y` }]).length, 0, tag);
    // optional fav fields drop the field, keep the item clean
    const [kept] = SB.sanitizeFavItems(
      [{ id: "ok", type: "drug", label: "X", notes: `n${ch}n`, category: `c${ch}` }]);
    assert.equal(kept.notes, undefined, tag);
    assert.equal(kept.category, undefined, tag);
    assert.equal(SB.validPatientProfile(
      { id: "p1", name: `Ali${ch}`, weightKg: 10, ageYears: 5 }), false, tag);
    assert.equal(SB.validPatientProfile(
      { id: `p${ch}1`, name: "Ali", weightKg: 10, ageYears: 5 }), false, tag);
  }
  // Visually identical spoof profile from the audit:
  assert.equal(SB.validPatientProfile(
    { id: "p2", name: "Ali\u3164", weightKg: 10, ageYears: 5 }), false);
});
test("m-b18 calc-favourite + history gates share the structural class", () => {
  const v = SB.validateSyncBackup({
    weightKg: 10, age: 5,
    calcFavorites: ["ok-id", "bad\u3164id", "bad\u{1d173}id"],
    history: [
      { drugId: "d1", drugName: "Drug", weightKg: 10, summary: "ok", at: 1000 },
      { drugId: "d2", drugName: "Drug\u2800", weightKg: 10, summary: "x", at: 1000 },
    ],
  });
  assert.deepEqual(v.calcFavorites, ["ok-id"]);
  assert.equal(v.history.length, 1);
  assert.equal(v.history[0].drugId, "d1");
});
test("regression: legit Urdu/Arabic/accented/emoji names and favourites pass", () => {
  for (const name of ["علی رضا", "Bed 4 — بچہ", "José", "Ali \u{1F600}", "A-1 (left)"]) {
    assert.equal(SB.CONTROL_OR_BIDI_RE.test(name), false, name);
    assert.equal(SB.validPatientProfile(
      { id: "p1", name, weightKg: 10, ageYears: 5 }), true, name);
  }
  const out = SB.sanitizeFavItems([
    { id: "adrenaline", type: "drug", label: "Adrenaline", color: "#DC2626", route: "IV" },
  ]);
  assert.deepEqual(ids(out), ["adrenaline"]);
  assert.equal(SB.stripControlOrBidi("A\u3164B\u202eC"), "A B C");
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
