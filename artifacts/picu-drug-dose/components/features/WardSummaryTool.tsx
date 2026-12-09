/**
 * Ward Handover Summary — one shareable / printable sheet from the
 * saved patient profiles (bed label, age band, weight). Profiles store
 * nothing else, so nothing else is printed (lib/wardSummary.ts).
 */
import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { CCard, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { useWeight } from "@/context/WeightContext";
import { shareText } from "@/lib/shareText";
import { buildWardSummary } from "@/lib/wardSummary";

const ACCENT = "#059669";

export function WardSummaryTool({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const { profiles } = useWeight();
  const [feedback, setFeedback] = useState("");

  const summary = buildWardSummary(profiles, new Date());

  const doShare = async () => {
    const outcome = await shareText(summary);
    setFeedback(outcome === "copied" ? "Copied ✓" : outcome === "shared" ? "Shared ✓" : "Sharing failed — please try again.");
  };

  return (
    <View style={{ gap: 12 }}>
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Ward ke saved patients</CTitle>
        <Text
          style={{
            fontSize: Math.round(13 * ts), color: p.tp, lineHeight: Math.round(20 * ts),
            backgroundColor: p.inputBg, borderRadius: 10, padding: 12,
          }}
        >
          {summary}
        </Text>
      </CCard>
      {profiles.length > 0 && (
        <>
          <TouchableOpacity
            onPress={doShare}
            activeOpacity={0.8}
            style={{ backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}
          >
            <Feather name="share-2" size={16} color="#FFF" />
            <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Share Summary</Text>
          </TouchableOpacity>
          {feedback ? <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, textAlign: "center" }}>{feedback}</Text> : null}
        </>
      )}
      <CRef isDark={isDark}>The summary is built only from saved profiles — bed label, age band and weight. Information that is not saved in the app does not appear in it.</CRef>
    </View>
  );
}
