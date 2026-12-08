/**
 * PeadsCal Assistant — grounded AI chat.
 *
 * Safety design (the whole point of this screen):
 *  - Every question is matched against the app's OWN formulary first
 *    (lib/aiGrounding.ts) and the matched entries travel with it. The
 *    server prompt allows answers ONLY from that data and requires a
 *    fixed refusal sentence otherwise.
 *  - Every AI reply passes the numeric guard (lib/aiClient.ts): if it
 *    contains any number that was not in the data sent, the reply is
 *    discarded and a locally-built summary of the same entries is shown
 *    instead. No dosing number can originate from the AI.
 *  - Dose-verify is computed LOCALLY (formulary range × weight); the AI
 *    may only re-phrase the local verdict, and any failure shows the
 *    local verdict word-for-word.
 *  - Every AI message carries a Report button (Play policy), the header
 *    carries the fixed disclaimer, and history stays on this device.
 *  - Offline: the input is disabled with a plain note — never an error.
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
  drugToEntry, localEntrySummary, matchDrugsForQuestion, verifyDoseLocal,
} from "@/lib/aiGrounding";
import { DRUGS, Drug } from "@/constants/allDrugs";
import { matchesDrugQuery } from "@/lib/search";
import { useWeight } from "@/context/WeightContext";

const ACCENT = "#7C3AED";
const REFUSAL = "Ye maloomat app ke data me mojood nahi — formulary me check karein.";
const QUICK_CHIPS = [
  "Paracetamol ki dose kya he?",
  "Adrenaline cardiac arrest me kitni dose?",
  "Amiodarone ki warnings kya hein?",
  "Furosemide ki dose aur tayyari?",
];
const DOSE_UNITS = ["mg", "mcg", "g", "units", "mmol", "mEq", "mL"];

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
  }, []);
  useEffect(() => {
    if (weight > 0) setVWeight(String(weight));
  }, [weight]);

  const push = (msgs: ChatMessage[]) => {
    setMessages(msgs);
    saveChatHistory(msgs).catch(() => {});
  };

  const addExchange = (userText: string, reply: string, reference?: string) => {
    push([
      ...messages,
      { id: nextId(), role: "user", text: userText, ts: Date.now() },
      { id: nextId(), role: "assistant", text: reply, ts: Date.now(), reference },
    ]);
  };

  const sendQuestion = async (raw: string) => {
    const question = raw.trim();
    if (!question || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setInput("");
    const drugs = matchDrugsForQuestion(question);
    const entries = drugs.map(drugToEntry);
    const reference = entries[0]?.reference;
    const fallback = entries.length
      ? localEntrySummary(entries)
      : `${REFUSAL}\n\nFormulary tab me drug ka naam likh kar search karein — wahan mukammal entry milegi.`;
    try {
      const r = await callAi("chat", { question, entries });
      if (r.status === "ok" && r.text) {
        if (r.text.trim() === REFUSAL) {
          addExchange(question, REFUSAL);
        } else if (numbersAreGrounded(r.text, [question, JSON.stringify(entries)])) {
          addExchange(question, r.text, reference);
        } else {
          // the reply invented a number — discard it, show local data
          addExchange(question, fallback, reference);
        }
      } else if (r.status === "quota") {
        addExchange(
          question,
          "Aaj ke muft AI jawab khatam ho gaye hein. Apni Gemini key lagayein (neeche AI key settings) to aap ki apni limit chalegi.\n\n" +
            (entries.length ? `Tab tak — app ke apne data se:\n\n${fallback}` : "Tab tak formulary search use karein."),
          reference,
        );
      } else if (r.status === "bad-key") {
        addExchange(
          question,
          "Aap ki lagayi hui Gemini key kaam nahi kar rahi — AI key settings me check karke dobara lagayein, ya key hata dein to default tareeqa chalega.\n\n" +
            (entries.length ? `App ke apne data se:\n\n${fallback}` : ""),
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
    const userText = `Dose verify: ${vDrug.name} ${vDose} ${vUnit} — ${vWeight} kg ke liye`;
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
        numbersAreGrounded(r.text, [verdict.text, userText, JSON.stringify(entries)])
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
          Assistant ke jawab sirf app ke apne verified data (Harriet Lane 24e) se bante hein — dene se pehle hamesha
          drug page par confirm karein. <Text style={{ fontWeight: "800" }}>Patient ka naam ya MR number kabhi na likhein.</Text>
        </Text>
      </View>

      <TouchableOpacity
        onPress={() => setShowKey((s) => !s)}
        activeOpacity={0.8}
        style={{ flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 2 }}
      >
        <Feather name="key" size={14} color={ACCENT} />
        <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: ACCENT }}>
          AI key settings {showKey ? "band karein" : "kholein"} — apni key ho to aap ki apni limit chalti he
        </Text>
        <Feather name={showKey ? "chevron-up" : "chevron-down"} size={14} color={ACCENT} />
      </TouchableOpacity>
      {showKey ? <ByokSettings isDark={isDark} /> : null}

      {/* Quick questions */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {QUICK_CHIPS.map((c) => (
          <CChip key={c} isDark={isDark} label={c} color={ACCENT} selected={false} onPress={() => online && sendQuestion(c)} />
        ))}
        <CChip isDark={isDark} label="✔ Dose verify karein" color="#059669" selected={verifyOpen} onPress={() => setVerifyOpen((o) => !o)} />
      </View>

      {/* Dose verify panel */}
      {verifyOpen ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color="#059669">Dose Verify — local hisaab, AI sirf alfaaz</CTitle>
          <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, lineHeight: Math.round(17 * ts), marginBottom: 10 }}>
            Range app ke apne formulary se weight ke hisaab se banti he. AI is faisle ko badal nahi sakta.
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
                placeholder="Drug ka naam likhein (masalan Paracetamol)"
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
              {busy ? "Check ho raha he…" : "Verify karein"}
            </Text>
          </TouchableOpacity>
          {!online ? (
            <Text style={{ fontSize: Math.round(11.5 * ts), color: "#D97706", marginTop: 8 }}>
              Internet nahi — verify ka local faisla chat me wese hi ajayega (AI ke alfaaz ke baghair).
            </Text>
          ) : null}
        </CCard>
      ) : null}

      {/* Messages */}
      {messages.length === 0 ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color={ACCENT}>PeadsCal Assistant</CTitle>
          <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts) }}>
            Kisi drug ki dose, tayyari ya warning poochein — jawab app ke apne formulary data se ayega. Upar ke
            sawalon me se koi dabayein, ya neeche apna sawal likhein.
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
                      {m.reported ? "Report ho gayi — shukriya" : "Report"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ),
          )}
          {messages.length > 0 ? (
            <TouchableOpacity onPress={clearAll} style={{ alignSelf: "center", padding: 6 }}>
              <Text style={{ fontSize: Math.round(11.5 * ts), fontWeight: "700", color: p.tm }}>Chat history saaf karein</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}

      {/* Input */}
      {!online ? (
        <View style={{ backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 13 }}>
          <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts) }}>
            Internet chahiye — Assistant ke liye net lazmi he. Baqi app (doses, formulary, calculators) offline
            bilkul chalti he; purani chat upar mehfooz he.
          </Text>
        </View>
      ) : (
        <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-end" }}>
          <TextInput
            style={{ ...inputStyle, maxHeight: 110 }}
            value={input}
            onChangeText={setInput}
            placeholder="Sawal likhein — masalan: Vancomycin ki dose?"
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
        Jawab app ke verified formulary data se bante hein — AI apni taraf se koi dose ya number nahi bana sakta.
        Reference: Harriet Lane 24e.
      </CRef>
    </View>
  );
}
