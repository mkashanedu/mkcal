/**
 * ECG — guided check.
 *
 * Structures the CLINICIAN'S OWN reading of a tracing: paper speed, rate by
 * the standard 300-method, regularity, P-before-QRS, QRS width and the QT
 * eyeball rule. It performs NO automated rhythm detection and gives NO
 * diagnosis — the summary is a tidy record of what the user observed, and
 * says so on screen.
 */
import React, { useEffect, useRef, useState } from "react";
import { Image, Platform, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { CBox, CCard, CChip, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { lt } from "@/lib/labI18n";
import { LabLang } from "@/lib/labStore";

const ECG_ACCENT = "#B45309";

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
    reader.onerror = () => onError?.();
    reader.readAsDataURL(file);
  };
  if (input.addEventListener) input.addEventListener("cancel", () => onCancel?.());
  input.click();
  return true;
}

interface EcgItem {
  id: string;
  label: string;
  help?: string;
  options: string[];
}

const ECG_ITEMS: EcgItem[] = [
  { id: "regularity", label: "Rhythm regularity", help: "Compare successive R–R intervals across the strip.", options: ["Regular", "Irregular", "Regularly irregular", "Cannot tell"] },
  { id: "pwave", label: "P wave before every QRS?", options: ["Yes — every QRS", "No — some/absent P waves", "Cannot tell"] },
  { id: "qrs", label: "QRS width", help: "Adult eyeball rule: narrow = <3 small squares (<120 ms). Paediatric QRS norms are age-based and narrower in infants/children (HL Ch.7 ECG standards) — a QRS that is \"narrow\" by adult rules can still be wide for age. Wide for age — think bundle branch block or ventricular origin.", options: ["Narrow for age", "Wide for age", "Cannot tell"] },
  { id: "qt", label: "QT — eyeball rule", help: "A normal QT is less than half the preceding R–R interval at normal heart rates. This is an eyeball aid only — no QTc is calculated here, and paediatric QT norms are age/rate-based; measure QTc properly if prolongation is suspected.", options: ["QT < half of R–R", "QT > half of R–R", "Cannot tell"] },
  { id: "st", label: "ST segment / T waves (your observation)", options: ["Nothing abnormal seen", "ST elevation seen", "ST depression seen", "Peaked / abnormal T waves", "Cannot assess"] },
];

export interface EcgDraft {
  photo: string | null; gridOn: boolean; speed: string;
  largeSquares: number | null; manualRate: string;
  answers: Record<string, string>; note: string; done: boolean;
}

