/**
 * Post-operative cardiac problem cards: low cardiac output, post-op
 * hypertension and pulmonary hypertension.
 *
 * PeadsCal's own general guidance, written for this app. The only
 * dose/fluid figures kept are ones verified in Harriet Lane 24e and
 * cited on the card (Tables 1.4, 1.5 and 1.8 and the formulary).
 * Everything else that used to carry a number — blood-pressure
 * limits, titration steps, ceilings, targets, timings — now says
 * senior / unit protocol confirm instead of stating a figure.
 *
 * DECLARATION ORDER: module data constants first, exported components
 * last. Do not move a component above a constant it references.
 */
import React from "react";
import { View } from "react-native";
import {
  CBullets,
  CBody,
  CBox,
  CCard,
  CRef,
  CScreenHead,
  CTitle,
} from "@/components/cardiac/CardiacUI";

const LCOS_COLOR = "#2563EB";
const HTN_COLOR = "#DC2626";
const PHT_COLOR = "#7C3AED";
const AMBER = "#D97706";

// ---------------------------------------------------------------------------
// Low cardiac output
// ---------------------------------------------------------------------------

const LCOS_ASSESS_ITEMS: string[] = [
  "Is the mean blood pressure acceptable for the child's age and enough for this child? Look at urine output, acid–base state and the lactate trend together, not one number alone.",
  "A swinging arterial trace with breathing can mean the circulation is under-filled, whatever the pressure numbers say.",
  "Filling pressures falling suggests more volume is needed; filling pressures rising with a falling output raises tamponade.",
  "Rate and rhythm: is it sinus, with an atrial signal before each ventricular beat? A climbing heart rate is often the earliest sign of a struggling output, especially in newborns.",
  "Urine output, capillary refill, warmth of the peripheries and pulse strength — perfusion signs, trended.",
  "A metabolic acidosis or a rising lactate means tissues are not being supplied well enough; trend it after every change.",
];

const LCOS_PROBLEM_ITEMS: string[] = [
  "Preload: is the child under-filled and in need of cautious volume?",
  "Rate or rhythm changed? If in doubt, record a full ECG — pacing may be the treatment.",
  "Contractility: bedside examination cannot judge the ventricle reliably — ask for an echocardiogram if there is any doubt.",
  "Has anything just changed vascular tone — warming or cooling, a sedative or opioid bolus, magnesium, or a new vasodilator infusion?",
  "Rewarming vasodilates: filling pressures and blood pressure fall and heart rate climbs. Expect it, and be ready with volume and senior review.",
];

const LCOS_FIRST_STEPS_ITEMS: string[] = [
  "Fluid in a cardiac child is cautious, not generous: Harriet Lane 24e Table 1.4 (cardiogenic shock) gives isotonic crystalloid 5–10 mL/kg cautiously over 10–20 min, stopping if fluid overload develops. Smaller, reassessed aliquots per senior direction are the post-op habit — senior / unit protocol confirm.",
  "Choose the fluid with the senior team; if the child is bleeding, correct clotting with the specific blood products needed rather than crystalloid alone.",
  "Haemoglobin target is a senior decision for this child's physiology — no target figure is stated here.",
  "Temperature management below normal is a consultant decision only, not routine low-output therapy — no temperature figure is stated here.",
  "After an arterial switch the left ventricle tolerates sudden volume badly: give volume slowly by infusion as the senior team directs, never as a rapid push.",
];

