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
import { strictNumber } from "@/lib/plausibility";
import { usePatientChangeReset } from "@/context/WeightContext";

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
  // No prefilled "normal": nothing is scored until the clinician picks
  // this child's descriptors (S-7 principle).
  const [bandKey, setBandKey] = useState<string | null>(null);
  const [behaviour, setBehaviour] = useState<number | null>(null);
  const [cvDescriptor, setCvDescriptor] = useState<number | null>(null);
  const [hrText, setHrText] = useState("");
  const [rrText, setRrText] = useState("");
  const [effort, setEffort] = useState<PewsEffort | null>(null); // work of breathing never pre-selected "none"
  const [grunting, setGrunting] = useState<boolean | null>(null);
  const [o2Score, setO2Score] = useState<number | null>(null);
  // Extras never default to absent (reaudit2-2 M3): null = not assessed,
  // and the score is incomplete until both are answered yes/no.
  const [nebulisers, setNebulisers] = useState<boolean | null>(null);
  const [vomiting, setVomiting] = useState<boolean | null>(null);
  usePatientChangeReset(() => { // census: PEWS assessment never carries (M1)
    setBandKey(null); setBehaviour(null); setCvDescriptor(null);
    setHrText(""); setRrText(""); setEffort(null); setGrunting(null);
    setO2Score(null); setNebulisers(null); setVomiting(null);
  });

  const band = PEWS_AGE_BANDS.find((b) => b.key === bandKey) ?? null; // no default age band (age-default census: 2-6 yr was silently assumed internally)
  const hrValid = hrText.trim() !== "" && Number.isFinite(strictNumber(hrText)) && strictNumber(hrText) >= 10 && strictNumber(hrText) <= 320;
  const rrValid = rrText.trim() !== "" && Number.isFinite(strictNumber(rrText)) && strictNumber(rrText) >= 0 && strictNumber(rrText) <= 120;
  // A total without HR/RR/work-of-breathing silently under-scores —
  // it is not shown as the PEWS score until all are entered.
  const inputsComplete = bandKey !== null && behaviour !== null && cvDescriptor !== null && o2Score !== null && hrValid && rrValid && effort !== null && grunting !== null && nebulisers !== null && vomiting !== null;
  const hr = strictNumber(hrText);
  const rr = strictNumber(rrText);

  const result = useMemo(
    () =>
      band === null ? null : scorePews({
        band,
        behaviour: behaviour ?? 0,
        cvDescriptor: cvDescriptor ?? 0,
        hr: hrValid ? hr : undefined,
        rr: rrValid ? rr : undefined,
        effort,
        grunting,
        o2Score: o2Score ?? 0,
        nebulisersQ15: nebulisers,
        persistentVomiting: vomiting,
      }),
    [band, behaviour, cvDescriptor, hr, rr, effort, grunting, o2Score, nebulisers, vomiting],
  );

  // Lib completeness counts too (reaudit3-2 W3): contradictory inputs
  // (e.g. RR well below the age limit with no work of breathing) are
  // incomplete in the lib and must not render as a green score here.
  const complete = inputsComplete && result !== null && result.complete;
  const bandColor = result !== null ? BAND_COLORS[result.band] : "#6B7280";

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
          {band ? `Normal for age: HR ${band.hrLow}–${band.hrHigh} · RR ${band.rrLow}–${band.rrHigh} (APLS upper-limit variant — may under-score vs original Brighton)` : "Select the age band for this child first."}
        </Text>

        <SectionLabel isDark={isDark}>BEHAVIOUR</SectionLabel>
        <View style={{ gap: 6 }}>
          {PEWS_BEHAVIOUR_OPTIONS.map((o) => (
            <OptionRow key={o.score} isDark={isDark} label={`${o.score} — ${o.label}`} selected={behaviour === o.score} onPress={() => setBehaviour(o.score)} />
          ))}
        </View>

        <SectionLabel isDark={isDark}>CARDIOVASCULAR — colour / capillary refill</SectionLabel>
        <View style={{ gap: 6 }}>
          {PEWS_CV_OPTIONS.map((o) => (
            <OptionRow key={o.score} isDark={isDark} label={`${o.score} — ${o.label}`} selected={cvDescriptor === o.score} onPress={() => setCvDescriptor(o.score)} />
          ))}
        </View>
        <View style={{ marginTop: 10 }}>
          <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginBottom: 5 }}>Heart rate (bpm) — type it and the rate points are added automatically</Text>
          <CInput isDark={isDark} value={hrText} onChange={setHrText} placeholder={band ? `Normal ${band.hrLow}–${band.hrHigh}` : "Select age band first"} />
        </View>

        <SectionLabel isDark={isDark}>RESPIRATORY</SectionLabel>
        <View>
          <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginBottom: 5 }}>Respiratory rate (/min)</Text>
          <CInput isDark={isDark} value={rrText} onChange={setRrText} placeholder={band ? `Normal ${band.rrLow}–${band.rrHigh}` : "Select age band first"} />
        </View>
        <SectionLabel isDark={isDark}>Work of breathing</SectionLabel>
        <View style={{ gap: 6 }}>
          {PEWS_EFFORT_OPTIONS.map((o) => (
            <OptionRow key={o.key} isDark={isDark} label={o.label} selected={effort === o.key} onPress={() => setEffort(o.key)} />
          ))}
          <OptionRow isDark={isDark} label={grunting === null ? "Grunting — not assessed (tap = yes, tap again = no)" : grunting ? "Grunting — yes" : "Grunting — no"} selected={grunting === true} onPress={() => setGrunting((g) => (g === null ? true : !g))} />
        </View>
        <SectionLabel isDark={isDark}>OXYGEN</SectionLabel>
        <View style={{ gap: 6 }}>
          {PEWS_O2_OPTIONS.map((o) => (
            <OptionRow key={o.score} isDark={isDark} label={`${o.score} — ${o.label}`} selected={o2Score === o.score} onPress={() => setO2Score(o.score)} />
          ))}
        </View>

        <SectionLabel isDark={isDark}>EXTRA (+2 each — assess both; tap = yes, tap again = no)</SectionLabel>
        <View style={{ gap: 6 }}>
          <OptionRow isDark={isDark} label={nebulisers === null ? "Nebulisers every 15 min (+2) — not assessed" : nebulisers ? "Nebulisers every 15 min (+2) — yes" : "Nebulisers every 15 min — no"} selected={nebulisers === true} onPress={() => setNebulisers((v) => (v === null ? true : !v))} />
          <OptionRow isDark={isDark} label={vomiting === null ? "Persistent vomiting after surgery (+2) — not assessed" : vomiting ? "Persistent vomiting after surgery (+2) — yes" : "Persistent vomiting after surgery — no"} selected={vomiting === true} onPress={() => setVomiting((v) => (v === null ? true : !v))} />
        </View>
      </CCard>

      <View style={{ backgroundColor: complete ? bandColor : "#6B7280", borderRadius: 14, padding: 16 }}>
        <Text style={{ fontSize: Math.round(22 * ts), fontWeight: "900", color: "#FFF" }}>
          {complete && result ? `PEWS Score: ${result.total} / 13` : "Incomplete — select age band, behaviour, cardiovascular, oxygen, work of breathing, grunting and both +2 extras, and enter HR + RR to score"}
        </Text>
        {complete && result && (
          <Text style={{ fontSize: Math.round(13 * ts), color: "#FFF", marginTop: 4 }}>
            {`Behaviour ${result.behaviour} · Cardiovascular ${result.cardiovascular} · Respiratory ${result.respiratory}${result.extras ? ` · Extra +${result.extras}` : ""}`}
          </Text>
        )}
        {(result?.warnings ?? []).map((w) => (
          <Text key={w} style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: "#FFF", marginTop: 8, lineHeight: Math.round(19 * ts) }}>
            {`⚠ ${w}`}
          </Text>
        ))}
        {(complete && result ? result.actions : []).map((a) => (
          <Text key={a} style={{ fontSize: Math.round(13.5 * ts), fontWeight: "700", color: "#FFF", marginTop: 8, lineHeight: Math.round(19 * ts) }}>
            {`• ${a}`}
          </Text>
        ))}
      </View>

      <CRef isDark={isDark}>{PEWS_REFERENCE} — your own unit's policy always takes precedence.</CRef>
    </View>
  );
}
