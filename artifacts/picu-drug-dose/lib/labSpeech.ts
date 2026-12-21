/**
 * Lab Scan — read the result aloud (Web Speech API / speechSynthesis).
 *
 * Web only: the button is hidden where speechSynthesis does not exist.
 * The spoken text is a CONCISE summary built from the confirmed result —
 * panel name, the abnormal values with their flags first, then the first
 * interpretation note. Speaking is cancelled when the user taps again or
 * leaves the results screen (the caller stops it on unmount).
 */
import { Platform } from "react-native";

import { Flag, flagLabel } from "./labInterpret";

function synth(): SpeechSynthesis | null {
  // loop31 (reaudit-loop30-3 §4.3): a hostile/throwing
  // speechSynthesis getter must read as "unsupported", never throw
  // into the results screen.
  try {
    if (Platform.OS !== "web") return null;
    const g: any = globalThis as any;
    const s = g.speechSynthesis;
    return s !== undefined && s !== null ? s : null;
  } catch {
    return null;
  }
}

export function speechSynthesisSupported(): boolean {
  return synth() !== null;
}

export interface SpokenRow {
  name: string;
  display: string; // "6.8 mmol/L"
  flag: Flag | null; // null = qualitative row
  /** qualitative ALERT result — must be spoken (M-4) */
  alert?: boolean;
  /** moderate qualitative positive — must be spoken (M-1) */
  attention?: boolean;
  /** range not verified against HL/Nelson — must be spoken (m6) */
  unverified?: boolean;
  /** sub-age composite band — exact-age caveat must be spoken (loop14 M3) */
  composite?: boolean;
}

/**
 * Build the spoken summary (pure — exported for testing). Abnormal values
 * are read first with their flag spoken in plain words ("critical high"),
 * then a count of the normal ones, then the first interpretation note.
 */
