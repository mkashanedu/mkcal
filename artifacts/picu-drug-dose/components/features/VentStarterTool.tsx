/**
 * Vent Starter Card — suggested initial ventilator settings from a
 * weight + age band. Every number is traceable to the sources the app
 * already cites (lib/ventStarter.ts): tidal volume 6–8 mL/kg and PEEP
 * start 5 cmH2O from the Ventilator & ABG module (Harriet Lane 24e ·
 * PALICC 2023), and the module's own printed age-based RR guide.
 */
import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { CCard, CChip, CInput, CRef, CRow, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { useWeight, useSyncedWeightText, usePatientChangeReset } from "@/context/WeightContext";
import { isPlausibleWeightKg, strictNumber } from "@/lib/plausibility";
import {
  VENT_BANDS, VENT_DEAD_SPACE_NOTE, VENT_DISCLAIMER, VENT_REFERENCE,
  ventBandForAge, ventStarter,
} from "@/lib/ventStarter";

const ACCENT = "#2563EB";

export function VentStarterTool({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const { weight, weightConfirmed, age, ageConfirmed } = useWeight();
  const [weightText, setWeightText] = useState(weightConfirmed ? String(weight) : "");
  useSyncedWeightText(setWeightText);
  // Band from CONFIRMED age incl. newborn age 0 -> neonate (M2: the
  // old `age > 0 ? age : 2` put confirmed newborns AND unknown age in
  // the 1-5 yr band). Unknown age = NO band until clinician picks one.
  const [manualBandKey, setManualBandKey] = useState<string | null>(null);
  useEffect(() => { setManualBandKey(null); }, [age, ageConfirmed]); // profile switch re-derives
  usePatientChangeReset(() => setManualBandKey(null)); // M1: manual band never survives a patient switch, even age-unknown to age-unknown
  const bandKey = manualBandKey ?? (ageConfirmed ? ventBandForAge(age).key : null);

  const weightKg = strictNumber(weightText);
  const weightImplausible = weightText.trim() !== "" && !isPlausibleWeightKg(weightKg);
  const result = bandKey ? ventStarter(weightKg, bandKey) : null;

  return (
    <View style={{ gap: 12 }}>
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Weight and age band</CTitle>
        <CInput isDark={isDark} value={weightText} onChange={setWeightText} placeholder="Weight (kg)" />
        {weightImplausible && (
          <Text style={{ color: "#B91C1C", fontWeight: "700", fontSize: Math.round(12.5 * ts), marginTop: 8 }} accessibilityRole="alert">
            Weight "{weightText}" kg is outside 0.5–150 kg — no settings are calculated from it.
          </Text>
        )}
        {!ageConfirmed && !manualBandKey && (
          <Text style={{ color: "#D97706", fontWeight: "700", fontSize: Math.round(12.5 * ts), marginTop: 8 }}>
            Patient age is not set — select the age band explicitly; none is assumed.
          </Text>
        )}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
          {VENT_BANDS.map((b) => (
            <CChip key={b.key} isDark={isDark} label={b.label} color={ACCENT} selected={bandKey === b.key} onPress={() => setManualBandKey(b.key)} />
          ))}
        </View>
      </CCard>

      {result ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color={ACCENT}>Starting settings — normal lungs</CTitle>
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
          <Text style={{ fontSize: Math.round(13 * ts), color: p.tm }}>{bandKey ? "Enter a plausible weight (0.5–150 kg) to see starting settings." : "Select an age band (or set the patient age) and enter a weight to see starting settings."}</Text>
        </CCard>
      )}

      <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: "#F59E0B" }}>{VENT_DISCLAIMER}</Text>
      <CRef isDark={isDark}>{VENT_REFERENCE}</CRef>
    </View>
  );
}
