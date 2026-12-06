/**
 * Lab Scan — two saved reports side-by-side.
 *
 * Picked from History (any 2 entries — same panel at two times, or two
 * different panels from the same draw). Flags are recomputed live with
 * each entry's own age band and the current custom ranges, exactly like
 * the history list. When the pair TOGETHER contains Na⁺, Cl⁻ and HCO₃⁻,
 * a combined anion gap is computed (lib/labCalc.ts) with the formula
 * shown and the source report of every input labelled — values are never
 * averaged or silently mixed.
 */
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { AGE_BANDS, LAB_PANELS } from "@/constants/labRanges";
import { CCard, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { FLAG_LABEL, Flag, flagValue } from "@/lib/labInterpret";
import { combinedAnionGap } from "@/lib/labCalc";
import { lt } from "@/lib/labI18n";
import { CustomRanges, LabHistoryEntry, getCustomRange } from "@/lib/labStore";
import { getRange } from "@/constants/labRanges";

const ACCENT = "#0D9488";
const FLAG_COLORS: Record<Flag, string> = {
  "critical-low": "#DC2626", "critical-high": "#DC2626", low: "#2563EB",
  high: "#D97706", normal: "#16A34A", none: "#64748B",
};

export function LabCompareView({ isDark, lang, a, b, customs, onBack }: {
  isDark: boolean;
  lang: import("@/lib/labStore").LabLang;
  a: LabHistoryEntry;
  b: LabHistoryEntry;
  customs: CustomRanges;
  onBack: () => void;
}) {
  const ts = useTs();
  const p = palette(isDark);
  const pa = LAB_PANELS.find((x) => x.id === a.panelId);
  const pb = LAB_PANELS.find((x) => x.id === b.panelId);
  if (!pa || !pb) return null;

  const flagFor = (entry: LabHistoryEntry, panelId: string, analyteId: string): Flag | null => {
    const panel = LAB_PANELS.find((x) => x.id === panelId);
    const an = panel?.analytes.find((x) => x.id === analyteId);
    const v = entry.values[analyteId];
    if (!an || an.kind !== "numeric" || typeof v !== "number") return null;
    const custom = getCustomRange(customs, panelId, analyteId, entry.band);
    return flagValue(an, entry.band, v, custom ?? getRange(an, entry.band));
  };

  // Union of analytes: A's panel order first, then anything only B has.
  const seen = new Set<string>();
  const rows: { id: string; name: string; unit: string }[] = [];
  for (const an of [...pa.analytes, ...pb.analytes]) {
    if (an.kind === "note" || seen.has(an.id)) continue;
    seen.add(an.id);
    if (a.values[an.id] === undefined && b.values[an.id] === undefined) continue;
    rows.push({ id: an.id, name: an.name, unit: an.unit });
  }

  const ag = combinedAnionGap(a.values, b.values);
  const bandOf = (e: LabHistoryEntry) => AGE_BANDS.find((x) => x.id === e.band)?.label ?? e.band;
  const cell = (entry: LabHistoryEntry, panelId: string, id: string, unit: string) => {
    const v = entry.values[id];
    if (v === undefined) return <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm }}>—</Text>;
    const f = flagFor(entry, panelId, id);
    return (
      <View style={{ alignItems: "flex-end", gap: 1 }}>
        <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp }}>
          {typeof v === "number" ? `${v} ${unit}` : v}
        </Text>
        {f && f !== "normal" && f !== "none" ? (
          <Text style={{ fontSize: Math.round(9.5 * ts), fontWeight: "800", color: FLAG_COLORS[f] }}>{FLAG_LABEL[f]}</Text>
        ) : null}
      </View>
    );
  };

  return (
    <View style={{ gap: 12 }}>
      <TouchableOpacity onPress={onBack} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Feather name="arrow-left" size={16} color={ACCENT} />
        <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: ACCENT }}>{lt(lang, "historyTitle")}</Text>
      </TouchableOpacity>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>{lt(lang, "compareTitle")}</CTitle>
        <View style={{ flexDirection: "row", gap: 10, marginTop: 4 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: ACCENT }}>A · {pa.title}</Text>
            <Text style={{ fontSize: Math.round(11 * ts), color: p.tm }}>
              {new Date(a.ts).toLocaleString()} · {bandOf(a)}{a.patientLabel ? ` · ${a.patientLabel}` : ""}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: "#7C3AED" }}>B · {pb.title}</Text>
            <Text style={{ fontSize: Math.round(11 * ts), color: p.tm }}>
              {new Date(b.ts).toLocaleString()} · {bandOf(b)}{b.patientLabel ? ` · ${b.patientLabel}` : ""}
            </Text>
          </View>
        </View>
      </CCard>

      <CCard isDark={isDark}>
        <View style={{ flexDirection: "row", gap: 10, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: p.border }}>
          <Text style={{ flex: 1.4, fontSize: Math.round(11.5 * ts), fontWeight: "800", color: p.tm }}>Analyte</Text>
          <Text style={{ flex: 1, fontSize: Math.round(11.5 * ts), fontWeight: "800", color: ACCENT, textAlign: "right" }}>A</Text>
          <Text style={{ flex: 1, fontSize: Math.round(11.5 * ts), fontWeight: "800", color: "#7C3AED", textAlign: "right" }}>B</Text>
        </View>
        <View style={{ gap: 7, marginTop: 8 }}>
          {rows.map((r) => (
            <View key={r.id} style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}>
              <Text style={{ flex: 1.4, fontSize: Math.round(12.5 * ts), color: p.tm }}>{r.name}</Text>
              <View style={{ flex: 1, alignItems: "flex-end" }}>{cell(a, pa.id, r.id, r.unit)}</View>
              <View style={{ flex: 1, alignItems: "flex-end" }}>{cell(b, pb.id, r.id, r.unit)}</View>
            </View>
          ))}
        </View>
      </CCard>

      {ag ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color={ACCENT}>{lt(lang, "combinedAg")}</CTitle>
          <Text style={{ fontSize: Math.round(20 * ts), fontWeight: "900", color: p.tp }}>
            AG = {ag.ag} mmol/L
          </Text>
          <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginTop: 4, lineHeight: Math.round(18 * ts) }}>
            AG = Na⁺ − (Cl⁻ + HCO₃⁻) = {ag.na} − ({ag.cl} + {ag.hco3}) · Usual range ≈ 8–16 mmol/L (without K⁺).
          </Text>
          <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginTop: 4, lineHeight: Math.round(17 * ts) }}>
            Inputs: Na⁺ from report {ag.sources.na} · Cl⁻ from report {ag.sources.cl} · HCO₃⁻ from report {ag.sources.hco3}.
            Each value is taken from one report only — never averaged. Best used when both reports are from the
            same blood draw.
          </Text>
        </CCard>
      ) : null}

      <CRef isDark={isDark}>
        Decision support only — flags use each report's own age band and the current reference ranges.
      </CRef>
    </View>
  );
}
