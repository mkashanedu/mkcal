/**
 * Lab Scan — pure scan-response application + queued-send orchestration.
 *
 * Extracted from LabScanTool (reaudit loop 4) so the confirm-grid
 * safety behaviour is BEHAVIOURALLY testable in plain Node instead of
 * source-regex: dropped/invalid readings block (W1), conflict readings
 * stay primary-unit labelled (C1), BUN identity never invents a unit
 * (C2), and queued sends are single-flight with remove-after-verify
 * (W4). The UI renders exactly what this returns.
 */
import { LabPanel } from "../constants/labRanges";
import {
  ANALYTE_ALT_UNITS, convertScannedValue, formatGridDecimal, formatGridReading, formatPlainDecimal, fromAltUnit, resolveUreaPrintedUnit, roundBoundOutward,
} from "../constants/labUnits";
import { isAmbiguousDotThousands, parseLabInput, plausibilityError } from "./labParse";

export interface ScanResponseLike {
  detectedPanel?: string;
  values?: Record<string, number | string | (number | string)[] | null>;
  units?: Record<string, string | (string | null)[] | null>;
  censored?: Record<string, string | (string | null)[] | null>;
  printedNames?: Record<string, string | (string | null)[] | null>;
  uncertain?: string[];
  /** server-stripped unknown/other-panel readings (loop10 W4): count
   *  AND names — the client must surface both, never drop silently */
  droppedUnknownKeys?: number;
  droppedUnknownKeyNames?: string[];
  /** known analytes the server dropped (null + uncertain), named */
  droppedReadingKeys?: string[];
  /** total dropped known readings (names capped at 20, loop11 m3) */
  droppedReadingCount?: number;
  error?: string;
  code?: string;
}

export interface AppliedScan {
  /** readings that actually landed in the confirm grid (loop8 W4:
   *  zero usable = failed/unidentified scan, never "complete") */
  usableCount: number;
  /** value keys for unknown/other-panel analytes the response carried */
  unknownKeys: string[];
  prefill: Record<string, string>;
  /** primary-unit readings (numeric) or option strings (qualitative) */
  conflicts: Record<string, (number | string)[]>;
  /** analyte ids that block results until explicitly checked */
  uncertain: Record<string, boolean>;
  conversionNotes: string[];
  rejectedNotes: string[];
  droppedNotes: string[];
}

const MAX_READINGS = 4;

/** Sanitise server-supplied dropped-key names for display (loop10 W4):
 *  strings only, control chars stripped, length-capped, deduped. */
export function sanitiseDroppedNames(names: unknown): string[] {
  if (!Array.isArray(names)) return [];
  const out: string[] = [];
  for (const n of names) {
    if (typeof n !== "string") continue;
    const clean = n.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 80);
    if (clean && !out.includes(clean)) out.push(clean);
    if (out.length >= 20) break;
  }
  return out;
}

/** Named note for server-stripped unknown/other-panel readings and
 *  dropped known readings (loop10 W4) — used on success, empty-scan
 *  and unidentified paths so a stripped reading is never silent. */
export function droppedReadingsNote(
  droppedUnknownKeys?: number,
  droppedUnknownKeyNames?: string[],
  droppedReadingKeys?: string[],
  droppedReadingCount?: number,
): string {
  const names = sanitiseDroppedNames(droppedUnknownKeyNames);
  const count = typeof droppedUnknownKeys === "number" && Number.isFinite(droppedUnknownKeys)
    ? Math.max(names.length, Math.floor(droppedUnknownKeys)) : names.length;
  const dropped = sanitiseDroppedNames(droppedReadingKeys);
  const droppedTotal = typeof droppedReadingCount === "number" && Number.isFinite(droppedReadingCount)
    ? Math.max(dropped.length, Math.floor(droppedReadingCount)) : dropped.length;
  const parts: string[] = [];
  if (count > 0)
    parts.push(`${count} reading(s) did not match this report type${names.length ? ` (${names.slice(0, 5).join(", ")}${count > 5 ? ", …" : ""})` : ""} and were NOT shown — this may be the wrong report type or an extra page; check the printed report`);
  if (droppedTotal > 0)
    parts.push(`${droppedTotal} reading(s)${dropped.length ? ` for ${dropped.slice(0, 5).join(", ")}${droppedTotal > 5 ? ", …" : ""}` : ""} were present but could not be read as valid results — NOT prefilled; check the report and enter manually`);
  return parts.join("; ");
}

// ─── Merge context identity (loop10 W1) ─────────────────────────────────────

export interface ScanContextLike {
  band?: string;
  sex?: string;
  patientLabel?: string;
  bandTouched?: boolean;
  /** exact age in days (2026-12-26); null = band-only context */
  ageDays?: number | null;
}

/** Live grid may merge into a landing scan ONLY when panel AND patient
 *  context (band/sex/label) are the scan's pick-time context. A context
 *  change while reading means the typed work may be another patient's:
 *  it is stashed labelled, never merged under the pick-time patient.
 *  bandTouched alone (confirming the same band) is not a change. */
export function scanContextsMatch(
  live: ScanContextLike, scan?: ScanContextLike | null,
): boolean {
  // loop28: a null/junk container on either side proves no match —
  // merge is the unsafe direction, so junk never matches (and a junk
  // non-string label is not an unspecified label).
  if (!live || typeof live !== "object" || !scan || typeof scan !== "object")
    return false;
  if (scan.patientLabel !== undefined && typeof scan.patientLabel !== "string")
    return false;
  const liveLabel = typeof live.patientLabel === "string" ? live.patientLabel : "";
  return (
    (scan.band === undefined || scan.band === live.band) &&
    (scan.sex === undefined || scan.sex === live.sex) &&
    // Exact age is patient identity too: a grid typed at 15 days
    // must never merge into / resume under a 6-month context (or
    // band-only) just because band/sex/label agree.
    (scan.ageDays === undefined ||
      (scan.ageDays ?? null) === (live.ageDays ?? null)) &&
    (scan.patientLabel === undefined ||
      scan.patientLabel.trim() === liveLabel.trim())
  );
}

export type ScanLandingDecision = "merge" | "stash" | "none";

/** Where live work goes when a scan lands / fails open (loop10 W1/W2):
 *  merge only same panel + same patient context; any other live work
 *  is stashed (and a full stash REFUSES the landing — caller checks). */
export function scanLandingDecision(args: {
  livePanelId: string | null;
  targetPanelId: string;
  liveContext: ScanContextLike;
  scanContext?: ScanContextLike | null;
  hasWork: boolean;
}): ScanLandingDecision {
  // loop28: junk args prove no work ("none"); work whose panel/context
  // cannot be proven same-patient stashes (preserve) — never merges.
  if (!args || typeof args !== "object" || !args.hasWork) return "none";
  return typeof args.livePanelId === "string" && args.livePanelId !== "" &&
    args.livePanelId === args.targetPanelId &&
    scanContextsMatch(args.liveContext, args.scanContext)
    ? "merge" : "stash";
}

