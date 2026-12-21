import { Feather } from "@expo/vector-icons";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";

import Colors from "@/constants/colors";
import { StarButton } from "@/components/StarButton";
import { useFavorites } from "@/context/FavoritesContext";
import { useTheme } from "@/context/ThemeContext";
import { useWeight, useSyncedWeightText, usePatientChangeReset } from "@/context/WeightContext";
import { deepLinkPrefillAllowed } from "@/lib/syncBackup";
import { useDrawer } from "@/context/DrawerContext";
import { ProfessionalFooter } from "@/components/ProfessionalFooter";
import { abgImpossibleCombos, cappedBolusMl, enteredImplausibleWarning, inPlausibleRange, isPlausibleWeightKg, strictNumber } from "@/lib/plausibility";

const C = Colors.light;

// ─── Shared sub-components ────────────────────────────────────────────────────

function SectionHeader({ title, icon, color, open, onToggle, isDark }: {
  title: string; icon: string; color: string;
  open: boolean; onToggle: () => void; isDark: boolean;
}) {
  return (
    <TouchableOpacity onPress={onToggle} activeOpacity={0.75}
      style={[sh.header, { backgroundColor: isDark ? "#0B352B" : "#FFF", borderColor: isDark ? "#1D5243" : "#E2E8F0" }]}>
      <View style={[sh.icon, { backgroundColor: color + "1A" }]}>
        <Feather name={icon as any} size={18} color={color} />
      </View>
      <Text style={[sh.title, { color: isDark ? "#C9E8DF" : "#0D1B2A" }]}>{title}</Text>
      <Feather name={open ? "chevron-up" : "chevron-down"} size={20} color={isDark ? "#83ACA1" : "#8A9BB0"} />
    </TouchableOpacity>
  );
}

function InputField({ label, value, onChange, placeholder, unit, isDark }: {
  label: string; value: string; onChange: (t: string) => void;
  placeholder?: string; unit?: string; isDark: boolean;
}) {
  const border = isDark ? "#1D5243" : "#E2E8F0";
  const bg = isDark ? "#041B16" : "#F8FAFC";
  const text = isDark ? "#C9E8DF" : "#0D1B2A";
  const muted = isDark ? "#83ACA1" : "#8A9BB0";
  return (
    <View style={sh.inputWrap}>
      <Text style={[sh.label, { color: muted }]}>{label}</Text>
      <View style={sh.inputRow}>
        <TextInput
          style={[sh.input, { color: text, backgroundColor: bg, borderColor: border, flex: 1 }]}
          value={value} onChangeText={onChange}
          keyboardType="decimal-pad" placeholder={placeholder ?? "0"}
          placeholderTextColor={muted} />
        {unit ? <Text style={[sh.unit, { color: muted }]}>{unit}</Text> : null}
      </View>
    </View>
  );
}

function ResultBox({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <View style={[sh.resultBox, { backgroundColor: color + "12", borderColor: color + "40" }]}>
      {children}
    </View>
  );
}

function ResultRow({ label, value, color, large }: { label: string; value: string; color: string; large?: boolean }) {
  return (
    <View style={sh.resultRow}>
      <Text style={[sh.resultLabel, { color: color + "BB" }]}>{label}</Text>
      <Text style={[sh.resultValue, { color, fontSize: large ? 22 : 16 }]}>{value}</Text>
    </View>
  );
}

function InfoBox({ color, title, text, isDark }: { color: string; title: string; text: string; isDark: boolean }) {
  return (
    <View style={[sh.infoBox, { backgroundColor: color + "10", borderColor: color + "30" }]}>
      <Text style={[sh.infoTitle, { color }]}>{title}</Text>
      <Text style={[sh.infoText, { color: isDark ? "#83ACA1" : "#475569" }]}>{text}</Text>
    </View>
  );
}

function WarningBox({ color, title, text, isDark }: { color: string; title: string; text: string; isDark: boolean }) {
  return (
    <View style={[sh.infoBox, { backgroundColor: color + "12", borderColor: color + "50" }]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 }}>
        <Feather name="alert-circle" size={16} color={color} />
        <Text style={[sh.infoTitle, { color }]}>{title}</Text>
      </View>
      <Text style={[sh.infoText, { color: isDark ? "#83ACA1" : "#475569" }]}>{text}</Text>
    </View>
  );
}

function Chip({ label, selected, color, onPress }: { label: string; selected: boolean; color: string; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress}
      style={[sh.chip, { backgroundColor: selected ? color : "transparent", borderColor: selected ? color : "#64748B" }]}>
      <Text style={[sh.chipText, { color: selected ? "#FFF" : "#64748B" }]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ─── ABG Interpretation ───────────────────────────────────────────────────────
// Section body wrapper — MODULE LEVEL on purpose. This used to be defined
// inside CalcsScreen; a component defined inside another component gets a
// new identity on every render, so every TextInput inside every section
// remounted on each keystroke and the keyboard dismissed after one press.
const CALC_SECTION_KEYS = ["elec", "abg", "osmo", "airway", "tran", "seiz", "card", "burns", "bloods"];

function Body({ children, isDark }: { children: React.ReactNode; isDark: boolean }) {
  const cardBg = isDark ? "#0B352B" : "#FFF";
  const border = isDark ? "#1D5243" : "#E2E8F0";
  return (
    <View style={[sh.body, { backgroundColor: cardBg, borderColor: border }]}>
      {children}
    </View>
  );
}

function interpretABG(
  pH: number, pco2: number, hco3: number, source: "arterial" | "venous" | "capillary" = "arterial",
  na: number, cl: number, bd: number, wt: number,
  pao2: number = NaN, fio2: number = NaN, lactate: number = NaN, albumin: number = NaN,
  ageBand: "neonate" | "child" = "child"
) {
  // Plausibility (reaudit-loop4-2 M5 sweep): pH 74 / pCO2 4000 /
  // HCO3 240 are decimal slips, not interpretations. Optional values
  // outside plausible ranges are ignored below, never computed with.
  if (!inPlausibleRange(pH, 6.5, 7.9) || !inPlausibleRange(pco2, 5, 200) || !inPlausibleRange(hco3, 2, 60)) return null;
  const base = {
    arterial: { phMin: 7.35, phMax: 7.45, pco2Min: 35, pco2Max: 45, pco2Normal: 40 },
    venous: { phMin: 7.31, phMax: 7.41, pco2Min: 40, pco2Max: 50, pco2Normal: 45 },
    capillary: { phMin: 7.35, phMax: 7.45, pco2Min: 35, pco2Max: 45, pco2Normal: 40 },
  };
  const b = base[source];
  // Age-band HCO₃ baselines: neonate 20, infant–child 24 (venous keeps its own pH/pCO₂ offsets above).
  const hco3Base = ageBand === "neonate" ? 20 : 24;
  const hco3Min = ageBand === "neonate" ? 20 : 22;
  const hco3Max = 26;
  const acidBase = pH < b.phMin ? "Acidosis" : pH > b.phMax ? "Alkalosis" : "Normal pH";
  let primary = "";
  let compensation = "";
  let color = "#16A34A";
  let ag: number | null = null;
  let agCorrected: number | null = null;
  let agLabel = "";
  let agHigh = false;
  let deltaRatio: number | null = null;
  let deltaLabel = "";
  let mixed = "";
  let bicarbDose: number | null = null;
  let kWarning = "";
  let critical = "";
  let hhWarning = "";
  let pfRatio: number | null = null;
  let pfLabel = "";
  let aaGradient: number | null = null;
  let pao2Note = "";
  let lactateValue: number | null = null;
  let lactateLabel = "";
  let lactateColor = "#16A34A";

  // ── Henderson–Hasselbalch consistency check ──────────────────────────────
  const expectedPH = 6.1 + Math.log10(hco3 / (0.03 * pco2));
  if (Math.abs(pH - expectedPH) > 0.05) {
    hhWarning = "Values are not fully consistent — check for transcription/lab error (entered pH differs from Henderson–Hasselbalch expected pH)";
  }

  // ── Anion gap — calculated whenever Na, Cl and HCO₃ are present ──────────
  if (inPlausibleRange(na, 80, 200) && inPlausibleRange(cl, 50, 160)) {
    ag = +(na - (cl + hco3)).toFixed(1); // classify unrounded: 9.6 is low, never rounded to 10 (m4)
    if (inPlausibleRange(albumin, 0.5, 6)) agCorrected = +(ag + 2.5 * (4.0 - albumin)).toFixed(1);
    const agEff = agCorrected !== null ? agCorrected : ag;
    agHigh = agEff > 14;
    // A negative/low gap is not "Normal" (normal ~12): label it low
    // so -4 never reads as a reassuring NAGMA (W1 family).
    // Low gap is not "Normal (NAGMA)" (M5): NAGMA names a metabolic
    // acidosis; AG 2 with normal pH/HCO3 is a low gap to re-check
    // (albumin, paraprotein, lab/entry slip), not a reassuring label.
    const metabolicAcidosis = hco3 < hco3Min;
    // HL normal AG 10-14 (loop8-2 M6): 8-9.9 is BELOW usual, never
    // "within usual range" / "Normal (NAGMA)" green.
    agLabel = agHigh ? `High Anion Gap (HAGMA) = ${agEff}`
      : agEff < 10 ? `Low / below-usual anion gap = ${agEff} (HL normal 10–14) — re-check albumin/Na⁺/Cl⁻/HCO₃ entries (hypoalbuminaemia, paraprotein or lab slip); not a normal-gap acidosis label`
      : metabolicAcidosis ? `Normal Anion Gap (NAGMA) = ${agEff}`
      : `Anion gap = ${agEff} (within usual range; no metabolic acidosis to classify)`;
    if (agCorrected !== null) agLabel += " (albumin-corrected)";
    if (agEff < 10 && color === "#16A34A") color = "#D97706"; // below-usual gap never green-normal (M6)
    // ── Delta ratio (only when AG is high) ──
    if (agHigh) {
      const denom = hco3Base - hco3; // neonate base 20, child 24 (M6)
      if (denom > 0) {
        deltaRatio = +((agEff - 12) / denom).toFixed(2);
        deltaLabel = deltaRatio < 0.4 ? "HAGMA + NAGMA together (combined high + normal gap acidosis)"
          : deltaRatio <= 0.8 ? "Combined HAGMA + NAGMA possible"
          : deltaRatio <= 2.0 ? "Pure HAGMA"
          : "HAGMA + metabolic alkalosis together";
      } else {
        deltaLabel = "HCO₃ not reduced despite high AG — HAGMA + metabolic alkalosis together";
      }
    }
  }

  // ── Oxygenation (PaO₂ / FiO₂) ────────────────────────────────────────────
  if (inPlausibleRange(pao2, 10, 700) && inPlausibleRange(fio2, 21, 100)) {
    pfRatio = Math.round(pao2 / (fio2 / 100));
    pfLabel = (pfRatio > 300 ? "Normal oxygenation" : pfRatio >= 200 ? "Mild impairment" : pfRatio >= 100 ? "Moderate impairment" : "Severe impairment") + " (ADULT Berlin P/F bands, PEEP context — NOT a PARDS diagnosis; children: OI/OSI per PALICC/local protocol)";
    if (source === "arterial") {
      const PAO2 = (fio2 / 100) * (760 - 47) - pco2 / 0.8;
      aaGradient = +(PAO2 - pao2).toFixed(1);
    }
  }
  if (pao2 > 0 && source !== "arterial") {
    pao2Note = "PaO₂ interpretation needs an arterial sample — venous/capillary PaO₂ does not reflect oxygenation reliably. P/F shown for reference only; A–a gradient not calculated.";
  } else if (pao2 > 0 && !(fio2 > 0)) {
    pao2Note = "Enter FiO₂ to calculate the P/F ratio and A–a gradient.";
  }

  // ── Lactate ──────────────────────────────────────────────────────────────
  if (inPlausibleRange(lactate, 0.1, 40)) {
    lactateValue = lactate;
    if (lactate < 2) { lactateLabel = "Below 2 (context threshold, not a diagnosis - trend + perfusion)"; lactateColor = "#16A34A"; }
    else if (lactate <= 4) { lactateLabel = "Elevated — raised, sepsis/hypoperfusion check"; lactateColor = "#D97706"; }
    else { lactateLabel = "High — severe, urgent review"; lactateColor = "#DC2626"; }
  }

  // ── Compensation helpers: acute vs chronic for respiratory disorders ────
  const respAcidosisComp = (): string => {
    const d = pco2 - b.pco2Normal;
    const expAcute = hco3Base + 0.1 * d;
    const expChronic = hco3Base + 0.35 * d;
    if (Math.abs(hco3 - expAcute) <= 3) return `Fits acute compensation (expected HCO₃ ~${Math.round(expAcute)})`;
    if (Math.abs(hco3 - expChronic) <= 3) return `Fits chronic compensation (expected HCO₃ ~${Math.round(expChronic)})`;
    if (hco3 > expAcute + 3 && hco3 < expChronic - 3) return "Between acute and chronic — acute-on-chronic or partially compensated";
    if (hco3 > expChronic + 3) { mixed = "Mixed: Respiratory Acidosis + Metabolic Alkalosis"; return "HCO₃ above even chronic expectation — added metabolic alkalosis"; }
    mixed = "Mixed: Respiratory Acidosis + Metabolic Acidosis";
    return "HCO₃ below acute expectation — added metabolic acidosis";
  };
  const respAlkalosisComp = (): string => {
    const d = b.pco2Normal - pco2;
    const expAcute = hco3Base - 0.2 * d;
    const expChronic = hco3Base - 0.4 * d;
    if (Math.abs(hco3 - expAcute) <= 3) return `Fits acute compensation (expected HCO₃ ~${Math.round(expAcute)})`;
    if (Math.abs(hco3 - expChronic) <= 3) return `Fits chronic compensation (expected HCO₃ ~${Math.round(expChronic)})`;
    if (hco3 < expAcute - 3 && hco3 > expChronic + 3) return "Between acute and chronic — acute-on-chronic or partially compensated";
    if (hco3 > expAcute + 3) { mixed = "Mixed: Respiratory Alkalosis + Metabolic Alkalosis"; return "HCO₃ above acute expectation — added metabolic alkalosis"; }
    mixed = "Mixed: Respiratory Alkalosis + Metabolic Acidosis";
    return "HCO₃ below even chronic expectation — added metabolic acidosis";
  };
  const wintersComp = (): string => {
    const expPCO2 = 1.5 * hco3 + 8;
    if (Math.abs(pco2 - expPCO2) < 2) return "Appropriate compensation (Winter's formula)";
    if (pco2 > expPCO2 + 2) { mixed = "Mixed: Metabolic Acidosis + Respiratory Acidosis"; return "Inadequate resp. compensation"; }
    mixed = "Mixed: Metabolic Acidosis + Respiratory Alkalosis";
    return "Over-compensation";
  };

  if (pH < b.phMin) {
    color = "#DC2626";
    if (pco2 > b.pco2Max) {
      primary = "Respiratory Acidosis";
      compensation = respAcidosisComp();
    } else {
      primary = "Metabolic Acidosis";
      compensation = wintersComp();
      // Bicarbonate number ONLY behind its own indication gate (pH < 7.15);
      // above that, guidance text only — never a computed dose.
      if (isPlausibleWeightKg(wt) && inPlausibleRange(bd, 0.1, 40) && pH < 7.15) bicarbDose = +(0.3 * wt * bd).toFixed(1);
      kWarning = "Serum K\u207a drops as acidosis corrects. Monitor for hypokalemia.";
      color = "#E53E3E";
    }
  } else if (pH > b.phMax) {
    color = "#D97706";
    if (pco2 < b.pco2Min) {
      primary = "Respiratory Alkalosis";
      compensation = respAlkalosisComp();
    } else {
      primary = "Metabolic Alkalosis";
      const expPCO2 = 40 + (hco3 - hco3Base) * 0.7;
      compensation = Math.abs(pco2 - expPCO2) < 2 ? "Appropriate compensation" : "Inadequate or mixed disorder";
    }
  } else {
    // Normal pH — still detect compensated / mixed disorders.
    const co2Abn = pco2 > b.pco2Max || pco2 < b.pco2Min;
    const hco3Abn = hco3 > hco3Max || hco3 < hco3Min;
    if (co2Abn && hco3Abn && ((pco2 > b.pco2Max && hco3 > hco3Max) || (pco2 < b.pco2Min && hco3 < hco3Min))) {
      primary = "Compensated / mixed disorder — pH normal but pCO₂ & HCO₃ abnormal";
      color = "#D97706";
      if (pco2 > b.pco2Max) {
        const metAlkExp = 40 + (hco3 - hco3Base) * 0.7;
        compensation = Math.abs(pco2 - metAlkExp) < 2
          ? "Fits compensation for metabolic alkalosis (expected pCO₂ by formula)"
          : respAcidosisComp();
      } else {
        // Both low: compensated metabolic acidosis (Winter's) vs compensated respiratory alkalosis.
        const expW = 1.5 * hco3 + 8;
        const fitsW = Math.abs(pco2 - expW) < 2;
        const dA = b.pco2Normal - pco2;
        const fitsR = Math.abs(hco3 - (hco3Base - 0.2 * dA)) <= 3 || Math.abs(hco3 - (hco3Base - 0.4 * dA)) <= 3;
        if (fitsW && !fitsR) compensation = wintersComp();
        else if (fitsR && !fitsW) compensation = respAlkalosisComp();
        else if (fitsW && fitsR) compensation = "Fits both compensation patterns — fully compensated; primary disorder by clinical picture";
        else { compensation = "Fits neither compensation pattern — likely mixed disorder"; mixed = "Mixed disorder with normal pH — correlate clinically"; }
      }
    } else if (co2Abn || hco3Abn) {
      primary = "Compensated / mixed disorder — pH normal but pCO₂ or HCO₃ abnormal";
      color = "#D97706";
      compensation = "Interpret with the clinical picture — a normal pH does not exclude a significant disorder";
    } else {
      primary = "Normal acid-base status";
      if (agHigh) {
        mixed = "High anion gap present despite normal pH/pCO₂/HCO₃ — possible masked metabolic acidosis";
        color = "#D97706";
      }
    }
  }

  // Mutually impossible combinations (reaudit-loop5-2 W2): AG -104
  // labelled "Normal Anion Gap" and P/F 3333 / A-a -600 labelled
  // "Normal oxygenation" inside a green box. Contradiction overrides
  // every Normal label and the green colour — never measured-normal.
  // BOTH gaps tested (reaudit-loop6-2 W1): corrected -9 / 43.8 used
  // to bypass because only the raw gap was passed here.
  const contradictions = abgImpossibleCombos({ ag, agCorrected, pfRatio, aaGradient });
  if (contradictions.length > 0) {
    color = "#DC2626";
    if (primary === "Normal acid-base status")
      primary = "Contradictory values — re-check entries, do NOT interpret as normal";
    if ((ag !== null && (ag < -5 || ag > 40)) || (agCorrected !== null && (agCorrected < -5 || agCorrected > 40)))
      agLabel = `IMPOSSIBLE anion gap = ${agCorrected !== null ? agCorrected + " (albumin-corrected; raw " + ag + ")" : ag} — Na⁺/Cl⁻/HCO₃/albumin contradict each other, re-check entries`;
    if (pfRatio !== null && pfRatio > 700)
      pfLabel = "IMPOSSIBLE P/F — PaO₂/FiO₂ entries contradict each other, re-check both";
    mixed = [mixed, ...contradictions].filter(Boolean).join(" ");
  } else if (hhWarning && primary === "Normal acid-base status") {
    // Henderson-Hasselbalch-inconsistent values in normal bands are
    // still impossible together — amber, never green Normal.
    color = "#D97706";
    primary = "Values inconsistent (Henderson–Hasselbalch) — not normal, re-check entries";
  }

  if (pH < 7.20 || pH > 7.60) critical = "CRITICAL pH (app alert threshold <7.20 or >7.60, not a book treatment trigger): severe acid-base derangement - immediate senior review.";

  const hypoxia = pco2 > 50 ? "Hypercapnia present" : pco2 < b.pco2Min ? "Hypocapnia present" : "pCO\u2082 normal";
  return { acidBase, primary, compensation, color, hypoxia, ag, agCorrected, agLabel, agHigh, deltaRatio, deltaLabel, mixed, bicarbDose, kWarning, critical, hhWarning, contradictions, pfRatio, pfLabel, aaGradient, pao2Note, lactateValue, lactateLabel, lactateColor };
}

// ─── Status Epilepticus timer ──────────────────────────────────────────────────
function useSeizureTimer() {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const ref = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (running) {
      ref.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    } else {
      if (ref.current) clearInterval(ref.current);
    }
    return () => { if (ref.current) clearInterval(ref.current); };
  }, [running]);

  const reset = useCallback(() => { setRunning(false); setElapsed(0); }, []);
  return { elapsed, running, start: () => setRunning(true), pause: () => setRunning(false), reset };
}

