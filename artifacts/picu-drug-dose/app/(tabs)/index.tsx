import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Colors, { DarkTheme, LightTheme, Radius, SemanticColors } from "@/constants/colors";
import { CATEGORIES, DRUGS } from "@/constants/allDrugs";
import { INFUSION_DRUGS } from "@/constants/infusions";
import { LAB_PANELS } from "@/constants/labRanges";
import { PEARLS } from "@/constants/pearls";
import { CLINICAL_TOPICS, JCI_CHAPTER_TOPICS, JCI_TOPICS, STUDY_TOPICS } from "@/constants/studyTopics";
import { APP_VERSION } from "@/lib/appInfo";
import { dueCardIds } from "@/lib/flashcardReview";
import { loadReviewMap } from "@/lib/studyStore";
import { ShareAppCard } from "@/components/ShareAppCard";
import { useDrawer } from "@/context/DrawerContext";
import { useTheme } from "@/context/ThemeContext";
import { usePreferences } from "@/context/PreferencesContext";
import { useWeight } from "@/context/WeightContext";
import { useHistory } from "@/context/HistoryContext";
import { OfflineBanner } from "@/components/OfflineBanner";
import { WhatsNewCard } from "@/components/WhatsNewCard";
import { PearlCard } from "@/components/PearlCard";
import { usePatientSummary } from "@/components/PatientStrip";
import { matchesDrugQuery } from "@/lib/search";
import { isHighAlertDrug } from "@/lib/highAlert";
import { CONDITION_GROUPS, conditionForQuery } from "@/lib/indications";
import { LESIONS } from "@/constants/lesionPathways";
import { AI_PHOTO_FEATURES_ENABLED, LAB_TOOL_TITLE } from "@/constants/features";
import { ANTIDOTE_OPTIONS } from "./toxicology";

// ── Search index for Tools ────────────────────────────────────────────────────
const SEARCH_TOOLS = [
  { key: "ventilator",            title: "Ventilator & ABG Reference",     subtitle: "Vt · PEEP · Pplat · Driving Pressure · PARDS & Asthma",   icon: "wind",       color: "#14B8A6", kw: "vent ventilator respiratory abg blood gas hfov peep airway machine settings" },
  { key: "lab-scan",              title: LAB_TOOL_TITLE,       subtitle: AI_PHOTO_FEATURES_ENABLED ? "Report photo scan · values confirm · flags · X-Ray check" : "Typed values · ranges by age · flags · X-Ray check", icon: "file-text",  color: "#0D9488", kw: "lab ranges report abg vbg cbc lft rft electrolytes coagulation dic troponin culture csf tdm xray x-ray interpretation values" },
  { key: "gir",                   title: "GIR Calculator",                  subtitle: "Glucose Infusion Rate · mg/kg/min · Neonates",          icon: "droplet",    color: "#14B8A6", kw: "glucose infusion rate dextrose tpn sugar neonatal gir" },
  { key: "fluids",                title: "IV Fluids & Dehydration",         subtitle: "Holliday-Segar · Maintenance · Deficit · DKA",          icon: "droplet",    color: "#14B8A6", kw: "maintenance holliday segar dehydration bolus dka fluid fluids" },
  { key: "electrolytes",          title: "Electrolyte Correction — K⁺",     subtitle: "K⁺ & Na⁺ correction — protocol section",     icon: "zap",        color: "#0D9488", kw: "potassium sodium correction electrolyte k+ na+" },
  { key: "growth",                title: "Growth Charts — Weight-for-Age",   subtitle: "Approximate weight-for-age guide · not WHO LMS z-scores",         icon: "bar-chart-2",color: "#0D9488", kw: "who zscore z-score weight age nutrition ftt growth chart" },
  { key: "dose-check",            title: "Dose Double-Check",               subtitle: "Verify a prepared dose · range check",       icon: "check-circle",color: "#059669", kw: "double check verify dose check galti cross check confirm" },
  { key: "phoenix-sepsis",        title: "Phoenix Sepsis Score 2024",       subtitle: "Respiratory · Cardiovascular · Coagulation · Neuro",    icon: "activity",   color: "#7C3AED", kw: "sepsis septic shock phoenix sofa infection score" },
  { key: "big-score",             title: "BIG Score — Pediatric Trauma",    subtitle: "Base Deficit · INR · GCS · Mortality prediction",       icon: "trending-up",color: "#DC2626", kw: "trauma big mortality base deficit inr score" },
  { key: "streptokinase-empyema", title: "Streptokinase — Empyema (Local Protocol)",subtitle: "Intrapleural fibrinolysis · Local/unit protocol, not published reference · 3-day",      icon: "shield",     color: "#0D9488", kw: "empyema fibrinolysis chest drain pleural streptokinase" },
  { key: "bundles",               title: "PICU Care Bundles",               subtitle: "FASTHUG · VAP · CLABSI · CAUTI daily checklists",       icon: "check-square",color: "#7C3AED", kw: "fasthug vap clabsi cauti bundle checklist care bundles" },
  { key: "pews",                  title: "PEWS Score",                      subtitle: "Pediatric Early Warning Score · Rapid Response trigger", icon: "activity",  color: "#FF4C60", kw: "early warning pews rapid response deterioration score" },
  { key: "gcs",                   title: "Pediatric GCS (pGCS)",            subtitle: "Modified GCS for children & infants",                   icon: "activity",   color: "#16A34A", kw: "glasgow coma gcs neuro consciousness score" },
  { key: "scores",                title: "Advanced ICU Scores",             subtitle: "FOUR Score · OSI · SIPA · WAT-1 withdrawal scale",      icon: "activity",   color: "#FF4C60", kw: "four osi sipa wat withdrawal scores shock index oxygenation" },
  { key: "apgar",                 title: "APGAR Score (1 & 5 min)",         subtitle: "Neonatal — Appearance · Pulse · Grimace · Activity",    icon: "heart",      color: "#EC4899", kw: "apgar newborn neonatal delivery baby score" },
  { key: "pain-sedation",         title: "Pain & Sedation Scores",          subtitle: "FLACC · COMFORT-B · SAS (Riker) — bedside nursing scores", icon: "smile",   color: "#D97706", kw: "sas riker flacc comfort pain sedation dard agitation wong baker faces nursing" },
  { key: "vis",                   title: "VIS / Cardiac & Haemodynamic",    subtitle: "Vasoactive-Inotropic Score · BP Percentile",            icon: "heart",      color: "#E53E3E", kw: "vasoactive inotropic vis bp blood pressure vitals haemodynamic" },
  { key: "renal",                 title: "Renal & Hepatic Adjustments",     subtitle: "Schwartz eGFR · Drug dose adjustments by organ fn",     icon: "shield",     color: "#DC2626", kw: "renal hepatic kidney liver egfr schwartz gfr dose adjustment" },
  { key: "fluid-balance",         title: "Fluid Balance — I/O Chart",       subtitle: "Intake & output chart · Urine mL/kg/hr · Saved on device", icon: "clipboard", color: "#0D9488", kw: "fluid balance intake output io chart urine charting" },
  { key: "pcicu",                 title: "PCICU · Cardiac Surgery Hub",     subtitle: "Post-op cardiac surgery — all cardiac tools in one place",  icon: "heart",      color: "#E53E3E", kw: "pcicu cardiac surgery postop post-op hub heart operation" },
  { key: "lesion-pathways",       title: "Lesion Post-Op Pathways",        subtitle: `${LESIONS.length} operations · SpO2 targets · post-op care by lesion`,   icon: "heart",      color: "#E53E3E", kw: "lesion pathway pda bt shunt mbts tof glenn fontan tcpc arterial switch vsd asd cavsd coarctation tapvc truncus ross arch spo2 target" },
  { key: "handover",              title: "STICH Handover",                  subtitle: "Theatre → ICU handover · S.T.I.C.H. protocol",            icon: "repeat",     color: "#0D9488", kw: "stich handover theatre transfer shift report postop arrival" },
  { key: "jet",                   title: "JET Protocol",                    subtitle: "Junctional ectopic tachycardia · post-op arrhythmia",     icon: "activity",   color: "#DC2626", kw: "jet junctional ectopic tachycardia arrhythmia cooling postop" },
  { key: "lcos",                  title: "Low Cardiac Output (LCOS)",       subtitle: "CO = HR × SV · recognise low output · first steps",       icon: "trending-down", color: "#EA580C", kw: "lcos low cardiac output lactate perfusion tamponade inotrope" },
  { key: "postop-htn",            title: "Post-Op Hypertension",            subtitle: "BP limits · esmolol & SNP titration · centile table",    icon: "trending-up",color: "#B45309", kw: "hypertension blood pressure esmolol nitroprusside snp postop coarctation centile" },
  { key: "pht-crisis",            title: "Pulmonary Hypertension Crisis",   subtitle: "PHT crisis signs · fentanyl · 100% O2 hand ventilation",  icon: "wind",       color: "#7C3AED", kw: "pulmonary hypertension pht crisis sildenafil nitric oxide" },
  { key: "pacing",                title: "Epicardial Pacing Helper",        subtitle: "Modes DDD · VVI · AAI · hourly record · thresholds",     icon: "zap",        color: "#0369A1", kw: "pacing pacemaker epicardial ddd vvi aai threshold wires heart block" },
  { key: "drain-tracker",         title: "Chest Drain Tracker",             subtitle: "Drain losses mL/kg · tamponade · removal analgesia",     icon: "clipboard",  color: "#0369A1", kw: "chest drain tracker drainage bleeding tamponade mediastinal pleural removal analgesia" },
  { key: "open-chest",            title: "Open Chest & Closure",            subtitle: "Open-chest care · delayed sternal closure checklist",    icon: "unlock",     color: "#B91C1C", kw: "open chest delayed sternal closure reopen resternotomy silastic" },
  { key: "blood-products",        title: "Post-Bypass Blood Products",      subtitle: "PRBC · FFP · platelets · cryoprecipitate by weight",      icon: "droplet",    color: "#B91C1C", kw: "blood products transfusion prbc ffp platelets cryoprecipitate bypass crossmatch" },
];

