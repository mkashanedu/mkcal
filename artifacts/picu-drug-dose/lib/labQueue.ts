/**
 * Lab Scan — offline scan queue (this device only).
 *
 * When a photo/PDF scan is attempted while the device is offline or the
 * scan function is unreachable, the hide-identity-step output (photos
 * blacked out, or explicitly attested by the clinician to show no
 * identifiers; PDFs as-is after their warning — never the original
 * photo) is
 * saved here with its panel, age band, sex and label. The queue is NEVER
 * auto-drained into the confirm grid (reaudit W5 — cross-patient screen
 * hijack / discarded results): when connectivity returns the clinician
 * is told scans are pending and sends each one explicitly ("Send now").
 * Entries live
 * only in AsyncStorage on this device; nothing is uploaded until a send
 * actually succeeds, and a successful send removes the entry.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

import { AgeBand, LAB_PANELS, LabSex } from "../constants/labRanges";
import { ageBandForDays, isValidAgeDays } from "./labSubAge";
import { makeSerialQueue } from "./labMutex";

const QUEUE_KEY = "lab_scan_queue_v1";
const MAX_QUEUE = 20;
/** Retention cap for preserved unreadable queue payloads (loop8 M6). */
export const MAX_DROPPED_QUEUE = 5;
const MAX_DROPPED_QUEUE_CHARS = 28_000_000;

export interface QueuedScan {
  id: string;
  ts: number;
  /** panel id, or null for auto-detect */
  panelId: string | null;
  band: AgeBand;
  /** patient context captured at queue time (W5) — on-device only */
  sex?: LabSex;
  patientLabel?: string;
  /** exact age in days at queue time (2026-12-26), if entered */
  ageDays?: number;
  /** redacted, downscaled data URLs — safe to keep on-device */
  images: string[];
  /** redacted-flow does not apply to PDFs: the PDF data URL, sent as-is */
  pdf?: string;
}

const BAND_IDS = ["neonate", "infant", "child", "adolescent", "adult"];

/** Per-file payload cap (data-URL chars), matching the server cap. */
const MAX_PAYLOAD_CHARS = 14_000_000;
const IMAGE_DATA_PREFIXES = [
  "data:image/jpeg;base64,",
  "data:image/png;base64,",
  "data:image/webp;base64,",
];
const PDF_DATA_PREFIX = "data:application/pdf;base64,";

/**
 * Strict base64 payload check by linear scan (loop31): the payload
 * starting at `start` must be [A-Za-z0-9+/]+ with 0–2 trailing "="
 * and length % 4 !== 1 — exactly the old anchored-regex acceptance
 * set. A regex over a multi-MB payload can throw RangeError
 * ("Maximum call stack size exceeded", V8 irregexp, process-state
 * dependent: deterministic in the full audit-labs suite, passing
 * standalone), which crashed enqueue/load instead of refusing an
 * oversize scan or accepting a near-cap one. Never run a regex
 * over a payload-sized string here.
 */
function isBase64Payload(s: string, start: number): boolean {
  const len = s.length - start;
  if (len < 1 || len % 4 === 1) return false;
  let pad = 0;
  while (pad < len && s.charCodeAt(s.length - 1 - pad) === 61) pad++; // "="
  if (pad > 2 || pad === len) return false;
  const end = s.length - pad;
  for (let i = start; i < end; i++) {
    const c = s.charCodeAt(i);
    const ok =
      (c >= 65 && c <= 90) || // A-Z
      (c >= 97 && c <= 122) || // a-z
      (c >= 48 && c <= 57) || // 0-9
      c === 43 || // +
      c === 47; // /
    if (!ok) return false;
  }
  return true;
}

/** Payload offset when `s` starts (case-insensitively, as the old
 *  /i regex did) with one of `prefixes` and has a non-empty payload,
 *  else -1. Only the short prefix is lower-cased, never the payload. */
function dataUrlPayloadStart(s: string, prefixes: string[]): number {
  for (const p of prefixes) {
    if (s.length > p.length && s.slice(0, p.length).toLowerCase() === p)
      return p.length;
  }
  return -1;
}

/**
 * Read an entry's `ts` without ever throwing (loop32): a revoked
 * proxy / throwing getter reads as no timestamp. Used by every
 * caller that peeks at `ts` before (or instead of) sanitising, so a
 * hostile entry shape cannot throw past the sanitiser's guard.
 */
function safeEntryTs(e: unknown): unknown {
  try {
    return e && typeof e === "object"
      ? (e as Record<string, unknown>).ts
      : undefined;
  } catch {
    return undefined;
  }
}

