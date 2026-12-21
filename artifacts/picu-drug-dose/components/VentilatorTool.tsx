/**
 * VentilatorTool.tsx
 * Ventilator & ABG Reference Module
 * Reference: PALICC 2023 · Harriet Lane 24e; mode naming incl. Hamilton C3 (trademark of Hamilton Medical)
 */
import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useTheme } from "@/context/ThemeContext";
import { useWeight, useSyncedWeightText, usePatientChangeReset } from "@/context/WeightContext";
import { enteredImplausibleWarning, inPlausibleRange, isPlausibleWeightKg, strictNumber } from "@/lib/plausibility";
import { ventCrossFieldWarnings } from "@/lib/ventCalc";
import { WaveformGuide } from "@/components/WaveformGuide";

// ─── TYPES ────────────────────────────────────────────────────────────────────
type Pathology = "normal" | "asthma" | "mild-moderate" | "severe";
type VentTab = "calculator" | "modes" | "protocols" | "waveforms";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
// PALICC 2023 / Harriet Lane Vt targets (mL/kg IBW)
const VT_TARGETS: Record<Pathology, { min: number; max: number; label: string; color: string; description: string }> = {
  "normal":         { min: 6,  max: 8,  label: "Normal Lungs", color: "#0D9488", description: "Physiological tidal volume · Standard I:E 1:2 · PEEP 5 cmH₂O" },
  "asthma":         { min: 8,  max: 10, label: "Asthma", color: "#7C3AED", description: "Prolonged expiratory time · Low RR · Avoid dynamic hyperinflation" },
  "mild-moderate":  { min: 6,  max: 8,  label: "Mild / Moderate PARDS", color: "#D97706", description: "Lung-protective ventilation · PALICC 2023 · Pplat < 28 cmH₂O" },
  "severe":         { min: 4,  max: 6,  label: "Severe PARDS",          color: "#DC2626", description: "Ultra-protective LPV · Permissive hypercapnia · SpO₂ 88–92% acceptable" },
};

// ARDSNet Low PEEP / High FiO₂ Table (PALICC 2023 adapted)
const PEEP_FIO2_TABLE = [
  { fio2: "21–30%",  peepLow: 5,  peepHigh: 5  },
  { fio2: "30–40%",  peepLow: 5,  peepHigh: 8  },
  { fio2: "40–50%",  peepLow: 8,  peepHigh: 10 },
  { fio2: "50–60%",  peepLow: 10, peepHigh: 10 },
  { fio2: "60–70%",  peepLow: 10, peepHigh: 14 },
  { fio2: "70–80%",  peepLow: 14, peepHigh: 14 },
  { fio2: "80–90%",  peepLow: 14, peepHigh: 18 },
  { fio2: "90–100%", peepLow: 18, peepHigh: 24 },
];

// I:E ratio options for the timing calculator
const IE_OPTIONS = ["1:1", "1:1.5", "1:2", "1:3", "1:4", "1:5"];

// Extubation readiness — daily screen criteria
const EXTUB_ITEMS = [
  "Underlying disease improving",
  "FiO₂ ≤ 0.4–0.5 with SpO₂ in target",
  "PEEP ≤ 5–8 cmH₂O",
  "pH > 7.25",
  "Adequate cough/gag and manageable secretions",
  "Awake / appropriately responsive — sedation lightened",
  "Haemodynamically stable (no or low-dose inotropes)",
  "No planned procedure needing deep sedation today",
];

// Hamilton C3 Modes Dictionary
const HAMILTON_MODES = [
  {
    name: "APVcmv",
    full: "Adaptive Pressure Ventilation — Controlled Mandatory Ventilation",
    icon: "cpu" as const,
    color: "#0D9488",
    description: "Volume-targeted, pressure-controlled mandatory breaths. Automatically adjusts inspiratory pressure breath-by-breath to deliver the set tidal volume at the lowest possible pressure. Ideal for lung-protective ventilation in PARDS.",
    indication: "PARDS · Post-op · Full ventilatory support needed",
    key_settings: ["Set Vt (mL/kg)", "RR (mandatory)", "PEEP", "FiO₂"],
  },
  {
    name: "APVsimv",
    full: "Adaptive Pressure Ventilation — Synchronized IMV",
    icon: "activity" as const,
    color: "#0D9488",
    description: "Combines APVcmv mandatory breaths with pressure-supported spontaneous breaths. Mandatory breaths are volume-targeted and pressure-limited; spontaneous efforts trigger pressure support above PEEP.",
    indication: "Weaning · Partial support · Transitional ventilation",
    key_settings: ["Set Vt (mandatory breaths)", "RR (mandatory)", "PS level", "PEEP", "FiO₂"],
  },
  {
    name: "PCV+",
    full: "Pressure-Controlled Ventilation",
    icon: "trending-up" as const,
    color: "#7C3AED",
    description: "All breaths are pressure-controlled and mandatory. Delivered volume depends on lung compliance and resistance — monitor Vt carefully. Square wave pressure delivery improves gas distribution.",
    indication: "Neonates · Poor compliance · Full mandatory support",
    key_settings: ["P control (above PEEP)", "RR", "Ti / I:E ratio", "PEEP", "FiO₂"],
  },
  {
    name: "PSIMV+",
    full: "Pressure-Controlled Synchronized IMV",
    icon: "bar-chart-2" as const,
    color: "#6366F1",
    description: "Mandatory breaths are pressure-controlled and synchronized to patient effort; spontaneous breaths above the mandatory rate receive pressure support. Allows gradual reduction of mandatory rate during weaning.",
    indication: "Weaning from full support · Partial support",
    key_settings: ["P control", "RR (mandatory)", "PS level", "Trigger sensitivity", "PEEP", "FiO₂"],
  },
  {
    name: "DuoPAP",
    full: "Duo Positive Airway Pressure",
    icon: "layers" as const,
    color: "#EC4899",
    description: "Biphasic pressure ventilation allowing unrestricted spontaneous breathing at both the high (P high) and low (P low) pressure levels. Maintains lung recruitment while preserving diaphragm activity.",
    indication: "ARDS with preserved respiratory drive · Avoid neuromuscular blockade",
    key_settings: ["P high", "P low", "T high", "T low", "FiO₂"],
  },
  {
    name: "APRV",
    full: "Airway Pressure Release Ventilation",
    icon: "wind" as const,
    color: "#F59E0B",
    description: "Prolonged high-pressure phase (T high: typically 4–6 s) maintains alveolar recruitment, with brief, frequent releases (T low: 0.4–0.8 s) to clear CO₂ while preventing derecruitment. Spontaneous breathing continues throughout.",
    indication: "Refractory hypoxaemia · Severe ARDS · Recruitment strategy",
    key_settings: ["P high (≈ Pplat target)", "P low (= 0)", "T high (4–6 s)", "T low (0.4–0.8 s)", "FiO₂"],
    warning: "Requires preserved respiratory drive. Monitor for auto-PEEP and derecruitment on release.",
  },
  {
    name: "SPONT (PS)",
    full: "Spontaneous / Pressure Support Ventilation",
    icon: "user" as const,
    color: "#16A34A",
    description: "All breaths are patient-triggered and pressure-supported. The patient controls rate, timing, and flow. No backup rate — mandatory minimum respiratory effort required. Reduces work of breathing while supporting patient effort.",
    indication: "Weaning · SBT · Adequate drive confirmed",
    key_settings: ["PS level (cmH₂O above PEEP)", "Trigger sensitivity", "PEEP", "FiO₂"],
    warning: "No backup rate. Ensure adequate respiratory drive before use alone.",
  },
  {
    name: "ASV",
    full: "Adaptive Support Ventilation",
    icon: "zap" as const,
    color: "#EA580C",
    description: "Intelligent closed-loop mode. Automatically adjusts mandatory rate and pressure support level to achieve a clinician-set %MinVol target, minimising work of breathing using the Otis equation. Applies lung-protective rules automatically.",
    indication: "All patients · Post-op · Reduces ventilator-induced injury",
    key_settings: ["%MinVol (typically 100%)", "PEEP", "FiO₂", "Height (for IBW)"],
  },
  {
    name: "NIV / NIV-ST",
    full: "Non-Invasive Ventilation (Spontaneous / Timed)",
    icon: "shield" as const,
    color: "#14B8A6",
    description: "Delivers IPAP (inspiratory positive airway pressure) and EPAP (expiratory = PEEP) via mask. NIV mode is spontaneous-only; NIV-ST adds a timed backup rate. Includes IntelliTrig for automatic leak compensation — essential for paediatric mask interfaces.",
    indication: "Respiratory failure without intubation · Post-extubation support · Bronchiolitis · Asthma",
    key_settings: ["IPAP", "EPAP", "Backup RR (ST only)", "Ti", "FiO₂", "Leak compensation"],
  },
];

