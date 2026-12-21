/**
 * Lab Scan — UI strings (English only).
 *
 * Scope: the tool's own UI labels only (buttons, headings, flags, confirm /
 * result labels). Analyte names, clinical notes, formulas and references
 * are also in English — they are clinical text. The lab UI is English-only;
 * `lt` keeps its (lang, key) signature for existing callers but ignores the
 * language and always returns the English string.
 */
import { LabLang } from "@/lib/labStore";
import { AI_PHOTO_FEATURES_ENABLED } from "@/constants/features";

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
  | "flagBorderline" | "flagCensored"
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
    "Standard published formulas, computed live from the values you enter. Opened from a result, fields are pre-filled from that result; opened from the Lab Scan home, they start blank. Formulas and sources are shown with each result.",
  settingsTitle: "Lab range settings",
  settingsIntro:
    "Override any analyte's range for your own laboratory, per age band. Custom ranges are stored on this device only and are marked “Custom lab range”; the published default is shown next to the custom range on the results screen and here in settings (the confirm grid, history and compare show the custom range in effect).",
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
  // loop30 (reaudit-loop29-3 §4.1): borderline/censored must not read
  // as NO REF. lt is English-only today, so these match FLAG_LABEL
  // exactly; a future Urdu table translates them here.
  flagBorderline: "Borderline",
  flagCensored: "CENSORED — bound only",
  derivedCalcs: "Derived values",
  historyTitle: "Saved results — this device",
  entriesWord: "entries",
  redactTitle: "Hide patient identity",
  redactHint:
    "Drag on the photo to draw a black box over the patient's name, MR number and the report header. Drag inside a box to move it. Only the blacked-out copy is sent to the scan service (Google Gemini) — the original never leaves this device. If no identifiers are visible at all, tick the attestation below instead and a downscaled copy is sent as-is; sending stays blocked until one of these is done. The app cannot verify your boxes cover every identifier — check the whole photo. Tapping Hide & scan is your decision to send that copy over the internet to the app server (Netlify) and then to Google Gemini; the app server does not store it. Google handles it under its own terms for the tier of the key in use: on an unpaid/free Gemini tier Google says submitted content may be used to improve its products, may be read by human reviewers, and sensitive, confidential or personal information should not be submitted. If that is not acceptable for this report, cancel and type the values by hand — manual entry sends nothing.",
  redactReminder: "Hide the patient's name and MR number before sending — the blacked-out copy goes to the scan service (Google Gemini); if you are offline it is saved on this device under Pending scans until you send it.",
  redactSend: "Hide & scan",
  redactClear: "Clear boxes",
  redactUndo: "Undo box",
  cancelWord: "Cancel",
  privacyNote:
    "Privacy: the blacked-out (or attested identifier-free) photo copy is sent to the scan service (Google Gemini) only to read the values; the original is never uploaded. If a scan is queued offline, that copy is stored on this device under Pending scans until you send or delete it. Results and history are stored on this device; they leave it only if you share/print/back them up yourself. Google handles it under its own terms for the tier of the key in use: on an unpaid/free Gemini tier Google says submitted content may be used to improve its products, may be read by human reviewers, and sensitive, confidential or personal information should not be submitted. Typing values by hand sends nothing. Voice entry (mic) uses your browser's speech recognition — in Chrome the audio is sent to Google's speech service to transcribe it; only speak the number, never a patient name.",
  quotaMsg: "The scan limit for the key in use is finished (the shared limit, or your own Gemini key's limit if you added one in Lab settings) — type the values by hand to continue.",
  redactError: "The photo could not be prepared. Try again, or cancel and type the values.",
  pdfTitle: "PDF report — read this first",
  pdfNote:
    "A PDF cannot be blacked out inside the app, so it is sent exactly as it is to the scan service (Google Gemini) — the patient's name and MR number go with it if they are printed on the report. Only send a PDF you are comfortable sending to Google Gemini. If you are not, cancel and photograph the pages instead — the photo flow lets you hide the identity first. The app's scan service processes the PDF in memory and does not store it, but Google Gemini processes it under Google's own terms — this app cannot promise Google-side retention or deletion. Google handles it under its own terms for the tier of the key in use: on an unpaid/free Gemini tier Google says submitted content may be used to improve its products, may be read by human reviewers, and sensitive, confidential or personal information should not be submitted. A report PDF with identifiers on it is exactly what that warning is about. If you are offline, the PDF is saved on THIS device under Pending scans (as-is, identifiers included) until you send or delete it.",
  pdfSend: "Send PDF",
  pendingTitle: "Pending scans",
  sendNow: "Send now",
  sendingWord: "Sending…",
  queuedOfflineMsg:
    "No connection — this scan is saved under Pending scans on this device only. It does NOT send automatically: tap Send now there when you are back online and ready for that patient. Manual entry below works fully meanwhile.",
  conflictText:
    "The photos gave DIFFERENT values for the highlighted tests. Nothing was chosen for you — tap the value that matches the printed report (or type it) before confirming.",
  printSheet: "Print sheet",
  printUnavailable: "Printing runs in the web version of the app.",
  uncertainCheck: "Check this — hard to read",
  uncertainCountWord: "uncertain value(s) — always compare against the report",
  uncertainNote:
    "Marked values were read from a blurry, shadowed or partly cut-off part of the photo. This flag is the reading model's OWN certainty — a prompt to double-check those values first, not a guarantee that the unmarked ones are right.",
  reminderTitle: "Repeat lab reminder",
  reminderNote:
    "Best-effort only: the reminder appears in this app (and as a browser notification if you allow it) while the app can run. The notification is generic — no patient label or result detail is shown on the lock screen. It is NOT a phone alarm — if the app is closed, it will be waiting here as DUE when you return.",
  reminderSetFor: "Reminder set for",
  remindersTitle: "Recheck reminders",
  dueWord: "DUE — repeat lab",
  doneWord: "Done",
  listenResult: "Listen to result",
  stopReading: "Stop reading",
  drugHintTitle: "Medicines that can contribute — check the drug chart",
  unitNote: "Unit note",
  panelNotesTitle: "Unit note per panel",
  panelNotesIntro:
    "Your own unit's note for a panel — e.g. a local escalation rule. It is shown under the panel title on the value-entry and results screens. Stored on this device only.",
  notePlaceholder: "e.g. In our lab, call the consultant when PCT > 2",
  clearNote: "Clear note",
  compareTitle: "Compare 2 reports",
  compareHint: "Pick any 2 saved results to see them side-by-side.",
  compareView: "View side-by-side",
  combinedAg: "Combined anion gap (both reports together)",
};