export function buildSpokenSummary(opts: {
  panelTitle: string;
  rows: SpokenRow[];
  firstNote?: string;
}): string {
  // loop30 (reaudit-loop29-3 §4.2): junk CONTAINERS/fields (rows:
  // null, a null row, non-string name/display/panelTitle/firstNote
  // incl. Symbol, throwing getters) must neither throw nor fold into
  // an all-normal / no-values claim — coerce them like the junk
  // flag (loop29) and speak them as unreadable. Typed input from the
  // sole caller is untouched: every valid wording below is unchanged.
  // Sentinel for a throwing getter: distinct from absent (undefined),
  // so e.g. a throwing `alert` getter reads unreadable, not "no alert".
  const UNREADABLE = Symbol("unreadable");
  const safeGet = (o: unknown, k: string): unknown => {
    try {
      return o !== null && (typeof o === "object" || typeof o === "function")
        ? (o as Record<string, unknown>)[k]
        : undefined;
    } catch {
      return UNREADABLE;
    }
  };
  // A readable text field: a non-blank string as-is, or a finite
  // number as its digits; anything else is unreadable (null).
  // Loop32: an absurdly long field is likewise unreadable rather
  // than read verbatim — caps sit far above every real panel title
  // (<=80 chars), analyte name (<=65) and value display, so typed
  // speech is unchanged while total summary length stays bounded.
  const text = (v: unknown, max = Infinity): string | null =>
    typeof v === "string" && v.trim() !== "" && v.length <= max
      ? v
      : typeof v === "number" && Number.isFinite(v)
        ? String(v)
        : null;
  const panelTitle = text(safeGet(opts, "panelTitle"), 200);
  const parts: string[] = [
    `Lab result. ${panelTitle ?? "Panel name could not be read"}.`,
  ];
  interface NormRow {
    name: string;
    display: string;
    flag: unknown;
    alert: boolean;
    attention: boolean;
    unverified: boolean;
    composite: boolean;
    /** name/display/junk-row unreadable — never counted normal */
    unreadable: boolean;
  }
  const junkRow = (): NormRow => ({
    name: "A value", display: "value not readable", flag: undefined,
    alert: false, attention: false, unverified: false, composite: false,
    unreadable: true,
  });
  const normRow = (raw: unknown): NormRow => {
    try {
      if (raw === null || typeof raw !== "object" || Array.isArray(raw))
        return junkRow();
      const name = text(safeGet(raw, "name"), 120);
      const display = text(safeGet(raw, "display"), 200);
      const flag = safeGet(raw, "flag");
      const alert = safeGet(raw, "alert");
      const attention = safeGet(raw, "attention");
      const unverified = safeGet(raw, "unverified");
      const composite = safeGet(raw, "composite");
      const bool = (v: unknown) => v !== UNREADABLE && !!v;
      return {
        name: name ?? "A value",
        display: display ?? "value not readable",
        flag,
        alert: bool(alert),
        attention: bool(attention),
        unverified: bool(unverified),
        composite: bool(composite),
        unreadable: name === null || display === null ||
          [flag, alert, attention, unverified, composite].includes(UNREADABLE),
      };
    } catch {
      return junkRow();
    }
  };
  const rawRows = safeGet(opts, "rows");
  // null = the rows container itself is junk (not an array): spoken
  // unreadable below, never "No values were entered" / all-normal.
  // loop31 (reaudit-loop30-3 §4.1): Array.isArray itself throws on a
  // revoked proxy, so it sits inside the try; an absurd length is
  // likewise unreadable rather than an unbounded loop/string.
  // Loop32 (reaudit-loop31-3 §4.2): the bound is 200 — above the
  // app's 180 total analytes and >13x the largest panel (15), the
  // most the sole caller can send — where 10,000 sparse rows built
  // a 1.17M-char summary. Enumeration/caution caps below bound the
  // spoken length at the bound too.
  let rows: NormRow[] | null = null;
  try {
    if (Array.isArray(rawRows)) {
      // Loop33 (reaudit-loop32-3 §4.2): the length is read once
      // and must be an integer in bound — a lying length trap
      // (-1/null/"1"/2.5) previously spoke "No values were
      // entered" with a critical row behind it. Anything else is
      // unreadable, never empty/all-normal.
      const len: unknown = rawRows.length;
      if (typeof len === "number" && Number.isInteger(len) &&
          len >= 0 && len <= 200) {
        rows = [];
        for (let i = 0; i < len; i++) rows.push(normRow(rawRows[i]));
      }
    }
  } catch {
    rows = null;
  }
  const safeRows = rows ?? [];
  // Censored bounds in plain words (m2): "<54" is spoken "less than
  // 54", never a bare symbol the synthesiser may drop or misread.
  const spokenDisplay = (d: string) =>
    d
      .replace(/^<\s*/, "less than ")
      .replace(/^≤\s*/, "at most ")
      .replace(/^>\s*/, "more than ")
      .replace(/^≥\s*/, "at least ");
  // Loop32: caution name lists are capped with an honest remainder
  // count (exact wording preserved at <=10 names; a real panel has
  // at most 15 analytes and far fewer caution rows).
  const cautionNames = (list: NormRow[]): string =>
    list.slice(0, 10).map((r) => r.name).join(", ") +
    (list.length > 10 ? `, and ${list.length - 10} more` : "");
  const unverifiedRows = safeRows.filter((r) => r.unverified);
  const unverifiedCaution =
    unverifiedRows.length > 0
      ? `Caution: the reference range for ${cautionNames(unverifiedRows)} is unverified — not checked against Harriet Lane or Nelson; confirm with your laboratory.`
      : null;
  const compositeRows = safeRows.filter((r) => r.composite);
  const compositeCaution =
    compositeRows.length > 0
      ? `Caution: ${cautionNames(compositeRows)} ${compositeRows.length === 1 ? "uses" : "use"} a sub-age composite band — the flag can differ from the exact-age limit; check the note on screen.`
      : null;
  // loop29 (reaudit-loop28-3 §4): a junk flag ({}, NaN, "bogus", …)
  // must neither throw nor fold into an all-normal claim. flagLabel()
  // is the safe consumer — it returns "—" for every junk shape (and
  // for "none"), so a known flag is "none" or one with a real label.
  const isKnownFlag = (f: unknown): boolean =>
    f === "none" || (typeof f === "string" && flagLabel(f) !== "—");
  const abnormal = safeRows.filter(
    (r) => r.alert || r.attention ||
      (isKnownFlag(r.flag) && r.flag !== "normal" && r.flag !== "none"),
  );
  // loop30 §4.2 double-count: an alert/attention row carrying flag
  // "normal" is spoken once, as alert/attention — it must not also
  // be counted in "N other value(s) normal". Unreadable rows likewise.
  const normalCount = safeRows.filter(
    (r) => r.flag === "normal" && !r.alert && !r.attention && !r.unreadable,
  ).length;
  // M2: rows with no flag (flag "none" = no reference range, flag null
  // = qualitative) are NOT "within the reference range" — they are
  // spoken as what they are, never folded into an all-normal claim.
  // A junk flag / unreadable row is likewise unflagged, spoken below.
  const unflagged = safeRows.filter(
    (r) => !r.alert && !r.attention &&
      !(isKnownFlag(r.flag) && r.flag !== "normal" && r.flag !== "none") &&
      (r.unreadable || r.flag === "none" || r.flag === null || !isKnownFlag(r.flag)),
  );
  const allNormalPath = rows !== null && abnormal.length === 0 && unflagged.length === 0;
  if (rows === null) {
    parts.push(
      "The result values could not be read, not flagged; check the values against your laboratory's range.",
    );
  } else if (allNormalPath) {
    // m2: the UNVERIFIED caution comes BEFORE any all-normal claim.
    if (unverifiedCaution) parts.push(unverifiedCaution);
    if (compositeCaution) parts.push(compositeCaution);
    parts.push(
      rows.length === 0
        ? "No values were entered."
        : "All entered values are within the reference range.",
    );
  } else {
    // Loop32: enumerate at most 30 abnormal/unflagged rows (a real
    // panel has at most 15), abnormal first as before, and name the
    // remainder honestly instead of speaking an unbounded list.
    // Loop33 (reaudit-loop32-3 §4.3): on abnormal overflow the
    // SELECTION is severity-prioritised (alert/critical first,
    // then attention/category-high, high/low/censored, borderline;
    // stable within a tier) so a late critical is named instead of
    // hiding in the remainder; the selected rows are still spoken
    // in row order. At <=30 abnormal nothing is reordered —
    // legitimate panel speech is byte-preserved.
    const severity = (r: NormRow): number =>
      r.alert || r.flag === "critical-high" || r.flag === "critical-low"
        ? 0
        : r.attention || r.flag === "category-high"
          ? 1
          : r.flag === "borderline"
            ? 3
            : 2;
    const spokenAbnormal = abnormal.length <= 30
      ? abnormal
      : abnormal
          .map((r, i) => ({ r, i }))
          .sort((a, b) => severity(a.r) - severity(b.r) || a.i - b.i)
          .slice(0, 30)
          .sort((a, b) => a.i - b.i)
          .map(({ r }) => r);
    const spokenUnflagged = unflagged.slice(0, 30 - spokenAbnormal.length);
    const notReadAloud =
      abnormal.length + unflagged.length -
      spokenAbnormal.length - spokenUnflagged.length;
    for (const r of spokenAbnormal) {
      const flagWords = r.alert
        ? "alert"
        : r.attention
          ? "attention"
          : flagLabel(r.flag).toLowerCase();
      parts.push(`${r.name}: ${spokenDisplay(r.display)} — ${flagWords}.`);
    }
    for (const r of spokenUnflagged) {
      parts.push(
        r.unreadable
          ? `${r.name}: ${spokenDisplay(r.display)} — could not be read fully, not flagged; check the value against your laboratory's range.`
          : r.flag === "none"
            ? `${r.name}: ${spokenDisplay(r.display)} — no reference range in the app, not flagged; judge it against your laboratory's range.`
            : r.flag === null
              ? `${r.name}: ${spokenDisplay(r.display)} — qualitative result.`
              : `${r.name}: ${spokenDisplay(r.display)} — flag could not be read, not flagged; check the value against your laboratory's range.`,
      );
    }
    if (notReadAloud > 0)
      parts.push(
        `${notReadAloud} more value${notReadAloud === 1 ? " was" : "s were"} not read aloud — check the values on screen.`,
      );
    if (normalCount > 0)
      parts.push(
        abnormal.length === 0 && unflagged.length > 0
          ? `${normalCount} value${normalCount === 1 ? " is" : "s are"} within the reference range.`
          : `${normalCount} other value${normalCount === 1 ? " is" : "s are"} normal.`,
      );
  }
  // m6: the UNVERIFIED label travels into speech (already spoken
  // first on the all-normal path above).
  if (unverifiedCaution && !allNormalPath) parts.push(unverifiedCaution);
  if (compositeCaution && !allNormalPath) parts.push(compositeCaution);
  // A junk note is spoken as unreadable, never thrown/dropped silently;
  // absent-like notes (undefined/null/false/0/blank) stay omitted.
  const rawNote = safeGet(opts, "firstNote");
  const note = text(rawNote);
  // Loop32: an absurdly long note is named too-long, never read
  // verbatim (unbounded speech) and never silently dropped. Real
  // generated notes are a few hundred characters.
  if (note !== null && note.length > 2000)
    parts.push("Note is too long to read aloud — check the note on screen.");
  else if (note !== null) parts.push(note);
  else if (rawNote !== undefined && rawNote !== null && rawNote !== false &&
    rawNote !== 0 && !(typeof rawNote === "string" && rawNote.trim() === ""))
    parts.push("Note could not be read.");
  parts.push("Decision support only — verify against the printed report.");
  return parts.join(" ");
}