export function EcgHelper({ isDark, lang, onBack, draft, onDraftChange }: {
  isDark: boolean; lang: LabLang; onBack: () => void;
  draft?: EcgDraft | null;
  onDraftChange?: (d: EcgDraft) => void;
}) {
  const ts = useTs();
  const p = palette(isDark);
  const [photo, setPhoto] = useState<string | null>(draft?.photo ?? null);
  const [photoMsg, setPhotoMsg] = useState<string | null>(null);
  const [gridOn, setGridOn] = useState(draft?.gridOn ?? false);
  const [speed, setSpeed] = useState<string>(draft?.speed ?? "");
  const [largeSquares, setLargeSquares] = useState<number | null>(draft?.largeSquares ?? null);
  const [manualRate, setManualRate] = useState(draft?.manualRate ?? "");
  const [answers, setAnswers] = useState<Record<string, string>>(draft?.answers ?? {});
  const [note, setNote] = useState(draft?.note ?? "");
  const [done, setDone] = useState(draft?.done ?? false);
  const pickBusyRef = useRef(false);
  const pickGenRef = useRef(0);
  useEffect(() => {
    onDraftChange?.({ photo, gridOn, speed, largeSquares, manualRate, answers, note, done });
  }, [photo, gridOn, speed, largeSquares, manualRate, answers, note, done, onDraftChange]);
  useEffect(() => () => { pickGenRef.current += 1; pickBusyRef.current = false; }, []);

  // 300-method: at 25 mm/s one large square = 0.2 s → rate = 300 ÷ squares.
  // At 50 mm/s one large square = 0.1 s → rate = 600 ÷ squares.
  const countedRate =
    largeSquares && speed === "25 mm/s"
      ? Math.round(300 / largeSquares)
      : largeSquares && speed === "50 mm/s"
        ? Math.round(600 / largeSquares)
        : null;
  const manualRateNum = /^\d+(\.\d+)?$/.test(manualRate.trim()) ? Number(manualRate.trim()) : NaN;
  // loop9 m6: manual rate is bounded; 0 / 99999 never enter summary.
  const manualRateValid = !Number.isNaN(manualRateNum) && manualRateNum >= 10 && manualRateNum <= 300;
  const manualRateError = manualRate.trim() !== "" && !manualRateValid;
  const shownRate = manualRateValid ? Math.round(manualRateNum) : countedRate;

  const summaryRows: { label: string; value: string }[] = [];
  if (speed) summaryRows.push({ label: "Paper speed", value: speed });
  if (shownRate !== null)
    summaryRows.push({
      label: "Heart rate",
      // Both rates named when both exist — neither silently wins.
      value: manualRateValid && countedRate !== null
        ? `${Math.round(manualRateNum)} bpm (entered manually; counted ${countedRate} bpm from ${largeSquares} large squares — check which is right)`
        : `${shownRate} bpm${countedRate !== null ? ` (counted: ${largeSquares} large squares between R–R)` : " (entered manually)"}`,
    });
  for (const it of ECG_ITEMS) if (answers[it.id]) summaryRows.push({ label: it.label, value: answers[it.id] });
  if (note.trim()) summaryRows.push({ label: "Your note", value: note.trim() });

  const inputStyle = {
    color: p.tp, backgroundColor: p.inputBg, borderColor: p.border, borderWidth: 1, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 11, fontSize: Math.round(15 * ts), fontWeight: "600" as const,
  };

  return (
    <View style={{ gap: 12 }}>
      <TouchableOpacity onPress={onBack} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Feather name="arrow-left" size={16} color={ECG_ACCENT} />
        <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: ECG_ACCENT }}>{lt(lang, "allPanels")}</Text>
      </TouchableOpacity>

      <CBox isDark={isDark} color="#DC2626" title={lt(lang, "ecgDisclaimerTitle")} text={lt(lang, "ecgDisclaimer")} />

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>1 · {lt(lang, "attachPhoto")}</CTitle>
        <TouchableOpacity
          onPress={() => {
              if (pickBusyRef.current) return; // one picker in flight
              pickBusyRef.current = true;
              const gen = ++pickGenRef.current;
              const settle = () => { if (gen === pickGenRef.current) pickBusyRef.current = false; };
              const ok = pickImageFile(
                (d) => { settle(); if (gen === pickGenRef.current) setPhoto(d); },
                () => { settle(); setPhotoMsg("That photo could not be read — nothing was attached. Pick it again, or use the guided check without a photo."); },
                settle,
              );
              if (!ok) { settle(); setPhotoMsg("Photo attach runs in the web version of the app — the guided check works without it."); }
          }}
          activeOpacity={0.8}
          style={{ backgroundColor: ECG_ACCENT, borderRadius: 12, padding: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}
        >
          <Feather name="camera" size={18} color="#FFF" />
          <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: "#FFF" }}>{lt(lang, "attachPhoto")}</Text>
        </TouchableOpacity>
        {photoMsg ? <Text style={{ fontSize: Math.round(12 * ts), color: "#D97706", marginTop: 8 }}>{photoMsg}</Text> : null}
        {photo ? (
          <View style={{ marginTop: 12 }}>
            <View style={{ position: "relative", borderRadius: 12, overflow: "hidden" }}>
              <Image source={{ uri: photo }} style={{ width: "100%", height: 300 }} resizeMode="contain" />
              {gridOn ? (
                <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
                  {Array.from({ length: 9 }).map((_, i) => (
                    <View key={`v${i}`} style={{ position: "absolute", top: 0, bottom: 0, left: `${(i + 1) * 10}%`, width: 1, backgroundColor: "rgba(220,38,38,0.45)" }} />
                  ))}
                  {Array.from({ length: 9 }).map((_, i) => (
                    <View key={`h${i}`} style={{ position: "absolute", left: 0, right: 0, top: `${(i + 1) * 10}%`, height: 1, backgroundColor: "rgba(220,38,38,0.45)" }} />
                  ))}
                </View>
              ) : null}
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 }}>
              <CChip isDark={isDark} label={lt(lang, "gridOverlay")} color={ECG_ACCENT} selected={gridOn} onPress={() => setGridOn((v) => !v)} />
            </View>
          </View>
        ) : null}
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>2 · Rate — count it yourself</CTitle>
        <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp, marginBottom: 6 }}>Paper speed</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
          {["25 mm/s", "50 mm/s", "Not sure"].map((s) => (
            <CChip key={s} isDark={isDark} label={s} color={ECG_ACCENT} selected={speed === s} onPress={() => { setSpeed(s); setDone(false); }} />
          ))}
        </View>
        <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp, marginBottom: 6 }}>
          Large squares between two R waves (300-method)
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <CChip key={n} isDark={isDark} label={String(n)} color={ECG_ACCENT} selected={largeSquares === n} onPress={() => { setLargeSquares(n); setDone(false); }} />
          ))}
        </View>
        {countedRate !== null ? (
          <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: ECG_ACCENT, marginBottom: 10 }}>
            Rate = {speed === "50 mm/s" ? 600 : 300} ÷ {largeSquares} = {countedRate} bpm
          </Text>
        ) : speed === "Not sure" && largeSquares ? (
          <Text style={{ fontSize: Math.round(12 * ts), color: "#D97706", marginBottom: 10 }}>
            Rate counting needs the paper speed — check the printout, or type the rate from the monitor below.
          </Text>
        ) : null}
        <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp, marginBottom: 6 }}>…or type the rate (bpm)</Text>
        <TextInput style={inputStyle} value={manualRate} onChangeText={(v) => { setManualRate(v); setDone(false); }} keyboardType="decimal-pad" placeholder="e.g. 120" placeholderTextColor={p.tm} />
        {manualRateError ? (
          <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "700", color: "#DC2626", marginTop: 6 }}>
            Rate must be between 10 and 300 bpm — “{manualRate.trim()}” was NOT used in the summary.
          </Text>
        ) : null}
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>3 · Rhythm checks — what YOU see</CTitle>
        <View style={{ gap: 14 }}>
          {ECG_ITEMS.map((it) => (
            <View key={it.id} style={{ gap: 6 }}>
              <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "700", color: p.tp }}>{it.label}</Text>
              {it.help ? <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, lineHeight: Math.round(16 * ts) }}>{it.help}</Text> : null}
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {it.options.map((o) => (
                  <CChip key={o} isDark={isDark} label={o} color={ECG_ACCENT} selected={answers[it.id] === o} onPress={() => { setAnswers((prev) => ({ ...prev, [it.id]: o })); setDone(false); }} />
                ))}
              </View>
            </View>
          ))}
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "700", color: p.tp }}>Anything else you observed (optional)</Text>
            <TextInput
              style={inputStyle}
              value={note}
              onChangeText={(v) => { setNote(v); setDone(false); }}
              placeholder="e.g. occasional ectopics, tall T waves…"
              placeholderTextColor={p.tm}
            />
          </View>
        </View>
        <TouchableOpacity
          onPress={() => setDone(true)}
          disabled={summaryRows.length === 0}
          activeOpacity={0.8}
          style={{ backgroundColor: summaryRows.length === 0 ? p.chipBg : ECG_ACCENT, borderRadius: 12, padding: 14, alignItems: "center", marginTop: 14 }}
        >
          <Text style={{ fontSize: Math.round(14.5 * ts), fontWeight: "800", color: summaryRows.length === 0 ? p.tm : "#FFF" }}>
            {lt(lang, "buildSummary")}
          </Text>
        </TouchableOpacity>
      </CCard>

      {done && summaryRows.length > 0 ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark}>{lt(lang, "observedSummary")}</CTitle>
          {summaryRows.map((r) => (
            <View key={r.label} style={{ flexDirection: "row", justifyContent: "space-between", gap: 10, paddingVertical: 4 }}>
              <Text style={{ flex: 1, fontSize: Math.round(13 * ts), color: p.tm }}>{r.label}</Text>
              <Text style={{ flex: 1.4, fontSize: Math.round(13 * ts), fontWeight: "700", color: p.tp, textAlign: "right" }}>{r.value}</Text>
            </View>
          ))}
          <View style={{ marginTop: 10 }}>
            <CRef isDark={isDark}>
              This summary records YOUR observations only — it is not an ECG diagnosis. Final interpretation:
              treating clinician. Rate by the 300-method (standard ECG teaching, 25 mm/s) / 600-method at 50 mm/s.
            </CRef>
          </View>
        </CCard>
      ) : null}
    </View>
  );
}