/** Conflict chips must include the CURRENT field reading (loop10 m3):
 *  it may be the new scan's reading, not a typed value. */
/** Numeric conflict reading -> grid-safe plain string (loop21 M2:
 *  String(1e-7)="1e-7" stranded the chip pick); strings verbatim so a
 *  qualitative option is never rewritten. */
// loop28: junk entries (null/object/NaN/Infinity) are not readings —
// they never become a "null"/"[object Object]"/"NaN" chip.
const chipReading = (v: number | string): string | null =>
  typeof v === "number" ? formatGridDecimal(v)
    : typeof v === "string" && v !== "" ? v : null;
const chipList = (v: unknown): (number | string)[] => (Array.isArray(v) ? v : []);
const chipCurrent = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

export function conflictChipValues(
  conflictValues: (number | string)[] | undefined,
  currentValue: string,
): string[] {
  const out: string[] = [];
  for (const v of chipList(conflictValues)) {
    const s = chipReading(v);
    if (s !== null && !out.includes(s)) out.push(s);
  }
  const cur = chipCurrent(currentValue);
  if (cur && !out.includes(cur)) out.push(cur);
  return out;
}

/** Conflict chips by IDENTITY, not digit equality (loop11 M4): the
 *  current field reading is its own chip even when its digits equal a
 *  primary-unit conflict reading (alt-unit field 300 pmol/L vs conflict
 *  300 pg/mL) — a conflict chip is never "selected" as the current
 *  value, and tapping it always converts that reading. */
export interface ConflictChip { value: string; source: "conflict" | "current" }
export function conflictChips(
  conflictValues: (number | string)[] | undefined,
  currentValue: string,
): ConflictChip[] {
  const out: ConflictChip[] = [];
  for (const v of chipList(conflictValues)) {
    const str = chipReading(v);
    if (str !== null && !out.some((c) => c.value === str)) out.push({ value: str, source: "conflict" });
  }
  const cur = chipCurrent(currentValue);
  if (cur) out.push({ value: cur, source: "current" });
  return out;
}

/** Detail that must survive an empty extraction (loop11 M2): dropped
 *  AND rejected-unit notes, whichever path reports the empty scan. */
export function emptyExtractionDetail(applied: {
  droppedNotes: string[]; rejectedNotes: string[];
}): string {
  // loop28: null/junk container or entries yield no detail, never throw.
  if (!applied || typeof applied !== "object") return "";
  const strings = (x: unknown): string[] =>
    Array.isArray(x) ? x.filter((n): n is string => typeof n === "string") : [];
  const parts = [...strings(applied.droppedNotes), ...strings(applied.rejectedNotes)];
  return parts.length ? ` (${parts.join("; ")})` : "";
}

/** Load-failed caveat that travels to share/print/AI (loop11 M1):
 *  exported flags must not present as final when custom ranges or
 *  history never loaded. Empty string when both loaded. */
export function loadFailedCaveat(
  customsLoadFailed: boolean, historyLoadFailed: boolean,
): string {
  const parts: string[] = [];
  if (customsLoadFailed)
    parts.push("custom lab ranges could not be read from this device, so flags use PUBLISHED ranges only — the unit's custom ranges are NOT applied (published critical limits still flag)");
  if (historyLoadFailed)
    parts.push("saved history could not be read from this device, so delta/trend comparison may be incomplete or missing");
  return parts.length ? `⚠ Stored data could not be read: ${parts.join("; ")}.` : "";
}

/**
 * Turn a scan response for `target` panel into confirm-grid state.
 * Every reading the server dropped, invalidated or could not unit-
 * resolve becomes an uncertain (blocking) mark with a message — a
 * dropped culture / garbage second reading can never vanish silently
 * (W1), including the server's `null + uncertain` shape and invalid
 * readings sitting beside a valid one.
 */
const isRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

