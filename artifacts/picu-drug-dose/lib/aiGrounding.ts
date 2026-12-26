/**
 * PeadsCal Assistant — local grounding + dose verification.
 *
 * The AI never sees a question on its own: the client first matches the
 * question against the app's OWN formulary (constants/allDrugs.ts)
 * with token-level name matching (plus the tolerant search in
 * lib/search.ts as fallback), and attaches the matched entries. The
 * server prompt
 * then forbids any answer beyond that data.
 *
 * Dose-verify is fully LOCAL: the expected range is computed here from
 * the formulary's per-kg dose ranges and the patient's weight. The AI
 * may only re-phrase the local verdict — and the numeric guard in
 * lib/aiClient.ts discards its reply if it changes any number.
 */
import { DRUGS, Drug, DoseRange } from "@/constants/allDrugs";
import { formatDoseNum } from "@/lib/formatDose";
import { INFUSION_DRUGS, InfusionDrug } from "@/constants/infusions";
import { LESIONS, LesionPathway } from "@/constants/lesionPathways";
import { LAB_PANELS } from "@/constants/labRanges";
import { PEARLS } from "@/constants/pearls";
import { DRUG_ALIASES, matchesDrugQuery } from "@/lib/search";
import { isPlausibleWeightKg, PAEDS_WEIGHT_MIN_KG, PAEDS_WEIGHT_MAX_KG } from "@/lib/plausibility";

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
      ? `${formatDoseNum(d.value)} ${d.unit}`
      : d.min !== undefined && d.max !== undefined
        ? `${formatDoseNum(d.min)}–${formatDoseNum(d.max)} ${d.unit}`
        : d.min !== undefined
          ? `${formatDoseNum(d.min)} ${d.unit}`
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
    reference: drug.reference ?? "PeadsCal formulary (no reference recorded for this entry)",
  };
}

/**
 * Token-level name matching for sentence-form questions. The tolerant
 * search (matchesDrugQuery) needs the whole query inside a field, so
 * "What is the dose of paracetamol?" matched nothing even though the
 * drug is in the formulary. Here the question is broken into tokens
 * (aliases expanded: adrenaline → epinephrine) and a drug scores when
 * its name/generic phrase, or its distinctive name words, appear as
 * whole tokens. Higher score = stronger match; exact phrase wins.
 */
const NAME_STOPWORDS = new Set([
  "acid", "sodium", "potassium", "calcium", "magnesium", "vitamin",
  "injection", "solution", "sulfate", "sulphate", "hydrochloride",
  "phosphate", "chloride", "gluconate", "regular", "human", "iv", "po",
]);

function questionTokens(question: string): { tokens: Set<string>; phrase: string } {
  const norm = question.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const tokens = new Set<string>();
  for (const tok of norm.split(" ")) {
    if (!tok) continue;
    tokens.add(tok);
    const alias = DRUG_ALIASES[tok];
    if (alias) alias.split(/[\s-]+/).forEach((w) => tokens.add(w));
  }
  return { tokens, phrase: ` ${norm} ` };
}

function nameMatchScore(name: string, tokens: Set<string>, phrase: string): number {
  const norm = name.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  if (!norm) return 0;
  if (phrase.includes(` ${norm} `)) return 100;
  const words = norm.split(" ").filter(Boolean);
  const distinctive = words.filter((w) => w.length >= 4 && !NAME_STOPWORDS.has(w));
  if (distinctive.length === 0) return 0;
  const hits = distinctive.filter((w) => tokens.has(w)).length;
  if (hits === 0) return 0;
  // All distinctive words present (e.g. "cefoperazone sulbactam"), or a
  // single distinctive word that IS the drug's identity ("paracetamol").
  if (hits === distinctive.length) return 80;
  if (distinctive.length === 1) return 80;
  return hits >= 2 ? 50 : 0;
}

