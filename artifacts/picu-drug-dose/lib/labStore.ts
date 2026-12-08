/**
 * Lab Scan — on-device persistence: result history, custom lab ranges and
 * the tool's language preference.
 *
 * Everything stays on this device (AsyncStorage — the same pattern as the
 * Chest Drain Tracker). No patient data is uploaded anywhere by this file;
 * the only way data leaves the device is the user tapping Share themselves.
 * History values are stored in each analyte's PRIMARY unit so trends and
 * deltas are never corrupted by unit toggles.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

import { AgeBand, RangeSet } from "@/constants/labRanges";
import { LabEntryLite } from "@/lib/labCalc";

const HISTORY_KEY = "lab_scan_history_v1";
const CUSTOM_KEY = "lab_scan_custom_ranges_v1";
const LANG_KEY = "lab_scan_lang_v1";
const NOTES_KEY = "lab_scan_panel_notes_v1";
const MAX_HISTORY = 200;

export interface LabHistoryEntry extends LabEntryLite {
  id: string;
  band: AgeBand;
  /** free-text label typed by the user (e.g. bed number) — optional */
  patientLabel?: string;
}

// ─── History ─────────────────────────────────────────────────────────────────
export async function loadHistory(): Promise<LabHistoryEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export async function saveHistoryEntry(
  entry: Omit<LabHistoryEntry, "id">,
): Promise<LabHistoryEntry[]> {
  const all = await loadHistory();
  const withId: LabHistoryEntry = {
    ...entry,
    id: `${entry.ts}-${Math.random().toString(36).slice(2, 8)}`,
  };
  const next = [withId, ...all].slice(0, MAX_HISTORY);
  try {
    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    /* storage full/unavailable — history is a convenience, never block care */
  }
  return next;
}

export async function deleteHistoryEntry(id: string): Promise<LabHistoryEntry[]> {
  const all = await loadHistory();
  const next = all.filter((e) => e.id !== id);
  try {
    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch { /* ignore */ }
  return next;
}

export async function clearHistory(): Promise<void> {
  try {
    await AsyncStorage.removeItem(HISTORY_KEY);
  } catch { /* ignore */ }
}

/** Replace the whole history (Data Backup import — caller validates first). */
export async function replaceHistory(entries: LabHistoryEntry[]): Promise<void> {
  try {
    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY)));
  } catch { /* ignore */ }
}

// ─── Custom lab ranges ───────────────────────────────────────────────────────
/** key: `${panelId}:${analyteId}` → per-band overrides (primary unit) */
export type CustomRanges = Record<string, Partial<Record<AgeBand, RangeSet>>>;

export function customKey(panelId: string, analyteId: string): string {
  return `${panelId}:${analyteId}`;
}

export async function loadCustomRanges(): Promise<CustomRanges> {
  try {
    const raw = await AsyncStorage.getItem(CUSTOM_KEY);
    if (!raw) return {};
    const obj = JSON.parse(raw);
    return obj && typeof obj === "object" ? obj : {};
  } catch {
    return {};
  }
}

export async function saveCustomRanges(all: CustomRanges): Promise<void> {
  try {
    await AsyncStorage.setItem(CUSTOM_KEY, JSON.stringify(all));
  } catch { /* ignore */ }
}

export function getCustomRange(
  customs: CustomRanges,
  panelId: string,
  analyteId: string,
  band: AgeBand,
): RangeSet | null {
  return customs[customKey(panelId, analyteId)]?.[band] ?? null;
}

// ─── Per-panel unit notes ────────────────────────────────────────────────────
/** panelId → free-text note written by the unit (e.g. local escalation rule) */
export type PanelNotes = Record<string, string>;

export async function loadPanelNotes(): Promise<PanelNotes> {
  try {
    const raw = await AsyncStorage.getItem(NOTES_KEY);
    if (!raw) return {};
    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== "object") return {};
    const out: PanelNotes = {};
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === "string" && v.trim() !== "") out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export async function savePanelNotes(all: PanelNotes): Promise<void> {
  try {
    await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(all));
  } catch { /* ignore */ }
}

// ─── Language preference ─────────────────────────────────────────────────────
export type LabLang = "en" | "ur";

export async function loadLabLang(): Promise<LabLang> {
  try {
    const v = await AsyncStorage.getItem(LANG_KEY);
    return v === "ur" ? "ur" : "en";
  } catch {
    return "en";
  }
}

export async function saveLabLang(lang: LabLang): Promise<void> {
  try {
    await AsyncStorage.setItem(LANG_KEY, lang);
  } catch { /* ignore */ }
}
