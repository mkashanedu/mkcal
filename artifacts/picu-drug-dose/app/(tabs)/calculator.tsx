import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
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

import Colors from "@/constants/colors";
import { CATEGORIES, DRUGS, DrugCategory } from "@/constants/allDrugs";
import { useTheme } from "@/context/ThemeContext";
import { usePreferences } from "@/context/PreferencesContext";
import { useFavorites } from "@/context/FavoritesContext";
import { MAX_WEIGHT_KG, MIN_WEIGHT_KG, useWeight } from "@/context/WeightContext";
import { SamePatientCorrection } from "@/components/SamePatientCorrection";
import { useDrawer } from "@/context/DrawerContext";
import { ProfessionalFooter } from "@/components/ProfessionalFooter";
import { matchesDrugQuery } from "@/lib/search";
import { isPlausibleAgeYears, strictNumber } from "@/lib/plausibility";
import { conditionForQuery, drugIdsForConditionQuery } from "@/lib/indications";
import { StarButton } from "@/components/StarButton";

/** Human label for a dose row's basis (Domain A data) — shown on every
 *  dose row so a per-day total / infusion rate / non-calculable regimen
 *  can never be read as a single weight-based dose. */
function doseBasisLabel(dose: { doseBasis?: string; calculable?: boolean }): string | null {
  if (dose.calculable === false || dose.doseBasis === "non-calculable")
    return "NOT CALCULATED — table / weight-band regimen: see notes";
  switch (dose.doseBasis) {
    case "per-day": return "DAILY TOTAL — not a single dose";
    case "per-hour": return "Infusion rate — per hour";
    case "per-minute": return "Infusion rate — per minute";
    case "bsa": return "BSA-based — not calculated from weight";
    case "fixed": return "Fixed dose";
    case "per-dose": return "Per dose";
    default: return null;
  }
}

const QUICK_WEIGHTS = [0.5, 1, 2, 3, 5, 8, 10, 15, 20, 25, 30, 40, 50, 70, 100, 150];
const LBS_TO_KG = 0.453592;

