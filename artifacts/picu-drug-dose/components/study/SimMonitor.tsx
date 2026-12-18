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
import { artPressures, plethAmplitude } from "@/lib/cardiacSim";
import { Text, View } from "react-native";
import Svg, {
  Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop,
  Text as SvgText,
} from "react-native-svg";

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

/** Smooth SVG path through xy points (Catmull-Rom → cubic Bézier). */
function smoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length < 3) {
    return pts.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(" ");
  }
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/**
 * One sweeping trace. `points` is one cycle (or one repeating tile) of
 * values, in any scale.
 *
 * When `cycleSec` + `windowSec` are given the sampling is TIME-BASED:
 * the window shows `windowSec` seconds of signal, the tile repeats
 * every `cycleSec` seconds, and the sweep advances in real time (one
 * `useSweep` tick = 120 ms). Every channel given the same cycle/window
 * pair therefore stays perfectly phase-locked to the others — ECG,
 * pleth and arterial traces share one heartbeat, and the ventilator
 * channels share one breath. The tile is upsampled with linear
 * interpolation between samples and drawn as a smooth Bézier path, so
 * monitor curves look like real analogue traces instead of angular
 * step polylines. Without the time props, the legacy sample-based
 * sweep is used.
 *
 * Rendering follows a real ICU monitor: the full sweep is drawn as a
 * thin, pale "ghost" of the trace history, and the freshest stretch —
 * the right-hand end of the sweep, where new data arrives — is
 * over-drawn in the saturated channel colour with a glowing head dot.
 * Faint quarter gridlines sit behind everything, a stronger zero line
 * is drawn when the scale crosses zero, and `scale` adds tiny grey
 * min/max tick values at the right edge.
 */
export function SweepTrace({
  points,
  color,
  tick,
  height = 44,
  min,
  max,
  scale = false,
  cycleSec,
  windowSec,
}: {
  points: number[];
  color: string;
  tick: number;
  height?: number;
  min: number;
  max: number;
  scale?: boolean;
  cycleSec?: number;
  windowSec?: number;
}) {
  const W = 300;
  const N = 360;
  const span = max - min || 1;
  const len = points.length;
  const sampleAt = (pos: number) => {
    const whole = Math.floor(pos);
    const frac = pos - whole;
    const i0 = ((whole % len) + len) % len;
    return points[i0] * (1 - frac) + points[(i0 + 1) % len] * frac;
  };
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < N; i++) {
    let v: number;
    if (cycleSec && windowSec) {
      const tSec = tick * 0.12 + (i / (N - 1)) * windowSec;
      const pos = ((((tSec % cycleSec) + cycleSec) % cycleSec) / cycleSec) * len;
      v = sampleAt(pos);
    } else {
      v = sampleAt((i / (N - 1)) * 119 + tick * 2.5);
    }
    const x = (i / (N - 1)) * W;
    const y = height - 4 - ((v - min) / span) * (height - 8);
    pts.push({ x, y });
  }
  const fmt = (v: number) => (Math.abs(v) >= 100 ? String(Math.round(v)) : String(Math.round(v * 10) / 10));
  const zeroY = min < 0 && max > 0 ? height - 4 - ((0 - min) / span) * (height - 8) : null;
  // The live stretch: the freshest ~⅓ of the sweep, over-drawn bright.
  const livePts = pts.filter((pt) => pt.x >= W * 0.64);
  const head = pts[pts.length - 1];
  return (
    <Svg viewBox={`0 0 ${W} ${height}`} width="100%" height={height} style={{ backgroundColor: MONITOR_BG }}>
      {[0.25, 0.5, 0.75].map((f) => (
        <Line key={f} x1={0} x2={W} y1={height * f} y2={height * f} stroke="#FFFFFF" strokeWidth={0.4} opacity={0.05} />
      ))}
      {zeroY !== null ? (
        <Line x1={0} x2={W} y1={zeroY} y2={zeroY} stroke="#94A3B8" strokeWidth={0.6} opacity={0.35} />
      ) : null}
      {/* Ghosted history — the whole sweep, pale and thin */}
      <Path d={smoothPath(pts)} fill="none" stroke={color} strokeWidth={1.1} opacity={0.28} strokeLinejoin="round" strokeLinecap="round" />
      {/* Live breath — saturated highlight over the ghost */}
      {livePts.length > 1 ? (
        <Path d={smoothPath(livePts)} fill="none" stroke={color} strokeWidth={2.1} opacity={1} strokeLinejoin="round" strokeLinecap="round" />
      ) : null}
      <Circle cx={Math.min(head.x, W - 3)} cy={head.y} r={4.6} fill={color} opacity={0.25} />
      <Circle cx={Math.min(head.x, W - 3)} cy={head.y} r={2.2} fill={color} />
      {scale ? (
        <>
          <SvgText x={W - 3} y={9} fontSize={7.5} fill="#64748B" textAnchor="end">{fmt(max)}</SvgText>
          <SvgText x={W - 3} y={height - 2.5} fontSize={7.5} fill="#64748B" textAnchor="end">{fmt(min)}</SvgText>
        </>
      ) : null}
    </Svg>
  );
}

