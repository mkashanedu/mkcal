/**
 * Post-operative cardiac protocol cards: Low Cardiac Output Syndrome,
 * post-op hypertension (with BP limit calculator) and pulmonary
 * hypertension.
 *
 * All guideline numbers are from the ICU Cardiac Information Folder
 * sections named in each card's reference line. No drug-formulary dose
 * is restated here.
 *
 * DECLARATION ORDER: module data constants first, helpers next, exported
 * components last. Do not move a component above a constant or helper it
 * references (a past TDZ bug crashed this app).
 */
import React, { useState } from "react";
import { View } from "react-native";
import {
  CBullets,
  CBody,
  CBox,
  CCard,
  CChip,
  CInput,
  CRef,
  CRow,
  CScreenHead,
  CTitle,
} from "@/components/cardiac/CardiacUI";

const LCOS_COLOR = "#2563EB";
const HTN_COLOR = "#DC2626";
const PHT_COLOR = "#7C3AED";
const AMBER = "#D97706";
const TEAL = "#0D9488";

// ---------------------------------------------------------------------------
// LCOS data
// ---------------------------------------------------------------------------

const LCOS_ASSESS_ITEMS: string[] = [
  "Mean BP acceptable for age AND sufficient for the child — passing urine? Metabolic acidosis? Rising lactate?",
  "'Swing' (pulsus paradoxus) on the arterial trace often = hypovolaemia — needs fluid regardless of the BP numbers.",
  "Filling pressures (CVP ± LAP) — falling = needs a fluid bolus; rising = consider cardiac tamponade.",
  "Heart rate and rhythm — sinus? P waves before each QRS? Increasing tachycardia is a sign of poor CO, especially in neonates.",
  "Urine output appropriate for age.",
  "Capillary refill < 2 seconds, warm well-perfused peripheries, pulse strength.",
  "Blood gas — metabolic acidosis or rising lactate (should be < 2) means tissues are under-supplied.",
];

const LCOS_PROBLEM_ITEMS: string[] = [
  "Is preload reduced — does the child need a fluid bolus?",
  "Has heart rate / rhythm changed? If in doubt get a 12-lead or atrial ECG — they may require pacing.",
  "What is the ventricle like? The only way to tell in ICU is an echocardiogram — if in doubt, ask for an echo.",
  "Have we suddenly warmed/cooled the child, or given a drug that changed vascular tone? (Bolus midazolam, narcotic bolus, magnesium — always over an hour in a sick child with labile BP — or started a vasodilator such as milrinone.)",
  "Rewarming: as the child rewarms and vasodilates, filling pressures fall, tachycardia rises and BP falls — predictable, and may need volume.",
];

const LCOS_FIRST_STEPS_ITEMS: string[] = [
  "Fluid boluses in cardiac children are 5–10 mL/kg (NOT 20 mL/kg) — a little, more often, rather than overloading a failing heart.",
  "Give over 30–60 minutes unless severe hypotension.",
  "Gelofusine (non-donor colloid) if Hb adequate.",
  "If bleeding, correct coagulation specifically with blood products.",
  "Keep Hb around normal — cyanosed children need Hb around 12–14 for oxygen delivery.",
  "Cooling to 35 degrees reduces metabolic demand in a low CO state (child MUST be paralysed).",
  "NEVER give rapid boluses after an arterial switch — poorly compliant LV (infusion only).",
];

// ---------------------------------------------------------------------------
// Post-op hypertension data
// ---------------------------------------------------------------------------

const HTN_AGES: number[] = [1, 3, 5, 7, 9, 11, 13, 15, 17];

const HTN_HEIGHT_LABELS: string[] = ["5%", "50%", "95%"];

/** 99th-centile systolic BP by age, sex and height centile (5%, 50%, 95%). */
const CENTILE_99: Record<number, { boys: [number, number, number]; girls: [number, number, number] }> = {
  1: { boys: [105, 110, 114], girls: [108, 111, 114] },
  3: { boys: [111, 116, 120], girls: [111, 114, 117] },
  5: { boys: [115, 120, 123], girls: [114, 117, 120] },
  7: { boys: [117, 122, 126], girls: [117, 120, 124] },
  9: { boys: [120, 125, 129], girls: [121, 124, 127] },
  11: { boys: [124, 129, 132], girls: [125, 128, 131] },
  13: { boys: [128, 133, 137], girls: [128, 132, 135] },
  15: { boys: [134, 138, 142], girls: [131, 134, 138] },
  17: { boys: [139, 143, 147], girls: [133, 136, 139] },
};