/** Read an entry's `id` without ever throwing (loop33). */
function safeEntryId(e: unknown): unknown {
  try {
    return e && typeof e === "object"
      ? (e as Record<string, unknown>).id
      : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Snapshot a caller-supplied list once (loop33, reaudit-loop32-3
 * §4.1): a revoked proxy, a throwing element getter, or a lying
 * length trap (non-integer / negative / absurd) reads as null —
 * never a throw, never an unbounded scan. Elements are copied by
 * reference exactly once; plain component/storage arrays snapshot
 * identically. The cap sits far above every legitimate list here
 * (queue/holds are bounded at 20).
 */
function snapshotList(value: unknown, max = 10_000): unknown[] | null {
  try {
    if (!Array.isArray(value)) return null;
    const len: unknown = value.length;
    if (typeof len !== "number" || !Number.isInteger(len) ||
        len < 0 || len > max)
      return null;
    const out: unknown[] = [];
    for (let i = 0; i < len; i++) out.push(value[i]);
    // Loop34 (reaudit-loop33-3 §4.4): a length trap reading SHORT
    // (incl. 0) hid real elements behind the claimed length — the
    // snapshot read as a shorter/empty list, so a session hold was
    // silently unsaved with no invalid count. Loop35
    // (reaudit-loop34-3 §4.4): the sparse successor — nothing at
    // the probe index but an element further out — snapshot the
    // same way. Probe EVERY index from the claimed length to
    // 10,000 inclusive (loop36, reaudit-loop35-3 §4.4: an element
    // at exactly 10,000 behind a claimed length of 0 snapshot
    // without it): a genuine array has nothing there (an element
    // there would extend its length), so a present element — or a
    // throwing trap, via the catch — means the length lied and
    // the list is unreadable. Genuine/sparse (hole) lists
    // snapshot as before; 10,000 is far above every legitimate
    // list here (holds <=20, images <=3) and the scan is ~0.1ms.
    // Past 10,000 stays the documented bound; a proxy hiding
    // every probed index is observationally empty and stays
    // indistinguishable.
    for (let i = len; i <= 10_000; i++)
      if (i in value || value[i] !== undefined) return null;
    // Loop37 (reaudit-loop36-3 §4.4): the sparse successor past
    // the probe — an element at 10,001 behind a claimed short
    // length snapshot without it (session hold uncounted, sparse
    // images passed the gate). Own keys reveal a sparse element
    // at ANY index in O(keys) when the shape forwards them (a
    // genuine array cannot hold an index at/past its length, so
    // one there means the length lied): unreadable, the safe
    // direction. Extra NAMED properties and honest holes are
    // untouched. A proxy hiding its own keys AND every probed
    // index is observationally empty and stays the documented
    // indistinguishable bound; a throwing ownKeys trap lands in
    // the catch (unreadable, never a throw).
    const names = Object.getOwnPropertyNames(value);
    if (names.length > 110_000) return null;
    for (const name of names) {
      if (name.length === 0 || (name.length > 1 && name[0] === "0"))
        continue;
      let index = 0;
      let digits = true;
      for (let i = 0; i < name.length; i++) {
        const c = name.charCodeAt(i);
        if (c < 48 || c > 57) { digits = false; break; }
        index = index * 10 + (c - 48);
      }
      if (digits && index >= len) return null;
    }
    return out;
  } catch {
    return null;
  }
}

/**
 * Shape-validate one stored queue entry (m6): band/panel/sex checked,
 * and malformed entries are REJECTED, never silently repaired — more
 * than 3 images, pdf+images together, future timestamps, over-long or
 * control-character labels, and non-data-URL payloads all fail.
 *
 * Loop32 (reaudit-loop31-3 §4.1): a hostile entry shape — revoked
 * proxy, throwing field/element getter, revoked images proxy —
 * reads as invalid (null), never throws. Every field is snapshotted
 * ONCE inside the try and only the snapshot is validated/stored, so
 * a changing getter cannot swap a validated value for an
 * unvalidated one between check and return. A junk `now` likewise
 * refuses instead of silently disabling the age checks. Typed
 * plain-data entries (JSON storage, component literals) validate
 * exactly as before.
 */
export function sanitizeQueuedScan(e: unknown, now: number = Date.now()): QueuedScan | null {
  try {
    if (!e || typeof e !== "object") return null;
    if (typeof now !== "number" || !Number.isFinite(now)) return null;
    const x = e as Record<string, unknown>;
    const id = x.id;
    const ts = x.ts;
    const sex = x.sex;
    const band = x.band;
    const panelRaw = x.panelId;
    const imagesRaw = x.images;
    const pdfRaw = x.pdf;
    const labelRaw = x.patientLabel;
    const ageDaysRaw = x.ageDays;
    if (typeof id !== "string" || id.length === 0 || id.length > 80) return null;
    if (typeof ts !== "number" || !Number.isFinite(ts)) return null;
    if (ts > now + 5 * 60_000) return null; // future timestamp
    // m3: arbitrarily old entries are rejected — a stale queued scan is
    // a cross-patient hazard and its context can no longer be trusted.
    if (ts < now - 30 * 24 * 3600_000) return null;
    // m3: a bogus sex is rejected, never silently repaired.
    if (sex !== undefined && sex !== null &&
        sex !== "male" && sex !== "female" && sex !== "unspecified")
      return null;
    if (typeof band !== "string" || !BAND_IDS.includes(band)) return null;
    // Exact age (2026-12-26): junk, or a band contradicting it,
    // rejects — a queued scan must never reopen at a different age
    // than it was queued under (reject-don't-repair).
    let ageDays: number | undefined;
    if (ageDaysRaw !== undefined && ageDaysRaw !== null) {
      if (!isValidAgeDays(ageDaysRaw)) return null;
      if (ageBandForDays(ageDaysRaw) !== band) return null;
      ageDays = ageDaysRaw;
    }
    const panelId =
      panelRaw === null || panelRaw === undefined
        ? null
        : typeof panelRaw === "string" && LAB_PANELS.some((p) => p.id === panelRaw)
          ? panelRaw
          : undefined;
    if (panelId === undefined) return null;
    if (imagesRaw !== undefined && !Array.isArray(imagesRaw)) return null;
    const rawImages: unknown[] = Array.isArray(imagesRaw) ? imagesRaw : [];
    // Length read once, before any element: >3 refuses outright, and
    // a proxy length trap lands in the catch (invalid, no throw).
    const imageCount = rawImages.length;
    if (typeof imageCount !== "number" || imageCount > 3) return null;
    const images: string[] = [];
    // m3: only raster photo types the redaction canvas produces (SVG is
    // script-bearing and never a report photo), with a strictly valid
    // base64 payload — garbage payloads are rejected, not stored.
    // loop31: length cap BEFORE any payload scan, and the scan is
    // linear (isBase64Payload) — no regex over multi-MB strings.
    for (let k = 0; k < imageCount; k++) {
      const i = rawImages[k]; // element snapshotted once
      if (typeof i !== "string" || i.length > MAX_PAYLOAD_CHARS) return null;
      const start = dataUrlPayloadStart(i, IMAGE_DATA_PREFIXES);
      if (start < 0 || !isBase64Payload(i, start)) return null;
      images.push(i);
    }
    let pdf: string | undefined;
    if (pdfRaw !== undefined && pdfRaw !== null) {
      if (typeof pdfRaw !== "string" || pdfRaw.length > MAX_PAYLOAD_CHARS) return null;
      const start = dataUrlPayloadStart(pdfRaw, [PDF_DATA_PREFIX]);
      if (start < 0 || !isBase64Payload(pdfRaw, start)) return null;
      pdf = pdfRaw;
    }
    if (pdf && images.length > 0) return null; // one report: pdf XOR photos
    if (!pdf && images.length === 0) return null;
    // m3: an entry that can never send (over the server's 28 MB total
    // cap) is rejected at sanitisation, not queued forever.
    const totalChars = images.reduce((n, i) => n + i.length, 0) + (pdf?.length ?? 0);
    if (totalChars > 28_000_000) return null;
    let patientLabel: string | undefined;
    if (labelRaw !== undefined && labelRaw !== null) {
      if (typeof labelRaw !== "string") return null;
      const label = labelRaw.trim();
      if (label.length > 80 || /[\u0000-\u001f\u007f]/.test(label)) return null;
      patientLabel = label || undefined;
    }
    return {
      id,
      ts,
      panelId,
      band: band as AgeBand,
      sex: sex === "male" || sex === "female" ? sex : "unspecified",
      patientLabel,
      ageDays,
      images,
      pdf,
    };
  } catch {
    return null; // hostile entry shape — invalid, never a throw
  }
}

export interface LoadQueueResult {
  items: QueuedScan[];
  /** storage read/parse failed — items is NOT proof the queue is empty */
  loadFailed: boolean;
  /** stored entries dropped by sanitisation (expired/malformed/dup/cap) */
  dropped: number;
  /** malformed/dup/over-cap raw entries — preserved verbatim on writes
   *  (loop7 m6); only EXPIRED entries (>30 d, the stated policy) are
   *  permanently dropped, so a save never silently deletes the rest */
  droppedRaw: unknown[];
}

export async function loadQueueResult(): Promise<LoadQueueResult> {
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(QUEUE_KEY);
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
  const items: QueuedScan[] = [];
  const droppedRaw: unknown[] = [];
  let dropped = 0;
  const now = Date.now();
  let droppedChars = 0;
  for (const e of arr) {
    const q = sanitizeQueuedScan(e, now);
    if (!q || seen.has(q.id) || items.length >= MAX_QUEUE) {
      dropped++;
      const ts = safeEntryTs(e);
      // loop8 M6: expired, missing-ts and future-ts payloads are NOT
      // preserved forever — only a plausibly-recent malformed entry
      // is kept (capped), everything else expires on the next write.
      const preservable =
        typeof ts === "number" && Number.isFinite(ts) &&
        ts >= now - 30 * 24 * 3600_000 && ts <= now + 5 * 60_000;
      const size = (() => { try { return JSON.stringify(e)?.length ?? 0; } catch { return Infinity; } })();
      if (preservable && droppedRaw.length < MAX_DROPPED_QUEUE &&
          droppedChars + size <= MAX_DROPPED_QUEUE_CHARS) {
        droppedRaw.push(e);
        droppedChars += size;
      }
      continue;
    }
    seen.add(q.id);
    items.push(q);
  }
  return { items, loadFailed: false, dropped, droppedRaw };
}

export async function loadQueue(): Promise<QueuedScan[]> {
  return (await loadQueueResult()).items;
}

/**
 * Persist, surfacing failure (loop4 W7): returns false when the write
 * failed so callers can never report a scan as queued/removed when it
 * was not — the offline scan would be lost on reload, and a failed
 * removal would reappear for a duplicate send.
 */
async function persist(all: QueuedScan[], droppedRaw: unknown[] = []): Promise<boolean> {
  try {
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify([...all, ...droppedRaw]));
    return true;
  } catch {
    return false;
  }
}

export type EnqueueResult =
  | { ok: true; queue: QueuedScan[]; duplicate?: boolean }
  | { ok: false; reason: "full" | "invalid" | "storage"; message: string };

const queueWrites = makeSerialQueue();

/**
 * Enqueue with NO silent loss (loop6 W2/W3): the entry is sanitised
 * BEFORE saving (an oversize PDF that load would reject is refused
 * here, never reported saved), a full queue refuses instead of
 * evicting the oldest pending scan, and the whole load-modify-write
 * is serialised so concurrent enqueues/removals cannot lose each
 * other. Every refusal carries the reason for the UI to show.
 */
export async function enqueueScanChecked(
  entry: Omit<QueuedScan, "id" | "ts">,
): Promise<EnqueueResult> {
  return queueWrites(async () => {
    const loaded = await loadQueueResult();
    if (loaded.loadFailed)
      return { ok: false, reason: "storage" as const, message: "the pending-scan queue could not be read from this device, so the scan was NOT saved (saving blind could overwrite pending scans)" };
    // Loop33 (reaudit-loop32-3 §4.1): snapshot the entry's known
    // fields once instead of spreading it — a revoked proxy /
    // throwing getter reads as the named invalid refusal, never a
    // rejection, and a changing getter cannot swap a validated
    // field for an unvalidated one. Only the SANITISED item is
    // deduped/persisted/returned, so extra fields never reach
    // storage; a typed component literal enqueues exactly as
    // before (sex/label normalised as load already normalised).
    let snapshot: Record<string, unknown> | null = null;
    try {
      if (entry && typeof entry === "object") {
        const x = entry as Record<string, unknown>;
        snapshot = {
          panelId: x.panelId, band: x.band, sex: x.sex,
          patientLabel: x.patientLabel, ageDays: x.ageDays,
          images: x.images, pdf: x.pdf,
        };
      }
    } catch {
      snapshot = null;
    }
    const nowMs = Date.now();
    const item = snapshot
      ? sanitizeQueuedScan({
          ...snapshot,
          ts: nowMs,
          id: `${nowMs}-${Math.random().toString(36).slice(2, 8)}`,
        }, nowMs)
      : null;
    if (!item)
      return { ok: false, reason: "invalid" as const, message: "this scan is too large or in a form that cannot be stored on this device (PDF/photo size limit) — it was NOT saved to Pending scans; send it while online or photograph the pages instead" };
    // loop8 m6/M4: an identical payload already pending (e.g. a
    // timed-out scan re-queued) is the SAME pending scan — never a
    // second copy that would be sent twice.
    const dup = loaded.items.find(
      (x) =>
        x.panelId === item.panelId && x.band === item.band &&
        (x.sex ?? "unspecified") === (item.sex ?? "unspecified") &&
        (x.patientLabel ?? "") === (item.patientLabel ?? "") &&
        (x.ageDays ?? null) === (item.ageDays ?? null) &&
        (x.pdf ?? "") === (item.pdf ?? "") &&
        x.images.length === item.images.length &&
        x.images.every((img, i) => img === item.images[i]),
    );
    if (dup) {
      // loop9 M5: re-enqueueing refreshes the pending copy's
      // timestamp — dedupe must not resurrect a 29-day-old entry
      // that expires tomorrow with no fresh copy.
      const refreshed = loaded.items.map((x) =>
        x.id === dup.id ? { ...x, ts: item.ts } : x);
      if (!(await persist(refreshed, loaded.droppedRaw)))
        return { ok: false, reason: "storage" as const, message: "device storage failed — the pending scan's saved time could NOT be refreshed" };
      return { ok: true, queue: refreshed, duplicate: true };
    }
    if (loaded.items.length >= MAX_QUEUE)
      return { ok: false, reason: "full" as const, message: `Pending scans is full (${MAX_QUEUE} scans) — this scan was NOT saved and no older scan was deleted to make room; send or delete a pending scan first` };
    const next = [item, ...loaded.items];
    if (!(await persist(next, loaded.droppedRaw)))
      return { ok: false, reason: "storage" as const, message: "device storage failed — the scan was NOT saved to Pending scans" };
    return { ok: true, queue: next };
  });
}

/** Returns the new queue, or null when the entry could NOT be saved. */
export async function enqueueScan(
  entry: Omit<QueuedScan, "id" | "ts">,
): Promise<QueuedScan[] | null> {
  const r = await enqueueScanChecked(entry);
  return r.ok ? r.queue : null;
}

/** Returns the new queue, or null when the removal could NOT be saved
 *  (the QueuedSendGate then refuses to open the result — W4/W7). */
export async function removeQueuedScan(id: string): Promise<QueuedScan[] | null> {
  return queueWrites(async () => {
    const loaded = await loadQueueResult();
    if (loaded.loadFailed) return null;
    if (!loaded.items.some((e) => e.id === id)) return null; // not success (m5)
    const next = loaded.items.filter((e) => e.id !== id);
    return (await persist(next, loaded.droppedRaw)) ? next : null;
  });
}

/** Payload identity for queued scans (loop12 M2): same id is NOT
 *  proof of the same report. Compare the sanitised payloads field by
 *  field (age ignored — an expired held scan is still itself), so an
 *  idempotent retry only succeeds when the stored entry really is
 *  the held scan. */
export function queuedScansSamePayload(a: QueuedScan, b: QueuedScan): boolean {
  // loop32: read ts through safeEntryTs — a revoked/throwing entry
  // is simply not the same payload, never a throw. Age is ignored
  // by sanitising each side as of its own timestamp.
  const tsA = safeEntryTs(a);
  const tsB = safeEntryTs(b);
  const ca = typeof tsA === "number" ? sanitizeQueuedScan(a, tsA) : null;
  const cb = typeof tsB === "number" ? sanitizeQueuedScan(b, tsB) : null;
  if (!ca || !cb) return false;
  return (
    ca.id === cb.id && ca.ts === cb.ts && ca.panelId === cb.panelId &&
    ca.band === cb.band && (ca.sex ?? "unspecified") === (cb.sex ?? "unspecified") &&
    (ca.patientLabel ?? "") === (cb.patientLabel ?? "") &&
    (ca.ageDays ?? null) === (cb.ageDays ?? null) &&
    (ca.pdf ?? "") === (cb.pdf ?? "") &&
    ca.images.length === cb.images.length &&
    ca.images.every((img, i) => img === cb.images[i])
  );
}

export type RestoreQueuedResult =
  | { ok: true; queue: QueuedScan[] }
  | {
      ok: false;
      reason: "expired" | "future" | "invalid" | "full" | "storage" | "id-conflict";
      message: string;
    };

/** Put a removed queued scan back EXACTLY as it was (loop11 W1/m3),
 *  with the failure NAMED (loop12 M2): original id and timestamp,
 *  reinserted in timestamp order — a restore must not mint a fresh
 *  identity or jump the queue. An existing entry with the same id is
 *  success ONLY when its payload is identical; a different payload
 *  under that id refuses (the held scan is NOT discarded as "back").
 *  An expired/future-dated held scan names expiry, never "free up
 *  space". */
export async function restoreQueuedScanChecked(
  item: QueuedScan,
): Promise<RestoreQueuedResult> {
  return queueWrites(async () => {
    const now = Date.now();
    const itemTs = safeEntryTs(item);
    if (typeof itemTs === "number" && Number.isFinite(itemTs)) {
      if (itemTs < now - 30 * 24 * 3600_000)
        return {
          ok: false, reason: "expired" as const,
          message: "this held scan is more than 30 days old, so it has expired under the pending-scan retention limit and can no longer be put back — rescan the report; freeing space will not restore it",
        };
      if (itemTs > now + 5 * 60_000)
        return {
          ok: false, reason: "future" as const,
          message: "this held scan is future-dated (more than 5 minutes ahead), so it cannot be put back under Pending scans — check the device clock, or rescan the report; freeing space will not restore it",
        };
    }
    const clean = sanitizeQueuedScan(item, now);
    if (!clean)
      return {
        ok: false, reason: "invalid" as const,
        message: "this held scan is in a form that can no longer be stored under Pending scans — rescan the report",
      };
    const loaded = await loadQueueResult();
    if (loaded.loadFailed)
      return {
        ok: false, reason: "storage" as const,
        message: "Pending scans could not be read from this device, so the held scan could NOT be put back — check device storage, then tap Put it back again",
      };
    const existing = loaded.items.find((e) => e.id === clean.id);
    if (existing) {
      if (queuedScansSamePayload(existing, clean))
        return { ok: true, queue: loaded.items };
      return {
        ok: false, reason: "id-conflict" as const,
        message: "a DIFFERENT scan with the same id is already under Pending scans, so this held scan was NOT put back and is still held here — it has not been discarded; rescan the report if you still need it",
      };
    }
    if (loaded.items.length >= MAX_QUEUE)
      return {
        ok: false, reason: "full" as const,
        message: `Pending scans is full (${MAX_QUEUE} scans), so the held scan could NOT be put back — send or delete a pending scan, then tap Put it back again`,
      };
    const next = [...loaded.items, clean].sort((a, b) => b.ts - a.ts);
    return (await persist(next, loaded.droppedRaw))
      ? { ok: true, queue: next }
      : {
          ok: false, reason: "storage" as const,
          message: "device storage failed, so the held scan could NOT be put back — free up space, then tap Put it back again",
        };
  });
}

/** Returns the new queue, or null when the scan could NOT be put
 *  back (see restoreQueuedScanChecked for the named reason). */
export async function restoreQueuedScan(item: QueuedScan): Promise<QueuedScan[] | null> {
  const r = await restoreQueuedScanChecked(item);
  return r.ok ? r.queue : null;
}

// ─── Restore-failed hold list (loop12 W1, loop13 W1/M3/m2) ─────────────────
// A queued scan whose put-back failed is HELD, never overwritten by a
// second failure: the hold is a list, each entry kept until it is put
// back or explicitly discarded. The list is also persisted on-device
// (same redacted payloads that were already in the queue store) so
// leaving the tool / reloading does not lose a held scan.
//
// Loop13 W1: the persisted hold store gets the same protection as
// every sibling store. A load that cannot read the main store NEVER
// leads to a blind overwrite of it: the unreadable raw payload is
// quarantined (copied aside, best effort), session holds are written
// to a separate BACKUP key (with removal tombstones), and the next
// successful read MERGES main + backup minus tombstones before the
// backup/quarantine are cleared. Dropped entries are counted by
// reason (expired vs malformed vs duplicate vs over-cap): expired
// (>30 d, the stated policy) drop with an announcement, recent
// malformed/over-cap payloads are preserved verbatim (capped) on
// writes like the queue's droppedRaw, never silently deleted.
// Loop13 m2: the hold list is BOUNDED (count + total payload chars);
// a hold past the bound is REFUSED by name so the UI can say rescan —
// nothing already held is evicted to make room.

const HOLD_KEY = "lab_scan_restore_hold_v1";
const HOLD_BACKUP_KEY = "lab_scan_restore_hold_backup_v1";
const HOLD_QUARANTINE_KEY = "lab_scan_restore_hold_quarantine_v1";
/** Hold bound (loop13 m2): at most a full queue's worth of holds. */
export const MAX_RESTORE_HOLDS = 20;
/** Total held payload chars (images + pdf) across the list. */
export const MAX_HOLD_PAYLOAD_CHARS = 84_000_000;
/** Retention cap for preserved unreadable hold payloads. */
export const MAX_DROPPED_HOLDS = 5;
const MAX_DROPPED_HOLD_CHARS = 28_000_000;
const HOLD_MAX_AGE_MS = 30 * 24 * 3600_000;

export function holdPayloadChars(item: QueuedScan): number {
  // Loop33 (reaudit-loop32-3 §4.1): a revoked/hostile item reads
  // as Infinity — the refuse direction for every bound check —
  // never a throw and never NaN (which compared false and let an
  // unreadable payload past the hold bound). Exact for typed
  // items; the scan stops once past the hold bound, and a lying
  // images length cannot stall it (valid holds carry <=3 images).
  try {
    if (!item || typeof item !== "object") return Infinity;
    const x = item as unknown as Record<string, unknown>;
    const images = x.images;
    const pdf = x.pdf;
    let total = 0;
    if (images !== undefined && images !== null) {
      if (!Array.isArray(images)) return Infinity;
      const count: unknown = images.length;
      if (typeof count !== "number" || !Number.isInteger(count) ||
          count < 0 || count > 1000)
        return Infinity;
      for (let i = 0; i < count; i++) {
        const img: unknown = images[i];
        if (typeof img !== "string") return Infinity;
        total += img.length;
        if (total > MAX_HOLD_PAYLOAD_CHARS) return total;
      }
    }
    if (pdf !== undefined && pdf !== null) {
      if (typeof pdf !== "string") return Infinity;
      total += pdf.length;
    }
    return total;
  } catch {
    return Infinity;
  }
}

export type AddHoldResult =
  | { outcome: "added"; list: QueuedScan[] }
  | { outcome: "duplicate"; list: QueuedScan[] }
  | { outcome: "refused-full"; list: QueuedScan[] };

/** Append a held scan — an identical payload already held is the
 *  same hold (no duplicate); anything else is ADDED, never replacing
 *  an earlier held scan. Past the bound the new hold is REFUSED
 *  (list unchanged) so the caller can tell the user to rescan —
 *  an existing hold is never evicted to make room. */
/**
 * Identity+payload gate for a new hold (loop34, reaudit-loop33-3
 * §4.1): an empty-payload / identity-less junk item ({}, [],
 * {images: []}, {images: [img]} with no id/band) was "added" —
 * chars 0, hash unreadable — and only sanitised out later at
 * save. Refuse it here, snapshotting the gate fields once.
 * Deliberately NOT full sanitizeQueuedScan: that would change
 * the documented payload-char bound semantics (loop16c — a
 * 50M-char payload is added and the second refused on total
 * size; sanitize caps one payload at 28M and demands data-URL
 * form). Every typed caller passes a sanitised QueuedScan and
 * save still full-sanitises, so the gate only refuses shapes
 * that can never be a held scan. Returns the snapshotted
 * payload chars, or null to refuse.
 *
 * Loop35 (reaudit-loop34-3 §4.1): the gate-passing successor —
 * valid id/ts/band + payload but junk panelId/sex, a 100k-char
 * patientLabel, or a future/absurd ts — was still "added" and
 * only sanitised out at save. The gate now also mirrors
 * sanitizeQueuedScan's METADATA rules (known panel or null,
 * known sex, label <=80 trimmed with no control chars, ts in
 * [now-30d, now+5min]); payload form/size semantics above are
 * untouched, so the loop16c char bound is preserved and every
 * sanitised item still passes.
 *
 * Loop36 (reaudit-loop35-3 §4.1): two gate/sanitize mismatches
 * remained — images:null + a valid pdf was "added" here but
 * rejected by sanitizeQueuedScan (which requires images to be
 * an array or absent), and a changing panelId/sex/label getter
 * (valid on the gate's read, junk later) passed the gate and
 * was caught only at save. The gate now refuses images:null
 * exactly as sanitize does, and re-reads every gate field
 * requiring an identical value, so a valid-then-junk (or
 * valid-then-different) getter refuses here. A getter flipping
 * only after both reads is still caught by sanitize at save —
 * never persisted or claimed saved (loop36c-B pin); typed
 * plain-data items read identically and pass as before.
 */
function holdGateChars(item: QueuedScan): number | null {
  try {
    if (!item || typeof item !== "object" || Array.isArray(item))
      return null;
    const x = item as unknown as Record<string, unknown>;
    const id = x.id;
    const ts = x.ts;
    const band = x.band;
    const panelId = x.panelId;
    const sex = x.sex;
    const patientLabel = x.patientLabel;
    const ageDays = x.ageDays;
    const images = x.images;
    const pdf = x.pdf;
    // Loop36: changing-getter consistency — every gate field
    // must read identically twice (see header). Plain data does.
    if (x.id !== id || x.ts !== ts || x.band !== band ||
        x.panelId !== panelId || x.sex !== sex ||
        x.patientLabel !== patientLabel || x.ageDays !== ageDays ||
        x.images !== images ||
        x.pdf !== pdf)
      return null;
    // Loop36: sanitizeQueuedScan rejects images:null (array or
    // absent only) — the gate must not "add" what save drops.
    if (images === null) return null;
    if (typeof id !== "string" || id.length === 0 || id.length > 80)
      return null;
    if (typeof ts !== "number" || !Number.isFinite(ts)) return null;
    const now = Date.now();
    if (ts > now + 5 * 60_000 || ts < now - HOLD_MAX_AGE_MS)
      return null;
    if (typeof band !== "string" || !BAND_IDS.includes(band))
      return null;
    if (panelId !== null && panelId !== undefined &&
        (typeof panelId !== "string" ||
         !LAB_PANELS.some((p) => p.id === panelId)))
      return null;
    if (sex !== undefined && sex !== null &&
        sex !== "male" && sex !== "female" && sex !== "unspecified")
      return null;
    if (patientLabel !== undefined && patientLabel !== null) {
      if (typeof patientLabel !== "string") return null;
      const label = patientLabel.trim();
      if (label.length > 80 || /[\u0000-\u001f\u007f]/.test(label))
        return null;
    }
    // Exact-age metadata mirror of sanitizeQueuedScan (2026-12-26).
    if (ageDays !== undefined && ageDays !== null) {
      if (!isValidAgeDays(ageDays)) return null;
      if (ageBandForDays(ageDays) !== band) return null;
    }
    const hasPdf = pdf !== undefined && pdf !== null;
    if (hasPdf && (typeof pdf !== "string" || pdf.length === 0))
      return null;
    let imageChars = 0;
    let imageCount = 0;
    if (images !== undefined && images !== null) {
      const snapshot = snapshotList(images, 3);
      if (!snapshot) return null;
      imageCount = snapshot.length;
      for (const img of snapshot) {
        if (typeof img !== "string" || img.length === 0) return null;
        imageChars += img.length;
      }
    }
    // One report: pdf XOR photos, and never an empty payload.
    if (hasPdf === (imageCount > 0)) return null;
    return imageChars + (hasPdf ? (pdf as string).length : 0);
  } catch {
    return null;
  }
}

export function addRestoreFailedHoldChecked(
  list: QueuedScan[], item: QueuedScan,
): AddHoldResult {
  // Loop33 (§4.1): a hostile list/item refuses with the ORIGINAL
  // list kept by reference — nothing evicted, no throw.
  // Loop34 (§4.1): identity-less / empty-payload junk refuses
  // too (holdGateChars); the bound uses the gate's snapshotted
  // chars, so a changing images getter cannot shrink the count.
  const snapshot = snapshotList(list);
  if (!snapshot) return { outcome: "refused-full", list };
  const itemChars = holdGateChars(item);
  if (itemChars === null) return { outcome: "refused-full", list };
  if (snapshot.some((e) => queuedScansSamePayload(e as QueuedScan, item)))
    return { outcome: "duplicate", list };
  const chars = snapshot.reduce<number>(
    (n, e) => n + holdPayloadChars(e as QueuedScan), 0);
  if (snapshot.length >= MAX_RESTORE_HOLDS ||
      chars + itemChars > MAX_HOLD_PAYLOAD_CHARS)
    return { outcome: "refused-full", list };
  return { outcome: "added", list: [...(snapshot as QueuedScan[]), item] };
}

export function addRestoreFailedHold(
  list: QueuedScan[], item: QueuedScan,
): QueuedScan[] {
  return addRestoreFailedHoldChecked(list, item).list;
}

/** Remove ONE held scan (exact payload match) after put-back/discard. */
export function removeRestoreFailedHold(
  list: QueuedScan[], item: QueuedScan,
): QueuedScan[] {
  // Loop33 (§4.1): a hostile list/item is a no-op returning the
  // original list — no removal is claimed, nothing is lost.
  const snapshot = snapshotList(list);
  if (!snapshot) return list;
  const i = snapshot.findIndex(
    (e) => queuedScansSamePayload(e as QueuedScan, item));
  return i < 0
    ? list
    : [...snapshot.slice(0, i), ...snapshot.slice(i + 1)] as QueuedScan[];
}

/** Removal tombstone identity: id + ts + payload hash, so a backup
 *  merge cannot resurrect a discarded/put-back hold, and a different
 *  payload under the same id is never tombstoned by mistake. The
 *  hash is over the payload strings only — no image data is copied
 *  into the tombstone. */
export interface HoldTombstone { id: string; ts: number; hash: string }
export function holdPayloadHash(item: QueuedScan): string {
  // Loop33 (§4.1): fields are snapshotted once and type-checked;
  // a revoked/hostile/junk item hashes to "unreadable" — a value
  // no valid payload produces — so it can never tombstone (delete)
  // a different held scan, and never throws. The hash of a typed
  // item is byte-identical to before (persisted tombstones keep
  // matching): same JSON, same digest.
  try {
    if (!item || typeof item !== "object") return "unreadable";
    const x = item as unknown as Record<string, unknown>;
    const panelId = x.panelId;
    const band = x.band;
    const sex = x.sex;
    const patientLabel = x.patientLabel;
    const pdf = x.pdf;
    const images = x.images;
    const optString = (v: unknown) =>
      v === undefined || v === null || typeof v === "string";
    if (!optString(panelId) || typeof band !== "string" ||
        !optString(sex) || !optString(patientLabel) || !optString(pdf))
      return "unreadable";
    let imageList: string[] = [];
    if (images !== undefined && images !== null) {
      const snapshot = snapshotList(images, 3);
      if (!snapshot || snapshot.some((i) => typeof i !== "string"))
        return "unreadable";
      imageList = snapshot as string[];
    }
    const payloadChars = imageList.reduce((n, i) => n + i.length, 0) +
      (typeof pdf === "string" ? pdf.length : 0);
    if (payloadChars > 28_000_000) return "unreadable";
    // ageDays deliberately NOT in the hash (2026-12-26): persisted
    // tombstones from before exact age existed must keep matching,
    // and a tombstone already requires the same id+ts.
    const s = JSON.stringify([
      panelId, band, sex ?? "unspecified",
      patientLabel ?? "", pdf ?? "", imageList,
    ]);
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    for (let i = 0; i < s.length; i++) {
      h1 = Math.imul(h1 ^ s.charCodeAt(i), 0x01000193) >>> 0;
      h2 = Math.imul(h2 + s.charCodeAt(i), 31) >>> 0;
    }
    return `${h1.toString(36)}.${h2.toString(36)}.${s.length}`;
  } catch {
    return "unreadable";
  }
}
const tombstoneOf = (item: QueuedScan): HoldTombstone => {
  // Loop33: snapshot id/ts safely — an unreadable identity makes
  // a tombstone that matches nothing and is pruned by age.
  const id = safeEntryId(item);
  const ts = safeEntryTs(item);
  return {
    id: typeof id === "string" ? id : "",
    ts: typeof ts === "number" && Number.isFinite(ts) ? ts : 0,
    hash: holdPayloadHash(item),
  };
};
const isTombstoned = (item: QueuedScan, tombs: HoldTombstone[]): boolean => {
  const id = safeEntryId(item);
  const ts = safeEntryTs(item);
  if (typeof id !== "string" || typeof ts !== "number") return false;
  return tombs.some((t) => {
    try {
      return !!t && t.id === id && t.ts === ts &&
        t.hash === holdPayloadHash(item);
    } catch {
      return false;
    }
  });
};

interface ParsedHoldStore {
  readable: boolean;
  /** raw string when present but unreadable (for quarantine) */
  rawUnreadable: string | null;
  /** raw string when present (for quarantine-identity check, M2) */
  raw: string | null;
  items: QueuedScan[];
  droppedExpired: number;
  droppedMalformed: number;
  droppedDuplicate: number;
  droppedOverCap: number;
  /** recent malformed/over-cap payloads preserved verbatim.
   *  Loop14 W2/M1: NO cap at parse time — the cap only decides
   *  what fits in the main array; overflow is kept in the backup
   *  key, never silently deleted. */
  droppedRaw: unknown[];
  /** loop15 M1/M2: payload keys of expired / unpreserved-malformed
   *  entries, so the same payload sitting in BOTH keys (e.g. a stale
   *  backup beside the merged main store) counts once, not twice. */
  expiredKeys: string[];
  malformedUnpreservedKeys: string[];
}

const emptyParsed = (
  readable: boolean, rawUnreadable: string | null = null,
  raw: string | null = null,
): ParsedHoldStore => ({
  readable, rawUnreadable, raw, items: [], droppedExpired: 0,
  droppedMalformed: 0, droppedDuplicate: 0, droppedOverCap: 0,
  droppedRaw: [], expiredKeys: [], malformedUnpreservedKeys: [],
});

/** Verbatim-payload identity for pool dedupe (main vs backup copies
 *  of the same preserved payload must count/keep once). */
const rawPayloadKey = (e: unknown): string => {
  // Loop33: String(e) itself throws on a revoked proxy — the
  // fallback is a constant (pool entries are JSON-parsed plain
  // data in every reachable path, so this never dedupes reals).
  try { return JSON.stringify(e) ?? "null"; } catch { return "unserialisable"; }
};

/** Parse one stored hold array, classifying every dropped entry.
 *  Expired is decided by timestamp alone (the stated 30-day policy);
 *  a recent malformed/over-cap payload is preserved verbatim so a
 *  save never silently deletes the only copy of a held scan. */
function parseHoldArray(arr: unknown[], now: number): ParsedHoldStore {
  const out = emptyParsed(true);
  let payloadChars = 0;
  for (const e of arr) {
    const ts = safeEntryTs(e);
    const tsNum = typeof ts === "number" && Number.isFinite(ts) ? ts : null;
    if (tsNum !== null && tsNum < now - HOLD_MAX_AGE_MS) {
      out.droppedExpired++; // stated policy — announced, not preserved
      out.expiredKeys.push(rawPayloadKey(e));
      continue;
    }
    const q = sanitizeQueuedScan(e, now);
    if (!q) {
      out.droppedMalformed++;
      // Only a plausibly-recent payload is preserved; missing/future
      // timestamps expire on the next write, as in the queue store.
      if (tsNum !== null && tsNum <= now + 5 * 60_000) out.droppedRaw.push(e);
      else out.malformedUnpreservedKeys.push(rawPayloadKey(e));
      continue;
    }
    if (out.items.some((x) => queuedScansSamePayload(x, q))) {
      out.droppedDuplicate++; // same payload already kept — no loss
      continue;
    }
    if (out.items.length >= MAX_RESTORE_HOLDS ||
        payloadChars + holdPayloadChars(q) > MAX_HOLD_PAYLOAD_CHARS) {
      out.droppedOverCap++;
      out.droppedRaw.push(e); // valid but past the bound — kept
      continue;
    }
    payloadChars += holdPayloadChars(q);
    out.items.push(q);
  }
  return out;
}

async function readHoldStoreRaw(): Promise<ParsedHoldStore> {
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(HOLD_KEY);
  } catch {
    return emptyParsed(false);
  }
  if (!raw) return emptyParsed(true);
  let arr: unknown;
  try {
    arr = JSON.parse(raw);
  } catch {
    return emptyParsed(false, raw, raw);
  }
  if (!Array.isArray(arr)) return emptyParsed(false, raw, raw);
  const parsed = parseHoldArray(arr, Date.now());
  parsed.raw = raw;
  return parsed;
}

