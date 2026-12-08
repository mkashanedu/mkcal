/**
 * Lab Scan — custom lab range settings.
 *
 * Lets the clinician override any numeric analyte's reference range per age
 * band for their own laboratory. Overrides live on-device only
 * (lib/labStore.ts), are applied in the analyte's PRIMARY unit, are marked
 * "Custom lab range" wherever they take effect, and the published default
 * always remains visible next to them. Reset removes the override.
 */
import React, { useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { AGE_BANDS, AgeBand, LAB_PANELS, LabPanel, getRange } from "@/constants/labRanges";
import { CCard, CChip, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { ByokSettings } from "@/components/ai/ByokSettings";
import { lt } from "@/lib/labI18n";
import { CustomRanges, LabLang, PanelNotes, customKey, getCustomRange } from "@/lib/labStore";

const ACCENT = "#0D9488";

export function LabSettingsView({ isDark, lang, customs, onChange, panelNotes, onChangeNotes, onBack }: {
  isDark: boolean;
  lang: LabLang;
  customs: CustomRanges;
  onChange: (next: CustomRanges) => void;
  panelNotes: PanelNotes;
  onChangeNotes: (next: PanelNotes) => void;
  onBack: () => void;
}) {
  const ts = useTs();
  const p = palette(isDark);
  const [notePanel, setNotePanel] = useState<LabPanel | null>(null);
  const [noteText, setNoteText] = useState("");
  const [noteSaved, setNoteSaved] = useState(false);
  const [panel, setPanel] = useState<LabPanel | null>(null);
  const [analyteId, setAnalyteId] = useState<string | null>(null);
  const [band, setBand] = useState<AgeBand>("child");
  const [low, setLow] = useState("");
  const [high, setHigh] = useState("");
  const [critLow, setCritLow] = useState("");
  const [critHigh, setCritHigh] = useState("");
  const [savedFlash, setSavedFlash] = useState(false);

  const analyte = panel?.analytes.find((a) => a.id === analyteId) ?? null;
  const def = analyte && panel ? getRange(analyte, band) : null;
  const existing = analyte && panel ? getCustomRange(customs, panel.id, analyte.id, band) : null;

  const selectAnalyte = (pid: LabPanel, aid: string, b: AgeBand) => {
    const a = pid.analytes.find((x) => x.id === aid);
    if (!a) return;
    const cur = getCustomRange(customs, pid.id, aid, b) ?? getRange(a, b);
    setLow(cur ? String(cur.low) : "");
    setHigh(cur ? String(cur.high) : "");
    setCritLow(cur?.critLow !== undefined ? String(cur.critLow) : "");
    setCritHigh(cur?.critHigh !== undefined ? String(cur.critHigh) : "");
  };

  const save = () => {
    if (!panel || !analyte) return;
    const lo = parseFloat(low), hi = parseFloat(high);
    if (Number.isNaN(lo) || Number.isNaN(hi) || hi <= lo) return;
    const cl = parseFloat(critLow), ch = parseFloat(critHigh);
    const next: CustomRanges = JSON.parse(JSON.stringify(customs));
    const key = customKey(panel.id, analyte.id);
    next[key] = {
      ...(next[key] ?? {}),
      [band]: {
        low: lo,
        high: hi,
        critLow: Number.isNaN(cl) ? undefined : cl,
        critHigh: Number.isNaN(ch) ? undefined : ch,
      },
    };
    onChange(next);
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1500);
  };

  const reset = () => {
    if (!panel || !analyte) return;
    const next: CustomRanges = JSON.parse(JSON.stringify(customs));
    const key = customKey(panel.id, analyte.id);
    if (next[key]) {
      delete next[key][band];
      if (Object.keys(next[key]).length === 0) delete next[key];
    }
    onChange(next);
    // refill the fields from the published default (props `customs` is stale here)
    const d = getRange(analyte, band);
    setLow(d ? String(d.low) : "");
    setHigh(d ? String(d.high) : "");
    setCritLow(d?.critLow !== undefined ? String(d.critLow) : "");
    setCritHigh(d?.critHigh !== undefined ? String(d.critHigh) : "");
  };

  const inputStyle = {
    flex: 1, color: p.tp, backgroundColor: p.inputBg, borderColor: p.border, borderWidth: 1, borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 10, fontSize: Math.round(15 * ts), fontWeight: "600" as const,
  };

  return (
    <View style={{ gap: 12 }}>
      <TouchableOpacity onPress={onBack} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Feather name="arrow-left" size={16} color={ACCENT} />
        <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: ACCENT }}>{lt(lang, "allPanels")}</Text>
      </TouchableOpacity>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>{lt(lang, "settingsTitle")}</CTitle>
        <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts) }}>
          {lt(lang, "settingsIntro")}
        </Text>
      </CCard>

      <ByokSettings isDark={isDark} />

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>1 · Panel</CTitle>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {LAB_PANELS.map((x) => (
            <CChip
              key={x.id}
              isDark={isDark}
              label={x.title.split("—")[0].trim()}
              color={ACCENT}
              selected={panel?.id === x.id}
              onPress={() => { setPanel(x); setAnalyteId(null); }}
            />
          ))}
        </View>
        {panel ? (
          <>
            <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp, marginTop: 14, marginBottom: 6 }}>
              2 · Analyte
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {panel.analytes.filter((a) => a.kind === "numeric").map((a) => {
                const hasCustom = !!customs[customKey(panel.id, a.id)];
                return (
                  <CChip
                    key={a.id}
                    isDark={isDark}
                    label={a.name + (hasCustom ? " •" : "")}
                    color={ACCENT}
                    selected={analyteId === a.id}
                    onPress={() => { setAnalyteId(a.id); selectAnalyte(panel, a.id, band); }}
                  />
                );
              })}
            </View>
          </>
        ) : null}
        {analyte && panel ? (
          <>
            <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp, marginTop: 14, marginBottom: 6 }}>
              3 · {lt(lang, "ageBand")}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {AGE_BANDS.map((b) => (
                <CChip
                  key={b.id}
                  isDark={isDark}
                  label={b.label}
                  color={ACCENT}
                  selected={band === b.id}
                  onPress={() => { setBand(b.id); selectAnalyte(panel, analyte.id, b.id); }}
                />
              ))}
            </View>

            <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginTop: 14, lineHeight: Math.round(18 * ts) }}>
              {lt(lang, "defaultWord")}: {def ? `${def.low}–${def.high} ${analyte.unit}` : lt(lang, "refPending")}
              {existing ? ` · ${lt(lang, "customRange")}: ${existing.low}–${existing.high} ${analyte.unit}` : ""}
            </Text>

            <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
              <TextInput style={inputStyle} value={low} onChangeText={setLow} keyboardType="decimal-pad" placeholder={`Low (${analyte.unit})`} placeholderTextColor={p.tm} />
              <TextInput style={inputStyle} value={high} onChangeText={setHigh} keyboardType="decimal-pad" placeholder={`High (${analyte.unit})`} placeholderTextColor={p.tm} />
            </View>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
              <TextInput style={inputStyle} value={critLow} onChangeText={setCritLow} keyboardType="decimal-pad" placeholder="Critical low (optional)" placeholderTextColor={p.tm} />
              <TextInput style={inputStyle} value={critHigh} onChangeText={setCritHigh} keyboardType="decimal-pad" placeholder="Critical high (optional)" placeholderTextColor={p.tm} />
            </View>

            <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
              <TouchableOpacity onPress={save} activeOpacity={0.8} style={{ flex: 1, backgroundColor: ACCENT, borderRadius: 12, padding: 13, alignItems: "center" }}>
                <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: "#FFF" }}>
                  {savedFlash ? lt(lang, "saved") : lt(lang, "save")}
                </Text>
              </TouchableOpacity>
              {existing ? (
                <TouchableOpacity onPress={reset} activeOpacity={0.8} style={{ flex: 1, borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 12, padding: 13, alignItems: "center" }}>
                  <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: "#DC2626" }}>{lt(lang, "resetDefault")}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </>
        ) : null}
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color="#D97706">📝 {lt(lang, "panelNotesTitle")}</CTitle>
        <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts), marginBottom: 10 }}>
          {lt(lang, "panelNotesIntro")}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {LAB_PANELS.map((x) => (
            <CChip
              key={x.id}
              isDark={isDark}
              label={x.title.split("—")[0].trim() + (panelNotes[x.id]?.trim() ? " •" : "")}
              color="#D97706"
              selected={notePanel?.id === x.id}
              onPress={() => { setNotePanel(x); setNoteText(panelNotes[x.id] ?? ""); setNoteSaved(false); }}
            />
          ))}
        </View>
        {notePanel ? (
          <>
            <TextInput
              style={{
                color: p.tp, backgroundColor: p.inputBg, borderColor: p.border, borderWidth: 1, borderRadius: 10,
                paddingHorizontal: 12, paddingVertical: 11, fontSize: Math.round(14 * ts), marginTop: 12,
                minHeight: 64, textAlignVertical: "top",
              }}
              value={noteText}
              onChangeText={(t) => { setNoteText(t); setNoteSaved(false); }}
              placeholder={lt(lang, "notePlaceholder")}
              placeholderTextColor={p.tm}
              multiline
            />
            <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
              <TouchableOpacity
                onPress={() => {
                  const next: PanelNotes = { ...panelNotes };
                  if (noteText.trim()) next[notePanel.id] = noteText.trim();
                  else delete next[notePanel.id];
                  onChangeNotes(next);
                  setNoteSaved(true);
                  setTimeout(() => setNoteSaved(false), 1500);
                }}
                activeOpacity={0.8}
                style={{ flex: 1, backgroundColor: ACCENT, borderRadius: 12, padding: 13, alignItems: "center" }}
              >
                <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: "#FFF" }}>
                  {noteSaved ? lt(lang, "saved") : lt(lang, "save")}
                </Text>
              </TouchableOpacity>
              {panelNotes[notePanel.id]?.trim() ? (
                <TouchableOpacity
                  onPress={() => { const next: PanelNotes = { ...panelNotes }; delete next[notePanel.id]; onChangeNotes(next); setNoteText(""); }}
                  activeOpacity={0.8}
                  style={{ flex: 1, borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 12, padding: 13, alignItems: "center" }}
                >
                  <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: "#DC2626" }}>{lt(lang, "clearNote")}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </>
        ) : null}
      </CCard>

      <CRef isDark={isDark}>
        Custom ranges are in the analyte's primary unit and apply to flags in the confirm grid, results, trends and
        history. Published reference: see each panel's citation in the tool.
      </CRef>
    </View>
  );
}