const HTN_RISK_ITEMS: string[] = [
  "Intra-operative fluid ≥ 40 mL/kg.",
  "Age > 1 year at operation.",
  "Pre-existing renal problems.",
  "Note: pre-op beta-blockers (e.g. propranolol) can prevent paradoxical post-op hypertension.",
];

const HTN_ALWAYS_ITEMS: string[] = [
  "Optimise analgesia & sedation (morphine/paracetamol & sedation bolus as needed); relieve anxiety / reassure.",
  "Check arterial blood gas — exclude raised pCO2.",
  "Prophylactic early diuretics < 12 hrs post-op: furosemide 0.5–1 mg/kg up to 6-hourly.",
  "Exclude residual coarctation — ECHO & 4-limb BP (gradient ≤ 15 mmHg between upper and lower limb = normal).",
  "Consider renal USS ± renal team review.",
];

const HTN_ESMOLOL_ITEMS: string[] = [
  "Start 50 micrograms/kg/min.",
  "Increase by 50 micrograms/kg/min every 30 min.",
  "Maximum 500 micrograms/kg/min — higher doses MUST be discussed with the PICU consultant.",
  "Caution in asthma (use SNP).",
  "May worsen cardiac output.",
  "Guideline note: the guideline's own references report mean effective doses of 700 (range 300–1000) and 550 (range 300–1000) micrograms/kg/min — after 2 hours at 500 with inadequate control, the consultant decides: increase esmolol to an absolute maximum of 1000 micrograms/kg/min OR start second-line treatment.",
  "International check: paediatric references report a maximum esmolol infusion rate of 1000 micrograms/kg/min (Lexicomp Pediatric Dosage Handbook, via IWK paediatric dosing guidelines — usual range 100–300 micrograms/kg/min; ANMF esmolol monograph: maximum infusion rate 500–1000 micrograms/kg/min, doses above 200 only in consultation with a paediatric cardiologist). The 500 ceiling above is this guideline's working maximum; 1000 is the reported absolute maximum — consultant decision only.",
];

const HTN_SNP_ITEMS: string[] = [
  "Start 0.5 micrograms/kg/min.",
  "Increase by 0.5 micrograms/kg/min every 30 min.",
  "Maximum 5 micrograms/kg/min.",
  "Caution in renal failure & raised LFTs (toxicity risk).",
  "Doses > 2 micrograms/kg/min (> 1 in anuric patients) increase toxicity risk — monitor ABG, acidosis, lactate, methaemoglobin and SvO2 4-hourly.",
  "Thiocyanate levels daily on all SNP patients — maintain < 60 micrograms/mL.",
  "Toxicity signs: haemodynamic instability (↑HR + hypotension), confusion/seizures, rising acidosis & lactate, SvO2 < 65% (tissue hypoxia) or > 80% (reduced O2 utilisation).",
  "Antidote/management: peritoneal dialysis or haemofiltration may be required.",
  "Symptomatic methaemoglobinaemia ≥ 10% → methylene blue 1–2 mg/kg IV slowly over several minutes.",
];

const HTN_GTN_ITEMS: string[] = [
  "If GTN was started in theatre, increase to max 5 micrograms/kg/min for systolic control.",
  "Check the concentration and lines are correct, or GTN will be ineffective.",
  "If ineffective after 2 hours, start esmolol and wean GTN.",
  "Start oral treatment only after discussion with cardiologists.",
];

// ---------------------------------------------------------------------------
// Pulmonary hypertension data
// ---------------------------------------------------------------------------

const PHT_CRISIS_ITEMS: string[] = [
  "Crisis = pulmonary artery pressure equals or exceeds systemic pressure.",
  "Signs: oxygen saturations FALL, CVP RISES, LAP FALLS, tachycardia — then cardiac output and BP fall.",
  "Give a bolus of fentanyl + sedation.",
  "Disconnect from the ventilator and hand-ventilate with 100% oxygen at a fast rate (to reduce PaCO2).",
  "Call senior help immediately.",
];

