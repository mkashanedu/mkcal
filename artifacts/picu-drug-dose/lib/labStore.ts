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

import { AgeBand, LAB_PANELS, LabSex, RangeSet } from "../constants/labRanges";
import { ageBandForDays, isValidAgeDays } from "./labSubAge";
import { LabEntryLite } from "./labCalc";
import { makeSerialQueue } from "./labMutex";
import { PLAUSIBILITY, plausibilityError } from "./labParse";

const HISTORY_KEY = "lab_scan_history_v1";
/** exported for backup rollback byte-restore only */
export const LAB_HISTORY_STORAGE_KEY = HISTORY_KEY;
const CUSTOM_KEY = "lab_scan_custom_ranges_v1";
const LANG_KEY = "lab_scan_lang_v1";
const NOTES_KEY = "lab_scan_panel_notes_v1";
const MAX_HISTORY = 200;
/** Retention cap for preserved unreadable entries (loop8 M6): beyond
 *  this they are not kept; the load warning states the cap and the UI
 *  offers an explicit purge — payloads never accumulate forever. */
export const MAX_DROPPED_RAW = 20;
export const MAX_DROPPED_KEYS = 50;

export interface LabHistoryEntry extends LabEntryLite {
  id: string;
  band: AgeBand;
  /** sex selected at confirmation — history flags must match results (M10) */
  sex?: LabSex;
  /** exact age in days entered at confirmation (2026-12-26) — history
   *  flags must re-flag at the same exact age, never silently drop
   *  back to the sub-age composite. Absent = band-only entry. */
  ageDays?: number;
  /** censored inequality per analyte id — "<2" must never become "2" (M6) */
  censored?: Record<string, "<" | ">" | "≤" | "≥">;
  /** free-text label typed by the user (e.g. bed number) — optional */
  patientLabel?: string;
}

const AGE_BAND_IDS = ["neonate", "infant", "child", "adolescent", "adult"];

/**
 * Shape-validate one stored/imported history entry (L5; loop6 m5:
 * reject-don't-repair, same rule as the queue — unknown panel, future
 * timestamp, over-long/control-character label, bogus sex, unknown
 * analyte, implausible/negative/huge numeric, or a qualitative string
 * that is not a listed option all REJECT the entry instead of being
 * silently repaired into a plausible-looking record).
 */
export function sanitizeHistoryEntry(e: unknown, now: number = Date.now()): LabHistoryEntry | null {
  if (!e || typeof e !== "object" || Array.isArray(e)) return null;
  const x = e as Record<string, unknown>;
  if (typeof x.id !== "string" || x.id.length === 0 || x.id.length > 80) return null;
  const panel = typeof x.panelId === "string" ? LAB_PANELS.find((p) => p.id === x.panelId) : undefined;
  if (!panel) return null;
  if (typeof x.ts !== "number" || !Number.isFinite(x.ts) || x.ts <= 0 || x.ts > now + 5 * 60_000)
    return null;
  if (!AGE_BAND_IDS.includes(String(x.band))) return null;
  if (
    x.sex !== undefined && x.sex !== null &&
    x.sex !== "male" && x.sex !== "female" && x.sex !== "unspecified"
  )
    return null;
  // Exact age: junk or a band that contradicts it rejects the entry
  // (reject-don't-repair) — never re-flag a stored result at a
  // different age than the one it was confirmed under.
  let ageDays: number | undefined;
  if (x.ageDays !== undefined && x.ageDays !== null) {
    if (!isValidAgeDays(x.ageDays)) return null;
    if (ageBandForDays(x.ageDays) !== x.band) return null;
    ageDays = x.ageDays;
  }
  let patientLabel: string | undefined;
  if (x.patientLabel !== undefined && x.patientLabel !== null) {
    if (typeof x.patientLabel !== "string") return null;
    const label = x.patientLabel.trim();
    if (label.length > 80 || /[\u0000-\u001f\u007f]/.test(label)) return null;
    patientLabel = label || undefined;
  }
  if (!x.values || typeof x.values !== "object" || Array.isArray(x.values)) return null;
  const values: Record<string, number | string> = {};
  for (const [k, v] of Object.entries(x.values as Record<string, unknown>)) {
    const analyte = panel.analytes.find((a) => a.id === k);
    if (!analyte || analyte.kind === "note") return null;
    if (analyte.kind === "qualitative") {
      if (typeof v !== "string" || !(analyte.options ?? []).includes(v)) return null;
      values[k] = v;
    } else {
      if (typeof v !== "number" || plausibilityError(k, v)) return null;
      values[k] = v;
    }
  }
  if (Object.keys(values).length === 0) return null;
  const censored: Record<string, "<" | ">" | "≤" | "≥"> = {};
  if (x.censored !== undefined && x.censored !== null) {
    if (typeof x.censored !== "object" || Array.isArray(x.censored)) return null;
    for (const [k, v] of Object.entries(x.censored as Record<string, unknown>)) {
      if (!(k in values) || typeof values[k] !== "number") return null;
      if (v !== "<" && v !== ">" && v !== "≤" && v !== "≥") return null;
      censored[k] = v;
    }
  }
  return {
    id: x.id,
    ts: x.ts,
    panelId: panel.id,
    band: x.band as AgeBand,
    sex: x.sex === "male" || x.sex === "female" ? x.sex : "unspecified",
    ageDays,
    censored: Object.keys(censored).length ? censored : undefined,
    patientLabel,
    values,
  };
}

