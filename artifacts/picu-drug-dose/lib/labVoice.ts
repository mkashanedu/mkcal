/**
 * Lab Scan — voice entry for numeric fields (Web Speech API).
 *
 * A mic button per value field starts webkitSpeechRecognition (en-IN
 * first — the user's spoken English — falling back to en-US), and the
 * transcript is parsed into a number: digit forms ("7.35", "1,200") and
 * word forms ("seven point three five", "one hundred twenty") are both
 * handled. The parsed value only FILLS the field — the clinician still
 * checks and confirms every value exactly as before. Where the API is
 * unsupported the button is hidden; nothing degrades.
 */

export function speechSupported(): boolean {
  const g: any = globalThis as any;
  return !!(g.SpeechRecognition || g.webkitSpeechRecognition);
}

const ONES: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19,
};
const TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70,
  eighty: 80, ninety: 90,
};

/** Parse a spoken/typed transcript into a number, or null if none found.
 *  Strict grammar (reaudit W8): the transcript must be ONLY a
 *  well-formed number — pure digits ("7.35", "1,200") or pure number
 *  words ("seven point three five", "one hundred twenty"). Mixed
 *  digit/word forms ("5 point nine", "five point 9") and ungrammatical
 *  word sequences ("twenty twenty", "five five", "hundred hundred",
 *  "five point twenty") are REFUSED, never coerced. */
export function parseSpokenNumber(
  raw: string,
  opts: { ambiguousDotThousands?: boolean } = {},
): number | null {
  if (typeof raw !== "string" || !raw) return null;
  const text = raw.toLowerCase().trim().replace(/\s+/g, " ");
  if (!text) return null;
  // Pure digit form: optional sign word or "-", one number token only.
  // loop23 M1: a thousands first group never starts with 0, so
  // "0,500" / "01,500" are not thousands — voice has no
  // decimal-comma grammar, so they refuse (safe direction) instead
  // of reading a decimal-comma value 1000x as 500/1500.
  const digitForm = /^(minus |negative |-)?([1-9]\d{0,2}(,\d{3})+(\.\d+)?|\d+(\.\d+)?|\.\d+)$/.exec(text);
  if (digitForm) {
    // loop6 M7: the digit form must obey the same ambiguous
    // dot-thousands refusal as typing — "1.500" heard for platelets
    // is 1500 in dot-thousands locales, never silently 1.5.
    const bare = digitForm[2].replace(/,/g, "");
    // loop22 m1: leading zeros do not disambiguate — "001.500" /
    // "0001.000" heard for an ambiguous analyte refuse exactly like
    // "1.500" / "1.000" (integer part >= 1); "000.500" stays legit.
    if (/^0*[1-9]\d*\.000$/.test(bare)) return null;
    if (opts.ambiguousDotThousands && /^0*[1-9]\d*\.\d{3}$/.test(bare)) return null;
    const v = parseFloat(digitForm[2].replace(/,/g, ""));
    // loop21 M2: 400-digit transcript overflowed to Infinity (only NaN
    // was checked) and a tiny nonzero underflowed to a false 0 — both
    // refuse; the field is never filled with "Infinity"/false "0".
    if (!Number.isFinite(v)) return null;
    if (v === 0 && /[1-9]/.test(digitForm[2])) return null;
    return digitForm[1] ? -v : v;
  }
  if (/\d/.test(text)) return null; // mixed digit/word — refuse
  // loop24: a hyphen is only a word joiner between two letters
  // ("twenty-five", "minus-five"). Any other hyphen — leading,
  // trailing, spaced or doubled — is a sign glyph, and replacing it
  // with a space silently DROPPED the sign: "-five" read +5 and
  // "five point -five" read 5.5 (digit form already refuses
  // "--5"/"- 5"; unicode minus refuses). Refuse, never drop a sign.
  if (/(^|[^a-z])-|-([^a-z]|$)/.test(text)) return null;
  const tokens = text.replace(/-/g, " ").split(" ").filter(Boolean);
  let i = 0;
  let negative = false;
  if (tokens[i] === "minus" || tokens[i] === "negative") { negative = true; i++; }
  if (i >= tokens.length) return null;
  // Integer part grammar:
  //   [ones(1-9) thousand] [ones(1-9) hundred [and]] [tens [ones(1-9)] | teen/ones]
  // with at least one component; "zero" only alone.
  const ones19 = (t?: string) => t !== undefined && t in ONES && ONES[t] >= 1;
  let whole = 0;
  let sawInt = false;
  const parseUnder1000 = (): boolean => {
    let part = 0;
    let saw = false;
    if (ones19(tokens[i]) && ONES[tokens[i]] < 10 && tokens[i + 1] === "hundred") {
      part += ONES[tokens[i]] * 100;
      i += 2;
      saw = true;
      // m1: "and" is consumed only when a tens/ones group follows —
      // a trailing "one hundred and" is incomplete and refuses.
      if (tokens[i] === "and" && (tokens[i + 1] in TENS || ones19(tokens[i + 1]))) i++;
    }
    if (tokens[i] !== undefined && tokens[i] in TENS) {
      part += TENS[tokens[i]];
      i++;
      saw = true;
      if (ones19(tokens[i]) && ONES[tokens[i]] < 10) { part += ONES[tokens[i]]; i++; }
    } else if (ones19(tokens[i])) {
      part += ONES[tokens[i]];
      i++;
      saw = true;
    }
    if (saw) whole += part;
    return saw;
  };
  if (tokens[i] === "zero") {
    i++;
    sawInt = true;
  } else {
    // thousands group: under-1000 followed by "thousand"
    const save = i;
    const saveWhole = whole;
    if (parseUnder1000() && tokens[i] === "thousand") {
      whole = (whole - saveWhole) * 1000 + saveWhole;
      i++;
      sawInt = true;
      // m1: trailing "one thousand and" refuses (see hundred above).
      if (tokens[i] === "and" && (tokens[i + 1] in TENS || ones19(tokens[i + 1]) ||
          (ones19(tokens[i + 1]) && tokens[i + 2] === "hundred"))) i++;
      if (i < tokens.length && tokens[i] !== "point" && tokens[i] !== "decimal") {
        if (!parseUnder1000()) return null;
      }
    } else {
      i = save;
      whole = saveWhole;
      sawInt = parseUnder1000();
    }
  }
  if (!sawInt) return null;
  let fracDigits = "";
  if (tokens[i] === "point" || tokens[i] === "decimal") {
    i++;
    if (i >= tokens.length) return null;
    for (; i < tokens.length; i++) {
      const t = tokens[i];
      if (!(t in ONES) || ONES[t] >= 10) return null; // fraction: single digits only
      fracDigits += String(ONES[t]);
    }
    if (!fracDigits) return null;
  }
  if (i !== tokens.length) return null; // trailing junk / repeated groups
  const value = fracDigits ? parseFloat(`${whole}.${fracDigits}`) : whole;
  if (!Number.isFinite(value)) return null;
  // Spoken tiny nonzero underflowing to 0 refuses (loop21 M2).
  if (value === 0 && (whole !== 0 || /[1-9]/.test(fracDigits))) return null;
  return negative ? -value : value;
}

