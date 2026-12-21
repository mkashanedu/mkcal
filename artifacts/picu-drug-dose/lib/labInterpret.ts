/**
 * Lab Scan — interpretation logic.
 *
 * 1. flagValue(): Low / Normal / High / HIGH CATEGORY / Critical.
 *    "Critical" means panic/action-now only; diagnostic/category
 *    thresholds (HbA1c ≥6.5%, lipid categories, assay-positive cutoffs)
 *    flag HIGH CATEGORY. Boundary semantics: a value AT a critical or
 *    category threshold flags that tier; a value AT low/high is Normal.
 * 2. interpretGas(): acid–base engine with SAMPLE-SPECIFIC thresholds
 *    (arterial / venous / capillary), Henderson–Hasselbalch consistency
 *    validation (impossible gases are rejected, not interpreted),
 *    mixed-disorder detection via expected compensation, and the
 *    Harriet Lane Ch.11 sequence: anion gap (normal 12±2, AGMA >15,
 *    albumin-corrected) → delta gap (Eq.11.15) + corrected delta-ratio
 *    bands → compensation checks (Winter's, metabolic-alkalosis 0.7,
 *    respiratory acute 1/2, chronic 3.5/4 per HL Table 11.18).
 * 3. panelNotes(): conservative pattern notes, direction-specific.
 */
import { Analyte, AgeBand, RangeSet, getRange } from "../constants/labRanges";
import { anionGapValue } from "./labCalc";

/**
 * Own-key map lookup (loop27): a prototype-key analyte id
 * ("__proto__"/"constructor"/…) must behave exactly like an unknown
 * id — a plain-object lookup returns Object.prototype / the Object
 * constructor, whose missing .includes threw.
 */
const own = <T,>(m: Record<string, T>, k: string): T | undefined =>
  typeof k === "string" && Object.prototype.hasOwnProperty.call(m, k) ? m[k] : undefined;

export type Flag =
  | "critical-low"
  | "low"
  | "borderline"
  | "normal"
  | "high"
  | "category-high"
  | "critical-high"
  | "censored"
  | "none";

/**
 * loop25 defense-in-depth: a range with non-finite/inverted low-high
 * cannot flag (NaN bounds compared false everywhere and flagged every
 * value "normal"); a non-finite optional threshold behaves as omitted
 * (critLow Infinity flagged every value CRITICAL LOW).
 */
function saneRange(r: RangeSet | null, mode: string): RangeSet | null {
  // loop34: fields snapshotted once inside the try — a revoked /
  // throwing-getter range reads as no range ("none"), never a
  // throw and never a changing bound between check and flag.
  // loop35 (reaudit-loop34-3 §4.2): a relevant-side INVERTED
  // optional threshold (critHigh/catHigh inside the normal
  // window, catHigh above critHigh, critLow/borderlineLow at or
  // above low) likewise reads as no range — flagValue(a, band,
  // 5, {low:0, high:10, critHigh:1}) flagged "critical-high".
  // "none" (unreadable) is the safe direction: never a false
  // critical/category and never "normal" masking the tier.
  // Mode-irrelevant thresholds stay ignored exactly as before
  // (ceiling critLow / floor critHigh — effectiveRange can emit
  // those for stored customs, and the relevant side must keep
  // flagging). critLow >= borderlineLow drops only the
  // borderline tier: critical is kept and a borderline value
  // flags the more severe "low". Every published/effective
  // range satisfies the ordering (loop35c-A census), so typed
  // flags are unchanged.
  // Loop36 (reaudit-loop35-3 §4.2): the junk-type successor — a
  // present-but-junk-typed RELEVANT-side threshold
  // (critHigh "20"/null/{}/[]) was silently dropped, so a
  // critical value flagged merely "high"; low == high flagged
  // as a point range; and a borderlineLow far below low (-999
  // vs 45) flagged a very low value merely "borderline". Now:
  // junk-typed relevant threshold or low >= high reads as no
  // range ("none", never masking a tier as a lesser flag), and
  // a borderline band wider than |low| drops only the
  // borderline tier (value flags the more severe "low";
  // published HDL 40 vs 45 and plausible customs are far
  // narrower — loop36c-A census). A non-finite NUMBER threshold
  // (NaN/±Infinity) keeps the loop25 equivalence (== omitted,
  // pinned by audit-loop25c; effectiveRange does the same), and
  // mode-irrelevant junk stays ignored as above; effectiveRange
  // already finOrUndefs every threshold and requires low <
  // high, so typed flags are unchanged.
  try {
    if (!r || typeof r !== "object") return null;
    const low = r.low, high = r.high;
    const critLow = r.critLow, critHigh = r.critHigh;
    const catHigh = r.catHigh, borderlineLow = r.borderlineLow;
    if (!Number.isFinite(low) || !Number.isFinite(high) || low >= high) return null;
    const junk = (v: unknown) => v !== undefined && typeof v !== "number";
    if (mode !== "floor" && (junk(critHigh) || junk(catHigh))) return null;
    if (mode !== "ceiling" && (junk(critLow) || junk(borderlineLow))) return null;
    const finOrUndef = (v?: number) => (v !== undefined && Number.isFinite(v) ? v : undefined);
    const out: RangeSet = {
      low, high,
      critLow: finOrUndef(critLow), critHigh: finOrUndef(critHigh),
      catHigh: finOrUndef(catHigh), borderlineLow: finOrUndef(borderlineLow),
    };
    if (mode !== "floor") {
      if (out.critHigh !== undefined && out.critHigh <= high) return null;
      if (out.catHigh !== undefined && out.catHigh <= high) return null;
      if (out.catHigh !== undefined && out.critHigh !== undefined &&
          out.catHigh > out.critHigh) return null;
    }
    if (mode !== "ceiling") {
      if (out.critLow !== undefined && out.critLow >= low) return null;
      if (out.borderlineLow !== undefined && out.borderlineLow >= low) return null;
      if (out.borderlineLow !== undefined &&
          low - out.borderlineLow > Math.abs(low))
        out.borderlineLow = undefined;
      if (out.critLow !== undefined && out.borderlineLow !== undefined &&
          out.critLow >= out.borderlineLow)
        out.borderlineLow = undefined;
    }
    return out;
  } catch {
    return null;
  }
}

/**
 * Snapshot an analyte's flag inputs once (loop34, reaudit-loop33-3
 * §4.2): a revoked analyte / throwing kind/flagMode/ranges getter
 * flags "none" — the unreadable direction, never "normal" and
 * never a throw. Typed LAB_PANELS analytes snapshot identically.
 */
function flagInputs(
  a: Analyte, band: AgeBand, rangeOverride?: RangeSet | null,
): { r: RangeSet; mode: string } | null {
  try {
    if (!a || typeof a !== "object" || a.kind !== "numeric") return null;
    // loop35 (§4.2): a junk flagMode ({}, "bogus", …) read as
    // range mode and flagged both sides; only the enum (or
    // absent) flags — anything else is "none". Typed LAB_PANELS
    // analytes carry enum/absent only (loop35c-A census).
    const rawMode: unknown = a.flagMode;
    if (rawMode !== undefined && rawMode !== null &&
        rawMode !== "range" && rawMode !== "ceiling" && rawMode !== "floor")
      return null;
    const mode = (rawMode ?? "range") as string;
    const r = saneRange(
      rangeOverride !== undefined ? rangeOverride : getRange(a, band), mode);
    if (!r) return null;
    return { r, mode };
  } catch {
    return null;
  }
}

