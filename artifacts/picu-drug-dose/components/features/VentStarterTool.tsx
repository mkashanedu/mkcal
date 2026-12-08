/**
 * Vent Starter Card — suggested initial ventilator settings from a
 * weight + age band. Every number is traceable to the sources the app
 * already cites (lib/ventStarter.ts): tidal volume 6–8 mL/kg and PEEP
 * start 5 cmH2O from the Ventilator & ABG module (Harriet Lane 24e ·
 * PALICC 2023), and the module's own printed age-based RR guide.
 */
import React, { useState } from "react";
import { Text, View } from "react-native";

import { CCard, CChip, CInput, CRef, CRow, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { useWeight } from "@/context/WeightContext";
import {
  VENT_BANDS, VENT_DEAD_SPACE_NOTE, VENT_DISCLAIMER, VENT_REFERENCE,
  ventBandForAge, ventStarter,
} from "@/lib/ventStarter";

const ACCENT = "#2563EB";

export function VentStarterTool({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const { weight, age, ageUnit, ageConfirmed } = useWeight();
  const [weightText, setWeightText] = useState(weight > 0 ? String(weight) : "");
  const ageYears = ageConfirmed ? (ageUnit === "months" ? age / 12 : age) : 2;
  const [bandKey, setBandKey] = useState(() => ventBandForAge(ageYears).key);

  const weightKg = parseFloat(weightText) || 0;
  const result = ventStarter(weightKg, bandKey);

  return (
    <View style={{ gap: 12 }}>
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Weight aur age band</CTitle>
        <CInput isDark={isDark} value={weightText} onChange={setWeightText} placeholder="Weight (kg)" />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
          {VENT_BANDS.map((b) => (
            <CChip key={b.key} isDark={isDark} label={b.label} color={ACCENT} selected={bandKey === b.key} onPress={() => setBandKey(b.key)} />
          ))}
        </View>
      </CCard>

      {result ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color={ACCENT}>Shuruaati settings — normal lungs</CTitle>
          <CRow isDark={isDark} label="Tidal volume (6–8 mL/kg)" value={`${result.vtLowMl}–${result.vtHighMl} mL`} />
          <CRow isDark={isDark} label={`Rate guide (${result.band.label})`} value={`${result.rateLow}–${result.rateHigh} /min`} />
          <CRow isDark={isDark} label="PEEP start" value={`${result.peepStart} cmH₂O`} />
          <CRow isDark={isDark} label="I:E" value={result.ieRatio} />
          <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts), marginTop: 10 }}>
            {VENT_DEAD_SPACE_NOTE}
          </Text>
        </CCard>
      ) : (
        <CCard isDark={isDark}>
          <Text style={{ fontSize: Math.round(13 * ts), color: p.tm }}>Weight likhne par shuruaati settings yahan nazar aayengi.</Text>
        </CCard>
      )}

      <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: "#F59E0B" }}>{VENT_DISCLAIMER}</Text>
      <CRef isDark={isDark}>{VENT_REFERENCE}</CRef>
    </View>
  );
}
