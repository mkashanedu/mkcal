/**
 * Study sheet view (expansion batch) — shows the topic's
 * diagram + key points on one clean screen with Print / Share.
 * Printed sheets may paginate beyond one page for long topics.
 * Print uses the Lab Scan approach (lib/labPrint printLabSheet);
 * inside the WebView wrapper, where print windows are blocked, it
 * falls back to the system share sheet with the text version.
 */
import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { CCard, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { printLabSheet } from "@/lib/labPrint";
import { shareText } from "@/lib/shareText";
import { buildStudySheetHtml, buildStudySheetText, type StudySheetData } from "@/lib/studyPrint";

export function TopicSheet({
  data,
  diagramNode,
  isDark,
  onBack,
}: {
  data: StudySheetData;
  diagramNode?: React.ReactNode;
  isDark: boolean;
  onBack: () => void;
}) {
  const ts = useTs();
  const p = palette(isDark);
  const [note, setNote] = useState<string | null>(null);

  const doPrint = async () => {
    const ok = printLabSheet(buildStudySheetHtml(data));
    if (ok) {
      setNote("Print view opened.");
    } else {
      const outcome = await shareText(buildStudySheetText(data));
      setNote(
        outcome === "failed"
          ? "Printing is not available here and sharing failed — the sheet is fully readable on this screen."
          : "Print window is not available in the app shell — the sheet was shared as text instead.",
      );
    }
  };

  return (
    <View style={{ gap: 12 }}>
      <TouchableOpacity
        onPress={onBack}
        activeOpacity={0.75}
        style={{ flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", paddingVertical: 6, paddingHorizontal: 4 }}
      >
        <Feather name="arrow-left" size={18} color="#0D9488" />
        <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "700", color: "#0D9488" }}>Back</Text>
      </TouchableOpacity>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color="#0D9488">{`Study Sheet — ${data.title}`}</CTitle>
        <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginBottom: 10 }}>{data.subtitle}</Text>
        {diagramNode}
        {data.diagramCaption ? (
          <Text style={{ fontSize: Math.round(11 * ts), color: p.tm, textAlign: "center", marginTop: 4 }}>
            {data.diagramCaption}
          </Text>
        ) : null}
      </CCard>

      {data.sections.map((s) => (
        <CCard key={s.heading} isDark={isDark}>
          <CTitle isDark={isDark}>{s.heading}</CTitle>
          {s.points.map((pt, i) => (
            <View key={i} style={{ flexDirection: "row", gap: 8, marginBottom: 5 }}>
              <Text style={{ color: "#0D9488", fontSize: Math.round(13 * ts), fontWeight: "800" }}>•</Text>
              <Text style={{ flex: 1, fontSize: Math.round(13 * ts), lineHeight: Math.round(18 * ts), color: p.tp }}>{pt}</Text>
            </View>
          ))}
        </CCard>
      ))}

      <CCard isDark={isDark}>
        <CRef isDark={isDark}>{`Reference: ${data.reference}`}</CRef>
        <TouchableOpacity
          onPress={() => void doPrint()}
          activeOpacity={0.8}
          style={{ backgroundColor: "#0D9488", borderRadius: 12, paddingVertical: 12, alignItems: "center", marginTop: 10, flexDirection: "row", justifyContent: "center", gap: 8 }}
        >
          <Feather name="printer" size={16} color="#FFF" />
          <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Print / Share Sheet</Text>
        </TouchableOpacity>
        {note ? (
          <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginTop: 8 }}>{note}</Text>
        ) : null}
      </CCard>
    </View>
  );
}