interface HoldBackup {
  readable: boolean;
  present: boolean;
  holds: QueuedScan[];
  removed: HoldTombstone[];
  droppedMalformed: number;
  droppedExpired: number;
  droppedDuplicate: number;
  droppedOverCap: number;
  /** preserved payloads: backup malformed/over-cap (M1) plus the
   *  explicit overflow pool written when the main-array cap is full
   *  (W2). Carried through every save, purgeable. */
  droppedRaw: unknown[];
  expiredKeys: string[];
  malformedUnpreservedKeys: string[];
}

const emptyBackup = (readable: boolean, present: boolean): HoldBackup => ({
  readable, present, holds: [], removed: [], droppedMalformed: 0,
  droppedExpired: 0, droppedDuplicate: 0, droppedOverCap: 0,
  droppedRaw: [], expiredKeys: [], malformedUnpreservedKeys: [],
});

async function readHoldBackupRaw(): Promise<HoldBackup> {
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(HOLD_BACKUP_KEY);
  } catch {
    return emptyBackup(false, true);
  }
  if (!raw) return emptyBackup(true, false);
  let obj: unknown;
  try {
    obj = JSON.parse(raw);
  } catch {
    return emptyBackup(false, true);
  }
  if (!obj || typeof obj !== "object" ||
      !Array.isArray((obj as Record<string, unknown>).holds) ||
      !Array.isArray((obj as Record<string, unknown>).removed) ||
      ((obj as Record<string, unknown>).droppedRaw !== undefined &&
        !Array.isArray((obj as Record<string, unknown>).droppedRaw)))
    return emptyBackup(false, true);
  const o = obj as { holds: unknown[]; removed: unknown[]; droppedRaw?: unknown[] };
  const now = Date.now();
  const parsed = parseHoldArray(o.holds, now);
  const out: HoldBackup = {
    readable: true, present: true, holds: parsed.items,
    removed: o.removed.filter((t): t is HoldTombstone =>
      !!t && typeof t === "object" &&
      typeof (t as HoldTombstone).id === "string" &&
      typeof (t as HoldTombstone).ts === "number" &&
      typeof (t as HoldTombstone).hash === "string"),
    droppedMalformed: parsed.droppedMalformed,
    droppedExpired: parsed.droppedExpired,
    droppedDuplicate: parsed.droppedDuplicate,
    droppedOverCap: parsed.droppedOverCap,
    droppedRaw: [...parsed.droppedRaw],
    expiredKeys: [...parsed.expiredKeys],
    malformedUnpreservedKeys: [...parsed.malformedUnpreservedKeys],
  };
  // Explicit overflow pool: classify each entry for honest counts.
  for (const e of o.droppedRaw ?? []) {
    const ts = safeEntryTs(e);
    const tsNum = typeof ts === "number" && Number.isFinite(ts) ? ts : null;
    if (tsNum !== null && tsNum < now - HOLD_MAX_AGE_MS) {
      out.droppedExpired++; // 30-day policy — not carried further
      out.expiredKeys.push(rawPayloadKey(e));
      continue;
    }
    if (sanitizeQueuedScan(e, now)) out.droppedOverCap++;
    else {
      out.droppedMalformed++;
      if (tsNum === null || tsNum > now + 5 * 60_000) {
        out.malformedUnpreservedKeys.push(rawPayloadKey(e));
        continue;
      }
    }
    out.droppedRaw.push(e);
  }
  return out;
}

