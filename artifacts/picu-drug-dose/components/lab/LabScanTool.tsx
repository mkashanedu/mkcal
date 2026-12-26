/**
 * Lab Scan — photo/manual lab-report reader with confirm-before-results.
 *
 * Flow: pick age band → pick a panel (or auto-detect from a photo) →
 * values arrive from the vision function (/.netlify/functions/lab-scan) or
 * are typed / dictated in → the clinician MUST check/correct every value
 * and tick the confirmation box → only then are flags and interpretation
 * shown.
 *
 * Around that core: confirmed results are saved to on-device history with
 * per-analyte deltas and trends against previous results; key critical
 * abnormalities link to the app's own correction tools/drugs; a plain-text
 * handover summary can be shared; analytes with published SI factors can
 * be entered/displayed in either unit system; photos pass a client-side
 * blur/brightness check before upload; the lab can override ranges
 * (settings, marked "Custom lab range"); and the tool's own UI labels
 * are in English only. Manual mode is fully
 * self-contained and works offline.
 *
 * Privacy: before any photo is sent, the clinician must pass a "hide
 * patient identity" step — black-out boxes are burned into a downscaled
 * (≤1600 px) JPEG copy, or the clinician explicitly attests no
 * identifiers are visible (zero boxes alone cannot be sent), and only
 * that copy leaves the device;
 * the original is never uploaded or stored, the patient label is never
 * included in the request, and the server function processes the image
 * in memory only (nothing stored or logged). A report can be scanned as
 * up to 3 photos (extracted once; conflicting readings are ALL shown in
 * the confirm grid, never silently merged) or as a PDF — PDFs cannot be
 * blacked out in-app, so an honest "sent as-is" warning is confirmed
 * first. Scans attempted while offline are queued on-device (hide-
 * identity-step copies only) and are sent only when the clinician taps "Send now"
 * for that scan — never auto-opened over another patient's entry.
 *
 * X-Ray and ECG are guided checklists that summarise the clinician's own
 * observations — they make no automated diagnosis, and say so on screen.
 */