/**
 * Gaussian bump in PHASE space: `center`/`width` are fractions of the
 * array's cycle (wrap-around distance), so the same landmark phases
 * can be shared by every channel of one heartbeat.
 */
function pgauss(arr: number[], center: number, amp: number, width: number) {
  const n = arr.length;
  for (let i = 0; i < n; i++) {
    let d = Math.abs(i / n - center);
    d = Math.min(d, 1 - d);
    arr[i] += amp * Math.exp(-((d / width) * (d / width)));
  }
}

const smooth01 = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/**
 * One heartbeat, drawn three ways. All three generators share the
 * SAME phase landmarks, so when SweepTrace runs them on the same
 * cycle/window pair the traces stay locked to a single beat:
 *   ECG — P centred 0.16, QRS 0.30, T 0.54
 *   ART — upstroke from 0.35, systolic peak 0.45, dicrotic notch ~0.58
 *   Pleth — upstroke from 0.37, peak 0.47, dicrotic bump ~0.63
 * (the pulse wave reaches the periphery just after the QRS, as in
 * life). One beat = 120 samples; "block" returns a two-ventricular-
 * beat tile (240) — its caller doubles cycleSec to match.
 */
const BEAT_N = 120;

export function ecgCycle(kind: "sinus" | "tachy" | "paced" | "block"): number[] {
  if (kind === "block") {
    // Complete heart block: P waves march through at ~2.7× the
    // ventricular rate, independent of two slow, wide escape beats.
    const a = new Array(240).fill(0);
    for (const p of [0.03, 0.215, 0.4, 0.585, 0.77, 0.955]) pgauss(a, p, 12, 0.016);
    for (const q of [0.15, 0.65]) {
      pgauss(a, q - 0.008, -14, 0.007); // Q
      pgauss(a, q, 62, 0.015); // wide escape R
      pgauss(a, q + 0.011, -16, 0.01); // S
      pgauss(a, q + 0.1, 14, 0.02); // T
    }
    return a;
  }
  const a = new Array(BEAT_N).fill(0);
  if (kind === "sinus") {
    pgauss(a, 0.16, 12, 0.03); // P
    pgauss(a, 0.287, -12, 0.008); // Q
    pgauss(a, 0.3, 90, 0.009); // R
    pgauss(a, 0.314, -18, 0.01); // S
    pgauss(a, 0.54, 17, 0.038); // T
  } else if (kind === "tachy") {
    // Fast narrow-complex tachycardia: P buried in the preceding T,
    // T following close behind each narrow QRS.
    pgauss(a, 0.235, 6, 0.02);
    pgauss(a, 0.288, -10, 0.007);
    pgauss(a, 0.3, 84, 0.008);
    pgauss(a, 0.313, -14, 0.009);
    pgauss(a, 0.485, 14, 0.032);
  } else {
    // Paced: vertical spike, then a wide QRS and a discordant T.
    pgauss(a, 0.265, 62, 0.004);
    pgauss(a, 0.315, -14, 0.014);
    pgauss(a, 0.345, 72, 0.03);
    pgauss(a, 0.385, -16, 0.02);
    pgauss(a, 0.6, -15, 0.04);
  }
  return a;
}

