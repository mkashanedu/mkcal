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

/** Parse a spoken/typed transcript into a number, or null if none found. */
export function parseSpokenNumber(raw: string): number | null {
  if (!raw) return null;
  const text = raw.toLowerCase().trim();
  // 1) digit form — first number-like token (handles "7.35", "1,200", ".5")
  const digitMatch = text.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
  if (digitMatch) {
    const v = parseFloat(digitMatch[0]);
    if (!Number.isNaN(v)) return v;
  }
  // 2) word form — "one hundred twenty three point four five"
  const tokens = text.replace(/-/g, " ").split(/\s+/).filter(Boolean);
  let intPart = 0;
  let current = 0;
  let fracDigits = "";
  let inFrac = false;
  let sawAny = false;
  for (const tok of tokens) {
    if (tok === "point" || tok === "decimal") { inFrac = true; continue; }
    if (inFrac) {
      if (tok in ONES && ONES[tok] < 10) { fracDigits += String(ONES[tok]); sawAny = true; }
      continue;
    }
    if (tok in ONES) { current += ONES[tok]; sawAny = true; }
    else if (tok in TENS) { current += TENS[tok]; sawAny = true; }
    else if (tok === "hundred") { current = (current || 1) * 100; sawAny = true; }
    else if (tok === "thousand") { intPart += (current || 1) * 1000; current = 0; sawAny = true; }
    else if (tok === "and") { continue; }
  }
  if (!sawAny) return null;
  const whole = intPart + current;
  const value = fracDigits ? parseFloat(`${whole}.${fracDigits}`) : whole;
  return Number.isNaN(value) ? null : value;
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
): VoiceSession | null {
  const g: any = globalThis as any;
  const Ctor = g.SpeechRecognition || g.webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  let ended = false;
  const finish = () => { if (!ended) { ended = true; onEnd(); } };
  rec.onresult = (ev: any) => {
    const transcript = ev?.results?.[0]?.[0]?.transcript ?? "";
    onResult(parseSpokenNumber(String(transcript)), String(transcript));
  };
  rec.onerror = finish;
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
      try { rec.stop(); } catch { /* already stopped */ }
      finish();
    },
  };
}
