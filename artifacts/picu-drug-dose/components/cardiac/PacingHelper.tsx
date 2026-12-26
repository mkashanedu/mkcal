/**
 * Temporary epicardial pacing wires — modes, what to chart, and
 * bedside checks. PeadsCal's own general guidance, written for this
 * app; settings and charting frequency follow the prescription and
 * unit protocol.
 */
import React from "react";
import { View } from "react-native";
import {
  CBody,
  CBullets,
  CCard,
  CChecklist,
  CRef,
  CScreenHead,
  CTitle,
} from "@/components/cardiac/CardiacUI";

const ACCENT = "#0D9488";

const PACING_MODES: string[] = [
  "DDD — both chambers are paced and sensed, so atrial and ventricular beats stay in sequence",
  "VVI — only the ventricle is paced and sensed; the box holds off when it senses the child's own beat",
  "AAI — only the atrium is paced and sensed; the box holds off when it senses the child's own beat",
];

const RECORD_FIELDS: string[] = [
  "Date and time of the entry, with the nurse's signature",
  "Mode in use and the set rate",
  "The child's own underlying rhythm",
  "Atrial sensing and output settings, and the atrioventricular delay",
  "Ventricular output and sensing settings",
  "Battery state of the pacing box",
  "Whether a full ECG has been recorded",
  "Anything else the team needs to know, in free text",
];

const THRESHOLD_CHECKS: string[] = [
  "Capture threshold in each chamber that is being paced",
  "The child's own underlying rate",
  "Whether any setting was changed, and why",
  "Name and contact of the doctor who checked it",
];

const ARRHYTHMIA_CHECKS: string[] = [
  "Record a baseline rhythm strip on arrival and file it where the team can compare later tracings against it",
  "Be extra vigilant after an arterial switch or whenever coronary perfusion is a worry",
  "Check potassium, magnesium and ionised calcium and correct low values to the targets your senior / unit protocol sets — no target figure is stated here",
  "If the child is being paced, note which chambers, which mode and which box is connected",
];

const BEDSIDE_CHECKS: string[] = [
  "Wires connected to a pacing box as soon as the child arrives from theatre",
  "Connections and settings checked against the prescription — ask if anything is unclear",
  "A spare box and leads within reach, with batteries checked",
  "Before chest closure, wires connected and reachable by the anaesthetist",
];

export function PacingHelper({ isDark }: { isDark: boolean }) {
  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color={ACCENT} kicker="EPICARDIAL PACING">
        Temporary pacing wires are left in theatre for children at risk of heart block or junctional tachycardia — connect them to a pacing box on arrival in ICU.
      </CScreenHead>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Pacing modes</CTitle>
        <CBullets isDark={isDark} items={PACING_MODES} />
        <CBody isDark={isDark} style={{ marginTop: 8 }}>
          Mode, rate and atrioventricular delay are prescribed by the medical team — check the box matches the prescription and ask if in doubt.
        </CBody>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Pacing record — chart these fields</CTitle>
        <CBody isDark={isDark} style={{ marginBottom: 8 }}>
          Header details: patient identity, diagnosis, when the wires were placed and when pacing started. Chart at the frequency your unit protocol sets.
        </CBody>
        <CBullets isDark={isDark} items={RECORD_FIELDS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Threshold checks (medical team)</CTitle>
        <CBullets isDark={isDark} items={THRESHOLD_CHECKS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Rhythm checks on arrival</CTitle>
        <CBullets isDark={isDark} items={ARRHYTHMIA_CHECKS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Bedside checks</CTitle>
        <CChecklist isDark={isDark} items={BEDSIDE_CHECKS} />
      </CCard>

      <CRef isDark={isDark}>
        Ref: PeadsCal own general guidance (specialist review pending) · settings and charting frequency: prescription and senior / unit protocol confirm.
      </CRef>
    </View>
  );
}
