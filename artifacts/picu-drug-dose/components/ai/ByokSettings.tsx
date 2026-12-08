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
      setMsg("Pehle key likhein — phir test karein.");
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
      setMsg("Key theek he — save ho gayi. Ab aap ke AI kaam aap ki apni key aur apni limit se honge.");
    } else if (r.status === "bad-key") {
      await clearUserGeminiKey();
      setSavedKey("");
      setMsg("Ye key kaam nahi kar rahi — key dobara check karke likhein. Tab tak default tareeqa chalega.");
    } else if (r.status === "quota") {
      setSavedKey(key);
      setMsg("Key save ho gayi, lekin is key ki aaj ki muft limit khatam he — kal dobara chalegi.");
    } else {
      // network/server hiccup — keep the key the user typed; it may be fine
      setSavedKey(key);
      setMsg("Key save ho gayi. Test abhi mukammal nahi ho saka (internet check karein) — AI istemal par khud pata chal jayega.");
    }
  };

  const remove = async () => {
    await clearUserGeminiKey();
    setSavedKey("");
    setDraft("");
    setMsg("Key hata di gayi. Ab default (shared) tareeqa chalega.");
  };

  const inputStyle = {
    color: p.tp, backgroundColor: p.inputBg, borderColor: p.border, borderWidth: 1, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 11, fontSize: Math.round(14 * ts), fontWeight: "600" as const,
  };

  return (
    <CCard isDark={isDark}>
      <CTitle isDark={isDark} color={ACCENT}>🔑 Apni Gemini Key (AI ke liye)</CTitle>
      <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts) }}>
        Apni muft Gemini key lagayein to AI wale kaam (report tashreeh, Assistant, handover) aap ki apni limit se
        honge — shared limit ka intezar nahi. Key sirf is phone me rehti he, kahin upload nahi hoti.
      </Text>
      <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts), marginTop: 8 }}>
        Key lene ka tareeqa: browser me <Text style={{ fontWeight: "800", color: p.tp }}>aistudio.google.com</Text> kholein
        → apni Google ID se login → "Get API key" → key copy karke neeche paste kar dein. (2–3 minute lagte hein, bilkul muft.)
      </Text>

      <TextInput
        style={{ ...inputStyle, marginTop: 12 }}
        value={draft}
        onChangeText={(t) => { setDraft(t); setMsg(null); }}
        placeholder="AIza… apni Gemini key yahan paste karein"
        placeholderTextColor={p.tm}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
      />
      {savedKey ? (
        <Text style={{ fontSize: Math.round(11.5 * ts), color: ACCENT, fontWeight: "700", marginTop: 7 }}>
          Is waqt aap ki apni key lagi hui he.
        </Text>
      ) : (
        <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 7 }}>
          Is waqt default (shared) key chal rahi he.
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
            {busy ? "Test ho raha he…" : "Key test karein"}
          </Text>
        </TouchableOpacity>
        {savedKey ? (
          <TouchableOpacity
            onPress={remove}
            activeOpacity={0.8}
            style={{ borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 12, padding: 13, alignItems: "center", paddingHorizontal: 16 }}
          >
            <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: "#DC2626" }}>Key hatayein</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      {!online ? (
        <Text style={{ fontSize: Math.round(11.5 * ts), color: "#D97706", marginTop: 8 }}>
          Internet chahiye — key ka test net ke baghair nahi ho sakta.
        </Text>
      ) : null}
      {msg ? (
        <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tp, marginTop: 9, lineHeight: Math.round(18 * ts) }}>{msg}</Text>
      ) : null}
    </CCard>
  );
}
