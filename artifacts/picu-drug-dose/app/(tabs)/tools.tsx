/**
 * Tools tab — v14 hub index.
 *
 * Kashan's reorganization rule: every feature has exactly ONE home.
 * This screen is the map: named hubs (Drugs & Doses · Emergency ·
 * Cardiac/PCICU · Ventilation & ABG · Labs · Scores & Assessments ·
 * Calculators & Protocols · Study & Learning · Patient Safety ·
 * Personal), each item listed once, at most 2 taps from Home.
 * The old Protocols (Calcs) tab is dissolved — its sections live in
 * the hubs below and open the shared protocol screen at that section.
 *
 * Hub colours come from SemanticColors (constants/colors.ts) — the same
 * colour language as the Home dashboard: red = Emergency, cardiac red =
 * Cardiac/PCICU, green = Drugs & Doses, blue = Ventilation & ABG,
 * cyan = Labs, amber = Scores & Assessments, purple = Assistant/Study,
 * green = Patient Safety, slate = Personal.
 */
import { Feather } from "@expo/vector-icons";
import React from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";

import Colors, { SemanticColors } from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";
import { useFavorites } from "@/context/FavoritesContext";
import { useDrawer } from "@/context/DrawerContext";
import { ProfessionalFooter } from "@/components/ProfessionalFooter";
import { DRUGS } from "@/constants/allDrugs";
import { FORMULARY_DRUGS } from "@/data/allFormularyDrugs";
import { INFUSION_DRUGS } from "@/constants/infusions";
import { ILLUSTRATED_STUDY_TOPICS, TOTAL_STUDY_TOPICS } from "@/constants/studyTopics";
import { ANTIDOTE_OPTIONS } from "./toxicology";
import { LESIONS } from "@/constants/lesionPathways";

const C = Colors.light;

interface HubItem {
  /** tool id (opens /tool/[id]) — exactly one of tool/route is set */
  tool?: string;
  /** direct route for tab screens, stack routes and protocol sections */
  route?: string;
  params?: Record<string, string>;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
}

interface Hub {
  title: string;
  icon: string;
  color: string;
  items: HubItem[];
}

const CALCS = "/(tabs)/calcs";

