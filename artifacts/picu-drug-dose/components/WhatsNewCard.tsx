/**
 * WhatsNewCard — one-time-per-version "What's New" card for the Home tab.
 *
 * Reads the latest entry from constants/whatsNew.ts and shows it only if
 * its version differs from the seen version persisted on-device
 * (AsyncStorage). The close button persists the version, so the card
 * reappears only when a future release bumps the version key. EN /
 * Roman Urdu chips switch the card's language (both ship in the entry).
 */
import React, { useEffect, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { CURRENT_WHATS_NEW } from "@/constants/whatsNew";

const SEEN_KEY = "peadscal_whats_new_seen_v1";
const ACCENT = "#0D9488";

export function WhatsNewCard({ isDark, textScale = 1 }: { isDark: boolean; textScale?: number }) {
  const entry = CURRENT_WHATS_NEW;
  const [visible, setVisible] = useState(false);
  const [ur, setUr] = useState(false);

  useEffect(() => {
    if (!entry) return;
    AsyncStorage.getItem(SEEN_KEY)
      .then((seen) => {
        if (seen !== entry.version) setVisible(true);
      })
      .catch(() => {});
  }, [entry]);

  if (!entry || !visible) return null;

  const dismiss = () => {
    setVisible(false);
    AsyncStorage.setItem(SEEN_KEY, entry.version).catch(() => {});
  };

  const points = ur ? entry.pointsUr : entry.points;
  const card = isDark ? "#0E2A45" : "#FFFFFF";
  const tp = isDark ? "#FFFFFF" : "#0D1B2A";
  const tm = isDark ? "#83ACA1" : "#64748B";

  return (
    <View
      style={{
        backgroundColor: card,
        borderColor: ACCENT,
        borderWidth: 1.5,
        borderRadius: 14,
        padding: 14,
        marginBottom: 18,
        gap: 8,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: ACCENT + "18", alignItems: "center", justifyContent: "center" }}>
          <Feather name="star" size={16} color={ACCENT} />
        </View>
        <Text style={{ flex: 1, fontSize: Math.round(15 * textScale), fontWeight: "800", color: tp }}>
          {ur ? entry.titleUr : entry.title}
        </Text>
        <TouchableOpacity
          onPress={() => setUr(false)}
          style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: !ur ? ACCENT : "transparent", borderWidth: 1, borderColor: ACCENT }}
        >
          <Text style={{ fontSize: 10.5, fontWeight: "800", color: !ur ? "#FFF" : ACCENT }}>EN</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setUr(true)}
          style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: ur ? ACCENT : "transparent", borderWidth: 1, borderColor: ACCENT }}
        >
          <Text style={{ fontSize: 10.5, fontWeight: "800", color: ur ? "#FFF" : ACCENT }}>Roman Urdu</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={dismiss} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={{ padding: 2 }}>
          <Feather name="x" size={17} color={tm} />
        </TouchableOpacity>
      </View>
      {points.map((pt, i) => (
        <Text key={i} style={{ fontSize: Math.round(12.5 * textScale), lineHeight: Math.round(17.5 * textScale), color: tm }}>
          • {pt}
        </Text>
      ))}
      <TouchableOpacity
        onPress={dismiss}
        activeOpacity={0.8}
        style={{ alignSelf: "flex-end", backgroundColor: ACCENT, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, marginTop: 2 }}
      >
        <Text style={{ fontSize: Math.round(12.5 * textScale), fontWeight: "800", color: "#FFF" }}>
          {ur ? "Theek he" : "Got it"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
