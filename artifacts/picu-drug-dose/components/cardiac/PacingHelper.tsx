/**
 * PacingHelper — epicardial (temporary) pacing wires: modes, the hourly
 * PICU pacing record, threshold checks, arrhythmia basics and bedside
 * checks.
 *
 * Content is taken only from the ICU Cardiac Information Folder extracts:
 * the PICU Pacing Record, the "Arrhythmias and pacing" subsection of the
 * general post-op guidelines, and the S.T.I.C.H. handover.
 *
 * DECLARATION ORDER: data constants first, then the exported component.
 * Do not move the component above a constant it references.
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
  "DDD — paces and senses BOTH atrium and ventricle (AV sequential)",
  "VVI — paces and senses the ventricle only; inhibits when it senses an intrinsic beat",
  "AAI — paces and senses the atrium only; inhibits when it senses an intrinsic beat",
];

const RECORD_FIELDS: string[] = [
  "Date + time (hourly columns)",
  "Nurse's signature",
  "Mode (DDD / VVI / AAI)",
  "Set pacing rate",
  "Patient's underlying rhythm",
  "A sense (mV)",
  "A stim (V)",
  "A–V delay (msec)",
  "V stim (V)",
  "V sense (mV)",
  "Battery status",
  "12-lead ECG done",
  "Comments",
];

const THRESHOLD_CHECKS: string[] = [
  "Ventricular pacing threshold (V)",
  "Atrial pacing threshold (V)",
  "Patient's underlying rate",
  "Changes made — Y/N",
  "Doctor's signature / bleep",
];

const ARRHYTHMIA_CHECKS: string[] = [
  "Run off a baseline rhythm strip on return — ALWAYS; print it and stick it in the medical chart as the baseline to evaluate any changes against",
  "Beware switches (arterial switch) and children with potential coronary ischaemia",
  "Check electrolytes to TARGETS: K ≥4.0 mmol/L, Mg ≥1.0 mmol/L, ionised Ca normal (JET/arrhythmia targets)",
  "If the child is paced, note the type (atrial or AV sequential), the mode and which pacing box is in use",
];

const BEDSIDE_CHECKS: string[] = [
  "Pacing wires connected to a pacing box on return from theatre",
  "Pacemaker connections correct and settings appropriate (ask if in doubt)",
  "Spare pacing box and leads available at the bed space, batteries checked",
  "Before chest closure, pacing wires connected to a pacing box and accessible to the anaesthetist",
];

export function PacingHelper({ isDark }: { isDark: boolean }) {
  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color={ACCENT} kicker="EPICARDIAL PACING">
        Temporary pacing wires are placed in theatre for children at risk of heart block / JET — connect them to a pacing box on return from theatre.
      </CScreenHead>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Pacing modes (as recorded on the PICU pacing record)</CTitle>
        <CBullets isDark={isDark} items={PACING_MODES} />
        <CBody isDark={isDark} style={{ marginTop: 8 }}>
          Mode, set rate and A–V delay are prescribed by the medical team — check the settings are appropriate and ask if in doubt (STICH).
        </CBody>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Hourly pacing record — chart these fields</CTitle>
        <CBody isDark={isDark} style={{ marginBottom: 8 }}>
          Header details: patient name, AH number, DOB, diagnosis, date wires inserted, date pacing started.
        </CBody>
        <CBullets isDark={isDark} items={RECORD_FIELDS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Threshold checks (medical team)</CTitle>
        <CBullets isDark={isDark} items={THRESHOLD_CHECKS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Arrhythmias &amp; pacing — on return from theatre</CTitle>
        <CBullets isDark={isDark} items={ARRHYTHMIA_CHECKS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Bedside checks</CTitle>
        <CChecklist isDark={isDark} items={BEDSIDE_CHECKS} />
      </CCard>

      <CRef isDark={isDark}>
        Ref: ICU Cardiac Information Folder (undated — record fields folder-derived) — PICU Pacing Record; Arrhythmias and pacing; S.T.I.C.H. handover
      </CRef>
    </View>
  );
}