// ─── History ─────────────────────────────────────────────────────────────────
export interface LoadHistoryResult {
  items: LabHistoryEntry[];
  /** storage read/parse failed — items is NOT proof history is empty */
  loadFailed: boolean;
  /** stored entries dropped by sanitisation/cap/dedup */
  dropped: number;
  /** raw dropped entries — preserved verbatim on writes (loop7 m6) so
   *  a save/delete never permanently deletes them without clear-all */
  droppedRaw: unknown[];
}

export async function loadHistoryResult(): Promise<LoadHistoryResult> {
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(HISTORY_KEY);
  } catch {
    return { items: [], loadFailed: true, dropped: 0, droppedRaw: [] };
  }
  if (!raw) return { items: [], loadFailed: false, dropped: 0, droppedRaw: [] };
  let arr: unknown;
  try {
    arr = JSON.parse(raw);
  } catch {
    return { items: [], loadFailed: true, dropped: 0, droppedRaw: [] };
  }
  if (!Array.isArray(arr)) return { items: [], loadFailed: true, dropped: 0, droppedRaw: [] };
  const seen = new Set<string>();
  const items: LabHistoryEntry[] = [];
  const droppedRaw: unknown[] = [];
  let dropped = 0;
  for (const e of arr) {
    const h = sanitizeHistoryEntry(e);
    if (!h || seen.has(h.id) || items.length >= MAX_HISTORY) {
      dropped++;
      // loop9 m4: unreadable payloads expire after 30 days (like the
      // queue) instead of being preserved forever until manual purge.
      const ts = e && typeof e === "object" ? (e as Record<string, unknown>).ts : undefined;
      const preservable = typeof ts === "number" && Number.isFinite(ts) &&
        ts >= Date.now() - 30 * 24 * 3600_000 && ts <= Date.now() + 5 * 60_000;
      if (preservable && droppedRaw.length < MAX_DROPPED_RAW) droppedRaw.push(e);
      continue;
    }
    seen.add(h.id);
    items.push(h);
  }
  return { items, loadFailed: false, dropped, droppedRaw };
}

export async function loadHistory(): Promise<LabHistoryEntry[]> {
  return (await loadHistoryResult()).items;
}

const historyWrites = makeSerialQueue();
const storeWrites = makeSerialQueue();

/**
 * Persist failure is SURFACED, never swallowed (loop4 W7): these
 * return null/false when the write failed, so the UI can never claim
 * "saved to history" for an entry that will vanish on reload.
 */
export type SaveHistoryResult =
  | { ok: true; history: LabHistoryEntry[] }
  | { ok: false; reason: "full" | "invalid" | "storage"; message: string };

/**
 * Save with NO silent loss (loop6 W2/W3): serialised load-modify-write,
 * a full history refuses instead of evicting the oldest entry, an
 * entry that sanitisation would drop on reload is refused up front,
 * and a failed read refuses rather than overwriting blind.
 */
