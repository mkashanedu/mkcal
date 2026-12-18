/**
 * Full-screen tool detail — renders the appropriate clinical calculator
 * based on the route param `id` (growth | vis | bundles | fluids |
 * electrolytes | gcs | scores | renal | pews | apgar).
 */
import React, { useEffect, useRef, useState } from "react";
import {
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { goBack } from "@/lib/nav";
import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

import Colors from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";
import { useWeight, useSyncedWeightText, usePatientChangeReset } from "@/context/WeightContext";
import { convertAgeText } from "@/lib/patientContext";
import { useFavorites } from "@/context/FavoritesContext";
import { usePreferences } from "@/context/PreferencesContext";
import { StarButton } from "@/components/StarButton";
import { ProfessionalFooter } from "@/components/ProfessionalFooter";
import { DRUGS } from "@/constants/allDrugs";
import { LESIONS } from "@/constants/lesionPathways";
import { matchesDrugQuery } from "@/lib/search";
import { scorePhoenix, PHOENIX_WARNING } from "@/lib/phoenix";
import { checkPreparedDose } from "@/lib/doseCheck";
import { bigScore as calcBigScore, bigMortality, BIG_NOTE, visScore as calcVisScore, VIS_NOTE, nutritionClass, SAM_NOTE } from "@/lib/scores";
import { BPGrowthCalc } from "@/components/BPGrowthCalc";
import { enteredImplausibleWarning, interpolateAnchorRefs, isPlausibleWeightKg, inPlausibleRange, sipaExtremeVitals, strictNumber } from "@/lib/plausibility";
import { VentilatorTool } from "@/components/VentilatorTool";
import { PcicuHub } from "@/components/cardiac/PcicuHub";
import { Handover } from "@/components/cardiac/Handover";
import { LesionPathways } from "@/components/cardiac/LesionPathways";
import { JetCard } from "@/components/cardiac/JetCard";
import { LCOSCard, PostOpHTNCard, PHTCard } from "@/components/cardiac/PostOpCards";
import { PacingHelper } from "@/components/cardiac/PacingHelper";
import { OpenChest } from "@/components/cardiac/OpenChest";
import { DrainTracker } from "@/components/cardiac/DrainTracker";
import { BloodProducts } from "@/components/cardiac/BloodProducts";
import { LabScanTool } from "@/components/lab/LabScanTool";
import { AiAssistant } from "@/components/ai/AiAssistant";
import { DoseChartTool } from "@/components/features/DoseChartTool";
import { QuizTool } from "@/components/features/QuizTool";
import { SyringeTimerTool } from "@/components/features/SyringeTimerTool";
import { VentStarterTool } from "@/components/features/VentStarterTool";
import { PewsTool } from "@/components/features/PewsTool";
import { WardSummaryTool } from "@/components/features/WardSummaryTool";
import { BackupTool } from "@/components/features/BackupTool";
import { LibraryTool } from "@/components/features/LibraryTool";
import { VentCalcTool } from "@/components/features/VentCalcTool";
import { VialCheckTool } from "@/components/features/VialCheckTool";
import { MyNotesTool } from "@/components/features/MyNotesTool";
import { StudyHub } from "@/components/study/StudyHub";
import { PatientSafetyHub } from "@/components/safety/PatientSafetyHub";
import Svg, { Circle, Path, Ellipse } from "react-native-svg";

// Text-size setting (Settings > Text Size) — module helpers below the main
// component read this; the component refreshes it from PreferencesContext
// on every render, before any child renders.
let activeTextScale = 1;

const C = Colors.light;

// ─── WHO Weight-for-Age Data ──────────────────────────────────────────────────
const WHO_W_BOYS: Record<number, [number, number, number, number, number]> = {
  0:[2.5,3.0,3.5,4.0,4.4],3:[5.0,5.7,6.4,7.2,7.9],6:[6.4,7.1,7.9,8.8,9.7],
  9:[7.1,8.0,8.9,9.9,10.9],12:[7.7,8.7,9.6,10.7,11.5],18:[9.1,10.2,11.1,12.3,13.3],
  24:[10.4,11.5,12.5,13.9,15.0],36:[11.9,13.3,14.6,16.3,17.8],48:[13.0,14.8,16.3,18.4,20.2],
  60:[14.1,16.2,18.0,20.7,23.0],72:[15.3,17.7,19.8,23.0,25.6],84:[16.6,19.2,21.5,25.3,28.5],
  96:[18.0,20.9,23.6,28.0,32.0],108:[19.5,22.9,26.0,31.2,36.2],120:[21.3,25.1,28.9,35.1,41.2],
  144:[27.0,32.0,37.5,46.0,55.0],168:[39.0,47.0,56.0,67.0,78.0],192:[52.0,63.0,73.0,85.0,96.0],
  216:[58.0,70.0,80.0,93.0,104.0],
};
const WHO_W_GIRLS: Record<number, [number, number, number, number, number]> = {
  0:[2.4,2.8,3.2,3.7,4.2],3:[4.6,5.2,5.8,6.6,7.3],6:[6.0,6.7,7.3,8.2,9.1],
  9:[6.7,7.5,8.2,9.2,10.2],12:[7.1,8.0,8.9,10.0,11.0],18:[8.4,9.4,10.2,11.6,12.8],
  24:[9.8,10.8,11.9,13.2,14.4],36:[11.3,12.7,14.1,15.9,17.4],48:[12.6,14.2,15.8,18.1,20.1],
  60:[13.7,15.6,17.5,20.4,23.0],72:[14.9,17.0,19.2,22.8,26.0],84:[16.2,18.7,21.2,25.6,29.7],
  96:[17.6,20.5,23.6,29.1,34.3],108:[19.3,22.8,26.5,33.2,39.9],120:[21.5,25.6,30.0,38.0,46.4],
  144:[29.0,35.5,42.5,54.0,64.0],168:[42.0,50.0,58.0,70.0,80.0],192:[48.0,56.0,64.0,76.0,87.0],
  216:[49.0,57.0,65.0,77.0,88.0],
};

function estimatePercentile(val: number, refs: [number,number,number,number,number]) {
  const [p3,p15,p50,p85,p97] = refs;
  const sd = (p97-p3)/(2*1.88);
  const zscore = sd > 0 ? (val-p50)/sd : 0;
  const zRounded = Math.round(zscore*10)/10;
  // Weight-for-AGE defines underweight only — SAM/MAM need weight-for-height,
  // MUAC (6-59 mo) or bilateral oedema (lib/scores nutritionClass, Nelson Ch.62/WHO).
  let nutritionStatus: string, nutritionColor: string;
  const samAlert = false;
  if (zscore<-3){nutritionStatus="Severely underweight (weight-for-age)";nutritionColor="#DC2626";}
  else if (zscore<-2){nutritionStatus="Underweight (weight-for-age)";nutritionColor="#D97706";}
  else if (zscore<=2){nutritionStatus="Normal weight-for-age";nutritionColor="#16A34A";}
  else if (zscore<=3){nutritionStatus="Above expected weight-for-age";nutritionColor="#D97706";}
  else{nutritionStatus="Well above expected weight-for-age";nutritionColor="#DC2626";}
  let label:string,color:string,note:string,band:number;
  if (val<p3){label="<3rd percentile";color="#DC2626";note="Significantly below expected weight for age";band=0;}
  else if (val<p15){label="3rd–15th percentile";color="#D97706";note="Below average — monitor closely";band=1;}
  else if (val<p50){label="15th–50th percentile";color="#16A34A";note="Low-normal range";band=2;}
  else if (val<p85){label="50th–85th percentile";color="#16A34A";note="Normal range";band=3;}
  else if (val<p97){label="85th–97th percentile";color="#D97706";note="Above average — assess for obesity risk";band=4;}
  else{label=">97th percentile";color="#DC2626";note="Obese range — clinical review recommended";band=5;}
  return{label,color,note,zscore:zRounded,nutritionStatus,nutritionColor,samAlert,band};
}


// VIS logic lives in lib/scores.ts (visScore) — vasopressin entered in
// units/kg/HR and converted /60; generic severity bands removed (VIS_NOTE).

// ─── Holliday-Segar ───────────────────────────────────────────────────────────
function hollidaySegar(wt: number) {
  const daily = wt<=10 ? 100*wt : wt<=20 ? 1000+50*(wt-10) : 1500+20*(wt-20);
  // True 4-2-1 hourly (HL Table 11.1) differs from daily/24 — show both,
  // labelled; never call daily/24 "4-2-1" (audit C-6).
  const hourly421 = wt<=10 ? 4*wt : wt<=20 ? 40+2*(wt-10) : 60+(wt-20);
  return {daily:Math.round(daily),hourly:+(daily/24).toFixed(1),hourly421:+hourly421.toFixed(1)};
}

// ─── GCS ─────────────────────────────────────────────────────────────────────
// Harriet Lane 24e Table 1.9: standard GCS and modified infant scale are
// SEPARATE columns — descriptors must not be merged (audit S-8).
const EYE_OPTIONS = [{val:4,label:"4 — Spontaneous"},{val:3,label:"3 — To speech"},{val:2,label:"2 — To pain"},{val:1,label:"1 — None"}];
const VERBAL_CHILD = [{val:5,label:"5 — Oriented"},{val:4,label:"4 — Confused"},{val:3,label:"3 — Inappropriate words"},{val:2,label:"2 — Nonspecific sounds"},{val:1,label:"1 — None"}];
const VERBAL_INFANT = [{val:5,label:"5 — Coos or babbles"},{val:4,label:"4 — Irritable"},{val:3,label:"3 — Cries to pain"},{val:2,label:"2 — Moans to pain"},{val:1,label:"1 — None"}];
const MOTOR_CHILD = [{val:6,label:"6 — Follows commands"},{val:5,label:"5 — Localises pain"},{val:4,label:"4 — Withdraws to pain"},{val:3,label:"3 — Abnormal flexion"},{val:2,label:"2 — Abnormal extension"},{val:1,label:"1 — None"}];
const MOTOR_INFANT = [{val:6,label:"6 — Normal, spontaneous movements"},{val:5,label:"5 — Withdraws to touch"},{val:4,label:"4 — Withdraws to pain"},{val:3,label:"3 — Abnormal flexion"},{val:2,label:"2 — Abnormal extension"},{val:1,label:"1 — None"}];
function gcsInterpret(total: number) {
  if (total>=13) return {label:"Mild (13–15)",color:"#16A34A"};
  if (total>=9) return {label:"Moderate (9–12)",color:"#D97706"};
  return {label:"Severe (≤8) — airway/intubation is a clinical decision (airway protection, gas exchange, trajectory), not an automatic score trigger",color:"#DC2626"};
}

// ─── Vitals Table ─────────────────────────────────────────────────────────────
const VITALS_TABLE = [
  {age:"Neonate (0–4 wk)",hr:"100–170",sbp:"60–85",rr:"40–60",map:"45–60"},
  {age:"Infant (1–12 mo)",hr:"100–160",sbp:"70–100",rr:"30–53",map:"50–65"},
  {age:"Toddler (1–2 yr)",hr:"90–150",sbp:"80–110",rr:"24–40",map:"55–70"},
  {age:"Pre-school (3–5 yr)",hr:"80–140",sbp:"80–115",rr:"22–34",map:"60–75"},
  {age:"School (6–11 yr)",hr:"70–120",sbp:"90–125",rr:"18–30",map:"65–80"},
  {age:"Adolescent (≥12 yr)",hr:"60–100",sbp:"100–135",rr:"12–16",map:"70–90"},
];

// ─── Renal / Hepatic ──────────────────────────────────────────────────────────
const RENAL_DRUGS = [
  {drug:"Amikacin",adj:"Extend interval: CrCl 10–50 → q36h; CrCl <10 → q48h. Monitor troughs.",alert:"high"},
  {drug:"Gentamicin",adj:"Extend interval: CrCl 10–50 → q36h; CrCl <10 → q48h. Monitor levels.",alert:"high"},
  {drug:"Vancomycin",adj:"CrCl 10–50: q24–48h. CrCl <10: q48–96h. AUC/MIC monitoring preferred.",alert:"high"},
  {drug:"Meropenem",adj:"CrCl 26–50: normal dose q12h. CrCl 10–25: ½ dose q12h. CrCl <10: ½ dose q24h.",alert:"moderate"},
  {drug:"Ceftazidime",adj:"CrCl 10–50: 50% dose q12h. CrCl <10: 50% dose q24h.",alert:"moderate"},
  {drug:"Metronidazole",adj:"Severe renal failure: monitor for neurotoxicity. No dose change routinely.",alert:"low"},
  {drug:"Acyclovir",adj:"CrCl 10–50: reduce dose 50%. CrCl <10: reduce dose 75%. Ensure adequate hydration.",alert:"moderate"},
  {drug:"Furosemide",adj:"May need higher doses in renal failure. Avoid in anuria. Monitor electrolytes.",alert:"moderate"},
  {drug:"Midazolam",adj:"Metabolite accumulates in renal failure. Reduce dose and monitor CNS depression.",alert:"moderate"},
  {drug:"Morphine",adj:"Active metabolite (M6G) accumulates. Avoid or reduce dose by 50% in CrCl <30.",alert:"high"},
  {drug:"Fentanyl",adj:"Preferred opioid in renal failure — minimal active metabolites. Titrate carefully.",alert:"low"},
  {drug:"Omeprazole",adj:"No significant renal adjustment required for standard doses. (Ranitidine removed — withdrawn in many markets, no HL24e formulary entry.)",alert:"low"},
];
const HEPATIC_DRUGS = [
  {drug:"Midazolam",adj:"Hepatic metabolism impaired — reduce dose 30–50%. Prolonged sedation risk.",alert:"high"},
  {drug:"Fentanyl",adj:"Use with caution; hepatic metabolism — monitor for accumulation.",alert:"moderate"},
  {drug:"Morphine",adj:"Reduce dose in hepatic failure. Risk of encephalopathy.",alert:"high"},
  {drug:"Metronidazole",adj:"Severe hepatic failure: reduce dose by 50%. Risk of encephalopathy.",alert:"moderate"},
  {drug:"Paracetamol",adj:"Avoid or reduce dose significantly in severe hepatic failure. Hepatotoxic in overdose.",alert:"high"},
  {drug:"Amiodarone",adj:"Use with caution — hepatotoxic. Monitor LFTs regularly.",alert:"moderate"},
  {drug:"Carbamazepine",adj:"May worsen hepatic failure. Monitor LFTs.",alert:"moderate"},
  {drug:"Fluconazole",adj:"Use with caution — hepatotoxic in high doses. Reduce dose in severe dysfunction.",alert:"moderate"},
];
function crclSeverity(v: number) {
  // CKD G-categories (KDIGO) — a category is NOT a CKD diagnosis: CKD also
  // needs chronicity (>3 months) and cause/albuminuria assessment. eGFR is
  // indexed (mL/min/1.73m²) and is NOT absolute CrCl (mL/min) for drug dosing.
  if (v>=90) return {label:"G1 range (≥90) — CKD only if kidney damage + chronicity",color:"#16A34A"};
  if (v>=60) return {label:"G2 range (60–89) — CKD only if kidney damage + chronicity",color:"#16A34A"};
  if (v>=45) return {label:"G3a range (45–59)",color:"#D97706"};
  if (v>=30) return {label:"G3b range (30–44)",color:"#D97706"};
  if (v>=15) return {label:"G4 range (15–29) — severely decreased",color:"#EA580C"};
  return {label:"G5 range (<15) — kidney failure range; adjust all renally-cleared drugs",color:"#DC2626"};
}

// ─── Care Bundles ──────────────────────────────────────────────────────────────
const FASTHUG_BUNDLE = [
  "Feeding — Enteral nutrition initiated within 24–48h if hemodynamically stable",
  "Analgesia — Assess pain (FLACC / VAS) every 4 hours; treat before sedation",
  "Sedation — Target RASS goal; avoid oversedation; daily SAT when feasible",
  "Thromboembolic prophylaxis — ADULT-derived item: assess VTE risk per paediatric/local protocol; routine pharmacologic prophylaxis is NOT standard for most children",
  "Head of Bed (HOB) elevation — 30–45° for all intubated patients",
  "Ulcer prophylaxis — ADULT-derived item: only for selected high-risk children per local protocol, not routine",
  "Glycemic control — 140–180 mg/dL is an ADULT ICU target; use your paediatric unit target and avoid hypoglycaemia",
];
const VAP_BUNDLE_UPDATED = [
  "Head of bed elevated 30–45°","Daily sedation review / interruption only if locally protocolised for children (adult SAT evidence) and assess readiness to extubate",
  "Daily spontaneous breathing trial (SBT) when SAT successful","Peptic ulcer prophylaxis — adult-derived; only selected high-risk children per local protocol",
  "VTE prophylaxis — adult-derived; paediatric risk-assess per local protocol","Oral care per local paediatric protocol (chlorhexidine 0.12% q4–6h is an adult VAP-bundle item — confirm local paediatric policy)",
  "Subglottic secretion suctioning (if ETT with subglottic port available)","Ventilator circuit: do NOT change routinely (change if soiled or malfunction)",
  "Hand hygiene before and after any airway manipulation","Cuff pressure maintained 20–30 cmH₂O; verify daily",
];
const CLABSI_BUNDLE_UPDATED = [
  "Daily review of line necessity — remove central line as soon as no longer needed",
  "Hand hygiene with soap or alcohol gel before accessing line or changing dressing",
  "Strict aseptic technique for dressing changes — mask, sterile gloves, large drape",
  "Hub scrub — disinfect needleless connectors / hubs with 70% alcohol for ≥15 seconds",
  "Maximal sterile barrier precautions during insertion","Chlorhexidine skin antisepsis (>0.5% CHG in 70% alcohol)",
  "Optimal catheter site selection per operator/paediatric guidance (adult subclavian preference does not transfer directly; femoral is commonly used in children)","Change IV tubing every 96 hours (blood / lipid lines: 24 hours)",
  "Sterile dressing changed every 5–7 days or when soiled / loose","No routine guidewire exchanges for suspected infection",
];
const CAUTI_BUNDLE = [
  "Daily assessment of catheter need — remove urinary catheter at earliest opportunity",
  "Maintain closed sterile drainage system — do not break circuit unless necessary",
  "Keep drainage bag below bladder level at all times","Proper securement to prevent movement / traction — avoid urethral trauma",
  "Ensure unobstructed urine flow and prevent kinking of tubing","Hand hygiene before and after any catheter manipulation",
  "Use aseptic technique for insertion and maintenance","Consider alternatives (intermittent catheterisation; condom catheter only where age/size-appropriate) when appropriate",
];

// ─── Advanced ICU Scores ──────────────────────────────────────────────────────
const FOUR_EYE = [
  {label:"4 — Eyelids open, tracking, blinking to command",value:4},{label:"3 — Eyelids open but not tracking",value:3},
  {label:"2 — Eyelids closed, open to loud voice",value:2},{label:"1 — Eyelids closed, open to pain",value:1},
  {label:"0 — Eyelids remain closed with pain",value:0},
];
const FOUR_MOTOR = [
  {label:"4 — Thumbs-up, fist, or peace sign to command",value:4},{label:"3 — Localizing to pain",value:3},
  {label:"2 — Flexion response to pain",value:2},{label:"1 — Extension response to pain",value:1},
  {label:"0 — No response to pain or generalized myoclonus",value:0},
];
const FOUR_BRAINSTEM = [
  {label:"4 — Pupil and corneal reflexes present",value:4},{label:"3 — One pupil wide and fixed",value:3},
  {label:"2 — Pupil or corneal reflexes absent",value:2},{label:"1 — Pupil and corneal reflexes absent",value:1},
  {label:"0 — Absent pupil, corneal, and cough reflexes",value:0},
];
const FOUR_RESP = [
  {label:"4 — Not intubated, regular breathing pattern",value:4},{label:"3 — Not intubated, Cheyne-Stokes breathing pattern",value:3},
  {label:"2 — Not intubated, irregular breathing",value:2},{label:"1 — Breathes above ventilator rate",value:1},
  {label:"0 — Breathes at ventilator rate or apnea",value:0},
];
function sipaThreshold(ageMonths: number) {
  // Acker et al., J Pediatr Surg 2015 — SIPA validated only for ages 4-16 yr (blunt trauma).
  if (ageMonths < 48 || ageMonths >= 204) return null;
  if (ageMonths < 84) return 1.22;
  if (ageMonths < 156) return 1.0;
  return 0.9;
}
const WAT1_PAST12 = [
  {label:"Loose/watery stools (past 12 hr)",points:1},{label:"Vomiting / retching / gagging (past 12 hr)",points:1},{label:"Temperature > 37.8°C for the majority of the previous 12 hr",points:1},
];
const WAT1_OBS2MIN = [
  {label:"State: Awake and distressed",points:1},{label:"Tremor — moderate/severe",points:1},{label:"Sweating",points:1},
  {label:"Uncoordinated or repetitive movements",points:1},{label:"Yawning or sneezing > 1 time",points:1},
];
const WAT1_STIMULUS = [
  {label:"Startle to touch — moderate/severe",points:1},{label:"Muscle tone increased",points:1},
];
const WAT1_CALM_TIME = [
  {label:"< 2 min",points:0},{label:"2 – 5 min",points:1},{label:"> 5 min",points:2},
];

// ─── Tool metadata ─────────────────────────────────────────────────────────────
// ─── Pain & Sedation scales (verified content — see nursing-scales-research.md) ──
// FLACC — Merkel et al., Pediatr Nurs 1997. Each category scored 0–2; total 0–10.
const FLACC_ITEMS: {name:string;options:string[]}[] = [
  {name:"Face",options:["No particular expression or smile","Occasional grimace or frown, withdrawn, disinterested","Frequent to constant quivering chin, clenched jaw"]},
  {name:"Legs",options:["Normal position or relaxed","Uneasy, restless, tense","Kicking, or legs drawn up"]},
  {name:"Activity",options:["Lying quietly, normal position, moves easily","Squirming, shifting back and forth, tense","Arched, rigid or jerking"]},
  {name:"Cry",options:["No cry (awake or asleep)","Moans or whimpers; occasional complaint","Crying steadily, screams or sobs, frequent complaints"]},
  {name:"Consolability",options:["Content, relaxed","Reassured by occasional touching, hugging or being talked to, distractible","Difficult to console or comfort"]},
];
// COMFORT-B — Ista et al., Pediatr Crit Care Med 2005 (audit S-9 citation fix). Six items scored 1–5 after a
// 2-minute observation; total 6–30. Only ONE of Respiratory response / Crying is scored.
const COMFORTB_FIXED: {name:string;options:string[]}[] = [
  {name:"Alertness",options:["Deeply asleep","Lightly asleep","Drowsy","Fully awake and alert","Hyperalert"]},
  {name:"Calmness / Agitation",options:["Calm","Slightly anxious","Anxious","Very anxious","Panicky"]},
];
const COMFORTB_RESP: string[] = ["No coughing and no spontaneous respiration","Spontaneous respiration with little or no response to ventilation","Occasional cough or resistance to ventilator","Actively breathes against ventilator or coughs regularly","Fights ventilator, cough or choking"];
const COMFORTB_CRYING: string[] = ["Quiet breathing, no crying","Sobbing or gasping","Moaning","Crying","Screaming"];
const COMFORTB_REST: {name:string;options:string[]}[] = [
  {name:"Physical movement",options:["No movement","Occasional, slight movements","Frequent, slight movements","Vigorous movement limited to extremities","Vigorous movements including torso and head"]},
  {name:"Muscle tone",options:["Muscles totally relaxed, no muscle tone","Reduced muscle tone","Normal muscle tone","Increased muscle tone and flexion of fingers and toes","Extreme muscle rigidity and flexion of fingers and toes"]},
  {name:"Facial tension",options:["Facial muscle totally relaxed","Facial muscle tone normal; no facial muscle tension evident","Tension evident in some facial muscles","Tension evident throughout facial muscles","Facial muscles contorted and grimacing"]},
];
// SAS — Riker Sedation-Agitation Scale, Riker et al., Crit Care Med 1999. Plain 1–7.
const SAS_LEVELS: {score:number;level:string;desc:string}[] = [
  {score:7,level:"Dangerous agitation",desc:"Pulling at ET tube, trying to remove catheters, climbing over bedrails, striking at staff, thrashing side-to-side"},
  {score:6,level:"Very agitated",desc:"Does not calm despite frequent verbal reminding of limits, requires physical restraints, may bite the ETT"},
  {score:5,level:"Agitated",desc:"Anxious or mildly agitated, attempts to sit up, calms down to verbal instructions"},
  {score:4,level:"Calm and cooperative",desc:"Calm, awakens easily, follows commands"},
  {score:3,level:"Sedated",desc:"Difficult to arouse; awakens to verbal stimuli or gentle shaking but drifts off again; follows simple commands"},
  {score:2,level:"Very sedated",desc:"Arouses to physical stimuli but does not communicate or follow commands"},
  {score:1,level:"Unarousable",desc:"Minimal or no response to noxious stimuli, does not communicate or follow commands"},
];
// Wong-Baker FACES — Wong & Baker 1988. Self-report faces scale, usually age ≥3 years.
// Six faces scored 0,2,4,6,8,10. Faces are drawn with react-native-svg (flat design).
const WONGBAKER_FACES: {score:number;label:string;band:string;hint:string;color:string}[] = [
  {score:0,label:"No hurt",band:"No pain",hint:"Routine reassessment",color:"#16A34A"},
  {score:2,label:"Hurts a little bit",band:"Mild pain",hint:"Comfort measures, reassess",color:"#65A30D"},
  {score:4,label:"Hurts a little more",band:"Mild pain",hint:"Comfort measures, reassess",color:"#D97706"},
  {score:6,label:"Hurts even more",band:"Moderate pain",hint:"Analgesia per orders, reassess",color:"#EA580C"},
  {score:8,label:"Hurts a whole lot",band:"Severe pain",hint:"Urgent analgesia, notify prescriber, close reassessment",color:"#DC2626"},
  {score:10,label:"Hurts worst",band:"Severe pain",hint:"Urgent analgesia, notify prescriber, close reassessment",color:"#DC2626"},
];
// Face artwork per score: head fill grades green → yellow → orange → red; the mouth
// curve flattens from a smile into a deep frown; 8 adds downturned brows, 10 adds
// raised inner brows + tears (crying).
const WB_FACE_ART: Record<number,{fill:string;stroke:string;mouth:string;brows?:string[];tears?:boolean}> = {
  0:{fill:"#4ADE80",stroke:"#16A34A",mouth:"M 30 60 Q 50 82 70 60"},
  2:{fill:"#A3E635",stroke:"#65A30D",mouth:"M 32 63 Q 50 76 68 63"},
  4:{fill:"#FACC15",stroke:"#CA8A04",mouth:"M 33 66 Q 50 71 67 66"},
  6:{fill:"#FB923C",stroke:"#EA580C",mouth:"M 33 69 Q 50 65 67 69"},
  8:{fill:"#F97316",stroke:"#C2410C",mouth:"M 30 68 Q 40 61 50 68 Q 60 75 70 68",brows:["M 26 34 L 44 38","M 74 34 L 56 38"]},
  10:{fill:"#EF4444",stroke:"#B91C1C",mouth:"M 30 77 Q 50 57 70 77",brows:["M 26 37 L 44 30","M 74 37 L 56 30"],tears:true},
};
function WongBakerFace({score,size}:{score:number;size:number}) {
  const art = WB_FACE_ART[score];
  const feature = "#1F2937";
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={46} fill={art.fill} stroke={art.stroke} strokeWidth={2.5}/>
      {art.brows?.map((d,i)=>(
        <Path key={i} d={d} stroke={feature} strokeWidth={3.5} strokeLinecap="round" fill="none"/>
      ))}
      <Circle cx={35} cy={44} r={4.2} fill={feature}/>
      <Circle cx={65} cy={44} r={4.2} fill={feature}/>
      {art.tears&&(<>
        <Ellipse cx={35} cy={58} rx={3.4} ry={6} fill="#38BDF8"/>
        <Ellipse cx={65} cy={58} rx={3.4} ry={6} fill="#38BDF8"/>
      </>)}
      <Path d={art.mouth} stroke={feature} strokeWidth={4} strokeLinecap="round" fill="none"/>
    </Svg>
  );
}
// ─── Braden Q & Humpty Dumpty (verified content — see nursing-scales-supplement.md) ──
// Braden Q — Curley et al., Nurs Res 2003. Seven subscales, each scored 1–4
// (1 = most impaired); total 7–28; ≤16 = at risk. Albumin printed in g/dL.
const BRADENQ_SUBSCALES: {name:string;options:string[]}[] = [
  {name:"Mobility",options:[
    "Completely immobile: does not make even slight changes in body or extremity position without assistance",
    "Very limited: makes occasional slight changes in body or extremity position but unable to completely turn self",
    "Slightly limited: makes frequent though slight changes in body or extremity position independently",
    "No limitations: makes major and frequent changes in position without assistance"]},
  {name:"Activity",options:[
    "Bedfast: confined to bed",
    "Chair fast: ability to walk severely limited or nonexistent; cannot bear own weight and/or must be assisted into chair or wheelchair",
    "Walks occasionally: walks occasionally during day, but for very short distances, with or without assistance; spends majority of each shift in bed or chair",
    "Walks frequently: all patients too young to ambulate OR walks outside the room at least twice a day and inside room at least once every 2 hours during waking hours"]},
  {name:"Sensory Perception",options:[
    "Completely limited: unresponsive (does not moan, flinch, or grasp) to painful stimuli due to diminished level of consciousness or sedation, OR limited ability to feel pain over most of body surface",
    "Very limited: responds only to painful stimuli; cannot communicate discomfort except by moaning or restlessness, OR has a sensory impairment which limits the ability to feel pain or discomfort over ½ of body",
    "Slightly limited: responds to verbal commands, but cannot always communicate discomfort or need to be turned, OR has some sensory impairment which limits ability to feel pain or discomfort in 1 or 2 extremities",
    "No impairment: responds to verbal commands; has no sensory deficit which limits ability to feel or communicate pain or discomfort"]},
  {name:"Moisture",options:[
    "Constantly moist: skin kept moist almost constantly by perspiration, urine, drainage etc.; dampness detected every time patient is moved or turned",
    "Very moist: skin often, but not always, moist; linen must be changed at least every 8 hours",
    "Occasionally moist: skin occasionally moist, requiring a linen change every 12 hours",
    "Rarely moist: skin usually dry; routine diaper changes; linen only requires changing every 24 hours"]},
  {name:"Friction–Shear",options:[
    "Significant problem: spasticity, contracture, itching or agitation leads to almost constant thrashing and friction; requires moderate to maximum assistance in moving; complete lifting without sliding against sheets is impossible; frequently slides down in bed or chair, requiring frequent repositioning with maximum assistance",
    "Problem: moves feebly or requires minimum assistance; during a move skin probably slides to some extent against sheets, chair, restraints or other devices; maintains relatively good position in chair or bed most of the time but occasionally slides down",
    "Potential problem: moves in bed and in chair independently and has sufficient muscle strength to lift up completely during a move; maintains good position in bed or chair at all times",
    "No apparent problem: moves in bed and chair independently and can be lifted completely during a position change; maintains good position at all times"]},
  {name:"Nutrition",options:[
    "Very poor: NPO and/or maintained on clear liquids or IVs for more than 5 days, OR albumin <2.5 g/dL, OR never eats a complete meal; rarely eats more than ½ of any food offered; protein intake includes only 2 servings of meat or dairy products per day; takes fluids poorly; does not take a liquid dietary supplement",
    "Inadequate: is on liquid diet or tube feedings/TPN which provide inadequate calories and minerals for age, OR albumin <3 g/dL, OR rarely eats a complete meal and generally eats only about ½ of any food offered; protein intake includes only 3 servings of meat or dairy products per day; occasionally will take a dietary supplement",
    "Adequate: is on tube feedings or TPN which provide adequate calories and minerals for age, OR eats over half of most meals; eats a total of 4 servings of protein (meat, dairy products) each day; occasionally will refuse a meal but will usually take a supplement if offered",
    "Excellent: is on a normal diet providing adequate calories for age (e.g., eats/drinks most of every meal/feeding); never refuses a meal; usually eats a total of 4 or more servings of meat and dairy products; occasionally eats between meals; does not require supplementation"]},
  {name:"Tissue Perfusion & Oxygenation",options:[
    "Extremely compromised: hypotensive (MAP <50 mmHg; <40 in a newborn) OR the patient does not physiologically tolerate position changes",
    "Compromised: normotensive; oxygen saturation may be <95% OR hemoglobin may be <10 g/dL OR capillary refill may be >2 seconds; serum pH is <7.40",
    "Adequate: normotensive; oxygen saturation may be <95% OR hemoglobin may be <10 g/dL OR capillary refill may be >2 seconds; serum pH is normal",
    "Excellent: normotensive; oxygen saturation >95%; normal hemoglobin; capillary refill <2 seconds"]},
];
const BRADENQ_PREVENTION: string[] = [
  "Follow a regular repositioning schedule",
  "Use an appropriate support surface",
  "Inspect skin regularly, including under devices",
  "Check device sites — tubes, masks, leads, splints",
  "Review nutrition and hydration",
];
// Humpty Dumpty Falls Scale — Hill-Rodriguez et al., J Spec Pediatr Nurs 2009.
// Seven parameters, pick ONE criterion each; total 7–23; ≥12 = high risk.
const HDFS_PARAMS: {name:string;options:{label:string;points:number}[]}[] = [
  {name:"Age",options:[
    {label:"<3 years",points:4},{label:"3 to <7 years",points:3},{label:"7 to <13 years",points:2},{label:"≥13 years",points:1}]},
  {name:"Gender",options:[
    {label:"Male",points:2},{label:"Female",points:1}]},
  {name:"Diagnosis",options:[
    {label:"Neurological diagnosis",points:4},
    {label:"Alterations in oxygenation (respiratory diagnosis, dehydration, anemia, anorexia, syncope, dizziness, etc.)",points:3},
    {label:"Psych / behavioral disorders",points:2},
    {label:"Other diagnosis",points:1}]},
  {name:"Cognitive Impairments",options:[
    {label:"Not aware of limitations",points:3},{label:"Forgets limitations",points:2},{label:"Oriented to own ability",points:1}]},
  {name:"Environmental Factors",options:[
    {label:"History of falls, OR infant-toddler placed in bed",points:4},
    {label:"Patient uses assistive devices, OR infant-toddler in crib / furniture / lighting",points:3},
    {label:"Patient placed in bed",points:2},
    {label:"Outpatient area",points:1}]},
  {name:"Response to Surgery / Sedation / Anesthesia",options:[
    {label:"Within 24 hours",points:3},{label:"Within 48 hours",points:2},{label:"More than 48 hours / none",points:1}]},
  {name:"Medication Usage",options:[
    {label:"Multiple (2 or more) of: sedatives (excluding ICU patients sedated and paralyzed), hypnotics, barbiturates, phenothiazines, antidepressants, laxatives/diuretics, narcotics",points:3},
    {label:"One of the medications listed above",points:2},
    {label:"Other medications / none",points:1}]},
];
const HDFS_LOW_RISK: string[] = [
  "Orient patient to the room",
  "Bed in low position, brakes on",
  "Side rails ×2 or ×4 up — assess gaps for entrapment",
  "Non-skid footwear for ambulating patients; appropriate-size clothing",
  "Assess elimination needs and assist as needed",
  "Call light within reach — educate patient/family on its use",
  "Environment clear of unused equipment and hazards; furniture in place",
  "Assess lighting; leave nightlight on",
  "Patient & family education available",
  "Document fall-prevention teaching in the plan of care",
];
const HDFS_HIGH_RISK: string[] = [
  "Identify patient with a “Humpty Dumpty” armband (if ambulatory) and a sign at head of bed/crib",
  "Educate patient/parents on falls-protocol precautions",
  "Check patient at minimum every 1 hour",
  "Accompany patient with ambulation",
  "Place patient in a developmentally appropriate bed",
  "Consider moving the patient closer to the nurses' station",
  "Assess need for 1:1 supervision",
  "Evaluate medication administration times",
  "Remove all unused equipment from the room",
  "Keep bed in the lowest position",
  "Document in the education record / high-risk care plan",
];