function dedupeRawPool(list: unknown[]): unknown[] {
  const seen = new Set<string>();
  const out: unknown[] = [];
  for (const e of list) {
    const k = rawPayloadKey(e);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(e);
  }
  return out;
}

async function readQuarantine(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(HOLD_QUARANTINE_KEY);
  } catch {
    return null;
  }
}

/** Copy an unreadable main-store payload aside before anything else
 *  happens to it. Best effort: the main key itself is never
 *  overwritten while unreadable, so quarantine is a second copy.
 *  Loop14 M2: an OLDER quarantine that differs is kept (never
 *  overwritten, never auto-cleared by a later merge) and reported
 *  via `keptOlder` so the UI can announce it; it leaves only via
 *  explicit purge or when it is identical to the merged main raw. */
async function quarantineUnreadableHolds(
  raw: string | null,
): Promise<{ quarantined: boolean; keptOlder: boolean }> {
  if (!raw) return { quarantined: false, keptOlder: false };
  try {
    const existing = await AsyncStorage.getItem(HOLD_QUARANTINE_KEY);
    if (existing === raw) return { quarantined: true, keptOlder: false };
    if (existing) return { quarantined: false, keptOlder: true };
    await AsyncStorage.setItem(HOLD_QUARANTINE_KEY, raw);
    return { quarantined: true, keptOlder: false };
  } catch {
    return { quarantined: false, keptOlder: false };
  }
}

