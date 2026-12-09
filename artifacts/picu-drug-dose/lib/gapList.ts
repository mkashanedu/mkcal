/**
 * Assistant gap list (v14) — Kashan's rule: "jo app pe nahi, wo verify
 * karke add karo — kuch bhi miss nahi hona chahiye."
 *
 * Every Assistant question that the app's own data could NOT answer
 * (no grounding entries matched) is recorded here, on this device
 * only. The list is the work queue for the verify-and-add pipeline:
 * topics get checked against Harriet Lane 24e / Nelson and added to
 * the app data in later batches, so the same question is answered
 * from verified data next time.
 *
 * Nothing leaves the device; the list is viewable and clearable from
 * the Assistant screen.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

const GAP_STORAGE = "peadscal_ai_gaplist_v1";
const MAX_GAPS = 200;

export interface GapQuestion {
  question: string;
  ts: number;
  /** true when a labelled general-knowledge answer was given anyway */
  answeredGenerally: boolean;
}

export async function loadGapList(): Promise<GapQuestion[]> {
  try {
    const raw = await AsyncStorage.getItem(GAP_STORAGE);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr)
      ? arr.filter((g) => g && typeof g.question === "string")
      : [];
  } catch {
    return [];
  }
}

export async function addGapQuestion(question: string, answeredGenerally: boolean): Promise<void> {
  try {
    const q = question.trim();
    if (q.length < 3) return;
    const list = await loadGapList();
    if (list.some((g) => g.question.toLowerCase() === q.toLowerCase())) return;
    list.push({ question: q, ts: Date.now(), answeredGenerally });
    await AsyncStorage.setItem(GAP_STORAGE, JSON.stringify(list.slice(-MAX_GAPS)));
  } catch { /* the gap list is a work queue, never block care */ }
}

export async function clearGapList(): Promise<void> {
  try {
    await AsyncStorage.removeItem(GAP_STORAGE);
  } catch { /* ignore */ }
}
