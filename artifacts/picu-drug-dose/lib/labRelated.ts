/**
 * Lab Scan — "related in PeadsCal" links for critical abnormalities.
 *
 * Every target below was verified to exist in this app before being wired:
 *  - Calcs tab → "Electrolyte Correction" section (K⁺ deficit + KCl recipe,
 *    Na⁺ correction) — app/(tabs)/calcs.tsx
 *  - Drug pages in constants/drugs.ts: calcium-gluconate,
 *    glucose-insulin, potassium-chloride, dextrose, sodium-bicarbonate
 *  - Tools in app/tool/[id].tsx TOOL_META: fluids (IV Fluids incl. DKA),
 *    gir (Glucose Infusion Rate), renal (Renal & Hepatic dose adjustment),
 *    ventilator (Ventilator & ABG Management)
 * If a target ever disappears from the app, remove its link here — a
 * missing link is acceptable, a wrong or dead one is not.
 *
 * The Calcs link additionally PRE-FILLS the Electrolyte Correction
 * section with this result's abnormal K⁺/Na⁺ (route params the Calcs
 * screen seeds its fields from — verified in app/(tabs)/calcs.tsx).
 */
import { Flag } from "./labInterpret";

export type RelatedRoute =
  | { kind: "drug"; id: string }
  | { kind: "tool"; id: string }
  | {
      kind: "calcs";
      /**
       * Optional pre-fill for the Calcs tab's Electrolyte Correction
       * section: the patient's actual K⁺ / Na⁺ (mmol/L) from this result.
       * The Calcs screen reads them from route params and seeds its
       * Actual K⁺ / Actual Na⁺ fields (its weight field is seeded
       * separately from the app weight context / a wt param).
       */
      prefill?: { k?: number; na?: number };
    };

export interface RelatedLink {
  label: string;
  route: RelatedRoute;
}

const CALCS_ELEC: RelatedLink = { label: "Electrolyte Correction — Calcs tab (K⁺ / Na⁺)", route: { kind: "calcs" } };

/** Electrolyte Correction link carrying this result's abnormal K⁺/Na⁺ values. */
function calcsElecLink(prefill?: { k?: number; na?: number }): RelatedLink {
  if (!prefill || (prefill.k === undefined && prefill.na === undefined)) return CALCS_ELEC;
  const bits: string[] = [];
  if (prefill.k !== undefined) bits.push(`K⁺ ${prefill.k}`);
  if (prefill.na !== undefined) bits.push(`Na⁺ ${prefill.na}`);
  return {
    label: `Electrolyte Correction — Calcs tab (${bits.join(" · ")} pre-filled)`,
    route: { kind: "calcs", prefill },
  };
}
const FLUIDS: RelatedLink = { label: "IV Fluids tool", route: { kind: "tool", id: "fluids" } };
const GIR: RelatedLink = { label: "GIR Calculator — glucose infusion rate", route: { kind: "tool", id: "gir" } };
const RENAL: RelatedLink = { label: "Renal & Hepatic — dose adjustments", route: { kind: "tool", id: "renal" } };
const VENT: RelatedLink = { label: "Ventilator & ABG Management", route: { kind: "tool", id: "ventilator" } };
const CA_GLUC: RelatedLink = { label: "Drug: Calcium Gluconate", route: { kind: "drug", id: "calcium-gluconate" } };
const GLU_INS: RelatedLink = { label: "Drug: Glucose–Insulin", route: { kind: "drug", id: "glucose-insulin" } };
const KCL: RelatedLink = { label: "Drug: Potassium Chloride", route: { kind: "drug", id: "potassium-chloride" } };
const DEXTROSE: RelatedLink = { label: "Drug: Dextrose", route: { kind: "drug", id: "dextrose" } };
const BICARB: RelatedLink = { label: "Drug: Sodium Bicarbonate", route: { kind: "drug", id: "sodium-bicarbonate" } };

const isHigh = (f?: Flag) => f === "high" || f === "category-high" || f === "critical-high";
const isLow = (f?: Flag) => f === "low" || f === "critical-low";
const isAbnormal = (f?: Flag) => isHigh(f) || isLow(f);

export function relatedLinks(
  panelId: string,
  flags: Record<string, Flag>,
  gasNotes: string[],
  values: Record<string, number> = {},
  censored: Record<string, "<" | ">" | "≤" | "≥"> = {},
): RelatedLink[] {
  // loop28: null/junk containers behave as empty, never throw
  // (reaudit-loop27 §4.1 — callers pass constructed objects today).
  const asRecord = <T,>(x: T): Record<string, never> | T =>
    x && typeof x === "object" ? x : {};
  flags = asRecord(flags) as Record<string, Flag>;
  values = asRecord(values) as Record<string, number>;
  censored = asRecord(censored) as Record<string, "<" | ">" | "≤" | "≥">;
  if (!Array.isArray(gasNotes)) gasNotes = [];
  const out: RelatedLink[] = [];
  const add = (l: RelatedLink) => {
    if (!out.some((x) => x.label === l.label)) out.push(l);
  };

  if (panelId === "electrolytes") {
    // One Electrolyte Correction link, pre-filled with whichever of this
    // result's K⁺ / Na⁺ values are abnormal.
    const prefill: { k?: number; na?: number } = {};
    // W3: a censored bound is never pre-filled as an exact value.
    // loop25: a non-finite value is never pre-filled (label or payload).
    if (isAbnormal(flags["k"]) && Number.isFinite(values["k"]) && !censored["k"]) prefill.k = values["k"];
    if (isAbnormal(flags["na"]) && Number.isFinite(values["na"]) && !censored["na"]) prefill.na = values["na"];
    const elec = calcsElecLink(prefill);
    if (isHigh(flags["k"])) { add(elec); add(CA_GLUC); add(GLU_INS); }
    if (isLow(flags["k"])) { add(elec); add(KCL); }
    if (isAbnormal(flags["na"])) { add(elec); add(FLUIDS); }
    if (isLow(flags["glucose"])) { add(DEXTROSE); add(GIR); }
    if (isLow(flags["ca"])) { add(CA_GLUC); }
  }
  if (panelId === "metabolic-crisis") {
    if (isLow(flags["ica"])) { add(CA_GLUC); }
  }
  if (panelId === "rft") {
    if (isHigh(flags["creat"])) { add(RENAL); }
  }
  if (panelId === "abg" || panelId === "vbg" || panelId === "cap-gas") {
    const metAcidosis = gasNotes.some((n) => typeof n === "string" && /metabolic acidosis/i.test(n));
    if (metAcidosis) { add(VENT); add(BICARB); }
  }
  return out;
}
