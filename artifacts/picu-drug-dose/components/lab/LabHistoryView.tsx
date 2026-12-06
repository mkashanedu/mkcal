/**
 * Lab Scan — saved-results history (this device only).
 *
 * Entries are written when a result is confirmed (see LabScanTool). Flags
 * are recomputed live against the current ranges — including custom lab
 * ranges — so an entry always displays the way it would flag today.
 */
import React, { useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { AGE_BANDS, LAB_PANELS, getRange } from "@/constants/labRanges";
import { CCard, CChip, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { FLAG_LABEL, Flag, flagValue } from "@/lib/labInterpret";
import { lt } from "@/lib/labI18n";
import { CustomRanges, LabHistoryEntry, getCustomRange } from "@/lib/labStore";
import { LabCompareView } from "@/components/lab/LabCompareView";

const ACCENT = "#0D9488";
const FLAG_COLORS: Record<Flag, string> = {
  "critical-low": "#DC2626", "critical-high": "#DC2626", low: "#2563EB",
  high: "#D97706", normal: "#16A34A", none: "#64748B",
};

export function LabHistoryView({ isDark, lang, history, customs, onDelete, onClear, onBack }: {
  isDark: boolean;
  lang: import("@/lib/labStore").LabLang;
  history: LabHistoryEntry[];
  customs: CustomRanges;
  onDelete: (id: string) => void;
  onClear: () => void;
  onBack: () => void;
}) {
  const ts = useTs();
  const p = palette(isDark);
  const [confirmClear, setConfirmClear] = useState(false);
  const [query, setQuery] = useState("");
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "week">("all");
  const [compareMode, setCompareMode] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [viewing, setViewing] = useState(false);

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id]; // keep the newest pair
      return [...prev, id];
    });
  };

  if (viewing && selected.length === 2) {
    const ea = history.find((e) => e.id === selected[0]);
    const eb = history.find((e) => e.id === selected[1]);
    if (ea && eb) {
      return (
        <LabCompareView
          isDark={isDark}
          lang={lang}
          a={ea}
          b={eb}
          customs={customs}
          onBack={() => setViewing(false)}
        />
      );
    }
  }

  const q = query.trim().toLowerCase();
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const filtered = history.filter((e) => {
    if (dateFilter === "today" && e.ts < startOfToday) return false;
    if (dateFilter === "week" && e.ts < weekAgo) return false;
    if (q) {
      const panel = LAB_PANELS.find((x) => x.id === e.panelId);
      const hay = `${panel?.title ?? e.panelId} ${e.patientLabel ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const isFiltering = q !== "" || dateFilter !== "all";

  return (
    <View style={{ gap: 12 }}>
      <TouchableOpacity onPress={onBack} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Feather name="arrow-left" size={16} color={ACCENT} />
        <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: ACCENT }}>{lt(lang, "allPanels")}</Text>
      </TouchableOpacity>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>{lt(lang, "historyTitle")} · {history.length} {lt(lang, "entriesWord")}</CTitle>
        <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts) }}>
          {lt(lang, "historyEmpty")}
        </Text>
        <View
          style={{
            flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12,
            backgroundColor: p.inputBg, borderColor: p.border, borderWidth: 1, borderRadius: 10,
            paddingHorizontal: 11,
          }}
        >
          <Feather name="search" size={15} color={p.tm} />
          <TextInput
            style={{ flex: 1, color: p.tp, paddingVertical: 10, fontSize: Math.round(14 * ts), fontWeight: "600" }}
            value={query}
            onChangeText={setQuery}
            placeholder="Search panel or patient label…"
            placeholderTextColor={p.tm}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {query !== "" ? (
            <TouchableOpacity onPress={() => setQuery("")} style={{ padding: 4 }}>
              <Feather name="x" size={15} color={p.tm} />
            </TouchableOpacity>
          ) : null}
        </View>
        <View style={{ flexDirection: "row", gap: 6, marginTop: 10 }}>
          <CChip isDark={isDark} label="All" color={ACCENT} selected={dateFilter === "all"} onPress={() => setDateFilter("all")} />
          <CChip isDark={isDark} label="Today" color={ACCENT} selected={dateFilter === "today"} onPress={() => setDateFilter("today")} />
          <CChip isDark={isDark} label="This week" color={ACCENT} selected={dateFilter === "week"} onPress={() => setDateFilter("week")} />
        </View>
        {isFiltering ? (
          <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginTop: 10 }}>
            {filtered.length} of {history.length} {lt(lang, "entriesWord")} match
          </Text>
        ) : null}
        {history.length >= 2 ? (
          <View style={{ marginTop: 12, gap: 8 }}>
            <TouchableOpacity
              onPress={() => { setCompareMode((m) => !m); setSelected([]); }}
              activeOpacity={0.8}
              style={{
                backgroundColor: compareMode ? ACCENT : p.chipBg, borderColor: compareMode ? ACCENT : p.border,
                borderWidth: 1, borderRadius: 12, padding: 12, flexDirection: "row",
                alignItems: "center", justifyContent: "center", gap: 8,
              }}
            >
              <Feather name="columns" size={16} color={compareMode ? "#FFF" : ACCENT} />
              <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: compareMode ? "#FFF" : p.tp }}>
                {lt(lang, "compareTitle")} · {selected.length}/2
              </Text>
            </TouchableOpacity>
            {compareMode ? (
              <Text style={{ fontSize: Math.round(12 * ts), color: p.tm }}>{lt(lang, "compareHint")}</Text>
            ) : null}
            {compareMode && selected.length === 2 ? (
              <TouchableOpacity
                onPress={() => setViewing(true)}
                activeOpacity={0.8}
                style={{ backgroundColor: ACCENT, borderRadius: 12, padding: 13, alignItems: "center" }}
              >
                <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: "#FFF" }}>{lt(lang, "compareView")}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
      </CCard>

      {isFiltering && filtered.length === 0 ? (
        <CCard isDark={isDark}>
          <Text style={{ fontSize: Math.round(13 * ts), color: p.tm, lineHeight: Math.round(18 * ts) }}>
            No saved results match this search.
          </Text>
        </CCard>
      ) : null}

      {filtered.map((e) => {
        const panel = LAB_PANELS.find((x) => x.id === e.panelId);
        if (!panel) return null;
        const bandLabel = AGE_BANDS.find((b) => b.id === e.band)?.label ?? e.band;
        const selIdx = selected.indexOf(e.id);
        return (
          <CCard key={e.id} isDark={isDark}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
              {compareMode ? (
                <TouchableOpacity
                  onPress={() => toggleSelect(e.id)}
                  activeOpacity={0.8}
                  style={{
                    width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", marginTop: 1,
                    backgroundColor: selIdx >= 0 ? ACCENT : "transparent",
                    borderWidth: selIdx >= 0 ? 0 : 2, borderColor: p.tm,
                  }}
                >
                  {selIdx >= 0 ? (
                    <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "900", color: "#FFF" }}>{selIdx === 0 ? "A" : "B"}</Text>
                  ) : null}
                </TouchableOpacity>
              ) : null}
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: p.tp }}>{panel.title}</Text>
                <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm }}>
                  {new Date(e.ts).toLocaleString()} · {bandLabel}{e.patientLabel ? ` · ${e.patientLabel}` : ""}
                </Text>
              </View>
              <TouchableOpacity onPress={() => onDelete(e.id)} style={{ padding: 6 }}>
                <Feather name="trash-2" size={16} color="#DC2626" />
              </TouchableOpacity>
            </View>
            <View style={{ gap: 4, marginTop: 8 }}>
              {panel.analytes.map((a) => {
                const v = e.values[a.id];
                if (v === undefined || a.kind === "note") return null;
                if (typeof v !== "number") {
                  return (
                    <View key={a.id} style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
                      <Text style={{ flex: 1, fontSize: Math.round(12.5 * ts), color: p.tm }}>{a.name}</Text>
                      <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp }}>{v}</Text>
                    </View>
                  );
                }
                const custom = getCustomRange(customs, panel.id, a.id, e.band);
                const f = flagValue(a, e.band, v, custom ?? getRange(a, e.band));
                return (
                  <View key={a.id} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                    <Text style={{ flex: 1, fontSize: Math.round(12.5 * ts), color: p.tm }}>{a.name}</Text>
                    <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp }}>{v} {a.unit}</Text>
                    {f !== "normal" && f !== "none" ? (
                      <Text style={{ fontSize: Math.round(10.5 * ts), fontWeight: "800", color: FLAG_COLORS[f] }}>{FLAG_LABEL[f]}</Text>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </CCard>
        );
      })}

      {history.length > 0 ? (
        <TouchableOpacity
          onPress={() => (confirmClear ? onClear() : setConfirmClear(true))}
          activeOpacity={0.8}
          style={{ borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 12, padding: 13, alignItems: "center" }}
        >
          <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: "#DC2626" }}>
            {confirmClear ? `${lt(lang, "clearAll")}? — tap again to confirm` : lt(lang, "clearAll")}
          </Text>
        </TouchableOpacity>
      ) : null}

      <CRef isDark={isDark}>
        Stored only on this device (app storage). Deleting the app data or clearing history here removes it permanently.
      </CRef>
    </View>
  );
}