const LCOS_ESCALATION_ITEMS: string[] = [
  "Inotropes are the definitive therapy — do not stop at fluids. Harriet Lane 24e Table 1.5 ranges: milrinone infusion 0.25–0.75 micrograms/kg/min (inodilator, for low output with adequate pressure) and epinephrine infusion 0.05–2 micrograms/kg/min (added or titrated when hypotensive or milrinone is not enough). Prescribe from the formulary; loading doses are senior decisions.",
  "Afterload reduction (milrinone, rewarming, other vasodilators as directed) must be balanced against systemic pressure.",
  "Restore atrioventricular sequence: treat junctional tachycardia or heart block, and pace through the epicardial wires if needed — rate and rhythm are part of cardiac output.",
  "Echocardiogram early: residual lesion, tamponade and ventricular function change the treatment. A residual lesion needs surgical or catheter review, not simply more inotrope.",
  "Rising lactate, oliguria or acidosis despite inotropes means consultant escalation, including discussion of mechanical support and chest re-opening if tamponade or compression is suspected.",
];

// ---------------------------------------------------------------------------
// Post-op hypertension
// ---------------------------------------------------------------------------

const HTN_RISK_ITEMS: string[] = [
  "Large intra-operative fluid volumes, older age at operation and pre-existing kidney problems all raise the risk — senior / unit protocol confirm, no threshold figure is stated here.",
  "Ask what antihypertensive or beta-blocker therapy the child was on before surgery; stopping it can contribute.",
];

const HTN_ALWAYS_ITEMS: string[] = [
  "Treat pain, anxiety and light sedation first — optimise analgesia and sedation as prescribed and reassure the child.",
  "Check a blood gas and correct a raised carbon dioxide, which drives pressure up.",
  "Diuretics are often part of early post-op care; drug, dose and timing are prescribed by the senior team — no dose figure is stated here.",
  "Exclude residual coarctation: echocardiogram and blood pressures in all four limbs, interpreted by the senior team — no gradient figure is stated here.",
  "Consider kidney imaging and renal-team review if pressure or urine output does not settle.",
];

const HTN_LIMIT_ITEMS: string[] = [
  "Blood-pressure limits for a post-op cardiac child are set by the operating and ICU consultants for that child — this card deliberately contains no centile table and no limit calculator, because no post-op limit figure could be verified against Harriet Lane 24e.",
  "Record the child's pre-operative blood pressure and the limits the team sets, where the bedside nurse can see them.",
  "A slow, controlled fall is safer than a rapid one; how fast, how far and over what time are senior decisions — no percentage or timing figure is stated here.",
  "If pressure falls below the team's lower limit: stop or reduce the antihypertensive infusion as directed, get urgent medical review, and consider cautious volume with the senior team.",
  "Sustained pressure above the team's upper limit, despite the measures above, is treated with an infusion chosen by the consultant — the ranges below are reference ranges, not a titration protocol.",
];

const HTN_ESMOLOL_ITEMS: string[] = [
  "Harriet Lane 24e formulary (esmolol, post-operative hypertension): maintenance infusion 50–250 micrograms/kg/min, titrated upward in steps at short intervals as the formulary describes; heart-surgery patients may need higher doses and much higher rates have been reported in children. Start, steps and ceiling for this child: senior / unit protocol confirm.",
  "Avoid or use with great caution where bronchospasm is a risk, and remember it can worsen cardiac output — consultant choice.",
  "Contraindications in the formulary include sinus bradycardia, more than first-degree heart block, and cardiogenic shock or heart failure.",
];

const HTN_SNP_ITEMS: string[] = [
  "Harriet Lane 24e Table 1.8 / formulary (nitroprusside): infusion 0.3–4 micrograms/kg/min, maximum 10 micrograms/kg/min; the formulary starting range is 0.3–0.5 micrograms/kg/min titrated to effect. Start, steps and working ceiling for this child: senior / unit protocol confirm.",
  "Cyanide toxicity is the named risk in Harriet Lane 24e — caution in kidney or liver impairment, and monitor acid–base state and lactate as the senior team directs. No toxicity threshold, level or monitoring-interval figure is stated here.",
  "Signs that should trigger urgent senior review include haemodynamic instability, confusion or seizures, and rising acidosis or lactate.",
  "Treatment of suspected toxicity, including dialysis or filtration and any antidote, is a consultant decision — no antidote dose figure is stated here.",
];

