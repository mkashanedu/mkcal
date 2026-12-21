/**
 * OfflineBanner — a slim, muted strip shown when the browser goes offline.
 *
 * Web: driven by navigator.onLine + the standard online/offline events.
 * Native: there is no NetInfo dependency in this app, so the banner simply
 * never appears (treated as online) — the app's offline behaviour there is
 * unchanged. The strip is in-flow (never an overlay), amber/info toned —
 * deliberately NOT alarming red — and never blocks interaction: most of
 * PeadsCal's core tools, including Lab Scan manual entry, work offline after the first online load.
 */
import React, { useEffect, useState } from "react";
import { Platform, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";

export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState<boolean>(() => {
    try {
      const g: any = globalThis as any;
      return !g.navigator || g.navigator.onLine !== false;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (Platform.OS !== "web") return;
    const g: any = globalThis as any;
    if (!g.window?.addEventListener) return;
    const update = () => setOnline(g.navigator?.onLine !== false);
    update();
    g.window.addEventListener("online", update);
    g.window.addEventListener("offline", update);
    return () => {
      g.window.removeEventListener("online", update);
      g.window.removeEventListener("offline", update);
    };
  }, []);

  return online;
}

export function OfflineBanner() {
  const online = useOnlineStatus();
  if (online) return null;
  return (
    <View
      pointerEvents="none"
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 7,
        backgroundColor: "#D9770622",
        borderBottomWidth: 1,
        borderBottomColor: "#D9770655",
        paddingVertical: 6,
        paddingHorizontal: 12,
      }}
    >
      <Feather name="wifi-off" size={13} color="#D97706" />
      <Text style={{ fontSize: 12, fontWeight: "700", color: "#D97706", textAlign: "center" }}>
        Offline — manual entry still works · Offline — manual mode chalega
      </Text>
    </View>
  );
}
