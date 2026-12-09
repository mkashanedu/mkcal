/**
 * PEWS — the standard published Brighton score, implemented from the
 * chart's own descriptors and tables (lib/pews.ts): behaviour,
 * cardiovascular (colour / capillary refill + heart-rate points) and
 * respiratory (rate points + work of breathing + oxygen requirement),
 * with +2 for nebulisers every 15 minutes and +2 for persistent
 * vomiting after surgery. Replaces the old free-number approximation.
 */
import React, { useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";

import { CCard, CChip, CInput, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import {
  PEWS_AGE_BANDS, PEWS_BEHAVIOUR_OPTIONS, PEWS_CV_OPTIONS, PEWS_EFFORT_OPTIONS,
  PEWS_O2_OPTIONS, PEWS_REFERENCE, scorePews, type PewsEffort,
} from "@/lib/pews";

const ACCENT = "#DC2626";
const BAND_COLORS = { green: "#16A34A", amber: "#D97706", red: "#DC2626" } as const;

function OptionRow({
  isDark, label, selected, onPress,
}: { isDark: boolean; label: string; selected: boolean; onPress: () => void }) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      style={{
        borderRadius: 10, borderWidth: 1.5, paddingVertical: 9, paddingHorizontal: 12,
        backgroundColor: selected ? ACCENT : p.chipBg,
        borderColor: selected ? ACCENT : p.border,
      }}
    >
      <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: selected ? "#FFF" : p.tp }}>{label}</Text>
    </TouchableOpacity>
  );
}

function SectionLabel({ isDark, children }: { isDark: boolean; children: string }) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: p.tm, marginTop: 12, marginBottom: 6 }}>
      {children}
    </Text>
  );
}

export function PewsTool({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const [bandKey, setBandKey] = useState("2-6");
  const [behaviour, setBehaviour] = useState(0);
  const [cvDescriptor, setCvDescriptor] = useState(0);
  const [hrText, setHrText] = useState("");
  const [rrText, setRrText] = useState("");
  const [effort, setEffort] = useState<PewsEffort>("none");
  const [grunting, setGrunting] = useState(false);
  const [o2Score, setO2Score] = useState(0);
  const [nebulisers, setNebulisers] = useState(false);
  const [vomiting, setVomiting] = useState(false);

  const band = PEWS_AGE_BANDS.find((b) => b.key === bandKey) ?? PEWS_AGE_BANDS[2];
  const hr = parseFloat(hrText);
  const rr = parseFloat(rrText);

  const result = useMemo(
    () =>
      scorePews({
        band,
        behaviour,
        cvDescriptor,
        hr: Number.isFinite(hr) && hr > 0 ? hr : undefined,
        rr: Number.isFinite(rr) && rr > 0 ? rr : undefined,
        effort,
        grunting,
        o2Score,
        nebulisersQ15: nebulisers,
        persistentVomiting: vomiting,
      }),
    [band, behaviour, cvDescriptor, hr, rr, effort, grunting, o2Score, nebulisers, vomiting],
  );

  const bandColor = BAND_COLORS[result.band];

  return (
    <View style={{ gap: 12 }}>
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Age band</CTitle>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {PEWS_AGE_BANDS.map((b) => (
            <CChip key={b.key} isDark={isDark} label={b.label} color={ACCENT} selected={bandKey === b.key} onPress={() => setBandKey(b.key)} />
          ))}
        </View>
        <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginTop: 8 }}>
          {`Is age ke normal: HR ${band.hrLow}–${band.hrHigh} · RR ${band.rrLow}–${band.rrHigh} (APLS)`}
        </Text>

        <SectionLabel isDark={isDark}>BEHAVIOUR</SectionLabel>
        <View style={{ gap: 6 }}>
          {PEWS_BEHAVIOUR_OPTIONS.map((o) => (
            <OptionRow key={o.score} isDark={isDark} label={`${o.score} — ${o.label}`} selected={behaviour === o.score} onPress={() => setBehaviour(o.score)} />
          ))}
        </View>

        <SectionLabel isDark={isDark}>CARDIOVASCULAR — rang / capillary refill</SectionLabel>
        <View style={{ gap: 6 }}>
          {PEWS_CV_OPTIONS.map((o) => (
            <OptionRow key={o.score} isDark={isDark} label={`${o.score} — ${o.label}`} selected={cvDescriptor === o.score} onPress={() => setCvDescriptor(o.score)} />
          ))}
        </View>
        <View style={{ marginTop: 10 }}>
          <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginBottom: 5 }}>Heart rate (bpm) — type it and the rate points are added automatically</Text>
          <CInput isDark={isDark} value={hrText} onChange={setHrText} placeholder={`Normal ${band.hrLow}–${band.hrHigh}`} />
        </View>

        <SectionLabel isDark={isDark}>RESPIRATORY</SectionLabel>
        <View>
          <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginBottom: 5 }}>Respiratory rate (/min)</Text>
          <CInput isDark={isDark} value={rrText} onChange={setRrText} placeholder={`Normal ${band.rrLow}–${band.rrHigh}`} />
        </View>
        <SectionLabel isDark={isDark}>Mehnat-e-nafas (work of breathing)</SectionLabel>
        <View style={{ gap: 6 }}>
          {PEWS_EFFORT_OPTIONS.map((o) => (
            <OptionRow key={o.key} isDark={isDark} label={o.label} selected={effort === o.key} onPress={() => setEffort(o.key)} />
          ))}
          <OptionRow isDark={isDark} label={grunting ? "Grunting — yes" : "Grunting — no"} selected={grunting} onPress={() => setGrunting((g) => !g)} />
        </View>
        <SectionLabel isDark={isDark}>OXYGEN</SectionLabel>
        <View style={{ gap: 6 }}>
          {PEWS_O2_OPTIONS.map((o) => (
            <OptionRow key={o.score} isDark={isDark} label={`${o.score} — ${o.label}`} selected={o2Score === o.score} onPress={() => setO2Score(o.score)} />
          ))}
        </View>

        <SectionLabel isDark={isDark}>EXTRA (+2 each)</SectionLabel>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <CChip isDark={isDark} label="Nebuliser har 15 min (+2)" color={ACCENT} selected={nebulisers} onPress={() => setNebulisers((v) => !v)} />
          <CChip isDark={isDark} label="Surgery ke baad musalsal ulti (+2)" color={ACCENT} selected={vomiting} onPress={() => setVomiting((v) => !v)} />
        </View>
      </CCard>

      <View style={{ backgroundColor: bandColor, borderRadius: 14, padding: 16 }}>
        <Text style={{ fontSize: Math.round(22 * ts), fontWeight: "900", color: "#FFF" }}>
          {`PEWS Score: ${result.total} / 13`}
        </Text>
        <Text style={{ fontSize: Math.round(13 * ts), color: "#FFF", marginTop: 4 }}>
          {`Behaviour ${result.behaviour} · Cardiovascular ${result.cardiovascular} · Respiratory ${result.respiratory}${result.extras ? ` · Extra +${result.extras}` : ""}`}
        </Text>
        {result.actions.map((a) => (
          <Text key={a} style={{ fontSize: Math.round(13.5 * ts), fontWeight: "700", color: "#FFF", marginTop: 8, lineHeight: Math.round(19 * ts) }}>
            {`• ${a}`}
          </Text>
        ))}
      </View>

      <CRef isDark={isDark}>{PEWS_REFERENCE} — your own unit's policy always takes precedence.</CRef>
    </View>
  );
}
