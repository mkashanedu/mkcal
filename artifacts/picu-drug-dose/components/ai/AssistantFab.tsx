/**
 * AssistantFab — floating PeadsCal Assistant button for the main tab
 * screens (v14, point 3).
 *
 * A single purple circular button fixed at the bottom-right, above the
 * tab bar and clear of screen content (tab screens carry generous
 * bottom padding). It opens the Assistant tool directly. Rendered once
 * by the tab layout, so it appears on Home and every main tab screen;
 * stack screens (drug pages, tools) have their own navigation and do
 * not show it. Pure navigation — no state, safe in the WebView wrapper.
 */
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Platform, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const ACCENT = "#7C3AED";

export function AssistantFab() {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 8) + 76;

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel="Open PeadsCal Assistant"
      onPress={() => router.push({ pathname: "/tool/[id]", params: { id: "ai-assistant" } })}
      activeOpacity={0.85}
      style={{
        position: "absolute",
        right: 16,
        bottom,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: ACCENT,
        alignItems: "center",
        justifyContent: "center",
        zIndex: 50,
        ...Platform.select({
          ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 6 },
          android: { elevation: 6 },
          web: { boxShadow: "0 4px 14px rgba(0,0,0,0.35)" },
        }),
      }}
    >
      <Feather name="message-circle" size={25} color="#FFFFFF" />
    </TouchableOpacity>
  );
}
