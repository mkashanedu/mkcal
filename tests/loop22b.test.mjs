/**
 * Re-audit loop 21-2 regression tests — FIX LOOP 22B
 * (identity/emergency). Misleading 1 / Minor 1 exact scenarios vs
 * compiled lib (fault-injected concurrency simulation of the
 * toggle settle) + source census for the async wiring.
 * Run: TMPDIR=~/workspace/.tmp-loop22b-identity node tests/loop22b.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop22b-"));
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
// (loop21-2 M-A21): an id already tracked at settle entry forces
// a fresh mirror of the CURRENT screen (mustMirror) — neither a
// landed initial write nor an authoritative match clears it;
// corrective failure trusts an authoritative match only when the
// id stands untracked AND (gen moved during the attempt or
// nothing landed); a corrective success clears a tracked id only
// if it was tracked before that mirror was issued, otherwise it
// mirrors once more; bounded 5, still moving = tracked failure.
function makeDevice(screen, authoritative) {
  return {
    screen, authoritative, gen: 0, status: "syncing",
    cloud: new Map(authoritative.map((x) => [x.id, x])),
    failed: new Set(), correctives: 0,
  };
}
async function runSettle(dev, it, intentHas, ok, duringCorrective) {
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
      else { dev.failed.add(it.id); dev.status = "error"; }
      return;
    }
    const genBeforeCorrective = dev.gen;
    const trackedBeforeCorrective = dev.failed.has(it.id);
    dev.correctives++;
    const outcome = duringCorrective ? duringCorrective(attempt) : undefined;
    if (outcome === "fail") {
      if (!dev.failed.has(it.id) &&
          (dev.gen !== genBeforeCorrective || !landed) &&
          authoritativeMatchesScreen()) reportSettled();
      else { dev.failed.add(it.id); dev.status = "error"; }
      return;
    }
    if (onScreen) dev.cloud.set(it.id, onScreen);
    else dev.cloud.delete(it.id);
    landed = true;
    const nowOnScreen = dev.screen.find((x) => x.id === it.id);
    if (!!nowOnScreen === !!onScreen &&
        (!nowOnScreen || !onScreen || SB.favItemsEqual(nowOnScreen, onScreen)) &&
        (trackedBeforeCorrective || !dev.failed.has(it.id))) {
      reportSettled();
      return;
    }
    mustMirror = true;
    ok = false;
  }
  dev.failed.add(it.id);
  dev.status = "error";
}
const cloudMatchesScreen = (dev, id) => {
  const inCloud = dev.cloud.get(id);
  const onScreen = dev.screen.find((x) => x.id === id);
  return !!inCloud === !!onScreen &&
    (!inCloud || !onScreen || SB.favItemsEqual(inCloud, onScreen));
};

// ── M-A21 initial-failure authoritative trust gated ────────────
await test("M-A21 audit trace: tracked + stale auth match mirrors, not synced-over-divergent", async () => {
  const z = item("Z");
  // Delete landed (cloud []), corrective write failed -> tracked
  // {Z} + error, screen [Z], authoritative [Z] pre-landing.
  // Settle-add (write failed) must mirror [Z], not clear tracked.
  const dev = makeDevice([z], [z]);
  dev.cloud.delete("Z");
  dev.failed.add("Z"); dev.status = "error";
  await runSettle(dev, z, true, false);
  assert.equal(dev.correctives, 1, "fresh mirror issued");
  assert.equal(dev.status, "synced");
  assert.ok(cloudMatchesScreen(dev, "Z"), "cloud mirrored to [Z] before synced");
  assert.equal(dev.failed.size, 0);
});
await test("M-A21 mirror trace: tracked resurrection mirrored back to []", async () => {
  const z = item("Z");
  const dev = makeDevice([], []);
  dev.cloud.set("Z", z); // divergent write landed, corrective failed
  dev.failed.add("Z"); dev.status = "error";
  await runSettle(dev, z, false, false);
  assert.equal(dev.correctives, 1);
  assert.equal(dev.status, "synced");
  assert.ok(cloudMatchesScreen(dev, "Z"), "cloud mirrored to []");
  assert.equal(dev.failed.size, 0);
});
await test("M-A21 tracked + mirror fails: tracked error kept, auth match not trusted", async () => {
  const z = item("Z");
  for (const ok of [false, true]) { // failed write AND stale landed write
    const dev = makeDevice([z], [z]);
    dev.cloud.delete("Z");
    dev.failed.add("Z"); dev.status = "error";
    await runSettle(dev, z, true, ok, () => "fail");
    assert.equal(dev.status, "error", `ok=${ok}`);
    assert.ok(dev.failed.has("Z"), `ok=${ok}: tracked id not cleared`);
    assert.equal(cloudMatchesScreen(dev, "Z"), false, "still divergent, honestly");
  }
});
await test("M-A21 tracked + ok=true: clears only after fresh mirror lands", async () => {
  const z = item("Z");
  const dev = makeDevice([z], [z]);
  dev.cloud.delete("Z"); // our write landed before the divergent delete
  dev.failed.add("Z");
  await runSettle(dev, z, true, true);
  assert.equal(dev.correctives, 1, "landed initial write alone did not clear");
  assert.equal(dev.status, "synced");
  assert.ok(cloudMatchesScreen(dev, "Z"));
});
await test("M-A21 tracked metadata divergence: mirror writes current screen item", async () => {
  const zNew = item("Z", "new label");
  const zOld = item("Z", "old label");
  const dev = makeDevice([zNew], [zNew]);
  dev.cloud.set("Z", zOld);
  dev.failed.add("Z");
  await runSettle(dev, zNew, true, false);
  assert.equal(dev.status, "synced");
  assert.equal(dev.cloud.get("Z").label, "new label");
});
await test("M-A21 m-c19 preserved: untracked auth match settles, no mirror", async () => {
  const z = item("Z");
  const dev = makeDevice([z], [z]); // cloud [Z] via snapshot
  await runSettle(dev, z, true, false);
  assert.equal(dev.correctives, 0);
  assert.equal(dev.status, "synced");
  assert.equal(dev.failed.size, 0);
  // Untracked genuine failure (auth mismatch) still tracked error.
  const dev2 = makeDevice([z], []);
  dev2.cloud.delete("Z");
  await runSettle(dev2, z, true, false);
  assert.equal(dev2.status, "error");
  assert.ok(dev2.failed.has("Z"));
});
await test("M-A21 other id tracked: own settle does not clear it or claim synced", async () => {
  const z = item("Z");
  const dev = makeDevice([z], [z]);
  dev.failed.add("Y");
  await runSettle(dev, z, true, false);
  assert.equal(dev.status, "error");
  assert.ok(dev.failed.has("Y") && !dev.failed.has("Z"));
});

// ── M-A21 hunt: corrective branches ─────────────────────────────
await test("M-A21 hunt: corrective failure + tracked during flight keeps error (both trust arms)", async () => {
  const z = item("Z");
  // !landed arm: divergent (screen [], intent add, write failed),
  // corrective delete fails, auth [] matches — but another settle
  // tracked Z during the flight.
  const dev = makeDevice([], []);
  await runSettle(dev, z, true, false, () => {
    dev.failed.add("Z");
    return "fail";
  });
  assert.equal(dev.status, "error");
  assert.ok(dev.failed.has("Z"));
  // gen-moved arm: snapshot applies during the failed corrective
  // AND another settle tracks Z in the same window.
  const dev2 = makeDevice([], []);
  dev2.cloud.set("Z", z);
  await runSettle(dev2, z, true, true, () => {
    dev2.screen = [z]; dev2.authoritative = [z]; dev2.gen++;
    dev2.failed.add("Z");
    return "fail";
  });
  assert.equal(dev2.status, "error");
  assert.ok(dev2.failed.has("Z"));
  // Same gen-moved shape untracked still settles (loop21b parity).
  const dev3 = makeDevice([], []);
  dev3.cloud.set("Z", z);
  await runSettle(dev3, z, true, true, () => {
    dev3.screen = [z]; dev3.authoritative = [z]; dev3.gen++;
    return "fail";
  });
  assert.equal(dev3.status, "synced");
});
await test("M-A21 hunt: tracked appears during corrective success -> re-mirror before clearing", async () => {
  const z = item("Z");
  const dev = makeDevice([], []);
  dev.cloud.set("Z", z);
  await runSettle(dev, z, true, true, (attempt) => {
    if (attempt === 0) dev.failed.add("Z"); // divergent settle tracked mid-flight
  });
  assert.equal(dev.correctives, 2, "second fresh mirror issued");
  assert.equal(dev.status, "synced");
  assert.ok(cloudMatchesScreen(dev, "Z"));
  assert.equal(dev.failed.size, 0);
  // Re-mirror failing keeps the tracked error.
  const dev2 = makeDevice([], []);
  dev2.cloud.set("Z", z);
  await runSettle(dev2, z, true, true, (attempt) => {
    if (attempt === 0) { dev2.failed.add("Z"); return undefined; }
    return "fail";
  });
  assert.equal(dev2.status, "error");
  assert.ok(dev2.failed.has("Z"));
});
await test("M-A21 bound: tracked + screen flips every mirror flight = tracked error", async () => {
  const z = item("Z");
  const dev = makeDevice([z], [z]);
  dev.cloud.delete("Z");
  dev.failed.add("Z");
  await runSettle(dev, z, true, false, () => {
    dev.screen = dev.screen.length ? [] : [z];
    dev.authoritative = dev.screen; dev.gen++;
  });
  assert.equal(dev.status, "error");
  assert.ok(dev.failed.has("Z"), "never a silent divergent synced");
});
await test("M-A21 wiring: mustMirror seeded from tracked, failure gate, tracked-before capture", () => {
  const toggle = fav.slice(fav.indexOf("const toggleFav"));
  assert.match(toggle,
    /let mustMirror = failedCloudIdsRef\.current\.has\(item\.id\);/);
  // loop23b U2: epoch capture supersedes trackedBeforeCorrective boolean
  assert.match(toggle,
    /const epochBeforeCorrective = failedCloudEpoch\(item\.id\);/);
  assert.match(toggle,
    /if \(!failedCloudIdsRef\.current\.has\(item\.id\) &&\s*failedCloudEpoch\(item\.id\) === epochBeforeCorrective &&\s*\(authoritativeApplyGenRef\.current !== genBeforeCorrective \|\|\s*!landed\) && authoritativeMatchesScreen\(\)\) \{/);
  assert.match(toggle,
    /failedCloudEpoch\(item\.id\) === epochBeforeCorrective\) \{/);
  // Initial branch still reachable only when untracked (!mustMirror).
  assert.match(toggle, /if \(!divergent && !mustMirror\) \{/);
  // Census: reportSettled has exactly the three gated call sites.
  assert.equal((toggle.match(/reportSettled\(\);/g) ?? []).length, 3);
});

// ── m-a21 subdivision-flag tag spec capped to ISO shape ────────
const flag = (code) => "\u{1f3f4}" +
  [...code].map((c) => String.fromCodePoint(0xe0000 + c.codePointAt(0))).join("") +
  "\u{e007f}";
await test("m-a21 real subdivision specs pass and normalise to themselves", () => {
  // loop23b m-a22: RGI allowlist only — ustx/usca/fr75/esmd now reject
  for (const code of ["gbeng", "gbsct", "gbwls"]) {
    const name = `Ali ${flag(code)}`;
    assert.equal(SB.hasControlOrBidi(name), false, code);
    assert.equal(profileOk(name), true, code);
    assert.equal(favLabelOk(name), true, code);
    assert.equal(SB.normalizeProfileName(name), name, code);
  }
  assert.equal(profileOk(flag("gbeng") + flag("gbsct")), true);
  assert.equal(profileOk(flag("gbeng") + " " + flag("gbwls")), true);
});
await test("m-a21 fake/unbounded specs reject (audit repros + shape edges)", () => {
  const payload28 = flag("a".repeat(28));
  assert.equal(payload28.length, 60, "audit repro: full 60-unit invisible name");
  const spoofs = [
    flag("xx"), // audit: fake 2-char subdivision
    flag("x"), flag(""), flag("gbengx"), flag("gbengland"),
    payload28, flag("a".repeat(6)), flag("z".repeat(20)),
    flag("123"), flag("12345"), flag("1"), // digits-only
    flag("g1eng"), flag("1beng"), flag("g1"), // digit in country
    flag("gbeng") + flag("xx"), flag("xx") + flag("gbeng"),
    flag("gbeng") + flag("a".repeat(10)),
    `Ali ${flag("xxxxxx")} Raza`,
  ];
  for (const name of spoofs) {
    assert.equal(SB.hasControlOrBidi(name), true, JSON.stringify(name));
    assert.equal(profileOk(name), false, JSON.stringify(name));
    assert.equal(favLabelOk(name), false, JSON.stringify(name));
  }
});
await test("m-a21 strip/normalise of fake spec: no invisible twin survives save", () => {
  const payload28 = flag("b".repeat(28));
  const n = SB.normalizeProfileName(payload28);
  assert.equal(n, "\u{1f3f4}", "tag payload stripped, black flag only");
  assert.equal(profileOk(n), true);
  const twin = SB.normalizeProfileName(`Ali ${flag("xx")} Raza`);
  assert.ok(!/[\u{e0000}-\u{e0fff}]/u.test(twin), "no tag char survives");
  assert.equal(profileOk(twin), true, JSON.stringify(twin));
  assert.equal(SB.hasControlOrBidi(SB.stripControlOrBidi(payload28)), false);
  // Legit flag at the 60-char cut still saves (loop21b parity).
  const cut = SB.normalizeProfileName("A".repeat(55) + flag("gbeng"));
  assert.ok(cut.length <= 60 && profileOk(cut), JSON.stringify(cut));
});
await test("m-a21 sweep: tag fragments never strand / validator-reject after normalise", () => {
  const alphabet = [
    "A", " ", "\u{1f3f4}", "\u{e0067}", "\u{e0062}", "\u{e0065}",
    "\u{e006e}", "\u{e007f}", "\u{e0031}", "\u200c", "\ufe0f", "4", "\u20e3",
  ];
  let seed = 0x22b;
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
  // loop23b m-a22: shape regex superseded by RGI allowlist
  assert.match(sb, /RGI_SUBDIVISION_SPECS = new Set\(\["gbeng", "gbsct", "gbwls"\]\)/);
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