export function flagValue(a: Analyte, band: AgeBand, v: number, rangeOverride?: RangeSet | null): Flag {
  // loop27: a null/junk analyte container flags "none", never throws.
  if (!Number.isFinite(v)) return "none";
  const inputs = flagInputs(a, band, rangeOverride);
  if (!inputs) return "none";
  const { r, mode } = inputs;
  if (mode !== "floor") {
    if (r.critHigh !== undefined && v >= r.critHigh) return "critical-high";
    if (r.catHigh !== undefined && v >= r.catHigh) return "category-high";
    if (v > r.high) return "high";
  }
  if (mode !== "ceiling") {
    if (r.critLow !== undefined && v <= r.critLow) return "critical-low";
    if (r.borderlineLow !== undefined && v < r.borderlineLow) return "low";
    if (v < r.low) return r.borderlineLow !== undefined ? "borderline" : "low";
  }
  return "normal";
}

/**
 * Flag a CENSORED result ("<2", ">1000") by what the bound GUARANTEES
 * (reaudit M6) — never by the bound as if it were the value:
 *  - "<x": true value is below x. Critical-low only if x ≤ critLow,
 *    Low only if x ≤ low; otherwise the result cannot be classified
 *    against the high side (PCT "<2" is NOT critical-high) → "censored".
 *  - ">x": mirror image on the high side.
 * The UI always shows the inequality and a "true value beyond the bound"
 * note, so a guaranteed-Low "<54" glucose still reads as possibly critical.
 */
export function flagCensoredValue(
  a: Analyte,
  band: AgeBand,
  bound: number,
  censored: "<" | ">" | "≤" | "≥",
  rangeOverride?: RangeSet | null,
): Flag {
  if (!Number.isFinite(bound)) return "none";
  // loop26: a bogus censor mark must not fall into the ">" branch
  // ("=" at bound 999 flagged critical-high) — unclassifiable = "none".
  if (censored !== "<" && censored !== ">" && censored !== "≤" && censored !== "≥")
    return "none";
  // loop34: same hostile-shape snapshot as flagValue.
  const inputs = flagInputs(a, band, rangeOverride);
  if (!inputs) return "none";
  const { r, mode } = inputs;
  if (censored === "<" || censored === "≤") {
    const strict = censored === "<"; // true value is strictly below bound
    if (mode !== "ceiling") {
      // critLow values like 53.9 / 39.9 encode "<54" / "<40" thresholds:
      // a censored bound at the round number guarantees the critical tier.
      const critBound =
        r.critLow !== undefined && r.critLow % 1 >= 0.89 ? Math.ceil(r.critLow) : r.critLow;
      // Equality (reaudit W3): "≤54" may be exactly 54 — NOT critical
      // (ADA <54). Only a strict "<54" guarantees the critical tier.
      // For an exact critLow, "≤critLow" does guarantee it.
      if (critBound !== undefined) {
        const isRoundTrick = r.critLow !== undefined && r.critLow % 1 >= 0.89;
        if (isRoundTrick ? (strict ? bound <= critBound : bound < critBound) : bound <= critBound)
          return "critical-low";
      }
      if (r.borderlineLow !== undefined) {
        // Guarantee-only (W4): "<45" HDL guarantees Borderline-or-Low,
        // never plain Low; "≤40" may sit exactly on the borderline floor.
        if (strict ? bound <= r.borderlineLow : bound < r.borderlineLow) return "low";
        if (strict ? bound <= r.low : bound < r.low) return "borderline";
      } else if (strict ? bound <= r.low : bound < r.low) {
        return "low";
      }
    }
    // Ceiling analyte (or bound below the ceiling): the true value is
    // guaranteed not-high. "<0" lactate is never "Low" (W4).
    if (mode === "ceiling" && bound <= r.high) return "normal";
    return "censored";
  }
  const strict = censored === ">"; // true value is strictly above bound
  if (mode !== "floor") {
    if (r.critHigh !== undefined && bound >= r.critHigh) return "critical-high";
    if (r.catHigh !== undefined && bound >= r.catHigh) return "category-high";
    // "≥high" may sit exactly on the normal bound — not guaranteed High.
    if (strict ? bound >= r.high : bound > r.high) return "high";
  }
  if (mode === "floor" && bound >= r.low) return "normal";
  return "censored";
}

/**
 * Qualitative results that must ALERT, not render as plain rows (M12):
 * growth in a sterile site, parasites, reactive screens, drug resistance,
 * incompatible crossmatch. Keyed by analyte id; value must match exactly.
 */
export const QUALITATIVE_ALERTS: Record<string, string[]> = {
  "bc-aerobic": ["Growth — organism reported"],
  "bc-anaerobic": ["Growth — organism reported"],
  "bc-fungal": ["Growth — organism reported"],
  "et-cs": ["Growth — organism reported"],
  "urine-cs": ["Growth — organism reported"],
  "wound-cs": ["Growth — organism reported"],
  "fluid-cs": ["Growth — organism reported"],
  "csf-cs": ["Growth — organism reported"],
  "csf-gram": ["Organisms seen"],
  "csf-latex": ["Positive"],
  crossmatch: ["Incompatible"],
  dct: ["Positive"],
  ict: ["Positive"],
  "malaria-smear": ["Parasites seen — species reported"],
  "malaria-ict": ["Positive"],
  hiv: ["Reactive"],
  hbsag: ["Reactive"],
  "anti-hcv": ["Reactive"],
  genexpert: ["MTB detected — RIF resistant", "MTB detected — RIF sensitive", "MTB detected — RIF indeterminate"],
  afb: ["Positive"],
  "dengue-ns1": ["Positive"],
  "dengue-igm": ["Positive"],
  typhidot: ["Positive"],
  "anti-hav": ["Positive"],
  "anti-hev": ["Positive"],
  g6pd: ["Deficient"],
  fdp: ["Positive"],
  uds: ["Positive — substance reported"],
  "urine-ketones": ["Large (+++/++++)"],
  "u-ketones": ["Large (+++/++++)"],
  "u-protein": ["++", "+++", "++++"],
  "u-nitrite": ["Positive"],
  "u-le": ["Positive"],
  "u-blood": ["Positive"],
  "u-glucose": ["Positive"],
  "stool-ob": ["Positive"],
  "hpylori-ag": ["Positive"],
  ana: ["Positive"],
  anca: ["Positive"],
  "dengue-igg": ["Positive"],
};

export function qualitativeAlert(analyteId: string, value: string): boolean {
  return (own(QUALITATIVE_ALERTS, analyteId) ?? []).includes(value);
}

/**
 * Moderate qualitative positives below the alert tier (reaudit M-1):
 * moderate ketones in a DKA context and 1+ protein in a nephrotic
 * context are exactly the results that matter — they are marked
 * "attention" (counted, spoken, carded) without crying ALERT.
 */
