/**
 * Cloud-sync boundary validation + pull/push state machine
 * (reaudit-loop9-2 W1/W2/M6, fix10-B). Pure functions so the exact
 * audit scenarios are unit-testable without Firestore.
 *
 * Rules:
 *  - Any cloud field that would change local confirmed state —
 *    including ADDING an age/weight to a partially-set local patient
 *    or replacing a typed-but-unconfirmed entry — requires confirm.
 *    A composite of local + cloud children is never applied silently.
 *  - An aborted/failed pull NEVER pushes local state over the cloud
 *    backup. Push is allowed only after a pull that completed and
 *    was reconciled (applied, declined-with-confirm, or no backup).
 *  - Declining the patient replace applies NOTHING (favorites /
 *    history / prefs included) and does not mark anything pushed;
 *    the local state then overwrites the cloud on the next push,
 *    which is the user's explicit keep-current choice.
 *  - Favorites/history/prefs are shape-validated at the boundary;
 *    corrupt entries are dropped, never thrown on, never persisted.
 */
import { isPlausibleAgeYears, isPlausibleWeightKg } from "./plausibility";

export interface LocalPatientSnapshot {
  weightConfirmed: boolean;
  weightKg: number;
  ageConfirmed: boolean;
  ageYears: number;
  /** Typed text present but unconfirmed (implausible/partial entry). */
  weightEntered: boolean;
  ageEntered: boolean;
}

export interface CloudPatient {
  weightKg: number; // 0 = cleared/absent tombstone
  age: number | null; // null = cleared/absent
}

/** True when applying the cloud patient would change anything local
 *  (confirmed values, partial state, or a typed entry) — confirm
 *  required. Identical confirmed patient = no confirm, no wipe. */
export function syncedPatientDiffers(local: LocalPatientSnapshot, cloud: CloudPatient): boolean {
  // Completely blank device = restore scenario, nothing to composite.
  if (!local.weightConfirmed && !local.ageConfirmed && !local.weightEntered && !local.ageEntered)
    return false;
  // A typed-but-unconfirmed entry (implausible/partial) would be
  // silently cleared/replaced by ANY restore, tombstone included
  // (loop10-2 m1) — always confirm.
  if ((local.weightEntered && !local.weightConfirmed) ||
      (local.ageEntered && !local.ageConfirmed)) return true;
  const localWt = local.weightConfirmed ? local.weightKg : 0;
  const localAge = local.ageConfirmed ? local.ageYears : null;
  return localWt !== cloud.weightKg || localAge !== cloud.age;
}

export type PullOutcome =
  | "applied"          // backup applied (patient accepted or identical)
  | "declined"         // user kept current patient — nothing applied
  | "no-backup"        // cloud empty — local may seed it
  | "aborted-mutation" // local changed during pull/confirm
  | "failed";          // getDoc/parse failure

/** Push gate (W2): only a completed, reconciled pull may push. */
export function pullAllowsPush(outcome: PullOutcome | null): boolean {
  return outcome === "applied" || outcome === "declined" || outcome === "no-backup";
}

// ── Shape validation ────────────────────────────────────────────────

export const TEXT_SIZES = ["small", "medium", "large", "xlarge"] as const;
export const STARTUP_SCREENS = ["home", "calculator", "emergency", "formulary"] as const;
export type SyncTextSize = (typeof TEXT_SIZES)[number];
export type SyncStartupScreen = (typeof STARTUP_SCREENS)[number];

export interface SyncHistoryEntry {
  drugId: string;
  drugName: string;
  weightKg: number;
  summary: string;
  at: number;
}

