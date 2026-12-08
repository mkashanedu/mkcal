/**
 * Handover — Surgery To Intensive Care Handover (S.T.I.C.H. protocol).
 * Source: ICU Cardiac Information Folder — S.T.I.C.H. protocol + Appendix A
 * (see ~/workspace/peadscal-megabatch/sections/01-stich-handover.md).
 *
 * DECLARATION ORDER: module-level data constants first, helper
 * components next, exported screen component LAST. Do not reorder —
 * a past TDZ bug crashed the app.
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
import { HandoverAi } from "@/components/cardiac/HandoverAi";

const BEFORE_TRANSFER_ITEMS: string[] = [
  "Theatre nurse brings the Patient Transfer Form to the allocated ICU nurse, with the expected arrival time",
  "ICU nurse confirms the bed space allocated for the patient",
  "Allocated nurse alerts the ICU consultant and registrar of the expected arrival time — and flags non-routine or problematic cases",
  "Parents phoned to come and wait in the parents' room",
  "Correct patient weight entered into the ventilator",
  "Ventilator configured as set out on the Transfer Form and run on a test lung",
  "Neoflow sensor calibrated if required",
  "Bed space fully set up for a post-op cardiac child (Appendix A)",
];

const ARRIVAL_PRESENT_ITEMS: string[] = [
  "Allocated ICU nurse",
  "Nurse team leader",
  "ICU consultant",
  "Allocated PICU registrar",
  "Cardiac surgical consultant",
  "Anaesthetic consultant",
  "Cardiology consultant / registrar, if possible",
];

const TECHNOLOGY_TRANSFER_ITEMS: string[] = [
  "1. Monitoring configured — Technician/Nurse",
  "2. Transducers inserted and zeroed — Technician/Nurse",
  "3. Ventilation configured and confirmed — Anaesthetist/Nurse",
  "4. Syringe drivers set up and plugged in — Nurse",
  "5. Pacing box functional and placed appropriately — Nurse",
  "6. Drains labelled and placed on suction — Nurse",
];

const SAFETY_CHECK_ITEMS: string[] = [
  "Equipment appropriately configured and plugged in",
  "Patient appropriately ventilated",
  "Patient appropriately monitored",
  "Patient stable",
  "ICU team identified and present",
];

const INFORMATION_HANDOVER_ITEMS: string[] = [
  "Anaesthetist speaks ALONE and UNINTERRUPTED, giving information per the Information Transfer Aid Memoir; confirms when complete, then takes questions",
  "Consultant surgeon then speaks ALONE and UNINTERRUPTED with the surgical information; confirms when complete, then takes questions",
  "ICU team then asks for clarification of any areas of confusion or concern",
  "Nurse and ICU team re-check against the Information Transfer Aid Memoir that all necessary information was obtained",
];

const DISCUSSION_ITEMS: string[] = [
  "Anticipated problems identified, potential solutions discussed and documented",
  "Recovery plan options: wake and wean immediately / review in 2–6 hours then wake and wean if appropriate / leave ventilated overnight",
  "Need for muscle relaxants",
  "BP targets where this is a high priority",
  "ICU team then performs its own physical examination of the child — not just looking at or treating the numbers",
  "Care plan reviewed again at the evening ward round, with anticipated problems and solutions set up for the night team",
];

const NURSE_MUST_ITEMS: string[] = [
  "Check monitoring limits and ventilator alarms are appropriate",
  "Check pacemaker connections are correct and settings are appropriate (ask if in doubt)",
  "Check doses and concentrations of all infusions and that they are being delivered into the patient",
  "Take / order post-op bloods — FBC, biochemistry profile, LFTs, CRP, clotting",
  "Paired arterial and mixed venous blood gases within 30 minutes of arrival",
  "Check NG tube is in the stomach — document length at nares and pH",
  "Undertake a brief physical assessment of the patient",
  "Bring parents to see their child as soon as the condition permits (ideally after the surgeon has spoken to them)",
];

const REGISTRAR_MUST_ITEMS: string[] = [
  "Physically examine the child",
  "Check cardiac rhythm — 12-lead ECG if any abnormality is noted",
  "If paced, confirm settings are appropriate and the pacemaker is working properly (ask if in doubt)",
  "CXR obtained and reviewed within 30 minutes of arrival",
  "Cardiac ECHO for all patients within 30 minutes of arrival (via cardiology registrar / consultant)",
  "Complete the ICU drug chart with ongoing drug timings from the anaesthetic chart (paracetamol, antibiotics) and case-appropriate PRNs (opiate boluses, sedative boluses, electrolytes, anti-emetics)",
];

const FORM_FIELD_ITEMS: string[] = [
  "Monitoring lines — number",
  "Central line location (Left / Right; internal jugular / femoral)",
  "Arterial line(s) (Left / Right; femoral / brachial / radial)",
  "LA line",
  "Analgesia — morphine / fentanyl / paravertebral / other",
  "Chest drains — pericardial, mediastinal, L pleural, R pleural, PD cannula, other drains",
  "Other info — paced mode; wires present; chest open (Y/N)",
  "Patient name, DOB, date, ICU extension numbers",
];

const BED_SPACE_ITEMS: string[] = [
  "Ventilator set up and checked with the child's weight, running on a test lung",
  "Correct circuit + Neoflow sensor if ≤5 kg",
  "Oxygen mixer for all post-op cardiac patients (bag on lower FiO2, not just 100%) + green rebreathing circuit",
  "Functioning high-grade suction, set up and checked",
  "Low-grade drain suction set at 4–5 kPa and checked",
  "Monitor — ECG printer module, 2 pressure modules (Art + CVP), saturation module + probe, ECG module + spare electrodes, ETCO2 module + pedicap, 2 temperature modules (core + peripheral)",
  "Set-up for 2–3 drains + drain holders, 2 drain clamps + roller clamp",
  "Spare pacing box and leads, with batteries checked (if wires)",
  "At least 3 syringe drivers + 2 Baxter pumps, plugged in and charging",
  "Expected fluids ready — 5% dextrose, 0.9% saline, filling fluid (Gelofusine or HAS 4.5%) + giving sets",
  "Emergency drug chart pinned on the wall",
  "Observation charts + red folder",
  "Nappy scales",
  "Self-inflating bag of correct size",
  "Sharps bin not more than ¾ full",
];

export function Handover({ isDark }: { isDark: boolean }) {
  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color="#0D9488" kicker="STICH PROTOCOL">
        Surgery To Intensive Care Handover — no case discussion until the formal handover and all safety checks are complete.
      </CScreenHead>

      <HandoverAi isDark={isDark} />

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Before transfer (≈30 min prior)</CTitle>
        <CChecklist isDark={isDark} items={BEFORE_TRANSFER_ITEMS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Arrival — who must be present</CTitle>
        <CBullets isDark={isDark} items={ARRIVAL_PRESENT_ITEMS} />
        <CBody isDark={isDark} style={{ marginTop: 8 }}>
          The anaesthetist remains responsible for the patient until handover is complete. Monitoring and other technology is transferred to ICU equipment BEFORE the anaesthetic handover starts.
        </CBody>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>A — Technology transfer, in this order</CTitle>
        <CBullets isDark={isDark} items={TECHNOLOGY_TRANSFER_ITEMS} />
        <CBody isDark={isDark} style={{ marginTop: 8 }}>
          The anaesthetist / registrar updates HMIS with the blood products used in theatre and the location of any unused blood products.
        </CBody>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>B — Safety check (anaesthetist, before any verbal handover)</CTitle>
        <CChecklist isDark={isDark} items={SAFETY_CHECK_ITEMS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>C — Information handover</CTitle>
        <CBullets isDark={isDark} items={INFORMATION_HANDOVER_ITEMS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Discussion &amp; care plan</CTitle>
        <CBullets isDark={isDark} items={DISCUSSION_ITEMS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Allocated ICU nurse — MUST</CTitle>
        <CChecklist isDark={isDark} items={NURSE_MUST_ITEMS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>ICU registrar — MUST</CTitle>
        <CChecklist isDark={isDark} items={REGISTRAR_MUST_ITEMS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Handover form — fields to complete</CTitle>
        <CBullets isDark={isDark} items={FORM_FIELD_ITEMS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Bed-space set-up — Appendix A essentials</CTitle>
        <CChecklist isDark={isDark} items={BED_SPACE_ITEMS} />
      </CCard>

      <CRef isDark={isDark}>
        Ref: ICU Cardiac Information Folder — Surgery To Intensive Care Handover (S.T.I.C.H. protocol) + Appendix A
      </CRef>
    </View>
  );
}
