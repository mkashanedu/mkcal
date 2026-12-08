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
 * switch between English and Roman Urdu. Manual mode is fully
 * self-contained and works offline.
 *
 * Privacy: before any photo is sent, the clinician must pass a "hide
 * patient identity" step — black-out boxes are burned into a downscaled
 * (≤1600 px) JPEG copy, and only that redacted copy leaves the device;
 * the original is never uploaded or stored, the patient label is never
 * included in the request, and the server function processes the image
 * in memory only (nothing stored or logged). A report can be scanned as
 * up to 3 photos (extracted once; conflicting readings are ALL shown in
 * the confirm grid, never silently merged) or as a PDF — PDFs cannot be
 * blacked out in-app, so an honest "sent as-is" warning is confirmed
 * first. Scans attempted while offline are queued on-device (redacted
 * copies only) and auto-send when the browser comes back online.
 *
 * X-Ray and ECG are guided checklists that summarise the clinician's own
 * observations — they make no automated diagnosis, and say so on screen.
 */
import React, { useEffect, useRef, useState } from "react";
import { Image, Platform, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { AGE_BANDS, AgeBand, Analyte, LAB_PANELS, LabPanel, RangeSet, getRange } from "@/constants/labRanges";
import { ANALYTE_ALT_UNITS, fromAltUnit, toAltUnit } from "@/constants/labUnits";
import { FLAG_LABEL, Flag, flagValue, interpretGas, panelNotes } from "@/lib/labInterpret";
import { computeDeltas, dueReminders, fmtNum, trendSeries, upcomingReminders } from "@/lib/labCalc";
import { lt } from "@/lib/labI18n";
import {
  CustomRanges, LabHistoryEntry, LabLang, PanelNotes, clearHistory, deleteHistoryEntry, getCustomRange,
  loadCustomRanges, loadHistory, loadLabLang, loadPanelNotes, saveCustomRanges, saveHistoryEntry,
  saveLabLang, savePanelNotes,
} from "@/lib/labStore";
import { useWeight } from "@/context/WeightContext";
import { drugHints } from "@/lib/labDrugHints";
import {
  LabReminder, addReminder, armAllReminders, loadReminders, removeReminder,
  requestNotificationPermission,
} from "@/lib/labReminders";
import { buildSpokenSummary, speakText, speechSynthesisSupported, stopSpeaking } from "@/lib/labSpeech";
import { buildHandoverSummary, openWhatsAppShare, shareSummaryText } from "@/lib/labShare";
import { RelatedLink, relatedLinks } from "@/lib/labRelated";
import { criticalActions } from "@/lib/labActions";
import { buildLabSheetHtml, printLabSheet, PrintRow } from "@/lib/labPrint";
import {
  QueuedScan, browserOffline, enqueueScan, loadQueue, removeQueuedScan,
} from "@/lib/labQueue";
import { checkPhotoQuality } from "@/lib/labImageQ";
import { speechSupported, startVoiceEntry } from "@/lib/labVoice";
import { CBox, CCard, CChip, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { OfflineBanner, useOnlineStatus } from "@/components/OfflineBanner";
import { callAi, numbersAreGrounded } from "@/lib/aiClient";
import { EcgHelper } from "@/components/lab/EcgHelper";
import { LabRedact } from "@/components/lab/LabRedact";
import { LabCalcPanel, CalcSeed } from "@/components/lab/LabCalcPanel";
import { LabHistoryView } from "@/components/lab/LabHistoryView";
import { LabSettingsView } from "@/components/lab/LabSettingsView";

const ACCENT = "#0D9488";
const GAS_PANELS = ["abg", "vbg", "cap-gas"];

const FLAG_COLORS: Record<Flag, string> = {
  "critical-low": "#DC2626",
  "critical-high": "#DC2626",
  low: "#2563EB",
  high: "#D97706",
  normal: "#16A34A",
  none: "#64748B",
};

// ─── web photo picker (camera via capture, or gallery) ───────────────────────
function pickImageFile(cb: (dataUrl: string) => void): boolean {
  if (Platform.OS !== "web") return false;
  const g: any = globalThis as any;
  if (!g.document) return false;
  const input = g.document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.capture = "environment";
  input.onchange = () => {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new g.FileReader();
    reader.onload = () => cb(String(reader.result));
    reader.readAsDataURL(file);
  };
  input.click();
  return true;
}

/** one extracted value — an array means the photos/pages disagreed */
export type ScanValue = number | string | (number | string)[];

interface ScanResponse {
  values?: Record<string, ScanValue>;
  /** analyte KEYS ("panelId:analyteId") the model itself read from a
   *  hard-to-read area — its own certainty mark, never set for typed values */
  uncertain?: string[];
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

async function requestScan(payload: ScanPayload, panel: LabPanel | null): Promise<ScanResponse> {
  const analytes = panel
    ? panel.analytes
        .filter((a) => a.kind !== "note")
        .map((a) => ({ key: `${panel.id}:${a.id}`, name: a.name, unit: a.unit, kind: a.kind, options: a.options }))
    : LAB_PANELS.flatMap((p) =>
        p.analytes
          .filter((a) => a.kind !== "note")
          .map((a) => ({ key: `${p.id}:${a.id}`, panel: p.id, name: a.name, unit: a.unit, kind: a.kind, options: a.options })),
      );
  // NOTE: the payload is only the (already redacted) photos / the PDF the
  // user confirmed sending, the panel id and the analyte definitions. The
  // on-device patient label is NEVER sent — it stays in local history on
  // this device only.
  const res = await fetch("/.netlify/functions/lab-scan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...payload,
      panel: panel ? panel.id : "auto",
      analytes,
      panels: panel ? undefined : LAB_PANELS.map((p) => ({ id: p.id, title: p.title })),
    }),
  });
  const body = (await res.json().catch(() => ({}))) as ScanResponse;
  if (body.error === QUOTA_CODE || body.code === QUOTA_CODE) throw quotaError();
  if (!res.ok) throw new Error(`scan HTTP ${res.status}`);
  return body;
}