// ─── Fluid Balance (I/O chart) ────────────────────────────────────────────────
const IO_INTAKE_TYPES: string[] = ["IV fluids","Enteral feed","Oral","IV meds & flushes","Blood products"];
const IO_OUTPUT_TYPES: string[] = ["Urine","NG aspirate","Drain","Stool","Vomitus","Insensible / other"];
interface IOEntry { id:string; kind:"in"|"out"; type:string; volume:number; time:string }

const TOOL_META: Record<string,{title:string;icon:string;color:string;subtitle:string}> = {
  growth:{title:"Growth Charts",icon:"bar-chart-2",color:"#0D9488",subtitle:"WHO Child Growth Standards"},
  vis:{title:"VIS / Cardiac",icon:"heart",color:"#E53E3E",subtitle:"Vasoactive-Inotropic Score"},
  bundles:{title:"PICU Care Bundles",icon:"check-square",color:"#7C3AED",subtitle:"ICU daily checklists"},
  fluids:{title:"IV Fluids",icon:"droplet",color:"#14B8A6",subtitle:"Holliday-Segar · Dehydration · DKA"},
  electrolytes:{title:"Electrolyte Correction",icon:"zap",color:"#0D9488",subtitle:"K⁺ / Na⁺ correction — opens the protocol section"},
  gcs:{title:"Pediatric GCS",icon:"activity",color:"#16A34A",subtitle:"Modified GCS for children & infants"},
  scores:{title:"ICU Scores",icon:"activity",color:"#FF4C60",subtitle:"FOUR · OSI · SIPA · WAT-1"},
  renal:{title:"Renal & Hepatic",icon:"shield",color:"#DC2626",subtitle:"Dose adjustments by organ function"},
  pews:{title:"PEWS Score",icon:"activity",color:"#FF4C60",subtitle:"Brighton PEWS · age-banded HR/RR · standard escalation"},
  apgar:{title:"APGAR Score",icon:"heart",color:"#EC4899",subtitle:"Neonatal assessment at 1 & 5 min"},
  // ── New: Clinical Calculators ──────────────────────────────────────────────
  gir:{title:"GIR Calculator",icon:"droplet",color:"#14B8A6",subtitle:"Glucose Infusion Rate · mg/kg/min"},
  "big-score":{title:"BIG Score",icon:"trending-up",color:"#DC2626",subtitle:"Pediatric Trauma Mortality Prediction"},
  "phoenix-sepsis":{title:"Phoenix Sepsis Score 2024",icon:"activity",color:"#7C3AED",subtitle:"Schlapbach et al. JAMA 2024 Criteria"},
  // ── New: ICU Protocols ─────────────────────────────────────────────────────
  "streptokinase-empyema":{title:"Streptokinase — Empyema",icon:"shield",color:"#0D9488",subtitle:"Intrapleural Fibrinolysis Protocol"},
  // ── Ventilator & ABG Management ────────────────────────────────────────────
  "ventilator":{title:"Ventilator & ABG Management",icon:"wind",color:"#2563EB",subtitle:"PALICC 2023 · Harriet Lane · Hamilton C3"},
  "lab-scan":{title:"Lab Scan — Report Reader",icon:"file-text",color:"#0891B2",subtitle:"Photo or typed values · confirm → flags · history · calcs · X-Ray + ECG"},
  "ai-assistant":{title:"PeadsCal Assistant",icon:"message-circle",color:"#7C3AED",subtitle:"App data answers · dose verify · gap list"},
  "dose-chart":{title:"Patient Dose Chart",icon:"file-text",color:"#0D9488",subtitle:"One patient · emergency drugs + infusions · share/print"},
  "quiz":{title:"Quiz Mode",icon:"help-circle",color:"#7C3AED",subtitle:"MCQs built from the formulary · offline practice"},
  "syringe-timer":{title:"Syringe Timer",icon:"clock",color:"#0891B2",subtitle:"How long the syringe will last — in-app estimate"},
  "vent-starter":{title:"Vent Starter Card",icon:"wind",color:"#2563EB",subtitle:"Vt · rate guide · PEEP start · Harriet Lane 24e"},
  "vent-calc":{title:"Vent Calculations",icon:"wind",color:"#2563EB",subtitle:"Every ventilator formula · computed live · sources shown"},
  "ward-summary":{title:"Ward Handover Summary",icon:"clipboard",color:"#059669",subtitle:"Saved patients on one shareable sheet"},
  "vial-check":{title:"Vial Photo Check",icon:"camera",color:"#D97706",subtitle:"Read the label · confirm · compare with the formulary"},
  "my-notes":{title:"My Notes",icon:"edit-3",color:"#DB2777",subtitle:"Your notes · on this device only"},
  "backup":{title:"Data Backup",icon:"save",color:"#64748B",subtitle:"Profiles + lab history · export / import"},
  "library":{title:"My Library",icon:"book",color:"#64748B",subtitle:"Built-in documents · your bookmarks"},
  // ── New: Nursing batch ─────────────────────────────────────────────────────
  "pain-sedation":{title:"Pain & Sedation Scores",icon:"thermometer",color:"#DB2777",subtitle:"FLACC · COMFORT-B · SAS (Riker) · Faces"},
  "fluid-balance":{title:"Fluid Balance — I/O Chart",icon:"clipboard",color:"#0369A1",subtitle:"Intake & Output · Urine mL/kg/hr"},
  "braden-q":{title:"Braden Q — Pressure Injury Risk",icon:"layers",color:"#B45309",subtitle:"7 subscales · Total 7–28 · ≤16 at risk"},
  "humpty-dumpty":{title:"Humpty Dumpty — Falls Risk",icon:"alert-triangle",color:"#65A30D",subtitle:"Score 7–23 · ≥12 high risk · Falls prevention (AOP.02.00)"},
  // ── PCICU / Cardiac Surgery batch ──────────────────────────────────────────
  pcicu:{title:"PCICU · Cardiac Surgery",icon:"heart",color:"#E53E3E",subtitle:"Post-op cardiac hub · ICU Cardiac Information Folder"},
  "lesion-pathways":{title:"Lesion Post-Op Pathways",icon:"heart",color:"#E53E3E",subtitle:`${LESIONS.length} operations · SpO2 targets · ICU Cardiac Information Folder`},
  handover:{title:"STICH Handover",icon:"repeat",color:"#0D9488",subtitle:"Theatre → ICU handover · S.T.I.C.H. protocol"},
  jet:{title:"JET Protocol",icon:"activity",color:"#DC2626",subtitle:"Junctional ectopic tachycardia · post-op"},
  lcos:{title:"Low Cardiac Output (LCOS)",icon:"trending-down",color:"#EA580C",subtitle:"CO = HR × SV · recognise & first steps"},
  "postop-htn":{title:"Post-Op Hypertension",icon:"trending-up",color:"#B45309",subtitle:"BP limits · esmolol & SNP titration"},
  "pht-crisis":{title:"Pulmonary Hypertension Crisis",icon:"wind",color:"#7C3AED",subtitle:"Crisis signs & immediate actions"},
  pacing:{title:"Epicardial Pacing Helper",icon:"zap",color:"#0369A1",subtitle:"Modes · hourly record · threshold checks"},
  "drain-tracker":{title:"Chest Drain Tracker",icon:"clipboard",color:"#0369A1",subtitle:"Drain losses mL/kg · removal analgesia"},
  "open-chest":{title:"Open Chest & Closure",icon:"unlock",color:"#B91C1C",subtitle:"Open-chest care · PICU chest closure"},
  "blood-products":{title:"Post-Bypass Blood Products",icon:"droplet",color:"#B91C1C",subtitle:"PRBC · FFP · platelets · cryoprecipitate"},
  // ── Dose verification (was missing — header fell back to generic "Tool") ──
  "dose-check":{title:"Dose Double-Check",icon:"check-circle",color:"#059669",subtitle:"Verify a prepared dose · weight-based range check"},
  // ── v14 hubs ───────────────────────────────────────────────────────────────
  "waveform-guide":{title:"Waveform Guide",icon:"activity",color:"#2563EB",subtitle:"Ventilator waveforms & loops — inside the Ventilator tool"},
  "study":{title:"Study & Learning",icon:"book-open",color:"#7C3AED",subtitle:"Illustrated topics · flashcards · daily pearl"},
  "patient-safety":{title:"Patient Safety — JCI IPSG",icon:"shield",color:"#059669",subtitle:"IPSG 8th edition · 5 goals · falls under AOP.02.00"},
};

// ─── Sub-components ───────────────────────────────────────────────────────────
function Row({label,value,isDark}:{label:string;value:string;isDark:boolean}) {
  return (
    <View style={{flexDirection:"row",justifyContent:"space-between",paddingVertical:4}}>
      <Text style={{fontSize: Math.round(13 * activeTextScale),color:isDark?"#83ACA1":"#64748B"}}>{label}</Text>
      <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:isDark?"#C9E8DF":"#0D1B2A"}}>{value}</Text>
    </View>
  );
}

