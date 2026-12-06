/**
 * Lab Scan — UI strings in English and Roman Urdu.
 *
 * Scope: the tool's own UI labels only (buttons, headings, flags, confirm /
 * result labels). Analyte names, clinical notes, formulas and references
 * stay in English — they are clinical text, and mistranslating them would
 * be a safety risk. Roman Urdu is used because the app renders no Urdu
 * script anywhere else and the user works in Roman Urdu.
 */
import { LabLang } from "@/lib/labStore";

export type LabStringKey =
  | "toolTitle" | "toolIntro" | "ageBand" | "scanAny" | "scanAnySub" | "readingPhoto"
  | "photoScanNote" | "baselinePanels" | "icuPanels" | "overallPanels" | "imaging"
  | "xrayTitle" | "xraySub" | "ecgTitle" | "ecgSub" | "history" | "calculations"
  | "settings" | "allPanels" | "editValues" | "photoScan" | "reading" | "typeBelow"
  | "safetyTitle" | "safetyText" | "confirmTick" | "showResults" | "valuesWord"
  | "reference" | "refPending" | "customRange" | "defaultWord" | "resultsWord"
  | "flaggedOutside" | "interpretation" | "noPatternNotes" | "decisionSupportTitle"
  | "decisionSupportText" | "newScan" | "shareSummary" | "summaryCopied"
  | "previousWord" | "trendWord" | "relatedWord" | "savedToHistory"
  | "patientLabel" | "patientLabelPlaceholder" | "attachPhoto" | "buildSummary"
  | "supportSummary" | "needsReview" | "readingSupportOnly" | "retake" | "useAnyway"
  | "photoQualityTitle" | "voiceUnsupported" | "listening" | "historyEmpty"
  | "deleteEntry" | "clearAll" | "noHistoryYet" | "calcTitle" | "calcIntro"
  | "settingsTitle" | "settingsIntro" | "resetDefault" | "save" | "saved"
  | "ecgDisclaimerTitle" | "ecgDisclaimer" | "gridOverlay" | "observedSummary"
  | "flagLow" | "flagNormal" | "flagHigh" | "flagCritLow" | "flagCritHigh" | "flagNoRef"
  | "derivedCalcs" | "historyTitle" | "entriesWord"
  | "redactTitle" | "redactHint" | "redactReminder" | "redactSend" | "redactClear"
  | "redactUndo" | "cancelWord" | "privacyNote" | "quotaMsg" | "redactError"
  | "pdfTitle" | "pdfNote" | "pdfSend" | "pendingTitle" | "sendNow" | "sendingWord"
  | "queuedOfflineMsg" | "conflictText" | "printSheet" | "printUnavailable"
  | "uncertainCheck" | "uncertainCountWord" | "uncertainNote"
  | "reminderTitle" | "reminderNote" | "reminderSetFor" | "remindersTitle"
  | "dueWord" | "doneWord" | "listenResult" | "stopReading"
  | "drugHintTitle" | "unitNote" | "panelNotesTitle" | "panelNotesIntro"
  | "notePlaceholder" | "clearNote"
  | "compareTitle" | "compareHint" | "compareView" | "combinedAg";

