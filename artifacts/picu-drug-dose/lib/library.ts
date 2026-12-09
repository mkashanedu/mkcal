/**
 * My Library — bookmarks (expansion batch), on-device only.
 *
 * Platform honesty: the web build cannot store arbitrary local files —
 * the library therefore holds (a) built-in documents linked from the
 * publisher's own site and (b) user bookmarks = a name + a URL,
 * opened in the browser. No file upload is offered or implied.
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
  /** path served with the app (web) */
  path: string;
}

export const BUILT_IN_DOCS: BuiltInDoc[] = [
  {
    title: "JCI Standards — Hospitals, 8th Edition (Standards-Only List)",
    subtitle: "The free standards-only list JCI publishes itself — the source quoted in the Patient Safety hub.",
    path: "https://digitalassets.jointcommission.org/api/public/content/79e9f5d2cd444a1a9178ab3f9487889a?v=4d4ea7b7",
  },
];

export function isValidBookmarkUrl(url: string): boolean {
  const u = url.trim();
  return /^https?:\/\/[^\s]+\.[^\s]+$/i.test(u);
}

export async function loadBookmarks(): Promise<LibraryBookmark[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr)
      ? arr.filter((b) => b && typeof b.name === "string" && typeof b.url === "string")
      : [];
  } catch {
    return [];
  }
}

export async function saveBookmarks(list: LibraryBookmark[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(list));
  } catch { /* ignore */ }
}