export const QUALITATIVE_ATTENTION: Record<string, string[]> = {
  "urine-ketones": ["Moderate (++)"],
  "u-ketones": ["Moderate (++)"],
  "u-protein": ["+"],
};
export function qualitativeAttention(analyteId: string, value: string): boolean {
  return qualitativeAlert(analyteId, value) ||
    (own(QUALITATIVE_ATTENTION, analyteId) ?? []).includes(value);
}

// loop28: null-prototype map — FLAG_LABEL["__proto__"] is undefined,
// never Object.prototype (a junk flag in share/print rows printed
// "[object Object]" / threw in esc()).
export const FLAG_LABEL: Record<Flag, string> = Object.assign(Object.create(null), {
  "critical-low": "CRITICAL LOW",
  low: "Low",
  borderline: "Borderline",
  normal: "Normal",
  high: "High",
  "category-high": "HIGH CATEGORY",
  "critical-high": "CRITICAL HIGH",
  censored: "CENSORED — bound only",
  none: "—",
});

/** Safe flag label for any row value: unknown/junk flags read "—". */
export function flagLabel(flag: unknown): string {
  return typeof flag === "string" &&
    Object.prototype.hasOwnProperty.call(FLAG_LABEL, flag)
    ? FLAG_LABEL[flag as Flag] : "—";
}

// ─── Acid–base engine ────────────────────────────────────────────────────────
export interface GasValues {
  ph?: number;
  pco2?: number;
  hco3?: number;
  na?: number;
  cl?: number;
  /** g/dL — enables albumin-corrected anion gap (HL Eq.11.14) */
  albumin?: number;
  /** base excess mmol/L — cross-checked against HCO₃⁻ (loop6 M2) */
  be?: number;
}

export type GasSample = "arterial" | "venous" | "capillary";

interface GasThresholds {
  phLo: number; phHi: number; pco2Lo: number; pco2Hi: number;
  hco3Lo: number; hco3Hi: number; label: string;
  /** age/sample-anchored baselines for the coefficient compensations
   *  (metabolic alkalosis / respiratory). Winter's formula and the
   *  delta gap do NOT use these — they use the HL equations as written
   *  (reaudit loop4 W2). */
  baseHco3: number; basePco2: number;
}
/**
 * Age-banded thresholds (M4/W6). Arterial PaCO2: HL Table 29.1 newborn
 * 27–40, child/adult 32–48 mmHg. HCO3- runs lower in neonates/infants.
 * Venous pH runs ~0.03 below arterial at EVERY age (neonatal venous
 * 7.26–7.42, not the adult 7.31–7.41), PvCO2 2–8 mmHg above PaCO2.
 * Coefficient-compensation baselines are anchored to the band/sample
 * midpoints; Winter's formula and the delta gap use the HL equations
 * as written at every age (loop4 W2).
 */
function gasThresholds(sample: GasSample, band: AgeBand): GasThresholds {
  const young = band === "neonate" ? 0 : band === "infant" ? 1 : 2;
  if (sample === "venous") {
    return {
      phLo: [7.26, 7.28, 7.31][young], phHi: [7.42, 7.42, 7.41][young],
      pco2Lo: [29, 34, 34][young], pco2Hi: [48, 56, 56][young],
      hco3Lo: [17, 19, 22][young], hco3Hi: [25, 27, 29][young],
      baseHco3: [21, 23, 25][young], basePco2: [38, 45, 45][young],
      label: "venous",
    };
  }
  return {
    phLo: band === "neonate" ? 7.29 : 7.35, phHi: 7.45,
    pco2Lo: [27, 32, 32][young], pco2Hi: [40, 48, 48][young],
    hco3Lo: [16, 18, 21][young], hco3Hi: [24, 26, 28][young],
    baseHco3: [20, 22, 24][young], basePco2: [33, 40, 40][young],
    label: sample === "capillary" ? "capillary (arterialised)" : "arterial",
  };
}

/**
 * loop27: note rounding must never print Infinity — the multiply can
 * overflow a finite extreme (n1(1e308)) and compensation expectations
 * can themselves overflow; saturate to the finite extreme instead.
 * Reachable values round exactly as before.
 */
const satRound = (x: number, scale: number) => {
  if (x === Infinity) return Number.MAX_VALUE;
  if (x === -Infinity) return -Number.MAX_VALUE;
  const r = Math.round(x * scale) / scale;
  return Number.isFinite(r) ? r : x;
};
const n1 = (x: number) => satRound(x, 10);
const n2 = (x: number) => satRound(x, 100);

/** Henderson–Hasselbalch predicted pH; NaN when inputs cannot form a gas. */
export function predictedPh(pco2: number, hco3: number): number {
  if (!Number.isFinite(pco2) || !Number.isFinite(hco3) || !(pco2 > 0) || !(hco3 > 0)) return NaN;
  const direct = 6.1 + Math.log10(hco3 / (0.03 * pco2));
  if (Number.isFinite(direct)) return direct;
  // loop27: the ratio over/underflowed at representable extremes
  // (subnormal pCO2, MAX_VALUE HCO3-) — the log-difference form stays
  // finite; the caller's inconsistency verdict is unchanged.
  return 6.1 + Math.log10(hco3) - Math.log10(0.03) - Math.log10(pco2);
}