const EN: Record<LabStringKey, string> = {
  toolTitle: "Lab Scan — report reader",
  toolIntro:
    "Photograph a lab report (or type the values), check every value, then see flags and interpretation for the patient's age band. Ranges are cited per panel — anything without a verified reference is marked, never guessed.",
  ageBand: "Patient age band",
  scanAny: "Scan any report — auto-detect",
  scanAnySub: "Camera or gallery · the app works out which report it is",
  readingPhoto: "Reading photo…",
  photoScanNote: "Photo scan",
  baselinePanels: "BASELINE PANELS",
  icuPanels: "ICU PANELS",
  overallPanels: "OVERALL HOSPITAL PANELS",
  imaging: "IMAGING",
  xrayTitle: "X-Ray — guided check",
  xraySub: "Attach the film photo · structured checklist · support summary",
  ecgTitle: "ECG — guided check",
  ecgSub: "Attach the tracing · measure step-by-step · your own observations",
  history: "History",
  calculations: "Calculations",
  settings: "Lab settings",
  allPanels: "All panels",
  editValues: "Edit values",
  photoScan: "Photo scan",
  reading: "Reading…",
  typeBelow: "Type values below",
  safetyTitle: "Safety step — check before results",
  safetyText:
    "Whether the photo read them or you typed them, compare EVERY value with the printed report and correct any mistake. Results are only shown after you confirm.",
  confirmTick: "I have checked every value against the original report",
  showResults: "Show results",
  valuesWord: "values",
  reference: "Reference",
  refPending: "Reference verification pending — this value is shown but not flagged.",
  customRange: "Custom lab range",
  defaultWord: "Default",
  resultsWord: "results",
  flaggedOutside: "flagged values outside the reference range",
  interpretation: "Interpretation",
  noPatternNotes: "No pattern notes for this panel — read the flags above with the clinical picture.",
  decisionSupportTitle: "Decision support only",
  decisionSupportText:
    "Flags come from published reference ranges and the values you confirmed. They do not replace clinical judgement, senior review, or your own laboratory's ranges.",
  newScan: "New scan",
  shareSummary: "Share handover summary",
  summaryCopied: "Summary copied — paste it anywhere (WhatsApp, notes).",
  previousWord: "Previous",
  trendWord: "Recent trend",
  relatedWord: "Related in PeadsCal",
  savedToHistory: "Saved to this device's history",
  patientLabel: "Patient label (optional — e.g. bed / initials)",
  patientLabelPlaceholder: "e.g. Bed 4",
  attachPhoto: "Attach photo",
  buildSummary: "Build support summary",
  supportSummary: "Support summary",
  needsReview: "Needs prompt clinical review",
  readingSupportOnly: "Reading support only",
  retake: "Retake photo",
  useAnyway: "Use anyway",
  photoQualityTitle: "Photo quality",
  voiceUnsupported: "Voice entry is not supported in this browser.",
  listening: "Listening… speak the number",
  historyEmpty: "No saved results yet. Confirmed results are stored on this device only.",
  deleteEntry: "Delete",
  clearAll: "Clear all history",
  noHistoryYet: "Nothing saved yet",
  calcTitle: "Derived calculations",
  calcIntro:
    "Standard published formulas, computed live from the values you enter (fields are pre-filled from your latest confirmed results where available). Formulas and sources are shown with each result.",
  settingsTitle: "Lab range settings",
  settingsIntro:
    "Override any analyte's range for your own laboratory, per age band. Custom ranges are stored on this device only, are marked “Custom lab range” on results, and the published default always stays visible.",
  resetDefault: "Reset to default",
  save: "Save",
  saved: "Saved",
  ecgDisclaimerTitle: "Guided observation — not a diagnosis",
  ecgDisclaimer:
    "This helper structures YOUR OWN reading of the tracing (rate, rhythm checks, intervals). It does not detect or diagnose any rhythm. Final interpretation is always the treating clinician's.",
  gridOverlay: "Grid overlay (reference only — not calibrated)",
  observedSummary: "Your observed summary",
  flagLow: "Low",
  flagNormal: "Normal",
  flagHigh: "High",
  flagCritLow: "CRITICAL LOW",
  flagCritHigh: "CRITICAL HIGH",
  flagNoRef: "NO REF",
  derivedCalcs: "Derived values",
  historyTitle: "Saved results — this device",
  entriesWord: "entries",
  redactTitle: "Hide patient identity",
  redactHint:
    "Drag on the photo to draw a black box over the patient's name, MR number and the report header. Drag inside a box to move it. Only the blacked-out photo is sent — the original never leaves this device.",
  redactReminder: "Hide the patient's name and MR number before sending — the photo is not saved anywhere.",
  redactSend: "Hide & scan",
  redactClear: "Clear boxes",
  redactUndo: "Undo box",
  cancelWord: "Cancel",
  privacyNote:
    "Privacy: the photo is used only to read the values. It is not stored anywhere — results and history stay only on this device.",
  quotaMsg: "Today's free scan limit is finished — type the values by hand to continue.",
  redactError: "The photo could not be prepared. Try again, or cancel and type the values.",
  pdfTitle: "PDF report — read this first",
  pdfNote:
    "A PDF cannot be blacked out inside the app, so it is sent exactly as it is — the patient's name and MR number go with it if they are printed on the report. Only send a PDF you are comfortable sending to the scan service. If you are not, cancel and photograph the pages instead — the photo flow lets you hide the identity first. The PDF is processed in memory only and is not stored.",
  pdfSend: "Send PDF",
  pendingTitle: "Pending scans",
  sendNow: "Send now",
  sendingWord: "Sending…",
  queuedOfflineMsg:
    "No connection — this scan is saved under Pending scans on this device only. It sends automatically when you are back online, or tap Send now there. Manual entry below works fully meanwhile.",
  conflictText:
    "The photos gave DIFFERENT values for the highlighted tests. Nothing was chosen for you — tap the value that matches the printed report (or type it) before confirming.",
  printSheet: "Print sheet",
  printUnavailable: "Printing runs in the web version of the app.",
  uncertainCheck: "check karein — hard to read",
  uncertainCountWord: "uncertain value(s) — report se lazmi milayein",
  uncertainNote:
    "Marked values were read from a blurry, shadowed or partly cut-off part of the photo. This flag is the reading model's OWN certainty — a prompt to double-check those values first, not a guarantee that the unmarked ones are right.",
  reminderTitle: "Repeat lab reminder",
  reminderNote:
    "Best-effort only: the reminder appears in this app (and as a browser notification if you allow it) while the app can run. It is NOT a phone alarm — if the app is closed, it will be waiting here as DUE when you return.",
  reminderSetFor: "Reminder set for",
  remindersTitle: "Recheck reminders",
  dueWord: "DUE — repeat lab",
  doneWord: "Done",
  listenResult: "Listen to result",
  stopReading: "Stop reading",
  drugHintTitle: "Medicines that can contribute — drug chart check karein",
  unitNote: "Unit note",
  panelNotesTitle: "Unit note per panel",
  panelNotesIntro:
    "Your own unit's note for a panel — e.g. a local escalation rule. It is shown under the panel title on the panel and results screens. Stored on this device only.",
  notePlaceholder: "e.g. Hamari lab me PCT > 2 par consultant ko call",
  clearNote: "Clear note",
  compareTitle: "Compare 2 reports",
  compareHint: "Pick any 2 saved results to see them side-by-side.",
  compareView: "View side-by-side",
  combinedAg: "Combined anion gap (both reports together)",
};

