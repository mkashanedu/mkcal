/**
 * DrainTracker — interactive chest-drain charting plus the folder's
 * drain-loss thresholds, drain care, tamponade signs and drain-removal
 * analgesia guideline.
 *
 * DECLARATION ORDER: module constants first, helpers next, the exported
 * component last. Do not move the component above anything it references
 * (a past TDZ bug crashed this app).
 */
import React, { useEffect, useRef, useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  CBody,
  CBox,
  CBullets,
  CCard,
  CChip,
  CInput,
  CRef,
  CScreenHead,
  CTitle,
  palette,
  useTs,
} from "@/components/cardiac/CardiacUI";
import { useWeight, useSyncedWeightText, usePatientChangeReset } from "@/context/WeightContext";
import { drainFirstHourMlPerKg, drainWindowSums } from "@/lib/drainTracker";
import { strictNumber } from "@/lib/plausibility";

export interface DrainEntry {
  id: string;
  drain: string;
  volume: number;
  /** Epoch ms — alerts are rate-in-window sums, so time must be real. */
  atMs: number;
  time: string;
}

const DRAIN_SITES: string[] = [
  "Mediastinal",
  "Pericardial",
  "L pleural",
  "R pleural",
  "PD cannula",
  "Other",
];

// v2: patient-bound storage. v1 entries (no patient/date/weight) are
// deliberately NOT migrated — they could belong to a previous patient.
const DRAIN_STORAGE_KEY = "picu_drain_chart_v2";

const ACCENT = "#0369A1";