// ─── PATHOLOGY PROTOCOLS ──────────────────────────────────────────────────────
const PARDS_PROTOCOL = {
  title: "PARDS — Pediatric Acute Respiratory Distress Syndrome",
  guideline: "PALICC 2023",
  color: "#DC2626",
  icon: "alert-triangle" as const,
  definition: [
    "Acute onset respiratory failure within 7 days of clinical insult",
    "Bilateral infiltrates on CXR (not fully explained by effusions, collapse, or nodules)",
    "Respiratory failure not fully explained by cardiac failure",
    "Oxygenation impairment: OI ≥ 4 or OSI ≥ 5 (on CPAP/NIV ≥ 5 cmH₂O or intubated)",
  ],
  // PALICC-2 (2023), invasively ventilated, assessed >=4 hr after diagnosis:
  // two severity groups only — the old PALICC-1 three-tier split
  // (OSI 5-7.5 / 7.5-12.3 / >=12.3) is NOT PALICC-2.
  severity: [
    { level: "Mild / Moderate", criteria: "OI < 16  |  OSI < 12  (at ≥ 4 hr)", color: "#D97706" },
    { level: "Severe",   criteria: "OI ≥ 16  |  OSI ≥ 12  (at ≥ 4 hr)",  color: "#DC2626" },
  ],
  strategy: [
    { title: "Lung-Protective Ventilation (LPV)", items: [
      "Tidal Volume: 6–8 mL/kg (PALICC-2); use 4–6 mL/kg only if needed to stay below plateau/driving-pressure limits",
      "Plateau Pressure (Pplat): ≤ 28 cmH₂O (PALICC-2; ≤ 32 cmH₂O only with reduced chest-wall compliance)",
      "Driving Pressure (Pplat − PEEP): target ≤ 15 cmH₂O",
      "PEEP: titrate to oxygenation/haemodynamics; PALICC-2 suggests at or above the (adult) ARDSNet low-PEEP/FiO₂ table level — the table itself is an adult table",
      "Peak Inspiratory Pressure (PIP): target < 28–30 cmH₂O",
      "Preferred modes: APVcmv · PCV+ with Vt monitoring",
    ]},
    { title: "Oxygenation Targets", items: [
      "SpO₂ 92–97% (mild-moderate PARDS, PALICC-2)",
      "Severe PARDS: SpO₂ < 92% may be accepted after PEEP is optimised; avoid SpO₂ < 88% and > 97% (PALICC-2)",
      "Avoid FiO₂ > 0.60 if achievable — optimise PEEP first",
    ]},
    { title: "Permissive Hypercapnia", items: [
      "pH ≥ 7.20 during permissive hypercapnia (PALICC-2 floor — 7.15 is below it, not an accepted target)",
      "PaCO₂ up to 50–70 mmHg tolerated if pH maintained",
      "Contraindicated: raised ICP, pulmonary hypertension, cardiac dysfunction",
    ]},
    { title: "Adjunct Therapies (Severe PARDS)", items: [
      "Prone positioning: consider if OI ≥ 16 unresponsive to conventional LPV",
      "Neuromuscular blockade (NMB): first 48h if severe, patient-ventilator dyssynchrony",
      "High-frequency oscillatory ventilation (HFOV): salvage if conventional LPV fails",
      "iNO: consider if severe pulmonary hypertension component",
      "Surfactant: not routinely recommended (insufficient evidence in PARDS)",
    ]},
    { title: "Fluid Management", items: [
      "Conservative fluid strategy after initial resuscitation",
      "Target neutral-to-negative fluid balance once haemodynamically stable",
      "Monitor for fluid overload — associated with worse outcomes",
    ]},
  ],
};

const ASTHMA_PROTOCOL = {
  title: "Status Asthmaticus — Ventilator Strategy",
  guideline: "Harriet Lane 24e",
  color: "#7C3AED",
  icon: "wind" as const,
  strategy: [
    { title: "Goals of Mechanical Ventilation", items: [
      "Buy time for bronchodilators to work — ventilator support is temporising",
      "Avoid dynamic hyperinflation (auto-PEEP / breath stacking)",
      "Permissive hypercapnia accepted — avoid barotrauma",
      "Low respiratory rate (10–14/min) to allow full exhalation",
    ]},
    { title: "Recommended Settings (Harriet Lane)", items: [
      "Mode: Volume control (e.g., APVcmv) for consistent Vt delivery",
      "Tidal Volume: 8–10 mL/kg — normal lung targets (not ARDS)",
      "Respiratory Rate: 10–14/min (low) — prioritise expiratory time",
      "I:E Ratio: 1:3 to 1:4 (prolonged expiratory phase) — critical",
      "PEEP: LOW (3–5 cmH₂O) or even 0 — avoid worsening air trapping",
      "Peak Flow: high (to shorten Ti and lengthen Te)",
      "FiO₂: titrate to SpO₂ ≥ 92%",
    ]},
    { title: "Target Blood Gas Limits", items: [
      "pH: permissive hypercapnia — accept pH ≥ 7.20",
      "PaCO₂: may rise to 60–80 mmHg — tolerate if pH maintained",
      "Avoid aggressive hyperventilation — worsens dynamic hyperinflation",
    ]},
    { title: "Monitor for Complications", items: [
      "Auto-PEEP / breath stacking: disconnect briefly and observe recoil",
      "Pneumothorax: asymmetric breath sounds, sudden desaturation, ↑ PIP",
      "Haemodynamic compromise: auto-PEEP ↓ venous return → hypotension",
      "Circuit obstruction: mucus plugging, kinked ETT — check peak pressure trend",
    ]},
    { title: "Sedation Strategy", items: [
      "Ketamine infusion: bronchodilator + dissociative anaesthetic — first choice",
      "Ketamine bolus: 1–2 mg/kg IV for induction / procedural use",
      "Propofol infusion: bronchodilator properties (caution: PRIS in paediatrics)",
      "Avoid histamine-releasing agents (morphine) — may worsen bronchospasm",
      "Deep sedation + NMB initially — reduce dyssynchrony and barotrauma risk",
    ]},
    { title: "Concurrent Pharmacotherapy", items: [
      "Continuous salbutamol nebulisation (via ventilator circuit adaptor)",
      "Ipratropium bromide: 250–500 mcg q4–6h via circuit adaptor",
      "IV salbutamol infusion: 0.5–2 mcg/kg/min, max 20 mcg/min (NHS paediatric asthma protocols differ in starting rate — e.g. CATS 1, Evelina 0.5–1 mcg/kg/min; follow the named local protocol, see Infusions card)",
      "IV magnesium sulphate: 25–50 mg/kg over 20 min (max 2 g) — if not already given",
      "IV methylprednisolone: 1–2 mg/kg/dose q6–12h",
      "Heliox (70:30 He:O₂): improves gas flow in turbulent airways — adjunct",
    ]},
  ],
};

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
// ── Hoisted sub-components (module level — do NOT move back inside) ──────────
// InputRow renders the actual TextInputs. When these lived inside
// VentilatorTool, every render created new component types, so React
// remounted every input on each keystroke and the keyboard dismissed after
// a single press. Colours derive from isDark with the same values the screen
// itself uses.
function ventColors(isDark: boolean) {
  return {
    border: isDark ? "#1D5243" : "#E2E8F0",
    tp: isDark ? "#C9E8DF" : "#0D1B2A",
    tm: isDark ? "#83ACA1" : "#8A9BB0",
    inputBg: isDark ? "#041B16" : "#F8FAFC",
    card: isDark ? "#0B352B" : "#FFFFFF",
  };
}

function InputRow({ isDark, label, value, onChange, unit, placeholder }: {
  isDark: boolean;
  label: string; value: string; onChange: (v: string) => void;
  unit?: string; placeholder?: string;
}) {
  const { tm, tp, inputBg, border } = ventColors(isDark);
  return (
    <View style={s.inputRow}>
      <Text style={[s.inputLabel, { color: tm }]}>{label}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <TextInput
          style={[s.input, { color: tp, backgroundColor: inputBg, borderColor: border }]}
          value={value} onChangeText={onChange}
          keyboardType="decimal-pad"
          placeholder={placeholder ?? "—"}
          placeholderTextColor={tm}
        />
        {unit ? <Text style={{ fontSize: 12, color: tm, minWidth: 52 }}>{unit}</Text> : null}
      </View>
    </View>
  );
}

function PressureCheck({ isDark, label, value, ok, target: tgt }: {
  isDark: boolean;
  label: string; value: string | null; ok: boolean | null; target: string;
}) {
  const { tm } = ventColors(isDark);
  const color = ok === null ? tm : ok ? "#16A34A" : "#DC2626";
  return (
    <View style={[s.pressureRow, { borderColor: color + "40" }]}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 11, color: tm, fontWeight: "600" }}>{label}</Text>
        <Text style={{ fontSize: 10, color: tm, marginTop: 1 }}>Target: {tgt}</Text>
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <Text style={{ fontSize: 18, fontWeight: "800", color }}>{value ?? "—"}</Text>
        {ok !== null && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}>
            <Feather name={ok ? "check-circle" : "alert-circle"} size={11} color={color} />
            <Text style={{ fontSize: 10, color, fontWeight: "700" }}>{ok ? "OK" : "EXCEED"}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