const UR: Record<LabStringKey, string> = {
  toolTitle: "Lab Scan — report reader",
  toolIntro:
    "Lab report ki photo lein (ya values type karein), har value check karein, phir mareez ki age band ke hisab se flags aur interpretation dekhein. Har panel ke ranges reference ke sath diye gaye hain — jis ki tasdeeq na ho wo mark hota he, andaza nahi lagaya jata.",
  ageBand: "Mareez ki age band",
  scanAny: "Koi bhi report scan karein — auto-detect",
  scanAnySub: "Camera ya gallery · app khud pehchan lega ke ye konsi report he",
  readingPhoto: "Photo parha ja raha he…",
  photoScanNote: "Photo scan",
  baselinePanels: "BASELINE PANELS",
  icuPanels: "ICU PANELS",
  overallPanels: "OVERALL HOSPITAL PANELS",
  imaging: "IMAGING",
  xrayTitle: "X-Ray — guided check",
  xraySub: "Film ki photo lagayein · checklist · support summary",
  ecgTitle: "ECG — guided check",
  ecgSub: "Tracing ki photo lagayein · step-by-step naap · aap ki apni observations",
  history: "History",
  calculations: "Calculations",
  settings: "Lab settings",
  allPanels: "Sare panels",
  editValues: "Values edit karein",
  photoScan: "Photo scan",
  reading: "Parha ja raha he…",
  typeBelow: "Neeche values type karein",
  safetyTitle: "Safety step — result se pehle check karein",
  safetyText:
    "Photo ne parhi hon ya aap ne type ki hon, HAR value ko printed report se mila kar dekhein aur ghalti ho to theek karein. Result sirf confirm karne ke baad dikhega.",
  confirmTick: "Me ne har value original report se check kar li he",
  showResults: "Result dikhayein",
  valuesWord: "values",
  reference: "Reference",
  refPending: "Reference ki tasdeeq baqi he — ye value dikhayi gayi he lekin flag nahi ki gayi.",
  customRange: "Custom lab range",
  defaultWord: "Default",
  resultsWord: "results",
  flaggedOutside: "values reference range se bahir flag huin",
  interpretation: "Interpretation",
  noPatternNotes: "Is panel ke liye pattern notes nahi hain — upar wale flags ko clinical picture ke sath parhein.",
  decisionSupportTitle: "Sirf decision support",
  decisionSupportText:
    "Flags published reference ranges aur aap ki confirm ki hui values se bante hain. Ye clinical judgement, senior review ya aap ki apni lab ki ranges ka badal nahi hain.",
  newScan: "Naya scan",
  shareSummary: "Handover summary share karein",
  summaryCopied: "Summary copy ho gayi — kahin bhi paste kar dein (WhatsApp, notes).",
  previousWord: "Pichli",
  trendWord: "Haaliya trend",
  relatedWord: "PeadsCal me mutaliqa",
  savedToHistory: "Is device ki history me save ho gaya",
  patientLabel: "Patient label (ikhtiyari — masalan bed / initials)",
  patientLabelPlaceholder: "masalan Bed 4",
  attachPhoto: "Photo lagayein",
  buildSummary: "Support summary banayein",
  supportSummary: "Support summary",
  needsReview: "Fauran clinical review zaroori he",
  readingSupportOnly: "Sirf reading support",
  retake: "Photo dobara lein",
  useAnyway: "Phir bhi istemal karein",
  photoQualityTitle: "Photo quality",
  voiceUnsupported: "Is browser me voice entry support nahi he.",
  listening: "Sun raha hun… number bolein",
  historyEmpty: "Abhi koi saved result nahi. Confirm kiye gaye results sirf isi device par save hote hain.",
  deleteEntry: "Delete",
  clearAll: "Sari history saaf karein",
  noHistoryYet: "Abhi kuch save nahi hua",
  calcTitle: "Derived calculations",
  calcIntro:
    "Standard published formulas — aap ki dalti hui values se live calculate hote hain (kuch fields aap ke aakhri confirm kiye gaye results se pehle se bhare mil sakte hain). Har result ke sath formula aur source likha he.",
  settingsTitle: "Lab range settings",
  settingsIntro:
    "Apni lab ke liye kisi bhi analyte ki range age band ke hisab se badlein. Custom ranges sirf isi device par save hoti hain, results par “Custom lab range” mark hota he, aur published default hamesha nazar ata he.",
  resetDefault: "Default par wapas",
  save: "Save",
  saved: "Save ho gaya",
  ecgDisclaimerTitle: "Guided observation — diagnosis nahi",
  ecgDisclaimer:
    "Ye helper AAP KI apni reading ko tartib deta he (rate, rhythm checks, intervals). Ye koi rhythm detect ya diagnose NAHI karta. Aakhri interpretation hamesha treating clinician ki hoti he.",
  gridOverlay: "Grid overlay (sirf reference — calibrated nahi)",
  observedSummary: "Aap ki observed summary",
  flagLow: "Kam",
  flagNormal: "Normal",
  flagHigh: "Zyada",
  flagCritLow: "CRITICAL KAM",
  flagCritHigh: "CRITICAL ZYADA",
  flagNoRef: "NO REF",
  derivedCalcs: "Derived values",
  historyTitle: "Saved results — ye device",
  entriesWord: "entries",
  redactTitle: "Mareez ki shanakht chhupayein",
  redactHint:
    "Photo par drag karke mareez ke naam, MR number aur report ke header par kala box banayein. Box ko hilane ke liye us ke andar drag karein. Sirf ye chhupayi hui photo bheji jayegi — asal photo is device se bahar nahi jati.",
  redactReminder: "Send karne se pehle mareez ka naam aur MR number lazmi chhupayein — photo kahin save nahi hoti.",
  redactSend: "Chhupa kar scan karein",
  redactClear: "Box saaf karein",
  redactUndo: "Aakhri box hatayein",
  cancelWord: "Cancel",
  privacyNote:
    "Privacy: photo sirf values parhne ke liye istemal hoti he. Ye kahin save nahi hoti — results aur history sirf isi device par rehte hain.",
  quotaMsg: "Aaj ki free scan limit khatam ho gayi he — values hath se likh kar aage barhein.",
  redactError: "Photo tayyar nahi ho saki. Dobara koshish karein, ya cancel karke values type kar lein.",
  pdfTitle: "PDF report — pehle ye parhein",
  pdfNote:
    "PDF ko app ke andar kala nahi kiya ja sakta, is liye ye bilkul waisi hi bheji jayegi jesi he — agar report par mareez ka naam aur MR number likha he to wo bhi sath jayega. Sirf wo PDF bhejein jise scan service ko bhejne me aap mutma'in hon. Warna cancel karke pages ki photo lein — photo wale tareeqe me pehle shanakht chhupayi ja sakti he. PDF sirf memory me process hoti he, kahin save nahi hoti.",
  pdfSend: "PDF bhejein",
  pendingTitle: "Pending scans",
  sendNow: "Abhi bhejein",
  sendingWord: "Bheja ja raha he…",
  queuedOfflineMsg:
    "Connection nahi he — ye scan sirf isi device par Pending scans me save ho gaya he. Online hote hi khud chala jayega, ya wahan Send now dabayein. Tab tak neeche manual entry pura kaam karegi.",
  conflictText:
    "Photos ne highlighted tests ki DIFFERENT values di hain. Aap ke liye kuch choose nahi kiya gaya — jo value printed report par he use tap karein (ya type karein), phir confirm karein.",
  printSheet: "Sheet print karein",
  printUnavailable: "Printing app ke web version me chalti he.",
  uncertainCheck: "check karein — parhna mushkil tha",
  uncertainCountWord: "ghair-yaqeeni value(s) — report se lazmi milayein",
  uncertainNote:
    "Nishan wali values photo ke dhundle, saaye wale ya kate hue hisse se parhi gayin. Ye nishan parhne wale model ka APNA andaza he — in values ko pehle double-check karne ki hidayat he, baqi values ke theek hone ki guarantee nahi.",
  reminderTitle: "Repeat lab reminder",
  reminderNote:
    "Ye sirf best-effort he: reminder isi app me dikhega (aur agar ijazat dein to browser notification bhi) jab tak app chal sake. Ye phone alarm NAHI he — app band ho to wapas ane par ye yahan DUE para milega.",
  reminderSetFor: "Reminder lag gaya:",
  remindersTitle: "Recheck reminders",
  dueWord: "WAQT HO GAYA — lab repeat karein",
  doneWord: "Ho gaya",
  listenResult: "Result sunein",
  stopReading: "Sunna band karein",
  drugHintTitle: "Dawaiyon se taluq mumkin he — drug chart check karein",
  unitNote: "Unit note",
  panelNotesTitle: "Har panel ke liye unit note",
  panelNotesIntro:
    "Kisi panel ke liye aap ki apni unit ka note — masalan local escalation rule. Ye panel aur results screens par panel ke title ke neeche dikhega. Sirf isi device par save hota he.",
  notePlaceholder: "masalan: Hamari lab me PCT > 2 par consultant ko call",
  clearNote: "Note saaf karein",
  compareTitle: "2 reports compare karein",
  compareHint: "Koi se 2 saved results chunein aur aamne-saamne dekhein.",
  compareView: "Aamne-saamne dekhein",
  combinedAg: "Combined anion gap (dono reports mila kar)",
};

const STRINGS: Record<LabLang, Record<LabStringKey, string>> = { en: EN, ur: UR };

export function lt(lang: LabLang, key: LabStringKey): string {
  return STRINGS[lang][key] ?? EN[key];
}
