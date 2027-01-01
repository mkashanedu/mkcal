/**
 * Lab Scan — reference-range data for every panel in the Lab Scan tool.
 *
 * ACCURACY POLICY (set by the app owner, a PICU nurse who audits this file):
 *  - Authority order: 1) Harriet Lane 24e (chapter/table cited per
 *    panel), 2) Nelson Textbook of Pediatrics 22e (2024) where HL is
 *    silent (e.g. base excess, free T3, salicylate — Table 770.5 /
 *    chapter cited), 3) unit sheets (unit practice, labelled
 *    as such where used), 4) named specialty/assay sources (NHLBI, ADA,
 *    ASHP, AAP, assay manufacturers), marked as such.
 *  - Analytes whose ranges could not be verified against HL or a named
 *    source carry `unverified: true` and are labelled UNVERIFIED in-app;
 *    they must not be quoted as verified. The 5 age bands are a
 *    compromise over HL's finer sub-ages: where a band spans sub-ages
 *    with different limits, the note states the sub-age values.
 *  - Where a standard range could not be stated with confidence, the
 *    analyte's `ranges` are null (or the age band is omitted) and the UI
 *    shows "Reference verification pending" instead of a flag. No invented
 *    numbers, ever.
 *  - Critical limits are only set where they are clinically established.
 *
 * Age bands (no overlaps/gaps): neonate 0–28 d · infant 29 d–<1 y ·
 * child 1–<12 y · adolescent 12–<18 y · adult ≥18 y. Neonatal ranges are
 * TERM values unless stated; pregnancy and preterm caveats are shown
 * in-app (LAB_CAVEATS). Sex-specific limits apply where HL splits by sex
 * (sexRanges) when the clinician selects a sex.
 */

export type AgeBand = "neonate" | "infant" | "child" | "adolescent" | "adult";

export const AGE_BANDS: { id: AgeBand; label: string; sub: string }[] = [
  { id: "neonate", label: "Neonate", sub: "0–28 days" },
  { id: "infant", label: "Infant", sub: "29 days–<1 year" },
  { id: "child", label: "Child", sub: "1–<12 years" },
  { id: "adolescent", label: "Adolescent", sub: "12–<18 years" },
  { id: "adult", label: "Adult", sub: "≥18 years" },
];

export interface RangeSet {
  low: number;
  high: number;
  critLow?: number;
  critHigh?: number;
  /** diagnostic/category threshold (e.g. HbA1c ≥6.5% = diabetes) — flags
   *  "HIGH CATEGORY", never "CRITICAL": critical means panic/action-now */
  catHigh?: number;
  /** borderline band floor: borderlineLow ≤ v < low flags "Borderline"
   *  (e.g. HDL 40–45 NHLBI borderline), v < borderlineLow flags Low */
  borderlineLow?: number;
}

export type LabSex = "male" | "female" | "unspecified";

export const LAB_CAVEATS =
  "Check the age band before confirming — a neonate flagged against child ranges is dangerous. " +
  "Neonatal ranges are term values; preterm infants differ (see analyte notes). " +
  "Pregnancy changes WBC, creatinine, D-dimer, ALP and Hb — interpret with obstetric references. " +
  "Where Harriet Lane splits a range by sex, select sex for the sex-specific limit; otherwise the combined range is used.";

/** range = flag both sides · ceiling = only high flags (e.g. CRP, troughs)
 *  floor = only low flags (e.g. folate, HDL) */
export type FlagMode = "range" | "ceiling" | "floor";

export interface Analyte {
  id: string;
  name: string;
  unit: string;
  kind: "numeric" | "qualitative" | "note";
  /** selectable results for qualitative analytes */
  options?: string[];
  flagMode?: FlagMode;
  /** shown in the grid but not required (e.g. Na/Cl printed on a gas slip) */
  optional?: boolean;
  /** null (or a missing band) = reference verification pending for that band */
  ranges: Partial<Record<AgeBand, RangeSet>> | null;
  /** sex-specific limits (HL splits these); used when sex is selected */
  sexRanges?: Partial<Record<AgeBand, { male: RangeSet; female: RangeSet }>>;
  /** analyte-level source (chapter/table or named specialty/assay source) */
  source?: string;
  /** range NOT verified against HL/named source in the 2026-12-12 audit —
   *  labelled UNVERIFIED in-app; do not quote as verified */
  unverified?: boolean;
  /** clinical caveat shown under the analyte in results */
  note?: string;
}

export interface LabPanel {
  id: string;
  title: string;
  section: "Baseline" | "ICU" | "Overall";
  subtitle: string;
  reference: string;
  analytes: Analyte[];
}

// ─── compact range builders ──────────────────────────────────────────────────
const R = (low: number, high: number, critLow?: number, critHigh?: number): RangeSet => ({
  low,
  high,
  critLow,
  critHigh,
});
/** same range in every band */
const ALL = (r: RangeSet): Record<AgeBand, RangeSet> => ({
  neonate: r,
  infant: r,
  child: r,
  adolescent: r,
  adult: r,
});
/** per-band ranges, in AGE_BANDS order */
const BY = (
  neonate: RangeSet,
  infant: RangeSet,
  child: RangeSet,
  adolescent: RangeSet,
  adult: RangeSet,
): Record<AgeBand, RangeSet> => ({ neonate, infant, child, adolescent, adult });

const HL = "Harriet Lane 24e";

/** Category-threshold range: high flags High, catHigh flags HIGH CATEGORY. */
const RC = (low: number, high: number, catHigh: number): RangeSet => ({ low, high, catHigh });
/** Full range with critical + category thresholds. */
const R5 = (low: number, high: number, critLow: number | undefined, critHigh: number | undefined, catHigh?: number): RangeSet => ({
  low, high, critLow, critHigh, catHigh,
});

const AGE_BAND_IDS = new Set(["neonate", "infant", "child", "adolescent", "adult"]);

export function getRange(a: Analyte, band: AgeBand, sex: LabSex = "unspecified"): RangeSet | null {
  // loop27: a null/junk analyte or junk band/sex (incl. prototype
  // keys, whose inherited lookup faked a range object) has no range.
  if (!a || typeof a !== "object" || !AGE_BAND_IDS.has(band)) return null;
  if (sex !== "male" && sex !== "female") sex = "unspecified";
  const sr = a.sexRanges?.[band];
  if (sr) {
    if (sex !== "unspecified") return sr[sex] ?? null;
    // Sex-unspecified must never use the more permissive sex's limit
    // (reaudit W7): use the conservative intersection of both sexes.
    // The UI additionally requires a sex selection when an entered
    // analyte is sex-specific, so this is the legacy/history defence.
    const m = sr.male, f = sr.female;
    if (!m || !f || typeof m !== "object" || typeof f !== "object") return null;
    const pick = (x?: number, y?: number, fn: (a: number, b: number) => number = Math.min) =>
      x === undefined ? y : y === undefined ? x : fn(x, y);
    return {
      low: Math.max(m.low, f.low),
      high: Math.min(m.high, f.high),
      critLow: pick(m.critLow, f.critLow, Math.max),
      critHigh: pick(m.critHigh, f.critHigh, Math.min),
      catHigh: pick(m.catHigh, f.catHigh, Math.min),
      borderlineLow:
        m.borderlineLow !== undefined && f.borderlineLow !== undefined
          ? Math.max(m.borderlineLow, f.borderlineLow)
          : m.borderlineLow ?? f.borderlineLow,
    };
  }
  if (!a.ranges) return null;
  return a.ranges[band] ?? null;
}

/** True when this analyte's limits differ by sex in this band (W7). */
export function isSexSpecific(a: Analyte, band: AgeBand): boolean {
  if (!a || typeof a !== "object" || !AGE_BAND_IDS.has(band)) return false;
  return !!a.sexRanges?.[band];
}

/**
 * Display a reference range without sentinel values (reaudit M-2):
 * ceiling analytes read "≤ high", floor analytes "≥ low" — never
 * "0–0.4" or "252–9999". `scale` converts bounds to a display unit.
 */
export function formatLabRange(
  a: Pick<Analyte, "flagMode" | "unit">,
  r: RangeSet | null,
  unit: string = a?.unit ?? "",
  scale = 1,
): string {
  // loop25: a non-finite bound/scale must never print "NaN–Infinity".
  // loop28: an overflow scale ("10–Infinity x"), an underflow scale
  // (false "0–0"), an inverted range or a junk unit likewise refuse /
  // drop instead of printing a wrong bound.
  if (!r || !Number.isFinite(r.low) || !Number.isFinite(r.high) || r.low > r.high ||
      !Number.isFinite(scale) || scale <= 0)
    return "Ref verification pending";
  const scaled = (x: number): number | null => {
    const v = x * scale;
    return Number.isFinite(v) && (v !== 0 || x === 0) ? v : null;
  };
  const lo = scaled(r.low), hi = scaled(r.high);
  const shown = a?.flagMode === "ceiling" ? [hi] : a?.flagMode === "floor" ? [lo] : [lo, hi];
  if (shown.some((v) => v === null)) return "Ref verification pending";
  const fmt = (x: number) => {
    const v = x * scale;
    const rounded = Math.round(v * 1000) / 1000;
    // loop28: rounding must not collapse a nonzero bound to false "0".
    return String(Number.isFinite(rounded) && (rounded !== 0 || v === 0) ? rounded : v);
  };
  const u = typeof unit === "string" && unit ? ` ${unit}` : "";
  if (a?.flagMode === "ceiling") return `≤ ${fmt(r.high)}${u}`;
  if (a?.flagMode === "floor") return `≥ ${fmt(r.low)}${u}`;
  return `${fmt(r.low)}–${fmt(r.high)}${u}`;
}

/**
 * Band ranges that span HL sub-ages with materially different limits
 * (reaudit M-6). The flag alone can mislead at the sub-age edges, so
 * every display surface marks these "sub-age composite — see note".
 */