/** SpO₂ pleth — one beat: rapid upstroke, rounded peak, exponential
 *  decay with a dicrotic bump, phase-locked to ecgCycle (see above).
 *  Amplitude scales to the measured SpO₂/MAP (plethAmplitude) so the
 *  trace agrees with the numbers instead of a fixed full-size wave. */
export function plethCycle(spo2: number = 98, map: number = 55): number[] {
  const amp = plethAmplitude(spo2, map);
  const out: number[] = [];
  for (let i = 0; i < BEAT_N; i++) {
    const t = i / BEAT_N;
    const decay = amp * Math.exp(-3.0 * ((t - 0.47 + 1) % 1)); // tail of the previous beat
    let v = decay;
    if (t >= 0.37 && t <= 0.47) {
      v = decay + (amp - decay) * smooth01((t - 0.37) / 0.1);
    }
    out.push(v);
  }
  pgauss(out, 0.63, amp * 0.1, 0.035); // dicrotic bump on the decay
  return out;
}

/** Arterial line — one beat: brisk upstroke to the systolic peak,
 *  decay interrupted by the dicrotic notch + wave, phase-locked to
 *  ecgCycle. Scaled to the patient's measured MAP via artPressures
 *  (audit 07-F8): a MAP-34 infant draws ~48/27, not a fixed 112. */
export function artCycle(map: number = 55): number[] {
  const { systolic, diastolic } = artPressures(map);
  const pp = systolic - diastolic;
  const out: number[] = [];
  for (let i = 0; i < BEAT_N; i++) {
    const t = i / BEAT_N;
    const decay = diastolic + pp * Math.exp(-2.6 * ((t - 0.45 + 1) % 1));
    let v = decay;
    if (t >= 0.35 && t <= 0.45) {
      v = decay + (systolic - decay) * smooth01((t - 0.35) / 0.1);
    }
    out.push(v);
  }
  pgauss(out, 0.565, -pp * 0.1, 0.018); // dicrotic notch
  pgauss(out, 0.6, pp * 0.09, 0.028); // dicrotic wave
  return out;
}

/* ------------------------------------------------------------------ */
/* Rhythm Library strips — textbook morphology tiles for recognition  */
/* practice. Each id returns one repeating tile of ECG (100 samples   */
/* per second) plus the timing/scale SweepTrace needs to run it.     */
/* ------------------------------------------------------------------ */

export interface RhythmStrip {
  points: number[];
  cycleSec: number;
  windowSec: number;
  min: number;
  max: number;
}

const RS = 100; // rhythm-strip samples per second

/** Non-wrapping Gaussian at a time position (seconds) in a tile. */
function gAt(arr: number[], tSec: number, amp: number, wSec: number) {
  const c = tSec * RS;
  const R = Math.ceil(wSec * RS * 3);
  for (let i = Math.max(0, Math.floor(c - R)); i <= Math.min(arr.length - 1, Math.ceil(c + R)); i++) {
    const d = (i - c) / (wSec * RS);
    arr[i] += amp * Math.exp(-(d * d));
  }
}

/** Draws one beat whose P sits at `tP` (seconds). QRS follows after
 *  `pr` seconds; `wide` draws a broad bizarre complex with a
 *  discordant T. */
function drawBeat(
  arr: number[],
  tP: number,
  o: { pr?: number; wide?: boolean; pAmp?: number; rAmp?: number; tAmp?: number; tOff?: number; noP?: boolean } = {},
) {
  const pr = o.pr ?? 0.16;
  const wide = o.wide ?? false;
  if (!o.noP) gAt(arr, tP, o.pAmp ?? 12, 0.03);
  const q = tP + pr;
  if (!wide) {
    gAt(arr, q - 0.013, -12, 0.008);
    gAt(arr, q, o.rAmp ?? 90, 0.009);
    gAt(arr, q + 0.014, -18, 0.01);
    gAt(arr, q + (o.tOff ?? 0.24), o.tAmp ?? 17, 0.038);
  } else {
    gAt(arr, q - 0.02, -14, 0.018);
    gAt(arr, q + 0.01, (o.rAmp ?? 90) * 0.78, 0.026);
    gAt(arr, q + 0.045, -16, 0.02);
    gAt(arr, q + (o.tOff ?? 0.26), -(o.tAmp ?? 17) * 0.7, 0.034); // discordant T
  }
}

