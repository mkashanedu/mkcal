/**
 * Lab Scan — "repeat lab" recheck reminders (on-device, best-effort).
 *
 * HONEST PLATFORM LIMIT: a PWA/web app cannot guarantee a timed alert
 * the way a phone alarm can. Reminders are stored on this device; while
 * the app stays open, a timer fires at the due time and shows an in-app
 * banner (plus a browser Notification if the user granted permission).
 * If the app/browser is fully closed, no code can run at the due time —
 * the reminder then simply appears as DUE the next time Lab Scan is
 * opened. Nothing here is described in the UI as an alarm.
 */
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { LAB_PANELS } from "../constants/labRanges";
import { makeSerialQueue } from "./labMutex";

const REMINDERS_KEY = "lab_scan_reminders_v1";
const MAX_REMINDERS = 50;

export interface LabReminder {
  id: string;
  panelId: string;
  panelTitle: string;
  patientLabel?: string;
  /** short line naming the critical value(s), e.g. "K⁺ 6.8 — CRITICAL HIGH" */
  detail: string;
  createdTs: number;
  dueTs: number;
}

/** Shape-validate one stored reminder (loop6 M8: not just dueTs). */
export function sanitizeReminder(r: unknown, now: number = Date.now()): LabReminder | null {
  if (!r || typeof r !== "object" || Array.isArray(r)) return null;
  const x = r as Record<string, unknown>;
  const short = (v: unknown, n: number) =>
    typeof v === "string" && v.trim().length > 0 && v.length <= n &&
    !/[\u0000-\u001f\u007f]/.test(v);
  if (!short(x.id, 80) || !short(x.panelTitle, 120) || !short(x.detail, 300)) return null;
  if (typeof x.panelId !== "string" || !LAB_PANELS.some((p) => p.id === x.panelId)) return null;
  if (typeof x.dueTs !== "number" || !Number.isFinite(x.dueTs) || x.dueTs <= 0) return null;
  if (typeof x.createdTs !== "number" || !Number.isFinite(x.createdTs) || x.createdTs <= 0) return null;
  // loop7 m1: unbounded future timestamps are rejected, never armed —
  // a dueTs >24.8 days out overflows setTimeout and fired immediately.
  // UI offers 1/2/4 h; 30 days is a generous import ceiling.
  if (x.createdTs > now + 5 * 60_000) return null;
  if (x.dueTs > now + 30 * 24 * 3600_000) return null;
  if (x.dueTs > x.createdTs + 30 * 24 * 3600_000) return null;
  // loop8 m4: due before creation is malformed; a reminder due more
  // than 30 days ago is stale-expired. A recently-past dueTs is a
  // legitimate overdue reminder (app was closed) and is kept.
  if (x.dueTs < x.createdTs) return null;
  if (x.dueTs < now - 30 * 24 * 3600_000) return null;
  if (x.patientLabel !== undefined && x.patientLabel !== null && !short(x.patientLabel, 80))
    return null;
  return {
    id: x.id as string,
    panelId: x.panelId,
    panelTitle: x.panelTitle as string,
    patientLabel: typeof x.patientLabel === "string" ? x.patientLabel : undefined,
    detail: x.detail as string,
    createdTs: x.createdTs,
    dueTs: x.dueTs,
  };
}

export interface LoadRemindersResult {
  items: LabReminder[];
  loadFailed: boolean;
  dropped: number;
  /** raw entries sanitisation dropped — preserved verbatim on writes
   *  (loop7 m6) so a save never permanently deletes them silently */
  droppedRaw: unknown[];
}