// `section` is the Calcs tab's section key — results deep-link straight to
// that section (calcs.tsx reads ?section= and opens it).
const SEARCH_PROTOCOLS = [
  { key: "abg",            section: "abg",    title: "ABG Analyzer",                 subtitle: "Calcs · Acid-base · Winter's · Anion gap",            icon: "activity",   color: "#B45309", kw: "abg arterial blood gas acid base winter anion gap ph paco2" },
  { key: "osmo",           section: "osmo",   title: "Osmotherapy — Raised ICP",     subtitle: "Calcs · Mannitol · 3% Hypertonic Saline",             icon: "zap",        color: "#B45309", kw: "mannitol hypertonic saline osmotherapy icp raised intracranial 3%" },
  { key: "airway",         section: "airway", title: "Airway & Lines Sizes",         subtitle: "Calcs · ETT · CVL · UVC/UAC sizes by weight/age",     icon: "wind",       color: "#B45309", kw: "ett tube line cvl uvc uac airway sizes" },
  { key: "transfusion",    section: "tran",   title: "Pediatric Transfusion",        subtitle: "Calcs · PRBC · Platelets · FFP · Cryoprecipitate",    icon: "droplet",    color: "#B45309", kw: "transfusion blood prbc platelet ffp cryoprecipitate crossmatch" },
  { key: "status-epi",     section: "seiz",   title: "Status Epilepticus Protocol",  subtitle: "Calcs · Step-wise anti-seizure protocol",             icon: "zap",        color: "#B45309", kw: "status epilepticus seizure convulsion epilepsy fits daura protocol" },
  { key: "tet-pge1",       section: "card",   title: "Tet Spells & PGE1",            subtitle: "Calcs · Hypercyanotic spells · Prostaglandin",        icon: "heart",      color: "#B45309", kw: "tet spell tof cyanotic prostaglandin pge1 alprostadil hypercyanotic" },
  { key: "burns",          section: "burns",  title: "Burns — Parkland Formula",     subtitle: "Calcs · 4 mL × kg × %TBSA · fluid resuscitation",     icon: "thermometer",color: "#B45309", kw: "burn parkland tbsa jalna fluids resuscitation" },
  { key: "bloods",         section: "bloods", title: "Bloods & Lytes Reference",     subtitle: "Calcs · Normal values · electrolytes reference",      icon: "clipboard",  color: "#B45309", kw: "blood values reference normal ranges labs electrolytes" },
  { key: "elec-calc",      section: "elec",   title: "Electrolyte Correction — Calcs", subtitle: "Calcs · K⁺ deficit · Na⁺ correction calculator",    icon: "zap",        color: "#B45309", kw: "electrolyte correction calculator potassium sodium deficit k+ na+ hypokalemia hyponatremia" },
];

// Full tab screens (not /tool/[id] routes) that global search must reach —
// toxin and antidote names land on the Toxicology tab.
const SEARCH_SCREENS = [
  { key: "toxicology", title: "Toxicology & Antidotes", subtitle: `${ANTIDOTE_OPTIONS.length} antidotes · Weight-based dosing · Every entry referenced`, icon: "shield", color: "#991B1B", routePath: "/(tabs)/toxicology", kw: "toxicology antidote antidotes poisoning overdose toxin poison paracetamol acetaminophen opioid opioids naloxone narcan benzodiazepine flumazenil anticholinergic physostigmine organophosphate atropine pralidoxime 2-pam calcium channel blocker beta blocker glucagon high-dose insulin hdie tca tricyclic bicarbonate local anesthetic intralipid lipid emulsion cyanide hydroxocobalamin thiosulfate nitrite digoxin digifab fab methanol ethylene glycol fomepizole ethanol leucovorin methotrexate iron deferoxamine lead edta dimercaprol bal succimer dmsa penicillamine isoniazid inh pyridoxine methemoglobinemia methaemoglobinaemia methylene blue sulfonylurea octreotide serotonin syndrome cyproheptadine valproate carnitine malignant hyperthermia dantrolene nms bromocriptine warfarin vitamin k heparin protamine thiamine snakebite snake venom antivenom asv scorpion prazosin botulism botulinum babybig charcoal" },
];

const EMERGENCY_TERMS = ["emergency", "resus", "cpr", "code", "cardiac", "arrest", "pals", "acls", "defib", "adrenaline", "epinephrine"];