export async function saveHistoryEntryChecked(
  entry: Omit<LabHistoryEntry, "id">,
): Promise<SaveHistoryResult> {
  return historyWrites(async () => {
    const loaded = await loadHistoryResult();
    if (loaded.loadFailed)
      return { ok: false, reason: "storage" as const, message: "history could not be read from this device, so this result was NOT saved (saving blind could overwrite saved results)" };
    const withId: LabHistoryEntry = {
      ...entry,
      id: `${entry.ts}-${Math.random().toString(36).slice(2, 8)}`,
    };
    if (!sanitizeHistoryEntry(withId))
      return { ok: false, reason: "invalid" as const, message: "this result could not be stored in a form that would survive a reload, so it was NOT saved to history" };
    if (loaded.items.length >= MAX_HISTORY)
      return { ok: false, reason: "full" as const, message: `history is full (${MAX_HISTORY} results) — this result was NOT saved and no older result was deleted to make room; delete old history entries, then re-confirm` };
    const next = [withId, ...loaded.items];
    try {
      await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify([...next, ...loaded.droppedRaw]));
      return { ok: true, history: next };
    } catch {
      return { ok: false, reason: "storage" as const, message: "device storage failed, so this result was NOT saved to history" };
    }
  });
}

export async function saveHistoryEntry(
  entry: Omit<LabHistoryEntry, "id">,
): Promise<LabHistoryEntry[] | null> {
  const r = await saveHistoryEntryChecked(entry);
  return r.ok ? r.history : null;
}

export async function deleteHistoryEntry(id: string): Promise<LabHistoryEntry[] | null> {
  return historyWrites(async () => {
    const loaded = await loadHistoryResult();
    if (loaded.loadFailed) return null;
    // loop8 m5: deleting a non-existent id is NOT success.
    if (!loaded.items.some((e) => e.id === id)) return null;
    const next = loaded.items.filter((e) => e.id !== id);
    try {
      await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify([...next, ...loaded.droppedRaw]));
      return next;
    } catch {
      return null;
    }
  });
}

export async function clearHistory(): Promise<boolean> {
  return historyWrites(async () => {
    try {
      await AsyncStorage.removeItem(HISTORY_KEY);
      return true;
    } catch {
      return false;
    }
  });
}

/** Replace the whole history (Data Backup import). All-or-nothing:
 *  any invalid entry or an over-cap import returns false and writes
 *  NOTHING — a partial restore must never silently drop records. */
export async function replaceHistory(entries: LabHistoryEntry[]): Promise<boolean> {
  if (!Array.isArray(entries) || entries.length > MAX_HISTORY) return false;
  const clean = entries.map((e) => sanitizeHistoryEntry(e));
  if (clean.some((e) => e === null)) return false;
  if (new Set(clean.map((e) => e!.id)).size !== clean.length) return false;
  return historyWrites(async () => {
    // loop9 W5: preserved dropped-raw entries survive an import —
    // preserved entries expire after 30 days (no/old timestamp = not preserved); explicit purge deletes sooner. Unreadable store refuses.
    const loaded = await loadHistoryResult();
    if (loaded.loadFailed) return false;
    try {
      await AsyncStorage.setItem(
        HISTORY_KEY, JSON.stringify([...clean, ...loaded.droppedRaw.slice(0, MAX_DROPPED_RAW)]));
      return true;
    } catch {
      return false;
    }
  });
}

/** Explicit purge of preserved unreadable history entries (loop8 M6):
 *  rewrites storage with only the readable entries. False = storage
 *  failed / unreadable, nothing claimed deleted. */
export async function purgeDroppedHistory(): Promise<boolean> {
  return historyWrites(async () => {
    const loaded = await loadHistoryResult();
    if (loaded.loadFailed) return false;
    try {
      await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(loaded.items));
      return true;
    } catch {
      return false;
    }
  });
}

/** Run fn inside the history serial queue (loop8 m2): backup
 *  export/import snapshots can never race a confirm-save. */
export function runHistoryWriteExclusive<T>(fn: () => Promise<T>): Promise<T> {
  return historyWrites(fn);
}

/**
 * Atomic backup import of history + a second write (profiles):
 * snapshot, replace, run `after`, roll history back byte-for-byte if
 * `after` throws — all inside the history serial queue, so a
 * concurrent confirm-save lands wholly before or wholly after the
 * import and is never rolled back over (loop8 m2).
 */
export type ReplaceHistoryResult =
  | { ok: true; preservedDroppedRaw: number }
  | { ok: false; stage: "invalid" | "duplicate" | "history" | "after" | "snapshot";
      /** true only when the byte-for-byte rollback actually landed;
       *  false = history may already be the imported one (loop9 W5:
       *  the caller must never claim "nothing was changed" then) */
      rolledBack: boolean };