function GCSOption({options,selected,onSelect,isDark}:{options:{val:number;label:string}[];selected:number;onSelect:(v:number)=>void;isDark:boolean}) {
  return (
    <View style={{gap:6,marginBottom:8}}>
      {options.map(o=>(
        <TouchableOpacity key={o.val} onPress={()=>onSelect(o.val)}
          style={{flexDirection:"row",alignItems:"center",gap:10,padding:10,borderRadius:10,borderWidth:1.5,
            backgroundColor:selected===o.val?C.tint+"22":isDark?"#0F1F2E":"#F8FAFC",
            borderColor:selected===o.val?C.tint:isDark?"#1D5243":"#E2E8F0"}}>
          <View style={{width:18,height:18,borderRadius:9,borderWidth:2,justifyContent:"center",alignItems:"center",
            borderColor:selected===o.val?C.tint:isDark?"#3D5470":"#CBD5E1"}}>
            {selected===o.val&&<View style={{width:8,height:8,borderRadius:4,backgroundColor:C.tint}}/>}
          </View>
          <Text style={{flex:1,fontSize: Math.round(13 * activeTextScale),color:isDark?"#CBD5E1":"#334155"}}>{o.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function Chip({label,color,selected,onPress,isDark}:{label:string;color:string;selected:boolean;onPress:()=>void;isDark:boolean}) {
  return (
    <TouchableOpacity onPress={onPress}
      style={{paddingHorizontal:12,paddingVertical:7,borderRadius:20,borderWidth:1.5,
        backgroundColor:selected?color:isDark?"#041B16":"#F1F5F9",
        borderColor:selected?color:isDark?"#2D4456":"#CBD5E1"}}>
      <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"600",color:selected?"#FFF":isDark?"#83ACA1":"#64748B"}}>{label}</Text>
    </TouchableOpacity>
  );
}

function ScenarioFluidPanel({scenario,kCl,isDark,textMuted,textPrimary}:{scenario:string;kCl:boolean;isDark:boolean;textMuted:string;textPrimary:string}) {
  const data:Record<string,{fluid:string;alert:string;alertColor:string;bg:string;border:string}> = {
    neonatal:{fluid:"Day-of-life / birth-weight based (HL Table 18.3 below) — Holliday-Segar is NOT suitable <14 days. Hypotonic fluid only <28 days per HL/AAP.",alert:"Monitor blood glucose; GIR term ≈3–5, preterm ≈5–6 mg/kg/min (HL Ch.18).",alertColor:"#7C3AED",bg:isDark?"#1A0A2E":"#F3E8FF",border:isDark?"#7C3AED":"#D8B4FE"},
    maintenance:{fluid:`Isotonic maintenance: D5 0.9% NaCl (or isotonic balanced fluid with dextrose)${kCl?" + 20 mEq/L KCl":" — add 20 mEq/L KCl once urine output established"}`,alert:"AAP 2018 / HL Ch.11: isotonic maintenance for 28 days–18 yr. D5 0.45% NaCl is NOT a co-equal option (hyponatraemia risk); exceptions need specialist input. No KCl until urine output established / if hyperkalaemia or anuric renal failure.",alertColor:"#14B8A6",bg:isDark?"#041B16":"#EFF6FF",border:isDark?"#14B8A6":"#BFDBFE"},
    dehydration:{fluid:`Isotonic fluid (0.9% NaCl / balanced crystalloid; add dextrose per protocol)${kCl?" + 20 mEq/L KCl once urine output established":""}`,alert:"Replace deficit over ~24 hr (half remaining deficit in first 8 hr incl. bolus, half over next 16 hr) + maintenance + ongoing losses (HL Table 11.7). Sodium-specific plans for dysnatraemia — check Na and correct at safe rates.",alertColor:"#14B8A6",bg:isDark?"#041B16":"#EFF6FF",border:isDark?"#14B8A6":"#BFDBFE"},
    resuscitation:{fluid:"0.9% NaCl or Ringer's Lactate (10–20 mL/kg bolus)",alert:"Reassess after each bolus. Caution: check serum calcium if massive transfusion / blood products run with RL.",alertColor:"#DC2626",bg:isDark?"#450A0A":"#FEE2E2",border:isDark?"#DC2626":"#FCA5A5"},
    dka:{fluid:"DKA (HL eFig 10.1 summary — full protocol, not this panel): 10–20 mL/kg NS over 1 hr, then maintenance + deficit over 48 hr (typically ~1.5× maintenance), two-bag system",alert:"Insulin 0.1 unit/kg/hr (consider 0.05 if <2 yr); hold K until voiding and K<5.5, then K acetate/phosphate per protocol; hourly glucose, 2-hourly gases/electrolytes; watch for cerebral oedema. Follow the full local/HL DKA protocol.",alertColor:"#DC2626",bg:isDark?"#450A0A":"#FEE2E2",border:isDark?"#DC2626":"#FCA5A5"},
  };
  const d=data[scenario]||data.maintenance;
  return (
    <View style={{borderRadius:12,padding:12,borderWidth:1.5,marginTop:10,backgroundColor:d.bg,borderColor:d.border}}>
      <Text style={{fontSize: Math.round(11 * activeTextScale),color:textMuted,fontWeight:"700",marginBottom:4}}>RECOMMENDED FLUID</Text>
      <Text style={{fontSize: Math.round(14 * activeTextScale),fontWeight:"800",color:d.alertColor}}>{d.fluid}</Text>
      {d.alert?(
        <View style={{flexDirection:"row",alignItems:"center",gap:6,marginTop:6}}>
          <Feather name="alert-triangle" size={14} color={d.alertColor}/>
          <Text style={{flex:1,fontSize: Math.round(12 * activeTextScale),color:d.alertColor}}>{d.alert}</Text>
        </View>
      ):null}
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function ToolDetailScreen() {
  const { id, lesion } = useLocalSearchParams<{ id: string; lesion?: string }>();
  const { isDark } = useTheme();
  const { weight, weightConfirmed, age: ctxAge, ageConfirmed: ctxAgeConfirmed } = useWeight();
  const { isFav, toggleFav } = useFavorites();
  const { textScale } = usePreferences();
  activeTextScale = textScale;

  const bg   = isDark ? "#06231D" : "#F0F4F8";
  const card = isDark ? "#0B352B" : "#FFFFFF";
  const border = isDark ? "#1D5243" : "#E2E8F0";
  const tp   = isDark ? "#C9E8DF" : "#0D1B2A";
  const tm   = isDark ? "#83ACA1" : "#8A9BB0";
  const inputBg = isDark ? "#041B16" : "#F8FAFC";

  const meta = TOOL_META[id ?? ""] ?? { title:"Tool", icon:"tool", color:C.tint, subtitle:"" };

  // ── Growth state ──────────────────────────────────────────────────────────
  const [growthSex, setGrowthSex] = useState<"M"|"F"|null>(null); // never pre-selected
  // ── Dose Double-Check (Point 3) ──
  const [dcQuery, setDcQuery] = useState("");
  const [dcDrugId, setDcDrugId] = useState<string>("");
  const [dcDoseIdx, setDcDoseIdx] = useState(0);
  const [dcAmount, setDcAmount] = useState("");
  const [dcUnit, setDcUnit] = useState("mg");
  const [dcAgeMonths, setDcAgeMonths] = useState("");
  const [dcDosesPerDay, setDcDosesPerDay] = useState("");
  const [dcRoute, setDcRoute] = useState("");
  const [dcCumulative, setDcCumulative] = useState("");
  const [growthAge, setGrowthAge] = useState("");
  const [growthAgeUnit, setGrowthAgeUnit] = useState<"months"|"years">("months");
  const [growthWeight, setGrowthWeight] = useState(weightConfirmed?weight.toString():"");
  useSyncedWeightText(setGrowthWeight); // follow patient changes; clear on unconfirm (M1)
  const [growthEdema, setGrowthEdema] = useState(false);
  const [growthMuac, setGrowthMuac] = useState("");
  type GrowthEntry = {id:string;date:string;ageMonths:number;weight:number;zscore:number;band:number;sex:"M"|"F"};
  const [growthEntries, setGrowthEntries] = useState<GrowthEntry[]>([]);
  const growthAgeMonths = growthAgeUnit==="years" ? (strictNumber(growthAge)||0)*12 : strictNumber(growthAge)||0;
  const growthWeightNum = strictNumber(growthWeight)||0;
  const growthAgeValid = growthAgeMonths>0 && growthAgeMonths<=216; // WHO table ends at 216 mo — a 25-yr-old must not get a centile vs the 216-mo anchor
  const growthTable = growthSex==="M" ? WHO_W_BOYS : WHO_W_GIRLS;
  // Interpolated between anchor rows, anchors labelled (reaudit-
  // loop4-2 M3) — never nearest-anchor scored as the entered age.
  const growthInterp = growthSex!==null&&growthAgeValid ? interpolateAnchorRefs(growthAgeMonths,growthTable) : null;
  const growthRefs = growthInterp?.refs ?? null;
  const growthWtPlausible = isPlausibleWeightKg(growthWeightNum);
  const growthResult = growthRefs&&growthWtPlausible ? estimatePercentile(growthWeightNum,growthRefs) : null;
  const growthNutrition = nutritionClass({ muacMm: growthMuac ? strictNumber(growthMuac) : undefined, ageMonths: growthAgeMonths > 0 ? growthAgeMonths : undefined, bilateralOedema: growthEdema });
  // MUAC entered but unusable (reaudit-loop5-2 M5): cm entry (11.5),
  // age blank, or age outside 6-59 mo rendered NOTHING — silent like
  // "assessed, not malnourished" beside a green weight-for-age.
  const growthMuacWarning = growthMuac.trim() === "" ? null
    : !inPlausibleRange(strictNumber(growthMuac), 50, 300)
      ? `MUAC "${growthMuac.trim()}" is not a plausible MUAC in mm (50–300) — 11.5 is cm; enter mm (e.g. 115). SAM/MAM was NOT assessed from this entry.`
      : !(growthAgeMonths >= 6 && growthAgeMonths <= 59)
        ? `MUAC entered but age ${growthAge.trim() === "" ? "is blank" : `(${Math.round(growthAgeMonths)} mo) is outside 6–59 months`} — MUAC SAM/MAM criteria apply only at 6–59 mo. SAM/MAM was NOT assessed; this is not a "not malnourished" result.`
        : null;
  const lastEntry = growthEntries.length>0 ? growthEntries[growthEntries.length-1] : null;
  // Saved entries are not patient-bound (persisted-chart census):
  // trend/FTT vs the last saved entry could compare two different
  // children. Require explicit same-child confirmation (default off
  // every mount) + same sex + chronological age before any trend.
  const [growthSameChild,setGrowthSameChild] = useState(false);
  const growthTrendOk = growthSameChild&&!!lastEntry&&lastEntry.sex===growthSex&&lastEntry.ageMonths<=growthAgeMonths;
  const fttAlert = !!(growthTrendOk&&growthResult&&(lastEntry!.band-growthResult.band)>=1);
  const zTrend = growthTrendOk&&growthResult ? growthResult.zscore-lastEntry!.zscore : null;

  const growthClearedBeforeLoadRef = useRef(false);
  // Save-before-load (loop12-2 m2): persisting the launch-window
  // list alone overwrote stored entries depending on read/write
  // order. Persist is deferred until the load merge lands.
  const growthLoadedRef = useRef(false);
  const growthDirtyBeforeLoadRef = useRef(false);
  // Read-failure guard (loop15-2 M-B): ordinary persists after a
  // failed read suppress + retry-merge until the stored entries
  // are actually read — suppression never expires after one
  // write. Explicit clear wins whole.
  const growthPersistSuppressRef = useRef(false);
  const growthRetryInFlightRef = useRef(false);
  const growthEntriesRef = useRef<GrowthEntry[]>([]);
  const parseGrowthStored = (raw:string|null):GrowthEntry[] => {
    if (!raw) return [];
    try{ const arr=JSON.parse(raw); if(Array.isArray(arr)) return arr.filter((e:any)=>e&&typeof e.date==="string"&&Number.isFinite(e.ageMonths)&&e.ageMonths>=0&&e.ageMonths<=216&&isPlausibleWeightKg(e.weight)&&Number.isFinite(e.zscore)&&Math.abs(e.zscore)<=6&&Number.isFinite(e.band)&&(e.sex==="M"||e.sex==="F")); }catch{}
    return [];
  };
  // Retry-merge (M-B): stored entries union with session saves
  // (by id); failure keeps suppression for the next save.
  const retryGrowthRead = () => {
    if (!growthPersistSuppressRef.current || growthRetryInFlightRef.current) return;
    growthRetryInFlightRef.current = true;
    AsyncStorage.getItem("growth_entries_v1").then(raw=>{
      if (!growthPersistSuppressRef.current || growthClearedBeforeLoadRef.current) return; // clear won
      const stored = parseGrowthStored(raw);
      const merged = [...stored.filter((e:any)=>!growthEntriesRef.current.some(x=>x.id===e.id)),...growthEntriesRef.current].slice(-8);
      growthPersistSuppressRef.current = false;
      growthEntriesRef.current = merged;
      setGrowthEntries(merged);
      AsyncStorage.setItem("growth_entries_v1",JSON.stringify(merged)).catch(()=>{});
    }).catch(()=>{ /* still unread: keep suppressing */ })
      .finally(()=>{ growthRetryInFlightRef.current = false; });
  };
  useEffect(()=>{
    AsyncStorage.getItem("growth_entries_v1").then(raw=>{
      let merged = growthEntriesRef.current;
      if (raw && !growthClearedBeforeLoadRef.current) { const stored=parseGrowthStored(raw);
        // Load merge (census): an entry saved in the launch window
        // is kept, never overwritten by the stored list.
        merged = growthEntriesRef.current.length?[...stored.filter((e:any)=>!growthEntriesRef.current.some(x=>x.id===e.id)),...growthEntriesRef.current].slice(-8):stored; }
      growthEntriesRef.current = merged;
      setGrowthEntries(merged);
      growthLoadedRef.current = true;
      // Clear-then-save before load (loop13-2 m1): merged already
      // excludes the cleared stored list, so a dirty save after
      // the clear must persist — the old !cleared condition left
      // the new entry in state only, lost on next launch.
      if (growthDirtyBeforeLoadRef.current)
        AsyncStorage.setItem("growth_entries_v1",JSON.stringify(merged)).catch(()=>{});
    }).catch(()=>{
      growthLoadedRef.current = true;
      // Failed read (M-B): persisting the save-only list would
      // erase unread stored entries. Only clear-then-save (stored
      // already removed by the explicit clear) persists here;
      // otherwise suppression stands + retry-merge is attempted,
      // however many saves happen before a read succeeds.
      if (growthClearedBeforeLoadRef.current) {
        if (growthDirtyBeforeLoadRef.current)
          AsyncStorage.setItem("growth_entries_v1",JSON.stringify(growthEntriesRef.current)).catch(()=>{});
      } else {
        growthPersistSuppressRef.current = true;
        if (growthDirtyBeforeLoadRef.current) { growthDirtyBeforeLoadRef.current = false; retryGrowthRead(); }
      }
    });
  },[]);

  const saveGrowthEntry = async () => {
    if (!growthResult||growthSex===null||growthWeightNum<=0||!growthAgeValid) return;
    const entry:GrowthEntry = {id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),date:new Date().toLocaleDateString("en-GB"),ageMonths:Math.round(growthAgeMonths),weight:growthWeightNum,zscore:growthResult.zscore,band:growthResult.band,sex:growthSex};
    const updated=[...growthEntriesRef.current,entry].slice(-8);
    growthEntriesRef.current = updated;
    setGrowthEntries(updated);
    if (!growthLoadedRef.current) { growthDirtyBeforeLoadRef.current = true; return; }
    if (growthPersistSuppressRef.current && !growthClearedBeforeLoadRef.current) {
      retryGrowthRead(); // M-B: suppress + retry-merge, never expire after one save
      return;
    }
    await AsyncStorage.setItem("growth_entries_v1",JSON.stringify(updated));
  };
  const clearGrowthEntries = async () => {
    growthClearedBeforeLoadRef.current = true; // clear-before-load never resurrects
    growthPersistSuppressRef.current = false; // explicit clear wins (M-B)
    growthEntriesRef.current = [];
    setGrowthEntries([]);
    await AsyncStorage.removeItem("growth_entries_v1");
  };

  // ── VIS state ────────────────────────────────────────────────────────────
  const [vis, setVis] = useState({dopa:"",dobu:"",epi:"",mil:"",vaso:"",norepi:""});
  const visNum = (s: string) => (s.trim() === "" ? undefined : strictNumber(s));
  const visScoreValue = calcVisScore({ dopamine: visNum(vis.dopa), dobutamine: visNum(vis.dobu), epinephrine: visNum(vis.epi), milrinone: visNum(vis.mil), vasopressinUnitsKgHr: visNum(vis.vaso), norepinephrine: visNum(vis.norepi) });
  const visResult = visScoreValue === null
    ? { label: "Invalid/implausible input — check doses (negative or decimal/unit slip); no VIS calculated", color: "#DC2626" }
    : visScoreValue === 0
      ? { label: "No vasoactive support entered", color: "#16A34A" }
      : visScoreValue >= 20
        ? { label: "≥20 — 'high' maximum VIS in the first-24-hr post infant cardiac surgery derivation context", color: "#EA580C" }
        : { label: "Below 20 (derivation-context threshold — see note)", color: "#D97706" };

  // ── Fluids state ──────────────────────────────────────────────────────────
  const [fluidWt,setFluidWt] = useState(weightConfirmed?weight.toString():"");
  useSyncedWeightText(setFluidWt); // follow patient changes; clear on unconfirm (M1)
  const [dehydPct,setDehydPct] = useState<5|10|15|null>(null); // severity is assessed, never pre-selected
  const [maintTarget,setMaintTarget] = useState<100|75|66|50>(100);
  const [scenario,setScenario] = useState<"maintenance"|"neonatal"|"dehydration"|"resuscitation"|"dka">("maintenance");
  const [kClToggle,setKClToggle] = useState(false);
  const [urineEstablished,setUrineEstablished] = useState(false);
  const [kclBlockedMsg,setKclBlockedMsg] = useState(false);
  const [bolusGiven,setBolusGiven] = useState("");
  const [neoDay,setNeoDay] = useState("");
  const [neoBirthWt,setNeoBirthWt] = useState("");
  const fluidWtRaw = strictNumber(fluidWt)||0;
  const fluidWtNum = fluidWtRaw; // never silently cap (audit C-6)
  // Absurd weight blocks (reaudit-loop4-2 M5 sweep): 1000 kg printed a
  // huge maintenance rate with only a warning. 100-150 still warns
  // below; outside 0.5-150 no volumes are calculated.
  const fluidWtPlausible = isPlausibleWeightKg(fluidWtNum);
  const rawMaint = fluidWtPlausible ? hollidaySegar(fluidWtNum) : null;
  const multiplier = maintTarget/100;
  const maintenance = rawMaint ? {daily:Math.round(rawMaint.daily*multiplier),hourly:+(rawMaint.hourly*multiplier).toFixed(1),hourly421:+(rawMaint.hourly421*multiplier).toFixed(1)} : null;
  const deficit = fluidWtPlausible&&dehydPct!==null ? Math.round((dehydPct/100)*fluidWtNum*1000) : 0;
  const bolusNum = Math.max(0,strictNumber(bolusGiven)||0);
  const remainingDeficit = Math.max(0,deficit-bolusNum);
  const deficitFirst8Rate = maintenance ? +((remainingDeficit/2)/8+maintenance.hourly).toFixed(1) : 0;
  const deficitNext16Rate = maintenance ? +((remainingDeficit/2)/16+maintenance.hourly).toFixed(1) : 0;
  const neoDayNum = strictNumber(neoDay)||0, neoBirthWtNum = strictNumber(neoBirthWt)||0;
  // Absolute mL/day only from a VALIDATED weight cross-checked against
  // birthweight (reaudit-loop5-2 M2): birthweight 1200 g + fluid
  // weight 100 kg printed 14,000 mL/day; 1000 kg printed 140,000.
  // Current weight must be plausible AND within 0.7x-1.6x birthweight
  // (neonatal loss/gain over 28 days); otherwise per-kg range only.
  const neoWtKg = fluidWtNum;
  const neoBirthKg = neoBirthWtNum / 1000;
  const neoWtConsistent = fluidWtPlausible && neoBirthKg > 0 && neoWtKg >= neoBirthKg * 0.7 && neoWtKg <= neoBirthKg * 1.6;
  const neoEnteredInvalid = (neoDay.trim() !== "" && !inPlausibleRange(neoDayNum, 1, 28))
    || (neoBirthWt.trim() !== "" && !inPlausibleRange(neoBirthWtNum, 300, 6000));
  const neoRange = inPlausibleRange(neoDayNum,1,28)&&inPlausibleRange(neoBirthWtNum,300,6000) ? (()=>{ const bands=[[100,140,120,160,140,200,140,160],[100,120,100,140,130,180,140,160],[80,100,100,120,120,160,150,150],[60,80,80,120,120,160,150,150]]; const b=neoBirthWtNum<750?0:neoBirthWtNum<=1000?1:neoBirthWtNum<=1500?2:3; const c=neoDayNum<=1?0:neoDayNum<=2?2:neoDayNum<=6?4:6; return {lo:bands[b][c],hi:bands[b][c+1]}; })() : null;

  // ── GCS state ─────────────────────────────────────────────────────────────
  const [gcsMode,setGcsMode] = useState<"child"|"infant"|null>(null); // scale never assumed (age-default census; screen text already promised this)
  const [eye,setEye] = useState<number|null>(null);
  const [verbal,setVerbal] = useState<number|null>(null);
  const [motor,setMotor] = useState<number|null>(null);
  const gcsTotal = gcsMode!==null&&eye!==null&&verbal!==null&&motor!==null ? eye+verbal+motor : null;
  const gcsResult = gcsTotal!==null ? gcsInterpret(gcsTotal) : null;

  // ── Advanced scores state ─────────────────────────────────────────────────
  const [scoreTab,setScoreTab] = useState<"four"|"osi"|"sipa"|"wat1">("four");
  const [fourEye,setFourEye] = useState<number|null>(null);
  const [fourMotor,setFourMotor] = useState<number|null>(null);
  const [fourBrainstem,setFourBrainstem] = useState<number|null>(null);
  const [fourResp,setFourResp] = useState<number|null>(null);
  const fourTotal = fourEye!==null&&fourMotor!==null&&fourBrainstem!==null&&fourResp!==null ? fourEye+fourMotor+fourBrainstem+fourResp : null;
  // No validated paediatric FOUR interpretation bands — the old >=13/7-12/<=6
  // bands were removed as unsourced (audit S-8). Report the total only.
  const fourInterpret = {label:"Total only — no validated paediatric FOUR bands; adult-derived score, interpret with neurology/ICU team",color:"#0D9488"};
  const [osiMap,setOsiMap] = useState(""); const [osiFio2,setOsiFio2] = useState(""); const [osiSpo2,setOsiSpo2] = useState("");
  const osiFio2Raw = strictNumber(osiFio2)||0;
  const osiFio2Pct = osiFio2Raw>0&&osiFio2Raw<=1 ? osiFio2Raw*100 : osiFio2Raw; // fraction guard
  // Plausibility gate (reaudit-loop4-2 m2): MAP 0/-10, FiO2 200,
  // SpO2 200 computed OSI numbers. MAP 10-150, FiO2 21-100%, SpO2
  // 50-100% (OSI needs SpO2 <=97% to be meaningful — above that the
  // saturation curve is flat; PALICC OSI uses SpO2 <=97%).
  const osiMapNum = strictNumber(osiMap), osiSpo2Num = strictNumber(osiSpo2);
  const osiPlausible = inPlausibleRange(osiMapNum,10,150)&&inPlausibleRange(osiFio2Pct,21,100)&&inPlausibleRange(osiSpo2Num,50,97);
  const osiEntered = osiMap.trim()!==""||osiFio2.trim()!==""||osiSpo2.trim()!=="";
  const osiVal = osiPlausible ? +(osiMapNum*osiFio2Pct/osiSpo2Num).toFixed(2) : null;
  const osiInterp = osiVal===null?null:osiVal>=12?{label:"OSI ≥12 — PALICC-2 severe PARDS range (assess at ≥4 hr, with OI/OSI criteria in full)",color:"#DC2626"}:{label:"Below the PALICC-2 severe OSI threshold (≥12) — no mild/moderate OSI band is asserted here",color:"#D97706"};
  const [sipaAge,setSipaAge] = useState(""); const [sipaAgeUnit,setSipaAgeUnit] = useState<"months"|"years">("years");
  const [sipaHR,setSipaHR] = useState(""); const [sipaSBP,setSipaSBP] = useState("");
  const sipaAgeMonths = sipaAgeUnit==="years"?(strictNumber(sipaAge)||0)*12:strictNumber(sipaAge)||0;
  const sipaHrNum=strictNumber(sipaHR)||0, sipaSbpNum=strictNumber(sipaSBP)||0;
  // HR is REQUIRED and plausible (reaudit-loop4-2 W2): blank/0 HR
  // printed SIPA 0.00 green "within normal limits". HR 30-250,
  // SBP 40-260 (same BP plausibility as bpClass13Plus).
  const sipaInputsPlausible = inPlausibleRange(sipaHrNum,30,250)&&inPlausibleRange(sipaSbpNum,40,260);
  // Compare UNROUNDED (loop12-2 m1): true 1.224 rounds to 1.22 and
  // read "below" a 1.22 threshold. Display rounds to 3 dp.
  const sipaSiRaw = sipaInputsPlausible ? sipaHrNum/sipaSbpNum : null;
  const sipaSi = sipaSiRaw!==null ? +sipaSiRaw.toFixed(2) : null;
  const sipaThresholdVal = sipaAgeMonths>0 ? sipaThreshold(sipaAgeMonths) : null;
  const sipaAlert = sipaSiRaw!==null&&sipaThresholdVal!==null&&sipaSiRaw>sipaThresholdVal;
  // Extreme-vitals override (reaudit-loop6-2 M5): HR 30/SBP 260 and
  // HR 250/SBP 260 printed green "within normal limits" on ratio
  // alone. Abnormal vitals force amber/red whatever the ratio.
  const sipaExtreme = sipaInputsPlausible ? sipaExtremeVitals(sipaHrNum,sipaSbpNum,sipaAgeMonths/12) : null;
  // WAT-1 items start UNASSESSED (null) — starting at 0 printed
  // "Minimal / No Withdrawal" before anything was assessed.
  const [wat1Past12,setWat1Past12] = useState<(boolean|null)[]>(WAT1_PAST12.map(()=>null));
  const [wat1Obs2,setWat1Obs2] = useState<(boolean|null)[]>(WAT1_OBS2MIN.map(()=>null));
  const [wat1Stim,setWat1Stim] = useState<(boolean|null)[]>(WAT1_STIMULUS.map(()=>null));
  const [wat1CalmTime,setWat1CalmTime] = useState<number|null>(null);
  const wat1Complete = wat1CalmTime!==null && [...wat1Past12,...wat1Obs2,...wat1Stim].every(v=>v!==null);
  const wat1Score = wat1Complete ? wat1Past12.filter(Boolean).length+wat1Obs2.filter(Boolean).length+wat1Stim.filter(Boolean).length+(wat1CalmTime??0) : null;
  const wat1Interpret = wat1Score===null?{label:"Assess every item — no score yet",color:"#D97706"}:wat1Score<=2?{label:"Minimal / No Withdrawal",color:"#16A34A"}:{label:"Significant Withdrawal — Intervention may be needed",color:"#FF4C60"};

  // ── Renal state ───────────────────────────────────────────────────────────
  const [renalTab,setRenalTab] = useState<"renal"|"hepatic">("renal");
  const [crclCr,setCrclCr] = useState(""); const [crclHt,setCrclHt] = useState("");
  const crclCrNum=strictNumber(crclCr)||0, crclHtNum=strictNumber(crclHt)||0;
  // Plausibility (reaudit-loop4-2 M5): height 900 cm / Cr 0.01 gave
  // eGFR 37,170 "G1" green. Height 30-210 cm, Cr 0.1-15 mg/dL.
  const schwartzPlausible = inPlausibleRange(crclHtNum,30,210)&&inPlausibleRange(crclCrNum,0.1,15);
  const schwartz = schwartzPlausible ? +(0.413*crclHtNum/crclCrNum).toFixed(1) : null;

  // ── Bundles state ─────────────────────────────────────────────────────────
  const [bundleTab,setBundleTab] = useState<"fasthug"|"vap"|"clabsi"|"cauti">("fasthug");
  const [fasthugChecked,setFasthugChecked] = useState<boolean[]>(FASTHUG_BUNDLE.map(()=>false));
  const [vapChecked,setVapChecked] = useState<boolean[]>(VAP_BUNDLE_UPDATED.map(()=>false));
  const [clabsiChecked,setClabsiChecked] = useState<boolean[]>(CLABSI_BUNDLE_UPDATED.map(()=>false));
  const [cautiChecked,setCautiChecked] = useState<boolean[]>(CAUTI_BUNDLE.map(()=>false));
  const fasthugPct=Math.round((fasthugChecked.filter(Boolean).length/FASTHUG_BUNDLE.length)*100);
  const vapPct=Math.round((vapChecked.filter(Boolean).length/VAP_BUNDLE_UPDATED.length)*100);
  const clabsiPct=Math.round((clabsiChecked.filter(Boolean).length/CLABSI_BUNDLE_UPDATED.length)*100);
  const cautiPct=Math.round((cautiChecked.filter(Boolean).length/CAUTI_BUNDLE.length)*100);
  const [bundlesLoaded,setBundlesLoaded] = useState(false);
  // Dirty indices (loop12-2 m2): untick/reset before load must not
  // be OR-resurrected by the stored checklist landing over it.
  const bundleDirtyRef = useRef<Record<string,Map<number,boolean>>>({fasthug:new Map(),vap:new Map(),clabsi:new Map(),cauti:new Map()});
  // Net-zero pre-load toggle (loop13-2 m6 family): tick-then-untick
  // of an index the user never saw stored must not delete the
  // stored tick — only an explicit reset (or patient-change reset)
  // forces false over stored. Tick-untick after a reset stays false.
  const bundleResetRef = useRef<Set<string>>(new Set());
  // Read-failure guard (loop15-2 M-B family): persists suppress +
  // retry-merge until today's stored checklist is actually read;
  // explicit reset of ALL bundles wins whole, a single-list reset
  // wins for that list in the merge. Never expires after one write.
  const bundlesLoadFailedRef = useRef(false);
  const bundleReadFailedBaseRef = useRef<boolean[][]>([]);
  const bundleExplicitResetRef = useRef<Set<string>>(new Set());
  const bundleRetryInFlightRef = useRef(false);
  const [bundlesStaleNotice,setBundlesStaleNotice] = useState(false);
  const markBundleDirty = (list:string,idx:number,val:boolean)=>{
    setBundlesStaleNotice(false); // m8: notice clears on first tick of the new day
    if(bundlesLoaded) return;
    if(val || bundleResetRef.current.has(list)) bundleDirtyRef.current[list].set(idx,val);
    else bundleDirtyRef.current[list].delete(idx);
  };
  const markBundleReset = (list:string,len:number)=>{
    setBundlesStaleNotice(false); // m8: notice clears on reset
    bundleExplicitResetRef.current.add(list);
    if(!bundlesLoaded){ bundleResetRef.current.add(list); for(let i=0;i<len;i++) bundleDirtyRef.current[list].set(i,false); }
  };
  // Date binding (loop14-2 M3): the checklist date is captured in
  // state, not recomputed per render — a screen left mounted past
  // midnight used to write yesterday's ticks under today's date
  // on any re-render. The 60 s clock tick also re-derives the
  // I/O chart's today-string so a bound chart's UOP verdict goes
  // stale at midnight without waiting for an interaction
  // (DrainTracker precedent).
  const [bundleDateStr,setBundleDateStr] = useState(()=>new Date().toDateString());
  const bundleDateRef = useRef(bundleDateStr);
  const bundleChecksRef = useRef<boolean[][]>([]);
  bundleChecksRef.current = [fasthugChecked,vapChecked,clabsiChecked,cautiChecked];
  const [,setClockTick] = useState(0);
  useEffect(()=>{
    const t = setInterval(()=>{
      setClockTick(n=>n+1);
      const today = new Date().toDateString();
      if (today === bundleDateRef.current) return;
      // Midnight rollover while mounted: yesterday's ticks reset
      // with a stale notice instead of reading as today's 100%.
      const hadTicks = bundleChecksRef.current.some(list=>list.some(Boolean));
      bundleDateRef.current = today;
      setBundleDateStr(today);
      bundleDirtyRef.current = {fasthug:new Map(),vap:new Map(),clabsi:new Map(),cauti:new Map()};
      bundleResetRef.current = new Set();
      bundleExplicitResetRef.current = new Set();
      bundleReadFailedBaseRef.current = [];
      setFasthugChecked(FASTHUG_BUNDLE.map(()=>false)); setVapChecked(VAP_BUNDLE_UPDATED.map(()=>false));
      setClabsiChecked(CLABSI_BUNDLE_UPDATED.map(()=>false)); setCautiChecked(CAUTI_BUNDLE.map(()=>false));
      if (hadTicks) setBundlesStaleNotice(true);
    },60000);
    return ()=>clearInterval(t);
  },[]);
  useEffect(()=>{
    AsyncStorage.getItem("picu_bundles_v1").then(raw=>{
      if(raw){ try{ const b=JSON.parse(raw);
        // Date-bound (persisted-chart census): yesterday's checklist
        // (or an undated legacy one) must not read as today's patient
        // at 100%. Only today's dated checklist is restored.
        // Fresh date at load-landing time: a load resolving after
        // midnight must not restore yesterday's checklist (M3).
        if(b.date!==new Date().toDateString()){ setBundlesStaleNotice(true); setBundlesLoaded(true); return; }
        // Dirty-index merge (m2): launch-window ticks AND unticks
        // win per index; untouched indices take the stored value.
        const dirtyMerge=(list:string,stored:any[],len:number)=>(prev:boolean[])=>stored.length===len?prev.map((v,i)=>bundleDirtyRef.current[list].has(i)?bundleDirtyRef.current[list].get(i)!:Boolean(stored[i])):prev;
        if(Array.isArray(b.fasthug)) setFasthugChecked(dirtyMerge("fasthug",b.fasthug,FASTHUG_BUNDLE.length));
        if(Array.isArray(b.vap)) setVapChecked(dirtyMerge("vap",b.vap,VAP_BUNDLE_UPDATED.length));
        if(Array.isArray(b.clabsi)) setClabsiChecked(dirtyMerge("clabsi",b.clabsi,CLABSI_BUNDLE_UPDATED.length));
        if(Array.isArray(b.cauti)) setCautiChecked(dirtyMerge("cauti",b.cauti,CAUTI_BUNDLE.length));
      }catch{} }
      setBundlesLoaded(true);
    }).catch(()=>{ bundlesLoadFailedRef.current = true; bundleReadFailedBaseRef.current = bundleChecksRef.current.map(l=>[...l]); setBundlesLoaded(true); });
  },[]);
  useEffect(()=>{
    if(!bundlesLoaded) return;
    // Failed read (M-B): persisting the blank/dirty-only state
    // would erase the unread stored checklist, on the first AND
    // every later ordinary write. Suppress + retry-merge (delta
    // since the failure per index; explicit-reset lists take the
    // visible blank) until today's stored checklist is read. A
    // previous day's stored checklist is stale and does not
    // merge; resetting ALL bundles wins whole immediately.
    if(bundlesLoadFailedRef.current){
      if(bundleExplicitResetRef.current.size>=4){ bundlesLoadFailedRef.current = false; }
      else {
        if(!bundleRetryInFlightRef.current){
          bundleRetryInFlightRef.current = true;
          AsyncStorage.getItem("picu_bundles_v1").then(raw=>{
            if(!bundlesLoadFailedRef.current) return; // reset-all won meanwhile
            let storedLists:any[]|null = null;
            if(raw){ try{ const b=JSON.parse(raw);
              if(b.date===bundleDateRef.current) storedLists=[b.fasthug,b.vap,b.clabsi,b.cauti];
            }catch{} }
            const names=["fasthug","vap","clabsi","cauti"];
            const setters=[setFasthugChecked,setVapChecked,setClabsiChecked,setCautiChecked];
            const cur=bundleChecksRef.current, base=bundleReadFailedBaseRef.current;
            bundlesLoadFailedRef.current = false;
            setters.forEach((setter,i)=>{
              const stored=storedLists?.[i];
              setter(cur[i].map((v,j)=>{
                if(bundleExplicitResetRef.current.has(names[i])) return v;
                if(base[i]?.[j] && !v) return false; // unticked since failure wins
                const storedVal=Array.isArray(stored)&&stored.length===cur[i].length?Boolean(stored[j]):false;
                return v || storedVal; // launch/post-failure ticks union with stored
              }));
            }); // persist effect re-runs and writes the merged checklist
          }).catch(()=>{ /* still unread: keep suppressing, retry next toggle */ })
            .finally(()=>{ bundleRetryInFlightRef.current = false; });
        }
        return;
      }
    }
    AsyncStorage.setItem("picu_bundles_v1",JSON.stringify({date:bundleDateStr,fasthug:fasthugChecked,vap:vapChecked,clabsi:clabsiChecked,cauti:cautiChecked})).catch(()=>{});
  },[bundlesLoaded,fasthugChecked,vapChecked,clabsiChecked,cautiChecked,bundleDateStr]);

  // ── APGAR state ───────────────────────────────────────────────────────────
  const [apgarA,setApgarA] = useState<number|null>(null);
  const [apgarP,setApgarP] = useState<number|null>(null);
  const [apgarG,setApgarG] = useState<number|null>(null);
  const [apgarAc,setApgarAc] = useState<number|null>(null);
  const [apgarR,setApgarR] = useState<number|null>(null);
  const apgarComplete = [apgarA,apgarP,apgarG,apgarAc,apgarR].every(v=>v!==null);
  const apgarTotal = apgarComplete ? (apgarA??0)+(apgarP??0)+(apgarG??0)+(apgarAc??0)+(apgarR??0) : null;
  const apgarItems = [
    {key:"Appearance",setter:setApgarA,value:apgarA,options:[{score:0,label:"Pale / Blue"},{score:1,label:"Pink body, Blue extremities"},{score:2,label:"Completely Pink"}]},
    {key:"Pulse",setter:setApgarP,value:apgarP,options:[{score:0,label:"Absent"},{score:1,label:"< 100 bpm"},{score:2,label:"> 100 bpm"}]},
    {key:"Grimace",setter:setApgarG,value:apgarG,options:[{score:0,label:"No response"},{score:1,label:"Grimace / feeble cry"},{score:2,label:"Cry, sneeze, cough"}]},
    {key:"Activity",setter:setApgarAc,value:apgarAc,options:[{score:0,label:"Flaccid / Limp"},{score:1,label:"Some flexion"},{score:2,label:"Active movement"}]},
    {key:"Respiration",setter:setApgarR,value:apgarR,options:[{score:0,label:"Absent"},{score:1,label:"Weak / irregular / gasping"},{score:2,label:"Good, strong cry"}]},
  ];

  // ── GIR state ─────────────────────────────────────────────────────────────
  const [girRate,setGirRate] = useState("");
  const [girDextrose,setGirDextrose] = useState("");
  const [girWeight,setGirWeight] = useState(weightConfirmed?weight.toString():"");
  useSyncedWeightText(setGirWeight); // follow patient changes; clear on unconfirm (M1)
  const girRateNum=strictNumber(girRate)||0, girDexNum=strictNumber(girDextrose)||0, girWtNum=strictNumber(girWeight)||0;
  // Plausibility (reaudit-loop4-2 M5): rate 1000/D50/3 kg printed GIR
  // 2777. Rate 0.1-200 mL/hr, dextrose 1-50%, plausible weight.
  const girPlausible = inPlausibleRange(girRateNum,0.1,200)&&inPlausibleRange(girDexNum,1,50)&&isPlausibleWeightKg(girWtNum);
  const girResult = girPlausible ? +((girRateNum*girDexNum)/(girWtNum*6)).toFixed(2) : null;
  const [girBand,setGirBand] = useState<"term"|"preterm"|"older"|null>(null); // band never assumed (age-default census)
  const girRange = girBand==="term"?{lo:3,hi:5,label:"term neonate ≈3–5 mg/kg/min (HL Ch.18)"}:girBand==="preterm"?{lo:5,hi:6,label:"preterm neonate ≈5–6 mg/kg/min (HL Ch.18)"}:null;
  const girInterpret = girResult===null?null:girBand===null?{label:"Select Term / Preterm / Older child above — no GIR range is assumed for this child",color:"#D97706"}:girRange===null?{label:"Older child: HL gives no GIR 'normal range' — judge against glucose, nutrition plan and local protocol (the old 4–8 label was too broad)",color:"#D97706"}:girResult<girRange.lo?{label:`Below ${girRange.label} — hypoglycaemia risk, review`,color:"#D97706"}:girResult<=girRange.hi?{label:`Within ${girRange.label}`,color:"#16A34A"}:{label:`Above ${girRange.label} — hyperglycaemia risk, monitor glucose`,color:"#DC2626"};
  const [girTarget,setGirTarget] = useState("");
  const girTargetNum=strictNumber(girTarget)||0;
  const girReqRate = inPlausibleRange(girTargetNum,0.5,25)&&inPlausibleRange(girDexNum,1,50)&&isPlausibleWeightKg(girWtNum) ? +((girTargetNum*girWtNum*60)/(girDexNum*10)).toFixed(1) : null;

  // ── BIG Score state ────────────────────────────────────────────────────────
  const [bigBD,setBigBD] = useState("");
  const [bigINR,setBigINR] = useState("");
  const [bigGCS,setBigGCS] = useState("");
  // strictNumber, NOT parseInt (reaudit-loop5-2 M3): parseInt truncated
  // GCS 15.5 -> 15 / 3.9 -> 3 before bigScore's whole-number gate
  // could reject it, silently scoring with a mortality %.
  const bigBDNum=strictNumber(bigBD), bigINRNum=strictNumber(bigINR), bigGCSNum=strictNumber(bigGCS);
  const bigScoreRaw = bigBD.trim() && bigINR.trim() && bigGCS.trim() ? calcBigScore(bigBDNum, bigINRNum, bigGCSNum) : null;
  const bigScore = bigScoreRaw === null ? null : +bigScoreRaw.toFixed(1);
  const bigMortalityPct = bigScore === null ? null : +(bigMortality(bigScore) * 100).toFixed(1);
  const bigInterpret = bigScore===null||bigMortalityPct===null?null:{label:`Derivation-cohort predicted mortality ≈ ${bigMortalityPct}%`,color:bigMortalityPct<5?"#16A34A":bigMortalityPct<20?"#D97706":bigMortalityPct<40?"#EA580C":"#DC2626"};

  // ── Phoenix Sepsis 2024 state — scoring in lib/phoenix.ts ONLY ──────────
  const [phxAgeMonths,setPhxAgeMonths] = useState("");
  const [phxInfection,setPhxInfection] = useState<boolean|null>(null); // not pre-selected
  const [phxSupport,setPhxSupport] = useState<"none"|"any"|"imv"|null>(null); // not pre-selected
  const [phxPFRatio,setPhxPFRatio] = useState("");
  const [phxSFRatio,setPhxSFRatio] = useState("");
  const [phxSpO2,setPhxSpO2] = useState("");
  const [phxVasoCount,setPhxVasoCount] = useState<number|null>(null); // not pre-selected
  const [phxLactate,setPhxLactate] = useState("");
  const [phxMAP,setPhxMAP] = useState("");
  const [phxPlatelets,setPhxPlatelets] = useState("");
  const [phxINR,setPhxINR] = useState("");
  const [phxDDimer,setPhxDDimer] = useState("");
  const [phxFibrinogen,setPhxFibrinogen] = useState("");
  const [phxGCS,setPhxGCS] = useState("");
  const [phxPupilsFixed,setPhxPupilsFixed] = useState<boolean|null>(null); // not pre-selected
  const phxNum = (s: string) => { const n = strictNumber(s); return s.trim() && Number.isFinite(n) ? n : undefined; };
  const phxAgeNum = phxNum(phxAgeMonths);
  const phx = phxAgeNum === undefined ? null : scorePhoenix({
    ageMonths: phxAgeNum,
    suspectedInfection: phxInfection ?? undefined,
    support: phxSupport ?? undefined,
    pfRatio: phxNum(phxPFRatio),
    sfRatio: phxNum(phxSFRatio),
    spo2: phxNum(phxSpO2),
    vasoactiveCount: phxVasoCount ?? undefined,
    lactate: phxNum(phxLactate),
    map: phxNum(phxMAP),
    platelets: phxNum(phxPlatelets),
    inr: phxNum(phxINR),
    dDimer: phxNum(phxDDimer),
    fibrinogen: phxNum(phxFibrinogen),
    gcs: phxNum(phxGCS),
    fixedBilateralPupils: phxPupilsFixed ?? undefined,
  });

  // ── Pain & Sedation state ─────────────────────────────────────────────────
  const [psTab,setPsTab] = useState<"flacc"|"comfortb"|"sas"|"faces">("flacc");
  const [flacc,setFlacc] = useState<(number|null)[]>([null,null,null,null,null]);
  const flaccTotal = flacc.every(v=>v!==null) ? flacc.reduce((a,b)=>a+(b??0),0) : null;
  const flaccResult = flaccTotal===null?null:flaccTotal===0?{label:"Relaxed and comfortable",sub:"Routine reassessment",color:"#16A34A"}:flaccTotal<=3?{label:"Mild discomfort",sub:"Comfort measures, reassess",color:"#F59E0B"}:flaccTotal<=6?{label:"Moderate pain",sub:"Analgesic intervention per protocol, reassess",color:"#EA580C"}:{label:"Severe pain / discomfort",sub:"Prompt analgesia, notify prescriber, close reassessment",color:"#DC2626"};
  // Ventilated NOT pre-selected (reaudit-loop6-2 m4): it changes
  // which descriptor set is scored, so it is assessed, never assumed.
  const [comfortVent,setComfortVent] = useState<boolean|null>(null);
  const [comfort,setComfort] = useState<(number|null)[]>([null,null,null,null,null,null]);
  const comfortItems = [COMFORTB_FIXED[0],COMFORTB_FIXED[1],{name:comfortVent===null?"Respiratory response / Crying — select Ventilated or Not ventilated above first":comfortVent?"Respiratory response":"Crying",options:comfortVent===null?[]:comfortVent?COMFORTB_RESP:COMFORTB_CRYING},COMFORTB_REST[0],COMFORTB_REST[1],COMFORTB_REST[2]];
  const comfortTotal = comfortVent!==null&&comfort.every(v=>v!==null) ? comfort.reduce((a,b)=>a+(b??0),0) : null;
  // Switching descriptor set invalidates the breathing item score.
  const chooseComfortVent = (v:boolean) => { if (comfortVent!==v) setComfort(prev=>prev.map((x,j)=>j===2?null:x)); setComfortVent(v); };
  const comfortResult = comfortTotal===null?null:comfortTotal<=10?{label:"Possible over-sedation",sub:"Review sedation depth and infusion rates",color:"#D97706"}:comfortTotal<=22?{label:"Indeterminate (grey zone)",sub:"Interpret with clinical judgement (NISS) alongside the score",color:"#0284C7"}:{label:"Possible under-sedation",sub:"Assess pain / distress and review the sedation plan",color:"#DC2626"};
  const [sasLevel,setSasLevel] = useState<number|null>(null);
  const sasSelected = sasLevel!==null ? SAS_LEVELS.find(l=>l.score===sasLevel) : undefined;
  const [facesScore,setFacesScore] = useState<number|null>(null);
  const facesSelected = facesScore!==null ? WONGBAKER_FACES.find(f=>f.score===facesScore) : undefined;

  // ── Braden Q & Humpty Dumpty state ────────────────────────────────────────
  const [braden,setBraden] = useState<(number|null)[]>([null,null,null,null,null,null,null]);
  const bradenTotal = braden.every(v=>v!==null) ? braden.reduce((a,b)=>a+(b??0),0) : null;
  const bradenAtRisk = bradenTotal!==null&&bradenTotal<=16;
  const [hdfs,setHdfs] = useState<(number|null)[]>(HDFS_PARAMS.map(()=>null));
  const hdfsTotal = hdfs.every(v=>v!==null) ? hdfs.reduce((a,b)=>a+(b??0),0) : null;
  const hdfsHigh = hdfsTotal!==null&&hdfsTotal>=12;
  // Streptokinase (local protocol) inputs
  const [strepAge,setStrepAge] = useState("");
  const [strepWt,setStrepWt] = useState(weightConfirmed?weight.toString():"");
  useSyncedWeightText(setStrepWt); // follow patient changes; clear on unconfirm (M1)
  const strepAgeNum = strictNumber(strepAge), strepWtNum = strictNumber(strepWt)||0;
  const strepPerKg = inPlausibleRange(strepAgeNum,0,18) ? (strepAgeNum<1?10000:20000) : null;

  // Patient-change reset (loop8-2 M1): local age/sex fields re-seed
  // from the NEW confirmed age or clear — never weight-new+age-old.
  usePatientChangeReset(() => {
    // Census-wide reset (M1): every patient-bound local field on
    // this screen — growth, dose-check, VIS, fluids, GCS/FOUR/OSI/
    // SIPA/WAT-1, renal, bundles, APGAR, GIR, BIG, Phoenix, pain/
    // sedation, Braden/HDFS, streptokinase. Age fields re-seed
    // from the NEW confirmed age; assessments clear.
    const ageTxt = ctxAgeConfirmed ? String(ctxAge) : "";
    const ageMo = ctxAgeConfirmed ? String(+(ctxAge * 12).toFixed(1)) : "";
    setGrowthAge(ageMo); setGrowthAgeUnit("months"); setGrowthSex(null);
    setGrowthSameChild(false); setGrowthEdema(false); setGrowthMuac("");
    setDcQuery(""); setDcDrugId(""); setDcDoseIdx(0); setDcAmount("");
    setDcUnit("mg"); setDcAgeMonths(ageMo); setDcDosesPerDay("");
    setDcRoute(""); setDcCumulative("");
    setVis({dopa:"",dobu:"",epi:"",mil:"",vaso:"",norepi:""});
    setDehydPct(null); setMaintTarget(100); setScenario("maintenance");
    setKClToggle(false); setUrineEstablished(false); setKclBlockedMsg(false);
    setBolusGiven(""); setNeoDay(""); setNeoBirthWt("");
    setGcsMode(null); setEye(null); setVerbal(null); setMotor(null);
    setFourEye(null); setFourMotor(null); setFourBrainstem(null); setFourResp(null);
    setOsiMap(""); setOsiFio2(""); setOsiSpo2("");
    setSipaAge(ageTxt); setSipaAgeUnit("years"); setSipaHR(""); setSipaSBP("");
    setWat1Past12(WAT1_PAST12.map(()=>null)); setWat1Obs2(WAT1_OBS2MIN.map(()=>null));
    setWat1Stim(WAT1_STIMULUS.map(()=>null)); setWat1CalmTime(null);
    setCrclCr(""); setCrclHt("");
    markBundleReset("fasthug",FASTHUG_BUNDLE.length); markBundleReset("vap",VAP_BUNDLE_UPDATED.length);
    markBundleReset("clabsi",CLABSI_BUNDLE_UPDATED.length); markBundleReset("cauti",CAUTI_BUNDLE.length);
    setFasthugChecked(FASTHUG_BUNDLE.map(()=>false)); setVapChecked(VAP_BUNDLE_UPDATED.map(()=>false));
    setClabsiChecked(CLABSI_BUNDLE_UPDATED.map(()=>false)); setCautiChecked(CAUTI_BUNDLE.map(()=>false));
    setApgarA(null); setApgarP(null); setApgarG(null); setApgarAc(null); setApgarR(null);
    setGirRate(""); setGirDextrose(""); setGirBand(null); setGirTarget("");
    setBigBD(""); setBigINR(""); setBigGCS("");
    setPhxAgeMonths(ageMo); setPhxInfection(null); setPhxSupport(null);
    setPhxPFRatio(""); setPhxSFRatio(""); setPhxSpO2(""); setPhxVasoCount(null);
    setPhxLactate(""); setPhxMAP(""); setPhxPlatelets(""); setPhxINR("");
    setPhxDDimer(""); setPhxFibrinogen(""); setPhxGCS(""); setPhxPupilsFixed(null);
    setFlacc([null,null,null,null,null]); setComfortVent(null);
    setComfort([null,null,null,null,null,null]); setSasLevel(null); setFacesScore(null);
    setBraden([null,null,null,null,null,null,null]); setHdfs(HDFS_PARAMS.map(()=>null));
    setStrepAge(ageTxt);
  });
  const strepTotalRaw = strepPerKg!==null&&isPlausibleWeightKg(strepWtNum) ? strepPerKg*strepWtNum : null;
  const strepTotal = strepTotalRaw!==null ? Math.min(strepTotalRaw,250000) : null;

  // ── Fluid Balance (I/O chart) state ───────────────────────────────────────
  // Patient/date/bound-weight binding like DrainTracker (reaudit-
  // loop6-2 M4): v1 entries loaded unbound, so yesterday's urine +
  // today's prefilled weight/hours printed a live UOP verdict and
  // exported it. v2 binds label + weight + chart date at the first
  // entry; a stale (previous-day) or unbound (legacy v1) chart
  // prints NO live verdict and cannot share until the clinician
  // confirms it is the same patient or clears it. Hours has no
  // seeded default (m4 census) — the period is entered.
  const [ioWt,setIoWt] = useState(weightConfirmed?weight.toString():"");
  const [ioPatientLabel,setIoPatientLabel] = useState("");
  const [ioBoundLabel,setIoBoundLabel] = useState("");
  const [ioBoundWeight,setIoBoundWeight] = useState("");
  const [ioBoundDate,setIoBoundDate] = useState(""); // toDateString of chart start
  const [ioLegacyUnbound,setIoLegacyUnbound] = useState(false);
  const [ioDiscarded,setIoDiscarded] = useState(0);
  const [ioEntryError,setIoEntryError] = useState("");
  const [ioEntries,setIoEntries] = useState<IOEntry[]>([]);
  const [ioHours,setIoHours] = useState("");
  const [ioKind,setIoKind] = useState<"in"|"out">("in");
  const [ioType,setIoType] = useState<string>(IO_INTAKE_TYPES[0]);
  const [ioVolume,setIoVolume] = useState("");
  const [ioTime,setIoTime] = useState("");
  const [ioLoaded,setIoLoaded] = useState(false);
  // Cleared-before-load (loop13-2 M4): clear in the launch window
  // wins whole over the stored chart; read-failure guard keeps the
  // persist gate from erasing the unread stored chart (sweep).
  const ioClearedBeforeLoadRef = useRef(false);
  const ioLoadedRef = useRef(false);
  const ioLoadFailedRef = useRef(false);
  const ioRetryInFlightRef = useRef(false);
  // Held stored+new state (loop16-2 m-b): retry found a stored
  // chart while new entries exist and surfaced the held error.
  // Deleting the last new entry in this state must behave like
  // the instructed clear (discard stored), not resurrect it.
  const ioHeldStoredRef = useRef(false);
  const ioEntriesRef = useRef<IOEntry[]>([]);
  ioEntriesRef.current = ioEntries;
  const [ioNoUrineKey,setIoNoUrineKey] = useState(""); // confirm binds label+date (M3)
  const ioNoUrineConfirmed = ioNoUrineKey !== "" && ioNoUrineKey === `${(ioBoundLabel||ioPatientLabel).trim()}|${new Date().toDateString()}` && (ioBoundLabel||ioPatientLabel).trim() !== "";
  const setIoNoUrineConfirmed = (v:boolean) => setIoNoUrineKey(v ? `${(ioBoundLabel||ioPatientLabel).trim()}|${new Date().toDateString()}` : "");
  useSyncedWeightText(setIoWt, ioEntries.length===0); // bound chart owns its weight; unbound follows patient
  usePatientChangeReset(() => {
    // Unbound I/O label/hours/confirm belong to previous patient;
    // a BOUND chart stays bound to its own label (visible, locked).
    if (ioEntries.length === 0) { setIoPatientLabel(""); setIoHours(""); setIoNoUrineKey(""); setIoVolume(""); setIoTime(""); setIoKind("in"); setIoType(IO_INTAKE_TYPES[0]); }
    else setIoNoUrineKey(""); // confirm never survives identity change
  });
  const ioTodayStr = new Date().toDateString();
  useEffect(()=>{
    let alive = true;
    const validEntry = (e:any) => e && typeof e.id==="string" && (e.kind==="in"||e.kind==="out") && typeof e.type==="string" && Number.isFinite(e.volume) && e.volume>=0.1 && e.volume<=5000;
    (async()=>{
      try{
        const val = await AsyncStorage.getItem("picu_io_chart_v2");
        if(!alive) return;
        if(ioClearedBeforeLoadRef.current){ ioLoadedRef.current = true; setIoLoaded(true); return; } // M4 clear wins
        if(val){
          const parsed = JSON.parse(val);
          if(parsed&&Array.isArray(parsed.entries)){
            const kept = parsed.entries.filter(validEntry);
            setIoDiscarded(parsed.entries.length-kept.length);
            // Load merge (loop11-2 m5): entries/fields entered in
            // the launch window are never overwritten by the load.
            const storedEntries = kept.map((e:any)=>({id:e.id,kind:e.kind,type:e.type,volume:e.volume,time:typeof e.time==="string"?e.time:""}));
            setIoEntries(prev=>prev.length?[...storedEntries.filter((e:any)=>!prev.some(x=>x.id===e.id)),...prev]:storedEntries);
            // Stored chart wins WHOLE over launch-window field
            // edits (loop13-2 M4): a typed label/hours/weight must
            // not composite with stored entries/binding (typed
            // hours alone would drive a UOP verdict on the stored
            // urine). Persisted UNBOUND label/hours/binding (no
            // entries) never arm the next chart (M3).
            if(kept.length>0){
              setIoHours(typeof parsed.hours==="string"?parsed.hours:"");
              setIoPatientLabel(typeof parsed.patientLabel==="string"?parsed.patientLabel:"");
              setIoBoundLabel(typeof parsed.boundLabel==="string"?parsed.boundLabel:"");
              setIoBoundDate(typeof parsed.boundDate==="string"?parsed.boundDate:"");
              // Absurd stored bound weight never dilutes UOP (m6 family).
              const bw = typeof parsed.boundWeight==="string" ? strictNumber(parsed.boundWeight) : NaN;
              if(isPlausibleWeightKg(bw)){ setIoBoundWeight(parsed.boundWeight); setIoWt(parsed.boundWeight); }
              else setIoBoundWeight("");
            }
          }
          ioLoadedRef.current = true; setIoLoaded(true); return;
        }
        // Legacy v1: restore entries as UNBOUND — visible, but no
        // verdict/share/add until bound to a patient or cleared.
        const legacy = await AsyncStorage.getItem("picu_io_chart_v1");
        if(!alive) return;
        if(ioClearedBeforeLoadRef.current){ ioLoadedRef.current = true; setIoLoaded(true); return; } // M4
        if(legacy){
          const parsed = JSON.parse(legacy);
          if(parsed&&Array.isArray(parsed.entries)&&parsed.entries.length>0){
            const kept = parsed.entries.filter(validEntry);
            setIoDiscarded(parsed.entries.length-kept.length);
            const legacyEntries = kept.map((e:any)=>({id:e.id,kind:e.kind,type:e.type,volume:e.volume,time:typeof e.time==="string"?e.time:""}));
            setIoEntries(prev=>prev.length?[...legacyEntries.filter((e:any)=>!prev.some(x=>x.id===e.id)),...prev]:legacyEntries);
            // Legacy entries are unbound: a launch-window typed
            // label/hours must not bind/drive them (M4 family).
            if(kept.length>0){ setIoPatientLabel(""); setIoHours(typeof parsed.hours==="string"?parsed.hours:""); }
            setIoLegacyUnbound(kept.length>0);
          }
        }
      }catch{ ioLoadFailedRef.current = true; }
      if(alive){ ioLoadedRef.current = true; setIoLoaded(true); }
    })();
    return ()=>{ alive=false; };
  },[]);
  useEffect(()=>{
    if(!ioLoaded) return;
    // Failed read (loop15-2 M-B family): ordinary persists
    // suppress + retry until the stored chart is actually read —
    // charting a first entry must not erase the unread chart
    // either. Retry success: stored chart restores whole when
    // nothing was charted; no stored chart clears the guard; a
    // stored chart PLUS new entries never composites and never
    // clobbers — suppression stands (surfaced) until the explicit
    // clear wins whole.
    if(ioLoadFailedRef.current && !ioClearedBeforeLoadRef.current){
      if(!ioRetryInFlightRef.current){
        ioRetryInFlightRef.current = true;
        (async()=>{
          try{
            const val = await AsyncStorage.getItem("picu_io_chart_v2");
            const legacy = val ? null : await AsyncStorage.getItem("picu_io_chart_v1");
            if(!ioLoadFailedRef.current || ioClearedBeforeLoadRef.current) return;
            const validEntry = (e:any) => e && typeof e.id==="string" && (e.kind==="in"||e.kind==="out") && typeof e.type==="string" && Number.isFinite(e.volume) && e.volume>=0.1 && e.volume<=5000;
            let storedEntries:any[] = [], parsed:any = null;
            const raw = val ?? legacy;
            if(raw){ try{ parsed=JSON.parse(raw);
              if(parsed&&Array.isArray(parsed.entries)) storedEntries=parsed.entries.filter(validEntry);
            }catch{} }
            if(storedEntries.length===0){ ioLoadFailedRef.current = false; ioHeldStoredRef.current = false; setIoEntries(prev=>[...prev]); return; }
            if(ioEntriesRef.current.length>0){
              ioHeldStoredRef.current = true; // m-b: held state entered
              setIoEntryError("A stored I/O chart could not be read at launch and new entries exist — entries are held on screen only, not saved over the stored chart. Clear the chart (or delete all new entries) to discard the stored chart and save anew.");
              return;
            }
            ioLoadFailedRef.current = false;
            ioHeldStoredRef.current = false;
            setIoEntries(storedEntries.map((e:any)=>({id:e.id,kind:e.kind,type:e.type,volume:e.volume,time:typeof e.time==="string"?e.time:""})));
            if(val){
              setIoHours(typeof parsed.hours==="string"?parsed.hours:"");
              setIoPatientLabel(typeof parsed.patientLabel==="string"?parsed.patientLabel:"");
              setIoBoundLabel(typeof parsed.boundLabel==="string"?parsed.boundLabel:"");
              setIoBoundDate(typeof parsed.boundDate==="string"?parsed.boundDate:"");
              const bw = typeof parsed.boundWeight==="string" ? strictNumber(parsed.boundWeight) : NaN;
              if(isPlausibleWeightKg(bw)){ setIoBoundWeight(parsed.boundWeight); setIoWt(parsed.boundWeight); }
              else setIoBoundWeight("");
            } else {
              setIoPatientLabel(""); setIoHours(typeof parsed.hours==="string"?parsed.hours:"");
              setIoLegacyUnbound(true);
            }
          }catch{ /* still unread: keep suppressing, retry next change */ }
          finally{ ioRetryInFlightRef.current = false; }
        })();
      }
      return;
    }
    AsyncStorage.setItem("picu_io_chart_v2",JSON.stringify({entries:ioEntries,hours:ioHours,patientLabel:ioPatientLabel,boundLabel:ioBoundLabel,boundWeight:ioBoundWeight,boundDate:ioBoundDate})).catch(()=>{});
    if(!ioLegacyUnbound) AsyncStorage.removeItem("picu_io_chart_v1").catch(()=>{});
  },[ioEntries,ioHours,ioPatientLabel,ioBoundLabel,ioBoundWeight,ioBoundDate,ioLoaded,ioLegacyUnbound]);
  const ioWtNum = strictNumber(ioWt)||0;
  const ioBoundWtNum = strictNumber(ioBoundWeight)||0;
  const ioChartBound = ioEntries.length>0 && ioBoundLabel.trim()!=="" && isPlausibleWeightKg(ioBoundWtNum) && ioBoundDate!=="";
  const ioStale = ioChartBound && ioBoundDate!==ioTodayStr;
  // Effective weight: bound weight once charting; entered field before.
  const ioEffWtNum = ioEntries.length>0 && ioBoundWtNum>0 ? ioBoundWtNum : ioWtNum;
  const ioWtImplausible = ioWt.trim()!=="" && !isPlausibleWeightKg(ioWtNum);
  const ioHoursNum = strictNumber(ioHours)||0;
  const ioTotalIn = ioEntries.filter(e=>e.kind==="in").reduce((a,e)=>a+e.volume,0);
  const ioTotalOut = ioEntries.filter(e=>e.kind==="out").reduce((a,e)=>a+e.volume,0);
  const ioUrine = ioEntries.filter(e=>e.kind==="out"&&e.type==="Urine").reduce((a,e)=>a+e.volume,0);
  const ioNet = ioTotalIn-ioTotalOut;
  // No-entry is NOT measured-zero (reaudit-loop5-2 M4). UOP verdict
  // requires >=1 urine entry OR explicit no-urine confirm, AND a
  // bound, non-stale chart (M4) — stale/unbound never prints live.
  const ioHasUrineEntry = ioEntries.some(e=>e.kind==="out"&&e.type==="Urine");
  const ioVerdictAllowed = ioChartBound && !ioStale;
  const ioUop = ioVerdictAllowed&&(ioHasUrineEntry||ioNoUrineConfirmed)&&isPlausibleWeightKg(ioEffWtNum)&&inPlausibleRange(ioHoursNum,0.1,72) ? +(ioUrine/(ioEffWtNum*ioHoursNum)).toFixed(2) : null;
  const ioNetPerKg = ioVerdictAllowed&&isPlausibleWeightKg(ioEffWtNum) ? +(ioNet/ioEffWtNum).toFixed(1) : null;
  const ioVolumeNum = strictNumber(ioVolume);
  const ioVolumeInvalid = ioVolume.trim() !== "" && !inPlausibleRange(ioVolumeNum, 0.1, 5000);
  const switchIoKind = (k:"in"|"out") => { setIoKind(k); setIoType(k==="in"?IO_INTAKE_TYPES[0]:IO_OUTPUT_TYPES[0]); };
  const [ioEditId,setIoEditId] = useState<string|null>(null);
  const bindIoChart = (): boolean => {
    // Returns true when the chart is bound (or binds it now).
    if(ioChartBound) return true;
    if(!ioPatientLabel.trim()){ setIoEntryError("Enter the patient label (bed / initials) first — the chart must be bound to one patient before any entry."); return false; }
    if(!isPlausibleWeightKg(ioWtNum)){ setIoEntryError("Enter a plausible patient weight (0.5–150 kg) first — mL/kg figures are meaningless without it."); return false; }
    if (ioEntries.length > 0 && ioBoundLabel.trim() !== ioPatientLabel.trim()) setIoNoUrineConfirmed(false); // binding existing entries under a new label = new patient; same label+date confirm stands via key (M3)
    setIoBoundLabel(ioPatientLabel.trim());
    setIoBoundWeight(ioWt);
    setIoBoundDate(ioTodayStr);
    setIoLegacyUnbound(false);
    return true;
  };
  const addIoEntry = () => {
    // m5: entry add is gated on load like persist already was —
    // charting into a not-yet-loaded chart composited two charts.
    if(!ioLoaded){ setIoEntryError("Chart is still loading from this device — wait a moment, then add the entry."); return; }
    const v = strictNumber(ioVolume)||0;
    if(!inPlausibleRange(v,0.1,5000)) return; // absurd volume never charts; warning below explains
    if(!bindIoChart()) return;
    if(ioStale){ setIoEntryError("This chart is from a previous day — confirm it is the same patient (button above) or clear it before charting."); return; }
    setIoEntryError("");
    if(ioEditId){
      setIoEntries(prev=>prev.map(e=>e.id===ioEditId?{...e,kind:ioKind,type:ioType,volume:v,time:ioTime.trim()}:e));
      setIoEditId(null);
    } else {
      setIoEntries(prev=>[...prev,{id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),kind:ioKind,type:ioType,volume:v,time:ioTime.trim()}]);
    }
    setIoVolume("");
    setIoTime("");
  };
  const deleteIoEntry = (id:string) => {
    // Loop16-2 m-b: delete-last in the held stored+new state
    // behaves like the instructed clear — discarding the
    // stored chart — instead of reaching zero entries and
    // letting the persist-effect retry resurrect it whole.
    if(ioHeldStoredRef.current &&
       ioEntriesRef.current.filter(x=>x.id!==id).length===0){
      ioHeldStoredRef.current = false;
      ioClearedBeforeLoadRef.current = true; // explicit clear wins whole (M-B)
      ioLoadFailedRef.current = false;
    }
    setIoEntries(prev=>{
      const next = prev.filter(x=>x.id!==id);
      if(next.length===0&&prev.length>0){
        // Last entry deleted: unbind so the old patient/weight/date
        // is not armed for the next chart (drain m5 family) — and the
        // no-urine confirm belongs to that patient, never the next (M4).
        setIoBoundLabel(""); setIoBoundWeight(""); setIoBoundDate(""); setIoLegacyUnbound(false);
        setIoNoUrineConfirmed(false);
        setIoWt(""); setIoPatientLabel(""); setIoHours(""); // W3/m5: old weight/label/hours never arm the next chart; hook resyncs current patient
        setIoVolume(""); setIoTime(""); setIoKind("in"); setIoType(IO_INTAKE_TYPES[0]); setIoEntryError(""); // m3: volume/time/kind/type never inherit
      }
      return next;
    });
    if(ioEditId===id) cancelIoEdit();
  };
  const confirmIoSamePatient = () => { setIoBoundDate(ioTodayStr); setIoHours(""); setIoNoUrineConfirmed(false); setIoEntryError(""); }; // M3: yesterday's hours AND no-urine confirm never carry into today
  const clearIoChart = () => {
    ioClearedBeforeLoadRef.current = true; // M4/M-B: explicit clear wins whole, incl. after a failed read
    ioLoadFailedRef.current = false;
    setIoEntries([]); setIoNoUrineConfirmed(false); setIoEditId(null);
    ioHeldStoredRef.current = false; // m-b: held state resolved by clear
    setIoPatientLabel(""); setIoBoundLabel(""); setIoBoundWeight(""); setIoBoundDate("");
    setIoLegacyUnbound(false); setIoDiscarded(0); setIoEntryError("");
    setIoWt(""); setIoHours(""); setIoVolume(""); setIoTime("");
    setIoKind("in"); setIoType(IO_INTAKE_TYPES[0]);
    AsyncStorage.removeItem("picu_io_chart_v1").catch(()=>{});
  };
  const startIoEdit = (e:IOEntry) => {
    setIoEditId(e.id);
    setIoKind(e.kind);
    setIoType(e.type);
    setIoVolume(String(e.volume));
    setIoTime(e.time);
  };
  const cancelIoEdit = () => { setIoEditId(null); setIoVolume(""); setIoTime(""); };
  const ioByType = (kind:"in"|"out") => {
    const m = new Map<string,number>();
    for(const e of ioEntries){ if(e.kind===kind) m.set(e.type,(m.get(e.type)??0)+e.volume); }
    return [...m.entries()];
  };
  const shareIoSummary = async () => {
    if(!ioVerdictAllowed) return; // stale/unbound charts never export a live summary
    const lines = [
      "PeadsCal — Fluid Balance (I/O) Shift Summary",
      `Patient: ${ioBoundLabel} · Chart date: ${ioBoundDate}`,
      `Weight: ${ioEffWtNum} kg (bound) · Period: ${ioHoursNum>0?ioHoursNum+" h":"—"}`,
      "",
      "INTAKE",
      ...ioByType("in").map(([t,v])=>`• ${t}: ${v} mL`),
      `Total IN: ${ioTotalIn} mL`,
      "",
      "OUTPUT",
      ...ioByType("out").map(([t,v])=>`• ${t}: ${v} mL`),
      `Total OUT: ${ioTotalOut} mL`,
      "",
      `Net balance: ${ioNet>0?"+":""}${ioNet} mL${ioNetPerKg!==null?` (${ioNetPerKg} mL/kg)`:""}`,
      `Urine output: ${ioUop!==null?ioUop+" mL/kg/hr"+(ioNoUrineConfirmed&&!ioHasUrineEntry?" (clinician-confirmed: no urine this period)":""):"not assessed — no urine entry charted (not measured zero)"}`,
      "",
      "Entries:",
      ...ioEntries.map(e=>`${e.time?e.time+" — ":""}${e.type}: ${e.kind==="in"?"+":"−"}${e.volume} mL`),
    ];
    try { await Share.share({ message: lines.join("\n"), title: "Fluid Balance — shift summary" }); } catch {}
  };

  // ── Inline input styles ───────────────────────────────────────────────────
  const inputStyle = {color:tp,backgroundColor:inputBg,borderColor:border,borderWidth:1,borderRadius:10,paddingHorizontal:12,paddingVertical:10,fontSize: Math.round(16 * activeTextScale),fontWeight:"600" as const};

  function renderContent() {
    switch (id) {
      // ── GROWTH CHARTS ─────────────────────────────────────────────────────
      // ── DOSE DOUBLE-CHECK — lib/doseCheck.ts (never false-pass) ───────────
      case "dose-check": {
        const c = {
          card: { backgroundColor: card, borderRadius: 14, borderWidth: 1, borderColor: border, padding: 14 },
          cardTitle: { fontSize: Math.round(15 * activeTextScale), fontWeight: "800" as const, color: tp, marginBottom: 6 },
          note: { fontSize: Math.round(12.5 * activeTextScale), color: tm, lineHeight: Math.round(18 * activeTextScale) },
          ref: { fontSize: Math.round(11 * activeTextScale), color: tm, fontStyle: "italic" as const, marginTop: 10, lineHeight: Math.round(16 * activeTextScale) },
        };
        const dcDrug = DRUGS.find(d=>d.id===dcDrugId) || null;
        const dcMatches = dcQuery.trim() ? DRUGS.filter(d=>matchesDrugQuery([d.name, d.genericName ?? ""], dcQuery)).slice(0,8) : [];
        const dcDose = dcDrug ? dcDrug.doses[Math.min(dcDoseIdx, dcDrug.doses.length-1)] : null;
        // Prepared amount is a TOTAL (e.g. mg), while formulary rows carry
        // units like "mg/kg/dose" — normalise the row unit to its base unit
        // at this boundary so lib/doseCheck compares like with like. The
        // perKg flag (verified consistent with the unit) drives scaling.
        const dcBaseUnit = dcDose ? dcDose.unit.split("/")[0].trim() : "";
        const massToMg: Record<string, number> = { mg: 1, mcg: 0.001, g: 1000 };
        const dcAmt = strictNumber(dcAmount);
        let dcAmtBase: number | null = null;
        if (Number.isFinite(dcAmt) && dcAmt > 0) {
          if (dcUnit === dcBaseUnit) dcAmtBase = dcAmt;
          else if (massToMg[dcUnit] !== undefined && massToMg[dcBaseUnit] !== undefined) dcAmtBase = (dcAmt * massToMg[dcUnit]) / massToMg[dcBaseUnit];
        }
        const dcResult = dcDose && dcAmtBase !== null
          ? checkPreparedDose({
              row: { ...dcDose, unit: dcBaseUnit },
              preparedDose: dcAmtBase,
              preparedUnit: dcBaseUnit,
              weightKg: weightConfirmed ? weight : 0,
              ageMonths: dcAgeMonths.trim() ? strictNumber(dcAgeMonths) : undefined,
              routePrepared: dcRoute,
              dosesPerDay: dcDosesPerDay.trim() ? strictNumber(dcDosesPerDay) : undefined,
              cumulativeAlreadyGiven: dcCumulative.trim() ? strictNumber(dcCumulative) : undefined,
            })
          : dcDose && Number.isFinite(dcAmt) && dcAmt > 0
            ? { verdict: "cannot-verify" as const, reasons: [`Unit mismatch: prepared in ${dcUnit}, formulary row is in ${dcBaseUnit}. Convert and re-check — never compare across units.`] }
            : null;
        const dcColor = dcResult?.verdict === "pass" ? "#059669" : dcResult?.verdict === "fail" ? "#DC2626" : "#D97706";
        const dcVerdictLabel = dcResult?.verdict === "pass" ? "✓ WITHIN RANGE" : dcResult?.verdict === "fail" ? "✗ OUT OF RANGE — DO NOT GIVE, RECALCULATE" : "⚠ CANNOT VERIFY — do not treat as a pass";
        const fmtN = (n: number) => n >= 100 ? Math.round(n).toString() : n >= 10 ? (+n.toFixed(1)).toString() : (+n.toFixed(3)).toString();
        const dcRoutes = dcDrug ? [...new Set(dcDrug.doses.map(d=>d.route))] : [];
        const dcUnitOptions = dcBaseUnit ? [...new Set([dcBaseUnit, ...(massToMg[dcBaseUnit] !== undefined ? ["mg","mcg","g"] : [])])] : ["mg","mcg","g","units","mL"];
        return (
          <View style={{gap:12}}>
            <View style={c.card}><Text style={c.cardTitle}>Dose Double-Check — {weightConfirmed ? `${weight} kg` : "set patient weight first"}</Text>
              <Text style={c.note}>Choose the drug and the exact use/route row, confirm the route you prepared for, then enter the prepared TOTAL dose. Per-day rows need doses/day that matches the row frequency; fixed, absolute (non-weight-based) rows without a structured age/weight band, non-calculable, infusion-rate and unrecorded-basis rows can never pass here. Enter age so weight-for-age plausibility is cross-checked.</Text>
              <TextInput style={inputStyle} value={dcQuery} onChangeText={(t)=>{setDcQuery(t);}} placeholder="Type the drug name…" placeholderTextColor={tm} />
              {dcMatches.length>0 && (
                <View style={{gap:6, marginTop:8}}>
                  {dcMatches.map(d=>(
                    <TouchableOpacity key={d.id} onPress={()=>{setDcDrugId(d.id); setDcDoseIdx(0); setDcRoute(""); setDcQuery(d.name);}} style={{padding:10, borderRadius:10, borderWidth:1, borderColor: dcDrugId===d.id ? "#059669" : border, backgroundColor: dcDrugId===d.id ? "#05966918" : "transparent"}}>
                      <Text style={{color:tp, fontWeight:"700", fontSize: Math.round(13.5 * activeTextScale)}}>{d.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
            {dcDrug && dcDose && (
              <View style={c.card}><Text style={c.cardTitle}>{dcDrug.name} — choose the use</Text>
                <View style={{flexDirection:"row", flexWrap:"wrap", gap:6}}>
                  {dcDrug.doses.map((dd,i)=>(
                    <TouchableOpacity key={i} onPress={()=>{setDcDoseIdx(i); setDcUnit(dd.unit.split("/")[0].trim());}} style={{paddingHorizontal:10, paddingVertical:7, borderRadius:999, borderWidth:1, borderColor: dcDoseIdx===i ? "#059669" : border, backgroundColor: dcDoseIdx===i ? "#059669" : "transparent"}}>
                      <Text style={{color: dcDoseIdx===i ? "#FFFFFF" : tp, fontWeight:"700", fontSize: Math.round(11.5 * activeTextScale)}}>{dd.label || dd.route || ("Dose " + (i+1))}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={[c.note, {marginTop:8}]}>
                  Selected row: <Text style={{fontWeight:"800", color:tp}}>{dcDose.label ? dcDose.label + " · " : ""}{dcDose.route} · {dcDose.min ?? dcDose.value}{dcDose.max !== undefined && dcDose.max !== (dcDose.min ?? dcDose.value) ? `–${dcDose.max}` : ""} {dcDose.unit}</Text>
                  {dcDose.doseBasis ? ` · basis: ${dcDose.doseBasis}` : " · basis not recorded"}
                  {dcDose.calculable === false ? " · NOT CALCULABLE" : ""}
                  {dcDose.frequency ? ` · ${dcDose.frequency}` : ""}
                </Text>
                <Text style={[c.note, {marginTop:10, fontWeight:"700"}]}>Route you prepared for (must match the row):</Text>
                <View style={{flexDirection:"row", flexWrap:"wrap", gap:6, marginTop:6}}>
                  {dcRoutes.map(r=>(
                    <TouchableOpacity key={r} onPress={()=>setDcRoute(r)} style={{paddingHorizontal:10, paddingVertical:7, borderRadius:999, borderWidth:1, borderColor: dcRoute===r ? "#059669" : border, backgroundColor: dcRoute===r ? "#059669" : "transparent"}}>
                      <Text style={{color: dcRoute===r ? "#FFFFFF" : tp, fontWeight:"700", fontSize: Math.round(11.5 * activeTextScale)}}>{r}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={{flexDirection:"row", gap:8, marginTop:10}}>
                  <TextInput style={[inputStyle, {flex:1}]} value={dcAgeMonths} onChangeText={setDcAgeMonths} keyboardType="decimal-pad" placeholder="Age (months) — for plausibility check" placeholderTextColor={tm} />
                  {dcDose.doseBasis === "per-day" && (
                    <TextInput style={[inputStyle, {flex:1}]} value={dcDosesPerDay} onChangeText={setDcDosesPerDay} keyboardType="decimal-pad" placeholder="Doses per day (required)" placeholderTextColor={tm} />
                  )}
                </View>
                {dcDose.maxCumulativeDose_num !== undefined && (
                  <TextInput style={[inputStyle, {marginTop:8}]} value={dcCumulative} onChangeText={setDcCumulative} keyboardType="decimal-pad" placeholder={`Total already given (${dcBaseUnit}) — cumulative max ${dcDose.maxCumulativeDose_num} ${dcBaseUnit}`} placeholderTextColor={tm} />
                )}
                <View style={{flexDirection:"row", gap:8, marginTop:8}}>
                  <TextInput style={[inputStyle, {flex:1}]} value={dcAmount} onChangeText={setDcAmount} keyboardType="decimal-pad" placeholder="Prepared total dose" placeholderTextColor={tm} />
                  <View style={{flexDirection:"row", gap:4}}>
                    {dcUnitOptions.map(u=>(
                      <TouchableOpacity key={u} onPress={()=>setDcUnit(u)} style={{paddingHorizontal:9, paddingVertical:10, borderRadius:10, borderWidth:1, borderColor: dcUnit===u ? "#059669" : border, backgroundColor: dcUnit===u ? "#059669" : "transparent"}}>
                        <Text style={{color: dcUnit===u ? "#FFFFFF" : tp, fontWeight:"700", fontSize:12}}>{u}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
                {dcAmtBase !== null && dcUnit !== dcBaseUnit && (
                  <Text style={[c.note, {marginTop:6}]}>Entered {dcAmt} {dcUnit} = {fmtN(dcAmtBase)} {dcBaseUnit} — checked in {dcBaseUnit}.</Text>
                )}
                {dcResult && (
                  <View style={{marginTop:10, borderRadius:10, padding:12, backgroundColor: dcColor + "1A", borderWidth:1, borderColor: dcColor}}>
                    <Text style={{color: dcColor, fontWeight:"800", fontSize: Math.round(15 * activeTextScale)}}>{dcVerdictLabel}</Text>
                    {dcResult.expectedLow !== undefined && dcResult.expectedHigh !== undefined && (
                      <Text style={{color: tp, fontWeight:"700", fontSize: Math.round(13 * activeTextScale), marginTop:4}}>Expected: {fmtN(dcResult.expectedLow)} – {fmtN(dcResult.expectedHigh)} {dcBaseUnit} at {weight} kg</Text>
                    )}
                    {dcResult.reasons.map((r,i)=>(
                      <Text key={i} style={{color: tp, fontSize: Math.round(12.5 * activeTextScale), marginTop:4, lineHeight: Math.round(17 * activeTextScale)}}>{r}</Text>
                    ))}
                  </View>
                )}
                <Text style={c.ref}>Reference: PeadsCal dataset — Harriet Lane 24e / Nelson. This is only a check; the final decision always rests on clinical judgement and a second nurse's verification.</Text>
              </View>
            )}
          </View>
        );
      }
      case "growth": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
            <View>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:"#0D9488"}}>WHO Child Growth Standards</Text>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginTop:1}}>Nelson's Pediatrics 22e · Harriet Lane 24e</Text>
            </View>
            <StarButton isFav={isFav("tool-growth")} onToggle={()=>toggleFav({id:"tool-growth",type:"tool",label:"Growth Charts",color:"#0D9488"})} size={18} color="#0D9488"/>
          </View>
          <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,fontStyle:"italic"}}>Weight-for-Age · Z-score (SD) · Nutritional Status Classification</Text>

          <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm}}>Sex (select — not assumed)</Text>
          <View style={{flexDirection:"row",gap:8}}>
            {(["M","F"] as const).map(s=>(
              <TouchableOpacity key={s} onPress={()=>setGrowthSex(s)} style={{flex:1,paddingVertical:10,borderRadius:10,alignItems:"center",backgroundColor:growthSex===s?(s==="M"?"#0D9488":"#7C3AED"):isDark?"#1E293B":"#F1F5F9",borderWidth:2,borderColor:growthSex===s?(s==="M"?"#0D9488":"#7C3AED"):isDark?"#334155":"#CBD5E1"}}>
                <Text style={{fontWeight:"700",fontSize: Math.round(14 * activeTextScale),color:growthSex===s?"#FFFFFF":tm}}>{s==="M"?"♂ Male":"♀ Female"}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm}}>Age</Text>
          <View style={{flexDirection:"row",gap:8}}>
            <TextInput style={[inputStyle,{flex:1}]} value={growthAge} onChangeText={setGrowthAge} keyboardType="decimal-pad" placeholder="e.g. 18" placeholderTextColor={tm}/>
            {(["months","years"] as const).map(u=>(
              <TouchableOpacity key={u} onPress={()=>{ setGrowthAge((cur)=>convertAgeText(cur,growthAgeUnit,u)); setGrowthAgeUnit(u); }} style={{paddingHorizontal:12,paddingVertical:10,borderRadius:10,justifyContent:"center",backgroundColor:growthAgeUnit===u?"#0D9488":isDark?"#1E293B":"#F1F5F9",borderWidth:2,borderColor:growthAgeUnit===u?"#0D9488":isDark?"#334155":"#CBD5E1"}}>
                <Text style={{fontWeight:"700",fontSize: Math.round(13 * activeTextScale),color:growthAgeUnit===u?"#FFFFFF":tm}}>{u==="months"?"Months":"Years"}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm}}>Weight (kg)</Text>
          <TextInput style={inputStyle} value={growthWeight} onChangeText={setGrowthWeight} keyboardType="decimal-pad" placeholder="e.g. 12.5" placeholderTextColor={tm}/>

          <TouchableOpacity onPress={()=>setGrowthEdema(!growthEdema)} style={{flexDirection:"row",alignItems:"center",gap:10,padding:10,borderRadius:10,backgroundColor:growthEdema?"#FEF3C7":isDark?"#1E293B":"#F8FAFC",borderWidth:1.5,borderColor:growthEdema?"#F59E0B":isDark?"#334155":"#E2E8F0"}}>
            <View style={{width:22,height:22,borderRadius:6,borderWidth:2,borderColor:growthEdema?"#F59E0B":isDark?"#475569":"#CBD5E1",backgroundColor:growthEdema?"#F59E0B":"transparent",justifyContent:"center",alignItems:"center"}}>
              {growthEdema&&<Feather name="check" size={13} color="#FFFFFF"/>}
            </View>
            <View style={{flex:1}}>
              <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:growthEdema?"#92400E":tp}}>Bilateral pitting oedema?</Text>
              <Text style={{fontSize: Math.round(10 * activeTextScale),color:tm,marginTop:1}}>Bilateral pitting oedema = SAM criterion; also falsely elevates weight</Text>
            </View>
          </TouchableOpacity>

          <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm}}>MUAC (mm, 6–59 months — for SAM/MAM)</Text>
          <TextInput style={inputStyle} value={growthMuac} onChangeText={setGrowthMuac} keyboardType="decimal-pad" placeholder="e.g. 118" placeholderTextColor={tm}/>
          {growthMuacWarning&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ {growthMuacWarning}</Text>}
          {growthMuac.trim()!==""&&!growthMuacWarning&&growthNutrition==="not-acute-malnutrition"&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#16A34A",fontWeight:"700"}}>MUAC assessed (6–59 mo): not SAM/MAM by MUAC{ growthEdema ? " — but bilateral oedema defines SAM, see banner" : ""}.</Text>}
          {(growthNutrition==="SAM"||growthNutrition==="MAM")&&<View style={{backgroundColor:growthNutrition==="SAM"?"#FEE2E2":"#FEF9C3",borderColor:growthNutrition==="SAM"?"#DC2626":"#FDE047",borderWidth:2,borderRadius:10,padding:12}}><Text style={{color:growthNutrition==="SAM"?"#DC2626":"#92400E",fontWeight:"800",fontSize: Math.round(13 * activeTextScale)}}>{growthNutrition==="SAM"?"CRITICAL: Severe Acute Malnutrition (SAM)":"Moderate Acute Malnutrition (MAM)"}</Text><Text style={{color:tm,fontSize: Math.round(12 * activeTextScale),marginTop:2}}>{growthNutrition==="SAM"?"Refer to Dietitian — Initiate SAM Protocol. ":""}{SAM_NOTE}</Text></View>}

          {(!growthSex||(growthAgeMonths>216))&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#D97706",fontWeight:"700"}}>{growthAgeMonths>216?"Age is beyond the WHO weight-for-age table (max 216 months / 18 years) — no centile is shown.":"Select the child's sex to see the centile — sex is never assumed."}</Text>}
          {growthWeight.trim()!==""&&!growthWtPlausible&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ Weight {growthWeight} kg is outside the plausible paediatric range (0.5–150 kg) — re-check the entry; no centile is shown.</Text>}
          {growthResult&&growthRefs&&(
            <View style={{gap:10}}>
              {growthEdema&&<View style={{backgroundColor:"#FEF9C3",borderColor:"#FDE047",borderWidth:1.5,borderRadius:10,padding:10,flexDirection:"row",alignItems:"flex-start",gap:8}}><Feather name="droplet" size={16} color="#B45309"/><Text style={{flex:1,fontSize: Math.round(12 * activeTextScale),color:"#92400E",fontWeight:"600"}}>Weight may be falsely elevated due to fluid overload. Z-score may underestimate severity.{"\n"}<Text style={{fontStyle:"italic",fontWeight:"400"}}>Note: bilateral oedema itself defines SAM (Nelson Ch.62/WHO) — see nutrition banner</Text></Text></View>}
              {fttAlert&&<View style={{backgroundColor:"#FEE2E2",borderColor:"#DC2626",borderWidth:2,borderRadius:10,padding:12,flexDirection:"row",alignItems:"center",gap:8}}><Feather name="trending-down" size={18} color="#DC2626"/><View style={{flex:1}}><Text style={{color:"#DC2626",fontWeight:"800",fontSize: Math.round(13 * activeTextScale)}}>Warning: Potential Growth Failure</Text><Text style={{color:"#B91C1C",fontSize: Math.round(12 * activeTextScale),marginTop:2}}>Percentile has crossed a major centile line since last saved entry.</Text></View></View>}
              <View style={{flexDirection:"row",gap:8}}>
                <View style={{flex:1,backgroundColor:growthResult.color+"18",borderColor:growthResult.color+"50",borderWidth:1.5,borderRadius:10,padding:12,alignItems:"center"}}>
                  <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,fontWeight:"600",marginBottom:2}}>Z-SCORE (SD)</Text>
                  <Text style={{fontSize: Math.round(26 * activeTextScale),fontWeight:"800",color:growthResult.color}}>{growthResult.zscore>0?"+":""}{growthResult.zscore}</Text>
                  {zTrend!==null&&<Text style={{fontSize: Math.round(11 * activeTextScale),color:zTrend>=0?"#16A34A":"#DC2626",fontWeight:"700",marginTop:2}}>{zTrend>=0?"↑":"↓"} {zTrend>=0?"+":""}{Math.round(zTrend*10)/10} vs last</Text>}
                </View>
                <View style={{flex:1,backgroundColor:growthResult.color+"18",borderColor:growthResult.color+"50",borderWidth:1.5,borderRadius:10,padding:12,alignItems:"center"}}>
                  <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,fontWeight:"600",marginBottom:2}}>PERCENTILE</Text>
                  <Text style={{fontSize: Math.round(14 * activeTextScale),fontWeight:"800",color:growthResult.color,textAlign:"center"}}>{growthResult.label}</Text>
                </View>
              </View>
              <View style={{backgroundColor:growthResult.nutritionColor+"15",borderColor:growthResult.nutritionColor+"60",borderWidth:1.5,borderRadius:10,padding:12}}>
                <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,fontWeight:"600",marginBottom:2}}>WEIGHT-FOR-AGE STATUS (not SAM/MAM)</Text>
                <Text style={{fontSize: Math.round(15 * activeTextScale),fontWeight:"800",color:growthResult.nutritionColor}}>{growthResult.nutritionStatus}</Text>
                <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,marginTop:3}}>{growthResult.note}</Text>
              </View>
              <TouchableOpacity onPress={saveGrowthEntry} style={{backgroundColor:"#0D9488",borderRadius:10,paddingVertical:12,alignItems:"center",flexDirection:"row",justifyContent:"center",gap:8}}>
                <Feather name="save" size={15} color="#FFFFFF"/>
                <Text style={{color:"#FFFFFF",fontWeight:"700",fontSize: Math.round(14 * activeTextScale)}}>Save This Entry</Text>
              </TouchableOpacity>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,fontStyle:"italic"}}>Reference for {Math.round(growthAgeMonths)} mo ({growthSex==="M"?"Boys":"Girls"}){growthInterp?.interpolated?` — interpolated between the ${growthInterp.anchorLowMonths}-mo and ${growthInterp.anchorHighMonths}-mo anchor rows`:""}: P3 = {growthRefs[0]} kg · P50 = {growthRefs[2]} kg · P97 = {growthRefs[4]} kg</Text>
            </View>
          )}

          {growthEntries.length>0&&(
            <View style={{backgroundColor:isDark?"#0F172A":"#F0FDF4",borderColor:isDark?"#1A3A2A":"#BBF7D0",borderWidth:1,borderRadius:10,padding:12}}>
              <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
                <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"800",color:"#16A34A"}}>Z-Score Trend ({growthEntries.length} saved — not patient-bound)</Text>
                <TouchableOpacity onPress={clearGrowthEntries}><Text style={{fontSize: Math.round(11 * activeTextScale),color:"#DC2626",fontWeight:"600"}}>Clear</Text></TouchableOpacity>
              </View>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginBottom:6}}>Saved on this device with dates/ages below. Clear before charting a different child — trend and growth-failure alerts compare against the last saved entry only after you confirm it is the same child.</Text>
              <Chip label={growthSameChild?"Last saved entry IS this child ✓ (tap to undo)":"Confirm: last saved entry is THIS child"} color="#0D9488" selected={growthSameChild} onPress={()=>setGrowthSameChild(!growthSameChild)} isDark={isDark}/>
              <View style={{flexDirection:"row",alignItems:"flex-end",gap:6,marginBottom:8,marginTop:8}}>
                {growthEntries.map((entry)=>{
                  const dc=entry.zscore<-3?"#DC2626":entry.zscore<-2?"#F59E0B":"#16A34A";
                  const bh=Math.max(8,Math.min(40,24+entry.zscore*6));
                  return(<View key={entry.id} style={{flex:1,alignItems:"center",gap:3}}><Text style={{fontSize: Math.round(9 * activeTextScale),color:dc,fontWeight:"700"}}>{entry.zscore>0?"+":""}{entry.zscore}</Text><View style={{width:"100%",height:bh,backgroundColor:dc+"CC",borderRadius:4}}/><Text style={{fontSize: Math.round(8 * activeTextScale),color:tm,textAlign:"center"}}>{entry.ageMonths}mo</Text></View>);
                })}
              </View>
            </View>
          )}
        </View>
      );

      // ── VIS / CARDIAC ─────────────────────────────────────────────────────
      case "vis": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end"}}>
            <StarButton isFav={isFav("tool-vis")} onToggle={()=>toggleFav({id:"tool-vis",type:"tool",label:"VIS / Cardiac",color:"#E53E3E"})} size={18} color="#E53E3E"/>
          </View>
          <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,fontStyle:"italic"}}>Vasoactive-Inotropic Score (Wernovsky et al. 1995){"\n"}VIS = Dopa + Dobu + 100×Epi + 10×Milrinone + 10000×Vaso (units/kg/min) + 100×Norepi — vasopressin below is entered in units/kg/HR and converted (÷60)</Text>
          {(["dopa","dobu","epi","mil","vaso","norepi"] as const).map(key=>{
            const labels:Record<string,string>={dopa:"Dopamine (mcg/kg/min)",dobu:"Dobutamine (mcg/kg/min)",epi:"Epinephrine (mcg/kg/min)",mil:"Milrinone (mcg/kg/min)",vaso:"Vasopressin (units/kg/HR — converted ÷60)",norepi:"Norepinephrine (mcg/kg/min)"};
            return(
              <View key={key}>
                <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>{labels[key]}</Text>
                <TextInput style={inputStyle} value={vis[key]} onChangeText={t=>setVis(p=>({...p,[key]:t}))} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={tm}/>
              </View>
            );
          })}
          <View style={{backgroundColor:visResult.color+"15",borderColor:visResult.color+"40",borderWidth:1.5,borderRadius:12,padding:14,alignItems:"center"}}>
            <Text style={{fontSize: Math.round(24 * activeTextScale),fontWeight:"900",color:visResult.color}}>VIS = {visScoreValue === null ? "—" : +visScoreValue.toFixed(1)}</Text>
            <Text style={{fontSize: Math.round(13 * activeTextScale),color:tm,marginTop:4,textAlign:"center"}}>{visResult.label}</Text>
            <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginTop:6,textAlign:"center"}}>{VIS_NOTE}</Text>
          </View>

          {/* BP & Growth Calculator */}
          <BPGrowthCalc isDark={isDark} />

          {/* Vitals Table */}
          <View style={{backgroundColor:isDark?"#041B16":"#EFF6FF",borderColor:isDark?"#1D5243":"#BFDBFE",borderWidth:1,borderRadius:12,padding:12}}>
            <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:"#3B82F6",marginBottom:8}}>Normal Vitals by Age</Text>
            <View style={{flexDirection:"row",borderBottomWidth:1,borderBottomColor:border,paddingBottom:6,marginBottom:4}}>
              {["Age Group","HR","SBP","RR","MAP"].map(h=><Text key={h} style={{flex:1,fontSize: Math.round(11 * activeTextScale),fontWeight:"700",color:"#3B82F6",textAlign:"center"}}>{h}</Text>)}
            </View>
            {VITALS_TABLE.map(row=>(
              <View key={row.age} style={{flexDirection:"row",paddingVertical:5,borderBottomWidth:1,borderBottomColor:isDark?"#1E293B":"#F1F5F9"}}>
                <Text style={{flex:1,fontSize: Math.round(11 * activeTextScale),color:tp}}>{row.age}</Text>
                <Text style={{flex:1,fontSize: Math.round(11 * activeTextScale),color:tm,textAlign:"center"}}>{row.hr}</Text>
                <Text style={{flex:1,fontSize: Math.round(11 * activeTextScale),color:tm,textAlign:"center"}}>{row.sbp}</Text>
                <Text style={{flex:1,fontSize: Math.round(11 * activeTextScale),color:tm,textAlign:"center"}}>{row.rr}</Text>
                <Text style={{flex:1,fontSize: Math.round(11 * activeTextScale),color:tm,textAlign:"center"}}>{row.map}</Text>
              </View>
            ))}
          </View>
        <Text style={{fontSize: Math.round(10 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center",marginTop:10}}>Ref: VIS formula — Gaies et al., Crit Care Med 2010 · Normal vitals by age — PALS 2025 / Harriet Lane 24e</Text>
        </View>
      );

      // ── CARE BUNDLES ──────────────────────────────────────────────────────
      case "bundles": return (
        <View style={{gap:10}}>
          <Text style={{fontSize: Math.round(11.5 * activeTextScale),color:"#D97706",fontWeight:"700"}}>⚠ These bundles are largely ADULT-derived (FASTHUG/VAP/CLABSI/CAUTI) and are not in Harriet Lane 24e. Adult-only items are labelled in-line — apply only per your paediatric unit protocol. Ticks are saved on this device for TODAY only ({bundleDateStr}); a previous day's checklist is not restored. Reset for each new patient.</Text>
          {bundlesStaleNotice&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ A checklist from a previous day (or undated) was found and NOT restored — today's bundles start unticked. Do not read yesterday's ticks as this patient's.</Text>}
          <View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>
            <Chip label={`FASTHUG (${fasthugPct}%)`} color="#0D9488" selected={bundleTab==="fasthug"} onPress={()=>setBundleTab("fasthug")} isDark={isDark}/>
            <Chip label={`VAP (${vapPct}%)`} color="#E53E3E" selected={bundleTab==="vap"} onPress={()=>setBundleTab("vap")} isDark={isDark}/>
            <Chip label={`CLABSI (${clabsiPct}%)`} color="#7C3AED" selected={bundleTab==="clabsi"} onPress={()=>setBundleTab("clabsi")} isDark={isDark}/>
            <Chip label={`CAUTI (${cautiPct}%)`} color="#F59E0B" selected={bundleTab==="cauti"} onPress={()=>setBundleTab("cauti")} isDark={isDark}/>
          </View>
          {bundleTab==="fasthug"&&(
            <>
              <Text style={{fontSize: Math.round(14 * activeTextScale),fontWeight:"700",color:"#0D9488"}}>FASTHUG (Daily ICU Checklist)</Text>
              <View style={{height:6,borderRadius:3,backgroundColor:isDark?"#1D5243":"#E2E8F0"}}><View style={{height:6,borderRadius:3,width:`${fasthugPct}%` as any,backgroundColor:fasthugPct===100?"#16A34A":"#0D9488"}}/></View>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm}}>{fasthugChecked.filter(Boolean).length}/{FASTHUG_BUNDLE.length} complete</Text>
              {FASTHUG_BUNDLE.map((item,i)=>(
                <TouchableOpacity key={i} onPress={()=>{markBundleDirty("fasthug",i,!fasthugChecked[i]);setFasthugChecked(p=>p.map((v,j)=>j===i?!v:v));}} style={{flexDirection:"row",alignItems:"center",gap:10,paddingVertical:8}}>
                  <View style={{width:22,height:22,borderRadius:6,borderWidth:2,justifyContent:"center",alignItems:"center",backgroundColor:fasthugChecked[i]?"#16A34A":"transparent",borderColor:fasthugChecked[i]?"#16A34A":isDark?"#3D5470":"#CBD5E1"}}>{fasthugChecked[i]&&<Feather name="check" size={12} color="#FFF"/>}</View>
                  <Text style={{flex:1,fontSize: Math.round(13 * activeTextScale),color:fasthugChecked[i]?tm:tp,textDecorationLine:fasthugChecked[i]?"line-through":"none"}}>{item}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity onPress={()=>{markBundleReset("fasthug",FASTHUG_BUNDLE.length);setFasthugChecked(FASTHUG_BUNDLE.map(()=>false));}} style={{flexDirection:"row",alignItems:"center",gap:6,paddingVertical:8}}><Feather name="rotate-ccw" size={14} color={tm}/><Text style={{fontSize: Math.round(12 * activeTextScale),color:tm}}>Reset checklist</Text></TouchableOpacity>
            </>
          )}
          {bundleTab==="vap"&&(
            <>
              <Text style={{fontSize: Math.round(14 * activeTextScale),fontWeight:"700",color:"#E53E3E"}}>Ventilator-Associated Pneumonia (VAP) Prevention</Text>
              <View style={{height:6,borderRadius:3,backgroundColor:isDark?"#1D5243":"#E2E8F0"}}><View style={{height:6,borderRadius:3,width:`${vapPct}%` as any,backgroundColor:vapPct===100?"#16A34A":"#E53E3E"}}/></View>
              {VAP_BUNDLE_UPDATED.map((item,i)=>(
                <TouchableOpacity key={i} onPress={()=>{markBundleDirty("vap",i,!vapChecked[i]);setVapChecked(p=>p.map((v,j)=>j===i?!v:v));}} style={{flexDirection:"row",alignItems:"center",gap:10,paddingVertical:8}}>
                  <View style={{width:22,height:22,borderRadius:6,borderWidth:2,justifyContent:"center",alignItems:"center",backgroundColor:vapChecked[i]?"#16A34A":"transparent",borderColor:vapChecked[i]?"#16A34A":isDark?"#3D5470":"#CBD5E1"}}>{vapChecked[i]&&<Feather name="check" size={12} color="#FFF"/>}</View>
                  <Text style={{flex:1,fontSize: Math.round(13 * activeTextScale),color:vapChecked[i]?tm:tp,textDecorationLine:vapChecked[i]?"line-through":"none"}}>{item}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity onPress={()=>{markBundleReset("vap",VAP_BUNDLE_UPDATED.length);setVapChecked(VAP_BUNDLE_UPDATED.map(()=>false));}} style={{flexDirection:"row",alignItems:"center",gap:6,paddingVertical:8}}><Feather name="rotate-ccw" size={14} color={tm}/><Text style={{fontSize: Math.round(12 * activeTextScale),color:tm}}>Reset checklist</Text></TouchableOpacity>
            </>
          )}
          {bundleTab==="clabsi"&&(
            <>
              <Text style={{fontSize: Math.round(14 * activeTextScale),fontWeight:"700",color:"#7C3AED"}}>CLABSI Prevention (Central Line Bundle)</Text>
              <View style={{height:6,borderRadius:3,backgroundColor:isDark?"#1D5243":"#E2E8F0"}}><View style={{height:6,borderRadius:3,width:`${clabsiPct}%` as any,backgroundColor:clabsiPct===100?"#16A34A":"#7C3AED"}}/></View>
              {CLABSI_BUNDLE_UPDATED.map((item,i)=>(
                <TouchableOpacity key={i} onPress={()=>{markBundleDirty("clabsi",i,!clabsiChecked[i]);setClabsiChecked(p=>p.map((v,j)=>j===i?!v:v));}} style={{flexDirection:"row",alignItems:"center",gap:10,paddingVertical:8}}>
                  <View style={{width:22,height:22,borderRadius:6,borderWidth:2,justifyContent:"center",alignItems:"center",backgroundColor:clabsiChecked[i]?"#16A34A":"transparent",borderColor:clabsiChecked[i]?"#16A34A":isDark?"#3D5470":"#CBD5E1"}}>{clabsiChecked[i]&&<Feather name="check" size={12} color="#FFF"/>}</View>
                  <Text style={{flex:1,fontSize: Math.round(13 * activeTextScale),color:clabsiChecked[i]?tm:tp,textDecorationLine:clabsiChecked[i]?"line-through":"none"}}>{item}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity onPress={()=>{markBundleReset("clabsi",CLABSI_BUNDLE_UPDATED.length);setClabsiChecked(CLABSI_BUNDLE_UPDATED.map(()=>false));}} style={{flexDirection:"row",alignItems:"center",gap:6,paddingVertical:8}}><Feather name="rotate-ccw" size={14} color={tm}/><Text style={{fontSize: Math.round(12 * activeTextScale),color:tm}}>Reset checklist</Text></TouchableOpacity>
            </>
          )}
          {bundleTab==="cauti"&&(
            <>
              <Text style={{fontSize: Math.round(14 * activeTextScale),fontWeight:"700",color:"#F59E0B"}}>CAUTI Prevention (Urinary Catheter Bundle)</Text>
              <View style={{height:6,borderRadius:3,backgroundColor:isDark?"#1D5243":"#E2E8F0"}}><View style={{height:6,borderRadius:3,width:`${cautiPct}%` as any,backgroundColor:cautiPct===100?"#16A34A":"#F59E0B"}}/></View>
              {CAUTI_BUNDLE.map((item,i)=>(
                <TouchableOpacity key={i} onPress={()=>{markBundleDirty("cauti",i,!cautiChecked[i]);setCautiChecked(p=>p.map((v,j)=>j===i?!v:v));}} style={{flexDirection:"row",alignItems:"center",gap:10,paddingVertical:8}}>
                  <View style={{width:22,height:22,borderRadius:6,borderWidth:2,justifyContent:"center",alignItems:"center",backgroundColor:cautiChecked[i]?"#16A34A":"transparent",borderColor:cautiChecked[i]?"#16A34A":isDark?"#3D5470":"#CBD5E1"}}>{cautiChecked[i]&&<Feather name="check" size={12} color="#FFF"/>}</View>
                  <Text style={{flex:1,fontSize: Math.round(13 * activeTextScale),color:cautiChecked[i]?tm:tp,textDecorationLine:cautiChecked[i]?"line-through":"none"}}>{item}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity onPress={()=>{markBundleReset("cauti",CAUTI_BUNDLE.length);setCautiChecked(CAUTI_BUNDLE.map(()=>false));}} style={{flexDirection:"row",alignItems:"center",gap:6,paddingVertical:8}}><Feather name="rotate-ccw" size={14} color={tm}/><Text style={{fontSize: Math.round(12 * activeTextScale),color:tm}}>Reset checklist</Text></TouchableOpacity>
            </>
          )}
          <TouchableOpacity onPress={()=>{markBundleReset("fasthug",FASTHUG_BUNDLE.length);markBundleReset("vap",VAP_BUNDLE_UPDATED.length);markBundleReset("clabsi",CLABSI_BUNDLE_UPDATED.length);markBundleReset("cauti",CAUTI_BUNDLE.length);setFasthugChecked(FASTHUG_BUNDLE.map(()=>false));setVapChecked(VAP_BUNDLE_UPDATED.map(()=>false));setClabsiChecked(CLABSI_BUNDLE_UPDATED.map(()=>false));setCautiChecked(CAUTI_BUNDLE.map(()=>false));}} style={{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6,paddingVertical:10,borderRadius:10,backgroundColor:isDark?"#1A0505":"#FEE2E2",marginTop:8}}>
            <Feather name="rotate-ccw" size={14} color="#DC2626"/><Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:"#DC2626"}}>Reset All Bundles</Text>
          </TouchableOpacity>
        <Text style={{fontSize: Math.round(10 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center",marginTop:10}}>Ref: FASTHUG — Vincent, Crit Care 2005 (adult) · VAP / CLABSI / CAUTI bundles — IHI & Solutions for Patient Safety (SPS); paediatric adaptation per local protocol</Text>
        </View>
      );

      // ── IV FLUIDS ─────────────────────────────────────────────────────────
      case "fluids": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end"}}>
            <StarButton isFav={isFav("tool-fluids")} onToggle={()=>toggleFav({id:"tool-fluids",type:"tool",label:"IV Fluids",color:"#14B8A6"})} size={18} color="#14B8A6"/>
          </View>
          <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,fontStyle:"italic"}}>Holliday-Segar · Harriet Lane 24e Ch.11 (fluids) / Ch.18 (neonatal) · AAP 2018 isotonic maintenance</Text>
          <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm}}>Patient Weight (kg)</Text>
          <TextInput style={inputStyle} value={fluidWt} onChangeText={setFluidWt} keyboardType="decimal-pad" placeholder="e.g. 15" placeholderTextColor={tm}/>
          {fluidWt.trim()!==""&&!fluidWtPlausible&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ Weight {fluidWt} kg is outside the plausible paediatric range (0.5–150 kg) — re-check for a decimal/unit slip; no fluid volumes are calculated.</Text>}
          <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm}}>Clinical Scenario</Text>
          <View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>
            {[{key:"maintenance",label:"Maintenance"},{key:"neonatal",label:"Neonatal"},{key:"dehydration",label:"Dehydration"},{key:"resuscitation",label:"Resuscitation"},{key:"dka",label:"DKA / Metabolic"}].map(s=>(
              <Chip key={s.key} label={s.label} color={s.key==="resuscitation"||s.key==="dka"?"#DC2626":s.key==="neonatal"?"#7C3AED":"#14B8A6"} selected={scenario===s.key as any} onPress={()=>setScenario(s.key as any)} isDark={isDark}/>
            ))}
          </View>
          <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm}}>Maintenance Target (100% pre-selected — change if restricted)</Text>
          <View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>
            {([{key:100,label:"100% (Full — default)"},{key:75,label:"75% (3/4)"},{key:66,label:"66% (2/3)"},{key:50,label:"50% (1/2)"}]).map(m=>(
              <Chip key={m.key} label={m.label} color="#0D9488" selected={maintTarget===m.key as any} onPress={()=>setMaintTarget(m.key as any)} isDark={isDark}/>
            ))}
          </View>
          <View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>
            <Chip label={urineEstablished?"Urine output established ✓":"Urine output established?"} color="#14B8A6" selected={urineEstablished} onPress={()=>{ const next=!urineEstablished; setUrineEstablished(next); if(!next) setKClToggle(false); }} isDark={isDark}/>
            <Chip label={kClToggle&&urineEstablished?"Add KCl 20 mEq/L ✓":"Add KCl 20 mEq/L"} color="#14B8A6" selected={kClToggle&&urineEstablished} onPress={()=>{ if(!urineEstablished){ setKclBlockedMsg(true); return; } setKclBlockedMsg(false); setKClToggle(!kClToggle); }} isDark={isDark}/>
          </View>
          {(kclBlockedMsg||(kClToggle&&!urineEstablished))&&<Text style={{fontSize: Math.round(11.5 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>KCl NOT added: confirm urine output is established first (tap that chip yourself) — the app never asserts it for you (HL Ch.11).</Text>}
          {scenario==="neonatal"&&(
            <View style={{gap:8}}>
              <View style={{flexDirection:"row",gap:8}}>
                <View style={{flex:1}}><Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>Day of life</Text><TextInput style={inputStyle} value={neoDay} onChangeText={setNeoDay} keyboardType="decimal-pad" placeholder="e.g. 2" placeholderTextColor={tm}/></View>
                <View style={{flex:1}}><Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>Birth weight (g)</Text><TextInput style={inputStyle} value={neoBirthWt} onChangeText={setNeoBirthWt} keyboardType="decimal-pad" placeholder="e.g. 1200" placeholderTextColor={tm}/></View>
              </View>
              {neoEnteredInvalid&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ Day of life must be 1–28 and birth weight 300–6000 g — entered values outside this are not used; no neonatal estimate is shown.</Text>}
              {neoRange&&<Text style={{fontSize: Math.round(12.5 * activeTextScale),color:tp,fontWeight:"700"}}>HL Table 18.3 estimate: {neoRange.lo}–{neoRange.hi} mL/kg/day{neoWtConsistent?` = ${Math.round(neoRange.lo*neoWtKg)}–${Math.round(neoRange.hi*neoWtKg)} mL/day at ${neoWtKg} kg`:""} (adjust for insensible losses, gestation, humidity, feeds and local neonatal protocol)</Text>}
              {neoRange&&!neoWtConsistent&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ No mL/day total: patient weight {fluidWt.trim() === "" ? "is blank" : `${fluidWtNum} kg`} is implausible or contradicts birth weight {neoBirthWtNum} g (expected current weight roughly {+(neoBirthKg*0.7).toFixed(2)}–{+(neoBirthKg*1.6).toFixed(2)} kg) — re-check both weights (kg vs grams). Use the mL/kg/day range only until they agree.</Text>}
            </View>
          )}
          {scenario==="neonatal"&&<ScenarioFluidPanel scenario={scenario} kCl={kClToggle&&urineEstablished} isDark={isDark} textMuted={tm} textPrimary={tp}/>}
          {maintenance&&scenario!=="neonatal"&&(
            <>
              {fluidWtNum>100&&(
                <Text style={{fontSize: Math.round(11.5 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ Entered weight {fluidWtNum} kg is used in full (no silent cap) — verify the weight; Holliday-Segar is not validated at this size.</Text>
              )}
              {maintenance.hourly421>120&&(
                <Text style={{fontSize: Math.round(11.5 * activeTextScale),color:"#D97706",fontWeight:"600"}}>⚠ Rate exceeds the expert maintenance ceiling of ~120 mL/hr (HL Ch.11, absent cardiac/hepatic/renal pathology — lower if concerns). Cap per unit protocol.</Text>
              )}
              <View style={{backgroundColor:"#14B8A615",borderColor:"#14B8A640",borderWidth:1.5,borderRadius:12,padding:14}}>
                <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:"#14B8A6",marginBottom:8}}>Maintenance Fluids {maintTarget<100?`(${maintTarget}% of Holliday-Segar)`:""}</Text>
                <Row label="24-hour total" value={`${maintenance.daily} mL/day`} isDark={isDark}/>
                <Row label="Hourly rate (daily ÷ 24)" value={`${maintenance.hourly} mL/hr`} isDark={isDark}/>
                <Row label="Hourly rate (true 4-2-1)" value={`${maintenance.hourly421} mL/hr`} isDark={isDark}/>
                <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginTop:4}}>Daily÷24 and 4-2-1 differ slightly — prescribe ONE rate explicitly. Not suitable &lt;14 days old (use neonatal table).</Text>
              </View>
              <View style={{backgroundColor:"#DC262615",borderColor:"#DC262640",borderWidth:1.5,borderRadius:12,padding:14}}>
                <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:"#DC2626",marginBottom:8}}>Resuscitation Bolus (crystalloid)</Text>
                <Row label="10 mL/kg (max 1 L)" value={`${Math.min(Math.round(fluidWtNum*10),1000)} mL`} isDark={isDark}/>
                <Row label="20 mL/kg (max 1 L)" value={`${Math.min(Math.round(fluidWtNum*20),1000)} mL`} isDark={isDark}/>
                <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginTop:6}}>Reassess after every bolus — perfusion, lungs, liver edge.</Text>
              </View>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm}}>Dehydration Severity (assess — not pre-selected)</Text>
              <View style={{flexDirection:"row",gap:8}}>
                {([5,10,15] as const).map(pct=>(
                  <Chip key={pct} label={`${pct}% (${pct===5?"Mild":pct===10?"Moderate":"Severe"})`} color={pct===5?"#16A34A":pct===10?"#D97706":"#DC2626"} selected={dehydPct===pct} onPress={()=>setDehydPct(pct)} isDark={isDark}/>
                ))}
              </View>
              {dehydPct===null
                ? <Text style={{fontSize: Math.round(12 * activeTextScale),color:"#D97706",fontWeight:"700"}}>Select the assessed dehydration severity above to calculate the deficit — no severity is assumed.</Text>
                : <View style={{backgroundColor:"#D9770615",borderColor:"#D9770640",borderWidth:1.5,borderRadius:12,padding:14}}>
                <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:"#D97706",marginBottom:8}}>Fluid Deficit ({dehydPct}%) — replace over ~24 hr (HL Table 11.7)</Text>
                <Row label="Deficit volume" value={`${deficit} mL`} isDark={isDark}/>
                <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginTop:6,marginBottom:6}}>Bolus already given (mL) — subtracted from deficit</Text>
                <TextInput style={inputStyle} value={bolusGiven} onChangeText={setBolusGiven} keyboardType="decimal-pad" placeholder="e.g. 300" placeholderTextColor={tm}/>
                <Row label="Remaining deficit" value={`${remainingDeficit} mL`} isDark={isDark}/>
                {bolusNum>deficit&&deficit>0&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ Bolus already given ({bolusNum} mL) exceeds the calculated deficit ({deficit} mL) — remaining deficit is not negative; re-check severity/weight/bolus entries and reassess for fluid overload.</Text>}
                <Row label="First 8 hr (½ deficit + maintenance)" value={`${deficitFirst8Rate} mL/hr`} isDark={isDark}/>
                <Row label="Next 16 hr (½ deficit + maintenance)" value={`${deficitNext16Rate} mL/hr`} isDark={isDark}/>
                <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginTop:6}}>Plus ongoing losses: replace measured losses 1:1; if unmeasured, HL estimates 10 mL/kg per loose stool and 2 mL/kg per emesis. Mild–moderate dehydration: oral rehydration is an option. Check sodium — dysnatraemia needs a sodium-specific rate, not this generic schedule.</Text>
              </View>}
              <ScenarioFluidPanel scenario={scenario} kCl={kClToggle&&urineEstablished} isDark={isDark} textMuted={tm} textPrimary={tp}/>
            </>
          )}
        </View>
      );

      // ── ELECTROLYTES ──────────────────────────────────────────────────────
      case "electrolytes": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
            <View><Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:"#0D9488"}}>Electrolyte Correction</Text><Text style={{fontSize: Math.round(10 * activeTextScale),color:tm,marginTop:1}}>K⁺ Potassium correction</Text></View>
            <StarButton isFav={isFav("tool-electrolytes")} onToggle={()=>toggleFav({id:"tool-electrolytes",type:"tool",label:"Electrolyte Correction",color:"#0D9488"})} size={18} color="#0D9488"/>
          </View>
          <View style={{backgroundColor:isDark?"#041B16":"#EFF6FF",borderColor:isDark?"#1E3A5F":"#BFDBFE",borderWidth:1,borderRadius:12,padding:16,gap:12}}>
            <Text style={{fontSize: Math.round(13 * activeTextScale),color:tp,lineHeight:20}}>Electrolyte Correction (K⁺ and Na⁺ — deficit, recipe and safety checklist) lives in the Calculators &amp; Protocols hub and opens as a protocol section.</Text>
            <TouchableOpacity onPress={()=>router.push({ pathname: "/(tabs)/calcs", params: { section: "elec" } } as any)} style={{paddingVertical:12,borderRadius:10,alignItems:"center",backgroundColor:"#0D9488"}}>
              <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:"#FFFFFF"}}>Open Electrolyte Correction</Text>
            </TouchableOpacity>
          </View>
        </View>
      );

      // ── GCS ───────────────────────────────────────────────────────────────
      case "gcs": return (
        <View style={{gap:10}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end"}}><StarButton isFav={isFav("tool-gcs")} onToggle={()=>toggleFav({id:"tool-gcs",type:"tool",label:"Pediatric GCS",color:"#16A34A"})} size={18} color="#16A34A"/></View>
          <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,fontStyle:"italic"}}>Harriet Lane 24e Table 1.9 — standard GCS and modified infant scale are separate descriptor sets. Choose the scale first; nothing is pre-selected. Score range: 3–15. Record E/V/M components, not just the total (verbal cannot be scored normally if intubated — record as such).</Text>
          <View style={{flexDirection:"row",gap:8}}>
            <Chip label="Child (standard GCS)" color="#16A34A" selected={gcsMode==="child"} onPress={()=>setGcsMode("child")} isDark={isDark}/>
            <Chip label="Infant (modified scale)" color="#16A34A" selected={gcsMode==="infant"} onPress={()=>setGcsMode("infant")} isDark={isDark}/>
          </View>
          <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:tp}}>Eye Opening (E) — selected: {eye??"—"}</Text>
          <GCSOption options={EYE_OPTIONS} selected={eye??0} onSelect={setEye} isDark={isDark}/>
          {gcsMode===null
            ? <Text style={{fontSize: Math.round(12.5 * activeTextScale),color:"#D97706",fontWeight:"700"}}>⚠ Choose Child (standard) or Infant (modified) scale above first — verbal/motor descriptors differ and no scale is assumed.</Text>
            : (<>
          <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:tp}}>Verbal Response (V) — selected: {verbal??"—"}</Text>
          <GCSOption options={gcsMode==="infant"?VERBAL_INFANT:VERBAL_CHILD} selected={verbal??0} onSelect={setVerbal} isDark={isDark}/>
          <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:tp}}>Motor Response (M) — selected: {motor??"—"}</Text>
          <GCSOption options={gcsMode==="infant"?MOTOR_INFANT:MOTOR_CHILD} selected={motor??0} onSelect={setMotor} isDark={isDark}/>
            </>)}
          {gcsTotal!==null&&gcsResult?(
          <View style={{backgroundColor:gcsResult.color+"15",borderColor:gcsResult.color+"40",borderWidth:1.5,borderRadius:12,padding:16,alignItems:"center"}}>
            <Text style={{fontSize: Math.round(28 * activeTextScale),fontWeight:"900",color:gcsResult.color}}>GCS = {gcsTotal} / 15</Text>
            <Text style={{fontSize: Math.round(13 * activeTextScale),color:tm,marginTop:4}}>E{eye} + V{verbal} + M{motor} = {gcsTotal} ({gcsMode} scale)</Text>
            <Text style={{fontSize: Math.round(14 * activeTextScale),fontWeight:"700",color:gcsResult.color,marginTop:4,textAlign:"center"}}>{gcsResult.label}</Text>
          </View>
          ):<Text style={{fontSize: Math.round(12.5 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center"}}>Select E, V and M to see the total — no score is assumed.</Text>}
          <TouchableOpacity onPress={()=>{setEye(null);setVerbal(null);setMotor(null);setGcsMode(null);}} style={{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6,paddingVertical:10,borderRadius:10,backgroundColor:isDark?"#1E293B":"#F1F5F9"}}>
            <Feather name="rotate-ccw" size={14} color={tm}/><Text style={{fontSize: Math.round(12 * activeTextScale),color:tm}}>Reset GCS</Text>
          </TouchableOpacity>
        </View>
      );

      // ── ADVANCED ICU SCORES ───────────────────────────────────────────────
      case "scores": return (
        <View style={{gap:10}}>
          <View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>
            {[{key:"four",label:"FOUR Score",color:"#0D9488"},{key:"osi",label:"OSI",color:"#14B8A6"},{key:"sipa",label:"SIPA",color:"#D97706"},{key:"wat1",label:"WAT-1",color:"#FF4C60"}].map(s=>(
              <Chip key={s.key} label={s.label} color={s.color} selected={scoreTab===s.key as any} onPress={()=>setScoreTab(s.key as any)} isDark={isDark}/>
            ))}
          </View>
          {scoreTab==="four"&&(
            <>
              <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,fontStyle:"italic"}}>Full Outline of UnResponsiveness (Wijdicks et al. 2005). Range 0–16.</Text>
              {[{label:"Eye Response",options:FOUR_EYE,value:fourEye,setter:setFourEye},{label:"Motor Response",options:FOUR_MOTOR,value:fourMotor,setter:setFourMotor},{label:"Brainstem Reflexes",options:FOUR_BRAINSTEM,value:fourBrainstem,setter:setFourBrainstem},{label:"Respiration",options:FOUR_RESP,value:fourResp,setter:setFourResp}].map(section=>(
                <View key={section.label}>
                  <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:tp,marginBottom:6}}>{section.label} — selected: {section.value??"—"}</Text>
                  <View style={{gap:6,marginBottom:8}}>
                    {section.options.map(opt=>(
                      <TouchableOpacity key={opt.value} onPress={()=>section.setter(opt.value)} style={{flexDirection:"row",alignItems:"center",gap:10,padding:10,borderRadius:10,borderWidth:1.5,backgroundColor:section.value===opt.value?"#0D948820":isDark?"#0F1F2E":"#F8FAFC",borderColor:section.value===opt.value?"#0D9488":border}}>
                        <View style={{width:18,height:18,borderRadius:9,borderWidth:2,justifyContent:"center",alignItems:"center",borderColor:section.value===opt.value?"#0D9488":tm}}>{section.value===opt.value&&<View style={{width:8,height:8,borderRadius:4,backgroundColor:"#0D9488"}}/>}</View>
                        <Text style={{flex:1,fontSize: Math.round(13 * activeTextScale),color:isDark?"#CBD5E1":"#334155"}}>{opt.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ))}
              {fourTotal!==null?(
              <View style={{backgroundColor:fourInterpret.color+"15",borderColor:fourInterpret.color+"40",borderWidth:1.5,borderRadius:12,padding:14,alignItems:"center"}}>
                <Text style={{fontSize: Math.round(22 * activeTextScale),fontWeight:"900",color:fourInterpret.color}}>FOUR = {fourTotal} / 16</Text>
                <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:fourInterpret.color,marginTop:4,textAlign:"center"}}>{fourInterpret.label}</Text>
              </View>
              ):<Text style={{fontSize: Math.round(12.5 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center"}}>Select all four components — no score is assumed. FOUR is adult-derived (Wijdicks 2005), not in Harriet Lane 24e.</Text>}
              <TouchableOpacity onPress={()=>{setFourEye(null);setFourMotor(null);setFourBrainstem(null);setFourResp(null);}} style={{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6,paddingVertical:10,borderRadius:10,backgroundColor:isDark?"#1E293B":"#F1F5F9"}}>
                <Feather name="rotate-ccw" size={14} color={tm}/><Text style={{fontSize: Math.round(12 * activeTextScale),color:tm}}>Reset FOUR Score</Text>
              </TouchableOpacity>
            </>
          )}
          {scoreTab==="osi"&&(
            <>
              <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,fontStyle:"italic"}}>Oxygen Saturation Index (OSI) — PALICC-2 severity uses OI/OSI (severe OSI ≥12 at ≥4 hr). FiO₂ may be entered as % or fraction.{"\n"}Formula: OSI = (MAP × FiO₂%) / SpO₂%</Text>
              <View style={{flexDirection:"row",gap:8}}>
                <View style={{flex:1}}><Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>MAP (mmHg)</Text><TextInput style={inputStyle} value={osiMap} onChangeText={setOsiMap} keyboardType="decimal-pad" placeholder="mean airway P" placeholderTextColor={tm}/></View>
                <View style={{flex:1}}><Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>FiO₂ (%)</Text><TextInput style={inputStyle} value={osiFio2} onChangeText={setOsiFio2} keyboardType="decimal-pad" placeholder="e.g. 40" placeholderTextColor={tm}/></View>
                <View style={{flex:1}}><Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>SpO₂ (%)</Text><TextInput style={inputStyle} value={osiSpo2} onChangeText={setOsiSpo2} keyboardType="decimal-pad" placeholder="e.g. 95" placeholderTextColor={tm}/></View>
              </View>
              {osiEntered&&!osiPlausible&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ Enter MAP 10–150 mmHg, FiO₂ 21–100% (or 0.21–1.0) and SpO₂ 50–97% — implausible/incomplete entries are not scored (OSI needs SpO₂ ≤97%).</Text>}
              {osiVal!==null&&osiInterp&&<View style={{backgroundColor:osiInterp.color+"15",borderColor:osiInterp.color+"40",borderWidth:1.5,borderRadius:12,padding:14,alignItems:"center"}}><Text style={{fontSize: Math.round(22 * activeTextScale),fontWeight:"900",color:osiInterp.color}}>OSI = {osiVal}</Text><Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:osiInterp.color,marginTop:4}}>{osiInterp.label}</Text></View>}
            </>
          )}
          {scoreTab==="sipa"&&(
            <>
              <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,fontStyle:"italic"}}>Pediatric Age-Adjusted Shock Index (SIPA) — Acker et al., J Pediatr Surg 2015{"\n"}SI = HR / SBP · Validated only for ages 4–16 years (blunt trauma)</Text>
              <View style={{flexDirection:"row",gap:8}}>
                <View style={{flex:1}}><Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>Age</Text><TextInput style={inputStyle} value={sipaAge} onChangeText={setSipaAge} keyboardType="decimal-pad" placeholder="e.g. 5" placeholderTextColor={tm}/></View>
                <View style={{flex:1}}><Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>HR (bpm)</Text><TextInput style={inputStyle} value={sipaHR} onChangeText={setSipaHR} keyboardType="decimal-pad" placeholder="e.g. 140" placeholderTextColor={tm}/></View>
                <View style={{flex:1}}><Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>SBP (mmHg)</Text><TextInput style={inputStyle} value={sipaSBP} onChangeText={setSipaSBP} keyboardType="decimal-pad" placeholder="e.g. 80" placeholderTextColor={tm}/></View>
              </View>
              <View style={{flexDirection:"row",gap:8}}><Chip label="Years" color="#D97706" selected={sipaAgeUnit==="years"} onPress={()=>{ setSipaAge((cur)=>convertAgeText(cur,sipaAgeUnit,"years")); setSipaAgeUnit("years"); }} isDark={isDark}/><Chip label="Months" color="#D97706" selected={sipaAgeUnit==="months"} onPress={()=>{ setSipaAge((cur)=>convertAgeText(cur,sipaAgeUnit,"months")); setSipaAgeUnit("months"); }} isDark={isDark}/></View>
              {(sipaHR.trim()!==""||sipaSBP.trim()!=="")&&!sipaInputsPlausible&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ Enter HR (30–250/min) AND SBP (40–260 mmHg) — a blank/zero HR is never a normal SIPA.</Text>}
              {sipaInputsPlausible&&sipaAge.trim()===""&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#D97706",fontWeight:"700"}}>⚠ Enter the child's age above — SIPA thresholds are age-banded (validated 4–16 yr); no verdict is shown without age.</Text>}
              {sipaAge.trim()!==""&&!(sipaAgeMonths>0&&sipaAgeMonths<=216)&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ Age entry is not a plausible paediatric age — re-check years vs months; no SIPA verdict is shown.</Text>}
              {sipaSi!==null&&sipaAgeMonths>0&&sipaAgeMonths<=216&&(()=>{ const extremeColor = sipaExtreme?.level==="red"?"#DC2626":"#D97706"; const verdictColor = sipaAlert||sipaExtreme?.level==="red" ? "#DC2626" : sipaExtreme ? "#D97706" : sipaThresholdVal===null ? "#D97706" : "#16A34A"; return (<View style={{backgroundColor:verdictColor+"15",borderColor:verdictColor+"60",borderWidth:1.5,borderRadius:12,padding:14,alignItems:"center"}}><Text style={{fontSize: Math.round(18 * activeTextScale),fontWeight:"900",color:verdictColor}}>SIPA = {sipaSiRaw!==null?sipaSiRaw.toFixed(3):sipaSi}{sipaThresholdVal!==null?` (threshold: ${sipaThresholdVal})`:""}</Text>{sipaThresholdVal===null&&<Text style={{fontSize: Math.round(12.5 * activeTextScale),fontWeight:"700",color:"#D97706",marginTop:4,textAlign:"center"}}>SIPA is validated only for ages 4–16 years (Acker 2015) — no threshold applies at this age</Text>}{sipaThresholdVal!==null&&<Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:verdictColor,marginTop:4,textAlign:"center"}}>{sipaAlert?"SIPA ABOVE threshold — possible shock":sipaExtreme?"SIPA ratio below threshold — but see vitals warning below":"SIPA below age threshold (ratio only — does not clear abnormal vitals)"}</Text>}{sipaExtreme&&<Text style={{fontSize: Math.round(12.5 * activeTextScale),fontWeight:"800",color:extremeColor,marginTop:6,textAlign:"center"}}>⚠ {sipaExtreme.label}</Text>}</View>); })()}
            </>
          )}
          {scoreTab==="wat1"&&(
            <>
              <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,fontStyle:"italic"}}>WAT-1 (Franck et al. 2008; validation 2012) · Range 0–12 · Score ≥3 = significant withdrawal</Text>
              <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:tp}}>Section 1: Past 12 Hours</Text>
              {WAT1_PAST12.map((item,i)=>(
                <TouchableOpacity key={item.label} onPress={()=>setWat1Past12(p=>p.map((v,j)=>j===i?(v===null?true:!v):v))} style={{flexDirection:"row",alignItems:"center",gap:10,paddingVertical:8}}>
                  <View style={{width:22,height:22,borderRadius:6,borderWidth:2,justifyContent:"center",alignItems:"center",backgroundColor:wat1Past12[i]===true?"#FF4C60":wat1Past12[i]===false?(isDark?"#1E293B":"#E2E8F0"):"transparent",borderColor:wat1Past12[i]===true?"#FF4C60":wat1Past12[i]===null?"#D97706":isDark?"#3D5470":"#CBD5E1"}}>{wat1Past12[i]===true&&<Feather name="check" size={12} color="#FFF"/>}{wat1Past12[i]===false&&<Feather name="x" size={12} color={tm}/>}</View>
                  <Text style={{flex:1,fontSize: Math.round(13 * activeTextScale),color:wat1Past12[i]===true?tm:tp}}>{item.label}{wat1Past12[i]===null?" — not assessed (tap = present, tap again = absent)":wat1Past12[i]===false?" — absent":""} <Text style={{color:tm,fontWeight:"700"}}>(+{item.points})</Text></Text>
                </TouchableOpacity>
              ))}
              <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:tp}}>Section 2: 2-Minute Observation</Text>
              {WAT1_OBS2MIN.map((item,i)=>(
                <TouchableOpacity key={item.label} onPress={()=>setWat1Obs2(p=>p.map((v,j)=>j===i?(v===null?true:!v):v))} style={{flexDirection:"row",alignItems:"center",gap:10,paddingVertical:8}}>
                  <View style={{width:22,height:22,borderRadius:6,borderWidth:2,justifyContent:"center",alignItems:"center",backgroundColor:wat1Obs2[i]===true?"#FF4C60":wat1Obs2[i]===false?(isDark?"#1E293B":"#E2E8F0"):"transparent",borderColor:wat1Obs2[i]===true?"#FF4C60":wat1Obs2[i]===null?"#D97706":isDark?"#3D5470":"#CBD5E1"}}>{wat1Obs2[i]===true&&<Feather name="check" size={12} color="#FFF"/>}{wat1Obs2[i]===false&&<Feather name="x" size={12} color={tm}/>}</View>
                  <Text style={{flex:1,fontSize: Math.round(13 * activeTextScale),color:wat1Obs2[i]===true?tm:tp}}>{item.label}{wat1Obs2[i]===null?" — not assessed (tap = present, tap again = absent)":wat1Obs2[i]===false?" — absent":""} <Text style={{color:tm,fontWeight:"700"}}>(+{item.points})</Text></Text>
                </TouchableOpacity>
              ))}
              <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:tp}}>Section 3: Stimulus Observation</Text>
              {WAT1_STIMULUS.map((item,i)=>(
                <TouchableOpacity key={item.label} onPress={()=>setWat1Stim(p=>p.map((v,j)=>j===i?(v===null?true:!v):v))} style={{flexDirection:"row",alignItems:"center",gap:10,paddingVertical:8}}>
                  <View style={{width:22,height:22,borderRadius:6,borderWidth:2,justifyContent:"center",alignItems:"center",backgroundColor:wat1Stim[i]===true?"#FF4C60":wat1Stim[i]===false?(isDark?"#1E293B":"#E2E8F0"):"transparent",borderColor:wat1Stim[i]===true?"#FF4C60":wat1Stim[i]===null?"#D97706":isDark?"#3D5470":"#CBD5E1"}}>{wat1Stim[i]===true&&<Feather name="check" size={12} color="#FFF"/>}{wat1Stim[i]===false&&<Feather name="x" size={12} color={tm}/>}</View>
                  <Text style={{flex:1,fontSize: Math.round(13 * activeTextScale),color:wat1Stim[i]===true?tm:tp}}>{item.label}{wat1Stim[i]===null?" — not assessed (tap = present, tap again = absent)":wat1Stim[i]===false?" — absent":""} <Text style={{color:tm,fontWeight:"700"}}>(+{item.points})</Text></Text>
                </TouchableOpacity>
              ))}
              <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:tp}}>Time to gain calm state</Text>
              <View style={{flexDirection:"row",gap:8}}>
                {WAT1_CALM_TIME.map(opt=>(
                  <TouchableOpacity key={opt.label} onPress={()=>setWat1CalmTime(opt.points)} style={{flex:1,paddingVertical:10,borderRadius:10,alignItems:"center",borderWidth:1.5,backgroundColor:wat1CalmTime===opt.points?"#FF4C60":isDark?"#041B16":"#F8FAFC",borderColor:wat1CalmTime===opt.points?"#FF4C60":border}}>
                    <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"600",color:wat1CalmTime===opt.points?"#FFFFFF":tm}}>{opt.label}</Text>
                    <Text style={{fontSize: Math.round(11 * activeTextScale),color:wat1CalmTime===opt.points?"rgba(255,255,255,0.8)":tm}}>{opt.points>0?`+${opt.points}`:opt.points}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={{backgroundColor:wat1Interpret.color+"15",borderColor:wat1Interpret.color+"40",borderWidth:1.5,borderRadius:12,padding:14,alignItems:"center"}}>
                <Text style={{fontSize: Math.round(22 * activeTextScale),fontWeight:"900",color:wat1Interpret.color}}>{wat1Score===null?"WAT-1 — not yet scored":`WAT-1 Score = ${wat1Score} / 12`}</Text>
                <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:wat1Interpret.color,marginTop:4}}>{wat1Interpret.label}</Text>
                {wat1Score!==null&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,marginTop:4}}>{wat1Score<=2?"Routine monitoring":"Consider weaning / sedation adjustment"}</Text>}
              </View>
              <TouchableOpacity onPress={()=>{setWat1Past12(WAT1_PAST12.map(()=>null));setWat1Obs2(WAT1_OBS2MIN.map(()=>null));setWat1Stim(WAT1_STIMULUS.map(()=>null));setWat1CalmTime(null);}} style={{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6,paddingVertical:10,borderRadius:10,backgroundColor:isDark?"#1E293B":"#F1F5F9"}}>
                <Feather name="rotate-ccw" size={14} color={tm}/><Text style={{fontSize: Math.round(12 * activeTextScale),color:tm}}>Reset WAT-1</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      );

      // ── RENAL / HEPATIC ───────────────────────────────────────────────────
      case "renal": return (
        <View style={{gap:10}}>
          <View style={{flexDirection:"row",gap:8}}>
            <Chip label="Renal" color="#DC2626" selected={renalTab==="renal"} onPress={()=>setRenalTab("renal")} isDark={isDark}/>
            <Chip label="Hepatic" color="#D97706" selected={renalTab==="hepatic"} onPress={()=>setRenalTab("hepatic")} isDark={isDark}/>
          </View>
          {renalTab==="renal"&&(
            <>
              <View style={{backgroundColor:isDark?"#1C0A0A":"#FFF1F1",borderColor:isDark?"#4A1A1A":"#FCA5A5",borderWidth:1.5,borderRadius:12,padding:14}}>
                <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:"#DC2626",marginBottom:4}}>Schwartz eGFR (Paediatric)</Text>
                <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginBottom:10,fontStyle:"italic"}}>eGFR = 0.413 × Height(cm) / Serum Creatinine(mg/dL) — k=0.413 only for ENZYMATIC creatinine, ages 1–16 yr (HL Ch.19; HL prefers CKiD U25 for CKD ages 1–25). Use with caution in AKI, abnormal muscle mass, liver disease or prematurity — eGFR assumes steady state.</Text>
                <Text style={{fontSize: Math.round(11.5 * activeTextScale),color:"#DC2626",fontWeight:"700",marginBottom:10}}>⚠ eGFR is indexed (mL/min/1.73m²) and is NOT absolute CrCl (mL/min). The drug table below is written in CrCl thresholds — do not plug this eGFR straight into it; convert/confirm with pharmacy, especially at extremes of size.</Text>
                <View style={{flexDirection:"row",gap:8}}>
                  <View style={{flex:1}}><Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>Height (cm)</Text><TextInput style={inputStyle} value={crclHt} onChangeText={setCrclHt} keyboardType="decimal-pad" placeholder="e.g. 90" placeholderTextColor={tm}/></View>
                  <View style={{flex:1}}><Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>Creatinine (mg/dL)</Text><TextInput style={inputStyle} value={crclCr} onChangeText={setCrclCr} keyboardType="decimal-pad" placeholder="e.g. 0.5" placeholderTextColor={tm}/></View>
                </View>
                {(crclCr.trim()!==""||crclHt.trim()!=="")&&!schwartzPlausible&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ Enter height 30–210 cm and creatinine 0.1–15 mg/dL — implausible entries are not calculated.</Text>}
                {schwartz!==null&&<View style={{backgroundColor:crclSeverity(schwartz).color+"15",borderColor:crclSeverity(schwartz).color+"40",borderWidth:1.5,borderRadius:10,padding:12,alignItems:"center",marginTop:8}}><Text style={{fontSize: Math.round(18 * activeTextScale),fontWeight:"900",color:crclSeverity(schwartz).color}}>eGFR = {schwartz} mL/min/1.73m²</Text><Text style={{fontSize: Math.round(13 * activeTextScale),color:tm,marginTop:4}}>{crclSeverity(schwartz).label}</Text></View>}
              </View>
              <Text style={{fontSize: Math.round(14 * activeTextScale),fontWeight:"700",color:tp,marginTop:4}}>Drug Adjustments in Renal Failure (abbreviated — UNVERIFIED summary, confirm in formulary/pharmacy)</Text>
              {RENAL_DRUGS.map(d=>(
                <View key={d.drug} style={{borderLeftWidth:3,borderLeftColor:d.alert==="high"?"#DC2626":d.alert==="moderate"?"#D97706":"#16A34A",backgroundColor:isDark?"#041B16":"#F8FAFC",borderRadius:8,padding:12,marginBottom:4}}>
                  <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginBottom:4}}>
                    <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:tp}}>{d.drug}</Text>
                    <View style={{backgroundColor:d.alert==="high"?"#DC262620":d.alert==="moderate"?"#D9770620":"#16A34A20",borderRadius:6,paddingHorizontal:8,paddingVertical:3}}>
                      <Text style={{fontSize: Math.round(10 * activeTextScale),fontWeight:"700",color:d.alert==="high"?"#DC2626":d.alert==="moderate"?"#D97706":"#16A34A"}}>{d.alert==="high"?"HIGH RISK":d.alert==="moderate"?"CAUTION":"LOW RISK"}</Text>
                    </View>
                  </View>
                  <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,lineHeight:18}}>{d.adj}</Text>
                </View>
              ))}
            </>
          )}
          {renalTab==="hepatic"&&(
            <>
              <View style={{backgroundColor:isDark?"#1A0D00":"#FFFBEB",borderColor:isDark?"#4A2800":"#FCD34D",borderWidth:1.5,borderRadius:12,padding:14}}>
                <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:"#D97706",marginBottom:6}}>Hepatic Failure — General Principles</Text>
                <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,lineHeight:20}}>{"• Most sedatives, opioids, and antimicrobials are hepatically metabolised\n• Child-Pugh score guides severity: A (5–6), B (7–9), C (10–15)\n• Avoid nephrotoxic drugs — hepatorenal syndrome risk\n• Monitor coagulation (PT/INR) and ammonia regularly\n• Anticipate prolonged drug effect — titrate slowly"}</Text>
              </View>
              <Text style={{fontSize: Math.round(14 * activeTextScale),fontWeight:"700",color:tp,marginTop:4}}>Drug Adjustments in Hepatic Failure (abbreviated — UNVERIFIED summary, confirm in formulary/pharmacy)</Text>
              {HEPATIC_DRUGS.map(d=>(
                <View key={d.drug} style={{borderLeftWidth:3,borderLeftColor:d.alert==="high"?"#DC2626":"#D97706",backgroundColor:isDark?"#041B16":"#F8FAFC",borderRadius:8,padding:12,marginBottom:4}}>
                  <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginBottom:4}}>
                    <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:tp}}>{d.drug}</Text>
                    <View style={{backgroundColor:d.alert==="high"?"#DC262620":"#D9770620",borderRadius:6,paddingHorizontal:8,paddingVertical:3}}>
                      <Text style={{fontSize: Math.round(10 * activeTextScale),fontWeight:"700",color:d.alert==="high"?"#DC2626":"#D97706"}}>{d.alert==="high"?"HIGH RISK":"CAUTION"}</Text>
                    </View>
                  </View>
                  <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,lineHeight:18}}>{d.adj}</Text>
                </View>
              ))}
            </>
          )}
        <Text style={{fontSize: Math.round(10 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center",marginTop:10}}>Ref: eGFR — Harriet Lane 24e Ch.19 (Schwartz k=0.413 enzymatic, ages 1–16; CKiD U25 preferred in CKD) · Renal/hepatic table below is an abbreviated unverified summary — verify each drug in the formulary</Text>
        </View>
      );

      // ── PEWS (Brighton — standard published chart, lib/pews.ts) ───────────
      case "pews": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
            <View>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:"#FF4C60"}}>Brighton PEWS</Text>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginTop:1}}>Standard chart · age-banded HR/RR · total 0–13</Text>
            </View>
            <StarButton isFav={isFav("tool-pews")} onToggle={()=>toggleFav({id:"tool-pews",type:"tool",label:"PEWS Score",color:"#FF4C60"})} size={18} color="#FF4C60"/>
          </View>
          <PewsTool isDark={isDark}/>
        </View>
      );

      // ── APGAR ─────────────────────────────────────────────────────────────
      case "apgar": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end"}}><StarButton isFav={isFav("tool-apgar")} onToggle={()=>toggleFav({id:"tool-apgar",type:"tool",label:"APGAR Score",color:"#EC4899"})} size={18} color="#EC4899"/></View>
          <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,fontStyle:"italic"}}>Neonatal assessment at 1 and 5 minutes; if &lt;7 at 5 min, repeat every 5 min (HL Ch.18). Score range: 0–10. The score never delays resuscitation.</Text>
          {apgarItems.map(item=>(
            <View key={item.key}>
              <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:tp,marginBottom:8}}>{item.key} — <Text style={{color:tm,fontWeight:"400"}}>selected: {item.value??'—'}</Text></Text>
              <View style={{flexDirection:"row",gap:6}}>
                {item.options.map(opt=>(
                  <TouchableOpacity key={opt.score} onPress={()=>item.setter(opt.score)} style={{flex:1,paddingVertical:10,borderRadius:10,alignItems:"center",borderWidth:1.5,backgroundColor:item.value===opt.score?"#EC4899":isDark?"#041B16":"#F8FAFC",borderColor:item.value===opt.score?"#EC4899":border}}>
                    <Text style={{fontSize: Math.round(16 * activeTextScale),fontWeight:"700",color:item.value===opt.score?"#FFFFFF":tm}}>{opt.score}</Text>
                    <Text style={{fontSize: Math.round(10 * activeTextScale),color:item.value===opt.score?"rgba(255,255,255,0.8)":tm,marginTop:2,textAlign:"center"}}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}
          {apgarTotal!==null?(
          <View style={{backgroundColor:apgarTotal>=7?"#16A34A15":apgarTotal>=4?"#F59E0B15":"#FEE2E2",borderColor:apgarTotal>=7?"#16A34A40":apgarTotal>=4?"#F59E0B40":"#FCA5A5",borderWidth:1.5,borderRadius:12,padding:16,alignItems:"center"}}>
            <Text style={{fontSize: Math.round(28 * activeTextScale),fontWeight:"900",color:apgarTotal>=7?"#16A34A":apgarTotal>=4?"#F59E0B":"#DC2626"}}>APGAR = {apgarTotal} / 10</Text>
            <Text style={{fontSize: Math.round(14 * activeTextScale),fontWeight:"700",color:apgarTotal>=7?"#16A34A":apgarTotal>=4?"#F59E0B":"#DC2626",marginTop:4}}>{apgarTotal>=7?"Reassuring range (7–10)":apgarTotal>=4?"Moderately depressed (4–6)":"Severely depressed (0–3)"}</Text>
            <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,marginTop:4,textAlign:"center"}}>Resuscitation follows NRP/HR and breathing, not the score. If &lt;7 at 5 min, repeat q5 min.</Text>
          </View>
          ):<Text style={{fontSize: Math.round(12.5 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center"}}>Score all five items — unselected items are not counted as 0.</Text>}
          <TouchableOpacity onPress={()=>{setApgarA(null);setApgarP(null);setApgarG(null);setApgarAc(null);setApgarR(null);}} style={{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6,paddingVertical:10,borderRadius:10,backgroundColor:isDark?"#1E293B":"#F1F5F9"}}>
            <Feather name="rotate-ccw" size={14} color={tm}/><Text style={{fontSize: Math.round(12 * activeTextScale),color:tm}}>Reset APGAR</Text>
          </TouchableOpacity>
        <Text style={{fontSize: Math.round(10 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center",marginTop:10}}>Ref: Apgar, 1953 · AAP / ACOG — the score never delays resuscitation; NRP first</Text>
        </View>
      );

      // ── GIR CALCULATOR ────────────────────────────────────────────────────
      case "gir": return (
        <View style={{gap:14}}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
            <View style={{flex:1}}>
              <Text style={{fontSize: Math.round(12 * activeTextScale),color:"#14B8A6",fontWeight:"700"}}>GIR = (Rate × Dextrose%) ÷ (Weight × 6)</Text>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginTop:1}}>Result in mg/kg/min</Text>
            </View>
            <StarButton isFav={isFav("tool-gir")} onToggle={()=>toggleFav({id:"tool-gir",type:"tool",label:"GIR Calculator",color:"#14B8A6"})} size={18} color="#14B8A6"/>
          </View>
          <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,fontStyle:"italic"}}>Harriet Lane 24e Ch.18: term neonates ≈3–5, preterm ≈5–6 mg/kg/min. No HL range for older PICU children — select the band:</Text>
          <View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>
            <Chip label="Term neonate" color="#14B8A6" selected={girBand==="term"} onPress={()=>setGirBand("term")} isDark={isDark}/>
            <Chip label="Preterm neonate" color="#14B8A6" selected={girBand==="preterm"} onPress={()=>setGirBand("preterm")} isDark={isDark}/>
            <Chip label="Older child" color="#14B8A6" selected={girBand==="older"} onPress={()=>setGirBand("older")} isDark={isDark}/>
          </View>
          {girDexNum>12.5&&<Text style={{fontSize: Math.round(11.5 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ Dextrose &gt;12.5% — check your local central-line policy before peripheral infusion.</Text>}

          {/* Weight */}
          <View>
            <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>Patient Weight (kg)</Text>
            <View style={{flexDirection:"row",gap:8,alignItems:"center"}}>
              <TextInput style={[inputStyle,{flex:1}]} value={girWeight} onChangeText={setGirWeight} keyboardType="decimal-pad" placeholder="kg" placeholderTextColor={tm}/>
              {weightConfirmed&&<TouchableOpacity onPress={()=>setGirWeight(weight.toString())} style={{paddingHorizontal:10,paddingVertical:8,borderRadius:8,backgroundColor:"#14B8A615",borderWidth:1,borderColor:"#14B8A640"}}>
                <Text style={{fontSize: Math.round(11 * activeTextScale),color:"#14B8A6",fontWeight:"700"}}>Use {weight} kg</Text>
              </TouchableOpacity>}
            </View>
          </View>

          {/* IV Rate */}
          <View>
            <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>IV Rate (mL/hr)</Text>
            <TextInput style={inputStyle} value={girRate} onChangeText={setGirRate} keyboardType="decimal-pad" placeholder="e.g. 5" placeholderTextColor={tm}/>
          </View>

          {/* Dextrose concentration */}
          <View>
            <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>Dextrose Concentration (%)</Text>
            <View style={{flexDirection:"row",gap:6,flexWrap:"wrap",marginBottom:8}}>
              {["5","10","12.5","15","20","25"].map(d=>(
                <TouchableOpacity key={d} onPress={()=>setGirDextrose(d)} style={{paddingHorizontal:14,paddingVertical:8,borderRadius:8,backgroundColor:girDextrose===d?"#14B8A6":isDark?"#1E293B":"#F1F5F9",borderWidth:1.5,borderColor:girDextrose===d?"#14B8A6":isDark?"#334155":"#CBD5E1"}}>
                  <Text style={{fontWeight:"700",fontSize: Math.round(13 * activeTextScale),color:girDextrose===d?"#FFFFFF":tm}}>D{d}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput style={inputStyle} value={girDextrose} onChangeText={setGirDextrose} keyboardType="decimal-pad" placeholder="or enter custom %" placeholderTextColor={tm}/>
          </View>

          {/* Result */}
          {(girRate.trim()!==""||girDextrose.trim()!=="")&&!girPlausible&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ Check entries: rate 0.1–200 mL/hr, dextrose 1–50%, weight 0.5–150 kg — implausible entries are not calculated.</Text>}
          {girResult!==null&&girInterpret&&(
            <View style={{backgroundColor:girInterpret.color+"15",borderColor:girInterpret.color+"50",borderWidth:2,borderRadius:14,padding:18,gap:6,alignItems:"center"}}>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm}}>GLUCOSE INFUSION RATE</Text>
              <Text style={{fontSize: Math.round(44 * activeTextScale),fontWeight:"900",color:girInterpret.color}}>{girResult}</Text>
              <Text style={{fontSize: Math.round(15 * activeTextScale),fontWeight:"700",color:girInterpret.color}}>mg/kg/min</Text>
              <View style={{height:1,width:"100%",backgroundColor:girInterpret.color+"30"}}/>
              <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:girInterpret.color,textAlign:"center"}}>{girInterpret.label}</Text>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,textAlign:"center"}}>({girRateNum} mL/hr × {girDexNum}%) ÷ ({girWtNum} kg × 6)</Text>
            </View>
          )}

          {/* Reverse: Target GIR → required rate (ported from Protocols/Calcs) */}
          <View>
            <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>Target GIR (mg/kg/min) → calculates required rate</Text>
            <TextInput style={inputStyle} value={girTarget} onChangeText={setGirTarget} keyboardType="decimal-pad" placeholder="e.g. 5" placeholderTextColor={tm}/>
          </View>
          {girReqRate!==null&&(
            <View style={{backgroundColor:"#0D948815",borderColor:"#0D948850",borderWidth:2,borderRadius:14,padding:18,gap:6,alignItems:"center"}}>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm}}>REQUIRED INFUSION RATE</Text>
              <Text style={{fontSize: Math.round(44 * activeTextScale),fontWeight:"900",color:"#0D9488"}}>{girReqRate}</Text>
              <Text style={{fontSize: Math.round(15 * activeTextScale),fontWeight:"700",color:"#0D9488"}}>mL/hr</Text>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,textAlign:"center"}}>({girTargetNum} × {girWtNum} kg × 60) ÷ ({girDexNum}% × 10)</Text>
            </View>
          )}

          {/* TPN / GIR Reference (ported verbatim from Protocols/Calcs) */}
          <View style={{backgroundColor:"#05966910",borderColor:"#05966930",borderWidth:1,borderRadius:10,padding:12}}>
            <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"800",color:"#059669",marginBottom:6}}>TPN / GIR Reference — UNVERIFIED summary (not HL-verified; confirm with dietitian/local TPN protocol)</Text>
            <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,lineHeight:20}}>{"• Neonates: start GIR 4–6, increase by 1–2 mg/kg/min/day\n• PICU: target GIR 3–5; avoid >8 mg/kg/min (risk of hepatic steatosis)\n• Amino acids: neonates 3–4 g/kg/day; PICU 1.5–2 g/kg/day\n• Lipids (20%): 1–3 g/kg/day; start low and increase\n• Monitor glucose q4–6h; target 5–8 mmol/L (90–145 mg/dL)"}</Text>
          </View>

          {/* Reference ranges */}
          <View style={{backgroundColor:isDark?"#0B352B":"#F8FAFC",borderRadius:10,padding:12,gap:5}}>
            <Text style={{fontSize: Math.round(11 * activeTextScale),fontWeight:"700",color:tm,marginBottom:4}}>Reference Ranges</Text>
            {([
              {range:"3–5 mg/kg/min",label:"Term neonate requirement (HL Ch.18)",color:"#16A34A"},
              {range:"5–6 mg/kg/min",label:"Preterm neonate requirement (HL Ch.18)",color:"#16A34A"},
              {range:"Older child",label:"No HL 'normal range' — glucose + nutrition plan + local protocol",color:"#D97706"},
            ] as const).map(r=>(
              <View key={r.range} style={{flexDirection:"row",gap:8,alignItems:"center"}}>
                <View style={{width:7,height:7,borderRadius:4,backgroundColor:r.color}}/>
                <Text style={{fontSize: Math.round(11 * activeTextScale),color:r.color,fontWeight:"700",width:115}}>{r.range}</Text>
                <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,flex:1}}>{r.label}</Text>
              </View>
            ))}
          </View>
          <Text style={{fontSize: Math.round(10 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center"}}>Ref: Harriet Lane 24e Ch.18 (neonatal GIR only); TPN box above is an unverified summary</Text>
        </View>
      );

      // ── BIG SCORE ─────────────────────────────────────────────────────────
      case "big-score": return (
        <View style={{gap:14}}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
            <View style={{flex:1}}>
              <Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>BIG = Base Deficit + (2.5 × INR) + (15 − GCS)</Text>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginTop:1}}>Borgman et al. (2009) J Trauma</Text>
            </View>
            <StarButton isFav={isFav("tool-big-score")} onToggle={()=>toggleFav({id:"tool-big-score",type:"tool",label:"BIG Score",color:"#DC2626"})} size={18} color="#DC2626"/>
          </View>
          <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,fontStyle:"italic"}}>Paediatric trauma score from ADMISSION base deficit, INR and GCS. Mortality below is the derivation-cohort logistic estimate — a risk estimate, not a prognosis for this child.</Text>

          {/* Base Deficit */}
          <View>
            <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:4}}>Base Deficit (mmol/L)</Text>
            <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginBottom:6}}>Admission value, entered as a positive number (e.g. if base excess = −8, enter 8). A negative entry is rejected.</Text>
            <TextInput style={inputStyle} value={bigBD} onChangeText={setBigBD} keyboardType="decimal-pad" placeholder="e.g. 8" placeholderTextColor={tm}/>
          </View>

          {/* INR */}
          <View>
            <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>INR</Text>
            <TextInput style={inputStyle} value={bigINR} onChangeText={setBigINR} keyboardType="decimal-pad" placeholder="e.g. 1.2" placeholderTextColor={tm}/>
          </View>

          {/* GCS */}
          <View>
            <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>Glasgow Coma Scale (3–15)</Text>
            <View style={{flexDirection:"row",flexWrap:"wrap",gap:6}}>
              {[3,4,5,6,7,8,9,10,11,12,13,14,15].map(n=>(
                <TouchableOpacity key={n} onPress={()=>setBigGCS(n.toString())} style={{width:46,paddingVertical:10,borderRadius:8,alignItems:"center",backgroundColor:bigGCS===n.toString()?"#DC2626":isDark?"#1E293B":"#F1F5F9",borderWidth:1.5,borderColor:bigGCS===n.toString()?"#DC2626":isDark?"#334155":"#CBD5E1"}}>
                  <Text style={{fontWeight:"700",fontSize: Math.round(14 * activeTextScale),color:bigGCS===n.toString()?"#FFFFFF":tm}}>{n}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Result */}
          {bigScore!==null&&bigInterpret&&(
            <View style={{backgroundColor:bigInterpret.color+"15",borderColor:bigInterpret.color+"50",borderWidth:2,borderRadius:14,padding:18,gap:6,alignItems:"center"}}>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm}}>BIG SCORE</Text>
              <Text style={{fontSize: Math.round(48 * activeTextScale),fontWeight:"900",color:bigInterpret.color}}>{bigScore}</Text>
              <View style={{height:1,width:"100%",backgroundColor:bigInterpret.color+"30"}}/>
              <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:bigInterpret.color,textAlign:"center"}}>{bigInterpret.label}</Text>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,textAlign:"center"}}>{bigBDNum} + (2.5 × {bigINRNum}) + (15 − {bigGCSNum}) = {bigScore}</Text>
            </View>
          )}

          {bigBD.trim()!==""&&bigINR.trim()!==""&&bigGCS.trim()!==""&&bigScore===null&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ Entries cannot be scored: base deficit, INR and a WHOLE-number GCS 3–15 are required (fractional GCS is rejected, never truncated) — re-check the entries. No mortality estimate is shown.</Text>}
          {/* Mortality — logistic model, computed by lib/scores */}
          <View style={{backgroundColor:isDark?"#0B352B":"#F8FAFC",borderRadius:10,padding:12,gap:6}}>
            <Text style={{fontSize: Math.round(11 * activeTextScale),fontWeight:"700",color:tm,marginBottom:4}}>Predicted mortality (Borgman logistic model)</Text>
            {[12,16,20,25].map(b=>(
              <View key={b} style={{flexDirection:"row",gap:8,alignItems:"center"}}>
                <Text style={{fontSize: Math.round(12 * activeTextScale),color:tp,fontWeight:"700",width:64}}>BIG {b}</Text>
                <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,flex:1}}>≈ {(bigMortality(b)*100).toFixed(1)}% predicted mortality</Text>
              </View>
            ))}
            <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginTop:4}}>{BIG_NOTE}</Text>
          </View>
          <View style={{backgroundColor:"#FEF9C3",borderColor:"#FDE047",borderWidth:1,borderRadius:10,padding:10}}>
            <Text style={{fontSize: Math.round(11 * activeTextScale),color:"#92400E"}}>⚠ Clinical adjunct only. Integrate with full trauma team assessment; do not use a band label as a prognosis.</Text>
          </View>
          <Text style={{fontSize: Math.round(10 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center"}}>Ref: Borgman et al. J Trauma 2009 (BIG derivation) — not in Harriet Lane 24e / Nelson 22e</Text>
        </View>
      );

      // ── PHOENIX SEPSIS SCORE 2024 — lib/phoenix.ts ─────────────────────────
      case "phoenix-sepsis": {
        const phxCard = {backgroundColor:isDark?"#0B352B":"#FFFFFF",borderRadius:12,padding:14,gap:10,borderWidth:1,borderColor:isDark?"#1D5243":"#E2E8F0"} as const;
        const phxHead = (icon: string, title: string, pts: number | undefined, max: number, color: string) => (
          <View style={{flexDirection:"row",alignItems:"center",gap:8}}>
            <View style={{width:28,height:28,borderRadius:8,backgroundColor:color+"15",alignItems:"center",justifyContent:"center"}}><Feather name={icon as any} size={14} color={color}/></View>
            <Text style={{fontSize: Math.round(14 * activeTextScale),fontWeight:"800",color:tp}}>{title}</Text>
            <View style={{marginLeft:"auto",backgroundColor:color+"15",borderRadius:8,paddingHorizontal:10,paddingVertical:4}}>
              <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"900",color}}>{pts === undefined ? "—" : pts} / {max}</Text>
            </View>
          </View>
        );
        const phxField = (label: string, value: string, set: (s: string) => void, hint?: string) => (
          <View>
            <Text style={{fontSize: Math.round(11 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>{label}</Text>
            <TextInput style={[inputStyle,{fontSize: Math.round(14 * activeTextScale)}]} value={value} onChangeText={set} keyboardType="decimal-pad" placeholder="Leave blank if unmeasured (scores 0)" placeholderTextColor={tm}/>
            {hint ? <Text style={{fontSize: Math.round(10 * activeTextScale),color:tm,marginTop:3}}>{hint}</Text> : null}
          </View>
        );
        const phxToggle = (label: string, val: boolean|null, set: (v: boolean) => void, color: string, pts: string) => (
          <TouchableOpacity onPress={()=>set(val===null?true:!val)} style={{flexDirection:"row",alignItems:"center",gap:10,padding:10,borderRadius:10,backgroundColor:val?color+"15":isDark?"#041B16":"#F8FAFC",borderWidth:1.5,borderColor:val?color:val===null?"#D97706":isDark?"#334155":"#E2E8F0"}}>
            <View style={{width:20,height:20,borderRadius:5,borderWidth:2,borderColor:val?color:val===null?"#D97706":isDark?"#475569":"#CBD5E1",backgroundColor:val?color:"transparent",justifyContent:"center",alignItems:"center"}}>
              {val&&<Feather name="check" size={12} color="#FFFFFF"/>}
              {val===false&&<Feather name="x" size={12} color={tm}/>}
            </View>
            <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"600",color:val?color:tp,flex:1}}>{label}{val===null?" — not assessed (tap = yes, tap again = no)":val===false?" — no":""}</Text>
            <Text style={{fontSize: Math.round(11 * activeTextScale),color,fontWeight:"700"}}>{pts}</Text>
          </TouchableOpacity>
        );
        return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
            <View style={{flex:1}}>
              <Text style={{fontSize: Math.round(12 * activeTextScale),color:"#7C3AED",fontWeight:"700"}}>Phoenix Pediatric Sepsis Score 2024</Text>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginTop:1}}>Schlapbach et al. — JAMA 2024 · Nelson 22e Table 85.2</Text>
            </View>
            <StarButton isFav={isFav("tool-phoenix-sepsis")} onToggle={()=>toggleFav({id:"tool-phoenix-sepsis",type:"tool",label:"Phoenix Sepsis Score",color:"#7C3AED"})} size={18} color="#7C3AED"/>
          </View>
          <View style={{backgroundColor:"#FEF9C3",borderColor:"#FDE047",borderWidth:1.5,borderRadius:10,padding:10}}>
            <Text style={{fontSize: Math.round(12 * activeTextScale),color:"#92400E",fontWeight:"600"}}>⚠ {PHOENIX_WARNING}</Text>
          </View>
          <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,fontStyle:"italic"}}>Sepsis = suspected/confirmed infection + total ≥ 2. Septic shock = sepsis + ≥1 cardiovascular point. Unmeasured variables score 0 by definition and are listed under the score — unmeasured is not measured-normal. Nothing is pre-selected.</Text>

          <View style={phxCard}>
            {phxField("Age (months) — required for age-banded MAP", phxAgeMonths, setPhxAgeMonths)}
            {phxToggle("Suspected or confirmed infection", phxInfection, setPhxInfection, "#7C3AED", "required")}
          </View>

          <View style={phxCard}>
            {phxHead("wind","Respiratory",phx?.respiratory,3,"#14B8A6")}
            <Text style={{fontSize: Math.round(11 * activeTextScale),fontWeight:"700",color:tm}}>Respiratory support</Text>
            <View style={{flexDirection:"row",gap:8}}>
              {([["none","None"],["any","Any (O₂/HFNC/NIV)"],["imv","Invasive MV"]] as const).map(([v,label])=>(
                <TouchableOpacity key={v} onPress={()=>setPhxSupport(v)} style={{flex:1,paddingVertical:10,paddingHorizontal:4,borderRadius:8,alignItems:"center",backgroundColor:phxSupport===v?"#14B8A6":isDark?"#041B16":"#F1F5F9",borderWidth:1.5,borderColor:phxSupport===v?"#14B8A6":isDark?"#334155":"#CBD5E1"}}>
                  <Text style={{fontWeight:"700",fontSize: Math.round(11 * activeTextScale),color:phxSupport===v?"#FFFFFF":tm,textAlign:"center"}}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {phxField("PaO₂/FiO₂ ratio", phxPFRatio, setPhxPFRatio, "IMV: <100 → 3 · ≤200 → 2 · <400 → 1. Any support: <400 → 1.")}
            {phxField("SpO₂/FiO₂ ratio", phxSFRatio, setPhxSFRatio, "Only valid when SpO₂ ≤97%. IMV: <148 → 3 · ≤220 → 2 · <292 → 1.")}
            {phxField("SpO₂ (%) — for SF validity", phxSpO2, setPhxSpO2)}
          </View>

          <View style={phxCard}>
            {phxHead("heart","Cardiovascular",phx?.cardiovascular,6,"#DC2626")}
            <View>
              <Text style={{fontSize: Math.round(11 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>Vasoactive drugs for shock (epi/norepi/dopamine/dobutamine/milrinone/vasopressin) — 1 drug = 1 pt, ≥2 = 2 pts</Text>
              <View style={{flexDirection:"row",gap:8}}>
                {[0,1,2,3].map(n=>(
                  <TouchableOpacity key={n} onPress={()=>setPhxVasoCount(n)} style={{flex:1,paddingVertical:10,borderRadius:8,alignItems:"center",backgroundColor:phxVasoCount===n?"#DC2626":isDark?"#041B16":"#F1F5F9",borderWidth:1.5,borderColor:phxVasoCount===n?"#DC2626":isDark?"#334155":"#CBD5E1"}}>
                    <Text style={{fontWeight:"800",fontSize: Math.round(16 * activeTextScale),color:phxVasoCount===n?"#FFFFFF":tm}}>{n}{n===3?"+":""}</Text>
                    <Text style={{fontSize: Math.round(9 * activeTextScale),color:phxVasoCount===n?"rgba(255,255,255,0.75)":tm}}>drug{n!==1?"s":""}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            {phxField("Serum lactate (mmol/L)", phxLactate, setPhxLactate, "≥5 → 1 pt · ≥11 → 2 pts")}
            {phxField("MAP (mmHg, measured preferred)", phxMAP, setPhxMAP, "Scored against the age band for the age entered above (1 or 2 pts). There is no pH point in Phoenix.")}
          </View>

          <View style={phxCard}>
            {phxHead("droplet","Coagulation",phx?.coagulation,2,"#D97706")}
            <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm}}>1 point each, capped at 2: platelets &lt;100 · INR &gt;1.3 · D-dimer &gt;2 mg/L FEU · fibrinogen &lt;100 mg/dL</Text>
            {phxField("Platelets (×10³/µL)", phxPlatelets, setPhxPlatelets)}
            {phxField("INR", phxINR, setPhxINR)}
            {phxField("D-dimer (mg/L FEU)", phxDDimer, setPhxDDimer)}
            {phxField("Fibrinogen (mg/dL)", phxFibrinogen, setPhxFibrinogen)}
          </View>

          <View style={phxCard}>
            {phxHead("zap","Neurological",phx?.neurological,2,"#7C3AED")}
            {phxField("GCS (≤10 → 1 pt)", phxGCS, setPhxGCS)}
            {phxToggle("Fixed bilateral pupils", phxPupilsFixed, setPhxPupilsFixed, "#7C3AED", "2 pts")}
          </View>

          {phx === null ? (
            <View style={{backgroundColor:isDark?"#0B352B":"#F8FAFC",borderColor:border,borderWidth:1.5,borderRadius:14,padding:16}}>
              <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:tm,textAlign:"center"}}>Enter the child's age in months to score (MAP points are age-banded).</Text>
            </View>
          ) : (
            <View style={{backgroundColor:phx.sepsis?"#7C3AED15":(!phx.applicable||!phx.complete)?"#D9770615":"#16A34A15",borderColor:phx.sepsis?"#7C3AED60":(!phx.applicable||!phx.complete)?"#D9770660":"#16A34A40",borderWidth:2,borderRadius:14,padding:18,gap:10}}>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,textAlign:"center"}}>PHOENIX SCORE{phx.applicable?"":" — NOT APPLICABLE AT THIS AGE"}</Text>
              <Text style={{fontSize: Math.round(52 * activeTextScale),fontWeight:"900",color:phx.sepsis?"#7C3AED":(!phx.applicable||!phx.complete)?"#D97706":"#16A34A",textAlign:"center"}}>{phx.total}</Text>
              <View style={{flexDirection:"row",gap:6}}>
                {([
                  {label:"Resp",val:phx.respiratory,max:3,color:"#14B8A6"},
                  {label:"CV",val:phx.cardiovascular,max:6,color:"#DC2626"},
                  {label:"Coag",val:phx.coagulation,max:2,color:"#D97706"},
                  {label:"Neuro",val:phx.neurological,max:2,color:"#7C3AED"},
                ] as const).map(d=>(
                  <View key={d.label} style={{flex:1,backgroundColor:d.color+"15",borderRadius:8,padding:8,alignItems:"center"}}>
                    <Text style={{fontSize: Math.round(10 * activeTextScale),color:d.color,fontWeight:"700"}}>{d.label}</Text>
                    <Text style={{fontSize: Math.round(20 * activeTextScale),fontWeight:"900",color:d.color}}>{d.val}</Text>
                    <Text style={{fontSize: Math.round(9 * activeTextScale),color:tm}}>/{d.max}</Text>
                  </View>
                ))}
              </View>
              {phx.sepsis ? (
                <View style={{gap:4}}>
                  <Text style={{fontSize: Math.round(15 * activeTextScale),fontWeight:"800",color:"#7C3AED",textAlign:"center"}}>⚠ MEETS PHOENIX SEPSIS CRITERIA (infection + score ≥2)</Text>
                  {phx.septicShock&&<Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:"#DC2626",textAlign:"center"}}>🔴 SEPTIC SHOCK — sepsis with cardiovascular dysfunction (≥1 CV point)</Text>}
                  <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,textAlign:"center",lineHeight:17}}>Do not delay the sepsis bundle: cultures, empiric antibiotics (≤1 hr if shock), IV access, fluid/haemodynamic assessment.</Text>
                </View>
              ) : !phx.applicable ? (
                <Text style={{fontSize: Math.round(14 * activeTextScale),fontWeight:"700",color:"#D97706",textAlign:"center"}}>Phoenix does not apply at this age (≥18 years / birth admission / PCA &lt;37 weeks) — do not use this score.</Text>
              ) : (
                <Text style={{fontSize: Math.round(14 * activeTextScale),fontWeight:"700",color:phx.complete?"#16A34A":"#D97706",textAlign:"center"}}>{phx.total>=2 && phxInfection===false ? "Score ≥2 but NO suspected infection — not Phoenix sepsis" : phx.total>=2 ? "Score ≥2 — assess suspected infection (Phoenix sepsis requires infection + score ≥2)" : phx.complete ? "Does not meet Phoenix sepsis criteria (all variables measured)" : "Does not meet criteria ON ENTERED DATA — unmeasured variables below score 0 by definition, not measured-normal"}</Text>
              )}
              {phx.unmeasured.length>0&&<Text style={{fontSize: Math.round(11.5 * activeTextScale),color:"#B45309",fontWeight:"700",textAlign:"center"}}>Unmeasured / not assessed (score 0): {phx.unmeasured.join(", ")}</Text>}
              {phx.notes.map((n,i)=>(<Text key={i} style={{fontSize: Math.round(11 * activeTextScale),color:"#B45309",fontWeight:"600",textAlign:"center"}}>{n}</Text>))}
            </View>
          )}
          <Text style={{fontSize: Math.round(10 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center"}}>Ref: Schlapbach et al. JAMA 2024;331(8):665–674 · Nelson 22e Table 85.2</Text>
        </View>
        );
      }

      // ── STREPTOKINASE EMPYEMA PROTOCOL ────────────────────────────────────
      case "streptokinase-empyema": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
            <View style={{flex:1}}>
              <View style={{flexDirection:"row",alignItems:"center",gap:6,marginBottom:2}}>
                <View style={{backgroundColor:"#0D948820",borderRadius:6,paddingHorizontal:8,paddingVertical:2}}>
                  <Text style={{fontSize: Math.round(10 * activeTextScale),fontWeight:"800",color:"#0D9488"}}>ICU PROTOCOL</Text>
                </View>
              </View>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm}}>Intrapleural Fibrinolysis — Empyema Thoracis</Text>
            </View>
            <StarButton isFav={isFav("tool-streptokinase-empyema")} onToggle={()=>toggleFav({id:"tool-streptokinase-empyema",type:"tool",label:"Streptokinase Empyema Protocol",color:"#0D9488"})} size={18} color="#0D9488"/>
          </View>

          {/* Drug overview */}
          <View style={{backgroundColor:"#0D948812",borderColor:"#0D948840",borderWidth:1.5,borderRadius:12,padding:14}}>
            <Text style={{fontSize: Math.round(15 * activeTextScale),fontWeight:"800",color:"#0D9488",marginBottom:4}}>Streptokinase (Intrapleural)</Text>
            <Text style={{fontSize: Math.round(12 * activeTextScale),color:tp,lineHeight:18}}>Thrombolytic agent — degrades fibrin septa within loculated empyema to improve ICD drainage and accelerate resolution.</Text>
            <Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"800",marginTop:8}}>⚠ LOCAL PROTOCOL — UNVERIFIED against Harriet Lane 24e (no streptokinase entry) or Nelson 22e. Doses below are kept per local practice and differ from some published protocols; prescribe only under consultant/surgical direction and your written unit protocol.</Text>
            <View style={{flexDirection:"row",gap:8,marginTop:10}}>
              <View style={{flex:1}}><Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>Age (years)</Text><TextInput style={inputStyle} value={strepAge} onChangeText={setStrepAge} keyboardType="decimal-pad" placeholder="e.g. 0.5 or 3" placeholderTextColor={tm}/></View>
              <View style={{flex:1}}><Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>Weight (kg)</Text><TextInput style={inputStyle} value={strepWt} onChangeText={setStrepWt} keyboardType="decimal-pad" placeholder="kg" placeholderTextColor={tm}/></View>
            </View>
            {strepTotal!==null&&strepPerKg!==null?(
              <Text style={{fontSize: Math.round(13 * activeTextScale),color:tp,fontWeight:"800",marginTop:10}}>
                {strepAgeNum<1?"Age <1 yr":"Age ≥1 yr (exactly 1 yr falls in this band — confirm locally)"}: {strepPerKg.toLocaleString()} units/kg × {strepWtNum} kg = {strepTotal.toLocaleString()} units{strepTotalRaw!==null&&strepTotalRaw>250000?" (capped at 250,000 units — unit sheet maximum for intrapleural streptokinase)":""} in 50 mL NS (fixed local diluent — confirm volume for small infants)
              </Text>
            ):<Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,marginTop:10}}>Enter age + weight for the total units (cap 250,000 units per unit sheet).</Text>}
          </View>

          {/* Dosing */}
          <View style={{backgroundColor:isDark?"#0B352B":"#FFFFFF",borderRadius:12,padding:14,gap:12,borderWidth:1,borderColor:isDark?"#1D5243":"#E2E8F0"}}>
            <View style={{flexDirection:"row",alignItems:"center",gap:8,marginBottom:2}}>
              <View style={{width:28,height:28,borderRadius:8,backgroundColor:"#0D948815",alignItems:"center",justifyContent:"center"}}><Feather name="droplet" size={14} color="#0D9488"/></View>
              <Text style={{fontSize: Math.round(14 * activeTextScale),fontWeight:"800",color:tp}}>Weight-Based Dosing</Text>
            </View>

            {/* < 1 year */}
            <View style={{backgroundColor:isDark?"#041B16":"#F0FDFA",borderRadius:10,padding:12,borderLeftWidth:4,borderLeftColor:"#0D9488"}}>
              <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"800",color:"#0D9488",marginBottom:8}}>Age &lt; 1 Year</Text>
              {[
                {lbl:"Dose",val:"10,000 units/kg"},
                {lbl:"Diluent",val:"50 mL Normal Saline"},
                {lbl:"Infuse over",val:"1 hour (via ICD)"},
                {lbl:"Dwell time",val:"4 hours (clamp drain after infusion)"},
                {lbl:"Duration",val:"3 consecutive days"},
              ].map(r=>(
                <View key={r.lbl} style={{flexDirection:"row",gap:8,marginBottom:4}}>
                  <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,width:86}}>{r.lbl}:</Text>
                  <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tp,flex:1}}>{r.val}</Text>
                </View>
              ))}
            </View>

            {/* > 1 year */}
            <View style={{backgroundColor:isDark?"#041B16":"#F0FDFA",borderRadius:10,padding:12,borderLeftWidth:4,borderLeftColor:"#0D9488"}}>
              <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"800",color:"#0D9488",marginBottom:8}}>Age ≥ 1 Year</Text>
              {[
                {lbl:"Dose",val:"20,000 units/kg"},
                {lbl:"Diluent",val:"50 mL Normal Saline"},
                {lbl:"Infuse over",val:"1 hour (via ICD)"},
                {lbl:"Dwell time",val:"4 hours (clamp drain after infusion)"},
                {lbl:"Duration",val:"3 consecutive days"},
              ].map(r=>(
                <View key={r.lbl} style={{flexDirection:"row",gap:8,marginBottom:4}}>
                  <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,width:86}}>{r.lbl}:</Text>
                  <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tp,flex:1}}>{r.val}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Preparation steps */}
          <View style={{backgroundColor:isDark?"#0B352B":"#FFFFFF",borderRadius:12,padding:14,gap:10,borderWidth:1,borderColor:isDark?"#1D5243":"#E2E8F0"}}>
            <View style={{flexDirection:"row",alignItems:"center",gap:8,marginBottom:2}}>
              <View style={{width:28,height:28,borderRadius:8,backgroundColor:"#14B8A615",alignItems:"center",justifyContent:"center"}}><Feather name="settings" size={14} color="#14B8A6"/></View>
              <Text style={{fontSize: Math.round(14 * activeTextScale),fontWeight:"800",color:tp}}>Preparation & Administration</Text>
            </View>
            {[
              "Reconstitute streptokinase with 5 mL Normal Saline (gentle swirling — do NOT shake)",
              "Dilute calculated dose to a final volume of 50 mL in Normal Saline",
              "Instil via intercostal drain (ICD) — infuse over 60 minutes",
              "Clamp ICD for 4-hour dwell time after infusion complete",
              "Unclamp ICD — record drainage volume and character",
              "Repeat once daily for 3 consecutive days",
              "Chest X-ray before each dose to assess radiological response",
            ].map((step,i)=>(
              <View key={i} style={{flexDirection:"row",gap:10,alignItems:"flex-start"}}>
                <View style={{width:22,height:22,borderRadius:11,backgroundColor:"#14B8A620",alignItems:"center",justifyContent:"center",flexShrink:0,marginTop:1}}>
                  <Text style={{fontSize: Math.round(11 * activeTextScale),fontWeight:"800",color:"#14B8A6"}}>{i+1}</Text>
                </View>
                <Text style={{fontSize: Math.round(12 * activeTextScale),color:tp,flex:1,lineHeight:18}}>{step}</Text>
              </View>
            ))}
          </View>

          {/* Contraindications */}
          <View style={{backgroundColor:"#DC262608",borderColor:"#DC262630",borderWidth:1.5,borderRadius:12,padding:14,gap:8}}>
            <View style={{flexDirection:"row",alignItems:"center",gap:8,marginBottom:4}}>
              <Feather name="x-circle" size={16} color="#DC2626"/>
              <Text style={{fontSize: Math.round(14 * activeTextScale),fontWeight:"800",color:"#DC2626"}}>Contraindications</Text>
            </View>
            {[
              "Bronchopleural fistula (air leak — absolute contraindication)",
              "Active coagulopathy or severe thrombocytopenia (platelets < 50 × 10⁹/L)",
              "Active systemic haemorrhage or recent major surgery (< 10 days)",
              "Hypersensitivity to streptokinase",
              "Recent streptococcal infection (neutralising antibodies may reduce efficacy)",
            ].map((item,i)=>(
              <View key={i} style={{flexDirection:"row",gap:8,alignItems:"flex-start"}}>
                <Text style={{fontSize: Math.round(14 * activeTextScale),color:"#DC2626",marginTop:-2}}>•</Text>
                <Text style={{fontSize: Math.round(12 * activeTextScale),color:isDark?"#83ACA1":"#475569",flex:1,lineHeight:17}}>{item}</Text>
              </View>
            ))}
          </View>

          {/* Monitoring */}
          <View style={{backgroundColor:isDark?"#0B352B":"#FFFFFF",borderRadius:12,padding:14,gap:8,borderWidth:1,borderColor:isDark?"#1D5243":"#E2E8F0"}}>
            <View style={{flexDirection:"row",alignItems:"center",gap:8,marginBottom:4}}>
              <View style={{width:28,height:28,borderRadius:8,backgroundColor:"#D9770615",alignItems:"center",justifyContent:"center"}}><Feather name="activity" size={14} color="#D97706"/></View>
              <Text style={{fontSize: Math.round(14 * activeTextScale),fontWeight:"800",color:tp}}>Monitoring</Text>
            </View>
            {[
              "Vital signs every 30 min during infusion (fever, hypotension, anaphylaxis — stop infusion if occurs)",
              "ICD output: record volume and character after unclamping",
              "Coagulation profile (PT, APTT, fibrinogen) before each dose",
              "Daily chest X-ray — assess radiological response",
              "Temperature, HR, CRP every 24 hr — expect improvement by day 2–3",
              "If no response after 3 doses — discuss VATS vs repeat course with surgical/respiratory team",
            ].map((item,i)=>(
              <View key={i} style={{flexDirection:"row",gap:8,alignItems:"flex-start"}}>
                <Text style={{fontSize: Math.round(14 * activeTextScale),color:"#D97706",marginTop:-2}}>•</Text>
                <Text style={{fontSize: Math.round(12 * activeTextScale),color:tp,flex:1,lineHeight:17}}>{item}</Text>
              </View>
            ))}
          </View>

          {/* Protocol disclaimer */}
          <View style={{backgroundColor:isDark?"#1E293B":"#F8FAFC",borderRadius:10,padding:12,borderWidth:1,borderColor:isDark?"#334155":"#E2E8F0"}}>
            <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,fontStyle:"italic",lineHeight:16}}>
              LOCAL PROTOCOL ONLY — not verified against Harriet Lane 24e (silent on streptokinase) or Nelson 22e; the previous IAP/HL attribution was removed as unconfirmed (audit C-11). Cap 250,000 units from the unit sheet. Confirm the written unit protocol before prescribing.
            </Text>
          </View>
        </View>
      );

      // ── PAIN & SEDATION SCORES ────────────────────────────────────────────
      case "pain-sedation": return (
        <View style={{gap:10}}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
            <Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DB2777",fontWeight:"700"}}>Bedside nursing assessment scales</Text>
            <StarButton isFav={isFav("tool-pain-sedation")} onToggle={()=>toggleFav({id:"tool-pain-sedation",type:"tool",label:"Pain & Sedation Scores",color:"#DB2777"})} size={18} color="#DB2777"/>
          </View>
          <View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>
            {[{key:"flacc",label:"FLACC — Pain"},{key:"comfortb",label:"COMFORT-B — Sedation"},{key:"sas",label:"SAS (Riker)"},{key:"faces",label:"Faces — Self-report"}].map(s=>(
              <Chip key={s.key} label={s.label} color="#DB2777" selected={psTab===s.key as any} onPress={()=>setPsTab(s.key as any)} isDark={isDark}/>
            ))}
          </View>

          {psTab==="flacc"&&(
            <>
              <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,fontStyle:"italic"}}>Behavioural pain scale for children 2 months – 7 years who cannot self-report. Observe the child and score each category 0–2.</Text>
              {FLACC_ITEMS.map((item,idx)=>(
                <View key={item.name}>
                  <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:tp,marginBottom:6}}>{item.name} — selected: {flacc[idx]??"—"}</Text>
                  <View style={{gap:6,marginBottom:8}}>
                    {item.options.map((opt,val)=>(
                      <TouchableOpacity key={val} onPress={()=>setFlacc(prev=>prev.map((v,j)=>j===idx?val:v))} style={{flexDirection:"row",alignItems:"center",gap:10,padding:10,borderRadius:10,borderWidth:1.5,backgroundColor:flacc[idx]===val?"#DB277720":isDark?"#0F1F2E":"#F8FAFC",borderColor:flacc[idx]===val?"#DB2777":border}}>
                        <View style={{width:24,height:24,borderRadius:8,justifyContent:"center",alignItems:"center",backgroundColor:flacc[idx]===val?"#DB2777":isDark?"#1D5243":"#E2E8F0"}}>
                          <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"800",color:flacc[idx]===val?"#FFFFFF":tm}}>{val}</Text>
                        </View>
                        <Text style={{flex:1,fontSize: Math.round(13 * activeTextScale),color:isDark?"#CBD5E1":"#334155"}}>{opt}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ))}
              {flaccTotal!==null&&flaccResult?(
              <View style={{backgroundColor:flaccResult.color+"15",borderColor:flaccResult.color+"40",borderWidth:1.5,borderRadius:12,padding:14,alignItems:"center"}}>
                <Text style={{fontSize: Math.round(22 * activeTextScale),fontWeight:"900",color:flaccResult.color}}>FLACC = {flaccTotal} / 10</Text>
                <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:flaccResult.color,marginTop:4}}>{flaccResult.label}</Text>
                <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,marginTop:4,textAlign:"center"}}>{flaccResult.sub}</Text>
              </View>
              ):<Text style={{fontSize: Math.round(12.5 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center"}}>Score all five categories — nothing is pre-scored as comfortable.</Text>}
              <TouchableOpacity onPress={()=>setFlacc([null,null,null,null,null])} style={{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6,paddingVertical:10,borderRadius:10,backgroundColor:isDark?"#1E293B":"#F1F5F9"}}>
                <Feather name="rotate-ccw" size={14} color={tm}/><Text style={{fontSize: Math.round(12 * activeTextScale),color:tm}}>Reset FLACC</Text>
              </TouchableOpacity>
              <Text style={{fontSize: Math.round(10 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center"}}>Ref: Merkel et al., Pediatr Nurs 1997 · Harriet Lane · Nelson</Text>
            </>
          )}

          {psTab==="comfortb"&&(
            <>
              <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,fontStyle:"italic"}}>Sedation / distress in PICU. Score each item 1–5 after a 2-minute observation. Only ONE breathing item is scored — Respiratory response if ventilated, Crying if not. Ventilation status is not pre-selected; select it first.</Text>
              <View style={{flexDirection:"row",gap:8}}>
                <Chip label="Ventilated" color="#DB2777" selected={comfortVent===true} onPress={()=>chooseComfortVent(true)} isDark={isDark}/>
                <Chip label="Not ventilated" color="#DB2777" selected={comfortVent===false} onPress={()=>chooseComfortVent(false)} isDark={isDark}/>
              </View>
              {comfortItems.map((item,idx)=>(
                <View key={item.name}>
                  <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:tp,marginBottom:6}}>{item.name} — selected: {comfort[idx]??"—"}</Text>
                  <View style={{gap:6,marginBottom:8}}>
                    {item.options.map((opt,i)=>{
                      const val = i+1;
                      return (
                        <TouchableOpacity key={val} onPress={()=>setComfort(prev=>prev.map((v,j)=>j===idx?val:v))} style={{flexDirection:"row",alignItems:"center",gap:10,padding:10,borderRadius:10,borderWidth:1.5,backgroundColor:comfort[idx]===val?"#DB277720":isDark?"#0F1F2E":"#F8FAFC",borderColor:comfort[idx]===val?"#DB2777":border}}>
                          <View style={{width:24,height:24,borderRadius:8,justifyContent:"center",alignItems:"center",backgroundColor:comfort[idx]===val?"#DB2777":isDark?"#1D5243":"#E2E8F0"}}>
                            <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"800",color:comfort[idx]===val?"#FFFFFF":tm}}>{val}</Text>
                          </View>
                          <Text style={{flex:1,fontSize: Math.round(13 * activeTextScale),color:isDark?"#CBD5E1":"#334155"}}>{opt}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ))}
              {comfortTotal!==null&&comfortResult?(
              <View style={{backgroundColor:comfortResult.color+"15",borderColor:comfortResult.color+"40",borderWidth:1.5,borderRadius:12,padding:14,alignItems:"center"}}>
                <Text style={{fontSize: Math.round(22 * activeTextScale),fontWeight:"900",color:comfortResult.color}}>COMFORT-B = {comfortTotal} / 30</Text>
                <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:comfortResult.color,marginTop:4}}>{comfortResult.label}</Text>
                <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,marginTop:4,textAlign:"center"}}>{comfortResult.sub} · Pain cutoff in validation work ≈ ≥17 — interpret with clinical judgement, not the number alone.</Text>
              </View>
              ):<Text style={{fontSize: Math.round(12.5 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center"}}>Score all six items after a 2-minute observation — nothing is pre-scored.</Text>}
              <TouchableOpacity onPress={()=>setComfort([null,null,null,null,null,null])} style={{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6,paddingVertical:10,borderRadius:10,backgroundColor:isDark?"#1E293B":"#F1F5F9"}}>
                <Feather name="rotate-ccw" size={14} color={tm}/><Text style={{fontSize: Math.round(12 * activeTextScale),color:tm}}>Reset COMFORT-B</Text>
              </TouchableOpacity>
              <Text style={{fontSize: Math.round(10 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center"}}>Ref: Ista et al., Pediatr Crit Care Med 2005</Text>
            </>
          )}

          {psTab==="sas"&&(
            <>
              <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,fontStyle:"italic"}}>Riker Sedation-Agitation Scale (SAS) — tap the level that best matches the patient. Plain 1–7 scoring.</Text>
              <View style={{gap:6}}>
                {SAS_LEVELS.map(l=>(
                  <TouchableOpacity key={l.score} onPress={()=>setSasLevel(l.score)} style={{flexDirection:"row",alignItems:"center",gap:10,padding:10,borderRadius:10,borderWidth:1.5,backgroundColor:sasLevel===l.score?"#DB277720":isDark?"#0F1F2E":"#F8FAFC",borderColor:sasLevel===l.score?"#DB2777":border}}>
                    <View style={{width:28,height:28,borderRadius:9,justifyContent:"center",alignItems:"center",backgroundColor:sasLevel===l.score?"#DB2777":isDark?"#1D5243":"#E2E8F0"}}>
                      <Text style={{fontSize: Math.round(14 * activeTextScale),fontWeight:"800",color:sasLevel===l.score?"#FFFFFF":tm}}>{l.score}</Text>
                    </View>
                    <View style={{flex:1}}>
                      <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:tp}}>{l.level}</Text>
                      <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,marginTop:1}}>{l.desc}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
              {sasSelected&&(
                <View style={{backgroundColor:"#DB277715",borderColor:"#DB277740",borderWidth:1.5,borderRadius:12,padding:14,alignItems:"center"}}>
                  <Text style={{fontSize: Math.round(22 * activeTextScale),fontWeight:"900",color:"#DB2777"}}>SAS = {sasSelected.score} — {sasSelected.level}</Text>
                  <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,marginTop:4,textAlign:"center"}}>Adult ICU goal commonly 3–4 — SAS/Riker is adult-derived, not validated as a paediatric target; use your unit sedation goal{sasSelected.score>=5?" · This level is in the agitation range (≥5)":""}</Text>
                </View>
              )}
              <TouchableOpacity onPress={()=>setSasLevel(null)} style={{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6,paddingVertical:10,borderRadius:10,backgroundColor:isDark?"#1E293B":"#F1F5F9"}}>
                <Feather name="rotate-ccw" size={14} color={tm}/><Text style={{fontSize: Math.round(12 * activeTextScale),color:tm}}>Reset SAS</Text>
              </TouchableOpacity>
              <Text style={{fontSize: Math.round(10 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center"}}>Ref: Riker et al., Crit Care Med 1999</Text>
            </>
          )}

          {psTab==="faces"&&(
            <>
              <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,fontStyle:"italic"}}>Wong-Baker FACES — the child points to the face that matches how much it hurts. Self-report scale.</Text>
              <View style={{flexDirection:"row",flexWrap:"wrap",gap:8,justifyContent:"space-between"}}>
                {WONGBAKER_FACES.map(f=>{
                  const sel = facesScore===f.score;
                  return (
                    <TouchableOpacity key={f.score} onPress={()=>setFacesScore(f.score)} style={{width:"31%",alignItems:"center",paddingVertical:10,paddingHorizontal:4,borderRadius:12,borderWidth:1.5,backgroundColor:sel?f.color+"20":isDark?"#0F1F2E":"#F8FAFC",borderColor:sel?f.color:border}}>
                      <WongBakerFace score={f.score} size={64}/>
                      <Text style={{fontSize: Math.round(17 * activeTextScale),fontWeight:"900",color:f.color,marginTop:6}}>{f.score}</Text>
                      <Text style={{fontSize: Math.round(10.5 * activeTextScale),color:tm,textAlign:"center",marginTop:1}}>{f.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {facesSelected&&(
                <View style={{backgroundColor:facesSelected.color+"15",borderColor:facesSelected.color+"40",borderWidth:1.5,borderRadius:12,padding:14,alignItems:"center"}}>
                  <Text style={{fontSize: Math.round(22 * activeTextScale),fontWeight:"900",color:facesSelected.color}}>Score {facesSelected.score}/10 — {facesSelected.label}</Text>
                  <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:facesSelected.color,marginTop:4}}>{facesSelected.band}</Text>
                  <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,marginTop:4,textAlign:"center"}}>{facesSelected.hint}</Text>
                </View>
              )}
              <TouchableOpacity onPress={()=>setFacesScore(null)} style={{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6,paddingVertical:10,borderRadius:10,backgroundColor:isDark?"#1E293B":"#F1F5F9"}}>
                <Feather name="rotate-ccw" size={14} color={tm}/><Text style={{fontSize: Math.round(12 * activeTextScale),color:tm}}>Reset Faces</Text>
              </TouchableOpacity>
              <Text style={{fontSize: Math.round(10 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center"}}>Ref: Wong &amp; Baker, 1988 · Self-report — usually age ≥ 3 years</Text>
            </>
          )}
        </View>
      );

      // ── FLUID BALANCE — I/O CHART ─────────────────────────────────────────
      case "fluid-balance": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
            <Text style={{fontSize: Math.round(12 * activeTextScale),color:"#0369A1",fontWeight:"700"}}>Shift intake &amp; output chart</Text>
            <StarButton isFav={isFav("tool-fluid-balance")} onToggle={()=>toggleFav({id:"tool-fluid-balance",type:"tool",label:"Fluid Balance — I/O Chart",color:"#0369A1"})} size={18} color="#0369A1"/>
          </View>

          {/* Patient binding (M4) */}
          <View>
            <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>Patient label (bed / initials — chart is bound to this patient)</Text>
            <TextInput style={[inputStyle,{opacity:ioEntries.length>0&&ioChartBound?0.6:1}]} value={ioPatientLabel} onChangeText={setIoPatientLabel} editable={!(ioEntries.length>0&&ioChartBound)} placeholder="e.g. Bed 4" placeholderTextColor={tm} autoCapitalize="none"/>
          </View>
          {ioChartBound&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:tm}}>Chart bound to {ioBoundLabel} at {ioBoundWeight} kg · chart date {ioBoundDate}. Label/weight locked while entries exist — clear the chart before charting another patient.</Text>}
          {ioLegacyUnbound&&ioEntries.length>0&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ Restored chart from before patient binding existed — it is NOT bound to a patient, so no urine-output verdict or share summary is shown. Enter the patient label + weight and tap Add entry to bind it if it is this patient, or clear it.</Text>}
          {ioEntries.length>0&&!ioChartBound&&!ioLegacyUnbound&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ This chart has entries but no valid patient/weight/date binding — no live verdict or share summary is shown. Enter label + plausible weight and tap Add entry to bind, or clear it.</Text>}
          {ioStale&&<><Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ STALE CHART — bound {ioBoundDate}, today is {ioTodayStr}. No live urine-output verdict or share summary is shown for a previous day's chart. If this is the same patient and the chart continues, confirm below; otherwise clear it.</Text><Chip label="Confirm: same patient — chart continues today" color="#DC2626" selected={false} onPress={confirmIoSamePatient} isDark={isDark}/></>}
          {ioDiscarded>0&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ {ioDiscarded} stored {ioDiscarded===1?"entry was":"entries were"} discarded as invalid (volume outside 0.1–5000 mL or bad kind/type) and are NOT in the totals.</Text>}
          {ioWtImplausible&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ Weight {ioWt} kg is outside the plausible paediatric range (0.5–150 kg) — re-check for a decimal/unit slip; no mL/kg figure is calculated from it.</Text>}
          {ioEntryError!==""&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ {ioEntryError}</Text>}

          {/* Weight + hours */}
          <View style={{flexDirection:"row",gap:8}}>
            <View style={{flex:1}}>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>Patient Weight (kg)</Text>
              <View style={{flexDirection:"row",gap:6,alignItems:"center"}}>
                <TextInput style={[inputStyle,{flex:1,opacity:ioEntries.length>0&&ioChartBound?0.6:1}]} value={ioWt} onChangeText={setIoWt} editable={!(ioEntries.length>0&&ioChartBound)} keyboardType="decimal-pad" placeholder="kg" placeholderTextColor={tm}/>
                {weightConfirmed&&!(ioEntries.length>0&&ioChartBound)&&<TouchableOpacity onPress={()=>setIoWt(weight.toString())} style={{paddingHorizontal:8,paddingVertical:8,borderRadius:8,backgroundColor:"#0369A115",borderWidth:1,borderColor:"#0369A140"}}>
                  <Text style={{fontSize: Math.round(11 * activeTextScale),color:"#0369A1",fontWeight:"700"}}>Use {weight}</Text>
                </TouchableOpacity>}
              </View>
            </View>
            <View style={{width:110}}>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>Hours covered (enter period)</Text>
              <TextInput style={inputStyle} value={ioHours} onChangeText={setIoHours} keyboardType="decimal-pad" placeholder="e.g. 12" placeholderTextColor={tm}/>
            </View>
          </View>

          {/* Entry form */}
          <View style={{flexDirection:"row",gap:8}}>
            <Chip label="Intake" color="#0369A1" selected={ioKind==="in"} onPress={()=>switchIoKind("in")} isDark={isDark}/>
            <Chip label="Output" color="#D97706" selected={ioKind==="out"} onPress={()=>switchIoKind("out")} isDark={isDark}/>
          </View>
          <View style={{flexDirection:"row",flexWrap:"wrap",gap:6}}>
            {(ioKind==="in"?IO_INTAKE_TYPES:IO_OUTPUT_TYPES).map(t=>(
              <Chip key={t} label={t} color={ioKind==="in"?"#0369A1":"#D97706"} selected={ioType===t} onPress={()=>setIoType(t)} isDark={isDark}/>
            ))}
          </View>
          <View style={{flexDirection:"row",gap:8}}>
            <View style={{flex:1}}>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>Volume (mL)</Text>
              <TextInput style={inputStyle} value={ioVolume} onChangeText={setIoVolume} keyboardType="decimal-pad" placeholder="e.g. 250" placeholderTextColor={tm}/>
            </View>
            <View style={{flex:1}}>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>Time (optional)</Text>
              <TextInput style={inputStyle} value={ioTime} onChangeText={setIoTime} keyboardType="numbers-and-punctuation" placeholder="e.g. 14:00" placeholderTextColor={tm}/>
            </View>
          </View>
          <TouchableOpacity onPress={addIoEntry} style={{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6,paddingVertical:12,borderRadius:10,backgroundColor:ioEditId?"#059669":"#0369A1"}}>
            <Feather name={ioEditId?"check":"plus"} size={15} color="#FFFFFF"/><Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:"#FFFFFF"}}>{ioEditId?"Save changes":"Add entry"}</Text>
          </TouchableOpacity>
          {ioVolumeInvalid&&<Text style={{fontSize: Math.round(12 * activeTextScale),color:"#DC2626",fontWeight:"700"}}>⚠ Volume must be 0.1–5000 mL — entry not added. Re-check for a decimal/unit slip.</Text>}
          {!ioHasUrineEntry&&<Chip label={ioNoUrineConfirmed?"No urine this period — CONFIRMED by clinician ✓ (tap to undo)":"Confirm: NO urine at all this period"} color="#DC2626" selected={ioNoUrineConfirmed} onPress={()=>setIoNoUrineConfirmed(!ioNoUrineConfirmed)} isDark={isDark}/>}
          {ioEditId?(
            <TouchableOpacity onPress={cancelIoEdit} style={{alignItems:"center",paddingVertical:6}}>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:"#DC2626"}}>Cancel editing</Text>
            </TouchableOpacity>
          ):null}

          {/* Live urine output — recomputed on every entry change */}
          {ioEntries.length>0?(
            <View style={{flexDirection:"row",gap:8}}>
              <View style={{flex:1,borderRadius:12,padding:12,borderWidth:1.5,backgroundColor:(ioUop!==null&&ioUop<1)?"#DC262615":isDark?"#0B352B":"#F0FDF4",borderColor:(ioUop!==null&&ioUop<1)?"#DC2626":border}}>
                <Text style={{fontSize: Math.round(10.5 * activeTextScale),fontWeight:"700",color:tm}}>URINE OUTPUT {ioVerdictAllowed?"(LIVE)":"(NOT SHOWN — unbound/stale chart)"}</Text>
                <Text style={{fontSize: Math.round(19 * activeTextScale),fontWeight:"900",color:(ioUop!==null&&ioUop<1)?"#DC2626":tp}}>{ioUop!==null?`${ioUop} mL/kg/hr`:"—"}</Text>
                <Text style={{fontSize: Math.round(10.5 * activeTextScale),color:tm}}>{ioUop===null?(!ioVerdictAllowed?"bind/confirm the chart above first — stale or unbound entries never print a live verdict":ioHasUrineEntry||ioNoUrineConfirmed?"needs plausible weight + hours":"no urine entry charted — not measured zero; chart urine or confirm no urine"):ioUop<1?"Oliguria range (< 1) — KDIGO":"≥ 1 mL/kg/hr"}</Text>
              </View>
              <View style={{flex:1,borderRadius:12,padding:12,borderWidth:1.5,backgroundColor:isDark?"#0B352B":"#F8FAFC",borderColor:border}}>
                <Text style={{fontSize: Math.round(10.5 * activeTextScale),fontWeight:"700",color:tm}}>NET BALANCE {ioVerdictAllowed?"(LIVE)":"(unbound/stale chart)"}</Text>
                <Text style={{fontSize: Math.round(19 * activeTextScale),fontWeight:"900",color:ioNet>0?"#0369A1":ioNet<0?"#D97706":tp}}>{ioNet>0?"+":""}{ioNet} mL</Text>
                <Text style={{fontSize: Math.round(10.5 * activeTextScale),color:tm}}>IN {ioTotalIn} · OUT {ioTotalOut} mL</Text>
              </View>
            </View>
          ):null}

          {/* Entries list */}
          {ioEntries.length>0?(
            <View style={{gap:6}}>
              <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:tp}}>Entries ({ioEntries.length})</Text>
              {ioEntries.map(e=>(
                <View key={e.id} style={{flexDirection:"row",alignItems:"center",gap:10,paddingVertical:8,paddingHorizontal:10,borderRadius:10,borderWidth:1,borderColor:border,backgroundColor:isDark?"#0F1F2E":"#F8FAFC"}}>
                  <View style={{width:8,height:8,borderRadius:4,backgroundColor:e.kind==="in"?"#0369A1":"#D97706"}}/>
                  <View style={{flex:1}}>
                    <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"600",color:tp}}>{e.type}</Text>
                    {e.time?<Text style={{fontSize: Math.round(11 * activeTextScale),color:tm}}>{e.time}</Text>:null}
                  </View>
                  <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:e.kind==="in"?"#0369A1":"#D97706"}}>{e.kind==="in"?"+":"−"}{e.volume} mL</Text>
                  <TouchableOpacity onPress={()=>startIoEdit(e)} style={{padding:4}}>
                    <Feather name="edit-2" size={15} color="#0369A1"/>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={()=>deleteIoEntry(e.id)} style={{padding:4}}>
                    <Feather name="trash-2" size={15} color="#DC2626"/>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ):(
            <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center"}}>No entries yet — add the first intake or output above.</Text>
          )}

          {/* Totals */}
          <View style={{backgroundColor:isDark?"#0B352B":"#F8FAFC",borderRadius:12,padding:14,borderWidth:1,borderColor:border}}>
            <Text style={{fontSize: Math.round(11 * activeTextScale),fontWeight:"700",color:tm,marginBottom:6}}>TOTALS</Text>
            <Row label="Total IN" value={`${ioTotalIn} mL`} isDark={isDark}/>
            <Row label="Total OUT" value={`${ioTotalOut} mL`} isDark={isDark}/>
            <Row label="Net balance" value={`${ioNet>0?"+":""}${ioNet} mL`} isDark={isDark}/>
            {ioNetPerKg!==null&&<Row label="Net balance (per kg, bound weight)" value={`${ioNetPerKg} mL/kg`} isDark={isDark}/>}
            <Row label="Urine output" value={ioUop!==null?`${ioUop} mL/kg/hr`:(!ioVerdictAllowed?"— not shown (unbound/stale chart)":ioHasUrineEntry||ioNoUrineConfirmed?"— (needs plausible weight + hours)":"— not assessed (no urine entry; not zero)")} isDark={isDark}/>
          </View>

          {ioEntries.length>0&&ioVerdictAllowed?(
            <TouchableOpacity onPress={shareIoSummary} style={{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6,paddingVertical:12,borderRadius:10,backgroundColor:"#0369A1"}}>
              <Feather name="share-2" size={14} color="#FFFFFF"/><Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:"#FFFFFF"}}>Share shift summary</Text>
            </TouchableOpacity>
          ):null}
          <TouchableOpacity onPress={clearIoChart} style={{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6,paddingVertical:10,borderRadius:10,backgroundColor:isDark?"#1E293B":"#F1F5F9"}}>
            <Feather name="rotate-ccw" size={14} color={tm}/><Text style={{fontSize: Math.round(12 * activeTextScale),color:tm}}>Clear chart — new patient</Text>
          </TouchableOpacity>
          <Text style={{fontSize: Math.round(10 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center"}}>Saved on this device only — not a medical record.</Text>
        <Text style={{fontSize: Math.round(10 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center",marginTop:10}}>Ref: Standard PICU fluid-balance charting · Urine output &lt; 1 mL/kg/hr = oliguria (KDIGO)</Text>
        </View>
      );

      // ── BRADEN Q — PRESSURE INJURY RISK ───────────────────────────────────
      case "braden-q": return (
        <View style={{gap:10}}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
            <Text style={{fontSize: Math.round(12 * activeTextScale),color:"#B45309",fontWeight:"700"}}>Pressure-injury risk assessment</Text>
            <StarButton isFav={isFav("tool-braden-q")} onToggle={()=>toggleFav({id:"tool-braden-q",type:"tool",label:"Braden Q — Pressure Injury Risk",color:"#B45309"})} size={18} color="#B45309"/>
          </View>
          <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,fontStyle:"italic"}}>Score each of the 7 subscales 1–4 (1 = most impaired). Total 7–28 — the lower the score, the higher the risk. ≤16 = at risk.</Text>
          {BRADENQ_SUBSCALES.map((item,idx)=>(
            <View key={item.name}>
              <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:tp,marginBottom:6}}>{item.name} — selected: {braden[idx]??"—"}</Text>
              <View style={{gap:6,marginBottom:8}}>
                {item.options.map((opt,i)=>{
                  const val = i+1;
                  return (
                    <TouchableOpacity key={val} onPress={()=>setBraden(prev=>prev.map((v,j)=>j===idx?val:v))} style={{flexDirection:"row",alignItems:"center",gap:10,padding:10,borderRadius:10,borderWidth:1.5,backgroundColor:braden[idx]===val?"#B4530920":isDark?"#0F1F2E":"#F8FAFC",borderColor:braden[idx]===val?"#B45309":border}}>
                      <View style={{width:24,height:24,borderRadius:8,justifyContent:"center",alignItems:"center",backgroundColor:braden[idx]===val?"#B45309":isDark?"#1D5243":"#E2E8F0"}}>
                        <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"800",color:braden[idx]===val?"#FFFFFF":tm}}>{val}</Text>
                      </View>
                      <Text style={{flex:1,fontSize: Math.round(13 * activeTextScale),color:isDark?"#CBD5E1":"#334155"}}>{opt}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ))}
          {bradenTotal!==null?(
          <View style={{backgroundColor:(bradenAtRisk?"#DC2626":"#16A34A")+"15",borderColor:(bradenAtRisk?"#DC2626":"#16A34A")+"40",borderWidth:1.5,borderRadius:12,padding:14,alignItems:"center"}}>
            <Text style={{fontSize: Math.round(22 * activeTextScale),fontWeight:"900",color:bradenAtRisk?"#DC2626":"#16A34A"}}>Braden Q = {bradenTotal} / 28</Text>
            <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:bradenAtRisk?"#DC2626":"#16A34A",marginTop:4}}>{bradenAtRisk?"⚠ AT RISK — score ≤16":"Above the at-risk cutoff (>16)"}</Text>
            <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,marginTop:4,textAlign:"center"}}>{bradenAtRisk?"Start / continue pressure-injury prevention measures below":"Continue routine skin surveillance and reassess per unit protocol"}</Text>
          </View>
          ):<Text style={{fontSize: Math.round(12.5 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center"}}>Score all 7 subscales — an unassessed child is not shown as lowest risk.</Text>}
          {bradenAtRisk&&(
            <View style={{backgroundColor:isDark?"#0F1F2E":"#FFFBEB",borderColor:"#B4530940",borderWidth:1.5,borderRadius:12,padding:12,gap:6}}>
              <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"800",color:"#B45309"}}>Pressure-injury prevention</Text>
              {BRADENQ_PREVENTION.map(item=>(
                <View key={item} style={{flexDirection:"row",alignItems:"flex-start",gap:8}}>
                  <Feather name="check" size={13} color="#B45309" style={{marginTop:2}}/>
                  <Text style={{flex:1,fontSize: Math.round(12.5 * activeTextScale),color:isDark?"#CBD5E1":"#334155"}}>{item}</Text>
                </View>
              ))}
            </View>
          )}
          <TouchableOpacity onPress={()=>setBraden([null,null,null,null,null,null,null])} style={{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6,paddingVertical:10,borderRadius:10,backgroundColor:isDark?"#1E293B":"#F1F5F9"}}>
            <Feather name="rotate-ccw" size={14} color={tm}/><Text style={{fontSize: Math.round(12 * activeTextScale),color:tm}}>Reset Braden Q</Text>
          </TouchableOpacity>
          <Text style={{fontSize: Math.round(10 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center"}}>Ref: Curley et al., Nurs Res 2003</Text>
        </View>
      );

      // ── HUMPTY DUMPTY — FALLS RISK ────────────────────────────────────────
      case "humpty-dumpty": return (
        <View style={{gap:10}}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
            <Text style={{fontSize: Math.round(12 * activeTextScale),color:"#65A30D",fontWeight:"700"}}>Inpatient falls-risk assessment</Text>
            <StarButton isFav={isFav("tool-humpty-dumpty")} onToggle={()=>toggleFav({id:"tool-humpty-dumpty",type:"tool",label:"Humpty Dumpty — Falls Risk",color:"#65A30D"})} size={18} color="#65A30D"/>
          </View>
          <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,fontStyle:"italic"}}>Pick ONE criterion per parameter. Total 7–23: 7–11 = low risk, ≥12 = high risk.</Text>
          {HDFS_PARAMS.map((param,idx)=>(
            <View key={param.name}>
              <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:tp,marginBottom:6}}>{param.name} — selected: {hdfs[idx]??"—"}</Text>
              <View style={{gap:6,marginBottom:8}}>
                {param.options.map(o=>(
                  <TouchableOpacity key={o.label} onPress={()=>setHdfs(prev=>prev.map((v,j)=>j===idx?o.points:v))} style={{flexDirection:"row",alignItems:"center",gap:10,padding:10,borderRadius:10,borderWidth:1.5,backgroundColor:hdfs[idx]===o.points?"#65A30D20":isDark?"#0F1F2E":"#F8FAFC",borderColor:hdfs[idx]===o.points?"#65A30D":border}}>
                    <View style={{width:24,height:24,borderRadius:8,justifyContent:"center",alignItems:"center",backgroundColor:hdfs[idx]===o.points?"#65A30D":isDark?"#1D5243":"#E2E8F0"}}>
                      <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"800",color:hdfs[idx]===o.points?"#FFFFFF":tm}}>{o.points}</Text>
                    </View>
                    <Text style={{flex:1,fontSize: Math.round(13 * activeTextScale),color:isDark?"#CBD5E1":"#334155"}}>{o.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}
          {hdfsTotal!==null?(
          <View style={{backgroundColor:(hdfsHigh?"#DC2626":"#16A34A")+"15",borderColor:(hdfsHigh?"#DC2626":"#16A34A")+"40",borderWidth:1.5,borderRadius:12,padding:14,alignItems:"center"}}>
            <Text style={{fontSize: Math.round(22 * activeTextScale),fontWeight:"900",color:hdfsHigh?"#DC2626":"#16A34A"}}>Humpty Dumpty = {hdfsTotal} / 23</Text>
            <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"700",color:hdfsHigh?"#DC2626":"#16A34A",marginTop:4}}>{hdfsHigh?"⚠ HIGH RISK — score ≥12":"Low risk (7–11)"}</Text>
            <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm,marginTop:4,textAlign:"center"}}>{hdfsHigh?"Follow the high-risk falls protocol below":"Follow the low-risk standard protocol below"}</Text>
          </View>
          ):<Text style={{fontSize: Math.round(12.5 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center"}}>Score all 7 parameters — an unassessed child is not shown as low risk.</Text>}
          {hdfsTotal!==null&&!hdfsHigh&&(
            <View style={{backgroundColor:isDark?"#0F1F2E":"#F0FDF4",borderColor:"#65A30D40",borderWidth:1.5,borderRadius:12,padding:12,gap:6}}>
              <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"800",color:"#65A30D"}}>Low-risk standard protocol</Text>
              {HDFS_LOW_RISK.map(item=>(
                <View key={item} style={{flexDirection:"row",alignItems:"flex-start",gap:8}}>
                  <Feather name="check" size={13} color="#65A30D" style={{marginTop:2}}/>
                  <Text style={{flex:1,fontSize: Math.round(12.5 * activeTextScale),color:isDark?"#CBD5E1":"#334155"}}>{item}</Text>
                </View>
              ))}
            </View>
          )}
          {hdfsHigh&&(
            <View style={{backgroundColor:isDark?"#0F1F2E":"#FEF2F2",borderColor:"#DC262640",borderWidth:1.5,borderRadius:12,padding:12,gap:6}}>
              <Text style={{fontSize: Math.round(13 * activeTextScale),fontWeight:"800",color:"#DC2626"}}>High-risk protocol — low-risk measures PLUS:</Text>
              <Text style={{fontSize: Math.round(12 * activeTextScale),color:tm}}>Low-risk summary: bed low with brakes on, side rails up, call light in reach and family taught, non-skid footwear, room clear with nightlight on, teaching documented.</Text>
              {HDFS_HIGH_RISK.map(item=>(
                <View key={item} style={{flexDirection:"row",alignItems:"flex-start",gap:8}}>
                  <Feather name="check" size={13} color="#DC2626" style={{marginTop:2}}/>
                  <Text style={{flex:1,fontSize: Math.round(12.5 * activeTextScale),color:isDark?"#CBD5E1":"#334155"}}>{item}</Text>
                </View>
              ))}
            </View>
          )}
          <TouchableOpacity onPress={()=>setHdfs(HDFS_PARAMS.map(()=>null))} style={{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6,paddingVertical:10,borderRadius:10,backgroundColor:isDark?"#1E293B":"#F1F5F9"}}>
            <Feather name="rotate-ccw" size={14} color={tm}/><Text style={{fontSize: Math.round(12 * activeTextScale),color:tm}}>Reset Humpty Dumpty</Text>
          </TouchableOpacity>
          <Text style={{fontSize: Math.round(10 * activeTextScale),color:tm,fontStyle:"italic",textAlign:"center"}}>Ref: Hill-Rodriguez et al., J Spec Pediatr Nurs 2009 · Falls prevention — JCI AOP.02.00 (8th ed.)</Text>
        </View>
      );

      // ── VENTILATOR & ABG MANAGEMENT ───────────────────────────────────────
      case "ventilator": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
            <View>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:"#0D9488"}}>PALICC 2023 · Harriet Lane 24e</Text>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginTop:1}}>Hamilton C3 · Lung-Protective Ventilation</Text>
            </View>
            <StarButton isFav={isFav("tool-ventilator")} onToggle={()=>toggleFav({id:"tool-ventilator",type:"tool",label:"Ventilator & ABG",color:"#0D9488"})} size={18} color="#0D9488"/>
          </View>
          <VentilatorTool/>
        </View>
      );

      case "waveform-guide": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end",alignItems:"center"}}>
            <StarButton isFav={isFav("tool-waveform-guide")} onToggle={()=>toggleFav({id:"tool-waveform-guide",type:"tool",label:"Waveform Guide",color:"#2563EB"})} size={18} color="#2563EB"/>
          </View>
          <VentilatorTool initialTab="waveforms"/>
        </View>
      );

      case "study": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end",alignItems:"center"}}>
            <StarButton isFav={isFav("tool-study")} onToggle={()=>toggleFav({id:"tool-study",type:"tool",label:"Study & Learning",color:"#7C3AED"})} size={18} color="#7C3AED"/>
          </View>
          <StudyHub isDark={isDark}/>
        </View>
      );

      case "patient-safety": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end",alignItems:"center"}}>
            <StarButton isFav={isFav("tool-patient-safety")} onToggle={()=>toggleFav({id:"tool-patient-safety",type:"tool",label:"Patient Safety — JCI IPSG",color:"#059669"})} size={18} color="#059669"/>
          </View>
          <PatientSafetyHub isDark={isDark}/>
        </View>
      );

      case "lab-scan": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
            <View>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:"#0D9488"}}>Harriet Lane 24e · Nelson</Text>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginTop:1}}>Ranges for every age band · confirm-before-results safety step</Text>
            </View>
            <StarButton isFav={isFav("tool-lab-scan")} onToggle={()=>toggleFav({id:"tool-lab-scan",type:"tool",label:"Lab Scan — Report Reader",color:"#0D9488"})} size={18} color="#0D9488"/>
          </View>
          <LabScanTool isDark={isDark}/>
        </View>
      );

      case "ai-assistant": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
            <View>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:"#7C3AED"}}>Harriet Lane 24e · App data</Text>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginTop:1}}>Answers from the app's own data · dose verify by local calculation</Text>
            </View>
            <StarButton isFav={isFav("tool-ai-assistant")} onToggle={()=>toggleFav({id:"tool-ai-assistant",type:"tool",label:"PeadsCal Assistant",color:"#7C3AED"})} size={18} color="#7C3AED"/>
          </View>
          <AiAssistant isDark={isDark}/>
        </View>
      );

      case "dose-chart": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
            <View>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:"#0D9488"}}>Harriet Lane 24e · calculated by the app itself</Text>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginTop:1}}>Emergency drugs + common infusions on one sheet</Text>
            </View>
            <StarButton isFav={isFav("tool-dose-chart")} onToggle={()=>toggleFav({id:"tool-dose-chart",type:"tool",label:"Patient Dose Chart",color:"#0D9488"})} size={18} color="#0D9488"/>
          </View>
          <DoseChartTool isDark={isDark}/>
        </View>
      );

      case "quiz": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
            <View>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:"#7C3AED"}}>Formulary Practice</Text>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginTop:1}}>Questions from the app's data · the correct answer is always the exact data value</Text>
            </View>
            <StarButton isFav={isFav("tool-quiz")} onToggle={()=>toggleFav({id:"tool-quiz",type:"tool",label:"Quiz Mode",color:"#7C3AED"})} size={18} color="#7C3AED"/>
          </View>
          <QuizTool isDark={isDark}/>
        </View>
      );

      case "syringe-timer": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
            <View>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:"#0891B2"}}>Infusion Syringe</Text>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginTop:1}}>Remaining mL · time left · estimated finish time</Text>
            </View>
            <StarButton isFav={isFav("tool-syringe-timer")} onToggle={()=>toggleFav({id:"tool-syringe-timer",type:"tool",label:"Syringe Timer",color:"#0891B2"})} size={18} color="#0891B2"/>
          </View>
          <SyringeTimerTool isDark={isDark}/>
        </View>
      );

      case "vent-starter": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
            <View>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:"#2563EB"}}>Harriet Lane 24e · PALICC 2023</Text>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginTop:1}}>Starting settings only — then adjust to the blood gas</Text>
            </View>
            <StarButton isFav={isFav("tool-vent-starter")} onToggle={()=>toggleFav({id:"tool-vent-starter",type:"tool",label:"Vent Starter Card",color:"#2563EB"})} size={18} color="#2563EB"/>
          </View>
          <VentStarterTool isDark={isDark}/>
        </View>
      );

      case "vent-calc": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end",alignItems:"center"}}>
            <StarButton isFav={isFav("tool-vent-calc")} onToggle={()=>toggleFav({id:"tool-vent-calc",type:"tool",label:"Vent Calculations",color:"#2563EB"})} size={18} color="#2563EB"/>
          </View>
          <VentCalcTool isDark={isDark}/>
        </View>
      );

      case "ward-summary": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end",alignItems:"center"}}>
            <StarButton isFav={isFav("tool-ward-summary")} onToggle={()=>toggleFav({id:"tool-ward-summary",type:"tool",label:"Ward Handover Summary",color:"#059669"})} size={18} color="#059669"/>
          </View>
          <WardSummaryTool isDark={isDark}/>
        </View>
      );

      case "vial-check": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}>
            <View>
              <Text style={{fontSize: Math.round(12 * activeTextScale),fontWeight:"700",color:"#D97706"}}>Label Check · AI reading</Text>
              <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginTop:1}}>You confirm — compared against the formulary</Text>
            </View>
            <StarButton isFav={isFav("tool-vial-check")} onToggle={()=>toggleFav({id:"tool-vial-check",type:"tool",label:"Vial Photo Check",color:"#D97706"})} size={18} color="#D97706"/>
          </View>
          <VialCheckTool isDark={isDark}/>
        </View>
      );

      case "my-notes": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end",alignItems:"center"}}>
            <StarButton isFav={isFav("tool-my-notes")} onToggle={()=>toggleFav({id:"tool-my-notes",type:"tool",label:"My Notes",color:"#DB2777"})} size={18} color="#DB2777"/>
          </View>
          <MyNotesTool isDark={isDark}/>
        </View>
      );

      case "backup": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end",alignItems:"center"}}>
            <StarButton isFav={isFav("tool-backup")} onToggle={()=>toggleFav({id:"tool-backup",type:"tool",label:"Data Backup",color:"#64748B"})} size={18} color="#64748B"/>
          </View>
          <BackupTool isDark={isDark}/>
        </View>
      );

      case "library": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end",alignItems:"center"}}>
            <StarButton isFav={isFav("tool-library")} onToggle={()=>toggleFav({id:"tool-library",type:"tool",label:"My Library",color:"#64748B"})} size={18} color="#64748B"/>
          </View>
          <LibraryTool isDark={isDark}/>
        </View>
      );

      // ── PCICU / CARDIAC SURGERY BATCH ─────────────────────────────────────
      case "pcicu": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end",alignItems:"center"}}>
            <StarButton isFav={isFav("tool-pcicu")} onToggle={()=>toggleFav({id:"tool-pcicu",type:"tool",label:"PCICU · Cardiac Surgery",color:"#E53E3E"})} size={18} color="#E53E3E"/>
          </View>
          <PcicuHub isDark={isDark}/>
        </View>
      );

      case "lesion-pathways": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end",alignItems:"center"}}>
            <StarButton isFav={isFav("tool-lesion-pathways")} onToggle={()=>toggleFav({id:"tool-lesion-pathways",type:"tool",label:"Lesion Post-Op Pathways",color:"#E53E3E"})} size={18} color="#E53E3E"/>
          </View>
          <LesionPathways isDark={isDark} initialKey={lesion}/>
        </View>
      );

      case "handover": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end",alignItems:"center"}}>
            <StarButton isFav={isFav("tool-handover")} onToggle={()=>toggleFav({id:"tool-handover",type:"tool",label:"STICH Handover",color:"#0D9488"})} size={18} color="#0D9488"/>
          </View>
          <Handover isDark={isDark}/>
        </View>
      );

      case "jet": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end",alignItems:"center"}}>
            <StarButton isFav={isFav("tool-jet")} onToggle={()=>toggleFav({id:"tool-jet",type:"tool",label:"JET Protocol",color:"#DC2626"})} size={18} color="#DC2626"/>
          </View>
          <JetCard isDark={isDark}/>
        </View>
      );

      case "lcos": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end",alignItems:"center"}}>
            <StarButton isFav={isFav("tool-lcos")} onToggle={()=>toggleFav({id:"tool-lcos",type:"tool",label:"Low Cardiac Output (LCOS)",color:"#EA580C"})} size={18} color="#EA580C"/>
          </View>
          <LCOSCard isDark={isDark}/>
        </View>
      );

      case "postop-htn": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end",alignItems:"center"}}>
            <StarButton isFav={isFav("tool-postop-htn")} onToggle={()=>toggleFav({id:"tool-postop-htn",type:"tool",label:"Post-Op Hypertension",color:"#B45309"})} size={18} color="#B45309"/>
          </View>
          <PostOpHTNCard isDark={isDark}/>
        </View>
      );

      case "pht-crisis": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end",alignItems:"center"}}>
            <StarButton isFav={isFav("tool-pht-crisis")} onToggle={()=>toggleFav({id:"tool-pht-crisis",type:"tool",label:"Pulmonary Hypertension Crisis",color:"#7C3AED"})} size={18} color="#7C3AED"/>
          </View>
          <PHTCard isDark={isDark}/>
        </View>
      );

      case "pacing": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end",alignItems:"center"}}>
            <StarButton isFav={isFav("tool-pacing")} onToggle={()=>toggleFav({id:"tool-pacing",type:"tool",label:"Epicardial Pacing Helper",color:"#0369A1"})} size={18} color="#0369A1"/>
          </View>
          <PacingHelper isDark={isDark}/>
        </View>
      );

      case "drain-tracker": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end",alignItems:"center"}}>
            <StarButton isFav={isFav("tool-drain-tracker")} onToggle={()=>toggleFav({id:"tool-drain-tracker",type:"tool",label:"Chest Drain Tracker",color:"#0369A1"})} size={18} color="#0369A1"/>
          </View>
          <DrainTracker isDark={isDark}/>
        </View>
      );

      case "open-chest": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end",alignItems:"center"}}>
            <StarButton isFav={isFav("tool-open-chest")} onToggle={()=>toggleFav({id:"tool-open-chest",type:"tool",label:"Open Chest & Closure",color:"#B91C1C"})} size={18} color="#B91C1C"/>
          </View>
          <OpenChest isDark={isDark}/>
        </View>
      );

      case "blood-products": return (
        <View style={{gap:12}}>
          <View style={{flexDirection:"row",justifyContent:"flex-end",alignItems:"center"}}>
            <StarButton isFav={isFav("tool-blood-products")} onToggle={()=>toggleFav({id:"tool-blood-products",type:"tool",label:"Post-Bypass Blood Products",color:"#B91C1C"})} size={18} color="#B91C1C"/>
          </View>
          <BloodProducts isDark={isDark}/>
        </View>
      );

      default: return <Text style={{color:tm,padding:20}}>Tool not found.</Text>;
    }
  }

  return (
    <SafeAreaView style={{flex:1,backgroundColor:bg}} edges={["top","bottom"]}>
      {/* Header */}
      <View style={{flexDirection:"row",alignItems:"center",gap:12,paddingHorizontal:16,paddingVertical:14,backgroundColor:card,borderBottomWidth:1,borderBottomColor:border,...Platform.select({ios:{shadowColor:"#000",shadowOffset:{width:0,height:2},shadowOpacity:0.06,shadowRadius:8},android:{elevation:3}})}}>
        <TouchableOpacity onPress={()=>goBack(router)} style={{width:38,height:38,borderRadius:19,alignItems:"center",justifyContent:"center",backgroundColor:isDark?"#1D5243":"#F0F4F8"}}>
          <Feather name="arrow-left" size={20} color={isDark?"#83ACA1":C.tint}/>
        </TouchableOpacity>
        <View style={{width:36,height:36,borderRadius:10,backgroundColor:meta.color+"1A",alignItems:"center",justifyContent:"center"}}>
          <Feather name={meta.icon as any} size={18} color={meta.color}/>
        </View>
        <View style={{flex:1,minWidth:0}}>
          <Text style={{fontSize: Math.round(17 * activeTextScale),fontWeight:"800",color:tp,letterSpacing:-0.3}} numberOfLines={2}>{meta.title}</Text>
          <Text style={{fontSize: Math.round(11 * activeTextScale),color:tm,marginTop:1}} numberOfLines={2}>{meta.subtitle}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{padding:16,paddingBottom:60}} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {renderContent()}
        {/* The Assistant screen is chat + input only (user's order,
            9 Dec 2026) — the branding footer card is omitted there.
            Branding/attribution stays on every other tool screen. */}
        {id !== "ai-assistant" ? <ProfessionalFooter/> : null}
      </ScrollView>
    </SafeAreaView>
  );
}