export interface LoadHoldsResult {
  items: QueuedScan[];
  /** main store could not be read — items is NOT proof no holds exist */
  loadFailed: boolean;
  /** backup key present but unreadable — its holds may be missing */
  backupUnread: boolean;
  /** holds recovered from the backup key (not in the main store) */
  backupRestored: number;
  dropped: number;
  droppedExpired: number;
  droppedMalformed: number;
  droppedDuplicate: number;
  droppedOverCap: number;
  /** malformed/over-cap/tombstoned payloads preserved verbatim on
   *  this device (main + backup + older quarantine), purgeable.
   *  Loop15 M1/M2/M4: counted AFTER pool reveal and deduped across
   *  keys — a revealed hold is shown, not "dropped", and the same
   *  payload in the main pool and a stale backup counts once.
   *  droppedPreserved = preservedUnreadable + preservedValid. */
  droppedPreserved: number;
  /** preserved payloads that are NOT readable held scans: malformed
   *  payloads, discarded (tombstoned) copies, a kept quarantine
   *  copy, and (loop16 M3) each unreadable main/backup KEY counted
   *  at least once — an unreadable store is preserved unreadable
   *  data even though its payload count is unknown, so the purge
   *  banner never claims none exists beside one. */
  preservedUnreadable: number;
  /** preserved VALID held scans past the held-list bound, not shown
   *  yet — readable, revealed when shown holds are put back or
   *  discarded; purge keeps them (loop15 M4). */
  preservedValid: number;
  /** preserved-pool holds revealed into `items` by this load */
  poolRevealed: number;
  /** an older quarantine copy differs from the current main store
   *  and is being kept, not auto-cleared (loop14 M2) */
  quarantineKept: boolean;
}

