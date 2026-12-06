/**
 * What's New — one entry per app/service-worker release.
 *
 * When a release ships, add its entry at the TOP of this list with the new
 * version key. The Home card (components/WhatsNewCard.tsx) shows the top
 * entry once per version: the seen version is persisted on-device and the
 * card stays dismissed until the version key changes. Keep points short —
 * five lines maximum, plain words.
 */
export interface WhatsNewEntry {
  /** version key — must match the release (service-worker cache name suffix) */
  version: string;
  title: string;
  titleUr: string;
  points: string[];
  pointsUr: string[];
}

export const WHATS_NEW: WhatsNewEntry[] = [
  {
    version: "v10",
    title: "What's New in PeadsCal",
    titleUr: "PeadsCal me naya kya he",
    points: [
      "NEW — Lab Scan: photograph or PDF-scan any lab report, check every value, and get age-band flags with interpretation (newborn to adult).",
      "Lab history with trends, plus derived calculations — corrected calcium & sodium, osmolar gap, A–a gradient, eGFR.",
      "X-Ray and ECG guided checks — structured support for your own reading.",
      "Scans queue offline and send when you reconnect; your lab's own ranges and a Roman Urdu toggle are in Lab settings.",
      "Design polish across Home, Tools and calculators.",
    ],
    pointsUr: [
      "NAYA — Lab Scan: kisi bhi lab report ki photo ya PDF scan karein, har value check karein, age band ke hisab se flags aur interpretation payein (newborn se adult tak).",
      "Lab history trends ke sath, aur derived calculations — corrected calcium aur sodium, osmolar gap, A–a gradient, eGFR.",
      "X-Ray aur ECG guided checks — aap ki apni reading ke liye structured support.",
      "Offline hon to scans queue ho jate hain aur reconnect par khud chale jate hain; apni lab ki ranges aur Roman Urdu toggle Lab settings me he.",
      "Home, Tools aur calculators me design polish.",
    ],
  },
];

/** The entry the Home card should show (latest release). */
export const CURRENT_WHATS_NEW: WhatsNewEntry | undefined = WHATS_NEW[0];
