/**
 * Syringe Timer — "how long will this syringe last" at the current
 * pump rate. Pure maths (lib/syringeTimer.ts) over the app's infusion
 * data: pick the drug + prepared concentration, enter the dose, and
 * the rate comes from the same engine as the Infusion Calculator.
 *
 * It is an in-app estimate only — no alarm is set and nothing runs in
 * the background; the screen says so in plain words.
 */
import React, { useEffect, useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";

import { CCard, CChip, CInput, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { INFUSION_DRUGS, calculateInfusionRate, computeRecipe, formatRate } from "@/constants/infusions";
import { useWeight, useSyncedWeightText, usePatientChangeReset } from "@/context/WeightContext";
import { formatClock, formatDuration, syringeStatus } from "@/lib/syringeTimer";
import { isPlausibleWeightKg, strictNumber } from "@/lib/plausibility";

const ACCENT = "#0891B2";
const SYRINGE_SIZES = [20, 50];

export function SyringeTimerTool({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const { weight, weightConfirmed } = useWeight();
  const [query, setQuery] = useState("");
  const [drugId, setDrugId] = useState<string>("");
  const [concIdx, setConcIdx] = useState(0);
  const [doseText, setDoseText] = useState("");
  const [weightText, setWeightText] = useState(weightConfirmed ? String(weight) : "");
  useSyncedWeightText(setWeightText);
  const [syringeMl, setSyringeMl] = useState(50);
  const [infusedText, setInfusedText] = useState("0");
  // Census (loop10-2 M3): drug/dose/infused belong to the previous
  // patient; remaining-time must never recompute for the next child.
  usePatientChangeReset(() => {
    setQuery(""); setDrugId(""); setConcIdx(0); setDoseText("");
    setSyringeMl(50); setInfusedText("0");
  });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 20_000);
    return () => clearInterval(t);
  }, []);

  const drug = INFUSION_DRUGS.find((d) => d.id === drugId) ?? null;
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? INFUSION_DRUGS.filter((d) => d.name.toLowerCase().includes(q)) : INFUSION_DRUGS;
    return list.slice(0, 10);
  }, [query]);

  const weightKg = strictNumber(weightText) || 0;
  const dose = parseFloat(doseText) || 0;
  const infusedMl = parseFloat(infusedText) || 0;

  const recipe = drug && isPlausibleWeightKg(weightKg) ? computeRecipe(drug, concIdx, weightKg, syringeMl) : null;
  const rate =
    drug && recipe && dose > 0
      ? calculateInfusionRate(dose, drug.primaryUnit, weightKg, recipe.finalConc_per_mL)
      : 0;
  const status =
    rate > 0
      ? syringeStatus({ totalVolumeMl: syringeMl, infusedMl, rateMlPerHr: rate, nowMs: now })
      : null;

  return (
    <View style={{ gap: 12 }}>
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Choose the drug</CTitle>
        <CInput isDark={isDark} value={query} onChange={setQuery} placeholder="Type the drug name…" keyboard="default" />
        <View style={{ marginTop: 10, gap: 6 }}>
          {matches.map((d) => (
            <TouchableOpacity
              key={d.id}
              onPress={() => { setDrugId(d.id); setConcIdx(0); }}
              activeOpacity={0.75}
              style={{
                borderRadius: 10, borderWidth: 1.5, paddingVertical: 9, paddingHorizontal: 12,
                backgroundColor: drugId === d.id ? ACCENT : p.chipBg,
                borderColor: drugId === d.id ? ACCENT : p.border,
              }}
            >
              <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "700", color: drugId === d.id ? "#FFF" : p.tp }}>{d.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </CCard>

      {drug && (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color={ACCENT}>Preparation and dose</CTitle>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {drug.standardConcentrations.map((c, i) => (
              <CChip key={i} isDark={isDark} label={c.label} color={ACCENT} selected={concIdx === i} onPress={() => setConcIdx(i)} />
            ))}
          </View>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginBottom: 5 }}>Weight (kg)</Text>
              <CInput isDark={isDark} value={weightText} onChange={setWeightText} placeholder="kg" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginBottom: 5 }}>{`Dose (${drug.primaryUnit})`}</Text>
              <CInput isDark={isDark} value={doseText} onChange={setDoseText} placeholder={String(drug.typicalDose ?? drug.minDose)} />
            </View>
          </View>
          {rate > 0 && (
            <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: ACCENT, marginTop: 12 }}>
              {`Pump rate: ${formatRate(rate)}`}
            </Text>
          )}
        </CCard>
      )}

      {drug && (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color={ACCENT}>Syringe</CTitle>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {SYRINGE_SIZES.map((s) => (
              <CChip key={s} isDark={isDark} label={`${s} mL`} color={ACCENT} selected={syringeMl === s} onPress={() => setSyringeMl(s)} />
            ))}
          </View>
          <View style={{ marginTop: 12 }}>
            <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginBottom: 5 }}>How many mL have already run?</Text>
            <CInput isDark={isDark} value={infusedText} onChange={setInfusedText} placeholder="0" />
          </View>
          {status ? (
            <View style={{ marginTop: 14, gap: 4 }}>
              <Text style={{ fontSize: Math.round(15 * ts), fontWeight: "800", color: p.tp }}>
                {`Remaining: ${Math.round(status.remainingMl * 10) / 10} mL`}
              </Text>
              <Text style={{ fontSize: Math.round(15 * ts), fontWeight: "800", color: p.tp }}>
                {`Time left: ${formatDuration(status.hoursLeft)}`}
              </Text>
              <Text style={{ fontSize: Math.round(15 * ts), fontWeight: "800", color: ACCENT }}>
                {`Syringe finishes (estimated): ${formatClock(status.finishMs)}`}
              </Text>
              {status.overRun && (
                <Text style={{ fontSize: Math.round(12.5 * ts), color: "#DC2626", fontWeight: "700" }}>
                  The mL already run exceed the syringe size — please re-check the numbers.
                </Text>
              )}
            </View>
          ) : (
            <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginTop: 12 }}>
              Enter the dose and the remaining time will show here.
            </Text>
          )}
        </CCard>
      )}

      <CRef isDark={isDark}>
        This is only an in-app estimate — no alarm will sound when the app is closed. Always re-check the actual rate and the syringe on the pump.
      </CRef>
    </View>
  );
}