/** network-layer failure (offline / function unreachable) vs an HTTP error */
const isNetworkError = (e: unknown): boolean =>
  browserOffline() || (typeof TypeError !== "undefined" && e instanceof TypeError);

// ─── web scan picker: up to 3 photos of one report, or a single PDF ─────────
export interface PickedScanFile {
  kind: "image" | "pdf";
  dataUrl: string;
}

const MAX_SCAN_PHOTOS = 3;

function pickScanFiles(cb: (files: PickedScanFile[]) => void): boolean {
  if (Platform.OS !== "web") return false;
  const g: any = globalThis as any;
  if (!g.document) return false;
  const input = g.document.createElement("input");
  input.type = "file";
  input.accept = "image/*,application/pdf";
  input.multiple = true;
  input.onchange = () => {
    const files = Array.from((input.files ?? []) as File[]);
    if (files.length === 0) return;
    // a PDF is scanned on its own — if one was picked, it wins
    const pdfFile = files.find((f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name));
    const chosen = pdfFile ? [pdfFile] : files.slice(0, MAX_SCAN_PHOTOS);
    const out: PickedScanFile[] = [];
    let remaining = chosen.length;
    chosen.forEach((file) => {
      const reader = new g.FileReader();
      reader.onload = () => {
        out.push({
          kind: file.type === "application/pdf" || /\.pdf$/i.test(file.name) ? "pdf" : "image",
          dataUrl: String(reader.result),
        });
        remaining -= 1;
        if (remaining === 0) cb(out);
      };
      reader.onerror = () => {
        remaining -= 1;
        if (remaining === 0 && out.length > 0) cb(out);
      };
      reader.readAsDataURL(file);
    });
  };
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

interface QualityWarn {
  dataUrls: string[];
  panel: LabPanel | null;
  reasons: string[];
}

export function LabScanTool({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const router = useRouter();
  const [band, setBand] = useState<AgeBand>("child");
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
  const [sessionVals, setSessionVals] = useState<Record<string, number>>({});
  const [patientLabel, setPatientLabel] = useState("");
  const [unitSel, setUnitSel] = useState<Record<string, number>>({}); // analyteId → alt index, -1/undefined = primary
  const [qualityWarn, setQualityWarn] = useState<QualityWarn | null>(null);
  const [redact, setRedact] = useState<{ queue: string[]; done: string[]; panel: LabPanel | null } | null>(null);
  const [conflicts, setConflicts] = useState<Record<string, (number | string)[]>>({});
  const [pdfPending, setPdfPending] = useState<{ dataUrl: string; panel: LabPanel | null } | null>(null);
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
  // AI tashreeh (plain-language explanation) state — results screen only
  const [aiLang, setAiLang] = useState<"en" | "ur">("en");
  const [aiText, setAiText] = useState<string | null>(null);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const online = useOnlineStatus();
  const voiceSession = useRef<{ stop: () => void } | null>(null);
  const lastSavedRef = useRef<string>("");
  const { weight: weightKg } = useWeight();

  useEffect(() => {
    loadHistory().then(setHistory).catch(() => {});
    loadCustomRanges().then(setCustoms).catch(() => {});
    loadLabLang().then(setLang).catch(() => {});
    loadQueue().then(setPending).catch(() => {});
    loadPanelNotes().then(setUnitNotes).catch(() => {});
    loadReminders().then(setReminders).catch(() => {});
  }, []);

  // Best-effort reminder timers: armed while the app is open; a firing
  // timer reloads the list so the due banner appears (and a browser
  // Notification fires inside labReminders when permission was granted).
  useEffect(() => {
    armAllReminders(reminders, () => {
      loadReminders().then(setReminders).catch(() => {});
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

  const changeLang = (l: LabLang) => {
    setLang(l);
    saveLabLang(l).catch(() => {});
  };

  const flagLabel = (f: Flag): string => {
    if (lang === "en") return f === "none" ? "NO REF" : FLAG_LABEL[f];
    switch (f) {
      case "low": return lt(lang, "flagLow");
      case "normal": return lt(lang, "flagNormal");
      case "high": return lt(lang, "flagHigh");
      case "critical-low": return lt(lang, "flagCritLow");
      case "critical-high": return lt(lang, "flagCritHigh");
      default: return lt(lang, "flagNoRef");
    }
  };

  /** effective range for an analyte: custom lab range wins over published */
  const effRange = (panel: LabPanel, a: Analyte): RangeSet | null =>
    getCustomRange(customs, panel.id, a.id, band) ?? getRange(a, band);
  const isCustom = (panel: LabPanel, a: Analyte): boolean =>
    !!getCustomRange(customs, panel.id, a.id, band);

  // ── units ──
  const altIndex = (a: Analyte): number => unitSel[a.id] ?? -1;
  const displayUnit = (a: Analyte): string => {
    const alts = ANALYTE_ALT_UNITS[a.id];
    const idx = altIndex(a);
    return alts && idx >= 0 && alts[idx] ? alts[idx].unit : a.unit;
  };
  /** parse a display string (in the currently selected unit) → primary-unit number */
  const toPrimary = (a: Analyte, raw: string): number | undefined => {
    const v = parseFloat((raw ?? "").replace(",", "."));
    if (Number.isNaN(v)) return undefined;
    const alts = ANALYTE_ALT_UNITS[a.id];
    const idx = altIndex(a);
    return alts && idx >= 0 && alts[idx] ? fromAltUnit(v, alts[idx]) : v;
  };
  const cycleUnit = (a: Analyte) => {
    const alts = ANALYTE_ALT_UNITS[a.id];
    if (!alts || alts.length === 0) return;
    const cur = altIndex(a);
    const next = cur >= alts.length - 1 ? -1 : cur + 1;
    // convert the typed value so the number on screen stays the same quantity
    setValues((prev) => {
      const raw = prev[a.id];
      if (raw === undefined || raw.trim() === "") return prev;
      const primary = toPrimary(a, raw);
      if (primary === undefined) return prev;
      const shown = next === -1 ? primary : toAltUnit(primary, alts[next]);
      const dec = next === -1 ? 2 : alts[next].decimals;
      return { ...prev, [a.id]: String(Math.round(shown * 10 ** dec) / 10 ** dec) };
    });
    setUnitSel((prev) => ({ ...prev, [a.id]: next }));
    setConfirmed(false);
  };

  const setValue = (id: string, v: string) => {
    setValues((prev) => ({ ...prev, [id]: v }));
    setConfirmed(false); // any edit re-arms the safety confirmation
    // editing a value clears its uncertain mark — the clinician has now
    // looked at it, and typed values are never marked uncertain
    setUncertainIds((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
    // typing/picking a value settles any multi-photo conflict for it
    setConflicts((prev) => {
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
  ) => {
    setValues(prefill ?? {});
    setConflicts(conflictMap ?? {});
    // Uncertain marks come ONLY from a photo scan (the model's own
    // certainty); a manual open always starts with none.
    setUncertainIds(uncertainMap ?? {});
    setReminderMsg(null);
    setConfirmed(false);
    setScanMsg(msg ?? null);
    setScreen({ kind: "input", panel });
  };

  /** Turn a successful scan response into the confirm grid. */
  const applyScanResponse = (r: ScanResponse, panel: LabPanel | null) => {
    const target = panel ?? LAB_PANELS.find((x) => x.id === r.detectedPanel);
    if (!target) {
      setScanMsg("The scan could not identify the report type. Pick the panel yourself below, or scan again — manual entry always works.");
      return;
    }
    const prefill: Record<string, string> = {};
    const conflictMap: Record<string, (number | string)[]> = {};
    Object.entries(r.values ?? {}).forEach(([key, v]) => {
      const [pid, aid] = key.split(":");
      if (pid !== target.id || !aid) return;
      if (Array.isArray(v)) {
        // the photos/pages disagreed — keep EVERY reading visible and let
        // the clinician pick; never silently choose one
        const distinct = [...new Set(v.map((x) => String(x)))];
        if (distinct.length > 1) {
          conflictMap[aid] = v;
          prefill[aid] = distinct[0];
        } else if (distinct.length === 1) {
          prefill[aid] = distinct[0];
        }
      } else {
        prefill[aid] = String(v);
      }
    });
    const hasConflicts = Object.keys(conflictMap).length > 0;
    // The model's own low-confidence marks — only for values it actually
    // returned for THIS panel. A mark is a double-check prompt, nothing more.
    const uncertainMap: Record<string, boolean> = {};
    (r.uncertain ?? []).forEach((key) => {
      const [pid, aid] = key.split(":");
      if (pid === target.id && aid && (prefill[aid] !== undefined || conflictMap[aid] !== undefined)) {
        uncertainMap[aid] = true;
      }
    });
    const nUncertain = Object.keys(uncertainMap).length;
    openPanel(
      target,
      prefill,
      (panel
        ? "Photo read complete — CHECK every value against the printed report, correct anything wrong, then confirm below."
        : `Report detected as “${target.title}” — if that is wrong, go back and pick the panel yourself. CHECK every value against the printed report before confirming.`) +
        (hasConflicts ? " Some values were read differently on different photos — they are highlighted below." : "") +
        (nUncertain > 0 ? ` ${nUncertain} value(s) are marked amber — the scan itself is unsure of those readings.` : ""),
      conflictMap,
      uncertainMap,
    );
  };

  const proceedScan = async (payload: ScanPayload, panel: LabPanel | null) => {
    setScanning(true);
    setScanMsg(null);
    try {
      const r = await requestScan(payload, panel);
      if (r.error === QUOTA_CODE || r.code === QUOTA_CODE) throw quotaError();
      if (r.error) throw new Error(r.error);
      applyScanResponse(r, panel);
    } catch (e) {
      if (isQuotaError(e)) {
        // every free model quota for today is used up — plain message,
        // then manual entry (same drop-in as other scan failures)
        if (panel) {
          openPanel(panel, {}, lt(lang, "quotaMsg"));
        } else {
          setScanMsg(lt(lang, "quotaMsg"));
        }
      } else if (isNetworkError(e)) {
        // offline / function unreachable — queue the REDACTED scan on this
        // device only; it auto-sends when the browser comes back online
        const next = await enqueueScan({
          panelId: panel ? panel.id : null,
          band,
          images: "images" in payload ? payload.images : [],
          pdf: "pdf" in payload ? payload.pdf : undefined,
        }).catch(() => null);
        if (next) {
          setPending(next);
          if (panel) {
            openPanel(panel, {}, lt(lang, "queuedOfflineMsg"));
          } else {
            setScanMsg(lt(lang, "queuedOfflineMsg"));
          }
        } else if (panel) {
          openPanel(panel, {}, "You appear to be offline and the scan could not be saved to the queue either. Manual entry below works fully — type the values from the report.");
        } else {
          setScanMsg("You appear to be offline. Pick a panel below and type the values — manual entry works fully.");
        }
      } else if (panel) {
        openPanel(panel, {}, "Photo scan is unavailable right now (it needs internet and the scan service switched on). Manual entry below works fully — type the values from the report.");
      } else {
        setScanMsg("Photo scan is unavailable right now (it needs internet and the scan service switched on). Pick a panel below and type the values — manual entry works fully.");
      }
    } finally {
      setScanning(false);
    }
  };

  /** Send one queued scan; on success remove it and (optionally) open its result. */
  const sendQueued = async (item: QueuedScan, openResult: boolean): Promise<boolean> => {
    const panel = item.panelId ? LAB_PANELS.find((x) => x.id === item.panelId) ?? null : null;
    setSendingId(item.id);
    try {
      const r = await requestScan(item.pdf ? { pdf: item.pdf } : { images: item.images }, panel);
      if (r.error === QUOTA_CODE || r.code === QUOTA_CODE) throw quotaError();
      if (r.error) throw new Error(r.error);
      const next = await removeQueuedScan(item.id).catch(() => null);
      if (next) setPending(next);
      if (openResult) {
        setBand(item.band);
        applyScanResponse(r, panel);
      }
      return true;
    } catch (e) {
      setQueueMsg(
        isQuotaError(e)
          ? lt(lang, "quotaMsg")
          : "Still unreachable — the scan stays under Pending scans on this device.",
      );
      return false;
    } finally {
      setSendingId(null);
    }
  };

  const drainingRef = useRef(false);
  const drainQueue = async () => {
    if (drainingRef.current) return;
    drainingRef.current = true;
    try {
      const items = await loadQueue().catch(() => [] as QueuedScan[]);
      // oldest first; each success removes itself and the last one opened wins
      for (const item of [...items].reverse()) {
        await sendQueued(item, true);
      }
    } finally {
      drainingRef.current = false;
    }
  };

  // Auto-retry the offline queue when the browser comes back online, and
  // once on mount in case the app was reopened while already online.
  useEffect(() => {
    loadQueue()
      .then((items) => {
        if (items.length > 0 && !browserOffline()) drainQueue();
      })
      .catch(() => {});
    const g: any = globalThis as any;
    if (Platform.OS === "web" && g.window?.addEventListener) {
      const onOnline = () => { drainQueue(); };
      g.window.addEventListener("online", onOnline);
      return () => g.window.removeEventListener("online", onOnline);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runScan = (panel: LabPanel | null) => {
    const started = pickScanFiles(async (files) => {
      const pdfFile = files.find((f) => f.kind === "pdf");
      if (pdfFile) {
        // PDFs cannot be blacked out in-app — the user confirms the honest
        // privacy note before anything is sent
        setPdfPending({ dataUrl: pdfFile.dataUrl, panel });
        return;
      }
      const urls = files.filter((f) => f.kind === "image").map((f) => f.dataUrl).slice(0, MAX_SCAN_PHOTOS);
      if (urls.length === 0) return;
      // client-side quality gate on every photo before anything leaves
      const reasons: string[] = [];
      for (const u of urls) {
        const q = await checkPhotoQuality(u);
        if (q.status === "warn") reasons.push(...q.reasons);
      }
      if (reasons.length > 0) {
        setQualityWarn({ dataUrls: urls, panel, reasons: [...new Set(reasons)] });
        return;
      }
      // then the mandatory hide-identity step, one photo at a time — only
      // the redacted, downscaled copies produced there are ever sent
      setRedact({ queue: urls, done: [], panel });
    });
    if (!started) {
      setScanMsg("Photo scan runs in the web version of the app. On this device, pick a panel and use manual entry — it works fully.");
    }
  };

  const startVoice = (a: Analyte) => {
    if (listeningId) {
      voiceSession.current?.stop();
      voiceSession.current = null;
      setListeningId(null);
      return;
    }
    if (!speechSupported()) {
      setVoiceMsg(lt(lang, "voiceUnsupported"));
      return;
    }
    setVoiceMsg(null);
    const session = startVoiceEntry(
      (value) => {
        if (value !== null) setValue(a.id, String(value));
      },
      () => setListeningId(null),
    );
    if (session) {
      voiceSession.current = session;
      setListeningId(a.id);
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
          onPress={() => { const pw = qualityWarn; setQualityWarn(null); runScan(pw.panel); }}
          activeOpacity={0.8}
          style={{ flex: 1, backgroundColor: "#D97706", borderRadius: 12, padding: 13, alignItems: "center" }}
        >
          <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: "#FFF" }}>{lt(lang, "retake")}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => { const pw = qualityWarn; setQualityWarn(null); setRedact({ queue: pw.dataUrls, done: [], panel: pw.panel }); }}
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
          key={redact.done.length}
          isDark={isDark}
          lang={lang}
          dataUrl={redact.queue[redact.done.length]}
          onDone={(finalUrl) => {
            const rd = redact;
            const done = [...rd.done, finalUrl];
            if (done.length >= rd.queue.length) {
              setRedact(null);
              proceedScan({ images: done }, rd.panel);
            } else {
              setRedact({ queue: rd.queue, done, panel: rd.panel });
            }
          }}
          onCancel={() => setRedact(null)}
        />
      </View>
    ) : null;

  const renderPdfPending = () =>
    pdfPending ? (
      <View style={{ gap: 8 }}>
        <CBox isDark={isDark} color="#D97706" title={lt(lang, "pdfTitle")} text={lt(lang, "pdfNote")} />
        <View style={{ flexDirection: "row", gap: 8 }}>
          <TouchableOpacity
            onPress={() => { const pp = pdfPending; setPdfPending(null); proceedScan({ pdf: pp.dataUrl }, pp.panel); }}
            activeOpacity={0.8}
            style={{ flex: 1, backgroundColor: ACCENT, borderRadius: 12, padding: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 }}
          >
            <Feather name="file-text" size={16} color="#FFF" />
            <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: "#FFF" }}>{lt(lang, "pdfSend")}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setPdfPending(null)}
            activeOpacity={0.8}
            style={{ flex: 1, backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 13, alignItems: "center" }}
          >
            <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: p.tp }}>{lt(lang, "cancelWord")}</Text>
          </TouchableOpacity>
        </View>
      </View>
    ) : null;

  const renderPending = () =>
    pending.length > 0 ? (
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
                    {new Date(item.ts).toLocaleString()} · {item.pdf ? "PDF" : `${item.images.length} photo${item.images.length === 1 ? "" : "s"}`} · {itemBand}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => { setQueueMsg(null); sendQueued(item, true); }}
                  disabled={sendingId === item.id}
                  activeOpacity={0.8}
                  style={{ backgroundColor: ACCENT, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, opacity: sendingId === item.id ? 0.6 : 1 }}
                >
                  <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: "#FFF" }}>
                    {sendingId === item.id ? lt(lang, "sendingWord") : lt(lang, "sendNow")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => removeQueuedScan(item.id).then(setPending).catch(() => {})}
                  style={{ padding: 7 }}
                >
                  <Feather name="trash-2" size={16} color="#DC2626" />
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
        <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 10, lineHeight: Math.round(16 * ts) }}>
          Saved only on this device (identity already hidden on photos). They send automatically when you are back online.
        </Text>
      </CCard>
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
    const dismiss = (id: string) => removeReminder(id).then(setReminders).catch(() => {});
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
        <CCard isDark={isDark}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <View style={{ flex: 1 }}>
              <CTitle isDark={isDark} color={ACCENT}>{lt(lang, "toolTitle")}</CTitle>
            </View>
            <View style={{ flexDirection: "row", gap: 6 }}>
              <CChip isDark={isDark} label="EN" color={ACCENT} selected={lang === "en"} onPress={() => changeLang("en")} />
              <CChip isDark={isDark} label="Roman Urdu" color={ACCENT} selected={lang === "ur"} onPress={() => changeLang("ur")} />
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
              <CChip key={b.id} isDark={isDark} label={`${b.label} · ${b.sub}`} color={ACCENT} selected={band === b.id} onPress={() => setBand(b.id)} />
            ))}
          </View>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 14 }}>
            <TouchableOpacity
              onPress={() => setScreen({ kind: "history" })}
              activeOpacity={0.8}
              style={{ flex: 1, backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 11, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}
            >
              <Feather name="clock" size={15} color={ACCENT} />
              <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: p.tp }}>{lt(lang, "history")}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setScreen({ kind: "calc" })}
              activeOpacity={0.8}
              style={{ flex: 1, backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 11, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}
            >
              <Feather name="percent" size={15} color={ACCENT} />
              <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: p.tp }}>{lt(lang, "calculations")}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setScreen({ kind: "settings" })}
              activeOpacity={0.8}
              style={{ flex: 1, backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 11, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}
            >
              <Feather name="sliders" size={15} color={ACCENT} />
              <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: p.tp }}>{lt(lang, "settings")}</Text>
            </TouchableOpacity>
          </View>
        </CCard>

        <TouchableOpacity
          onPress={() => runScan(null)}
          activeOpacity={0.8}
          style={{ backgroundColor: ACCENT, borderRadius: 14, padding: 16, flexDirection: "row", alignItems: "center", gap: 12 }}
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
        {renderQualityWarn()}
        {qualityWarnButtons()}
        {renderRedact()}
        {renderPdfPending()}
        {scanMsg ? <CBox isDark={isDark} color="#D97706" title={lt(lang, "photoScanNote")} text={scanMsg} /> : null}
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
                onPress={() => openPanel(panel)}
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
          onPress={() => { setScreen({ kind: "xray" }); setXrayDone(false); }}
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
          onPress={() => setScreen({ kind: "ecg" })}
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
      <LabHistoryView
        isDark={isDark}
        lang={lang}
        history={history}
        customs={customs}
        onDelete={(id) => deleteHistoryEntry(id).then(setHistory)}
        onClear={() => clearHistory().then(() => setHistory([]))}
        onBack={() => setScreen({ kind: "panels" })}
      />
    );
  }
  if (screen.kind === "settings") {
    return (
      <LabSettingsView
        isDark={isDark}
        lang={lang}
        customs={customs}
        onChange={(next) => { setCustoms(next); saveCustomRanges(next).catch(() => {}); }}
        panelNotes={unitNotes}
        onChangeNotes={(next) => { setUnitNotes(next); savePanelNotes(next).catch(() => {}); }}
        onBack={() => setScreen({ kind: "panels" })}
      />
    );
  }
  if (screen.kind === "calc") {
    const seed: CalcSeed = {
      ca: sessionVals["ca"], albumin: sessionVals["albumin"], na: sessionVals["na"],
      glucose: sessionVals["glucose"], urea: sessionVals["urea"], osmolality: sessionVals["osmolality"],
      paco2: sessionVals["pco2"], pao2: sessionVals["po2"], creat: sessionVals["creat"],
    };
    return <LabCalcPanel isDark={isDark} lang={lang} seed={seed} onBack={() => setScreen({ kind: "panels" })} />;
  }
  if (screen.kind === "ecg") {
    return <EcgHelper isDark={isDark} lang={lang} onBack={() => setScreen({ kind: "panels" })} />;
  }

  // ── X-RAY CHECKLIST ───────────────────────────────────────────────────────
  if (screen.kind === "xray") {
    const alerts = XRAY_ITEMS.filter((it) => it.alertOptions?.includes(xray[it.id] ?? ""));
    const answered = XRAY_ITEMS.filter((it) => xray[it.id]);
    return (
      <View style={{ gap: 12 }}>
        <TouchableOpacity onPress={() => setScreen({ kind: "panels" })} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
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
              const ok = pickImageFile((d) => setXrayPhoto(d));
              if (!ok) setScanMsg("Photo attach runs in the web version of the app — the checklist works without it.");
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
  panel.analytes.forEach((a) => {
    if (a.kind === "numeric") {
      const v = toPrimary(a, values[a.id] ?? "");
      if (v !== undefined) numericVals[a.id] = v;
    }
  });
  const enteredCount = panel.analytes.filter((a) =>
    a.kind === "note" ? false : (values[a.id] ?? "").trim() !== "",
  ).length;

  const showResults = () => {
    if (!confirmed || enteredCount === 0) return;
    const tsNow = Date.now();
    setResultTs(tsNow);
    setShareMsg(null);
    setAiText(null);
    setAiNote(null);
    // persist to on-device history (primary units) + session seed for calcs
    const entryValues: Record<string, number | string> = { ...numericVals };
    panel.analytes.forEach((a) => {
      if (a.kind === "qualitative" && (values[a.id] ?? "").trim() !== "") entryValues[a.id] = values[a.id];
    });
    const fingerprint = `${panel.id}|${band}|${JSON.stringify(entryValues)}`;
    if (lastSavedRef.current !== fingerprint) {
      lastSavedRef.current = fingerprint;
      saveHistoryEntry({
        ts: tsNow, panelId: panel.id, band,
        patientLabel: patientLabel.trim() || undefined, values: entryValues,
      }).then(setHistory).catch(() => {});
    }
    setSessionVals((prev) => ({ ...prev, ...numericVals }));
    setScreen({ kind: "results", panel });
  };

  if (screen.kind === "input") {
    const uncertainCount = panel.analytes.filter(
      (a) => uncertainIds[a.id] && (values[a.id] ?? "").trim() !== "",
    ).length;
    return (
      <View style={{ gap: 12 }}>
        <OfflineBanner />
        <TouchableOpacity onPress={() => setScreen({ kind: "panels" })} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Feather name="arrow-left" size={16} color={ACCENT} />
          <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: ACCENT }}>{lt(lang, "allPanels")}</Text>
        </TouchableOpacity>

        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color={ACCENT}>{panel.title}</CTitle>
          <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginBottom: 10 }}>
            {lt(lang, "ageBand")}: {AGE_BANDS.find((b) => b.id === band)?.label}
          </Text>
          {renderUnitNote(panel.id)}
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TouchableOpacity
              onPress={() => runScan(panel)}
              activeOpacity={0.8}
              style={{ flex: 1, backgroundColor: ACCENT, borderRadius: 12, padding: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}
            >
              <Feather name="camera" size={17} color="#FFF" />
              <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: "#FFF" }}>
                {scanning ? lt(lang, "reading") : lt(lang, "photoScan")}
              </Text>
            </TouchableOpacity>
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
            onChangeText={setPatientLabel}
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
                isDark={isDark}
                value={values[a.id] ?? ""}
                onChange={(v) => setValue(a.id, v)}
                unit={displayUnit(a)}
                hasAltUnits={!!ANALYTE_ALT_UNITS[a.id]?.length}
                onCycleUnit={() => cycleUnit(a)}
                voiceOk={speechSupported()}
                listening={listeningId === a.id}
                onVoice={() => startVoice(a)}
                conflictValues={conflicts[a.id]}
                onPickConflict={(v) => setValue(a.id, v)}
                uncertain={!!uncertainIds[a.id]}
                uncertainLabel={lt(lang, "uncertainCheck")}
              />
            ))}
          </View>
          {voiceMsg ? <Text style={{ fontSize: Math.round(12 * ts), color: "#D97706", marginTop: 8 }}>{voiceMsg}</Text> : null}
          {listeningId ? <Text style={{ fontSize: Math.round(12 * ts), color: ACCENT, marginTop: 8 }}>{lt(lang, "listening")}</Text> : null}
        </CCard>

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
            backgroundColor: confirmed && enteredCount > 0 ? ACCENT : p.chipBg,
            borderRadius: 12, padding: 15, alignItems: "center",
          }}
        >
          <Text style={{ fontSize: Math.round(15 * ts), fontWeight: "800", color: confirmed && enteredCount > 0 ? "#FFF" : p.tm }}>
            {lt(lang, "showResults")} {enteredCount > 0 ? `(${enteredCount} ${lt(lang, "valuesWord")})` : ""}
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
      flags[a.id] = flagValue(a, band, numericVals[a.id], effRange(panel, a));
  });
  const abnormalCount = Object.values(flags).filter((f) => f !== "normal" && f !== "none").length;
  const enteredFlags = Object.keys(flags).length;
  const notes: string[] = [];
  if (GAS_PANELS.includes(panel.id)) {
    notes.push(
      ...interpretGas({
        ph: numericVals["ph"], pco2: numericVals["pco2"], hco3: numericVals["hco3"],
        na: numericVals["na"], cl: numericVals["cl"],
      }),
    );
  }
  notes.push(...panelNotes(panel.id, numericVals, flags));
  const links: RelatedLink[] = relatedLinks(panel.id, flags, notes, numericVals);
  const deltas = computeDeltas(history, panel.id, numericVals, resultTs || Date.now());
  const bandLabel = AGE_BANDS.find((b) => b.id === band)?.label ?? band;

  const buildSummary = () =>
    buildHandoverSummary({
      panel,
      band,
      patientLabel: patientLabel.trim() || undefined,
      ts: resultTs || Date.now(),
      notes,
      rows: panel.analytes.flatMap((a): { name: string; display: string; flag: Flag | null }[] => {
        const raw = (values[a.id] ?? "").trim();
        if (a.kind === "note" || raw === "") return [];
        if (a.kind === "qualitative") return [{ name: a.name, display: raw, flag: null }];
        const v = numericVals[a.id];
        if (v === undefined) return [];
        return [{ name: a.name, display: `${v} ${a.unit}`.trim(), flag: flags[a.id] ?? "none" }];
      }),
    });

  const doShare = async () => {
    const text = buildSummary();
    const outcome = await shareSummaryText(text);
    if (outcome === "copied") setShareMsg(lt(lang, "summaryCopied"));
    else if (outcome === "unavailable") {
      openWhatsAppShare(text);
      setShareMsg(null);
    } else setShareMsg(null);
  };

  const actions = criticalActions(panel.id, flags, notes, numericVals);
  const hints = drugHints(panel.id, flags);

  // ── AI tashreeh: plain-language explanation of THIS result ──────────────
  // Only the confirmed values, their flags and the app's own ranges/notes
  // are sent. The reply must pass the numeric guard — every number in it
  // has to exist in the data sent — or it is discarded and the built-in
  // interpretation above stays the only explanation shown.
  const runExplain = async () => {
    if (aiBusy) return;
    const allItems = panel.analytes.flatMap((a) => {
      const v = numericVals[a.id];
      if (a.kind !== "numeric" || v === undefined) return [];
      const r = effRange(panel, a);
      return [{
        name: a.name, value: v, unit: a.unit, flag: flags[a.id] ?? "none",
        rangeLow: r?.low, rangeHigh: r?.high,
      }];
    });
    const abnormalItems = allItems.filter((i) => i.flag !== "normal" && i.flag !== "none");
    const items = abnormalItems.length > 0 ? abnormalItems : allItems;
    if (items.length === 0) return;
    setAiBusy(true);
    setAiNote(null);
    const r = await callAi("explain", { lang: aiLang, items, notes });
    setAiBusy(false);
    if (r.status === "ok" && r.text && numbersAreGrounded(r.text, [JSON.stringify(items), notes.join(" ")])) {
      setAiText(r.text);
    } else if (r.status === "quota") {
      setAiText(null);
      setAiNote("Aaj ke muft AI jawab khatam ho gaye hein — upar di gayi app ki interpretation hi dekhein. Lab settings me apni Gemini key lagayein to aap ki apni limit chalegi.");
    } else if (r.status === "bad-key") {
      setAiText(null);
      setAiNote("Aap ki lagayi hui Gemini key kaam nahi kar rahi — Lab settings me check karein. Upar wali interpretation hi final he.");
    } else {
      setAiText(null);
      setAiNote("AI tashreeh abhi nahi mil saki — upar di gayi app ki interpretation hi final he.");
    }
  };
  const hasCritical = Object.values(flags).some((f) => f === "critical-low" || f === "critical-high");

  const createReminder = async (hours: number) => {
    const crit = panel.analytes.find((a) => flags[a.id] === "critical-low" || flags[a.id] === "critical-high");
    const detail = crit && numericVals[crit.id] !== undefined
      ? `${crit.name} ${numericVals[crit.id]} ${crit.unit} — ${flagLabel(flags[crit.id])}`
      : "Critical result";
    const dueTs = Date.now() + hours * 3600_000;
    const next = await addReminder({
      panelId: panel.id,
      panelTitle: panel.title,
      patientLabel: patientLabel.trim() || undefined,
      detail,
      dueTs,
    });
    setReminders(next);
    requestNotificationPermission().catch(() => {});
    setReminderMsg(
      `${lt(lang, "reminderSetFor")} ${new Date(dueTs).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} (${hours}h)`,
    );
  };

  const printRows: PrintRow[] = panel.analytes.flatMap((a): PrintRow[] => {
    const raw = (values[a.id] ?? "").trim();
    if (a.kind === "note" || raw === "") return [];
    if (a.kind === "qualitative") return [{ name: a.name, display: raw, flag: null }];
    const v = numericVals[a.id];
    if (v === undefined) return [];
    const r = effRange(panel, a);
    const rangeText = r
      ? `${isCustom(panel, a) ? "Custom" : "Ref"} ${r.low}–${r.high} ${a.unit}`.trim()
      : "No verified reference";
    return [{ name: a.name, display: `${v} ${a.unit}`.trim(), flag: flags[a.id] ?? "none", rangeText }];
  });

  const doPrint = () => {
    const html = buildLabSheetHtml({
      panel,
      band,
      patientLabel: patientLabel.trim() || undefined,
      rows: printRows,
      notes,
      ts: resultTs || Date.now(),
    });
    if (!printLabSheet(html)) setShareMsg(lt(lang, "printUnavailable"));
  };

  const toggleSpeak = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const text = buildSpokenSummary({
      panelTitle: panel.title,
      rows: printRows.map((r) => ({ name: r.name, display: r.display, flag: r.flag })),
      firstNote: notes[0],
    });
    if (speakText(text, () => setSpeaking(false))) setSpeaking(true);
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
      <TouchableOpacity onPress={() => setScreen({ kind: "input", panel })} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Feather name="arrow-left" size={16} color={ACCENT} />
        <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: ACCENT }}>{lt(lang, "editValues")}</Text>
      </TouchableOpacity>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>{panel.title} — {lt(lang, "resultsWord")}</CTitle>
        <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginBottom: 2 }}>
          {lt(lang, "ageBand")}: {bandLabel}{patientLabel.trim() ? ` · ${patientLabel.trim()}` : ""} · {abnormalCount} of {enteredFlags} {lt(lang, "flaggedOutside")}
        </Text>
        <Text style={{ fontSize: Math.round(11.5 * ts), color: ACCENT, marginBottom: 8 }}>{lt(lang, "savedToHistory")}</Text>
        <View style={{ marginBottom: 8 }}>{renderUnitNote(panel.id)}</View>
        <View style={{ gap: 10 }}>
          {panel.analytes.map((a) => {
            const raw = (values[a.id] ?? "").trim();
            if (a.kind === "note" || raw === "") return null;
            if (a.kind === "qualitative") {
              return (
                <View key={a.id} style={{ gap: 2 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                    <Text style={{ flex: 1, fontSize: Math.round(13.5 * ts), color: p.tp, fontWeight: "600" }}>{a.name}</Text>
                    <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: p.tp }}>{raw}</Text>
                  </View>
                  {a.note ? <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, lineHeight: Math.round(16 * ts) }}>{a.note}</Text> : null}
                </View>
              );
            }
            const v = numericVals[a.id];
            const f = flags[a.id] ?? "none";
            const r = effRange(panel, a);
            const custom = isCustom(panel, a);
            const def = getRange(a, band);
            const d = deltas[a.id];
            const trend = v !== undefined
              ? trendSeries(history, panel.id, a.id, 5, { ts: resultTs || Date.now(), value: v })
              : [];
            return (
              <View key={a.id} style={{ gap: 2 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <Text style={{ flex: 1, fontSize: Math.round(13.5 * ts), color: p.tp, fontWeight: "600" }}>{a.name}</Text>
                  <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: p.tp }}>
                    {v !== undefined ? v : raw} {a.unit}
                  </Text>
                  <View style={{ backgroundColor: FLAG_COLORS[f] + "22", borderColor: FLAG_COLORS[f], borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
                    <Text style={{ fontSize: Math.round(10.5 * ts), fontWeight: "800", color: FLAG_COLORS[f] }}>
                      {flagLabel(f)}
                    </Text>
                  </View>
                </View>
                <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm }}>
                  {r
                    ? `${custom ? lt(lang, "customRange") : lt(lang, "reference")} (${bandLabel.toLowerCase()}): ${r.low}–${r.high} ${a.unit}`.trim()
                    : lt(lang, "refPending")}
                  {custom && def ? ` · ${lt(lang, "defaultWord")}: ${def.low}–${def.high} ${a.unit}` : ""}
                </Text>
                {d ? (
                  <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm }}>
                    {d.direction === "up" ? "▲" : d.direction === "down" ? "▼" : "●"}{" "}
                    {d.delta > 0 ? "+" : ""}{fmtNum(d.delta, 2)} {a.unit} vs {lt(lang, "previousWord").toLowerCase()} {d.previous} {a.unit} ({new Date(d.previousTs).toLocaleDateString()})
                  </Text>
                ) : null}
                {trend.length >= 2 ? (
                  <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm }}>
                    {lt(lang, "trendWord")}: {trend.map((pt) => fmtNum(pt.value, 2)).join(" → ")} {a.unit}
                  </Text>
                ) : null}
                {a.note && f !== "normal" && f !== "none" ? (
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

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color="#7C3AED">🗣 Asaan alfaaz me samjhao — AI tashreeh</CTitle>
        <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, lineHeight: Math.round(17 * ts), marginBottom: 10 }}>
          AI inhi results ko asaan alfaaz me samjhata he — koi naya number nahi bana sakta; jo number data me nahi,
          wo jawab reject ho jata he aur app ki apni interpretation hi rehti he.
        </Text>
        <View style={{ flexDirection: "row", gap: 6, marginBottom: 10 }}>
          <CChip isDark={isDark} label="English" color="#7C3AED" selected={aiLang === "en"} onPress={() => { setAiLang("en"); setAiText(null); }} />
          <CChip isDark={isDark} label="Roman Urdu" color="#7C3AED" selected={aiLang === "ur"} onPress={() => { setAiLang("ur"); setAiText(null); }} />
        </View>
        <TouchableOpacity
          onPress={runExplain}
          disabled={aiBusy || !online}
          activeOpacity={0.8}
          style={{
            backgroundColor: "#7C3AED", borderRadius: 12, padding: 13,
            flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7,
            opacity: aiBusy || !online ? 0.55 : 1,
          }}
        >
          <Feather name="message-square" size={16} color="#FFF" />
          <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: "#FFF" }}>
            {aiBusy ? "Samjha raha he…" : "Asaan alfaaz me samjhao"}
          </Text>
        </TouchableOpacity>
        {!online ? (
          <Text style={{ fontSize: Math.round(11.5 * ts), color: "#D97706", marginTop: 8 }}>
            Internet chahiye — AI tashreeh ke liye net lazmi he. Upar wali interpretation offline bhi mukammal he.
          </Text>
        ) : null}
        {aiText ? (
          <Text style={{ fontSize: Math.round(13 * ts), color: p.tp, lineHeight: Math.round(19 * ts), marginTop: 11 }}>{aiText}</Text>
        ) : null}
        {aiNote ? (
          <Text style={{ fontSize: Math.round(12 * ts), color: "#D97706", marginTop: 9, lineHeight: Math.round(17 * ts) }}>{aiNote}</Text>
        ) : null}
      </CCard>

      {hints.length > 0 ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color="#D97706">💊 {lt(lang, "drugHintTitle")}</CTitle>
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
          <CTitle isDark={isDark} color="#DC2626">⏰ {lt(lang, "reminderTitle")}</CTitle>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {[1, 2, 4].map((h) => (
              <TouchableOpacity
                key={h}
                onPress={() => createReminder(h)}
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
          onPress={() => openWhatsAppShare(buildSummary())}
          activeOpacity={0.8}
          style={{ backgroundColor: "#25D366", borderRadius: 12, padding: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}
        >
          <Feather name="message-circle" size={17} color="#FFF" />
          <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: "#FFF" }}>WhatsApp</Text>
        </TouchableOpacity>
      </View>
      {shareMsg ? <Text style={{ fontSize: Math.round(12 * ts), color: ACCENT }}>{shareMsg}</Text> : null}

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
        onPress={() => { setValues({}); setConflicts({}); setConfirmed(false); setScanMsg(null); setPatientLabel(""); lastSavedRef.current = ""; setScreen({ kind: "panels" }); }}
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
  a, range, custom, isDark, value, onChange, unit, hasAltUnits, onCycleUnit, voiceOk, listening, onVoice,
  conflictValues, onPickConflict, uncertain, uncertainLabel,
}: {
  a: Analyte;
  range: RangeSet | null;
  custom: boolean;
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
  /** the scan model itself was unsure of this reading — amber double-check mark */
  uncertain?: boolean;
  uncertainLabel?: string;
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
      const lo = alt ? Math.round(toAltUnit(range.low, alt) * 100) / 100 : range.low;
      const hi = alt ? Math.round(toAltUnit(range.high, alt) * 100) / 100 : range.high;
      rangeHint = `${custom ? "Custom" : "Ref"} ${lo}–${hi} ${unit}`;
    } else {
      rangeHint = "Ref verification pending";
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
            <CChip key={o} isDark={isDark} label={o} color={ACCENT} selected={value === o} onPress={() => onChange(value === o ? "" : o)} />
          ))}
        </View>
      )}
      {uncertain ? (
        <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: "#D97706" }}>
          ⚠ {uncertainLabel}
        </Text>
      ) : null}
      {conflictValues && conflictValues.length > 1 ? (
        <View
          style={{
            backgroundColor: "#DC262614", borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 10,
            padding: 10, gap: 7,
          }}
        >
          <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: "#DC2626", lineHeight: Math.round(16 * ts) }}>
            ⚠ Read differently across the photos — tap the value printed on the report:
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {conflictValues.map((cv) => (
              <CChip
                key={String(cv)}
                isDark={isDark}
                label={String(cv)}
                color="#DC2626"
                selected={value === String(cv)}
                onPress={() => onPickConflict?.(String(cv))}
              />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}