const MANUAL_ONLY: Partial<Record<LabStringKey, string>> = {
  toolTitle: "Lab Ranges — manual values",
  toolIntro:
    "Type the values from the report, check every value, then see flags and interpretation for the patient's age band. Ranges are cited per panel — anything without a verified reference is marked, never guessed. Values you type are not sent anywhere.",
  safetyText:
    "Compare EVERY value you typed with the printed report and correct any mistake. Results are only shown after you confirm.",
  newScan: "New report",
  calcIntro:
    "Standard published formulas, computed live from the values you enter. Opened from a result, fields are pre-filled from that result; opened from the Lab Ranges home, they start blank. Formulas and sources are shown with each result.",
  privacyNote:
    "Privacy: values you type, results and history are stored on this device only; they leave it only if you share, print or back them up yourself. This version has no report-photo scanning and no voice entry, so no lab photo or audio is sent anywhere.",
};

export function lt(_lang: LabLang, key: LabStringKey): string {
  if (!AI_PHOTO_FEATURES_ENABLED && typeof key === "string" && Object.prototype.hasOwnProperty.call(MANUAL_ONLY, key)) {
    return MANUAL_ONLY[key] as string;
  }
  void _lang; // English only — the language argument is kept for caller compatibility
  // loop31 (reaudit-loop30-3 §4.2): a junk key must never return
  // undefined or an inherited Object.prototype member ("__proto__",
  // "constructor", "toString") into the UI — unknown keys read "".
  // All real call sites pass literal LabStringKeys (unchanged).
  return typeof key === "string" &&
    Object.prototype.hasOwnProperty.call(EN, key)
    ? EN[key]
    : "";
}