/** Match a free-text question against the local formulary (max 3 drugs). */
export function matchDrugsForQuestion(question: string): Drug[] {
  const q = question.trim();
  if (q.length < 3) return [];
  const { tokens, phrase } = questionTokens(q);
  const scored = DRUGS.map((d) => ({
    d,
    score: Math.max(
      nameMatchScore(d.name, tokens, phrase),
      d.genericName ? nameMatchScore(d.genericName, tokens, phrase) : 0,
    ),
  })).filter((s) => s.score > 0);
  if (scored.length) {
    return scored.sort((a, b) => b.score - a.score).slice(0, 3).map((s) => s.d);
  }
  // Fallback: the tolerant search (typos, brand names, indications).
  return DRUGS.filter((d) => matchesDrugQuery([d.name, d.genericName ?? "", ...d.indications], q)).slice(0, 3);
}

// ─── v14: grounding widened to ALL app data ──────────────────────────────────
// v13 grounded only in the drug formulary, so "ASD kia he" was refused
// even though the app carries a full ASD pathway. The matchers below
// search the app's other datasets — infusions, lesion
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
    `Dose range: ${formatDoseNum(d.minDose)}–${formatDoseNum(d.maxDose)} ${d.primaryUnit}${d.typicalDose !== undefined ? ` · typical ${formatDoseNum(d.typicalDose)} ${d.primaryUnit}` : ""}`,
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
    reference: d.reference ?? "PeadsCal infusions (no reference recorded for this entry)",
  };
}

export function matchInfusionsForQuestion(question: string): InfusionDrug[] {
  const q = question.trim();
  if (q.length < 3) return [];
  const { tokens, phrase } = questionTokens(q);
  const scored = INFUSION_DRUGS.map((d) => ({ d, score: nameMatchScore(d.name, tokens, phrase) }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);
  if (scored.length) return [scored[0].d];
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
    reference: `PeadsCal lesion pathway, own words — ${l.source}`,
  };
}

const LESION_ALIASES: Record<string, string[]> = {
  pda: ["pda", "patent ductus"],
  "pa-band": ["pa band", "pulmonary artery band"],
  "bt-shunt": ["bt shunt", "mbts", "blalock"],
  coarctation: ["coarctation", "coa"],
  asd: ["asd", "atrial septal"],
  vsd: ["vsd", "ventricular septal"],
  cavsd: ["cavsd", "av canal", "av septal", "atrioventricular septal"],
  tof: ["tetralogy", "tof", "fallot"],
  glenn: ["glenn", "cavo pulmonary", "cavopulmonary"],
  fontan: ["fontan", "tcpc"],
  tapvc: ["tapvc", "anomalous pulmonary venous"],
  "arterial-switch": ["arterial switch", "aso"],
  "late-tga": ["tga", "transposition"],
  ross: ["ross"],
  "ross-konno": ["ross konno", "konno"],
  "mech-avr": ["avr", "aortic valve replacement"],
  truncus: ["truncus"],
  iaa: ["iaa", "interrupted aortic arch"],
};

export function matchLesionsForQuestion(question: string): LesionPathway[] {
  const q = normText(question);
  if (q.length < 3) return [];
  const tokens = new Set(q.split(" "));
  // Score by the longest alias that matched, so "Ross-Konno" beats the
  // plain "Ross" pathway it also contains.
  const scored = LESIONS.map((l) => {
    const aliases = LESION_ALIASES[l.key] ?? [];
    let score = 0;
    for (const a of aliases) {
      if (tokens.has(a) || ` ${q} `.includes(` ${a} `)) score = Math.max(score, a.length);
    }
    if (score === 0) {
      const nameWords = normText(l.name).split(" ").filter((w) => w.length >= 4);
      if (
        nameWords.some((w) => tokens.has(w)) &&
        questionMentions(question, l.short.split(" ").slice(0, 2).join(" "))
      ) score = 1;
    }
    return { l, score };
  }).filter((s) => s.score > 0);
  return scored.sort((a, b) => b.score - a.score).slice(0, 1).map((s) => s.l);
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
    category: "Clinical pearls",
    notes: best.text,
    reference: best.source,
  }];
}

export interface GatheredGrounding {
  entries: GroundingEntry[];
  /** which datasets the shown entries came from — for the UI source line */
  kinds: string[];
  /** datasets that matched but were left out by the 5-entry cap —
   * the UI must say so instead of silently dropping them */
  droppedKinds: string[];
}

