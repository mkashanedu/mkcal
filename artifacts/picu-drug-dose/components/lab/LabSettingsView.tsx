/**
 * Lab Scan — custom lab range settings.
 *
 * Lets the clinician override any numeric analyte's reference range per age
 * band for their own laboratory. Overrides live on-device only
 * (lib/labStore.ts), are applied in the analyte's PRIMARY unit, are marked
 * "Custom lab range" wherever they take effect, and the published default
 * always remains visible next to them. Reset removes the override.
 */
import React, { useEffect, useRef, useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { AGE_BANDS, AgeBand, LAB_PANELS, LabPanel, LabSex, formatLabRange, getRange, isSexSpecific, isSubAgeComposite } from "@/constants/labRanges";
import { CCard, CChip, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { ByokSettings } from "@/components/ai/ByokSettings";
import { AI_PHOTO_FEATURES_ENABLED } from "@/constants/features";
import { lt } from "@/lib/labI18n";
import { CustomRanges, LabLang, MAX_PANEL_NOTE_CHARS, PanelNotes, customKey, getCustomRange } from "@/lib/labStore";
import { mergeCustomCandidate, parseRangeBound, validateCustomRange } from "@/lib/labParse";
import { formatGridDecimal } from "@/constants/labUnits";
import { completionDraftIsCurrent } from "@/lib/draftGuard";

const ACCENT = "#0D9488";

export interface SettingsDraft {
  notePanelId: string | null; noteText: string;
  panelId: string | null; analyteId: string | null;
  band: AgeBand; sex: LabSex;
  low: string; high: string; critLow: string; critHigh: string;
  /** dirty baseline persisted with the draft (loop10 M4) */
  loadedFields?: string;
}

export function LabSettingsView({ isDark, lang, customs, onChange, panelNotes, onChangeNotes, onBack,
  loadPending, draft, onDraftChange, currentDraft, byokDraft, onByokDraftChange, currentByokDraft }: {
  isDark: boolean;
  lang: LabLang;
  customs: CustomRanges;
  onChange: (next: CustomRanges) => Promise<boolean>;
  panelNotes: PanelNotes;
  onChangeNotes: (next: PanelNotes) => Promise<boolean>;
  onBack: () => void;
  /** initial customs/notes load not settled — saves blocked (W6) */
  loadPending?: boolean;
  draft?: SettingsDraft | null;
  onDraftChange?: (d: SettingsDraft) => void;
  /** live parent draft (loop11 M3): an async completion may emit
   *  only while this is still the submitted draft */
  currentDraft?: () => SettingsDraft | null;
  byokDraft?: string;
  onByokDraftChange?: (d: string) => void;
  currentByokDraft?: () => string;
}) {
  const ts = useTs();
  const p = palette(isDark);
  const [notePanel, setNotePanel] = useState<LabPanel | null>(
    () => LAB_PANELS.find((x) => x.id === draft?.notePanelId) ?? null);
  const [noteText, setNoteText] = useState(draft?.noteText ?? "");
  const [noteSaved, setNoteSaved] = useState(false);
  const [panel, setPanel] = useState<LabPanel | null>(
    () => LAB_PANELS.find((x) => x.id === draft?.panelId) ?? null);
  const [analyteId, setAnalyteId] = useState<string | null>(draft?.analyteId ?? null);
  const [band, setBand] = useState<AgeBand>(draft?.band ?? "child");
  const [sex, setSex] = useState<LabSex>(draft?.sex ?? "unspecified");
  const [low, setLow] = useState(draft?.low ?? "");
  const [high, setHigh] = useState(draft?.high ?? "");
  const [critLow, setCritLow] = useState(draft?.critLow ?? "");
  const [critHigh, setCritHigh] = useState(draft?.critHigh ?? "");
  const [savedFlash, setSavedFlash] = useState(false);
  const [noteMsg, setNoteMsg] = useState<string | null>(null);
  const [settingsBusy, setSettingsBusy] = useState(false);
  const busyRef = useRef(false); // same-tick double-tap guard (m2)
  const [saveErrors, setSaveErrors] = useState<string[]>([]);
  // loop9 M4: unsaved-edit tracking + switch warning; inputs are
  // disabled while a save is in flight so "Saved" always describes
  // the exact submitted text.
  const loadedFieldsRef = useRef<string>(draft?.loadedFields ?? "");
  const [switchWarn, setSwitchWarn] = useState<string | null>(null);
  const pendingSwitchRef = useRef<string | null>(null);
  const fieldsKey = () => [low, high, critLow, critHigh].join("|");
  const rangeDirty = () =>
    !!analyteId && fieldsKey() !== loadedFieldsRef.current;
  const noteDirty = () =>
    !!notePanel && noteText !== (panelNotes[notePanel.id] ?? "");
  const snapshotDraft = (): SettingsDraft => ({
    notePanelId: notePanel?.id ?? null, noteText,
    panelId: panel?.id ?? null, analyteId, band, sex,
    low, high, critLow, critHigh,
    loadedFields: loadedFieldsRef.current,
  });
  /** loop11 M3: emit a completion draft only if no newer draft was
   *  typed in a remounted view meanwhile. */
  const emitCompletionDraft = (submitted: SettingsDraft, next: SettingsDraft) => {
    if (!currentDraft || completionDraftIsCurrent(submitted, currentDraft()))
      onDraftChange?.(next);
  };
  useEffect(() => {
    onDraftChange?.({
      notePanelId: notePanel?.id ?? null, noteText,
      panelId: panel?.id ?? null, analyteId, band, sex,
      low, high, critLow, critHigh,
      loadedFields: loadedFieldsRef.current,
    });
  }, [notePanel, noteText, panel, analyteId, band, sex, low, high, critLow, critHigh, onDraftChange]);
  const beginBusy = (): boolean => {
    if (busyRef.current || loadPending) return false;
    busyRef.current = true;
    setSettingsBusy(true);
    return true;
  };
  const endBusy = () => { busyRef.current = false; setSettingsBusy(false); };

  const analyte = panel?.analytes.find((a) => a.id === analyteId) ?? null;
  const def = analyte && panel ? getRange(analyte, band, sex) : null;
  const existing = analyte && panel ? getCustomRange(customs, panel.id, analyte.id, band, sex, true) : null;
  const bothSexesCustom = analyte && panel && sex !== "unspecified" && !existing
    ? getCustomRange(customs, panel.id, analyte.id, band, "unspecified", true) : null;

  const selectAnalyte = (pid: LabPanel, aid: string, b: AgeBand, sx: LabSex = sex) => {
    const a = pid.analytes.find((x) => x.id === aid);
    if (!a) return;
    const cur = getCustomRange(customs, pid.id, aid, b, sx, true) ?? getRange(a, b, sx);
    // m3: never show the 9999 floor sentinel (or 0 ceiling sentinel)
    // as an editable bound — the unused bound stays blank/published.
    const lo = cur && a.flagMode !== "ceiling" ? formatGridDecimal(cur.low) ?? "" : "";
    const hi = cur && a.flagMode !== "floor" ? formatGridDecimal(cur.high) ?? "" : "";
    const cl = cur?.critLow !== undefined ? formatGridDecimal(cur.critLow) ?? "" : "";
    const ch = cur?.critHigh !== undefined ? formatGridDecimal(cur.critHigh) ?? "" : "";
    setLow(lo); setHigh(hi); setCritLow(cl); setCritHigh(ch);
    loadedFieldsRef.current = [lo, hi, cl, ch].join("|");
    setSwitchWarn(null); pendingSwitchRef.current = null;
  };

  const save = () => {
    if (!panel || !analyte || busyRef.current || loadPending) return;
    // m5: censored text ("<3.5") refuses — a bound is not a range limit.
    // The unused floor/ceiling bound may stay blank = published (m3).
    const lo = low.trim() === "" && analyte.flagMode === "ceiling" && def ? def.low : parseRangeBound(low);
    const hi = high.trim() === "" && analyte.flagMode === "floor" && def ? def.high : parseRangeBound(high);
    if (lo === undefined || hi === undefined) {
      setSaveErrors(["Low and High must be plain exact numbers (no < / > bounds, no trailing text)."]);
      return;
    }
    const cl = critLow.trim() === "" ? undefined : parseRangeBound(critLow);
    const ch = critHigh.trim() === "" ? undefined : parseRangeBound(critHigh);
    if ((critLow.trim() !== "" && cl === undefined) || (critHigh.trim() !== "" && ch === undefined)) {
      setSaveErrors(["Critical thresholds must be plain exact numbers (no < / > bounds), or left blank (published criticals then stay as a safety net)."]);
      return;
    }
    // Preserve stored category/borderline thresholds on re-save (m4).
    const candidate = mergeCustomCandidate(existing, { low: lo, high: hi, critLow: cl, critHigh: ch });
    const errors = validateCustomRange(candidate, def, analyte.flagMode);
    // Ordering errors block saving; safety-net warnings are shown but the
    // published critical threshold still flags first, so saving is allowed.
    const blocking = errors.filter((e) => !e.includes("safety net"));
    setSaveErrors(errors);
    if (blocking.length > 0) return;
    const next: CustomRanges = JSON.parse(JSON.stringify(customs));
    const key = customKey(panel.id, analyte.id);
    next[key] = {
      ...(next[key] ?? {}),
      [band]: {
        ...(next[key]?.[band] ?? {}),
        [sex]: candidate,
      },
    };
    // m3: "Saved" only after the parent persist actually succeeds.
    if (!beginBusy()) return;
    const submittedFields = fieldsKey();
    const submittedDraft = snapshotDraft();
    void onChange(next).then((ok) => {
      endBusy();
      if (ok) {
        loadedFieldsRef.current = submittedFields;
        emitCompletionDraft(submittedDraft,
          { ...submittedDraft, loadedFields: submittedFields });
        setSavedFlash(true);
        setTimeout(() => setSavedFlash(false), 1500);
      } else {
        setSaveErrors(["⚠ Custom range could NOT be saved to this device (storage failed) — it applies now but will be lost when the app reloads."]);
      }
    });
  };

  const reset = () => {
    if (!panel || !analyte || busyRef.current || loadPending) return;
    const next: CustomRanges = JSON.parse(JSON.stringify(customs));
    const key = customKey(panel.id, analyte.id);
    // m3: reset is reachable for a both-sexes custom applying to the
    // selected sex too — it deletes the slot that actually applies.
    const slot: LabSex = existing ? sex : "unspecified";
    if (next[key]?.[band]) {
      delete next[key][band]![slot];
      if (Object.keys(next[key][band]!).length === 0) delete next[key][band];
      if (Object.keys(next[key]).length === 0) delete next[key];
    }
    if (!beginBusy()) return;
    // loop10 M4: refill from published defaults ONLY when the reset
    // persist lands, and move the dirty baseline with it — fields
    // must never show published while the custom still applies.
    const d = getRange(analyte, band, sex);
    const published = [
      d && analyte.flagMode !== "ceiling" ? formatGridDecimal(d.low) ?? "" : "",
      d && analyte.flagMode !== "floor" ? formatGridDecimal(d.high) ?? "" : "",
      d?.critLow !== undefined ? formatGridDecimal(d.critLow) ?? "" : "",
      d?.critHigh !== undefined ? formatGridDecimal(d.critHigh) ?? "" : "",
    ];
    const submittedDraft = snapshotDraft();
    void onChange(next).then((ok) => {
      endBusy();
      if (ok) {
        setLow(published[0]); setHigh(published[1]);
        setCritLow(published[2]); setCritHigh(published[3]);
        loadedFieldsRef.current = published.join("|");
        emitCompletionDraft(submittedDraft, {
          ...submittedDraft,
          low: published[0], high: published[1],
          critLow: published[2], critHigh: published[3],
          loadedFields: published.join("|"),
        });
        setSaveErrors([]);
      } else {
        setSaveErrors(["⚠ Reset could NOT be saved to this device (storage failed) — the fields still show the custom range and it may return when the app reloads."]);
      }
    });
  };

  /** First tap on a switch with unsaved edits warns; second tap on
   *  the SAME target discards them knowingly (M4). */
  const guardSwitch = (target: string, dirty: boolean, what: string): boolean => {
    if (busyRef.current) return false;
    if (!dirty) { pendingSwitchRef.current = null; setSwitchWarn(null); return true; }
    if (pendingSwitchRef.current === target) {
      pendingSwitchRef.current = null; setSwitchWarn(null); return true;
    }
    pendingSwitchRef.current = target;
    setSwitchWarn(`⚠ Unsaved ${what} edits will be discarded if you switch — tap the same choice again to discard them, or Save first.`);
    return false;
  };

  const inputStyle = {
    flex: 1, color: p.tp, backgroundColor: p.inputBg, borderColor: p.border, borderWidth: 1, borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 10, fontSize: Math.round(15 * ts), fontWeight: "600" as const,
  };

  return (
    <View style={{ gap: 12 }}>
      <TouchableOpacity onPress={onBack} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Feather name="arrow-left" size={16} color={ACCENT} />
        <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: ACCENT }}>{lt(lang, "allPanels")}</Text>
      </TouchableOpacity>

      {loadPending ? (
        <CCard isDark={isDark}>
          <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: "#D97706", lineHeight: Math.round(18 * ts) }}>
            Loading saved custom ranges and panel notes from this device — saving is blocked until the load finishes, so stored settings are never overwritten blind.
          </Text>
        </CCard>
      ) : null}
      {switchWarn ? (
        <CCard isDark={isDark}>
          <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: "#D97706", lineHeight: Math.round(18 * ts) }}>{switchWarn}</Text>
        </CCard>
      ) : null}
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>{lt(lang, "settingsTitle")}</CTitle>
        <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts) }}>
          {lt(lang, "settingsIntro")}
        </Text>
      </CCard>

      {AI_PHOTO_FEATURES_ENABLED ? <ByokSettings isDark={isDark} initialDraft={byokDraft} onDraftChange={onByokDraftChange} currentDraft={currentByokDraft} /> : null}

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>1 · Panel</CTitle>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {LAB_PANELS.map((x) => (
            <CChip
              key={x.id}
              isDark={isDark}
              label={x.title.split("—")[0].trim()}
              color={ACCENT}
              selected={panel?.id === x.id}
              onPress={() => { if (!guardSwitch(`panel:${x.id}`, rangeDirty(), "range")) return; setPanel(x); setAnalyteId(null); loadedFieldsRef.current = ""; }}
            />
          ))}
        </View>
        {panel ? (
          <>
            <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp, marginTop: 14, marginBottom: 6 }}>
              2 · Analyte
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {panel.analytes.filter((a) => a.kind === "numeric").map((a) => {
                const hasCustom = !!customs[customKey(panel.id, a.id)];
                return (
                  <CChip
                    key={a.id}
                    isDark={isDark}
                    label={a.name + (hasCustom ? " •" : "")}
                    color={ACCENT}
                    selected={analyteId === a.id}
                    onPress={() => { if (a.id !== analyteId && !guardSwitch(`analyte:${panel.id}:${a.id}`, rangeDirty(), "range")) return; setAnalyteId(a.id); selectAnalyte(panel, a.id, band); }}
                  />
                );
              })}
            </View>
          </>
        ) : null}
        {analyte && panel ? (
          <>
            <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp, marginTop: 14, marginBottom: 6 }}>
              3 · {lt(lang, "ageBand")}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {AGE_BANDS.map((b) => (
                <CChip
                  key={b.id}
                  isDark={isDark}
                  label={b.label}
                  color={ACCENT}
                  selected={band === b.id}
                  onPress={() => { if (b.id !== band && !guardSwitch(`band:${b.id}`, rangeDirty(), "range")) return; setBand(b.id); selectAnalyte(panel, analyte.id, b.id); }}
                />
              ))}
            </View>

            <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp, marginTop: 14, marginBottom: 6 }}>
              4 · Sex (custom ranges are sex-specific — a range set for one sex never applies to the other)
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {(["unspecified", "female", "male"] as LabSex[]).map((sx) => (
                <CChip
                  key={sx}
                  isDark={isDark}
                  label={sx === "unspecified" ? "Both sexes" : sx === "female" ? "Female" : "Male"}
                  color={ACCENT}
                  selected={sex === sx}
                  onPress={() => { if (sx !== sex && !guardSwitch(`sex:${sx}`, rangeDirty(), "range")) return; setSex(sx); if (panel && analyteId) selectAnalyte(panel, analyteId, band, sx); }}
                />
              ))}
            </View>

            <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginTop: 14, lineHeight: Math.round(18 * ts) }}>
              {lt(lang, "defaultWord")}: {def ? formatLabRange(analyte, def) : lt(lang, "refPending")}
              {def && panel && isSubAgeComposite(analyte, band, panel.id) ? " · ⚠ sub-age composite band — the published range spans several exact ages, so the exact-age limit may differ" : ""}
              {existing ? ` · ${lt(lang, "customRange")}: ${formatLabRange(analyte, existing)}` : ""}
              {bothSexesCustom ? ` · A both-sexes custom (${formatLabRange(analyte, bothSexesCustom)}) currently applies to ${sex} results; saving here overrides it for ${sex} only.` : ""}
              {analyte.unverified ? " · ⚠ UNVERIFIED RANGE" : ""}
            </Text>
            {sex === "unspecified" && isSexSpecific(analyte, band) ? (
              <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: "#D97706", marginTop: 6, lineHeight: Math.round(17 * ts) }}>
                ⚠ This analyte has sex-specific limits. A range saved under “Both sexes” applies to BOTH female and male results — save under Female/Male instead if your lab splits them.
              </Text>
            ) : null}
            {!def ? (
              <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "800", color: "#DC2626", marginTop: 6, lineHeight: Math.round(17 * ts) }}>
                ⚠ No published reference range for this analyte/age band — a custom range cannot be saved here (it would invent flagging).
              </Text>
            ) : null}

            <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
              <TextInput style={inputStyle} editable={!settingsBusy} value={low} onChangeText={setLow} keyboardType="decimal-pad" placeholder={`Low (${analyte.unit})`} placeholderTextColor={p.tm} />
              <TextInput style={inputStyle} editable={!settingsBusy} value={high} onChangeText={setHigh} keyboardType="decimal-pad" placeholder={`High (${analyte.unit})`} placeholderTextColor={p.tm} />
            </View>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
              <TextInput style={inputStyle} editable={!settingsBusy} value={critLow} onChangeText={setCritLow} keyboardType="decimal-pad" placeholder="Critical low (optional)" placeholderTextColor={p.tm} />
              <TextInput style={inputStyle} editable={!settingsBusy} value={critHigh} onChangeText={setCritHigh} keyboardType="decimal-pad" placeholder="Critical high (optional)" placeholderTextColor={p.tm} />
            </View>

            {saveErrors.length > 0 ? (
              <View style={{ marginTop: 10, gap: 4 }}>
                {saveErrors.map((e) => (
                  <Text key={e} style={{ fontSize: Math.round(12 * ts), fontWeight: "700", color: "#DC2626", lineHeight: Math.round(16 * ts) }}>
                    ⚠ {e}
                  </Text>
                ))}
              </View>
            ) : null}
            <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 8, lineHeight: Math.round(16 * ts) }}>
              Critical thresholds cannot be deleted or loosened: the published critical limit always remains as a safety net and flags first.
            </Text>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
              <TouchableOpacity onPress={save} disabled={settingsBusy || !!loadPending} activeOpacity={0.8} style={{ flex: 1, backgroundColor: ACCENT, borderRadius: 12, padding: 13, alignItems: "center" }}>
                <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: "#FFF" }}>
                  {savedFlash ? lt(lang, "saved") : lt(lang, "save")}
                </Text>
              </TouchableOpacity>
              {existing || bothSexesCustom ? (
                <TouchableOpacity onPress={reset} disabled={settingsBusy || !!loadPending} activeOpacity={0.8} style={{ flex: 1, borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 12, padding: 13, alignItems: "center" }}>
                  <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: "#DC2626" }}>{lt(lang, "resetDefault")}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </>
        ) : null}
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color="#D97706">📝 {lt(lang, "panelNotesTitle")}</CTitle>
        <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts), marginBottom: 10 }}>
          {lt(lang, "panelNotesIntro")}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {LAB_PANELS.map((x) => (
            <CChip
              key={x.id}
              isDark={isDark}
              label={x.title.split("—")[0].trim() + (panelNotes[x.id]?.trim() ? " •" : "")}
              color="#D97706"
              selected={notePanel?.id === x.id}
              onPress={() => { if (x.id !== notePanel?.id && !guardSwitch(`note:${x.id}`, noteDirty(), "note")) return; setNotePanel(x); setNoteText(panelNotes[x.id] ?? ""); setNoteSaved(false); }}
            />
          ))}
        </View>
        {notePanel ? (
          <>
            <TextInput
              style={{
                color: p.tp, backgroundColor: p.inputBg, borderColor: p.border, borderWidth: 1, borderRadius: 10,
                paddingHorizontal: 12, paddingVertical: 11, fontSize: Math.round(14 * ts), marginTop: 12,
                minHeight: 64, textAlignVertical: "top",
              }}
              value={noteText}
              editable={!settingsBusy}
              onChangeText={(t) => { setNoteText(t); setNoteSaved(false); }}
              placeholder={lt(lang, "notePlaceholder")}
              placeholderTextColor={p.tm}
              multiline
              maxLength={MAX_PANEL_NOTE_CHARS}
            />
            <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
              <TouchableOpacity
                onPress={() => {
                  if (busyRef.current || loadPending) return;
                  if (noteText.trim().length > MAX_PANEL_NOTE_CHARS) {
                    setNoteMsg(`⚠ Note is too long (max ${MAX_PANEL_NOTE_CHARS} characters) — it was NOT saved. Shorten it and save again.`);
                    return;
                  }
                  const next: PanelNotes = { ...panelNotes };
                  if (noteText.trim()) next[notePanel.id] = noteText.trim();
                  else delete next[notePanel.id];
                  if (!beginBusy()) return;
                  setNoteMsg(null);
                  void onChangeNotes(next).then((ok) => {
                    endBusy();
                    if (ok) {
                      setNoteSaved(true);
                      setTimeout(() => setNoteSaved(false), 1500);
                    } else {
                      setNoteMsg("⚠ The panel note could NOT be saved to this device (storage failed, or stored notes could not be read) — it applies now but may be lost when the app reloads, and stored notes were NOT overwritten.");
                    }
                  });
                }}
                activeOpacity={0.8}
                style={{ flex: 1, backgroundColor: ACCENT, borderRadius: 12, padding: 13, alignItems: "center" }}
              >
                <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: "#FFF" }}>
                  {noteSaved ? lt(lang, "saved") : lt(lang, "save")}
                </Text>
              </TouchableOpacity>
              {panelNotes[notePanel.id]?.trim() ? (
                <TouchableOpacity
                  onPress={() => {
                    if (busyRef.current || loadPending) return;
                    const next: PanelNotes = { ...panelNotes };
                    delete next[notePanel.id];
                    if (!beginBusy()) return;
                    setNoteMsg(null);
                    // loop7 m3: clear-note is not optimistic-silent —
                    // a failed persist says the note may return.
                    const submittedNote = noteText;
                    void onChangeNotes(next).then((ok) => {
                      endBusy();
                      if (ok) {
                        // M4: never wipe edits made during the save.
                        setNoteText((cur) => (cur === submittedNote ? "" : cur));
                      } else setNoteMsg("⚠ The note could NOT be cleared on this device (storage failed) — it may return when the app reloads.");
                    });
                  }}
                  activeOpacity={0.8}
                  style={{ flex: 1, borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 12, padding: 13, alignItems: "center" }}
                >
                  <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: "#DC2626" }}>{lt(lang, "clearNote")}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
            {noteMsg ? (
              <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "700", color: "#DC2626", marginTop: 10, lineHeight: Math.round(16 * ts) }}>{noteMsg}</Text>
            ) : null}
            <Text style={{ fontSize: Math.round(11 * ts), color: p.tm, marginTop: 6 }}>
              {noteText.trim().length}/{MAX_PANEL_NOTE_CHARS} characters
            </Text>
          </>
        ) : null}
      </CCard>

      <CRef isDark={isDark}>
        Custom ranges are in the analyte's primary unit and apply to flags in the confirm grid, results, trends and
        history. Published reference: see each panel's citation in the tool.
      </CRef>
    </View>
  );
}