/** Held scans saved on this device, merging the main store with any
 *  backup-key holds. Sequence rule (loop14 W1): a hold present in
 *  the backup list was re-held AFTER any tombstone for it was
 *  written (a discard rewrites the backup without it), so backup
 *  holds are NOT tombstone-filtered — the identical re-held scan
 *  survives reload. Main-store copies ARE tombstone-filtered (the
 *  main store was not updated by the discard). Dropped entries are
 *  counted by reason across BOTH keys plus merge refusals (m1),
 *  never dropped silently. Serialised with hold/queue writes. */
export async function loadRestoreFailedHolds(): Promise<LoadHoldsResult> {
  return queueWrites(async () => {
    const main = await readHoldStoreRaw();
    const backup = await readHoldBackupRaw();
    let quarantineKept = false;
    if (!main.readable) {
      const q = await quarantineUnreadableHolds(main.rawUnreadable);
      quarantineKept = q.keptOlder;
    } else {
      const existing = await readQuarantine();
      quarantineKept = !!existing && existing !== main.raw;
    }
    let items: QueuedScan[] = [];
    let backupRestored = 0;
    let mergeDuplicate = 0;
    let tombstonedMain = 0;
    // Valid holds refused by the bound during the merge (still in
    // their store, not shown) — loop15 M1: tracked as payloads so
    // pool copies of the same scan dedupe against them (M2).
    const mergeOverCapItems: QueuedScan[] = [];
    const base = main.readable ? main.items : [];
    for (const item of base) {
      if (isTombstoned(item, backup.removed) &&
          !(backup.readable &&
            backup.holds.some((h) => queuedScansSamePayload(h, item)))) {
        tombstonedMain++; // discarded copy still in main — purgeable
        continue;
      }
      const r = addRestoreFailedHoldChecked(items, item);
      if (r.outcome === "added") items = r.list;
      else if (r.outcome === "duplicate") mergeDuplicate++;
      else mergeOverCapItems.push(item);
    }
    if (backup.readable) {
      for (const item of backup.holds) {
        const r = addRestoreFailedHoldChecked(items, item);
        if (r.outcome === "added") { items = r.list; backupRestored++; }
        else if (r.outcome === "duplicate") mergeDuplicate++;
        else mergeOverCapItems.push(item); // backup excess, still in backup key
      }
    }
    // Valid preserved excess becomes shown when space frees up
    // (discard/put-back shown holds, then reopen — W2): offer pool
    // entries that sanitise. Loop15 M1: counts are taken from the
    // FINAL state — a revealed pool hold is shown, so it leaves
    // droppedOverCap/droppedPreserved; only pool entries still not
    // shown count, split unreadable vs valid (M4), deduped across
    // keys and against merge-refused holds (M2 stale backup).
    const loadPool = dedupeRawPool([...main.droppedRaw, ...backup.droppedRaw]);
    const backupPoolKeys = new Set(backup.droppedRaw.map(rawPayloadKey));
    let poolRevealed = 0;
    let poolMalformed = 0;
    let poolDiscarded = 0;
    const preservedValidItems: QueuedScan[] = [];
    const noteValid = (q: QueuedScan) => {
      if (!preservedValidItems.some((x) => queuedScansSamePayload(x, q)))
        preservedValidItems.push(q);
    };
    for (const item of mergeOverCapItems) noteValid(item);
    for (const e of loadPool) {
      const q = sanitizeQueuedScan(e, Date.now());
      if (!q) { poolMalformed++; continue; }
      if (isTombstoned(q, backup.removed) &&
          !backup.holds.some((h) => queuedScansSamePayload(h, q))) {
        poolDiscarded++; // discarded copy — purgeable, not "over-cap"
        continue;
      }
      const r = addRestoreFailedHoldChecked(items, q);
      if (r.outcome === "added") {
        items = r.list;
        poolRevealed++;
        if (backupPoolKeys.has(rawPayloadKey(e))) backupRestored++;
      } else if (r.outcome === "duplicate") mergeDuplicate++;
      else noteValid(q);
    }
    // A merge-refused hold revealed from the pool copy is shown now.
    const preservedValid = preservedValidItems.filter(
      (q) => !items.some((x) => queuedScansSamePayload(x, q))).length;
    const droppedExpired = new Set(
      [...main.expiredKeys, ...backup.expiredKeys]).size;
    const droppedMalformed = poolMalformed + new Set(
      [...main.malformedUnpreservedKeys,
       ...backup.malformedUnpreservedKeys]).size;
    const droppedDuplicate =
      main.droppedDuplicate + backup.droppedDuplicate + mergeDuplicate;
    const droppedOverCap = preservedValid;
    // Loop16 M3: unreadable keys count too (main + backup, 1 each;
    // a quarantine copy identical to the unreadable main is the
    // same payload, counted via the main key — quarantineKept is
    // only an OLDER differing copy, a distinct payload).
    const preservedUnreadable = poolMalformed + poolDiscarded +
      tombstonedMain + (quarantineKept ? 1 : 0) +
      (!main.readable ? 1 : 0) +
      (backup.present && !backup.readable ? 1 : 0);
    return {
      items,
      loadFailed: !main.readable,
      backupUnread: backup.present && !backup.readable,
      backupRestored,
      dropped: droppedExpired + droppedMalformed +
        droppedDuplicate + droppedOverCap,
      droppedExpired,
      droppedMalformed,
      droppedDuplicate,
      droppedOverCap,
      droppedPreserved: preservedUnreadable + preservedValid,
      preservedUnreadable,
      preservedValid,
      poolRevealed,
      quarantineKept,
    };
  });
}

export interface SaveHoldsResult {
  /** written to the MAIN hold store (merged) */
  ok: boolean;
  /** written to the backup key instead (main unreadable/write failed) */
  backupSaved: boolean;
  mainUnread: boolean;
  backupUnread: boolean;
  /** the authoritative merged hold list after this save */
  finalHolds: QueuedScan[];
  /** valid holds past the bound, preserved verbatim not deleted */
  droppedOverCap: number;
  quarantined: boolean;
  /** preserved payloads kept in the backup key because the main
   *  array cap (MAX_DROPPED_HOLDS/chars) was full (loop14 W2) */
  preservedInBackup: number;
  /** total preserved payloads after this save (main + backup pool;
   *  a kept quarantine copy is reported separately) */
  droppedPreserved: number;
  /** loop15 M4: pool split — malformed payloads purge deletes vs
   *  valid over-limit holds purge keeps. Loop16 M3: each unreadable
   *  main/backup key also counts once in preservedUnreadable.
   *  Sum = droppedPreserved. */
  preservedUnreadable: number;
  preservedValid: number;
  /** loop15 M2: the SHOWN holds (finalHolds) were written to a
   *  store on this device (main, or backup fallback) even when
   *  `ok` is false because preserved excess could not be written.
   *  The UI must not call shown holds "memory-only" in that state. */
  shownSaved: boolean;
  /** loop15 M2: an explicitly removed hold may still reappear —
   *  its copy survives in a stale/unreadable backup whose rewrite
   *  failed. False when the removal demonstrably landed. */
  removalAtRisk: boolean;
  /** preserved/excess payloads this save could NOT write anywhere —
   *  the UI must not claim they are preserved (loop14 W2).
   *  Loop16 M2: split below — only the VALID part is readable held
   *  scans at risk; wording must never present malformed payloads
   *  at risk as held scans the user may need to rescan.
   *  preservedAtRisk = valid part + unreadable part. */
  preservedAtRisk: number;
  preservedAtRiskValid: number;
  preservedAtRiskUnreadable: number;
  /** session holds rejected by sanitisation on save (loop14 m2):
   *  expired under the 30-day policy / otherwise invalid — they are
   *  NOT in finalHolds and were not saved */
  droppedSessionExpired: number;
  droppedSessionInvalid: number;
  /** an older quarantine copy differs from the merged main payload
   *  and was kept, not auto-cleared (loop14 M2) */
  quarantineKept: boolean;
}

/** Persist the hold list with merge-preserve (loop13 W1/M3, loop14
 *  W1/W2/M1/m2). `list` is the session's authoritative list;
 *  `removed` names holds explicitly discarded/put back in this
 *  change. Session holds are sanitised first (m2) — an expired or
 *  invalid session hold is excluded and counted, never claimed
 *  saved. Sequence rule (W1): a hold in `list` (or already in the
 *  backup list) that is not in THIS save's `removed` retires any
 *  older tombstone for the identical payload — re-holding after a
 *  discard wins over the discard, even with identical id/ts/payload.
 *  Any persisted hold neither in `list` nor `removed` is merged in
 *  subject to the bound; valid excess and recent malformed
 *  payloads from BOTH keys form a preserved pool — what fits the
 *  main-array cap goes in the main store, the overflow stays in
 *  the backup key (W2/M1), so nothing valid is silently deleted
 *  and the backup is only cleared when the pool fully fits.
 *  When the main store is unreadable it is left untouched (raw
 *  payload quarantined) and session holds + tombstones + pool go
 *  to the backup key. */
