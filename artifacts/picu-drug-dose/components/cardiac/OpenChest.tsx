/**
 * OpenChest — delayed sternal closure: how the chest is left open,
 * cardiac arrest with an open chest, daily open-chest care, readiness
 * for closure, and the bedside nurse checklist for closure on PICU.
 *
 * Content is taken only from the ICU Cardiac Information Folder extracts:
 * "Specific care of the patient with an open chest" and "Responsibilities
 * of the bedside nurse in chest closure on PICU".
 *
 * DECLARATION ORDER: data constants first, then the exported component.
 * Do not move the component above a constant it references.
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
  "Sternum stented open with a piece of plastic, silastic patch covering the gap (most common)",
  "Sternum open with a silastic patch sutured to the skin edges covering the heart",
  "Sternum open but the skin closed",
];

const ARREST_ITEMS: string[] = [
  "Do NOT do external chest compressions — they are usually ineffective and can rupture the heart over the stented area",
  "Call an emergency chest re-open immediately",
  "Adrenaline: NO routine full arrest dose — small titrated doses ONLY on surgeon/senior instruction (adult CSU-ALS 50–100 mcg increments are a full dose for a 5–10 kg child; never apply unscaled)",
  "Remove the silastic membrane with sterile gloves and a stitch cutter",
  "The most senior medical officer on duty (preferably a surgeon) starts INTERNAL compressions with sterile gloves",
  "Know where the chest re-open trolley is and keep it fully stocked",
  "If the patch bulges excessively or drainage suddenly stops, summon the surgeon immediately and make re-opening equipment ready — drains may need emergency stripping",
];

const DAILY_CHECKS: string[] = [
  "Label on top of the sternal dressing identifying the chest is open",
  "Standard theatre ECG electrodes left on (neonatal dots are NOT diathermy-protective)",
  "Head turned 3–4 hourly with other cares — chin must not compress the top of the sternal wound (small roll under shoulders if needed)",
  "Straight lifting only, with head and chest well supported",
  "Pressure areas inspected and documented — discuss with team leader / tissue viability before ordering a pressure-relieving mattress",
  "Blood gases at least 4-hourly while the chest is open, and a gas 20–30 minutes after closure",
  "Chest drains kept patent at all times — NOT removed until after the chest is closed and drainage is minimal",
  "Drains may bubble excessively (air entrained around the patch) — expected",
  "If cardiovascular instability or drainage suddenly stops: remove dressing and inspect the patch for bulging or fluid underneath",
  "Echocardiogram only with a sterile probe cover — jelly fully removed and fresh dressing afterwards",
  "Scrupulous hand hygiene for all staff and visitors (high infection risk)",
  "Keep the child well sedated to protect the sternal edges (paralysing agents not usually necessary)",
  "Diuretic therapy is always required — aim for a negative fluid balance",
  "At least 2 days of negative fluid balance are needed before closure is attempted",
  "In general, inotropic support is not reduced to less than 5 micrograms/kg/min until after the chest is closed and the patient is cardiovascularly stable (the guideline does not name which inotrope this floor applies to)",
];

const READY_FOR_CLOSURE: string[] = [
  "Oedema resolved and cardiovascularly stable on inotropic support",
  "Closure may be staged (stent removed first, patch plicated smaller) before final closure",
  "1 full unit of blood available in the laboratory for the procedure",
  "Consent: folder states closure is covered by the original operation consent — VERIFY against local consent policy and document the discussion with parents",
  "Heparin infusion is normally continued for closure — ask the surgeon's advice if the APTT is at the upper limits",
  "Parents informed — closure must happen before ventilation weaning and drain removal",
];

const CLOSURE_CHECKS: string[] = [
  "Decision made by the consultant surgeon, usually on the morning ward round",
  "Parents told the timing may be delayed by other factors",
  "1 unit of cross-matched blood available in the laboratory",
  "Arterial and CVP monitoring accurate — problems resolved in advance",
  "Transducer re-aligned and zeroed",
  "Fasting by feed type (not a flat 2 hours): solids/formula 6 hr, breast milk 4 hr, clear fluids 2 hr before; trophic feeds: aspirate immediately before instead — confirm with anaesthetist",
  "Ask the surgeon whether a heparin infusion should be stopped (usually continued unless APTT is high)",
  "Identify the anaesthetist/intensivist and clarify which drugs to prepare (muscle relaxant, sedation and/or extra opiate)",
  "Dedicated line for the anaesthetist — 200 cm line primed with saline, connected close to the patient, tap with a 20 mL saline syringe at the anaesthetist's end",
  "Drugs in a tray with small syringes and needles at the head of the cot",
  "Emergency drug box within reach",
  "Bottle of HAS 4.5% (or other volume replacement) available unopened",
  "Tray with 50 mL syringe, air inlet and large needle ready if fluid is needed quickly",
  "Pacing wires connected to a pacing box and accessible",
  "Bed space cleared — trolleys, chairs, heaters and toys removed",
  "Defibrillator on the patient's LEFT side, plugged in, internal adapter in position",
  "ICU overhead light in place",
  "Mobile screens positioned outside the bed space",
  "Cot raised to the correct height for the surgeon",
  "Inco pads under the child and a roll under the shoulders",
  "Diathermy pad positioned on the lower back (skin dry)",
  "During the procedure: stay with the anaesthetist, observe vital signs, adjust infusion rates as required",
  "Record the volume of any saline used to flush drains (so drain losses are not over-measured)",
  "Record any extra fluid bolus given",
  "Mediastinal culture swab labelled correctly and sent to the lab",
  "After closure: chest X-ray as soon as possible",
  "Child repositioned to the centre of the cot, roll and diathermy pad removed, wet linen changed",
  "Monitor lactate for the first few hours — a consistently rising lactate is reported to the surgeon",
  "Watch for low cardiac output — inotropes may need increasing and extra volume giving",
  "If the response is poor, re-opening of the chest may be necessary",
];

export function OpenChest({ isDark }: { isDark: boolean }) {
  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color={ACCENT} kicker="DELAYED STERNAL CLOSURE">
        The sternum is left open to stop a swollen heart and lungs being compressed — most common in neonates after long bypass times.
      </CScreenHead>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>The 3 ways a chest is left open</CTitle>
        <CBullets isDark={isDark} items={OPEN_WAYS} />
      </CCard>

      <CBox isDark={isDark} color={RED} title="Cardiac arrest with an open chest" items={ARREST_ITEMS} />

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Open-chest care — daily checklist</CTitle>
        <CChecklist isDark={isDark} items={DAILY_CHECKS} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Ready for closure</CTitle>
        <CBullets isDark={isDark} items={READY_FOR_CLOSURE} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Chest closure on PICU — bedside nurse checklist</CTitle>
        <CChecklist isDark={isDark} items={CLOSURE_CHECKS} />
      </CCard>

      <CRef isDark={isDark}>
        Ref: ICU Cardiac Information Folder (undated, unverified) — open-chest care + closure checklist · Arrest adrenaline rule per CSU-ALS/PALS labelling on the Emergency tab
      </CRef>
    </View>
  );
}