function fmtTime(s: number) {
  const m = Math.floor(s / 60);
  const ss = s % 60;
  return `${m}:${ss.toString().padStart(2, "0")}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN SCREEN
// ─────────────────────────────────────────────────────────────────────────────
export default function CalcsScreen() {
  const insets = useSafeAreaInsets();
  const { isDark, toggleDark } = useTheme();
  const { weight: ctxWeight, weightConfirmed: ctxWeightConfirmed, age: ctxAge, ageConfirmed: ctxAgeConfirmed, identityEpoch: ctxIdentityEpoch } = useWeight();
  const { openDrawer } = useDrawer();
  const { isFav, toggleFav } = useFavorites();
  const topPadding = insets.top;

  const [openSection, setOpenSection] = useState<string | null>(null);
  const toggle = (key: string) => setOpenSection((p) => (p === key ? null : key));

  // Deep link from the Home mega-search: /(tabs)/calcs?section=<key> opens
  // that calculator section directly.
  // Lab Scan also deep-links here with prefill values for the Electrolyte
  // Correction section: ?section=elec&k=<K⁺>&na=<Na⁺>&wt=<kg> — the
  // prefill effect further below (after the electrolyte state) applies them.
  const { section: sectionParam, k: kParam, na: naParam, ion: ionParam, wt: wtParam } =
    useLocalSearchParams<{ section?: string; k?: string; na?: string; ion?: string; wt?: string }>();
  useEffect(() => {
    if (sectionParam && CALC_SECTION_KEYS.includes(sectionParam)) {
      setOpenSection(sectionParam);
    }
  }, [sectionParam]);

  const bg = isDark ? "#06231D" : "#F0F4F8";
  const border = isDark ? "#1D5243" : "#E2E8F0";
  const textPrimary = isDark ? "#C9E8DF" : "#0D1B2A";
  const textMuted = isDark ? "#83ACA1" : "#8A9BB0";

  // ── 1. Electrolyte state ──────────────────────────────────────────────────
  const [eWt, setEWt] = useState(ctxWeightConfirmed ? ctxWeight.toString() : "");
  useSyncedWeightText(setEWt); // follow patient changes; clear on unconfirm (M1)
  const [eIon, setEIon] = useState<"K" | "Na">("K");
  const [actualK, setActualK] = useState("");
  const [targetK, setTargetK] = useState("4.0");
  const [actualNa, setActualNa] = useState("");
  const [targetNa, setTargetNa] = useState("135");
  const eWtN = strictNumber(eWt) || 0;
  // Plausibility (reaudit-loop4-2 M5): target K typed 10 gave a
  // 240 mEq deficit + 6000 mL recipe. Weight 0.5-150 kg, actual K
  // 1-8, target K 2.5-5.5 mEq/L — outside, nothing is calculated.
  const eWtPlausible = isPlausibleWeightKg(eWtN);
  const actualKN = strictNumber(actualK), targetKN = strictNumber(targetK);
  const kInputsPlausible = eWtPlausible && inPlausibleRange(actualKN, 1, 8) && inPlausibleRange(targetKN, 2.5, 5.5);
  const kDeficit = eIon === "K" && kInputsPlausible ? +((targetKN - actualKN) * 0.3 * eWtN).toFixed(2) : 0;
  const naActualN = strictNumber(actualNa) || 0;
  const naTargetRaw = strictNumber(targetNa) || 0;
  // HL24e correction limits enforced in code: hyponatraemia rise
  // <=8 mEq/L/24 hr (chronic 4-6); hypernatraemia fall <=10-12/24 hr.
  const naTargetCapped = naActualN > 0 && naTargetRaw > naActualN ? Math.min(naTargetRaw, naActualN + 8) : naTargetRaw;
  const naInputsPlausible = eWtPlausible && inPlausibleRange(naActualN, 80, 200) && inPlausibleRange(naTargetRaw, 100, 160);
  const naDeficit = eIon === "Na" && naInputsPlausible && naTargetCapped > naActualN ? +((naTargetCapped - naActualN) * 0.6 * eWtN).toFixed(1) : 0;
  const freeWaterDeficitL = naActualN > 145 && inPlausibleRange(naActualN, 80, 200) && eWtPlausible ? +(0.6 * eWtN * (naActualN / 140 - 1)).toFixed(2) : 0;
  const kMaxPeriph = +(eWtN * 0.3).toFixed(1);
  const kMaxCentral = +(eWtN * 0.5).toFixed(1);
  // KCl recipe + pre-infusion checklist (ported from the Tools electrolytes screen)
  const [kCentral, setKCentral] = useState(false);
  const [kRestrict, setKRestrict] = useState(false);
  const [kChecklist, setKChecklist] = useState({ renal: false, ecg: false, mg: false, urine: false });
  const kChecklistDone = kChecklist.renal && kChecklist.ecg && kChecklist.mg && kChecklist.urine;
  // Peripheral concentration can NEVER exceed 40 mEq/L (HL24e) — fluid
  // restriction alone does not authorise 80 mEq/L peripherally.
  const kConc = kCentral ? 0.08 : 0.04;
  const kKClML = kDeficit > 0 ? Math.round((kDeficit / 2) * 10) / 10 : 0;
  const kTotalVol = kKClML > 0 ? Math.round(kDeficit / kConc) : 0;
  const kNSML = Math.max(0, kTotalVol - kKClML);
  const kRateMEqHr = eWtN > 0 ? (kCentral ? 0.5 : 0.3) * eWtN : 0;
  const kRateMLHr = kConc > 0 && kRateMEqHr > 0 ? Math.round(kRateMEqHr / kConc * 10) / 10 : 0;
  const kDurationHr = kRateMLHr > 0 && kTotalVol > 0 ? Math.round(kTotalVol / kRateMLHr * 10) / 10 : 0;

  // Lab Scan prefill: seed Actual K⁺ / Actual Na⁺ / Weight from the route
  // params a Lab Scan result link carries. Applied once per distinct
  // param set; values are sanity-ranged so a stray link can't seed
  // nonsense into a correction calculator.
  const prefillKey = `${kParam ?? ""}|${naParam ?? ""}|${ionParam ?? ""}|${wtParam ?? ""}`;
  const appliedPrefillRef = useRef("");
  useEffect(() => {
    if (!kParam && !naParam && !ionParam && !wtParam) return;
    if (appliedPrefillRef.current === prefillKey) return;
    const k = strictNumber(kParam ?? "");
    const na = strictNumber(naParam ?? "");
    const wt = strictNumber(wtParam ?? "");
    // Deep-link labs seed ONLY for the exact confirmed patient at
    // FIRST evaluation, bound to that identity epoch (loop10-2 W5):
    // wt mismatch/absent/unconfirmed rejects the WHOLE prefill
    // forever — it never retries into a later same-weight child
    // typed after the link opened. Exact weight is not identity.
    // Consumed either way (loop11-2 m2: dead bound-epoch ref
    // removed; consumption is the guard). Re-opening the identical
    // link does not re-seed — deliberate: a re-arm on focus/re-open
    // could retry into a later same-weight child.
    appliedPrefillRef.current = prefillKey;
    if (!deepLinkPrefillAllowed(wt, ctxWeight, ctxWeightConfirmed)) return;
    setEWt(String(wt));
    if (Number.isFinite(k) && k >= 0.5 && k <= 12) setActualK(String(k));
    if (Number.isFinite(na) && na >= 80 && na <= 200) setActualNa(String(na));
    if (ionParam === "K" || ionParam === "Na") setEIon(ionParam);
    else if (Number.isFinite(k)) setEIon("K");
    else if (Number.isFinite(na)) setEIon("Na");
  }, [prefillKey, kParam, naParam, ionParam, wtParam, ctxWeight, ctxWeightConfirmed, ctxIdentityEpoch]);

  // ── 2. ABG state ──────────────────────────────────────────────────────────
  const [abgPH, setAbgPH] = useState("");
  const [abgPCO2, setAbgPCO2] = useState("");
  const [abgHCO3, setAbgHCO3] = useState("");
  const [abgSource, setAbgSource] = useState<"arterial" | "venous" | "capillary" | null>(null); // null-start (m2): never assume arterial
  const [abgNa, setAbgNa] = useState("");
  const [abgCl, setAbgCl] = useState("");
  const [abgBD, setAbgBD] = useState("");
  const [abgWt, setAbgWt] = useState(ctxWeightConfirmed ? ctxWeight.toString() : "");
  useSyncedWeightText(setAbgWt); // follow patient changes; clear on unconfirm (M1)
  const [abgPaO2, setAbgPaO2] = useState("");
  const [abgFiO2, setAbgFiO2] = useState("");
  const [abgLactate, setAbgLactate] = useState("");
  const [abgAlbumin, setAbgAlbumin] = useState("");
  const [abgAgeBand, setAbgAgeBand] = useState<"neonate" | "child" | null>(null); // never silently assume child (age-default census)
  const [abgCopied, setAbgCopied] = useState(false);
  // FiO2 fraction guard (reaudit-loop5-2 M6, same as OSI): 0.21 means
  // 21% — convert and SAY so, never silently drop the P/F.
  const abgFiO2Raw = strictNumber(abgFiO2);
  const abgFiO2IsFraction = abgFiO2Raw > 0 && abgFiO2Raw <= 1;
  const abgFiO2Pct = abgFiO2IsFraction ? abgFiO2Raw * 100 : abgFiO2Raw;
  const abgResult = abgAgeBand === null || abgSource === null ? null : interpretABG(strictNumber(abgPH), strictNumber(abgPCO2), strictNumber(abgHCO3), abgSource, strictNumber(abgNa), strictNumber(abgCl), strictNumber(abgBD), strictNumber(abgWt), strictNumber(abgPaO2), abgFiO2Pct, strictNumber(abgLactate), strictNumber(abgAlbumin), abgAgeBand);
  // Entered-but-implausible warnings (M6): optional/core values typed
  // outside plausible ranges used to vanish silently (albumin 40 g/L,
  // lactate 0, negative base deficit, pH 74 -> result disappeared).
  const abgEnteredWarnings = [
    enteredImplausibleWarning("pH", abgPH, 6.5, 7.9),
    enteredImplausibleWarning("pCO₂", abgPCO2, 5, 200, " mmHg"),
    enteredImplausibleWarning("HCO₃", abgHCO3, 2, 60, " mEq/L"),
    enteredImplausibleWarning("Na⁺", abgNa, 80, 200, " mEq/L"),
    enteredImplausibleWarning("Cl⁻", abgCl, 50, 160, " mEq/L"),
    enteredImplausibleWarning("Base deficit", abgBD, 0, 40, " mEq/L — enter as a positive deficit"),
    enteredImplausibleWarning("Weight", abgWt, 0.5, 150, " kg"),
    enteredImplausibleWarning("PaO₂", abgPaO2, 10, 700, " mmHg"),
    abgFiO2.trim() !== "" && !abgFiO2IsFraction ? enteredImplausibleWarning("FiO₂", abgFiO2, 21, 100, "% (or fraction 0.21–1.0)") : null,
    enteredImplausibleWarning("Lactate", abgLactate, 0.1, 40, " mmol/L"),
    enteredImplausibleWarning("Albumin", abgAlbumin, 0.5, 6, " g/dL — 40 is g/L, divide by 10"),
  ].filter((w): w is string => w !== null);

  const buildAbgSummary = () => {
    if (!abgResult) return "";
    const lines: string[] = [];
    lines.push("PeadsCal — ABG Result");
    lines.push(`Source: ${abgSource ? abgSource[0].toUpperCase() + abgSource.slice(1) : "not selected"} · Age band: ${abgAgeBand === "neonate" ? "Neonate" : "Infant–Child"}`);
    const vals: string[] = [`pH ${abgPH}`, `pCO₂ ${abgPCO2} mmHg`, `HCO₃ ${abgHCO3} mEq/L`];
    if (abgPaO2) vals.push(`PaO₂ ${abgPaO2} mmHg`);
    if (abgFiO2) vals.push(`FiO₂ ${abgFiO2}%`);
    if (abgNa) vals.push(`Na ${abgNa}`);
    if (abgCl) vals.push(`Cl ${abgCl}`);
    if (abgBD) vals.push(`Base deficit ${abgBD}`);
    if (abgLactate) vals.push(`Lactate ${abgLactate} mmol/L`);
    if (abgAlbumin) vals.push(`Albumin ${abgAlbumin} g/dL`);
    lines.push(`Values: ${vals.join(" · ")}`);
    lines.push(`Status: ${abgResult.acidBase}`);
    lines.push(`Primary: ${abgResult.primary}`);
    if (abgResult.mixed) lines.push(`Mixed: ${abgResult.mixed}`);
    if (abgResult.compensation) lines.push(`Compensation: ${abgResult.compensation}`);
    if (abgResult.ag !== null) lines.push(`Anion gap: ${abgResult.agLabel}`);
    if (abgResult.agCorrected !== null) lines.push(`Corrected AG (albumin): ${abgResult.agCorrected}`);
    if (abgResult.deltaLabel) lines.push(`Delta ratio: ${abgResult.deltaRatio !== null ? abgResult.deltaRatio + " — " : ""}${abgResult.deltaLabel}`);
    if (abgResult.pfRatio !== null) lines.push(`P/F ratio: ${abgResult.pfRatio} (${abgResult.pfLabel})`);
    if (abgResult.aaGradient !== null) lines.push(`A–a gradient: ${abgResult.aaGradient} mmHg`);
    if (abgResult.lactateValue !== null) lines.push(`Lactate: ${abgResult.lactateValue} mmol/L — ${abgResult.lactateLabel}`);
    if (abgResult.bicarbDose !== null && isPlausibleWeightKg(strictNumber(abgWt))) lines.push(`Bicarbonate (pH<7.15, at ${abgWt} kg): ${abgResult.bicarbDose} mEq slow IV, ≤0.5 mEq/mL, ≤1 mEq/kg/hr, adequate ventilation required`);
    if (abgFiO2IsFraction) lines.push(`FiO₂ entered as fraction ${abgFiO2} = ${abgFiO2Pct}%`);
    for (const w of abgEnteredWarnings) lines.push(`⚠ ${w}`);
    for (const c of abgResult.contradictions) lines.push(`⚠ CONTRADICTION: ${c}`);
    if (abgResult.hhWarning) lines.push(`⚠ ${abgResult.hhWarning}`);
    if (abgResult.critical) lines.push(`⚠ ${abgResult.critical}`);
    lines.push("Verify against the prescription before administration.");
    return lines.join("\n");
  };
  const handleShareAbg = async () => {
    const text = buildAbgSummary();
    if (!text) return;
    if (Platform.OS === "web") {
      try {
        const nav: any = (globalThis as any).navigator;
        if (nav?.clipboard?.writeText) {
          await nav.clipboard.writeText(text);
          setAbgCopied(true);
          setTimeout(() => setAbgCopied(false), 2000);
          return;
        }
      } catch {}
      // Clipboard unavailable — fall through to Share.
    }
    try {
      await Share.share({ message: text, title: "ABG result" });
    } catch {}
  };

  // ── 3. Osmotherapy state ──────────────────────────────────────────────────
  const [osmoWt, setOsmoWt] = useState(ctxWeightConfirmed ? ctxWeight.toString() : "");
  useSyncedWeightText(setOsmoWt); // follow patient changes; clear on unconfirm (M1)
  const [mDose, setMDose] = useState("0.75");
  const [saline3Dose, setSaline3Dose] = useState("5");
  const osmoWtN = strictNumber(osmoWt) || 0;
  const osmoWtPlausible = isPlausibleWeightKg(osmoWtN); // 1000 kg -> mannitol 750 g blocked (M5)
  const mDoseEntered = strictNumber(mDose);
  const mDoseN = Math.min(Math.max(mDoseEntered || 0.75, 0.5), 1.0);
  const salineEntered = strictNumber(saline3Dose);
  // HL24e: 3% saline 5-10 mL/kg for acute neurologic deterioration/
  // herniation — this osmotherapy calculator is clamped to that range
  // (was 2-10). Symptomatic hyponatraemia is a different HL indication
  // (3-5 mL/kg over 15-30 min) and is not this calculator.
  const salineN = Math.min(Math.max(salineEntered || 5, 5), 10);
  const mannitolGrams = +(mDoseN * osmoWtN).toFixed(1);
  const mannitolVol20 = +(mannitolGrams / 0.2).toFixed(0);
  const mannitolVol25 = +(mannitolGrams / 0.25).toFixed(0);
  const salineVol = +(salineN * osmoWtN).toFixed(0);
  const mannitolRate = osmoWtN > 0 ? +(mannitolVol20 / 0.5).toFixed(0) : 0;

  // ── 4. Airway & Lines state ───────────────────────────────────────────────
  const [airAge, setAirAge] = useState("");
  const [airBW, setAirBW] = useState("");
  const airAgeN = strictNumber(airAge) || 0;
  const airBWN = strictNumber(airBW) || 0;
  // HL24e: ETT age formula 2-10 yr only, 0.5 mm sizes, depth = size x 3.
  const roundHalf = (n: number) => Math.round(n * 2) / 2;
  const ettInRange = airAgeN >= 2 && airAgeN <= 10;
  const uncuffed = ettInRange ? roundHalf(airAgeN / 4 + 4) : null;
  const cuffed = ettInRange ? roundHalf(airAgeN / 4 + 3.5) : null;
  const ettDepth = cuffed !== null ? +(cuffed * 3).toFixed(1) : null;
  const blade = !(airAgeN >= 0 && airAgeN <= 18) || airAge.trim() === "" ? "—" : airAgeN < 1 / 12 ? "Miller 00–0" : airAgeN <= 3 ? "Miller 1" : airAgeN <= 8 ? "Mac 2" : "Mac 3";
  // Birthweight gate (M5: 100 kg -> UAC 309 cm). Neonatal 0.3-6 kg.
  const airBWPlausible = inPlausibleRange(airBWN, 0.3, 6);
  const uacLow = airBWPlausible ? +(airBWN + 9).toFixed(1) : null;
  const uacHigh = airBWPlausible ? +(3 * airBWN + 9).toFixed(1) : null;
  // HL24e UVC length = 0.5 x UAC (high) length + 1.
  const uvc = airBWPlausible ? +(0.5 * (3 * airBWN + 9) + 1).toFixed(1) : null;

  // ── 6. Transfusion state ──────────────────────────────────────────────────
  const [tranWt, setTranWt] = useState(ctxWeightConfirmed ? ctxWeight.toString() : "");
  useSyncedWeightText(setTranWt); // follow patient changes; clear on unconfirm (M1)
  const [tranHct, setTranHct] = useState("");
  const [tranTargetHct, setTranTargetHct] = useState(""); // target is a clinical decision — never prefilled
  const tranWtN = strictNumber(tranWt) || 0;
  const tranWtPlausible = isPlausibleWeightKg(tranWtN); // 1000 kg -> PRBC 10 L blocked (M5)
  const prbcSimple = +(tranWtN * 10).toFixed(0);
  // HL24e Table 14.15: volume = EBV x (desired - actual Hct) / unit Hct
  // (unit Hct 55-70%). EBV assumed 80 mL/kg (infant/child) — stated on
  // screen. The old delta-Hct x kg x 3 formula (~2x overdose) is removed.
  const actualHctN = strictNumber(tranHct);
  const targetHctN = strictNumber(tranTargetHct);
  // Plausibility: actual Hct 1% or target 90% must not compute a huge
  // volume without a warning — the formula simply does not run.
  const hctPlausible = Number.isFinite(actualHctN) && Number.isFinite(targetHctN)
    && actualHctN >= 5 && actualHctN <= 70 && targetHctN >= 10 && targetHctN <= 60;
  const hctEntered = tranHct.trim() !== "" || tranTargetHct.trim() !== "";
  const hctDelta = hctPlausible ? targetHctN - actualHctN : 0;
  const prbcFormula = hctPlausible && hctDelta > 0 && tranWtPlausible
    ? Math.round((80 * tranWtN * hctDelta) / 60) : null;
  const prbcFormulaRange = prbcFormula !== null
    ? `${Math.round((80 * tranWtN * hctDelta) / 70)}–${Math.round((80 * tranWtN * hctDelta) / 55)} mL (unit Hct 70–55%)` : null;
  const prbcFormulaPerKg = prbcFormula !== null && tranWtN > 0 ? prbcFormula / tranWtN : null;
  const ffpVol = Math.round(tranWtN * 15);
  // HL platelets: <=30 kg 5-10 mL/kg or 1 equivalent unit (~50 mL) per
  // 5-10 kg; >30 kg 1 apheresis unit (~300 mL).
  const plateletsText = tranWtN <= 30
    ? `${Math.round(tranWtN * 5)}–${Math.round(tranWtN * 10)} mL (5–10 mL/kg) ≈ ${Math.max(1, Math.ceil(tranWtN / 10))}–${Math.max(1, Math.ceil(tranWtN / 5))} equivalent units`
    : "1 apheresis unit (~300 mL)";
  // HL cryoprecipitate by units: <5 kg 1 unit; 5-50 kg 1 unit/5-10 kg; >50 kg 1-2 pools.
  const cryoText = tranWtN < 5 ? "1 unit" : tranWtN <= 50
    ? `${Math.max(1, Math.ceil(tranWtN / 10))}–${Math.max(1, Math.ceil(tranWtN / 5))} units (1 unit/5–10 kg)`
    : "1–2 pools";

  // ── 7. Status Epilepticus state ───────────────────────────────────────────
  const [seWt, setSeWt] = useState(ctxWeightConfirmed ? ctxWeight.toString() : "");
  useSyncedWeightText(setSeWt); // follow patient changes; clear on unconfirm (M1)
  const [seAge, setSeAge] = useState("");
  const { elapsed, running, start, pause, reset } = useSeizureTimer();
  // BLOCKING weight gate (reaudit-loop5-2 M1): absurd weight used to
  // warn and compute — midazolam infusion start mg/hr was uncapped at
  // 1000 kg. Outside 0.5-150 kg no SE dose line is calculated (the
  // timer still runs). Per-dose caps still apply inside the gate.
  const seWtRaw = strictNumber(seWt) || 0;
  const seWtPlausible = isPlausibleWeightKg(seWtRaw);
  const seWtN = seWtPlausible ? seWtRaw : 0;
  const seWtOutOfRange = seWt.trim() !== "" && !seWtPlausible;
  const seAgeN = strictNumber(seAge) || 0;
  // HL rectal diazepam age bands: 2-5 yr 0.5, 6-11 yr 0.3, >=12 yr 0.2 mg/kg, max 20 mg.
  // Age must be plausible (0-18): age 100 used to fall into the >=12 band.
  const diazPrPerKg = !(seAgeN >= 0 && seAgeN <= 18) ? null : seAgeN >= 12 ? 0.2 : seAgeN >= 6 ? 0.3 : seAgeN >= 2 ? 0.5 : null;
  const diazPrDose = diazPrPerKg !== null ? Math.min(+(diazPrPerKg * seWtN).toFixed(2), 20) : null;
  const lorzDose = Math.min(+(0.1 * seWtN).toFixed(2), 4);
  const phenytoinDose = Math.min(+(20 * seWtN).toFixed(0), 1500);
  const phenytoinRate = Math.min(+(1 * seWtN).toFixed(0), 50);
  const fosRate = Math.min(+(2 * seWtN).toFixed(0), 150);
  const phenobarbLow = Math.min(+(15 * seWtN).toFixed(0), 1000);
  const phenobarb = Math.min(+(20 * seWtN).toFixed(0), 1000);
  const midazLoad = Math.min(+(0.2 * seWtN).toFixed(2), 10);
  const seStep = elapsed < 300 ? 0 : elapsed < 900 ? 1 : 2;

  // ── 8. Cardiac / Tet Spells state ─────────────────────────────────────────
  const [cardWt, setCardWt] = useState(ctxWeightConfirmed ? ctxWeight.toString() : "");
  useSyncedWeightText(setCardWt); // follow patient changes; clear on unconfirm (M1)
  const [pge1Dose, setPge1Dose] = useState("0.01");
  const [pge1ConcChoice, setPge1ConcChoice] = useState<1 | 10>(1);
  const cardWtN = strictNumber(cardWt) || 0;
  const cardWtPlausible = isPlausibleWeightKg(cardWtN);
  // Default = UNIT syringe 20 mcg/20 mL = 1 mcg/mL. 10 mcg/mL selectable
  // only explicitly — a rate for the wrong syringe is a 10x error.
  const pge1Conc = pge1ConcChoice;
  const pge1DoseEntered = strictNumber(pge1Dose);
  const pge1DoseValid = Number.isFinite(pge1DoseEntered) && pge1DoseEntered >= 0.005 && pge1DoseEntered <= 0.4;
  const pge1DoseN = pge1DoseValid ? pge1DoseEntered : 0;
  const pge1Rate = cardWtPlausible && pge1DoseValid ? +((pge1DoseN * cardWtN * 60) / pge1Conc).toFixed(2) : null;
  // Formulary caps (HL): morphine IV bolus adult max 5 mg; ketamine
  // 1-2 mg/kg max 200 mg/dose — uncapped at 100 kg before (M5).
  const morphineTet = Math.min(+(0.1 * cardWtN).toFixed(2), 5);
  const propranololTetLow = Math.min(+(0.15 * cardWtN).toFixed(2), 1);
  const propranololTetHigh = Math.min(+(0.25 * cardWtN).toFixed(2), 1);
  // HL24e phenylephrine child IV bolus 5-20 mcg/kg/dose, INITIAL max
  // 500 mcg/dose (subsequent 1000) — the old 200 mcg cap was unsourced.
  const phenylephrineTetLowMcg = Math.min(Math.round(5 * cardWtN), 500);
  const phenylephrineTetHighMcg = Math.min(Math.round(20 * cardWtN), 500);
  const ketamineTetLow = Math.min(+(1 * cardWtN).toFixed(1), 200);
  const ketamineTetHigh = Math.min(+(2 * cardWtN).toFixed(1), 200);

  // ── 9. GIR & TPN — removed in v14: the GIR tool is the single home (hub: Calculators & Protocols) ──

  // ── 10. Burns state ───────────────────────────────────────────────────────
  const [burnWt, setBurnWt] = useState(ctxWeightConfirmed ? ctxWeight.toString() : "");
  useSyncedWeightText(setBurnWt); // follow patient changes; clear on unconfirm (M1)
  const [burnBsa, setBurnBsa] = useState("");
  const [burnAge, setBurnAge] = useState<"child" | "infant" | null>(null); // never silently assume child (age-default census)
  const burnWtN = strictNumber(burnWt) || 0;
  const burnWtPlausible = isPlausibleWeightKg(burnWtN); // 1000 kg x 100% -> 400 L blocked (M5)
  const burnBsaRaw = strictNumber(burnBsa) || 0;
  // %TBSA entered as a fraction (0.5 for 50%) must not compute 40 mL:
  // <=1% is blocked with an explicit percent-vs-fraction warning.
  const burnBsaFractionTrap = burnBsaRaw > 0 && burnBsaRaw <= 1;
  const burnBsaValid = burnBsaRaw > 1 && burnBsaRaw <= 100;
  const burnBsaN = burnBsaValid ? burnBsaRaw : 0;
  const parkland24 = burnWtPlausible && burnBsaN > 0 ? +(4 * burnWtN * burnBsaN).toFixed(0) : 0;
  const parklandFirst8Rate = parkland24 > 0 ? Math.round(parkland24 * 0.5 / 8) : 0;
  const parklandNext16Rate = parkland24 > 0 ? Math.round(parkland24 * 0.5 / 16) : 0;
  const maintBurn = burnWtN <= 10 ? burnWtN * 100
    : burnWtN <= 20 ? 1000 + (burnWtN - 10) * 50
    : 1500 + (burnWtN - 20) * 20;
  const totalBurn24 = parkland24 + Math.round(maintBurn);

  // Patient-change reset (loop8-2 M1/M5): local age/assessment state
  // and prefilled labs belong to the previous patient — clear them
  // (age fields re-seed from the NEW confirmed age, bands re-derive,
  // ABG source un-selects) instead of compositing weight-new+age-old.
  usePatientChangeReset(() => {
    // Census-wide reset (M1): EVERY patient-bound local field, not a
    // field list — electrolytes+checklist, full ABG, osmotherapy,
    // airway, transfusion, SE (+timer), cardiac/PGE1, burns.
    const ageTxt = ctxAgeConfirmed ? String(ctxAge) : "";
    setEIon("K"); setActualK(""); setTargetK("4.0"); setActualNa(""); setTargetNa("135");
    setKCentral(false); setKRestrict(false);
    setKChecklist({ renal: false, ecg: false, mg: false, urine: false });
    setAbgPH(""); setAbgPCO2(""); setAbgHCO3(""); setAbgSource(null);
    setAbgNa(""); setAbgCl(""); setAbgBD(""); setAbgPaO2(""); setAbgFiO2("");
    setAbgLactate(""); setAbgAlbumin(""); setAbgCopied(false);
    setAbgAgeBand(ctxAgeConfirmed ? (ctxAge < 1 / 12 ? "neonate" : "child") : null);
    setMDose("0.75"); setSaline3Dose("5");
    setAirAge(ageTxt); setAirBW("");
    setTranHct(""); setTranTargetHct("");
    setSeAge(ageTxt); reset(); // seizure timer belongs to previous patient
    setPge1Dose("0.01"); setPge1ConcChoice(1);
    setBurnBsa("");
    setBurnAge(ctxAgeConfirmed ? (ctxAge < 1 ? "infant" : "child") : null);
    // appliedPrefillRef deliberately NOT cleared (M2): a stale link
    // never re-applies its labs to the next patient.
  });

  // ─── render helpers ───────────────────────────────────────────────────────
  // (Body is hoisted to module level above — see the note there.)

  return (
    <View style={[sh.container, { backgroundColor: bg }]}>
      {/* Header */}
      <View style={[sh.topHeader, { paddingTop: topPadding + 12, backgroundColor: isDark ? "#041B16" : "#FFF" }]}>
        <View style={sh.topHeaderRow}>
          <TouchableOpacity
            onPress={openDrawer}
            style={[sh.hamburgerBtn, { backgroundColor: isDark ? "#1D5243" : "#F0F4F8" }]}
            activeOpacity={0.7}
          >
            <Feather name="menu" size={20} color={isDark ? "#83ACA1" : C.tint} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={[sh.headerTitle, { color: textPrimary }]}>PeadsCal</Text>
            <Text style={[sh.headerSub, { color: textMuted }]}>
              Pediatric Clinical Guide • Clinical calculators · verify independently
            </Text>
          </View>
          <TouchableOpacity onPress={toggleDark}
            style={[sh.nightBtn, { backgroundColor: isDark ? "#1D5243" : "#F0F4F8" }]}>
            <Feather name={isDark ? "sun" : "moon"} size={18} color={isDark ? "#FFD700" : "#4A5568"} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 110 }}
        keyboardShouldPersistTaps="handled">

        {/* ══ 1. ELECTROLYTE CORRECTION ═════════════════════════════════════ */}
        <View style={sh.sWrap}>
          <SectionHeader title="Electrolyte Correction" icon="zap" color="#0D9488"
            open={openSection === "elec"} onToggle={() => toggle("elec")} isDark={isDark} />
          {openSection === "elec" && (
            <Body isDark={isDark}>
              <Text style={[sh.refText, { color: textMuted }]}>Ref: Harriet Lane 24e figures; tet-spell SEQUENCE/caps (propranolol initial cap, fluid/ketamine) are protocol conventions - cardiology/local protocol governs.</Text>
              <View style={sh.chipRow}>
                <Chip label="K⁺ Potassium" selected={eIon === "K"} color="#0D9488" onPress={() => setEIon("K")} />
                <Chip label="Na⁺ Sodium" selected={eIon === "Na"} color="#1E3A8A" onPress={() => setEIon("Na")} />
              </View>
              <InputField label="Weight (kg)" value={eWt} onChange={setEWt} placeholder="e.g. 15" isDark={isDark} />
              {eWt.trim() !== "" && !eWtPlausible && <Text style={[sh.refText, { color: "#DC2626" }]}>⚠ Weight outside 0.5–150 kg — re-check the entry; no correction is calculated.</Text>}
              {eIon === "K" && (actualK.trim() !== "" || targetK.trim() !== "") && eWtPlausible && !kInputsPlausible && actualK.trim() !== "" && <Text style={[sh.refText, { color: "#DC2626" }]}>⚠ K⁺ values implausible (actual 1–8, target 2.5–5.5 mEq/L) — re-check; no deficit/recipe is calculated.</Text>}
              {eIon === "Na" && actualNa.trim() !== "" && eWtPlausible && !naInputsPlausible && <Text style={[sh.refText, { color: "#DC2626" }]}>⚠ Na⁺ values implausible (actual 80–200, target 100–160 mEq/L) — re-check; no deficit is calculated.</Text>}

              {eIon === "K" ? (
                <>
                  <InputField label="Actual K⁺ (mEq/L)" value={actualK} onChange={setActualK} placeholder="e.g. 2.8" isDark={isDark} />
                  <InputField label="Target K⁺ (mEq/L) — default 4.0, edit if needed" value={targetK} onChange={setTargetK} placeholder="4.0" isDark={isDark} />
                  {kDeficit > 0 && eWtN > 0 && (
                    <ResultBox color="#0D9488">
                      <ResultRow label="K⁺ deficit ESTIMATE (formula, not a prescription)" value={`${kDeficit} mEq`} color="#0D9488" large />
                      <Text style={[sh.refText, { color: textMuted }]}>Serum-K deficit formulas are rough estimates. HL24e: mild/moderate replacement 1–2 mEq/kg/day, max 60 mEq/day; IV generally ≤1 mEq/kg over 1 hr with ECG monitoring. {kDeficit > 60 ? "⚠ This estimate exceeds 60 mEq — split, recheck levels, consultant decision. " : ""}Recheck K⁺ after each aliquot.</Text>
                      <ResultRow label="Max peripheral rate" value={`${kMaxPeriph} mEq/hr`} color="#0D9488" />
                      <ResultRow label="Max central rate" value={`${kMaxCentral} mEq/hr`} color="#0D9488" />
                    </ResultBox>
                  )}
                  <View style={sh.chipRow}>
                    <Chip label="🏥 Central Line" selected={kCentral} color="#0D9488" onPress={() => setKCentral(!kCentral)} />
                    <Chip label="💧 Restrict Fluids" selected={kRestrict} color="#7C3AED" onPress={() => setKRestrict(!kRestrict)} />
                  </View>
                  <View style={[sh.infoBox, { backgroundColor: "#D9770612", borderColor: "#D9770650" }]}>
                    <Text style={[sh.infoTitle, { color: "#D97706" }]}>⚠ Safety Checklist — Required Before Infusion</Text>
                    {([{ key: "renal", label: "Renal function (Cr / BUN) checked?" }, { key: "ecg", label: "Baseline ECG performed?" }, { key: "mg", label: "Magnesium levels normal (≥ 0.7 mmol/L)?" }, { key: "urine", label: "Urine output established / adequate?" }] as { key: keyof typeof kChecklist; label: string }[]).map((item) => (
                      <TouchableOpacity key={item.key} onPress={() => setKChecklist((p) => ({ ...p, [item.key]: !p[item.key] }))} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 }}>
                        <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: kChecklist[item.key] ? "#16A34A" : "#D97706", backgroundColor: kChecklist[item.key] ? "#16A34A" : "transparent", justifyContent: "center", alignItems: "center" }}>
                          {kChecklist[item.key] && <Feather name="check" size={13} color="#FFFFFF" />}
                        </View>
                        <Text style={{ flex: 1, fontSize: 13, color: kChecklist[item.key] ? "#16A34A" : textPrimary }}>{item.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {kDeficit > 0 && eWtN > 0 && kChecklistDone && (
                    <ResultBox color="#0D9488">
                      <Text style={[sh.infoTitle, { color: "#2563EB", marginBottom: 4 }]}>{kCentral ? "Central Line Recipe" : "Peripheral Line Recipe"}{kRestrict && !kCentral ? " — fluid-restricted PERIPHERAL stays at 40 mEq/L max; concentrated KCl needs a central line" : ""}</Text>
                      <ResultRow label="KCl drawn (ASSUMES 2 mEq/mL ampoule - READ YOUR VIAL, concentrations/policies differ)" value={`${kKClML} mL`} color="#0D9488" />
                      <ResultRow label="Add NS" value={`${kNSML} mL`} color="#0D9488" />
                      <ResultRow label="Total syringe" value={`${kTotalVol} mL`} color="#0D9488" />
                      <ResultRow label="Concentration" value={`${kCentral ? 80 : 40} mEq/L`} color="#0D9488" />
                      <ResultRow label="Infusion rate" value={`${kRateMLHr} mL/hr`} color="#0D9488" />
                      <ResultRow label="Infusion duration" value={`~${kDurationHr} hr`} color="#0D9488" />
                      <ResultRow label="Rate" value={`${kCentral ? 0.5 : 0.3} mEq/kg/hr`} color="#0D9488" />
                      <Text style={[sh.refText, { color: textMuted, marginTop: 6 }]}>Recheck K⁺ level 1–2 hr after infusion</Text>
                    </ResultBox>
                  )}
                  <InfoBox color="#D97706" title="Safety Rules — K⁺" isDark={isDark}
                    text={"• Never give K+ as IV bolus — FATAL\n• Peripheral: max 40 mEq/L concentration, max 0.3 mEq/kg/hr\n• Central: max 0.5 mEq/kg/hr with continuous ECG monitoring\n• Dilute in NS or D5W; check renal function before correction"} />
                </>
              ) : (
                <>
                  <InputField label="Actual Na⁺ (mEq/L)" value={actualNa} onChange={setActualNa} placeholder="e.g. 122" isDark={isDark} />
                  <InputField label="Target Na⁺ (mEq/L) — default 135, edit if needed" value={targetNa} onChange={setTargetNa} placeholder="135" isDark={isDark} />
                  {naDeficit > 0 && eWtN > 0 && (
                    <ResultBox color="#1E3A8A">
                      <ResultRow label={`Na⁺ deficit to capped target ${naTargetCapped} mEq/L (ΔNa × 0.6 × kg, HL Eq.)`} value={`${naDeficit} mEq`} color="#1E3A8A" large />
                      {naTargetRaw > naTargetCapped && <Text style={[sh.refText, { color: "#DC2626" }]}>⚠ Target capped: rise limited to ≤8 mEq/L in 24 hr (chronic hyponatraemia 4–6). Recheck Na 2–4-hourly.</Text>}
                    </ResultBox>
                  )}
                  {freeWaterDeficitL > 0 && (
                    <ResultBox color="#1E3A8A">
                      <ResultRow label="Free-water deficit (hypernatraemia)" value={`${freeWaterDeficitL} L`} color="#1E3A8A" large />
                      <Text style={[sh.refText, { color: textMuted }]}>Correct over ≥48 hr, fall ≤10–12 mEq/L/24 hr (HL24e), 2–4-hourly labs. Fluid choice/rate per consultant protocol.</Text>
                    </ResultBox>
                  )}
                  <InfoBox color="#DC2626" title="Safety Rules — Na⁺" isDark={isDark}
                    text={"• Hyponatraemia: rise ≤8 mEq/L/24 hr (chronic 4–6) — HL24e; calculator caps the target\n• Rapid correction of hyponatraemia → Osmotic Demyelination Syndrome\n• Use 3% NaCl ONLY for symptomatic severe hyponatraemia\n• Hypernatraemia: fall ≤10–12 mEq/L/24 hr, free-water deficit over ≥48 hr; recheck 2–4-hourly"} />
                </>
              )}
            </Body>
          )}
        </View>

        {/* ══ 2. ABG ANALYZER ══════════════════════════════════════════════ */}
        <View style={sh.sWrap}>
          <SectionHeader title="ABG Analyzer" icon="wind" color="#7C3AED"
            open={openSection === "abg"} onToggle={() => toggle("abg")} isDark={isDark} />
          {openSection === "abg" && (
            <Body isDark={isDark}>
              <Text style={[sh.refText, { color: textMuted }]}>
                {abgSource === null
                  ? "Select the sample source and age band below first — neither is assumed (a venous gas read on arterial bands misleads)."
                  : abgAgeBand === null
                  ? "Select the age band below first — HCO₃ baseline differs (neonate 20 · infant–child 24); no band is assumed."
                  : abgSource === "venous"
                    ? `Normal VBG${abgAgeBand === "neonate" ? " (neonate)" : ""}: pH 7.31–7.41 · pCO₂ 40–50 · HCO₃ ${abgAgeBand === "neonate" ? "20" : "22"}–26`
                    : `Normal${abgAgeBand === "neonate" ? " (neonate)" : ""}: pH 7.35–7.45 · pCO₂ 35–45 · HCO₃ ${abgAgeBand === "neonate" ? "20" : "22"}–26`}
              </Text>
              <View style={sh.chipRow}>
                {(["arterial", "venous", "capillary"] as const).map((s) => (
                  <Chip key={s} label={s[0].toUpperCase() + s.slice(1)} color="#7C3AED" selected={abgSource === s} onPress={() => setAbgSource(s)} />
                ))}
              </View>
              <View style={sh.chipRow}>
                <Chip label="Neonate" color="#7C3AED" selected={abgAgeBand === "neonate"} onPress={() => setAbgAgeBand("neonate")} />
                <Chip label="Infant–Child" color="#7C3AED" selected={abgAgeBand === "child"} onPress={() => setAbgAgeBand("child")} />
              </View>
              <View style={sh.triRow}>
                <View style={{ flex: 1 }}>
                  <InputField label="pH" value={abgPH} onChange={setAbgPH} placeholder={abgSource === "venous" ? "7.36" : "7.35"} isDark={isDark} />
                </View>
                <View style={{ flex: 1 }}>
                  <InputField label="pCO₂ (mmHg)" value={abgPCO2} onChange={setAbgPCO2} placeholder={abgSource === "venous" ? "45" : "40"} isDark={isDark} />
                </View>
                <View style={{ flex: 1 }}>
                  <InputField label="HCO₃ (mEq/L)" value={abgHCO3} onChange={setAbgHCO3} placeholder="24" isDark={isDark} />
                </View>
              </View>
              <View style={sh.triRow}>
                <View style={{ flex: 1 }}>
                  <InputField label="Na⁺ (mEq/L)" value={abgNa} onChange={setAbgNa} placeholder="140" isDark={isDark} />
                </View>
                <View style={{ flex: 1 }}>
                  <InputField label="Cl⁻ (mEq/L)" value={abgCl} onChange={setAbgCl} placeholder="100" isDark={isDark} />
                </View>
              </View>
              <View style={sh.triRow}>
                <View style={{ flex: 1 }}>
                  <InputField label="Base Deficit (mEq/L)" value={abgBD} onChange={setAbgBD} placeholder="e.g. 5" isDark={isDark} />
                </View>
                <View style={{ flex: 1 }}>
                  <InputField label="Weight (kg)" value={abgWt} onChange={setAbgWt} placeholder="e.g. 15" isDark={isDark} />
                </View>
              </View>
              <View style={sh.triRow}>
                <View style={{ flex: 1 }}>
                  <InputField label="PaO₂ (mmHg, optional)" value={abgPaO2} onChange={setAbgPaO2} placeholder="e.g. 80" isDark={isDark} />
                </View>
                <View style={{ flex: 1 }}>
                  <InputField label="FiO₂ % (optional)" value={abgFiO2} onChange={setAbgFiO2} placeholder="e.g. 40" isDark={isDark} />
                </View>
              </View>
              <View style={sh.triRow}>
                <View style={{ flex: 1 }}>
                  <InputField label="Lactate (mmol/L, optional)" value={abgLactate} onChange={setAbgLactate} placeholder="e.g. 1.2" isDark={isDark} />
                </View>
                <View style={{ flex: 1 }}>
                  <InputField label="Albumin (g/dL, optional)" value={abgAlbumin} onChange={setAbgAlbumin} placeholder="e.g. 3.5" isDark={isDark} />
                </View>
              </View>
              {abgFiO2IsFraction && <Text style={[sh.refText, { color: "#D97706" }]}>⚠ FiO₂ entered as fraction {abgFiO2} — read as {abgFiO2Pct}% for P/F and A–a.</Text>}
              {abgEnteredWarnings.map((w) => (
                <Text key={w} style={[sh.refText, { color: "#DC2626" }]}>⚠ {w}</Text>
              ))}
              {abgSource === null && (abgPH.trim() !== "" || abgPCO2.trim() !== "" || abgHCO3.trim() !== "") && (
                <Text style={[sh.refText, { color: "#DC2626" }]}>⚠ Select the sample source above (arterial / venous / capillary) — no interpretation is shown until chosen (never assumed arterial).</Text>
              )}
              {abgAgeBand === null && (abgPH.trim() !== "" || abgPCO2.trim() !== "" || abgHCO3.trim() !== "") && (
                <Text style={[sh.refText, { color: "#DC2626" }]}>⚠ Select Neonate or Infant–Child above — no interpretation is shown until the age band is chosen (never assumed).</Text>
              )}
              {abgResult && (
                <>
                  {abgResult.contradictions.map((c) => (
                    <View key={c} style={[sh.resultBox, { backgroundColor: "#FF4C6015", borderColor: "#FF4C6040", marginBottom: 6 }]}>
                      <Text style={[sh.resultValue, { color: "#FF4C60", fontSize: 13 }]}>⚠ CONTRADICTION: {c}</Text>
                    </View>
                  ))}
                  {abgResult.critical ? (
                    <View style={[sh.resultBox, { backgroundColor: "#FF4C6015", borderColor: "#FF4C6040", marginBottom: 6 }]}>
                      <Text style={[sh.resultValue, { color: "#FF4C60", fontSize: 14 }]}>⚠ {abgResult.critical}</Text>
                    </View>
                  ) : null}
                  {abgResult.hhWarning ? (
                    <View style={[sh.resultBox, { backgroundColor: "#D9770615", borderColor: "#D9770640", marginBottom: 6 }]}>
                      <Text style={[sh.resultValue, { color: "#D97706", fontSize: 13 }]}>⚠ {abgResult.hhWarning}</Text>
                    </View>
                  ) : null}
                  <ResultBox color={abgResult.color}>
                    <ResultRow label="Status" value={abgResult.acidBase} color={abgResult.color} large />
                    <ResultRow label="Primary disorder" value={abgResult.primary} color={abgResult.color} />
                    {abgResult.mixed ? <ResultRow label="Mixed disorder" value={abgResult.mixed} color={abgResult.color} /> : null}
                    {abgResult.compensation ? (
                      <ResultRow label="Compensation" value={abgResult.compensation} color={abgResult.color} />
                    ) : null}
                    {abgResult.ag !== null ? (
                      <ResultRow label="Anion gap" value={abgResult.agLabel} color={abgResult.color} />
                    ) : null}
                    {abgResult.agCorrected !== null ? (
                      <ResultRow label="Corrected AG" value={`${abgResult.agCorrected} (albumin-corrected — used for classification)`} color={abgResult.color} />
                    ) : null}
                    {abgResult.deltaLabel ? (
                      <ResultRow label="Delta ratio" value={abgResult.deltaRatio !== null ? `${abgResult.deltaRatio} — ${abgResult.deltaLabel}` : abgResult.deltaLabel} color={abgResult.color} />
                    ) : null}
                    {abgResult.pfRatio !== null ? (
                      <ResultRow label="P/F ratio" value={`${abgResult.pfRatio} — ${abgResult.pfLabel}`} color={abgResult.color} />
                    ) : null}
                    {abgResult.aaGradient !== null ? (
                      <ResultRow label="A–a gradient" value={`${abgResult.aaGradient} mmHg (assumes Patm 760 mmHg, RQ 0.8 — HL24e; expected roughly <15–20 on room air, rises with FiO₂)`} color={abgResult.color} />
                    ) : null}
                    {abgResult.lactateValue !== null ? (
                      <ResultRow label="Lactate" value={`${abgResult.lactateValue} mmol/L — ${abgResult.lactateLabel}`} color={abgResult.lactateColor} />
                    ) : null}
                    <ResultRow label="CO₂ note" value={abgResult.hypoxia} color={abgResult.color} />
                  </ResultBox>
                  {abgResult.pao2Note ? (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
                      <Feather name="alert-triangle" size={12} color="#D97706" />
                      <Text style={[sh.refText, { color: "#D97706", flex: 1 }]}>⚠ {abgResult.pao2Note}</Text>
                    </View>
                  ) : null}
                  {abgResult.bicarbDose !== null ? (
                    <View style={[sh.resultBox, { backgroundColor: "#7C3AED15", borderColor: "#7C3AED40" }]}>
                      <Text style={[sh.resultValue, { color: "#7C3AED", fontSize: 14 }]}>ℹ Bicarbonate (APP pH &lt; 7.15 gate met - HL gives the formula, the gate is a convention): {abgResult.bicarbDose} mEq = 0.3 × kg × base deficit (HL24e). Give slow IV, max concentration 0.5 mEq/mL, rate ≤1 mEq/kg/hr, ONLY with adequate ventilation (generates CO₂) — treat the cause first; recheck gas. No fixed maximum — consultant decision.</Text>
                    </View>
                  ) : null}
                  {abgResult.kWarning ? (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
                      <Feather name="alert-triangle" size={12} color="#D97706" />
                      <Text style={[sh.refText, { color: "#D97706" }]}>⚠ {abgResult.kWarning}</Text>
                    </View>
                  ) : null}
                  <TouchableOpacity onPress={handleShareAbg}
                    style={{ marginTop: 10, paddingVertical: 12, borderRadius: 10, alignItems: "center", backgroundColor: "#7C3AED" }}>
                    <Text style={{ fontSize: 13, fontWeight: "700", color: "#FFFFFF" }}>{abgCopied ? "Copied ✓" : "Copy / Share result"}</Text>
                  </TouchableOpacity>
                </>
              )}
              <InfoBox color="#7C3AED" title="Stepwise ABG Interpretation" isDark={isDark}
                text={"1. pH → Acidosis or Alkalosis (source-adjusted; venous offsets and neonate HCO3 base 20 are composites, not one HL table)\n2. pCO₂ → Primary if matches pH direction\n3. HCO₃ → Primary if matches pH direction\n4. Anion Gap = Na – (Cl + HCO₃) · Normal ~12 (±2) · Correct for albumin: AG + 2.5×(4.0 − albumin)\n5. Delta ratio = (AG − 12) / (24 − HCO₃) → hidden second disorder\n6. Winter's formula: Expected pCO₂ = 1.5×HCO₃ + 8 (±2)\n7. Oxygenation: P/F = PaO₂ ÷ FiO₂ fraction · A–a gradient (arterial only)\n8. Assess mixed disorders · Bicarbonate only if pH < 7.15"} />
              <Text style={[sh.refText, { color: textMuted, marginTop: 6 }]}>
                Neonatal ranges vary with postnatal age — educational values, verify with unit ranges.
              </Text>
            </Body>
          )}
        </View>

        {/* ══ 3. OSMOTHERAPY / RAISED ICP ═════════════════════════════════ */}
        <View style={sh.sWrap}>
          <SectionHeader title="Osmotherapy · Raised ICP" icon="alert-triangle" color="#EA580C"
            open={openSection === "osmo"} onToggle={() => toggle("osmo")} isDark={isDark} />
          {openSection === "osmo" && (
            <Body isDark={isDark}>
              <Text style={[sh.refText, { color: textMuted }]}>Ref: Harriet Lane 24e</Text>
              <InputField label="Weight (kg)" value={osmoWt} onChange={setOsmoWt} placeholder="e.g. 20" isDark={isDark} />
              {osmoWt.trim() !== "" && !osmoWtPlausible && <Text style={[sh.refText, { color: "#DC2626" }]}>⚠ Weight outside 0.5–150 kg — re-check; no osmotherapy dose is calculated.</Text>}
              <Text style={[sh.sectionLabel, { color: textPrimary }]}>Mannitol (20% or 25%)</Text>
              <InputField label="Dose (0.5–1.0 g/kg) — default 0.75, edit if needed" value={mDose} onChange={setMDose} placeholder="0.75" isDark={isDark} />
              {osmoWtPlausible && (
                <ResultBox color="#EA580C">
                  <ResultRow label="Mannitol dose" value={`${mannitolGrams} g`} color="#EA580C" large />
                  <ResultRow label="Volume (20% solution)" value={`${mannitolVol20} mL`} color="#EA580C" />
                  <ResultRow label="Volume (25% solution)" value={`${mannitolVol25} mL`} color="#EA580C" />
                  <ResultRow label="Infuse over 30 min at" value={`${mannitolRate} mL/hr`} color="#EA580C" />
                </ResultBox>
              )}
              <Text style={[sh.sectionLabel, { color: textPrimary, marginTop: 10 }]}>3% Hypertonic Saline</Text>
              <InputField label="Dose (HL acute deterioration/herniation 5–10 mL/kg) — default 5, edit if needed" value={saline3Dose} onChange={setSaline3Dose} placeholder="5" isDark={isDark} />
              {(mDoseEntered !== mDoseN || salineEntered !== salineN) && (
                <Text style={[sh.refText, { color: "#DC2626" }]}>⚠ Entered dose was clamped to the calculator range — mannitol used {mDoseN} g/kg, 3% saline used {salineN} mL/kg. Check your entry.</Text>
              )}
              {osmoWtPlausible && (
                <ResultBox color="#1E3A8A">
                  <ResultRow label="3% NaCl volume" value={`${salineVol} mL`} color="#1E3A8A" large />
                  <ResultRow label="Infuse over 30 min at" value={`${Math.round(salineVol / 0.5)} mL/hr`} color="#1E3A8A" />
                </ResultBox>
              )}
              <InfoBox color="#EA580C" title="Raised ICP Protocol" isDark={isDark}
                text={"• Head elevated 30°, neutral position, avoid jugular vein compression\n• Target ICP <20 mmHg, CPP >40 mmHg (HL24e; higher age-adjusted targets per unit protocol — infants lower)\n• Mannitol 0.5–1 g/kg: caution renal failure, hypotension/hypovolaemia; monitor osmolality/osmolal gap, electrolytes, urine output\n• 3% NaCl 5–10 mL/kg (HL) for acute deterioration/herniation; monitor serum Na closely\n• Avoid hyperthermia, hyperglycaemia, hypercapnia"} />
            </Body>
          )}
        </View>

        {/* ══ 4. AIRWAY & LINES ═══════════════════════════════════════════ */}
        <View style={sh.sWrap}>
          <SectionHeader title="Airway & Lines (OETT · UAC · UVC)" icon="cpu" color="#0D9488"
            open={openSection === "airway"} onToggle={() => toggle("airway")} isDark={isDark} />
          {openSection === "airway" && (
            <Body isDark={isDark}>
              <Text style={[sh.sectionLabel, { color: textPrimary }]}>Endotracheal Tube (OETT)</Text>
              <InputField label="Age (years)" value={airAge} onChange={setAirAge} placeholder="e.g. 4" isDark={isDark} />
              {airAgeN > 0 && !ettInRange && (
                <InfoBox color="#D97706" title="ETT formula age limit" isDark={isDark}
                  text={"Age formula applies at 2–10 years only (HL24e). Under 2 yr size by weight/length tape (neonatal depth ≈ weight kg + 6 cm); over 10 yr size by length/weight. Keep ±0.5 mm sizes ready."} />
              )}
              {uncuffed !== null && (
                <ResultBox color="#0D9488">
                  <ResultRow label="Uncuffed OETT (Age/4 + 4, 0.5 mm steps)" value={`${uncuffed.toFixed(1)} mm`} color="#0D9488" large />
                  <ResultRow label="Cuffed OETT (Age/4 + 3.5, 0.5 mm steps)" value={`${cuffed?.toFixed(1)} mm`} color="#0D9488" />
                  <ResultRow label="Insertion depth (cuffed size × 3)" value={`${ettDepth} cm at lip`} color="#0D9488" />
                  <ResultRow label="Laryngoscope blade (guide only - anatomy/device vary, keep sizes ready)" value={blade} color="#0D9488" />
                </ResultBox>
              )}

              <Text style={[sh.sectionLabel, { color: textPrimary, marginTop: 10 }]}>Umbilical Catheters (Neonates)</Text>
              <InputField label="Birthweight (kg)" value={airBW} onChange={setAirBW} placeholder="e.g. 2.5" isDark={isDark} />
              {airBW.trim() !== "" && !airBWPlausible && <Text style={[sh.refText, { color: "#DC2626" }]}>⚠ Birthweight outside 0.3–6 kg — re-check (kg, not grams); no UAC/UVC length is calculated.</Text>}
              {uacLow !== null && (
                <ResultBox color="#0D9488">
                  <ResultRow label="UAC low position (BW + 9)" value={`${uacLow} cm`} color="#0D9488" large />
                  <ResultRow label="UAC high position (3×BW + 9)" value={`${uacHigh} cm`} color="#0D9488" />
                  <ResultRow label="UVC depth (0.5 × UAC-high length + 1, HL)" value={`${uvc} cm`} color="#0D9488" />
                </ResultBox>
              )}
              <InfoBox color="#0D9488" title="Airway Reference" isDark={isDark}
                text={"• Always have one size (0.5 mm) smaller and larger tube available\n• Confirm ET position: bilateral breath sounds, CXR (tip at T2–T3)\n• UAC tip: LOW position L3–L4 · HIGH position T6–T9 (above diaphragm, HL24e)\n• UVC tip: junction of IVC and right atrium (T8–T9 on CXR)\n• Confirm catheter position with X-ray before use"} />
            </Body>
          )}
        </View>

        {/* ══ 6. PEDIATRIC TRANSFUSION ════════════════════════════════════ */}
        <View style={sh.sWrap}>
          <SectionHeader title="Pediatric Transfusion" icon="droplet" color="#B91C1C"
            open={openSection === "tran"} onToggle={() => toggle("tran")} isDark={isDark} />
          {openSection === "tran" && (
            <Body isDark={isDark}>
              <Text style={[sh.refText, { color: textMuted }]}>Ref: Harriet Lane 24e</Text>
              <InputField label="Weight (kg)" value={tranWt} onChange={setTranWt} placeholder="e.g. 20" isDark={isDark} />
              {tranWt.trim() !== "" && !tranWtPlausible && <Text style={[sh.refText, { color: "#DC2626" }]}>⚠ Weight outside 0.5–150 kg — re-check; no transfusion volume is calculated.</Text>}
              <Text style={[sh.refText, { color: textMuted }]}>Optional Hct formula (HL): EBV × ΔHct ÷ unit Hct — ASSUMES EBV 80 mL/kg (age-dependent - neonate higher, adolescent lower; confirm), unit Hct 55–70%. Restrictive threshold generally Hb &lt;7 g/dL in stable PICU patients; target Hct is a clinical decision, not a default.</Text>
              <View style={sh.triRow}>
                <View style={{ flex: 1 }}>
                  <InputField label="Actual Hct (%)" value={tranHct} onChange={setTranHct} placeholder="25" isDark={isDark} />
                </View>
                <View style={{ flex: 1 }}>
                  <InputField label="Target Hct (%) — your clinical decision" value={tranTargetHct} onChange={setTranTargetHct} placeholder="e.g. 30" isDark={isDark} />
                </View>
              </View>
              {tranWtPlausible && (
                <ResultBox color="#B91C1C">
                  <ResultRow label="PRBC (10–15 mL/kg standard)" value={`${prbcSimple}–${Math.round(tranWtN * 15)} mL`} color="#B91C1C" large />
                  {hctEntered && !hctPlausible && (
                    <ResultRow label="Hct values implausible or incomplete (actual 5–70%, target 10–60%, both required) — formula not calculated. Re-check the entries." value="Check Hct" color="#DC2626" />
                  )}
                  {hctPlausible && hctDelta <= 0 && (
                    <ResultRow label="Target Hct is not above actual Hct — no PRBC volume by formula." value="ΔHct ≤ 0" color="#D97706" />
                  )}
                  {prbcFormula !== null && prbcFormula > 0 && (
                    <ResultRow label={`PRBC formula (HL EBV × ΔHct ÷ unit Hct)${prbcFormulaPerKg !== null && prbcFormulaPerKg > 15 ? " — ⚠ exceeds the standard 10–15 mL/kg: reassess target/rate, consider staged transfusion" : ""}`} value={`~${prbcFormula} mL · ${prbcFormulaRange}`} color="#B91C1C" />
                  )}
                  <ResultRow label="FFP (15 mL/kg, HL)" value={`${ffpVol} mL`} color="#B91C1C" />
                  <ResultRow label="Platelets (HL: ≤30 kg 5–10 mL/kg; >30 kg 1 apheresis unit)" value={plateletsText} color="#B91C1C" />
                  <ResultRow label="Cryoprecipitate (HL, by units)" value={cryoText} color="#B91C1C" />
                </ResultBox>
              )}
              <InfoBox color="#B91C1C" title="Transfusion Guidelines" isDark={isDark}
                text={"• PRBC 10–15 mL/kg, max rate 2–4 mL/kg/hr (HL), transfuse within 4 hr of leaving blood bank; restrictive Hb <7 g/dL threshold in stable patients\n• FFP 15 mL/kg (HL) — unlikely to have significant effect if INR ≤1.6; give promptly after thawing per blood-bank instruction\n• Platelets: ≤30 kg 5–10 mL/kg or 1 equivalent unit/5–10 kg; >30 kg 1 apheresis unit (HL). Targets >50K bleeding, >100K pre-surgery\n• Cryoprecipitate for hypofibrinogenaemia (HL units above); post-bypass bleeding usually aims fibrinogen ≥150 mg/dL per surgical protocol — <100 is late\n• NO routine premedication (little evidence, HL) — consider only after a previous febrile reaction"} />
            </Body>
          )}
        </View>

        {/* ══ 7. STATUS EPILEPTICUS ════════════════════════════════════════ */}
        <View style={sh.sWrap}>
          <SectionHeader title="Status Epilepticus Pathway" icon="clock" color="#DC2626"
            open={openSection === "seiz"} onToggle={() => toggle("seiz")} isDark={isDark} />
          {openSection === "seiz" && (
            <Body isDark={isDark}>
              <Text style={[sh.refText, { color: textMuted }]}>Ref: Harriet Lane 24e Ch.1 Table 1.11 pathway (immediate 0–5 · urgent 5–15 · refractory 15–60 min). SIMPLIFIED timer/pathway - follow the full local guideline; fosphenytoin figures are mg PE (phenytoin equivalents), never mg of salt; midazolam load is protocol-dependent. Neonatal seizures follow a separate pathway.</Text>
              <InputField label="Weight (kg, 0.5–150 — no silent cap; each dose capped)" value={seWt} onChange={setSeWt} placeholder="e.g. 18" isDark={isDark} />
              <InputField label="Age (years — needed for rectal diazepam band)" value={seAge} onChange={setSeAge} placeholder="e.g. 4" isDark={isDark} />
              {seWtOutOfRange && <Text style={[sh.refText, { color: "#DC2626" }]}>⚠ Weight {seWt} kg is outside the plausible 0.5–150 kg range — re-check for a decimal/unit slip; NO status-epilepticus dose is calculated until a plausible weight is entered.</Text>}

              {/* Timer */}
              <View style={[sh.timerBox, { backgroundColor: elapsed >= 900 ? "#DC262618" : elapsed >= 300 ? "#D9770618" : "#16A34A18", borderColor: elapsed >= 900 ? "#DC2626" : elapsed >= 300 ? "#D97706" : "#16A34A" }]}>
                <Text style={[sh.timerTime, { color: elapsed >= 900 ? "#DC2626" : elapsed >= 300 ? "#D97706" : "#16A34A" }]}>{fmtTime(elapsed)}</Text>
                <Text style={[sh.timerStep, { color: isDark ? "#83ACA1" : "#475569" }]}>
                  {elapsed < 300 ? "STEP 1 — Benzodiazepines" : elapsed < 900 ? "STEP 2 — Phenytoin / Phenobarbitone" : "STEP 3 — RSI / Anaesthetic agent"}
                </Text>
                <View style={sh.timerBtns}>
                  {!running
                    ? <TouchableOpacity onPress={start} style={[sh.timerBtn, { backgroundColor: "#16A34A" }]}><Text style={sh.timerBtnText}>▶ Start</Text></TouchableOpacity>
                    : <TouchableOpacity onPress={pause} style={[sh.timerBtn, { backgroundColor: "#D97706" }]}><Text style={sh.timerBtnText}>⏸ Pause</Text></TouchableOpacity>}
                  <TouchableOpacity onPress={reset} style={[sh.timerBtn, { backgroundColor: isDark ? "#1D5243" : "#E2E8F0" }]}>
                    <Text style={[sh.timerBtnText, { color: isDark ? "#C9E8DF" : "#0D1B2A" }]}>↺ Reset</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {seWtN > 0 && (
                <>
                  {[
                    {
                      step: 1, time: "0–5 min", color: "#16A34A", active: seStep === 0,
                      lines: [
                        "Airway + oxygen, check glucose NOW, IV access, bloods (glucose, electrolytes, Ca/Mg, gas, anticonvulsant levels); treat the cause; ask about regular medication / missed doses",
                        `Lorazepam 0.1 mg/kg IV → ${lorzDose.toFixed(2)} mg (max 4 mg)`,
                        `OR Diazepam IV 0.15–0.2 mg/kg → ${Math.min(+(0.15 * seWtN).toFixed(2), 10)}–${Math.min(+(0.2 * seWtN).toFixed(2), 10)} mg (max 10 mg)`,
                        diazPrDose !== null
                          ? `OR Diazepam PR ${diazPrPerKg} mg/kg (age band) → ${diazPrDose} mg (max 20 mg)`
                          : "OR Diazepam PR — enter age: 2–5 yr 0.5 mg/kg · 6–11 yr 0.3 · ≥12 yr 0.2 (max 20 mg)",
                        `NO IV ACCESS → Midazolam 0.2 mg/kg IM/IN → ${midazLoad} mg (max 10 mg) · Buccal midazolam 0.5 mg/kg → ${Math.min(+(0.5 * seWtN).toFixed(2), 10)} mg (max 10 mg)`,
                        "Maximum TWO benzodiazepine doses in total, INCLUDING any given prehospital — then move to step 2",
                      ],
                    },
                    {
                      step: 2, time: "5–15 min", color: "#D97706", active: seStep === 1,
                      lines: [
                        `Fosphenytoin PREFERRED 20 mg PE/kg IV → ${phenytoinDose} mg PE (max 1,500 mg PE) at ≤${fosRate} mg PE/min (≤2 mg PE/kg/min, max 150 mg PE/min)`,
                        `OR Phenytoin 20 mg/kg IV → ${phenytoinDose} mg (max 1,500 mg) at ≤${phenytoinRate} mg/min (≤1 mg/kg/min, max 50 mg/min; ECG/BP monitor)`,
                        `OR Levetiracetam 60 mg/kg IV → ${Math.min(+(60 * seWtN).toFixed(0), 4500)} mg (max 4,500 mg)`,
                        `OR Phenobarbitone 15–20 mg/kg IV → ${phenobarbLow}–${phenobarb} mg (max 1,000 mg) at ≤30 mg/min`,
                      ],
                    },
                    {
                      step: 3, time: ">15 min", color: "#DC2626", active: seStep === 2,
                      lines: [
                        "Refractory SE — ICU/anaesthesia now: secure airway, continuous EEG, neurology consult",
                        `Midazolam: LOAD 0.2 mg/kg IV → ${midazLoad} mg (max 10 mg; breakthrough 0.1–0.2 mg/kg), THEN infusion 0.05–2 mg/kg/hr — start at the LOW end (0.05 mg/kg/hr = ${+(0.05 * seWtN).toFixed(2)} mg/hr total at this weight) and titrate to seizure/EEG control`,
                        "Alternatives per HL refractory list (consultant/ICU only): pentobarbital or propofol infusion — thiopental is not in the HL list",
                        `Phenobarbitone if not already used: ${phenobarbLow}–${phenobarb} mg IV (max 1,000 mg)`,
                        "Re-check glucose/electrolytes, consider pyridoxine in infants, neuroimaging when stable",
                      ],
                    },
                  ].map((s) => (
                    <View key={s.step} style={[sh.seStep, {
                      borderLeftColor: s.color,
                      backgroundColor: s.active ? s.color + "15" : isDark ? "#041B16" : "#F8FAFC",
                      opacity: !s.active && elapsed > 0 ? 0.6 : 1,
                    }]}>
                      <Text style={[sh.seStepTitle, { color: s.color }]}>STEP {s.step} · {s.time}</Text>
                      {s.lines.map((l, i) => (
                        <Text key={i} style={[sh.seStepLine, { color: isDark ? "#CBD5E1" : "#334155" }]}>
                          {"• "}{l}
                        </Text>
                      ))}
                    </View>
                  ))}
                </>
              )}
            </Body>
          )}
        </View>

        {/* ══ 8. CARDIAC / TET SPELLS ═════════════════════════════════════ */}
        <View style={sh.sWrap}>
          <SectionHeader title="Cardiac · Tet Spells · PGE1" icon="heart" color="#E53E3E"
            open={openSection === "card"} onToggle={() => toggle("card")} isDark={isDark} />
          {openSection === "card" && (
            <Body isDark={isDark}>
              <Text style={[sh.refText, { color: textMuted }]}>Ref: Harriet Lane 24e</Text>
              <InputField label="Weight (kg)" value={cardWt} onChange={setCardWt} placeholder="e.g. 5" isDark={isDark} />
              {cardWt.trim() !== "" && !cardWtPlausible && <Text style={[sh.refText, { color: "#DC2626" }]}>⚠ Weight outside 0.5–150 kg — re-check; no cardiac/tet dose is calculated.</Text>}
              <Text style={[sh.sectionLabel, { color: textPrimary }]}>PGE1 (Alprostadil) Infusion</Text>
              <Text style={[sh.refText, { color: textMuted }]}>Syringe concentration — confirm against the actual syringe label</Text>
              <View style={sh.chipRow}>
                <Chip label="UNIT: 1 mcg/mL (20 mcg/20 mL)" selected={pge1ConcChoice === 1} color="#E53E3E" onPress={() => setPge1ConcChoice(1)} />
                <Chip label="10 mcg/mL (500 mcg/50 mL)" selected={pge1ConcChoice === 10} color="#E53E3E" onPress={() => setPge1ConcChoice(10)} />
              </View>
              <InputField label="Dose (mcg/kg/min — default/unit start 0.01, edit if needed; HL initial 0.05–0.1, usual 0.01–0.4)" value={pge1Dose} onChange={setPge1Dose} placeholder="0.01" isDark={isDark} />
              {!pge1DoseValid && pge1Dose.trim() !== "" && (
                <Text style={[sh.refText, { color: "#DC2626" }]}>⚠ Dose outside 0.005–0.4 mcg/kg/min — no rate calculated. Check for a decimal/unit error (0.01 mcg = 10 ng).</Text>
              )}
              {cardWtPlausible && pge1Rate !== null && (
                <ResultBox color="#E53E3E">
                  <ResultRow label={`PGE1 rate at ${pge1DoseN} mcg/kg/min (${Math.round(pge1DoseN * 1000)} ng/kg/min)`} value={`${pge1Rate} mL/hr`} color="#E53E3E" large />
                  <ResultRow label="Concentration used" value={pge1Conc === 1 ? "1 mcg/mL (20 mcg/20 mL) — unit syringe" : "10 mcg/mL (500 mcg/50 mL)"} color="#E53E3E" />
                </ResultBox>
              )}
              <InfoBox color="#E53E3E" title="PGE1 Indications & Side Effects" isDark={isDark}
                text={"• Duct-dependent CHD: TGA, pulmonary atresia, critical CoA, HLHS\n• UNIT start 0.01 mcg/kg/min (10 ng/kg/min); HL24e initial 0.05–0.1, may advance to 0.2, usual range 0.01–0.4 mcg/kg/min — authority labelled, prescriber decides\n• Side effects: apnoea (may need intubation), fever, hypotension, seizures\n• Have bag-mask and intubation ready before starting"} />

              <Text style={[sh.sectionLabel, { color: textPrimary, marginTop: 10 }]}>Hypercyanotic (Tet) Spell Management</Text>
              {cardWtPlausible ? (
                <View style={[sh.tetBox, { backgroundColor: isDark ? "#1C0A0A" : "#FFF1F1", borderColor: "#DC262640" }]}>
                  {[
                    { step: "1", label: "Knee-chest position immediately", sub: "Increases systemic vascular resistance" },
                    { step: "2", label: "100% O₂ via face mask", sub: "Reduces hypoxic pulmonary vasoconstriction" },
                    { step: "3", label: `Morphine ${morphineTet} mg IV/SC (0.1 mg/kg, max 5 mg IV)`, sub: "Reduces infundibular spasm and agitation" },
                    { step: "4", label: `Propranolol ${propranololTetLow}–${propranololTetHigh} mg IV slow (0.15–0.25 mg/kg, HL)`, sub: "Relaxes RVOT spasm; max initial 1 mg, may repeat ×1 in 15 min" },
                    { step: "5", label: `Phenylephrine ${phenylephrineTetLowMcg}–${phenylephrineTetHighMcg} mcg IV (5–20 mcg/kg, initial max 500 mcg — HL24e)`, sub: "Raises SVR → reduces R→L shunting" },
                    { step: "6", label: `IV fluid bolus 5–10 mL/kg NS (${cappedBolusMl(5, cardWtN)}–${cappedBolusMl(10, cardWtN)} mL, max 1 L per bolus)`, sub: "Maintains preload (HL)" },
                    { step: "7", label: `Ketamine ${ketamineTetLow}–${ketamineTetHigh} mg IM/IV (1–2 mg/kg, max 200 mg, HL) if spell persists`, sub: "Raises SVR, sedates" },
                    { step: "8", label: "Urgent cardiology consult / surgical repair", sub: "" },
                  ].map((item) => (
                    <View key={item.step} style={sh.tetStep}>
                      <View style={[sh.tetNum, { backgroundColor: "#DC2626" }]}>
                        <Text style={sh.tetNumText}>{item.step}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[sh.tetLabel, { color: textPrimary }]}>{item.label}</Text>
                        {item.sub ? <Text style={[sh.refText, { color: textMuted }]}>{item.sub}</Text> : null}
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={[sh.refText, { color: textMuted }]}>Enter weight above to see calculated doses</Text>
              )}
            </Body>
          )}
        </View>

        {/* ══ 10. PEDIATRIC BURNS ═════════════════════════════════════════ */}
        <View style={sh.sWrap}>
          <SectionHeader title="Pediatric Burns · Parkland Formula" icon="thermometer" color="#B45309"
            open={openSection === "burns"} onToggle={() => toggle("burns")} isDark={isDark} />
          {openSection === "burns" && (
            <Body isDark={isDark}>
              <Text style={[sh.refText, { color: textMuted }]}>Parkland: 4 × weight (kg) × %TBSA = total RL in 24h</Text>
              <View style={sh.triRow}>
                <View style={{ flex: 1 }}>
                  <InputField label="Weight (kg)" value={burnWt} onChange={setBurnWt} placeholder="20" isDark={isDark} />
                </View>
                <View style={{ flex: 1 }}>
                  <InputField label="Burn %TBSA" value={burnBsa} onChange={setBurnBsa} placeholder="30" isDark={isDark} />
                </View>
              </View>
              <View style={sh.chipRow}>
                <Chip label="Child (>1 yr)" selected={burnAge === "child"} color="#B45309" onPress={() => setBurnAge("child")} />
                <Chip label="Infant (<1 yr)" selected={burnAge === "infant"} color="#D97706" onPress={() => setBurnAge("infant")} />
              </View>
              {burnBsaRaw > 100 && <Text style={[sh.refText, { color: "#DC2626" }]}>⚠ %TBSA cannot exceed 100 — check the entry; no volume calculated.</Text>}
              {burnBsaFractionTrap && <Text style={[sh.refText, { color: "#DC2626" }]}>⚠ %TBSA entered as {burnBsaRaw} — enter a PERCENT (e.g. 50 for 50%), not a fraction (0.5). No volume calculated.</Text>}
              {burnWt.trim() !== "" && !burnWtPlausible && <Text style={[sh.refText, { color: "#DC2626" }]}>⚠ Weight outside 0.5–150 kg — re-check; no Parkland volume is calculated.</Text>}
              {burnBsaValid && burnBsaN < 15 && <Text style={[sh.refText, { color: "#D97706" }]}>⚠ Parkland resuscitation is for burns ≥15% TBSA (HL24e) — below that, maintenance + oral/IV replacement usually suffices; volumes below are shown for reference only.</Text>}
              {parkland24 > 0 && (
                <ResultBox color="#B45309">
                  <ResultRow label="Total fluid (Ringer's Lactate) 24h" value={`${parkland24} mL`} color="#B45309" large />
                  <ResultRow label="First 8 hrs (50%) rate" value={`${parklandFirst8Rate} mL/hr`} color="#B45309" />
                  <ResultRow label="Next 16 hrs (50%) rate" value={`${parklandNext16Rate} mL/hr`} color="#B45309" />
                  <ResultRow label={`+ Maintenance (24h)${burnAge === "infant" ? " — dextrose-containing for infants/younger children (HL)" : burnAge === "child" ? " — isotonic; dextrose maintenance is for infants/younger children" : " — select Infant/Child above for maintenance fluid type (not assumed)"}`} value={`${Math.round(maintBurn)} mL/day`} color="#B45309" />
                  <ResultRow label="Grand total fluid 24h" value={`${totalBurn24} mL`} color="#B45309" />
                </ResultBox>
              )}
              <InfoBox color="#B45309" title="Pediatric Burns Notes" isDark={isDark}
                text={"• Use Lund-Browder chart for %TBSA in children; count partial + full thickness only (HL)\n• Parkland 4 mL/kg/%TBSA for ≥15% TBSA, half in first 8 hr from injury (HL)\n• Maintenance: dextrose-containing fluids for infants/younger children to prevent hypoglycaemia; avoid hypotonic maintenance in older children\n• Withhold potassium for the first 48 hr (HL) unless documented hypokalaemia\n• Monitor urine output: target 0.5–1 mL/kg/hr (HL, all ages); titrate fluids accordingly\n• Nasogastric feeding: start early once resuscitation stable"} />
            </Body>
          )}
        </View>

        {/* ══ 11. BLOODS / LYTES REFERENCE ═══════════════════════════════ */}
        <View style={sh.sWrap}>
          <SectionHeader title="Bloods & Lytes Reference" icon="droplet" color="#DC2626"
            open={openSection === "bloods"} onToggle={() => toggle("bloods")} isDark={isDark} />
          {openSection === "bloods" && (
            <Body isDark={isDark}>
              <Text style={[sh.refText, { color: textMuted }]}>Ref: Normal values & volumes — Harriet Lane 24e · Nelson 22e</Text>
              <View style={sh.resultBox}>
                {[
                  { label: "Packed Red Blood Cells", val: "10–15 mL/kg, max 2–4 mL/kg/hr" },
                  { label: "FFP", val: "15 mL/kg (HL)" },
                  { label: "Platelets", val: "≤30 kg: 5–10 mL/kg · >30 kg: 1 apheresis unit" },
                  { label: "10% Calcium Gluconate", val: "60 mg/kg IV, max 3 g" },
                  { label: "10% Calcium Chloride (central)", val: "20 mg/kg IV, max 1 g" },
                  { label: "KCl (IV replacement)", val: "0.5–1 mEq/kg IV slow — ECG monitoring, peripheral ≤40 mEq/L, never bolus" },
                ].map((r) => (
                  <View key={r.label} style={sh.resultRow}>
                    <Text style={[sh.resultLabel, { color: textPrimary }]}>{r.label}</Text>
                    <Text style={[sh.resultValue, { color: "#DC2626" }]}>{r.val}</Text>
                  </View>
                ))}
              </View>
              <InfoBox color="#DC2626" title="Transfusion Safety" isDark={isDark}
                text={"• Verify blood type & crossmatch before transfusion\n• KCl must be given slowly with cardiac monitoring\n• Monitor calcium levels when using citrate-containing products\n• Platelets: single donor preferred in children\n• PRBCs: volume-restricted in cardiac patients"} />
            </Body>
          )}
        </View>

                <ProfessionalFooter />
      </ScrollView>
    </View>
  );
}

// ─── Shared Stylesheet ────────────────────────────────────────────────────────
const sh = StyleSheet.create({
  container: { flex: 1 },
  hamburgerBtn: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", flexShrink: 0, marginRight: 8 },
  topHeader: { paddingHorizontal: 16, paddingBottom: 14, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  topHeaderRow: { flexDirection: "row", alignItems: "center" },
  headerTitle: { fontSize: 22, fontWeight: "800", letterSpacing: -0.3 },
  headerSub: { fontSize: 12, marginTop: 2 },
  nightBtn: { padding: 10, borderRadius: 10, marginLeft: 10 },
  sWrap: { marginHorizontal: 14, marginTop: 10 },
  header: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 14, borderWidth: 1, gap: 12 },
  icon: { width: 36, height: 36, borderRadius: 10, justifyContent: "center", alignItems: "center" },
  title: { flex: 1, fontSize: 15, fontWeight: "700" },
  body: { borderWidth: 1, borderTopWidth: 0, borderBottomLeftRadius: 14, borderBottomRightRadius: 14, padding: 14, gap: 10 },
  inputWrap: { gap: 4 },
  inputRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  label: { fontSize: 12, fontWeight: "600" },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, fontWeight: "600" },
  unit: { fontSize: 13, fontWeight: "600", minWidth: 40 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  chipText: { fontSize: 12, fontWeight: "700" },
  resultBox: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 6, marginTop: 4 },
  resultRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 4 },
  resultLabel: { fontSize: 12, fontWeight: "600", flex: 1 },
  resultValue: { fontWeight: "800", textAlign: "right" },
  infoBox: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 4 },
  infoTitle: { fontSize: 13, fontWeight: "700" },
  infoText: { fontSize: 12, lineHeight: 19 },
  refText: { fontSize: 11, lineHeight: 16 },
  triRow: { flexDirection: "row", gap: 8 },
  sectionLabel: { fontSize: 14, fontWeight: "700", marginTop: 4 },
  timerBox: { borderWidth: 2, borderRadius: 16, padding: 16, alignItems: "center", gap: 8 },
  timerTime: { fontSize: 48, fontWeight: "900", letterSpacing: -1 },
  timerStep: { fontSize: 13, fontWeight: "700", textAlign: "center" },
  timerBtns: { flexDirection: "row", gap: 10 },
  timerBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  timerBtnText: { color: "#FFF", fontWeight: "700", fontSize: 14 },
  seStep: { borderLeftWidth: 4, paddingLeft: 12, paddingVertical: 10, borderRadius: 8, gap: 4 },
  seStepTitle: { fontSize: 14, fontWeight: "800" },
  seStepLine: { fontSize: 13, lineHeight: 19 },
  tetBox: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 10 },
  tetStep: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  tetNum: { width: 24, height: 24, borderRadius: 12, justifyContent: "center", alignItems: "center", flexShrink: 0 },
  tetNumText: { color: "#FFF", fontSize: 11, fontWeight: "800" },
  tetLabel: { fontSize: 13, fontWeight: "700", lineHeight: 19 },
  modalOverlay: { flex: 1, backgroundColor: "#00000080", justifyContent: "center", alignItems: "center", padding: 20 },
  modalCard: { borderRadius: 16, width: "100%", maxWidth: 380, maxHeight: "80%", overflow: "hidden" },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16, borderBottomWidth: 1, borderBottomColor: "#E2E8F0" },
  modalTitle: { fontSize: 16, fontWeight: "700" },
  modalCloseBtn: { padding: 4 },
  modalOption: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 14, marginHorizontal: 8, marginVertical: 2, borderRadius: 10 },
  modalOptionText: { fontSize: 14, fontWeight: "600" },
  favRow: { flexDirection: "row", alignItems: "center", marginTop: 4 },
});
