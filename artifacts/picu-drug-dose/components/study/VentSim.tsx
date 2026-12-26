/**
 * Ventilator Simulator (Training) — OPENPediatrics-style case practice,
 * ORIGINAL implementation and graphics (concept only; nothing copied).
 *
 * The physiology is the transparent, deterministic, rule-based model
 * in lib/ventSim.ts — every threshold traces to the app's Ventilator
 * module / Vent Starter data; simplifications are labelled in the
 * build report. Presentation follows a real ICU monitor/ventilator:
 * dark screen, colour-coded values, sweeping pressure/flow/volume
 * traces, a shaded simulated patient, set-vs-measured ventilator face
 * and a device-style alarm banner. Case chest films are REAL
 * open-licence radiographs (credited under each film and in the Study
 * hub's Image Credits) — except the post-op case, for which no
 * open-licence film exists; that one keeps a labelled schematic.
 *
 * FOR TRAINING ONLY — SIMPLIFIED MODEL. NOT FOR PATIENT CARE.
 */
import React, { useMemo, useState } from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import Svg, { Circle, Defs, Line, Path, RadialGradient, Rect, Stop, Text as SvgText } from "react-native-svg";

import { CCard, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import {
  VENT_CASES,
  advanceVent,
  computeVent,
  initialVentState,
  scoreVent,
  waveformPoints,
  type VentCase,
  type VentResult,
  type VentSettings,
  type VentState,
} from "@/lib/ventSim";
import { AlarmBanner, HR_GREEN, MONITOR_BG, PatientFigure, SPO2_CYAN, SweepTrace, ecgCycle, plethCycle, skinColor, useSweep } from "./SimMonitor";

const ACCENT = "#0891B2";

/**
 * Real open-licence chest films per case kind (see the Study hub's
 * Image Credits and ~/workspace/peadscal-v15-visuals/SOURCES.md).
 * The post-op case has no entry: no open-licence film of a post-op
 * cardiac chest exists, so it keeps the drawn schematic below.
 */
const CXR_FILMS: Partial<Record<VentCase["cxr"], { uri: string; credit: string }>> = {
  hyperinflation: { uri: "/images/cxr/bronchiolitis.jpg", credit: "Di Nardo et al., J Med Case Reports · CC BY 2.0" },
  ards: { uri: "/images/cxr/ards.jpg", credit: "Samir · CC BY-SA 3.0" },
  consolidation: { uri: "/images/cxr/pneumonia.jpg", credit: "Mikael Häggström · CC0" },
  rds: { uri: "/images/cxr/rds.jpg", credit: "Mikael Häggström · CC0" },
};

function CxrPanel({ c, isDark }: { c: VentCase; isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const [failed, setFailed] = useState(false);
  const film = failed ? undefined : CXR_FILMS[c.cxr];
  const caption = c.cxrCaption.replace(/\s*\(schematic\)\s*$/, "");
  if (!film) {
    return (
      <View>
        <PostopSchematic />
        <Text style={{ fontSize: Math.round(11 * ts), color: p.tm, textAlign: "center", marginTop: 4 }}>
          {caption} — {failed ? "film could not load (offline?); schematic shown instead." : "schematic: no open-licence film is available for the post-op case."}
        </Text>
      </View>
    );
  }
  return (
    <View>
      {/* Lightbox: the real film on a near-black panel, as on a
          radiology viewer, whatever the app theme */}
      <View style={{ backgroundColor: "#05080C", borderRadius: 10, padding: 8 }}>
        <Image source={{ uri: film.uri }} style={{ width: "100%", height: 232, borderRadius: 6 }} resizeMode="contain" accessibilityRole="image" accessibilityLabel={`Chest X-ray film for ${c.title}`} onError={() => setFailed(true)} />
      </View>
      <Text style={{ fontSize: Math.round(11 * ts), color: p.tm, textAlign: "center", marginTop: 4 }}>
        {caption} — real chest radiograph.
      </Text>
      <Text style={{ fontSize: Math.round(10 * ts), color: p.tm, textAlign: "center", marginTop: 1 }}>
        Image: {film.credit} — via Wikimedia Commons
      </Text>
    </View>
  );
}

/** Drawn post-op chest — kept ONLY for the post-op case (see above). */
function PostopSchematic() {
  const bone = "#CBD5E1";
  const filmWhite = "#E8EEF4";
  const lungL = "M148 54 C118 58 96 82 94 114 C92 142 104 160 126 164 C138 166 146 162 148 156 C142 122 142 88 148 54 Z";
  const lungR = "M172 54 C202 58 224 82 226 114 C228 142 216 160 194 164 C182 166 174 162 172 156 C178 122 178 88 172 54 Z";
  return (
    <Svg viewBox="0 0 320 200" width="100%" height={200} style={{ backgroundColor: "#05080C", borderRadius: 10 }}>
      <Defs>
        <RadialGradient id="cxrFilm" cx="50%" cy="40%" r="78%">
          <Stop offset="0%" stopColor="#1C2635" />
          <Stop offset="55%" stopColor="#0D141F" />
          <Stop offset="100%" stopColor="#04060A" />
        </RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={320} height={200} fill="url(#cxrFilm)" />
      <Path d={lungL} fill="#0C1320" stroke="rgba(203,213,225,0.30)" strokeWidth={1.2} />
      <Path d={lungR} fill="#0C1320" stroke="rgba(203,213,225,0.30)" strokeWidth={1.2} />
      <Path d="M146 70 C128 84 112 104 106 128" fill="none" stroke="#94A3B8" strokeWidth={1.4} opacity={0.14} />
      <Path d="M148 96 C132 106 120 120 114 140" fill="none" stroke="#94A3B8" strokeWidth={1.2} opacity={0.12} />
      <Path d="M174 70 C192 84 208 104 214 128" fill="none" stroke="#94A3B8" strokeWidth={1.4} opacity={0.14} />
      <Path d="M172 96 C188 106 200 120 206 140" fill="none" stroke="#94A3B8" strokeWidth={1.2} opacity={0.12} />
      {/* Spine / mediastinum shadow */}
      <Rect x={153} y={32} width={14} height={142} fill={filmWhite} opacity={0.09} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <Line key={i} x1={153} y1={46 + i * 17} x2={167} y2={46 + i * 17} stroke={filmWhite} strokeWidth={1} opacity={0.13} />
      ))}
      {/* Heart silhouette */}
      <Path
        d="M160 76 C140 68 124 86 126 112 C128 140 144 158 160 162 C176 158 192 140 194 112 C196 86 180 68 160 76 Z"
        fill={filmWhite}
        opacity={0.24}
      />
      {/* Clavicles */}
      <Path d="M156 44 C128 35 100 37 76 48" fill="none" stroke={bone} strokeWidth={4} opacity={0.5} strokeLinecap="round" />
      <Path d="M164 44 C192 35 220 37 244 48" fill="none" stroke={bone} strokeWidth={4} opacity={0.5} strokeLinecap="round" />
      {/* Rib arcs */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <React.Fragment key={i}>
          <Path d={`M154 ${52 + i * 19} C 116 ${43 + i * 19}, 78 ${55 + i * 19}, 56 ${84 + i * 20}`} fill="none" stroke={bone} strokeWidth={3.2} opacity={0.36} />
          <Path d={`M166 ${52 + i * 19} C 204 ${43 + i * 19}, 242 ${55 + i * 19}, 264 ${84 + i * 20}`} fill="none" stroke={bone} strokeWidth={3.2} opacity={0.36} />
        </React.Fragment>
      ))}
      {/* Diaphragm domes */}
      <Path d="M90 158 C 110 138, 134 135, 152 150" fill="none" stroke={bone} strokeWidth={3} opacity={0.65} />
      <Path d="M168 146 C 184 128, 208 128, 230 152" fill="none" stroke={bone} strokeWidth={3} opacity={0.65} />
      {/* Endotracheal tube down the midline */}
      <Line x1={160} y1={18} x2={160} y2={94} stroke="#F59E0B" strokeWidth={2.5} />
      {/* Sternotomy wires down the sternum */}
      {[72, 92, 112, 132].map((y) => (
        <Circle key={y} cx={160} cy={y} r={4} fill="none" stroke={bone} strokeWidth={1.6} opacity={0.8} />
      ))}
      {/* Mediastinal / pleural drains */}
      <Line x1={150} y1={150} x2={128} y2={178} stroke="#38BDF8" strokeWidth={2.5} />
      <Line x1={172} y1={150} x2={196} y2={178} stroke="#38BDF8" strokeWidth={2.5} />
      <SvgText x={160} y={15} fontSize={10} fill={bone} textAnchor="middle" fontWeight="700">CHEST X-RAY — SCHEMATIC</SvgText>
    </Svg>
  );
}