export function applyScanCore(target: LabPanel, r: ScanResponseLike): AppliedScan {
  const prefill: Record<string, string> = {};
  const conflicts: Record<string, (number | string)[]> = {};
  const uncertain: Record<string, boolean> = {};
  const conversionNotes: string[] = [];
  const rejectedNotes: string[] = [];
  const droppedNotes: string[] = [];
  const unknownKeys: string[] = [];
  // Malformed-response fuzz guard (loop6 W8): null / array / wrong-type
  // shapes fail safe with a structured note, never throw.
  if (!isRecord(r) || !target || !Array.isArray(target.analytes)) {
    droppedNotes.push(
      "The scan response was malformed and nothing was prefilled — check the report and enter the values manually, or scan again.",
    );
    return { usableCount: 0, unknownKeys, prefill, conflicts, uncertain, conversionNotes, rejectedNotes, droppedNotes };
  }
  const valuesObj = isRecord(r.values) ? r.values : undefined;
  const unitsObj = isRecord(r.units) ? r.units : undefined;
  const censoredObj = isRecord(r.censored) ? r.censored : undefined;
  const namesObj = isRecord(r.printedNames) ? r.printedNames : undefined;
  // loop7 m5: a malformed `uncertain`/`censored` field must BLOCK,
  // not merely note — the marks/inequalities it carried are lost, so
  // every prefilled value is treated as unchecked until acknowledged.
  const malformedUncertain =
    (r.uncertain !== undefined && !Array.isArray(r.uncertain)) ||
    (Array.isArray(r.uncertain) && r.uncertain.some((x) => typeof x !== "string"));
  const malformedCensored = r.censored !== undefined && !censoredObj;
  if (
    (r.values !== undefined && !valuesObj) ||
    (r.units !== undefined && !unitsObj) ||
    malformedCensored ||
    (r.printedNames !== undefined && !namesObj) ||
    malformedUncertain
  ) {
    droppedNotes.push(
      "Part of the scan response was malformed and was ignored — check every value against the printed report before confirming.",
    );
  }
  const serverUncertain = new Set(
    Array.isArray(r.uncertain) ? r.uncertain.filter((x) => typeof x === "string") : [],
  );
  // loop8 W4/M3: unknown / other-panel value keys are never silently
  // dropped — they are counted and named in the scan message, and a
  // response carrying ONLY such keys has zero usable readings.
  {
    const known = new Set(
      target.analytes.filter((a) => a.kind !== "note").map((a) => `${target.id}:${a.id}`),
    );
    // loop9 W4: unknown/other-panel keys hiding ONLY in a sibling
    // field or the uncertain list are dropped readings too — counted
    // and named exactly like unknown value keys, never silent.
    const siblingKeys = new Set<string>([
      ...Object.keys(valuesObj ?? {}),
      ...Object.keys(unitsObj ?? {}),
      ...Object.keys(censoredObj ?? {}),
      ...Object.keys(namesObj ?? {}),
      ...serverUncertain,
    ]);
    for (const k of siblingKeys)
      if (!known.has(k) && !unknownKeys.includes(k)) unknownKeys.push(k);
    // loop10 W4: readings the SERVER stripped before sending (unknown
    // / other-panel keys) arrive only as count+names — merge them in
    // (deduped) so they are surfaced exactly like client-seen unknowns.
    for (const k of sanitiseDroppedNames(r.droppedUnknownKeyNames))
      if (!unknownKeys.includes(k)) unknownKeys.push(k);
    const serverDroppedCount =
      typeof r.droppedUnknownKeys === "number" && Number.isFinite(r.droppedUnknownKeys)
        ? Math.max(0, Math.floor(r.droppedUnknownKeys)) : 0;
    const unknownTotal = Math.max(unknownKeys.length, serverDroppedCount);
    if (unknownTotal > 0)
      droppedNotes.push(
        `${unknownTotal} reading(s) in the scan response did not match this report type${unknownKeys.length ? ` (${unknownKeys.slice(0, 5).join(", ")}${unknownTotal > 5 ? ", …" : ""})` : ""} and were NOT shown — if values are missing below, this may be the wrong report type or an extra page; check the printed report`,
      );
  }
  // Sibling-field shape census (loop8 M3): malformed unit/censor/name
  // beside ANY value shape (null, qualitative, numeric) marks the key
  // uncertain — a malformed sibling never vanishes into exact/null.
  const siblingMalformed = (key: string, nCandidates: number, valuesIsArray = false): boolean => {
    const fields = [unitsObj?.[key], censoredObj?.[key], namesObj?.[key]];
    for (const f of fields) {
      if (Array.isArray(f) && f.length !== nCandidates) return true;
      // loop9 W4: a SCALAR unit/censor/name beside a values ARRAY is
      // misalignment — it must not silently relabel every reading
      // (e.g. scalar ">" turning an exact 4.0 into a bound). An array
      // sibling beside a scalar value is the same shape error.
      if (valuesIsArray && f !== undefined && f !== null && !Array.isArray(f)) return true;
      if (!valuesIsArray && Array.isArray(f)) return true;
      const vals = Array.isArray(f) ? f : [f];
      for (const v of vals)
        if (v !== undefined && v !== null && typeof v !== "string") return true;
    }
    const censorVals = Array.isArray(censoredObj?.[key])
      ? (censoredObj[key] as unknown[])
      : [censoredObj?.[key]];
    for (const c of censorVals)
      if (c !== undefined && c !== null && c !== "" &&
          c !== "<" && c !== ">" && c !== "≤" && c !== "≥") return true;
    const unitVals = Array.isArray(unitsObj?.[key])
      ? (unitsObj[key] as unknown[])
      : [unitsObj?.[key]];
    for (const u of unitVals)
      if (u !== undefined && u !== null &&
          (typeof u !== "string" || u.trim() === "" || u.length > 30)) return true;
    const nameVals = Array.isArray(namesObj?.[key])
      ? (namesObj[key] as unknown[])
      : [namesObj?.[key]];
    for (const n of nameVals)
      if (n !== undefined && n !== null &&
          (typeof n !== "string" || n.trim() === "" || n.length > 60)) return true;
    return false;
  };

  for (const analyte of target.analytes) {
    if (analyte.kind === "note") continue;
    const key = `${target.id}:${analyte.id}`;
    const present = valuesObj !== undefined && key in valuesObj;
    const v = present ? valuesObj[key] : undefined;
    const markedUncertain = serverUncertain.has(key);

    if (!present || v === undefined) {
      // loop9 W4: an uncertain mark or a unit/censor/name with NO
      // value is a dropped reading the model saw — it blocks amber
      // and is named, never silently dropped.
      const hasSibling = [unitsObj?.[key], censoredObj?.[key], namesObj?.[key]]
        .some((f) => f !== undefined && f !== null &&
          !(Array.isArray(f) && f.every((x) => x === null || x === undefined)));
      if (markedUncertain || hasSibling) {
        uncertain[analyte.id] = true;
        droppedNotes.push(
          `${analyte.name}: the scan flagged a reading for this test but returned no value for it — NOT prefilled; check the report and enter it manually, or acknowledge to leave blank`,
        );
      }
      continue;
    }
    if (v === null) {
      // Server dropped this reading (invalid qualitative/numeric) and
      // marked it uncertain — that mark MUST block (W1/m5 real path).
      // A malformed sibling field beside the null blocks too (M3).
      if (markedUncertain || siblingMalformed(key, 1)) {
        uncertain[analyte.id] = true;
        droppedNotes.push(
          `${analyte.name}: a reading was present on the report but could not be read as a valid result — NOT prefilled; check the report and enter it manually, or acknowledge to leave blank`,
        );
      }
      continue;
    }

    if (analyte.kind === "qualitative") {
      const opts = analyte.options ?? [];
      const candidates = (Array.isArray(v) ? v : [v]).slice(0, 20);
      if (siblingMalformed(key, Array.isArray(v) ? v.length : 1, Array.isArray(v))) {
        uncertain[analyte.id] = true;
        droppedNotes.push(
          `${analyte.name}: the scan's unit/inequality/name fields for this result were malformed or misaligned — check the printed report before confirming`,
        );
      }
      const valid: string[] = [];
      let invalid = Array.isArray(v) && v.length > 20 ? v.length - 20 : 0;
      for (const x of candidates) {
        if (typeof x === "string" && opts.includes(x)) {
          if (!valid.includes(x)) valid.push(x);
        } else invalid++;
      }
      if (valid.length > MAX_READINGS) {
        uncertain[analyte.id] = true;
        droppedNotes.push(
          `${analyte.name}: more than ${MAX_READINGS} different readings were returned — only the first ${MAX_READINGS} are shown; check the report carefully`,
        );
        valid.length = MAX_READINGS;
      }
      if (invalid > 0) {
        // Invalid beside valid blocks too — the unreadable reading may
        // be the different (e.g. growth) one.
        uncertain[analyte.id] = true;
        droppedNotes.push(
          `${analyte.name}: ${invalid} reading(s) were not one of the listed results — check the report; the valid reading shown is NOT confirmed until you check this`,
        );
      }
      if (valid.length > 1) {
        conflicts[analyte.id] = valid;
        prefill[analyte.id] = valid[0];
      } else if (valid.length === 1) {
        prefill[analyte.id] = valid[0];
      } else {
        uncertain[analyte.id] = true;
        droppedNotes.push(
          `${analyte.name}: scanned text was not one of the listed results — NOT prefilled; pick the printed result manually`,
        );
      }
      if (markedUncertain && (prefill[analyte.id] !== undefined || uncertain[analyte.id]))
        uncertain[analyte.id] = true;
      continue;
    }

    // Numeric.
    if (Array.isArray(v) && v.length === 0) {
      // m2: an empty-array numeric reading is a dropped reading, not
      // silence — it blocks exactly like the qualitative shape.
      uncertain[analyte.id] = true;
      droppedNotes.push(
        `${analyte.name}: a reading was returned empty and could not be used — NOT prefilled; check the report and enter it manually, or acknowledge to leave blank`,
      );
      continue;
    }
    const unitField = unitsObj?.[key];
    const censorField = censoredObj?.[key];
    const nameField = namesObj?.[key];
    const candidates = (Array.isArray(v) ? v : [v]).slice(0, 20);
    // Alignment mirror (loop8 M3): units/censored/printedNames arrays
    // longer/shorter than the values (incl. arrays beside a scalar)
    // cannot be trusted per-reading — block amber, never exact.
    if (siblingMalformed(key, Array.isArray(v) ? v.length : 1, Array.isArray(v))) {
      uncertain[analyte.id] = true;
      droppedNotes.push(
        `${analyte.name}: the scan's unit/inequality/name fields were malformed or did not line up with the reading(s) — check the printed value AND unit before confirming`,
      );
    }
    const converted: { value: number; censor: string }[] = [];
    let invalid = Array.isArray(v) && v.length > 20 ? v.length - 20 : 0;
    candidates.forEach((c, idx) => {
      if (typeof c !== "number" || !Number.isFinite(c)) {
        invalid++;
        return;
      }
      // m2 client defences (never trust the server shape): negatives
      // are physiologically real only for base excess, and the censor
      // mark must be one of the four inequalities — anything else
      // (e.g. "<script>5") invalidates that reading and blocks.
      if (c < 0 && analyte.id !== "be") {
        invalid++;
        return;
      }
      const rawCensor = Array.isArray(censorField) ? censorField[idx] : censorField;
      if (
        rawCensor !== undefined && rawCensor !== null && rawCensor !== "" &&
        rawCensor !== "<" && rawCensor !== ">" && rawCensor !== "≤" && rawCensor !== "≥"
      ) {
        invalid++;
        return;
      }
      let printedUnit = Array.isArray(unitField) ? unitField[idx] ?? null : unitField ?? null;
      if (printedUnit !== null && typeof printedUnit !== "string") {
        invalid++;
        return;
      }
      const censor = rawCensor ?? "";
      if (analyte.id === "urea") {
        const printedName = Array.isArray(nameField) ? nameField[idx] : nameField;
        const resolved = resolveUreaPrintedUnit(printedName, printedUnit);
        printedUnit = resolved.unit;
        if (resolved.uncertain) {
          rejectedNotes.push(`${analyte.name}: ${resolved.reason}`);
          uncertain[analyte.id] = true;
          // A BUN name with a non-mg/dL printed unit keeps that unit so
          // convertScannedValue can still convert/refuse on its merits;
          // a nulled unit (contradiction/ambiguous) refuses below.
          if (printedUnit === null) return;
        }
      }
      const res = convertScannedValue(analyte.id, analyte.unit, c, printedUnit);
      if (res.primaryValue === null) {
        rejectedNotes.push(`${analyte.name}: ${res.note}`);
        uncertain[analyte.id] = true;
        return;
      }
      if (res.status === "converted") conversionNotes.push(`${analyte.name} ${res.note}`);
      if (res.status === "uncertain") uncertain[analyte.id] = true;
      // Huge/implausible exact values (1e308 class) never prefill (m4);
      // a censored bound beyond the cap still prefills — its guarantee
      // is severe and confirm-grid validation will surface it.
      if (!censor && plausibilityError(analyte.id, res.primaryValue)) {
        rejectedNotes.push(
          `${analyte.name}: scanned value ${formatPlainDecimal(res.primaryValue)} ${analyte.unit} is outside the plausible range — NOT prefilled; check the decimal point/unit on the report and enter it manually`,
        );
        uncertain[analyte.id] = true;
        return;
      }
      // Censored bounds round OUTWARD (W1) — conversion rounding must
      // never weaken the bound's guarantee.
      const rounded = roundBoundOutward(res.primaryValue, 6, censor); // loop8 m3: no silent 3dp truncation
      // loop20 m1: 6dp scaling overflows huge bounds to Infinity
      // ("<Infinity") and collapses tiny nonzero values to a false
      // exact/censored 0 ("<0") — refuse + block instead of prefilling
      // an unparseable or false string with no uncertain mark.
      if (!Number.isFinite(rounded) || (rounded === 0 && res.primaryValue !== 0)) {
        rejectedNotes.push(
          `${analyte.name}: scanned value ${censor}${formatPlainDecimal(res.primaryValue)} ${analyte.unit} is outside the representable range — NOT prefilled; check the decimal point/unit on the report and enter it manually`,
        );
        uncertain[analyte.id] = true;
        return;
      }
      if (!converted.some((x) => x.value === rounded && x.censor === censor))
        converted.push({ value: rounded, censor });
    });
    if (invalid > 0) {
      uncertain[analyte.id] = true;
      droppedNotes.push(
        `${analyte.name}: ${invalid} reading(s) could not be read as a number and were dropped — check the report; do not confirm until you have checked this analyte`,
      );
    }
    if (converted.length > MAX_READINGS) {
      uncertain[analyte.id] = true;
      droppedNotes.push(
        `${analyte.name}: more than ${MAX_READINGS} different readings were returned — only the first ${MAX_READINGS} are shown; check the report carefully`,
      );
      converted.length = MAX_READINGS;
    }
    // loop21 M2: machine prefill/conflict strings are grid-safe
    // (WBC 12.345 -> "12.3450"), never stranded by the typed-digit
    // ambiguous-dot rule. Values are finite/nonzero-checked above,
    // so formatGridReading cannot refuse here; guard anyway.
    const gridStr = (c: { value: number; censor: string }) =>
      formatGridReading(c.value, analyte.id, c.censor);
    if (converted.length > 1) {
      conflicts[analyte.id] = converted.map(gridStr).filter((x): x is string => x !== null);
      const first = gridStr(converted[0]);
      if (first !== null) prefill[analyte.id] = first;
    } else if (converted.length === 1) {
      const only = gridStr(converted[0]);
      if (only !== null) prefill[analyte.id] = only;
    }
    if (markedUncertain && (prefill[analyte.id] !== undefined || uncertain[analyte.id]))
      uncertain[analyte.id] = true;
  }

  if (malformedUncertain || malformedCensored) {
    for (const id of Object.keys(prefill)) uncertain[id] = true;
    if (Object.keys(prefill).length > 0)
      droppedNotes.push(
        `The scan's ${malformedCensored ? "inequality (< / >)" : "hard-to-read"} marks were malformed and could not be trusted — every prefilled value is marked amber and must be checked against the printed report`,
      );
  }
  return {
    usableCount: Object.keys(prefill).length,
    unknownKeys,
    prefill, conflicts, uncertain, conversionNotes, rejectedNotes, droppedNotes,
  };
}