export async function loadRemindersResult(): Promise<LoadRemindersResult> {
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(REMINDERS_KEY);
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
  const items: LabReminder[] = [];
  const droppedRaw: unknown[] = [];
  let dropped = 0;
  for (const e of arr) {
    const r = sanitizeReminder(e);
    if (!r || seen.has(r.id) || items.length >= MAX_REMINDERS) {
      dropped++;
      // loop9 m4: stale unreadable reminders expire (30 d), not
      // preserved forever until manual purge.
      const x = e && typeof e === "object" ? (e as Record<string, unknown>) : {};
      const ts = typeof x.dueTs === "number" ? x.dueTs
        : typeof x.createdTs === "number" ? x.createdTs : undefined;
      const preservable = ts !== undefined && Number.isFinite(ts) &&
        ts >= Date.now() - 30 * 24 * 3600_000 && ts <= Date.now() + 30 * 24 * 3600_000;
      if (preservable && droppedRaw.length < 20) droppedRaw.push(e);
      continue;
    }
    seen.add(r.id);
    items.push(r);
  }
  items.sort((a, b) => a.dueTs - b.dueTs);
  return { items, loadFailed: false, dropped, droppedRaw };
}

export async function loadReminders(): Promise<LabReminder[]> {
  return (await loadRemindersResult()).items;
}

async function persist(all: LabReminder[], droppedRaw: unknown[] = []): Promise<LabReminder[] | null> {
  // No cap slice here (loop6 M8): slicing the last 50 silently dropped
  // the earliest/most-overdue reminders. The cap is enforced as a
  // refusal in addReminderChecked, never as silent eviction.
  const sorted = [...all].sort((a, b) => a.dueTs - b.dueTs);
  try {
    await AsyncStorage.setItem(REMINDERS_KEY, JSON.stringify([...sorted, ...droppedRaw]));
    return sorted;
  } catch {
    // W7 class: surface failure — a reminder reported as set but not
    // saved would silently never fire after reload.
    return null;
  }
}

const reminderWrites = makeSerialQueue();

export type AddReminderResult =
  | { ok: true; reminders: LabReminder[]; duplicate: boolean }
  | { ok: false; reason: "full" | "invalid" | "storage"; message: string };

export async function addReminderChecked(
  r: Omit<LabReminder, "id" | "createdTs"> & { createdTs?: number },
): Promise<AddReminderResult> {
  return reminderWrites(async () => {
    const loaded = await loadRemindersResult();
    if (loaded.loadFailed)
      return { ok: false, reason: "storage" as const, message: "reminders could not be read from this device, so this reminder was NOT set" };
    const reminder: LabReminder = {
      ...r,
      createdTs: r.createdTs ?? Date.now(),
      id: `${r.dueTs}-${Math.random().toString(36).slice(2, 8)}`,
    };
    if (!sanitizeReminder(reminder))
      return { ok: false, reason: "invalid" as const, message: "this reminder could not be stored in a form that would survive a reload, so it was NOT set" };
    // Repeated taps (M8): an identical reminder due within 5 minutes
    // is the same reminder — return it, never stack duplicates.
    const dup = loaded.items.find(
      (x) =>
        x.panelId === reminder.panelId &&
        (x.patientLabel ?? "") === (reminder.patientLabel ?? "") &&
        x.detail === reminder.detail &&
        Math.abs(x.dueTs - reminder.dueTs) <= 5 * 60_000,
    );
    if (dup) return { ok: true, reminders: loaded.items, duplicate: true };
    if (loaded.items.length >= MAX_REMINDERS)
      return { ok: false, reason: "full" as const, message: `reminder list is full (${MAX_REMINDERS}) — this reminder was NOT set and no overdue reminder was deleted to make room; dismiss old reminders first` };
    const next = await persist([...loaded.items, reminder], loaded.droppedRaw);
    if (!next)
      return { ok: false, reason: "storage" as const, message: "device storage failed, so this reminder was NOT set" };
    return { ok: true, reminders: next, duplicate: false };
  });
}

export async function addReminder(
  r: Omit<LabReminder, "id" | "createdTs"> & { createdTs?: number },
): Promise<LabReminder[] | null> {
  const res = await addReminderChecked(r);
  return res.ok ? res.reminders : null;
}

