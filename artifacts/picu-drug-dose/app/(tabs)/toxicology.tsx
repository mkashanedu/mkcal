import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { StarButton } from "@/components/StarButton";
import { ProfessionalFooter } from "@/components/ProfessionalFooter";
import { useFavorites } from "@/context/FavoritesContext";
import { useTheme } from "@/context/ThemeContext";
import { useWeight, useSyncedWeightText, usePatientChangeReset } from "@/context/WeightContext";
import { useDrawer } from "@/context/DrawerContext";
import Colors from "@/constants/colors";
import * as TC from "@/lib/toxCalc";
import { inPlausibleRange, strictNumber, weightAgeContradiction } from "@/lib/plausibility";

const C = Colors.light;

// ─── Shared helpers ───────────────────────────────────────────────────────────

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

function MaxDoseRow({ value, color }: { value: string; color: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4, paddingTop: 4, borderTopWidth: 1, borderTopColor: color + "30" }}>
      <Feather name="shield" size={14} color={color} />
      <Text style={{ fontSize: 12, fontFamily: "Inter_600SemiBold", color }}>Pediatric Max: {value}</Text>
    </View>
  );
}

function RefLine({ text, isDark }: { text: string; isDark: boolean }) {
  const muted = isDark ? "#83ACA1" : "#64748B";
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 6, marginTop: 2 }}>
      <Feather name="book-open" size={12} color={muted} style={{ marginTop: 1 }} />
      <Text style={{ flex: 1, fontSize: 11, color: muted, fontFamily: "Inter_400Regular", lineHeight: 15 }}>
        Ref: {text}
      </Text>
    </View>
  );
}

// ─── Antidote data ────────────────────────────────────────────────────────────
// Every entry carries its own reference line (shown under the entry) and,
// where the same drug has a Formulary monograph, a link to it — the dose
// shown here is taken from that source so the two never drift apart.

type AntidoteKey =
  | "nac" | "charcoal" | "naloxone" | "flumazenil" | "physostigmine"
  | "atropine" | "pralidoxime" | "calcium-gluconate" | "glucagon" | "hdie"
  | "bicarbonate" | "intralipid" | "cyanide" | "digoxin-fab" | "fomepizole"
  | "ethanol" | "leucovorin" | "deferoxamine" | "edta" | "bal" | "succimer"
  | "penicillamine" | "pyridoxine" | "methylene-blue" | "octreotide"
  | "cyproheptadine" | "levocarnitine" | "dantrolene" | "bromocriptine"
  | "vitamin-k" | "protamine" | "thiamine" | "snake-venom" | "scorpion"
  | "botulinum";

export interface AntidoteOption {
  key: AntidoteKey;
  label: string;
  color: string;
  ref: string;
  formularyId?: string;
}