function ProtocolSection({ isDark, title, items, color, open, onToggle }: {
  isDark: boolean; title: string; items: string[]; color: string;
  open: boolean; onToggle: () => void;
}) {
  const { tp, card } = ventColors(isDark);
  return (
    <View style={{ borderRadius: 10, overflow: "hidden", borderWidth: 1, borderColor: isDark ? "#1D5243" : "#E2E8F0" }}>
      <TouchableOpacity
        onPress={onToggle}
        style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 12,
          backgroundColor: open ? color + "10" : (isDark ? "#041B16" : "#F8FAFC") }}
        activeOpacity={0.8}
      >
        <Feather name={open ? "chevron-up" : "chevron-down"} size={16} color={color} />
        <Text style={{ flex: 1, fontSize: 13, fontWeight: "700", color: open ? color : tp }}>{title}</Text>
      </TouchableOpacity>
      {open && (
        <View style={{ padding: 12, gap: 6, backgroundColor: card }}>
          {items.map((item, i) => (
            <View key={i} style={{ flexDirection: "row", gap: 8, alignItems: "flex-start" }}>
              <Text style={{ fontSize: 14, color, marginTop: -2 }}>•</Text>
              <Text style={{ fontSize: 12, color: tp, flex: 1, lineHeight: 18 }}>{item}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export function VentilatorTool({ initialTab }: { initialTab?: VentTab } = {}) {
  const { isDark } = useTheme();
  const { weight: ctxWeight, weightConfirmed: ctxWeightConfirmed } = useWeight();

  // Theme colours
  const bg    = isDark ? "#06231D" : "#F0F4F8";
  const card  = isDark ? "#0B352B" : "#FFFFFF";
  const border = isDark ? "#1D5243" : "#E2E8F0";
  const tp    = isDark ? "#C9E8DF" : "#0D1B2A";
  const tm    = isDark ? "#83ACA1" : "#8A9BB0";
  const inputBg = isDark ? "#041B16" : "#F8FAFC";

  // Tab navigation
  const [activeTab, setActiveTab] = useState<VentTab>(initialTab ?? "calculator");

  // ── Calculator state ──────────────────────────────────────────────────────
  const [weight, setWeight] = useState(ctxWeightConfirmed ? ctxWeight.toString() : "");
  useSyncedWeightText(setWeight);
  const [pathology, setPathology] = useState<Pathology | null>(null); // M4: never assume a pathology
  const [pip, setPip]       = useState("");
  const [pplat, setPplat]   = useState("");
  const [peep, setPeep]     = useState("");
  const [rr, setRr]         = useState("");
  const [fio2, setFio2]     = useState("");
  const [vtMeas, setVtMeas] = useState("");
  const [mapP, setMapP]     = useState("");
  const [pao2, setPao2]     = useState("");
  const [spo2, setSpo2]     = useState("");
  const [autoPeep, setAutoPeep] = useState("");
  const [ieRatio, setIeRatio]   = useState("1:2");
  const [extub, setExtub]   = useState<boolean[]>(() => EXTUB_ITEMS.map(() => false));
  const [hfovWt, setHfovWt] = useState(ctxWeightConfirmed ? ctxWeight.toString() : "");
  useSyncedWeightText(setHfovWt); // M4: HFOV weight is the same patient, synced — not a second unbound field
  usePatientChangeReset(() => {
    setPathology(null); setPip(""); setPplat(""); setPeep(""); setRr(""); setFio2("");
    setVtMeas(""); setMapP(""); setPao2(""); setSpo2(""); setAutoPeep("");
    setExtub(EXTUB_ITEMS.map(() => false));
  });
  const [expandedMode, setExpandedMode] = useState<string | null>(null);
  const [expandedSection, setExpandedSection] = useState<string | null>("definition");

  const wtRaw   = strictNumber(weight);
  const wt      = isPlausibleWeightKg(wtRaw) ? wtRaw : 0; // implausible never computes
  // Strict parse + plausibility on every field (M4): "10abc"/"1e2"
  // never compute; PEEP 100 never prints green "meets minimum".
  const gated = (raw: string, lo: number, hi: number) => {
    const v = strictNumber(raw);
    return inPlausibleRange(v, lo, hi) ? v : 0;
  };
  const pipNum  = gated(pip, 0, 80);
  const pplatNum = gated(pplat, 0, 80);
  const peepNum = gated(peep, 0, 30);
  const rrNum   = gated(rr, 0, 100);
  // FiO2 fraction guard (M4): 0.5 in the % field means 50%, converted
  // and labelled — never OI ~0 green "Below PARDS".
  const fio2Raw = strictNumber(fio2);
  const fio2IsFraction = fio2Raw > 0 && fio2Raw <= 1;
  const fio2Num = inPlausibleRange(fio2IsFraction ? fio2Raw * 100 : fio2Raw, 21, 100)
    ? (fio2IsFraction ? fio2Raw * 100 : fio2Raw) : 0;
  const ventWarnings = [
    enteredImplausibleWarning("PIP", pip, 0, 80, " cmH₂O"),
    enteredImplausibleWarning("Pplat", pplat, 0, 80, " cmH₂O"),
    enteredImplausibleWarning("PEEP", peep, 0, 30, " cmH₂O"),
    enteredImplausibleWarning("Respiratory rate", rr, 0, 100, " /min"),
    fio2.trim() !== "" && !fio2IsFraction ? enteredImplausibleWarning("FiO₂", fio2, 21, 100, "% (or fraction 0.21–1.0)") : null,
    enteredImplausibleWarning("Measured Vt", vtMeas, 5, 1500, " mL"),
    enteredImplausibleWarning("Mean airway pressure", mapP, 0, 60, " cmH₂O"),
    enteredImplausibleWarning("PaO₂", pao2, 10, 700, " mmHg"),
    enteredImplausibleWarning("SpO₂", spo2, 50, 100, "%"),
    enteredImplausibleWarning("Auto-PEEP", autoPeep, 0, 30, " cmH₂O"),
  ].filter((x): x is string => x !== null);

  const target = pathology ? VT_TARGETS[pathology] : null;

  // Tidal volume targets — only for a SELECTED pathology
  const vtMin   = wt > 0 && target ? +(wt * target.min).toFixed(0) : null;
  const vtMax   = wt > 0 && target ? +(wt * target.max).toFixed(0) : null;
  const vtMid   = vtMin !== null && vtMax !== null ? Math.round((vtMin + vtMax) / 2) : null;

  // Lung mechanics & oxygenation inputs
  const vtMeasNum   = gated(vtMeas, 5, 1500);
  const mapNum      = gated(mapP, 0, 60);
  const pao2Num     = gated(pao2, 10, 700);
  const spo2Num     = gated(spo2, 50, 100);
  const autoPeepNum = gated(autoPeep, 0, 30);
  const peepSet     = peep.trim() !== "";
  const totalPeep   = peepSet ? +(peepNum + autoPeepNum).toFixed(1) : null;

  // Minute ventilation — measured Vt when available, else target midpoint (estimate)
  const mvVt = vtMeasNum > 0 ? vtMeasNum : vtMid;
  const mv = mvVt !== null && rrNum > 0 ? +((rrNum * mvVt) / 1000).toFixed(2) : null;

  // Pressure checks — driving pressure uses TOTAL PEEP (set PEEP + auto-PEEP)
  const drivingPressure = pplatNum > 0 && totalPeep !== null ? +(pplatNum - totalPeep).toFixed(1) : null;
  const pplatOk  = pplatNum > 0 ? pplatNum < 28 : null;
  const dpOk     = drivingPressure !== null ? drivingPressure > 0 && drivingPressure <= 15 : null;
  const pipOk    = pipNum > 0 ? pipNum < 30 : null;
  const peepOk   = peep.trim() !== "" ? peepNum >= 5 : null; // entered PEEP 0 flags, never silent (M4)

  // Static & dynamic compliance (need measured Vt and pressures above total PEEP)
  const staticComp  = vtMeasNum > 0 && pplatNum > 0 && totalPeep !== null && pplatNum > totalPeep
    ? +(vtMeasNum / (pplatNum - totalPeep)).toFixed(1) : null;
  const dynamicComp = vtMeasNum > 0 && pipNum > 0 && totalPeep !== null && pipNum > totalPeep
    ? +(vtMeasNum / (pipNum - totalPeep)).toFixed(1) : null;
  const staticCompKg = staticComp !== null && wt > 0 ? +(staticComp / wt).toFixed(2) : null;

  // Oxygenation indices — OI = (MAP × FiO₂ × 100) / PaO₂ · OSI = (MAP × FiO₂ × 100) / SpO₂ (FiO₂ as fraction)
  const oi  = mapNum > 0 && pao2Num > 0 && fio2Num > 0
    ? +((mapNum * (fio2Num / 100) * 100) / pao2Num).toFixed(1) : null;
  const osi = mapNum > 0 && spo2Num > 0 && spo2Num <= 97 && fio2Num > 0
    ? +((mapNum * (fio2Num / 100) * 100) / spo2Num).toFixed(1) : null;
  const crossWarnings = ventCrossFieldWarnings({
    weightKg: wt || undefined, vtMl: vtMeasNum || undefined,
    peep: peep.trim() !== "" ? peepNum : undefined,
    map: mapNum || undefined, fio2Fraction: fio2Num ? fio2Num / 100 : undefined,
    pao2: pao2Num || undefined,
    ppeak: pipNum > 0 ? pipNum : undefined,
    pplat: pplatNum > 0 ? pplatNum : undefined,
    totalPeep: totalPeep !== null ? totalPeep : undefined,
  });
  const pfImpossible = crossWarnings.some((m) => m.startsWith("P/F") || m.startsWith("PaO₂"));
  // Any cross-field impossibility withholds OI/OSI bands (M4):
  // MAP<PEEP must not print green "Below PARDS".
  const crossWithheld = crossWarnings.length > 0;
  const oiBand = oi === null || crossWithheld ? null
    : oi < 4  ? { label: "Below PARDS range (OI < 4)", color: "#16A34A" }
    : oi < 16 ? { label: "Mild/moderate PARDS range (OI < 16, PALICC-2 at ≥ 4 hr)", color: "#D97706" }
    :           { label: "Severe PARDS range (OI ≥ 16, PALICC-2 at ≥ 4 hr)", color: "#DC2626" };
  const osiBand = osi === null || crossWithheld ? null
    : osi < 5    ? { label: "Below PARDS range (OSI < 5)", color: "#16A34A" }
    : osi < 12   ? { label: "Mild/moderate PARDS range (OSI < 12, PALICC-2 at ≥ 4 hr)", color: "#D97706" }
    :              { label: "Severe PARDS range (OSI ≥ 12, PALICC-2 at ≥ 4 hr)", color: "#DC2626" };

  // I:E timing — cycle = 60/RR, split by the selected ratio
  const [ieI, ieE] = ieRatio.split(":").map((x) => strictNumber(x) || 0);
  const cycleT = rrNum > 0 ? 60 / rrNum : null;
  const ti = cycleT !== null && ieI + ieE > 0 ? +(cycleT * (ieI / (ieI + ieE))).toFixed(2) : null;
  const te = cycleT !== null && ti !== null ? +(cycleT - ti).toFixed(2) : null;

  // HFOV starting points (SensorMedics 3100A bands — see reference file)
  const hfovWtNum = gated(hfovWt, 0.3, 150); // 1000 kg never bands as "older child" (M4)
  const hfovFreq = hfovWtNum <= 0 ? null
    : hfovWtNum < 2  ? "15 Hz — preterm neonate"
    : hfovWtNum <= 5 ? "12 Hz — term neonate"
    : hfovWtNum <= 20 ? "10 Hz — infant / child"
    : "8 Hz — older child";
  const hfovPower = hfovWtNum <= 0 ? null
    : hfovWtNum < 2   ? "2–2.5"
    : hfovWtNum <= 2.5 ? "3"
    : hfovWtNum <= 4  ? "4"
    : hfovWtNum <= 5  ? "5"
    : hfovWtNum <= 10 ? "6"
    : hfovWtNum <= 20 ? "6–7 (no explicit band — titrate to chest wiggle)"
    : "7";
  const hfovMapStart = hfovWtNum <= 0 ? null
    : hfovWtNum <= 5 ? "8–10 cmH₂O (neonate, direct start)"
    : "15–20 cmH₂O (infant/child, direct start)";

  // PEEP-FiO₂ suggestion (severe = high-PEEP column, mild-moderate = low-PEEP column)
  const peepSuggestion = (() => {
    if ((pathology !== "severe" && pathology !== "mild-moderate") || fio2Num <= 0) return null;
    const row = PEEP_FIO2_TABLE.find((r, i) => {
      if (i === 0) return fio2Num <= 30;
      const prevMax = [30, 40, 50, 60, 70, 80, 90][i - 1];
      const curMax  = [30, 40, 50, 60, 70, 80, 90, 100][i];
      return fio2Num > prevMax && fio2Num <= curMax;
    }) ?? PEEP_FIO2_TABLE[PEEP_FIO2_TABLE.length - 1];
    return row;
  })();

  // ── Helpers ───────────────────────────────────────────────────────────────
  function statusBadge(ok: boolean | null, good: string, warn: string, bad: string) {
    if (ok === null) return { text: "—", color: tm };
    if (ok) return { text: good, color: "#16A34A" };
    return { text: bad, color: "#DC2626" };
  }

  // InputRow / PressureCheck / ProtocolSection are hoisted to module level
  // (above VentilatorTool). Defining them here gave them a new component
  // identity on every render, remounting every TextInput per keystroke and
  // dismissing the on-screen keyboard.

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: Calculator Tab
  // ─────────────────────────────────────────────────────────────────────────
  function renderCalculator() {
    return (
      <View style={{ gap: 14 }}>

        {/* Pathology Selector */}
        <View style={[s.card, { backgroundColor: card, borderColor: border }]}>
          <View style={s.cardHeader}>
            <View style={[s.iconBadge, { backgroundColor: (target?.color ?? "#2563EB") + "1A" }]}>
              <Feather name="sliders" size={16} color={target?.color ?? "#2563EB"} />
            </View>
            <Text style={[s.cardTitle, { color: tp }]}>Pathology / Ventilation Strategy</Text>
          </View>
          <View style={{ gap: 8, marginTop: 10 }}>
            {(["normal", "asthma", "mild-moderate", "severe"] as Pathology[]).map((p) => {
              const t = VT_TARGETS[p];
              const sel = pathology === p;
              return (
                <TouchableOpacity
                  key={p} onPress={() => { setPathology(p); setIeRatio(p === "asthma" ? "1:3" : "1:2"); }}
                  style={[s.pathBtn, {
                    borderColor: sel ? t.color : border,
                    backgroundColor: sel ? t.color + "14" : isDark ? "#041B16" : "#F8FAFC",
                  }]}
                  activeOpacity={0.75}
                >
                  <View style={[s.pathDot, { backgroundColor: sel ? t.color : (isDark ? "#1D5243" : "#CBD5E1") }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: "700", color: sel ? t.color : tp }}>{t.label}</Text>
                    <Text style={{ fontSize: 11, color: tm, marginTop: 2 }}>Vt {t.min}–{t.max} mL/kg · {t.description.split(" · ")[0]}</Text>
                  </View>
                  {sel && <Feather name="check-circle" size={16} color={t.color} />}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Patient Weight */}
        <View style={[s.card, { backgroundColor: card, borderColor: border }]}>
          <View style={s.cardHeader}>
            <View style={[s.iconBadge, { backgroundColor: "#0D948815" }]}>
              <Feather name="user" size={16} color="#0D9488" />
            </View>
            <Text style={[s.cardTitle, { color: tp }]}>Patient Weight</Text>
          </View>
          <View style={{ marginTop: 10 }}>
            <InputRow isDark={isDark} label="Weight (IBW preferred)" value={weight} onChange={setWeight} unit="kg" placeholder="kg" />
            {ctxWeightConfirmed && (
              <TouchableOpacity onPress={() => setWeight(ctxWeight.toString())}
                style={{ marginTop: 6, flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Feather name="link" size={12} color="#0D9488" />
                <Text style={{ fontSize: 12, color: "#0D9488", fontWeight: "600" }}>
                  Use global weight: {ctxWeight} kg
                </Text>
              </TouchableOpacity>
            )}
            <View style={[s.infoBanner, { backgroundColor: "#0D948810", borderColor: "#0D948830", marginTop: 10 }]}>
              <Feather name="info" size={13} color="#0D9488" />
              <Text style={{ fontSize: 11, color: isDark ? "#83ACA1" : "#475569", flex: 1, lineHeight: 16 }}>
                Use Ideal Body Weight (IBW) for tidal volume calculation, especially in obese patients.
                IBW estimation: Boys: 50 + 2.3 × (height in cm − 152.4) / 2.54 · Girls: 45.5 + 2.3 × (height in cm − 152.4) / 2.54
              </Text>
            </View>
          </View>
        </View>

        {[...ventWarnings, ...crossWarnings].map((msg) => (
          <Text key={msg} style={{ color: "#DC2626", fontWeight: "700", fontSize: 12 }}>⚠ {msg}</Text>
        ))}
        {wt > 0 && !pathology && (
          <Text style={{ color: "#D97706", fontWeight: "700", fontSize: 13 }}>
            Select the pathology / ventilation strategy above — no tidal-volume target is assumed for this patient.
          </Text>
        )}

        {/* Tidal Volume Calculator */}
        {wt > 0 && target && (
          <View style={[s.card, { backgroundColor: card, borderColor: target.color + "50", borderWidth: 2 }]}>
            <View style={s.cardHeader}>
              <View style={[s.iconBadge, { backgroundColor: target.color + "1A" }]}>
                <Feather name="wind" size={16} color={target.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.cardTitle, { color: tp }]}>Tidal Volume Targets</Text>
                <Text style={{ fontSize: 11, color: target.color, fontWeight: "700", marginTop: 2 }}>
                  {target.label} · PALICC 2023 / Harriet Lane
                </Text>
              </View>
            </View>

            <View style={{ marginTop: 12, gap: 10 }}>
              {/* Vt Range */}
              <View style={[s.vtBox, { backgroundColor: target.color + "12", borderColor: target.color + "40" }]}>
                <Text style={{ fontSize: 12, color: target.color + "CC", fontWeight: "700", marginBottom: 6 }}>
                  TIDAL VOLUME RANGE
                </Text>
                <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
                  <View style={{ alignItems: "center" }}>
                    <Text style={{ fontSize: 11, color: tm }}>Minimum</Text>
                    <Text style={{ fontSize: 28, fontWeight: "900", color: target.color }}>{vtMin}</Text>
                    <Text style={{ fontSize: 11, color: tm }}>mL</Text>
                  </View>
                  <Text style={{ fontSize: 24, color: tm, marginBottom: 8 }}>–</Text>
                  <View style={{ alignItems: "center" }}>
                    <Text style={{ fontSize: 11, color: tm }}>Maximum</Text>
                    <Text style={{ fontSize: 28, fontWeight: "900", color: target.color }}>{vtMax}</Text>
                    <Text style={{ fontSize: 11, color: tm }}>mL</Text>
                  </View>
                  <View style={{ flex: 1, alignItems: "flex-end" }}>
                    <Text style={{ fontSize: 11, color: tm }}>Start</Text>
                    <Text style={{ fontSize: 22, fontWeight: "800", color: tp }}>{vtMid}</Text>
                    <Text style={{ fontSize: 11, color: tm }}>mL</Text>
                  </View>
                </View>
                <Text style={{ fontSize: 11, color: tm, marginTop: 8 }}>
                  {target.min}–{target.max} mL/kg × {wt} kg · STRICT LIMIT: 4–10 mL/kg absolute
                </Text>
              </View>

              {/* Minute Ventilation */}
              {rrNum > 0 && mv !== null && (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 10,
                  borderRadius: 10, backgroundColor: isDark ? "#041B16" : "#F0F9FF",
                  borderWidth: 1, borderColor: "#0D948830" }}>
                  <Feather name="activity" size={16} color="#0D9488" />
                  <View>
                    <Text style={{ fontSize: 11, color: tm }}>{vtMeasNum > 0 ? "Minute Ventilation (measured Vt)" : "Estimated Minute Ventilation (using midpoint Vt)"}</Text>
                    <Text style={{ fontSize: 18, fontWeight: "800", color: "#0D9488" }}>
                      {mv} L/min
                    </Text>
                    <Text style={{ fontSize: 11, color: tm }}>{rrNum} breaths/min × {mvVt} mL</Text>
                  </View>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Respiratory Rate & I:E */}
        <View style={[s.card, { backgroundColor: card, borderColor: border }]}>
          <View style={s.cardHeader}>
            <View style={[s.iconBadge, { backgroundColor: "#16A34A15" }]}>
              <Feather name="clock" size={16} color="#16A34A" />
            </View>
            <Text style={[s.cardTitle, { color: tp }]}>Respiratory Rate & I:E Ratio</Text>
          </View>
          <View style={{ marginTop: 10, gap: 8 }}>
            <InputRow isDark={isDark} label="Respiratory Rate" value={rr} onChange={setRr} unit="breaths/min" placeholder="e.g. 20" />

            {/* I:E selector */}
            <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
              <Text style={{ fontSize: 12, color: tm, fontWeight: "600", marginRight: 2 }}>I:E Ratio</Text>
              {IE_OPTIONS.map((opt) => {
                const sel = ieRatio === opt;
                return (
                  <TouchableOpacity key={opt} onPress={() => setIeRatio(opt)} activeOpacity={0.75}
                    style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, borderWidth: 1.5,
                      borderColor: sel ? "#16A34A" : border, backgroundColor: sel ? "#16A34A18" : "transparent" }}>
                    <Text style={{ fontSize: 12, fontWeight: sel ? "800" : "600", color: sel ? "#16A34A" : tm }}>{opt}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Ti / Te from RR + I:E */}
            {ti !== null && te !== null && (
              <View style={[s.infoBanner, { backgroundColor: "#16A34A10", borderColor: "#16A34A30" }]}>
                <Feather name="clock" size={13} color="#16A34A" />
                <Text style={{ fontSize: 12, color: isDark ? "#83ACA1" : "#475569", flex: 1, fontWeight: "600" }}>
                  Ti {ti} s · Te {te} s — full cycle {cycleT?.toFixed(2)} s at RR {rrNum}/min (I:E {ieRatio})
                </Text>
              </View>
            )}

            {/* Age-based RR guidance */}
            <View style={[s.infoBanner, { backgroundColor: "#16A34A10", borderColor: "#16A34A30" }]}>
              <Feather name="info" size={13} color="#16A34A" />
              <Text style={{ fontSize: 11, color: isDark ? "#83ACA1" : "#475569", flex: 1, lineHeight: 16 }}>
                Age-based RR guide: Neonate 40–60 · Infant 30–40 · 1–5 yr 20–30 · 6–11 yr 18–24 · ≥12 yr 12–20
              </Text>
            </View>

            {/* I:E guidance */}
            <View style={[s.infoBanner, {
              backgroundColor: pathology === "asthma" ? "#7C3AED10" : "#0D948810",
              borderColor: pathology === "asthma" ? "#7C3AED30" : "#0D948830",
            }]}>
              <Feather name="sliders" size={13} color={pathology === "asthma" ? "#7C3AED" : "#0D9488"} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: "700", color: pathology === "asthma" ? "#7C3AED" : "#0D9488", marginBottom: 2 }}>
                  {pathology === "asthma" ? "Asthma I:E Target: 1:3 to 1:4 (prolonged expiration)"
                    : pathology === "normal" ? "Normal Lungs I:E: 1:2 (standard)"
                    : "Standard I:E: 1:2"}
                </Text>
                <Text style={{ fontSize: 11, color: isDark ? "#83ACA1" : "#475569", lineHeight: 16 }}>
                  {pathology === "asthma"
                    ? "Critical in asthma: prolonged expiratory time prevents auto-PEEP and dynamic hyperinflation. Keep RR low (10–14/min) to allow full exhalation. Low PEEP (3–5 cmH₂O) or even 0."
                    : pathology === "normal"
                    ? "Standard timing for normal lungs. Adjust Ti to optimise gas distribution."
                    : "Adjust Ti to optimise gas distribution. In PARDS, avoid auto-PEEP."}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* FiO₂ & PEEP */}
        <View style={[s.card, { backgroundColor: card, borderColor: border }]}>
          <View style={s.cardHeader}>
            <View style={[s.iconBadge, { backgroundColor: "#D9770615" }]}>
              <Feather name="droplet" size={16} color="#D97706" />
            </View>
            <Text style={[s.cardTitle, { color: tp }]}>FiO₂ & PEEP</Text>
          </View>
          <View style={{ marginTop: 10, gap: 8 }}>
            <InputRow isDark={isDark} label="FiO₂" value={fio2} onChange={setFio2} unit="%" placeholder="e.g. 40" />
            {fio2IsFraction && (
              <Text style={{ color: "#D97706", fontWeight: "700", fontSize: 12 }}>
                FiO₂ entered as fraction {fio2} = {fio2Num}% — used as {fio2Num}%.
              </Text>
            )}
            <InputRow isDark={isDark} label="PEEP" value={peep} onChange={setPeep} unit="cmH₂O" placeholder="e.g. 8" />

            {/* PEEP check — PARDS strategies only (in asthma, low PEEP is intended) */}
            {(pathology === "mild-moderate" || pathology === "severe") && peep.trim() !== "" && (
              <View style={[s.infoBanner, {
                backgroundColor: peepOk === false ? "#DC262610" : "#16A34A10",
                borderColor: peepOk === false ? "#DC262630" : "#16A34A30",
              }]}>
                <Feather name={peepOk === false ? "alert-triangle" : "check-circle"} size={13}
                  color={peepOk === false ? "#DC2626" : "#16A34A"} />
                <Text style={{ fontSize: 12, color: peepOk === false ? "#DC2626" : "#16A34A", flex: 1, fontWeight: "600" }}>
                  {peepOk === false
                    ? "PEEP < 5 cmH₂O — minimum 5 cmH₂O required for ARDS diagnosis (PALICC 2023)"
                    : `PEEP ${peepNum} cmH₂O — meets minimum threshold (≥ 5 cmH₂O)`}
                </Text>
              </View>
            )}
            {pathology === "asthma" && peepNum > 0 && (
              <View style={[s.infoBanner, { backgroundColor: "#7C3AED10", borderColor: "#7C3AED30" }]}>
                <Feather name="info" size={13} color="#7C3AED" />
                <Text style={{ fontSize: 12, color: "#7C3AED", flex: 1, fontWeight: "600" }}>
                  Low PEEP is intended in asthma (3–5 cmH₂O) — higher PEEP can worsen air trapping.
                </Text>
              </View>
            )}

            {/* PEEP-FiO₂ table — severe uses the high-PEEP side, mild-moderate the low-PEEP column */}
            {(pathology === "severe" || pathology === "mild-moderate") && (() => {
              const tc = pathology === "severe" ? "#DC2626" : "#D97706";
              return (
              <View style={{ marginTop: 4 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 }}>
                  <Feather name="table" size={13} color={tc} />
                  <Text style={{ fontSize: 12, fontWeight: "700", color: tc }}>
                    {pathology === "severe" ? "ARDSNet PEEP-FiO₂ Table — Severe PARDS" : "ARDSNet PEEP-FiO₂ Table — Mild/Moderate PARDS (Low PEEP)"}
                  </Text>
                </View>
                {PEEP_FIO2_TABLE.map((row, i) => {
                  const highlighted = peepSuggestion === row;
                  return (
                    <View key={i} style={[s.tableRow, {
                      backgroundColor: highlighted ? tc + "15" : (i % 2 === 0 ? (isDark ? "#041B16" : "#F8FAFC") : "transparent"),
                      borderColor: highlighted ? tc : "transparent",
                      borderWidth: highlighted ? 1.5 : 0,
                      borderRadius: highlighted ? 8 : 0,
                    }]}>
                      <Text style={{ fontSize: 12, color: highlighted ? tc : tp, fontWeight: highlighted ? "700" : "500", flex: 1 }}>
                        FiO₂ {row.fio2}
                      </Text>
                      <Text style={{ fontSize: 12, color: highlighted ? tc : tm, fontWeight: highlighted ? "700" : "500" }}>
                        PEEP {pathology === "severe"
                          ? (row.peepLow === row.peepHigh ? row.peepLow : `${row.peepLow}–${row.peepHigh}`)
                          : row.peepLow} cmH₂O
                      </Text>
                      {highlighted && <Feather name="arrow-left" size={12} color={tc} style={{ marginLeft: 6 }} />}
                    </View>
                  );
                })}
                {peepSuggestion && (
                  <View style={[s.infoBanner, { backgroundColor: tc + "10", borderColor: tc + "30", marginTop: 8 }]}>
                    <Feather name="target" size={13} color={tc} />
                    <Text style={{ fontSize: 12, color: tc, flex: 1, fontWeight: "600" }}>
                      {pathology === "severe"
                        ? `For FiO₂ ${fio2}%: Target PEEP ${peepSuggestion.peepLow === peepSuggestion.peepHigh
                            ? peepSuggestion.peepLow
                            : `${peepSuggestion.peepLow}–${peepSuggestion.peepHigh}`} cmH₂O`
                        : `For FiO₂ ${fio2}%: Target PEEP ${peepSuggestion.peepLow} cmH₂O (low-PEEP table)`}
                    </Text>
                  </View>
                )}
              </View>
              );
            })()}
          </View>
        </View>

        {/* Pressure Monitoring */}
        <View style={[s.card, { backgroundColor: card, borderColor: border }]}>
          <View style={s.cardHeader}>
            <View style={[s.iconBadge, { backgroundColor: "#DC262615" }]}>
              <Feather name="bar-chart-2" size={16} color="#DC2626" />
            </View>
            <Text style={[s.cardTitle, { color: tp }]}>Pressure Safety Checks</Text>
          </View>
          <View style={{ marginTop: 10, gap: 8 }}>
            <InputRow isDark={isDark} label="Peak Inspiratory Pressure (PIP)" value={pip} onChange={setPip} unit="cmH₂O" placeholder="cmH₂O" />
            <InputRow isDark={isDark} label="Plateau Pressure (Pplat)" value={pplat} onChange={setPplat} unit="cmH₂O" placeholder="cmH₂O" />

            {/* Derived values */}
            {(pipNum > 0 || pplatNum > 0) && (
              <View style={{ gap: 8, marginTop: 6 }}>
                <PressureCheck isDark={isDark}
                  label="Peak Inspiratory Pressure (PIP)"
                  value={pipNum > 0 ? `${pipNum} cmH₂O` : null}
                  ok={pipNum > 0 ? pipNum < 30 : null}
                  target="< 28–30 cmH₂O"
                />
                <PressureCheck isDark={isDark}
                  label="Plateau Pressure (Pplat)"
                  value={pplatNum > 0 ? `${pplatNum} cmH₂O` : null}
                  ok={pplatNum > 0 ? pplatNum < 28 : null}
                  target="< 28 cmH₂O (limit ≤ 30)"
                />
                {drivingPressure !== null && (
                  <PressureCheck isDark={isDark}
                    label="Driving Pressure (Pplat − Total PEEP)"
                    value={`${drivingPressure} cmH₂O`}
                    ok={drivingPressure > 0 && drivingPressure <= 15}
                    target="≤ 15 cmH₂O"
                  />
                )}
              </View>
            )}

            {/* Overall safety alert */}
            {(pplatNum > 0 || pipNum > 0) && (() => {
              const anyBreach = (pplatNum > 0 && pplatNum >= 28) || (pipNum > 0 && pipNum >= 30) || (drivingPressure !== null && (drivingPressure > 15 || drivingPressure <= 0)) || (pplatNum > 0 && pipNum > 0 && pplatNum > pipNum);
              const critical = (pplatNum > 0 && pplatNum >= 30) || (pipNum > 0 && pipNum >= 35);
              if (!anyBreach) return null;
              return (
                <View style={[s.alertBanner, {
                  backgroundColor: critical ? "#DC262615" : "#D9770615",
                  borderColor: critical ? "#DC2626" : "#D97706",
                }]}>
                  <Feather name="alert-triangle" size={16} color={critical ? "#DC2626" : "#D97706"} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: "800", color: critical ? "#DC2626" : "#D97706", marginBottom: 4 }}>
                      {critical ? "CRITICAL: Pressure limit exceeded" : "WARNING: Pressure threshold exceeded"}
                    </Text>
                    <Text style={{ fontSize: 12, color: isDark ? "#83ACA1" : "#475569", lineHeight: 17 }}>
                      {critical
                        ? "Immediate action required: Reduce Vt or PC · Increase PEEP · Consider NMB · Reassess lung mechanics"
                        : "Consider reducing tidal volume or pressure control · Check compliance · Reassess pathology"}
                    </Text>
                  </View>
                </View>
              );
            })()}
          </View>
        </View>

        {/* Lung Mechanics & Oxygenation */}
        <View style={[s.card, { backgroundColor: card, borderColor: border }]}>
          <View style={s.cardHeader}>
            <View style={[s.iconBadge, { backgroundColor: "#0D948815" }]}>
              <Feather name="activity" size={16} color="#0D9488" />
            </View>
            <Text style={[s.cardTitle, { color: tp }]}>Lung Mechanics & Oxygenation</Text>
          </View>
          <View style={{ marginTop: 10, gap: 8 }}>
            <InputRow isDark={isDark} label="Measured (exhaled) Vt" value={vtMeas} onChange={setVtMeas} unit="mL" placeholder="e.g. 120" />
            <InputRow isDark={isDark} label="Auto-PEEP (intrinsic, optional)" value={autoPeep} onChange={setAutoPeep} unit="cmH₂O" placeholder="0" />
            <InputRow isDark={isDark} label="Mean Airway Pressure (MAP)" value={mapP} onChange={setMapP} unit="cmH₂O" placeholder="e.g. 12" />
            <InputRow isDark={isDark} label="PaO₂ (from ABG)" value={pao2} onChange={setPao2} unit="mmHg" placeholder="e.g. 80" />
            <InputRow isDark={isDark} label="SpO₂" value={spo2} onChange={setSpo2} unit="%" placeholder="e.g. 94" />

            {totalPeep !== null && (
              <View style={[s.pressureRow, { borderColor: "#0D948840" }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, color: tm, fontWeight: "600" }}>Total PEEP (set + auto-PEEP)</Text>
                  <Text style={{ fontSize: 10, color: tm, marginTop: 1 }}>Set {peepNum} + Auto {autoPeepNum} cmH₂O — used for driving pressure & compliance</Text>
                </View>
                <Text style={{ fontSize: 18, fontWeight: "800", color: "#0D9488" }}>{totalPeep} cmH₂O</Text>
              </View>
            )}

            {staticComp !== null && (
              <View style={[s.pressureRow, { borderColor: "#0D948840" }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, color: tm, fontWeight: "600" }}>Static compliance</Text>
                  <Text style={{ fontSize: 10, color: tm, marginTop: 1 }}>Measured Vt ÷ (Pplat − Total PEEP){staticCompKg !== null ? ` · ${staticCompKg} mL/cmH₂O/kg` : ""}</Text>
                </View>
                <Text style={{ fontSize: 18, fontWeight: "800", color: "#0D9488" }}>{staticComp} mL/cmH₂O</Text>
              </View>
            )}
            {dynamicComp !== null && (
              <View style={[s.pressureRow, { borderColor: "#0D948840" }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, color: tm, fontWeight: "600" }}>Dynamic compliance</Text>
                  <Text style={{ fontSize: 10, color: tm, marginTop: 1 }}>Measured Vt ÷ (PIP − Total PEEP)</Text>
                </View>
                <Text style={{ fontSize: 18, fontWeight: "800", color: "#0D9488" }}>{dynamicComp} mL/cmH₂O</Text>
              </View>
            )}
            {vtMeasNum <= 0 && (
              <Text style={{ fontSize: 11, color: tm, lineHeight: 16 }}>
                Enter measured Vt for compliance (static & dynamic).
              </Text>
            )}

            {oi !== null && oiBand && (
              <View style={[s.pressureRow, { borderColor: oiBand.color + "40" }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, color: tm, fontWeight: "600" }}>Oxygenation Index (OI)</Text>
                  <Text style={{ fontSize: 10, color: tm, marginTop: 1 }}>OI = (MAP × FiO₂ × 100) ÷ PaO₂</Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={{ fontSize: 18, fontWeight: "800", color: oiBand.color }}>{oi}</Text>
                  <Text style={{ fontSize: 10, color: oiBand.color, fontWeight: "700", marginTop: 2 }}>{oiBand.label}</Text>
                </View>
              </View>
            )}
            {crossWithheld && (oi !== null || osi !== null) && (<Text style={{ color: "#DC2626", fontWeight: "800", fontSize: 12.5 }}>⚠ OI/OSI verdict withheld — the entered values contradict each other (see warnings above); re-check them before using any band.</Text>)}
            {osi !== null && osiBand && (
              <View style={[s.pressureRow, { borderColor: osiBand.color + "40" }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, color: tm, fontWeight: "600" }}>Oxygen Saturation Index (OSI)</Text>
                  <Text style={{ fontSize: 10, color: tm, marginTop: 1 }}>OSI = (MAP × FiO₂ × 100) ÷ SpO₂</Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={{ fontSize: 18, fontWeight: "800", color: osiBand.color }}>{osi}</Text>
                  <Text style={{ fontSize: 10, color: osiBand.color, fontWeight: "700", marginTop: 2 }}>{osiBand.label}</Text>
                </View>
              </View>
            )}
            {mapNum > 0 && fio2Num > 0 && spo2Num > 97 && (
              <Text style={{ fontSize: 11, color: tm, lineHeight: 16 }}>
                OSI valid when SpO₂ ≤ 97% — not calculated above 97%.
              </Text>
            )}
            {oi === null && osi === null && (
              <Text style={{ fontSize: 11, color: tm, lineHeight: 16 }}>
                Enter MAP + PaO₂ (or SpO₂) with FiO₂ above to calculate OI / OSI (PALICC severity).
              </Text>
            )}
          </View>
        </View>

        {/* Summary Box */}
        {wt > 0 && (
          <View style={[s.card, { backgroundColor: isDark ? "#0F1F2E" : "#F0F9FF", borderColor: "#0D948840", borderWidth: 1.5 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <Feather name="clipboard" size={16} color="#0D9488" />
              <Text style={[s.cardTitle, { color: "#0D9488" }]}>Initial Settings Summary</Text>
            </View>
            {[
              { label: "Mode", value: !pathology ? "Select pathology first" : pathology === "asthma" ? "APVcmv (Volume control)" : "APVcmv or PCV+" },
              { label: "Tidal Volume", value: vtMin && vtMax && target ? `${vtMin}–${vtMax} mL  (${target.min}–${target.max} mL/kg)` : "—" },
              { label: "Respiratory Rate", value: rrNum > 0 ? `${rrNum} breaths/min` : "—" },
              { label: "PEEP", value: !pathology ? "Select pathology first" : pathology === "severe" ? "Titrate to FiO₂ (ARDSNet table)" : pathology === "asthma" ? "3–5 cmH₂O (low)" : pathology === "normal" ? "5 cmH₂O" : "5–10 cmH₂O" },
              { label: "Pplat target", value: "≤ 28 cmH₂O" },
              { label: "Driving Pressure", value: "≤ 15 cmH₂O" },
              { label: "PIP limit", value: "< 28–30 cmH₂O" },
              { label: "I:E Ratio", value: pathology === "asthma" ? `${ieRatio} (prolonged exp.)` : ieRatio },
              { label: "SpO₂ target", value: !pathology ? "Select pathology first" : pathology === "severe" ? "< 92% may be accepted after PEEP optimised (avoid < 88%)" : pathology === "normal" ? "94–98%" : pathology === "asthma" ? "≥ 92%" : "92–97% (PALICC-2)" },
              { label: "pH target", value: "≥ 7.20 (permissive hypercapnia)" },
            ].map((row) => (
              <View key={row.label} style={{ flexDirection: "row", paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: isDark ? "#14362C" : "#E2F4FB" }}>
                <Text style={{ fontSize: 12, color: tm, flex: 1 }}>{row.label}</Text>
                <Text style={{ fontSize: 12, fontWeight: "700", color: tp, flex: 1.5, textAlign: "right" }}>{row.value}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Disclaimer */}
        <View style={[s.disclaimer, { backgroundColor: isDark ? "#1E293B" : "#F8FAFC", borderColor: isDark ? "#334155" : "#E2E8F0" }]}>
          <Feather name="shield" size={14} color={tm} style={{ marginTop: 1 }} />
          <Text style={{ fontSize: 11, color: tm, flex: 1, lineHeight: 16, fontStyle: "italic" }}>
            Calculations based on PALICC 2023, Harriet Lane 24e. Hamilton C3 is a registered trademark of Hamilton Medical. For educational use only. Verify all settings with physician orders before implementation.
          </Text>
        </View>
      </View>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: Hamilton C3 Modes Tab
  // ─────────────────────────────────────────────────────────────────────────
  function renderModes() {
    return (
      <View style={{ gap: 10 }}>
        {/* Header */}
        <View style={[s.card, { backgroundColor: "#0D948815", borderColor: "#0D948840" }]}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Feather name="cpu" size={20} color="#0D9488" />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: "800", color: "#0D9488" }}>Ventilator Modes — Mode Dictionary</Text>
              <Text style={{ fontSize: 11, color: tm, marginTop: 2 }}>
                {HAMILTON_MODES.length} ventilation modes, including Hamilton C3 mode naming · Tap to expand
              </Text>
            </View>
          </View>
        </View>

        {HAMILTON_MODES.map((mode) => {
          const expanded = expandedMode === mode.name;
          return (
            <TouchableOpacity
              key={mode.name}
              onPress={() => setExpandedMode(expanded ? null : mode.name)}
              activeOpacity={0.85}
              style={[s.card, {
                backgroundColor: card,
                borderColor: expanded ? mode.color + "60" : border,
                borderWidth: expanded ? 1.5 : 1,
              }]}
            >
              {/* Left stripe */}
              <View style={[s.stripe, { backgroundColor: mode.color }]} />

              {/* Header row */}
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingLeft: 10 }}>
                <View style={[s.iconBadge, { backgroundColor: mode.color + "1A", width: 44, height: 44 }]}>
                  <Feather name={mode.icon} size={20} color={mode.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Text style={{ fontSize: 15, fontWeight: "900", color: mode.color }}>{mode.name}</Text>
                    {mode.warning && (
                      <View style={{ backgroundColor: "#DC262620", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                        <Text style={{ fontSize: 9, fontWeight: "800", color: "#DC2626" }}>CAUTION</Text>
                      </View>
                    )}
                  </View>
                  <Text style={{ fontSize: 11, color: tm, marginTop: 1 }} numberOfLines={expanded ? 0 : 1}>
                    {mode.full}
                  </Text>
                </View>
                <Feather name={expanded ? "chevron-up" : "chevron-down"} size={18} color={tm} />
              </View>

              {/* Expanded content */}
              {expanded && (
                <View style={{ paddingLeft: 10, marginTop: 14, gap: 12 }}>
                  {/* Description */}
                  <Text style={{ fontSize: 13, color: tp, lineHeight: 20 }}>{mode.description}</Text>

                  {/* Indication */}
                  <View style={[s.infoBanner, { backgroundColor: mode.color + "10", borderColor: mode.color + "30" }]}>
                    <Feather name="check" size={13} color={mode.color} />
                    <Text style={{ fontSize: 12, color: isDark ? "#83ACA1" : "#475569", flex: 1 }}>
                      <Text style={{ fontWeight: "700", color: mode.color }}>Indication: </Text>
                      {mode.indication}
                    </Text>
                  </View>

                  {/* Key settings */}
                  <View>
                    <Text style={{ fontSize: 12, fontWeight: "700", color: mode.color, marginBottom: 6 }}>KEY SETTINGS</Text>
                    <View style={{ gap: 4 }}>
                      {mode.key_settings.map((setting, i) => (
                        <View key={i} style={{ flexDirection: "row", gap: 8, alignItems: "flex-start" }}>
                          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: mode.color, marginTop: 5 }} />
                          <Text style={{ fontSize: 12, color: tp, flex: 1, lineHeight: 18 }}>{setting}</Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  {/* Warning */}
                  {mode.warning && (
                    <View style={[s.alertBanner, { backgroundColor: "#DC262612", borderColor: "#DC262640" }]}>
                      <Feather name="alert-triangle" size={14} color="#DC2626" />
                      <Text style={{ fontSize: 12, color: isDark ? "#83ACA1" : "#475569", flex: 1, lineHeight: 17 }}>
                        <Text style={{ fontWeight: "700", color: "#DC2626" }}>Warning: </Text>
                        {mode.warning}
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </TouchableOpacity>
          );
        })}

        {/* Disclaimer */}
        <View style={[s.disclaimer, { backgroundColor: isDark ? "#1E293B" : "#F8FAFC", borderColor: isDark ? "#334155" : "#E2E8F0" }]}>
          <Feather name="shield" size={14} color={tm} style={{ marginTop: 1 }} />
          <Text style={{ fontSize: 11, color: tm, flex: 1, lineHeight: 16, fontStyle: "italic" }}>
            Hamilton C3 is a registered trademark of Hamilton Medical AG; PeadsCal is not affiliated with or endorsed by Hamilton Medical. Mode names are used only to identify modes of operation, and the descriptions are our own short educational summaries, not manual text. Consult the Hamilton C3 operator manual for complete clinical guidance.
          </Text>
        </View>
      </View>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: Protocols Tab
  // ─────────────────────────────────────────────────────────────────────────
  function renderProtocols() {
    return (
      <View style={{ gap: 14 }}>

        {/* ── PARDS ── */}
        <View style={[s.card, { backgroundColor: card, borderColor: "#DC262640", borderWidth: 1.5 }]}>
          <View style={[s.stripe, { backgroundColor: "#DC2626" }]} />
          <View style={{ paddingLeft: 10 }}>
            {/* Protocol header */}
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <View style={[s.iconBadge, { backgroundColor: "#DC262615" }]}>
                <Feather name={PARDS_PROTOCOL.icon} size={18} color="#DC2626" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: "900", color: "#DC2626" }}>{PARDS_PROTOCOL.title}</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 3 }}>
                  <View style={{ backgroundColor: "#DC262620", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 }}>
                    <Text style={{ fontSize: 10, fontWeight: "800", color: "#DC2626" }}>{PARDS_PROTOCOL.guideline}</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Definition */}
            <View style={{ marginBottom: 12 }}>
              <Text style={{ fontSize: 12, fontWeight: "800", color: tm, letterSpacing: 0.5, marginBottom: 8 }}>DIAGNOSTIC CRITERIA</Text>
              {PARDS_PROTOCOL.definition.map((d, i) => (
                <View key={i} style={{ flexDirection: "row", gap: 8, marginBottom: 5, alignItems: "flex-start" }}>
                  <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: "#DC262615",
                    alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>
                    <Text style={{ fontSize: 10, fontWeight: "800", color: "#DC2626" }}>{i + 1}</Text>
                  </View>
                  <Text style={{ fontSize: 12, color: tp, flex: 1, lineHeight: 18 }}>{d}</Text>
                </View>
              ))}
            </View>

            {/* Severity */}
            <View style={{ marginBottom: 12 }}>
              <Text style={{ fontSize: 12, fontWeight: "800", color: tm, letterSpacing: 0.5, marginBottom: 8 }}>SEVERITY CLASSIFICATION</Text>
              <View style={{ gap: 6 }}>
                {PARDS_PROTOCOL.severity.map((s_) => (
                  <View key={s_.level} style={{ flexDirection: "row", alignItems: "center", gap: 10,
                    padding: 10, borderRadius: 8,
                    backgroundColor: s_.color + "12", borderWidth: 1, borderColor: s_.color + "30" }}>
                    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: s_.color }} />
                    <Text style={{ fontSize: 13, fontWeight: "700", color: s_.color, width: 70 }}>{s_.level}</Text>
                    <Text style={{ fontSize: 12, color: tp, flex: 1 }}>{s_.criteria}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Strategy sections */}
            <Text style={{ fontSize: 12, fontWeight: "800", color: tm, letterSpacing: 0.5, marginBottom: 8 }}>MANAGEMENT STRATEGY</Text>
            <View style={{ gap: 8 }}>
              {PARDS_PROTOCOL.strategy.map((section) => (
                <ProtocolSection isDark={isDark} open={expandedSection === section.title} onToggle={() => setExpandedSection(expandedSection === section.title ? null : section.title)} key={section.title} title={section.title} items={section.items} color="#DC2626" />
              ))}
            </View>
          </View>
        </View>

        {/* ── Asthma ── */}
        <View style={[s.card, { backgroundColor: card, borderColor: "#7C3AED40", borderWidth: 1.5 }]}>
          <View style={[s.stripe, { backgroundColor: "#7C3AED" }]} />
          <View style={{ paddingLeft: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <View style={[s.iconBadge, { backgroundColor: "#7C3AED15" }]}>
                <Feather name={ASTHMA_PROTOCOL.icon} size={18} color="#7C3AED" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: "900", color: "#7C3AED" }}>{ASTHMA_PROTOCOL.title}</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 3 }}>
                  <View style={{ backgroundColor: "#7C3AED20", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 }}>
                    <Text style={{ fontSize: 10, fontWeight: "800", color: "#7C3AED" }}>{ASTHMA_PROTOCOL.guideline}</Text>
                  </View>
                </View>
              </View>
            </View>

            <Text style={{ fontSize: 12, fontWeight: "800", color: tm, letterSpacing: 0.5, marginBottom: 8 }}>STRATEGY & PROTOCOLS</Text>
            <View style={{ gap: 8 }}>
              {ASTHMA_PROTOCOL.strategy.map((section) => (
                <ProtocolSection isDark={isDark} open={expandedSection === section.title} onToggle={() => setExpandedSection(expandedSection === section.title ? null : section.title)} key={section.title} title={section.title} items={section.items} color="#7C3AED" />
              ))}
            </View>
          </View>
        </View>

        {/* ── Extubation Readiness — Daily Screen ── */}
        <View style={[s.card, { backgroundColor: card, borderColor: "#16A34A40", borderWidth: 1.5 }]}>
          <View style={[s.stripe, { backgroundColor: "#16A34A" }]} />
          <View style={{ paddingLeft: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <View style={[s.iconBadge, { backgroundColor: "#16A34A15" }]}>
                <Feather name="check-circle" size={18} color="#16A34A" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: "900", color: "#16A34A" }}>Extubation Readiness — Daily Screen</Text>
                <Text style={{ fontSize: 11, color: tm, marginTop: 2 }}>Tick every criterion — all must be met</Text>
              </View>
            </View>
            <View style={{ gap: 6 }}>
              {EXTUB_ITEMS.map((item, i) => {
                const on = extub[i];
                return (
                  <TouchableOpacity key={item} activeOpacity={0.75}
                    onPress={() => setExtub((prev) => prev.map((v, idx) => (idx === i ? !v : v)))}
                    style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 10, borderRadius: 8,
                      borderWidth: 1, borderColor: on ? "#16A34A50" : border,
                      backgroundColor: on ? "#16A34A10" : (isDark ? "#041B16" : "#F8FAFC") }}>
                    <Feather name={on ? "check-square" : "square"} size={17} color={on ? "#16A34A" : tm} />
                    <Text style={{ fontSize: 12, color: tp, flex: 1, lineHeight: 17 }}>{item}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {extub.every(Boolean) ? (
              <View style={[s.infoBanner, { backgroundColor: "#16A34A15", borderColor: "#16A34A", marginTop: 10 }]}>
                <Feather name="check-circle" size={14} color="#16A34A" />
                <Text style={{ fontSize: 12, color: "#16A34A", flex: 1, fontWeight: "800" }}>
                  Ready for SBT / extubation assessment
                </Text>
              </View>
            ) : (
              <Text style={{ fontSize: 11, color: tm, marginTop: 10 }}>
                {extub.filter(Boolean).length}/{EXTUB_ITEMS.length} criteria met — all must be ticked.
              </Text>
            )}
            <Text style={{ fontSize: 11, color: tm, fontStyle: "italic", marginTop: 8, lineHeight: 16 }}>
              Screen only — final decision with the treating team.
            </Text>
          </View>
        </View>

        {/* ── High-Pressure Alarm — Troubleshooting ── */}
        <View style={[s.card, { backgroundColor: card, borderColor: "#EA580C40", borderWidth: 1.5 }]}>
          <View style={[s.stripe, { backgroundColor: "#EA580C" }]} />
          <View style={{ paddingLeft: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <View style={[s.iconBadge, { backgroundColor: "#EA580C15" }]}>
                <Feather name="alert-octagon" size={18} color="#EA580C" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: "900", color: "#EA580C" }}>High-Pressure Alarm — Troubleshooting</Text>
                <Text style={{ fontSize: 11, color: tm, marginTop: 2 }}>Sudden rise in PIP — work through DOPE first</Text>
              </View>
            </View>
            <View style={{ gap: 8 }}>
              <ProtocolSection isDark={isDark} open={expandedSection === "DOPE — check first"} onToggle={() => setExpandedSection(expandedSection === "DOPE — check first" ? null : "DOPE — check first")} title="DOPE — check first" color="#EA580C" items={[
                "D — Displacement: ETT slipped out or into a main bronchus — check depth marking, equal chest rise, EtCO₂ trace",
                "O — Obstruction: kinked or bitten tube, secretions, mucus plug — pass a suction catheter to test patency",
                "P — Pneumothorax: sudden desaturation, asymmetric breath sounds, hypotension — decompress immediately if tension",
                "E — Equipment: circuit leak/disconnection, water in the tubing, ventilator or valve fault",
              ]} />
              <ProtocolSection isDark={isDark} open={expandedSection === "Circuit & patient causes"} onToggle={() => setExpandedSection(expandedSection === "Circuit & patient causes" ? null : "Circuit & patient causes")} title="Circuit & patient causes" color="#EA580C" items={[
                "Biting the ETT — bite block; review sedation and pain",
                "Secretions / mucus plug — suction, then reassess pressures",
                "Bronchospasm — slow, prolonged expiratory flow on the waveform; treat the cause",
                "Water condensed in the circuit — drain it away from the patient",
                "Patient dyssynchrony / fighting the ventilator — pain, sedation depth, trigger settings",
                "Read the gap: wide PIP–Pplat gap = resistance problem · PIP and Pplat both high and close = compliance problem",
              ]} />
              <ProtocolSection isDark={isDark} open={expandedSection === "Immediate actions"} onToggle={() => setExpandedSection(expandedSection === "Immediate actions" ? null : "Immediate actions")} title="Immediate actions" color="#EA580C" items={[
                "If unsure — disconnect and hand-ventilate with 100% O₂ (bag with PEEP valve) while you assess",
                "Asthma with suspected auto-PEEP: disconnect briefly and watch the chest fall",
                "Call for help early — confirm the EtCO₂ waveform is present",
                "Re-check PIP, Pplat and compliance after every intervention",
              ]} />
            </View>
          </View>
        </View>

        {/* ── HFOV ── */}
        <View style={[s.card, { backgroundColor: card, borderColor: "#0D948840", borderWidth: 1.5 }]}>
          <View style={[s.stripe, { backgroundColor: "#0D9488" }]} />
          <View style={{ paddingLeft: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <View style={[s.iconBadge, { backgroundColor: "#0D948815" }]}>
                <Feather name="activity" size={18} color="#0D9488" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: "900", color: "#0D9488" }}>HFOV — High-Frequency Oscillatory Ventilation</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 3 }}>
                  <View style={{ backgroundColor: "#0D948820", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 }}>
                    <Text style={{ fontSize: 10, fontWeight: "800", color: "#0D9488" }}>3100A · PALICC 2023</Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={[s.infoBanner, { backgroundColor: "#0D948810", borderColor: "#0D948830", marginBottom: 10 }]}>
              <Feather name="info" size={13} color="#0D9488" />
              <Text style={{ fontSize: 11, color: isDark ? "#83ACA1" : "#475569", flex: 1, lineHeight: 16 }}>
                PALICC 2023: HFOV is a rescue / salvage option in severe PARDS when conventional lung-protective ventilation fails — not first line.
              </Text>
            </View>

            {/* HFOV starting-settings mini calculator */}
            <Text style={{ fontSize: 12, fontWeight: "800", color: tm, letterSpacing: 0.5, marginBottom: 6 }}>STARTING SETTINGS — BY WEIGHT</Text>
            <InputRow isDark={isDark} label="Weight" value={hfovWt} onChange={setHfovWt} unit="kg" placeholder="kg" />
            {hfovWt.trim() !== "" && hfovWtNum === 0 && (
              <Text style={{ color: "#DC2626", fontWeight: "700", fontSize: 12 }}>
                ⚠ Weight "{hfovWt}" kg is outside 0.3–150 kg — no HFOV band is shown from it.
              </Text>
            )}
            {hfovWtNum > 0 && (
              <View style={{ marginTop: 6, marginBottom: 4 }}>
                {[
                  { label: "Frequency", value: hfovFreq ?? "—" },
                  { label: "Power (3100A start)", value: hfovPower ?? "—" },
                  { label: "MAP (direct start)", value: hfovMapStart ?? "—" },
                  { label: "Bias flow (by age)", value: "Neonate 15–20 · <1 yr 15–25 · 1–8 yr 15–30 · ≥8 yr 25–40 L/min" },
                ].map((row) => (
                  <View key={row.label} style={{ flexDirection: "row", paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: isDark ? "#14362C" : "#E2E8F0" }}>
                    <Text style={{ fontSize: 12, color: tm, flex: 1 }}>{row.label}</Text>
                    <Text style={{ fontSize: 12, fontWeight: "700", color: tp, flex: 1.6, textAlign: "right" }}>{row.value}</Text>
                  </View>
                ))}
              </View>
            )}

            <View style={{ gap: 8, marginTop: 8 }}>
              <ProtocolSection isDark={isDark} open={expandedSection === "MAP Strategy"} onToggle={() => setExpandedSection(expandedSection === "MAP Strategy" ? null : "MAP Strategy")} title="MAP Strategy" color="#0D9488" items={[
                "FiO₂: start 1.0, then wean to the SpO₂ target",
                "From conventional ventilation: MAP = CMV MAP + 2–5 cmH₂O (neonates) · + 5–8 cmH₂O (infants/children); PICU open-lung protocols use +3–5",
                "Starting directly on HFOV: neonate MAP 8–10 cmH₂O · infant/child 15–20 cmH₂O",
                "Adjust MAP in 1–2 cmH₂O steps for oxygenation — CXR expansion target ≈ 8–9 posterior ribs",
              ]} />
              <ProtocolSection isDark={isDark} open={expandedSection === "Amplitude & Chest Wiggle"} onToggle={() => setExpandedSection(expandedSection === "Amplitude & Chest Wiggle" ? null : "Amplitude & Chest Wiggle")} title="Amplitude & Chest Wiggle" color="#0D9488" items={[
                "Set the 3100A power from the weight band above, then titrate amplitude (ΔP) until chest wiggle (CWF) is seen from the nipple line to the umbilicus / upper thigh",
                "Inspiratory time: 33% (standard)",
                "Frequency by size: preterm neonate 15 Hz · term neonate 12 Hz · infant/child 10 Hz · older child 8 Hz — LOWER frequency = MORE CO₂ clearance",
                "Bias flow by age: neonate 15–20 · <1 yr 15–25 · 1–8 yr 15–30 · ≥8 yr 25–40 L/min",
              ]} />
              <ProtocolSection isDark={isDark} open={expandedSection === "Adjustment Rules"} onToggle={() => setExpandedSection(expandedSection === "Adjustment Rules" ? null : "Adjustment Rules")} title="Adjustment Rules" color="#0D9488" items={[
                "PaCO₂ high → increase amplitude FIRST, then DECREASE frequency",
                "Oxygenation poor → increase MAP (recruitment) and/or FiO₂",
              ]} />
              <ProtocolSection isDark={isDark} open={expandedSection === "Weaning"} onToggle={() => setExpandedSection(expandedSection === "Weaning" ? null : "Weaning")} title="Weaning" color="#0D9488" items={[
                "FiO₂ < 0.40–0.45 AND MAP < 16–17 cmH₂O → consider switching back to conventional ventilation at a MAP 3–4 cmH₂O lower",
              ]} />
              <ProtocolSection isDark={isDark} open={expandedSection === "Cautions"} onToggle={() => setExpandedSection(expandedSection === "Cautions" ? null : "Cautions")} title="Cautions" color="#0D9488" items={[
                "High MAP can drop blood pressure — watch haemodynamics closely",
                "Air-leak syndromes — reassess if a new leak appears",
                "Needs deep sedation ± neuromuscular blockade",
                "Suction sparingly — derecruitment; re-recruit after suction",
                "Sudden desaturation: run DOPE and check the piston / bias flow",
              ]} />
            </View>

            <Text style={{ fontSize: 11, color: tm, fontStyle: "italic", marginTop: 10, lineHeight: 16 }}>
              SensorMedics 3100A framework · PALICC 2023 — verify with unit protocol
            </Text>
          </View>
        </View>

        {/* Disclaimer */}
        <View style={[s.disclaimer, { backgroundColor: isDark ? "#1E293B" : "#F8FAFC", borderColor: isDark ? "#334155" : "#E2E8F0" }]}>
          <Feather name="shield" size={14} color={tm} style={{ marginTop: 1 }} />
          <Text style={{ fontSize: 11, color: tm, flex: 1, lineHeight: 16, fontStyle: "italic" }}>
            Calculations based on PALICC 2023, Harriet Lane 24e. Hamilton C3 is a registered trademark of Hamilton Medical. For educational use only. Verify with physician orders.
          </Text>
        </View>
      </View>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ROOT RENDER
  // ─────────────────────────────────────────────────────────────────────────
  const TABS: { key: VentTab; label: string; icon: string; color: string }[] = [
    { key: "calculator", label: "Calculator",  icon: "sliders",   color: "#0D9488" },
    { key: "modes",      label: "C3 Modes",    icon: "cpu",       color: "#7C3AED" },
    { key: "protocols",  label: "Protocols",   icon: "file-text", color: "#DC2626" },
    { key: "waveforms",  label: "Waveforms",   icon: "activity",  color: "#0D9488" },
  ];

  return (
    <View style={{ gap: 0 }}>
      {/* Tab bar */}
      <View style={[s.tabBar, { backgroundColor: card, borderColor: border }]}>
        {TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              style={[s.tabBtn, {
                borderBottomWidth: active ? 2.5 : 0,
                borderBottomColor: tab.color,
                backgroundColor: active ? tab.color + "10" : "transparent",
              }]}
              activeOpacity={0.75}
            >
              <Feather name={tab.icon as any} size={14} color={active ? tab.color : tm} />
              <Text style={{ fontSize: 12, fontWeight: active ? "800" : "500", color: active ? tab.color : tm }}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Content */}
      <View style={{ padding: 0, paddingTop: 14 }}>
        {activeTab === "calculator" && renderCalculator()}
        {activeTab === "modes"      && renderModes()}
        {activeTab === "protocols"  && renderProtocols()}
        {activeTab === "waveforms"  && <WaveformGuide isDark={isDark} />}
      </View>
    </View>
  );
}

// ─── STYLES ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  tabBar: {
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
    marginBottom: 2,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6 },
      android: { elevation: 2 },
      web: { boxShadow: "0 2px 8px rgba(0,0,0,0.06)" },
    }),
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    gap: 5,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    overflow: "hidden",
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 },
      android: { elevation: 2 },
      web: { boxShadow: "0 2px 10px rgba(0,0,0,0.06)" },
    }),
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "800",
    flex: 1,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  stripe: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    borderTopLeftRadius: 14,
    borderBottomLeftRadius: 14,
  },
  pathBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  pathDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    flexShrink: 0,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 4,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "600",
    flex: 1,
  },
  input: {
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
    width: 80,
  },
  vtBox: {
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 14,
  },
  pressureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  infoBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  alertBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  disclaimer: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 4,
  },
});
