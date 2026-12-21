/**
 * Quiz Mode — MCQs generated programmatically from the app's OWN
 * formulary data. No AI; runs on the device.
 *
 * Every question asks for the per-kg dose range of one real formulary
 * entry. The correct option is formatted from that exact entry, and the
 * distractors are ranges taken from other real entries (same unit,
 * preferably same route), so every option on screen is a true value
 * from the data — only one of them belongs to the drug asked about.
 * The drug's own reference line is shown after each answer.
 */
import type { DoseRange, Drug } from "../constants/drugs";

export type Rng = () => number;

/** Deterministic RNG for tests; the UI seeds it from the clock. */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const fmtNum = (n: number) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 1000) / 1000));

/**
 * The display text of a dose entry, or null when the entry is not a
 * plain numeric per-kg range (free-text doses are never quizzed).
 */
export function formatDoseRange(d: DoseRange): string | null {
  if (!d.perKg) return null;
  let core: string | null = null;
  if (typeof d.min === "number" && typeof d.max === "number" && d.max > d.min) {
    core = `${fmtNum(d.min)}–${fmtNum(d.max)}`;
  } else if (typeof d.value === "number") {
    core = fmtNum(d.value);
  } else if (typeof d.min === "number" && typeof d.max === "number" && d.min === d.max) {
    core = fmtNum(d.min);
  }
  if (core === null) return null;
  return `${core} ${d.unit} ${d.route}`;
}

export interface QuizSourceEntry {
  drug: Drug;
  dose: DoseRange;
  text: string;
}

/** All quizzable entries in a drug list. */
export function quizPool(drugs: Drug[]): QuizSourceEntry[] {
  const out: QuizSourceEntry[] = [];
  for (const drug of drugs) {
    for (const dose of drug.doses) {
      const text = formatDoseRange(dose);
      if (text) out.push({ drug, dose, text });
    }
  }
  return out;
}

export interface QuizQuestion {
  drugId: string;
  drugName: string;
  doseLabel?: string;
  question: string;
  options: string[];
  correctIndex: number;
  correctText: string;
  /** Why the keyed answer is correct — shown after answering. */
  explanation: string;
  reference: string;
}

function shuffle<T>(arr: T[], rng: Rng): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function generateQuiz(drugs: Drug[], count: number, rng: Rng): QuizQuestion[] {
  const pool = quizPool(drugs);
  if (pool.length < 4) return [];
  const picked = shuffle(pool, rng).slice(0, Math.max(0, Math.min(count, pool.length)));
  const questions: QuizQuestion[] = [];
  for (const src of picked) {
    // Distractors: other real entries, same unit first, then same route.
    const others = pool.filter((e) => e !== src && e.text !== src.text);
    const sameUnit = others.filter((e) => e.dose.unit === src.dose.unit);
    const sameRoute = sameUnit.filter((e) => e.dose.route === src.dose.route);
    const candidates = [...shuffle(sameRoute, rng), ...shuffle(sameUnit, rng), ...shuffle(others, rng)];
    const distractors: string[] = [];
    for (const c of candidates) {
      if (distractors.length >= 3) break;
      if (!distractors.includes(c.text)) distractors.push(c.text);
    }
    if (distractors.length < 3) continue;
    const options = shuffle([src.text, ...distractors], rng);
    const label = src.dose.label?.trim();
    questions.push({
      drugId: src.drug.id,
      drugName: src.drug.name,
      doseLabel: label || undefined,
      question: `What is the correct dose range for ${src.drug.name}${label ? ` (${label})` : ""}?`,
      options,
      correctIndex: options.indexOf(src.text),
      correctText: src.text,
      explanation: `The formulary entry for ${src.drug.name}${label ? ` (${label})` : ""} gives ${src.text}. The other options are real dose ranges taken from other formulary entries — they belong to different drugs.`,
      reference: src.drug.reference || "Formulary entry in this app (no source line recorded)",
    });
  }
  return questions;
}
