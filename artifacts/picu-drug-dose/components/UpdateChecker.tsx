/**
 * UpdateChecker — in-app "update available" card for the Android wrapper.
 *
 * How it knows where it runs:
 *  - The native wrapper (v8+) injects window.PeadsCalNative with
 *    getVersionCode() and also appends " PeadsCalApp/<versionCode>" to the
 *    user agent. Either one reveals the installed wrapper version.
 *  - Older wrappers (v6/v7) have neither, but their WebView UA still
 *    carries the "; wv)" marker — those are older than v8 by definition,
 *    so they get the card too.
 *  - A regular browser has none of these signals and is always current
 *    (the site itself is the latest build), so nothing is ever shown.
 *
 * The check runs at most once per app session, fetches /app-version.json
 * with cache:"no-store" (the service worker also bypasses that path), and
 * stays completely silent on any failure — no error text, ever. Tapping
 * "Update now" activates a plain anchor to the APK URL; the wrapper's
 * native DownloadListener turns that into a system download, and the user
 * installs from the completed-download notification.
 */
import React, { useEffect, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

const ACCENT = "#0D9488";

// Module-level: one check per app session, even across remounts.
let checkedThisSession = false;

interface LatestVersion {
  versionCode: number;
  versionName: string;
  apkUrl: string;
  /** versionCode of the APK actually at apkUrl — must equal versionCode
   * before any update is offered (audit 2026-12-12 loop 2D: the checker
   * previously advertised 1.4 while apkUrl still served an older build).
   * Null/empty until a matching APK is uploaded. */
  apkVersionCode?: number | null;
  notes: string;
}

type Detection =
  | { kind: "native"; version: number }
  | { kind: "legacy-webview"; version: null }
  | { kind: "browser"; version: null };

function detectInstalled(): Detection {
  try {
    const w = globalThis as unknown as {
      PeadsCalNative?: { getVersionCode?: () => number };
    };
    const bridge = w.PeadsCalNative;
    if (bridge && typeof bridge.getVersionCode === "function") {
      const v = bridge.getVersionCode();
      if (typeof v === "number" && v > 0) return { kind: "native", version: v };
    }
  } catch {
    // Bridge absent or threw — fall through to the UA checks.
  }

  let ua = "";
  try {
    ua =
      (globalThis as unknown as { navigator?: { userAgent?: string } }).navigator
        ?.userAgent ?? "";
  } catch {
    ua = "";
  }

  const m = /PeadsCalApp\/(\d+)/.exec(ua);
  if (m) {
    const v = parseInt(m[1], 10);
    if (v > 0) return { kind: "native", version: v };
  }

  // Inside an Android WebView but no version marker: a pre-v8 wrapper.
  if (ua.includes("; wv)")) return { kind: "legacy-webview", version: null };

  return { kind: "browser", version: null };
}

export function UpdateChecker({
  isDark,
  textScale = 1,
}: {
  isDark: boolean;
  textScale?: number;
}) {
  const [update, setUpdate] = useState<LatestVersion | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (checkedThisSession) return;
    checkedThisSession = true;

    const det = detectInstalled();
    if (det.kind === "browser") return; // Regular browser — always current.
    const installed = det.version ?? 0; // Legacy wrappers predate v8.

    let cancelled = false;
    fetch("/app-version.json", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: LatestVersion | null) => {
        if (
          !cancelled &&
          j &&
          typeof j.versionCode === "number" &&
          typeof j.apkUrl === "string" &&
          j.apkUrl.startsWith("https://") &&
          // Truthful offer gate: only offer an update when the APK at
          // apkUrl IS the advertised version. A stale apkUrl (older
          // build) or an unset one offers nothing.
          j.apkVersionCode === j.versionCode &&
          j.versionCode > installed
        ) {
          setUpdate(j);
        }
      })
      .catch(() => {
        // Silent by design — a failed check simply shows nothing.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!update || dismissed) return null;

  const openUpdate = () => {
    // Activate a plain anchor to the APK so the Android wrapper's
    // DownloadListener picks it up as a system download.
    try {
      const doc = (
        globalThis as unknown as { document?: Document }
      ).document;
      if (doc && typeof doc.createElement === "function") {
        const a = doc.createElement("a");
        a.href = update.apkUrl;
        a.setAttribute("download", "");
        doc.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch {
      // Nothing else to do — the card simply stays on screen.
    }
  };

  const card = isDark ? "#0B352B" : "#FFFFFF";
  const tp = isDark ? "#FFFFFF" : "#0D1B2A";
  const tm = isDark ? "#83ACA1" : "#64748B";

  return (
    <View
      style={{
        backgroundColor: card,
        borderColor: ACCENT,
        borderWidth: 1.5,
        borderRadius: 16,
        padding: 14,
        marginBottom: 18,
        gap: 8,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View
          style={{
            width: 30,
            height: 30,
            borderRadius: 9,
            backgroundColor: ACCENT + "18",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Feather name="download-cloud" size={16} color={ACCENT} />
        </View>
        <Text
          style={{
            flex: 1,
            fontSize: Math.round(15 * textScale),
            fontWeight: "800",
            color: tp,
          }}
        >
          {`A new version is ready — v${update.versionName}`}
        </Text>
        <TouchableOpacity
          onPress={() => setDismissed(true)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={{ padding: 2 }}
        >
          <Feather name="x" size={17} color={tm} />
        </TouchableOpacity>
      </View>
      {!!update.notes && (
        <Text
          style={{
            fontSize: Math.round(12.5 * textScale),
            lineHeight: Math.round(17.5 * textScale),
            color: tm,
          }}
        >
          {update.notes}
        </Text>
      )}
      <Text
        style={{
          fontSize: Math.round(11.5 * textScale),
          lineHeight: Math.round(16 * textScale),
          color: tm,
        }}
      >
        After downloading, tap the notification to install — your saved
        data stays in place.
      </Text>
      <TouchableOpacity
        onPress={openUpdate}
        activeOpacity={0.8}
        style={{
          alignSelf: "flex-end",
          backgroundColor: ACCENT,
          borderRadius: 10,
          paddingHorizontal: 14,
          paddingVertical: 8,
          marginTop: 2,
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
        }}
      >
        <Feather name="download" size={14} color="#FFF" />
        <Text
          style={{
            fontSize: Math.round(12.5 * textScale),
            fontWeight: "800",
            color: "#FFF",
          }}
        >
          Update now
        </Text>
      </TouchableOpacity>
    </View>
  );
}
