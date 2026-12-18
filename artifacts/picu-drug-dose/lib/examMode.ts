/**
 * Exam Mode — timed MCQ sessions (expansion batch). Pure logic only
 * (no RN / storage imports); persistence lives in lib/studyStore.ts.
 *
 * Questions are drawn from sources that already exist in the app:
 *  - the formulary quiz engine (lib/quiz.ts)          → category "Drugs"
 *  - SAFETY_MCQ (Patient Safety / JCI topics)         → category "Safety / JCI"
 *  - TOPIC_MCQ (clinical topics)                      → their own categories
 *  - lesion SpO₂-target questions from STUDY_TOPICS   → category "Lesions"
 *  - lab reference-range questions from LAB_PANELS    → category "Labs"
 * Every correct answer is an exact value from the source data.
 * Timing: 60 seconds per question (10 questions = 10 min, 20 = 20 min).
 */
import type { Drug } from "../constants/drugs";
import { LAB_PANELS } from "../constants/labRanges";
import { SAFETY_MCQ, STUDY_TOPICS, TOPIC_MCQ } from "../constants/studyTopics";
import { generateQuiz, mulberry32, type Rng } from "./quiz";

export { mulberry32 };
export type { Rng };

export const SECONDS_PER_QUESTION = 60;
export const EXAM_SIZES = [10, 20] as const;

export interface ExamQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  /** Why the keyed answer is correct — shown in the review. */
  explanation: string;
  reference: string;
  category: string;
}

function shuffle<T>(arr: T[], rng: Rng): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function withShuffledOptions(
  q: { question: string; options: string[]; correctIndex: number; explanation: string; reference: string },
  category: string,
  rng: Rng,
): ExamQuestion {
  const correctText = q.options[q.correctIndex];
  const options = shuffle(q.options, rng);
  return {
    question: q.question,
    options,
    correctIndex: options.indexOf(correctText),
    explanation: q.explanation,
    reference: q.reference,
    category,
  };
}

/** Lesion SpO₂-target questions — ONE per distinct target value.
 *  Most of the 19 lesions share "Normal >95%", so one question per lesion
 *  made the set repetitive/trivial (audit F-32); one representative
 *  lesion per distinct target keeps every question discriminating. */
export function lesionQuestions(rng: Rng): ExamQuestion[] {
  const targets = [...new Set(STUDY_TOPICS.map((t) => t.spo2Target))];
  if (targets.length < 4) return [];
  const representatives = targets.map(
    (target) => shuffle(STUDY_TOPICS.filter((t) => t.spo2Target === target), rng)[0],
  );
  return representatives.map((t) => {
    const others = shuffle(targets.filter((x) => x !== t.spo2Target), rng).slice(0, 3);
    const options = shuffle([t.spo2Target, ...others], rng);
    return {
      question: `What is the post-op target SpO₂ for ${t.title}?`,
      options,
      correctIndex: options.indexOf(t.spo2Target),
      explanation: `The source pathway for ${t.title} states the post-op target as ${t.spo2Target}. Targets differ by physiology: biventricular repairs aim for normal saturations, single-ventricle/shunt stages accept lower ranges.`,
      reference: t.reference,
      category: "Lesions",
    };
  });
}

/** Lab reference-range questions from the child age band of LAB_PANELS. */
export function labQuestions(rng: Rng): ExamQuestion[] {
  interface Cand { name: string; text: string; unit: string; reference: string }
  const cands: Cand[] = [];
  for (const panel of LAB_PANELS) {
    for (const a of panel.analytes) {
      if (a.kind !== "numeric" || !a.ranges) continue;
      const r = a.ranges.child;
      if (!r || (a.flagMode && a.flagMode !== "range")) continue;
      cands.push({
        name: a.name,
        text: `${r.low}–${r.high}${a.unit ? ` ${a.unit}` : ""}`,
        unit: a.unit,
        reference: panel.reference,
      });
    }
  }
  const out: ExamQuestion[] = [];
  for (const c of shuffle(cands, rng)) {
    const sameUnit = cands.filter((x) => x !== c && x.unit === c.unit && x.text !== c.text);
    const distractors: string[] = [];
    for (const d of shuffle(sameUnit, rng)) {
      if (distractors.length >= 3) break;
      if (!distractors.includes(d.text)) distractors.push(d.text);
    }
    if (distractors.length < 3) continue;
    const options = shuffle([c.text, ...distractors], rng);
    out.push({
      question: `What is the reference range for ${c.name} in a child?`,
      options,
      correctIndex: options.indexOf(c.text),
      explanation: `The lab panel entry for ${c.name} gives the child reference range as ${c.text}. The other options are ranges for other analytes with the same unit.`,
      reference: c.reference,
      category: "Labs",
    });
    if (out.length >= 12) break;
  }
  return out;
}

/** The full exam pool from every in-app question source. */
export function examPool(drugs: Drug[], rng: Rng): ExamQuestion[] {
  const pool: ExamQuestion[] = [];
  for (const q of generateQuiz(drugs, 40, rng)) {
    pool.push({
      question: q.question,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
      reference: q.reference,
      category: "Drugs",
    });
  }
  for (const q of SAFETY_MCQ) pool.push(withShuffledOptions(q, "Safety / JCI", rng));
  for (const q of TOPIC_MCQ) pool.push(withShuffledOptions(q, q.category, rng));
  pool.push(...lesionQuestions(rng));
  pool.push(...labQuestions(rng));
  return pool;
}

/** Build one exam of `count` questions (fewer if the pool is smaller). */
export function buildExam(drugs: Drug[], count: number, rng: Rng): ExamQuestion[] {
  return shuffle(examPool(drugs, rng), rng).slice(0, Math.max(0, count));
}

/* ------------------------------------------------------------------ */
/* Results & weak areas                                                */
/* ------------------------------------------------------------------ */

export interface ExamAnswer {
  category: string;
  correct: boolean;
}

export interface CategoryScore {
  category: string;
  answered: number;
  correct: number;
  percent: number;
}

/** Per-category scores, weakest first (ties: more answered first). */
export function weakAreas(answers: readonly ExamAnswer[]): CategoryScore[] {
  const by = new Map<string, { answered: number; correct: number }>();
  for (const a of answers) {
    const e = by.get(a.category) ?? { answered: 0, correct: 0 };
    e.answered += 1;
    if (a.correct) e.correct += 1;
    by.set(a.category, e);
  }
  return [...by.entries()]
    .map(([category, v]) => ({
      category,
      answered: v.answered,
      correct: v.correct,
      percent: v.answered ? Math.round((v.correct / v.answered) * 100) : 0,
    }))
    .sort((a, b) => a.percent - b.percent || b.answered - a.answered);
}

export interface ExamResult {
  ts: number;
  total: number;
  correct: number;
  /** per-category breakdown of this sitting */
  categories: CategoryScore[];
}
