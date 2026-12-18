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
import { usePatientChangeReset } from "@/context/WeightContext";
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
import { strictNumber } from "@/lib/plausibility";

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

const LCOS_ESCALATION_ITEMS: string[] = [
  "INOTROPE ESCALATION (the definitive therapy — do not stop at fluids): milrinone inodilator (HL 0.25–0.75 mcg/kg/min) for low CO with adequate BP; add/titrate epinephrine infusion (HL 0.05–2 mcg/kg/min) if hypotensive or milrinone insufficient. Doses/rates from the PeadsCal infusion formulary.",
  "Afterload reduction: milrinone ± vasodilator and rewarming reduce SVR — support systemic BP while doing so.",
  "Restore AV synchrony: treat JET/heart block, pace via epicardial wires if needed (rate/rhythm are cardiac output).",
  "Echocardiogram early: residual lesion, tamponade, ventricular function — LCOS with a residual lesion needs surgical/cath review, not just more inotrope.",
  "Escalate: rising lactate, oliguria, metabolic acidosis despite inotropes = consultant + consider ECMO/mechanical support and chest re-opening if tamponade/compression suspected.",
];

const LCOS_FIRST_STEPS_ITEMS: string[] = [
  "Fluid boluses in cardiac children are 5–10 mL/kg (NOT 20 mL/kg) — a little, more often, rather than overloading a failing heart.",
  "Give over 30–60 minutes unless severe hypotension.",
  "Volume: balanced crystalloid (or albumin per local protocol) — gelatin colloids are not routine.",
  "If bleeding, correct coagulation specifically with blood products.",
  "Keep Hb around normal — cyanosed children may need Hb 12–14 g/dL for oxygen delivery (folder target, unit g/dL; restrictive thresholds apply to stable acyanotic patients).",
  "Cooling to 35 °C is a folder practice to reduce metabolic demand (child MUST be paralysed) — consultant decision, not routine LCOS therapy.",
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
  "Increase by 50 micrograms/kg/min every 30 min (folder titration; HL24e allows titration q5–10 min — follow local protocol).",
  "Maximum 500 micrograms/kg/min — higher doses MUST be discussed with the PICU consultant.",
  "Caution in asthma (use SNP).",
  "May worsen cardiac output.",
  "Guideline note: the guideline's own references report mean effective doses of 700 (range 300–1000) and 550 (range 300–1000) micrograms/kg/min — after 2 hours at 500 with inadequate control, the consultant decides: increase esmolol to an absolute maximum of 1000 micrograms/kg/min OR start second-line treatment.",
  "International check: paediatric references report a maximum esmolol infusion rate of 1000 micrograms/kg/min (Lexicomp Pediatric Dosage Handbook, via IWK paediatric dosing guidelines — usual range 100–300 micrograms/kg/min; ANMF esmolol monograph: maximum infusion rate 500–1000 micrograms/kg/min, doses above 200 only in consultation with a paediatric cardiologist). The 500 ceiling above is this guideline's working maximum; 1000 is the reported absolute maximum — consultant decision only.",
];

const HTN_SNP_ITEMS: string[] = [
  "Start 0.5 micrograms/kg/min.",
  "Increase by 0.5 micrograms/kg/min every 30 min.",
  "Maximum 5 micrograms/kg/min — this is the folder WORKING ceiling (HL24e Table 1.8: 0.3–4, max 10 mcg/kg/min).",
  "Caution in renal failure & raised LFTs (toxicity risk).",
  "Doses > 2 micrograms/kg/min (> 1 in anuric patients) increase toxicity risk — monitor ABG, acidosis, lactate, methaemoglobin and SvO2 4-hourly.",
  "Thiocyanate levels daily on all SNP patients — maintain < 60 micrograms/mL.",
  "Toxicity signs: haemodynamic instability (↑HR + hypotension), confusion/seizures, rising acidosis & lactate, SvO2 < 65% (tissue hypoxia) or > 80% (reduced O2 utilisation).",
  "Antidote/management: peritoneal dialysis or haemofiltration may be required.",
  "Symptomatic methaemoglobinaemia ≥ 10% → methylene blue 1–2 mg/kg IV slowly over several minutes.",
];

