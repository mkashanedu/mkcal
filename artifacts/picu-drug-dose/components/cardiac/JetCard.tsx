/**
 * Junctional Ectopic Tachycardia (JET) — post-op arrhythmia protocol card.
 *
 * Guideline-folder content is drawn from the ICU Cardiac Information
 * Folder sections named in the reference line. Drug / pacing steps in the
 * "Established post-op practice" card are labelled as such and point to
 * the PeadsCal drug formulary for doses — no formulary dose is restated
 * here.
 *
 * DECLARATION ORDER: module data constants first, exported component last.
 * Do not move the component above the constants it references.
 */
import React from "react";
import { View } from "react-native";
import {
  CBox,
  CBullets,
  CCard,
  CRef,
  CScreenHead,
  CTitle,
} from "@/components/cardiac/CardiacUI";

const JET_COLOR = "#DC2626";

const RECOGNISE_ITEMS: string[] = [
  "Narrow-complex tachycardia with loss of AV synchrony after cardiac surgery.",
  "Ventriculo-atrial dissociation / AV dissociation on ECG.",
  "Rate typically faster than sinus, with haemodynamic compromise — falling BP and rising filling pressures.",
  "Take a 12-lead / atrial ECG if in doubt. (Folder: baseline rhythm strip on return from theatre; low threshold for a 12-lead ECG.)",
];

const FIRST_STEPS_ITEMS: string[] = [
  "Run off a baseline rhythm strip on return from theatre and file it in the chart for comparison.",
  "Check electrolytes — K, Mg, Ca — and keep them within target range.",
  "Cool the child to 35 degrees — this may be needed for a couple of days until the oedema settles and the JET resolves.",
  "If cooling, the child MUST be paralysed to prevent shivering — shivering raises metabolic rate and negates the cooling.",
  "Ensure adequate sedation and analgesia.",
  "Minimise fever — regular paracetamol.",
];

const ESTABLISHED_PRACTICE_ITEMS: string[] = [
  "Reduce catecholamine infusions where haemodynamics allow — JET is catecholamine-sensitive.",
  "Correct potassium and magnesium aggressively. (Magnesium is also used to keep serum Mg > 1.0 mmol/L in the folder's pulmonary hypertension care.)",
  "Amiodarone is the usual first-line drug — dose from the PeadsCal drug formulary (search \"Amiodarone\").",
  "Overdrive suppression / AV-sequential pacing via the epicardial pacing wires can restore AV synchrony and control rate.",
  "Alternatives (esmolol, procainamide) and refractory cases (consider ECMO) are consultant decisions.",
];

export function JetCard({ isDark }: { isDark: boolean }) {
  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color={JET_COLOR} kicker="POST-OP ARRHYTHMIA">
        Junctional Ectopic Tachycardia (JET) — commonest after VSD, TOF, CAVSD and truncus repairs (sutures near the conduction tissue).
      </CScreenHead>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Recognise</CTitle>
        <CBullets isDark={isDark} items={RECOGNISE_ITEMS} color={JET_COLOR} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>First steps — from the unit guideline folder</CTitle>
        <CBullets isDark={isDark} items={FIRST_STEPS_ITEMS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Established post-op practice (verify against local policy)</CTitle>
        <CBullets isDark={isDark} items={ESTABLISHED_PRACTICE_ITEMS} />
      </CCard>

      <CBox
        isDark={isDark}
        color={JET_COLOR}
        title="Escalate"
        text="JET with hypotension or low cardiac output = urgent senior/consultant review. Cooling and pacing decisions are consultant-led."
      />

      <CRef isDark={isDark}>
        Ref: ICU Cardiac Information Folder — VSD, TOF &amp; general post-op guidelines (cooling to 35 °C for JET) · Drug doses: PeadsCal formulary (Harriet Lane 24e) · JET drug/pacing steps: established post-operative practice — verify with local policy.
      </CRef>
    </View>
  );
}
