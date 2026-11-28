/**
 * BloodProducts — weight-based post-bypass blood product volumes from
 * the app's existing Pediatric Transfusion protocol, plus post-bypass
 * points from the ICU Cardiac Information Folder.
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
import { useWeight } from "@/context/WeightContext";

const ACCENT = "#B91C1C";

function parseWeightKg(raw: string): number {
  const n = parseFloat(raw);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function rangeMl(weightKg: number, lowPerKg: number, highPerKg: number): string {
  return Math.round(weightKg * lowPerKg) + "–" + Math.round(weightKg * highPerKg) + " mL";
}

function plateletUnits(weightKg: number): number {
  return Math.ceil(weightKg / 5);
}

export function BloodProducts({ isDark }: { isDark: boolean }) {
  const { weight: ctxWeight } = useWeight();
  const [weight, setWeight] = useState<string>(ctxWeight > 0 ? ctxWeight.toString() : "");

  const weightKg = parseWeightKg(weight);
  const units = weightKg > 0 ? plateletUnits(weightKg) : 0;

  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color={ACCENT} kicker="TRANSFUSION">
        Post-bypass blood products by weight — volumes from the PeadsCal transfusion protocol (Harriet Lane 24e · Nelson 22e).
      </CScreenHead>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Patient weight (kg)</CTitle>
        <CInput isDark={isDark} value={weight} onChange={setWeight} placeholder="e.g. 10" />
      </CCard>

      {weightKg > 0 ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark}>Volumes for {weightKg} kg</CTitle>
          <CRow isDark={isDark} label="PRBC (10–15 mL/kg)" value={rangeMl(weightKg, 10, 15)} />
          <CRow isDark={isDark} label="FFP (10–15 mL/kg)" value={rangeMl(weightKg, 10, 15)} />
          <CRow
            isDark={isDark}
            label="Platelets (1 unit / 5 kg)"
            value={units + " unit" + (units > 1 ? "s" : "")}
          />
          <CRow isDark={isDark} label="Cryoprecipitate (5–10 mL/kg)" value={rangeMl(weightKg, 5, 10)} />
        </CCard>
      ) : null}

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Giving rules (existing protocol)</CTitle>
        <CBullets
          isDark={isDark}
          items={[
            "PRBC over 3–4 hours (max 5 mL/kg/hr in a haemodynamically stable patient).",
            "FFP within 30 minutes of thawing — for INR > 1.5 with active bleeding.",
            "Platelet targets: > 50K for bleeding, > 100K pre-surgery.",
            "Cryoprecipitate for fibrinogen < 100 mg/dL or DIC with bleeding.",
            "Pre-medicate with paracetamol ± chlorphenamine to prevent reactions.",
          ]}
        />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>After bypass — folder points</CTitle>
        <CBullets
          isDark={isDark}
          items={[
            "If drain losses are replaced mL-for-mL, check haemoglobin at least every 6 hours to avoid haemodilution.",
            "Send a clotting screen as soon as possible on return and correct any abnormal clotting.",
            "Ionised calcium falls with citrated blood products — monitor frequently and correct during bleeding/transfusion.",
            "Keep 1 unit of cross-matched blood available in the laboratory while the chest is open and for chest closure.",
            "If DiGeorge syndrome is not excluded, give IRRADIATED blood only — it takes longer to obtain.",
          ]}
        />
      </CCard>

      <CRef isDark={isDark}>
        Ref: Harriet Lane 24e · Nelson 22e (transfusion volumes, via the PeadsCal Pediatric Transfusion protocol) · ICU Cardiac Information Folder (post-bypass points)
      </CRef>
    </View>
  );
}
