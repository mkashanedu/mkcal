/**
 * Data Backup — export / import of the on-device data (saved patient
 * profiles + Lab Scan history) as one JSON file (lib/backup.ts).
 *
 * Export is created on the device and leaves only through the user's
 * own share sheet / file download; import reads a file or pasted text
 * the user supplies and validates it strictly before changing anything.
 * Nothing is uploaded anywhere.
 */
import React, { useState } from "react";
import { Platform, Share, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { CCard, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { useWeight } from "@/context/WeightContext";
import { BACKUP_WARNING, buildBackup, parseBackup, serializeBackup, type BackupLabEntry } from "@/lib/backup";
import { loadHistory, replaceHistory, type LabHistoryEntry } from "@/lib/labStore";

const ACCENT = "#64748B";
const PROFILES_KEY = "picu_profiles_v1";

/** Web: pick a .json file and hand its text back. Mirrors the Lab Scan photo picker. */
function pickBackupFile(onText: (text: string) => void): boolean {
  if (Platform.OS !== "web" || typeof document === "undefined") return false;
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json,application/json";
  input.onchange = () => {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") onText(reader.result);
    };
    reader.readAsText(file);
  };
  input.click();
  return true;
}

export function BackupTool({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const { reloadProfiles } = useWeight();
  const [pasteText, setPasteText] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const doExport = async () => {
    setBusy(true);
    setMessage("");
    try {
      const rawProfiles = await AsyncStorage.getItem(PROFILES_KEY);
      const profiles = rawProfiles ? JSON.parse(rawProfiles) : [];
      const history = await loadHistory();
      const text = serializeBackup(
        buildBackup(
          Array.isArray(profiles) ? profiles : [],
          history as unknown as BackupLabEntry[],
          new Date().toISOString(),
        ),
      );
      if (Platform.OS === "web" && typeof document !== "undefined") {
        const blob = new Blob([text], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "peadscal-backup.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        setMessage("Backup file download ho gayi ✓");
      } else {
        await Share.share({ message: text, title: "PeadsCal Backup" });
        setMessage("Backup tayyar he — share sheet se jahan chahen save kar lein.");
      }
    } catch {
      setMessage("Backup nahi ban saka — dobara try karein.");
    } finally {
      setBusy(false);
    }
  };

  const doImport = async (text: string) => {
    const parsed = parseBackup(text);
    if (!parsed.ok) {
      setMessage(parsed.error);
      return;
    }
    setBusy(true);
    try {
      await AsyncStorage.setItem(PROFILES_KEY, JSON.stringify(parsed.profiles));
      await replaceHistory(parsed.labHistory as unknown as LabHistoryEntry[]);
      reloadProfiles();
      setMessage(
        `Backup restore ho gaya ✓ — ${parsed.profiles.length} patient profiles aur ${parsed.labHistory.length} lab records wapas aa gaye.`,
      );
      setPasteText("");
    } catch {
      setMessage("Restore ke doran masla aaya — dobara try karein.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: 12 }}>
      <View style={{ backgroundColor: "#F59E0B22", borderColor: "#F59E0B", borderWidth: 1, borderRadius: 12, padding: 12 }}>
        <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: isDark ? "#FCD34D" : "#92400E", lineHeight: Math.round(19 * ts) }}>
          {BACKUP_WARNING}
        </Text>
      </View>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Export — backup banayein</CTitle>
        <Text style={{ fontSize: Math.round(13 * ts), color: p.tm, lineHeight: Math.round(19 * ts), marginBottom: 12 }}>
          Saved patient profiles aur Lab Scan history ek JSON file me ajayegi. File sirf is device par banti he — kahin upload nahi hoti.
        </Text>
        <TouchableOpacity
          onPress={doExport}
          disabled={busy}
          activeOpacity={0.8}
          style={{ backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, opacity: busy ? 0.6 : 1 }}
        >
          <Feather name="download" size={16} color="#FFF" />
          <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Backup Export karein</Text>
        </TouchableOpacity>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Import — backup wapas layein</CTitle>
        <Text style={{ fontSize: Math.round(13 * ts), color: p.tm, lineHeight: Math.round(19 * ts), marginBottom: 10 }}>
          Import maujooda profiles aur lab history ko backup wali se badal dega. File pehle mukammal check hoti he — ghalat file se kuch change nahi hota.
        </Text>
        {Platform.OS === "web" && (
          <TouchableOpacity
            onPress={() => pickBackupFile((t) => { void doImport(t); })}
            activeOpacity={0.8}
            style={{ borderColor: p.border, borderWidth: 1.5, borderRadius: 12, paddingVertical: 12, alignItems: "center", marginBottom: 10 }}
          >
            <Text style={{ color: p.tp, fontWeight: "800", fontSize: Math.round(13.5 * ts) }}>Backup file chunein</Text>
          </TouchableOpacity>
        )}
        <TextInput
          value={pasteText}
          onChangeText={setPasteText}
          placeholder="Ya backup file ka text yahan paste karein…"
          placeholderTextColor={p.tm}
          multiline
          style={{
            minHeight: 90, textAlignVertical: "top", color: p.tp, backgroundColor: p.inputBg,
            borderColor: p.border, borderWidth: 1, borderRadius: 10, padding: 12,
            fontSize: Math.round(12.5 * ts),
          }}
        />
        <TouchableOpacity
          onPress={() => { void doImport(pasteText); }}
          disabled={busy || !pasteText.trim()}
          activeOpacity={0.8}
          style={{ backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 13, alignItems: "center", marginTop: 10, opacity: busy || !pasteText.trim() ? 0.5 : 1 }}
        >
          <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Import karein</Text>
        </TouchableOpacity>
      </CCard>

      {message ? (
        <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: p.tp, textAlign: "center", lineHeight: Math.round(19 * ts) }}>
          {message}
        </Text>
      ) : null}

      <CRef isDark={isDark}>Backup sirf is device aur aap ki apni file ke darmiyan hota he — koi server darmiyan me nahi.</CRef>
    </View>
  );
}