/**
 * Search ALL app datasets for a question. Priority: drugs (dose
 * safety) → lesion pathways → infusions → lab ranges → pearls.
 * Total capped at 5 — the server's MAX_ENTRIES. Selection takes the
 * best entry of every matched dataset first, then fills remaining
 * slots in priority order, so lab ranges/pearls are not silently
 * starved by three drug matches; anything still left out is reported
 * in droppedKinds for the UI to disclose.
 */
export function gatherGrounding(question: string): GatheredGrounding {
  const groups: { kind: string; entries: GroundingEntry[] }[] = [];
  const drugs = matchDrugsForQuestion(question);
  if (drugs.length) groups.push({ kind: "formulary", entries: drugs.map(drugToEntry) });
  const lesions = matchLesionsForQuestion(question);
  if (lesions.length) groups.push({ kind: "pathways", entries: lesions.map(lesionToEntry) });
  const infusions = matchInfusionsForQuestion(question);
  if (infusions.length) groups.push({ kind: "infusions", entries: infusions.map(infusionToEntry) });
  const lab = matchLabForQuestion(question);
  if (lab.length) groups.push({ kind: "lab ranges", entries: lab });
  const pearls = matchPearlsForQuestion(question);
  if (pearls.length) groups.push({ kind: "pearls", entries: pearls });

  const MAX = 5;
  const picked: { kind: string; entry: GroundingEntry }[] = [];
  for (const g of groups) {
    if (picked.length < MAX) picked.push({ kind: g.kind, entry: g.entries[0] });
  }
  for (const g of groups) {
    for (const entry of g.entries.slice(1)) {
      if (picked.length < MAX) picked.push({ kind: g.kind, entry });
    }
  }
  const kinds = [...new Set(picked.map((p) => p.kind))];
  const droppedKinds = groups
    .filter((g) => g.entries.some((e) => !picked.some((p) => p.entry === e)))
    .map((g) => g.kind);
  return { entries: picked.map((p) => p.entry), kinds, droppedKinds };
}

// ─── Local dose verification ─────────────────────────────────────────────────
export interface DoseVerdict {
  /** true/false when a matching per-kg range was found; null = cannot verify locally */
  inRange: boolean | null;
  /** the full verdict sentence, computed locally — safe to show as-is */
  text: string;
  drugName: string;
}

// NOTE: "/day" must NOT be stripped here — mg/kg/day is a daily total,
// and stripping it is exactly what let a whole day's dose pass as a
// single dose (audit 2026-12-12, Critical 1).
const normUnit = (u: string): string =>
  u.toLowerCase().replace(/µ/g, "mcg").replace(/\s+/g, "");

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
 *
 * Safety rules (audit 2026-12-12, Critical 1):
 *  - ONLY true single-dose ranges are used: the unit must be exactly
 *    "<core>/kg" (optionally "/kg/dose"). Per-day (mg/kg/day),
 *    per-minute/hour infusion, and per-m² ranges are NEVER compared
 *    against a single dose — a whole day's dose must not be blessed
 *    as one dose.
 *  - Ranges are NOT merged across routes/indications into one wide
 *    band. Each labelled range is judged on its own; the verdict
 *    names the range(s) that contain the dose, with route/frequency.
 *  - A recorded single-dose cap (maxSingleDose_num / adultMaxDose_num)
 *    is applied — the same caps calculateDose applies.
 * When only per-day ranges exist, the verdict is "cannot verify a
 * single dose" and the daily total is shown labelled as per DAY.
 */
