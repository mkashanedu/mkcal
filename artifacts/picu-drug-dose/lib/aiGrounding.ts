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
import { INFUSION_DRUGS, InfusionDrug } from "@/constants/infusions";
import { LESIONS, LesionPathway } from "@/constants/lesionPathways";
import { LAB_PANELS } from "@/constants/labRanges";
import { PEARLS } from "@/constants/pearls";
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

// ─── v14: grounding widened to ALL app data ──────────────────────────────────
// v13 grounded only in the drug formulary, so "ASD kia he" was refused
// even though the app carries a full ASD pathway. The matchers below
// search the app's other verified datasets — infusions, lesion
// pathways, lab reference ranges and pearls — and map them into the
// same GroundingEntry shape the server prompt already understands.
// The numeric guard still applies to every reply, so no number can
// appear that is not in these entries.

const normText = (s: string): string =>
  s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

function questionMentions(question: string, phrase: string): boolean {
  const q = ` ${normText(question)} `;
  const p = normText(phrase);
  return p.length >= 3 && q.includes(` ${p} `) || (p.length >= 3 && q.includes(p) && p.includes(" "));
}

export function infusionToEntry(d: InfusionDrug): GroundingEntry {
  const doses = [
    `Dose range: ${d.minDose}–${d.maxDose} ${d.primaryUnit}${d.typicalDose !== undefined ? ` · typical ${d.typicalDose} ${d.primaryUnit}` : ""}`,
    ...d.standardConcentrations.map((c) => `Preparation: ${c.label}`),
    `Vial: ${d.vialLabel} · Diluent: ${d.diluent}`,
  ];
  return {
    name: `${d.name} (infusion)`,
    category: d.category,
    indications: [d.indication],
    doses,
    warnings: d.warnings,
    notes: d.notes,
    reference: d.reference ?? "Harriet Lane 24e",
  };
}

export function matchInfusionsForQuestion(question: string): InfusionDrug[] {
  const q = question.trim();
  if (q.length < 3) return [];
  return INFUSION_DRUGS.filter((d) => matchesDrugQuery([d.name, d.indication], q)).slice(0, 1);
}

export function lesionToEntry(l: LesionPathway): GroundingEntry {
  const sectionText = l.sections
    .map((s) => `${s.heading}: ${s.bullets.join(" ")}`)
    .join("\n");
  return {
    name: l.name,
    category: "Cardiac lesion — post-op pathway",
    indications: [l.short, `Post-op SpO2 target: ${l.spo2}`],
    notes: `${l.intro}\n${sectionText}`,
    warnings: l.watchFor.length ? l.watchFor : undefined,
    reference: "PeadsCal Cardiac Surgery pathways (ICU Cardiac Information Folder)",
  };
}

const LESION_ALIASES: Record<string, string[]> = {
  asd: ["asd", "atrial septal"],
  vsd: ["vsd", "ventricular septal"],
  tof: ["tetralogy", "tof", "fallot"],
};

export function matchLesionsForQuestion(question: string): LesionPathway[] {
  const q = normText(question);
  if (q.length < 3) return [];
  const tokens = new Set(q.split(" "));
  return LESIONS.filter((l) => {
    const aliases = LESION_ALIASES[l.key] ?? [];
    if (aliases.some((a) => tokens.has(a) || q.includes(a))) return true;
    if (tokens.has(l.key.replace(/-/g, " "))) return true;
    const nameWords = normText(l.name).split(" ").filter((w) => w.length >= 4);
    return nameWords.some((w) => tokens.has(w)) && questionMentions(question, l.short.split(" ").slice(0, 2).join(" "));
  }).slice(0, 1);
}

export function matchLabForQuestion(question: string): GroundingEntry[] {
  const q = normText(question);
  if (q.length < 3) return [];
  const out: GroundingEntry[] = [];
  for (const panel of LAB_PANELS) {
    for (const a of panel.analytes) {
      if (a.kind !== "numeric" || !a.ranges) continue;
      const nameNorm = normText(a.name.replace(/\([^)]*\)/g, ""));
      const idHit = a.id.length >= 3 && new Set(q.split(" ")).has(a.id);
      if (!idHit && !(nameNorm.length >= 4 && q.includes(nameNorm))) continue;
      const bandText = Object.entries(a.ranges)
        .filter(([, r]) => !!r)
        .map(([band, r]) => `${band}: ${r!.low}–${r!.high}${a.unit ? ` ${a.unit}` : ""}`)
        .join("; ");
      out.push({
        name: `${a.name} — reference ranges`,
        category: panel.title,
        notes: `Reference ranges by age band — ${bandText}.${a.note ? ` Note: ${a.note}` : ""}`,
        reference: panel.reference,
      });
      if (out.length >= 2) return out;
    }
  }
  return out;
}