export function speakText(text: string, onEnd?: () => void): boolean {
  // loop31 (§4.3): junk text is refused before the utterance
  // constructor; every hostile getter/method lands in the catch.
  if (typeof text !== "string") return false;
  try {
    const s = synth();
    if (!s) return false;
    s.cancel(); // never queue on top of a previous reading
    const g: any = globalThis as any;
    const u = new g.SpeechSynthesisUtterance(text);
    u.lang = "en-GB";
    if (onEnd) {
      u.onend = onEnd;
      u.onerror = onEnd;
    }
    // Prefer an English voice when the browser offers several.
    // Loop32 (reaudit-loop31-3 §4.3): ANY failure in voice
    // selection — getVoices throwing, a revoked voices proxy, a
    // throwing length/element trap, a throwing voice setter —
    // falls back to the default voice and speech still starts,
    // instead of speakText returning false without speaking.
    // Loop33 (reaudit-loop32-3 §4.4): the scan cap was 10,000.
    // Loop34 (reaudit-loop33-3 §4.3): cap raised to 100,000 and
    // a lying SHORT length is probed past. Loop35
    // (reaudit-loop34-3 §4.3): the sparse successor — length
    // claiming 2, nothing at index 2, en-GB at index 7 — still
    // hid the voice, so the claimed length is not read at all:
    // the scan always runs to the 100,000 cap (breaking on
    // en-GB; ~1ms on a genuine list, whose indices past its
    // length are simply empty). Past the cap the earlier
    // English/default voice is used and speech starts — the
    // documented bound, far above any real browser list.
    // Preference en-GB > en-US > en preserved.
    try {
      const v = typeof s.getVoices === "function" ? s.getVoices() : [];
      if (Array.isArray(v)) {
        const langOf = (voice: unknown): string => {
          try {
            const lang = (voice as SpeechSynthesisVoice | null)?.lang;
            return typeof lang === "string" ? lang : "";
          } catch {
            return "";
          }
        };
        let gb: unknown, us: unknown, en: unknown;
        for (let i = 0; i < 100_000; i++) {
          let voice: unknown;
          try { voice = v[i]; } catch { continue; }
          const lang = langOf(voice);
          if (!gb && /^en[-_]GB/i.test(lang)) gb = voice;
          else if (!us && /^en[-_]US/i.test(lang)) us = voice;
          else if (!en && /^en/i.test(lang)) en = voice;
          if (gb) break;
        }
        const chosen = gb ?? us ?? en;
        if (chosen) {
          try { u.voice = chosen; } catch { /* default voice */ }
        }
      }
    } catch { /* speak with the default voice */ }
    s.speak(u);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking(): void {
  try {
    const s = synth();
    if (!s) return;
    s.cancel();
  } catch { /* ignore */ }
}

export function isSpeaking(): boolean {
  try {
    const s = synth();
    return !!s && !!(s.speaking || s.pending);
  } catch {
    return false;
  }
}