// ── Quick-access strip (P11): everyday PICU drugs, one tap from home ────────
const QUICK_DRUG_IDS = [
  "epinephrine",
  "norepinephrine",
  "dopamine",
  "dobutamine",
  "milrinone",
  "fentanyl",
  "morphine",
  "midazolam",
  "ketamine-analgesic",
  "dexmedetomidine",
  "propofol",
  "rocuronium",
  "amiodarone",
  "adenosine",
  "atropine",
  "furosemide",
  "salbutamol",
];

interface SearchResult {
  id: string;
  label: string;
  sublabel: string;
  color: string;
  icon: string;
  module: string;
  moduleColor: string;
  routePath: string;
  routeParams?: Record<string, string>;
}

interface SearchSection {
  title: string;
  items: SearchResult[];
}

// ── Section header — small icon tile + label, one rhythm everywhere ─────────
// The icon tile carries the section's semantic colour (SemanticColors), so
// a red header always means Emergency, purple always means Study/Assistant…
function SectionHeader({ icon, label, isDark, color = SemanticColors.drugs }: { icon: string; label: string; isDark: boolean; color?: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }}>
      <View
        style={{
          width: 24, height: 24, borderRadius: 8,
          backgroundColor: color + "22",
          alignItems: "center", justifyContent: "center",
        }}
      >
        <Feather name={icon as any} size={13} color={color} />
      </View>
      <Text
        style={{
          fontSize: 12,
          fontFamily: "Inter_700Bold",
          color: isDark ? "#83ACA1" : "#4A5568",
          letterSpacing: 0.8,
        }}
      >
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

// ── Stat tile — reference-dashboard style: colour icon, big number, label ──
// Rendered in a 2×2 grid (flexBasis ~48%) so labels keep room to wrap at
// the large / extra-large font scales instead of truncating.
function StatTile({ icon, value, label, color, isDark, textScale, onPress }: { icon: string; value: number; label: string; color: string; isDark: boolean; textScale: number; onPress?: () => void }) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      style={{
        flexGrow: 1, flexBasis: "46%", minWidth: 0, alignItems: "center", gap: 4,
        backgroundColor: isDark ? "#0B352B" : "#FFFFFF",
        borderWidth: 1, borderColor: isDark ? "#1D5243" : "#E2EFF6",
        borderRadius: Radius.lg, paddingVertical: 12, paddingHorizontal: 8,
      }}
    >
      <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: color + "1E", alignItems: "center", justifyContent: "center" }}>
        <Feather name={icon as any} size={17} color={color} />
      </View>
      <Text style={{ fontSize: Math.round(19 * textScale), fontFamily: "Inter_700Bold", color: isDark ? "#FFFFFF" : "#0D1B2A", lineHeight: Math.round(22 * textScale) }}>
        {value}
      </Text>
      <Text style={{ fontSize: Math.round(10.5 * textScale), lineHeight: Math.round(13 * textScale), fontFamily: "Inter_600SemiBold", color: isDark ? "#83ACA1" : "#64748B", textAlign: "center" }} numberOfLines={2}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

// ── Quick action — big glove-friendly target (min height 76) ───────────────
function QuickAction({ icon, label, sub, color, isDark, textScale, onPress }: { icon: string; label: string; sub: string; color: string; isDark: boolean; textScale: number; onPress: () => void }) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={{
        flex: 1, minWidth: 0, minHeight: 84, flexDirection: "row", alignItems: "center", gap: 8,
        backgroundColor: isDark ? "#0B352B" : "#FFFFFF",
        borderWidth: 1.5, borderColor: color + "55",
        borderRadius: Radius.lg, paddingVertical: 12, paddingHorizontal: 10,
      }}
    >
      <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: color + "1E", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <Feather name={icon as any} size={21} color={color} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontSize: Math.round(13.5 * textScale), lineHeight: Math.round(17 * textScale), fontFamily: "Inter_700Bold", color: isDark ? "#FFFFFF" : "#0D1B2A" }} numberOfLines={2}>
          {label}
        </Text>
        <Text style={{ fontSize: Math.round(10.5 * textScale), lineHeight: Math.round(14 * textScale), color: isDark ? "#83ACA1" : "#64748B", marginTop: 1 }} numberOfLines={2}>
          {sub}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

// ── Flashcard ids — the SAME id scheme StudyHub builds its deck with ───────
// (components/study/StudyHub.tsx `buildFlashcards`, over the same source
// arrays). StudyHub does not export its builder, so the ids are rebuilt
// here from the identical sources and fed to the existing review store
// (lib/studyStore.loadReviewMap + lib/flashcardReview.dueCardIds) — no new
// storage, no new pipeline. Verified: 109 ids, all unique.
const FLASHCARD_IDS: string[] = (() => {
  const ids: string[] = [];
  for (const t of STUDY_TOPICS) {
    ids.push(`lesion:${t.id}:spo2`);
    if (t.keyPoints.length > 0) ids.push(`lesion:${t.id}:key`);
  }
  for (const t of JCI_TOPICS) t.flashcards.forEach((_fc, i) => ids.push(`jci:${t.id}:${i}`));
  for (const t of JCI_CHAPTER_TOPICS) t.flashcards.forEach((_fc, i) => ids.push(`chapter:${t.id}:${i}`));
  for (const t of CLINICAL_TOPICS) {
    if (t.keyPoints.length > 0) ids.push(`clinical:${t.id}:key`);
  }
  PEARLS.forEach((_pearl, i) => ids.push(`pearl:${i}`));
  return ids;
})();