export function verifyDoseLocal(
  drug: Drug,
  weightKg: number,
  doseValue: number,
  doseUnit: string,
): DoseVerdict {
  const wanted = unitCore(doseUnit);
  const isSingleDoseUnit = (u: string) =>
    new RegExp(`^${wanted}/kg(/dose)?$`).test(normUnit(u));
  const candidates = drug.doses.filter((d) => d.perKg && isSingleDoseUnit(d.unit));
  if (!Number.isFinite(weightKg) || weightKg <= 0 || !Number.isFinite(doseValue) || doseValue <= 0) {
    return { inRange: null, drugName: drug.name, text: "Enter the weight and dose as proper numbers — then the check can run." };
  }
  // Loop36-B: same plausibility gate as every other surface — an
  // absurd weight (decimal/unit slip) must never produce an
  // INSIDE verdict scaled to that weight.
  if (!isPlausibleWeightKg(weightKg)) {
    return { inRange: null, drugName: drug.name, text: `Weight ${fmt(weightKg)} kg is outside the plausible paediatric range (${PAEDS_WEIGHT_MIN_KG}–${PAEDS_WEIGHT_MAX_KG} kg) — re-check for a decimal/unit slip; no verdict is given from it.` };
  }
  const unitLabel = doseUnit.trim();
  if (candidates.length === 0) {
    const perDay = drug.doses.filter(
      (d) => d.perKg && unitCore(d.unit) === wanted && /\/day/.test(normUnit(d.unit)),
    );
    if (perDay.length) {
      const lines = perDay.map((d) => {
        const lo = (d.value !== undefined ? d.value : d.min ?? 0) * weightKg;
        const hi = (d.value !== undefined ? d.value : d.max ?? d.min ?? 0) * weightKg;
        return `• ${fmt(lo)}–${fmt(hi)} ${unitLabel} per DAY${d.route ? ` ${d.route}` : ""}${d.frequency ? ` · ${d.frequency}` : ""}${d.label ? ` (${d.label})` : ""}`;
      });
      return {
        inRange: null,
        drugName: drug.name,
        text: `${drug.name}: the local data gives this drug as a per-day dose, divided into separate doses — a single dose cannot be verified against a daily total. At ${fmt(weightKg)} kg:\n${lines.join("\n")}\nDivide by the stated interval and check the single dose on the drug page before giving it.`,
      };
    }
    return {
      inRange: null,
      drugName: drug.name,
      text: `No per-kg single-dose range in ${doseUnit} was found in the local data for ${drug.name} — check on the drug page.`,
    };
  }
  const judged = candidates.map((d) => {
    const lo = (d.value !== undefined ? d.value : d.min ?? 0) * weightKg;
    let hi = (d.value !== undefined ? d.value : d.max ?? d.min ?? 0) * weightKg;
    const cap = d.maxSingleDose_num ?? d.adultMaxDose_num;
    if (cap !== undefined && cap > 0) hi = Math.min(hi, cap);
    return { d, lo, hi, contains: doseValue >= lo && doseValue <= hi };
  });
  const rangeLine = (j: (typeof judged)[number]) =>
    `${fmt(j.lo)}–${fmt(j.hi)} ${unitLabel}${j.d.route ? ` ${j.d.route}` : ""}${j.d.frequency ? ` · ${j.d.frequency}` : ""}${j.d.label ? ` (${j.d.label})` : ""}`;
  const containing = judged.filter((j) => j.contains);
  if (containing.length) {
    return {
      inRange: true,
      drugName: drug.name,
      text: `${drug.name}: at ${fmt(weightKg)} kg your dose of ${fmt(doseValue)} ${unitLabel} is INSIDE ${containing.length === 1 ? "this labelled single-dose range" : "these labelled single-dose ranges"}:\n${containing.map((j) => `• ${rangeLine(j)}`).join("\n")}\nConfirm the route, indication and interval match your patient on the drug page before giving it.`,
    };
  }
  const allBelow = judged.every((j) => doseValue < j.lo);
  const allAbove = judged.every((j) => doseValue > j.hi);
  return {
    inRange: false,
    drugName: drug.name,
    text: `${drug.name}: at ${fmt(weightKg)} kg your dose of ${fmt(doseValue)} ${unitLabel} is ${allBelow ? "BELOW" : allAbove ? "ABOVE" : "OUTSIDE"} every labelled single-dose range:\n${judged.map((j) => `• ${rangeLine(j)}`).join("\n")}\nRecheck the dose and confirm with a senior.`,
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