export async function saveRestoreFailedHoldsChecked(
  list: QueuedScan[], removed: QueuedScan[] = [],
): Promise<SaveHoldsResult> {
  // Loop33 (reaudit-loop32-3 §4.1): snapshot both caller lists
  // once, before the serial queue — a revoked/hostile list never
  // rejects the save. An unreadable session list counts as one
  // invalid session hold and the merge-preserve below still keeps
  // every persisted hold; an unreadable `removed` list cannot
  // prove its removals landed, so removalAtRisk is forced.
  const listSnapshot = snapshotList(list);
  const removedSnapshot = snapshotList(removed);
  const removedUnreadable = removedSnapshot === null;
  return queueWrites(async () => {
    const now = Date.now();
    const main = await readHoldStoreRaw();
    const backup = await readHoldBackupRaw();
    const backupUnread = backup.present && !backup.readable;
    // m2: sanitise the session list before any save claim.
    const sessionClean: QueuedScan[] = [];
    let droppedSessionExpired = 0;
    let droppedSessionInvalid = listSnapshot === null ? 1 : 0;
    for (const item of (listSnapshot ?? []) as QueuedScan[]) {
      const rawTs = safeEntryTs(item);
      const ts = typeof rawTs === "number" ? rawTs : null;
      if (ts !== null && Number.isFinite(ts) && ts < now - HOLD_MAX_AGE_MS) {
        droppedSessionExpired++;
        continue;
      }
      const clean = item ? sanitizeQueuedScan(item, now) : null;
      if (!clean) { droppedSessionInvalid++; continue; }
      sessionClean.push(clean);
    }
    const removedValid = ((removedSnapshot ?? []) as QueuedScan[])
      .filter((e) =>
        typeof safeEntryId(e) === "string" &&
        typeof safeEntryTs(e) === "number");
    // Tombstones older than the 30-day hold retention are pruned.
    const tombCutoff = now - HOLD_MAX_AGE_MS;
    let tombstones: HoldTombstone[] = [
      ...(backup.readable ? backup.removed : []),
      ...removedValid.map(tombstoneOf),
    ].filter((t) => t.ts >= tombCutoff);
    // W1 sequence rule: presence in the session list or the backup
    // list (a re-hold) retires an older tombstone for the identical
    // payload, unless THIS save explicitly removes it again.
    const reheld = [
      ...sessionClean,
      ...(backup.readable ? backup.holds : []),
    ].filter((item) =>
      !removedValid.some((r) => queuedScansSamePayload(r, item)));
    tombstones = tombstones.filter(
      (t) => !reheld.some((item) => isTombstoned(item, [t])));
    // Session list first (bound-checked), then merge-preserve any
    // persisted hold the session had not seen.
    let finalHolds: QueuedScan[] = [];
    const excessRaw: unknown[] = [];
    let droppedOverCap = 0;
    const offer = (item: QueuedScan) => {
      if (isTombstoned(item, tombstones)) return;
      const r = addRestoreFailedHoldChecked(finalHolds, item);
      if (r.outcome === "added") finalHolds = r.list;
      else if (r.outcome === "refused-full") {
        droppedOverCap++;
        excessRaw.push(item);
      }
    };
    for (const item of sessionClean) offer(item);
    if (main.readable) for (const item of main.items) offer(item);
    if (backup.readable) for (const item of backup.holds) offer(item);
    // Valid preserved excess is offered last: when shown holds were
    // put back/discarded, excess becomes shown instead of staying
    // preserved forever (W2 reveal path).
    for (const e of dedupeRawPool([...main.droppedRaw, ...backup.droppedRaw])) {
      const q = sanitizeQueuedScan(e, now);
      if (q) offer(q);
    }
    // Preserved pool (W2/M1): malformed/over-cap payloads from both
    // keys + this merge's valid excess, minus anything now shown,
    // explicitly removed, or expired under the 30-day policy.
    const pool = dedupeRawPool([
      ...main.droppedRaw, ...backup.droppedRaw, ...excessRaw,
    ]).filter((e) => {
      const ts = safeEntryTs(e);
      if (typeof ts === "number" && Number.isFinite(ts) &&
          ts < now - HOLD_MAX_AGE_MS) return false;
      const q = sanitizeQueuedScan(e, now);
      if (q) {
        if (finalHolds.some((h) => queuedScansSamePayload(h, q)))
          return false;
        if (isTombstoned(q, tombstones)) return false;
        if (removedValid.some((r) => queuedScansSamePayload(r, q)))
          return false;
      }
      return true;
    });
    // Loop15 M4: split the pool for the purge banner — malformed
    // payloads (purge deletes) vs valid over-limit holds (kept).
    const preservedValid = pool.filter(
      (e) => sanitizeQueuedScan(e, now)).length;
    // Loop16 M3: an unreadable main/backup key is preserved
    // unreadable data (counted once each) even when this save
    // succeeds beside it — the purge banner must not claim none.
    const unreadableKeys = (!main.readable ? 1 : 0) +
      (backupUnread ? 1 : 0);
    const preservedUnreadable =
      pool.length - preservedValid + unreadableKeys;
    const base = {
      mainUnread: !main.readable, backupUnread, finalHolds,
      droppedOverCap,
      droppedPreserved: preservedUnreadable + preservedValid,
      preservedUnreadable,
      preservedValid,
      droppedSessionExpired, droppedSessionInvalid,
    };
    // Loop16 M2: classify an at-risk payload set valid vs unreadable.
    const atRiskOf = (list: unknown[]) => {
      const valid = list.filter((e) => sanitizeQueuedScan(e, now)).length;
      return {
        preservedAtRisk: list.length,
        preservedAtRiskValid: valid,
        preservedAtRiskUnreadable: list.length - valid,
      };
    };
    const noRisk = {
      preservedAtRisk: 0, preservedAtRiskValid: 0,
      preservedAtRiskUnreadable: 0,
    };
    // Loop15 M2: could a removed hold resurrect from the backup as
    // it stood before this save? Only if its payload is in the
    // stale backup holds/pool and the backup rewrite does not land.
    const staleBackupHasRemoved = removedValid.length > 0 &&
      (backupUnread ||
      (backup.readable && removedValid.some((r) =>
        backup.holds.some((h) => queuedScansSamePayload(h, r)) ||
        backup.droppedRaw.some((e) => {
          const q = sanitizeQueuedScan(e, now);
          return !!q && queuedScansSamePayload(q, r);
        }))));

    if (!main.readable) {
      const q = await quarantineUnreadableHolds(main.rawUnreadable);
      if (backupUnread) {
        // Neither store can be written without blind-overwriting
        // unread holds — write nothing; holds are memory-only.
        return {
          ...base, ok: false, backupSaved: false,
          quarantined: q.quarantined, quarantineKept: q.keptOlder,
          preservedInBackup: 0, ...atRiskOf(pool),
          shownSaved: false, removalAtRisk: removedUnreadable || staleBackupHasRemoved,
        };
      }
      try {
        await AsyncStorage.setItem(HOLD_BACKUP_KEY, JSON.stringify({
          v: 1, holds: finalHolds, removed: tombstones,
          droppedRaw: pool,
        }));
        return {
          ...base, ok: false, backupSaved: true,
          quarantined: q.quarantined, quarantineKept: q.keptOlder,
          preservedInBackup: pool.length, ...noRisk,
          shownSaved: true, removalAtRisk: removedUnreadable,
        };
      } catch {
        return {
          ...base, ok: false, backupSaved: false,
          quarantined: q.quarantined, quarantineKept: q.keptOlder,
          preservedInBackup: 0, ...atRiskOf(pool),
          shownSaved: false, removalAtRisk: removedUnreadable || staleBackupHasRemoved,
        };
      }
    }

    // Main readable: split the pool at the main-array cap; overflow
    // stays in the backup key instead of being deleted (W2).
    const mainPreserved: unknown[] = [];
    const overflow: unknown[] = [];
    let preservedChars = 0;
    for (const e of pool) {
      const size = rawPayloadKey(e).length;
      if (mainPreserved.length < MAX_DROPPED_HOLDS &&
          preservedChars + size <= MAX_DROPPED_HOLD_CHARS) {
        mainPreserved.push(e);
        preservedChars += size;
      } else overflow.push(e);
    }
    try {
      await AsyncStorage.setItem(
        HOLD_KEY, JSON.stringify([...finalHolds, ...mainPreserved]));
    } catch {
      // Main write failed: fall back to the backup key so the
      // session list + tombstones + pool still survive a reload.
      if (!backupUnread) {
        try {
          await AsyncStorage.setItem(HOLD_BACKUP_KEY, JSON.stringify({
            v: 1, holds: finalHolds, removed: tombstones,
            droppedRaw: pool,
          }));
          return {
            ...base, ok: false, backupSaved: true, quarantined: false,
            quarantineKept: false, preservedInBackup: pool.length,
            ...noRisk, shownSaved: true, removalAtRisk: removedUnreadable,
          };
        } catch { /* fall through to memory-only */ }
      }
      return {
        ...base, ok: false, backupSaved: false, quarantined: false,
        quarantineKept: false, preservedInBackup: 0,
        ...atRiskOf(pool), shownSaved: false,
        removalAtRisk: removedUnreadable || staleBackupHasRemoved,
      };
    }
    // Merged main write landed. Backup: kept (with the overflow
    // pool) when the pool did not fit, cleared when it did — and
    // never blind-deleted while unreadable.
    let preservedInBackup = 0;
    let atRiskList: unknown[] = [];
    let ok = true;
    // Loop15 M2: did the backup rewrite land? If not, a stale
    // backup copy of a removed hold can still resurrect it; if it
    // did (or the stale backup never held the removed payload),
    // the removal demonstrably landed in the main store.
    let backupRewriteLanded = false;
    if (!backupUnread) {
      if (overflow.length > 0) {
        try {
          await AsyncStorage.setItem(HOLD_BACKUP_KEY, JSON.stringify({
            v: 1, holds: [], removed: tombstones, droppedRaw: overflow,
          }));
          preservedInBackup = overflow.length;
          backupRewriteLanded = true;
        } catch {
          // Main holds are saved but the overflow pool could not be
          // written — report it, never claim preservation (W2).
          // Shown holds ARE saved (shownSaved) — only the excess
          // pool is at risk (loop15 M2).
          ok = false;
          atRiskList = overflow;
        }
      } else {
        try {
          await AsyncStorage.removeItem(HOLD_BACKUP_KEY);
          backupRewriteLanded = true;
        } catch { /* stale backup merges idempotently; removalAtRisk covers resurrection */ }
      }
    } else if (overflow.length > 0) {
      // Overflow cannot go to the unreadable backup key and did not
      // fit the main cap — say so instead of deleting silently.
      ok = false;
      atRiskList = overflow;
    }
    // Quarantine (M2): auto-clear ONLY a copy identical to the main
    // payload just merged; an older differing copy is kept and
    // reported — it may be the only copy of those holds.
    let quarantineKept = false;
    const existingQuarantine = await readQuarantine();
    if (existingQuarantine) {
      if (existingQuarantine === main.raw) {
        try { await AsyncStorage.removeItem(HOLD_QUARANTINE_KEY); } catch { /* cleared on a later save/purge */ }
      } else quarantineKept = true;
    }
    return {
      ...base, ok, backupSaved: false, quarantined: false,
      quarantineKept, preservedInBackup, ...atRiskOf(atRiskList),
      shownSaved: true,
      removalAtRisk: removedUnreadable || (!backupRewriteLanded && staleBackupHasRemoved),
    };
  });
}

