/**
 * What's New — one entry per app/service-worker release.
 *
 * When a release ships, add its entry at the TOP of this list with the new
 * version key. The Home card (components/WhatsNewCard.tsx) shows the top
 * entry once per version: the seen version is persisted on-device and the
 * card stays dismissed until the version key changes. Keep points short —
 * five lines maximum, plain words. English only (v14 UI rule).
 *
 * Counts in an entry are FROZEN literals for that release (loop 3D):
 * deriving them from current data would let future additions silently
 * rewrite what an old version shipped. Live counts elsewhere (Study
 * hub, Tools) stay derived from the data itself.
 */
export interface WhatsNewEntry {
  /** version key — must match the release (service-worker cache name suffix) */
  version: string;
  title: string;
  points: string[];
}

export const WHATS_NEW: WhatsNewEntry[] = [
  {
    version: "v24",
    title: "Privacy and Terms, corrected in the app",
    points: [
      "The Privacy Policy and Terms inside the app now match the public pages (last updated 2 January 2027).",
      "They now say plainly that the full app and dosing data are inside the Android app, so it opens and calculates without internet after install; internet is only for optional account sync, validated data-only updates and external links.",
      "No dose or clinical content changed in this update. Always still confirm on the drug page before giving anything.",
    ],
  },
  {
    version: "v23",
    title: "Specialist references, checked lab ranges",
    points: [
      "Fluticasone (swallowed, for eosinophilic oesophagitis) and ofloxacin eye drops for corneal ulcer are now shown as reference-only rows with their caveats; they are not calculated.",
      "Lab ranges were re-checked against named sources: PTH, transferrin saturation and AFP now flag only where a verified paediatric interval exists, and figures without a source were removed.",
      "The full app and dosing data stay inside the Android app, so it opens and calculates without internet after install.",
    ],
  },
  {
    version: "v22",
    title: "Full app, works offline",
    points: [
      "The Android app now contains the full app and dosing data, so it opens and calculates without internet after install.",
      "Internet is used only for optional account sync and validated data-only updates; app updates still come through Google Play.",
      "Your saved patient, favourites and settings stay on the same app account and carry over the update.",
    ],
  },
  {
    version: "v19",
    title: "Cleaner infusions, exact lab age",
    points: [
      "Infusion draw-up volume now always shows from the stock vial strength — the vial check tick and custom strength field are removed.",
      "Lab Ranges can use the exact age (days, months or years) where the reference gives exact sub-age ranges; without an exact age the age-band label stays visible.",
      "Cardiac and study cards were rewritten in the app's own words, and figures that could not be verified were removed with a senior/unit-protocol confirm note.",
      "Drug search corrected (Kinz now matches nalbuphine only) and a duplicate drug entry removed.",
    ],
  },
  {
    version: "v18",
    title: "Safety and accuracy round",
    points: [
      "Dose rows were audited against their references: wrong figures were corrected or removed, maximum-dose limits included, and rows that could not be verified are reference-only with a warning, not calculated. Always still confirm on the drug page before giving anything.",
      "Lab values are typed by hand in this version, with ranges by age band and a confirm step before results. No lab photo or audio is sent anywhere.",
      "Account deletion is available in the app and on the web, and the Privacy Policy and Terms describe this version plainly.",
      "New bottom tab bar (Home, Drugs, Infusions, Tools, Emergency), the patient weight and age stay visible on dose pages, and the app now opens in dark mode on first launch — the sun/moon button changes it any time. The Assistant is on Home and in Tools.",
    ],
  },
  {
    version: "v16",
    title: "Accuracy rebuild",
    points: [
      "Full accuracy audit and rebuild: drug, infusion, emergency, lab and study data were re-checked against their references and corrected where they were wrong. Always still confirm on the drug page before giving anything.",
      "Dose Verify is stricter: a per-day dose can no longer be mistaken for a single dose, and each labelled range (route and indication) is judged separately.",
      "Assistant now answers only from the app\u2019s own data, shown exactly as stored, with its reference \u2014 AI-generated answers are turned off, questions are not sent anywhere, and it runs on the device. Dose Verify is calculated on the device.",
      "Privacy Policy rewritten to describe in detail what the AI features, Lab Scan, vial photo, account sign-in and signed-in cloud sync send, store and where — including the X-Ray/ECG session photos, the offline scan queue, attested identifier-free lab photos, the server IP rate-limit counters, and what share/export sends when you tap it. Your own Gemini key runs Lab Scan and Vial Photo Check. Drug and infusion counts shown in the app are now counted from the data itself.",
    ],
  },
  {
    version: "v15",
    title: "Simulators, Emergency & fixes",
    points: [
      "Ventilator Simulator rebuilt as a full Hamilton C3-style machine: every parameter (including real pressure support), real chest X-ray films (4 of 5 cases; the post-op case is a labelled schematic), and waveforms that sweep like a real monitor.",
      "Cardiac Simulator: a full ICU scene with all five post-op scenarios — each with its own blood gas that responds to your actions — and a more realistic patient in both simulators.",
      "New Rhythm Library: heart rhythms with accurate strips and recognition points, from normal sinus rhythm to complete heart block and torsades.",
      "Study topics now show real anatomical heart diagrams for most lesions — open-licence images, credited in the Study hub — plus a realistic normal-heart reference.",
      "Emergency section corrected to current PALS (2025): atropine, dextrose and naloxone dosing fixed, new anaphylaxis card and septic-shock pathway. Assistant answers are no longer cut off mid-sentence.",
    ],
  },
  {
    version: "v14",
    title: "What's New in PeadsCal",
    points: [
      "Reorganised: every tool now lives in its own hub — Drugs & Doses, Ventilation & ABG, Scores, Study & Learning, Patient Safety — nothing mixed, at most 2 taps away.",
      "Assistant v2: answers from app data (drugs, infusions, lesion pathways, lab ranges), a floating Assistant button on every main screen, and a gap list that saves unanswered questions for verify-and-add.",
      "New Study & Learning hub: 44 topics, 29 of them illustrated (18 cardiac lesions, JCI safety + chapters, 9 clinical systems), flashcards, practice MCQs and Exam Mode — plus a Patient Safety hub (JCI IPSG 8th edition, 5 goals, falls under AOP.02.00) with tracer checklists.",
      "Two simulators: a Ventilator Simulator with a Hamilton C3-style screen and a Post-Op Cardiac Simulator. Toxicology rebuilt — antidotes with every dose referenced.",
      "Fluid Balance improved: NG aspirate output, live urine mL/kg/hr, edit any entry, shareable shift summary. Vial Photo Check reads labels more reliably. The app screens are now in English, with keyboard types fixed throughout.",
    ],
  },
  {
    version: "v13",
    title: "What's New in PeadsCal",
    points: [
      "NEW — PeadsCal Assistant (Tools): grounded AI chat + Dose Verify, an AI explanation on Lab Scan results and AI tidying in STICH Handover — answers only from the app's own data.",
      "New tools: Patient Dose Chart, Syringe Timer, Vent Starter Card, Brighton PEWS and Quiz Mode — all built on the app's own data, all working offline.",
      "Vial Photo Check: a photo of the vial label reads the name + concentration and compares it with the formulary — you confirm before anything is accepted.",
      "Data Backup in Settings: patient profiles + lab history in one export/import file, plus My Notes and a Ward Handover Summary.",
      "A Daily Pearl on Home, Share on every drug page, your own Gemini key option — and in-app app updates. Everything is still completely free.",
    ],
  },
  {
    version: "v10",
    title: "What's New in PeadsCal",
    points: [
      "NEW — Lab Scan: photograph or PDF-scan any lab report, check every value, and get age-band flags with interpretation (newborn to adult).",
      "Lab history with trends, plus derived calculations — corrected calcium & sodium, osmolar gap, A–a gradient, eGFR.",
      "X-Ray and ECG guided checks — structured support for your own reading.",
      "Scans queue offline on this device and send only when you tap Send now after reconnecting; your lab's own ranges are in Lab settings.",
      "Design polish across Home, Tools and calculators.",
    ],
  },
];

/** The entry the Home card should show (latest release). */
export const CURRENT_WHATS_NEW: WhatsNewEntry | undefined = WHATS_NEW[0];
