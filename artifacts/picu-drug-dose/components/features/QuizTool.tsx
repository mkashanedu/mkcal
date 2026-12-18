/**
 * Quiz Mode — MCQ practice generated from the app's own formulary
 * (lib/quiz.ts). Fully offline, no AI: the correct option is always
 * the exact data value, and the drug's reference shows after answering.
 */
import React, { useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { CCard, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { DRUGS } from "@/constants/allDrugs";
import { generateQuiz, mulberry32, type QuizQuestion } from "@/lib/quiz";

const ACCENT = "#7C3AED";
const QUESTIONS_PER_ROUND = 10;

export function QuizTool({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const [seed, setSeed] = useState(() => Date.now());
  const questions: QuizQuestion[] = useMemo(
    () => generateQuiz(DRUGS, QUESTIONS_PER_ROUND, mulberry32(seed)),
    [seed],
  );
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  const q = questions[idx];
  const finished = !q;

  const restart = () => {
    setSeed(Date.now());
    setIdx(0);
    setPicked(null);
    setScore(0);
  };

  const pick = (i: number) => {
    if (picked !== null || !q) return;
    setPicked(i);
    if (i === q.correctIndex) setScore((s) => s + 1);
  };

  const next = () => {
    setPicked(null);
    setIdx((i) => i + 1);
  };

  if (finished) {
    return (
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Round complete</CTitle>
        <Text style={{ fontSize: Math.round(20 * ts), fontWeight: "800", color: p.tp, marginVertical: 6 }}>
          Score: {score} / {questions.length}
        </Text>
        <Text style={{ fontSize: Math.round(13 * ts), color: p.tm, marginBottom: 12 }}>
          These questions were built from the app's own formulary data — every correct answer was an exact data value.
        </Text>
        <TouchableOpacity
          onPress={restart}
          activeOpacity={0.8}
          style={{ backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 12, alignItems: "center" }}
        >
          <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Naya Round</Text>
        </TouchableOpacity>
      </CCard>
    );
  }

  return (
    <View style={{ gap: 12 }}>
      <CCard isDark={isDark}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tm }}>
            Sawal {idx + 1} / {questions.length}
          </Text>
          <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: ACCENT }}>Score: {score}</Text>
        </View>
        <Text style={{ fontSize: Math.round(16 * ts), fontWeight: "800", color: p.tp, marginTop: 10, lineHeight: Math.round(23 * ts) }}>
          {q.question}
        </Text>
        <View style={{ gap: 8, marginTop: 12 }}>
          {q.options.map((opt, i) => {
            const isCorrect = i === q.correctIndex;
            const isPicked = i === picked;
            const revealed = picked !== null;
            const bg = revealed && isCorrect ? "#16A34A" : revealed && isPicked ? "#DC2626" : p.chipBg;
            const fg = revealed && (isCorrect || isPicked) ? "#FFF" : p.tp;
            return (
              <TouchableOpacity
                key={i}
                onPress={() => pick(i)}
                activeOpacity={0.75}
                style={{
                  borderRadius: 12, borderWidth: 1.5, paddingVertical: 12, paddingHorizontal: 14,
                  backgroundColor: bg,
                  borderColor: revealed && isCorrect ? "#16A34A" : revealed && isPicked ? "#DC2626" : p.border,
                  flexDirection: "row", alignItems: "center", justifyContent: "space-between",
                }}
              >
                <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "700", color: fg }}>{opt}</Text>
                {revealed && isCorrect ? <Feather name="check-circle" size={17} color="#FFF" /> : null}
                {revealed && isPicked && !isCorrect ? <Feather name="x-circle" size={17} color="#FFF" /> : null}
              </TouchableOpacity>
            );
          })}
        </View>
        {picked !== null && (
          <View style={{ marginTop: 12 }}>
            <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: picked === q.correctIndex ? "#16A34A" : "#DC2626" }}>
              {picked === q.correctIndex ? "Correct ✓" : `Wrong — correct answer: ${q.correctText}`}
            </Text>
            <CRef isDark={isDark}>{`Reference: ${q.reference}`}</CRef>
            <TouchableOpacity
              onPress={next}
              activeOpacity={0.8}
              style={{ backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 12, alignItems: "center", marginTop: 10 }}
            >
              <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>
                {idx + 1 >= questions.length ? "See result" : "Next question"}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </CCard>
      <CRef isDark={isDark}>Questions are generated from the app's formulary data — no AI, no internet needed.</CRef>
    </View>
  );
}