const SUBAGE_COMPOSITES = new Set([
  "tsh:neonate", "tsh:infant", "tsh:child",
  "pth:child", "pth:adolescent", "tsat:adolescent", "tsat:adult",
  "ft4:neonate", "ft4:infant", "ft4:child",
  "ferritin:neonate", "ferritin:infant", "ferritin:child", "ferritin:adolescent",
  "wbc:neonate", "wbc:infant", "wbc:child",
  "pct:infant", "ntprobnp:neonate", "ntprobnp:infant", "ntprobnp:child",
  "hb:infant", "creat:neonate", "creat:child", "alp:child", "alp:adolescent",
  "ast:child", "ggt:adult",
  // Source-disclosed composites (reaudit M-2): Mg sub-ages, Na/Cl
  // standard composites + child sub-ages, B12 sub-ages, total protein.
  "mg:neonate", "mg:infant", "mg:adult",
  "na:neonate", "na:infant", "na:child", "na:adolescent", "na:adult",
  "cl:neonate", "cl:infant", "cl:child", "cl:adolescent", "cl:adult",
  "b12:child", "b12:adolescent", "b12:adult",
  "tprotein:neonate", "tprotein:infant", "tprotein:child",
  "tprotein:adolescent", "tprotein:adult",
  // loop12 M3: albumin child 3.8–4.8 is the UNION of HL 1–8 y
  // (3.8–4.7) and 8–15 y (4.1–4.8) — a 10-year-old at 3.9 flags
  // Normal against the union though below the 8–15 y floor of 4.1;
  // adolescent applies the 8–15 y interval past 15 y. Potassium
  // child 3.8–4.9 unions HL 3–5 y (3.9–4.6) and ≥6 y (3.8–4.9).
  "albumin:child", "albumin:adolescent", "k:child",
  // loop13 M2 systematic sweep (all 184 entries vs their cited
  // source's sub-ages; ranges unchanged). Criterion: the cited
  // source splits the band into sub-ages with materially different
  // limits and the band range is their union, one sub-age applied
  // across the band, or an adult/older-age limit applied at the
  // band edge — so the flag alone can mislead at exact age. Named
  // in reaudit-loop12 M2: ntprobnp:adolescent, amylase:infant,
  // mcv:infant, bnp:neonate, tg:child. The rest are the same
  // pattern found by sweeping every entry (HL Tables 29.1/14.1/
  // 14.7/14.11/10.3/15.6/29.2 + each analyte's named source);
  // every entry below has the exact-age limits in its note/source,
  // and the results screen now shows the note for composite rows
  // even when the flag is Normal.
  // Gas / electrolytes / glucose (HL 29.1 blood gas + electrolytes):
  "ph:neonate", "po2:neonate", "spo2:neonate", "glucose:neonate",
  "k:neonate", "po4:neonate", "po4:child", "po4:adolescent",
  "lactate:infant", "lactate:child",
  // CBC (HL 14.1/14.7): hb/hct/mcv/neut/lymph/wbc/retic sub-ages.
  "hb:neonate", "hb:child", "hct:neonate", "hct:infant", "hct:child",
  "mcv:neonate", "mcv:infant", "mcv:child",
  "neut:neonate", "neut:infant", "neut:child",
  "lymph:neonate", "lymph:infant", "lymph:child",
  "wbc:adolescent", "retic:neonate", "retic:infant", "retic:child",
  // LFT/RFT (HL 29.1): 0-14 d intervals applied to 28 d, 1-<9/1-<10 y
  // intervals applied to 12 y, 15-<19 y intervals applied from 12 y.
  "bili-t:neonate", "bili-t:child", "bili-t:adolescent",
  "bili-d:neonate", "bili-d:child", "bili-d:adolescent",
  "alt:adolescent", "ast:neonate", "alp:neonate", "albumin:neonate",
  "urea:neonate", "urea:child", "urea:adolescent", "creat:adolescent",
  // Coagulation (HL 14.11 day-1 / 1-5 y / 11-16 y columns):
  "pt:neonate", "pt:child", "pt:adolescent",
  "aptt:neonate", "aptt:child", "aptt:adolescent",
  "inr:neonate", "inr:child", "inr:adolescent",
  "ddimer:neonate", "ddimer:child", "ddimer:adolescent",
  "fibrinogen:neonate", "fibrinogen:infant", "fibrinogen:child",
  "fibrinogen:adolescent",
  // Cardiac: adult troponin/CK-MB cutoffs at EVERY paediatric band
  // (loop14 M4 — ALL() adult cutoff; adult band itself is exact),
  // BNP/NT-proBNP
  // age percentiles, CPK sex/age ULNs (HL 29.1).
  "trop-i:neonate", "trop-i:infant", "trop-i:child", "trop-i:adolescent",
  "trop-t:neonate", "trop-t:infant", "trop-t:child", "trop-t:adolescent",
  "ckmb:neonate", "ckmb:infant", "ckmb:child", "ckmb:adolescent",
  "cpk:infant", "cpk:child", "cpk:adolescent",
  "bnp:neonate", "ntprobnp:adolescent", "ntprobnp:adult",
  // Metabolic / CSF (HL 29.1/29.2):
  "ammonia:neonate", "ammonia:child",
  "amylase:neonate", "amylase:infant", "osmolality:adolescent",
  "csf-wbc:infant", "csf-protein:infant", "csf-protein:child",
  "csf-glucose:infant",
  // Anaemia/endocrine/lipid/extended (HL 29.1/10.3/15.6):
  "esr:adult", "iron:adolescent", "tibc:infant", "tibc:adolescent",
  "b12:neonate", "ft4:adolescent",
  "ft3:infant", "ft3:child", "ft3:adolescent",
  "tg:child", "ggt:neonate", "ggt:child", "uric-acid:neonate",
  "cystatin-c:infant", "cystatin-c:child",
  "c3:infant", "c3:child", "c3:adolescent",
  "c4:infant", "c4:child", "c4:adolescent",
  // K1: every remaining AMBIG lab (61 panel entries) is a sub-age/
  // assay composite at EVERY band, so the hard composite label can
  // never be missing at the band edge. CRP/BNP/NT-proBNP/ScvO2 are
  // additionally not flagged at all (ranges null).
  "ph:neonate","ph:infant","ph:child","ph:adolescent","ph:adult","po2:neonate","po2:infant","po2:child","po2:adolescent","po2:adult","hco3:neonate","hco3:infant","hco3:child","hco3:adolescent","hco3:adult","lactate:neonate","lactate:infant","lactate:child","lactate:adolescent","lactate:adult","na:neonate","na:infant","na:child","na:adolescent","na:adult","cl:neonate","cl:infant","cl:child","cl:adolescent","cl:adult","albumin:neonate","albumin:infant","albumin:child","albumin:adolescent","albumin:adult","k:neonate","k:infant","k:child","k:adolescent","k:adult","mg:neonate","mg:infant","mg:child","mg:adolescent","mg:adult","po4:neonate","po4:infant","po4:child","po4:adolescent","po4:adult","glucose:neonate","glucose:infant","glucose:child","glucose:adolescent","glucose:adult","hb:neonate","hb:infant","hb:child","hb:adolescent","hb:adult","hct:neonate","hct:infant","hct:child","hct:adolescent","hct:adult","wbc:neonate","wbc:infant","wbc:child","wbc:adolescent","wbc:adult","plt:neonate","plt:infant","plt:child","plt:adolescent","plt:adult","mcv:neonate","mcv:infant","mcv:child","mcv:adolescent","mcv:adult","bili-t:neonate","bili-t:infant","bili-t:child","bili-t:adolescent","bili-t:adult","bili-d:neonate","bili-d:infant","bili-d:child","bili-d:adolescent","bili-d:adult","urea:neonate","urea:infant","urea:child","urea:adolescent","urea:adult","creat:neonate","creat:infant","creat:child","creat:adolescent","creat:adult","pt:neonate","pt:infant","pt:child","pt:adolescent","pt:adult","aptt:neonate","aptt:infant","aptt:child","aptt:adolescent","aptt:adult","inr:neonate","inr:infant","inr:child","inr:adolescent","inr:adult","crp:neonate","crp:infant","crp:child","crp:adolescent","crp:adult","pct:neonate","pct:infant","pct:child","pct:adolescent","pct:adult","cpk:neonate","cpk:infant","cpk:child","cpk:adolescent","cpk:adult","bnp:neonate","bnp:infant","bnp:child","bnp:adolescent","bnp:adult","ntprobnp:neonate","ntprobnp:infant","ntprobnp:child","ntprobnp:adolescent","ntprobnp:adult","scvo2:neonate","scvo2:infant","scvo2:child","scvo2:adolescent","scvo2:adult","ddimer:neonate","ddimer:infant","ddimer:child","ddimer:adolescent","ddimer:adult","ammonia:neonate","ammonia:infant","ammonia:child","ammonia:adolescent","ammonia:adult","amylase:neonate","amylase:infant","amylase:child","amylase:adolescent","amylase:adult","osmolality:neonate","osmolality:infant","osmolality:child","osmolality:adolescent","osmolality:adult","csf-wbc:neonate","csf-wbc:infant","csf-wbc:child","csf-wbc:adolescent","csf-wbc:adult","csf-protein:neonate","csf-protein:infant","csf-protein:child","csf-protein:adolescent","csf-protein:adult","csf-glucose:neonate","csf-glucose:infant","csf-glucose:child","csf-glucose:adolescent","csf-glucose:adult","retic:neonate","retic:infant","retic:child","retic:adolescent","retic:adult","iron:neonate","iron:infant","iron:child","iron:adolescent","iron:adult","tibc:neonate","tibc:infant","tibc:child","tibc:adolescent","tibc:adult","b12:neonate","b12:infant","b12:child","b12:adolescent","b12:adult","ft4:neonate","ft4:infant","ft4:child","ft4:adolescent","ft4:adult","ft3:neonate","ft3:infant","ft3:child","ft3:adolescent","ft3:adult","ggt:neonate","ggt:infant","ggt:child","ggt:adolescent","ggt:adult","tprotein:neonate","tprotein:infant","tprotein:child","tprotein:adolescent","tprotein:adult","cystatin-c:neonate","cystatin-c:infant","cystatin-c:child","cystatin-c:adolescent","cystatin-c:adult","c3:neonate","c3:infant","c3:child","c3:adolescent","c3:adult","c4:neonate","c4:infant","c4:child","c4:adolescent","c4:adult",
]);
export function isSubAgeComposite(
  a: Analyte, band: AgeBand, panelId?: string,
): boolean {
  if (!a || typeof a !== "object") return false; // loop27: junk ≡ none
  if (!SUBAGE_COMPOSITES.has(`${a.id}:${band}`)) return false;
  // loop14 M3: analyte ids repeat across gas panels — VBG/capillary
  // pO2 has NO range and is not flagged, so the composite caveat
  // must not attach there (it described a flag that does not exist).
  // Generally: no range in this band = no flag = no caveat.
  if (!getRange(a, band)) return false;
  if (a.id === "po2" && panelId !== undefined && panelId !== "abg")
    return false;
  return true;
}

/**
 * Analyte IDs repeat across panels by design (ph/pco2/na/cl… on ABG, VBG,
 * capillary gas and electrolytes — 180 panel entries).
 * The unique identity of an entry is ALWAYS `panelId:analyteId`; history,
 * custom ranges, scan keys and deltas are all panel-scoped on that key.
 */
export const analyteKey = (panelId: string, analyteId: string) => `${panelId}:${analyteId}`;

// ═══ A. BASELINE CORE PANELS ═════════════════════════════════════════════════

const gasAnalytes = (
  ph: Record<AgeBand, RangeSet>,
  pco2: Record<AgeBand, RangeSet>,
  po2: RangeSet | null,
  hco3: Record<AgeBand, RangeSet>,
  be: Record<AgeBand, RangeSet>,
  po2Neonate?: RangeSet,
  po2Note?: string,
  phNote?: string,
): Analyte[] => [
  { id: "ph", name: "pH", unit: "", kind: "numeric", note: phNote ?? "Neonate band is a sub-age composite: HL arterial pH is 7.11–7.36 at birth, 7.26–7.49 at 60 min and 7.29–7.45 at 1 day — judge a gas in the first hours of life against age in hours, not the flat neonatal band.", source: "Age/sample-banded to match the acid–base engine thresholds (reaudit W2): arterial/capillary neonate 7.29–7.45, older 7.35–7.45; venous neonate 7.26–7.42, infant 7.28–7.42, older 7.31–7.41", ranges: ph },
  { id: "pco2", name: "pCO₂", unit: "mmHg", kind: "numeric", source: "HL Table 29.1 arterial PaCO₂: newborn 27–40, child/adult 32–48 mmHg (venous 2–8 higher)", ranges: pco2 },
  {
    id: "po2",
    name: "pO₂",
    unit: "mmHg",
    kind: "numeric",
    ranges: po2 ? (po2Neonate ? { neonate: po2Neonate, infant: po2, child: po2, adolescent: po2, adult: po2 } : ALL(po2)) : null,
    note: po2
      ? po2Neonate
        ? "Newborn PaO₂ is lower (HL Table 29.1: 54–95 mmHg at 1 day, 55–80 in the first hour); child/adult 83–108 mmHg. Judge against FiO₂ and the clinical target, not the range alone."
        : undefined
      : po2Note ?? "Capillary pO₂ does not reliably reflect PaO₂ — not flagged.",
  },
  { id: "hco3", name: "HCO₃⁻", unit: "mmol/L", kind: "numeric", source: "Age-banded: HL Table 29.1 serum bicarbonate runs lower in neonates (5–20) and infants (10–24) than the child/adult arterial interval — a neonatal HCO₃⁻ of 18 is not flagged Low", ranges: hco3 },
  { id: "be", name: "Base Excess", unit: "mmol/L", kind: "numeric", ranges: be, source: "Nelson 22e Table 770.5 (newborn −10 to −2; infant −7 to −1; child −4 to +2; thereafter −3 to +3 mmol/L) — HL silent", note: "Base excess is calculated from pH/HCO₃⁻ and is physiologically negative in newborns/infants (Nelson newborn −10 to −2, infant −7 to −1) — flags use the Nelson interval exactly, so a newborn BE of 0 flags High against −10 to −2; that is the reference interval, not by itself a treatment trigger — interpret with the whole gas." },
  { id: "lactate", name: "Lactate", unit: "mmol/L", kind: "numeric", flagMode: "ceiling", source: "Harriet Lane 24e Table 29.1 (age ceilings); critical ≥4 = panic threshold", ranges: BY(R(0, 3.5, undefined, 4.0), R(0, 3.3, undefined, 4.0), R(0, 2.4, undefined, 4.0), R(0, 2.4, undefined, 4.0), R(0, 2.0, undefined, 4.0)), note: "Sub-age composite: HL ceilings are 0–90 d 3.5, 3–24 mo 3.3, 2–18 y 2.4 mmol/L — the infant band applies 3.3 before 90 days and the child band applies 2.4 before 2 years, so a 60-day-old at 3.4 or an 18-month-old at 3.0 flags High here though within the HL ceiling for exact age." },
  { id: "na", name: "Sodium (Na⁺)", unit: "mmol/L", kind: "numeric", optional: true, source: "HL Table 29.1 sodium 3–15 y (135–143); neonatal/infant/adult bands are standard composites, not HL Table 29.1", ranges: BY(R(133, 146, 120, 160), R(135, 145, 120, 160), R(135, 142, 120, 160), R(136, 143, 120, 160), R(135, 145, 120, 160)) },
  { id: "cl", name: "Chloride (Cl⁻)", unit: "mmol/L", kind: "numeric", optional: true, source: "HL Table 29.1 chloride 3–15 y (≈100–107); neonatal/infant/adult bands are standard composites, not HL Table 29.1", ranges: BY(R(96, 110), R(98, 107), R(100, 107), R(100, 107), R(98, 106)) },
  { id: "albumin", name: "Albumin (same draw)", unit: "g/dL", kind: "numeric", optional: true, source: "HL Table 29.1 — entered here only for the albumin-corrected anion gap; use the SAME draw's albumin, never a previous patient's", ranges: BY(R(3.3, 4.5, 2.0), R(2.8, 4.7, 2.0), R(3.8, 4.8, 2.0), R(4.1, 4.8, 2.0), R(3.5, 5.0, 2.0)), note: "Sub-age composite: HL 0–14 d 3.3–4.5, 15 d–<1 y 2.8–4.7, 1–<8 y 3.8–4.7, 8–<15 y 4.1–4.8, 15–<19 y male 4.1–5.1 / female 4.0–4.9 g/dL. Child band is the 1–15 y union (at 8 years and over, below 4.1 is below the HL floor even when it flags Normal here); adolescent band applies 4.1–4.8 flat, so a 16-year-old male at 5.0 flags High and a 16-year-old female at 4.05 flags Low though both are HL-normal for exact age/sex; neonate band uses the 0–14 d interval past 14 days." },
];