function PatientSchematic({ spo2, rate, tiSec, tick }: { spo2: number; rate: number; tiSec: number; tick: number }) {
  // Breath phase from the sweep clock: chest rise follows the set
  // rate and Ti exactly as the old schematic's did.
  const cycleTicks = Math.max(4, Math.round(60 / rate / 0.12));
  const phase = (tick % cycleTicks) / cycleTicks;
  const tTotal = 60 / rate;
  const inspFrac = Math.min(0.6, tiSec / tTotal);
  const rise = phase < inspFrac ? Math.sin((phase / inspFrac) * Math.PI * 0.5) : Math.exp(-3 * (phase - inspFrac));
  const caption =
    spo2 >= 95 ? "pink, well perfused" : spo2 >= 90 ? "pale" : spo2 >= 85 ? "dusky" : "cyanosed";
  return (
    <PatientFigure
      skin={skinColor(spo2)}
      rise={rise}
      caption={`${caption} — simulated patient`}
      uid="vent"
    />
  );
}

function Stepper({
  label, value, unit, onChange, step, min, max, isDark, hint,
}: {
  label: string; value: number; unit: string; onChange: (v: number) => void;
  step: number; min: number; max: number; isDark: boolean; hint?: string;
}) {
  const ts = useTs();
  const p = palette(isDark);
  const set = (v: number) => onChange(Math.round(Math.min(max, Math.max(min, v)) * 100) / 100);
  const btn = (delta: number, icon: "minus" | "plus") => (
    <TouchableOpacity
      onPress={() => set(value + delta)}
      activeOpacity={0.7}
      style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: p.chipBg, borderWidth: 1, borderColor: p.border, alignItems: "center", justifyContent: "center" }}
    >
      <Feather name={icon} size={17} color={p.tp} />
    </TouchableOpacity>
  );
  return (
    <>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 }}>
        <Text style={{ flex: 1, fontSize: Math.round(13.5 * ts), fontWeight: "700", color: p.tp }}>
          {label}
          <Text style={{ color: p.tm, fontWeight: "600" }}> {unit}</Text>
        </Text>
        {btn(-step, "minus")}
        <Text style={{ minWidth: 52, textAlign: "center", fontSize: Math.round(16 * ts), fontWeight: "900", color: p.tp }}>
          {value}
        </Text>
        {btn(step, "plus")}
      </View>
      {hint ? (
        <Text style={{ fontSize: Math.round(11 * ts), color: p.tm, marginTop: -1, marginBottom: 3 }}>{hint}</Text>
      ) : null}
    </>
  );
}

/* ---------------- Device dials + teaching feedback ---------------- */

type NumericSettingKey = Exclude<keyof VentSettings, "mode">;

interface DialCfg {
  key: NumericSettingKey;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  dec: number;
}

/** The adjustable parameters for the current mode, as device dials —
 *  the full Hamilton C3 set for the simulated modes (Round 4): PS,
 *  P ramp and ETS join the original six; P limit and the apnea
 *  backup time complete the device's alarm settings. */
