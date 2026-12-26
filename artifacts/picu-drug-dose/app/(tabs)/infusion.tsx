/**
 * Infusion tab — drug selection list.
 * Tapping a drug pill navigates to /infusion/[id] for the full calculator.
 */
import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";

import { useWeight } from "@/context/WeightContext";
import { useTheme } from "@/context/ThemeContext";
import { usePreferences } from "@/context/PreferencesContext";
import { useDrawer } from "@/context/DrawerContext";
import { INFUSION_DRUGS } from "@/constants/infusions";
import { ProfessionalFooter } from "@/components/ProfessionalFooter";
import Colors from "@/constants/colors";

const C = Colors.light;

const INFUSION_CATS = [
  { key: "all",       label: "All",         color: "#14B8A6", match: [] as string[] },
  { key: "inotrope",  label: "Inotropes",   color: "#7C3AED", match: ["Inotrope", "Vasopressor", "Inodilator"] },
  { key: "sedation",  label: "Sedation",    color: "#805AD5", match: ["Sedative", "Sedation", "Opioid", "Analgosedative", "Analgesic"] },
  { key: "resp",      label: "Respiratory", color: "#38A169", match: ["Bronchodilator", "Respiratory"] },
  { key: "cardiac",   label: "Cardiac",     color: "#DD6B20", match: ["Antiarrhythmic", "Vasodilator", "Antihypertensive", "Diuretic"] },
  { key: "nmbd",      label: "NMBDs",       color: "#D69E2E", match: ["NMBD"] },
  { key: "other",     label: "Other",       color: "#718096", match: ["Anticoagulant", "Hormone", "Electrolyte", "Antiepileptic", "Prostaglandin"] },
] as const;
type InfusionCatKey = typeof INFUSION_CATS[number]["key"];