const HTN_GTN_ITEMS: string[] = [
  "If GTN was started in theatre, increase to max 5 micrograms/kg/min for systolic control (folder working ceiling; HL usual 1–5, max 20 mcg/kg/min).",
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
  "Call senior help immediately.",
  "INHALED NITRIC OXIDE — the definitive pulmonary vasodilator (HL24e): start ~20 ppm (range 5–40 ppm; >40 ppm unlikely to add benefit). Do not delay iNO while trying other measures.",
  "100% oxygen, hand-ventilate if needed to reduce PaCO2; correct acidosis/hypercarbia/hypoxia (all raise PVR).",
  "Deep sedation ± paralysis (bolus fentanyl/sedative before any stimulus) — avoid drops in systemic vascular resistance.",
  "SUPPORT SYSTEMIC BP (coronary perfusion depends on it): epinephrine/norepinephrine/vasopressin infusion as needed + milrinone for RV afterload/inotropy.",
  "Refractory: prostacyclin, ECMO / atrial septostomy — consultant/surgical decision (HL24e).",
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
  "Inhaled nitric oxide 5–40 ppm (start ~20 ppm) — wean slowly; abrupt withdrawal can cause rebound crisis.",
  "Milrinone infusion (RV inotropy + pulmonary vasodilation) with systemic BP support as above.",
  "Enteral sildenafil is usually commenced, mainly to prevent iNO-rebound and assist iNO weaning (HL24e). DOSE: HL24e gives no sildenafil dose — prescribe per cardiology/local formulary, do not guess from this card.",
  "Other HL-listed options for refractory disease: prostacyclins, bosentan, tadalafil — specialist only.",
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function parseSystolic(text: string): number {
  const n = strictNumber(text);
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

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Escalation — inotropes, echo, ECMO</CTitle>
        <CBullets isDark={isDark} items={LCOS_ESCALATION_ITEMS} color={LCOS_COLOR} />
      </CCard>

      <CBox
        isDark={isDark}
        color={AMBER}
        title="Think tamponade"
        text="Rising filling pressures + tachycardia + hypotension + drains that suddenly stopped = possible tamponade — see the Chest Drain Tracker card; treatment is chest re-opening."
      />

      <CRef isDark={isDark}>
        Ref: ICU Cardiac Information Folder (undated) — assessment/first steps · Harriet Lane 24e cardiogenic-shock rows (milrinone, cautious fluids) · LCOS as a named syndrome is not in HL24e — escalation per published post-op practice, verify locally.
      </CRef>
    </View>
  );
}

export function PostOpHTNCard({ isDark }: { isDark: boolean }) {
  const [preOpText, setPreOpText] = useState("");
  // NO silent defaults: age/sex/height start unselected and no limit is
  // shown until the clinician picks this child's values.
  const [age, setAge] = useState<number | null>(null);
  const [sex, setSex] = useState<"boys" | "girls" | null>(null);
  const [heightIdx, setHeightIdx] = useState<number | null>(null);
  usePatientChangeReset(() => { // census: PostOp age/sex/height/pre-op BP clear (M1)
    setPreOpText(""); setAge(null); setSex(null); setHeightIdx(null);
  });

  const preOp = parseSystolic(preOpText);
  const centile99 = age !== null && sex !== null && heightIdx !== null ? CENTILE_99[age][sex][heightIdx] : null;
  const preOpImplausible = preOp > 0 && (preOp < 40 || preOp > 250 || (centile99 !== null && preOp > centile99 + 40));
  const upper = preOp > 0 && centile99 !== null && !preOpImplausible ? Math.max(preOp, centile99) : 0;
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
          Age (years) — table has odd years only, pick the nearest. NOT for infants &lt;1 yr: no centile table exists here — set limits with the consultant/surgical team for post-op infants.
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
        {centile99 !== null ? (
          <CRow isDark={isDark} label="Folder 99th centile for age/height (unverified — see note)" value={`${centile99} mmHg`} />
        ) : (
          <CBody isDark={isDark} style={{ marginTop: 10 }}>Select age, sex and height centile for THIS child — no default patient is assumed.</CBody>
        )}
        {preOpImplausible && (
          <CBox isDark={isDark} color="#DC2626" title="Check the pre-op BP entry" text={`Pre-op systolic ${preOp} mmHg is implausible for this child — no limits calculated. Re-check the value and units.`} />
        )}
        {upper > 0 ? (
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
          Upper limit = the HIGHER of pre-op right-arm systolic or the folder 99th centile for age/height. Lower limit = upper − 20% (folder post-op rule — not the HL hypertensive-crisis −25%/8 hr goal). Start treatment if BP stays above the upper limit for more than 30 minutes. Aim for the lower limit at 24 hours post-op. A SLOW fall is safer (stroke/blindness risk if it falls too fast). If BP falls below the lower limit: stop esmolol/SNP, urgent medical review, consider a fluid bolus. NOTE: this centile table is folder-derived and unverified — HL24e/AAP tables give 50th/90th/95th and stage 2 = 95th+12, with no 99th column; folder values sit between HL 95th and 95th+12.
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
        Ref: ICU Cardiac Information Folder (undated) — post-op hypertension + folder centile table (unverified vs HL24e Ch.19/AAP). Esmolol ceiling cross-checked against Lexicomp Pediatric Dosage Handbook / IWK and ANMF.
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
        Ref: Harriet Lane 24e Ch.1 PHT crisis (iNO-centred) + ICU Cardiac Information Folder (undated) daily-care points.
      </CRef>
    </View>
  );
}
