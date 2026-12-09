/**
 * Ventilator Simulator (Training) — OPENPediatrics-style case practice,
 * ORIGINAL implementation and graphics (concept only; nothing copied).
 *
 * The physiology is the transparent, deterministic, rule-based model
 * in lib/ventSim.ts — every threshold traces to the app's Ventilator
 * module / Vent Starter data; simplifications are labelled in the
 * build report. Presentation follows a real ICU monitor/ventilator:
 * dark screen, colour-coded values, sweeping pressure/flow traces, a
 * breathing schematic patient, set-vs-measured ventilator face and a
 * device-style alarm banner.
 *
 * FOR TRAINING ONLY — SIMPLIFIED MODEL. NOT FOR PATIENT CARE.
 */
import React, { useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import Svg, { Circle, Ellipse, Line, Path, Rect, Text as SvgText } from "react-native-svg";

import { CCard, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import {
  VENT_CASES,
  advanceVent,
  computeVent,
  initialVentState,
  scoreVent,
  waveformPoints,
  type VentCase,
  type VentSettings,
  type VentState,
} from "@/lib/ventSim";
import { AlarmBanner, HR_GREEN, MONITOR_BG, SPO2_CYAN, SweepTrace, skinColor, useSweep } from "./SimMonitor";

const ACCENT = "#0891B2";

function CxrSchematic({ c, isDark }: { c: VentCase; isDark: boolean }) {
  const bone = isDark ? "#CBD5E1" : "#64748B";
  const lung = "#1F2937";
  const white = isDark ? "#E2E8F0" : "#CBD5E1";
  return (
    <Svg viewBox="0 0 320 180" width="100%" height={180} style={{ backgroundColor: "#0B0F14", borderRadius: 10 }}>
      {/* ribs */}
      {[0, 1, 2, 3, 4].map((i) => (
        <Path key={i} d={`M${70 - i * 4} ${45 + i * 24} C 110 ${30 + i * 24}, 210 ${30 + i * 24}, ${250 + i * 4} ${45 + i * 24}`} fill="none" stroke={bone} strokeWidth={3} opacity={0.5} />
      ))}
      {/* lungs */}
      <Path d="M150 40 C 120 45, 105 80, 112 118 C 116 142, 132 150, 148 148 Z" fill={c.cxr === "ards" || c.cxr === "rds" ? white : lung} opacity={c.cxr === "ards" || c.cxr === "rds" ? 0.85 : 1} stroke={bone} strokeWidth={1} />
      <Path d="M170 40 C 200 45, 215 80, 208 118 C 204 142, 188 150, 172 148 Z" fill={c.cxr === "ards" || c.cxr === "rds" ? white : lung} opacity={c.cxr === "ards" || c.cxr === "rds" ? 0.85 : 1} stroke={bone} strokeWidth={1} />
      {c.cxr === "consolidation" && (
        <Path d="M170 90 C 195 92, 208 105, 206 122 C 204 140, 190 148, 174 146 Z" fill={white} opacity={0.9} />
      )}
      {c.cxr === "hyperinflation" && (
        <>
          <Path d="M105 150 C 140 138, 180 138, 215 150" fill="none" stroke={bone} strokeWidth={2.5} />
          <SvgText x={160} y={168} fontSize={9} fill={bone} textAnchor="middle">flattened diaphragms</SvgText>
        </>
      )}
      {c.cxr !== "hyperinflation" && (
        <Path d="M105 148 C 140 128, 180 128, 215 148" fill="none" stroke={bone} strokeWidth={2.5} />
      )}
      {c.cxr === "postop" && (
        <>
          <Line x1={160} y1={20} x2={160} y2={95} stroke="#F59E0B" strokeWidth={2} />
          <Line x1={120} y1={150} x2={105} y2={172} stroke="#38BDF8" strokeWidth={2.5} />
          <Line x1={200} y1={150} x2={215} y2={172} stroke="#38BDF8" strokeWidth={2.5} />
          <Rect x={148} y={88} width={24} height={18} rx={3} fill="none" stroke={bone} strokeWidth={1.2} />
        </>
      )}
      <SvgText x={160} y={16} fontSize={10} fill={bone} textAnchor="middle" fontWeight="700">CHEST X-RAY — SCHEMATIC</SvgText>
    </Svg>
  );
}

function PatientSchematic({ spo2, rate, tiSec, tick }: { spo2: number; rate: number; tiSec: number; tick: number }) {
  const cycleTicks = Math.max(4, Math.round(60 / rate / 0.12));
  const phase = (tick % cycleTicks) / cycleTicks;
  const tTotal = 60 / rate;
  const inspFrac = Math.min(0.6, tiSec / tTotal);
  const rise = phase < inspFrac ? Math.sin((phase / inspFrac) * Math.PI * 0.5) : Math.exp(-3 * (phase - inspFrac));
  const skin = skinColor(spo2);
  return (
    <Svg viewBox="0 0 200 120" width="100%" height={110}>
      <Circle cx={100} cy={26} r={17} fill={skin} stroke="#475569" strokeWidth={1.2} />
      <Rect x={70} y={46} width={60} height={52} rx={14} fill="#334155" />
      <Ellipse cx={100} cy={70 - rise * 4} rx={24 - rise * 1.5} ry={15 + rise * 3.5} fill={skin} opacity={0.9} />
      <Path d="M100 43 C 100 55, 100 60, 100 64" stroke="#94A3B8" strokeWidth={2.5} fill="none" />
      <SvgText x={100} y={114} fontSize={9} fill="#94A3B8" textAnchor="middle">
        {spo2 >= 95 ? "pink, well perfused" : spo2 >= 90 ? "pale" : spo2 >= 85 ? "dusky" : "cyanosed"} — schematic patient
      </SvgText>
    </Svg>
  );
}

function Stepper({
  label, value, unit, onChange, step, min, max, isDark,
}: {
  label: string; value: number; unit: string; onChange: (v: number) => void;
  step: number; min: number; max: number; isDark: boolean;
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
  );
}

export function VentSim({ isDark, onOpenTopic }: { isDark: boolean; onOpenTopic: (id: string) => void }) {
  const ts = useTs();
  const p = palette(isDark);
  const [caseId, setCaseId] = useState(VENT_CASES[0].id);
  const c = VENT_CASES.find((x) => x.id === caseId) ?? VENT_CASES[0];
  const [state, setState] = useState<VentState>(() => initialVentState(VENT_CASES[0]));
  const [ended, setEnded] = useState(false);
  const tick = useSweep(!ended);
  const r = useMemo(() => computeVent(c, state), [c, state]);
  const waves = useMemo(() => waveformPoints(c, state, r), [c, state, r]);
  const score = useMemo(() => (ended ? scoreVent(c, state) : null), [ended, c, state]);

  const pickCase = (id: string) => {
    const nc = VENT_CASES.find((x) => x.id === id) ?? VENT_CASES[0];
    setCaseId(id);
    setState(initialVentState(nc));
    setEnded(false);
  };
  const set = (patch: Partial<VentSettings>) =>
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  const runStep = () => {
    setState((s) => advanceVent(c, s));
    if (state.step + 1 >= 4) setEnded(true);
  };

  const deviceAlarms: string[] = [];
  if (r.pip > 35) deviceAlarms.push(`HIGH AIRWAY PRESSURE — Ppeak ${r.pip.toFixed(0)} cmH₂O`);
  if (r.autoPeep) deviceAlarms.push("AUTO-PEEP / AIR TRAPPING — LENGTHEN EXPIRATORY TIME");
  if (r.spo2 < c.spo2Low) deviceAlarms.push(`LOW SpO₂ — ${r.spo2}%`);
  if (r.ph < 7.15) deviceAlarms.push(`SEVERE ACIDOSIS — pH ${r.ph.toFixed(2)}`);
  const deviceWarnings: string[] = [];
  if (r.pplat > 28 && r.pip <= 35) deviceWarnings.push(`HIGH PLATEAU PRESSURE — ${r.pplat.toFixed(0)} cmH₂O (limit < 28)`);
  if (r.vtMlKg > c.vtHigh) deviceWarnings.push(`HIGH TIDAL VOLUME — ${r.vtMlKg.toFixed(1)} mL/kg`);

  const leakPct = c.id === "rds" ? 8 : 0; // labelled simplification (see report)
  const exhaledVt = Math.round(r.vtMl * (1 - leakPct / 100));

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
        <View style={{ marginTop: 10 }}>
          <CxrSchematic c={c} isDark={isDark} />
          <Text style={{ fontSize: Math.round(11 * ts), color: p.tm, textAlign: "center", marginTop: 4 }}>
            {c.cxrCaption} — original schematic, not a real radiograph.
          </Text>
        </View>
      </CCard>

      {/* Monitor */}
      <View style={{ backgroundColor: MONITOR_BG, borderRadius: 14, padding: 12, gap: 8 }}>
        <AlarmBanner alarms={deviceAlarms} warnings={deviceWarnings} />
        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1.5 }}>
            <SweepTrace points={waves.pressure} color="#FACC15" tick={tick} height={40} min={0} max={Math.max(30, r.pip + 5)} />
            <Text style={{ color: "#FACC15", fontSize: 10, fontWeight: "800" }}>PRESSURE</Text>
            <SweepTrace points={waves.flow} color="#38BDF8" tick={tick} height={40} min={-85} max={85} />
            <Text style={{ color: "#38BDF8", fontSize: 10, fontWeight: "800" }}>FLOW</Text>
          </View>
          <View style={{ width: 108, gap: 6 }}>
            <View>
              <Text style={{ color: HR_GREEN, fontSize: 10, fontWeight: "800" }}>HR</Text>
              <Text style={{ color: HR_GREEN, fontSize: 26, fontWeight: "900", lineHeight: 29 }}>{r.hr}<Text style={{ fontSize: 10 }}> bpm</Text></Text>
            </View>
            <View>
              <Text style={{ color: SPO2_CYAN, fontSize: 10, fontWeight: "800" }}>SpO₂</Text>
              <Text style={{ color: SPO2_CYAN, fontSize: 26, fontWeight: "900", lineHeight: 29 }}>{r.spo2}<Text style={{ fontSize: 10 }}> %</Text></Text>
            </View>
            <View>
              <Text style={{ color: "#E2E8F0", fontSize: 10, fontWeight: "800" }}>SIM TIME</Text>
              <Text style={{ color: "#E2E8F0", fontSize: 16, fontWeight: "800" }}>{state.step * 15} / 60 min</Text>
            </View>
          </View>
        </View>
        <PatientSchematic spo2={r.spo2} rate={state.settings.rate} tiSec={state.settings.tiSec} tick={tick} />
        {/* Ventilator face: set vs measured */}
        <View style={{ borderTopWidth: 1, borderTopColor: "#1E293B", paddingTop: 8, gap: 3 }}>
          {[
            ["Mode (C3 style)", state.settings.mode === "volume" ? "(S)CMV — volume control" : state.settings.mode === "simv" ? "SIMV — volume control + spontaneous" : "PCV — pressure control"],
            ["Vt set / exhaled", state.settings.mode === "volume" ? `${Math.round(state.settings.vtMlKg * c.weightKg)} mL / ${exhaledVt} mL (${r.vtMlKg.toFixed(1)} mL/kg)` : `— / ${exhaledVt} mL (${r.vtMlKg.toFixed(1)} mL/kg)`],
            ["f set / f total", `${state.settings.rate} / ${r.totalRate} per min`],
            ["I:E (from f + Ti)", r.ieText],
            ["Trigger (flow)", `${state.settings.triggerLMin} L/min`],
            ["Ppeak / Pplat", state.settings.mode === "pressure" ? `${r.pip.toFixed(0)} (= Pinsp ${state.settings.pinsp} + PEEP ${state.settings.peep}) / ${r.pplat.toFixed(0)} cmH₂O` : `${r.pip.toFixed(0)} / ${r.pplat.toFixed(0)} cmH₂O`],
            ["PEEP / MAP", `${state.settings.peep} cmH₂O / ${r.map.toFixed(1)} cmH₂O`],
            ["Driving pressure", `${r.driving.toFixed(0)} cmH₂O (target ≤ 15)`],
            ...(leakPct ? [["Leak (model)", `${leakPct}%`] as [string, string]] : []),
          ].map(([k, v]) => (
            <View key={k} style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: "#94A3B8", fontSize: 12, fontWeight: "700" }}>{k}</Text>
              <Text style={{ color: "#F1F5F9", fontSize: 12.5, fontWeight: "700" }}>{v}</Text>
            </View>
          ))}
        </View>
        {/* ABG */}
        <View style={{ borderTopWidth: 1, borderTopColor: "#1E293B", paddingTop: 8 }}>
          <Text style={{ color: "#E2E8F0", fontSize: 11, fontWeight: "800", marginBottom: 3 }}>
            ABG after step {state.step} {state.step === 0 ? "(starting gas)" : ""}
          </Text>
          <Text style={{ color: "#F1F5F9", fontSize: 13.5, fontWeight: "700" }}>
            pH {r.ph.toFixed(2)} · PaCO₂ {r.paco2.toFixed(0)} · PaO₂ {r.pao2.toFixed(0)} · HCO₃ {c.hco3} · SpO₂ {r.spo2}%
          </Text>
        </View>
      </View>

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
                  {m === "volume" ? "(S)CMV" : m === "simv" ? "SIMV" : "PCV"}
                </Text>
                <Text style={{ fontSize: Math.round(10.5 * ts), color: p.tm }}>
                  {m === "pressure" ? "pressure control" : m === "simv" ? "VC + spontaneous" : "volume control"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginBottom: 4 }}>
            Machine face modelled on Hamilton C3 conventions (Pinsp above PEEP, (S)CMV / SIMV / PCV naming, set-vs-measured layout) — functional conventions only; no Hamilton graphics or logos.
          </Text>
          <Stepper isDark={isDark} label="FiO₂" unit="" value={state.settings.fio2} step={0.05} min={0.21} max={1} onChange={(v) => set({ fio2: v })} />
          <Stepper isDark={isDark} label="PEEP" unit="cmH₂O" value={state.settings.peep} step={1} min={0} max={20} onChange={(v) => set({ peep: v })} />
          {state.settings.mode === "pressure" ? (
            <Stepper isDark={isDark} label="Pinsp (above PEEP)" unit="cmH₂O" value={state.settings.pinsp} step={1} min={3} max={35} onChange={(v) => set({ pinsp: v })} />
          ) : (
            <Stepper isDark={isDark} label="Vt" unit="mL/kg" value={state.settings.vtMlKg} step={0.5} min={2} max={12} onChange={(v) => set({ vtMlKg: v })} />
          )}
          <Stepper isDark={isDark} label="f (set rate)" unit="/min" value={state.settings.rate} step={2} min={8} max={60} onChange={(v) => set({ rate: v })} />
          <Stepper isDark={isDark} label="Ti" unit="s" value={state.settings.tiSec} step={0.1} min={0.3} max={1.5} onChange={(v) => set({ tiSec: v })} />
          <Stepper isDark={isDark} label="Trigger (flow)" unit="L/min" value={state.settings.triggerLMin} step={0.5} min={0.5} max={5} onChange={(v) => set({ triggerLMin: v })} />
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
            ["Minute ventilation = f × Vt ÷ 1000", `${r.totalRate} × ${Math.round(r.vtMl)} mL = ${r.mvL.toFixed(2)} L/min`],
            ["Alveolar MV = (Vt − Vd) × f ÷ 1000", `(${Math.round(r.vtMl)} − ${r.vdMl}) × ${r.totalRate} = ${r.vaL.toFixed(2)} L/min`],
            ["Dead space ≈ 2 mL/kg (anatomic)", `${r.anatomicVdMl.toFixed(0)} mL anatomic · ${r.vdMl} mL total model (incl. circuit/HME) · Vd/Vt ${r.vdVt.toFixed(2)}`],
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
        Simplified training model. Thresholds (plateau &lt; 28, driving ≤ 15, Vt bands, SpO₂ bands, pH floor 7.20)
        are from the app&apos;s Ventilator &amp; ABG module (PALICC 2023 · Harriet Lane 24e) and Vent Starter card;
        per-case lung numbers are teaching approximations, not patient data.
      </CRef>
    </View>
  );
}
