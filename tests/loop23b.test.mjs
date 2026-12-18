/**
 * Re-audit loop 22-2 regression tests — FIX LOOP 23B
 * (identity/emergency). Minor 1 (m-a22 fake-but-shaped tag
 * specs) + U2 hardening (per-id tracked-epoch counter) exact
 * scenarios vs compiled lib (fault-injected concurrency
 * simulation of the toggle settle, incl. landing-order
 * inversion) + source census for the async wiring.
 * Run: TMPDIR=~/workspace/.tmp-loop23b-identity node tests/loop23b.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop23b-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "lib/patientContext.ts", "lib/plausibility.ts", "lib/syncBackup.ts", "lib/backup.ts",
  "--outDir", outDir, "--module", "commonjs", "--target", "es2021",
  "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
const require = createRequire(import.meta.url);
const SB = require(join(outDir, "syncBackup.js"));
const src = (p) => readFileSync(join(appDir, p), "utf8");
const fav = src("context/FavoritesContext.tsx");
const results = [];
const test = async (name, fn) => {
  try { await fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message}`); }
};
const item = (id, label = id, extra = {}) =>
  ({ id, type: "drug", label, color: "#DC2626", ...extra });
const profileOk = (name) => SB.validPatientProfile(
  { id: "p1", name, weightKg: 10, ageYears: 5 });
const favLabelOk = (label) => SB.sanitizeFavItems(
  [{ id: "ok", type: "drug", label }]).length === 1;

// Simulated device mirroring toggleFav's settle exactly
// (loop22-2 U2): tracked ids carry a per-id epoch bumped on
// EVERY track event (even re-track of an already-tracked id);
// epoch never resets on delete/clear-all. A corrective success
// clears only when the epoch is unchanged since issue; a
// corrective-failure authoritative trust needs untracked AND
// epoch unchanged. Hook phases: "during" (flight, before our
// write lands) and "afterLand" (our write landed, a stale
// divergent write lands after it and its settle re-tracks
// before our await resumes — the U2 landing inversion).
function makeDevice(screen, authoritative) {
  const dev = {
    screen, authoritative, gen: 0, status: "syncing",
    cloud: new Map(authoritative.map((x) => [x.id, x])),
    failed: new Set(), epochs: new Map(), correctives: 0,
  };
  dev.track = (id) => {
    dev.failed.add(id);
    dev.epochs.set(id, (dev.epochs.get(id) ?? 0) + 1);
  };
  dev.epoch = (id) => dev.epochs.get(id) ?? 0;
  return dev;
}
async function runSettle(dev, it, intentHas, ok, hook) {
  const authoritativeMatchesScreen = () => {
    const inAuth = dev.authoritative.find((x) => x.id === it.id);
    const onScreenNow = dev.screen.find((x) => x.id === it.id);
    if (!!inAuth !== !!onScreenNow) return false;
    return !inAuth || !onScreenNow || SB.favItemsEqual(inAuth, onScreenNow);
  };
  const reportSettled = () => {
    dev.failed.delete(it.id);
    dev.status = dev.failed.size > 0 ? "error" : "synced";
  };
  let landed = ok;
  let mustMirror = dev.failed.has(it.id);
  for (let attempt = 0; attempt < 5; attempt++) {
    const onScreen = dev.screen.find((x) => x.id === it.id);
    const divergent = (!!onScreen !== intentHas) ||
      (!!onScreen && intentHas && !SB.favItemsEqual(onScreen, it));
    if (!divergent && !mustMirror) {
      if (ok || authoritativeMatchesScreen()) reportSettled();
      else { dev.track(it.id); dev.status = "error"; }
      return;
    }
    const genBeforeCorrective = dev.gen;
    const epochBeforeCorrective = dev.epoch(it.id);
    dev.correctives++;
    const outcome = hook ? hook(attempt, "during") : undefined;
    if (outcome === "fail") {
      if (!dev.failed.has(it.id) &&
          dev.epoch(it.id) === epochBeforeCorrective &&
          (dev.gen !== genBeforeCorrective || !landed) &&
          authoritativeMatchesScreen()) reportSettled();
      else { dev.track(it.id); dev.status = "error"; }
      return;
    }
    if (onScreen) dev.cloud.set(it.id, onScreen);
    else dev.cloud.delete(it.id);
    landed = true;
    if (hook) hook(attempt, "afterLand");
    const nowOnScreen = dev.screen.find((x) => x.id === it.id);
    if (!!nowOnScreen === !!onScreen &&
        (!nowOnScreen || !onScreen || SB.favItemsEqual(nowOnScreen, onScreen)) &&
        dev.epoch(it.id) === epochBeforeCorrective) {
      reportSettled();
      return;
    }
    mustMirror = true;
    ok = false;
  }
  dev.track(it.id);
  dev.status = "error";
}
const cloudMatchesScreen = (dev, id) => {
  const inCloud = dev.cloud.get(id);
  const onScreen = dev.screen.find((x) => x.id === id);
  return !!inCloud === !!onScreen &&
    (!inCloud || !onScreen || SB.favItemsEqual(inCloud, onScreen));
};

// ── U2 epoch: re-track of tracked id during mirror flight ─────
await test("U2 audit trace: stale divergent lands after mirror + re-tracks -> re-mirror, not synced-over-divergent", async () => {
  const z = item("Z");
  const dev = makeDevice([z], [z]);
  dev.cloud.delete("Z"); // tracked divergence: cloud [] vs screen [Z]
  dev.track("Z"); dev.status = "error";
  await runSettle(dev, z, true, false, (attempt, phase) => {
    if (attempt === 0 && phase === "afterLand") {
      dev.cloud.delete("Z"); // stale delete lands AFTER our mirror
      dev.track("Z"); // its settle re-tracks before we resume
    }
  });
  assert.equal(dev.correctives, 2, "re-track forced one more mirror");
  assert.equal(dev.status, "synced");
  assert.ok(cloudMatchesScreen(dev, "Z"), "cloud re-mirrored to [Z]");
  assert.equal(dev.failed.size, 0);
});
await test("U2 mirror trace: resurrection lands after mirror delete + re-tracks -> re-delete", async () => {
  const z = item("Z");
  const dev = makeDevice([], []);
  dev.cloud.set("Z", z);
  dev.track("Z"); dev.status = "error";
  await runSettle(dev, z, false, false, (attempt, phase) => {
    if (attempt === 0 && phase === "afterLand") {
      dev.cloud.set("Z", z); // stale write resurrects after our delete
      dev.track("Z");
    }
  });
  assert.equal(dev.correctives, 2);
  assert.equal(dev.status, "synced");
  assert.ok(cloudMatchesScreen(dev, "Z"), "cloud re-mirrored to []");
  assert.equal(dev.failed.size, 0);
});
await test("U2 re-track every flight: bound 5 = tracked error, never synced", async () => {
  const z = item("Z");
  const dev = makeDevice([z], [z]);
  dev.cloud.delete("Z");
  dev.track("Z");
  await runSettle(dev, z, true, false, (attempt, phase) => {
    if (phase === "afterLand") { dev.cloud.delete("Z"); dev.track("Z"); }
  });
  assert.equal(dev.correctives, 5);
  assert.equal(dev.status, "error");
  assert.ok(dev.failed.has("Z"));
  assert.equal(cloudMatchesScreen(dev, "Z"), false, "divergent, honestly");
});
await test("U2 ABA: clear-all + re-track during flight still forces re-mirror (epoch never resets)", async () => {
  const z = item("Z");
  const dev = makeDevice([z], [z]);
  dev.cloud.delete("Z");
  dev.track("Z"); // epoch 1
  await runSettle(dev, z, true, false, (attempt, phase) => {
    if (attempt === 0 && phase === "afterLand") {
      dev.failed = new Set(); // authoritative-apply clear-all
      dev.cloud.delete("Z");
      dev.track("Z"); // epoch 2, not back to 1
    }
  });
  assert.equal(dev.correctives, 2, "clear+re-track not hidden by ABA");
  assert.equal(dev.status, "synced");
  assert.ok(cloudMatchesScreen(dev, "Z"));
  // Track+clear (untracked at resume) also re-mirrors once.
  const dev2 = makeDevice([], []);
  dev2.cloud.set("Z", z);
  await runSettle(dev2, z, true, true, (attempt, phase) => {
    if (attempt === 0 && phase === "during") {
      dev2.track("Z"); dev2.failed.delete("Z");
    }
  });
  assert.equal(dev2.correctives, 2);
  assert.equal(dev2.status, "synced");
  assert.ok(cloudMatchesScreen(dev2, "Z"));
});
await test("U2 parity: epoch-stable tracked clears in one mirror; untracked auth match no mirror; other-id track blocks synced only", async () => {
  const z = item("Z");
  const dev = makeDevice([z], [z]);
  dev.cloud.delete("Z");
  dev.track("Z");
  await runSettle(dev, z, true, false);
  assert.equal(dev.correctives, 1);
  assert.equal(dev.status, "synced");
  assert.equal(dev.failed.size, 0);
  const dev2 = makeDevice([z], [z]); // m-c19 preserved
  await runSettle(dev2, z, true, false);
  assert.equal(dev2.correctives, 0);
  assert.equal(dev2.status, "synced");
  const dev3 = makeDevice([], []);
  dev3.cloud.set("Z", z);
  await runSettle(dev3, z, true, true, (attempt, phase) => {
    if (attempt === 0 && phase === "during") dev3.track("Y");
  });
  assert.equal(dev3.correctives, 1, "other id epoch does not force re-mirror");
  assert.equal(dev3.status, "error", "other tracked id blocks synced");
  assert.ok(dev3.failed.has("Y") && !dev3.failed.has("Z"));
});
await test("U2 corrective failure: track+clear during flight voids auth trust; epoch-stable untracked still settles", async () => {
  const z = item("Z");
  // !landed arm + auth match, but a track event happened mid-flight.
  const dev = makeDevice([], []);
  await runSettle(dev, z, true, false, (attempt, phase) => {
    if (phase === "during") {
      dev.track("Z"); dev.failed.delete("Z");
      return "fail";
    }
  });
  assert.equal(dev.status, "error");
  assert.ok(dev.failed.has("Z"), "kept tracked, auth match not trusted");
  // Same shape, no track event: settles (loop22b parity).
  const dev2 = makeDevice([], []);
  await runSettle(dev2, z, true, false, () => "fail");
  assert.equal(dev2.status, "synced");
  // Tracked-before + mirror fails: tracked error kept.
  const dev3 = makeDevice([z], [z]);
  dev3.cloud.delete("Z");
  dev3.track("Z");
  await runSettle(dev3, z, true, false, () => "fail");
  assert.equal(dev3.status, "error");
  assert.ok(dev3.failed.has("Z"));
});
await test("U2 hunt: cleanup/reconcile fulfilled clear is epoch-gated (model + wiring)", () => {
  // Model of the shared gate: clear only if epoch at issue stands.
  const gatedClear = (dev, id, epochAtIssue, fulfilled) => {
    if (fulfilled && dev.epoch(id) === epochAtIssue) {
      dev.failed.delete(id); return true;
    }
    dev.track(id); return false;
  };
  const dev = makeDevice([], []);
  dev.track("Z");
  const atIssue = dev.epoch("Z");
  dev.track("Z"); // re-track during cleanup/reconcile flight
  assert.equal(gatedClear(dev, "Z", atIssue, true), false);
  assert.ok(dev.failed.has("Z"), "re-track survives fulfilled clear");
  const dev2 = makeDevice([], []);
  dev2.track("Z");
  assert.equal(gatedClear(dev2, "Z", dev2.epoch("Z"), true), true);
  assert.equal(dev2.failed.size, 0, "epoch-stable fulfilled clears");
  // Wiring: both sites capture epochAtIssue before allSettled
  // and gate the delete on it.
  for (const [start, end] of [
    ["const runAbortCleanup", "const reconcileClaimDelta"],
    ["const reconcileClaimDelta", "// Anonymous/offline fallback"],
  ]) {
    const body = fav.slice(fav.indexOf(start), fav.indexOf(end));
    assert.match(body, /const epochAtIssue = new Map\(touched\.map/);
    assert.ok(body.indexOf("epochAtIssue") <
      body.indexOf("await Promise.allSettled"), start);
    assert.match(body,
      /results\[i\]\.status === "fulfilled" &&\s*failedCloudEpoch\(id\) === epochAtIssue\.get\(id\)/);
  }
});
await test("U2 wiring census: one direct add (helper), epoch never reset, reportSettled 3 gated sites", () => {
  assert.equal((fav.match(/failedCloudIdsRef\.current\.add\(/g) ?? []).length, 1,
    "only trackFailedCloudId adds directly");
  assert.ok((fav.match(/trackFailedCloudId\(/g) ?? []).length >= 10,
    "every track site routes through the epoch helper");
  assert.match(fav, /const failedCloudEpochRef = useRef<Map<string, number>>\(new Map\(\)\);/);
  assert.doesNotMatch(fav, /failedCloudEpochRef\.current\s*=/,
    "epoch map never reassigned (clear-all/account change keep epochs)");
  assert.doesNotMatch(fav, /failedCloudEpochRef\.current\.(?:clear|delete)\(/,
    "epoch never cleared/deleted (ABA)");
  assert.equal((fav.match(/failedCloudIdsRef\.current = new Set\(\);/g) ?? []).length, 3,
    "clear-all sites: account change, authoritative apply, syncNow apply");
  const toggle = fav.slice(fav.indexOf("const toggleFav"));
  assert.match(toggle, /const epochBeforeCorrective = failedCloudEpoch\(item\.id\);/);
  assert.doesNotMatch(toggle, /trackedBeforeCorrective/);
  assert.equal((toggle.match(/reportSettled\(\);/g) ?? []).length, 3);
});

// ── m-a22 RGI allowlist ───────────────────────────────────────
const flag = (code) => "\u{1f3f4}" +
  [...code].map((c) => String.fromCodePoint(0xe0000 + c.codePointAt(0))).join("") +
  "\u{e007f}";
await test("m-a22 RGI three pass and normalise to themselves (pairs too)", () => {
  for (const code of ["gbeng", "gbsct", "gbwls"]) {
    const name = `Ali ${flag(code)}`;
    assert.equal(SB.hasControlOrBidi(name), false, code);
    assert.equal(profileOk(name), true, code);
    assert.equal(favLabelOk(name), true, code);
    assert.equal(SB.normalizeProfileName(name), name, code);
  }
  assert.equal(profileOk(flag("gbeng") + flag("gbsct") + flag("gbwls")), true);
  // IDs stay strict even for an RGI flag.
  assert.equal(SB.validPatientProfile(
    { id: `p${flag("gbeng")}`, name: "Ali", weightKg: 10, ageYears: 5 }), false);
});
await test("m-a22 fake-but-shaped + real non-RGI specs reject (audit repros)", () => {
  const spoofs = [
    // audit repros: fake-but-shaped
    "zzeng", "zzxyy", "xx1", "aa999", "gb123", "us999", "zzzzz", "gbe",
    // real ISO 3166-2 but non-RGI: render as plain black flag twins
    "ustx", "usca", "fr75", "esmd", "gbnir", "gblnd",
    // near-misses of the RGI three
    "gben", "gbeng1", "gbwls1", "gbsctt", "gbengx", "agbeng",
    "GBENG", "Gbeng",
  ];
  for (const code of spoofs) {
    const name = `Ali ${flag(code)}`;
    assert.equal(SB.hasControlOrBidi(name), true, code);
    assert.equal(profileOk(name), false, code);
    assert.equal(favLabelOk(name), false, code);
  }
  // Legit + fake pair rejects either order.
  assert.equal(profileOk(flag("gbeng") + flag("zzeng")), false);
  assert.equal(profileOk(flag("ustx") + flag("gbeng")), false);
  // The audit twin pair no longer both pass.
  assert.equal(profileOk(`Ali ${flag("zzeng")}`), false);
  assert.equal(profileOk(`Ali ${flag("zzxyy")}`), false);
});
await test("m-a22 census: exactly the RGI three pass among gb[a-z]{3} and all length-3 specs", () => {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  const passing = [];
  for (const a of letters) for (const b of letters) for (const c of letters) {
    const code = `gb${a}${b}${c}`;
    if (!SB.hasControlOrBidi(flag(code))) passing.push(code);
  }
  assert.deepEqual(passing.sort(), ["gbeng", "gbsct", "gbwls"]);
  let len3Pass = 0;
  const tail = letters + "0123456789";
  for (const a of letters) for (const b of letters) for (const c of tail)
    if (!SB.hasControlOrBidi(flag(`${a}${b}${c}`))) len3Pass++;
  assert.equal(len3Pass, 0, "no 3-char spec passes");
});
await test("m-a22 strip/normalise: fake/non-RGI spec leaves no tag char; RGI at 60-char cut saves", () => {
  for (const code of ["zzeng", "ustx", "fr75"]) {
    const n = SB.normalizeProfileName(`Ali ${flag(code)} Raza`);
    assert.ok(!/[\u{e0000}-\u{e0fff}]/u.test(n), `${code}: no tag survives`);
    assert.equal(profileOk(n), true, `${code}: ${JSON.stringify(n)}`);
    assert.equal(SB.normalizeProfileName(flag(code)), "\u{1f3f4}",
      `${code}: payload-only normalises to plain black flag`);
  }
  const cut = SB.normalizeProfileName("A".repeat(55) + flag("gbwls"));
  assert.ok(cut.length <= 60 && profileOk(cut), JSON.stringify(cut));
  const cutFake = SB.normalizeProfileName("A".repeat(55) + flag("zzeng"));
  assert.ok(cutFake.length <= 60 && profileOk(cutFake) &&
    !/[\u{e0000}-\u{e0fff}]/u.test(cutFake), JSON.stringify(cutFake));
});
await test("m-a22 sweep: tag fragments never strand / validator-reject after normalise", () => {
  const alphabet = [
    "A", " ", "\u{1f3f4}", "\u{e0067}", "\u{e0062}", "\u{e0065}",
    "\u{e006e}", "\u{e0073}", "\u{e0063}", "\u{e0074}", "\u{e0077}",
    "\u{e006c}", "\u{e007f}", "\u{e0031}", "\u200c", "\ufe0f", "4", "\u20e3",
  ];
  let seed = 0x23b;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  let invalid = 0, checked = 0;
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
    if (!profileOk(n)) invalid++;
  }
  assert.ok(checked > 10000, `sweep covered ${checked}`);
  assert.equal(invalid, 0);
  const sb = src("lib/syncBackup.ts");
  assert.match(sb, /RGI_SUBDIVISION_SPECS = new Set\(\["gbeng", "gbsct", "gbwls"\]\)/);
  assert.doesNotMatch(sb, /\^\[a-z\]\{2\}\[a-z0-9\]\{1,3\}\$/);
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
