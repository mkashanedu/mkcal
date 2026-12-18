/**
 * My Library — bookmarks (expansion batch), on-device only.
 *
 * Platform honesty: the web build cannot store arbitrary local files —
 * the library therefore holds (a) built-in documents linked from the
 * publisher's own site and (b) user bookmarks = a name + a URL,
 * opened in the browser. No file upload is offered or implied.
 * The built-in JCI document is an EXTERNAL link: it does not ship
 * with the app and needs a network connection (audit F-33) — UI copy
 * must say so, never "works offline".
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "peadscal_library_bookmarks_v1";

export interface LibraryBookmark {
  id: string;
  name: string;
  url: string;
  ts: number;
}

export interface BuiltInDoc {
  title: string;
  subtitle: string;
  /** External publisher URL — requires network; NOT bundled/offline. */
  path: string;
  external: true;
}

export const BUILT_IN_DOCS: BuiltInDoc[] = [
  {
    title: "JCI Standards — Hospitals, 8th Edition (Standards-Only List)",
    subtitle:
      "External link to the free standards-only list JCI publishes itself — the source quoted in the Patient Safety hub. Needs an internet connection; it does not ship with the app and does not work offline.",
    path: "https://digitalassets.jointcommission.org/api/public/content/79e9f5d2cd444a1a9178ab3f9487889a?v=4d4ea7b7",
    external: true,
  },
];

/** HTTPS only — matches the UI wording ("starting with https://"). */
export function isValidBookmarkUrl(url: string): boolean {
  const u = url.trim();
  if (!/^https:\/\/[^\s]+\.[^\s]+$/i.test(u)) return false;
  try {
    const parsed = new URL(u);
    return parsed.protocol === "https:" && parsed.hostname.includes(".");
  } catch {
    return false;
  }
}

/** Normalised form for duplicate detection. */
export function normaliseBookmarkUrl(url: string): string {
  return url.trim().toLowerCase().replace(/\/$/, "");
}

export function isDuplicateBookmark(
  list: readonly LibraryBookmark[],
  url: string,
): boolean {
  const n = normaliseBookmarkUrl(url);
  return list.some((b) => normaliseBookmarkUrl(b.url) === n);
}

let bookmarkSeq = 0;
/** Collision-resistant bookmark id (Date.now() alone can collide). */
export function newBookmarkId(now: number = Date.now()): string {
  bookmarkSeq = (bookmarkSeq + 1) % 1_000_000;
  return `bm-${now.toString(36)}-${bookmarkSeq.toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;
}

/** Validate + de-duplicate a stored list on load (never trust storage). */
export function sanitiseBookmarks(raw: unknown): LibraryBookmark[] {
  if (!Array.isArray(raw)) return [];
  const seenUrls = new Set<string>();
  const seenIds = new Set<string>();
  const out: LibraryBookmark[] = [];
  for (const b of raw) {
    if (!b || typeof b.name !== "string" || typeof b.url !== "string") continue;
    const name = b.name.trim();
    const url = b.url.trim();
    if (!name || !isValidBookmarkUrl(url)) continue;
    const n = normaliseBookmarkUrl(url);
    if (seenUrls.has(n)) continue;
    seenUrls.add(n);
    let id = typeof b.id === "string" && b.id ? b.id : newBookmarkId();
    if (seenIds.has(id)) id = newBookmarkId();
    seenIds.add(id);
    out.push({ id, name, url, ts: typeof b.ts === "number" ? b.ts : 0 });
  }
  return out;
}

export async function loadBookmarks(): Promise<LibraryBookmark[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    return sanitiseBookmarks(JSON.parse(raw));
  } catch {
    return [];
  }
}

export async function saveBookmarks(list: LibraryBookmark[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(sanitiseBookmarks(list)));
  } catch { /* ignore */ }
}
