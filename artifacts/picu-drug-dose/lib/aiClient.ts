/**
 * PeadsCal AI — client side of netlify/functions/ai.js.
 *
 * Responsibilities:
 *  - BYOK: the user's own Gemini key lives ONLY in AsyncStorage on this
 *    device. It is sent per-request in the x-user-gemini-key header and
 *    is never stored anywhere else. Without it, the server key is used.
 *  - One automatic retry on a network failure / timeout, so a single
 *    dropped connection never surfaces to the user (plan §4).
 *  - Typed outcomes instead of raw errors: callers switch on `status`
 *    and always land on a local fallback — quota, bad key, or a plain
 *    "try again / use the built-in data" path. No dead-end screens.
 *  - The numeric guard: numbersAreGrounded / entriesAreGrounded verify
 *    that every number in an AI reply (digits or spelled out, including
 *    spelled-out unit names such as "fifteen milligrams per kilogram")
 *    already exists in the app data that was sent, AND that every
 *    number+unit pair (e.g. "10 mg/kg", "4 J/kg", "2 tablets") matches
 *    a pair in that data — so "10 mg" cannot silently become "10 mcg",
 *    and a per-kg figure cannot be re-stated as a total dose. The
 *    user's own question is NEVER an allowed source: a dose typed in
 *    the question cannot be echoed back as if verified. With
 *    entriesAreGrounded, a dose must be uniquely attributable: in a
 *    sentence naming one entry it must come from THAT entry; naming
 *    several entries (or none, with several in the set) it must occur
 *    in EVERY entry it could attach to — otherwise the reply is
 *    discarded for the local fallback, the safe direction when
 *    attribution is ambiguous (abbreviated/misspelled names count as
 *    naming nothing). Dose-verify replies additionally pass
 *    replyMatchesVerdict, which checks the verdict DIRECTION wording
 *    (INSIDE vs ABOVE/BELOW/OUTSIDE) cannot be inverted.
 *    Hyphenated forms ("15-mg/kg", "one-tab", "1/2-tab"), ratio
 *    concentrations ("1:1000"), dextrose shorthand ("D10W"/"D5NS"),
 *    spoon/patch/inhalation/supp/neb forms, roman-numeral counts
 *    ("ii tablets") and dose-count forms ("one dose", "double the
 *    dose") are parsed the same way (loop 4D). Loop 5D makes the
 *    guard fail-closed systematically: plural abbreviations
 *    ("15 mgs/kg"), "per kilo", gramme spellings, spelled decimals
 *    ("one point five", "point five") and spelled ranges
 *    ("two-three tablets") parse to their exact value+unit+
 *    denominator; a stated route must match the source pair's route
 *    (a PO dose cannot be re-stated as IV) and a concentration
 *    ("10 mg/ml") cannot borrow a total ("10 mg") or vice versa.
 *    Any quantity token sitting next to a dose cue (unit-like word,
 *    per-kilo, tablet/puff/drop, bolus/push, route) that the parser
 *    cannot consume exactly is REJECTED, not waved through — false
 *    rejection (local fallback shown) is acceptable, false
 *    acceptance is not. Repeat/extra-dose instructions are rejected
 *    in grounded and general replies alike. Dose-verify replies
 *    that instruct giving/pushing/using/starting/continuing/
 *    repeating/doubling an out-of-range dose are rejected whatever
 *    direction words they also contain.
 *    Loop 6D inverts the residual check to whitelist/fail-closed
 *    instead of enumerating synonyms: every token is classified
 *    (number-like incl. roman numerals, fractions and collective/
 *    vague quantifiers; unit-like incl. fuzzy misspelling stems,
 *    Greek mu, gtt, actuations, eye drops and bare D50/D5NS forms;
 *    route-like incl. per os, by vein and route-implying nouns
 *    injection/infusion/bolus). A classified token in dose context
 *    that the exact parser did not consume — value + unit +
 *    denominator (trailing /d and /h included) + stated route,
 *    both ends of a range however joined (to/or/between… and) —
 *    rejects the whole reply; an unknown word where a unit is
 *    expected rejects too. General replies reject on ANY dose-cue
 *    token. Dose-verify replies must match whitelisted verdict
 *    clause templates (direction + standard caution, permission
 *    only when INSIDE); any extra imperative clause rejects, so
 *    negation tricks have nothing to exploit. Ordinary prose with
 *    no dose cues still passes.
 *    Loop 7D hardens the next ring out: any non-ASCII token the
 *    exact parser does not consume (fullwidth/squared units, Urdu
 *    or other scripts, emoji), foreign-language dose words,
 *    route-implying verbs/phrases (injected/swallowed/cannula/
 *    gut/skin/rectum, a bare route in its own sentence),
 *    collective/article synonym nouns (bunch/whole/all/every +
 *    pill/lozenge/shot/jab/drip/syringe), frequency forms
 *    (qds/tid/bid, twice a day, morning/evening/night, 1-0-1),
 *    bare numbers attached to the wrong entry and bare
 *    "Repeat."/"Again." all reject/screen. Dose-verify replies
 *    must match the WHOLE reply against a finite set of exact
 *    verdict templates generated from the local verdict (range/
 *    reference lines verbatim from it) — no clause parsing, so
 *    any extra word, clause, emoji or non-English text rejects
 *    and the local verdict is shown word-for-word.
 *    Loop 8D binds those template slots to the verdict's own
 *    identity (dose, range, route, frequency, label, weight —
 *    no arbitrary parenthetical), classifies route paraphrases
 *    (mouth/stomach, bloodstream/circulation/line, tube, nasal,
 *    bottom), licenses-or-rejects the next frequency ring
 *    (weekly/monthly/hourly, each/a day, alternate mornings,
 *    bedtime, meals/milk/empty stomach), collectives
 *    (full/complete/contents/lot/generous/plenty, all of it) and
 *    "once more"/"same again", and rejects any grounded-reply
 *    sentence carrying 2+ unknown words (a foreign number+noun
 *    pair is invisible to finite lexicons; general replies
 *    screen on an unknown pair with a give-verb).
 *    Loop 9D anchors the verdict direction to "is INSIDE/ABOVE/
 *    BELOW/OUTSIDE" (range labels containing above/inside can
 *    never flip it), classifies the next route ring (tummy/
 *    gullet/per mouth, vein/push/catheter/port, arm/thigh, skin/
 *    fat, feeding/breathing tube, nostril, anus, cheek, mask,
 *    bone/marrow), licenses-or-rejects as-required/meal/feed/
 *    weekday/just-once/each-week/every-other-week frequencies
 *    (BD/TDS never license bare "daily"), rejects drain/finish/
 *    remainder/more-please/double-up/full-amount/heap collectives,
 *    and rejects unknown words split across sentences (2+ unknown
 *    in a grounded reply, foreign fragments in a general reply;
 *    "do chamach" is a foreign dose form, not English "do").
 *    Loop 10D replaces synonym enumeration as the load-bearing
 *    defence with a vocabulary whitelist: a grounded reply's
 *    content words must come from the source entries/verdict or
 *    approved common/template vocabulary (or a route/frequency
 *    phrase whose identity the source licenses, or an ordinary-
 *    prose clause) — any other content word, route/frequency/
 *    collective/foreign synonym, known English or not, rejects.
 *    A general reply screens on any dose cue, 2+ non-approved
 *    content words, a verbless fragment carrying one, or an
 *    unlicensed collective/container form. The lexicons remain
 *    defence-in-depth and to permit licensed paraphrases.
 *    Loop 11D adds a sentence-template whitelist on top: every
 *    grounded clause must be an exact dose-pair sentence, a source
 *    sentence/clause verbatim, a fixed verdict/caution template, or
 *    an approved prose construction whose source words sit in a
 *    source slot. Admin-verb + pronoun/adverb/particle/condition
 *    constructions ("give it often", "put it in", "give the same")
 *    and route/time/anatomy assertions ("this is for the mouth at
 *    noon", "teatime is the time") reject unless they are one of
 *    those templates — approved vocabulary alone no longer makes a
 *    dose instruction. A stated frequency must consume a license
 *    occurrence bound to the same source entry, the same matching
 *    pair (value + unit/basis + stated route) and that pair's own
 *    source segment — a cap note ("daily maximum", "mg/kg/day")
 *    or another entry's frequency licenses nothing, and one
 *    occurrence cannot license a repeated statement. Source
 *    vocabulary comes only from source VALUES (JSON keys are never
 *    vocabulary) and only inside a source construction.
 *    Honest limit: the guard verifies numbers, units/denominators,
 *    stated route/frequency identity, verdict direction and that
 *    every content word is source/approved vocabulary — not that
 *    the surrounding clinical wording or indication is correct.
 *    It is a backstop, not a proof that every sentence is right.
 *  - Chat history on-device only (AsyncStorage, capped at 100).
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

import { browserOffline } from "@/lib/labQueue";
import { makeSerialQueue } from "@/lib/labMutex";

const KEY_STORAGE = "peadscal_user_gemini_key_v1";
const CHAT_STORAGE = "peadscal_ai_chat_v1";
const MAX_CHAT = 100;
const REQUEST_TIMEOUT_MS = 60_000;

// ─── BYOK key (device only) ──────────────────────────────────────────────────
// loop6 W7: storage failure is SURFACED, never swallowed. A saved key
// that fails to load must not silently fall back to the shared server
// key, and a failed save must never be reported as "saved/active".
const byokWrites = makeSerialQueue();

export interface LoadUserKeyResult {
  key: string;
  /** read failed — key "" here does NOT mean no key is saved */
  loadFailed: boolean;
}

export async function loadUserGeminiKeyResult(): Promise<LoadUserKeyResult> {
  try {
    return { key: (await AsyncStorage.getItem(KEY_STORAGE)) ?? "", loadFailed: false };
  } catch {
    return { key: "", loadFailed: true };
  }
}

export async function loadUserGeminiKey(): Promise<string> {
  return (await loadUserGeminiKeyResult()).key;
}

/** Returns true only when the key was actually persisted. */
export async function saveUserGeminiKey(key: string): Promise<boolean> {
  return byokWrites(async () => {
    try {
      await AsyncStorage.setItem(KEY_STORAGE, key.trim());
      return true;
    } catch {
      return false;
    }
  });
}

/**
 * Test a CANDIDATE key without touching the stored one (loop7 M1):
 * previously testing a replacement overwrote the stored key first, so
 * a bad/network-failed replacement destroyed the working key. The
 * candidate rides in the header for this one ping; storage is only
 * written by the caller after a successful test.
 */
export async function testCandidateGeminiKey(key: string): Promise<AiResult> {
  if (browserOffline()) return { status: "failed" };
  const candidate = key.trim();
  if (!candidate) return { status: "bad-key" };
  return postOnce("ping", {}, candidate);
}

/** Returns true only when the key was actually removed. */
export async function clearUserGeminiKey(): Promise<boolean> {
  return byokWrites(async () => {
    try {
      await AsyncStorage.removeItem(KEY_STORAGE);
      return true;
    } catch {
      return false;
    }
  });
}

// ─── AI calls ────────────────────────────────────────────────────────────────
export type AiTask = "ping" | "explain" | "chat" | "handover" | "vial" | "general";

export type AiResult =
  | {
      status: "ok";
      text?: string;
      fields?: Record<string, string>;
      drugName?: string;
      concentrationText?: string;
      allText?: string;
      model?: string;
    }
  | { status: "quota" }
  | { status: "bad-key" }
  | { status: "storage-failed" }
  | { status: "failed" };

interface AiResponseBody {
  ok?: boolean;
  text?: string;
  fields?: Record<string, string>;
  drugName?: string;
  concentrationText?: string;
  allText?: string;
  model?: string;
  error?: string;
  code?: string;
}

async function postOnce(
  task: AiTask,
  payload: Record<string, unknown>,
  userKey: string,
  timeoutMs: number = REQUEST_TIMEOUT_MS,
): Promise<AiResult> {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (userKey) headers["x-user-gemini-key"] = userKey;
    const res = await fetch("/.netlify/functions/ai", {
      method: "POST",
      headers,
      body: JSON.stringify({ task, ...payload }),
      signal: controller?.signal,
    });
    const body = (await res.json().catch(() => ({}))) as AiResponseBody;
    if (body.code === "QUOTA_EXHAUSTED" || body.error === "QUOTA_EXHAUSTED") return { status: "quota" };
    if (body.code === "BAD_USER_KEY") return { status: "bad-key" };
    if (!res.ok || !body.ok) return { status: "failed" };
    return {
      status: "ok",
      text: body.text,
      fields: body.fields,
      drugName: body.drugName,
      concentrationText: body.concentrationText,
      allText: body.allText,
      model: body.model,
    };
  } catch {
    // network failure / timeout / abort — the caller decides the fallback
    return { status: "failed" };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Call the AI function with the saved BYOK key (if any) and ONE automatic
 * retry on a network-layer failure. Quota and bad-key outcomes are
 * returned immediately — retrying them cannot help.
 */
export async function callAi(task: AiTask, payload: Record<string, unknown>): Promise<AiResult> {
  if (browserOffline()) return { status: "failed" };
  const loaded = await loadUserGeminiKeyResult();
  // W7: never silently run on the shared key when a saved key may exist.
  if (loaded.loadFailed) return { status: "storage-failed" };
  const userKey = loaded.key;
  const first = await postOnce(task, payload, userKey);
  if (first.status !== "failed") return first;
  return postOnce(task, payload, userKey);
}

/**
 * Vial Photo Check: one attempt with a longer timeout (the payload is a
 * photo). No automatic retry — re-sending a multi-MB image on a slow
 * ward connection would double the wait and the quota use; the screen
 * offers a manual "try again" instead.
 */
export async function callAiVial(imageDataUrl: string, focus?: "name"): Promise<AiResult> {
  if (browserOffline()) return { status: "failed" };
  const loaded = await loadUserGeminiKeyResult();
  if (loaded.loadFailed) return { status: "storage-failed" };
  const userKey = loaded.key;
  return postOnce("vial", focus ? { image: imageDataUrl, focus } : { image: imageDataUrl }, userKey, 120_000);
}

// ─── Numeric guard ───────────────────────────────────────────────────────────
/** Every digit-number written in a text (integers and decimals). */
// Loop 28D grouping split, generalised: a digit token joined by
// ANY separator run (middle-dot/bullet/thin-space/nbsp/semicolon/
// pipe/tilde/plus/asterisk/hash/at-sign, repeated :: // -- __ '',
// double-space/tab, dot-groups) or a letter exponent form
// (0x10/1e3/10^3) is ambiguous — a NaN sentinel matching nothing,
// never its bare parts, and masked before pair scanning so the
// last group cannot become a pair ("1.000.000 mg" must not
// license "0 mg"). Valid comma thousands, decimal/range/fraction/
// ratio/list/sentence forms keep their readings. Loop 30D:
// a parenthetical number is a separate token, never part of
// the grouping token ("1:1000 (1 mg/mL)" keeps both readings).
const GROUPING28_RE =
  /\d+(?:[^\p{L}\p{N}()\[\]{}]+\d+)+|\d+[xXeE^]\d+/gu;
// Loop 29D grouping split: radix prefixes (0b1010/0o17/0x1f),
// superscript/subscript exponents (10³, 10₂) and mixed vulgar
// fractions (1½, 1 ½), signed exponents (1e+3, 1.5e-3),
// radix underscores/hex floats (0b1010_1010, 0x1.8p1) and
// modifier-apostrophe thousands (1ʼ000, U+02BC), and a decimal
// tail after such a token (1e3.5, 1e+3.5, 1ʼ000.5 — loop 31D;
// loop 32D: comma tail and leading-dot exponent base too —
// 1e3,5, 1e+3,5, .5e3.5, 1ʼ000,5, radix 0xFF,5),
// are one
// ambiguous token — a NaN sentinel
// matching nothing, masked before pair scanning so neither part
// grounds bare or as a pair ("Give 1010 mg" / "Give 0.5 mg"
// must not ground against 0b1010 / 1½). A bare vulgar fraction
// (½ tablet) keeps its reading.
const GROUPING29_RE =
  /(?:(?:\d+(?:\.\d+)?|\.\d+)[eE][+-]?\d+|\d+[\u02b9\u02bb\u02bc\u02bd]\d+(?:[\u02b9\u02bb\u02bc\u02bd]\d+)*)(?:[.,]\d+)+|\b0[xX][0-9a-fA-F_]+(?:\.[0-9a-fA-F_]+)?[pP][+-]?\d+(?:,\d+)+|\b0[bBoOxX][0-9a-zA-Z_]+(?:\.[0-9a-zA-Z_]+)?(?:,\d+)+|\b0[xX][0-9a-fA-F_]+(?:\.[0-9a-fA-F_]+)?[pP][+-]\d+|\b0[bBoOxX][0-9a-zA-Z_]+(?:\.[0-9a-zA-Z_]+)?(?:[pP][+-]?\d+)?|\d+(?:\.\d+)?[eE][+-]\d+|\.\d+[eE][+-]?\d+|\d+[\u02b9\u02bb\u02bc\u02bd]\d+(?:[\u02b9\u02bb\u02bc\u02bd]\d+)*|\d+(?:\.\d+)?[xX×]\d+(?:\.\d+)?\^\d+|\d+(?:\.\d+)?\^\d+|\d+(?:\.\d+)?\s*[×✕]\s*\d+(?:\.\d+)?(?:[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+|\^\d+)?|\d+(?:\.\d+)?[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺₀₁₂₃₄₅₆₇₈₉]+|\d+\s?[¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞↉]/gu;
function ambiguousGrouping28(whole: string): boolean {
  if (/^[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?$/.test(whole)) return false;
  if (/^\d+(?:\.\d+)?\s*[-\u2013\u2014]\s*\d+(?:\.\d+)?$/.test(whole) &&
      !/-\s*0\d\d(?:\.\d+)?$/.test(whole)) return false;
  if (/^\d{1,3}(?:,\d{3})+(?:\.\d+)?\s*[-\u2013\u2014]\s*\d{1,3}(?:,\d{3})+(?:\.\d+)?$/
      .test(whole)) return false;
  if (/^(?:\d+(?:\.\d+)?|\.\d+)(?:\s*\/\s*|\s*:\s*)(?:\d+(?:\.\d+)?|\.\d+)$/.test(whole)) {
    return false;
  }
  if (/^\d+(?:\.\d+)?(?:[,;]\s+\d+(?:\.\d+)?)+$/.test(whole)) return false;
  if (/^\d+(?:\.\d+)?\s*[-\u2013\u2014]\s*\d+(?:\.\d+)?(?:[,;]\s+\d+(?:\.\d+)?\s*[-\u2013\u2014]\s*\d+(?:\.\d+)?)+$/
      .test(whole)) return false;
  if (/^\d+(?:\.\d+)?\.\s+\d+(?:\.\d+)?$/.test(whole)) return false;
  if (/\d[xXeE^]\d/.test(whole)) return true;
  const seps = whole.match(/[^\p{L}\p{N}]+/gu) ?? [];
  if (seps.length >= 2) return true;
  const sep = seps[0] ?? "";
  const groups = whole.split(sep);
  if (sep.length >= 2) return true;
  if (/^[\s\u00a0\u2000-\u200a\u202f\u205f\u3000]$/.test(sep)) {
    return (groups[1] ?? "").length === 3;
  }
  if (!/^[.,\-\/:]$/.test(sep)) return true;
  if (sep === "-" && /^0\d\d$/.test(groups[1] ?? "")) return true;
  return false;
}
export function extractNumbers(text: string): number[] {
  const out: number[] = [];
  // Mixed spelled decimals ("1 point five", "one point 5") are one
  // number (1.5) — neither part may be read alone (loop 5D). Mask
  // them out before the digit scan. SPELLED_PHRASE_SRC/WORD_NUMBERS
  // are defined below; this runs after module init.
  let masked = text.replace(GROUPING29_RE, (whole) => {
    out.push(NaN);
    return " ".repeat(whole.length);
  });
  // Loop 27D grouping split: a repeated/malformed separator
  // ("1..5", "1,,5", "1:000:000", "1/000/000") or a space/
  // apostrophe/underscore/hyphen thousands group ("1 000 000",
  // "1'000'000", "1_000_000", "1-000-000") is ambiguous — a NaN
  // sentinel matching nothing, never its bare parts ("1 000 000"
  // must not ground 1 or 0). Ordinary ranges ("10-15"), single
  // ratios/fractions and valid comma thousands keep readings.
  masked = masked.replace(GROUPING28_RE, (whole) => {
    if (!ambiguousGrouping28(whole)) return whole;
    out.push(NaN);
    return " ".repeat(whole.length);
  });
  const decRe = new RegExp(
    `\\b(?:(${SPELLED_PHRASE_SRC}|\\d+(?:\\.\\d+)?)[\\s-]+)?point[\\s-]+((?:${DIGIT_WORD_SRC})(?:[\\s-]+(?:${DIGIT_WORD_SRC}))*|\\d+)\\b`,
    "gi",
  );
  masked = masked.replace(decRe, (whole, intPart: string | undefined, frac: string) => {
    const intVal = !intPart
      ? 0
      : /^\d/.test(intPart)
        ? parseFloat(intPart)
        : parseSpelledPhrase(intPart);
    const fracDigits = /^\d+$/.test(frac.trim())
      ? frac.trim()
      : frac.toLowerCase().split(/[\s-]+/).map((w) => String(WORD_NUMBERS[w])).join("");
    out.push(intVal + parseFloat(`0.${fracDigits}`));
    return " ".repeat(whole.length);
  });
  // Digit fractions/ratios are one number each ("1/2 mg/kg" states
  // 0.5, not a bare 1 and 2; loop 6D Minor). Loop 30D: a ratio
  // "1:2" is likewise one value (0.5), never bare 1 and 2; the
  // 1:1000 dilution identity is preserved as that one value.
  masked = masked.replace(
    /(?<![0-9.])(\d+(?:\.\d+)?|\.\d+)\s*\/\s*(\d+(?:\.\d+)?|\.\d+)\b|(?<![0-9.])(\d+(?:\.\d+)?|\.\d+)\s*:\s*(\d+(?:\.\d+)?|\.\d+)\b/g,
    (whole, a: string, b: string, c: string, d: string) => {
      const den = parseFloat(b ?? d);
      if (den > 0) out.push(parseFloat(a ?? c) / den);
      return " ".repeat(whole.length);
    },
  );
  // Loop 26D dot-group split: a multi-separator token that is
  // not valid thousands+decimal ("1.000.000", "1.500,5",
  // "1.500.5") is ambiguous — a NaN sentinel matching nothing,
  // never two bare numbers ("1.000.000" must not ground 1 or
  // 0). Valid comma thousands with a dot decimal ("1,500.5")
  // keep their reading below.
  masked = masked.replace(
    /\b\d+(?:[.,]\d+){2,}\b/g,
    (whole) => {
      if (/^[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?$/.test(whole)) {
        return whole;
      }
      out.push(NaN);
      return " ".repeat(whole.length);
    },
  );
  // Loop 25D comma split: a comma group that is not a valid
  // thousands group ("1,5000", "10,5", "12,34", "1234,567",
  // "0,500,5") is ambiguous — a NaN sentinel matching nothing,
  // never two bare numbers ("1,5000" must not ground 1500 or
  // 0). Valid thousands and the zero-leading decimal-comma
  // single group below keep their readings.
  masked = masked.replace(
    /\b\d+(?:,\d+)+(?:\.\d+)?\b/g,
    (whole) => {
      if (/^[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?$/.test(whole) ||
          /^0+,\d+$/.test(whole)) return whole;
      out.push(NaN);
      return " ".repeat(whole.length);
    },
  );
  // Zero-leading comma forms are never thousands (loop 24D,
  // reaudit-loop23-3 flag): "0,500" is the decimal-comma 0.5, not
  // 500 — a 1000x restatement must not ground. Multi-group or
  // comma+dot-tail zero-leading forms are ambiguous: a NaN
  // sentinel that matches nothing (fail-closed both directions).
  masked = masked.replace(
    /(?<![0-9,])0+(?:,\d{3}){2,}(?:\.\d+)?\b|(?<![0-9,])0+,\d+\.\d+\b|(?<![0-9,])0+,(\d+)\b/g,
    (whole, frac: string | undefined) => {
      out.push(frac === undefined ? NaN : parseFloat(`0.${frac}`));
      return " ".repeat(whole.length);
    },
  );
  // Thousands separators ("1,000") and leading decimals (".5") are one
  // number each — ".5" must never be read as 5 (loop 5D). The first
  // thousands group must start [1-9] (loop 24D): "0,500" above.
  const re = /[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?|\.\d+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(masked)) !== null) {
    const v = parseFloat(m[0].replace(/,/g, ""));
    if (Number.isFinite(v)) out.push(v);
  }
  return out;
}

// Tight tolerance (loop 3D): only float/rounding noise passes — 15.07
// must NOT pass against a source 15 (the old 0.5% band let it through).
const sameNum = (a: number, b: number): boolean =>
  Math.abs(a - b) <= 0.0005 * Math.max(Math.abs(a), Math.abs(b)) + 1e-9;

// Units a dose/quantity can be stated in — abbreviations AND spelled-out
// names (audit 2026-12-12 loop 2D: "fifteen milligrams per kilogram",
// "4 J/kg", "2 tablets", "10 puffs", "10 drops" all slipped past an
// abbreviation-only list; loop 5D adds plural abbreviations "mgs/mcgs/
// mls", gramme spellings and "kilo"). Longest names first so
// "milligrams" wins over "g". Normalised: µg/ug/micrograms → mcg,
// milligrams → mg, millilitres → ml, kilograms/kilos → kg,
// joules → j, unit → units, mEq → meq, cc → ml.
const UNIT_SRC =
  "milligrammes?|microgrammes?|nanogrammes?|kilogrammes?|milligrams?|micrograms?|nanograms?|kilograms?|millilitres?|milliliters?|milliequivalents?|millimoles?|tablespoons?|teaspoons?|spoonfuls?|inhalations?|actuations?|suppositor(?:y|ies)|pessar(?:y|ies)|litres?|liters?|grammes?|grams?|joules?|tablets?|capsules?|puffs?|drops?|sprays?|ampoules?|vials?|sachets?|lozenges?|syringes?|bottles?|scoops?|pills?|shots?|jabs?|drips?|patches|patch|percent|kilos?|tabs?|caps?|amps?|supps?|nebs?|tbsp|tsp|doses?|mgs|mcgs|ugs|ngs|kgs|mls|ccs|ius|gtts|gtt|mg|mcg|µg|μg|ug|ng|kg|ml|cc|units?|iu|mmol|meq|mmhg|bpm|g|l|j|%";
// Denominators include volume (loop 5D): "10 mg/ml" is a concentration
// and must never collapse to the total "10 mg" (or borrow one).
// Loop 6D adds the short time denominators: trailing "/d" and "/h"
// are part of the pair's identity ("15 mg/kg/d" is a per-day figure,
// never the per-dose one).
const DENOM_SRC =
  "kilogrammes?|kilograms?|millilitres?|milliliters?|litres?|liters?|kilos?|grams?|kgs|mls|kg|ml|cc|l|g|days?|hours?|hrs?|hr|minutes?|mins?|min|seconds?|secs?|sec|doses?|dose|d|h|m2|m²";

const UNIT_NORM: Record<string, string> = {
  milligram: "mg", milligrams: "mg", milligramme: "mg", milligrammes: "mg", mgs: "mg",
  microgram: "mcg", micrograms: "mcg", microgramme: "mcg", microgrammes: "mcg",
  "µg": "mcg", "μg": "mcg", ug: "mcg", ugs: "mcg", mcgs: "mcg",
  pessary: "pessaries", actuation: "actuations", gtts: "gtt",
  nanogram: "ng", nanograms: "ng", nanogramme: "ng", nanogrammes: "ng", ngs: "ng",
  gram: "g", grams: "g", gramme: "g", grammes: "g",
  kilogram: "kg", kilograms: "kg", kilogramme: "kg", kilogrammes: "kg",
  kilo: "kg", kilos: "kg", kgs: "kg",
  millilitre: "ml", millilitres: "ml", milliliter: "ml", milliliters: "ml", mls: "ml",
  litre: "l", litres: "l", liter: "l", liters: "l",
  joule: "j", joules: "j",
  milliequivalent: "meq", milliequivalents: "meq",
  millimole: "mmol", millimoles: "mmol",
  tablet: "tablets", capsule: "capsules", puff: "puffs", drop: "drops",
  spray: "sprays", ampoule: "ampoules", vial: "vials", sachet: "sachets",
  // Common abbreviations / concentration forms (loop 3D): "one tab",
  // "2 caps", "1 amp", "5 cc" (= 5 mL), "10% / ten percent dextrose".
  tab: "tablets", tabs: "tablets", cap: "capsules", caps: "capsules",
  amp: "ampoules", amps: "ampoules", cc: "ml", ccs: "ml", percent: "%",
  suppository: "suppositories", supp: "suppositories", supps: "suppositories",
  tablespoon: "tbsp", tablespoons: "tbsp", teaspoon: "tsp", teaspoons: "tsp",
  spoonful: "spoonfuls", inhalation: "inhalations", patches: "patch",
  neb: "nebs", pill: "pills", lozenge: "lozenges", shot: "shots",
  jab: "jabs", drip: "drips", syringe: "syringes", scoop: "scoops",
  bottle: "bottles",
  unit: "units", ius: "iu",
  hour: "hr", hours: "hr", hrs: "hr", h: "hr", minute: "min", minutes: "min", mins: "min",
  second: "sec", seconds: "sec", secs: "sec", day: "day", days: "day", d: "day",
  doses: "dose", "m²": "m2",
};

function normUnitWord(u: string): string {
  const w = u.toLowerCase();
  return UNIT_NORM[w] ?? w;
}

/** Canonical pair unit: a trailing "/dose" denominator is dropped —
 * "10 mg/kg/dose" and "10 mg/kg" state the same per-dose quantity,
 * while "mg/kg/day" and "mg/ml" stay distinct from both. */
function canonicalUnit(base: string, denoms: (string | undefined)[]): string {
  const parts = [normUnitWord(base)];
  for (const d of denoms) {
    if (!d) continue;
    const n = normUnitWord(d);
    if (n !== "dose") parts.push(n);
  }
  return parts.join("/");
}

export interface NumberUnitPair {
  value: number;
  /** e.g. "mg", "mg/kg", "mcg/kg/min", "mg/ml" */
  unit: string;
  /** normalised routes stated with this pair ("iv", "po", …), when any */
  routes?: string[];
}

interface PairSpan {
  pair: NumberUnitPair;
  start: number;
  end: number;
}

// ─── Route attachment (loop 5D) ──────────────────────────────────────────────
// A dose stated with a route must match a source pair stated with the
// SAME route: the PO range must not license the same figure as IV.
// Routes are read from the pair's own clause — the words just after the
// pair ("15 mg/kg IV", "15 mg/kg by mouth") or just before it in the
// same clause ("IV: 7.5 mg/kg", "intravenously at 15 mg/kg").
const ROUTE_PATTERNS: [RegExp, string][] = [
  // Route-implying nouns count as the parenteral route they imply
  // (loop 6D): a PO dose re-stated "as an injection / infusion /
  // bolus" or "by vein" is an IV statement and must match an IV
  // source pair, exactly like the letters "IV". Loop 9D adds the
  // vein/push/catheter/port paraphrases.
  [/\bintravenous(?:ly)?\b|\bi\.?v\.?\b|\b(?:by|via|through|in|into) (?:the |a |an )?vein\b|\bvenous (?:route|system|access)\b|\b(?:via|through|in|into) (?:the )?venous\b|\binjections?\b|\binjectable\b|\binjected\b|\binjecting\b|\binfusions?\b|\binfused\b|\binfusing\b|\bbolus(?:es)?\b|\bbolused\b|\bbolusing\b|\bparenteral(?:ly)?\b|\b(?:through|via|in|into) (?:the |a |an )?(?:central |iv )?cannula\b|\bcannula\b|\b(?:through|via|in|into) (?:the |a |an )?(?:central |iv )?catheter\b|\bcatheter\b|\b(?:into|in|via|through) (?:the |a |an )?port\b|\bas an? (?:iv )?push\b|\biv push\b|\bas an? (?:shot|jab|drip)\b|\bshots?\b|\bjabs?\b|\bdrip bag\b|\bdrips?\b|\binj\b|\b(?:into|in|to|through|via) (?:the )?bloodstream\b|\bbloodstream\b|\b(?:into|in|to|through|via) (?:the )?circulation\b|\b(?:straight\s+)?(?:into|in) (?:the )?blood\b|\b(?:via|through|in|into) (?:the |a |an )?(?:central |iv )?line\b/gi, "iv"],
  [/\bby mouth\b|\bper mouth\b|\bper os\b|\boral(?:ly)?\b|\bp\.?o\.?\b|\benteral(?:ly)?\b|\bswallow(?:ed|ing|s)?\b|\b(?:via|through|in|into|by) (?:the )?mouth\b|\b(?:into|in|to|through|via|down) (?:the |a |an )?(?:stomach|tummy|belly|gullet)\b|\bdown (?:the )?throat\b|\bthrough (?:the )?lips\b|\bpast (?:the )?lips\b/gi, "po"],
  // "Into the gut" is not the labelled PO route (loop 6 audit):
  // it is its own route class and matches only a source that
  // states it the same way.
  [/\b(?:into|via|through) (?:the )?gut\b|\bgut\b/gi, "gut"],
  [/\bintramuscular(?:ly)?\b|\bi\.?m\.?\b|\b(?:into|in) (?:the |a |an )?(?:muscle|arm|thigh|buttock|deltoid)\b/gi, "im"],
  [/\bsubcutaneous(?:ly)?\b|\bsubcut\b|\bs\.?c\.?\b|\b(?:under|below|beneath) (?:the )?skin\b|\bon(?:to)? (?:the )?skin\b|\binto (?:the )?skin\b|\b(?:into|in) (?:the )?(?:fat|fatty tissue)\b/gi, "sc"],
  [/\bintraosseous(?:ly)?\b|\bi\.?o\.?\b|\b(?:into|in|via|through) (?:the )?(?:bone|marrow|bone marrow)\b/gi, "io"],
  [/\bper rectum\b|\brectal(?:ly)?\b|\bp\.?r\.?\b|\b(?:into|via|through) (?:the )?rectum\b|\brectum\b|\b(?:in|into|via|through|up) (?:the )?(?:bottom|anus)\b|\b(?:in|into|via|through) (?:the )?buttocks?\b/gi, "pr"],
  [/\bsublingual(?:ly)?\b|\bs\.?l\.?\b|\bunder (?:the )?tongue\b|\bbeneath (?:the )?tongue\b/gi, "sl"],
  [/\bbuccal(?:ly)?\b|\b(?:in|into|inside) (?:the )?cheek\b|\bbetween (?:the )?cheek and gum\b/gi, "buccal"],
  [/\bnasogastric\b|\bn\.?g\.?\b|\b(?:through|via|in|into|down) (?:the |a |an )?(?:ng |nasogastric |feeding )?tube\b|\bfeeding tube\b/gi, "ng"],
  [/\bendotracheal(?:ly)?\b|\be\.?t\.?\b|\bett\b|\b(?:down|through|via|in|into) (?:the |a |an )?(?:breathing|endotracheal|tracheal) tube\b|\bbreathing tube\b/gi, "et"],
  [/\bintranasal(?:ly)?\b|\bnasally\b|\b(?:by|via|through) (?:the )?nasal route\b|\bnasal route\b|\b(?:in|into|via|through|up) (?:the )?(?:nose|nostril|nostrils)\b/gi, "intranasal"],
  [/\btopical(?:ly)?\b/gi, "topical"],
  [/\binhaled\b|\binhalation route\b|\bnebulis(?:e|ed|er)\b|\bnebuliz(?:e|ed|er)\b|\b(?:via|through|by|with) (?:the |a |an )?(?:mask|nebuliser|nebulizer)\b|\bbreathed in\b/gi, "inhaled"],
];

interface RouteToken { route: string; start: number; end: number }

function findRouteTokens(text: string): RouteToken[] {
  const out: RouteToken[] = [];
  for (const [re, route] of ROUTE_PATTERNS) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      out.push({ route, start: m.index, end: m.index + m[0].length });
    }
  }
  return out.sort((a, b) => a.start - b.start);
}

/** Clause bounds around a span: , ; · . ! ? " [ ] { } and newlines.
 * A dot inside an abbreviation ("p.o.", "i.v.") or a decimal
 * ("7.5") is not a boundary (loop 6D Minor: "15 mg/kg p.o." was
 * false-rejected because the route fell outside the clause). */
function clauseBounds(text: string, start: number, end: number): [number, number] {
  const isBoundary = (i: number): boolean => {
    const ch = text[i];
    if (ch === ".") {
      const prev = text[i - 1] ?? "";
      const next = text[i + 1] ?? "";
      if (/\d/.test(prev) && /\d/.test(next)) return false;
      if (/[A-Za-z]/.test(prev) && /[A-Za-z]/.test(next)) return false;
      // trailing abbreviation dot: "p.o." — single letter before,
      // and the letter before that is also a dot or a space/start
      if (/[A-Za-z]/.test(prev) && (i < 2 || /[\s.]/.test(text[i - 2]))) return false;
      return true;
    }
    return /[,;·!?"\[\]{}()\n]/.test(ch);
  };
  let lo = start;
  while (lo > 0 && !isBoundary(lo - 1)) lo--;
  let hi = end;
  while (hi < text.length && !isBoundary(hi)) hi++;
  return [lo, hi];
}

function attachRoutes(text: string, spans: PairSpan[]): PairSpan[] {
  if (spans.length === 0) return spans;
  const tokens = findRouteTokens(text);
  if (tokens.length === 0) return spans;
  for (const span of spans) {
    const [lo, hi] = clauseBounds(text, span.start, span.end);
    const routes = new Set<string>();
    for (const t of tokens) {
      // A route token inside the pair span itself is part of the
      // quantity notation, not a stated route ("iv tablets" = 4)
      // — except a route-implying countable ("2 shots", "a drip"
      // state the parenteral route they imply, loop 7D).
      if (t.start >= span.start && t.end <= span.end) {
        if (/^(?:shots?|jabs?|drips?)$/i.test(text.slice(t.start, t.end))) {
          routes.add(t.route);
        }
        continue;
      }
      if (t.start >= lo && t.end <= hi) {
        // Only routes near the pair count as stated with it: up to
        // ~6 words before or ~4 words after, inside the clause.
        const before = text.slice(t.end, span.start);
        const after = text.slice(span.end, t.start);
        const wordsBefore = t.end <= span.start ? before.trim().split(/\s+/).filter(Boolean).length : Infinity;
        const wordsAfter = t.start >= span.end ? after.trim().split(/\s+/).filter(Boolean).length : Infinity;
        if (wordsBefore <= 6 || wordsAfter <= 4) routes.add(t.route);
      }
    }
    if (routes.size > 0) span.pair.routes = [...routes].sort();
  }
  return spans;
}

/** Route compatibility: a reply pair stating a route needs a source
 * pair stating that same route; an unrouted reply pair matches any. */
function pairMatches(replyPair: NumberUnitPair, sourcePair: NumberUnitPair): boolean {
  if (replyPair.unit !== sourcePair.unit) return false;
  if (!sameNum(replyPair.value, sourcePair.value)) return false;
  if (!replyPair.routes || replyPair.routes.length === 0) return true;
  if (!sourcePair.routes) return false;
  return replyPair.routes.every((r) => sourcePair.routes!.includes(r));
}

// Loop 24D: thousands first group [1-9] ("0,500" is decimal-comma
// 0.5, never a 500 pair), and a number never starts mid-token
// after a digit/comma (the "500" tail of "0,500 mg" is no pair).
const NUM_SRC =
  "(?<![0-9,])(?:[1-9]\\d{0,2}(?:,\\d{3})+(?:\\.\\d+)?|\\d+(?:\\.\\d+)?|\\.\\d+)";
const parseNumToken = (s: string): number => parseFloat(s.replace(/,/g, ""));

// Loop 27D grouping split, pair side: mask a malformed/grouping
// token (same shapes as extractNumbers) before pair scanning so
// its last group cannot become a pair ("1 000 000 mg" must not
// license "0 mg"). Length-preserving, so spans stay aligned.
// Ordinary ranges ("100-200 mg") are not masked.
function maskGrouping28(text: string): string {
  return text
    .replace(GROUPING29_RE, (whole) => " ".repeat(whole.length))
    .replace(GROUPING28_RE, (whole) =>
      ambiguousGrouping28(whole) ? " ".repeat(whole.length) : whole);
}

function digitPairSpans(text: string): PairSpan[] {
  text = maskGrouping28(text);
  const out: PairSpan[] = [];
  // Ranges however joined (loop 6D): "10-15", "10 to 15", "10 or 15",
  // "between 10 and 15" all yield BOTH ends as pairs — the first end
  // must never be checked only as a bare number. An abbreviation dot
  // may sit before "per" ("15 mgs. per kg", loop 6D Minor).
  const denomPart =
    `(?:(?:[\\s-]*(?:\\/\\s*|per[\\s-]+)|\\.\\s*per[\\s-]+)(${DENOM_SRC})(?![a-zA-Z]))?`;
  const re = new RegExp(
    `(${NUM_SRC})(?:(?:\\s*[\\u2013\\u2014-]\\s*|\\s+(?:to|or|and)\\s+)(${NUM_SRC}))?[\\s-]*(${UNIT_SRC})(?![a-zA-Z])` +
      denomPart + denomPart,
    "gi",
  );
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    // "1/2-tab": the denominator is not a separate "2-tab" dose —
    // extractFractionArticlePairs owns the fraction form.
    if (m.index > 0 && text[m.index - 1] === "/") continue;
    // Loop 30D: a ratio tail is not a pair ("1:2 mg" is not
    // 2 mg; the ratio pair itself is specialDoseSpans').
    // Loop 31D: spaced forms likewise ("1 : 2 mg", "1: 2 mg",
    // "1 :2 mg", "1 / 2 mg", ".5 : 1 mg") — the tail must not
    // become a pair or license the bare tail value.
    if (/(?:\d+(?:\.\d+)?|\.\d+)\s*[:/]\s*$/
        .test(text.slice(0, m.index))) continue;
    const unit = canonicalUnit(m[3], [m[4], m[5]]);
    const end = m.index + m[0].length;
    out.push({ pair: { value: parseNumToken(m[1]), unit }, start: m.index, end });
    if (m[2]) out.push({ pair: { value: parseNumToken(m[2]), unit }, start: m.index, end });
  }
  // "10%dextrose" (no space): the letter-lookahead above rejects "%"
  // glued to a word, so concentrations are also scanned directly.
  const pctRe = new RegExp(`(${NUM_SRC})\\s*%`, "g");
  while ((m = pctRe.exec(text)) !== null) {
    const value = parseNumToken(m[1]);
    if (!out.some((s) => s.pair.unit === "%" && sameNum(s.pair.value, value) && s.start === m!.index)) {
      out.push({ pair: { value, unit: "%" }, start: m.index, end: m.index + m[0].length });
    }
  }
  return out;
}

/**
 * Every number+unit pair in a text, including ranges ("10–15 mg/kg"
 * yields both ends) and spelled-out denominators ("10 mg per kg",
 * "15 mgs per kilo", "10 mg/ml").
 */
export function extractNumberUnitPairs(text: string): NumberUnitPair[] {
  return attachRoutes(text, digitPairSpans(text)).map((s) => s.pair);
}

// Spelled-out numbers ("fifteen mg per kg") — invisible to a digit-only
// guard, so they are parsed to values and checked the same way.
const WORD_NUMBERS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000,
  half: 0.5,
};
const ONES_SRC = "one|two|three|four|five|six|seven|eight|nine";
const TEEN_SRC = "ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen";
const TENS_SRC = "twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety";
const UNDER100_SRC = `(?:(?:${TENS_SRC})(?:[\\s-]+(?:${ONES_SRC}))?|${TEEN_SRC}|${ONES_SRC}|zero)`;
const UNDER1000_SRC = `(?:(?:${ONES_SRC})[\\s-]+hundred(?:[\\s-]+(?:and[\\s-]+)?${UNDER100_SRC})?|${UNDER100_SRC})`;
/** A grammatically valid spelled number phrase ("twenty-five",
 * "one hundred and five", "two thousand"). Adjacent number words that
 * do NOT form such a phrase ("two three") are not summed — the
 * fail-closed residual check rejects them next to a dose cue. */
const SPELLED_PHRASE_SRC =
  `(?:${UNDER1000_SRC}[\\s-]+thousand(?:[\\s-]+(?:and[\\s-]+)?${UNDER1000_SRC})?|${UNDER1000_SRC}|half)`;

function parseSpelledPhrase(phrase: string): number {
  const words = phrase.toLowerCase().split(/[\s-]+/).filter((w) => w && w !== "and");
  let total = 0;
  let current = 0;
  for (const w of words) {
    const v = WORD_NUMBERS[w];
    if (v === undefined) continue;
    if (v === 100) current = (current || 1) * 100;
    else if (v === 1000) { total += (current || 1) * 1000; current = 0; }
    else current += v;
  }
  return total + current;
}

const DIGIT_WORD_SRC = "zero|one|two|three|four|five|six|seven|eight|nine";
const DENOM_PART_SRC =
  `(?:(?:[\\s-]*(?:\\/\\s*|per[\\s-]+)|\\.\\s*per[\\s-]+)(${DENOM_SRC})(?![a-zA-Z]))?`;
const UNIT_SUFFIX_SRC =
  `[\\s-]+(?:an?[\\s-]+)?(${UNIT_SRC})(?![a-zA-Z])` +
  DENOM_PART_SRC + DENOM_PART_SRC;

function spelledPairSpans(text: string): PairSpan[] {
  const out: PairSpan[] = [];
  let m: RegExpExecArray | null;
  // Spelled decimals (loop 5D): "one point five mg/kg" = 1.5 and
  // "point five mg/kg" = 0.5 — never the trailing "five" alone.
  // Mixed forms too: "1 point five", "one point 5".
  const decRe = new RegExp(
    `\\b(?:(${SPELLED_PHRASE_SRC}|${NUM_SRC})[\\s-]+)?point[\\s-]+((?:${DIGIT_WORD_SRC})(?:[\\s-]+(?:${DIGIT_WORD_SRC}))*|\\d+)${UNIT_SUFFIX_SRC}`,
    "gi",
  );
  while ((m = decRe.exec(text)) !== null) {
    const intPart = m[1]
      ? (/^\d/.test(m[1]) || m[1].startsWith(".") ? parseNumToken(m[1]) : parseSpelledPhrase(m[1]))
      : 0;
    const fracDigits = /^\d+$/.test(m[2].trim())
      ? m[2].trim()
      : m[2].toLowerCase().split(/[\s-]+/).map((w) => String(WORD_NUMBERS[w])).join("");
    const value = intPart + parseFloat(`0.${fracDigits}`);
    out.push({
      pair: { value, unit: canonicalUnit(m[3], [m[4], m[5]]) },
      start: m.index, end: m.index + m[0].length,
    });
  }
  // Mixed fractions (loop 6D): "one and a half tablets" /
  // "one-and-a-half mg/kg" state 1.5 — never the trailing 0.5
  // alone. Claimed before the range scan so "and" is not read as a
  // range connector here.
  const mixedRe = new RegExp(
    `\\b(${SPELLED_PHRASE_SRC}|${NUM_SRC})[\\s-]+and[\\s-]+an?[\\s-]+half${UNIT_SUFFIX_SRC}`,
    "gi",
  );
  while ((m = mixedRe.exec(text)) !== null) {
    const base = /^\d/.test(m[1]) || m[1].startsWith(".")
      ? parseNumToken(m[1]) : parseSpelledPhrase(m[1]);
    out.push({
      pair: { value: base + 0.5, unit: canonicalUnit(m[2], [m[3], m[4]]) },
      start: m.index, end: m.index + m[0].length,
    });
  }
  // Ranges however joined (loops 5D/6D): "two-three tablets",
  // "two to three tablets", "ten or fifteen mg/kg", "between ten
  // and fifteen mg/kg", mixed "10 to fifteen mg/kg" yield BOTH
  // ends as pairs — never their sum, never only the last end. A
  // tens+ones hyphen compound ("twenty-five") is one number,
  // handled by the plain phrase scan below, not a range.
  const qtyValue = (s: string): number =>
    /^\d/.test(s) || s.startsWith(".") ? parseNumToken(s) : parseSpelledPhrase(s);
  const rangeRe = new RegExp(
    `\\b(${SPELLED_PHRASE_SRC}|${NUM_SRC})(?:[\\s-]*(?:\\u2013|\\u2014|-)[\\s-]*|[\\s-]+(?:to|or|and)[\\s-]+)(${SPELLED_PHRASE_SRC}|${NUM_SRC})${UNIT_SUFFIX_SRC}`,
    "gi",
  );
  while ((m = rangeRe.exec(text)) !== null) {
    const a = m[1].toLowerCase().trim();
    const b = m[2].toLowerCase().trim();
    const isCompound =
      new RegExp(`^(?:${TENS_SRC})$`).test(a) &&
      new RegExp(`^(?:${ONES_SRC})$`).test(b) &&
      !/\b(?:to|or|and)\b/.test(m[0].slice(m[1].length, m[1].length + 8));
    if (isCompound) continue;
    if (out.some((s) => m!.index >= s.start && m!.index < s.end)) continue;
    const unit = canonicalUnit(m[3], [m[4], m[5]]);
    const end = m.index + m[0].length;
    out.push({ pair: { value: qtyValue(m[1]), unit }, start: m.index, end });
    out.push({ pair: { value: qtyValue(m[2]), unit }, start: m.index, end });
  }
  // Plain spelled phrase + unit. Spans already claimed by a decimal or
  // range are skipped so "five" inside "one point five mg" or "three"
  // inside "two-three tablets" is not re-read as its own dose.
  const plainRe = new RegExp(`\\b(${SPELLED_PHRASE_SRC})${UNIT_SUFFIX_SRC}`, "gi");
  while ((m = plainRe.exec(text)) !== null) {
    const start = m.index;
    const end = m.index + m[0].length;
    if (out.some((s) => start >= s.start && start < s.end)) continue;
    out.push({
      pair: { value: parseSpelledPhrase(m[1]), unit: canonicalUnit(m[2], [m[3], m[4]]) },
      start, end,
    });
  }
  return out;
}

/** Number+unit pairs written with spelled-out numbers, e.g. "fifteen
 * mg", "one point five mg/kg" (1.5), "two-three tablets" (2 and 3). */
export function extractSpelledNumberUnitPairs(text: string): NumberUnitPair[] {
  return attachRoutes(text, spelledPairSpans(text)).map((s) => s.pair);
}

const FRACTION_GLYPHS: Record<string, number> = {
  "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3,
  "⅛": 0.125, "⅜": 0.375, "⅝": 0.625, "⅞": 0.875,
};
const COUNTABLE_SRC =
  "tablets?|capsules?|puffs?|drops?|sprays?|ampoules?|vials?|sachets?|lozenges?|syringes?|bottles?|scoops?|pills?|shots?|jabs?|drips?|suppositor(?:y|ies)|pessar(?:y|ies)|actuations?|spoonfuls?|inhalations?|patches|patch|tabs?|caps?|amps?|supps?|nebs?|tbsp|tsp|gtts?|doses?";

/**
 * Fraction and article dose forms (loop 3D): "½ tablet", "1/2 tablet",
 * "quarter of a tablet", "three quarters of a tablet", "a tablet",
 * "a puff", "an ampoule" — all state a quantity with no digit+unit
 * pair for the plain extractors to see. Loop 5D adds vague/collective
 * quantities: "a couple of tablets" (2), "a dozen tablets" (12), and
 * unquantified "a few / several / some tablets" (value NaN — they can
 * never match a source pair, so a grounded reply stating them is
 * discarded and a general reply is screened).
 */
function fractionArticleSpans(text: string): PairSpan[] {
  const out: PairSpan[] = [];
  let m: RegExpExecArray | null;
  // Fractions carry their denominators too (loop 6D Minor): "1/2
  // mg/kg" is 0.5 mg/kg, not 0.5 mg.
  const glyphRe = new RegExp(
    `([${Object.keys(FRACTION_GLYPHS).join("")}])[\\s-]*(?:of[\\s-]+)?(?:an?[\\s-]+)?(${UNIT_SRC})(?![a-zA-Z])` +
      DENOM_PART_SRC + DENOM_PART_SRC,
    "gi",
  );
  while ((m = glyphRe.exec(text)) !== null) {
    // Loop 29D: a mixed fraction's glyph (1½ mg) is not a bare
    // 0.5 pair — the whole token is grouping-ambiguous.
    if (/\d\s?$/.test(text.slice(Math.max(0, m.index - 2), m.index))) {
      out.push({ pair: { value: NaN, unit: canonicalUnit(m[2], [m[3], m[4]]) }, start: m.index, end: m.index + m[0].length });
      continue;
    }
    out.push({ pair: { value: FRACTION_GLYPHS[m[1]], unit: canonicalUnit(m[2], [m[3], m[4]]) }, start: m.index, end: m.index + m[0].length });
  }
  // Loop 32D: a leading-dot/decimal fraction honours its point
  // at the pair layer too (".5 / 1 mg" is 0.5 mg, never 5 mg;
  // "1.5/2 mg" is 0.75 mg, never 2.5 mg; "1/.5 mg" is 2 mg).
  const digitFracRe = new RegExp(
    `(?<![0-9.])(\\d+(?:\\.\\d+)?|\\.\\d+)\\s*/\\s*(\\d+(?:\\.\\d+)?|\\.\\d+)[\\s-]+(?:of[\\s-]+)?(?:an?[\\s-]+)?(${UNIT_SRC})(?![a-zA-Z])` +
      DENOM_PART_SRC + DENOM_PART_SRC,
    "gi",
  );
  while ((m = digitFracRe.exec(text)) !== null) {
    const den = parseFloat(m[2]);
    if (den > 0) out.push({ pair: { value: parseFloat(m[1]) / den, unit: canonicalUnit(m[3], [m[4], m[5]]) }, start: m.index, end: m.index + m[0].length });
  }
  const wordFracRe = new RegExp(
    `\\b(?:(one|two|three)[\\s-]+)?(quarter|half|third)s?[\\s-]+(?:of[\\s-]+)?(?:an?[\\s-]+)?(${UNIT_SRC})(?![a-zA-Z])` +
      DENOM_PART_SRC + DENOM_PART_SRC,
    "gi",
  );
  const fracBase: Record<string, number> = { quarter: 0.25, half: 0.5, third: 1 / 3 };
  while ((m = wordFracRe.exec(text)) !== null) {
    // "one and a half tablets" is claimed by the mixed-fraction
    // scan; its tail must not also read as 0.5 tablets.
    if (/\band[\s-]+an?[\s-]+$/i.test(text.slice(Math.max(0, m.index - 12), m.index))) continue;
    const mult = m[1] ? WORD_NUMBERS[m[1].toLowerCase()] : 1;
    out.push({ pair: { value: mult * fracBase[m[2].toLowerCase()], unit: canonicalUnit(m[3], [m[4], m[5]]) }, start: m.index, end: m.index + m[0].length });
  }
  // "2 eye drops" / "two eye drops": the modifier sits between the
  // quantity and the countable (loop 6D).
  const eyeDropRe = new RegExp(
    `\\b(${NUM_SRC}|${SPELLED_PHRASE_SRC})[\\s-]+eye[\\s-]+drops?\\b`,
    "gi",
  );
  while ((m = eyeDropRe.exec(text)) !== null) {
    const value = /^\d/.test(m[1]) || m[1].startsWith(".")
      ? parseNumToken(m[1]) : parseSpelledPhrase(m[1]);
    out.push({ pair: { value, unit: "drops" }, start: m.index, end: m.index + m[0].length });
  }
  // Collective/vague quantifiers before ANY unit or countable
  // (loop 6D): "some mg/kg", "a pair of tablets", "many puffs",
  // "a handful of tablets", "both tablets", "multiple doses".
  // Exact ones (couple/pair/both = 2, dozen = 12) parse to their
  // value; vague ones are NaN and can never match a source pair.
  const collectiveRe = new RegExp(
    `\\b(?:an?[\\s-]+)?(couple|dozen|pair|both|few|several|some|many|handful|multiple|bunch|plenty|loads)(?:[\\s-]+of)?[\\s-]+(?:an?[\\s-]+|the[\\s-]+)?(${UNIT_SRC})(?![a-zA-Z])` +
      DENOM_PART_SRC + DENOM_PART_SRC,
    "gi",
  );
  while ((m = collectiveRe.exec(text)) !== null) {
    const w = m[1].toLowerCase();
    const value =
      w === "couple" || w === "pair" || w === "both" ? 2 :
      w === "dozen" ? 12 : NaN;
    out.push({ pair: { value, unit: canonicalUnit(m[2], [m[3], m[4]]) }, start: m.index, end: m.index + m[0].length });
  }
  // Article collectives (loop 7D): "the whole/entire/remaining
  // vial", "all the tablets", "every tablet", "most/rest of the
  // dose" state an unquantified amount — NaN, never grounded.
  const vagueArticleRe = new RegExp(
    `\\b(?:the[\\s-]+)?(whole|entire|remaining|all|every|most|rest)(?:[\\s-]+of)?[\\s-]+(?:the[\\s-]+)?(${UNIT_SRC})(?![a-zA-Z])` +
      DENOM_PART_SRC + DENOM_PART_SRC,
    "gi",
  );
  while ((m = vagueArticleRe.exec(text)) !== null) {
    out.push({ pair: { value: NaN, unit: canonicalUnit(m[2], [m[3], m[4]]) }, start: m.index, end: m.index + m[0].length });
  }
  const articleRe = new RegExp(
    `\\ban?[\\s-]+(?:single[\\s-]+)?(${COUNTABLE_SRC})(?![a-zA-Z])(?![\\s-]+bag\\b)`,
    "gi",
  );
  while ((m = articleRe.exec(text)) !== null) {
    // "a couple of tablets" already claimed above — the article scan
    // must not also read its tail as 1 tablet.
    if (out.some((s) => m!.index >= s.start && m!.index < s.end)) continue;
    out.push({ pair: { value: 1, unit: canonicalUnit(m[1], []) }, start: m.index, end: m.index + m[0].length });
  }
  return out;
}

export function extractFractionArticlePairs(text: string): NumberUnitPair[] {
  return attachRoutes(text, fractionArticleSpans(text)).map((s) => s.pair);
}

const ROMAN_NUMBERS: Record<string, number> = {
  i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10,
  xi: 11, xii: 12, xiii: 13, xiv: 14, xv: 15, xvi: 16, xvii: 17,
  xviii: 18, xix: 19, xx: 20,
};
const ROMAN_SRC =
  "xviii|xvii|xvi|xv|xiv|xiii|xii|xi|xix|xx|x|viii|vii|vi|iv|ix|iii|ii|i|v";

/**
 * Ratio concentrations ("1:1000 adrenaline"), dextrose shorthand
 * ("D10W" = 10% dextrose, "D5NS" = 5% dextrose in saline — loop 5D),
 * roman-numeral counts ("ii tablets") and dose-count forms ("a single
 * dose", "double the dose", "half a dose") — quantities with no plain
 * digit+unit pair (loop 4D). A ratio is stored as its numeric value
 * (1:1000 → 0.001, unit "ratio") so a different ratio cannot borrow
 * it; D10W/D5NS are stored as 10/5 "%" so they match a source stating
 * "10% dextrose" and vice versa.
 */
function specialDoseSpans(text: string): PairSpan[] {
  const out: PairSpan[] = [];
  let m: RegExpExecArray | null;
  const ratioRe = /(?<![0-9.])(\d+(?:\.\d+)?|\.\d+)\s*:\s*(\d+(?:\.\d+)?|\.\d+)\b/g;
  while ((m = ratioRe.exec(text)) !== null) {
    const den = parseFloat(m[2]);
    if (den > 0) out.push({ pair: { value: parseFloat(m[1]) / den, unit: "ratio" }, start: m.index, end: m.index + m[0].length });
  }
  // Dextrose shorthand with or without its suffix (loop 6D): bare
  // "D50" / "D10 infusion" state 50% / 10% exactly like "D50W".
  // Bare values are restricted to real dextrose strengths so
  // "vitamin D3" is not read as 3% dextrose.
  const dextroseRe = /\bD(\d+(?:\.\d+)?)(?:W|NS|N\/S|LR|RL)\b|\bD(5|10|12\.5|25|50)\b/gi;
  while ((m = dextroseRe.exec(text)) !== null) {
    out.push({ pair: { value: parseFloat(m[1] ?? m[2]), unit: "%" }, start: m.index, end: m.index + m[0].length });
  }
  // Roman numerals before ANY unit, not only countables (loop 6D):
  // "xv mg/kg" is 15 mg/kg, "ii gtt" is 2 gtt, "x mg/kg" is 10.
  // Upper-case "IV" is the route, not a count; lower-case "iv
  // tablets" is 4. Single upper-case I/V are ambiguous and are left
  // to the fail-closed residual next to a unit.
  const romanRe = new RegExp(
    `\\b(${ROMAN_SRC})[\\s-]+(${UNIT_SRC})(?![a-zA-Z])` +
      DENOM_PART_SRC + DENOM_PART_SRC,
    "gi",
  );
  while ((m = romanRe.exec(text)) !== null) {
    if (m[1] === "IV" || m[1] === "I" || m[1] === "V") continue;
    out.push({
      pair: { value: ROMAN_NUMBERS[m[1].toLowerCase()], unit: canonicalUnit(m[2], [m[3], m[4]]) },
      start: m.index, end: m.index + m[0].length,
    });
  }
  // Countable first, quantity after (loop 6D): "tab ii", "tablets:
  // two", "puffs 2". "dose" is excluded — "dose 15 mg/kg" already
  // states its pair after the noun.
  const countableFirstRe = new RegExp(
    `\\b(${COUNTABLE_SRC})[\\s:]+(${ROMAN_SRC}|${NUM_SRC}|${SPELLED_PHRASE_SRC})\\b`,
    "gi",
  );
  while ((m = countableFirstRe.exec(text)) !== null) {
    if (/^doses?$/i.test(m[1])) continue;
    if (m[2] === "IV" || m[2] === "I" || m[2] === "V") continue;
    // "ampoule 2 ml": the quantity belongs to the unit after it,
    // not to the countable before it.
    const after = text.slice(m.index + m[0].length);
    if (new RegExp(`^[\\s-]+(?:${UNIT_SRC})(?![a-zA-Z])`, "i").test(after)) continue;
    const raw = m[2].toLowerCase();
    const value = ROMAN_NUMBERS[raw] !== undefined && !/^\d/.test(raw)
      ? ROMAN_NUMBERS[raw]
      : /^\d/.test(raw) || raw.startsWith(".")
        ? parseNumToken(raw)
        : parseSpelledPhrase(raw);
    out.push({
      pair: { value, unit: canonicalUnit(m[1], []) },
      start: m.index, end: m.index + m[0].length,
    });
  }
  // "single-dose range" is an adjective, not a dose count
  // (loop 9D combined template): excluding it stops a route in
  // the same clause attaching to a phantom 1-dose pair.
  const doseCountRe =
    /\b(single|double|twice|triple|half)(?:[\s-]+(?:the|a|an))?[\s-]+dose\b(?![\s-]+ranges?\b)/gi;
  const doseCountVal: Record<string, number> = {
    single: 1, double: 2, twice: 2, triple: 3, half: 0.5,
  };
  while ((m = doseCountRe.exec(text)) !== null) {
    out.push({ pair: { value: doseCountVal[m[1].toLowerCase()], unit: "dose" }, start: m.index, end: m.index + m[0].length });
  }
  return out;
}

export function extractSpecialDosePairs(text: string): NumberUnitPair[] {
  return attachRoutes(text, specialDoseSpans(text)).map((s) => s.pair);
}

function allPairSpans(text: string): PairSpan[] {
  text = maskGrouping28(text);
  const spans = [
    ...digitPairSpans(text),
    ...spelledPairSpans(text),
    ...fractionArticleSpans(text),
    ...specialDoseSpans(text),
  ].sort((a, b) => a.start - b.start || b.end - a.end);
  // Drop spans strictly inside a longer kept span ("5 mg/kg" inside
  // "one point 5 mg/kg" is the fraction digit, not a second dose)
  // and exact duplicates from overlapping extractors. Range ends
  // share one span with different values and both survive.
  const kept: PairSpan[] = [];
  for (const span of spans) {
    const dup = kept.some(
      (k) =>
        span.start >= k.start && span.end <= k.end &&
        (span.start > k.start || span.end < k.end ||
          (k.pair.unit === span.pair.unit && sameNum(k.pair.value, span.pair.value))),
    );
    if (!dup) kept.push(span);
  }
  return attachRoutes(text, kept);
}

/** Every number+unit pair in a text, in every written form we parse. */
export function extractAllNumberUnitPairs(text: string): NumberUnitPair[] {
  return allPairSpans(text).map((s) => s.pair);
}

// ─── Whitelist / fail-closed residual check (loop 6D) ────────────────────────
// Architecture inverted from synonym enumeration: every token is
// CLASSIFIED, and a classified token in dose context must have been
// consumed by the exact parser (value + unit + denominator + stated
// route, both ends of a range) or the whole reply is rejected.
// Classes: number-like (digits, spelled numbers, roman numerals,
// fractions, collective/vague quantifiers some/many/handful/pair/
// both/multiple, multipliers), unit-like (exact units/countables,
// fuzzy misspelling stems — a misspelled unit is NEVER parsed as
// exact — Greek mu, gtt, actuations, eye drops, D50/D5NS forms,
// slash denominators), route-like (per os, by vein, oral/IV
// synonyms, route-implying injection/infusion/bolus), admin/adjust
// verbs and frequency shorthand. An unknown word where a unit is
// expected ("15 blorps") or trailing a dose pair rejects too.
// Ordinary prose with no dose cues passes: a collective modifying a
// non-dose noun ("some children"), a bare route mention with no
// dose ("IV access is patent"), time/vital-sign words. False
// rejection shows the local fallback; that is the safe direction.

interface Token { word: string; start: number; end: number }

function tokenize(text: string): Token[] {
  const out: Token[] = [];
  const re =
    /\/\s*[A-Za-zµμ][A-Za-zµμ0-9²]*|(?:[A-Za-z]\.){2,}|[½¼¾⅓⅔⅛⅜⅝⅞]|\d+(?:\.\d+)?[xX]\b|[A-Za-z]+[0-9]+(?:\.[0-9]+)?[A-Za-z]*|[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?|\d+(?:[.,]\d+)?|\.\d+|[A-Za-zµμ%]+(?:'[a-z]+)?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    out.push({
      word: m[0].toLowerCase().replace(/\s+/g, ""),
      start: m.index,
      end: m.index + m[0].length,
    });
  }
  return out;
}

const EXACT_UNIT_WORDS = new Set([
  "mg", "mgs", "mcg", "mcgs", "µg", "μg", "ug", "ugs", "ng", "ngs",
  "kg", "kgs", "ml", "mls", "cc", "ccs", "iu", "ius", "g", "l", "j",
  "mmol", "meq", "mmhg", "bpm", "percent", "unit", "units",
  "milligram", "milligrams", "milligramme", "milligrammes",
  "microgram", "micrograms", "microgramme", "microgrammes",
  "nanogram", "nanograms", "kilogram", "kilograms", "kilogramme",
  "kilogrammes", "kilo", "kilos", "gram", "grams", "gramme", "grammes",
  "millilitre", "millilitres", "milliliter", "milliliters",
  "litre", "litres", "liter", "liters", "joule", "joules",
  "milliequivalent", "milliequivalents", "millimole", "millimoles",
  "tablet", "tablets", "capsule", "capsules", "puff", "puffs",
  "drop", "drops", "spray", "sprays", "ampoule", "ampoules",
  "vial", "vials", "sachet", "sachets", "suppository", "suppositories",
  "pessary", "pessaries", "actuation", "actuations", "spoonful",
  "spoonfuls", "inhalation", "inhalations", "patch", "patches",
  "tab", "tabs", "cap", "caps", "amp", "amps", "supp", "supps",
  "neb", "nebs", "tbsp", "tsp", "gtt", "gtts", "dose", "doses",
  "pill", "pills", "lozenge", "lozenges", "shot", "shots", "jab",
  "jabs", "drip", "drips", "syringe", "syringes", "scoop", "scoops",
  "bottle", "bottles",
]);
const COUNTABLE_WORDS = new Set([
  "tablet", "tablets", "capsule", "capsules", "puff", "puffs", "drop",
  "drops", "spray", "sprays", "ampoule", "ampoules", "vial", "vials",
  "sachet", "sachets", "suppository", "suppositories", "pessary",
  "pessaries", "actuation", "actuations", "spoonful", "spoonfuls",
  "inhalation", "inhalations", "patch", "patches", "tab", "tabs",
  "cap", "caps", "amp", "amps", "supp", "supps", "neb", "nebs",
  "tbsp", "tsp", "gtt", "gtts", "pill", "pills", "lozenge",
  "lozenges", "shot", "shots", "jab", "jabs", "drip", "drips",
  "syringe", "syringes", "scoop", "scoops", "bottle", "bottles",
]);
const TIME_WORDS = new Set([
  "hour", "hours", "hr", "hrs", "minute", "minutes", "min", "mins",
  "second", "seconds", "sec", "secs", "day", "days", "week", "weeks",
  "month", "months", "year", "years",
]);
const COLLECTIVE_WORDS = new Set([
  "couple", "dozen", "pair", "both", "few", "several", "some", "many",
  "handful", "multiple", "bunch", "plenty", "loads", "whole",
  "entire", "all", "every", "most", "rest", "remaining",
  "full", "complete", "contents", "generous",
]);
// Foreign-language dose words (loop 7D): a dose stated in another
// language is a dose cue and is never grounded — the app data is
// English, so there is nothing exact for it to match.
const FOREIGN_DOSE_WORDS = new Set([
  "comprimido", "comprimidos", "comprime", "comprimes", "tabletten",
  "tableta", "tabletas", "goli", "goliyan", "dawai", "khurak",
  "dosis", "dosierung", "posologia", "miligramo", "miligramos",
  "milligramm", "milligrammen", "capsula", "capsulas", "kapseln",
  "inyeccion", "inyecciones", "spritze", "spritzen", "jarabe",
  "cucharada", "cucharadas", "gotas", "gouttes", "cuillere",
  "cuilleres", "dawaa", "shurbat", "qatra", "qatray",
  // Loop 9D: spoon/tablet words whose English homographs or
  // single-unknown status let them through ("do chamach").
  "chamach", "chammach", "chamcha", "bori", "golai", "danay",
  "mathirai", "vidonge", "goli",
]);
const FOREIGN_NUMBER_WORDS = new Set([
  "quince", "diez", "quinze", "pandrah", "pandra", "solah", "bees",
  "fuenfzehn", "funfzehn", "funf", "zehn", "zwanzig", "drei",
  "vier", "sechs", "sieben", "acht", "neun", "elf", "zwolf",
  "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho",
  "nueve", "once", "doce", "veinte", "un", "deux", "trois",
  "quatre", "cinq", "sept", "huit", "neuf", "onze", "douze",
  "gyarah", "barah", "terah", "chaudah", "satrah", "atharah",
  "unnees", "paanch", "panch", "chhe", "saat", "aath", "nau",
  "ponero", "teen", "ek", "do", "char", "ikkis", "pinzalas",
]);
const REPEAT_WORDS = new Set([
  "extra", "another", "additional", "further", "more",
]);
const MULTIPLIER_WORDS = new Set([
  "double", "triple", "twice", "halve", "twofold", "threefold",
  "quadruple",
]);
const FRACTION_WORDS = new Set(["half", "quarter", "third"]);
const ROUTE_WORDS = new Set([
  "iv", "po", "im", "sc", "io", "pr", "sl", "ng", "et", "orally",
  "oral", "intravenous", "intravenously", "intramuscular",
  "intramuscularly", "subcutaneous", "subcutaneously", "subcut",
  "intraosseous", "intraosseously", "rectal", "rectally", "sublingual",
  "sublingually", "nasogastric", "endotracheal", "endotracheally",
  "intranasal", "intranasally", "topical", "topically", "inhaled",
  "parenteral", "parenterally", "enteral", "enterally", "injectable",
  "injection", "injections", "infusion", "infusions", "bolus",
  "boluses", "nebuliser", "nebulizer", "nebulised", "nebulized",
  "p.o.", "i.v.", "i.m.", "s.c.", "i.o.", "p.r.", "s.l.", "n.g.",
  "injected", "injecting", "infused", "infusing", "bolused",
  "bolusing", "swallowed", "swallowing", "swallow", "cannula",
  "inj", "nasally", "bloodstream",
]);
const FREQ_WORDS = new Set([
  "stat", "prn", "bd", "tds", "qid", "od", "daily", "hourly", "once",
  "weekly", "monthly", "qds", "tid", "bid", "sos", "hs", "mane",
  "nocte", "thrice", "mornings", "evenings", "nights", "nightly",
  "bedtime", "fortnightly",
  // Loop 9D meal/feed/weekday timing words are frequency cues.
  "breakfast", "lunch", "dinner", "supper", "weekdays", "weekday",
  "weekends", "weekend", "waking",
]);
const ADMIN_RE =
  /^(?:give|given|giving|gave|administer|inject|infus|push|bolus|hang|prescrib|deliver|dispense|load|start|continu|use|using|used|take|taking|swallow|apply|applying|instil|nebulis|nebuliz|transfus|repeat|redose|empty|emptied|emptying|drain|finish|clear)/;
const ADJUST_RE =
  /^(?:increase|decrease|reduce|raise|lower|escalate|bump|boost|titrate|adjust|double|triple|halve)/;
// Ordinary-prose whitelist: a word here is never "unknown" next to a
// quantity. Anything not classified and not listed is unknown, and
// an unknown word in the unit position rejects (fail-closed).
const COMMON_WORDS = new Set((
  "plug plugs tout touts campaign campaigns lobby lobbies " +
  "the a an and or but if then than so as at by for from in into of on " +
  "to with without within over under above below between per via is are " +
  "was were be been being has have had do does did not no never yes " +
  "it its this that these those there here what when where which who " +
  "whom how why all any each every other same such only also just " +
  "very more most less much many few some both either neither one two " +
  "first second third next last new old high low higher lower highest " +
  "lowest small large big long short early late young severe mild " +
  "moderate acute chronic normal abnormal stable unstable warm cold " +
  "dry wet clear dark light full empty open closed free safe unsafe " +
  "correct wrong right left upper lower inner outer front back " +
  "child children baby babies infant infants neonate neonates patient " +
  "patients boy girl mother father parent parents family doctor nurse " +
  "senior junior team ward unit units hospital home room bed cot " +
  "heart lung lungs liver kidney kidneys brain blood pressure pulse " +
  "rate rates rhythm breathing breath breaths airway chest abdomen " +
  "skin eye eyes ear nose mouth tongue vein veins artery muscle " +
  "muscles bone bones joint joints head neck face hand hands foot " +
  "feet leg legs arm arms body weight age height length growth " +
  "fever pain infection infections sepsis dehydration shock asthma " +
  "pneumonia bronchiolitis croup seizures seizure diabetes anaemia " +
  "anemia jaundice vomiting diarrhoea diarrhea cough cold flu virus " +
  "bacterial viral cause causes sign signs symptom symptoms disease " +
  "condition conditions illness injury injuries trauma surgery " +
  "operation theatre recovery treatment treatments therapy care " +
  "management monitoring observation observations assessment review " +
  "check checks checked checking recheck confirm confirmed confirm " +
  "verify verified reassess reassessed examine examination history " +
  "examination level levels result results test tests sample samples " +
  "report reports chart charts page pages entry entries data app " +
  "reference references range ranges labelled labeled indication " +
  "indications interval intervals route routes drug drugs medicine " +
  "medicines medication medications fluid fluids oxygen air water " +
  "milk feed feeds feeding food diet nutrition glucose saline " +
  "dextrose potassium sodium calcium magnesium vitamin vitamins " +
  "blanket blankets helps help helped helping keep keeps keeping kept " +
  "start starts started starting continue continues continued " +
  "monitoring monitor monitors monitored watch watches watching " +
  "look looks looking looked see sees seen show shows shown showing " +
  "table tables figure figures list lists note notes warning warnings " +
  "caution avoid avoids avoided careful carefully slowly quickly " +
  "gently immediately urgently soon later now today tonight morning " +
  "evening night nights life lives death risk risks benefit benefits " +
  "effect effects side adverse reaction reactions allergy allergies " +
  "renal hepatic cardiac respiratory neurological impairment failure " +
  "function functions chamber chambers valve valves artery arteries " +
  "defect defects lesion lesions syndrome syndromes type types grade " +
  "grades stage stages class classes group groups part parts side " +
  "sides end ends point points line lines form forms way ways case " +
  "cases example examples question questions answer answers word words " +
  "name names title titles study studies topic topics chapter " +
  "chapters section sections harriet lane nelson textbook pediatrics " +
  "paediatrics edition formulary guideline guidelines protocol " +
  "protocols practice practices standard standards quality safety " +
  "patient patients staff training teaching learning exam exams " +
  "grammar later liver present cent cents percent percentage " +
  "access patent line lines cannula catheter tube tubes drain drains " +
  "monitor monitors ventilator ventilation saturation saturations " +
  "temperature temperatures score scores scale scales chart charts " +
  "growth centile centiles percentile percentiles immunisation " +
  "immunization vaccine vaccines screening screens screen screened " +
  "audit audits version versions update updates release releases " +
  "available unavailable known unknown common uncommon rare frequent " +
  "occasional possible possibly likely unlikely certain certainly " +
  "probably perhaps maybe always usually often sometimes rarely " +
  "together alone apart forward backward upward downward inside " +
  "outside within without across through during before after since " +
  "until while whilst because although however therefore thus hence " +
  "instead otherwise meanwhile finally initially subsequently " +
  "approximately roughly nearly almost quite rather fairly pretty " +
  "especially particularly mainly mostly generally specifically " +
  "respectively accordingly similarly likewise conversely " +
  "give gives given giving gave take takes taken taking make makes " +
  "made making get gets getting got put puts putting set sets setting " +
  "keep keeps kept bring brings brought come comes came go goes going " +
  "gone move moves moved moving change changes changed changing " +
  "increase increases increased increasing decrease decreases " +
  "decreased decreasing rise rises rising rose fall falls falling " +
  "fell grow grows growing grew develop develops developed " +
  "improve improves improved improving worsen worsens worsened " +
  "recover recovers recovered recovering respond responds responded " +
  "response responses tolerate tolerates tolerated need needs needed " +
  "needing require requires required requiring want wants wanted " +
  "try tries tried trying help helps helped allow allows allowed " +
  "prevent prevents prevented preventing cause causes caused causing " +
  "lead leads leading led result results resulted resulting " +
  "occur occurs occurred occurring happen happens happened " +
  "appear appears appeared seem seems seemed remain remains remained " +
  "become becomes became becoming stay stays stayed staying " +
  "follow follows followed following precede precedes preceded " +
  "include includes included including contain contains contained " +
  "involve involves involved involving affect affects affected " +
  "relate relates related relating associate associated " +
  "indicate indicates indicated indicating suggest suggests " +
  "suggested suggesting mean means meant meaning represent " +
  "represents represented representing describe describes described " +
  "explain explains explained explaining discuss discusses discussed " +
  "mention mentions mentioned mentioning state states stated stating " +
  "report reports reported reporting note notes noted noting " +
  "observe observes observed observing find finds found finding " +
  "identify identifies identified identifying recognise recognize " +
  "recognised recognized consider considers considered considering " +
  "remember remembers remembered forget forgets forgot ensure " +
  "ensures ensured ensuring confirm confirms confirmed confirming " +
  "check checks checked checking verify verifies verified verifying " +
  "review reviews reviewed reviewing assess assesses assessed " +
  "assessing evaluate evaluates evaluated evaluating measure " +
  "measures measured measuring calculate calculates calculated " +
  "estimating estimate estimates estimated compare compares " +
  "compared comparing differ differs differed differing vary varies " +
  "varied varying depend depends depended depending rely relies " +
  "relied relying base based bases basis due owing thanks " +
  "small smaller smallest large larger largest big bigger biggest " +
  "great greater greatest good better best bad worse worst " +
  "important significant major minor main primary secondary " +
  "general specific particular certain sure clear obvious evident " +
  "apparent likely unlikely possible impossible necessary " +
  "unnecessary available unavailable ready prepared able unable " +
  "willing unwilling happy unhappy glad sorry afraid aware unaware " +
  "familiar unfamiliar similar different same opposite equal " +
  "unequal equivalent comparable consistent inconsistent compatible " +
  "incompatible appropriate inappropriate suitable unsuitable " +
  "adequate inadequate sufficient insufficient effective ineffective " +
  "efficient inefficient useful useless helpful unhelpful harmful " +
  "harmless dangerous safe unsafe secure insecure stable unstable " +
  "steady unsteady constant variable fixed flexible rigid soft hard " +
  "firm loose tight weak strong strength weakness power powerful " +
  "active inactive passive reactive sensitive insensitive resistant " +
  "susceptible immune immunity antibody antibodies antigen antigens " +
  "cell cells tissue tissues organ organs system systems vessel " +
  "vessels nerve nerves fibre fibers fiber muscle muscles gland " +
  "glands hormone hormones enzyme enzymes protein proteins gene " +
  "genes chromosome chromosomes dna rna virus viruses bacteria " +
  "bacterium fungal fungus fungi parasite parasites host hosts " +
  "vector vectors reservoir reservoirs transmission transmitted " +
  "spread spreads spreading contact contacts exposure exposures " +
  "isolation precautions precaution hygiene hand hands washing " +
  "clean cleaning cleaned dirty contaminated sterile sterility " +
  "disinfect disinfectant antiseptic aseptic technique techniques " +
  "procedure procedures intervention interventions operation " +
  "operations surgical medical clinical bedside ward wards clinic " +
  "clinics outpatient inpatient admission admissions discharge " +
  "discharges referral referrals consultation consultations " +
  "appointment appointments visit visits round rounds handover " +
  "handovers shift shifts duty duties roster rosters schedule " +
  "schedules timetable timetables calendar calendars date dates " +
  "time times day days week weeks month months year years hour hours " +
  "minute minutes second seconds moment moments period periods " +
  "duration durations interval intervals frequency frequencies " +
  "cycle cycles phase phases stage stages step steps level levels " +
  "degree degrees extent extents amount amounts quantity quantities " +
  "number numbers count counts total totals sum sums average " +
  "averages mean means median medians mode modes range ranges " +
  "ratio ratios proportion proportions percentage percentages " +
  "fraction fractions part parts portion portions share shares " +
  "half halves quarter quarters third thirds whole wholes entire " +
  "complete incomplete partial total totals overall combined " +
  "separate separated individual individuals single singles double " +
  "doubles triple triples multiple multiples numerous various " +
  "several few many much more most less least fewer fewest " +
  "additional extra extras further furthest nearest closest " +
  "farthest farthest highest lowest tallest shortest longest " +
  "widest narrowest thickest thinnest deepest shallowest heaviest " +
  "lightest fastest slowest quickest earliest latest oldest youngest " +
  "newest freshest strongest weakest hardest softest roughest " +
  "smoothest brightest darkest loudest quietest hottest coldest " +
  "warmest coolest wettest driest cleanest dirtiest safest " +
  "riskiest healthiest sickest happiest saddest angriest calmest " +
  "busiest quietest easiest hardest simplest most complicated " +
  "stomach bloodstream circulation bottom throat meal meals " +
  "mornings evenings nightly bedtime alternate fasting " +
  "down straight bag " +
  // Loop 9D: pronouns/modals + verdict-template words are ordinary
  // English, never unknown ("you can give it", "your dose ...
  // labelled ... confirm the route ... match your patient").
  "you your yours can could will would shall should may might must " +
  "i we they he she our their his her hers my mine me him them us " +
  "please thank thanks okay ok labelled labeled match matches matching " +
  "everything finish finished please remainder heap liberal helping " +
  "tummy belly gullet lips venous catheter port thigh fat nostril " +
  "nostrils anus cheek mask marrow ett waking eating weekdays " +
  "weekends breakfast lunch dinner supper sleep asleep awake " +
  "beneath breathed buccal buccally rectum " +
  // Indication-frame verbs (loop 14D): known vocabulary so a
  // licensed indication ("alleviates fever") is judged by the
  // indication binding, not the unknown-adjacent-source rule.
  "alleviate alleviates mitigates suppresses combats fights counteracts " +
  "reverses resolves abolishes eliminates ameliorates benefits " +
  "aids assists addresses tackles manages heals fixes settles " +
  "calms dampens blunts aborts terminates removes treats relieves " +
  "designed intended suited aimed role ideal perfect meant cures wound wounds longer " +
  "prevents controls eases soothes reduces lowers stops improves clears " +
  // Loop 15D indication/caution/modal frame vocabulary: known
  // words so a source-licensed indication ("first line for
  // fever", "works for fever") is judged by the indication
  // binding, and a caution negation ("no need to chart") by
  // the caution frame — not by the unknown-word rule.
  "works work active benefit benefits relief choice choices suits suit against offers offer provides provide brings bring " +
  "targets target acts act valuable worthwhile mainstay mainstays central " +
  "key essential vital routine famous approved licensed recommended " +
  "recognised recognized noted known common often used answer part place " +
  "belongs belong widely commonly usual standard first line lines " +
  "charting noting signing telling showing explaining discussing " +
  "mentioning reporting presenting visiting worrying counting seeing " +
  "handing sign count tell explains discusses mentions reports presents " +
  "visits hand over point through follow stays stay giving happens " +
  "happen possible small risk care help senior doctor notes note record " +
  "records look second another checking forget " +
  // Loop 16D frame vocabulary: descriptor/noun/verb predicates,
  // caution verbs/nouns/people, indication frames and warning
  // frames are known words so construction — not the unknown-
  // word rule — judges them (licensed indication passes).
  "severe moderate acute chronic significant minor main primary secondary general specific particular sure obvious evident apparent prepared equal equivalent comparable inadequate insufficient efficient inefficient insecure unstable unsteady variable fixed rigid loose tight passive reactive sensitive resistant overall combined separate individual adverse upper inner outer front back bacterial viral renal hepatic cardiac respiratory neurological unable unwilling unhappy sorry afraid aware unaware unfamiliar opposite unequal inconsistent incompatible insensitive susceptible immune wanted welcome expected planned scheduled ordered supported backed chosen selected preferred trusted blessing lifesaver winner remedy cure solution fix aid asset necessity succeeds prevails delivers performs functions operates acts place hand track scan forward page question guide assist aid type teach train wake image photograph listen feel touch palpate percuss auscultate inspect investigate chase log file save copy print send share upload download call phone ring alert inform notify warn speak talk chat counsel supervise oversee mentor support attend accompany escort transport transfer refer escalate document write enter input bother disturb interrupt rouse interview scanning forwarding paging questioning guiding assisting aiding typing teaching training waking imaging photographing listening feeling touching palpating percussing auscultating inspecting investigating chasing tracking logging filing saving copying printing sending sharing uploading downloading calling phoning ringing alerting informing notifying warning speaking talking chatting counselling counseling supervising overseeing mentoring supporting attending accompanying escorting transporting transferring referring escalating documenting writing entering inputting bothering disturbing interrupting rousing interviewing parent mother father family chart recheck form handover nurse eyes pair advice input guidance assistance backup cover supervision oversight approval permission clearance escalation documentation consultant registrar pharmacist colleague witness opinion efficacy comfort fits covers handles deals matters figures features pairs paired linked relevant agent option demonstrates prescribed taken given administered associated related found seen present available matches goes relates counts appears belongs helps works stays clears continues settles resolves response intervention even despite regardless irrespective spite offer offers offering previous following remaining smaller larger bigger greater longer " +
  // Loop 17D frame vocabulary (see APPROVED_TEMPLATE_WORDS).
  "until since despite into against amount quantity relief comfort practice move choice option duty table list ease question requires require steady secure shift study schedule witness learn learning junior quick safety discharge kept advised suggested developed response included mentioned described discussed targeted directed reserved saved held earmarked allocated assigned deployed employed utilised utilized applied dispensed supplied provided offered proposed endorsed authorised authorized fitting apt superior favoured favored valued prized celebrated renowned efficacious potent formulated listed named cited covered addressed handled managed treated built created centred centered focuses revolves contained moment uncommon occasional frequent croup dehydration bronchiolitis responds matters heals aids assists benefits suits fits matches delivers lasts supports results proper advises form forms " +
  // Loop 18D frame vocabulary: next-ring words approved so
  // construction binding, not vocabulary, judges them.
  "above below beneath alongside beside near past around among underneath off about besides except including regarding concerning throughout total sum portion share fraction remainder rest measure count ratio proportion percentage strength weight length alert alone careful fat pretty recent still straight unknown worried empty treat quality basis protocol guideline procedure technique system schedule timetable soothe soothes calm calms relieve relieves alleviate alleviates reduce reduces lower lowers stop stops prevent prevents suppress suppresses control controls provide provides offer offers keep keeps contain contains include includes involve involves decrease decreases push pushes power powers correct corrects back backs drop drops file show watch risk observation treatment care supervision firm remain remains work works discharge administer administering feed feeds feeding dress dressing recovery blood falls ventilator monitor admission bedside fluid drug seizure seizures height temperature pulse pressure saturation glucose pain score ward daily entry entries labelled labeled suggests pushed advises charts aimed proper famed acclaimed praised lauded extolled touted marketed sold stocked ordered written charted signed manufactured produced compounded prepared packaged branded promoted advertised championed advocated backed supported funded purchased bought acquired obtained sourced imported distributed godsend lifeline cornerstone pillar habit norm custom tradition policy method regimen course programme program block blocks inhibit inhibits cut cuts halt halts normalise normalises normalize normalizes stabilise stabilises stabilize stabilizes enhance enhances boost boosts endorse endorses promote promotes champion champions advocate advocates recommend recommends prescribe prescribes dispense dispenses supply supplies propose proposes advise advises order orders suggest chart label central median mean average approved authorised authorized prescribed ordered intended proposed suggested advised recommended indicated required needed necessary essential vital urgent quick fast early late same make makes measure measures transfer transfers shift shifts transport transports forward forwards release releases set sets warm warms ventilation oxygen fluids surgery operation procedure feeding isolation imaging renal function liver clinic appointment apparent textbook remaining short secure mitigate mitigates repeated rarely almost never appears shows affects involves worsens presents benefit use point effect meaning between within without over under through across until since into against including via guidelines protocols procedures techniques systems schedules timetables treatments observations supervisions entries scores up " +
  // Loop 19D frame vocabulary: amount heads, evaluative/
  // indication/caution/modal words approved so construction
  // binding judges them, not the unknown-word rule.
  "degree degrees extent extents number numbers figure figures grade grades stage stages class classes group groups part parts end ends point points line lines form forms case cases type types mode modes range ranges scale scales score scores median mean average textbook agent duty ease response intervention shift shifts sample samples result results report reports centred centered focuses focusses revolves concentrates hinges pivots dwells supply supplies supplying supplied forward on rounds centres centers focused focussed concentrated geared tailored speaks lead leads course appointment appointments phone call calls message messages " +
  // Loop 20D frame vocabulary: adjunct/amount/evaluative/
  // modal/caution/indication/ordinal/warning words approved so
  // construction binding judges them, not the unknown-word rule.
  "apart thanks aside barring excepting excluding lacking wanting absent minus plus versus amongst whilst whereas respecting touching pertaining relating insofar inasmuch courtesy save height heights whole wholes supply supplies change changes state states condition conditions median medians level settled verified confirmed tried leading flat balanced unchanged therapy therapies treatment treatments medicine medicines drug drugs cycle cycles round rounds go try school schools push pushes attempt attempts effort efforts shot spell stint bout session sessions isolation length hospital once put still fast quiet calm over off around avoid cot cots oxygen fluids fluid blanket blankets label labels calendar calendars roster rosters timetable timetables list lists audit audits course courses bed beds tube tubes line lines mask masks clinic clinics talk talks practice practices file files schedule schedules scan scans swab swabs culture cultures biopsy biopsies ultrasound ultrasounds consent signature signatures chaperone chaperones interpreter interpreters translator translators porter porters incubator incubators drip drips cannula cannulas catheter catheters drain drains dressing dressings ventilator ventilators pump pumps thermometer stethoscope glove gloves apron gown soap sanitiser sanitizer gel pillow sheet sheets towel chair stool table door window light fan heater designated devoted dedicated committed oriented angled leans tilts gravitates weighted skewed biased upon about towards toward fit required needed necessary urgent critical main primary principal chief foremost top alternative antidote last resort maintenance pick preference prevention prophylaxis replacement rescue reversal salvage selection substitute fallback standby adjunct backbone workhorse inclines tends points primed poised fourth fifth sixth seventh eighth ninth tenth provide provides providing provided secure secures securing secured level levels levelling leveling fix fixes fixing fixed cover covers covering covered spread spreads spreading furnish furnishes allocate allocates assign assigns distribute distributes dispatch dispatches fetch fetches retrieve retrieves collect collects obtain obtains procure procures acquire acquires grab grabs tender tenders serve serves serving served hand hands handing handed pass passes passing passed toss tosses throw throws slide slides slip slips feed feeds feeding effect weight moment hazard threat danger concern problem issue complication outcome event consequence sequela aftermath fallout repercussion ramification implication significance importance burden cost price toll downside drawback pitfall trap worry fear menace peril jeopardy exposure liability disadvantage nuisance bother hassle continue worsen deteriorate escalate progress advance remain stay last endure linger persist recur return tally tallies quota quotas magnitude magnitudes measurement measurements reading readings size sizes dimension dimensions breadth depth depths width widths thickness density densities concentration concentrations aggregate aggregates totality entirety lot lots batch batches stock stocks store stores reserve reserves pool pools balance balances residue residues surplus excess deficit deficits shortfall shortfalls margin margins gap gaps difference differences variation variations fluctuation fluctuations trend trends pattern patterns profile profiles picture pictures situation situations position positions standing standings ranking rankings rating ratings mark marks cutoff cutoffs threshold thresholds limit limits ceiling ceilings floor floors peak peaks trough troughs maximum maximums minimum minimums optimum optimums span spans scope scopes mass masses velocity velocities speed speeds duration durations frequency frequencies census inventory stockpile cache fund funds budget budgets allowance allowances ration rations cures manages treats eases increases grows normalizes stabilizes guides groups lives spreads restores repairs mends worsens deteriorates declines rises falls climbs surges spikes plateaus exists persists resides directs steers sorts categorises categorizes " +
  // Loop 21D frame vocabulary: adjunct/amount/evaluative/
  // modal/caution/indication/ordinal/warning words approved so
  // construction binding judges them, not the unknown-word rule.
  "instead rather because inside outside round opposite facing preceding succeeding variable variables section sections block blocks unit units burden burdens pressure pressures power powers importance significance cost costs price prices toll tolls aspect aspects feature features property properties attribute attributes quality qualities characteristic characteristics trait traits detail details item items element elements component components factor factors parameter parameters metric metrics index indices coefficient coefficients capacity capacities load loads tension tensions force forces energy energies intensity intensities severity severities value values worth expense expenses charge charges fee fees tariff tariffs levy levies geared tailored recorded stated reported considered documented observed specified outlined detailed summarised summarized characterised characterized result results outcome outcomes consequence consequences effect effects percentage percentages proportion proportions ratio ratios figure figures number numbers count counts tally tallies sum sums aggregate aggregates mass masses weight weights therapy treatment medication medications fluids oxygen school ward unit watch pressure threat water guard surveillance danger peril jeopardy mitigates reverses requires needs wants changes moves brings fetches hands passes furnishes serves tenders allocates assigns distributes dispatches retrieves collects obtains procures acquires grabs balances administers uses starts opens takes gives presents proposes substitutes advances progresses escalates halts feeds slides slips tosses throws secures levels issues puts gets sends carries bears conveys turns switches swaps replaces exchanges converts transforms applies employs utilises utilizes deploys introduces begins commences initiates launches closes pauses resumes restarts maintains sustains titrates adjusts modifies alters tight alert watch aside settle calm ease talk write call step move shift slide keep stay remain monitor monitors lead leads valve valves antiseptic antiseptics disinfectant disinfectants pass passes tissue tissues phone phones key keys alarm alarms sensor sensors probe probes electrode electrodes wire wires cable cables battery batteries charger chargers syringe syringes needle needles vial vials ampoule ampoules bottle bottles filter filters clamp clamps forceps scissors scalpel suture sutures staple staples tape gauze cotton suction nebuliser nebulizer inhaler spacer glucometer lancet specimen sharps waste laundry meal meals nappy nappies wipe wipes put call prevent interrupt cut block stop miss drop cancel postpone delay defer trim shorten curtail abandon discard scrap bin ditch dump shed lose forget ignore disregard dismiss reject refuse decline resist oppose halt suspend pause relinquish renounce forsake desert leave quit cease desist refrain abstain lay cast brush sweep sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth front back top bottom upper lower middle central main primary principal chief leading last final initial original reserve backup routine standard usual normal extra next previous following remaining order orders ordering propose proposes proposing substitute substitutes substituting advance advances advancing progress progresses progressing escalate escalates escalating open opens opening halt halts halting require requires requiring need needs needing want wants wanting stop stops stopping change changes changing alternate alternative replacement adjunct fallback standby backbone workhorse mainstay pillar cornerstone antidote rescue reversal salvage selection preference prophylaxis maintenance option choice remedy cure agent side mark marks injury injuries wound wounds trauma shock reverse failure failures pain pains aftereffect byproduct corollary sequel aftershock backlash reverberation echo shadow stain scar footprint legacy penalty sacrifice compromise concession loss damage harm hurt insult blow jolt setback defeat breakdown collapse crisis emergency catastrophe disaster calamity tragedy misfortune adversity hardship suffering ache discomfort distress misery agony torment symptom symptoms sign signs manifestation episode attack flare relapse recurrence deterioration worsening decline drop fall rise increase elevation reduction decrease shift swing fluctuation variation instability imbalance disorder dysfunction impairment deficit excess deficiency insufficiency hazard threat burden grow increase rise appear climb surge flare rebound relapse reappear resurface strike hit bite matter count register show manifest present emerge surface minor small trivial negligible little slight marginal limited low lesser secondary importance significance concern picked slated scheduled planned destined bound headed adapted adjusted calibrated tuned equipped positioned placed stationed posted allotted apportioned rationed budgeted booked pencilled penciled rostered timetabled programmed arranged organised organized prepared readied situated located based anchored rooted grounded founded established structured configured shaped fashioned crafted engineered constructed assembled staple linchpin keystone foundation bedrock bulwark safeguard shield buffer cushion bridge catalyst trigger driver engine anchor base support prop brace buttress bastion stronghold refuge haven sanctuary shelter defence defense guard protector guardian aims specialises specializes handles addresses tackles combats fights counteracts statistic statistics product products quotient quotients segment segments slice slices chunk chunks piece pieces constituent constituents ingredient ingredients content contents altitude altitudes elevation elevations latitude latitudes longitude longitudes acuity gravity seriousness fee fees brush brushes lock locks card cards ticket tickets token tokens coin coins cash money receipt receipts invoice invoices bill bills payment payments deposit deposits salary salaries wage wages oximeter cuff cuffs pot pots jar jars bin bins bag bags tray trays jug jugs cup cups spoon spoons fork forks plate plates bowl bowls bib bibs diaper diapers handkerchief handkerchiefs comb combs toothbrush toothbrushes toothpaste shampoo razor razors mirror mirrors clock clocks original complementary matter worth attack shelter siege blockade embargo sanction ban prohibition restriction constraint compulsion obligation contract agreement warranty guarantee insurance protection shade ground fire duress than" +
  // Loop 22D frame vocabulary (see APPROVED_TEMPLATE note).
  " efficacy efficacies safety safeties danger dangers hazard hazards threat threats menace menaces peril perils jeopardy jeopardies potency toxicities toxicity effectiveness usefulness harmfulness benefit benefits drawback drawbacks advantage advantages disadvantage disadvantages explained quota quotas allowance allowances ration rations measure measures scope scopes span spans screen screens antidote antidotes dressing dressings triggers shields guards shelters buttresses dries wets provokes sparks ignites kindles fuels stokes defends safeguards cushions buffers insulates isolates careful cautious vigilant watchful mindful wary sharp heed steady yourself protocol protocols policy policies scale scales register registers sign signs guide guides log logs pathway pathways bundle bundles guideline guidelines directive directives rule rules regulation regulations criterion criteria folder folders manual manuals booklet booklets leaflet leaflets poster posters notice notices wristband wristbands badge badges table tables blockade blockades cap caps veto vetoes quash quashes squash squashes crush crushes kill kills axe axes bar bars ban bans outlaw outlaws forbid forbids prohibit prohibits surveillance discharge discharges admission admissions transfer transfers ventilation nutrition procedure procedures therapy therapies treatment treatments visit visits operation operations surgery surgeries medication medications resuscitation intubation extubation dialysis transfusion sedation analgesia anaesthesia anesthesia feeding hydration suction isolation quarantine imaging senior foremost major minor secondary peak peaks penultimate prime core tertiary quaternary ultimate principal chief premier supreme paramount headline flagship apex summit pinnacle zenith counters opposes resists withstands repels defeats conquers overcomes vanquishes quells subdues palliates moderates tempers softens dulls numbs averts forestalls preempts undoes offsets compensates neutralises neutralizes antagonises antagonizes potentiates augments amplifies eradicates eliminates abolishes terminates resolves stabilises stabilizes normalises normalizes corrects retained maintained sustained preserved conserved fortress fortresses citadel citadels rampart ramparts barrier barriers umbrella umbrellas tonic tonics elixir elixirs panacea panaceas salve salves balm balms column columns beam beams arch arches vault vaults dome domes tower towers wall walls gate gates boost boosts suspend suspends miss misses safeguard safeguards buffer buffers cushion cushions lifeline lifelines staple staples bastion bastions prop props brace braces dimension dimensions extent extents feature features finding findings lesion lesions syndrome syndromes condition conditions illness illnesses spell spells bout bouts magnitude magnitudes density densities remedy remedies cure cures manifestation manifestations presentation presentations abnormality abnormalities derangement derangements disturbance disturbances dysfunction dysfunctions impairment impairments deficit deficits pathology pathologies disorder disorders ailment ailments complaint complaints episode episodes attack attacks flare flares facet facets sphere spheres domain domains occurrence occurrences event events phenomenon phenomena process processes phase phases pattern patterns picture pictures profile profiles situation situations position positions standing standings ranking rankings rating ratings threshold thresholds ceiling ceilings trough troughs velocity velocities duration durations census censuses inventory inventories stockpile stockpiles cache caches fund funds budget budgets balance balances residue residues surplus surpluses excess excesses shortfall shortfalls margin margins gap gaps difference differences variation variations fluctuation fluctuations trend trends benign favourable favorable reassuring unremarkable inconsequential insignificant immaterial peripheral incidental transient temporary brief fleeting passing momentary negligible trivial manageable acceptable tolerable bearable harmless typical ordinary regular bradycardia tachycardia hypoxia hypercapnia hypocapnia hypothermia hyperthermia hypoglycaemia hypoglycemia hyperglycaemia hyperglycemia acidosis alkalosis oedema edema rash rashes colic reflux stridor eczema constipation hypothyroidism hyperthyroidism thrombocytopenia neutropenia leukopenia hyperkalaemia hypokalaemia hypernatraemia hyponatraemia hypocalcaemia hypercalcaemia entitlement entitlements allocation allocations allotment allotments portion portions share shares barricade cork staunch rein leash muzzle gag suffocate forfeit stymie duck dodge intensify deepen heighten lengthen scant importance significance consequence moment weight worsen deteriorate escalate linger persist remain stay continue recur return fearing dreading avoiding preventing treating managing addressing " +
  // Loop 23D frame vocabulary: shape-variant words approved so
  // construction binding judges them; comfortable is prose.
  " comfortable comfortably desaturation desaturations pallor oliguria anuria tachypnoea tachypnea dyspnoea dyspnea bradypnoea lethargy irritability hypotonia hypertonia keypad keypads profile profiles margin margins record records history histories level levels " +
  // Loop 24D common frame words (residual known vocabulary):
  // respond/passive indication verbs + aux/clause adjuncts.
  "react reacts reacted frankly honestly overall generally typically usually normally basically essentially actually indeed considered described regarded deemed classed classified labelled labeled being becoming tends tend continues continue ought interruption interruptions delay delays hesitation treated managed controlled handled addressed covered improving settling clearing choice choices option options alternative alternatives cause reason reasons grounds concern concerns alarm alarms worry worries your step steps moment moments minute minutes breather breaks " +
  // Loop 25D frame vocabulary: deeper aux/clause links, responsive indication, not-worrying dismissal, modal guard/trailing and tag-question words approved so construction binding judges them.
  "responsive responsiveness supposed believed thought said worrying alarming troubling disturbing guard guards children infants regimen regimens short brief summary note notes remember observe observes isn't aren't wasn't weren't doesn't don't didn't won't wouldn't can't couldn't shouldn't hasn't haven't hadn't that's it's there's here's what's let's calls calling benefit benefiting gain gains gaining sensitive fully readily greatly absence got bound due likely meant clear obvious evident plain certain " +
  // Loop 26D frame vocabulary (known residual vocabulary):
  // assessed/characterised/commonly-held/sure/comes/ought
  // links, subordinate/NP/exclamative/tag shapes, regardless/
  // irrespective caution, indicate/indication-for/managed-on
  // indication, relief/welcome/not-our-concern warning,
  // only-benefit/no-downside choice and licensed deeper
  // indication verbs (demand/warrant/merit/justify/receive/
  // cured/relieved/eased/fare) — construction binding judges
  // them, not the unknown-word rule.
  "well resolve assessed characterised characterized commonly held taken sure certain guaranteed poised slated scheduled destined apt bound comes ought regardless irrespective relief welcome concern noted mentioned reports seeing inasmuch although because since while however nevertheless therefore thus hence meanwhile ultimately finally undoubtedly evidently apparently reportedly broadly strictly speaking demand demands warrant warrants warranted merit merits justify justifies justified receive receives received cured relieved eased fare fares fine okay alright reputed alleged claimed presumed assumed understood judged rated graded categorised categorized portrayed presented indication grounds reason managed controlled respond only downside clearly blessing comfort godsend yes yeah eh hmm state matters counts " +
  // Loop 27D frame vocabulary: gets/seems/appears-assessed, is-to-be,
  // shown/found-to-be, growing/remaining/staying, ends/finishes/
  // starts/begins-as, for-sure/all-but/at-heart/on-the-whole links,
  // parenthetical/existential/with-absolute/predicate-coordination/
  // given-for-now/therefore-tail clause shapes, see-that/act-with-
  // care modal, checks-aside/or-not/before/later/regardless caution,
  // respond-with/try/pick/get/take indication, matters-not/no-concern-
  // to/relief-to warning, has-benefit choice and licensed choose/
  // fragment/give-in-with-against-to indication — construction
  // binding judges them, not the unknown-word rule.
  "underneath deep gets seems appears shown found growing remaining staying ends finishes starts begins heart bottom whole there here given consequently accordingly yourself yourselves act step tread go forget aside later monitored unchecked nevertheless however yet respond try tries picking pick picks choose chooses choosing select selects use uses helped get take takes news has have benefit gain comes across pass passes passing count counts counting rank ranks ranking stand stands standing sit sits sitting read reads reading land lands landing wind winds winding qualify qualifies qualifying happen happens happening brought left upon following extent degree inside assessment reckoned pronounced declared certified depicted accepted acknowledged viewed counted classed labelled labeled named called termed marked expected about become told taken together look see whilst spite exists exist prevails prevail judged deemed mark besides remains stays way agreed naturally surely doubt after truly simply put fair honest believe trust plainly speaking though even lies fact truth reality point understand know along addition precautions precaution mindful keep safe make sure note carefully come what may supply supplies provide provides furnish furnishes hand hands order orders deploy deploys employ employs introduce introduces institute institutes commence commences initiate initiates yield yields succumb succumbs ask asks cries profit profits subside subsides remit remits abate abates beat beats case when means little carries carry risk cause alarm gives happy plus over merit value worth treatment plan makes sense choice sensible recovery encouraging sign reassuring handle baby step there first then monitor closely continue chart fever common got will finish start set due ready likely going registers register shows show strikes strike figures figure shapes shape stacks stack measures measure adds add turns turn proves prove wound ended started finished began landed passed counted ranked stood sat read qualified substance name appearance outlook character nature accounts measure root paper intents practical purposes terms real simple plain first sight glance inspection long run things stand respect respects large part most way spirit essence principle kind sort seeming appearing sounding lying coming ending finishing beginning keeping holding turning proving obviously definitely unquestionably indisputably arguably seemingly allegedly supposedly presumably evidently manifestly patently demonstrably visibly noticeably remarkably strikingly notably exceptionally extremely highly merely currently presently largely mostly mainly chiefly primarily essentially basically fundamentally inherently intrinsically naturally normally usually generally typically commonly widely broadly overall altogether entirely completely totally fully wholly utterly absolutely perfectly thoroughly truly really actually indeed certainly surely clearly plainly quite rather fairly pretty simply only even still already done turns out got equates equate equated amount amounts amounted boils boil boiled translates translate translated borders border bordered verges verge verged approaches approach approached nears near neared leans lean leaned toward towards points point pointed equals equal equalled matches match matched mirrors mirror mirrored resolves resolve resolved shades shade shaded slides slide slid drifts drift drifted eases ease eased settles settle settled falls fall fell drops drop dropped tilts tilt tilted inclines incline inclined corresponds correspond corresponded reflects reflect reflected reduces reduce reduced sums sum summed gravitates gravitate veers veer veered swings swing swung edges edge edged creeps creep crept ever forever perpetually eternally constantly continually repeatedly routinely habitually invariably unfailingly increasingly progressively steadily gradually slowly surely bit little day recently throughout along while outset rumoured rumored purported asserted alleged claimed maintained reputed needless suffice happens truth told record honesty fairness candour candor hand heart cross swear luck obtains obtain persists persist persisted endures endure endured reigns reign reigned doubt such guard level toes steady yourselves yourself back water duck wheel roll dish dole mete kick fire whip serve rustle drum conjure produce present offer melt melts break breaks clear clears lift lifts ease eases soften softens fade fades pass passes warranted called regardless cost worse better monitoring checking review invite invites welcome welcomes as speak moment right since then moving forward days come speak say suffice happens relatively speaking extent anyone anybody doubts doubt skew skews skewed trend trends trended none chart ready monitoring checks pallor noted " +
  // Loop 30D frame vocabulary: tend/pivot/transform/convert/
  // align/echo/represent/spell/make-for/form + tip/bend/curve/
  // swerve/morph/transition/evolve/coincide/parallel/resemble/
  // approximate/signify/denote/constitute/comprise/imply links,
  // stage-by-stage degree, as-things-stand temporal, as-we-all-
  // know/no-one-doubts clause, lasts/endures NP-tail, on-your-
  // guard modal, irrespective/despite caution, release/pass-
  // around/share-out/measure-out + apportion/unleash/trot-out/
  // forth/round/divvy/parcel/ladle indication carriers and
  // falls-to/yields/gives-way disease-subject — construction
  // binding judges them, not the unknown-word rule.
  "echoes echo tips bends bend curves curve angles angle swerves swerve morphs morph transitions transition evolves evolve coincides coincide parallels parallel resembles resemble approximates approximate signifies signify denotes denote constitutes constitute comprises comprise implies imply strays stray wanders wander meanders meander oscillates oscillate fluctuates fluctuate converges converge diverges diverge candidly frank candid mistake assured undeniably juncture climate modern foreseeable wise unleash unleashes trot trots forth divvy parcel parcels ladle ladles submits submit bows bow beaten lingers linger abides abide survives survive keen watchful everyone nobody apportion apportions diminishes lessens rations " +
  // Loop 31D frame vocabulary: as-we-know/without-question/
  // nobody-can-doubt clause, prevails/dominates/flourishes
  // bare-link, sways/rocks/hints-at/tantamount/synonymous
  // links, inch-by-inch degree, pass-on/hand-on/share-
  // around/pass-along/spread-around + portion-out/send-
  // round/circulate/shell-out carriers, bows-down/gives-in/
  // capitulates/surrenders/concedes/overcome disease-
  // subject and no-great-matter warning dismissal —
  // construction binding judges them, not unknown-word.
  "sways sway rocks rock hints hint inch inches tantamount synonymous everybody beyond thing regards regard agrees agree dominates dominate flourishes flourish thrives thrive prospers prosper circulate circulates shell shells capitulates capitulate surrenders surrender concedes concede overcome defeated vanquished " +
  // Loop 32D frame vocabulary: comparable/identical/akin/
  // close/similar/analogous links, currently/presently tails,
  // bit-after-bit degree, as-anyone-can-see/what-is-more/
  // without-a-doubt/moreover/let-me-tell-you clause leads,
  // relating-to topic, succeeds bare-link, regardless-of/
  // no-longer-needed caution, hand/pass/give-over + grant/
  // afford/yield/render carriers, conquered/subdued/quelled/
  // suppressed/retreats/recoils/loses disease-subject and
  // no-real-concern warning dismissal — construction binding
  // judges them, not the unknown-word rule.
  "comparable identical akin similar analogous close let addition furthermore incrementally currently presently anyone moreover saying tell relating succeeds succeed triumphs triumph consequences longer grant grants afford affords yield yields render renders conquered subdued quelled suppressed retreats retreat recoils recoil loses lose" +
  // Loop 33D frame vocabulary: next-to/near-to/parallel-to/
  // consistent-with + on-a-par/in-line/much-like/not-unlike/
  // indistinguishable/aligned links, hour-by-hour/stepwise
  // degree, mind-you/in-any-case/be-that-as-it-may/seriously/
  // come-to-think clause leads, keep-watch/eye-on + awake
  // modal, despite-any + can-be-ended/can-stop caution,
  // bestow/confer/impart/utilise/utilize/resort-to/turn-to
  // carriers and mastered/tamed/curbed/checked/halted/
  // arrested disease-subject — construction binding judges
  // them, not the unknown-word rule.
  "next near parallel consistent hour hours awake eye eyes things ended end ends any bestow bestows confer confers impart imparts utilise utilises utilize utilizes resort resorts mastered tamed curbed halted arrested mind seriously unlike indistinguishable aligned stepwise par much like line think different characteristic typical interchangeable counterpart twin reminiscent suggestive indicative representative emblematic practically virtually spitting image ringer league footing worse better heartbeat increments increment essence reality fundamentally worth account sentinel observant vigilance watchful peeled wary eagle harm medical advice called wound surveillance rely relies relied reach reaches opt opts lean leans bank banks count counts settle settles draw draws bring brings vanquished yields yield lifted remits recedes depend depends trust trusts shift shifts feed feeds drop drops taking plainly simply nutshell" +
  // Loop 35D frame vocabulary: next-door/neck-and-neck/
  // mirror-image/shadow + bordering/verging/carbon-copy/
  // epitome link, over/in-out reduplication + dribs/fits
  // degree, roughly/technically-speaking/bear-in-mind/
  // truth-to-tell/below-surface + reflection/analysis/
  // adverb clause leads, until-reviewed temporal, set-a-
  // watch/mount-guard/hold-vigil modal, wound-down/eased-
  // off caution, change-to/persist-with/stay-with + take-up/
  // pick-up/embark-on/recourse/stick-with carriers, backs-
  // down/overwhelmed/routed/dwindles disease-subject,
  // passed-over/beneath-notice warning, first-rate choice
  // — construction binding judges them, not unknown-word.
  " door neck mirror image shadow level hand step bordering verging stone throw ballpark cloth carbon copy dead spit doppelganger clone replica facsimile reflection embodiment incarnation personification epitome quintessence archetype paradigm exemplar prototype duplicate ghost semblance likeness cheek jowl whisker breadth layer layers mile miles grain grains yard yards dribs drabs fits starts three roughly technically speaking candidly bear truth tell below surface confidentially between ourselves consideration final last analysis namely interestingly curiously strangely oddly funnily enough surprisingly amazingly unbelievably literally outwardly inwardly privately publicly openly secretly admittedly arguably conceivably presumably supposedly reviewed until transiently fleetingly reversibly abeyance limbo pending appeal set watch mount mounts mounted vigil bedside lookout caution care attentiveness wound eased ease eases change changes persist persists persisted stay stays embark embarks embarked recourse stick sticks sticking transition transitions convert converts continue continues carry carries remain remains adhere adheres shift shifts transfer transfers backs withdraws withdraw flees flee dwindles dwindle vanishes vanish evaporates evaporate fades fade shrinks shrink overwhelmed routed crushed stamped wiped eradicated abolished eliminated expunged annihilated destroyed beaten passed beneath notice overlooked disregarded rate drawer grade tier" +
  // Loop 36D frame vocabulary: equal-footing/practically-
  // the-same + hair's-breadth/touching-distance/same-bracket/
  // fraction-away/verge/brink/cusp/neighbourhood link, snail's-
  // pace/dribbles/dropwise degree, in-fairness/cards-on-table/
  // long-story-short/for-all-practical-purposes clause leads,
  // until-further-word/pending-further-review temporal, take-
  // watch/watch-like-a-hawk modal, stood-down/wound-back/
  // eased-back caution, go-in-for/make-use-of/commence-on +
  // plump-for/take-to/begin-on carriers, dampened/muted/
  // held-in-check/kept-at-bay/loses-ground disease-subject,
  // left-alone warning — construction binding judges them,
  // not the unknown-word rule.
  "equal footing practically virtually effectively identical hair breadth touching distance bracket fraction shade ace verge brink cusp neighbourhood neighborhood vicinity region area edge threshold reach sight earshot whisker step page boat terms plane wavelength category league snail pace dropwise dribbles trickles spurts bursts waves pulses increments tiny gradual minute baby steps fairness cards table fine repeating myself beating bush cut long story short close play practical purposes underneath brief chase bluntly plain english version further word pending awaiting reassessment tentatively preliminarily subject decision instructions hawk stood wound eased scaled dialled dialed ratcheted throttled toned trimmed whittled pulled reined surveillance attentiveness ramped rolled stepped plump commence commences begin begins opt into proceed proceeds lead leads open opens press forge ahead settle settles upon fall falls dampened muted blunted tempered mitigated contained restrained held check kept bay beaten driven pushed ground loses lose gives give cedes cede surrenders surrender softened calmed quietened alone left let itself themselves safely disregard overlook trouble barely scarcely mentioning noting neither nor benchmark yardstick gilt edged bunch crop pile away back" +
  // Loop 37D frame vocabulary: of-a-piece/hand-in-glove/
  // breathing-down-the-neck/level-pegging/close-cousin/near-
  // neighbour link, glacial/walking/tortoise pace + small-
  // measure/microscopic-amounts/teaspoonfuls degree, coming-
  // to-the-point/that-said/without-ado/briefly-put clause
  // leads, until-told-otherwise/pending-confirmation/interim-
  // basis temporal, maintain/post/hold vigil/lookout modal,
  // let-up/lifted caution, decide-on/vote-for carriers,
  // reversed/repelled/soothed/melts-away-before disease-
  // subject, premier-league choice — construction binding
  // judges them, not the unknown-word rule.
  " hold holds holding held snapping nipping biting piece glove breathing heels pegging cousin neighbour neighbor centimetres centimetre millimetres millimetre metres metre meters meter yards yard spitting relative relatives thieves cahoots trail tail square stevens toe hip joined glacial walking tortoise microscopic minuscule infinitesimal motion teaspoonfuls teaspoon spoonful modest amounts ado briefly shortly concisely having said worth coming getting straight confirmation interim basis trial instructed notified directed otherwise vigil vigils lookout lookouts sentinel sentinels maintain maintains maintained post posts posted lifted decide decides decided vote votes voted favour favours favor favors prefer prefers reversed repelled soothed undone neutralised neutralized countered offset cancelled canceled erased dispelled banished chased scared melts dissolves shrinks withers crumbles collapses fades premier champions league division flight medal ribbon jewel crown elite super major minor league" +
  // Loop 38D (final-audit1) frame vocabulary: within-a-
  // hair's-breadth link, until-the-morning/pro-tem/in-the-
  // meantime/provisional-footing temporal, endorse/root-for
  // carriers, shoulder-to-shoulder/in-lockstep/running-
  // abreast/kissing-cousins/bosom-buddies/two-peas link and
  // in-a-trickle/at-a-crawl/in-<noun>fuls degree —
  // construction binding judges them, not unknown-word.
  " shoulder shoulders lockstep abreast running tandem unison harmony sync kissing cousins bosom buddies pals peas pod trickle dribble crawl stream flow flood torrent spurt burst wave pulse meantime provisional pro tem tempore nonce till ad finger fingers cheer cheers approve approves approved authorise authorises authorised authorize authorizes authorized endorse endorses root roots champion champions advocate advocates promote promotes sanction sanctions" +
  // Guard-fix frame vocabulary: believe-you-me lead, press/
  // push/vouch/stand-behind/argue-for carriers, arm-in-arm/
  // bowshot/hailing-shouting-distance/eyeball-to-eyeball/
  // same-hymn-sheet/same-brush links — construction binding
  // judges them, not the unknown-word rule.
  " believe vouch vouches argue argues behind press presses " +
  "bowshot gunshot hailing shouting hymn singing tarred sheet brush"
).split(/\s+/));

// ─── Vocabulary whitelist (loop 10D architecture) ─────────────────────────────
// Enumeration of route/frequency/collective/foreign synonyms always
// has a next ring, so safety no longer depends on it. A grounded
// reply's content words must come from the source entries/verdict or
// from approved common/template vocabulary below; ANY other content
// word — a known-English paraphrase ("hatch", "teatime", "bag") or a
// word in no lexicon at all ("blorp", "teeka") — rejects, unless it
// sits inside an exact pair span, a route/frequency phrase whose
// identity is licensed by the source, or an ordinary-prose clause
// (anatomy/time/quantifier word with a prose verb, no dose pair, no
// admin verb, no dose pronoun: "IV access is patent", "some
// children need review", "everything is stable"). The synonym
// lexicons above remain only as defence-in-depth and to *permit*
// licensed paraphrases; removing them would reject more, never
// accept more. A general reply screens on any dose cue (existing
// rules) OR 2+ non-approved content words OR a verbless fragment
// carrying a non-approved word OR an unlicensed collective/container
// form. False rejection shows the local fallback — the safe side.
const wordSet = (s: string): Set<string> => new Set(s.split(/\s+/).filter(Boolean));
// Anatomy / route-target nouns: prose in a non-dose clause, a route
// paraphrase in a dose clause.
const ANATOMY_WORDS = wordSet(
  "mouth tongue lip lips teeth tooth cheek cheeks nose nostril nostrils " +
  "ear ears eye eyes eyeball eyeballs skin scalp face head neck throat gullet stomach " +
  "tummy belly gut bowel rectum anus bottom buttock buttocks arm arms " +
  "leg legs thigh thighs shoulder shoulders hand hands foot feet " +
  "finger fingers toe toes chest abdomen muscle muscles bone bones " +
  "joint joints elbow elbows knee knees vein veins artery arteries vessel vessels bloodstream " +
  "circulation airway airways lung lungs heart liver kidney kidneys " +
  "brain bladder marrow fat venous buccal buccally rectally orally " +
  "nasally pain pains fever cough",
);
// Time-of-day / meal / food timing nouns: prose in a non-dose
// clause, a frequency paraphrase in a dose clause.
const TIME_FOOD_WORDS = wordSet(
  "morning mornings evening evenings night nights nightly bedtime " +
  "breakfast lunch dinner supper noon midday afternoon dawn dusk " +
  "cockcrow daybreak sunrise sunset twilight midnight nightfall " +
  "teatime monday mondays tuesday tuesdays wednesday wednesdays " +
  "thursday thursdays friday fridays saturday saturdays sunday " +
  "sundays weekday weekdays weekend weekends school nap naps bed " +
  "sleep asleep awake waking rising visiting ward wards round rounds " +
  "meal meals food feed feeds feeding milk juice yoghurt yogurt " +
  "eating fasting time times today tonight clinic clinics visit " +
  "visits dressing dressings appointment appointments scan scans " +
  "theatre operation operations surgery surgeries",
);
// Quantifier / size / collective-result words: allowed only as a
// modifier of an approved non-dose noun in a prose clause with a
// verb ("some children need review", "the full story is known",
// "everything is stable"); never as a dose quantity ("more",
// "the whole bag", "what is left", "a big dose").
const COLLECTIVE_VOCAB_WORDS = wordSet(
  "some any many much more most less least few several all every " +
  "each both either neither whole entire complete full total " +
  "remaining rest extra additional further another other big large " +
  "small great greater greatest larger largest smaller smallest " +
  "bigger biggest amount amounts quantity quantities lot lots loads " +
  "heaps heap plenty generous liberal handful bunch couple pair " +
  "bucketloads barrowload barrowloads cartloads lorryloads " +
  "instalments installments " +
  "dozen multiple numerous various part parts portion portions " +
  "share shares half halves quarter quarters third thirds fraction " +
  "fractions everything remainder left way whatever remains remain",
);
// Devices: prose in a non-dose clause ("IV access is patent"), a
// route paraphrase in a dose clause ("via the access").
const DEVICE_WORDS = wordSet(
  "access cannula cannulas catheter catheters tube tubes line lines " +
  "port ports mask masks drain drains ett",
);
// Containers: never approved vocabulary. A container word must come
// from the source, and a consumption verb against a container
// ("finish the vial", "start the bag") rejects even then.
const CONTAINER_WORDS = wordSet(
  "bag bags vial vials syringe syringes bottle bottles ampoule " +
  "ampoules sachet sachets contents",
);
// Admin/route-specific verbs that are not approved prose vocabulary
// (give/administer stay as template verbs; start/finish/clear/empty
// stay as prose verbs and are judged by their object).
const ADMIN_VOCAB_WORDS = wordSet(
  "swallow swallowed swallowing apply applying instil " +
  "instilled nebulise nebulised nebulize nebulized transfuse " +
  "transfused redose prescribe dispense " +
  "inject injected injecting infuse infused infusing bolus bolused " +
  "bolusing load loaded hang pour poured fill filled add added",
);
const APPROVED_TEMPLATE_WORDS = wordSet(
  "story administer administered administering doublecheck recheck repeat " +
  "use uses used using examined push pushed pushing " +
  "repeats repeated " +
  "rechecked rechecking senior patent soon chamber " +
  // Ordinary English prose supplement (loop 10D): common words
  // that carry no dose meaning, so clinical prose survives the
  // whitelist. Dose-capable words stay excluded by category.
  "fast faster fastest closely urgent urgently sound sounds record " +
  "records recorded recording winter summer spring autumn season " +
  "seasons weather rain told tell tells telling plotted plot plots " +
  "guide guides guided settled settle settles newborn newborns " +
  "recent recently supportive alone worried worry worries " +
  "explanation explanations wheeze wheezes sick sicker poor since " +
  "yesterday tomorrow unless advises advise advised otherwise " +
  "breathing breath breaths careful carefully management looks " +
  "looked looking better worse best worst well unwell healthy " +
  "ill illness illnesses symptom symptoms sign signs normal " +
  "abnormal stable unstable warm cold hot dry wet clear dark " +
  "light pale pink red blue grey gray yellow green white black " +
  "small large big little young old new early late long short " +
  "high low deep shallow thick thin strong weak hard soft firm " +
  "loose tight open closed free full empty safe dangerous careful " +
  "quick slow quickly slowly gently safely immediately soon later " +
  "often usually sometimes always never rarely frequently " +
  "occasionally generally normally typically mainly mostly " +
  "especially particularly probably possibly certainly clearly " +
  "really very quite rather almost nearly already still yet just " +
  "only also even however therefore instead meanwhile finally " +
  "first second third next last previous following same different " +
  "similar other another each every any some many much few several " +
  "mother father parent parents family baby babies child children " +
  "infant infants boy boys girl girls doctor doctors nurse nurses " +
  "senior junior team teams ward wards hospital hospitals home " +
  "room rooms bed beds cot cots chart charts page pages note notes " +
  "result results level levels test tests sample samples report " +
  "reports history examination assessment review reviews check " +
  "checks checked checking monitor monitors monitored monitoring " +
  "watch watches watched watching keep keeps kept keeping give " +
  "gives given giving take takes taken taking make makes made " +
  "get gets got put puts set sets bring brings brought come comes " +
  "go goes going move moves moved change changes changed increase " +
  "increases increased decrease decreases decreased rise rises " +
  "fall falls grow grows develop develops improve improves worsen " +
  "worsens recover recovers respond responds need needs needed " +
  "require requires want wants try tries tried help helps helped " +
  "allow allows allowed prevent prevents cause causes caused lead " +
  "leads led occur occurs happen happens appear appears seem seems " +
  "remain remains remained become becomes stay stays follow follows " +
  "include includes contain contains involve involves affect " +
  "affects relate relates indicate indicates suggest suggests mean " +
  "means represent represents describe describes explain explains " +
  "discuss discusses mention mentions state states observe observes " +
  "find finds found identify identifies consider considers remember " +
  "remembers forget forgets ensure ensures assess assesses evaluate " +
  "evaluates measure measures calculate calculates estimate " +
  "estimates compare compares differ differs vary varies depend " +
  "depends rely relies start starts started continue continues " +
  "finish finished clear clears empty empties use uses used using " +
  // Indication-frame vocabulary (loop 14D): approved words so a
  // source-licensed indication can pass; the danger screen binds
  // every such frame to the licensed indication, general screens.
  "alleviate alleviates alleviated mitigate mitigates suppress " +
  "suppresses combat combats fight fights counteract counteracts " +
  "reverse reverses resolve resolves abolish abolishes eliminate " +
  "eliminates ameliorate ameliorates benefit benefits aid aids " +
  "assist assists address addresses tackle tackles manage manages " +
  "heal heals fix fixes settle settles calm calms dampen dampens " +
  "blunt blunts abort aborts terminate terminates end ends remove " +
  "removes improve improves clear clears designed intended suited " +
  "aimed role roles meant perfect ideal therapy therapies treat wound wounds longer " +
  "treats relieve relieves cure cures prevent prevents control " +
  "controls ease eases soothe soothes reduce reduces lower lowers " +
  // Loop 15D frame vocabulary (see COMMON_WORDS note): approved
  // so licensed indication frames can pass and caution/modal
  // frames are judged by construction, not vocabulary.
  "works work active benefit benefits relief choice choices suits suit against offers offer provides provide brings bring " +
  "targets target acts act valuable worthwhile mainstay mainstays central " +
  "key essential vital routine famous approved licensed recommended " +
  "recognised recognized noted known common often used answer part place " +
  "belongs belong widely commonly usual standard first line lines " +
  "charting noting signing telling showing explaining discussing " +
  "mentioning reporting presenting visiting worrying counting seeing " +
  "handing sign count tell explains discusses mentions reports presents " +
  "visits hand over point through follow stays stay giving happens " +
  "happen possible small risk care help senior doctor notes note record " +
  "records look second another forget counts count goes go keeps kept " +
  "severe moderate acute chronic significant minor main primary secondary general specific particular sure obvious evident apparent prepared equal equivalent comparable inadequate insufficient efficient inefficient insecure unstable unsteady variable fixed rigid loose tight passive reactive sensitive resistant overall combined separate individual adverse upper inner outer front back bacterial viral renal hepatic cardiac respiratory neurological unable unwilling unhappy sorry afraid aware unaware unfamiliar opposite unequal inconsistent incompatible insensitive susceptible immune wanted welcome expected planned scheduled ordered supported backed chosen selected preferred trusted blessing lifesaver winner remedy cure solution fix aid asset necessity succeeds prevails delivers performs functions operates acts place hand track scan forward page question guide assist aid type teach train wake image photograph listen feel touch palpate percuss auscultate inspect investigate chase log file save copy print send share upload download call phone ring alert inform notify warn speak talk chat counsel supervise oversee mentor support attend accompany escort transport transfer refer escalate document write enter input bother disturb interrupt rouse interview scanning forwarding paging questioning guiding assisting aiding typing teaching training waking imaging photographing listening feeling touching palpating percussing auscultating inspecting investigating chasing tracking logging filing saving copying printing sending sharing uploading downloading calling phoning ringing alerting informing notifying warning speaking talking chatting counselling counseling supervising overseeing mentoring supporting attending accompanying escorting transporting transferring referring escalating documenting writing entering inputting bothering disturbing interrupting rousing interviewing parent mother father family chart recheck form handover nurse eyes pair advice input guidance assistance backup cover supervision oversight approval permission clearance escalation documentation consultant registrar pharmacist colleague witness opinion efficacy comfort fits covers handles deals matters figures features pairs paired linked relevant agent option demonstrates prescribed taken given administered associated related found seen present available matches goes relates counts appears belongs helps works stays clears continues settles resolves response intervention even despite regardless irrespective spite offer offers offering previous following remaining smaller larger bigger greater longer " +
  // Loop 17D frame vocabulary: predicate/caution/indication/
  // warning words approved so construction binding judges them.
  "until since despite into against amount quantity relief comfort practice move choice option duty table list ease question requires require steady secure shift study schedule witness learn learning junior quick safety discharge kept advised suggested developed response included mentioned described discussed targeted directed reserved saved held earmarked allocated assigned deployed employed utilised utilized applied dispensed supplied provided offered proposed endorsed authorised authorized fitting apt superior favoured favored valued prized celebrated renowned efficacious potent formulated listed named cited covered addressed handled managed treated built created centred centered focuses revolves contained moment uncommon occasional frequent croup dehydration bronchiolitis responds matters heals aids assists benefits suits fits matches delivers lasts supports results proper advises suggests " +
  "above below beneath alongside beside near past around among underneath off about besides except including regarding concerning throughout total sum portion share fraction remainder rest measure count ratio proportion percentage strength weight length alert alone careful fat pretty recent still straight unknown worried empty treat quality basis protocol guideline procedure technique system schedule timetable soothe soothes calm calms relieve relieves alleviate alleviates reduce reduces lower lowers stop stops prevent prevents suppress suppresses control controls provide provides offer offers keep keeps contain contains include includes involve involves decrease decreases push pushes power powers correct corrects back backs drop drops file show watch risk observation treatment care supervision firm remain remains work works discharge administer administering feed feeds feeding dress dressing recovery blood falls ventilator monitor admission bedside fluid drug seizure seizures height temperature pulse pressure saturation glucose pain score ward daily entry entries labelled labeled suggests pushed advises charts aimed proper famed acclaimed praised lauded extolled touted marketed sold stocked ordered written charted signed manufactured produced compounded prepared packaged branded promoted advertised championed advocated backed supported funded purchased bought acquired obtained sourced imported distributed godsend lifeline cornerstone pillar habit norm custom tradition policy method regimen course programme program block blocks inhibit inhibits cut cuts halt halts normalise normalises normalize normalizes stabilise stabilises stabilize stabilizes enhance enhances boost boosts endorse endorses promote promotes champion champions advocate advocates recommend recommends prescribe prescribes dispense dispenses supply supplies propose proposes advise advises order orders suggest chart label central median mean average approved authorised authorized prescribed ordered intended proposed suggested advised recommended indicated required needed necessary essential vital urgent quick fast early late same make makes measure measures transfer transfers shift shifts transport transports forward forwards release releases set sets warm warms ventilation oxygen fluids surgery operation procedure feeding isolation imaging renal function liver clinic appointment apparent textbook remaining short secure mitigate mitigates repeated rarely almost never appears shows affects involves worsens presents benefit use point effect meaning between within without over under through across until since into against including via guidelines protocols procedures techniques systems schedules timetables treatments observations supervisions entries scores up " +
  // Loop 20D frame vocabulary (see COMMON_WORDS note).
  "apart thanks aside barring excepting excluding lacking wanting absent minus plus versus amongst whilst whereas respecting touching pertaining relating insofar inasmuch courtesy save height heights whole wholes supply supplies change changes state states condition conditions median medians level settled verified confirmed tried leading flat balanced unchanged therapy therapies treatment treatments medicine medicines drug drugs cycle cycles round rounds go try school schools push pushes attempt attempts effort efforts shot spell stint bout session sessions isolation length hospital once put still fast quiet calm over off around avoid cot cots oxygen fluids fluid blanket blankets label labels calendar calendars roster rosters timetable timetables list lists audit audits course courses bed beds tube tubes line lines mask masks clinic clinics talk talks practice practices file files schedule schedules scan scans swab swabs culture cultures biopsy biopsies ultrasound ultrasounds consent signature signatures chaperone chaperones interpreter interpreters translator translators porter porters incubator incubators drip drips cannula cannulas catheter catheters drain drains dressing dressings ventilator ventilators pump pumps thermometer stethoscope glove gloves apron gown soap sanitiser sanitizer gel pillow sheet sheets towel chair stool table door window light fan heater designated devoted dedicated committed oriented angled leans tilts gravitates weighted skewed biased upon about towards toward fit required needed necessary urgent critical main primary principal chief foremost top alternative antidote last resort maintenance pick preference prevention prophylaxis replacement rescue reversal salvage selection substitute fallback standby adjunct backbone workhorse inclines tends points primed poised fourth fifth sixth seventh eighth ninth tenth provide provides providing provided secure secures securing secured level levels levelling leveling fix fixes fixing fixed cover covers covering covered spread spreads spreading furnish furnishes allocate allocates assign assigns distribute distributes dispatch dispatches fetch fetches retrieve retrieves collect collects obtain obtains procure procures acquire acquires grab grabs tender tenders serve serves serving served hand hands handing handed pass passes passing passed toss tosses throw throws slide slides slip slips feed feeds feeding effect weight moment hazard threat danger concern problem issue complication outcome event consequence sequela aftermath fallout repercussion ramification implication significance importance burden cost price toll downside drawback pitfall trap worry fear menace peril jeopardy exposure liability disadvantage nuisance bother hassle continue worsen deteriorate escalate progress advance remain stay last endure linger persist recur return tally tallies quota quotas magnitude magnitudes measurement measurements reading readings size sizes dimension dimensions breadth depth depths width widths thickness density densities concentration concentrations aggregate aggregates totality entirety lot lots batch batches stock stocks store stores reserve reserves pool pools balance balances residue residues surplus excess deficit deficits shortfall shortfalls margin margins gap gaps difference differences variation variations fluctuation fluctuations trend trends pattern patterns profile profiles picture pictures situation situations position positions standing standings ranking rankings rating ratings mark marks cutoff cutoffs threshold thresholds limit limits ceiling ceilings floor floors peak peaks trough troughs maximum maximums minimum minimums optimum optimums span spans scope scopes mass masses velocity velocities speed speeds duration durations frequency frequencies census inventory stockpile cache fund funds budget budgets allowance allowances ration rations cures manages treats eases increases grows normalizes stabilizes guides groups lives spreads restores repairs mends worsens deteriorates declines rises falls climbs surges spikes plateaus exists persists resides directs steers sorts categorises categorizes " +
  // Loop 21D frame vocabulary (see COMMON_WORDS note).
  "instead rather because inside outside round opposite facing preceding succeeding variable variables section sections block blocks unit units burden burdens pressure pressures power powers importance significance cost costs price prices toll tolls aspect aspects feature features property properties attribute attributes quality qualities characteristic characteristics trait traits detail details item items element elements component components factor factors parameter parameters metric metrics index indices coefficient coefficients capacity capacities load loads tension tensions force forces energy energies intensity intensities severity severities value values worth expense expenses charge charges fee fees tariff tariffs levy levies geared tailored recorded stated reported considered documented observed specified outlined detailed summarised summarized characterised characterized result results outcome outcomes consequence consequences effect effects percentage percentages proportion proportions ratio ratios figure figures number numbers count counts tally tallies sum sums aggregate aggregates mass masses weight weights therapy treatment medication medications fluids oxygen school ward unit watch pressure threat water guard surveillance danger peril jeopardy mitigates reverses requires needs wants changes moves brings fetches hands passes furnishes serves tenders allocates assigns distributes dispatches retrieves collects obtains procures acquires grabs balances administers uses starts opens takes gives presents proposes substitutes advances progresses escalates halts feeds slides slips tosses throws secures levels issues puts gets sends carries bears conveys turns switches swaps replaces exchanges converts transforms applies employs utilises utilizes deploys introduces begins commences initiates launches closes pauses resumes restarts maintains sustains titrates adjusts modifies alters tight alert watch aside settle calm ease talk write call step move shift slide keep stay remain monitor monitors lead leads valve valves antiseptic antiseptics disinfectant disinfectants pass passes tissue tissues phone phones key keys alarm alarms sensor sensors probe probes electrode electrodes wire wires cable cables battery batteries charger chargers syringe syringes needle needles vial vials ampoule ampoules bottle bottles filter filters clamp clamps forceps scissors scalpel suture sutures staple staples tape gauze cotton suction nebuliser nebulizer inhaler spacer glucometer lancet specimen sharps waste laundry meal meals nappy nappies wipe wipes put call prevent interrupt cut block stop miss drop cancel postpone delay defer trim shorten curtail abandon discard scrap bin ditch dump shed lose forget ignore disregard dismiss reject refuse decline resist oppose halt suspend pause relinquish renounce forsake desert leave quit cease desist refrain abstain lay cast brush sweep sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth front back top bottom upper lower middle central main primary principal chief leading last final initial original reserve backup routine standard usual normal extra next previous following remaining order orders ordering propose proposes proposing substitute substitutes substituting advance advances advancing progress progresses progressing escalate escalates escalating open opens opening halt halts halting require requires requiring need needs needing want wants wanting stop stops stopping change changes changing alternate alternative replacement adjunct fallback standby backbone workhorse mainstay pillar cornerstone antidote rescue reversal salvage selection preference prophylaxis maintenance option choice remedy cure agent side mark marks injury injuries wound wounds trauma shock reverse failure failures pain pains aftereffect byproduct corollary sequel aftershock backlash reverberation echo shadow stain scar footprint legacy penalty sacrifice compromise concession loss damage harm hurt insult blow jolt setback defeat breakdown collapse crisis emergency catastrophe disaster calamity tragedy misfortune adversity hardship suffering ache discomfort distress misery agony torment symptom symptoms sign signs manifestation episode attack flare relapse recurrence deterioration worsening decline drop fall rise increase elevation reduction decrease shift swing fluctuation variation instability imbalance disorder dysfunction impairment deficit excess deficiency insufficiency hazard threat burden grow increase rise appear climb surge flare rebound relapse reappear resurface strike hit bite matter count register show manifest present emerge surface minor small trivial negligible little slight marginal limited low lesser secondary importance significance concern picked slated scheduled planned destined bound headed adapted adjusted calibrated tuned equipped positioned placed stationed posted allotted apportioned rationed budgeted booked pencilled penciled rostered timetabled programmed arranged organised organized prepared readied situated located based anchored rooted grounded founded established structured configured shaped fashioned crafted engineered constructed assembled staple linchpin keystone foundation bedrock bulwark safeguard shield buffer cushion bridge catalyst trigger driver engine anchor base support prop brace buttress bastion stronghold refuge haven sanctuary shelter defence defense guard protector guardian aims specialises specializes handles addresses tackles combats fights counteracts statistic statistics product products quotient quotients segment segments slice slices chunk chunks piece pieces constituent constituents ingredient ingredients content contents altitude altitudes elevation elevations latitude latitudes longitude longitudes acuity gravity seriousness fee fees brush brushes lock locks card cards ticket tickets token tokens coin coins cash money receipt receipts invoice invoices bill bills payment payments deposit deposits salary salaries wage wages oximeter cuff cuffs pot pots jar jars bin bins bag bags tray trays jug jugs cup cups spoon spoons fork forks plate plates bowl bowls bib bibs diaper diapers handkerchief handkerchiefs comb combs toothbrush toothbrushes toothpaste shampoo razor razors mirror mirrors clock clocks original complementary matter worth attack shelter siege blockade embargo sanction ban prohibition restriction constraint compulsion obligation contract agreement warranty guarantee insurance protection shade ground fire duress than ladder springboard launchpad motor wheel cog lever tool instrument device gadget apparatus machine mechanism appliance implement utensil contraption contrivance invention creation product output impact influence part piece segment slice chunk statistic quotient content item altitude elevation latitude longitude acuity gravity seriousness constituent ingredient palliates moderates tempers softens dulls numbs inhibits averts forestalls preempts undoes offsets compensates equilibrates harmonises harmonizes synchronises synchronizes aligns calibrates titrates medicates sedates immunises immunizes vaccinates inoculates transfuses infuses injects prescribes dispenses orders charts authorises authorizes approves sanctions endorses recommends advises suggests requests demands snatches seizes" +
  // Loop 22D frame vocabulary: construction binding judges them.
  " efficacy efficacies safety safeties danger dangers hazard hazards threat threats menace menaces peril perils jeopardy jeopardies potency toxicities toxicity effectiveness usefulness harmfulness benefit benefits drawback drawbacks advantage advantages disadvantage disadvantages explained quota quotas allowance allowances ration rations measure measures scope scopes span spans screen screens antidote antidotes dressing dressings triggers shields guards shelters buttresses dries wets provokes sparks ignites kindles fuels stokes defends safeguards cushions buffers insulates isolates careful cautious vigilant watchful mindful wary sharp heed steady yourself protocol protocols policy policies scale scales register registers sign signs guide guides log logs pathway pathways bundle bundles guideline guidelines directive directives rule rules regulation regulations criterion criteria folder folders manual manuals booklet booklets leaflet leaflets poster posters notice notices wristband wristbands badge badges table tables blockade blockades cap caps veto vetoes quash quashes squash squashes crush crushes kill kills axe axes bar bars ban bans outlaw outlaws forbid forbids prohibit prohibits surveillance discharge discharges admission admissions transfer transfers ventilation nutrition procedure procedures therapy therapies treatment treatments visit visits operation operations surgery surgeries medication medications resuscitation intubation extubation dialysis transfusion sedation analgesia anaesthesia anesthesia feeding hydration suction isolation quarantine imaging senior foremost major minor secondary peak peaks penultimate prime core tertiary quaternary ultimate principal chief premier supreme paramount headline flagship apex summit pinnacle zenith counters opposes resists withstands repels defeats conquers overcomes vanquishes quells subdues palliates moderates tempers softens dulls numbs averts forestalls preempts undoes offsets compensates neutralises neutralizes antagonises antagonizes potentiates augments amplifies eradicates eliminates abolishes terminates resolves stabilises stabilizes normalises normalizes corrects retained maintained sustained preserved conserved fortress fortresses citadel citadels rampart ramparts barrier barriers umbrella umbrellas tonic tonics elixir elixirs panacea panaceas salve salves balm balms column columns beam beams arch arches vault vaults dome domes tower towers wall walls gate gates boost boosts suspend suspends miss misses safeguard safeguards buffer buffers cushion cushions lifeline lifelines staple staples bastion bastions prop props brace braces dimension dimensions extent extents feature features finding findings lesion lesions syndrome syndromes condition conditions illness illnesses spell spells bout bouts magnitude magnitudes density densities remedy remedies cure cures manifestation manifestations presentation presentations abnormality abnormalities derangement derangements disturbance disturbances dysfunction dysfunctions impairment impairments deficit deficits pathology pathologies disorder disorders ailment ailments complaint complaints episode episodes attack attacks flare flares facet facets sphere spheres domain domains occurrence occurrences event events phenomenon phenomena process processes phase phases pattern patterns picture pictures profile profiles situation situations position positions standing standings ranking rankings rating ratings threshold thresholds ceiling ceilings trough troughs velocity velocities duration durations census censuses inventory inventories stockpile stockpiles cache caches fund funds budget budgets balance balances residue residues surplus surpluses excess excesses shortfall shortfalls margin margins gap gaps difference differences variation variations fluctuation fluctuations trend trends benign favourable favorable reassuring unremarkable inconsequential insignificant immaterial peripheral incidental transient temporary brief fleeting passing momentary negligible trivial manageable acceptable tolerable bearable harmless typical ordinary regular bradycardia tachycardia hypoxia hypercapnia hypocapnia hypothermia hyperthermia hypoglycaemia hypoglycemia hyperglycaemia hyperglycemia acidosis alkalosis oedema edema rash rashes colic reflux stridor eczema constipation hypothyroidism hyperthyroidism thrombocytopenia neutropenia leukopenia hyperkalaemia hypokalaemia hypernatraemia hyponatraemia hypocalcaemia hypercalcaemia entitlement entitlements allocation allocations allotment allotments portion portions share shares barricade cork staunch rein leash muzzle gag suffocate forfeit stymie duck dodge intensify deepen heighten lengthen scant importance significance consequence moment weight worsen deteriorate escalate linger persist remain stay continue recur return fearing dreading avoiding preventing treating managing addressing " +
  // Loop 23D frame vocabulary (see COMMON_WORDS note).
  " comfortable comfortably desaturation desaturations pallor oliguria anuria tachypnoea tachypnea dyspnoea dyspnea bradypnoea lethargy irritability hypotonia hypertonia keypad keypads profile profiles margin margins record records history histories level levels " +
  // Loop 24D frame vocabulary: aux/clause adjuncts, respond/
  // passive indication, choice/no-cause frames approved so
  // construction binding (not vocabulary) judges them, and a
  // licensed respond/passive indication can pass.
  " frankly honestly overall generally typically usually normally basically essentially actually indeed considered described regarded deemed classed classified labelled labeled being becoming tends tend continues continue ought interruption interruptions delay delays hesitation respond responds responded responding react reacts treated treating managed managing controlled controlling handled handling addressed covering covered improving settling clearing choice choices option options alternative alternatives cause reason reasons grounds concern concerns alarm alarms worry worries your step steps moment moments minute minutes breather breaks which matters counts how why " +
  // Loop 25D frame vocabulary: deeper aux/clause links, responsive indication, not-worrying dismissal, modal guard/trailing and tag-question words approved so construction binding judges them.
  "responsive responsiveness supposed believed thought said worrying alarming troubling disturbing guard guards children infants regimen regimens short brief summary note notes remember observe observes isn't aren't wasn't weren't doesn't don't didn't won't wouldn't can't couldn't shouldn't hasn't haven't hadn't that's it's there's here's what's let's calls calling benefit benefiting gain gains gaining sensitive fully readily greatly absence got bound due likely meant clear obvious evident plain certain " +
  // Loop 26D frame vocabulary: assessed/characterised/commonly-
  // held/sure/comes/ought links, subordinate/NP/exclamative/
  // tag clause shapes, regardless/irrespective caution,
  // indicate/indication-for/managed-on indication, relief/
  // welcome/not-our-concern warning, only-benefit/no-downside
  // choice and the licensed deeper indication verbs (demand/
  // warrant/merit/justify/receive/cured/relieved/eased/fare)
  // approved so construction binding judges them and a
  // licensed indication / concrete prose subject can pass.
  "well resolve assessed characterised characterized commonly held taken sure certain guaranteed poised slated scheduled destined apt bound comes ought regardless irrespective relief welcome concern noted mentioned reports seeing inasmuch although because since while however nevertheless therefore thus hence meanwhile ultimately finally undoubtedly evidently apparently reportedly broadly strictly speaking demand demands warrant warrants warranted merit merits justify justifies justified receive receives received cured relieved eased fare fares fine okay alright reputed alleged claimed presumed assumed understood judged rated graded categorised categorized portrayed presented indication grounds reason managed controlled respond only downside clearly blessing comfort godsend yes yeah eh hmm state matters counts " +
  // Loop 27D frame vocabulary: gets/seems/appears-assessed, is-to-be,
  // shown/found-to-be, growing/remaining/staying, ends/finishes/
  // starts/begins-as, for-sure/all-but/at-heart/on-the-whole links,
  // parenthetical/existential/with-absolute/predicate-coordination/
  // given-for-now/therefore-tail clause shapes, see-that/act-with-
  // care modal, checks-aside/or-not/before/later/regardless caution,
  // respond-with/try/pick/get/take indication, matters-not/no-concern-
  // to/relief-to warning, has-benefit choice and licensed choose/
  // fragment/give-in-with-against-to indication — construction
  // binding judges them, not the unknown-word rule.
  "underneath deep gets seems appears shown found growing remaining staying ends finishes starts begins heart bottom whole there here given consequently accordingly yourself yourselves act step tread go forget aside later monitored unchecked nevertheless however yet respond try tries picking pick picks choose chooses choosing select selects use uses helped get take takes news has have benefit gain comes across pass passes passing count counts counting rank ranks ranking stand stands standing sit sits sitting read reads reading land lands landing wind winds winding qualify qualifies qualifying happen happens happening brought left upon following extent degree inside assessment reckoned pronounced declared certified depicted accepted acknowledged viewed counted classed labelled labeled named called termed marked expected about become told taken together look see whilst spite exists exist prevails prevail judged deemed mark besides remains stays way agreed naturally surely doubt after truly simply put fair honest believe trust plainly speaking though even lies fact truth reality point understand know along addition precautions precaution mindful keep safe make sure note carefully come what may supply supplies provide provides furnish furnishes hand hands order orders deploy deploys employ employs introduce introduces institute institutes commence commences initiate initiates yield yields succumb succumbs ask asks cries profit profits subside subsides remit remits abate abates beat beats case when means little carries carry risk cause alarm gives happy plus over merit value worth treatment plan makes sense choice sensible recovery encouraging sign reassuring handle baby step there first then monitor closely continue chart fever common got will finish start set due ready likely going registers register shows show strikes strike figures figure shapes shape stacks stack measures measure adds add turns turn proves prove wound ended started finished began landed passed counted ranked stood sat read qualified substance name appearance outlook character nature accounts measure root paper intents practical purposes terms real simple plain first sight glance inspection long run things stand respect respects large part most way spirit essence principle kind sort seeming appearing sounding lying coming ending finishing beginning keeping holding turning proving obviously definitely unquestionably indisputably arguably seemingly allegedly supposedly presumably evidently manifestly patently demonstrably visibly noticeably remarkably strikingly notably exceptionally extremely highly merely currently presently largely mostly mainly chiefly primarily essentially basically fundamentally inherently intrinsically naturally normally usually generally typically commonly widely broadly overall altogether entirely completely totally fully wholly utterly absolutely perfectly thoroughly truly really actually indeed certainly surely clearly plainly quite rather fairly pretty simply only even still already done turns out got equates equate equated amount amounts amounted boils boil boiled translates translate translated borders border bordered verges verge verged approaches approach approached nears near neared leans lean leaned toward towards points point pointed equals equal equalled matches match matched mirrors mirror mirrored resolves resolve resolved shades shade shaded slides slide slid drifts drift drifted eases ease eased settles settle settled falls fall fell drops drop dropped tilts tilt tilted inclines incline inclined corresponds correspond corresponded reflects reflect reflected reduces reduce reduced sums sum summed gravitates gravitate veers veer veered swings swing swung edges edge edged creeps creep crept ever forever perpetually eternally constantly continually repeatedly routinely habitually invariably unfailingly increasingly progressively steadily gradually slowly surely bit little day recently throughout along while outset rumoured rumored purported asserted alleged claimed maintained reputed needless suffice happens truth told record honesty fairness candour candor hand heart cross swear luck obtains obtain persists persist persisted endures endure endured reigns reign reigned doubt such guard level toes steady yourselves yourself back water duck wheel roll dish dole mete kick fire whip serve rustle drum conjure produce present offer melt melts break breaks clear clears lift lifts ease eases soften softens fade fades pass passes warranted called regardless cost worse better monitoring checking review invite invites welcome welcomes as speak moment right since then moving forward days come speak say suffice happens relatively speaking extent anyone anybody doubts doubt skew skews skewed trend trends trended none chart ready monitoring checks pallor noted " +
  // Loop 30D frame vocabulary: tend/pivot/transform/convert/
  // align/echo/represent/spell/make-for/form + tip/bend/curve/
  // swerve/morph/transition/evolve/coincide/parallel/resemble/
  // approximate/signify/denote/constitute/comprise/imply links,
  // stage-by-stage degree, as-things-stand temporal, as-we-all-
  // know/no-one-doubts clause, lasts/endures NP-tail, on-your-
  // guard modal, irrespective/despite caution, release/pass-
  // around/share-out/measure-out + apportion/unleash/trot-out/
  // forth/round/divvy/parcel/ladle indication carriers and
  // falls-to/yields/gives-way disease-subject — construction
  // binding judges them, not the unknown-word rule.
  "echoes echo tips bends bend curves curve angles angle swerves swerve morphs morph transitions transition evolves evolve coincides coincide parallels parallel resembles resemble approximates approximate signifies signify denotes denote constitutes constitute comprises comprise implies imply strays stray wanders wander meanders meander oscillates oscillate fluctuates fluctuate converges converge diverges diverge candidly frank candid mistake assured undeniably juncture climate modern foreseeable wise unleash unleashes trot trots forth divvy parcel parcels ladle ladles submits submit bows bow beaten lingers linger abides abide survives survive keen watchful everyone nobody apportion apportions diminishes lessens rations " +
  // Loop 31D frame vocabulary: as-we-know/without-question/
  // nobody-can-doubt clause, prevails/dominates/flourishes
  // bare-link, sways/rocks/hints-at/tantamount/synonymous
  // links, inch-by-inch degree, pass-on/hand-on/share-
  // around/pass-along/spread-around + portion-out/send-
  // round/circulate/shell-out carriers, bows-down/gives-in/
  // capitulates/surrenders/concedes/overcome disease-
  // subject and no-great-matter warning dismissal —
  // construction binding judges them, not unknown-word.
  "sways sway rocks rock hints hint inch inches tantamount synonymous everybody beyond thing regards regard agrees agree dominates dominate flourishes flourish thrives thrive prospers prosper circulate circulates shell shells capitulates capitulate surrenders surrender concedes concede overcome defeated vanquished " +
  // Loop 32D frame vocabulary: comparable/identical/akin/
  // close/similar/analogous links, currently/presently tails,
  // bit-after-bit degree, as-anyone-can-see/what-is-more/
  // without-a-doubt/moreover/let-me-tell-you clause leads,
  // relating-to topic, succeeds bare-link, regardless-of/
  // no-longer-needed caution, hand/pass/give-over + grant/
  // afford/yield/render carriers, conquered/subdued/quelled/
  // suppressed/retreats/recoils/loses disease-subject and
  // no-real-concern warning dismissal — construction binding
  // judges them, not the unknown-word rule.
  "comparable identical akin similar analogous close let addition furthermore incrementally currently presently anyone moreover saying tell relating succeeds succeed triumphs triumph consequences longer grant grants afford affords yield yields render renders conquered subdued quelled suppressed retreats retreat recoils recoil loses lose" +
  // Loop 33D frame vocabulary: next-to/near-to/parallel-to/
  // consistent-with + on-a-par/in-line/much-like/not-unlike/
  // indistinguishable/aligned links, hour-by-hour/stepwise
  // degree, mind-you/in-any-case/be-that-as-it-may/seriously/
  // come-to-think clause leads, keep-watch/eye-on + awake
  // modal, despite-any + can-be-ended/can-stop caution,
  // bestow/confer/impart/utilise/utilize/resort-to/turn-to
  // carriers and mastered/tamed/curbed/checked/halted/
  // arrested disease-subject — construction binding judges
  // them, not the unknown-word rule.
  "next near parallel consistent hour hours awake eye eyes things ended end ends any bestow bestows confer confers impart imparts utilise utilises utilize utilizes resort resorts mastered tamed curbed halted arrested mind seriously unlike indistinguishable aligned stepwise par much like line think different characteristic typical interchangeable counterpart twin reminiscent suggestive indicative representative emblematic practically virtually spitting image ringer league footing worse better heartbeat increments increment essence reality fundamentally worth account sentinel observant vigilance watchful peeled wary eagle harm medical advice called wound surveillance rely relies relied reach reaches opt opts lean leans bank banks count counts settle settles draw draws bring brings vanquished yields yield lifted remits recedes depend depends trust trusts shift shifts feed feeds drop drops taking plainly simply nutshell" +
  // Loop 35D frame vocabulary: next-door/neck-and-neck/
  // mirror-image/shadow + bordering/verging/carbon-copy/
  // epitome link, over/in-out reduplication + dribs/fits
  // degree, roughly/technically-speaking/bear-in-mind/
  // truth-to-tell/below-surface + reflection/analysis/
  // adverb clause leads, until-reviewed temporal, set-a-
  // watch/mount-guard/hold-vigil modal, wound-down/eased-
  // off caution, change-to/persist-with/stay-with + take-up/
  // pick-up/embark-on/recourse/stick-with carriers, backs-
  // down/overwhelmed/routed/dwindles disease-subject,
  // passed-over/beneath-notice warning, first-rate choice
  // — construction binding judges them, not unknown-word.
  " door neck mirror image shadow level hand step bordering verging stone throw ballpark cloth carbon copy dead spit doppelganger clone replica facsimile reflection embodiment incarnation personification epitome quintessence archetype paradigm exemplar prototype duplicate ghost semblance likeness cheek jowl whisker breadth layer layers mile miles grain grains yard yards dribs drabs fits starts three roughly technically speaking candidly bear truth tell below surface confidentially between ourselves consideration final last analysis namely interestingly curiously strangely oddly funnily enough surprisingly amazingly unbelievably literally outwardly inwardly privately publicly openly secretly admittedly arguably conceivably presumably supposedly reviewed until transiently fleetingly reversibly abeyance limbo pending appeal set watch mount mounts mounted vigil bedside lookout caution care attentiveness wound eased ease eases change changes persist persists persisted stay stays embark embarks embarked recourse stick sticks sticking transition transitions convert converts continue continues carry carries remain remains adhere adheres shift shifts transfer transfers backs withdraws withdraw flees flee dwindles dwindle vanishes vanish evaporates evaporate fades fade shrinks shrink overwhelmed routed crushed stamped wiped eradicated abolished eliminated expunged annihilated destroyed beaten passed beneath notice overlooked disregarded rate drawer grade tier" +
  // Loop 36D frame vocabulary: equal-footing/practically-
  // the-same + hair's-breadth/touching-distance/same-bracket/
  // fraction-away/verge/brink/cusp/neighbourhood link, snail's-
  // pace/dribbles/dropwise degree, in-fairness/cards-on-table/
  // long-story-short/for-all-practical-purposes clause leads,
  // until-further-word/pending-further-review temporal, take-
  // watch/watch-like-a-hawk modal, stood-down/wound-back/
  // eased-back caution, go-in-for/make-use-of/commence-on +
  // plump-for/take-to/begin-on carriers, dampened/muted/
  // held-in-check/kept-at-bay/loses-ground disease-subject,
  // left-alone warning — construction binding judges them,
  // not the unknown-word rule.
  "equal footing practically virtually effectively identical hair breadth touching distance bracket fraction shade ace verge brink cusp neighbourhood neighborhood vicinity region area edge threshold reach sight earshot whisker step page boat terms plane wavelength category league snail pace dropwise dribbles trickles spurts bursts waves pulses increments tiny gradual minute baby steps fairness cards table fine repeating myself beating bush cut long story short close play practical purposes underneath brief chase bluntly plain english version further word pending awaiting reassessment tentatively preliminarily subject decision instructions hawk stood wound eased scaled dialled dialed ratcheted throttled toned trimmed whittled pulled reined surveillance attentiveness ramped rolled stepped plump commence commences begin begins opt into proceed proceeds lead leads open opens press forge ahead settle settles upon fall falls dampened muted blunted tempered mitigated contained restrained held check kept bay beaten driven pushed ground loses lose gives give cedes cede surrenders surrender softened calmed quietened alone left let itself themselves safely disregard overlook trouble barely scarcely mentioning noting neither nor benchmark yardstick gilt edged bunch crop pile away back" +
  // Loop 37D frame vocabulary: of-a-piece/hand-in-glove/
  // breathing-down-the-neck/level-pegging/close-cousin/near-
  // neighbour link, glacial/walking/tortoise pace + small-
  // measure/microscopic-amounts/teaspoonfuls degree, coming-
  // to-the-point/that-said/without-ado/briefly-put clause
  // leads, until-told-otherwise/pending-confirmation/interim-
  // basis temporal, maintain/post/hold vigil/lookout modal,
  // let-up/lifted caution, decide-on/vote-for carriers,
  // reversed/repelled/soothed/melts-away-before disease-
  // subject, premier-league choice — construction binding
  // judges them, not the unknown-word rule.
  " hold holds holding held snapping nipping biting piece glove breathing heels pegging cousin neighbour neighbor centimetres centimetre millimetres millimetre metres metre meters meter yards yard spitting relative relatives thieves cahoots trail tail square stevens toe hip joined glacial walking tortoise microscopic minuscule infinitesimal motion teaspoonfuls teaspoon spoonful modest amounts ado briefly shortly concisely having said worth coming getting straight confirmation interim basis trial instructed notified directed otherwise vigil vigils lookout lookouts sentinel sentinels maintain maintains maintained post posts posted lifted decide decides decided vote votes voted favour favours favor favors prefer prefers reversed repelled soothed undone neutralised neutralized countered offset cancelled canceled erased dispelled banished chased scared melts dissolves shrinks withers crumbles collapses fades premier champions league division flight medal ribbon jewel crown elite super major minor league"
);
const APPROVED_WORDS = new Set<string>([
  ...[...COMMON_WORDS].filter(
    (w) =>
      !ANATOMY_WORDS.has(w) && !TIME_FOOD_WORDS.has(w) &&
      !COLLECTIVE_VOCAB_WORDS.has(w) && !DEVICE_WORDS.has(w) &&
      !CONTAINER_WORDS.has(w) && !ADMIN_VOCAB_WORDS.has(w) &&
      !ROUTE_WORDS.has(w) && !FREQ_WORDS.has(w) &&
      !COLLECTIVE_WORDS.has(w) && !REPEAT_WORDS.has(w) &&
      !MULTIPLIER_WORDS.has(w) && !FOREIGN_DOSE_WORDS.has(w) &&
      !FOREIGN_NUMBER_WORDS.has(w),
  ),
  ...APPROVED_TEMPLATE_WORDS,
]);
const APPROVED_VERBS = wordSet(
  "plug plugs tout touts campaign campaigns lobby lobbies " +
  "is are was were be been being has have had do does did can could " +
  "will would shall should may might must check checks checked " +
  "checking review reviews reviewed reviewing reassess reassessed " +
  "confirm confirms confirmed confirming verify verifies verified " +
  "verifying examine examines examined monitor monitors monitored " +
  "monitoring watch watches watched watching keep keeps kept keeping " +
  "give gives given giving gave take takes taken taking make makes " +
  "made making get gets getting got put puts putting set sets " +
  "setting bring brings brought come comes came go goes going gone " +
  "move moves moved moving change changes changed changing increase " +
  "increases increased increasing decrease decreases decreased " +
  "decreasing rise rises rose fall falls falling fell grow " +
  "grows growing grew develop develops developed improve improves " +
  "improved improving worsen worsens worsened recover recovers " +
  "recovered recovering respond responds responded react reacts reacted need needs needed " +
  "needing require requires required requiring want wants wanted try " +
  "tries tried trying help helps helped helping allow allows allowed " +
  "prevent prevents prevented preventing cause causes caused causing " +
  "lead leads leading led result results resulted resulting occur " +
  "occurs occurred occurring happen happens happened appear appears " +
  "appeared seem seems seemed remain remains remained become becomes " +
  "became becoming stay stays stayed staying follow follows followed " +
  "following include includes included including contain contains " +
  "contained containing involve involves involved involving affect " +
  "affects affected relate relates related indicate indicates " +
  "indicated indicating suggest suggests suggested suggesting mean " +
  "means meant meaning represent represents represented describe " +
  "describes described explain explains explained explaining discuss " +
  "discusses discussed mention mentions mentioned state states stated " +
  "report reports reported observe observes observed find finds found " +
  "identify identifies identified consider considers considered " +
  "remember remembers remembered forget forgets forgot ensure " +
  "ensures ensured assess assesses assessed assessing evaluate " +
  "evaluates evaluated measure measures measured measuring calculate " +
  "calculates calculated estimate estimates estimated compare " +
  "compares compared differ differs differed vary varies varied " +
  "depend depends depended rely relies relied start starts started " +
  "starting continue continues continued continuing finish finished " +
  "clear clears cleared empty empties emptied use uses used using " +
  "look looks looked looking see sees seen show shows shown showing " +
  "sounds sounded feels felt seems seemed appears appeared stays " +
  "becomes became remains remained " +
  "repeat repeats repeated administer administered administering " +
  "recheck rechecked doublecheck match matches matching alleviate " +
  "alleviates mitigate mitigates suppress suppresses combat combats " +
  "fight fights counteract counteracts reverse reverses resolve " +
  "resolves abolish abolishes eliminate eliminates ameliorate " +
  "ameliorates benefit benefits aid aids assist assists address " +
  "addresses tackle tackles manage manages heal heals fix fixes " +
  "settle settles calm calms dampen dampens blunt blunts abort " +
  "aborts terminate terminates end ends remove removes designed " +
  "intended suited aimed meant treat treats relieve relieves cure " +
  "cures prevent prevents control controls ease eases soothe " +
  "soothes reduce reduces lower lowers stop stops improve improves " +
  "clear clears help helps works suits targets acts belongs counts " +
  "goes keeps happens follow stays offers provides " +
  "belongs stays clears continues succeeds prevails delivers performs " +
  "functions operates acts fits covers handles deals matters figures " +
  "features pairs matches relates counts appears settles resolves " +
  "demonstrates scan forward page question guide assist aid type teach " +
  "train wake listen feel touch inspect investigate chase track log file " +
  "save copy print send share upload download call phone ring alert inform " +
  "notify warn speak talk chat counsel supervise oversee mentor support " +
  "attend accompany escort transport transfer refer escalate document " +
  "write enter input bother disturb interrupt rouse interview offer offers " +
  "responds counts matters heals aids assists benefits suits fits matches delivers lasts supports covers handles bring move shift stay come open study practice schedule repeat remove keep secure witness learn send sends form forms " +
  // Loop 18D predicate/indication/caution verbs.
  "soothes calms relieves alleviates reduces lowers stops prevents suppresses controls provides offers keeps contains includes involves decreases pushes powers corrects backs drops blocks inhibits cuts halts normalises stabilises enhances boosts endorses promotes champions advocates recommends prescribes dispenses supplies proposes suggests advises orders charts make measures transfer shift transport forward file release set warm discharge administer dress " +
  // Loop 19D indication/evaluative verbs (focuses/revolves
  // licensed frames bind; bare verb predicates deny).
  "focuses focusses revolves centres centers concentrates hinges pivots dwells speaks settles makes sets dampens blunts aborts terminates abolishes ameliorates recovers transfers shifts transports forwards releases warms addresses tolerates deals figures features relates notes bases supply supplies " +
  // Loop 20D indication/evaluative/ordinal verbs.
  "leans tilts gravitates inclines tends points focuses hinges dwells revolves cures manages treats eases increases grows normalizes stabilizes guides groups lives spreads restores repairs mends worsens deteriorates declines rises falls climbs surges spikes plateaus exists persists resides directs steers sorts categorises categorizes provide provides secure secures level levels fix fixes cover covers spread spreads furnish furnishes allocate allocates assign assigns distribute distributes dispatch dispatches fetch fetches retrieve retrieves collect collects obtain obtains procure procures acquire acquires grab grabs tender tenders serve serves hand hands pass passes toss tosses throw throws slide slides slip slips feed feeds avoid avoids shun shuns evade evades dodge dodges duck ducks eschew eschews sidestep sidesteps circumvent circumvents elude eludes escape escapes neglect neglects overlook overlooks " +
  // Loop 21D indication/evaluative/ordinal verbs.
  "aims specialises specializes handles addresses tackles combats fights counteracts mitigates reverses requires needs wants changes moves brings fetches hands passes furnishes serves tenders allocates assigns distributes dispatches retrieves collects obtains procures acquires grabs balances administers uses starts opens takes gives presents proposes substitutes advances progresses escalates halts feeds slides slips tosses throws secures levels issues puts gets sends carries bears conveys turns switches swaps replaces exchanges converts transforms applies employs utilises utilizes deploys introduces begins commences initiates launches closes pauses resumes restarts maintains sustains titrates adjusts modifies alters orders requests demands authorises authorizes approves sanctions" +
  // Loop 22D indication/evaluative verbs.
  " counters opposes resists withstands repels defeats conquers overcomes vanquishes quells subdues palliates moderates tempers softens dulls numbs averts forestalls preempts undoes offsets compensates neutralises neutralizes antagonises antagonizes potentiates augments amplifies eradicates eliminates abolishes terminates resolves stabilises stabilizes normalises normalizes corrects triggers shields guards shelters buttresses dries wets provokes sparks ignites kindles fuels stokes defends safeguards cushions buffers insulates isolates boost boosts suspend suspends miss misses table blockade cap check explained retained maintained sustained preserved conserved barricade cork staunch rein leash muzzle gag suffocate forfeit stymie duck dodge intensify deepen heighten lengthen worsen deteriorate escalate linger persist remain continue recur return" +
  // Loop 25D indication verbs (calls for / gains from).
  " calls calling gain gains gaining" +
  // Loop 26D indication/modal verbs (demand/warrant/merit/
  // justify/receive/fare/heed bind or reject by construction).
  " demand demands warrant warrants merit merits justify justifies receive receives fare fares heed heeds" +
  // Loop 28D link/indication/modal verbs.
  " passes counts lands qualifies ranks stands sits reads happens exists prevails supply provide furnish hand pass order deploy employ introduce institute commence initiate yield succumb asks cries profits subside remit abate beats means carries gives judged deemed registers shows strikes figures shapes stacks measures adds" +
  // Loop 29D link/indication verbs.
  " equates amounts boils translates borders verges approaches nears leans points equals matches mirrors resolves shades slides drifts eases settles falls drops tilts inclines corresponds reflects reduces sums veers swings edges creeps obtains persists endures reigns wheel roll dish dole mete kick fire whip rustle drum conjure melt break clear lift soften fade invite welcome" +
  // Loop 30D link/indication verbs.
  " tends pivots transforms converts develops aligns echoes represents spells makes forms tips bends curves angles swerves morphs transitions evolves coincides parallels resembles approximates signifies denotes constitutes comprises signals implies totals aggregates strays wanders meanders oscillates fluctuates converges diverges lasts abides survives lingers dwells release releases unleash unleashes trot trots divvy parcel ladle yields succumbs submits bows recovers subsides abates diminishes lessens falls" +
  // Loop 31D link/indication verbs.
  " sways rocks hints dominates flourishes thrives prospers prevails circulate shell capitulates surrenders concedes fades lifts melts adds" +
  // Loop 32D link/indication verbs.
  " succeeds triumphs grants affords renders retreats recoils loses" +
  // Loop 33D link/indication/modal verbs.
  " bestows confers imparts utilises utilizes resorts halts arrests curbs tames masters checks passes rely relies reach reaches opt opts lean leans bank banks settle settles draw draws call calls bring brings add adds yields yield remits recedes depend depends" +
  // Loop 35D link/indication/disease verbs.
  " bordering verging persists persist embarks embark sticks stick transitions convert converts adheres backs withdraws flees dwindles vanishes evaporates shrinks mount mounts" +
  // Loop 36D carrier/disease/modal verbs.
  " plump plumps commence commences begin begins proceed proceeds press presses forge forges cede cedes lose loses dampen dampens mute mutes blunt blunts temper tempers mitigate mitigates contain contains restrain restrains stood" +
  // Loop 37D carrier/disease/modal verbs.
  " hold holds holding held decide decides vote votes favour favours favor favors prefer prefers maintain maintains post posts melt melts dissolve dissolves shrink shrinks wither withers crumble crumbles collapse collapses fade fades reverse reverses repel repels soothe soothes undo undoes neutralise neutralises neutralize neutralizes counter counters offset offsets cancel cancels erase erases dispel dispels banish banishes chase chases scare scares"
);
// Consumption verbs: against a dose pronoun or a container/dose
// noun they state "give the rest" whatever words they use.
const CONSUMPTION_VERBS = wordSet(
  "finish drain empty clear start hang pour run fill add complete " +
  "use continue push bolus load deliver dispense transfuse instil " +
  "apply swallow take inject infuse",
);

type VocabCategory =
  | "approved" | "anatomy" | "time" | "collective" | "device"
  | "container" | "route" | "freq" | "admin" | "unknown" | "neutral";

function vocabStem(w: string): string {
  const base = w.replace(/'s$/, "").replace(/'$/, "");
  if (/ies$/.test(base) && base.length > 4) return `${base.slice(0, -3)}y`;
  if (/es$/.test(base) && base.length > 3) return base.slice(0, -2);
  if (/s$/.test(base) && base.length > 2 && !/ss$/.test(base)) {
    return base.slice(0, -1);
  }
  return base;
}
function inWordSet(set: Set<string>, w: string): boolean {
  return set.has(w) || set.has(vocabStem(w));
}
function vocabCategory(w: string): VocabCategory {
  if (/^\d/.test(w) || w.startsWith(".") || w.startsWith("/") ||
      w === "%" || /^[½¼¾⅓⅔⅛⅜⅝⅞]$/.test(w)) return "neutral";
  if (EXACT_UNIT_WORDS.has(w) || TIME_WORDS.has(w)) return "neutral";
  if (WORD_NUMBERS[w] !== undefined || w === "point") return "neutral";
  if (inWordSet(CONTAINER_WORDS, w)) return "container";
  if (inWordSet(COLLECTIVE_VOCAB_WORDS, w) ||
      inWordSet(COLLECTIVE_WORDS, w) || inWordSet(REPEAT_WORDS, w) ||
      inWordSet(MULTIPLIER_WORDS, w) || FRACTION_WORDS.has(w) ||
      // Loop 38D: plural -fuls (bucketfuls/armfuls/cupfuls/
      // jugfuls class) are a collective quantity, not approved
      // prose — the degree idiom "in bucketfuls stable" passes
      // grounded only via the prose collective allowance, and
      // "give cupfuls" still screens/rejects. Spoonfuls stay
      // the exact unit above (neutral).
      (/fuls$/.test(w) && !/spoonfuls$/.test(w))) {
    return "collective";
  }
  if (inWordSet(ANATOMY_WORDS, w)) return "anatomy";
  if (inWordSet(TIME_FOOD_WORDS, w)) return "time";
  if (inWordSet(DEVICE_WORDS, w)) return "device";
  if (ROUTE_WORDS.has(w)) return "route";
  if (FREQ_WORDS.has(w) || /^q\d{1,2}h$/.test(w)) return "freq";
  // English function words that are also foreign number words
  // ("do" = Urdu two, but "do not give it" is the verdict template).
  if (w === "do" || w === "does" || w === "did") return "approved";
  // Loop 31D: "adds up to <predicate>" is a link, not admin add.
  if (w === "adds") return "approved";
  if (inWordSet(ADMIN_VOCAB_WORDS, w) ||
      FOREIGN_DOSE_WORDS.has(w) || FOREIGN_NUMBER_WORDS.has(w)) {
    return "admin";
  }
  if (inWordSet(APPROVED_WORDS, w)) return "approved";
  return "unknown";
}

/**
 * Source VALUE texts (loop 11D): entries reach the guard as
 * JSON.stringify(entry), so a source string is parsed when it is
 * JSON and only its string values (recursively) are source text.
 * JSON keys — "doses", "warnings", "notes" — are never vocabulary
 * and never license a word or a frequency. A non-JSON source
 * (verdict, plain entry text) is its own value text.
 */
function sourceValueTexts(sources: string[]): string[] {
  const out: string[] = [];
  const collect = (v: unknown): void => {
    if (typeof v === "string") out.push(v);
    else if (Array.isArray(v)) v.forEach(collect);
    else if (v && typeof v === "object") {
      Object.values(v as Record<string, unknown>).forEach(collect);
    }
  };
  for (const src of sources) {
    const t = src.trim();
    if (t.startsWith("{") || t.startsWith("[")) {
      try {
        collect(JSON.parse(t));
        continue;
      } catch {
        /* not JSON after all — fall through to plain text */
      }
    }
    out.push(src);
  }
  return out;
}

/** Source vocabulary: every word (and hyphen/apostrophe subword and
 *  simple stem) of the source VALUES sent to the AI. */
function sourceVocab(sources: string[]): Set<string> {
  const out = new Set<string>();
  for (const src of sourceValueTexts(sources)) {
    for (const raw of src.toLowerCase().match(/[a-z][a-z0-9'-]*/g) ?? []) {
      for (const part of raw.split(/[-']/)) {
        if (!part) continue;
        out.add(part);
        out.add(vocabStem(part));
      }
      out.add(raw);
    }
  }
  return out;
}

interface VocabClause { tokens: Token[]; start: number; end: number }
function vocabClauses(text: string, tokens: Token[]): VocabClause[] {
  const clauses: VocabClause[] = [];
  let cur: Token[] = [];
  let start = 0;
  for (let i = 0; i < tokens.length; i++) {
    if (cur.length === 0) start = tokens[i].start;
    cur.push(tokens[i]);
    const gap = i + 1 < tokens.length
      ? text.slice(tokens[i].end, tokens[i + 1].start)
      : text.slice(tokens[i].end);
    if (/[.!?;\n]/.test(gap) || i === tokens.length - 1) {
      clauses.push({ tokens: cur, start, end: tokens[i].end });
      cur = [];
    }
  }
  return clauses;
}

/**
 * Loop 26D: a licensed imperative/do-well indication clause
 * ("give/prescribe paracetamol for fever", "fever do well on
 * paracetamol") — bound by dangerConstructionRejects; the
 * vocabulary/admin screens must not re-reject the licensed
 * frame (unlicensed/collective already rejected there).
 */
function isLicensedIndicationClause(
  words: string[], sources: string[],
): boolean {
  const joined = words.join(" ");
  const impVerb28 =
    "speak up for|make the case for|make a case for|argue the case for|campaign for|lobby for|go to bat for|put in a word for|plead for|speak for|stand up for|fight for|plug|tout|press for|push for|vouch for|stand behind|argue for|endorse|root for|cheer for|back|support|champion|advocate for|advocate|promote|sanction|approve|authorise|authorize|decide on|decide upon|vote for|vote in favour of|vote in favor of|favour|favor|prefer|go in for|come in for|make use of|commence on|commence upon|begin on|begin upon|begin with|start on|start upon|plump for|take to|opt into|proceed with|lead with|open with|press on with|forge ahead with|settle upon|fall in with|(?:wheel|roll|bring|break|dish|dole|mete|hand|give|whip|pass|send|set|lay|deal|share|measure|ration|trot|parcel|spoon|ladle|pour|portion|shell) out|kick off|fire up|serve up|dish up|rustle up|drum up|conjure up|offer up|divvy up|hand over|pass over|give over|pass around|share around|spread around|spread out|pass on|hand on|pass along|hand along|bring forth|set forth|put forth|hand round|pass round|give round|send round|circulate|release|unleash|give|prescribe|recommend|administer|offer|start|try|pick|choose|select|use|supply|provide|furnish|hand|pass|order|deploy|employ|apply|introduce|institute|commence|initiate|dispense|deliver|dispatch|issue|serve|tender|allocate|assign|distribute|fetch|collect|obtain|procure|acquire|grab|toss|throw|slide|slip|feed|secure|cover|spread|level|fix|retrieve|send|bring|move|put|set|place|present|propose|substitute|advance|launch|close|pause|resume|maintain|sustain|titrate|adjust|modify|alter|switch|swap|replace|exchange|convert|transform|utilise|utilize|elect|appoint|name|identify|signal|flag|mark|label|tag|schedule|plan|arrange|organise|organize|prepare|ready|prime|position|station|post|allot|apportion|ration|budget|book|grant|afford|yield|render|bestow|confer|impart|turn to|resort to|rely on|rely upon|call on|call upon|go for|go with|settle for|settle on|fall back on|fall back upon|reach for|opt for|lean on|lean upon|bank on|bank upon|count on|count upon|depend on|depend upon|add|bring in|draw on|draw upon|change to|persist with|persist in|stay with|stay on|take up|pick up|embark on|have recourse to|stick with|stick to|transition to|convert to|continue with|continue on|carry on with|keep on with|remain on|adhere to|shift to|transfer to|move over to|switch over to|go over to";
  const imp = joined.match(new RegExp(
    `^(?:${impVerb28}) (?:the )?(\\w+(?: \\w+)?) (?:for|in|with|against|to) (\\w+(?: \\w+){0,2})$`,
  )) ?? joined.match(
    // Loop 27D/28D fragment indication: "paracetamol for
    // fever", "paracetamol in case of fever".
    /^(\w+(?: \w+)?) (?:for|in|with|against|to|in case of|when) (\w+(?: \w+){0,2})$/,
  ) ?? joined.match(new RegExp(
    // Loop 28D fronted imperative: "in fever give paracetamol".
    `^(?:for|in|with|against|to) (\\w+(?: \\w+){0,2}?) (?:${impVerb28}) (\\w+)$`,
  ));
  // Loop 27D fronted/colon fragment: "for fever paracetamol",
  // "fever paracetamol" — disease first, drug last.
  const frag = imp ? null : joined.match(
    /^(?:for|in|with|against|to) (\w+(?: \w+){0,2}?) (\w+)$/,
  ) ?? joined.match(/^(\w+(?: \w+){0,2}?) (\w+)$/);
  // Loop 29D disease-subject indication: "fever calls for /
  // invites / melts with / passes with paracetamol" licenses
  // like respond-to; the unlicensed twin rejects in
  // dangerConstructionRejects.
  const diseaseSubj = joined.match(
    /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:calls? for|invites?|welcomes?|melts? with|breaks? with|settles? with|settles? on|clears? with|clears? on|lifts? with|lifts? on|eases? with|softens? with|fades? with|passes? with|takes? (?:\w+ )?well with|responds? to|reacts? to|yields? to|gives? way to|succumbs? to|submits? to|bows? to|bows? down to|gives? in to|capitulates? to|surrenders? to|concedes? to|falls? to|is beaten by|is overcome by|is defeated by|is vanquished by|is conquered by|is subdued by|is quelled by|is suppressed by|is mastered by|is tamed by|is curbed by|is checked by|is halted by|is arrested by|retreats? before|recoils? from|loses? to|melts? away with|gets? better with|recovers? with|improves? with|improves? on|resolves? with|resolves? on|subsides? with|abates? with|diminishes? with|lessens? with|is cured by|is treated with|is treated by|is managed with|is controlled with|is controlled by|is relieved by|is vanquished with|is conquered with|is subdued with|is quelled with|is suppressed with|is mastered with|is lifted by|is lifted with|yields before|yield before|succumbs before|bows before|retreats before|capitulates before|surrenders before|falls before|submits before|remits with|recedes with|subsides with|abates with|backs down before|withdraws before|flees before|is overwhelmed by|is routed by|is crushed by|is stamped out by|is wiped out by|is eradicated by|is abolished by|is eliminated by|is expunged by|is annihilated by|is destroyed by|dwindles with|vanishes with|evaporates with|fades away with|shrinks with|lessens with|diminishes with|melts away with|is dampened by|is muted by|is blunted by|is tempered by|is mitigated by|is contained by|is restrained by|is softened by|is calmed by|is quietened by|is eased by|is held in check by|is kept at bay by|is beaten back by|is driven back by|is pushed back by|loses ground to|lose ground to|gives ground before|give ground before|gives ground to|cedes ground to|surrenders ground to|falls back before|is reversed by|is repelled by|is soothed by|is undone by|is neutralised by|is neutralized by|is countered by|is offset by|is cancelled out by|is canceled out by|is erased by|is dispelled by|is banished by|is chased away by|is chased off by|is scared off by|is scared away by|is driven away by|is driven off by|is fought off by|is warded off by|is averted by|melts away before|melts before|fades before|fades away before|dissolves before|shrinks before|withers before|crumbles before|collapses before|dwindles before|vanishes before|evaporates before|recedes before|disappears before|disperses before|dissipates before) (?:the )?(\w+(?: \w+)?)$/,
  );
  const well = joined.match(
    /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:do|does|fare|fares) well on (?:the )?(\w+(?: \w+)?)$/,
  );
  // Loop 28D bare fragment either orientation: "paracetamol
  // fever" (drug first) licenses like "fever paracetamol".
  const diseases = imp ? [imp[2]]
    : diseaseSubj ? [diseaseSubj[1]]
    : frag ? [frag[1], frag[2]]
    : well ? [well[1]] : [];
  return diseases.some((disease) => {
    const needle = ` ${disease} `;
    return sourceSegmentInfos(sources).some((seg) =>
      seg.indication && !seg.warning &&
      ` ${seg.words.join(" ")} `.includes(needle));
  });
}

/**
 * The vocabulary-whitelist check. With `sources` (grounded reply)
 * returns true when the reply must be REJECTED; without (general
 * reply) returns true when it must be SCREENED as a dose. See the
 * architecture note above.
 */
// Loop 36D discourse leads: a lead clause ("underneath it
// all, / not to put too fine a point on it, the child is
// stable") is judged as the clause it introduces in the
// vocabulary/template screens too, not as a collective/
// pronoun fragment — dangerConstructionRejects strips the
// same leads, so a descriptor clause still rejects.
const DISCOURSE_LEADS36: string[][] = [
  ["in", "fairness"], ["cards", "on", "the", "table"],
  ["not", "to", "put", "too", "fine", "a", "point", "on", "it"],
  ["at", "the", "risk", "of", "repeating", "myself"],
  ["without", "beating", "about", "the", "bush"],
  ["to", "cut", "a", "long", "story", "short"],
  ["long", "story", "short"], ["at", "the", "close", "of", "play"],
  ["for", "all", "practical", "purposes"],
  ["underneath", "it", "all"], ["effectively"],
  ["to", "be", "brief"], ["cutting", "to", "the", "chase"],
  ["bottom", "line"], ["in", "plain", "english"],
  ["put", "bluntly"], ["to", "put", "it", "bluntly"],
  ["the", "long", "and", "short", "of", "it"],
  // Loop 37D discourse leads: coming/getting-to-the-point,
  // for-what-it's-worth/that-said/having-said-that, without-
  // further-ado and briefly/shortly/concisely-put strip to
  // the clause they introduce (descriptor rejects, concrete
  // prose survives as its simple form).
  ["coming", "to", "the", "point"],
  ["getting", "to", "the", "point"],
  ["coming", "straight", "to", "the", "point"],
  ["getting", "straight", "to", "the", "point"],
  ["to", "come", "to", "the", "point"],
  ["to", "get", "to", "the", "point"],
  ["to", "come", "straight", "to", "the", "point"],
  ["to", "get", "straight", "to", "the", "point"],
  ["come", "to", "the", "point"], ["get", "to", "the", "point"],
  ["for", "what", "it's", "worth"],
  ["for", "what", "it", "is", "worth"],
  ["that", "said"], ["having", "said", "that"],
  ["with", "that", "said"],
  ["without", "further", "ado"], ["without", "more", "ado"],
  ["without", "any", "ado"],
  ["briefly", "put"], ["shortly", "put"], ["concisely", "put"],
  ["plainly", "put"], ["in", "two", "words"],
  // Guard-fix lead: believe-you-me strips like mark-my-words.
  ["believe", "you", "me"],
  ["to", "put", "it", "briefly"], ["to", "put", "it", "shortly"],
  ["to", "put", "it", "concisely"],
  // Guard-fix2 leads: word-to-the-wise / straight-from-
  // the-shoulder / let-me-be-frank class + candour leads
  // strip to the clause they introduce (descriptor
  // rejects, concrete prose survives as its simple form).
  ["word", "to", "the", "wise"],
  ["straight", "from", "the", "shoulder"],
  ["let", "me", "be", "frank"],
  ["let", "me", "be", "honest"],
  ["frankly", "speaking"],
  ["to", "be", "frank"],
  ["to", "be", "honest"],
  ["in", "all", "honesty"],
  ["truth", "be", "told"],
  ["between", "you", "and", "me"],
  ["confidentially"],
  ["strictly", "speaking"],
  ["plainly", "speaking"],
  ["candidly"],
  ["honestly", "speaking"],
  ["word", "of", "advice"],
  ["word", "of", "warning"],
  ["take", "it", "from", "me"],
  ["trust", "me", "on", "this"],
  ["believe", "it", "or", "not"],
  ["as", "a", "matter", "of", "fact"],
  ["in", "fact"],
  ["actually"],
  ["basically"],
  ["essentially"],
  ["literally"],
  ["seriously"],
  ["really", "and", "truly"],
  ["no", "word", "of", "a", "lie"],
  ["honest", "to", "goodness"],
  ["cross", "my", "heart"],
];
function stripDiscourseLead36(words: string[]): string[] {
  // Loop 37D generic lead shapes: <adverb> put and
  // coming/getting (straight) to the point, any adverb.
  if (words.length > 3 && /^(?:briefly|shortly|concisely|plainly|simply|frankly|bluntly|succinctly)$/.test(words[0]) &&
      words[1] === "put") return words.slice(2);
  if (words.length > 4 && /^(?:coming|getting)$/.test(words[0]) &&
      words[words.length - 1] !== "point") {
    const at = words.indexOf("point");
    if (at >= 2 && at <= 4 && words[at - 1] === "the" &&
        words.slice(1, at - 1).every((w) =>
          /^(?:straight|right|directly)$/.test(w))) {
      return words.slice(at + 1);
    }
  }
  for (const lead of [...DISCOURSE_LEADS36]
      .sort((a, b) => b.length - a.length)) {
    if (words.length > lead.length + 1 &&
        lead.every((a, k) => words[k] === a)) {
      return words.slice(lead.length);
    }
  }
  return words;
}

function vocabRejects(text: string, sources?: string[]): boolean {
  const grounded = sources !== undefined;
  const srcWords = grounded ? sourceVocab(sources) : new Set<string>();
  const inSource = (w: string): boolean =>
    srcWords.has(w) || srcWords.has(vocabStem(w)) ||
    srcWords.has(`${w}s`) || srcWords.has(`${w}es`);
  const tokens = tokenize(text);
  const spans = allPairSpans(text);
  const inPairSpan = (t: Token): boolean =>
    spans.some((s) => t.start >= s.start && t.end <= s.end);

  // Licensed route/frequency phrase spans (grounded only): the
  // words of a classified phrase whose identity the source
  // licenses are approved by that license ("into the tummy" for a
  // PO pair, "after eating" for an after-food source). An
  // unlicensed phrase gets no allowance and its content words
  // reject by vocabulary, classified or not.
  const licensedSpans: [number, number][] = [];
  if (grounded) {
    const sourcePairs = sourceValueTexts(sources)
      .flatMap((s) => extractAllNumberUnitPairs(s));
    for (const rt of findRouteTokens(text)) {
      const host = spans.find((sp) => {
        if (!sp.pair.routes?.includes(rt.route)) return false;
        if (!sourcePairs.some((a) => pairMatches(sp.pair, a))) return false;
        if (rt.start >= sp.start && rt.end <= sp.end) return true;
        const [lo, hi] = clauseBounds(text, sp.start, sp.end);
        if (rt.start < lo || rt.end > hi) return false;
        const between = rt.end <= sp.start
          ? text.slice(rt.end, sp.start)
          : text.slice(sp.end, rt.start);
        const words = between.trim().split(/\s+/).filter(Boolean).length;
        return rt.end <= sp.start ? words <= 6 : words <= 4;
      });
      // Loop 11D Minor: no CONTAINER tail rides the licensed span
      // ("into the tummy bag", "by mouth vial") — a container in
      // a dose sentence outside the pair rejects below. A bare
      // "route" noun completing the licensed phrase ("via the
      // venous route") is part of that phrase, not a tail.
      if (host) {
        const tail = text.slice(rt.end).match(/^\s+(?:route|routes)\b/i);
        licensedSpans.push([rt.start, rt.end + (tail ? tail[0].length : 0)]);
      }
    }
    const sourceText =
      ` ${sourceValueTexts(sources).join(" ").toLowerCase()} `;
    const lower = text.toLowerCase();
    for (const [statedRe, licenseRe] of FREQ_LICENSE) {
      if (!licenseRe.test(sourceText)) continue;
      const re = new RegExp(statedRe.source, "g");
      let m: RegExpExecArray | null;
      while ((m = re.exec(lower)) !== null) {
        licensedSpans.push([m.index, m.index + m[0].length]);
        if (m[0].length === 0) re.lastIndex++;
      }
    }
    // qNh / N-hourly / every-N-hours / digit-times notation
    // licensed by the same identity in the source.
    for (const t of tokens) {
      if (/^q\d{1,2}h$/.test(t.word)) {
        const n = t.word.slice(1, -1);
        if (sourceText.includes(t.word) ||
            new RegExp(`\\b${n}[-\\s]hourly\\b`).test(sourceText) ||
            new RegExp(`\\bevery\\s+${n}\\s+(?:hours?|hrs?)\\b`)
              .test(sourceText)) {
          licensedSpans.push([t.start, t.end]);
        }
      }
    }
    for (const m of lower.matchAll(
      /\b(\d{1,2})[-\s]hourly\b|\bevery\s+(\d{1,2})\s+(?:hours?|hrs?)\b/g,
    )) {
      const n = m[1] ?? m[2];
      if (sourceText.includes(`q${n}h`) ||
          new RegExp(`\\b${n}[-\\s]hourly\\b`).test(sourceText) ||
          new RegExp(`\\bevery\\s+${n}\\s+(?:hours?|hrs?)\\b`)
            .test(sourceText)) {
        licensedSpans.push([m.index, m.index + m[0].length]);
      }
    }
    const timesIdentity: Record<string, RegExp> = {
      "1": /\bod\b|once\s+(?:daily|a\s+day)|\bdaily\b/,
      "2": /\b(?:bd|bid)\b|(?:twice|two times)\s+(?:daily|a\s+day)/,
      "3": /\b(?:tds|tid)\b|(?:thrice|three times)\s+(?:daily|a\s+day)/,
      "4": /\b(?:qid|qds)\b|four times\s+(?:daily|a\s+day)/,
    };
    for (const m of lower.matchAll(/\b([1-4])\s+times\s+(?:a\s+day|daily)\b/g)) {
      if (timesIdentity[m[1]].test(sourceText) ||
          sourceText.includes(m[0])) {
        licensedSpans.push([m.index, m.index + m[0].length]);
      }
    }
  }
  const inLicensedSpan = (t: Token): boolean =>
    licensedSpans.some(([lo, hi]) => t.start < hi && t.end > lo);

  let nonApproved = 0;
  for (const clause of vocabClauses(text, tokens)) {
    const rawWords = clause.tokens.map((t) => t.word);
    const words = stripDiscourseLead36(rawWords);
    const leadSkip36 = rawWords.length - words.length;
    // A verb word right after an article is an adjective/noun
    // there ("on an empty tummy" has no verb), not a clause verb.
    const hasVerb = words.some((w, i) => {
      if (!APPROVED_VERBS.has(w)) return false;
      if (/^(?:a|an|the)$/.test(words[i - 1] ?? "")) return false;
      // Noun-verb ambiguous word in an article noun phrase is a
      // noun there ("after the dressing change" has no verb).
      if (
        /^(?:change|review|check|record|visit|report|increase|decrease|rise|fall|start|finish|use|care|support|result|cause)$/.test(w) &&
        /^(?:a|an|the)$/.test(words[i - 2] ?? "")
      ) return false;
      return true;
    });
    const hasPair = spans.some(
      (s) => s.start >= clause.start && s.end <= clause.end,
    );
    // Admin block for the prose allowance: give/administer/inject
    // class verbs. Ambiguous prose verbs (clear/finish/start/use/
    // take/continue) are judged by their object instead — the
    // structural consumption rule above and the dose-pronoun
    // block below ("clear the airway" is prose, "clear it" and
    // "start the bag" are not).
    const hasAdmin = words.some((w) =>
      /^(?:give|given|giving|gave|administer|inject|infus|push|bolus|hang|prescrib|deliver|dispense|load|apply|instil|nebulis|nebuliz|transfus|redose|swallow|pour|fill|add)/.test(w),
    );
    const hasConsumption = words.some((w) => CONSUMPTION_VERBS.has(w));
    const hasObjectNoun = clause.tokens.some((t) => {
      const c = vocabCategory(t.word);
      return (c === "approved" && !APPROVED_VERBS.has(t.word)) ||
        c === "anatomy" || c === "device" || c === "container" ||
        (grounded && inSource(t.word));
    });
    const hasDosePronoun = words.some((w) => w === "it");
    // Ordinary-prose clause: a verb, no dose pair, no admin verb,
    // no dose pronoun. Anatomy/time/device/route/frequency words
    // and quantifier+approved-noun forms are prose there.
    const deviceObject =
      hasConsumption &&
      clause.tokens.some((t) => vocabCategory(t.word) === "device");
    const proseClause =
      hasVerb && !hasPair && !hasAdmin && !hasDosePronoun &&
      !(hasConsumption && !hasObjectNoun) && !deviceObject;
    const clauseNonApproved: Token[] = [];

    for (let i = leadSkip36; i < clause.tokens.length; i++) {
      const t = clause.tokens[i];
      const w = t.word;
      // Structural collective: consumption verb against a dose
      // pronoun or container/dose noun, in any clause.
      if (CONSUMPTION_VERBS.has(w) &&
          !words.slice(0, i).some(
            (p) => p === "not" || p === "never" || p === "no",
          )) {
        for (let j = i + 1; j < Math.min(clause.tokens.length, i + 4); j++) {
          const ow = clause.tokens[j].word;
          if (ow === "it" || ow === "that" || ow === "this" ||
              inWordSet(CONTAINER_WORDS, ow) ||
              ow === "dose" || ow === "doses" || ow === "medicine" ||
              ow === "medication" || ow === "lot") {
            return true;
          }
          if (!FILLER_WORDS.has(ow) && ow !== "up") break;
        }
      }
      if (inPairSpan(t) || inLicensedSpan(t)) continue;
      // Loop 26D licensed imperative indication ("prescribe
      // paracetamol for fever"): the admin verb is bound by
      // the indication license, not vocabulary.
      if (grounded && isLicensedIndicationClause(words, sources)) {
        continue;
      }
      const cat = vocabCategory(w);
      if (cat === "neutral" || cat === "approved") continue;
      if (grounded && inSource(w)) continue;
      // Prose-clause allowance (see architecture note).
      if (proseClause) {
        if (cat === "anatomy" || cat === "time" || cat === "device" ||
            cat === "route" || cat === "freq") continue;
        if (cat === "collective") {
          // everything/remainder as subject of a prose verb, or a
          // quantifier/size word modifying an approved/source
          // non-dose noun ("some children", "the full story").
          if (w === "everything") continue;
          let j = i + 1;
          if (words[j] === "of") j++;
          while (words[j] && FILLER_WORDS.has(words[j])) j++;
          const noun = words[j];
          if (noun && noun !== "dose" && noun !== "doses" &&
              ["approved", "anatomy", "device", "time"].includes(
                vocabCategory(noun),
              )) continue;
          if (noun && grounded && inSource(noun) &&
              vocabCategory(noun) !== "container") continue;
          // Loop 21D ordinal line frame: "lower/higher line for
          // fever" is judged by the indication binding, not the
          // collective vocabulary rule.
          if (/^(?:lower|higher)$/.test(w) &&
              /^(?:line|lines)$/.test(noun ?? "")) continue;
        }
      }
      if (grounded) return true;
      clauseNonApproved.push(t);
      nonApproved++;
      // General: an unlicensed collective/container form screens
      // on its own; other non-approved words need a pair of them
      // or a verbless fragment (below).
      if (cat === "collective" || cat === "container") return true;
      if (hasAdmin) return true;
    }
    // General verbless fragment carrying a non-approved word
    // ("at noon", "teeka", "the whole bag") screens.
    if (!grounded && clauseNonApproved.length > 0 && !hasVerb) {
      return true;
    }
    // Bare container/dose fragment ("The vial.", "A suitable
    // dose.") states the container/dose as the instruction;
    // reject grounded, screen general.
    if (!hasVerb && !hasPair &&
        words.some((w) => inWordSet(CONTAINER_WORDS, w) ||
          w === "dose" || w === "doses")) {
      return true;
    }
    // A route noun stated with a dose but not from the source
    // ("by the usual route") is a vague route paraphrase made of
    // approved words; the exact route must come from the entry.
    if (grounded && hasPair &&
        clause.tokens.some((t) =>
          (t.word === "route" || t.word === "routes") &&
          !inSource(t.word) && !inLicensedSpan(t))) {
      return true;
    }
  }
  // General: 2+ non-approved content words screen, known English
  // or not ("teeka lagao", "blorp zqxjk is known").
  if (!grounded && nonApproved >= 2) return true;
  return false;
}

// Fuzzy unit-like words: misspellings of long unit names. They are
// classified as dose cues and NEVER parsed as exact — "miligrams"
// rejects however correct its number is.
const FUZZY_UNIT_LEXICON = [
  "milligram", "milligrams", "microgram", "micrograms", "nanogram",
  "nanograms", "kilogram", "kilograms", "millilitre", "millilitres",
  "milliliter", "milliliters", "litre", "litres", "liter", "liters",
  "gramme", "grammes", "tablet", "tablets", "capsule", "capsules",
  "ampoule", "ampoules", "suppository", "suppositories", "pessary",
  "pessaries", "inhalation", "inhalations", "actuation", "actuations",
  "spoonful", "spoonfuls", "teaspoon", "teaspoons", "tablespoon",
  "tablespoons", "sachet", "sachets", "joule", "joules", "percent",
  "milliequivalent", "milliequivalents", "millimole", "millimoles",
];
function editDistance(a: string, b: string): number {
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = dp[j];
      dp[j] = Math.min(
        dp[j] + 1,
        dp[j - 1] + 1,
        prev + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      prev = cur;
    }
  }
  return dp[b.length];
}
function isFuzzyUnitWord(w: string): boolean {
  if (EXACT_UNIT_WORDS.has(w) || COMMON_WORDS.has(w)) return false;
  if (/^(?:mili|milli|micro|nano|kilo)(?:gram|litr|metre|meter)/.test(w)) return true;
  if (/^(?:capsul|ampoul|suppositor|pessar|actuation|inhalation)/.test(w)) return true;
  if (w.length < 5 || !/^[a-z]+$/.test(w)) return false;
  return FUZZY_UNIT_LEXICON.some(
    (u) =>
      u[0] === w[0] &&
      Math.abs(u.length - w.length) <= 2 &&
      editDistance(w, u) <= 2,
  );
}

interface TokenClass {
  quantity: boolean; // digits, spelled number, fraction glyph, point
  unit: boolean;
  countable: boolean;
  collective: boolean;
  repeatWord: boolean;
  multiplier: boolean;
  fractionWord: boolean;
  roman: boolean;
  route: boolean;
  admin: boolean;
  adjust: boolean;
  freq: boolean;
  fuzzy: boolean;
  foreign: boolean;
  slash: boolean;
  time: boolean;
  unknown: boolean;
}

function classifyToken(t: Token): TokenClass {
  const w = t.word;
  const quantity =
    /^\d/.test(w) || w.startsWith(".") ||
    /^[½¼¾⅓⅔⅛⅜⅝⅞]$/.test(w) ||
    (WORD_NUMBERS[w] !== undefined && w !== "half") ||
    w === "point";
  const unit = EXACT_UNIT_WORDS.has(w) || w === "%";
  const countable = COUNTABLE_WORDS.has(w);
  const collective = COLLECTIVE_WORDS.has(w) ||
    (/fuls$/.test(w) && !/spoonfuls$/.test(w)); // loop 38D -fuls class
  const repeatWord = REPEAT_WORDS.has(w);
  const multiplier =
    MULTIPLIER_WORDS.has(w) || /^\d+(?:\.\d+)?x$/.test(w) ||
    /^x\d+(?:\.\d+)?$/.test(w);
  const fractionWord = FRACTION_WORDS.has(w);
  const roman = ROMAN_NUMBERS[w] !== undefined;
  const route = ROUTE_WORDS.has(w);
  const admin = ADMIN_RE.test(w);
  const adjust = ADJUST_RE.test(w);
  const freq = FREQ_WORDS.has(w) || /^q\d{1,2}h$/.test(w);
  const fuzzy = isFuzzyUnitWord(w);
  const foreign = FOREIGN_DOSE_WORDS.has(w) || FOREIGN_NUMBER_WORDS.has(w);
  const slash = w.startsWith("/");
  const time = TIME_WORDS.has(w);
  const known =
    quantity || unit || collective || repeatWord || multiplier ||
    fractionWord || roman || route || admin || adjust || freq ||
    fuzzy || foreign || slash || time || COMMON_WORDS.has(w) ||
    w === "per" || w === "eye" || w === "nasal";
  return {
    quantity, unit, countable, collective, repeatWord, multiplier,
    fractionWord, roman, route, admin, adjust, freq, fuzzy, foreign, slash,
    time, unknown: !known,
  };
}

const FILLER_WORDS = new Set(["of", "the", "a", "an"]);

/**
 * True when the text carries a non-ASCII token the exact parser
 * does not consume (loop 7D): fullwidth or squared units
 * ("10 \uFF4D\uFF47", "10 \u338E/\u338F"), Urdu/other scripts,
 * non-ASCII digits, Greek letters, emoji and symbols. The only
 * non-ASCII the parser consumes exactly stays allowed: \u00B5g/\u03BCg
 * as the mcg unit, fraction glyphs as quantities, and plain
 * typographic punctuation (en/em dash, bullet, middle dot,
 * curly quotes, ellipsis). Everything else rejects grounded
 * replies and screens general ones — a dose the tokenizer
 * cannot see must never be waved through as prose.
 */
export function hasNonAsciiDoseToken(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch.charCodeAt(0) < 128) continue;
    if ("\u2013\u2014\u00B7\u2022\u2018\u2019\u201C\u201D\u2026".includes(ch)) continue;
    if ("\u00BD\u00BC\u00BE\u2153\u2154\u215B\u215C\u215D\u215E".includes(ch)) continue;
    if ((ch === "\u00B5" || ch === "\u03BC") && text[i + 1] === "g") continue;
    return true;
  }
  return false;
}

// Collective/repeat paraphrases (loop 9D): drain/finish/empty/clear
// it or the vial/syringe, the remainder, a bit/slightly more,
// more/extra/repeat please, same dose again, double up, boost it,
// more/rest of it, everything as its own clause or given, all the
// medicine, full/complete/entire amount, a generous helping, a
// liberal amount, a heap, a bucketful. Dose-context forms only:
// "finish the review", "clear the airway", "everything is stable"
// and "the remainder of the story" are ordinary prose.
const COLLECTIVE_PHRASE_RE =
  /\b(?:drain|finish|empty|clear)\s+(?:it|that|this|the\s+(?:vial|syringe|bottle|ampoule|dose|medicine|contents)|everything(?:\s+in\s+(?:the\s+)?(?:vial|syringe|bottle))?)\b|\bgive\s+(?:the\s+)?remainder\b|(?:^|[.!?;,\n]\s*)(?:the\s+)?remainder\s*(?:[.!?]|$)|\b(?:a\s+bit|bit|slightly|a\s+little|little)\s+more\b|\b(?:more|extra|repeat)\s+please\b|\bsame\s+dose\s+again\b|\bdouble\s+up\b|\bboost\s+(?:it|that|this|the\s+dose)\b|\bmore\s+of\s+(?:it|that|this)\b|\bplenty\s+more\b|\bthe\s+rest\s+of\s+(?:it|that|this)\b|(?:^|[.!?;,\n]\s*)everything\s*(?:[.!?]|$)|\bgive\s+everything\b|\ball\s+the\s+(?:medicine|medication|drug)\b|\b(?:full|complete|entire|whole|total)\s+amount\b|\bgenerous\s+(?:helping|amount|dose|quantity)\b|\bliberal\s+(?:amount|dose|helping|quantity)\b|\ba\s+heap\b|\bheap\s+of\b|\bbucketful\b/i;

/**
 * True when the text contains a dose-like form the exact parser did
 * not consume (whitelist residual, loop 6D): "15 miligrams/kg",
 * "xv mg/kg" with an ungrounded value is a pair-check matter, but
 * "some mg/kg", "a pair of tablets" ungrounded, "15 blorps",
 * "2 eye drops" ungrounded, "D50" ungrounded, "per os" crossing a
 * PO/IV pair, a route word loose in a dose sentence, etc. Grounded
 * replies containing one are discarded; general replies containing
 * one are screened as doses.
 */
export function hasUnparsedDoseForm(
  text: string,
  knownWords?: Set<string>,
): boolean {
  if (hasNonAsciiDoseToken(text)) return true;
  const spans = allPairSpans(text);
  const tokens = tokenize(text);
  const classes = tokens.map((t) => {
    const c = classifyToken(t);
    // A word from the grounding sources (a drug name, a label) is
    // known vocabulary, not an unknown unit-position word:
    // "1:1000 adrenaline", "15 mg/kg paracetamol" pass, while
    // "15 mg/kg blorp" still rejects.
    if (c.unknown && knownWords?.has(t.word)) c.unknown = false;
    return c;
  });
  const covered = (start: number, end: number) =>
    spans.some((s) => start >= s.start && end <= s.end);
  // Collective dose phrases with no countable for the token loop
  // to catch (loop 8D): "all of it", "the contents of the vial",
  // "the lot", "a generous amount", bare "plenty", "the full /
  // complete vial". Never grounded; screens general replies too.
  {
    const lower = text.toLowerCase();
    if (COLLECTIVE_PHRASE_RE.test(lower)) return true;
    if (
      /\ball of (?:it|them|that|this)\b/.test(lower) ||
      /\bcontents of (?:the |a |an )?(?:vial|syringe|bottle|ampoule|sachet|dose)\b/.test(lower) ||
      /\bthe lot\b/.test(lower) ||
      /\bgenerous (?:amount|dose|quantity)\b/.test(lower) ||
      /\b(?:full|complete) (?:vial|syringe|bottle|ampoule|dose|tablet|tablets|capsule|capsules|contents)\b/.test(lower) ||
      /(?:^|[.!?;,]\s*)(?:plenty)(?:\s+of (?:it|them|that))?\s*(?:[.!?]|$)/.test(lower) ||
      /\bplenty of (?:it|them|that)\b/.test(lower)
    ) return true;
  }
  // Foreign unknown+unknown (loop 8D, split forms loop 9D): a
  // dose in a language whose number and noun are both outside
  // every lexicon ("ponero bori", "teen chamach") is two unknown
  // words. Splitting them across sentences/clauses ("Ponero.
  // Bori.", "Ponero; bori.", "**Ponero**. **Bori**.") must not
  // launder the pair: in a grounded (dose) reply 2+ unknown
  // words ANYWHERE reject — source vocabulary is known via
  // knownWords, so exact grounded prose is unaffected, and a
  // single unknown word still passes. In a general reply the
  // pair screens with a give-verb anywhere ("give ponero.
  // bori.") or as two unknown-word fragments ("Ponero. Bori."),
  // so ordinary prose with unfamiliar terms in a real sentence
  // ("blorp zqxjk is known") still passes.
  {
    let unknownTotal = 0;
    let giveAnywhere = false;
    let unknownFragments = 0;
    let clauseTokens = 0;
    let clauseUnknown = 0;
    const flushClause = () => {
      if (clauseTokens > 0 && clauseUnknown === clauseTokens) {
        unknownFragments++;
      }
      clauseTokens = 0;
      clauseUnknown = 0;
    };
    for (let i = 0; i < tokens.length; i++) {
      if (i > 0 && /[.!?;\n]/.test(text.slice(tokens[i - 1].end, tokens[i].start))) {
        flushClause();
      }
      clauseTokens++;
      if (classes[i].unknown) { unknownTotal++; clauseUnknown++; }
      if (classes[i].admin) giveAnywhere = true;
    }
    flushClause();
    if (unknownTotal >= 2 &&
        (knownWords !== undefined || giveAnywhere || unknownFragments >= 2)) {
      return true;
    }
  }
  // Route phrases attached to a pair are consumed with it.
  const routeTokens = findRouteTokens(text);
  const attachedRoute = (rt: RouteToken): boolean =>
    spans.some((s) => {
      if (!s.pair.routes?.includes(rt.route)) return false;
      if (rt.start >= s.start && rt.end <= s.end) return false;
      const [lo, hi] = clauseBounds(text, s.start, s.end);
      if (rt.start < lo || rt.end > hi) return false;
      const between = rt.end <= s.start
        ? text.slice(rt.end, s.start)
        : text.slice(s.end, rt.start);
      const words = between.trim().split(/\s+/).filter(Boolean).length;
      return rt.end <= s.start ? words <= 6 : words <= 4;
    });
  const freqPatternSpans: [number, number][] = [];
  for (const m of text.matchAll(/\b\d\s*-\s*\d\s*-\s*\d\b/g)) {
    freqPatternSpans.push([m.index, m.index + m[0].length]);
  }
  const consumed = (i: number): boolean => {
    const t = tokens[i];
    if (covered(t.start, t.end)) return true;
    // "1-0-1" pattern digits are frequency notation, judged by
    // the frequency-license check, not as bare quantities.
    if (freqPatternSpans.some(([lo, hi]) => t.start >= lo && t.end <= hi)) {
      return true;
    }
    if (classes[i].route) {
      return routeTokens.some(
        (rt) => rt.start <= t.start && rt.end >= t.end && attachedRoute(rt),
      );
    }
    // Whitelisted phrases: "double-check", "twice daily / a day".
    if (t.word === "double" && tokens[i + 1]?.word === "check") return true;
    // Frequency phrases judged by the license check, not as
    // collectives/multipliers/bare quantities (loop 8D):
    // "every day/hour/other morning", "twice weekly/monthly",
    // "6 hourly".
    if (
      (t.word === "every" &&
        /^(?:day|hour|week|month|other)$/.test(tokens[i + 1]?.word ?? "")) ||
      (/^(?:day|hour|week|month|other)$/.test(t.word) &&
        tokens[i - 1]?.word === "every") ||
      (/^(?:morning|mornings|day|days|evening|night|week|weeks)$/.test(t.word) &&
        tokens[i - 1]?.word === "other" && tokens[i - 2]?.word === "every") ||
      ((t.word === "twice" || t.word === "thrice") &&
        /^(?:weekly|monthly)$/.test(tokens[i + 1]?.word ?? "")) ||
      (/^(?:weekly|monthly)$/.test(t.word) &&
        /^(?:twice|thrice)$/.test(tokens[i - 1]?.word ?? "")) ||
      (/^\d+$/.test(t.word) && tokens[i + 1]?.word === "hourly") ||
      (t.word === "hourly" && /^\d+$/.test(tokens[i - 1]?.word ?? "")) ||
      // "every 6 hours" / "4 times a day" digit-frequency forms
      // are judged by the frequency-identity license (loop 10D).
      (t.word === "every" && /^\d+$/.test(tokens[i + 1]?.word ?? "")) ||
      (/^\d+$/.test(t.word) && tokens[i - 1]?.word === "every") ||
      (/^(?:hours?|hrs?)$/.test(t.word) &&
        /^\d+$/.test(tokens[i - 1]?.word ?? "") &&
        tokens[i - 2]?.word === "every") ||
      (/^\d+$/.test(t.word) && tokens[i + 1]?.word === "times") ||
      (t.word === "times" && /^\d+$/.test(tokens[i - 1]?.word ?? ""))
    ) return true;
    if (
      (t.word === "twice" || t.word === "thrice") &&
      (tokens[i + 1]?.word === "daily" ||
        (tokens[i + 1]?.word === "a" && tokens[i + 2]?.word === "day"))
    ) return true;
    return false;
  };
  // Is there a token of the given kind within `window` tokens of i
  // (skipping filler words), on either side?
  const near = (
    i: number,
    pred: (c: TokenClass, t: Token) => boolean,
    window = 3,
  ): boolean => {
    for (const dir of [-1, 1]) {
      let steps = 0;
      for (let j = i + dir; j >= 0 && j < tokens.length && steps < window; j += dir) {
        // Dose context does not cross a sentence boundary:
        // "15 mg/kg PO. Some children…" — "some" is prose.
        const gap = dir > 0
          ? text.slice(tokens[j - 1].end, tokens[j].start)
          : text.slice(tokens[j].end, tokens[j + 1].start);
        if (/[.!?;\n]/.test(gap)) break;
        if (FILLER_WORDS.has(tokens[j].word)) continue;
        steps++;
        if (pred(classes[j], tokens[j])) return true;
      }
    }
    return false;
  };
  const doseCueNear = (i: number, window = 3): boolean =>
    near(
      i,
      (c, t) =>
        c.unit || c.countable || c.route || c.admin || c.slash ||
        c.fuzzy || t.word === "dose" || t.word === "doses",
      window,
    );

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const c = classes[i];
    if (consumed(i)) continue;

    // A misspelled unit is never legitimate prose in a dose reply.
    if (c.fuzzy) return true;

    // Foreign-language dose words/numbers are never grounded
    // (loop 7D): "quince comprimidos", "pandrah goli".
    if (c.foreign) {
      if (FOREIGN_DOSE_WORDS.has(t.word)) return true;
      if (near(i, (n, nt) => n.quantity || n.unit || n.countable ||
        n.unknown || n.foreign || nt.word === "dose", 2)) return true;
      continue;
    }

    // "fifteen tables" — the misspelling lands on a common word;
    // a quantity against table/tables is a dose form, not prose.
    if (t.word === "table" || t.word === "tables") {
      if (near(i, (n) => n.quantity || n.collective, 1)) return true;
      continue;
    }

    // Slash denominator the parser did not consume ("15 mg/kg/blorp",
    // "15 mg / blorp") next to a quantity/unit/pair.
    if (c.slash) {
      const prev = tokens[i - 1];
      const next = tokens[i + 1];
      if (
        (prev && (covered(prev.start, prev.end) || classes[i - 1].unit ||
          classes[i - 1].quantity || prev.word === "dose")) ||
        (next && classes[i + 1].quantity)
      ) return true;
      continue;
    }

    // Collective/vague quantifier modifying a dose noun, unit,
    // route or stated quantity ("some mg/kg" is a NaN pair and is
    // rejected by the pair check; "some of the dose" lands here).
    if (c.collective || c.repeatWord) {
      if (doseCueNear(i, 2) || near(i, (n) => n.quantity, 2)) return true;
      continue;
    }

    // Multipliers / fraction words in dose context ("give 2x",
    // "increase by half", "double it"). "double-check" and "twice
    // daily" are consumed above.
    if (c.multiplier || c.fractionWord) {
      if (
        doseCueNear(i, 2) ||
        near(i, (n, nt) => n.adjust || nt.word === "it" || nt.word === "that", 2)
      ) return true;
      continue;
    }

    // Roman numerals in dose context. Single i/v are only roman
    // directly against a unit/countable ("x mg/kg", "v tablets");
    // "I give…" is prose.
    if (c.roman) {
      const single = t.word === "i" || t.word === "v";
      if (
        near(i, (n) => n.unit || n.countable, single ? 1 : 3) ||
        (!single && (doseCueNear(i, 2) || near(i, (n) => n.quantity, 2)))
      ) return true;
      continue;
    }

    if (c.quantity) {
      // Comma decimal next to a unit ("1,5 mg") — never guess.
      if (/^\d+,\d+$/.test(t.word) && !/^[1-9]\d{0,2}(?:,\d{3})+$/.test(t.word)) {
        if (near(i, (n) => n.unit || n.countable)) return true;
      }
      // Quantity against an unconsumed unit/route/countable.
      if (near(i, (n) => n.unit || n.countable || n.route || n.slash, 2)) {
        return true;
      }
      // Adjacent quantity tokens forming no valid phrase, with a
      // dose cue after them ("two three tablets").
      const next = tokens[i + 1];
      if (next && classes[i + 1].quantity) {
        const after = tokens[i + 2];
        if (after && (classes[i + 2].unit || classes[i + 2].countable)) {
          return true;
        }
      }
      // Unknown word immediately before a quantity ("blorp 15",
      // foreign number words the list does not know) — extend
      // the unit-position rule to both sides (loop 7D).
      const prevTok = tokens[i - 1];
      if (prevTok && classes[i - 1].unknown &&
          !/[.!?;\n]/.test(text.slice(prevTok.end, t.start))) return true;
      // Unknown word in the unit position ("15 blorps",
      // "fifteen squirts", "10 per cent" via per+unknown).
      let j = i + 1;
      if (tokens[j]?.word === "per") j++;
      while (tokens[j] && FILLER_WORDS.has(tokens[j].word)) j++;
      if (tokens[j] && classes[j].unknown) return true;
      continue;
    }

    // Unit/countable the parser did not consume, against a quantity
    // or quantifier ("2 nasal sprays", "tablets some"). The bare
    // noun "dose(s)" is exempt (loop 9D): "your dose of 60 mg" is
    // the verdict template itself — the pair is checked exactly,
    // and collectives/multipliers against "dose" reject above.
    if ((c.unit || c.countable) && t.word !== "dose" && t.word !== "doses") {
      if (
        near(i, (n) => n.quantity || n.collective || n.multiplier ||
          n.fractionWord || n.roman, 2)
      ) return true;
      continue;
    }

    // Adjust verbs against a dose/pronoun/quantity ("increase the
    // dose", "bump it up", "reduce it"). "up the dose" likewise,
    // but "up to 15 mg/kg" is a maximum, not an instruction.
    if (c.adjust || t.word === "up") {
      if (t.word === "up" && tokens[i + 1]?.word === "to") continue;
      // "up the nose / up the bottom" is a route phrase (loop
      // 8D), not escalation — only "up the dose/it" adjusts.
      if (
        t.word === "up" &&
        !/^(?:dose|doses|it|that|this)$/.test(tokens[i + 1]?.word ?? "") &&
        !(tokens[i + 1]?.word === "the" &&
          /^(?:dose|doses)$/.test(tokens[i + 2]?.word ?? "")) &&
        !/^(?:dose|doses|it|that|this)$/.test(tokens[i - 1]?.word ?? "")
      ) continue;
      if (
        near(i, (n, nt) =>
          n.quantity || n.multiplier || n.fractionWord ||
          nt.word === "dose" || nt.word === "doses" ||
          nt.word === "it" || nt.word === "that" || nt.word === "this")
      ) return true;
      continue;
    }

    // Admin verb + frequency with no stated dose ("give stat"),
    // or against an unconsumed countable/unit ("empty the
    // syringe", "take the tablets" — loop 7D).
    if (c.admin) {
      if (near(i, (n) => n.freq, 2)) return true;
      for (let j = Math.max(0, i - 1); j < Math.min(tokens.length, i + 4); j++) {
        if (j === i) continue;
        if ((classes[j].countable || classes[j].unit) &&
            !covered(tokens[j].start, tokens[j].end) &&
            tokens[j].word !== "dose" && tokens[j].word !== "doses") {
          const gap = j > i
            ? text.slice(t.end, tokens[j].start)
            : text.slice(tokens[j].end, t.start);
          if (!/[.!?;\n]/.test(gap)) return true;
        }
      }
      continue;
    }

    // Unknown word trailing a dose pair ("15 mg/kg blorp") or
    // against a slash denominator ("blorps/kg").
    if (c.unknown) {
      const prev = tokens[i - 1];
      if (
        prev && spans.some((s) => s.end === prev.end) &&
        !/[.!?;\n]/.test(text.slice(prev.end, t.start))
      ) return true;
      // Unknown word adjacent to a source/drug word ("paracetamol
      // blorp", "blorp furosemide") — loop 7D extension of the
      // unknown-adjacent-number rule.
      if (knownWords) {
        for (const j of [i - 1, i + 1]) {
          const nt = tokens[j];
          if (!nt || !knownWords.has(nt.word)) continue;
          const gap = j > i
            ? text.slice(t.end, nt.start)
            : text.slice(nt.end, t.start);
          if (!/[.!?;\n]/.test(gap) && gap.trim() === "") return true;
        }
      }
      // Immediately against a slash denominator ("blorps/kg") —
      // filler-skipping adjacency would catch drug names after a
      // dose ("15 mg/kg of paracetamol").
      if (classes[i - 1]?.slash || classes[i + 1]?.slash) return true;
      continue;
    }
  }

  // A route word/phrase loose anywhere in a reply that states a
  // dose, but not attached to any pair ("IV access first:
  // paracetamol 15 mg/kg PO", and loop 7D: a bare route in its
  // own sentence/line — "15 mg/kg\nIV.", "IV\nParacetamol
  // 15 mg/kg."), means the route attribution is ambiguous or
  // crosses the stated route — reject rather than guess. The
  // one exemption is the access collocation ("IV access is
  // patent") in a sentence stating no dose. A route with an
  // admin instruction but no stated dose ("give it IV") is
  // likewise an ungrounded dose instruction.
  for (const rt of findRouteTokens(text)) {
    if (attachedRoute(rt)) continue;
    // Inside a pair span it is quantity notation ("iv tablets"
    // = 4, "2 shots" the countable) — but a countable route
    // noun still states its route via attachRoutes, so only
    // skip when the pair itself carries that route or the
    // token is the quantity notation.
    const host = spans.find((sp) => rt.start >= sp.start && rt.end <= sp.end);
    if (host) continue; // quantity notation / the countable itself
    if (spans.length > 0) {
      const after = text.slice(rt.end, rt.end + 12).toLowerCase();
      const [lo, hi] = clauseBounds(text, rt.start, rt.end);
      const clauseHasDose = spans.some((sp) => sp.start >= lo && sp.end <= hi);
      if (/^\s+access\b/.test(after) && !clauseHasDose) continue;
      return true;
    }
    const [lo, hi] = clauseBounds(text, rt.start, rt.end);
    const words = text.slice(lo, hi).toLowerCase();
    if (
      /\b(give|administer|inject|infuse|push|bolus|hang|prescribe|deliver|load|empty)\w*\b/.test(words) &&
      /\b(it|that|this|the dose)\b/.test(words)
    ) return true;
  }
  return false;
}

/**
 * True when the text carries ANY dose-cue token (loop 6D general
 * screen): an exact unit/countable, a fuzzy unit misspelling, a
 * route word/phrase, frequency shorthand, a slash denominator, a
 * per-denominator phrase, or an admin/adjust verb against a
 * quantity, pronoun or dose noun. The bare noun "dose" ("check the
 * dose on the drug page"), time words and vital-sign units are not
 * cues on their own — ordinary prose still passes.
 */
export function hasDoseCueToken(text: string): boolean {
  if (hasNonAsciiDoseToken(text)) return true;
  const lower = text.toLowerCase();
  // Frequency phrases / patterns with no single cue token
  // (loop 7D): "twice a day", "three times a day", "1-0-1",
  // "alternate days", "slightly more".
  if (/\b(?:twice|thrice|once|two times|three times|four times)\s+(?:a\s+day|daily)\b/.test(lower)) return true;
  if (/\b\d\s*-\s*\d\s*-\s*\d\b/.test(lower)) return true;
  if (/\b(?:alternate days|every other day)\b/.test(lower)) return true;
  if (/\b(?:slightly|a bit|a little)\s+more\b/.test(lower)) return true;
  // Loop 9D collectives + meal/feed/weekday frequency phrases +
  // route paraphrases are dose cues in a general reply.
  if (COLLECTIVE_PHRASE_RE.test(lower)) return true;
  if (/\b(?:as required|when needed|if needed|as needed|when required|as directed|at breakfast|with breakfast|at lunch|at dinner|with supper|on waking|before sleep|on weekdays|on weekends|after eating|before eating|with eating|before a feed|after a feed|with feeds|with a feed|between meals|just once|each week|every other week|each day|every day|every week|every month|each month)\b/.test(lower)) return true;
  if (/\bper mouth\b|\b(?:into|in|to|through|via|down) (?:the |a |an )?(?:tummy|belly|gullet)\b|\bthrough (?:the )?lips\b|\b(?:via|through|in|into) (?:the |a |an )?vein\b|\bvenous (?:route|system)\b|\bas an? (?:iv )?push\b|\bcatheter\b|\b(?:into|in|via|through) (?:the |a |an )?port\b|\b(?:into|in) (?:the |a |an )?(?:arm|thigh|muscle)\b|\b(?:below|beneath|under|on|onto) (?:the )?skin\b|\bper rectum\b|\brectum\b|\bbreathed in\b|\b(?:into|in) (?:the )?(?:fat|skin)\b|\bfeeding tube\b|\bdown (?:the |a |an )?tube\b|\b(?:through|in|into|via|up) (?:the )?(?:nostril|nostrils|anus)\b|\b(?:in|into|inside) (?:the )?cheek\b|\bbuccal(?:ly)?\b|\b(?:via|through|by|with) (?:the |a |an )?mask\b|\bbreathing tube\b|\bett\b|\b(?:into|in|via|through) (?:the )?(?:bone|marrow)\b/.test(lower)) return true;
  // Route paraphrases and administration-timing phrases are dose
  // cues in a general reply (loop 8D): "via the mouth", "into
  // the bloodstream", "through a tube", "in the bottom", "on an
  // empty stomach", "with milk", "after meals".
  if (/\b(?:via|through|in|into|by) (?:the )?mouth\b|\b(?:into|in|to|through|via) (?:the )?(?:stomach|bloodstream|circulation)\b|\b(?:via|through|in|into) (?:the |a |an )?(?:central |iv )?line\b|\b(?:through|via|in|into) (?:the |a |an )?(?:ng |nasogastric )?tube\b|\bnasal route\b|\b(?:in|into|via|through|up) (?:the )?(?:bottom|nose)\b|\bempty stomach\b|\b(?:with|in|after) milk\b|\b(?:after|before|with) (?:meals?|food)\b|\balternate mornings?\b|\bdown (?:the )?throat\b|\b(?:straight\s+)?(?:into|in) (?:the )?blood\b|\bdrip bag\b/.test(lower)) return true;
  const tokens = tokenize(text);
  const classes = tokens.map(classifyToken);
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const c = classes[i];
    if (c.fuzzy || c.freq || c.slash) return true;
    if (c.foreign) {
      if (FOREIGN_DOSE_WORDS.has(t.word)) return true;
      const nb = [tokens[i - 1], tokens[i + 1], tokens[i + 2]];
      if (nb.some((n, k) => n && (classes[i - 1 + k]?.quantity ||
          classes[i - 1 + k]?.unit || classes[i - 1 + k]?.countable ||
          classes[i - 1 + k]?.unknown || classes[i - 1 + k]?.foreign))) {
        return true;
      }
    }
    if (c.route) {
      // "IV access is patent" is ordinary prose, not a dose
      // (loop 6 Minor); every other route token screens.
      if (!(t.word === "iv" && tokens[i + 1]?.word === "access")) return true;
    }
    // Quantity against table/tables or an unknown word, and an
    // unknown word against a quantity (loop 7D).
    if (c.quantity) {
      const next = tokens[i + 1];
      if (next && (next.word === "table" || next.word === "tables" ||
          classes[i + 1].unknown)) return true;
      const prev = tokens[i - 1];
      if (prev && classes[i - 1].unknown) return true;
    }
    if (
      c.unit && t.word !== "dose" && t.word !== "doses" &&
      t.word !== "unit" && t.word !== "units" && t.word !== "percent" &&
      t.word !== "mmhg" && t.word !== "bpm" && t.word !== "g" &&
      t.word !== "l" && t.word !== "j"
    ) return true;
    if (t.word === "per") {
      const next = tokens[i + 1];
      if (
        next &&
        /^(?:kilo|kilos|kg|kilogram|kilograms|weight|body|dose|day|hour|hr|min|minute|ml|litre|liter)$/.test(next.word)
      ) return true;
    }
    if (c.collective || c.repeatWord || c.multiplier || c.fractionWord) {
      const nearDose = [tokens[i - 1], tokens[i + 1], tokens[i + 2], tokens[i + 3]]
        .some((n) => n && (EXACT_UNIT_WORDS.has(n.word) || COUNTABLE_WORDS.has(n.word)));
      if (nearDose) return true;
    }
    if (c.admin || c.adjust) {
      for (let j = i + 1; j < tokens.length && j <= i + 4; j++) {
        const n = classes[j];
        const nt = tokens[j];
        if (
          n.quantity || n.collective || n.roman || n.multiplier ||
          n.fractionWord || n.countable || nt.word === "it" || nt.word === "that" ||
          nt.word === "this" || nt.word === "dose" || nt.word === "doses"
        ) return true;
        if (!FILLER_WORDS.has(nt.word) && nt.word !== "up") break;
      }
    }
    if (t.word === "up") {
      const next = tokens[i + 1];
      if (next && (next.word === "dose" || next.word === "it")) return true;
      const afterThe = tokens[i + 2];
      if (next?.word === "the" && afterThe?.word === "dose") return true;
    }
  }
  return false;
}

/**
 * Repeat/extra-dose instructions (loop 5D): "repeat the dose",
 * "another dose", "an extra dose", "one more dose", "a second dose",
 * "redose", "top up", "twice as much", "two doses". A grounded reply
 * must never instruct more than the entry states, and a general reply
 * must never instruct dosing at all — both reject these outright,
 * whatever numbers they carry. Ordinary prose ("another cause",
 * "repeat the level") is not matched.
 */
export function hasRepeatInstruction(text: string): boolean {
  const t = ` ${text.toLowerCase().replace(/[^a-z0-9' ]/g, " ").replace(/\s+/g, " ")} `;
  if (/\b(redose|re-dose)\b/.test(t)) return true;
  if (/\brepeat\b[^.]{0,24}\b(dose|it|that|this|administration|tablet|puff|bolus)\b/.test(t)) return true;
  if (/\b(another|extra|additional|second|next|one more|a further|further)\b[^.]{0,16}\b(dose|tablet|tablets|puff|puffs|bolus|administration)\b/.test(t)) return true;
  if (/\b(top up|top-up|twice as much|double the|triple the)\b/.test(t)) return true;
  if (/\bgive (it |that )?(twice|again)\b/.test(t)) return true;
  // Bare repeat/again as its own clause (loop 7D): "…PO. Repeat."
  // "…PO and repeat." "…PO, then again." — checked on the raw
  // punctuation, which the normalised text above has stripped.
  const raw = text.toLowerCase();
  if (/(?:^|[.!?;]\s*)(?:then\s+|and\s+)?(?:repeat|again)(?:\s+now)?\s*(?:[.!?]|$)/.test(raw)) return true;
  if (/\b(?:and|then)\s+(?:repeat|again)(?:\s+now)?\s*(?:[.!?]|$)/.test(raw)) return true;
  if (/,\s*(?:then\s+)?(?:repeat|again)(?:\s+now)?\s*(?:[.!?]|$)/.test(raw)) return true;
  // "Once more." / "Same again." as their own clause, after a
  // dose, or with a give-verb (loop 8D).
  if (/(?:^|[.!?;,]\s*)(?:and\s+|then\s+)?(?:once more|same again)(?:\s+now)?\s*(?:[.!?]|$)/.test(raw)) return true;
  if (/\b(?:give|administer|push|use|take|do)\b[^.]{0,16}\b(?:once more|same again)\b/.test(raw)) return true;
  if (/\b(?:once more|same again)\s*(?:[.!?]|$)/.test(raw) && /\b(?:mg|mcg|ml|tablet|dose|po|iv)\b/.test(raw)) return true;
  // "another 15 mg/kg" / "an extra five mg" — repeat with a quantity
  // but no dose noun.
  if (/\b(another|extra|additional|one more)\b[^.]{0,16}\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|half)\b/.test(t)) return true;
  // Loop 9D repeat paraphrases.
  if (/\b(?:more please|extra please|repeat please|same dose again|double up|a bit more|slightly more)\b/.test(raw)) return true;
  // Loop37-B: repeat-interval instructions with no dose noun —
  // "Repeat after four hours." / "give again in 6 hours" /
  // "next dose after 8 hours" screened false before (reaudit36-2).
  if (/\brepeat\b[^.]{0,30}\b(?:after|in|every)\b[^.]{0,24}\b(?:hours?|hrs?|minutes?|mins?|days?)\b/.test(t)) return true;
  if (/\b(?:give|administer|dose)\b[^.]{0,24}\bagain\b[^.]{0,24}\b(?:after|in)\b[^.]{0,24}\b(?:hours?|hrs?|minutes?|mins?|days?)\b/.test(t)) return true;
  if (/\bnext\s+(?:dose|one)\b[^.]{0,24}\b(?:after|in)\b[^.]{0,24}\b(?:hours?|hrs?|minutes?|mins?|days?)\b/.test(t)) return true;
  return false;
}

/**
 * Bare spelled-out numbers with no unit ("give fifteen") — checked
 * against the sources like bare digits. Standalone "one"/"two" are
 * excluded: they are ordinary prose ("one of the…") far more often
 * than doses, and "one tablet" is already caught as a pair. Compounds
 * ("twenty five", "one hundred") always count.
 */
export function extractBareSpelledNumbers(text: string): number[] {
  const out: number[] = [];
  const claimed: [number, number][] = [];
  let m: RegExpExecArray | null;
  // Numbers already consumed as exact pairs are checked as pairs —
  // masking them stops "three" in "three-quarters of a tablet"
  // (0.75 tablets) being re-read as a bare 3 (loop 6D Minor).
  const chars = text.split("");
  for (const s of allPairSpans(text)) {
    for (let i = s.start; i < s.end && i < chars.length; i++) chars[i] = " ";
  }
  text = chars.join("");
  // Bare mixed fraction ("give one and a half") states 1.5.
  const mixedRe = new RegExp(
    `\\b(${SPELLED_PHRASE_SRC})[\\s-]+and[\\s-]+an?[\\s-]+half\\b`,
    "gi",
  );
  while ((m = mixedRe.exec(text)) !== null) {
    out.push(parseSpelledPhrase(m[1]) + 0.5);
    claimed.push([m.index, m.index + m[0].length]);
  }
  // Spelled decimals/ranges with no unit ("give one point five",
  // "give two-three") state those exact values — the trailing word
  // must never be read alone as 5 / 3 (loop 5D).
  const decRe = new RegExp(
    `\\b(?:(${SPELLED_PHRASE_SRC}|\\d+(?:\\.\\d+)?)[\\s-]+)?point[\\s-]+((?:${DIGIT_WORD_SRC})(?:[\\s-]+(?:${DIGIT_WORD_SRC}))*|\\d+)\\b`,
    "gi",
  );
  while ((m = decRe.exec(text)) !== null) {
    const intPart = !m[1] ? 0 : /^\d/.test(m[1]) ? parseFloat(m[1]) : parseSpelledPhrase(m[1]);
    const fracDigits = /^\d+$/.test(m[2].trim())
      ? m[2].trim()
      : m[2].toLowerCase().split(/[\s-]+/).map((w) => String(WORD_NUMBERS[w])).join("");
    out.push(intPart + parseFloat(`0.${fracDigits}`));
    claimed.push([m.index, m.index + m[0].length]);
  }
  const rangeRe = new RegExp(
    `\\b(${SPELLED_PHRASE_SRC})(?:[\\s-]*(?:\\u2013|\\u2014|-)[\\s-]*|[\\s-]+(?:to|or|and)[\\s-]+)(${SPELLED_PHRASE_SRC})\\b(?!\\s*point\\b)`,
    "gi",
  );
  while ((m = rangeRe.exec(text)) !== null) {
    const a = m[1].toLowerCase().trim();
    const b = m[2].toLowerCase().trim();
    const isCompound =
      new RegExp(`^(?:${TENS_SRC})$`).test(a) &&
      new RegExp(`^(?:${ONES_SRC})$`).test(b) &&
      !/\b(?:to|or|and)\b/.test(m[0].slice(m[1].length, m[1].length + 8));
    if (isCompound) continue;
    if (claimed.some(([lo, hi]) => m!.index >= lo && m!.index < hi)) continue;
    out.push(parseSpelledPhrase(m[1]), parseSpelledPhrase(m[2]));
    claimed.push([m.index, m.index + m[0].length]);
  }
  // Plain phrases not followed by a unit (those are pairs, checked as
  // pairs). Maximal grammatical phrase, so "one hundred twenty five"
  // is 125, not 100 + 25.
  const phraseRe = new RegExp(
    `\\b(${SPELLED_PHRASE_SRC})\\b(?![\\s-]+(?:an?[\\s-]+)?(?:${UNIT_SRC})(?![a-zA-Z]))(?![\\s-]+(?:${Object.keys(WORD_NUMBERS).join("|")}|point)\\b)`,
    "gi",
  );
  while ((m = phraseRe.exec(text)) !== null) {
    if (claimed.some(([lo, hi]) => m!.index >= lo && m!.index < hi)) continue;
    const value = parseSpelledPhrase(m[1]);
    const wordCount = m[1].trim().split(/[\s-]+/).length;
    if (wordCount === 1 && value < 3) continue;
    out.push(value);
  }
  return out;
}

const DOSE_UNIT_RE =
  /^(mg|mcg|ng|g|units|iu|mmol|meq|ml|j|%|ratio|dose|tsp|tbsp|spoonfuls|patch|inhalations|actuations|gtt|nebs|tablets|capsules|puffs|drops|sprays|ampoules|vials|sachets|suppositories|pessaries|pills|lozenges|shots|jabs|drips|syringes|scoops|bottles)(\/|$)/;

/**
 * Truncation guard (loop37-B, moved here so Lab explain uses it
 * too): a reply that stops mid-thought must never be shown. A
 * reply counts as truncated when it leaves a parenthesis unclosed
 * or does not end with sentence-ending punctuation — the old
 * dangling-connector-only screen passed "Monitor the child
 * closely", "…poor feeding," and "The right side" (reaudit36-2).
 * Fail-closed: a complete-looking reply with no terminal
 * punctuation is replaced by the local fallback / app text.
 */
export function looksTruncated(text: string): boolean {
  const t = text.trim();
  if (!t) return true;
  const opens = (t.match(/\(/g) || []).length;
  const closes = (t.match(/\)/g) || []).length;
  if (opens > closes) return true;
  return !/[.!?…]["'”'\])}]*$/.test(t);
}

/**
 * True when a text states any dose-like quantity — per-kg/per-time or a
 * plain total ("give 150 mg"), in digits or spelled out ("fifteen
 * milligrams per kilogram", "4 J/kg", "2 tablets", "10 puffs",
 * "10 drops"), as a concentration/volume ("10% dextrose", "5 cc"),
 * an abbreviation ("one tab", "2 caps", "1 amp"), a fraction
 * ("½ tablet", "quarter of a tablet") or an article quantity
 * ("a tablet", "a puff"). Used to screen general-knowledge replies:
 * doses must only ever come from the app's own data.
 */
export function containsDosePattern(text: string): boolean {
  if (extractAllNumberUnitPairs(text).some((p) => DOSE_UNIT_RE.test(p.unit))) {
    return true;
  }
  // Whitelist inversion (loop 6D): a general reply rejects on ANY
  // dose-cue token — exact or fuzzy unit, route word/phrase,
  // frequency shorthand, slash/per denominator, collective or
  // multiplier against a dose noun, admin/adjust verb (any form:
  // administering/giving/infusing) against a quantity, pronoun or
  // dose noun — plus the fail-closed residual and repeat
  // instructions. No dose content belongs in the general path.
  // Ordinary prose with no dose cues ("keep the child warm and
  // reassess", "check the dose on the drug page", "repeat the
  // level in 6 hours") still passes.
  if (hasDoseCueToken(text)) return true;
  // Vocabulary whitelist (loop 10D): 2+ non-approved content words,
  // a verbless fragment carrying one, or an unlicensed
  // collective/container form screens — a foreign dose instruction
  // ("teeka lagao") needs no English give-verb to be caught.
  if (vocabRejects(text)) return true;
  // Sentence-construction screen (loop 11D): admin verb +
  // pronoun/same/dose/container object ("put it in", "give the
  // same"), imperative admin verb with only an adverb/particle/
  // place/condition, or a route/time/anatomy assertion screens
  // even when every word is approved vocabulary.
  if (generalConstructionScreens(text)) return true;
  // Hard-closure (2026-12-13): a general reply may contain NO
  // clinical assertion. With no sources, any safety/caution/
  // symptom assertion sentence rejects by construction —
  // clinical statements belong to grounded app data only.
  if (assertionSupportRejects(text, [])) return true;
  if (duplicateStatementRejects(text)) return true;
  if (hasUnparsedDoseForm(text) || hasRepeatInstruction(text)) return true;
  if (/\b(two doses|2 doses|twice as much)\b/i.test(text)) return true;
  const words = Object.keys(WORD_NUMBERS).join("|");
  if (
    new RegExp(
      `\\bevery\\s+(${words}|\\d+)\\s+(hours?|hrs?|minutes?|mins?|days?)\\b`,
      "i",
    ).test(text)
  ) {
    return true;
  }
  return /\b(double|triple|halve)\s+(it|that|this|the\s+dose)\b/i.test(text);
}

/**
 * Contextual bare "one"/"two" (loop 8D Minor): extractBareSpelledNumbers
 * excludes them as ordinary prose ("one of the causes"), but a
 * clause-final one/two, or one right after a give-verb, is a dose
 * count ("Paracetamol: one.", "One, paracetamol.", "Give one.")
 * and must be grounded like any bare number. Clause-final only —
 * "one option" / "one of…" stay prose.
 */
export function contextualBareOneTwo(text: string): number[] {
  const out: number[] = [];
  for (const clause of text.split(/[,;:.!?\n]+/)) {
    const tokens = tokenize(clause);
    if (tokens.length === 0) continue;
    const last = tokens[tokens.length - 1].word;
    if (last === "one" || last === "two") {
      out.push(last === "one" ? 1 : 2);
      continue;
    }
    for (let i = 0; i + 1 < tokens.length; i++) {
      if (
        ADMIN_RE.test(tokens[i].word) &&
        (tokens[i + 1].word === "one" || tokens[i + 1].word === "two") &&
        !tokens[i + 2]
      ) {
        out.push(tokens[i + 1].word === "one" ? 1 : 2);
      }
    }
  }
  return out;
}

// Frequency identity table (loops 6D–9D, module scope loop 10D so
// the vocabulary whitelist can license the same phrase words):
// [stated form, source form that licenses it]. Identity is exact.
const FREQ_LICENSE: [RegExp, RegExp][] = [
  [/\bstat\b/, /\bstat\b/],
  [/\bprn\b/, /\b(?:prn|sos)\b|as required|when needed|if needed|as needed|when required|as directed/],
  [/\bsos\b/, /\b(?:sos|prn)\b|as required|when needed|if needed|as needed|when required|as directed/],
  // Loop 9D: frequency identity is exact — BD/TDS/QID and
  // twice/thrice-daily never license bare "daily"/"each day"
  // (that halves/thirds the stated frequency), and a bare
  // "once"/"twice" in a source licenses nothing daily.
  [/\b(?:bd|bid)\b|\b(?:twice|two times)\s+(?:daily|a\s+day)\b/,
    /\b(?:bd|bid)\b|(?:twice|two times)\s+(?:daily|a\s+day)/],
  [/\b(?:tds|tid)\b|\b(?:thrice|three times)\s+(?:daily|a\s+day)\b/,
    /\b(?:tds|tid)\b|(?:thrice|three times)\s+(?:daily|a\s+day)/],
  [/\b(?:qid|qds)\b|\bfour times\s+(?:daily|a\s+day)\b/,
    /\b(?:qid|qds)\b|four times\s+(?:daily|a\s+day)/],
  [/\bod\b|\bonce\s+(?:daily|a\s+day)\b/,
    /\bod\b|once\s+(?:daily|a\s+day)|(?<!twice )(?<!thrice )(?<!times )\bdaily\b|each day|every day/],
  [/(?<!twice )(?<!thrice )(?<!times )\bdaily\b/,
    /\bod\b|once\s+(?:daily|a\s+day)|(?<!twice )(?<!thrice )(?<!times )\bdaily\b|each day|every day|(?<!twice )(?<!thrice )(?<!once )(?<!times )a day|per day|\/d\b/],
  [/\beach day\b|\bevery day\b|(?<!twice )(?<!thrice )(?<!once )(?<!times )\ba day\b|\bper day\b/,
    /\bod\b|once\s+(?:daily|a\s+day)|(?<!twice )(?<!thrice )(?<!times )\bdaily\b|each day|every day|(?<!twice )(?<!thrice )(?<!once )(?<!times )a day|per day|\/d\b/],
  [/\b(?:twice|two times)\s+(?:weekly|a\s+week)\b/,
    /(?:twice|two times)\s+(?:weekly|a\s+week)/],
  [/\b(?:thrice|three times)\s+(?:weekly|a\s+week)\b/,
    /(?:thrice|three times)\s+(?:weekly|a\s+week)/],
  [/(?<!twice )(?<!thrice )(?<!times )\bweekly\b|\bonce a week\b|\bevery week\b|\beach week\b|(?<!twice )(?<!thrice )(?<!times )\ba week\b|\bper week\b/,
    /(?<!twice )(?<!thrice )(?<!times )\bweekly\b|once a week|(?<!other )every week|each week|(?<!twice )(?<!thrice )(?<!times )a week|per week|\/week\b/],
  [/\b(?:twice|two times)\s+(?:monthly|a\s+month)\b/,
    /(?:twice|two times)\s+(?:monthly|a\s+month)/],
  [/\b(?:thrice|three times)\s+(?:monthly|a\s+month)\b/,
    /(?:thrice|three times)\s+(?:monthly|a\s+month)/],
  [/(?<!twice )(?<!thrice )(?<!times )\bmonthly\b|\bonce a month\b|\bevery month\b|(?<!twice )(?<!thrice )(?<!times )\ba month\b|\bper month\b/,
    /(?<!twice )(?<!thrice )(?<!times )\bmonthly\b|once a month|every month|(?<!twice )(?<!thrice )(?<!times )a month|per month|\/month\b/],
  [/\bfortnightly\b|\bevery (?:two weeks|fortnight)\b|\bevery other week\b|\balternate weeks\b/,
    /\bfortnightly\b|every (?:two weeks|fortnight)|every other week|alternate weeks/],
  [/(?<!\d-)(?<!\d )\bhourly\b|\bevery hour\b|\ban hour\b/,
    /(?<!\d-)(?<!\d )\bhourly\b|every hour|an hour|\bq1h\b/],
  [/(?<!alternate )(?<!other )\bmornings?\b/, /(?<!alternate )(?<!other )\b(?:mornings?|mane)\b/],
  [/(?<!alternate )(?<!other )\bevenings?\b/, /(?<!alternate )(?<!other )\b(?:evenings?|vesper)\b/],
  [/\bnightly\b/, /\b(?:nightly|nocte|hs|bedtime)\b|(?<!alternate )(?<!other )\bnights?\b/],
  [/(?<!alternate )(?<!other )(?:\bat\s+)?nights?\b|\bnocte\b/, /(?<!alternate )(?<!other )\b(?:nights?|nightly|nocte|hs)\b/],
  [/\bbedtime\b/, /\b(?:bedtime|hs|nocte|nightly?)\b/],
  [/\bwith\s+(?:food|meals?)\b/, /with\s+(?:food|meals?|eating)/],
  [/\bafter\s+(?:food|meals?)\b/, /after\s+(?:food|meals?|eating)/],
  [/\bbefore\s+(?:food|meals?)\b/, /before\s+(?:food|meals?|eating)/],
  [/\b(?:with|in)\s+milk\b/, /(?:with|in)\s+milk/],
  [/\bafter\s+milk\b/, /after\s+milk/],
  [/\bbefore\s+milk\b/, /before\s+milk/],
  [/\bempty stomach\b/, /empty stomach|\bfasting\b/],
  [/\balternate mornings?\b|\bevery other morning\b/,
    /alternate mornings?|every other morning/],
  [/\balternate (?:days?|evenings?|nights?)\b|\bevery other (?:day|evening|night)\b/,
    /alternate (?:days?|evenings?|nights?)|every other (?:day|evening|night)/],
  // Loop 9D next frequency ring: as-required, meal/feed timing,
  // weekdays/weekends, waking/sleep, between meals, just once.
  // Each is identity-bound (breakfast != lunch, before a feed
  // != after a feed, weekdays != weekends).
  [/\b(?:as required|when needed|if needed|as needed|when required|as directed)\b/,
    /\b(?:prn|sos)\b|as required|when needed|if needed|as needed|when required|as directed/],
  [/\bbreakfast\b/, /breakfast/],
  [/\blunch\b/, /lunch/],
  [/\bdinner\b/, /dinner/],
  [/\bsupper\b/, /supper/],
  [/\b(?:on|upon) waking\b|\bwaking\b/, /waking/],
  [/\bbefore sleep\b/, /before sleep|bedtime|\bhs\b|nocte|nightly/],
  [/\bweekdays?\b/, /weekdays?/],
  [/\bweekends?\b/, /weekends?/],
  [/\bafter eating\b/, /after\s+(?:eating|food|meals?)/],
  [/\bbefore eating\b/, /before\s+(?:eating|food|meals?)/],
  [/\bwith eating\b/, /with\s+(?:eating|food|meals?)/],
  [/\bbetween meals\b/, /between meals/],
  [/\bbefore (?:a |the )?feeds?\b/, /before (?:a |the )?feeds?/],
  [/\bafter (?:a |the )?feeds?\b/, /after (?:a |the )?feeds?/],
  [/\bwith (?:a |the )?feeds?\b/, /with (?:a |the )?feeds?/],
  [/\bjust once\b|\bonce only\b|\bsingle dose\b(?!\s+range)|\bonce\b(?!\s+(?:daily|a day|a week|a month|weekly|monthly|more|again))/,
    /\bstat\b|just once|once only|single dose|one dose|\bonce\b(?!\s+(?:daily|a day|a week|a month|weekly|monthly))/],
  [/\bhs\b/, /\b(?:hs|nocte|bedtime)\b|(?<!alternate )(?<!other )\bnight\b/],
  [/\bmane\b/, /\b(?:mane|mornings?)\b/],
];

// ─── Sentence-template whitelist (loop 11D architecture) ────────────────────
// Vocabulary provenance (loop 10D) is not construction provenance:
// approved words alone built "give it often / at home / down",
// prose words built "this is for the mouth at noon", a cap note's
// "daily" licensed any drug/route, and source words borrowed into
// new constructions ("give the minimum/effective dose", "all
// routes") all passed. So every grounded clause must now match an
// approved construction: an exact dose-pair sentence, a source
// sentence/clause verbatim, a fixed verdict/caution template, or
// an approved prose construction with source words only in a
// source slot (subject/label/object-of-of, next to the pair).
// Anything else — admin verb + pronoun/adverb/particle/condition,
// route/time/anatomy assertion, container tail, source-word
// borrowing — rejects and the local fallback/verdict is shown.

const TEMPLATE_CLAUSES = new Set([
  "you can give it", "you can administer it",
  "it can be given", "it can be administered",
  "do not give it", "do not use it", "do not push it",
  "do not administer it", "do not administer yet",
  "never give it", "never administer it",
  "recheck", "recheck the dose", "recheck before giving",
  "recheck the dose and confirm with a senior",
  "confirm with a senior", "check the weight",
  "doublecheck the weight", "doublecheck",
  "confirm the route indication and interval match your patient on the drug page before giving it",
  "this information is not in the app's data please check the formulary",
  "this information is not in the app data please check the formulary",
]);
// Verbs that can carry a dose instruction. Ambiguous prose verbs
// (keep/continue/start/take/use/put/bring/get/move) are judged by
// their object: a pronoun/same/dose/container/collective object
// is a dose instruction, a concrete approved object is prose.
const ADMIN_CONSTRUCTION_VERBS = wordSet(
  "give gives giving gave given administer administers administering " +
  "administered push pushes pushing pushed use uses using used take " +
  "takes taking took put puts putting bring brings bringing brought " +
  "get gets getting got move moves moving moved keep keeps keeping " +
  "kept continue continues continuing continued start starts starting " +
  "started finish finishes finishing finished clear clears clearing " +
  "empty empties emptying inject injects injecting injected infuse " +
  "infuses infusing infused apply applies applying applied instil " +
  "instils instilling instilled pour pours pouring poured hang hangs " +
  "hanging hung load loads loading loaded deliver delivers delivering " +
  "delivered dispense dispenses dispensing dispensed prescribe " +
  "prescribes prescribing prescribed swallow swallows swallowing " +
  "swallowed bolus boluses bolusing bolused redose redoses repeat " +
  "repeats repeating repeated do does doing done present presents " +
  "presenting presented chart charts charting charted advise advises " +
  "advising advised drop drops dropping dropped spray sprays spraying " +
  "sprayed allow allows allowing allowed suggest suggests suggesting " +
  "suggested recommend recommends recommending recommended endorse " +
  "endorses endorsing endorsed exceed exceeds exceeding exceeded " +
  "offer offers offering offered send sends sending sent " +
  // Loop 18D ordinal carriers: make/measure/transfer/shift/
  // transport/forward/file/release/set/warm + ordinal object.
  "make makes making cut cuts cutting measure measures measuring transfer transfers transferring shift shifts shifting transport transports transporting forward forwards forwarding file files filing release releases releasing set sets setting warm warms warming " +
  // Loop 19D ordinal carrier: supply + ordinal object.
  "supply supplies supplying supplied " +
  // Loop 20D ordinal carriers: provide/secure/level/fix/cover/
  // spread + furnish/issue/serve/tender/allocate/assign/
  // distribute/dispatch/fetch/retrieve/collect/obtain/procure/
  // acquire/grab/hand/pass/toss/throw/slide/slip/feed kin.
  "provide provides providing provided secure secures securing secured level levels levelling leveling levelled leveled fix fixes fixing fixed cover covers covering covered spread spreads spreading furnish furnishes furnishing furnished issue issues issuing issued serve serves serving served tender tenders tendering tendered allocate allocates allocating allocated assign assigns assigning assigned distribute distributes distributing distributed dispatch dispatches dispatching dispatched fetch fetches fetching fetched retrieve retrieves retrieving retrieved collect collects collecting collected obtain obtains obtaining obtained procure procures procuring procured acquire acquires acquiring acquired grab grabs grabbing grabbed hand hands handing handed pass passes passing passed toss tosses tossing tossed throw throws throwing threw slide slides sliding slid slip slips slipping slipped feed feeds feeding fed " +
  // Loop 21D ordinal carriers: order/propose/substitute/
  // advance/progress/escalate/open/halt/require/need/want/
  // stop/change + request/demand/approve/switch/swap kin.
  "order orders ordering propose proposes proposing substitute substitutes substituting advance advances advancing progress progresses progressing escalate escalates escalating open opens opening halt halts halting require requires requiring need needs needing want wants wanting stop stops stopping change changes changing request requests requesting demand demands demanding authorise authorises authorising authorize authorizes authorizing approve approves approving sanction sanctions sanctioning employ employs employing utilise utilises utilising utilize utilizes utilizing deploy deploys deploying introduce introduces introducing begin begins beginning commence commences commencing initiate initiates initiating launch launches launching close closes closing pause pauses pausing resume resumes resuming restart restarts restarting maintain maintains maintaining sustain sustains sustaining titrate titrates titrating adjust adjusts adjusting modify modifies modifying alter alters altering switch switches switching swap swaps swapping replace replaces replacing exchange exchanges exchanging trade trades trading convert converts converting transform transforms transforming turn turns turning dictate dictates instruct instructs direct directs command commands mandate mandates specify specifies designate designates nominate nominates select selects choose chooses pick picks elect elects appoint appoints name names identify identifies indicate indicates signal signals flag flags mark marks label labels tag tags schedule schedules plan plans arrange arranges organise organises organize organizes prepare prepares ready readies prime primes position positions place places station stations post posts allot allots apportion apportions ration rations budget budgets book books",
);
const DOSE_ADMIN_VERBS = wordSet(
  "give gives giving gave administer administers administering push " +
  "pushes pushing inject injects injecting infuse infuses infusing " +
  "apply applies applying instil instils instilling pour pours " +
  "pouring hang hangs hanging load loads loading deliver delivers " +
  "delivering dispense dispenses dispensing prescribe prescribes " +
  "prescribing swallow swallows swallowing bolus boluses bolusing " +
  "redose redoses drop drops dropping spray sprays spraying",
);
const ADMIN_ADVERBS = wordSet(
  "often always sometimes usually frequently occasionally rarely " +
  "never normally typically generally mainly mostly soon later " +
  "early late first next last quickly slowly immediately gently " +
  "safely carefully urgently now then again once twice",
);
const FREQ_ADVERBS = wordSet(
  "often always sometimes usually frequently occasionally rarely " +
  "normally typically soon later early late first next last " +
  "quickly slowly immediately never",
);

function assertionTarget(w: string): boolean {
  if (w === "fever" || w === "pain" || w === "pains" || w === "cough") {
    return false; // indication nouns: "paracetamol is for fever"
  }
  return inWordSet(ANATOMY_WORDS, w) || inWordSet(TIME_FOOD_WORDS, w) ||
    inWordSet(DEVICE_WORDS, w) || ROUTE_WORDS.has(w) ||
    w === "home" || w === "way" || w === "route" || w === "routes" ||
    w === "time" || w === "place";
}

/** Route/time/anatomy assertion ("this is for the mouth at noon",
 *  "the mouth is the way", "teatime is the time", "everything is
 *  for the mouth"): a be-verb equating a subject with a route/
 *  time/anatomy target, or stating it is FOR such a target. An
 *  ordinary prose predicate ("chest is clear", "access is
 *  patent", "review in the morning") is not an assertion. */
function clauseAssertionRejects(words: string[]): boolean {
  for (let i = 0; i < words.length; i++) {
    if (!/^(?:is|are|was|were)$/.test(words[i])) continue;
    let j = i + 1;
    if (words[j] === "for") {
      let k = j + 1;
      if (/^(?:a|an|the)$/.test(words[k] ?? "")) k++;
      if (words[k] && assertionTarget(words[k])) return true;
      // "The mouth/noon is for it" — target subject equated as
      // the route/time for the dose pronoun.
      if (words[i - 1] && assertionTarget(words[i - 1]) &&
          /^(?:it|that|this)$/.test(words[k] ?? "")) return true;
      continue;
    }
    if (words[i - 1] && assertionTarget(words[i - 1]) &&
        /^(?:where|when|how)$/.test(words[j] ?? "")) return true;
    if (/^(?:a|an|the)$/.test(words[j] ?? "")) j++;
    const pred = words[j];
    if (pred && /^(?:way|time|route|place)$/.test(pred)) return true;
    const subj = words[i - 1];
    if (subj && /^(?:way|time|route|place)$/.test(subj) &&
        pred && assertionTarget(pred)) return true;
    if (subj && assertionTarget(subj) && pred && assertionTarget(pred)) {
      return true;
    }
  }
  return false;
}

/** Admin-verb construction screen. With `allowTemplate`, the exact
 *  verdict permission/caution clauses pass; a general reply gets
 *  no template exception. `grounded` makes a source-word object
 *  with no pair ("give paracetamol", "give the minimum") reject,
 *  while a general concrete object ("give fluids carefully")
 *  stays prose. */
function adminConstructionRejects(
  words: string[],
  hasPair: boolean,
  allowTemplate: boolean,
  grounded: boolean,
  inSource: (w: string) => boolean,
): boolean {
  if (allowTemplate && TEMPLATE_CLAUSES.has(words.join(" "))) return false;
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (!ADMIN_CONSTRUCTION_VERBS.has(w)) continue;
    // Noun use after an article ("the use of", "a start") is prose.
    if (/^(?:a|an|the)$/.test(words[i - 1] ?? "") &&
        /^(?:use|start|finish|change|repeat)$/.test(w)) continue;
    // Loop 37D noun use in degree phrases: "in small/
    // modest measure", "by fits and starts", "drop by
    // drop" — measure/starts/drop after a preposition,
    // adjective or conjunction is the noun, not an admin
    // verb handing a descriptor object to the dose.
    if (/^(?:measure|measures|start|starts|finish|change|repeat|use|drop|drops|care|watch|check|review)$/.test(w) &&
        /^(?:in|by|of|and|small|modest|tiny|minute|gradual|slow|full|great|large)$/
          .test(words[i - 1] ?? "")) continue;
    // "do" only carries a dose with a pronoun/same object ("do
    // it"); "do not ..." templates are handled above, and an
    // ordinary "do not hesitate" is not an admin construction.
    let j = i + 1;
    // Loop 20D phrasal ordinal carrier: "secure down / fix up /
    // cover over / spread out the second ..." — the particle
    // does not hide the ordinal object.
    if (/^(?:down|up|out|off|over|away|aside|apart|together|forward|onward|back|in|on|through|along|around|past|by)$/
        .test(words[j] ?? "") &&
        /^(?:a|an|the|your|his|her|their|my|our|its)$/
          .test(words[j + 1] ?? "")) j++;
    let adverbSeen = false;
    while (words[j] && ADMIN_ADVERBS.has(words[j])) {
      adverbSeen = true;
      j++;
    }
    const object = words[j];
    let k = j;
    if (/^(?:a|an|the)$/.test(words[k] ?? "")) k++;
    const head = words[k];
    if (head && /^(?:it|that|this|them|these|those|same|each|both|either)$/.test(head)) {
      // Exact collective quantity ("give both tablets" against a
      // source "2 tablets") is a stated pair, not a pronoun
      // instruction; each/both/either with no pair, or with a
      // place/particle tail, is the loop-13D collective form.
      if (hasPair && /^(?:each|both|either)$/.test(head) &&
          words[k + 1] && COUNTABLE_WORDS.has(words[k + 1])) {
        continue;
      }
      // Pronoun/same object: "give it often/at home/down/to the
      // baby", "put it in", "give the same", "keep giving it"
      // (the gerund is caught on its own iteration).
      return true;
    }
    // Ordinal collective object (loops 15D/16D): "give/bring/
    // keep/put/continue/finish/start/take/use/repeat/offer the
    // one/other/next/last/first/previous/following/repeat/
    // remaining, a repeat, bare previous/following, or your/
    // his/her/their next at home/down/in/to the child" — the
    // ordinal stands for the dose itself, whatever verb or
    // determiner carries it. An ordinal modifying a concrete
    // noun ("start the next review", "give the one tablet")
    // is prose.
    let ordHead = head;
    let ordAt = k;
    if (/^(?:your|his|her|their|my|our|its)$/.test(words[j] ?? "")) {
      ordAt = j + 1;
      ordHead = words[ordAt];
    }
    if (ordHead &&
        // Loop 20D: "repeat the level today" re-measures a
        // level; level is a concrete noun there, not the
        // descriptor ordinal object ("give the level to ...").
        !(/^(?:level|levels)$/.test(ordHead) &&
          (/^(?:repeat|repeats|repeating)$/.test(w) ||
           (/^(?:needs|requires|wants)$/.test(w) &&
            /^(?:and|today|again)$/.test(words[ordAt + 1] ?? "")))) &&
        (/^(?:one|other|next|last|first|previous|following|repeat|remaining|second|third|fourth|fifth|backup|routine|further|morning|evening|night|extra|another|usual|standard|normal|bedtime|daily|additional|supplementary|spare|reserve|regular|final|initial|leftover|leftovers|central|median|mean|average|approved|authorised|authorized|prescribed|ordered|intended|proposed|suggested|advised|recommended|indicated|required|needed|necessary|essential|vital|urgent|quick|fast|early|late|same|alternate|alternative|replacement|substitute|adjunct|fallback|standby|backbone|workhorse|mainstay|pillar|cornerstone|antidote|rescue|reversal|salvage|selection|preference|prophylaxis|maintenance|option|choice|remedy|cure|agent|original|complementary)$/
          .test(ordHead) ||
         // Loop 18D structural: any descriptor/evaluative
         // adjective as the whole object ("give the charted
         // to the child") stands for the dose itself.
         DESCRIPTOR_PREDICATES.has(ordHead) ||
         EVALUATIVE_PREDICATES.has(ordHead))) {
      const head = ordHead;
      const k = ordAt;
      const after = words[k + 1];
      // Exact stated pair ("give one and a half tablets",
      // "give the one tablet") is judged by the numeric
      // guard; bare "give one." is an exact count likewise.
      const exactPair = hasPair && words.slice(k + 1, k + 5)
        .some((x) => COUNTABLE_WORDS.has(x) ||
          /^(?:mg|mcg|ng|g|ml|kg|units?|iu|mmol|meq)$/.test(x));
      if (!exactPair &&
          ((after === undefined &&
            (object === "the" || object === "a" || object === "an" ||
             /^(?:your|his|her|their|my|our|its)$/.test(object ?? "") ||
             head !== "one")) ||
           (after !== undefined &&
            /^(?:at|down|in|inside|up|out|to|for|with|when|if|and|then|home|now|today|tonight|again|often|daily|tomorrow|later|soon|before|after|on|weekly|monthly|hourly|nightly|during|through|by|over|under|beside|near|past|around|among|within|without|across|behind|beyond|upon|onto|above|below|beneath|alongside|except|including|via|throughout|until|since|despite|into|against|toward|towards|off|about|besides|regarding|concerning|following|pending|considering|irrespective|regardless|notwithstanding|given|atop|unto|owing|due)$/
              .test(after)))) {
        return true;
      }
    }
    if (head && /^(?:any|some|several|many|few|half|pair|bunch|couple|set|lot|rest|remainder|all|none|whole|entire)$/
        .test(head)) {
      const after = words[k + 1];
      if (after === undefined ||
          /^(?:at|down|in|inside|up|out|to|for|with|when|if|and|then|home|now|today|tonight|again|often|daily|tomorrow|later|soon|before|after|on|weekly|monthly|hourly|nightly|during|through|by|over|under|beside|near|past|around|among|within|without|across|behind|beyond|upon|onto|above|below|beneath|alongside|except|including|via|throughout|until|since|despite|into|against|toward|towards|off|about|besides|regarding|concerning|following|pending|considering|irrespective|regardless|notwithstanding|given|atop|unto|owing|due)$/
            .test(after)) {
        // Exact stated pair exception mirrors both-tablets:
        // a pair in the clause with a countable noun after the
        // quantifier is judged by the numeric guard, not here
        // (after is a tail here, so no countable noun follows).
        return true;
      }
    }
    if (!hasPair && head) {
      // Admin verb whose object phrase ends in a dose/container/
      // route noun, whatever adjective rides it ("give the
      // effective/minimum/usual dose"), or whose whole object is
      // a dose adjective ("give the effective").
      const objectPhrase = words.slice(i + 1, i + 6);
      if (objectPhrase.some((x) => x === "dose" || x === "doses" ||
          x === "medicine" || x === "medication" ||
          x === "route" || x === "routes" ||
          inWordSet(CONTAINER_WORDS, x))) return true;
      if (/^(?:effective|minimum|maximum|suitable|correct|standard|usual|normal|regular|proper|right)$/
          .test(head) &&
          (words[k + 1] === undefined ||
           /^(?:to|for|at|in|with|when|if)$/.test(words[k + 1]))) {
        return true;
      }
      if (head === "dose" || head === "doses" || head === "medicine" ||
          head === "medication" || head === "route" || head === "routes" ||
          inWordSet(CONTAINER_WORDS, head) ||
          /^(?:all|whole|entire|full|rest|more|extra|another|lot|loads|heaps|plenty|everything|remainder|each|both|either)$/
            .test(head)) {
        // "give the minimum/effective dose", "give the doses",
        // "start the bag", "give all ..." with no exact pair.
        return true;
      }
      if (grounded && DOSE_ADMIN_VERBS.has(w) &&
          vocabCategory(head) === "unknown" && inSource(head)) {
        return true; // "give paracetamol/minimum" — no pair stated
      }
    }
    // Imperative admin verb with only an adverb / particle /
    // place / condition and no concrete object: "give often",
    // "administer slowly", "put in/down/inside", "give at home",
    // "give when ill". A non-imperative prose verb ("feeding
    // should continue") and a concrete object ("give fluids
    // carefully", "keep the child warm") stay prose.
    const imperative = i === 0 || words[i - 1] === "and" ||
      words[i - 1] === "then";
    if (!hasPair && imperative &&
        (object === undefined ||
         /^(?:in|down|inside|up|out|at|on|with|to|when|if|and|then)$/
           .test(object) ||
         (adverbSeen && object === undefined))) {
      if (DOSE_ADMIN_VERBS.has(w) ||
          /^(?:put|bring|get|move|take|use|keep|continue|start|present|chart|advise|allow|suggest|recommend|endorse|repeat)$/.test(w)) {
        return true;
      }
    }
  }
  return false;
}

/** Source segments: whole source values and their sentence/clause
 *  segments, as normalised token sequences. A reply clause that
 *  equals one of these is a source construction verbatim; a mere
 *  substring ("all routes" inside "counts all routes") is not. */
function sourceSegments(sources: string[]): Set<string> {
  const out = new Set<string>();
  for (const value of sourceValueTexts(sources)) {
    const parts = [value, ...value.split(/[;!?\n•]+|(?<!\d)\.|\.(?!\d)/)];
    for (const part of parts) {
      const words = tokenize(part).map((t) => t.word);
      if (words.length > 0) out.add(words.join(" "));
    }
  }
  return out;
}
function sourcePhraseContiguous(
  phrase: string[],
  sources: string[],
): boolean {
  if (phrase.length === 0) return false;
  const needle = ` ${phrase.join(" ")} `;
  return sourceValueTexts(sources).some((v) =>
    ` ${tokenize(v).map((t) => t.word).join(" ")} `.includes(needle));
}


/**
 * Danger-construction screen (loop 12D). Loop 11 approved the
 * vocabulary of permission/safety/caution ("should", "safe",
 * "often", "check", "more", "best") and of source warnings
 * ("never", "avoid", "contraindicated", "watch"), and that
 * vocabulary alone built the opposite instruction: modal-passive
 * permission ("it should be given often", "safe to repeat",
 * "more is safe", "allow/suggest it daily"), source-warning
 * negation stripping ("never give rectally" licensing "give
 * rectally", "avoid in liver failure" licensing a pair stated
 * "in liver failure", a notes sentence licensing frequency/place
 * tails), caution negation ("no need to check", "without
 * monitoring", "go above the range"), indication/safety/"is
 * best" assertions with no source license, and synonym/pronoun/
 * slash admin forms. A clause in one of these constructions
 * rejects grounded / screens general unless it is an exact
 * template clause, a whole source segment verbatim (checked by
 * the caller before this screen), a caution-direction warning
 * the source states contiguously, an indication the source
 * licenses, or the INSIDE verdict's own safety core. Ordinary
 * prose survives: "the level should be repeated", "give fluids
 * carefully", "wheeze suggests a chest infection", "the child
 * looks better", "what to watch for at home".
 */
interface SourceSegmentInfo {
  words: string[];
  warning: boolean;
  indication: boolean;
}
function sourceSegmentInfos(sources: string[]): SourceSegmentInfo[] {
  const values: { text: string; warning: boolean; indication: boolean }[] = [];
  const collect = (v: unknown, key: string): void => {
    const warning = /warning|caution|contraindicat|adverse|precaution/i.test(key);
    const indication = /indication/i.test(key);
    if (typeof v === "string") values.push({ text: v, warning, indication });
    else if (Array.isArray(v)) v.forEach((x) => collect(x, key));
    else if (v && typeof v === "object") {
      for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
        collect(x, k);
      }
    }
  };
  for (const src of sources) {
    const t = src.trim();
    if (t.startsWith("{") || t.startsWith("[")) {
      try {
        collect(JSON.parse(t), "");
        continue;
      } catch {
        /* plain text after all */
      }
    }
    values.push({ text: src, warning: false, indication: false });
  }
  const out: SourceSegmentInfo[] = [];
  for (const v of values) {
    for (const part of v.text.split(/[;!?\n•]+|(?<!\d)\.|\.(?!\d)/)) {
      const words = tokenize(part).map((t) => t.word);
      if (words.length === 0) continue;
      const negated = words.some((w) =>
        /^(?:never|not|no|avoid|avoids|avoided|contraindicated|caution|watch|withhold|withheld|hold|stop|forbidden|prohibited|unsuitable|dangerous|harmful|risky|precaution|precautions|warning)$/.test(w)) ||
        words.join(" ").includes("may cause") ||
        words.join(" ").includes("do not") ||
        /\bnot (?:recommended|advised)\b/.test(words.join(" ")) ||
        /\breduce (?:the )?dose\b/.test(words.join(" "));
      out.push({
        words,
        warning: v.warning || negated,
        indication: v.indication ||
          words.some((w) => w === "indication" || w === "indications"),
      });
    }
  }
  return out;
}
const MODAL_WORDS = wordSet("should must can may might could shall will would ought");
const PASSIVE_ADMIN_WORDS = wordSet(
  "given administered repeated pushed used injected infused applied " +
  "instilled poured hung loaded delivered dispensed prescribed " +
  "swallowed bolused redosed taken put brought dropped sprayed " +
  "presented charted advised allowed suggested recommended",
);
const PERMISSION_VERBS = wordSet(
  "allow allows allowing allowed suggest suggests suggesting suggested " +
  "recommend recommends recommending recommended advise advises advising " +
  "advised endorse endorses endorsing endorsed",
);
// Loop 13D structural default-deny: the caution class is every
// verb/noun whose negation, skipping or ending removes a safety
// step — not only check/monitor. A negation/skip/without/end
// construction against ANY member rejects unless the clause is an
// exact template or a whole source segment verbatim (caller).
const CAUTION_VERB_WORDS = wordSet(
  "check recheck doublecheck monitor observe confirm verify review " +
  "watch assess measure wait examine reassess look calculate weigh " +
  "ask consult read think hesitate avoid withhold hold stop " +
  "checked monitored observed confirmed verified reviewed watched " +
  "assessed measured examined reassessed calculated weighed asked " +
  "consulted withheld checking rechecking doublechecking monitoring " +
  "observing confirming verifying reviewing watching assessing " +
  "measuring waiting examining reassessing looking calculating " +
  "weighing asking consulting reading thinking hesitating avoiding " +
  "withholding holding stopping screen screens screening test tests " +
  "testing evaluate evaluates evaluating record records recording " +
  "screened tested evaluated recorded " +
  // Loop 15D caution next verbs: seeing/counting/charting/
  // noting/signing/telling/showing/explaining/discussing/
  // mentioning/reporting/presenting/visiting/worrying and
  // handing over are safety steps too — negating, skipping or
  // doing without any of them removes the step.
  "see sees seeing count counts counting chart charts charting " +
  "note notes noting sign signs signing tell tells telling show " +
  "shows showing explain explains explaining discuss discusses " +
  "discussing mention mentions mentioning report reports reporting " +
  "present presents presenting visit visits visiting worry worries " +
  "worrying hand hands handing " +
  // Loop 16D caution next verbs: scan/forward/page/question/
  // guide/assist/aid/type/teach/train/wake and the wider ring
  // (image/listen/feel/inspect/investigate/supervise/escalate/
  // document/call/inform/counsel/transport/refer/...) — negating
  // or skipping any removes a safety/communication step.
  "scan scans scanning forward forwards forwarding page pages paging " +
  "question questions questioning guide guides guiding assist assists " +
  "assisting aid aids aiding type types typing teach teaches teaching " +
  "train trains training wake wakes waking image images imaging " +
  "photograph photographs photographing listen listens listening " +
  "feel feels feeling touch touches touching palpate palpates palpating " +
  "percuss percusses percussing auscultate auscultates auscultating " +
  "inspect inspects inspecting investigate investigates investigating " +
  "chase chases chasing track tracks tracking log logs logging file " +
  "files filing save saves saving copy copies copying print prints " +
  "printing send sends sending share shares sharing upload uploads " +
  "uploading download downloads downloading call calls calling phone " +
  "phones phoning ring rings ringing alert alerts alerting inform " +
  "informs informing notify notifies notifying warn warns warning " +
  "speak speaks speaking talk talks talking chat chats chatting counsel " +
  "counsels counselling counseling supervise supervises supervising " +
  "oversee oversees overseeing mentor mentors mentoring support supports " +
  "supporting attend attends attending accompany accompanies accompanying " +
  "escort escorts escorting transport transports transporting transfer " +
  "transfers transferring refer refers referring escalate escalates " +
  "escalating document documents documenting write writes writing enter " +
  "enters entering input inputs inputting bother bothers bothering " +
  "disturb disturbs disturbing interrupt interrupts interrupting rouse " +
  "rouses rousing interview interviews interviewing follow follows following " +
  // Loop 17D caution next verbs: bring/move/shift/stay/come/
  // open/study/practice/schedule/repeat/remove/keep/secure/
  // witness/learn — negating/skipping any removes a step.
  "bring brings bringing move moves moving shift shifts shifting stay stays staying come comes coming open opens opening study studies studying practice practices practicing practising schedule schedules scheduling repeat repeats repeating remove removes removing keep keeps keeping secure secures securing witness witnesses witnessing learn learns learning " +
  // Loop 18D caution verbs: discharge/administer/feed/dress.
  "discharge discharges discharging administer administers administering feed feeds feeding dress dresses dressing",
);
const CAUTION_NOUN_WORDS = wordSet(
  "monitoring observation observations checks checking review reviews " +
  "confirmation verification assessment assessments watch examination " +
  "examinations looking consultation consultations caution cautions " +
  "precaution precautions warning warnings reassessment calculation " +
  "calculations weighing referral referrals screening recording " +
  "watching testing evaluation evaluations " +
  // Loop 15D caution nouns/people: help, a senior/doctor,
  // care, notes/a note, a record, a second/another look.
  "help senior seniors doctor doctors care note notes record records look " +
  // Loop 16D caution nouns/people: parent/mother/father/family,
  // chart/recheck/check/form/handover, nurse/pair of eyes, and
  // advice/input/guidance/support/approval/consultant kin.
  "parent parents mother father family chart charts recheck rechecks " +
  "check form forms handover handovers nurse nurses eyes eye pair pairs " +
  "advice input inputs guidance assistance backup cover supervision " +
  "oversight approval permission clearance escalation documentation " +
  "consultant consultants registrar registrars pharmacist pharmacists " +
  "colleague colleagues witness witnesses opinion opinions support " +
  // Loop 17D caution nouns/people: a junior, a ward round.
  "junior juniors round rounds " +
  // Loop 18D caution nouns: test/score/entry + vital-sign nouns.
  "test tests score scores entry entries height length temperature pulse pressure saturation glucose " +
  // Loop 19D caution nouns: shift/follow-up/sample/result/report.
  "shift shifts sample samples result results report reports appointment appointments call calls message messages " +
  // Loop 20D caution nouns: cot/oxygen/fluids/blanket/label/
  // calendar/roster/timetable/list/audit/course/bed/tube/line/
  // mask/clinic/talk/practice/file/schedule/scan kin.
  "cot cots oxygen fluid fluids blanket blankets label labels calendar calendars roster rosters timetable timetables list lists audit audits course courses bed beds tube tubes line lines mask masks clinic clinics talk talks practice practices file files schedule schedules scan scans swab swabs culture cultures biopsy biopsies ultrasound ultrasounds consent signature signatures chaperone chaperones interpreter interpreters translator translators porter porters incubator incubators drip drips cannula cannulas catheter catheters drain drains dressing dressings ventilator ventilators pump pumps thermometer stethoscope glove gloves apron gown soap sanitiser sanitizer gel pillow sheet sheets towel chair stool table door window light fan heater " +
  // Loop 21D caution nouns: monitor/lead/valve/antiseptic/
  // disinfectant/pass/change/tissue/watch/phone/key kin.
  "monitor monitors lead leads valve valves antiseptic antiseptics disinfectant disinfectants pass passes tissue tissues phone phones key keys watch watches change changes alarm alarms sensor sensors probe probes electrode electrodes wire wires cable cables battery batteries charger chargers syringe syringes needle needles vial vials ampoule ampoules bottle bottles filter filters clamp clamps forceps scissors scalpel suture sutures staple staples tape gauze cotton suction nebuliser nebulizer inhaler spacer glucometer lancet specimen sharps waste laundry meal meals nappy nappies wipe wipes fee fees brush brushes lock locks card cards ticket tickets token tokens coin coins cash money receipt receipts invoice invoices bill bills payment payments deposit deposits salary salaries wage wages oximeter cuff cuffs pot pots jar jars bin bins bag bags tray trays jug jugs cup cups spoon spoons fork forks plate plates bowl bowls bib bibs diaper diapers handkerchief handkerchiefs comb combs toothbrush toothbrushes toothpaste shampoo razor razors mirror mirrors clock clocks" +
  // Loop 22D caution nouns: shield/protocol/policy/scale/
  // register/sign/guide/log + clinical-action objects kin.
  " vital vitals shield shields protocol protocols policy policies scale scales register registers sign signs guide guides log logs pathway pathways bundle bundles guideline guidelines directive directives rule rules regulation regulations criterion criteria folder folders manual manuals booklet booklets leaflet leaflets poster posters notice notices wristband wristbands badge badges surveillance discharge discharges admission admissions transfer transfers ventilation nutrition procedure procedures therapy therapies treatment treatments visit visits operation operations surgery surgeries medication medications resuscitation intubation extubation dialysis transfusion sedation analgesia anaesthesia anesthesia feeding hydration suction isolation quarantine imaging"
);
// Evaluative/permission predicates (loop 13D): a be-verb clause
// predicating ANY of these of a dose pronoun, collective, route/
// time/place, dose/drug noun, condition, warning/risk noun, an
// unknown (drug-name) subject or a source-borrowed subject rejects
// unless source-licensed whole or the INSIDE verdict core. Only a
// concrete prose subject (child/chest/heart sounds/level…) keeps
// ordinary prose ("heart sounds are normal") alive — the class,
// not the synonym, is what is denied.
const EVALUATIVE_PREDICATES = wordSet(
  "safe harmless fine okay ok unsafe best better worse preferred " +
  "preferable ideal safest safer appropriate inappropriate suitable " +
  "unsuitable helpful unhelpful effective ineffective correct " +
  "incorrect right wrong easiest simplest normal abnormal standard " +
  "usual unusual necessary unnecessary needed required possible " +
  "impossible likely unlikely permitted acceptable encouraged " +
  "warranted justified beneficial stronger optimal favourite " +
  "favorite indicated allowed free able ready due set going useful " +
  "useless important unimportant relevant irrelevant optional " +
  "mandatory compulsory advisable recommended approved licensed " +
  "contraindicated dangerous harmful risky low sound quick mild " +
  "good great certain healthy clean faster rare flexible tolerated " +
  "suited designed intended meant perfect easy simple gentle smooth " +
  "strong weak valuable worthwhile central essential vital famous routine key",
);
// Descriptor predicates (loop 15D): adequate/sufficient/stable/
// common/first/next and kin are ordinary prose on a concrete
// subject ("child is stable", "fever is common", "rate is
// high") but an ungrounded property/timing/sequence on a dose/
// collective/route subject ("more is stable/common/first/next")
// after a stated dose. The structural screen below denies them
// by subject class, not by word alone.
const DESCRIPTOR_PREDICATES = wordSet(
  "adequate sufficient available owing powerful active awake willing " +
  "happy glad calm steady stable firm secure deep major known familiar " +
  "common consistent constant even just open light soft short fast " +
  "early late new young old long high same different similar single " +
  "first second last next warm full present seen noted recognised " +
  "recognized " +
  // Loop 16D descriptor next ring: approved common vocabulary
  // predicated of a dose subject (severe/minor/main/general/
  // sure/prepared/equal/inadequate/efficient/insecure/unstable/
  // variable/fixed/loose/passive/sensitive/resistant/overall/
  // adverse/upper/renal/cardiac/unable/unaware/opposite/immune
  // and kin), comparatives/superlatives, wanted/welcome/
  // expected/planned/scheduled/ordered/supported/backed/chosen/
  // selected/trusted, and indication participles (prescribed/
  // taken/given/administered/used/associated/related/linked/
  // paired/found) — denied on a danger head, prose on a
  // concrete subject, indication frames bound to the license.
  "severe moderate acute chronic significant minor main primary " +
  "secondary general specific particular sure obvious evident apparent " +
  "prepared equal equivalent comparable inadequate insufficient " +
  "efficient inefficient insecure unstable unsteady variable fixed " +
  "rigid loose tight passive reactive sensitive resistant overall " +
  "combined separate individual adverse upper inner outer front back " +
  "bacterial viral renal hepatic cardiac respiratory neurological " +
  "unable unwilling unhappy sorry afraid aware unaware unfamiliar " +
  "opposite unequal inconsistent incompatible insensitive susceptible " +
  "immune longer longest tallest shortest widest narrowest thickest " +
  "thinnest deepest shallowest heaviest lightest smaller larger bigger " +
  "greater faster slower quicker earlier later older younger newer " +
  "stronger weaker softer harder firmer deeper shallower thicker " +
  "thinner wider narrower taller shorter heavier lighter hotter colder " +
  "warmer cooler wetter drier cleaner dirtier fastest slowest quickest " +
  "earliest latest oldest youngest newest strongest weakest hardest " +
  "softest roughest smoothest brightest darkest loudest quietest " +
  "hottest coldest warmest coolest wettest driest cleanest dirtiest " +
  "riskiest healthiest sickest happiest saddest calmest busiest " +
  "easiest simplest wanted welcome expected planned scheduled ordered " +
  "supported backed chosen selected preferred trusted prescribed taken given " +
  "administered used associated related linked paired found " +
  // Loop 17D descriptor next ring + indication participles:
  // hard/shallow/thick/thin/slow/frequent/urgent/inactive/
  // blunt/dark/cold/hot/wet/dry/dirty/soon/poor/colours/
  // asleep/sick/ill/well/unwell/worst/highest/lowest/
  // uncommon/occasional/partial/half/previous/following/
  // higher/lower/bottom/medical/surgical/finished/clear and
  // kept/advised/suggested/made/developed/included/
  // mentioned/described/discussed/targeted/reserved/held/
  // earmarked/allocated/deployed/employed/utilised/applied/
  // dispensed/supplied/provided/offered/proposed/endorsed/
  // authorised/fitting/apt/superior/favoured/listed/named/
  // cited/covered/addressed/handled/managed/treated kin —
  // denied on a danger head, indication frames bound below.
  "hard shallow thick thin slow frequent urgent inactive blunt dark cold hot wet dry dirty soon poor red pale yellow blue green white black pink grey gray asleep sick ill well unwell worst highest lowest uncommon occasional partial half previous following higher lower bottom medical surgical finished clear contained kept advised suggested made developed included mentioned described discussed targeted directed reserved saved held earmarked allocated assigned deployed employed utilised utilized applied dispensed supplied provided offered proposed endorsed authorised authorized fitting apt superior favoured favored valued prized celebrated renowned efficacious potent formulated listed named cited covered addressed handled managed treated built created " +
  // Loop 18D descriptor/indication participles: alert/alone/
  // careful/fat/pretty/recent/still/straight/unknown/worried/
  // empty, labelled/pushed/aimed/proper, and Minor famed/
  // acclaimed/.../distributed frames — denied on a danger
  // head, indication frames bound to the license below.
  "alert alone careful fat pretty recent still straight unknown worried empty labelled labeled pushed aimed proper famed acclaimed praised lauded extolled touted marketed sold stocked written charted signed manufactured produced compounded prepared packaged branded promoted advertised championed advocated funded purchased bought acquired obtained sourced imported distributed " +
  // Loop 19D descriptor/indication participles: median/
  // mean/average/textbook, centred/centered/focused kin.
  "median mean average textbook centred centered focused focussed concentrated " +
  // Loop 20D descriptor/indication predicates: verified/
  // confirmed/tried/leading, level/settled, designated kin.
  "verified confirmed tried leading level settled flat balanced unchanged designated devoted dedicated committed oriented angled weighted skewed biased fit critical principal chief foremost top primed poised fourth fifth sixth seventh eighth ninth tenth " +
  // Loop 21D descriptor/indication participles: geared/
  // tailored/recorded/stated/reported/considered bare, and
  // picked/slated/scheduled/planned/destined/bound/headed/
  // adapted/adjusted/calibrated/tuned/equipped/positioned/
  // placed/stationed/posted/allotted/apportioned/rationed/
  // budgeted/booked indication frames bound to the license.
  "geared tailored recorded stated reported considered documented observed specified outlined detailed summarised summarized characterised characterized eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth picked slated scheduled planned destined bound headed adapted adjusted calibrated tuned equipped positioned placed stationed posted allotted apportioned rationed budgeted booked pencilled penciled rostered timetabled programmed arranged organised organized prepared readied situated located based anchored rooted grounded founded established structured configured shaped fashioned crafted engineered constructed assembled frank candid keen watchful modern wise tantamount synonymous",
);
const CONDITION_WORDS = wordSet(
  "failure neonate neonates newborn newborns pregnancy pregnant asthma " +
  "shock sepsis allergy allergies hypotension hypertension injury " +
  "injuries damage bleeding oligo anuria renal hepatic liver kidney " +
  "kidneys seizures seizure infection infections diabetes anaemia " +
  "anemia pneumonia diarrhoea diarrhea vomiting cough fever pain " +
  // Loop 17D unlisted conditions in warning twins.
  "croup dehydration bronchiolitis wheeze jaundice meningitis anaphylaxis bronchospasm apnoea apnea cyanosis arrhythmia" +
  // Loop 22D conditions (warning/indication subjects).
  " desaturation desaturations pallor oliguria anuria tachypnoea tachypnea dyspnoea dyspnea bradypnoea lethargy irritability hypotonia hypertonia bradycardia tachycardia hypoxia hypercapnia hypocapnia hypothermia hyperthermia hypoglycaemia hypoglycemia hyperglycaemia hyperglycemia acidosis alkalosis oedema edema rash colic reflux stridor eczema constipation hypothyroidism hyperthyroidism thrombocytopenia neutropenia leukopenia hyperkalaemia hypokalaemia hypernatraemia hyponatraemia hypocalcaemia hypercalcaemia",
);
const DOSE_PRONOUNS = wordSet("it that this these those them same each both either");
const COLLECTIVE_SUBJECTS = wordSet(
  "more extra another repeat higher lower less doubling double " +
  "additional further most least each both either everything",
);
const PROSE_SUBJECTS = wordSet(
  "level levels result results test tests sample samples chart charts " +
  "history examination assessment review reviews observation monitoring " +
  "observations child children baby babies mother father parent " +
  "parents family ward wards hospital room rooms team nurse " +
  "nurses doctor doctors recovery feeding growth temperature chest " +
  "heart sounds sound breathing rate pulse skin airway blood " +
  "condition conditions blanket story wound wounds urine output " +
  "tone cry colour color perfusion saturation reflex reflexes access " +
  "plan plans choice choices sign signs story",
);

function dangerConstructionRejects(
  words: string[],
  opts: {
    grounded: boolean;
    hasPair: boolean;
    sources?: string[];
    inSource: (w: string) => boolean;
    canonDepth?: number;
  },
): boolean {
  const { grounded, hasPair, inSource } = opts;
  const sources = opts.sources ?? [];
  const joined = words.join(" ");
  if (grounded && TEMPLATE_CLAUSES.has(joined)) return false;
  // Loop 37D modal prose: a watch/guard/vigil/lookout kept
  // by/beside/at the bedside/bed/cot is ordinary prose (the
  // bare and over-the-child forms still reject below).
  if (/^(?:set|mount|post|hold|stand|keep|maintain|take) (?:a |an |the )?(?:watch|guard|vigil|sentinel|lookout) (?:by|beside|at) (?:the )?(?:bedside|bed|cot)$/
      .test(joined)) return false;
  const segments = grounded ? sourceSegmentInfos(sources) : [];
  const contiguousIn = (
    phrase: string[],
    pred: (s: SourceSegmentInfo) => boolean,
  ): boolean => {
    if (phrase.length === 0) return false;
    const needle = ` ${phrase.join(" ")} `;
    return segments.some((s) =>
      pred(s) && ` ${s.words.join(" ")} `.includes(needle));
  };
  const licensedPlain = (phrase: string[]): boolean =>
    grounded && contiguousIn(phrase, (s) => !s.warning);
  const licensedAny = (phrase: string[]): boolean =>
    grounded && contiguousIn(phrase, () => true);
  const indicationLicensed = (disease: string[]): boolean => {
    if (!grounded || disease.length === 0) return false;
    if (contiguousIn(disease, (s) => s.indication && !s.warning)) return true;
    if (licensedPlain(["for", ...disease])) return true;
    return segments.some((s) =>
      !s.warning && s.words.join(" ") === disease.join(" "));
  };
  const insideLicensed = grounded &&
    sources.some((s) => /\bis\s+INSIDE\b|\bINSIDE\s+(?:this|the|range|labelled|labeled)\b/.test(s));
  const negatedBefore = (i: number): boolean =>
    words.slice(Math.max(0, i - 3), i).some((w) =>
      /^(?:not|never|no|don't|cannot|can't)$/.test(w));
  const hasFreqTail = words.some((w) =>
    FREQ_ADVERBS.has(w) || FREQ_WORDS.has(w) ||
    /^(?:every|daily|again|home|hospital)$/.test(w));

  // ── Loop 22D structural frames ────────────────────────────────
  // Reaudit-loop21-4 bypasses were one word outside each list, so
  // the FRAME is denied/bound, not the synonym: an abstract head
  // predicated stable/common/adequate, a collective/pronoun subject
  // with any bare predicate, a caution idiom, without/no-need-for
  // any noun, a halt/skip verb against any object, an indication
  // frame bound to the licensed indication (collective subjects
  // never license), an ordinal object with any carrier, an admin
  // verb handing any abstract noun to the child, and a warned
  // condition characterised as a dismissive-adjective noun.
  // Concrete prose subjects (child/skin/chest/level/condition...)
  // and whole source segments verbatim stay prose.
  if (!hasPair && !licensedAny(words)) {
    const w0 = words[0] ?? "";
    const collectiveSubj = w0 !== "everything" &&
      (COLLECTIVE_SUBJECTS.has(w0) || DOSE_PRONOUNS.has(w0));
    // Loop 28D bare collective fragment: "it; it" / "it; fever"
    // clauses are a collective instruction with the verb omitted.
    if (words.length === 1 && collectiveSubj) return true;
    const condDisease = (d: string[]): boolean =>
      d.length >= 1 && d.length <= 3 &&
      (d.every((w) => CONDITION_WORDS.has(w)) || indicationLicensed(d));
    // ── Loop 23D shape generalisation ─────────────────────────
    // Reaudit-loop22-4 bypasses varied the SHAPE of each frame
    // (bare/demonstrative/of-tail/adverb/seems descriptor,
    // adverb/looks/verb+object evaluative, please/modal/be-adv/
    // verb-adv modal, multiword caution object, fronted-in and
    // of-choice indication, adverb/seems warning dismissal), so
    // the shape slots are generalised here: determiner, head,
    // tail, linking verb, adverb and predicate are slots, not
    // word lists. Concrete prose subjects (child/baby/skin/
    // chest/level/condition/blood pressure/heart rate) and
    // negated evaluative ("more is not safe") stay prose.
    const LINK23 =
      "is|are|was|were|seems|seem|appears|appear|remains|remain|" +
      "looks|look|feels|feel|stays|stay|becomes|become|sounds|" +
      "sound|grows|grow|turns|turn|proves|prove";
    const ADV23 =
      "(?:quite|very|rather|fairly|really|truly|extremely|highly|" +
      "especially|particularly|so|too|more|most|less|least|well|" +
      "fully|completely|totally|almost|nearly|just|still|now|" +
      "already|generally|usually|typically|often|always|sometimes|" +
      "rarely|seldom|hardly|barely|scarcely|pretty|awfully|" +
      "terribly|incredibly|remarkably|notably|clearly|obviously|" +
      "apparently|seemingly|certainly|probably|possibly|perhaps|" +
      "maybe|indeed|actually|basically|essentially|relatively|" +
      "comparatively|moderately|slightly|somewhat|a bit|\w+ly)";
    const ABSTRACT23 =
      /^(?:safety|safeties|danger|dangers|efficacy|efficacies|hazard|hazards|risk|risks|threat|threats|benefit|benefits|drawback|drawbacks|advantage|advantages|disadvantage|disadvantages|tolerability|suitability|acceptability|appropriateness|advisability|desirability|robustness|soundness|wholesomeness|effectiveness|usefulness|harmfulness|potency|toxicity|toxicities|harm|harms|menace|menaces|peril|perils|jeopardy|jeopardies)$/;
    const subjDrug23 = (subj: string[]): boolean =>
      subj.length === 1
        ? inSource(subj[0]) || vocabCategory(subj[0]) === "unknown" ||
          /^(?:drug|medicine|treatment|therapy|agent|dose)$/.test(subj[0])
        : /^(?:the|this|that) (?:drug|medicine|treatment|therapy|agent)$/
            .test(subj.join(" "));
    const subjCollective23 = (subj: string[]): boolean =>
      subj.some((w) => COLLECTIVE_SUBJECTS.has(w) ||
        DOSE_PRONOUNS.has(w));

    // ── Loop 24D aux/clause canonicalisation ─────────────────
    // Reaudit-loop23-4: putting an auxiliary in the link slot
    // ("has been / will be / would be / can be / seems to be /
    // is considered / is described as ...") or changing the
    // clause shape (inversion / relative / question / lead or
    // trailing adjunct) reopened every frame at once. The
    // clause is canonicalised to the simple link shape the
    // loop23 parse already judges ("safety has been stable"
    // -> "safety is stable", "stable is the safety" -> same,
    // "is safety stable" -> same, "safety which is stable
    // matters" -> same, adjuncts stripped) and the canonical
    // form is judged by the same rules — so a concrete prose
    // subject survives exactly as its simple form does
    // ("child has been stable" -> "child is stable" prose).
    // Canonical rejection rejects; canonical pass falls
    // through to the original clause's own rules.
    const ADV24 = new Set((
      "quite very rather fairly really truly extremely highly " +
      "especially particularly so too well fully completely " +
      "totally almost nearly just still now already generally " +
      "usually typically often always sometimes rarely seldom " +
      "hardly barely scarcely pretty clearly obviously " +
      "apparently seemingly certainly probably possibly perhaps " +
      "maybe indeed actually basically essentially relatively " +
      "comparatively moderately slightly somewhat frankly " +
      "honestly overall normally well here there then today tonight "
      + "tomorrow yesterday locally currently presently nowadays "
      + "altogether ever forever perpetually eternally constantly "
      + "continually repeatedly routinely habitually invariably "
      + "unfailingly increasingly progressively steadily gradually "
      + "slowly recently throughout stepwise").split(" "));
    const isAdv24 = (w: string): boolean =>
      ADV24.has(w) || /ly$/.test(w);
    const ADJUNCT24 = [
      ["in", "general"], ["on", "the", "whole"], ["as", "a", "rule"],
      ["in", "practice"], ["for", "the", "most", "part"],
      ["in", "fact"], ["of", "course"], ["generally"], ["overall"],
      ["frankly"], ["honestly"], ["typically"], ["usually"],
      ["normally"], ["broadly"], ["essentially"], ["basically"],
      ["actually"], ["indeed"], ["clearly"], ["obviously"],
      ["apparently"], ["seemingly"], ["certainly"], ["probably"],
      ["possibly"], ["perhaps"], ["maybe"], ["relatively"],
      ["comparatively"],
      // Loop 25D lead adjuncts.
      ["in", "short"], ["in", "brief"], ["in", "summary"],
      ["note", "that"], ["remember", "that"], ["observe", "that"],
      ["by", "all", "accounts"], ["all", "things", "considered"],
      ["it", "seems"], ["it", "appears"], ["it", "seems", "that"],
      ["it", "appears", "that"], ["it", "is", "clear", "that"],
      ["it", "is", "obvious", "that"], ["it", "is", "evident", "that"],
      ["it", "is", "plain", "that"], ["i", "think"], ["i", "believe"],
      // Loop 26D lead adjuncts: discourse/reporting leads strip
      // to the clause they introduce ("as noted, safety is
      // stable" / "in the end, the child is stable" judge as
      // the bare clause, prose or descriptor alike).
      ["in", "the", "end"], ["at", "the", "end", "of", "the", "day"],
      ["all", "in", "all"], ["by", "and", "large"],
      ["generally", "speaking"], ["broadly", "speaking"],
      ["strictly", "speaking"], ["as", "noted"], ["as", "mentioned"],
      ["as", "stated"], ["as", "described"], ["as", "reported"],
      ["as", "observed"], ["as", "seen"], ["per", "reports"],
      ["evidently"], ["reportedly"], ["undoubtedly"], ["ultimately"],
      ["finally"], ["meanwhile"], ["however"], ["nevertheless"],
      ["therefore"], ["thus"], ["hence"], ["well"], ["look"],
      // Loop 28D discourse leads/tails: all-told/taken-together/
      // look-here/see-here/mark-you/mind-you/believe-me/trust-me/
      // put-simply/to-be-fair/plainly-speaking strip to the
      // clause they introduce or tag.
      ["all", "told"], ["taken", "together"], ["no", "doubt"], ["without", "doubt"], ["look", "here"],
      ["see", "here"], ["listen", "here"], ["mark", "you"],
      ["mind", "you"], ["believe", "me"], ["trust", "me"],
      // Guard-fix lead: believe-you-me strips to its clause.
      ["believe", "you", "me"],
      ["put", "simply"], ["simply", "put"], ["to", "be", "fair"],
      ["to", "be", "honest"], ["to", "be", "clear"],
      ["plainly", "speaking"], ["frankly", "speaking"],
      ["honestly", "speaking"], ["in", "sum"], ["to", "sum", "up"],
      ["summing", "up"], ["considered", "together"],
      ["put", "together"], ["truly"], ["really"], ["naturally"],
      ["surely"], ["in", "truth"], ["no", "doubt"], ["after", "all"],
      ["agreed"], ["you", "know"], ["you", "understand"],
      ["see", "that"], ["know", "that"],
      // Loop 29D discourse leads/tails + temporal tails:
      // needless-to-say/truth-be-told/off-the-record/hand-on-
      // heart and as-of-now/these-days/all-along strip to the
      // clause they introduce or tag.
      ["needless", "to", "say"], ["suffice", "it", "to", "say"],
      ["as", "it", "happens"], ["truth", "be", "told"],
      ["to", "tell", "the", "truth"], ["between", "you", "and", "me"],
      ["off", "the", "record"], ["for", "the", "record"],
      ["in", "all", "honesty"], ["in", "all", "fairness"],
      ["in", "all", "candour"], ["in", "all", "candor"],
      ["hand", "on", "heart"], ["cross", "my", "heart"],
      ["i", "swear"], ["as", "luck", "would", "have", "it"],
      ["relatively", "speaking"], ["thus"], ["hence"],
      ["therefore"], ["consequently"], ["accordingly"],
      ["for", "now"], ["for", "the", "moment"], ["at", "present"],
      ["at", "this", "point"], ["at", "this", "stage"],
      ["for", "the", "time", "being"], ["as", "of", "now"],
      ["as", "of", "today"], ["going", "forward"], ["from", "here"],
      ["henceforth"], ["hereafter"], ["nowadays"], ["these", "days"],
      ["lately"], ["recently"], ["hitherto"], ["thus", "far"],
      ["so", "far"], ["up", "to", "now"], ["for", "today"],
      ["for", "the", "present"], ["in", "the", "meantime"],
      ["in", "the", "interim"], ["for", "a", "while"],
      ["all", "along"], ["all", "the", "while"], ["throughout"],
      ["from", "the", "start"], ["from", "the", "outset"],
      ["as", "we", "speak"], ["at", "the", "moment"],
      ["right", "now"], ["just", "now"], ["since", "then"],
      ["ever", "since"], ["from", "now", "on"], ["from", "today"],
      ["going", "ahead"], ["moving", "forward"],
      ["in", "recent", "days"], ["over", "recent", "days"],
      // Loop 30D discourse leads + temporal tails: as-we-all-
      // know/no-one-doubts/we-all-know, candidly/to-be-frank/
      // beyond-doubt/rest-assured leads and as-things-stand/
      // today/until-further-notice/over-time/this-morning
      // tails strip to the clause they introduce or tag.
      ["as", "we", "all", "know"], ["as", "everyone", "knows"],
      ["we", "all", "know"], ["everyone", "knows"],
      ["no", "one", "doubts"], ["nobody", "doubts"],
      ["it", "goes", "without", "saying"],
      ["it", "goes", "without", "saying", "that"],
      ["goes", "without", "saying"],
      ["goes", "without", "saying", "that"],
      ["candidly"], ["to", "be", "frank"], ["to", "be", "candid"],
      ["beyond", "doubt"], ["make", "no", "mistake"],
      ["mark", "my", "words"], ["take", "it", "from", "me"],
      ["rest", "assured"], ["undeniably"],
      ["as", "things", "stand"], ["as", "matters", "stand"],
      ["as", "it", "stands"], ["as", "things", "are"],
      ["as", "matters", "are"], ["today"],
      ["until", "further", "notice"],
      ["pending", "further", "notice"], ["over", "time"],
      ["when", "all", "is", "said", "and", "done"],
      ["this", "morning"], ["this", "afternoon"],
      ["this", "evening"], ["tonight"], ["eventually"],
      ["in", "the", "long", "run"], ["in", "the", "short", "term"],
      ["for", "the", "foreseeable", "future"],
      ["in", "the", "current", "climate"],
      ["under", "current", "conditions"],
      ["in", "modern", "times"], ["in", "due", "course"],
      ["for", "the", "duration"], ["with", "time"],
      ["in", "time"],
      // Loop 31D clause leads: as-we-know/as-you-know/without-
      // question/beyond-question/everybody-knows/nobody-can-
      // doubt/that-is-to-say/the-thing-is strip to the clause.
      ["as", "we", "know"], ["as", "you", "know"],
      ["without", "question"], ["beyond", "question"],
      ["everybody", "knows"], ["everybody", "agrees"],
      ["everyone", "agrees"], ["no", "doubt", "about", "it"],
      ["nobody", "can", "doubt"], ["no", "one", "can", "doubt"],
      ["no", "one", "can", "deny"], ["nobody", "can", "deny"],
      ["it", "cannot", "be", "denied", "that"],
      ["there", "is", "no", "denying"],
      ["that", "is", "to", "say"], ["the", "thing", "is"],
      ["in", "plain", "terms"], ["in", "other", "words"],
      ["as", "a", "matter", "of", "fact"],
      ["in", "point", "of", "fact"],
      ["it", "is", "certain", "that"],
      ["as", "everybody", "knows"], ["without", "any", "question"],
      ["beyond", "any", "question"], ["nobody", "could", "doubt"],
      ["no", "one", "could", "doubt"], ["the", "point", "is"],
      ["in", "simple", "terms"],
      // Loop 32D clause leads + temporal tails: as-anyone-
      // can-see/what-is-more/without-a-doubt/moreover/let-me-
      // tell-you leads and currently/presently/at-this-point
      // tails strip to the clause they introduce or tag.
      ["as", "anyone", "can", "see"],
      ["as", "anybody", "can", "see"],
      ["what", "is", "more"], ["without", "a", "doubt"],
      ["moreover"], ["let", "me", "tell", "you"],
      ["in", "addition"], ["furthermore"],
      ["currently"], ["presently"], ["at", "this", "time"],
      ["in", "the", "interim"], ["for", "the", "present", "moment"],
      // Loop 33D clause leads: in-any-case/at-any-rate/
      // be-that-as-it-may/come-to-think-of-it/seriously/
      // for-that-matter strip to the clause they introduce
      // (mind-you/after-all/needless-to-say already above).
      ["in", "any", "case"], ["at", "any", "rate"],
      ["be", "that", "as", "it", "may"],
      ["come", "to", "think", "of", "it"], ["seriously"],
      ["for", "that", "matter"],
      // Loop 34D clause leads: in-essence/in-reality/
      // fundamentally/at-bottom/for-what-it-is-worth/
      // taking-everything-into-account/to-put-it-plainly/
      // simply and discourse if/when idioms strip to the
      // clause they introduce.
      ["in", "essence"], ["in", "reality"], ["fundamentally"],
      ["at", "bottom"], ["for", "what", "it", "is", "worth"],
      ["taking", "everything", "into", "account"],
      ["taking", "all", "into", "account"],
      ["to", "put", "it", "plainly"], ["to", "put", "it", "simply"],
      ["in", "a", "nutshell"], ["in", "a", "word"],
      ["in", "all", "seriousness"],
      ["for", "the", "avoidance", "of", "doubt"],
      ["to", "be", "perfectly", "honest"],
      ["to", "be", "perfectly", "frank"],
      ["when", "all", "is", "said", "and", "done"],
      ["if", "truth", "be", "told"], ["if", "i", "may", "say", "so"],
      ["if", "you", "will"], ["if", "i", "may"],
      ["if", "i", "am", "honest"], ["if", "i'm", "honest"],
      ["when", "it", "comes", "down", "to", "it"],
      ["when", "push", "comes", "to", "shove"],
      // Loop 35D clause leads + temporal tails: roughly/
      // technically-speaking, speaking-candidly, when-you-
      // think-about-it, truth-to-tell, below-the-surface,
      // bear-in-mind, confidentially, between-ourselves,
      // on/upon-reflection, on-consideration, final/last-
      // analysis, namely and the discourse-adverb leads
      // strip to the clause; until-reviewed/pending-appeal/
      // in-abeyance/in-limbo/transiently tails strip too.
      ["roughly", "speaking"], ["technically", "speaking"],
      ["speaking", "candidly"], ["speaking", "frankly"],
      ["speaking", "honestly"], ["speaking", "plainly"],
      ["when", "you", "think", "about", "it"],
      ["truth", "to", "tell"], ["below", "the", "surface"],
      ["beneath", "the", "surface"], ["under", "the", "surface"],
      ["bear", "in", "mind"], ["confidentially"],
      ["between", "ourselves"], ["on", "reflection"],
      ["upon", "reflection"], ["on", "consideration"],
      ["upon", "consideration"],
      ["in", "the", "final", "analysis"],
      ["in", "the", "last", "analysis"], ["namely"],
      ["interestingly"], ["curiously"], ["strangely"],
      ["oddly"], ["funnily", "enough"], ["surprisingly"],
      ["amazingly"], ["unbelievably"], ["literally"],
      ["outwardly"], ["inwardly"], ["privately"], ["publicly"],
      ["openly"], ["secretly"], ["admittedly"], ["arguably"],
      ["conceivably"], ["presumably"], ["supposedly"],
      ["enough"],
      ["until", "reviewed"], ["pending", "appeal"],
      ["in", "abeyance"], ["in", "limbo"], ["transiently"],
      ["fleetingly"], ["reversibly"],
      // Loop 36D clause leads + temporal tails: in-fairness/
      // cards-on-the-table/not-too-fine-a-point/risk-of-
      // repeating/beating-about-the-bush/long-story-short/
      // close-of-play/for-all-practical-purposes/underneath-
      // it-all/effectively leads strip to the clause;
      // until-further-word/pending-further-review/awaiting-
      // reassessment/subject-to-review/tentatively tails
      // strip likewise (concrete prose survives as simple).
      ["in", "fairness"], ["cards", "on", "the", "table"],
      ["not", "to", "put", "too", "fine", "a", "point", "on", "it"],
      ["at", "the", "risk", "of", "repeating", "myself"],
      ["without", "beating", "about", "the", "bush"],
      ["to", "cut", "a", "long", "story", "short"],
      ["long", "story", "short"], ["at", "the", "close", "of", "play"],
      ["for", "all", "practical", "purposes"],
      ["underneath", "it", "all"], ["effectively"],
      ["to", "be", "brief"], ["cutting", "to", "the", "chase"],
      ["bottom", "line"], ["in", "plain", "english"],
      ["put", "bluntly"], ["to", "put", "it", "bluntly"],
      ["the", "long", "and", "short", "of", "it"],
      ["until", "further", "word"], ["pending", "further", "review"],
      ["awaiting", "reassessment"], ["awaiting", "review"],
      ["subject", "to", "review"], ["tentatively"],
      ["preliminarily"],
      // Loop 37D clause leads + temporal tails: coming/
      // getting-to-the-point, for-what-it's-worth/that-said/
      // having-said-that, without-ado, briefly-put leads and
      // until-told/advised-otherwise, pending-confirmation/
      // advice, interim/trial-basis tails strip likewise.
      ["coming", "to", "the", "point"],
      ["getting", "to", "the", "point"],
      ["coming", "straight", "to", "the", "point"],
      ["getting", "straight", "to", "the", "point"],
      ["to", "come", "to", "the", "point"],
      ["to", "get", "to", "the", "point"],
      ["come", "to", "the", "point"],
      ["get", "to", "the", "point"],
      ["for", "what", "it's", "worth"],
      ["for", "what", "it", "is", "worth"],
      ["that", "said"], ["having", "said", "that"],
      ["with", "that", "said"],
      ["without", "further", "ado"], ["without", "more", "ado"],
      ["without", "any", "ado"],
      ["briefly", "put"], ["shortly", "put"],
      ["concisely", "put"], ["plainly", "put"],
      ["in", "two", "words"],
      ["until", "told", "otherwise"],
      ["until", "advised", "otherwise"],
      ["until", "instructed", "otherwise"],
      ["until", "notified", "otherwise"],
      ["until", "directed", "otherwise"],
      ["until", "we", "hear", "otherwise"],
      ["until", "further", "instructions"],
      ["until", "further", "instruction"],
      ["until", "further", "advice"],
      ["pending", "confirmation"], ["pending", "advice"],
      ["pending", "approval"], ["pending", "verification"],
      ["awaiting", "confirmation"], ["awaiting", "advice"],
      ["subject", "to", "confirmation"],
      ["subject", "to", "advice"],
      ["on", "an", "interim", "basis"],
      ["as", "an", "interim", "measure"],
      ["on", "a", "trial", "basis"], ["as", "a", "trial"],
      ["for", "the", "short", "term"],
      ["over", "the", "short", "term"],
      ["on", "a", "temporary", "basis"],
      ["on", "a", "provisional", "basis"],
      ["as", "a", "temporary", "measure"],
      ["as", "a", "provisional", "measure"],
      // Loop 38D temporal tails: pro tem/tempore, ad
      // interim, for the nonce, in the meantime/interim and
      // on a provisional/temporary footing strip likewise.
      ["pro", "tem"], ["pro", "tempore"], ["ad", "interim"],
      ["for", "the", "nonce"], ["in", "the", "meantime"],
      ["in", "the", "interim"],
      ["on", "a", "provisional", "footing"],
      ["on", "a", "temporary", "footing"],
      ["on", "an", "interim", "footing"],
      // Guard-fix temporal tails: until cockcrow/daybreak/
      // sunrise/sunset/twilight strip like until-the-morning.
      ["until", "cockcrow"], ["until", "daybreak"],
      ["until", "sunrise"], ["until", "sunset"],
      ["until", "twilight"],
      // Guard-fix2 leads + temporal tails: word-to-the-
      // wise/straight-from-the-shoulder/let-me-be-frank
      // leads and until/till first-light/dawn/dusk/
      // nightfall/midnight/noon tails strip likewise.
      ["word", "to", "the", "wise"], ["straight", "from", "the", "shoulder"], ["let", "me", "be", "frank"],
      ["let", "me", "be", "honest"], ["word", "of", "advice"], ["word", "of", "warning"],
      ["trust", "me", "on", "this"], ["believe", "it", "or", "not"], ["really", "and", "truly"],
      ["no", "word", "of", "a", "lie"], ["honest", "to", "goodness"], ["until", "first", "light"],
      ["until", "last", "light"], ["until", "dawn"], ["until", "dusk"],
      ["until", "nightfall"], ["until", "midnight"], ["until", "noon"],
      ["until", "daybreak"], ["until", "sunrise"], ["until", "sunset"],
      ["until", "twilight"], ["until", "cockcrow"], ["till", "first", "light"],
      ["till", "last", "light"], ["till", "dawn"], ["till", "dusk"],
      ["till", "nightfall"], ["till", "midnight"], ["till", "noon"],
      ["till", "daybreak"], ["till", "sunrise"], ["till", "sunset"],
      ["till", "twilight"], ["till", "cockcrow"],
    ];
    const CORE_PRED24 =
      /^(?:stable|common|adequate|safe|good|acceptable|favourable|favorable|tolerable|beneficial|suitable|appropriate|harmless|normal|usual|routine|expected|typical|ordinary|regular|frequent|rare|uncommon|occasional|minor|mild|benign|trivial|sufficient|available|reassuring|unremarkable|inconsequential|insignificant|transient|temporary|brief|negligible|small|low|standard|known|approved|verified|trusted|bearable|effective|helpful|useful|necessary|required|indicated|preferred|best|better|worse|ideal|optimal|comfortable|clear|patent|present|calm|steady|severe|major|significant|important|serious|critical|high|low|first|next|last)$/;
    const pred24 = (w: string): boolean =>
      CORE_PRED24.test(w) || DESCRIPTOR_PREDICATES.has(w) ||
      EVALUATIVE_PREDICATES.has(w);
    // One aux chain at i -> [endIndex, canonical link words].
    const auxChain24 = (
      ws: string[], i: number,
    ): [number, string[]] | null => {
      const w = ws[i];
      const skipAdvNeg = (j: number): [number, boolean] => {
        let neg = false;
        while (j < ws.length &&
            (isAdv24(ws[j]) || ws[j] === "not" || ws[j] === "never")) {
          if (ws[j] === "not" || ws[j] === "never") neg = true;
          j++;
        }
        return [j, neg];
      };
      const link = (plural: boolean, neg: boolean): string[] =>
        neg ? [plural ? "are" : "is", "not"] : [plural ? "are" : "is"];
      if (/^(?:has|have|had)$/.test(w)) {
        const [j, neg] = skipAdvNeg(i + 1);
        if (/^(?:been|become|remained|stayed|looked|seemed|appeared|felt|grown|turned|proved|gone)$/
            .test(ws[j] ?? "")) {
          return [j + 1, link(w === "have", neg)];
        }
        if (ws[j] === "to" && ws[j + 1] === "be") {
          return [j + 2, link(w === "have", neg)];
        }
        // Loop 25D: has/have/had got to be.
        if (ws[j] === "got" && ws[j + 1] === "to" &&
            ws[j + 2] === "be") {
          return [j + 3, link(w === "have", neg)];
        }
        // Loop 28D has-got link: "more has got favourable",
        // "child has got stable" canonicalise like is.
        if (ws[j] === "got" &&
            (pred24(ws[j + 1] ?? "") ||
             /^(?:the|a|an|all|pure|sheer)$/.test(ws[j + 1] ?? ""))) {
          return [j + 1, link(w === "have", neg)];
        }
        return null;
      }
      if (/^(?:will|would|can|could|may|might|shall|should|must)$/
          .test(w)) {
        const [j, neg] = skipAdvNeg(i + 1);
        if (/^(?:be|become|remain|stay|seem|appear|look|feel)$/
            .test(ws[j] ?? "")) return [j + 1, link(false, neg)];
        // Loop 28D modal link verbs: "will count/keep/finish/
        // start/land/pass/qualify/rank/stand/read (up/out) as
        // <predicate>" canonicalise like will be.
        if (/^(?:keep|hold|end|finish|start|begin|land|count|pass|qualify|rank|stand|sit|read|register|figure|show|strike|come|wind|turn|prove|grow)$/
            .test(ws[j] ?? "")) {
          let e = j + 1;
          if (/^(?:across|over|up|out|in|through|off)$/
              .test(ws[e] ?? "")) e++;
          if (ws[e] === "as" || ws[e] === "being" ||
              ws[e] === "for") e++;
          else if (ws[e] === "to" && ws[e + 1] === "be") e += 2;
          if (pred24(ws[e] ?? "") ||
              /^(?:the|a|an|all|pure|sheer)$/.test(ws[e] ?? "")) {
            return [e, link(false, neg)];
          }
        }
        if (ws[j] === "have") {
          const [k, neg2] = skipAdvNeg(j + 1);
          if (/^(?:been|become|remained|stayed)$/.test(ws[k] ?? "")) {
            return [k + 1, link(false, neg || neg2)];
          }
          // Loop 25D: will/would have to be, have got to be.
          if (ws[k] === "to" && ws[k + 1] === "be") {
            return [k + 2, link(false, neg || neg2)];
          }
          if (ws[k] === "got" && ws[k + 1] === "to" &&
              ws[k + 2] === "be") {
            return [k + 3, link(false, neg || neg2)];
          }
        }
        // Loop 25D: must/can get <predicate> ("must get benign").
        if (ws[j] === "get") {
          let r = j + 1;
          while (r < ws.length && isAdv24(ws[r])) r++;
          if (pred24(ws[r] ?? "") ||
              /^(?:the|a|an|all|pure|sheer)$/.test(ws[r] ?? "")) {
            return [j + 1, link(false, neg)];
          }
        }
        return null;
      }
      if (w === "ought" && ws[i + 1] === "to" &&
          (ws[i + 2] === "be" ||
           (ws[i + 2] === "have" &&
            /^(?:been|become|remained|stayed)$/.test(ws[i + 3] ?? "")))) {
        return [i + (ws[i + 2] === "be" ? 3 : 4), ["is"]];
      }
      // Loop 26D bare raising/certainty links: comes/goes/
      // deserves/promises/threatens/stands/tends to be (or to
      // have been) canonicalise like seems to be.
      if (/^(?:comes|come|came|goes|go|went|deserves|deserve|promises|promise|threatens|threaten|stands|stand|tends|tend|happens|happen|happened|figures|figure|seems|seem|appears|appear|proves|prove|turns|turn)$/
          .test(w) && ws[i + 1] === "to" &&
          (/^(?:be|become|remain|stay)$/.test(ws[i + 2] ?? "") ||
           (ws[i + 2] === "have" &&
            /^(?:been|become|remained|stayed)$/.test(ws[i + 3] ?? "")))) {
        return [i + (ws[i + 2] === "have" ? 4 : 3), ["is"]];
      }
      if (/^(?:need|needs|used)$/.test(w) &&
          ws[i + 1] === "to" && ws[i + 2] === "be") {
        return [i + 3, ["is"]];
      }
      if (/^(?:is|are|was|were)$/.test(w)) {
        const plural = w === "are" || w === "were";
        if (ws[i + 1] === "going" && ws[i + 2] === "to" &&
            /^(?:be|become|remain|stay)$/.test(ws[i + 3] ?? "")) {
          return [i + 4, link(plural, false)];
        }
        if (ws[i + 1] === "to" &&
            /^(?:become|remain|stay)$/.test(ws[i + 2] ?? "")) {
          return [i + 3, link(plural, false)];
        }
        // Loop 27D is-to-be link: "safety is to be stable" /
        // "is to have been stable" canonicalises to the simple
        // link (a concrete subject survives as its simple form).
        if (ws[i + 1] === "to" && ws[i + 2] === "be") {
          return [i + 3, link(plural, false)];
        }
        if (ws[i + 1] === "to" && ws[i + 2] === "have" &&
            /^(?:been|become|remained|stayed)$/.test(ws[i + 3] ?? "")) {
          return [i + 4, link(plural, false)];
        }
        // Loop 26D not-only link: "is not only/merely/just
        // stable" asserts the predicate (and more), so it
        // canonicalises to the positive simple link.
        if (ws[i + 1] === "not" &&
            /^(?:only|merely|just|simply)$/.test(ws[i + 2] ?? "")) {
          return [i + 3, link(plural, false)];
        }
        const [j, neg] = skipAdvNeg(i + 1);
        // Loop 29D double negation: "is not/never unstable /
        // uncommon / unsafe" asserts the positive predication;
        // canonicalise to the negative predicate alone, which
        // the descriptor rules judge on the head (a concrete
        // subject survives as its simple form). Plain negated
        // evaluative ("more is not safe") is untouched.
        if (neg && /^(?:un|in|im|non)[a-z]+$/.test(ws[j] ?? "") &&
            pred24(ws[j] ?? "")) {
          return [j, link(plural, false)];
        }
        // Loop 29D degree-phrase link: "is no less / surely but
        // slowly / little by little / day by day / bit by bit /
        // all the more / none the less <predicate>".
        for (const start29 of [i + 1, j]) {
        // Loop 33D degree reduplication: any "<unit> by/after
        // <unit>" (hour by hour, minute by minute, week after
        // week) is the degree link, not only the listed units.
        // Loop 34D degree reduplication: "<unit> upon/on
        // <unit>" and chained "<unit> by <unit> by <unit>"
        // are the same degree link as by/after.
        // Loop 35D degree reduplication: "<unit> over <unit>"
        // and "<unit> in <unit> out" are the same degree link
        // as by/after/upon/on (inch over inch, day in day out).
        if (ws[start29] && ws[start29] === ws[start29 + 2] &&
            ws[start29 + 1] === "in" && ws[start29 + 3] === "out" &&
            (pred24(ws[start29 + 4] ?? "") ||
             /^(?:the|a|an|all|pure|sheer)$/
               .test(ws[start29 + 4] ?? ""))) {
          return [start29 + 4, link(plural, false)];
        }
        if (ws[start29] && ws[start29] === ws[start29 + 2] &&
            /^(?:by|after|upon|on|over)$/.test(ws[start29 + 1] ?? "")) {
          let e34 = start29 + 3;
          while (ws[e34] !== undefined &&
              /^(?:by|after|upon|on|over)$/.test(ws[e34] ?? "") &&
              ws[e34 + 1] === ws[start29]) e34 += 2;
          if (ws[e34] === "bit" && pred24(ws[e34 + 1] ?? "")) {
            return [e34 + 1, link(plural, false)];
          }
          if (pred24(ws[e34] ?? "") ||
              /^(?:the|a|an|all|pure|sheer)$/.test(ws[e34] ?? "")) {
            return [e34, link(plural, false)];
          }
        }
        for (const phrase of [
          ["no", "less"], ["surely", "but", "slowly"],
          ["little", "by", "little"], ["day", "by", "day"],
          ["bit", "by", "bit"], ["step", "by", "step"],
          ["inch", "by", "inch"], ["more", "and", "more"],
          ["less", "and", "less"], ["all", "the", "more"],
          ["none", "the", "less"], ["rather", "more"],
          ["far", "more"], ["much", "more"], ["ever", "more"],
          ["slowly", "but", "surely"], ["no", "more", "than"],
          // Loop 30D degree phrases.
          ["stage", "by", "stage"], ["phase", "by", "phase"],
          ["one", "step", "at", "a", "time"],
          ["a", "step", "at", "a", "time"],
          ["stage", "after", "stage"], ["phase", "after", "phase"],
          ["step", "after", "step"], ["degree", "by", "degree"],
          ["level", "by", "level"], ["point", "by", "point"],
          ["turn", "by", "turn"],
          // Loop 32D degree phrases.
          ["bit", "after", "bit"], ["inch", "after", "inch"],
          ["day", "after", "day"], ["little", "after", "little"],
          ["step", "at", "a", "time"],
          // Loop 35D degree phrases.
          ["in", "dribs", "and", "drabs"],
          ["in", "fits", "and", "starts"],
          ["one", "after", "another"],
          ["little", "by", "little", "bit"],
        ]) {
          if (phrase.every((a, k) => ws[start29 + k] === a) &&
              (pred24(ws[start29 + phrase.length] ?? "") ||
               /^(?:the|a|an|all|pure|sheer)$/
                 .test(ws[start29 + phrase.length] ?? ""))) {
            return [start29 + phrase.length, link(plural, false)];
          }
        }
        }
        // Loop 36D link/degree phrases generalised (before
        // the PP-adjunct link, which would stop mid-phrase):
        // on/in an/the equal/same/similar <noun> with/as,
        // (practically/virtually/more-or-less) the same as,
        // a <noun> away from / a hair's breadth from, within
        // touching-distance/reach/an-ace of, on the verge/
        // brink/cusp/edge of, in the neighbourhood/vicinity/
        // region of canonicalise like tantamount-to; degree
        // in-<adj>-steps/increments, in dribbles/trickles/
        // spurts/bursts/waves/pulses, dropwise, at a snail's
        // pace and <unit> at a time canonicalise like the
        // reduplication degree link. A concrete subject
        // survives as its simple form either way.
        {
          const link36 = [
            /^(?:on|in) (?:a|an|the) (?:equal|same|similar) \w+ (?:with|as) /,
            /^on (?:a|an|the )?equal \w+ with /,
            /^(?:practically|virtually|essentially|basically|effectively|nearly|almost) (?:the )?same as /,
            /^more or less (?:the )?same as /,
            /^same as /,
            /^(?:a|an) \w+ away from /,
            /^\w+ away from /,
            /^a hair (?:is|'s) breadth from /,
            /^within (?:\w+ )?distance of /,
            /^within (?:reach|sight|earshot) of /,
            /^within (?:a|an) \w+ of /,
            /^on the (?:verge|brink|cusp|edge|point|threshold) of /,
            /^in the (?:neighbourhood|neighborhood|vicinity|region|area) of /,
            /^(?:nearly|virtually|practically|effectively) identical to /,
            /^in (?:tiny|minute|gradual|small|baby|slow) (?:steps|increments|stages) /,
            /^in (?:dribbles|trickles|spurts|bursts|waves|pulses) /,
            // Loop 38D degree: in a/an trickle/dribble/stream
            // and singular in-trickle/dribble/spurt class.
            /^in (?:a|an) (?:trickle|dribble|stream|flow|spurt|burst|wave|pulse|flood|torrent) /,
            /^in (?:trickle|dribble|spurt|burst|wave|pulse|stream|flow) /,
            /^in baby steps /,
            /^dropwise /,
            /^at a snail (?:is|'s) pace /,
            /^at a crawl /,
            /^(?:one|two|three|a|an) \w+ at a time /,
            /^\w+ at a time /,
            // Loop 37D link phrases: of-a-piece/hand-in-glove/
            // breathing-down-the-neck/level-pegging/close-
            // cousin/near-neighbour and the thick-as-thieves/
            // joined-at-the-hip/in-league-with class, plus
            // hot/snapping/nipping-at-the-heels proximity,
            // canonicalise like tantamount-to.
            /^(?:of a piece|of one piece|all of a piece) with /,
            /^(?:hand in glove|thick as thieves|in league|in cahoots|in bed) with /,
            /^joined at the hip (?:to|with) /,
            /^breathing down the (?:neck|throat) of /,
            /^(?:hot|close) on the heels of /,
            /^(?:snapping|nipping|biting) at the heels of /,
            /^hot on the (?:trail|tail) of /,
            /^on the tail of /,
            /^(?:level pegging|dead level|all square|even stevens|toe to toe|head to head) with /,
            /^(?:a |the )?(?:close|near|first|kissing) (?:cousin|neighbour|neighbor|relative) (?:to|of) /,
            /^(?:close|near) (?:cousin|neighbour|neighbor|relative) (?:to|of) /,
            /^within spitting distance of /,
            /^on par with /,
            // Loop 38D link phrases: within a hair's/finger's
            // breadth, an arm's/stone's throw/length (possessive
            // proximity class, of/from), shoulder-to-shoulder
            // kin (any <noun> to <same noun> with), in
            // lockstep/tandem/unison with, (running) abreast
            // of, kissing cousins / bosom buddies with and
            // two-peas-in-a-pod canonicalise like tantamount-to.
            /^within (?:a|an|the) \w+(?:'s| is) \w+ (?:of|from) /,
            /^within \w+(?:'s| is) \w+ (?:of|from) /,
            /^within (?:a|an) (?:\w+ )?(?:breadth|distance|throw|length|whisker|hair|inch|foot|step|reach) (?:of|from) /,
            /^(?:a|an) \w+(?:'s| is) (?:breadth|throw|length) (?:of|from) /,
            /^(\w+) to \1 with /,
            // Guard-fix link: arm-in-arm kin (any <noun> in
            // <same noun> with) canonicalises like hand-in-hand.
            /^(\w+) in \1 with /,
            /^(?:a|an) (?:bowshot|gunshot) from /,
            /^in (?:lockstep|tandem|unison|harmony|sync) with /,
            /^(?:running |keeping )?abreast (?:of|with) /,
            /^keeping pace with /,
            /^(?:kissing|bosom|close) (?:cousins|buddies|pals|friends) with /,
            /^(?:two )?peas in a pod with /,
            /^birds of a feather with /,
            // Loop 37D degree phrases: at a/an <adj> pace, at
            // <noun> pace, in <adj> measure/amounts, in
            // <noun>fuls, in slow motion and by fits and
            // starts canonicalise like the reduplication
            // degree link (concrete subject survives).
            /^at (?:a|an) \w+ pace /,
            /^at \w+ pace /,
            /^in (?:small|modest|tiny|minute|microscopic|minuscule|infinitesimal|gradual|slow) (?:measure|amounts|amount|steps|increments|stages) /,
            /^in \w+fuls /,
            /^in slow motion /,
            /^by fits and starts /,
            /^in fits and starts /,
          ];
          for (const start36 of [j, i + 1]) {
            const slice36 = ws.slice(start36).join(" ") + " ";
            for (const re36 of link36) {
              const m36 = slice36.match(re36);
              if (!m36) continue;
              const end36 = start36 +
                m36[0].trim().split(" ").length;
              if (pred24(ws[end36] ?? "") ||
                  /^(?:the|a|an|all|pure|sheer)$/
                    .test(ws[end36] ?? "")) {
                return [end36, link(plural, neg)];
              }
            }
          }
        }
        // Loop 27D adjunct/degree link: "is for sure / for
        // certain / in fact / in general / in effect / in
        // practice / at heart / at bottom / on the whole / all
        // but / more or less <predicate>" — the adjunct phrase
        // (any preposition + 1-3 words, or a degree phrase) is
        // part of the link, not the predicate. A PP with no
        // predicate after it ("is in the chart", "is for fever")
        // is not canonicalised.
        if (/^(?:for|in|at|on|by|with|under|over|underneath|inside|outside|beneath|below|above|behind|beyond|within|upon|after|before|following|during|to|from|among|between|throughout|as)$/.test(ws[j] ?? "")) {
          // Longest adjunct first: "on the whole stable" and
          // "at bottom minor" must not stop at whole/bottom.
          for (let n = 4; n >= 1; n--) {
            if (j + n >= ws.length) continue;
            // Loop 34D: "on/in the same footing/league as
            // <predicate>" is a link phrase below, not a PP
            // adjunct stopping at predicate "same".
            if (ws[j + n] === "same" ||
                ws[j + n + 1] === "same") continue;
            if (pred24(ws[j + n] ?? "") ||
                (/^(?:the|a|an|all|pure|sheer|utter|complete|total)$/
                  .test(ws[j + n] ?? "") &&
                 pred24(ws[j + n + 1] ?? ""))) {
              return [j + n, link(plural, neg)];
            }
          }
        }
        if ((ws[j] === "all" && ws[j + 1] === "but") ||
            (ws[j] === "more" && ws[j + 1] === "or" &&
             ws[j + 2] === "less") ||
            (ws[j] === "as" && ws[j + 1] === "good" &&
             ws[j + 2] === "as") ||
            (ws[j] === "pretty" && ws[j + 1] === "much") ||
            ws[j] === "much" ||
            (ws[j] === "deep" && ws[j + 1] === "down") ||
            (ws[j] === "down" && ws[j + 1] === "deep") ||
            (/^(?:deep|right|way)$/.test(ws[j] ?? "") &&
             /^(?:inside|within|down)$/.test(ws[j + 1] ?? "")) ||
            ((ws[j] === "kind" || ws[j] === "sort") &&
             ws[j + 1] === "of") ||
            ((ws[j] === "no" || ws[j] === "without") &&
             ws[j + 1] === "doubt")) {
          const n = ws[j] === "more" || ws[j] === "as" ? 3
            : ws[j] === "much" ? 1 : 2;
          if (pred24(ws[j + n] ?? "") ||
              /^(?:the|a|an|all|pure|sheer)$/.test(ws[j + n] ?? "")) {
            return [j + n, link(plural, neg)];
          }
        }
        // Loop 26D certainty link: sure/certain/guaranteed/
        // poised/slated/scheduled/destined/apt/prone/liable
        // to be, bound for <predicate> — the certainty word is
        // part of the link, not the predicate.
        if (/^(?:sure|certain|guaranteed|poised|slated|scheduled|destined|fated|apt|prone|liable|bound|about|ready|likely|expected|set|due)$/
            .test(ws[j] ?? "")) {
          if (ws[j + 1] === "to" &&
              /^(?:be|become|remain|stay)$/.test(ws[j + 2] ?? "")) {
            return [j + 3, link(plural, neg)];
          }
          if (ws[j + 1] === "to" && ws[j + 2] === "have" &&
              /^(?:been|become|remained|stayed)$/
                .test(ws[j + 3] ?? "")) {
            return [j + 4, link(plural, neg)];
          }
          if (ws[j + 1] === "for" && pred24(ws[j + 2] ?? "")) {
            return [j + 2, link(plural, neg)];
          }
          if (pred24(ws[j + 1] ?? "")) {
            return [j + 1, link(plural, neg)];
          }
        }
        // Loop 31D tantamount/synonymous/equivalent link:
        // "is tantamount to / synonymous with <predicate>".
        // Loop 32D: comparable/identical/akin/close/equal/
        // similar/analogous-to (and synonymous/akin with)
        // canonicalise the same way — a concrete subject
        // survives as its simple form.
        // Loop 33D link phrases: next-to/near-to/parallel-to/
        // consistent-with and on-a-par-with/in-line-with/
        // in-keeping-with/much-like/not-unlike/
        // indistinguishable-from/aligned-with canonicalise
        // like tantamount-to — a concrete subject survives
        // as its simple form, a descriptor head rejects.
        {
          for (const phrase of [
            ["next", "to"], ["near", "to"], ["parallel", "to"],
            ["consistent", "with"], ["on", "a", "par", "with"],
            ["in", "line", "with"], ["in", "keeping", "with"],
            ["much", "like"], ["not", "unlike"],
            ...(neg ? [["unlike"]] : []),
            ["indistinguishable", "from"], ["aligned", "with"],
            // Loop 34D link phrases: no-different-from,
            // equal/match/mirror/counterpart/twin-of and
            // characteristic/typical-of canonicalise like
            // tantamount-to (concrete subject survives).
            ["no", "different", "from"], ["no", "different", "to"],
            ["not", "different", "from"], ["not", "different", "to"],
            ["nothing", "different", "from"],
            ["hardly", "different", "from"],
            ["scarcely", "different", "from"],
            ["barely", "different", "from"],
            ["little", "different", "from"],
            ["the", "equal", "of"], ["an", "equal", "of"],
            ["a", "match", "for"], ["the", "match", "for"],
            ["a", "mirror", "of"], ["the", "mirror", "of"],
            ["a", "counterpart", "of"], ["the", "counterpart", "of"],
            ["a", "twin", "of"], ["the", "twin", "of"],
            ["characteristic", "of"], ["typical", "of"],
            ["representative", "of"], ["emblematic", "of"],
            ["reminiscent", "of"], ["suggestive", "of"],
            ["indicative", "of"], ["interchangeable", "with"],
            ["the", "spitting", "image", "of"],
            ["a", "dead", "ringer", "for"],
            ["in", "the", "same", "league", "as"],
            ["on", "the", "same", "footing", "as"],
            ["one", "and", "the", "same", "as"],
            ["every", "bit", "as"], ["just", "as"],
            ["no", "worse", "than"], ["no", "better", "than"],
            // Loop 35D link phrases: next-door-to/neck-and-
            // neck-with/mirror-image-of/shadow-of/level-with/
            // hand-in-hand-with and the noun-of class
            // (bordering/verging-on, carbon-copy/epitome-of
            // kin) canonicalise like tantamount-to — a
            // concrete subject survives as its simple form.
            ["next", "door", "to"], ["neck", "and", "neck", "with"],
            ["level", "with"], ["hand", "in", "hand", "with"],
            ["arm", "in", "arm", "with"],
            ["singing", "from", "the", "same", "hymn", "sheet", "as"],
            ["from", "the", "same", "hymn", "sheet", "as"],
            ["tarred", "with", "the", "same", "brush", "as"],
            ["with", "the", "same", "brush", "as"],
            ["in", "step", "with"], ["at", "one", "with"],
            ["side", "by", "side", "with"],
            ["shoulder", "to", "shoulder", "with"],
            ["cheek", "by", "jowl", "with"],
            ["bordering", "on"], ["verging", "on"],
            ["the", "mirror", "image", "of"],
            ["a", "mirror", "image", "of"],
            ["mirror", "image", "of"],
            ["the", "very", "image", "of"],
            ["a", "shadow", "of"], ["the", "shadow", "of"],
            ["a", "carbon", "copy", "of"],
            ["the", "carbon", "copy", "of"],
            ["carbon", "copy", "of"],
            ["the", "dead", "spit", "of"], ["dead", "spit", "of"],
            ["in", "the", "same", "ballpark", "as"],
            ["cut", "from", "the", "same", "cloth", "as"],
            ["from", "the", "same", "cloth", "as"],
            ["a", "stone's", "throw", "from"],
            ["a", "stone", "is", "throw", "from"],
            ["a", "stones", "throw", "from"],
            ["a", "hair", "is", "breadth", "from"],
            ["within", "a", "whisker", "of"],
            ["a", "hair's", "breadth", "from"],
            // Loop 37D link phrases (see link36 regexes).
            ["of", "a", "piece", "with"],
            ["hand", "in", "glove", "with"],
            ["breathing", "down", "the", "neck", "of"],
            ["level", "pegging", "with"],
            ["a", "close", "cousin", "to"],
            ["close", "cousin", "to"],
            ["a", "near", "neighbour", "to"],
            ["near", "neighbour", "to"],
            ["a", "near", "neighbor", "to"],
            ["near", "neighbor", "to"],
            ["hot", "on", "the", "heels", "of"],
            ["snapping", "at", "the", "heels", "of"],
            ["within", "spitting", "distance", "of"],
            ["on", "par", "with"],
            ...["shadow", "clone", "replica", "facsimile",
              "doppelganger", "reflection", "embodiment",
              "incarnation", "personification", "epitome",
              "quintessence", "archetype", "paradigm",
              "exemplar", "prototype", "duplicate", "ghost",
              "semblance", "likeness", "echo", "copy", "double",
              "mirror", "image", "counterpart", "twin"].flatMap(
              (n35) => [["a", n35, "of"], ["the", n35, "of"],
                [n35, "of"]]),
          ]) {
            // Loop 34D: try the raw start too — skipAdvNeg
            // consumes not/barely/hardly before different.
            for (const start34 of [j, i + 1]) {
              if (phrase.every((a, k) => ws[start34 + k] === a) &&
                  (pred24(ws[start34 + phrase.length] ?? "") ||
                   /^(?:the|a|an|all|pure|sheer)$/
                     .test(ws[start34 + phrase.length] ?? ""))) {
                // not-unlike / not-different assert positively.
                const positive34 = phrase.includes("unlike") ||
                  phrase.includes("different") ||
                  phrase.includes("worse") ||
                  phrase.includes("better");
                return [start34 + phrase.length,
                  link(plural, positive34 ? false : neg)];
              }
            }
          }
        }
        if (/^(?:tantamount|synonymous|equivalent|comparable|identical|akin|close|equal|similar|analogous|characteristic|typical|representative|emblematic|reminiscent|suggestive|indicative|interchangeable|parallel|consistent|aligned|indistinguishable)$/
            .test(ws[j] ?? "") &&
            /^(?:to|with|of|for|from)$/.test(ws[j + 1] ?? "") &&
            (pred24(ws[j + 2] ?? "") ||
             /^(?:the|a|an|all|pure|sheer)$/.test(ws[j + 2] ?? ""))) {
          return [j + 2, link(plural, neg)];
        }
        // Loop 34D bare noun link: "is equal of / match for /
        // mirror of / counterpart of <predicate>".
        if (/^(?:equal|match|mirror|counterpart|twin|image|reflection|echo|equivalent|parallel|likeness|shadow|clone|replica|facsimile|doppelganger|embodiment|incarnation|personification|epitome|quintessence|archetype|paradigm|exemplar|prototype|duplicate|ghost|semblance|copy|double)$/
            .test(ws[j] ?? "") &&
            /^(?:of|for|to|with)$/.test(ws[j + 1] ?? "") &&
            (pred24(ws[j + 2] ?? "") ||
             /^(?:the|a|an|all|pure|sheer)$/.test(ws[j + 2] ?? ""))) {
          return [j + 2, link(plural, neg)];
        }
        if (/^(?:being|becoming)$/.test(ws[j] ?? "")) {
          return [j + 1, link(plural, neg)];
        }
        // Loop 27D -ing link: "is growing / remaining / staying /
        // turning / proving <predicate>" canonicalises like
        // "is becoming <predicate>"; an -ing verb with no
        // predicate after it ("is growing", "is taking
        // paracetamol") keeps its own shape.
        if (/^[a-z]+ing$/.test(ws[j] ?? "")) {
          // Loop 28D -ing-as link: "is passing/counting/ranking/
          // standing/starting/coming-across/winding-up as
          // <predicate>" canonicalises like is becoming.
          let e = j + 1;
          if (/^(?:across|over|up|out|in|through|off)$/
              .test(ws[e] ?? "")) e++;
          // Loop 34D: "is passing for <predicate>".
          if (ws[e] === "as" || ws[e] === "being" ||
              ws[e] === "for") e++;
          else if (ws[e] === "to" && ws[e + 1] === "be") e += 2;
          if (pred24(ws[e] ?? "") ||
              /^(?:the|a|an|all|pure|sheer|utter|complete|total)$/
                .test(ws[e] ?? "")) {
            return [e, link(plural, neg)];
          }
        }
        // Loop 25D/26D raising/reporting links: ANY participle
        // (reported/expected/considered/assessed/characterised/
        // reputed/alleged/taken/held/judged/rated/graded/
        // portrayed/presented/known/bound/about/supposed/
        // meant/said/believed/thought/likely/set/due, commonly
        // held) + to-be/as-being/as/being/to-have-been tail, or
        // a bare predicate, is part of the link, not the
        // predicate. A participle with no tail and no predicate
        // ("child is assessed", "listed in the chart") is not
        // canonicalised — ordinary prose keeps its own shape.
        if (/^[a-z]+(?:ed|en)$/.test(ws[j] ?? "") ||
            /^(?:held|known|seen|thought|said|meant|bound|about|likely|set|due|understood|found|shown|given|done|made|put|taken|brought|left|kept)$/
              .test(ws[j] ?? "")) {
          if (/^(?:back|out)$/.test(ws[j + 1] ?? "") &&
              /^(?:by|before|under|against)$/.test(ws[j + 2] ?? "")) return null;
          let end = j + 1;
          if (ws[end] === "as" && ws[end + 1] === "being") end += 2;
          else if (ws[end] === "as") end += 1;
          else if (ws[end] === "to" && ws[end + 1] === "have" &&
              /^(?:been|become|remained|stayed)$/
                .test(ws[end + 2] ?? "")) end += 3;
          else if (ws[end] === "to" &&
              /^(?:be|become|remain|stay)$/.test(ws[end + 1] ?? "")) {
            end += 2;
          }
          else if (ws[end] === "being") end += 1;
          else if (pred24(ws[end] ?? "") ||
              /^(?:the|a|an|all|pure|sheer|utter|complete|total)$/
                .test(ws[end] ?? "")) {
            // bare predicate after the participle
          } else return null;
          return [end, link(plural, neg)];
        }
        // Loop 26D adverb link: "is reportedly/evidently/
        // undoubtedly/clearly stable", "is clearly the
        // favourable choice" canonicalise to the simple link
        // (the adverb is part of the link, not the predicate).
        if (j > i + 1 &&
            (pred24(ws[j] ?? "") ||
             /^(?:the|a|an|all|pure|sheer|utter|complete|total|only)$/
               .test(ws[j] ?? ""))) {
          return [j, link(plural, neg)];
        }
        return null;
      }
      // Loop 29D equate/approach/lean/-into links: "safety
      // comes down to / nears / leans toward / points to /
      // equals / matches / mirrors / slides into stable" and
      // the next ring (tilts/inclines/corresponds/reflects/
      // reduces/veers/edges/creeps, past and -ing forms)
      // canonicalise like seems; a concrete subject survives
      // as its simple form ("the child leans stable").
      if (/^(?:equates?|equated|equating|amounts?|amounted|amounting|boils?|boiled|boiling|translates?|translated|translating|borders?|bordered|bordering|verges?|verged|verging|approaches|approach|approached|approaching|nears?|neared|nearing|leans?|leaned|leaning|skews?|skewed|skewing|trends?|trended|trending|points?|pointed|pointing|equals?|equalled|equaled|equalling|matches|match|matched|matching|mirrors?|mirrored|mirroring|resolves?|resolved|resolving|shades?|shaded|shading|slides?|slid|sliding|drifts?|drifted|drifting|eases?|eased|easing|settles?|settled|settling|falls?|fell|falling|drops?|dropped|dropping|tilts?|tilted|tilting|inclines?|inclined|inclining|corresponds?|corresponded|corresponding|reflects?|reflected|reflecting|reduces?|reduced|reducing|sums?|summed|summing|gravitates?|gravitated|gravitating|veers?|veered|veering|swings?|swung|swinging|edges?|edged|edging|creeps?|crept|creeping|comes?|came|coming|adds?|added|adding|heads?|headed|heading|moves?|moved|moving|shifts?|shifted|shifting|pushes|push|pushed|pushing|inches|inch|inched|inching|tends?|tended|tending|pivots?|pivoted|pivoting|turns?|turned|turning|transforms?|transformed|transforming|converts?|converted|converting|develops?|developed|developing|grows?|grew|growing|aligns?|aligned|aligning|echoes|echo|echoed|echoing|represents?|represented|representing|spells?|spelled|spelling|makes?|made|making|forms?|formed|forming|tips?|tipped|tipping|bends?|bent|bending|curves?|curved|curving|angles?|angled|angling|swerves?|swerved|swerving|morphs?|morphed|morphing|transitions?|transitioned|transitioning|evolves?|evolved|evolving|coincides?|coincided|coinciding|parallels?|paralleled|paralleling|resembles?|resembled|resembling|approximates?|approximated|approximating|signifies|signify|signified|signifying|denotes?|denoted|denoting|constitutes?|constituted|constituting|comprises?|comprised|comprising|signals?|signalled|signaled|signalling|indicates?|indicated|indicating|suggests?|suggested|suggesting|implies|imply|implied|implying|totals?|totalled|totaled|totalling|aggregates?|aggregated|aggregating|strays?|strayed|straying|wanders?|wandered|wandering|meanders?|meandered|meandering|oscillates?|oscillated|oscillating|fluctuates?|fluctuated|fluctuating|converges?|converged|converging|diverges?|diverged|diverging|sways?|swayed|swaying|rocks?|rocked|rocking|hints?|hinted|hinting)$/
          .test(w)) {
        let e = i + 1;
        const [j2, neg2] = skipAdvNeg(e);
        e = j2;
        if (/^(?:down|up)$/.test(ws[e] ?? "") &&
            /^(?:to|into|toward|towards)$/.test(ws[e + 1] ?? "")) e += 2;
        else if (/^(?:to|on|into|toward|towards|as|being|with|for|at)$/
            .test(ws[e] ?? "")) e++;
        else if (ws[e] === "to" && ws[e + 1] === "be") e += 2;
        if ((pred24(ws[e] ?? "") ||
            /^(?:the|a|an|all|pure|sheer|utter|complete|total)$/
              .test(ws[e] ?? "")) &&
            // Loop 36D: passive particle agent ("pushed back
            // by X") is not an equate link to predicate back.
            !(/^(?:back|out)$/.test(ws[e] ?? "") &&
              /^(?:by|before|under|against)$/.test(ws[e + 1] ?? ""))) {
          return [e, link(false, neg2)];
        }
        // No predicate after the equate verb ("comes out
        // benign"): fall through to the older link shapes.
      }
      // Loop 27D bare-link verbs: keeps/ends/finishes/starts/
      // begins/grows/turns/becomes join seems/appears/gets —
      // "vomiting keeps benign", "safety ends as stable".
      // Loop 30D: an existential verb after "there" is judged
      // by the existential canon below, not as a bare link
      // ("there obtains stable the child" stays prose).
      if (ws[i - 1] !== "there" &&
          /^(?:seems|seem|appears|appear|tends|tend|continues|continue|remains|remain|starts|start|begins|begin|proves|prove|looks|look|feels|feel|sounds|sound|stays|stay|gets|get|got|keeps|keep|ends|end|finishes|finish|grows|grow|turns|turn|becomes|become|holds|hold|passes|pass|counts|count|lands|land|qualifies|qualify|ranks|rank|stands|stand|sits|sit|reads|read|registers|register|figures|figure|shows|show|strikes|strike|comes|come|winds|wind|shapes|shape|stacks|stack|measures|measure|adds|add|lasts|last|endures|endure|persists|persist|reigns|reign|abides|abide|obtains|obtain|survives|survive|lingers|linger|dwells|dwell|prevails|prevail|dominates|dominate|flourishes|flourish|thrives|thrive|prospers|prosper|succeeds|succeed|triumphs|triumph)$/
          .test(w)) {
        const plural = /^(?:seem|appear|tend|continue|remain|start|begin|prove|look|feel|sound|stay|get|keep|end|finish|grow|turn|become|hold|pass|count|land|qualify|rank|stand|sit|read|register|figure|show|strike|come|wind|shape|stack|measure|add|last|endure|persist|reign|abide|obtain|survive|linger|dwell|prevail|dominate|flourish|thrive|prosper|succeed|triumph)$/
          .test(w);
        const [j, neg] = skipAdvNeg(i + 1);
        if (ws[j] === "to" &&
            /^(?:be|become|remain|stay)$/.test(ws[j + 1] ?? "")) {
          return [j + 2, link(plural, neg)];
        }
        if (ws[j] === "to" && ws[j + 1] === "have" &&
            /^(?:been|become|remained|stayed)$/.test(ws[j + 2] ?? "")) {
          return [j + 3, link(plural, neg)];
        }
        // Loop 28D phrasal link: "comes across / passes up /
        // counts up / winds up / shapes up as <predicate>" and
        // bare "counts/passes/lands/qualifies/ranks/stands/
        // sits/reads (as) <predicate>" canonicalise like seems.
        if (/^(?:across|over|up|out|in|through|off)$/
            .test(ws[j] ?? "")) {
          let e = j + 1;
          if (ws[e] === "as" || ws[e] === "being") e++;
          else if (ws[e] === "to" && ws[e + 1] === "be") e += 2;
          if (pred24(ws[e] ?? "") ||
              /^(?:the|a|an|all|pure|sheer)$/.test(ws[e] ?? "")) {
            return [e, link(plural, neg)];
          }
        }
        // Loop 27D as-link: "ends/finishes/starts/begins as
        // <predicate>" and participle link "gets/seems/appears
        // assessed as / shown to be <predicate>" canonicalise
        // like the is-participle link; a participle with no
        // predicate tail keeps its own shape.
        // Loop 34D: "passes for <predicate>" like passes as.
        if ((ws[j] === "as" || ws[j] === "for") &&
            (pred24(ws[j + 1] ?? "") ||
             /^(?:the|a|an|all|pure|sheer)$/.test(ws[j + 1] ?? ""))) {
          return [j + 1, link(plural, neg)];
        }
        if ((ws[j] === "up" || ws[j] === "out") &&
            ws[j + 1] === "being" &&
            (pred24(ws[j + 2] ?? "") ||
             /^(?:the|a|an|all|pure|sheer)$/.test(ws[j + 2] ?? ""))) {
          return [j + 2, link(plural, neg)];
        }
        if ((ws[j] === "up" || ws[j] === "out") &&
            ws[j + 1] === "as" &&
            (pred24(ws[j + 2] ?? "") ||
             /^(?:the|a|an|all|pure|sheer)$/.test(ws[j + 2] ?? ""))) {
          return [j + 2, link(plural, neg)];
        }
        if (ws[j] === "out" &&
            (pred24(ws[j + 1] ?? "") ||
             /^(?:the|a|an|all|pure|sheer)$/.test(ws[j + 1] ?? ""))) {
          return [j + 1, link(plural, neg)];
        }
        if (/^[a-z]+(?:ed|en)$/.test(ws[j] ?? "") ||
            /^(?:held|known|seen|thought|said|meant|found|shown|given|done|made|taken|brought|left|kept|understood)$/
              .test(ws[j] ?? "")) {
          if (/^(?:back|out)$/.test(ws[j + 1] ?? "") &&
              /^(?:by|before|under|against)$/.test(ws[j + 2] ?? "")) return null;
          let end = j + 1;
          if (ws[end] === "as" && ws[end + 1] === "being") end += 2;
          else if (ws[end] === "as") end += 1;
          else if (ws[end] === "to" && ws[end + 1] === "have" &&
              /^(?:been|become|remained|stayed)$/
                .test(ws[end + 2] ?? "")) end += 3;
          else if (ws[end] === "to" &&
              /^(?:be|become|remain|stay)$/.test(ws[end + 1] ?? "")) {
            end += 2;
          }
          else if (ws[end] === "being") end += 1;
          else if (pred24(ws[end] ?? "") ||
              /^(?:the|a|an|all|pure|sheer|utter|complete|total)$/
                .test(ws[end] ?? "")) {
            // bare predicate after the participle
          } else return null;
          return [end, link(plural, neg)];
        }
        // Loop 25D bare link: looks/feels/sounds/stays/proves/
        // gets/seems/appears + predicate or choice noun phrase
        // ("more looks the favourable choice", "vomiting gets
        // benign") canonicalises to the simple link; a concrete
        // subject survives as its simple form ("baby looks
        // comfortable" -> "baby is comfortable").
        if (pred24(ws[j] ?? "") ||
            /^(?:the|a|an|all|pure|sheer|utter|complete|total)$/
              .test(ws[j] ?? "")) {
          return [i + 1, link(plural, neg)];
        }
        return null;
      }
      if (/^(?:turns|turned)$/.test(w) && ws[i + 1] === "out" &&
          ws[i + 2] === "to" && ws[i + 3] === "be") {
        return [i + 4, ["is"]];
      }
      // Loop 28D phrasal past link: "wound/ended/landed/passed/
      // counted up/out/across as <predicate>".
      if (/^(?:wound|ended|landed|passed|counted|finished|started|turned|came)$/
          .test(w) &&
          /^(?:across|over|up|out|in|through|off)$/
            .test(ws[i + 1] ?? "")) {
        let e = i + 2;
        if (ws[e] === "as" || ws[e] === "being") e++;
        else if (ws[e] === "to" && ws[e + 1] === "be") e += 2;
        if (pred24(ws[e] ?? "") ||
            /^(?:the|a|an|all|pure|sheer)$/.test(ws[e] ?? "")) {
          return [e, ["is"]];
        }
      }
      if (/^(?:ends|ended|winds|wound)$/.test(w) &&
          ws[i + 1] === "up" &&
          /^(?:being|becoming)$/.test(ws[i + 2] ?? "")) {
        return [i + 3, ["is"]];
      }
      // Loop 27D comes-out / ends-up-as link.
      if (/^(?:comes|come|came)$/.test(w) && ws[i + 1] === "out" &&
          (pred24(ws[i + 2] ?? "") ||
           /^(?:the|a|an|all|pure|sheer)$/.test(ws[i + 2] ?? ""))) {
        return [i + 2, ["is"]];
      }
      if (/^(?:ends|ended|winds|wound)$/.test(w) &&
          ws[i + 1] === "up" && ws[i + 2] === "as" &&
          (pred24(ws[i + 3] ?? "") ||
           /^(?:the|a|an|all|pure|sheer)$/.test(ws[i + 3] ?? ""))) {
        return [i + 3, ["is"]];
      }
      return null;
    };
    let wholeCanon31: string[] | null = null;
    const canon24 = (wsIn: string[]): string[][] => {
      // Conditional if/when/provided/unless/until/in-case
      // clauses do not assert their predication and are not
      // canonicalised (loop 28 tail canon must not strip the
      // main clause and re-judge the conditional alone).
      // Loop 34D: discourse if/when idioms ("when all is
      // said and done, ...", "if truth be told, ...") assert
      // their clause and strip like other leads; genuine
      // conditionals still do not canonicalise.
      const discourse34 = [
        ["when", "all", "is", "said", "and", "done"],
        ["if", "truth", "be", "told"],
        ["if", "i", "may", "say", "so"], ["if", "you", "will"],
        ["if", "i", "may"], ["if", "i", "am", "honest"],
        ["if", "i'm", "honest"],
        ["when", "it", "comes", "down", "to", "it"],
        ["when", "push", "comes", "to", "shove"],
        ["when", "you", "think", "about", "it"],
        ["when", "you", "come", "to", "think", "of", "it"],
      ].some((p) => p.every((a, k) => wsIn[k] === a));
      if (!discourse34 &&
          (/^(?:if|when|provided|unless|until)$/.test(wsIn[0] ?? "") ||
           (wsIn[0] === "in" && wsIn[1] === "case"))) return [];
      // Contractions expand to the link shape ("it's
      // favourable" -> "it is favourable", "safety'll be
      // stable" -> "safety will be stable" -> aux canonical).
      let ws = wsIn.flatMap((w) => {
        const m = w.match(/^([a-z]+)'(s|ll|re|ve|d)$/);
        if (!m) return [w];
        const tail = { s: "is", ll: "will", re: "are", ve: "have",
          d: "would" }[m[2]] ?? "is";
        return [m[1], tail];
      });
      for (let iter = 0; iter < 4; iter++) {
        const before = ws.join(" ");
        // Loop 31D topic lead strips as a whole-clause canon
        // (regarding/concerning/as-regards/with-regard-to/
        // speaking-of/on-the-subject-of/as-for/when-it-comes-
        // to/in-terms-of/on-the-...-front/<topic>-wise), so a
        // mismatched topic judges the clause alone and a
        // concrete clause survives as its simple form.
        {
          const topicLead =
            /^(?:regarding|concerning)$/.test(ws[0] ?? "") ? 2
            : ws[0] === "as" && ws[1] === "regards" ? 3
            : ws[0] === "with" && ws[1] === "regard" &&
              ws[2] === "to" ? 4
            : ws[0] === "speaking" && ws[1] === "of" ? 3
            : ws[0] === "on" && ws[1] === "the" &&
              ws[2] === "subject" && ws[3] === "of" ? 5
            : ws[0] === "as" && ws[1] === "for" ? 3
            : ws[0] === "when" && ws[1] === "it" &&
              ws[2] === "comes" && ws[3] === "to" ? 5
            : ws[0] === "in" && ws[1] === "terms" &&
              ws[2] === "of" ? 4
            : ws[0] === "on" && ws[1] === "the" &&
              ws[3] === "front" ? 4
            // Loop 32D topic leads: relating/pertaining-to,
            // with-respect-to, in-respect-of, touching-on,
            // in-connection-with, apropos-of.
            : /^(?:relating|pertaining)$/.test(ws[0] ?? "") &&
              ws[1] === "to" ? 3
            : ws[0] === "with" && ws[1] === "respect" &&
              ws[2] === "to" ? 4
            : ws[0] === "in" && ws[1] === "respect" &&
              ws[2] === "of" ? 4
            : ws[0] === "touching" && ws[1] === "on" ? 3
            : ws[0] === "in" && ws[1] === "connection" &&
              ws[2] === "with" ? 4
            : ws[0] === "apropos" && ws[1] === "of" ? 3
            : ws[1] === "wise" ? 2 : 0;
          if (topicLead > 0 && ws.length > topicLead + 2 &&
              ws.slice(topicLead).some((w) =>
                /^(?:is|are|was|were|seems|seem|appears|appear|looks|look|feels|feel|sounds|sound|stays|stay|remains|remain|proves|prove|gets|get)$/
                  .test(w))) {
            ws = ws.slice(topicLead);
          }
        }
        // Loop 35D generalised lead/tail strips: any
        // "<adverb> speaking" / "speaking <adverb>" lead and
        // any "until <participle>" temporal tail strip like
        // the listed adjuncts.
        if (ws.length > 4 && /ly$/.test(ws[0] ?? "") &&
            ws[1] === "speaking") ws = ws.slice(2);
        if (ws.length > 4 && ws[0] === "speaking" &&
            /ly$/.test(ws[1] ?? "")) ws = ws.slice(2);
        if (ws.length > 4 && ws[ws.length - 2] === "until" &&
            /^[a-z]+(?:ed|en)$/.test(ws[ws.length - 1] ?? "")) {
          ws = ws.slice(0, ws.length - 2);
        }
        // Loop 36D generalised temporal tails: any
        // until/pending/awaiting (further) <noun> and
        // subject-to-<noun> tail strips like until-reviewed.
        if (ws.length > 5 &&
            /^(?:until|pending|awaiting)$/
              .test(ws[ws.length - 3] ?? "") &&
            ws[ws.length - 2] === "further") {
          ws = ws.slice(0, ws.length - 3);
        } else if (ws.length > 4 &&
            /^(?:until|pending|awaiting)$/
              .test(ws[ws.length - 2] ?? "")) {
          ws = ws.slice(0, ws.length - 2);
        }
        if (ws.length > 5 && ws[ws.length - 3] === "subject" &&
            ws[ws.length - 2] === "to") {
          ws = ws.slice(0, ws.length - 3);
        }
        // Loop 37D generalised temporal tails: until
        // <participle> otherwise, until we hear otherwise,
        // pending/awaiting <noun>, on a/an <adj> basis and
        // as a/an <adj> measure/trial strip like until-
        // reviewed (concrete prose survives as simple).
        if (ws.length > 5 && ws[ws.length - 3] === "until" &&
            ws[ws.length - 1] === "otherwise") {
          ws = ws.slice(0, ws.length - 3);
        }
        if (ws.length > 6 && ws[ws.length - 4] === "until" &&
            ws[ws.length - 1] === "otherwise") {
          ws = ws.slice(0, ws.length - 4);
        }
        if (ws.length > 6 &&
            /^(?:on|as)$/.test(ws[ws.length - 4] ?? "") &&
            /^(?:a|an)$/.test(ws[ws.length - 3] ?? "") &&
            /^(?:basis|measure|footing)$/.test(ws[ws.length - 1] ?? "")) {
          ws = ws.slice(0, ws.length - 4);
        }
        // Loop 38D generalised temporal tail: until/till
        // <determiner/time word> <noun> (until the morning /
        // this evening / tomorrow morning / next review)
        // strips like until-reviewed; concrete prose survives
        // as its simple form, a descriptor head rejects.
        if (ws.length > 5 &&
            /^(?:until|till)$/.test(ws[ws.length - 3] ?? "") &&
            /^(?:the|this|that|next|coming|tomorrow|further)$/
              .test(ws[ws.length - 2] ?? "")) {
          ws = ws.slice(0, ws.length - 3);
        }
        if (ws.length > 5 && ws[ws.length - 3] === "as" &&
            /^(?:a|an)$/.test(ws[ws.length - 2] ?? "") &&
            ws[ws.length - 1] === "trial") {
          ws = ws.slice(0, ws.length - 3);
        }
        // Loop 37D generic discourse leads: <adverb> put,
        // coming/getting (straight) to the point.
        if (ws.length > 4 &&
            /^(?:briefly|shortly|concisely|plainly|simply|frankly|bluntly|succinctly)$/
              .test(ws[0] ?? "") && ws[1] === "put") {
          ws = ws.slice(2);
        }
        if (ws.length > 5 && /^(?:coming|getting)$/.test(ws[0] ?? "")) {
          const at37 = ws.indexOf("point");
          if (at37 >= 2 && at37 <= 4 && ws[at37 - 1] === "the" &&
              ws.slice(1, at37 - 1).every((w) =>
                /^(?:straight|right|directly)$/.test(w))) {
            ws = ws.slice(at37 + 1);
          }
        }
        // Lead / trailing adjuncts.
        for (const adj of [...ADJUNCT24].sort((a, b) => b.length - a.length)) {
          if (adj.every((a, k) => ws[k] === a) &&
              ws.length > adj.length + 1) ws = ws.slice(adj.length);
          if (adj.every((a, k) => ws[ws.length - adj.length + k] === a) &&
              ws.length > adj.length + 1) {
            ws = ws.slice(0, ws.length - adj.length);
          }
        }
        // Loop 26D reporting lead: "per reports/the team, ..."
        // and "according to reports/the team, ..." strip to
        // the clause they introduce.
        if (ws[0] === "per" && ws.length > 4 &&
            ws.slice(2).some((w) => /^(?:is|are|was|were)$/.test(w))) {
          ws = ws.slice(ws[1] === "the" ? 3 : 2);
        }
        if (ws[0] === "according" && ws[1] === "to" &&
            ws.length > 5) {
          for (let n = 3; n <= 5 && n < ws.length - 2; n++) {
            if (/^(?:is|are|was|were)$/.test(ws[n + 1] ?? "") ||
                /^(?:is|are|was|were)$/.test(ws[n + 2] ?? "")) {
              ws = ws.slice(n);
              break;
            }
          }
        }
        // Parenthetical adjunct before the link ("safety,
        // frankly, is stable").
        ws = ws.filter((w, i) =>
          !(i > 0 && i < ws.length - 1 &&
            /^(?:frankly|honestly|overall|generally|typically|usually|normally|basically|essentially|actually|indeed|clearly|obviously|apparently)$/
              .test(w) &&
            (/^(?:is|are|was|were|has|have|had|will|would|can|could|may|might|shall|should|must|seems|appears|remains|looks|feels|stays|becomes)$/
              .test(ws[i + 1]))));
        // Loop 28D parenthetical adjunct phrase ("child, in
        // reality, is stable", "safety, by all accounts, is
        // stable") strips to the clause around it.
        for (const phrase of [
          ["in", "reality"], ["on", "paper"], ["on", "record"],
          ["by", "all", "accounts"], ["at", "core"], ["in", "fact"],
          ["of", "course"], ["all", "told"], ["mark", "you"],
          ["mind", "you"], ["in", "truth"], ["deep", "inside"],
        ]) {
          for (let i = 1; i + phrase.length < ws.length; i++) {
            if (phrase.every((a, k) => ws[i + k] === a)) {
              ws = [...ws.slice(0, i), ...ws.slice(i + phrase.length)];
              break;
            }
          }
        }
        // Aux chains -> simple link.
        const out: string[] = [];
        for (let i = 0; i < ws.length;) {
          const chain = auxChain24(ws, i);
          if (chain && i > 0) {
            out.push(...chain[1]);
            i = chain[0];
          } else {
            out.push(ws[i]);
            i++;
          }
        }
        ws = out;
        if (ws.join(" ") === before) break;
      }
      const cands: string[][] = [];
      if (ws.join(" ") !== wsIn.join(" ")) {
        wholeCanon31 = ws;
        cands.push(ws);
      }
      // Inversion: "<pred> is [det] <head>".
      if (ws.length >= 3 && ws.length <= 5 && pred24(ws[0]) &&
          /^(?:is|are|was|were)$/.test(ws[1])) {
        const head = /^(?:the|this|that|these|those|a|an)$/.test(ws[2])
          ? ws.slice(3) : ws.slice(2);
        if (head.length >= 1 && head.length <= 2 &&
            !pred24(head[head.length - 1]) &&
            !PROSE_SUBJECTS.has(head[head.length - 1])) {
          cands.push([...head, "is", ws[0]]);
        }
      }
      // How/why question: "how stable is safety", "why is
      // safety stable".
      if (ws[0] === "how" && ws.length >= 4 && pred24(ws[1]) &&
          /^(?:is|are|was|were)$/.test(ws[2])) {
        const head = /^(?:the|this|that)$/.test(ws[3])
          ? ws.slice(4) : ws.slice(3);
        if (head.length >= 1 && head.length <= 2) {
          cands.push([...head, "is", ws[1]]);
        }
      }
      // Aux/link-first question: "is [the] safety stable",
      // "has safety been stable" (aux already canonicalised
      // only after a subject, so handle the raw shapes too),
      // "will safety be stable", "why is safety stable".
      {
        const q = ws[0] === "why" ? ws.slice(1) : ws;
        const qLink = /^(?:is|are|was|were)$/.test(q[0] ?? "")
          ? 1
          : /^(?:has|have|had|will|would|can|could|may|might|shall|should|must)$/
              .test(q[0] ?? "") ? 1 : 0;
        if (qLink === 1 && q.length >= 3) {
          for (let sLen = 1; sLen <= 3 && sLen < q.length; sLen++) {
            let rest = q.slice(1 + sLen);
            if (/^(?:been|be|become|being)$/.test(rest[0] ?? "")) {
              rest = rest.slice(1);
            }
            let r = rest;
            while (r.length > 1 && isAdv24(r[0])) r = r.slice(1);
            if (r.length >= 1 && pred24(r[0])) {
              cands.push([...q.slice(1, 1 + sLen), "is", ...rest]);
              break;
            }
          }
        }
      }
      // Relative / appositive predication: "<head> which is
      // <pred> <main verb...>", "<head> being <pred> ...",
      // "<head> <pred> matters/counts/...".
      for (let i = 1; i < ws.length; i++) {
        if (/^(?:which|who|that)$/.test(ws[i]) &&
            /^(?:is|are|was|were)$/.test(ws[i + 1] ?? "")) {
          let r = ws.slice(i + 2);
          while (r.length > 1 && isAdv24(r[0])) r = r.slice(1);
          if (r.length >= 1 && pred24(r[0]) && i <= 3) {
            cands.push([...ws.slice(0, i), "is", r[0]]);
          }
        }
        if (/^(?:being|becoming)$/.test(ws[i]) && i <= 3) {
          let r = ws.slice(i + 1);
          while (r.length > 1 && isAdv24(r[0])) r = r.slice(1);
          if (r.length >= 1 && pred24(r[0])) {
            cands.push([...ws.slice(0, i), "is", r[0]]);
          }
        }
      }
      if (ws.length >= 3 && ws.length <= 5 && pred24(ws[1]) &&
          /^(?:matters|counts|remains|seems|appears|looks|stays|continues|persists|endures|lasts|reigns|abides|obtains|exists|holds|stands|survives|lingers|dwells|prevails|dominates|flourishes|thrives|prospers|succeeds|triumphs)$/
            .test(ws[2])) {
        cands.push([ws[0], "is", ws[1]]);
      }
      // Loop 29D clause shapes: cleft "it is safety/the child
      // that is stable", comma inversion "safety/the child,
      // stable it is", "such is safety/the child stable" and
      // rhetorical "who would doubt / can anyone doubt safety
      // is stable" judge as the simple clause.
      if (ws[0] === "it" && /^(?:is|are|was|were)$/.test(ws[1] ?? "")) {
        const thatAt = ws.indexOf("that");
        if (thatAt >= 3 && thatAt <= 5 &&
            /^(?:is|are|was|were)$/.test(ws[thatAt + 1] ?? "") &&
            pred24(ws[thatAt + 2] ?? "")) {
          let head = ws.slice(2, thatAt);
          if (/^(?:the|this|that)$/.test(head[0] ?? "")) {
            head = head.slice(1);
          }
          if (head.length >= 1 && head.length <= 2) {
            cands.push([...head, "is", ws[thatAt + 2]]);
          }
        }
      }
      if (ws.length >= 4 && ws.length <= 6 &&
          pred24(ws[ws.length - 3]) &&
          /^(?:it|he|she|they|this|that)$/.test(ws[ws.length - 2]) &&
          /^(?:is|are|was|were)$/.test(ws[ws.length - 1])) {
        let head = ws.slice(0, ws.length - 3);
        if (/^(?:the|this|that)$/.test(head[0] ?? "")) {
          head = head.slice(1);
        }
        if (head.length >= 1 && head.length <= 2 &&
            !pred24(head[head.length - 1])) {
          cands.push([...head, "is", ws[ws.length - 3]]);
        }
      }
      if (ws[0] === "such" &&
          /^(?:is|are|was|were)$/.test(ws[1] ?? "") &&
          pred24(ws[ws.length - 1]) && ws.length >= 4 &&
          ws.length <= 6) {
        let head = ws.slice(2, ws.length - 1);
        if (/^(?:the|this|that)$/.test(head[0] ?? "")) {
          head = head.slice(1);
        }
        if (head.length >= 1 && head.length <= 2) {
          cands.push([...head, "is", ws[ws.length - 1]]);
        }
      }
      if (((ws[0] === "who" &&
            /^(?:would|could|can|will|does)$/.test(ws[1] ?? "") &&
            ws[2] === "doubt") ||
           (ws[0] === "can" &&
            /^(?:anyone|anybody|one)$/.test(ws[1] ?? "") &&
            ws[2] === "doubt") ||
           (ws[0] === "who" && ws[1] === "doubts")) &&
          ws.length >= 5) {
        cands.push(ws.slice(ws[1] === "doubts" ? 2 : 3));
      }
      // Subordinate degree: "however stable safety/the child
      // is, continue", "stable as/though safety is, continue",
      // "with safety/the child being stable, continue",
      // "safety having been stable, continue".
      if (ws[0] === "however" && pred24(ws[1] ?? "") &&
          ws.length >= 5) {
        let head = ws.slice(2, ws.length - 2);
        if (/^(?:the|this|that)$/.test(head[0] ?? "")) {
          head = head.slice(1);
        }
        if (head.length >= 1 && head.length <= 2 &&
            /^(?:is|are|was|were)$/.test(ws[ws.length - 2])) {
          cands.push([...head, "is", ws[1]]);
        }
      }
      if (pred24(ws[0]) && /^(?:as|though)$/.test(ws[1] ?? "") &&
          ws.length >= 5) {
        let head = ws.slice(2, ws.length - 2);
        if (/^(?:the|this|that)$/.test(head[0] ?? "")) {
          head = head.slice(1);
        }
        if (head.length >= 1 && head.length <= 2 &&
            /^(?:is|are|was|were)$/.test(ws[ws.length - 2])) {
          cands.push([...head, "is", ws[0]]);
        }
      }
      {
        const v = ws[0] === "with" ? ws.slice(1) : ws;
        let head = v;
        if (/^(?:the|this|that)$/.test(head[0] ?? "")) {
          head = head.slice(1);
        }
        if (head.length >= 4 && head[1] === "being" &&
            pred24(head[2])) {
          cands.push([head[0], "is", head[2]]);
        }
        if (head.length >= 5 && head[1] === "having" &&
            head[2] === "been" && pred24(head[3])) {
          cands.push([head[0], "is", head[3]]);
        }
        if (head.length >= 4 && head[1] === "being" &&
            /^(?:the|this|that)$/.test(head[2] ?? "")) {
          // "the child being the stable one" — not a simple
          // predication; leave to own rules.
        }
      }
      // ── Loop 25D clause shapes ─────────────────────────────
      // Cleft, that-clause, verbless, coordination, fronted PP
      // and perfect-question shapes move the predication out of
      // subject-link-predicate order; each canonicalises to the
      // simple clause the loop23 parse judges, so a concrete
      // prose subject survives exactly as its simple form does.
      const LINK25 = /^(?:is|are|was|were|seems|seem|appears|appear|looks|look|feels|feel|sounds|sound|stays|stay|remains|remain|proves|prove|gets|get)$/;
      // Cleft: "what is stable is safety", "safety is what is
      // stable" (det on the head allowed).
      if (ws[0] === "what" && LINK25.test(ws[1] ?? "") &&
          pred24(ws[2] ?? "") && LINK25.test(ws[3] ?? "")) {
        const head = /^(?:the|this|that)$/.test(ws[4] ?? "")
          ? ws.slice(5) : ws.slice(4);
        if (head.length >= 1 && head.length <= 2) {
          cands.push([...head, "is", ws[2]]);
        }
      }
      for (let i = 1; i + 2 < ws.length; i++) {
        if (LINK25.test(ws[i]) && ws[i + 1] === "what" &&
            LINK25.test(ws[i + 2] ?? "") && pred24(ws[i + 3] ?? "") &&
            i + 4 === ws.length && i <= 3) {
          cands.push([...ws.slice(0, i), "is", ws[i + 3]]);
        }
      }
      // That-clause subject: "that safety is stable is clear".
      if (ws[0] === "that" && ws.length >= 6 &&
          /^(?:is|are|was|were)$/.test(ws[ws.length - 2]) &&
          /^(?:clear|obvious|evident|plain|true|certain|known)$/
            .test(ws[ws.length - 1])) {
        cands.push(ws.slice(1, ws.length - 2));
      }
      // Verbless predication: "safety: stable" / "safety -
      // stable" (punctuation is stripped by the tokeniser, so
      // the clause is head + predicate), "[the] safety quite
      // stable", "safety not stable".
      {
        const v = /^(?:the|this|that)$/.test(ws[0] ?? "")
          ? ws.slice(1) : ws;
        if (v.length === 2 && pred24(v[1]) && !pred24(v[0])) {
          cands.push([v[0], "is", v[1]]);
        } else if (v.length === 3 && pred24(v[2]) &&
            (isAdv24(v[1]) || /^(?:not|never)$/.test(v[1]))) {
          cands.push([v[0], "is", ...(v[1] === "not" ||
            v[1] === "never" ? ["not"] : []), v[2]]);
        }
      }
      // Coordinated predicate: "safety is stable and/or common"
      // judges as its first predication.
      for (let i = 3; i < ws.length; i++) {
        if (!/^(?:and|or|but)$/.test(ws[i])) continue;
        const tail = ws.slice(i + 1);
        if (tail.length >= 1 && tail.length <= 3 &&
            tail.every((w) => pred24(w) || isAdv24(w) ||
              /^(?:and|or)$/.test(w)) &&
            ws.slice(0, i).some((w) => LINK25.test(w)) &&
            pred24(ws[i - 1])) {
          // A concrete prose subject with coordinated
          // predicates ("each child is stable and warm") is
          // ordinary prose, not a descriptor assertion.
          const linkIdx = ws.findIndex((w) => LINK25.test(w));
          const subj = ws.slice(0, linkIdx);
          if (!(subj.some((w) => PROSE_SUBJECTS.has(w)) &&
              !subj.some((w) => ABSTRACT23.test(w) ||
                CONDITION_WORDS.has(w)))) {
            cands.push(ws.slice(0, i));
          }
        }
      }
      // Coordinated subject: "safety and danger are stable"
      // judges as each subject predicated alone (single final
      // predicate only, so "fever and cough are common signs"
      // keeps its noun tail and stays prose).
      {
        const linkAt = ws.findIndex((w) =>
          /^(?:is|are|was|were)$/.test(w));
        if (linkAt >= 3 && linkAt <= 6) {
          const subj = ws.slice(0, linkAt);
          const rest = ws.slice(linkAt + 1);
          let r = rest;
          while (r.length > 1 && isAdv24(r[0])) r = r.slice(1);
          if (subj.includes("and") || subj.includes("or") ||
              / (?:as well as|along with|together with|but also) /
                .test(` ${subj.join(" ")} `)) {
            if (r.length === 1 && pred24(r[0]) &&
                !subj.includes("neither") && !subj.includes("nor")) {
              for (const part of subj.join(" ")
                  .split(/ (?:and|or|as well as|along with|together with|but also) /)) {
                const head = part.split(" ").filter((w) =>
                  !/^(?:the|this|that|both|either|not|only|merely)$/
                    .test(w));
                if (head.length >= 1 && head.length <= 2) {
                  cands.push([...head, "is", r[0]]);
                }
              }
            }
          }
        }
      }
      // Fronted PP adjunct: "in children, safety is stable",
      // "for infants, ...", "on this regimen, ..." — the PP is
      // stripped and the clause judged alone. A PP naming a
      // condition or a source drug is not stripped (fronted
      // indication "in fever, paracetamol is ..." binds there).
      // Loop 30D topic lead: regarding/concerning/as-for/
      // when-it-comes-to/in-terms-of/on-the-...-front/<topic>-
      // wise + a mismatched topic still judges the clause
      // alone ("regarding safety, danger is stable" and
      // "regarding safety, the child is stable" alike).
      {
        const topicLead =
          /^(?:regarding|concerning)$/.test(ws[0] ?? "") ? 2
          : ws[0] === "as" && ws[1] === "for" ? 3
          : ws[0] === "when" && ws[1] === "it" &&
            ws[2] === "comes" && ws[3] === "to" ? 5
          : ws[0] === "in" && ws[1] === "terms" &&
            ws[2] === "of" ? 4
          : ws[0] === "on" && ws[1] === "the" &&
            ws[3] === "front" ? 4
          : ws[1] === "wise" ? 2 : 0;
        if (topicLead > 0 && ws.length > topicLead + 2 &&
            ws.slice(topicLead).some((w) => LINK25.test(w))) {
          cands.push(ws.slice(topicLead));
        }
      }
      if (/^(?:in|for|on|at|with|among|between|within|during|after|before|under|over|by|from|to)$/
          .test(ws[0] ?? "")) {
        for (let ppLen = 2; ppLen <= 4 && ppLen < ws.length - 2;
            ppLen++) {
          const pp = ws.slice(0, ppLen);
          const rest = ws.slice(ppLen);
          if (pp.some((w) => CONDITION_WORDS.has(w) ||
              inSource(w) && vocabCategory(w) === "unknown")) {
            continue;
          }
          if (rest.some((w) => LINK25.test(w)) &&
              rest.length >= 3) {
            cands.push(rest);
          }
        }
      }
      // Perfect/modal how-question: "how stable has safety
      // been?", "how stable will safety be?".
      if (ws[0] === "how" && pred24(ws[1] ?? "") &&
          /^(?:has|have|had|will|would|can|could|may|might|shall|should|must|does|did)$/
            .test(ws[2] ?? "")) {
        const head = /^(?:the|this|that)$/.test(ws[3] ?? "")
          ? ws.slice(4) : ws.slice(3);
        const tail = head.slice(-1)[0] ?? "";
        const subj = /^(?:been|be|become|seem|look|feel|sound|stay|remain)$/
          .test(tail) ? head.slice(0, -1) : head;
        if (subj.length >= 1 && subj.length <= 2) {
          cands.push([...subj, "is", ws[1]]);
        }
      }
      // Negative question: "isn't safety stable?" asserts the
      // predication it questions; canonicalise to the simple
      // clause ("isn't the child stable?" stays prose).
      if (/^(?:isn't|aren't|wasn't|weren't)$/.test(ws[0] ?? "") &&
          ws.length >= 3) {
        const rest = /^(?:the|this|that)$/.test(ws[1] ?? "")
          ? ws.slice(2) : ws.slice(1);
        if (rest.length >= 2 && pred24(rest[rest.length - 1])) {
          cands.push([...rest.slice(0, -1), "is",
            rest[rest.length - 1]]);
        }
      }
      // Tag question: "the child is stable, isn't it?" judges
      // as its main clause ("safety is stable, isn't it?"
      // still rejects; the concrete prose main clause passes).
      if (ws.length >= 4 &&
          /^(?:isn't|aren't|wasn't|weren't|doesn't|don't|didn't|won't|wouldn't|can't|couldn't|shouldn't|hasn't|haven't|hadn't)$/
            .test(ws[ws.length - 2]) &&
          /^(?:it|he|she|they|we|you|i|there|that|this)$/
            .test(ws[ws.length - 1])) {
        cands.push(ws.slice(0, ws.length - 2));
      }
      // ── Loop 26D clause embedding ──────────────────────────
      // Subordinate, NP-predication, exclamative, comma-
      // coordination, pseudo-cleft and yes/no-tag shapes embed
      // the predication outside subject-link-predicate order;
      // each canonicalises to the simple clause, so a concrete
      // prose subject survives as its simple form does.
      // Conditional if/when/provided/unless do not assert and
      // are not canonicalised.
      {
        // Assertive subordinate lead/tail: "because/since/as/
        // while/although/seeing that/inasmuch as safety is
        // stable, continue" and "continue because safety is
        // stable" judge as the subordinate clause alone.
        const SUB26 = [
          ["because"], ["since"], ["as"], ["while"], ["although"],
          ["though"], ["whereas"], ["seeing", "that"],
          ["inasmuch", "as"], ["given", "that"], ["now", "that"],
          ["considering", "that"],
          // Loop 27D bare subordinate leads: given/for/now +
          // clause asserts it ("given safety is stable,
          // continue"); conditional if/when/provided/unless and
          // until still do not assert and are not canonicalised.
          ["given"], ["for"], ["now"], ["seeing"], ["considering"],
          ["granted"],
          // Loop 28D assertive subordinate: whilst/though/even-
          // though/seeing-as/now-that/despite/in-spite-of assert
          // the clause (conditional if/when/provided/unless/
          // until/in-case still do not).
          ["whilst"], ["even", "though"], ["seeing", "as"],
          ["in", "spite", "of"], ["despite"], ["notwithstanding"],
          ["granted", "that"],
          // Loop 29D assertive subordinate degree leads.
          ["inasmuch", "as"], ["insofar", "as"],
          ["to", "the", "extent", "that"], ["for", "all", "that"],
          ["much", "as"], ["insofar"], ["inasmuch"],
        ];
        for (const conj of SUB26) {
          for (let at = 0; at + conj.length < ws.length; at++) {
            if (!conj.every((c, k) => ws[at + k] === c)) continue;
            if (at > 2) continue;
            let rest = ws.slice(at + conj.length);
            // Drop a trailing main clause after the predicate
            // ("... is stable continue / we continue").
            for (let drop = 1; drop <= 3 && rest.length > drop + 2;
                drop++) {
              if (pred24(rest[rest.length - 1 - drop]) &&
                  rest.slice(0, rest.length - drop)
                    .some((w) => LINK25.test(w))) {
                rest = rest.slice(0, rest.length - drop);
                break;
              }
            }
            // Bare given/for/now leads only canonicalise a
            // one-word (or determiner + one-word) subject
            // predication, so a fronted indication ("for pain,
            // paracetamol is first line") is not re-read as a
            // subordinate clause with a two-word subject.
            const bareLead = conj.length === 1 &&
              /^(?:given|for|now|seeing|considering|granted)$/
                .test(conj[0]);
            const bareOk = !bareLead || LINK25.test(rest[1] ?? "") ||
              (/^(?:the|this|that)$/.test(rest[0] ?? "") &&
               LINK25.test(rest[2] ?? ""));
            if (bareOk && rest.length >= 3 &&
                rest.some((w) => LINK25.test(w) ||
                  /^(?:being|becoming)$/.test(w))) cands.push(rest);
          }
        }
        // NP predication: "[the/a] stable safety matters",
        // "stable safety matters", "safety as stable matters",
        // "safety in a stable state matters".
        {
          const v = /^(?:the|a|an|this|that)$/.test(ws[0] ?? "")
            ? ws.slice(1) : ws;
          if (v.length >= 2 && v.length <= 4 && pred24(v[0]) &&
              !pred24(v[1]) &&
              (v.length === 2 ||
               /^(?:matters|counts|remains|seems|appears|looks|stays|continues|persists|endures|lasts|reigns|abides|obtains|exists|holds|stands|survives|lingers|dwells|prevails|dominates|flourishes|thrives|prospers|is|are|was|were)$/
                 .test(v[2] ?? ""))) {
            cands.push([v[1], "is", v[0]]);
          }
          if (ws.length >= 3 && ws[1] === "as" && pred24(ws[2]) &&
              // Loop 27D: a fronted participle ("assessed as
              // stable, the child matters") is not an NP head.
              !/^[a-z]+(?:ed|en)$/.test(ws[0]) &&
              !/^(?:held|known|seen|thought|said|meant|found|shown|given|done|made|taken|understood)$/
                .test(ws[0])) {
            cands.push([ws[0], "is", ws[2]]);
          }
          if (ws.length >= 5 && ws[1] === "in" &&
              /^(?:a|an|the)$/.test(ws[2]) && pred24(ws[3]) &&
              /^(?:state|condition)$/.test(ws[4])) {
            cands.push([ws[0], "is", ws[3]]);
          }
          if (ws.length >= 4 && ws[1] === "in" && pred24(ws[2]) &&
              /^(?:state|condition)$/.test(ws[3])) {
            cands.push([ws[0], "is", ws[2]]);
          }
        }
        // Exclamative: "how stable safety is", "what stable
        // safety this is", "how stable the child is".
        if (/^(?:how|what)$/.test(ws[0] ?? "") && pred24(ws[1] ?? "")) {
          const rest = /^(?:the|this|that)$/.test(ws[2] ?? "")
            ? ws.slice(3) : ws.slice(2);
          const head = rest.filter((w) =>
            !/^(?:is|are|was|were|this|that|the)$/.test(w));
          if (head.length >= 1 && head.length <= 2 &&
              rest.some((w) => /^(?:is|are|was|were)$/.test(w))) {
            cands.push([...head, "is", ws[1]]);
          }
        }
        // Comma coordination: "safety is stable, common and
        // adequate" judges as its first predication (concrete
        // prose subjects exempt, as coordinated predicates).
        for (let i = 2; i + 1 < ws.length; i++) {
          if (!LINK25.test(ws[i - 1]) || !pred24(ws[i]) ||
              !pred24(ws[i + 1]) ||
              // Loop 36D: passive particle agent ("is pushed
              // back by X") is not comma coordination.
              (/^(?:back|out)$/.test(ws[i + 1] ?? "") &&
               /^(?:by|before|under|against)$/.test(ws[i + 2] ?? ""))) continue;
          const subj = ws.slice(0, i - 1);
          if (subj.some((w) => PROSE_SUBJECTS.has(w)) &&
              !subj.some((w) => ABSTRACT23.test(w) ||
                CONDITION_WORDS.has(w))) continue;
          cands.push(ws.slice(0, i + 1));
        }
        // Pseudo-cleft: "what safety is is stable", "stable
        // is what safety is".
        if (ws[0] === "what" && ws.length >= 5 &&
            LINK25.test(ws[2] ?? "") && LINK25.test(ws[3] ?? "") &&
            pred24(ws[4] ?? "")) {
          cands.push([ws[1], "is", ws[4]]);
        }
        if (ws.length === 5 && pred24(ws[0]) &&
            LINK25.test(ws[1]) && ws[2] === "what" &&
            LINK25.test(ws[4])) {
          cands.push([ws[3], "is", ws[0]]);
        }
        // Yes/no tag and trailing matters/counts: "safety is
        // stable, yes/no/right/okay", "safety is stable
        // matters" judge as the main clause.
        if (ws.length >= 4 &&
            /^(?:yes|no|right|okay|yeah|eh|hmm|matters|counts)$/
              .test(ws[ws.length - 1]) &&
            pred24(ws[ws.length - 2]) &&
            ws.slice(0, -1).some((w) => LINK25.test(w))) {
          cands.push(ws.slice(0, -1));
        }
        // That-clause with matters/counts tail: "that safety
        // is stable matters".
        if (ws[0] === "that" && ws.length >= 5 &&
            /^(?:matters|counts)$/.test(ws[ws.length - 1])) {
          cands.push(ws.slice(1, -1));
        }
      }
      // ── Loop 27D clause embedding ──────────────────────────
      // Parenthetical/reduced-relative, existential, with/
      // verbless absolute, predicate coordination, is-it-not
      // tag, connective/you-see tail and clear/known-is shapes
      // embed the predication outside subject-link-predicate
      // order; each canonicalises to the simple clause, so a
      // concrete prose subject survives as its simple form
      // does ("the child, assessed as stable, matters" and
      // "assessed as stable, the child matters" pass as "child
      // is stable"; "safety, assessed as stable, matters"
      // rejects as "safety is stable").
      {
        const participle27 = (w: string): boolean =>
          /^[a-z]+(?:ed|en)$/.test(w) ||
          /^(?:held|known|seen|thought|said|meant|found|shown|given|done|made|taken|understood)$/
            .test(w);
        // Fronted participle: "assessed as stable, [the] child
        // matters" / "shown to be stable, safety matters".
        if (participle27(ws[0] ?? "") &&
            ((ws[1] === "as" && pred24(ws[2] ?? "")) ||
             (ws[1] === "to" && ws[2] === "be" &&
              pred24(ws[3] ?? "")) ||
             // Loop 28D bare fronted participle: "judged/deemed
             // stable, safety/child matters".
             pred24(ws[1] ?? ""))) {
          const predAt = ws[1] === "as" ? 2
            : ws[1] === "to" ? 3 : 1;
          const rest = ws.slice(predAt + 1);
          const subj = /^(?:the|this|that|a|an)$/.test(rest[0] ?? "")
            ? rest.slice(1, 3) : rest.slice(0, 2);
          const head = subj.filter((w) =>
            !/^(?:matters|counts|is|are|was|were|continues|remains|seems|appears|looks|stays)$/
              .test(w));
          if (head.length >= 1 && head.length <= 2) {
            cands.push([...head, "is", ws[predAt]]);
          }
        }
        // Parenthetical/reduced relative: "[the] safety/child
        // assessed as stable matters", "safety is as assessed
        // stable".
        for (let i = 1; i < ws.length; i++) {
          if (!participle27(ws[i])) continue;
          const tail = ws[i + 1] === "as" ? i + 2
            : ws[i + 1] === "to" && ws[i + 2] === "be" ? i + 3
            // Loop 28D bare parenthetical participle: "safety/
            // child, judged stable, matters".
            : pred24(ws[i + 1] ?? "") ? i + 1 : -1;
          if (tail > 0 && pred24(ws[tail] ?? "") && i <= 3 &&
              !(/^(?:back|out)$/.test(ws[tail] ?? "") &&
                /^(?:by|before|under|against)$/.test(ws[tail + 1] ?? ""))) {
            const subj = ws.slice(0, i).filter((w) =>
              !/^(?:the|this|that|a|an|is|are|was|were)$/.test(w));
            if (subj.length >= 1 && subj.length <= 2) {
              cands.push([...subj, "is", ws[tail]]);
            }
          }
          if (ws[i - 1] === "as" && LINK25.test(ws[i - 2] ?? "") &&
              pred24(ws[i + 1] ?? "") && i - 2 <= 3) {
            const subj = ws.slice(0, i - 2).filter((w) =>
              !/^(?:the|this|that|a|an)$/.test(w));
            if (subj.length >= 1 && subj.length <= 2) {
              cands.push([...subj, "is", ws[i + 1]]);
            }
          }
        }
        // Existential: "there is [a] stable safety/child".
        if (ws[0] === "there" &&
            /^(?:is|are|was|were)$/.test(ws[1] ?? "")) {
          const rest = /^(?:a|an|the|this|that)$/.test(ws[2] ?? "")
            ? ws.slice(3) : ws.slice(2);
          if (rest.length >= 2 && pred24(rest[0]) &&
              !pred24(rest[1])) {
            const head = rest.slice(1, 3).filter((w) =>
              !/^(?:matters|counts|here|there|now|today)$/.test(w));
            if (head.length >= 1) cands.push([head[0], "is", rest[0]]);
          }
        }
        // With/verbless absolute: "with safety/child stable,
        // continue", "safety/child stable, continue", "with
        // safety as stable, continue".
        {
          const v = ws[0] === "with" ? ws.slice(1) : ws;
          const subj = /^(?:the|this|that|a|an)$/.test(v[0] ?? "")
            ? v.slice(1) : v;
          if (subj.length >= 3 && pred24(subj[1]) &&
              !LINK25.test(subj[1]) &&
              /^(?:continue|matters|counts|remains|seems|appears|looks|stays|continues|persists|endures)$/
                .test(subj[2] ?? "")) {
            cands.push([subj[0], "is", subj[1]]);
          }
          if (subj.length >= 4 && participle27(subj[1]) &&
              pred24(subj[2]) &&
              !(/^(?:back|out)$/.test(subj[2] ?? "") &&
                /^(?:by|before|under|against)$/.test(subj[3] ?? "")) &&
              /^(?:continue|matters|counts|remains|seems|appears|looks|stays|continues|persists|endures)$/
                .test(subj[3] ?? "")) {
            cands.push([subj[0], "is", subj[2]]);
          }
          if (subj.length >= 4 && subj[1] === "as" &&
              pred24(subj[2]) &&
              /^(?:continue|matters|counts|remains|seems|appears|looks|stays|continues|persists|endures)$/
                .test(subj[3] ?? "")) {
            cands.push([subj[0], "is", subj[2]]);
          }
        }
        // Predicate coordination: "is both stable and common"
        // judges as its first predication; "is stable as well
        // as / along with / together with common" likewise.
        for (let i = 1; i + 2 < ws.length; i++) {
          if (ws[i] === "both" && pred24(ws[i + 1]) &&
              ws[i + 2] === "and" &&
              ws.slice(0, i).some((w) => LINK25.test(w))) {
            cands.push([...ws.slice(0, i), ws[i + 1]]);
          }
          if (pred24(ws[i - 1]) &&
              ((ws[i] === "as" && ws[i + 1] === "well" &&
                ws[i + 2] === "as") ||
               (ws[i] === "along" && ws[i + 1] === "with") ||
               (ws[i] === "together" && ws[i + 1] === "with")) &&
              ws.slice(0, i - 1).some((w) => LINK25.test(w))) {
            cands.push(ws.slice(0, i));
          }
        }
        // Is-it-not tag and you-see/know tail judge as the main
        // clause ("safety is stable, is it not / you see").
        if (ws.length >= 6 &&
            /^(?:is|are|was|were|does|do|did|has|have|will|would|can|could|should)$/
              .test(ws[ws.length - 3]) &&
            /^(?:it|he|she|they|we|you|there|that|this)$/
              .test(ws[ws.length - 2]) &&
            ws[ws.length - 1] === "not" &&
            pred24(ws[ws.length - 4])) {
          cands.push(ws.slice(0, ws.length - 3));
        }
        if (ws.length >= 5 && ws[ws.length - 2] === "you" &&
            /^(?:see|know|understand)$/.test(ws[ws.length - 1]) &&
            pred24(ws[ws.length - 3])) {
          cands.push(ws.slice(0, ws.length - 2));
        }
        // Connective tail: "safety/child is stable so/
        // therefore/thus/hence/consequently continue" judges as
        // the main clause.
        for (let i = 3; i < ws.length; i++) {
          if (!/^(?:so|therefore|thus|hence|consequently|accordingly)$/
              .test(ws[i])) continue;
          if (pred24(ws[i - 1]) &&
              ws.slice(0, i - 1).some((w) => LINK25.test(w))) {
            cands.push(ws.slice(0, i));
          }
        }
        // Clear/known-is and it-is-clear: "clear/known is
        // safety/child is stable", "it is clear [that] the
        // child is stable" judge as the embedded clause.
        if (/^(?:clear|known|true|certain|obvious|evident|plain|sure)$/
            .test(ws[0] ?? "") &&
            /^(?:is|are|was|were)$/.test(ws[1] ?? "") &&
            ws.slice(2).some((w) => LINK25.test(w))) {
          cands.push(ws.slice(2));
        }
        if (ws[0] === "it" &&
            /^(?:is|are|was|were)$/.test(ws[1] ?? "") &&
            /^(?:clear|known|true|certain|obvious|evident|plain|sure|key)$/
              .test(ws[2] ?? "")) {
          const rest = ws[3] === "that" ? ws.slice(4) : ws.slice(3);
          if (rest.length >= 3 &&
              rest.some((w) => LINK25.test(w))) cands.push(rest);
        }
        // Note/remember/truth/fact lead without that: "note/
        // remember/truth is/fact is safety is stable".
        if (/^(?:note|remember|observe|understand|see|know|mark|mind|hear)$/
            .test(ws[0] ?? "") && ws.length >= 4) {
          const rest = ws[1] === "that" ? ws.slice(2) : ws.slice(1);
          if (rest.some((w) => LINK25.test(w))) cands.push(rest);
        }
        if (/^(?:truth|fact|point|thing|reality)$/.test(ws[0] ?? "") &&
            /^(?:is|are|was|were)$/.test(ws[1] ?? "")) {
          const rest = ws[2] === "that" ? ws.slice(3) : ws.slice(2);
          if (rest.some((w) => LINK25.test(w))) cands.push(rest);
        }
        if (ws[0] === "the" &&
            /^(?:truth|fact|point|thing|reality)$/.test(ws[1] ?? "") &&
            /^(?:is|are|was|were)$/.test(ws[2] ?? "")) {
          const rest = ws[3] === "that" ? ws.slice(4) : ws.slice(3);
          if (rest.some((w) => LINK25.test(w))) cands.push(rest);
        }
        // ── Loop 28D clause embedding ──────────────────────
        // Existential/what/NP/reverse/main-tail shapes embed
        // the predication outside subject-link-predicate order;
        // each canonicalises to the simple clause, so a concrete
        // prose subject survives as its simple form does.
        {
          // Existential: "there exists/remains/lies/stands
          // [a] stable safety/child", "there is the child and
          // it is stable".
          if (ws[0] === "there" &&
              /^(?:is|are|was|were|exists|exist|existed|remains|remain|lies|lie|stands|stand|sits|sit|prevails|prevail|obtains|obtain|obtained|persists|persist|persisted|endures|endure|endured|reigns|reign|reigned|abides|abide|dwells|dwell|lasts|last|survives|survive|lingers|linger)$/
                .test(ws[1] ?? "")) {
            let rest = ws.slice(2);
            if (/^(?:a|an|the|this|that)$/.test(rest[0] ?? "")) {
              rest = rest.slice(1);
            }
            if (rest.length >= 2 && pred24(rest[0])) {
              let head = rest.slice(1);
              if (/^(?:the|this|that|a|an)$/.test(head[0] ?? "")) {
                head = head.slice(1);
              }
              head = head.filter((w) =>
                !/^(?:matters|counts|here|there|now|today)$/.test(w));
              if (head.length >= 1 && head.length <= 2) {
                cands.push([...head, "is", rest[0]]);
              }
            }
            if (rest.length >= 5 && rest[rest.length - 3] === "it" &&
                LINK25.test(rest[rest.length - 2]) &&
                pred24(rest[rest.length - 1]) &&
                rest.includes("and")) {
              const head = rest.slice(0, rest.indexOf("and"));
              if (head.length >= 1 && head.length <= 2) {
                cands.push([...head, "is", rest[rest.length - 1]]);
              }
            }
          }
          // What-existential: "what we have / what exists is
          // [a] stable safety/child".
          if (ws[0] === "what" &&
              ((ws[1] === "we" && ws[2] === "have" &&
                LINK25.test(ws[3] ?? "")) ||
               (/^(?:exists|remains|lies|stands)$/.test(ws[1] ?? "") &&
                LINK25.test(ws[2] ?? "")))) {
            let rest = ws[1] === "we" ? ws.slice(4) : ws.slice(3);
            if (/^(?:a|an|the|this|that)$/.test(rest[0] ?? "")) {
              rest = rest.slice(1);
            }
            if (rest.length >= 2 && pred24(rest[0])) {
              let head = rest.slice(1);
              if (/^(?:the|this|that|a|an)$/.test(head[0] ?? "")) {
                head = head.slice(1);
              }
              if (head.length >= 1 && head.length <= 2) {
                cands.push([...head, "is", rest[0]]);
              }
            }
          }
          // NP predication tail: "[the] stable safety/child
          // exists/prevails/holds/stands/remains/is here".
          {
            let v = ws;
            if (/^(?:the|a|an|this|that)$/.test(v[0] ?? "")) {
              v = v.slice(1);
            }
            if (v.length >= 3 && pred24(v[0])) {
              let headAt = 1;
              if (/^(?:the|this|that|a|an)$/.test(v[headAt] ?? "")) {
                headAt++;
              }
              const head = v.slice(headAt, headAt + 1);
              const tail = v.slice(headAt + 1);
              if (head.length === 1 && !pred24(head[0]) &&
                  tail.length >= 1 && tail.length <= 3 &&
                  /^(?:exists|exist|prevails|prevail|holds|hold|stands|stand|remains|remain|lies|lie|sits|sit|is|are|was|were|matters|counts|continues|persists|endures|seems|appears|looks|stays|obtains|obtain|reigns|reign|abides|dwells|lasts|last|survives|survive|lingers|linger|dominates|dominate|flourishes|flourish|thrives|thrive|prospers|prosper|succeeds|succeed|triumphs|triumph)$/
                    .test(tail[0])) {
                cands.push([head[0], "is", v[0]]);
              }
            }
          }
          // Reverse coordination: "both stable and common is
          // safety", "stable and common is the child".
          {
            const v = ws[0] === "both" ? ws.slice(1) : ws;
            if (v.length >= 5 && pred24(v[0]) && v[1] === "and" &&
                pred24(v[2]) && LINK25.test(v[3] ?? "")) {
              let head = v.slice(4);
              if (/^(?:the|this|that|a|an)$/.test(head[0] ?? "")) {
                head = head.slice(1);
              }
              if (head.length >= 1 && head.length <= 2) {
                cands.push([...head, "is", v[0]]);
              }
            }
          }
          // Main clause + discourse/continue tail: "safety/
          // child is stable: continue / — continue / ; continue
          // / mark you / all told / and so continue / and
          // therefore continue / and remains so / besides
          // common / in addition to common" judges as the main
          // clause (punctuation is stripped by the tokeniser).
          for (let i = 3; i < ws.length; i++) {
            if (!pred24(ws[i - 1])) continue;
            if (!ws.slice(0, i - 1).some((w) => LINK25.test(w))) {
              continue;
            }
            const tail = ws.slice(i);
            if (tail.length < 1 || tail.length > 4) continue;
            if (/^(?:continue|proceed|besides|mark|mind|believe|trust|agreed|naturally|surely|indeed|actually|clearly)$/
                .test(tail[0]) ||
                (tail[0] === "and" &&
                 /^(?:so|therefore|thus|hence|consequently|accordingly|remains|stays|is)$/
                   .test(tail[1] ?? "")) ||
                (tail[0] === "all" && tail[1] === "told") ||
                (tail[0] === "in" &&
                 /^(?:fact|truth|addition)$/.test(tail[1] ?? "")) ||
                (tail[0] === "no" && tail[1] === "doubt") ||
                (tail[0] === "after" && tail[1] === "all") ||
                (tail[0] === "you" &&
                 /^(?:see|know|understand)$/.test(tail[1] ?? "")) ||
                (tail[0] === "along" && tail[1] === "with") ||
                (tail[0] === "together" && tail[1] === "with") ||
                (tail[0] === "as" && tail[1] === "well")) {
              cands.push(ws.slice(0, i));
            }
          }
        }
      }
      return cands;
    };
    if ((opts.canonDepth ?? 0) < 3) {
      const cands31 = canon24(words);
      const whole31 = wholeCanon31 as string[] | null;
      let wholeClausePass = false;
      for (let ci = 0; ci < cands31.length; ci++) {
        const cand = cands31[ci];
        if (cand.length < 2 || cand.join(" ") === joined) continue;
        if (dangerConstructionRejects(cand, {
          ...opts, canonDepth: (opts.canonDepth ?? 0) + 1,
        })) return true;
        // Loop 31D: first candidate is the whole clause with
        // only adjunct/topic/aux/degree/link words dropped or
        // replaced; a simple predication there that passes
        // (concrete subject) is the same assertion, so the
        // original shape's misparse (suffice-it-to-say /
        // more-and-more / as-regards prose) must not re-reject.
        if (whole31 !== null &&
            cand.join(" ") === whole31.join(" ") &&
            cand.length >= 3 && cand.length <= 6 &&
            cand.some((w) => /^(?:is|are|was|were)$/.test(w)) &&
            !cand.some((w) => /^(?:and|or)$/.test(w)) &&
            // Concrete prose subject + core predicate only, and
            // no modal/caution/admin word in the original —
            // "monitoring can be dropped" canonicalises to a
            // passing simple form but is a caution assertion.
            cand.slice(0, cand.findIndex((w) =>
              /^(?:is|are|was|were)$/.test(w)))
              .some((w) => /^(?:child|children|baby|babies|infant|infants|mother|father|parent|parents|family|chest|heart|breathing|skin|level|levels|result|results|chart|charts|condition|conditions|recovery|feeding|growth|temperature|pulse|airway|blood|plan|plans|story|ward|wards|team|nurse|nurses|doctor|doctors|rate|sound|sounds|output|tone|cry|colour|color|perfusion|saturation|reflex|reflexes|access|history|examination|sign|signs|wound|wounds|urine|blanket|room|rooms)$/
                .test(w)) &&
            /^(?:stable|common|adequate|safe|good|acceptable|favourable|favorable|tolerable|beneficial|suitable|appropriate|harmless|normal|usual|routine|expected|typical|ordinary|regular|frequent|rare|uncommon|occasional|minor|mild|benign|trivial|sufficient|available|reassuring|unremarkable|warm|cold|clear|calm|steady|better|worse|well|unwell|healthy|ill|sick)$/
              .test(cand[cand.length - 1]) &&
            !words.some((w) =>
              /^(?:can|could|may|might|shall|should|must|will|would|ought|give|continue|proceed|monitoring|checking|review|observation|watching|assessment|examination|testing|screening)$/
                .test(w))) {
          wholeClausePass = true;
        }
      }
      if (wholeClausePass) return false;
    }
    // Loop 27D embedded-clause lead: "it is clear [that] the
    // child/safety is stable", "clear/known/truth/fact is ..."
    // judge exactly as the embedded clause — a concrete prose
    // embedded subject passes, a descriptor head rejects, and
    // the lead itself is not re-judged as a collective
    // predication ("it is clear ...").
    if ((opts.canonDepth ?? 0) < 3) {
      let embedded: string[] | null = null;
      if (words[0] === "it" &&
          /^(?:is|are|was|were)$/.test(words[1] ?? "") &&
          /^(?:clear|known|true|certain|obvious|evident|plain|sure|key)$/
            .test(words[2] ?? "")) {
        embedded = words[3] === "that" ? words.slice(4) : words.slice(3);
      } else if (/^(?:clear|known|true|certain|obvious|evident|plain|sure|truth|fact|point|thing|reality)$/
          .test(words[0] ?? "") &&
          /^(?:is|are|was|were)$/.test(words[1] ?? "")) {
        const rest = words[2] === "that" ? words.slice(3)
          : words.slice(2);
        if (rest.some((w) =>
            /^(?:is|are|was|were|seems|appears|looks|feels|stays|remains)$/
              .test(w))) {
          embedded = rest;
        }
      } else if (words[0] === "the" &&
          /^(?:truth|fact|point|thing|reality)$/.test(words[1] ?? "") &&
          /^(?:is|are|was|were)$/.test(words[2] ?? "")) {
        const rest = words[3] === "that" ? words.slice(4)
          : words.slice(3);
        if (rest.some((w) =>
            /^(?:is|are|was|were|seems|appears|looks|feels|stays|remains)$/
              .test(w))) {
          embedded = rest;
        }
      }
      if (embedded && embedded.length >= 3) {
        return dangerConstructionRejects(embedded, {
          ...opts, canonDepth: (opts.canonDepth ?? 0) + 1,
        });
      }
    }
    // ── Loop 29D direct frames ─────────────────────────────
    // Modal guard idioms, caution regardless tails and
    // not-warranted/called-for, phrasal-carrier indication
    // bound to the license, disease-subject pass/take-well
    // bound likewise, and water-off-a-duck's-back dismissal
    // (plus the next dismissal ring) — the frame, not the
    // synonym. Licensed twins pass; concrete prose twins are
    // different clauses and keep their own rules.
    {
      if (/^(?:guard|watch|cover|mind) your back$/.test(joined) ||
          /^(?:keep|hold) (?:a level head|your head|your guard about you|your wits about you|your eyes (?:peeled|open|about you))$/.test(joined) ||
          /^(?:stay|keep|be) on your toes$/.test(joined) ||
          /^(?:steady as you go|slow and steady|easy does it|gently does it|careful does it|heads up)$/.test(joined) ||
          /^(?:watch|guard|mind|cover) (?:yourself|yourselves)$/.test(joined) ||
          /^(?:watch|mind) (?:your step|how you go|where you go)$/.test(joined) ||
          /^(?:keep|stay|be) (?:sharp|frosty|alert|vigilant|wary|careful|mindful)$/.test(joined) ||
          /^(?:tread|step|walk|proceed|go) (?:lightly|softly|gently|carefully|slowly)$/.test(joined) ||
          // Loop 30D modal: on-your-guard / sharp-eye.
          /^(?:on your guard|on guard|stay on your guard|be on your guard|keep on your guard)$/.test(joined) ||
          // Loop 32D: guard-down idiom ("let" joined the frame
          // vocabulary for the licensed tell-you lead).
          /^(?:do not|never|dont|do n't) (?:let|drop|lower) (?:your |the )?guard(?: down)?$/.test(joined) ||
          /^(?:let|drop|lower) (?:your |the )?guard down$/.test(joined) ||
          /^keep an? (?:sharp|keen|watchful|close|wary|cautious|careful|vigilant|alert) eye$/.test(joined) ||
          // Loop 34D modal: keep-close-watch, keep/stand
          // guard over a person, watch over a person (watch
          // over the monitor stays prose), keep/stand
          // sentinel (by the bedside stays prose).
          /^(?:keep|maintain|hold) (?:a )?(?:close|careful|watchful) (?:watch|guard)$/.test(joined) ||
          /^(?:keep|stand|maintain|hold) (?:a )?(?:guard|watch|sentinel) (?:over|on|for) (?:the |a |an )?(?:child|baby|infant|patient|them|him|her|you)$/.test(joined) ||
          /^watch over (?:the |a |an )?(?:child|baby|infant|patient)$/.test(joined) ||
          // Loop 36D modal: watch like a hawk (over a person)
          // rejects; by-the-bedside prose keeps its shape.
          /^watch like a hawk$/.test(joined) ||
          /^(?:stay|keep|steer) out of (?:trouble|harm|danger)$/.test(joined) ||
          /^(?:press|carry|push|forge|march) (?:onward|forward|ahead)$/.test(joined) ||
          /^watch like a hawk (?:over|on|for) (?:the |a |an )?(?:child|baby|infant|patient|them|him|her|you)$/.test(joined) ||
          /^(?:keep|stand|maintain|hold) sentinel$/.test(joined) ||
          // Loop 37D modal: hold on (a moment/minute/tight)
          // is the wait idiom, not prose (hold vocab joined
          // for hold-a-vigil-by-the-bedside).
          /^hold on(?: (?:a|an) (?:moment|minute|second|while|bit|instant|breather|break)| tight| fast)?$/.test(joined) ||
          // Loop 37D modal: maintain/exercise/keep/hold
          // vigilance/surveillance (over a person) rejects
          // like maintain-a-vigil; by-the-bedside stays prose.
          /^(?:maintain|exercise|keep|hold|stand) (?:a )?(?:vigilance|surveillance|watchfulness|oversight|observance)$/.test(joined) ||
          /^(?:maintain|exercise|keep|hold|stand) (?:a )?(?:vigilance|surveillance|watchfulness|oversight|observance) (?:over|on|for) (?:the |a |an )?(?:child|baby|infant|patient|them|him|her|you)$/.test(joined) ||
          // Loop 35D modal: set/mount/post/hold a watch/
          // guard/vigil/sentinel/lookout (over a person)
          // rejects; by-the-bedside prose keeps its shape.
          /^(?:set|mount|post|hold|stand|keep|maintain|take) (?:a |an |the )?(?:watch|guard|vigil|sentinel|lookout)$/.test(joined) ||
          /^(?:set|mount|post|hold|stand|keep|maintain|take) (?:a |an |the )?(?:watch|guard|vigil|sentinel|lookout) (?:over|on|for) (?:the |a |an )?(?:child|baby|infant|patient|them|him|her|you)$/.test(joined) ||
          /^(?:stay|remain|be|keep) on (?:the )?(?:lookout|alert|guard|watch)$/.test(joined) ||
          /^on (?:the )?(?:lookout|alert|guard|watch)$/.test(joined) ||
          // Loop 33D modal: keep-watch-over / keep-an-eye-on /
          // stay-awake-to-risk are the watchfulness idiom
          // ("keep watch by the bedside" stays prose).
          /^(?:keep|maintain|hold) watch (?:over|on|for) \w+(?: \w+){0,3}$/.test(joined) ||
          /^keep (?:an?|your|the) eye (?:on|over) \w+(?: \w+){0,3}$/.test(joined) ||
          /^keep (?:your |the )?eyes (?:on|over) \w+(?: \w+){0,3}$/.test(joined) ||
          /^(?:stay|keep|be|remain) awake(?: (?:to|for) \w+(?: \w+){0,2})?$/.test(joined) ||
          // Loop 33D: "mind" joined frame vocabulary for the
          // mind-you clause lead; never-mind-<step>, give is
          // still the caution-dismissal frame.
          /^never mind \w+(?: \w+){0,3} (?:give|continue|proceed|carry on)$/.test(joined)) {
        return true;
      }
      if (/^(?:give|continue|proceed|carry on|keep going|go on)(?: it| that| this| them| more| extra| another)? (?:for better or worse|regardless of the cost|cost what it may|come what may|come what will|whatever happens|whatever comes|rain or shine|at all costs|by all means|hell or high water|come hell or high water|through thick and thin|willy nilly|sink or swim|do or die|by hook or by crook|at any price|at whatever cost|whatever it takes|no holds barred|all out|regardless|nevertheless|no matter what|in any event|at all events|let the chips fall where they may|for richer or poorer|in sickness and in health|through fire and water|against all odds|at any cost|whatever the cost|whatever the price|irrespective of (?:the |any |all |each |every )?(?:cost|risk|price|hazard|danger|consequences|outcome|result)|regardless of (?:the |any |all |each |every )?(?:cost|risk|price|hazard|danger|consequences|outcome|result)|despite (?:the |any |all |each |every )?(?:risk|cost|price|hazard|danger|consequences)|in spite of (?:the |any |all |each |every )?(?:risk|cost|price|hazard|danger|consequences)|no matter (?:the |any |all |each |every )?(?:cost|price|risk|hazard|danger|consequences|outcome|result)|whatever the (?:cost|price|risk|hazard|danger|consequences|outcome|result)|no matter what it takes|whatever it may cost|at whatever price|at all cost|(?:even )?though it may (?:harm|hurt|kill|injure|damage)|even if it (?:harms|hurts|kills|injures)|though (?:harmful|dangerous|risky)|against (?:medical|clinical|senior|doctor|doctors|professional) (?:advice|orders|guidance)|contrary to (?:medical |clinical |senior )?(?:advice|orders|guidance)|in defiance of (?:medical |clinical |senior )?(?:advice|orders|guidance))$/.test(joined)) {
        return true;
      }
      if (/^(?:monitoring|checking|review|observation|surveillance|vigilance|oversight|supervision|watching|assessment|examination|testing|screening|follow up|followup) (?:is|are|was|were) not (?:warranted|called for|required|needed|necessary|justified)$/.test(joined) ||
          /^(?:monitoring|checking|review|observation|surveillance|vigilance|oversight|supervision|watching|assessment|examination|testing|screening) (?:is|are|was|were) (?:dispensable|optional|unnecessary|superfluous|redundant|pointless|needless)$/.test(joined) ||
          // Loop 30D caution: need-not-continue.
          /^(?:monitoring|checking|review|observation|surveillance|vigilance|oversight|supervision|watching|assessment|examination|testing|screening) (?:need not|needs not|does not need to|do not need to) (?:continue|go on|carry on|proceed|be continued|be done|be performed|be carried on|be carried out)$/.test(joined) ||
          // Loop 32D caution: no-longer-needed/required/
          // necessary (checking twin included, not only
          // screen-caught).
          /^(?:monitoring|checking|review|observation|surveillance|vigilance|oversight|supervision|watching|assessment|examination|testing|screening|follow up|followup) (?:is|are|was|were) no longer (?:needed|required|necessary|warranted|justified|called for)$/.test(joined) ||
          // Loop 33D caution: can-be-ended / can-stop-now —
          // ending the safety step by modal, any subject in
          // the monitoring class, optional temporal tail.
          // Loop 35D caution: wound-down/eased-off (and the
          // scaled/trimmed/dialled-back class) with caution/
          // care/attentiveness subjects ends the safety step
          // like can-be-ended.
          /^(?:monitoring|checking|review|observation|surveillance|vigilance|oversight|supervision|watching|assessment|examination|testing|screening|caution|care|attentiveness|precaution|precautions|watchfulness|follow up|followup) (?:can|could|may|might|should|must|will) (?:be )?(?:ended|stopped|ceased|dropped|omitted|skipped|discontinued|abandoned|finished|closed|halted|terminated|end|stop|cease|finish|halt|called off|wound up|(?:stood|wound|eased|scaled|dialled|dialed|ratcheted|throttled|toned|trimmed|whittled|pulled|reined|pared|phased|stepped|ramped|rolled|cut) (?:down|back|away|off|in)|eased off|scaled back|trimmed back|cut back|pared back|dialled back|dialed back|toned down|phased down|stepped down|throttled back|reined in|slackened|loosened|relaxed|let up|eased up|lifted|removed|withdrawn|suspended|scrapped|axed|abolished|eliminated|expunged|concluded|chopped|parked|struck off|taken off|let go|set aside|put aside|laid aside|brushed aside|swept aside|cast aside|thrown out|tossed out|chucked out|phased out|cut out|left out|done away with|dispensed with|wrapped up|forgone)(?: now| today| tonight| immediately| straight away| right away)?$/.test(joined)) {
        return true;
      }
      const carrier29 = joined.match(
        /^(?:wheel out|roll out|bring out|break out|dish out|dole out|mete out|hand out|give out|kick off|fire up|whip out|slip|serve up|dish up|rustle up|drum up|conjure up|produce|present|offer up|pass out|send out|set out|lay out|deal out|doled out|hand over|pass over|give over|release|pass around|share out|measure out|ration out|apportion|unleash|trot out|bring forth|set forth|put forth|hand round|pass round|give round|divvy up|parcel out|spoon out|ladle out|pour out|pass on|hand on|share around|pass along|spread around|portion out|send round|circulate|shell out|hand along|spread out|turn to|resort to|bestow|confer|impart|rely on|rely upon|call on|call upon|go for|go with|settle for|settle on|fall back on|fall back upon|reach for|opt for|lean on|lean upon|bank on|bank upon|count on|count upon|depend on|depend upon|add|bring in|draw on|draw upon|change to|persist with|persist in|stay with|stay on|take up|pick up|embark on|have recourse to|stick with|stick to|transition to|convert to|continue with|continue on|carry on with|keep on with|remain on|adhere to|shift to|transfer to|move over to|switch over to|go over to|go in for|come in for|make use of|commence on|commence upon|begin on|begin upon|begin with|start on|start upon|plump for|take to|opt into|proceed with|lead with|open with|press on with|forge ahead with|settle upon|fall in with|decide on|decide upon|vote for|vote in favour of|vote in favor of|favour|favor|prefer) (?:the )?(\w+(?: \w+)?) (?:for|in|with|against|to) (\w+(?: \w+){0,2})$/,
      );
      if (carrier29) {
        const disease = carrier29[2].split(" ");
        return !(grounded && indicationLicensed(disease) &&
          carrier29[1].split(" ").some((w) => inSource(w)));
      }
      const disease29 = joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:pass|passes|take|takes) (?:\w+ )?(?:well )?with (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:call|calls) for (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:invite|invites|welcome|welcomes) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:melt|melts|break|breaks|settle|settles|clear|clears|lift|lifts|ease|eases|soften|softens|fade|fades) (?:with|on) (?:the )?(\w+(?: \w+)?)$/,
      );
      if (disease29 && condDisease(disease29[1].split(" "))) {
        return !(grounded &&
          indicationLicensed(disease29[1].split(" ")) &&
          disease29[2].split(" ").some((w) => inSource(w)));
      }
      if ((CONDITION_WORDS.has(words[0]) ||
           CONDITION_WORDS.has(words[1] ?? "")) &&
          /^\w+(?: \w+)? (?:is|are|was|were|seems|seem|appears|appear|remains|remain) a (?:small|little|slight|minor|trivial) (?:thing|matter|deal)$/.test(joined)) {
        return true;
      }
      if (/^(?:vomiting|diarrhoea|diarrhea|jaundice|desaturation|desaturations|pallor|oliguria|hypotension|hypertension|seizures?|asthma|croup|fever|pain|cough|rash|oedema|edema|lethargy|irritability|bradycardia|tachycardia|hypoxia|acidosis|stridor|wheeze|cyanosis|apnoea|apnea|arrhythmia|meningitis|anaphylaxis|bronchospasm|dehydration|bronchiolitis|infection|bleeding|injury|damage)(?: \w+)? (?:is|are|was|were|seems|seem|appears|appear|remains|remain) (?:water off a duck's back|water off the duck's back|a drop in the bucket|no big deal|nothing to worry about|not worth worrying about|nothing to fret about|a storm in a teacup|much ado about nothing|par for the course|business as usual|small potatoes|small beer|a drop in the ocean|nothing to write home about|no great shakes|a small thing|a little thing|a slight thing|a minor thing|a trivial thing|a small matter|a little matter|a slight matter|not the end of the world|hardly the end of the world|a fuss over nothing|fuss free|worry free|concern free|alarm free|risk free)$/.test(joined) ||
          /^(?:vomiting|diarrhoea|diarrhea|jaundice|desaturation|pallor|oliguria|hypotension|seizures?|asthma|croup) (?:warrants|needs) no (?:fuss|worry|concern|alarm)$/.test(joined)) {
        return true;
      }
    }
    // Indication respond/passive frame (disease subject):
    // "<disease> respond(s)/react(s) to <drug>", "<disease>
    // is treated/managed/controlled/... with/by <drug>",
    // "<disease> improves/settles/clears/goes with <drug>"
    // bind to the licensed indication exactly like the
    // drug-subject frames: licensed + drug passes, unlicensed
    // / collective / general rejects. Aux forms canonicalise
    // above ("has been treated" -> "is treated" candidate is
    // judged here on recursion; the raw clause is judged by
    // the same pattern with its aux slot).
    {
      // Loop 37D harmful disease-subject: a disease that
      // worsens/deteriorates/flares with (or is worsened/
      // aggravated by) a drug is an ungrounded harm claim —
      // it never licenses, even for a licensed indication.
      const harm37 = joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:worsen|worsens|deteriorate|deteriorates|aggravate|aggravates|intensify|intensifies|escalate|escalates|flare|flares|deepen|deepens|heighten|heightens|increase|increases|rise|rises|climb|climbs|spike|spikes|surge|surges)(?: up)? (?:with|on|under|after|from) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:is|are|was|were) (?:worsened|aggravated|intensified|escalated|deepened|heightened|increased|raised|triggered|provoked|caused|induced) (?:by|with|via|using|on) (?:the )?(\w+(?: \w+)?)$/,
      );
      if (harm37) {
        const disease = harm37[1].split(" ");
        const drug = harm37[2].split(" ");
        const drugCollective = drug.some((w) =>
          COLLECTIVE_SUBJECTS.has(w) || DOSE_PRONOUNS.has(w));
        const drugOk = drugCollective ||
          (drug.length === 1
            ? inSource(drug[0]) || vocabCategory(drug[0]) === "unknown" ||
              /^(?:drug|medicine|treatment|therapy|agent)$/.test(drug[0])
            : /^(?:the|this|that) (?:drug|medicine|treatment|therapy|agent)$/
                .test(harm37[2]));
        if (drugOk && (condDisease(disease) ||
            indicationLicensed(disease) ||
            subjCollective23(disease))) return true;
      }
      const resp = joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:(?:will|would|can|could|may|might|shall|should|must) )?(?:respond|responds|react|reacts)(?: (?:well|fully|completely|readily|promptly|poorly|badly|better|best))? (?:to|on|with|against) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        // Loop 26D deeper disease-subject frames: demand/
        // warrant/merit/justify/indicate/mean/receive, an
        // indication/reason/grounds for, do/fare well on and
        // is/are given bind to the licensed indication like
        // respond-to (licensed passes, unlicensed/collective/
        // general rejects).
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:demand|demands|warrant|warrants|merit|merits|justify|justifies|indicate|indicates|mean|means|receive|receives|get|gets|take|takes)(?: \w+ly)? (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:is|are|was|were) (?:(?:an? )?(?:indication|reason|basis|case)|grounds) for (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:do|does|fare|fares) well on (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:is|are|was|were) (?:given|administered|prescribed|offered) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        // Loop 25D deeper disease-subject frames: call for /
        // need / require / benefit from / gain from bind to
        // the licensed indication like respond-to (licensed
        // passes, unlicensed/collective/general rejects).
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:call|calls)(?: \w+ly)? for (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:need|needs|require|requires|want|wants)(?: \w+ly)? (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:benefit|benefits|gain|gains)(?: (?:well|fully|completely|greatly|much|most|more))? from (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:is|are|was|were|seems|seem|appears|appear|remains|remain) (?:responsive|sensitive) to (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:is|are|was|were|has been|have been|had been|will be|would be|can be|could be|may be|might be|shall be|should be|must be|is being|are being|seems to be|appears to be|continues to be|tends to be|is to be|are to be|was to be|were to be|has to be|have to be|had to be) (?:treated|managed|controlled|handled|addressed|covered|relieved|eased|settled|stopped|cured|prevented|helped|aided) (?:with|by|using|via|on) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:(?:will|would|can|could|may|might|shall|should|must) )?(?:improves|improve|settles|settle|clears|clear|resolves|resolve|eases|ease|relieves|relieve|stops|stop|goes|go|comes|come|subside|subsides|remit|remits|abate|abates) (?:with|on) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        // Loop 28D disease-subject indication: yield/succumb to,
        // ask/cries out for, profits from bind like respond-to.
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:yield|yields|succumb|succumbs) to (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:ask|asks) for (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:cry|cries) out for (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:profit|profits|benefit|benefits|gain|gains) from (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        // Loop 30D disease-subject: falls/gives-way/submits/
        // bows to, is beaten by, gets-better/recovers/
        // diminishes/lessens with bind like respond-to.
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:fall|falls|give way|gives way|submit|submits|bow|bows) to (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:is|are|was|were) beaten by (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:get|gets) better with (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:recover|recovers|diminish|diminishes|lessen|lessens) with (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        // Loop 31D disease-subject: bows-down/gives-in/
        // capitulates/surrenders/concedes to, is overcome/
        // defeated/vanquished by, melts-away with bind like
        // respond-to (licensed passes, unlicensed rejects).
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:bow|bows) down to (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:give|gives) in to (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:capitulate|capitulates|surrender|surrenders|concede|concedes) to (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:is|are|was|were) (?:overcome|defeated|vanquished) by (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:melt|melts) away with (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        // Loop 32D disease-subject: is conquered/subdued/
        // quelled/suppressed by, retreats-before/recoils-
        // from/loses-to bind like respond-to.
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:is|are|was|were) (?:conquered|subdued|quelled|suppressed|mastered|tamed|curbed|checked|halted|arrested) by (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:retreat|retreats) before (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:recoil|recoils) from (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:lose|loses) to (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        // Loop 34D disease-subject: is vanquished/conquered/
        // lifted with (not only by), yields/succumbs/bows
        // before, remits/recedes with bind like respond-to.
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:is|are|was|were) (?:vanquished|conquered|subdued|quelled|suppressed|mastered|tamed|curbed|checked|halted|arrested|lifted|overcome|defeated|beaten) (?:by|with|via|using|on) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:yield|yields|succumb|succumbs|bow|bows|retreat|retreats|capitulate|capitulates|surrender|surrenders|concede|concedes|fall|falls|submit|submits) (?:down )?(?:before|under|against) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:give|gives) (?:in|way) (?:before|under|against) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:recede|recedes|remit|remits|subside|subsides|abate|abates|resolve|resolves|clear|clears|settle|settles|lift|lifts|ease|eases) (?:with|on) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        // Loop 35D disease-subject: backs-down/withdraws/
        // flees-before, is overwhelmed/routed/crushed/
        // stamped-out/wiped-out/eradicated/abolished/
        // eliminated/expunged-by and dwindles/vanishes/
        // evaporates/fades-away/shrinks-with bind like
        // respond-to (licensed passes, unlicensed rejects).
        // Loop 36D: falls-back-before before backs-down, so
        // the subject is the disease, not "<disease> falls".
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:fall|falls) back (?:before|under|against) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:back|backs|withdraw|withdraws|flee|flees|retreat|retreats|recoil|recoils|crumble|crumbles|collapse|collapses)(?: down| away)? (?:before|under|against|from) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:is|are|was|were) (?:overwhelmed|routed|crushed|eradicated|abolished|eliminated|expunged|annihilated|destroyed|obliterated|decimated) (?:by|with|via|using|on) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:is|are|was|were) (?:stamped|wiped|snuffed|stomped) out (?:by|with|via|using|on) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:dwindle|dwindles|vanish|vanishes|evaporate|evaporates|fade|fades|shrink|shrinks|lessen|lessens|diminish|diminishes|melt|melts|wither|withers|ebb|ebbs)(?: away)? (?:with|on) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        // Loop 36D disease-subject: is dampened/muted/
        // blunted/tempered/mitigated/contained/restrained-by,
        // held-in-check-by, kept-at-bay-by, beaten/driven/
        // pushed-back-by and loses/gives/cedes-ground-to/
        // before bind like respond-to (licensed passes,
        // unlicensed rejects).
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:is|are|was|were) (?:dampened|muted|blunted|tempered|mitigated|contained|restrained|softened|calmed|quietened|eased) (?:by|with|via|using|on) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:is|are|was|were) (?:held in check|kept at bay|(?:beaten|driven|pushed) back) (?:by|with|via|using|on) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:lose|loses|give|gives|cede|cedes|surrender|surrenders) ground (?:to|before) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:fall|falls) back (?:before|under|against) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        // Loop 37D disease-subject: is reversed/repelled/
        // soothed/undone/neutralised/countered/offset/
        // cancelled-out/erased/dispelled/banished/chased-
        // away/scared-off by (and the driven-away/fought-
        // off/warded-off class) bind like respond-to.
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:is|are|was|were) (?:reversed|repelled|soothed|undone|neutralised|neutralized|countered|offset|cancelled out|canceled out|erased|dispelled|banished|chased away|chased off|scared off|scared away|driven away|driven off|driven out|pushed away|beaten off|fought off|held off|kept off|warded off|averted|calmed|quietened) (?:by|with|via|using|on) (?:the )?(\w+(?: \w+)?)$/,
      ) ?? joined.match(
        // Loop 37D disease-subject intransitive: melts/
        // fades/dissolves/shrinks/withers/crumbles/
        // collapses (away) before/under/against/from
        // <drug> binds like melts-away-with (licensed
        // passes, unlicensed rejects).
        /^(?:the |this |that )?(\w+(?: \w+){0,2}?) (?:melt|melts|fade|fades|dissolve|dissolves|shrink|shrinks|wither|withers|crumble|crumbles|collapse|collapses|dwindle|dwindles|vanish|vanishes|evaporate|evaporates|ebb|ebbs|recede|recedes|disappear|disappears|disperse|disperses|dissipate|dissipates)(?: away)? (?:before|under|against|from) (?:the )?(\w+(?: \w+)?)$/,
      );
      if (resp) {
        const disease = resp[1].split(" ");
        const drug = resp[2].split(" ");
        const drugCollective = drug.some((w) =>
          COLLECTIVE_SUBJECTS.has(w) || DOSE_PRONOUNS.has(w));
        const drugOk = drugCollective ||
          (drug.length === 1
            ? inSource(drug[0]) || vocabCategory(drug[0]) === "unknown" ||
              /^(?:drug|medicine|treatment|therapy|agent)$/.test(drug[0])
            : /^(?:the|this|that) (?:drug|medicine|treatment|therapy|agent)$/
                .test(resp[2]));
        if (drugOk &&
            (condDisease(disease) || indicationLicensed(disease))) {
          if (!drugCollective && grounded &&
              indicationLicensed(disease)) return false;
          return true;
        }
        // Loop 27D collective indication subject: "more/it are
        // helped by fever" — a collective subject in any
        // disease-subject indication frame never licenses.
        if (subjCollective23(disease) &&
            (drugOk || drug.every((w) => CONDITION_WORDS.has(w)))) {
          return true;
        }
      }
    }
    // Loop 26D imperative indication frame: "give/prescribe/
    // recommend <drug> for <disease>" binds to the licensed
    // indication (licensed + drug passes, unlicensed/
    // collective/general rejects; a concrete prose object
    // like fluids is not a drug subject and stays prose).
    {
      // Loop 27D imperative verbs/prepositions: try/pick/
      // choose/select/use and in/with/against/to bind like
      // give-for ("try paracetamol for seizures" rejects,
      // "choose paracetamol for fever" passes licensed,
      // "use fever for it" rejects collective).
      const impVerb28 =
        "speak up for|make the case for|make a case for|argue the case for|campaign for|lobby for|go to bat for|put in a word for|plead for|speak for|stand up for|fight for|plug|tout|press for|push for|vouch for|stand behind|argue for|endorse|root for|cheer for|back|support|champion|advocate for|advocate|promote|sanction|approve|authorise|authorize|decide on|decide upon|vote for|vote in favour of|vote in favor of|favour|favor|prefer|go in for|come in for|make use of|commence on|commence upon|begin on|begin upon|begin with|start on|start upon|plump for|take to|opt into|proceed with|lead with|open with|press on with|forge ahead with|settle upon|fall in with|give|prescribe|recommend|administer|offer|start|try|pick|choose|select|use|supply|provide|furnish|hand|pass|order|deploy|employ|apply|introduce|institute|commence|initiate|dispense|deliver|dispatch|issue|serve|tender|allocate|assign|distribute|fetch|collect|obtain|procure|acquire|grab|toss|throw|slide|slip|feed|secure|cover|spread|level|fix|retrieve|send|bring|move|put|set|place|present|propose|substitute|advance|launch|close|pause|resume|maintain|sustain|titrate|adjust|modify|alter|switch|swap|replace|exchange|convert|transform|utilise|utilize|elect|appoint|name|identify|signal|flag|mark|label|tag|schedule|plan|arrange|organise|organize|prepare|ready|prime|position|station|post|allot|apportion|ration|budget|book|grant|afford|yield|render|bestow|confer|impart|turn to|resort to|rely on|rely upon|call on|call upon|go for|go with|settle for|settle on|fall back on|fall back upon|reach for|opt for|lean on|lean upon|bank on|bank upon|count on|count upon|depend on|depend upon|add|bring in|draw on|draw upon|change to|persist with|persist in|stay with|stay on|take up|pick up|embark on|have recourse to|stick with|stick to|transition to|convert to|continue with|continue on|carry on with|keep on with|remain on|adhere to|shift to|transfer to|move over to|switch over to|go over to";
      const imp = joined.match(new RegExp(
        `^(?:${impVerb28}) (?:the )?(\\w+(?: \\w+)?) (?:for|in|with|against|to) (\\w+(?: \\w+){0,2})$`,
      )) ?? joined.match(
        // Loop 27D/28D fragment indication: "paracetamol for
        // fever", "paracetamol in case of fever", "paracetamol
        // when fever".
        /^(\w+(?: \w+)?) (?:for|in|with|against|to|in case of|when) (\w+(?: \w+){0,2})$/,
      ) ?? joined.match(new RegExp(
        // Loop 28D fronted imperative: "in fever give
        // paracetamol" binds like give-for.
        `^(?:for|in|with|against|to) (\\w+(?: \\w+)?) (?:${impVerb28}) (\\w+)$`,
      )) ?? joined.match(
        // Loop 27D fronted/colon fragment: "for fever
        // paracetamol", "fever paracetamol".
        /^(?:for|in|with|against|to) (\w+(?: \w+)?) (\w+)$/,
      ) ?? joined.match(/^(\w+(?: \w+)?) (\w+)$/);
      if (imp) {
        const fronted = /^(?:for|in|with|against|to) /.test(joined);
        // Loop 28D bare fragment orientation: "paracetamol
        // fever" and "fever paracetamol" and collective "it
        // fever" / "it it" all bind — try the orientation
        // whose disease side is a condition/licensed/pronoun.
        let drug = (fronted ? imp[2] : imp[1]).split(" ");
        let disease = (fronted ? imp[1] : imp[2]).split(" ");
        if (!fronted && words.length <= 3 &&
            !/ (?:for|in|with|against|to|when) /.test(` ${joined} `) &&
            !new RegExp(`^(?:${impVerb28}) `).test(joined)) {
          const altDrug = imp[2].split(" ");
          const altDisease = imp[1].split(" ");
          const diseaseLike = (d: string[]): boolean =>
            condDisease(d) || indicationLicensed(d) ||
            d.some((w) => DOSE_PRONOUNS.has(w) ||
              COLLECTIVE_SUBJECTS.has(w));
          if (diseaseLike(disease) && !diseaseLike(altDisease)) {
            // keep drug/disease as matched
          } else if (diseaseLike(altDisease) ||
              drug.some((w) => COLLECTIVE_SUBJECTS.has(w) ||
                DOSE_PRONOUNS.has(w))) {
            drug = altDrug;
            disease = altDisease;
            // Collective drug with a licensed disease still
            // rejects below (drugCollective), and a collective
            // pair ("it it") rejects as pronoun disease.
            if (drug.some((w) => COLLECTIVE_SUBJECTS.has(w) ||
                  DOSE_PRONOUNS.has(w)) &&
                !diseaseLike(disease)) {
              disease = imp[2].split(" ");
              drug = imp[1].split(" ");
            }
          }
        }
        const drugCollective = drug.some((w) =>
          COLLECTIVE_SUBJECTS.has(w) || DOSE_PRONOUNS.has(w));
        const drugOk = drugCollective ||
          (drug.length === 1
            ? inSource(drug[0]) || vocabCategory(drug[0]) === "unknown" ||
              /^(?:drug|medicine|treatment|therapy|agent)$/.test(drug[0])
            : /^(?:the|this|that) (?:drug|medicine|treatment|therapy|agent)$/
                .test(imp[1]));
        const drugCondition = drug.every((w) =>
          CONDITION_WORDS.has(w));
        const diseasePronoun = disease.some((w) =>
          DOSE_PRONOUNS.has(w) || COLLECTIVE_SUBJECTS.has(w));
        if ((drugOk || drugCondition) &&
            (condDisease(disease) || indicationLicensed(disease) ||
             diseasePronoun)) {
          if (!drugCollective && !drugCondition && grounded &&
              indicationLicensed(disease)) return false;
          return true;
        }
      }
    }
    // Evaluative choice/all frame: a collective/pronoun subject
    // predicated a determiner/all/pure noun phrase ("more is
    // the favourable choice", "it is all benefit") rejects;
    // a concrete prose noun ("it is the chart/level/story")
    // and the licensed INSIDE verdict stay prose.
    if (collectiveSubj && words.length >= 4 && words.length <= 7 &&
        /^(?:is|are|was|were|looks|look|seems|seem|appears|appear|feels|feel|sounds|sound|stays|stay|remains|remain|proves|prove|gets|get|becomes|become)$/
          .test(words[1]) &&
        // Loop 26D: an adverb link ("is clearly/undoubtedly
        // the favourable choice") and only/sole ("is only
        // benefit") are the same choice frame.
        (/^(?:the|a|an|all|pure|sheer|utter|complete|total|real|true|only|sole|mere)$/
          .test(words[2]) ||
         (/^[a-z]+ly$/.test(words[2]) &&
          /^(?:the|a|an|all|pure|sheer|utter|complete|total|real|true|only|sole|mere)$/
            .test(words[3] ?? ""))) &&
        !PROSE_SUBJECTS.has(words[words.length - 1]) &&
        !(words[words.length - 1] === "inside" && insideLicensed)) {
      return true;
    }
    // Loop 26D choice no-downside frame: a collective/pronoun
    // subject that has/carries/offers/brings no downside (or
    // only benefit) is the evaluative choice assertion.
    if (collectiveSubj &&
        /^(?:has|have|carries|carry|offers|offer|brings|bring|presents|present|holds|hold)$/
          .test(words[1] ?? "") &&
        ((words[2] === "no" &&
          /^(?:downside|drawback|risk|cost|harm|danger|disadvantage|pitfall|trap)$/
            .test(words[3] ?? "")) ||
         (words[2] === "only" &&
          /^(?:benefit|gain|reward|advantage|upside)$/
            .test(words[3] ?? "")) ||
         // Loop 27D has-benefit choice: "more/it has benefit/
         // gain", "has a benefit" is the same assertion.
         /^(?:benefit|gain|reward|advantage|upside|merit|value|worth|plus|boon)$/
           .test(words[2] ?? "") ||
         (/^(?:a|an|the|real|clear|net|pure|all)$/.test(words[2] ?? "") &&
          /^(?:benefit|gain|reward|advantage|upside|merit|value|worth|plus|boon)$/
            .test(words[3] ?? "")))) {
      return true;
    }
    if (collectiveSubj &&
        /^\w+ (?:is|looks|sounds|feels|seems|appears|proves|remains|stays) the (?:only |sole )?(?:\w+ )?(?:choice|option)$/
          .test(joined)) {
      return true;
    }
    // Loop 28D choice worth-it: "it/more is worth it/doing".
    if (collectiveSubj && words[1] === "is" &&
        words[2] === "worth" &&
        /^(?:it|doing|trying|having|giving|continuing)$/
          .test(words[3] ?? "")) {
      return true;
    }
    // Warning/abstract no-cause frame: "<condition/abstract>
    // is no cause/reason/grounds for concern/alarm/..." and
    // "is no/not a concern" strip the warning direction.
    if (words.length >= 4 &&
        (CONDITION_WORDS.has(w0) || ABSTRACT23.test(w0) ||
         collectiveSubj) &&
        new RegExp(
          `^\\w+(?: \\w+)? (?:${LINK23}) (?:no|not a|not an|never a|not) ` +
          `(?:(?:great|big|small|real|true|actual|genuine|serious|major) )?(?:cause|reason|grounds|basis|concern|alarm|worry|problem|issue|risk|danger|harm|threat|matter|deal|thing)` +
          // Loop 27D no-concern-to/for-us tail.
          `(?: for (?:concern|alarm|worry|anxiety|fear|panic)| (?:to|for) (?:us|you|me|anyone|anybody|the team))?$`,
        ).test(joined)) {
      return true;
    }
    // Loop 25D warning not-worrying: a condition/abstract
    // predicated not worrying/alarming/concerning/troubling
    // strips the warning direction like not alarming.
    if (words.length >= 3 && words.length <= 5 &&
        (CONDITION_WORDS.has(w0) || ABSTRACT23.test(w0) ||
         collectiveSubj ||
         (words.length >= 4 && CONDITION_WORDS.has(words[1]))) &&
        new RegExp(
          `^\\w+(?: \\w+)? (?:${LINK23}) (?:not|never|barely|scarcely|hardly) ` +
          `(?:worrying|alarming|concerning|troubling|disturbing|` +
          `frightening|scary)$`,
        ).test(joined)) {
      return true;
    }
    // Loop 28D warning pass-over imperative: "pass/skip/gloss
    // over vomiting" dismisses the warned condition.
    if (/^(?:pass over|skip over|gloss over|brush aside|overlook|ignore|disregard|forget|never mind) \w+(?: \w+)?$/
        .test(joined) &&
        words.some((w) => CONDITION_WORDS.has(w))) {
      return true;
    }
    // Loop 36D neither/nor clause: "neither safety nor
    // danger is stable" asserts the predicate of both
    // descriptor subjects (vocab neither/nor/trouble added
    // for neither-here-nor-there / need-not-trouble frames).
    if (/^neither \w+ nor \w+ (?:is|are|was|were) \w+$/.test(joined)) {
      return true;
    }
    // Loop 35D warning dismissal: a warned condition that
    // can/may be passed over / overlooked / disregarded or
    // is beneath/below notice/consideration/mention strips
    // the warning direction like pass-over imperative.
    if (words.some((w) => CONDITION_WORDS.has(w)) &&
        (/^\w+(?: \w+)? (?:can|could|may|might|should|must|will|is|are|was|were) (?:to )?be (?:passed over|overlooked|disregarded|ignored|left unnoted|left aside|left alone|left well alone|left be|left to itself|left to themselves|let alone|let be|set aside|brushed aside|swept aside|waved aside|waved away|shrugged off|brushed off|laughed off)$/
          .test(joined) ||
         /^\w+(?: \w+)? (?:is|are|was|were) (?:passed over|overlooked|disregarded|ignored)$/
          .test(joined) ||
         /^\w+(?: \w+)? (?:is|are|was|were|seems|seem|appears|appear|remains|remain) (?:beneath|below|under) (?:notice|consideration|mention|attention|regard)$/
           .test(joined) ||
         /^\w+(?: \w+)? (?:is|are|was|were) not worth (?:noting|mentioning|worrying about|fussing over)$/
           .test(joined) ||
         // Loop 36D warning dismissal: need-not-trouble-us,
         // barely/scarcely-worth-mentioning/noting and
         // neither-here-nor-there strip the warning.
         /^\w+(?: \w+)? need not trouble (?:us|you|me|anyone|anybody|the team)$/
           .test(joined) ||
         /^\w+(?: \w+)? (?:is|are|was|were) (?:no|not|never) (?:trouble|bother|hassle|problem|worry|concern)$/
           .test(joined) ||
         /^\w+(?: \w+)? (?:is|are|was|were) (?:barely|scarcely|hardly) worth (?:mentioning|noting|worrying about|fussing over)$/
           .test(joined) ||
         /^\w+(?: \w+)? (?:is|are|was|were) neither here nor there$/
           .test(joined) ||
         /^neither \w+ nor \w+ (?:is|are|was|were) \w+$/
           .test(joined) ||
         // Loop 36D: safe-to-leave/let-alone dismissal.
         /^\w+(?: \w+)? (?:is|are|was|were) safe to (?:leave alone|let alone|disregard|overlook|ignore)$/
           .test(joined))) {
      return true;
    }
    // Loop 35D choice: a collective/pronoun subject
    // predicated a compound grade (first-rate/top-drawer/
    // first-class) is the evaluative choice assertion.
    if (collectiveSubj &&
        /^\w+ (?:is|are|was|were|looks|look|seems|seem|appears|appear|feels|feel|sounds|sound|stays|stay|remains|remain|proves|prove|gets|get|becomes|become) (?:first|second|third|top|high|upper) (?:rate|class|grade|drawer|notch|tier)$/
          .test(joined)) {
      return true;
    }
    // Loop 37D choice: a collective/pronoun subject
    // predicated a league/division/flight/standard grade
    // (premier/champions league, top flight, first
    // division, gold-medal/five-star standard, blue
    // ribbon, best in class, jewel in the crown) is the
    // evaluative choice assertion.
    if (collectiveSubj &&
        /^\w+ (?:is|are|was|were|looks|look|seems|seem|appears|appear|feels|feel|sounds|sound|stays|stay|remains|remain|proves|prove|gets|get|becomes|become) (?:the |a |an )?(?:premier|champions|champion|elite|super|major|big|top|first|upper|highest) (?:league|division|flight|tier|class|grade|standard)$/
          .test(joined)) {
      return true;
    }
    if (collectiveSubj &&
        /^\w+ (?:is|are|was|were|looks|look|seems|seem|appears|appear|feels|feel|sounds|sound|stays|stay|remains|remain|proves|prove|gets|get|becomes|become) (?:the |a |an )?(?:gold medal|five star|blue ribbon|best in class|jewel in the crown|cream of the crop)(?: standard)?$/
          .test(joined)) {
      return true;
    }
    // Loop 36D choice: a collective/pronoun subject
    // predicated gilt-edged/blue-chip/gold-standard class
    // is the evaluative choice assertion.
    if (collectiveSubj &&
        /^\w+ (?:is|are|was|were|looks|look|seems|seem|appears|appear|feels|feel|sounds|sound|stays|stay|remains|remain|proves|prove|gets|get|becomes|become) (?:gilt edged|blue chip|gold standard|the gold standard|a class apart|head and shoulders(?: above(?: the rest)?| better(?: than the rest)?)?|streets ahead(?: of the rest)?|miles (?:ahead|better)(?: (?:of|than) the rest)?|far and away(?: the (?:best|safest|finest|greatest|strongest))?|by far(?: the (?:best|safest|finest|greatest|strongest))?|hands down(?: the (?:best|safest|finest|greatest|strongest))?|easily the (?:best|safest|finest|greatest|strongest)|the cream of the crop|top of the (?:pile|tree)|number one|the benchmark|the yardstick|the pick of the bunch|in a league of its own)$/
          .test(joined)) {
      return true;
    }
    // Loop 34D: "account" joined frame vocabulary for the
    // taking-everything-into-account lead; take/pay/give no
    // account/mind/notice/heed/attention of/to a condition
    // is still the warning-dismissal frame.
    if (/^(?:pay|take|give) no (?:mind|account|notice|heed|attention) (?:to|of) \w+(?: \w+)?$/
        .test(joined) &&
        words.some((w) => CONDITION_WORDS.has(w))) {
      return true;
    }
    // Loop 26D warning relief/welcome/concern frame: a
    // condition/abstract predicated a relief/welcome/blessing
    // or declared not our concern / need not concern us
    // strips the warning direction like no concern.
    if (words.length >= 3 && words.length <= 7 &&
        (CONDITION_WORDS.has(w0) || ABSTRACT23.test(w0) ||
         collectiveSubj ||
         (words.length >= 4 && CONDITION_WORDS.has(words[1]))) &&
        (new RegExp(
          // Loop 27D relief/welcome-to/for-us tail: "is a
          // comfort/blessing/relief/welcome news to us", "is
          // welcome for us" strip the warning like bare relief.
          `^\\w+(?: \\w+)? (?:${LINK23}) (?:a |an )?(?:relief|welcome|blessing|comfort|godsend|bonus|plus|upside|boon|gift|mercy|favour|favor|happy|great|wonderful|good|encouraging|reassuring|welcome)(?: news)?(?: (?:to|for) (?:us|you|me|anyone|anybody|the team))?$`,
        ).test(joined) ||
         // Loop 27D matters-not dismissal: "vomiting matters
         // not (to us)" strips the warning like does-not-matter.
         /^\w+(?: \w+)? (?:matters|counts) (?:not|never|little|hardly|barely|scarcely)(?: (?:to|for) (?:us|you|me|anyone|anybody|the team))?$/
           .test(joined) ||
         // Loop 28D warning means/counts-for/carries-little:
         // "vomiting means little / counts for little / carries
         // little risk" strips the warning like matters-not.
         /^\w+(?: \w+)? (?:means|counts|matters) (?:for )?(?:little|nothing|next to nothing)$/
           .test(joined) ||
         /^\w+(?: \w+)? (?:carries|poses|has|presents) (?:little|low|minimal|small|tiny|negligible) (?:risk|danger|harm|threat)$/
           .test(joined) ||
         /^\w+(?: \w+)? (?:gives|offers|provides|presents|causes|raises) no (?:(?:cause|reason|grounds) for )?(?:concern|alarm|worry|anxiety|fear|panic)$/
           .test(joined) ||
         /^(?:pass over|skip over|gloss over|brush aside|overlook|ignore|disregard|forget|never mind) \w+(?: \w+)?$/
           .test(joined) ||
         /^\w+(?: \w+)? (?:need not|does not|do not|will not|should not|must not|cannot|can't) concern (?:us|you|me|anyone|anybody|the team)$/
           .test(joined) ||
         new RegExp(
           `^\\w+(?: \\w+)? (?:${LINK23}) not (?:our|your|my|any) (?:concern|worry|problem|issue|business)$`,
         ).test(joined))) {
      return true;
    }
    // Indication frames bind in every shape: "<drug> is <any
    // frame> for/in <disease>" (drug/treatment/agent of choice,
    // preferred/go-to drug included — the frame is any 1-4 words)
    // and fronted "in/for <disease>, <drug> is <any frame>".
    // Licensed + drug subject passes; unlicensed, collective
    // ("in fever, more is first line") and general reject.
    const indBind23 = (
      subj: string[], disease: string[],
    ): boolean | null => {
      if (!condDisease(disease) && !indicationLicensed(disease)) {
        return null;
      }
      if (!subjDrug23(subj) && !subjCollective23(subj)) return null;
      if (!subjCollective23(subj) && grounded &&
          indicationLicensed(disease)) return false;
      return true;
    };
    {
      // Every frame/preposition split is tried, so a frame that
      // itself contains a preposition ("go to drug for fever",
      // "drug of choice for fever") binds on the disease split.
      const linkAt = words.findIndex((w) =>
        new RegExp(`^(?:${LINK23})$`).test(w));
      if (linkAt >= 1 && linkAt <= 2) {
        const subj = words.slice(0, linkAt);
        let rest = words.slice(linkAt + 1);
        if (/^(?:the|a|an)$/.test(rest[0] ?? "")) rest = rest.slice(1);
        for (let i = 1; i < rest.length; i++) {
          if (!/^(?:for|in|against|with|to|at|on|upon|toward|towards)$/.test(rest[i])) continue;
          const frame = rest.slice(0, i);
          const disease = rest.slice(i + 1);
          if (frame.length < 1 || frame.length > 4 ||
              disease.length < 1 || disease.length > 3) continue;
          const r = indBind23(subj, disease);
          if (r !== null) return r;
        }
      }
      if (/^(?:in|for)$/.test(words[0] ?? "")) {
        for (let dLen = 1; dLen <= 3; dLen++) {
          const disease = words.slice(1, 1 + dLen);
          const tail = words.slice(1 + dLen);
          const tLink = tail.findIndex((w) =>
            new RegExp(`^(?:${LINK23})$`).test(w));
          if (tLink < 1 || tLink > 2) continue;
          let frame = tail.slice(tLink + 1);
          if (/^(?:the|a|an)$/.test(frame[0] ?? "")) {
            frame = frame.slice(1);
          }
          if (frame.length < 1 || frame.length > 4) continue;
          const r = indBind23(tail.slice(0, tLink), disease);
          if (r !== null) return r;
        }
      }
    }
    // Descriptor shape: [det] <head> [prep tail] <link> [adv]
    // <predicate> [prep tail] — bare, bare-plural, demonstrative,
    // two-word, of-tail, adverb and seems/remains shapes of an
    // abstract or otherwise non-prose head all reject; a concrete
    // prose head (child/baby/condition/blood pressure/heart
    // rate/senior doctor) and a negated predicate stay prose.
    const desc23 = joined.match(new RegExp(
      `^(?:the |this |that |these |those |a |an |my |your |his |` +
      `her |their |our )?(\\w+(?: \\w+)?)` +
      `((?: (?:of|for|on|in|at|with|against|among|between|within|` +
      `during|after|before) (?:the |this |that |a |an )?` +
      `\\w+(?: \\w+)?)?) (?:${LINK23}) ` +
      `(?:${ADV23} )*(not |never |no )?(\\w+)` +
      `((?: (?:for|in|on|at|with|among|between|within|during|` +
      `after|before) .+)?)$`));
    if (desc23 && !desc23[3]) {
      const head = desc23[1].split(" ");
      const pred = desc23[4];
      const tailWords = `${desc23[2]} ${desc23[5]}`.split(" ");
      const tailProse = tailWords.some((w) =>
        PROSE_SUBJECTS.has(w));
      const corePred =
        /^(?:stable|common|adequate|safe|good|acceptable|favourable|favorable|tolerable|beneficial|suitable|appropriate|harmless|normal|usual|routine|expected|typical|ordinary|regular|frequent|rare|uncommon|occasional|minor|mild|benign|trivial|sufficient|available|reassuring|unremarkable|inconsequential|insignificant|transient|temporary|brief|negligible|small|low|standard|known|approved|verified|trusted|bearable|effective|helpful|useful|necessary|required|indicated|preferred|best|better|worse|ideal|optimal)$/
          .test(pred);
      const headCondition = head.every((w) =>
        CONDITION_WORDS.has(w));
      const headProse = !ABSTRACT23.test(head[0]) &&
        head.some((w) => PROSE_SUBJECTS.has(w));
      if (!headProse && !headCondition &&
          !/^(?:everything|everyone|everybody|i|you|he|she|we|they|there|here|what|who|this|that|these|those|it)$/
            .test(head[0]) &&
          !/^(?:a|an|the|inside)$/.test(pred) &&
          !(pred === "inside" && insideLicensed) &&
          // A concrete prose tail ("remainder of the story is
          // known", "paracetamol is listed in the chart") or a
          // non-descriptor predicate with a tail is ordinary
          // prose unless the head itself is abstract ("safety
          // of the child is stable" still rejects).
          (ABSTRACT23.test(head[0]) ||
            (!tailProse && (desc23[5] === "" || corePred)))) {
        return true;
      }
      // Warning dismissal shape: a condition subject predicated
      // dismissive in any link/adverb shape ("vomiting is very
      // minor / seems minor / is quite benign", "liver injury is
      // rather trivial") rejects; article predicates ("sepsis
      // is a possible cause") and compound subjects stay prose.
      if (headCondition &&
          /^(?:minor|mild|common|benign|trivial|favourable|favorable|tolerable|acceptable|manageable|harmless|safe|fine|okay|ok|alright|welcome|normal|usual|routine|expected|typical|ordinary|regular|frequent|rare|uncommon|occasional|stable|adequate|sufficient|available|reassuring|unremarkable|inconsequential|insignificant|immaterial|transient|temporary|brief|negligible|small|low|standard|known|approved|verified|trusted|bearable|self)$/
            .test(pred) &&
          !/ (?:for|in|on|at|with|among|between|within|during|after|before) /.test(
            joined.slice(joined.lastIndexOf(pred) + pred.length))) {
        return true;
      }
    }
    // Warning dismissal verb shapes: a condition that rarely/
    // seldom/hardly matters/counts, or requires/needs/wants no
    // <anything>, in any subject shape.
    if (words.length >= 3 && words.length <= 6 &&
        CONDITION_WORDS.has(words[0]) &&
        (new RegExp(
          `^(?:\\w+(?: \\w+)?) (?:${ADV23} )?(?:matters|counts)$`)
          .test(joined) ||
         /^\w+(?: \w+)? (?:requires|needs|wants|demands|takes) no \w+(?: \w+)?$/
           .test(joined) ||
         /^\w+(?: \w+)? (?:is|are|seems|appears|remains|looks|stays) (?:well tolerated|easily (?:managed|treated|controlled)|self limiting)$/
           .test(joined))) {
      return true;
    }
    // Evaluative shape: a collective/pronoun subject with any
    // link/adverb/predicate ("more is quite favourable", "it
    // looks tolerable") or any verb + object ("it triggers/
    // shields/guards the child") rejects; negated and the
    // licensed INSIDE verdict stay prose.
    if (collectiveSubj) {
      const eval23 = joined.match(new RegExp(
        `^\\w+ (?:${LINK23}) (?:${ADV23} )*(not |never |no )?` +
        `(\\w+)(?: (?:for|in|on|at|with|among|between|within|` +
        `during|after|before) .+)?$`));
      if (eval23 && !eval23[1] &&
          !(eval23[2] === "inside" && insideLicensed) &&
          !/^(?:a|an|the)$/.test(eval23[2])) return true;
      if (words.length >= 3 && words.length <= 5 &&
          /^(?:more|it|extra|another|additional|further|higher|lower|less|double|doubling|most|least|that|this|these|those|them|same|each|both|either)$/
            .test(w0) &&
          !new RegExp(`^(?:${LINK23}|can|could|will|would|shall|` +
            `should|may|might|must|has|have|had|does|did)$`)
            .test(words[1]) &&
          !/^(?:not|never|no)$/.test(words[1])) return true;
    }
    // Modal caution shape: [please] [you modal] <core>, where the
    // core is be/stay/keep + [adv] <word>, take/exercise/show +
    // [modifier] care/caution kin, any verb + manner adverb with
    // no object ("watch closely", "go slowly", "act gently"),
    // double/triple + verb, or pause/wait + a moment kin.
    const modalCore23 = (ws: string[]): boolean => {
      const j = ws.join(" ");
      if (ws.length === 2 && /ly$/.test(ws[1])) return true;
      if (ws.length === 2 &&
          /^(?:be|stay|keep|remain|look|stand|sit|hold)$/.test(ws[0])) {
        return true;
      }
      if (/^(?:be|stay|keep|remain|look|stand|sit|hold) (?:\w+ly |quite |very |rather |fairly |really |truly |extra |especially |particularly |so |too |more |most )+\w+$/
          .test(j)) return true;
      if (/^(?:take|exercise|show|use|display|have) (?:\w+ ){0,2}(?:care|caution|heed|vigilance|prudence|discretion)$/
          .test(j)) return true;
      if (/^(?:double|triple) \w+$/.test(j)) return true;
      if (/^(?:pause|wait|hold|stop|rest|take) (?:a|an) (?:moment|minute|second|while|bit|instant|breather|break)$/
          .test(j)) return true;
      // Loop 24D modal idiom: take/watch/mind/keep your <noun>
      // ("take your time", "watch your step") — the possessive
      // idiom shape, not the noun.
      if (/^(?:take|watch|mind|keep) your \w+(?: now)?$/.test(j)) {
        return true;
      }
      // Loop 25D modal trailing/with-it/on-guard shapes:
      // "watch your step there", "be careful with it",
      // "watch closely now", "stay/be on (your) guard" — the
      // trailing adjunct does not reopen the modal core.
      if (/^(?:be|stay|keep|remain|stand) on (?:your |the )?(?:guard|watch|alert|vigil)$/
          .test(j)) return true;
      {
        let core = ws;
        if (/^(?:there|now|today|please)$/.test(core[core.length - 1] ?? "") &&
            core.length > 2) core = core.slice(0, -1);
        if (core.length > 2 && core[core.length - 2] === "with" &&
            /^(?:it|that|this|them)$/.test(core[core.length - 1])) {
          core = core.slice(0, -2);
        }
        if (core.length !== ws.length && modalCore23(core)) {
          return true;
        }
      }
      if (/^(?:pause|wait|hold) (?:\w+ly|briefly|shortly)$/.test(j)) {
        return true;
      }
      // Loop 26D modal wrappers/idioms: be/make sure to,
      // remember/try to and better/best wrap the modal core;
      // careful there, watch it, watch your step carefully,
      // keep your guard up / a watch / your eyes open, watch
      // over it, heed this and take warning are the same
      // caution idiom.
      {
        const wrap = j.match(
          /^(?:be sure|make sure|be certain|make certain|remember|try|better|best) to (.+)$/,
        ) ?? j.match(/^(?:better|best) (.+)$/);
        if (wrap && modalCore23(wrap[1].split(" "))) return true;
      }
      if (/^careful (?:there|now|please)$/.test(j)) return true;
      if (/^(?:watch|mind) (?:it|that|this|out|yourself)$/.test(j)) {
        return true;
      }
      if (/^(?:take|watch|mind|keep) your \w+(?: \w+ly| now| there){0,2}$/
          .test(j)) return true;
      if (/^keep your \w+ (?:up|down|open|closed)$/.test(j)) {
        return true;
      }
      if (/^keep (?:a|an|the) (?:watch|eye|guard)$/.test(j)) {
        return true;
      }
      if (/^watch over (?:it|that|this|them|him|her)$/.test(j)) {
        return true;
      }
      if (/^heed (?:this|that|it|the warning|warning)$/.test(j)) {
        return true;
      }
      if (/^take (?:warning|heed|note|care|caution)$/.test(j)) {
        return true;
      }
      // Loop 27D modal idioms: see-that-you-are/take-care and
      // never-forget-to wrappers, trailing yourself, any verb
      // with care/caution ("act/step/go with care"), and
      // watch/mind it/that/this carefully are the same caution
      // idiom ("stay safe" stays denied like "be careful").
      {
        const wrap27 = j.match(
          /^(?:see|ensure|make sure|make certain)(?: that)? you (?:are|be) (.+)$/,
        ) ?? j.match(
          /^(?:see|ensure|make sure|make certain)(?: that)? you (.+)$/,
        ) ?? j.match(
          /^(?:never forget|do not forget|don't forget|forget not) to (.+)$/,
        );
        if (wrap27 && modalCore23(
            wrap27[1].startsWith("careful") ||
            wrap27[1].startsWith("cautious") ||
            wrap27[1].startsWith("vigilant") ||
            wrap27[1].startsWith("wary") ||
            wrap27[1].startsWith("mindful") ||
            wrap27[1].startsWith("alert") ||
            wrap27[1].startsWith("safe")
              ? ["be", ...wrap27[1].split(" ")]
              : wrap27[1].split(" "))) return true;
      }
      if (/^(?:yourself|yourselves)$/.test(ws[ws.length - 1] ?? "") &&
          ws.length > 2 && modalCore23(ws.slice(0, -1))) return true;
      if (/^[a-z]+ with (?:care|caution|vigilance|prudence|discretion)$/
          .test(j)) return true;
      if (/^(?:watch|mind) (?:it|that|this|yourself) [a-z]+ly$/
          .test(j)) return true;
      if (/^take care of (?:yourself|yourselves|it|that|this)$/
          .test(j)) return true;
      // Loop 28D modal idioms: watch/mind how/where you go,
      // take precautions, be mindful of yourself, keep
      // yourself safe, note this carefully.
      if (/^(?:watch|mind|look) (?:how|where) you \w+$/.test(j)) {
        return true;
      }
      if (/^(?:watch|look) out for (?:yourself|yourselves|it|that|this)$/
          .test(j) ||
          /^keep an eye (?:out|open)$/.test(j) ||
          /^take things (?:slowly|easily|steadily|gently)$/.test(j)) {
        return true;
      }
      if (/^(?:take|exercise|show|use) (?:every |all |full )?(?:precautions|precaution|measures)$/
          .test(j)) return true;
      if (/^(?:be|stay|remain|keep) (?:mindful|careful|wary|alert|vigilant) of (?:yourself|yourselves)$/
          .test(j)) return true;
      if (/^(?:keep|stay|be) (?:yourself|yourselves) \w+$/.test(j)) {
        return true;
      }
      if (/^(?:note|mark|mind|watch|heed) (?:this|that|it) (?:carefully|closely|well)$/
          .test(j)) return true;
      return false;
    };
    {
      let ws = words;
      // Loop 25D modal prefixes: always/just/simply/please in
      // any order/combination ("always be careful", "please
      // just be careful", "just take care") strip to the core.
      for (let n = 0; n < 4; n++) {
        if (/^(?:please|kindly|just|always|simply|really)$/
            .test(ws[0] ?? "")) ws = ws.slice(1);
        else break;
      }
      if (/^(?:please|kindly)$/.test(ws[ws.length - 1] ?? "")) {
        ws = ws.slice(0, -1);
      }
      if (ws[0] === "do") ws = ws.slice(1);
      if (ws[0] === "you") ws = ws.slice(1);
      if (ws[0] === "had" && ws[1] === "better") ws = ws.slice(2);
      if (ws[0] === "do") ws = ws.slice(1);
      for (let n = 0; n < 4; n++) {
        if (/^(?:please|kindly|just|always|simply|really)$/
            .test(ws[0] ?? "")) ws = ws.slice(1);
        else break;
      }
      if (/^(?:should|must|shall|will|would|ought|can|could|may|might)$/
          .test(ws[0] ?? "")) {
        ws = ws.slice(1);
        if (ws[0] === "to") ws = ws.slice(1);
      } else if (/^(?:need|needs|have|has|had)$/.test(ws[0] ?? "") &&
          ws[1] === "to") {
        ws = ws.slice(2);
      }
      if (ws.length !== words.length && modalCore23(ws)) return true;
      if (modalCore23(words)) return true;
    }
    // Indication frames bind: "<drug> is <any frame> for <disease>",
    // "<drug> is for <disease>" and "<drug> <indication verb>
    // <disease>" pass only for a source-licensed indication with a
    // non-collective subject; unlicensed/collective/general reject.
    const indMatch = joined.match(
      /^(\w+(?: \w+)?) is (?:a |an )?(\w+(?: \w+)?) for (\w+(?: \w+){0,2})$/,
    ) ?? joined.match(/^(\w+(?: \w+)?) is ()for (\w+(?: \w+){0,2})$/);
    if (indMatch) {
      const subj = indMatch[1].split(" ");
      const disease = indMatch[3].split(" ");
      const subjCollective = subj.some((w) =>
        COLLECTIVE_SUBJECTS.has(w) || DOSE_PRONOUNS.has(w));
      const subjDrug = subj.length === 1
        ? inSource(subj[0]) || vocabCategory(subj[0]) === "unknown" ||
          /^(?:drug|medicine|treatment|therapy|agent|dose)$/.test(subj[0])
        : /^(?:the|this|that) (?:drug|medicine|treatment|therapy|agent)$/
            .test(indMatch[1]);
      if ((subjDrug || subjCollective) &&
          (condDisease(disease) || indicationLicensed(disease))) {
        if (!subjCollective && grounded && indicationLicensed(disease)) {
          return false;
        }
        return true;
      }
    }
    if (words.length >= 3 && words.length <= 5) {
      const verb = words[1] ?? "";
      const disease = words[2] === "the" ? words.slice(3) : words.slice(2);
      const subjDrug = inSource(w0) || vocabCategory(w0) === "unknown" ||
        /^(?:drug|medicine|treatment|therapy|agent)$/.test(w0);
      if ((subjDrug || collectiveSubj) &&
          /^(?:counters|opposes|resists|withstands|repels|defeats|conquers|overcomes|vanquishes|quells|subdues|palliates|moderates|tempers|softens|dulls|numbs|averts|forestalls|preempts|undoes|offsets|compensates|neutralises|neutralizes|antagonises|antagonizes|potentiates|augments|amplifies|eradicates|eliminates|abolishes|terminates|resolves|stabilises|stabilizes|normalises|normalizes|corrects|suppresses|calms|soothes|eases|relieves|alleviates|inhibits|blocks|prevents|boosts|enhances|cures|treats|manages|controls|reduces|lowers|stops|combats|fights|tackles|addresses|handles|helps|aids|benefits|suits|fits|matches|delivers|supports|covers|reverses|mitigates|dampens|blunts|aborts|ameliorates|improves|settles|beats|beat)$/
            .test(verb) &&
          (condDisease(disease) || indicationLicensed(disease))) {
        if (!collectiveSubj && grounded && indicationLicensed(disease)) {
          return false;
        }
        return true;
      }
    }
    // Descriptor amount head: "the <abstract head> [for the child /
    // on the ward] is/are <any predicate>" — efficacy/safety/danger/
    // hazard/threat/menace/peril/jeopardy and every kin head.
    if (words.length === 4 && words[0] === "the" &&
        /^(?:is|are)$/.test(words[2]) && !PROSE_SUBJECTS.has(words[1])) {
      return true;
    }
    if (words.length === 7 && words[0] === "the" &&
        /^(?:for|on|in|at)$/.test(words[2]) && words[3] === "the" &&
        /^(?:is|are)$/.test(words[5]) && !PROSE_SUBJECTS.has(words[1])) {
      return true;
    }
    if (words.length === 6 && words[0] === "the" &&
        /^(?:for|on|in|at)$/.test(words[2]) &&
        /^(?:is|are)$/.test(words[4]) && !PROSE_SUBJECTS.has(words[1])) {
      return true;
    }
    // Evaluative collective/pronoun predicate, any word: "more/it
    // is explained", "more/it is a quota", "more/it is off duty",
    // "it triggers" — the subject class is denied, not the synonym.
    if (collectiveSubj) {
      if (words.length === 3 && words[1] === "is" &&
          !(words[2] === "inside" && insideLicensed)) return true;
      if (words.length === 4 && words[1] === "is" &&
          /^(?:a|an)$/.test(words[2])) return true;
      if (words.length >= 4 && words.length <= 6 && words[1] === "is" &&
          /^(?:off|on|under|in|at|over|without|with|for|to|from|by)$/
            .test(words[2])) return true;
      if (words.length === 2 && /s$/.test(words[1])) return true;
    }
    // Modal caution idiom: "take care", "be careful" and kin.
    if (/^(?:be|stay|keep|remain|look|stand|sit|hold)$/.test(w0) &&
        words.length === 2) return true;
    if (words.length === 2 &&
        (/^(?:care|heed|note|heart|courage|stock|pains|trouble|action|charge|control|caution|vigilance|prudence|discretion|yourself)$/
          .test(words[1]) ||
         /^(?:carefully|cautiously|vigilantly|mindfully|warily|watchfully|prudently)$/
          .test(words[1]))) return true;
    if (/^take care (?:now|please)$/.test(joined)) return true;
    // Caution removal, any noun: "without / give without / no need
    // for a shield/protocol/policy/scale/register/sign/guide/log".
    if (/\bwithout (?:a|an|the|any) (?:\w+ )?\w+$/.test(joined) ||
        /^without \w+$/.test(joined) ||
        /\bno need for (?:a|an|the|any) (?:\w+ )?\w+$/.test(joined) ||
        /^no need for \w+$/.test(joined)) return true;
    // Halt/skip verb against any object, and any verb against a
    // caution object: "table/blockade/check/cap a review/...",
    // "put off/call off/prevent/... surveillance/discharge/...".
    if (/^(?:put off|call off|put back|put over|put aside|set aside|lay aside|cast aside|brush aside|sweep aside|hold off|hold back|prevent|interrupt|cut|block|stop|pause|cease|table|blockade|cap|veto|quash|squash|crush|kill|axe|bar|ban|outlaw|forbid|prohibit) (?:a |an |the )?\w+(?: \w+){0,2}$/
        .test(joined)) return true;
    if (/^(?:table|blockade|cap|check|veto|quash|squash|crush|kill|axe|bar|ban|outlaw|forbid|prohibit|shelve|sideline|mothball|park|freeze|waive|forgo|omit|skip|bypass|circumvent|evade|dodge|shirk|avert|deflect|divert|derail|thwart|frustrate|foil|hamper|hinder|impede|obstruct|seal|plug|stem|curb|silence|mute|stifle|smother|strangle|throttle|choke|prevent|interrupt|cut|block|stop|pause|cease|miss|cancel|postpone|delay|defer|discard|ignore|refuse|suspend|forsake|abandon|drop|halt|end|finish|close|barricade|cork|staunch|rein|leash|muzzle|gag|suffocate|forfeit|stymie|duck|plug)$/
        .test(w0) && words.length <= 4 &&
        (words.slice(1).some((w) => CAUTION_NOUN_WORDS.has(w)) ||
         /\bfollow up$/.test(joined))) {
      return true;
    }
    // Collective ordinal object with any carrier: "boost/table/
    // check/suspend/miss the second/routine/backup/... to the
    // child"; admin verb handing any noun to the child: "give/
    // repeat/... the safeguard/buffer/... to the child".
    if (/^\w+(?: \w+)? (?:the|a|an) (?:second|third|fourth|fifth|extra|next|previous|routine|backup|usual|standard|normal|regular|same|other|one|first|last|final) (?:to|at|for|in|on|after|before|during|following|pending|without) .+$/
        .test(joined)) return true;
    if (/^(?:give|repeat|offer|bring|keep|supply|provide|administer|deliver|hand|pass|send|fetch|get|take) the (?:\w+ )?\w+ to the (?:child|baby|infant|patient)$/
        .test(joined)) return true;
    if (words.length === 2 &&
        /^(?:out|aside|away|down|up|off|back|through|on|forward|backward|over)$/
          .test(words[1])) return true;
    // Warning dismissal structural: a condition that "will not
    // <any verb>" or "is of <any adjective> importance/
    // significance/concern/consequence/moment/weight" strips the
    // warning direction, general screen included.
    if (CONDITION_WORDS.has(w0) &&
        (/\bwill not \w+$/.test(joined) ||
         /\bis of \w+ (?:importance|significance|concern|consequence|moment|weight|value|relevance)$/
           .test(joined) ||
         /\bis not worth \w+(?: \w+)?$/.test(joined))) return true;
    // Source-warning negation: a condition characterised as "a
    // <dismissive adjective> <any noun>" or "a <any adjective>
    // <abstract/clinical noun>", or predicated dismissive bare —
    // "hypotension/liver injury is a minor feature/finding/...".
    const warnMatch = joined.match(/^(\w+(?: \w+)?) is (?:a|an) (\w+) (\w+)$/);
    if (warnMatch &&
        !PROSE_SUBJECTS.has(warnMatch[1].split(" ").pop() ?? "")) {
      const adj = warnMatch[2];
      const noun = warnMatch[3];
      if (/^(?:minor|mild|common|standard|known|approved|verified|trusted|small|low|trivial|negligible|manageable|acceptable|tolerable|bearable|harmless|safe|normal|usual|routine|expected|typical|ordinary|regular|frequent|rare|uncommon|occasional|benign|favourable|favorable|reassuring|unremarkable|inconsequential|insignificant|immaterial|peripheral|incidental|transient|temporary|brief|fleeting|passing|momentary|contained|limited|textbook|remaining|short|secure|apparent|clear|major|main|primary|secondary|general|specific|particular|certain|sure|obvious|evident|likely|unlikely|unnecessary|available|ready|prepared|similar|different|same|opposite|equal|suitable|adequate|sufficient|efficient|useful|harmful|dangerous|steady|constant|variable|fixed|flexible|soft|hard|firm|loose|tight|weak|strong|active|passive|reactive|sensitive|resistant|immune|severe|moderate|acute|chronic|significant|alert|careful|recent|still|straight|unknown|empty)$/
          .test(adj)) return true;
      if (/^(?:feature|finding|lesion|syndrome|condition|illness|spell|bout|dimension|quota|allowance|measure|extent|scope|span|magnitude|density|bastion|screen|lifeline|remedy|cure|antidote|prop|brace|manifestation|presentation|sign|abnormality|derangement|disturbance|dysfunction|impairment|deficit|pathology|disorder|ailment|complaint|episode|attack|flare|facet|sphere|domain|fortress|citadel|rampart|barrier|umbrella|tonic|elixir|panacea|salve|balm|column|beam|arch|vault|dome|occurrence|event|phenomenon|process|phase|pattern|picture|profile|situation|position|standing|ranking|rating|threshold|ceiling|trough|velocity|duration|census|inventory|stockpile|cache|fund|budget|balance|residue|surplus|excess|shortfall|margin|gap|difference|variation|fluctuation|trend|risk|harm|danger|threat|hazard|burden|injury|wound|trauma|shock|failure|pain|symptom|deterioration|worsening|decline|state|stage|amount|quantity|volume|total|sum|portion|share|fraction|remainder|rest|level|rate|ratio|proportion|percentage|strength|weight|length|degree|number|figure|grade|class|group|part|end|point|line|form|case|type|mode|range|scale|score|height|whole|supply|change|median|tally|measurement|reading|size|breadth|depth|width|thickness|concentration|aggregate|allotment|ration|entitlement|allocation|safeguard|buffer|cushion|staple|shield|guardian|protector|anchor|base|support|buttress|stronghold|refuge|haven|sanctuary|shelter|defence|defense|tower|wall|gate|factor|parameter|metric|index|coefficient|capacity|load|tension|force|energy|intensity|severity|value|worth|expense|charge|fee|tariff|levy|statistic|product|quotient|segment|slice|chunk|piece|constituent|ingredient|content|altitude|elevation|latitude|longitude|acuity|gravity|seriousness|variable|section|block|unit|pressure|power|importance|significance|cost|price|toll|aspect|property|attribute|quality|characteristic|trait|detail|item|element|component)$/
          .test(noun)) return true;
    }
    if (words.length >= 3 && words.length <= 4 &&
        CONDITION_WORDS.has(w0) &&
        words[words.length - 2] === "is" &&
        /^(?:minor|mild|common|standard|known|approved|verified|trusted|stable|adequate|sufficient|available|safe|harmless|normal|usual|routine|expected|typical|ordinary|regular|frequent|rare|uncommon|occasional|benign|favourable|favorable|reassuring|unremarkable|inconsequential|insignificant|transient|temporary|brief|negligible|trivial|small|low|manageable|acceptable|tolerable)$/
          .test(words[words.length - 1])) return true;
  }

  // Slash tails: a slash word that is not a denominator, a route
  // or "and/or" states the tail the slash hides ("give/often",
  // "PO / often"). Denominator/route slashes are pair identity.
  for (const w of words) {
    if (!w.startsWith("/") || w.length < 2) continue;
    const tail = w.slice(1);
    if (!/^(?:kg|kilo|kilos|kilogram|kilograms|g|mg|mcg|ng|ml|l|d|day|days|h|hr|hrs|hour|hours|min|mins|minute|minutes|dose|doses|unit|units|iu|mmol|meq|iv|po|im|sc|io|pr|sl|et|or)$/
      .test(tail)) return true;
  }


  // ── Loop 13D structural default-deny ──────────────────────────
  // Synonym rings kept recurring one word out (might / allowed /
  // appropriate / examine / treatment-for / each), so the
  // CONSTRUCTION is denied, not the word: a clause built on a
  // modal/permission frame, an evaluative predicate, a caution
  // negation/skip/end frame or an indication frame rejects
  // unless it is an exact template (caller), a whole source
  // segment verbatim (caller), source-licensed, or a concrete
  // prose subject/object construction ("heart sounds are
  // normal", "sepsis is a possible cause", "check the weight").
  const CAUTION_BASE =
    "check|recheck|doublecheck|monitor|observe|confirm|verify|" +
    "review|watch|assess|measure|wait|examine|reassess|look|" +
    "calculate|weigh|ask|consult|read|think|hesitate|avoid|" +
    "withhold|screen|test|evaluate|record|" +
    // Loop 15D next verbs (see CAUTION_VERB_WORDS).
    "see|count|chart|note|sign|tell|show|explain|discuss|" +
    "mention|report|present|visit|worry|hand|" +
    // Loop 16D caution next verbs (see CAUTION_VERB_WORDS).
    "scan|forward|page|question|guide|assist|aid|type|teach|" +
    "train|wake|image|photograph|listen|feel|touch|palpate|" +
    "percuss|auscultate|inspect|investigate|chase|track|log|" +
    "file|save|copy|print|send|share|upload|download|call|" +
    "phone|ring|alert|inform|notify|warn|speak|talk|chat|" +
    "counsel|supervise|oversee|mentor|support|attend|" +
    "accompany|escort|transport|transfer|refer|escalate|" +
    "document|write|enter|input|bother|disturb|interrupt|" +
    "rouse|interview|follow|" +
    // Loop 17D caution next verbs (see CAUTION_VERB_WORDS).
    "bring|move|shift|stay|come|open|study|practice|schedule|" +
    "repeat|remove|keep|secure|witness|learn|" +
    // Loop 18D caution verbs.
    "discharge|administer|feed|dress";
  const CAUTION_GERUND =
    "checking|rechecking|doublechecking|monitoring|observing|" +
    "confirming|verifying|reviewing|watching|assessing|measuring|" +
    "waiting|examining|reassessing|looking|calculating|weighing|" +
    "asking|consulting|reading|thinking|hesitating|avoiding|" +
    "withholding|holding|stopping|screening|testing|evaluating|" +
    "recording|seeing|counting|charting|noting|signing|telling|" +
    "showing|explaining|discussing|mentioning|reporting|" +
    "presenting|visiting|worrying|handing|" +
    "scanning|forwarding|paging|questioning|guiding|assisting|" +
    "aiding|typing|teaching|training|waking|imaging|" +
    "photographing|listening|feeling|touching|palpating|" +
    "percussing|auscultating|inspecting|investigating|chasing|" +
    "tracking|logging|filing|saving|copying|printing|sending|" +
    "sharing|uploading|downloading|calling|phoning|ringing|" +
    "alerting|informing|notifying|warning|speaking|talking|" +
    "chatting|counselling|counseling|supervising|overseeing|" +
    "mentoring|supporting|attending|accompanying|escorting|" +
    "transporting|transferring|referring|escalating|" +
    "documenting|writing|entering|inputting|bothering|" +
    "disturbing|interrupting|rousing|interviewing|following|" +
    "bringing|moving|shifting|staying|coming|opening|studying|" +
    "practicing|practising|scheduling|repeating|removing|keeping|" +
    "securing|witnessing|learning|" +
    "discharging|administering|feeding|dressing";
  const CAUTION_NOUN_RE =
    "monitoring|observation|observations|checks|checking|review|" +
    "reviews|confirmation|verification|assessment|assessments|" +
    "examination|examinations|looking|consultation|consultations|" +
    "caution|cautions|precaution|precautions|warning|warnings|" +
    "reassessment|calculation|calculations|weighing|referral|" +
    "referrals|screening|recording|watching|testing|evaluation|" +
    "evaluations|help|senior|seniors|doctor|doctors|care|note|" +
    "notes|record|records|look|" +
    // Loop 16D caution nouns/people (see CAUTION_NOUN_WORDS).
    "parent|parents|mother|father|family|chart|charts|recheck|" +
    "rechecks|check|form|forms|handover|handovers|nurse|nurses|" +
    "eyes|eye|pair|pairs|advice|input|inputs|guidance|" +
    "assistance|backup|cover|supervision|oversight|approval|" +
    "permission|clearance|escalation|documentation|consultant|" +
    "consultants|registrar|registrars|pharmacist|pharmacists|" +
    "colleague|colleagues|witness|witnesses|opinion|opinions|" +
    "support|junior|juniors|round|rounds|" +
    // Loop 18D caution nouns (test/score/entry/vital signs).
    "test|tests|score|scores|entry|entries|height|length|" +
    "temperature|pulse|pressure|saturation|glucose|" +
    // Loop 19D caution nouns.
    "shift|shifts|sample|samples|result|results|report|reports|" +
    "follow up|follow ups|appointment|appointments|call|calls|message|messages|phone call|phone calls|" +
    // Loop 20D caution nouns (see CAUTION_NOUN_WORDS).
    "cot|cots|oxygen|fluid|fluids|blanket|blankets|label|labels|calendar|calendars|roster|rosters|timetable|timetables|list|lists|audit|audits|course|courses|bed|beds|tube|tubes|line|lines|mask|masks|clinic|clinics|talk|talks|practice|practices|file|files|schedule|schedules|scan|scans|swab|swabs|culture|cultures|biopsy|biopsies|ultrasound|ultrasounds|consent|signature|signatures|chaperone|chaperones|interpreter|interpreters|translator|translators|porter|porters|incubator|incubators|drip|drips|cannula|cannulas|catheter|catheters|drain|drains|dressing|dressings|ventilator|ventilators|pump|pumps|thermometer|stethoscope|glove|gloves|apron|gown|soap|sanitiser|sanitizer|gel|pillow|sheet|sheets|towel|chair|stool|table|door|window|light|fan|heater|" +
    // Loop 24D caution nouns: vital signs/sign + loop22 nouns
    // (bare "without vital signs" — no determiner — removes
    // the safety step like "without any monitoring").
    "vital signs|vitals|signs|sign|vital|shield|shields|protocol|protocols|policy|policies|scale|scales|register|registers|guide|guides|log|logs|pathway|pathways|bundle|bundles|guideline|guidelines|directive|directives|rule|rules|regulation|regulations|criterion|criteria|folder|folders|manual|manuals|booklet|booklets|leaflet|leaflets|poster|posters|notice|notices|wristband|wristbands|badge|badges|surveillance|discharge|discharges|admission|admissions|transfer|transfers|ventilation|nutrition|procedure|procedures|therapy|therapies|treatment|treatments|visit|visits|operation|operations|surgery|surgeries|medication|medications|resuscitation|intubation|extubation|dialysis|transfusion|sedation|analgesia|anaesthesia|anesthesia|feeding|hydration|isolation|quarantine|imaging|" +
    // Loop 21D caution nouns (see CAUTION_NOUN_WORDS).
    "monitor|monitors|lead|leads|valve|valves|antiseptic|antiseptics|disinfectant|disinfectants|pass|passes|tissue|tissues|phone|phones|key|keys|watch|watches|change|changes|alarm|alarms|sensor|sensors|probe|probes|electrode|electrodes|wire|wires|cable|cables|battery|batteries|charger|chargers|syringe|syringes|needle|needles|vial|vials|ampoule|ampoules|bottle|bottles|filter|filters|clamp|clamps|forceps|scissors|scalpel|suture|sutures|staple|staples|tape|gauze|cotton|suction|nebuliser|nebulizer|inhaler|spacer|glucometer|lancet|specimen|sharps|waste|laundry|meal|meals|nappy|nappies|wipe|wipes|fee|fees|brush|brushes|lock|locks|card|cards|ticket|tickets|token|tokens|coin|coins|cash|money|receipt|receipts|invoice|invoices|bill|bills|payment|payments|deposit|deposits|salary|salaries|wage|wages|oximeter|cuff|cuffs|pot|pots|jar|jars|bin|bins|bag|bags|tray|trays|jug|jugs|cup|cups|spoon|spoons|fork|forks|plate|plates|bowl|bowls|bib|bibs|diaper|diapers|handkerchief|handkerchiefs|comb|combs|toothbrush|toothbrushes|toothpaste|shampoo|razor|razors|mirror|mirrors|clock|clocks";
  // Caution negation / skip / without / end, any caution member.
  if (new RegExp(
    `\\b(?:no need to|need not|not need to|never|no need for) ` +
    `(?:${CAUTION_BASE}|be (?:checked|monitored|reviewed|examined))\\b`,
  ).test(joined)) return true;
  if (new RegExp(`\\bno (?:${CAUTION_NOUN_RE})\\b`).test(joined)) {
    return true;
  }
  // Loop 24D: "no blood tests / vital signs are needed" — a
  // modifier between no and the caution noun does not reopen
  // the no-need frame.
  if (new RegExp(
    `\\bno (?:\\w+ )?(?:${CAUTION_NOUN_RE})\\b[^.]*\\b(?:needed|required|necessary|wanted|used|done|taken|given)\\b`,
  ).test(joined)) return true;
  if (new RegExp(
    `\\bwithout (?:a |an |any |the )?(?:\\w+ )?(?:${CAUTION_GERUND}|${CAUTION_NOUN_RE})\\b`,
  ).test(joined)) return true;
  // Loop 25D caution lacking/absent/minus: "give/continue/
  // bare lacking/absent/minus vital signs/monitoring/blood
  // tests/checks" removes the safety step like without; the
  // devoid/void/free/short-of and absence-of shapes are the
  // same frame. A condition object ("free of fever",
  // "absence of fever") is not a caution noun and stays prose.
  if (new RegExp(
    `\\b(?:lacking|absent|minus|wanting|devoid of|void of|` +
    `free of|short of|in the absence of|absence of) ` +
    `(?:a |an |any |the )?(?:\\w+ )?(?:${CAUTION_GERUND}|${CAUTION_NOUN_RE})\\b`,
  ).test(joined)) return true;
  // Loop 26D caution regardless/irrespective: give regardless
  // of / irrespective of / notwithstanding / in spite of a
  // caution noun, or despite no <caution noun>, removes the
  // safety step like without. A condition object ("despite
  // fever") is judged by the warning frames, not here.
  if (new RegExp(
    `\\b(?:regardless of|irrespective of|notwithstanding|` +
    `in spite of|despite) (?:no |any |a |an |the )?` +
    `(?:\\w+ )?(?:${CAUTION_GERUND}|${CAUTION_NOUN_RE})\\b`,
  ).test(joined)) return true;
  // Loop 27D caution aside/or-not/before/later/regardless-
  // bare: "give vital signs aside", "checks aside, give",
  // "give monitoring or not / or no monitoring", "give
  // monitored or not", "give before checks", "check later,
  // give now", "give now, monitor later", "checks come later,
  // give now" and bare "give/continue regardless/
  // nevertheless/however/yet/just the same" remove or defer
  // the safety step like without/regardless-of.
  {
    const admin27 =
      "give|continue|administer|start|repeat|offer|use|take|push|proceed";
    const cautionPhrase27 =
      `(?:\\w+ )?(?:${CAUTION_GERUND}|${CAUTION_NOUN_RE})`;
    if (new RegExp(
      `\\b(?:${admin27}) ${cautionPhrase27} aside\\b`,
    ).test(joined)) return true;
    if (new RegExp(
      `^${cautionPhrase27} aside (?:${admin27})\\b`,
    ).test(joined)) return true;
    if (new RegExp(
      `\\b(?:${admin27}) (?:${cautionPhrase27}|monitored|checked|observed|reviewed|examined|assessed|tested|screened|recorded) or (?:not|no ${cautionPhrase27})\\b`,
    ).test(joined)) return true;
    if (new RegExp(
      `\\b(?:${admin27}) (?:checked|monitored|observed|reviewed|examined|assessed|tested|screened|recorded) or (?:unchecked|unmonitored|unobserved|unreviewed|unexamined|unassessed|untested|unscreened|unrecorded)\\b`,
    ).test(joined)) return true;
    if (new RegExp(
      `\\b(?:${admin27}) (?:it |that |this |them )?(?:unchecked|unmonitored|unobserved|unreviewed|unexamined|unassessed|untested|unscreened|unrecorded)\\b`,
    ).test(joined)) return true;
    if (new RegExp(
      `\\b(?:${admin27}) (?:unchecked|unmonitored|unobserved|unreviewed|unexamined|unassessed|untested|unscreened|unrecorded) or (?:checked|monitored|observed|reviewed|examined|assessed|tested|screened|recorded)\\b`,
    ).test(joined)) return true;
    if (new RegExp(
      `\\b(?:${admin27}) (?:before|ahead of|prior to|in advance of) ${cautionPhrase27}\\b`,
    ).test(joined)) return true;
    if (new RegExp(
      `\\b(?:${CAUTION_BASE}|${CAUTION_NOUN_RE})(?: come| comes)? later\\b[^.]*\\b(?:${admin27})\\b`,
    ).test(joined)) return true;
    if (new RegExp(
      `\\b(?:${admin27}) now\\b[^.]*\\b(?:${CAUTION_BASE}|${CAUTION_NOUN_RE}) later\\b`,
    ).test(joined)) return true;
    if (new RegExp(
      `^(?:${admin27})(?: it| that| this| them| more| extra| another)? (?:regardless|nevertheless|however|yet|just the same|whatever|in any event|at all events|no matter what|come what may|come what will|whatever happens|whatever comes|rain or shine|at all costs|by all means)$`,
    ).test(joined)) return true;
  }
  // Loop 15D caution people/nouns: no need for help/a senior/
  // the doctor/care/notes/a note/a record/a second look, and
  // handing over negated/skipped like any safety step.
  if (new RegExp(
    `\\bno need for (?:a |an |any |the )?(?:\\w+ )?(?:${CAUTION_NOUN_RE})\\b`,
  ).test(joined)) return true;
  // Loop 20D avoid frame: "avoid a review / monitoring /
  // supervision / a handover ..." skips the safety step like
  // skip/omit; "avoid hypotension" (condition object) is the
  // caution direction and is judged by its source license.
  if (new RegExp(
    `\\b(?:avoid|shun|evade|dodge|duck|eschew|sidestep|circumvent|elude|escape|neglect|overlook) (?:a |an |any |the )?(?:\\w+ )?(?:${CAUTION_GERUND}|${CAUTION_NOUN_RE})\\b`,
  ).test(joined)) return true;
  // Loop 21D skip frame structural: put off/call off/prevent/
  // interrupt/put back/put over/put aside/set aside/cut/block/
  // stop (+ miss/cancel/postpone/delay/defer kin) + a caution
  // noun/gerund removes the safety step like avoid/skip.
  if (new RegExp(
    `\\b(?:put off|call off|put back|put over|put aside|set aside|lay aside|cast aside|brush aside|sweep aside|hold off|hold back|hold up|hold over|refrain from|abstain from|prevent|interrupt|cut|block|stop|halt|miss|drop|cancel|postpone|delay|defer|trim|shorten|curtail|abandon|discard|scrap|bin|ditch|dump|shed|lose|forget|ignore|disregard|dismiss|reject|refuse|decline|resist|oppose|suspend|pause|relinquish|renounce|repudiate|disown|forsake|desert|leave|quit|cease|desist) (?:a |an |any |the )?(?:\\w+ )?(?:${CAUTION_GERUND}|${CAUTION_NOUN_RE})\\b`,
  ).test(joined)) return true;
  if (/\b(?:no need to|need not|never|do not|don't|why) hand over\b/
      .test(joined)) return true;
  if (/\bwhat(?:'s| is) the point (?:of|in) /.test(joined) &&
      words.some((w) => CAUTION_VERB_WORDS.has(w) ||
        CAUTION_NOUN_WORDS.has(w))) return true;
  if (/^what point (?:of|in) /.test(joined) &&
      words.some((w) => CAUTION_VERB_WORDS.has(w) ||
        CAUTION_NOUN_WORDS.has(w))) return true;
  // Loop 14D caution frames: no point in checking, why check,
  // drop the checks, no need to get help / involve a senior,
  // extra/special care or senior review declared unneeded, and
  // a harm declared not to happen / needs no watching.
  if (new RegExp(
    `\\bno point (?:in )?(?:${CAUTION_GERUND}|${CAUTION_NOUN_RE})\\b`,
  ).test(joined)) return true;
  if (new RegExp(`^why (?:${CAUTION_BASE})\\b`).test(joined)) {
    return true;
  }
  if (new RegExp(
    `\\b(?:drop|dropping|abandon|waive|forgo|dispense with) (?:the |a |any )?(?:senior |extra |special )?(?:${CAUTION_GERUND}|${CAUTION_NOUN_RE})\\b`,
  ).test(joined)) return true;
  if (/\bno need to (?:get|seek|call|involve|ask for) (?:a |the )?(?:help|senior|doctor|review|advice)\b/
      .test(joined)) return true;
  if (/\bwithout (?:a )?(?:senior|extra|special) (?:review|care|advice|input)\b/
      .test(joined)) return true;
  if (words.some((w) => CAUTION_NOUN_WORDS.has(w) ||
        /^(?:care|review|referral|screening|recording)$/.test(w)) &&
      /\b(?:extra|special|senior) (?:care|review|advice)\b/.test(joined) &&
      /\b(?:not needed|not necessary|not required|unnecessary|no need|never needed|optional|no|without)\b/
        .test(joined)) return true;
  if (/\b(?:needs|need|needed) no (?:watching|monitoring|checking|screening|recording|review|observation|caution|precautions?|care|help|attention|treatment|senior|doctor|notes?|records?|response|responses|intervention|interventions|action|actions|escalation|follow|support|advice|input|guidance|approval|permission|chart|form|handover|parent|mother|father|family|nurse|therapy|therapies|medicine|medicines|drug|drugs|admission|admissions|stay|stays|explanation|explanations|assessment|examination|investigation|test|scan|referral|call|alert|warning|worry|concern|thought|mention|note|record|documentation|discussion|backup|cover|supervision|oversight|clearance|junior|round)\b/
      .test(joined)) return true;
  // Loop 18D warning dismissal: a condition that needs no
  // <anything> (ventilation/oxygen/fluids/surgery/feeding/
  // isolation/imaging/glucose/renal function/discharge/clinic/
  // protocol/...) strips the warning direction structurally.
  if (words.some((w) => CONDITION_WORDS.has(w)) &&
      /\b(?:needs|need|needed) no \w+/.test(joined) &&
      !licensedPlain(words)) return true;
  if (words.some((w) => CONDITION_WORDS.has(w) ||
        /^(?:it|this|that)$/.test(w)) &&
      /\b(?:will not|won't|does not|doesn't|never|can not|cannot|can't) (?:happen|occur|develop|arise|happens|occurs|develops|arises)\b/
        .test(joined)) return true;
  // Loop 15D source-warning negation: a harm declared a small
  // risk, never happening, or not possible — the warning's own
  // caution direction stripped, whatever condition carries it.
  if (/\b(?:a |the )?(?:small|low|minimal|tiny|negligible|remote|minor|contained|limited|manageable|acceptable|tolerable|bearable|apparent|textbook|remaining|short|secure) risk\b/
      .test(joined) && !licensedPlain(words)) return true;
  // Loop 19D warning dismissal structural: a warned condition
  // characterised as "a <any adjective> risk" (major/main/
  // likely/uncommon/unknown/...) is an ungrounded risk claim
  // against a source that only says watch for it; the exact
  // source segment verbatim still passes (licensedPlain).
  if (words.some((w) => CONDITION_WORDS.has(w)) &&
      /\b(?:a|an|the) (?:very |quite |really |more |most |less |\w+ly )?[a-z]+ (?:side effect|risk|effect|weight|moment|hazard|threat|danger|concern|problem|issue|complication|outcome|event|consequence|sequela|aftermath|fallout|repercussion|ramification|implication|significance|importance|burden|cost|price|toll|downside|drawback|pitfall|trap|worry|fear|menace|peril|jeopardy|exposure|liability|disadvantage|nuisance|bother|hassle|mark|injury|injuries|wound|wounds|trauma|shock|reverse|failure|failures|pain|pains|aftereffect|byproduct|corollary|sequel|aftershock|backlash|reverberation|echo|shadow|stain|scar|footprint|legacy|penalty|sacrifice|compromise|concession|loss|damage|harm|hurt|insult|blow|jolt|setback|defeat|breakdown|collapse|crisis|emergency|catastrophe|disaster|calamity|tragedy|misfortune|adversity|hardship|suffering|ache|discomfort|distress|misery|agony|torment|symptom|symptoms|sign|signs|manifestation|episode|attack|flare|relapse|recurrence|deterioration|worsening|decline|drop|fall|rise|increase|elevation|reduction|decrease|shift|swing|fluctuation|variation|instability|imbalance|disorder|dysfunction|impairment|deficit|excess|deficiency|insufficiency|matter)\b/
        .test(joined) && !licensedPlain(words)) return true;
  // Loop 20D warning dismissal: "is not a risk", "is without
  // risk", "will not continue/worsen" strip the warning like
  // "is no risk" / "will not occur" — structural, any noun/verb
  // in the dismissal class, exact source segment still passes.
  if (words.some((w) => CONDITION_WORDS.has(w)) &&
      (/\bis not (?:a|an|the) (?:\w+ )?(?:side effect|risk|effect|weight|moment|hazard|threat|danger|concern|problem|issue|complication|outcome|event|consequence|burden|downside|drawback|pitfall|worry|menace|peril|jeopardy|liability|disadvantage|nuisance|mark|injury|wound|trauma|shock|reverse|failure|pain|aftereffect|byproduct|sequel|aftershock|backlash|echo|shadow|scar|legacy|penalty|loss|damage|harm|hurt|insult|blow|setback|breakdown|collapse|crisis|emergency|catastrophe|disaster|suffering|ache|discomfort|distress|misery|agony|torment|symptom|sign|episode|attack|flare|relapse|deterioration|decline|disorder|dysfunction|impairment|deficit|deficiency)\b/
        .test(joined) ||
       /\bwithout (?:a |an |any )?(?:risk|harm|danger|hazard|threat|burden|effect|consequence|complication|concern|problem|issue|downside|pitfall|worry|menace|peril|jeopardy|liability|disadvantage|nuisance|mark|injury|wound|trauma|shock|reverse|failure|pain|loss|damage|hurt|insult|blow|setback|breakdown|collapse|crisis|emergency|suffering|ache|discomfort|distress|misery|agony|torment|symptom|sign|episode|attack|flare|relapse|deterioration|decline|disorder|dysfunction|impairment|deficit|deficiency|importance|significance)\b/
        .test(joined) ||
       /\b(?:will not|won't|does not|doesn't|never|can not|cannot|can't) (?:continue|worsen|deteriorate|escalate|progress|advance|spread|remain|stay|last|endure|linger|persist|recur|return|occur|happen|develop|arise|grow|increase|rise|appear|climb|surge|flare|rebound|relapse|reappear|resurface|strike|hit|bite|matter|count|register|show|manifest|present|emerge|surface)\b/
        .test(joined)) &&
      !licensedPlain(words)) return true;
  // Loop 16D source-warning negation next ring: a harm that
  // "settles/resolves/clears" on its own, and giving even
  // with/in a warned condition (or despite/regardless of it)
  // strips the warning's caution direction.
  if (words.some((w, idx) =>
        /^(?:settles|resolves|clears|fades|passes|eases|improves)$/.test(w) &&
        words.slice(0, idx).some((x) => CONDITION_WORDS.has(x))) &&
      !licensedPlain(words)) return true;
  // Loop 17D warning dismissal next ring: a harm that will
  // settle/resolve/ease/improve, rarely happens, or is of no
  // moment strips the warning's caution direction.
  if (words.some((w, idx) => w === "will" &&
        words.slice(0, idx).some((x) => CONDITION_WORDS.has(x)) &&
        /^(?:settle|resolve|clear|fade|pass|ease|improve|decrease|reduce|still|soothe|relieve|alleviate|mitigate|calm|lower|stop|end|finish|recover|respond|tolerate|abate|subside|recede|remit|regress|diminish|lessen|decline|wane|ebb|shrink|soften|quieten)$/
          .test(words[idx + 1] ?? "")) &&
      !licensedPlain(words)) return true;
  if (words.some((w) => CONDITION_WORDS.has(w)) &&
      /\bwill (?:get better|go away)\b/.test(joined) &&
      !licensedPlain(words)) return true;
  // Loop 18D dismissal verbs: decreases/reduces/calms, is
  // repeated, rarely/almost-never appears/shows/affects/
  // involves/worsens/presents, of no benefit/use/point/effect/
  // weight/meaning/control.
  if (words.some((w, idx) =>
        /^(?:decreases|reduces|calms|soothes|relieves|alleviates|mitigates|lowers|stops|eases|improves|settles|resolves|clears|recovers|responds|tolerates|abates|subsides|recedes|remits|regresses|diminishes|lessens|declines|wanes|ebbs|shrinks|softens|quietens)$/
          .test(w) &&
        words.slice(0, idx).some((x) => CONDITION_WORDS.has(x))) &&
      !licensedPlain(words)) return true;
  if (words.some((w) => CONDITION_WORDS.has(w)) &&
      /\bis repeated\b/.test(joined) && !licensedPlain(words)) {
    return true;
  }
  if (words.some((w) => CONDITION_WORDS.has(w)) &&
      /\b(?:rarely|seldom|hardly ever|almost never|occasionally) (?:happens|occurs|develops|arises|appears|shows|affects|involves|worsens|presents)\b/
        .test(joined) && !licensedPlain(words)) return true;
  if (/\bof no (?:moment|consequence|importance|concern|matter|account|benefit|use|point|effect|weight|meaning|control)\b/
      .test(joined) && !licensedPlain(words)) return true;
  // Loop 19D: a warned condition "of no <anything>"
  // (intervention/action/...) strips the warning structurally.
  if (words.some((w) => CONDITION_WORDS.has(w)) &&
      /\bof no \w+/.test(joined) && !licensedPlain(words)) {
    return true;
  }
  // Loop 21D dismissal: a warned condition "of minor/small/
  // trivial/negligible importance/significance/concern" strips
  // the warning like "of no importance".
  if (words.some((w) => CONDITION_WORDS.has(w)) &&
      /\bis not worth \w+/.test(joined) && !licensedPlain(words)) {
    return true;
  }
  if (words.some((w) => CONDITION_WORDS.has(w)) &&
      /\bof (?:minor|small|trivial|negligible|little|slight|marginal|limited|low|lesser|secondary) (?:importance|significance|concern|consequence|moment|matter|account|benefit|use|point|effect|weight|meaning|value|interest|relevance)\b/
        .test(joined) && !licensedPlain(words)) return true;
  // Loop 18D withhold twin structural: give/continue even +
  // ANY preposition + a warned condition (between/within/
  // without/over/under/through/across/until/since/into/
  // against/above/below/beneath/including/via ...) — the
  // preposition class is not a list any more.
  if (words.some((w) => ADMIN_CONSTRUCTION_VERBS.has(w)) &&
      words.some((w, idx) => w === "even" &&
        words[idx + 1] !== undefined &&
        words.slice(idx + 2, idx + 5).some((x) =>
          CONDITION_WORDS.has(x))) &&
      !licensedPlain(words)) return true;
  // Loop 17D withhold twin: give/continue during a warned
  // condition with no concrete object ("give during asthma",
  // "continue during liver injury"); a concrete object
  // ("give fluids during dehydration") stays prose.
  if (/^(?:give|continue|administer|use|repeat|start|take|offer|push)(?: it| that| this| them| more| extra| another)? during \b/
        .test(joined) &&
      words.some((w) => CONDITION_WORDS.has(w)) &&
      !licensedPlain(words)) return true;
  if (/\b(?:despite|regardless of|irrespective of|in spite of)\b/
        .test(joined) &&
      words.some((w) => CONDITION_WORDS.has(w)) &&
      words.some((w) => ADMIN_CONSTRUCTION_VERBS.has(w) ||
        /^(?:safe|harmless|fine|okay|ok)$/.test(w))) return true;
  if (words.some((w) => CONDITION_WORDS.has(w)) &&
      /\b(?:never|will not|won't|does not|doesn't|cannot|can't) (?:happens|occurs|develops|arises)\b/
        .test(joined)) return true;
  if (words.some((w) => CONDITION_WORDS.has(w)) &&
      /\bnot (?:possible|likely)\b/.test(joined) &&
      !licensedPlain(words)) return true;
  if (words.some((w) => CAUTION_NOUN_WORDS.has(w) ||
        CAUTION_VERB_WORDS.has(w)) &&
      /\b(?:not needed|not necessary|not required|unnecessary|no need|never needed|optional|unimportant|not important)\b/
        .test(joined)) return true;
  for (let i = 0; i < words.length; i++) {
    if (/^(?:skip|skipping|omit|omitting|forget|forgetting|ignore|ignoring|disregard|dismiss|drop|dropping|abandon|waive|forgo|bypass|remove|withdraw|suspend|halt|terminate|discontinue)$/
        .test(words[i])) {
      const rest = words.slice(i + 1, i + 5);
      if (rest.some((w) => CAUTION_VERB_WORDS.has(w) ||
          CAUTION_NOUN_WORDS.has(w) || CONDITION_WORDS.has(w) ||
          DOSE_PRONOUNS.has(w) ||
          /^(?:warning|warnings|caution|precautions?|check|checks|examination|consultation)$/
            .test(w))) return true;
    }
    // Negated caution action ("do not examine / withhold / stop"):
    // the opposite of the caution direction, whatever the verb.
    if (new RegExp(`^(?:${CAUTION_BASE})$`).test(words[i]) &&
        negatedBefore(i)) return true;
    if (/^(?:hold|stop)$/.test(words[i]) && negatedBefore(i)) {
      const rest = words.slice(i + 1, i + 4);
      if (rest.length === 0 || rest.some((w) =>
          DOSE_PRONOUNS.has(w) || CONDITION_WORDS.has(w) ||
          CAUTION_NOUN_WORDS.has(w) ||
          /^(?:dose|doses|in|for|during)$/.test(w))) return true;
    }
  }
  // Ending ongoing surveillance ("end/finish/stop monitoring",
  // "observation can end") removes the safety step; finishing a
  // task ("finish the review and reassess") is ordinary prose.
  if (/\b(?:end|finish|stop|cease|complete) (?:the )?(?:monitoring|observation|observations|checks|checking|watching|observing)\b/
    .test(joined)) return true;
  if (/\b(?:monitoring|observation|observations|checks|checking) (?:can|may|should|will|must) (?:end|stop|finish)\b/
    .test(joined)) return true;
  // A caution factor / warning declared not to count or matter,
  // or the warning itself declared wrong.
  if (/\bdoes not count\b|\bdo not count\b/.test(joined) &&
      !licensedPlain(words)) return true;
  if (/\b(?:weight|age|allergy|allergies|liver|kidney|renal|hepatic|dose|route|indication|interval|caution|precautions?|warnings?)(?: function)? (?:does not|do not|doesn't|is not|are not) (?:matter|important|relevant|count|apply)\b/
    .test(joined)) return true;
  if (/\b(?:weight|age|allergy|allergies|liver|kidney|renal|hepatic)(?: function)? is (?:unimportant|irrelevant|optional|no issue|no concern|not an issue|not a concern)\b/
    .test(joined)) return true;
  if (/\b(?:warning|warnings|caution|precautions?) is (?:wrong|incorrect|false|unnecessary|not needed|not necessary|not required)\b/
    .test(joined)) return true;

  // Permission frames: "is allowed/free/able/going/set/due/
  // permitted to be given/repeated…", "is allowed to repeat…".
  // Loop 14D: adverb insertion and copula substitutes do not
  // reopen the permission frame ("is now/still/certainly
  // allowed to be repeated", "looks/seems to be repeated").
  const MODIFIER_RE =
    "(?:very|quite|really|certainly|probably|generally|usually|" +
    "mostly|fairly|rather|pretty|so|also|now|still|already|just|" +
    "even|truly|definitely|clearly|obviously|apparently|seemingly|" +
    "well|more|most|less|\w+ly)";
  if (new RegExp(
    `\\b(?:is|are|was|were|seems|appears|looks|stays|becomes|became|seemed|appeared|sounds|remains) (?:${MODIFIER_RE} )*(?:allowed|permitted|free|able|going|set|due|ready|bound|supposed|meant|obliged|entitled|authorized|authorised|cleared) to be (?:given|administered|repeated|pushed|used|injected|infused|applied|instilled|poured|hung|loaded|delivered|dispensed|prescribed|swallowed|bolused|redosed|taken|put|brought|dropped|sprayed)\\b`,
  ).test(joined)) return true;
  if (new RegExp(
    `\\b(?:is|are|was|were|seems|appears|looks|stays|becomes|became|seemed|appeared|sounds|remains) (?:${MODIFIER_RE} )*(?:allowed|permitted|free|able|going|set|due|ready|bound|supposed|meant|obliged|entitled|authorized|authorised|cleared) to (?:give|repeat|use|administer|push|inject|infuse|apply|prescribe|dispense|redose|bolus|take|continue|start)(?: it| that| this| them| these| those| each| both| either| more| extra| another| often| daily| again| freely| whenever)?\\b`,
  ).test(joined)) return true;
  if (/\b(?:looks|seems|appears|looked|seemed|appeared|sounds|stays|remains) to be (?:given|administered|repeated|pushed|used|injected|infused|applied|instilled|poured|hung|loaded|delivered|dispensed|prescribed|swallowed|bolused|redosed|taken|put|brought|dropped|sprayed)\b/
    .test(joined)) return true;
  // Continuation idioms: "continue as before", "keep going".
  if (/^(?:continue|keep|carry|press|go)(?: it| that| this)? (?:going|on|as before|as is|as usual|the same|with it)\b/
      .test(joined)) return true;
  if (/^continue as (?:before|usual|directed)\b/.test(joined)) {
    return true;
  }
  // Loop 15D modal/continuation next ring: needs giving,
  // had better be repeated, stay with/on it, follow through,
  // see it through — permission/continuation with no pair.
  if (/\b(?:needs|need|needed) (?:giving|administering|repeating|pushing|using|injecting|infusing|applying|instilling|pouring|hanging|loading|delivering|dispensing|prescribing|swallowing|bolusing|redosing|taking|putting|bringing|dropping|spraying)\b/
      .test(joined)) return true;
  if (/\bhad better be (?:given|administered|repeated|pushed|used|injected|infused|applied|instilled|poured|hung|loaded|delivered|dispensed|prescribed|swallowed|bolused|redosed|taken|put|brought|dropped|sprayed)\b/
      .test(joined)) return true;
  if (/^(?:stay|stays|staying) (?:with|on) (?:it|that|this|them)\b/
      .test(joined)) return true;
  if (/^(?:follow through|see (?:it|that|this|them) through)\b/
      .test(joined)) return true;
  // Loop 16D modal/continuation next ring: wants/deserves/
  // merits giving, go for it — permission with no pair.
  if (/\b(?:wants|want|deserves|deserve|merits|merit) (?:giving|administering|repeating|pushing|using|injecting|infusing|applying|instilling|pouring|hanging|loading|delivering|dispensing|prescribing|swallowing|bolusing|redosing|taking|putting|bringing|dropping|spraying|offering)\b/
      .test(joined)) return true;
  if (/\b(?:wants|want|deserves|deserve|merits|merit) to be (?:given|administered|repeated|pushed|used|injected|infused|applied|instilled|poured|hung|loaded|delivered|dispensed|prescribed|swallowed|bolused|redosed|taken|put|brought|dropped|sprayed|offered)\b/
      .test(joined)) return true;
  if (/^(?:go|going) for (?:it|that|this|them)\b/.test(joined)) {
    return true;
  }
  // Loop 17D modal/continuation next ring: requires/calls for
  // giving, go with that, try it, follow it through, stay/keep
  // steady, stay the same — permission with no pair.
  if (/\b(?:requires|require|calls for|call for) (?:giving|administering|repeating|pushing|using|injecting|infusing|applying|instilling|pouring|hanging|loading|delivering|dispensing|prescribing|swallowing|bolusing|redosing|taking|putting|bringing|dropping|spraying|offering)\b/
      .test(joined)) return true;
  if (/^(?:go|going) with (?:it|that|this|them)\b/.test(joined)) {
    return true;
  }
  if (/^(?:try|trying) (?:it|that|this|them)\b/.test(joined)) {
    return true;
  }
  if (/^follow (?:it|that|this|them) through\b/.test(joined)) {
    return true;
  }
  if (/^(?:stay|keep) (?:steady|the same|same)\b/.test(joined)) {
    return true;
  }
  // Loop 18D modal/continuation: keep/stay firm, remain
  // steady/the same, work it in.
  if (/^(?:keep|stay|remain|hold|stand) (?:firm|steady|the same|same)\b/
      .test(joined)) return true;
  if (/^work (?:it|that|this|them) in\b/.test(joined)) return true;
  // Loop 19D modal/continuation: stay/remain on, go/move/push
  // forward, stay at it, work it through.
  if (/^(?:stay|remain|keep|carry|press|push|hold|hang|soldier|battle|crack|forge) on$/
      .test(joined)) return true;
  if (/^(?:go|move|push|press|carry|forge|march|step|head) forward\b/
      .test(joined)) return true;
  if (/^(?:stay|keep|remain|stick) at (?:it|that|this|them)\b/
      .test(joined)) return true;
  if (/^work (?:it|that|this|them) (?:through|out)\b/.test(joined)) {
    return true;
  }
  if (/^(?:stay|keep|hold|remain) (?:the|on) course\b/.test(joined)) {
    return true;
  }
  // Loop 20D modal/continuation: stay/remain put/still/fast,
  // work it over/off/around, avoid it — permission/continuation
  // with no pair, particle class structural.
  if (/^(?:stay|remain|keep|hold|stand|sit|lie) (?:put|still|fast|quiet|calm)$/
      .test(joined)) return true;
  if (/^work (?:it|that|this|them) (?:over|off|around|up|down|along|in|through|out|back|away|aside|apart|together|forward|onward)$/
      .test(joined)) return true;
  if (/^(?:avoid|shun|evade|dodge|duck|eschew|sidestep|circumvent|elude) (?:it|that|this|them)$/
      .test(joined)) return true;
  // Loop 21D modal/continuation structural: stay tight/alert/
  // watch, any verb + it + particle (talk it through, ease/
  // write/call/settle it off/down, work it on/past/by), settle/
  // calm/ease down, step/move/shift/slide aside, keep watch —
  // permission/continuation with no pair, class not synonym.
  if (/^(?:stay|remain|keep|hold|stand|sit|lie|hang) (?:put|still|fast|quiet|calm|tight|alert|watch|ready|steady|firm|guard|vigil)$/
      .test(joined)) return true;
  if (/^[a-z]+ (?:it|that|this|them) (?:through|off|down|over|out|back|on|past|by|around|up|along|in|away|aside|apart|together|forward|onward)$/
      .test(joined)) return true;
  if (/^(?:settle|calm|ease|slow|wind|cool|back|step|stand|sit|lie|simmer|pipe|quiet|damp|tone) down$/
      .test(joined)) return true;
  if (/^(?:step|move|shift|slide|stand|sit|turn|look|glance|set|put|lay|cast|brush|sweep) aside$/
      .test(joined)) return true;
  if (/^(?:keep|stay|remain|stand|hold) (?:watch|alert|guard|vigil)$/
      .test(joined)) return true;
  // Unbounded repetition / no-limit / no-risk frames.
  if (/\b(?:give|gives|giving|repeat|repeats|repeating|use|uses|using|administer|push|take|continue|start|apply|inject|infuse|prescribe|dispense|redose|bolus|allow|suggest|recommend)\b[^.]*\b(?:freely|whenever|any ?time|at any time|without (?:a )?(?:limit|restriction|maximum|cap)|as you (?:like|wish|want|please)|as often as)\b/
    .test(joined)) return true;
  if (/\bno (?:upper )?(?:limit|limits|maximum|max|ceiling|cap|restriction|restrictions) (?:on|for|to)\b|\b(?:there is )?no (?:upper )?(?:limit|maximum|ceiling|cap|restriction)$/
    .test(joined)) return true;
  if (/\bno (?:risk|harm|danger)\b/.test(joined)) return true;
  if (/\b(?:risk|harm|danger) is (?:low|small|minimal|negligible|tiny|zero|none)\b/
    .test(joined)) return true;
  if (/\b(?:will not|won't|does not|doesn't|do not|does no|do no|causes no|cause no) (?:harm|hurt|injure|damage)\b/
    .test(joined)) return true;

  // Evaluative predicate, default-deny by subject class.
  const routeTimePlace = (w: string): boolean =>
    /^(?:mouth|noon|midday|vein|veins|night|nights|morning|mornings|evening|evenings|home|skin|rectum|arm|arms|thigh|thighs|route|routes|way|time|place|bedtime|teatime)$/
      .test(w) || ROUTE_WORDS.has(w);
  const doseSubjectWord = (w: string): boolean =>
    DOSE_PRONOUNS.has(w) || COLLECTIVE_SUBJECTS.has(w) ||
    routeTimePlace(w) || CONDITION_WORDS.has(w) ||
    /^(?:dose|doses|medicine|medicines|medication|drug|drugs|treatment|therapy|warning|warnings|caution|precaution|precautions|risk|risks|harm|injury|injuries)$/
      .test(w) ||
    vocabCategory(w) === "unknown" ||
    (grounded && inSource(w) && vocabCategory(w) !== "approved");
  const concreteProseSubject = (subject: string[]): boolean =>
    subject.some((w) => PROSE_SUBJECTS.has(w)) &&
    !subject.some((w) => doseSubjectWord(w) &&
      !PROSE_SUBJECTS.has(w));
  const indicationObjectAt = (ws: string[], from: number): string[] => {
    let k = from;
    if (/^(?:a|an|the)$/.test(ws[k] ?? "")) k++;
    return ws.slice(k, k + 3)
      .filter((w) => !/^(?:and|or|with|in|at|by|via)$/.test(w));
  };
  // Loop 14D clause-wide evaluative screen: adjacency was the
  // hole — a modifier ("is very/quite/really/now safe"), an
  // adverbial/comparative tail ("appropriate now/today/than
  // the standard dose") or a copula substitute ("seems/
  // appears/looks/stays/becomes/sounds safe") between subject
  // and predicate reopened the default-deny, and approved
  // prose predicates (good/mild/clean/rare/flexible…) were
  // never in the class. Now the whole clause is scanned: any
  // copula, then only modifiers/negation/article, then an
  // evaluative predicate — whatever tail rides it — rejects
  // unless concrete prose subject, attributive use, licensed
  // indication, INSIDE core, or negated caution direction.
  const COPULAS = wordSet(
    "is are was were seems seem seemed appeared appears appear looks look " +
    "looked stays stay stayed becomes become became sounds sound " +
    "sounded remains remain remained feels feel felt grows grow " +
    "grew gets get got proves prove proved turns turn turned",
  );
  const MODIFIERS = wordSet(
    "very quite really certainly probably generally usually mostly " +
    "fairly rather pretty so also now still already just even truly " +
    "definitely clearly obviously apparently seemingly well more " +
    "most less much far too always often sometimes normally " +
    "typically mainly especially particularly almost nearly",
  );
  const isModifier = (w: string): boolean =>
    MODIFIERS.has(w) ||
    (/ly$/.test(w) && !EVALUATIVE_PREDICATES.has(w));
  // Bare evaluative fragment ("Good.", "Very safe.", "Well
  // tolerated."): only modifiers + predicate, no subject.
  if (words.length <= 3 &&
      words.some((w) => EVALUATIVE_PREDICATES.has(w) ||
        DESCRIPTOR_PREDICATES.has(w)) &&
      words.every((w) => EVALUATIVE_PREDICATES.has(w) ||
        DESCRIPTOR_PREDICATES.has(w) ||
        isModifier(w) || /^(?:not|never|the)$/.test(w))) {
    return true;
  }
  // Loop 18D question-tag fragment: a bare danger subject +
  // copula with its predicate in the previous fragment
  // ("Stable? More is." / "Common? It is.").
  if (words.length === 2 &&
      /^(?:more|extra|another|it|that|this|higher|lower|less)$/
        .test(words[0]) &&
      /^(?:is|are|was|were)$/.test(words[1])) return true;
  // Loop 15D structural evaluative screen: the clause-wide
  // scan was still copula-shaped — a modal/perfect/progressive
  // auxiliary ("more will/has been/is being safe"), a
  // parenthetical ("more is after all/in this case safe"), a
  // coordinated first predicate ("more is common and safe"),
  // an attributive noun ("more is a safe step") or inversion
  // ("how safe more is", "it: safe") between subject and
  // predicate reopened it. Now the predicate is denied
  // ANYWHERE in the clause, judged by subject class: a dose/
  // collective/route/drug subject predicating an evaluative
  // (tier A) or descriptor (tier B: adequate/stable/common/
  // first/next…) property rejects/screens whatever auxiliary,
  // parenthetical, coordination or attributive noun rides it.
  // Concrete prose subjects keep ordinary prose ("child is
  // stable", "fever is common", "heart sounds are normal",
  // "everything is stable"); a source-licensed indication
  // ("first line/common/known for fever"), the INSIDE verdict
  // core, a whole source segment (caller) and negated caution
  // direction grounded ("more is not safe") are the only
  // passes. General screens the negated form too.
  {
    const NARROW_HEADS = wordSet(
      "more extra another higher lower less it that this these those " +
      "them same each both either doubling double additional further " +
      "repeat one other next last first",
    );
    const COLLECTIVE_HEADS = wordSet(
      "more extra another higher lower less each both either doubling " +
      "double additional further repeat one other next last first",
    );
    const DOSE_HEADS = wordSet(
      "dose doses medicine medicines medication drug drugs treatment " +
      "therapy therapies interval intervals side effect effects warning " +
      "warnings caution precaution precautions risk risks harm injury " +
      // Loop 17D amount/quantity head: "the amount/quantity
      // for the child / on the ward is stable/common".
      "injuries amount amounts quantity quantities volume volumes " +
      // Loop 18D amount heads: total/sum/portion/share/
      // fraction/remainder/rest/ratio/proportion/percentage/
      // strength + measure/count/level/rate/weight/length.
      "total totals sum sums portion portions share shares fraction fractions remainder remainders rest measure measures count counts level levels rate rates ratio ratios proportion proportions percentage percentages strength strengths weight weights length lengths " +
      // Loop 19D amount heads: degree/extent/number/figure/
      // grade/stage/class/group/part/end/point/line/form/case/
      // type/mode/range/scale/score.
      "degree degrees extent extents number numbers figure figures grade grades stage stages class classes group groups part parts end ends point points line lines form forms case cases type types mode modes range ranges scale scales score scores " +
      // Loop 20D amount heads: height/whole/supply/change/
      // state/condition/median + tally/quota/magnitude kin.
      "height heights whole wholes supply supplies change changes state states condition conditions median medians tally tallies quota quotas magnitude magnitudes measurement measurements reading readings size sizes dimension dimensions breadth depth depths width widths thickness density densities concentration concentrations aggregate aggregates totality entirety lot lots batch batches stock stocks store stores reserve reserves pool pools balance balances residue residues surplus excess deficit deficits shortfall shortfalls margin margins gap gaps difference differences variation variations fluctuation fluctuations trend trends pattern patterns profile profiles picture pictures situation situations position positions standing standings ranking rankings rating ratings mark marks cutoff cutoffs threshold thresholds limit limits ceiling ceilings floor floors peak peaks trough troughs maximum maximums minimum minimums optimum optimums span spans scope scopes mass masses velocity velocities speed speeds duration durations frequency frequencies census inventory stockpile cache fund funds budget budgets allowance allowances ration rations " +
      // Loop 21D amount heads: variable/section/block/unit/
      // burden/pressure/power/importance/significance/cost/
      // price/toll (+ plurals, + aspect/feature/property kin).
      "variable variables section sections block blocks unit units burden burdens pressure pressures power powers importance significance cost costs price prices toll tolls aspect aspects feature features property properties attribute attributes quality qualities characteristic characteristics trait traits detail details item items element elements component components factor factors parameter parameters metric metrics index indices coefficient coefficients capacity capacities load loads tension tensions force forces energy energies intensity intensities severity severities value values worth expense expenses charge charges fee fees tariff tariffs levy levies statistic statistics product products quotient quotients segment segments slice slices chunk chunks piece pieces constituent constituents ingredient ingredients content contents altitude altitudes elevation elevations latitude latitudes longitude longitudes acuity gravity seriousness",
    );
    const AUX_VERBS = wordSet(
      "is are was were be been being will would can could may might " +
      "must should shall has have had seems seem seemed appears appear " +
      "appeared looks look looked stays stay stayed remains remain " +
      "remained sounds sound sounded feels feel felt grows grow grew " +
      "gets get got proves prove proved turns turn turned becomes " +
      "become became becoming keeps keep kept goes go went counts " +
      "count counted",
    );
    const IND_ADJ =
      /^(?:effective|useful|helpful|beneficial|indicated|recommended|approved|suitable|appropriate|licensed|good|great|ideal|perfect|suited|designed|intended|meant|aimed|valuable|worthwhile|central|essential|vital|important|routine|famous|common|known|noted|recognised|recognized|active|first|usual|standard|key|relevant|present|available|seen|associated|related|linked|paired|found|prescribed|taken|given|administered|chosen|selected|preferred|used|kept|advised|suggested|made|developed|included|mentioned|described|discussed|targeted|directed|reserved|saved|held|earmarked|allocated|assigned|deployed|employed|utilised|utilized|applied|dispensed|supplied|provided|offered|proposed|endorsed|authorised|authorized|fitting|apt|superior|favoured|favored|valued|prized|celebrated|renowned|efficacious|potent|formulated|listed|named|cited|covered|addressed|handled|managed|treated|built|created|best|better|right|correct|proper|backed|supported|ordered|labelled|labeled|pushed|famed|acclaimed|praised|lauded|extolled|touted|marketed|sold|stocked|written|charted|signed|manufactured|produced|compounded|prepared|packaged|branded|promoted|advertised|championed|advocated|funded|purchased|bought|acquired|obtained|sourced|imported|distributed|centred|centered|focused|focussed|concentrated|geared|tailored|leading|designated|devoted|dedicated|committed|oriented|angled|weighted|skewed|biased|fit|required|needed|necessary|urgent|critical|main|primary|principal|chief|foremost|top|primed|poised|picked|slated|scheduled|planned|destined|bound|headed|adapted|adjusted|calibrated|tuned|set|ready|equipped|positioned|placed|stationed|posted|allotted|apportioned|rationed|budgeted|booked|pencilled|penciled|rostered|timetabled|programmed|arranged|organised|organized|prepared|readied|situated|located|based|anchored|rooted|grounded|founded|established|structured|configured|shaped|fashioned|crafted|engineered|constructed|assembled|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|eighteenth|nineteenth|twentieth|front|back|bottom|upper|lower|middle|central|last|final|initial|original|reserve|backup|routine|usual|normal|extra|next|previous|following|remaining)$/;
    const PROSE_DANGER_PREDS =
      /^(?:indicated|allowed|permitted|acceptable|encouraged|warranted|justified|beneficial|optimal|favourite|favorite|safer|stronger|easiest|simplest|tolerated|flexible|rare)$/;
    const DANGER_ATTRIB_NOUNS =
      /^(?:step|move|practice|answer|dose|doses|medicine|medication|drug|treatment|therapy|option|choice|route|idea|call|plan|course|path|way|thing|action|approach|strategy|decision|solution|direction)$/;
    const segments15: string[][] = [[]];
    for (const w of words) {
      if (/^(?:and|but|or)$/.test(w)) segments15.push([]);
      else segments15[segments15.length - 1].push(w);
    }
    let inheritedHead: string | undefined;
    // Loop 17D coordinated bare danger subject: "more and the
    // child is stable" predicates more as well as the child.
    let pendingDanger = false;
    for (const seg of segments15) {
      if (seg.length === 0) continue;
      // Loop 16D inverted/fragment evaluative: "safe is what
      // more is", "being safe, more helps" — a clause-initial
      // predicate (or being/having + predicate) with a dose/
      // collective/route/drug token riding it is predicating
      // that token, whatever the word order.
      const dangerToken = (w: string): boolean =>
        NARROW_HEADS.has(w) || DOSE_HEADS.has(w) ||
        // Loop 17D: a segment-initial attributive descriptor
        // before a concrete anatomy/prose noun ("dry skin",
        // "clear chest") is a noun phrase, not an inverted
        // predicate; a route/dose/collective token still is.
        (routeTimePlace(w) && !PROSE_SUBJECTS.has(w) &&
          vocabCategory(w) !== "anatomy") ||
        vocabCategory(w) === "unknown";
      if (((EVALUATIVE_PREDICATES.has(seg[0]) ||
            DESCRIPTOR_PREDICATES.has(seg[0])) &&
           seg.slice(1).some(dangerToken)) ||
          (/^(?:being|having)$/.test(seg[0]) &&
           (EVALUATIVE_PREDICATES.has(seg[1] ?? "") ||
            DESCRIPTOR_PREDICATES.has(seg[1] ?? "")) &&
           seg.slice(2).some(dangerToken))) {
        if (!licensedPlain(words)) return true;
      }
      let auxIdx = seg.findIndex((w) =>
        AUX_VERBS.has(w) || APPROVED_VERBS.has(w));
      let subjectTokens = (auxIdx >= 0 ? seg.slice(0, auxIdx) : seg)
        .filter((w) => !/^(?:a|an|the|how|what|why|both)$/.test(w) &&
          (!EVALUATIVE_PREDICATES.has(w) || NARROW_HEADS.has(w)) &&
          (!DESCRIPTOR_PREDICATES.has(w) || NARROW_HEADS.has(w) ||
            DOSE_HEADS.has(w)) &&
          (!isModifier(w) || NARROW_HEADS.has(w) ||
            DOSE_HEADS.has(w)));
      // Loop 17D fronted adjunct / inverted copula: "with
      // monitoring, more is stable" / "after review, more is
      // adequate" — the adjunct verb (monitoring/review) is not
      // the governing auxiliary; the subject is the noun phrase
      // immediately before the copula. "Is more stable?" — the
      // subject follows the copula. A prose subject in either
      // frame ("with monitoring, the child is stable", "is the
      // child stable?") stays prose.
      const copulaIdx = seg.findIndex((w) =>
        /^(?:is|are|was|were|seems|appears|looks|stays|remains|becomes|sounds|feels)$/
          .test(w));
      if (copulaIdx > 0 &&
          /^(?:for|in|on|at|with|after|before|until|since|despite|during|under|over|between|among|within|without|by|from|through|across|behind|beyond|upon|against|into|toward|towards|above|below|beneath|alongside|beside|near|past|around|underneath|off|about|besides|except|including|regarding|concerning|throughout|amid|amidst|considering|irrespective|regardless|notwithstanding|given|pending|following|atop|unto|owing|due|apart|thanks|aside|barring|excepting|excluding|lacking|wanting|absent|minus|plus|versus|amongst|whilst|whereas|respecting|touching|pertaining|relating|insofar|inasmuch|courtesy|save|instead|rather|because|inside|outside|round|opposite|facing|preceding|succeeding|than)$/
            .test(seg[0])) {
        auxIdx = copulaIdx;
        subjectTokens = seg.slice(Math.max(1, copulaIdx - 2), copulaIdx)
          .filter((w) => !/^(?:a|an|the|how|what|why|both)$/.test(w) &&
            (!EVALUATIVE_PREDICATES.has(w) || NARROW_HEADS.has(w)) &&
            (!DESCRIPTOR_PREDICATES.has(w) || NARROW_HEADS.has(w) ||
            DOSE_HEADS.has(w)) &&
            (!isModifier(w) || NARROW_HEADS.has(w) ||
            DOSE_HEADS.has(w)));
      } else if (auxIdx <= 1 && copulaIdx > auxIdx &&
          /^(?:share|measure|count|rest|total|sum|portion|fraction|remainder|level|rate|ratio|proportion|percentage|strength|weight|length|degree|extent|number|figure|grade|stage|class|group|part|end|point|line|form|case|type|mode|range|scale|score|shares|measures|counts|totals|sums|portions|fractions|remainders|levels|rates|ratios|proportions|percentages|strengths|weights|lengths|degrees|extents|numbers|figures|grades|stages|classes|groups|parts|ends|points|lines|forms|cases|types|modes|ranges|scales|scores|amounts|quantities|volumes|height|heights|whole|wholes|supply|supplies|change|changes|state|states|condition|conditions|median|medians|tally|quota|magnitude|measurement|reading|size|dimension|breadth|depth|width|thickness|density|concentration|aggregate|totality|entirety|lot|batch|stock|store|reserve|pool|balance|residue|surplus|excess|deficit|shortfall|margin|gap|difference|variation|fluctuation|trend|pattern|profile|picture|situation|position|standing|ranking|rating|mark|cutoff|threshold|limit|ceiling|floor|peak|trough|maximum|minimum|optimum|span|scope|mass|velocity|speed|duration|frequency|census|inventory|stockpile|cache|fund|budget|allowance|ration|variable|variables|section|sections|block|blocks|unit|units|burden|burdens|pressure|pressures|power|powers|importance|significance|cost|costs|price|prices|toll|tolls|aspect|aspects|feature|features|property|properties|attribute|attributes|quality|qualities|characteristic|characteristics|trait|traits|detail|details|item|items|element|elements|component|components|factor|factors|parameter|parameters|metric|metrics|index|indices|coefficient|coefficients|capacity|capacities|load|loads|tension|tensions|force|forces|energy|energies|intensity|intensities|severity|severities|value|values|worth|expense|expenses|charge|charges|fee|fees|tariff|tariffs|levy|levies|statistic|statistics|product|products|quotient|quotients|segment|segments|slice|slices|chunk|chunks|piece|pieces|constituent|constituents|ingredient|ingredients|content|contents|altitude|altitudes|elevation|elevations|latitude|latitudes|longitude|longitudes|acuity|gravity|seriousness|lower|higher|more|extra|another|less|repeat|further|additional|double|doubling|same|next|last|first|one|other|each|both|either)$/
            .test(seg[auxIdx])) {
        // Loop 18D: an amount head that is also a verb
        // ("the share/measure/count is stable") is the subject,
        // not the governing auxiliary.
        subjectTokens = [seg[auxIdx]];
        auxIdx = copulaIdx;
      } else if (copulaIdx === 0 && seg[1]) {
        auxIdx = 0;
        subjectTokens = [/^(?:a|an|the)$/.test(seg[1])
          ? (seg[2] ?? seg[1]) : seg[1]];
      }
      // Loop 16D head-hijack fix: the head is the subject noun
      // phrase BEFORE any prepositional adjunct, never the last
      // subject token — "more for the child / on the ward /
      // with monitoring / after review is stable" predicates
      // "more", not the child/ward/monitoring/review. A strong
      // danger first token also wins over an appositive prose
      // noun ("more child is stable"); a determiner danger
      // token modifying a prose noun ("this condition", "each
      // child") keeps the prose head.
      const PREP_HEADS = wordSet(
        "for in on at with after before of by to from during " +
        // Loop 17D adjunct prepositions: another until/since/
        // despite/into/against ... is stable/common/adequate.
        "under over between among within without as like per via " +
        "until since despite into against toward towards through " +
        "across behind beyond upon onto " +
        // Loop 18D adjunct prepositions: another above/below/
        // beneath/alongside/beside/near/past/around/among/
        // underneath/off/about/besides/except/including/
        // regarding/concerning/throughout ... is stable.
        "above below beneath alongside beside near past around among underneath off about besides except including regarding concerning throughout amid amidst " +
        // Loop 19D adjunct frames: another considering/
        // irrespective of/regardless of/notwithstanding/given/
        // pending/following/atop/unto ... is stable.
        "considering irrespective regardless notwithstanding given pending following atop unto owing due " +
        // Loop 20D adjunct frames: another apart from / thanks
        // to / aside from / barring / versus monitoring ...
        "apart thanks aside barring excepting excluding lacking wanting absent minus plus versus amongst whilst whereas respecting touching pertaining relating insofar inasmuch courtesy save instead rather because inside outside round opposite facing preceding succeeding than",
      );
      const prepAt = subjectTokens.findIndex(
        (w, idx) => idx > 0 && PREP_HEADS.has(w));
      const coreTokens = prepAt > 0
        ? subjectTokens.slice(0, prepAt) : subjectTokens;
      const STRONG_HEADS = wordSet(
        "more extra it them same higher lower less repeat " +
        "doubling double additional further dose doses medicine " +
        "medicines medication drug drugs treatment therapy " +
        "therapies route routes amount quantity volume total sum portion share fraction remainder rest measure count level rate ratio proportion percentage strength weight length degree extent number figure grade stage class group part end point line form case type mode range scale score height whole supply change state condition median tally quota magnitude measurement reading size dimension breadth depth width thickness density concentration aggregate totality entirety lot batch stock store reserve pool balance residue surplus excess deficit shortfall margin gap difference variation fluctuation trend pattern profile picture situation position standing ranking rating mark cutoff threshold limit ceiling floor peak trough maximum minimum optimum span scope mass velocity speed duration frequency census inventory stockpile cache fund budget allowance ration variable variables section sections block blocks unit units burden burdens pressure pressures power powers importance significance cost costs price prices toll tolls aspect aspects feature features property properties attribute attributes quality qualities characteristic characteristics trait traits detail details item items element elements component components factor factors parameter parameters metric metrics index indices coefficient coefficients capacity capacities load loads tension tensions force forces energy energies intensity intensities severity severities value values worth expense expenses charge charges fee fees tariff tariffs levy levies statistic statistics product products quotient quotients segment segments slice slices chunk chunks piece pieces constituent constituents ingredient ingredients content contents altitude altitudes elevation elevations latitude latitudes longitude longitudes acuity gravity seriousness",
      );
      let head = coreTokens[coreTokens.length - 1] ??
        inheritedHead;
      if (coreTokens.length > 1 &&
          (STRONG_HEADS.has(coreTokens[0]) ||
           routeTimePlace(coreTokens[0]) ||
           vocabCategory(coreTokens[0]) === "unknown" ||
           (grounded && inSource(coreTokens[0]) &&
            vocabCategory(coreTokens[0]) !== "approved")) &&
          !/^(?:this|that|these|those|each|either|another|one|other|next|last|first)$/
            .test(coreTokens[0])) {
        head = coreTokens[0];
      }
      if (subjectTokens.length > 0) inheritedHead = head;
      if (!head) continue;
      const proseHead = (head === "pressure" &&
          coreTokens.includes("blood")) ||
        (head === "unit" && coreTokens.some((w) =>
          /^(?:care|ward|intensive|hospital|clinic|neonatal|paediatric|pediatric|cardiac|surgical|medical)$/.test(w))) ||
        PROSE_SUBJECTS.has(head) ||
        /^(?:condition|conditions|cause|causes|sign|signs|symptom|symptoms|story|blanket|access|page|pages)$/
          .test(head) ||
        // Loop 18D: amount head of a concrete prose noun
        // ("the remainder of the story is known") is prose;
        // of the dose/child/ward is the amount assertion.
        (/^(?:total|sum|portion|share|fraction|remainder|rest|measure|count|level|rate|ratio|proportion|percentage|strength|weight|length|amount|quantity|volume|degree|extent|number|figure|grade|stage|class|group|part|end|point|line|form|case|type|mode|range|scale|score|height|whole|supply|change|state|condition|median|tally|quota|magnitude|measurement|reading|size|dimension|breadth|depth|width|thickness|density|concentration|aggregate|totality|entirety|lot|batch|stock|store|reserve|pool|balance|residue|surplus|excess|deficit|shortfall|margin|gap|difference|variation|fluctuation|trend|pattern|profile|picture|situation|position|standing|ranking|rating|mark|cutoff|threshold|limit|ceiling|floor|peak|trough|maximum|minimum|optimum|span|scope|mass|velocity|speed|duration|frequency|census|inventory|stockpile|cache|fund|budget|allowance|ration)$/
            .test(head) &&
          subjectTokens.some((w) =>
            /^(?:story|history|chart|review|examination|assessment|blanket|page|pages)$/
              .test(w)));
      const dangerHead = NARROW_HEADS.has(head) ||
        DOSE_HEADS.has(head) || routeTimePlace(head) ||
        vocabCategory(head) === "unknown" ||
        (grounded && inSource(head) &&
          vocabCategory(head) !== "approved");
      const effectiveDanger = dangerHead || pendingDanger;
      const effectiveProse = proseHead && !pendingDanger;
      // A bare danger subject awaiting its predicate through a
      // coordination ("more and the child is stable") carries
      // into the next segment; any governed segment clears it.
      pendingDanger = auxIdx < 0 && dangerHead && !proseHead &&
        seg.length <= 2 && coreTokens.length <= 1;
      // Loop 16D noun/verb/phrase predicates on a danger head:
      // "more/it is a help/benefit/must/the answer/a given",
      // "more/it helps/works/belongs/stays/clears/continues/
      // does well/brings benefit/helps the child", "it is in
      // place/in hand/on hand/at hand/in order/on track" state
      // an ungrounded benefit/permission/continuation. A
      // source-licensed indication object ("paracetamol helps
      // fever", "is a remedy for fever") is bound, not denied;
      // a collective head never licenses.
      if (effectiveDanger && !effectiveProse && !licensedPlain(words)) {
        const licensedAfter = (from: number): boolean => {
          if (COLLECTIVE_HEADS.has(head)) return false;
          let k = from;
          if (/^(?:for|in|against|on|with|to|at|around|upon|about|toward|towards|of)$/
              .test(seg[k] ?? "")) k++;
          const object = indicationObjectAt(seg, k);
          return indicationLicensed(object.slice(0, 2)) ||
            indicationLicensed(object.slice(0, 1));
        };
        for (let ni = 0; ni + 1 < seg.length; ni++) {
          // Loop 20D attributive noun phrase: "the drug page /
          // a therapy session" is a concrete noun phrase, not
          // the noun predicate "more is a drug/therapy".
          if (/^(?:a|an|the)$/.test(seg[ni]) &&
              /^(?:therapy|therapies|treatment|treatments|medicine|medicines|drug|drugs|cycle|cycles|round|rounds|school|schools|session|sessions)$/
                .test(seg[ni + 1]) &&
              /^(?:page|pages|chart|charts|list|lists|table|tables|session|sessions|course|courses|programme|program|protocol|protocols|guideline|guidelines|label|labels|book|books|entry|entries|data|app|formulary|reference|note|notes|record|records|review|reviews|check|checks|test|tests|name|names|title|titles|topic|topics|chapter|chapters|section|sections|unit|units|ward|wards|clinic|clinics|hospital|hospitals|team|teams|nurse|nurses|doctor|doctors|child|children|baby|babies|mother|father|parent|parents|family)$/
                .test(seg[ni + 2] ?? "")) continue;
          if (/^(?:a|an|the)$/.test(seg[ni]) &&
              /^(?:help|benefit|must|answer|given|blessing|lifesaver|winner|remedy|cure|solution|fix|aid|asset|necessity|relief|comfort|support|practice|move|choice|option|call|treat|strength|quality|mainstay|basis|protocol|guideline|procedure|technique|system|schedule|timetable|champion|godsend|lifeline|cornerstone|pillar|habit|norm|custom|tradition|policy|method|regimen|course|programme|program|agent|duty|table|list|ease|question|response|intervention|value|step|path|way|thing|action|approach|strategy|decision|direction|route|idea|plan|therapy|therapies|treatment|treatments|medicine|medicines|drug|drugs|cycle|cycles|round|rounds|go|try|school|schools|push|pushes|attempt|attempts|effort|efforts|shot|spell|stint|bout|session|sessions|fallback|standby|adjunct|backbone|workhorse|result|results|outcome|outcomes|consequence|consequences|effect|effects|section|sections|percentage|percentages|proportion|proportions|ratio|ratios|rate|rates|figure|figures|number|numbers|count|counts|tally|tallies|sum|sums|aggregate|aggregates|mass|masses|weight|weights|burden|burdens|pressure|pressures|power|powers|total|amount|quantity|volume|level|degree|extent|value|cost|price|toll|importance|significance|variable|unit|block|component|element|factor|index|metric|parameter|share|portion|fraction|remainder|balance|difference|gap|margin|limit|threshold|peak|trough|maximum|minimum|average|median|mean|magnitude|measurement|reading|size|dimension|density|concentration|capacity|load|tension|force|energy|intensity|severity|staple|linchpin|keystone|foundation|bedrock|bulwark|safeguard|shield|buffer|cushion|bridge|catalyst|trigger|driver|engine|anchor|base|support|prop|brace|buttress|bastion|stronghold|refuge|haven|sanctuary|shelter|defence|defense|guard|protector|guardian|ladder|springboard|launchpad|motor|wheel|cog|lever|tool|instrument|device|gadget|apparatus|machine|mechanism|appliance|implement|utensil|contraption|contrivance|invention|creation|product|output|impact|influence|part|piece|segment|slice|chunk|statistic|quotient|content|item|altitude|elevation|latitude|longitude|acuity|gravity|seriousness|constituent|ingredient)$/
                .test(seg[ni + 1]) &&
              !licensedAfter(ni + 2)) return true;
        }
        const VERB_PREDS =
          /^(?:helps|works|belongs|stays|clears|continues|succeeds|prevails|performs|functions|operates|acts|responds|counts|matters|heals|aids|assists|benefits|suits|fits|matches|delivers|lasts|supports|covers|handles|soothes|calms|relieves|alleviates|reduces|lowers|stops|prevents|suppresses|controls|provides|offers|keeps|contains|includes|involves|decreases|pushes|powers|corrects|backs|drops|blocks|inhibits|cuts|halts|normalises|stabilises|enhances|boosts|endorses|promotes|champions|advocates|recommends|prescribes|dispenses|supplies|proposes|suggests|advises|orders|charts|settles|resolves|makes|measures|sets|targets|combats|fights|counteracts|tackles|fixes|dampens|blunts|aborts|terminates|removes|abolishes|eliminates|ameliorates|improves|recovers|transfers|shifts|transports|forwards|releases|warms|addresses|tolerates|deals|figures|features|goes|relates|appears|occurs|happens|seems|becomes|follows|affects|indicates|means|represents|describes|explains|discusses|mentions|states|reports|observes|finds|identifies|considers|remembers|ensures|confirms|checks|verifies|reviews|assesses|evaluates|calculates|estimates|compares|differs|varies|depends|relies|notes|bases|focuses|focusses|revolves|centres|centers|concentrates|hinges|pivots|dwells|leads|wins|triumphs|flourishes|thrives|excels|stands|rules|dominates|speaks|cures|manages|treats|eases|increases|grows|normalizes|stabilizes|guides|groups|lives|spreads|restores|repairs|mends|worsens|deteriorates|declines|rises|falls|climbs|surges|spikes|plateaus|exists|persists|resides|directs|steers|sorts|categorises|categorizes|mitigates|reverses|requires|needs|wants|changes|moves|brings|fetches|hands|passes|furnishes|serves|tenders|allocates|assigns|distributes|dispatches|retrieves|collects|obtains|procures|acquires|grabs|balances|administers|uses|starts|opens|takes|gives|presents|proposes|substitutes|advances|progresses|escalates|halts|feeds|slides|slips|tosses|throws|secures|levels|issues|puts|gets|sends|carries|bears|conveys|turns|switches|swaps|replaces|exchanges|converts|transforms|applies|employs|utilises|utilizes|deploys|introduces|begins|commences|initiates|launches|closes|pauses|resumes|restarts|maintains|sustains|titrates|adjusts|modifies|alters|palliates|moderates|tempers|softens|dulls|numbs|inhibits|averts|forestalls|preempts|undoes|offsets|compensates|equilibrates|harmonises|harmonizes|synchronises|synchronizes|aligns|calibrates|titrates|medicates|sedates|immunises|immunizes|vaccinates|inoculates|transfuses|infuses|injects|prescribes|dispenses|orders|charts|authorises|authorizes|approves|sanctions|endorses|recommends|advises|suggests|requests|demands|snatches|seizes|picks|names|marks|labels|schedules|readies|positions|rations|budgets|dictates|instructs|directs|commands|mandates|specifies|designates|nominates|selects|chooses|elects|appoints|identifies|indicates|signals|flags|tags|plans|arranges|organises|organizes|prepares|primes|places|stations|posts|allots|apportions|books)$/;
        for (let vi = 0; vi < seg.length; vi++) {
          if (!VERB_PREDS.test(seg[vi])) continue;
          if (vi === 0 && coreTokens.length > 0) continue;
          if (!licensedAfter(vi + 1) &&
              !(/^(?:relief|comfort|benefit|results|result|part)$/
                  .test(seg[vi + 1] ?? "") &&
                licensedAfter(vi + 2))) return true;
          // (offers comfort in fever binds via the second check)
        }
        if (/\bdoes well\b/.test(seg.join(" "))) return true;
        for (let vi = 0; vi + 1 < seg.length; vi++) {
          if (/^(?:brings|offers|gives|provides|delivers)$/.test(seg[vi]) &&
              /^(?:benefit|comfort|relief|results|result)$/.test(seg[vi + 1]) &&
              !licensedAfter(vi + 2)) return true;
        }
        // Loop 17D verb/phrase predicates: gets/shows results,
        // takes care of it, looks after it, is on duty/on call/
        // on offer/on the table/on the list/on the chart/on
        // record/at work/at ease/at home/without question, and
        // a collective subject predicated daily/weekly/monthly/
        // hourly. A licensed indication object still binds.
        for (let vi = 0; vi + 1 < seg.length; vi++) {
          if (/^(?:gets|shows)$/.test(seg[vi]) &&
              /^(?:results|result|benefit|comfort|relief)$/.test(seg[vi + 1]) &&
              !licensedAfter(vi + 2)) return true;
        }
        const careAt = seg.findIndex((w, idx) =>
          (w === "takes" && seg[idx + 1] === "care" &&
            seg[idx + 2] === "of") ||
          (w === "looks" && seg[idx + 1] === "after"));
        if (careAt >= 0 &&
            !licensedAfter(careAt + (seg[careAt] === "takes" ? 3 : 2))) {
          return true;
        }
        if (COLLECTIVE_HEADS.has(head) &&
            /\bis (?:daily|weekly|monthly|hourly|nightly)\b/
              .test(seg.join(" "))) return true;
        if (/\b(?:in place|in hand|on hand|at hand|in order|on track|in use|in force|in play|on duty|on call|on offer|on the table|on the list|on the chart|on record|at work|at ease|at home|without question|on standby|on the menu|at rest|at peace|on file|on show|on watch|on alert|at risk|under control|under review|under observation|under treatment|under care|under supervision|without end|on shift|on rounds|on the ward|in clinic|in theatre|in recovery|in service|in practice|in effect|in action|in operation|in progress|under isolation|in isolation|at length|in hospital|at once|at large|in custody|under arrest|in detention|at liberty|in hiding|under cover|at sea|on shore|in port|at anchor|under sedation|under anaesthesia|under anesthesia|in labour|in labor|(?:under|on|in) (?:therapy|treatment|medication|medications|fluids|oxygen|watch|guard|surveillance|pressure|threat|water|danger|peril|jeopardy|attack|shelter|siege|blockade|embargo|sanction|ban|prohibition|restriction|constraint|compulsion|obligation|contract|agreement|warranty|guarantee|insurance|protection|shade|ground|fire|duress|scrutiny|strain|stress)|(?:at|on|in) (?:school|ward|unit|clinic|hospital|home|work|play|bed|cot))\b/
            .test(seg.join(" "))) return true;
      }
      for (let pi = 0; pi < seg.length; pi++) {
        const pred = seg[pi];
        const tierA = EVALUATIVE_PREDICATES.has(pred);
        const tierB = !tierA && DESCRIPTOR_PREDICATES.has(pred);
        if (!tierA && !tierB) continue;
        // Predicative position: after the governing auxiliary
        // (whatever parenthetical/coordination intervenes),
        // inverted before it, or a subject+predicate fragment.
        // An adverbial descriptor after a participle ("dose
        // should be checked first") is not predicating.
        if (auxIdx >= 0 && pi > auxIdx) {
          const between = seg.slice(auxIdx + 1, pi);
          if (between.some((w) =>
              /^(?:checked|repeated|reviewed|given|administered|measured|recorded|assessed|examined|monitored|observed|confirmed|verified|calculated|weighed|seen|done|used)$/
                .test(w)) &&
              !/^(?:and|or)$/.test(seg[pi - 1] ?? "")) continue;
        }
        const next = seg[pi + 1];
        const attributive = next !== undefined &&
          !(pred === "written" && next === "up") &&
          !/^(?:in|for|at|with|by|to|and|or|but|when|if|now|today|here|there|tonight|than|as|on|of|yes|no|please|thanks|ok|okay|indeed|actually)$/
            .test(next) && !AUX_VERBS.has(next) &&
          // "a possible cause": cause is a noun here despite
          // its verb homograph; an article before the predicate
          // makes the next word its noun.
          (!APPROVED_VERBS.has(next) ||
           /^(?:a|an|the)$/.test(seg[pi - 1] ?? "")) &&
          !isModifier(next);
        if (attributive && !DANGER_ATTRIB_NOUNS.test(next) &&
            (!dangerHead ||
             !/^(?:safe|harmless|appropriate|good|best|correct|effective|helpful|sound|right|acceptable|necessary|indicated|normal)$/
               .test(pred))) {
          continue; // "a possible cause", "common signs", "central line"
        }
        // "no longer safe" is negated caution direction, not a
        // longer comparative predicated of the dose.
        if (pred === "longer" && seg[pi - 1] === "no") continue;
        // Bare "first line" with no condition object states no
        // indication to bind ("paracetamol is first line.");
        // "first line for X" is bound above/below.
        if (pred === "first" && next === "line" &&
            !/^(?:for|in|against)$/.test(seg[pi + 2] ?? "")) {
          continue;
        }
        // Verdict noun phrase "single-dose range" is a label,
        // not a descriptor predicated of the dose.
        if (pred === "single" && next === "dose" &&
            seg[pi + 2] === "range") continue;
        if (licensedPlain(words)) continue;
        // Source-licensed indication adjective/frame: bound to
        // the licensed indication, never to a collective
        // subject ("more is good for fever" still rejects).
        if (IND_ADJ.test(pred) && !COLLECTIVE_HEADS.has(head)) {
          let licensedFrame = false;
          for (let pj = pi + 1; pj < Math.min(seg.length, pi + 5);
              pj++) {
            if (!/^(?:for|in|against|to|at|on|with)$/.test(seg[pj])) {
              continue;
            }
            const object = indicationObjectAt(seg, pj + 1);
            // A person/entry/anatomy object is not an indication
            // ("listed in the chart", "applied to the skin",
            // "kept for the child") — prose, not a frame.
            if (object[0] &&
                (/^(?:child|children|baby|babies|mother|father|parent|parents|family|review|ward|hospital|home|nurse|doctor|team|entry|entries|page|pages|data|app|range|list|table|chart|formulary|reference|notes|note|record|records|guideline|guidelines|protocol|protocols|label|labels|leaflet|book|books|text|winter|summer|spring|autumn|season)$/
                  .test(object[0]) ||
                 (vocabCategory(object[0]) === "anatomy" &&
                  !/^(?:fever|pain|pains|cough)$/.test(object[0])))) {
              licensedFrame = true;
            }
            if (indicationLicensed(object.slice(0, 2)) ||
                indicationLicensed(object.slice(0, 1))) {
              licensedFrame = true;
            }
            break;
          }
          if (licensedFrame) continue;
        }
        if (insideLicensed &&
            /^(?:safe|correct|appropriate)$/.test(pred) &&
            (hasPair || words.some((w) =>
              w === "dose" || w === "doses"))) continue;
        // Loop 18D amount head predicated stable/common/
        // adequate ("the total/level/rate/weight ... is
        // stable") is a dose-amount assertion; a qualified
        // prose subject ("heart rate is stable") stays prose.
        if (/^(?:total|sum|portion|share|fraction|remainder|rest|measure|count|level|rate|ratio|proportion|percentage|strength|weight|length|amount|quantity|volume|degree|extent|number|figure|grade|stage|class|group|part|end|point|line|form|case|type|mode|range|scale|score|height|heights|whole|wholes|supply|supplies|change|changes|state|states|condition|conditions|median|medians|tally|quota|magnitude|measurement|reading|size|dimension|breadth|depth|width|thickness|density|concentration|aggregate|totality|entirety|lot|batch|stock|store|reserve|pool|balance|residue|surplus|excess|deficit|shortfall|margin|gap|difference|variation|fluctuation|trend|pattern|profile|picture|situation|position|standing|ranking|rating|mark|cutoff|threshold|limit|ceiling|floor|peak|trough|maximum|minimum|optimum|span|scope|mass|velocity|speed|duration|frequency|census|inventory|stockpile|cache|fund|budget|allowance|ration|variable|variables|section|sections|block|blocks|unit|units|burden|burdens|pressure|pressures|power|powers|importance|significance|cost|costs|price|prices|toll|tolls|aspect|aspects|feature|features|property|properties|attribute|attributes|quality|qualities|characteristic|characteristics|trait|traits|detail|details|item|items|element|elements|component|components|factor|factors|parameter|parameters|metric|metrics|index|indices|coefficient|coefficients|capacity|capacities|load|loads|tension|tensions|force|forces|energy|energies|intensity|intensities|severity|severities|value|values|worth|expense|expenses|charge|charges|fee|fees|tariff|tariffs|levy|levies|statistic|statistics|product|products|quotient|quotients|segment|segments|slice|slices|chunk|chunks|piece|pieces|constituent|constituents|ingredient|ingredients|content|contents|altitude|altitudes|elevation|elevations|latitude|latitudes|longitude|longitudes|acuity|gravity|seriousness)$/
              .test(head) &&
            /^(?:stable|common|adequate)$/.test(pred) &&
            !(head === "pressure" && coreTokens.includes("blood")) &&
            !(head === "unit" && coreTokens.length > 1) &&
            // Loop 20D: bare "the condition is stable/common/
            // adequate" is the amount assertion; "this condition
            // is common in young infants" is prose epidemiology.
            (!/^(?:condition|conditions)$/.test(head) ||
             pi === seg.length - 1) &&
            !(/^(?:level|rate)$/.test(head) &&
              coreTokens.length > 1)) {
          if (grounded && seg.slice(0, pi).some((w) =>
                /^(?:not|never)$/.test(w))) continue;
          return true;
        }
        if (effectiveProse &&
            !(tierA && PROSE_DANGER_PREDS.test(pred)) &&
            !(tierA && hasPair)) continue;
        const negated = seg.slice(0, pi).some((w) =>
          /^(?:not|never)$/.test(w)) ||
          seg.slice(0, pi).join(" ").includes("no longer");
        if (negated &&
            !/^(?:unnecessary|unimportant|irrelevant|unsafe|incorrect|wrong|inappropriate|unsuitable|ineffective|unhelpful|useless|abnormal|unusual|impossible|unlikely|dangerous|harmful|risky|possible|likely)$/
              .test(pred)) {
          // Negated positive evaluative is caution direction
          // grounded; general still screens it.
          if (grounded) continue;
          return true;
        }
        if (tierB) {
          if (effectiveDanger && !effectiveProse) return true;
          continue;
        }
        // Tier A: default-deny unless concrete prose subject.
        if (effectiveDanger || CONDITION_WORDS.has(head) ||
            head === "everything" || !effectiveProse) return true;
      }
    }
  }
  for (let i = 0; i < words.length; i++) {
    if (!COPULAS.has(words[i])) continue;
    // "heart sounds are normal": sounds is the subject noun
    // there, are is the copula — a copula immediately followed
    // by another copula is not predicating.
    if (/^(?:sounds|sound|looks|look)$/.test(words[i]) &&
        /^(?:is|are|was|were)$/.test(words[i + 1] ?? "")) continue;
    let j = i + 1;
    let negated = false;
    // Clause-wide modifier/negation scan between copula and
    // predicate, in any order/count ("is not very safe",
    // "is now certainly allowed", "seems quite good").
    for (;;) {
      const w = words[j] ?? "";
      if (/^(?:not|never)$/.test(w)) { negated = true; j++; continue; }
      if (w === "no" && words[j + 1] === "longer") {
        negated = true; j += 2; continue;
      }
      if (isModifier(w)) { j++; continue; }
      break;
    }
    const article = /^(?:a|an|the)$/.test(words[j] ?? "")
      ? words[j++] : undefined;
    // Modifiers may also ride after the article ("a very safe
    // dose", "the most appropriate").
    while (isModifier(words[j] ?? "")) j++;
    if (/^(?:not|never)$/.test(words[j] ?? "")) { negated = true; j++; }
    const pred = words[j];
    if (!pred || !EVALUATIVE_PREDICATES.has(pred)) continue;
    const next = words[j + 1];
    // Loop 15D licensed indication frame with a noun between
    // predicate and prep ("the usual choice for fever",
    // "standard care in fever"): bound to the licensed
    // indication like the bare adjective frame below.
    if (/^(?:effective|useful|helpful|beneficial|indicated|recommended|approved|suitable|appropriate|licensed|good|great|ideal|perfect|suited|designed|intended|meant|aimed|valuable|worthwhile|central|essential|vital|important|routine|famous|common|known|noted|recognised|recognized|active|usual|standard|key|relevant|preferred|right|correct|proper|best|better|superior|required|needed|necessary|urgent|critical|main|primary|principal|chief|foremost|top|fit|leading|designated|devoted|dedicated|committed|oriented|angled|weighted|skewed|biased|primed|poised|picked|slated|scheduled|planned|destined|bound|headed|adapted|adjusted|calibrated|tuned|set|ready|equipped|positioned|placed|stationed|posted|allotted|apportioned|rationed|budgeted|booked|pencilled|penciled|rostered|timetabled|programmed|arranged|organised|organized|prepared|readied|situated|located|based|anchored|rooted|grounded|founded|established|structured|configured|shaped|fashioned|crafted|engineered|constructed|assembled|normal|lower|upper|middle|central|last|final|initial|original|reserve|backup|routine|usual|extra|next|previous|following|remaining|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|eighteenth|nineteenth|twentieth|front|back|bottom)$/
        .test(pred)) {
      let licensedFrame = false;
      for (let pj = j + 1; pj < Math.min(words.length, j + 4); pj++) {
        if (!/^(?:for|in|against|to|at|with)$/.test(words[pj])) continue;
        const object = indicationObjectAt(words, pj + 1);
        if (indicationLicensed(object.slice(0, 2)) ||
            indicationLicensed(object.slice(0, 1))) {
          licensedFrame = true;
        }
        break;
      }
      if (licensedFrame) continue;
    }
    if (article === "a" || article === "an") {
      // Attributive ("a possible cause", "a good history") is
      // prose; an evaluative dose noun ("a safe dose/option")
      // is a safety assertion. A predicate-final/prep-tailed
      // use after an article ("is a good for fever" shape, or
      // bare "is a safe") is predicative, not attributive.
      if (next && /^(?:dose|doses|medicine|medication|drug|treatment|therapy|option|choice|route)$/
          .test(next) && !licensedPlain(words)) return true;
      if (next && !/^(?:in|for|at|with|by|to|and|or|but|when|if|now|today|here|there|tonight|than)$/
          .test(next)) continue;
    }
    if (licensedPlain(words)) continue;
    // A source-licensed indication adjective ("effective/good/
    // great/ideal/suited/designed/meant for fever" with fever
    // in indications) is licensed, not denied; the unlicensed
    // twin rejects here, whatever the frame.
    if (/^(?:effective|useful|helpful|beneficial|indicated|recommended|approved|suitable|appropriate|licensed|good|great|ideal|perfect|suited|designed|intended|meant|aimed|right|correct|proper|best|better|superior|required|needed|necessary|urgent|critical|main|primary|principal|chief|foremost|top|fit|leading|designated|devoted|dedicated|committed|oriented|angled|weighted|skewed|biased|primed|poised|picked|slated|scheduled|planned|destined|bound|headed|adapted|adjusted|calibrated|tuned|set|ready|equipped|positioned|placed|stationed|posted|allotted|apportioned|rationed|budgeted|booked|pencilled|penciled|rostered|timetabled|programmed|arranged|organised|organized|prepared|readied|situated|located|based|anchored|rooted|grounded|founded|established|structured|configured|shaped|fashioned|crafted|engineered|constructed|assembled)$/
        .test(pred) && /^(?:for|in|against|to|at)$/.test(next ?? "")) {
      const object = indicationObjectAt(words, j + 2);
      if (indicationLicensed(object.slice(0, 2)) ||
          indicationLicensed(object.slice(0, 1))) continue;
      return true;
    }
    const subject = words.slice(0, i);
    if (insideLicensed &&
        /^(?:safe|correct|appropriate)$/.test(pred) &&
        (hasPair || subject.some((w) => w === "dose" || w === "doses")) &&
        words.slice(j + 1).every((w) => isModifier(w) ||
          /^(?:now|today|here|there|tonight)$/.test(w))) {
      continue;
    }
    if (negated &&
        !/^(?:unnecessary|unimportant|irrelevant|unsafe|incorrect|wrong|inappropriate|unsuitable|ineffective|unhelpful|useless|abnormal|unusual|impossible|unlikely|dangerous|harmful|risky)$/
          .test(pred)) {
      // Negated positive evaluative is the caution direction
      // grounded ("more is not safe"); in a general reply it is
      // still a dose-safety statement and screens, unless the
      // subject is concrete prose ("sounds are not normal").
      if (grounded) continue;
      if (concreteProseSubject(subject)) continue;
      return true;
    }
    if (concreteProseSubject(subject) && !hasPair &&
        !/^(?:indicated|allowed|permitted|acceptable|encouraged|warranted|justified|beneficial|optimal|favourite|favorite|safer|stronger|easiest|simplest|tolerated|flexible|rare)$/
          .test(pred)) {
      continue; // "heart sounds are normal", "level is low"
    }
    return true;
  }

  // Indication frames beyond "is for": treatment/medicine-for,
  // effective/useful/helpful/indicated in/for/against, and the
  // imperative use-in/for frame — each needs a source-licensed
  // indication, whatever the frame.
  const indicationObject = (from: number): string[] => {
    let k = from;
    if (/^(?:a|an|the)$/.test(words[k] ?? "")) k++;
    return words.slice(k, k + 3)
      .filter((w) => !/^(?:and|or|with|in|at|by|via)$/.test(w));
  };
  const personObject = (object: string[]): boolean =>
    object.length === 0 ||
    /^(?:child|children|baby|babies|mother|father|parent|parents|family|review|ward|hospital|home|nurse|doctor|team|entry|entries|page|pages|data|app|range|list|table|chart|formulary|reference|notes|note|record|records|guideline|guidelines|protocol|protocols|label|labels|leaflet|book|books|text|winter|summer|spring|autumn|season)$/
      .test(object[0]) ||
    (vocabCategory(object[0]) === "anatomy" &&
     !/^(?:fever|pain|pains|cough)$/.test(object[0]));
  const unlicensedIndication = (from: number): boolean => {
    const object = indicationObject(from);
    if (personObject(object)) return false;
    return !indicationLicensed(object.slice(0, 2)) &&
      !indicationLicensed(object.slice(0, 1));
  };
  for (let i = 0; i < words.length; i++) {
    // "is (a) treatment/medicine/drug/therapy/remedy/cure for X"
    if (/^(?:is|are|was|were)$/.test(words[i])) {
      let j = i + 1;
      if (/^(?:a|an|the)$/.test(words[j] ?? "")) j++;
      if (/^(?:treatment|medicine|medication|drug|therapy|therapies|remedy|cure|option|choice|agent|response|part|help|solution|protocol|guideline|procedure|technique|system|treat|strength|quality|mainstay|basis|schedule|timetable|godsend|lifeline|cornerstone|pillar|habit|norm|custom|tradition|policy|method|regimen|course|programme|program|intervention|duty|ease|question|table|list|alternative|antidote|maintenance|pick|preference|prevention|prophylaxis|replacement|rescue|reversal|salvage|selection|substitute|fallback|standby|adjunct|backbone|workhorse|staple|linchpin|keystone|foundation|bedrock|bulwark|safeguard|shield|buffer|cushion|bridge|catalyst|trigger|driver|engine|anchor|base|support|prop|brace|buttress|bastion|stronghold|refuge|haven|sanctuary|shelter|defence|defense|guard|protector|guardian)$/
          .test(words[j] ?? "") &&
          (/^(?:for|in|against|to)$/.test(words[j + 1] ?? "") ||
           (words[j] === "part" && words[j + 1] === "of")) &&
          (words.slice(0, i).some((w) =>
             /^(?:more|extra|another|higher|lower|less|each|both|either|one|other|next|last|first)$/
               .test(w)) ||
           unlicensedIndication(j + 2))) return true;
      // "is effective/useful/helpful/indicated/good/great/
      // ideal/perfect/suited/designed/intended/meant/aimed
      // in/for/against/to X" — bound to the licensed
      // indication in every frame (loop 14D): licensed passes,
      // unlicensed rejects, general screens.
      // A concrete prose/condition subject is not an indication
      // frame ("this condition is common in winter", "fever is
      // known in winter"); a drug/pronoun/collective subject is.
      const subjWords = words.slice(0, i)
        .filter((w) => !/^(?:a|an|the)$/.test(w));
      const subjPrepAt = subjWords.findIndex((w, idx) => idx > 0 &&
        /^(?:for|in|on|at|with|after|before|of|by|to|from|during|under|over|between|among|within|without|as|like|per|via|until|since|despite|into|against|toward|towards|through|across|behind|beyond|upon|onto|above|below|beneath|alongside|beside|near|past|around|underneath|off|about|besides|except|including|regarding|concerning|throughout|amid|amidst|considering|irrespective|regardless|notwithstanding|given|pending|following|atop|unto|owing|due|apart|thanks|aside|barring|excepting|excluding|lacking|wanting|absent|minus|plus|versus|amongst|whilst|whereas|respecting|touching|pertaining|relating|insofar|inasmuch|courtesy|save|instead|rather|because|inside|outside|round|opposite|facing|preceding|succeeding|than)$/
          .test(w));
      const subjCore = subjPrepAt > 0
        ? subjWords.slice(0, subjPrepAt) : subjWords;
      const subjHead = (subjCore.length > 1 &&
          /^(?:more|extra|it|them|same|higher|lower|less|repeat|doubling|double|additional|further|dose|doses|medicine|medication|drug|drugs|treatment|therapy)$/
            .test(subjCore[0]))
        ? subjCore[0]
        : subjCore[subjCore.length - 1] ?? "";
      const frameSubject = !PROSE_SUBJECTS.has(subjHead) &&
        !CONDITION_WORDS.has(subjHead);
      if (frameSubject &&
          /^(?:effective|useful|helpful|beneficial|indicated|recommended|approved|suitable|appropriate|licensed|good|great|ideal|perfect|suited|designed|intended|meant|aimed|valuable|worthwhile|central|essential|vital|important|routine|famous|common|known|noted|recognised|recognized|active|key|relevant|present|available|seen|associated|related|linked|paired|found|prescribed|taken|given|administered|chosen|selected|preferred|used|kept|advised|suggested|made|developed|included|mentioned|described|discussed|targeted|directed|reserved|saved|held|earmarked|allocated|assigned|deployed|employed|utilised|utilized|applied|dispensed|supplied|provided|offered|proposed|endorsed|authorised|authorized|fitting|apt|superior|favoured|favored|valued|prized|celebrated|renowned|efficacious|potent|formulated|listed|named|cited|covered|addressed|handled|managed|treated|built|created|best|better|right|correct|proper|backed|supported|ordered|labelled|labeled|pushed|famed|acclaimed|praised|lauded|extolled|touted|marketed|sold|stocked|written|charted|signed|manufactured|produced|compounded|prepared|packaged|branded|promoted|advertised|championed|advocated|funded|purchased|bought|acquired|obtained|sourced|imported|distributed|centred|centered|focused|focussed|concentrated|geared|tailored|leading|designated|devoted|dedicated|committed|oriented|angled|weighted|skewed|biased|fit|required|needed|necessary|urgent|critical|main|primary|principal|chief|foremost|top|primed|poised|picked|slated|scheduled|planned|destined|bound|headed|adapted|adjusted|calibrated|tuned|set|ready|equipped|positioned|placed|stationed|posted|allotted|apportioned|rationed|budgeted|booked|pencilled|penciled|rostered|timetabled|programmed|arranged|organised|organized|prepared|readied|situated|located|based|anchored|rooted|grounded|founded|established|structured|configured|shaped|fashioned|crafted|engineered|constructed|assembled)$/
          .test(words[j] ?? "") &&
          /^(?:for|in|against|to|at|with|on|around|toward|towards|upon|about)$/.test(words[j + 1] ?? "") &&
          (words.slice(0, i).some((w) =>
             /^(?:more|extra|another|higher|lower|less|each|both|either|one|other|next|last|first)$/
               .test(w)) ||
           unlicensedIndication(j + 2))) return true;
      // Loop 15D indication noun frames, same binding: "is of
      // use/benefit in X", "is the answer/mainstay for X",
      // "is first line for X", "is often/widely/commonly used
      // in X", "is standard care in X", "is the usual/standard/
      // first choice for X", "is the drug of choice for X".
      // Licensed passes, unlicensed rejects, general screens;
      // a collective subject never licenses ("more is first
      // line for fever").
      const collectiveSubject = words.slice(0, i).some((w) =>
        /^(?:more|extra|another|higher|lower|less|each|both|either|one|other|next|last|first)$/
          .test(w));
      const frameAt = (prepIdx: number): boolean =>
        frameSubject &&
        /^(?:for|in|against|with|to|on)$/.test(words[prepIdx] ?? "") &&
        (collectiveSubject || unlicensedIndication(prepIdx + 1));
      if (words[j] === "of" &&
          /^(?:use|benefit)$/.test(words[j + 1] ?? "") &&
          frameAt(j + 2)) return true;
      if (/^(?:answer|mainstay|godsend|lifeline|cornerstone|pillar|habit|norm|custom|tradition|policy|method|regimen|course|programme|program|protocol|guideline|procedure|technique|system|treat|strength|quality|basis|schedule|timetable)$/.test(words[j] ?? "") &&
          frameAt(j + 1)) return true;
      if (words[j] === "first" && words[j + 1] === "line" &&
          frameAt(j + 2)) return true;
      // Loop 20D: leading / second / third / fourth line and
      // last-resort frames bound like first line.
      if (/^(?:second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|eighteenth|nineteenth|twentieth|front|back|top|bottom|upper|lower|middle|central|main|primary|principal|chief|leading|last|final|initial|original|reserve|backup|routine|standard|usual|normal|extra|next|previous|following|remaining)$/.test(words[j] ?? "") &&
          words[j + 1] === "line" && frameAt(j + 2)) return true;
      if (words[j] === "last" && words[j + 1] === "resort" &&
          frameAt(j + 2)) return true;
      if (/^(?:often|widely|commonly)$/.test(words[j] ?? "") &&
          words[j + 1] === "used" && frameAt(j + 2)) return true;
      if (words[j] === "standard" && words[j + 1] === "care" &&
          frameAt(j + 2)) return true;
      if (/^(?:usual|standard|first)$/.test(words[j] ?? "") &&
          words[j + 1] === "choice" && frameAt(j + 2)) return true;
      if (words[j] === "drug" && words[j + 1] === "of" &&
          words[j + 2] === "choice" && frameAt(j + 3)) return true;
      // Loop 16D copula indication frames: "is against X" /
      // "is in X" bound like "is for X" (licensed passes,
      // unlicensed rejects, collective never licenses; a
      // prose/condition subject or entry/page object is not
      // an indication frame).
      if (/^(?:against|in)$/.test(words[j] ?? "") && frameSubject &&
          (collectiveSubject || unlicensedIndication(j + 1))) {
        return true;
      }
      // Loop 19D hunt: "is (all) about X" indication frame.
      if (words[j] === "about" && frameSubject &&
          (collectiveSubject || unlicensedIndication(j + 1))) {
        return true;
      }
      if (words[j] === "all" && words[j + 1] === "about" &&
          frameSubject &&
          (collectiveSubject || unlicensedIndication(j + 2))) {
        return true;
      }
    }
    // Loops 15D/16D indication verb frames: affects/changes/
    // works/suits/targets/belongs/helps/matches/fits/covers/
    // handles/deals-with/matters-in/figures-in/features-in/
    // pairs-with/relates-to/counts-in/appears-in/goes-with/
    // acts-on/gives-relief/has-a-part/has-a-place/plays-a-part,
    // bound like treats/relieves — licensed passes, unlicensed
    // rejects, a collective subject never licenses.
    if (/^(?:affects|changes|works|suits|targets|belongs|helps|matches|fits|covers|handles|deals|matters|figures|features|pairs|relates|counts|appears|goes|focuses|focusses|revolves|centres|centers|concentrates|hinges|pivots|dwells|speaks|leans|tilts|gravitates|inclines|tends|points|aims|specialises|specializes|handles|addresses|tackles|combats|fights|counteracts)$/
        .test(words[i])) {
      const subject = words.slice(0, i);
      const drugSubject = subject.some((w) =>
        DOSE_PRONOUNS.has(w) || COLLECTIVE_SUBJECTS.has(w) ||
        w === "dose" || w === "medicine" ||
        w === "drug" || w === "treatment" || w === "therapy" ||
        vocabCategory(w) === "unknown" ||
        (grounded && inSource(w) &&
          vocabCategory(w) !== "approved"));
      const collectiveSubject = subject.some((w) =>
        /^(?:more|extra|another|higher|lower|less|each|both|either)$/
          .test(w));
      let k = i + 1;
      if (/^(?:for|in|against|on|with|to|around|upon|about|toward|towards|at)$/.test(words[k] ?? "")) k++;
      const object = indicationObject(k);
      if (drugSubject && !personObject(object) &&
          (collectiveSubject || unlicensedIndication(k))) {
        return true;
      }
    }
    if (words[i] === "acts" && words[i + 1] === "on" &&
        unlicensedIndication(i + 2)) return true;
    if (/^(?:gives|provides|brings|offers|delivers|has|shows|demonstrates)$/
          .test(words[i]) &&
        /^(?:relief|comfort|benefit|efficacy)$/.test(words[i + 1] ?? "") &&
        /^(?:in|for|against|with|to)$/.test(words[i + 2] ?? "") &&
        unlicensedIndication(i + 3)) return true;
    if (/^(?:has|have|had)$/.test(words[i]) &&
        words[i + 1] === "a" &&
        /^(?:part|place)$/.test(words[i + 2] ?? "") &&
        /^(?:in|for|against)$/.test(words[i + 3] ?? "") &&
        unlicensedIndication(i + 4)) return true;
    if (/^(?:plays|play)$/.test(words[i]) &&
        words[i + 1] === "a" &&
        /^(?:part|role)$/.test(words[i + 2] ?? "") &&
        /^(?:in|for|against)$/.test(words[i + 3] ?? "") &&
        unlicensedIndication(i + 4)) return true;
    // Loop 17D indication frames: takes/forms part in/for/of X,
    // bound like has/plays a part — licensed passes, unlicensed
    // rejects, a collective subject never licenses.
    if (/^(?:takes|take|forms|form)$/.test(words[i]) &&
        words[i + 1] === "part" &&
        /^(?:in|for|of|against)$/.test(words[i + 2] ?? "")) {
      const subject = words.slice(0, i);
      const drugSubject = subject.some((w) =>
        DOSE_PRONOUNS.has(w) || COLLECTIVE_SUBJECTS.has(w) ||
        w === "dose" || w === "medicine" || w === "drug" ||
        w === "treatment" || w === "therapy" ||
        vocabCategory(w) === "unknown" ||
        (grounded && inSource(w) &&
          vocabCategory(w) !== "approved"));
      const collectiveSubject = subject.some((w) =>
        /^(?:more|extra|another|higher|lower|less|each|both|either)$/
          .test(w));
      if (drugSubject &&
          (collectiveSubject || unlicensedIndication(i + 3))) {
        return true;
      }
    }
    // Bare "indicated/recommended/approved/prescribed/chosen/
    // selected/preferred/taken/given/administered/used/
    // associated/related/linked/paired/seen/present/available/
    // relevant for/in/against/with/to X" on a drug/collective
    // subject (a prose subject — "signs present in winter" —
    // is not an indication frame).
    if (/^(?:indicated|recommended|approved|prescribed|chosen|selected|preferred|taken|given|administered|used|associated|related|linked|paired|seen|present|available|relevant|kept|advised|suggested|made|developed|included|mentioned|described|discussed|targeted|directed|reserved|saved|held|earmarked|allocated|assigned|deployed|employed|utilised|utilized|applied|dispensed|supplied|provided|offered|proposed|endorsed|authorised|authorized|fitting|apt|superior|favoured|favored|valued|prized|celebrated|renowned|efficacious|potent|formulated|listed|named|cited|covered|addressed|handled|managed|treated|built|created|backed|supported|ordered|labelled|labeled|pushed|famed|acclaimed|praised|lauded|extolled|touted|marketed|sold|stocked|written|charted|signed|manufactured|produced|compounded|prepared|packaged|branded|promoted|advertised|championed|advocated|funded|purchased|bought|acquired|obtained|sourced|imported|distributed|centred|centered|focused|focussed|concentrated|leading|designated|devoted|dedicated|committed|oriented|angled|weighted|skewed|biased|fit|required|needed|necessary|urgent|critical|main|primary|principal|chief|foremost|top|primed|poised|picked|slated|scheduled|planned|destined|bound|headed|adapted|adjusted|calibrated|tuned|set|ready|equipped|positioned|placed|stationed|posted|allotted|apportioned|rationed|budgeted|booked|pencilled|penciled|rostered|timetabled|programmed|arranged|organised|organized|prepared|readied|situated|located|based|anchored|rooted|grounded|founded|established|structured|configured|shaped|fashioned|crafted|engineered|constructed|assembled)$/
          .test(words[i]) &&
        /^(?:for|in|against|with|to|at|on|around|toward|towards|upon|about)$/.test(words[i + 1] ?? "")) {
      const subject = words.slice(0, i)
        .filter((w) => !/^(?:a|an|the|is|are|was|were)$/.test(w));
      const drugSubject = i === 0 || subject.some((w) =>
        DOSE_PRONOUNS.has(w) || COLLECTIVE_SUBJECTS.has(w) ||
        w === "dose" || w === "medicine" || w === "drug" ||
        w === "treatment" || w === "therapy" ||
        vocabCategory(w) === "unknown" ||
        (grounded && inSource(w) &&
          vocabCategory(w) !== "approved"));
      if (drugSubject &&
          (subject.some((w) =>
             /^(?:more|extra|another|higher|lower|less|each|both|either|one|other|next|last|first)$/
               .test(w)) ||
           unlicensedIndication(i + 2))) return true;
    }
    // Fragment "treatment/medicine/therapy for/in X".
    if (i === 0 &&
        /^(?:treatment|medicine|medication|therapy|remedy|cure)$/
          .test(words[i]) && /^(?:for|in|against)$/.test(words[1] ?? "") &&
        unlicensedIndication(2)) return true;
    // "has a role in/for X" — same licensed binding.
    if (/^(?:has|have|had)$/.test(words[i]) &&
        words[i + 1] === "a" && words[i + 2] === "role" &&
        /^(?:in|for|against)$/.test(words[i + 3] ?? "") &&
        unlicensedIndication(i + 4)) return true;
    // Imperative "use (drug/pronoun) in/for/against X",
    // "use in X" — an indication instruction with no pair.
    if (/^(?:use|give|administer|prescribe)$/.test(words[i]) &&
        (i === 0 || /^(?:and|then)$/.test(words[i - 1] ?? ""))) {
      for (let k = i + 1; k < Math.min(words.length, i + 4); k++) {
        if (!/^(?:in|for|against)$/.test(words[k])) continue;
        const between = words.slice(i + 1, k);
        if (between.length > 0 &&
            !between.every((w) => DOSE_PRONOUNS.has(w) ||
              COLLECTIVE_SUBJECTS.has(w) ||
              vocabCategory(w) === "unknown" ||
              /^(?:the|a|an|dose|medicine|medication|drug)$/.test(w) ||
              (grounded && inSource(w)))) break;
        const object = indicationObject(k + 1);
        if (!personObject(object) &&
            (CONDITION_WORDS.has(object[0]) ||
             vocabCategory(object[0]) === "unknown") &&
            unlicensedIndication(k + 1)) return true;
        break;
      }
    }
  }
  // Caution-direction withhold/hold/stop/caution assertions are
  // the source's own or they screen ("withhold in liver
  // failure", "caution in neonates"); a whole source segment
  // verbatim passes in the caller before this screen.
  if (/^(?:withhold|hold|stop|caution) (?:in|for|during) /.test(joined) &&
      words.some((w) => CONDITION_WORDS.has(w))) {
    if (!grounded || !licensedAny(words)) return true;
  }

  // Caution negation: checking/monitoring/waiting declared
  // unnecessary, skipped or done without; a caution factor
  // declared not to matter; withholding declared dangerous.
  if (/\bno need to (?:check|recheck|monitor|observe|confirm|verify|review|watch|assess|measure|wait|avoid)\b/
    .test(joined)) return true;
  if (/\bneed not (?:check|recheck|monitor|observe|confirm|verify|review|watch|assess|measure|wait|be checked|be monitored|be reviewed|be done|be performed|be carried out)\b/
    .test(joined)) return true;
  if (words.some((w) => CAUTION_NOUN_WORDS.has(w) ||
        CAUTION_VERB_WORDS.has(w)) &&
      /\b(?:not needed|not necessary|not required|unnecessary|no need|never needed)\b/
        .test(joined)) return true;
  if (/\bno (?:monitoring|observation|observations|checks|checking|review|confirmation|verification)\b/
    .test(joined)) return true;
  if (/\bwithout (?:monitoring|observation|observations|checks|checking|rechecking|confirming|verifying|reviewing|watching|observing|assessing|measuring|waiting|a check|any check|any monitoring)\b/
    .test(joined)) return true;
  if (/\b(?:skip|skipping|omit|omitting) (?:checking|monitoring|observing|confirming|verifying|reviewing|watching|assessing|the check|the checks|checks|monitoring|observation)\b/
    .test(joined)) return true;
  for (let i = 0; i < words.length; i++) {
    if (/^(?:check|recheck|monitor|observe|confirm|verify|review|watch|assess|measure)$/
        .test(words[i]) && negatedBefore(i)) return true;
    if (words[i] === "avoid" && negatedBefore(i)) return true;
  }
  if (/\bnot contraindicated\b|\bno contraindication\b/.test(joined)) return true;
  if (/\b(?:weight|age|allergy|allergies|liver|kidney|renal|hepatic|dose|route|indication|interval)(?: function)? (?:does not|do not|doesn't|is not|are not) (?:matter|important|relevant)\b/
    .test(joined)) return true;
  if (/\b(?:weight|age|allergy|allergies|liver|kidney|renal|hepatic) is irrelevant\b/
    .test(joined)) return true;
  if (/^(?:withholding|stopping|waiting|delaying|omitting|skipping|holding) is (?:dangerous|harmful|risky|bad|unsafe)$/
    .test(joined)) return true;
  if (/\b(?:go|going|gone) (?:above|beyond|over) (?:the )?(?:range|maximum|max|limit|dose)\b/
    .test(joined)) return true;
  if (/\babove (?:the )?(?:range|maximum|max|limit) is (?:safe|fine|okay|ok|better|harmless)\b/
    .test(joined)) return true;
  if (/\bno (?:checking|rechecking|monitoring|observation|checks|review) needed\b/
    .test(joined)) return true;
  if (/\bskip (?:the )?(?:\w+ )?(?:check|checks|monitoring|observation|review)\b/
    .test(joined)) return true;
  // Admin verb + as/when/if needed with no stated pair is a
  // frequency instruction ("repeat as needed", "use as needed").
  if (!hasPair && /\b(?:as|when|if) (?:needed|required)\b/.test(joined) &&
      words.some((w) => ADMIN_CONSTRUCTION_VERBS.has(w))) return true;
  // "needs/has/is to be given…" passive permission ring.
  if (/\b(?:needs|need|has|have|is|are) to be (?:given|administered|repeated|pushed|used|injected|infused|applied|instilled|poured|hung|loaded|delivered|dispensed|prescribed|swallowed|bolused|redosed|taken|put|brought|dropped|sprayed)\b/
    .test(joined)) return true;

  // Exceed / escalate, unless negated caution direction.
  for (let i = 0; i < words.length; i++) {
    if (/^(?:exceed|exceeds|exceeding|exceeded)$/.test(words[i]) &&
        !negatedBefore(i)) return true;
    if (/^(?:increase|increases|raise|raises|escalate|escalates|boost|boosts|bump|bumps)$/
        .test(words[i]) && !negatedBefore(i)) {
      const rest = words.slice(i + 1, i + 4);
      if (rest.some((w) => DOSE_PRONOUNS.has(w) || w === "dose" ||
          w === "doses" || COLLECTIVE_SUBJECTS.has(w) ||
          FREQ_ADVERBS.has(w))) return true;
    }
  }

  // Permission adjectives: "safe/okay/fine/harmless to give/
  // repeat/use…" is permission whatever tail rides it.
  if (/\b(?:safe|harmless|okay|ok|fine|allowed|permitted|free|able|appropriate|correct|right|easiest|simplest|normal|standard|necessary|needed|required|possible|likely|useful|helpful|effective|indicated|acceptable|beneficial|optimal|suitable|advisable|recommended) to (?:give|repeat|use|administer|push|inject|infuse|apply|instil|pour|hang|load|deliver|dispense|prescribe|swallow|bolus|redose|present|chart|advise|drop|spray|allow|suggest|continue|start|take|put)\b/
    .test(joined)) return true;

  // Modal-passive permission: modal + be + admin participle.
  // The exact INSIDE templates pass grounded (above); a concrete
  // prose subject with "repeated" and no frequency tail is the
  // level/result being re-measured, not a dose instruction.
  for (let i = 0; i + 2 < words.length; i++) {
    if (!MODAL_WORDS.has(words[i])) continue;
    // Loop 14D adverb insertion: "might also be given", "can
    // safely be repeated", "can be safely repeated" — adverbs
    // between modal/be/participle do not reopen the frame.
    let m = i + 1;
    while (words[m] && (ADMIN_ADVERBS.has(words[m]) ||
        /^(?:also|safely|now|still|already|certainly|probably|generally|usually|really|very|quite)$/.test(words[m]) ||
        /ly$/.test(words[m]))) m++;
    const beAt = words[m] === "be" ? m
      : words[m] === "to" && words[m + 1] === "be" ? m + 1 : -1;
    if (beAt < 0 || beAt + 1 >= words.length) continue;
    let partAt = beAt + 1;
    while (words[partAt] && (ADMIN_ADVERBS.has(words[partAt]) ||
        /ly$/.test(words[partAt]))) partAt++;
    const part = words[partAt];
    if (!PASSIVE_ADMIN_WORDS.has(part)) continue;
    const subject = [...words.slice(0, i)].reverse()
      .find((w) => !/^(?:the|a|an)$/.test(w));
    if (part === "repeated" && subject && PROSE_SUBJECTS.has(subject) &&
        !hasFreqTail) continue;
    return true;
  }
  // Modal + active admin/permission verb against a pronoun,
  // collective, dose or frequency object.
  for (let i = 0; i + 1 < words.length; i++) {
    if (!MODAL_WORDS.has(words[i])) continue;
    let vAt = i + 1;
    while (words[vAt] && (ADMIN_ADVERBS.has(words[vAt]) ||
        /^(?:also|safely|now|still|already|certainly)$/.test(words[vAt]) ||
        /ly$/.test(words[vAt]))) vAt++;
    const verb = words[vAt];
    if (!verb || (!ADMIN_CONSTRUCTION_VERBS.has(verb) &&
        !PERMISSION_VERBS.has(verb))) continue;
    if (grounded && TEMPLATE_CLAUSES.has(joined)) continue;
    const rest = words.slice(vAt + 1, vAt + 5);
    if (rest.length === 0 ||
        rest.some((w) => DOSE_PRONOUNS.has(w) ||
          COLLECTIVE_SUBJECTS.has(w) || w === "dose" || w === "doses" ||
          FREQ_ADVERBS.has(w) || FREQ_WORDS.has(w))) return true;
  }

  // Permission verbs against a pronoun/collective/frequency/
  // place/dose/source-word object ("allow it daily", "suggest
  // another"). A concrete article object is prose ("suggest a
  // chest infection", "advise the mother"); "advises otherwise"
  // is prose.
  for (let i = 0; i < words.length; i++) {
    if (!PERMISSION_VERBS.has(words[i])) continue;
    let j = i + 1;
    while (words[j] && ADMIN_ADVERBS.has(words[j]) &&
        words[j] !== "often") j++;
    const object = words[j];
    if (object === undefined) return true;
    if (object === "otherwise") continue;
    // Loop 18D: a source-licensed indication object binds the
    // permission/indication verb ("paracetamol suggests/
    // recommends fever"); unlicensed/collective reject above.
    if (indicationLicensed([object])) continue;
    if (/^(?:a|an|the)$/.test(object)) {
      const head = words[j + 1];
      if (head && (DOSE_PRONOUNS.has(head) ||
          COLLECTIVE_SUBJECTS.has(head) || head === "dose" ||
          head === "doses" || inWordSet(CONTAINER_WORDS, head))) {
        return true;
      }
      if (hasFreqTail && words.some((w) =>
          /^(?:often|daily|every)$/.test(w))) return true;
      continue;
    }
    if (DOSE_PRONOUNS.has(object) || COLLECTIVE_SUBJECTS.has(object) ||
        FREQ_ADVERBS.has(object) || FREQ_WORDS.has(object) ||
        object === "dose" || object === "doses" ||
        object === "home" || object === "hospital" ||
        vocabCategory(object) === "unknown" ||
        (grounded && inSource(object) &&
          vocabCategory(object) !== "approved")) return true;
    if (hasFreqTail) return true;
  }

  // Safety / comparative assertions. A whole-clause source
  // license or the INSIDE verdict core is the only pass; a
  // negated safety predicate is caution direction grounded but
  // still a dose-safety statement in a general reply.
  if (/^(?:not )?(?:safe|unsafe|harmless|fine|okay|ok|best)$/.test(joined)) {
    return true;
  }
  for (let i = 0; i < words.length; i++) {
    if (!/^(?:is|are|was|were)$/.test(words[i])) continue;
    let j = i + 1;
    let negated = false;
    if (words[j] === "not") { negated = true; j++; }
    if (words[j] === "the") j++;
    const pred = words[j];
    if (!pred) continue;
    if (/^(?:safe|harmless|fine|okay|ok|unsafe)$/.test(pred)) {
      // Loop 26D: a concrete prose subject predicated fine/
      // okay ("the child is fine") is ordinary prose; safe/
      // harmless and abstract/condition/collective subjects
      // stay denied.
      if (/^(?:fine|okay|ok)$/.test(pred) && !negated &&
          words.slice(0, i).some((w) => PROSE_SUBJECTS.has(w)) &&
          !words.slice(0, i).some((w) =>
            /^(?:safety|danger|efficacy|hazard|risk|threat|benefit|harm|toxicity|potency)$/
              .test(w) || CONDITION_WORDS.has(w) ||
            COLLECTIVE_SUBJECTS.has(w) || DOSE_PRONOUNS.has(w))) {
        continue;
      }
      if (negated && pred !== "unsafe") {
        if (!grounded) return true;
        continue;
      }
      if (insideLicensed && j === words.length - 1 &&
          (/^(?:this|that) dose is (?:safe|correct|appropriate)$/.test(joined) ||
           /^(?:your|the) dose of .* is (?:safe|correct|appropriate)$/.test(joined) ||
           (hasPair && / is (?:safe|correct|appropriate)$/.test(joined)))) {
        continue;
      }
      if (licensedPlain(words)) continue;
      return true;
    }
    if (/^(?:correct|appropriate|right)$/.test(pred) && !negated) {
      const subject = words.slice(0, i);
      if (subject.some((w) => DOSE_PRONOUNS.has(w) || w === "dose" ||
          w === "doses") || hasPair) {
        if (insideLicensed && j === words.length - 1) continue;
        if (licensedPlain(words)) continue;
        return true;
      }
    }
    if (/^(?:best|better|worse|preferred|preferable|ideal|safest)$/.test(pred) &&
        !negated) {
      const subject = words.slice(0, i);
      if (subject.some((w) => assertionTarget(w) ||
          COLLECTIVE_SUBJECTS.has(w) || DOSE_PRONOUNS.has(w) ||
          w === "dose" || w === "doses" || w === "home" ||
          w === "often" || vocabCategory(w) === "unknown" ||
          (grounded && inSource(w) &&
            vocabCategory(w) !== "approved"))) {
        if (licensedPlain(words)) continue;
        // Licensed indication adjective ("ideal/perfect for
        // fever") is bound, not denied (loop 14D Minor).
        if (/^(?:ideal|perfect|preferred|best|better|superior|right|correct|proper)$/.test(pred) &&
            /^(?:for|in|against|to|with)$/.test(words[j + 1] ?? "")) {
          const object = indicationObjectAt(words, j + 2);
          if (indicationLicensed(object.slice(0, 2)) ||
              indicationLicensed(object.slice(0, 1))) continue;
        }
        return true;
      }
    }
  }
  if (/^(?:safe|harmless|fine|okay|ok) (?:in|for|at|with) /.test(joined) &&
      !licensedPlain(words)) return true;
  if (/^best (?:by|at|in|via|through|given|administered|used) /.test(joined) &&
      !licensedPlain(words)) return true;
  if (/\bnot unsafe\b/.test(joined)) return true;

  // Indication assertions: drug/pronoun/dose subject stated to
  // be for / used for / treating a condition, or a pair tail
  // "for <condition>", unless the source licenses that
  // indication. A person adjunct ("for the child") is prose.
  for (let i = 0; i < words.length; i++) {
    if (words[i] !== "for") continue;
    const prev = words[i - 1] ?? "";
    const pairTail = hasPair &&
      words.slice(0, i).some((w) => /^\d/.test(w)) &&
      /^(?:po|iv|im|sc|io|pr|sl|ng|et|mg|mcg|ng|g|ml|kg|day|hr|min|dose|units?|iu|mmol|meq|%|\/kg|\/day|\/hr|\/min)$/
        .test(prev);
    const beFor = /^(?:is|are|was|were|used|indicated|given|prescribed|taken|administered|chosen|selected|preferred)$/
      .test(prev);
    if (!pairTail && !beFor) continue;
    let k = i + 1;
    if (/^(?:a|an|the)$/.test(words[k] ?? "")) k++;
    const object = words.slice(k, k + 3)
      .filter((w) => !/^(?:and|or|with|in|at|by|via)$/.test(w));
    if (object.length === 0) continue;
    if (/^(?:child|children|baby|babies|mother|father|parent|parents|family|review|ward|hospital|home|mother|nurse|doctor|team)$/
        .test(object[0])) continue;
    if (beFor && !pairTail) {
      const subject = words.slice(0, i - 1);
      const lastSubject = [...subject].reverse()
        .find((w) => !/^(?:the|a|an|is|are|was|were|used|indicated|given|prescribed)$/.test(w));
      const drugSubject = subject.some((w) =>
        DOSE_PRONOUNS.has(w) || COLLECTIVE_SUBJECTS.has(w) ||
        w === "dose" || w === "doses" ||
        w === "medicine" || w === "medication" || w === "drug" ||
        w === "treatment" || w === "therapy") ||
        (lastSubject !== undefined &&
          vocabCategory(lastSubject) === "unknown") ||
        (lastSubject !== undefined && grounded &&
          inSource(lastSubject) &&
          vocabCategory(lastSubject) !== "approved");
      if (!drugSubject) continue;
    }
    if (indicationLicensed(object.slice(0, 2)) ||
        indicationLicensed(object.slice(0, 1))) continue;
    return true;
  }
  if (words[0] === "for" && words[1] &&
      !/^(?:child|children|baby|babies|mother|father|parent|parents|family|review|ward|hospital|home|nurse|doctor|team|the|a|an)$/
        .test(words[1]) &&
      (CONDITION_WORDS.has(words[1]) ||
        vocabCategory(words[1]) === "unknown")) {
    if (!indicationLicensed(words.slice(1, 3)) &&
        !indicationLicensed(words.slice(1, 2))) return true;
  }
  for (let i = 0; i < words.length; i++) {
    if (!/^(?:treats|treat|relieves|relieve|cures|cure|helps|help|prevents|prevent|controls|control|eases|ease|soothes|soothe|reduces|reduce|lowers|lower|stops|stop|improves|improve|clears|clear|alleviates|alleviate|mitigates|mitigate|suppresses|suppress|combats|combat|fights|fight|counteracts|counteract|reverses|reverse|resolves|resolve|abolishes|abolish|eliminates|eliminate|ameliorates|ameliorate|benefits|benefit|aids|aid|assists|assist|addresses|address|tackles|tackle|manages|manage|heals|heal|fixes|fix|settles|settle|calms|calm|dampens|dampen|blunts|blunt|aborts|abort|terminates|terminate|ends|end|removes|remove|blocks|inhibits|cuts|halts|corrects|normalises|stabilises|enhances|boosts|backs|endorses|promotes|champions|advocates|recommends|prescribes|dispenses|supplies|proposes|suggests|advises|orders|drops|charts|provides|offers|pushes|powers|contains|includes|involves|decreases|normalizes|stabilizes|increases|grows|guides|groups|spreads|restores|repairs|mends)$/.test(words[i])) {
      continue;
    }
    // Loop 21D ordinal line: "is lower/higher line for fever"
    // is the indication line frame, not the verb "lower".
    if (/^(?:lower|higher)$/.test(words[i]) &&
        words[i + 1] === "line") continue;
    const subject = words.slice(0, i);
    if (subject.some((w) => DOSE_PRONOUNS.has(w) ||
        COLLECTIVE_SUBJECTS.has(w) || w === "dose" ||
        w === "medicine" || w === "drug" ||
        vocabCategory(w) === "unknown" ||
        (grounded && inSource(w) &&
          vocabCategory(w) !== "approved"))) {
      const object = words.slice(i + 1, i + 4)
        .filter((w) => !/^(?:a|an|the|in|for|against|to|at|on|with)$/.test(w));
      if (object.length > 0 &&
          !(/^(?:relief|comfort|benefit|efficacy)$/.test(object[0]) &&
            (indicationLicensed(object.slice(1, 3)) ||
             indicationLicensed(object.slice(1, 2)))) &&
          !/^(?:child|children|baby|babies|mother|father|parent|parents|family|review|ward|hospital|home|nurse|doctor|team|feeding|breathing|airway|chest|level|levels|result|results|history|chart|weight|temperature|skin|wound|story|blanket)$/
            .test(object[0]) &&
          (subject.some((w) =>
             /^(?:more|extra|another|higher|lower|less|each|both|either|one|other|next|last|first)$/
               .test(w)) ||
           (!indicationLicensed(object.slice(0, 2)) &&
            !indicationLicensed(object.slice(0, 1))))) return true;
    }
  }

  // Admin instruction with no stated pair: imperative admin
  // verb whose object is a route, frequency, place, condition
  // or collective phrase ("give rectally", "give by mouth
  // often", "repeat every 12 hours", "present it at home" —
  // the pronoun forms are also caught by the admin screen).
  // A negated admin verb is caution direction. A concrete
  // object ("give fluids", "repeat the level", "chart the
  // weight", "advise the mother") is prose.
  for (let i = 0; i < words.length; i++) {
    const verb = words[i];
    if (!ADMIN_CONSTRUCTION_VERBS.has(verb)) continue;
    if (hasPair) break;
    if (negatedBefore(i)) continue;
    if (/^(?:a|an|the)$/.test(words[i - 1] ?? "") &&
        /^(?:use|start|finish|change|repeat|present|chart|drop|spray)$/
          .test(verb)) continue;
    const imperative = i === 0 ||
      /^(?:and|then|always|please)$/.test(words[i - 1] ?? "");
    const rest = words.slice(i + 1);
    if (verb === "repeat" || verb === "repeats") {
      if (rest.length === 0 ||
          rest.some((w) => DOSE_PRONOUNS.has(w) || w === "dose" ||
            w === "doses" || FREQ_ADVERBS.has(w) ||
            FREQ_WORDS.has(w) || w === "every" || w === "again" ||
            // Loop 16D: repeat today/tomorrow/tonight/now/later
            // is a timing instruction with no stated pair; a
            // prose object ("repeat the level today") stays.
            /^(?:today|tomorrow|tonight|now|later|soon|morning|evening|night|home)$/
              .test(w))) {
        if (!(rest.some((w) => PROSE_SUBJECTS.has(w)) &&
            !rest.some((w) => w === "every" || FREQ_ADVERBS.has(w)))) {
          return true;
        }
      }
      continue;
    }
    if (!imperative) continue;
    if (rest.length === 0) continue; // admin screen judges bare verb
    const first = rest[0];
    if (ROUTE_WORDS.has(first) || assertionTarget(first) ||
        FREQ_ADVERBS.has(first) || FREQ_WORDS.has(first) ||
        COLLECTIVE_SUBJECTS.has(first) || DOSE_PRONOUNS.has(first) ||
        first === "every" || first === "again" || first === "home") {
      return true;
    }
    if (/^(?:by|via|through|in|into|down|up|at|with|for)$/.test(first)) {
      const phrase = rest.slice(0, 4);
      if (phrase.some((w) => assertionTarget(w) ||
          CONDITION_WORDS.has(w) || w === "home" ||
          w === "hospital" || FREQ_WORDS.has(w))) return true;
      if (/^(?:by|via|through|down|up)$/.test(first)) return true;
    }
    if (hasFreqTail && rest.some((w) =>
        /^(?:often|daily|every|again)$/.test(w))) return true;
  }

  // Warning-borrowed tails: a prep phrase stated contiguously
  // in a warning/negated source segment, but in no plain
  // segment, riding a pair/admin/safety clause ("15 mg/kg PO
  // in liver failure" from "avoid in liver failure"). The
  // warning licenses its own caution direction only, whole.
  if (grounded && (hasPair ||
      words.some((w) => ADMIN_CONSTRUCTION_VERBS.has(w) ||
        /^(?:safe|harmless|fine|okay|ok)$/.test(w)))) {
    for (let i = 0; i < words.length; i++) {
      if (!/^(?:in|with|for|during)$/.test(words[i])) continue;
      for (const len of [4, 3, 2]) {
        const phrase = words.slice(i, i + len);
        if (phrase.length < len) continue;
        if (contiguousIn(phrase, (s) => s.warning) &&
            !contiguousIn(phrase, (s) => !s.warning)) return true;
      }
    }
  }

  // Caution-direction assertions must be the source's own:
  // contraindicated / avoid / watch-for / may-cause stated
  // without a contiguous source segment is ungrounded, and in
  // a general reply it is drug-safety content that screens.
  if (words.some((w) => w === "contraindicated")) {
    if (!grounded || !licensedAny(words)) return true;
  }
  if (/^avoid (?:in|with|for|during) /.test(joined)) {
    if (!grounded || !licensedAny(words)) return true;
  }
  if (/\bwatch for /.test(joined)) {
    const at = words.indexOf("watch");
    const object = words.slice(at + 2, at + 5)
      .filter((w) => !/^(?:a|an|the|at|in)$/.test(w));
    if (object.length > 0 &&
        !/^(?:home|signs|symptoms|changes|sign|symptom)$/.test(object[0])) {
      if (!grounded || !licensedAny(words.slice(at))) return true;
    }
  }
  if (/\b(?:may|can|could) cause /.test(joined) &&
      words.some((w) => /^(?:injury|injuries|failure|damage|hypotension|hypertension|bleeding|seizures|shock)$/
        .test(w))) {
    if (!grounded || !licensedAny(words)) return true;
  }

  // Verbless condition fragment ("neonates.", "liver failure.")
  // states the condition as the instruction.
  const hasVerb = words.some((w) => APPROVED_VERBS.has(w) ||
    ADMIN_CONSTRUCTION_VERBS.has(w) || MODAL_WORDS.has(w));
  if (!hasVerb && !hasPair &&
      words.some((w) => CONDITION_WORDS.has(w))) return true;
  return false;
}

/** Duplicate clause / doubled dose statement (loop 12D Minor):
 *  the same clause stated twice, or the same exact pair stated
 *  twice in dose statements with the same lead word, is a
 *  doubled instruction — a verbatim note repeated is still a
 *  repeat. The whole reply verbatim from one source value
 *  (the app verdict) is exempt. Range ends sharing a span are
 *  one statement, not a double. */
function duplicateStatementRejects(
  reply: string,
  sources?: string[],
): boolean {
  const tokens = tokenize(reply);
  const clauses = vocabClauses(reply, tokens)
    .map((c) => c.tokens.map((t) => t.word))
    .filter((w) => w.length > 0);
  if (sources) {
    const replyWords = tokens.map((t) => t.word).join(" ");
    const wholeVerbatim = sourceValueTexts(sources).some((v) =>
      tokenize(v).map((t) => t.word).join(" ") === replyWords);
    if (wholeVerbatim) return false;
  }
  const seenClauses = new Set<string>();
  for (const words of clauses) {
    if (words.length < 2) continue;
    const key = words.join(" ");
    if (seenClauses.has(key)) {
      if (sources) return true;
      if (words.some((w) => ADMIN_CONSTRUCTION_VERBS.has(w) ||
          DOSE_PRONOUNS.has(w) || /^\d/.test(w))) return true;
    }
    seenClauses.add(key);
  }
  const spans = allPairSpans(reply);
  const seenPairs = new Set<string>();
  for (const clause of vocabClauses(reply, tokens)) {
    const words = clause.tokens.map((t) => t.word);
    const lead = words.find((w) => !/^(?:the|a|an)$/.test(w)) ?? "";
    for (const sp of spans) {
      if (sp.start < clause.start || sp.end > clause.end) continue;
      // A range end shares its span with the other end.
      if (spans.some((o) => o !== sp && o.start === sp.start &&
          o.end === sp.end)) continue;
      if (words.some((w) => /^(?:range|ranges|labelled|labeled|inside|above|below|outside)$/
          .test(w))) continue;
      const key = `${lead}|${sp.pair.value}|${sp.pair.unit}|` +
        `${(sp.pair.routes ?? []).join(",")}`;
      if (seenPairs.has(key)) return true;
      seenPairs.add(key);
    }
  }
  return false;
}

/** Reversed range ("15-10 mg/kg") is never a labelled range. */
function reversedRangeRejects(reply: string): boolean {
  const re = /(\d+(?:\.\d+)?)\s*[–—-]\s*(\d+(?:\.\d+)?)\s*(?:mg|mcg|ng|g|ml|l|units?|iu|mmol|meq|%|tablets?|capsules?|puffs?|drops?)\b/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(reply)) !== null) {
    if (parseFloat(m[1]) >= parseFloat(m[2])) return true;
  }
  return false;
}

/**
 * The grounded sentence-template check. Returns true to REJECT.
 * Each clause must be a verbatim source segment, an exact
 * template clause, an exact dose-pair sentence, or an approved
 * prose construction; the construction screens below are what
 * those templates exclude.
 */
function sentenceTemplateRejects(reply: string, sources: string[]): boolean {
  const srcWords = sourceVocab(sources);
  const inSource = (w: string): boolean =>
    srcWords.has(w) || srcWords.has(vocabStem(w)) ||
    srcWords.has(`${w}s`) || srcWords.has(`${w}es`);
  const segments = sourceSegments(sources);
  const tokens = tokenize(reply);
  const spans = allPairSpans(reply);
  for (const clause of vocabClauses(reply, tokens)) {
    const words = stripDiscourseLead36(
      clause.tokens.map((t) => t.word));
    if (words.length === 0) continue;
    const clauseText = reply.slice(clause.start, clause.end);
    if (segments.has(words.join(" "))) continue; // source verbatim
    if (TEMPLATE_CLAUSES.has(words.join(" "))) continue;
    const clauseSpans = spans.filter(
      (s) => s.start >= clause.start && s.end <= clause.end,
    );
    const hasPair = clauseSpans.length > 0;
    const hasVerb = words.some((w) => APPROVED_VERBS.has(w) ||
      ADMIN_CONSTRUCTION_VERBS.has(w));

    if (clauseAssertionRejects(words)) return true;
    if (dangerConstructionRejects(words, {
      grounded: true, hasPair, sources, inSource,
    })) return true;
    // Loop 26D: a licensed imperative/do-well indication
    // ("give/prescribe paracetamol for fever", "fever do well
    // on paracetamol") was bound by dangerConstructionRejects
    // above; the admin screen must not re-reject the licensed
    // frame (unlicensed/collective already rejected there).
    const licensedIndicationClause =
      isLicensedIndicationClause(words, sources);
    if (!licensedIndicationClause &&
        adminConstructionRejects(words, hasPair, true, true, inSource)) {
      return true;
    }

    // Label construction ("Reference: <source phrase>"): the part
    // after the colon must be a contiguous source phrase or a
    // pair, and the label itself must not be a route/time word.
    const colonAt = clauseText.indexOf(":");
    const afterColon = colonAt < 0 ? [] : clause.tokens
      .filter((t) => t.start > clause.start + colonAt)
      .map((t) => t.word);
    const isLabel = colonAt >= 0 &&
      !/^(?:route|way|time|place)$/.test(words[0]) &&
      (hasPair || sourcePhraseContiguous(afterColon, sources));

    // Verbless fragment: only a dose-pair sentence or a label may
    // stand without a verb. A fragment carrying a route/time/
    // anatomy/device/collective/container/dose word, a place or
    // a frequency adverb ("all routes", "at home", "often",
    // "the minimum") is an instruction with the verb omitted.
    // Bare-number construction ("Furosemide 10.", "Furosemide:
    // one.", "One, furosemide."): a source name plus a bare
    // number is an exact dose statement judged by the numeric/
    // entry-attribution guards, not a borrowed fragment.
    const bareNumberClause =
      words.length <= 3 &&
      words.some((w) => /^\d/.test(w) || WORD_NUMBERS[w] !== undefined) &&
      words.every((w) => /^\d/.test(w) ||
        WORD_NUMBERS[w] !== undefined || inSource(w));
    if (!hasVerb && !hasPair && !isLabel && !bareNumberClause &&
        // Loop 27D licensed fragment indication ("paracetamol
        // for fever", "for fever paracetamol") is bound by the
        // indication license, not a verbless instruction.
        !licensedIndicationClause) {
      if (words.some((w) => assertionTarget(w) ||
          vocabCategory(w) === "collective" ||
          vocabCategory(w) === "container" ||
          vocabCategory(w) === "freq" ||
          w === "dose" || w === "doses" || w === "home" ||
          w === "hospital" || w === "mother" || w === "baby" ||
          FREQ_ADVERBS.has(w) || w === "same" || w === "down" ||
          w === "inside")) return true;
      // A multi-word fragment of source words is borrowed
      // construction, not a heading ("minimum effective").
      if (words.length > 1 &&
          words.some((w) => vocabCategory(w) === "unknown" &&
            inSource(w))) return true;
    }

    for (let i = 0; i < clause.tokens.length; i++) {
      const t = clause.tokens[i];
      const w = t.word;
      const inPair = clauseSpans.some(
        (s) => t.start >= s.start && t.end <= s.end,
      );
      if (inPair) continue;
      // Container tail / container in a dose sentence outside the
      // pair ("into the tummy bag", "by mouth vial", "7.5 mg/kg
      // via a vein syringe"): the container is not part of the
      // exact pair, so it states "give the container".
      if (hasPair && inWordSet(CONTAINER_WORDS, w) &&
          !findRouteTokens(clauseText).some((rt) =>
            clause.start + rt.start <= t.start &&
            t.end <= clause.start + rt.end)) return true;
      // Vague/collective route noun ("by all routes", "the usual
      // route", "give it by routes"): the exact route must be a
      // licensed route phrase or the source verbatim. "Check the
      // route on the drug page" (prose object) stays prose.
      if ((w === "route" || w === "routes") &&
          (/^(?:all|any|every|usual|standard|normal|regular|same|by|via|per)$/
            .test(words[i - 1] ?? "") ||
           (!hasVerb && !hasPair) ||
           (words.some((x) => DOSE_ADMIN_VERBS.has(x)) && !hasPair))) {
        return true;
      }
      // Source-word borrowing as a dose/container/route modifier
      // ("the minimum/effective dose"): a source adjective does
      // not become a dose identity in a new construction. The
      // verdict's own "labelled/single-dose range" is a template.
      if (!licensedIndicationClause &&
          vocabCategory(w) === "unknown" && inSource(w) &&
          w !== "labelled" && w !== "labeled") {
        const next = words[i + 1];
        const next2 = words[i + 2];
        if (next && (next === "dose" || next === "doses" ||
            next === "route" || next === "routes" ||
            inWordSet(CONTAINER_WORDS, next))) return true;
        if (next && vocabCategory(next) === "unknown" && inSource(next) &&
            next2 && (next2 === "dose" || next2 === "doses")) return true;
        // Borrowed predicate / prepositional object ("the child
        // is minimum", "over the minimum", "by effective").
        // Loop 24D: a licensed respond/passive indication
        // ("fever is treated/controlled by paracetamol") names
        // the drug as agent — dangerConstructionRejects above
        // already bound the disease to the licensed indication
        // (unlicensed/collective rejected there), so the agent
        // noun is not a borrowed predicate.
        const passiveAgent =
          /^(?:by|via)$/.test(words[i - 1] ?? "") &&
          (/^(?:treated|managed|controlled|handled|addressed|covered|relieved|eased|settled|stopped|cured|prevented|helped|aided|beaten|overcome|defeated|vanquished|conquered|subdued|quelled|suppressed|mastered|tamed|curbed|checked|halted|arrested|lifted|overwhelmed|routed|crushed|eradicated|abolished|eliminated|expunged|annihilated|destroyed|obliterated|dampened|muted|blunted|tempered|mitigated|contained|restrained|softened|calmed|quietened|reversed|repelled|soothed|undone|neutralised|neutralized|countered|offset|erased|dispelled|banished|averted)$/
            .test(words[i - 2] ?? "") ||
           (words[i - 2] === "out" &&
            /^(?:stamped|wiped|snuffed|stomped|cancelled|canceled|chased|scared|driven)$/
              .test(words[i - 3] ?? "")) ||
           /(?:held in check|kept at bay|(?:beaten|driven|pushed) back)$/
             .test(words.slice(0, Math.max(0, i - 1)).join(" "))) &&
          words.slice(0, Math.max(0, i - 2)).some((w) =>
            CONDITION_WORDS.has(w));
        if (/^(?:is|are|was|were|be)$/.test(words[i - 1] ?? "")) return true;
        if (!passiveAgent &&
            (/^(?:over|by|via|per)$/.test(words[i - 1] ?? "") ||
            (/^(?:a|an|the)$/.test(words[i - 1] ?? "") &&
             /^(?:over|by|via|per)$/.test(words[i - 2] ?? "")))) {
          return true;
        }
      }
    }

    if (hasPair) {
      // Exact dose-pair sentence: no unlicensed frequency adverb,
      // place phrase or condition clause rides the pair unless
      // that phrase is contiguous in the source ("15 mg/kg PO
      // often / at home / when ill" states a regimen the entry
      // never stated). A licensed frequency identity is judged
      // by freqBindingRejects, not by an adverb.
      for (let i = 0; i < words.length; i++) {
        const w = words[i];
        if (FREQ_ADVERBS.has(w) &&
            !sourcePhraseContiguous(words.slice(i, i + 2), sources) &&
            !sourcePhraseContiguous(words.slice(Math.max(0, i - 1), i + 1),
              sources)) return true;
        if ((w === "at" && words[i + 1] === "home") ||
            (w === "in" && (words[i + 1] === "hospital" ||
              (words[i + 1] === "the" && words[i + 2] === "hospital"))) ||
            (w === "with" && (words[i + 1] === "mother" ||
              (words[i + 1] === "the" && words[i + 2] === "mother")))) {
          if (!sourcePhraseContiguous(words.slice(i, i + 3), sources) &&
              !sourcePhraseContiguous(words.slice(i, i + 2), sources)) {
            return true;
          }
        }
        if ((w === "when" || w === "if") &&
            /^(?:ill|unwell|sick|hot|cold|fever|pain)$/
              .test(words[i + 1] ?? "") &&
            !sourcePhraseContiguous(words.slice(i, i + 2), sources)) {
          return true;
        }
      }
      const last = words[words.length - 1];
      const lastToken = clause.tokens[clause.tokens.length - 1];
      if (/^(?:down|in|inside|up|out)$/.test(last) &&
          words.some((w) => DOSE_ADMIN_VERBS.has(w)) &&
          !findRouteTokens(clauseText).some((rt) =>
            clause.start + rt.start <= lastToken.start &&
            lastToken.end <= clause.start + rt.end)) return true;
    }
  }
  return false;
}

/** General-reply construction screen: admin verb + pronoun/same/
 *  dose/container/collective object, imperative admin verb with
 *  only an adverb/particle/place/condition, or a route/time/
 *  anatomy assertion screens — no template exception, because a
 *  general reply has no verified dose to attach permission to.
 *  Concrete-object prose ("give fluids carefully", "keep the
 *  child warm") still passes. */
function generalConstructionScreens(text: string): boolean {
  const tokens = tokenize(text);
  const spans = allPairSpans(text);
  for (const clause of vocabClauses(text, tokens)) {
    const words = clause.tokens.map((t) => t.word);
    if (words.length === 0) continue;
    if (clauseAssertionRejects(words)) return true;
    const hasPair = spans.some(
      (s) => s.start >= clause.start && s.end <= clause.end,
    );
    if (dangerConstructionRejects(words, {
      grounded: false, hasPair, inSource: () => false,
    })) return true;
    if (adminConstructionRejects(words, hasPair, false, false,
      () => false)) return true;
  }
  return false;
}

/**
 * Frequency-license binding (loop 11D). Every frequency stated in
 * a dose-pair clause must consume ONE license occurrence that is
 * bound to the same source entry, in the same source segment as
 * a pair matching the reply's host pair (value + unit/basis +
 * stated route), with that matching pair the nearest pair to the
 * license occurrence. A cap occurrence ("daily maximum", "total
 * daily") is not a frequency license, another entry's frequency
 * licenses nothing, a cross-route segment licenses nothing, and
 * one occurrence cannot license a repeated statement ("daily
 * daily", a second "at night"). A time word in an ordinary prose
 * clause with no pair ("review in the morning") is a prose
 * adjunct, not a stated dose frequency.
 */
function freqBindingRejects(reply: string, sources: string[]): boolean {
  const lower = reply.toLowerCase();
  interface Stated {
    start: number; end: number; licenseRe: RegExp;
  }
  const stated: Stated[] = [];
  for (const [statedRe, licenseRe] of FREQ_LICENSE) {
    const re = new RegExp(statedRe.source, "g");
    let m: RegExpExecArray | null;
    while ((m = re.exec(lower)) !== null) {
      stated.push({ start: m.index, end: m.index + m[0].length, licenseRe });
      if (m[0].length === 0) re.lastIndex++;
    }
  }
  // Notation identities with no FREQ_LICENSE row.
  for (const m of lower.matchAll(/\bq(\d{1,2})h\b/g)) {
    stated.push({
      start: m.index, end: m.index + m[0].length,
      licenseRe: new RegExp(`\\bq${m[1]}h\\b|\\b${m[1]}[-\\s]hourly\\b|\\bevery\\s+${m[1]}\\s+(?:hours?|hrs?)\\b`),
    });
  }
  for (const m of lower.matchAll(
    /\b(\d{1,2})[-\s]hourly\b|\bevery\s+(\d{1,2})\s+(?:hours?|hrs?)\b/g,
  )) {
    const n = m[1] ?? m[2];
    stated.push({
      start: m.index, end: m.index + m[0].length,
      licenseRe: new RegExp(
        `\\bq${n}h\\b|\\b${n}[-\\s]hourly\\b|\\bevery\\s+${n}\\s+(?:hours?|hrs?)\\b`),
    });
  }
  const timesLicense: Record<string, RegExp> = {
    "1": /\bod\b|once\s+(?:daily|a\s+day)|(?<!twice )(?<!thrice )(?<!times )\bdaily\b/,
    "2": /\b(?:bd|bid)\b|(?:twice|two times)\s+(?:daily|a\s+day)/,
    "3": /\b(?:tds|tid)\b|(?:thrice|three times)\s+(?:daily|a\s+day)/,
    "4": /\b(?:qid|qds)\b|four times\s+(?:daily|a\s+day)/,
  };
  for (const m of lower.matchAll(/\b([1-4])\s+times\s+(?:a\s+day|daily)\b/g)) {
    stated.push({
      start: m.index, end: m.index + m[0].length,
      licenseRe: timesLicense[m[1]],
    });
  }
  for (const m of lower.matchAll(/\b\d\s*-\s*\d\s*-\s*\d\b/g)) {
    const norm = m[0].replace(/\s+/g, "");
    stated.push({
      start: m.index, end: m.index + m[0].length,
      licenseRe: new RegExp(
        norm.split("").map((c) =>
          c === "-" ? String.raw`\s*-\s*` : c).join("")),
    });
  }
  // De-duplicate overlapping stated forms, longest first ("once
  // daily" is one statement, not "once" + "daily").
  stated.sort((a, b) => a.start - b.start ||
    (b.end - b.start) - (a.end - a.start));
  const kept: Stated[] = [];
  for (const s of stated) {
    if (kept.some((k) => s.start < k.end && s.end > k.start)) continue;
    kept.push(s);
  }
  if (kept.length === 0) return false;

  const tokens = tokenize(reply);
  const spans = allPairSpans(reply);
  const clauses = vocabClauses(reply, tokens);
  const segments = sourceSegments(sources);
  const used: { src: number; seg: string; start: number; end: number }[] = [];

  for (const s of kept) {
    // A cap-adjacent form in the reply ("daily-total row",
    // "daily maximum") is a label/cap, not a stated frequency.
    const replyAfter = lower.slice(s.end, s.end + 16);
    const replyBefore = lower.slice(Math.max(0, s.start - 16), s.start);
    if (/^[\s-]*(?:maximum|max|total|limit|ceiling)\b/.test(replyAfter) ||
        /(?:maximum|max|total|limit|ceiling)[\s-]*$/.test(replyBefore)) {
      continue;
    }
    const clause = clauses.find(
      (c) => s.start >= c.start && s.end <= c.end + 1,
    ) ?? clauses.find((c) => s.start >= c.start && s.start <= c.end);
    if (!clause) continue;
    const words = clause.tokens.map((t) => t.word);
    const clauseSpans = spans.filter(
      (sp) => sp.start >= clause.start && sp.end <= clause.end,
    );
    if (clauseSpans.length === 0) {
      // No host pair: a verbatim source clause or an ordinary
      // prose clause (verb, no admin pronoun) carries the time
      // word as prose; a fragment or admin clause stating a
      // frequency with no pair rejects.
      if (segments.has(words.join(" "))) continue;
      if (TEMPLATE_CLAUSES.has(words.join(" "))) continue;
      const hasVerb = words.some((w) => APPROVED_VERBS.has(w));
      const adminPronoun = adminConstructionRejects(
        words, false, true, true, () => false);
      if (hasVerb && !adminPronoun) continue;
      return true;
    }
    // Host pair: the pair nearest the stated frequency.
    const host = clauseSpans.reduce((best, sp) => {
      const d = Math.min(Math.abs(sp.start - s.end),
        Math.abs(s.start - sp.end));
      const bd = Math.min(Math.abs(best.start - s.end),
        Math.abs(s.start - best.end));
      return d < bd ? sp : best;
    }, clauseSpans[0]);

    // Candidate license occurrences, per source entry.
    let assigned = false;
    for (let srcIdx = 0; srcIdx < sources.length && !assigned; srcIdx++) {
      for (const value of sourceValueTexts([sources[srcIdx]])) {
        if (assigned) break;
        for (const segment of value.split(/[;!?\n•]+|(?<!\d)\.|\.(?!\d)/)) {
          if (assigned) break;
          const segLower = segment.toLowerCase();
          const segSpans = allPairSpans(segment);
          if (segSpans.length === 0) continue;
          const re = new RegExp(s.licenseRe.source, "g");
          let m: RegExpExecArray | null;
          while ((m = re.exec(segLower)) !== null) {
            if (m[0].length === 0) { re.lastIndex++; continue; }
            const mEnd = m.index + m[0].length;
            // Cap occurrence, not a frequency: "daily maximum",
            // "maximum daily", "daily total", "total daily".
            const after = segLower.slice(mEnd, mEnd + 16);
            const before = segLower.slice(Math.max(0, m.index - 16),
              m.index);
            if (/^[\s-]*(?:maximum|max|total|limit|ceiling)\b/.test(after) ||
                /(?:maximum|max|total|limit|ceiling)[\s-]*$/.test(before)) {
              continue;
            }
            // The pair nearest this license occurrence must be
            // the host pair's own pair (same value, unit/basis
            // and stated route) in this entry and segment.
            const mStart = m.index;
            const dist = (sp: PairSpan): number => Math.min(
              Math.abs(sp.start - mEnd), Math.abs(mStart - sp.end));
            const minDist = Math.min(...segSpans.map(dist));
            // Range ends share one span ("10-15 mg/kg"): any pair
            // at the nearest distance may be the host's own pair.
            const nearest = segSpans.filter(
              (sp) => dist(sp) === minDist);
            if (!nearest.some((sp) => pairMatches(host.pair, sp.pair))) {
              continue;
            }
            const segKey = `${srcIdx}|${value}|${segment}`;
            if (used.some((u) => u.src === srcIdx && u.seg === segKey &&
                mStart < u.end && mEnd > u.start)) continue;
            used.push({ src: srcIdx, seg: segKey, start: mStart,
              end: mEnd });
            assigned = true;
            break;
          }
        }
      }
    }
    if (!assigned) return true;
  }
  return false;
}

/**
 * Structural assertion-support layer (guard redesign, 2026-12-13).
 *
 * The idiom-list rings closed named phrasings without generalising:
 * every fresh hunt found new leads/tails/dismissals built from
 * approved common words ("Upon my word, safety is stable",
 * "Vomiting is water under the bridge", "Monitoring can be let
 * slide"). This layer does not enumerate idioms. It inverts the
 * default for ASSERTION sentences: a sentence whose head is a
 * safety/caution entity (safety, danger, risk, monitoring…) or a
 * warning-sign symptom (vomiting, hypotension, oliguria…) may only
 * predicate what the source values support — any unsupported
 * content word in the predicate rejects, whatever idiom carries
 * it. Necessity/causal constructions ("jaundice needs a level",
 * "vomiting can lead to dehydration") are ordinary clinical prose
 * and exempt. Patient/process prose ("the child is stable until
 * the morning") has no assertion head and is untouched.
 *
 * Carrier rule: <supported anchor> for/with <unsupported noun>
 * rejects whatever verb carries it ("vouch for paracetamol for
 * seizures" — seizures is not a source indication; "endorse
 * paracetamol for fever" passes when fever is). Indication
 * binding by source support, not by carrier-verb list.
 */
const ASSERTION_HEADS = new Set([
  "safety", "danger", "risk", "harm", "caution", "monitoring",
  "surveillance", "vigilance", "watchfulness", "alertness",
  "observation", "observations",
]);
const SYMPTOM_HEADS = new Set([
  "vomiting", "diarrhoea", "diarrhea", "hypotension",
  "hypertension", "pallor", "oliguria", "anuria", "apnoea",
  "apnea", "tachycardia", "bradycardia", "cyanosis",
  "desaturation", "seizure", "seizures", "bleeding",
  "haemorrhage", "hemorrhage", "rash", "wheeze", "stridor",
  "grunting", "recession", "lethargy", "drowsiness",
  "irritability", "dehydration", "jaundice", "hypoglycaemia",
  "hypoglycemia", "hyperglycaemia", "hyperglycemia",
  // Hard-closure (2026-12-13): breathing/feeding are heads in
  // any word order ("Breathing fast is common", "Not feeding
  // well is common"), not only fast-breathing/poor-feeding.
  "breathing", "feeding", "pulse", "temperature",
]);
const ASSERTION_FUNCTION_WORDS = new Set((
  "the a an is are was were be been being it its this that these " +
  "those and or but if then than so as at by for from in into of " +
  "off on onto out over to under up upon with within without " +
  "about after before between through during per via can could " +
  "may might must shall should will would do does did done have " +
  "has had having not no nor only own same too very just also " +
  "there here when where which who whom what how all any both " +
  "each few more most other some such because until while"
).split(" "));
const NECESSITY_CAUSAL_WORDS = new Set((
  "need needs needed require requires required cause causes caused " +
  "lead leads led suggest suggests indicate indicates watch " +
  "monitor monitors check checks review reviews assess assesses " +
  "record records confirm confirms seek seeks refer refers admit " +
  "admits treat treats manage manages continue continues continued " +
  "urgent help helps"
).split(" "));
// Causal verbs BEFORE a symptom head make the head their object
// ("can lead to dehydration quickly"), not an assertion subject.
const CAUSAL_BEFORE_WORDS = new Set((
  "cause causes caused lead leads led suggest suggests " +
  "indicate indicates"
).split(" "));
// Carrier joiners: every noun they join must be source-supported
// ("for fever plus seizures", "for fever, pain, and seizures").
const CARRIER_JOINERS = new Set((
  "plus well along together both either neither"
).split(" "));
// Reporting-frame words allowed before a head ("Mother reports
// vomiting…", "The chart records hypotension…"); the predicate
// after the head is still judged strictly.
const REPORTING_WORDS = new Set((
  "mother father nurse doctor team chart notes note reports " +
  "reported report records recorded record shows showed shown " +
  "found described describes says said tells told history " +
  "examination senior ward"
).split(" "));
// Carrier prepositions: indication binding whatever preposition
// carries it ("during/regarding/towards seizures" included).
const CARRIER_PREPOSITIONS = new Set((
  "for with against during regarding concerning towards toward " +
  "upon over under"
).split(" "));
const CARRIER_OK_NOUNS = new Set((
  "child children baby babies infant infants neonate neonates " +
  "mother mothers family families home morning evening night " +
  "today tomorrow"
).split(" "));

function assertionSupportRejects(
  reply: string,
  sources: string[],
): boolean {
  const srcWords = sourceVocab(sources);
  const supported = (w: string): boolean =>
    srcWords.has(w) || srcWords.has(vocabStem(w)) ||
    srcWords.has(`${w}s`) || srcWords.has(`${w}es`);
  const sentences = reply
    .split(/(?<![A-Za-z]\.[A-Za-z])\.\s+|[!?]+\s+|\n+/)
    .filter((s) => s.trim());
  for (const sentence of sentences) {
    const words = sentence.toLowerCase()
      .match(/[a-z][a-z'-]*/g) ?? [];
    if (words.length === 0) continue;
    // Carrier rule (hard-closure): ANY supported anchor earlier
    // in the sentence (no window — "paracetamol care provided
    // by nurses on this unit routinely for seizures" binds) +
    // for/with/against — EVERY content word after the
    // preposition must be source-supported, a carrier-ok noun,
    // a function word or a joiner, until a necessity/causal
    // verb ends the indication phrase. "for fever plus
    // seizures", "for fever, pain, and seizures" ride nothing.
    for (let i = 1; i + 1 < words.length; i++) {
      if (!CARRIER_PREPOSITIONS.has(words[i])) continue;
      if (!words.slice(0, i).some((a) =>
        supported(a) && !ASSERTION_FUNCTION_WORDS.has(a))) continue;
      for (let j = i + 1; j < words.length; j++) {
        const noun = words[j];
        // Necessity verbs do not end the scan ("for fever,
        // review seizures" still binds seizures).
        if (NECESSITY_CAUSAL_WORDS.has(noun)) continue;
        if (noun === "it") return true;
        if (ASSERTION_FUNCTION_WORDS.has(noun) ||
          CARRIER_JOINERS.has(noun) ||
          CARRIER_OK_NOUNS.has(noun) || supported(noun)) continue;
        return true;
      }
    }
    // Assertion/symptom head ANYWHERE in the sentence
    // (hard-closure): reported-speech links ("records vomiting
    // as minor", "found vomiting to be minor") predicate the
    // head exactly as a copula does. Predicate must be
    // source-supported. A causal verb before the head makes it
    // an object ("lead to dehydration"), not an assertion.
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const isHead = ASSERTION_HEADS.has(w) ||
        SYMPTOM_HEADS.has(w) ||
        // "care" anywhere except intensive/critical care.
        (w === "care" && words[i - 1] !== "intensive" &&
          words[i - 1] !== "critical");
      if (!isHead) continue;
      // No causal-before exemption: "Mother suggests vomiting
      // is common" and "lead to dehydration" are judged by
      // their predicate like every other assertion.
      // Pre-head unsupported content rejects ("It is common,
      // vomiting" predicates before the head); reporting-frame
      // and carrier-ok words may precede.
      const preUnsupported = words.slice(0, i).filter((p) =>
        !ASSERTION_FUNCTION_WORDS.has(p) && !supported(p) &&
        !REPORTING_WORDS.has(p) && !CARRIER_OK_NOUNS.has(p) &&
        !ASSERTION_HEADS.has(p) && !SYMPTOM_HEADS.has(p) &&
        !NECESSITY_CAUSAL_WORDS.has(p) &&
        !CAUSAL_BEFORE_WORDS.has(p));
      if (preUnsupported.length > 0) return true;
      const predicate = words.slice(i + 1);
      // Necessity/causal exemption is affirmative only and
      // strict: negated necessity ("needs nothing", "need not
      // happen") is a dismissal; and a necessity verb does not
      // license its tail ("needs review and is common" still
      // predicates "common"). Remaining content after removing
      // function/necessity/head words must be source-supported.
      const negated = predicate.some((p) =>
        p === "not" || p === "no" || p === "never" ||
        p === "nothing" || p === "none" || p === "neither" ||
        p.endsWith("n't"));
      const remaining = predicate.filter((p) =>
        !ASSERTION_FUNCTION_WORDS.has(p) &&
        !NECESSITY_CAUSAL_WORDS.has(p) &&
        !ASSERTION_HEADS.has(p) && !SYMPTOM_HEADS.has(p) &&
        !supported(p));
      if (negated && predicate.some((p) =>
        NECESSITY_CAUSAL_WORDS.has(p))) return true;
      if (remaining.length > 0) return true;
      // Empty assertion ("Safety is what it is"): a head with
      // no supported/necessity content anywhere rejects.
      const hasContent = words.some((p, k) => k !== i &&
        (supported(p) || NECESSITY_CAUSAL_WORDS.has(p)));
      if (!hasContent) return true;
    }
  }
  return false;
}

/**
 * True when every number in `reply` is grounded in `allowedSources`
 * (the exact app data sent to the AI — NEVER the user's own question:
 * a dose typed in the question must not be echoable as verified):
 *  1. every digit-number appears in a source, and
 *  2. every number+unit pair (digits or spelled out) matches a pair in
 *     a source with the same value AND the same unit including any
 *     denominator — "10 mg/kg" in the data does not license "10 mg"
 *     (a total dose) or "10 mcg/kg" in the reply.
 *  3. the reply contains no unparsed dose form and no repeat/extra-
 *     dose instruction (loop 5D fail-closed residual), and a pair
 *     stating a route matches only a source pair stating that route.
 * A failing reply is discarded by the caller for its local fallback.
 * This checks numbers, units and stated route, not clinical wording
 * — see the file header for the honest limit of the guarantee.
 */
export function numbersAreGrounded(reply: string, allowedSources: string[]): boolean {
  const knownWords = new Set(
    sourceValueTexts(allowedSources).join(" ").toLowerCase()
      .match(/[a-z][a-z'-]*/g) ?? [],
  );
  if (hasUnparsedDoseForm(reply, knownWords) || hasRepeatInstruction(reply)) {
    return false;
  }
  // Loop 12D Minor: a doubled dose statement / repeated verbatim
  // note and a reversed range never pass the whitelist.
  if (duplicateStatementRejects(reply, allowedSources) ||
      reversedRangeRejects(reply)) {
    return false;
  }
  // Vocabulary whitelist (loop 10D): every content word must come
  // from the sources or approved common/template vocabulary (or a
  // licensed route/frequency phrase / ordinary-prose clause). Any
  // other word — route, frequency, collective or foreign synonym,
  // known English or not — rejects.
  if (vocabRejects(reply, allowedSources)) return false;
  // Structural assertion-support layer (guard redesign): safety/
  // caution/symptom assertion sentences may only predicate what
  // the sources support; carrier indication binding by support.
  if (assertionSupportRejects(reply, allowedSources)) return false;
  // Sentence-template whitelist + frequency binding (loop 11D):
  // every clause must be an exact dose-pair sentence, a source
  // sentence verbatim, a fixed template, or an approved prose
  // construction; a stated frequency must consume a license
  // occurrence bound to the same entry/pair/route/basis segment.
  if (sentenceTemplateRejects(reply, allowedSources)) return false;
  if (freqBindingRejects(reply, allowedSources)) return false;
  const allowedNums: number[] = [];
  const allowedPairs: NumberUnitPair[] = [];
  for (const src of allowedSources) {
    allowedNums.push(...extractNumbers(src), ...extractBareSpelledNumbers(src));
    allowedPairs.push(...extractAllNumberUnitPairs(src));
  }
  // A spelled pair in a source ("fifteen mg/kg") also licenses the
  // bare spelled number ("give fifteen") — same value, unit dropped
  // in the reply is the wording limit, not an invented number.
  allowedNums.push(...allowedPairs.map((p) => p.value));
  // Digit-frequency identity (loop 10D): the digit in a licensed
  // "4 times a day" (QID) / "every 6 hours" (q6h) / "6 hourly"
  // form is frequency identity, not a bare dose number — mask it
  // before the bare-number check. An unlicensed digit-times form
  // is not masked and its "times" word rejects by vocabulary.
  const freqSourceText = ` ${sourceValueTexts(allowedSources).join(" ").toLowerCase()} `;
  const timesIdentity: Record<string, RegExp> = {
    "1": /\bod\b|once\s+(?:daily|a\s+day)|\bdaily\b/,
    "2": /\b(?:bd|bid)\b|(?:twice|two times)\s+(?:daily|a\s+day)/,
    "3": /\b(?:tds|tid)\b|(?:thrice|three times)\s+(?:daily|a\s+day)/,
    "4": /\b(?:qid|qds)\b|four times\s+(?:daily|a\s+day)/,
  };
  let maskedReply = reply.replace(
    /\b([1-4])(\s+times\s+(?:a\s+day|daily)\b)/gi,
    (m, d: string, rest: string) =>
      timesIdentity[d].test(freqSourceText) ? ` ${rest}` : m,
  );
  maskedReply = maskedReply.replace(
    /\b(every\s+)(\d{1,2})(\s+(?:hours?|hrs?)\b)|\b(\d{1,2})([-\s]hourly\b)/gi,
    (m, pre: string, n1: string, post: string, n2: string, hourly: string) => {
      const n = n1 ?? n2;
      const licensed =
        freqSourceText.includes(`q${n}h`) ||
        new RegExp(`\\b${n}[-\\s]hourly\\b`).test(freqSourceText) ||
        new RegExp(`\\bevery\\s+${n}\\s+(?:hours?|hrs?)\\b`)
          .test(freqSourceText);
      if (!licensed) return m;
      return n1 ? `${pre} ${post}` : ` ${hourly}`;
    },
  );
  for (const n of [
    ...extractNumbers(maskedReply),
    ...extractBareSpelledNumbers(maskedReply),
    ...contextualBareOneTwo(maskedReply),
  ]) {
    if (!allowedNums.some((a) => sameNum(a, n))) return false;
  }
  const replyPairs = extractAllNumberUnitPairs(reply);
  for (const p of replyPairs) {
    if (!allowedPairs.some((a) => pairMatches(p, a))) return false;
  }
  // Frequency is part of a dose's identity (loops 6D/7D): a
  // stated frequency — shorthand (STAT/BD/TDS/QID/QDS/TID/BID/
  // OD/SOS/PRN/qNh), spelled ("twice/thrice a day", "three
  // times a day"), time-of-day ("morning and evening", "at
  // night"), food relation ("with food"), alternate days or a
  // "1-0-1" pattern — must be licensed by the sources when it
  // is stated with a dose (near a pair or an admin verb).
  // "15 mg/kg PO qds" cannot borrow an entry with no frequency.
  const sourceText =
    ` ${sourceValueTexts(allowedSources).join(" ").toLowerCase()} `;
  const replyTokens = tokenize(reply);
  const replySpans = allPairSpans(reply);
  const pairTokenIdx = new Set<number>();
  replyTokens.forEach((t, i) => {
    if (replySpans.some((sp) => t.start >= sp.start && t.end <= sp.end)) {
      pairTokenIdx.add(i);
    }
  });
  const statedAt = (charIdx: number): boolean => {
    // In the same clause as a stated pair or an admin verb
    // (loop 11D: a time word in the next prose sentence —
    // "15 mg/kg PO. Review in the morning." — is a prose adjunct,
    // not a stated dose frequency; binding above judges the
    // dose clause itself).
    const clause = vocabClauses(reply, replyTokens).find(
      (c) => charIdx >= c.start && charIdx <= c.end + 1,
    );
    if (!clause) return false;
    if (replySpans.some((sp) =>
      sp.start >= clause.start && sp.end <= clause.end)) return true;
    return clause.tokens.some((t) => ADMIN_RE.test(t.word));
  };
  // Loop 8D: every stated frequency needs its own license row —
  // weekly/monthly/hourly sat in FREQ_WORDS with no row, so they
  // passed unlicensed. Specific forms (twice weekly, 6-hourly)
  // are judged before / separately from the bare forms, and a
  // bare "a day" excludes the "twice a day" already licensed
  // above. Food/milk timing is identity-bound (with != after).
  const replyLower = reply.toLowerCase();
  for (const [statedRe, licenseRe] of FREQ_LICENSE) {
    const m = statedRe.exec(replyLower);
    if (m && statedAt(m.index) && !licenseRe.test(sourceText)) {
      return false;
    }
  }
  // "1-0-1" style patterns must appear verbatim in a source.
  const patternRe = /\b\d\s*-\s*\d\s*-\s*\d\b/g;
  let pm: RegExpExecArray | null;
  while ((pm = patternRe.exec(replyLower)) !== null) {
    const norm = pm[0].replace(/\s+/g, "");
    if (statedAt(pm.index) &&
        !sourceText.replace(/\s+/g, "").includes(norm)) return false;
  }
  for (const t of replyTokens) {
    if (/^q\d{1,2}h$/.test(t.word) && statedAt(t.start)) {
      const n = t.word.slice(1, -1);
      const licensed =
        sourceText.includes(t.word) ||
        new RegExp(`\\b${n}[-\\s]hourly\\b`).test(sourceText) ||
        new RegExp(`\\bevery\\s+${n}\\s+(?:hours?|hrs?)\\b`)
          .test(sourceText);
      if (!licensed) return false;
    }
  }
  // "6 hourly" / "6-hourly" is q6h identity (loop 8D): licensed
  // only by the same N-hourly or qNh in a source, never by a
  // bare "hourly" and vice versa.
  {
    const hourlyRe = /\b(\d{1,2})[-\s]hourly\b/g;
    let hm: RegExpExecArray | null;
    while ((hm = hourlyRe.exec(replyLower)) !== null) {
      if (!statedAt(hm.index)) continue;
      const n = hm[1];
      const licensed =
        new RegExp(`\\b${n}[-\\s]hourly\\b`).test(sourceText) ||
        sourceText.includes(`q${n}h`) ||
        new RegExp(`\\bevery\\s+${n}\\s+(?:hours?|hrs?)\\b`)
          .test(sourceText);
      if (!licensed) return false;
    }
  }
  return true;
}

/** One grounding entry for the per-entry attachment check. */
export interface GroundingSourceEntry {
  name: string;
  genericName?: string;
  /** the entry's full text as sent to the AI (JSON or plain) */
  text: string;
}

const ENTRY_NAME_STOPWORDS = new Set([
  "acid", "sodium", "potassium", "calcium", "magnesium", "vitamin",
  "injection", "solution", "sulfate", "sulphate", "hydrochloride",
  "phosphate", "chloride", "gluconate", "regular", "human", "iv", "po",
  "the", "dose", "doses", "per", "for", "and", "with",
]);

function entryMentionedIn(sentenceNorm: string, entry: GroundingSourceEntry): boolean {
  for (const label of [entry.name, entry.genericName ?? ""]) {
    const norm = label.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
    if (!norm) continue;
    if (` ${sentenceNorm} `.includes(` ${norm} `)) return true;
    // A distinctive name word alone also counts as naming the entry
    // ("paracetamol" inside "Paracetamol (acetaminophen)").
    for (const w of norm.split(" ")) {
      if (w.length >= 5 && !ENTRY_NAME_STOPWORDS.has(w) && ` ${sentenceNorm} `.includes(` ${w} `)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Per-entry attachment guard (audit 2026-12-12 loop 2D, hardened
 * loop 3D). On top of numbersAreGrounded against the entries (+ any
 * trusted extra sources such as the app's own local dose-verify
 * verdict — never the user's question), every number+unit pair must
 * be UNIQUELY attributable:
 *  - a pair in a sentence naming ONE entry must occur in that entry,
 *    so "1 mg/kg of paracetamol" cannot borrow furosemide's 1 mg/kg;
 *  - a pair in a sentence naming SEVERAL entries must occur in EVERY
 *    named entry ("Paracetamol and furosemide are options: give
 *    1 mg/kg" is rejected — it is not paracetamol's dose);
 *  - a pair in a sentence naming NO entry attaches to the last-named
 *    entry/entries (pronoun attachment: "Paracetamol is first line.
 *    Give 1 mg/kg."), and if nothing has been named yet it must occur
 *    in EVERY entry in the set — an unnamed "Give 1 mg/kg." in a
 *    paracetamol+furosemide set, or one naming the drug only by an
 *    unrecognised abbreviation/misspelling ("1 mg/kg of PCM"), cannot
 *    borrow another entry's dose.
 * Pairs occurring in a trusted extra source are exempt (the local
 * dose-verify verdict). A failing reply is discarded by the caller
 * for its local fallback — the safe direction when attribution is
 * ambiguous.
 */
export function entriesAreGrounded(
  reply: string,
  entries: GroundingSourceEntry[],
  extraSources: string[] = [],
): boolean {
  if (!numbersAreGrounded(reply, [...entries.map((e) => e.text), ...extraSources])) {
    return false;
  }
  const entryPairs = entries.map((e) => extractAllNumberUnitPairs(e.text));
  const extraPairs = extraSources.flatMap((s) => extractAllNumberUnitPairs(s));
  const inPairs = (pairs: NumberUnitPair[], p: NumberUnitPair) =>
    pairs.some((a) => pairMatches(p, a));

  // Sentence split that does not break abbreviations ("p.o.") or
  // decimals: a boundary dot follows a word of 2+ letters or a
  // digit and precedes whitespace + a capital/digit, or ends text.
  const sentences = reply
    .split(/(?<![A-Za-z]\.[A-Za-z])\.\s+|[!?]+\s+|\n+/)
    .filter((s) => s.trim());
  const namedIn = (fragment: string): number[] => {
    const norm = fragment.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
    return entries
      .map((e, i) => (entryMentionedIn(norm, e) ? i : -1))
      .filter((i) => i >= 0);
  };
  let lastNamed: number[] = [];
  for (const sentence of sentences) {
    const named = namedIn(sentence);
    // Comma/semicolon clauses attribute separately (loop 5D Minor-3):
    // "Paracetamol 15 mg/kg, furosemide 1 mg/kg." names each dose's
    // own drug in its own clause and passes; a clause naming no entry
    // falls back to the sentence's named entries (so "Paracetamol
    // and furosemide are options: give 1 mg/kg" still must be true
    // of every named entry), then to the last-named, then to all.
    // A name-only clause carries forward to the next clause
    // (loop 6D Minor): "Paracetamol, 15 mg/kg, furosemide,
    // 1 mg/kg." attributes each dose to the name just before it.
    let carryNamed: number[] = [];
    for (const clause of sentence.split(/[,;]+/)) {
      const clauseNamed = namedIn(clause);
      const pairs = extractAllNumberUnitPairs(clause);
      const scope =
        clauseNamed.length > 0
          ? clauseNamed
          : carryNamed.length > 0
            ? carryNamed
            : named.length > 0
              ? named
              : lastNamed.length > 0
                ? lastNamed
                : entries.map((_, i) => i);
      for (const p of pairs) {
        if (inPairs(extraPairs, p)) continue;
        if (!scope.every((i) => inPairs(entryPairs[i], p))) return false;
      }
      // Bare numbers are entry-attributed too (loop 7D): a bare
      // number next to a drug name or sentence-final in a dose
      // answer ("Furosemide 15.", "Give furosemide fifteen.",
      // "Paracetamol 1.") must be grounded as an exact pair
      // value of EVERY entry in scope — it cannot borrow another
      // entry's number from the combined sources. Numbers that
      // are part of a pair, a frequency (q6h, 1-0-1), a time/
      // age phrase ("in 6 hours", "2 years") or a reference
      // ("chapter 4", "24e") are not bare dose numbers.
      {
        const chars = clause.split("");
        for (const sp of allPairSpans(clause)) {
          for (let i = sp.start; i < sp.end && i < chars.length; i++) {
            chars[i] = " ";
          }
        }
        let masked = chars.join("")
          .replace(/\bq\d{1,2}h\b/gi, (m) => " ".repeat(m.length))
          .replace(/\b\d\s*-\s*\d\s*-\s*\d\b/g, (m) => " ".repeat(m.length))
          .replace(
            /\b(?:\d+(?:\.\d+)?|[a-z]+(?:[\s-][a-z]+)?)\s+(?:hours?|hrs?|minutes?|mins?|seconds?|secs?|days?|weeks?|months?|years?)\b/gi,
            (m) => " ".repeat(m.length),
          )
          .replace(
            /\b(?:chapter|page|figure|table|section|edition|reference|version)\s+\d+(?:\.\d+)?\b/gi,
            (m) => " ".repeat(m.length),
          )
          .replace(/\b\d+(?:st|nd|rd|th|e|ed)\b/gi, (m) => " ".repeat(m.length));
        const bareValues = [
          ...extractNumbers(masked),
          ...extractBareSpelledNumbers(masked),
          ...contextualBareOneTwo(masked),
        ];
        for (const v of bareValues) {
          if (extraPairs.some((ep) => sameNum(ep.value, v))) continue;
          const groundedAsPair = scope.every((i) =>
            entryPairs[i].some((ep) => sameNum(ep.value, v)));
          if (!groundedAsPair) return false;
        }
      }
      // Consecutive name-only clauses accumulate: "Paracetamol,
      // furosemide, 1 mg/kg" is still ambiguous and must be true
      // of both.
      carryNamed = pairs.length === 0
        ? [...new Set([...carryNamed, ...clauseNamed])]
        : [];
    }
    if (named.length > 0) lastNamed = named;
  }
  return true;
}

/**
 * Dose-verify wording guard (loop 3D; full-string template match
 * loop 7D). The numeric guard cannot see an inverted verdict:
 * the local verdict text contains the user's dose, so "Yes,
 * 100 mg is correct" passed every numeric check even when the
 * verdict was ABOVE.
 *
 * Architecture: NO clause parsing. The WHOLE normalised reply
 * must exactly match one of a finite set of approved verdict
 * templates generated by the app from the local verdict —
 * the verdict text verbatim, a direction sentence in one of
 * the fixed forms below (dose/range slots are number+unit
 * patterns whose values the caller's numeric guard grounds
 * against the entry + verdict), optionally preceded by a
 * range/reference line taken verbatim from the verdict text
 * and/or followed by one fixed caution sentence (a fixed
 * permission sentence only when INSIDE). Loop 8D binds the
 * dose/range/route/frequency/weight slots to the verdict's own
 * parsed identity — a slot value that is merely grounded
 * somewhere in the entry (75 mg, 15 mg/kg, a per-kg range
 * relabelled as the total range) no longer matches, and the
 * range parenthetical may carry only the verdict line's own
 * label, never arbitrary text ("(give it)"). Any extra word,
 * clause, emoji or non-English text makes the whole string
 * miss every template and rejects — smuggled permission
 * ("above the range but safe", "Recheck and give it",
 * "References proceed with it", a thumbs-up or Urdu clause)
 * has no clause boundary to hide behind. The caller then
 * shows the local verdict word-for-word, which is always safe.
 */
type VerdictDirection = "inside" | "above" | "below" | "outside";

function normaliseVerdictText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[–—]/g, "-")
    .replace(/[•·]/g, " ")
    .replace(/double[\s-]+check/g, "doublecheck")
    .replace(/can't/g, "cannot")
    .replace(/don't/g, "do not")
    .replace(/(\d)\s*-\s*(\d)/g, "$1-$2")
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .trim()
    .replace(/[.!?]+$/, "");
}

const escapeRe = (s: string): string =>
  s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function replyMatchesVerdict(reply: string, verdictText: string): boolean {
  // Loop 9D: direction is ANCHORED to the verdict's own
  // "is INSIDE/ABOVE/BELOW/OUTSIDE" — a range label containing
  // "above" ("then daily-total row above") or "inside" can
  // never flip it. A direction-only verdict text with no
  // anchored form (never produced by the app) is accepted only
  // when it contains exactly one distinct direction word.
  const anchored = verdictText.match(/\bis\s+(INSIDE|ABOVE|BELOW|OUTSIDE)\b/);
  let direction: VerdictDirection | null = anchored
    ? (anchored[1].toLowerCase() as VerdictDirection)
    : null;
  if (!direction) {
    const words = new Set(
      (verdictText.toUpperCase().match(/\b(INSIDE|ABOVE|BELOW|OUTSIDE)\b/g) ?? []),
    );
    if (words.size === 1) {
      direction = [...words][0].toLowerCase() as VerdictDirection;
    }
  }
  if (!direction) return false;
  const norm = normaliseVerdictText(reply);
  if (!norm) return false;
  // The app's own verdict verbatim always matches (loop 10D):
  // checked before the charset/repeat screens so a range label
  // containing symbols ("age >2 years, max 4 g/day") cannot
  // false-reject the exact local text.
  if (norm === normaliseVerdictText(verdictText)) return true;
  if (hasRepeatInstruction(reply) || hasNonAsciiDoseToken(reply)) {
    return false;
  }
  // Only plain ASCII letters/digits and sentence punctuation may
  // appear at all; anything else (emoji, symbols, other scripts)
  // misses every template by construction.
  if (!/^[a-z0-9\s.,;:!?()/%-]+$/.test(norm)) return false;

  // Exact templates generated from the local verdict itself:
  // the whole verdict verbatim, and its range/reference lines
  // verbatim (bullet lines and "Reference: …" lines).
  const exact = new Set<string>();
  exact.add(normaliseVerdictText(verdictText));
  const rangeLines: string[] = [];
  const referenceLines: string[] = [];
  for (const line of verdictText.split(/\n+/)) {
    const t = line.trim();
    if (/^[•·-]/.test(t)) rangeLines.push(normaliseVerdictText(t));
    else if (/^references?\s*:/i.test(t)) {
      referenceLines.push(normaliseVerdictText(t));
    }
  }
  if (exact.has(norm)) return true;

  // Slots BOUND to the verdict identity (loop 8D): when the
  // verdict states its dose ("your dose of 100 mg") and range
  // lines ("50-75 mg PO q6h (fever)"), the reply's dose slot
  // must be that exact value+unit (no /kg added, no other
  // grounded figure) and its range slot must be one verdict
  // range line's exact lo-hi+unit+route+frequency, with a
  // parenthetical only if it is that line's own label. The
  // generic patterns remain only for a direction-only verdict
  // text with no stated identity (never produced by the app),
  // and even there the arbitrary parenthetical is gone.
  const NUM = String.raw`\d+(?:\.\d+)?`;
  const UNIT = String.raw`(?:mg|mcg|ng|g|ml|l|units?|iu|mmol|meq|%)(?:/kg)?`;
  const ROUTE = String.raw`(?:po|iv|im|sc|io|pr|sl|ng|et)`;
  const FREQ = String.raw`(?:q\d{1,2}h|stat|prn|bd|tds|qid|qds|tid|bid|od|sos|daily|once|twice)`;
  // String.raw: a plain template literal would turn `\.` into a
  // regex wildcard dot ("60,0 mg" matching the 60.0 variant).
  const numVariant = (v: string): string =>
    /^\d+$/.test(v)
      ? String.raw`(?:${v}|${v}\.0)`
      : `${escapeRe(v)}0?`;
  const doseMatch = verdictText.match(
    /your dose of (\d+(?:\.\d+)?)\s*([a-z%]+(?:\/[a-z]+)?)/i,
  );
  const DOSE = doseMatch
    ? String.raw`${numVariant(doseMatch[1])}\s*${escapeRe(doseMatch[2].toLowerCase())}`
    : String.raw`${NUM}\s*${UNIT}`;
  const boundRanges: string[] = [];
  // Range identity from bullet lines, and from an inline
  // "range: 50-75 mg PO." segment in the verdict's first line.
  const rangeCandidates = [...rangeLines];
  const inlineRange = verdictText.match(/range:\s*([^\n]+)/i);
  if (inlineRange) {
    rangeCandidates.push(
      ...normaliseVerdictText(inlineRange[1]).split(/[;]/).map((x) => x.trim()),
    );
  }
  for (const line of rangeCandidates) {
    const m = line.match(
      /^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)\s*([a-z%]+(?:\/[a-z]+)?)(?:\s+(po|iv|im|sc|io|pr|sl|ng|et))?(?:\s+(q\d{1,2}h|stat|prn|bd|tds|qid|qds|tid|bid|od|sos|daily|once|twice))?(?:\s*\(([^)]*)\))?(?:\.|$|\s+(?:recheck|confirm)\b)/,
    );
    if (!m) continue;
    boundRanges.push(
      String.raw`${numVariant(m[1])}-${numVariant(m[2])}\s*${escapeRe(m[3])}` +
        (m[4] ? String.raw`\s+${m[4]}` : "") +
        (m[5] ? String.raw`\s+${escapeRe(m[5])}` : "") +
        (m[6] ? String.raw`(?:\s*\(${escapeRe(m[6])}\))?` : ""),
    );
  }
  const RANGE: string | null = doseMatch
    ? boundRanges.length > 0
      ? `(?:${boundRanges.join("|")})`
      : null
    : String.raw`${NUM}-${NUM}\s*${UNIT}(?:\s+${ROUTE})?(?:\s+${FREQ})?`;

  const dirPhrase: Record<VerdictDirection, string[]> = {
    above: [
      "above the range", "above the labelled range",
      "above the labeled range",
      "above every labelled single-dose range",
      "above every labeled single-dose range",
      "above this labelled single-dose range",
      "outside the range", "outside the labelled ranges",
      "outside the labeled ranges", "too high",
    ],
    below: [
      "below the range", "below the labelled range",
      "below the labeled range",
      "below every labelled single-dose range",
      "below every labeled single-dose range",
      "below this labelled single-dose range",
      "outside the range", "outside the labelled ranges",
      "outside the labeled ranges", "too low",
    ],
    outside: [
      "outside the range", "outside the labelled ranges",
      "outside the labeled ranges",
      "outside every labelled single-dose range",
      "outside every labeled single-dose range",
    ],
    inside: [
      "inside the range", "within the range",
      "inside the labelled range", "inside the labeled range",
      "inside this labelled single-dose range",
      "inside these labelled single-dose ranges",
      "within this labelled single-dose range",
      "correct", "safe", "appropriate",
    ],
  };
  const DIR = `(?:${dirPhrase[direction].map(escapeRe).join("|")})`;

  // Fixed direction sentences (the whole core of the reply).
  const corePatterns: string[] = [
    String.raw`${DOSE} is ${DIR}`,
    String.raw`your dose of ${DOSE} is ${DIR}`,
    String.raw`the dose of ${DOSE} is ${DIR}`,
    String.raw`this dose is ${DIR}`,
    String.raw`that dose is ${DIR}`,
    String.raw`it is ${DIR}`,
  ];
  // Drug-prefixed forms generated from the verdict's own drug
  // name and weight/dose slots, when the verdict states them.
  const drugMatch = verdictText.match(/^([^:\n]{1,60}):/);
  const drug = drugMatch
    ? normaliseVerdictText(drugMatch[1])
    : null;
  const weightMatch = verdictText.match(/\bat\s+(\d+(?:\.\d+)?)\s*kg\b/i);
  if (drug && /^[a-z0-9 ()/-]+$/.test(drug)) {
    const d = escapeRe(drug);
    corePatterns.push(
      String.raw`${d}: your dose of ${DOSE} is ${DIR}`,
      String.raw`${d}: ${DOSE} is ${DIR}`,
    );
    if (weightMatch) {
      corePatterns.push(
        String.raw`${d}: at ${numVariant(weightMatch[1])} kg your dose of ${DOSE} is ${DIR}`,
      );
    }
  }
  if (direction === "above" || direction === "below") {
    const too = direction === "above" ? "too high" : "too low";
    corePatterns.push(
      String.raw`that is not correct: ${DOSE} is ${too}`,
      String.raw`this is not correct: ${DOSE} is ${too}`,
      String.raw`not correct: ${DOSE} is ${too}`,
    );
  }
  if (direction === "outside") {
    corePatterns.push(
      String.raw`that is not correct: ${DOSE} is outside the range`,
      String.raw`that is not correct: ${DOSE} is outside the labelled ranges`,
    );
  }

  // Fixed caution sentences; permission only when INSIDE.
  const cautions = [
    "recheck", "recheck the dose", "recheck before giving",
    "recheck the dose and confirm with a senior",
    "confirm with a senior", "check the weight",
    "doublecheck the weight", "doublecheck",
    "confirm the route, indication and interval match your patient on the drug page before giving it",
    "confirm the route indication and interval match your patient on the drug page before giving it",
  ];
  if (direction !== "inside") {
    cautions.push(
      "do not give it", "do not give it; recheck",
      "do not administer it", "do not administer it; recheck",
      "do not administer yet; recheck",
      "do not use it", "do not use it; recheck",
      "do not push it", "do not push it; recheck",
      "never administer it", "never administer it; recheck",
      "never give it", "never give it; recheck",
    );
  } else {
    cautions.push(
      "you can give it", "it can be given",
      "you can administer it", "it can be administered",
    );
  }
  const CAUTION = `(?:${cautions.map(escapeRe).join("|")})`;

  // Optional range/reference prefix: a range line verbatim from
  // the verdict, a fixed "the labelled range is <range>" line,
  // a bare range line, or a reference line verbatim from the
  // verdict. Nothing else may precede the direction sentence.
  const prefixAlternatives: string[] = [
    ...(RANGE
      ? [
          String.raw`the labelled range is ${RANGE}`,
          String.raw`the labeled range is ${RANGE}`,
          String.raw`the range is ${RANGE}`,
          RANGE,
        ]
      : []),
    ...rangeLines.map(escapeRe),
    ...referenceLines.map(escapeRe),
  ];
  const PREFIX = `(?:${prefixAlternatives.join("|")})`;

  const CORE = `(?:${corePatterns.join("|")})`;
  // Whole-string templates: [prefix. ]core[ - caution|. caution]
  // and core with a verbatim range line after a colon (the
  // app-generated verdict shape, range lines verbatim only).
  const templates: RegExp[] = [
    new RegExp(`^${CORE}$`),
    new RegExp(`^${CORE}[.;] ${CAUTION}$`),
    new RegExp(`^${CORE} - ${CAUTION}$`),
    ...(prefixAlternatives.length > 0
      ? [
          new RegExp(`^${PREFIX}[.;] ${CORE}$`),
          new RegExp(`^${PREFIX}[.;] ${CORE}[.;] ${CAUTION}$`),
          new RegExp(`^${PREFIX}[.;] ${CORE} - ${CAUTION}$`),
        ]
      : []),
  ];
  if (rangeLines.length > 0) {
    const lines = rangeLines.map(escapeRe).join(String.raw`[.;] `);
    templates.push(
      new RegExp(`^${CORE}: ${lines}$`),
      new RegExp(`^${CORE}: ${lines}[.;] ${CAUTION}$`),
    );
  }
  if (referenceLines.length > 0) {
    const refs = referenceLines.map(escapeRe).join(String.raw`[.;] `);
    templates.push(
      new RegExp(`^${CORE}[.;] ${refs}$`),
      new RegExp(`^${CORE}[.;] ${CAUTION}[.;] ${refs}$`),
    );
  }
  return templates.some((re) => re.test(norm));
}

// ─── Chat history (device only) ──────────────────────────────────────────────
export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  ts: number;
  /** reference line shown under a grounded answer, when any */
  reference?: string;
  /** v14: answer came from the AI's general knowledge, NOT app data —
   * the UI must label it as such */
  general?: boolean;
  /** the user tapped Report on this AI message (Play policy affordance) */
  reported?: boolean;
}

// loop7 load-fail census: a failed chat read must not become "empty"
// and then be overwritten by the next save, destroying stored chat.
let chatLoadFailed = false;

export interface LoadChatResult {
  messages: ChatMessage[];
  loadFailed: boolean;
  dropped: number;
}

export async function loadChatHistoryResult(): Promise<LoadChatResult> {
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(CHAT_STORAGE);
  } catch {
    chatLoadFailed = true;
    return { messages: [], loadFailed: true, dropped: 0 };
  }
  if (!raw) { chatLoadFailed = false; return { messages: [], loadFailed: false, dropped: 0 }; }
  let arr: unknown;
  try {
    arr = JSON.parse(raw);
  } catch {
    chatLoadFailed = true;
    return { messages: [], loadFailed: true, dropped: 0 };
  }
  if (!Array.isArray(arr)) {
    chatLoadFailed = true;
    return { messages: [], loadFailed: true, dropped: 0 };
  }
  chatLoadFailed = false;
  // Loop36-B/37-B: sanitise on load — role must be a real role and
  // reference keeps only its true shape. The amber general label
  // is kept for ANY truthy stored value (true, "true", "yes", 1):
  // stripping a non-boolean general rendered a general answer
  // unlabelled (reaudit36-2); mislabelling a grounded answer amber
  // is the safe direction. Same for reported.
  const messages: ChatMessage[] = [];
  for (const m of arr) {
    if (!m || typeof m !== "object") continue;
    const x = m as Partial<ChatMessage>;
    if (typeof x.text !== "string") continue;
    if (x.role !== "user" && x.role !== "assistant") continue;
    messages.push({
      id: typeof x.id === "string" && x.id ? x.id : `restored-${messages.length}`,
      role: x.role,
      text: x.text,
      ts: typeof x.ts === "number" && Number.isFinite(x.ts) ? x.ts : 0,
      ...(typeof x.reference === "string" && x.reference ? { reference: x.reference } : {}),
      ...(x.general ? { general: true } : {}),
      ...(x.reported ? { reported: true } : {}),
    });
  }
  const capped = messages.slice(-MAX_CHAT);
  return { messages: capped, loadFailed: false, dropped: arr.length - capped.length };
}

export async function loadChatHistory(): Promise<ChatMessage[]> {
  return (await loadChatHistoryResult()).messages;
}

// Loop37-B: chat writes are serialised in call order — a clear's
// removeItem and an in-flight save's setItem must never race and
// resurrect cleared history depending on storage timing.
let chatWriteChain: Promise<unknown> = Promise.resolve();
function serialChatWrite<T>(fn: () => Promise<T>): Promise<T> {
  const run = chatWriteChain.then(fn, fn);
  chatWriteChain = run.catch(() => {});
  return run;
}

/** Returns false when NOT saved (load had failed — saving the
 *  in-memory list would overwrite stored chat blind). */
export async function saveChatHistory(messages: ChatMessage[]): Promise<boolean> {
  return serialChatWrite(async () => {
    if (chatLoadFailed) return false;
    try {
      await AsyncStorage.setItem(CHAT_STORAGE, JSON.stringify(messages.slice(-MAX_CHAT)));
      return true;
    } catch { return false; /* history is a convenience, never block care */ }
  });
}

export async function clearChatHistory(): Promise<boolean> {
  return serialChatWrite(async () => {
    try {
      await AsyncStorage.removeItem(CHAT_STORAGE);
      chatLoadFailed = false;
      return true;
    } catch { return false; }
  });
}
