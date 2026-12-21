/**
 * Full-screen infusion calculator for a specific drug.
 * Drug is pre-loaded by ID from the route param.
 * Steps 2–4 + result + notes/warnings (same logic as the original inline calculator).
 */
import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Platform,
  Animated,
  KeyboardAvoidingView,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { goBack } from "@/lib/nav";

import { useWeight, usePatientChangeReset } from "@/context/WeightContext";
import { useTheme } from "@/context/ThemeContext";
import { useFavorites } from "@/context/FavoritesContext";
import { StarButton } from "@/components/StarButton";
import {
  INFUSION_DRUGS,
  InfusionUnit,
  RecipeResult,
  ConcentrationUnit,
  calculateInfusionRate,
  convertDoseUnit,
  evaluateGuardrails,
  resolveInfusionRange,
  formatConcentration,
  formatDoseValue,
  formatRate,
  prepBaseConcentration,
  computeRecipe,
} from "@/constants/infusions";
import { ProfessionalFooter } from "@/components/ProfessionalFooter";
import Colors from "@/constants/colors";

const C = Colors.light;

const SYRINGE_SIZES = [10, 20, 30, 40, 50] as const;

const VOLUME_PRESETS = [
  { label: "10 mL", sublabel: "Small",    value: "10" },
  { label: "20 mL", sublabel: "Medium",   value: "20" },
  { label: "50 mL", sublabel: "Standard", value: "50" },
  { label: "100 mL",sublabel: "Large",    value: "100" },
];

type ConcMode = "standard" | "dilution";

// ── Sub-components ────────────────────────────────────────────────────────────
function ResultDetail({ label, value, textColor, mutedColor }: { label: string; value: string; textColor: string; mutedColor: string }) {
  return (
    <View style={styles.resultDetail}>
      <Text style={[styles.resultDetailLabel, { color: mutedColor }]}>{label}</Text>
      <Text style={[styles.resultDetailValue, { color: textColor }]}>{value}</Text>
    </View>
  );
}