const HTN_GTN_ITEMS: string[] = [
  "Harriet Lane 24e formulary (nitroglycerin, infant/child infusion): begin 0.25–0.5 micrograms/kg/min, usual dose 1–5 micrograms/kg/min, maximum 20 micrograms/kg/min. Whether it is continued, increased or swapped after theatre is a senior decision.",
  "If it seems ineffective, check concentration, line and delivery before assuming the drug has failed.",
  "Oral antihypertensive treatment starts only after discussion with cardiology.",
];

// ---------------------------------------------------------------------------
// Pulmonary hypertension
// ---------------------------------------------------------------------------

const PHT_CRISIS_ITEMS: string[] = [
  "A crisis is pulmonary artery pressure reaching or exceeding systemic pressure, with output failing behind it.",
  "Warning pattern: saturations fall, central venous pressure rises, left atrial pressure falls, heart rate climbs — then blood pressure and output drop.",
  "Call senior help immediately; do not manage a crisis alone.",
  "Inhaled nitric oxide is the selective pulmonary vasodilator: Harriet Lane 24e gives a typical starting dose of 20 ppm, with benefit unlikely above 40 ppm. Do not delay it while trying lesser measures, and wean it slowly because abrupt withdrawal can rebound.",
  "Give oxygen, hand-ventilate if needed, and correct acidosis, raised carbon dioxide and hypoxia — each of them raises pulmonary vascular resistance.",
  "Deepen sedation, with paralysis if the senior team directs, before any stimulus; avoid drops in systemic vascular resistance.",
  "Protect systemic pressure — coronary perfusion depends on it — with vasoactive support and milrinone as the senior team directs (ranges in the low-output card, Harriet Lane 24e Table 1.5).",
  "Refractory crisis — prostacyclin, mechanical support or atrial septostomy — is a consultant and surgical decision.",
];

const PHT_PREVENTION_ITEMS: string[] = [
  "Oxygen is itself a pulmonary vasodilator: keep saturations at the target the senior team sets for this child — no saturation figure is stated here.",
  "Blood gases at the frequency the senior team sets; prevent and treat respiratory and metabolic acidosis promptly — no pH figure is stated here.",
  "Good sedation, with extra sedation before procedures, and cares grouped together to minimise handling.",
  "Suctioning commonly triggers episodes through hypoxia and carbon-dioxide rise: pre-oxygenate and pre-sedate, every time.",
  "Choice of opioid and any paralysing agent is a senior decision for this child.",
  "Check magnesium and other electrolytes and correct low values to senior / unit-protocol targets — no target figure is stated here.",
  "Treat infection and lung collapse; send airway samples for culture where that is unit practice.",
];

const PHT_DRUGS_ITEMS: string[] = [
  "Inhaled nitric oxide: typical starting dose 20 ppm, benefit unlikely above 40 ppm (Harriet Lane 24e); wean slowly.",
  "Milrinone supports the right ventricle and dilates the pulmonary circulation, with systemic pressure supported alongside (Harriet Lane 24e Table 1.5 range in the low-output card).",
  "Enteral sildenafil is often used to help nitric-oxide weaning and prevent rebound; Harriet Lane 24e text checked for this card states no sildenafil dose, so prescribe only from cardiology / local formulary — do not guess a dose from this card.",
  "Other pulmonary vasodilators for refractory disease are specialist-only choices.",
];

// ---------------------------------------------------------------------------
// Exported components
// ---------------------------------------------------------------------------

