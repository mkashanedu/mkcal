/**
 * Post-Op Cardiac Stabilization Simulator (Training) — ORIGINAL
 * implementation on the same pattern as the Ventilator Simulator.
 * Physiology: the deterministic rule-based model in lib/cardiacSim.ts,
 * built only from the app's own cardiac data (lesion pathways, JET /
 * LCOS / PHT cards, Pacing Helper, infusion ranges, VIS calculator,
 * Drain Tracker). Simplifications are labelled in the build report.
 *
 * FOR TRAINING ONLY — SIMPLIFIED MODEL. NOT FOR PATIENT CARE.
 */
import React, { useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { CCard, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import {
  CARDIAC_CASES,
  INF_RANGES,
  advanceCardiac,
  calcVIS,
  computeCardiac,
  initialCardiacState,
  scoreCardiac,
  type CardiacCase,
  type CardiacSettings,
  type CardiacState,
  type InfId,
  type PaceMode,
} from "@/lib/cardiacSim";
import {
  ART_RED, AlarmBanner, CVP_BLUE, HR_GREEN, MONITOR_BG, PatientFigure, SPO2_CYAN,
  SweepTrace, artCycle, ecgCycle, plethCycle, skinColor, useSweep,
} from "./SimMonitor";
import { RhythmLibrary } from "./RhythmLibrary";

const ACCENT = "#DC2626";
const INF_STEP: Record<InfId, number> = {
  epinephrine: 0.01, milrinone: 0.05, norepinephrine: 0.01,
  dopamine: 1, dobutamine: 1, vasopressin: 0.0001,
};
const INF_IDS = Object.keys(INF_RANGES) as InfId[];

function Stepper({
  label, value, unit, onChange, step, min, max, isDark, format,
}: {
  label: string; value: number; unit: string; onChange: (v: number) => void;
  step: number; min: number; max: number; isDark: boolean; format?: (v: number) => string;
}) {
  const ts = useTs();
  const p = palette(isDark);
  const set = (v: number) => onChange(Math.round(Math.min(max, Math.max(min, v)) * 10000) / 10000);
  const btn = (delta: number, icon: "minus" | "plus") => (
    <TouchableOpacity
      onPress={() => set(value + delta)}
      activeOpacity={0.7}
      style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: p.chipBg, borderWidth: 1, borderColor: p.border, alignItems: "center", justifyContent: "center" }}
    >
      <Feather name={icon} size={16} color={p.tp} />
    </TouchableOpacity>
  );
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 3 }}>
      <Text style={{ flex: 1, fontSize: Math.round(13 * ts), fontWeight: "700", color: p.tp }}>
        {label}
        <Text style={{ color: p.tm, fontWeight: "600" }}> {unit}</Text>
      </Text>
      {btn(-step, "minus")}
      <Text style={{ minWidth: 56, textAlign: "center", fontSize: Math.round(15 * ts), fontWeight: "900", color: p.tp }}>
        {format ? format(value) : value}
      </Text>
      {btn(step, "plus")}
    </View>
  );
}

function ActionToggle({
  label, on, onPress, isDark,
}: { label: string; on: boolean; onPress: () => void; isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      style={{
        borderRadius: 10, borderWidth: 1.5, paddingHorizontal: 11, paddingVertical: 9,
        borderColor: on ? ACCENT : p.border, backgroundColor: on ? ACCENT + "16" : p.chipBg,
      }}
    >
      <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: on ? ACCENT : p.tp }}>
        {on ? "✓ " : ""}{label}
      </Text>
    </TouchableOpacity>
  );
}

