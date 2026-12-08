/**
 * PeadsCal Assistant — local grounding + dose verification.
 *
 * The AI never sees a question on its own: the client first matches the
 * question against the app's OWN formulary (constants/allDrugs.ts — the
 * verified Harriet Lane 24e dataset) with the tolerant search in
 * lib/search.ts, and attaches the matched entries. The server prompt
 * then forbids any answer beyond that data.
 *
 * Dose-verify is fully LOCAL: the expected range is computed here from
 * the formulary's per-kg dose ranges and the patient's weight. The AI
 * may only re-phrase the local verdict — and the numeric guard in
 * lib/aiClient.ts discards its reply if it changes any number.
 */
import { DRUGS, Drug, DoseRange } from "@/constants/allDrugs";
import { matchesDrugQuery } from "@/lib/search";

export interface GroundingEntry {
  name: string;
  genericName?: string;
  category?: string;
  indications?: string[];
  doses?: string[];
  warnings?: string[];
  notes?: string;
  reference?: string;
}

export function formatDoseRange(d: DoseRange): string {
  const amount =
    d.value !== undefined
      ? `${d.value} ${d.unit}`
      : d.min !== undefined && d.max !== undefined
        ? `${d.min}–${d.max} ${d.unit}`
        : d.min !== undefined
          ? `${d.min} ${d.unit}`
          : `${d.max ?? ""} ${d.unit}`.trim();
  return [
    d.label ? `${d.label}: ` : "",
    amount,
    d.route ? ` ${d.route}` : "",
    d.frequency ? ` · ${d.frequency}` : "",
    d.maxDose ? ` · max ${d.maxDose}` : "",
    d.notes ? ` · ${d.notes}` : "",
  ].join("");
}

export function drugToEntry(drug: Drug): GroundingEntry {
  return {
    name: drug.name,
    genericName: drug.genericName,
    category: drug.category,
    indications: drug.indications,
    doses: drug.doses.map(formatDoseRange),
    warnings: drug.warnings,
    notes: drug.notes,
    reference: drug.reference ?? "Harriet Lane 24e",
  };
}

/** Match a free-text question against the local formulary (max 3 drugs). */
export function matchDrugsForQuestion(question: string): Drug[] {
  const q = question.trim();
  if (q.length < 3) return [];
  return DRUGS.filter((d) => matchesDrugQuery([d.name, d.genericName ?? "", ...d.indications], q)).slice(0, 3);
}

// ─── Local dose verification ─────────────────────────────────────────────────
export interface DoseVerdict {
  /** true/false when a matching per-kg range was found; null = cannot verify locally */
  inRange: boolean | null;
  /** the full verdict sentence, computed locally — safe to show as-is */
  text: string;
  drugName: string;
}

const normUnit = (u: string): string =>
  u.toLowerCase().replace(/µ/g, "mcg").replace(/\s+/g, "").replace("/day", "").replace("/dose", "");

/** the dose unit without its per-kg / per-time parts, e.g. "mcg/kg/min" → "mcg" */
function unitCore(unit: string): string {
  return normUnit(unit).split("/")[0];
}

const fmt = (n: number): string => {
  const r = Math.round(n * 100) / 100;
  return Number.isInteger(r) ? String(r) : String(r);
};

/**
 * Verify a proposed single dose against the drug's local per-kg ranges.
 * `doseUnit` is the unit of the proposed TOTAL dose (e.g. "mg", "mcg").
 * Only ranges whose unit core matches are used, and a recorded single-
 * dose cap (maxSingleDose_num / adultMaxDose_num) is applied — the same
 * caps calculateDose applies.
 */
export function verifyDoseLocal(
  drug: Drug,
  weightKg: number,
  doseValue: number,
  doseUnit: string,
): DoseVerdict {
  const wanted = unitCore(doseUnit);
  const candidates = drug.doses.filter(
    (d) => d.perKg && unitCore(d.unit) === wanted && !/\/min|\/hr|\/hour/.test(d.unit.toLowerCase()),
  );
  if (!Number.isFinite(weightKg) || weightKg <= 0 || !Number.isFinite(doseValue) || doseValue <= 0) {
    return { inRange: null, drugName: drug.name, text: "Weight aur dose sahi numbers me likhein — phir verify hoga." };
  }
  if (candidates.length === 0) {
    return {
      inRange: null,
      drugName: drug.name,
      text: `${drug.name} ke liye ${doseUnit} me koi per-kg single-dose range local data me nahi mili — drug page par ja kar check karein.`,
    };
  }
  // Use the widest matching range so a dose that fits ANY labelled
  // indication is not falsely flagged; the label of the range that
  // contains the dose (if any) is named in the verdict.
  let low = Infinity;
  let high = -Infinity;
  let containing: DoseRange | null = null;
  for (const d of candidates) {
    const lo = (d.value !== undefined ? d.value : d.min ?? 0) * weightKg;
    let hi = (d.value !== undefined ? d.value : d.max ?? d.min ?? 0) * weightKg;
    const cap = d.maxSingleDose_num ?? d.adultMaxDose_num;
    if (cap !== undefined && cap > 0) hi = Math.min(hi, cap);
    low = Math.min(low, lo);
    high = Math.max(high, hi);
    if (doseValue >= lo && doseValue <= hi && !containing) containing = d;
  }
  const unitLabel = doseUnit.trim();
  if (doseValue >= low && doseValue <= high) {
    return {
      inRange: true,
      drugName: drug.name,
      text: `${drug.name}: ${fmt(weightKg)} kg par local range ${fmt(low)}–${fmt(high)} ${unitLabel} banta he${containing?.label ? ` (${containing.label})` : ""}. Aap ki dose ${fmt(doseValue)} ${unitLabel} is range ke ANDAR he. Phir bhi dene se pehle drug page par tayyari aur waqfah check kar lein.`,
    };
  }
  return {
    inRange: false,
    drugName: drug.name,
    text: `${drug.name}: ${fmt(weightKg)} kg par local range ${fmt(low)}–${fmt(high)} ${unitLabel} banta he. Aap ki dose ${fmt(doseValue)} ${unitLabel} is range se ${doseValue < low ? "KAM" : "ZYADA"} he — dose dobara check karein aur senior se confirm karein.`,
  };
}

/** A plain local summary of matched entries — the chat fallback text. */
export function localEntrySummary(entries: GroundingEntry[]): string {
  return entries
    .map((e) => {
      const lines = [`${e.name}${e.genericName ? ` (${e.genericName})` : ""}`];
      if (e.doses && e.doses.length) lines.push(...e.doses.map((d) => `• ${d}`));
      if (e.reference) lines.push(`Reference: ${e.reference}`);
      return lines.join("\n");
    })
    .join("\n\n");
}