function dialsFor(mode: VentSettings["mode"]): DialCfg[] {
  const primary: DialCfg =
    mode === "pressure"
      ? { key: "pinsp", label: "Pinsp", unit: "cmH₂O", min: 3, max: 35, step: 1, dec: 0 }
      : { key: "vtMlKg", label: "Vt", unit: "mL/kg", min: 2, max: 12, step: 0.5, dec: 1 };
  const list: DialCfg[] = [primary];
  if (mode === "simv") list.push({ key: "ps", label: "PS", unit: "cmH₂O", min: 0, max: 20, step: 1, dec: 0 });
  if (mode !== "volume") list.push({ key: "rampMs", label: "P ramp", unit: "ms", min: 0, max: 300, step: 25, dec: 0 });
  list.push(
    { key: "peep", label: "PEEP", unit: "cmH₂O", min: 0, max: 20, step: 1, dec: 0 },
    { key: "rate", label: "Rate", unit: "/min", min: 8, max: 60, step: 2, dec: 0 },
    { key: "tiSec", label: "Ti", unit: "sec", min: 0.3, max: 1.5, step: 0.1, dec: 1 },
    { key: "fio2", label: "FiO₂", unit: "fraction", min: 0.21, max: 1, step: 0.05, dec: 2 },
    { key: "triggerLMin", label: "Trigger", unit: "L/min", min: 0.5, max: 5, step: 0.5, dec: 1 },
  );
  if (mode === "simv") {
    list.push({ key: "etsPct", label: "ETS", unit: "% flow", min: 5, max: 70, step: 5, dec: 0 });
    list.push({ key: "apneaSec", label: "Apnea", unit: "sec", min: 5, max: 30, step: 5, dec: 0 });
  }
  list.push({ key: "plimit", label: "P limit", unit: "cmH₂O", min: 20, max: 50, step: 1, dec: 0 });
  return list;
}

const clampDial = (cfg: DialCfg, v: number) =>
  Math.round(Math.min(cfg.max, Math.max(cfg.min, v)) * 100) / 100;

/** One circular setting dial on the device frame: cyan arc shows the
 *  value's position in its range; tapping opens its adjuster. */
function Dial({ cfg, value, selected, onPress }: { cfg: DialCfg; value: number; selected: boolean; onPress: () => void }) {
  const frac = Math.min(1, Math.max(0, (value - cfg.min) / (cfg.max - cfg.min)));
  const R = 23;
  const CIRC = 2 * Math.PI * R;
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75} style={{ alignItems: "center", width: 58 }}>
      <Svg width={58} height={58} viewBox="0 0 58 58">
        <Circle cx={29} cy={29} r={27.5} fill={selected ? "#12233B" : "#0B1220"} stroke={selected ? "#22D3EE" : "#54677F"} strokeWidth={1.5} />
        <Circle cx={29} cy={29} r={R} fill="none" stroke="#22314A" strokeWidth={4.5} />
        <Circle
          cx={29} cy={29} r={R} fill="none" stroke="#22D3EE" strokeWidth={4.5} strokeLinecap="round"
          strokeDasharray={`${(frac * CIRC).toFixed(1)} ${CIRC.toFixed(1)}`} transform="rotate(-90 29 29)"
        />
        <SvgText x={29} y={34.5} fontSize={13} fontWeight="800" fill="#F8FAFC" textAnchor="middle">
          {value.toFixed(cfg.dec)}
        </SvgText>
      </Svg>
      <Text style={{ fontSize: 9.5, fontWeight: "800", color: "#263449", marginTop: 1 }}>{cfg.label}</Text>
      <Text style={{ fontSize: 8.5, color: "#5B6B82" }}>{cfg.unit}</Text>
    </TouchableOpacity>
  );
}

/** One large measured numeral on the ventilator display's left edge. */
function DeviceVal({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <View>
      <Text style={{ fontSize: 9, color: "#64748B", fontWeight: "800", letterSpacing: 0.5 }}>{label}</Text>
      <Text style={{ fontSize: 21, color: "#F8FAFC", fontWeight: "900", lineHeight: 24 }}>
        {value}
        <Text style={{ fontSize: 9.5, color: "#94A3B8", fontWeight: "700" }}> {unit}</Text>
      </Text>
    </View>
  );
}

/**
 * ONE short teaching line for a parameter change, derived only from
 * the engine's own before/after values and the case's bands — no new
 * clinical claims, no invented numbers.
 */
function teachLine(key: keyof VentSettings, b: VentResult, a: VentResult, next: VentSettings, c: VentCase): string {
  if (!b.autoPeep && a.autoPeep)
    return `Te is now ${a.teSec.toFixed(2)} s — too short: air trapping (auto-PEEP). Lower the rate or shorten Ti.`;
  if (b.autoPeep && !a.autoPeep)
    return "Air trapping cleared — expiratory flow now returns to zero before the next breath.";
  if (a.pplat > 30 && b.pplat <= 30)
    return `Plateau pressure now ${a.pplat.toFixed(0)} cmH₂O — above the ≤30 limit.`;
  if (a.pplat <= 28 && b.pplat > 28)
    return `Plateau pressure now ${a.pplat.toFixed(0)} cmH₂O — back under the <28 target.`;
  switch (key) {
    case "pinsp":
    case "vtMlKg":
      if (a.vtMlKg > c.vtHigh) return `Vt now ${a.vtMlKg.toFixed(1)} mL/kg — above this case's band (${c.vtTargetLabel}).`;
      if (a.vtMlKg < c.vtLow) return `Vt now ${a.vtMlKg.toFixed(1)} mL/kg — below this case's band (${c.vtTargetLabel}).`;
      return `Vt now ${a.vtMlKg.toFixed(1)} mL/kg (${Math.round(a.vtMl)} mL) — inside this case's band.`;
    case "peep":
      return `MAP now ${a.map.toFixed(1)} cmH₂O (was ${b.map.toFixed(1)}) — watch the blood pressure as PEEP changes.`;
    case "rate":
      return `Minute ventilation now ${a.mvL.toFixed(2)} L/min (was ${b.mvL.toFixed(2)}) — run a step to see PaCO₂ respond.`;
    case "tiSec":
      return `I:E now ${a.ieText} — expiratory time (Te) ${a.teSec.toFixed(2)} s for the lung to empty.`;
    case "fio2":
      return `FiO₂ now ${next.fio2.toFixed(2)} — run a step to see SpO₂ and PaO₂ respond.`;
    case "triggerLMin":
      return next.mode === "simv"
        ? `Flow trigger ${next.triggerLMin} L/min — effective spontaneous rate now ${a.spontRate}/min (a less sensitive trigger misses breaths).`
        : `Flow trigger ${next.triggerLMin} L/min — display-only in this mode in the simulator (wired in SIMV, where it sets how many spontaneous breaths are sensed).`;
    case "ps":
      return `Pressure support ${next.ps} cmH₂O above PEEP: each spontaneous breath now takes ≈ ${a.spontVtMl.toFixed(0)} mL (PS × compliance) — run a step to see PaCO₂ respond.`;
    case "rampMs":
      return `P ramp ${next.rampMs} ms (trace-only in this simulator) — the pressure rise is ${next.rampMs >= 150 ? "gentler" : next.rampMs <= 50 ? "sharper" : "unchanged in feel"}; watch the pressure trace's upstroke.`;
    case "etsPct":
      return `ETS ${next.etsPct}% (trace timing in this simulator) — supported breaths cycle off when their flow decays to ${next.etsPct}% of peak (${next.etsPct >= 25 ? "earlier" : "later"} cycling).`;
    case "plimit":
      return a.peakPressure > next.plimit
        ? `Peak pressure ${a.peakPressure.toFixed(0)} cmH₂O is now ABOVE the P limit (${next.plimit}) — the high-pressure alarm fires.`
        : `P limit ${next.plimit} cmH₂O — peak pressure ${a.peakPressure.toFixed(0)} cmH₂O sits inside it.`;
    case "apneaSec":
      if (a.apnea) return `Apnea alarm: this case's spontaneous pause (${c.apneaPauseSec} s) is longer than the set apnea time (${next.apneaSec} s) — backup breaths continue at the set rate.`;
      return c.apneaPauseSec > 0
        ? `Apnea time ${next.apneaSec} s — this case's longest spontaneous pause is ${c.apneaPauseSec} s, inside the watch.`
        : `Apnea time ${next.apneaSec} s — this case's patient makes no long spontaneous pauses.`;
    case "mode":
      return next.mode === "pressure"
        ? "Pressure control: Ppeak = Pinsp + PEEP, and the Vt follows the lung."
        : "Volume control: the Vt is set directly, and the pressures follow the lung.";
    default:
      return "";
  }
}

