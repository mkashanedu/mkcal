/**
 * BloodProducts — weight-based blood product volumes from Harriet
 * Lane 24e Table 14.15, plus PeadsCal's own general post-bypass
 * reminders. Targets beyond that table are senior / unit-protocol
 * decisions and are not stated as figures here.
 *
 * DECLARATION ORDER: module constants first, helpers next, the exported
 * component last. Do not move the component above anything it references
 * (a past TDZ bug crashed this app).
 */
import React, { useState } from "react";
import { View } from "react-native";
import {
  CBullets,
  CCard,
  CInput,
  CRef,
  CRow,
  CScreenHead,
  CTitle,
} from "@/components/cardiac/CardiacUI";
import { useWeight, useSyncedWeightText } from "@/context/WeightContext";
import { isPlausibleWeightKg, strictNumber } from "@/lib/plausibility";
import { Text } from "react-native";

const ACCENT = "#B91C1C";

function parseWeightKg(raw: string): number {
  const n = strictNumber(raw);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function rangeMl(weightKg: number, lowPerKg: number, highPerKg: number): string {
  return Math.round(weightKg * lowPerKg) + "–" + Math.round(weightKg * highPerKg) + " mL";
}

function plateletText(weightKg: number): string {
  // HL24e Table 14.15: <=30 kg 5-10 mL/kg or 1 equivalent unit (~50 mL)
  // per 5-10 kg; >30 kg 1 apheresis unit (~300 mL). Never ceil(wt/5) units.
  if (weightKg <= 30) {
    return `${Math.round(weightKg * 5)}–${Math.round(weightKg * 10)} mL ≈ ${Math.max(1, Math.ceil(weightKg / 10))}–${Math.max(1, Math.ceil(weightKg / 5))} equiv. units`;
  }
  return "1 apheresis unit (~300 mL)";
}
function cryoText(weightKg: number): string {
  if (weightKg < 5) return "1 unit";
  if (weightKg <= 50) return `${Math.max(1, Math.ceil(weightKg / 10))}–${Math.max(1, Math.ceil(weightKg / 5))} units`;
  return "1–2 pools";
}

export function BloodProducts({ isDark }: { isDark: boolean }) {
  const { weight: ctxWeight, weightConfirmed: ctxWeightConfirmed } = useWeight();
  const [weight, setWeight] = useState<string>(ctxWeightConfirmed ? ctxWeight.toString() : "");
  useSyncedWeightText(setWeight);

  const weightKg = parseWeightKg(weight);
  const weightPlausible = isPlausibleWeightKg(weightKg);

  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color={ACCENT} kicker="TRANSFUSION">
        Post-bypass blood products by weight — volumes per Harriet Lane 24e Table 14.15.
      </CScreenHead>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Patient weight (kg)</CTitle>
        <CInput isDark={isDark} value={weight} onChange={setWeight} placeholder="e.g. 10" />
      </CCard>

      {weight.trim() !== "" && !weightPlausible ? (
        <CCard isDark={isDark}>
          <Text style={{ color: "#DC2626", fontWeight: "700" }}>⚠ Weight outside 0.5–150 kg — re-check the entry; no volumes are calculated.</Text>
        </CCard>
      ) : null}
      {weightPlausible ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark}>Volumes for {weightKg} kg</CTitle>
          <CRow isDark={isDark} label="PRBC (10–15 mL/kg)" value={rangeMl(weightKg, 10, 15)} />
          <CRow isDark={isDark} label="FFP (15 mL/kg, HL)" value={`${Math.round(weightKg * 15)} mL`} />
          <CRow isDark={isDark} label="Platelets (HL: ≤30 kg 5–10 mL/kg; >30 kg 1 apheresis unit)" value={plateletText(weightKg)} />
          <CRow isDark={isDark} label="Cryoprecipitate (HL, by units)" value={cryoText(weightKg)} />
        </CCard>
      ) : null}

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Giving rules (HL24e Table 14.15/14.16)</CTitle>
        <CBullets
          isDark={isDark}
          items={[
            "PRBC max rate 2–4 mL/kg/hr; transfuse within 4 hours of leaving the blood bank. Restrictive threshold generally Hb <7 g/dL in stable patients.",
            "FFP 15 mL/kg — unlikely to have significant effect if INR ≤1.6; give promptly after thawing per blood-bank instruction.",
            "Platelet targets: > 50K for bleeding, > 100K pre-surgery. Equivalent unit ≈50 mL; apheresis unit ≈300 mL — never chart bare 'units' without the product type.",
            "Cryoprecipitate is the product for low fibrinogen (Harriet Lane 24e Table 14.15); the fibrinogen level to aim for after bypass is set by the surgical team — no target figure is stated here, senior / unit protocol confirm.",
            "NO routine premedication (little evidence) — consider antipyretic premedication only for FUTURE transfusions after a febrile reaction.",
          ]}
        />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>After bypass — general reminders</CTitle>
        <CBullets
          isDark={isDark}
          items={[
            "If drain losses are replaced volume-for-volume, recheck haemoglobin at the frequency the senior team sets so dilution is not missed — no interval figure is stated here.",
            "Send clotting tests promptly on arrival and correct abnormalities as the senior team directs.",
            "Citrated blood products lower ionised calcium — monitor it during bleeding and transfusion and correct as directed.",
            "Keep cross-matched blood available while the chest is open and for closure, in the amount the surgical team directs.",
            "Until DiGeorge syndrome is excluded, use irradiated blood products as directed — they can take longer to obtain, so order early.",
          ]}
        />
      </CCard>

      <CRef isDark={isDark}>
        Ref: Harriet Lane 24e Tables 14.15–14.16 (volumes and giving rules) · post-bypass reminders: PeadsCal own general guidance, senior / unit protocol confirm
      </CRef>
    </View>
  );
}
