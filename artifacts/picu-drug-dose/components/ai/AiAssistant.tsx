/**
 * PeadsCal Assistant — grounded AI chat (v14).
 *
 * Safety design (the whole point of this screen):
 *  - Every question is matched against ALL of the app's own verified
 *    data first (lib/aiGrounding.ts `gatherGrounding`: formulary +
 *    infusions + lesion pathways + lab ranges + pearls) and the
 *    matched entries travel with it. The server prompt allows answers
 *    ONLY from that data and requires a fixed refusal sentence
 *    otherwise.
 *  - Every grounded AI reply passes the numeric guard
 *    (lib/aiClient.ts): if it contains any number that was not in the
 *    data sent, the reply is discarded and a locally-built summary of
 *    the same entries is shown instead. No dosing number can
 *    originate from the AI.
 *  - v14: when NO app data covers a question, a general-knowledge
 *    answer may be given (server task "general") — clearly LABELLED
 *    in the UI as general knowledge, not app-verified, and screened
 *    locally for dose patterns (a reply containing a per-kg dose is
 *    discarded). Dose questions with no local data keep the refusal
 *    behaviour — doses NEVER come from the AI.
 *  - Every unanswered-by-app-data question is recorded in the
 *    on-device gap list (lib/gapList.ts) — the work queue for the
 *    verify-and-add pipeline.
 *  - Dose-verify is computed LOCALLY (formulary range × weight); the
 *    AI may only re-phrase the local verdict, and any failure shows
 *    the local verdict word-for-word.
 *  - Every AI message carries a Report button (Play policy), the
 *    header carries the fixed disclaimer, and history stays on this
 *    device. Offline: the input is disabled with a plain note.
 */
