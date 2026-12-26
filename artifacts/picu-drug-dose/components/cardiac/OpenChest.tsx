/**
 * Delayed sternal closure (open chest) — general care, arrest with an
 * open chest, readiness for closure and a closure checklist.
 * PeadsCal's own general guidance, written for this app. Drug doses,
 * fasting times, fluid-balance goals and closure timing are senior /
 * unit-protocol decisions; no such figure is stated here.
 */
import React from "react";
import { View } from "react-native";
import {
  CBox,
  CBullets,
  CCard,
  CChecklist,
  CRef,
  CScreenHead,
  CTitle,
} from "@/components/cardiac/CardiacUI";

const ACCENT = "#0D9488";
const RED = "#DC2626";

const OPEN_WAYS: string[] = [
  "Sternum held apart and the gap covered with a patch — the arrangement most often described",
  "Sternum open with a patch stitched to the skin edges over the heart",
  "Sternum open but skin closed over it",
];

const ARREST_ITEMS: string[] = [
  "Do not press on the outside of the chest: external compressions are unlikely to work and can injure the heart where it is stented open",
  "Call immediately for emergency chest re-opening and senior surgical help",
  "Adrenaline only in small, titrated amounts on direct surgeon/senior instruction — never an unscaled routine arrest dose; no dose figure is stated here, senior / unit protocol confirm",
  "Only staff trained and directed to do so remove the covering membrane, with sterile technique",
  "Internal compressions, if needed, are started by the most senior clinician present, ideally a surgeon, with sterile gloves",
  "Know where the chest re-opening trolley is and keep it complete",
  "A patch that bulges, or drainage that suddenly stops, means call the surgeon at once and get re-opening equipment ready",
];

const DAILY_CHECKS: string[] = [
  "Dressing clearly labelled so every staff member knows the chest is open",
  "Theatre ECG electrodes left in place where diathermy protection matters — check what your unit uses",
  "Head position changed with routine cares so the chin does not press on the top of the wound; a small shoulder roll can help",
  "Lift straight, with head and chest supported — no twisting",
  "Skin and pressure areas inspected and documented; involve tissue-viability advice before changing the mattress",
  "Blood gases at the frequency the senior team sets while the chest is open, and again after closure — no interval figure is stated here",
  "Drains kept patent and left in until after closure, once drainage is minimal and the surgical team agrees",
  "Bubbling in the drains can simply be air entrained around the patch — report a change rather than assuming",
  "Instability, or drainage that suddenly stops: inspect the patch for bulging or fluid collecting underneath and escalate",
  "Echocardiogram only with a sterile probe cover, gel fully removed and a fresh dressing afterwards",
  "Strict hand hygiene for staff and visitors — infection risk is high",
  "Sedation kept adequate to protect the sternal edges; paralysis only if the senior team directs it",
  "Fluid balance and diuretic therapy directed by the senior team towards the goal they set for closure — no balance or duration figure is stated here",
  "Inotropic support weaned only as the senior team directs, and generally not reduced far until after closure and stability — no dose floor is stated here",
];

const READY_FOR_CLOSURE: string[] = [
  "Swelling settled and the circulation stable on its current support",
  "Closure may be staged — narrowing the gap first — before final closure, at the surgeon's discretion",
  "Cross-matched blood available as the surgical team directs",
  "Consent checked against local policy and the discussion with parents documented — do not assume the original operation consent covers closure",
  "Anticoagulation around closure decided with the surgeon, taking the current clotting result into account",
  "Parents informed, including that ventilation weaning and drain removal normally wait until after closure",
];

const CLOSURE_CHECKS: string[] = [
  "Decision made by the consultant surgeon; parents told the timing can slip",
  "Cross-matched blood available as directed",
  "Arterial and central venous monitoring accurate, transducers levelled and zeroed, problems fixed beforehand",
  "Fasting confirmed with the anaesthetist for this child's feed type — no fasting figure is stated here, senior / unit protocol confirm",
  "Ask the surgeon whether any heparin infusion continues or stops",
  "Anaesthetist identified; drugs to prepare agreed (relaxant, sedation, extra analgesia as they direct)",
  "A dedicated line for the anaesthetist, primed and connected close to the patient, with flush available at their end",
  "Drugs, emergency drug box and volume-replacement fluid within reach",
  "Pacing wires connected to a box and reachable",
  "Bed space cleared of trolleys, chairs and toys; screens, overhead light and cot height set for the surgeon",
  "Defibrillator positioned, plugged in and with the internal adapter ready, as unit protocol directs",
  "Absorbent pads under the child, shoulder roll in place, diathermy pad on dry skin",
  "During closure: stay with the anaesthetist, watch the observations and adjust infusions as directed",
  "Record any saline used to flush drains and any extra fluid given, so losses are not over-counted",
  "Mediastinal swab labelled and sent if taken",
  "After closure: chest X-ray promptly, child recentred, roll and diathermy pad removed, wet linen changed",
  "Lactate trend watched afterwards — a consistently rising lactate goes straight to the surgeon",
  "Watch for low cardiac output after closure; support may need to increase, and re-opening is sometimes necessary",
];

export function OpenChest({ isDark }: { isDark: boolean }) {
  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color={ACCENT} kicker="DELAYED STERNAL CLOSURE">
        Sometimes the sternum is deliberately left open so a swollen heart and lungs are not compressed — most often in newborns after long bypass runs.
      </CScreenHead>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Ways a chest may be left open</CTitle>
        <CBullets isDark={isDark} items={OPEN_WAYS} />
      </CCard>

      <CBox isDark={isDark} color={RED} title="Cardiac arrest with an open chest" items={ARREST_ITEMS} />

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Daily open-chest care</CTitle>
        <CChecklist isDark={isDark} items={DAILY_CHECKS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Ready for closure</CTitle>
        <CBullets isDark={isDark} items={READY_FOR_CLOSURE} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Closure in ICU — bedside checklist</CTitle>
        <CChecklist isDark={isDark} items={CLOSURE_CHECKS} />
      </CCard>

      <CRef isDark={isDark}>
        Ref: PeadsCal own general guidance (specialist review pending) · doses, fasting, fluid goals and closure timing: senior / unit protocol confirm.
      </CRef>
    </View>
  );
}
