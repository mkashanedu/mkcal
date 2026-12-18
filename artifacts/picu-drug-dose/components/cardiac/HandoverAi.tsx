/**
 * STICH Handover — manual fields card.
 *
 * AI arrangement is DISABLED (user decision 2026-12-13): no
 * handover notes are sent to any AI. The nurse writes rough
 * notes and fills the STICH fields by hand; nothing is saved,
 * shared or sent by this card. Works offline.
 */
import React, { useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { CCard, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { usePatientChangeReset } from "@/context/WeightContext";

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
  const [raw, setRaw] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  usePatientChangeReset(() => {
    setRaw(""); setFields({});
  });

  const fieldStyle = {
    color: p.tp, backgroundColor: p.inputBg, borderColor: p.border, borderWidth: 1, borderRadius: 10,
    paddingHorizontal: 11, paddingVertical: 9, fontSize: Math.round(13.5 * ts), fontWeight: "600" as const,
    minHeight: 44, textAlignVertical: "top" as const,
  };

  return (
    <CCard isDark={isDark}>
      <CTitle isDark={isDark} color={ACCENT}>📝 Notes to Handover — STICH fields</CTitle>
      <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts) }}>
        Write your rough notes, then fill the STICH fields below by hand. Nothing here is sent anywhere —
        the notes stay on this screen.{" "}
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
            onPress={() => setFields({})}
            style={{ alignSelf: "center", padding: 6 }}
          >
            <Text style={{ fontSize: Math.round(11.5 * ts), fontWeight: "700", color: p.tm }}>Clear fields</Text>
          </TouchableOpacity>
      </View>
    </CCard>
  );
}
