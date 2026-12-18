/**
 * Exam Mode — timed MCQ sessions (expansion batch).
 *
 * Choose 10 or 20 questions; 60 seconds per question with a visible
 * countdown; the exam auto-submits when time runs out. Questions come
 * from every in-app source (formulary quiz engine, safety MCQs, topic
 * MCQs, lesion targets, lab ranges) via lib/examMode.ts. Results are
 * saved on-device with a weak-area summary (weakest category first).
 * Fully offline.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";

import { CCard, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { DRUGS } from "@/constants/allDrugs";
import {
  EXAM_SIZES,
  SECONDS_PER_QUESTION,
  buildExam,
  mulberry32,
  weakAreas,
  type ExamAnswer,
  type ExamQuestion,
} from "@/lib/examMode";
import { loadExamHistory, saveExamResult } from "@/lib/studyStore";
import type { ExamResult } from "@/lib/examMode";

const ACCENT = "#D97706";

export function ExamMode({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const [phase, setPhase] = useState<"setup" | "running" | "done">("setup");
  const [size, setSize] = useState<number>(10);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<(number | null)[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [history, setHistory] = useState<ExamResult[]>([]);
  const finishedRef = useRef(false);

  useEffect(() => {
    void loadExamHistory().then(setHistory);
  }, []);

  const answers: ExamAnswer[] = useMemo(
    () =>
      questions.map((q, i) => ({
        category: q.category,
        correct: picked[i] !== null && picked[i] === q.correctIndex,
      })),
    [questions, picked],
  );
  const score = answers.filter((a) => a.correct).length;
  const areas = useMemo(() => weakAreas(answers), [answers]);
  const allTimeAreas = useMemo(() => {
    const flat: ExamAnswer[] = [];
    for (const h of history) {
      for (const c of h.categories) {
        for (let i = 0; i < c.answered; i++) flat.push({ category: c.category, correct: i < c.correct });
      }
    }
    return weakAreas(flat);
  }, [history]);

  const finish = async (qs: ExamQuestion[], pk: (number | null)[]) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const ans: ExamAnswer[] = qs.map((q, i) => ({
      category: q.category,
      correct: pk[i] !== null && pk[i] === q.correctIndex,
    }));
    const result: ExamResult = {
      ts: Date.now(),
      total: qs.length,
      correct: ans.filter((a) => a.correct).length,
      categories: weakAreas(ans),
    };
    const list = await saveExamResult(result);
    setHistory(list);
    setPhase("done");
  };

  const start = () => {
    const qs = buildExam(DRUGS, size, mulberry32(Date.now() % 2147483647));
    finishedRef.current = false;
    setQuestions(qs);
    setPicked(new Array(qs.length).fill(null));
    setIdx(0);
    setSecondsLeft(qs.length * SECONDS_PER_QUESTION);
    setPhase("running");
  };

  useEffect(() => {
    if (phase !== "running") return;
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(t);
          void finish(questions, picked);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, questions, picked]);

  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const q = questions[idx];

  if (phase === "running" && q) {
    return (
      <CCard isDark={isDark}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <Text style={{ flex: 1, minWidth: 0, fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tm }}>
            Exam — Question {idx + 1} / {questions.length} · {q.category}
          </Text>
          <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: secondsLeft <= 60 ? "#DC2626" : ACCENT }}>
            ⏱ {mmss(secondsLeft)}
          </Text>
        </View>
        <Text style={{ fontSize: Math.round(16 * ts), fontWeight: "800", color: p.tp, marginTop: 10, lineHeight: Math.round(23 * ts) }}>
          {q.question}
        </Text>
        <View style={{ gap: 8, marginTop: 12 }}>
          {q.options.map((opt, i) => {
            const sel = picked[idx] === i;
            return (
              <TouchableOpacity
                key={i}
                onPress={() => {
                  const next = [...picked];
                  next[idx] = i;
                  setPicked(next);
                }}
                activeOpacity={0.75}
                style={{
                  borderRadius: 11, borderWidth: 1.5, padding: 12,
                  borderColor: sel ? ACCENT : p.border,
                  backgroundColor: sel ? ACCENT + "18" : p.chipBg,
                }}
              >
                <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: sel ? "800" : "600", color: p.tp }}>{opt}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 12 }}>
          <TouchableOpacity
            onPress={() => setIdx((i) => Math.max(0, i - 1))}
            disabled={idx === 0}
            activeOpacity={0.75}
            style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, backgroundColor: p.chipBg, borderWidth: 1, borderColor: p.border, opacity: idx === 0 ? 0.4 : 1 }}
          >
            <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tm }}>Previous</Text>
          </TouchableOpacity>
          {idx < questions.length - 1 ? (
            <TouchableOpacity
              onPress={() => setIdx((i) => i + 1)}
              activeOpacity={0.75}
              style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, backgroundColor: p.chipBg, borderWidth: 1, borderColor: p.border }}
            >
              <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tm }}>Next</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => void finish(questions, picked)}
              activeOpacity={0.8}
              style={{ paddingHorizontal: 16, paddingVertical: 9, borderRadius: 10, backgroundColor: ACCENT }}
            >
              <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: "#FFF" }}>Submit Exam</Text>
            </TouchableOpacity>
          )}
        </View>
      </CCard>
    );
  }

  if (phase === "done") {
    return (
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Exam Complete</CTitle>
        <Text style={{ fontSize: Math.round(20 * ts), fontWeight: "800", color: p.tp, marginVertical: 6 }}>
          Score: {score} / {questions.length}
        </Text>
        <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: p.tp, marginTop: 6, marginBottom: 6 }}>
          Weak areas first — study these next:
        </Text>
        <View style={{ gap: 5 }}>
          {areas.map((a) => (
            <View key={a.category} style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: Math.round(13 * ts), color: p.tp }}>{a.category}</Text>
              <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: a.percent >= 70 ? "#16A34A" : a.percent >= 40 ? "#D97706" : "#DC2626" }}>
                {a.correct}/{a.answered} — {a.percent}%
              </Text>
            </View>
          ))}
        </View>
        <View style={{ gap: 5, marginTop: 12 }}>
          {questions.map((qq, i) => (
            <Text key={i} style={{ fontSize: Math.round(12 * ts), color: p.tm, lineHeight: Math.round(16 * ts) }}>
              {picked[i] === qq.correctIndex ? "✓" : "✗"} {qq.question} — {qq.options[qq.correctIndex]}. {qq.explanation} ({qq.reference})
            </Text>
          ))}
        </View>
        <TouchableOpacity
          onPress={() => setPhase("setup")}
          activeOpacity={0.8}
          style={{ backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 12, alignItems: "center", marginTop: 14 }}
        >
          <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Back to Exam Setup</Text>
        </TouchableOpacity>
      </CCard>
    );
  }

  return (
    <CCard isDark={isDark}>
      <CTitle isDark={isDark} color={ACCENT}>Exam Mode — Timed</CTitle>
      <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(17 * ts), marginBottom: 10 }}>
        Timed MCQs from all in-app sources — formulary, safety/JCI, topics, lesions and lab ranges.
        60 seconds per question; the exam submits itself when time runs out. Fully offline.
      </Text>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
        {EXAM_SIZES.map((n) => (
          <TouchableOpacity
            key={n}
            onPress={() => setSize(n)}
            activeOpacity={0.75}
            style={{
              flex: 1, borderRadius: 11, borderWidth: 1.5, paddingVertical: 11, alignItems: "center",
              borderColor: size === n ? ACCENT : p.border,
              backgroundColor: size === n ? ACCENT + "18" : p.chipBg,
            }}
          >
            <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: p.tp }}>{n} questions</Text>
            <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm }}>{n} minutes</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity
        onPress={start}
        activeOpacity={0.8}
        style={{ backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 12, alignItems: "center" }}
      >
        <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Start Exam</Text>
      </TouchableOpacity>
      {history.length > 0 ? (
        <View style={{ marginTop: 14 }}>
          <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: p.tp, marginBottom: 6 }}>
            History (on this device)
          </Text>
          <View style={{ gap: 4 }}>
            {history.slice(0, 5).map((h) => (
              <View key={h.ts} style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm }}>
                  {new Date(h.ts).toLocaleDateString()} {new Date(h.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · {h.total} questions
                </Text>
                <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp }}>
                  {h.correct}/{h.total}
                </Text>
              </View>
            ))}
          </View>
          {allTimeAreas.length > 0 ? (
            <View style={{ marginTop: 10 }}>
              <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: p.tp, marginBottom: 5 }}>
                All-time weak areas
              </Text>
              {allTimeAreas.slice(0, 4).map((a) => (
                <View key={a.category} style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm }}>{a.category}</Text>
                  <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp }}>{a.percent}%</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
      <View style={{ marginTop: 10 }}>
        <CRef isDark={isDark}>Every correct answer is an exact value from the app&apos;s own data. History never leaves this device.</CRef>
      </View>
    </CCard>
  );
}