function parseWeightKg(raw: string): number {
  const n = strictNumber(raw);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function mlPerKg(volumeMl: number, weightKg: number): number {
  if (!(weightKg > 0)) return 0;
  return volumeMl / weightKg;
}

function formatMlPerKg(volumeMl: number, weightKg: number): string {
  return mlPerKg(volumeMl, weightKg).toFixed(1) + " mL/kg";
}

/** Date + time — HH:MM alone made a chart loaded days later look like
 *  today's (reaudit2-2 M2). */
function formatDateTime(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  const d = new Date(ms);
  return d.toLocaleDateString([], { day: "numeric", month: "short" }) + " " +
    d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function DrainTracker({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const { weight: ctxWeight, weightConfirmed: ctxWeightConfirmed } = useWeight();

  const [weight, setWeight] = useState<string>(ctxWeightConfirmed ? ctxWeight.toString() : "");
  const [patientLabel, setPatientLabel] = useState<string>("");
  const [boundLabel, setBoundLabel] = useState<string>("");
  const [boundWeight, setBoundWeight] = useState<string>("");
  const [startMs, setStartMs] = useState<number>(0); // return from theatre
  const [entries, setEntries] = useState<DrainEntry[]>([]);
  const [drainSite, setDrainSite] = useState<string>(DRAIN_SITES[0]);
  const [volumeInput, setVolumeInput] = useState<string>("");
  const [minutesAgoInput, setMinutesAgoInput] = useState<string>("");
  const [loaded, setLoaded] = useState<boolean>(false);
  // Cleared-before-load (loop13-2 M4): "New patient" tapped in the
  // launch window (chart still looks empty) must win whole — the
  // stored chart never resurrects over the explicit clear, and a
  // label typed after the clear stands on an empty chart.
  const clearedBeforeLoadRef = useRef(false);
  const loadedRef = useRef(false);
  // Read-failure persist guard (sweep): opening the persist gate
  // after a failed read must not write the blank chart over the
  // unread stored chart.
  const loadFailedRef = useRef(false);
  const [entryError, setEntryError] = useState<string>("");
  const [discardedEntries, setDiscardedEntries] = useState<number>(0);
  const [staleConfirmKey, setStaleConfirmKey] = useState<string>("");
  useSyncedWeightText(setWeight, entries.length === 0); // bound chart owns weight; unbound follows patient
  usePatientChangeReset(() => {
    if (entries.length === 0) {
      setPatientLabel(""); setVolumeInput(""); setMinutesAgoInput("");
      setDrainSite(DRAIN_SITES[0]); setEntryError("");
    }
  });
  const [nowMs, setNowMs] = useState<number>(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(DRAIN_STORAGE_KEY)
      .then((val) => {
        if (!alive) return;
        // M4: explicit clear before load wins whole; the persist
        // effect then writes the cleared/current chart.
        if (clearedBeforeLoadRef.current) {
          loadedRef.current = true;
          setLoaded(true);
          return;
        }
        if (val) {
          try {
            const parsed = JSON.parse(val);
            if (parsed && Array.isArray(parsed.entries)) {
              // Invalid stored entries (negative/zero volume, future
              // date) are discarded AND counted/shown — never silently
              // excluded from alerts while counted in the total (m5).
              const now = Date.now();
              // Load filter re-applies the UI entry gate (reaudit-
              // loop6-2 m6): a restored/imported 99999 mL entry was
              // kept and inflated alerts. Volume 0.1-5000 mL only.
              const kept = parsed.entries.filter((e: any) => e && Number.isFinite(e.atMs) && e.atMs > 0 && e.atMs <= now && Number.isFinite(e.volume) && e.volume >= 0.1 && e.volume <= 5000);
              setDiscardedEntries(parsed.entries.length - kept.length);
              // Load merge (census, I/O m5 family): entries charted
              // in the launch window are never overwritten.
              setEntries((prev) => prev.length
                ? [...kept.filter((e: any) => !prev.some((x) => x.id === e.id)), ...prev]
                : kept);
              // Stored chart wins WHOLE over launch-window field
              // edits (loop13-2 M4): a label/weight/return-time
              // typed before load used to composite with the stored
              // entries and bound weight. The bound chart loads
              // coherent and visible; "New patient" starts fresh.
              // Persisted unbound label/binding (no entries) never
              // arms the next chart at a synced ctx weight (M3).
              if (kept.length > 0) {
                if (typeof parsed.patientLabel === "string")
                  setPatientLabel(parsed.patientLabel);
                setBoundLabel(typeof parsed.boundLabel === "string" ? parsed.boundLabel : "");
                // Absurd stored bound weight (m6) must not dilute
                // alerts: only a plausible 0.3-150 kg binding is
                // restored; otherwise the chart loads UNBOUND and
                // the no-bound-weight warning below applies.
                const bw = typeof parsed.boundWeight === "string"
                  ? parseWeightKg(parsed.boundWeight) : 0;
                if (bw >= 0.3 && bw <= 150) {
                  setBoundWeight(parsed.boundWeight);
                  setWeight(parsed.boundWeight);
                } else {
                  setBoundWeight("");
                }
                setStartMs(Number.isFinite(parsed.startMs) && parsed.startMs > 0
                  ? parsed.startMs : 0);
              }
            }
          } catch {}
        }
        loadedRef.current = true;
        setLoaded(true);
      })
      .catch(() => {
        if (!alive) return;
        loadFailedRef.current = true;
        loadedRef.current = true;
        setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    // Failed read + still-empty chart: do not erase the unread
    // stored chart. Charting/clearing after the failure persists.
    if (loadFailedRef.current && entries.length === 0 &&
        !clearedBeforeLoadRef.current) return;
    AsyncStorage.setItem(
      DRAIN_STORAGE_KEY,
      JSON.stringify({ entries, patientLabel, boundLabel, boundWeight, startMs }),
    ).catch(() => {});
  }, [entries, patientLabel, boundLabel, boundWeight, startMs, loaded]);

  const weightKg = parseWeightKg(weight);
  // BOUND weight is authoritative once entries exist (reaudit3-2 W1):
  // alerts used to recompute from the editable field, so changing
  // 10 kg -> 100 kg erased a red alert and clearing the field removed
  // the alert boxes with no warning at all. All mL/kg figures and
  // alerts divide by boundWeight while a chart exists; the field is
  // locked like the label (correction only via New patient).
  const boundWeightKg = parseWeightKg(boundWeight);
  const alertWeightKg = entries.length > 0 && boundWeightKg > 0 ? boundWeightKg : weightKg;
  const totalMl = entries.reduce((sum, e) => sum + (Number.isFinite(e.volume) && e.volume > 0 && e.atMs <= nowMs ? e.volume : 0), 0);
  // Rate-in-window alerts summed across ALL drains (lib/drainTracker).
  const windows = drainWindowSums(
    entries.map((e) => ({ volumeMl: e.volume, atMs: e.atMs })),
    nowMs,
    alertWeightKg,
  );
  const firstHourMlPerKg = drainFirstHourMlPerKg(
    entries.map((e) => ({ volumeMl: e.volume, atMs: e.atMs })),
    startMs,
    alertWeightKg,
    nowMs,
  );
  // Includes the cleared-field case (weight === "") — that used to
  // silence even the mismatch warning.
  const weightMismatch = entries.length > 0 && boundWeight !== "" && boundWeight !== weight;
  // Once entries exist the label is locked: relabelling would silently
  // rebind another patient's losses (reaudit2-2 M2).
  const labelLocked = entries.length > 0;
  const todayStr = new Date(nowMs).toDateString();
  const hasStaleEntries = entries.some((e) => new Date(e.atMs).toDateString() !== todayStr);
  // Stale-day block (loop10-2 m3, like I/O): charting into a
  // previous day's chart needs an explicit same-patient confirm
  // for today, keyed to the bound label + date.
  const staleKey = `${(boundLabel || patientLabel).trim()}|${todayStr}`;
  const staleBlocked = entries.length > 0 && hasStaleEntries && staleConfirmKey !== staleKey;

  const addEntry = () => {
    if (!loaded) { setEntryError("Chart is still loading from this device — wait a moment, then add the entry."); return; }
    if (staleBlocked) { setEntryError("This chart contains entries from a previous day — confirm it is the same patient (button above) or tap New patient before charting."); return; }
    // Patient binding is real only if label + weight are present BEFORE
    // the first entry — an unlabelled, weightless chart binds to nobody.
    if (!patientLabel.trim()) { setEntryError("Enter the patient label (bed / initials) first — the chart must be bound to one patient before any entry."); return; }
    if (!(alertWeightKg >= 0.3 && alertWeightKg <= 150)) { setEntryError("Enter a plausible patient weight (0.3–150 kg) first — mL/kg alerts are meaningless without it."); return; }
    const vol = strictNumber(volumeInput);
    if (!Number.isFinite(vol) || vol < 0.1 || vol > 5000) { setEntryError("Enter the incremental volume since the last entry (0.1–5000 mL — smaller entries cannot be charted reliably)."); return; }
    const minsAgoRaw = minutesAgoInput.trim() === "" ? 0 : strictNumber(minutesAgoInput);
    if (!Number.isFinite(minsAgoRaw) || minsAgoRaw < 0 || minsAgoRaw > 1440) { setEntryError("Minutes ago must be 0–1440."); return; }
    setEntryError("");
    const minsAgo = minsAgoRaw;
    const atMs = Date.now() - minsAgo * 60000;
    const entry: DrainEntry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      drain: drainSite,
      volume: vol,
      atMs,
      time: new Date(atMs).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    if (entries.length === 0) {
      setBoundLabel(patientLabel.trim());
      // Bind the chart to this patient + weight at the first entry.
      // Return-from-theatre time is NOT inferred from this entry — it
      // is marked explicitly with its own button below.
      setBoundWeight(weight);
    }
    setEntries((prev) => [...prev, entry]);
    setVolumeInput("");
    setMinutesAgoInput("");
    setNowMs(Date.now());
  };

  const newPatient = () => {
    if (!loadedRef.current) clearedBeforeLoadRef.current = true; // M4: clear wins over load
    setEntries([]);
    setPatientLabel("");
    setBoundLabel("");
    setBoundWeight("");
    // Weight must NOT carry over to the next binding (reaudit2-2 M2) —
    // the next patient's weight is entered fresh, never inherited.
    setWeight("");
    setVolumeInput("");
    setMinutesAgoInput("");
    setDrainSite(DRAIN_SITES[0]); // site/volume/minutes never inherit (m3)
    setStaleConfirmKey("");
    setEntryError("");
    setStartMs(0);
    setDiscardedEntries(0); // stale discarded warning must not follow to a fresh chart (m4)
  };

  const deleteEntry = (id: string) => {
    setEntries((prev) => {
      const next = prev.filter((e) => e.id !== id);
      if (next.length === 0 && prev.length > 0) {
        // Deleting the last entry unbinds EVERYTHING incl. label
        // text (M3): label A must never bind at weight B via the
        // synced ctx weight. Same rule as New patient / I/O.
        setBoundLabel("");
        setBoundWeight("");
        setPatientLabel("");
        setWeight("");
        setStartMs(0);
        setDrainSite(DRAIN_SITES[0]); // m3: next chart inherits nothing
        setVolumeInput("");
        setMinutesAgoInput("");
        setStaleConfirmKey("");
        setEntryError("");
      }
      return next;
    });
  };

  const clearAll = () => {
    newPatient();
  };

  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color={ACCENT} kicker="CHEST DRAINS">
        Chart drain losses by site — label drains by site (mediastinal, pleural…), never as 1, 2, 3. Alerts sum ALL drains over rolling 30/60-min windows (window endpoints inclusive — safe-direction boundary). Saved on this device, bound to one patient.
      </CScreenHead>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Patient (chart is bound to this patient)</CTitle>
        <CBody isDark={isDark} style={{ marginBottom: 4 }}>Patient label (bed / initials — no full name needed)</CBody>
        <TextInput
          style={{ color: p.tp, backgroundColor: p.inputBg, borderColor: p.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: Math.round(16 * ts), fontWeight: "600", opacity: labelLocked ? 0.6 : 1 }}
          value={patientLabel}
          onChangeText={setPatientLabel}
          editable={!labelLocked}
          placeholder="e.g. Bed 4"
          placeholderTextColor={p.tm}
          autoCapitalize="none"
        />
        {labelLocked ? (
          <CBody isDark={isDark} style={{ marginTop: 6 }}>
            Label locked to {boundLabel || patientLabel || "(no label)"} — entries exist, so this chart cannot be relabelled to another patient. Use “New patient” to start a new chart.
          </CBody>
        ) : null}
        {hasStaleEntries ? (
          <CBody isDark={isDark} style={{ marginTop: 6, color: "#DC2626" }}>
            ⚠ This chart contains entries from a previous day (dates shown on each entry). If this is not the same patient, tap “New patient — clear chart” before charting.
          </CBody>
        ) : null}
        {staleBlocked ? (
          <TouchableOpacity onPress={() => setStaleConfirmKey(staleKey)} activeOpacity={0.8} style={{ marginTop: 8, minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: "#D97706", alignItems: "center", justifyContent: "center", paddingHorizontal: 10 }}>
            <Text style={{ color: "#D97706", fontWeight: "800", fontSize: Math.round(13 * ts), textAlign: "center" }}>Same patient — continue this chart today</Text>
          </TouchableOpacity>
        ) : null}
        <CBody isDark={isDark} style={{ marginTop: 10, marginBottom: 4 }}>Patient weight (kg){labelLocked ? " — locked while entries exist (alerts use the bound weight)" : ""}</CBody>
        <CInput isDark={isDark} value={weight} onChange={setWeight} placeholder="e.g. 10" editable={!labelLocked} />
        {boundWeight !== "" && (
          <CBody isDark={isDark} style={{ marginTop: 8 }}>
            Chart bound to {boundLabel || patientLabel || "(no label)"} at {boundWeight} kg{startMs ? ` · return from theatre marked ${formatDateTime(startMs)}` : " · return from theatre not marked yet"}. Use “New patient” below before charting anyone else — entries never carry over silently.
          </CBody>
        )}
        {weightMismatch && (
          <CBody isDark={isDark} style={{ marginTop: 6, color: "#DC2626" }}>
            ⚠ Weight field ({weight === "" ? "cleared" : weight + " kg"}) does not match the bound {boundWeight} kg — alerts and mL/kg figures below still use the BOUND {boundWeight} kg and have NOT been recalculated. If the bound weight was wrong, tap New patient and re-chart; if this is a different patient, tap New patient.
          </CBody>
        )}
        {entries.length > 0 && boundWeight === "" && (
          <CBody isDark={isDark} style={{ marginTop: 6, color: "#DC2626" }}>
            ⚠ This chart has entries but no bound weight on record — alerts use the weight field above. Verify it is this patient&apos;s weight, or tap New patient and re-chart.
          </CBody>
        )}
        {discardedEntries > 0 && (
          <CBody isDark={isDark} style={{ marginTop: 6, color: "#DC2626" }}>
            ⚠ {discardedEntries} stored {discardedEntries === 1 ? "entry was" : "entries were"} discarded as invalid (volume outside 0.1–5000 mL or future/absurd date) and {discardedEntries === 1 ? "is" : "are"} NOT in the totals or alerts below. Check the chart against the drain bottles.
          </CBody>
        )}
        {windows.excludedEntries > 0 && (
          <CBody isDark={isDark} style={{ marginTop: 6, color: "#DC2626" }}>
            ⚠ {windows.excludedEntries} {windows.excludedEntries === 1 ? "entry is" : "entries are"} excluded from alerts/total as invalid (non-positive volume or future date). Check the chart against the drain bottles.
          </CBody>
        )}
        <TouchableOpacity onPress={newPatient} activeOpacity={0.8} style={{ marginTop: 10, minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: "#DC2626", alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: "#DC2626", fontWeight: "800", fontSize: Math.round(13 * ts) }}>New patient — clear chart</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setStartMs(Date.now())} activeOpacity={0.8} style={{ marginTop: 8, minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: ACCENT, alignItems: "center", justifyContent: "center", paddingHorizontal: 10 }}>
          <Text style={{ color: ACCENT, fontWeight: "800", fontSize: Math.round(13 * ts), textAlign: "center" }}>{startMs ? "Re-mark return from theatre = now" : "Mark return from theatre = now (starts first-hour window)"}</Text>
        </TouchableOpacity>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Add entry</CTitle>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          {DRAIN_SITES.map((site) => (
            <CChip
              key={site}
              isDark={isDark}
              label={site}
              color={ACCENT}
              selected={drainSite === site}
              onPress={() => setDrainSite(site)}
            />
          ))}
        </View>
        <CBody isDark={isDark} style={{ marginBottom: 4 }}>Volume SINCE LAST ENTRY (mL) — incremental, NOT the cumulative bottle total. Example: bottle read 50 mL then 100 mL total → enter 50, then 50.</CBody>
        <CInput isDark={isDark} value={volumeInput} onChange={setVolumeInput} placeholder="e.g. 25" />
        <CBody isDark={isDark} style={{ marginTop: 10, marginBottom: 4 }}>Minutes ago (0 = now — alerts use real timestamps)</CBody>
        <TextInput
          style={{
            color: p.tp,
            backgroundColor: p.inputBg,
            borderColor: p.border,
            borderWidth: 1,
            borderRadius: 10,
            paddingHorizontal: 12,
            paddingVertical: 10,
            fontSize: Math.round(16 * ts),
            fontWeight: "600",
          }}
          value={minutesAgoInput}
          onChangeText={setMinutesAgoInput}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={p.tm}
          autoCapitalize="none"
        />
        <TouchableOpacity
          onPress={addEntry}
          activeOpacity={0.8}
          style={{
            backgroundColor: ACCENT,
            borderRadius: 10,
            minHeight: 48,
            alignItems: "center",
            justifyContent: "center",
            marginTop: 12,
            paddingHorizontal: 14,
          }}
        >
          <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Add entry</Text>
        </TouchableOpacity>
        {entryError ? (
          <Text style={{ color: "#DC2626", fontWeight: "700", fontSize: Math.round(12.5 * ts), marginTop: 8 }}>{entryError}</Text>
        ) : null}
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Entries</CTitle>
        {entries.length === 0 ? (
          <CBody isDark={isDark}>No entries yet.</CBody>
        ) : (
          <View style={{ gap: 8 }}>
            {entries.map((entry) => (
              <View
                key={entry.id}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  paddingVertical: 6,
                  borderBottomWidth: 1,
                  borderBottomColor: p.border,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: p.tp }}>
                    {entry.drain}
                    {" · " + formatDateTime(entry.atMs)}
                  </Text>
                  <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginTop: 2 }}>
                    {entry.volume} mL
                    {alertWeightKg > 0 ? " · " + formatMlPerKg(entry.volume, alertWeightKg) : ""}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => deleteEntry(entry.id)}
                  activeOpacity={0.75}
                  accessibilityLabel={"Delete " + entry.drain + " entry"}
                  style={{ minWidth: 40, minHeight: 40, alignItems: "center", justifyContent: "center" }}
                >
                  <Feather name="trash-2" size={18} color="#DC2626" />
                </TouchableOpacity>
              </View>
            ))}
            <View style={{ paddingTop: 4 }}>
              <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: p.tp }}>
                Total: {totalMl} mL
                {alertWeightKg > 0 ? " · " + formatMlPerKg(totalMl, alertWeightKg) : ""}
              </Text>
            </View>
            <TouchableOpacity onPress={clearAll} activeOpacity={0.75} style={{ minHeight: 40, justifyContent: "center" }}>
              <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: "#DC2626" }}>Clear all</Text>
            </TouchableOpacity>
          </View>
        )}
      </CCard>

      {alertWeightKg > 0 && entries.length > 0 ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark}>Rolling loss rate (all drains summed)</CTitle>
          <CBody isDark={isDark}>
            Last 30 min: {windows.sum30MlPerKg.toFixed(1)} mL/kg · Last 60 min: {windows.sum60MlPerKg.toFixed(1)} mL/kg
            {` · Worst 30-min window in chart: ${windows.worst30MlPerKg.toFixed(1)} mL/kg (ended ${formatDateTime(windows.worst30EndMs)}) · Worst 60-min window: ${windows.worst60MlPerKg.toFixed(1)} mL/kg (ended ${formatDateTime(windows.worst60EndMs)}) — alerts use the worst window anywhere in the chart, including late-charted losses.`}
            {startMs ? ` · First hour from marked return: ${firstHourMlPerKg.toFixed(1)} mL/kg` : " · First-hour figure needs the return-from-theatre mark above"}
          </CBody>
        </CCard>
      ) : null}

      {alertWeightKg > 0 && windows.level === "red" ? (
        <CBox
          isDark={isDark}
          color="#DC2626"
          title="Call the surgeon"
          text={`Worst 60-min loss in this chart ${windows.worst60MlPerKg.toFixed(1)} mL/kg across all drains (≥10), window ended ${formatDateTime(windows.worst60EndMs)}${nowMs - windows.worst60EndMs > 60 * 60000 ? " — this window is NOT in the last hour (late-charted or earlier loss): confirm the surgeon was informed at the time" : ""} — folder guideline: 10 mL/kg/hour in the first hour is the absolute indication to call the surgeon. A small later entry does not clear this alert.`}
        />
      ) : null}

      {alertWeightKg > 0 && windows.level === "amber" ? (
        <CBox
          isDark={isDark}
          color="#D97706"
          title="Surgical review"
          text={`Worst 30-min loss in this chart ${windows.worst30MlPerKg.toFixed(1)} mL/kg across all drains (≥5), window ended ${formatDateTime(windows.worst30EndMs)}${nowMs - windows.worst30EndMs > 30 * 60000 ? " — this window is NOT in the last 30 min (late-charted or earlier loss): confirm surgical review happened" : ""} — folder guideline: 5 mL/kg at 30 minutes post-op should get a surgical review. Do not wait for the clotting profile.`}
        />
      ) : null}

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Drain-loss thresholds (folder guideline — undated, unverified against HL/Nelson)</CTitle>
        <CBullets
          isDark={isDark}
          items={[
            "Call the surgeon: drain loss of 10 mL/kg/hour in the first hour (tracker: any rolling 60-min sum ≥10 mL/kg, all drains).",
            "Surgical review: 5 mL/kg loss at 30 minutes post-op (tracker: any rolling 30-min sum ≥5 mL/kg). Do not wait for the clotting profile — if concerned, speak to the intensive care consultant.",
            "Keep a close eye on drain losses every hour and on overall fluid balance.",
            "If replacing losses mL-for-mL, check the child's haemoglobin (even on a gas) at least every 6 hours to avoid haemodilution.",
          ]}
        />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Drain care</CTitle>
        <CBullets
          isDark={isDark}
          items={[
            "Drains on low-grade suction < 5 kPa, positioned on the floor in stands, water level at zero or above, marked at the current fluid level on return.",
            "Label each drain by site (pleural left/right, mediastinal, pericardial) — never 1, 2, 3.",
            "In the first 4–6 hours check and manually manipulate drains every 10–15 minutes or they will block.",
            "Clear by gently tapping with a metal drain clamp or gentle milking.",
            "Violent stripping with roller clamps ONLY if the drain is blocked with impending tamponade (stripping generates high negative pressures — pain and more bleeding).",
            "Note any air leak.",
            "Keep drains unkinked and positioned to promote drainage.",
          ]}
        />
      </CCard>

      <CBox
        isDark={isDark}
        color="#DC2626"
        title="Cardiac tamponade — signs"
        items={[
          "Rising filling pressures (CVP, LAP).",
          "Tachycardia.",
          "Then hypotension and loss of cardiac output.",
          "Typically after drains that were draining suddenly stop (blocked).",
          "Confirm with echocardiogram if suspected (not if output already lost).",
          "Treatment is to re-open the chest and ensure drain patency.",
        ]}
      />

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Drain removal analgesia (local guideline)</CTitle>
        <CBody isDark={isDark} style={{ marginBottom: 8 }}>Topical — consider for intubated and extubated children.</CBody>
        <CBullets
          isDark={isDark}
          items={[
            "LAT solution (lidocaine 4%, adrenaline 0.1%, tetracaine 0.5%): 1–3 years max 2 mL; over 3 years max 3 mL. Apply 30 minutes before the procedure by dropping from a syringe onto the site, secure with an easy-to-remove dressing, remains effective 15 minutes after removal — test the area by touch before the procedure.",
            "EMLA cream (under 1 year): apply a large blob to the site(s) under an occlusive dressing 2 hours before the procedure; remains effective for up to 15 minutes. Dose (per EMLA 5% SmPC / product monograph — the folder's own dose line contains a mg/g unit error): neonates 0–3 months (term, at least 37 weeks) or under 5 kg: up to 1 g on max 10 cm² for 1 hour, one application only in 24 hrs; infants 3–12 months and over 5 kg: up to 2 g on max 20 cm² for 1 hour (max 4 hrs). Do not use in infants up to 12 months who are receiving methaemoglobin-inducing agents.",
          ]}
        />
        <CTitle isDark={isDark} color={ACCENT}>Intubated patients</CTitle>
        <CBullets
          isDark={isDark}
          items={[
            "No fasting needed — aspirate the NG/gastrostomy tube.",
            "Morphine bolus 20–100 micrograms/kg ± midazolam bolus 50–100 micrograms/kg.",
            "OR fentanyl bolus 1–3 micrograms/kg ± midazolam 50–100 micrograms/kg.",
            "Ensure adequate monitoring and ventilator support — the bolus may cause apnoea.",
          ]}
        />
        <CTitle isDark={isDark} color={ACCENT}>Extubated patients — fasting</CTitle>
        <CBullets
          isDark={isDark}
          items={[
            "Fast 6 hours after food, 4 hours after milk, 2 hours after clear fluids (no fizzy drinks or fresh fruit juice) before drug administration.",
            "Sucrose for babies up to 3 months: 1 mL of 24% sucrose orally via syringe 2 minutes before the procedure.",
            "Under 2 years: ketamine IV 0.5–2.0 mg/kg, or a bolus of NCA fentanyl, or a bolus of NCA morphine.",
            "Over 2 years: propofol IV 1.0–2.0 mg/kg (airway provision necessary) or ketamine 0.5–2.0 mg/kg.",
            "Sevoflurane — anaesthetist or ICU trainee/consultant only.",
            "Entonox (50% nitrous oxide / 50% oxygen) for children over 6 years — trained personnel only.",
          ]}
        />
        <CTitle isDark={isDark} color={ACCENT}>Equipment</CTitle>
        <CBullets
          isDark={isDark}
          items={[
            "Pre-bagged drain removal equipment if available.",
            "Trolley + adequate lighting + adjustable cot at the bedside.",
            "Sharps container, plastic apron, non-sterile gloves.",
            "Adhesive remover pads, protective inco pad, dressing pack, suture removal pack, sterile scissors, gauze swabs (± jelonet), 2 × 0.9% saline ampoules, steri-strips, Opsite post-op dressing.",
            "Clinical waste bags + crystals for drain fluid (sluice).",
            "If an anaesthetic agent is used, arrange timing with the anaesthetist.",
          ]}
        />
      </CCard>

      <CRef isDark={isDark}>
        Ref: ICU Cardiac Information Folder (undated — thresholds folder-derived, not in Harriet Lane 24e) — General post-op guidelines (chest drain management); Analgesia for Chest Drain Removal in ICU (local guideline). EMLA cream dosing per EMLA 5% SmPC / product monograph (folder dose line corrected).
      </CRef>
    </View>
  );
}