export function matchPearlsForQuestion(question: string): GroundingEntry[] {
  const qTokens = new Set(normText(question).split(" ").filter((w) => w.length >= 4));
  if (qTokens.size === 0) return [];
  let best: { text: string; source: string; score: number } | null = null;
  for (const pearl of PEARLS) {
    const words = normText(pearl.text).split(" ").filter((w) => w.length >= 4);
    const score = words.filter((w) => qTokens.has(w)).length;
    if (score >= 3 && (!best || score > best.score)) best = { text: pearl.text, source: pearl.source, score };
  }
  if (!best) return [];
  return [{
    name: "Clinical pearl",
    category: "Roz ka Pearl",
    notes: best.text,
    reference: best.source,
  }];
}

export interface GatheredGrounding {
  entries: GroundingEntry[];
  /** which datasets produced entries — for the UI source line */
  kinds: string[];
}

/**
 * Search ALL app datasets for a question. Priority: drugs (dose
 * safety) → lesion pathways → infusions → lab ranges → pearls.
 * Total capped at 5 — the server's MAX_ENTRIES.
 */
export function gatherGrounding(question: string): GatheredGrounding {
  const entries: GroundingEntry[] = [];
  const kinds: string[] = [];
  const drugs = matchDrugsForQuestion(question);
  if (drugs.length) { entries.push(...drugs.map(drugToEntry)); kinds.push("formulary"); }
  const lesions = matchLesionsForQuestion(question);
  if (lesions.length) { entries.push(...lesions.map(lesionToEntry)); kinds.push("pathways"); }
  const infusions = matchInfusionsForQuestion(question);
  if (infusions.length) { entries.push(...infusions.map(infusionToEntry)); kinds.push("infusions"); }
  if (entries.length < 5) {
    const lab = matchLabForQuestion(question);
    if (lab.length) { entries.push(...lab); kinds.push("lab ranges"); }
  }
  if (entries.length < 5) {
    const pearls = matchPearlsForQuestion(question);
    if (pearls.length) { entries.push(...pearls); kinds.push("pearls"); }
  }
  return { entries: entries.slice(0, 5), kinds };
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
    return { inRange: null, drugName: drug.name, text: "Enter the weight and dose as proper numbers — then the check can run." };
  }
  if (candidates.length === 0) {
    return {
      inRange: null,
      drugName: drug.name,
      text: `No per-kg single-dose range in ${doseUnit} was found in the local data for ${drug.name} — check on the drug page.`,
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
      text: `${drug.name}: at ${fmt(weightKg)} kg the local range works out to ${fmt(low)}–${fmt(high)} ${unitLabel}${containing?.label ? ` (${containing.label})` : ""}. Your dose of ${fmt(doseValue)} ${unitLabel} is INSIDE this range. Still check the preparation and interval on the drug page before giving it.`,
    };
  }
  return {
    inRange: false,
    drugName: drug.name,
    text: `${drug.name}: at ${fmt(weightKg)} kg the local range works out to ${fmt(low)}–${fmt(high)} ${unitLabel}. Your dose of ${fmt(doseValue)} ${unitLabel} is ${doseValue < low ? "BELOW" : "ABOVE"} this range — recheck the dose and confirm with a senior.`,
  };
}

/**
 * A plain local summary of matched entries — the chat fallback text.
 * It carries the COMPLETE entry (indications, doses, the full notes —
 * for a lesion pathway that is the full intro plus every section —
 * and warnings), so a definition question ("what is an ASD?") gets the
 * whole verified explanation from the app's data, never a fragment.
 * This text is also what replaces an AI reply that arrives truncated
 * or fails the numeric guard.
 */
export function localEntrySummary(entries: GroundingEntry[]): string {
  return entries
    .map((e) => {
      const lines = [`${e.name}${e.genericName ? ` (${e.genericName})` : ""}`];
      if (e.indications && e.indications.length) lines.push(...e.indications);
      if (e.doses && e.doses.length) lines.push(...e.doses.map((d) => `• ${d}`));
      if (e.notes) lines.push(e.notes);
      if (e.warnings && e.warnings.length) {
        lines.push("Watch for:");
        lines.push(...e.warnings.map((w) => `• ${w}`));
      }
      if (e.reference) lines.push(`Reference: ${e.reference}`);
      return lines.join("\n");
    })
    .join("\n\n");
}