export function interpretGas(g: GasValues, sample: GasSample = "arterial", band: AgeBand = "child"): string[] {
  // loop25 defense-in-depth: a non-finite field behaves exactly as if
  // omitted — NaN/Infinity must never reach a note or a comparison
  // (Infinity pCO2 previously read as respiratory acidosis).
  // loop27: a null/junk container behaves as {} and junk sample/band
  // enums normalise to the arterial/child defaults they already fell
  // back to — so no junk string is ever interpolated into a note.
  if (!g || typeof g !== "object") g = {};
  if (sample !== "arterial" && sample !== "venous" && sample !== "capillary")
    sample = "arterial";
  if (band !== "neonate" && band !== "infant" && band !== "child" &&
      band !== "adolescent" && band !== "adult")
    band = "child";
  // loop34 (reaudit-loop33-3 §4.2): snapshot the known fields
  // once — a revoked container / throwing field getter threw at
  // Object.entries. Unreadable is an explicit note, never
  // silence that reads as "no abnormality" and never an
  // interpretation of partly-read numbers. A non-finite field
  // still behaves exactly as omitted (loop25); extra fields are
  // ignored as before. Typed object literals snapshot identically.
  try {
    const src = g as Record<string, unknown>;
    const snap: GasValues = {};
    for (const k of ["ph", "pco2", "hco3", "na", "cl", "albumin", "be"] as const) {
      const v = src[k];
      if (Number.isFinite(v)) snap[k] = v as number;
    }
    g = snap;
  } catch {
    return ["⚠ Blood gas values could not be read — recheck the printed values / repeat the gas. No acid–base interpretation is given for unreadable numbers."];
  }
  const out: string[] = [];
  const { ph, pco2, hco3 } = g;
  if (ph === undefined && pco2 === undefined && hco3 === undefined) {
    // BE-only entry (loop6 M2): say what BE alone can and cannot do —
    // never silence that reads as "no abnormality".
    if (g.be !== undefined && Number.isFinite(g.be)) {
      const T0 = gasThresholds(sample, band);
      out.push(
        `Base excess ${g.be} mmol/L entered without pH/pCO₂/HCO₃⁻ — BE alone cannot name the acid–base disorder (it is calculated from the gas and moves with the metabolic component: a negative BE supports a metabolic acidosis component, a positive BE a metabolic alkalosis component, against the ${band} HCO₃⁻ baseline ≈ ${T0.baseHco3}). Enter pH, pCO₂ and HCO₃⁻ for the full interpretation.`,
      );
    }
    return out;
  }
  const T = gasThresholds(sample, band);
  const venousNote =
    sample === "venous"
      ? ` Venous ${band} thresholds used (pH ${T.phLo}–${T.phHi}, pCO₂ ${T.pco2Lo}–${T.pco2Hi}, HCO₃⁻ ${T.hco3Lo}–${T.hco3Hi}); compensation formulas are arterial-derived, so venous estimates are approximate — venous gas assesses acid–base, not oxygenation.`
      : band === "neonate" || band === "infant"
        ? ` ${band === "neonate" ? "Neonatal" : "Infant"} thresholds used (pH ${T.phLo}–${T.phHi}, pCO₂ ${T.pco2Lo}–${T.pco2Hi} — HL Table 29.1 newborn PaCO₂ 27–40 — HCO₃⁻ ${T.hco3Lo}–${T.hco3Hi}).`
        : "";
  // loop6 M2: Winter's is an ARTERIAL PaCO₂ equation. On a venous gas
  // the caveat must travel with the compensation verdict itself (and
  // with the no-pH conditional), not only with the pH line — PvCO₂
  // normally runs 2–8 mmHg above PaCO₂, so a venous pCO₂ sitting on
  // the arterial expectation may already be relatively low.
  const venousWinter =
    sample === "venous"
      ? " ⚠ Venous sample: Winter's formula predicts ARTERIAL PaCO₂ and PvCO₂ normally runs 2–8 mmHg above PaCO₂ — judge venous compensation against an expectation roughly 2–8 mmHg higher, and confirm with an arterial gas if the distinction changes management."
      : "";

  // Henderson–Hasselbalch validation: gas HCO3 is calculated from pH/pCO2,
  // so a large mismatch means transcription/sample error, not a disorder.
  if (ph !== undefined && pco2 !== undefined && hco3 !== undefined) {
    const pred = predictedPh(pco2, hco3);
    if (!Number.isFinite(pred) || Math.abs(pred - ph) > 0.05) {
      out.push(
        `⚠ INCONSISTENT GAS — pH ${ph}, pCO₂ ${pco2} and HCO₃⁻ ${hco3} cannot coexist (Henderson–Hasselbalch predicts pH ≈ ${Number.isFinite(pred) ? n2(pred) : "—"}). This is a transcription or sample error: recheck the printed values / repeat the gas. No acid–base interpretation is given for impossible numbers.`,
      );
      return out;
    }
  }

  const metAcid = hco3 !== undefined && hco3 < T.hco3Lo;
  const metAlk = hco3 !== undefined && hco3 > T.hco3Hi;
  const respAcid = pco2 !== undefined && pco2 > T.pco2Hi;
  const respAlk = pco2 !== undefined && pco2 < T.pco2Lo;

  if (ph !== undefined) {
    if (ph < T.phLo) out.push(`pH ${ph} — acidaemia (${T.label} range ${T.phLo}–${T.phHi}).${venousNote}`);
    else if (ph > T.phHi) out.push(`pH ${ph} — alkalaemia (${T.label} range ${T.phLo}–${T.phHi}).${venousNote}`);
    else
      out.push(
        `pH ${ph} — within the ${T.label} normal range${metAcid || metAlk || respAcid || respAlk ? ", but HCO₃⁻/pCO₂ are abnormal — a compensated or mixed disorder is present (below)" : ""}.${venousNote}`,
      );
  }

  if (hco3 !== undefined && pco2 !== undefined) {
    const acidPh = ph !== undefined && ph < T.phLo;
    const alkPh = ph !== undefined && ph > T.phHi;
    // Both primaries in the pH direction = mixed disorder, full stop.
    // Opposite-direction abnormality is tested against expected
    // compensation — mismatch names the second disorder.
    let primaries: string[];
    if (ph === undefined) {
      // No pH: the primary disorder CANNOT be named (M3) — describe the
      // components and give both compensation expectations conditionally.
      primaries = [];
      const comps = [
        metAcid && `low HCO₃⁻ (${hco3})`,
        metAlk && `raised HCO₃⁻ (${hco3})`,
        respAcid && `raised pCO₂ (${pco2})`,
        respAlk && `low pCO₂ (${pco2})`,
      ].filter(Boolean) as string[];
      out.push(
        comps.length
          ? `pH not entered — the primary disorder cannot be determined from HCO₃⁻/pCO₂ alone. Components present: ${comps.join(" + ")}. Enter the pH to separate a compensated single disorder from a mixed disorder.`
          : "pH not entered — HCO₃⁻ and pCO₂ are both in range; enter the pH for a full acid–base read.",
      );
      if (sample === "venous") out.push(`Venous sample — venous ${band} thresholds used (pCO₂ ${T.pco2Lo}–${T.pco2Hi}, HCO₃⁻ ${T.hco3Lo}–${T.hco3Hi}); compensation formulas are arterial-derived, so venous estimates are approximate.`);
      if (metAcid) out.push(`IF the primary process is metabolic acidosis, expected pCO₂ ≈ ${n1(1.5 * hco3 + 8)} ± 2 mmHg (Winter's formula as written, HL Table 11.18: PaCO₂ = 1.5 × [HCO₃⁻] + 8 ± 2) — actual ${pco2}.${venousWinter}`);
      if (metAlk) out.push(`IF the primary process is metabolic alkalosis, expected pCO₂ ≈ ${n1(T.basePco2 + 0.7 * (hco3 - T.baseHco3))} ± 5 mmHg (HL Table 11.18 coefficient ↑7 per 10 HCO₃⁻, applied from the age-anchored baseline HCO₃⁻ ${T.baseHco3} / pCO₂ ${T.basePco2} — a local adaptation; HL gives the coefficient, not a neonatal baseline) — actual ${pco2}.`);
      if (respAcid) out.push(`IF the primary process is respiratory acidosis, expected HCO₃⁻ ≈ ${n1(T.baseHco3 + ((pco2 - T.basePco2) / 10) * 1)} acute / ${n1(T.baseHco3 + ((pco2 - T.basePco2) / 10) * 3.5)} chronic mmol/L (HL Table 11.18 coefficients, age-anchored baseline — local adaptation) — actual ${hco3}.`);
      if (respAlk) out.push(`IF the primary process is respiratory alkalosis, expected HCO₃⁻ ≈ ${n1(T.baseHco3 - ((T.basePco2 - pco2) / 10) * 2)} acute / ${n1(T.baseHco3 - ((T.basePco2 - pco2) / 10) * 4)} chronic mmol/L (HL Table 11.18 coefficients, age-anchored baseline — local adaptation) — actual ${hco3}.`);
    } else if (acidPh) primaries = [metAcid && "metAcid", respAcid && "respAcid"].filter(Boolean) as string[];
    else if (alkPh) primaries = [metAlk && "metAlk", respAlk && "respAlk"].filter(Boolean) as string[];
    else {
      // Normal pH with opposing abnormalities (M3): name ONE primary —
      // the process on the side of the pH midpoint the value sits — and
      // let its compensation check judge the other component. Never
      // state both as primary facts.
      const acidSide = [metAcid && "metAcid", respAcid && "respAcid"].filter(Boolean) as string[];
      const alkSide = [metAlk && "metAlk", respAlk && "respAlk"].filter(Boolean) as string[];
      if (acidSide.length && alkSide.length) {
        const mid = (T.phLo + T.phHi) / 2;
        primaries = ph <= mid ? acidSide : alkSide;
        out.push(
          `Normal pH on the ${ph <= mid ? "acid" : "alkaline"} side of the range with opposing HCO₃⁻/pCO₂ abnormalities — read below as a compensated ${ph <= mid ? "acid" : "alkaline"} process first; a mixed disorder is named only if the compensation check fails. The clinical history separates chronic compensation from a second primary process.`,
        );
      } else primaries = [...acidSide, ...alkSide];
    }

    if ((acidPh || alkPh) && primaries.length === 0) {
      out.push("pH is abnormal but neither HCO₃⁻ nor pCO₂ explains it in the expected direction — recheck values and sample type.");
    }
    if (primaries.length > 1 && (acidPh || alkPh)) {
      out.push("MIXED DISORDER: two primary processes in the same direction are present (below) — compensation never overshoots, so both are primary.");
    }

    if (primaries.includes("metAcid")) {
      // Winter's formula EXACTLY as HL Table 11.18 writes it (W2):
      // PaCO₂ = 1.5 × [HCO₃⁻] + 8 ± 2 at every age — no age anchor.
      const exp = 1.5 * hco3 + 8;
      out.push(`Metabolic acidosis (HCO₃⁻ ${hco3}). Expected compensatory pCO₂ ≈ ${n1(exp)} ± 2 mmHg (Winter's formula as written, HL Table 11.18: PaCO₂ = 1.5 × [HCO₃⁻] + 8 ± 2${band === "neonate" || band === "infant" ? "; HL gives no neonatal variant of this equation, so correlate with the clinical picture" : ""}).`);
      if (pco2 > exp + 2) out.push(`Actual pCO₂ ${pco2} is HIGHER than expected — additional respiratory acidosis (inadequate ventilation / compensation).${venousWinter}`);
      else if (pco2 < exp - 2) out.push(`Actual pCO₂ ${pco2} is LOWER than expected — additional respiratory alkalosis.${venousWinter}`);
      else out.push(`Actual pCO₂ ${pco2} matches the arterial expectation — respiratory compensation is appropriate${sample === "venous" ? " by arterial criteria (see venous caveat)" : ""}.${venousWinter}`);
    }
    if (primaries.includes("metAlk")) {
      const exp = T.basePco2 + 0.7 * (hco3 - T.baseHco3);
      out.push(`Metabolic alkalosis (HCO₃⁻ ${hco3}). Expected compensatory pCO₂ ≈ ${n1(exp)} ± 5 mmHg (HL Table 11.18 coefficient ↑pCO₂ 7 per 10 HCO₃⁻, applied from the age-anchored baseline HCO₃⁻ ${T.baseHco3} / pCO₂ ${T.basePco2} — a local adaptation; HL gives the coefficient, not a neonatal baseline).`);
      if (pco2 > exp + 5) out.push(`Actual pCO₂ ${pco2} is higher than expected — additional respiratory acidosis.`);
      else if (pco2 < exp - 5) out.push(`Actual pCO₂ ${pco2} is lower than expected — additional respiratory alkalosis.`);
      else out.push(`Actual pCO₂ ${pco2} is in the expected compensatory range.`);
    }
    if (primaries.includes("respAcid")) {
      const d = (pco2 - T.basePco2) / 10;
      const acute = T.baseHco3 + d * 1;
      const chronic = T.baseHco3 + d * 3.5;
      out.push(`Respiratory acidosis (pCO₂ ${pco2}). Expected HCO₃⁻: acute ≈ ${n1(acute)}, chronic ≈ ${n1(chronic)} mmol/L (HL Table 11.18 coefficients from the age-anchored baseline HCO₃⁻ ${T.baseHco3} / pCO₂ ${T.basePco2} — local adaptation).`);
      if (hco3 > chronic + 2) out.push(`Actual HCO₃⁻ ${hco3} exceeds even chronic compensation — additional metabolic alkalosis.`);
      else if (hco3 >= acute - 2 && hco3 <= chronic + 2)
        out.push(`Actual HCO₃⁻ ${hco3} fits ${hco3 < (acute + chronic) / 2 ? "acute (or early) respiratory acidosis" : "chronic / compensated respiratory acidosis"}.`);
      else out.push(`Actual HCO₃⁻ ${hco3} is below acute compensation — additional metabolic acidosis.`);
    }
    if (primaries.includes("respAlk")) {
      const d = (T.basePco2 - pco2) / 10;
      const acute = T.baseHco3 - d * 2;
      const chronic = T.baseHco3 - d * 4; // HL Table 11.18 chronic coefficient is 4
      out.push(`Respiratory alkalosis (pCO₂ ${pco2}). Expected HCO₃⁻: acute ≈ ${n1(acute)}, chronic ≈ ${n1(chronic)} mmol/L (HL Table 11.18 coefficients from the age-anchored baseline HCO₃⁻ ${T.baseHco3} / pCO₂ ${T.basePco2} — local adaptation).`);
      if (hco3 < chronic - 2) out.push(`Actual HCO₃⁻ ${hco3} is below chronic compensation — additional metabolic acidosis.`);
      else if (hco3 > acute + 2) out.push(`Actual HCO₃⁻ ${hco3} is above acute compensation — additional metabolic alkalosis.`);
      else if (alkPh && hco3 < acute - 2)
        out.push(`Actual HCO₃⁻ ${hco3} is below acute compensation but within the chronic range. With alkalaemia this favours an acute respiratory alkalosis PLUS a concurrent metabolic acidosis (or a chronic respiratory alkalosis with an acute change) — check anion gap, lactate and history; do not dismiss the low HCO₃⁻ as compensation alone.`);
      else out.push(`Actual HCO₃⁻ ${hco3} fits ${hco3 > (acute + chronic) / 2 ? "acute respiratory alkalosis" : "chronic / compensated respiratory alkalosis"}.`);
    }
    // Opposite-direction process not captured above (e.g. acidaemia with
    // high HCO3 but pCO2 not high enough to be primary): name it.
    if (acidPh && metAlk && !primaries.includes("respAcid"))
      out.push("HCO₃⁻ is raised despite acidaemia — a concurrent metabolic alkalosis (or chronic respiratory compensation) coexists; check chloride, volume status and diuretics/vomiting.");
    if (alkPh && metAcid && !primaries.includes("respAlk"))
      out.push("HCO₃⁻ is low despite alkalaemia — a concurrent metabolic acidosis coexists; check anion gap and lactate.");
  } else if (hco3 !== undefined || pco2 !== undefined) {
    out.push("Compensation can only be checked when both HCO₃⁻ and pCO₂ are entered.");
  }

  // Anion gap (HL Ch.11: normal 12±2; >15 = AGMA; >20 primary AGMA
  // regardless of pH/HCO3) + albumin correction (Eq.11.14) + delta gap
  // (Eq.11.15) + corrected delta-ratio bands.
  if (g.na !== undefined && g.cl !== undefined && hco3 !== undefined) {
    // loop27: overflow-cancellation — a representable gap is computed
    // even when cl + hco3 overflows (MAX/MAX/MAX → −MAX, warned
    // negative); a truly unrepresentable gap refuses cleanly instead
    // of printing "= Infinity mmol/L" and judging verdicts from it.
    const agRaw = anionGapValue(g.na, g.cl, hco3);
    if (agRaw === null) {
      out.push("⚠ Anion gap could not be calculated from the entered values — recheck the Na⁺/Cl⁻/HCO₃⁻ transcription, sample identity and units before using it. No anion-gap verdict is given for impossible numbers.");
    } else {
    let ag = agRaw;
    let agText = `Anion gap = ${g.na} − (${g.cl} + ${hco3}) = ${n1(agRaw)} mmol/L (HL normal 12 ± 2, without K⁺).`;
    if (g.albumin !== undefined && (g.albumin > 6.0 || g.albumin < 0.5)) {
      // M-7 + loop6 M2: an implausible albumin on EITHER side (8.0, or
      // 0.1 as a decimal slip for 1.0) must never manufacture or
      // un-raise a gap — correction refused, raw AG stands.
      agText += ` ⚠ Albumin ${g.albumin} g/dL is implausible for the correction (check decimal/unit — g/L values must be converted) — albumin correction NOT applied; the uncorrected gap above stands.`;
    } else if (g.albumin !== undefined && g.albumin > 0 &&
        Number.isFinite(agRaw + 2.5 * (4.0 - g.albumin))) {
      ag = agRaw + 2.5 * (4.0 - g.albumin);
      agText += ` Albumin-corrected AG = ${n1(agRaw)} + 2.5 × (4.0 − ${g.albumin}) = ${n1(ag)} mmol/L (HL Eq.11.14)${g.albumin < 4.0 ? " — hypoalbuminaemia hides a raised gap, so the corrected value is the one to judge" : g.albumin > 4.0 ? " — albumin above 4.0 lowers the corrected gap" : " — albumin is 4.0, so the correction does not change the gap"}.${g.albumin > 5.0 ? " Albumin is unusually high — recheck the albumin value." : ""}`;
    } else if (g.albumin !== undefined && g.albumin > 0) {
      agText += " Albumin correction could not be calculated from the entered values — albumin correction NOT applied; the uncorrected gap above stands.";
    } else {
      agText += " Enter albumin (same draw) for the albumin-corrected gap — low albumin hides a raised gap.";
    }
    out.push(agText);
    if (ag > 20) {
      out.push("AG >20 — primary high-anion-gap metabolic acidosis is present regardless of pH/HCO₃⁻ (HL Ch.11): lactate, ketones, renal failure, toxins.");
    } else if (ag > 15) {
      out.push("Raised anion gap (>15) — high-AG metabolic acidosis component present (lactate, ketones, renal failure, toxins).");
    } else if (ag > 14) {
      out.push("Anion gap is above the HL normal range (12 ± 2) but ≤15 — borderline; correlate with lactate/ketones and trend.");
    }
    if (ag >= 0 && ag < 10) {
      // loop8 M5: a low gap is not a normal gap.
      out.push(`⚠ LOW anion gap (${n1(ag)} mmol/L, HL normal 12 ± 2) — recheck the Na⁺/Cl⁻/HCO₃⁻ transcription, sample identity and units; do not read this as a normal gap.`);
    }
    if (ag < 0) {
      // m6: a negative gap is never a true value to interpret.
      out.push(`⚠ NEGATIVE anion gap (${n1(ag)} mmol/L) — this is not a physiological value to interpret: recheck the Na⁺/Cl⁻/HCO₃⁻ transcription, sample identity and units, and ask the laboratory to repeat (assay interference — e.g. paraprotein, lithium, bromide — can also drive the gap down). Do not use this gap for acid–base decisions until it is explained.`);
    }
    if (ag > 14) {
      // Delta gap EXACTLY as HL Eq.11.15 writes it (W2):
      // DG = (AG − 12) − (24 − HCO₃⁻) at every age — no age anchor.
      // It runs at ANY HCO3- (M2): with HCO3- >= 24 a raised gap is
      // exactly how a concurrent metabolic alkalosis hides.
      // loop27: direct form whenever finite; the rearranged form only
      // recovers an overflow-cancellation, and a truly unrepresentable
      // delta gap saturates (branch direction is still exact).
      let dg = ag - 12 - (24 - hco3);
      if (!Number.isFinite(dg)) dg = (ag + hco3) - 36;
      if (!Number.isFinite(dg)) dg = dg > 0 ? Number.MAX_VALUE : -Number.MAX_VALUE;
      if (dg > 6) out.push(`Delta gap ${n1(dg)} (>6, HL Eq.11.15: (AG − 12) − (24 − HCO₃⁻)) — high-AG acidosis PLUS metabolic alkalosis (or chronic respiratory acidosis)${hco3 >= 24 ? " — the normal/raised HCO₃⁻ is the alkalosis masking the acidosis; do not be reassured by it" : ""}.`);
      else if (dg < -6) out.push(`Delta gap ${n1(dg)} (<−6, HL Eq.11.15: (AG − 12) − (24 − HCO₃⁻)) — high-AG acidosis PLUS normal-AG (hyperchloraemic) acidosis.`);
      else out.push(`Delta gap ${n1(dg)} (−6 to +6, HL Eq.11.15: (AG − 12) − (24 − HCO₃⁻)) — no second metabolic process by delta gap.`);
      if (hco3 < 22) {
        // loop27: denominator > 0 here, so an overflowing ratio
        // saturates with its exact sign instead of printing Infinity.
        let dr = (ag - 12) / (24 - hco3);
        if (!Number.isFinite(dr)) dr = dr > 0 ? Number.MAX_VALUE : -Number.MAX_VALUE;
        if (dr < 0.4) out.push(`Delta ratio ${n1(dr)} [adult-derived adjunct, not paediatric-validated] (<0.4) — predominantly normal-AG acidosis.`);
        else if (dr < 0.8) out.push(`Delta ratio ${n1(dr)} [adult-derived adjunct, not paediatric-validated] (0.4–0.8) — combined high-AG and normal-AG acidosis.`);
        else if (dr <= 2) out.push(`Delta ratio ${n1(dr)} [adult-derived adjunct, not paediatric-validated] (0.8–2) — fairly pure high-AG metabolic acidosis.`);
        else out.push(`Delta ratio ${n1(dr)} [adult-derived adjunct, not paediatric-validated] (>2) — high-AG acidosis plus concurrent metabolic alkalosis (or chronic respiratory acidosis).`);
      }
    } else if (ag >= 10 && ag <= 14 && hco3 < T.hco3Lo) {
      out.push("Normal anion gap with a low HCO₃⁻ — normal-AG (hyperchloraemic) metabolic acidosis pattern.");
    }
    }
  }

  // Base-excess cross-check (loop6 M2): BE is calculated from the gas,
  // so it must move with HCO₃⁻ against the band baseline. A BE pointing
  // the opposite way to HCO₃⁻ is a transcription/sample inconsistency,
  // never a second disorder to interpret.
  if (g.be !== undefined && Number.isFinite(g.be) && hco3 !== undefined) {
    const expectedBe = hco3 - T.baseHco3;
    if (Math.abs(g.be - expectedBe) > 6) {
      out.push(
        `⚠ BASE EXCESS INCONSISTENT — BE ${g.be} mmol/L does not fit HCO₃⁻ ${hco3} (BE should sit near HCO₃⁻ − ${T.baseHco3} ≈ ${n1(expectedBe)} for this age band; analysers calculate BE from pH/HCO₃⁻). Recheck the printed BE/HCO₃⁻ transcription and sample identity before using either.`,
      );
    } else {
      out.push(
        `Base excess ${g.be} mmol/L is consistent with HCO₃⁻ ${hco3} (metabolic component ${g.be < -2 ? "acidotic" : g.be > 2 ? "alkalotic" : "near neutral"}).`,
      );
    }
  } else if (g.be !== undefined && Number.isFinite(g.be)) {
    out.push(
      `Base excess ${g.be} mmol/L noted — enter HCO₃⁻ to cross-check it (BE is calculated from the gas and must move with HCO₃⁻).`,
    );
  }
  return out;
}