export default function InfusionScreen() {
  const { weightInput: weight, setWeightInput: setWeight, weightUnit, weightConfirmed } = useWeight(); // typing syncs numeric+confirmed centrally
  const { isDark, toggleDark } = useTheme();
  const { textScale } = usePreferences();
  const { openDrawer } = useDrawer();

  const [search, setSearch]     = useState("");
  const [catFilter, setCatFilter] = useState<InfusionCatKey>("all");

  const BG    = isDark ? "#06231D" : C.background;
  const CARD  = isDark ? "#0B352B" : C.card;
  const BORDER = isDark ? "#1D5243" : C.border;
  const TEXT  = isDark ? "#FFFFFF" : C.text;
  const MUTED = isDark ? "#83ACA1" : C.textMuted;

  const filteredDrugs = useMemo(() => {
    const catDef = INFUSION_CATS.find((c) => c.key === catFilter);
    return INFUSION_DRUGS.filter((d) => {
      const matchCat =
        catFilter === "all" ||
        (catDef && catDef.match.length > 0 && catDef.match.some((m) => d.category.includes(m)));
      const matchSearch =
        !search ||
        d.name.toLowerCase().includes(search.toLowerCase()) ||
        d.category.toLowerCase().includes(search.toLowerCase()) ||
        d.indication.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [search, catFilter]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: BG }]} edges={["top"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
      >
        {/* ── HEADER ── */}
        <View style={[styles.header, { backgroundColor: CARD, borderBottomColor: BORDER }]}>
          <TouchableOpacity
            onPress={openDrawer}
            style={[styles.hamburgerBtn, { backgroundColor: isDark ? "#041B16" : "#E8F4F9" }]}
            activeOpacity={0.7}
          >
            <Feather name="menu" size={20} color={isDark ? "#83ACA1" : C.tint} />
          </TouchableOpacity>
          <View style={styles.headerLeft}>
            <Text style={[styles.headerTitle, { color: TEXT, fontSize: Math.round(20 * textScale) }]} numberOfLines={1}>
              Infusions
            </Text>
            <Text style={[styles.headerSubtitle, { color: MUTED }]} numberOfLines={1}>
              PICU infusions • Harriet Lane 24e where it covers the drug; unit practice labelled
            </Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={[styles.nightBtn, { backgroundColor: isDark ? "#041B16" : "#E8F4F9" }]}
              onPress={toggleDark}
              activeOpacity={0.8}
            >
              <Feather name={isDark ? "sun" : "moon"} size={15} color={isDark ? "#F6E05E" : C.tint} />
            </TouchableOpacity>
            <View style={styles.weightBadge}>
              <Text style={[styles.weightLabel, { color: C.tint }]}>WT ({weightUnit.toUpperCase()})</Text>
              <TextInput
                style={[styles.weightInput, { color: C.tint, borderColor: C.tint, backgroundColor: C.tint + "10" }]}
                value={weight}
                onChangeText={setWeight}
                keyboardType="decimal-pad"
                placeholder="—"
                placeholderTextColor={C.textMuted}
                selectTextOnFocus
              />
            </View>
          </View>
        </View>

        {weight.trim() !== "" && !weightConfirmed && (
          <Text style={{ color: "#B91C1C", fontWeight: "700", fontSize: 12, paddingHorizontal: 16, paddingBottom: 6 }} accessibilityRole="alert">
            Weight "{weight}" {weightUnit} is not a plausible paediatric weight — infusions do NOT use it. Re-check decimal/unit.
          </Text>
        )}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={{ paddingBottom: 130 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Drug selection section ── */}
          <View style={[styles.section, { backgroundColor: CARD, borderColor: BORDER }]}>
            <View style={styles.sectionHeader}>
              <View style={[styles.stepBadge, { backgroundColor: C.tint }]}>
                <Feather name="activity" size={14} color="#fff" />
              </View>
              <Text style={[styles.sectionTitle, { color: TEXT }]}>Select Drug</Text>
              <Text style={[styles.stepHint, { color: MUTED }]}>{filteredDrugs.length} available</Text>
            </View>

            {/* Category filter chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catChipList}
            >
              {INFUSION_CATS.map((cat) => {
                const isActive = catFilter === cat.key;
                return (
                  <TouchableOpacity
                    key={cat.key}
                    onPress={() => {
                      setCatFilter(cat.key as InfusionCatKey);
                      setSearch("");
                    }}
                    style={[
                      styles.catChip,
                      {
                        backgroundColor: isActive ? cat.color : isDark ? "#1D5243" : "#F1F5F9",
                        borderColor: isActive ? cat.color : "transparent",
                      },
                    ]}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.catChipText, { color: isActive ? "#FFFFFF" : MUTED }]}>
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Search bar */}
            <View style={[styles.drugSearchBar, { backgroundColor: isDark ? "#041B16" : "#EBF5FB" }]}>
              <Feather name="search" size={15} color={isDark ? "#4D6E88" : C.tint} />
              <TextInput
                style={[styles.drugSearchInput, { color: TEXT }]}
                value={search}
                onChangeText={setSearch}
                placeholder="Search dopamine, fentanyl, rocuronium…"
                placeholderTextColor={MUTED}
                returnKeyType="search"
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch("")}>
                  <Feather name="x" size={15} color={MUTED} />
                </TouchableOpacity>
              )}
            </View>

            {/* Drug pill grid — tap to navigate */}
            {filteredDrugs.length === 0 ? (
              <View style={styles.noDrugWrap}>
                <Feather name="search" size={28} color={MUTED} />
                <Text style={[styles.noDrugText, { color: MUTED }]}>No drugs match "{search}"</Text>
              </View>
            ) : (
              <View style={styles.drugPillGrid}>
                {filteredDrugs.map((drug) => (
                  <TouchableOpacity
                    key={drug.id}
                    onPress={() => router.push({ pathname: "/infusion/[id]", params: { id: drug.id } })}
                    style={[
                      styles.drugPill,
                      {
                        backgroundColor: isDark ? "#1A2F4E" : "#F1F5F9",
                        borderColor: isDark ? "#2D4A6B" : "#E2E8F0",
                      },
                    ]}
                    activeOpacity={0.72}
                  >
                    <View style={[styles.drugPillDot, { backgroundColor: drug.color }]} />
                    <Text
                      style={[styles.drugPillText, { color: isDark ? "#C9E8DF" : "#1E293B", fontSize: Math.round(13 * textScale), lineHeight: Math.round(17 * textScale) }]}
                      numberOfLines={2}
                    >
                      {drug.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Empty / hint state */}
          <View style={styles.hintState}>
            <Feather name="activity" size={44} color={C.tint + "33"} />
            <Text style={[styles.hintTitle, { color: TEXT }]}>
              {INFUSION_DRUGS.length} PICU infusion drugs
            </Text>
            <Text style={[styles.hintSubtitle, { color: MUTED }]}>
              Tap any drug above to open its calculator. Every calculator checks the dose
              against its displayed range and absolute caps, and shows the stock vial
              used for the draw-up volume — check it matches your vial label.
            </Text>
          </View>

          <ProfessionalFooter />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flex: 1 },
  hamburgerBtn: {
    width: 48, height: 48, borderRadius: 19,
    alignItems: "center", justifyContent: "center",
    flexShrink: 0, marginRight: 6,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  headerLeft: { flex: 1, minWidth: 0, marginRight: 8 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 0 },
  headerTitle: { fontSize: 20, fontWeight: "800", letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 11, marginTop: 2 },
  nightBtn: { width: 48, height: 48, borderRadius: 17, justifyContent: "center", alignItems: "center" },
  weightBadge: { alignItems: "center", width: 80 },
  weightLabel: { fontSize: 9, fontWeight: "700", letterSpacing: 0.5, marginBottom: 2 },
  weightInput: {
    borderWidth: 2, borderRadius: 12,
    paddingHorizontal: 10, minHeight: 52,
    fontSize: 19, fontWeight: "800", width: 80, textAlign: "center",
  },
  section: {
    marginHorizontal: 14,
    marginTop: 12,
    borderRadius: 20,
    padding: 18,
    borderWidth: 0,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.10, shadowRadius: 16 },
      android: { elevation: 4 },
      web: { boxShadow: "0 4px 20px rgba(0,0,0,0.08)" },
    }),
  },
  sectionHeader: { flexDirection: "row", alignItems: "center", marginBottom: 14, gap: 10 },
  stepBadge: { width: 26, height: 26, borderRadius: 13, justifyContent: "center", alignItems: "center" },
  sectionTitle: { fontSize: 16, fontWeight: "700", flex: 1 },
  stepHint: { fontSize: 11 },
  catChipList: { gap: 7, paddingBottom: 10, paddingTop: 4 },
  catChip: { paddingHorizontal: 14, minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: 24, borderWidth: 1.5 },
  catChipText: { fontSize: 12, fontWeight: "600" },
  drugSearchBar: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 12, minHeight: 56,
    borderRadius: 12, marginBottom: 10,
  },
  drugSearchInput: { flex: 1, fontSize: 16, padding: 0 },
  drugPillGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  drugPill: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, minHeight: 52,
    borderRadius: 12, borderWidth: 1.5,
    minWidth: "46%", flexGrow: 1, flexShrink: 1, flexBasis: "46%",
  },
  drugPillDot: { width: 7, height: 7, borderRadius: 4, flexShrink: 0 },
  drugPillText: { fontSize: 13, fontWeight: "600", flexShrink: 1, lineHeight: 17 },
  noDrugWrap: { alignItems: "center", paddingVertical: 24, gap: 8, width: "100%" },
  noDrugText: { fontSize: 14, fontStyle: "italic", textAlign: "center" },
  hintState: { alignItems: "center", paddingTop: 28, paddingHorizontal: 24, gap: 8 },
  hintTitle: { fontSize: 16, fontWeight: "700", marginTop: 8 },
  hintSubtitle: { fontSize: 13, textAlign: "center" },
});
