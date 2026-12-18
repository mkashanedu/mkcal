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
  "Check electrolytes and correct to TARGETS: K ≥4.0 mmol/L, Mg ≥1.0 mmol/L (folder Mg target), ionised Ca in normal range — recheck after correction.",
  "Cool the child to 35 degrees — this may be needed for a couple of days until the oedema settles and the JET resolves.",
  "If cooling, the child MUST be paralysed to prevent shivering — shivering raises metabolic rate and negates the cooling.",
  "Ensure adequate sedation and analgesia.",
  "Minimise fever — regular paracetamol.",
];

const ESTABLISHED_PRACTICE_ITEMS: string[] = [
  "Reduce catecholamine infusions where haemodynamics allow — JET is catecholamine-sensitive.",
  "Correct potassium and magnesium aggressively to the targets above (K ≥4.0, Mg ≥1.0 mmol/L).",
  "DEXMEDETOMIDINE infusion is first-line in published JET pathways (sympatholytic; dose per local pathway/formulary — HL24e lists it as a sedation drug, not a JET dose).",
  "Amiodarone: SLOW loading 5 mg/kg IV over 30–60 min (max 300 mg — formulary stable-tachycardia row) — NOT the rapid arrest bolus in the formulary's first entry. Watch BP; with a pulse present, IV calcium pretreatment prevents hypotension (HL24e).",
  "AV-sequential (DDD) pacing via epicardial wires at 10–20/min ABOVE the JET rate restores AV synchrony and cardiac output even before the JET slows.",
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
        Ref: ICU Cardiac Information Folder (undated) — cooling to 35 °C · Published JET pathways (dexmedetomidine, slow amiodarone load, AV-sequential pacing +10–20/min) — Harriet Lane 24e has no JET protocol · Verify with local policy.
      </CRef>
    </View>
  );
}