export interface VoiceSession {
  stop: () => void;
}

/**
 * Start one recognition session. onResult receives the parsed number (or
 * null when nothing parseable was heard); onEnd fires when recognition
 * stops for any reason. Returns null when unsupported.
 */
export function startVoiceEntry(
  onResult: (value: number | null, transcript: string) => void,
  onEnd: () => void,
  opts: { ambiguousDotThousands?: boolean } = {},
): VoiceSession | null {
  const g: any = globalThis as any;
  const Ctor = g.SpeechRecognition || g.webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  let ended = false;
  let cancelled = false;
  // loop9 M3: at most ONE transcript per session — a second
  // onresult, or a result after onerror, never overwrites the field.
  let delivered = false;
  const finish = () => { if (!ended) { ended = true; onEnd(); } };
  rec.onresult = (ev: any) => {
    if (cancelled || delivered || ended) return;
    delivered = true;
    const transcript = ev?.results?.[0]?.[0]?.transcript ?? "";
    onResult(parseSpokenNumber(String(transcript), opts), String(transcript));
  };
  rec.onerror = () => { cancelled = true; finish(); };
  rec.onend = finish;
  const tryLang = (lang: string, fallback?: string) => {
    rec.lang = lang;
    try {
      rec.start();
    } catch {
      if (fallback) tryLang(fallback);
      else finish();
    }
  };
  tryLang("en-IN", "en-US");
  return {
    stop: () => {
      cancelled = true;
      try { rec.stop(); } catch { /* already stopped */ }
      finish();
    },
  };
}
