/**
 * Theatre-to-ICU handover after cardiac surgery.
 * PeadsCal's own general checklist, written for this app. It does not
 * replace the unit's handover form or protocol: timings, staffing and
 * bed-space contents follow senior / unit protocol.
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
  "Theatre team tells the allocated ICU nurse the expected arrival time and anything non-routine about the case",
  "Bed space confirmed for this child, and the ICU consultant and registrar alerted",
  "Parents told where to wait and how they will be updated",
  "Ventilator set up for this child's weight, checked on a test lung, with the correct circuit and flow sensor for the child's size",
  "Monitoring, suction, drain equipment, pacing box and infusion pumps ready and checked at the bed space",
];

const ARRIVAL_PRESENT_ITEMS: string[] = [
  "Allocated ICU nurse and nurse team leader",
  "ICU consultant and allocated registrar",
  "Cardiac surgical and anaesthetic consultants",
  "Cardiology input where the case needs it",
];

const TECHNOLOGY_TRANSFER_ITEMS: string[] = [
  "Monitoring connected and traces confirmed",
  "Pressure transducers levelled and zeroed",
  "Ventilation transferred and confirmed on ICU equipment",
  "Infusion pumps transferred, plugged in and running",
  "Pacing box checked and positioned where it can be reached",
  "Drains labelled by site and connected to suction as prescribed",
];

const SAFETY_CHECK_ITEMS: string[] = [
  "Equipment connected, powered and alarming correctly",
  "Child ventilated and oxygenating as expected",
  "Monitoring showing sensible traces for this child",
  "Child haemodynamically stable enough for the verbal handover to proceed",
  "Receiving team present and identified",
];

const INFORMATION_HANDOVER_ITEMS: string[] = [
  "One speaker at a time, without interruption: anaesthetic account first, then the surgical account",
  "Each speaker says when they have finished, then questions are taken",
  "Receiving team asks about anything unclear rather than assuming",
  "Key facts are checked back against the written handover form before the theatre team leaves",
];

const DISCUSSION_ITEMS: string[] = [
  "Problems the team expects, and what will be done about each, agreed and documented",
  "Ventilation plan agreed: wake and wean, review later, or stay ventilated — senior decision for this child",
  "Whether muscle relaxation is still needed",
  "Blood-pressure and saturation targets for this child, set by the senior team — no target figure is stated here",
  "Receiving team examines the child themselves, not only the monitor numbers",
  "Plan reviewed again on the evening round so the night team inherits anticipated problems, not surprises",
];

const NURSE_MUST_ITEMS: string[] = [
  "Alarm limits and ventilator settings appropriate for this child",
  "Pacing connections and settings match the prescription — ask if in doubt",
  "Every infusion checked: drug, concentration, rate, line and that it is reaching the patient",
  "Post-op blood tests sent as prescribed",
  "Blood gas taken promptly after arrival, as unit protocol directs",
  "Gastric tube position checked and documented before use",
  "Brief physical assessment of the child, documented",
  "Parents brought to see their child as soon as the condition and the surgical update allow",
];

const REGISTRAR_MUST_ITEMS: string[] = [
  "Examine the child in person",
  "Check the rhythm; record a full ECG if anything is abnormal",
  "If paced, confirm the settings are right and capture is reliable — ask if in doubt",
  "Chest X-ray obtained and reviewed promptly after arrival",
  "Echocardiogram arranged as the cardiology/surgical team direct",
  "Drug chart completed, carrying over timings already given in theatre and sensible as-needed prescriptions",
];

const FORM_FIELD_ITEMS: string[] = [
  "Lines in place: monitoring, central (site and side), arterial (site and side), left atrial if present",
  "Analgesia plan and what has already been given",
  "Drains by site, and any other drains or catheters",
  "Pacing: wires present, mode, box in use",
  "Chest open or closed",
  "Patient identity, date, and how to contact the theatre and surgical teams",
];

const BED_SPACE_ITEMS: string[] = [
  "Ventilator checked on a test lung with this child's weight and circuit",
  "Oxygen/air mixing available so hand ventilation is not limited to pure oxygen, with a self-inflating bag of the right size",
  "Airway suction working; drain suction available at the level prescribed — senior / unit protocol confirm, no suction figure is stated here",
  "Monitor modules for ECG, pressures, saturation, expired carbon dioxide and temperature, with spare electrodes",
  "Drain stands, clamps and holders ready",
  "Spare pacing box and leads with batteries checked, if wires are expected",
  "Enough infusion pumps, plugged in and charging",
  "Fluids the team expects to use, ready with giving sets — choice per senior / unit protocol",
  "Emergency drug chart and observation charts at the bed space",
  "Scales for weighing nappies/drainage, and a sharps container that is not overfilled",
];

export function Handover({ isDark }: { isDark: boolean }) {
  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color="#0D9488" kicker="THEATRE TO ICU">
        Theatre-to-ICU handover after cardiac surgery — settle the child and the equipment first, then talk: no case discussion until the transfer and safety checks are complete.
      </CScreenHead>

      <HandoverAi isDark={isDark} />

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Before the child arrives</CTitle>
        <CChecklist isDark={isDark} items={BEFORE_TRANSFER_ITEMS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Who should be there on arrival</CTitle>
        <CBullets isDark={isDark} items={ARRIVAL_PRESENT_ITEMS} />
        <CBody isDark={isDark} style={{ marginTop: 8 }}>
          The anaesthetist stays responsible for the child until handover is complete, and monitoring is moved onto ICU equipment before the verbal handover begins.
        </CBody>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>A — Move the technology first</CTitle>
        <CBullets isDark={isDark} items={TECHNOLOGY_TRANSFER_ITEMS} />
        <CBody isDark={isDark} style={{ marginTop: 8 }}>
          Record which blood products were used in theatre and where any unused products are.
        </CBody>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>B — Safety check before any verbal handover</CTitle>
        <CChecklist isDark={isDark} items={SAFETY_CHECK_ITEMS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>C — Information handover</CTitle>
        <CBullets isDark={isDark} items={INFORMATION_HANDOVER_ITEMS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Discussion and care plan</CTitle>
        <CBullets isDark={isDark} items={DISCUSSION_ITEMS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Allocated nurse — must do</CTitle>
        <CChecklist isDark={isDark} items={NURSE_MUST_ITEMS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Registrar — must do</CTitle>
        <CChecklist isDark={isDark} items={REGISTRAR_MUST_ITEMS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Written handover — fields to complete</CTitle>
        <CBullets isDark={isDark} items={FORM_FIELD_ITEMS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Bed-space set-up essentials</CTitle>
        <CChecklist isDark={isDark} items={BED_SPACE_ITEMS} />
      </CCard>

      <CRef isDark={isDark}>
        Ref: PeadsCal own general checklist (specialist review pending) · timings, staffing, targets and bed-space contents: senior / unit protocol confirm.
      </CRef>
    </View>
  );
}
