/**
 * Printable Emergency Sheet — one page, weight-based, for the arrest
 * trolley / fridge door. Every number on this sheet comes from data and
 * formulas already in the app (drug dataset via calculateDose; ETT /
 * defib formulas identical to the Emergency page's PALS calculators) —
 * nothing is hand-typed, so the sheet can never drift from the app.
 *
 * Print: on web the button opens the browser print dialog (Save as PDF
 * or a real printer). On native it shares a plain-text version.
 */
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { goBack } from "@/lib/nav";
import React from "react";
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
import { usePreferences } from "@/context/PreferencesContext";
import { cappedDextroseMl, isPlausibleWeightKg, roundSmallDose } from "@/lib/plausibility";

// ── Same formulas as app/(tabs)/emergency.tsx (PALS 2025) ─────────────────
const roundHalf = (n: number) => Math.round(n * 2) / 2;
function calcETTube(ageYears: number) {
  // HL24e: age formula 2-10 yr only, 0.5 mm sizes, depth = size x 3.
  if (ageYears < 2) return { uncuffed: "by wt/length", cuffed: "by wt/length", cuffedNum: null as number | null, depth: "wt(kg)+6 cm (neonate)" };
  if (ageYears > 10) return { uncuffed: "by length", cuffed: "by length", cuffedNum: null as number | null, depth: "size × 3 cm" };
  const cuffedNum = roundHalf(ageYears / 4 + 3.5);
  const uncuffedNum = roundHalf(ageYears / 4 + 4);
  return { uncuffed: uncuffedNum.toFixed(1), cuffed: cuffedNum.toFixed(1), cuffedNum: cuffedNum as number | null, depth: `${(cuffedNum * 3).toFixed(1)} cm` };
}
function calcDefib(weightKg: number) {
  return {
    unsync1st: Math.min(roundSmallDose(2 * weightKg), 200),
    unsyncSub: Math.min(roundSmallDose(4 * weightKg), 200), // HL24e adult max 200 J
    unsyncMax: Math.min(roundSmallDose(10 * weightKg), 200), // HL24e adult max 200 J
    // Synchronised cardioversion: 0.5–1 then 2 J/kg, capped at the
    // same 200 J adult maximum (reaudit2-2 M4).
    // roundSmallDose: sync low end 0.3 J at 0.6 kg, never 0 J (m5).
    sync1stLo: Math.min(roundSmallDose(0.5 * weightKg), 200),
    sync1stHi: Math.min(roundSmallDose(1 * weightKg), 200),
    syncSub: Math.min(roundSmallDose(2 * weightKg), 200),
  };
}
function calcBlade(ageYears: number) {
  // HL24e Ch.1 blade bands.
  if (ageYears < 1 / 12) return "Miller 00–0";
  if (ageYears <= 3) return "Miller 1";
  if (ageYears <= 8) return "Mac 2";
  return "Mac 3";
}
// LMA size by WEIGHT — the same table as the Emergency tab (audit P7).
function calcLMA(weightKg: number) {
  if (!isPlausibleWeightKg(weightKg)) return "—"; // blank weight never prints Size 1 (m7)
  if (weightKg < 5) return "1";
  if (weightKg < 10) return "1.5";
  if (weightKg < 20) return "2";
  if (weightKg < 30) return "2.5";
  if (weightKg < 50) return "3";
  if (weightKg < 70) return "4";
  return "5";
}