// ─────────────────────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { isDark, toggleDark } = useTheme();
  const { textScale } = usePreferences();
  const { openDrawer } = useDrawer();
  const { entries: historyEntries } = useHistory();
  const { profiles, activeProfileId, switchProfile, weight: currentWeightKg } = useWeight();
  const patient = usePatientSummary();
  const colors = Colors.light;

  // ── Recently used drugs (extra batch): from calculation history,
  // deduped by drug, most recent first, max 10 chips.
  const recentDrugs = useMemo(() => {
    const seen = new Set<string>();
    const out: (typeof DRUGS)[number][] = [];
    for (const e of historyEntries) {
      if (seen.has(e.drugId)) continue;
      const d = DRUGS.find((x) => x.id === e.drugId);
      if (!d) continue;
      seen.add(e.drugId);
      out.push(d);
      if (out.length >= 10) break;
    }
    return out;
  }, [historyEntries]);

  const [searchQuery, setSearchQuery] = useState("");
  const inputRef = useRef<TextInput>(null);

  // ── Flashcards due today — read-only from the existing review store ──
  // Reloaded on every focus so the number stays true after the user rates
  // cards in the Study hub and comes back.
  const [dueCount, setDueCount] = useState<number | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void loadReviewMap().then((map) => {
        if (alive) setDueCount(dueCardIds(FLASHCARD_IDS, map, Date.now()).length);
      });
      return () => { alive = false; };
    }, [])
  );
  // At the large / extra-large font scales the two-across dashboard rows
  // stack full-width so no label can clip.
  const stackRows = textScale > 1.2;
  const activeProfile = profiles.find((p) => p.id === activeProfileId) ?? null;
  const latestProfile = profiles.length > 0 ? profiles[profiles.length - 1] : null;

  const bg         = isDark ? "#06231D" : "#F0F9FF";
  const card       = isDark ? "#0B352B" : "#FFFFFF";
  const border     = isDark ? "#1D5243" : "#E2EFF6";
  const tp         = isDark ? "#FFFFFF" : "#0D1B2A";
  const tm         = isDark ? "#83ACA1" : "#64748B";
  const searchBg   = isDark ? "#08362B" : "#FFFFFF";
  const searchBdr  = isDark ? "#1D5243" : "rgba(255,255,255,0.65)";
  // Header sits on the brand gradient in BOTH themes — text flips to white
  // on the light theme's teal band.
  const headerTitleColor = isDark ? tp : "#FFFFFF";
  const headerSubColor   = isDark ? tm : "#CFF7EE";
  const headerBtnBg      = isDark ? "#08362B" : "rgba(255,255,255,0.18)";
  const headerBtnIcon    = isDark ? "#83ACA1" : "#FFFFFF";
  const brandGradient    = isDark ? DarkTheme.brandGradient : LightTheme.brandGradient;

  const q = searchQuery.trim().toLowerCase();
  const showResults = q.length >= 1;
  const activeCondition = conditionForQuery(searchQuery);

  // ── Mega search across ALL modules ──────────────────────────────────
  // One grouped result list: Emergency · Drugs · Infusions · Tools ·
  // Pathways (the 19 lesions, deep-linked into the pathway tool) ·
  // Calculators (Calcs tab sections, deep-linked via ?section=). The
  // filters run over the module-level datasets (drugs, tools,
  // lesions) — cheap per keystroke, no per-render indexing.
  const sections = useMemo((): SearchSection[] => {
    if (q.length < 1) return [];
    const groups: SearchSection[] = [];
    const pushGroup = (title: string, items: SearchResult[]) => {
      if (items.length > 0) groups.push({ title, items });
    };

    // Emergency — keyword match
    const isEmergencyQuery = EMERGENCY_TERMS.some((t) => t.startsWith(q) || q.startsWith(t.slice(0, 3)));
    if (isEmergencyQuery) {
      pushGroup("Emergency", [{
        id: "_emergency",
        label: "EMERGENCY / RESUSCITATION",
        sublabel: "Code Blue · PALS · Rapid reference",
        color: "#DC2626",
        icon: "alert-triangle",
        module: "Emergency",
        moduleColor: "#DC2626",
        routePath: "/(tabs)/emergency",
      }]);
    }

    // Drugs — smart name match (aliases + typos), then condition-group
    // match (query names a condition: seizure, shock, anaphylaxis…),
    // then plain indication-substring match.
    const drugNameHits   = DRUGS.filter((d) =>
      matchesDrugQuery([d.name, d.genericName ?? ""], q)
    );
    const drugNameHitIds = new Set(drugNameHits.map((d) => d.id));
    const condGroup      = conditionForQuery(q);
    const drugCondHits   = condGroup
      ? DRUGS.filter((d) => !drugNameHitIds.has(d.id) && condGroup.drugIds.includes(d.id))
      : [];
    const drugCondHitIds = new Set(drugCondHits.map((d) => d.id));
    const drugIndHits    = DRUGS.filter(
      (d) =>
        !drugNameHitIds.has(d.id) &&
        !drugCondHitIds.has(d.id) &&
        d.indications.some((i) => i.toLowerCase().includes(q))
    );
    pushGroup("Drugs", [...drugNameHits, ...drugCondHits, ...drugIndHits].slice(0, 10).map((d) => {
      const cat = CATEGORIES[d.category];
      return {
        id: "d-" + d.id,
        label: d.name,
        sublabel:
          cat.label +
          (drugCondHitIds.has(d.id) && condGroup ? " · for " + condGroup.label : "") +
          (isHighAlertDrug(d) ? " · ⚠ High Alert" : ""),
        color: cat.color,
        icon: cat.icon,
        module: "Calculator",
        moduleColor: "#0D9488",
        routePath: "/drug/[id]",
        routeParams: { id: d.id },
      };
    }));

    // Infusions — smart name match first, then indication/category
    const infNameHits  = INFUSION_DRUGS.filter((d) => matchesDrugQuery([d.name], q));
    const infNameHitIds = new Set(infNameHits.map((d) => d.id));
    const infOtherHits = INFUSION_DRUGS.filter(
      (d) =>
        !infNameHitIds.has(d.id) &&
        (d.indication.toLowerCase().includes(q) || d.category.toLowerCase().includes(q))
    );
    pushGroup("Infusions", [...infNameHits, ...infOtherHits].slice(0, 5).map((d) => ({
      id: "i-" + d.id,
      label: d.name,
      sublabel: "Infusion · " + d.category,
      color: d.color,
      icon: "activity",
      module: "Infusion",
      moduleColor: "#7C3AED",
      routePath: "/infusion/[id]",
      routeParams: { id: d.id },
    })));

    // Tools — every /tool/[id] route (SEARCH_TOOLS mirrors TOOL_META,
    // including all 11 PCICU cardiac tools), plus full tab screens
    // (SEARCH_SCREENS, e.g. Toxicology) in the same group.
    const toolHits: SearchResult[] = SEARCH_TOOLS.filter(
      (t) => t.title.toLowerCase().includes(q) || t.subtitle.toLowerCase().includes(q) || (t.kw ?? "").includes(q)
    )
      .slice(0, 6)
      .map((t) => ({
        id: "tool-" + t.key,
        label: t.title,
        sublabel: t.subtitle,
        color: t.color,
        icon: t.icon,
        module: "Tools",
        moduleColor: "#16A34A",
        routePath: "/tool/[id]",
        routeParams: { id: t.key },
      }));
    const screenHits: SearchResult[] = SEARCH_SCREENS.filter(
      (t) => t.title.toLowerCase().includes(q) || t.subtitle.toLowerCase().includes(q) || (t.kw ?? "").includes(q)
    ).map((t) => ({
      id: "screen-" + t.key,
      label: t.title,
      sublabel: t.subtitle,
      color: t.color,
      icon: t.icon,
      module: "Tools",
      moduleColor: "#16A34A",
      routePath: t.routePath,
    }));
    pushGroup("Tools", [...screenHits, ...toolHits]);

    // Pathways — the 19 lesion post-op pathways by name; tapping opens the
    // Lesion Pathways tool deep-linked to that operation.
    const lesionHits = LESIONS.filter((l) => {
      const hay = (l.name + " " + l.short + " " + l.key).toLowerCase();
      return hay.includes(q) || q.split(" ").every((tok) => tok.length > 0 && hay.includes(tok));
    }).slice(0, 5);
    pushGroup("Pathways", lesionHits.map((l) => ({
      id: "lesion-" + l.key,
      label: l.name,
      sublabel: "Post-op pathway · SpO2 " + l.spo2,
      color: l.accent,
      icon: "heart",
      module: "Pathway",
      moduleColor: "#E53E3E",
      routePath: "/tool/[id]",
      routeParams: { id: "lesion-pathways", lesion: l.key },
    })));

    // Calculators — Calcs tab sections, deep-linked via ?section=
    pushGroup("Calculators", SEARCH_PROTOCOLS.filter(
      (t) => t.title.toLowerCase().includes(q) || t.subtitle.toLowerCase().includes(q) || (t.kw ?? "").includes(q)
    )
      .slice(0, 4)
      .map((t) => ({
        id: "proto-" + t.key,
        label: t.title,
        sublabel: t.subtitle,
        color: t.color,
        icon: t.icon,
        module: "Calcs",
        moduleColor: "#D97706",
        routePath: "/(tabs)/calcs",
        routeParams: { section: t.section },
      })));

    return groups;
  }, [q]);

  const resultCount = sections.reduce((n, s) => n + s.items.length, 0);


  function handleResultPress(r: SearchResult) {
    setSearchQuery("");
    Keyboard.dismiss();
    setTimeout(() => {
      if (r.routeParams) {
        router.push({ pathname: r.routePath as any, params: r.routeParams });
      } else {
        router.push(r.routePath as any);
      }
    }, 60);
  }

  function clearSearch() {
    setSearchQuery("");
    inputRef.current?.blur();
  }

  // ─────────────────────────────────────────────────────────────────────
  return (
    <View style={[styles.container, { backgroundColor: bg }]}>

      {/* ── Header ── */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + 10,
            borderBottomColor: isDark ? border : "rgba(0,0,0,0.10)",
            overflow: "hidden",
          },
        ]}
      >
        {/* Brand gradient band — the app's visual signature */}
        <LinearGradient
          colors={brandGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        <View style={styles.headerTop}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Open menu"
            onPress={openDrawer}
            style={[styles.iconBtn, { backgroundColor: headerBtnBg }]}
            activeOpacity={0.7}
          >
            <Feather name="menu" size={21} color={headerBtnIcon} />
          </TouchableOpacity>

          <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: isDark ? "#0D9488" : "rgba(255,255,255,0.22)", borderWidth: isDark ? 0 : 1, borderColor: "rgba(255,255,255,0.30)", alignItems: "center", justifyContent: "center", marginRight: 10 }}>
            <Feather name="activity" size={24} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.headerTitle, { color: headerTitleColor, fontSize: Math.round(22 * textScale) }]} numberOfLines={1}>
              PeadsCal
            </Text>
            <Text style={[styles.headerSub, { color: headerSubColor }]}>
              Pediatric Clinical Suite
            </Text>
          </View>

          <TouchableOpacity
            onPress={toggleDark}
            style={[styles.iconBtn, { backgroundColor: headerBtnBg }]}
            activeOpacity={0.7}
          >
            <Feather
              name={isDark ? "sun" : "moon"}
              size={17}
              color={isDark ? "#FFD700" : "#FFFFFF"}
            />
          </TouchableOpacity>
        </View>

        {/* ── Search bar ── */}
        <View
          style={[
            styles.searchBar,
            { backgroundColor: searchBg, borderColor: searchBdr },
          ]}
        >
          <Feather name="search" size={20} color={colors.tint} style={{ marginRight: 9 }} />
          <TextInput
            ref={inputRef}
            style={[styles.searchInput, { color: tp }]}
            placeholder="Search drugs, tools, pathways…"
            placeholderTextColor={isDark ? "#83ACA1" : "#5B6B7C"}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
            clearButtonMode="never"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={clearSearch}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              style={{ width: 48, height: 48, alignItems: "center", justifyContent: "center", marginRight: -8 }}
            >
              <View style={[styles.clearBtn, { backgroundColor: isDark ? "#1D5243" : "#CBD5E1" }]}>
                <Feather name="x" size={11} color={tm} />
              </View>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ── Offline strip (web) — in-flow, never blocks interaction ── */}
      <OfflineBanner />

      {/* ── Body: relative container for overlay ── */}
      <View style={{ flex: 1, position: "relative" }}>

        {/* ── Search results overlay ── */}
        {showResults && (
          <>
            {/* Tap-outside-to-dismiss backdrop */}
            <Pressable
              style={[StyleSheet.absoluteFill, { zIndex: 90 }]}
              onPress={clearSearch}
            />

            <View
              style={[
                styles.resultsPanel,
                {
                  backgroundColor: isDark ? "#041B16" : "#FFFFFF",
                  borderColor: border,
                  ...Platform.select({
                    ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.16, shadowRadius: 20 },
                    android: { elevation: 12 },
                    web: { boxShadow: "0 8px 32px rgba(0,0,0,0.14)" },
                  }),
                },
              ]}
            >
              {resultCount === 0 ? (
                /* No results */
                <View style={styles.noResults}>
                  <Feather name="search" size={28} color={tm} />
                  <Text style={[styles.noResultsTitle, { color: tp }]}>
                    No results for "{searchQuery}"
                  </Text>
                  <Text style={[styles.noResultsSub, { color: tm }]}>
                    Try a drug or brand name, a tool, or a pathway (e.g. Fontan, TOF)
                  </Text>
                </View>
              ) : (
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                >
                  {/* Result count */}
                  <View style={styles.resultsMeta}>
                    <Text style={[styles.resultsMetaText, { color: tm }]}>
                      {resultCount} result{resultCount !== 1 ? "s" : ""} across all modules
                    </Text>
                  </View>

                  {/* Condition banner — when the query names a condition (DKA, sepsis…),
                      say so loudly; the group's medicines are in the results below. */}
                  {activeCondition ? (
                    <View
                      style={{
                        marginHorizontal: 12,
                        marginBottom: 8,
                        paddingVertical: 9, minHeight: 48, justifyContent: "center",
                        paddingHorizontal: 12,
                        borderRadius: 10,
                        borderLeftWidth: 4,
                        borderLeftColor: "#7C3AED",
                        backgroundColor: isDark ? "#7C3AED22" : "#EDE9FE",
                      }}
                    >
                      <Text style={{ fontSize: 9, fontWeight: "800", letterSpacing: 1.2, color: "#7C3AED" }}>
                        CONDITION
                      </Text>
                      <Text style={{ fontSize: 15, fontWeight: "800", color: tp, marginTop: 1 }}>
                        {activeCondition.label}
                      </Text>
                      <Text style={{ fontSize: 11, color: tm, marginTop: 1 }}>
                        Medicines for this condition are included in the results below.
                      </Text>
                    </View>
                  ) : null}

                  {/* Grouped results — Drugs / Infusions / Tools / Pathways / Calculators */}
                  {sections.map((sec) => (
                    <View key={sec.title}>
                      <View style={[styles.sectionHeader, { backgroundColor: isDark ? "#0B352B" : "#F1F5F9" }]}>
                        <Text style={[styles.sectionHeaderText, { color: tm }]}>
                          {sec.title.toUpperCase()}
                        </Text>
                      </View>
                      {sec.items.map((r) => (
                        <TouchableOpacity
                          key={r.id}
                          onPress={() => handleResultPress(r)}
                          activeOpacity={0.7}
                          style={[
                            styles.resultItem,
                            { borderBottomColor: isDark ? "#0B352B" : "#F1F5F9" },
                          ]}
                        >
                          {/* Coloured left accent */}
                          <View style={[styles.resultAccent, { backgroundColor: r.color }]} />

                          {/* Icon */}
                          <View style={[styles.resultIcon, { backgroundColor: r.color + "18" }]}>
                            <Feather name={r.icon as any} size={14} color={r.color} />
                          </View>

                          {/* Text */}
                          <View style={styles.resultText}>
                            <Text
                              style={[styles.resultLabel, { color: tp, fontSize: Math.round(13 * textScale) }]}
                              numberOfLines={1}
                            >
                              {r.label}
                            </Text>
                            <Text
                              style={[styles.resultSublabel, { color: tm }]}
                              numberOfLines={1}
                            >
                              {r.sublabel}
                            </Text>
                          </View>

                          {/* Module badge */}
                          <View
                            style={[
                              styles.moduleBadge,
                              { backgroundColor: r.moduleColor + "18" },
                            ]}
                          >
                            <Text style={[styles.moduleBadgeText, { color: r.moduleColor }]}>
                              {r.module}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      ))}
                    </View>
                  ))}
                  <View style={{ height: 8 }} />
                </ScrollView>
              )}
            </View>
          </>
        )}

        {/* ── Dashboard buttons ── */}
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + 24 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── PATIENTS — saved weights, one-tap switch (Point 1) ── */}
          {profiles.length > 0 && (
            <>
              <SectionHeader icon="users" label="Patients — tap to switch" isDark={isDark} color={SemanticColors.personal} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingRight: 4 }}>
                {profiles.map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    activeOpacity={0.8}
                    onPress={() => switchProfile(p.id)}
                    style={{
                      paddingHorizontal: 13, paddingVertical: 9, minHeight: 48, justifyContent: "center", borderRadius: 999,
                      backgroundColor: activeProfileId === p.id ? "#14B8A6" : isDark ? "#0B352B" : "#FFFFFF",
                      borderWidth: 1, borderColor: activeProfileId === p.id ? "#14B8A6" : isDark ? "#1D5243" : "#D6EAF8",
                    }}
                  >
                    <Text style={{ fontSize: 13.5, fontFamily: "Inter_600SemiBold", color: activeProfileId === p.id ? "#FFFFFF" : isDark ? "#C9E8DF" : "#0D1B2A" }}>
                      {p.name} · {p.weightKg} kg
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </>
          )}

          {/* ── EMERGENCY — one big tap target, always first ── */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push("/(tabs)/emergency" as any)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              borderRadius: 16,
              paddingVertical: 16,
              paddingHorizontal: 16,
              marginBottom: 18,
              overflow: "hidden",
              shadowColor: "#DC2626",
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.35,
              shadowRadius: 14,
              elevation: 10,
            }}
          >
            <LinearGradient
              colors={isDark ? DarkTheme.emergencyGradient : LightTheme.emergencyGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />
            <Feather name="alert-triangle" size={26} color="#FFFFFF" />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: Math.round(17 * textScale), fontWeight: "900", color: "#FFFFFF", letterSpacing: 0.5 }}>
                EMERGENCY
              </Text>
              <Text style={{ fontSize: Math.round(11.5 * textScale), color: "#FECACA", marginTop: 1 }}>
                Code Blue · PALS · arrest doses, one screen
              </Text>
            </View>
            <Feather name="chevron-right" size={22} color="#FFFFFF" />
          </TouchableOpacity>

          {/* ── THIS PATIENT (O2) — display only; tapping opens the
              calculator, where the editable weight/age fields live.
              No new input surface. On first launch this is the one
              clear "start here" step instead of a wall of tiles. ── */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push("/(tabs)/calculator" as any)}
            accessibilityRole="button"
            accessibilityLabel={patient.hasWeight ? `This patient: ${patient.text}. Tap to change.` : "Set patient weight and age"}
            style={{
              flexDirection: "row", alignItems: "center", gap: 12,
              minHeight: 72, borderRadius: Radius.lg,
              paddingVertical: 12, paddingHorizontal: 14,
              backgroundColor: card, borderWidth: 1.5,
              borderColor: patient.hasWeight ? "#14B8A6" : SemanticColors.warning,
            }}
          >
            <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: (patient.hasWeight ? "#14B8A6" : SemanticColors.warning) + "1E", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Feather name={patient.hasWeight ? "user" : "user-plus"} size={22} color={patient.hasWeight ? "#14B8A6" : SemanticColors.warning} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ fontSize: Math.round(11 * textScale), fontFamily: "Inter_700Bold", letterSpacing: 0.8, color: tm }}>
                {patient.hasWeight ? "THIS PATIENT" : "START HERE"}
              </Text>
              <Text style={{ fontSize: Math.round(18 * textScale), lineHeight: Math.round(23 * textScale), fontFamily: "Inter_700Bold", color: tp, marginTop: 1 }}>
                {patient.hasWeight ? patient.text : "Set weight & age"}
              </Text>
              <Text style={{ fontSize: Math.round(11.5 * textScale), lineHeight: Math.round(15 * textScale), color: tm, marginTop: 1 }}>
                {patient.hasWeight
                  ? "Every dose in the app uses this patient — tap to change"
                  : "One patient for the whole app — doses, infusions, emergency"}
              </Text>
            </View>
            <Feather name="chevron-right" size={20} color={tm} />
          </TouchableOpacity>

          {/* ── QUICK ACTIONS — big glove-friendly targets ──
              O2: the duplicate Emergency tile (the red hero above is
              already Emergency) and the buried-at-the-bottom Dose
              Calculator swapped places. The four daily tools are
              now the first thing under the patient. ── */}
          <SectionHeader icon="zap" label="Quick actions" isDark={isDark} color={SemanticColors.warning} />
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: stackRows ? "column" : "row", gap: 10 }}>
              <QuickAction icon="sliders" label="Dose Calculator" sub={`${DRUGS.length} medications`} color={SemanticColors.drugs} isDark={isDark} textScale={textScale} onPress={() => router.push("/(tabs)/calculator" as any)} />
              <QuickAction icon="droplet" label="Infusions" sub={`${INFUSION_DRUGS.length} IV infusions`} color={SemanticColors.cardiac} isDark={isDark} textScale={textScale} onPress={() => router.push("/(tabs)/infusion" as any)} />
            </View>
            <View style={{ flexDirection: stackRows ? "column" : "row", gap: 10 }}>
              <QuickAction icon="file-text" label={AI_PHOTO_FEATURES_ENABLED ? "Lab Scan" : "Lab Ranges"} sub={AI_PHOTO_FEATURES_ENABLED ? "Report reader" : "Manual values"} color={SemanticColors.labs} isDark={isDark} textScale={textScale} onPress={() => router.push({ pathname: "/tool/[id]", params: { id: "lab-scan" } } as any)} />
              <QuickAction icon="message-circle" label="Assistant" sub="App data · dose verify" color={SemanticColors.assistant} isDark={isDark} textScale={textScale} onPress={() => router.push({ pathname: "/tool/[id]", params: { id: "ai-assistant" } } as any)} />
            </View>
          </View>

          {/* ── AT A GLANCE — counts read live from the data arrays ── */}
          <SectionHeader icon="grid" label="At a glance" isDark={isDark} color={SemanticColors.labs} />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            <StatTile icon="book-open" value={DRUGS.length} label="Drugs" color={SemanticColors.drugs} isDark={isDark} textScale={textScale} onPress={() => router.push("/(tabs)/calculator" as any)} />
            <StatTile icon="activity" value={INFUSION_DRUGS.length} label="Infusions" color={SemanticColors.drugs} isDark={isDark} textScale={textScale} onPress={() => router.push("/(tabs)/infusion" as any)} />
            <StatTile icon="heart" value={LESIONS.length} label="Cardiac pathways" color={SemanticColors.cardiac} isDark={isDark} textScale={textScale} onPress={() => router.push({ pathname: "/tool/[id]", params: { id: "lesion-pathways" } } as any)} />
            <StatTile icon="file-text" value={LAB_PANELS.length} label="Lab panels" color={SemanticColors.labs} isDark={isDark} textScale={textScale} onPress={() => router.push({ pathname: "/tool/[id]", params: { id: "lab-scan" } } as any)} />
          </View>

          {/* ── APP UPDATE — only inside the Android wrapper when a newer
              wrapper exists; renders nothing in browsers ── */}

          {/* ── WHAT'S NEW — one-time per release, dismissible ── */}
          <WhatsNewCard isDark={isDark} textScale={textScale} />
          <PearlCard isDark={isDark} textScale={textScale} />

          {/* ── TODAY — personal cards, read-only from on-device data ── */}
          <View style={{ marginTop: 18 }}>
            <SectionHeader icon="calendar" label="Today on this device" isDark={isDark} color={SemanticColors.study} />
            <View style={{ flexDirection: stackRows ? "column" : "row", gap: 10 }}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => router.push({ pathname: "/tool/[id]", params: { id: "study" } } as any)}
                style={{
                  flex: 1, minWidth: 0, minHeight: 76,
                  backgroundColor: card, borderWidth: 1.5,
                  borderColor: (dueCount !== null && dueCount > 0 ? SemanticColors.warning : SemanticColors.study) + "55",
                  borderRadius: Radius.lg, padding: 12, gap: 4,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                  <Feather name="layers" size={15} color={dueCount !== null && dueCount > 0 ? SemanticColors.warning : SemanticColors.study} />
                  <Text style={{ fontSize: Math.round(12 * textScale), fontFamily: "Inter_700Bold", color: tp }}>Flashcards due</Text>
                </View>
                <Text style={{ fontSize: Math.round(22 * textScale), fontFamily: "Inter_700Bold", color: tp, lineHeight: Math.round(26 * textScale) }}>
                  {dueCount === null ? "—" : dueCount}
                </Text>
                <Text style={{ fontSize: Math.round(10.5 * textScale), lineHeight: Math.round(14 * textScale), color: tm }}>
                  {dueCount === null ? "Loading…" : dueCount > 0 ? "Tap to review in Study hub" : "Nothing due — all scheduled ahead"}
                </Text>
              </TouchableOpacity>
              <View
                style={{
                  flex: 1, minWidth: 0, minHeight: 76,
                  backgroundColor: card, borderWidth: 1.5, borderColor: border,
                  borderRadius: Radius.lg, padding: 12, gap: 4,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                  <Feather name="users" size={15} color={SemanticColors.personal} />
                  <Text style={{ fontSize: Math.round(12 * textScale), fontFamily: "Inter_700Bold", color: tp }}>Saved patients</Text>
                </View>
                <Text style={{ fontSize: Math.round(22 * textScale), fontFamily: "Inter_700Bold", color: tp, lineHeight: Math.round(26 * textScale) }}>
                  {profiles.length}
                </Text>
                <Text style={{ fontSize: Math.round(10.5 * textScale), lineHeight: Math.round(14 * textScale), color: tm }}>
                  {activeProfile
                    ? `Active: ${activeProfile.name} · ${activeProfile.weightKg} kg`
                    : latestProfile
                      ? `Latest: ${latestProfile.name} · ${latestProfile.weightKg} kg`
                      : "No profiles saved yet"}
                </Text>
              </View>
            </View>
          </View>

          {/* ── LAB SCAN — quick access straight into the report reader ── */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push({ pathname: "/tool/[id]", params: { id: "lab-scan" } } as any)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              backgroundColor: card,
              borderColor: SemanticColors.labs,
              borderWidth: 1.5,
              borderRadius: 16,
              paddingVertical: 14,
              paddingHorizontal: 16,
              marginBottom: 18,
              overflow: "hidden",
            }}
          >
            <LinearGradient
              colors={isDark ? DarkTheme.tealWashGradient : LightTheme.tealWashGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />
            <View style={{ width: 46, height: 46, borderRadius: 13, backgroundColor: "#0891B218", alignItems: "center", justifyContent: "center" }}>
              <Feather name="file-text" size={24} color={SemanticColors.labs} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: Math.round(16 * textScale), fontWeight: "800", color: tp }}>
                {LAB_TOOL_TITLE}
              </Text>
              <Text style={{ fontSize: Math.round(11.5 * textScale), color: tm, marginTop: 1 }}>
                {AI_PHOTO_FEATURES_ENABLED ? "Report photo / PDF scan · values confirm · flags, history & trends" : "Typed values · ranges by age band · flags, history & trends"}
              </Text>
            </View>
            <Feather name="chevron-right" size={22} color={SemanticColors.labs} />
          </TouchableOpacity>

          {/* ── CONDITIONS — tap a disease, get its medicines (no typing) ── */}
          <SectionHeader icon="heart" label="Conditions — tap a disease" isDark={isDark} color={SemanticColors.assistant} />
          <Text style={{ fontSize: 11.5, color: tm, marginBottom: 8 }}>
            Tap a condition — its medicines appear in the search above.
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
            {CONDITION_GROUPS.map((g) => (
              <TouchableOpacity
                key={g.id}
                activeOpacity={0.8}
                onPress={() => {
                  setSearchQuery(g.aliases[0]);
                  inputRef.current?.focus();
                }}
                style={{
                  paddingHorizontal: 13,
                  paddingVertical: 9, minHeight: 48, justifyContent: "center",
                  borderRadius: 999,
                  backgroundColor: isDark ? "#7C3AED22" : "#EDE9FE",
                  borderWidth: 1,
                  borderColor: isDark ? "#7C3AED55" : "#C4B5FD",
                }}
              >
                <Text
                  style={{
                    fontSize: Math.round(13 * textScale),
                    fontFamily: "Inter_600SemiBold",
                    color: isDark ? "#C4B5FD" : "#5B21B6",
                  }}
                >
                  {g.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Quick strip — daily PICU drugs (P11) */}
          <SectionHeader icon="zap" label="Quick access — daily PICU drugs" isDark={isDark} color={SemanticColors.drugs} />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginBottom: 16, flexGrow: 0 }}
            contentContainerStyle={{ gap: 8, paddingRight: 4 }}
          >
            {QUICK_DRUG_IDS.map((qid) => {
              const d = DRUGS.find((x) => x.id === qid);
              if (!d) return null;
              const cat = CATEGORIES[d.category];
              return (
                <TouchableOpacity
                  key={qid}
                  activeOpacity={0.8}
                  onPress={() => router.push({ pathname: "/drug/[id]", params: { id: d.id } } as any)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 7,
                    paddingHorizontal: 13,
                    paddingVertical: 9, minHeight: 48, justifyContent: "center",
                    borderRadius: 999,
                    backgroundColor: isDark ? "#0B352B" : "#FFFFFF",
                    borderWidth: 1,
                    borderColor: isDark ? "#1D5243" : "#D6EAF8",
                  }}
                >
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: cat.color }} />
                  <Text
                    style={{
                      fontSize: 13.5,
                      fontFamily: "Inter_600SemiBold",
                      color: isDark ? "#C9E8DF" : "#0D1B2A",
                    }}
                  >
                    {d.name.split(" (")[0]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Recently used — from calculation history (extra batch) */}
          {recentDrugs.length > 0 && (
            <>
              <SectionHeader icon="clock" label="Recently used" isDark={isDark} color={SemanticColors.personal} />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginBottom: 16, flexGrow: 0 }}
                contentContainerStyle={{ gap: 8, paddingRight: 4 }}
              >
                {recentDrugs.map((d) => {
                  const cat = CATEGORIES[d.category];
                  return (
                    <TouchableOpacity
                      key={"recent-" + d.id}
                      activeOpacity={0.8}
                      onPress={() => router.push({ pathname: "/drug/[id]", params: { id: d.id } } as any)}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 7,
                        paddingHorizontal: 13,
                        paddingVertical: 9, minHeight: 48, justifyContent: "center",
                        borderRadius: 999,
                        backgroundColor: isDark ? "#0B352B" : "#FFFFFF",
                        borderWidth: 1,
                        borderColor: isDark ? "#1D5243" : "#D6EAF8",
                      }}
                    >
                      <Feather name="clock" size={12} color={cat.color} />
                      <Text
                        style={{
                          fontSize: 13.5,
                          fontFamily: "Inter_600SemiBold",
                          color: isDark ? "#C9E8DF" : "#0D1B2A",
                        }}
                      >
                        {d.name.split(" (")[0]}
                      </Text>
                      {isHighAlertDrug(d) && (
                        <Feather name="alert-octagon" size={12} color="#DC2626" />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </>
          )}

          {/* Dose Chart (O2: this slot duplicated the Dose Calculator
              tile above; the chart moved here from Quick actions) */}
          <TouchableOpacity
            onPress={() => router.push({ pathname: "/tool/[id]", params: { id: "dose-chart" } } as any)}
            activeOpacity={0.85}
            style={[
              styles.mainButton,
              {
                backgroundColor: card,
                borderColor: colors.tint,
                shadowColor: colors.tint,
              },
            ]}
          >
            <LinearGradient
              colors={isDark ? DarkTheme.tealHeroGradient : LightTheme.tealHeroGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.mainButtonIcon}
            >
              <Feather name="clipboard" size={32} color="#FFFFFF" />
            </LinearGradient>
            <View style={styles.mainButtonText}>
              <Text style={[styles.mainButtonTitle, { color: tp, fontSize: Math.round(20 * textScale) }]}>Patient Dose Chart</Text>
              <Text style={[styles.mainButtonDesc, { color: tm, fontSize: Math.round(13 * textScale), lineHeight: Math.round(18 * textScale) }]}>
                One patient's full sheet · share / print
              </Text>
            </View>
            <Feather name="chevron-right" size={22} color={colors.tint} />
          </TouchableOpacity>

          {/* Formulary (O2: Tools has its own bottom tab now; the
              formulary had no visible home entry at all) */}
          <TouchableOpacity
            onPress={() => router.push("/(tabs)/formulary" as any)}
            activeOpacity={0.85}
            style={[
              styles.mainButton,
              {
                backgroundColor: card,
                borderColor: SemanticColors.drugs,
                shadowColor: SemanticColors.drugs,
              },
            ]}
          >
            <LinearGradient
              colors={["#14B8A6", "#0F766E"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.mainButtonIcon}
            >
              <Feather name="book-open" size={32} color="#FFFFFF" />
            </LinearGradient>
            <View style={styles.mainButtonText}>
              <Text style={[styles.mainButtonTitle, { color: tp, fontSize: Math.round(20 * textScale) }]}>
                Formulary
              </Text>
              <Text style={[styles.mainButtonDesc, { color: tm, fontSize: Math.round(13 * textScale), lineHeight: Math.round(18 * textScale) }]}>
                Tablets, syrups, nebulisers &amp; IV — by route
              </Text>
            </View>
            <Feather name="chevron-right" size={22} color={SemanticColors.drugs} />
          </TouchableOpacity>

          {/* ── SHARE — QR card (same ShareAppCard as the drawer) ── */}
          <View>
            <SectionHeader icon="share-2" label="Share PeadsCal" isDark={isDark} color={SemanticColors.labs} />
            <View
              style={{
                backgroundColor: card, borderWidth: 1, borderColor: border,
                borderRadius: Radius.lg, padding: 14,
              }}
            >
              <ShareAppCard isDark={isDark} />
            </View>
          </View>

          <Text style={[styles.hint, { color: tm }]}>
            Everything else is in Tools, the menu ☰, or search above
          </Text>
          {/* O2: the byline used to be a fixed strip under the scroll
              view — it stole screen height, sat over the last card's
              shadow and was 1.7:1 contrast. In-flow and readable. */}
          <Text style={[styles.footerText, { color: tm, textAlign: "center" }]}>
            {`Developed by M. Kashan, RN · PeadsCal v${APP_VERSION}`}
          </Text>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  // Header
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 10,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 },
      android: { elevation: 3 },
      web: { boxShadow: "0 2px 12px rgba(0,0,0,0.06)" },
    }),
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
  },

  // Search
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    minHeight: 58,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    paddingVertical: 0,
  },
  clearBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 6,
  },

  // Results panel
  resultsPanel: {
    position: "absolute",
    top: 8,
    left: 12,
    right: 12,
    zIndex: 100,
    borderRadius: 18,
    borderWidth: 1,
    maxHeight: 520,
    overflow: "hidden",
  },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 5,
    marginTop: 2,
  },
  sectionHeaderText: {
    fontSize: 10.5,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1.1,
  },
  noResults: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 32,
    paddingHorizontal: 24,
  },
  noResultsTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    marginTop: 4,
  },
  noResultsSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  resultsMeta: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  resultsMetaText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  resultItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingRight: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    gap: 10,
    overflow: "hidden",
  },
  resultAccent: {
    width: 3,
    alignSelf: "stretch",
    borderRadius: 2,
    marginLeft: 6,
  },
  resultIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  resultText: { flex: 1, minWidth: 0 },
  resultLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: -0.1,
  },
  resultSublabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
  },
  moduleBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    flexShrink: 0,
  },
  moduleBadgeText: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
  },

  // Dashboard content
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: 16,
  },
  mainButton: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    padding: 20,
    gap: 16,
    borderWidth: 1.5,
    ...Platform.select({
      ios: { shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.14, shadowRadius: 16 },
      android: { elevation: 6 },
      web: { boxShadow: "0 6px 20px rgba(0,0,0,0.10)" },
    }),
  },
  emergencyButton: {
    borderWidth: 0,
    ...Platform.select({
      ios: { shadowOpacity: 0.3 },
      android: { elevation: 8 },
    }),
  },
  mainButtonIcon: {
    width: 60,
    height: 60,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  mainButtonText: { flex: 1 },
  mainButtonTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  mainButtonDesc: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  hint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginTop: 4,
  },

  // Footer
  footer: {
    alignItems: "center",
    paddingTop: 12,
  },
  footerText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
});
