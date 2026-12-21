/**
 * Vial Photo Check — photograph a vial / ampoule / syringe label; the
 * server reads the drug name + concentration (ai.js "vial" task, same
 * key handling and model rotation as Lab Scan, in-memory only).
 *
 * Safety shape: the reading is shown in editable fields and NOTHING is
 * accepted until the nurse presses Confirm. Only then does the app
 * compare it against its own formulary / infusion data
 * (lib/vialCompare.ts). If the photo cannot be read (offline, quota,
 * bad key), the same screen works by hand: type the name +
 * concentration and compare. The check shares the daily free scan
 * quota with Lab Scan — the screen says so.
 *
 * v14 reading improvements (Kashan's report: the concentration "60" was
 * read but the drug name came back empty):
 *  - Prompt v2 also returns `allText` (every legible word on the
 *    label). When the name field is empty, the label text is matched
 *    LOCALLY against the app's drug list and a suggested name is
 *    pre-filled — clearly labelled as a suggestion; the nurse still
 *    confirms before any comparison.
 *  - If the first pass reads a concentration but no name, ONE
 *    automatic name-focused second pass runs before falling back.
 *  - The web photo cap rose from 1024px to 1600px — small name print
 *    is the first thing lost to downscaling.
 */
import React, { useState } from "react";
import { Image, Platform, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

import { CCard, CInput, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { DRUGS } from "@/constants/allDrugs";
import { INFUSION_DRUGS } from "@/constants/infusions";
import { callAiVial } from "@/lib/aiClient";
import { matchesDrugQuery } from "@/lib/search";
import { compareVial, knownInfoForDrug, type VialVerdict } from "@/lib/vialCompare";

const ACCENT = "#D97706";

/** Web photo pick → downscaled JPEG data URL (mirrors the Lab Scan picker pattern). */
function pickPhotoWeb(onPhoto: (dataUrl: string) => void): boolean {
  if (Platform.OS !== "web" || typeof document === "undefined") return false;
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.setAttribute("capture", "environment");
  input.onchange = () => {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === "string" ? reader.result : "";
      if (!raw) return;
      const img = new window.Image();
      img.onload = () => {
        try {
          const maxDim = 1600;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          if (!ctx) { onPhoto(raw); return; }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          onPhoto(canvas.toDataURL("image/jpeg", 0.85));
        } catch {
          onPhoto(raw);
        }
      };
      img.onerror = () => onPhoto(raw);
      img.src = raw;
    };
    reader.readAsDataURL(file);
  };
  input.click();
  return true;
}

const normName = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

/**
 * Suggest a drug name from the label's full text (allText) by matching
 * against the app's own drug list. Prefers an exact name/generic
 * appearing in the label text (longest match wins, so "Sodium
 * bicarbonate" beats "Sodium"); falls back to the tolerant matcher.
 * Returns the drug's display name or null. This is a SUGGESTION for
 * the nurse to confirm — never an accepted reading.
 */
function suggestNameFromLabelText(allText: string): string | null {
  const hay = normName(allText);
  if (hay.length < 3) return null;
  let best: { name: string; len: number } | null = null;
  for (const d of DRUGS) {
    for (const cand of [d.name, d.genericName ?? ""]) {
      const n = normName(cand);
      if (n.length >= 4 && hay.includes(n) && (!best || n.length > best.len)) {
        best = { name: d.name, len: n.length };
      }
    }
  }
  if (best) return best.name;
  for (const d of DRUGS) {
    if (matchesDrugQuery([allText], d.name)) return d.name;
  }
  return null;
}

export function VialCheckTool({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const [photo, setPhoto] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [nameText, setNameText] = useState("");
  const [concText, setConcText] = useState("");
  const [suggested, setSuggested] = useState(false);
  const [verdict, setVerdict] = useState<VialVerdict | null>(null);
  const [awaitingSend, setAwaitingSend] = useState(false);

  // J5 consent: picking a photo NEVER sends it. It is shown back first;
  // only the explicit Send tap below uploads it.
  const stagePhoto = (dataUrl: string) => {
    setPhoto(dataUrl);
    setVerdict(null);
    setAwaitingSend(true);
    setNotice("Check the photo: only the vial or ampoule label should be in the frame — no patient name, MR number, chart or wristband. Nothing has been sent yet.");
  };

  const readPhoto = async (dataUrl: string) => {
    setAwaitingSend(false);
    setPhoto(dataUrl);
    setVerdict(null);
    setSuggested(false);
    setBusy(true);
    setNotice("Reading the label…");
    let res = await callAiVial(dataUrl);
    // Name-focused second pass: concentration read but name missed.
    if (res.status === "ok" && !res.drugName && res.concentrationText) {
      setNotice("Concentration read — looking again for the medicine name…");
      const second = await callAiVial(dataUrl, "name");
      if (second.status === "ok") {
        res = {
          ...second,
          concentrationText: second.concentrationText || res.concentrationText,
          allText: second.allText || res.allText,
        };
      }
    }
    setBusy(false);
    if (res.status === "ok") {
      setConcText(res.concentrationText ?? "");
      if (res.drugName) {
        setNameText(res.drugName);
        setNotice("This is what was read — correct anything that is wrong below, then press Confirm.");
      } else {
        const suggestion = res.allText ? suggestNameFromLabelText(res.allText) : null;
        if (suggestion) {
          setNameText(suggestion);
          setSuggested(true);
          setNotice(
            `The name print was not clear. From the label text, the app suggests: ${suggestion}. ` +
            "Check it carefully against the vial — correct it if it is wrong, then press Confirm.",
          );
        } else {
          setNameText("");
          setNotice("The label could not be read clearly — take a closer, straighter photo of the name, or type the name and concentration yourself and check.");
        }
      }
    } else if (res.status === "quota") {
      setNotice("The shared AI limit is finished for now — type the name and concentration yourself; the comparison still runs against the app's own data.");
    } else if (res.status === "bad-key") {
      setNotice("Your own Gemini key in Settings does not seem right — fix the key, or type the name and concentration yourself and check.");
    } else {
      setNotice("The photo could not be read (internet?) — type the name and concentration yourself and check.");
    }
  };

  const pickNative = async (camera: boolean) => {
    try {
      if (camera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setNotice("Camera permission was not given — pick a photo from the gallery or type the name yourself.");
          return;
        }
      }
      const res = camera
        ? await ImagePicker.launchCameraAsync({ base64: true, quality: 0.6 })
        : await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.6 });
      const asset = !res.canceled ? res.assets?.[0] : undefined;
      if (asset?.base64) {
        stagePhoto(`data:${asset.mimeType || "image/jpeg"};base64,${asset.base64}`);
      }
    } catch {
      setNotice("The photo could not be taken — try again or type the name yourself.");
    }
  };

  const confirmCompare = () => {
    const name = nameText.trim();
    if (!name) {
      setNotice("First type the drug name, or read it from a photo.");
      return;
    }
    const n = normName(name);
    const formularyDrug =
      DRUGS.find((d) => normName(d.name) === n || normName(d.genericName ?? "") === n) ??
      DRUGS.find((d) => matchesDrugQuery([d.name, d.genericName ?? ""], name));
    const infusionDrug =
      INFUSION_DRUGS.find((d) => normName(d.name) === n || normName(d.name).includes(n) || n.includes(normName(d.name)));
    const known = knownInfoForDrug(formularyDrug, infusionDrug);
    setVerdict(compareVial(concText.trim(), known));
  };

  return (
    <View style={{ gap: 12 }}>
      <View style={{ backgroundColor: "#D9770622", borderColor: ACCENT, borderWidth: 1, borderRadius: 12, padding: 12 }}>
        <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: isDark ? "#FCD34D" : "#92400E", lineHeight: Math.round(18 * ts) }}>
          This check shares the shared AI limit with Lab Scan. A photo is sent only when you tap Send below: it goes over HTTPS to the app server (Netlify, which does not store it) and then to Google Gemini to be read, sometimes twice for a name re-read. Google handles it under its own terms for the tier of the key in use: on an unpaid/free Gemini tier Google says submitted content may be used to improve its products, may be read by human reviewers, and sensitive, confidential or personal information should not be submitted. Keep patient identifiers out of the frame, or type the label by hand — that sends nothing.
        </Text>
      </View>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Photo of the vial / ampoule</CTitle>
        {photo ? (
          <Image source={{ uri: photo }} style={{ width: "100%", height: 220, borderRadius: 10, marginBottom: 10 }} resizeMode="contain" />
        ) : null}
        {Platform.OS === "web" ? (
          <TouchableOpacity
            onPress={() => pickPhotoWeb((d) => { stagePhoto(d); })}
            disabled={busy}
            activeOpacity={0.8}
            style={{ backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, opacity: busy ? 0.6 : 1 }}
          >
            <Feather name="camera" size={16} color="#FFF" />
            <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Choose / take a photo</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TouchableOpacity
              onPress={() => { void pickNative(true); }}
              disabled={busy}
              activeOpacity={0.8}
              style={{ flex: 1, backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, opacity: busy ? 0.6 : 1 }}
            >
              <Feather name="camera" size={16} color="#FFF" />
              <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Camera</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => { void pickNative(false); }}
              disabled={busy}
              activeOpacity={0.8}
              style={{ flex: 1, borderColor: p.border, borderWidth: 1.5, borderRadius: 12, paddingVertical: 13, alignItems: "center", opacity: busy ? 0.6 : 1 }}
            >
              <Text style={{ color: p.tp, fontWeight: "800", fontSize: Math.round(14 * ts) }}>Gallery</Text>
            </TouchableOpacity>
          </View>
        )}
        {awaitingSend && photo ? (
          <TouchableOpacity
            onPress={() => { void readPhoto(photo); }}
            disabled={busy}
            activeOpacity={0.8}
            style={{ backgroundColor: "#DC2626", borderRadius: 12, paddingVertical: 13, alignItems: "center", marginTop: 10, opacity: busy ? 0.6 : 1 }}
          >
            <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Send this photo to be read</Text>
          </TouchableOpacity>
        ) : null}
        {notice ? (
          <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginTop: 10, lineHeight: Math.round(18 * ts) }}>{notice}</Text>
        ) : null}
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>What was read — confirm it</CTitle>
        <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginBottom: 5 }}>
          Drug name{suggested ? " (suggested from the label text — verify it)" : ""}
        </Text>
        <CInput isDark={isDark} value={nameText} onChange={(t) => { setNameText(t); setSuggested(false); setVerdict(null); }} placeholder="e.g. Adrenaline" keyboard="default" />
        <View style={{ height: 10 }} />
        <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginBottom: 5 }}>Concentration (exactly as printed on the label)</Text>
        <CInput isDark={isDark} value={concText} onChange={(t) => { setConcText(t); setVerdict(null); }} placeholder="e.g. 1 mg/mL" keyboard="default" />
        <TouchableOpacity
          onPress={confirmCompare}
          activeOpacity={0.8}
          style={{ backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 13, alignItems: "center", marginTop: 14 }}
        >
          <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Confirm — compare</Text>
        </TouchableOpacity>
        <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginTop: 8 }}>
          Nothing is accepted without your confirmation — the final decision is always yours, looking at the label.
        </Text>
      </CCard>

      {verdict && (
        <View
          style={{
            backgroundColor: verdict.kind === "match" ? "#16A34A" : "#DC2626",
            borderRadius: 14, padding: 16,
          }}
        >
          <Text style={{ fontSize: Math.round(17 * ts), fontWeight: "900", color: "#FFF" }}>
            {verdict.kind === "match" ? "✓ Match" : "✗ Does not match — look at the label again"}
          </Text>
          {verdict.kind === "mismatch" && (
            <Text style={{ fontSize: Math.round(13 * ts), color: "#FFF", marginTop: 6, lineHeight: Math.round(19 * ts) }}>{verdict.reason}</Text>
          )}
          {verdict.known && (
            <View style={{ marginTop: 8 }}>
              <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: "#FFF" }}>
                {`The app knows these forms of ${verdict.known.drugName}:`}
              </Text>
              {verdict.known.knownText.map((k) => (
                <Text key={k} style={{ fontSize: Math.round(12.5 * ts), color: "#FFF", marginTop: 3 }}>{`• ${k}`}</Text>
              ))}
            </View>
          )}
        </View>
      )}

      <CRef isDark={isDark}>The comparison runs against the app's own formulary and infusion data · Harriet Lane 24e</CRef>
    </View>
  );
}