const PHT_PREVENTION_ITEMS: string[] = [
  "Oxygen is a potent pulmonary vasodilator — keep saturations in the high 90s.",
  "Blood gases at least 4-hourly.",
  "Prevent/treat respiratory and metabolic acidosis promptly — keep pH 7.4–7.45.",
  "Good sedation; bolus sedatives before any procedure.",
  "Group cares — minimal handling.",
  "Pre- and post-oxygenate before suctioning.",
  "Suction (ETS) causes hypoxia + hypercapnia and is a common crisis trigger — always pre-sedate and ensure good oxygenation first.",
  "Fentanyl preferred over morphine (less histamine release).",
  "Paralysing agents may be helpful.",
  "Keep serum magnesium > 1.0 mmol/L (IV supplementation).",
  "Treat infection / lung collapse — send ET aspirate for culture where possible.",
];

const PHT_DRUGS_ITEMS: string[] = [
  "Enteral sildenafil is usually commenced.",
  "Oral sildenafil may be continued as longer-term therapy and can assist weaning of nitric oxide.",
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function parseSystolic(text: string): number {
  const n = parseFloat(text);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// ---------------------------------------------------------------------------
// Exported components
// ---------------------------------------------------------------------------

export function LCOSCard({ isDark }: { isDark: boolean }) {
  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color={LCOS_COLOR} kicker="HAEMODYNAMICS">
        Low Cardiac Output Syndrome — after CPB, heart function is transiently impaired; a major goal of post-op ICU care is optimising cardiac output.
      </CScreenHead>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>CO = HR × SV</CTitle>
        <CBody isDark={isDark}>
          Stroke volume depends on preload (filling/volume), contractility (inotropes) and afterload (vasodilators / warming up).{"\n\n"}
          Blood pressure is NOT the same as CO — BP also depends on vascular resistance; a child who warms up and vasodilates may drop BP with a normal CO.
        </CBody>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Assess cardiac output — bedside checks</CTitle>
        <CBullets isDark={isDark} items={LCOS_ASSESS_ITEMS} color={LCOS_COLOR} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Assessing the problem</CTitle>
        <CBullets isDark={isDark} items={LCOS_PROBLEM_ITEMS} color={LCOS_COLOR} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>First steps</CTitle>
        <CBullets isDark={isDark} items={LCOS_FIRST_STEPS_ITEMS} color={LCOS_COLOR} />
      </CCard>

      <CBox
        isDark={isDark}
        color={AMBER}
        title="Think tamponade"
        text="Rising filling pressures + tachycardia + hypotension + drains that suddenly stopped = possible tamponade — see the Chest Drain Tracker card; treatment is chest re-opening."
      />

      <CRef isDark={isDark}>
        Ref: ICU Cardiac Information Folder — General post-operative cardiac surgical nursing guidelines (care principles 3–4).
      </CRef>
    </View>
  );
}

export function PostOpHTNCard({ isDark }: { isDark: boolean }) {
  const [preOpText, setPreOpText] = useState("");
  const [age, setAge] = useState(5);
  const [sex, setSex] = useState<"boys" | "girls">("boys");
  const [heightIdx, setHeightIdx] = useState(1);

  const preOp = parseSystolic(preOpText);
  const centile99 = CENTILE_99[age][sex][heightIdx];
  const upper = preOp > 0 ? Math.max(preOp, centile99) : 0;
  const lower = upper > 0 ? Math.round(upper * 0.8) : 0;

  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color={HTN_COLOR} kicker="POST-OP HYPERTENSION">
        Set BP limits for every post-op cardiac child — hypertension threatens aortic suture lines.
      </CScreenHead>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Risk factors</CTitle>
        <CBullets isDark={isDark} items={HTN_RISK_ITEMS} color={HTN_COLOR} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>ALWAYS first</CTitle>
        <CBullets isDark={isDark} items={HTN_ALWAYS_ITEMS} color={HTN_COLOR} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>BP limit calculator</CTitle>
        <CBody isDark={isDark} style={{ marginBottom: 6 }}>
          Pre-op right-arm systolic BP (mmHg)
        </CBody>
        <CInput isDark={isDark} value={preOpText} onChange={setPreOpText} placeholder="e.g. 110" />
        <CBody isDark={isDark} style={{ marginTop: 12, marginBottom: 6 }}>
          Age (years)
        </CBody>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {HTN_AGES.map((a) => (
            <CChip
              key={a}
              isDark={isDark}
              label={String(a)}
              color={HTN_COLOR}
              selected={age === a}
              onPress={() => setAge(a)}
            />
          ))}
        </View>
        <CBody isDark={isDark} style={{ marginTop: 12, marginBottom: 6 }}>
          Sex
        </CBody>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <CChip isDark={isDark} label="Boys" color={HTN_COLOR} selected={sex === "boys"} onPress={() => setSex("boys")} />
          <CChip isDark={isDark} label="Girls" color={HTN_COLOR} selected={sex === "girls"} onPress={() => setSex("girls")} />
        </View>
        <CBody isDark={isDark} style={{ marginTop: 12, marginBottom: 6 }}>
          Height centile
        </CBody>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {HTN_HEIGHT_LABELS.map((label, idx) => (
            <CChip
              key={label}
              isDark={isDark}
              label={label}
              color={HTN_COLOR}
              selected={heightIdx === idx}
              onPress={() => setHeightIdx(idx)}
            />
          ))}
        </View>
        <CRow isDark={isDark} label="99th centile for age/height" value={`${centile99} mmHg`} />
        {preOp > 0 ? (
          <View style={{ marginTop: 8 }}>
            <CBox
              isDark={isDark}
              color={TEAL}
              title="BP limits"
              items={[
                `Upper limit (treat if above >30 min): ${upper} mmHg`,
                `Lower limit (aim by 24 hrs): ${lower} mmHg`,
              ]}
            />
          </View>
        ) : null}
        <CBody isDark={isDark} style={{ marginTop: 10 }}>
          Upper limit = the HIGHER of pre-op right-arm systolic or the 99th centile for age/height. Lower limit = upper − 20%. Start treatment if BP stays above the upper limit for more than 30 minutes. Aim for the lower limit at 24 hours post-op. A SLOW fall is safer (stroke/blindness risk if it falls too fast). If BP falls below the lower limit: stop esmolol/SNP, urgent medical review, consider a fluid bolus.
        </CBody>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Esmolol infusion (1st line)</CTitle>
        <CBullets isDark={isDark} items={HTN_ESMOLOL_ITEMS} color={HTN_COLOR} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Sodium nitroprusside (SNP)</CTitle>
        <CBullets isDark={isDark} items={HTN_SNP_ITEMS} color={HTN_COLOR} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>GTN note</CTitle>
        <CBullets isDark={isDark} items={HTN_GTN_ITEMS} color={HTN_COLOR} />
      </CCard>

      <CRef isDark={isDark}>
        Ref: ICU Cardiac Information Folder — Management of Post-Op Cardiac Hypertension (incl. BP centile table ages 1–17, 99th centile). Esmolol ceiling cross-checked against Lexicomp Pediatric Dosage Handbook / IWK paediatric dosing guidelines and the ANMF esmolol monograph.
      </CRef>
    </View>
  );
}

export function PHTCard({ isDark }: { isDark: boolean }) {
  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color={PHT_COLOR} kicker="PULMONARY HYPERTENSION">
        Reactive pulmonary hypertension after repair — pressures may take weeks to months to fall. The goal is preventing a crisis.
      </CScreenHead>

      <CBox isDark={isDark} color={HTN_COLOR} title="PHT CRISIS — act now" items={PHT_CRISIS_ITEMS} />

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Prevention — daily care</CTitle>
        <CBullets isDark={isDark} items={PHT_PREVENTION_ITEMS} color={PHT_COLOR} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Drugs</CTitle>
        <CBullets isDark={isDark} items={PHT_DRUGS_ITEMS} color={PHT_COLOR} />
      </CCard>

      <CRef isDark={isDark}>
        Ref: ICU Cardiac Information Folder — Care of the patient with pulmonary hypertension.
      </CRef>
    </View>
  );
}