// ─── Typed-value merge accounting (loop7 M4) ────────────────────────────────

export interface TypedMergeResult {
  prefill: Record<string, string>;
  /** typed values the scan did not read, kept in the grid */
  preserved: number;
  /** typed values that could not be parsed/kept — NAMED, never silent */
  droppedMalformed: string[];
  /** typed values the scan replaced with a different reading — NAMED */
  overwritten: string[];
}

/**
 * Merge the clinician's typed values under a scan prefill for the SAME
 * panel. Scanned values win per analyte; typed values the scan did not
 * read survive (primary units, censor outward). Malformed typed text
 * and typed values the scan overwrote are counted and named so the
 * scan message can surface them (loop7 M4) — nothing typed vanishes
 * or is replaced silently.
 */
export function mergeTypedIntoPrefill(
  panel: LabPanel,
  scanPrefill: Record<string, string>,
  typed: Record<string, string>,
  unitSel: Record<string, number>,
): TypedMergeResult {
  const prefill: Record<string, string> = { ...scanPrefill };
  // loop21 M2: an incoming numeric prefill string from any producer is
  // re-emitted grid-safe (exponent expanded, ambiguous x.xxx padded);
  // qualitative options and unparseable text stay verbatim.
  for (const a of panel.analytes) {
    if (a.kind !== "numeric" || prefill[a.id] === undefined) continue;
    const m = /^(<=|>=|<|>|≤|≥)?\s*(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)$/.exec(prefill[a.id].trim());
    if (!m) continue;
    const v = Number(m[2]);
    const g = Number.isFinite(v) ? formatGridReading(v, a.id, m[1] ?? "") : null;
    if (g !== null && v !== 0) prefill[a.id] = g;
    else if (g !== null && !/[1-9]/.test(m[2])) prefill[a.id] = g;
  }
  let preserved = 0;
  const droppedMalformed: string[] = [];
  const overwritten: string[] = [];
  for (const a of panel.analytes) {
    const raw = (typed[a.id] ?? "").trim();
    if (!raw || a.kind === "note") continue;
    if (a.kind === "qualitative") {
      if (!(a.options ?? []).includes(raw)) { droppedMalformed.push(a.name); continue; }
      if (prefill[a.id] !== undefined) {
        if (prefill[a.id] !== raw) overwritten.push(a.name);
        continue;
      }
      prefill[a.id] = raw;
      preserved++;
      continue;
    }
    const parsed = parseLabInput(raw, {
      allowNegative: a.id === "be",
      ambiguousDotThousands: isAmbiguousDotThousands(a.id),
    });
    if (!parsed) { droppedMalformed.push(a.name); continue; }
    const alts = ANALYTE_ALT_UNITS[a.id];
    const idx = unitSel[a.id] ?? -1;
    const primary =
      alts && idx >= 0 && alts[idx] ? fromAltUnit(parsed.value, alts[idx]) : parsed.value;
    // loop8 m3: a typed primary-unit value is preserved EXACTLY as
    // typed (0.12345 stays 0.12345); only a unit-converted value is
    // rounded, at 6dp outward for censored bounds.
    const convertedFromAlt = !!(alts && idx >= 0 && alts[idx]);
    // loop20 m1 + loop21 M1: plain-decimal formatting (typed 0.0000001
    // must not become unparseable "1e-7"); a conversion that overflows
    // OR underflows to 0 (typed troponin 5e-324 ng/L -> primary 0,
    // blind to the post-rounding guard) is named-dropped, never a
    // silent false zero. Grid-safe string (M2 ambiguous pad).
    if (!Number.isFinite(primary) || (primary === 0 && parsed.value !== 0)) {
      droppedMalformed.push(a.name);
      continue;
    }
    const roundedPrimary = convertedFromAlt ? roundBoundOutward(primary, 6, parsed.censored) : parsed.value;
    if (!Number.isFinite(roundedPrimary) || (roundedPrimary === 0 && parsed.value !== 0)) {
      droppedMalformed.push(a.name);
      continue;
    }
    const typedPrimary = formatGridReading(roundedPrimary, a.id, parsed.censored);
    if (typedPrimary === null) { droppedMalformed.push(a.name); continue; }
    if (prefill[a.id] !== undefined) {
      if (prefill[a.id] !== typedPrimary) overwritten.push(a.name);
      continue;
    }
    prefill[a.id] = typedPrimary;
    preserved++;
  }
  return { prefill, preserved, droppedMalformed, overwritten };
}

