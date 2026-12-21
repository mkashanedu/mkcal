/**
 * Delete-account card on the Account screen (J5). Two deliberate steps:
 * open the panel, then type DELETE (+ password for email accounts).
 * The work itself is lib/accountDeletion.ts — Firestore data, then the
 * Firebase user, then this device's PeadsCal storage.
 */
import React, { useState } from "react";
import { ActivityIndicator, Platform, Text, TextInput, TouchableOpacity, View } from "react-native";

import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

export function DeleteAccountCard() {
  const { isDark } = useTheme();
  const { user, deleteMyAccount } = useAuth();
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (!user) return null;

  const tp = isDark ? "#E2E8F0" : "#0D1B2A";
  const tm = isDark ? "#94A3B8" : "#475569";
  const needsPassword = user.provider !== "google";
  const ready = confirmText.trim().toUpperCase() === "DELETE" && (!needsPassword || password.length > 0);

  const run = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setMsg(null);
    const res = await deleteMyAccount(password);
    setPassword("");
    if (res.success) {
      setMsg("Account and data deleted. Reloading…");
      // Reload so no in-memory context can write the cleared data back.
      if (Platform.OS === "web") {
        try { window.location.replace("/"); return; } catch {}
      }
      setBusy(false);
      return;
    }
    setBusy(false);
    setMsg(res.error ?? "Deletion failed. Nothing was claimed deleted.");
  };

  const input = {
    color: tp, borderColor: "#DC262666", borderWidth: 1, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginTop: 8,
  } as const;

  return (
    <View style={{ borderColor: "#DC262655", borderWidth: 1, borderRadius: 14, padding: 16 }}>
      <Text style={{ fontSize: 15, fontFamily: "Inter_700Bold", color: "#DC2626" }}>Delete account</Text>
      <Text style={{ fontSize: 12.5, color: tm, lineHeight: 18, marginTop: 6 }}>
        Permanently deletes your PeadsCal account ({user.email}), your cloud profile and
        everything synced to it (last weight and age, favourites, preferences, recent
        calculations), and PeadsCal&apos;s data stored on this device — including notes, lab
        history, saved profiles and your own Gemini key if you added one. This cannot be
        undone. Export a backup first if you want to keep anything. Data on your other
        devices is not touched, but it will no longer sync. The clinical tools keep working
        without an account. You can also do this on the web, without the app:
        peadscal.netlify.app/delete-account
      </Text>
      {!open ? (
        <TouchableOpacity onPress={() => setOpen(true)} activeOpacity={0.8}
          style={{ borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 12, padding: 12, alignItems: "center", marginTop: 12 }}>
          <Text style={{ fontSize: 13.5, fontFamily: "Inter_700Bold", color: "#DC2626" }}>Delete my account…</Text>
        </TouchableOpacity>
      ) : (
        <View>
          {needsPassword ? (
            <TextInput style={input} value={password} onChangeText={setPassword} secureTextEntry
              placeholder="Your account password" placeholderTextColor={tm}
              autoCapitalize="none" autoCorrect={false} editable={!busy}
              accessibilityLabel="Account password" />
          ) : (
            <Text style={{ fontSize: 12.5, color: tm, lineHeight: 18, marginTop: 8 }}>
              Google will ask you to confirm it is you. If that window cannot open inside the
              app, delete from peadscal.netlify.app/delete-account in Chrome instead.
            </Text>
          )}
          <TextInput style={input} value={confirmText} onChangeText={setConfirmText}
            placeholder="Type DELETE to confirm" placeholderTextColor={tm}
            autoCapitalize="characters" autoCorrect={false} editable={!busy}
            accessibilityLabel="Type DELETE to confirm" />
          <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
            <TouchableOpacity onPress={run} disabled={!ready || busy} activeOpacity={0.8}
              style={{ flex: 1, backgroundColor: "#DC2626", borderRadius: 12, padding: 13, alignItems: "center", opacity: !ready || busy ? 0.45 : 1 }}>
              {busy ? <ActivityIndicator color="#FFF" /> : (
                <Text style={{ fontSize: 13.5, fontFamily: "Inter_700Bold", color: "#FFF" }}>Permanently delete</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { setOpen(false); setPassword(""); setConfirmText(""); setMsg(null); }}
              disabled={busy} activeOpacity={0.8}
              style={{ borderColor: tm, borderWidth: 1, borderRadius: 12, padding: 13, alignItems: "center", paddingHorizontal: 18 }}>
              <Text style={{ fontSize: 13.5, fontFamily: "Inter_600SemiBold", color: tp }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      {msg ? (
        <Text style={{ fontSize: 12.5, color: "#DC2626", lineHeight: 18, marginTop: 10 }}>{msg}</Text>
      ) : null}
    </View>
  );
}