export const LAB_PANELS: LabPanel[] = [
  {
    id: "abg",
    title: "ABG — Arterial Blood Gas",
    section: "Baseline",
    subtitle: "Acid–base engine · Winter's formula · anion gap",
    reference: "Harriet Lane 24e Table 29.1 (arterial gases) · Ch.11 acid–base",
    analytes: [
      ...gasAnalytes(BY(R(7.29, 7.45, 7.2, 7.6), R(7.35, 7.45, 7.2, 7.6), R(7.35, 7.45, 7.2, 7.6), R(7.35, 7.45, 7.2, 7.6), R(7.35, 7.45, 7.2, 7.6)), BY(R(27, 40, 15, 70), R(32, 48, 20, 70), R(32, 48, 20, 70), R(32, 48, 20, 70), R(32, 48, 20, 70)), R(83, 108, 40), BY(R(16, 24, 10, 40), R(18, 26, 10, 40), R(21, 28, 10, 40), R(21, 28, 10, 40), R(21, 28, 10, 40)), BY(R(-10, -2), R(-7, -1), R(-4, 2), R(-3, 3), R(-3, 3)), R(54, 95, 40)),
      { id: "spo2", name: "SpO₂", unit: "%", kind: "numeric", source: "No universal SpO2 interval — prescribed-target only: Nelson 22e healthy children >95%, ELBW target 90–95%; AAP 2016", ranges: null, note: "NOT FLAGGED: no universal SpO2 interval - judge only against the prescribed target (preterm, cyanotic cardiac and PARDS targets differ). ELBW/preterm infants on supplemental oxygen: target 90–95% (Nelson 22e vol.1 p.1044; AAP 2016) — values above target risk hyperoxia and are NOT flagged High here. Healthy children usually >95%; evaluate below about 93–95% (Nelson vol.1 p.548)." },
    ],
  },
  {
    id: "vbg",
    title: "VBG — Venous Blood Gas",
    section: "Baseline",
    subtitle: "Venous acid–base · pH runs ~0.03 below arterial",
    reference: "Venous intervals: standard VBG references (HL Table 29.1 note: PvCO₂ 2–8 mmHg above PaCO₂, pH slightly lower; venous gas assesses acid–base, not oxygenation)",
    analytes: gasAnalytes(BY(R(7.26, 7.42, 7.2, 7.6), R(7.28, 7.42, 7.2, 7.6), R(7.31, 7.41, 7.2, 7.6), R(7.31, 7.41, 7.2, 7.6), R(7.31, 7.41, 7.2, 7.6)), BY(R(29, 48, 15, 70), R(34, 56, 20, 70), R(34, 56, 20, 70), R(34, 56, 20, 70), R(34, 56, 20, 70)), null, BY(R(17, 25, 10, 40), R(19, 27, 10, 40), R(22, 29, 10, 40), R(22, 29, 10, 40), R(22, 29, 10, 40)), BY(R(-10, -2), R(-7, -1), R(-4, 2), R(-3, 3), R(-3, 3)), undefined, "Venous pO₂ does not assess oxygenation (HL Table 29.1 note) — not flagged. Judge oxygenation by SpO₂ / arterial gas.", "Neonate band is a sub-age composite: this is the VENOUS band (7.26–7.42), not arterial — HL arterial pH is 7.11–7.36 at birth, 7.26–7.49 at 60 min and 7.29–7.45 at 1 day, and venous pH runs slightly lower than arterial (HL Table 29.1 note). Judge a gas in the first hours of life against age in hours and sample type, not the flat neonatal band."),
  },
  {
    id: "cap-gas",
    title: "Capillary Blood Gas",
    section: "Baseline",
    subtitle: "Heel-prick gas · pH/pCO₂ track arterial, pO₂ does not",
    reference: "Harriet Lane 24e Table 29.1 note (arterialised capillary correlates with arterial pH/pCO₂; pO₂ does not)",
    analytes: gasAnalytes(BY(R(7.29, 7.45, 7.2, 7.6), R(7.35, 7.45, 7.2, 7.6), R(7.35, 7.45, 7.2, 7.6), R(7.35, 7.45, 7.2, 7.6), R(7.35, 7.45, 7.2, 7.6)), BY(R(27, 40, 15, 70), R(32, 48, 20, 70), R(32, 48, 20, 70), R(32, 48, 20, 70), R(32, 48, 20, 70)), null, BY(R(16, 24, 10, 40), R(18, 26, 10, 40), R(21, 28, 10, 40), R(21, 28, 10, 40), R(21, 28, 10, 40)), BY(R(-10, -2), R(-7, -1), R(-4, 2), R(-3, 3), R(-3, 3))),
  },
  {
    id: "electrolytes",
    title: "Electrolytes & Glucose",
    section: "Baseline",
    subtitle: "Na · K · Cl · Ca · Mg · Phosphate · Glucose",
    reference: "Harriet Lane 24e Table 29.1 (electrolytes) · Ch.18 Table 18.4 (neonatal glucose) · ADA hypoglycaemia levels",
    analytes: [
      { id: "na", name: "Sodium (Na⁺)", unit: "mmol/L", kind: "numeric", source: "HL Table 29.1 (child 135–142 at 3–5 y, 136–143 at 6–15 y); neonatal/infant/adult bands are standard composites, not HL Table 29.1", ranges: BY(R(133, 146, 120, 160), R(135, 145, 120, 160), R(135, 142, 120, 160), R(136, 143, 120, 160), R(135, 145, 120, 160)) },
      { id: "k", name: "Potassium (K⁺)", unit: "mmol/L", kind: "numeric", source: "HL Table 29.1 (newborn 3.7–5.9, preterm 3.0–6.0; infant 4.1–5.3; NO 1–<3 y interval listed; 3–5 y 3.9–4.6; ≥6 y 3.8–4.9)", ranges: BY(R(3.5, 6.0, 2.5, 6.5), R(4.1, 5.3, 2.5, 6.5), R(3.8, 4.9, 2.5, 6.5), R(3.8, 4.9, 2.5, 6.5), R(3.5, 5.0, 2.5, 6.5)), note: "Haemolysed samples falsely raise K⁺ — repeat if unexpected. HL paediatric intervals are narrower than adult ranges: a K⁺ of 5.0 in a child is above the HL limit. Child band is a sub-age composite (HL 3–5 y 3.9–4.6; ≥6 y 3.8–4.9 mmol/L) — and HL lists NO 1–<3 y potassium interval at all (infant, then 3–5 y), so the 3.8–4.9 union is applied to 1–2-year-olds with no HL interval behind it; judge those against exact age and your lab range. Neonate band (3.5–6.0) spans HL newborn 3.7–5.9 and preterm 3.0–6.0. Check the exact-age limit." },
      { id: "cl", name: "Chloride (Cl⁻)", unit: "mmol/L", kind: "numeric", source: "HL Table 29.1 chloride 3–15 y (≈100–107); neonatal/infant/adult bands are standard composites, not HL Table 29.1", ranges: BY(R(96, 110), R(98, 107), R(100, 107), R(100, 107), R(98, 106)) },
      { id: "ca", name: "Calcium — Total (Ca²⁺)", unit: "mg/dL", kind: "numeric", source: "HL Table 29.1 (<1 y 8.5–11.0; 1–19 y 9.2–10.5)", ranges: BY(R(8.5, 11.0, 6.5, 13), R(8.5, 11.0, 6.5, 13), R(9.2, 10.5, 6.5, 13), R(9.2, 10.5, 6.5, 13), R(8.5, 10.5, 6.5, 13)), note: "Correct for albumin, or use ionised calcium." },
      { id: "mg", name: "Magnesium (Mg²⁺)", unit: "mg/dL", kind: "numeric", source: "HL Table 29.1 (0–14 d 1.99–3.94; 15 d–1 y 1.97–3.09; 1–19 y 2.09–2.84); adult composite", ranges: BY(R(1.99, 3.94, 1.0, 4.5), R(1.97, 3.09, 1.0, 4.5), R(2.09, 2.84, 1.0, 4.5), R(2.09, 2.84, 1.0, 4.5), R(1.7, 2.4, 1.0, 4.5)), note: "Paediatric HL intervals sit higher than the adult range. Hypermagnesaemia symptoms usually appear above 4.5 mg/dL (HL Ch.11)." },
      { id: "po4", name: "Phosphate (PO₄³⁻)", unit: "mg/dL", kind: "numeric", source: "HL Table 29.1 (0–14 d 5.6–10.5; 15 d–<1 y 4.8–8.4; 1–<5 y 4.3–6.8; 5–<13 y 4.1–5.9; 13–<16 y M 3.5–6.2 / F 3.2–5.5; 16–<19 y 2.9–5.0 mg/dL)", ranges: BY(R(5.6, 10.5), R(4.8, 8.4), R(4.0, 6.2), R(3.0, 6.2), R(2.5, 4.5)), note: "Phosphate is physiologically higher in growing children. Sub-age composite: HL 0–14 d 5.6–10.5, 15 d–<1 y 4.8–8.4, 1–<5 y 4.3–6.8, 5–<13 y 4.1–5.9, 13–<16 y M 3.5–6.2 / F 3.2–5.5, 16–<19 y 2.9–5.0 mg/dL — the neonate/child/adolescent bands apply one interval across those sub-ages (e.g. a 17-year-old at 5.5 flags Normal here but is above the HL 16–19 y ceiling of 5.0)." },
      { id: "glucose", name: "Glucose", unit: "mg/dL", kind: "numeric", source: "HL Ch.18 Table 18.4 (neonate: hypo <40 term; hyper >125 term / >150 preterm); ADA level-2 hypoglycaemia <54", ranges: BY(R(45, 110, 39.9, 150), R5(70, 140, 53.9, undefined, 250), R5(70, 140, 53.9, undefined, 250), R5(70, 140, 53.9, undefined, 250), R5(70, 140, 53.9, undefined, 250)), note: "Random value. Fasting normal is 70–99 mg/dL; neonatal hypoglycaemia thresholds are age-in-hours specific. ≥250 mg/dL is a DKA-check category, not a panic value." },
    ],
  },
  {
    id: "cbc",
    title: "CBC — Complete Blood Count",
    section: "Baseline",
    subtitle: "Hb · Hct · WBC · Differential · Platelets · MCV",
    reference: "Harriet Lane 24e Tables 14.1 & 14.7 (age-specific CBC values; 5-band composite)",
    analytes: [
      { id: "hb", name: "Haemoglobin (Hb)", unit: "g/dL", kind: "numeric", source: "HL Table 14.1; neonatal critical-low set for age (Hb 8 in a neonate is an emergency, not merely Low)", ranges: BY(R(14, 22, 10, 24), R(9.4, 14.0, 7), R(11.5, 15.5, 7), R(12.0, 16.0, 7), R(12.0, 17.0, 7)), sexRanges: { adolescent: { male: R(13.0, 16.5, 7), female: R(12.0, 15.5, 7) }, adult: { male: R(13.5, 17.5, 7), female: R(12.0, 15.5, 7) } }, note: "Sex-specific limits apply when sex is selected. Sub-age composite (HL Table 14.1 mean −2SD floors): cord 13.5, 1–3 d 14.5, 2 wk 13.4, 1 mo 10.7, 2 mo 9.4 (physiological nadir), 6 mo 11.1, 6 mo–2 y 10.5, 2–12 y 11.5 g/dL — neonate/infant/child bands apply one interval across those ages (e.g. an 18-month-old at 11.0 flags Low here but is above the HL 6 mo–2 y floor)." },
      { id: "hct", name: "Haematocrit (Hct)", unit: "%", kind: "numeric", source: "HL Table 14.1", ranges: BY(R(42, 65), R(30, 42), R(34, 45), R(36, 48), R(36, 50)), sexRanges: { adult: { male: R(41, 50), female: R(36, 44) } }, note: "Adult sex-specific limits apply when sex is selected. Sub-age composite (HL Table 14.1 −2SD floors): 1–3 d 45, 2 wk 41, 1 mo 33, 2 mo 28, 6 mo 31, 6 mo–2 y 33, 2–6 y 34, 6–12 y 35% — judge neonate/infant/child values against exact age." },
      { id: "wbc", name: "WBC / TLC", unit: "×10⁹/L", kind: "numeric", source: "HL Tables 14.1/14.7 (1–3 d up to 34; 12 h up to 38; 6–12 y ≈13.5)", ranges: BY(R(9.0, 34.0, 2.5, 50), R(6.0, 17.5, 2.5, 50), R(5.0, 15.5, 2.5, 50), R(4.5, 13.0, 2.5, 50), R(4.0, 11.0, 2.5, 50)), note: "HL Table 14.7 total leukocytes: 2 y up to 17, 4 y 15.5, 6 y 14.5, 8–10 y 13.5, 16 y 13.0 ×10⁹/L — the child ceiling (15.5) is the 4-year limit; a WBC of 14 at 10 years flags Normal here but is above the HL limit for that age, and a 12-year-old at 13.2 flags High against the adolescent ceiling though within the younger limit. WBC ≥50 ×10⁹/L flags critical-high (leukaemoid / leukaemia workup). Pregnancy raises WBC physiologically." },
      { id: "neut", name: "Neutrophils", unit: "%", kind: "numeric", ranges: null, note: "NOT FLAGGED: HL Table 14.7 gives MEANS, not reference intervals - a % interval cannot be derived from means. Lymphocyte predominance is normal in infants and young children. Sub-age composite (HL Table 14.7 mean neutrophil %): birth 61, 1 wk 45, 1 mo 35, 6 mo 32, 1 y 31, 2 y 33, 4 y 42, 6 y 51, 10 y 54, 16 y 57% — the neonate/infant/child bands span that swing, so judge the differential against exact age (absolute counts matter more than %)." },
      { id: "lymph", name: "Lymphocytes", unit: "%", kind: "numeric", ranges: null, note: "NOT FLAGGED: HL Table 14.7 gives MEANS, not reference intervals. Sub-age composite (HL Table 14.7 mean lymphocyte %): birth 31, 1 wk 41, 1 mo 56, 6 mo 61, 1 y 61, 2 y 59, 4 y 50, 6 y 42, 10 y 38, 16 y 35% — lymphocyte predominance is physiological in infants/young children; judge against exact age." },
      { id: "plt", name: "Platelets", unit: "×10⁹/L", kind: "numeric", source: "HL Table 14.1 (150–350); many labs quote up to 450 — assay-dependent", ranges: ALL(R(150, 350, 50, 1000)), note: "Critical-high (≥1000) is thrombocytosis — clotting risk, not bleeding. Critical-low (≤50) is the bleeding-risk threshold." },
      { id: "mcv", name: "MCV", unit: "fL", kind: "numeric", source: "HL Table 14.1 (1 mo −2SD ≈91 fL; 6 mo mean ≈76 fL — infant band is wide by necessity)", ranges: BY(R(95, 115), R(68, 95), R(75, 90), R(78, 95), R(80, 100)), note: "HL Table 14.1 MCV means: 1 mo 101 fL (−2SD 91 — a LOWER limit, not an upper one), 6 mo 76 fL (−2SD 68). MCV falls steeply over the first months — judge an infant value against age in months. Also sub-age composite in neonate/child bands (HL Table 14.1 mean/−2SD: cord 108/98, 1 mo 101/91, 6 mo–2 y 78/70, 2–6 y 81/75, 6–12 y 86/77 fL)." },
    ],
  },
  {
    id: "lft",
    title: "LFT — Liver Function Tests",
    section: "Baseline",
    subtitle: "Bilirubin · ALT · AST · ALP · Albumin",
    reference: "Harriet Lane 24e Table 29.1 · Ch.18 + AAP 2022 hyperbilirubinaemia guideline (neonatal bilirubin)",
    analytes: [
      { id: "bili-t", name: "Bilirubin — Total", unit: "mg/dL", kind: "numeric", flagMode: "ceiling", source: "HL Table 29.1 (0–14 d ≤16.6; 15 d–1 y ≤0.68; 1–9 y ≤0.40; 15–19 y ≤0.84 mg/dL) · AAP 2022 hour-specific thresholds govern treatment", ranges: { neonate: R5(0, 16.6, undefined, 25, 20), infant: R5(0, 0.68, undefined, 25, 20), child: R5(0, 0.4, undefined, 25, 20), adolescent: R5(0, 0.84, undefined, 25, 20), adult: R5(0, 1.2, undefined, 25, 20) }, note: "NEONATES: ≥20 mg/dL flags HIGH CATEGORY (escalation zone) and ≥25 mg/dL CRITICAL HIGH — but treatment thresholds are hour-specific curves far below these values; never wait for 20/25 to act. Neonatal bilirubin has no single fixed range — bilirubin is plotted against age in hours. AAP 2022 (infants ≥35 weeks): phototherapy and exchange-transfusion thresholds are hour-specific curves set by gestational age, lowered by neurotoxicity risk factors (albumin <3.0 g/dL, isoimmune haemolytic disease, G6PD deficiency or other haemolysis, sepsis, clinical instability in the last 24 h). The Bhutani nomogram zones (>95th percentile = high risk) predict later significant hyperbilirubinaemia. TSB ≥25 mg/dL is an emergency. Sub-age composite ceilings (HL Table 29.1): 0–14 d 16.6, 15 d–<1 y 0.68, 1–<9 y 0.40, 9–<12 y 0.55, 12–<15 y 0.70, 15–<19 y 0.84 mg/dL — neonate/child/adolescent bands apply one ceiling across those sub-ages." },
      { id: "bili-d", name: "Bilirubin — Direct", unit: "mg/dL", kind: "numeric", flagMode: "ceiling", source: "HL Table 29.1 (0–14 d 0.33–0.71; 15 d–1 y ≤0.30; 1–9 y ≤0.20; 13–19 y ≤0.39 F / ≤0.42 M)", ranges: BY(R(0, 0.71), R(0, 0.3), R(0, 0.2), R(0, 0.39), R(0, 0.3)), sexRanges: { adolescent: { male: R(0, 0.42), female: R(0, 0.39) } }, note: "Direct >1 mg/dL or >20% of total = cholestasis — needs workup. Sub-age composite ceilings (HL Table 29.1): 0–14 d 0.71, 15 d–<1 y 0.30, 1–<9 y 0.20, 9–<13 y 0.29, 13–<19 y F 0.39 / M 0.42 mg/dL." },
      { id: "alt", name: "ALT", unit: "U/L", kind: "numeric", flagMode: "ceiling", source: "HL Table 29.1 ULN: <1 y 33; 1–13 y 25; 13–19 y 24 (M) / 22 (F)", ranges: BY(R(0, 33), R(0, 33), R(0, 25), R(0, 24), R(0, 40)), sexRanges: { adolescent: { male: R(0, 24), female: R(0, 22) } }, note: "HL paediatric ALT limits are far below adult limits — ALT 38 in a child is ~1.5× the HL upper limit. Adolescent band applies the HL 13–19 y limit from 12 years (1–<13 y limit is 25 U/L)." },
      { id: "ast", name: "AST", unit: "U/L", kind: "numeric", flagMode: "ceiling", source: "HL Table 29.1 ULN: 0–14 d 162; 15 d–1 y 67; 1–7 y 44; 7–12 y 36; 12–19 y 35 (M) / 26 (F)", ranges: BY(R(0, 162), R(0, 67), R(0, 44), R(0, 35), R(0, 40)), sexRanges: { adolescent: { male: R(0, 35), female: R(0, 26) } }, note: "Child band uses the 1–7 y limit; at 7–12 y the HL limit is 36 U/L. Neonate band uses the HL 0–14 d limit (162) past 14 days, where HL 15 d–<1 y is 67 U/L." },
      { id: "alp", name: "ALP", unit: "U/L", kind: "numeric", flagMode: "ceiling", source: "HL Table 29.1 (0–14 d 90–273; 15 d–<1 y 134–518; 1–<10 y 156–369; 10–<13 y 141–460; 13–<15 y M 517 / F 280; 15–<17 y M 365 / F 128; 17–<19 y M 164 / F 95 U/L)", ranges: BY(R(0, 273), R(0, 518), R(0, 400), R(0, 517), R(0, 130)), sexRanges: { adolescent: { male: R(0, 517), female: R(0, 280) } }, note: "ALP rises with growth and peaks in puberty — a high ALP in a growing child is often physiological. Adolescent limits are sex-specific (select sex); pregnancy also raises ALP. Neonate band uses the HL 0–14 d ceiling (273) past 14 days (15 d–<1 y up to 518); child/adolescent bands span HL 1–<10 y 369, 10–<13 y 460 and the pubertal sex/age ceilings in the source." },
      { id: "albumin", name: "Albumin", unit: "g/dL", kind: "numeric", source: "HL Table 29.1 (0–14 d 3.3–4.5; 15 d–<1 y 2.8–4.7; 1–<8 y 3.8–4.7; 8–<15 y 4.1–4.8; 15–<19 y M 4.1–5.1 / F 4.0–4.9 g/dL)", ranges: BY(R(3.3, 4.5, 2.0), R(2.8, 4.7, 2.0), R(3.8, 4.8, 2.0), R(4.1, 4.8, 2.0), R(3.5, 5.0, 2.0)), note: "Child band (3.8–4.8) is the union of HL 1–<8 y (3.8–4.7) and 8–<15 y (4.1–4.8) — a 10-year-old at 3.9 g/dL flags Normal here but is below the HL 8–15 y floor of 4.1; a 2-year-old at 4.75 is above the 1–8 y ceiling. Adolescent band applies 4.1–4.8 flat: HL 15–<19 y is male 4.1–5.1 / female 4.0–4.9 g/dL, so a 16-year-old male at 5.0 flags High and a 16-year-old female at 4.05 flags Low though both are HL-normal for exact age/sex. Neonate band uses HL 0–14 d 3.3–4.5 past 14 days (15 d–<1 y is 2.8–4.7). Check the exact-age limit." },
    ],
  },
  {
    id: "rft",
    title: "RFT — Renal Function Tests",
    section: "Baseline",
    subtitle: "Urea · Creatinine",
    reference: "Harriet Lane 24e Table 29.1 (BUN/creatinine by age)",
    analytes: [
      { id: "urea", name: "Urea", unit: "mg/dL", kind: "numeric", flagMode: "ceiling", source: "HL Table 29.1 BUN ULN (0–14 d 23; 15 d–1 y 16.8; 1–10 y 22.1 mg/dL) × 2.14 = urea", ranges: BY(R(0, 49), R(0, 36), R(0, 47), R(0, 47), R(0, 45)), note: "Serum urea (not BUN). Urea = BUN × 2.14. Sub-age composite (HL BUN ceilings): 0–14 d 23, 15 d–<1 y 16.8, 1–<10 y 22.1, 10–<19 y M 21 / F 19 mg/dL — neonate/child/adolescent bands apply one ceiling across those sub-ages." },
      { id: "creat", name: "Creatinine", unit: "mg/dL", kind: "numeric", flagMode: "ceiling", source: "HL Table 29.1 ULN: 2–5 y 0.43; 5–12 y 0.61; 12–15 y 0.81; 15–19 y 0.84 (F) / 1.08 (M) mg/dL", ranges: BY(R(0, 1.0), R(0, 0.4), R(0, 0.61), R(0, 0.84), R(0, 1.3)), sexRanges: { adolescent: { male: R(0, 1.08), female: R(0, 0.84) }, adult: { male: R(0, 1.3), female: R(0, 1.1) } }, note: "Adolescent ceiling is sex-specific (HL 15–<19 y: M ≤1.08, F ≤0.84 mg/dL) — select sex; without it the female ceiling is used. It is also a sub-age composite: at 12–<15 y the HL ceiling is 0.81 mg/dL for both sexes, so a 13-year-old male at 1.0 flags Normal against the male ceiling though above the exact-age limit. Creatinine tracks muscle mass and age — early AKI can hide inside adult limits; always compare with the child's own baseline (KDIGO). Neonatal values reflect the mother's creatinine at birth and fall over days. Pregnancy lowers creatinine." },
    ],
  },
  {
    id: "coag",
    title: "Coagulation — PT / APTT / INR",
    section: "Baseline",
    subtitle: "Baseline clotting screen",
    reference: "Harriet Lane 24e Table 14.11 · reagent-dependent — compare with your lab's range",
    analytes: [
      { id: "pt", name: "PT", unit: "sec", kind: "numeric", source: "HL Table 14.11 (term day-1 14.4–16.4; 1 mo–1 y 11.5–15.3; 1–5 y 12.1–14.5; 11–16 y 12.7–16.1; adult 11.5–14.5)", ranges: BY(R(14.4, 16.4), R(11.5, 15.3), R(12.1, 14.5), R(12.7, 16.1), R(11.5, 14.5)), note: "Adolescent band uses the HL 11–16 y interval (12.7–16.1 s), not the adult interval. Term-newborn bands shown. Sub-age composite (HL Table 14.11): term day 1 14.4–16.4, day 3 13.5–16.4, 1 mo–1 y 11.5–15.3, 1–5 y 12.1–14.5, 6–10 y 11.7–15.1, 11–16 y 12.7–16.1, adult 11.5–14.5 s — neonate/child/adolescent bands span those columns. Preterm (30–36 wk) day-1 PT is 10.6–16.2 s. PT/APTT are reagent-dependent at all ages — compare with your lab's range." },
      { id: "aptt", name: "APTT", unit: "sec", kind: "numeric", source: "HL Table 14.11 (term day-1 34.3–44.8; 1 mo–1 y 35.1–46.3; 1–5 y 33.6–43.8; adult 28.6–38.2)", ranges: BY(R(34.3, 44.8), R(35.1, 46.3), R(33.6, 43.8), R(33.9, 43.8), R(28.6, 38.2)), note: "Preterm (30–36 wk) day-1 APTT can reach 79.4 s normally (HL Table 14.11) — a preterm APTT of 65–79 s flags High against the term band but may be physiological. Sub-age composite (HL Table 14.11 term): day 1 34.3–44.8, day 3 29.5–42.2, 1 mo–1 y 35.1–46.3, 1–5 y 33.6–43.8, 6–10 y 31.8–43.7, 11–16 y 33.9–46.1, adult 28.6–38.2 s. Reagent-dependent." },
      { id: "inr", name: "INR", unit: "", kind: "numeric", source: "HL Table 14.11 (term day 1 1.15–1.35; day 3 1.05–1.35; 1 mo–1 y 0.86–1.22; 1–5 y 0.92–1.14; 6–10 y 0.87–1.20; 11–16 y 0.97–1.30; adult 0.80–1.20)", note: "Sub-age composite: neonate/child/adolescent bands span the HL Table 14.11 columns in the source — judge against exact age, especially in the first days of life.", ranges: BY(R(0.86, 1.3), R(0.86, 1.22), R(0.9, 1.3), R(0.97, 1.3), R(0.8, 1.2)) },
    ],
  },
  {
    id: "inflammatory",
    title: "Inflammatory Markers",
    section: "Baseline",
    subtitle: "CRP · Procalcitonin",
    reference: "Harriet Lane 24e Table 29.1 (procalcitonin) · Chiesa et al. (neonatal PCT nomogram) · CRP: lab practice (HL lists only high-sensitivity CRP — a different assay)",
    analytes: [
      { id: "crp", name: "CRP", unit: "mg/L", kind: "numeric", flagMode: "ceiling", source: "Standard-CRP lab practice — HL Table 29.1 lists only high-sensitivity CRP (≤1.0 mg/L), a different assay; do not substitute", ranges: null, note: "NOT FLAGGED (assay/lab cutoff): assay/lab cutoffs vary (<5 or <10 mg/L). CRP rises 6–8 h after an inflammatory stimulus." },
      { id: "pct", name: "Procalcitonin", unit: "ng/mL", kind: "numeric", flagMode: "ceiling", source: "HL Table 29.1: 8–60 d <0.5; 60 d–22 y <0.15 unlikely, 0.15–2.0 indeterminate, >2.0 increased risk", ranges: { infant: R(0, 0.15, undefined, 2.0), child: R(0, 0.15, undefined, 2.0), adolescent: R(0, 0.15, undefined, 2.0), adult: R(0, 0.15, undefined, 2.0) }, note: "Infant ceiling is the HL >60-day limit (0.15); at 8–60 days HL uses <0.5, so a PCT of 0.4 at 6 weeks flags High here but is within the HL limit for that age. 0.15–2.0 ng/mL is the HL indeterminate zone (flags High here); ≥0.5 supports bacterial infection; ≥2 = high risk of severe sepsis. Neonates: PCT rises physiologically after birth — upper limits on the Chiesa nomogram are ≈0.7 ng/mL at birth, peaking at ≈21 ng/mL at 21–24 h, ≈2 ng/mL by 48 h and <0.5 by 72 h (preterms peak later and higher); from 72 h of life the 0.5 ng/mL cutoff applies. A fixed neonatal range is therefore not flagged — plot against age in hours." },
    ],
  },

  // ═══ B. ICU-SPECIFIC PANELS ════════════════════════════════════════════════
  {
    id: "cardiac-shock",
    title: "Cardiac & Shock Markers",
    section: "ICU",
    subtitle: "Troponin · CK-MB · CPK · BNP / NT-proBNP · ScvO₂",
    reference: "Assay 99th-percentile cutoffs (Fourth Universal Definition of MI; HL gives no numeric troponin/CK-MB range) · Nir et al. & Cantinotti et al. (BNP / NT-proBNP) · HL Table 29.1 (CPK)",
    analytes: [
      { id: "trop-i", name: "Troponin I", unit: "ng/mL", kind: "numeric", flagMode: "ceiling", ranges: null, note: "NOT FLAGGED: assay- and age-dependent; an adult 99th percentile must not flag children - use your lab's assay cutoff. Conventional assay cutoff (99th percentile). High-sensitivity assays report ng/L with assay-specific cutoffs — check your lab. Adult cutoff applied at every paediatric band (neonate/infant/child/adolescent): troponin is nonspecific for ischaemic injury in children (HL Ch.7) and rises after birth/asphyxia — trend and correlate." },
      { id: "trop-t", name: "Troponin T", unit: "ng/mL", kind: "numeric", flagMode: "ceiling", ranges: null, note: "NOT FLAGGED: assay- and age-dependent - use your lab's assay cutoff. Conventional assay. hs-cTnT cutoff is 14 ng/L (0.014 ng/mL), assay-specific. Adult cutoff applied at every paediatric band (neonate/infant/child/adolescent) — see troponin I note." },
      { id: "ckmb", name: "CK-MB", unit: "ng/mL", kind: "numeric", flagMode: "ceiling", ranges: null, note: "NOT FLAGGED: assay-dependent adult cutoff - use your lab's range. Assay-dependent adult cutoff applied at every paediatric band (neonate/infant/child/adolescent); also rises with skeletal-muscle injury and after delivery in neonates." },
      { id: "cpk", name: "Total CPK (CK)", unit: "U/L", kind: "numeric", flagMode: "ceiling", source: "HL Table 29.1 ULN ≈260–296 infant/child; boys 12–14 y 407, 15–17 y 914 U/L", ranges: { infant: R(0, 296), child: R(0, 296), adolescent: R(0, 458), adult: R(0, 200) }, sexRanges: { adolescent: { male: R(0, 914), female: R(0, 458) } }, note: "Adolescent ceiling is sex-specific (HL 15–17 y: M 914, F 458 U/L) — select sex; without it the female ceiling is used. Varies with muscle mass, sex and activity. Neonates: CK peaks 24–48 h after delivery and falls to adult levels by ~day 10, but published upper limits conflict widely by day of life, assay temperature and delivery mode (1–3 days ≈474 U/L at 37 °C in Harriet Lane values; a 504-baby term cohort found day-1 values up to ~2,700 U/L after vaginal delivery) — no single neonatal range is stated. Adult male up to ~308 U/L in some references. Sub-age composite ULNs (HL Table 29.1): 6 mo–2 y M 272 / F 260, 3–5 y M 296 / F 227, 6–8 y M 275 / F 231, 9–11 y M 324 / F 256, 12–14 y M 407 / F 257, 15–17 y M 914 / F 458 U/L — infant/child/adolescent bands apply one ceiling across those sub-ages." },
      { id: "bnp", name: "BNP", unit: "pg/mL", kind: "numeric", flagMode: "ceiling", source: "Cantinotti et al. 2014 pooled healthy-subject percentiles; assay-specific", ranges: null, note: "NOT FLAGGED (age-in-days/assay percentiles - a 5-band flag mislabels normal newborns): healthy-newborn BNP is highest in the first days of life (97.5th percentile ≈714 pg/mL at 0–8 days) and falls steeply — from ~2 weeks of age the 97.5th percentile is ≈40 pg/mL (pooled healthy-subject data, Cantinotti et al., Heart Fail Rev 2014). Law et al. proposed diagnostic cut-points for cardiovascular disease of 170 pg/mL in neonates and 41 pg/mL in infants and older children — diagnostic thresholds, not reference limits." },
      { id: "ntprobnp", name: "NT-proBNP", unit: "pg/mL", kind: "numeric", flagMode: "ceiling", source: "Nir et al. Roche ECLIA age percentiles; assay-specific", ranges: null, note: "NOT FLAGGED (age-in-days/assay percentiles - band ceiling mislabels 1-2 yr): child ceiling used the 2–6 y limit — at 1–2 y values up to ≈675 can be normal. Age-stratified 97.5th percentiles (Nir et al., Roche ECLIA): 0–2 days ≈13,200; 3–11 days ≈6,500; 1 month–1 year ≈1,000; 1–2 years ≈675; 2–6 years ≈330; 6–14 years ≈242; 14–18 years ≈207 pg/mL — judge a value against the age-in-days figure, not just the band ceiling. Adult rule-out cutoff <125 pg/mL (under 75 y). Assay-specific." },
      { id: "scvo2", name: "ScvO₂", unit: "%", kind: "numeric", source: "Nelson 22e (shock): normal central venous O₂ saturation ≈75%; <70% = increased extraction / decreased delivery", ranges: null, note: "NOT FLAGGED (prescribed/context target, not a reference range): normal ≈75% (Nelson); <70% reflects increased oxygen extraction from decreased delivery. High values occur with shunting / impaired extraction in sepsis." },
    ],
  },
  {
    id: "dic",
    title: "DIC & Advanced Coagulation",
    section: "ICU",
    subtitle: "D-Dimer · Fibrinogen · FDP · TEG / ROTEM",
    reference: "Harriet Lane 24e Table 14.11 (D-dimer by age) · ISTH DIC criteria",
    analytes: [
      { id: "ddimer", name: "D-Dimer", unit: "mg/L FEU", kind: "numeric", flagMode: "ceiling", source: "HL Table 14.11 (preterm column blank; term day 1 mean 1.47, range 0.41–2.47; day 3 mean 1.34, range 0.58–2.74; 1 mo–1 y up to 0.42; 1–5 y up to 0.53; 6–10 y up to 0.56; 11–16 y up to 0.39; adult up to 0.42 mg/L)", ranges: BY(R(0, 2.74), R(0, 0.42), R(0, 0.5), R(0, 0.5), R(0, 0.42)), note: "Cutoff in FEU units. DDU assays report roughly half these numbers — confirm your lab's units. D-dimer rises in pregnancy — a raised value there does not carry the usual meaning. Sub-age composite ceilings (HL Table 14.11 upper limits): term day 1 2.47, day 3 2.74, 1 mo–1 y 0.42, 1–5 y 0.53, 6–10 y 0.56, 11–16 y 0.39, adult 0.42 mg/L — e.g. a 14-year-old at 0.45 flags Normal here (adolescent ceiling 0.50) but is above the HL 11–16 y limit of 0.39; conversely an 8-year-old at 0.52 flags High here though below the HL 6–10 y ceiling of 0.56." },
      { id: "fibrinogen", name: "Fibrinogen", unit: "mg/dL", kind: "numeric", ranges: null, note: "NOT FLAGGED: HL sub-age columns below differ too much for 5 bands (e.g. normal day-3 value would flag High) - judge against exact age/your lab. Fibrinogen is an acute-phase reactant — a 'normal' value in sepsis may already reflect consumption. Sub-age composite (HL Table 14.11, mg/dL): term day 1 192–374, day 3 283–401, 1 mo–1 y 82–383, 1–5 y 162–401, 6–10 y 199–409, 11–16 y 212–433 — the band ranges are conventional intervals across those columns." },
      { id: "fdp", name: "FDP", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "Semi-quantitative assay; raised FDPs support a consumptive coagulopathy (DIC) picture." },
      { id: "teg", name: "TEG / ROTEM", unit: "", kind: "note", ranges: null, note: "Viscoelastic traces (R/CT, K/CFT, MA/MCF, LY30) are device- and reagent-specific — interpret against the analyser's own reference and your unit's massive-bleeding protocol. No universal numeric range is stated here." },
    ],
  },
  {
    id: "microbiology",
    title: "Sepsis & ICU Microbiology",
    section: "ICU",
    subtitle: "Cultures · Galactomannan · β-D-Glucan · IL-6",
    reference: "Standard microbiology reporting · Platelia galactomannan & Fungitell β-D-glucan assay cutoffs · IL-6: assay-dependent, no universal cutoff (Barug 2014 cord; CALIPER 2021)",
    analytes: [
      { id: "bc-aerobic", name: "Blood C/S — Aerobic", unit: "", kind: "qualitative", options: ["No growth", "Growth — organism reported"], ranges: null, note: "Take from 2 sites before antibiotics where possible." },
      { id: "bc-anaerobic", name: "Blood C/S — Anaerobic", unit: "", kind: "qualitative", options: ["No growth", "Growth — organism reported"], ranges: null },
      { id: "bc-fungal", name: "Blood C/S — Fungal", unit: "", kind: "qualitative", options: ["No growth", "Growth — organism reported"], ranges: null },
      { id: "et-cs", name: "ET / Tracheal Aspirate C/S", unit: "", kind: "qualitative", options: ["No growth", "Growth — organism reported"], ranges: null, note: "Growth may reflect colonisation — correlate with the VAP clinical picture." },
      { id: "urine-cs", name: "Urine C/S", unit: "", kind: "qualitative", options: ["No growth", "Growth — organism reported"], ranges: null },
      { id: "wound-cs", name: "Wound / Line Tip C/S", unit: "", kind: "qualitative", options: ["No growth", "Growth — organism reported"], ranges: null },
      { id: "galacto", name: "Galactomannan", unit: "index", kind: "numeric", flagMode: "ceiling", source: "Platelia serum assay cutoff (manufacturer); BAL cutoff differs", ranges: ALL(R(0, 0.5)), note: "Serum index ≥0.5 is positive (Platelia); BAL index ≥1.0 is the widely used BAL cutoff — this flag uses the serum cutoff. Used for invasive aspergillosis in immunocompromised patients." },
      { id: "bdg", name: "Beta-D-Glucan", unit: "pg/mL", kind: "numeric", flagMode: "ceiling", source: "Fungitell assay categories (manufacturer)", ranges: ALL(RC(0, 60, 80)), note: "Fungitell: <60 negative, 60–79 indeterminate (flags High), ≥80 positive (HIGH CATEGORY — an assay category, not a panic value). Does not detect Cryptococcus or Mucorales." },
      { id: "il6", name: "IL-6", unit: "pg/mL", kind: "numeric", flagMode: "ceiling", source: "No universal paediatric IL-6 cutoff in HL/Nelson; assay-dependent — Barug 2014 (cord), CALIPER 2021 (1–19 y), Mayo (<18 y not established)", ranges: null, note: "NOT FLAGGED: assay-dependent, no universal paediatric cutoff - use your lab's range. Healthy term cord blood 97.5th percentile <10.2 pg/mL (Barug et al. 2014); CALIPER healthy 1–19 y upper limit <3.9 pg/mL on ProteinSimple Ella plasma — do not transfer cutoffs between assays." },
    ],
  },
  {
    id: "metabolic-crisis",
    title: "Metabolic, Endocrine & Organ Crisis",
    section: "ICU",
    subtitle: "iCa · Ammonia · Amylase / Lipase · Ketones · Osmolality · Cortisol",
    reference: "Harriet Lane 24e Table 29.1 (iCa, ammonia, amylase, lipase, osmolality) · Mayo Clinic Laboratories (amylase detail)",
    analytes: [
      { id: "ica", name: "Ionised Calcium (iCa)", unit: "mmol/L", kind: "numeric", source: "HL Table 29.1 (<1 mo 1.10–1.35; ≥1 mo 1.11–1.30 mmol/L)", ranges: BY(R(1.10, 1.35, 0.8, 1.6), R(1.11, 1.30, 0.8, 1.6), R(1.11, 1.30, 0.8, 1.6), R(1.11, 1.30, 0.8, 1.6), R(1.11, 1.30, 0.8, 1.6)) },
      { id: "ammonia", name: "Serum Ammonia", unit: "µmol/L", kind: "numeric", flagMode: "ceiling", source: "HL Table 29.1 ULN: 0–14 d 95; 15 d–6 y 68; >6 y 72 µmol/L", ranges: BY(R(0, 95, undefined, 150), R(0, 68, undefined, 100), R(0, 68, undefined, 100), R(0, 72, undefined, 100), R(0, 72, undefined, 100)), note: "Sample handling (tourniquet, delay, haemolysis) falsely raises ammonia. A symptomatic neonate with any significant elevation is an emergency — do not wait for a threshold. Sub-age composite ceilings (HL): 0–14 d 95, 15 d–6 y 68, >6 y 72 µmol/L — neonate band applies 95 past 14 days and child band applies 68 past 6 years." },
      { id: "amylase", name: "Serum Amylase", unit: "U/L", kind: "numeric", flagMode: "ceiling", source: "HL Table 29.1 ULN: 0–14 d 10; 15 d–13 wk 22; 13 wk–1 y 50; 1–19 y 101 U/L", ranges: BY(R(0, 10), R(0, 50), R(0, 101), R(0, 101), R(0, 110)), note: "Total amylase is very low at birth and rises through the first year (Mayo: 0–30 d ≤6, 1–6 mo ≤17, 6–12 mo ≤44 U/L — assay-dependent; infant ceiling here uses the HL 13 wk–1 y limit, so a 6-week-old at 40 flags Normal here though above the HL 15 d–<13 wk ceiling of 22; neonate band applies the 0–14 d ceiling of 10 past 14 days). Lipase is the more specific test for pancreatitis." },
      { id: "lipase", name: "Serum Lipase", unit: "U/L", kind: "numeric", flagMode: "ceiling", source: "HL Table 29.1: 4–39 U/L (0–19 y); adult lab-dependent", ranges: BY(R(0, 39), R(0, 39), R(0, 39), R(0, 39), R(0, 60)), note: "Lab-dependent — compare with your lab's upper limit. >3× the upper limit supports acute pancreatitis in the right clinical setting." },
      { id: "bhb", name: "Serum Ketones (β-Hydroxybutyrate)", unit: "mmol/L", kind: "numeric", flagMode: "ceiling", source: "Nelson 22e Ch.113 ketotic disorders >2.5 mmol/L; ISPAD 2022 DKA ketonaemia ≥3 mmol/L; Mayo fasting reference <0.4 — no age-banded normal ceiling in HL/Nelson", ranges: null, note: "NOT FLAGGED: no verified normal ceiling in HL/Nelson - context only. Fasting and illness raise ketones. ≥3 mmol/L with hyperglycaemia and acidosis meets the ISPAD ketonaemia criterion for DKA." },
      { id: "urine-ketones", name: "Urine Ketones", unit: "", kind: "qualitative", options: ["Negative", "Trace", "Small (+)", "Moderate (++)", "Large (+++/++++)"], ranges: null, note: "Dipstick detects acetoacetate, not β-hydroxybutyrate — may lag behind serum ketones in DKA." },
      { id: "osmolality", name: "Serum Osmolality", unit: "mOsm/kg", kind: "numeric", source: "HL Table 29.1 (0–16 y 271–296; ≥17 y 280–303)", note: "Adolescent band is a sub-age composite: HL 0–16 y is 271–296 and ≥17 y is 280–303 mOsm/kg, so a 17-year-old at 275 flags Normal here but is below the HL floor for exact age.", ranges: BY(R(271, 296), R(271, 296), R(271, 296), R(271, 296), R(280, 303)) },
      { id: "osm-gap", name: "Osmolar Gap", unit: "mOsm/kg", kind: "numeric", flagMode: "ceiling", source: "HL Ch.11 Eq.11.16 (gap >10 mOsm/kg abnormal)", ranges: ALL(R(0, 10)), note: "Measured − calculated osmolality. A raised gap suggests unmeasured osmoles (e.g. toxic alcohols) — interpret with the clinical history." },
      { id: "cortisol", name: "Random Serum Cortisol", unit: "µg/dL", kind: "numeric", ranges: null, note: "NOT FLAGGED — no universal random-cortisol interval: the value depends on time of day, stress/illness, steroids given and the assay. Judge against your laboratory's time-specific interval and unit/endocrine guidance; in refractory septic shock interpret per Surviving Sepsis guidance." },
    ],
  },
  {
    id: "blood-bank",
    title: "Blood Bank & Body Fluids",
    section: "ICU",
    subtitle: "Grouping · Crossmatch · Coombs · Effusion fluid analysis",
    reference: "Standard transfusion practice (AABB) · Light's criteria · Harriet Lane 24e",
    analytes: [
      { id: "blood-group", name: "Blood Group", unit: "", kind: "qualitative", options: ["A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−"], ranges: null },
      { id: "crossmatch", name: "Crossmatch", unit: "", kind: "qualitative", options: ["Compatible", "Incompatible"], ranges: null, note: "Covers PRBC, FFP, platelets and cryoprecipitate requests — always verify patient and unit identity at the bedside." },
      { id: "dct", name: "Direct Coombs (DAT)", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "Positive in haemolytic disease of the newborn and autoimmune / transfusion-related haemolysis." },
      { id: "ict", name: "Indirect Coombs (Antibody Screen)", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "fluid-ada", name: "Pleural Fluid ADA", unit: "U/L", kind: "numeric", flagMode: "ceiling", source: "No HL/Nelson cutoff; paediatric pleural-TB meta-analysis 2022 (40 U/L: sensitivity 0.89, specificity 0.58) — assay/prevalence dependent", ranges: null, note: "NOT FLAGGED: cutoff varies with assay and TB prevalence - use your lab/local cutoff. ADA ≥40 U/L in a lymphocytic exudate supports tuberculous pleuritis, but specificity in children is low — correlate clinically." },
      { id: "fluid-protein", name: "Effusion Fluid Protein / LDH", unit: "", kind: "note", ranges: null, note: "No standalone range: classify with Light's criteria — exudate if fluid/serum protein >0.5, fluid/serum LDH >0.6, or fluid LDH >⅔ the serum upper limit. Applies to pleural fluid; pericardial/ascitic fluid use their own criteria (e.g. SAAG for ascites)." },
      { id: "fluid-glucose", name: "Effusion Fluid Glucose", unit: "", kind: "note", ranges: null, note: "Pleural glucose <60 mg/dL suggests complicated parapneumonic effusion/empyema, TB or rheumatoid effusion — interpret against the paired serum glucose." },
      { id: "fluid-cs", name: "Fluid C/S", unit: "", kind: "qualitative", options: ["No growth", "Growth — organism reported"], ranges: null },
    ],
  },
  {
    id: "csf",
    title: "CSF Analysis",
    section: "ICU",
    subtitle: "Cells · Protein · Glucose · Gram Stain",
    reference: "Harriet Lane 24e Table 29.2 (CSF reference values)",
    analytes: [
      { id: "csf-wbc", name: "CSF WBC", unit: "/µL", kind: "numeric", flagMode: "ceiling", source: "HL Table 29.2 (neonate 0–12, 95th 16; 29–60 d 0–8, 95th 11; child 0–7)", ranges: BY(R(0, 12), R(0, 8), R(0, 7), R(0, 7), R(0, 5)), note: "Preterm neonates may run higher. A traumatic (bloody) tap needs correction before interpretation. Infant band is a sub-age composite: HL ceiling is 8/µL at 29–60 days and 7/µL in older children (95th percentiles 11 and — respectively)." },
      { id: "csf-protein", name: "CSF Protein", unit: "mg/dL", kind: "numeric", flagMode: "ceiling", source: "HL Table 29.2 (neonate 95th 118; 29–60 d 95th 91; 6 mo–2 y 6–25; 2–6 y 5–25; 6–12 y 5–28; 12–18 y 6–34 mg/dL)", ranges: BY(R(0, 118), R(0, 25), R(0, 28), R(0, 34), R(0, 45)), note: "Infant ceiling is the HL 6 mo–2 y limit (≤25 mg/dL); at 29–60 days the HL 95th percentile is 91 mg/dL, so a young infant's protein of 60 flags High here but may be physiological — judge by age in days. Preterm neonatal protein can reach ~170 mg/dL normally. Child band is also a sub-age composite (HL ceilings: 6 mo–2 y 25, 2–6 y 25, 6–12 y 28 mg/dL; band ceiling is 28)." },
      { id: "csf-glucose", name: "CSF Glucose", unit: "mg/dL", kind: "numeric", source: "HL Table 29.2 (neonate median 45, 5th percentile 35; infant/child 60–80; adult 40–70 mg/dL)", ranges: BY(R(35, 90), R(60, 80), R(60, 80), R(60, 80), R(40, 70)), note: "Always compare with a paired serum glucose: CSF:serum ratio <0.4 is abnormal and supports bacterial meningitis. Infant band is a sub-age composite: at 29–60 days HL median CSF glucose is 47 mg/dL (5th percentile 37), well below the 60–80 infant/child interval — a 6-week-old at 50 flags Low here though above the exact-age 5th percentile." },
      { id: "csf-rbc", name: "CSF RBC", unit: "/µL", kind: "numeric", flagMode: "ceiling", source: "Nelson 22e (nervous system/LP): normal CSF contains no red blood cells; HL Table 29.2 has no RBC row. Adult band not covered - not flagged", ranges: null, note: "Normal CSF contains NO red blood cells (0/µL) — not auto-flagged (a 0-0 range cannot be flagged safely); any RBCs need clinical interpretation. RBCs usually mean a traumatic tap or haemorrhage — a clearing sample and xanthochromia help distinguish." },
      { id: "csf-gram", name: "Gram Stain", unit: "", kind: "qualitative", options: ["No organisms seen", "Organisms seen"], ranges: null },
      { id: "csf-latex", name: "Latex Agglutination", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "csf-cs", name: "CSF C/S", unit: "", kind: "qualitative", options: ["No growth", "Growth — organism reported"], ranges: null },
    ],
  },
  {
    id: "tdm-tox",
    title: "TDM & Toxicology",
    section: "ICU",
    subtitle: "Drug levels · therapeutic ranges · toxicity thresholds",
    reference: "Harriet Lane 24e Formulary (vancomycin, aminoglycosides, phenytoin, valproate, tacrolimus) · ASHP Vancomycin Guidelines 2020 (AUC) · Rumack–Matthew nomogram (paracetamol)",
    analytes: [
      { id: "vanco-trough", name: "Vancomycin — Trough", unit: "mg/L", kind: "numeric", source: "HL Formulary trough goals 10–14 (uncomplicated) / 14–17 mg/L (CNS, endocarditis, pneumonia, osteomyelitis, septic arthritis); AUC₂₄ 400–600 preferred", ranges: ALL(R(10, 17, undefined, 30)), note: "Do NOT target 15–20 mg/L — that trough target is retired. HL Formulary: trough goals 10–14 mg/L uncomplicated, 14–17 mg/L for CNS/endocarditis/pneumonia/osteomyelitis/septic arthritis, and recent evidence strongly favours AUC₂₄-guided dosing (400–600 mg·h/L) over trough monitoring (ASHP 2020)." },
      { id: "amik-peak", name: "Amikacin — Peak", unit: "mg/L", kind: "numeric", source: "HL Formulary: conventional peak 20–30 (25–30 CNS/pulmonary/bone/febrile neutropenia); extended-interval peak 80–120 mg/L", ranges: ALL(R(20, 30)), note: "Conventional (multiple-daily) dosing. High-dose extended-interval regimens target peaks of 80–120 mg/L — a peak flag without the regimen is meaningless; check your unit protocol." },
      { id: "amik-trough", name: "Amikacin — Trough", unit: "mg/L", kind: "numeric", flagMode: "ceiling", source: "HL Formulary: conventional trough goal 5–10 mg/L; extended-interval trough <10 mg/L", ranges: ALL(R(0, 10, undefined, 15)), note: "Conventional trough goal is 5–10 mg/L (a trough of 7 is in goal, not high). Extended-interval: trough <10 mg/L. >10 = accumulation — discuss before the next dose." },
      { id: "genta-peak", name: "Gentamicin — Peak", unit: "mg/L", kind: "numeric", source: "HL Formulary: peak 6–10 (8–10 pulmonary) mg/L conventional", ranges: ALL(R(6, 10)), note: "Conventional dosing; once-daily/extended-interval regimens differ — check your unit protocol." },
      { id: "genta-trough", name: "Gentamicin — Trough", unit: "mg/L", kind: "numeric", flagMode: "ceiling", source: "HL Formulary: trough <2 mg/L", ranges: ALL(R(0, 2)), note: "Trough 1.5 mg/L is within the HL goal (<2). Above 2 = accumulation / toxicity risk — hold and discuss." },
      { id: "digoxin", name: "Digoxin", unit: "ng/mL", kind: "numeric", ranges: null, note: "NOT FLAGGED: target depends on indication/timing and toxicity occurs inside any range. Heart-failure target is lower (0.5–0.9 ng/mL). Toxicity is potentiated by hypokalaemia, hypomagnesaemia and renal failure — a 'normal' level does not exclude toxicity." },
      { id: "phenytoin", name: "Phenytoin (Total)", unit: "mg/L", kind: "numeric", source: "Standard total-phenytoin therapeutic range; free level preferred in hypoalbuminaemia/renal failure", ranges: ALL(R(10, 20, undefined, 30)), note: "Correct for low albumin / renal failure, or measure the free level (target 1–2 mg/L). Toxicity signs often start above 20 mg/L." },
      { id: "valproate", name: "Valproic Acid", unit: "mg/L", kind: "numeric", ranges: null, note: "NOT FLAGGED: target varies by indication and sample timing (trough vs random) - use your lab/neurology target." },
      { id: "tacrolimus", name: "Tacrolimus", unit: "ng/mL", kind: "numeric", ranges: null, note: "NOT FLAGGED: no universal target. Target varies by transplanted organ and time since transplant — confirm with the transplant team's range." },
      { id: "cholinesterase", name: "Serum Cholinesterase", unit: "", kind: "note", ranges: null, note: "Assay ranges vary widely between labs, so no numeric range is stated. In organophosphate poisoning the level falls against the patient's own baseline — interpret with exposure history and clinical signs." },
      { id: "paracetamol-level", name: "Paracetamol Level", unit: "", kind: "note", ranges: null, note: "A level is meaningless without the time since ingestion. Plot it on the Rumack–Matthew nomogram: the US treatment line starts at 150 mg/L at 4 h (the original 1975 line started at 200 mg/L; the current UK line is 100 mg/L at 4 h) — a level at or above the line means N-acetylcysteine is indicated. Valid only for a single acute ingestion with a known time, using a level taken 4–24 h after ingestion; it does not apply to repeated supratherapeutic dosing. Do not flag against a fixed range." },
      { id: "salicylate", name: "Salicylate Level", unit: "mg/dL", kind: "numeric", flagMode: "ceiling", source: "Nelson 22e (salicylate poisoning): therapeutic 10–20 mg/dL; >30 mg/dL warrants treatment", ranges: ALL(R(0, 30)), note: "Therapeutic levels 10–20 mg/dL (Nelson); >30 mg/dL warrants treatment. Chronic toxicity occurs at lower levels — correlate clinically, repeat levels every 2–4 h in overdose until consistently downtrending." },
      { id: "uds", name: "Urine Drug Screen", unit: "", kind: "qualitative", options: ["Negative", "Positive — substance reported"], ranges: null, note: "Immunoassay screens have false positives/negatives — confirm unexpected results with a definitive assay." },
    ],
  },

  // ═══ C. OVERALL HOSPITAL PANELS ════════════════════════════════════════════
  {
    id: "anemia",
    title: "Haematology & Anaemia Profile",
    section: "Overall",
    subtitle: "PBF · Reticulocytes · ESR · Iron studies · B12 / Folate · G6PD",
    reference: "Harriet Lane 24e Tables 29.1 & 14.1 · Lorenz et al. 2020 (neonatal iron / transferrin saturation)",
    analytes: [
      { id: "pbf", name: "Peripheral Blood Film (PBF)", unit: "", kind: "note", ranges: null, note: "Morphology report (blasts, fragments/schistocytes, parasites, platelet clumps) — read the haematologist's comment; there is no numeric range." },
      { id: "retic", name: "Reticulocyte Count", unit: "%", kind: "numeric", source: "HL Table 14.1 (6 mo 0.7–2.3%; 2–18 y 0.5–1.0%)", ranges: BY(R(3.0, 7.0), R(0.7, 2.3), R(0.5, 1.0), R(0.5, 1.0), R(0.5, 2.5)), note: "Sub-age composite (HL Table 14.1): term cord 3–7%, 1–3 d 1.8–4.6%, 1 mo 0.1–1.7%, 6 mo 0.7–2.3%, 2–18 y 0.5–1.0% — neonate/infant/child bands span that fall. Reticulocytes are high at birth and fall over the first weeks. In anaemia, a low retic count = underproduction; a high count = loss/haemolysis response." },
      { id: "esr", name: "ESR", unit: "mm/hr", kind: "numeric", flagMode: "ceiling", source: "HL Table 29.1 (≤2 under 1 mo; ≤20 at 1 mo–12 y; >12 y M ≤15 / F ≤20)", ranges: BY(R(0, 2), R(0, 20), R(0, 20), R(0, 20), R(0, 20)), sexRanges: { adolescent: { male: R(0, 15), female: R(0, 20) }, adult: { male: R(0, 15), female: R(0, 20) } }, note: "Westergren. Sex-specific limits apply when sex is selected; adult limits rise with age." },
      { id: "iron", name: "Serum Iron", unit: "µg/dL", kind: "numeric", source: "HL Table 29.1 (16–128 µg/dL under 14 y)", ranges: { infant: R(16, 128), child: R(16, 128), adolescent: R(50, 170), adult: R(60, 170) }, note: "Adolescent band is a sub-age composite: HL iron is 16–128 µg/dL under 14 y and 14–19 y M 31–168 / F 20–162 µg/dL, while the band applies 50–170 flat — a 12-year-old at 30 flags Low here though HL-normal. Diurnal variation and recent intake shift iron — interpret with ferritin and transferrin saturation, never alone. Neonates: cord iron is high (≈160 µg/dL) but falls within hours of birth (hepcidin-mediated hypoferraemia) and recovers to ~half the cord value by 1 month, so no fixed neonatal range is stated (Lorenz et al. 2020, systematic review)." },
      { id: "ferritin", name: "Ferritin", unit: "ng/mL", kind: "numeric", source: "HL Table 29.1 (4–15 d 100–717; 15 d–6 mo 14–647; 6 mo–1 y 8–182; 1–5 y 5–100; 5–14 y 14–79; 14–19 y F 6–67, M 11–172 ng/mL)", ranges: BY(R(100, 717), R(8, 647), R(5, 79), R(6, 83), R(15, 300)), sexRanges: { adolescent: { male: R(11, 172), female: R(6, 67) }, adult: { male: R(30, 400), female: R(15, 150) } }, note: "HL sub-ages: 1–5 y 5–100, 5–14 y 14–79, 14–19 y F 6–67 / M 11–172 ng/mL (select sex for adolescents) — band ceilings use the older sub-age limit, floors the younger. Ferritin is an acute-phase reactant — inflammation can mask iron deficiency. Infant band spans the steep fall from neonatal values." },
      { id: "tibc", name: "TIBC", unit: "µg/dL", kind: "numeric", source: "HL Table 29.1 (0–2 mo 59–175; 3 mo–17 y 250–400; ≥18 y 240–450 µg/dL)", note: "Sub-age composite: infant band applies the 3 mo–17 y interval (250–400) from 29 days, but HL 0–2 mo is 59–175 µg/dL; adolescent band applies it past 17 y (adult 240–450). TIBC rises in iron deficiency and falls in chronic inflammation. Neonatal TIBC is far below adult values.", ranges: BY(R(59, 175), R(250, 400), R(250, 400), R(250, 400), R(240, 450)) },
      { id: "tsat", name: "Transferrin Saturation", unit: "%", kind: "numeric", source: "Quest Diagnostics age/sex intervals (spectrophotometry); neonate/infant not flagged — cord course Cross et al. 2020", ranges: { child: R(13, 45), adolescent: R(13, 45), adult: R(16, 45) }, sexRanges: { child: { male: R(12, 48), female: R(13, 45) }, adolescent: { male: R(12, 48), female: R(13, 45) }, adult: { male: R(16, 48), female: R(15, 45) } }, note: "Select sex for the sex-specific interval. Quest exact ages: 1–12 y M 12–48 / F 13–45; 13–19 y M 16–48 / F 15–45; ≥20 y M 20–48 / F 16–45 — app bands span these, so exact-age floors may differ at 12–13 y and 18–20 y. Neonate/infant NOT flagged: cord TSAT averages about 52% and falls sharply after birth before recovering over the first month (Cross et al. 2020). Morning fasting sample preferred; inflammation and recent iron shift TSAT — interpret with ferritin. Nelson iron-deficiency algorithm uses TSAT 15% in context; that is not a reference interval." },
      { id: "b12", name: "Vitamin B12", unit: "pg/mL", kind: "numeric", flagMode: "floor", source: "HL Table 29.1 (<1 y 259–1576; 1–9 y 283–1613; 9–14 y 252–1125; 14–17 y 244–888 pg/mL); adult floor composite", ranges: BY(R(259, 9999), R(259, 9999), R(252, 9999), R(244, 9999), R(200, 9999)), note: "Only low values are flagged. Paediatric HL lower limits are higher than the adult 200 pg/mL floor. Neonate band applies the HL 5 d–<1 y floor (259) from birth — HL lists no interval under 5 days; child/adolescent/adult floors span HL 1–<9 y 283, 9–<14 y 252, 14–<17 y 244, 17–<19 y 203 pg/mL." },
      { id: "folate", name: "Folic Acid (Serum Folate)", unit: "ng/mL", kind: "numeric", flagMode: "floor", source: "HL Table 29.1 (deficient ≤3.9; indeterminate 4.0–5.8; normal ≥5.9 ng/mL)", ranges: ALL(R(5.9, 9999)), note: "Only low values are flagged: <5.9 flags Low — 4.0–5.8 is HL-indeterminate, ≤3.9 deficient. Serum folate swings with recent meals — red-cell folate is steadier." },
      { id: "g6pd", name: "G6PD Assay", unit: "", kind: "qualitative", options: ["Normal", "Deficient"], ranges: null, note: "A qualitative screen can miss deficiency during acute haemolysis (young red cells have more enzyme) — repeat or use a quantitative assay if suspicion is high." },
      { id: "hb-electro", name: "Hb Electrophoresis", unit: "", kind: "note", ranges: null, note: "Reports Hb fractions (A, A2, F, S, others) for thalassaemia / sickle screening — fractions are age-dependent (HbF dominates at birth), so no fixed ranges are stated; read with the haematologist's interpretation." },
    ],
  },
  {
    id: "serology",
    title: "Infectious Disease & Serology",
    section: "Overall",
    subtitle: "Dengue · Malaria · Typhoid · Viral markers · TB · TORCH",
    reference: "Standard serology / microbiology reporting — cutoffs are assay-specific",
    analytes: [
      { id: "dengue-ns1", name: "Dengue NS1 Antigen", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "NS1 is positive early (roughly days 1–5 of fever)." },
      { id: "dengue-igm", name: "Dengue IgM", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "IgM appears from ~day 5; IgM+ / IgG pattern helps separate primary from secondary dengue." },
      { id: "dengue-igg", name: "Dengue IgG", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "malaria-smear", name: "Malaria — MP Smear", unit: "", kind: "qualitative", options: ["No parasites seen", "Parasites seen — species reported"], ranges: null, note: "Thick/thin films speciate and quantify parasitaemia; a single negative film does not exclude malaria." },
      { id: "malaria-ict", name: "Malaria — ICT Rapid Antigen", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "typhidot", name: "Typhidot IgM / IgG", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "Blood culture remains the reference test for enteric fever, especially in the first week." },
      { id: "hbsag", name: "HBsAg", unit: "", kind: "qualitative", options: ["Non-reactive", "Reactive"], ranges: null },
      { id: "anti-hcv", name: "Anti-HCV", unit: "", kind: "qualitative", options: ["Non-reactive", "Reactive"], ranges: null, note: "A reactive antibody needs HCV RNA confirmation." },
      { id: "hiv", name: "HIV 1 & 2", unit: "", kind: "qualitative", options: ["Non-reactive", "Reactive"], ranges: null, note: "Follow the national confirmatory algorithm for any reactive screen. Under 18 months, maternal antibody interferes — use virological testing." },
      { id: "anti-hav", name: "Anti-HAV IgM", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "anti-hev", name: "Anti-HEV IgM", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "HEV in pregnancy carries a high risk of fulminant hepatitis." },
      { id: "afb", name: "AFB Smear (ZN)", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "genexpert", name: "GeneXpert MTB/RIF", unit: "", kind: "qualitative", options: ["MTB not detected", "MTB detected — RIF sensitive", "MTB detected — RIF resistant", "MTB detected — RIF indeterminate"], ranges: null },
      { id: "torch", name: "TORCH Profile", unit: "", kind: "note", ranges: null, note: "Toxoplasma, Rubella, CMV and HSV IgG/IgM panel — interpretation depends on which antibody class is positive and on timing (pregnancy / neonatal). Read each component separately with the lab's cutoffs; no single range is stated." },
    ],
  },
  {
    id: "endocrine",
    title: "Endocrine & Hormonal",
    section: "Overall",
    subtitle: "HbA1c · Thyroid · Vitamin D / PTH · β-hCG · Hormones",
    reference: "Harriet Lane 24e Ch.10 Tables 10.3–10.4 & Table 29.1 · ADA Standards of Care (HbA1c categories)",
    analytes: [
      { id: "hba1c", name: "HbA1c", unit: "%", kind: "numeric", flagMode: "ceiling", ranges: { infant: RC(0, 5.6, 6.5), child: RC(0, 5.6, 6.5), adolescent: RC(0, 5.6, 6.5), adult: RC(0, 5.6, 6.5) }, note: "ADA categories: <5.7% normal, 5.7–6.4% prediabetes (flags High), ≥6.5% diabetes (HIGH CATEGORY — a diagnostic threshold, not a panic value). Unreliable with haemoglobin variants / altered red-cell turnover. Neonates: no HbA1c standard exists (ADA does not define one — fetal haemoglobin predominates), so that band is deliberately not flagged." },
      { id: "tsh", name: "TSH", unit: "mIU/L", kind: "numeric", source: "HL Table 10.3 (birth–6 d 0.70–15.2; 1 wk–3 mo 0.72–11.0; 3–12 mo 0.73–8.35; 1–5 y 0.70–5.97; 6–10 y 0.60–4.84; >10 y 0.45–4.50 mIU/L)", ranges: BY(R(0.7, 15.2), R(0.72, 11.0), R(0.6, 5.97), R(0.45, 4.5), R(0.45, 4.5)), note: "TSH surges in the first 24–48 h of life (values can exceed 20) — neonatal screening uses age-specific cutoffs." },
      { id: "ft4", name: "Free T4", unit: "ng/dL", kind: "numeric", source: "HL Table 10.3 (birth–3 d 0.66–2.71; 4–30 d 0.83–3.09; 31 d–12 mo 0.48–2.34; 13 mo–5 y 0.85–1.75; 6–10 y 0.90–1.67; 11–19 y 0.93–1.60 ng/dL)", ranges: BY(R(0.66, 3.09), R(0.48, 2.34), R(0.85, 1.75), R(0.85, 1.75), R(0.8, 1.8)), note: "Assay-dependent; interpret together with TSH. Sub-age composite (HL Table 10.3): birth–3 d 0.66–2.71, 4–30 d 0.83–3.09, 31 d–12 mo 0.48–2.34, 13 mo–5 y 0.85–1.75, 6–10 y 0.90–1.67, 11–19 y 0.93–1.60 ng/dL — neonate/infant/child/adolescent bands span those intervals." },
      { id: "ft3", name: "Free T3", unit: "pg/mL", kind: "numeric", source: "Nelson 22e Table 770.5 (1–3 d 2.0–6.1; 6 wk 2.4–5.6; adult 2.3–6.6 pg/mL) — HL Table 10.3 has no free T3", ranges: { neonate: R(2.0, 6.1), infant: R(2.4, 5.6), child: R(2.4, 5.6), adolescent: R(2.3, 6.6), adult: R(2.3, 6.6) }, note: "Free T3 is not a hypothyroidism screening test — TSH and Free T4 lead. Assay-dependent. Sub-age composite: Nelson gives only 1–3 d 2.0–6.1, 6 wk 2.4–5.6 and adult 2.3–6.6 pg/mL — infant/child/adolescent bands apply those point intervals across the whole band." },
      { id: "vitd", name: "Vitamin D (25-OH)", unit: "ng/mL", kind: "numeric", source: "HL Table 29.1 (deficient <12; insufficient 12–20; sufficient >20; excess >50–60 ng/mL)", ranges: ALL(R5(20, 50, undefined, 150, 60)), note: "HL categories: <12 deficient, 12–20 insufficient (flags Low), >20 sufficient, >50 excess (flags High), ≥60 HIGH CATEGORY. ≥150 flags critical (toxicity range — check calcium)." },
      { id: "pth", name: "PTH (Intact)", unit: "pg/mL", kind: "numeric", source: "Mayo Clinic Laboratories paediatric intervals, Roche cobas intact PTH (electrochemiluminescence): <1 mo 7.0–59; 4 wk–11 mo 8.0–61; 12 mo–10 y 11–59; 11–17 y 15–68; ≥18 y 15–65 pg/mL", ranges: BY(R(7, 59), R(8, 61), R(11, 59), R(15, 68), R(15, 65)), note: "Assay-dependent — compare with your lab's printed range and method. Child band uses the 12 mo–10 y interval (at 11 y Mayo 11–17 y interval is 15–68); adolescent band uses 11–17 y (at 18 y Mayo is 15–65). Always interpret PTH together with calcium, phosphate, vitamin D and renal function; healthy intervals do not apply in kidney failure." },
      { id: "bhcg", name: "Beta-hCG", unit: "", kind: "note", ranges: null, note: "Non-pregnant: <5 IU/L. In pregnancy the level depends entirely on gestation and doubling time — no fixed range is stated; interpret with dates and ultrasound." },
      { id: "hormones", name: "LH · FSH · Prolactin · Testosterone · Estradiol · GH", unit: "", kind: "note", ranges: null, note: "These hormones vary with sex, pubertal stage, menstrual-cycle phase and time of day, so no single ranges are stated here — use your lab's age-, sex- and Tanner-stage-specific references." },
    ],
  },
  {
    id: "extended-lipid",
    title: "Extended LFT / RFT & Lipid Profile",
    section: "Overall",
    subtitle: "Lipids · GGT · Proteins · Uric Acid · Cystatin C",
    reference: "Harriet Lane 24e Table 29.1 (lipids = NHLBI categories; GGT, proteins, uric acid, cystatin C) · NCEP ATP III (adult lipids)",
    analytes: [
      { id: "chol", name: "Total Cholesterol", unit: "mg/dL", kind: "numeric", flagMode: "ceiling", ranges: { child: RC(0, 170, 200), adolescent: RC(0, 170, 200), adult: RC(0, 200, 240) }, note: "Paediatric (NHLBI/HL Table 29.1): <170 acceptable, 170–199 borderline (High), ≥200 high category (HIGH CATEGORY, not critical). Adult desirable <200 mg/dL." },
      { id: "tg", name: "Triglycerides", unit: "mg/dL", kind: "numeric", flagMode: "ceiling", ranges: { child: RC(0, 75, 100), adolescent: RC(0, 90, 130), adult: R(0, 150, undefined, 500) }, note: "Fasting sample assumed. HL/NHLBI: 0–9 y desirable <75, high ≥100; 10–19 y desirable <90, high ≥130 mg/dL (child band uses the 0–9 y limits). Adult TG ≥500 mg/dL flags critical (pancreatitis risk)." },
      { id: "hdl", name: "HDL Cholesterol", unit: "mg/dL", kind: "numeric", flagMode: "floor", ranges: { child: { low: 45, high: 9999, borderlineLow: 40 }, adolescent: { low: 45, high: 9999, borderlineLow: 40 }, adult: R(50, 9999) }, sexRanges: { adult: { male: R(40, 9999), female: R(50, 9999) } }, note: "Only low HDL is flagged. HL/NHLBI paediatric: desirable >45, borderline 40–45 (flags Borderline, not Low), low <40 mg/dL. Adult low: male <40, female <50 mg/dL." },
      { id: "ldl", name: "LDL Cholesterol", unit: "mg/dL", kind: "numeric", flagMode: "ceiling", ranges: { child: RC(0, 110, 130), adolescent: RC(0, 110, 130), adult: RC(0, 130, 190) }, note: "Paediatric (NHLBI): <110 acceptable, ≥130 high. Adult: <100 optimal, ≥190 very high." },
      { id: "vldl", name: "VLDL Cholesterol", unit: "mg/dL", kind: "numeric", source: "No paediatric VLDL standard (HL Table 29.1 / NHLBI cutoffs omit VLDL); MedlinePlus adult 2–30 mg/dL, calculated TG÷5", ranges: null, note: "NOT FLAGGED: calculated estimate, no verified paediatric interval. Calculated as TG ÷ 5 — unreliable when TG >400 mg/dL. The 2–30 mg/dL figure is an adult reference, not applied to children; judge by triglycerides and non-HDL cholesterol." },
      { id: "ggt", name: "GGT", unit: "U/L", kind: "numeric", flagMode: "ceiling", source: "HL Table 29.1 ULN: 0–14 d 219; 15 d–1 y 127; 1–11 y 16; 11–19 y 21 U/L", ranges: BY(R(0, 219), R(0, 127), R(0, 16), R(0, 21), R(0, 36)), sexRanges: { adult: { male: R(0, 55), female: R(0, 36) } }, note: "Adult limits are sex-specific (select sex; unspecified uses the female ceiling). GGT is physiologically high at birth and falls steeply; HL childhood limits are low (16–21 U/L) — a GGT of 25 in a child is above the HL limit. Sub-age composite ceilings (HL): 0–14 d 219, 15 d–<1 y 127, 1–<11 y 16, 11–<19 y 21 U/L — neonate band applies 219 past 14 days, child band applies 16 at 11 years. Adult male up to ~61, female ~36 U/L in many labs." },
      { id: "tprotein", name: "Total Protein", unit: "g/dL", kind: "numeric", source: "HL Table 29.1 (0–14 d 5.3–8.3; 15 d–1 y 4.4–7.1; 1–6 y 6.1–7.5; 6–9 y 6.4–7.7; 9–19 y 6.5–8.1 g/dL); adult band composite", ranges: BY(R(5.3, 8.3), R(4.4, 7.1), R(6.1, 7.7), R(6.5, 8.1), R(6.4, 8.3)) },
      { id: "globulin", name: "Globulin", unit: "g/dL", kind: "numeric", source: "Calculated (total protein − albumin); Quest age/sex intervals in note — not flagged (derived, method-dependent); no HL/Nelson interval", ranges: null, note: "NOT FLAGGED: calculated value — use your lab's range. Quest calculated-globulin intervals: <6 mo M 1.3–2.4 / F 1.3–2.1; 6–11 mo M 1.7–3.0 / F 1.2–2.4; 1–19 y M 2.1–3.5 / F 2.0–3.8; ≥20 y 1.9–3.7 g/dL. Albumin assay differences carry into this derived number; protein electrophoresis decides paraprotein questions." },
      { id: "ag-ratio", name: "A/G Ratio", unit: "", kind: "numeric", source: "Calculated ratio; no age-banded paediatric interval verified (Quest prints conflicting 0.8–2.0 text vs 1.0–2.5 table, no age split); no HL/Nelson interval", ranges: null, note: "NOT FLAGGED: no verified paediatric interval. A low ratio reflects low albumin and/or high globulins — read albumin, total protein and protein electrophoresis, not the ratio alone." },
      { id: "uric-acid", name: "Uric Acid", unit: "mg/dL", kind: "numeric", flagMode: "ceiling", source: "HL Table 29.1 ULN: 0–14 d 12.7; 15 d–1 y 6.3; 1–12 y 4.9; 12–19 y 7.6 (M) / 5.9 (F) mg/dL", ranges: BY(R(0, 12.7), R(0, 6.3), R(0, 4.9), R(0, 7.6), R(0, 7.0)), sexRanges: { adolescent: { male: R(0, 7.6), female: R(0, 5.9) }, adult: { male: R(0, 7.0), female: R(0, 6.0) } }, note: "Levels are higher at birth and fall over the first days. Sex-specific limits apply when sex is selected. Neonate band uses the HL 0–14 d ceiling (12.7) past 14 days, where HL 15 d–<1 y ceiling is 6.3 mg/dL." },
      { id: "cystatin-c", name: "Cystatin C", unit: "mg/L", kind: "numeric", flagMode: "ceiling", source: "HL Table 29.1 ULN: <1 mo 2.85; 1–<5 mo 1.92; 5 mo–1 y 1.53; 1–<2 y M 1.85 / F 1.20; 2–<19 y 1.11 mg/L", ranges: { neonate: R(0, 2.85), infant: R(0, 1.92), child: R(0, 1.11), adolescent: R(0, 1.11), adult: R(0, 1.0) }, note: "Reference intervals (Harmoinen et al.): full-term neonates 1.36–2.23 mg/L (preterm up to 2.57), under 1 year 0.75–1.87 mg/L, falling as GFR matures. Used for eGFR estimation independent of muscle mass. Sub-age composite ceilings (HL): 1–<5 mo 1.92, 5 mo–1 y 1.53, 1–<2 y M 1.85 / F 1.20, 2–<19 y 1.11 mg/L — infant band applies 1.92 to 1 year and child band applies 1.11 from 1 year." },
    ],
  },
  {
    id: "urine-stool",
    title: "Urine & Stool Analysis",
    section: "Overall",
    subtitle: "Urine DR · 24-h protein · Stool DR · Occult blood · H. pylori",
    reference: "Harriet Lane 24e Table 19.1 & Table 29.3 (urine) · Ch.19 proteinuria thresholds · KDIGO classification",
    analytes: [
      { id: "u-ph", name: "Urine pH", unit: "", kind: "numeric", source: "HL Table 19.1 normal pH 4.5–8", ranges: ALL(R(4.5, 8.0)) },
      { id: "u-sg", name: "Specific Gravity", unit: "", kind: "numeric", source: "HL Table 19.1 normal SG 1.003–1.030; app bands differ (see note)", ranges: BY(R(1.001, 1.025), R(1.005, 1.03), R(1.005, 1.03), R(1.005, 1.03), R(1.005, 1.03)), note: "Newborns cannot concentrate urine fully — their ceiling is lower (app neonate band 1.001–1.025 is a common nursery cutoff, not an HL Table 19.1 value; HL gives one normal range, 1.003–1.030, with no age split). App infant-and-older floor is 1.005, so 1.003–1.004 flags Low here though HL Table 19.1 calls it normal — a dilute urine after fluids may be appropriate; judge with hydration and urine output." },
      { id: "u-protein", name: "Urine Protein (Dipstick)", unit: "", kind: "qualitative", options: ["Negative", "Trace", "+", "++", "+++", "++++"], ranges: null, note: "Persistent proteinuria needs quantification (spot protein/creatinine ratio or 24-h collection)." },
      { id: "u-glucose", name: "Urine Glucose", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "u-ketones", name: "Urine Ketones (Dipstick)", unit: "", kind: "qualitative", options: ["Negative", "Trace", "Small (+)", "Moderate (++)", "Large (+++/++++)"], ranges: null },
      { id: "u-blood", name: "Urine Blood", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "Dipstick detects haemoglobin/myoglobin too — confirm red cells on microscopy." },
      { id: "u-nitrite", name: "Urine Nitrites", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "u-le", name: "Leukocyte Esterase", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "u-pus", name: "Pus Cells (WBC)", unit: "/HPF", kind: "numeric", flagMode: "ceiling", source: "HL Table 19.1: centrifuged urine normally <5 WBCs/hpf; app ceiling ≤5 (see note)", ranges: ALL(R(0, 5)), note: "Common lab cutoff: up to 5 pus cells/HPF is reported normal, so 5 flags Normal here — HL Table 19.1 normal is <5 WBCs/hpf, so exactly 5 is borderline by HL. Correlate with leukocyte esterase, nitrites, symptoms and culture." },
      { id: "u-rbc", name: "Urine RBC", unit: "/HPF", kind: "numeric", flagMode: "ceiling", source: "HL Table 19.1: centrifuged urine normally <5 RBCs/hpf; app ceiling ≤3 (see note)", ranges: ALL(R(0, 3)), note: "Common lab cutoff: up to 3 RBCs/HPF is reported normal, so 4 flags High here though HL Table 19.1 normal is <5 RBCs/hpf; 5 or more is abnormal by HL too. A value of 4 is therefore borderline, not definite haematuria — repeat a fresh clean-catch sample and correlate clinically." },
      { id: "u-protein-24h", name: "24-Hour Urinary Protein", unit: "mg/day", kind: "numeric", flagMode: "ceiling", source: "HL Ch.19/KDIGO paediatric BSA standard in note; adult mg/day only", ranges: { adult: R(0, 150) }, note: "Children: no fixed mg/day total applies — the standard is BSA-based: normal <4 mg/m²/hr (<100 mg/m²/day), abnormal 4–40 mg/m²/hr, nephrotic-range >40 mg/m²/hr (>1 g/m²/day). Spot urine protein/creatinine: <0.2 mg/mg is normal over 2 years (<0.5 at 6–24 months) and >2 mg/mg is nephrotic-range (HL Ch.19 / KDIGO). Paediatric bands are therefore not flagged against mg/day." },
      { id: "u-electrolytes", name: "Urine Electrolytes & Osmolality", unit: "", kind: "note", ranges: null, note: "Urine Na/K/Cl and osmolality swing widely with intake and timing (urine osmolality alone spans ~50–1200 mOsm/kg) — interpret only alongside serum values and the AKI / sodium-disorder picture (e.g. FENa). No fixed ranges stated." },
      { id: "stool-ob", name: "Stool Occult Blood", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null },
      { id: "hpylori-ag", name: "H. pylori Stool Antigen", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "PPIs and recent antibiotics can cause false negatives." },
      { id: "stool-dr", name: "Stool DR", unit: "", kind: "note", ranges: null, note: "Microscopy report (ova/parasites, pus cells, red cells, fat globules) — read the reported findings; there is no numeric range." },
    ],
  },
  {
    id: "autoimmune-tumor",
    title: "Autoimmune & Tumor Markers",
    section: "Overall",
    subtitle: "ANA · C3 / C4 · ANCA · AFP",
    reference: "Harriet Lane 24e Table 15.6 (complement) · assay-specific cutoffs — confirm with your lab · AFP ARUP age intervals (assay-specific); adult cancer tumour markers CEA/CA-125/CA 19-9/PSA removed 2026-12-20 by owner decision — no paediatric-book source",
    analytes: [
      { id: "ana", name: "ANA", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "Low-titre ANA is common in healthy people — titre and pattern matter, and it is not diagnostic alone." },
      { id: "dsdna", name: "Anti-dsDNA", unit: "", kind: "note", ranges: null, note: "Cutoffs are assay-specific (many ELISAs call <30 IU/mL negative) — no universal range stated. High titres support SLE and track activity." },
      { id: "rf", name: "RA Factor", unit: "", kind: "note", ranges: null, note: "Assay-specific (a common cutoff is <14 IU/mL). RF is also positive in chronic infections and other autoimmune disease — not specific for rheumatoid arthritis." },
      { id: "anti-ccp", name: "Anti-CCP", unit: "", kind: "note", ranges: null, note: "Assay-specific (a common cutoff is <20 U/mL). More specific than RA factor for rheumatoid arthritis." },
      { id: "c3", name: "Complement C3", unit: "mg/dL", kind: "numeric", source: "HL Table 15.6 school-age ≈77–195 mg/dL; neonate/infant ARUP/CALIPER", ranges: { neonate: R(59, 121), infant: R(51, 160), child: R(77, 195), adolescent: R(77, 195), adult: R(90, 180) }, note: "Complement is low at birth and matures over the first year: neonate 59–121 mg/dL (ARUP, 0–30 days), infant 51–160 mg/dL (CALIPER, 15 days–1 year). Low C3 = complement consumption (e.g. lupus nephritis, post-infectious GN). Intervals are assay-dependent. Sub-age composite (HL Table 15.6 C3 95% CI): 1 mo 53–124, 6 mo 74–171, 1 y 84–174, 3 y 77–171, 6–8 y 88–155, 9–10 y 89–195, adult 83–177 mg/dL — infant/child/adolescent bands span those ages." },
      { id: "c4", name: "Complement C4", unit: "mg/dL", kind: "numeric", source: "HL Table 15.6 (adult 15–45 mg/dL); neonate/infant ARUP/CALIPER", ranges: { neonate: R(8, 30), infant: R(7, 30), child: R(10, 40), adolescent: R(10, 40), adult: R(15, 45) }, note: "Neonate 8–30 mg/dL (ARUP, 0–30 days), infant 7–30 mg/dL (CALIPER, 0–1 year). Low C4 with low C3 suggests classical-pathway activation (e.g. active lupus). Sub-age composite (HL Table 15.6 C4 95% CI): 1 mo 7–25, 6 mo 8.6–42, 1 y 12–40, 3 y 9.7–36, 6–8 y 12–32, 9–10 y 10–40, adult 15–45 mg/dL." },
      { id: "anca", name: "ANCA (c-ANCA / p-ANCA)", unit: "", kind: "qualitative", options: ["Negative", "Positive"], ranges: null, note: "Confirm pattern with PR3 / MPO antigen-specific assays for vasculitis workup." },
      { id: "ige", name: "Serum IgE (Total)", unit: "", kind: "note", ranges: null, note: "Total IgE rises steeply with age through childhood and spans a very wide range — use your lab's age-specific reference; no single range is stated." },
      { id: "afp", name: "AFP", unit: "ng/mL", kind: "numeric", flagMode: "ceiling", source: "ARUP Beckman Coulter Access age intervals (ng/mL): 1 y M 0–19 / F 0–36; 2 y 0–12; 3–6 y 0–5; ≥7 y 0–9 — methods not interchangeable", ranges: { adolescent: R(0, 9), adult: R(0, 9) }, note: "NOT FLAGGED under 12 y in this app: AFP is physiologically very high in neonates/infants and falls over the first year — use exact-age ARUP ceilings in the source line and your lab's range. Adolescent/adult flag uses the ≥7 y ceiling 9 ng/mL. Trend and assay method matter; pregnancy raises AFP." },
    ],
  },
];
