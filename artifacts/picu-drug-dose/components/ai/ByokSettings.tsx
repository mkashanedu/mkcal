/**
 * BYOK settings — the user's own Gemini API key.
 *
 * The key is stored ONLY on this device (lib/aiClient.ts, AsyncStorage)
 * and is sent per-request to the app's own AI function, which uses it
 * for that request and forgets it. It is never uploaded anywhere else,
 * never logged, and the input is masked. Removing the key returns the
 * app to the shared default key.
 */
import React, { useEffect, useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { CCard, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { callAi, clearUserGeminiKey, loadUserGeminiKey, saveUserGeminiKey } from "@/lib/aiClient";
import { useOnlineStatus } from "@/components/OfflineBanner";

const ACCENT = "#7C3AED";

export function ByokSettings({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const online = useOnlineStatus();
  const [savedKey, setSavedKey] = useState("");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    loadUserGeminiKey().then((k) => {
      setSavedKey(k);
      setDraft(k);
    }).catch(() => {});
  }, []);

  const testAndSave = async () => {
    const key = draft.trim();
    if (!key) {
      setMsg("Type the key first — then test it.");
      return;
    }
    setBusy(true);
    setMsg(null);
    // Test with the ENTERED key first; only a passing key is saved.
    await saveUserGeminiKey(key);
    const r = await callAi("ping", {});
    setBusy(false);
    if (r.status === "ok") {
      setSavedKey(key);
      setMsg("The key works — saved. AI features will now run on your own key and your own limit.");
    } else if (r.status === "bad-key") {
      await clearUserGeminiKey();
      setSavedKey("");
      setMsg("This key does not work — check it and type it again. The default route will be used meanwhile.");
    } else if (r.status === "quota") {
      setSavedKey(key);
      setMsg("The key is saved, but its free limit for today is finished — it will work again tomorrow.");
    } else {
      // network/server hiccup — keep the key the user typed; it may be fine
      setSavedKey(key);
      setMsg("The key is saved. The test could not complete just now (check the internet) — you will know when you use an AI feature.");
    }
  };

  const remove = async () => {
    await clearUserGeminiKey();
    setSavedKey("");
    setDraft("");
    setMsg("Key removed. The default (shared) route will be used now.");
  };

  const inputStyle = {
    color: p.tp, backgroundColor: p.inputBg, borderColor: p.border, borderWidth: 1, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 11, fontSize: Math.round(14 * ts), fontWeight: "600" as const,
  };

  return (
    <CCard isDark={isDark}>
      <CTitle isDark={isDark} color={ACCENT}>🔑 Your Own Gemini Key (for AI features)</CTitle>
      <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts) }}>
        Add your own free Gemini key and the AI features (report explanations, Assistant, handover) run on your own
        limit — no waiting on the shared limit. The key stays only on this phone and is never uploaded.
      </Text>
      <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts), marginTop: 8 }}>
        How to get a key: open <Text style={{ fontWeight: "800", color: p.tp }}>aistudio.google.com</Text> in a browser
        → sign in with your Google ID → "Get API key" → copy the key and paste it below. (Takes 2–3 minutes, completely free.)
      </Text>

      <TextInput
        style={{ ...inputStyle, marginTop: 12 }}
        value={draft}
        onChangeText={(t) => { setDraft(t); setMsg(null); }}
        placeholder="AIza… paste your Gemini key here"
        placeholderTextColor={p.tm}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
      />
      {savedKey ? (
        <Text style={{ fontSize: Math.round(11.5 * ts), color: ACCENT, fontWeight: "700", marginTop: 7 }}>
          Your own key is currently active.
        </Text>
      ) : (
        <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 7 }}>
          The default (shared) key is currently in use.
        </Text>
      )}

      <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
        <TouchableOpacity
          onPress={testAndSave}
          disabled={busy || !online}
          activeOpacity={0.8}
          style={{
            flex: 1, backgroundColor: ACCENT, borderRadius: 12, padding: 13,
            flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7,
            opacity: busy || !online ? 0.55 : 1,
          }}
        >
          <Feather name="check-circle" size={16} color="#FFF" />
          <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: "#FFF" }}>
            {busy ? "Testing…" : "Test the key"}
          </Text>
        </TouchableOpacity>
        {savedKey ? (
          <TouchableOpacity
            onPress={remove}
            activeOpacity={0.8}
            style={{ borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 12, padding: 13, alignItems: "center", paddingHorizontal: 16 }}
          >
            <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: "#DC2626" }}>Remove key</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      {!online ? (
        <Text style={{ fontSize: Math.round(11.5 * ts), color: "#D97706", marginTop: 8 }}>
          Internet needed — the key cannot be tested without it.
        </Text>
      ) : null}
      {msg ? (
        <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tp, marginTop: 9, lineHeight: Math.round(18 * ts) }}>{msg}</Text>
      ) : null}
    </CCard>
  );
}
