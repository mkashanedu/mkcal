/**
 * Roz ka Pearl — Home card with one short clinical pearl per day,
 * rotating by date through constants/pearls.ts. Every pearl is text
 * that already exists inside the app (pathways / JET / LCOS / post-op
 * cards); the source card is named on the card.
 */
import React from "react";
import { Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { pearlForDate } from "@/constants/pearls";

const ACCENT = "#B45309";

export function PearlCard({ isDark, textScale = 1 }: { isDark: boolean; textScale?: number }) {
  const pearl = pearlForDate(new Date());
  const card = isDark ? "#0B352B" : "#FFFFFF";
  const tp = isDark ? "#FFFFFF" : "#0D1B2A";
  const tm = isDark ? "#83ACA1" : "#64748B";

  return (
    <View
      style={{
        backgroundColor: card,
        borderColor: ACCENT,
        borderWidth: 1,
        borderLeftWidth: 4,
        borderRadius: 16,
        padding: 14,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 7 }}>
        <Feather name="sun" size={15} color={ACCENT} />
        <Text style={{ fontSize: Math.round(13.5 * textScale), fontWeight: "900", color: ACCENT }}>
          Roz ka Pearl
        </Text>
      </View>
      <Text style={{ fontSize: Math.round(14 * textScale), color: tp, lineHeight: Math.round(21 * textScale), fontWeight: "600" }}>
        {pearl.text}
      </Text>
      <Text style={{ fontSize: Math.round(11.5 * textScale), color: tm, marginTop: 8 }}>
        {`Source: ${pearl.source} · PeadsCal`}
      </Text>
    </View>
  );
}