export interface ValidatedSyncBackup {
  patient: CloudPatient;
  weightUnit: "kg" | "lbs";
  ageUnit: "years" | "months";
  calcFavorites: string[] | null; // null = absent/invalid, leave local
  textSize: SyncTextSize | null;
  startupScreen: SyncStartupScreen | null;
  history: SyncHistoryEntry[] | null;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Control + bidi-override chars never enter names/summaries
 *  (loop10-2 m2: newline/control/bidi spoofing in synced text).
 *  Loop18-2 m-b18: structural class instead of ring-chasing —
 *  every Unicode format char (\p{Cf}: soft hyphen, Arabic letter
 *  mark, zero-width/bidi controls, word joiner, deprecated
 *  formats, BOM, interlinear annotation anchors U+FFF9–FFFB,
 *  shorthand/format controls U+1BCA0–1BCA3/U+1D173–1D17A, tag chars) plus
 *  lone surrogates (\p{Cs} under the u flag; paired surrogates
 *  forming a real character do not match), C0/C1-style controls
 *  and DEL, combining grapheme joiner (U+034F), Mongolian vowel
 *  separator (U+180E), variation selectors (U+FE00–FE0F and
 *  U+E0100–E01EF), noncharacters (U+FDD0–FDEF, U+FFFE/U+FFFF),
 *  and the invisible filler/blank code points that are not Cf:
 *  Hangul fillers (U+115F/U+1160/U+3164/U+FFA0), braille blank
 *  (U+2800) and Khmer inherent aq/aa (U+17B4/U+17B5). One gate,
 *  used identically for favourite id/label/fields, profile
 *  id/name, calc-favourite ids, history and sync text.
 *  Loop19-2 m-a19, one ring out: EVERY plane's noncharacters
 *  (U+1FFFE/U+1FFFF … U+10FFFE/U+10FFFF, not only BMP), the
 *  remaining default-ignorables (Mongolian free variation
 *  selectors U+180B–U+180D + U+180F, specials U+FFF0–U+FFF8,
 *  object replacement U+FFFC, unassigned default-ignorables
 *  U+2065/U+E0000, musical null notehead U+1D159, Khitan filler
 *  U+16FE4), and exotic spaces (U+00A0/U+1680/U+2000–U+200A/
 *  U+2028/U+2029/U+202F/U+205F/U+3000 — a NBSP-joined name is a
 *  visually identical spoof of the space-joined one; the save
 *  pipeline normalises them to a plain space instead).
 *  Loop20-2 m-a20, structural close instead of ring-chasing:
 *  private-use (\p{Co}) and unassigned (\p{Cn}) code points are
 *  tofu/blank spoofs in a name — this covers the unassigned
 *  tags-plane default-ignorables (U+E0002–U+E001F,
 *  U+E0080–U+E00FF, U+E01F0–U+E0FFF; only U+E0000 was listed)
 *  and every other unassigned point (U+0378, U+0530, …) in one
 *  class. Assigned tag chars stay \p{Cf} rejects except inside
 *  a valid subdivision flag (legitTagAt below). */
export const CONTROL_OR_BIDI_RE =
  /(?:[\u0000-\u001f\u007f-\u009f\u00a0\u034f\u115f\u1160\u1680\u17b4\u17b5\u180b-\u180f\u2000-\u200a\u2028\u2029\u202f\u205f\u2065\u2800\u3000\u3164\ufe00-\ufe0f\ufdd0-\ufdef\uffa0\ufff0-\ufff8\ufffc\ufffe\uffff\u{16fe4}\u{1d159}\u{1fffe}\u{1ffff}\u{2fffe}\u{2ffff}\u{3fffe}\u{3ffff}\u{4fffe}\u{4ffff}\u{5fffe}\u{5ffff}\u{6fffe}\u{6ffff}\u{7fffe}\u{7ffff}\u{8fffe}\u{8ffff}\u{9fffe}\u{9ffff}\u{afffe}\u{affff}\u{bfffe}\u{bffff}\u{cfffe}\u{cffff}\u{dfffe}\u{dffff}\u{efffe}\u{effff}\u{ffffe}\u{fffff}\u{10fffe}\u{10ffff}\u{e0000}\u{e0100}-\u{e01ef}]|[\p{Cf}\p{Cs}\p{Co}\p{Cn}])/u;

/** Legit joiners (loop19-2 m-b19, tightened loop20-2 m-a20):
 *  ZWNJ/ZWJ are real orthography (Persian/Urdu names —
 *  می‌خواهم, Indic conjuncts) and emoji sequence glue
 *  (👩‍⚕️), but \p{Cf} rejected/stripped every one. A SINGLE
 *  joiner is legit only between a letter (possibly carrying
 *  combining marks — क्‍ष) and a following LETTER, or as ZWJ
 *  glue between real emoji components. Loop20-2 looseness
 *  closed: a bare combining mark no longer satisfies either
 *  side (Ali\u200c\u0301, \u0301\u200cAli), ©/®/™ are never
 *  ZWJ components (©\u200d©), a skin-tone modifier counts
 *  only on a pictographic base (standalone 🏽\u200d😀), and a
 *  pictographic without emoji presentation counts only with
 *  its VS16 (❤️‍🔥, 👩‍⚕️) — bare ⚕/© neighbours reject.
 *  Edge, doubled or digit/space-adjacent joiners stay
 *  invisible-spoof rejects. Context is checked by scanning
 *  code points — no regex lookbehind (Hermes lacks it). */
const LETTER_RE = /\p{L}/u;
const MARK_RE = /\p{M}/u;
const PICTOGRAPHIC_RE = /\p{Extended_Pictographic}/u;
const EMOJI_PRESENTATION_RE = /\p{Emoji_Presentation}/u;
const EMOJI_MODIFIER_RE = /\p{Emoji_Modifier}/u;
const TEXT_SYMBOL_RE = /[\u00a9\u00ae\u2122]/u; // © ® ™
function letterBeforeJoiner(chars: string[], i: number): boolean {
  let j = i - 1;
  if (j < 0) return false;
  if (LETTER_RE.test(chars[j])) return true;
  if (!MARK_RE.test(chars[j])) return false;
  while (j >= 0 && MARK_RE.test(chars[j])) j--;
  return j >= 0 && LETTER_RE.test(chars[j]);
}
function emojiBeforeJoiner(chars: string[], i: number): boolean {
  const prev = chars[i - 1];
  const base = chars[i - 2];
  if (prev === "\ufe0f") // ❤️‍🔥 / 🏳️‍🌈: VS16 on a pictographic base
    return base !== undefined && PICTOGRAPHIC_RE.test(base) &&
      !TEXT_SYMBOL_RE.test(base);
  if (EMOJI_MODIFIER_RE.test(prev)) // 👩🏽‍⚕️: modifier on a base, not standalone
    return base !== undefined && PICTOGRAPHIC_RE.test(base) &&
      !EMOJI_MODIFIER_RE.test(base) && !TEXT_SYMBOL_RE.test(base);
  return PICTOGRAPHIC_RE.test(prev) && EMOJI_PRESENTATION_RE.test(prev);
}
function emojiAfterJoiner(chars: string[], i: number): boolean {
  const next = chars[i + 1];
  return PICTOGRAPHIC_RE.test(next) && !TEXT_SYMBOL_RE.test(next) &&
    next !== "\u{1f3f4}" && // black flag is a sequence base, never a ZWJ tail
    (EMOJI_PRESENTATION_RE.test(next) || chars[i + 2] === "\ufe0f");
}
function legitJoinerAt(chars: string[], i: number): boolean {
  const ch = chars[i];
  if (ch !== "\u200c" && ch !== "\u200d") return false;
  const next = chars[i + 1];
  if (chars[i - 1] === undefined || next === undefined) return false;
  if (letterBeforeJoiner(chars, i) && LETTER_RE.test(next)) return true;
  return ch === "\u200d" && emojiBeforeJoiner(chars, i) &&
    emojiAfterJoiner(chars, i);
}
/** Emoji presentation selectors U+FE0E/U+FE0F are part of the
 *  emoji sequence (👩‍⚕️, ©️), not invisible spoofing, when
 *  they directly follow a pictographic. Loop20-2 m-a20: after
 *  a keycap base ([0-9#*]) VS16 is legit ONLY as part of the
 *  full keycap sequence (4\ufe0f\u20e3 — bare Bed4\ufe0f is
 *  an invisible selector), and after a standalone skin-tone
 *  modifier it is never legit (🏽\ufe0f; modifiers are not
 *  pictographic, so dropping them here rejects it). The black
 *  flag takes tag sequences, not a selector. After a letter
 *  or standalone selectors stay rejects. */
function legitVariationSelectorAt(chars: string[], i: number): boolean {
  if (chars[i] !== "\ufe0e" && chars[i] !== "\ufe0f") return false;
  const prev = chars[i - 1];
  if (prev === undefined) return false;
  if (/[0-9#*]/.test(prev))
    return chars[i] === "\ufe0f" && chars[i + 1] === "\u20e3";
  return PICTOGRAPHIC_RE.test(prev) && prev !== "\u{1f3f4}";
}
/** Subdivision flags (loop20-2 m-a20): 🏴 + tag spec chars
 *  (U+E0030–U+E0039, U+E0061–U+E007A) + cancel tag U+E007F —
 *  England/Scotland/Wales (the RGI three)… The assigned tag chars are
 *  \p{Cf}, so the England flag false-rejected while its
 *  unassigned neighbours passed. Tag chars are legit ONLY
 *  inside a complete, terminated sequence on the black-flag
 *  base; a stray/unterminated tag char stays a reject.
 *  Loop21-2 m-a21: the spec is capped to the real ISO 3166-2
 *  shape — 2-letter country + 1–3 char subdivision. An
 *  unbounded spec was an invisible payload (28 tag chars =
 *  a full 60-unit profile name, visually identical twins),
 *  and digits-only / 2-char fake specs ("xx") passed too.
 *  Loop22-2 m-a22: shape alone still admitted fake-but-shaped
 *  specs (zzeng, xx1, gb123) — bounded invisible twins — and
 *  even real non-RGI specs (ustx, fr75) render as a plain
 *  black flag on most renderers, i.e. twins of each other.
 *  Only the three RGI subdivision flags render distinctly,
 *  so the spec is allowlisted to exactly those; every other
 *  spec rejects / strips to the plain black flag. */
function isTagSpec(ch: string): boolean {
  const cp = ch.codePointAt(0) ?? 0;
  return (cp >= 0xe0030 && cp <= 0xe0039) ||
    (cp >= 0xe0061 && cp <= 0xe007a);
}
const RGI_SUBDIVISION_SPECS = new Set(["gbeng", "gbsct", "gbwls"]);
function legitTagAt(chars: string[], i: number): boolean {
  if (!isTagSpec(chars[i]) && chars[i] !== "\u{e007f}") return false;
  let start = i;
  while (start > 0 && isTagSpec(chars[start - 1])) start--;
  if (chars[start - 1] !== "\u{1f3f4}") return false;
  let end = start;
  while (end < chars.length && isTagSpec(chars[end])) end++;
  if (chars[end] !== "\u{e007f}" || i > end) return false;
  const spec = chars.slice(start, end)
    .map((ch) => String.fromCodePoint((ch.codePointAt(0) ?? 0) - 0xe0000))
    .join("");
  return RGI_SUBDIVISION_SPECS.has(spec);
}
const legitContextualAt = (chars: string[], i: number): boolean =>
  legitJoinerAt(chars, i) || legitVariationSelectorAt(chars, i) ||
  legitTagAt(chars, i);
/** Orphan combining marks + bare keycap (loop24-2 hunt, one
 *  layer past the tag allowlist): a mark with no base — at the
 *  start or after a space ("\u0301Ali", "Ali \u0301Raza") — is
 *  never orthography in any script (Indic/Arabic/Hebrew/Thai
 *  marks all sit on a letter); it renders on a dotted circle /
 *  floating over the space, a spoof-grade decoration the Cf
 *  class never caught (marks are \p{M}). A bare enclosing
 *  keycap U+20E3 ("Bed4\u20e3", "A\u20e3") likewise renders
 *  as the keycap emoji on many platforms — a twin of the full
 *  [0-9#*]+VS16+U+20E3 sequence — so U+20E3 is legit ONLY in
 *  that full sequence. Other enclosing marks on a real base
 *  (Ali\u20dd) stay legit decoration. */
function orphanMarkAt(chars: string[], i: number): boolean {
  if (!MARK_RE.test(chars[i])) return false;
  let j = i - 1;
  while (j >= 0 && MARK_RE.test(chars[j])) j--;
  return j < 0 || /\s/u.test(chars[j]);
}
function bareKeycapAt(chars: string[], i: number): boolean {
  if (chars[i] !== "\u20e3") return false;
  return !(chars[i - 1] === "\ufe0f" && /[0-9#*]/.test(chars[i - 2] ?? ""));
}
/** Strict id gate (loop25-2 m-d24): id fields deliberately use
 *  CONTROL_OR_BIDI_RE with NO legit-contextual allowances
 *  (joiners/VS/tags are pure spoofing in ids), but that regex
 *  has no \p{M}, so orphan marks / bare keycap — gated only
 *  via hasControlOrBidi on name/label/text — passed every id
 *  gate: "\u0301Ali", "Ali \u0301Raza", "Bed4\u20e3" were
 *  distinct profile/favourite/calc/history ids, and the bare
 *  keycap passed while the full 4+VS16+U+20E3 rejected (VS16
 *  is in the regex) — exactly inverted. Ids now also reject
 *  the orphan/bare-keycap subset; a mark on a real base
 *  (canonical "caf\u00e9" id, Indic conjunct, Ali\u20dd)
 *  still passes. One predicate for all four id gates:
 *  profile id, favourite id, calc-favourite id, history
 *  drugId (backup import flows through the profile gate). */
const hasIdSpoofChars = (text: string): boolean => {
  if (CONTROL_OR_BIDI_RE.test(text)) return true;
  const chars = [...text];
  return chars.some((_, i) => orphanMarkAt(chars, i) || bareKeycapAt(chars, i));
};
const gatedAt = (chars: string[], i: number): boolean =>
  (CONTROL_OR_BIDI_RE.test(chars[i]) && !legitContextualAt(chars, i)) ||
  orphanMarkAt(chars, i) || bareKeycapAt(chars, i);
/** The one identity gate, joiner-aware: true when the text
 *  carries a control/bidi/invisible char other than a legit
 *  contextual ZWNJ/ZWJ, emoji presentation selector or
 *  subdivision-flag tag sequence, or an orphan combining
 *  mark / bare keycap (loop24-2). */
export function hasControlOrBidi(text: string): boolean {
  const chars = [...text];
  return chars.some((_, i) => gatedAt(chars, i));
}
/** Replace every control/bidi/invisible char (global, u-flag
 *  preserved — rebuilding from .source without "u" would break
 *  the \p classes), keeping legit contextual ZWNJ/ZWJ, emoji
 *  presentation selectors and flag tag sequences so a
 *  Persian/Urdu name normalises to itself, not a different
 *  space-joined name. Loop20-2 m-b20: legit context must be
 *  re-judged on the STRIPPED string, iterated until stable —
 *  deciding once on the original stranded a joiner against a
 *  stripped neighbour (Ali\u200c\ufe0fRaza → "Ali\u200c Raza",
 *  Ali\ufe0f\u200d👩 → "Ali \u200d👩"), both validator
 *  rejects the save then silently refused. Each changing pass
 *  replaces at least one gated char with the (ungated)
 *  replacement, so this terminates; the stable output passes
 *  hasControlOrBidi by construction. */
export function stripControlOrBidi(text: string, replacement = " "): string {
  let current = text;
  for (let pass = 0; pass <= current.length; pass++) {
    const chars = [...current];
    const next = chars.map((ch, i) =>
      gatedAt(chars, i) ? replacement : ch).join("");
    if (next === current) return current;
    current = next;
  }
  return current;
}

/** Canonical identity text (loop24-2 hunt): canonically
 *  equivalent strings render IDENTICALLY but compared unequal
 *  everywhere — NFD "Ali\u0301" vs NFC "Al\u00ed", Hangul jamo
 *  vs syllable, Angstrom \u212b vs \u00c5, Ohm \u2126 vs
 *  \u03a9, mark-order variants — so twin profiles/favourites/
 *  ids passed every gate as distinct records. Double plain
 *  spaces ("Ali  Raza") are the same twin in whitespace (the
 *  exotic spaces were already normalised to one plain space;
 *  runs of plain spaces were not collapsed). Identity fields
 *  are stored/compared ONLY in canonical form: NFC + single
 *  spaces. Compatibility folds (fullwidth, ligatures, circled)
 *  and Arabic/Farsi homoglyphs render distinctly / are real
 *  orthography and are NOT folded. */
// Hermes bet (device check owed, as for the \p classes): if a
// runtime lacked String.normalize, degrade to space-collapse
// only instead of crashing the identity boundaries.
const nfc = (s: string): string =>
  typeof s.normalize === "function" ? s.normalize("NFC") : s;
const canonicalIdentityText = (s: string): string =>
  nfc(s).replace(/ {2,}/g, " ");
const isCanonicalIdentityText = (s: string): boolean =>
  s === canonicalIdentityText(s);

/** Profile-name normalisation (loop18-2 m-a18): anything the
 *  save pipeline produces must pass validPatientProfile, or the
 *  profile vanishes at reload and blocks backup export. Strip
 *  invisible/control chars, trim, cap at 60 UTF-16 units WITHOUT
 *  splitting a surrogate pair, then trim again — the old
 *  trim-then-slice(0,60) could persist trailing padding (60th
 *  char a space) or a lone surrogate at the cut. */
export function normalizeProfileName(raw: string): string {
  // Loop24-2: canonicalise BEFORE the cap (NFD input saves as
  // its NFC twin, double spaces collapse — incl. the double
  // space a strip can create, "Ali\u200c\ufe0fRaza" ->
  // "Ali  Raza"), and again after the final strip below.
  const cleaned = canonicalIdentityText(stripControlOrBidi(raw)).trim();
  let out = "";
  for (const ch of cleaned) { // code points: pairs stay whole
    if (out.length + ch.length > 60) break;
    out += ch;
  }
  // The cap can strand a legit joiner at the cut edge (or cut
  // the emoji after it): an edge ZWNJ/ZWJ is an invisible-spoof
  // reject at the validator, so drop edge joiners with padding.
  // Loop20-2 m-b20 hunt: the cut can also truncate a keycap
  // (4 + VS16, U+20E3 cut) or a subdivision flag (tag chars,
  // cancel tag cut), leaving now-illegit contextual chars the
  // edge trim does not reach — a final strip drops whatever
  // the cut stranded, so the output always passes the
  // validator instead of the save silently refusing.
  const capped = out.trim().replace(/^[\u200c\u200d\s]+|[\u200c\u200d\s]+$/g, "");
  return canonicalIdentityText(stripControlOrBidi(capped)).trim()
    .replace(/^[\u200c\u200d\s]+|[\u200c\u200d\s]+$/g, "");
}

/** Shared patient-profile validator (loop17-2 m-a17): ONE gate at
 *  every boundary — profile store load/reload (WeightContext),
 *  backup import AND backup export (lib/backup). The copies had
 *  drifted: backup used the old control-only name regex and no
 *  id content check, WeightContext left the id unchecked and
 *  stored padded names as-is — a bidi/invisible-mark name then
 *  imported "ok", counted as restored, and silently vanished at
 *  reloadProfiles. Id and name reject padding (never stored
 *  padded; app-saved profiles are already trimmed) and the
 *  expanded invisible/bidi set; id bounded like backup's 80.
 *  Loop19-2 m-b19: the NAME gate is joiner-aware
 *  (hasControlOrBidi — legit Persian/Urdu ZWNJ names pass);
 *  the ID gate stays strict (identifiers are app constants, a
 *  ZWNJ-twin id is pure spoofing). */
export interface PatientProfileShape {
  id: string;
  name: string;
  weightKg: number;
  /** -1 = age was never confirmed when saved. */
  ageYears: number;
}
export function validPatientProfile(v: unknown): v is PatientProfileShape {
  if (!isRecord(v)) return false;
  return (
    typeof v.id === "string" && v.id.length > 0 && v.id.length <= 80 &&
    v.id === v.id.trim() && !hasIdSpoofChars(v.id) &&
    isCanonicalIdentityText(v.id) &&
    typeof v.name === "string" && v.name.length > 0 && v.name.length <= 60 &&
    v.name === v.name.trim() && !hasControlOrBidi(v.name) &&
    isCanonicalIdentityText(v.name) &&
    // Same gates as the profile store: own export with ageYears
    // -1 (age never confirmed) must re-import; 300 kg / 25 yr /
    // 0.4 kg must not be counted restored then filtered.
    isPlausibleWeightKg(v.weightKg as number) &&
    typeof v.ageYears === "number" && Number.isFinite(v.ageYears) &&
    (v.ageYears === -1 || (v.ageYears >= 0 && v.ageYears <= 18)) // -0.5 is neither unknown nor an age
  );
}

/** Load/import canonicaliser (loop24-2): a profile stored or
 *  backed up before the canonical gate (NFD name, double-space
 *  name) must fold to canonical form at the boundary instead
 *  of vanishing at reload / rejecting its own backup whole.
 *  Only NFC + space-collapse fold — padding, control/bidi and
 *  every other validator rule still reject exactly as before.
 *  Twin ids that differ only canonically fold to ONE id, so
 *  duplicate checks on canonicalised rosters catch them. */
export function canonicalPatientProfile(v: unknown): PatientProfileShape | null {
  if (!isRecord(v) || typeof v.id !== "string" || typeof v.name !== "string")
    return null;
  const candidate = {
    ...v,
    id: canonicalIdentityText(v.id),
    name: canonicalIdentityText(v.name),
  };
  return validPatientProfile(candidate) ? candidate : null;
}

/** Canonical deduped roster (loop26-2 m-a25): the ONE stored-
 *  roster shape every boundary agrees on — load/heal-persist
 *  (WeightContext), backup export and Undo/Redo restore
 *  (lib/backup). Loop25 deduped only in memory
 *  (mergeProfileRoster) while export read raw storage, so a
 *  pre-fix twin roster still blocked Export until a save/delete
 *  happened to persist the deduped roster. Entries canonicalise
 *  (NFD / double-space fold), duplicate ids dedup first-wins —
 *  exactly mergeProfileRoster's stored half: cap slice
 *  `slice(-max)` FIRST, then dedup, so a twin whose first copy
 *  fell outside the newest-`max` window survives via its
 *  in-window copy. Refusals are explicit, never silent loss:
 *  any entry that cannot canonicalise is "invalid" (callers
 *  refuse / preserve the raw bytes instead of dropping it).
 *  Loop27-2 m-c26: the two cap refusals are DISTINCT reasons
 *  with counts, because their remedies differ — deduped
 *  unique ids over `max` is "over-cap", while unique ids
 *  within `max` whose cap slice would still drop a unique
 *  id entirely (duplicates pushed it out of the window) is
 *  "window-drop"; one message for both misdescribed the
 *  second and its delete instruction silently discarded
 *  the invisible profiles. `visibleCount` is the deduped
 *  in-window roster the profile list shows. */
export type CanonicalProfileRoster =
  | { ok: true; profiles: PatientProfileShape[] }
  | { ok: false; reason: "not-list" | "invalid" }
  | { ok: false; reason: "over-cap" | "window-drop";
      uniqueCount: number; visibleCount: number };
export function canonicalProfileRoster(
  raw: unknown, max: number,
): CanonicalProfileRoster {
  if (!Array.isArray(raw)) return { ok: false, reason: "not-list" };
  const canonical: PatientProfileShape[] = [];
  for (const entry of raw) {
    const p = canonicalPatientProfile(entry);
    if (!p) return { ok: false, reason: "invalid" };
    canonical.push(p);
  }
  const dedupFirstWins = (list: PatientProfileShape[]) => {
    const seen = new Set<string>();
    return list.filter((x) =>
      seen.has(x.id) ? false : (seen.add(x.id), true));
  };
  const dedupedAll = dedupFirstWins(canonical);
  const roster = dedupFirstWins(canonical.slice(-max));
  if (dedupedAll.length > max)
    return { ok: false, reason: "over-cap",
      uniqueCount: dedupedAll.length, visibleCount: roster.length };
  // The cap slice must not silently drop a unique profile:
  // roster ids are a subset of dedupedAll ids, so a shorter
  // roster means unique ids fell outside the window whole.
  if (roster.length !== dedupedAll.length)
    return { ok: false, reason: "window-drop",
      uniqueCount: dedupedAll.length, visibleCount: roster.length };
  return { ok: true, profiles: roster };
}

/** Stored records the in-memory roster does NOT represent
 *  (loop27-2 m-b26/m-c26): entries that cannot canonicalise
 *  (kept verbatim — reload/export gate them truthfully) and
 *  one chosen copy of each canonical id absent from
 *  `representedIds` (unique profiles pushed outside the cap
 *  window, or filtered from the visible roster). The chosen
 *  copy is the roster/export copy — first occurrence inside
 *  the newest-`max` canonical window, else first overall —
 *  so preserving it never resurrects an outside-window twin
 *  copy over the one the user saw. Duplicate copies of a
 *  represented id are NOT returned: folding those is the
 *  dedup the user already sees. A whole-roster write that
 *  re-attaches these records (ahead of the visible roster,
 *  so the window keeps showing the same profiles) drops
 *  nothing but canonical duplicates; a write without them
 *  silently discards invalid / over-cap / invisible
 *  profiles the user never directed any action at. */
export function unrepresentedProfileRecords(
  rawArr: unknown[], representedIds: ReadonlySet<string>, max: number,
): unknown[] {
  const canonical = rawArr.map(canonicalPatientProfile);
  // Window over the canonical subsequence, exactly as
  // mergeProfileRoster slices storedProfiles' output.
  const canonicalIdx = canonical
    .map((p, i) => (p ? i : -1)).filter((i) => i >= 0);
  const windowStart = canonicalIdx.length > max
    ? canonicalIdx[canonicalIdx.length - max] : 0;
  const chosen = new Map<string, number>();
  canonical.forEach((p, i) => {
    if (!p || representedIds.has(p.id)) return;
    const prev = chosen.get(p.id);
    // First in-window copy wins; an outside-window first copy
    // stands only when no in-window copy exists.
    if (prev === undefined || (prev < windowStart && i >= windowStart))
      chosen.set(p.id, i);
  });
  const chosenIdx = new Set(chosen.values());
  const out: unknown[] = [];
  rawArr.forEach((entry, i) => {
    if (!canonical[i]) out.push(entry); // verbatim, never laundered
    else if (chosenIdx.has(i)) out.push(canonical[i]);
  });
  return out;
}

/** Calc-favourite id list canonicaliser (loop24-2): the ONE
 *  gate for cloud calcFavorites (validateSyncBackup), stored
 *  load/retry and sync replace (WeightContext had three
 *  drifted copies of the filter). Padded ids trim (m-d),
 *  NFD/double-space twins fold and dedup to one id. */
export function canonicalCalcFavoriteIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw
    .filter((x): x is string => typeof x === "string")
    .map((x) => canonicalIdentityText(x.trim()))
    .filter((x) => x.length > 0 && x.length <= 120 &&
      !hasIdSpoofChars(x)))];
}

/** Stored active-profile id canonicaliser (loop25-2 m-e24
 *  adjacent): the roster folds to canonical ids at load, so a
 *  pre-canonical stored active id (NFD / double-space / padded)
 *  must fold the same way or its label silently clears while
 *  the profile sits in the roster. Spoof/orphan/keycap ids
 *  fold to null (never match, caller clears storage); the
 *  caller still requires profileMatchesPatient before the
 *  label stands, so folding can never label a different
 *  child. */
export function canonicalActiveProfileId(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const id = canonicalIdentityText(raw.trim());
  return id.length > 0 && id.length <= 80 && !hasIdSpoofChars(id) ? id : null;
}

export function validSyncHistoryEntry(v: unknown): v is SyncHistoryEntry {
  if (!isRecord(v)) return false;
  return (
    typeof v.drugId === "string" && v.drugId.length > 0 && v.drugId.length <= 120 &&
    v.drugId === v.drugId.trim() && !hasIdSpoofChars(v.drugId) &&
    isCanonicalIdentityText(v.drugId) &&
    typeof v.drugName === "string" && v.drugName.length > 0 && v.drugName.length <= 200 &&
    v.drugName === v.drugName.trim() && !hasControlOrBidi(v.drugName) &&
    isCanonicalIdentityText(v.drugName) &&
    isPlausibleWeightKg(v.weightKg as number) &&
    typeof v.summary === "string" && v.summary.length <= 500 &&
    !hasControlOrBidi(v.summary) &&
    // Future-dated entries (year 5138 probed, m2) are corrupt;
    // allow only small clock skew.
    typeof v.at === "number" && Number.isFinite(v.at) && v.at > 0 &&
    v.at <= Date.now() + 5 * 60 * 1000
  );
}

/** Confirm-dialog label (loop10-2 M2): an age-only patient is
 *  labelled as such, never "no patient (cleared)". */
export function syncPatientLabel(wt: number, age: number | null): string {
  if (wt > 0) return `${wt} kg${age !== null ? `, age ${age} yr` : ", no age"}`;
  if (age !== null) return `age ${age} yr only (no weight)`;
  return "no patient (cleared)";
}

/** Local side of the dialog, incl. typed-unconfirmed entries. */
export function localPatientLabel(local: LocalPatientSnapshot): string {
  const base = syncPatientLabel(
    local.weightConfirmed ? local.weightKg : 0,
    local.ageConfirmed ? local.ageYears : null);
  const typed = (local.weightEntered && !local.weightConfirmed) ||
    (local.ageEntered && !local.ageConfirmed);
  return typed ? `${base} + a typed unconfirmed entry` : base;
}

/** Validate an untrusted cloud backup. Never throws; corrupt fields
 *  degrade to absent (leave local untouched), corrupt history
 *  entries are filtered out individually. */
export function validateSyncBackup(raw: unknown): ValidatedSyncBackup | null {
  if (!isRecord(raw)) return null;
  // Corrupt patient fields fail the WHOLE pull (loop10-2 M2):
  // weightKg 1000 + age 5 used to validate to an age-only patient
  // applied under a "no patient (cleared)" label. Tombstone is
  // exactly 0 / null / absent; anything else present must be
  // plausible or the backup is not trusted at all.
  if (raw.weightKg !== undefined && raw.weightKg !== null && raw.weightKg !== 0 &&
      !(typeof raw.weightKg === "number" && isPlausibleWeightKg(raw.weightKg))) return null;
  if (raw.age !== undefined && raw.age !== null &&
      !(typeof raw.age === "number" && isPlausibleAgeYears(raw.age))) return null;
  const wt = typeof raw.weightKg === "number" && isPlausibleWeightKg(raw.weightKg) ? raw.weightKg : 0;
  const age = typeof raw.age === "number" && isPlausibleAgeYears(raw.age) ? raw.age : null;
  const calcFavorites = Array.isArray(raw.calcFavorites)
    ? canonicalCalcFavoriteIds(raw.calcFavorites).slice(0, 500)
    : null;
  const history = Array.isArray(raw.history)
    ? raw.history.filter(validSyncHistoryEntry).slice(0, 30)
    : null;
  return {
    patient: { weightKg: wt, age },
    weightUnit: raw.weightUnit === "lbs" ? "lbs" : "kg",
    ageUnit: raw.ageUnit === "months" ? "months" : "years",
    calcFavorites,
    textSize: (TEXT_SIZES as readonly string[]).includes(raw.textSize as string)
      ? (raw.textSize as SyncTextSize) : null,
    startupScreen: (STARTUP_SCREENS as readonly string[]).includes(raw.startupScreen as string)
      ? (raw.startupScreen as SyncStartupScreen) : null,
    history,
  };
}

/**
 * History initial-load merge (loop11-2 M4/W2): addEntry is blocked
 * before load, so a version bump before load can only be an explicit
 * clear/replace — that explicit local state wins whole; merging the
 * stored entries back resurrects a cleared history (and a synced
 * replace) and the next push uploads the resurrection.
 */
export function mergeLoadedHistory<T>(
  localVersion: number, local: T[], stored: T[],
): T[] {
  return localVersion > 0 ? local : stored;
}

/**
 * Favorites initial-load merge (loop11-2 W2): toggles in the launch
 * window union with stored (a toggle can only ADD before load — the
 * stored set is unknown), but an explicit replace (sync) before load
 * wins whole; unioning stored back resurrects deleted favorites.
 */
export function mergeLoadedFavorites(
  local: string[], stored: string[], replacedBeforeLoad: boolean,
): string[] {
  if (replacedBeforeLoad) return local;
  return [...new Set([...stored, ...local])];
}

/** Deep-link lab prefill gate (loop9-2 M2): labs seed ONLY when the
 *  link carries a weight that exactly matches the confirmed patient.
 *  Mismatch or absent wt rejects the WHOLE prefill. */
export function deepLinkPrefillAllowed(
  linkWt: number, ctxWeight: number, ctxWeightConfirmed: boolean,
): boolean {
  return ctxWeightConfirmed && Number.isFinite(linkWt) && linkWt === ctxWeight;
}

/**
 * FavoritesContext initial-load merge (loop12-2 M3): a favorite
 * toggled in the launch window unions with the stored list by id
 * (stored order first, launch-window additions appended) — the
 * old prev-wins merge dropped every stored favorite and the next
 * persist clobbered them in storage too.
 */
export function mergeLoadedFavItems<T extends { id: string }>(
  local: T[], stored: T[],
): T[] {
  const storedIds = new Set(stored.map((x) => x.id));
  return [...stored, ...local.filter((x) => !storedIds.has(x.id))];
}

/**
 * FavoritesContext load-vs-remote race (loop13-2 M2): when the
 * Firestore snapshot lands BEFORE the AsyncStorage load, the
 * snapshot is authoritative — unioning the stored list back over
 * it resurrects favorites deleted on another device (and the
 * persist then writes the resurrection locally for re-upload).
 * The one exception is first-sign-in migration: anonymous device
 * favorites (stored owner null) meeting an EMPTY cloud list union
 * and upload, instead of being discarded. A non-empty cloud list
 * replaces anonymous device favorites, as before.
 */
export function favoritesLoadMergeMode(args: {
  remoteApplied: boolean;
  remoteWasEmpty: boolean;
  storedOwner: string | null;
  uid: string | null;
}): "union" | "keep-local" | "migrate" {
  if (!args.remoteApplied || !args.uid) return "union";
  if (args.storedOwner === null && args.remoteWasEmpty) return "migrate";
  return "keep-local";
}

/**
 * Favorites item shape validation (loop14-2 m5): stored/remote
 * items were merged as-is — a malformed entry (missing id/label/
 * type) persisted back and, on the migrate path, uploaded to doc
 * id "undefined". Every other store shape-validates at the
 * boundary; favorites now do too. Unknown fields (e.g. remote
 * updatedAt) are stripped; duplicate ids keep the first.
 */
export interface SanitizedFavItem {
  id: string;
  type: "drug" | "antidote" | "calculator" | "infusion" | "tool" | "formulary";
  label: string;
  color: string;
  category?: string;
  route?: string;
  notes?: string;
}
const FAV_TYPES = new Set(["drug", "antidote", "calculator", "infusion", "tool", "formulary"]);
export function sanitizeFavItems(raw: unknown): SanitizedFavItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: SanitizedFavItem[] = [];
  for (const x of raw) {
    if (!x || typeof x !== "object") continue;
    const it = x as Record<string, unknown>;
    // Control/bidi chars rejected like every other boundary
    // (loop15-2 m5): id/label spoofing never persists/uploads.
    // Space-padded id/label normalize by trim (loop16-2 m-d):
    // " c " must not become a distinct favorite from "c", and a
    // padded label must not display/persist with its padding.
    // Loop24-2: id/label/category/route canonicalise (NFC +
    // single spaces) so NFD/double-space twins fold to one
    // favourite/doc instead of two visually identical ones;
    // length bounds apply to the canonical form. Notes are
    // free text: NFC only, spacing preserved.
    if (typeof it.id !== "string" || it.id.trim() === "" ||
        hasIdSpoofChars(it.id)) continue;
    if (typeof it.type !== "string" || !FAV_TYPES.has(it.type)) continue;
    if (typeof it.label !== "string" || it.label.trim() === "" ||
        hasControlOrBidi(it.label)) continue;
    const id = canonicalIdentityText(it.id.trim());
    const label = canonicalIdentityText(it.label.trim());
    // Loop25-2 m-d24: gate the canonical stored form too, so
    // the persisted/doc id itself passes the strict id gate.
    if (hasIdSpoofChars(id)) continue;
    if (id.length > 200 || label.length > 200) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    const item: SanitizedFavItem = {
      id,
      type: it.type as SanitizedFavItem["type"],
      label,
      color: typeof it.color === "string" && it.color.trim().length <= 32 &&
        it.color.trim() !== "" && !CONTROL_OR_BIDI_RE.test(it.color)
        ? it.color.trim() : "#64748B",
    };
    if (typeof it.category === "string" && it.category.trim() !== "" &&
        !hasControlOrBidi(it.category)) {
      const category = canonicalIdentityText(it.category.trim());
      if (category.length <= 100) item.category = category;
    }
    if (typeof it.route === "string" && it.route.trim() !== "" &&
        !hasControlOrBidi(it.route)) {
      const route = canonicalIdentityText(it.route.trim());
      if (route.length <= 100) item.route = route;
    }
    if (typeof it.notes === "string" && it.notes.trim() !== "" &&
        !hasControlOrBidi(it.notes)) {
      const notes = nfc(it.notes.trim());
      if (notes.length <= 500) item.notes = notes;
    }
    out.push(item);
  }
  return out;
}

/**
 * Favorites snapshot apply decision (loop14-2 M1): migration of
 * anonymous device favorites into an empty cloud list must not
 * depend on load order. Empty snapshot + owner-null local items
 * = migrate (keep + upload), whether the snapshot lands before
 * or after the local load. Empty snapshot for the SAME owner is
 * authoritative (all deleted on another device) and applies.
 * After migration, an empty snapshot before any non-empty
 * confirmation keeps local (cached/server-empty racing the
 * uploads must not wipe what just migrated); once a non-empty
 * snapshot confirms the cloud copy, empty applies again so
 * deletions are never fought.
 */
export function favoritesSnapshotAction(args: {
  remoteCount: number;
  localCount: number;
  owner: string | null;
  uid: string;
  alreadyMigrated: boolean;
}): "migrate" | "keep" | "apply" {
  if (args.remoteCount === 0 && args.localCount > 0 && args.alreadyMigrated)
    return "keep";
  if (args.remoteCount === 0 && args.localCount > 0 &&
      args.owner === null) return "migrate";
  return "apply";
}

/**
 * Favorites syncNow delta (loop13-2 m2): a toggle made while
 * syncNow awaits getDocs must not be overwritten by the remote
 * list captured before it. The local delta since capture (added
 * ids, removed ids) is replayed over the remote list: additions
 * survive, removals stay removed (a plain union would resurrect
 * the removal).
 */
export function applyFavDelta<T extends { id: string }>(
  remote: T[], captured: T[], current: T[],
): T[] {
  const capturedById = new Map(captured.map((x) => [x.id, x]));
  const currentById = new Map(current.map((x) => [x.id, x]));
  const removed = new Set(captured.filter((x) => !currentById.has(x.id)).map((x) => x.id));
  const added = current.filter((x) => !capturedById.has(x.id));
  // Remove-and-re-add of the same id during the await (loop18-2
  // probe note): the id-keyed delta saw no add/remove and landed
  // the stale merged/remote label over the toggle's new one.
  // A current version that differs from the captured version is
  // the toggle's intent and wins; unchanged ids take the
  // remote/merged version (other-device renames still land).
  const kept = remote.filter((x) => !removed.has(x.id)).map((x) => {
    const before = capturedById.get(x.id);
    const now = currentById.get(x.id);
    return before && now && favItemChanged(before, now) ? now : x;
  });
  const keptIds = new Set(kept.map((x) => x.id));
  return [...kept, ...added.filter((x) => !keptIds.has(x.id))];
}

/**
 * Abort cleanup for a stale favourite upload (loop18-2 M-A18):
 * an upload issued from a captured list may land AFTER an
 * authoritative snapshot/sync apply and overwrite that apply's
 * version of an item in the cloud (metadata silently reverting
 * cloud-wide) or resurrect an item the apply deleted. Deleting
 * only the resurrected ids (loop17-2) cannot undo the metadata
 * overwrite, so the authoritative ITEMS are kept, not only ids.
 * For every uploaded id the current screen is the truth to
 * restore: present on screen (the authoritative version, or a
 * toggle re-add since the apply) -> re-write the screen version
 * after the stale upload has settled; absent from the screen
 * (deleted by the apply, or toggle-removed since) -> delete.
 */
export function favAbortCleanup<T extends { id: string }>(
  uploaded: T[], authoritative: T[], current: T[],
): { rewrite: T[]; deleteIds: string[] } {
  const currentById = new Map(current.map((x) => [x.id, x]));
  const authoritativeById = new Map(authoritative.map((x) => [x.id, x]));
  const rewrite: T[] = [];
  const deleteIds: string[] = [];
  const seen = new Set<string>();
  for (const item of uploaded) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    const onScreen = currentById.get(item.id);
    if (onScreen) {
      // No toggle since the apply: onScreen IS the authoritative
      // version. A remove-and-re-add since: onScreen is the
      // toggle's version and must not be reverted to either the
      // stale upload or the superseded authoritative copy.
      rewrite.push(onScreen);
    } else if (authoritativeById.has(item.id) || !currentById.has(item.id)) {
      deleteIds.push(item.id);
    }
  }
  return { rewrite, deleteIds };
}

