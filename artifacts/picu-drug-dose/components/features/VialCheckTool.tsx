/**
 * Vial Photo Check — photograph a vial / ampoule / syringe label; the
 * server reads the drug name + concentration (ai.js "vial" task, same
 * key handling and model rotation as Lab Scan, in-memory only).
 *
 * Safety shape: the reading is shown in editable fields and NOTHING is
 * accepted until the nurse presses Confirm. Only then does the app
 * compare it against its own formulary / infusion data
 * (lib/vialCompare.ts) and say "match" or "farq he — label dobara
 * dekhein". If the photo cannot be read (offline, quota, bad key), the
 * same screen works by hand: type the name + concentration and compare.
 * The check shares the daily free scan quota with Lab Scan — the
 * screen says so.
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
          const maxDim = 1024;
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

export function VialCheckTool({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const [photo, setPhoto] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [nameText, setNameText] = useState("");
  const [concText, setConcText] = useState("");
  const [verdict, setVerdict] = useState<VialVerdict | null>(null);

  const readPhoto = async (dataUrl: string) => {
    setPhoto(dataUrl);
    setVerdict(null);
    setBusy(true);
    setNotice("Label parha ja raha he…");
    const res = await callAiVial(dataUrl);
    setBusy(false);
    if (res.status === "ok") {
      setNameText(res.drugName ?? "");
      setConcText(res.concentrationText ?? "");
      setNotice(
        res.drugName
          ? "Ye parha gaya he — ghalti ho to neeche theek kar lein, phir Confirm dabayein."
          : "Label saaf nahi parha gaya — naam aur concentration khud likh kar check karein.",
      );
    } else if (res.status === "quota") {
      setNotice("Aaj ka muft AI quota khatam ho gaya he — naam aur concentration khud likh kar check karein, muqabla app ke data se hi hoga.");
    } else if (res.status === "bad-key") {
      setNotice("Settings me di gayi apni Gemini key theek nahi lagi — key theek karein, ya naam aur concentration khud likh kar check karein.");
    } else {
      setNotice("Photo nahi parhi gayi (internet?) — naam aur concentration khud likh kar check karein.");
    }
  };

  const pickNative = async (camera: boolean) => {
    try {
      if (camera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setNotice("Camera ki ijazat nahi mili — gallery se photo chunein ya naam khud likhein.");
          return;
        }
      }
      const res = camera
        ? await ImagePicker.launchCameraAsync({ base64: true, quality: 0.6 })
        : await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.6 });
      const asset = !res.canceled ? res.assets?.[0] : undefined;
      if (asset?.base64) {
        void readPhoto(`data:${asset.mimeType || "image/jpeg"};base64,${asset.base64}`);
      }
    } catch {
      setNotice("Photo nahi li gayi — dobara try karein ya naam khud likhein.");
    }
  };

  const confirmCompare = () => {
    const name = nameText.trim();
    if (!name) {
      setNotice("Pehle drug ka naam likhein ya photo se parhwayein.");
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
          Ye check Lab Scan ke sath roz ka muft AI quota share karta he. Photo sirf parhne ke liye jati he — kahin save nahi hoti.
        </Text>
      </View>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Vial / ampoule ki photo</CTitle>
        {photo ? (
          <Image source={{ uri: photo }} style={{ width: "100%", height: 220, borderRadius: 10, marginBottom: 10 }} resizeMode="contain" />
        ) : null}
        {Platform.OS === "web" ? (
          <TouchableOpacity
            onPress={() => pickPhotoWeb((d) => { void readPhoto(d); })}
            disabled={busy}
            activeOpacity={0.8}
            style={{ backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, opacity: busy ? 0.6 : 1 }}
          >
            <Feather name="camera" size={16} color="#FFF" />
            <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Photo chunein / lein</Text>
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
        {notice ? (
          <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginTop: 10, lineHeight: Math.round(18 * ts) }}>{notice}</Text>
        ) : null}
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Parha gaya — confirm karein</CTitle>
        <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginBottom: 5 }}>Drug ka naam</Text>
        <CInput isDark={isDark} value={nameText} onChange={(t) => { setNameText(t); setVerdict(null); }} placeholder="e.g. Adrenaline" />
        <View style={{ height: 10 }} />
        <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginBottom: 5 }}>Concentration (label par jese likhi he)</Text>
        <CInput isDark={isDark} value={concText} onChange={(t) => { setConcText(t); setVerdict(null); }} placeholder="e.g. 1 mg/mL" />
        <TouchableOpacity
          onPress={confirmCompare}
          activeOpacity={0.8}
          style={{ backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 13, alignItems: "center", marginTop: 14 }}
        >
          <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Confirm — muqabla karein</Text>
        </TouchableOpacity>
        <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginTop: 8 }}>
          Bina confirm kiye kuch qabool nahi hota — aakhri faisla hamesha label dekh kar aap ka he.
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
            {verdict.kind === "match" ? "✓ Match" : "✗ Farq he — label dobara dekhein"}
          </Text>
          {verdict.kind === "mismatch" && (
            <Text style={{ fontSize: Math.round(13 * ts), color: "#FFF", marginTop: 6, lineHeight: Math.round(19 * ts) }}>{verdict.reason}</Text>
          )}
          {verdict.known && (
            <View style={{ marginTop: 8 }}>
              <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: "#FFF" }}>
                {`App ko ${verdict.known.drugName} ki ye shaklein maloom hein:`}
              </Text>
              {verdict.known.knownText.map((k) => (
                <Text key={k} style={{ fontSize: Math.round(12.5 * ts), color: "#FFF", marginTop: 3 }}>{`• ${k}`}</Text>
              ))}
            </View>
          )}
        </View>
      )}

      <CRef isDark={isDark}>Muqabla app ke apne formulary aur infusion data se hota he · Harriet Lane 24e</CRef>
    </View>
  );
}
