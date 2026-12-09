/**
 * PeadsCal AI — client side of netlify/functions/ai.js.
 *
 * Responsibilities:
 *  - BYOK: the user's own Gemini key lives ONLY in AsyncStorage on this
 *    device. It is sent per-request in the x-user-gemini-key header and
 *    is never stored anywhere else. Without it, the server key is used.
 *  - One automatic retry on a network failure / timeout, so a single
 *    dropped connection never surfaces to the user (plan §4).
 *  - Typed outcomes instead of raw errors: callers switch on `status`
 *    and always land on a local fallback — quota, bad key, or a plain
 *    "try again / use the built-in data" path. No dead-end screens.
 *  - The numeric guard: extractNumbers + numbersAreGrounded verify that
 *    every digit-number in an AI reply already exists in the data that
 *    was sent. AI text that invents a number is discarded by callers.
 *  - Chat history on-device only (AsyncStorage, capped at 100).
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

import { browserOffline } from "@/lib/labQueue";

const KEY_STORAGE = "peadscal_user_gemini_key_v1";
const CHAT_STORAGE = "peadscal_ai_chat_v1";
const MAX_CHAT = 100;
const REQUEST_TIMEOUT_MS = 60_000;

// ─── BYOK key (device only) ──────────────────────────────────────────────────
export async function loadUserGeminiKey(): Promise<string> {
  try {
    return (await AsyncStorage.getItem(KEY_STORAGE)) ?? "";
  } catch {
    return "";
  }
}

export async function saveUserGeminiKey(key: string): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY_STORAGE, key.trim());
  } catch { /* storage not reachable — the key simply will not persist */ }
}

export async function clearUserGeminiKey(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY_STORAGE);
  } catch { /* ignore */ }
}

// ─── AI calls ────────────────────────────────────────────────────────────────
export type AiTask = "ping" | "explain" | "chat" | "handover" | "vial" | "general";

export type AiResult =
  | {
      status: "ok";
      text?: string;
      fields?: Record<string, string>;
      drugName?: string;
      concentrationText?: string;
      allText?: string;
      model?: string;
    }
  | { status: "quota" }
  | { status: "bad-key" }
  | { status: "failed" };

interface AiResponseBody {
  ok?: boolean;
  text?: string;
  fields?: Record<string, string>;
  drugName?: string;
  concentrationText?: string;
  allText?: string;
  model?: string;
  error?: string;
  code?: string;
}

async function postOnce(
  task: AiTask,
  payload: Record<string, unknown>,
  userKey: string,
  timeoutMs: number = REQUEST_TIMEOUT_MS,
): Promise<AiResult> {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (userKey) headers["x-user-gemini-key"] = userKey;
    const res = await fetch("/.netlify/functions/ai", {
      method: "POST",
      headers,
      body: JSON.stringify({ task, ...payload }),
      signal: controller?.signal,
    });
    const body = (await res.json().catch(() => ({}))) as AiResponseBody;
    if (body.code === "QUOTA_EXHAUSTED" || body.error === "QUOTA_EXHAUSTED") return { status: "quota" };
    if (body.code === "BAD_USER_KEY") return { status: "bad-key" };
    if (!res.ok || !body.ok) return { status: "failed" };
    return {
      status: "ok",
      text: body.text,
      fields: body.fields,
      drugName: body.drugName,
      concentrationText: body.concentrationText,
      allText: body.allText,
      model: body.model,
    };
  } catch {
    // network failure / timeout / abort — the caller decides the fallback
    return { status: "failed" };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Call the AI function with the saved BYOK key (if any) and ONE automatic
 * retry on a network-layer failure. Quota and bad-key outcomes are
 * returned immediately — retrying them cannot help.
 */
export async function callAi(task: AiTask, payload: Record<string, unknown>): Promise<AiResult> {
  if (browserOffline()) return { status: "failed" };
  const userKey = await loadUserGeminiKey().catch(() => "");
  const first = await postOnce(task, payload, userKey);
  if (first.status !== "failed") return first;
  return postOnce(task, payload, userKey);
}

/**
 * Vial Photo Check: one attempt with a longer timeout (the payload is a
 * photo). No automatic retry — re-sending a multi-MB image on a slow
 * ward connection would double the wait and the quota use; the screen
 * offers a manual "try again" instead.
 */
export async function callAiVial(imageDataUrl: string, focus?: "name"): Promise<AiResult> {
  if (browserOffline()) return { status: "failed" };
  const userKey = await loadUserGeminiKey().catch(() => "");
  return postOnce("vial", focus ? { image: imageDataUrl, focus } : { image: imageDataUrl }, userKey, 120_000);
}

// ─── Numeric guard ───────────────────────────────────────────────────────────
/** Every digit-number written in a text (integers and decimals). */
export function extractNumbers(text: string): number[] {
  const out: number[] = [];
  const re = /\d+(?:\.\d+)?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const v = parseFloat(m[0]);
    if (Number.isFinite(v)) out.push(v);
  }
  return out;
}

const sameNum = (a: number, b: number): boolean => Math.abs(a - b) < 0.005 * Math.max(1, Math.abs(a), Math.abs(b));

/**
 * True when every digit-number in `reply` already appears in one of the
 * `allowedSources` (the exact data that was sent to the AI, plus the
 * user's own question). This is the hard guarantee that no dosing
 * number can originate from the AI: an invented number fails the check
 * and the caller discards the reply for its local fallback.
 */
export function numbersAreGrounded(reply: string, allowedSources: string[]): boolean {
  const allowed = new Set<number>();
  for (const src of allowedSources) {
    for (const n of extractNumbers(src)) allowed.add(Math.round(n * 1000) / 1000);
  }
  for (const n of extractNumbers(reply)) {
    let found = false;
    for (const a of allowed) {
      if (sameNum(a, n)) { found = true; break; }
    }
    if (!found) return false;
  }
  return true;
}

// ─── Chat history (device only) ──────────────────────────────────────────────
export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  ts: number;
  /** reference line shown under a grounded answer, when any */
  reference?: string;
  /** v14: answer came from the AI's general knowledge, NOT app data —
   * the UI must label it as such */
  general?: boolean;
  /** the user tapped Report on this AI message (Play policy affordance) */
  reported?: boolean;
}

export async function loadChatHistory(): Promise<ChatMessage[]> {
  try {
    const raw = await AsyncStorage.getItem(CHAT_STORAGE);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((m) => m && typeof m.text === "string") : [];
  } catch {
    return [];
  }
}

export async function saveChatHistory(messages: ChatMessage[]): Promise<void> {
  try {
    await AsyncStorage.setItem(CHAT_STORAGE, JSON.stringify(messages.slice(-MAX_CHAT)));
  } catch { /* history is a convenience, never block care */ }
}

export async function clearChatHistory(): Promise<void> {
  try {
    await AsyncStorage.removeItem(CHAT_STORAGE);
  } catch { /* ignore */ }
}