import React, { useEffect, useRef, useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { CCard, CChip, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { useOnlineStatus } from "@/components/OfflineBanner";
import { ByokSettings } from "@/components/ai/ByokSettings";
import {
  ChatMessage, callAi, clearChatHistory, loadChatHistory, numbersAreGrounded, saveChatHistory,
} from "@/lib/aiClient";
import {
  drugToEntry, gatherGrounding, localEntrySummary, verifyDoseLocal,
} from "@/lib/aiGrounding";
import { addGapQuestion, clearGapList, loadGapList, type GapQuestion } from "@/lib/gapList";
import { shareText } from "@/lib/shareText";
import { DRUGS, Drug } from "@/constants/allDrugs";
import { matchesDrugQuery } from "@/lib/search";
import { useWeight } from "@/context/WeightContext";

const ACCENT = "#7C3AED";
const REFUSAL = "This information is not in the app's data — please check the formulary.";
const GENERAL_LABEL = "General knowledge — not app-verified";
const QUICK_CHIPS = [
  "What is the dose of paracetamol?",
  "Adrenaline dose in cardiac arrest?",
  "What is an ASD?",
  "Furosemide — dose and preparation?",
];
const DOSE_UNITS = ["mg", "mcg", "g", "units", "mmol", "mEq", "mL"];

/** Questions that ask for a dose/quantity — these never get a general answer. */
const DOSE_QUESTION_RE = /\b(dose|dosage|kitni|kitna|dose kitni|mg|mcg|per\s*kg|\/kg|infusion rate)\b/i;
/** Backstop screen for general replies: any per-kg / per-time dose pattern. */
const DOSE_REPLY_RE = /\d+(?:\.\d+)?\s*(?:mg|mcg|µg|g|units?|iu|mmol|meq)\s*\/\s*(?:kg|hr|hour|min|day)\b/i;

/**
 * Truncation guard: a reply that stops mid-thought must never be
 * shown — the complete locally-grounded text replaces it. A reply
 * counts as truncated when it leaves a parenthesis unclosed, or ends
 * (without sentence-ending punctuation) on a dangling connector word
 * (the observed failure: "…aur primum ASD (jo ne"). The server also
 * raises its token budget and cuts token-capped replies back to the
 * last complete sentence; this is the client-side net behind it.
 */
const DANGLING_END_RE = /\b(aur|ka|ki|ke|ne|mein|par|se|ko|jo|the|a|an|and|or|of|to|in|on|is|with)\s*$/i;
export function looksTruncated(text: string): boolean {
  const t = text.trim();
  if (!t) return true;
  const opens = (t.match(/\(/g) || []).length;
  const closes = (t.match(/\)/g) || []).length;
  if (opens > closes) return true;
  if (/[.!?…]["'”']?$/.test(t)) return false;
  return DANGLING_END_RE.test(t);
}

let idCounter = 0;
const nextId = () => `${Date.now()}-${++idCounter}`;

export function AiAssistant({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const online = useOnlineStatus();
  const { weight } = useWeight();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [gaps, setGaps] = useState<GapQuestion[]>([]);
  const [showGaps, setShowGaps] = useState(false);
  // dose-verify state
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [vDrugQuery, setVDrugQuery] = useState("");
  const [vDrug, setVDrug] = useState<Drug | null>(null);
  const [vWeight, setVWeight] = useState("");
  const [vDose, setVDose] = useState("");
  const [vUnit, setVUnit] = useState("mg");
  const busyRef = useRef(false);

  useEffect(() => {
    loadChatHistory().then(setMessages).catch(() => {});
    loadGapList().then(setGaps).catch(() => {});
  }, []);
  useEffect(() => {
    if (weight > 0) setVWeight(String(weight));
  }, [weight]);

  const push = (msgs: ChatMessage[]) => {
    setMessages(msgs);
    saveChatHistory(msgs).catch(() => {});
  };

  const addExchange = (userText: string, reply: string, reference?: string, general?: boolean) => {
    push([
      ...messages,
      { id: nextId(), role: "user", text: userText, ts: Date.now() },
      { id: nextId(), role: "assistant", text: reply, ts: Date.now(), reference, general },
    ]);
  };

  const recordGap = (question: string, answeredGenerally: boolean) => {
    addGapQuestion(question, answeredGenerally)
      .then(() => loadGapList())
      .then(setGaps)
      .catch(() => {});
  };

  const sendQuestion = async (raw: string) => {
    const question = raw.trim();
    if (!question || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setInput("");
    const { entries } = gatherGrounding(question);
    const reference = entries[0]?.reference;
    try {
      if (entries.length === 0) {
        // Nothing in the app's data covers this question.
        if (DOSE_QUESTION_RE.test(question)) {
          // A dose/quantity question: NEVER answered from AI memory.
          recordGap(question, false);
          addExchange(question, `${REFUSAL}\n\nSearch the drug by name in the Formulary tab — the full verified entry is there.`);
          return;
        }
        // General question: a labelled general-knowledge answer is allowed.
        const r = await callAi("general", { question });
        if (r.status === "ok" && r.text && !DOSE_REPLY_RE.test(r.text)) {
          recordGap(question, true);
          addExchange(question, r.text, undefined, true);
        } else if (r.status === "ok" && r.text) {
          // The general reply contained a dose pattern — discard it.
          recordGap(question, false);
          addExchange(question, "That needs the app's verified data, which does not cover it yet — it has been noted for review. For doses, always use the drug pages.");
        } else if (r.status === "quota") {
          recordGap(question, false);
          addExchange(question, "Today's free AI answers are finished, and the app's own data does not cover this question yet — it has been noted for review. Add your own Gemini key below to use your own limit.");
        } else if (r.status === "bad-key") {
          recordGap(question, false);
          addExchange(question, "Your Gemini key does not seem to work — check it in the AI key settings below, or remove it to use the default route.");
        } else {
          recordGap(question, false);
          addExchange(question, `${REFUSAL}\n\nThe question has been noted for review.`);
        }
        return;
      }
      // Grounded path — answer only from the app's data.
      const fallback = localEntrySummary(entries);
      const r = await callAi("chat", { question, entries });
      if (r.status === "ok" && r.text) {
        if (r.text.trim() === REFUSAL) {
          recordGap(question, false);
          addExchange(question, REFUSAL);
        } else if (numbersAreGrounded(r.text, [question, JSON.stringify(entries)]) && !looksTruncated(r.text)) {
          addExchange(question, r.text, reference);
        } else {
          // the reply invented a number, or arrived cut off mid-sentence
          // — discard it and show the complete local data instead
          addExchange(question, fallback, reference);
        }
      } else if (r.status === "quota") {
        addExchange(
          question,
          "Today's free AI answers are finished. Add your own Gemini key (AI key settings below) to use your own limit.\n\n" +
            `Meanwhile — from the app's own data:\n\n${fallback}`,
          reference,
        );
      } else if (r.status === "bad-key") {
        addExchange(
          question,
          "Your Gemini key does not seem to work — check it in the AI key settings, or remove it to use the default route.\n\n" +
            `From the app's own data:\n\n${fallback}`,
          reference,
        );
      } else {
        addExchange(question, fallback, reference);
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const runVerify = async () => {
    if (!vDrug || busyRef.current) return;
    const wt = parseFloat(vWeight);
    const dose = parseFloat(vDose);
    const verdict = verifyDoseLocal(vDrug, wt, dose, vUnit);
    const userText = `Dose verify: ${vDrug.name} ${vDose} ${vUnit} — for ${vWeight} kg`;
    if (verdict.inRange === null) {
      // nothing numeric to phrase — the local verdict IS the answer
      addExchange(userText, verdict.text, vDrug.reference ?? "Harriet Lane 24e");
      return;
    }
    busyRef.current = true;
    setBusy(true);
    try {
      const entries = [drugToEntry(vDrug)];
      const r = await callAi("chat", {
        question: userText,
        entries,
        localVerdict: verdict.text,
      });
      if (
        r.status === "ok" && r.text &&
        numbersAreGrounded(r.text, [verdict.text, userText, JSON.stringify(entries)]) &&
        !looksTruncated(r.text)
      ) {
        addExchange(userText, r.text, vDrug.reference ?? "Harriet Lane 24e");
      } else {
        // quota / bad key / network / guard — the local verdict stands
        addExchange(userText, verdict.text, vDrug.reference ?? "Harriet Lane 24e");
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const report = (id: string) => {
    push(messages.map((m) => (m.id === id ? { ...m, reported: true } : m)));
  };

  const clearAll = async () => {
    setMessages([]);
    await clearChatHistory();
  };

  const clearGaps = async () => {
    await clearGapList();
    setGaps([]);
  };

  const [gapExportNote, setGapExportNote] = useState<string | null>(null);
  const exportGaps = async () => {
    const lines = [
      "PeadsCal — Assistant gap list (verify & add worklist)",
      "Questions the app data could not answer. Verify each against Harriet Lane 24e / Nelson, then add to the app.",
      "",
      ...gaps.map(
        (g, i) =>
          `${i + 1}. ${g.question} (${new Date(g.ts).toLocaleDateString()}${g.answeredGenerally ? " — general answer was given" : ""})`,
      ),
    ];
    const outcome = await shareText(lines.join("\n"));
    setGapExportNote(
      outcome === "shared"
        ? "Gap list shared."
        : outcome === "copied"
          ? "Gap list copied to the clipboard."
          : "Export failed — please try again.",
    );
  };

  const vMatches = vDrugQuery.trim().length >= 3 && !vDrug
    ? DRUGS.filter((d) => matchesDrugQuery([d.name, d.genericName ?? "", ...d.indications], vDrugQuery)).slice(0, 6)
    : [];

  const inputStyle = {
    flex: 1, color: p.tp, backgroundColor: p.inputBg, borderColor: p.border, borderWidth: 1, borderRadius: 12,
    paddingHorizontal: 12, paddingVertical: 11, fontSize: Math.round(14 * ts), fontWeight: "600" as const,
  };

  return (
    <View style={{ gap: 12 }}>
      {/* Fixed disclaimer header */}
      <View style={{ backgroundColor: "#D9770614", borderColor: "#D97706", borderWidth: 1.5, borderRadius: 12, padding: 12, gap: 4 }}>
        <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: "#D97706" }}>
          ⚠ Verify before administration
        </Text>
        <Text style={{ fontSize: Math.round(12 * ts), color: p.tp, lineHeight: Math.round(17 * ts) }}>
          Answers come from the app's own verified data (Harriet Lane 24e) wherever the app covers the question —
          always confirm on the drug page before giving anything. Answers labelled "{GENERAL_LABEL}" are the AI's
          general knowledge, not verified app data. <Text style={{ fontWeight: "800" }}>Never type a patient's name or MR number.</Text>
        </Text>
      </View>

      <TouchableOpacity
        onPress={() => setShowKey((s) => !s)}
        activeOpacity={0.8}
        style={{ flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 2 }}
      >
        <Feather name="key" size={14} color={ACCENT} />
        <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: ACCENT }}>
          AI key settings {showKey ? "(close)" : "(open)"} — with your own key, your own limit applies
        </Text>
        <Feather name={showKey ? "chevron-up" : "chevron-down"} size={14} color={ACCENT} />
      </TouchableOpacity>
      {showKey ? <ByokSettings isDark={isDark} /> : null}

      {/* Quick questions */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {QUICK_CHIPS.map((c) => (
          <CChip key={c} isDark={isDark} label={c} color={ACCENT} selected={false} onPress={() => online && sendQuestion(c)} />
        ))}
        <CChip isDark={isDark} label="✔ Verify a dose" color="#059669" selected={verifyOpen} onPress={() => setVerifyOpen((o) => !o)} />
      </View>

      {/* Dose verify panel */}
      {verifyOpen ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color="#059669">Dose Verify — local calculation, AI only phrases it</CTitle>
          <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, lineHeight: Math.round(17 * ts), marginBottom: 10 }}>
            The range is worked out from the app's own formulary at the patient's weight. The AI cannot change this verdict.
          </Text>
          {vDrug ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <View style={{ flex: 1, backgroundColor: "#05966914", borderColor: "#05966955", borderWidth: 1, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 8 }}>
                <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: p.tp }}>{vDrug.name}</Text>
              </View>
              <TouchableOpacity onPress={() => { setVDrug(null); setVDrugQuery(""); }} style={{ padding: 8 }}>
                <Feather name="x" size={17} color="#DC2626" />
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <TextInput
                style={inputStyle}
                value={vDrugQuery}
                onChangeText={setVDrugQuery}
                placeholder="Type the drug name (e.g. Paracetamol)"
                placeholderTextColor={p.tm}
                autoCapitalize="none"
              />
              {vMatches.length > 0 ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                  {vMatches.map((d) => (
                    <CChip key={d.id} isDark={isDark} label={d.name} color="#059669" selected={false} onPress={() => setVDrug(d)} />
                  ))}
                </View>
              ) : null}
            </>
          )}
          <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
            <TextInput
              style={inputStyle}
              value={vWeight}
              onChangeText={setVWeight}
              placeholder="Weight (kg)"
              placeholderTextColor={p.tm}
              keyboardType="decimal-pad"
            />
            <TextInput
              style={inputStyle}
              value={vDose}
              onChangeText={setVDose}
              placeholder="Dose (total)"
              placeholderTextColor={p.tm}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
            {DOSE_UNITS.map((u) => (
              <CChip key={u} isDark={isDark} label={u} color="#059669" selected={vUnit === u} onPress={() => setVUnit(u)} />
            ))}
          </View>
          <TouchableOpacity
            onPress={runVerify}
            disabled={!vDrug || busy}
            activeOpacity={0.8}
            style={{ backgroundColor: "#059669", borderRadius: 12, padding: 13, alignItems: "center", marginTop: 12, opacity: !vDrug || busy ? 0.55 : 1 }}
          >
            <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: "#FFF" }}>
              {busy ? "Checking…" : "Verify"}
            </Text>
          </TouchableOpacity>
          {!online ? (
            <Text style={{ fontSize: Math.round(11.5 * ts), color: "#D97706", marginTop: 8 }}>
              No internet — the local verdict will still appear in the chat (without AI phrasing).
            </Text>
          ) : null}
        </CCard>
      ) : null}

      {/* Messages */}
      {messages.length === 0 ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color={ACCENT}>PeadsCal Assistant</CTitle>
          <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts) }}>
            Ask about a drug's dose or preparation, a cardiac lesion, an infusion, or a lab range — the answer
            comes from the app's own verified data. Tap a question above, or type your own below.
          </Text>
        </CCard>
      ) : (
        <View style={{ gap: 8 }}>
          {messages.map((m) =>
            m.role === "user" ? (
              <View key={m.id} style={{ alignSelf: "flex-end", maxWidth: "88%", backgroundColor: ACCENT, borderRadius: 14, borderBottomRightRadius: 4, padding: 11 }}>
                <Text style={{ fontSize: Math.round(13.5 * ts), color: "#FFF", lineHeight: Math.round(19 * ts) }}>{m.text}</Text>
              </View>
            ) : (
              <View key={m.id} style={{ alignSelf: "flex-start", maxWidth: "92%", backgroundColor: p.card, borderColor: p.border, borderWidth: 1, borderRadius: 14, borderBottomLeftRadius: 4, padding: 11 }}>
                {m.general ? (
                  <View style={{ alignSelf: "flex-start", backgroundColor: "#D9770618", borderColor: "#D97706", borderWidth: 1, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, marginBottom: 7 }}>
                    <Text style={{ fontSize: Math.round(10.5 * ts), fontWeight: "800", color: "#D97706" }}>⚠ {GENERAL_LABEL}</Text>
                  </View>
                ) : null}
                <Text style={{ fontSize: Math.round(13.5 * ts), color: p.tp, lineHeight: Math.round(19 * ts) }}>{m.text}</Text>
                {m.reference ? (
                  <Text style={{ fontSize: Math.round(11 * ts), color: p.tm, marginTop: 6 }}>Reference: {m.reference}</Text>
                ) : null}
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 }}>
                  <TouchableOpacity
                    onPress={() => report(m.id)}
                    disabled={m.reported}
                    activeOpacity={0.8}
                    style={{
                      flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5,
                      backgroundColor: m.reported ? "#05966914" : p.chipBg, borderColor: m.reported ? "#059669" : p.border, borderWidth: 1,
                    }}
                  >
                    <Feather name="flag" size={12} color={m.reported ? "#059669" : p.tm} />
                    <Text style={{ fontSize: Math.round(11 * ts), fontWeight: "700", color: m.reported ? "#059669" : p.tm }}>
                      {m.reported ? "Reported — thank you" : "Report"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ),
          )}
          {messages.length > 0 ? (
            <TouchableOpacity onPress={clearAll} style={{ alignSelf: "center", padding: 6 }}>
              <Text style={{ fontSize: Math.round(11.5 * ts), fontWeight: "700", color: p.tm }}>Clear chat history</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}

      {/* Gap list — questions the app data could not answer */}
      {gaps.length > 0 ? (
        <CCard isDark={isDark}>
          <TouchableOpacity onPress={() => setShowGaps((s) => !s)} activeOpacity={0.8} style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
            <Feather name="list" size={14} color={ACCENT} />
            <Text style={{ flex: 1, fontSize: Math.round(12.5 * ts), fontWeight: "700", color: ACCENT }}>
              Not yet in the app ({gaps.length}) — saved for verify &amp; add
            </Text>
            <Feather name={showGaps ? "chevron-up" : "chevron-down"} size={14} color={ACCENT} />
          </TouchableOpacity>
          {showGaps ? (
            <View style={{ marginTop: 10, gap: 6 }}>
              <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, lineHeight: Math.round(16 * ts) }}>
                These questions found no verified data in the app. They stay on this device and are the list used
                to verify topics against Harriet Lane 24e / Nelson and add them to the app.
              </Text>
              {gaps.slice().reverse().map((g) => (
                <View key={`${g.ts}-${g.question}`} style={{ flexDirection: "row", gap: 8, alignItems: "flex-start" }}>
                  <Text style={{ color: p.tm, fontSize: Math.round(12 * ts) }}>•</Text>
                  <Text style={{ flex: 1, fontSize: Math.round(12.5 * ts), color: p.tp, lineHeight: Math.round(17 * ts) }}>
                    {g.question}
                    {g.answeredGenerally ? (
                      <Text style={{ color: "#D97706", fontWeight: "700" }}>  (general answer given)</Text>
                    ) : null}
                  </Text>
                </View>
              ))}
              <View style={{ flexDirection: "row", gap: 16, alignItems: "center" }}>
                <TouchableOpacity onPress={() => void exportGaps()} style={{ paddingVertical: 6 }}>
                  <Text style={{ fontSize: Math.round(11.5 * ts), fontWeight: "700", color: ACCENT }}>Export list</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={clearGaps} style={{ paddingVertical: 6 }}>
                  <Text style={{ fontSize: Math.round(11.5 * ts), fontWeight: "700", color: "#DC2626" }}>Clear this list</Text>
                </TouchableOpacity>
              </View>
              {gapExportNote ? (
                <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm }}>{gapExportNote}</Text>
              ) : null}
            </View>
          ) : null}
        </CCard>
      ) : null}

      {/* Input */}
      {!online ? (
        <View style={{ backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 13 }}>
          <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts) }}>
            The Assistant needs the internet. The rest of the app (doses, formulary, calculators) works fully
            offline, and your earlier chat above is saved.
          </Text>
        </View>
      ) : (
        <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-end" }}>
          <TextInput
            style={{ ...inputStyle, maxHeight: 110 }}
            value={input}
            onChangeText={setInput}
            placeholder="Type a question — e.g. Vancomycin dose?"
            placeholderTextColor={p.tm}
            multiline
          />
          <TouchableOpacity
            onPress={() => sendQuestion(input)}
            disabled={busy || !input.trim()}
            activeOpacity={0.8}
            style={{
              backgroundColor: ACCENT, borderRadius: 12, width: 48, height: 48,
              alignItems: "center", justifyContent: "center", opacity: busy || !input.trim() ? 0.55 : 1,
            }}
          >
            <Feather name={busy ? "loader" : "send"} size={19} color="#FFF" />
          </TouchableOpacity>
        </View>
      )}

      <CRef isDark={isDark}>
        Grounded answers are built from the app's verified data — the AI cannot invent a dose or a number.
        Reference: Harriet Lane 24e.
      </CRef>
    </View>
  );
}
