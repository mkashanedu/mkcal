/**
 * Rhythm Library — browsable ECG recognition practice, reached from
 * the Post-Op Cardiac Simulator. Each rhythm is a selectable strip
 * rendered on the same time-based sweep engine as the simulators
 * (SimMonitor.rhythmStrip): continuous cycles across the full window
 * at the stated rate, textbook morphology.
 *
 * Recognition points are universally standard ECG criteria only.
 * A first-action line is given ONLY where this app already carries
 * verified content — shock energies verified in Harriet Lane 24e, the
 * JET crisis card and the Pacing Helper. Everywhere else the action
 * is "recognise + escalate/call for help"; no dose is invented here.
 *
 * FOR TRAINING ONLY. NOT FOR PATIENT CARE.
 */
import React, { useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";

import { CCard, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { HR_GREEN, MONITOR_BG, SweepTrace, rhythmStrip, useSweep } from "./SimMonitor";

const ACCENT = "#DC2626";

interface RhythmInfo {
  id: string;
  name: string;
  rate: string;
  regularity: "regular" | "irregular" | "varies";
  points: string[];
  action: string;
}

const ESCALATE = "Recognise + escalate / call for help — no treatment started from this strip alone.";

const RHYTHMS: RhythmInfo[] = [
  {
    id: "nsr",
    name: "Normal sinus rhythm",
    rate: "Rate by age and state — judge against the child's age norm, not one number",
    regularity: "regular",
    points: [
      "P wave before every QRS",
      "Constant PR interval, one P : one QRS throughout",
      "Narrow QRS, regular rhythm",
      "This is the reference strip — compare every other rhythm against it",
    ],
    action: "Normal — no action; keep monitoring.",
  },
  {
    id: "sinus-tachy",
    name: "Sinus tachycardia",
    rate: "Above age norm, usually below SVT thresholds (>220/min infant, >180/min child suggests SVT)",
    regularity: "regular",
    points: [
      "P wave before every QRS (at high rates it may merge into the preceding T)",
      "Regular, narrow QRS",
      "Rate drifts a little with state — crying, fever, pain, handling",
      "Speeds up and slows down gradually, unlike SVT's abrupt start",
    ],
    action: "Recognise + escalate; a fast sinus rhythm has a cause (pain, fever, hypovolaemia, sepsis) — treat the cause, senior-led.",
  },
  {
    id: "sinus-brady",
    name: "Sinus bradycardia",
    rate: "Below the age norm — the same rate can be normal asleep in an older child and ominous in an infant",
    regularity: "regular",
    points: [
      "P before every QRS, constant PR interval",
      "Regular, narrow QRS — normal morphology, just slow",
      "Check the patient: perfusion and responsiveness matter more than the number",
    ],
    action: "Recognise + escalate; if the child is compromised, follow the Emergency tab (PALS bradycardia pathway).",
  },
  {
    id: "sinus-arrhythmia",
    name: "Sinus arrhythmia",
    rate: "Varies with breathing",
    regularity: "irregular",
    points: [
      "P before every QRS, constant PR interval",
      "RR interval shortens and lengthens in a repeating pattern (with respiration)",
      "Narrow QRS throughout — only the timing varies",
      "A normal variant in children",
    ],
    action: "Normal variant — recognise it; no action needed.",
  },
  {
    id: "svt",
    name: "SVT (supraventricular tachycardia)",
    rate: "Typically >220/min in infants, >180/min in children (PALS thresholds)",
    regularity: "regular",
    points: [
      "Very fast, regular tachycardia — usually narrow-complex, but aberrancy can widen the QRS, so a wide complex does not exclude SVT",
      "P waves hidden in the QRS/T — no clear P before the beats",
      "Abrupt start and stop",
      "Rate does NOT vary with crying, fever or state (unlike sinus tachycardia)",
    ],
    action: "Stable with a pulse → vagal manoeuvres, then adenosine per the Emergency tab PALS pathway (do not delay if deteriorating). Unstable → synchronised cardioversion 0.5–1 J/kg, then 2 J/kg (max 200 J adult max). Escalate immediately.",
  },
  {
    id: "vt",
    name: "Monomorphic VT",
    rate: "≈ 120–250/min (age/context dependent)",
    regularity: "regular",
    points: [
      "Wide-complex, regular tachycardia",
      "Uniform (monomorphic) QRS shape, beat after beat",
      "P waves dissociated from the QRS (AV dissociation), or capture/fusion beats — P waves may still march through independently",
      "Treat as an emergency rhythm until proven otherwise",
    ],
    action: "Pulseless → defibrillate 2 J/kg, then 4 J/kg, then ≥4 J/kg (max 10 J/kg, capped at 200 J adult max) + CPR. Unstable with a pulse → synchronised cardioversion 0.5–1 J/kg, escalating to 2 J/kg if needed (max 200 J). Stable wide-complex tachycardia → urgent expert help and PALS drug pathway (Emergency tab); do not assume SVT with aberrancy.",
  },
  {
    id: "vf",
    name: "Ventricular fibrillation (VF)",
    rate: "No rate — chaotic",
    regularity: "irregular",
    points: [
      "Chaotic baseline — no QRS complexes at all",
      "No pulse: this is a cardiac-arrest rhythm",
      "Waves vary in size (coarse → fine) with no repeating pattern",
      "Never dismiss it as artefact — check the patient first",
    ],
    action: "Shockable: defibrillate 2 J/kg, then 4 J/kg, then ≥ 4 J/kg (max 10 J/kg, capped at 200 J adult max) + CPR (Emergency tab PALS energies).",
  },
  {
    id: "asystole",
    name: "Asystole",
    rate: "No ventricular activity",
    regularity: "irregular",
    points: [
      "Near-flat line with only slight baseline wander",
      "No QRS anywhere on the strip",
      "Quickly check the leads and gain — then believe the patient, not the monitor",
      "A non-shockable arrest rhythm",
    ],
    action: "CPR + escalate immediately (Emergency tab). Do not shock asystole.",
  },
  {
    id: "pea",
    name: "PEA (pulseless electrical activity)",
    rate: "Strip can look normal",
    regularity: "regular",
    points: [
      "An organised rhythm on the monitor…",
      "…but NO pulse and no perfusion — the heart is not ejecting",
      "Rhythm without a pulse: check the patient, not the monitor",
      "Any organised rhythm — even a normal-looking one — can be PEA",
    ],
    action: "No pulse → CPR + escalate immediately (Emergency tab); hunt the cause with the team.",
  },
  {
    id: "avb1",
    name: "First-degree AV block",
    rate: "Rate usually normal",
    regularity: "regular",
    points: [
      "P before every QRS — no beat is dropped",
      "PR interval prolonged beyond the age norm, and constant",
      "Narrow QRS, regular rhythm",
    ],
    action: ESCALATE,
  },
  {
    id: "mobitz1",
    name: "Mobitz I (Wenckebach)",
    rate: "Grouped beating",
    regularity: "irregular",
    points: [
      "PR interval lengthens beat by beat…",
      "…then a P wave appears with NO QRS after it — a dropped beat",
      "The cycle then repeats (grouped beating)",
      "QRS usually narrow",
    ],
    action: ESCALATE,
  },
  {
    id: "mobitz2",
    name: "Mobitz II",
    rate: "Sudden dropped beats",
    regularity: "irregular",
    points: [
      "Constant PR interval in the conducted beats",
      "A QRS suddenly drops with NO PR lengthening before it",
      "QRS often wide — the block sits lower (His-Purkinje)",
      "More serious than Mobitz I: can progress to complete block without warning",
    ],
    action: "Recognise + escalate urgently — may progress to complete heart block.",
  },
  {
    id: "chb",
    name: "Complete heart block (3rd degree)",
    rate: "Atria fast, ventricles slow (≈ 40/min escape)",
    regularity: "regular",
    points: [
      "P waves march through the strip at their own, faster rate",
      "QRS complexes escape at a slower, independent rate — escape may be wide (ventricular, as drawn) or narrow (junctional)",
      "Atria and ventricles are fully dissociated — the PR interval varies constantly",
      "A classic post-op rhythm — and a classic epicardial-pacing indication",
    ],
    action: "Epicardial pacing — the app's Pacing Helper (Cardiac hub) covers modes and threshold checks. Escalate urgently.",
  },
  {
    id: "jet",
    name: "JET (junctional ectopic tachycardia)",
    rate: "Often 170–250/min post-op (rate alone does not diagnose JET)",
    regularity: "regular",
    points: [
      "Narrow-complex tachycardia, regular (usually)",
      "AV dissociation: slower independent P waves may be seen marching through",
      "Classic in the first days after congenital cardiac surgery",
      "Loss of AV synchrony drops cardiac output in the post-op heart",
    ],
    action: "Follow the JET card (Cardiac hub): correct potassium/magnesium to senior-set targets, treat fever and pain, and let the consultant choose drug, temperature and pacing strategy — no cooling or electrolyte figure is stated here.",
  },
  {
    id: "pvcs",
    name: "PVCs (premature ventricular contractions)",
    rate: "Sinus rhythm + early wide beats",
    regularity: "irregular",
    points: [
      "A wide, bizarre QRS that arrives EARLY",
      "No P wave before the early beat",
      "A pause usually follows it — typically a full compensatory pause, though interpolated/non-compensatory pauses also occur",
      "Occasional single PVCs differ from a run of VT (≥ 3 in a row)",
    ],
    action: "Recognise + escalate; frequent PVCs, couplets or runs need urgent senior review.",
  },
  {
    id: "torsades",
    name: "Torsades de pointes",
    rate: "≈ 200–250/min",
    regularity: "irregular",
    points: [
      "QRS complexes twist around the baseline — a spindle shape",
      "Amplitude waxes and wanes every few beats, flipping polarity",
      "Fast, wide-complex",
      "Associated with a prolonged QT interval",
    ],
    action: "Emergency: if pulseless (or unstable polymorphic VT) → unsynchronised defibrillation 2 J/kg first, then 4 J/kg, then ≥4 J/kg (max 10 J/kg, capped at 200 J adult max) + CPR — the same PALS sequence as VF. Magnesium sulfate per the formulary / Emergency tab (dose not restated here), stop QT-prolonging drugs, correct potassium (and other electrolytes), and get expert help immediately. With a pulse and stable: magnesium, stop the QT culprit, correct K⁺/electrolytes and urgent cardiology/consultant management — do not shock a stable perfusing rhythm.",
  },
];

export function RhythmLibrary({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const [sel, setSel] = useState("nsr");
  const tick = useSweep(true);
  const found = RHYTHMS.find((x) => x.id === sel);
  if (!found) throw new Error(`RhythmLibrary: unknown rhythm id "${sel}"`);
  const info = found;
  const stripData = useMemo(() => rhythmStrip(info.id), [info.id]);

  return (
    <View style={{ gap: 12 }}>
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Rhythm Library — Recognition Practice</CTitle>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7 }}>
          {RHYTHMS.map((x) => (
            <TouchableOpacity
              key={x.id}
              onPress={() => setSel(x.id)}
              activeOpacity={0.75}
              style={{
                borderRadius: 10, borderWidth: 1.5, paddingHorizontal: 11, paddingVertical: 8,
                borderColor: x.id === sel ? ACCENT : p.border,
                backgroundColor: x.id === sel ? ACCENT + "16" : p.chipBg,
              }}
            >
              <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: p.tp }}>{x.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </CCard>

      <View style={{ backgroundColor: MONITOR_BG, borderRadius: 14, padding: 12, gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <Text style={{ color: "#F8FAFC", fontSize: Math.round(15 * ts), fontWeight: "900", flex: 1 }}>{info.name}</Text>
          <View style={{ backgroundColor: info.regularity === "regular" ? "#14532D" : "#713F12", borderRadius: 7, paddingHorizontal: 8, paddingVertical: 3 }}>
            <Text style={{ color: info.regularity === "regular" ? "#BBF7D0" : "#FDE68A", fontSize: 10.5, fontWeight: "900" }}>
              {info.regularity === "regular" ? "REGULAR" : info.regularity === "irregular" ? "IRREGULAR" : "REGULARITY VARIES"}
            </Text>
          </View>
        </View>
        <Text style={{ color: "#94A3B8", fontSize: Math.round(12 * ts), fontWeight: "700" }}>Typical rate: {info.rate}</Text>
        <SweepTrace
          points={stripData.points}
          color={HR_GREEN}
          tick={tick}
          height={64}
          min={stripData.min}
          max={stripData.max}
          scale
          cycleSec={stripData.cycleSec}
          windowSec={stripData.windowSec}
        />
        <Text style={{ color: "#64748B", fontSize: 10, fontWeight: "800" }}>ECG — LEAD II (SCHEMATIC STRIP)</Text>
      </View>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Recognition points</CTitle>
        <View style={{ gap: 5 }}>
          {info.points.map((pt, i) => (
            <Text key={i} style={{ fontSize: Math.round(13 * ts), color: p.tp, lineHeight: Math.round(18 * ts) }}>
              • {pt}
            </Text>
          ))}
        </View>
        <View style={{ marginTop: 10, backgroundColor: isDark ? "#1E293B" : "#FEF3C7", borderRadius: 9, padding: 10, borderLeftWidth: 3, borderLeftColor: "#D97706" }}>
          <Text style={{ fontSize: Math.round(10.5 * ts), fontWeight: "900", color: "#D97706", letterSpacing: 0.5 }}>FIRST ACTION</Text>
          <Text style={{ fontSize: Math.round(13 * ts), color: p.tp, fontWeight: "600", marginTop: 2, lineHeight: Math.round(18 * ts) }}>
            {info.action}
          </Text>
        </View>
        <Text style={{ fontSize: Math.round(11 * ts), color: p.tm, marginTop: 10 }}>
          Strips are schematic training traces and rate ranges are recognition aids, not treatment
          thresholds. Shock energies are verified in Harriet Lane 24e (defibrillation and synchronised
          cardioversion); the JET card and Pacing Helper are PeadsCal general guidance — senior / unit
          protocol confirm for the individual child.
        </Text>
      </CCard>
    </View>
  );
}