import React, { useEffect, useRef, useState } from "react";
import { Image, Platform, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { AGE_BANDS, AgeBand, Analyte, LAB_CAVEATS, LAB_PANELS, LabPanel, LabSex, RangeSet, formatLabRange, getRange, isSexSpecific, isSubAgeComposite } from "@/constants/labRanges";
import { ANALYTE_ALT_UNITS, conflictPickValue, formatGridDecimal, fromAltUnit, roundBoundOutward, scanAltUnits } from "@/constants/labUnits";
import { cycleUnitValue, effectiveRange, extremeValueWarning, isAmbiguousDotThousands, parseLabInput, plausibilityError } from "@/lib/labParse";
import { Flag, flagCensoredValue, flagLabel, flagValue, interpretGas, panelNotes, qualitativeAlert, qualitativeAttention } from "@/lib/labInterpret";
import { ConfirmRecorder, QueuedSendGate, ScanGate, applyScanCore, conflictChips, droppedReadingsNote, emptyExtractionDetail, loadFailedCaveat, mergeScanMarks, mergeTypedIntoPrefill, preservedUnitSel, pushStashEntry, scanContextsMatch, scanLandingDecision } from "@/lib/labScanCore";
import { computeDeltas, dueReminders, fmtNum, trendSeries, upcomingReminders } from "@/lib/labCalc";
import { lt } from "@/lib/labI18n";
import {
  CustomRanges, LabHistoryEntry, LabLang, PanelNotes, clearHistory, deleteHistoryEntry, getCustomRange,
  loadCustomRangesResult, loadHistoryResult, loadLabLang, loadPanelNotesResult,
  purgeDroppedCustomRanges, purgeDroppedHistory, purgeDroppedPanelNotes, saveCustomRanges,
  saveHistoryEntryChecked, savePanelNotes,
} from "@/lib/labStore";
import { useWeight } from "@/context/WeightContext";
import { AI_PHOTO_FEATURES_ENABLED } from "@/constants/features";
import { drugHints } from "@/lib/labDrugHints";
import {
  ExactAgeUnit, SubAgeRange, ageBandForDays, exactAgeInputParts,
  formatAgeDays, isValidAgeDays, parseExactAge, subAgeRange,
} from "@/lib/labSubAge";
import {
  LabReminder, addReminderChecked, armAllReminders, loadRemindersResult,
  purgeDroppedReminders, removeReminder, requestNotificationPermission,
} from "@/lib/labReminders";
import { buildSpokenSummary, speakText, speechSynthesisSupported, stopSpeaking } from "@/lib/labSpeech";
import { SummaryRow, buildHandoverSummary, openWhatsAppShare, shareSummaryText } from "@/lib/labShare";
import { RelatedLink, relatedLinks } from "@/lib/labRelated";
import { criticalActions } from "@/lib/labActions";
import { buildLabSheetHtml, printLabSheet, PrintRow } from "@/lib/labPrint";
import {
  MAX_RESTORE_HOLDS, QueuedScan, addRestoreFailedHoldChecked,
  browserOffline, enqueueScanChecked, loadQueueResult,
  loadRestoreFailedHolds, purgeDroppedHoldsChecked, purgeDroppedQueue,
  queuedScansSamePayload, removeQueuedScan,
  removeRestoreFailedHold, restoreQueuedScanChecked, saveRestoreFailedHoldsChecked,
  type SaveHoldsResult,
} from "@/lib/labQueue";
import { checkPhotoQuality } from "@/lib/labImageQ";
import { speechSupported, startVoiceEntry } from "@/lib/labVoice";
import { CBox, CCard, CChip, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { OfflineBanner, useOnlineStatus } from "@/components/OfflineBanner";
import { loadUserGeminiKeyResult } from "@/lib/aiClient";
import { EcgHelper } from "@/components/lab/EcgHelper";
import { LabRedact } from "@/components/lab/LabRedact";
import { LabCalcPanel, CalcDraft, CalcSeed } from "@/components/lab/LabCalcPanel";
import { HistoryDraft, LabHistoryView } from "@/components/lab/LabHistoryView";
import { LabSettingsView, SettingsDraft } from "@/components/lab/LabSettingsView";
import { EcgDraft } from "@/components/lab/EcgHelper";

const ACCENT = "#0D9488";
const GAS_PANELS = ["abg", "vbg", "cap-gas"];

// loop28: null-prototype — a junk flag never resolves via Object.prototype.
const FLAG_COLORS: Record<Flag, string> = Object.assign(Object.create(null), {
  "critical-low": "#DC2626",
  "critical-high": "#DC2626",
  "category-high": "#EA580C",
  low: "#2563EB",
  borderline: "#D97706",
  high: "#D97706",
  normal: "#16A34A",
  censored: "#7C3AED",
  none: "#64748B",
});

// ─── web photo picker (camera via capture, or gallery) ───────────────────────
function pickImageFile(
  cb: (dataUrl: string) => void,
  onError?: () => void,
  onCancel?: () => void,
): boolean {
  if (Platform.OS !== "web") return false;
  const g: any = globalThis as any;
  if (!g.document) return false;
  const input = g.document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.capture = "environment";
  input.onchange = () => {
    const file = input.files && input.files[0];
    if (!file) { onCancel?.(); return; }
    const reader = new g.FileReader();
    reader.onload = () => cb(String(reader.result));
    reader.onerror = () => onError?.(); // never silently drop the file (M3)
    reader.readAsDataURL(file);
  };
  if (input.addEventListener) input.addEventListener("cancel", () => onCancel?.());
  input.click();
  return true;
}

/** one extracted value — an array means the photos/pages disagreed */
export type ScanValue = number | string | (number | string)[];

interface ScanResponse {
  values?: Record<string, ScanValue>;
  /** unit exactly as printed, per analyte key — an ARRAY aligned with a
   *  values array when photos/pages printed different units (M11b) */
  units?: Record<string, string | null | (string | null)[]>;
  /** censored inequality per analyte key, or aligned array (M11b) */
  censored?: Record<string, "<" | ">" | "≤" | "≥" | ("<" | ">" | "≤" | "≥" | null)[]>;
  /** analyte name exactly as printed (BUN vs urea identity, H2) */
  printedNames?: Record<string, string | (string | null)[]>;
  /** analyte KEYS ("panelId:analyteId") the model itself read from a
   *  hard-to-read area — its own certainty mark, never set for typed values */
  uncertain?: string[];
  droppedUnknownKeys?: number;
  /** names of server-stripped unknown/other-panel readings (loop10 W4) */
  droppedUnknownKeyNames?: string[];
  /** known analytes dropped as null+uncertain, named (loop10 W4) */
  droppedReadingKeys?: string[];
  droppedReadingCount?: number;
  detectedPanel?: string;
  error?: string;
  code?: string;
}

/** what is sent to the scan function: 1–3 photos of one report, or one PDF */
export type ScanPayload = { images: string[] } | { pdf: string };

const QUOTA_CODE = "QUOTA_EXHAUSTED";
function quotaError(): Error & { code?: string } {
  const e = new Error(QUOTA_CODE) as Error & { code?: string };
  e.code = QUOTA_CODE;
  return e;
}
const isQuotaError = (e: unknown): boolean =>
  !!e && typeof e === "object" && ((e as { code?: string }).code === QUOTA_CODE || (e as Error).message === QUOTA_CODE);
const BAD_KEY_CODE = "BAD_USER_KEY";
const isBadKeyError = (e: unknown): boolean =>
  !!e && typeof e === "object" && ((e as { code?: string }).code === BAD_KEY_CODE || (e as Error).message === BAD_KEY_CODE);
const BAD_KEY_MSG =
  "Your Gemini key is not working — check it in Lab settings, or remove it there to use the shared route. Manual entry works fully — type the values from the report.";

async function requestScan(
  payload: ScanPayload, panel: LabPanel | null,
  registerCancel?: (cancel: (() => void) | null) => void,
): Promise<ScanResponse> {
  const analytes = panel
    ? panel.analytes
        .filter((a) => a.kind !== "note")
        .map((a) => ({ key: `${panel.id}:${a.id}`, name: a.name, unit: a.unit, altUnits: scanAltUnits(a.id), kind: a.kind, options: a.options }))
    : LAB_PANELS.flatMap((p) =>
        p.analytes
          .filter((a) => a.kind !== "note")
          .map((a) => ({ key: `${p.id}:${a.id}`, panel: p.id, name: a.name, unit: a.unit, altUnits: scanAltUnits(a.id), kind: a.kind, options: a.options })),
      );
  // NOTE: the payload is only the hide-identity-step photos (blacked
  // out or attested identifier-free) / the PDF the
  // user confirmed sending, the panel id and the analyte definitions. The
  // on-device patient label is NEVER sent — it stays in local history on
  // this device only.
  // BYOK (loop 4D): Lab Scan runs on the user's own Gemini key when
  // one is saved, exactly like the other AI features — the key rides
  // in the x-user-gemini-key header for this one request only.
  // loop10 M3: cancel is registered BEFORE any await — Cancel / New
  // patient during the BYOK key load must stop this scan being sent
  // at all (quota + old-patient photo), not be a no-op.
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  let timedOut = false;
  let userCancelled = false;
  registerCancel?.(() => { userCancelled = true; controller?.abort(); });
  const cancelledError = () => {
    const err = new Error("SCAN_CANCELLED") as Error & { code?: string };
    err.code = "SCAN_CANCELLED";
    return err;
  };
  let loadedKey;
  try {
    loadedKey = await loadUserGeminiKeyResult();
  } catch (e) {
    registerCancel?.(null);
    throw e;
  }
  if (userCancelled) { registerCancel?.(null); throw cancelledError(); }
  if (loadedKey.loadFailed) {
    registerCancel?.(null);
    // W7: never silently scan on the shared key when a saved key may exist.
    const e = new Error("BYOK_STORAGE_FAILED") as Error & { code?: string };
    e.code = "BYOK_STORAGE_FAILED";
    throw e;
  }
  const userKey = loadedKey.key;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (userKey) headers["x-user-gemini-key"] = userKey;
  // Scan timeout (loop6 M4): server rotation alone can run 4 × 45 s;
  // a hung request must not hold the ScanGate forever. 200 s covers
  // the full rotation plus transfer, then fails safe to manual/queue.
  const timer = controller
    ? setTimeout(() => { timedOut = true; controller.abort(); }, 200_000)
    : null;
  // loop9 M6: the abort stays armed until the response BODY is
  // parsed, not just headers.
  let res: Response;
  let body: ScanResponse;
  try {
    res = await fetch("/.netlify/functions/lab-scan", {
      method: "POST",
      headers,
      signal: controller?.signal,
      body: JSON.stringify({
        ...payload,
        panel: panel ? panel.id : "auto",
        analytes,
        panels: panel ? undefined : LAB_PANELS.map((p) => ({ id: p.id, title: p.title })),
      }),
    });
    body = (await res.json().catch((e) => {
      if (timedOut || userCancelled) throw e; // hung body = timeout/cancel
      return {};
    })) as ScanResponse;
  } catch (e) {
    if (userCancelled) {
      const err = new Error("SCAN_CANCELLED") as Error & { code?: string };
      err.code = "SCAN_CANCELLED";
      throw err;
    }
    // loop8 M4: a timeout is NOT "no connection" — the server may
    // already have processed the scan and spent quota.
    if (timedOut) {
      const err = new Error("SCAN_TIMEOUT") as Error & { code?: string };
      err.code = "SCAN_TIMEOUT";
      throw err;
    }
    throw e;
  } finally {
    if (timer) clearTimeout(timer);
    registerCancel?.(null);
  }
  if (body.error === QUOTA_CODE || body.code === QUOTA_CODE) throw quotaError();
  if (body.error === BAD_KEY_CODE || body.code === BAD_KEY_CODE) {
    const e = new Error(BAD_KEY_CODE) as Error & { code?: string };
    e.code = BAD_KEY_CODE;
    throw e;
  }
  if (body.error === "EMPTY_SCAN" || body.code === "EMPTY_SCAN") {
    // loop10 W4: carry the stripped/dropped names through the throw
    // so the empty-scan message names them (absent-sibling included).
    const e = new Error("EMPTY_SCAN") as Error & {
      code?: string; droppedUnknownKeys?: number;
      droppedUnknownKeyNames?: string[]; droppedReadingKeys?: string[];
      droppedReadingCount?: number;
    };
    e.code = "EMPTY_SCAN";
    e.droppedUnknownKeys = body.droppedUnknownKeys;
    e.droppedUnknownKeyNames = body.droppedUnknownKeyNames;
    e.droppedReadingKeys = body.droppedReadingKeys;
    e.droppedReadingCount = body.droppedReadingCount;
    throw e;
  }
  if (!res.ok) {
    // Tagged HTTP error: never reclassified as offline/queued just
    // because the browser reports offline at error time (M4).
    const e = new Error(`scan HTTP ${res.status}`) as Error & { code?: string };
    e.code = "SCAN_HTTP";
    throw e;
  }
  return body;
}

/** network-layer failure (offline / function unreachable) vs an HTTP error */
const errorCode = (e: unknown): string | undefined =>
  e && typeof e === "object" ? (e as { code?: string }).code : undefined;
const isTimeoutError = (e: unknown): boolean => errorCode(e) === "SCAN_TIMEOUT";
const isCancelledError = (e: unknown): boolean => errorCode(e) === "SCAN_CANCELLED";
const isEmptyScanError = (e: unknown): boolean => errorCode(e) === "EMPTY_SCAN";
/** Named stripped/dropped readings carried by an EMPTY_SCAN error. */
const emptyScanNote = (e: unknown): string => {
  const x = (e ?? {}) as {
    droppedUnknownKeys?: number; droppedUnknownKeyNames?: string[];
    droppedReadingKeys?: string[]; droppedReadingCount?: number;
  };
  const note = droppedReadingsNote(
    x.droppedUnknownKeys, x.droppedUnknownKeyNames, x.droppedReadingKeys,
    x.droppedReadingCount);
  return note ? ` ${note}.` : "";
};
/** Genuine network-layer failure only — coded errors (HTTP, quota,
 *  bad-key, timeout, empty) are never reclassified as offline. */
const isNetworkError = (e: unknown): boolean =>
  !errorCode(e) &&
  (browserOffline() ||
    (typeof TypeError !== "undefined" && e instanceof TypeError));

// ─── web scan picker: up to 3 photos of one report, or a single PDF ─────────
export interface PickedScanFile {
  kind: "image" | "pdf";
  dataUrl: string;
}

const MAX_SCAN_PHOTOS = 3;

function pickScanFiles(
  cb: (files: PickedScanFile[], warning?: string) => void,
  onCancel?: () => void,
): boolean {
  if (Platform.OS !== "web") return false;
  const g: any = globalThis as any;
  if (!g.document) return false;
  const input = g.document.createElement("input");
  input.type = "file";
  input.accept = "image/*,application/pdf";
  input.multiple = true;
  input.onchange = () => {
    const files = Array.from((input.files ?? []) as File[]);
    if (files.length === 0) { onCancel?.(); return; }
    // M3: NOTHING is silently dropped. A dropped page can be the page
    // with the critical value, so every over-limit / mixed / unreadable
    // pick is refused whole, with the reason shown.
    const isPdf = (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);
    const pdfs = files.filter(isPdf);
    const photos = files.filter((f) => !isPdf(f));
    if (photos.some((f) => !/^image\//.test(f.type))) {
      cb([], "One of the picked files is not a photo or PDF — nothing was sent. Pick up to 3 report photos, or one PDF.");
      return;
    }
    if (pdfs.length > 0 && photos.length > 0) {
      cb([], `You picked ${pdfs.length} PDF(s) and ${photos.length} photo(s) together — nothing was sent, because a PDF is scanned on its own and the photos would have been ignored. Pick either one PDF or up to 3 photos.`);
      return;
    }
    if (pdfs.length > 1) {
      cb([], `You picked ${pdfs.length} PDFs — nothing was sent. Pick one PDF report at a time.`);
      return;
    }
    if (photos.length > MAX_SCAN_PHOTOS) {
      cb([], `You picked ${photos.length} photos — at most ${MAX_SCAN_PHOTOS} photos of one report can be scanned, and nothing was sent (extra pages are never silently dropped). Pick the ${MAX_SCAN_PHOTOS} pages that carry the values, or scan the rest as a second report.`);
      return;
    }
    // Oversize refusal at pick time (loop6 W2): a PDF/photo over the
    // storable/sendable size is refused whole with the reason, never
    // queued-then-vanished or sent to fail opaquely.
    const oversize = files.find((f) => f.size > 10_000_000);
    if (oversize) {
      cb([], `"${oversize.name}" is too large to scan or store on this device (over ~10 MB) — nothing was sent. Photograph the report pages instead, or use a smaller PDF.`);
      return;
    }
    const chosen = pdfs.length === 1 ? pdfs : photos;
    // Page order is pick order (loop6 M4): results land in indexed
    // slots, never in FileReader completion order.
    const out: (PickedScanFile | undefined)[] = new Array(chosen.length);
    let remaining = chosen.length;
    let failed = false;
    chosen.forEach((file, idx) => {
      const reader = new g.FileReader();
      reader.onload = () => {
        out[idx] = {
          kind: isPdf(file) ? "pdf" : "image",
          dataUrl: String(reader.result),
        };
        remaining -= 1;
        if (remaining === 0 && !failed) cb(out.filter((x): x is PickedScanFile => !!x));
      };
      reader.onerror = () => {
        // A file that cannot be read refuses the whole pick — the
        // remaining pages must not proceed as if complete.
        if (!failed) {
          failed = true;
          cb([], `"${file.name}" could not be read — nothing was sent. Re-pick the report pages; a missing page could carry the critical value.`);
        }
      };
      reader.readAsDataURL(file);
    });
  };
  if (input.addEventListener) input.addEventListener("cancel", () => onCancel?.());
  input.click();
  return true;
}

// ─── X-Ray guided checklist ──────────────────────────────────────────────────
const XRAY_ITEMS: { id: string; label: string; options: string[]; alertOptions?: string[] }[] = [
  { id: "ett", label: "ETT tip position", options: ["No ETT", "Optimal — mid-trachea (T2–T4 level)", "Too deep — right mainstem risk", "Too high — at/above cords level", "Cannot assess"], alertOptions: ["Too deep — right mainstem risk", "Too high — at/above cords level"] },
  { id: "line", label: "Central line tip", options: ["No central line", "SVC / cavoatrial junction", "Too deep — inside right atrium", "Malpositioned — wrong vessel/direction", "Cannot assess"], alertOptions: ["Too deep — inside right atrium", "Malpositioned — wrong vessel/direction"] },
  { id: "ngt", label: "NG / feeding tube", options: ["No tube", "In stomach — midline, below diaphragm", "Coiled / in oesophagus", "In airway / lung", "Cannot assess"], alertOptions: ["Coiled / in oesophagus", "In airway / lung"] },
  { id: "lungs", label: "Lung fields", options: ["Clear bilaterally", "Unilateral opacity / consolidation", "Bilateral opacities", "Hyperinflation", "Cannot assess"] },
  { id: "effusion", label: "Pleural effusion", options: ["None seen", "Right side", "Left side", "Bilateral", "Cannot assess"] },
  { id: "pneumo", label: "Pneumothorax signs", options: ["None seen", "Suspected — right", "Suspected — left", "Tension features (mediastinal shift)", "Cannot assess"], alertOptions: ["Suspected — right", "Suspected — left", "Tension features (mediastinal shift)"] },
  { id: "heart", label: "Cardiac silhouette", options: ["Normal size/contour", "Enlarged", "Abnormal contour", "Cannot assess"] },
  { id: "bones", label: "Bones / soft tissues", options: ["Normal", "Fracture or abnormality seen", "Cannot assess"] },
];

type Screen =
  | { kind: "panels" }
  | { kind: "input"; panel: LabPanel }
  | { kind: "results"; panel: LabPanel }
  | { kind: "xray" }
  | { kind: "ecg" }
  | { kind: "history" }
  | { kind: "settings" }
  | { kind: "calc" };

/** Patient identity every grid/scan/stash is bound to. ageDays is the
 *  optional exact age (2026-12-26); null = band-only, flags stay on
 *  the labelled sub-age composite. Exact age is NEVER auto-filled
 *  from WeightContext — a report may be another patient's. */
interface PatientContext {
  band: AgeBand;
  sex: LabSex;
  patientLabel: string;
  bandTouched: boolean;
  ageDays: number | null;
}
interface ScanContext extends PatientContext {
  /** panel the scan was picked for (null = auto-detect) */
  panelId: string | null;
  /** typed values on that panel at pick time (failure restore) */
  typedValues: Record<string, string>;
  typedUnitSel: Record<string, number>;
}
interface QualityWarn {
  dataUrls: string[];
  panel: LabPanel | null;
  reasons: string[];
  context: ScanContext;
}

interface StashedEntry {
  id: number;
  panel: LabPanel;
  values: Record<string, string>;
  unitSel: Record<string, number>;
  conflicts: Record<string, (number | string)[]>;
  uncertainIds: Record<string, boolean>;
  context: PatientContext;
}
let stashSeq = 0;

export function LabScanTool({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const router = useRouter();
  const [band, setBand] = useState<AgeBand>("child");
  const [bandTouched, setBandTouched] = useState(false);
  const [sex, setSex] = useState<LabSex>("unspecified");
  // Exact age (optional): text/unit are the field, exactAgeDays is
  // the number flags actually use (kept verbatim on restore so a
  // rounded refill text can never shift an HL boundary).
  const [ageText, setAgeText] = useState("");
  const [ageUnit, setAgeUnit] = useState<ExactAgeUnit>("days");
  const [exactAgeDays, setExactAgeDays] = useState<number | null>(null);
  const [ageError, setAgeError] = useState<string | null>(null);
  const [screen, setScreen] = useState<Screen>({ kind: "panels" });
  const [values, setValues] = useState<Record<string, string>>({});
  const [confirmed, setConfirmed] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanMsg, setScanMsg] = useState<string | null>(null);
  const [xrayPhoto, setXrayPhoto] = useState<string | null>(null);
  const [xray, setXray] = useState<Record<string, string>>({});
  const [xrayDone, setXrayDone] = useState(false);
  // improvements state
  const [lang, setLang] = useState<LabLang>("en");
  const [history, setHistory] = useState<LabHistoryEntry[]>([]);
  const [customs, setCustoms] = useState<CustomRanges>({});
  const [customsLoadFailed, setCustomsLoadFailed] = useState(false);
  const [historyLoadFailed, setHistoryLoadFailed] = useState(false); // loop10 M2
  const [notesLoadFailed, setNotesLoadFailed] = useState(false);
  // loop8 W6: initial loads pending — settings saves are blocked and
  // stale load results never overwrite a session write.
  const [loadsPending, setLoadsPending] = useState({
    history: true, customs: true, notes: true, queue: true, reminders: true,
  });
  // Loop15 M4: held-scan preserved payloads split unreadable
  // (purge deletes) vs valid over-limit holds (purge keeps, revealed
  // when shown holds are put back/discarded) — never one stale total
  // labelled "unreadable".
  const [droppedCounts, setDroppedCounts] = useState({
    history: 0, customs: 0, notes: 0, queue: 0, reminders: 0,
    holdsUnreadable: 0, holdsValid: 0,
  });
  const [confirmPurge, setConfirmPurge] = useState(false);
  // Typed entries preserved when a scan lands (loop7 W1, loop8 W2):
  // a STACK, never single-slot — a second landing cannot destroy the
  // first preserved entry, and Restore swaps the current grid in.
  const [stashedTyped, setStashedTyped] = useState<StashedEntry[]>([]);
  const [sessionVals, setSessionVals] = useState<Record<string, number>>({});
  // Panel the session values came from — pCO2/pO2 seed Calculations as
  // PaCO2/PaO2 ONLY from the ABG panel (loop4 W4).
  const [sessionPanelId, setSessionPanelId] = useState<string | null>(null);
  const [historySaveState, setHistorySaveState] = useState<"saved" | "failed" | null>(null);
  const [historySaveMsg, setHistorySaveMsg] = useState<string | null>(null);
  // loop12 m2: recorder eviction in this draw, surfaced on results.
  const [recorderNotice, setRecorderNotice] = useState<string | null>(null);
  const [excludeEntryTs, setExcludeEntryTs] = useState<number[]>([]);
  const [reminderBusy, setReminderBusy] = useState(false);
  const [persistMsg, setPersistMsg] = useState<string | null>(null);
  const [patientLabel, setPatientLabel] = useState("");
  const [unitSel, setUnitSel] = useState<Record<string, number>>({}); // analyteId → alt index, -1/undefined = primary
  const [qualityWarn, setQualityWarn] = useState<(QualityWarn & { prepId: number }) | null>(null);
  const [redact, setRedact] = useState<{ prepId: number; queue: string[]; done: string[]; panel: LabPanel | null; context: ScanContext } | null>(null);
  const [conflicts, setConflicts] = useState<Record<string, (number | string)[]>>({});
  const [pdfPending, setPdfPending] = useState<{ prepId: number; dataUrl: string; panel: LabPanel | null; context: ScanContext } | null>(null);
  const [prepActive, setPrepActive] = useState(false);
  const [pending, setPending] = useState<QueuedScan[]>([]);
  const [queueMsg, setQueueMsg] = useState<string | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [listeningId, setListeningId] = useState<string | null>(null);
  const [voiceMsg, setVoiceMsg] = useState<string | null>(null);
  const [resultTs, setResultTs] = useState<number>(0);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  // final-batch state
  const [uncertainIds, setUncertainIds] = useState<Record<string, boolean>>({});
  const [unitNotes, setUnitNotes] = useState<PanelNotes>({});
  const [reminders, setReminders] = useState<LabReminder[]>([]);
  const [reminderMsg, setReminderMsg] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  // Calc seeding is same-patient only: true only via the results-screen
  // button; the home Calculations button always starts blank (H4).
  const [calcFromResults, setCalcFromResults] = useState(false);
  const online = useOnlineStatus();
  const voiceSession = useRef<{ stop: () => void } | null>(null);
  const voiceGenRef = useRef(0);
  // Async-result binding (loop6 W6/generalize): every new result,
  // panel open, edit or new patient bumps the generation; an AI
  // explanation captured under an older generation is discarded.
  const resultGenRef = useRef(0);
  const savedEntryRef = useRef<{ fingerprint: string; ts: number; panelId: string; label: string; band: AgeBand; sex: LabSex } | null>(null);
  const scanGate = useRef(new ScanGate());
  const confirmRecorder = useRef(new ConfirmRecorder());
  // Live mirrors for async landings (loop7 W1): a scan/voice/AI result
  // must bind to the screen/context at LANDING time for intervening
  // edits, not the stale closure from when it started.
  const screenRef = useRef<Screen>({ kind: "panels" });
  const valuesRef = useRef<Record<string, string>>({});
  const unitSelRef = useRef<Record<string, number>>({});
  const conflictsRef = useRef<Record<string, (number | string)[]>>({});
  const uncertainRef = useRef<Record<string, boolean>>({});
  const contextRef = useRef<PatientContext>({ band: "child", sex: "unspecified", patientLabel: "", bandTouched: false, ageDays: null });
  // loop11 W3: the context the LIVE GRID was entered under, stamped
  // when the grid opens (or when context is changed ON the input
  // screen, where the grid is visible). Home-screen band/sex changes
  // do NOT restamp it — capture/picker/merge compare against this
  // real identity, never a capture-time stamp of the new context.
  const gridContextRef = useRef<PatientContext | null>(null);
  // loop11 W1 + loop12 W1: queued scans whose put-back failed — a
  // LIST, never a single slot: a second failure adds a hold, it can
  // never overwrite the first. Holds are also persisted on-device
  // (holdSaveState) so leaving the tool/reloading does not lose
  // them; when that write fails the banner says so honestly.
  const [restoreFailedScans, setRestoreFailedScans] = useState<QueuedScan[]>([]);
  const restoreFailedRef = useRef<QueuedScan[]>([]);
  // loop13 W1/M3: where the hold list actually persisted — main
  // store, backup key (main unreadable/write failed; survives
  // reload but a removal may reappear), or memory only.
  // Loop15 M2: "pool-risk" = shown holds ARE saved on this device
  // but preserved over-limit excess could not all be written —
  // never announced as memory-only.
  const [holdSaveState, setHoldSaveState] =
    useState<"saved" | "backup" | "pool-risk" | "memory">("saved");
  // Loop16 M2: pool-risk composition — only VALID at-risk payloads
  // are readable held scans that may need rescanning; unreadable
  // payloads at risk must never be worded that way.
  const [holdPoolRisk, setHoldPoolRisk] =
    useState({ valid: 0, unreadable: 0 });
  const [holdMsg, setHoldMsg] = useState<string | null>(null);
  const [holdRetryId, setHoldRetryId] = useState<string | null>(null);
  const lastInputPanelRef = useRef<LabPanel | null>(null);
  const queueGate = useRef(new QueuedSendGate(scanGate.current));
  const lastSavedRef = useRef<string>("");
  // loop8 W1: picker/preparation in-flight guard from the FIRST tap.
  const prepRef = useRef<{ id: number } | null>(null);
  const prepSeqRef = useRef(0);
  // Session writes beat stale initial loads (W6).
  const sessionWrittenRef = useRef({ history: false, customs: false, notes: false, queue: false, reminders: false });
  const queueLoadTokenRef = useRef(0);
  const reminderBusyRef = useRef(false);
  const shareBusyRef = useRef(false);
  const queueActionBusyRef = useRef(false);
  const historyActionBusyRef = useRef(false);
  const purgeBusyRef = useRef(false);
  const speakGenRef = useRef(0);
  const xrayPickBusyRef = useRef(false);
  const xraySessionRef = useRef(0);
  // Drafts preserved across unmount / scan landing (M7).
  const calcDraftRef = useRef<CalcDraft | null>(null);
  const settingsDraftRef = useRef<SettingsDraft | null>(null);
  const historyDraftRef = useRef<HistoryDraft | null>(null);
  const ecgDraftRef = useRef<EcgDraft | null>(null);
  const byokDraftRef = useRef<string>("");
  const [calcSeedVersion, setCalcSeedVersion] = useState(0);
  const stashRef = useRef<StashedEntry[]>([]);
  // loop9 M2: New patient bumps this — a scan started for the old
  // patient can never hijack the new patient's screen on landing.
  const patientGenRef = useRef(0);
  const scanCancelRef = useRef<(() => void) | null>(null);
  // loop11 M2: dropped/rejected detail of the last empty extraction,
  // carried into failOpen so its generic message cannot overwrite it.
  const lastEmptyDetailRef = useRef("");
  const { weight: weightKg } = useWeight();

  /** loop12 W1 + loop13 W1/M3: set the hold list + persist it
   *  on-device with merge-preserve (an unread persisted hold store
   *  is never blind-overwritten; session holds go to a backup key
   *  instead). `removed` names explicit discard/put-back removals
   *  so the merge cannot resurrect them. Returns the save result
   *  so callers can surface a removal-save failure instead of
   *  claiming a discard the device did not record. */
  const applyRestoreFailedScans = async (
    next: QueuedScan[], removed: QueuedScan[] = [],
  ): Promise<SaveHoldsResult> => {
    restoreFailedRef.current = next;
    setRestoreFailedScans(next);
    setHoldSaveState("memory"); // until this list's write lands
    let result: SaveHoldsResult;
    try {
      result = await saveRestoreFailedHoldsChecked(next, removed);
    } catch {
      result = {
        ok: false, backupSaved: false, mainUnread: false,
        backupUnread: false, finalHolds: next, droppedOverCap: 0,
        quarantined: false, preservedInBackup: 0, droppedPreserved: 0,
        preservedUnreadable: 0, preservedValid: 0,
        preservedAtRisk: 0, preservedAtRiskValid: 0,
        preservedAtRiskUnreadable: 0, droppedSessionExpired: 0,
        droppedSessionInvalid: 0, quarantineKept: false,
        shownSaved: false, removalAtRisk: removed.length > 0,
      };
    }
    // Only the latest list's write may stamp state / adopt the
    // merged list (a save may discover persisted holds the session
    // had not read — those must become visible, not stay hidden).
    if (restoreFailedRef.current === next) {
      if (result.finalHolds !== next &&
          (result.finalHolds.length !== next.length ||
           result.finalHolds.some((e, i) => e !== next[i]))) {
        restoreFailedRef.current = result.finalHolds;
        setRestoreFailedScans(result.finalHolds);
      }
      setHoldSaveState(
        result.ok ? "saved"
          : result.backupSaved ? "backup"
            : result.shownSaved ? "pool-risk" : "memory");
      setHoldPoolRisk({
        valid: result.preservedAtRiskValid,
        unreadable: result.preservedAtRiskUnreadable,
      });
      // Loop15 M4: purge-banner counts refresh from EVERY save, not
      // only the load — revealing/discarding pool holds changes them.
      setDroppedCounts((prev) => ({
        ...prev,
        holdsUnreadable: result.preservedUnreadable +
          (result.quarantineKept ? 1 : 0),
        holdsValid: result.preservedValid,
      }));
    }
    return result;
  };
  /** Add a hold — a second restore failure ADDS, never overwrites.
   *  Past the hold bound the hold is refused by name (loop13 m2). */
  const holdRestoreFailedScan = async (
    item: QueuedScan,
  ): Promise<{ outcome: "added" | "duplicate" | "refused-full"; save: SaveHoldsResult | null }> => {
    const r = addRestoreFailedHoldChecked(restoreFailedRef.current, item);
    if (r.outcome === "refused-full") return { outcome: r.outcome, save: null };
    const save = await applyRestoreFailedScans(r.list);
    return { outcome: r.outcome, save };
  };
  /** loop13 M3 + loop15 M2: honest removal wording by where the
   *  save landed. A pool-risk save (shown holds saved, excess pool
   *  write failed) still recorded the removal in the main store —
   *  no "may reappear" claim unless a stale/unreadable backup copy
   *  of the removed scan actually survives (removalAtRisk). */
  const holdRemovalNote = (save: SaveHoldsResult, verb: string): string =>
    save.backupSaved
      ? ` ⚠ But removing it from the held list could not be saved to the main held store on this device (a backup copy was kept) — it may reappear in the held banner; ${verb} it again then.`
      : save.removalAtRisk
        ? save.backupUnread
          ? ` ⚠ But an unreadable held-scan backup exists on this device, so it may reappear in the held banner; ${verb} it again then.`
          : ` ⚠ But a copy in the held-scan backup list could not be updated on this device, so it may reappear in the held banner; ${verb} it again then.`
        : save.shownSaved
          ? ""
          : ` ⚠ But removing it from the held list could NOT be saved on this device — it may reappear in the held banner on reload; ${verb} it again then.`;

  /** Loop16 M2/m2: pool-risk wording from the at-risk composition.
   *  Only valid at-risk payloads are held scans to rescan; the
   *  held-list bound is count OR total payload size. */
  const poolRiskNote = (valid: number, unreadable: number): string =>
    valid > 0
      ? `some over-limit held scans could NOT all be preserved on this device (storage failed)${unreadable > 0 ? `, and ${unreadable} unreadable preserved payload(s) could not all be kept either` : ""}. Put back or discard shown holds now (freeing count and size), then reopen Lab Scan and rescan any report that does not reappear.`
      : `some unreadable preserved payload(s) could NOT all be preserved on this device (storage failed) — no readable held scan is at risk from this, so do not rescan held scans for this reason.`;
  const holdLimitLabel =
    `held-list limit (${MAX_RESTORE_HOLDS} holds or total held size)`;

  useEffect(() => {
    // Load failures surface (loop6 m5): an unreadable store must never
    // render as a confidently empty queue/history/reminder list.
    // loop8 W6: each load is PENDING until it settles (settings saves
    // blocked meanwhile), and a stale initial load never overwrites
    // a session write that landed first.
    const warn = (msg: string) =>
      setPersistMsg((prev) => (prev ? `${prev} ${msg}` : msg));
    const settled = (k: keyof typeof loadsPending) =>
      setLoadsPending((prev) => ({ ...prev, [k]: false }));
    loadHistoryResult().then((r) => {
      settled("history");
      // loop9 M1: dropped counts are ALWAYS recorded (purge banner),
      // even when a session write beats the stale item list.
      setDroppedCounts((prev) => ({ ...prev, history: r.dropped }));
      setHistoryLoadFailed(r.loadFailed);
      if (sessionWrittenRef.current.history) return;
      setHistory(r.items);
      if (r.loadFailed) warn("⚠ Saved history could not be read from this device — the list may be incomplete; nothing was deleted.");
      else if (r.dropped > 0) warn(`⚠ ${r.dropped} stored history entr${r.dropped === 1 ? "y was" : "ies were"} unreadable/expired and not shown. Unreadable entries with a recent timestamp are preserved (capped) for up to 30 days or until you purge them below; entries with no/old timestamp, or a future timestamp (more than 5 minutes ahead), are not preserved and are deleted on the next history write.`);
    }).catch(() => { settled("history"); setHistoryLoadFailed(true); warn("⚠ Saved history could not be read from this device."); });
    loadCustomRangesResult().then((r) => {
      settled("customs");
      setDroppedCounts((prev) => ({ ...prev, customs: r.dropped }));
      setCustomsLoadFailed(r.loadFailed);
      if (sessionWrittenRef.current.customs) return;
      setCustoms(r.items);
      if (r.loadFailed) warn("⚠ Custom lab ranges could not be read from this device — published ranges are shown, stored customs were NOT deleted, and saving customs is blocked until they can be read (so a save cannot overwrite them blind).");
      else if (r.dropped > 0) warn(`⚠ ${r.dropped} stored custom range(s)/slot(s) were unreadable/unknown and are not applied; they are preserved on this device (capped), not deleted — purge them below if you do not need them.`);
    }).catch(() => { settled("customs"); setCustomsLoadFailed(true); warn("⚠ Custom lab ranges could not be read from this device."); });
    loadLabLang().then(() => setLang("en")).catch(() => {}); // English only — any saved language preference is ignored
    loadQueueResult().then((r) => {
      settled("queue");
      setDroppedCounts((prev) => ({ ...prev, queue: r.dropped }));
      if (sessionWrittenRef.current.queue) return;
      setPending(r.items);
      if (r.loadFailed) warn("⚠ Pending scans could not be read from this device — the queue may not be empty; nothing was deleted.");
      else if (r.dropped > 0) warn(`⚠ ${r.dropped} pending scan(s) were expired or unreadable and were not shown — rescan those reports. Unreadable payloads with a recent timestamp are preserved only briefly (capped, max 30 days) and can be purged below; payloads with no/old timestamp, or a future timestamp (more than 5 minutes ahead), are not preserved and are deleted on the next pending-scan write.`);
    }).catch(() => { settled("queue"); warn("⚠ Pending scans could not be read from this device."); });
    // loop12 W1 + loop13 W1: restore-failed holds persisted
    // on-device reappear after leaving the tool/reloading — merged
    // with any hold added this session, never replacing it.
    // Dropped holds are announced by reason (expired vs malformed);
    // a load failure never leads to a blind overwrite (saves go to
    // a backup key until the main store can be read and merged).
    loadRestoreFailedHolds().then(async (r) => {
      setDroppedCounts((prev) => ({
        ...prev,
        holdsUnreadable: r.preservedUnreadable,
        holdsValid: r.preservedValid,
      }));
      if (r.droppedExpired > 0)
        warn(`⚠ ${r.droppedExpired} held scan(s) expired under the 30-day retention limit and were removed from the held list — rescan those reports if still needed.`);
      // Loop15 M1: load counts are post-reveal — anything counted
      // here really is not shown. Unreadable and valid over-limit
      // are announced separately: only unreadable means rescan.
      if (r.droppedMalformed > 0)
        warn(`⚠ ${r.droppedMalformed} held scan(s) were unreadable and are not shown — rescan those reports. Recent unreadable payloads are preserved on this device (main list capped, overflow kept in a backup list, max 30 days) and can be purged below; payloads with no/old timestamp, or future-dated, are deleted on the next held-list write.`);
      // Loop16 m1: valid over-limit excess is announced ONCE, from
      // the post-re-save state below (holdMsg) — announcing it here
      // too made the same count read as two additive warnings.
      // (droppedOverCap > 0 implies shown holds exist, so the
      // merge/re-save below always runs and announces it.)
      if (r.backupUnread)
        warn("⚠ A held-scan backup on this device could not be read — a held scan in it may not be shown; nothing was deleted.");
      if (r.quarantineKept)
        warn("⚠ An older quarantined copy of the held-scan store is preserved on this device (it differs from the current store, so it was not auto-deleted) — it may contain held scans that are not shown; purge unreadable data below to delete it permanently.");
      if (r.loadFailed) {
        warn("⚠ Held scans that could not be put back could not be read from this device — a held scan may exist that is not shown; nothing was deleted, and new holds are kept in a separate backup list so saving them cannot overwrite the unread held scans.");
        if (r.items.length === 0) return;
      }
      let merged = restoreFailedRef.current;
      for (const item of r.items) {
        const add = addRestoreFailedHoldChecked(merged, item);
        if (add.outcome !== "refused-full") merged = add.list;
      }
      if (r.items.length === 0 && r.dropped === 0 && !r.backupRestored) return;
      // Re-save the MERGED list: folds any backup holds into the
      // main store, removes announced-expired entries, preserves
      // recent malformed payloads, and a hold added this session
      // before this load resolved must not leave the persisted
      // copy missing the older holds. Refused (over-bound) holds
      // stay preserved in the store by the merge, not deleted.
      const save = await applyRestoreFailedScans(merged);
      // Loop15 M1: announce only holds actually shown in the banner
      // after the merge/re-save — session-refused holds are
      // preserved but not shown, and are counted as such below.
      const restoredShown = r.items.filter((item) =>
        save.finalHolds.some((h) => queuedScansSamePayload(h, item))).length;
      const notShownValid = Math.max(save.preservedValid,
        r.items.length - restoredShown);
      if (restoredShown > 0 || notShownValid > 0)
        setHoldMsg(`${restoredShown > 0 ? `⚠ ${restoredShown} held scan(s) that could not be put back under Pending scans were restored from this device — use the banner to put each one back or discard it.` : ""}${notShownValid > 0 ? (save.preservedAtRiskValid > 0 ? ` ${notShownValid} valid held scan(s) are past the ${holdLimitLabel} and could NOT all be preserved on this device (storage failed) — put back or discard shown holds now (freeing count and size), then reopen Lab Scan and rescan any report that does not reappear.` : ` ${notShownValid} valid held scan(s) are past the ${holdLimitLabel} and are preserved on this device but not shown — do not rescan them yet: put back or discard shown holds (freeing count and size), then reopen Lab Scan to reveal them.${save.preservedAtRiskUnreadable > 0 ? " (Some unreadable preserved payloads could not all be kept, but no readable held scan is at risk.)" : ""}`) : ""}`);
    }).catch(() => warn("⚠ Held scans that could not be put back could not be read from this device."));
    loadPanelNotesResult().then((r) => {
      settled("notes");
      setDroppedCounts((prev) => ({ ...prev, notes: r.dropped }));
      setNotesLoadFailed(r.loadFailed);
      if (sessionWrittenRef.current.notes) return;
      setUnitNotes(r.items);
      if (r.loadFailed) warn("⚠ Panel unit notes could not be read from this device — stored notes were NOT deleted, and saving notes is blocked until they can be read.");
      else if (r.dropped > 0) warn(`⚠ ${r.dropped} stored panel note(s) were unreadable/unknown and are not shown; they are preserved on this device (capped), not deleted — purge them below if you do not need them.`);
    }).catch(() => { settled("notes"); setNotesLoadFailed(true); warn("⚠ Panel unit notes could not be read from this device."); });
    loadRemindersResult().then((r) => {
      settled("reminders");
      setDroppedCounts((prev) => ({ ...prev, reminders: r.dropped }));
      if (sessionWrittenRef.current.reminders) return;
      setReminders(r.items);
      if (r.loadFailed) warn("⚠ Reminders could not be read from this device — the list may be incomplete.");
      else if (r.dropped > 0) warn(`⚠ ${r.dropped} stored reminder(s) were unreadable and not shown; preserved (capped) for up to 30 days or until purged below — reminders with no/old timestamp are deleted on the next reminder write.`);
    }).catch(() => { settled("reminders"); warn("⚠ Reminders could not be read from this device."); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Best-effort reminder timers: armed while the app is open; a firing
  // timer reloads the list so the due banner appears (and a browser
  // Notification fires inside labReminders when permission was granted).
  useEffect(() => {
    armAllReminders(reminders, () => {
      loadRemindersResult().then((r) => {
        if (!r.loadFailed) setReminders(r.items); // loop9 M5: a session write is not a reload failure
        else {
          // Reload failed (m4): still refresh the due banner from the
          // in-memory list and say the reload failed.
          setReminders((prev) => [...prev]);
          setPersistMsg("⚠ A reminder came due but reminders could not be re-read from this device — the due banner below is from the list already on screen.");
        }
      }).catch(() => {
        setReminders((prev) => [...prev]);
        setPersistMsg("⚠ A reminder came due but reminders could not be re-read from this device — the due banner below is from the list already on screen.");
      });
    });
  }, [reminders]);

  // Never leave the result reading aloud after leaving the results screen.
  useEffect(() => {
    if (screen.kind !== "results" && speaking) {
      stopSpeaking();
      setSpeaking(false);
    }
  }, [screen.kind, speaking]);
  useEffect(() => () => stopSpeaking(), []);

  // loop12 W1 + loop13 W1: memory-only holds (no store write
  // landed) warn before a web reload/close loses them. Backup-key
  // holds survive a reload, so they do not warn.
  useEffect(() => {
    if (restoreFailedScans.length === 0 || holdSaveState !== "memory") return undefined;
    const g: any = globalThis as any;
    if (Platform.OS !== "web" || !g.window?.addEventListener) return undefined;
    const warnLeave = (e: any) => { e.preventDefault(); e.returnValue = ""; };
    g.window.addEventListener("beforeunload", warnLeave);
    return () => g.window.removeEventListener("beforeunload", warnLeave);
  }, [restoreFailedScans.length, holdSaveState]);

  // loop29: named flagLabelText, NOT flagLabel — a local `flagLabel`
  // shadows the imported flagLabel from labInterpret, so the English
  // branch below called itself and stack-overflowed the results
  // screen for every flag except "none" (reaudit-loop28-3 §2.5).
  const flagLabelText = (f: Flag): string => {
    if (lang === "en") return f === "none" ? "NO REF" : flagLabel(f);
    switch (f) {
      case "low": return lt(lang, "flagLow");
      case "normal": return lt(lang, "flagNormal");
      case "high": return lt(lang, "flagHigh");
      case "critical-low": return lt(lang, "flagCritLow");
      case "critical-high": return lt(lang, "flagCritHigh");
      case "category-high": return "HIGH CATEGORY";
      // loop30 (reaudit-loop29-3 §4.1): borderline/censored had no
      // case and fell through to the NO REF wording, unlike English.
      case "borderline": return lt(lang, "flagBorderline");
      case "censored": return lt(lang, "flagCensored");
      case "none": return lt(lang, "flagNoRef");
      default: return "—"; // junk flag, as the English branch reads
    }
  };

  screenRef.current = screen;
  valuesRef.current = values;
  unitSelRef.current = unitSel;
  conflictsRef.current = conflicts;
  uncertainRef.current = uncertainIds;
  contextRef.current = { band, sex, patientLabel, bandTouched, ageDays: exactAgeDays };
  if (screen.kind === "input" || screen.kind === "results")
    lastInputPanelRef.current = screen.panel;

  /** Stop any voice session and invalidate its transcript (loop7 M5:
   *  voice is bound to panel/patient — navigation or context change
   *  must never let a transcript land in another panel/patient). */
  const stopVoice = () => {
    voiceGenRef.current += 1;
    voiceSession.current?.stop();
    voiceSession.current = null;
    setListeningId(null);
  };
  /** Every screen transition stops voice first (context-binding census). */
  const goScreen = (next: Screen) => {
    stopVoice();
    if (screenRef.current.kind === "results" && next.kind !== "results") {
      resultGenRef.current += 1; // in-flight AI explanation is stale
      speakGenRef.current += 1;
      stopSpeaking();
      setSpeaking(false);
    }
    setScreen(next);
  };

  /** Push a preserved entry onto the stash STACK (loop8 W2) —
   *  identical entries dedupe; nothing already stashed is destroyed. */
  const pushStash = (entry: Omit<StashedEntry, "id">): "added" | "duplicate" | "refused-full" => {
    // loop9 W3: full-identity dedupe (unit/conflicts/uncertain/
    // bandTouched included) + bounded stack with named refusal.
    const withId: StashedEntry = { ...entry, id: stashSeq + 1 };
    const res = pushStashEntry(
      stashRef.current.map((e) => ({ ...e, panelId: e.panel.id })),
      { ...withId, panelId: entry.panel.id },
    );
    if (res.outcome === "added") {
      stashSeq += 1;
      stashRef.current = [...stashRef.current, withId];
      setStashedTyped(stashRef.current);
    }
    return res.outcome;
  };
  const stashRefusalNote = (outcome: string): string =>
    outcome === "refused-full"
      ? " ⚠ The preserved-entry list is full, so the previous grid could NOT be preserved — restore or discard a preserved entry from the banner, then re-enter it if needed."
      : "";
  /** Capture the live grid as a stash entry, or null when empty. */
  const captureLiveGrid = (): Omit<StashedEntry, "id"> | null => {
    const liveScreen = screenRef.current;
    const typedPanel =
      liveScreen.kind === "input" || liveScreen.kind === "results"
        ? liveScreen.panel
        : lastInputPanelRef.current;
    const hasTyped = Object.values(valuesRef.current).some((v) => v.trim() !== "");
    // loop10 W1/W2: alt-unit selections alone are work too — they
    // must be stashed with their panel/patient, never leaked or wiped.
    if (!typedPanel || (!hasTyped &&
        Object.keys(conflictsRef.current).length === 0 &&
        Object.keys(uncertainRef.current).length === 0 &&
        Object.keys(unitSelRef.current).length === 0)) return null;
    return {
      panel: typedPanel,
      values: { ...valuesRef.current },
      unitSel: { ...unitSelRef.current },
      conflicts: { ...conflictsRef.current },
      uncertainIds: { ...uncertainRef.current },
      context: { ...(gridContextRef.current ?? contextRef.current) },
    };
  };
  /** Context identity of the live grid for merge decisions (W3). */
  const liveGridContext = () => gridContextRef.current ?? contextRef.current;
  /** End preparation (loop8 W1): only the owning prep id may end it. */
  const endPrep = (prepId?: number) => {
    if (prepId !== undefined && prepRef.current?.id !== prepId) return;
    prepRef.current = null;
    setPrepActive(false);
  };
  /** Cancel preparation outright — stale picker/quality callbacks
   *  for the cancelled id are discarded when they land. */
  const cancelPrep = (msg?: string) => {
    prepSeqRef.current += 1;
    prepRef.current = null;
    setPrepActive(false);
    setQualityWarn(null);
    setRedact(null);
    setPdfPending(null);
    if (msg) setScanMsg(msg);
  };
  const hasOtherWork = (): boolean =>
    !!(calcDraftRef.current || settingsDraftRef.current ||
       historyDraftRef.current?.selected.length || ecgDraftRef.current?.answers &&
       Object.keys(ecgDraftRef.current.answers).length > 0);
  const otherWorkNote = (): string =>
    hasOtherWork()
      ? " Your calculator/settings/history/ECG work was preserved — return to it from the Lab Scan home; it was not wiped by this scan."
      : "";
  /** Explicit purge of preserved unreadable store entries (M6).
   *  Loop15 M4/m2: unreadable payloads and valid over-limit held
   *  scans are counted, worded and reported separately — purge
   *  deletes only the unreadable ones, keeps the valid holds, and
   *  a partial deletion is announced as partial. */
  const purgeDropped = async () => {
    if (purgeBusyRef.current) return;
    purgeBusyRef.current = true;
    try {
      const unreadableBefore = droppedCounts.history + droppedCounts.customs +
        droppedCounts.notes + droppedCounts.queue + droppedCounts.reminders +
        droppedCounts.holdsUnreadable;
      const [historyOk, customsOk, notesOk, queueOk, remindersOk, holds] =
        await Promise.all([
          purgeDroppedHistory(), purgeDroppedCustomRanges(), purgeDroppedPanelNotes(),
          purgeDroppedQueue(), purgeDroppedReminders(), purgeDroppedHoldsChecked(),
        ]);
      // Refresh held-scan counts from the device truth after purge.
      const after = await loadRestoreFailedHolds().catch(() => null);
      setDroppedCounts((prev) => ({
        history: historyOk ? 0 : prev.history,
        customs: customsOk ? 0 : prev.customs,
        notes: notesOk ? 0 : prev.notes,
        queue: queueOk ? 0 : prev.queue,
        reminders: remindersOk ? 0 : prev.reminders,
        // Loop16 M3: load counts include unreadable keys even when
        // loadFailed, so a refused purge keeps its banner/button.
        holdsUnreadable: after
          ? after.preservedUnreadable
          : holds.ok ? 0 : prev.holdsUnreadable,
        holdsValid: after
          ? after.preservedValid
          : holds.keptValidOverLimit,
      }));
      const othersOk = historyOk && customsOk && notesOk && queueOk && remindersOk;
      // Loop16 M1: kept valid holds split shown vs over-limit —
      // shown holds are in the banner, never "over-limit"/hidden.
      const keptNote = holds.keptValid > 0
        ? ` ${holds.keptValid} valid held scan(s) were kept on this device${holds.keptValidShown > 0 ? ` — ${holds.keptValidShown} shown in the held banner` : ""}${holds.keptValidOverLimit > 0 ? `${holds.keptValidShown > 0 ? " and" : " —"} ${holds.keptValidOverLimit} past the ${holdLimitLabel} and not shown yet: put back or discard shown holds (freeing count and size), then reopen Lab Scan to reveal them` : ""}.`
        : "";
      if (othersOk && holds.ok) {
        setPersistMsg(unreadableBefore > 0
          ? `Unreadable stored lab data was permanently deleted from this device (including discarded held-scan copies, backup-list unreadable payloads and any quarantined held-store copy). Readable history, pending scans, reminders, customs and notes were kept.${keptNote}`
          : `No unreadable stored lab data was found to delete.${keptNote}`);
      } else if (holds.partial) {
        setPersistMsg("⚠ Purging unreadable held-scan data only partly completed (device storage failed partway): some unreadable payloads were already permanently deleted and some may still be on this device. Valid held scans were kept. Try again to finish.");
      } else if (holds.refusedUnreadable) {
        setPersistMsg("⚠ Unreadable held-scan data could NOT be purged because a held-scan store on this device could not be read — purging blind could delete valid held scans, so nothing in the held stores was deleted. Try again later.");
      } else {
        setPersistMsg("⚠ Some unreadable stored lab data could NOT be deleted (device storage failed) — it may still be on this device. Try again.");
      }
      setConfirmPurge(false);
    } finally {
      purgeBusyRef.current = false;
    }
  };
  const renderPurge = () => {
    const unreadable = droppedCounts.history + droppedCounts.customs +
      droppedCounts.notes + droppedCounts.queue + droppedCounts.reminders +
      droppedCounts.holdsUnreadable;
    const validHolds = droppedCounts.holdsValid;
    if (unreadable === 0 && validHolds === 0) return null;
    return (
      <View style={{ backgroundColor: "#DC262614", borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 12, padding: 12, gap: 8 }}>
        <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp, lineHeight: Math.round(17 * ts) }}>
          {unreadable > 0
            ? `${unreadable} unreadable stored lab item(s) are preserved on this device. History entries, pending-scan payloads, unreadable held-scan payloads and reminders expire after 30 days; history/pending-scan entries with no/old timestamp or a future timestamp (more than 5 minutes ahead), and reminders with no/old timestamp, are not preserved and are deleted on the next write to that store. Other items (custom ranges, panel notes) stay until purged. They are not shown anywhere else — delete them permanently if you do not need them.`
            : "No unreadable stored lab data is preserved on this device."}
          {validHolds > 0
            ? ` Separately, ${validHolds} valid held scan(s) are past the ${holdLimitLabel} and preserved on this device but not shown yet — they are readable, are NOT deleted by purging, and are revealed when you put back or discard shown holds (freeing count and size) and reopen Lab Scan.`
            : ""}
        </Text>
        {unreadable > 0 ? (
        <TouchableOpacity
          onPress={() => (confirmPurge ? void purgeDropped() : setConfirmPurge(true))}
          activeOpacity={0.8}
          style={{ backgroundColor: "#DC2626", borderRadius: 10, padding: 11, alignItems: "center" }}
        >
          <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: "#FFF" }}>
            {confirmPurge ? "Tap again to permanently delete unreadable data" : "Delete unreadable stored data"}
          </Text>
        </TouchableOpacity>
        ) : null}
      </View>
    );
  };
  /** Prep/scan in-flight banner for screens where prep itself does
   *  not render (loop8 M7) — never invisible, always cancellable. */
  const renderInFlight = () => {
    if (prepActive && !qualityWarn && !redact && !pdfPending)
      return (
        <View style={{ backgroundColor: "#D9770614", borderColor: "#D97706", borderWidth: 1.5, borderRadius: 12, padding: 12, gap: 8 }}>
          <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp, lineHeight: Math.round(17 * ts) }}>
            A report photo is being picked/prepared — finish or cancel it before starting another scan. It will not be replaced silently.
          </Text>
          <TouchableOpacity
            onPress={() => cancelPrep("Report preparation cancelled — nothing was sent.")}
            activeOpacity={0.8}
            style={{ borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 10, padding: 10, alignItems: "center" }}
          >
            <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: "#DC2626" }}>Cancel preparation</Text>
          </TouchableOpacity>
        </View>
      );
    if ((qualityWarn || redact || pdfPending) &&
        screen.kind !== "panels" && screen.kind !== "input")
      return (
        <View style={{ backgroundColor: "#D9770614", borderColor: "#D97706", borderWidth: 1.5, borderRadius: 12, padding: 12, gap: 8 }}>
          <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp, lineHeight: Math.round(17 * ts) }}>
            A report is waiting in preparation (quality check / hide identity / PDF confirmation) — go back to the Lab Scan home to finish it, or cancel it here. New scans are blocked until then.
          </Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TouchableOpacity
              onPress={() => goScreen({ kind: "panels" })}
              activeOpacity={0.8}
              style={{ flex: 1, backgroundColor: ACCENT, borderRadius: 10, padding: 10, alignItems: "center" }}
            >
              <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: "#FFF" }}>Go to preparation</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => cancelPrep("Report preparation cancelled — nothing was sent.")}
              activeOpacity={0.8}
              style={{ borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 10, padding: 10, alignItems: "center", paddingHorizontal: 14 }}
            >
              <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: "#DC2626" }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    if (scanning || sendingId !== null)
      return (
        <View style={{ backgroundColor: "#0D948814", borderColor: ACCENT, borderWidth: 1.5, borderRadius: 12, padding: 12, gap: 8 }}>
          <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp, lineHeight: Math.round(17 * ts) }}>
            A scan is reading — its result will open under the patient context from when the photo was picked. Typed work is merged or preserved, never wiped.
          </Text>
          <TouchableOpacity
            onPress={() => scanCancelRef.current?.()}
            activeOpacity={0.8}
            style={{ borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 10, padding: 10, alignItems: "center" }}
          >
            <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: "#DC2626" }}>Cancel scan</Text>
          </TouchableOpacity>
        </View>
      );
    return null;
  };

  /** New patient / New scan reset (loop9 M2/W1): stops prep AND any
   *  reading scan, starts a new confirm draw identity, and clears
   *  cross-patient drafts (calc/ECG/X-ray/history-compare/session).
   *  Preserved stash entries stay, labelled with their context. */
  const resetForNewPatient = () => {
    patientGenRef.current += 1;
    scanCancelRef.current?.();
    setValues({}); setConflicts({}); setConfirmed(false); setScanMsg(null);
    gridContextRef.current = null;
    setPatientLabel(""); setBand("child"); setBandTouched(false); setSex("unspecified");
    setAgeText(""); setAgeUnit("days"); setExactAgeDays(null); setAgeError(null);
    setUnitSel({}); setSessionVals({}); setSessionPanelId(null); setHistorySaveState(null);
    setHistorySaveMsg(null); setUncertainIds({});
    lastSavedRef.current = "";
    savedEntryRef.current = null; setExcludeEntryTs([]);
    resultGenRef.current += 1; 
    voiceGenRef.current += 1; voiceSession.current?.stop(); setListeningId(null);
    stopSpeaking(); setSpeaking(false);
    confirmRecorder.current.invalidate(); cancelPrep();
    calcDraftRef.current = null; setCalcFromResults(false);
    setCalcSeedVersion((v) => v + 1);
    ecgDraftRef.current = null;
    historyDraftRef.current = null;
    setXrayPhoto(null); setXray({}); setXrayDone(false);
    xraySessionRef.current += 1;
    setShareMsg(null); setReminderMsg(null);
  };

  const isCustom = (panel: LabPanel, a: Analyte): boolean =>
    !!getCustomRange(customs, panel.id, a.id, band, sex);
  /** HL exact-age sub-age for this row, or null: no exact age entered,
   *  a custom lab range wins (own lab's range beats HL), HL gives no
   *  continuous band at this age, or the band is unflagged. Null =
   *  the labelled 5-band composite stands, exactly as before. */
  const exactFor = (panel: LabPanel, a: Analyte): SubAgeRange | null =>
    exactAgeDays !== null && !isCustom(panel, a)
      ? subAgeRange(a, exactAgeDays, sex)
      : null;
  /** Composite caveat applies only when no exact-age limit was used. */
  const compositeFor = (panel: LabPanel, a: Analyte): boolean =>
    !isCustom(panel, a) && !exactFor(panel, a) &&
    isSubAgeComposite(a, band, panel.id);
  const exactLabelFor = (panel: LabPanel, a: Analyte): string | undefined => {
    const ex = exactFor(panel, a);
    return ex ? `${ex.label} (${ex.source})` : undefined;
  };
  /** effective range: custom low/high, but published critical thresholds
   *  remain as a safety net — a custom range can never delete/loosen them.
   *  Without a custom range, an entered exact age flags against the HL
   *  sub-age interval (critical/category tiers carried over unchanged
   *  by the engine); otherwise the 5-band composite range. */
  const effRange = (panel: LabPanel, a: Analyte): RangeSet | null => {
    const custom = getCustomRange(customs, panel.id, a.id, band, sex);
    if (custom)
      return effectiveRange(custom, getRange(a, band, sex), a.flagMode);
    const ex = exactFor(panel, a);
    return effectiveRange(null, ex ? ex.range : getRange(a, band, sex), a.flagMode);
  };

  /** Set/clear the exact-age field from a stored context (restore,
   *  queued scan, stash). The stored ageDays number itself is kept
   *  for flagging; the field text is only a refill display. */
  const applyExactAge = (days: number | null) => {
    if (days === null || !isValidAgeDays(days)) {
      setExactAgeDays(null); setAgeText(""); setAgeError(null);
      return;
    }
    const parts = exactAgeInputParts(days);
    setExactAgeDays(days); setAgeText(parts.text);
    setAgeUnit(parts.unit); setAgeError(null);
  };
  /** Exact-age field edit. A valid age derives (and confirms) the
   *  band; empty = band-only composite; junk = named error and
   *  results block — never a silent composite fallback. On the grid
   *  the grid context restamps with the visible change; on the home
   *  screen it does not (same rule as band/sex chips). */
  const onExactAge = (text: string, unit: ExactAgeUnit, onGrid: boolean) => {
    stopVoice(); resultGenRef.current += 1; setConfirmed(false);
    setAgeText(text); setAgeUnit(unit);
    const { ageDays, error } = parseExactAge(text, unit);
    setAgeError(error); setExactAgeDays(ageDays);
    if (ageDays !== null) {
      const b = ageBandForDays(ageDays);
      if (b) {
        setBand(b); setBandTouched(true);
        if (onGrid && gridContextRef.current)
          gridContextRef.current = { ...gridContextRef.current, band: b, bandTouched: true, ageDays };
      }
    } else if (onGrid && gridContextRef.current) {
      gridContextRef.current = { ...gridContextRef.current, ageDays: null };
    }
  };
  /** Band chip tap = band-only mode, EXCEPT re-tapping the band the
   *  entered exact age derives (the queued-scan re-confirmation),
   *  which keeps the exact age. Any other band clears it, so band
   *  and exact age can never contradict each other. */
  const pickBand = (b: AgeBand, onGrid: boolean) => {
    stopVoice(); resultGenRef.current += 1;
    setBand(b); setBandTouched(true); setConfirmed(false);
    const keepExact =
      exactAgeDays !== null && ageBandForDays(exactAgeDays) === b;
    if (!keepExact && (exactAgeDays !== null || ageText.trim() !== "")) {
      setExactAgeDays(null); setAgeText(""); setAgeError(null);
    }
    if (onGrid && gridContextRef.current)
      gridContextRef.current = {
        ...gridContextRef.current, band: b, bandTouched: true,
        ageDays: keepExact ? exactAgeDays : null,
      };
  };

  // ── units ──
  const altIndex = (a: Analyte): number => unitSel[a.id] ?? -1;
  const displayUnit = (a: Analyte): string => {
    const alts = ANALYTE_ALT_UNITS[a.id];
    const idx = altIndex(a);
    return alts && idx >= 0 && alts[idx] ? alts[idx].unit : a.unit;
  };
  /** Strict parse of a display string (selected unit) → primary-unit number.
   *  Malformed text ("5.9abc"), negatives and implausible decimal/unit
   *  slips return undefined and surface in validationErrors — never a
   *  parseFloat prefix. Censored "<0.5" parses to its bound. */
  const toPrimary = (a: Analyte, raw: string): number | undefined => {
    const parsed = parseLabInput(raw ?? "", { allowNegative: a.id === "be", ambiguousDotThousands: isAmbiguousDotThousands(a.id) });
    if (!parsed) return undefined;
    const alts = ANALYTE_ALT_UNITS[a.id];
    const idx = altIndex(a);
    const primary = alts && idx >= 0 && alts[idx] ? fromAltUnit(parsed.value, alts[idx]) : parsed.value;
    // loop21 M1: alt-unit underflow to primary 0 (passes min-0
    // plausibility) / overflow refuse — never a false exact zero.
    if (!Number.isFinite(primary) || (primary === 0 && parsed.value !== 0)) return undefined;
    if (plausibilityError(a.id, primary)) return undefined;
    return primary;
  };
  const validationErrorsFor = (panel: LabPanel): string[] => {
    const errs: string[] = [];
    panel.analytes.forEach((a) => {
      const raw = (values[a.id] ?? "").trim();
      if (raw === "" || a.kind === "note") return;
      if (a.kind === "qualitative") {
        if (!(a.options ?? []).includes(raw)) errs.push(`${a.name}: "${raw}" is not one of the listed results — pick the printed result.`);
        return;
      }
      const parsed = parseLabInput(raw, { allowNegative: a.id === "be", ambiguousDotThousands: isAmbiguousDotThousands(a.id) });
      if (!parsed) {
        errs.push(`${a.name}: "${raw}" is not a valid number — enter digits only (thousands separators and < / > are accepted, e.g. 1,000 or <0.5).`);
        return;
      }
      const primary = toPrimary(a, raw);
      if (primary === undefined) {
        const alts = ANALYTE_ALT_UNITS[a.id];
        const idx = altIndex(a);
        const p0 = alts && idx >= 0 && alts[idx] ? fromAltUnit(parsed.value, alts[idx]) : parsed.value;
        errs.push(`${a.name}: ${plausibilityError(a.id, p0) ?? "value not accepted"}`);
      }
    });
    return errs;
  };
  const cycleUnit = (a: Analyte) => {
    stopVoice(); // W5: a spoken number must never land in a new unit
    // Conversion-or-nothing INCLUDING the label (loop4 M4): when the
    // field cannot convert, the toggle is refused with a message —
    // the same digits are never silently reinterpreted in the alt unit.
    const result = cycleUnitValue(a.id, values[a.id] ?? "", altIndex(a));
    if (!result) return;
    if ("refused" in result) {
      setScanMsg(
        `${a.name}: unit NOT changed — "${(values[a.id] ?? "").trim()}" ${displayUnit(a)} cannot be converted (check the value/decimal/unit first). The digits were NOT reinterpreted in another unit.`,
      );
      return;
    }
    setValues((prev) => ({ ...prev, [a.id]: result.shown }));
    setUnitSel((prev) => ({ ...prev, [a.id]: result.nextAltIndex }));
    setConfirmed(false);
  };

  const setValue = (id: string, v: string) => {
    setValues((prev) => ({ ...prev, [id]: v }));
    setConfirmed(false); // any edit re-arms the safety confirmation
    resultGenRef.current += 1; // an in-flight AI explanation is now stale (W6)
    // m3/C1: an edit (typed or voice) does NOT clear uncertain/conflict
    // marks — only the explicit "Checked" / conflict-chip / "use typed
    // value" actions below resolve them, so an accidental keystroke or
    // a voice mis-hear can never silently settle a flagged reading.
  };
  const resolveConflict = (a: Analyte, v?: string) => {
    // C1: conflict readings are PRIMARY-unit strings; convert into the
    // currently displayed unit on pick — never write verbatim into an
    // alt-unit field.
    if (v !== undefined) {
      const picked = a.kind === "numeric" ? conflictPickValue(v, a.id, altIndex(a)) : v;
      setValues((prev) => ({ ...prev, [a.id]: picked }));
    }
    const id = a.id;
    setConfirmed(false);
    setConflicts((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };
  const markChecked = (id: string) => {
    setConfirmed(false); // m2: checking re-arms the confirm tick
    setUncertainIds((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const openPanel = (
    panel: LabPanel,
    prefill?: Record<string, string>,
    msg?: string,
    conflictMap?: Record<string, (number | string)[]>,
    uncertainMap?: Record<string, boolean>,
    context?: Partial<PatientContext>,
  ) => {
    stopVoice(); // voice never crosses panels/patients (M5)
    confirmRecorder.current.invalidate(); // late save callbacks cannot stamp here (W5)
    setValues(prefill ?? {});
    setConflicts(conflictMap ?? {});
    // Uncertain marks come ONLY from a photo scan (the model's own
    // certainty); a manual open always starts with none.
    setUncertainIds(uncertainMap ?? {});
    // Patient context (M-4): the band/sex selected on the home screen —
    // or carried from the previous panel of the SAME patient — is kept,
    // not silently wiped. Cross-patient safety comes from the explicit
    // "New scan" reset (band guard re-armed, sex/label/session cleared)
    // plus the band guard itself: results stay blocked until the band
    // has been tapped for this patient. A queued scan passes its stored
    // context with bandTouched=false so the band is re-confirmed.
    // Exact age travels with the context or not at all: a context
    // that carries ageDays (even null) replaces the field; a manual
    // open (no context) keeps the current patient's exact age.
    const ctxAge = context?.ageDays !== undefined
      ? (context.ageDays !== null && isValidAgeDays(context.ageDays)
          ? context.ageDays : null)
      : undefined;
    if (context) {
      if (context.band) setBand(context.band);
      if (context.sex) setSex(context.sex);
      if (context.patientLabel !== undefined) setPatientLabel(context.patientLabel);
      if (context.bandTouched !== undefined) setBandTouched(context.bandTouched);
      if (ctxAge !== undefined) applyExactAge(ctxAge);
    }
    // loop11 W3: stamp the grid with the context it opens under.
    gridContextRef.current = {
      band: context?.band ?? contextRef.current.band,
      sex: context?.sex ?? contextRef.current.sex,
      patientLabel: context?.patientLabel ?? contextRef.current.patientLabel,
      bandTouched: context?.bandTouched ?? contextRef.current.bandTouched,
      ageDays: ctxAge !== undefined ? ctxAge : contextRef.current.ageDays,
    };
    setUnitSel({});
    lastSavedRef.current = "";
    savedEntryRef.current = null;
    setExcludeEntryTs([]);
    resultGenRef.current += 1;
    setReminderMsg(null);
    setConfirmed(false);
    setScanMsg(msg ?? null);
    setScreen({ kind: "input", panel });
  };

  /** Turn a successful scan response into the confirm grid.
   *  Returns false when the panel cannot be identified (queue keeps it).
   *  loop7 W1: the result lands under the PICK-TIME context snapshot
   *  (band/sex/label/bandTouched), never whatever context is current
   *  when the up-to-200 s scan returns; typed values entered meanwhile
   *  are merged (same panel) or stashed restorable (another panel),
   *  never wiped. */
  const applyScanResponse = (
    r: ScanResponse,
    panel: LabPanel | null,
    context?: Partial<PatientContext>,
  ): "opened" | "unidentified" | "empty" | "refused-full" => {
    const target = panel ?? LAB_PANELS.find((x) => x.id === r.detectedPanel);
    if (!target) {
      const note = droppedReadingsNote(
        r.droppedUnknownKeys, r.droppedUnknownKeyNames, r.droppedReadingKeys,
        r.droppedReadingCount);
      setScanMsg(`The scan could not identify the report type.${note ? ` ${note}.` : ""} Pick the panel yourself below, or scan again — manual entry always works.`);
      return "unidentified";
    }
    const mismatch =
      panel && r.detectedPanel && r.detectedPanel !== panel.id
        ? LAB_PANELS.find((x) => x.id === r.detectedPanel)
        : undefined;
    const applied = applyScanCore(target, r);
    // loop8 W4: zero usable readings is a failed extraction, never
    // "Photo read complete" over an empty grid. Typed work and the
    // current screen are untouched here; the caller preserves them.
    if (applied.usableCount === 0) {
      setScanMsg(
        `Nothing could be read from that scan for ${target.title} — no usable values were extracted${emptyExtractionDetail(applied)}. It was NOT opened as a completed result. Rescan the report (check the photo is sharp and the right panel is picked), or type the values manually — manual entry works fully.`,
      );
      lastEmptyDetailRef.current = emptyExtractionDetail(applied);
      return "empty";
    }
    // Intervening typed entry, read LIVE at landing time.
    const liveScreen = screenRef.current;
    const liveValues = valuesRef.current;
    const typedPanel =
      liveScreen.kind === "input" || liveScreen.kind === "results"
        ? liveScreen.panel
        : lastInputPanelRef.current;
    const hasTyped = Object.values(liveValues).some((v) => v.trim() !== "");
    // loop9 W2: marks-only live grid counts as work too; loop10:
    // unitSel-only counts as work (alt units belong to that grid).
    const hasMarks =
      Object.keys(conflictsRef.current).length > 0 ||
      Object.keys(uncertainRef.current).length > 0;
    const hasWork = hasTyped || hasMarks ||
      Object.keys(unitSelRef.current).length > 0;
    // loop10 W1: merge binds panel AND patient context. Same panel
    // under a changed band/sex/label is another patient's work —
    // stash it labelled, never merge it under the pick-time patient.
    const decision = scanLandingDecision({
      livePanelId: typedPanel?.id ?? null,
      targetPanelId: target.id,
      liveContext: liveGridContext(),
      scanContext: context,
      hasWork,
    });
    let prefill = applied.prefill;
    let mergeNote = "";
    let mergedMarks = { conflicts: applied.conflicts, uncertain: applied.uncertain };
    if (decision === "merge") {
      // Union live amber/conflict marks — a prior scan's marks the
      // new scan did not read never become exact (W2).
      mergedMarks = mergeScanMarks(
        applied.conflicts, applied.uncertain,
        conflictsRef.current, uncertainRef.current,
      );
      if (hasMarks)
        mergeNote += " Amber/conflict marks from your previous entry were kept — check those values too.";
      if (hasTyped) {
        const merged = mergeTypedIntoPrefill(target, applied.prefill, liveValues, unitSelRef.current);
        prefill = merged.prefill;
        if (merged.preserved > 0)
          mergeNote += ` ${merged.preserved} value(s) you had typed that the scan did not read were kept — check them too.`;
        if (merged.overwritten.length > 0)
          mergeNote += ` ⚠ The scan replaced ${merged.overwritten.length} value(s) you had typed (${merged.overwritten.join(", ")}) with its own reading — compare those against the printed report.`;
        if (merged.droppedMalformed.length > 0)
          mergeNote += ` ⚠ ${merged.droppedMalformed.length} typed value(s) could not be kept because they were not valid results (${merged.droppedMalformed.join(", ")}) — re-enter them if they belong on this report.`;
      }
    } else if (decision === "stash" && typedPanel) {
      const captured = captureLiveGrid();
      const outcome = captured ? pushStash(captured) : "added";
      if (outcome === "refused-full") {
        // loop10 W2: a refused stash BLOCKS the landing — the live
        // grid stays exactly as-is; nothing is opened over it.
        setScanMsg(
          `⚠ The scan was read but NOT opened: your current ${typedPanel.title} entry could not be preserved because the preserved-entry list is full, and opening the scan would have wiped it. Your current grid is unchanged below. Restore or discard a preserved entry from the banner, then scan/send this report again.`,
        );
        return "refused-full";
      }
      mergeNote += ` Your typed ${typedPanel.title} entry was preserved — restore it from the banner above the confirm grid; it was NOT deleted or merged into this report.`;
    }
    // loop10 W1: unitSel survives only on a same-panel, same-context
    // merge, and only for still-empty fields — never across panels.
    const keepUnitSel = preservedUnitSel(
      prefill, unitSelRef.current, decision === "merge");
    mergeNote += otherWorkNote();
    const liveCtx = contextRef.current;
    const contextRestored =
      context &&
      ((context.band && context.band !== liveCtx.band) ||
        (context.sex && context.sex !== liveCtx.sex) ||
        (context.ageDays !== undefined &&
          (context.ageDays ?? null) !== (liveCtx.ageDays ?? null)) ||
        (context.patientLabel !== undefined && context.patientLabel !== liveCtx.patientLabel));
    const hasConflicts = Object.keys(mergedMarks.conflicts).length > 0;
    const nUncertain = Object.keys(mergedMarks.uncertain).length;
    openPanel(
      target,
      prefill,
      (mismatch
        ? `⚠ Report-type mismatch: you scanned as “${panel!.title}” but the reader identified “${mismatch.title}”. Values below are only those matching ${panel!.title} — this may be the wrong report type; go back and pick the correct panel if so. CHECK every value against the printed report.`
        : panel
          ? "Photo read complete — CHECK every value against the printed report, correct anything wrong, then confirm below."
          : `Report detected as “${target.title}” — if that is wrong, go back and pick the panel yourself. CHECK every value against the printed report before confirming.`) +
        (contextRestored
          ? " Opened under the patient context from when the photo was picked — band/sex/exact-age/label changes made while it was reading were not applied to this report; check the context above."
          : "") +
        mergeNote +
        (hasConflicts ? " Some values were read differently on different photos — they are highlighted below (readings are labelled in the primary unit)." : "") +
        (applied.conversionNotes.length ? ` Units converted from the printed report: ${applied.conversionNotes.join("; ")}. ` : "") +
        (applied.rejectedNotes.length ? ` NOT prefilled (unit unknown or not read — enter manually): ${applied.rejectedNotes.join("; ")}.` : "") +
        (applied.droppedNotes.length ? ` ${applied.droppedNotes.join("; ")}.` : "") +
        (nUncertain > 0 ? ` ${nUncertain} value(s) are marked amber — check those readings AND their printed units against the report.` : ""),
      mergedMarks.conflicts,
      mergedMarks.uncertain,
      context,
    );
    setUnitSel(keepUnitSel);
    return "opened";
  };

  /** Panel-picker tap (loop10 W2): never a silent wipe. A live grid
   *  for the same panel+context resumes; any other live grid is
   *  stashed labelled first, and a full stash refuses the navigation
   *  with the grid preserved. */
  const openPanelFromPicker = (panel: LabPanel) => {
    const captured = captureLiveGrid();
    if (!captured) { openPanel(panel); return; }
    // loop11 W3: captured.context is the grid's REAL stamp (context
    // it was entered under), compared against the current home
    // context. A home band/sex/label change since entry means the
    // grid does NOT resume under the new context (confirm tick was
    // already reset by the home chips) — it is stashed labelled
    // with its own context and a fresh grid opens.
    if (captured.panel.id === panel.id &&
        scanContextsMatch(captured.context, contextRef.current)) {
      setScanMsg("Your typed entry for this panel is still here — nothing was cleared.");
      goScreen({ kind: "input", panel });
      return;
    }
    const outcome = pushStash(captured);
    if (outcome === "refused-full") {
      setScanMsg(
        `⚠ ${panel.title} was NOT opened: your current ${captured.panel.title} entry could not be preserved because the preserved-entry list is full, and opening another panel would have wiped it. Your entry is unchanged — restore or discard a preserved entry from the banner, or go back to your entry, then try again.`,
      );
      return;
    }
    openPanel(panel, {}, captured.panel.id === panel.id
      ? `The patient context changed since that ${captured.panel.title} entry was typed, so it was preserved under its original context — restore it from the banner; it was NOT deleted or re-labelled. This is a fresh grid under the current context.`
      : `Your typed ${captured.panel.title} entry was preserved — restore it from the banner; it was NOT deleted.`);
  };

  const proceedScan = async (
    payload: ScanPayload,
    panel: LabPanel | null,
    context?: ScanContext,
  ) => {
    // Single-flight across ALL scan paths (loop4 W6): a direct scan
    // racing another direct scan or a queued send is refused, so no
    // result can silently overwrite/discard another.
    if (!scanGate.current.tryAcquire("direct")) {
      setScanMsg("A scan is already reading — wait for it to open before starting another. Nothing was sent twice.");
      return;
    }
    setScanning(true);
    setScanMsg(null);
    const startPatientGen = patientGenRef.current;
    // loop10 M3: cancel stays live through the post-timeout enqueue
    // await (requestScan clears its own registration when it settles).
    let cancelRequested = false;
    const registerCancel = (c: (() => void) | null) => {
      scanCancelRef.current = () => { cancelRequested = true; c?.(); };
    };
    // Failure must never wipe typed values (loop6 W4): with typed
    // values on this panel, only the message changes; the grid, unit
    // selections, conflicts and uncertain marks all stay exactly as-is.
    const failOpen = (msg: string) => {
      if (!panel) {
        setScanMsg(msg);
        return;
      }
      // Live typed state at landing (loop7 W1): same-panel typed grid
      // stays exactly as-is; another panel's typed entry is stashed,
      // and the scan panel reopens with its pick-time typed values
      // under the pick-time context.
      const liveScreen = screenRef.current;
      const liveValues = valuesRef.current;
      const typedPanel =
        liveScreen.kind === "input" || liveScreen.kind === "results"
          ? liveScreen.panel
          : lastInputPanelRef.current;
      const hasTyped = Object.values(liveValues).some((v) => v.trim() !== "");
      const hasMarks =
        Object.keys(conflictsRef.current).length > 0 ||
        Object.keys(uncertainRef.current).length > 0;
      const hasWork = hasTyped || hasMarks ||
        Object.keys(unitSelRef.current).length > 0;
      // loop10 W1: same panel is not enough — the live grid stays
      // only under the SAME patient context as the scan.
      const decision = scanLandingDecision({
        livePanelId: typedPanel?.id ?? null,
        targetPanelId: panel.id,
        liveContext: liveGridContext(),
        scanContext: context,
        hasWork,
      });
      if (decision === "merge") {
        setScanMsg(`${msg} Your typed values are unchanged below — nothing was cleared.`);
        setConfirmed(false);
        if (!(liveScreen.kind === "input" && liveScreen.panel.id === panel.id))
          goScreen({ kind: "input", panel });
        return;
      }
      if (decision === "stash" && typedPanel) {
        const captured = captureLiveGrid();
        const outcome = captured ? pushStash(captured) : "added";
        if (outcome === "refused-full") {
          // loop10 W2: refused stash blocks reopening too — the
          // live grid is preserved exactly as-is.
          setScanMsg(`${msg} ⚠ Your current ${typedPanel.title} entry could not be preserved (preserved-entry list full), so the scan panel was NOT reopened over it — your grid is unchanged. Restore or discard a preserved entry first.`);
          return;
        }
        openPanel(
          panel,
          context?.typedValues ?? {},
          `${msg} Your typed ${typedPanel.title} entry was preserved — restore it from the banner; it was NOT deleted.`,
          {},
          {},
          context,
        );
        if (context?.typedUnitSel) setUnitSel(context.typedUnitSel);
        return;
      }
      openPanel(panel, context?.typedValues ?? {}, msg, {}, {}, context);
      if (context?.typedUnitSel) setUnitSel(context.typedUnitSel);
    };
    try {
      const r = await requestScan(payload, panel, registerCancel);
      if (r.error === QUOTA_CODE || r.code === QUOTA_CODE) throw quotaError();
      if (r.error) throw new Error(r.error);
      if (patientGenRef.current !== startPatientGen) {
        // loop9 M2: New patient was tapped while reading — the old
        // patient's result goes to the labelled preserved-entry
        // holding banner, never hijacks the new patient's screen.
        const target = panel ?? LAB_PANELS.find((x) => x.id === r.detectedPanel);
        const applied = target ? applyScanCore(target, r) : null;
        if (target && applied && applied.usableCount > 0 && context) {
          const outcome = pushStash({
            panel: target, values: applied.prefill, unitSel: {},
            conflicts: applied.conflicts, uncertainIds: applied.uncertain,
            context: { band: context.band, sex: context.sex,
              patientLabel: context.patientLabel, bandTouched: context.bandTouched,
              ageDays: context.ageDays },
          });
          setScanMsg(outcome === "refused-full"
            ? `A scan for the previous patient finished after New patient, but the preserved-entry list is full so it could NOT be held — rescan that report for that patient.${stashRefusalNote(outcome)}`
            : "A scan for the previous patient finished after you tapped New patient — it was NOT opened over this patient. It is held in the preserved-entry banner with its patient context; restore it only for that patient.");
        } else {
          setScanMsg("A scan for the previous patient finished after you tapped New patient and could not be identified/held — it was NOT opened over this patient. Rescan that report for that patient.");
        }
        return;
      }
      const outcome = applyScanResponse(r, panel, context); // pick-time snapshot (W1)
      if (outcome === "empty" && panel) {
        // Preserve typed work exactly like a scan failure (W4).
        // loop11 M2: dropped/rejected names travel into failOpen —
        // its message must not overwrite them.
        failOpen(
          `Nothing could be read from that scan for ${panel.title} — no usable values were extracted${lastEmptyDetailRef.current}, so it was NOT opened as a completed result. Rescan the report or type the values manually.`,
        );
      }
    } catch (e) {
      const code = e && typeof e === "object" ? (e as { code?: string }).code : undefined;
      if (isCancelledError(e) || patientGenRef.current !== startPatientGen) {
        // Cancelled / superseded by New patient: never queue, never
        // reopen the old patient's panel (M2/M6).
        setScanMsg("Scan cancelled on this device — it was not queued and nothing was opened. The scan service may already have processed it and used quota.");
      } else if (code === "BYOK_STORAGE_FAILED") {
        failOpen("⚠ Your saved Gemini key could not be read from this device (storage failed), so the scan was NOT sent on the shared key. Check device storage / Lab settings, or type the values manually — manual entry works fully.");
      } else if (isQuotaError(e)) {
        failOpen(lt(lang, "quotaMsg"));
      } else if (isBadKeyError(e)) {
        failOpen(BAD_KEY_MSG);
      } else if (isEmptyScanError(e)) {
        failOpen(
          `Nothing could be read from that scan — no usable values were extracted, so it was NOT opened as a completed result and was not queued.${emptyScanNote(e)} Rescan the report (sharp photo, correct panel) or type the values manually — manual entry works fully.`,
        );
      } else if (isTimeoutError(e) || isNetworkError(e)) {
        // Offline / unreachable — queue the REDACTED scan on this device
        // only, under the context captured at pick time (loop6 M4);
        // sent only on explicit "Send now" — never auto-drained.
        const ctx = context ?? { band, sex, patientLabel, bandTouched, ageDays: exactAgeDays, panelId: panel?.id ?? null, typedValues: {}, typedUnitSel: {} };
        const res = await enqueueScanChecked({
          panelId: panel ? panel.id : null,
          band: ctx.band,
          sex: ctx.sex,
          patientLabel: ctx.patientLabel.trim() || undefined,
          ageDays: ctx.ageDays ?? undefined,
          images: "images" in payload ? payload.images : [],
          pdf: "pdf" in payload ? payload.pdf : undefined,
        }).catch(() => null);
        // loop10 M3: Cancel / New patient during the enqueue await
        // is rechecked before failOpen can reopen the old panel. A
        // just-queued (non-duplicate) copy is removed again; a
        // pre-existing duplicate is left alone.
        if (cancelRequested || patientGenRef.current !== startPatientGen) {
          if (res?.ok && !res.duplicate) {
            const newest = res.queue[0];
            if (newest) {
              const next = await removeQueuedScan(newest.id).catch(() => null);
              if (next) setPending(next);
            }
          } else if (res?.ok) setPending(res.queue);
          setScanMsg("Scan cancelled on this device — it was not opened and the old patient's panel was not reopened.");
          return;
        }
        if (res?.ok) {
          sessionWrittenRef.current.queue = true;
          queueLoadTokenRef.current += 1;
          setPending(res.queue);
          failOpen(
            isTimeoutError(e)
              ? `The scan timed out — the scan service may already have processed it and used quota, so this is NOT simply "no connection". It is saved under Pending scans${res.duplicate ? " (already there — no duplicate copy was made)" : ""}; sending it again may duplicate the scan and use quota again. Manual entry below works fully meanwhile.`
              : res.duplicate
                ? "No connection — this exact scan is already saved under Pending scans, so no duplicate copy was made. Tap Send now there when you are back online."
                : lt(lang, "queuedOfflineMsg"),
          );
        } else {
          failOpen(
            isTimeoutError(e)
              ? `The scan timed out (the service may already have processed it and used quota) and it could NOT be saved to Pending scans — ${res?.message ?? "device storage failed"}. It is not saved anywhere. Manual entry below works fully — type the values from the report.`
              : `You appear to be offline and the scan could NOT be saved to Pending scans — ${res?.message ?? "device storage failed"}. It is not saved anywhere. Manual entry below works fully — type the values from the report.`,
          );
        }
      } else {
        failOpen("Photo scan is unavailable right now (it needs internet and the scan service switched on). Manual entry below works fully — type the values from the report.");
      }
    } finally {
      scanCancelRef.current = null;
      setScanning(false);
      scanGate.current.release("direct");
    }
  };

  /** Send one queued scan (W4): single-flight, panel identified
   *  BEFORE removal, removal failure keeps it queued unopened. */
  const sendQueued = async (item: QueuedScan): Promise<boolean> => {
    if (prepRef.current) {
      setQueueMsg("A report is being prepared (photo pick / hide identity) — finish or cancel that first, then send the pending scan. Nothing was sent.");
      return false;
    }
    if (scanGate.current.busy) {
      setQueueMsg("Another scan is already reading — wait for it to open, then send the next one.");
      return false;
    }
    setSendingId(item.id);
    const startPatientGen = patientGenRef.current;
    let applyRefusedFull = false;
    let emptyDetail = "";
    let restoreFailReason = ""; // loop12 M2: named put-back failure
    let cancelRequested = false; // loop11 m3: cancel during removal
    const panel = item.panelId ? LAB_PANELS.find((x) => x.id === item.panelId) ?? null : null;
    try {
      const outcome = await queueGate.current.send(item, {
        request: async () =>
          requestScan(item.pdf ? { pdf: item.pdf } : { images: item.images }, panel,
            (c) => {
              // Keep cancel live through removal/apply (loop11 m3):
              // requestScan clears its registration when it settles,
              // but the gate rechecks this flag before opening.
              scanCancelRef.current = () => { cancelRequested = true; c?.(); };
            }),
        isCancelled: () => cancelRequested,
        identify: (r) => panel ?? LAB_PANELS.find((x) => x.id === r.detectedPanel) ?? null,
        // Removal only after successful apply-core validation (W4):
        // an empty extraction keeps the pending report.
        validate: (r, target) => {
          const applied = applyScanCore(target, r as ScanResponse);
          if (applied.usableCount === 0)
            emptyDetail = emptyExtractionDetail(applied) ? `${emptyExtractionDetail(applied)}.` : "";
          return applied.usableCount > 0;
        },
        remove: async (id) => {
          const next = await removeQueuedScan(id);
          if (next) {
            sessionWrittenRef.current.queue = true;
            queueLoadTokenRef.current += 1;
            setPending(next); // null = removal NOT saved (W7)
          }
          return next;
        },
        apply: (r, target) => {
          // New patient during the send: do not open; gate restores
          // the queue entry (M2 + m1).
          if (patientGenRef.current !== startPatientGen) return false;
          const appliedOutcome = applyScanResponse(r as ScanResponse, target, {
            band: item.band,
            sex: item.sex ?? "unspecified",
            patientLabel: item.patientLabel ?? "",
            // Exact age queued with the scan reopens with it; band
            // re-confirmation (tap the derived band chip) keeps it.
            ageDays: item.ageDays ?? null,
            bandTouched: false,
          });
          // loop10 W2: stash-full landing refused — gate restores
          // the queue entry; message below names the real reason.
          applyRefusedFull = appliedOutcome === "refused-full";
          return appliedOutcome === "opened";
        },
        restore: async (it) => {
          // loop11 W1/m3 + loop12 M2: put back with original
          // id/timestamp/order, payload identity checked, failure
          // reason named (expired/full/conflict/storage).
          const r = await restoreQueuedScanChecked(it);
          if (r.ok) {
            sessionWrittenRef.current.queue = true;
            queueLoadTokenRef.current += 1;
            setPending(r.queue);
            return r.queue;
          }
          restoreFailReason = r.message;
          return null;
        },
      });
      if (outcome === "opened") return true;
      if (outcome === "restore-failed") {
        // loop11 W1 + loop12 W1/M2 + loop13 m2/W1: payload ADDED
        // to the hold list (a second failure never overwrites an
        // earlier hold) and persisted on-device — never claim it
        // stays under Pending scans, name the real reason (expiry
        // included), and if the hold list is full or the persist
        // write did not land, say so instead of claiming it is held.
        const held = await holdRestoreFailedScan(item);
        const notHeld = held.save !== null &&
          (held.save.droppedSessionExpired > 0 || held.save.droppedSessionInvalid > 0) &&
          !held.save.finalHolds.some((h) => h.id === item.id && h.ts === item.ts);
        const msg = notHeld
          ? `⚠ That pending scan was read but NOT opened, and it could NOT be put back under Pending scans — ${restoreFailReason || "device storage failed or Pending scans is full"}. It also could NOT be held in the banner (${held.save!.droppedSessionExpired > 0 ? "expired under the 30-day retention limit" : "in a form that can no longer be stored"}) — rescan the report.`
          : held.outcome === "refused-full"
          ? `⚠ That pending scan was read but NOT opened, and it could NOT be put back under Pending scans — ${restoreFailReason || "device storage failed or Pending scans is full"}. The held-scan list is also full (${holdLimitLabel}), so this report could NOT be held and no earlier hold was deleted to make room — rescan the report.`
          : `⚠ That pending scan was read but NOT opened, and it could NOT be put back under Pending scans — ${restoreFailReason || "device storage failed or Pending scans is full"}. The report is held in the banner (shown on every Lab Scan screen) — tap “Put it back” there to retry, or rescan the report.${held.save && !held.save.ok ? (held.save.backupSaved ? " It is saved in a backup held list on this device because the main held store could not be written." : held.save.shownSaved ? ` It is saved on this device in the held list, so leaving Lab Scan will not lose it — but ${poolRiskNote(held.save.preservedAtRiskValid, held.save.preservedAtRiskUnreadable)}` : " ⚠ Saving the held list on this device failed — it is held ONLY in the banner and will be lost if you leave/reload.") : ""}`;
        setQueueMsg(msg);
        setHoldMsg(msg);
      }
      else if (outcome === "cancelled")
        setQueueMsg("Scan cancelled on this device — it stays under Pending scans and was not opened. The scan service may already have processed it and used quota.");
      else if (applyRefusedFull)
        setQueueMsg("⚠ That pending scan was read but NOT opened: your current entry could not be preserved because the preserved-entry list is full, and opening it would have wiped your grid. Your grid is unchanged and the scan stays under Pending scans — restore or discard a preserved entry, then send it again.");
      else if (outcome === "empty")
        setQueueMsg(patientGenRef.current !== startPatientGen
          ? "That pending scan finished after you tapped New patient — it was NOT opened over this patient and stays under Pending scans. Send it again when you are ready for that patient."
          : `Nothing could be read from that scan — no usable values were extracted, so it was NOT opened and it stays under Pending scans.${emptyDetail} Rescan the report or pick the panel and enter manually; delete the pending scan when you no longer need it.`);
      else if (outcome === "timeout")
        setQueueMsg("That scan timed out — the scan service may already have processed it and used quota. It stays under Pending scans; sending it again may duplicate the scan and use quota again.");
      else if (outcome === "unidentified")
        setQueueMsg("That scan could not identify the report type — it stays under Pending scans; rescan it or pick the panel and enter manually.");
      else if (outcome === "remove-failed")
        setQueueMsg("The scan was read but could not be removed from the queue, so it was not opened (to avoid a duplicate). It stays under Pending scans — try again.");
      else if (outcome === "busy")
        setQueueMsg("Another queued scan is sending — wait for it to open, then send the next one.");
      else if (outcome === "quota")
        setQueueMsg(`${lt(lang, "quotaMsg")} The scan stays under Pending scans on this device.`);
      else if (outcome === "bad-key")
        setQueueMsg(`${BAD_KEY_MSG} The scan stays under Pending scans on this device.`);
      else
        setQueueMsg("Still unreachable — the scan stays under Pending scans on this device.");
      return false;
    } catch (e) {
      setQueueMsg(
        isCancelledError(e)
          ? "Scan cancelled on this device — it stays under Pending scans and was not opened. The scan service may already have processed it and used quota."
          : isQuotaError(e)
          ? lt(lang, "quotaMsg")
          : isBadKeyError(e)
            ? BAD_KEY_MSG
            : isEmptyScanError(e)
              ? `Nothing could be read from that scan — it stays under Pending scans.${emptyScanNote(e)} Rescan or enter manually.`
              : isTimeoutError(e)
                ? "That scan timed out — it may already have been processed and used quota. It stays under Pending scans; resending may duplicate it."
                : "Still unreachable — the scan stays under Pending scans on this device.",
      );
      return false;
    } finally {
      scanCancelRef.current = null;
      setSendingId(null);
    }
  };

  // W5: the offline queue is NEVER auto-drained into the confirm grid.
  // Auto-opening hijacked the screen cross-patient and discarded all
  // but the last queued result. On reconnect the clinician is told
  // scans are pending (home screen) and sends each explicitly.
  useEffect(() => {
    const g: any = globalThis as any;
    if (Platform.OS === "web" && g.window?.addEventListener) {
      const onOnline = () => {
        const token = queueLoadTokenRef.current;
        loadQueueResult()
          .then((r) => {
            if (token !== queueLoadTokenRef.current) return; // stale vs session write
            if (r.loadFailed) {
              setQueueMsg("Back online, but Pending scans could not be read from this device — the queue may not be empty; nothing was deleted.");
              return;
            }
            setPending(r.items);
            if (r.items.length > 0)
              setQueueMsg(
                `Back online — ${r.items.length} pending scan(s) ready below. Tap "Send now" on each when you are ready; nothing opens automatically.`,
              );
          })
          .catch(() => {});
      };
      g.window.addEventListener("online", onOnline);
      return () => g.window.removeEventListener("online", onOnline);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const prepBusy = prepActive || !!(qualityWarn || redact || pdfPending);
  const runScan = (panel: LabPanel | null) => {
    if (!AI_PHOTO_FEATURES_ENABLED) return; // v1: photo scanning off
    if (scanGate.current.busy || scanning || sendingId !== null) {
      setScanMsg("A scan is already reading — wait for it to open before starting another.");
      return;
    }
    // Preparation in-flight guard FROM THE FIRST TAP (loop8 W1): the
    // guard is acquired before the file dialog opens, so a second
    // pick / queued send / new-patient during the dialog, FileReader
    // or quality check can never overwrite the first report.
    if (prepRef.current) {
      setScanMsg("A report is already being prepared (photo pick / quality check / hide identity / PDF confirmation) — finish or cancel that one first; it was NOT replaced.");
      return;
    }
    const prepId = ++prepSeqRef.current;
    prepRef.current = { id: prepId };
    setPrepActive(true);
    const isCurrent = () => prepRef.current?.id === prepId;
    // Patient context + panel + typed entry captured at PICK time
    // (M4/W1), not enqueue/landing time.
    const context: ScanContext = {
      band, sex, patientLabel, ageDays: exactAgeDays, bandTouched,
      panelId: panel?.id ?? null,
      typedValues: panel && screen.kind === "input" && screen.panel.id === panel.id ? { ...values } : {},
      typedUnitSel: panel && screen.kind === "input" && screen.panel.id === panel.id ? { ...unitSel } : {},
    };
    const started = pickScanFiles(async (files, warning) => {
      if (!isCurrent()) return; // cancelled/superseded — discard stale
      if (warning) {
        endPrep(prepId);
        setScanMsg(warning); // M3: refused pick, reason shown
        return;
      }
      const pdfFile = files.find((f) => f.kind === "pdf");
      if (pdfFile) {
        // PDFs cannot be blacked out in-app — the user confirms the honest
        // privacy note before anything is sent
        setPdfPending({ prepId, dataUrl: pdfFile.dataUrl, panel, context });
        return;
      }
      const urls = files.filter((f) => f.kind === "image").map((f) => f.dataUrl);
      if (urls.length === 0) { endPrep(prepId); return; }
      // client-side quality gate on every photo before anything leaves
      const reasons: string[] = [];
      for (const u of urls) {
        const q = await checkPhotoQuality(u);
        if (!isCurrent()) return; // cancelled during quality check
        if (q.status === "warn") reasons.push(...q.reasons);
      }
      if (!isCurrent()) return;
      if (reasons.length > 0) {
        setQualityWarn({ prepId, dataUrls: urls, panel, reasons: [...new Set(reasons)], context });
        return;
      }
      // then the mandatory hide-identity step, one photo at a time — only
      // the redacted, downscaled copies produced there are ever sent
      setRedact({ prepId, queue: urls, done: [], panel, context });
    }, () => {
      // Picker cancelled: release the guard, nothing was picked.
      if (isCurrent()) endPrep(prepId);
    });
    if (!started) {
      endPrep(prepId);
      setScanMsg("Photo scan runs in the web version of the app. On this device, pick a panel and use manual entry — it works fully.");
    }
  };

  const startVoice = (a: Analyte) => {
    // Tapping the listening field's mic stops it; tapping ANOTHER
    // field's mic stops the first and starts that one (loop6 m2).
    if (listeningId === a.id) {
      voiceGenRef.current += 1;
      voiceSession.current?.stop();
      voiceSession.current = null;
      setListeningId(null);
      return;
    }
    if (!speechSupported()) {
      setVoiceMsg(lt(lang, "voiceUnsupported"));
      return;
    }
    voiceGenRef.current += 1;
    const gen = voiceGenRef.current;
    voiceSession.current?.stop();
    voiceSession.current = null;
    setVoiceMsg(null);
    const unit = displayUnit(a);
    // Bound to THIS panel + patient context (loop7 M5): even if a
    // navigation path missed stopVoice, the transcript cannot land
    // in another panel/patient with the same analyte id.
    const boundPanelId = screen.kind === "input" ? screen.panel.id : null;
    const boundCtx = { ...contextRef.current };
    const boundUnitIdx = altIndex(a); // W5: bound to the field's unit
    const session = startVoiceEntry(
      (value, transcript) => {
        if (gen !== voiceGenRef.current) return; // stale session (generalize)
        const live = screenRef.current;
        const liveCtx = contextRef.current;
        if (
          live.kind !== "input" || live.panel.id !== boundPanelId ||
          liveCtx.band !== boundCtx.band || liveCtx.sex !== boundCtx.sex ||
          (liveCtx.ageDays ?? null) !== (boundCtx.ageDays ?? null) ||
          liveCtx.patientLabel !== boundCtx.patientLabel ||
          (unitSelRef.current[a.id] ?? -1) !== boundUnitIdx
        ) {
          setVoiceMsg("Voice result discarded — the panel/patient/unit changed while listening, so nothing was filled in the wrong unit.");
          return;
        }
        // loop21 M2: grid-safe fill (never String(value) exponent/
        // Infinity/ambiguous x.xxx); non-finite refuses outright.
        const gridValue = value !== null ? formatGridDecimal(value, a.id) : null;
        if (gridValue !== null) {
          setValue(a.id, gridValue);
          // Alt-unit reminder (m2): the spoken number lands in the
          // DISPLAYED unit, which may not be the printed unit.
          if (unit !== a.unit)
            setVoiceMsg(`Voice filled ${a.name} as ${gridValue} ${unit} (the field's current unit — the report may print ${a.unit}; check before confirming).`);
        } else {
          setVoiceMsg(
            `Voice did not hear a clear number for ${a.name}${transcript ? ` (heard “${transcript}”)` : ""} — nothing was filled; type it or try again.`,
          );
        }
      },
      () => {
        if (gen === voiceGenRef.current) setListeningId(null);
      },
      { ambiguousDotThousands: isAmbiguousDotThousands(a.id) },
    );
    if (session) {
      voiceSession.current = session;
      setListeningId(a.id);
      // loop9 M3 disclosure at the mic: browser speech recognition
      // (Chrome sends audio to Google's speech service).
      setVoiceMsg("Listening — voice uses your browser's speech recognition (in Chrome, audio is sent to Google's speech service). Speak only the number, never a patient name.");
    } else {
      setVoiceMsg(lt(lang, "voiceUnsupported"));
    }
  };

  const renderQualityWarn = () =>
    qualityWarn ? (
      <CBox
        isDark={isDark}
        color="#D97706"
        title={lt(lang, "photoQualityTitle")}
        items={qualityWarn.reasons}
        text={undefined}
      />
    ) : null;

  const qualityWarnButtons = () =>
    qualityWarn ? (
      <View style={{ flexDirection: "row", gap: 8 }}>
        <TouchableOpacity
          onPress={() => { const pw = qualityWarn; setQualityWarn(null); endPrep(pw.prepId); runScan(pw.panel); }}
          activeOpacity={0.8}
          style={{ flex: 1, backgroundColor: "#D97706", borderRadius: 12, padding: 13, alignItems: "center" }}
        >
          <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: "#FFF" }}>{lt(lang, "retake")}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => { const pw = qualityWarn; setQualityWarn(null); setRedact({ prepId: pw.prepId, queue: pw.dataUrls, done: [], panel: pw.panel, context: pw.context }); }}
          activeOpacity={0.8}
          style={{ flex: 1, backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 13, alignItems: "center" }}
        >
          <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: p.tp }}>{lt(lang, "useAnyway")}</Text>
        </TouchableOpacity>
      </View>
    ) : null;

  const renderRedact = () =>
    redact ? (
      <View style={{ gap: 8 }}>
        {redact.queue.length > 1 ? (
          <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: p.tp }}>
            Photo {redact.done.length + 1} of {redact.queue.length} — hide the identity on each photo
          </Text>
        ) : null}
        <LabRedact
          key={`${redact.prepId}:${redact.done.length}:${redact.queue[redact.done.length]?.length ?? 0}`}
          isDark={isDark}
          lang={lang}
          dataUrl={redact.queue[redact.done.length]}
          onDone={(finalUrl) => {
            const rd = redact;
            if (prepRef.current?.id !== rd.prepId) return; // stale prep
            const done = [...rd.done, finalUrl];
            if (done.length >= rd.queue.length) {
              setRedact(null);
              endPrep(rd.prepId);
              proceedScan({ images: done }, rd.panel, rd.context);
            } else {
              setRedact({ prepId: rd.prepId, queue: rd.queue, done, panel: rd.panel, context: rd.context });
            }
          }}
          onCancel={() => { const rd = redact; setRedact(null); endPrep(rd.prepId); }}
        />
      </View>
    ) : null;

  const renderPdfPending = () =>
    pdfPending ? (
      <View style={{ gap: 8 }}>
        <CBox isDark={isDark} color="#D97706" title={lt(lang, "pdfTitle")} text={lt(lang, "pdfNote")} />
        <View style={{ flexDirection: "row", gap: 8 }}>
          <TouchableOpacity
            onPress={() => { const pp = pdfPending; setPdfPending(null); endPrep(pp.prepId); proceedScan({ pdf: pp.dataUrl }, pp.panel, pp.context); }}
            activeOpacity={0.8}
            style={{ flex: 1, backgroundColor: ACCENT, borderRadius: 12, padding: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 }}
          >
            <Feather name="file-text" size={16} color="#FFF" />
            <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: "#FFF" }}>{lt(lang, "pdfSend")}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => { const pp = pdfPending; setPdfPending(null); endPrep(pp.prepId); }}
            activeOpacity={0.8}
            style={{ flex: 1, backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 13, alignItems: "center" }}
          >
            <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: p.tp }}>{lt(lang, "cancelWord")}</Text>
          </TouchableOpacity>
        </View>
      </View>
    ) : null;

  /** Optional exact-age field (home + grid). Valid age derives the
   *  band and flags use HL exact-age limits where HL gives them;
   *  empty keeps the labelled sub-age composite; junk blocks. */
  const renderExactAgeInput = (onGrid: boolean) => (
    <View style={{ marginTop: 10 }}>
      <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: p.tp, marginBottom: 6 }}>
        Exact age (optional — recommended)
      </Text>
      <View style={{ flexDirection: "row", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
        <TextInput
          style={{
            width: 96, color: p.tp, backgroundColor: p.inputBg,
            borderColor: ageError ? "#DC2626" : p.border, borderWidth: ageError ? 2 : 1,
            borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9,
            fontSize: Math.round(15 * ts), fontWeight: "700",
          }}
          value={ageText}
          onChangeText={(v) => onExactAge(v, ageUnit, onGrid)}
          keyboardType="decimal-pad"
          placeholder="e.g. 15"
          placeholderTextColor={p.tm}
        />
        {(["days", "months", "years"] as ExactAgeUnit[]).map((u) => (
          <CChip key={u} isDark={isDark} label={u[0].toUpperCase() + u.slice(1)} color={ACCENT}
            selected={ageUnit === u} onPress={() => onExactAge(ageText, u, onGrid)} />
        ))}
        {ageText.trim() !== "" ? (
          <TouchableOpacity onPress={() => onExactAge("", ageUnit, onGrid)} style={{ padding: 6 }}>
            <Feather name="x" size={16} color={p.tm} />
          </TouchableOpacity>
        ) : null}
      </View>
      {ageError ? (
        <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: "#DC2626", marginTop: 6, lineHeight: Math.round(16 * ts) }}>
          ⚠ {ageError} Results stay blocked until this is fixed or cleared.
        </Text>
      ) : exactAgeDays !== null ? (
        <Text style={{ fontSize: Math.round(11.5 * ts), color: ACCENT, marginTop: 6, lineHeight: Math.round(16 * ts) }}>
          Exact age {formatAgeDays(exactAgeDays)} ({AGE_BANDS.find((b) => b.id === band)?.label} band) — flags use Harriet Lane exact-age limits where HL gives them; any row without one stays labelled “sub-age composite”.
          {exactAgeDays >= 18 * 365.25 ? " Exact-age refinement is paediatric (<18 years) only, so adult rows use the adult band." : ""}
        </Text>
      ) : (
        <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 6, lineHeight: Math.round(16 * ts) }}>
          No exact age — flags use the age-band ranges above, which span several exact ages and are labelled “sub-age composite” where that matters. Enter the exact age (days for a neonate) for HL exact-age limits where available.
        </Text>
      )}
    </View>
  );

  const renderPending = () =>
    AI_PHOTO_FEATURES_ENABLED && pending.length > 0 ? (
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color="#D97706">{lt(lang, "pendingTitle")} · {pending.length}</CTitle>
        {queueMsg ? (
          <Text style={{ fontSize: Math.round(12 * ts), color: "#D97706", marginBottom: 8, lineHeight: Math.round(17 * ts) }}>{queueMsg}</Text>
        ) : null}
        <View style={{ gap: 10 }}>
          {pending.map((item) => {
            const pl = item.panelId ? LAB_PANELS.find((x) => x.id === item.panelId) : null;
            const itemBand = AGE_BANDS.find((b) => b.id === item.band)?.label ?? item.band;
            return (
              <View
                key={item.id}
                style={{
                  flexDirection: "row", alignItems: "center", gap: 10,
                  backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 11,
                }}
              >
                <Feather name="clock" size={17} color="#D97706" />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: p.tp }}>
                    {pl ? pl.title : "Auto-detect report"}
                  </Text>
                  <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 1 }}>
                    {new Date(item.ts).toLocaleString()} · {item.pdf ? "PDF" : `${item.images.length} photo${item.images.length === 1 ? "" : "s"}`} · {itemBand}{item.ageDays !== undefined ? ` · exact age ${formatAgeDays(item.ageDays)}` : ""}{item.sex && item.sex !== "unspecified" ? ` · ${item.sex}` : ""}{item.patientLabel ? ` · ${item.patientLabel}` : ""}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => { setQueueMsg(null); sendQueued(item); }}
                  disabled={sendingId !== null || scanning}
                  activeOpacity={0.8}
                  style={{ backgroundColor: ACCENT, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, opacity: sendingId !== null || scanning ? 0.6 : 1 }}
                >
                  <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: "#FFF" }}>
                    {sendingId === item.id ? lt(lang, "sendingWord") : lt(lang, "sendNow")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    if (queueActionBusyRef.current) return;
                    queueActionBusyRef.current = true;
                    removeQueuedScan(item.id)
                      .then((next) => {
                        if (next) {
                          sessionWrittenRef.current.queue = true;
                          queueLoadTokenRef.current += 1;
                          setPending(next);
                          setQueueMsg(null);
                        } else setQueueMsg("That pending scan could NOT be deleted (device storage failed, or it was already gone) — check the list; it may still be saved on this device.");
                      })
                      .catch(() => setQueueMsg("That pending scan could NOT be deleted (device storage failed) — it is still saved on this device."))
                      .finally(() => { queueActionBusyRef.current = false; });
                  }}
                  disabled={sendingId !== null || scanning}
                  style={{ padding: 7, opacity: sendingId !== null ? 0.4 : 1 }}
                >
                  <Feather name="trash-2" size={16} color="#DC2626" />
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
        <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 10, lineHeight: Math.round(16 * ts) }}>
          Saved only on this device (photos blacked out, or attested by you to show no identifiers; PDFs stored as-is). Nothing sends or opens automatically — tap "Send now" on a scan when you are ready for that patient; each result opens one at a time and the age band must be re-confirmed.
        </Text>
      </CCard>
    ) : null;

  /** loop11 W1 + loop12 W1/M2: queued scans that could not be put
   *  back — a LIST (a second failure never overwrites the first),
   *  rendered on EVERY Lab Scan screen, persisted on-device so
   *  leaving the tool does not lose them. Each hold retries/discards
   *  independently; retry failure names the real reason. */
  const renderRestoreFailed = () => {
    if (restoreFailedScans.length === 0) {
      return holdMsg ? (
        <View style={{ backgroundColor: "#D9770614", borderColor: "#D97706", borderWidth: 1.5, borderRadius: 12, padding: 12, gap: 8 }}>
          <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp, lineHeight: Math.round(17 * ts) }}>
            {holdMsg}
          </Text>
          <TouchableOpacity
            onPress={() => setHoldMsg(null)}
            activeOpacity={0.8}
            style={{ alignSelf: "flex-start", borderColor: "#D97706", borderWidth: 1.5, borderRadius: 10, padding: 9, paddingHorizontal: 14 }}
          >
            <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: "#D97706" }}>Dismiss</Text>
          </TouchableOpacity>
        </View>
      ) : null;
    }
    return (
      <View style={{ gap: 8 }}>
        {holdMsg ? (
          <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "700", color: "#DC2626", lineHeight: Math.round(17 * ts) }}>
            {holdMsg}
          </Text>
        ) : null}
        {restoreFailedScans.map((item, idx) => {
          const pl = item.panelId ? LAB_PANELS.find((x) => x.id === item.panelId) : null;
          const itemBand = AGE_BANDS.find((b) => b.id === item.band)?.label ?? item.band;
          const retryKey = `${item.id}|${item.ts}|${idx}`;
          return (
            <View key={retryKey} style={{ backgroundColor: "#DC262614", borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 12, padding: 12, gap: 8 }}>
              <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp, lineHeight: Math.round(17 * ts) }}>
                ⚠ Held scan {idx + 1} of {restoreFailedScans.length}: {pl ? pl.title : "Auto-detect report"}
                {item.patientLabel ? ` · ${item.patientLabel}` : ""}
                {` · ${itemBand}${item.ageDays !== undefined ? ` · exact age ${formatAgeDays(item.ageDays)}` : ""} · ${new Date(item.ts).toLocaleString()} · ${item.pdf ? "PDF" : `${item.images.length} photo${item.images.length === 1 ? "" : "s"}`}`}
                {" — it could NOT be put back under Pending scans. "}
                {holdSaveState === "saved"
                  ? "It is saved on this device in this held list, so leaving Lab Scan will not lose it; put it back when you can, or discard it and rescan."
                  : holdSaveState === "backup"
                    ? "It is saved on this device in a backup held list (the main held store could not be read/written), so leaving Lab Scan will not lose it; put it back when you can, or discard it and rescan."
                    : holdSaveState === "pool-risk"
                      ? `It is saved on this device in this held list, so leaving Lab Scan will not lose it — but ${poolRiskNote(holdPoolRisk.valid, holdPoolRisk.unreadable)}`
                      : "It is held ONLY in this banner (saving it on this device failed) — it will be lost if you leave/reload. Put it back now, or rescan the report."}
              </Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TouchableOpacity
                  disabled={holdRetryId !== null}
                  onPress={() => {
                    setHoldRetryId(retryKey);
                    void restoreQueuedScanChecked(item)
                      .then(async (r) => {
                        if (r.ok) {
                          sessionWrittenRef.current.queue = true;
                          queueLoadTokenRef.current += 1;
                          setPending(r.queue);
                          // loop13 M3: surface a removal-save
                          // failure — otherwise the held copy
                          // resurrects on reload beside the
                          // pending copy with no warning.
                          const save = await applyRestoreFailedScans(
                            removeRestoreFailedHold(restoreFailedRef.current, item),
                            [item]);
                          const msg = `The scan is back under Pending scans — send it again when you are ready.${holdRemovalNote(save, "discard")}`;
                          setQueueMsg(msg);
                          setHoldMsg(msg);
                        } else {
                          const msg = `⚠ It still could NOT be put back — ${r.message}.`;
                          setQueueMsg(msg);
                          setHoldMsg(msg);
                        }
                      })
                      .catch(() => {
                        const msg = "⚠ It still could NOT be put back (device storage failed). Free up space, then tap Put it back again — or rescan the report.";
                        setQueueMsg(msg);
                        setHoldMsg(msg);
                      })
                      .finally(() => setHoldRetryId(null));
                  }}
                  activeOpacity={0.8}
                  style={{ flex: 1, backgroundColor: ACCENT, borderRadius: 10, padding: 11, alignItems: "center", opacity: holdRetryId !== null ? 0.6 : 1 }}
                >
                  <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: "#FFF" }}>
                    {holdRetryId === retryKey ? "Putting it back…" : "Put it back under Pending scans"}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  disabled={holdRetryId !== null}
                  onPress={() => {
                    // loop13 M3: only claim the discard once the
                    // removal save result is known.
                    void applyRestoreFailedScans(
                      removeRestoreFailedHold(restoreFailedRef.current, item),
                      [item],
                    ).then((save) => {
                      const msg = save.shownSaved && !save.backupSaved && !save.removalAtRisk
                        ? "The held scan was discarded — rescan the report if you still need it."
                        : `The held scan was discarded on screen — rescan the report if you still need it.${holdRemovalNote(save, "discard")}`;
                      setQueueMsg(msg);
                      setHoldMsg(msg);
                    });
                  }}
                  activeOpacity={0.8}
                  style={{ borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 10, padding: 11, alignItems: "center", paddingHorizontal: 16, opacity: holdRetryId !== null ? 0.6 : 1 }}
                >
                  <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: "#DC2626" }}>Discard</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  /** Preserved typed entry for another panel (loop7 W1). */
  const renderStash = () =>
    stashedTyped.length > 0 ? (
      <View style={{ gap: 8 }}>
        {stashedTyped.map((st) => (
          <View key={st.id} style={{ backgroundColor: "#D9770614", borderColor: "#D97706", borderWidth: 1.5, borderRadius: 12, padding: 12, gap: 8 }}>
            <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp, lineHeight: Math.round(17 * ts) }}>
              Preserved typed entry: {st.panel.title}
              {st.context.patientLabel.trim() ? ` · ${st.context.patientLabel.trim()}` : " · previous patient (unlabelled)"}
              {` · ${AGE_BANDS.find((b) => b.id === st.context.band)?.label ?? st.context.band}${st.context.ageDays !== null && st.context.ageDays !== undefined ? ` · exact age ${formatAgeDays(st.context.ageDays)}` : ""}${st.context.sex !== "unspecified" ? ` · ${st.context.sex}` : ""}`} — it was kept when the scan opened, not deleted. Check it belongs to the patient in front of you before restoring. Restoring it preserves the current grid in its place (swap), so nothing is wiped.
            </Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <TouchableOpacity
                onPress={() => {
                  // Restore = SWAP (loop8 W2): the current grid is
                  // stashed before the preserved entry opens. If the
                  // stash is full the restore is REFUSED (W3) — the
                  // current grid is never wiped to make room.
                  const current = captureLiveGrid();
                  // loop11 m4: swap is net-zero — remove the restored
                  // entry first so a full stash never refuses a swap.
                  const beforeSwap = stashRef.current;
                  stashRef.current = stashRef.current.filter((e) => e.id !== st.id);
                  if (current && pushStash(current) === "refused-full") {
                    stashRef.current = beforeSwap;
                    setStashedTyped(stashRef.current);
                    setScanMsg("Preserved-entry list is full — restore refused so your current grid is not lost. Discard a preserved entry first.");
                    return;
                  }
                  setStashedTyped(stashRef.current);
                  openPanel(st.panel, st.values, "Typed entry restored — check every value before confirming. The grid you were on was preserved in the banner.", st.conflicts, st.uncertainIds, st.context);
                  setUnitSel(st.unitSel);
                }}
                activeOpacity={0.8}
                style={{ flex: 1, backgroundColor: ACCENT, borderRadius: 10, padding: 11, alignItems: "center" }}
              >
                <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: "#FFF" }}>Restore typed entry</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => { stashRef.current = stashRef.current.filter((e) => e.id !== st.id); setStashedTyped(stashRef.current); }}
                activeOpacity={0.8}
                style={{ borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 10, padding: 11, alignItems: "center", paddingHorizontal: 16 }}
              >
                <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: "#DC2626" }}>Discard</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>
    ) : null;

  /** loop10 M2: load-FAILED caveat where flags are actually read
   *  (input/results), not only panels/history/settings. Published
   *  critical safety net stays intact; customs/deltas may be missing. */
  const renderLoadFailed = () =>
    customsLoadFailed || historyLoadFailed ? (
      <CBox isDark={isDark} color="#DC2626" title="⚠ Stored data could not be read"
        text={[
          customsLoadFailed
            ? "Custom lab ranges could not be read from this device — flags below use PUBLISHED ranges only; your lab's custom ranges are NOT applied (published critical limits still flag)."
            : "",
          historyLoadFailed
            ? "Saved history could not be read from this device — delta/trend comparison below may be incomplete or missing."
            : "",
        ].filter(Boolean).join(" ")} />
    ) : null;

  const renderPrivacyNote = () => (
    <View style={{ flexDirection: "row", gap: 7, alignItems: "flex-start", paddingHorizontal: 2 }}>
      <Feather name="lock" size={13} color={p.tm} style={{ marginTop: 1 }} />
      <Text style={{ flex: 1, fontSize: Math.round(11.5 * ts), lineHeight: Math.round(16 * ts), color: p.tm }}>
        {lt(lang, "privacyNote")}
      </Text>
    </View>
  );

  /** The unit's own note for a panel (Lab Settings), shown under its title. */
  const renderUnitNote = (panelId: string) => {
    const note = unitNotes[panelId]?.trim();
    if (!note) return null;
    return (
      <View
        style={{
          flexDirection: "row", gap: 7, alignItems: "flex-start", marginTop: 8,
          backgroundColor: "#D9770614", borderColor: "#D97706", borderWidth: 1, borderRadius: 10, padding: 10,
        }}
      >
        <Feather name="bookmark" size={14} color="#D97706" style={{ marginTop: 1 }} />
        <Text style={{ flex: 1, fontSize: Math.round(12.5 * ts), lineHeight: Math.round(17 * ts), color: p.tp }}>
          <Text style={{ fontWeight: "800", color: "#D97706" }}>{lt(lang, "unitNote")}: </Text>
          {note}
        </Text>
      </View>
    );
  };

  /** Due + upcoming recheck reminders on the Lab Scan home. */
  const renderReminders = () => {
    if (reminders.length === 0) return null;
    const now = Date.now();
    const due = dueReminders(reminders, now);
    const upcoming = upcomingReminders(reminders, now);
    if (due.length === 0 && upcoming.length === 0) return null;
    const dismiss = (id: string) =>
      removeReminder(id)
        .then((next) => {
          if (next) { sessionWrittenRef.current.reminders = true; setReminders(next); }
          else setPersistMsg("That reminder could NOT be dismissed (device storage failed, or it was already gone) — it may reappear after reload.");
        })
        .catch(() => setPersistMsg("That reminder could NOT be dismissed (device storage failed) — it may reappear after reload."));
    return (
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color="#DC2626">⏰ {lt(lang, "remindersTitle")}</CTitle>
        <View style={{ gap: 8 }}>
          {due.map((r) => (
            <View
              key={r.id}
              style={{
                flexDirection: "row", alignItems: "center", gap: 10,
                backgroundColor: "#DC262614", borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 12, padding: 11,
              }}
            >
              <Feather name="bell" size={17} color="#DC2626" />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: "#DC2626" }}>
                  {lt(lang, "dueWord")}
                </Text>
                <Text style={{ fontSize: Math.round(12 * ts), color: p.tp, marginTop: 1 }}>
                  {r.panelTitle}{r.patientLabel ? ` · ${r.patientLabel}` : ""} — {r.detail}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => dismiss(r.id)}
                activeOpacity={0.8}
                style={{ backgroundColor: "#DC2626", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9 }}
              >
                <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: "#FFF" }}>{lt(lang, "doneWord")}</Text>
              </TouchableOpacity>
            </View>
          ))}
          {upcoming.map((r) => (
            <View
              key={r.id}
              style={{
                flexDirection: "row", alignItems: "center", gap: 10,
                backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 11,
              }}
            >
              <Feather name="bell" size={16} color="#D97706" />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: p.tp }}>
                  {r.panelTitle}{r.patientLabel ? ` · ${r.patientLabel}` : ""}
                </Text>
                <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 1 }}>
                  {r.detail} · {new Date(r.dueTs).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                </Text>
              </View>
              <TouchableOpacity onPress={() => dismiss(r.id)} style={{ padding: 7 }}>
                <Feather name="x" size={16} color={p.tm} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </CCard>
    );
  };

  // ── PANEL PICKER ──────────────────────────────────────────────────────────
  if (screen.kind === "panels") {
    const sections: ("Baseline" | "ICU" | "Overall")[] = ["Baseline", "ICU", "Overall"];
    return (
      <View style={{ gap: 12 }}>
        <OfflineBanner />
        {persistMsg ? <CBox isDark={isDark} color="#DC2626" title="⚠ Storage" text={persistMsg} /> : null}
        <CCard isDark={isDark}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <View style={{ flex: 1 }}>
              <CTitle isDark={isDark} color={ACCENT}>{lt(lang, "toolTitle")}</CTitle>
            </View>
          </View>
          <Text style={{ fontSize: Math.round(12.5 * ts), lineHeight: Math.round(18 * ts), color: p.tm }}>
            {lt(lang, "toolIntro")}
          </Text>
          <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: p.tp, marginTop: 12, marginBottom: 6 }}>
            {lt(lang, "ageBand")}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {AGE_BANDS.map((b) => (
              <CChip key={b.id} isDark={isDark} label={`${b.label} · ${b.sub}`} color={ACCENT} selected={band === b.id} onPress={() => pickBand(b.id, false)} />
            ))}
          </View>
          {!bandTouched ? (
            <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: "#D97706", marginTop: 8 }}>
              ⚠ Age band has not been confirmed for this patient (currently showing {AGE_BANDS.find((b) => b.id === band)?.label}) — tap the correct band, or enter the exact age below, before confirming any result.
            </Text>
          ) : null}
          {renderExactAgeInput(false)}
          {bandTouched || sex !== "unspecified" || patientLabel.trim() !== "" || exactAgeDays !== null ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 }}>
              <Text style={{ flex: 1, fontSize: Math.round(12 * ts), fontWeight: "700", color: p.tm }}>
                Patient context: {AGE_BANDS.find((b) => b.id === band)?.label}
                {exactAgeDays !== null ? ` · exact age ${formatAgeDays(exactAgeDays)}` : ""}
                {sex !== "unspecified" ? ` · ${sex}` : ""}
                {patientLabel.trim() ? ` · ${patientLabel.trim()}` : ""} — kept across panels for the same patient{!bandTouched ? " (age band NOT yet re-confirmed for this patient)" : ""}.
              </Text>
              <TouchableOpacity
                onPress={resetForNewPatient}
                activeOpacity={0.8}
                style={{ backgroundColor: "#DC262614", borderColor: "#DC2626", borderWidth: 1, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 7 }}
              >
                <Text style={{ fontSize: Math.round(11.5 * ts), fontWeight: "800", color: "#DC2626" }}>New patient</Text>
              </TouchableOpacity>
            </View>
          ) : null}
          <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: p.tp, marginTop: 12, marginBottom: 6 }}>
            Sex (for sex-specific reference limits)
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <CChip isDark={isDark} label="Not specified" color={ACCENT} selected={sex === "unspecified"} onPress={() => { stopVoice(); resultGenRef.current += 1; setSex("unspecified"); setConfirmed(false); }} />
            <CChip isDark={isDark} label="Female" color={ACCENT} selected={sex === "female"} onPress={() => { stopVoice(); resultGenRef.current += 1; setSex("female"); setConfirmed(false); }} />
            <CChip isDark={isDark} label="Male" color={ACCENT} selected={sex === "male"} onPress={() => { stopVoice(); resultGenRef.current += 1; setSex("male"); setConfirmed(false); }} />
          </View>
          <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, lineHeight: Math.round(16 * ts), marginTop: 10 }}>
            {LAB_CAVEATS}
          </Text>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 14 }}>
            <TouchableOpacity
              onPress={() => goScreen({ kind: "history" })}
              activeOpacity={0.8}
              style={{ flex: 1, backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 11, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}
            >
              <Feather name="clock" size={15} color={ACCENT} />
              <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: p.tp }}>{lt(lang, "history")}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => { setCalcFromResults(false); goScreen({ kind: "calc" }); }}
              activeOpacity={0.8}
              style={{ flex: 1, backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 11, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}
            >
              <Feather name="percent" size={15} color={ACCENT} />
              <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: p.tp }}>{lt(lang, "calculations")}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => goScreen({ kind: "settings" })}
              activeOpacity={0.8}
              style={{ flex: 1, backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 11, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}
            >
              <Feather name="sliders" size={15} color={ACCENT} />
              <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: p.tp }}>{lt(lang, "settings")}</Text>
            </TouchableOpacity>
          </View>
        </CCard>

        {AI_PHOTO_FEATURES_ENABLED ? (
        <TouchableOpacity
          onPress={() => runScan(null)}
          disabled={scanning || sendingId !== null || prepBusy}
          activeOpacity={0.8}
          style={{ backgroundColor: ACCENT, borderRadius: 14, padding: 16, flexDirection: "row", alignItems: "center", gap: 12, opacity: scanning || sendingId !== null ? 0.6 : 1 }}
        >
          <Feather name="camera" size={24} color="#FFF" />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: Math.round(15 * ts), fontWeight: "800", color: "#FFF" }}>
              {scanning ? lt(lang, "readingPhoto") : lt(lang, "scanAny")}
            </Text>
            <Text style={{ fontSize: Math.round(11.5 * ts), color: "#E6FFFA" }}>
              {lt(lang, "scanAnySub")}
            </Text>
          </View>
          <Feather name="chevron-right" size={20} color="#FFF" />
        </TouchableOpacity>
        ) : null}
        {renderQualityWarn()}
        {qualityWarnButtons()}
        {renderRedact()}
        {renderPdfPending()}
        {scanMsg ? <CBox isDark={isDark} color="#D97706" title={lt(lang, "photoScanNote")} text={scanMsg} /> : null}
        {renderInFlight()}
        {renderStash()}
        {renderRestoreFailed()}
        {renderPurge()}
        {renderPrivacyNote()}
        {renderPending()}
        {renderReminders()}

        {sections.map((sec) => (
          <View key={sec} style={{ gap: 8 }}>
            <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: p.tm, letterSpacing: 0.6 }}>
              {sec === "Baseline" ? lt(lang, "baselinePanels") : sec === "ICU" ? lt(lang, "icuPanels") : lt(lang, "overallPanels")}
            </Text>
            {LAB_PANELS.filter((x) => x.section === sec).map((panel) => (
              <TouchableOpacity
                key={panel.id}
                onPress={() => openPanelFromPicker(panel)}
                activeOpacity={0.8}
                style={{
                  backgroundColor: p.card, borderColor: p.border, borderWidth: 1, borderRadius: 14,
                  padding: 14, flexDirection: "row", alignItems: "center", gap: 12,
                }}
              >
                <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: ACCENT + "1A", alignItems: "center", justifyContent: "center" }}>
                  <Feather name="file-text" size={19} color={ACCENT} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: Math.round(14.5 * ts), fontWeight: "800", color: p.tp }}>{panel.title}</Text>
                  <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 1 }}>{panel.subtitle}</Text>
                </View>
                <Feather name="chevron-right" size={18} color={p.tm} />
              </TouchableOpacity>
            ))}
          </View>
        ))}

        <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: p.tm, letterSpacing: 0.6 }}>{lt(lang, "imaging")}</Text>
        <TouchableOpacity
          onPress={() => { xraySessionRef.current += 1; goScreen({ kind: "xray" }); setXrayDone(false); }}
          activeOpacity={0.8}
          style={{
            backgroundColor: p.card, borderColor: p.border, borderWidth: 1, borderRadius: 14,
            padding: 14, flexDirection: "row", alignItems: "center", gap: 12,
          }}
        >
          <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: "#7C3AED1A", alignItems: "center", justifyContent: "center" }}>
            <Feather name="image" size={19} color="#7C3AED" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: Math.round(14.5 * ts), fontWeight: "800", color: p.tp }}>{lt(lang, "xrayTitle")}</Text>
            <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 1 }}>{lt(lang, "xraySub")}</Text>
          </View>
          <Feather name="chevron-right" size={18} color={p.tm} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => goScreen({ kind: "ecg" })}
          activeOpacity={0.8}
          style={{
            backgroundColor: p.card, borderColor: p.border, borderWidth: 1, borderRadius: 14,
            padding: 14, flexDirection: "row", alignItems: "center", gap: 12,
          }}
        >
          <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: "#B453091A", alignItems: "center", justifyContent: "center" }}>
            <Feather name="activity" size={19} color="#B45309" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: Math.round(14.5 * ts), fontWeight: "800", color: p.tp }}>{lt(lang, "ecgTitle")}</Text>
            <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 1 }}>{lt(lang, "ecgSub")}</Text>
          </View>
          <Feather name="chevron-right" size={18} color={p.tm} />
        </TouchableOpacity>

        <CRef isDark={isDark}>
          Decision support only. Flags use published reference ranges (cited on each panel) and never replace clinical
          judgement or your own laboratory's ranges.
        </CRef>
      </View>
    );
  }

  // ── HISTORY / SETTINGS / CALC / ECG ───────────────────────────────────────
  if (screen.kind === "history") {
    return (
      <View style={{ gap: 12 }}>
        {renderRestoreFailed()}
        {persistMsg ? <CBox isDark={isDark} color="#DC2626" title="⚠ Storage" text={persistMsg} /> : null}
        {renderInFlight()}
        {renderPurge()}
        {(loadsPending.customs || loadsPending.history) ? (
          <CBox isDark={isDark} color="#D97706" title="⚠ Still loading"
            text="Custom lab ranges / saved history are still loading — flags below may use published ranges until the load finishes; do not rely on them yet." />
        ) : null}
        <LabHistoryView
        isDark={isDark}
        lang={lang}
        history={history}
        customs={customs}
        draft={historyDraftRef.current}
        onDraftChange={(d) => { historyDraftRef.current = d; }}
        onDelete={(id) => {
          if (historyActionBusyRef.current) return;
          historyActionBusyRef.current = true;
          deleteHistoryEntry(id).then((next) => {
            if (next) {
              sessionWrittenRef.current.history = true;
              setHistoryLoadFailed(false);
              setHistory(next);
              setPersistMsg(null);
            } else setPersistMsg("That history entry could NOT be deleted (device storage failed, or it was already gone) — it may still be saved.");
          }).catch(() => setPersistMsg("That history entry could NOT be deleted (device storage failed) — it is still saved."))
            .finally(() => { historyActionBusyRef.current = false; });
        }}
        onClear={() => {
          if (historyActionBusyRef.current) return;
          historyActionBusyRef.current = true;
          clearHistory().then((ok) => {
            if (ok) {
              sessionWrittenRef.current.history = true;
              setHistoryLoadFailed(false);
              setHistory([]);
              setDroppedCounts((prev) => ({ ...prev, history: 0 }));
              setPersistMsg(null);
            } else setPersistMsg("History could NOT be cleared (device storage failed) — entries are still saved.");
          }).catch(() => setPersistMsg("History could NOT be cleared (device storage failed) — entries are still saved."))
            .finally(() => { historyActionBusyRef.current = false; });
        }}
        onBack={() => goScreen({ kind: "panels" })}
        />
      </View>
    );
  }
  if (screen.kind === "settings") {
    return (
      <View style={{ gap: 12 }}>
        {renderRestoreFailed()}
        {persistMsg ? <CBox isDark={isDark} color="#DC2626" title="⚠ Storage" text={persistMsg} /> : null}
        {renderInFlight()}
        {renderPurge()}
        <LabSettingsView
        isDark={isDark}
        lang={lang}
        customs={customs}
        loadPending={loadsPending.customs || loadsPending.notes}
        draft={settingsDraftRef.current}
        onDraftChange={(d) => { settingsDraftRef.current = d; }}
        currentDraft={() => settingsDraftRef.current}
        byokDraft={byokDraftRef.current}
        onByokDraftChange={(d) => { byokDraftRef.current = d; }}
        currentByokDraft={() => byokDraftRef.current}
        onChange={async (next) => {
          if (loadsPending.customs) {
            setPersistMsg("Custom ranges are still loading from this device — saving is blocked until the load finishes, so stored customs are not overwritten blind. Nothing was changed.");
            return false;
          }
          if (customsLoadFailed) {
            // W2: never save over a store we could not read — retry
            // the read; only a successful reload unblocks saving.
            const r = await loadCustomRangesResult().catch(() => null);
            if (r && !r.loadFailed) {
              setCustoms(r.items);
              setCustomsLoadFailed(false);
              setPersistMsg("Custom ranges could be read again and were reloaded — check them below, then save your change again. Nothing was overwritten.");
            } else {
              setPersistMsg("⚠ Custom ranges still could not be read from this device — saving is blocked so stored customs are not overwritten blind. Nothing was changed.");
            }
            return false;
          }
          sessionWrittenRef.current.customs = true;
          setCustoms(next);
          return saveCustomRanges(next).then((ok) => {
            setPersistMsg(ok ? null : "⚠ Custom ranges could NOT be saved to this device (storage failed) — they apply now but will be lost when the app reloads.");
            return ok;
          });
        }}
        panelNotes={unitNotes}
        onChangeNotes={async (next) => {
          if (loadsPending.notes) {
            setPersistMsg("Panel notes are still loading from this device — saving is blocked until the load finishes, so stored notes are not overwritten blind. Nothing was changed.");
            return false;
          }
          if (notesLoadFailed) {
            const r = await loadPanelNotesResult().catch(() => null);
            if (r && !r.loadFailed) {
              setUnitNotes(r.items);
              setNotesLoadFailed(false);
              setPersistMsg("Panel notes could be read again and were reloaded — check them below, then save your change again. Nothing was overwritten.");
            } else {
              setPersistMsg("⚠ Panel notes still could not be read from this device — saving is blocked so stored notes are not overwritten blind. Nothing was changed.");
            }
            return false;
          }
          sessionWrittenRef.current.notes = true;
          setUnitNotes(next);
          return savePanelNotes(next).then((ok) => {
            setPersistMsg(ok ? null : "⚠ The panel note could NOT be saved to this device (storage failed) — it applies now but will be lost when the app reloads.");
            return ok;
          });
        }}
        onBack={() => goScreen({ kind: "panels" })}
        />
      </View>
    );
  }
  if (screen.kind === "calc") {
    const seed: CalcSeed = calcFromResults
      ? {
          ca: sessionVals["ca"], albumin: sessionVals["albumin"], na: sessionVals["na"],
          glucose: sessionVals["glucose"], urea: sessionVals["urea"], osmolality: sessionVals["osmolality"],
          // W4: PaCO2/PaO2 seed ONLY from an arterial (ABG) result —
          // venous/capillary pCO2/pO2 must never drive an A–a gradient.
          paco2: sessionPanelId === "abg" ? sessionVals["pco2"] : undefined,
          pao2: sessionPanelId === "abg" ? sessionVals["po2"] : undefined,
          creat: sessionVals["creat"],
        }
      : {};
    return (
      <View style={{ gap: 12 }}>
        {renderRestoreFailed()}
        {renderInFlight()}
        <LabCalcPanel
          key={`calc-${calcSeedVersion}`}
          isDark={isDark}
          lang={lang}
          seed={seed}
          draft={calcFromResults ? null : calcDraftRef.current}
          onDraftChange={(d) => { calcDraftRef.current = d; }}
          onBack={() => goScreen({ kind: "panels" })}
        />
      </View>
    );
  }
  if (screen.kind === "ecg") {
    return (
      <View style={{ gap: 12 }}>
        {renderRestoreFailed()}
        {renderInFlight()}
        <EcgHelper
          isDark={isDark}
          lang={lang}
          draft={ecgDraftRef.current}
          onDraftChange={(d) => { ecgDraftRef.current = d; }}
          onBack={() => goScreen({ kind: "panels" })}
        />
      </View>
    );
  }

  // ── X-RAY CHECKLIST ───────────────────────────────────────────────────────
  if (screen.kind === "xray") {
    const alerts = XRAY_ITEMS.filter((it) => it.alertOptions?.includes(xray[it.id] ?? ""));
    const answered = XRAY_ITEMS.filter((it) => xray[it.id]);
    return (
      <View style={{ gap: 12 }}>
        {renderRestoreFailed()}
        {renderInFlight()}
        <TouchableOpacity onPress={() => goScreen({ kind: "panels" })} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Feather name="arrow-left" size={16} color={ACCENT} />
          <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: ACCENT }}>{lt(lang, "allPanels")}</Text>
        </TouchableOpacity>

        <CBox
          isDark={isDark}
          color="#DC2626"
          title={lt(lang, "readingSupportOnly")}
          text="This checklist supports your own reading of the film. It does NOT diagnose, and the final reading is always the treating clinician's / radiologist's. In an emergency, act on the patient — not on this screen."
        />

        <CCard isDark={isDark}>
          <CTitle isDark={isDark}>1 · {lt(lang, "attachPhoto")}</CTitle>
          <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts), marginBottom: 10 }}>
            Photograph the film or screen so you can compare it side-by-side with the checklist. The photo stays on this
            screen for this session only — the structured checklist below is the assessment.
          </Text>
          <TouchableOpacity
            onPress={() => {
              if (xrayPickBusyRef.current) return; // one picker in flight
              xrayPickBusyRef.current = true;
              const session = xraySessionRef.current;
              const settle = () => { xrayPickBusyRef.current = false; };
              const ok = pickImageFile(
                (d) => {
                  settle();
                  if (screenRef.current.kind !== "xray" || xraySessionRef.current !== session) {
                    setScanMsg("X-ray photo discarded — you left the X-Ray checklist while picking, so it was not attached to another screen.");
                    return;
                  }
                  setXrayPhoto(d);
                },
                () => { settle(); setScanMsg("That photo could not be read — nothing was attached. Pick it again, or use the checklist without a photo."); },
                settle,
              );
              if (!ok) { settle(); setScanMsg("Photo attach runs in the web version of the app — the checklist works without it."); }
            }}
            activeOpacity={0.8}
            style={{ backgroundColor: "#7C3AED", borderRadius: 12, padding: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}
          >
            <Feather name="camera" size={18} color="#FFF" />
            <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: "#FFF" }}>{lt(lang, "attachPhoto")}</Text>
          </TouchableOpacity>
          {scanMsg ? <Text style={{ fontSize: Math.round(12 * ts), color: "#D97706", marginTop: 8 }}>{scanMsg}</Text> : null}
          {xrayPhoto ? (
            <Image source={{ uri: xrayPhoto }} style={{ width: "100%", height: 260, borderRadius: 12, marginTop: 12 }} resizeMode="contain" />
          ) : null}
        </CCard>

        <CCard isDark={isDark}>
          <CTitle isDark={isDark}>2 · Work through the film</CTitle>
          <View style={{ gap: 14 }}>
            {XRAY_ITEMS.map((it) => (
              <View key={it.id} style={{ gap: 6 }}>
                <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "700", color: p.tp }}>{it.label}</Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                  {it.options.map((o) => (
                    <CChip
                      key={o}
                      isDark={isDark}
                      label={o}
                      color={it.alertOptions?.includes(o) ? "#DC2626" : "#7C3AED"}
                      selected={xray[it.id] === o}
                      onPress={() => { setXray((prev) => ({ ...prev, [it.id]: o })); setXrayDone(false); }}
                    />
                  ))}
                </View>
              </View>
            ))}
          </View>
          <TouchableOpacity
            onPress={() => setXrayDone(true)}
            disabled={answered.length === 0}
            activeOpacity={0.8}
            style={{
              backgroundColor: answered.length === 0 ? p.chipBg : "#7C3AED",
              borderRadius: 12, padding: 14, alignItems: "center", marginTop: 14,
            }}
          >
            <Text style={{ fontSize: Math.round(14.5 * ts), fontWeight: "800", color: answered.length === 0 ? p.tm : "#FFF" }}>
              {lt(lang, "buildSummary")}
            </Text>
          </TouchableOpacity>
        </CCard>

        {xrayDone ? (
          <View style={{ gap: 12 }}>
            {alerts.length > 0 ? (
              <CBox
                isDark={isDark}
                color="#DC2626"
                title={lt(lang, "needsReview")}
                items={alerts.map((it) => `${it.label}: ${xray[it.id]}`)}
              />
            ) : null}
            <CCard isDark={isDark}>
              <CTitle isDark={isDark}>{lt(lang, "supportSummary")}</CTitle>
              {answered.map((it) => (
                <View key={it.id} style={{ flexDirection: "row", justifyContent: "space-between", gap: 10, paddingVertical: 4 }}>
                  <Text style={{ flex: 1, fontSize: Math.round(13 * ts), color: p.tm }}>{it.label}</Text>
                  <Text style={{ flex: 1.4, fontSize: Math.round(13 * ts), fontWeight: "700", color: p.tp, textAlign: "right" }}>{xray[it.id]}</Text>
                </View>
              ))}
              <View style={{ marginTop: 10 }}>
                <CRef isDark={isDark}>
                  Support summary from your own checklist answers — not a radiology report. Final reading: treating
                  clinician / radiologist.
                </CRef>
              </View>
            </CCard>
          </View>
        ) : null}
      </View>
    );
  }

  // ── INPUT / CONFIRM + RESULTS (per panel) ─────────────────────────────────
  const panel = screen.panel;
  const numericVals: Record<string, number> = {};
  const censoredMap: Record<string, "<" | ">" | "≤" | "≥"> = {};
  panel.analytes.forEach((a) => {
    if (a.kind === "numeric") {
      const v = toPrimary(a, values[a.id] ?? "");
      if (v !== undefined) numericVals[a.id] = v;
      const parsed = parseLabInput(values[a.id] ?? "", { allowNegative: a.id === "be", ambiguousDotThousands: isAmbiguousDotThousands(a.id) });
      if (parsed?.censored) censoredMap[a.id] = parsed.censored;
    }
  });
  const qualitativeVals: Record<string, string> = {};
  panel.analytes.forEach((a) => {
    if (a.kind === "qualitative" && (values[a.id] ?? "").trim() !== "")
      qualitativeVals[a.id] = values[a.id];
  });
  const enteredCount = panel.analytes.filter((a) =>
    a.kind === "note" ? false : (values[a.id] ?? "").trim() !== "",
  ).length;

  const validationErrors = validationErrorsFor(panel);
  // m5: an uncertain mark blocks even when the field is empty (dropped
  // qualitative / rejected unit) until explicitly checked/acknowledged.
  const uncertainEntered = panel.analytes.filter((a) => uncertainIds[a.id]).length;
  // C1: unresolved multi-photo conflicts BLOCK results — the first
  // reading must never silently win.
  const unresolvedConflicts = Object.keys(conflicts).length;
  // W7: sex must be selected when an entered analyte is sex-specific.
  const sexRequired =
    sex === "unspecified" &&
    panel.analytes.some(
      (a) => (values[a.id] ?? "").trim() !== "" && isSexSpecific(a, band),
    );
  const exactVals: Record<string, number> = {};
  Object.entries(numericVals).forEach(([id, v]) => {
    if (!censoredMap[id]) exactVals[id] = v;
  });
  const showResults = () => {
    // loop9 M1: never flag against published ranges while the
    // unit's custom ranges / history are still loading.
    if (loadsPending.customs || loadsPending.history) return;
    if (!confirmed || enteredCount === 0 || validationErrors.length > 0 || !bandTouched) return;
    if (uncertainEntered > 0) return; // amber values must be checked first (H3)
    if (unresolvedConflicts > 0) return; // C1
    if (sexRequired) return; // W7
    if (ageError) return; // typed exact age is junk — never silent composite
    // persist to on-device history (primary units) + session seed for calcs
    const entryValues: Record<string, number | string> = { ...numericVals };
    panel.analytes.forEach((a) => {
      if (a.kind === "qualitative" && (values[a.id] ?? "").trim() !== "") entryValues[a.id] = values[a.id];
    });
    const fingerprint = `${panel.id}|${band}|${sex}|${exactAgeDays ?? ""}|${patientLabel.trim()}|${JSON.stringify(entryValues)}|${JSON.stringify(censoredMap)}`;
    const prevSaved = savedEntryRef.current;
    // loop7 W5: record fingerprint+ts SYNCHRONOUSLY at confirm, before
    // the async save — a double-tap / edit+re-show inside the save
    // window reuses the original ts and never duplicates the entry or
    // self-deltas; a late callback only stamps if still latest.
    const rec = confirmRecorder.current.record(fingerprint);
    // loop12 m2: past 1000 distinct confirms in one draw the oldest
    // fingerprint is forgotten — say so, because re-confirming that
    // exact oldest result could now save a duplicate history entry.
    setRecorderNotice(rec.evictedFromCurrentDraw > 0
      ? `⚠ Duplicate-check memory for this draw is full (1000 confirms) and its oldest confirm was forgotten — re-confirming that exact oldest result could save a duplicate history entry. Check Lab Scan history before re-confirming old values in this draw.`
      : null);
    const unchanged = !rec.isNew;
    const tsNow = rec.ts;
    const recGen = confirmRecorder.current.generation;
    setResultTs(tsNow);
    setShareMsg(null);
    resultGenRef.current += 1; // new result generation (W6)
    // Exclude the WHOLE draw chain (loop8 M2): A→B→A never deltas or
    // trends against its own earlier entries. prevSaved kept for the
    // fingerprint bookkeeping below.
    void prevSaved;
    setExcludeEntryTs(rec.excludeTs);
    if (rec.isNew) {
      lastSavedRef.current = fingerprint;
      savedEntryRef.current = {
        fingerprint, ts: tsNow, panelId: panel.id,
        label: patientLabel.trim(), band, sex,
      };
      setHistorySaveState(null);
      setHistorySaveMsg(null);
      saveHistoryEntryChecked({
        ts: tsNow, panelId: panel.id, band, sex,
        ageDays: exactAgeDays ?? undefined,
        censored: Object.keys(censoredMap).length ? censoredMap : undefined,
        patientLabel: patientLabel.trim() || undefined, values: entryValues,
      }).then((res) => {
        if (res.ok) {
          sessionWrittenRef.current.history = true;
          setHistoryLoadFailed(false);
          setHistory(res.history); // list update is always safe
          confirmRecorder.current.markSaved(rec.token);
        } else {
          // loop9 W1: failure forgets UNCONDITIONALLY — maySettle
          // gates only the UI stamp, never the retry path. Even if
          // the user navigated away / confirmed B first, re-confirm
          // of A retries the save.
          confirmRecorder.current.forget(rec.token);
        }
        if (!confirmRecorder.current.maySettle(rec.token, recGen)) return;
        if (res.ok) {
          setHistorySaveState("saved");
        } else {
          setHistorySaveState("failed");
          setHistorySaveMsg(res.message);
          lastSavedRef.current = "";
          savedEntryRef.current = null;
        }
      }).catch(() => {
        confirmRecorder.current.forget(rec.token); // unconditional (W1)
        if (!confirmRecorder.current.maySettle(rec.token, recGen)) return;
        setHistorySaveState("failed");
        setHistorySaveMsg("device storage failed, so this result was NOT saved to history");
        lastSavedRef.current = "";
        savedEntryRef.current = null;
      });
    } else {
      // Duplicate tap / A→B→A re-show: original entry stands; say
      // "saved" only when the recorder knows the save landed.
      setHistorySaveState(rec.saved ? "saved" : null);
    }
    // M-5/W3: replace (never merge) with EXACT values only — deleted
    // analytes and censored bounds never seed Calculations.
    setSessionVals(exactVals);
    setSessionPanelId(panel.id);
    goScreen({ kind: "results", panel });
  };

  if (screen.kind === "input") {
    const uncertainCount = uncertainEntered;
    return (
      <View style={{ gap: 12 }}>
        {renderRestoreFailed()}
        <OfflineBanner />
        <TouchableOpacity onPress={() => goScreen({ kind: "panels" })} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Feather name="arrow-left" size={16} color={ACCENT} />
          <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: ACCENT }}>{lt(lang, "allPanels")}</Text>
        </TouchableOpacity>

        {renderInFlight()}
        {renderStash()}
        {renderLoadFailed()}
        {(loadsPending.customs || loadsPending.history) ? (
          <CBox isDark={isDark} color="#D97706" title="⚠ Still loading"
            text="Custom lab ranges / saved history are still loading from this device — results stay blocked until they load, so values are never flagged against the wrong ranges. You can type values meanwhile." />
        ) : null}
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color={ACCENT}>{panel.title}</CTitle>
          <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginBottom: 6 }}>
            {lt(lang, "ageBand")}: {AGE_BANDS.find((b) => b.id === band)?.label}
            {exactAgeDays !== null ? ` · exact age ${formatAgeDays(exactAgeDays)}` : " · no exact age (sub-age composite bands)"}
            {sex !== "unspecified" ? ` · ${sex}` : ""}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
            {AGE_BANDS.map((b) => (
              <CChip key={b.id} isDark={isDark} label={b.label} color={ACCENT} selected={band === b.id} onPress={() => pickBand(b.id, true)} />
            ))}
            <CChip isDark={isDark} label="Female" color={ACCENT} selected={sex === "female"} onPress={() => { stopVoice(); resultGenRef.current += 1; const nx = sex === "female" ? "unspecified" : "female"; setSex(nx); setConfirmed(false); if (gridContextRef.current) gridContextRef.current = { ...gridContextRef.current, sex: nx }; }} />
            <CChip isDark={isDark} label="Male" color={ACCENT} selected={sex === "male"} onPress={() => { stopVoice(); resultGenRef.current += 1; const nx = sex === "male" ? "unspecified" : "male"; setSex(nx); setConfirmed(false); if (gridContextRef.current) gridContextRef.current = { ...gridContextRef.current, sex: nx }; }} />
          </View>
          {!bandTouched ? (
            <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: "#D97706", marginBottom: 8 }}>
              ⚠ Confirm the age band for THIS patient (tap above{exactAgeDays !== null ? " — re-tapping the band your exact age derives keeps the exact age" : ""}, or enter the exact age below) — results stay blocked until you do. A neonate flagged against child ranges is dangerous.
            </Text>
          ) : null}
          {renderExactAgeInput(true)}
          {sexRequired ? (
            <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: "#D97706", marginBottom: 8 }}>
              ⚠ Select Female or Male above — an entered result has sex-specific reference limits, and results stay blocked until sex is chosen.
            </Text>
          ) : null}
          {renderUnitNote(panel.id)}
          <View style={{ flexDirection: "row", gap: 8 }}>
            {AI_PHOTO_FEATURES_ENABLED ? (
            <TouchableOpacity
              onPress={() => runScan(panel)}
              disabled={scanning || sendingId !== null || prepBusy}
              activeOpacity={0.8}
              style={{ flex: 1, backgroundColor: ACCENT, borderRadius: 12, padding: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, opacity: scanning || sendingId !== null ? 0.6 : 1 }}
            >
              <Feather name="camera" size={17} color="#FFF" />
              <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: "#FFF" }}>
                {scanning ? lt(lang, "reading") : lt(lang, "photoScan")}
              </Text>
            </TouchableOpacity>
            ) : null}
            <View
              style={{
                flex: 1, backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12,
                padding: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
              }}
            >
              <Feather name="edit-3" size={17} color={p.tm} />
              <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: p.tm }}>{lt(lang, "typeBelow")}</Text>
            </View>
          </View>
          {renderQualityWarn()}
          {qualityWarnButtons()}
          {renderRedact()}
          {renderPdfPending()}
          {scanMsg ? <Text style={{ fontSize: Math.round(12 * ts), color: "#D97706", marginTop: 10, lineHeight: Math.round(17 * ts) }}>{scanMsg}</Text> : null}
          <View style={{ marginTop: 10 }}>{renderPrivacyNote()}</View>
          <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "700", color: p.tp, marginTop: 12, marginBottom: 5 }}>
            {lt(lang, "patientLabel")}
          </Text>
          <TextInput
            style={{
              color: p.tp, backgroundColor: p.inputBg, borderColor: p.border, borderWidth: 1, borderRadius: 10,
              paddingHorizontal: 12, paddingVertical: 10, fontSize: Math.round(14 * ts), fontWeight: "600",
            }}
            value={patientLabel}
            onChangeText={(v) => { stopVoice(); resultGenRef.current += 1; setPatientLabel(v); setConfirmed(false); if (gridContextRef.current) gridContextRef.current = { ...gridContextRef.current, patientLabel: v }; }}
            placeholder={lt(lang, "patientLabelPlaceholder")}
            placeholderTextColor={p.tm}
          />
        </CCard>

        <CBox
          isDark={isDark}
          color="#D97706"
          title={lt(lang, "safetyTitle")}
          text={lt(lang, "safetyText")}
        />

        {Object.keys(conflicts).length > 0 ? (
          <CBox isDark={isDark} color="#DC2626" title="⚠ Values read differently" text={lt(lang, "conflictText")} />
        ) : null}

        {uncertainCount > 0 ? (
          <CBox
            isDark={isDark}
            color="#D97706"
            title={`⚠ ${uncertainCount} ${lt(lang, "uncertainCountWord")}`}
            text={lt(lang, "uncertainNote")}
          />
        ) : null}

        <CCard isDark={isDark}>
          <View style={{ gap: 12 }}>
            {panel.analytes.map((a) => (
              <AnalyteRow
                key={a.id}
                a={a}
                range={effRange(panel, a)}
                custom={isCustom(panel, a)}
                composite={compositeFor(panel, a)}
                exactLabel={exactFor(panel, a)?.label}
                isDark={isDark}
                value={values[a.id] ?? ""}
                onChange={(v) => { stopVoice(); setValue(a.id, v); }}
                unit={displayUnit(a)}
                hasAltUnits={!!ANALYTE_ALT_UNITS[a.id]?.length}
                onCycleUnit={() => cycleUnit(a)}
                voiceOk={AI_PHOTO_FEATURES_ENABLED && speechSupported()}
                listening={listeningId === a.id}
                onVoice={() => startVoice(a)}
                conflictValues={conflicts[a.id]}
                onPickConflict={(v) => { stopVoice(); resolveConflict(a, v); }}
                onResolveConflict={() => { stopVoice(); resolveConflict(a); }}
                uncertain={!!uncertainIds[a.id]}
                uncertainLabel={lt(lang, "uncertainCheck")}
                onMarkChecked={() => { stopVoice(); markChecked(a.id); }}
              />
            ))}
          </View>
          {voiceMsg ? <Text style={{ fontSize: Math.round(12 * ts), color: "#D97706", marginTop: 8 }}>{voiceMsg}</Text> : null}
          {listeningId ? <Text style={{ fontSize: Math.round(12 * ts), color: ACCENT, marginTop: 8 }}>{lt(lang, "listening")}</Text> : null}
        </CCard>

        {validationErrors.length > 0 ? (
          <CBox isDark={isDark} color="#DC2626" title="⚠ Values not accepted — fix before confirming" items={validationErrors} />
        ) : null}
        {(() => {
          const extreme = panel.analytes.flatMap((a) => {
            const v = numericVals[a.id];
            const w = v !== undefined ? extremeValueWarning(a.id, v) : null;
            return w ? [`${a.name}: ${w}.`] : [];
          });
          return extreme.length > 0 ? (
            <CBox isDark={isDark} color="#D97706" title="⚠ Extreme value(s) — recorded and flagged critical" items={extreme} />
          ) : null;
        })()}

        <TouchableOpacity
          onPress={() => setConfirmed((c) => !c)}
          activeOpacity={0.8}
          style={{
            flexDirection: "row", alignItems: "center", gap: 10, padding: 13, borderRadius: 12, borderWidth: 1.5,
            backgroundColor: confirmed ? ACCENT + "20" : p.chipBg, borderColor: confirmed ? ACCENT : p.border,
          }}
        >
          <View style={{
            width: 24, height: 24, borderRadius: 6, alignItems: "center", justifyContent: "center",
            backgroundColor: confirmed ? ACCENT : "transparent", borderWidth: confirmed ? 0 : 2, borderColor: p.tm,
          }}>
            {confirmed ? <Feather name="check" size={15} color="#FFF" /> : null}
          </View>
          <Text style={{ flex: 1, fontSize: Math.round(13.5 * ts), fontWeight: "700", color: p.tp }}>
            {lt(lang, "confirmTick")}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={showResults}
          activeOpacity={0.8}
          style={{
            backgroundColor: confirmed && enteredCount > 0 && validationErrors.length === 0 && bandTouched && uncertainEntered === 0 && unresolvedConflicts === 0 && !sexRequired && !ageError && !loadsPending.customs && !loadsPending.history ? ACCENT : p.chipBg,
            borderRadius: 12, padding: 15, alignItems: "center",
          }}
        >
          <Text style={{ fontSize: Math.round(15 * ts), fontWeight: "800", color: confirmed && enteredCount > 0 && validationErrors.length === 0 && bandTouched && uncertainEntered === 0 && unresolvedConflicts === 0 && !sexRequired && !ageError && !loadsPending.customs && !loadsPending.history ? "#FFF" : p.tm }}>
            {(loadsPending.customs || loadsPending.history)
              ? "Still loading custom ranges/history — results blocked until loaded"
              : unresolvedConflicts > 0
              ? `Resolve the ${unresolvedConflicts} conflicting reading(s) first — tap the printed value on each`
              : uncertainEntered > 0
                ? `Check the ${uncertainEntered} amber value(s) first — tap “Checked” on each`
                : sexRequired
                  ? "Select Female or Male first — sex-specific limits apply"
                  : ageError
                    ? "Fix or clear the exact age first"
                  : `${lt(lang, "showResults")} ${enteredCount > 0 ? `(${enteredCount} ${lt(lang, "valuesWord")})` : ""}`}
          </Text>
        </TouchableOpacity>
        <CRef isDark={isDark}>{lt(lang, "reference")}: {panel.reference}</CRef>
      </View>
    );
  }

  // ── RESULTS ───────────────────────────────────────────────────────────────
  const flags: Record<string, Flag> = {};
  panel.analytes.forEach((a) => {
    if (a.kind === "numeric" && numericVals[a.id] !== undefined)
      flags[a.id] = censoredMap[a.id]
        ? flagCensoredValue(a, band, numericVals[a.id], censoredMap[a.id], effRange(panel, a))
        : flagValue(a, band, numericVals[a.id], effRange(panel, a));
  });
  // M-8: bound-only CENSORED and Borderline do not inflate the
  // "flagged outside" triage count; they are reported separately.
  const qualAttentionCount = Object.entries(qualitativeVals).filter(
    ([id, v]) => qualitativeAttention(id, v),
  ).length;
  const abnormalCount =
    Object.values(flags).filter(
      (f) => f === "low" || f === "high" || f === "category-high" || f === "critical-low" || f === "critical-high",
    ).length + qualAttentionCount;
  const censoredCount = Object.values(flags).filter((f) => f === "censored").length;
  const borderlineCount = Object.values(flags).filter((f) => f === "borderline").length;
  // Denominator includes qualitative results (M-4) — a culture-growth
  // panel never reads "0 of 0 flagged outside".
  const enteredFlags = Object.keys(flags).length + Object.keys(qualitativeVals).length;
  const notes: string[] = [];
  if (GAS_PANELS.includes(panel.id)) {
    notes.push(
      ...interpretGas(
        {
          // Exact values only — a censored bound never drives the gas
          // engine or the albumin correction as if it were the value.
          ph: exactVals["ph"], pco2: exactVals["pco2"], hco3: exactVals["hco3"],
          na: exactVals["na"], cl: exactVals["cl"],
          // Same-draw albumin only (H4) — never a previous patient's.
          albumin: exactVals["albumin"],
          be: exactVals["be"],
        },
        panel.id === "vbg" ? "venous" : panel.id === "cap-gas" ? "capillary" : "arterial",
        band,
      ),
    );
  }
  notes.push(...panelNotes(panel.id, numericVals, flags, band, censoredMap));
  Object.entries(censoredMap).forEach(([id, c]) => {
    const a = panel.analytes.find((x) => x.id === id);
    if (a && numericVals[id] !== undefined)
      notes.push(
        `${a.name} is a censored result (${c}${numericVals[id]} ${a.unit}) — the true value is ${c === "<" ? "below" : c === "≤" ? "at or below" : c === ">" ? "above" : "at or above"} the bound and may be more severe than the flag shown; flagging uses only what the bound guarantees.`,
      );
  });
  const links: RelatedLink[] = relatedLinks(panel.id, flags, notes, numericVals, censoredMap);
  const identity = { patientLabel: patientLabel.trim() || undefined, band, sex };
  const deltas = computeDeltas(history, panel.id, numericVals, resultTs || Date.now(), censoredMap, identity, excludeEntryTs);
  const bandLabel = AGE_BANDS.find((b) => b.id === band)?.label ?? band;

  // loop11 M1: load-failed caveat travels to share/print/AI/speech —
  // exported flags must not present as final.
  const exportCaveat = loadFailedCaveat(customsLoadFailed, historyLoadFailed);
  const exportNotes = exportCaveat ? [exportCaveat, ...notes] : notes;
  const buildSummary = () =>
    buildHandoverSummary({
      panel,
      band,
      ageText: exactAgeDays !== null ? formatAgeDays(exactAgeDays) : undefined,
      sex,
      patientLabel: patientLabel.trim() || undefined,
      ts: resultTs || Date.now(),
      notes: exportNotes,
      rows: panel.analytes.flatMap((a): SummaryRow[] => {
        const raw = (values[a.id] ?? "").trim();
        if (a.kind === "note" || raw === "") return [];
        if (a.kind === "qualitative")
          return [{ name: a.name, display: raw, flag: null, alert: qualitativeAlert(a.id, raw), attention: qualitativeAttention(a.id, raw) && !qualitativeAlert(a.id, raw), unverified: a.unverified }];
        const v = numericVals[a.id];
        if (v === undefined) return [];
        return [{
          name: a.name,
          display: `${censoredMap[a.id] ?? ""}${v} ${a.unit}`.trim(),
          flag: flags[a.id] ?? "none",
          rangeText: formatLabRange(a, effRange(panel, a)),
          custom: isCustom(panel, a),
          composite: compositeFor(panel, a),
          exactLabel: exactLabelFor(panel, a),
          unverified: a.unverified,
        }];
      }),
    });

  const doShare = async () => {
    if (shareBusyRef.current) return; // same-tick double-tap (m2)
    shareBusyRef.current = true;
    const gen = resultGenRef.current;
    try {
      const text = buildSummary();
      const outcome = await shareSummaryText(text);
      if (gen !== resultGenRef.current) return; // stale result
      if (outcome === "copied") setShareMsg(lt(lang, "summaryCopied"));
      else if (outcome === "cancelled")
        setShareMsg("Share cancelled — nothing was copied or sent.");
      else if (outcome === "failed" || outcome === "unavailable")
        // loop9 M7: never silently reroute to WhatsApp/clipboard —
        // the user chooses the fallback (WhatsApp button is labelled).
        setShareMsg("Sharing failed/unavailable here — nothing was copied or sent. Tap WhatsApp below if you want to send it there, or use Print sheet.");
      else setShareMsg(null);
    } finally {
      shareBusyRef.current = false;
    }
  };
  const doWhatsApp = async () => {
    if (shareBusyRef.current) return;
    shareBusyRef.current = true;
    const gen = resultGenRef.current;
    try {
      const opened = await openWhatsAppShare(buildSummary());
      if (gen !== resultGenRef.current) return;
      setShareMsg(opened ? null : "WhatsApp could not be opened — use Share (copy) or Print sheet instead.");
    } finally {
      shareBusyRef.current = false;
    }
  };

  const actions = criticalActions(panel.id, flags, notes, numericVals, {
    band,
    censored: censoredMap,
    qualitative: qualitativeVals,
  });
  const hints = drugHints(panel.id, flags);

  const hasCritical =
    Object.values(flags).some((f) => f === "critical-low" || f === "critical-high") ||
    Object.entries(qualitativeVals).some(([id, v]) => qualitativeAlert(id, v));

  const createReminder = async (hours: number) => {
    if (reminderBusyRef.current) return; // repeated taps never stack (M8/m2)
    reminderBusyRef.current = true;
    const gen = resultGenRef.current;
    setReminderBusy(true);
    try {
    const crit = panel.analytes.find((a) => flags[a.id] === "critical-low" || flags[a.id] === "critical-high");
    const detail = crit && numericVals[crit.id] !== undefined
      ? `${crit.name} ${censoredMap[crit.id] ?? ""}${numericVals[crit.id]} ${crit.unit} — ${flagLabelText(flags[crit.id])}`
      : "Critical result";
    const dueTs = Date.now() + hours * 3600_000;
    const res = await addReminderChecked({
      panelId: panel.id,
      panelTitle: panel.title,
      patientLabel: patientLabel.trim() || undefined,
      detail,
      dueTs,
    }).catch(() => null);
    if (!res?.ok) {
      // Never report a reminder as set when it was not saved.
      if (gen === resultGenRef.current)
        setReminderMsg(`⚠ Reminder could NOT be set — ${res?.message ?? "device storage failed"}. Set a phone alarm instead.`);
      return;
    }
    sessionWrittenRef.current.reminders = true;
    setReminders(res.reminders);
    requestNotificationPermission().catch(() => {});
    if (gen === resultGenRef.current)
      setReminderMsg(
        res.duplicate
          ? "That reminder is already set — no duplicate was created."
          : `${lt(lang, "reminderSetFor")} ${new Date(dueTs).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} (${hours}h)`,
      );
    } finally {
      reminderBusyRef.current = false;
      setReminderBusy(false);
    }
  };

  const printRows: PrintRow[] = panel.analytes.flatMap((a): PrintRow[] => {
    const raw = (values[a.id] ?? "").trim();
    if (a.kind === "note" || raw === "") return [];
    if (a.kind === "qualitative")
      return [{ name: a.name, display: raw, flag: null, alert: qualitativeAlert(a.id, raw), attention: qualitativeAttention(a.id, raw) && !qualitativeAlert(a.id, raw), unverified: a.unverified }];
    const v = numericVals[a.id];
    if (v === undefined) return [];
    const r = effRange(panel, a);
    const rangeText = r
      ? `${isCustom(panel, a) ? "Custom" : "Ref"} ${formatLabRange(a, r)}`
      : "No verified reference";
    return [{
      name: a.name,
      display: `${censoredMap[a.id] ?? ""}${v} ${a.unit}`.trim(),
      flag: flags[a.id] ?? "none",
      rangeText,
      composite: compositeFor(panel, a),
      exactLabel: exactLabelFor(panel, a),
      custom: isCustom(panel, a),
      unverified: a.unverified,
    }];
  });

  const doPrint = () => {
    const html = buildLabSheetHtml({
      panel,
      band,
      ageText: exactAgeDays !== null ? formatAgeDays(exactAgeDays) : undefined,
      sex,
      patientLabel: patientLabel.trim() || undefined,
      rows: printRows,
      notes: exportNotes,
      ts: resultTs || Date.now(),
    });
    if (!printLabSheet(html)) setShareMsg(lt(lang, "printUnavailable"));
  };

  const toggleSpeak = () => {
    if (speaking) {
      speakGenRef.current += 1;
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const gen = ++speakGenRef.current;
    const text = buildSpokenSummary({
      panelTitle: panel.title,
      rows: printRows.map((r) => ({ name: r.name, display: r.display, flag: r.flag, alert: r.alert, attention: r.attention, unverified: r.unverified, composite: r.composite })),
      firstNote: exportNotes[0],
    });
    if (speakText(text, () => { if (gen === speakGenRef.current) setSpeaking(false); }))
      setSpeaking(true);
  };

  const openRelated = (l: RelatedLink) => {
    if (l.route.kind === "drug") router.push({ pathname: "/drug/[id]", params: { id: l.route.id } } as any);
    else if (l.route.kind === "tool") router.push(`/tool/${l.route.id}` as any);
    else {
      // Calcs tab → Electrolyte Correction section, pre-filled with this
      // result's abnormal K⁺/Na⁺ and the app's patient weight when set.
      const params: Record<string, string> = { section: "elec" };
      const pf = l.route.prefill;
      if (pf?.k !== undefined) { params.k = String(pf.k); params.ion = "K"; }
      if (pf?.na !== undefined) { params.na = String(pf.na); if (!params.ion) params.ion = "Na"; }
      if (weightKg > 0) params.wt = String(weightKg);
      router.push({ pathname: "/(tabs)/calcs", params } as any);
    }
  };

  return (
    <View style={{ gap: 12 }}>
      <OfflineBanner />
      {renderRestoreFailed()}
      {renderInFlight()}
      {renderStash()}
      {renderLoadFailed()}
      <TouchableOpacity onPress={() => goScreen({ kind: "input", panel })} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Feather name="arrow-left" size={16} color={ACCENT} />
        <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: ACCENT }}>{lt(lang, "editValues")}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => {
          // loop10 m1: a genuine repeat draw with identical values —
          // new draw identity, same grid; re-confirm saves separately.
          confirmRecorder.current.invalidate();
          lastSavedRef.current = "";
          savedEntryRef.current = null;
          setExcludeEntryTs([]);
          setConfirmed(false);
          setHistorySaveState(null);
          setScanMsg("New draw started with the same values — check every value against the new report, tick confirm, and show results to save it as a separate draw.");
          goScreen({ kind: "input", panel });
        }}
        activeOpacity={0.8}
        style={{ borderColor: ACCENT, borderWidth: 1.5, borderRadius: 10, padding: 10, alignItems: "center" }}
      >
        <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: ACCENT }}>
          New draw — same values (repeat sample)
        </Text>
      </TouchableOpacity>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>{panel.title} — {lt(lang, "resultsWord")}</CTitle>
        <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginBottom: 2 }}>
          {lt(lang, "ageBand")}: {bandLabel}{exactAgeDays !== null ? ` · exact age ${formatAgeDays(exactAgeDays)}` : " · no exact age (sub-age composite bands)"}{sex !== "unspecified" ? ` · ${sex}` : ""}{patientLabel.trim() ? ` · ${patientLabel.trim()}` : ""} · {abnormalCount} of {enteredFlags} {lt(lang, "flaggedOutside")}
          {censoredCount > 0 ? ` · ${censoredCount} censored (bound only)` : ""}
          {borderlineCount > 0 ? ` · ${borderlineCount} borderline` : ""}
        </Text>
        {historySaveState === "failed" ? (
          <Text style={{ fontSize: Math.round(11.5 * ts), fontWeight: "800", color: "#DC2626", marginBottom: 8 }}>
            ⚠ NOT saved to history — {historySaveMsg ?? "device storage failed"}, so this result will be lost when the app reloads. Share/print it now if you need the record.
          </Text>
        ) : historySaveState === "saved" ? (
          <Text style={{ fontSize: Math.round(11.5 * ts), color: ACCENT, marginBottom: 8 }}>{lt(lang, "savedToHistory")}</Text>
        ) : (
          <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginBottom: 8 }}>Saving to this device's history…</Text>
        )}
        {recorderNotice ? (
          <Text style={{ fontSize: Math.round(11.5 * ts), fontWeight: "800", color: "#D97706", marginBottom: 8, lineHeight: Math.round(16 * ts) }}>
            {recorderNotice}
          </Text>
        ) : null}
        <View style={{ marginBottom: 8 }}>{renderUnitNote(panel.id)}</View>
        <View style={{ gap: 10 }}>
          {panel.analytes.map((a) => {
            const raw = (values[a.id] ?? "").trim();
            if (a.kind === "note" || raw === "") return null;
            if (a.kind === "qualitative") {
              const alert = qualitativeAlert(a.id, raw);
              const attention = qualitativeAttention(a.id, raw) && !alert;
              return (
                <View key={a.id} style={{ gap: 2 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                    <Text style={{ flex: 1, fontSize: Math.round(13.5 * ts), color: p.tp, fontWeight: "600" }}>{a.name}</Text>
                    <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: alert ? "#DC2626" : attention ? "#D97706" : p.tp }}>{raw}</Text>
                    {alert ? (
                      <View style={{ backgroundColor: "#DC262622", borderColor: "#DC2626", borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
                        <Text style={{ fontSize: Math.round(10.5 * ts), fontWeight: "800", color: "#DC2626" }}>⚠ ALERT</Text>
                      </View>
                    ) : attention ? (
                      <View style={{ backgroundColor: "#D9770622", borderColor: "#D97706", borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
                        <Text style={{ fontSize: Math.round(10.5 * ts), fontWeight: "800", color: "#D97706" }}>⚠ ATTENTION</Text>
                      </View>
                    ) : null}
                  </View>
                  {a.note ? <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, lineHeight: Math.round(16 * ts) }}>{a.note}</Text> : null}
                </View>
              );
            }
            const v = numericVals[a.id];
            const f = flags[a.id] ?? "none";
            const r = effRange(panel, a);
            const custom = isCustom(panel, a);
            const def = getRange(a, band, sex);
            const d = deltas[a.id];
            const trend = v !== undefined && !censoredMap[a.id]
              ? trendSeries(history, panel.id, a.id, 5, { ts: resultTs || Date.now(), value: v }, identity, excludeEntryTs)
              : [];
            return (
              <View key={a.id} style={{ gap: 2 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <Text style={{ flex: 1, fontSize: Math.round(13.5 * ts), color: p.tp, fontWeight: "600" }}>{a.name}</Text>
                  <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: p.tp }}>
                    {v !== undefined ? `${censoredMap[a.id] ?? ""}${v}` : raw} {a.unit}
                  </Text>
                  <View style={{ backgroundColor: FLAG_COLORS[f] + "22", borderColor: FLAG_COLORS[f], borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
                    <Text style={{ fontSize: Math.round(10.5 * ts), fontWeight: "800", color: FLAG_COLORS[f] }}>
                      {flagLabelText(f)}
                    </Text>
                  </View>
                </View>
                <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm }}>
                  {r
                    ? `${custom ? lt(lang, "customRange") : lt(lang, "reference")} (${bandLabel.toLowerCase()}${sex !== "unspecified" && isSexSpecific(a, band) ? `, ${sex}` : ""}): ${formatLabRange(a, r)}`
                    : lt(lang, "refPending")}
                  {custom && def ? ` · ${lt(lang, "defaultWord")}: ${formatLabRange(a, def)}` : ""}
                  {exactLabelFor(panel, a) ? ` · exact age: ${exactLabelFor(panel, a)}` : ""}
                  {compositeFor(panel, a) ? " · ⚠ sub-age composite band — check the note/source below for the exact-age limit" : ""}
                  {a.unverified ? " · ⚠ UNVERIFIED RANGE — not checked against Harriet Lane/Nelson; confirm with your lab" : ""}
                  {a.source ? ` · ${a.source}` : ""}
                </Text>
                {d ? (
                  <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm }}>
                    {d.direction === "up" ? "▲" : d.direction === "down" ? "▼" : "●"}{" "}
                    {d.delta > 0 ? "+" : ""}{fmtNum(d.delta, 2)} {a.unit} vs {lt(lang, "previousWord").toLowerCase()} {d.previous} {a.unit} ({new Date(d.previousTs).toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })})
                  </Text>
                ) : null}
                {trend.length >= 2 ? (
                  <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm }}>
                    {lt(lang, "trendWord")}: {trend.map((pt) => `${fmtNum(pt.value, 2)} (${new Date(pt.ts).toLocaleDateString([], { day: "numeric", month: "short" })})`).join(" → ")} {a.unit}
                  </Text>
                ) : null}
                {/* loop13 M2: composite rows show their note even
                    when the flag is Normal — that is exactly when
                    the exact-age limit can differ from the flag. */}
                {a.note && (f !== "normal" && f !== "none" || a.id === "bili-t" || compositeFor(panel, a)) ? (
                  <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, lineHeight: Math.round(16 * ts) }}>{a.note}</Text>
                ) : null}
              </View>
            );
          })}
        </View>
      </CCard>

      {notes.length > 0 ? (
        <CBox isDark={isDark} color={ACCENT} title={lt(lang, "interpretation")} items={notes} />
      ) : (
        <CBox isDark={isDark} color={ACCENT} title={lt(lang, "interpretation")} text={lt(lang, "noPatternNotes")} />
      )}

      {hints.length > 0 ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color="#D97706">{lt(lang, "drugHintTitle")}</CTitle>
          <View style={{ gap: 12 }}>
            {hints.map((h) => (
              <View key={h.id} style={{ gap: 6 }}>
                <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: p.tp }}>{h.title}</Text>
                <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(17.5 * ts) }}>{h.blurb}</Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                  {h.drugs.map((d) =>
                    d.drugId ? (
                      <TouchableOpacity
                        key={d.name}
                        onPress={() => router.push({ pathname: "/drug/[id]", params: { id: d.drugId } } as any)}
                        activeOpacity={0.8}
                        style={{
                          backgroundColor: ACCENT + "14", borderColor: ACCENT + "55", borderWidth: 1, borderRadius: 999,
                          paddingHorizontal: 11, paddingVertical: 6, flexDirection: "row", alignItems: "center", gap: 5,
                        }}
                      >
                        <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "700", color: p.tp }}>{d.name}</Text>
                        <Feather name="chevron-right" size={13} color={ACCENT} />
                      </TouchableOpacity>
                    ) : (
                      <View
                        key={d.name}
                        style={{
                          backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 999,
                          paddingHorizontal: 11, paddingVertical: 6,
                        }}
                      >
                        <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "700", color: p.tp }}>{d.name}</Text>
                      </View>
                    ),
                  )}
                </View>
                <CRef isDark={isDark}>{lt(lang, "reference")}: {h.reference}</CRef>
              </View>
            ))}
          </View>
        </CCard>
      ) : null}

      {actions.map((card) => (
        <CCard key={card.id} isDark={isDark}>
          <View style={{ borderLeftWidth: 4, borderLeftColor: "#DC2626", paddingLeft: 10 }}>
            <Text style={{ fontSize: Math.round(15 * ts), fontWeight: "900", color: "#DC2626" }}>
              ⚠ IMMEDIATE ACTIONS — {card.title}
            </Text>
          </View>
          <View style={{ gap: 5, marginTop: 9 }}>
            {card.steps.map((s, i) => (
              <Text key={i} style={{ fontSize: Math.round(13 * ts), color: p.tp, lineHeight: Math.round(18.5 * ts) }}>
                • {s}
              </Text>
            ))}
          </View>
          {card.links.length > 0 ? (
            <View style={{ gap: 8, marginTop: 11 }}>
              {card.links.map((l) => (
                <TouchableOpacity
                  key={l.label}
                  onPress={() => openRelated(l)}
                  activeOpacity={0.8}
                  style={{
                    backgroundColor: "#DC262614", borderColor: "#DC262655", borderWidth: 1, borderRadius: 12,
                    padding: 12, flexDirection: "row", alignItems: "center", gap: 10,
                  }}
                >
                  <Feather name="external-link" size={16} color="#DC2626" />
                  <Text style={{ flex: 1, fontSize: Math.round(13.5 * ts), fontWeight: "700", color: p.tp }}>{l.label}</Text>
                  <Feather name="chevron-right" size={16} color={p.tm} />
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
          <View style={{ marginTop: 10 }}>
            <CRef isDark={isDark}>{lt(lang, "reference")}: {card.reference}</CRef>
          </View>
        </CCard>
      ))}

      {links.length > 0 ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark}>{lt(lang, "relatedWord")}</CTitle>
          <View style={{ gap: 8 }}>
            {links.map((l) => (
              <TouchableOpacity
                key={l.label}
                onPress={() => openRelated(l)}
                activeOpacity={0.8}
                style={{
                  backgroundColor: ACCENT + "14", borderColor: ACCENT + "55", borderWidth: 1, borderRadius: 12,
                  padding: 12, flexDirection: "row", alignItems: "center", gap: 10,
                }}
              >
                <Feather name="external-link" size={16} color={ACCENT} />
                <Text style={{ flex: 1, fontSize: Math.round(13.5 * ts), fontWeight: "700", color: p.tp }}>{l.label}</Text>
                <Feather name="chevron-right" size={16} color={p.tm} />
              </TouchableOpacity>
            ))}
          </View>
        </CCard>
      ) : null}

      {hasCritical ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color="#DC2626">{lt(lang, "reminderTitle")}</CTitle>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {[1, 2, 4].map((h) => (
              <TouchableOpacity
                key={h}
                onPress={() => createReminder(h)}
                disabled={reminderBusy}
                activeOpacity={0.8}
                style={{
                  flex: 1, backgroundColor: "#DC262614", borderColor: "#DC262655", borderWidth: 1, borderRadius: 12,
                  padding: 13, alignItems: "center",
                }}
              >
                <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: p.tp }}>{h}h</Text>
              </TouchableOpacity>
            ))}
          </View>
          {reminderMsg ? (
            <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: ACCENT, marginTop: 9 }}>{reminderMsg}</Text>
          ) : null}
          <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 9, lineHeight: Math.round(16 * ts) }}>
            {lt(lang, "reminderNote")}
          </Text>
        </CCard>
      ) : null}

      <View style={{ flexDirection: "row", gap: 8 }}>
        <TouchableOpacity
          onPress={doShare}
          activeOpacity={0.8}
          style={{ flex: 1, backgroundColor: ACCENT, borderRadius: 12, padding: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}
        >
          <Feather name="share-2" size={17} color="#FFF" />
          <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: "#FFF" }}>{lt(lang, "shareSummary")}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={doWhatsApp}
          activeOpacity={0.8}
          style={{ backgroundColor: "#25D366", borderRadius: 12, padding: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}
        >
          <Feather name="message-circle" size={17} color="#FFF" />
          <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: "#FFF" }}>WhatsApp</Text>
        </TouchableOpacity>
      </View>
      {shareMsg ? <Text style={{ fontSize: Math.round(12 * ts), color: ACCENT }}>{shareMsg}</Text> : null}

      <TouchableOpacity
        onPress={() => { calcDraftRef.current = null; setCalcSeedVersion((v) => v + 1); setCalcFromResults(true); goScreen({ kind: "calc" }); }}
        activeOpacity={0.8}
        style={{
          backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 13,
          flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
        }}
      >
        <Feather name="percent" size={17} color={ACCENT} />
        <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: p.tp }}>
          Calculations from these values (same patient){panel.id === "vbg" || panel.id === "cap-gas" ? " — venous/capillary pCO₂/pO₂ are NOT seeded as arterial" : ""}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={doPrint}
        activeOpacity={0.8}
        style={{
          backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 13,
          flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
        }}
      >
        <Feather name="printer" size={17} color={ACCENT} />
        <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: p.tp }}>{lt(lang, "printSheet")}</Text>
      </TouchableOpacity>

      {speechSynthesisSupported() ? (
        <TouchableOpacity
          onPress={toggleSpeak}
          activeOpacity={0.8}
          style={{
            backgroundColor: speaking ? "#DC262614" : p.chipBg, borderColor: speaking ? "#DC2626" : p.border,
            borderWidth: 1, borderRadius: 12, padding: 13,
            flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
          }}
        >
          <Feather name={speaking ? "square" : "volume-2"} size={17} color={speaking ? "#DC2626" : ACCENT} />
          <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: p.tp }}>
            {speaking ? lt(lang, "stopReading") : lt(lang, "listenResult")}
          </Text>
        </TouchableOpacity>
      ) : null}

      <CBox
        isDark={isDark}
        color="#D97706"
        title={lt(lang, "decisionSupportTitle")}
        text={lt(lang, "decisionSupportText")}
      />
      <CRef isDark={isDark}>{lt(lang, "reference")}: {panel.reference}</CRef>

      <TouchableOpacity
        onPress={() => { resetForNewPatient(); setScreen({ kind: "panels" }); }}
        activeOpacity={0.8}
        style={{ backgroundColor: ACCENT, borderRadius: 12, padding: 15, alignItems: "center" }}
      >
        <Text style={{ fontSize: Math.round(15 * ts), fontWeight: "800", color: "#FFF" }}>{lt(lang, "newScan")}</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── one analyte row in the confirm grid ─────────────────────────────────────
