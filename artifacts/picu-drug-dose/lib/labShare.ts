/**
 * Lab Scan — handover summary builder + sharing.
 *
 * The summary is plain text built entirely on-device from values the user
 * confirmed. Sharing uses the Web Share API where available; the fallback
 * copies the text to the clipboard and offers a WhatsApp (wa.me) link.
 * Nothing is sent anywhere until the user themselves taps share.
 */
import { Linking, Platform } from "react-native";

import { AGE_BANDS, AgeBand, LabPanel } from "@/constants/labRanges";
import { FLAG_LABEL, Flag } from "@/lib/labInterpret";

export interface SummaryRow {
  name: string;
  display: string; // "5.9 mmol/L" or the qualitative result text
  flag: Flag | null; // null for qualitative rows
  rangeText?: string;
}

export function buildHandoverSummary(opts: {
  panel: LabPanel;
  band: AgeBand;
  patientLabel?: string;
  rows: SummaryRow[];
  notes: string[];
  ts: number;
}): string {
  const bandLabel = AGE_BANDS.find((b) => b.id === opts.band)?.label ?? opts.band;
  const when = new Date(opts.ts).toLocaleString();
  const lines: string[] = [];
  lines.push(`LAB RESULT — ${opts.panel.title}`);
  lines.push(`Age band: ${bandLabel}${opts.patientLabel ? ` · ${opts.patientLabel}` : ""} · ${when}`);
  lines.push("");
  for (const r of opts.rows) {
    const flag = r.flag && r.flag !== "normal" && r.flag !== "none" ? `  ⚠ ${FLAG_LABEL[r.flag]}` : "";
    lines.push(`• ${r.name}: ${r.display}${flag}`);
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

export type ShareOutcome = "shared" | "copied" | "unavailable";

/** Web Share API → clipboard fallback. Returns what actually happened. */
export async function shareSummaryText(text: string): Promise<ShareOutcome> {
  const g: any = globalThis as any;
  if (Platform.OS === "web" && g.navigator?.share) {
    try {
      await g.navigator.share({ text });
      return "shared";
    } catch {
      /* user cancelled or share failed — fall through to copy */
    }
  }
  if (Platform.OS === "web" && g.navigator?.clipboard?.writeText) {
    try {
      await g.navigator.clipboard.writeText(text);
      return "copied";
    } catch {
      return "unavailable";
    }
  }
  return "unavailable";
}

/** Opens WhatsApp with the summary pre-filled (user picks the recipient). */
export function openWhatsAppShare(text: string): void {
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  Linking.openURL(url).catch(() => {});
}