export function VentSim({ isDark, onOpenTopic }: { isDark: boolean; onOpenTopic: (id: string) => void }) {
  const ts = useTs();
  const p = palette(isDark);
  const [caseId, setCaseId] = useState(VENT_CASES[0].id);
  const c = VENT_CASES.find((x) => x.id === caseId) ?? VENT_CASES[0];
  const [state, setState] = useState<VentState>(() => initialVentState(VENT_CASES[0]));
  const [ended, setEnded] = useState(false);
  const [selDial, setSelDial] = useState<string | null>(null);
  const [chartTab, setChartTab] = useState<"cxr" | "abg" | "goals">("cxr");
  const [fb, setFb] = useState("");
  const tick = useSweep(!ended);
  const r = useMemo(() => computeVent(c, state), [c, state]);
  const waves = useMemo(() => waveformPoints(c, state, r), [c, state, r]);
  const score = useMemo(() => (ended ? scoreVent(c, state) : null), [ended, c, state]);

  const pickCase = (id: string) => {
    const nc = VENT_CASES.find((x) => x.id === id) ?? VENT_CASES[0];
    setCaseId(id);
    setState(initialVentState(nc));
    setEnded(false);
    setFb("");
    setSelDial(null);
  };
  const set = (patch: Partial<VentSettings>) => {
    // Every control (dials + steppers) routes through here, so the
    // one-line teaching feedback always reflects the engine's
    // before/after values for the change just made.
    const key = Object.keys(patch)[0] as keyof VentSettings;
    const next = { ...state.settings, ...patch };
    // Ti/rate guard (Hamilton enforces a minimum Te): Ti may not
    // consume the whole cycle. Minimum Te 0.2 s in this simulator.
    const maxTi = Math.max(0.3, 60 / next.rate - 0.2);
    if (next.tiSec > maxTi) next.tiSec = Math.round(maxTi * 10) / 10;
    setFb(teachLine(key, r, computeVent(c, { ...state, settings: next }), next, c));
    if (key === "mode") setSelDial(null);
    setState((s) => ({ ...s, settings: next }));
  };
  const runStep = () => {
    setState((s) => advanceVent(c, s));
    if (state.step + 1 >= 4) setEnded(true);
  };

  const deviceAlarms: string[] = [];
  if (r.pip > 35) deviceAlarms.push(`HIGH AIRWAY PRESSURE — Ppeak ${r.pip.toFixed(0)} cmH₂O`);
  if (r.peakPressure > state.settings.plimit) deviceAlarms.push(`HIGH PRESSURE — PEAK ${r.peakPressure.toFixed(0)} ABOVE P LIMIT ${state.settings.plimit} cmH₂O`);
  if (r.apnea) deviceAlarms.push("APNEA — SPONTANEOUS PAUSE LONGER THAN THE SET APNEA TIME (BACKUP BREATHS CONTINUE)");
  if (r.autoPeep) deviceAlarms.push("AUTO-PEEP / AIR TRAPPING — LENGTHEN EXPIRATORY TIME");
  if (r.spo2 < c.spo2Low) deviceAlarms.push(`LOW SpO₂ — ${r.spo2}%`);
  if (r.ph < 7.15) deviceAlarms.push(`SEVERE ACIDOSIS — pH ${r.ph.toFixed(2)}`);
  const deviceWarnings: string[] = [];
  if (r.pplat > 28 && r.pip <= 35) deviceWarnings.push(`HIGH PLATEAU PRESSURE — ${r.pplat.toFixed(0)} cmH₂O (PALICC-2 limit ≤ 28)`);
  if (r.vtMlKg > c.vtHigh) deviceWarnings.push(`HIGH TIDAL VOLUME — ${r.vtMlKg.toFixed(1)} mL/kg`);

  const leakPct = c.id === "rds" ? 8 : 0; // labelled simplification (see report)
  const exhaledVt = Math.round(r.vtMl * (1 - leakPct / 100));

  const st = state.settings;
  const breathSec = 60 / st.rate;
  const selCfg = selDial ? dialsFor(st.mode).find((d) => d.key === selDial) ?? null : null;
  const fbLine =
    fb ||
    (r.autoPeep
      ? "Air trapping now: expiratory flow is cut off before it reaches zero — lengthen Te (lower the rate or shorten Ti)."
      : deviceAlarms[0] ?? deviceWarnings[0] ?? "Settings sit in this case's target zone — run 15 minutes to see the patient respond.");

  return (
    <View style={{ gap: 12 }}>
      <View style={{ backgroundColor: "#7F1D1D", borderRadius: 12, padding: 12 }}>
        <Text style={{ color: "#FECACA", fontWeight: "900", fontSize: Math.round(14 * ts), textAlign: "center" }}>
          FOR TRAINING ONLY — SIMPLIFIED MODEL. NOT FOR PATIENT CARE.
        </Text>
      </View>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Ventilator Simulator — Cases</CTitle>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7 }}>
          {VENT_CASES.map((x) => (
            <TouchableOpacity
              key={x.id}
              onPress={() => pickCase(x.id)}
              activeOpacity={0.75}
              style={{
                borderRadius: 10, borderWidth: 1.5, paddingHorizontal: 11, paddingVertical: 8,
                borderColor: x.id === caseId ? ACCENT : p.border,
                backgroundColor: x.id === caseId ? ACCENT + "18" : p.chipBg,
              }}
            >
              <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: p.tp }}>{x.title}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={{ fontSize: Math.round(13 * ts), color: p.tp, lineHeight: Math.round(18 * ts), marginTop: 10 }}>
          {c.ageLabel} · {c.weightKg} kg — {c.story}
        </Text>
        <Text style={{ fontSize: Math.round(12 * ts), color: "#D97706", marginTop: 6 }}>
          Starting point: {c.initialNote}
        </Text>
        <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 8 }}>
          Chest film: open the "Chest X-ray" tab in the chart strip under the ventilator scene below.
        </Text>
      </CCard>

      {/* ICU bay scene — ventilator device + circuit + patient +
          vitals monitor, composed on one shared background */}
      <View style={{ backgroundColor: "#0D1522", borderRadius: 16, padding: 10, gap: 8 }}>
        {/* Ventilator device: silver-grey frame, near-black display */}
        <View style={{ backgroundColor: "#B8C1CE", borderRadius: 14, padding: 8, gap: 8 }}>
          <View style={{ backgroundColor: MONITOR_BG, borderRadius: 10, padding: 9, gap: 7 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontSize: Math.round(11 * ts), color: "#F8FAFC", fontWeight: "900", letterSpacing: 0.5 }}>
                {st.mode === "pressure" ? "PCV+ — PRESSURE CONTROL" : st.mode === "simv" ? "SIMV — VC + SPONTANEOUS" : "(S)CMV — VOLUME CONTROL"}
              </Text>
              <Text style={{ fontSize: Math.round(10 * ts), color: "#64748B", fontWeight: "700" }}>SIM {state.step * 15}/60 MIN</Text>
            </View>
            <AlarmBanner alarms={deviceAlarms} warnings={deviceWarnings} />
            <View style={{ flexDirection: "row", gap: 9 }}>
              {/* Measured values — large numerals down the left edge */}
              <View style={{ width: 84, justifyContent: "space-between", paddingVertical: 2 }}>
                <DeviceVal label="Ppeak" value={r.pip.toFixed(0)} unit="cmH₂O" />
                <DeviceVal label="VTe" value={String(exhaledVt)} unit="mL" />
                <DeviceVal label="VTe/kg" value={(exhaledVt / c.weightKg).toFixed(1)} unit="mL/kg" />
                <DeviceVal label="MV" value={r.mvL.toFixed(2)} unit="L/min" />
                <DeviceVal label="MAP" value={r.map.toFixed(1)} unit="cmH₂O" />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <SweepTrace points={waves.pressure} color="#FACC15" tick={tick} height={40} min={0} max={Math.max(30, r.pip + 5)} scale cycleSec={3 * breathSec} windowSec={2.4 * breathSec} />
                <Text style={{ color: "#FACC15", fontSize: 10, fontWeight: "800" }}>PRESSURE cmH₂O</Text>
                <SweepTrace points={waves.flow} color="#38BDF8" tick={tick} height={40} min={-85} max={85} scale cycleSec={3 * breathSec} windowSec={2.4 * breathSec} />
                <Text style={{ color: "#38BDF8", fontSize: 10, fontWeight: "800" }}>FLOW</Text>
                <SweepTrace points={waves.volume} color="#4ADE80" tick={tick} height={36} min={0} max={Math.max(10, r.vtMl * (r.autoPeep ? 1.5 : 1.2))} scale cycleSec={3 * breathSec} windowSec={2.4 * breathSec} />
                <Text style={{ color: "#4ADE80", fontSize: 10, fontWeight: "800" }}>VOLUME mL</Text>
              </View>
            </View>
          </View>
          {/* Setting dials along the bottom of the device */}
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 6 }}>
            {dialsFor(st.mode).map((cfg) => (
              <Dial
                key={cfg.key}
                cfg={cfg}
                value={st[cfg.key]}
                selected={selDial === cfg.key}
                onPress={() => setSelDial(selDial === cfg.key ? null : cfg.key)}
              />
            ))}
          </View>
          {selCfg ? (
            <View style={{ backgroundColor: "#0B1220", borderRadius: 9, paddingHorizontal: 10, paddingVertical: 7, flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Text style={{ color: "#7DD3FC", fontWeight: "800", fontSize: Math.round(12 * ts), flex: 1 }}>
                {selCfg.label} <Text style={{ color: "#64748B", fontWeight: "600" }}>{selCfg.unit}</Text>
              </Text>
              <TouchableOpacity
                onPress={() => set({ [selCfg.key]: clampDial(selCfg, st[selCfg.key] - selCfg.step) } as Partial<VentSettings>)}
                activeOpacity={0.75}
                style={{ width: 38, height: 38, borderRadius: 9, backgroundColor: "#1E293B", alignItems: "center", justifyContent: "center" }}
              >
                <Feather name="minus" size={17} color="#F8FAFC" />
              </TouchableOpacity>
              <Text style={{ color: "#F8FAFC", fontWeight: "900", fontSize: Math.round(17 * ts), minWidth: 50, textAlign: "center" }}>
                {st[selCfg.key].toFixed(selCfg.dec)}
              </Text>
              <TouchableOpacity
                onPress={() => set({ [selCfg.key]: clampDial(selCfg, st[selCfg.key] + selCfg.step) } as Partial<VentSettings>)}
                activeOpacity={0.75}
                style={{ width: 38, height: 38, borderRadius: 9, backgroundColor: "#1E293B", alignItems: "center", justifyContent: "center" }}
              >
                <Feather name="plus" size={17} color="#F8FAFC" />
              </TouchableOpacity>
            </View>
          ) : null}
          {/* One-line teaching feedback for the last change */}
          <View style={{ backgroundColor: "#0B1220", borderRadius: 9, paddingHorizontal: 10, paddingVertical: 7, borderLeftWidth: 3, borderLeftColor: "#22D3EE" }}>
            <Text style={{ color: "#BAE6FD", fontSize: Math.round(11.5 * ts), fontWeight: "600" }}>{fbLine}</Text>
          </View>
        </View>

        {/* Circuit tubing running from the device down to the patient */}
        <Svg viewBox="0 0 320 40" width="100%" height={40}>
          <Path d="M 252 0 C 246 14 262 22 288 29 C 298 32 308 34 318 37" fill="none" stroke="#C7D3E0" strokeWidth={8.5} opacity={0.45} strokeLinecap="round" />
          <Path d="M 252 0 C 246 14 262 22 288 29 C 298 32 308 34 318 37" fill="none" stroke="#8499B1" strokeWidth={8.5} opacity={0.4} strokeDasharray="3.5 4.5" strokeLinecap="round" />
          <Path d="M 252 0 C 246 14 262 22 288 29 C 298 32 308 34 318 37" fill="none" stroke="#EDF3F9" strokeWidth={2} opacity={0.7} strokeLinecap="round" />
        </Svg>

        {/* The patient, connected to the circuit */}
        <PatientSchematic spo2={r.spo2} rate={st.rate} tiSec={st.tiSec} tick={tick} />

        {/* Vitals monitor device */}
        <View style={{ backgroundColor: "#0A1830", borderRadius: 12, padding: 9, flexDirection: "row", gap: 10, alignItems: "center" }}>
          <View>
            <Text style={{ color: HR_GREEN, fontSize: 10, fontWeight: "800" }}>HR</Text>
            <Text style={{ color: HR_GREEN, fontSize: 26, fontWeight: "900", lineHeight: 29 }}>{r.hr}<Text style={{ fontSize: 10 }}> bpm</Text></Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <SweepTrace points={ecgCycle("sinus")} color={HR_GREEN} tick={tick} height={24} min={-30} max={100} cycleSec={60 / Math.max(30, r.hr)} windowSec={3} />
            <SweepTrace points={plethCycle(r.spo2, 55)} color={SPO2_CYAN} tick={tick} height={24} min={0} max={80} cycleSec={60 / Math.max(30, r.hr)} windowSec={3} />
          </View>
          <View>
            <Text style={{ color: SPO2_CYAN, fontSize: 10, fontWeight: "800" }}>SpO₂</Text>
            <Text style={{ color: SPO2_CYAN, fontSize: 26, fontWeight: "900", lineHeight: 29 }}>{r.spo2}<Text style={{ fontSize: 10 }}> %</Text></Text>
          </View>
        </View>

        {/* Set-vs-measured detail strip (C3 conventions) */}
        <View style={{ gap: 3 }}>
          {[
            ["Mode (C3 style)", st.mode === "volume" ? "(S)CMV — volume control" : st.mode === "simv" ? "SIMV — volume control + spontaneous" : "PCV+ — pressure control"],
            ["Vt set / exhaled", st.mode === "volume" ? `${Math.round(st.vtMlKg * c.weightKg)} mL / ${exhaledVt} mL (${(exhaledVt / c.weightKg).toFixed(1)} mL/kg exhaled)` : `— / ${exhaledVt} mL (${(exhaledVt / c.weightKg).toFixed(1)} mL/kg exhaled)`],
            ["f set / f total", `${st.rate} / ${r.totalRate} per min`],
            ["I:E (from f + Ti)", r.ieText],
            ["Trigger (flow)", `${st.triggerLMin} L/min`],
            ["Ppeak / Pplat", st.mode === "pressure" ? `${r.pip.toFixed(0)} (= Pinsp ${st.pinsp} + PEEP ${st.peep}) / ${r.pplat.toFixed(0)} cmH₂O` : `${r.pip.toFixed(0)} / ${r.pplat.toFixed(0)} cmH₂O`],
            ["PEEP / MAP", `${st.peep} cmH₂O / ${r.map.toFixed(1)} cmH₂O`],
            ["Driving pressure", `${r.driving.toFixed(0)} cmH₂O (target ≤ 15)`],
            ...(st.mode === "simv" ? [["PS / spont Vt", `${st.ps} cmH₂O above PEEP / ≈ ${r.spontVtMl.toFixed(0)} mL × ${r.spontRate}/min (ETS ${st.etsPct}%)`] as [string, string]] : []),
            ...(st.mode !== "volume" ? [["P ramp", `${st.rampMs} ms`] as [string, string]] : []),
            ["P limit / peak pressure", `${st.plimit} cmH₂O / ${r.peakPressure.toFixed(0)} cmH₂O`],
            ["Apnea time", `${st.apneaSec} s${r.apnea ? " — ALARM: pause exceeds it" : ""}`] as [string, string],
            ...(leakPct ? [["Leak (model)", `${leakPct}%`] as [string, string]] : []),
          ].map(([k, v]) => (
            <View key={k} style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
              <Text style={{ color: "#94A3B8", fontSize: 12, fontWeight: "700" }}>{k}</Text>
              <Text style={{ flex: 1, textAlign: "right", color: "#F1F5F9", fontSize: 12.5, fontWeight: "700" }}>{v}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Chart strip — X-ray viewer / ABG / case goals */}
      <View style={{ flexDirection: "row", gap: 6 }}>
        {([["cxr", "Chest X-ray"], ["abg", "ABG"], ["goals", "Case goals"]] as const).map(([key, label]) => (
          <TouchableOpacity
            key={key}
            onPress={() => setChartTab(key)}
            activeOpacity={0.75}
            style={{ flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: "center", backgroundColor: chartTab === key ? ACCENT : p.chipBg, borderWidth: 1, borderColor: chartTab === key ? ACCENT : p.border }}
          >
            <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: chartTab === key ? "#fff" : p.tm }}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {chartTab === "cxr" ? (
        <CCard isDark={isDark}>
          <CxrPanel c={c} isDark={isDark} />
        </CCard>
      ) : chartTab === "abg" ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color={ACCENT}>ABG (simulated)</CTitle>
          <Text style={{ fontSize: Math.round(13.5 * ts), color: p.tp, fontWeight: "700" }}>
            pH {r.ph.toFixed(2)} · PaCO₂ {r.paco2.toFixed(0)} · PaO₂ {r.pao2.toFixed(0)} · HCO₃ {c.hco3} · SpO₂ {r.spo2}%
          </Text>
          <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 4 }}>
            Model gas at step {state.step} {state.step === 0 ? "(starting settings)" : ""} — in this simplified simulator the gas is recomputed immediately from the current settings (recruitment/compliance evolve over the 15-minute steps). In a real patient, allow time after a change before re-checking a gas.
          </Text>
        </CCard>
      ) : (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color={ACCENT}>Case goals</CTitle>
          <Text style={{ fontSize: Math.round(13 * ts), color: p.tp, fontWeight: "600" }}>SpO₂ target: {c.spo2TargetLabel}</Text>
          <Text style={{ fontSize: Math.round(13 * ts), color: p.tp, fontWeight: "600", marginTop: 2 }}>Tidal volume: {c.vtTargetLabel}</Text>
          <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 6 }}>
            Pass mark: score ≥ 70 at the end of the case with no active alarms. Engine watch-points: plateau ≤ 28 · driving ≤ 15 · Te long enough for the lung to empty.
          </Text>
        </CCard>
      )}

      {/* Controls */}
      {!ended ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color={ACCENT}>Ventilator Controls</CTitle>
          <View style={{ flexDirection: "row", gap: 8, marginBottom: 6 }}>
            {(["volume", "simv", "pressure"] as const).map((m) => (
              <TouchableOpacity
                key={m}
                onPress={() => set({ mode: m })}
                activeOpacity={0.75}
                style={{
                  flex: 1, borderRadius: 10, borderWidth: 1.5, paddingVertical: 10, alignItems: "center",
                  borderColor: state.settings.mode === m ? ACCENT : p.border,
                  backgroundColor: state.settings.mode === m ? ACCENT + "18" : p.chipBg,
                }}
              >
                <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: p.tp }}>
                  {m === "volume" ? "(S)CMV" : m === "simv" ? "SIMV" : "PCV+"}
                </Text>
                <Text style={{ fontSize: Math.round(10.5 * ts), color: p.tm }}>
                  {m === "pressure" ? "pressure control" : m === "simv" ? "VC + spontaneous" : "volume control"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginBottom: 4 }}>
            Machine face modelled on Hamilton C3 conventions (Pinsp above PEEP, (S)CMV / SIMV / PCV+ naming, set-vs-measured layout) — functional conventions only; no Hamilton graphics or logos. Hamilton is a trademark of Hamilton Medical; this simulator is not affiliated with or endorsed by them.
          </Text>
          {state.settings.mode === "simv" ? (
            <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginBottom: 4 }}>
              SIMV: this case adds {c.spontRate} spontaneous breaths/min on top of the set rate (f total {r.totalRate}/min). Each is pressure-supported at PS {state.settings.ps} cmH₂O above PEEP — ≈ {Math.round(r.spontVtMl)} mL per breath in this simplified model (PS × the case compliance), cycling off at ETS {state.settings.etsPct}% of peak flow.
            </Text>
          ) : null}
          <Stepper isDark={isDark} label="FiO₂" unit="" value={state.settings.fio2} step={0.05} min={0.21} max={1} onChange={(v) => set({ fio2: v })} />
          <Stepper isDark={isDark} label="PEEP" unit="cmH₂O" value={state.settings.peep} step={1} min={0} max={20} onChange={(v) => set({ peep: v })} />
          {state.settings.mode === "pressure" ? (
            <Stepper isDark={isDark} label="Pinsp (above PEEP)" unit="cmH₂O" value={state.settings.pinsp} step={1} min={3} max={35} onChange={(v) => set({ pinsp: v })} />
          ) : (
            <Stepper isDark={isDark} label="Vt" unit="mL/kg" value={state.settings.vtMlKg} step={0.5} min={2} max={12} onChange={(v) => set({ vtMlKg: v })} hint={`= ${Math.round(state.settings.vtMlKg * c.weightKg)} mL for this ${c.weightKg} kg child`} />
          )}
          <Stepper isDark={isDark} label="f (set rate)" unit="/min" value={state.settings.rate} step={2} min={8} max={60} onChange={(v) => set({ rate: v })} />
          <Stepper isDark={isDark} label="Ti" unit="s" value={state.settings.tiSec} step={0.1} min={0.3} max={1.5} onChange={(v) => set({ tiSec: v })} />
          <Stepper isDark={isDark} label="Trigger (flow)" unit="L/min" value={state.settings.triggerLMin} step={0.5} min={0.5} max={5} onChange={(v) => set({ triggerLMin: v })} hint={state.settings.mode === "simv" ? "Wired in SIMV: a higher (less sensitive) trigger misses spontaneous breaths." : "Display-only in this mode in the simulator; wired in SIMV."} />
          {state.settings.mode === "simv" ? (
            <>
              <Stepper isDark={isDark} label="Pressure support (PS)" unit="cmH₂O above PEEP" value={state.settings.ps} step={1} min={0} max={20} onChange={(v) => set({ ps: v })} hint={`≈ ${Math.round(r.spontVtMl)} mL per spontaneous breath (PS × case compliance, simplified model)`} />
              <Stepper isDark={isDark} label="ETS" unit="% of peak flow" value={state.settings.etsPct} step={5} min={5} max={70} onChange={(v) => set({ etsPct: v })} hint="Trace timing in this simulator: supported breaths cycle off when inspiratory flow decays to this share of its peak." />
              <Stepper isDark={isDark} label="Apnea time" unit="s" value={state.settings.apneaSec} step={5} min={5} max={30} onChange={(v) => set({ apneaSec: v })} hint={c.apneaPauseSec > 0 ? `This case's longest spontaneous pause is ${c.apneaPauseSec} s — a shorter set time alarms.` : "Backup watch on spontaneous breathing (this case makes no long pauses)."} />
            </>
          ) : null}
          {state.settings.mode !== "volume" ? (
            <Stepper isDark={isDark} label="P ramp (rise time)" unit="ms" value={state.settings.rampMs} step={25} min={0} max={300} onChange={(v) => set({ rampMs: v })} hint="Trace-only in this simulator: how fast pressure climbs to its set level — watch the pressure trace's upstroke." />
          ) : null}
          <Stepper isDark={isDark} label="P limit (alarm)" unit="cmH₂O" value={state.settings.plimit} step={1} min={20} max={50} onChange={(v) => set({ plimit: v })} hint={`Peak pressure now ${r.peakPressure.toFixed(0)} cmH₂O (mandatory peak vs PEEP + PS).`} />
          <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginTop: 4 }}>
            Expiratory time (Te): {r.teSec.toFixed(2)} s{r.autoPeep ? " — too short: air trapping" : ""}
          </Text>
          <View style={{ gap: 6, marginTop: 8 }}>
            {[...r.alarms, ...r.warnings].map((w, i) => (
              <Text key={i} style={{ fontSize: Math.round(12.5 * ts), color: i < r.alarms.length ? "#DC2626" : "#D97706", lineHeight: Math.round(17 * ts) }}>
                {i < r.alarms.length ? "▲▲ " : "▲ "}{w}
              </Text>
            ))}
          </View>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
            <TouchableOpacity
              onPress={runStep}
              activeOpacity={0.8}
              style={{ flex: 1.4, backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 13, alignItems: "center" }}
            >
              <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>
                ▶ Run 15 Minutes (step {Math.min(state.step + 1, 4)}/4)
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setEnded(true)}
              activeOpacity={0.75}
              style={{ flex: 1, borderRadius: 12, borderWidth: 1.5, borderColor: p.border, backgroundColor: p.chipBg, paddingVertical: 13, alignItems: "center" }}
            >
              <Text style={{ fontWeight: "800", fontSize: Math.round(13.5 * ts), color: p.tp }}>End Case &amp; Score</Text>
            </TouchableOpacity>
          </View>
        </CCard>
      ) : null}

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Vent Calculations — Live</CTitle>
        <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginBottom: 8 }}>
          Every value below is computed with the real formula, live from the current settings — the same
          formulas as the Vent Calculations tool in the Ventilation hub.
        </Text>
        <View style={{ gap: 5 }}>
          {[
            ["Ppeak (PC) = Pinsp + PEEP", state.settings.mode === "pressure" ? `${state.settings.pinsp} + ${state.settings.peep} = ${r.pip.toFixed(0)} cmH₂O` : `measured ${r.pip.toFixed(0)} cmH₂O (volume mode)`],
            ["Minute ventilation = f × Vt ÷ 1000", r.spontRate > 0 ? `${st.rate} × ${Math.round(r.vtMl)} + ${r.spontRate} × ${Math.round(r.spontVtMl)} mL (supported) = ${r.mvL.toFixed(2)} L/min` : `${r.totalRate} × ${Math.round(r.vtMl)} mL = ${r.mvL.toFixed(2)} L/min`],
            ["Alveolar MV = (Vt − Vd) × f ÷ 1000", r.spontRate > 0 ? `(${Math.round(r.vtMl)} − ${r.vdMl}) × ${st.rate} + (${Math.round(r.spontVtMl)} − ${r.vdMl}) × ${r.spontRate} = ${r.vaL.toFixed(2)} L/min` : `(${Math.round(r.vtMl)} − ${r.vdMl}) × ${r.totalRate} = ${r.vaL.toFixed(2)} L/min`],
            ["Dead space ≈ 2 mL/kg (simulator model assumption, not a patient target)", `${r.anatomicVdMl.toFixed(0)} mL anatomic · ${r.vdMl} mL total model (incl. circuit/HME) · Vd/Vt ${r.vdVt.toFixed(2)}`],
            ["MAP = Ti/(Ti+Te) × (Ppeak − PEEP) + PEEP", `${r.map.toFixed(1)} cmH₂O`],
            ["Static compliance = Vt ÷ (Pplat − PEEP)", `${r.cstat.toFixed(1)} mL/cmH₂O`],
            ["Dynamic compliance = Vt ÷ (Ppeak − PEEP)", `${r.cdyn.toFixed(1)} mL/cmH₂O`],
            ["Resistance = (Ppeak − Pplat) ÷ Flow", `${r.resistance.toFixed(1)} cmH₂O/L/s (flow ${r.flowLs.toFixed(2)} L/s = Vt ÷ Ti)`],
            ["Oxygenation index = MAP × FiO₂ × 100 ÷ PaO₂", `${r.oi.toFixed(1)}`],
            ["P/F ratio = PaO₂ ÷ FiO₂", `${r.pf.toFixed(0)}`],
            ["I:E from f + Ti (cycle = 60 ÷ f)", `${r.ieText} · Te ${r.teSec.toFixed(2)} s`],
            ["RSBI = f ÷ Vt (L) — weaning context only", `${(r.totalRate / (r.vtMl / 1000)).toFixed(0)} /min/L (spontaneous-breathing index; shown for context, not scored)`],
          ].map(([k, v]) => (
            <View key={k} style={{ flexDirection: "row", gap: 8 }}>
              <Text style={{ flex: 1.2, fontSize: Math.round(12 * ts), fontWeight: "700", color: p.tp }}>{k}</Text>
              <Text style={{ flex: 1, fontSize: Math.round(12 * ts), color: p.tm }}>{v}</Text>
            </View>
          ))}
        </View>
      </CCard>

      {/* Score */}
      {score ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color={score.passed ? "#16A34A" : "#DC2626"}>
            {`Case Score — ${score.score} / 100 ${score.passed ? "· PASSED" : ""}`}
          </CTitle>
          <View style={{ gap: 6 }}>
            {score.feedback.map((f, i) => (
              <Text key={i} style={{ fontSize: Math.round(13 * ts), lineHeight: Math.round(18 * ts), color: p.tp }}>{f}</Text>
            ))}
          </View>
          <TouchableOpacity
            onPress={() => onOpenTopic(c.hintTopicId)}
            activeOpacity={0.75}
            style={{ marginTop: 12, flexDirection: "row", alignItems: "center", gap: 6 }}
          >
            <Feather name="book-open" size={15} color={ACCENT} />
            <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: ACCENT }}>
              Review: {c.hintLabel} + the Vent Starter Card
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => pickCase(caseId)}
            activeOpacity={0.8}
            style={{ backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 12, alignItems: "center", marginTop: 12 }}
          >
            <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Restart Case</Text>
          </TouchableOpacity>
        </CCard>
      ) : null}

      <CRef isDark={isDark}>
        Simplified training model. Thresholds (plateau ≤ 28, driving ≤ 15, Vt bands, SpO₂ bands, pH floor 7.20)
        are PALICC-2 (Harriet Lane 24e sets no Vt/plateau targets) and the Vent Starter card;
        per-case lung numbers are teaching approximations, not patient data.
      </CRef>
    </View>
  );
}