function AnalyteRow({
  a, range, custom, composite, exactLabel, isDark, value, onChange, unit, hasAltUnits, onCycleUnit, voiceOk, listening, onVoice,
  conflictValues, onPickConflict, onResolveConflict, uncertain, uncertainLabel, onMarkChecked,
}: {
  a: Analyte;
  range: RangeSet | null;
  custom: boolean;
  /** loop15 m3: sub-age composite band (suppressed under custom) */
  composite?: boolean;
  /** HL exact-age sub-age wording when the exact limit is in use */
  exactLabel?: string;
  isDark: boolean;
  value: string;
  onChange: (v: string) => void;
  unit: string;
  hasAltUnits: boolean;
  onCycleUnit: () => void;
  voiceOk: boolean;
  listening: boolean;
  onVoice: () => void;
  /** set when several photos read this analyte differently — all readings shown */
  conflictValues?: (number | string)[];
  onPickConflict?: (v: string) => void;
  onResolveConflict?: () => void;
  /** the scan model itself was unsure of this reading — amber double-check mark */
  uncertain?: boolean;
  uncertainLabel?: string;
  onMarkChecked?: () => void;
}) {
  const ts = useTs();
  const p = palette(isDark);
  if (a.kind === "note") {
    return (
      <View style={{ backgroundColor: p.chipBg, borderRadius: 10, padding: 10 }}>
        <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp, marginBottom: 2 }}>{a.name}</Text>
        <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, lineHeight: Math.round(17 * ts) }}>{a.note}</Text>
      </View>
    );
  }
  // range hint in the DISPLAY unit
  let rangeHint: string | null = null;
  if (a.kind === "numeric") {
    if (range) {
      const alts = ANALYTE_ALT_UNITS[a.id];
      const inAlt = unit !== a.unit && alts;
      const alt = inAlt ? alts.find((x) => x.unit === unit) : undefined;
      rangeHint = `${custom ? "Custom" : "Ref"} ${formatLabRange(a, range, unit, alt ? alt.factor : 1)}${exactLabel ? ` · exact age: ${exactLabel}` : composite ? " · ⚠ sub-age composite — exact-age limit may differ" : ""}${a.unverified ? " · UNVERIFIED" : ""}`;
    } else {
      // UNVERIFIED tag on EVERY surface (loop6 u1): even with no range
      // for this band, an unverified analyte says so in the grid.
      rangeHint = a.unverified
        ? "Ref verification pending · UNVERIFIED"
        : "Ref verification pending";
    }
  }
  return (
    <View style={{ gap: 5 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
        <Text style={{ flex: 1, fontSize: Math.round(13.5 * ts), fontWeight: "700", color: p.tp }}>
          {a.name}
          {a.optional ? <Text style={{ color: p.tm, fontWeight: "600" }}> (if printed)</Text> : null}
        </Text>
        {a.kind === "numeric" ? (
          <Text style={{ fontSize: Math.round(11 * ts), color: custom ? ACCENT : p.tm }}>{rangeHint}</Text>
        ) : null}
      </View>
      {a.kind === "numeric" ? (
        <View style={{ flexDirection: "row", gap: 6, alignItems: "stretch" }}>
          <TextInput
            style={{
              flex: 1, color: p.tp, backgroundColor: p.inputBg,
              borderColor: uncertain ? "#D97706" : p.border, borderWidth: uncertain ? 2 : 1, borderRadius: 10,
              paddingHorizontal: 12, paddingVertical: 11, fontSize: Math.round(16 * ts), fontWeight: "600",
            }}
            value={value}
            onChangeText={onChange}
            keyboardType="decimal-pad"
            placeholder={unit ? `value in ${unit}` : "value"}
            placeholderTextColor={p.tm}
          />
          {hasAltUnits ? (
            <TouchableOpacity
              onPress={onCycleUnit}
              activeOpacity={0.8}
              style={{
                backgroundColor: p.chipBg, borderColor: ACCENT, borderWidth: 1, borderRadius: 10,
                paddingHorizontal: 10, alignItems: "center", justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: Math.round(11.5 * ts), fontWeight: "800", color: ACCENT }}>{unit}</Text>
            </TouchableOpacity>
          ) : null}
          {(["<", ">", "≤", "≥"] as const).map((c) => (
            <TouchableOpacity
              key={c}
              onPress={() => {
                const bare = value.replace(/^(<=|>=|<|>|≤|≥)\s*/, "");
                onChange(value.startsWith(c) ? bare : `${c}${bare}`);
              }}
              activeOpacity={0.8}
              style={{
                backgroundColor: value.startsWith(c) ? "#7C3AED" : p.chipBg,
                borderColor: "#7C3AED", borderWidth: 1, borderRadius: 10,
                paddingHorizontal: 8, alignItems: "center", justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: value.startsWith(c) ? "#FFF" : "#7C3AED" }}>{c}</Text>
            </TouchableOpacity>
          ))}
          {a.id === "be" ? (
            <TouchableOpacity
              onPress={() => {
                // m6: decimal pads may lack "−" — manual negative base
                // excess must be typeable.
                const m = /^(<=|>=|<|>|≤|≥)?\s*(-?)(.*)$/.exec(value);
                if (m) onChange(`${m[1] ?? ""}${m[2] === "-" ? "" : "-"}${m[3]}`);
              }}
              activeOpacity={0.8}
              style={{
                backgroundColor: /(^|[<>≤≥])\s*-/.test(value) ? "#7C3AED" : p.chipBg,
                borderColor: "#7C3AED", borderWidth: 1, borderRadius: 10,
                paddingHorizontal: 8, alignItems: "center", justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: /(^|[<>≤≥])\s*-/.test(value) ? "#FFF" : "#7C3AED" }}>−</Text>
            </TouchableOpacity>
          ) : null}
          {voiceOk ? (
            <TouchableOpacity
              onPress={onVoice}
              activeOpacity={0.8}
              style={{
                backgroundColor: listening ? "#DC2626" : p.chipBg, borderColor: listening ? "#DC2626" : p.border,
                borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, alignItems: "center", justifyContent: "center",
              }}
            >
              <Feather name="mic" size={17} color={listening ? "#FFF" : ACCENT} />
            </TouchableOpacity>
          ) : null}
        </View>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {(a.options ?? []).map((o) => (
            <CChip key={o} isDark={isDark} label={o} color={qualitativeAlert(a.id, o) ? "#DC2626" : ACCENT} selected={value === o} onPress={() => onChange(value === o ? "" : o)} />
          ))}
        </View>
      )}
      {uncertain ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={{ flex: 1, fontSize: Math.round(12 * ts), fontWeight: "800", color: "#D97706" }}>
            ⚠ {uncertainLabel}
          </Text>
          {onMarkChecked ? (
            <TouchableOpacity
              onPress={onMarkChecked}
              activeOpacity={0.8}
              style={{ backgroundColor: "#D97706", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 }}
            >
              <Text style={{ fontSize: Math.round(11.5 * ts), fontWeight: "800", color: "#FFF" }}>
                {value.trim() !== "" ? "Checked against report ✓" : "Checked — leave blank / enter manually ✓"}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
      {conflictValues && conflictValues.length > 1 ? (
        <View
          style={{
            backgroundColor: "#DC262614", borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 10,
            padding: 10, gap: 7,
          }}
        >
          <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: "#DC2626", lineHeight: Math.round(16 * ts) }}>
            ⚠ Read differently across the photos — tap the value printed on the report{a.kind === "numeric" && a.unit ? ` (readings in ${a.unit}${unit !== a.unit ? `; the field is showing ${unit} and the picked reading will be converted` : ""})` : ""}:
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {conflictChips(conflictValues, value).map((chip) => {
              // Identity, not digit equality (loop11 M4): the
              // current-field chip is in the DISPLAY unit; conflict
              // readings are primary-unit. Equal digits in different
              // units are different chips — a conflict chip is never
              // selected as if it were the current value.
              const isCurrent = chip.source === "current";
              const chipUnit = isCurrent ? unit : a.unit;
              const base = a.kind === "numeric" && chipUnit ? `${chip.value} ${chipUnit}` : chip.value;
              return (
                <CChip
                  key={`${chip.source}:${chip.value}`}
                  isDark={isDark}
                  label={isCurrent ? `${base} (current field)` : base}
                  color="#DC2626"
                  selected={isCurrent}
                  onPress={() => isCurrent ? onResolveConflict?.() : onPickConflict?.(chip.value)}
                />
              );
            })}
          </View>
          <Text style={{ fontSize: Math.round(11.5 * ts), color: "#DC2626", lineHeight: Math.round(16 * ts) }}>
            Results stay blocked until this is resolved. If neither reading is correct, type the printed value above, then confirm it:
          </Text>
          <TouchableOpacity
            onPress={() => onResolveConflict?.()}
            disabled={value.trim() === ""}
            activeOpacity={0.8}
            style={{
              backgroundColor: value.trim() === "" ? p.chipBg : "#DC2626", borderRadius: 9,
              paddingHorizontal: 11, paddingVertical: 8, alignSelf: "flex-start",
            }}
          >
            <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: value.trim() === "" ? p.tm : "#FFF" }}>
              Use current field value “{value.trim() || "—"}{a.kind === "numeric" && unit ? ` ${unit}` : ""}” ✓
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}
