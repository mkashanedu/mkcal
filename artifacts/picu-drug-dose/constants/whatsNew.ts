/**
 * What's New — one entry per app/service-worker release.
 *
 * When a release ships, add its entry at the TOP of this list with the new
 * version key. The Home card (components/WhatsNewCard.tsx) shows the top
 * entry once per version: the seen version is persisted on-device and the
 * card stays dismissed until the version key changes. Keep points short —
 * five lines maximum, plain words. English only (v14 UI rule).
 */
export interface WhatsNewEntry {
  /** version key — must match the release (service-worker cache name suffix) */
  version: string;
  title: string;
  points: string[];
}

export const WHATS_NEW: WhatsNewEntry[] = [
  {
    version: "v14",
    title: "What's New in PeadsCal",
    points: [
      "Reorganised: every tool now lives in its own hub — Drugs & Doses, Ventilation & ABG, Scores, Study & Learning, Patient Safety — nothing mixed, at most 2 taps away.",
      "Assistant v2: answers from ALL app data (drugs, infusions, lesion pathways, lab ranges), a floating Assistant button on every main screen, and a gap list that saves unanswered questions for verify-and-add.",
      "New Study & Learning hub (illustrated ASD / VSD / TOF topics, flashcards, practice MCQs) and a Patient Safety hub — JCI IPSG 8th edition, 5 goals, plus falls prevention (AOP.02.00).",
      "Fluid Balance improved: NG aspirate output, live urine mL/kg/hr, edit any entry, shareable shift summary. Vial Photo Check reads labels more reliably.",
      "The whole app is now in English; keyboard types are fixed throughout (text fields open the normal keyboard).",
    ],
  },
  {
    version: "v13",
    title: "What's New in PeadsCal",
    points: [
      "NEW — PeadsCal Assistant (Tools): grounded AI chat + Dose Verify, an AI explanation on Lab Scan results and AI tidying in STICH Handover — answers only from the app's verified data.",
      "New tools: Patient Dose Chart, Syringe Timer, Vent Starter Card, Brighton PEWS and Quiz Mode — all built on the app's own data, all working offline.",
      "Vial Photo Check: a photo of the vial label reads the name + concentration and compares it with the formulary — you confirm before anything is accepted.",
      "Data Backup in Settings: patient profiles + lab history in one export/import file, plus My Notes and a Ward Handover Summary.",
      "A daily Roz ka Pearl on Home, Share on every drug page, your own Gemini key option — and in-app app updates. Everything is still completely free.",
    ],
  },
  {
    version: "v10",
    title: "What's New in PeadsCal",
    points: [
      "NEW — Lab Scan: photograph or PDF-scan any lab report, check every value, and get age-band flags with interpretation (newborn to adult).",
      "Lab history with trends, plus derived calculations — corrected calcium & sodium, osmolar gap, A–a gradient, eGFR.",
      "X-Ray and ECG guided checks — structured support for your own reading.",
      "Scans queue offline and send when you reconnect; your lab's own ranges are in Lab settings.",
      "Design polish across Home, Tools and calculators.",
    ],
  },
];

/** The entry the Home card should show (latest release). */
export const CURRENT_WHATS_NEW: WhatsNewEntry | undefined = WHATS_NEW[0];
