/**
 * Patient Dose Chart — one clean sheet for a chosen profile / weight:
 * emergency drugs + common infusions, every value computed by the
 * app's own engines (lib/doseChart.ts). Shareable as plain text.
 */
import React, { useEffect, useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { CCard, CChip, CInput, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { DRUGS } from "@/constants/allDrugs";
import { INFUSION_DRUGS, computeRecipe } from "@/constants/infusions";
import { useWeight, useSyncedWeightText, usePatientChangeReset } from "@/context/WeightContext";
import { buildDoseChart, buildDoseChartText, DOSE_CHART_TRUNCATION_NOTE } from "@/lib/doseChart";
import { shareText } from "@/lib/shareText";
import { isPlausibleWeightKg, strictNumber } from "@/lib/plausibility";

const ACCENT = "#0D9488";

export function DoseChartTool({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const { profiles, activeProfileId, weight, weightConfirmed, age, ageConfirmed } = useWeight();
  const [selectedId, setSelectedId] = useState<string | null>(activeProfileId);
  const [customWeight, setCustomWeight] = useState(weightConfirmed ? String(weight) : "");
  useSyncedWeightText(setCustomWeight);
  useEffect(() => { setSelectedId(activeProfileId); }, [activeProfileId]); // profile switch elsewhere follows
  // Identity change (incl. import replacing a same-id profile while
  // active id was null, m5): selection re-derives from active id,
  // never silently swaps to the imported same-id child.
  usePatientChangeReset(() => { setSelectedId(activeProfileId); setFeedback(""); }, "identity");
  // Deleted selected profile (m5): clear the dangling selection so
  // the weight field reappears instead of silently rebuilding at
  // context weight with the field hidden.
  useEffect(() => {
    if (selectedId !== null && !profiles.some((pr) => pr.id === selectedId)) setSelectedId(null);
  }, [profiles, selectedId]);
  const [feedback, setFeedback] = useState("");

  const profile = profiles.find((pr) => pr.id === selectedId) ?? null;
  const weightKg = profile ? profile.weightKg : strictNumber(customWeight) || 0;
  // Context `age` is stored in YEARS; ageUnit is display-only.
  // Custom weight: context age only belongs to it while it IS the
  // context patient — a different typed weight gets no borrowed age.
  const ageMonths = profile ? (profile.ageYears >= 0 ? profile.ageYears * 12 : undefined)
    : ageConfirmed && weightConfirmed && strictNumber(customWeight) === weight ? age * 12 : undefined;

  const chart = useMemo(
    () => (isPlausibleWeightKg(weightKg) ? buildDoseChart(DRUGS, INFUSION_DRUGS, weightKg, ageMonths) : null),
    [weightKg, ageMonths],
  );

  const doShare = async () => {
    if (!chart) return;
    const outcome = await shareText(buildDoseChartText(chart, profile?.name));
    setFeedback(outcome === "copied" ? "Copied ✓" : outcome === "shared" ? "Shared ✓" : "Sharing failed — please try again.");
  };

  return (
    <View style={{ gap: 12 }}>
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Choose the patient</CTitle>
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
            label="Enter the weight"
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
            {chart.infusions.map((l) => {
              // Surface the engine's rescaled flag (Domain B F11): the chart
              // recipes are computed at 50 mL, which rescales first
              // preparations labelled at another volume (e.g. GTN neat
              // 10 mL, PGE1 20 mL syringe if they join this list).
              const inf = INFUSION_DRUGS.find((d) => d.name === l.name);
              const recipe = inf ? computeRecipe(inf, 0, weightKg, 50) : null;
              return (
                <View key={l.name} style={{ paddingVertical: 7, borderTopWidth: 1, borderTopColor: p.border }}>
                  <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: p.tp }}>{l.name}</Text>
                  <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: ACCENT }}>{l.detail}</Text>
                  {l.sub ? <Text style={{ fontSize: Math.round(12 * ts), color: p.tm }}>{l.sub}</Text> : null}
                  {recipe?.rescaled ? (
                    <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "700", color: "#B45309" }}>
                      ⚠ RESCALED to 50 mL — labelled preparation is {recipe.sourceVolumeML} mL (same concentration, different total). Label by concentration.
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </CCard>

          <TouchableOpacity
            onPress={doShare}
            activeOpacity={0.8}
            style={{ backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}
          >
            <Feather name="share-2" size={16} color="#FFF" />
            <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Share / Print Chart</Text>
          </TouchableOpacity>
          {feedback ? <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, textAlign: "center" }}>{feedback}</Text> : null}
          <CRef isDark={isDark}>{DOSE_CHART_TRUNCATION_NOTE} Every value is calculated from the app formulary at this weight, with indication labels. Verify against the prescription before administration. · Harriet Lane 24e · PALS 2025</CRef>
        </>
      ) : (
        <CCard isDark={isDark}>
          <Text style={{ fontSize: Math.round(13 * ts), color: p.tm }}>First choose a saved patient or enter a weight — the chart builds itself.</Text>
        </CCard>
      )}
    </View>
  );
}