// ─── Pattern notes for non-gas panels ────────────────────────────────────────
export function panelNotes(
  panelId: string,
  values: Record<string, number>,
  flags: Record<string, Flag>,
  band: AgeBand = "child",
  censored: Record<string, "<" | ">" | "≤" | "≥"> = {},
): string[] {
  // loop25: non-finite values behave as omitted — never interpolated
  // into a note ("Glucose Infinity mg/dL", "Glucose undefined mg/dL").
  // loop27: null/junk containers behave as empty; a junk band
  // normalises to "child" so it is never interpolated into a note.
  if (!values || typeof values !== "object") values = {};
  if (!flags || typeof flags !== "object") flags = {};
  if (!censored || typeof censored !== "object") censored = {};
  if (band !== "neonate" && band !== "infant" && band !== "child" &&
      band !== "adolescent" && band !== "adult")
    band = "child";
  // loop34 (reaudit-loop33-3 §4.2): snapshot all three records
  // once — revoked containers / throwing getters threw at
  // Object.entries or at the first flag read, and a critical
  // flag behind a throwing getter must not silently vanish.
  // Unreadable is one explicit note. Non-finite values still
  // behave as omitted (loop25); junk flag/censor values read as
  // absent, exactly as their comparisons already behaved.
  // Component-state records snapshot identically.
  try {
    values = Object.fromEntries(
      Object.entries(values).filter(([, v]) => Number.isFinite(v)),
    );
    flags = Object.fromEntries(
      Object.entries(flags).filter(([, v]) => typeof v === "string"),
    ) as Record<string, Flag>;
    censored = Object.fromEntries(
      Object.entries(censored).filter(
        ([, v]) => v === "<" || v === ">" || v === "≤" || v === "≥"),
    ) as Record<string, "<" | ">" | "≤" | "≥">;
  } catch {
    return ["⚠ Panel values could not be read — recheck the printed report. No pattern notes are given for unreadable values."];
  }
  const out: string[] = [];
  const F = (id: string) => flags[id] ?? "none";
  const abnormal = (id: string) => ["low", "high", "category-high", "critical-low", "critical-high"].includes(F(id));
  const crit = (id: string) => F(id) === "critical-low" || F(id) === "critical-high";

  switch (panelId) {
    case "electrolytes": {
      if (crit("k"))
        out.push("CRITICAL potassium — continuous ECG monitoring and urgent correction per your unit protocol. If the value is unexpected, repeat on a non-haemolysed sample, but do not delay treatment of a symptomatic patient.");
      if (crit("na"))
        out.push("CRITICAL sodium — correct at a controlled rate (too-rapid correction is itself dangerous); follow your unit / Harriet Lane guidance.");
      if (F("glucose") === "critical-low")
        out.push("Severe hypoglycaemia — treat and recheck promptly (see action card).");
      if (F("glucose") === "category-high" || F("glucose") === "critical-high")
        out.push(
          values["glucose"] !== undefined && values["glucose"] >= 250
            ? "Glucose ≥250 mg/dL (DKA-check category) — check ketones and a blood gas for DKA."
            : values["glucose"] !== undefined
              ? `Glucose ${values["glucose"]} mg/dL is in the ${band} critical-high range — in a neonate/infant review sepsis, stress and glucose infusions, and check ketones/gas; this is below the ≥250 DKA-check category.`
              : `Glucose is in the ${band} critical-high range — in a neonate/infant review sepsis, stress and glucose infusions, and check ketones/gas.`,
        );
      if (F("ca") === "critical-high")
        out.push("CRITICAL hypercalcaemia — ECG, hydration status, stop calcium/vitamin D sources, senior review; confirm with ionised calcium.");
      else if (F("ca") === "critical-low")
        out.push("CRITICAL hypocalcaemia — confirm with ionised calcium and correlate with ECG changes (see action card).");
      if (crit("mg"))
        out.push("CRITICAL magnesium — check ECG, reflexes/respiration (high) or tetany/arrhythmia and refractory hypokalaemia/hypocalcaemia (low); senior review.");
      break;
    }
    case "cbc": {
      if (abnormal("hb") && F("hb") !== "high" && abnormal("plt") && F("plt") !== "high" && (F("wbc") === "low" || F("wbc") === "critical-low"))
        out.push("All three cell lines are low — pancytopenia pattern. This needs urgent clinical and haematology correlation.");
      if (F("plt") === "critical-low")
        out.push("Severely low platelets — bleeding precautions; review the coagulation / DIC screen and recent heparin exposure.");
      if (F("plt") === "critical-high")
        out.push("Critical thrombocytosis (platelets ≥1000 ×10⁹/L) — clotting risk, not bleeding: assess for thrombosis symptoms, hydration and the underlying cause (inflammation, iron deficiency, asplenia, myeloproliferative disease); haematology advice.");
      if (F("wbc") === "critical-high")
        out.push("WBC ≥50 ×10⁹/L — leukaemoid reaction vs leukaemia: urgent film, differential and haematology correlation; in a febrile patient treat sepsis in parallel.");
      else if (F("wbc") === "critical-low")
        out.push("Critically low WBC — in a febrile or unwell patient treat as possible sepsis / neutropenic sepsis until proven otherwise.");
      break;
    }
    case "lft": {
      const hep = abnormal("alt") || abnormal("ast");
      const chol = abnormal("alp");
      if (hep && !chol) out.push("Enzyme pattern is predominantly hepatocellular (transaminases raised out of proportion to ALP).");
      if (chol && !hep) out.push("ALP is raised out of proportion to transaminases. In a growing child this is often physiological (bone growth) — a cholestatic pattern needs a raised GGT / direct bilirubin to support it; check GGT before imaging the biliary tree.");
      if ((band === "neonate" || band === "infant") && values["bili-t"] !== undefined && (F("bili-t") === "normal" || F("bili-t") === "censored")) {
        const bc = censored["bili-t"];
        const bound = values["bili-t"];
        const dirText = bc === "<" || bc === "≤"
          ? ` (censored bound ${bc}${bound} — the true value is BELOW the bound${bound >= 20 ? `, but the bound itself is at/above the ${bound >= 25 ? "critical (≥25)" : "escalation (≥20)"} threshold, so the true value may still be in that zone — obtain an exact TSB urgently, do not reassure from the bound` : ""})`
          : bc === ">" || bc === "≥"
            ? ` (censored bound ${bc}${bound} — the true value is ABOVE the bound and may be higher still)`
            : " flags Normal against the fixed HL ceiling";
        out.push(`Bilirubin ${bound} mg/dL${dirText} — that does NOT clear a ${band}: AAP 2022 phototherapy/exchange thresholds are hour-specific curves far below this ceiling (a day-2 TSB of 15 mg/dL is well above phototherapy lines). Plot TSB against age in HOURS with gestational age and neurotoxicity risk factors before reassuring.`);
      }
      if (F("bili-t") === "critical-high")
        out.push(band === "neonate" || band === "infant"
          ? "CRITICAL bilirubin — in a neonate this is an exchange-transfusion-level emergency: immediate senior/neonatal escalation, intensive phototherapy, hydration, blood group/Coombs/G6PD and repeat TSB per AAP 2022 hour-specific thresholds (see action card)."
          : "CRITICAL bilirubin (≥25 mg/dL) — urgent senior review: haemolysis, liver failure and biliary obstruction workup, coagulation/albumin for synthetic function, and repeat LFTs (see action card).");
      else if (F("bili-t") === "category-high")
        out.push(band === "neonate" || band === "infant"
          ? "Bilirubin in the escalation zone (≥20 mg/dL) — urgent neonatal review against AAP 2022 hour-specific thresholds; do not wait for a higher value."
          : "Bilirubin ≥20 mg/dL — urgent senior review for haemolysis / hepatobiliary disease; check direct fraction, INR, albumin and blood film.");
      if (abnormal("bili-t") && F("albumin") === "low")
        out.push("Raised bilirubin with low albumin — check the INR: together these mark impaired hepatic synthetic function.");
      break;
    }
    case "rft": {
      if (abnormal("creat"))
        out.push("Creatinine is above the reference range — stage any AKI with KDIGO criteria (change from baseline creatinine plus urine output), and review nephrotoxic drugs and perfusion.");
      if (abnormal("urea") && !abnormal("creat"))
        out.push("Urea is raised out of proportion to creatinine — consider prerenal causes (hypovolaemia, high catabolism), GI bleeding, steroids or a high protein load.");
      break;
    }
    case "coag":
    case "dic": {
      if (abnormal("pt") || abnormal("aptt") || abnormal("inr") || abnormal("fibrinogen") || abnormal("ddimer"))
        out.push("DIC is a clinical-laboratory picture: platelet count, PT prolongation, fibrinogen and D-dimer/FDP together make the ISTH score — review all four plus the underlying cause (usually sepsis).");
      break;
    }
    case "csf": {
      if (abnormal("csf-wbc") && abnormal("csf-protein"))
        out.push("Raised CSF cells with raised protein — a pattern seen in bacterial meningitis, but also in other CNS inflammation. Correlate with Gram stain, culture, the paired glucose ratio and the clinical picture; do not delay antibiotics for results.");
      break;
    }
    case "cardiac-shock": {
      if (abnormal("trop-i") || abnormal("trop-t"))
        out.push("Troponin above the 99th-percentile cutoff indicates myocardial injury — trend serial levels and correlate with ECG and echo. Injury alone does not prove myocardial infarction (sepsis, PE, myocarditis and renal failure also raise it).");
      if (crit("scvo2"))
        out.push("Critically low ScvO₂ — oxygen delivery is not meeting consumption; reassess the shock state (haemoglobin, SaO₂, cardiac output, source control).");
      break;
    }
    case "metabolic-crisis": {
      if (crit("ammonia"))
        out.push("CRITICAL ammonia — treat as a metabolic emergency: stop protein intake, start IV glucose, and involve metabolic / senior teams immediately per your unit protocol.");
      if (crit("bhb"))
        out.push("β-hydroxybutyrate in the DKA range — correlate with glucose, pH and anion gap and follow your DKA protocol.");
      if (abnormal("osm-gap"))
        out.push("Raised osmolar gap — consider unmeasured osmoles (toxic alcohols, mannitol) alongside lactate and ketones; discuss with seniors / poisons advice early.");
      break;
    }
    case "tdm-tox": {
      if (crit("digoxin"))
        out.push("Digoxin in the toxic range — check potassium, magnesium and renal function, review interacting drugs, and watch the ECG for arrhythmias.");
      if (crit("phenytoin"))
        out.push("Phenytoin in the toxic range — look for nystagmus, ataxia and drowsiness; check albumin and consider a free (unbound) level.");
      if (crit("vanco-trough") || crit("amik-trough") || crit("genta-trough"))
        out.push("Aminoglycoside / vancomycin level in the high-toxicity zone — hold and discuss the next dose with pharmacy and the prescriber; check renal function and hearing/balance symptoms.");
      break;
    }
    case "endocrine": {
      // Flag-guaranteed only (W3): a censored "<7" bound must not print
      // the diabetes-range note — the true value may be below 6.5.
      if (F("hba1c") === "category-high")
        out.push("HbA1c is in the diabetes range by ADA criteria (≥6.5%) — confirm with a repeat HbA1c or fasting glucose unless the patient is symptomatic with hyperglycaemia.");
      const tsh = F("tsh"), ft4 = F("ft4");
      if ((tsh === "high" || tsh === "critical-high") && (ft4 === "low" || ft4 === "critical-low"))
        out.push("High TSH with low Free T4 — pattern of overt primary hypothyroidism.");
      else if ((tsh === "high") && ft4 === "normal")
        out.push("High TSH with a normal Free T4 — pattern of subclinical hypothyroidism; repeat and correlate clinically.");
      else if ((tsh === "low") && (ft4 === "high" || ft4 === "critical-high"))
        out.push("Suppressed TSH with high Free T4 — pattern of overt thyrotoxicosis.");
      break;
    }
    case "inflammatory": {
      if (crit("pct"))
        out.push("Procalcitonin ≥2 ng/mL — high risk of severe bacterial sepsis in the right clinical setting; ensure cultures, antibiotics and source control are addressed.");
      break;
    }
  }
  return out;
}
