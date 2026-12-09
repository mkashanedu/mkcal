/**
 * Share PeadsCal — QR code + link + share button.
 *
 * The QR code is generated ENTIRELY OFFLINE by the vendored
 * qrcode-generator (lib/qrcode) — no QR web API is called, so sharing
 * works with no internet and nothing about the device leaves it. The
 * code encodes the public app URL; a colleague scans it with any camera
 * and lands on the app. Sharing uses the Web Share API where available,
 * with a copy-to-clipboard fallback.
 */
import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import { Platform, Share, Text, TouchableOpacity, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { qrSvgPath } from "@/lib/qrcode";

export const PEADSCAL_URL = "https://peadscal.netlify.app";

export function ShareAppCard({ isDark }: { isDark: boolean }) {
  const qr = useMemo(() => qrSvgPath(PEADSCAL_URL), []);
  const [copied, setCopied] = useState(false);
  const tp = isDark ? "#E2E8F0" : "#0D1B2A";
  const tm = isDark ? "#83ACA1" : "#64748B";
  const chipBg = isDark ? "#0A1626" : "#F1F5F9";
  const border = isDark ? "#1E3A5F" : "#E2E8F0";

  const doShare = async () => {
    const text = `PeadsCal — Pediatric Clinical Reference\n${PEADSCAL_URL}`;
    if (Platform.OS === "web") {
      const nav: any = (globalThis as any).navigator;
      if (nav && typeof nav.share === "function") {
        try {
          await nav.share({ title: "PeadsCal", text, url: PEADSCAL_URL });
          return;
        } catch {
          return; // user dismissed the share sheet — not an error
        }
      }
      if (nav?.clipboard?.writeText) {
        try {
          await nav.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
          return;
        } catch { /* fall through to native share */ }
      }
    }
    try {
      await Share.share({ title: "PeadsCal", message: text, url: PEADSCAL_URL });
    } catch { /* share unavailable — the URL is on screen to copy by hand */ }
  };

  return (
    <View style={{ alignItems: "center", gap: 10, paddingVertical: 6 }}>
      {qr ? (
        <View style={{ backgroundColor: "#FFFFFF", borderRadius: 14, padding: 10 }}>
          <Svg width={168} height={168} viewBox={`-4 -4 ${qr.size + 8} ${qr.size + 8}`}>
            <Path d={qr.path} fill="#000000" />
          </Svg>
        </View>
      ) : null}
      <Text style={{ fontSize: 13, fontWeight: "800", color: tp }}>{PEADSCAL_URL}</Text>
      <Text style={{ fontSize: 11.5, color: tm, textAlign: "center", lineHeight: 16 }}>
        Scan the QR with a colleague's phone camera — the app will open. The QR is generated on this device;
        no internet is needed.
      </Text>
      <TouchableOpacity
        onPress={doShare}
        activeOpacity={0.8}
        style={{
          backgroundColor: "#0D9488", borderRadius: 12, paddingVertical: 12, paddingHorizontal: 22,
          flexDirection: "row", alignItems: "center", gap: 8, borderColor: border, borderWidth: 0,
        }}
      >
        <Feather name={copied ? "check" : "share-2"} size={16} color="#FFF" />
        <Text style={{ fontSize: 13.5, fontWeight: "800", color: "#FFF" }}>
          {copied ? "Link copied" : "Share PeadsCal"}
        </Text>
      </TouchableOpacity>
      <View style={{ backgroundColor: chipBg, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 }}>
        <Text style={{ fontSize: 11, color: tm }}>Scan · Share · No sign-in needed</Text>
      </View>
    </View>
  );
}