const HUBS: Hub[] = [
  {
    title: "ASSISTANT",
    icon: "message-circle",
    color: SemanticColors.assistant,
    items: [
      { tool: "ai-assistant", title: "PeadsCal Assistant", subtitle: "App data answers · Dose verify · Gap list", icon: "message-circle", color: "#7C3AED" },
    ],
  },
  {
    title: "DRUGS & DOSES",
    icon: "book-open",
    color: SemanticColors.drugs,
    items: [
      { route: "/(tabs)/calculator", title: "Dose Calculator", subtitle: `Weight & age-based doses · ${DRUGS.length} drugs`, icon: "sliders", color: "#0D9488" },
      { route: "/(tabs)/formulary", title: "Formulary", subtitle: `Browse ${FORMULARY_DRUGS.length} drugs by category · Tablets, syrups, nebulisers & IV`, icon: "book-open", color: "#0D9488" },
      { route: "/(tabs)/infusion", title: "Infusions", subtitle: `${INFUSION_DRUGS.length} infusion drugs · Concentrations · Rates by weight`, icon: "activity", color: SemanticColors.drugs },
      { tool: "dose-chart", title: "Patient Dose Chart", subtitle: "One patient's full sheet · Emergency drugs + common infusions · Share / print", icon: "file-text", color: "#0D9488" },
      { tool: "dose-check", title: "Dose Double-Check", subtitle: "Verify a prepared dose · Correct range at this weight", icon: "check-circle", color: "#059669" },
      { tool: "vial-check", title: "Vial Photo Check", subtitle: "Photo of the label · Name + concentration read · Confirm, then compared with the formulary", icon: "camera", color: SemanticColors.drugs },
      { route: "/ysite", title: "Y-Site Compatibility", subtitle: "Can two IV drugs share one line?", icon: "git-merge", color: "#0F766E" },
      { route: "/(tabs)/toxicology", title: "Toxicology & Antidotes", subtitle: `${ANTIDOTE_OPTIONS.length} antidotes · Weight-based dosing · Every entry referenced`, icon: "shield", color: "#991B1B" },
    ],
  },
  {
    title: "EMERGENCY",
    icon: "alert-triangle",
    color: SemanticColors.emergency,
    items: [
      { route: "/(tabs)/emergency", title: "Emergency / Resuscitation", subtitle: "PALS arrest screen · CPR timer · Arrest drugs by weight · ETT / DOPE · Hs & Ts", icon: "alert-circle", color: "#DC2626" },
      { route: "/emergency-sheet", title: "Emergency Sheet", subtitle: "Shareable one-page emergency reference", icon: "file-text", color: "#DC2626" },
      { route: "/(tabs)/toxicology", title: "Toxicology & Antidotes", subtitle: `${ANTIDOTE_OPTIONS.length} antidotes · Weight-based dosing · Preparation & pearls`, icon: "shield", color: "#991B1B" },
      { route: CALCS, params: { section: "seiz" }, title: "Status Epilepticus Pathway", subtitle: "Timed pathway · First & second line steps", icon: "clock", color: "#DC2626" },
      { route: CALCS, params: { section: "airway" }, title: "Airway & Lines Reference", subtitle: "OETT · UAC · UVC sizes and depths", icon: "cpu", color: SemanticColors.ventilation },
    ],
  },
  {
    title: "CARDIAC · PCICU",
    icon: "heart",
    color: SemanticColors.cardiac,
    items: [
      { tool: "pcicu", title: "PCICU · Cardiac Surgery Hub", subtitle: "Post-op cardiac surgery — pathways · pacing · drains · problem cards", icon: "heart", color: SemanticColors.cardiac },
      { tool: "study", title: "Post-Op Cardiac Simulator (Training)", subtitle: "LCOS · JET · PHT crisis · Heart block · Tamponade · In the Study & Learning hub · Training only", icon: "monitor", color: "#DC2626" },
      { tool: "lesion-pathways", title: "Lesion Post-Op Pathways", subtitle: `${LESIONS.length} operations · PDA · BT shunt · TOF · Glenn · Fontan · Arterial Switch`, icon: "heart", color: SemanticColors.cardiac },
      { tool: "handover", title: "STICH Handover", subtitle: "Theatre → ICU handover · Technology transfer · Must-do lists", icon: "repeat", color: SemanticColors.cardiac },
      { tool: "jet", title: "JET Protocol", subtitle: "Junctional ectopic tachycardia · Cooling · Electrolytes · Pacing", icon: "activity", color: "#DC2626" },
      { tool: "lcos", title: "Low Cardiac Output (LCOS)", subtitle: "CO = HR × SV · Recognise low output · First steps", icon: "trending-down", color: "#EA580C" },
      { tool: "postop-htn", title: "Post-Op Hypertension", subtitle: "BP limits calculator · Esmolol & SNP titration · Centile table", icon: "trending-up", color: "#B45309" },
      { tool: "pht-crisis", title: "Pulmonary Hypertension Crisis", subtitle: "Crisis signs · Fentanyl · Hand-ventilate 100% O₂", icon: "wind", color: SemanticColors.cardiac },
      { tool: "pacing", title: "Epicardial Pacing Helper", subtitle: "Modes DDD · VVI · AAI · Hourly record · Threshold checks", icon: "zap", color: "#0369A1" },
      { tool: "drain-tracker", title: "Chest Drain Tracker", subtitle: "Drain losses mL/kg · 10 mL/kg/hr alert · Removal analgesia", icon: "clipboard", color: "#0369A1" },
      { tool: "open-chest", title: "Open Chest & Closure", subtitle: "Open-chest care · No external compressions · Closure checklist", icon: "unlock", color: "#B91C1C" },
      { tool: "blood-products", title: "Post-Bypass Blood Products", subtitle: "PRBC · FFP · Platelets · Cryoprecipitate by weight", icon: "droplet", color: "#B91C1C" },
      { route: CALCS, params: { section: "card" }, title: "Tet Spells · PGE1", subtitle: "Hypercyanotic spells · Prostaglandin essentials", icon: "heart", color: "#E53E3E" },
    ],
  },
  {
    title: "VENTILATION & ABG",
    icon: "wind",
    color: SemanticColors.ventilation,
    items: [
      { tool: "ventilator", title: "Ventilator & ABG Management", subtitle: "Vt · PEEP · Pplat · Driving pressure · Hamilton C3 modes · PARDS & asthma protocols", icon: "wind", color: SemanticColors.ventilation },
      { tool: "waveform-guide", title: "Waveform Guide", subtitle: "Ventilator waveforms · Loops · What each shape means", icon: "activity", color: "#2563EB" },
      { tool: "vent-starter", title: "Vent Starter Card", subtitle: "Weight + age band → Vt · Rate guide · PEEP start · Harriet Lane 24e", icon: "wind", color: "#2563EB" },
      { tool: "study", title: "Ventilator Simulator (Training)", subtitle: "5 cases · Hamilton-C3-style face · Monitor, waveforms & ABG · In the Study & Learning hub · Training only", icon: "monitor", color: "#0891B2" },
      { tool: "vent-calc", title: "Vent Calculations", subtitle: "Ppeak = Pinsp + PEEP · MV · Compliance · Resistance · OI · P/F · All formulas live with sources", icon: "wind", color: "#2563EB" },
      { route: CALCS, params: { section: "abg" }, title: "ABG Analyzer", subtitle: "Stepwise blood-gas interpretation · Share the result", icon: "wind", color: SemanticColors.ventilation },
      { route: CALCS, params: { section: "osmo" }, title: "Osmotherapy · Raised ICP", subtitle: "Hypertonic saline / mannitol approach · Raised ICP steps", icon: "alert-triangle", color: "#EA580C" },
    ],
  },
  {
    title: "LABS",
    icon: "file-text",
    color: SemanticColors.labs,
    items: [
      { tool: "lab-scan", title: "Lab Scan — Report Reader", subtitle: "Photo or typed values · ABG/VBG · CBC · LFT · TDM · X-Ray check · Confirm → Flags", icon: "file-text", color: SemanticColors.labs },
      { route: CALCS, params: { section: "bloods" }, title: "Bloods & Lytes Reference", subtitle: "Quick reference values for bloods & electrolytes", icon: "droplet", color: SemanticColors.labs },
    ],
  },
  {
    title: "SCORES & ASSESSMENTS",
    icon: "activity",
    color: SemanticColors.warning,
    items: [
      { tool: "pews", title: "PEWS Score", subtitle: "Brighton PEWS · Age-banded HR/RR · Standard escalation", icon: "activity", color: SemanticColors.warning },
      { tool: "gcs", title: "Pediatric GCS (pGCS)", subtitle: "Modified GCS for children & infants · Eye · Verbal · Motor", icon: "activity", color: "#16A34A" },
      { tool: "apgar", title: "APGAR Score (1 & 5 min)", subtitle: "Neonatal assessment · Appearance · Pulse · Grimace · Activity · Respiration", icon: "heart", color: "#EC4899" },
      { tool: "pain-sedation", title: "Pain & Sedation Scores", subtitle: "FLACC · COMFORT-B · SAS (Riker) · Wong-Baker Faces", icon: "thermometer", color: "#DB2777" },
      { tool: "scores", title: "Advanced ICU Scores", subtitle: "FOUR Score · OSI · SIPA · WAT-1 withdrawal scale", icon: "activity", color: "#FF4C60" },
      { tool: "phoenix-sepsis", title: "Phoenix Sepsis Score 2024", subtitle: "Respiratory · Cardiovascular · Coagulation · Neurological domains", icon: "activity", color: "#FF4C60" },
      { tool: "big-score", title: "BIG Score — Pediatric Trauma", subtitle: "Base Deficit + (2.5 × INR) + (15 − GCS) · Mortality prediction", icon: "trending-up", color: "#DC2626" },
      { tool: "vis", title: "VIS / Cardiac & Haemodynamic", subtitle: "Vasoactive-Inotropic Score · BP Percentile · Normal Vitals", icon: "heart", color: SemanticColors.cardiac },
      { tool: "braden-q", title: "Braden Q — Pressure Injury Risk", subtitle: "7 subscales · Total 7–28 · ≤16 at risk", icon: "layers", color: "#B45309" },
      { tool: "humpty-dumpty", title: "Humpty Dumpty — Falls Risk", subtitle: "Score 7–23 · ≥12 high risk · Falls prevention (AOP.02.00)", icon: "alert-triangle", color: "#65A30D" },
    ],
  },
  {
    title: "CALCULATORS & PROTOCOLS",
    icon: "cpu",
    color: "#14B8A6",
    items: [
      { tool: "gir", title: "GIR Calculator", subtitle: "Glucose Infusion Rate · IV rate + dextrose% + weight → mg/kg/min · TPN reference", icon: "droplet", color: "#14B8A6" },
      { tool: "fluids", title: "IV Fluids & Dehydration", subtitle: "Holliday-Segar · Maintenance · Deficit · DKA · Resuscitation", icon: "droplet", color: "#14B8A6" },
      { route: CALCS, params: { section: "elec" }, title: "Electrolyte Correction — K⁺ / Na⁺", subtitle: "Deficit, recipe & safety checklist · Pre-filled from Lab Scan results", icon: "zap", color: "#0D9488" },
      { tool: "renal", title: "Renal & Hepatic Adjustments", subtitle: "Schwartz eGFR · Drug dose adjustments by organ function", icon: "shield", color: "#DC2626" },
      { tool: "growth", title: "Growth Charts — WHO Standards", subtitle: "Weight-for-age · Z-score · Nutritional status · FTT detection", icon: "bar-chart-2", color: "#0D9488" },
      { tool: "fluid-balance", title: "Fluid Balance — I/O Chart", subtitle: "Intake & output chart · Live urine mL/kg/hr · Edit entries · Shift summary", icon: "clipboard", color: "#0369A1" },
      { tool: "syringe-timer", title: "Syringe Timer", subtitle: "How long the syringe will last · mL remaining · Estimated finish time", icon: "clock", color: "#0891B2" },
      { route: CALCS, params: { section: "burns" }, title: "Pediatric Burns · Parkland", subtitle: "4 × weight × %TBSA · First 8h / next 16h rates", icon: "thermometer", color: "#B45309" },
      { route: CALCS, params: { section: "tran" }, title: "Pediatric Transfusion", subtitle: "Blood product volumes & rates by weight", icon: "droplet", color: "#B91C1C" },
      { tool: "streptokinase-empyema", title: "Streptokinase — Empyema Thoracis", subtitle: "Intrapleural fibrinolysis · Age-based dosing · 3-day protocol", icon: "shield", color: "#0D9488" },
      { tool: "bundles", title: "PICU Care Bundles", subtitle: "FASTHUG · VAP · CLABSI · CAUTI daily checklists", icon: "check-square", color: "#7C3AED" },
    ],
  },
  {
    title: "STUDY & LEARNING",
    icon: "book-open",
    color: SemanticColors.study,
    items: [
      { tool: "study", title: "Study & Learning Hub", subtitle: `${TOTAL_STUDY_TOPICS} topics (${ILLUSTRATED_STUDY_TOPICS} illustrated) · JCI chapters · Smart flashcards · Exam Mode · Simulators · Daily pearl`, icon: "book-open", color: "#7C3AED" },
      { tool: "quiz", title: "Quiz Mode", subtitle: "MCQs built from the formulary · Score + reference after every answer · Offline", icon: "help-circle", color: "#7C3AED" },
    ],
  },
  {
    title: "PATIENT SAFETY",
    icon: "shield",
    color: SemanticColors.safety,
    items: [
      { tool: "patient-safety", title: "Patient Safety — JCI IPSG (8th ed.)", subtitle: "5 goals · Read-back & SBAR · High-alert drugs · Time-out · Hand hygiene · Falls (AOP.02.00)", icon: "shield", color: "#059669" },
    ],
  },
  {
    title: "PERSONAL & HANDOVER",
    icon: "user",
    color: SemanticColors.personal,
    items: [
      { tool: "ward-summary", title: "Ward Handover Summary", subtitle: "Saved patients on one shareable sheet · Bed · Age band · Weight", icon: "clipboard", color: "#059669" },
      { tool: "my-notes", title: "My Notes", subtitle: "Create, search and share your notes · On this device only", icon: "edit-3", color: "#DB2777" },
      { tool: "backup", title: "Data Backup", subtitle: "Profiles + lab history in one file · Export / import · No upload", icon: "save", color: "#64748B" },
      { tool: "library", title: "My Library", subtitle: "Built-in reference documents (JCI standards list) · Your bookmarks · On this device", icon: "book", color: "#64748B" },
      { route: "/(tabs)/favorites", title: "Favorites", subtitle: "Your starred drugs, infusions & tools", icon: "star", color: "#D97706" },
      { route: "/history", title: "Calculation History", subtitle: "Your recent dose calculations", icon: "clock", color: "#64748B" },
    ],
  },
];