// ─── Same-panel scan merge: marks union (loop9 W2) ──────────────────────────

/**
 * Union live uncertain/conflict marks into a landing scan's marks.
 * A prior scan's amber/conflict analyte the new scan did not read
 * keeps its typed value AND its blocking mark — amber never becomes
 * exact because a second scan landed. Conflicts merge distinct
 * readings; a live conflict survives even a single new reading.
 */
export function mergeScanMarks(
  appliedConflicts: Record<string, (number | string)[]>,
  appliedUncertain: Record<string, boolean>,
  liveConflicts: Record<string, (number | string)[]>,
  liveUncertain: Record<string, boolean>,
): { conflicts: Record<string, (number | string)[]>; uncertain: Record<string, boolean> } {
  const uncertain: Record<string, boolean> = { ...appliedUncertain };
  for (const [id, on] of Object.entries(liveUncertain ?? {}))
    if (on) uncertain[id] = true;
  const conflicts: Record<string, (number | string)[]> = {};
  const ids = new Set([
    ...Object.keys(appliedConflicts ?? {}),
    ...Object.keys(liveConflicts ?? {}),
  ]);
  for (const id of ids) {
    const merged: (number | string)[] = [];
    for (const v of [...(liveConflicts?.[id] ?? []), ...(appliedConflicts?.[id] ?? [])])
      if (!merged.some((x) => String(x) === String(v))) merged.push(v);
    if (merged.length > 0) conflicts[id] = merged;
  }
  return { conflicts, uncertain };
}

/** Unit selections that may survive a scan landing: only for fields
 *  still EMPTY in the merged grid. A filled field holds a primary-
 *  unit string (scan or converted typed), so keeping its alt-unit
 *  selection would reinterpret the digits (loop9 W2). */
