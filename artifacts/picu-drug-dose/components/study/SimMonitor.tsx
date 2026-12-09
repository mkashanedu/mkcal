/**
 * Simulator monitor presentation — shared by the Ventilator and
 * Cardiac simulators.
 *
 * Real-ICU-monitor look: near-black screen, colour-coded parameters
 * (HR green, SpO₂ cyan, arterial BP red, CVP blue), sweeping traces.
 * The sweep is a UI animation only; the physiology comes from the
 * deterministic engines (lib/ventSim.ts / lib/cardiacSim.ts).
 * Display jitter is COSMETIC: a small deterministic ± variation so the
 * monitor does not look frozen — scoring and ABGs always use the exact
 * engine values. This is stated in the build report.
 */
import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Svg, { Polyline } from "react-native-svg";

export const MONITOR_BG = "#05090F";
export const HR_GREEN = "#22C55E";
export const SPO2_CYAN = "#22D3EE";
export const ART_RED = "#F87171";
export const CVP_BLUE = "#60A5FA";
export const TEMP_AMBER = "#FBBF24";

/** Advances a phase counter ~8×/second while mounted (the sweep clock). */
export function useSweep(active: boolean = true): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setTick((x) => x + 1), 120);
    return () => clearInterval(t);
  }, [active]);
  return tick;
}

/** Small deterministic display jitter (cosmetic only). */
export function jitter(seed: number, amp: number): number {
  const v = Math.sin(seed * 12.9898) * 43758.5453;
  const frac = v - Math.floor(v);
  return Math.round((frac * 2 - 1) * amp);
}

/** One sweeping trace. `points` is one cycle of values (any scale). */
export function SweepTrace({
  points,
  color,
  tick,
  height = 44,
  min,
  max,
}: {
  points: number[];
  color: string;
  tick: number;
  height?: number;
  min: number;
  max: number;
}) {
  const W = 300;
  const N = 60;
  const span = max - min || 1;
  const out: string[] = [];
  for (let i = 0; i < N; i++) {
    const idx = (i + tick * 2) % points.length;
    const v = points[idx];
    const x = (i / (N - 1)) * W;
    const y = height - 4 - ((v - min) / span) * (height - 8);
    out.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return (
    <Svg viewBox={`0 0 ${W} ${height}`} width="100%" height={height} style={{ backgroundColor: MONITOR_BG }}>
      <Polyline points={out.join(" ")} fill="none" stroke={color} strokeWidth={1.8} />
    </Svg>
  );
}

/** ECG cycle shapes by rhythm kind (original, schematic). */
export function ecgCycle(kind: "sinus" | "tachy" | "paced" | "block"): number[] {
  const base = new Array(50).fill(0);
  const spike = (at: number, h: number, w: number = 1) => {
    for (let i = 0; i < base.length; i++) {
      const d = Math.abs(i - at);
      if (d <= w) base[i] += h * (1 - d / (w + 1));
    }
  };
  if (kind === "sinus") {
    spike(8, 12); // P
    spike(16, -14); spike(18, 90); spike(20, -20); // QRS
    spike(32, 18); // T
  } else if (kind === "tachy") {
    for (let off = 0; off < 50; off += 17) {
      spike(off + 4, -10); spike(off + 6, 80); spike(off + 8, -14); spike(off + 13, 12);
    }
  } else if (kind === "paced") {
    for (let off = 0; off < 50; off += 25) {
      spike(off + 2, 55, 0); // pacing spike
      spike(off + 5, -12); spike(off + 7, 75); spike(off + 9, -16); spike(off + 16, 16);
    }
  } else {
    // block: P waves marching through, occasional wide QRS
    for (let off = 2; off < 50; off += 10) spike(off, 12);
    spike(24, -16); spike(27, 65); spike(30, -18); spike(40, 14);
  }
  return base;
}

/** SpO₂ pleth cycle. */
export function plethCycle(): number[] {
  const out: number[] = [];
  for (let i = 0; i < 50; i++) {
    const t = i / 50;
    out.push(t < 0.18 ? t / 0.18 * 70 : 70 * Math.exp(-3.2 * (t - 0.18)) + 6 * Math.exp(-Math.pow((t - 0.42) * 9, 2)));
  }
  return out;
}

/** Arterial line cycle. */
export function artCycle(): number[] {
  const out: number[] = [];
  for (let i = 0; i < 50; i++) {
    const t = i / 50;
    out.push(t < 0.12 ? 40 + (t / 0.12) * 70 : 110 - 55 * (1 - Math.exp(-4 * (t - 0.12))) + 8 * Math.exp(-Math.pow((t - 0.3) * 10, 2)));
  }
  return out;
}

export function MonitorValue({
  label,
  value,
  unit,
  color,
  tick,
  amp = 0,
}: {
  label: string;
  value: number;
  unit: string;
  color: string;
  tick: number;
  amp?: number;
}) {
  const shown = value + (amp ? jitter(tick + value, amp) : 0);
  return (
    <View style={{ minWidth: 76, flex: 1 }}>
      <Text style={{ color, fontSize: 10, fontWeight: "800", letterSpacing: 0.6 }}>{label}</Text>
      <Text style={{ color, fontSize: 27, fontWeight: "900", lineHeight: 30 }}>
        {shown}
        <Text style={{ fontSize: 11, fontWeight: "700" }}> {unit}</Text>
      </Text>
    </View>
  );
}

export function AlarmBanner({ alarms, warnings }: { alarms: string[]; warnings: string[] }) {
  if (alarms.length === 0 && warnings.length === 0) {
    return (
      <View style={{ backgroundColor: "#14532D", borderRadius: 8, paddingVertical: 7, paddingHorizontal: 10 }}>
        <Text style={{ color: "#BBF7D0", fontWeight: "800", fontSize: 12.5 }}>✓ NO ACTIVE ALARMS</Text>
      </View>
    );
  }
  const top = alarms[0] ?? warnings[0];
  const red = alarms.length > 0;
  return (
    <View style={{ backgroundColor: red ? "#7F1D1D" : "#713F12", borderRadius: 8, paddingVertical: 7, paddingHorizontal: 10 }}>
      <Text style={{ color: red ? "#FECACA" : "#FDE68A", fontWeight: "900", fontSize: 12.5 }}>
        {red ? "▲▲ " : "▲ "}{top}
      </Text>
      {alarms.length + warnings.length > 1 ? (
        <Text style={{ color: red ? "#FECACA" : "#FDE68A", fontSize: 11, marginTop: 2 }}>
          + {alarms.length + warnings.length - 1} more — see feedback below
        </Text>
      ) : null}
    </View>
  );
}

/** Skin/perfusion colour for the schematic patient, by SpO₂. */
export function skinColor(spo2: number): string {
  if (spo2 >= 95) return "#F0C8A0"; // pink
  if (spo2 >= 90) return "#E3B794"; // pale-pink
  if (spo2 >= 85) return "#C9A189"; // dusky
  return "#8FA3B8"; // cyanosed (blue-grey)
}
