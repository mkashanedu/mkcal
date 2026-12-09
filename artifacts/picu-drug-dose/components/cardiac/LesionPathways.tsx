import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { CBody, CBox, CBullets, CCard, CRef, CRow, CScreenHead, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { LESIONS, SPO2_TARGETS } from "@/constants/lesionPathways";
import type { LesionPathway } from "@/constants/lesionPathways";

function LesionRow({ isDark, lesion, onPress }: { isDark: boolean; lesion: LesionPathway; onPress: () => void }) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        backgroundColor: p.card,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: p.border,
        padding: 12,
        overflow: "hidden",
      }}
    >
      <View style={{ width: 5, alignSelf: "stretch", borderRadius: 3, backgroundColor: lesion.accent }} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: p.tp }}>{lesion.name}</Text>
        <Text style={{ fontSize: Math.round(12 * ts), color: p.tm }}>{lesion.short}</Text>
      </View>
      <View style={{ backgroundColor: lesion.accent + "20", borderColor: lesion.accent + "55", borderWidth: 1, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5 }}>
        <Text style={{ fontSize: Math.round(11.5 * ts), fontWeight: "800", color: lesion.accent }}>{lesion.spo2}</Text>
      </View>
      <Feather name="chevron-right" size={18} color={p.tm} />
    </TouchableOpacity>
  );
}

function LesionDetail({ isDark, lesion, onBack }: { isDark: boolean; lesion: LesionPathway; onBack: () => void }) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <View style={{ gap: 12 }}>
      <TouchableOpacity onPress={onBack} activeOpacity={0.75} style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 40 }}>
        <Feather name="arrow-left" size={18} color={lesion.accent} />
        <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "700", color: lesion.accent }}>All pathways</Text>
      </TouchableOpacity>

      <View style={{ gap: 4 }}>
        <Text style={{ fontSize: Math.round(20 * ts), fontWeight: "800", color: p.tp }}>{lesion.name}</Text>
        <CBody isDark={isDark}>{lesion.intro}</CBody>
      </View>

      <View style={{ backgroundColor: lesion.accent + "18", borderColor: lesion.accent + "55", borderWidth: 1.5, borderRadius: 12, padding: 14, gap: 2 }}>
        <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "700", color: lesion.accent }}>SpO2 TARGET</Text>
        <Text style={{ fontSize: Math.round(17 * ts), fontWeight: "800", color: p.tp }}>{"SpO2 target: " + lesion.spo2}</Text>
      </View>

      {lesion.sections.map((section) => (
        <CCard key={section.heading} isDark={isDark}>
          <CTitle isDark={isDark} color={lesion.accent}>{section.heading}</CTitle>
          <CBullets isDark={isDark} items={section.bullets} color={lesion.accent} />
        </CCard>
      ))}

      {lesion.watchFor.length > 0 ? (
        <CBox isDark={isDark} color="#DC2626" title="Watch for — escalate" items={lesion.watchFor} />
      ) : null}

      <CRef isDark={isDark}>{"Ref: " + lesion.source}</CRef>
    </View>
  );
}

export function LesionPathways({ isDark, initialKey }: { isDark: boolean; initialKey?: string }) {
  // Deep link from the Home mega-search (?lesion=<key>): open that pathway
  // directly instead of the list.
  const [selectedKey, setSelectedKey] = useState<string | null>(
    initialKey && LESIONS.some((l) => l.key === initialKey) ? initialKey : null
  );
  const selected = LESIONS.find((l) => l.key === selectedKey) ?? null;

  if (selected) {
    return <LesionDetail isDark={isDark} lesion={selected} onBack={() => setSelectedKey(null)} />;
  }

  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color="#0D9488" kicker="LESION PATHWAYS">
        Post-op care by operation — ICU Cardiac Information Folder. Choose the operation first.
      </CScreenHead>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Quick SpO2 targets</CTitle>
        <View>
          {SPO2_TARGETS.map((row) => (
            <CRow key={row.lesion} isDark={isDark} label={row.lesion} value={row.target} />
          ))}
        </View>
      </CCard>

      <View style={{ gap: 8 }}>
        {LESIONS.map((lesion) => (
          <LesionRow key={lesion.key} isDark={isDark} lesion={lesion} onPress={() => setSelectedKey(lesion.key)} />
        ))}
      </View>
    </View>
  );
}
