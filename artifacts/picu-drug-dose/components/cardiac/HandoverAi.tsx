/**
 * STICH Handover — AI tartib (arrangement) card.
 *
 * The nurse pastes or dictates rough notes; the AI function re-arranges
 * them into the STICH form fields below (the same fields listed in the
 * Handover form card of the protocol screen). The AI copies from the
 * notes only — the server prompt forbids inventing anything, and empty
 * fields stay empty. The nurse reviews and edits every field before
 * using it; nothing is saved or shared by this card.
 *
 * On ANY failure (offline, quota, bad key, network) the raw notes stay
 * exactly as typed and a plain note says so — the nurse arranges them
 * by hand, as before. There is no error state.
 */
import React, { useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { CCard, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { callAi } from "@/lib/aiClient";
import { useOnlineStatus } from "@/components/OfflineBanner";

const ACCENT = "#0D9488";

/** STICH form fields — keys must match netlify/functions/ai.js STICH_KEYS. */
export const STICH_AI_FIELDS: { key: string; label: string }[] = [
  { key: "patient", label: "Patient — age / weight / diagnosis" },
  { key: "surgery", label: "Surgery / procedure" },
  { key: "anaesthesia", label: "Anaesthesia & analgesia" },
  { key: "lines", label: "Monitoring lines & access" },
  { key: "ventilation", label: "Ventilation / oxygen" },
  { key: "infusions", label: "Infusions & drugs running" },
  { key: "drains", label: "Chest drains" },
  { key: "pacing", label: "Pacing · chest open/closed · other" },
  { key: "problems", label: "Anticipated problems" },
  { key: "plan", label: "Care plan / targets / pending jobs" },
];

export function HandoverAi({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const online = useOnlineStatus();
  const [raw, setRaw] = useState("");
  const [fields, setFields] = useState<Record<string, string> | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const arrange = async () => {
    const notes = raw.trim();
    if (!notes || busy) return;
    setBusy(true);
    setNote(null);
    const r = await callAi("handover", { notes });
    setBusy(false);
    if (r.status === "ok" && r.fields) {
      setFields(r.fields);
      setNote("The arrangement is ready — check and correct every field, then use it in the handover.");
    } else if (r.status === "quota") {
      setNote("Today's free AI answers are used up — your notes are safe exactly as they are; arrange them yourself. If you have added your own Gemini key (Lab settings), your own limit applies.");
    } else if (r.status === "bad-key") {
      setNote("Your Gemini key is not working — your notes are safe. Check the key in Lab settings.");
    } else {
      setNote("The AI arrangement could not be done right now — your notes are safe exactly as they are; arrange them yourself.");
    }
  };

  const fieldStyle = {
    color: p.tp, backgroundColor: p.inputBg, borderColor: p.border, borderWidth: 1, borderRadius: 10,
    paddingHorizontal: 11, paddingVertical: 9, fontSize: Math.round(13.5 * ts), fontWeight: "600" as const,
    minHeight: 44, textAlignVertical: "top" as const,
  };

  return (
    <CCard isDark={isDark}>
      <CTitle isDark={isDark} color={ACCENT}>📝 Notes se Handover — AI tartib</CTitle>
      <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts) }}>
        Write or dictate your rough notes — the AI arranges them into the STICH fields. The AI cannot add anything
        beyond your notes; anything not in the notes leaves that field empty.{" "}
        <Text style={{ fontWeight: "800", color: p.tp }}>Do not write the patient's name / MR number — the bed number is enough.</Text>
      </Text>
      <TextInput
        style={{ ...fieldStyle, minHeight: 96, marginTop: 12 }}
        value={raw}
        onChangeText={setRaw}
        placeholder={"For example: bed 4, 8 kg, VSD closed, morphine running, art line right radial, drain 20 ml, ventilator SIMV…"}
        placeholderTextColor={p.tm}
        multiline
      />
      <TouchableOpacity
        onPress={arrange}
        disabled={busy || !raw.trim() || !online}
        activeOpacity={0.8}
        style={{
          backgroundColor: ACCENT, borderRadius: 12, padding: 13, marginTop: 10,
          flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7,
          opacity: busy || !raw.trim() || !online ? 0.55 : 1,
        }}
      >
        <Feather name="repeat" size={16} color="#FFF" />
        <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: "#FFF" }}>
          {busy ? "Arranging…" : "Arrange with AI"}
        </Text>
      </TouchableOpacity>
      {!online ? (
        <Text style={{ fontSize: Math.round(11.5 * ts), color: "#D97706", marginTop: 8 }}>
          Internet required — the AI arrangement needs a connection. Write your notes; the arrangement can be done as soon as you are back online.
        </Text>
      ) : null}
      {note ? (
        <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tp, marginTop: 9, lineHeight: Math.round(18 * ts) }}>{note}</Text>
      ) : null}

      {fields ? (
        <View style={{ gap: 10, marginTop: 14 }}>
          {STICH_AI_FIELDS.map((f) => (
            <View key={f.key} style={{ gap: 5 }}>
              <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: p.tp }}>{f.label}</Text>
              <TextInput
                style={fieldStyle}
                value={fields[f.key] ?? ""}
                onChangeText={(t) => setFields((prev) => (prev ? { ...prev, [f.key]: t } : prev))}
                placeholder="—"
                placeholderTextColor={p.tm}
                multiline
              />
            </View>
          ))}
          <TouchableOpacity
            onPress={() => setFields(null)}
            style={{ alignSelf: "center", padding: 6 }}
          >
            <Text style={{ fontSize: Math.round(11.5 * ts), fontWeight: "700", color: p.tm }}>Clear arrangement</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </CCard>
  );
}
