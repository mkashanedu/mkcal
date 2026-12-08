/**
 * Patient Dose Chart — one clean sheet for a chosen profile / weight:
 * emergency drugs + common infusions, every value computed by the
 * app's own engines (lib/doseChart.ts). Shareable as plain text.
 */
import React, { useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { CCard, CChip, CInput, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { DRUGS } from "@/constants/allDrugs";
import { INFUSION_DRUGS } from "@/constants/infusions";
import { useWeight } from "@/context/WeightContext";
import { buildDoseChart, buildDoseChartText } from "@/lib/doseChart";
import { shareText } from "@/lib/shareText";

const ACCENT = "#0D9488";

export function DoseChartTool({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const { profiles, activeProfileId, weight, age, ageUnit, ageConfirmed } = useWeight();
  const [selectedId, setSelectedId] = useState<string | null>(activeProfileId);
  const [customWeight, setCustomWeight] = useState(weight > 0 ? String(weight) : "");
  const [feedback, setFeedback] = useState("");

  const profile = profiles.find((pr) => pr.id === selectedId) ?? null;
  const weightKg = profile ? profile.weightKg : parseFloat(customWeight) || 0;
  const ageMonths = profile
    ? profile.ageYears * 12
    : ageConfirmed
      ? ageUnit === "months"
        ? age
        : age * 12
      : undefined;

  const chart = useMemo(
    () => (weightKg > 0 ? buildDoseChart(DRUGS, INFUSION_DRUGS, weightKg, ageMonths) : null),
    [weightKg, ageMonths],
  );

  const doShare = async () => {
    if (!chart) return;
    const outcome = await shareText(buildDoseChartText(chart, profile?.name));
    setFeedback(outcome === "copied" ? "Copy ho gaya ✓" : outcome === "shared" ? "Share ho gaya ✓" : "Share nahi ho saka — dobara try karein.");
  };

  return (
    <View style={{ gap: 12 }}>
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Patient chunein</CTitle>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {profiles.map((pr) => (
            <CChip
              key={pr.id}
              isDark={isDark}
              label={`${pr.name} · ${pr.weightKg} kg`}
              color={ACCENT}
              selected={selectedId === pr.id}
              onPress={() => setSelectedId(pr.id)}
            />
          ))}
          <CChip
            isDark={isDark}
            label="Apna weight likhein"
            color={ACCENT}
            selected={selectedId === null}
            onPress={() => setSelectedId(null)}
          />
        </View>
        {selectedId === null && (
          <View style={{ marginTop: 12 }}>
            <CInput isDark={isDark} value={customWeight} onChange={setCustomWeight} placeholder="Weight (kg)" />
          </View>
        )}
      </CCard>

      {chart ? (
        <>
          <CCard isDark={isDark}>
            <CTitle isDark={isDark} color={ACCENT}>{`Emergency Drugs — ${chart.weightKg} kg`}</CTitle>
            {chart.emergency.map((l) => (
              <View key={l.name} style={{ paddingVertical: 7, borderTopWidth: 1, borderTopColor: p.border }}>
                <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: p.tp }}>
                  {l.name}
                  {l.sub ? <Text style={{ color: "#F59E0B" }}>{"  ⚠"}</Text> : null}
                </Text>
                <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts) }}>{l.detail}</Text>
              </View>
            ))}
          </CCard>

          <CCard isDark={isDark}>
            <CTitle isDark={isDark} color={ACCENT}>Common Infusions — starting doses</CTitle>
            {chart.infusions.map((l) => (
              <View key={l.name} style={{ paddingVertical: 7, borderTopWidth: 1, borderTopColor: p.border }}>
                <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: p.tp }}>{l.name}</Text>
                <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: ACCENT }}>{l.detail}</Text>
                {l.sub ? <Text style={{ fontSize: Math.round(12 * ts), color: p.tm }}>{l.sub}</Text> : null}
              </View>
            ))}
          </CCard>

          <TouchableOpacity
            onPress={doShare}
            activeOpacity={0.8}
            style={{ backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}
          >
            <Feather name="share-2" size={16} color="#FFF" />
            <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Chart Share / Print karein</Text>
          </TouchableOpacity>
          {feedback ? <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, textAlign: "center" }}>{feedback}</Text> : null}
          <CRef isDark={isDark}>Har value app ke formulary se isi weight par calculate hui he. Verify against the prescription before administration. · Harriet Lane 24e</CRef>
        </>
      ) : (
        <CCard isDark={isDark}>
          <Text style={{ fontSize: Math.round(13 * ts), color: p.tm }}>Pehle ek saved patient chunein ya weight likhein — chart khud ban jayega.</Text>
        </CCard>
      )}
    </View>
  );
}