export async function removeReminder(id: string): Promise<LabReminder[] | null> {
  // Disarm FIRST (M8): a dismissed reminder's timer/notification must
  // never fire while dismissal is in flight.
  const armed = armedCallbacks.get(id);
  disarmReminder(id);
  const result = await reminderWrites(async () => {
    const loaded = await loadRemindersResult();
    if (loaded.loadFailed) return null;
    if (!loaded.items.some((r) => r.id === id)) return null; // not success (m5)
    return persist(loaded.items.filter((r) => r.id !== id), loaded.droppedRaw);
  });
  if (result === null && armed) {
    // loop9 M5: dismissal FAILED — the reminder is still stored, so
    // re-arm its timer; stored-but-disarmed until reload is a lie.
    const loaded = await loadRemindersResult().catch(() => null);
    const still = loaded?.items.find((r) => r.id === id);
    if (still) armReminder(still, armed);
  }
  return result;
}

// ─── Best-effort notification while the app is open ──────────────────────────
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const armedCallbacks = new Map<string, (r: LabReminder) => void>();

function notificationCtor(): any | null {
  if (Platform.OS !== "web") return null;
  const g: any = globalThis as any;
  return typeof g.Notification === "function" ? g.Notification : null;
}

export function notificationsSupported(): boolean {
  return notificationCtor() !== null;
}

export function notificationPermission(): string {
  const N = notificationCtor();
  return N ? N.permission : "unsupported";
}

/** Ask once (call from a user tap, e.g. when the first reminder is set). */
export async function requestNotificationPermission(): Promise<string> {
  const N = notificationCtor();
  if (!N) return "unsupported";
  try {
    if (N.permission === "default") return await N.requestPermission();
    return N.permission;
  } catch {
    return N.permission ?? "denied";
  }
}

/**
 * Arm a timer for one reminder. When it fires: a browser Notification is
 * shown IF permission was granted, and `onDue` always runs so the app can
 * refresh its in-app due banner. Timers only live while the app is open.
 */
const MAX_TIMEOUT_MS = 2_147_483_647; // setTimeout ceiling (~24.8 days)
export function armReminder(r: LabReminder, onDue: (r: LabReminder) => void): void {
  disarmReminder(r.id);
  armedCallbacks.set(r.id, onDue);
  const delay = r.dueTs - Date.now();
  if (delay <= 0) return; // already due — the banner shows it, no timer needed
  if (delay > MAX_TIMEOUT_MS) {
    // loop7 m1: a delay past the ceiling overflows and fires
    // IMMEDIATELY in browsers/Node — chunk it: wake at the ceiling
    // and re-arm for the remainder, never notify early.
    const t = setTimeout(() => { timers.delete(r.id); armReminder(r, onDue); }, MAX_TIMEOUT_MS);
    timers.set(r.id, t);
    return;
  }
  const t = setTimeout(() => {
    timers.delete(r.id);
    armedCallbacks.delete(r.id);
    const N = notificationCtor();
    if (N && N.permission === "granted") {
      try {
        // loop8 m4: NO patient label / critical detail on the lock
        // screen — the notification is generic; detail stays in-app.
        new N("PeadsCal — repeat lab due", {
          body: "A repeat lab reminder is due — open PeadsCal Lab Scan to see which one.",
        });
      } catch { /* notification construction can throw on some browsers */ }
    }
    onDue(r);
  }, delay);
  timers.set(r.id, t);
}

/** Explicit purge of preserved unreadable reminders (loop8 M6). */
export async function purgeDroppedReminders(): Promise<boolean> {
  return reminderWrites(async () => {
    const loaded = await loadRemindersResult();
    if (loaded.loadFailed) return false;
    return (await persist(loaded.items, [])) !== null;
  });
}

export function disarmReminder(id: string): void {
  const t = timers.get(id);
  if (t) {
    clearTimeout(t);
    timers.delete(id);
  }
}

export function armAllReminders(list: LabReminder[], onDue: (r: LabReminder) => void): void {
  // Disarm timers for reminders no longer listed (loop6 M8) — a
  // dismissed reminder must never still fire its Notification.
  const keep = new Set(list.map((r) => r.id));
  for (const id of [...timers.keys()]) {
    if (!keep.has(id)) { disarmReminder(id); armedCallbacks.delete(id); }
  }
  for (const r of list) armReminder(r, onDue);
}

/** Test/diagnostic: ids with a live timer. */
export function armedReminderIds(): string[] {
  return [...timers.keys()];
}