function strip(tileSec: number, draw: (a: number[]) => void, extra?: Partial<RhythmStrip>): RhythmStrip {
  const a = new Array(Math.round(tileSec * RS)).fill(0);
  draw(a);
  return { points: a, cycleSec: tileSec, windowSec: 5, min: -30, max: 100, ...extra };
}

export function rhythmStrip(id: string): RhythmStrip {
  switch (id) {
    case "sinus-tachy":
      return strip(1.06, (a) => {
        for (const p of [0.05, 0.4, 0.76]) drawBeat(a, p, { pr: 0.15, tOff: 0.2 });
      });
    case "sinus-brady":
      return strip(2.18, (a) => {
        for (const p of [0.1, 1.19]) drawBeat(a, p, {});
      });
    case "sinus-arrhythmia":
      // One full pattern period per tile (P-to-P 0.55 → 0.47 → 0.55 →
      // 0.70 s, then it repeats): RR shortens then lengthens, P before
      // every QRS, constant PR throughout.
      return strip(2.27, (a) => {
        for (const p of [0.05, 0.6, 1.07, 1.62]) drawBeat(a, p, {});
      });
    case "svt":
      return strip(1.04, (a) => {
        for (const q of [0.1, 0.36, 0.62, 0.88]) drawBeat(a, q, { noP: true, pr: 0, tOff: 0.15, tAmp: 11 });
      });
    case "vt":
      return strip(1.33, (a) => {
        for (const q of [0.08, 0.41, 0.75, 1.08]) drawBeat(a, q, { noP: true, pr: 0, wide: true, tOff: 0.22 });
      });
    case "vf":
      return strip(5, (a) => {
        for (let i = 0; i < a.length; i++) {
          const t = i / RS;
          a[i] =
            20 * Math.sin(2 * Math.PI * 1.6 * t + 1.8 * Math.sin(2 * Math.PI * 0.45 * t)) +
            11 * Math.sin(2 * Math.PI * 3.7 * t + 2 * Math.sin(2 * Math.PI * 0.8 * t)) +
            6 * Math.sin(2 * Math.PI * 6.3 * t);
        }
      }, { min: -45, max: 45 });
    case "asystole":
      return strip(4, (a) => {
        for (let i = 0; i < a.length; i++) {
          const t = i / RS;
          a[i] = 1.6 * Math.sin(2 * Math.PI * 0.23 * t) + 0.7 * Math.sin(2 * Math.PI * 1.1 * t + 1);
        }
      }, { min: -12, max: 18 });
    case "pea":
      return strip(1.5, (a) => {
        for (const p of [0.1, 0.85]) drawBeat(a, p, {});
      });
    case "avb1":
      return strip(1.33, (a) => {
        for (const p of [0.08, 0.75]) drawBeat(a, p, { pr: 0.32 });
      });
    case "mobitz1":
      // Wenckebach: PR 0.20 → 0.28 → 0.36, then a dropped beat.
      return strip(3.9, (a) => {
        drawBeat(a, 0.15, { pr: 0.2 });
        drawBeat(a, 0.95, { pr: 0.28 });
        drawBeat(a, 1.75, { pr: 0.36 });
        gAt(a, 2.55, 12, 0.03); // the dropped beat's lone P
      });
    case "mobitz2":
      // Constant PR; every 4th P suddenly not conducted.
      return strip(2.95, (a) => {
        for (const p of [0.15, 0.85, 1.55]) drawBeat(a, p, { pr: 0.2 });
        gAt(a, 2.25, 12, 0.03);
      });
    case "chb": {
      // Atria ~90/min marching through; ventricles escaping wide at
      // ~40/min, fully independent.
      return strip(6, (a) => {
        for (let p = 0.2; p < 6; p += 0.667) gAt(a, p, 12, 0.03);
        for (const q of [0.5, 2.0, 3.5, 5.0]) drawBeat(a, q, { noP: true, pr: 0, wide: true, tOff: 0.3 });
      });
    }
    case "jet":
      // Narrow tachycardia ~200/min with slower independent P waves
      // (AV dissociation) drawn first so QRS complexes overdraw them.
      return strip(3, (a) => {
        for (let p = 0.1; p < 3; p += 0.545) gAt(a, p, 10, 0.03);
        for (let q = 0.25; q < 3; q += 0.3) drawBeat(a, q, { noP: true, pr: 0, tOff: 0.14, tAmp: 9 });
      });
    case "pvcs":
      // Sinus beats on a 0.7 s P grid; the third QRS is replaced by a
      // premature wide PVC, the next P marches on time (full
      // compensatory pause: 0.49 + 0.91 = 2 × RR).
      return strip(3.5, (a) => {
        drawBeat(a, 0.1, {});
        drawBeat(a, 0.8, {});
        drawBeat(a, 1.45, { noP: true, pr: 0, wide: true, tOff: 0.3 });
        drawBeat(a, 2.2, {});
        drawBeat(a, 2.9, {});
      });
    case "torsades":
      // Spindle: complexes wax, wane through zero and invert as the
      // envelope sine completes one turn per tile.
      return strip(3, (a) => {
        for (let t = 0.15; t < 3; t += 0.26) {
          const env = Math.sin((2 * Math.PI * t) / 3);
          gAt(a, t, 36 * env, 0.02);
          gAt(a, t + 0.03, -10 * env, 0.016);
        }
      }, { min: -60, max: 60 });
    case "nsr":
      return strip(1.2, (a) => {
        for (const p of [0.1, 0.7]) drawBeat(a, p, {});
      });
    default:
      // Fail loudly: a silent NSR fallback masks broken rhythm ids.
      throw new Error(`rhythmStrip: unknown rhythm id "${id}"`);
  }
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

/** Multiply a #RRGGBB colour by a factor (gradient stops for shading). */
function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}

