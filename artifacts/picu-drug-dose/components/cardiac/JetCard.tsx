/**
 * Junctional ectopic tachycardia (JET) after cardiac surgery.
 * PeadsCal's own general guidance, written for this app. It is not a
 * unit protocol: drug choices, temperature management and pacing
 * settings are senior / unit-protocol decisions for the individual
 * child. The only dose figure kept is the Harriet Lane 24e formulary
 * amiodarone figure, cited on the card.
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
  "A fast, narrow-complex rhythm after cardiac surgery in which the atria and ventricles are no longer beating in sequence.",
  "The ECG may show the atria and ventricles dissociated from each other, or a retrograde atrial signal.",
  "Output suffers because the atrial contribution to filling is lost: watch for a falling blood pressure, rising filling pressures and a child who simply looks less well perfused.",
  "If the rhythm is in any doubt, get a full ECG tracing (and an atrial tracing if wires allow) and compare it with the baseline strip taken on arrival.",
];

const FIRST_STEPS_ITEMS: string[] = [
  "Keep a baseline rhythm strip from arrival in ICU so later tracings can be compared with it.",
  "Check potassium, magnesium and ionised calcium and correct any low values to the targets your senior / unit protocol sets — recheck after correction. No electrolyte target figure is stated here because none was verified against Harriet Lane 24e for JET.",
  "Treat fever and keep the child comfortable: adequate analgesia and sedation reduce the adrenergic drive that feeds this rhythm.",
  "Temperature control below normal is sometimes used for JET, but only as a consultant decision under unit protocol — no temperature figure is given here, and shivering must be prevented if it is used.",
  "Review catecholamine infusions with the senior team: where haemodynamics allow, reducing them can help the rhythm settle.",
];

const SPECIALIST_ITEMS: string[] = [
  "Drug treatment is a consultant choice. Options used in practice include dexmedetomidine, amiodarone and other antiarrhythmics — this card does not rank them; prescribe from the formulary and unit protocol.",
  "If amiodarone is chosen for a perfusing tachyarrhythmia, Harriet Lane 24e (formulary, amiodarone) gives a slow IV load of 5 mg/kg (max 300 mg) over 30–60 min — that is not the rapid arrest dose. Watch the blood pressure during the load and correct low potassium, calcium or magnesium first where possible.",
  "Pacing through the epicardial wires can restore atrioventricular sequence and improve output even while the junctional rate is still fast; mode and rate are set by the senior team / unit protocol — no rate figure is stated here.",
  "Refractory JET with low output is a consultant and surgical discussion, including whether mechanical support is needed.",
];

export function JetCard({ isDark }: { isDark: boolean }) {
  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color={JET_COLOR} kicker="POST-OP ARRHYTHMIA">
        Junctional ectopic tachycardia (JET) — seen most often after repairs whose sutures lie near the conduction tissue, such as VSD, tetralogy, AV septal defect and truncus repairs.
      </CScreenHead>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Recognise</CTitle>
        <CBullets isDark={isDark} items={RECOGNISE_ITEMS} color={JET_COLOR} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>First steps</CTitle>
        <CBullets isDark={isDark} items={FIRST_STEPS_ITEMS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Specialist options — senior / unit protocol confirm</CTitle>
        <CBullets isDark={isDark} items={SPECIALIST_ITEMS} />
      </CCard>

      <CBox
        isDark={isDark}
        color={JET_COLOR}
        title="Escalate"
        text="JET with hypotension or low cardiac output needs urgent senior/consultant review. Temperature management, drug choice and pacing settings are consultant-led."
      />

      <CRef isDark={isDark}>
        Ref: PeadsCal own general guidance (specialist review pending) · amiodarone load figure: Harriet Lane 24e formulary · electrolyte targets, temperature and pacing settings: senior / unit protocol confirm.
      </CRef>
    </View>
  );
}