export async function replaceHistoryAndRun(
  entries: LabHistoryEntry[],
  after: () => Promise<void>,
  hooks?: {
    /** loop10 W3: runs INSIDE the history serial queue, after the
     *  current history is read whole and BEFORE anything is written.
     *  Return false to abort with stage "snapshot" (nothing changed)
     *  — e.g. the Undo snapshot could not be read whole, or the data
     *  changed since the confirm card was shown. */
    beforeReplace?: (current: {
      history: LabHistoryEntry[]; droppedRaw: unknown[];
    }) => Promise<boolean>;
  },
): Promise<ReplaceHistoryResult> {
  if (!Array.isArray(entries) || entries.length > MAX_HISTORY)
    return { ok: false, stage: "invalid", rolledBack: true };
  const clean = entries.map((e) => sanitizeHistoryEntry(e));
  if (clean.some((e) => e === null))
    return { ok: false, stage: "invalid", rolledBack: true };
  if (new Set(clean.map((e) => e!.id)).size !== clean.length)
    return { ok: false, stage: "duplicate", rolledBack: true };
  return historyWrites(async (): Promise<ReplaceHistoryResult> => {
    let prevRaw: string | null;
    // loop9 W5 + loop10 M5: dropped-raw preserved across import,
    // expiring after 30 days or on explicit purge (wording matches);
    // an unreadable store refuses rather than deleting.
    const loaded = await loadHistoryResult();
    if (loaded.loadFailed) return { ok: false, stage: "history", rolledBack: true };
    const preserved = loaded.droppedRaw.slice(0, MAX_DROPPED_RAW);
    if (hooks?.beforeReplace) {
      let proceed = false;
      try {
        proceed = await hooks.beforeReplace({
          history: loaded.items, droppedRaw: loaded.droppedRaw,
        });
      } catch { proceed = false; }
      if (!proceed)
        return { ok: false, stage: "snapshot", rolledBack: true };
    }
    try {
      prevRaw = await AsyncStorage.getItem(HISTORY_KEY);
      await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify([...clean, ...preserved]));
    } catch {
      return { ok: false, stage: "history", rolledBack: true };
    }
    try {
      await after();
      return { ok: true, preservedDroppedRaw: preserved.length };
    } catch {
      let rolledBack = false;
      try {
        if (prevRaw !== null) await AsyncStorage.setItem(HISTORY_KEY, prevRaw);
        else await AsyncStorage.removeItem(HISTORY_KEY);
        rolledBack = true;
      } catch { rolledBack = false; }
      return { ok: false, stage: "after", rolledBack };
    }
  });
}

// ─── Custom lab ranges ───────────────────────────────────────────────────────
/**
 * key: `${panelId}:${analyteId}` → per-band, per-SEX overrides (primary
 * unit). Sex-keyed (reaudit W8): a range set for one sex never applies
 * to the other. Legacy stored band→RangeSet entries migrate to the
 * "unspecified" sex slot only.
 */
export type CustomRanges = Record<
  string,
  Partial<Record<AgeBand, Partial<Record<LabSex, RangeSet>>>>
>;

export function customKey(panelId: string, analyteId: string): string {
  return `${panelId}:${analyteId}`;
}

function sanitizeRangeSet(r: unknown, analyteId?: string): RangeSet | null {
  if (!r || typeof r !== "object" || Array.isArray(r)) return null;
  const x = r as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
  // A present-but-non-numeric threshold rejects the set (loop7 server-
  // silent-drop class): it must not vanish into "no critical".
  for (const k of ["critLow", "critHigh", "catHigh", "borderlineLow"])
    if (x[k] !== undefined && x[k] !== null && num(x[k]) === undefined) return null;
  const low = num(x.low), high = num(x.high);
  if (low === undefined || high === undefined || low >= high) return null;
  const critLow = num(x.critLow), critHigh = num(x.critHigh), catHigh = num(x.catHigh);
  const borderlineLow = num(x.borderlineLow);
  if (critLow !== undefined && critLow >= low) return null;
  if (critHigh !== undefined && critHigh <= high) return null;
  if (catHigh !== undefined && catHigh <= high) return null;
  if (catHigh !== undefined && critHigh !== undefined && catHigh > critHigh) return null;
  if (borderlineLow !== undefined && borderlineLow >= low) return null;
  // loop7 m3: unbounded bounds rejected. Window = plausibility range
  // expanded by its own width each side (sentinels 0 / 9999 allowed —
  // ceiling/floor unused bounds); absolute cap when no entry exists.
  const bounds = [low, high, critLow, critHigh, catHigh, borderlineLow]
    .filter((v): v is number => v !== undefined);
  // loop27: own-key lookup — a prototype-key id is an unknown analyte.
  const plaus = analyteId && Object.prototype.hasOwnProperty.call(PLAUSIBILITY, analyteId)
    ? PLAUSIBILITY[analyteId] : undefined;
  for (const b of bounds) {
    if (b === 0 || b === 9999) continue;
    if (plaus) {
      const w = Math.max(plaus.max - plaus.min, 1);
      if (b < plaus.min - w || b > plaus.max + w) return null;
    } else if (Math.abs(b) > 10_000_000) return null;
  }
  return { low, high, critLow, critHigh, catHigh, borderlineLow };
}

