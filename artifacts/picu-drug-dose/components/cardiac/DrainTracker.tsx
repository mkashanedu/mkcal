/**
 * DrainTracker — interactive chest-drain charting plus the folder's
 * drain-loss thresholds, drain care, tamponade signs and drain-removal
 * analgesia guideline.
 *
 * DECLARATION ORDER: module constants first, helpers next, the exported
 * component last. Do not move the component above anything it references
 * (a past TDZ bug crashed this app).
 */
import React, { useEffect, useState } from "react";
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
import { useWeight } from "@/context/WeightContext";

export interface DrainEntry {
  id: string;
  drain: string;
  volume: number;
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

const DRAIN_STORAGE_KEY = "picu_drain_chart_v1";

const ACCENT = "#0369A1";

function parseWeightKg(raw: string): number {
  const n = parseFloat(raw);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function mlPerKg(volumeMl: number, weightKg: number): number {
  if (!(weightKg > 0)) return 0;
  return volumeMl / weightKg;
}

function formatMlPerKg(volumeMl: number, weightKg: number): string {
  return mlPerKg(volumeMl, weightKg).toFixed(1) + " mL/kg";
}

export function DrainTracker({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const { weight: ctxWeight } = useWeight();

  const [weight, setWeight] = useState<string>(ctxWeight > 0 ? ctxWeight.toString() : "");
  const [entries, setEntries] = useState<DrainEntry[]>([]);
  const [drainSite, setDrainSite] = useState<string>(DRAIN_SITES[0]);
  const [volumeInput, setVolumeInput] = useState<string>("");
  const [timeInput, setTimeInput] = useState<string>("");
  const [loaded, setLoaded] = useState<boolean>(false);

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(DRAIN_STORAGE_KEY)
      .then((val) => {
        if (!alive) return;
        if (val) {
          try {
            const parsed = JSON.parse(val);
            if (parsed && Array.isArray(parsed.entries)) setEntries(parsed.entries);
          } catch {}
        }
        setLoaded(true);
      })
      .catch(() => {
        if (alive) setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(DRAIN_STORAGE_KEY, JSON.stringify({ entries })).catch(() => {});
  }, [entries, loaded]);

  const weightKg = parseWeightKg(weight);
  const totalMl = entries.reduce((sum, e) => sum + (Number.isFinite(e.volume) ? e.volume : 0), 0);
  const latest = entries.length > 0 ? entries[entries.length - 1] : null;
  const latestMlPerKg = latest ? mlPerKg(latest.volume, weightKg) : 0;

  const addEntry = () => {
    const vol = parseFloat(volumeInput);
    if (!Number.isFinite(vol) || vol <= 0) return;
    const entry: DrainEntry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      drain: drainSite,
      volume: vol,
      time: timeInput.trim(),
    };
    setEntries((prev) => [...prev, entry]);
    setVolumeInput("");
    setTimeInput("");
  };

  const deleteEntry = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const clearAll = () => {
    setEntries([]);
  };

  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color={ACCENT} kicker="CHEST DRAINS">
        Chart drain losses by site — label drains by site (mediastinal, pleural…), never as 1, 2, 3. Saved on this device.
      </CScreenHead>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Patient weight (kg)</CTitle>
        <CInput isDark={isDark} value={weight} onChange={setWeight} placeholder="e.g. 10" />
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
        <CBody isDark={isDark} style={{ marginBottom: 4 }}>Volume (mL)</CBody>
        <CInput isDark={isDark} value={volumeInput} onChange={setVolumeInput} placeholder="e.g. 25" />
        <CBody isDark={isDark} style={{ marginTop: 10, marginBottom: 4 }}>Time</CBody>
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
          value={timeInput}
          onChangeText={setTimeInput}
          keyboardType="numbers-and-punctuation"
          placeholder="e.g. 14:30"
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
                    {entry.time ? " · " + entry.time : ""}
                  </Text>
                  <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginTop: 2 }}>
                    {entry.volume} mL
                    {weightKg > 0 ? " · " + formatMlPerKg(entry.volume, weightKg) : ""}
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
                {weightKg > 0 ? " · " + formatMlPerKg(totalMl, weightKg) : ""}
              </Text>
            </View>
            <TouchableOpacity onPress={clearAll} activeOpacity={0.75} style={{ minHeight: 40, justifyContent: "center" }}>
              <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: "#DC2626" }}>Clear all</Text>
            </TouchableOpacity>
          </View>
        )}
      </CCard>

      {weightKg > 0 && latest && latestMlPerKg >= 10 ? (
        <CBox
          isDark={isDark}
          color="#DC2626"
          title="Call the surgeon"
          text="Latest reading ≥ 10 mL/kg — guideline: a loss of 10 mL/kg/hour in the first hour is the absolute indication to call the surgeon."
        />
      ) : null}

      {weightKg > 0 && latest && latestMlPerKg >= 5 && latestMlPerKg < 10 ? (
        <CBox
          isDark={isDark}
          color="#D97706"
          title="Surgical review"
          text="Latest reading ≥ 5 mL/kg — guideline: at 30 minutes post-op, a loss of 5 mL/kg should get a surgical review."
        />
      ) : null}

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Drain-loss thresholds (guideline)</CTitle>
        <CBullets
          isDark={isDark}
          items={[
            "Call the surgeon: drain loss of 10 mL/kg/hour in the first hour.",
            "Surgical review: 5 mL/kg loss at 30 minutes post-op (do not wait for the clotting profile — if concerned, speak to the intensive care consultant).",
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
        Ref: ICU Cardiac Information Folder — General post-op guidelines (chest drain management); Analgesia for Chest Drain Removal in ICU (local guideline). EMLA cream dosing per EMLA 5% SmPC / product monograph (folder dose line corrected).
      </CRef>
    </View>
  );
}
