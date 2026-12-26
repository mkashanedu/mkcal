/**
 * Lab Scan — handover summary builder + sharing.
 *
 * The summary is plain text built entirely on-device from values the user
 * confirmed. Sharing uses the Web Share API where available; the fallback
 * copies the text to the clipboard and offers a WhatsApp (wa.me) link.
 * Nothing is sent anywhere until the user themselves taps share.
 */
import { Linking, Platform } from "react-native";

import { AGE_BANDS, AgeBand, LabPanel } from "../constants/labRanges";
import { Flag, flagLabel } from "./labInterpret";

export interface SummaryRow {
  name: string;
  display: string; // "5.9 mmol/L" or the qualitative result text
  flag: Flag | null; // null for qualitative rows
  rangeText?: string;
  /** range not verified against HL/Nelson — label must travel (M10) */
  unverified?: boolean;
  /** qualitative alert result (M12) */
  alert?: boolean;
  /** moderate qualitative positive (M-1) */
  attention?: boolean;
  /** range is a local custom override, not published (M-5) */
  custom?: boolean;
  /** sub-age composite band caveat must travel (M-2) */
  composite?: boolean;
  /** HL exact-age sub-age used for this row (2026-12-26) — replaces
   *  the composite caveat; never both */
  exactLabel?: string;
}

export function buildHandoverSummary(opts: {
  panel: LabPanel;
  band: AgeBand;
  /** formatted exact age ("15 days") when entered */
  ageText?: string;
  sex?: string;
  patientLabel?: string;
  rows: SummaryRow[];
  notes: string[];
  ts: number;
}): string {
  const bandLabel = AGE_BANDS.find((b) => b.id === opts.band)?.label ?? opts.band;
  const when = new Date(opts.ts).toLocaleString();
  const lines: string[] = [];
  lines.push(`LAB RESULT — ${opts.panel.title}`);
  lines.push(`Age band: ${bandLabel}${opts.ageText ? ` · exact age ${opts.ageText}` : ""}${opts.sex && opts.sex !== "unspecified" ? ` · ${opts.sex}` : ""}${opts.patientLabel ? ` · ${opts.patientLabel}` : ""} · ${when}`);
  lines.push("");
  for (const r of opts.rows) {
    const flag = r.alert
      ? "  ⚠ ALERT"
      : r.attention
        ? "  ⚠ ATTENTION"
        : r.flag && r.flag !== "normal" && r.flag !== "none"
          ? `  ⚠ ${flagLabel(r.flag)}`
          : "";
    const unv = r.unverified ? "  [UNVERIFIED RANGE]" : "";
    // loop14 m3: under a custom range the exact-age composite note
    // no longer describes the flagging limit — do not attach it.
    const composite = r.composite && !r.custom && !r.exactLabel;
    const exactNote = r.exactLabel && !r.custom ? `; exact age: ${r.exactLabel}` : "";
    const range = r.rangeText
      ? ` (${r.custom ? "Custom lab range " : ""}${r.rangeText}${composite ? "; sub-age composite band — check exact-age limit" : ""}${exactNote})`
      : composite
        ? " (sub-age composite band — check exact-age limit)"
        : exactNote
          ? ` (${exactNote.slice(2)})`
          : "";
    lines.push(`• ${r.name}: ${r.display}${flag}${range}${unv}`);
  }
  if (opts.notes.length > 0) {
    lines.push("");
    lines.push("Interpretation:");
    for (const n of opts.notes) lines.push(`- ${n}`);
  }
  lines.push("");
  lines.push("Decision support only — values confirmed by the clinician against the original report. Reference: " + opts.panel.reference);
  return lines.join("\n");
}

export type ShareOutcome = "shared" | "copied" | "cancelled" | "unavailable" | "failed";

/** Web Share API → clipboard fallback. Returns what actually happened.
 *  A user CANCEL of the share sheet is final (loop6 m6) — it must
 *  never fall through to silently copying the summary. */
export async function shareSummaryText(text: string): Promise<ShareOutcome> {
  const g: any = globalThis as any;
  if (Platform.OS === "web" && g.navigator?.share) {
    try {
      await g.navigator.share({ text });
      return "shared";
    } catch (e: any) {
      if (e && (e.name === "AbortError" || e.code === 20)) return "cancelled";
      // loop9 M7: a genuine share failure is REPORTED — the summary
      // is never silently rerouted to clipboard/WhatsApp; the user
      // chooses the fallback destination themselves.
      return "failed";
    }
  }
  if (Platform.OS === "web" && g.navigator?.clipboard?.writeText) {
    try {
      await g.navigator.clipboard.writeText(text);
      return "copied";
    } catch {
      return "failed";
    }
  }
  return "unavailable";
}

/** Opens WhatsApp with the summary pre-filled (user picks the
 *  recipient). Returns false when the open failed so the caller can
 *  say so instead of swallowing it (loop6 m6). */
export async function openWhatsAppShare(text: string): Promise<boolean> {
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}