export function CardiacSim({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const [caseId, setCaseId] = useState(CARDIAC_CASES[0].id);
  const c: CardiacCase = CARDIAC_CASES.find((x) => x.id === caseId) ?? CARDIAC_CASES[0];
  const [state, setState] = useState<CardiacState>(() => initialCardiacState(CARDIAC_CASES[0]));
  const [ended, setEnded] = useState(false);
  const [view, setView] = useState<"sim" | "library">("sim");
  const tick = useSweep(!ended);
  const r = useMemo(() => computeCardiac(c, state), [c, state]);
  const score = useMemo(() => (ended ? scoreCardiac(c, state) : null), [ended, c, state]);
  const vis = calcVIS(state.settings.infusions);

  const pickCase = (id: string) => {
    const nc = CARDIAC_CASES.find((x) => x.id === id) ?? CARDIAC_CASES[0];
    setCaseId(id);
    setState(initialCardiacState(nc));
    setEnded(false);
  };
  const set = (patch: Partial<CardiacSettings>) =>
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  const setInf = (id: InfId, dose: number | null) =>
    setState((s) => {
      const infusions = { ...s.settings.infusions };
      if (dose === null || dose <= 0) delete infusions[id];
      else infusions[id] = Math.min(INF_RANGES[id].max, Math.max(INF_RANGES[id].min, dose));
      return { ...s, settings: { ...s.settings, infusions } };
    });
  const runStep = () => {
    setState((s) => advanceCardiac(c, s));
    if (state.step + 1 >= 4) setEnded(true);
  };

  // ECG reflects the actual state: JET controlled → sinus returning;
  // AV-sequential pacing → paced strip (audit 07-F8).
  const ecgKind =
    c.kind === "jet"
      ? r.avSynchrony
        ? "paced"
        : r.hr < 160
          ? "sinus"
          : "tachy"
      : c.kind === "chb"
        ? r.paced
          ? "paced"
          : "block"
        : "sinus";
  const deviceAlarms: string[] = [];
  if (c.kind === "tamponade" && r.cvp >= 14 && r.drainMlKgHr < 2) deviceAlarms.push("TAMPONADE PICTURE — DRAIN STOPPED, CVP RISING, BP FALLING — CALL THE SURGEON");
  if (r.lactate >= 4) deviceAlarms.push(`SEVERE LACTIC ACIDOSIS — LACTATE ${r.lactate}`);
  if (r.map < 35) deviceAlarms.push(`SEVERE HYPOTENSION — MAP ${r.map}`);
  if (r.map > c.mapHigh) deviceAlarms.push(`HYPERTENSION OVERSHOOT — MAP ${r.map} (case target ≤ ${c.mapHigh})`);
  if (c.kind === "pht" && r.spo2 < 88) deviceAlarms.push(`PHT CRISIS — SpO₂ ${r.spo2}% FALLING, CVP ${r.cvp} RISING`);
  if (c.kind === "chb" && !r.paced) deviceAlarms.push(`COMPLETE HEART BLOCK — HR ${r.hr}, NO EFFECTIVE PACING`);
  if (c.kind === "jet" && r.hr >= 175) deviceAlarms.push(`JET — RATE ${r.hr}, AV DISSOCIATION`);

  const st = state.settings;
  const showPacing = c.kind === "jet" || c.kind === "chb";

  return (
    <View style={{ gap: 12 }}>
      <View style={{ backgroundColor: "#7F1D1D", borderRadius: 12, padding: 12 }}>
        <Text style={{ color: "#FECACA", fontWeight: "900", fontSize: Math.round(14 * ts), textAlign: "center" }}>
          FOR TRAINING ONLY — SIMPLIFIED MODEL. NOT FOR PATIENT CARE.
        </Text>
      </View>

      <View style={{ flexDirection: "row", gap: 6 }}>
        {([["sim", "Simulator"], ["library", "Rhythm Library"]] as const).map(([key, label]) => (
          <TouchableOpacity
            key={key}
            onPress={() => setView(key)}
            activeOpacity={0.75}
            style={{ flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: "center", backgroundColor: view === key ? ACCENT : p.chipBg, borderWidth: 1, borderColor: view === key ? ACCENT : p.border }}
          >
            <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: view === key ? "#fff" : p.tm }}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {view === "library" ? (
        <RhythmLibrary isDark={isDark} />
      ) : (
        <>
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Post-Op Cardiac Simulator — Cases</CTitle>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7 }}>
          {CARDIAC_CASES.map((x) => (
            <TouchableOpacity
              key={x.id}
              onPress={() => pickCase(x.id)}
              activeOpacity={0.75}
              style={{
                borderRadius: 10, borderWidth: 1.5, paddingHorizontal: 11, paddingVertical: 8,
                borderColor: x.id === caseId ? ACCENT : p.border,
                backgroundColor: x.id === caseId ? ACCENT + "16" : p.chipBg,
              }}
            >
              <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: p.tp }}>{x.title}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={{ fontSize: Math.round(13 * ts), color: p.tp, lineHeight: Math.round(18 * ts), marginTop: 10 }}>
          {c.ageLabel} · {c.weightKg} kg — {c.story}
        </Text>
        <Text style={{ fontSize: Math.round(12.5 * ts), color: ACCENT, fontWeight: "700", lineHeight: Math.round(17 * ts), marginTop: 8 }}>
          {c.goal}
        </Text>
      </CCard>

      {/* ICU bay scene — monitor device, the patient and every
          control composed on one shared background (Round 4) */}
      <View style={{ backgroundColor: "#0D1522", borderRadius: 16, padding: 10, gap: 12 }}>
      {/* Monitor */}
      <View style={{ backgroundColor: MONITOR_BG, borderRadius: 14, padding: 12, gap: 7 }}>
        <AlarmBanner alarms={deviceAlarms} warnings={[]} />
        <SweepTrace points={ecgCycle(ecgKind)} color={HR_GREEN} tick={tick} height={42} min={-30} max={100} cycleSec={(ecgKind === "block" ? 2 : 1) * (60 / Math.max(30, r.hr))} windowSec={3.6} />
        <View style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: HR_GREEN, fontSize: 10, fontWeight: "800" }}>HR — {r.rhythm}</Text>
            <Text style={{ color: HR_GREEN, fontSize: 27, fontWeight: "900", lineHeight: 30 }}>{r.hr}<Text style={{ fontSize: 10 }}> bpm</Text></Text>
            <SweepTrace points={plethCycle(r.spo2, r.map)} color={SPO2_CYAN} tick={tick} height={30} min={0} max={80} cycleSec={60 / Math.max(30, r.hr)} windowSec={3.6} />
            <Text style={{ color: SPO2_CYAN, fontSize: 10, fontWeight: "800" }}>SpO₂ PLETH</Text>
          </View>
          <View style={{ width: 104 }}>
            <Text style={{ color: SPO2_CYAN, fontSize: 10, fontWeight: "800" }}>SpO₂</Text>
            <Text style={{ color: SPO2_CYAN, fontSize: 27, fontWeight: "900", lineHeight: 30 }}>{r.spo2}<Text style={{ fontSize: 10 }}> %</Text></Text>
            <Text style={{ color: ART_RED, fontSize: 10, fontWeight: "800", marginTop: 4 }}>MAP (ART)</Text>
            <Text style={{ color: ART_RED, fontSize: 24, fontWeight: "900", lineHeight: 27 }}>{r.map}<Text style={{ fontSize: 10 }}> mmHg</Text></Text>
            <Text style={{ color: CVP_BLUE, fontSize: 10, fontWeight: "800", marginTop: 4 }}>CVP</Text>
            <Text style={{ color: CVP_BLUE, fontSize: 24, fontWeight: "900", lineHeight: 27 }}>{r.cvp}<Text style={{ fontSize: 10 }}> mmHg</Text></Text>
          </View>
        </View>
        <SweepTrace points={artCycle(r.map)} color={ART_RED} tick={tick} height={30} min={0} max={Math.max(80, r.map + 35)} scale cycleSec={60 / Math.max(30, r.hr)} windowSec={3.6} />
        <View style={{ borderTopWidth: 1, borderTopColor: "#1E293B", paddingTop: 7, gap: 3 }}>
          {[
            ["Lactate", `${r.lactate} mmol/L (target < 2 — ${c.hintCard})`],
            ["ABG (simulated)", `pH ${r.ph.toFixed(2)} · PaCO₂ ${r.paco2} · PaO₂ ≈${r.pao2} (curve-derived from SpO₂, not measured) · HCO₃ ${r.hco3}${c.kind === "pht" ? " — PHT card target pH 7.4–7.45" : ""}`],
            ["Urine output", `${r.uop} mL/kg/hr${r.uop < 1 ? " — oliguria for an infant (< 1)" : ""}`],
            ["Chest drain", `${r.drainMlKgHr} mL/kg/hr`],
            ["VIS", `${vis} (app VIS calculator)`],
            ["Sim time", `${state.step * 15} / 60 min`],
          ].map(([k, v]) => (
            <View key={k} style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
              <Text style={{ color: "#94A3B8", fontSize: 12, fontWeight: "700" }}>{k}</Text>
              <Text style={{ flex: 1, textAlign: "right", color: "#F1F5F9", fontSize: 12.5, fontWeight: "700" }}>{v}</Text>
            </View>
          ))}
        </View>
        <PatientFigure
          skin={skinColor(r.spo2)}
          rise={0.5 + 0.5 * Math.sin(tick * 0.45)}
          caption={`${r.map >= 45 ? "warm, well perfused" : r.map >= 38 ? "cool peripheries" : "mottled, poorly perfused"} — simulated patient`}
          uid="card"
        />
      </View>

      {!ended ? (
        <>
          <CCard isDark={isDark}>
            <CTitle isDark={isDark} color={ACCENT}>Ventilation</CTitle>
            <Stepper isDark={isDark} label="FiO₂" unit="" value={st.fio2} step={0.05} min={0.21} max={1} onChange={(v) => set({ fio2: v })} />
            <Stepper isDark={isDark} label="PEEP" unit="cmH₂O" value={st.peep} step={1} min={0} max={15} onChange={(v) => set({ peep: v })} />
            <Stepper isDark={isDark} label="Vt" unit="mL/kg" value={st.vtMlKg} step={0.5} min={3} max={10} onChange={(v) => set({ vtMlKg: v })} />
            <Stepper isDark={isDark} label="Vent rate" unit="/min" value={st.ventRate} step={2} min={10} max={50} onChange={(v) => set({ ventRate: v })} />
          </CCard>

          <CCard isDark={isDark}>
            <CTitle isDark={isDark} color={ACCENT}>{`Infusions — VIS ${vis}`}</CTitle>
            <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginBottom: 6 }}>
              Doses are limited to the app&apos;s own infusion ranges. VIS uses the app&apos;s formula.
            </Text>
            {INF_IDS.map((id) => {
              const meta = INF_RANGES[id];
              const dose = st.infusions[id];
              return (
                <View key={id} style={{ borderTopWidth: 1, borderTopColor: p.border, paddingVertical: 5 }}>
                  {dose === undefined ? (
                    <TouchableOpacity
                      onPress={() => setInf(id, meta.typical)}
                      activeOpacity={0.75}
                      style={{ flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 5 }}
                    >
                      <Feather name="plus-circle" size={17} color={ACCENT} />
                      <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "700", color: p.tp }}>
                        Start {meta.label}
                        <Text style={{ color: p.tm, fontWeight: "600" }}> ({meta.min}–{meta.max} {meta.unit})</Text>
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <View style={{ flex: 1 }}>
                        <Stepper
                          isDark={isDark} label={meta.label} unit={meta.unit}
                          value={dose} step={INF_STEP[id]} min={meta.min} max={meta.max}
                          onChange={(v) => setInf(id, v)}
                          format={(v) => (v < 0.01 ? v.toFixed(4) : v < 1 ? String(Math.round(v * 1000) / 1000) : String(v))}
                        />
                      </View>
                      <TouchableOpacity onPress={() => setInf(id, null)} activeOpacity={0.7} style={{ padding: 7 }}>
                        <Feather name="x-circle" size={18} color="#DC2626" />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            })}
          </CCard>

          {showPacing ? (
            <CCard isDark={isDark}>
              <CTitle isDark={isDark} color={ACCENT}>Epicardial Pacing (TPM)</CTitle>
              <View style={{ flexDirection: "row", gap: 7, flexWrap: "wrap", marginBottom: 6 }}>
                {(["off", "AAI", "VVI", "DDD"] as PaceMode[]).map((m) => (
                  <TouchableOpacity
                    key={m}
                    onPress={() => set({ pacing: { ...st.pacing, mode: m } })}
                    activeOpacity={0.75}
                    style={{
                      borderRadius: 10, borderWidth: 1.5, paddingHorizontal: 13, paddingVertical: 9,
                      borderColor: st.pacing.mode === m ? ACCENT : p.border,
                      backgroundColor: st.pacing.mode === m ? ACCENT + "16" : p.chipBg,
                    }}
                  >
                    <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: p.tp }}>
                      {m === "off" ? "Off" : m === "DDD" ? "DDD (AV sequential)" : m}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Stepper isDark={isDark} label="Pacing rate" unit="/min" value={st.pacing.rate} step={5} min={60} max={180} onChange={(v) => set({ pacing: { ...st.pacing, rate: v } })} />
              <Stepper isDark={isDark} label="Output" unit="mA" value={st.pacing.outputMa} step={1} min={0} max={20} onChange={(v) => set({ pacing: { ...st.pacing, outputMa: v } })} />
              <Text style={{ fontSize: Math.round(12 * ts), color: p.tm }}>
                Capture threshold in this case: {c.captureThresholdMa} mA (model value). AAI paces the atrium only;
                AV-sequential (DDD) restores AV synchrony in JET and paces the ventricle in complete block.
              </Text>
            </CCard>
          ) : null}

          <CCard isDark={isDark}>
            <CTitle isDark={isDark} color={ACCENT}>Case Actions</CTitle>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {(c.kind === "jet" || c.kind === "lcos") ? (
                <ActionToggle isDark={isDark} label="Temperature control, consultant-led (sim, paralysed)" on={st.cooled} onPress={() => set({ cooled: !st.cooled })} />
              ) : null}
              {c.kind === "jet" ? (
                <>
                  <ActionToggle isDark={isDark} label="Give amiodarone (first-line)" on={st.amiodarone} onPress={() => set({ amiodarone: !st.amiodarone })} />
                  <ActionToggle isDark={isDark} label="Correct K / Mg" on={st.electrolytesCorrected} onPress={() => set({ electrolytesCorrected: !st.electrolytesCorrected })} />
                </>
              ) : null}
              {c.kind === "pht" ? (
                <>
                  <ActionToggle isDark={isDark} label="Hand-ventilate 100% O₂, fast rate" on={st.handVentilating} onPress={() => set({ handVentilating: !st.handVentilating, fio2: st.handVentilating ? st.fio2 : 1 })} />
                  <ActionToggle isDark={isDark} label="Fentanyl + sedation bolus" on={st.sedated} onPress={() => set({ sedated: !st.sedated })} />
                </>
              ) : null}
              {(c.kind === "lcos" || c.kind === "tamponade") ? (
                <ActionToggle isDark={isDark} label="Cautious fluid bolus 5–10 mL/kg, HL Table 1.4 (sim step)" on={st.fluidBolus} onPress={() => set({ fluidBolus: !st.fluidBolus })} />
              ) : null}
              <ActionToggle
                isDark={isDark}
                label={c.kind === "tamponade" ? "CALL THE SURGEON NOW" : "Call senior help"}
                on={st.surgeonCalled}
                onPress={() => set({ surgeonCalled: !st.surgeonCalled })}
              />
            </View>
            <View style={{ gap: 6, marginTop: 10 }}>
              {r.warnings.map((w, i) => (
                <Text key={i} style={{ fontSize: Math.round(12.5 * ts), color: "#D97706", lineHeight: Math.round(17 * ts) }}>▲ {w}</Text>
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
        </>
      ) : null}
      </View>

      {score ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color={score.passed ? "#16A34A" : "#DC2626"}>
            {`Debrief — Case Score ${score.score} / 100 ${score.passed ? "· PASSED" : ""}`}
          </CTitle>
          <View style={{ gap: 6 }}>
            {score.feedback.map((f, i) => (
              <Text key={i} style={{ fontSize: Math.round(13 * ts), lineHeight: Math.round(18 * ts), color: p.tp }}>{f}</Text>
            ))}
          </View>
          <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginTop: 10 }}>
            Review the full management in {c.hintCard} in the Cardiac / PCICU hub.
          </Text>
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
        Simplified training model. Dose ranges and the VIS formula are the app&apos;s own; JET / LCOS / PHT /
        pacing / drain rules are from the app&apos;s cardiac cards. The ABG is part of the same model: pH from
        Henderson–Hasselbalch, PaO₂ from the SpO₂ curve, HCO₃ tracking lactate — each case starts from its own
        anchored gas. Per-case response sizes are teaching approximations, not patient data.
      </CRef>
        </>
      )}
    </View>
  );
}
