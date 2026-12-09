/**
 * Study hub persistence (expansion batch) — on-device only.
 * Exam history (cap 50) and flashcard review state in AsyncStorage.
 * Scheduling maths lives in lib/flashcardReview.ts; exam maths in
 * lib/examMode.ts.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

import type { ExamResult } from "./examMode";
import type { ReviewMap } from "./flashcardReview";

const EXAM_KEY = "peadscal_exam_history_v1";
const REVIEW_KEY = "peadscal_flashcard_review_v1";
const MAX_EXAMS = 50;

export async function loadExamHistory(): Promise<ExamResult[]> {
  try {
    const raw = await AsyncStorage.getItem(EXAM_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((e) => e && typeof e.ts === "number") : [];
  } catch {
    return [];
  }
}

export async function saveExamResult(result: ExamResult): Promise<ExamResult[]> {
  const list = [result, ...(await loadExamHistory())].slice(0, MAX_EXAMS);
  try {
    await AsyncStorage.setItem(EXAM_KEY, JSON.stringify(list));
  } catch { /* history is a study aid, never block */ }
  return list;
}

export async function loadReviewMap(): Promise<ReviewMap> {
  try {
    const raw = await AsyncStorage.getItem(REVIEW_KEY);
    if (!raw) return {};
    const obj = JSON.parse(raw);
    return obj && typeof obj === "object" ? obj : {};
  } catch {
    return {};
  }
}

export async function saveReviewMap(map: ReviewMap): Promise<void> {
  try {
    await AsyncStorage.setItem(REVIEW_KEY, JSON.stringify(map));
  } catch { /* ignore */ }
}