/**
 * The simulated patient, shared by both simulators — a detailed,
 * softly-shaded illustration (gradients throughout, no flat fills):
 * a child seen from a slightly elevated FRONT three-quarter angle,
 * propped on a backrest raised ~30° with the head on a white pillow,
 * face front-facing with closed resting eyes, an ETT at the mouth
 * held by a tape cross, corrugated ventilator tubing arcing up out
 * of frame, a bare chest that rises with the breath (`rise` 0–1)
 * with three ECG dots and lead wires, arms resting at the sides, a
 * folded blanket over the lower body and the cot side-rails as two
 * horizontal bars across the foreground. Skin tone comes from the
 * caller (skinColor by SpO₂ / perfusion). `uid` keeps the SVG
 * gradient ids unique when both simulators are mounted together.
 */
export function PatientFigure({
  skin,
  rise,
  caption,
  uid,
}: {
  skin: string;
  rise: number;
  caption: string;
  uid: string;
}) {
  const skinDark = shade(skin, 0.72);
  const skinLine = shade(skin, 0.55);
  const tubing = "M 104 97 C 118 64, 150 45, 196 32 C 240 20, 288 10, 330 2";
  return (
    <Svg viewBox="0 0 320 178" width="100%" height={158}>
      <Defs>
        <RadialGradient id={`pf-skin-${uid}`} cx="42%" cy="32%" r="80%">
          <Stop offset="0%" stopColor={shade(skin, 1.13)} />
          <Stop offset="55%" stopColor={skin} />
          <Stop offset="100%" stopColor={shade(skin, 0.84)} />
        </RadialGradient>
        <LinearGradient id={`pf-blanket-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#41689C" />
          <Stop offset="100%" stopColor="#2A4470" />
        </LinearGradient>
        <LinearGradient id={`pf-pillow-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#EDF1F7" />
          <Stop offset="100%" stopColor="#B4C1D3" />
        </LinearGradient>
        <LinearGradient id={`pf-bed-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#3B4E68" />
          <Stop offset="100%" stopColor="#1E293B" />
        </LinearGradient>
      </Defs>

      {/* Raised backrest wedge (~30°) behind head and shoulders */}
      <Path d="M 24 132 L 24 82 C 24 74 30 69 38 68 L 168 92 C 178 94 183 99 183 107 L 183 132 Z" fill={`url(#pf-bed-${uid})`} opacity={0.92} />
      {/* Horizontal mattress slab */}
      <Rect x={8} y={129} width={304} height={12} rx={5} fill={`url(#pf-bed-${uid})`} />
      <Rect x={22} y={141} width={276} height={5} rx={2.5} fill="#141D2B" />

      {/* White pillow under the head */}
      <Rect x={52} y={33} width={106} height={43} rx={16} fill={`url(#pf-pillow-${uid})`} transform="rotate(-4 105 54)" />

      {/* Ventilator tubing — from the ETT connector, arcing up and
          out of the top of frame (corrugation = dashed overlay) */}
      <Path d={tubing} fill="none" stroke="#C7D3E0" strokeWidth={8.5} opacity={0.5} strokeLinecap="round" />
      <Path d={tubing} fill="none" stroke="#8499B1" strokeWidth={8.5} opacity={0.45} strokeDasharray="3.5 4.5" strokeLinecap="round" />
      <Path d={tubing} fill="none" stroke="#EDF3F9" strokeWidth={2.2} opacity={0.75} strokeLinecap="round" />

      {/* Neck */}
      <Path d="M 88 76 L 120 76 L 127 97 L 81 97 Z" fill={shade(skin, 0.93)} />

      {/* Head — front-facing, natural infant proportions */}
      <Ellipse cx={73.5} cy={58} rx={4.2} ry={6.2} fill={skin} stroke={skinDark} strokeWidth={0.6} />
      <Ellipse cx={134.5} cy={58} rx={4.2} ry={6.2} fill={skin} stroke={skinDark} strokeWidth={0.6} />
      <Ellipse cx={104} cy={56} rx={30} ry={27} fill={`url(#pf-skin-${uid})`} stroke={skinDark} strokeWidth={0.8} />
      {/* Hair cap + side tufts */}
      <Path d="M 74 52 A 30 27 0 0 1 134 52 C 126 39 118 35 104 35 C 90 35 82 39 74 52 Z" fill="#4A3728" />
      <Ellipse cx={75.5} cy={50} rx={3.6} ry={5.4} fill="#4A3728" />
      <Ellipse cx={132.5} cy={50} rx={3.6} ry={5.4} fill="#4A3728" />
      {/* Brows + closed resting eyes (soft downward curves) */}
      <Path d="M 84 46.5 Q 90 44 96 46.5" fill="none" stroke={skinLine} strokeWidth={1.1} opacity={0.5} strokeLinecap="round" />
      <Path d="M 112 46.5 Q 118 44 124 46.5" fill="none" stroke={skinLine} strokeWidth={1.1} opacity={0.5} strokeLinecap="round" />
      <Path d="M 83 55 Q 89.5 58.5 96 55" fill="none" stroke={skinLine} strokeWidth={1.5} strokeLinecap="round" />
      <Path d="M 112 55 Q 118.5 58.5 125 55" fill="none" stroke={skinLine} strokeWidth={1.5} strokeLinecap="round" />
      {/* Nose + soft cheeks */}
      <Path d="M 104 58 Q 101.5 64 104 66.5" fill="none" stroke={skinLine} strokeWidth={1.1} opacity={0.7} strokeLinecap="round" />
      <Ellipse cx={86} cy={65} rx={6} ry={3.4} fill={shade(skin, 0.82)} opacity={0.35} />
      <Ellipse cx={122} cy={65} rx={6} ry={3.4} fill={shade(skin, 0.82)} opacity={0.35} />

      {/* Tape cross over the cheeks, ETT exiting the mouth */}
      <Rect x={78} y={71.5} width={52} height={6} rx={3} fill="#EAD9BC" stroke="#C8A87E" strokeWidth={0.5} opacity={0.97} transform="rotate(-1.5 104 74.5)" />
      <Rect x={100.5} y={64} width={7} height={20} rx={3} fill="#EAD9BC" stroke="#C8A87E" strokeWidth={0.5} opacity={0.97} transform="rotate(1.5 104 74)" />
      <Rect x={100} y={77} width={8} height={13} fill="#DDE6EF" stroke="#9FB3C8" strokeWidth={0.8} />
      <Path d="M 104 79 L 104 88" stroke="#9FB3C8" strokeWidth={1.2} />
      {/* Connector block where the ETT meets the circuit */}
      <Path d="M 96 90 L 112 90 L 109 100 L 99 100 Z" fill="#AFC2D4" stroke="#8499B1" strokeWidth={0.7} />

      {/* Chest — bare, frontal, rises with the breath */}
      <G transform={`translate(0 ${(-rise * 2.5).toFixed(2)})`}>
        <Path
          d="M 62 96 C 62 88 70 84 82 83 L 126 83 C 138 84 146 88 146 96 L 148 118 C 120 124 88 124 60 118 Z"
          fill={`url(#pf-skin-${uid})`}
          stroke={skinDark}
          strokeWidth={0.8}
        />
        <Ellipse cx={104} cy={100} rx={30} ry={9} fill="#FFFFFF" opacity={0.1} />
        {/* ECG dots + lead wires running off to the right */}
        <Path d="M 80 103 C 92 112 108 116 124 120 C 160 127 200 129 238 131" fill="none" stroke="#64748B" strokeWidth={0.9} opacity={0.75} />
        <Path d="M 128 103 C 132 110 140 114 150 117" fill="none" stroke="#64748B" strokeWidth={0.9} opacity={0.75} />
        <Circle cx={80} cy={103} r={3.1} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={0.7} />
        <Circle cx={104} cy={99} r={3.1} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={0.7} />
        <Circle cx={128} cy={103} r={3.1} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={0.7} />
      </G>

      {/* Left arm resting at the side */}
      <Path d="M 58 94 C 48 102 46 114 54 124" fill="none" stroke={skin} strokeWidth={10} strokeLinecap="round" />
      <Ellipse cx={56} cy={126} rx={6} ry={4} fill={`url(#pf-skin-${uid})`} />

      {/* Blanket over the lower body, with folds and a knee bump */}
      <Path
        d="M 56 116 C 110 108 190 110 244 118 C 276 122 296 128 300 136 L 302 142 L 54 142 Z"
        fill={`url(#pf-blanket-${uid})`}
      />
      <Ellipse cx={215} cy={117} rx={24} ry={8} fill="#FFFFFF" opacity={0.06} />
      <Path d="M 84 118 C 130 112 190 113 236 120" fill="none" stroke="#1E3A5F" strokeWidth={1.4} opacity={0.5} />
      <Path d="M 76 130 C 130 124 200 125 252 132" fill="none" stroke="#1E3A5F" strokeWidth={1.4} opacity={0.45} />

      {/* Right arm resting on the blanket */}
      <Path d="M 150 94 C 160 100 166 108 168 116" fill="none" stroke={skin} strokeWidth={10} strokeLinecap="round" />
      <Ellipse cx={169} cy={119} rx={6} ry={4} fill={`url(#pf-skin-${uid})`} />

      {/* Cot side-rails — two horizontal bars across the foreground */}
      <G opacity={0.96}>
        <Rect x={26} y={139} width={272} height={6} rx={3} fill="#5A6E87" />
        {[48, 116, 184, 252].map((x) => (
          <Rect key={x} x={x} y={145} width={5.5} height={16} rx={2.4} fill="#46586E" />
        ))}
        <Rect x={26} y={159} width={272} height={5.5} rx={2.7} fill="#3D4F66" />
      </G>

      <SvgText x={160} y={174} fontSize={9.5} fill="#94A3B8" textAnchor="middle">
        {caption}
      </SvgText>
    </Svg>
  );
}