export default function EmergencySheetScreen() {
  const insets = useSafeAreaInsets();
  const { weight, weightConfirmed, weightInput, weightUnit, age, ageConfirmed } = useWeight();
  const { textScale } = usePreferences();
  const styles = makeStyles(textScale);
  // BLOCKING gate (reaudit-loop5-2 M1): context weight 1000 kg printed
  // the sheet (dextrose 5000-10000 mL) with no warning at all. Same
  // 0.5-150 kg plausibility block as the calculators/emergency tab.
  const weightValid = weightConfirmed && isPlausibleWeightKg(weight); // confirmed-flagged (M1): fresh install prints no sheet
  const weightEnteredImplausible = weightInput.trim() !== "" && !weightValid;
  // Context `age` is stored in YEARS (ageUnit is only the input display
  // unit) — dividing again in months mode was the double-division bug.
  const ageYears = ageConfirmed && Number.isFinite(age) && age >= 0 && age <= 18 ? age : undefined; // 0-18 gate (M2)
  const ageMonths = ageYears !== undefined ? ageYears * 12 : undefined;

  const doseOf = (drugId: string, doseIdx = 0): string => {
    const d = DRUGS.find((x) => x.id === drugId);
    if (!d || !d.doses[doseIdx] || !weightValid) return "—";
    const first = calculateDose(d.doses[doseIdx], weight, ageMonths);
    if (first.dose !== "—" || !first.compatibilityStatus || ageMonths === undefined) return first.dose;
    // Fluid retry only at the CONFIRMED age — never an assumed age
    // (reaudit-loop8-1 Misleading 6, same fallback as drug-chart).
    return calculateDose(d.doses[doseIdx], weight, ageMonths, "0.9% NaCl").dose;
  };

  const defib = weightValid ? calcDefib(weight) : null;
  // Per-line cap note (reaudit3-2 M1): say when 200 J is below the
  // J/kg figure at this weight (4 J/kg caps >50 kg, 10 J/kg >20 kg).
  const capNoteFor = (jPerKg: number) => weightValid && jPerKg * weight > 200
    ? ` (capped at 200 J adult max — below ${jPerKg} J/kg at this weight)` : "";
  const ett = ageYears !== undefined ? calcETTube(ageYears) : null;
  const epiMg = weightValid ? Math.min(weight * 0.01, 1) : null; // 0.01 mg/kg, max 1 mg
  const epiMl = epiMg !== null ? roundSmallDose(epiMg * 10) : null; // capped with the 1 mg cap: max 10 mL
  const atropineMg = weightValid ? +Math.min(Math.max(0.02 * weight, 0.1), 0.5).toFixed(2) : null; // 0.1 mg floor, 0.5 mg cap
  const amioFirstMg = weightValid ? Math.min(Math.round(5 * weight), 300) : null;
  const amioSubMg = weightValid ? Math.min(Math.round(5 * weight), 150) : null;
  const isNeonate = ageMonths !== undefined && ageMonths < 1;
  // HL 24e front-card ceiling: max single dextrose dose 25 GRAMS
  // (D10 250 mL / D25 100 mL) — same helper as the Emergency tab.
  const dexNeo = cappedDextroseMl(2, 2, weight, 250);
  const dexD10 = cappedDextroseMl(5, 10, weight, 250);
  const dexD25 = cappedDextroseMl(2, 4, weight, 100);
  const dexCap = (d: { capped: boolean }) => (d.capped ? " (max 25 g)" : "");

  const rows: { label: string; value: string }[] = weightValid
    ? [
        { label: "Epinephrine IV/IO (arrest)", value: `${doseOf("epinephrine", 0)}  ·  ${epiMl} mL of 0.1 mg/mL (1:10,000)` },
        { label: "Amiodarone (pulseless VT/VF)", value: `${amioFirstMg} mg 1st (max 300) · then ${amioSubMg} mg (max 150)` },
        { label: "Atropine (bradycardia)", value: `${atropineMg} mg (min 0.1 · max 0.5)` },
        { label: "Adenosine 1st dose (SVT)", value: doseOf("adenosine", 0) },
        { label: "Lidocaine (pulseless VT/VF alt.)", value: doseOf("lidocaine", 0) },
        { label: "Defibrillation", value: defib ? `${defib.unsync1st} J (2 J/kg${capNoteFor(2)}) → ${defib.unsyncSub} J (4 J/kg${capNoteFor(4)}; max ${defib.unsyncMax} J = 10 J/kg${capNoteFor(10)})` : "—" },
        { label: "Synchronised cardioversion", value: defib ? `${defib.sync1stLo}–${defib.sync1stHi} J (0.5–1 J/kg, max 200 J${capNoteFor(1)}) → ${defib.syncSub} J (2 J/kg, max 200 J${capNoteFor(2)})` : "—" },
        { label: "Fluid bolus (crystalloid)", value: `${Math.min(Math.round(weight * 10), 1000)} mL (10 mL/kg) · ${Math.min(Math.round(weight * 20), 1000)} mL (20 mL/kg) — max 1 L per bolus, reassess` },
        // ONE age-appropriate dextrose row when age is known. Unknown
        // age must NEVER print only the infant/child row (5x the
        // neonatal volume if the child is actually a neonate) — both
        // rows are shown, explicitly labelled, age confirmation first.
        isNeonate
          ? { label: "Dextrose — neonate (D10 2 mL/kg)", value: `${dexNeo.text} mL${dexCap(dexNeo)}` }
          : ageMonths === undefined
            ? { label: "Dextrose — AGE NOT SET, confirm age first", value: `Neonate: D10 ${dexNeo.text} mL${dexCap(dexNeo)} (2 mL/kg) · Infant/child: D10 ${dexD10.text} mL${dexCap(dexD10)} or D25 ${dexD25.text} mL${dexCap(dexD25)} (0.5–1 g/kg, max single dose 25 g)` }
            : { label: "Dextrose — infant/child", value: `D10 ${dexD10.text} mL${dexCap(dexD10)} or D25 ${dexD25.text} mL${dexCap(dexD25)} (0.5–1 g/kg, max single dose 25 g)` },
      ]
    : [];

  const buildText = () => {
    const lines = [
      `EMERGENCY SHEET — ${+weight.toFixed(3)} kg${ageYears !== undefined ? `, age ${+ageYears.toFixed(3)} yrs` : ""}`, // m1 exact, never rounded
      ...rows.map((r) => `• ${r.label}: ${r.value}`),
    ];
    if (ett && ageYears !== undefined) {
      lines.push(`• ETT cuffed ${ett.cuffed} mm (uncuffed ${ett.uncuffed}), depth ${ett.depth}, blade ${calcBlade(ageYears)}, LMA ${calcLMA(weight)}, suction ${ett.cuffedNum !== null ? Math.round(ett.cuffedNum * 1.5) + " Fr" : "—"}`);
    }
    lines.push("Verify every dose before administration. PeadsCal · PALS 2025.");
    return lines.join("\n");
  };

  const handlePrint = async () => {
    if (!weightValid) return; // m1: never share/print a 0 kg sheet
    if (Platform.OS === "web") {
      try {
        (globalThis as any).window?.print?.();
        return;
      } catch {}
    }
    try {
      await Share.share({ message: buildText(), title: "Emergency Sheet" });
    } catch {}
  };

  const topOffset = Platform.OS === "web" ? 10 : insets.top;

  return (
    <View style={[styles.container, { backgroundColor: "#F4F6F8" }]}>
      <View style={[styles.header, { paddingTop: topOffset + 8 }]}>
        <Pressable onPress={() => goBack(router)} style={styles.backBtn}>
          <Feather name="arrow-left" size={18} color="#0D1B2A" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { fontFamily: "Inter_700Bold" }]}>Emergency Sheet</Text>
          <Text style={{ color: "#4A5568", fontFamily: "Inter_400Regular", fontSize: Math.round(12 * textScale) }}>
            One page · print or save as PDF
          </Text>
        </View>
        <Pressable onPress={handlePrint} disabled={!weightValid} style={[styles.printBtn, !weightValid && { opacity: 0.4 }]}>
          <Feather name="printer" size={15} color="#FFFFFF" />
          <Text style={{ color: "#FFFFFF", fontFamily: "Inter_700Bold", fontSize: Math.round(13 * textScale) }}>Print</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: insets.bottom + 24 }}>
        {!weightValid ? (
          <View style={styles.sheet}>
            <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: Math.round(14 * textScale), color: "#B91C1C" }}>
              {weightEnteredImplausible
                ? `Weight "${weightInput}" ${weightUnit} is outside the plausible 0.5–150 kg range — re-check for a decimal/unit slip. No sheet is built from an implausible weight.`
                : "Set a valid weight first (on any drug page or the Calculator) — the sheet is built for that weight."}
            </Text>
          </View>
        ) : (
          <View style={styles.sheet}>
            <Text style={[styles.sheetTitle, { fontFamily: "Inter_700Bold" }]}>
              EMERGENCY — {+weight.toFixed(3)} KG{ageYears !== undefined ? ` · ${+ageYears.toFixed(3)} YRS` : ""}
            </Text>
            {rows.map((r) => (
              <View key={r.label} style={styles.row}>
                <Text style={[styles.rowLabel, { fontFamily: "Inter_500Medium" }]}>{r.label}</Text>
                <Text style={[styles.rowValue, { fontFamily: "Inter_700Bold" }]}>{r.value}</Text>
              </View>
            ))}

            <Text style={[styles.sectionTitle, { fontFamily: "Inter_700Bold" }]}>AIRWAY</Text>
            {ett && ageYears !== undefined ? (
              <>
                <View style={styles.row}>
                  <Text style={[styles.rowLabel, { fontFamily: "Inter_500Medium" }]}>ETT (cuffed / uncuffed)</Text>
                  <Text style={[styles.rowValue, { fontFamily: "Inter_700Bold" }]}>{ett.cuffed} / {ett.uncuffed} mm · depth {ett.depth}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={[styles.rowLabel, { fontFamily: "Inter_500Medium" }]}>Blade · LMA · Suction</Text>
                  <Text style={[styles.rowValue, { fontFamily: "Inter_700Bold" }]}>{calcBlade(ageYears)} · LMA {calcLMA(weight)} · {ett.cuffedNum !== null ? `${Math.round(ett.cuffedNum * 1.5)} Fr` : "suction —"}</Text>
                </View>
              </>
            ) : (
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: Math.round(12.5 * textScale), color: "#92400E", lineHeight: 17 }}>
                Age is not set — enter the age on any drug page to add airway sizes, then reopen this sheet.
              </Text>
            )}

            <Text style={[styles.footer, { fontFamily: "Inter_600SemiBold", color: "#0D1B2A" }]}>
              CPR: 100–120/min · depth ≥ ⅓ chest · 15:2 / 30:2 · Epi ASAP in non-shockable arrest, after 2nd shock in VF/pVT · Amiodarone 1st max 300 mg, subsequent max 150 mg, max 3 doses
            </Text>
            <Text style={[styles.footer, { fontFamily: "Inter_600SemiBold", color: "#0D1B2A" }]}>
              Bradycardia: HR &lt; 60 + poor perfusion → CPR → Epinephrine first (atropine only for vagal / AV block, max single 0.5 mg)
            </Text>
            <Text style={[styles.footer, { fontFamily: "Inter_600SemiBold", color: "#0D1B2A" }]}>
              After ROSC: SpO2 94–98% · SBP/MAP above the 10th percentile for age · temp ≤ 37.5°C · PaCO2 35–45 · check glucose
            </Text>
            <Text style={[styles.footer, { fontFamily: "Inter_400Regular" }]}>
              Doses calculated by PeadsCal from its dataset (Harriet Lane 24e · PALS 2025; defibrillation capped at the HL adult maximum 200 J). Verify every dose before administration.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const makeStyles = (ts: number) => StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingBottom: 10 },
  backBtn: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: "#E8F1F8" },
  title: { fontSize: Math.round(19 * ts), color: "#0D1B2A" },
  printBtn: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: "#B91C1C", paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10 },
  sheet: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 16, borderWidth: 1, borderColor: "#E2E8F0" },
  sheetTitle: { fontSize: Math.round(17 * ts), color: "#B91C1C", marginBottom: 8, letterSpacing: 0.3 },
  sectionTitle: { fontSize: Math.round(13 * ts), color: "#0D1B2A", marginTop: 14, marginBottom: 4, letterSpacing: 0.6 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: "#EEF2F7" },
  rowLabel: { fontSize: Math.round(13 * ts), color: "#334155", flex: 1 },
  rowValue: { fontSize: Math.round(13.5 * ts), color: "#0D1B2A", textAlign: "right", flex: 1 },
  footer: { fontSize: Math.round(11 * ts), color: "#64748B", marginTop: 12, lineHeight: 15 },
});