function RecipeCard({ recipe, drug, diluent, vialLabel, isDark, vialConfirmed }: { recipe: RecipeResult; drug: any; diluent: string; vialLabel: string; isDark: boolean; vialConfirmed: boolean }) {
  const MUTED = isDark ? "#83ACA1" : C.textMuted;
  const SEC   = isDark ? "#83ACA1" : C.textSecondary;
  const TEXT  = isDark ? "#C9E8DF" : C.text;
  const BORDER = isDark ? "#1D5243" : C.border;
  const drugMLStr  = recipe.drugML < 0.1 ? recipe.drugML.toFixed(3) : recipe.drugML < 10 ? recipe.drugML.toFixed(2) : recipe.drugML.toFixed(1);
  const diluentMLStr = recipe.diluentML < 1 ? recipe.diluentML.toFixed(2) : recipe.diluentML.toFixed(1);
  return (
    <View style={[styles.recipeCard, { borderColor: drug.color, backgroundColor: drug.color + "0A" }]}>
      <View style={styles.recipeHeader}>
        <Feather name="clipboard" size={14} color={drug.color} />
        <Text style={[styles.recipeTitle, { color: drug.color }]}>Preparation — {recipe.syringeML} mL {recipe.syringeML > 50 ? "bag/container" : "syringe"}{recipe.undiluted ? " (undiluted)" : ""}</Text>
      </View>
      <View style={styles.recipeIngredients}>
        <View style={[styles.recipeItem, { backgroundColor: drug.color + "15", borderColor: drug.color + "40" }]}>
          <Feather name="droplet" size={11} color={drug.color} />
          <Text style={[styles.recipeItemLabel, { color: drug.color }]}>{drug.name}</Text>
          <Text style={[styles.recipeItemSub, { color: SEC }]}>({vialLabel})</Text>
          <Text style={[styles.recipeItemValue, { color: drug.color }]}>{vialConfirmed || recipe.undiluted ? `${drugMLStr} mL` : "— mL"}</Text>
          <Text style={[styles.recipeItemAmt, { color: MUTED }]}>{recipe.totalAmountStr}{vialConfirmed || recipe.undiluted ? "" : " (confirm vial ↓)"}</Text>
        </View>
        <View style={styles.recipePlusCol}><Text style={[styles.recipePlus, { color: MUTED }]}>+</Text></View>
        <View style={[styles.recipeItem, { backgroundColor: "#2563EB18", borderColor: "#2563EB40" }]}>
          <Feather name="droplet" size={11} color="#2563EB" />
          <Text style={[styles.recipeItemLabel, { color: "#2563EB" }]}>{diluent}</Text>
          <Text style={[styles.recipeItemSub, { color: SEC }]}>(diluent)</Text>
          <Text style={[styles.recipeItemValue, { color: "#2563EB" }]}>{diluentMLStr} mL</Text>
          <Text style={[styles.recipeItemAmt, { color: MUTED }]}>to fill</Text>
        </View>
        <View style={styles.recipePlusCol}><Text style={[styles.recipePlus, { color: MUTED }]}>=</Text></View>
        <View style={[styles.recipeItem, { backgroundColor: isDark ? "#041B16" : "#F8FAFD", borderColor: BORDER }]}>
          <Feather name="circle" size={11} color={SEC} />
          <Text style={[styles.recipeItemLabel, { color: TEXT }]}>Total</Text>
          <Text style={[styles.recipeItemSub, { color: MUTED }]}>(syringe)</Text>
          <Text style={[styles.recipeItemValue, { color: TEXT }]}>{recipe.syringeML} mL</Text>
          <Text style={[styles.recipeItemAmt, { color: MUTED }]}>ready</Text>
        </View>
      </View>
      <View style={[styles.recipeConcBar, { borderTopColor: drug.color + "30" }]}>
        <View style={styles.recipeConcLeft}>
          <Feather name="layers" size={12} color={drug.color} />
          <Text style={[styles.recipeConcLabel, { color: SEC }]}>Final Concentration</Text>
        </View>
        <Text style={[styles.recipeConcValue, { color: drug.color }]}>{recipe.finalConcStr}</Text>
      </View>
      {recipe.rescaled && (
        <View style={styles.recipeWarnRow}>
          <Feather name="alert-triangle" size={11} color="#B7791F" />
          <Text style={styles.recipeWarnText}>RESCALED: labelled preparation is {recipe.sourceVolumeML} mL; shown for a {recipe.syringeML} mL container. Concentration is unchanged but the TOTAL amount differs — label the container with the concentration, not just the total.</Text>
        </View>
      )}
      {recipe.tooSmall && vialConfirmed && (
        <View style={styles.recipeWarnRow}>
          <Feather name="alert-triangle" size={11} color="#B7791F" />
          <Text style={styles.recipeWarnText}>Drug volume is very small ({drugMLStr} mL) — use a tuberculin syringe for precision</Text>
        </View>
      )}
    </View>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function InfusionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    weightInput: weight,
    setWeightInput: setWeight,
    weight: weightKg,
    weightConfirmed,
    weightUnit,
    ageMonths,
  } = useWeight();
  const { isDark } = useTheme();
  const { isFav, toggleFav } = useFavorites();

  const selectedDrug = useMemo(() => INFUSION_DRUGS.find((d) => d.id === id) ?? null, [id]);

  const [selectedConcIdx, setSelectedConcIdx] = useState(0);
  const [doseInput, setDoseInput] = useState(() => selectedDrug ? String(selectedDrug.typicalDose ?? selectedDrug.minDose) : "");
  const [doseUnit, setDoseUnit]   = useState<InfusionUnit>(() => selectedDrug?.primaryUnit ?? "mcg/kg/min");
  const [concMode, setConcMode]   = useState<ConcMode>("standard");
  const [dilutionAmount, setDilutionAmount] = useState("");
  const [dilutionUnit, setDilutionUnit] = useState<ConcentrationUnit>("mg");
  const [dilutionVol_mL, setDilutionVol_mL]   = useState("50");
  const [syringeML, setSyringeML] = useState<number>(50);
  const [vialConfirmed, setVialConfirmed] = useState(false);
  const [vialConcInput, setVialConcInput] = useState("");
  const [guardConfirmed, setGuardConfirmed] = useState(false);
  const [unitSwitchError, setUnitSwitchError] = useState("");
  const [bandLabel, setBandLabel] = useState<string | undefined>(undefined);
  const resolvedRange = selectedDrug ? resolveInfusionRange(selectedDrug, ageMonths ?? null, bandLabel) : null;
  useEffect(() => { // age/indication band change: dose resets to that band, never carries a wider-band dose
    if (selectedDrug && resolvedRange) { setDoseInput(String(resolvedRange.typicalDose ?? resolvedRange.minDose)); setDoseUnit(selectedDrug.primaryUnit); setGuardConfirmed(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDrug?.id, ageMonths, bandLabel]);
  usePatientChangeReset(() => { // census: infusion dose/dilution/confirmations never carry (M1)
    setDoseInput(selectedDrug ? String(selectedDrug.typicalDose ?? selectedDrug.minDose) : "");
    setDoseUnit(selectedDrug?.primaryUnit ?? "mcg/kg/min");
    setSelectedConcIdx(0); setConcMode("standard");
    setDilutionAmount(""); setDilutionUnit("mg"); setDilutionVol_mL("50"); setSyringeML(50);
    setVialConfirmed(false); setVialConcInput(""); setGuardConfirmed(false); setUnitSwitchError("");
  });

  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // New drug/preparation: default to its LABELLED volume (no silent
    // bag->syringe rescaling), vial confirmation and guardrail
    // confirmation start unset.
    const c = selectedDrug?.standardConcentrations[selectedConcIdx];
    if (c) setSyringeML(c.totalVolume_mL);
    setVialConfirmed(false);
    setVialConcInput("");
    setGuardConfirmed(false);
  }, [selectedDrug, selectedConcIdx]);

  useEffect(() => { setGuardConfirmed(false); }, [doseInput, doseUnit, weight, concMode, dilutionAmount, dilutionUnit, dilutionVol_mL]);

  const BG    = isDark ? "#06231D" : C.background;
  const CARD  = isDark ? "#0B352B" : C.card;
  const BORDER = isDark ? "#1D5243" : C.border;
  const TEXT  = isDark ? "#FFFFFF" : C.text;
  const MUTED = isDark ? "#83ACA1" : C.textMuted;
  const SEC   = isDark ? "#C9E8DF" : C.textSecondary;

  // Canonical confirmed kg only (W1a): strict parse + plausibility
  // happened centrally; "1e2"/1000 kg/lbs text can never compute here.
  const weightNum = weightConfirmed ? weightKg : 0;
  const doseNum   = parseFloat(doseInput) || 0;

  const unitOptions: InfusionUnit[] = selectedDrug
    ? [selectedDrug.primaryUnit, ...(selectedDrug.alternateUnits ?? [])].filter((u, i, a) => a.indexOf(u) === i)
    : ["mcg/kg/min"];

  const isUnitsDrug = !!selectedDrug && selectedDrug.primaryUnit.startsWith("units");
  const dilutionUnitOptions: ConcentrationUnit[] = isUnitsDrug
    ? ["units"]
    : selectedDrug?.mmolPerMg
      ? ["mg", "mcg", "mmol"]
      : ["mg", "mcg"];

  // Base concentration (mg/mL or units/mL) + its family, always unit-typed.
  const concInfo = useMemo((): { basePerML: number; unit: ConcentrationUnit } => {
    if (!selectedDrug) return { basePerML: 0, unit: "mg" };
    if (concMode === "dilution") {
      const amt = parseFloat(dilutionAmount);
      const mL = parseFloat(dilutionVol_mL);
      if (!(amt > 0) || !(mL > 0)) return { basePerML: 0, unit: isUnitsDrug ? "units" : "mg" };
      if (dilutionUnit === "units") return { basePerML: amt / mL, unit: "units" };
      if (dilutionUnit === "mcg") return { basePerML: amt / 1000 / mL, unit: "mcg" };
      if (dilutionUnit === "mmol") {
        // Convert mmol of salt to mg so the base stays mg/mL.
        return selectedDrug.mmolPerMg
          ? { basePerML: amt / selectedDrug.mmolPerMg / mL, unit: "mg" }
          : { basePerML: 0, unit: "mmol" };
      }
      return { basePerML: amt / mL, unit: "mg" };
    }
    return prepBaseConcentration(selectedDrug, selectedConcIdx, weightNum);
  }, [concMode, dilutionAmount, dilutionUnit, dilutionVol_mL, selectedDrug, selectedConcIdx, weightNum, isUnitsDrug]);
  const concentration = concInfo.basePerML;

  const rateMLhr = useMemo(() => {
    if (!doseNum || !concentration) return 0;
    return calculateInfusionRate(doseNum, doseUnit, weightNum, concentration, {
      mmolPerMg: selectedDrug?.mmolPerMg,
    });
  }, [doseNum, doseUnit, weightNum, concentration, selectedDrug]);

  const vialConcOverride = parseFloat(vialConcInput);
  const recipe = useMemo((): RecipeResult | null => {
    if (!selectedDrug || concMode !== "standard") return null;
    return computeRecipe(
      selectedDrug, selectedConcIdx, weightNum, syringeML,
      vialConcOverride > 0 ? vialConcOverride : undefined,
    );
  }, [selectedDrug, selectedConcIdx, weightNum, syringeML, concMode, vialConcOverride]);

  const containerML = concMode === "dilution" ? parseFloat(dilutionVol_mL) || 0 : syringeML;
  const guardrails = useMemo(() => {
    if (!selectedDrug) return null;
    return evaluateGuardrails({
      drug: selectedDrug, dose: doseNum, doseUnit, weightKg: weightNum,
      rateMLhr, containerML, ageMonths: ageMonths ?? null, bandLabel,
    });
  }, [selectedDrug, doseNum, doseUnit, weightNum, rateMLhr, containerML, ageMonths, bandLabel]);
  const guardBlocked = !!guardrails && guardrails.level === "danger" && !guardConfirmed;

  const rateStr   = formatRate(rateMLhr);
  const rateValid = rateMLhr > 0 && isFinite(rateMLhr);

  function handleWeightChange(text: string) {
    setWeight(text); // central atomic sync in displayed unit
  }

  function concDisplay(basePerML: number, unit: ConcentrationUnit = concInfo.unit) {
    return formatConcentration(basePerML, unit);
  }

  function handleUnitSwitch(next: InfusionUnit) {
    if (next === doseUnit || !selectedDrug) return;
    const converted = convertDoseUnit(doseNum, doseUnit, next, weightNum, {
      mmolPerMg: selectedDrug.mmolPerMg,
    });
    if (!isFinite(converted)) {
      setUnitSwitchError(
        weightNum > 0
          ? `Cannot convert ${doseUnit} to ${next} for this drug.`
          : "Enter the patient weight first — converting between per-kg and total units needs it.",
      );
      return;
    }
    setUnitSwitchError("");
    setDoseInput(formatDoseValue(converted));
    setDoseUnit(next);
  }

  const rangeInCurrentUnit = (() => {
    if (!selectedDrug) return null;
    if (doseUnit === selectedDrug.primaryUnit) {
      return { min: resolvedRange?.minDose ?? selectedDrug.minDose, max: resolvedRange?.maxDose ?? selectedDrug.maxDose };
    }
    const min = convertDoseUnit(resolvedRange?.minDose ?? selectedDrug.minDose, selectedDrug.primaryUnit, doseUnit, weightNum, { mmolPerMg: selectedDrug.mmolPerMg });
    const max = convertDoseUnit(resolvedRange?.maxDose ?? selectedDrug.maxDose, selectedDrug.primaryUnit, doseUnit, weightNum, { mmolPerMg: selectedDrug.mmolPerMg });
    return isFinite(min) && isFinite(max) ? { min, max } : null;
  })();

  if (!selectedDrug) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: BG, justifyContent: "center", alignItems: "center" }} edges={["top", "bottom"]}>
        <Feather name="alert-circle" size={36} color={MUTED} />
        <Text style={{ color: MUTED, marginTop: 12, fontSize: 16 }}>Drug not found</Text>
        <TouchableOpacity onPress={() => goBack(router)} style={{ marginTop: 16, padding: 12 }}>
          <Text style={{ color: C.tint, fontWeight: "700" }}>Go back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: BG }]} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
      >
        {/* ── HEADER ── */}
        <View style={[styles.header, { backgroundColor: CARD, borderBottomColor: BORDER }]}>
          <TouchableOpacity onPress={() => goBack(router)} style={[styles.backBtn, { backgroundColor: isDark ? "#1D5243" : "#F0F4F8" }]}>
            <Feather name="arrow-left" size={20} color={isDark ? "#83ACA1" : C.tint} />
          </TouchableOpacity>
          <View style={[styles.drugColorDot, { backgroundColor: selectedDrug.color }]} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.headerTitle, { color: TEXT }]} numberOfLines={2}>{selectedDrug.name}</Text>
            <Text style={[styles.headerSubtitle, { color: MUTED }]} numberOfLines={2}>{selectedDrug.category} · {selectedDrug.indication}</Text>
          </View>
          <View style={styles.headerRight}>
            <StarButton
              isFav={isFav(selectedDrug.id)}
              onToggle={() => toggleFav({ id: selectedDrug.id, type: "infusion", label: selectedDrug.name, color: selectedDrug.color })}
              size={20}
              color={selectedDrug.color}
            />
            <View style={styles.weightBadge}>
              <Text style={[styles.weightLabel, { color: C.tint }]}>WT ({weightUnit.toUpperCase()})</Text>
              <TextInput
                style={[styles.weightInput, { color: C.tint, borderColor: weightNum > 0 ? C.tint : "#DC2626", backgroundColor: C.tint + "10" }]}
                value={weight}
                onChangeText={handleWeightChange}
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
            Weight "{weight}" {weightUnit} is not a plausible paediatric weight — no rate is calculated from it. Re-check decimal/unit.
          </Text>
        )}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={{ paddingBottom: 130 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View style={{ opacity: fadeAnim }}>
            {/* ── STEP 2 — DESIRED DOSE ── */}
            <View style={[styles.section, { backgroundColor: CARD, borderColor: BORDER }]}>
              <View style={styles.stepRow}>
                <View style={[styles.stepBadge, { backgroundColor: selectedDrug.color }]}>
                  <Text style={styles.stepNumber}>2</Text>
                </View>
                <Text style={[styles.stepLabel, { color: TEXT }]}>Desired Dose</Text>
              </View>

              <View style={styles.doseRow}>
                <TouchableOpacity
                  style={[styles.stepBtn, { borderColor: BORDER, backgroundColor: BG }]}
                  onPress={() => {
                    const stepPrimary = selectedDrug.doseStep ?? 0;
                    const step = convertDoseUnit(stepPrimary, selectedDrug.primaryUnit, doseUnit, weightNum, { mmolPerMg: selectedDrug.mmolPerMg });
                    if (isFinite(step)) setDoseInput(formatDoseValue(Math.max(0, doseNum - step)));
                  }}
                >
                  <Feather name="minus" size={16} color={SEC} />
                </TouchableOpacity>
                <TextInput
                  style={[styles.doseInput, { borderColor: selectedDrug.color, color: TEXT }]}
                  value={doseInput}
                  onChangeText={setDoseInput}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  placeholderTextColor={MUTED}
                  selectTextOnFocus
                />
                <TouchableOpacity
                  style={[styles.stepBtn, { borderColor: BORDER, backgroundColor: BG }]}
                  onPress={() => {
                    const stepPrimary = selectedDrug.doseStep ?? 0;
                    const step = convertDoseUnit(stepPrimary, selectedDrug.primaryUnit, doseUnit, weightNum, { mmolPerMg: selectedDrug.mmolPerMg });
                    if (isFinite(step)) setDoseInput(formatDoseValue(doseNum + step));
                  }}
                >
                  <Feather name="plus" size={16} color={SEC} />
                </TouchableOpacity>
                <View style={styles.doseRangeBox}>
                  <Text style={[styles.doseRangeLabel, { color: MUTED }]}>{selectedDrug.minDose === selectedDrug.maxDose ? "Single HL rate" : "Normal Range"}</Text>
                  <Text style={[styles.doseRange, { color: selectedDrug.color }]}>
                    {rangeInCurrentUnit
                      ? (rangeInCurrentUnit.min === rangeInCurrentUnit.max
                          ? formatDoseValue(rangeInCurrentUnit.min)
                          : `${formatDoseValue(rangeInCurrentUnit.min)} – ${formatDoseValue(rangeInCurrentUnit.max)}`)
                      : (selectedDrug.minDose === selectedDrug.maxDose
                          ? `${selectedDrug.minDose}`
                          : `${selectedDrug.minDose} – ${selectedDrug.maxDose}`)}
                  </Text>
                  <Text style={[styles.doseRangeUnit, { color: MUTED }]}>{rangeInCurrentUnit ? doseUnit : selectedDrug.primaryUnit}</Text>
                </View>
              </View>

              {resolvedRange?.typicalDose !== undefined && (
                <TouchableOpacity style={styles.typicalBtn} onPress={() => { setDoseInput(String(resolvedRange?.typicalDose)); setDoseUnit(selectedDrug.primaryUnit); setUnitSwitchError(""); }}>
                  <Feather name="zap" size={12} color={selectedDrug.color} />
                  <Text style={[styles.typicalBtnText, { color: selectedDrug.color }]}>
                    Typical: {resolvedRange?.typicalDose} {selectedDrug.primaryUnit}
                  </Text>
                </TouchableOpacity>
              )}

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.unitRow}>
                {unitOptions.map((u) => (
                  <TouchableOpacity
                    key={u}
                    style={[styles.unitChip, { borderColor: BORDER, backgroundColor: BG }, doseUnit === u && { backgroundColor: selectedDrug.color, borderColor: selectedDrug.color }]}
                    onPress={() => handleUnitSwitch(u)}
                  >
                    <Text style={[styles.unitChipText, { color: SEC }, doseUnit === u && { color: "#fff", fontWeight: "700" }]}>{u}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              {!!unitSwitchError && (
                <Text style={styles.unitSwitchError}>{unitSwitchError}</Text>
              )}
              {!!selectedDrug.selectableBands?.length && (
                <View style={styles.unitRow}>
                  {selectedDrug.selectableBands.map((b) => (
                    <TouchableOpacity key={b.label} style={[styles.unitChip, { borderColor: BORDER, backgroundColor: BG }, (bandLabel ?? selectedDrug.selectableBands![0].label) === b.label && { backgroundColor: selectedDrug.color, borderColor: selectedDrug.color }]} onPress={() => setBandLabel(b.label)}>
                      <Text style={[styles.unitChipText, { color: SEC }, (bandLabel ?? selectedDrug.selectableBands![0].label) === b.label && { color: "#fff", fontWeight: "700" }]}>{b.label}: {b.minDose}–{b.maxDose}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
              {!!resolvedRange?.label && <Text style={[styles.rangeNote, { color: TEXT, fontWeight: "700" }]}>Band applied: {resolvedRange.label} ({resolvedRange.minDose}–{resolvedRange.maxDose} {selectedDrug.primaryUnit}){resolvedRange.note ? " — " + resolvedRange.note : ""}</Text>}
              {!!resolvedRange?.warning && <Text style={[styles.rangeNote, { color: "#B91C1C", fontWeight: "700" }]} accessibilityRole="alert">{resolvedRange.warning}</Text>}
              {!!selectedDrug.rangeNote && (
                <Text style={[styles.rangeNote, { color: MUTED }]}>{selectedDrug.rangeNote}</Text>
              )}
              {!!selectedDrug.ageNote && (
                <Text style={[styles.rangeNote, { color: MUTED }]}>{selectedDrug.ageNote}</Text>
              )}
            </View>

            {/* ── STEP 3 — CONCENTRATION ── */}
            <View style={[styles.section, { backgroundColor: CARD, borderColor: BORDER }]}>
              <View style={styles.stepRow}>
                <View style={[styles.stepBadge, { backgroundColor: selectedDrug.color }]}>
                  <Text style={styles.stepNumber}>3</Text>
                </View>
                <Text style={[styles.stepLabel, { color: TEXT }]}>Concentration</Text>
              </View>

              <View style={[styles.modeTabs, { backgroundColor: isDark ? "#041B16" : "#EBF5FB" }]}>
                {(["standard", "dilution"] as ConcMode[]).map((mode) => (
                  <TouchableOpacity
                    key={mode}
                    style={[styles.modeTab, { backgroundColor: "transparent" }, concMode === mode && { backgroundColor: selectedDrug.color }]}
                    onPress={() => setConcMode(mode)}
                    activeOpacity={0.8}
                  >
                    <Feather name={mode === "standard" ? "list" : "droplet"} size={13} color={concMode === mode ? "#fff" : SEC} />
                    <Text style={[styles.modeTabText, { color: SEC }, concMode === mode && { color: "#fff" }]}>
                      {mode === "standard" ? "Standard Mix" : "My Dilution"}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {concMode === "standard" && (
                <View style={styles.standardConcList}>
                  {selectedDrug.standardConcentrations.map((c, idx) => {
                    const isWeightBased = c.totalDrug_mg === -1;
                    const perKg = c.weightBasedPerKg ?? 0;
                    const calc = prepBaseConcentration(selectedDrug, idx, weightNum);
                    const isSelected = selectedConcIdx === idx;
                    return (
                      <TouchableOpacity
                        key={idx}
                        style={[styles.standardConcItem, { borderColor: BORDER, backgroundColor: BG }, isSelected && { borderColor: selectedDrug.color, backgroundColor: selectedDrug.color + "12" }]}
                        onPress={() => setSelectedConcIdx(idx)}
                        activeOpacity={0.8}
                      >
                        <View style={styles.radioRow}>
                          <View style={[styles.radioOuter, { borderColor: BORDER }, isSelected && { borderColor: selectedDrug.color }]}>
                            {isSelected && <View style={[styles.radioInner, { backgroundColor: selectedDrug.color }]} />}
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.stdConcLabel, { color: TEXT }, isSelected && { color: selectedDrug.color }]}>{c.label}</Text>
                            {isWeightBased && weightNum > 0 && (
                              <Text style={[styles.stdConcNote, { color: MUTED }]}>
                                For {weightNum} kg → {formatDoseValue(perKg * weightNum)} {c.weightBasedUnit ?? c.unit} in {c.totalVolume_mL} mL = <Text style={{ color: selectedDrug.color, fontWeight: "700" }}>{concDisplay(calc.basePerML, calc.unit)}</Text>
                              </Text>
                            )}
                            {isWeightBased && weightNum <= 0 && (
                              <Text style={[styles.stdConcNote, { color: MUTED }]}>Enter weight to see this preparation</Text>
                            )}
                            {!isWeightBased && (
                              <Text style={[styles.stdConcNote, { color: MUTED }]}>
                                Concentration: <Text style={{ color: selectedDrug.color, fontWeight: "700" }}>{concDisplay(calc.basePerML, calc.unit)}</Text>
                              </Text>
                            )}
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              {concMode === "dilution" && (
                <View style={styles.dilutionContainer}>
                  <Text style={[styles.dilutionHelp, { color: MUTED }]}>Enter how you prepared the syringe — amount unit matters: check mcg vs mg{isUnitsDrug ? " (this drug is dosed in units)" : ""}</Text>
                  <View style={styles.dilutionRow}>
                    <View style={styles.dilutionInputGroup}>
                      <Text style={[styles.dilutionLabel, { color: MUTED }]}>Drug Amount</Text>
                      <View style={styles.dilutionInputRow}>
                        <TextInput style={[styles.dilutionInput, { borderColor: selectedDrug.color, color: TEXT }]} value={dilutionAmount} onChangeText={setDilutionAmount} keyboardType="decimal-pad" placeholder="e.g. 50" placeholderTextColor={MUTED} selectTextOnFocus />
                      </View>
                      <View style={styles.dilutionUnitRow}>
                        {dilutionUnitOptions.map((u) => (
                          <TouchableOpacity
                            key={u}
                            style={[styles.dilutionUnitChip, { borderColor: BORDER, backgroundColor: BG }, dilutionUnit === u && { backgroundColor: selectedDrug.color, borderColor: selectedDrug.color }]}
                            onPress={() => setDilutionUnit(u)}
                          >
                            <Text style={[styles.dilutionUnitChipText, { color: SEC }, dilutionUnit === u && { color: "#fff", fontWeight: "700" }]}>{u}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                    <View style={styles.dilutionDivider}><Text style={[styles.dilutionIn, { color: MUTED }]}>in</Text></View>
                    <View style={styles.dilutionInputGroup}>
                      <Text style={[styles.dilutionLabel, { color: MUTED }]}>Total Volume</Text>
                      <View style={styles.dilutionInputRow}>
                        <TextInput style={[styles.dilutionInput, { borderColor: selectedDrug.color, color: TEXT }]} value={dilutionVol_mL} onChangeText={setDilutionVol_mL} keyboardType="decimal-pad" placeholder="50" placeholderTextColor={MUTED} selectTextOnFocus />
                        <Text style={[styles.dilutionUnit, { color: SEC }]}>mL</Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.volPresetRow}>
                    {VOLUME_PRESETS.map((p) => (
                      <TouchableOpacity key={p.value} style={[styles.volPreset, { borderColor: BORDER, backgroundColor: BG }, dilutionVol_mL === p.value && { backgroundColor: selectedDrug.color, borderColor: selectedDrug.color }]} onPress={() => setDilutionVol_mL(p.value)}>
                        <Text style={[styles.volPresetLabel, { color: SEC }, dilutionVol_mL === p.value && { color: "#fff" }]}>{p.label}</Text>
                        <Text style={[styles.volPresetSub, { color: MUTED }, dilutionVol_mL === p.value && { color: "rgba(255,255,255,0.8)" }]}>{p.sublabel}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {concentration > 0 && concMode === "dilution" ? (
                    <View style={[styles.dilutionResult, { borderColor: selectedDrug.color, backgroundColor: selectedDrug.color + "0E" }]}>
                      <Feather name="check-circle" size={16} color={selectedDrug.color} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.dilutionResultLabel, { color: MUTED }]}>Calculated Concentration</Text>
                        <Text style={[styles.dilutionResultValue, { color: selectedDrug.color }]}>{concDisplay(concentration)}</Text>
                        <Text style={[styles.dilutionResultSub, { color: MUTED }]}>{dilutionAmount} {dilutionUnit} in {dilutionVol_mL} mL</Text>
                      </View>
                    </View>
                  ) : (
                    <View style={[styles.dilutionPlaceholder, { backgroundColor: BG, borderColor: BORDER }]}>
                      <Feather name="info" size={14} color={MUTED} />
                      <Text style={[styles.dilutionPlaceholderText, { color: MUTED }]}>Fill in drug amount and volume to calculate concentration</Text>
                    </View>
                  )}
                </View>
              )}

              {concentration > 0 && (
                <View style={[styles.concSummaryBar, { borderColor: selectedDrug.color + "40", backgroundColor: BG }]}>
                  <Feather name="layers" size={13} color={selectedDrug.color} />
                  <Text style={[styles.concSummaryText, { color: SEC }]}>
                    Active: <Text style={{ color: selectedDrug.color, fontWeight: "800" }}>{concDisplay(concentration)}</Text>
                  </Text>
                </View>
              )}
            </View>

            {/* ── STEP 4 — SYRINGE SIZE + RECIPE ── */}
            {concMode === "standard" && (
              <View style={[styles.section, { backgroundColor: CARD, borderColor: BORDER }]}>
                <View style={styles.stepRow}>
                  <View style={[styles.stepBadge, { backgroundColor: selectedDrug.color }]}>
                    <Text style={styles.stepNumber}>4</Text>
                  </View>
                  <Text style={[styles.stepLabel, { color: TEXT }]}>Syringe Size & Recipe</Text>
                </View>

                <View style={[styles.syringeRow, { backgroundColor: isDark ? "#041B16" : "#EBF5FB" }]}>
                  {Array.from(new Set([...SYRINGE_SIZES, selectedDrug.standardConcentrations[selectedConcIdx]?.totalVolume_mL ?? 50])).sort((a, b) => a - b).map((ml) => (
                    <TouchableOpacity
                      key={ml}
                      style={[styles.syringeBtn, { backgroundColor: "transparent" }, syringeML === ml && { backgroundColor: selectedDrug.color }]}
                      onPress={() => setSyringeML(ml)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.syringeBtnText, { color: MUTED }, syringeML === ml && { color: "#fff", fontWeight: "800" }]}>{ml} mL{ml === selectedDrug.standardConcentrations[selectedConcIdx]?.totalVolume_mL ? " ✓" : ""}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={[styles.vialInfoRow, { backgroundColor: selectedDrug.color + "12", borderColor: selectedDrug.color + "30" }]}>
                  <Feather name="package" size={12} color={selectedDrug.color} />
                  <Text style={[styles.vialInfoText, { color: selectedDrug.color }]}>
                    Stock vial: {selectedDrug.standardConcentrations[selectedConcIdx]?.vialLabel ?? selectedDrug.vialLabel}
                  </Text>
                </View>

                {recipe && !recipe.undiluted && (
                  <View style={[styles.vialConfirmBox, { borderColor: vialConfirmed ? selectedDrug.color : "#D97706", backgroundColor: BG }]}>
                    <TouchableOpacity style={styles.vialConfirmRow} onPress={() => setVialConfirmed((v) => !v)} activeOpacity={0.8}>
                      <Feather name={vialConfirmed ? "check-square" : "square"} size={18} color={vialConfirmed ? selectedDrug.color : "#D97706"} />
                      <Text style={[styles.vialConfirmText, { color: TEXT }]}>
                        I checked the vial in hand: {recipe.vialConcUsed} {recipe.vialUnit}/mL. Draw-up mL is calculated from THIS strength.
                      </Text>
                    </TouchableOpacity>
                    <View style={styles.vialOverrideRow}>
                      <Text style={[styles.vialOverrideLabel, { color: MUTED }]}>Different vial? Enter its strength ({recipe.vialUnit}/mL):</Text>
                      <TextInput
                        style={[styles.vialOverrideInput, { borderColor: BORDER, color: TEXT }]}
                        value={vialConcInput}
                        onChangeText={(t) => { setVialConcInput(t); setVialConfirmed(false); }}
                        keyboardType="decimal-pad"
                        placeholder={String(selectedDrug.standardConcentrations[selectedConcIdx]?.vialConc_per_mL ?? selectedDrug.vialConc_per_mL)}
                        placeholderTextColor={MUTED}
                        selectTextOnFocus
                      />
                    </View>
                  </View>
                )}

                {recipe === null && weightNum <= 0 && (
                  <View style={[styles.recipePlaceholder, { backgroundColor: BG, borderColor: BORDER }]}>
                    <Feather name="info" size={14} color={MUTED} />
                    <Text style={[styles.recipePlaceholderText, { color: MUTED }]}>Enter patient weight to see preparation recipe</Text>
                  </View>
                )}

                {recipe?.tooConcentrated && (
                  <View style={styles.recipeErrorCard}>
                    <Feather name="alert-circle" size={16} color="#DC2626" />
                    <Text style={styles.recipeErrorText}>
                      Drug volume ({recipe.drugML.toFixed(1)} mL) exceeds syringe size ({syringeML} mL). Choose a larger syringe or a more dilute concentration.
                    </Text>
                  </View>
                )}

                {recipe?.isValid && !recipe.tooConcentrated && (
                  <RecipeCard recipe={recipe} drug={selectedDrug} diluent={selectedDrug.diluent} vialLabel={selectedDrug.standardConcentrations[selectedConcIdx]?.vialLabel ?? selectedDrug.vialLabel} isDark={isDark} vialConfirmed={vialConfirmed} />
                )}
              </View>
            )}

            {/* ── RESULT ── */}
            <View style={[styles.resultBox, { backgroundColor: CARD, borderColor: BORDER }, rateValid && { borderColor: selectedDrug.color, borderWidth: 2 }]}>
              <View style={styles.resultHeader}>
                <Feather name="activity" size={20} color={rateValid ? selectedDrug.color : MUTED} />
                <Text style={[styles.resultHeaderLabel, { color: MUTED }]}>Infusion Pump Rate</Text>
              </View>
              <Text style={[styles.resultRate, { color: rateValid && !guardBlocked ? selectedDrug.color : MUTED }]}>
                {guardBlocked ? "⚠ —" : rateStr}
              </Text>
              {guardrails && guardrails.messages.length > 0 && (
                <View style={[styles.guardBox, guardrails.level === "danger" ? styles.guardDanger : styles.guardWarn]}>
                  {guardrails.messages.map((m, i) => (
                    <View key={i} style={styles.guardRow}>
                      <Feather name="alert-triangle" size={13} color={guardrails.level === "danger" ? "#DC2626" : "#B7791F"} style={{ marginTop: 1 }} />
                      <Text style={[styles.guardText, { color: guardrails.level === "danger" ? "#991B1B" : "#92400E" }]}>{m}</Text>
                    </View>
                  ))}
                  {guardrails.level === "danger" && (
                    <TouchableOpacity style={styles.guardConfirmRow} onPress={() => setGuardConfirmed((v) => !v)} activeOpacity={0.8}>
                      <Feather name={guardConfirmed ? "check-square" : "square"} size={18} color="#DC2626" />
                      <Text style={styles.guardConfirmText}>
                        I have re-checked dose, weight, concentration and prescription — show the rate
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
              {rateValid && !guardBlocked && (
                <>
                  <View style={[styles.resultDivider, { backgroundColor: BORDER }]} />
                  <View style={styles.resultGrid}>
                    <ResultDetail label="Drug" value={selectedDrug.name} textColor={TEXT} mutedColor={MUTED} />
                    <ResultDetail label="Dose" value={`${doseInput} ${doseUnit}`} textColor={TEXT} mutedColor={MUTED} />
                    <ResultDetail label="Weight" value={`${weight} kg`} textColor={TEXT} mutedColor={MUTED} />
                    <ResultDetail label="Concentration" value={concDisplay(concentration)} textColor={TEXT} mutedColor={MUTED} />
                    {guardrails && isFinite(guardrails.durationHrs) && (
                      <ResultDetail label="Container lasts" value={`≈ ${guardrails.durationHrs >= 1 ? guardrails.durationHrs.toFixed(1) + " hr" : Math.round(guardrails.durationHrs * 60) + " min"} (${containerML} mL)`} textColor={TEXT} mutedColor={MUTED} />
                    )}
                  </View>
                </>
              )}
              {!rateValid && (
                <Text style={[styles.resultPlaceholder, { color: weightNum > 0 ? MUTED : "#B91C1C" }]}>
                  {weightNum > 0
                    ? "Complete all steps above to calculate pump rate"
                    : "Enter a valid positive weight. Weight-based infusion calculations are disabled."}
                </Text>
              )}
            </View>

            {/* Notes / warnings / reference */}
            {selectedDrug.notes && (
              <View style={[styles.noteCard, { backgroundColor: C.tint + "0E" }]}>
                <Feather name="book-open" size={13} color={C.tint} style={{ marginTop: 1 }} />
                <Text style={[styles.noteCardText, { color: SEC }]}>{selectedDrug.notes}</Text>
              </View>
            )}
            {(selectedDrug.warnings ?? []).map((w: string, i: number) => (
              <View key={i} style={styles.warnCard}>
                <Feather name="alert-triangle" size={13} color="#B7791F" style={{ marginTop: 1 }} />
                <Text style={styles.warnCardText}>{w}</Text>
              </View>
            ))}
            {selectedDrug.reference && (
              <Text style={[styles.refText, { color: MUTED }]}>Ref: {selectedDrug.reference}</Text>
            )}
          </Animated.View>

          <ProfessionalFooter />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flex: 1 },
  backBtn: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", flexShrink: 0, marginRight: 8 },
  drugColorDot: { width: 12, height: 12, borderRadius: 6, flexShrink: 0, marginRight: 8 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 },
      android: { elevation: 3 },
    }),
  },
  headerTitle:    { fontSize: 17, fontWeight: "800", letterSpacing: -0.3 },
  headerSubtitle: { fontSize: 11, marginTop: 2 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 0 },
  weightBadge: { alignItems: "center", width: 80 },
  weightLabel: { fontSize: 9, fontWeight: "700", letterSpacing: 0.5, marginBottom: 2 },
  weightInput: { borderWidth: 2, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5, fontSize: 19, fontWeight: "800", width: 80, textAlign: "center" },

  section: {
    marginHorizontal: 14, marginTop: 12, borderRadius: 20, padding: 18, borderWidth: 0,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.10, shadowRadius: 16 },
      android: { elevation: 4 },
      web: { boxShadow: "0 4px 20px rgba(0,0,0,0.08)" },
    }),
  },
  stepRow: { flexDirection: "row", alignItems: "center", marginBottom: 14, gap: 10 },
  stepBadge: { width: 26, height: 26, borderRadius: 13, justifyContent: "center", alignItems: "center" },
  stepNumber: { color: "#fff", fontSize: 13, fontWeight: "800" },
  stepLabel:  { fontSize: 16, fontWeight: "700", flex: 1 },

  doseRow: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 10 },
  stepBtn: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  doseInput: { fontSize: 36, fontWeight: "900", borderBottomWidth: 3, paddingBottom: 4, flex: 1, minWidth: 50, letterSpacing: -1 }, // K3: web input intrinsic width crushed Normal Range
  doseRangeBox: { alignItems: "flex-end", flexShrink: 0, minWidth: 88 },
  doseRangeLabel: { fontSize: 10, fontWeight: "700", letterSpacing: 0.5, textTransform: "uppercase" },
  doseRange: { fontSize: 15, fontWeight: "800", marginTop: 2 },
  doseRangeUnit: { fontSize: 10, marginTop: 1 },
  typicalBtn: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 12 },
  typicalBtnText: { fontSize: 13, fontWeight: "600" },
  unitRow: { paddingTop: 4, gap: 8 },
  unitChip: { borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  unitChipText: { fontSize: 13, fontWeight: "600" },

  modeTabs: { flexDirection: "row", gap: 6, marginBottom: 14, borderRadius: 100, padding: 4 },
  modeTab: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10, borderRadius: 100, borderWidth: 0 },
  modeTabText: { fontSize: 13, fontWeight: "700" },

  standardConcList: { gap: 10 },
  standardConcItem: {
    borderWidth: 0, borderRadius: 14, padding: 14,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 8 },
      android: { elevation: 2 },
      web: { boxShadow: "0 2px 10px rgba(0,0,0,0.07)" },
    }),
  },
  radioRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  radioOuter: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, justifyContent: "center", alignItems: "center", marginTop: 1, flexShrink: 0 },
  radioInner: { width: 9, height: 9, borderRadius: 4.5 },
  stdConcLabel: { fontSize: 13, fontWeight: "600", marginBottom: 4 },
  stdConcNote: { fontSize: 12, lineHeight: 18 },

  dilutionContainer: { gap: 12 },
  dilutionHelp: { fontSize: 13, fontStyle: "italic", marginBottom: 4 },
  dilutionRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  dilutionInputGroup: { flex: 1 },
  dilutionLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 6 },
  dilutionInputRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  dilutionInput: { flex: 1, borderWidth: 2, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 22, fontWeight: "800", textAlign: "center" },
  dilutionUnit: { fontSize: 14, fontWeight: "700" },
  dilutionDivider: { alignItems: "center", paddingTop: 22 },
  dilutionIn: { fontSize: 16, fontWeight: "700" },
  volPresetRow: { flexDirection: "row", gap: 8 },
  volPreset: { flex: 1, alignItems: "center", paddingVertical: 10, borderRadius: 12, borderWidth: 1.5, gap: 2 },
  volPresetLabel: { fontSize: 14, fontWeight: "800" },
  volPresetSub: { fontSize: 10, fontWeight: "600" },
  dilutionResult: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 2, borderRadius: 14, padding: 14 },
  dilutionResultLabel: { fontSize: 10, fontWeight: "700", letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 3 },
  dilutionResultValue: { fontSize: 28, fontWeight: "900", letterSpacing: -0.5 },
  dilutionResultSub: { fontSize: 12, marginTop: 2 },
  dilutionPlaceholder: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 10, borderWidth: 1 },
  dilutionPlaceholderText: { flex: 1, fontSize: 13, fontStyle: "italic" },
  concSummaryBar: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 14, padding: 10, borderRadius: 10, borderWidth: 1 },
  concSummaryText: { fontSize: 13 },

  syringeRow: { flexDirection: "row", gap: 6, marginBottom: 12, padding: 4, borderRadius: 100 },
  syringeBtn: { flex: 1, paddingVertical: 10, borderRadius: 100, alignItems: "center", borderWidth: 0 },
  syringeBtnText: { fontSize: 13, fontWeight: "700" },

  vialInfoRow: { flexDirection: "row", alignItems: "center", gap: 7, borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, marginBottom: 12 },
  vialInfoText: { fontSize: 12, fontWeight: "600", flex: 1 },

  recipePlaceholder: { flexDirection: "row", alignItems: "center", gap: 8, padding: 14, borderRadius: 12, borderWidth: 1 },
  recipePlaceholderText: { flex: 1, fontSize: 13, fontStyle: "italic" },
  recipeErrorCard: {
    flexDirection: "row", alignItems: "flex-start", gap: 8,
    backgroundColor: "#FEF2F2", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#FCA5A5",
  },
  recipeErrorText: { flex: 1, fontSize: 13, color: "#DC2626", fontWeight: "500" },

  recipeCard: {
    borderWidth: 0, borderRadius: 18, padding: 16, gap: 12,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 14 },
      android: { elevation: 4 },
      web: { boxShadow: "0 4px 18px rgba(0,0,0,0.10)" },
    }),
  },
  recipeHeader: { flexDirection: "row", alignItems: "center", gap: 7 },
  recipeTitle: { fontSize: 14, fontWeight: "700" },
  recipeIngredients: { flexDirection: "row", alignItems: "stretch", gap: 4 },
  recipeItem: { flex: 1, alignItems: "center", paddingVertical: 10, paddingHorizontal: 6, borderRadius: 10, borderWidth: 1, gap: 2 },
  recipeItemLabel: { fontSize: 11, fontWeight: "700", textAlign: "center" },
  recipeItemSub: { fontSize: 9, textAlign: "center" },
  recipeItemValue: { fontSize: 20, fontWeight: "900", textAlign: "center", marginTop: 2 },
  recipeItemAmt: { fontSize: 10, textAlign: "center" },
  recipePlusCol: { justifyContent: "center", paddingHorizontal: 2 },
  recipePlus: { fontSize: 18, fontWeight: "700" },
  recipeConcBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 10, borderTopWidth: 1 },
  recipeConcLeft: { flexDirection: "row", alignItems: "center", gap: 6 },
  recipeConcLabel: { fontSize: 12, fontWeight: "600" },
  recipeConcValue: { fontSize: 16, fontWeight: "800" },
  recipeWarnRow: { flexDirection: "row", alignItems: "flex-start", gap: 6, backgroundColor: "#FFFBEB", borderRadius: 8, padding: 9 },
  recipeWarnText: { flex: 1, fontSize: 11, color: "#92400E", fontWeight: "500", lineHeight: 16 },

  resultBox: {
    margin: 14, marginTop: 12, borderRadius: 24, padding: 24, borderWidth: 0,
    ...Platform.select({
      ios: { shadowColor: "#0D9488", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.20, shadowRadius: 24 },
      android: { elevation: 8 },
      web: { boxShadow: "0 8px 32px rgba(8,145,178,0.18)" },
    }),
  },
  resultHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  resultHeaderLabel: { fontSize: 12, fontWeight: "700", letterSpacing: 0.8, textTransform: "uppercase" },
  resultRate: { fontSize: 56, fontWeight: "900", letterSpacing: -2, lineHeight: 64 },
  resultPlaceholder: { fontSize: 14, marginTop: 8, fontStyle: "italic" },
  resultDivider: { height: 1, marginVertical: 14 },
  resultGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  resultDetail: { minWidth: "40%" },
  resultDetailLabel: { fontSize: 10, fontWeight: "700", letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 3 },
  resultDetailValue: { fontSize: 14, fontWeight: "700" },

  noteCard: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginHorizontal: 14, marginBottom: 8, padding: 12, borderRadius: 12, borderLeftWidth: 3, borderLeftColor: C.tint },
  noteCardText: { flex: 1, fontSize: 13, lineHeight: 19 },
  warnCard: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginHorizontal: 14, marginBottom: 8, padding: 12, backgroundColor: "#FFFBEB", borderRadius: 12, borderLeftWidth: 3, borderLeftColor: "#D97706" },
  warnCardText: { flex: 1, fontSize: 13, color: "#92400E", lineHeight: 19 },
  refText: { marginHorizontal: 14, marginBottom: 8, fontSize: 11, fontStyle: "italic" },
  unitSwitchError: { marginTop: 8, fontSize: 12.5, color: "#DC2626", fontWeight: "600" },
  rangeNote: { marginTop: 8, fontSize: 12, lineHeight: 17, fontStyle: "italic" },
  dilutionUnitRow: { flexDirection: "row", gap: 6, marginTop: 6 },
  dilutionUnitChip: { borderWidth: 1.5, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 5 },
  dilutionUnitChipText: { fontSize: 12, fontWeight: "600" },
  vialConfirmBox: { borderWidth: 1.5, borderRadius: 12, padding: 12, marginBottom: 12, gap: 10 },
  vialConfirmRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  vialConfirmText: { flex: 1, fontSize: 13, fontWeight: "600", lineHeight: 18 },
  vialOverrideRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  vialOverrideLabel: { flex: 1, fontSize: 12 },
  vialOverrideInput: { borderWidth: 1.5, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, fontSize: 15, fontWeight: "700", minWidth: 80, textAlign: "center" },
  guardBox: { borderRadius: 12, padding: 12, marginTop: 10, gap: 8, borderWidth: 1.5 },
  guardDanger: { backgroundColor: "#FEF2F2", borderColor: "#DC2626" },
  guardWarn: { backgroundColor: "#FFFBEB", borderColor: "#D97706" },
  guardRow: { flexDirection: "row", alignItems: "flex-start", gap: 7 },
  guardText: { flex: 1, fontSize: 13, fontWeight: "600", lineHeight: 18 },
  guardConfirmRow: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginTop: 2 },
  guardConfirmText: { flex: 1, fontSize: 13, fontWeight: "700", color: "#991B1B", lineHeight: 18 },
});
