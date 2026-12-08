/**
 * My Notes — personal notes kept on this device only (AsyncStorage).
 * Create / edit / delete / search; a note can be shared as plain text
 * through the system share sheet. Nothing leaves the device unless the
 * user shares a note themselves.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface MyNote {
  id: string;
  title: string;
  body: string;
  updatedAt: number;
}

const NOTES_KEY = "peadscal_my_notes_v1";
const MAX_NOTES = 200;

export async function loadNotes(): Promise<MyNote[]> {
  try {
    const raw = await AsyncStorage.getItem(NOTES_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter(
        (n): n is MyNote =>
          !!n && typeof n === "object" && typeof n.id === "string" &&
          typeof n.title === "string" && typeof n.body === "string" &&
          typeof n.updatedAt === "number",
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

async function persist(notes: MyNote[]): Promise<void> {
  await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(notes.slice(0, MAX_NOTES)));
}

/** Insert or update a note; returns the stored note. */
export async function saveNote(note: MyNote): Promise<MyNote> {
  const notes = await loadNotes();
  const idx = notes.findIndex((n) => n.id === note.id);
  if (idx >= 0) notes[idx] = note;
  else notes.unshift(note);
  await persist(notes);
  return note;
}

export async function deleteNote(id: string): Promise<void> {
  const notes = await loadNotes();
  await persist(notes.filter((n) => n.id !== id));
}

/** Case-insensitive title + body search (pure — unit-testable). */
export function searchNotes(notes: MyNote[], query: string): MyNote[] {
  const q = query.trim().toLowerCase();
  if (!q) return notes;
  return notes.filter(
    (n) => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q),
  );
}

export function newNoteId(): string {
  return `note-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}
