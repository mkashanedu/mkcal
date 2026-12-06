/**
 * Lab Scan — offline scan queue (this device only).
 *
 * When a photo/PDF scan is attempted while the device is offline or the
 * scan function is unreachable, the ALREADY-REDACTED image (never the
 * original photo — redaction happens before this point in the flow) is
 * saved here with its panel and age band. The queue is drained when the
 * browser fires 'online', or manually per item ("Send now"). Entries live
 * only in AsyncStorage on this device; nothing is uploaded until a send
 * actually succeeds, and a successful send removes the entry.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

import { AgeBand } from "@/constants/labRanges";

const QUEUE_KEY = "lab_scan_queue_v1";
const MAX_QUEUE = 20;

export interface QueuedScan {
  id: string;
  ts: number;
  /** panel id, or null for auto-detect */
  panelId: string | null;
  band: AgeBand;
  /** redacted, downscaled data URLs — safe to keep on-device */
  images: string[];
  /** redacted-flow does not apply to PDFs: the PDF data URL, sent as-is */
  pdf?: string;
}

export async function loadQueue(): Promise<QueuedScan[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter(
      (e): e is QueuedScan =>
        !!e && typeof e.id === "string" && typeof e.ts === "number" &&
        (Array.isArray(e.images) || typeof e.pdf === "string"),
    );
  } catch {
    return [];
  }
}

async function persist(all: QueuedScan[]): Promise<void> {
  try {
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(all));
  } catch {
    /* storage full — queueing is a convenience, never block care */
  }
}

export async function enqueueScan(
  entry: Omit<QueuedScan, "id" | "ts">,
): Promise<QueuedScan[]> {
  const all = await loadQueue();
  const item: QueuedScan = {
    ...entry,
    ts: Date.now(),
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  };
  const next = [item, ...all].slice(0, MAX_QUEUE);
  await persist(next);
  return next;
}

export async function removeQueuedScan(id: string): Promise<QueuedScan[]> {
  const all = await loadQueue();
  const next = all.filter((e) => e.id !== id);
  await persist(next);
  return next;
}

/** True when the browser reports itself offline (web); native → undefined-safe false. */
export function browserOffline(): boolean {
  try {
    const g: any = globalThis as any;
    return !!g.navigator && g.navigator.onLine === false;
  } catch {
    return false;
  }
}