/** Shape-validate stored/imported custom ranges (L5/W8; loop7 m3:
 *  unknown panel:analyte keys and non-numeric analytes are dropped). */
export function sanitizeCustomRanges(obj: unknown): CustomRanges {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return {};
  const out: CustomRanges = {};
  for (const [key, perBand] of Object.entries(obj as Record<string, unknown>)) {
    const parts = key.split(":");
    // loop9 m4: "panel:analyte:extra" is a dead key getCustomRange
    // can never match — reject it (counted dropped + purgeable),
    // never keep it as a live-looking custom.
    if (parts.length !== 2) continue;
    const [panelId, analyteId] = parts;
    const panel = LAB_PANELS.find((x) => x.id === panelId);
    const analyte = panel?.analytes.find((a) => a.id === analyteId);
    if (!panel || !analyte || analyte.kind !== "numeric") continue;
    if (!perBand || typeof perBand !== "object" || Array.isArray(perBand)) continue;
    const bands: Partial<Record<AgeBand, Partial<Record<LabSex, RangeSet>>>> = {};
    for (const band of AGE_BAND_IDS as AgeBand[]) {
      const entry = (perBand as Record<string, unknown>)[band];
      if (!entry || typeof entry !== "object") continue;
      const sexes: Partial<Record<LabSex, RangeSet>> = {};
      // Legacy shape: band → RangeSet directly (has numeric low/high).
      const legacy = sanitizeRangeSet(entry, analyteId);
      if (legacy) sexes.unspecified = legacy;
      for (const sex of ["male", "female", "unspecified"] as LabSex[]) {
        const r = sanitizeRangeSet((entry as Record<string, unknown>)[sex], analyteId);
        if (r) sexes[sex] = r;
      }
      if (Object.keys(sexes).length) bands[band] = sexes;
    }
    if (Object.keys(bands).length) out[key] = bands;
  }
  return out;
}

export interface LoadCustomRangesResult {
  items: CustomRanges;
  /** read/parse failed — items {} is NOT proof nothing is stored;
   *  saving in this state would overwrite every stored custom (W2) */
  loadFailed: boolean;
  /** stored keys dropped by sanitisation (unknown/invalid) */
  dropped: number;
}

/** Count stored keys sanitisation would drop (for droppedRaw-style
 *  preservation accounting — the raw object is re-merged on save). */
function countDroppedCustomKeys(rawObj: unknown, clean: CustomRanges): number {
  if (!rawObj || typeof rawObj !== "object" || Array.isArray(rawObj)) return 0;
  let n = 0;
  for (const [k, perBand] of Object.entries(rawObj as Record<string, unknown>)) {
    if (!Object.prototype.hasOwnProperty.call(clean, k)) { n++; continue; }
    // loop8 m1: an invalid band/sex SLOT inside a valid key counts too.
    if (!perBand || typeof perBand !== "object" || Array.isArray(perBand)) { n++; continue; }
    for (const [band, entry] of Object.entries(perBand as Record<string, unknown>)) {
      if (!(AGE_BAND_IDS as string[]).includes(band)) { n++; continue; }
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) { n++; continue; }
      const cleanBand = clean[k]?.[band as AgeBand];
      const e = entry as Record<string, unknown>;
      const isLegacy = typeof e.low === "number" || typeof e.high === "number";
      if (isLegacy && !cleanBand?.unspecified) n++;
      for (const sex of ["male", "female", "unspecified"] as LabSex[])
        if (e[sex] !== undefined && e[sex] !== null && !cleanBand?.[sex]) n++;
      for (const slot of Object.keys(e))
        if (!["male", "female", "unspecified", "low", "high", "critLow", "critHigh", "catHigh", "borderlineLow"].includes(slot)) n++;
    }
  }
  return n;
}