/** Persist the hold list; false = not written to the main store
 *  (see saveRestoreFailedHoldsChecked for backup/memory detail). */
export async function saveRestoreFailedHolds(
  list: QueuedScan[],
): Promise<boolean> {
  return (await saveRestoreFailedHoldsChecked(list)).ok;
}

export interface PurgeHoldsResult {
  /** every stage landed — purge complete */
  ok: boolean;
  /** loop15 m2: some stages landed before a write failed, so some
   *  unreadable payloads ARE already deleted and some may remain —
   *  never report a plain "could NOT be deleted". Retry completes. */
  partial: boolean;
  /** refused without writing: a key was unreadable */
  refusedUnreadable: boolean;
  /** unreadable/discarded payloads this purge set out to delete
   *  (malformed pool + discarded copies + tombstoned main copies +
   *  quarantine copy); all deleted only when `ok` */
  deletedUnreadable: number;
  /** valid held scans kept through purge (backup list + overflow).
   *  Loop16 M1: split below — keptValidShown are already shown in
   *  the held banner after purge (main + backup holds that fit the
   *  held-list bound), keptValidOverLimit are the not-yet-shown
   *  excess revealed after put-back/discard + reopen. Wording must
   *  never label shown holds "over-limit".
   *  keptValid = keptValidShown + keptValidOverLimit. */
  keptValid: number;
  keptValidShown: number;
  keptValidOverLimit: number;
}

/** Explicit purge of preserved unreadable hold payloads (loop14
 *  M2 — complete): main-store malformed payloads, tombstoned main
 *  copies, backup-key malformed payloads and the quarantine copy
 *  are all deleted. Valid over-limit holds in the preserved pool
 *  are NOT unreadable — they are kept (moved to the backup list,
 *  bounded at MAX_RESTORE_HOLDS with overflow in droppedRaw,
 *  loop15 m2) so purge never deletes a held scan the user has
 *  not seen. Refuses (writes nothing) when either key is
 *  unreadable: purging blind could delete valid holds, and a
 *  partial purge must not be claimed complete. Writes run
 *  backup → main → quarantine and a mid-sequence failure reports
 *  `partial` (loop15 m2) instead of a plain false. */
export async function purgeDroppedHoldsChecked(): Promise<PurgeHoldsResult> {
  return queueWrites(async () => {
    const main = await readHoldStoreRaw();
    const backup = await readHoldBackupRaw();
    if (!main.readable || (backup.present && !backup.readable))
      return { ok: false, partial: false, refusedUnreadable: true,
        deletedUnreadable: 0, keptValid: 0,
        keptValidShown: 0, keptValidOverLimit: 0 };
    const now = Date.now();
    const keptMain = main.items.filter(
      (item) => !isTombstoned(item, backup.removed) ||
        backup.holds.some((h) => queuedScansSamePayload(h, item)));
    const tombstonedMain = main.items.length - keptMain.length;
    // Valid preserved holds survive purge in the backup list.
    const pool = dedupeRawPool([...main.droppedRaw, ...backup.droppedRaw]);
    let malformedPool = 0;
    let discardedPool = 0;
    const validCandidates: QueuedScan[] = [];
    const noteCandidate = (q: QueuedScan) => {
      if (keptMain.some((h) => queuedScansSamePayload(h, q))) return;
      if (!validCandidates.some((h) => queuedScansSamePayload(h, q)))
        validCandidates.push(q);
    };
    for (const h of backup.holds) noteCandidate(h);
    for (const e of pool) {
      const q = sanitizeQueuedScan(e, now);
      if (!q) { malformedPool++; continue; } // malformed — purged
      if (isTombstoned(q, backup.removed) &&
          !backup.holds.some((h) => queuedScansSamePayload(h, q))) {
        discardedPool++; // discarded — purged
        continue;
      }
      noteCandidate(q);
    }
    // Loop15 m2: the backup list stays bounded — what does not fit
    // the hold bound (count/payload chars) goes to droppedRaw
    // overflow, still preserved and counted on reload.
    let backupHolds: QueuedScan[] = [];
    const overflowRaw: QueuedScan[] = [];
    for (const q of validCandidates) {
      const r = addRestoreFailedHoldChecked(backupHolds, q);
      if (r.outcome === "added") backupHolds = r.list;
      else if (r.outcome === "refused-full") overflowRaw.push(q);
    }
    const quarantine = await readQuarantine();
    const deletedUnreadable = malformedPool + discardedPool +
      tombstonedMain + (quarantine ? 1 : 0);
    const keptValid = validCandidates.length;
    // Loop16 M1 / loop17 M1: simulate the post-purge load to split
    // shown vs over-limit — in the WRITTEN order the load actually
    // offers them (kept main holds, then backupHolds, then the
    // overflow pool), NOT candidate order. The purge reorders
    // candidates (greedy-from-empty backupHolds first, overflow
    // last), and under the total-size bound greedy packing is
    // order-sensitive, so candidate-order simulation miscounts
    // shown vs over-limit when a smaller backup hold follows a
    // larger overflow candidate.
    let shownList: QueuedScan[] = [];
    for (const q of keptMain) {
      const r = addRestoreFailedHoldChecked(shownList, q);
      if (r.outcome === "added") shownList = r.list;
    }
    let keptValidShown = 0;
    for (const q of [...backupHolds, ...overflowRaw]) {
      const r = addRestoreFailedHoldChecked(shownList, q);
      if (r.outcome === "added") { shownList = r.list; keptValidShown++; }
    }
    const keptValidOverLimit = keptValid - keptValidShown;
    // Loop18 W1: tombstones matching KEPT payloads retire in the
    // FIRST backup write. A kept main hold can be tombstoned when
    // the backup list holds the same payload (keptMain exception
    // above); it is then excluded from backupHolds/overflowRaw as
    // a duplicate, so keeping its tombstone until the best-effort
    // clear left an `ok` purge able to hide the shown hold (clear
    // failure → post-purge load filters the main copy, backup-hold
    // exception gone) and a second purge would delete it as
    // "unreadable". The payload is being kept, so its tombstone
    // has no discarded copy left to filter that is distinguishable
    // from the kept one. Tombstones for DISCARDED payloads stay in
    // this write: if the main rewrite then fails (partial), they
    // still filter the discarded copies in the stale main store.
    const keptPayloads = [...keptMain, ...validCandidates];
    const remainingTombstones = backup.removed.filter(
      (t) => !keptPayloads.some((q) => isTombstoned(q, [t])));
    let stage = 0;
    try {
      if (backupHolds.length > 0 || overflowRaw.length > 0 ||
          remainingTombstones.length > 0) {
        await AsyncStorage.setItem(HOLD_BACKUP_KEY, JSON.stringify({
          v: 1, holds: backupHolds, removed: remainingTombstones,
          droppedRaw: overflowRaw,
        }));
      } else {
        await AsyncStorage.removeItem(HOLD_BACKUP_KEY);
      }
      stage = 1;
      await AsyncStorage.setItem(HOLD_KEY, JSON.stringify(keptMain));
      stage = 2;
      await AsyncStorage.removeItem(HOLD_QUARANTINE_KEY);
      // Main + quarantine landed: remaining tombstones match only
      // discarded payloads whose copies are now deleted — clear
      // them best-effort (keeping them is harmless; no payload
      // remains for them to filter, and a later save prunes them).
      if (remainingTombstones.length > 0) {
        try {
          if (backupHolds.length > 0 || overflowRaw.length > 0) {
            await AsyncStorage.setItem(HOLD_BACKUP_KEY, JSON.stringify({
              v: 1, holds: backupHolds, removed: [],
              droppedRaw: overflowRaw,
            }));
          } else {
            await AsyncStorage.removeItem(HOLD_BACKUP_KEY);
          }
        } catch { /* tombstones kept — no payload remains */ }
      }
      return { ok: true, partial: false, refusedUnreadable: false,
        deletedUnreadable, keptValid, keptValidShown,
        keptValidOverLimit };
    } catch {
      return { ok: false, partial: stage > 0, refusedUnreadable: false,
        deletedUnreadable, keptValid, keptValidShown,
        keptValidOverLimit };
    }
  });
}

export async function purgeDroppedHolds(): Promise<boolean> {
  return (await purgeDroppedHoldsChecked()).ok;
}

/** Explicit purge of preserved unreadable pending-scan payloads,
 *  including any with identifiers (loop8 M6 privacy path). */
export async function purgeDroppedQueue(): Promise<boolean> {
  return queueWrites(async () => {
    const loaded = await loadQueueResult();
    if (loaded.loadFailed) return false;
    return persist(loaded.items, []);
  });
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
