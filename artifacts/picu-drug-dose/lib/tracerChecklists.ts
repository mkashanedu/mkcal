/**
 * Mock Survey / Tracer checklists — Patient Safety hub (expansion batch).
 *
 * Surveyor-style SELF-AUDIT lists. Every item is written in our own
 * words. Items are aligned with the JCI standards quoted in the
 * Patient Safety hub (free standards-only list), but some items go
 * beyond the quoted statements (e.g. annual reassessment, approved
 * abbreviations MOI.02.02, site marking before leaving the ward,
 * newborn naming, hand-hygiene data) — those summarise JCI's public
 * Summary of Changes / general hospital practice and are NOT quoted
 * requirements (audit F-19). This is a self-audit
 * aid aligned with the 8th edition; it is NOT an official JCI tool and
 * carries no JCI endorsement. State is kept on-device only.
 *
 * This module is pure data + scoring maths (no RN imports) so it can be
 * unit-tested standalone.
 */

export interface TracerArea {
  id: string;
  title: string;
  /** JCI codes the area's items are derived from. */
  codes: string[];
  items: string[];
}

export const TRACER_AREAS: TracerArea[] = [
  {
    id: "identification",
    title: "Patient Identification",
    codes: ["IPSG.01.00"],
    items: [
      "Two identifiers (never the bed or room number) are used and checked before care, medicines, blood and procedures.",
      "The patient's wristband is present, legible and matches the chart and the order.",
      "Newborns are named and identified by the hospital's defined process, not by 'baby of' alone.",
      "Identification is repeated at handover and before transport, not only on admission.",
      "Any mismatch found is stopped, escalated and documented before proceeding.",
    ],
  },
  {
    id: "communication",
    title: "Communication & Handover",
    codes: ["IPSG.02.00", "IPSG.02.01", "MOI.02.02"],
    items: [
      "Verbal and telephone orders are written down and read back to the prescriber before acting.",
      "Critical results are communicated to the responsible clinician and read back, within the defined time.",
      "Handover uses a structured format (e.g. SBAR / STICH) and covers diagnosis, current status and pending tasks.",
      "Abbreviations used in notes and orders are only those on the hospital's approved list.",
      "The receiving clinician can state the plan back — handover is a two-way check, not a monologue.",
    ],
  },
  {
    id: "medication",
    title: "Medication Safety — High-Alert, LASA & Electrolytes",
    codes: ["IPSG.03.00", "IPSG.03.01", "IPSG.03.02"],
    items: [
      "High-alert medicines are identified, labelled and stored as the hospital's list requires.",
      "An independent double-check is done before high-alert medicines are given.",
      "Look-alike / sound-alike (LASA) pairs are separated and clearly labelled in storage.",
      "Concentrated electrolytes are not kept as open ward stock outside the defined safe areas.",
      "Electrolyte and high-alert risks are re-assessed regularly (at least annually per JCI's public change summary / local policy).",
      "Labels are read at preparation and again at the bedside — never from memory.",
    ],
  },
  {
    id: "surgery",
    title: "Safe Surgery",
    codes: ["IPSG.04.00", "IPSG.04.01"],
    items: [
      "The surgical site is marked by the responsible practitioner before the patient leaves the ward area.",
      "A pre-procedure verification confirms patient, site, procedure and consent agree.",
      "A time-out is performed immediately before starting, with the whole team paused and participating.",
      "Separate procedures by different practitioners each get their own time-out.",
      "Sign-out confirms counts, specimens and post-procedure concerns before the patient leaves.",
    ],
  },
  {
    id: "infection",
    title: "Infection Prevention",
    codes: ["IPSG.05.00", "PCI.03.00"],
    items: [
      "Hand hygiene follows the WHO Five Moments — observed at the point of care, not only at sinks.",
      "Hand-hygiene compliance data is collected and reviewed (per JCI's public change summary / local policy).",
      "Standard precautions (PPE, aseptic technique) are used for every patient, every time.",
      "Device care follows the unit's bundle practice for lines, tubes and catheters.",
      "Isolation precautions are in place and signed for patients who need them.",
      "Clean and dirty flows (equipment, waste, linen) do not cross.",
    ],
  },
  {
    id: "falls",
    title: "Falls Prevention (AOP.02.00)",
    codes: ["AOP.02.00"],
    items: [
      "Every patient is assessed for fall risk on admission with the age-appropriate tool.",
      "Fall risk is re-assessed after condition changes, procedures and new sedating medicines.",
      "High-risk patients have visible identification and the agreed precautions in place.",
      "Call bell / parent presence and a safe cot or bed setup are checked each shift.",
      "Falls and near-falls are documented and reviewed, not just recorded.",
    ],
  },
  {
    id: "mmu",
    title: "Medication System (MMU) — Storage & Administration",
    codes: ["MMU.03.00", "MMU.04.02", "MMU.05.03", "MMU.07.01"],
    items: [
      "Medicines are stored securely, at the right temperature, with expiry checks visible.",
      "Orders are complete (drug, dose, route, frequency, indication where required) before dispensing.",
      "Medication reconciliation is done at admission, transfer and discharge.",
      "Dispensing checks the order against the product — no unlabelled syringes leave the preparation area.",
      "Administration follows the rights check against the original order at the bedside.",
      "Medication errors and near-misses are reported through the hospital's system and reviewed.",
    ],
  },
  {
    id: "pci-env",
    title: "Environment & Equipment (PCI)",
    codes: ["PCI.03.00", "PCI.05.00", "PCI.07.00"],
    items: [
      "Equipment and devices are cleaned, disinfected or sterilised and stored as required.",
      "Sharps containers are present, not overfilled, and replaced at the fill line.",
      "Waste is segregated at the point of generation into the correct streams.",
      "The care environment (surfaces, water points, storage) supports infection prevention.",
      "Staff and visitors are protected from transmissible infections by the precautions in place.",
    ],
  },
];

export const TRACER_TOTAL_ITEMS = TRACER_AREAS.reduce((a, x) => a + x.items.length, 0);

/** Percentage of ticked items, 0–100, rounded. total 0 → 0. */
export function tracerPercent(checked: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((checked / total) * 100);
}

export interface TracerScore {
  perArea: { id: string; checked: number; total: number; percent: number }[];
  checked: number;
  total: number;
  percent: number;
}

/** Score a set of ticked item keys ("<areaId>:<index>"). */
export function tracerScore(ticked: ReadonlySet<string> | readonly string[]): TracerScore {
  const set = ticked instanceof Set ? ticked : new Set(ticked);
  const perArea = TRACER_AREAS.map((a) => {
    let c = 0;
    a.items.forEach((_, i) => {
      if (set.has(`${a.id}:${i}`)) c++;
    });
    return { id: a.id, checked: c, total: a.items.length, percent: tracerPercent(c, a.items.length) };
  });
  const checked = perArea.reduce((s, x) => s + x.checked, 0);
  const total = perArea.reduce((s, x) => s + x.total, 0);
  return { perArea, checked, total, percent: tracerPercent(checked, total) };
}