export function preservedUnitSel(
  prefill: Record<string, string>,
  liveUnitSel: Record<string, number>,
  /** loop10 W1: false when panel/patient context differs — alt-unit
   *  selections must never leak into another panel/patient's grid */
  allowed: boolean = true,
): Record<string, number> {
  if (!allowed) return {};
  const out: Record<string, number> = {};
  for (const [id, idx] of Object.entries(liveUnitSel ?? {}))
    if ((prefill[id] ?? "").trim() === "") out[id] = idx;
  return out;
}

// ─── Stash full-identity dedupe + bound (loop9 W3) ──────────────────────────

export interface StashEntryLike {
  panelId: string;
  values: Record<string, string>;
  unitSel: Record<string, number>;
  conflicts: Record<string, (number | string)[]>;
  uncertainIds: Record<string, boolean>;
  context: { band: string; sex: string; patientLabel: string; bandTouched: boolean; ageDays?: number | null };
}

export const MAX_STASH_ENTRIES = 10;

const stableRecord = (r: Record<string, unknown>): string =>
  JSON.stringify(Object.keys(r ?? {}).sort().map((k) => [k, r[k]]));

/** Semantic normalisation for stash identity (loop11 m1): entries that
 *  differ only cosmetically — "1 " vs "1", uncertain {hb:false} vs {},
 *  unitSel -1 vs absent, empty value vs absent, untrimmed label — are
 *  the SAME preserved entry; treating them as distinct filled the
 *  10-slot bound and hastened refused-full refusals. */
/** Numeric-spelling normalisation (loop12 m1, loop13 m2): "12",
 *  "12.0", "+12", "012" and censored "<0.50" vs "<0.5" are the same
 *  preserved reading — spelling variants must not fill the stash
 *  bound. The fold is EXACT decimal canonicalisation on the digit
 *  string, never Number(): distinct huge-digit readings that round
 *  to the same double (123456789012345678 vs …679) stay distinct,
 *  "-0" stays distinct from "0", and huge exponents (1e999 = 10e998)
 *  fold exactly instead of overflowing to Infinity. Canonical form
 *  is sign + significant digits + decimal scale (value = digits ×
 *  10^scale, no leading/trailing zeros). Non-numeric (qualitative)
 *  text is only trimmed, never folded. (A conflict value that
 *  arrives as a JS number is already a double before it reaches
 *  here; typed readings arrive as strings and fold exactly.) */
