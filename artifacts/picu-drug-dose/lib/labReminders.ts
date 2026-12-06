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

export async function loadReminders(): Promise<LabReminder[]> {
  try {
    const raw = await AsyncStorage.getItem(REMINDERS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((r) => r && typeof r.dueTs === "number") : [];
  } catch {
    return [];
  }
}

async function persist(all: LabReminder[]): Promise<LabReminder[]> {
  const trimmed = [...all].sort((a, b) => a.dueTs - b.dueTs).slice(-MAX_REMINDERS);
  try {
    await AsyncStorage.setItem(REMINDERS_KEY, JSON.stringify(trimmed));
  } catch { /* storage unavailable — reminders are best-effort by design */ }
  return trimmed;
}

export async function addReminder(
  r: Omit<LabReminder, "id" | "createdTs"> & { createdTs?: number },
): Promise<LabReminder[]> {
  const all = await loadReminders();
  const reminder: LabReminder = {
    ...r,
    createdTs: r.createdTs ?? Date.now(),
    id: `${r.dueTs}-${Math.random().toString(36).slice(2, 8)}`,
  };
  return persist([...all, reminder]);
}

export async function removeReminder(id: string): Promise<LabReminder[]> {
  const all = await loadReminders();
  return persist(all.filter((r) => r.id !== id));
}

// ─── Best-effort notification while the app is open ──────────────────────────
const timers = new Map<string, ReturnType<typeof setTimeout>>();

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
export function armReminder(r: LabReminder, onDue: (r: LabReminder) => void): void {
  disarmReminder(r.id);
  const delay = r.dueTs - Date.now();
  if (delay <= 0) return; // already due — the banner shows it, no timer needed
  const t = setTimeout(() => {
    timers.delete(r.id);
    const N = notificationCtor();
    if (N && N.permission === "granted") {
      try {
        new N("PeadsCal — repeat lab due", {
          body: `${r.panelTitle}${r.patientLabel ? ` · ${r.patientLabel}` : ""} — ${r.detail}`,
        });
      } catch { /* notification construction can throw on some browsers */ }
    }
    onDue(r);
  }, delay);
  timers.set(r.id, t);
}

export function disarmReminder(id: string): void {
  const t = timers.get(id);
  if (t) {
    clearTimeout(t);
    timers.delete(id);
  }
}

export function armAllReminders(list: LabReminder[], onDue: (r: LabReminder) => void): void {
  for (const r of list) armReminder(r, onDue);
}