export function LCOSCard({ isDark }: { isDark: boolean }) {
  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color={LCOS_COLOR} kicker="HAEMODYNAMICS">
        Low cardiac output after bypass — heart function is often temporarily impaired after surgery, and supporting output is a central goal of post-op ICU care.
      </CScreenHead>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Output = rate × stroke volume</CTitle>
        <CBody isDark={isDark}>
          Stroke volume depends on filling, contractility and the resistance the heart pumps against.{"\n\n"}
          Blood pressure is not the same as output: pressure also depends on vascular resistance, so a child who warms up and vasodilates can drop pressure with an unchanged output.
        </CBody>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Assess output at the bedside</CTitle>
        <CBullets isDark={isDark} items={LCOS_ASSESS_ITEMS} color={LCOS_COLOR} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Work out why</CTitle>
        <CBullets isDark={isDark} items={LCOS_PROBLEM_ITEMS} color={LCOS_COLOR} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>First steps</CTitle>
        <CBullets isDark={isDark} items={LCOS_FIRST_STEPS_ITEMS} color={LCOS_COLOR} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Escalation — inotropes, echo, support</CTitle>
        <CBullets isDark={isDark} items={LCOS_ESCALATION_ITEMS} color={LCOS_COLOR} />
      </CCard>

      <CBox
        isDark={isDark}
        color={AMBER}
        title="Think tamponade"
        text="Rising filling pressures, tachycardia and hypotension after drains that were draining suddenly stop can mean tamponade — escalate at once; treatment is surgical re-opening."
      />

      <CRef isDark={isDark}>
        Ref: PeadsCal own general guidance (specialist review pending) · fluid and inotrope figures: Harriet Lane 24e Tables 1.4–1.5 · targets not cited here: senior / unit protocol confirm.
      </CRef>
    </View>
  );
}

export function PostOpHTNCard({ isDark }: { isDark: boolean }) {
  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color={HTN_COLOR} kicker="POST-OP HYPERTENSION">
        Set blood-pressure limits for every post-op cardiac child with the operating team — uncontrolled hypertension threatens aortic suture lines.
      </CScreenHead>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Who is at higher risk</CTitle>
        <CBullets isDark={isDark} items={HTN_RISK_ITEMS} color={HTN_COLOR} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Always check first</CTitle>
        <CBullets isDark={isDark} items={HTN_ALWAYS_ITEMS} color={HTN_COLOR} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Limits — set by the team, not this card</CTitle>
        <CBullets isDark={isDark} items={HTN_LIMIT_ITEMS} color={HTN_COLOR} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Esmolol — reference range</CTitle>
        <CBullets isDark={isDark} items={HTN_ESMOLOL_ITEMS} color={HTN_COLOR} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Sodium nitroprusside — reference range</CTitle>
        <CBullets isDark={isDark} items={HTN_SNP_ITEMS} color={HTN_COLOR} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Glyceryl trinitrate — reference range</CTitle>
        <CBullets isDark={isDark} items={HTN_GTN_ITEMS} color={HTN_COLOR} />
      </CCard>

      <CRef isDark={isDark}>
        Ref: PeadsCal own general guidance (specialist review pending) · drug ranges: Harriet Lane 24e Table 1.8 and formulary (esmolol, nitroprusside, nitroglycerin) · limits, titration and ceilings: senior / unit protocol confirm.
      </CRef>
    </View>
  );
}

export function PHTCard({ isDark }: { isDark: boolean }) {
  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color={PHT_COLOR} kicker="PULMONARY HYPERTENSION">
        Reactive pulmonary hypertension after repair — pressures can take a long time to fall, so the daily goal is preventing a crisis.
      </CScreenHead>

      <CBox isDark={isDark} color={HTN_COLOR} title="Pulmonary hypertensive crisis — act now" items={PHT_CRISIS_ITEMS} />

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Prevention — daily care</CTitle>
        <CBullets isDark={isDark} items={PHT_PREVENTION_ITEMS} color={PHT_COLOR} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Drugs</CTitle>
        <CBullets isDark={isDark} items={PHT_DRUGS_ITEMS} color={PHT_COLOR} />
      </CCard>

      <CRef isDark={isDark}>
        Ref: PeadsCal own general guidance (specialist review pending) · inhaled nitric oxide figure: Harriet Lane 24e · saturation, pH and electrolyte targets: senior / unit protocol confirm.
      </CRef>
    </View>
  );
}