export async function loadCustomRangesResult(): Promise<LoadCustomRangesResult> {
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(CUSTOM_KEY);
  } catch {
    return { items: {}, loadFailed: true, dropped: 0 };
  }
  if (!raw) return { items: {}, loadFailed: false, dropped: 0 };
  let obj: unknown;
  try {
    obj = JSON.parse(raw);
  } catch {
    return { items: {}, loadFailed: true, dropped: 0 };
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj))
    return { items: {}, loadFailed: true, dropped: 0 };
  const items = sanitizeCustomRanges(obj);
  return { items, loadFailed: false, dropped: countDroppedCustomKeys(obj, items) };
}

export async function loadCustomRanges(): Promise<CustomRanges> {
  return (await loadCustomRangesResult()).items;
}

/**
 * Save customs refusing blind overwrite (loop7 W2): the stored object
 * is re-read inside the serial queue; a failed read refuses the save
 * (returns false, writes nothing), and stored keys the UI never saw
 * (dropped by sanitisation) are preserved verbatim under the new
 * object (loop7 m6) — only an explicit reset of a visible key deletes.
 */
export async function saveCustomRanges(all: CustomRanges): Promise<boolean> {
  return storeWrites(async () => {
    let storedRaw: string | null;
    try {
      storedRaw = await AsyncStorage.getItem(CUSTOM_KEY);
    } catch {
      return false;
    }
    const next: Record<string, unknown> = { ...sanitizeCustomRanges(all) };
    if (storedRaw) {
      let obj: unknown;
      try {
        obj = JSON.parse(storedRaw);
      } catch {
        return false; // unreadable store — never overwrite blind
      }
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;
      const cleanStored = sanitizeCustomRanges(obj);
      // Preserve dropped keys AND dropped slots inside kept keys
      // (loop8 m1/M6), capped; a slot the new object sets wins.
      let preservedCount = 0;
      for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
        if (preservedCount >= MAX_DROPPED_KEYS) break;
        if (!Object.prototype.hasOwnProperty.call(cleanStored, k)) {
          if (!Object.prototype.hasOwnProperty.call(next, k)) {
            Object.defineProperty(next, k, { value: v, enumerable: true, writable: true, configurable: true });
            preservedCount++;
          }
          continue;
        }
        if (!v || typeof v !== "object" || Array.isArray(v)) continue;
        const nextKey = (next[k] && typeof next[k] === "object"
          ? { ...(next[k] as Record<string, unknown>) } : {}) as Record<string, unknown>;
        for (const [band, entry] of Object.entries(v as Record<string, unknown>)) {
          const cleanBand = cleanStored[k]?.[band as AgeBand] as Record<string, unknown> | undefined;
          if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
            if (!(band in nextKey) && preservedCount < MAX_DROPPED_KEYS) { nextKey[band] = entry; preservedCount++; }
            continue;
          }
          const nextBand = (nextKey[band] && typeof nextKey[band] === "object"
            ? { ...(nextKey[band] as Record<string, unknown>) } : {}) as Record<string, unknown>;
          for (const [slot, slotVal] of Object.entries(entry as Record<string, unknown>)) {
            const isRangeField = ["low", "high", "critLow", "critHigh", "catHigh", "borderlineLow"].includes(slot);
            const kept = isRangeField
              ? !!cleanBand?.unspecified
              : !!cleanBand?.[slot];
            if (!kept && !(slot in nextBand) && preservedCount < MAX_DROPPED_KEYS) {
              nextBand[slot] = slotVal;
              preservedCount++;
            }
          }
          if (Object.keys(nextBand).length) nextKey[band] = nextBand;
        }
        if (Object.keys(nextKey).length) next[k] = nextKey;
      }
    }
    try {
      await AsyncStorage.setItem(CUSTOM_KEY, JSON.stringify(next));
      return true;
    } catch {
      return false;
    }
  });
}

/** Explicit purge of preserved unreadable custom keys/slots (M6). */
export async function purgeDroppedCustomRanges(): Promise<boolean> {
  return storeWrites(async () => {
    const loaded = await loadCustomRangesResult();
    if (loaded.loadFailed) return false;
    try {
      await AsyncStorage.setItem(CUSTOM_KEY, JSON.stringify(loaded.items));
      return true;
    } catch {
      return false;
    }
  });
}

