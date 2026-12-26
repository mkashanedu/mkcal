import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { goBack } from "@/lib/nav";
import React, { useEffect, useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Colors from "@/constants/colors";
import { CATEGORIES, DRUGS, calculateDose } from "@/constants/allDrugs";
import { INFUSION_DRUGS, computeRecipe, formatDoseValue } from "@/constants/infusions";
import { useTheme } from "@/context/ThemeContext";
import { useWeight, usePatientChangeReset } from "@/context/WeightContext";
import { useFavorites } from "@/context/FavoritesContext";
import { useHistory } from "@/context/HistoryContext";
import { usePreferences } from "@/context/PreferencesContext";
import { lasaPartner } from "@/lib/lasa";
import { StarButton } from "@/components/StarButton";
import { PatientStrip } from "@/components/PatientStrip";
import { highAlertInfo } from "@/lib/highAlert";
import { renalCaution } from "@/lib/renal";
import { isPlausibleWeightKg, weightImplausibleWarning } from "@/lib/plausibility";
import {
  DOSE_ORDER_HINT,
  NO_MATCHING_DOSE_ROW,
  STREPTOKINASE_LOCAL_PROTOCOL_ID,
  STREPTOKINASE_LOCAL_PROTOCOL_WARNING,
  otherBandsLabel,
  partitionDoseRows,
} from "@/lib/doseOrdering";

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

export default function DrugDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { isDark } = useTheme();
  const colors = Colors.light;
  const { weight, age, ageUnit, ageConfirmed, ageInput, weightInput, weightConfirmed, setWeightInput, setAgeInput, setAgeUnit, weightUnit } = useWeight();
  // Canonical age is YEARS whatever the display unit (W2 family:
  // months mode previously read numeric age as months here).
  const ageMonths = ageConfirmed ? age * 12 : undefined;
  const { isFav, toggleFav } = useFavorites();
  const { addEntry } = useHistory();
  const { textScale, highAlertConfirm } = usePreferences();
  const drug = DRUGS.find((d) => d.id === id);
  const [doseRevealed, setDoseRevealed] = useState(false);
  // M1: other age/weight bands start collapsed, and re-collapse for
  // every new drug / new patient — an expanded wrong-band section
  // must never carry over to the next child.
  const [showOtherBands, setShowOtherBands] = useState(false);
  useEffect(() => { setDoseRevealed(false); setShowOtherBands(false); }, [drug?.id]);
  // Census (loop10-2 M3): high-alert reveal is per-patient — typing
  // the next child on this page re-arms the confirm.
  usePatientChangeReset(() => { setDoseRevealed(false); setShowOtherBands(false); });
  const lasaOther = drug ? lasaPartner(drug.id) : null;
  // weightConfirmed adoption (reaudit-loop7-1 Misleading 3): an
  // entered-but-implausible weight must not compute/share/history.
  const weightValid = weightConfirmed && isPlausibleWeightKg(weight);
  const calcWeight = weightValid ? weight : 0;
  const weightImplausible = weightImplausibleWarning(weight, Number.isFinite(weight) && weight > 0 && !weightValid);

  // ── Editable patient fields (P6): LIVE central typing (m2) — the
  // field and the doses always show the same patient; there is no
  // commit-on-blur window where doses compute for the old patient,
  // and the age-unit chip converts the typed text instead of
  // discarding it. Invalid typing unconfirms atomically.
  const [copied, setCopied] = useState(false);
  const weightDisplay = weightInput;
  const ageDisplay = ageInput;
  const switchAgeUnit = (u: "years" | "months") => setAgeUnit(u);

  // ── Infusion match (P8): does this drug have a full infusion setup?
  const infusionMatch = useMemo(() => {
    if (!drug) return null;
    const norm = (s: string) =>
      s
        .toLowerCase()
        .replace(/\(.*?\)/g, "")
        .replace(/\b(sulfate|sulphate|hydrochloride|hcl|sodium|iv)\b/g, "")
        .replace(/\s+/g, " ")
        .trim();
    const dn = norm(drug.name);
    const dg = drug.genericName ? norm(drug.genericName) : "";
    return (
      INFUSION_DRUGS.find((inf) => {
        const n = norm(inf.name);
        return n === dn || (dg !== "" && n === dg) || dn.startsWith(n) || n.startsWith(dn);
      }) ?? null
    );
  }, [drug]);

  // ── History (P10): log this calculation (drug + weight + headline dose).
  useEffect(() => {
    if (!drug || !weightValid) return;
    // M1: history headline is the first row matching the entered
    // age/weight — doses[0] is often a neonate band for an older
    // child, and that label must not enter history as their dose.
    const first = partitionDoseRows(drug.doses, calcWeight, ageMonths).primary[0]?.row ?? drug.doses[0];
    if (!first) return;
    // Debounced (loop10-2 m4): intermediate typed weights (1 kg on
    // the way to 10 kg) never enter history; age change re-logs.
    const t = setTimeout(() => {
      const calc = calculateDose(first, calcWeight, ageMonths);
      addEntry({
        drugId: drug.id,
        drugName: drug.name,
        weightKg: weight,
        summary: `${first.label ? first.label + " · " : ""}${first.route}: ${calc.dose}${doseBasisLabel(first) ? " [" + doseBasisLabel(first) + "]" : ""}`,
      });
    }, 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drug?.id, weight, ageMonths]);

  if (!drug) {
    return (
      <View style={[styles.container, { backgroundColor: isDark ? "#06231D" : "#F0F9FF", justifyContent: "center", alignItems: "center", padding: 28, gap: 10 }]}>
        <Feather name="search" size={34} color={isDark ? "#83ACA1" : "#5B6B7C"} />
        <Text style={{ color: isDark ? "#FFFFFF" : "#0D1B2A", fontFamily: "Inter_700Bold", fontSize: 18, textAlign: "center" }}>
          Drug not found
        </Text>
        <Text style={{ color: isDark ? "#83ACA1" : "#5B6B7C", fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19, textAlign: "center" }}>
          This entry may have been removed in a data update. Search for the drug by name instead.
        </Text>
        <Pressable
          onPress={() => goBack(router)}
          accessibilityRole="button"
          style={{ marginTop: 8, minHeight: 52, paddingHorizontal: 22, borderRadius: 12, backgroundColor: "#0D9488", alignItems: "center", justifyContent: "center" }}
        >
          <Text style={{ color: "#FFFFFF", fontFamily: "Inter_700Bold", fontSize: 15 }}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const cat = CATEGORIES[drug.category];
  // Category colors are tuned for light backgrounds; in dark mode they are
  // lightened so dose values and badges stay readable on the dark cards.
  const themed = (hex: string) => (isDark ? lightenColor(hex, 0.5) : hex);
  const accent = themed(cat.color);
  const danger = themed(colors.danger);
  const f = isFav(drug.id);
  // Web: no native status-bar/header above this screen — a large top offset
  // was leaving a tall empty band in the coloured header (user feedback
  // 2026-11-01). Native keeps the safe-area inset.
  const topOffset = Platform.OS === "web" ? 10 : insets.top;

  // ── High-alert (extra batch): badge + double-check banner. Display only.
  const ha = highAlertInfo(drug);
  const renal = renalCaution(drug);
  // M1 display order only (lib/doseOrdering): rows matching the
  // entered age/weight first, definitively-outside bands collapsed
  // below. No figure, cap or engine call changes.
  const doseRows = partitionDoseRows(drug.doses, calcWeight, ageMonths);
  const isStreptokinaseLocalProtocol = drug.id === STREPTOKINASE_LOCAL_PROTOCOL_ID;
  // O2: blank strings are not content. An entry whose formulations /
  // indications were emptied in the data must lose the whole section,
  // not show an empty card with a heading (display filter only — no
  // data is changed and no real line can be dropped by a trim test).
  const formulations = (drug.formulations ?? []).filter((x) => x && x.trim());
  const indications = (drug.indications ?? []).filter((x) => x && x.trim());

  // ── Weight plausibility (extra batch): a valid-but-unusual weight gets a
  // verify banner. Calculations are NOT blocked or changed.
  const weightWarning: string | null = weightImplausible
    ? weightImplausible
    : !weightValid
    ? null
    : weight < 1
      ? `Weight ${weight} kg is extremely low for a child — please re-check the weight before giving any dose.`
      : weight < 2
        ? `Weight ${weight} kg is very low — please confirm this weight before giving any dose.`
        : weight > 80
          ? `Weight ${weight} kg is unusually high for a child — please re-check the weight; adult maximum doses may apply.`
          : weight > 60
            ? `Weight ${weight} kg is high for a child — please confirm the weight; most doses are capped at the adult maximum.`
            : null;

  // ── Copy / Share dose summary (extra batch): plain-text summary of what
  // is already on screen, for handover notes / WhatsApp. No patient data.
  const buildSummary = () => {
    const lines: string[] = [];
    lines.push(`PeadsCal — ${drug.name}${drug.genericName ? ` (${drug.genericName})` : ""}`);
    lines.push(
      `Patient: ${weightValid ? `${weight} kg` : "weight not confirmed — doses not calculated"}${ageConfirmed ? `, age ${ageInput} ${ageUnit}` : ", age not set"}`
    );
    if (ha.high) lines.push(`⚠ HIGH ALERT${ha.reason ? ` — ${ha.reason}` : ""}: double-check before giving.`);
    if (isStreptokinaseLocalProtocol) lines.push(`⚠ ${STREPTOKINASE_LOCAL_PROTOCOL_WARNING}`);
    // M1: same order as the screen — this patient's rows first, other
    // bands last under an explicit not-this-patient heading, so a
    // pasted handover can never lead with a wrong-band row.
    const pushDoseLine = (dose: (typeof drug.doses)[number]) => {
      const calc = calculateDose(dose, calcWeight, ageMonths);
      const basis = doseBasisLabel(dose);
      let line = `• ${dose.label ? dose.label + " · " : ""}${dose.route}: ${calc.dose} ${calc.range}${basis ? " [" + basis + "]" : ""}`;
      if (dose.frequency) line += ` — ${dose.frequency}`;
      if (dose.maxDose) line += ` (Max: ${dose.maxDose})`;
      if (calc.exceedsAdultMax && calc.adultMaxLabel) line += ` ⚠ ${calc.adultMaxLabel}`;
      lines.push(line);
    };
    if (doseRows.primary.length === 0) lines.push(`⚠ ${NO_MATCHING_DOSE_ROW}`);
    doseRows.primary.forEach(({ row }) => pushDoseLine(row));
    if (doseRows.otherBands.length > 0) {
      lines.push(`${otherBandsLabel(doseRows.otherBands.length)} — NOT for this patient:`);
      doseRows.otherBands.forEach(({ row }) => pushDoseLine(row));
    }
    if (drug.formulations && drug.formulations.length > 0) {
      lines.push(`Preparation: ${drug.formulations.join("; ")}`);
    }
    lines.push(`Reference: ${drug.reference || "Harriet Lane 24e"}`);
    lines.push("Verify against the prescription before administration.");
    return lines.join("\n");
  };
  const handleShareDose = async () => {
    const text = buildSummary();
    if (Platform.OS === "web") {
      try {
        const nav: any = (globalThis as any).navigator;
        if (nav?.clipboard?.writeText) {
          await nav.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
          return;
        }
      } catch {}
      // Clipboard unavailable (permissions/insecure context) — fall through to Share.
    }
    try {
      await Share.share({ message: text, title: `${drug.name} dose summary` });
    } catch {}
  };


  // M1: one renderer for both groups — the primary and other-band
  // cards are byte-for-byte the same block/engine call as before,
  // only the order (and the divider position) differs. `i` stays the
  // original data index so React keys follow the row, not the slot.
  const renderDoseBlock = (dose: (typeof drug.doses)[number], i: number, pos: number) => {
    const calc = calculateDose(dose, calcWeight, ageMonths);
    return (
      <View
        key={i}
        style={[
          styles.doseBlock,
          {
            borderTopWidth: pos === 0 ? 0 : 1,
            borderTopColor: isDark ? "#041B16" : "#EBF5FB",
          },
        ]}
      >
        {dose.label ? (
          <Text style={{ color: isDark ? "#FFFFFF" : "#0D1B2A", fontFamily: "Inter_700Bold", fontSize: Math.round(14 * textScale), marginBottom: 6 }}>
            {dose.label}
          </Text>
        ) : null}
        {doseBasisLabel(dose) ? (
          <View style={{ alignSelf: "flex-start", backgroundColor: dose.calculable === false || dose.doseBasis === "per-day" || dose.doseBasis === "bsa" || dose.doseBasis === "non-calculable" ? "#FEF3C7" : accent + "18", borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, marginBottom: 8 }}>
            <Text style={{ color: dose.calculable === false || dose.doseBasis === "per-day" || dose.doseBasis === "bsa" || dose.doseBasis === "non-calculable" ? "#92400E" : accent, fontFamily: "Inter_700Bold", fontSize: Math.round(11 * textScale) }}>
              {doseBasisLabel(dose)}
            </Text>
          </View>
        ) : null}
        <View style={styles.doseTop}>
          <View style={[styles.routeBadge, { backgroundColor: accent + "22" }]}>
            <Feather name="arrow-right-circle" size={12} color={accent} />
            <Text style={[styles.routeText, { color: accent, fontFamily: "Inter_600SemiBold" }]}>
              {dose.route}
            </Text>
          </View>
          {dose.frequency && (
            <Text style={[styles.freqText, { color: isDark ? "#A8B8DC" : "#5B6B7C", fontFamily: "Inter_400Regular" }]}>
              {dose.frequency}
            </Text>
          )}
        </View>
        <View style={styles.doseCalcRow}>
          <View>
            <Text style={[styles.calcLabel, { color: isDark ? "#A8B8DC" : "#5B6B7C", fontFamily: "Inter_400Regular" }]}>
              {dose.calculable === false || dose.doseBasis === "bsa" || dose.doseBasis === "non-calculable" ? "Not calculated — see notes" : dose.doseBasis === "per-day" ? "Calculated Daily Total" : "Calculated Dose"}
            </Text>
            <Text style={[styles.calcValue, { color: accent, fontFamily: "Inter_700Bold", fontSize: Math.round(28 * textScale), lineHeight: Math.round(34 * textScale) }]}>
              {calc.dose}
            </Text>
            <Text style={[styles.perKgText, { color: isDark ? "#A8B8DC" : "#5B6B7C", fontFamily: "Inter_400Regular", fontSize: Math.round(11 * textScale) }]}>
              {calc.range}
            </Text>
          </View>
          {dose.maxDose && (
            <View style={[styles.maxDoseBox, { backgroundColor: danger + "15" }]}>
              <Text style={[styles.maxDoseLabel, { color: danger, fontFamily: "Inter_500Medium" }]}>
                Max Dose
              </Text>
              <Text style={[styles.maxDoseValue, { color: danger, fontFamily: "Inter_700Bold", fontSize: Math.round(14 * textScale) }]}>
                {dose.maxDose}
              </Text>
            </View>
          )}
        </View>
        {calc.exceedsAdultMax && calc.adultMaxLabel && (
          <View style={styles.maxDoseWarning}>
            <Feather name="alert-octagon" size={15} color="#FFFFFF" />
            <Text style={[styles.maxDoseWarningText, { fontFamily: "Inter_700Bold" }]}>
              {calc.adultMaxLabel}
            </Text>
          </View>
        )}
        {!calc.exceedsAdultMax && calc.nearCap && calc.doseCap !== undefined && (
          <View style={styles.nearCapWarning}>
            <Feather name="alert-triangle" size={14} color="#FFFFFF" />
            <Text style={[styles.maxDoseWarningText, { fontFamily: "Inter_600SemiBold" }]}>
              Close to the maximum dose ({calc.doseCap} {calc.doseCapUnit}) — verify the weight and the prescribed dose.
            </Text>
          </View>
        )}
        {dose.notes && (
          <View style={[styles.noteBox, { backgroundColor: isDark ? "#041B16" : "#F4F9FC" }]}>
            <Feather name="info" size={12} color={isDark ? "#A8B8DC" : "#5B6B7C"} />
            <Text style={[styles.noteText, { color: isDark ? "#A8B8DC" : "#4A5568", fontFamily: "Inter_400Regular", fontSize: Math.round(12 * textScale), lineHeight: Math.round(17 * textScale) }]}>
              {dose.notes}
            </Text>
          </View>
        )}
        {calc.compatibilityMessage && (
          <View style={[styles.noteBox, { backgroundColor: isDark ? "#041B16" : "#F4F9FC" }]}>
            <Feather name="droplet" size={12} color={isDark ? "#A8B8DC" : "#5B6B7C"} />
            <Text style={[styles.noteText, { color: isDark ? "#A8B8DC" : "#4A5568", fontFamily: "Inter_400Regular", fontSize: Math.round(12 * textScale), lineHeight: Math.round(17 * textScale) }]}>
              {calc.compatibilityMessage}
            </Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: isDark ? "#06231D" : "#F0F9FF" }]}>
      {/* Custom Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: topOffset + 12,
            backgroundColor: cat.color,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => goBack(router)} style={styles.backBtn}>
            <Feather name="arrow-left" size={22} color="#FFFFFF" />
          </Pressable>
          <View style={{ flex: 1 }} />
          <Pressable
            onPress={() =>
              toggleFav({
                id: drug.id,
                type: "drug",
                label: drug.name,
                color: cat.color,
                category: cat.label,
                notes: drug.indications.slice(0, 2).join(" · "),
              })
            }
            style={styles.backBtn}
          >
            <Feather
              name={f ? "star" : "star"}
              size={22}
              color={f ? "#F59E0B" : "rgba(255,255,255,0.7)"}
            />
          </Pressable>
        </View>

        <View style={styles.headerContent}>
          {/* Category + HIGH ALERT badges share ONE row (compact header). */}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            <View style={[styles.catBadge, { backgroundColor: "rgba(255,255,255,0.25)", marginBottom: 0 }]}>
              <Text style={[styles.catBadgeText, { fontFamily: "Inter_600SemiBold" }]}>
                {cat.label}
              </Text>
            </View>
            {ha.high && (
              <View style={[styles.catBadge, { backgroundColor: "#B91C1C", flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 0 }]}>
                <Feather name="alert-octagon" size={11} color="#FFFFFF" />
                <Text style={[styles.catBadgeText, { fontFamily: "Inter_700Bold" }]}>
                  HIGH ALERT
                </Text>
              </View>
            )}
            {renal && (
              <View style={[styles.catBadge, { backgroundColor: "#D97706", flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 0 }]}>
                <Feather name="alert-triangle" size={11} color="#FFFFFF" />
                <Text style={[styles.catBadgeText, { fontFamily: "Inter_700Bold" }]}>
                  RENAL — CHECK DOSE
                </Text>
              </View>
            )}
          </View>
          <Text style={[styles.drugTitle, { fontFamily: "Inter_700Bold" }]}>
            {drug.name}
          </Text>
          {drug.genericName && (
            <Text style={[styles.genericTitle, { fontFamily: "Inter_400Regular" }]}>
              {drug.genericName}
            </Text>
          )}
        </View>
        {/* O2: fixed in the header, so the weight/age behind every
            figure stays on screen however far the page is scrolled.
            The editable card below is unchanged. */}
        <PatientStrip />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 24) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Renal caution (this batch): amber note under the header when the
            drug needs renal dose attention. */}
        {renal && (
          <View
            style={{
              flexDirection: "row",
              gap: 8,
              alignItems: "flex-start",
              backgroundColor: isDark ? "#1A1407" : "#FFFBEB",
              borderWidth: 1,
              borderColor: "#D97706",
              borderRadius: 12,
              padding: 11,
              marginBottom: 12,
            }}
          >
            <Feather name="alert-triangle" size={14} color="#D97706" />
            <Text style={{ color: isDark ? "#FCD34D" : "#92400E", fontFamily: "Inter_500Medium", fontSize: 12.5, flex: 1, lineHeight: 17 }}>
              {renal.text}
            </Text>
          </View>
        )}

        {/* Patient Card — weight & age editable here (P6). One global
            weight/age for the whole app: editing here updates everywhere. */}
        <View
          style={[
            styles.patientCard,
            { backgroundColor: isDark ? "#0B352B" : "#FFFFFF" },
          ]}
        >
          <View style={styles.patientHead}>
            <Feather name="user" size={15} color={colors.tint} />
            <Text
              style={[
                styles.patientHeadText,
                { color: isDark ? "#A8B8DC" : "#4A5568", fontFamily: "Inter_600SemiBold" },
              ]}
            >
              {weightValid ? "Calculated for this patient" : "Weight invalid — calculations disabled"}
            </Text>
            <Feather name="edit-2" size={12} color={isDark ? "#A8B8DC" : "#5B6B7C"} />
          </View>
          <View style={styles.patientRow}>
            <View style={styles.patientField}>
              <Text style={[styles.patientLabel, { color: isDark ? "#A8B8DC" : "#5B6B7C", fontFamily: "Inter_500Medium" }]}>
                Weight ({weightUnit})
              </Text>
              <TextInput
                style={[
                  styles.patientInput,
                  {
                    color: colors.tint,
                    borderColor: isDark ? "#1E3A5F" : "#D6EAF8",
                    backgroundColor: isDark ? "#041B16" : "#F4F9FC",
                    fontFamily: "Inter_700Bold",
                  },
                ]}
                value={weightDisplay}
                onChangeText={(txt) => setWeightInput(txt.replace(",", "."))}
                keyboardType="decimal-pad"
                selectTextOnFocus
              />
            </View>
            <View style={styles.patientField}>
              <Text style={[styles.patientLabel, { color: isDark ? "#A8B8DC" : "#5B6B7C", fontFamily: "Inter_500Medium" }]}>
                Age
              </Text>
              <View style={styles.ageRow}>
                <TextInput
                  style={[
                    styles.patientInput,
                    styles.ageInput,
                    {
                      color: colors.tint,
                      borderColor: isDark ? "#1E3A5F" : "#D6EAF8",
                      backgroundColor: isDark ? "#041B16" : "#F4F9FC",
                      fontFamily: "Inter_700Bold",
                    },
                  ]}
                  value={ageDisplay}
                  onChangeText={(txt) => setAgeInput(txt.replace(",", "."))}
                  keyboardType="decimal-pad"
                  placeholder="—"
                  placeholderTextColor={isDark ? "#83ACA1" : "#B0BEC5"}
                  selectTextOnFocus
                />
                <Pressable
                  onPress={() => switchAgeUnit("years")}
                  style={[styles.unitChip, { backgroundColor: ageUnit === "years" ? colors.tint : isDark ? "#041B16" : "#EDF2F7" }]}
                >
                  <Text style={{ fontSize: 11, color: ageUnit === "years" ? "#FFFFFF" : isDark ? "#A8B8DC" : "#4A5568", fontFamily: "Inter_600SemiBold" }}>yrs</Text>
                </Pressable>
                <Pressable
                  onPress={() => switchAgeUnit("months")}
                  style={[styles.unitChip, { backgroundColor: ageUnit === "months" ? colors.tint : isDark ? "#041B16" : "#EDF2F7" }]}
                >
                  <Text style={{ fontSize: 11, color: ageUnit === "months" ? "#FFFFFF" : isDark ? "#A8B8DC" : "#4A5568", fontFamily: "Inter_600SemiBold" }}>mo</Text>
                </Pressable>
              </View>
            </View>
          </View>
          <Text style={[styles.patientHint, { color: isDark ? "#83ACA1" : "#5B6B7C", fontFamily: "Inter_400Regular" }]}>
            Tap a value to change it — typing applies immediately across the whole app.
          </Text>
        </View>
        {!weightValid && (
          <View style={styles.invalidWeightNotice}>
            <Feather name="alert-triangle" size={14} color="#FFFFFF" />
            <Text style={[styles.invalidWeightText, { fontFamily: "Inter_600SemiBold" }]}>
              Enter a valid positive weight to calculate weight-based doses.
            </Text>
          </View>
        )}
        {weightWarning && (
          <View style={styles.weightWarningNotice}>
            <Feather name="alert-triangle" size={14} color="#FFFFFF" />
            <Text style={[styles.invalidWeightText, { fontFamily: "Inter_600SemiBold" }]}>
              {weightWarning}
            </Text>
          </View>
        )}
        {ha.high && (
          <View style={styles.highAlertBanner}>
            <Feather name="alert-octagon" size={15} color="#FFFFFF" />
            <Text style={[styles.invalidWeightText, { fontFamily: "Inter_600SemiBold" }]}>
              HIGH ALERT{ha.reason ? ` — ${ha.reason}` : ""}. Double-check the dose, concentration and calculation with a second nurse before giving.
            </Text>
          </View>
        )}

        {/* M1: streptokinase unit protocol, figures unchanged — the
            not-a-published-reference warning sits above the high-alert
            reveal gate so it is seen before any figure can be. */}
        {isStreptokinaseLocalProtocol && (
          <View style={[styles.highAlertBanner, { alignItems: "flex-start" }]}>
            <Feather name="alert-octagon" size={15} color="#FFFFFF" />
            <Text style={[styles.invalidWeightText, { fontFamily: "Inter_700Bold" }]}>
              {STREPTOKINASE_LOCAL_PROTOCOL_WARNING}
            </Text>
          </View>
        )}

        {lasaOther && (
          <Pressable
            onPress={() => router.push({ pathname: "/drug/[id]", params: { id: lasaOther.id } } as any)}
            style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: isDark ? "#451A03" : "#FFFBEB", borderWidth: 1, borderColor: "#D97706", borderRadius: 10, padding: 10, marginBottom: 10 }}
          >
            <Feather name="alert-triangle" size={15} color="#D97706" />
            <Text style={{ flex: 1, fontSize: 12.5, fontFamily: "Inter_600SemiBold", color: isDark ? "#FCD34D" : "#92400E", lineHeight: 17 }}>
              Look-alike name (LASA): {lasaOther.name} — do not give that one by mistake. Tap to open its page.
            </Text>
          </Pressable>
        )}
        {ha.high && highAlertConfirm && !doseRevealed ? (
          <View style={[styles.card, { backgroundColor: isDark ? "#0B352B" : "#FFFFFF", borderWidth: 1.5, borderColor: "#DC2626", alignItems: "center", padding: 18 }]}>
            <Feather name="lock" size={22} color="#DC2626" />
            <Text style={{ fontFamily: "Inter_700Bold", fontSize: 15, color: isDark ? "#FFFFFF" : "#0D1B2A", marginTop: 8, textAlign: "center" }}>
              HIGH ALERT — dose hidden
            </Text>
            <Text style={{ fontFamily: "Inter_400Regular", fontSize: 13, color: isDark ? "#A8B8DC" : "#4A5568", marginTop: 6, textAlign: "center", lineHeight: 18 }}>
              First re-confirm the patient and the weight — current weight: {weightValid ? `${weight} kg` : "not confirmed"}
            </Text>
            <Pressable onPress={() => setDoseRevealed(true)} style={{ backgroundColor: "#DC2626", borderRadius: 10, paddingHorizontal: 18, paddingVertical: 11, marginTop: 12 }}>
              <Text style={{ color: "#FFFFFF", fontFamily: "Inter_700Bold", fontSize: 13.5 }}>Weight confirmed — show the dose</Text>
            </Pressable>
          </View>
        ) : (
          <>
        {/* Doses */}
        <SectionHeader title="Dosing" icon="activity" color={accent} isDark={isDark} />
        {doseRows.otherBands.length > 0 && doseRows.primary.length > 0 && (
          <Text style={{ color: isDark ? "#A8B8DC" : "#4A5568", fontFamily: "Inter_500Medium", fontSize: 12, lineHeight: 17, paddingHorizontal: 4, marginBottom: 6 }}>
            {DOSE_ORDER_HINT}
          </Text>
        )}
        {doseRows.primary.length === 0 ? (
          <View style={[styles.weightWarningNotice, { alignItems: "flex-start" }]}>
            <Feather name="alert-triangle" size={14} color="#FFFFFF" />
            <Text style={[styles.invalidWeightText, { fontFamily: "Inter_600SemiBold" }]}>
              {NO_MATCHING_DOSE_ROW}
            </Text>
          </View>
        ) : (
          <View style={[styles.card, { backgroundColor: isDark ? "#0B352B" : "#FFFFFF" }]}>
            {doseRows.primary.map(({ row, index }, pos) => renderDoseBlock(row, index, pos))}
          </View>
        )}
        {doseRows.otherBands.length > 0 && (
          <>
            <Pressable
              onPress={() => setShowOtherBands((v) => !v)}
              accessibilityRole="button"
              accessibilityState={{ expanded: showOtherBands }}
              style={{ flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderStyle: "dashed", borderColor: isDark ? "#83ACA1" : "#B0BEC5", borderRadius: 12, padding: 12, marginTop: 10 }}
            >
              <Feather name={showOtherBands ? "chevron-up" : "chevron-down"} size={16} color={isDark ? "#A8B8DC" : "#4A5568"} />
              <Text style={{ flex: 1, color: isDark ? "#A8B8DC" : "#4A5568", fontFamily: "Inter_700Bold", fontSize: 12.5, lineHeight: 17 }}>
                {otherBandsLabel(doseRows.otherBands.length)} — not for this patient. {showOtherBands ? "Tap to hide." : "Tap to show."}
              </Text>
            </Pressable>
            {showOtherBands && (
              <View style={[styles.card, { backgroundColor: isDark ? "#0B352B" : "#FFFFFF", borderWidth: 1, borderStyle: "dashed", borderColor: isDark ? "#83ACA1" : "#B0BEC5", marginTop: 8 }]}>
                {doseRows.otherBands.map(({ row, index }, pos) => renderDoseBlock(row, index, pos))}
              </View>
            )}
          </>
        )}

          </>
        )}

        {/* Copy / Share dose summary (extra batch) */}
        <Pressable
          onPress={handleShareDose}
          style={[
            styles.card,
            styles.shareBtn,
            { backgroundColor: copied ? "#15803D" : isDark ? "#0B352B" : "#FFFFFF" },
          ]}
        >
          <Feather name={copied ? "check" : "share-2"} size={16} color={copied ? "#FFFFFF" : colors.tint} />
          <Text
            style={{
              fontSize: 14.5,
              color: copied ? "#FFFFFF" : isDark ? "#C9E8DF" : "#0D1B2A",
              fontFamily: "Inter_600SemiBold",
            }}
          >
            {copied ? "Copied — paste it in your handover note" : "Copy / Share Dose Summary"}
          </Text>
        </Pressable>

        {/* Infusion Setup (P8) — only for drugs that run as infusions;
            opens the full setup exactly as built in the Infusions section. */}
        {infusionMatch && (
          <>
            <SectionHeader title="Infusion Setup" icon="activity" color={accent} isDark={isDark} />
            <Pressable
              onPress={() => router.push(`/infusion/${infusionMatch.id}`)}
              style={[styles.card, styles.infusionCard, { backgroundColor: isDark ? "#0B352B" : "#FFFFFF" }]}
            >
              <View style={[styles.infusionIcon, { backgroundColor: infusionMatch.color + "22" }]}>
                <Feather name="droplet" size={18} color={infusionMatch.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, color: isDark ? "#C9E8DF" : "#0D1B2A", fontFamily: "Inter_600SemiBold" }}>
                  {infusionMatch.name} infusion
                </Text>
                <Text style={{ fontSize: 12.5, color: isDark ? "#A8B8DC" : "#4A5568", fontFamily: "Inter_400Regular", marginTop: 2 }}>
                  {formatDoseValue(infusionMatch.minDose)}–{formatDoseValue(infusionMatch.maxDose)} {infusionMatch.primaryUnit} · {infusionMatch.standardConcentrations.length} standard concentrations
                </Text>
                {(() => {
                  const r = computeRecipe(infusionMatch, 0, weight, 50);
                  if (!r) return null;
                  return (
                    <>
                      <Text style={{ fontSize: 12.5, color: isDark ? "#A8B8DC" : "#4A5568", fontFamily: "Inter_400Regular", marginTop: 4 }}>
                        {r.rescaled ? "Recipe rescaled to 50 mL" : "Standard recipe (50 mL)"}: {r.totalAmountStr} — drug {r.drugML < 10 ? r.drugML.toFixed(2) : r.drugML.toFixed(1)} mL + fluid {r.diluentML.toFixed(1)} mL
                      </Text>
                      {r.rescaled && (
                        <Text style={{ fontSize: 12.5, color: "#B45309", fontFamily: "Inter_600SemiBold", marginTop: 4 }}>
                          ⚠ RESCALED: labelled preparation is {r.sourceVolumeML} mL — same concentration, different total. Label the syringe by concentration, not by the labelled total.
                        </Text>
                      )}
                    </>
                  );
                })()}
                <Text style={{ fontSize: 12.5, color: colors.tint, fontFamily: "Inter_600SemiBold", marginTop: 4 }}>
                  Open full infusion setup →
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={isDark ? "#83ACA1" : "#CBD5E0"} />
            </Pressable>
          </>
        )}

        {/* Indications — hidden entirely when none are recorded (O2) */}
        {indications.length > 0 && (
        <>
        <SectionHeader title="Indications" icon="check-circle" color={accent} isDark={isDark} />
        <View style={[styles.card, { backgroundColor: isDark ? "#0B352B" : "#FFFFFF" }]}>
          {indications.map((ind, i) => (
            <View key={i} style={[styles.listRow, { borderTopWidth: i === 0 ? 0 : 1, borderTopColor: isDark ? "#041B16" : "#EBF5FB" }]}>
              <View style={[styles.listDot, { backgroundColor: accent }]} />
              <Text style={[styles.listText, { color: isDark ? "#C9E8DF" : "#0D1B2A", fontFamily: "Inter_400Regular" }]}>
                {ind}
              </Text>
            </View>
          ))}
        </View>
        </>
        )}

        {/* Contraindications */}
        {drug.contraindications && drug.contraindications.length > 0 && (
          <>
            <SectionHeader title="Contraindications" icon="x-circle" color={danger} isDark={isDark} />
            <View style={[styles.card, { backgroundColor: isDark ? "#0B352B" : "#FFFFFF" }]}>
              {drug.contraindications.map((c, i) => (
                <View key={i} style={[styles.listRow, { borderTopWidth: i === 0 ? 0 : 1, borderTopColor: isDark ? "#041B16" : "#EBF5FB" }]}>
                  <View style={[styles.listDot, { backgroundColor: danger }]} />
                  <Text style={[styles.listText, { color: isDark ? "#C9E8DF" : "#0D1B2A", fontFamily: "Inter_400Regular" }]}>
                    {c}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}

        {/* Warnings */}
        {drug.warnings && drug.warnings.length > 0 && (
          <>
            <SectionHeader title="Warnings" icon="alert-triangle" color={themed("#E67E22")} isDark={isDark} />
            <View style={[styles.card, { backgroundColor: isDark ? "#0B352B" : "#FFFFFF" }]}>
              {drug.warnings.map((w, i) => (
                <View key={i} style={[styles.listRow, { borderTopWidth: i === 0 ? 0 : 1, borderTopColor: isDark ? "#041B16" : "#EBF5FB" }]}>
                  <Feather name="alert-triangle" size={14} color={themed("#E67E22")} />
                  <Text style={[styles.listText, { color: isDark ? "#C9E8DF" : "#0D1B2A", fontFamily: "Inter_400Regular" }]}>
                    {w}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}

        {/* Formulations */}
        {formulations.length > 0 && (
          <>
            <SectionHeader title="Formulations" icon="package" color={isDark ? "#A8B8DC" : "#5B6B7C"} isDark={isDark} />
            <View style={[styles.card, { backgroundColor: isDark ? "#0B352B" : "#FFFFFF" }]}>
              <View style={styles.formulationsRow}>
                {formulations.map((f, i) => (
                  <View key={i} style={[styles.formulationTag, { backgroundColor: isDark ? "#041B16" : "#EBF5FB" }]}>
                    <Text style={[styles.formulationText, { color: isDark ? "#A8B8DC" : "#4A5568", fontFamily: "Inter_400Regular" }]}>
                      {f}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </>
        )}

        {/* Renal Dose Adjustments */}
        {drug.renalAdjustment && drug.renalAdjustment.length > 0 && (
          <>
            <SectionHeader title="Renal Dose Adjustment" icon="filter" color={themed("#0C7B9C")} isDark={isDark} />
            <View style={[styles.card, { backgroundColor: isDark ? "#0B352B" : "#FFFFFF", overflow: "visible" }]}>
              <View style={[styles.renalHeader, { backgroundColor: themed("#0C7B9C") + "18", borderBottomWidth: 1, borderBottomColor: isDark ? "#1D5243" : "#E8F4F8" }]}>
                <Text style={[styles.renalHeaderCell, { color: themed("#0C7B9C"), flex: 1, fontFamily: "Inter_600SemiBold" }]}>GFR (mL/min/1.73m²)</Text>
                <Text style={[styles.renalHeaderCell, { color: themed("#0C7B9C"), flex: 2, fontFamily: "Inter_600SemiBold" }]}>Adjustment</Text>
              </View>
              {drug.renalAdjustment.map((r, i) => (
                <View
                  key={i}
                  style={[
                    styles.renalRow,
                    { borderTopWidth: i === 0 ? 0 : 1, borderTopColor: isDark ? "#041B16" : "#EBF5FB" },
                  ]}
                >
                  <View style={[styles.renalGfrBox, { flex: 1 }]}>
                    <Text style={[styles.renalGfr, { color: themed("#0C7B9C"), fontFamily: "Inter_600SemiBold" }]}>
                      {r.gfr}
                    </Text>
                  </View>
                  <Text style={[styles.renalAdjText, { flex: 2, color: isDark ? "#C9E8DF" : "#0D1B2A", fontFamily: "Inter_400Regular" }]}>
                    {r.adjustment}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}

        {/* Monitoring Parameters */}
        {drug.monitoring && drug.monitoring.length > 0 && (
          <>
            <SectionHeader title="Monitoring" icon="eye" color={themed("#6B2D8E")} isDark={isDark} />
            <View style={[styles.card, { backgroundColor: isDark ? "#0B352B" : "#FFFFFF" }]}>
              {drug.monitoring.map((m, i) => (
                <View key={i} style={[styles.listRow, { borderTopWidth: i === 0 ? 0 : 1, borderTopColor: isDark ? "#041B16" : "#EBF5FB" }]}>
                  <Feather name="check" size={14} color={themed("#6B2D8E")} />
                  <Text style={[styles.listText, { color: isDark ? "#C9E8DF" : "#0D1B2A", fontFamily: "Inter_400Regular" }]}>
                    {m}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}

        {/* Reference */}
        <View style={styles.referenceRow}>
          <Feather name="shield" size={12} color={isDark ? "#A8B8DC" : "#5B6B7C"} />
          <Text style={[styles.referenceText, { color: isDark ? "#A8B8DC" : "#5B6B7C", fontFamily: "Inter_400Regular" }]}>
            The reference for this entry is shown above — check it against your local formulary
          </Text>
        </View>
        {drug.reference && (
          <View style={styles.referenceRow}>
            <Feather name="book-open" size={12} color={isDark ? "#A8B8DC" : "#5B6B7C"} />
            <Text style={[styles.referenceText, { color: isDark ? "#A8B8DC" : "#5B6B7C", fontFamily: "Inter_400Regular" }]}>
              {drug.reference}
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function lightenColor(hex: string, amount: number): string {
  const n = hex.replace("#", "");
  const full = n.length === 3 ? n.split("").map((c) => c + c).join("") : n;
  const num = parseInt(full, 16);
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  const r = mix((num >> 16) & 255);
  const g = mix((num >> 8) & 255);
  const b = mix(num & 255);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function SectionHeader({
  title,
  icon,
  color,
  isDark,
}: {
  title: string;
  icon: string;
  color: string;
  isDark: boolean;
}) {
  return (
    <View style={styles.sectionHeader}>
      <Feather name={icon as any} size={14} color={color} />
      <Text style={[styles.sectionTitle, { color, fontFamily: "Inter_600SemiBold" }]}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingBottom: 12 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  backBtn: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    backgroundColor: "rgba(0,0,0,0.15)",
  },
  headerContent: { paddingHorizontal: 20, gap: 4 },
  catBadge: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginBottom: 4 },
  catBadgeText: { color: "#FFFFFF", fontSize: 11 },
  drugTitle: { fontSize: 23, color: "#FFFFFF", letterSpacing: -0.5 },
  genericTitle: { fontSize: 14, color: "rgba(255,255,255,0.75)" },
  scrollContent: { padding: 12, gap: 6 },
  weightBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 10,
    padding: 12,
    marginBottom: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  weightBannerText: { fontSize: 13, flex: 1 },
  weightBannerValue: { fontSize: 18 },
  patientCard: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 6,
  },
  patientHead: { flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 10 },
  patientHeadText: { fontSize: 13, flex: 1 },
  patientRow: { flexDirection: "row", gap: 12 },
  patientField: { flex: 1, minWidth: 0 }, // K3: web TextInput intrinsic width pushed yrs/mo off-screen
  patientLabel: { fontSize: 11.5, marginBottom: 5 },
  patientInput: {
    minWidth: 0,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 52,
    fontSize: 17,
  },
  ageRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  ageInput: { flex: 1, minWidth: 0 },
  unitChip: { borderRadius: 8, paddingHorizontal: 12, minHeight: 48, alignItems: "center", justifyContent: "center" },
  patientHint: { fontSize: 11, marginTop: 9 },
  infusionCard: { flexDirection: "row", alignItems: "center", gap: 12 },
  infusionIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  invalidWeightNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 8,
    marginBottom: 6,
    backgroundColor: "#B91C1C",
  },
  invalidWeightText: { color: "#FFFFFF", fontSize: 13, flex: 1, lineHeight: 18 },
  weightWarningNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 8,
    marginBottom: 6,
    backgroundColor: "#D97706",
  },
  highAlertBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 8,
    marginBottom: 6,
    backgroundColor: "#B91C1C",
  },
  nearCapWarning: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: "#D97706",
  },
  shareBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    paddingVertical: 13,
    marginTop: 8,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 4,
    marginTop: 10,
    marginBottom: 4,
  },
  sectionTitle: { fontSize: 12, textTransform: "uppercase", letterSpacing: 0.8 },
  card: {
    borderRadius: 14,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  doseBlock: { padding: 14, gap: 10 },
  doseTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  routeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  routeText: { fontSize: 12 },
  freqText: { fontSize: 12.5, flex: 1, minWidth: 0, lineHeight: 17 },
  doseCalcRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    // O2: a long figure + max-dose box wrap instead of squeezing
    // the dose into a narrow column.
    flexWrap: "wrap",
    gap: 10,
  },
  calcLabel: { fontSize: 11, marginBottom: 2 },
  calcValue: { fontSize: 24, letterSpacing: -0.5 },
  perKgText: { fontSize: 11, marginTop: 2 },
  maxDoseBox: { padding: 10, borderRadius: 8, alignItems: "center" },
  maxDoseLabel: { fontSize: 10, marginBottom: 2 },
  maxDoseValue: { fontSize: 14 },
  maxDoseWarning: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: "#B91C1C",
  },
  maxDoseWarningText: { color: "#FFFFFF", fontSize: 13, flex: 1, lineHeight: 18 },
  noteBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    padding: 10,
    borderRadius: 8,
  },
  noteText: { fontSize: 12, flex: 1, lineHeight: 17 },
  listRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  listDot: { width: 6, height: 6, borderRadius: 3, marginTop: 5 },
  listText: { fontSize: 14, flex: 1, lineHeight: 20 },
  formulationsRow: { flexDirection: "row", flexWrap: "wrap", padding: 12, gap: 8 },
  formulationTag: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  formulationText: { fontSize: 13 },
  renalHeader: {
    flexDirection: "row",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  renalHeaderCell: { fontSize: 11, textTransform: "uppercase", letterSpacing: 0.5 },
  renalRow: {
    flexDirection: "row",
    paddingHorizontal: 14,
    paddingVertical: 12,
    alignItems: "flex-start",
    gap: 8,
  },
  renalGfrBox: {},
  renalGfr: { fontSize: 13 },
  renalAdjText: { fontSize: 13, lineHeight: 19 },
  referenceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 4,
    paddingVertical: 8,
    marginTop: 4,
  },
  referenceText: { fontSize: 12, fontStyle: "italic" },
});