const TOTAL_ITEMS = HUBS.reduce((a, h) => a + h.items.length, 0);

export default function ToolsScreen() {
  const insets = useSafeAreaInsets();
  const { isDark, toggleDark } = useTheme();
  const { isFav } = useFavorites();
  const { openDrawer } = useDrawer();

  const bg = isDark ? "#06231D" : "#F0F4F8";
  const cardBg = isDark ? "#0B352B" : "#FFFFFF";
  const border = isDark ? "#1D5243" : "#E2E8F0";
  const textPrimary = isDark ? "#C9E8DF" : "#0D1B2A";
  const textMuted = isDark ? "#83ACA1" : "#8A9BB0";

  const openItem = (item: HubItem) => {
    if (item.tool) {
      router.push({ pathname: "/tool/[id]", params: { id: item.tool } });
    } else if (item.route) {
      router.push({ pathname: item.route as any, params: item.params } as any);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + 12, backgroundColor: isDark ? "#041B16" : "#FFFFFF" },
        ]}
      >
        <View style={styles.headerRow}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Open menu"
            onPress={openDrawer}
            style={[styles.hamburgerBtn, { backgroundColor: isDark ? "#1D5243" : "#F0F4F8" }]}
            activeOpacity={0.7}
          >
            <Feather name="menu" size={20} color={isDark ? "#83ACA1" : C.tint} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: textPrimary }]}>PeadsCal</Text>
            <Text style={[styles.headerSub, { color: textMuted }]}>
              Pediatric Clinical Guide • Based on Harriet Lane & Nelson • {DRUGS.length} drugs
            </Text>
          </View>
          <TouchableOpacity
            onPress={toggleDark}
            style={[styles.nightToggle, { backgroundColor: isDark ? "#1D5243" : "#F0F4F8" }]}
          >
            <Feather name={isDark ? "sun" : "moon"} size={18} color={isDark ? "#FFD700" : "#4A5568"} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 100, paddingHorizontal: 14, paddingTop: 10 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Page heading ── */}
        <View style={{ marginBottom: 18 }}>
          <Text style={{ fontSize: 22, fontWeight: "800", color: textPrimary, letterSpacing: -0.4 }}>
            Tools &amp; Hubs
          </Text>
          <Text style={{ fontSize: 13, color: textMuted, marginTop: 3 }}>
            {TOTAL_ITEMS} destinations in {HUBS.length} hubs · Every feature has one home · Tap any card to open
          </Text>
        </View>

        {HUBS.map((hub) => (
          <View key={hub.title}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8, marginBottom: 10 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: border }} />
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: hub.color + "15", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4 }}>
                <Feather name={hub.icon as any} size={12} color={hub.color} />
                <Text style={{ fontSize: 11, fontWeight: "800", color: hub.color, letterSpacing: 0.5 }}>{hub.title}</Text>
              </View>
              <View style={{ flex: 1, height: 1, backgroundColor: border }} />
            </View>

            {hub.items.map((item) => {
              const fav = item.tool ? isFav("tool-" + item.tool) : false;
              return (
                <TouchableOpacity
                  key={item.title}
                  onPress={() => openItem(item)}
                  activeOpacity={0.75}
                  style={[
                    styles.toolCard,
                    {
                      backgroundColor: cardBg,
                      borderColor: item.color + "40",
                      borderWidth: 1.5,
                      ...Platform.select({
                        ios: { shadowColor: item.color, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.10, shadowRadius: 8 },
                        android: { elevation: 3 },
                        web: { boxShadow: `0 2px 10px ${item.color}20` },
                      }),
                    },
                  ]}
                >
                  <View style={[styles.stripe, { backgroundColor: item.color }]} />
                  <View style={[styles.iconWrap, { backgroundColor: item.color + "1A" }]}>
                    <Feather name={item.icon as any} size={20} color={item.color} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.toolTitle, { color: textPrimary }]} numberOfLines={2}>
                      {item.title}
                    </Text>
                    <Text style={[styles.toolSubtitle, { color: textMuted }]} numberOfLines={2}>
                      {item.subtitle}
                    </Text>
                  </View>
                  <View style={{ alignItems: "center", gap: 6 }}>
                    {fav && <View style={[styles.favDot, { backgroundColor: item.color }]} />}
                    <Feather name="chevron-right" size={18} color={item.color} />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}

        <ProfessionalFooter />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  headerRow: { flexDirection: "row", alignItems: "center" },
  hamburgerBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    marginRight: 8,
  },
  headerTitle: { fontSize: 22, fontWeight: "800", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, marginTop: 2 },
  nightToggle: { padding: 10, borderRadius: 10, marginLeft: 10 },

  toolCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
    padding: 16,
    minHeight: 72,
    gap: 12,
    overflow: "hidden",
  },
  stripe: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    marginLeft: 8,
  },
  toolTitle: { fontSize: 14, fontWeight: "700", marginBottom: 3 },
  toolSubtitle: { fontSize: 11, lineHeight: 16 },
  favDot: { width: 7, height: 7, borderRadius: 3.5 },
});
