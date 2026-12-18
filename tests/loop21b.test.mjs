/**
 * Re-audit loop 20-2 regression tests — FIX LOOP 21B
 * (identity/emergency). Misleading 1 / Minor 2 exact scenarios vs
 * compiled lib (fault-injected concurrency simulation of the
 * toggle settle) + source census for the async wiring.
 * Run: TMPDIR=~/workspace/.tmp-test node tests/loop21b.test.mjs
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
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop21b-"));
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
// (loop20-2 M-A20): gen captured before each corrective; screen
// movement during its flight forces mirroring the CURRENT screen
// (mustMirror) instead of trusting intent/authoritative match;
// corrective failure trusts an authoritative match only when the
// gen moved during the attempt or nothing of ours ever landed;
// bounded 5, still moving = tracked failure.
function makeDevice(screen, authoritative) {
  return {
    screen, authoritative, gen: 0, status: "syncing",
    cloud: new Map(authoritative.map((x) => [x.id, x])),
    failed: new Set(),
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
  let mustMirror = false;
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
    // Fault injection: interleaving lands while the corrective
    // flies, then the corrective lands after it (or fails).
    const outcome = duringCorrective ? duringCorrective(attempt) : undefined;
    if (outcome === "fail") {
      if ((dev.gen !== genBeforeCorrective || !landed) &&
          authoritativeMatchesScreen()) reportSettled();
      else { dev.failed.add(it.id); dev.status = "error"; }
      return;
    }
    if (onScreen) dev.cloud.set(it.id, onScreen);
    else dev.cloud.delete(it.id);
    landed = true;
    const nowOnScreen = dev.screen.find((x) => x.id === it.id);
    if (!!nowOnScreen === !!onScreen &&
        (!nowOnScreen || !onScreen || SB.favItemsEqual(nowOnScreen, onScreen))) {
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

// ── M-A20 toggle corrective generation-reconciled ───────────────
await test("M-A20 trace1 snapshot [Z] during corrective delete: mirrored back", async () => {
  const z = item("Z");
  // Toggle-add Z landed after toggle-remove's delete: cloud [Z],
  // screen [], authoritative []. Settle-add issues corrective
  // delete; snapshot [Z] applies during its flight.
  const dev = makeDevice([], []);
  dev.cloud.set("Z", z);
  await runSettle(dev, z, true, true, (attempt) => {
    if (attempt === 0) {
      dev.screen = [z]; dev.authoritative = [z]; dev.gen++;
    }
  });
  assert.equal(dev.status, "synced");
  assert.ok(cloudMatchesScreen(dev, "Z"), "cloud re-mirrored to screen [Z]");
  assert.equal(dev.failed.size, 0);
});
await test("M-A20 trace2 mirror: snapshot [] during corrective write: no resurrection", async () => {
  const z = item("Z");
  // Toggle-remove Z delete landed, screen re-added [Z]; settle-
  // remove corrective write Z races a snapshot [] apply.
  const dev = makeDevice([z], [z]);
  dev.cloud.delete("Z");
  await runSettle(dev, z, false, true, (attempt) => {
    if (attempt === 0) {
      dev.screen = []; dev.authoritative = []; dev.gen++;
    }
  });
  assert.equal(dev.status, "synced");
  assert.ok(cloudMatchesScreen(dev, "Z"), "cloud re-mirrored to screen []");
  assert.equal(dev.failed.size, 0);
});
await test("M-A20 hunt: re-toggle during corrective (no gen move) also mirrored", async () => {
  const z = item("Z");
  const dev = makeDevice([], []);
  dev.cloud.set("Z", z); // add landed after remove
  await runSettle(dev, z, true, true, (attempt) => {
    if (attempt === 0) { // user re-adds Z, its write settles first
      dev.screen = [z];
      dev.cloud.set("Z", z);
    }
  });
  assert.equal(dev.status, "synced");
  assert.ok(cloudMatchesScreen(dev, "Z"),
    "corrective delete landed over the re-add, then mirror rewrote Z");
});
await test("M-A20 hunt: corrective failure + stale authoritative match is not synced", async () => {
  const z = item("Z");
  // Add Z landed (cloud [Z]), screen [], authoritative [] from
  // BEFORE the landing. Corrective delete fails, gen unmoved:
  // authoritative match proves nothing — tracked error.
  const dev = makeDevice([], []);
  dev.cloud.set("Z", z);
  await runSettle(dev, z, true, true, () => "fail");
  assert.equal(dev.status, "error");
  assert.ok(dev.failed.has("Z"));
  // Snapshot applying DURING the failed corrective postdates the
  // landing: cloud [Z] snapshot, screen [Z] — legit settled.
  const dev2 = makeDevice([], []);
  dev2.cloud.set("Z", z);
  await runSettle(dev2, z, true, true, () => {
    dev2.screen = [z]; dev2.authoritative = [z]; dev2.gen++;
    return "fail";
  });
  assert.equal(dev2.status, "synced");
  assert.ok(cloudMatchesScreen(dev2, "Z"));
  // Nothing of ours ever landed (add failed, removed, corrective
  // delete fails, authoritative [] = screen): m-c19 preserved.
  const dev3 = makeDevice([], []);
  await runSettle(dev3, z, true, false, () => "fail");
  assert.equal(dev3.status, "synced");
  assert.equal(dev3.failed.size, 0);
});
await test("M-A20 bound: screen flips every corrective flight = tracked error", async () => {
  const z = item("Z");
  const dev = makeDevice([], []);
  dev.cloud.set("Z", z);
  await runSettle(dev, z, true, true, () => {
    dev.screen = dev.screen.length ? [] : [z];
    dev.authoritative = dev.screen; dev.gen++;
  });
  assert.equal(dev.status, "error");
  assert.ok(dev.failed.has("Z"), "never a silent divergent synced");
});
await test("M-A20 gen move leaving this id stable still settles", async () => {
  const z = item("Z");
  const dev = makeDevice([], []);
  dev.cloud.set("Z", z);
  await runSettle(dev, z, true, true, (attempt) => {
    if (attempt === 0) { dev.authoritative = []; dev.gen++; } // screen [] stands
  });
  assert.equal(dev.status, "synced");
  assert.ok(cloudMatchesScreen(dev, "Z"));
});
await test("M-A20 wiring: gen capture + mustMirror in toggle settle", () => {
  const toggle = fav.slice(fav.indexOf("const toggleFav"));
  assert.match(toggle, /const genBeforeCorrective = authoritativeApplyGenRef\.current;/);
  // loop22b: mustMirror seeded from tracked id (M-A21), not false
  assert.match(toggle, /let mustMirror = failedCloudIdsRef\.current\.has\(item\.id\);/);
  assert.match(toggle, /if \(!divergent && !mustMirror\) \{/);
  assert.match(toggle, /mustMirror = true; \/\/ mirror the newest screen next pass/);
  assert.match(toggle, /for \(let attempt = 0; attempt < 5; attempt\+\+\)/);
  assert.doesNotMatch(toggle, /ok = true; \/\/ corrective landed/);
  // exhaustion no longer trusts the authoritative list
  const tail = toggle.slice(toggle.indexOf("Still moving at the bound"));
  assert.doesNotMatch(tail.slice(0, tail.indexOf("operation.then")),
    /authoritativeMatchesScreen/);
});

// ── m-a20 invisible ring: tags-plane DI / PUA / unassigned ─────
await test("m-a20 tags-plane DI + PUA + unassigned reject (full census)", () => {
  const ranges = [[0xe0002, 0xe001f], [0xe0080, 0xe00ff], [0xe01f0, 0xe0fff]];
  let count = 0;
  for (const [lo, hi] of ranges)
    for (let cp = lo; cp <= hi; cp++) {
      count++;
      const ch = String.fromCodePoint(cp);
      assert.ok(SB.hasControlOrBidi(`A${ch}B`),
        `U+${cp.toString(16).toUpperCase()} must reject`);
    }
  assert.equal(count, 3758);
  const bad = ["\ue000", "\uf8ff", "\u{f0000}", "\u{10fffd}",
    "\u0378", "\u0530", "\u{1fffc}", "\u{e0002}", "\u{e0080}", "\u{e01f0}"];
  for (const ch of bad) {
    const tag = `U+${ch.codePointAt(0).toString(16).toUpperCase()}`;
    assert.ok(SB.CONTROL_OR_BIDI_RE.test(ch), tag);
    assert.equal(profileOk(`Ali${ch}Raza`), false, tag);
    assert.equal(favLabelOk(`X${ch}Y`), false, tag);
    assert.equal(SB.normalizeProfileName(`Ali${ch}Raza`), "Ali Raza", tag);
  }
  // IDs stay strict under the widened gate too.
  assert.equal(SB.validPatientProfile(
    { id: "p\ue0001", name: "Ali", weightKg: 10, ageYears: 5 }), false);
  assert.equal(favLabelOk("Ali"), true);
});
await test("m-a20 VS16 keycap needs U+20E3; mark-joiner; ©ZWJ; modifier", () => {
  const spoofs = [
    "Bed4\ufe0f", "Bed#\ufe0f", "Bed*\ufe0f", "4\ufe0e\u20e3", "4\u20e3", // loop24B bare keycap twin
    "Ali\u200c\u0301", "\u0301\u200cAli", "Ali\u200d\u0301",
    "\u00a9\u200d\u00a9", "\u{1f600}\u200d\u00a9", "\u00a9\ufe0f\u200d\u{1f600}",
    "\u2122\u200d\u{1f600}", "\u2695\u200d\u{1f469}", // bare staff before ZWJ
    "\u{1f3fd}\u200d\u{1f600}", "\u{1f3fd}\ufe0f", "\u{1f600}\u200d\u{1f3fd}",
    "\u{1f3f4}\ufe0f", // black flag takes tags, not a selector
  ];
  for (const name of spoofs) {
    assert.equal(SB.hasControlOrBidi(name), true, JSON.stringify(name));
    assert.equal(profileOk(name), false, JSON.stringify(name));
    assert.equal(favLabelOk(name), false, JSON.stringify(name));
  }
  const legit = [
    "4\ufe0f\u20e3", "#\ufe0f\u20e3", "*\ufe0f\u20e3",
    "Bed 4\ufe0f\u20e3", "\u00a9\ufe0f", "\u2764\ufe0f",
    "\u2764\ufe0f\u200d\u{1f525}", // heart on fire
    "\u{1f3f3}\ufe0f\u200d\u{1f308}", // rainbow flag
    "\u{1f3f4}\u200d\u2620\ufe0f", // pirate flag
    "\u{1f469}\u{1f3fd}\u200d\u2695\ufe0f", // woman health worker, skin tone
    "\u{1f43b}\u200d\u2744\ufe0f", // polar bear
    "\u{1f3c3}\u200d\u2642\ufe0f", // man running
    "\u00c1\u200cB", // letter + mark (NFC, loop24B) + ZWNJ + letter
    "क\u094d\u200dष", "می\u200cخواهم", "بچہ\u200cعلی",
  ];
  for (const name of legit) {
    assert.equal(SB.hasControlOrBidi(name), false, JSON.stringify(name));
    assert.equal(profileOk(name), true, JSON.stringify(name));
    assert.equal(SB.normalizeProfileName(name), name, JSON.stringify(name));
  }
});
await test("m-a20 England/subdivision flag passes; stray tags reject", () => {
  const flag = (code) => "\u{1f3f4}" +
    [...code].map((c) => String.fromCodePoint(0xe0000 + c.codePointAt(0))).join("") +
    "\u{e007f}";
  // loop23b m-a22: RGI allowlist only — ustx/usca now reject (loop23b suite)
  for (const code of ["gbeng", "gbsct", "gbwls"]) {
    const name = `Ali ${flag(code)}`;
    assert.equal(SB.hasControlOrBidi(name), false, code);
    assert.equal(profileOk(name), true, code);
    assert.equal(favLabelOk(name), true, code);
    assert.equal(SB.normalizeProfileName(name), name, code);
  }
  assert.equal(profileOk(flag("gbeng") + flag("gbsct")), true);
  const spoofs = [
    "\u{1f3f4}\u{e0067}\u{e0062}\u{e0065}\u{e006e}\u{e0067}", // no cancel tag
    "\u{e007f}", "Ali\u{e0067}Raza", "\u{1f3f4}\u{e007f}", // cancel alone
    "\u{1f3f4}\u{e0067}\u{e007f}", // spec too short
    "Ali\u{e0001}Raza", // deprecated language tag
    flag("gbeng") + "\u{e007f}", // double cancel
  ];
  for (const name of spoofs) {
    assert.equal(SB.hasControlOrBidi(name), true, JSON.stringify(name));
    assert.equal(profileOk(name), false, JSON.stringify(name));
  }
});

// ── m-b20 strip stranded joiners / save refusal ────────────────
await test("m-b20 audit repros normalise to validator-passing names", () => {
  for (const raw of ["Ali\u200c\ufe0fRaza", "Ali\ufe0f\u200d\u{1f469}"]) {
    const n = SB.normalizeProfileName(raw);
    assert.ok(n.length > 0, JSON.stringify(raw));
    assert.equal(profileOk(n), true, `${JSON.stringify(raw)} -> ${JSON.stringify(n)}`);
    assert.equal(SB.hasControlOrBidi(SB.stripControlOrBidi(raw)), false);
  }
});
await test("m-b20 sweep: strip stable + normalize never validator-rejected", () => {
  const alphabet = [
    "A", "l", "i", " ", "4", "#", "*", "\u200c", "\u200d", "\ufe0f", "\ufe0e",
    "\u20e3", "\u0301", "\u{1f469}", "\u2695", "\u{1f3fd}", "\u{1f3f4}",
    "\u{e0067}", "\u{e0062}", "\u{e007f}", "\ue000", "\u0378", "\u00a0",
    "\u202e", "\ud800", "\u00a9", "م", "ی", "\u094d", "क",
  ];
  let seed = 0x21b;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  let invalid = 0, checked = 0;
  for (let s = 0; s < 30000; s++) {
    const len = 1 + Math.floor(rnd() * 14);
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
  assert.ok(checked > 20000, `sweep covered ${checked} non-empty names`);
  assert.equal(invalid, 0, "no normalised name is validator-rejected");
});
await test("m-b20 hunt: 60-char cut truncating keycap/flag/joiner still saves", () => {
  const england = "\u{1f3f4}\u{e0067}\u{e0062}\u{e0065}\u{e006e}\u{e0067}\u{e007f}";
  const samples = [
    "A".repeat(57) + "4\ufe0f\u20e3", // cut between VS16 and U+20E3
    "A".repeat(58) + "4\ufe0f\u20e3",
    "A".repeat(52) + england, // cut inside tag sequence
    "A".repeat(55) + england,
    "A".repeat(58) + england,
    "A".repeat(57) + "می\u200cخواهم",
    "Ali " + england + " Raza " + "B".repeat(60),
    "\u{1f469}\u{1f3fd}\u200d\u2695\ufe0f".repeat(12),
  ];
  for (const raw of samples) {
    const n = SB.normalizeProfileName(raw);
    assert.ok(n.length > 0 && n.length <= 60, JSON.stringify(raw));
    assert.equal(profileOk(n), true,
      `${JSON.stringify(raw)} -> ${JSON.stringify(n)}`);
  }
});

// ── Hunt: awaited-path census ───────────────────────────────────
await test("hunt: every awaited fav write is loop-reconciled", () => {
  // Cleanup + reconcile + toggle corrective are the only direct
  // awaited single writes; batches are allSettled.
  assert.doesNotMatch(fav, /await Promise\.all\(/);
  assert.ok((fav.match(/Promise\.allSettled\(/g) ?? []).length >= 5);
  assert.match(fav, /const genAtStart = authoritativeApplyGenRef\.current;/);
  assert.match(fav, /const genBeforeCorrective = authoritativeApplyGenRef\.current;/);
  // gate widened structurally, one copy only
  const sb = src("lib/syncBackup.ts");
  assert.match(sb, /\[\\p\{Cf\}\\p\{Cs\}\\p\{Co\}\\p\{Cn\}\]/);
  assert.match(sb, /for \(let pass = 0; pass <= current\.length; pass\+\+\)/);
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
