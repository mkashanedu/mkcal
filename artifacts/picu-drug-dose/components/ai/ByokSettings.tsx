/**
 * BYOK settings — the user's own Gemini API key.
 *
 * The key is stored ONLY on this device (lib/aiClient.ts, AsyncStorage).
 * On each AI request it is sent over HTTPS to the app's own AI function
 * (a Netlify function), which uses it for that one request to Google
 * Gemini and does not store or log it. The input is masked. Removing the key returns the
 * app to the shared default key.
 */
import React, { useEffect, useRef, useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { CCard, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { clearUserGeminiKey, loadUserGeminiKeyResult, saveUserGeminiKey, testCandidateGeminiKey } from "@/lib/aiClient";
import { useOnlineStatus } from "@/components/OfflineBanner";
import { completionDraftIsCurrent } from "@/lib/draftGuard";

const ACCENT = "#7C3AED";

export function ByokSettings({ isDark, initialDraft, onDraftChange, currentDraft }: {
  isDark: boolean;
  /** draft preserved across unmount/scan landing (loop8 M7) */
  initialDraft?: string;
  onDraftChange?: (draft: string) => void;
  /** live parent draft (loop11 M3) */
  currentDraft?: () => string;
}) {
  const ts = useTs();
  const p = palette(isDark);
  const online = useOnlineStatus();
  const [savedKey, setSavedKey] = useState("");
  // loop7 M1: load failure is an UNKNOWN state — the label must not
  // claim the shared key is in use while the warning says it is not.
  const [keyUnknown, setKeyUnknown] = useState(false);
  const [draft, setDraft] = useState(initialDraft ?? "");
  const [busy, setBusy] = useState(false);
  const [loadPending, setLoadPending] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  // loop8 M1/m2: busy is a REF (same-tick double-tap), every async
  // flow carries a generation, and a typed draft is never clobbered
  // by the mount load landing late.
  const busyRef = useRef(false);
  const genRef = useRef(0);
  const draftRef = useRef(initialDraft ?? "");
  const draftDirtyRef = useRef(!!initialDraft);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; genRef.current += 1; };
  }, []);
  const setDraftBoth = (t: string) => {
    draftRef.current = t;
    setDraft(t);
    onDraftChange?.(t);
  };

  useEffect(() => {
    const gen = genRef.current;
    loadUserGeminiKeyResult().then(({ key, loadFailed }) => {
      if (gen !== genRef.current) return; // superseded by remove/test
      setLoadPending(false);
      if (loadFailed) {
        // W7: a failed read is not "no key saved" — say so plainly.
        setKeyUnknown(true);
        setMsg("⚠ Your saved key could not be read from this device (storage failed). AI features will not silently use the shared key — restart the app or check device storage.");
        return;
      }
      setSavedKey(key);
      if (!draftDirtyRef.current) setDraftBoth(key);
    }).catch(() => { if (gen === genRef.current) setLoadPending(false); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const testAndSave = async () => {
    if (busyRef.current || loadPending) return; // double-tap / pre-load
    const key = draft.trim();
    if (!key) {
      setMsg("Type the key first — then test it.");
      return;
    }
    busyRef.current = true;
    const gen = ++genRef.current;
    setBusy(true);
    setMsg(null);
    // loop7 M1: test the CANDIDATE first, without touching storage —
    // a bad or network-failed replacement must never destroy the
    // previously working key. Storage is written only after the
    // candidate proves itself (ok, or quota = key valid, limit spent).
    const r = await testCandidateGeminiKey(key);
    if (gen !== genRef.current) return; // remove/newer action won (M1)
    if (draftRef.current.trim() !== key) {
      busyRef.current = false;
      setBusy(false);
      setMsg("The key text changed while it was being tested — the tested key was NOT saved. Test the current text again.");
      return;
    }
    if (r.status === "bad-key") {
      busyRef.current = false;
      setBusy(false);
      setMsg(savedKey && savedKey !== key
        ? "This new key does not work — check it and type it again. Your previous key is still saved and still active; nothing was replaced."
        : "This key does not work — check it and type it again. Nothing was saved; the default route will be used meanwhile.");
      return;
    }
    if (r.status !== "ok" && r.status !== "quota") {
      busyRef.current = false;
      setBusy(false);
      setMsg(savedKey && savedKey !== key
        ? "The test could not complete just now (check the internet) — the new key was NOT saved and your previous key is still active. Try again when the connection is back."
        : "The test could not complete just now (check the internet) — the key was NOT saved. Try again when the connection is back.");
      return;
    }
    // loop9 M4: unmounting mid-test must not write the key.
    if (!mountedRef.current || gen !== genRef.current) {
      busyRef.current = false;
      return;
    }
    const saved = await saveUserGeminiKey(key);
    busyRef.current = false;
    if (!mountedRef.current) return;
    setBusy(false);
    if (gen !== genRef.current) return;
    if (saved && draftRef.current.trim() !== key) {
      // Edit during the SAVE await: the tested key saved, the
      // current text did not — say exactly that.
      setSavedKey(key);
      setKeyUnknown(false);
      setMsg("The tested key was saved and is active, but the text changed while saving — the current text was NOT saved. Test it again if you want to replace the key.");
      return;
    }
    if (!saved) {
      setMsg(savedKey && savedKey !== key
        ? "⚠ The new key tested OK but could NOT be saved on this device (storage failed) — it is not active, and your previous key is still saved and still active. Free up device storage and test again."
        : "⚠ The key tested OK but could NOT be saved on this device (storage failed) — it is not active. Free up device storage and test again; the shared route was NOT used for the test.");
      return;
    }
    setSavedKey(key);
    setKeyUnknown(false);
    setMsg(r.status === "quota"
      ? "The key is saved, but its free limit for today is finished — it will work again tomorrow."
      : "The key works — saved. AI features will now run on your own key and your own limit.");
  };

  const remove = async () => {
    // loop8 M1: remove during a test is refused (button disabled +
    // ref guard) so a tested candidate can never resurrect a key
    // after the user's remove; the generation bump is the backstop.
    if (busyRef.current || loadPending) return;
    busyRef.current = true;
    const gen = ++genRef.current;
    const submittedDraft = draftRef.current;
    setBusy(true);
    const cleared = await clearUserGeminiKey();
    busyRef.current = false;
    if (!cleared) {
      if (mountedRef.current) {
        setBusy(false);
        setMsg("⚠ The key could NOT be removed (device storage failed) — it is still saved and still active. Try again.");
      }
      return;
    }
    // loop10 M4: clear the PARENT draft even if this view unmounted
    // mid-remove (gen bumped by unmount) — remount must never show
    // the removed key as the draft. loop11 M3: but only while the
    // parent draft is still the submitted one — a newer key typed in
    // a remounted view must never be clobbered by this completion.
    draftDirtyRef.current = false;
    draftRef.current = "";
    if (!currentDraft || completionDraftIsCurrent(submittedDraft, currentDraft()))
      onDraftChange?.("");
    if (!mountedRef.current || gen !== genRef.current) return;
    setBusy(false);
    setSavedKey("");
    setDraft("");
    setKeyUnknown(false);
    setMsg("Key removed. The default (shared) route will be used now.");
  };

  const inputStyle = {
    color: p.tp, backgroundColor: p.inputBg, borderColor: p.border, borderWidth: 1, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 11, fontSize: Math.round(14 * ts), fontWeight: "600" as const,
  };

  return (
    <CCard isDark={isDark}>
      <CTitle isDark={isDark} color={ACCENT}>🔑 Your Own Gemini Key (for Lab Scan & Vial Photo Check)</CTitle>
      <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts) }}>
        Add your own Gemini key and Lab Scan and Vial Photo Check run on your own
        limit — no waiting on the shared limit. The key is stored only on this phone; when you use an AI feature
        it is sent securely with that request to the app's server function, which uses it once and does not store
        or log it.
      </Text>
      <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts), marginTop: 8 }}>
        How to get a key: open <Text style={{ fontWeight: "800", color: p.tp }}>aistudio.google.com</Text> in a browser
        → sign in with your Google ID → "Get API key" → copy the key and paste it below. (Takes 2–3 minutes. A free tier exists — read the warning below before using one for lab reports.)
      </Text>

      <Text style={{ fontSize: Math.round(12.5 * ts), color: "#DC2626", lineHeight: Math.round(18 * ts), marginTop: 8, fontWeight: "700" }}>
        ⚠ Free-tier warning: Google handles it under its own terms for the tier of the key in use: on an unpaid/free Gemini tier Google says submitted content may be used to improve its products, may be read by human reviewers, and sensitive, confidential or personal information should not be submitted. A lab report photo is clinical information even with the name blacked out, and a PDF goes exactly as it is. If you use your own key for reports, a paid tier is the safer choice; otherwise type values by hand. Your key, its billing and its tier terms are yours — no payment goes to MK STUDIO.
      </Text>

      <TextInput
        accessibilityLabel="Your Gemini API key"
        style={{ ...inputStyle, marginTop: 12 }}
        value={draft}
        onChangeText={(t) => { draftDirtyRef.current = true; setDraftBoth(t); setMsg(null); }}
        placeholder="AIza… paste your Gemini key here"
        placeholderTextColor={p.tm}
        secureTextEntry
        editable={!busy}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {loadPending ? (
        <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, fontWeight: "700", marginTop: 7 }}>
          Loading your saved key from this device — testing/removing is blocked until it loads, so nothing is overwritten blind.
        </Text>
      ) : keyUnknown ? (
        <Text style={{ fontSize: Math.round(11.5 * ts), color: "#DC2626", fontWeight: "700", marginTop: 7 }}>
          ⚠ Key status unknown — your saved key could not be read, so AI features will NOT silently use the shared key.
        </Text>
      ) : savedKey ? (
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
          disabled={busy || loadPending || !online}
          activeOpacity={0.8}
          style={{
            flex: 1, backgroundColor: ACCENT, borderRadius: 12, padding: 13,
            flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7,
            opacity: busy || loadPending || !online ? 0.55 : 1,
          }}
        >
          <Feather name="check-circle" size={16} color="#FFF" />
          <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: "#FFF" }}>
            {busy ? "Testing…" : "Test the key"}
          </Text>
        </TouchableOpacity>
        {savedKey || keyUnknown ? (
          <TouchableOpacity
            onPress={remove}
            disabled={busy || loadPending}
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