/** Exported so Home/Tools subtitles derive the antidote count from data (Domain G). */
export const ANTIDOTE_OPTIONS: AntidoteOption[] = [
  { key: "nac", label: "Paracetamol OD (N-Acetylcysteine)", color: "#0369A1", ref: "Formulary monograph — N-Acetylcysteine IV (Harriet Lane 24e)", formularyId: "fx-n-acetylcysteine-iv" },
  { key: "charcoal", label: "GI Poisoning / Decon (Activated Charcoal)", color: "#374151", ref: "Nelson 22e Ch.94 — 1 g/kg children, 50–100 g adolescents (Harriet Lane 24e gives no charcoal dose)" },
  { key: "naloxone", label: "Opioids OD (Naloxone)", color: "#16A34A", ref: "Formulary — Naloxone (Harriet Lane 24e)", formularyId: "naloxone" },
  { key: "flumazenil", label: "Benzodiazepines OD (Flumazenil)", color: "#7C3AED", ref: "Formulary — Flumazenil (Harriet Lane 24e)", formularyId: "flumazenil" },
  { key: "physostigmine", label: "Anticholinergic Toxicity (Physostigmine)", color: "#7C3AED", ref: "Formulary monograph — Physostigmine Salicylate (Harriet Lane 24e)", formularyId: "fx-physostigmine-salicylate" },
  { key: "atropine", label: "Organophosphates (Atropine)", color: "#DC2626", ref: "Formulary — Atropine, organophosphate dose (PALS 2025 | Harriet Lane 24e)", formularyId: "atropine" },
  { key: "pralidoxime", label: "Organophosphates (Pralidoxime / 2-PAM)", color: "#B91C1C", ref: "Formulary monograph — Pralidoxime (Harriet Lane 24e)", formularyId: "fx-pralidoxime-chloride-atropine" },
  { key: "calcium-gluconate", label: "Calcium Channel Blocker OD (Calcium Gluconate / Chloride)", color: "#0D9488", ref: "Formulary — Calcium Gluconate & Calcium Chloride (Harriet Lane 24e)", formularyId: "calcium-gluconate" },
  { key: "glucagon", label: "Beta-Blocker OD (Glucagon)", color: "#D97706", ref: "Harriet Lane 24e Ch.31 — Glucagon (child load 0.05 mg/kg; adolescent caps applied)", formularyId: "fx-glucagon-hcl" },
  { key: "hdie", label: "Beta-Blocker / CCB OD (High-Dose Insulin — HDIE)", color: "#DB2777", ref: "Nelson 22e Table 94.8 (insulin 1 unit/kg bolus, then 1–10 units/kg/hr for CCB) + Engebretsen et al., Clin Toxicol 2011" },
  { key: "bicarbonate", label: "TCA Overdose (Sodium Bicarbonate)", color: "#0D9488", ref: "Formulary — Sodium Bicarbonate (Harriet Lane 24e); StatPearls — Tricyclic Antidepressant Toxicity (NCBI)", formularyId: "sodium-bicarbonate" },
  { key: "intralipid", label: "Local Anesthetic Toxicity (Intralipid 20%)", color: "#F59E0B", ref: "StatPearls — Local Anesthetic Toxicity (NCBI Bookshelf)" },
  { key: "cyanide", label: "Cyanide Toxicity (Hydroxocobalamin / Thiosulfate / Nitrite)", color: "#991B1B", ref: "Nelson 22e Table 94.8 (hydroxocobalamin 70 mg/kg, max 5 g) + FDA labels for thiosulfate/nitrite. Harriet Lane 24e has no cyanide-antidote dose", formularyId: "hydroxocobalamin" },
  { key: "digoxin-fab", label: "Digoxin Toxicity (DigiFab)", color: "#B45309", ref: "FDA label — DigiFab (DailyMed)" },
  { key: "fomepizole", label: "Methanol / Ethylene Glycol (Fomepizole)", color: "#7C3AED", ref: "Formulary monograph — Fomepizole (Harriet Lane 24e)", formularyId: "fx-fomepizole" },
  { key: "ethanol", label: "Methanol / Ethylene Glycol (Ethanol — if fomepizole unavailable)", color: "#9333EA", ref: "StatPearls — Ethanol (NCBI); CDC/ATSDR — Methanol Toxicity" },
  { key: "leucovorin", label: "Methotrexate Toxicity / Methanol Adjunct (Leucovorin)", color: "#0F766E", ref: "FDA label — Leucovorin Calcium (DailyMed); CDC/ATSDR — Methanol Toxicity" },
  { key: "deferoxamine", label: "Iron Toxicity (Deferoxamine)", color: "#7C3AED", ref: "Formulary monograph — Deferoxamine (Harriet Lane 24e)", formularyId: "fx-deferoxamine-mesylate" },
  { key: "edta", label: "Lead Toxicity (CaNa2 EDTA)", color: "#475569", ref: "Harriet Lane 24e Ch.3 lead table — CaNa2EDTA BSA-based" },
  { key: "bal", label: "Lead Encephalopathy (Dimercaprol / BAL)", color: "#334155", ref: "FDA label — BAL in Oil, Dimercaprol Injection" },
  { key: "succimer", label: "Lead Toxicity — Oral (Succimer / DMSA)", color: "#0369A1", ref: "Formulary monograph — Succimer (Harriet Lane 24e)", formularyId: "fx-succimer" },
  { key: "penicillamine", label: "Lead Poisoning — Specialist / Wilson (Penicillamine)", color: "#64748B", ref: "Specialist reference — penicillamine (Harriet Lane 24e has no entry; unverified in audit)", formularyId: "penicillamine" },
  { key: "pyridoxine", label: "Isoniazid / INH Seizures (Pyridoxine)", color: "#16A34A", ref: "Formulary — Pyridoxine (Harriet Lane 24e); StatPearls — Toxicity of Antitubercular Drugs (NCBI)", formularyId: "pyridoxine" },
  { key: "methylene-blue", label: "Methaemoglobinaemia (Methylene Blue)", color: "#1E40AF", ref: "Formulary monograph — Methylene Blue (Harriet Lane 24e); max total per Schafermeyer Pediatric Emergency Medicine, 4e", formularyId: "fx-methylene-blue" },
  { key: "octreotide", label: "Sulfonylurea Hypoglycaemia (Octreotide)", color: "#0891B2", ref: "Klein-Schwartz et al., Br J Clin Pharmacol — sulfonylurea overdose review (PMC)", formularyId: "fx-octreotide-acetate" },
  { key: "cyproheptadine", label: "Serotonin Syndrome (Cyproheptadine)", color: "#0891B2", ref: "Olson, Poisoning & Drug Overdose, 8e — Cyproheptadine (AccessMedicine)", formularyId: "fx-cyproheptadine" },
  { key: "levocarnitine", label: "Valproate Toxicity (L-Carnitine)", color: "#65A30D", ref: "Olson, Poisoning & Drug Overdose, 7e — Carnitine (AccessMedicine); Formulary — Levocarnitine (Harriet Lane 24e)", formularyId: "levocarnitine" },
  { key: "dantrolene", label: "Malignant Hyperthermia / NMS (Dantrolene)", color: "#DC2626", ref: "Formulary — Dantrolene (Harriet Lane 24e | MHAUS)", formularyId: "dantrolene" },
  { key: "bromocriptine", label: "Neuroleptic Malignant Syndrome (Bromocriptine)", color: "#EA580C", ref: "Adult-derived fixed dosing — bromocriptine (no Harriet Lane 24e entry; paediatric dose unverified)", formularyId: "bromocriptine" },
  { key: "vitamin-k", label: "Warfarin Reversal / VKDB (Vitamin K)", color: "#CA8A04", ref: "Formulary — Vitamin K / Phytomenadione (WHO PF 2024 | Harriet Lane 24e)", formularyId: "vitamin-k" },
  { key: "protamine", label: "Heparin Reversal (Protamine Sulfate)", color: "#CA8A04", ref: "Formulary — Protamine Sulfate (Harriet Lane 24e)", formularyId: "protamine" },
  { key: "thiamine", label: "Adjunct — Give Before Glucose (Thiamine)", color: "#A16207", ref: "Formulary — Thiamine / Vitamin B1 (WHO PF 2024 | Harriet Lane 24e)", formularyId: "thiamine" },
  { key: "snake-venom", label: "Snakebite (Polyvalent Antivenom — ASV)", color: "#166534", ref: "WHO SEARO Snakebite Guidelines 2016 (via Ahmed et al., PMC); WHO scoping review, PLOS Negl Trop Dis (PMC)" },
  { key: "scorpion", label: "Scorpion Sting (Prazosin ± Antivenom)", color: "#166534", ref: "Rodrigo & Gnanathasan, Systematic Reviews 2017 — scorpion envenoming trials (PMC)" },
  { key: "botulinum", label: "Botulism (Botulinum Antitoxin — BabyBIG / BAT)", color: "#166534", ref: "FDA labels — BabyBIG & Botulism Antitoxin Heptavalent (DailyMed); CDC Botulism Guidelines 2021" },
];

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function ToxicologyScreen() {
  const insets = useSafeAreaInsets();
  const { isDark } = useTheme();
  const { openDrawer } = useDrawer();
  const router = useRouter();
  const { weight: ctxWeight, weightConfirmed: ctxWeightConfirmed, age: ctxAge, ageConfirmed: ctxAgeConfirmed } = useWeight();
  const { isFav, toggleFav } = useFavorites();
  const { isFav: isFavGlobal, toggleFav: toggleFavGlobal } = useFavorites();

  const bg = isDark ? "#06231D" : "#F0F9FF";
  const cardBg = isDark ? "#0B352B" : "#FFFFFF";
  const border = isDark ? "#1D5243" : "#E2E8F0";
  const textPrimary = isDark ? "#C9E8DF" : "#0D1B2A";
  const textMuted = isDark ? "#83ACA1" : "#64748B";
  const topPadding = insets.top;

  const [toxWt, setToxWt] = useState(ctxWeightConfirmed ? ctxWeight.toString() : "");
  useSyncedWeightText(setToxWt); // follow patient changes; clear on unconfirm (M1)
  const [toxDrug, setToxDrug] = useState<AntidoteKey>("nac");
  const [showDropdown, setShowDropdown] = useState(false);
  const [digLevel, setDigLevel] = useState(""); // ng/mL for DigiFab
  const [toxAgeYears, setToxAgeYears] = useState(""); // charcoal band is age-based (Nelson)
  usePatientChangeReset(() => { setToxAgeYears(ctxAgeConfirmed ? String(ctxAge) : ""); setDigLevel(""); }); // M1 census: age + digoxin level never carry

  const toxWtRaw = strictNumber(toxWt) || 0;
  // Implausible raw weight blocks outright (reaudit-loop6-2 m3): the
  // 100 kg cap laundered 1000 kg + 14 yr into a computed 100 g
  // charcoal dose, bypassing the weight/age cross-check (which saw
  // only the capped 100 kg). Cap applies 100-150 kg only; beyond
  // the plausible paediatric range no antidote dose is calculated.
  const toxWtImplausible = toxWtRaw > 150;
  const toxWtCapped = toxWtRaw > 100 && !toxWtImplausible;
  // Minimum-weight gate (reaudit-loop4-2 M4): below 0.5 kg no antidote
  // dose is printed at all (rounding printed 0 mg); lib rounding is
  // also adaptive so a real dose never prints as 0 above the gate.
  const toxWtTooSmall = toxWt.trim() !== "" && toxWtRaw > 0 && toxWtRaw < 0.5;
  // Entered-but-invalid weight (reaudit-loop5-2 m5): -5 or "abc" used
  // to show no dose AND no warning — silent like every other gate's
  // opposite. Warn explicitly; no dose is calculated.
  const toxWtInvalid = toxWt.trim() !== "" && !(strictNumber(toxWt) > 0);
  const toxWtN = toxWtRaw >= 0.5 && !toxWtImplausible ? Math.min(toxWtRaw, 100) : 0;
  const digLevelN = strictNumber(digLevel) || 0;

  const selectedOpt = ANTIDOTE_OPTIONS.find((o) => o.key === toxDrug)!;
  const toxLabel = selectedOpt.label;
  const toxColor = selectedOpt.color;

  function renderAntidote() {
    if (toxWtN <= 0) return null;
    const W = toxWtN;
    switch (toxDrug) {
      case "nac": {
        const d = TC.nacRegimen(W);
        return (
          <>
            <ResultBox color="#0369A1">
              <Text style={[sh.resultLabel, { color: "#0369A1" + "BB" }]}>N-Acetylcysteine (Paracetamol Poisoning)</Text>
              <ResultRow label={`Phase 1 — 150 mg/kg (max 15 g) in ${d.vol1} mL D5W over 60 min`} value={`${d.p1} mg`} color="#0369A1" large />
              <ResultRow label={`Phase 2 — 50 mg/kg (max 5 g) in ${d.vol2} mL D5W over 4 hrs`} value={`${d.p2} mg`} color="#0369A1" />
              <ResultRow label={`Phase 3 — 100 mg/kg (max 10 g) in ${d.vol3} mL D5W over 16 hrs`} value={`${d.p3} mg`} color="#0369A1" />
              <ResultRow label="Total regimen" value={`${d.total} mg (300 mg/kg / 21 hr, capped)`} color="#0369A1" />
              <MaxDoseRow value="Diluent is weight-banded (HL/FDA): ≤20 kg 3/7/14 mL/kg · >20–40 kg 100/250/500 mL · >40 kg 200/500/1000 mL. A 2-bag method (200 mg/kg/4 hr → 100 mg/kg/16 hr, max 30 g) also exists — per local protocol" color="#0369A1" />
            </ResultBox>
            <InfoBox color="#0369A1" title="Preparation & Admin — NAC" isDark={isDark}
              text={"Start within 8–10 hours of ingestion for maximum efficacy\nCheck paracetamol level at 4h post-ingestion and plot on Rumack-Matthew nomogram\nAnaphylactoid reactions: slow infusion or interrupt; treat with antihistamine\nAt the end of the infusion recheck paracetamol level, transaminases and INR: continue NAC until transaminases and INR have peaked and are falling and the level is low/undetectable — do not stop on LFT trend alone\nStaggered / repeated supratherapeutic ingestion and unknown-time ingestion need poison-centre advice and repeat levels — the nomogram does not apply"} />
          </>
        );
      }
      case "charcoal": {
        const ageY = toxAgeYears.trim() ? strictNumber(toxAgeYears) : undefined;
        // Cross-check the RAW entered weight, not the capped W (m3).
        const rawContradiction = ageY !== undefined && Number.isFinite(ageY) ? weightAgeContradiction(toxWtRaw, ageY) : null;
        const d = rawContradiction !== null ? null : TC.charcoalDose(W, ageY);
        return (
          <>
            <ResultBox color="#374151">
              <Text style={[sh.resultLabel, { color: "#374151" + "BB" }]}>Activated Charcoal — GI Decontamination (Nelson 22e Ch.94)</Text>
              {d === null ? (
                ageY !== undefined && Number.isFinite(ageY) && ageY > 18 ? (
                  <ResultRow label={`Age ${ageY} yr entered — the adult charcoal band is not covered by this paediatric tool. Use the adult protocol / poison-centre advice; no paediatric dose is shown for an adult.`} value="Adult — not covered" color="#DC2626" large />
                ) : rawContradiction !== null ? (
                  <ResultRow label={rawContradiction} value="Weight/age contradiction — no dose" color="#DC2626" large />
                ) : ageY !== undefined && (!Number.isFinite(ageY) || ageY < 0) ? (
                  <ResultRow label="The age entered is not a valid number of years — re-enter the child's age. Charcoal is age-banded: <12 yr 1 g/kg (max 50 g) · ≥12 yr 50–100 g." value="Age invalid" color="#DC2626" large />
                ) : (
                  <ResultRow label="Enter the child's age (years) above — charcoal is age-banded: <12 yr 1 g/kg (max 50 g) · ≥12 yr 50–100 g. No dose is shown on weight alone." value="Age needed" color="#DC2626" large />
                )
              ) : (
                <>
                  <ResultRow label={`Dose PO/NG — ${d.bandLabel}`} value={`${d.grams} g`} color="#374151" large />
                  <MaxDoseRow value={toxWtRaw < 1 ? "Very small infant (<1 kg) — charcoal only on poison-centre/specialist advice with a protected airway; aspiration risk is high and benefit is usually minimal at this size" : ageY !== undefined && ageY >= 12 ? "Adolescent band 50–100 g (Nelson) — dose shown is 1 g/kg clamped into the band; confirm with poison centre" : "Child dose 1 g/kg, max 50 g (Nelson) — not the product age-band dose; confirm with poison centre, especially in infants"} color="#374151" />
                </>
              )}
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Charcoal" isDark={isDark}
              text={"Mix with water. Avoid in depressed mental status\nNEVER if airway or GI integrity is in question: bowel obstruction/perforation, ileus, unprotected airway\nNOT for hydrocarbons, alcohols, metals (iron, lithium), caustics (acids/alkalis) or solvents\nAspiration risk if gag reflex absent — protect airway first\nMost effective within 1 hour of ingestion\nMay cause constipation or vomiting"} />
          </>
        );
      }
      case "naloxone": {
        const d = TC.naloxoneDose(W);
        return (
          <>
            <ResultBox color="#16A34A">
              <Text style={[sh.resultLabel, { color: "#16A34A" + "BB" }]}>Naloxone — Opioid Reversal</Text>
              <ResultRow label="Full reversal — overdose (0.1 mg/kg IV, max 2 mg)" value={`${d.bolus} mg`} color="#16A34A" large />
              <ResultRow label="Repeat" value="Every 2–3 min if needed" color="#16A34A" />
              <ResultRow label="Titration ONLY — therapeutic opioid respiratory depression (HL 0.001–0.005 mg/kg, max 0.1 mg first dose)" value={`${d.titrationLow}–${d.titrationHigh} mg`} color="#16A34A" />
              <ResultRow label="Infusion if required (0.005–0.02 mg/kg/hr)" value={`${d.infusionLowMgHr}–${d.infusionHighMgHr} mg/hr total`} color="#16A34A" />
              <MaxDoseRow value="2 mg per dose IV (full reversal)" color="#16A34A" />
            </ResultBox>
            <InfoBox color="#16A34A" title="Preparation & Admin — Naloxone" isDark={isDark}
              text={"Half-life shorter than most opioids — resedation may occur\nMonitor closely for 4–6 hours after last dose\nNeonatal resuscitation: naloxone is NOT recommended — ventilation is the treatment (NRP)\nAvoid large bolus in opioid-dependent patients (precipitates withdrawal) — use the titration dose there"} />
          </>
        );
      }
      case "flumazenil": {
        const d = TC.flumazenilDose(W);
        return (
          <>
            <ResultBox color="#7C3AED">
              <Text style={[sh.resultLabel, { color: "#7C3AED" + "BB" }]}>Flumazenil — Benzodiazepine Reversal</Text>
              <ResultRow label="Dose (0.01 mg/kg IV, max 0.2 mg/dose)" value={`${d} mg`} color="#7C3AED" large />
              <ResultRow label="Repeat every 1 min (max 4 doses)" value="Total max 1 mg" color="#7C3AED" />
              <MaxDoseRow value="0.2 mg per dose; total max 1 mg" color="#7C3AED" />
            </ResultBox>
            <WarningBox color="#DC2626" title="⚠ Flumazenil Contraindications" isDark={isDark}
              text={"AVOID in BZD-dependent patients (precipitates severe withdrawal/seizures)\nAvoid in mixed overdose with TCAs (risk of arrhythmia)\nShort duration (30–60 min) — resedation common; prepare for re-dosing\nDo NOT use if seizures controlled by BZDs — will unmask seizures"} />
          </>
        );
      }
      case "physostigmine": {
        const d = TC.physostigmineDose(W);
        return (
          <>
            <ResultBox color="#7C3AED">
              <Text style={[sh.resultLabel, { color: "#7C3AED" + "BB" }]}>Physostigmine — Anticholinergic Toxicity</Text>
              <ResultRow label="Dose (0.02 mg/kg IV/IM, max 0.5 mg/dose)" value={`${d} mg`} color="#7C3AED" large />
              <ResultRow label="Give slowly — no faster than 0.5 mg/min" value="Repeat q5–10 min if symptoms return" color="#7C3AED" />
              <MaxDoseRow value="0.5 mg per dose; max total 2 mg" color="#7C3AED" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Physostigmine" isDark={isDark}
              text={"For anticholinergic delirium/toxicity — discuss with toxicology/poison centre\nFormulary contraindications: asthma, GI or GU obstruction, cardiovascular disease, vagotonic states, and use with depolarising muscle relaxants (e.g. succinylcholine)\nHave atropine available for cholinergic excess"} />
          </>
        );
      }
      case "atropine": {
        const d = TC.atropineOpDose(W);
        return (
          <>
            <ResultBox color="#DC2626">
              <Text style={[sh.resultLabel, { color: "#DC2626" + "BB" }]}>Atropine — Organophosphates</Text>
              <ResultRow label="Starting dose (0.05 mg/kg IV, max 3 mg/dose)" value={`${d} mg`} color="#DC2626" large />
              <MaxDoseRow value="Per-dose cap 3 mg, NOT a total cap; repeat q3–5 min to endpoint (HL child range 0.05–0.1 mg/kg; adolescent 1–3 mg/dose)" color="#DC2626" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Atropine" isDark={isDark}
              text={"Rapid IV push. Repeat every 3–5 mins until bronchial/oral secretions dry and bronchospasm/bradycardia reverse\nLarge total doses may be needed in severe cases\nENDPOINT = drying of bronchial secretions + reversal of bronchospasm and bradycardia. Pupil size and tachycardia are unreliable targets — do NOT chase dilated pupils or a fast heart rate (over-atropinisation)\nCombine with pralidoxime (2-PAM) for organophosphate poisoning"} />
          </>
        );
      }
      case "pralidoxime": {
        const d = TC.pralidoximeDose(W);
        return (
          <>
            <ResultBox color="#B91C1C">
              <Text style={[sh.resultLabel, { color: "#B91C1C" + "BB" }]}>Pralidoxime (2-PAM) — Organophosphate Poisoning</Text>
              <ResultRow label="Loading (20–50 mg/kg IV over 15–30 min, max 2,000 mg)" value={`${d.loadLow}–${d.loadHigh} mg`} color="#B91C1C" large />
              <ResultRow label="Then infusion (10–20 mg/kg/hr, max 500 mg/hr)" value={`${d.infLowMgHr}–${d.infHighMgHr} mg/hr`} color="#B91C1C" />
              {d.imDose != null && (
                <ResultRow label="If no IV access (<40 kg): IM dose (15 mg/kg)" value={`${d.imDose} mg`} color="#B91C1C" />
              )}
              <MaxDoseRow value="2,000 mg per IV dose; infusion max 500 mg/hr" color="#B91C1C" />
            </ResultBox>
            <InfoBox color="#B91C1C" title="Preparation & Admin — Pralidoxime" isDark={isDark}
              text={"Give WITH atropine — the two are used together in organophosphate poisoning\nIntermittent alternative: repeat the IV dose in 1–2 hr if muscle weakness is not relieved, then every 10–12 hr if cholinergic signs reappear\nNot for poisonings by phosphates without anticholinesterase activity (formulary)"} />
          </>
        );
      }
      case "calcium-gluconate": {
        const g = TC.calciumGluconateDose(W);
        const c = TC.calciumChlorideDose(W);
        return (
          <>
            <ResultBox color="#0D9488">
              <Text style={[sh.resultLabel, { color: "#0D9488" + "BB" }]}>Calcium — CCB Overdose (chloride preferred)</Text>
              <ResultRow label="PREFERRED — Calcium Chloride 10%, CENTRAL line (20 mg/kg = 0.2 mL/kg, max 1 g = 10 mL)" value={`${c.mg} mg (${c.ml} mL)`} color="#0D9488" large />
              <ResultRow label="Alternative — Calcium Gluconate 10% (60 mg/kg IV, max 3 g)" value={`${g.lowMg} mg (${g.lowMl} mL)`} color="#0D9488" />
              <MaxDoseRow value="Chloride max 1,000 mg (10 mL) per dose; gluconate max 3,000 mg per dose (HL24e). NOTE: 100–200 mg/kg gluconate is the TETANY dose — not for CCB overdose" color="#0D9488" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Calcium Salts" isDark={isDark}
              text={"Slow IV over 5–10 mins. Continuous ECG required\nTissue necrosis with extravasation — use central line if possible\nNEVER give IV push — fatal bradycardia/asystole\nIncompatible with sodium bicarbonate (precipitates)\nCalcium chloride is a vesicant — central line only\nHave calcium gluconate ready for magnesium sulfate toxicity"} />
          </>
        );
      }
      case "glucagon": {
        const d = TC.glucagonDose(W);
        return (
          <>
            <ResultBox color="#D97706">
              <Text style={[sh.resultLabel, { color: "#D97706" + "BB" }]}>Glucagon — Beta-Blocker Overdose</Text>
              <ResultRow label="Child load (0.05 mg/kg IV over 1–2 min, max 10 mg)" value={`${d.low} mg`} color="#D97706" large />
              <ResultRow label="Adolescent load (HL)" value="5–10 mg IV" color="#D97706" />
              <ResultRow label="Infusion if responding (0.05–0.1 mg/kg/hr, max 5 mg/hr)" value={`${d.infLowMgHr}–${d.infHighMgHr} mg/hr total`} color="#D97706" />
              <MaxDoseRow value="HL caps applied: load max 10 mg, infusion max 5 mg/hr (adolescent infusion 1–5 mg/hr)" color="#D97706" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Glucagon" isDark={isDark}
              text={"Direct IV push over 1–2 min\nHyperglycemia and hyperglycemic response expected\nNausea/vomiting common — antiemetics may be needed\nHigh-dose insulin therapy (HDIE) is the preferred rescue — see the HDIE entry\nContraindicated in pheochromocytoma and insulinoma (formulary)"} />
          </>
        );
      }
      case "hdie": {
        const d = TC.hdieDose(W);
        return (
          <>
            <ResultBox color="#DB2777">
              <Text style={[sh.resultLabel, { color: "#DB2777" + "BB" }]}>High-Dose Insulin Therapy (HDIE) — Beta-Blocker / CCB Overdose</Text>
              <ResultRow label="Insulin bolus (1 unit/kg IV)" value={`${d.bolusUnits} units`} color="#DB2777" large />
              <ResultRow label="Insulin infusion (start 1 unit/kg/hr; titrate 1–10 units/kg/hr)" value={`${d.infLowUnitsHr}–${d.infHighUnitsHr} units/hr`} color="#DB2777" />
              <MaxDoseRow value="Infusion ceiling 10 units/kg/hr (protocol)" color="#DB2777" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — HDIE" isDark={isDark}
              text={"INCOMPLETE ORDER WARNING: insulin at these doses MUST be prescribed together with a dextrose infusion (concentration and rate specified by the prescriber/poison centre — neither HL24e nor Nelson 22e gives an HDIE dextrose regimen, so this screen does not invent one). Give dextrose with the bolus if blood glucose is low and run the dextrose infusion to maintain glucose (protocol target ~6–12 mmol/L)\nCheck glucose every 15–30 min at first; hypoglycaemia and hypokalaemia are the main adverse effects\nThe potassium fall is a shift into cells, not total-body loss — replace cautiously\nICU therapy with toxicology/poison-centre advice. This is a weight-based protocol from published reviews — it is not paediatric-trial-derived"} />
          </>
        );
      }
      case "bicarbonate": {
        const d = TC.bicarbonateDose(W);
        return (
          <>
            <ResultBox color="#0D9488">
              <Text style={[sh.resultLabel, { color: "#0D9488" + "BB" }]}>Sodium Bicarbonate — TCA Overdose</Text>
              <ResultRow label="Bolus (1 mEq/kg IV, max 50 mEq)" value={`${d.bolus} mEq`} color="#0D9488" large />
              <ResultRow label="Then infusion / repeat boluses" value="Titrate to QRS narrowing" color="#0D9488" />
              <MaxDoseRow value="50 mEq per bolus (formulary cap, hyperkalaemia context - TCA repeat/titration per poison centre, not a total cap); target pH 7.50–7.55" color="#0D9488" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Sodium Bicarbonate" isDark={isDark}
              text={"Target pH 7.50–7.55 and narrow QRS on ECG (StatPearls)\nHL infusion recipe (salicylate/TCA): D5W + 140 mEq/L NaHCO3 + 20 mEq/L KCl at 1.5× maintenance, pH goal 7.45–7.55; infusion limits max 0.5 mEq/mL and ≤1 mEq/kg/hr\nAlternative infusion: 150 mEq in 1 L D5W at 1.5× the maintenance rate (StatPearls)\nHypokalaemia commonly develops during therapy — supplement potassium if low\nAvoid in respiratory acidosis — worsens intracellular acidosis\nIncompatible with calcium gluconate (precipitates)\nCheck blood gas after each dose"} />
          </>
        );
      }
      case "intralipid": {
        const d = TC.intralipidDose(W);
        return (
          <>
            <ResultBox color="#F59E0B">
              <Text style={[sh.resultLabel, { color: "#F59E0B" + "BB" }]}>Intralipid 20% — Local Anesthetic Toxicity</Text>
              <ResultRow label="Bolus (1.5 mL/kg IV over 2–3 min)" value={`${d.bolusMl} mL`} color="#F59E0B" large />
              <ResultRow label="Then infusion (0.25 mL/kg/min)" value={`${d.infusionMlMin} mL/min`} color="#F59E0B" />
              <MaxDoseRow value={`Max total 12 mL/kg (= ${d.maxMl} mL here) — HL LAST-checklist ceiling; use beyond local-anaesthetic toxicity is extrapolated, specialist advice`} color="#F59E0B" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Intralipid" isDark={isDark}
              text={"Repeat the bolus and double the infusion rate if instability persists\nContinue the infusion for at least 15 min after hemodynamic stability is restored\nMay turn plasma/urine milky white — expected\nPropofol is NOT a substitute for lipid emulsion\nCall for help early; lipid emulsion is a rescue therapy"} />
          </>
        );
      }
      case "cyanide": {
        const h = TC.hydroxocobalaminDose(W);
        const t = TC.thiosulfateDose(W);
                return (
          <>
            <ResultBox color="#991B1B">
              <Text style={[sh.resultLabel, { color: "#991B1B" + "BB" }]}>Cyanide Toxicity — Hydroxocobalamin / Sodium Thiosulfate</Text>
              <ResultRow label="Hydroxocobalamin (70 mg/kg IV, max 5 g)" value={`${h} mg`} color="#991B1B" large />
              <ResultRow label="Administered over 15 min" value="Renally excreted as cyanocobalamin" color="#991B1B" />
              <ResultRow label="Sodium Thiosulfate 25% (250 mg/kg = 1 mL/kg, max 12.5 g / 50 mL)" value={`${t.mg} mg (${t.ml} mL)`} color="#991B1B" />
              <ResultRow label="Sodium Nitrite 3% — NOT calculated here" value="Paediatric dose is haemoglobin-dependent (product label table) — poison centre / label only; a fixed mL/kg figure can overdose an anaemic child" color="#991B1B" />
              <MaxDoseRow value="Hydroxocobalamin max 5 g; Thiosulfate max 12.5 g; Nitrite max 10 mL" color="#991B1B" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Cyanide Antidotes" isDark={isDark}
              text={"Hydroxocobalamin is first choice: IV over 15 min; repeat once if needed\nSodium thiosulfate: adjunct/alternative, given after hydroxocobalamin if needed\nSodium nitrite: only when hydroxocobalamin is unavailable — it forms methaemoglobin; paediatric dosing is haemoglobin-dependent in label-based sources, so the fixed dose shown MUST be reduced in anaemia per the product label / poison centre (detail unverified in audit). Give it BEFORE thiosulfate, and NEVER through the same line as hydroxocobalamin (incompatible)\nMonitor blood pressure — transient hypertension with hydroxocobalamin; hypotension risk with nitrite\nRed discoloration of skin/urine is expected with hydroxocobalamin\nContinue supportive care; monitor lactate and acid-base status"} />
            <InfoBox color="#991B1B" title="Clinical Pearls — Cyanide" isDark={isDark}
              text={"Hydroxocobalamin binds cyanide to form cyanocobalamin (excreted renally)\nSodium thiosulfate donates sulfur to convert cyanide to thiocyanate (less toxic)\nUse both agents together in severe poisoning\nConsider hyperbaric oxygen if refractory despite antidotes"} />
          </>
        );
      }
      case "digoxin-fab": {
        const digPlausible = inPlausibleRange(digLevelN, 0.1, 20);
        const d = TC.digoxinFabDose(digPlausible ? digLevelN : 0, W);
        return (
          <>
            <ResultBox color="#B45309">
              <Text style={[sh.resultLabel, { color: "#B45309" + "BB" }]}>Digoxin Immune Fab (DigiFab) — Digoxin Toxicity</Text>
              <ResultRow label="DigiFab vials needed" value={d.vials > 0 ? `${d.vials} vial${d.vials > 1 ? "s" : ""}` : digLevel.trim() !== "" && !digPlausible ? "⚠ Level implausible (0.1–20 ng/mL) — re-check units/entry" : "Enter digoxin level"} color="#B45309" large />
              <ResultRow label="Total DigiFab dose (40 mg per vial)" value={d.vials > 0 ? `${d.mg} mg` : "— enter a plausible digoxin level first (no dose shown)"} color="#B45309" />
              <ResultRow label="Formula — CHRONIC toxicity, steady-state level only" value="Vials = (Digoxin ng/mL × weight kg) / 100" color="#B45309" />
              <MaxDoseRow value="Do NOT apply the level formula to an acute / non-steady-state level — for known ingested amount use total body load (mg ingested × 0.8 ÷ 0.5 mg bound per vial) or empiric dosing below, with poison-centre advice" color="#B45309" />
              <MaxDoseRow value="Empiric if level unknown — acute ingestion: 20 vials (small child: 10, then 10 more if needed); chronic toxicity: 6 vials (≥20 kg) or 1 vial (<20 kg)" color="#B45309" />
            </ResultBox>
            <InputField label="Serum Digoxin (ng/mL)" value={digLevel} onChange={setDigLevel} placeholder="e.g. 4.2" unit="ng/mL" isDark={isDark} />
            <WarningBox color="#DC2626" title="Preparation & Admin — DigiFab" isDark={isDark}
              text={"Reconstitute each 40 mg vial with 4 mL sterile water; infuse IV over 30 min\nMonitor for reversal of arrhythmias and hyperkalemia\nSerum potassium can fall rapidly after treatment — monitor frequently in the first hours\nMay cause hypokalemia as digoxin effect reverses\nEach vial (40 mg) binds ~0.5 mg digoxin"} />
            <InfoBox color="#B45309" title="Clinical Pearls — Digoxin Fab" isDark={isDark}
              text={"Indicated for: life-threatening arrhythmias, K+ >5.5 mEq/L (adults) / >6 mEq/L (children) with rapidly progressive signs, acute ingestion >0.1 mg/kg\nCardiac effects reverse within 30–90 min; full effect by 4 hours\nSerum digoxin levels rise post-Fab (bound drug is measured) — draw the level BEFORE giving Fab and do NOT use post-Fab levels for monitoring\nConsider in any child with arrhythmia + possible digoxin exposure"} />
          </>
        );
      }
      case "fomepizole": {
        const d = TC.fomepizoleDose(W);
        return (
          <>
            <ResultBox color="#7C3AED">
              <Text style={[sh.resultLabel, { color: "#7C3AED" + "BB" }]}>Fomepizole (4-MP) — Methanol / Ethylene Glycol</Text>
              <ResultRow label="Loading (15 mg/kg IV)" value={`${d.load} mg`} color="#7C3AED" large />
              <ResultRow label="Maintenance (10 mg/kg q12h × 4 doses)" value={`${d.maint} mg`} color="#7C3AED" />
              <ResultRow label="Then (15 mg/kg q12h)" value={`${d.maintLate} mg`} color="#7C3AED" />
              <MaxDoseRow value="No absolute cap in formulary — continue until toxic alcohol <20 mg/dL, asymptomatic, normal pH" color="#7C3AED" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Fomepizole" isDark={isDark}
              text={"Administer IV over 30 min\nDilute in 100 mL NS or D5W\nIf fomepizole unavailable, use ethanol as alternative (see Ethanol entry)\nMonitor ethylene glycol / methanol levels q4–6h\nAdjuncts for ethylene glycol: thiamine and pyridoxine to shunt metabolism — the commonly quoted 100 mg / 50 mg are ADULT fixed doses; confirm paediatric dose with poison centre, do not apply unscaled to small children\nHAEMODIALYSIS: fomepizole is dialysable — during dialysis give q4h (or 10–20 mg/kg load + 1–1.5 mg/kg/hr infusion) with pre/post-dialysis timing rules per HL24e/label; standard q12h dosing under-doses during dialysis"} />
            <InfoBox color="#7C3AED" title="Clinical Pearls — Fomepizole" isDark={isDark}
              text={"Fomepizole inhibits alcohol dehydrogenase — blocks toxic metabolite formation\nContinue until ethylene glycol <20 mg/dL AND no metabolic acidosis\nCost is high; if unavailable, IV ethanol is an effective alternative\nConsider dialysis if: pH <7.25, refractory electrolyte disturbances, renal failure, or EG >50 mg/dL"} />
          </>
        );
      }
      case "ethanol": {
        const d = TC.ethanolDose(W);
        return (
          <>
            <ResultBox color="#9333EA">
              <Text style={[sh.resultLabel, { color: "#9333EA" + "BB" }]}>Ethanol — Methanol / Ethylene Glycol (fomepizole unavailable)</Text>
              <ResultRow label="10% Ethanol IV — loading (8–10 mL/kg, max 200 mL)" value={`${d.ivLoadLow}–${d.ivLoadHigh} mL`} color="#9333EA" large />
              <ResultRow label="10% Ethanol IV — maintenance (0.83 mL/kg/hr)" value={`${d.ivMaintMlHr} mL/hr`} color="#9333EA" />
              <ResultRow label="95% Ethanol PO — loading (0.8–1.0 mL/kg)" value={`${d.poLoadLow}–${d.poLoadHigh} mL`} color="#9333EA" />
              <ResultRow label="95% Ethanol PO — maintenance (0.1 mL/kg/hr)" value={`${d.poMaintMlHr} mL/hr`} color="#9333EA" />
              <MaxDoseRow value="CONCENTRATION-CRITICAL (10% IV vs 95% PO are different products - verify bottle, poison-centre protocol). IV loading max 200 mL; target blood ethanol 100–150 mg/dL" color="#9333EA" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Ethanol" isDark={isDark}
              text={"Fomepizole is preferred whenever available — ethanol is the fallback\nCheck blood ethanol hourly until the target level (100–150 mg/dL), then every 2–4 hrs; increase the infusion during haemodialysis\nHypoglycaemia risk is high in children (impaired gluconeogenesis) — monitor glucose closely\nDo NOT give together with fomepizole (fomepizole prolongs ethanol half-life)\nContinue until methanol/ethylene glycol <20 mg/dL"} />
          </>
        );
      }
      case "leucovorin": {
        const d = TC.leucovorinMethanolDose(W);
        return (
          <>
            <ResultBox color="#0F766E">
              <Text style={[sh.resultLabel, { color: "#0F766E" + "BB" }]}>Leucovorin (Folinic Acid) — MTX Toxicity / Methanol Adjunct</Text>
              <ResultRow label="Methanol adjunct (1–2 mg/kg IV every 4–6 hrs)" value={`${d.low}–${d.high} mg`} color="#0F766E" large />
              <ResultRow label="Methotrexate rescue (FDA label — per m², specialist)" value="See notes" color="#0F766E" />
              <MaxDoseRow value="Methanol adjunct: NO maximum in CDC source and none invented - large adolescent: poison centre. MTX rescue is a different per-m2 regimen below" color="#0F766E" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Leucovorin" isDark={isDark}
              text={"Methotrexate — impaired elimination (FDA label): 10 mg/m² IV/IM every 6 hrs until serum MTX <0.01 micromolar; increase to 100 mg/m² IV every 3 hrs if 24-hr creatinine rises ≥50%, 24-hr MTX >5 micromolar, or 48-hr MTX >0.9 micromolar. High-dose MTX rescue: 15 mg IV/IM q6h × 10 doses, starting 24 hrs after the MTX infusion starts\nMethanol: folinic acid drives formate to CO2 + water; folic acid is an acceptable substitute for this indication only (CDC)\nNEVER give intrathecally — may be fatal\nIV rate: do not exceed 160 mg/min (calcium content)\nGive as early as possible — effectiveness falls with delay; monitor MTX level and creatinine at least daily"} />
          </>
        );
      }
      case "deferoxamine": {
        const d = TC.deferoxamineRate(W);
        const hrsToCeiling = TC.deferoxamineHoursToCeiling(W);
        return (
          <>
            <ResultBox color="#7C3AED">
              <Text style={[sh.resultLabel, { color: "#7C3AED" + "BB" }]}>Deferoxamine — Iron Toxicity</Text>
              <ResultRow label="Rate (15 mg/kg/hr IV infusion)" value={`${d} mg/hr`} color="#7C3AED" large />
              <MaxDoseRow value={`15 mg/kg/hr max rate; max 6 g in 24 hrs — at this rate the 6 g ceiling is reached in ~${hrsToCeiling} hr`} color="#7C3AED" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Deferoxamine" isDark={isDark}
              text={"Max rate 15 mg/kg/hr. Watch for hypotension\nInfuse 6–12 hr (mild/moderate) or 24 hr (severe), then REASSESS clinically and by levels with poison-centre input (HL24e). Vin-rose (pink) urine only shows chelation is occurring — it is NOT a stopping rule\nARDS reported at 15 mg/kg/hr for >1 day — prolonged infusion is dangerous\nMonitor for allergic reactions; reduce infusion rate if hypotension\nRe-check serum iron and TIBC at 6–8 hrs"} />
          </>
        );
      }
      case "edta": {
        return (
          <>
            <ResultBox color="#475569">
              <Text style={[sh.resultLabel, { color: "#475569" + "BB" }]}>CaNa2 EDTA — Lead Toxicity</Text>
              <ResultRow label="Blood lead ≥70 mcg/dL (HL, BSA-based — NOT mg/kg)" value="1,000 mg/m² (max 1 g) 24-hr IV infusion × 5 days, from 2 hr after first succimer dose" color="#475569" large />
              <ResultRow label="Symptomatic, unable to take PO (HL)" value="1,500 mg/m² (max 1 g) 24-hr IV infusion × 5 days, from 4 hr after first BAL dose" color="#475569" />
              <MaxDoseRow value="Max 1 g/day. No mg dose is calculated here — this screen has no BSA input; dose by measured BSA with poison control / specialist (HL24e Ch.3)" color="#475569" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — CaNa2 EDTA" isDark={isDark}
              text={"Ensure adequate urine output before administration\nRenal toxicity risk — monitor creatinine daily\nDo NOT confuse with Na2EDTA (disodium EDTA) — causes fatal hypocalcemia\nUse CaNa2EDTA only. Give IM with procaine if IV access limited\nFor lead encephalopathy, combine with dimercaprol (BAL) — see the BAL entry\nBaseline and follow-up lead levels required"} />
          </>
        );
      }
      case "bal": {
        const d = TC.balDose(W);
        return (
          <>
            <ResultBox color="#334155">
              <Text style={[sh.resultLabel, { color: "#334155" + "BB" }]}>Dimercaprol (BAL) — Lead Encephalopathy</Text>
              <ResultRow label="First dose (4 mg/kg deep IM, given alone)" value={`${d.full} mg`} color="#334155" large />
              <ResultRow label="Then — encephalopathy (4 mg/kg IM every 4 hrs, WITH CaNa2EDTA at a separate site)" value={`${d.full} mg/dose`} color="#334155" />
              <ResultRow label="Less severe poisoning (3 mg/kg IM every 4 hrs after the first dose)" value={`${d.reduced} mg/dose`} color="#334155" />
              <MaxDoseRow value="Course 2–7 days, by clinical response (FDA label)" color="#334155" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Dimercaprol (BAL)" isDark={isDark}
              text={"Deep IM only — injections are painful; use a separate site from CaNa2EDTA\nCONTRAINDICATED in peanut allergy — BAL is formulated in peanut oil\nMay cause severe haemolysis in G6PD deficiency\nRenal toxicity risk — alkalinise urine and monitor renal function\nFever is common in children during treatment\nDo not give with iron preparations"} />
          </>
        );
      }
      case "succimer": {
        const d = TC.succimerDose(W);
        return (
          <>
            <ResultBox color="#0369A1">
              <Text style={[sh.resultLabel, { color: "#0369A1" + "BB" }]}>Succimer (DMSA) — Lead Chelation, Oral</Text>
              <ResultRow label="Dose (10 mg/kg/dose PO, max 500 mg/dose)" value={`${d} mg/dose`} color="#0369A1" large />
              <ResultRow label="Schedule" value="Every 8 hrs × 5 days, then every 12 hrs × 14 days" color="#0369A1" />
              <MaxDoseRow value="Max 500 mg/dose (HL24e; ≥45 kg band = 500 mg)" color="#0369A1" />
            </ResultBox>
            <InfoBox color="#0369A1" title="Preparation & Admin — Succimer" isDark={isDark}
              text={"Oral chelator for lead poisoning in children — specialist-guided\nBaseline and follow-up blood lead levels required\nMonitor renal and liver function during the course"} />
          </>
        );
      }
      case "penicillamine": {
                return (
          <>
            <ResultBox color="#64748B">
              <Text style={[sh.resultLabel, { color: "#64748B" + "BB" }]}>Penicillamine — Lead Poisoning (Specialist) / Wilson Disease</Text>
              <ResultRow label="Dose — NOT shown" value="No HL/Nelson entry and no verified paediatric regimen in audit — specialist (lead/Wilson) protocol only" color="#64748B" large />
              <MaxDoseRow value="Specialist protocol only — do not dose from this screen" color="#64748B" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Penicillamine" isDark={isDark}
              text={"Give on an empty stomach\nGive a pyridoxine (vitamin B6) supplement alongside\nMonitor renal function and bone marrow; check for proteinuria\nSpecialist use only for lead poisoning"} />
          </>
        );
      }
      case "pyridoxine": {
        const d = TC.pyridoxineDose(W);
        return (
          <>
            <ResultBox color="#16A34A">
              <Text style={[sh.resultLabel, { color: "#16A34A" + "BB" }]}>Pyridoxine — Isoniazid/TB Drug Seizures</Text>
              <ResultRow label="Dose if INH amount unknown (70 mg/kg IV, max 5 g)" value={`${d} mg`} color="#16A34A" large />
              <ResultRow label="If INH amount known" value="Gram-for-gram equal to INH ingested (max 5 g)" color="#16A34A" />
              <MaxDoseRow value="5,000 mg (5 g) per dose" color="#16A34A" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Pyridoxine" isDark={isDark}
              text={"Dilute in D5W. Slow IV over 30–60 mins\nAdminister gram-for-gram with INH if amount ingested is known\nSeizures may recur — continue until INH metabolized\nMonitor for peripheral neuropathy with chronic use\nIf IV unavailable, use IM or PO route"} />
          </>
        );
      }
      case "methylene-blue": {
        const d = TC.methyleneBlueDose(W);
        return (
          <>
            <ResultBox color="#1E40AF">
              <Text style={[sh.resultLabel, { color: "#1E40AF" + "BB" }]}>Methylene Blue — Methaemoglobinaemia</Text>
              <ResultRow label="Dose (1–2 mg/kg IV over 5 min)" value={`${d.low}–${d.high} mg`} color="#1E40AF" large />
              <ResultRow label="Repeat in 30–60 min if needed" value={`Max total ${d.totalMax} mg`} color="#1E40AF" />
              <MaxDoseRow value="7 mg/kg total cumulative dose" color="#1E40AF" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Methylene Blue" isDark={isDark}
              text={"Slow IV push over 5 min\nActs via NADPH-methemoglobin reductase — reduces MetHb back to Hb\nMonitor SpO2 and ABG — expect rapid cyanosis resolution within 30 min\nMay cause blue/green urine discoloration — benign\nDose-related serotonin syndrome risk at higher doses"} />
            <WarningBox color="#B45309" title="⚠ G6PD Deficiency — Caution" isDark={isDark}
              text={"Methylene blue needs G6PD to work and may cause haemolysis in G6PD deficiency — the formulary advises caution; check G6PD status before administration if time permits\nIf G6PD deficiency confirmed: use exchange transfusion or hyperbaric oxygen\nNeonates are at higher risk for hemolysis — use extreme caution"} />
            <InfoBox color="#1E40AF" title="Clinical Pearls — Methylene Blue" isDark={isDark}
              text={"Indicated for methemoglobin >30% or symptomatic patient\nDapsone, nitrates, and local anesthetics are common causes in children\n1 mg/kg usually sufficient; reserve 2 mg/kg for severe cases\nIf no response, consider underlying NADPH reductase deficiency (rare)"} />
          </>
        );
      }
      case "octreotide": {
        const d = TC.octreotideDose(W);
        return (
          <>
            <ResultBox color="#0891B2">
              <Text style={[sh.resultLabel, { color: "#0891B2" + "BB" }]}>Octreotide — Sulfonylurea Hypoglycaemia</Text>
              <ResultRow label="Dose (1–1.25 mcg/kg SC every 6–12 hrs PRN, max 50 mcg — HL24e)" value={`${d.lowMcg}–${d.highMcg} mcg`} color="#0891B2" large />
              <ResultRow label="Alternative: IV infusion (1 mcg/kg/hr)" value={`${d.infusionMcgHr} mcg/hr`} color="#0891B2" />
              <MaxDoseRow value="Max 50 mcg/dose (HL24e); infusion capped at 50 mcg/hr BY THIS APP (review-literature rate, no HL infusion ceiling) - poison centre" color="#0891B2" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Octreotide" isDark={isDark}
              text={"Correct the hypoglycaemia with IV dextrose FIRST — octreotide then prevents rebound (dextrose alone stimulates more insulin release)\nObserve for 12 hrs after stopping dextrose/octreotide — recurrent hypoglycaemia can be delayed; do not discharge at night\nAdverse effects: hyperglycaemia, nausea, abdominal pain, diarrhoea, bradycardia"} />
          </>
        );
      }
      case "cyproheptadine": {
        const d = TC.cyproheptadineDose(W);
        return (
          <>
            <ResultBox color="#0891B2">
              <Text style={[sh.resultLabel, { color: "#0891B2" + "BB" }]}>Cyproheptadine — Serotonin Syndrome</Text>
              <ResultRow label="Dose (0.25 mg/kg/day PO, divided every 6 hrs, max 12 mg/day)" value={`${d.dayTotal} mg/day`} color="#0891B2" large />
              <ResultRow label="Per dose (every 6 hrs)" value={`${d.perDose} mg`} color="#0891B2" />
              <MaxDoseRow value="12 mg/day" color="#0891B2" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Cyproheptadine" isDark={isDark}
              text={"Oral only — no IV form; tablets may be crushed and given via NG/OG tube\nAdjunct for mild–moderate serotonin syndrome when benzodiazepines, cooling and supportive care are not enough — it does not replace them\nEvidence is WEAK/case-report based, textbook dose - poison centre\nAnticholinergic effects: mydriasis, urinary retention"} />
          </>
        );
      }
      case "levocarnitine": {
        const d = TC.carnitineRegimen(W);
        return (
          <>
            <ResultBox color="#65A30D">
              <Text style={[sh.resultLabel, { color: "#65A30D" + "BB" }]}>L-Carnitine — Valproate Toxicity / Hyperammonaemia</Text>
              <ResultRow label="Loading (100 mg/kg IV over 15–30 min, or slow bolus 2–3 min)" value={`${d.load} mg`} color="#65A30D" large />
              <ResultRow label="Maintenance (50 mg/kg IV every 8 hrs, max 3 g/dose)" value={`${d.maint} mg/dose`} color="#65A30D" />
              <MaxDoseRow value="Maintenance max 3,000 mg/dose; HL load range is 50–100 mg/kg with no stated load cap — confirm large-adolescent load with specialist" color="#65A30D" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — L-Carnitine" isDark={isDark}
              text={"Give early — early IV carnitine is associated with better outcomes in valproate hepatotoxicity/encephalopathy\nContinue until clinical improvement and ammonia falling\nIV preferred — oral bioavailability is only 5–15%\nFormulary daily regimen for deficiency/hyperammonaemia: 50–100 mg/kg/day divided q8–12h, max 3 g/day (see Formulary)\nAdverse effects: nausea, vomiting, diarrhoea, fishy body odour"} />
          </>
        );
      }
      case "dantrolene": {
        const d = TC.dantroleneDose(W);
        return (
          <>
            <ResultBox color="#DC2626">
              <Text style={[sh.resultLabel, { color: "#DC2626" + "BB" }]}>Dantrolene — Malignant Hyperthermia / NMS</Text>
              <ResultRow label="Bolus (1–2.5 mg/kg IV rapid push)" value={`${d.low}–${d.high} mg`} color="#DC2626" large />
              <ResultRow label="Repeat every 5–10 min until symptoms resolve" value="Max cumulative 10 mg/kg (HL24e)" color="#DC2626" />
              <ResultRow label="Post-crisis maintenance (1 mg/kg IV every 6 hrs × 24–48 hrs)" value={`${d.maintenance} mg/dose`} color="#DC2626" />
              <MaxDoseRow value="Max cumulative 10 mg/kg; post-crisis 4–8 mg/kg/day divided (HL24e)" color="#DC2626" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Dantrolene" isDark={isDark}
              text={"Reconstitute each 20 mg vial with 60 mL sterile water — this takes time; prepare several vials at once in a crisis\nMonitor core temperature, muscle rigidity, CPK, ABG and electrolytes\nAlso used as an adjunct in neuroleptic malignant syndrome"} />
          </>
        );
      }
      case "bromocriptine":
        return (
          <>
            <ResultBox color="#EA580C">
              <Text style={[sh.resultLabel, { color: "#EA580C" + "BB" }]}>Bromocriptine — Neuroleptic Malignant Syndrome (Adjunct)</Text>
              <ResultRow label="Dose — NOT shown" value="Adult-derived only; no verified paediatric dose — specialist/poison-centre protocol" color="#EA580C" large />
              <MaxDoseRow value="ADULT-derived fixed dose — paediatric/infant applicability UNVERIFIED; specialist use only, with the NMS protocol" color="#EA580C" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Bromocriptine" isDark={isDark}
              text={"Adjunct only — the main treatment of NMS is stopping the causative drug, supportive care and dantrolene\nWatch for hypotension and nausea"} />
          </>
        );
      case "vitamin-k": {
        const d = TC.vitaminKDose(W);
        return (
          <>
            <ResultBox color="#CA8A04">
              <Text style={[sh.resultLabel, { color: "#CA8A04" + "BB" }]}>Vitamin K (Phytomenadione) — Warfarin Reversal / VKDB</Text>
              <ResultRow label="Warfarin, significant / life-threatening bleeding (HL24e)" value="5–10 mg IV × 1 + FFP/PCC" color="#CA8A04" large />
              <ResultRow label="Warfarin, no significant bleeding" value={d.warfarinLow !== null ? `${d.warfarinLow} mg PO (0.03 mg/kg, INR >4.5–<10 high risk) · ${d.warfarinHigh} mg PO (0.06 mg/kg, INR ≥10)` : "≥40 kg: 1–2.5 mg PO (INR >4.5–<10) · 5–10 mg PO (INR ≥10) — HL24e"} color="#CA8A04" />
              <ResultRow label="Neonatal VKDB (HL24e — the only 0.3 mg/kg figure)" value="Prophylaxis ≤1.5 kg: 0.3–0.5 mg/kg × 1 · >1.5 kg: 1 mg × 1 · Treatment: 1–2 mg/24 hr IM/SC/IV" color="#CA8A04" />
              <MaxDoseRow value="10 mg per dose" color="#CA8A04" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Vitamin K" isDark={isDark}
              text={"Route split (HL24e): PO preferred; IV/IM only if other routes are infeasible or it is an emergency\nIV must be diluted and given slowly — anaphylaxis risk; have epinephrine ready\nVitamin K only partially corrects anticoagulation — use FFP/PCC for acute bleeding"} />
          </>
        );
      }
      case "protamine": {
        return (
          <>
            <ResultBox color="#CA8A04">
              <Text style={[sh.resultLabel, { color: "#CA8A04" + "BB" }]}>Protamine Sulfate — Heparin Reversal</Text>
              <ResultRow label="PRIMARY — heparin-based dose" value="1 mg per ~100 units heparin, scaled by time since heparin" color="#CA8A04" large />
              <ResultRow label="Time scaling (HL24e)" value="<0.5 hr: 100% · 0.5–1 hr: 50–75% · 1–2 hr: 37.5–50% · ≥2 hr: 25–37.5% of the heparin-based dose" color="#CA8A04" />
              <ResultRow label="Worked example" value="5,000 units heparin <30 min ago → 50 mg (max); 5,000 units 3 hr ago → 12.5–18.8 mg" color="#CA8A04" />
              <ResultRow label="Deep SC heparin (HL24e)" value="1–1.5 mg protamine per 100 units heparin (per 100 units — NOT per kg); load 25–50 mg slow IV, rest as infusion" color="#CA8A04" />
              <MaxDoseRow value="Max 50 mg/dose; infusion rate max 5 mg/min (HL24e). Enoxaparin reversal has separate rules — see formulary" color="#CA8A04" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Protamine" isDark={isDark}
              text={"Give slowly — rapid IV causes severe hypotension\nThe longer since the heparin was given, the less protamine is needed"} />
          </>
        );
      }
      case "thiamine":
        return (
          <>
            <ResultBox color="#A16207">
              <Text style={[sh.resultLabel, { color: "#A16207" + "BB" }]}>Thiamine (Vitamin B1) — Adjunct, Before Glucose</Text>
              <ResultRow label="Adult Wernicke regimen (fixed — NOT a paediatric dose)" value="50–100 mg/day" color="#A16207" large />
              <ResultRow label="Child beriberi (HL24e)" value="10–25 mg/day IV/IM or 10–50 mg/day PO" color="#A16207" />
              <ResultRow label="Route" value="IV over 30 min / IM / PO" color="#A16207" />
              <MaxDoseRow value="Give BEFORE carbohydrates in malnourished children" color="#A16207" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Thiamine" isDark={isDark}
              text={"Give BEFORE glucose in Wernicke risk / malnutrition — glucose alone can precipitate acute thiamine deficiency\nIV anaphylaxis risk — dilute and give slowly over 30 min\nAdjunct in toxicology: refeeding risk, chronic alcohol exposure (adolescents), and with ethylene glycol (see Fomepizole entry)"} />
          </>
        );
      case "snake-venom": {
        const d = TC.asvDilution(W);
        return (
          <>
            <ResultBox color="#166534">
              <Text style={[sh.resultLabel, { color: "#166534" + "BB" }]}>Polyvalent Anti-Snake Venom (ASV) — Systemic Envenoming</Text>
              <ResultRow label="Initial dose — NOT weight-based (children = adults)" value="8–10 vials" color="#166534" large />
              <ResultRow label="Severity guide" value="Mild 5 vials · Moderate 5–10 · Severe 10–20 vials" color="#166534" />
              <ResultRow label={`Dilute in ${d.lowMl}–${d.highMl} mL NS or D5W (5–10 mL/kg)`} value="IV infusion over 1 hr" color="#166534" />
              <ResultRow label="Repeat dose (5–10 vials)" value="Blood still incoagulable at 6 hrs, bleeding continues at 1–2 hrs, or neuro/CV signs worsen" color="#166534" />
              <MaxDoseRow value="Same vial dose for children and adults — BUT vial potency/species cover is PRODUCT-specific: WHO SEARO figures assume the regional polyvalent product; confirm your stocked ASV product and local protocol" color="#166534" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — ASV" isDark={isDark}
              text={"Have adrenaline drawn up BEFORE starting — about 20% of patients react (early anaphylaxis or late serum sickness). For a reaction: stop ASV, give IM adrenaline 0.01 mg/kg in children\nDo NOT do a skin/sensitivity test — it does not predict reactions and delays treatment\nGive only for systemic and/or severe local envenoming — not for dry bites\nAntivenom does not replace airway/ventilation support in neurotoxic paralysis\nPakistan: polyvalent ASV is produced by the National Institute of Health, Islamabad; production has been insufficient for national demand and Indian ASV is also imported (WHO scoping review)"} />
          </>
        );
      }
      case "scorpion": {
        const d = TC.scorpionPrazosinDose(W);
        return (
          <>
            <ResultBox color="#166534">
              <Text style={[sh.resultLabel, { color: "#166534" + "BB" }]}>Scorpion Sting — Red Scorpion Envenoming (South Asia)</Text>
              <ResultRow label="Prazosin (30 mcg/kg/dose PO)" value={`${d.mcg} mcg (${d.mg} mg)`} color="#166534" large />
              <ResultRow label="Prazosin schedule (trial regimens)" value="On presentation and at 3 hrs, then 6-hourly while systemic envenoming persists" color="#166534" />
              <ResultRow label="Antivenom (Indian monovalent anti-M. tamulus, where available)" value="30 mL in 100 mL NS IV over 30 min — not age-dependent" color="#166534" />
              <MaxDoseRow value="Antivenom + prazosin together resolved symptoms faster than prazosin alone in trials" color="#166534" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Evidence & Cautions — Scorpion Sting" isDark={isDark}
              text={"The dosing above is from Indian trials of the red scorpion (Mesobuthus/Hottentotta tamulus) and its Indian monovalent antivenom — no Pakistan-specific antivenom product or dose is verified; follow local protocol and poison-centre advice\nDeaths are usually from cardiogenic shock and pulmonary oedema — ICU supportive care is essential\nPrazosin can worsen pulmonary oedema in patients with baseline hypertension"} />
          </>
        );
      }
      case "botulinum": {
        const d = TC.botulinumDose(W);
        return (
          <>
            <ResultBox color="#166534">
              <Text style={[sh.resultLabel, { color: "#166534" + "BB" }]}>Botulinum Antitoxin — Botulism</Text>
              <ResultRow label="BabyBIG — infant botulism <1 yr (50 mg/kg = 1 mL/kg, single IV infusion)" value={`${d.babyBigMg} mg (${d.babyBigMl} mL)`} color="#166534" large />
              <ResultRow label="BabyBIG rate" value="Start 0.5 mL/kg/hr; after 15 min, if tolerated, 1.0 mL/kg/hr max" color="#166534" />
              <ResultRow label="Heptavalent BAT — age ≥1 yr ONLY (one adult vial = 100%)" value={d.batPercent === null ? "No label band below 10 kg — specialist/public-health advice, do not extrapolate" : `${d.batPercent}% of 1 vial at this weight`} color="#166534" />
              <ResultRow label="BAT — infants <1 yr (if BAT is used)" value="10% of 1 vial, regardless of weight" color="#166534" />
              <MaxDoseRow value="AGE GATE: BabyBIG is <1 yr only; BAT percentages are ≥1 yr only and the label table starts at 10 kg. BAT: never more than 1 vial" color="#166534" />
            </ResultBox>
            <WarningBox color="#DC2626" title="Preparation & Admin — Botulinum Antitoxin" isDark={isDark}
              text={"Give as soon as botulism is clinically diagnosed — do not wait for laboratory confirmation; arrange supply via public-health authorities\nBAT: dilute 1:10 in normal saline, slow IV infusion starting 0.01 mL/kg/min\nBAT is an equine product — anaphylaxis risk; have epinephrine ready. Watch for delayed serum sickness (10–21 days)\nBAT contains maltose — it falsely raises readings on GDH-PQQ glucose meters; use glucose-specific testing\nBabyBIG: contraindicated after a severe reaction to human immunoglobulin, and in selective IgA deficiency with anti-IgA antibodies"} />
          </>
        );
      }
      default:
        return null;
    }
  }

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
            <Text style={[sh.headerTitle, { color: textPrimary }]}>Toxicology & Antidotes</Text>
            <Text style={[sh.headerSub, { color: textMuted }]}>{ANTIDOTE_OPTIONS.length} antidotes • Weight-based dosing • Every entry referenced</Text>
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Weight + Selector */}
        <View style={{ paddingHorizontal: 12, paddingTop: 12 }}>
          <InputField label="Weight (kg, max 100)" value={toxWt} onChange={setToxWt} placeholder="e.g. 15" isDark={isDark} />
          {toxDrug === "charcoal" && (
            <InputField label="Age (years) — required for charcoal band" value={toxAgeYears} onChange={setToxAgeYears} placeholder="e.g. 4 or 14" isDark={isDark} />
          )}

          <TouchableOpacity
            onPress={() => setShowDropdown(true)}
            activeOpacity={0.8}
            style={[sh.toxDropdown, { borderColor: isDark ? "#1D5243" : "#E2E8F0", backgroundColor: isDark ? "#041B16" : "#F8FAFC" }]}
          >
            <Text style={[sh.toxDropdownLabel, { color: isDark ? "#83ACA1" : "#64748B" }]}>Select Poison / Antidote</Text>
            <View style={sh.toxDropdownRow}>
              <Text style={[sh.toxDropdownValue, { color: isDark ? "#FFFFFF" : "#0D1B2A" }]}>{toxLabel}</Text>
              <Feather name="chevron-down" size={18} color={isDark ? "#83ACA1" : "#64748B"} />
            </View>
          </TouchableOpacity>

          <Modal visible={showDropdown} transparent animationType="fade" onRequestClose={() => setShowDropdown(false)}>
            <View style={sh.modalOverlay}>
              <View style={[sh.modalCard, { backgroundColor: isDark ? "#0B352B" : "#FFFFFF" }]}>
                <View style={sh.modalHeader}>
                  <Text style={[sh.modalTitle, { color: isDark ? "#C9E8DF" : "#0D1B2A" }]}>Select Poison / Antidote</Text>
                  <TouchableOpacity onPress={() => setShowDropdown(false)} style={sh.modalCloseBtn}>
                    <Feather name="x" size={20} color={isDark ? "#83ACA1" : "#64748B"} />
                  </TouchableOpacity>
                </View>
                <FlatList
                  data={ANTIDOTE_OPTIONS}
                  keyExtractor={(item) => item.key}
                  renderItem={({ item }) => {
                    const selected = toxDrug === item.key;
                    return (
                      <TouchableOpacity
                        onPress={() => { setToxDrug(item.key); setShowDropdown(false); }}
                        style={[sh.modalOption, {
                          backgroundColor: selected ? item.color + "18" : isDark ? "#041B16" : "#F8FAFC",
                          borderLeftColor: selected ? item.color : "transparent",
                          borderLeftWidth: selected ? 3 : 0,
                        }]}
                      >
                        <Text style={[sh.modalOptionText, { color: selected ? item.color : isDark ? "#C9E8DF" : "#0D1B2A" }]}>{item.label}</Text>
                        {selected && <Feather name="check" size={18} color={item.color} />}
                      </TouchableOpacity>
                    );
                  }}
                />
              </View>
            </View>
          </Modal>

          {toxWtN > 0 && (
            <View style={{ flexDirection: "row", justifyContent: "flex-end", marginTop: 6 }}>
              <StarButton
                isFav={isFavGlobal(`tox-${toxDrug}`)}
                onToggle={() =>
                  toggleFavGlobal({
                    id: `tox-${toxDrug}`,
                    type: "antidote",
                    label: toxLabel,
                    color: toxColor,
                  })
                }
              />
            </View>
          )}

          {toxWtInvalid && (
            <WarningBox color="#DC2626" title="Weight is not a valid number — no dose calculated" isDark={isDark}
              text={`Entered weight "${toxWt.trim()}" is not a positive number of kilograms — re-check the entry. No antidote dose is calculated from it.`} />
          )}
          {toxWtTooSmall && (
            <WarningBox color="#DC2626" title="Weight below 0.5 kg — no dose calculated" isDark={isDark}
              text={`Entered weight ${toxWtRaw} kg is below this calculator's 0.5 kg minimum — re-check the weight (kg, not grams). Antidote dosing below 0.5 kg is a specialist/poison-centre decision; a rounded "0 mg" must never be printed as a dose.`} />
          )}
          {toxWtImplausible && (
            <WarningBox color="#DC2626" title="Weight implausible — no dose calculated" isDark={isDark}
              text={`Entered weight ${toxWtRaw} kg is outside the plausible paediatric range (0.5–150 kg) — re-check for a decimal/unit slip. The 100 kg cap does not convert an implausible entry into a dose; no antidote dose is calculated.`} />
          )}
          {toxWtCapped && (
            <WarningBox color="#DC2626" title="Weight capped at 100 kg" isDark={isDark}
              text={`Entered weight ${toxWtRaw} kg exceeds this calculator's 100 kg cap — every dose below is computed at 100 kg. Per-drug caps still apply; confirm large-adolescent dosing with poison centre / local protocol.`} />
          )}
          <View style={{ gap: 10, marginTop: 10 }}>
            {renderAntidote()}
            {toxWtN > 0 && (
              <>
                <RefLine text={selectedOpt.ref} isDark={isDark} />
                {selectedOpt.formularyId && (
                  <TouchableOpacity
                    onPress={() => router.push({ pathname: "/drug/[id]", params: { id: selectedOpt.formularyId! } })}
                    activeOpacity={0.7}
                    style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
                  >
                    <Feather name="book-open" size={13} color={toxColor} />
                    <Text style={{ fontSize: 12, fontFamily: "Inter_600SemiBold", color: toxColor }}>
                      Open the Formulary monograph for this drug
                    </Text>
                    <Feather name="arrow-right" size={13} color={toxColor} />
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>

          {/* Citation footer */}
          <View style={[sh.citationBox, { backgroundColor: isDark ? "#041B16" : "#F8FAFD", borderColor: isDark ? "#1E3A5F" : "#E2E8F0" }]}>
            <Feather name="book-open" size={13} color={textMuted} style={{ marginTop: 1 }} />
            <Text style={{ flex: 1, fontSize: 11, color: textMuted, fontFamily: "Inter_400Regular", lineHeight: 16, fontStyle: "italic" }}>
              Reference: Each antidote above carries its own source line (Formulary — Harriet Lane 24e / Nelson, FDA labels, StatPearls/NCBI, WHO). Weight-based paediatric doses — always confirm against the Formulary monograph and your local protocol.
            </Text>
          </View>
          <ProfessionalFooter />
        </View>
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const sh = StyleSheet.create({
  container: { flex: 1 },
  topHeader: { paddingHorizontal: 16, paddingBottom: 14, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  topHeaderRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  hamburgerBtn: { width: 48, height: 48, borderRadius: 19, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  headerSub: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  inputWrap: { marginBottom: 10 },
  label: { fontSize: 12, fontFamily: "Inter_600SemiBold", marginBottom: 4 },
  inputRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, fontFamily: "Inter_500Medium" },
  unit: { fontSize: 13, fontFamily: "Inter_500Medium" },
  resultBox: { borderWidth: 1.5, borderRadius: 12, padding: 12, gap: 6 },
  resultRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 2 },
  resultLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", flex: 1, lineHeight: 16 },
  resultValue: { fontFamily: "Inter_700Bold", textAlign: "right" },
  infoBox: { borderWidth: 1, borderRadius: 10, padding: 10, gap: 4 },
  infoTitle: { fontSize: 12, fontFamily: "Inter_700Bold" },
  infoText: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  toxDropdown: { borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, marginTop: 4 },
  toxDropdownLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  toxDropdownRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  toxDropdownValue: { fontSize: 15, fontFamily: "Inter_700Bold", flex: 1 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", paddingHorizontal: 20 },
  modalCard: { borderRadius: 16, maxHeight: "70%", paddingVertical: 12 },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: "#E2E8F0" },
  modalTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  modalCloseBtn: { padding: 4 },
  modalOption: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12 },
  modalOptionText: { fontSize: 14, fontFamily: "Inter_500Medium", flex: 1 },
  citationBox: { flexDirection: "row", alignItems: "flex-start", gap: 8, borderWidth: 1, borderRadius: 10, padding: 10, marginTop: 14, marginBottom: 20 },
});