const normReading = (v: number | string): string => {
  const s = String(v ?? "").trim();
  const m = /^(<=|>=|<|>|≤|≥)?\s*([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(s);
  if (!m || (m[3] === "" && !m[4])) return s;
  const censor = m[1] === "<=" ? "≤" : m[1] === ">=" ? "≥" : (m[1] ?? "");
  const frac = m[4] ?? "";
  // Exponent can itself be huge in principle; cap its digits so the
  // scale arithmetic stays exact in a double (a reading with a
  // >15-digit exponent is not a lab value — keep it verbatim).
  if (m[5] && m[5].replace(/^[+-]/, "").length > 15) return s;
  let digits = (m[3] + frac).replace(/^0+/, "");
  let scale = (m[5] ? Number(m[5]) : 0) - frac.length;
  if (digits === "") return `${censor}${m[2] === "-" ? "-0" : "0"}`;
  const trimmed = digits.replace(/0+$/, "");
  scale += digits.length - trimmed.length;
  digits = trimmed;
  return `${censor}${m[2] === "-" ? "-" : ""}${digits}e${scale}`;
};
const normValues = (r: Record<string, string>): string =>
  JSON.stringify(Object.keys(r ?? {}).sort()
    .map((k) => [k, normReading(r[k] ?? "")] as const)
    .filter(([, v]) => v !== ""));
const normUnitSel = (r: Record<string, number>): string =>
  JSON.stringify(Object.keys(r ?? {}).sort()
    .map((k) => [k, r[k]] as const).filter(([, v]) => v !== undefined && v !== -1));
const normUncertain = (r: Record<string, boolean>): string =>
  JSON.stringify(Object.keys(r ?? {}).sort().filter((k) => r[k] === true));

/** Conflicts are a SET of readings (loop10 m2): [4,6] and [6,4] are
 *  the same preserved entry — order-sensitive keys wasted stash slots
 *  and hastened refused-full data loss. */
const stableConflicts = (
  r: Record<string, (number | string)[]>,
): string =>
  JSON.stringify(
    Object.keys(r ?? {}).sort()
      // loop12 m1: an empty conflicts list ≡ no conflicts entry, and
      // numeric spellings (12 vs "12.0") are one reading.
      .map((k) => [
        k,
        [...new Set((r[k] ?? []).map(normReading).filter((v) => v !== ""))].sort(),
      ] as const)
      .filter(([, v]) => v.length > 0),
  );

/** Full-entry identity: identical digits in a different unit, with
 *  different conflicts/uncertain marks or bandTouched, are DIFFERENT
 *  preserved entries — dedupe must never destroy one (loop9 W3). */
export function stashEntryKey(e: StashEntryLike): string {
  return [
    e.panelId,
    normValues(e.values),
    normUnitSel(e.unitSel),
    stableConflicts(e.conflicts),
    normUncertain(e.uncertainIds),
    e.context.band, e.context.sex, (e.context.patientLabel ?? "").trim(),
    String(e.context.bandTouched),
    // Exact age is identity: same values at 15 days vs 6 months are
    // different preserved entries, never deduped into one.
    e.context.ageDays === undefined || e.context.ageDays === null
      ? "" : String(e.context.ageDays),
  ].join("|");
}

export type StashPushResult<T> =
  | { outcome: "added"; list: T[] }
  | { outcome: "duplicate"; list: T[] }
  | { outcome: "refused-full"; list: T[] };

/** Bounded stash push: duplicate full-identity is a no-op; a full
 *  stack REFUSES the new entry by name — nothing already preserved
 *  is evicted or overwritten to make room. */
export function pushStashEntry<T extends StashEntryLike>(
  list: T[], entry: T, cap: number = MAX_STASH_ENTRIES,
): StashPushResult<T> {
  const key = stashEntryKey(entry);
  if (list.some((e) => stashEntryKey(e) === key))
    return { outcome: "duplicate", list };
  if (list.length >= cap) return { outcome: "refused-full", list };
  return { outcome: "added", list: [...list, entry] };
}

// ─── Confirm idempotency (loop7 W5) ─────────────────────────────────────────

/**
 * Synchronous confirm recorder: the fingerprint + timestamp are
 * recorded at tap time, BEFORE the async history save resolves, so a
 * double-tap (or edit + re-show inside the save window) can never mint
 * a second timestamp / duplicate history entry for the same result,
 * and a late save callback can never stamp "saved" onto a newer
 * result or a new-patient screen (invalidate() on panel open / new
 * patient; only the latest token may settle).
 */
export class ConfirmRecorder {
  private gen = 0;
  private current: { fingerprint: string; ts: number; token: number } | null = null;
  private tokenSeq = 0;
  private chainSeq = 0;
  private currentChain = 0;
  /** Confirm identity (loop9 W1) = this recorder (session) + the
   *  patient/draw instance. invalidate() (panel open / New patient /
   *  New scan) starts a NEW draw instance: re-entering identical
   *  values afterwards is a genuinely new draw and SAVES, even for
   *  the same patient. Within one draw instance, A→B→A / double-tap
   *  / edit+re-show dedupes to the original ts. Bounded FIFO. */
  private seen = new Map<string, { ts: number; token: number; chain: number; saved: boolean }>();
  /** Hard bound (loop11 m2): a long single-draw session must not grow
   *  without limit. Older chains evict first; only past 1000 distinct
   *  confirms in ONE draw does its oldest fingerprint evict (a
   *  re-confirm of that oldest could then save again — bounded and
   *  named, never unbounded memory). */
  private static MAX_SEEN = 1000;
  private chainTsMap = new Map<number, number[]>();
  /** loop12 m2: fingerprints evicted from the CURRENT draw past the
   *  hard cap — surfaced to the user, because re-confirming an
   *  evicted oldest result in this draw could save a duplicate.
   *  (Older-chain evictions don't count: a new draw re-saves by
   *  design.) Reset by invalidate(). */
  private currentChainEvictions = 0;

  get evictedFromCurrentDraw(): number {
    return this.currentChainEvictions;
  }

  /** Record a confirm synchronously under the current draw identity.
   *  Same fingerprint in the SAME draw = same result (isNew false);
   *  the same fingerprint in a NEW draw instance is a new entry. */
  record(fingerprint: string, now: number = Date.now()): {
    ts: number; isNew: boolean; token: number; previousTs?: number;
    saved: boolean; excludeTs: number[];
    /** loop12 m2: >0 = this draw's duplicate-check memory overflowed
     *  and its oldest confirm(s) were forgotten — UI must surface it */
    evictedFromCurrentDraw: number;
  } {
    const key = `${this.currentChain}\u0000${fingerprint}`;
    const prior = this.seen.get(key);
    if (prior) {
      this.current = { fingerprint, ts: prior.ts, token: prior.token };
      return {
        ts: prior.ts, isNew: false, token: prior.token, saved: prior.saved,
        excludeTs: this.chainTs(prior.chain),
        evictedFromCurrentDraw: this.currentChainEvictions,
      };
    }
    const previousTs = this.current?.ts;
    const token = ++this.tokenSeq;
    this.seen.set(key, { ts: now, token, chain: this.currentChain, saved: false });
    const chainList = this.chainTsMap.get(this.currentChain) ?? [];
    chainList.push(now);
    this.chainTsMap.set(this.currentChain, chainList);
    // loop10 m1 + loop11 m2: older chains evict first (current draw
    // dedupes through any realistic editing session); the hard cap
    // then evicts the current chain's oldest — never the just-added.
    // loop12 m2: iterate the Map directly (no per-record array
    // rebuild) and count current-draw evictions for the UI notice.
    while (this.seen.size > ConfirmRecorder.MAX_SEEN) {
      let victimKey: string | null = null;
      let victim: { ts: number; chain: number } | null = null;
      for (const [k, e] of this.seen) {
        if (k === key) continue;
        if (e.chain !== this.currentChain) { victimKey = k; victim = e; break; }
        if (!victimKey) { victimKey = k; victim = e; }
      }
      if (!victimKey || !victim) break;
      this.seen.delete(victimKey);
      this.dropChainTs(victim.chain, victim.ts);
      if (victim.chain === this.currentChain) this.currentChainEvictions++;
    }
    this.current = { fingerprint, ts: now, token };
    return {
      ts: now, isNew: true, token, previousTs, saved: false,
      excludeTs: this.chainTs(this.currentChain),
      evictedFromCurrentDraw: this.currentChainEvictions,
    };
  }

  /** Current draw-instance identity (session + patient/draw). */
  get drawIdentity(): number {
    return this.currentChain;
  }

  /** Timestamps of every entry in one draw chain — delta/trend must
   *  exclude ALL of them, never compare a result against itself. */
  private chainTs(chain: number): number[] {
    // Maintained incrementally (loop11 m2) — no O(seen) rebuild.
    return [...(this.chainTsMap.get(chain) ?? [])];
  }

  private dropChainTs(chain: number, ts: number): void {
    const list = this.chainTsMap.get(chain);
    if (!list) return;
    const i = list.indexOf(ts);
    if (i >= 0) list.splice(i, 1);
    if (list.length === 0) this.chainTsMap.delete(chain);
  }

  /** May this save callback stamp state? Only if it is still the
   *  latest record in the same generation. */
  maySettle(token: number, gen: number): boolean {
    return gen === this.gen && this.current?.token === token;
  }

  get generation(): number {
    return this.gen;
  }

  get recorded(): { fingerprint: string; ts: number } | null {
    return this.current
      ? { fingerprint: this.current.fingerprint, ts: this.current.ts }
      : null;
  }

  /** Save landed: a later duplicate confirm may truthfully say saved. */
  markSaved(token: number): void {
    for (const e of this.seen.values()) if (e.token === token) e.saved = true;
  }

  /** Panel open / New patient / New scan: invalidate in-flight save
   *  callbacks AND start a new draw instance (loop9 W1) — identical
   *  values confirmed after this are a new draw and save afresh.
   *  A save failure for an earlier draw still forget()s by token,
   *  so its retry is never blocked by this reset. */
  invalidate(): void {
    this.gen++;
    this.current = null;
    this.currentChain = ++this.chainSeq;
    this.currentChainEvictions = 0;
  }

  /** Save failed: forget so a re-confirm retries the save (same
   *  fingerprint must not be treated as already-saved). */
  forget(token: number): void {
    if (this.current?.token === token) this.current = null;
    for (const [fp, e] of this.seen)
      if (e.token === token) { this.seen.delete(fp); this.dropChainTs(e.chain, e.ts); }
  }
}

// ─── Queued-send orchestration (W4) ─────────────────────────────────────────

export type QueuedSendOutcome =
  | "opened"
  | "cancelled"
  | "busy"
  | "empty"
  | "timeout"
  | "unidentified"
  | "remove-failed"
  | "restore-failed"
  | "quota"
  | "bad-key"
  | "error";

/** Classify a thrown/returned scan failure (loop6 M6): quota and
 *  bad-key must never be misreported as "still unreachable". */
export function scanFailureOutcome(e: unknown): "quota" | "bad-key" | "empty" | "timeout" | "cancelled" | "error" {
  const code =
    e && typeof e === "object"
      ? String((e as { code?: unknown }).code ?? (e as { error?: unknown }).error ?? "")
      : "";
  const msg = e instanceof Error ? e.message : "";
  if (code === "QUOTA_EXHAUSTED" || msg === "QUOTA_EXHAUSTED") return "quota";
  if (code === "BAD_USER_KEY" || msg === "BAD_USER_KEY") return "bad-key";
  if (code === "EMPTY_SCAN" || msg === "EMPTY_SCAN") return "empty";
  if (code === "SCAN_TIMEOUT" || msg === "SCAN_TIMEOUT") return "timeout";
  // loop10 M3: a cancelled queued send is NOT "still unreachable".
  if (code === "SCAN_CANCELLED" || msg === "SCAN_CANCELLED") return "cancelled";
  return "error";
}

/**
 * Single-flight guard + remove-after-verify for queued scans:
 *  - a second concurrent send is refused ("busy") so two results can
 *    never race for the screen and discard each other;
 *  - the panel must be identifiable BEFORE the queue entry is removed,
 *    so an unidentified auto-detect result stays queued for rescan;
 *  - if removal fails the result is NOT opened (the entry remains
 *    queued — opening it would invite a duplicate send).
 */
/**
 * Shared single-flight gate for ALL scan paths (loop4 W6): direct
 * scans and queued sends acquire the SAME gate, so direct/direct and
 * direct/queue races are refused exactly like queue/queue.
 */
export class ScanGate {
  private active: string | null = null;
  get busy(): boolean {
    return this.active !== null;
  }
  get activeId(): string | null {
    return this.active;
  }
  tryAcquire(id: string): boolean {
    if (this.active !== null) return false;
    this.active = id;
    return true;
  }
  release(id: string): void {
    if (this.active === id) this.active = null;
  }
}

export class QueuedSendGate {
  private gate: ScanGate;
  constructor(gate: ScanGate = new ScanGate()) {
    this.gate = gate;
  }
  get sendingId(): string | null {
    return this.gate.activeId;
  }
  async send<T extends { id: string }>(
    item: T,
    deps: {
      request: () => Promise<ScanResponseLike>;
      /** panel the result would open, or null when unidentifiable */
      identify: (r: ScanResponseLike) => LabPanel | null;
      /** pure apply-core validation (loop8 W4): false = zero usable
       *  readings — the queue entry is KEPT, never deleted for an
       *  empty extraction */
      validate?: (r: ScanResponseLike, panel: LabPanel) => boolean;
      remove: (id: string) => Promise<unknown>;
      apply: (r: ScanResponseLike, panel: LabPanel) => boolean | void;
      /** loop9 m1: put the entry back when apply fails AFTER removal,
       *  so a throw in apply never deletes the pending report.
       *  loop11 W1: resolve null/false (or throw) = restore FAILED —
       *  surfaced as "restore-failed", never silently lost. */
      restore?: (item: T) => Promise<unknown>;
      /** loop11 m3: cancel tapped after the request returned (incl.
       *  during queue removal) still cancels — checked before remove
       *  and again before apply. */
      isCancelled?: () => boolean;
    },
  ): Promise<QueuedSendOutcome> {
    if (!this.gate.tryAcquire(item.id)) return "busy";
    try {
      const r = await deps.request();
      if (!r || typeof r !== "object") return "error";
      if (r.error) return scanFailureOutcome(r);
      if (deps.isCancelled?.()) return "cancelled"; // entry still queued
      const panel = deps.identify(r);
      if (!panel) return "unidentified";
      // Removal only after a successful apply-core validation: an
      // empty/unknown-only extraction keeps the pending report.
      if (deps.validate && !deps.validate(r, panel)) return "empty";
      try {
        const next = await deps.remove(item.id);
        if (next === null || next === undefined) return "remove-failed";
      } catch {
        return "remove-failed";
      }
      // loop11 W1: restore result is CHECKED — a failed put-back is
      // its own outcome so the UI can preserve the payload in memory
      // and say it could NOT be put back, never "stays pending".
      const tryRestore = async (): Promise<boolean> => {
        if (!deps.restore) return false;
        try {
          const back = await deps.restore(item);
          return back !== null && back !== undefined && back !== false;
        } catch { return false; }
      };
      if (deps.isCancelled?.()) {
        // Cancel during removal (loop11 m3): do not open; put it back.
        return (await tryRestore()) ? "cancelled" : "restore-failed";
      }
      let applied: boolean | void;
      try {
        applied = deps.apply(r, panel);
      } catch {
        // Removed but not applied: restore the pending scan (m1) —
        // the report must never vanish because apply threw.
        return (await tryRestore()) ? "error" : "restore-failed";
      }
      if (applied === false) {
        return (await tryRestore()) ? "empty" : "restore-failed";
      }
      return "opened";
    } catch (e) {
      return scanFailureOutcome(e);
    } finally {
      this.gate.release(item.id);
    }
  }
}

// ─── Redaction box validity (loop8 W3) ──────────────────────────────────────

/** Minimum box size in EACH dimension (fraction of the photo). A
 *  zero-height/width line burns nothing and must never enable send. */
export const MIN_REDACT_FRACTION = 0.01;
/** Minimum burned size in export pixels, each dimension. */
export const MIN_REDACT_PIXELS = 3;

export interface FracRectLike { x: number; y: number; w: number; h: number }

export function redactRectValid(r: FracRectLike): boolean {
  return (
    Number.isFinite(r.x) && Number.isFinite(r.y) &&
    r.w >= MIN_REDACT_FRACTION && r.h >= MIN_REDACT_FRACTION &&
    r.x >= 0 && r.y >= 0 && r.x + r.w <= 1.0001 && r.y + r.h <= 1.0001
  );
}

/** Pixel rect actually burned for a fractional box (floor/ceil so the
 *  burned area always covers the drawn area), or null when it would
 *  burn fewer than MIN_REDACT_PIXELS in either dimension. */
export function burnedRectPixels(
  r: FracRectLike, imgW: number, imgH: number,
): { x: number; y: number; w: number; h: number } | null {
  if (!redactRectValid(r) || !(imgW > 0) || !(imgH > 0)) return null;
  const x0 = Math.max(0, Math.floor(r.x * imgW));
  const y0 = Math.max(0, Math.floor(r.y * imgH));
  const x1 = Math.min(imgW, Math.ceil((r.x + r.w) * imgW));
  const y1 = Math.min(imgH, Math.ceil((r.y + r.h) * imgH));
  if (x1 - x0 < MIN_REDACT_PIXELS || y1 - y0 < MIN_REDACT_PIXELS) return null;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
