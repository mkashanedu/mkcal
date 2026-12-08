/**
 * Tools tab — clean navigation grid.
 * Each card navigates to /tool/[id] for the full-screen calculator.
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

import Colors from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";
import { useFavorites } from "@/context/FavoritesContext";
import { useDrawer } from "@/context/DrawerContext";
import { ProfessionalFooter } from "@/components/ProfessionalFooter";

const C = Colors.light;

const CLINICAL_CALCULATORS = [
  {
    key: "ai-assistant",
    title: "PeadsCal Assistant — AI Chat",
    subtitle: "Drug sawal · grounded jawab sirf verified data se · Dose verify · Apni key ki option",
    icon: "message-circle",
    color: "#7C3AED",
    badge: "NEW",
  },
  {
    key: "lab-scan",
    title: "Lab Scan — Report Reader",
    subtitle: "Report ki photo ya manual values · ABG/VBG · CBC · LFT · TDM · X-Ray check · Confirm → Flags",
    icon: "file-text",
    color: "#0D9488",
    badge: "NEW",
  },
  {
    key: "dose-chart",
    title: "Patient Dose Chart",
    subtitle: "Ek patient ki mukammal sheet · Emergency drugs + common infusions · Share / print",
    icon: "file-text",
    color: "#0D9488",
    badge: "NEW",
  },
  {
    key: "vial-check",
    title: "Vial Photo Check",
    subtitle: "Vial ke label ki photo · Naam + concentration parho · Confirm ke baad formulary se muqabla",
    icon: "camera",
    color: "#D97706",
    badge: "NEW",
  },
  {
    key: "syringe-timer",
    title: "Syringe Timer",
    subtitle: "Syringe kitni dair chalegi · Baqi mL · Khatam hone ka andaza waqt",
    icon: "clock",
    color: "#0891B2",
    badge: "NEW",
  },
  {
    key: "vent-starter",
    title: "Vent Starter Card",
    subtitle: "Weight + age band → Vt · rate guide · PEEP start · Harriet Lane 24e",
    icon: "wind",
    color: "#2563EB",
    badge: "NEW",
  },
  {
    key: "quiz",
    title: "Quiz Mode",
    subtitle: "Formulary se khud bane sawal · Score + reference har jawab ke baad · Offline",
    icon: "help-circle",
    color: "#7C3AED",
    badge: "NEW",
  },
  {
    key: "ward-summary",
    title: "Ward Handover Summary",
    subtitle: "Saved patients ki ek shareable sheet · Bed · age band · weight",
    icon: "clipboard",
    color: "#059669",
    badge: "NEW",
  },
  {
    key: "my-notes",
    title: "My Notes",
    subtitle: "Apne notes banayein, dhundhein, share karein · Sirf is device par",
    icon: "edit-3",
    color: "#DB2777",
    badge: "NEW",
  },
  {
    key: "backup",
    title: "Data Backup",
    subtitle: "Profiles + lab history ek file me · Export / import · Koi upload nahi",
    icon: "save",
    color: "#64748B",
    badge: "NEW",
  },
  {
    key: "ventilator",
    title: "Ventilator & ABG Management",
    subtitle: "Vt · PEEP · Pplat · Driving Pressure · Hamilton C3 Modes · PARDS & Asthma Protocols",
    icon: "wind",
    color: "#0D9488",
    badge: "NEW",
  },
  {
    key: "gir",
    title: "GIR Calculator",
    subtitle: "Glucose Infusion Rate · IV rate + dextrose% + weight → mg/kg/min",
    icon: "droplet",
    color: "#14B8A6",
    badge: "NEW",
  },
  {
    key: "fluids",
    title: "IV Fluids & Dehydration",
    subtitle: "Holliday-Segar · Maintenance · Deficit · DKA · Resuscitation",
    icon: "droplet",
    color: "#14B8A6",
  },
  {
    key: "electrolytes",
    title: "Electrolyte Correction — K⁺",
    subtitle: "K⁺ & Na⁺ correction — Protocols tab me",
    icon: "zap",
    color: "#0D9488",
  },
  {
    key: "growth",
    title: "Growth Charts — WHO Standards",
    subtitle: "Weight-for-age · Z-score · Nutritional status · FTT detection",
    icon: "bar-chart-2",
    color: "#0D9488",
  },
  {
    key: "dose-check",
    title: "Dose Double-Check",
    subtitle: "Doosre ki banayi dose verify karo · Weight ke hisaab se sahi range",
    icon: "check-circle",
    color: "#059669",
  },
];

const CARDIAC_TOOLS = [
  {
    key: "pcicu",
    title: "PCICU · Cardiac Surgery Hub",
    subtitle: "Post-op cardiac surgery — pathways · pacing · drains · problem cards",
    icon: "heart",
    color: "#E53E3E",
    badge: "NEW",
  },
  {
    key: "lesion-pathways",
    title: "Lesion Post-Op Pathways",
    subtitle: "18 operations · PDA · BT shunt · TOF · Glenn · Fontan · Arterial Switch",
    icon: "heart",
    color: "#E53E3E",
    badge: "NEW",
  },
  {
    key: "handover",
    title: "STICH Handover",
    subtitle: "Theatre → ICU handover · technology transfer · must-do lists",
    icon: "repeat",
    color: "#0D9488",
    badge: "NEW",
  },
  {
    key: "jet",
    title: "JET Protocol",
    subtitle: "Junctional ectopic tachycardia · cooling · electrolytes · pacing",
    icon: "activity",
    color: "#DC2626",
    badge: "NEW",
  },
  {
    key: "lcos",
    title: "Low Cardiac Output (LCOS)",
    subtitle: "CO = HR × SV · recognise low output · first steps",
    icon: "trending-down",
    color: "#EA580C",
    badge: "NEW",
  },
  {
    key: "postop-htn",
    title: "Post-Op Hypertension",
    subtitle: "BP limits calculator · esmolol & SNP titration · centile table",
    icon: "trending-up",
    color: "#B45309",
    badge: "NEW",
  },
  {
    key: "pht-crisis",
    title: "Pulmonary Hypertension Crisis",
    subtitle: "Crisis signs · fentanyl · hand-ventilate 100% O₂",
    icon: "wind",
    color: "#7C3AED",
    badge: "NEW",
  },
  {
    key: "pacing",
    title: "Epicardial Pacing Helper",
    subtitle: "Modes DDD · VVI · AAI · hourly record · threshold checks",
    icon: "zap",
    color: "#0369A1",
    badge: "NEW",
  },
  {
    key: "drain-tracker",
    title: "Chest Drain Tracker",
    subtitle: "Drain losses mL/kg · 10 mL/kg/hr alert · removal analgesia",
    icon: "clipboard",
    color: "#0369A1",
    badge: "NEW",
  },
  {
    key: "open-chest",
    title: "Open Chest & Closure",
    subtitle: "Open-chest care · no external compressions · closure checklist",
    icon: "unlock",
    color: "#B91C1C",
    badge: "NEW",
  },
  {
    key: "blood-products",
    title: "Post-Bypass Blood Products",
    subtitle: "PRBC · FFP · platelets · cryoprecipitate by weight",
    icon: "droplet",
    color: "#B91C1C",
    badge: "NEW",
  },
];

const ICU_PROTOCOLS = [
  {
    key: "phoenix-sepsis",
    title: "Phoenix Sepsis Score 2024",
    subtitle: "Respiratory · Cardiovascular · Coagulation · Neurological domains",
    icon: "activity",
    color: "#7C3AED",
    badge: "NEW",
  },
  {
    key: "big-score",
    title: "BIG Score — Pediatric Trauma",
    subtitle: "Base Deficit + (2.5 × INR) + (15 − GCS) · Mortality prediction",
    icon: "trending-up",
    color: "#DC2626",
    badge: "NEW",
  },
  {
    key: "streptokinase-empyema",
    title: "Streptokinase — Empyema Thoracis",
    subtitle: "Intrapleural fibrinolysis · Age-based dosing · 3-day protocol",
    icon: "shield",
    color: "#0D9488",
    badge: "NEW",
  },
  {
    key: "bundles",
    title: "PICU Care Bundles",
    subtitle: "FASTHUG · VAP · CLABSI · CAUTI daily checklists",
    icon: "check-square",
    color: "#7C3AED",
  },
];

const TOOL_SECTIONS = [
  {
    key: "pews",
    title: "PEWS Score",
    subtitle: "Pediatric Early Warning Score · Rapid Response trigger",
    icon: "activity",
    color: "#FF4C60",
  },
  {
    key: "gcs",
    title: "Pediatric GCS (pGCS)",
    subtitle: "Modified GCS for children & infants · Eye · Verbal · Motor",
    icon: "activity",
    color: "#16A34A",
  },
  {
    key: "scores",
    title: "Advanced ICU Scores",
    subtitle: "FOUR Score · OSI · SIPA · WAT-1 withdrawal scale",
    icon: "activity",
    color: "#FF4C60",
  },
  {
    key: "apgar",
    title: "APGAR Score (1 & 5 min)",
    subtitle: "Neonatal assessment · Appearance · Pulse · Grimace · Activity · Respiration",
    icon: "heart",
    color: "#EC4899",
  },
  {
    key: "pain-sedation",
    title: "Pain & Sedation Scores",
    subtitle: "FLACC · COMFORT-B · SAS (Riker) — bedside nursing scores",
    icon: "thermometer",
    color: "#DB2777",
  },
  {
    key: "vis",
    title: "VIS / Cardiac & Haemodynamic",
    subtitle: "Vasoactive-Inotropic Score · BP Percentile · Normal Vitals",
    icon: "heart",
    color: "#E53E3E",
  },
  {
    key: "renal",
    title: "Renal & Hepatic Adjustments",
    subtitle: "Schwartz eGFR · Drug dose adjustments by organ function",
    icon: "shield",
    color: "#DC2626",
  },
  {
    key: "braden-q",
    title: "Braden Q — Pressure Injury Risk",
    subtitle: "7 subscales · Total 7–28 · ≤16 at risk",
    icon: "layers",
    color: "#B45309",
  },
  {
    key: "humpty-dumpty",
    title: "Humpty Dumpty — Falls Risk",
    subtitle: "Score 7–23 · ≥12 high risk · JCI IPSG Goal 6",
    icon: "alert-triangle",
    color: "#65A30D",
  },
  {
    key: "fluid-balance",
    title: "Fluid Balance — I/O Chart",
    subtitle: "Intake & output chart · Urine mL/kg/hr · Saved on device",
    icon: "clipboard",
    color: "#0369A1",
  },
];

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
            onPress={openDrawer}
            style={[styles.hamburgerBtn, { backgroundColor: isDark ? "#1D5243" : "#F0F4F8" }]}
            activeOpacity={0.7}
          >
            <Feather name="menu" size={20} color={isDark ? "#83ACA1" : C.tint} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: textPrimary }]}>PeadsCal</Text>
            <Text style={[styles.headerSub, { color: textMuted }]}>
              Pediatric Clinical Guide • Based on Harriet Lane & Nelson's • 548 drugs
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
            Tools &amp; Protocols
          </Text>
          <Text style={{ fontSize: 13, color: textMuted, marginTop: 3 }}>
            {CLINICAL_CALCULATORS.length + ICU_PROTOCOLS.length + TOOL_SECTIONS.length + CARDIAC_TOOLS.length} tools · Tap any card to open
          </Text>
        </View>

        {/* ── PCICU / CARDIAC SURGERY ── */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <View style={{ flex: 1, height: 1, backgroundColor: isDark ? "#1D5243" : "#E2E8F0" }} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#E53E3E15", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4 }}>
            <Feather name="heart" size={12} color="#E53E3E" />
            <Text style={{ fontSize: 11, fontWeight: "800", color: "#E53E3E", letterSpacing: 0.5 }}>PCICU · CARDIAC SURGERY</Text>
          </View>
          <View style={{ flex: 1, height: 1, backgroundColor: isDark ? "#1D5243" : "#E2E8F0" }} />
        </View>

        {CARDIAC_TOOLS.map((tool) => {
          const fav = isFav("tool-" + tool.key);
          return (
            <TouchableOpacity
              key={tool.key}
              onPress={() => router.push({ pathname: "/tool/[id]", params: { id: tool.key } })}
              activeOpacity={0.75}
              style={[
                styles.toolCard,
                {
                  backgroundColor: cardBg,
                  borderColor: tool.color + "40",
                  borderWidth: 1.5,
                  ...Platform.select({
                    ios: { shadowColor: tool.color, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.10, shadowRadius: 8 },
                    android: { elevation: 3 },
                    web: { boxShadow: `0 2px 10px ${tool.color}20` },
                  }),
                },
              ]}
            >
              <View style={[styles.stripe, { backgroundColor: tool.color }]} />
              <View style={[styles.iconWrap, { backgroundColor: tool.color + "1A" }]}>
                <Feather name={tool.icon as any} size={20} color={tool.color} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 2 }}>
                  <Text style={[styles.toolTitle, { color: textPrimary }]} numberOfLines={2}>
                    {tool.title}
                  </Text>
                  <View style={{ backgroundColor: tool.color, borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1 }}>
                    <Text style={{ fontSize: 8, fontWeight: "800", color: "#FFFFFF" }}>{tool.badge}</Text>
                  </View>
                </View>
                <Text style={[styles.toolSubtitle, { color: textMuted }]} numberOfLines={2}>
                  {tool.subtitle}
                </Text>
              </View>
              <View style={{ alignItems: "center", gap: 6 }}>
                {fav && <View style={[styles.favDot, { backgroundColor: tool.color }]} />}
                <Feather name="chevron-right" size={18} color={tool.color} />
              </View>
            </TouchableOpacity>
          );
        })}

        {/* ── CLINICAL CALCULATORS ── */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <View style={{ flex: 1, height: 1, backgroundColor: isDark ? "#1D5243" : "#E2E8F0" }} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#14B8A615", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4 }}>
            <Feather name="cpu" size={12} color="#14B8A6" />
            <Text style={{ fontSize: 11, fontWeight: "800", color: "#14B8A6", letterSpacing: 0.5 }}>CLINICAL CALCULATORS</Text>
          </View>
          <View style={{ flex: 1, height: 1, backgroundColor: isDark ? "#1D5243" : "#E2E8F0" }} />
        </View>

        {CLINICAL_CALCULATORS.map((tool) => {
          const fav = isFav("tool-" + tool.key);
          return (
            <TouchableOpacity
              key={tool.key}
              onPress={() => router.push({ pathname: "/tool/[id]", params: { id: tool.key } })}
              activeOpacity={0.75}
              style={[
                styles.toolCard,
                {
                  backgroundColor: cardBg,
                  borderColor: tool.color + "40",
                  borderWidth: 1.5,
                  ...Platform.select({
                    ios: { shadowColor: tool.color, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.10, shadowRadius: 8 },
                    android: { elevation: 3 },
                    web: { boxShadow: `0 2px 10px ${tool.color}20` },
                  }),
                },
              ]}
            >
              <View style={[styles.stripe, { backgroundColor: tool.color }]} />
              <View style={[styles.iconWrap, { backgroundColor: tool.color + "1A" }]}>
                <Feather name={tool.icon as any} size={20} color={tool.color} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 2 }}>
                  <Text style={[styles.toolTitle, { color: textPrimary }]} numberOfLines={2}>
                    {tool.title}
                  </Text>
                  <View style={{ backgroundColor: tool.color, borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1 }}>
                    <Text style={{ fontSize: 8, fontWeight: "800", color: "#FFFFFF" }}>{tool.badge}</Text>
                  </View>
                </View>
                <Text style={[styles.toolSubtitle, { color: textMuted }]} numberOfLines={2}>
                  {tool.subtitle}
                </Text>
              </View>
              <View style={{ alignItems: "center", gap: 6 }}>
                {fav && <View style={[styles.favDot, { backgroundColor: tool.color }]} />}
                <Feather name="chevron-right" size={18} color={tool.color} />
              </View>
            </TouchableOpacity>
          );
        })}

        {/* ── ICU PROTOCOLS ── */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8, marginBottom: 10 }}>
          <View style={{ flex: 1, height: 1, backgroundColor: isDark ? "#1D5243" : "#E2E8F0" }} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#0D948815", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4 }}>
            <Feather name="file-text" size={12} color="#0D9488" />
            <Text style={{ fontSize: 11, fontWeight: "800", color: "#0D9488", letterSpacing: 0.5 }}>ICU PROTOCOLS</Text>
          </View>
          <View style={{ flex: 1, height: 1, backgroundColor: isDark ? "#1D5243" : "#E2E8F0" }} />
        </View>

        {ICU_PROTOCOLS.map((tool) => {
          const fav = isFav("tool-" + tool.key);
          return (
            <TouchableOpacity
              key={tool.key}
              onPress={() => router.push({ pathname: "/tool/[id]", params: { id: tool.key } })}
              activeOpacity={0.75}
              style={[
                styles.toolCard,
                {
                  backgroundColor: cardBg,
                  borderColor: tool.color + "40",
                  borderWidth: 1.5,
                  ...Platform.select({
                    ios: { shadowColor: tool.color, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.10, shadowRadius: 8 },
                    android: { elevation: 3 },
                    web: { boxShadow: `0 2px 10px ${tool.color}20` },
                  }),
                },
              ]}
            >
              <View style={[styles.stripe, { backgroundColor: tool.color }]} />
              <View style={[styles.iconWrap, { backgroundColor: tool.color + "1A" }]}>
                <Feather name={tool.icon as any} size={20} color={tool.color} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 2 }}>
                  <Text style={[styles.toolTitle, { color: textPrimary }]} numberOfLines={2}>
                    {tool.title}
                  </Text>
                  <View style={{ backgroundColor: tool.color, borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1 }}>
                    <Text style={{ fontSize: 8, fontWeight: "800", color: "#FFFFFF" }}>{tool.badge}</Text>
                  </View>
                </View>
                <Text style={[styles.toolSubtitle, { color: textMuted }]} numberOfLines={2}>
                  {tool.subtitle}
                </Text>
              </View>
              <View style={{ alignItems: "center", gap: 6 }}>
                {fav && <View style={[styles.favDot, { backgroundColor: tool.color }]} />}
                <Feather name="chevron-right" size={18} color={tool.color} />
              </View>
            </TouchableOpacity>
          );
        })}

        {/* ── CLINICAL TOOLS ── */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8, marginBottom: 10 }}>
          <View style={{ flex: 1, height: 1, backgroundColor: isDark ? "#1D5243" : "#E2E8F0" }} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: isDark ? "#1D5243" : "#F0F4F8", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4 }}>
            <Feather name="tool" size={12} color={textMuted} />
            <Text style={{ fontSize: 11, fontWeight: "800", color: textMuted, letterSpacing: 0.5 }}>CLINICAL TOOLS</Text>
          </View>
          <View style={{ flex: 1, height: 1, backgroundColor: isDark ? "#1D5243" : "#E2E8F0" }} />
        </View>

        {TOOL_SECTIONS.map((tool) => {
          const fav = isFav("tool-" + tool.key);
          return (
            <TouchableOpacity
              key={tool.key}
              onPress={() => router.push({ pathname: "/tool/[id]", params: { id: tool.key } })}
              activeOpacity={0.75}
              style={[
                styles.toolCard,
                {
                  backgroundColor: cardBg,
                  borderColor: border,
                  ...Platform.select({
                    ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 },
                    android: { elevation: 2 },
                    web: { boxShadow: "0 2px 10px rgba(0,0,0,0.06)" },
                  }),
                },
              ]}
            >
              <View style={[styles.stripe, { backgroundColor: tool.color }]} />
              <View style={[styles.iconWrap, { backgroundColor: tool.color + "1A" }]}>
                <Feather name={tool.icon as any} size={20} color={tool.color} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.toolTitle, { color: textPrimary }]} numberOfLines={2}>
                  {tool.title}
                </Text>
                <Text style={[styles.toolSubtitle, { color: textMuted }]} numberOfLines={2}>
                  {tool.subtitle}
                </Text>
              </View>
              <View style={{ alignItems: "center", gap: 6 }}>
                {fav && <View style={[styles.favDot, { backgroundColor: tool.color }]} />}
                <Feather name="chevron-right" size={18} color={tool.color} />
              </View>
            </TouchableOpacity>
          );
        })}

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