export function getCustomRange(
  customs: CustomRanges,
  panelId: string,
  analyteId: string,
  band: AgeBand,
  sex: LabSex = "unspecified",
  exact = false,
): RangeSet | null {
  const perSex = customs[customKey(panelId, analyteId)]?.[band];
  if (!perSex) return null;
  if (perSex[sex]) return perSex[sex] ?? null;
  // An "unspecified" (both-sexes) custom — including legacy migrated
  // ranges — APPLIES to male/female results (reaudit W7); it is never
  // silently dead. A sex-specific custom still never crosses sexes.
  if (!exact && sex !== "unspecified") return perSex.unspecified ?? null;
  return null;
}

// ─── Per-panel unit notes ────────────────────────────────────────────────────
/** panelId → free-text note written by the unit (e.g. local escalation rule) */
export type PanelNotes = Record<string, string>;

export const MAX_PANEL_NOTE_CHARS = 1000;

/** loop7 m3: known panels only, bounded length, no control chars. */
export function sanitizePanelNotes(obj: unknown): PanelNotes {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return {};
  const out: PanelNotes = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (!LAB_PANELS.some((x) => x.id === k)) continue;
    if (typeof v !== "string") continue;
    const note = v.trim();
    if (!note || note.length > MAX_PANEL_NOTE_CHARS) continue;
    if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(note)) continue;
    out[k] = note;
  }
  return out;
}

export interface LoadPanelNotesResult {
  items: PanelNotes;
  loadFailed: boolean;
  dropped: number;
}

export async function loadPanelNotesResult(): Promise<LoadPanelNotesResult> {
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(NOTES_KEY);
  } catch {
    return { items: {}, loadFailed: true, dropped: 0 };
  }
  if (!raw) return { items: {}, loadFailed: false, dropped: 0 };
  let obj: unknown;
  try {
    obj = JSON.parse(raw);
  } catch {
    return { items: {}, loadFailed: true, dropped: 0 };
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj))
    return { items: {}, loadFailed: true, dropped: 0 };
  const items = sanitizePanelNotes(obj);
  const dropped = Object.keys(obj as Record<string, unknown>)
    .filter((k) => !Object.prototype.hasOwnProperty.call(items, k)).length; // __proto__ counts (m1)
  return { items, loadFailed: false, dropped };
}

export async function loadPanelNotes(): Promise<PanelNotes> {
  return (await loadPanelNotesResult()).items;
}

/** Same refuse-blind-overwrite + preserve-dropped contract as customs. */
export async function savePanelNotes(all: PanelNotes): Promise<boolean> {
  return storeWrites(async () => {
    let storedRaw: string | null;
    try {
      storedRaw = await AsyncStorage.getItem(NOTES_KEY);
    } catch {
      return false;
    }
    const next: Record<string, unknown> = { ...sanitizePanelNotes(all) };
    if (storedRaw) {
      let obj: unknown;
      try {
        obj = JSON.parse(storedRaw);
      } catch {
        return false;
      }
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;
      const cleanStored = sanitizePanelNotes(obj);
      let preservedCount = 0;
      for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
        if (preservedCount >= MAX_DROPPED_KEYS) break;
        if (!Object.prototype.hasOwnProperty.call(cleanStored, k) &&
            !Object.prototype.hasOwnProperty.call(next, k)) {
          // defineProperty: a "__proto__" key is preserved as data,
          // never as a prototype mutation (loop8 m1).
          Object.defineProperty(next, k, { value: v, enumerable: true, writable: true, configurable: true });
          preservedCount++;
        }
      }
    }
    try {
      await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(next));
      return true;
    } catch {
      return false;
    }
  });
}

/** Explicit purge of preserved unreadable panel notes (M6). */
export async function purgeDroppedPanelNotes(): Promise<boolean> {
  return storeWrites(async () => {
    const loaded = await loadPanelNotesResult();
    if (loaded.loadFailed) return false;
    try {
      await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(loaded.items));
      return true;
    } catch {
      return false;
    }
  });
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

export async function saveLabLang(lang: LabLang): Promise<boolean> {
  return storeWrites(async () => {
    try {
      await AsyncStorage.setItem(LANG_KEY, lang);
      return true;
    } catch {
      return false;
    }
  });
}
