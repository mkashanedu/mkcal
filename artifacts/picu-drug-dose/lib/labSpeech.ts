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

import { Flag } from "@/lib/labInterpret";

function synth(): SpeechSynthesis | null {
  if (Platform.OS !== "web") return null;
  const g: any = globalThis as any;
  return typeof g.speechSynthesis !== "undefined" ? g.speechSynthesis : null;
}

export function speechSynthesisSupported(): boolean {
  return synth() !== null;
}

export interface SpokenRow {
  name: string;
  display: string; // "6.8 mmol/L"
  flag: Flag | null; // null = qualitative row (skipped unless abnormal text)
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
  const parts: string[] = [`Lab result. ${opts.panelTitle}.`];
  const abnormal = opts.rows.filter((r) => r.flag && r.flag !== "normal" && r.flag !== "none");
  const normalCount = opts.rows.filter((r) => r.flag === "normal").length;
  if (abnormal.length === 0) {
    parts.push("All entered values are within the reference range.");
  } else {
    for (const r of abnormal) {
      const flagWords = (r.flag ?? "").replace(/-/g, " ");
      parts.push(`${r.name}: ${r.display} — ${flagWords}.`);
    }
    if (normalCount > 0) parts.push(`${normalCount} other value${normalCount === 1 ? " is" : "s are"} normal.`);
  }
  if (opts.firstNote) parts.push(opts.firstNote);
  parts.push("Decision support only — verify against the printed report.");
  return parts.join(" ");
}

export function speakText(text: string, onEnd?: () => void): boolean {
  const s = synth();
  if (!s) return false;
  try {
    s.cancel(); // never queue on top of a previous reading
    const g: any = globalThis as any;
    const u = new g.SpeechSynthesisUtterance(text);
    u.lang = "en-GB";
    if (onEnd) {
      u.onend = onEnd;
      u.onerror = onEnd;
    }
    // Prefer an English voice when the browser offers several.
    const voices = s.getVoices ? s.getVoices() : [];
    const en = voices.find((v: SpeechSynthesisVoice) => /^en[-_]GB/i.test(v.lang)) ??
      voices.find((v: SpeechSynthesisVoice) => /^en[-_]US/i.test(v.lang)) ??
      voices.find((v: SpeechSynthesisVoice) => /^en/i.test(v.lang));
    if (en) u.voice = en;
    s.speak(u);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking(): void {
  const s = synth();
  if (!s) return;
  try {
    s.cancel();
  } catch { /* ignore */ }
}

export function isSpeaking(): boolean {
  const s = synth();
  return !!s && (s.speaking || s.pending);
}