export default function CalculatorScreen() {
  const insets = useSafeAreaInsets();
  const { isDark, toggleDark } = useTheme();
  const { textScale } = usePreferences();
  const colors = Colors.light;
  const {
    weight,
    setWeight,
    weightInput,
    setWeightInput,
    resetWeight,
    ageInput: storedAgeInput,
    setAgeInput: setStoredAgeInput,
    ageConfirmed,
    weightUnit,
    setWeightUnit,
    weightConfirmed,
    ageUnit: storedAgeUnit,
    setAgeUnit: setStoredAgeUnit,
  } = useWeight();
  const { isFav, toggleFav } = useFavorites();
  const { openDrawer } = useDrawer();

  const [selectedCategory, setSelectedCategory] = useState<DrugCategory | null>(null);
  const [search, setSearch] = useState("");
  // Weight text/unit live ONLY in WeightContext (loop7-2 W1): a local
  // lbs field let this screen confirm 20 kg while emergency still
  // synced stale "10" kg text. Warning/error derive from context.
  const enteredKg = weightUnit === "kg" ? strictNumber(weightInput) : strictNumber(weightInput) * LBS_TO_KG;
  const weightWarning = weightInput.trim() !== "" && Number.isFinite(enteredKg) && enteredKg > 0 && (enteredKg > MAX_WEIGHT_KG || enteredKg < MIN_WEIGHT_KG);
  const weightError = weightInput.trim() !== "" && !weightConfirmed && !weightWarning ? `Enter a valid positive weight in ${weightUnit}.` : "";
  // Local age text: entered-but-implausible stays visible + warned
  // (context unconfirms it; deriving the field from confirmed state
  // made "100" vanish silently).
  const [ageInput, setAgeInputLocal] = useState(storedAgeInput);
  // Follow context whenever it differs (profile switch to age-unknown
  // clears; another surface's entry replaces) — self-typing sets both
  // to the same text, so implausible local text stays visible (M1).
  useEffect(() => { setAgeInputLocal((cur) => (cur === storedAgeInput ? cur : storedAgeInput)); }, [storedAgeInput]);
  const ageUnit = storedAgeUnit === "years" ? "yrs" : "mths";
  const topPadding = insets.top;
  const enteredAgeYears = ageUnit === "yrs" ? strictNumber(ageInput) : strictNumber(ageInput) / 12;
  const ageEnteredImplausible = ageInput.trim() !== "" && !isPlausibleAgeYears(enteredAgeYears);

  function handleAgeChange(text: string) {
    setAgeInputLocal(text);
    setStoredAgeInput(text); // central: months->years + confirm/unconfirm atomically
  }

  function handleAgeUnitChange(nextUnit: "yrs" | "mths") {
    setStoredAgeUnit(nextUnit === "yrs" ? "years" : "months"); // central converts text
  }

  function handleWeightChange(text: string) {
    // Central typing path: raw text preserved exactly (no keyboard
    // fight), numeric kg + confirmed update in the same transition,
    // in whichever unit is displayed (lbs included — W1b).
    setWeightInput(text);
  }

  function handleUnitToggle(unit: "kg" | "lbs") {
    setWeightUnit(unit); // central converts the displayed text
  }

  function handleReset() {
    resetWeight();
  }

  const displayInput = weightInput;
  const visibleWeightError = weightError;

  const drugsToShow = useMemo(() => {
    // Indication search: if the query names a condition (seizure, shock,
    // anaphylaxis…), its curated drug group also matches.
    const conditionIds = drugIdsForConditionQuery(search);
    return DRUGS.filter((d) => {
      const matchCat = !selectedCategory || d.category === selectedCategory;
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        conditionIds.has(d.id) ||
        matchesDrugQuery(
          [d.name, d.genericName ?? "", ...(d.indications ?? [])],
          search
        );
      return matchCat && matchSearch;
    });
  }, [selectedCategory, search]);

  const activeCondition = conditionForQuery(search);

  const categories = Object.entries(CATEGORIES) as [DrugCategory, typeof CATEGORIES[DrugCategory]][];

  return (
    <View style={[styles.container, { backgroundColor: isDark ? "#06231D" : "#F0F4F8" }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: topPadding + 12,
            backgroundColor: isDark ? "#041B16" : "#FFFFFF",
          },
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
            <Feather name="menu" size={20} color={isDark ? "#83ACA1" : Colors.light.tint} />
          </TouchableOpacity>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              style={[
                styles.headerTitle,
                { color: isDark ? "#FFFFFF" : "#0D1B2A", fontFamily: "Inter_700Bold", fontSize: Math.round(24 * textScale) },
              ]}
              numberOfLines={1}
            >
              Drug Calculator
            </Text>
            <Text
              style={[
                styles.headerSubtitle,
                { color: isDark ? "#83ACA1" : "#5B6B7C", fontFamily: "Inter_400Regular" },
              ]}
            >
              Pediatric Clinical Guide • References shown per drug • {DRUGS.length} drug entries
            </Text>
          </View>
          <TouchableOpacity
            onPress={toggleDark}
            style={[
              styles.nightToggle,
              { backgroundColor: isDark ? "#1D5243" : "#F0F4F8" },
            ]}
            activeOpacity={0.7}
          >
            <Feather
              name={isDark ? "sun" : "moon"}
              size={18}
              color={isDark ? "#FFD700" : "#4A5568"}
            />
            <Text
              style={[
                styles.nightToggleText,
                { color: isDark ? "#FFD700" : "#4A5568", fontFamily: "Inter_500Medium" },
              ]}
            >
              {isDark ? "Day" : "Night"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Compact 2-row input grid: Weight + Age */}
        <View style={[styles.inputGrid, { backgroundColor: isDark ? "#1D5243" : "#F8FAFC" }]}>
          {/* Row 1 — Weight */}
          <View style={styles.inputRow}>
            <Feather name="user" size={13} color={colors.tint} />
            <Text style={[styles.inputRowLabel, { color: isDark ? "#C9E8DF" : "#4A5568", fontFamily: "Inter_500Medium" }]}>
              Weight
            </Text>
            <TextInput
              style={[
                styles.compactInput,
                {
                  color: visibleWeightError || weightWarning ? "#E53E3E" : isDark ? "#FFFFFF" : "#0D1B2A",
                  backgroundColor: isDark ? "#041B16" : "#FFFFFF",
                  fontFamily: "Inter_700Bold",
                  borderColor: visibleWeightError || weightWarning ? "#E53E3E" : "transparent",
                  borderWidth: visibleWeightError || weightWarning ? 1.5 : 0,
                },
              ]}
              value={displayInput}
              onChangeText={handleWeightChange}
              keyboardType="decimal-pad"
              selectTextOnFocus
              maxLength={6}
              placeholder="–"
              placeholderTextColor={isDark ? "#4D6E88" : "#CBD5E0"}
            />
            <View style={[styles.pillGroup, { backgroundColor: isDark ? "#041B16" : "#E8EDF2" }]}>
              {(["kg", "lbs"] as const).map((u) => (
                <TouchableOpacity
                  key={u}
                  onPress={() => handleUnitToggle(u)}
                  style={[styles.pill, weightUnit === u && { backgroundColor: colors.tint }]}
                >
                  <Text style={[styles.pillText, { color: weightUnit === u ? "#fff" : isDark ? "#83ACA1" : "#4A5568", fontFamily: "Inter_600SemiBold" }]}>
                    {u}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {weightUnit === "lbs" && weight > 0 && (
              <Text style={[styles.convText, { color: colors.tint, fontFamily: "Inter_600SemiBold" }]}>
                ={weight}kg
              </Text>
            )}
            <View style={styles.resetMiniSpacer} />
            <TouchableOpacity onPress={handleReset} style={styles.resetMini} activeOpacity={0.7}>
              <Feather name="rotate-ccw" size={12} color={isDark ? "#83ACA1" : "#4A5568"} />
            </TouchableOpacity>
          </View>

          {visibleWeightError ? (
            <Text style={styles.weightWarning}>
              {visibleWeightError} Weight-based calculations are disabled until corrected.
            </Text>
          ) : weightWarning ? (
            <Text style={styles.weightWarning}>
              ⚠ Outside the plausible {MIN_WEIGHT_KG}–{MAX_WEIGHT_KG} kg range. Re-check for a decimal/unit slip. This is NOT a confirmed patient weight; weight-based calculations are disabled until corrected.
            </Text>
          ) : null}

          {/* Quick weight pills — directly under Weight, labelled kg, so they
              can never be read as age chips (2026-12-22 second-review fix) */}
          <Text style={{ color: isDark ? "#83ACA1" : "#5B6B7C", fontFamily: "Inter_600SemiBold", fontSize: 11, marginTop: 6 }}>
            Quick weight (kg)
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickWeightList}
          >
            {QUICK_WEIGHTS.map((w) => (
              <Pressable
                key={w}
                onPress={() => setWeight(w)} // central syncs text in current unit
                style={[
                  styles.quickWeightBtn,
                  {
                    backgroundColor: weight === w ? colors.tint : isDark ? "#0D1B2A" : "#FFFFFF",
                    borderColor: weight === w ? colors.tint : isDark ? "#1D5243" : "#E2E8F0",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.quickWeightText,
                    {
                      color: weight === w ? "#FFFFFF" : isDark ? "#83ACA1" : "#4A5568",
                      fontFamily: weight === w ? "Inter_600SemiBold" : "Inter_400Regular",
                    },
                  ]}
                >
                  {w} kg
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          <SamePatientCorrection isDark={isDark} />
          {/* Row 2 — Age */}
          <View style={styles.inputRow}>
            <Feather name="clock" size={13} color={colors.tint} />
            <Text style={[styles.inputRowLabel, { color: isDark ? "#C9E8DF" : "#4A5568", fontFamily: "Inter_500Medium" }]}>
              Age
            </Text>
            <TextInput
              style={[
                styles.compactInput,
                {
                  color: isDark ? "#FFFFFF" : "#0D1B2A",
                  backgroundColor: isDark ? "#041B16" : "#FFFFFF",
                  fontFamily: "Inter_700Bold",
                },
              ]}
              value={ageInput}
              onChangeText={handleAgeChange}
              keyboardType="decimal-pad"
              selectTextOnFocus
              maxLength={4}
              placeholder="–"
              placeholderTextColor={isDark ? "#4D6E88" : "#CBD5E0"}
            />
            <View style={[styles.pillGroup, { backgroundColor: isDark ? "#041B16" : "#E8EDF2" }]}>
              {(["yrs", "mths"] as const).map((u) => (
                <TouchableOpacity
                  key={u}
                  onPress={() => handleAgeUnitChange(u)}
                  style={[styles.pill, ageUnit === u && { backgroundColor: colors.tint }]}
                >
                  <Text style={[styles.pillText, { color: ageUnit === u ? "#fff" : isDark ? "#83ACA1" : "#4A5568", fontFamily: "Inter_600SemiBold" }]}>
                    {u}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {ageEnteredImplausible && (
            <Text style={styles.weightWarning}>
              ⚠ Age "{ageInput}" {ageUnit} is outside the plausible paediatric range (0–18 years / 0–216 months) — re-check years vs months. Age-based figures are not shown for an implausible age.
            </Text>
          )}

        </View>

        {/* Search bar */}
        <View style={[styles.searchBar, { backgroundColor: isDark ? "#0B352B" : "#FFFFFF", borderWidth: 1.5, borderColor: isDark ? "#1D5243" : "#DCE7EF" }]}>
          <Feather name="search" size={18} color={isDark ? "#2DD4BF" : Colors.light.tint} />
          <TextInput
            style={[styles.searchInput, { color: isDark ? "#FFFFFF" : "#0D1B2A", fontFamily: "Inter_400Regular" }]}
            placeholder="Search drugs, indications..."
            placeholderTextColor={isDark ? "#83ACA1" : "#5B6B7C"}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")} accessibilityRole="button" accessibilityLabel="Clear search" style={{ width: 48, height: 48, alignItems: "center", justifyContent: "center", marginRight: -8 }}>
              <Feather name="x" size={16} color={isDark ? "#83ACA1" : "#5B6B7C"} />
            </Pressable>
          )}
        </View>

        {/* Category filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catList}
        >
          <Pressable
            onPress={() => setSelectedCategory(null)}
            style={[
              styles.catChip,
              {
                backgroundColor: selectedCategory === null ? colors.tint : isDark ? "#1D5243" : "#F0F4F8",
              },
            ]}
          >
            <Text
              style={[
                styles.catChipText,
                {
                  color: selectedCategory === null ? "#fff" : isDark ? "#83ACA1" : "#4A5568",
                  fontFamily: "Inter_500Medium",
                },
              ]}
            >
              All
            </Text>
          </Pressable>
          {categories.map(([key, val]) => (
            <Pressable
              key={key}
              onPress={() => setSelectedCategory(key)}
              style={[
                styles.catChip,
                {
                  backgroundColor:
                    selectedCategory === key ? val.color : isDark ? "#1D5243" : "#F0F4F8",
                },
              ]}
            >
              <Text
                style={[
                  styles.catChipText,
                  {
                    color: selectedCategory === key ? "#fff" : isDark ? "#83ACA1" : "#4A5568",
                    fontFamily: "Inter_500Medium",
                  },
                ]}
              >
                {val.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Scrollable content — flex:1 so it fills all remaining space */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 84 : 90) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Condition banner — when the search names a condition (DKA, sepsis…),
            label it clearly above the medicines that belong to its group. */}
        {activeCondition ? (
          <View
            style={{
              paddingVertical: 9,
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
            <Text style={{ fontSize: 15, fontWeight: "800", color: isDark ? "#FFFFFF" : "#0D1B2A", marginTop: 1 }}>
              {activeCondition.label}
            </Text>
            <Text style={{ fontSize: 11, color: isDark ? "#83ACA1" : "#64748B", marginTop: 1 }}>
              Medicines for this condition are included in the list below.
            </Text>
          </View>
        ) : null}

        {/* Drug list */}
        {drugsToShow.length === 0 ? (
          <View style={{ alignItems: "center", paddingVertical: 30, gap: 8 }}>
            <Feather name="search" size={26} color={isDark ? "#83ACA1" : "#94A3B8"} />
            <Text style={{ fontSize: 14, fontWeight: "700", color: isDark ? "#FFFFFF" : "#0D1B2A" }}>
              No drugs match your search
            </Text>
            <Text style={{ fontSize: 12, color: isDark ? "#83ACA1" : "#64748B", textAlign: "center", lineHeight: 17 }}>
              Try a drug name, brand name or condition — e.g. adrenaline, ventolin, sepsis.
            </Text>
          </View>
        ) : null}
        {drugsToShow.map((drug) => {
          const cat = CATEGORIES[drug.category];
          return (
            <View
              key={drug.id}
              style={[
                styles.drugBlock,
                { backgroundColor: isDark ? "#0B352B" : "#FFFFFF" },
              ]}
            >
              <View style={styles.drugBlockHeader}>
                {/* Tappable area → full drug detail (Harriet Lane/Nelson's) */}
                <TouchableOpacity
                  style={styles.drugBlockTapArea}
                  onPress={() => router.push({ pathname: "/drug/[id]", params: { id: drug.id } })}
                  activeOpacity={0.75}
                >
                  <View style={[styles.catStripe, { backgroundColor: cat.color }]} />
                  <View style={{ flex: 1 }}>
                    <View style={styles.drugNameRow}>
                      <Text
                        style={[
                          styles.drugBlockName,
                          { color: isDark ? "#FFFFFF" : "#0D1B2A", fontFamily: "Inter_600SemiBold", fontSize: Math.round(15 * textScale) },
                        ]}
                      >
                        {drug.name}
                      </Text>
                      {drug.highAlert && (
                        <View style={styles.highAlertBadge}>
                          <Text style={styles.highAlertText}>⚠ HIGH ALERT</Text>
                        </View>
                      )}
                    </View>
                    {drug.genericName ? (
                      <Text
                        style={[
                          styles.drugBlockGeneric,
                          { color: isDark ? "#83ACA1" : "#5B6B7C", fontFamily: "Inter_400Regular", fontSize: Math.round(12 * textScale) },
                        ]}
                      >
                        {drug.genericName}
                      </Text>
                    ) : null}
                    {drug.doses.some((d) => d.calculable === false || d.doseBasis === "bsa" || d.doseBasis === "non-calculable") ? (
                      <Text style={{ color: "#B45309", fontFamily: "Inter_600SemiBold", fontSize: Math.round(11 * textScale), marginTop: 2 }}>
                        ⚠ Some regimens not calculated — see notes on drug page
                      </Text>
                    ) : drug.doses.some((d) => d.doseBasis === "per-day") ? (
                      <Text style={{ color: "#B45309", fontFamily: "Inter_600SemiBold", fontSize: Math.round(11 * textScale), marginTop: 2 }}>
                        Includes daily-total (per-day) dosing — not a single dose
                      </Text>
                    ) : null}
                  </View>
                  <View style={[styles.catTag, { backgroundColor: cat.color + "22" }]}>
                    <Text style={[styles.catTagText, { color: cat.color, fontFamily: "Inter_500Medium" }]}>
                      {cat.label}
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={16} color={cat.color} style={{ marginLeft: 4 }} />
                </TouchableOpacity>
                <StarButton
                  isFav={isFav(drug.id)}
                  onToggle={() =>
                    toggleFav({
                      id: drug.id,
                      type: "drug",
                      label: drug.name,
                      color: cat.color,
                      category: cat.label,
                    })
                  }
                  size={18}
                  color={cat.color}
                />
              </View>

            </View>
          );
        })}
        <ProfessionalFooter />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hamburgerBtn: {
    width: 48, height: 48,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    marginTop: 4,
    marginRight: 4,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 14,
    gap: 10,
  },
  headerTitle: { fontSize: 24, letterSpacing: -0.5, marginBottom: 2 },
  headerSubtitle: { fontSize: 13 },
  nightToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    minHeight: 48,
    borderRadius: 24,
    marginTop: 4,
    flexShrink: 0,
  },
  nightToggleText: { fontSize: 13 },
  // Compact 2-row input grid
  inputGrid: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
    gap: 8,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  inputRowLabel: {
    fontSize: 12,
    width: 44,
  },
  compactInput: {
    width: 78,
    height: 52,
    borderRadius: 8,
    paddingHorizontal: 6,
    fontSize: 17,
    textAlign: "center",
  },
  pillGroup: {
    flexDirection: "row",
    borderRadius: 8,
    padding: 2,
    gap: 2,
  },
  // O2: kg/lbs and yrs/mths are safety-critical taps — they were
  // ~20 px tall. 48 px, readable text.
  pill: {
    paddingHorizontal: 14,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
  pillText: { fontSize: 13 },
  convText: { fontSize: 11 },
  resetMiniSpacer: { flex: 1 },
  resetMini: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  weightWarning: {
    fontSize: 12,
    lineHeight: 17,
    color: "#E53E3E",
    fontWeight: "700",
    marginLeft: 4,
  },
  quickWeightList: { gap: 5, paddingTop: 2 },
  quickWeightBtn: {
    minWidth: 52,
    height: 48,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  quickWeightText: { fontSize: 12 },
  catList: { gap: 6, paddingBottom: 10 },
  catChip: { paddingHorizontal: 14, minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: 24 },
  catChipText: { fontSize: 12 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
    paddingHorizontal: 12,
    minHeight: 56,
    borderRadius: 12,
  },
  searchInput: { flex: 1, fontSize: 16, padding: 0 },
  scrollContent: { padding: 12, gap: 10 },

  // Drug blocks
  drugBlock: {
    borderRadius: 14,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    marginBottom: 10,
  },
  drugBlockHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 0,
  },
  drugBlockTapArea: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 10,
  },
  catStripe: { width: 4, height: 40, borderRadius: 2, flexShrink: 0 },
  drugNameRow: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  drugBlockName: { fontSize: 15 },
  highAlertBadge: {
    backgroundColor: "#FEF3C7",
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  highAlertText: {
    fontSize: 9,
    color: "#92400E",
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  drugBlockGeneric: { fontSize: 12, marginTop: 1 },
  catTag: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, flexShrink: 0 },
  catTagText: { fontSize: 10 },
  doseRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 12,
    paddingTop: 10,
    gap: 8,
  },
  doseLeft: { flex: 1, gap: 4 },
  routeBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  inPill: {
    fontSize: 9,
    color: "#D4500A",
    backgroundColor: "#FF6B0033",
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
    letterSpacing: 0.3,
  },
  routeText: { fontSize: 11 },
  freqText: { fontSize: 11 },
  noteText: { fontSize: 11, lineHeight: 16 },
  doseRight: { alignItems: "flex-end", maxWidth: 160, gap: 2 },
  calcDose: { fontSize: 16, textAlign: "right" },
  doseRange: { fontSize: 11, textAlign: "right" },
  maxDose: { fontSize: 11, textAlign: "right" },
  adultMaxAlert: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#FEE2E2",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 5,
    marginTop: 2,
  },
  adultMaxAlertText: {
    fontSize: 9,
    color: "#B91C1C",
    letterSpacing: 0.1,
  },
});
