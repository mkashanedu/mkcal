/**
 * Patient Drug Chart (Point 10) — a printable one-page chart of the
 * current patient's regular medicines at the current weight.
 * The drug list comes from the user's Favorites (starred drugs); if no
 * drug favorites exist, the most recently used drugs are used instead.
 * Every dose is calculated live from the dataset via calculateDose —
 * nothing is hand-typed.
 */
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { goBack } from "@/lib/nav";
import React, { useMemo } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DRUGS, calculateDose } from "@/constants/allDrugs";
import { useWeight } from "@/context/WeightContext";
import { useFavorites } from "@/context/FavoritesContext";
import { useHistory } from "@/context/HistoryContext";
import { usePreferences } from "@/context/PreferencesContext";
import { isPlausibleWeightKg, weightImplausibleWarning } from "@/lib/plausibility";
import { profileMatchesPatient } from "@/lib/patientContext";
import { NO_MATCHING_DOSE_ROW, partitionDoseRows } from "@/lib/doseOrdering";

export default function DrugChartScreen() {
  const insets = useSafeAreaInsets();
  const { weight, weightConfirmed, age, ageConfirmed, profiles, activeProfileId } = useWeight();
  const { items } = useFavorites();
  const { entries } = useHistory();
  const { textScale } = usePreferences();
  const styles = makeStyles(textScale);
  // weightConfirmed adoption (reaudit-loop7-1 Misleading 3):
  // implausible weight must not print/share headed with that weight;
  // atropine/amiodarone overrides gated identically via doseText.
  const weightValid = weightConfirmed && isPlausibleWeightKg(weight);
  const weightImplausible = weightImplausibleWarning(weight, Number.isFinite(weight) && weight > 0 && !weightValid);
  // Context `age` is stored in YEARS; ageUnit is display-only.
  const ageYears = ageConfirmed && Number.isFinite(age) && age >= 0 ? age : undefined;
  const ageMonths = ageYears !== undefined ? ageYears * 12 : undefined;
  // Identity binding (loop8-2 W1): the printed/shared name must match
  // the CURRENT patient state exactly, or no name prints at all.
  // (Manual typing already clears activeProfileId; this is defence
  // in depth for relaunch/import/sync paths.)
  const namedProfile = profiles.find((p) => p.id === activeProfileId) ?? null;
  const patient = namedProfile && profileMatchesPatient(namedProfile, {
    weightKg: weight, weightInput: "", weightUnit: "kg", weightConfirmed,
    ageYears: age, ageInput: "", ageUnit: "years", ageConfirmed,
  }) ? namedProfile : null;

  const chartDrugs = useMemo(() => {
    const favIds = items.filter((i) => i.type === "drug").map((i) => i.id);
    let drugs = favIds
      .map((id) => DRUGS.find((d) => d.id === id))
      .filter((d): d is (typeof DRUGS)[number] => !!d);
    if (drugs.length === 0) {
      const recentIds: string[] = [];
      for (const e of entries) {
        const did = (e as any).drugId ?? (e as any).id;
        if (typeof did === "string" && !recentIds.includes(did)) recentIds.push(did);
        if (recentIds.length >= 10) break;
      }
      drugs = recentIds
        .map((id) => DRUGS.find((d) => d.id === id))
        .filter((d): d is (typeof DRUGS)[number] => !!d);
    }
    return drugs.slice(0, 14);
  }, [items, entries]);

  const doseText = (drugId: string, doseIdx: number): string => {
    const d = DRUGS.find((x) => x.id === drugId);
    if (!d || !d.doses[doseIdx] || !weightValid) return "—";
    // Safety overrides the generic engine cannot express:
    if (drugId === "atropine" && doseIdx === 0) return `${+Math.min(Math.max(0.02 * weight, 0.1), 0.5).toFixed(2)} mg (min 0.1 · max 0.5)`;
    if (drugId === "amiodarone" && doseIdx === 0) return `${Math.min(Math.round(5 * weight), 300)} mg 1st · then ${Math.min(Math.round(5 * weight), 150)} mg (max 150)`;
    const r = calculateDose(d.doses[doseIdx], weight, ageMonths);
    if (r.dose !== "—" || !r.compatibilityStatus || ageMonths === undefined) return r.dose;
    // Fluid retry only at the CONFIRMED age — never an assumed age
    // (reaudit-loop8-1 Misleading 6: an assumed 12 mo printed doses
    // computed at 12 mo when age was never entered).
    return calculateDose(d.doses[doseIdx], weight, ageMonths, "0.9% NaCl").dose;
  };

  // M1: a printed patient chart must never spend its 3 slots on
  // neonate/other-band rows and cut off this child's row (the old
  // doses.slice(0, 3)). Up to 3 rows matching the entered
  // age/weight, original indices kept (atropine/amiodarone overrides
  // are index-bound); other bands are not printed at all here — they
  // stay on the drug page under their collapsed label.
  const chartRowsFor = (d: (typeof DRUGS)[number]) => {
    const { primary, otherBands } = partitionDoseRows(d.doses, weightValid ? weight : 0, ageMonths);
    return { shown: primary.slice(0, 3), moreMatching: Math.max(0, primary.length - 3), otherBands: otherBands.length, noneMatching: primary.length === 0 };
  };
  const moreRowsNote = (r: ReturnType<typeof chartRowsFor>) =>
    r.moreMatching > 0 || r.otherBands > 0
      ? `+ ${r.moreMatching > 0 ? `${r.moreMatching} more matching row(s)` : ""}${r.moreMatching > 0 && r.otherBands > 0 ? " and " : ""}${r.otherBands > 0 ? `${r.otherBands} other age/weight band(s), not this patient` : ""} — see the drug page`
      : null;

  const today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

  const buildText = () => {
    const lines = [
      `PATIENT DRUG CHART — ${patient ? patient.name + " · " : ""}${weightValid ? weight + " kg" : "weight not confirmed — doses not calculated"}${ageYears !== undefined ? ` · ${ageYears.toFixed(ageYears < 2 ? 1 : 0)} yrs` : " · age not confirmed — age-gated doses not calculated"} · ${today}`,
      ...chartDrugs.flatMap((d) => {
        const r = chartRowsFor(d);
        if (r.noneMatching) return [`• ${d.name}: ⚠ ${NO_MATCHING_DOSE_ROW}`];
        const note = moreRowsNote(r);
        return [
          ...r.shown.map(
            ({ row: dd, index: i }) => `• ${d.name} (${dd.label || dd.route || "dose"}): ${doseText(d.id, i)}${dd.frequency ? " · " + dd.frequency : ""}`
          ),
          ...(note ? [`  ${d.name}: ${note}`] : []),
        ];
      }),
      "Verify every dose before administration. PeadsCal.",
    ];
    return lines.join("\n");
  };

  const handlePrint = async () => {
    if (Platform.OS === "web") {
      try {
        (globalThis as any).window?.print?.();
        return;
      } catch {}
    }
    try {
      await Share.share({ message: buildText(), title: "Patient Drug Chart" });
    } catch {}
  };

  const topOffset = Platform.OS === "web" ? 10 : insets.top;

  return (
    <View style={[styles.screen, { paddingTop: topOffset }]}>
      <View style={styles.headerRow}>
        <Pressable onPress={() => goBack(router)} style={styles.backBtn}>
          <Feather name="arrow-left" size={18} color="#0D1B2A" />
          <Text style={styles.backText}>Back</Text>
        </Pressable>
        <Pressable onPress={handlePrint} style={styles.printBtn}>
          <Feather name="printer" size={16} color="#FFFFFF" />
          <Text style={styles.printText}>Print / Share</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.sheet}>
          <Text style={[styles.title, { fontFamily: "Inter_800ExtraBold" }]}>
            PATIENT DRUG CHART
          </Text>
          <Text style={[styles.sub, { fontFamily: "Inter_400Regular" }]}>
            {patient ? `Patient: ${patient.name}  ·  ` : ""}Weight: {weightValid ? `${weight} kg` : "not confirmed"}
            {ageYears !== undefined ? `  ·  Age: ${ageYears.toFixed(ageYears < 2 ? 1 : 0)} yrs` : "  ·  Age not set"}
            {`  ·  ${today}`}
          </Text>
          {!weightValid ? (
            <Text style={styles.warn}>{weightImplausible ?? "First enter the correct weight on a drug page."} This chart does not print doses until a plausible weight is confirmed.</Text>
          ) : chartDrugs.length === 0 ? (
            <Text style={styles.warn}>
              No drug found for the chart — first add your everyday drugs to Favorites with the ★ (star), and the chart will be built from them.
            </Text>
          ) : (
            chartDrugs.map((d) => (
              <View key={d.id} style={styles.drugBlock}>
                <Text style={[styles.drugName, { fontFamily: "Inter_700Bold" }]}>{d.name}</Text>
                {chartRowsFor(d).noneMatching ? (
                  <Text style={styles.warn}>⚠ {NO_MATCHING_DOSE_ROW}</Text>
                ) : chartRowsFor(d).shown.map(({ row: dd, index: i }) => (
                  <View key={i} style={styles.row}>
                    <Text style={[styles.rowLabel, { fontFamily: "Inter_400Regular" }]}>
                      {dd.label || dd.route || "Dose"} {dd.frequency ? `· ${dd.frequency}` : ""}
                    </Text>
                    <Text style={[styles.rowValue, { fontFamily: "Inter_700Bold" }]}>
                      {doseText(d.id, i)}
                    </Text>
                  </View>
                ))}
                {!chartRowsFor(d).noneMatching && moreRowsNote(chartRowsFor(d)) && (
                  <Text style={[styles.rowLabel, { fontFamily: "Inter_400Regular", fontStyle: "italic", marginTop: 2 }]}>
                    {moreRowsNote(chartRowsFor(d))}
                  </Text>
                )}
              </View>
            ))
          )}
          <Text style={[styles.footer, { fontFamily: "Inter_400Regular" }]}>
            Chart shows up to 14 favourite/recent drugs, up to 3 dose rows each matching the entered age/weight (other age/weight bands are not printed), with indication labels — it is NOT the full formulary. Doses calculated by PeadsCal from its dataset (Harriet Lane 24e / PALS 2025). Verify every dose before administration.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function makeStyles(ts: number) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: "#F0F4F8" },
    headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 14, paddingVertical: 8 },
    backBtn: { flexDirection: "row", alignItems: "center", gap: 6, padding: 8 },
    backText: { fontSize: 14, color: "#0D1B2A", fontFamily: "Inter_600SemiBold" },
    printBtn: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: "#059669", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 9 },
    printText: { color: "#FFFFFF", fontSize: 13.5, fontFamily: "Inter_700Bold" },
    content: { padding: 14, paddingBottom: 30 },
    sheet: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 18, borderWidth: 1, borderColor: "#E2E8F0" },
    title: { fontSize: Math.round(17 * ts), color: "#0D1B2A", letterSpacing: 0.4 },
    sub: { fontSize: Math.round(12 * ts), color: "#475569", marginTop: 4, marginBottom: 10 },
    warn: { fontSize: Math.round(13 * ts), color: "#92400E", lineHeight: 19, fontFamily: "Inter_400Regular" },
    drugBlock: { borderTopWidth: 1, borderTopColor: "#E2E8F0", paddingVertical: 8 },
    drugName: { fontSize: Math.round(13.5 * ts), color: "#0D1B2A", marginBottom: 3 },
    row: { flexDirection: "row", justifyContent: "space-between", gap: 10, paddingVertical: 2 },
    rowLabel: { flex: 1, fontSize: Math.round(12 * ts), color: "#475569" },
    rowValue: { fontSize: Math.round(12.5 * ts), color: "#0D1B2A" },
    footer: { fontSize: Math.round(11 * ts), color: "#64748B", marginTop: 12, lineHeight: 15 },
  });
}