export function favItemsEqual(a: object, b: object): boolean {
  return !favItemChanged(a, b);
}
const favItemChanged = (a: object, b: object): boolean => {
  // Undefined-valued optional fields are absent fields (loop19-2
  // probe note): a toggle item carrying notes:undefined always
  // looked "changed" vs the sanitised screen item and cost a
  // corrective write on every settle.
  const defined = (o: object) => Object.keys(o).filter(
    (k) => (o as Record<string, unknown>)[k] !== undefined);
  const ka = defined(a);
  const kb = defined(b);
  if (ka.length !== kb.length) return true;
  return ka.some((k) => (a as Record<string, unknown>)[k] !==
    (b as Record<string, unknown>)[k]);
};

/**
 * Claim/sync delta reconcile (loop18-2 M-B18): toggles made
 * while a migrate/keep claim (or syncNow) awaited its captured
 * uploads must be reconciled before "synced" is reported —
 * additions (incl. remove-and-re-add metadata changes) written,
 * removals re-deleted — or the settling claim overwrites the
 * toggle's own cloud-failure error while the toggle never
 * reached the cloud (local-only loss on the next snapshot, or
 * resurrection of a removal). Ids whose earlier toggle write
 * failed (failedIds) are reconciled too, so a later sync can
 * actually clear a stale failure instead of being blocked by it.
 */
export function favClaimDelta<T extends { id: string }>(
  captured: T[], current: T[], failedIds: Iterable<string> = [],
): { additions: T[]; removals: string[] } {
  const capturedById = new Map(captured.map((x) => [x.id, x]));
  const currentById = new Map(current.map((x) => [x.id, x]));
  const failed = new Set(failedIds);
  const additions = current.filter((x) => {
    const before = capturedById.get(x.id);
    return !before || failed.has(x.id) || favItemChanged(before, x);
  });
  const removalIds = new Set<string>();
  for (const x of captured) if (!currentById.has(x.id)) removalIds.add(x.id);
  for (const id of failed) if (!currentById.has(id)) removalIds.add(id);
  return { additions, removals: [...removalIds] };
}
