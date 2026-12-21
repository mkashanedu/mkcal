import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Colors from "@/constants/colors";
import { DRUGS, calculateDose } from "@/constants/drugs";
import { useTheme } from "@/context/ThemeContext";
import { usePreferences } from "@/context/PreferencesContext";
import { useFavorites } from "@/context/FavoritesContext";
import { useWeight, usePatientChangeReset } from "@/context/WeightContext";
import { SamePatientCorrection } from "@/components/SamePatientCorrection";
import { useDrawer } from "@/context/DrawerContext";
import { ProfessionalFooter } from "@/components/ProfessionalFooter";
import { StarButton } from "@/components/StarButton";
import { cappedBolusMl, cappedDextroseMl, isPlausibleAgeYears, isPlausibleWeightKg, roundSmallDose, strictNumber } from "@/lib/plausibility";
import { recomputeEpiDeadline } from "@/lib/epiTimer";

// ── CPR / Code Blue Timers ───────────────────────────────────────────────────────────────
const CPR_CYCLE_SECS = 120;

function useCPRTimers(epiIntervalSec: number) {
  const [running, setRunning] = useState(false);
  const [cprSecs, setCprSecs] = useState(CPR_CYCLE_SECS);
  const [cprCycle, setCprCycle] = useState(0);
  const [switchAlert, setSwitchAlert] = useState(false);
  const [epiSecs, setEpiSecs] = useState(epiIntervalSec);
  const [epiDue, setEpiDue] = useState(false);
  const [epiCount, setEpiCount] = useState(0);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const switchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const epiIntervalRef = useRef(epiIntervalSec);
  epiIntervalRef.current = epiIntervalSec;
  // Wall-clock deadlines (loop11-2 m4): remaining time is derived
  // from Date.now() against a deadline, never decremented per tick —
  // background throttling / screen lock no longer makes code elapsed
  // and epi-due run late; on return the timers catch up whole
  // missed cycles/intervals at once.
  const cprDeadlineRef = useRef(0);
  const epiDeadlineRef = useRef(0);
  // Anchor = code start / last epi GIVEN (loop12-2 m4): interval
  // changes recompute the deadline from here.
  const epiAnchorRef = useRef(0);
  const runningRef = useRef(false);

  const start = useCallback(() => {
    const now = Date.now();
    cprDeadlineRef.current = now + CPR_CYCLE_SECS * 1000;
    epiAnchorRef.current = now;
    epiDeadlineRef.current = now + epiIntervalRef.current * 1000;
    setCprSecs(CPR_CYCLE_SECS);
    setEpiSecs(epiIntervalRef.current);
    setCprCycle(0);
    setEpiCount(0);
    setSwitchAlert(false);
    setEpiDue(false);
    runningRef.current = true;
    setRunning(true);
  }, []);

  const stop = useCallback(() => {
    runningRef.current = false;
    setRunning(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (switchTimeoutRef.current) clearTimeout(switchTimeoutRef.current);
    setSwitchAlert(false);
    setEpiDue(false);
  }, []);

  // Full reset (loop10-2 m4): identity change clears cycle/epi
  // counts and timers too — nothing of the last code displays for
  // the next patient until START.
  const reset = useCallback(() => {
    stop();
    cprDeadlineRef.current = 0;
    epiDeadlineRef.current = 0;
    epiAnchorRef.current = 0;
    setCprSecs(CPR_CYCLE_SECS);
    setCprCycle(0);
    setEpiSecs(epiIntervalRef.current);
    setEpiCount(0);
  }, [stop]);

  const acknowledgeEpi = useCallback(() => setEpiDue(false), []);

  const markEpiGiven = useCallback(() => {
    epiAnchorRef.current = Date.now();
    epiDeadlineRef.current = epiAnchorRef.current + epiIntervalRef.current * 1000;
    setEpiSecs(epiIntervalRef.current);
    setEpiDue(false);
    setEpiCount((c) => c + 1);
  }, []);

  // Interval change mid-code (m4): recompute from anchor — switch
  // q5->q3 after 200 s and epi is due now, not at the old 300 s.
  const prevEpiIntervalRef = useRef(epiIntervalSec);
  useEffect(() => {
    if (prevEpiIntervalRef.current === epiIntervalSec) return;
    prevEpiIntervalRef.current = epiIntervalSec;
    if (!runningRef.current || epiAnchorRef.current <= 0) {
      setEpiSecs(epiIntervalSec);
      return;
    }
    const now = Date.now();
    const { deadlineMs, due } = recomputeEpiDeadline(epiAnchorRef.current, epiIntervalSec, now);
    epiDeadlineRef.current = deadlineMs;
    setEpiDue(due);
    setEpiSecs(Math.max(0, Math.ceil((deadlineMs - now) / 1000)));
  }, [epiIntervalSec]);

  useEffect(() => {
    if (!running) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    const tick = () => {
      const now = Date.now();
      if (cprDeadlineRef.current > 0 && now >= cprDeadlineRef.current) {
        // Catch up every whole missed cycle (screen lock/background).
        const missed = Math.floor((now - cprDeadlineRef.current) / (CPR_CYCLE_SECS * 1000)) + 1;
        cprDeadlineRef.current += missed * CPR_CYCLE_SECS * 1000;
        setCprCycle((c) => c + missed);
        setSwitchAlert(true);
        if (switchTimeoutRef.current) clearTimeout(switchTimeoutRef.current);
        switchTimeoutRef.current = setTimeout(() => setSwitchAlert(false), 4000);
      }
      if (epiDeadlineRef.current > 0 && now >= epiDeadlineRef.current) {
        const missed = Math.floor((now - epiDeadlineRef.current) / (epiIntervalRef.current * 1000)) + 1;
        epiDeadlineRef.current += missed * epiIntervalRef.current * 1000;
        setEpiDue(true); // due only — count increments when GIVEN (m3)
      }
      setCprSecs(Math.max(0, Math.ceil((cprDeadlineRef.current - now) / 1000)));
      setEpiSecs(Math.max(0, Math.ceil((epiDeadlineRef.current - now) / 1000)));
    };
    tick();
    intervalRef.current = setInterval(tick, 250);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running]);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (switchTimeoutRef.current) clearTimeout(switchTimeoutRef.current);
    };
  }, []);

  return { running, cprSecs, cprCycle, switchAlert, epiSecs, epiDue, epiCount, start, stop, reset, acknowledgeEpi, markEpiGiven };
}

function fmtTime(s: number) {
  const m = Math.floor(s / 60);
  const ss = s % 60;
  return `${m}:${ss.toString().padStart(2, "0")}`;
}

// ── ET Tube, Airway, Defibrillation (Harriet Lane 24e Ch.1 · PALS 2025) ─────
// HL: age formula is for 2-10 years ONLY (cuffed age/4+3.5, uncuffed
// age/4+4, depth = size x 3); a length-based estimator is preferred.
// Sizes exist in 0.5 mm steps — always round, keep +/-0.5 mm ready.
// Outside 2-10 yr, or with no age entered, NO size is invented.
const roundHalf = (n: number) => Math.round(n * 2) / 2;
function calcETTube(ageYears: number, ageKnown: boolean) {
  if (!ageKnown) {
    return { uncuffed: "—", cuffed: "—", cuffedNum: null as number | null, depth: "—", note: "Age not entered — ETT formula applies at 2–10 yr (HL24e); infants sized by weight/length tape" };
  }
  if (ageYears < 2) {
    return { uncuffed: "by wt/length", cuffed: "by wt/length", cuffedNum: null as number | null, depth: "wt(kg)+6 cm*", note: "Under 2 yr: size by weight/length tape (HL24e), keep ±0.5 mm ready. *Neonatal depth rule" };
  }
  if (ageYears > 10) {
    return { uncuffed: "by length", cuffed: "by length", cuffedNum: null as number | null, depth: "size × 3", note: "Over 10 yr: age formula ends (HL24e 2–10 yr) — size by length/weight, depth = size × 3 cm" };
  }
  const cuffedNum = roundHalf(ageYears / 4 + 3.5);
  const uncuffedNum = roundHalf(ageYears / 4 + 4);
  return {
    uncuffed: uncuffedNum.toFixed(1),
    cuffed: cuffedNum.toFixed(1),
    cuffedNum: cuffedNum as number | null,
    depth: `${(cuffedNum * 3).toFixed(1)} cm`,
    note: "Formula 2–10 yr (HL24e), rounded to 0.5 mm — keep ±0.5 mm ready; depth = cuffed size × 3",
  };
}

function calcSuctionCatheter(ettubeSize: number | null) {
  // Suction catheter ~1.5 x ETT internal diameter (Fr), i.e. <= half the
  // lumen — 2x oversizes (9 Fr for a 4.5 tube).
  if (ettubeSize === null) return "—";
  return `${Math.round(ettubeSize * 1.5)}`;
}

// Defibrillation: 1st = 2 J/kg, subsequent = 4 J/kg, max = 10 J/kg,
// capped at the HL24e Ch.1 adult maximum of 200 J (the previous
// higher cap was a monophasic/adult-device figure contradicting the
// governing source; at 70 kg it prescribed a 280 J second shock).
// Synchronised cardioversion is 0.5–1 J/kg, then 2 J/kg, capped at the
// same 200 J adult maximum (reaudit2-2 M4: uncapped, 150 kg gave a
// 300 J sync shock above the adult max this screen itself cites).
// Where the cap binds, pathway text says so — 200 J is then no longer
// literally 2/4 J/kg.
function calcDefib(weightKg: number) {
  // roundSmallDose: at 0.6 kg sync low end is 0.3 J — whole-joule
  // rounding printed 0 J (reaudit-loop4-2 m5).
  const unsync1st = Math.min(roundSmallDose(2 * weightKg), 200);
  const unsyncSub = Math.min(roundSmallDose(4 * weightKg), 200);
  const unsyncMax = Math.min(roundSmallDose(10 * weightKg), 200);
  const sync1stLo = Math.min(roundSmallDose(0.5 * weightKg), 200);
  const sync1stHi = Math.min(roundSmallDose(1 * weightKg), 200);
  const syncSub   = Math.min(roundSmallDose(2 * weightKg), 200);
  return { unsync1st, unsyncSub, unsyncMax, sync1stLo, sync1stHi, syncSub };
}

// Laryngoscope blade by age (Harriet Lane 24e Ch.1): Miller 00-0
// premature-2 mo, Miller 1 3 mo-3 yr, Mac 2 >2 yr, Mac 3 >8 yr.
function calcBlade(ageYears: number, ageKnown: boolean) {
  // Age 0 (confirmed newborn) is a valid age: Miller 00-0 branch below.
  if (!ageKnown || !(ageYears >= 0)) return "—";
  if (ageYears < 1 / 12) return "Miller 00–0";
  if (ageYears <= 3) return "Miller 1";
  if (ageYears <= 8) return "Mac 2";
  return "Mac 3";
}

// LMA size by WEIGHT (manufacturer / PALS standard sizing).
// No/implausible weight = no size (reaudit-loop5-2 m7: blank weight
// printed "Size 1" — an empty state reading as an equipment choice).
function calcLMA(weightKg: number) {
  if (!isPlausibleWeightKg(weightKg)) return "—";
  if (weightKg < 5)   return "1";
  if (weightKg < 10)  return "1.5";
  if (weightKg < 20)  return "2";
  if (weightKg < 30)  return "2.5";
  if (weightKg < 50)  return "3";
  if (weightKg < 70)  return "4";
  return "5";
}

function calcTargetVitals(ageYears: number) {
  let minHR: number, maxHR: number;
  if (ageYears < 1) { minHR = 100; maxHR = 160; }
  else if (ageYears < 6) { minHR = 80; maxHR = 140; }
  else if (ageYears < 12) { minHR = 70; maxHR = 120; }
  else { minHR = 60; maxHR = 100; }
  // PALS hypotension thresholds (AHA 2025): SBP < 60 neonate (< 1 mo) ·
  // < 70 infant (1–12 mo) · < 70 + 2×age (1–10 yr) · < 90 (> 10 yr).
  let minSBP: number;
  if (ageYears < 1 / 12) minSBP = 60;
  else if (ageYears < 1) minSBP = 70;
  else if (ageYears <= 10) minSBP = Math.round(70 + 2 * ageYears);
  else minSBP = 90;
  return { minHR, maxHR, minSBP };
}

// Weight/Age cross-validation (WHO median approximations)
function checkWeightAge(weightKg: number, ageYears: number, ageKnown: boolean): string | null {
  if (!ageKnown || ageYears < 0 || weightKg <= 0) return "Enter Age and Weight to calculate doses";
  const expected =
    ageYears < 1
      ? 3.2 + ageYears * 6
      : ageYears < 13
      ? 9.5 + (ageYears - 1) * 2.5
      : 40 + (ageYears - 13) * 4;
  if (weightKg < expected * 0.45)
    return `Weight ${+weightKg.toFixed(1)} kg low for age ${ageYears.toFixed(1)} yrs (expected ~${Math.round(expected)} kg)`;
  if (weightKg > expected * 2.2)
    return `Weight ${+weightKg.toFixed(1)} kg high for age ${ageYears.toFixed(1)} yrs (expected ~${Math.round(expected)} kg)`;
  return null;
}

interface HsTsItem {
  label: string;
  action: string;
}

const HsItems: HsTsItem[] = [
  { label: "Hypovolemia", action: "20 mL/kg NS/RL Bolus (max 1 L per bolus, reassess)" },
  { label: "Hypoxia", action: "100% O2, verify ET Tube / DOPE" },
  { label: "Hydrogen Ion (Acidosis)", action: "Ensure ventilation, consider NaBicarb" },
  { label: "Hypoglycemia", action: "Check glucose — neonate: D10 2 mL/kg · infant/child: D10 5–10 mL/kg (D25 2–4 mL/kg ONLY at 5 kg and over) IV (0.5–1 g/kg, max single dose 25 g — HL)" },
  { label: "Hypo- / Hyperkalemia", action: "CaGluconate for HyperK, Insulin+Dextrose" },
  { label: "Hypothermia", action: "Active warming" },
];

const TsItems: HsTsItem[] = [
  { label: "Tension pneumothorax", action: "Needle decompression" },
  { label: "Tamponade (cardiac)", action: "Pericardiocentesis" },
  { label: "Toxins", action: "Identify antidote" },
  { label: "Thrombosis (pulmonary)", action: "Thrombolytics / Consult" },
  { label: "Thrombosis (coronary)", action: "Thrombolytics / Consult" },
];

const PostCodeItems = [
  { label: "Glucose Check", action: "Check & treat hypoglycemia immediately" },
  { label: "Temperature", action: "Prevent fever (≤ 37.5 °C) · TTM per unit protocol" },
  { label: "Neuro Check", action: "Pupils, GCS, seizures? Consider EEG" },
  { label: "Family Update", action: "Clear communication · Offer support" },
  { label: "Team Debrief", action: "Review events, identify learning points" },
];

interface EmergencyItem {
  label: string;
  dose: string;
  doseSub?: string;
  route: string;
  notes: string;
  color: string;
  warning?: boolean;
  exceedsAdultMax?: boolean;
  adultMaxLabel?: string;
}

export default function EmergencyScreen() {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const isNarrow = screenWidth < 600;
  const { isDark, toggleDark } = useTheme();
  const { textScale } = usePreferences();
  const colors = Colors.light;
  const {
    weight: ctxWeight,
    weightConfirmed: ctxWeightConfirmed,
    weightInput: ctxWeightInput,
    setWeightInput: setCtxWeightInput,
    weightUnit: ctxWeightUnit,
    setWeightUnit: setCtxWeightUnit,
    age: ctxAge,
    ageInput: ctxAgeInput,
    setAgeInput: setCtxAgeInput,
    ageConfirmed: ctxAgeConfirmed,
    ageUnit: ctxAgeUnit,
    setAgeUnit: setCtxAgeUnit,
  } = useWeight();
  const { isFav, toggleFav } = useFavorites();
  const { openDrawer } = useDrawer();
  const topPadding = insets.top;

  // ── Precision Inputs with Unit Toggles ───────────────────────────────────────────
  // Weight
  const [weightInput, setWeightInput] = useState(ctxWeightInput);
  // Stored/profile weight may arrive after mount (async load) — the
  // old 10 kg seed masked this. Sync from context; local typing
  // already mirrors into context, so this never fights the keyboard.
  useEffect(() => { setWeightInput(ctxWeightInput); setWeightUnit(ctxWeightUnit); }, [ctxWeightInput, ctxWeightUnit]);
  const [weightUnit, setWeightUnit] = useState<"kg" | "lbs">(ctxWeightUnit);
  const parsedWeight = strictNumber(weightInput); // strict (M2): "1e2" is not 100 kg
  const weightInputIsValid =
    weightInput.trim() !== "" && Number.isFinite(parsedWeight) && parsedWeight > 0;
  const weightNum = weightInputIsValid ? parsedWeight : 0;
  // Doses derive from canonical confirmed kg, never raw local text:
  // typing on any surface (infusion, lbs calculator) is one patient.
  const weightKg = ctxWeightConfirmed ? ctxWeight : 0;
  // BLOCKING weight gate (reaudit-loop5-2 M1): outside 0.5-150 kg the
  // tab used to warn "calculations use the entered value" and compute
  // — at 1000 kg (decimal slip) dextrose printed D10 5000-10000 mL.
  // Calculators block; emergency now blocks the same way: every
  // weight-gated surface (cards, arrest strip, pathways, defib) keys
  // off weightValid, so implausible weight disables all of them.
  const weightValid = ctxWeightConfirmed && isPlausibleWeightKg(weightKg);
  const displayWeightKg = weightValid ? +weightKg.toFixed(2) : 0;
  const weightRangeWarning = weightInputIsValid && !weightValid;

  const handleWeightChange = useCallback((text: string) => {
    setWeightInput(text);
    setCtxWeightInput(text); // central: text+kg+confirmed atomically (W1)
  }, [setCtxWeightInput]);

  const toggleWeightUnit = useCallback(() => {
    setCtxWeightUnit(weightUnit === "kg" ? "lbs" : "kg"); // central converts text; effect syncs local
  }, [weightUnit, setCtxWeightUnit]);

  // Age — local text so an entered-but-implausible age stays visible
  // with its warning instead of vanishing when context unconfirms it.
  const [ageInput, setAgeInputLocal] = useState(ctxAgeInput);
  // Follow context whenever it differs: profile switch to age-unknown
  // CLEARS the field (previous child never stays armed, M1); self-
  // typing sets both to the same text so implausible text stays visible.
  useEffect(() => { setAgeInputLocal((cur) => (cur === ctxAgeInput ? cur : ctxAgeInput)); }, [ctxAgeInput]);
  const ageUnit = ctxAgeUnit;
  const parsedAge = strictNumber(ageInput); // strict (M2): "0x10" is not 16 yr
  const enteredAgeYears = ageUnit === "years" ? parsedAge : parsedAge / 12;
  // Upper bound (M2): age 100 yr / 1000 mo was "valid" and enabled
  // ROSC 90, ETT-by-length, Mac 3 and the CPR timer. 0-18 yr only.
  const ageInputIsValid = ctxAgeConfirmed; // canonical confirmed age only
  const ageEnteredImplausible = ageInput.trim() !== "" && !ageInputIsValid;
  const ageNum = ageInputIsValid ? parsedAge : 0;
  const ageYears = ctxAgeConfirmed ? ctxAge : 0;
  const ageMonths = ctxAgeConfirmed ? ctxAge * 12 : undefined;

  const handleAgeChange = useCallback((text: string) => {
    setAgeInputLocal(text);
    setCtxAgeInput(text); // central: months->years, confirm/unconfirm atomically
  }, [setCtxAgeInput]);

  const toggleAgeUnit = useCallback(() => {
    setCtxAgeUnit(ageUnit === "years" ? "months" : "years"); // central converts text
  }, [ageUnit, setCtxAgeUnit]);

  // Inputs valid?
  const inputsValid = weightValid && ageInputIsValid; // confirmed age 0 months is valid (newborn CPR)

  // ── Equipment Calculations ─────────────────────────────────────────────
  const ettube = calcETTube(ageYears, ageInputIsValid);
  const defib = calcDefib(weightKg);
  const suctionFr = calcSuctionCatheter(ettube.cuffedNum);
  const blade = calcBlade(ageYears, ageInputIsValid);
  const lma = calcLMA(weightKg);
  const targetVitals = calcTargetVitals(ageYears);
  const mismatchWarning = useMemo(() => checkWeightAge(weightKg, ageYears, ageInputIsValid), [weightKg, ageYears, ageInputIsValid]);

  // Hs & Ts
  const [hsChecked, setHsChecked] = useState<boolean[]>(HsItems.map(() => false));
  const [tsChecked, setTsChecked] = useState<boolean[]>(TsItems.map(() => false));
  const toggleH = (i: number) => setHsChecked((prev) => { const c = [...prev]; c[i] = !c[i]; return c; });
  const toggleT = (i: number) => setTsChecked((prev) => { const c = [...prev]; c[i] = !c[i]; return c; });

  // Post-Code Checklist
  const [postCodeOpen, setPostCodeOpen] = useState(false);
  const [postCodeChecked, setPostCodeChecked] = useState<boolean[]>(PostCodeItems.map(() => false));
  const togglePostCode = (i: number) => setPostCodeChecked((prev) => { const c = [...prev]; c[i] = !c[i]; return c; });

  // ── Critical Code Blue Drugs ───────────────────────────────────────────
  const emergencyCards = useMemo((): EmergencyItem[] => {
    if (!weightValid) return [];
    const results: EmergencyItem[] = [];
    const w = weightKg;

    // 1. Epinephrine — Cardiac Arrest (0.01 mg/kg = 10 mcg/kg, max 1 mg)
    const epiDrug = DRUGS.find((d) => d.id === "epinephrine");
    if (epiDrug) {
      const calc = calculateDose(epiDrug.doses[0], w);
      const mgDose = +(10 * w / 1000).toFixed(3);
      const cappedMg = epiDrug.doses[0].adultMaxDose_num ? Math.min(mgDose, epiDrug.doses[0].adultMaxDose_num / 1000) : mgDose;
      results.push({
        label: "Epinephrine (Cardiac Arrest)",
        dose: `${cappedMg} mg`,
        doseSub: "(0.01 mg/kg = 10 mcg/kg)",
        route: "IV / IO",
        notes: `0.1 mL/kg of 1:10,000 (0.1 mg/mL). Repeat q3–5 min. Non-shockable: give ASAP. Shockable: after the 2nd shock. Adult max 1 mg.`,
        color: "#DC2626",
        warning: true,
        exceedsAdultMax: mgDose > 1,
        adultMaxLabel: mgDose > 1 ? "Adult max: 1 mg — dose capped" : undefined,
      });
    }

    // 2. Amiodarone — VT/VF (5 mg/kg; first max 300 mg, subsequent max 150 mg — PALS 2025 / HL24e)
    const amio = DRUGS.find((d) => d.id === "amiodarone");
    if (amio) {
      const calc = calculateDose(amio.doses[0], w);
      results.push({
        label: "Amiodarone (VT/VF)",
        dose: calc.dose,
        doseSub: "(5 mg/kg · 1st max 300 mg)",
        route: "IV/IO bolus",
        notes: `Rapid bolus during CPR — 5 mg/kg, FIRST dose max 300 mg, SUBSEQUENT doses max 150 mg each (this weight: ${Math.min(Math.round(5 * w), 150)} mg), up to 3 doses in arrest; max total 15 mg/kg/24 hr OR 2200 mg/24 hr, whichever is reached first (HL front card). With a pulse present, pretreat with IV calcium to prevent hypotension (HL24e).`,
        color: "#6366F1",
        exceedsAdultMax: calc.exceedsAdultMax,
        adultMaxLabel: calc.adultMaxLabel,
      });
    }

    // 3. Atropine — Bradycardia (0.02 mg/kg, max single dose 0.5 mg)
    const atropine = DRUGS.find((d) => d.id === "atropine");
    if (atropine) {
      const calc = calculateDose(atropine.doses[0], w);
      // 0.1 mg FLOOR enforced in the printed number (PALS/HL), not just notes.
      const flooredMg = Math.min(Math.max(0.02 * w, 0.1), 0.5);
      results.push({
        label: "Atropine (Bradycardia)",
        dose: `${+flooredMg.toFixed(2)} mg`,
        doseSub: "(0.02 mg/kg)",
        route: "IV / IO",
        notes: "Min 0.1 mg · Max single dose 0.5 mg (may repeat once). Epinephrine is FIRST for bradycardia — atropine only if increased vagal tone or primary AV block.",
        color: "#6366F1",
        exceedsAdultMax: calc.exceedsAdultMax,
        adultMaxLabel: calc.adultMaxLabel,
      });
    }

    // 4. Adenosine — SVT (0.1 mg/kg 1st, max 6 mg / 12 mg)
    const adenosine = DRUGS.find((d) => d.id === "adenosine");
    if (adenosine) {
      const calc = calculateDose(adenosine.doses[0], w);
      results.push({
        label: "Adenosine (SVT) 1st",
        // Own rounding: 0.06 mg at 0.6 kg must not print 0.1 mg (m5).
        dose: `${roundSmallDose(Math.min(0.1 * w, 6))} mg`,
        doseSub: "(0.1 mg/kg)",
        route: "IV rapid push + flush",
        notes: "Child: 2nd dose 0.2 mg/kg, then 0.3 mg/kg after 2 min if SVT persists (HL). Max first 6 mg, subsequent 12 mg. Neonate and 50 kg-and-over bands differ — see drug page.",
        color: "#6366F1",
        exceedsAdultMax: calc.exceedsAdultMax,
        adultMaxLabel: calc.adultMaxLabel,
      });
    }

    // 5. Sodium Bicarbonate (1 mEq/kg, max 50 mEq)
    const bicarb = DRUGS.find((d) => d.id === "sodium-bicarbonate");
    if (bicarb) {
      const calc = calculateDose(bicarb.doses[0], w);
      results.push({
        label: "Sodium Bicarbonate",
        dose: calc.dose,
        doseSub: "(1 mEq/kg)",
        route: "IV slow push",
        notes: "NOT routine in arrest. Only for: severe metabolic acidosis with good ventilation, sodium-channel blocker toxicity, hyperkalemia. Over 5–10 min, after airway secured. Max 50 mEq on this card (HL cap is stated in the hyperkalaemia context - other indications per senior/protocol).",
        color: "#6366F1",
        exceedsAdultMax: calc.exceedsAdultMax,
        adultMaxLabel: calc.adultMaxLabel,
      });
    }

    // 6. Calcium Gluconate (HL24e: 60 mg/kg, max 3 g; 100-200 is the tetany dose)
    const caGlu = DRUGS.find((d) => d.id === "calcium-gluconate");
    if (caGlu) {
      // Cap label from THIS card's own 60 mg/kg max 3 g rule — row 0 is
      // the hyperkalaemia 100-200 mg/kg row capped 2000 mg, whose banner
      // contradicted the printed dose both ways (reaudit-loop4-2 M1).
      const caRawMg = 60 * w;
      results.push({
        label: "Calcium Gluconate",
        dose: `${Math.min(Math.round(60 * w), 3000)} mg`,
        doseSub: "(60 mg/kg · max 3 g)",
        route: "IV over 5–10 min",
        notes: "NOT routine in arrest. Only for: hyperkalemia, hypocalcemia, calcium-channel blocker overdose, hypermagnesemia. 10% solution, cardiac monitor. For CCB toxicity calcium CHLORIDE 20 mg/kg (max 1 g, central) is preferred (HL24e).",
        color: "#6366F1",
        exceedsAdultMax: caRawMg > 3000,
        adultMaxLabel: caRawMg > 3000 ? "Maximum dose reached — capped at 3000 mg (60 mg/kg, max 3 g)" : undefined,
      });
    }

    // 7. Lidocaine (1 mg/kg, max 100 mg)
    const lido = DRUGS.find((d) => d.id === "lidocaine");
    if (lido) {
      const calc = calculateDose(lido.doses[0], w, ageMonths) // G1: age-gated row — age must be passed or the card is always blank;
      results.push({
        label: "Lidocaine (VT/VF alt)",
        dose: calc.dose,
        doseSub: "(1 mg/kg)",
        route: "IV/IO",
        notes: `If amiodarone unavailable. Max 100 mg/dose; HL antiarrhythmic bolus may repeat in 10-15 min x2, max total 3-5 mg/kg in the first hour. Infusion 20-50 mcg/kg/min, but do not exceed 20 mcg/kg/min with shock, CHF, hepatic disease or cardiac arrest.${calc.ageWarning ? " " + calc.ageWarning : ""}`,
        color: "#6366F1",
        exceedsAdultMax: calc.exceedsAdultMax,
        adultMaxLabel: calc.adultMaxLabel,
      });
    }

    // 8–9. Dextrose — by age band (PALS: 0.5–1 g/kg; NRP neonate: D10 2 mL/kg).
    // HL 24e front-card ceiling: maximum single dose 25 GRAMS
    // (D10 250 mL / D25 100 mL), applied to every card below and
    // named on screen whenever it cuts the figure. The D25 card is
    // suppressed only for a KNOWN neonate (age entered and < 1 month).
    const dexNeo = cappedDextroseMl(2, 2, w, 250);
    const dexD10 = cappedDextroseMl(5, 10, w, 250);
    const dexD25 = cappedDextroseMl(2, 4, w, 100);
    const dexCap = (d: { capped: boolean }) => (d.capped ? " (max 25 g)" : "");
    const isKnownNeonate = ageMonths !== undefined && ageMonths < 1;
    const ageUnknown = ageMonths === undefined;
    if (ageUnknown) {
      // Age blank must not default to infant/child cards (reaudit-
      // loop4-2 M2): a 2 kg neonate would get 0.5-1 g/kg instead of
      // D10 2 mL/kg. Show BOTH bands, labelled, like the sheet.
      results.push({
        label: "Dextrose — AGE NOT SET, confirm age first",
        dose: `Neonate: D10 ${dexNeo.text} mL${dexCap(dexNeo)} · Infant/child: D10 ${dexD10.text} mL${dexCap(dexD10)} ${w >= 5 ? ` or D25 ${dexD25.text} mL${dexCap(dexD25)}` : " (under 5 kg: D10 only, no D25)"}`,
        doseSub: "(neonate D10 2 mL/kg = 0.2 g/kg · infant/child 0.5–1 g/kg)",
        route: "IV",
        notes: "⚠ AGE NOT SET — confirm age before giving: neonate (<1 mo) D10 2 mL/kg; infant/child D10 5–10 mL/kg or D25 2–4 mL/kg, max single dose 25 g (HL: D10 250 mL / D25 100 mL). Do not assume infant/child at small weight. Check glucose 15 min after.",
        color: "#DC2626",
        warning: true,
      });
    } else if (isKnownNeonate) {
      results.push({
        label: "Dextrose D10",
        dose: `${dexNeo.text} mL${dexCap(dexNeo)}`,
        doseSub: "(2 mL/kg D10 = 0.2 g/kg)",
        route: "IV",
        notes: "Neonate (NRP / HL neonatal chapter): D10 2 mL/kg = 0.2 g/kg. Follow with a D10 maintenance infusion. Check glucose 15 min after. (HL resuscitation table gives 0.5–1 g/kg — this card follows the neonatal chapter.)",
        color: "#0D9488",
      });
    } else {
      results.push({
        label: "Dextrose D10",
        dose: `${dexD10.text} mL${dexCap(dexD10)}`,
        doseSub: "(D10 5–10 mL/kg = 0.5–1 g/kg)",
        route: "IV",
        notes: "Infant/child hypoglycemia: 0.5–1 g/kg, max single dose 25 g (HL front card — D10 250 mL; under 5 kg D10 is the HL weight band, no D25 card). Check glucose 15 min after.",
        color: "#0D9488",
      });
      if (w >= 5) results.push({
        label: "Dextrose D25",
        dose: `${dexD25.text} mL${dexCap(dexD25)}`,
        doseSub: "(D25 2–4 mL/kg = 0.5–1 g/kg)",
        route: "IV",
        notes: "Infant/child alternative to D10: 0.5–1 g/kg, max single dose 25 g (HL front card — D25 100 mL). Check glucose 15 min after.",
        color: "#0D9488",
      });
    }

    // 10. Naloxone — full reversal (0.1 mg/kg, max 2 mg)
    const nalox = DRUGS.find((d) => d.id === "naloxone");
    if (nalox) {
      const calc = calculateDose(nalox.doses[0], w);
      results.push({
        label: "Naloxone",
        dose: calc.dose,
        doseSub: "(0.1 mg/kg)",
        route: "IV/IM/IN",
        notes: "Full reversal — opioid overdose. Repeat q2–3 min. Max 2 mg. For respiratory depression from THERAPEUTIC opioids, titrate instead: HL 0.001–0.005 mg/kg (1–5 mcg/kg, max 0.1 mg first dose) — not 0.01 mg/kg (10 mcg/kg, above that range).",
        color: "#6366F1",
        exceedsAdultMax: calc.exceedsAdultMax,
        adultMaxLabel: calc.adultMaxLabel,
      });
    }

    // 11. Flumazenil (0.01 mg/kg, max 1 mg)
    const flum = DRUGS.find((d) => d.id === "flumazenil");
    if (flum) {
      const calc = calculateDose(flum.doses[0], w, ageMonths) // G1: age-gated row — age must be passed or the card is always blank;
      results.push({
        label: "Flumazenil (BZD reversal)",
        dose: calc.dose,
        doseSub: "(0.01 mg/kg)",
        route: "IV",
        notes: `Max 0.2 mg per dose, 1 mg total cumulative (HL child/adolescent). Re-sedation common.${calc.ageWarning ? " " + calc.ageWarning : ""}`,
        color: "#6366F1",
        exceedsAdultMax: calc.exceedsAdultMax,
        adultMaxLabel: calc.adultMaxLabel,
      });
    }

    // 12. Magnesium Sulfate (25–50 mg/kg, max 2 g)
    const mgSo4 = DRUGS.find((d) => d.id === "magnesium-sulfate-emergency");
    if (mgSo4) {
      const calc = calculateDose(mgSo4.doses[0], w, ageMonths) // G1: age-gated row — age must be passed or the card is always blank;
      results.push({
        label: "Magnesium Sulfate",
        dose: calc.dose,
        doseSub: "(25–50 mg/kg)",
        route: "IV over 10–20 min",
        notes: `Indication matters: torsades (HL front card 50 mg/kg) vs severe asthma range differ - confirm indication/protocol. Max 2000 mg.${calc.ageWarning ? " " + calc.ageWarning : ""}`,
        color: "#6366F1",
        exceedsAdultMax: calc.exceedsAdultMax,
        adultMaxLabel: calc.adultMaxLabel,
      });
    }

    // 13. Lorazepam (0.05–0.1 mg/kg, max 4 mg)
    const loraz = DRUGS.find((d) => d.id === "lorazepam");
    if (loraz) {
      const calc = calculateDose(loraz.doses[0], w);
      results.push({
        label: "Lorazepam (Seizures)",
        dose: calc.dose,
        doseSub: "(0.05–0.1 mg/kg)",
        route: "IV/IO",
        notes: "Status epilepticus 1st line. Max 4 mg.",
        color: "#6366F1",
        exceedsAdultMax: calc.exceedsAdultMax,
        adultMaxLabel: calc.adultMaxLabel,
      });
    }

    // 14. Midazolam IN (0.2 mg/kg, max 10 mg — HL24e Table 1.11)
    const midaz = DRUGS.find((d) => d.id === "midazolam");
    if (midaz) {
      const inDose = +(0.2 * w).toFixed(2);
      const cappedDose = Math.min(inDose, 10);
      const exceeded = inDose > 10;
      results.push({
        label: "Midazolam IN (Seizures)",
        dose: `${cappedDose} mg`,
        doseSub: "(0.2 mg/kg IN)",
        route: "Intranasal",
        notes: "Divide between nostrils. Max 10 mg.",
        color: "#6366F1",
        exceedsAdultMax: exceeded,
        adultMaxLabel: exceeded ? "Adult max: 10 mg — dose capped" : undefined,
      });
    }

    // 15. Fentanyl IN — HL24e: >=1 yr-adolescent 1-2 mcg/kg/dose
    // intranasally, max 100 mcg/dose. Computed directly, NOT by dataset
    // row index: doses[2] was the neonate IV INFUSION row (E1 audit,
    // 2026-12-20) and only the age gate stopped an infusion range
    // printing as an intranasal dose. Age gate kept: under 1 yr or age
    // unset shows no figure.
    {
      const fentAgeOk = ageMonths !== undefined && ageMonths >= 12;
      const fentLow = Math.min(Math.round(1 * w), 100);
      const fentHigh = Math.min(Math.round(2 * w), 100);
      results.push({
        label: "Fentanyl IN (Pain)",
        dose: fentAgeOk ? (fentLow === fentHigh ? `${fentHigh} mcg` : `${fentLow}–${fentHigh} mcg`) : "— age ≥ 1 yr required",
        doseSub: "(1–2 mcg/kg, HL24e ≥1 yr)",
        route: "Intranasal",
        notes: fentAgeOk
          ? "Maximum single dose 100 mcg. Max 0.5 mL per nostril."
          : "HL24e intranasal fentanyl is for 1 yr and over — set/confirm age first; no figure is shown under 1 yr or with age unset.",
        color: "#6366F1",
        exceedsAdultMax: fentAgeOk && 2 * w > 100,
        adultMaxLabel: fentAgeOk && 2 * w > 100 ? "Max 100 mcg per dose — dose capped" : undefined,
      });
    }

    // 16. Anaphylaxis — IM adrenaline 1 mg/mL (0.01 mg/kg, max 0.5 mg/dose).
    // Label deliberately does NOT start with "Epinephrine" so the arrest
    // strip's startsWith("Epinephrine") lookup keeps finding the arrest card;
    // this card groups under "More Emergency Drugs" (audit P9).
    const anaMgRaw = 0.01 * w;
    const anaMg = +Math.min(anaMgRaw, 0.5).toFixed(3);
    results.push({
      label: "Anaphylaxis — IM Adrenaline (1 mg/mL)",
      dose: `${anaMg} mg = ${anaMg} mL`,
      doseSub: "(0.01 mg/kg IM · 1 mg/mL)",
      route: "IM anterolateral thigh",
      notes: `IM into the anterolateral thigh (vastus lateralis) — 1 mg/mL (1:1,000) solution; mg = mL. Repeat every 5-15 min if no improvement (HL). (PALS/HL front-cover cap 0.5 mg; HL chapter text caps children at 0.3 mg/dose, adult-sized to 0.5 mg — observe 4–10 hr.) If hypotensive: fluid bolus 20 mL/kg NS/RL = ${cappedBolusMl(20, w)} mL (max 1 L per bolus), reassess. Call for help / escalate — prepare an adrenaline infusion if refractory.`,
      color: "#DC2626",
      warning: true,
      exceedsAdultMax: anaMgRaw > 0.5,
      adultMaxLabel: anaMgRaw > 0.5 ? "Max 0.5 mg per dose — dose capped" : undefined,
    });

    return results;
  }, [weightKg, weightValid, ageMonths]);

  // ── CPR Timer State ─────────────────────────────────────────────────
  const [epiInterval, setEpiInterval] = useState(300);
  const cpr = useCPRTimers(epiInterval);

  const switchBlinkAnim = useRef(new Animated.Value(1)).current;
  const epiBlinkAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (cpr.switchAlert) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(switchBlinkAnim, { toValue: 0.15, duration: 250, useNativeDriver: false }),
          Animated.timing(switchBlinkAnim, { toValue: 1, duration: 250, useNativeDriver: false }),
        ])
      );
      loop.start();
      return () => { loop.stop(); switchBlinkAnim.setValue(1); };
    }
  }, [cpr.switchAlert]);

  useEffect(() => {
    if (cpr.epiDue) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(epiBlinkAnim, { toValue: 0.3, duration: 400, useNativeDriver: false }),
          Animated.timing(epiBlinkAnim, { toValue: 1, duration: 400, useNativeDriver: false }),
        ])
      );
      loop.start();
      return () => { loop.stop(); epiBlinkAnim.setValue(1); };
    }
  }, [cpr.epiDue]);

  const cprColor = cpr.cprSecs <= 15 ? "#DC2626" : cpr.cprSecs <= 30 ? "#EA580C" : "#0D9488";

  // ── Alert sounds (Point 7): epi-due and compressor-switch beeps ──
  const alertBeep = (freq: number, times: number) => {
    try {
      const AC = (globalThis as any).AudioContext || (globalThis as any).webkitAudioContext;
      if (!AC) return;
      if (!audioCtx.current) audioCtx.current = new AC();
      const ctx = audioCtx.current;
      if (ctx.state === "suspended") ctx.resume();
      for (let i = 0; i < times; i++) {
        const t0 = ctx.currentTime + i * 0.28;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "square";
        o.frequency.value = freq;
        g.gain.value = 0.09;
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t0);
        o.stop(t0 + 0.12);
      }
    } catch {}
  };
  useEffect(() => { if (cpr.epiDue) alertBeep(880, 3); }, [cpr.epiDue]);
  useEffect(() => { if (cpr.switchAlert) alertBeep(620, 2); }, [cpr.switchAlert]);

  // Show post-code when stopped AND at least one cycle completed
  const showPostCode = !cpr.running && cpr.cprCycle > 0;

  // ── 2025 PALS upgrade: pathways, code log, metronome ──
  const [pathway, setPathway] = useState<"vf" | "pea" | "brady" | "tachy" | "postop" | "sepsis">("vf");
  const [codeLog, setCodeLog] = useState<{ kind: string; at: string; detail: string }[]>([]);
  const [metroOn, setMetroOn] = useState(false);
  const metroTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioCtx = useRef<any>(null);
  const codeElapsed = cpr.cprCycle * CPR_CYCLE_SECS + (CPR_CYCLE_SECS - cpr.cprSecs);
  const epiGivenCount = codeLog.filter((e) => e.kind === "EPI").length;
  const shockGivenCount = codeLog.filter((e) => e.kind === "SHOCK").length;
  const logEpi = () => {
    if (!cpr.running) return; // m4: no log entries outside a running code
    cpr.markEpiGiven();
    setCodeLog((l) => [...l, { kind: "EPI", at: fmtTime(codeElapsed), detail: `${+Math.min(0.01 * weightKg, 1).toFixed(3)} mg IV/IO` }]);
  };
  const logShock = () => {
    if (!cpr.running) return; // m4: shock count only inside a running code
    const n = shockGivenCount;
    const j = n === 0 ? defib.unsync1st : defib.unsyncSub;
    setCodeLog((l) => [...l, { kind: "SHOCK", at: fmtTime(codeElapsed), detail: `${j} J — shock ${n + 1}` }]);
  };
  // Identity-change reset (loop8-2 M1): pathway, code log (shock/epi
  // counts) and Hs/Ts/post-code checks belong to the previous
  // patient — a profile switch / sync / reset / break from a named
  // profile clears them. A mere weight correction (patient scope)
  // does NOT wipe a running code log.
  const clearCodeState = () => {
    setCodeLog([]);
    setHsChecked(HsItems.map(() => false));
    setTsChecked(TsItems.map(() => false));
    setPostCodeChecked(PostCodeItems.map(() => false));
    setPostCodeOpen(false);
  };
  usePatientChangeReset(() => {
    clearCodeState(); setPathway("vf"); cpr.reset();
    if (metroTimer.current) clearInterval(metroTimer.current);
    metroTimer.current = null; setMetroOn(false);
  }, "identity");
  const startNewCode = () => { clearCodeState(); cpr.start(); }; // new code never inherits counts/checks (M1)
  const toggleMetronome = () => {
    if (metroOn) {
      if (metroTimer.current) clearInterval(metroTimer.current);
      metroTimer.current = null;
      setMetroOn(false);
      return;
    }
    try {
      const AC = (globalThis as any).AudioContext || (globalThis as any).webkitAudioContext;
      if (!AC) return;
      if (!audioCtx.current) audioCtx.current = new AC();
      const ctx = audioCtx.current;
      const beep = () => {
        try {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = "square";
          o.frequency.value = 880;
          g.gain.value = 0.08;
          o.connect(g);
          g.connect(ctx.destination);
          o.start();
          o.stop(ctx.currentTime + 0.06);
        } catch {}
      };
      if (ctx.state === "suspended") ctx.resume();
      beep();
      metroTimer.current = setInterval(beep, 545);
      setMetroOn(true);
    } catch {}
  };
  useEffect(() => () => { if (metroTimer.current) clearInterval(metroTimer.current); }, []);

  return (
    <View style={[styles.container, { backgroundColor: isDark ? "#06231D" : "#F0F4F8" }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding + 12, backgroundColor: "#B91C1C" }]}>
        <View style={styles.headerTop}>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={openDrawer} style={styles.hamburgerBtn} activeOpacity={0.7}>
              <Feather name="menu" size={20} color="rgba(255,255,255,0.9)" />
            </TouchableOpacity>
            <Feather name="alert-circle" size={22} color="#FFFFFF" />
            <Text style={[styles.headerTitle, { fontFamily: "Inter_700Bold" }]}>Emergency</Text>
          </View>
          <TouchableOpacity onPress={toggleDark} style={styles.nightToggle} activeOpacity={0.7}>
            <Feather name={isDark ? "sun" : "moon"} size={16} color={isDark ? "#FFD700" : "rgba(255,255,255,0.85)"} />
            <Text style={[styles.nightToggleText, { fontFamily: "Inter_500Medium" }]}>{isDark ? "Day" : "Night"}</Text>
          </TouchableOpacity>
        </View>
        <Text style={[styles.headerSubtitle, { fontFamily: "Inter_400Regular" }]}>
          {ageInputIsValid ? `Age: ${ageNum} ${ageUnit === "months" ? "mo" : "yrs"} · HR: ${targetVitals.minHR}–${targetVitals.maxHR} · SBP ≥ ${targetVitals.minSBP}` : ageEnteredImplausible ? "Age: implausible entry — re-check (0–18 yr)" : "Age: not entered — enter age for airway/vitals"} · Weight: {weightValid ? `${displayWeightKg.toFixed(1)} kg` : "invalid"}
        </Text>
        <View style={styles.warningBanner}>
          <Feather name="alert-triangle" size={14} color="#FFFFFF" />
          <Text style={[styles.warningText, { fontFamily: "Inter_500Medium" }]}>
            For educational purposes only. Always verify doses clinically.
          </Text>
        </View>
      </View>

      {/* ── PINNED: Inputs + Status Bar ── */}
      <View style={[styles.pinnedSection, { backgroundColor: isDark ? "#0B352B" : "#FFFFFF", borderBottomColor: isDark ? "#1D5243" : "#E2E8F0" }]}>
        {/* Inputs — vertical stack on mobile (<600 px), side-by-side on tablet/desktop */}
        <View style={[styles.inputRow, { flexDirection: isNarrow ? "column" : "row" }]}>

          {/* ── WEIGHT ── */}
          <View style={[styles.inputWrap, isNarrow && styles.inputWrapFull]}>
            <Text style={[styles.inputFieldLabel, { color: isDark ? "#83ACA1" : "#64748B" }]}>
              WEIGHT
            </Text>
            <View style={styles.inputWithToggle}>
              <TextInput
                style={[styles.inputBox, {
                  color: isDark ? "#FFFFFF" : "#0D1B2A",
                  backgroundColor: isDark ? "#1D5243" : "#F0F4F8",
                  borderColor: !weightValid ? "#DC2626" : isDark ? "#3D4770" : "#CBD5E1",
                }]}
                value={weightInput}
                onChangeText={handleWeightChange}
                keyboardType="decimal-pad"
                selectTextOnFocus
                maxLength={6}
                placeholder={weightUnit === "kg" ? "kg" : "lbs"}
                placeholderTextColor={isDark ? "#83ACA1" : "#8A9BB0"}
              />
              {/* ── KG | LBS pill — horizontal, 44 px tall ── */}
              <View style={[styles.segPill, { backgroundColor: isDark ? "#06231D" : "#E2E8F0" }]}>
                <TouchableOpacity
                  onPress={() => { if (weightUnit !== "kg") toggleWeightUnit(); }}
                  style={[styles.segOption, weightUnit === "kg" && styles.segOptionActiveBlue]}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.segOptionText, { color: weightUnit === "kg" ? "#FFFFFF" : (isDark ? "#94A3B8" : "#475569") }]}>
                    KG
                  </Text>
                </TouchableOpacity>
                <View style={[styles.segDivider, { backgroundColor: isDark ? "#1E3A5F" : "#CBD5E1" }]} />
                <TouchableOpacity
                  onPress={() => { if (weightUnit !== "lbs") toggleWeightUnit(); }}
                  style={[styles.segOption, weightUnit === "lbs" && styles.segOptionActiveBlue]}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.segOptionText, { color: weightUnit === "lbs" ? "#FFFFFF" : (isDark ? "#94A3B8" : "#475569") }]}>
                    LBS
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
            {!weightValid ? (
              <Text style={styles.weightInputError} accessibilityRole="alert">
                {weightRangeWarning
                  ? `Weight ${weightKg.toFixed(1)} kg is outside the plausible 0.5–150 kg range — re-check for a decimal/unit slip. Weight-based emergency calculations are DISABLED until a plausible weight is entered.`
                  : "Enter a valid positive weight. Weight-based emergency calculations are disabled."}
              </Text>
            ) : null}
          </View>

          {/* ── AGE ── */}
          <View style={[styles.inputWrap, isNarrow && styles.inputWrapFull]}>
            <Text style={[styles.inputFieldLabel, { color: isDark ? "#83ACA1" : "#64748B", marginTop: isNarrow ? 10 : 0 }]}>
              AGE
            </Text>
            <View style={styles.inputWithToggle}>
              <TextInput
                style={[styles.inputBox, {
                  color: isDark ? "#FFFFFF" : "#0D1B2A",
                  backgroundColor: isDark ? "#1D5243" : "#F0F4F8",
                  borderColor: isDark ? "#3D4770" : "#CBD5E1",
                }]}
                value={ageInput}
                onChangeText={handleAgeChange}
                keyboardType="decimal-pad"
                selectTextOnFocus
                maxLength={5}
                placeholder={ageUnit === "years" ? "yrs" : "mo"}
                placeholderTextColor={isDark ? "#83ACA1" : "#8A9BB0"}
              />
              {/* ── YRS | MONTHS pill — horizontal, 44 px tall ── */}
              <View style={[styles.segPill, { backgroundColor: isDark ? "#06231D" : "#E2E8F0" }]}>
                <TouchableOpacity
                  onPress={() => { if (ageUnit !== "years") toggleAgeUnit(); }}
                  style={[styles.segOption, ageUnit === "years" && styles.segOptionActiveIndigo]}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.segOptionText, { color: ageUnit === "years" ? "#FFFFFF" : (isDark ? "#94A3B8" : "#475569") }]}>
                    YRS
                  </Text>
                </TouchableOpacity>
                <View style={[styles.segDivider, { backgroundColor: isDark ? "#1E3A5F" : "#CBD5E1" }]} />
                <TouchableOpacity
                  onPress={() => { if (ageUnit !== "months") toggleAgeUnit(); }}
                  style={[styles.segOption, ageUnit === "months" && styles.segOptionActiveIndigo]}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.segOptionText, { color: ageUnit === "months" ? "#FFFFFF" : (isDark ? "#94A3B8" : "#475569") }]}>
                    MO
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

        </View>

        {ageEnteredImplausible && (
          <Text style={styles.weightInputError} accessibilityRole="alert">
            Age "{ageInput}" {ageUnit === "months" ? "months" : "years"} is outside the plausible paediatric range (0–18 years / 0–216 months) — re-check years vs months. Age-based airway/vitals/ROSC figures are NOT shown for an implausible age.
          </Text>
        )}

        {/* Compact Status Bar */}
        <View style={[styles.statusBar, { backgroundColor: isDark ? "#06231D" : "#F0F4F8", borderColor: isDark ? "#1D5243" : "#E2E8F0" }]}>
          {/* CPR Timer */}
          <Animated.View
            style={[
              styles.statusTimer,
              { backgroundColor: cpr.switchAlert ? "#DC262622" : cprColor + "1A", borderColor: cpr.switchAlert ? "#DC2626" : cprColor, opacity: cpr.switchAlert ? switchBlinkAnim : 1 },
            ]}
          >
            {cpr.switchAlert ? (
              <Text style={styles.statusAlert}>🔄 SWITCH</Text>
            ) : (
              <>
                <Text style={[styles.statusTimerLabel, { color: cprColor + "BB" }]}>CPR</Text>
                <Text style={[styles.statusTimerValue, { color: cprColor, fontSize: Math.round(22 * textScale) }]}>{fmtTime(cpr.cprSecs)}</Text>
              </>
            )}
          </Animated.View>

          {/* Epi Timer */}
          <Animated.View
            style={[
              styles.statusTimer,
              { backgroundColor: cpr.epiDue ? "#DC262622" : "#7C3AED12", borderColor: cpr.epiDue ? "#DC2626" : "#7C3AED", opacity: cpr.epiDue ? epiBlinkAnim : 1 },
            ]}
          >
            {cpr.epiDue ? (
              <TouchableOpacity onPress={logEpi} style={{ alignItems: "center" }}>
                <Text style={styles.statusAlertEpi}>💉 EPI</Text>
                <Text style={{ fontSize: 10, color: "#DC2626", fontWeight: "700" }}>TAP = GIVEN</Text>
              </TouchableOpacity>
            ) : (
              <>
                <Text style={[styles.statusTimerLabel, { color: "#7C3AED" }]}>EPI</Text>
                <Text style={[styles.statusTimerValue, { color: "#7C3AED", fontSize: Math.round(22 * textScale) }]}>{fmtTime(cpr.epiSecs)}</Text>
              </>
            )}
          </Animated.View>

          {/* Start/Stop — disabled if inputs invalid */}
          <TouchableOpacity
            onPress={cpr.running ? cpr.stop : startNewCode}
            disabled={!cpr.running && !inputsValid}
            style={[
              styles.statusBtn,
              { backgroundColor: cpr.running ? "#DC2626" : inputsValid ? "#16A34A" : "#9CA3AF" },
            ]}
            activeOpacity={0.8}
          >
            <Text style={styles.statusBtnText}>
              {cpr.running ? "■ STOP" : inputsValid ? "▶ START" : "ENTER DATA"}
            </Text>
          </TouchableOpacity>

          {/* Epi interval chips — reachable DURING a code too
              (loop13-2 m3): changing q5->q3 mid-code recomputes
              the deadline from the anchor (recomputeEpiDeadline),
              which was dead code while the chips hid on START. */}
          <View style={styles.statusChips}>
            {[180, 240, 300].map((s) => (
              <TouchableOpacity
                key={s}
                onPress={() => setEpiInterval(s)}
                style={[styles.statusChip, epiInterval === s && styles.statusChipActive]}
                activeOpacity={0.8}
              >
                <Text style={[styles.statusChipText, epiInterval === s && styles.statusChipTextActive]}>q{s / 60}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Cross-validation warning */}
        {mismatchWarning && (
          <View style={[styles.mismatchBanner, { backgroundColor: isDark ? "#7C2D1222" : "#FEF2F2", borderColor: isDark ? "#7C2D12" : "#FCA5A5" }]}>
            <Feather name="alert-triangle" size={14} color="#DC2626" />
            <Text style={[styles.mismatchText, { color: isDark ? "#FCA5A5" : "#991B1B" }]}>{mismatchWarning}</Text>
          </View>
        )}

        {/* Post-Resuscitation Checklist — appears after code stopped */}
        {showPostCode && (
          <View style={[styles.postCodeCard, { backgroundColor: isDark ? "#041B16" : "#F0FFF4", borderColor: isDark ? "#146B35" : "#D1FAE5" }]}>
            <TouchableOpacity onPress={() => setPostCodeOpen((p) => !p)} style={styles.postCodeHeader} activeOpacity={0.7}>
              <Feather name="clipboard" size={14} color={isDark ? "#6FCF97" : "#146B35"} />
              <Text style={[styles.postCodeTitle, { color: isDark ? "#6FCF97" : "#146B35" }]}>
                Post-Resuscitation Checklist
              </Text>
              <Feather name={postCodeOpen ? "chevron-up" : "chevron-down"} size={14} color={isDark ? "#6FCF97" : "#146B35"} />
            </TouchableOpacity>
            {postCodeOpen && (
              <View style={{ gap: 6, marginTop: 6 }}>
                {PostCodeItems.map((item, i) => (
                  <TouchableOpacity key={i} onPress={() => togglePostCode(i)} style={styles.postCodeRow} activeOpacity={0.7}>
                    <View style={[styles.htCheckbox, { backgroundColor: postCodeChecked[i] ? (isDark ? "#146B35" : "#16A34A") : "transparent", borderColor: isDark ? "#6FCF97" : "#16A34A" }]}>
                      {postCodeChecked[i] && <Feather name="check" size={10} color="#FFFFFF" />}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.htLabel, { color: isDark ? "#FFFFFF" : "#0D1B2A" }]}>{item.label}</Text>
                      <Text style={[styles.htAction, { color: isDark ? "#83ACA1" : "#64748B" }]}>{item.action}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}
      </View>

      {/* ── Scrollable Content ── */}
      <View style={{ paddingHorizontal: 16 }}><SamePatientCorrection isDark={isDark} /></View>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + (Platform.OS === "web" ? 84 : 90) }]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── ARREST STRIP (P9): the four numbers a code needs first,
            all on one screen for the current weight — no scrolling. ── */}
        {weightValid && (
          <View style={[styles.arrestStrip, { backgroundColor: "#7F1D1D", borderColor: "#DC2626" }]}>
            <Text style={[styles.arrestTitle, { fontFamily: "Inter_700Bold" }]}>
              ARREST — ONE SCREEN · {displayWeightKg.toFixed(1)} KG
            </Text>
            <View style={styles.arrestGrid}>
              <View style={styles.arrestCell}>
                <Text style={[styles.arrestLabel, { fontFamily: "Inter_600SemiBold" }]}>EPINEPHRINE IV/IO</Text>
                <Text style={[styles.arrestValue, { fontFamily: "Inter_700Bold", fontSize: Math.round(16.5 * textScale) }]}>
                  {(() => {
                    const epi = emergencyCards.find((c) => c.label.startsWith("Epinephrine"));
                    const mg = epi ? parseFloat(epi.dose) : NaN;
                    return Number.isFinite(mg)
                      ? `${mg} mg = ${roundSmallDose(mg * 10)} mL`
                      : "—";
                  })()}
                </Text>
                <Text style={[styles.arrestSub, { fontFamily: "Inter_400Regular" }]}>of 1:10,000 · q3–5 min</Text>
              </View>
              <View style={styles.arrestCell}>
                <Text style={[styles.arrestLabel, { fontFamily: "Inter_600SemiBold" }]}>AMIODARONE VF/pVT</Text>
                <Text style={[styles.arrestValue, { fontFamily: "Inter_700Bold", fontSize: Math.round(16.5 * textScale) }]}>
                  {emergencyCards.find((c) => c.label.startsWith("Amiodarone"))?.dose ?? "—"}
                </Text>
                <Text style={[styles.arrestSub, { fontFamily: "Inter_400Regular" }]}>5 mg/kg · 1st max 300 · then max 150 mg</Text>
              </View>
              <View style={styles.arrestCell}>
                <Text style={[styles.arrestLabel, { fontFamily: "Inter_600SemiBold" }]}>DEFIB (UNSYNC)</Text>
                <Text style={[styles.arrestValue, { fontFamily: "Inter_700Bold", fontSize: Math.round(16.5 * textScale) }]}>
                  {defib.unsync1st} J → {defib.unsyncSub} J
                </Text>
                <Text style={[styles.arrestSub, { fontFamily: "Inter_400Regular" }]}>max {defib.unsyncMax} J</Text>
              </View>
              <View style={styles.arrestCell}>
                <Text style={[styles.arrestLabel, { fontFamily: "Inter_600SemiBold" }]}>ETT CUFFED</Text>
                <Text style={[styles.arrestValue, { fontFamily: "Inter_700Bold", fontSize: Math.round(16.5 * textScale) }]}>
                  {ettube.cuffed} · {ettube.depth}
                </Text>
                <Text style={[styles.arrestSub, { fontFamily: "Inter_400Regular" }]}>uncuffed {ettube.uncuffed}</Text>
              </View>
              <View style={styles.arrestCell}>
                <Text style={[styles.arrestLabel, { fontFamily: "Inter_600SemiBold" }]}>FLUID BOLUS NS/RL</Text>
                <Text style={[styles.arrestValue, { fontFamily: "Inter_700Bold", fontSize: Math.round(16.5 * textScale) }]}>
                  {cappedBolusMl(20, weightKg)} mL
                </Text>
                <Text style={[styles.arrestSub, { fontFamily: "Inter_400Regular" }]}>20 mL/kg · max 1 L per bolus · reassess · up to 40–60 mL/kg</Text>
              </View>
            </View>
          </View>
        )}

        {/* ── HIGH-QUALITY CPR strip + metronome + code log (2025) ── */}
        {weightValid && (
          <View style={[styles.palsBanner, { backgroundColor: isDark ? "#041B16" : "#FFFFFF", borderColor: isDark ? "#1D5243" : "#E2E8F0" }]}>
            <Text style={[styles.palsTitle, { color: "#DC2626", fontFamily: "Inter_700Bold" }]}>High-Quality CPR — AHA 2025</Text>
            <Text style={{ fontSize: Math.round(12.5 * textScale), lineHeight: 19, color: isDark ? "#C9E8DF" : "#0D1B2A", fontFamily: "Inter_400Regular" }}>
              Rate 100–120/min · Depth ≥ ⅓ of chest (infant ≈ 4 cm · child ≈ 5 cm · max 6 cm){"\n"}
              Full recoil · Interruptions &lt; 10 s · Change compressor every 2 min{"\n"}
              Ratio 15:2 (2 rescuers) · 30:2 (single rescuer){"\n"}
              Advanced airway: continuous compressions + 1 breath every 2–3 s (20–30/min){"\n"}
              Infants: two-thumb encircling or heel of one hand — two-finger technique retired (2025){"\n"}
              Monitor ETCO2 + diastolic BP — DBP targets: ≥ 25 mmHg (infant) · ≥ 30 mmHg (child){"\n"}
              ETCO2: sudden sustained rise → possible ROSC; never stop on a single ETCO2 number alone
            </Text>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
              <TouchableOpacity onPress={toggleMetronome} activeOpacity={0.8} style={{ flex: 1, backgroundColor: metroOn ? "#DC2626" : (isDark ? "#0B352B" : "#F1F5F9"), borderWidth: 1, borderColor: "#DC2626", borderRadius: 10, paddingVertical: 10, alignItems: "center" }}>
                <Text style={{ fontFamily: "Inter_700Bold", fontSize: 13, color: metroOn ? "#FFFFFF" : "#DC2626" }}>{metroOn ? "■ STOP METRONOME" : "▶ METRONOME 110/min"}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
              <TouchableOpacity onPress={logEpi} activeOpacity={0.8} style={{ flex: 1, backgroundColor: "#DC2626", borderRadius: 10, paddingVertical: 12, alignItems: "center" }}>
                <Text style={{ fontFamily: "Inter_800ExtraBold", fontSize: 14, color: "#FFFFFF" }}>EPI GIVEN ✓</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={logShock} activeOpacity={0.8} style={{ flex: 1, backgroundColor: "#B45309", borderRadius: 10, paddingVertical: 12, alignItems: "center" }}>
                <Text style={{ fontFamily: "Inter_800ExtraBold", fontSize: 14, color: "#FFFFFF" }}>SHOCK GIVEN ⚡</Text>
              </TouchableOpacity>
              {codeLog.length > 0 && (
                <TouchableOpacity onPress={() => setCodeLog([])} activeOpacity={0.8} style={{ paddingHorizontal: 12, borderRadius: 10, paddingVertical: 12, alignItems: "center", borderWidth: 1, borderColor: isDark ? "#1D5243" : "#E2E8F0" }}>
                  <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: isDark ? "#83ACA1" : "#64748B" }}>Clear</Text>
                </TouchableOpacity>
              )}
            </View>
            {codeLog.length > 0 && (
              <View style={{ marginTop: 10, backgroundColor: isDark ? "#0B352B" : "#F8FAFC", borderRadius: 10, padding: 10 }}>
                <Text style={{ fontFamily: "Inter_700Bold", fontSize: 12.5, color: isDark ? "#FFFFFF" : "#0D1B2A" }}>
                  CODE LOG — Epi ×{epiGivenCount} · Shocks ×{shockGivenCount} · Elapsed ~{fmtTime(codeElapsed)}
                </Text>
                {codeLog.slice(-6).map((e, i) => (
                  <Text key={i} style={{ fontSize: 12, marginTop: 3, color: isDark ? "#A8B8DC" : "#475569", fontFamily: "Inter_400Regular" }}>
                    {e.at} — {e.kind} {e.detail}
                  </Text>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Printable one-page emergency sheet for this weight */}
        <Pressable
          onPress={() => router.push("/emergency-sheet" as any)}
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            backgroundColor: isDark ? "#0B352B" : "#FFFFFF",
            borderWidth: 1,
            borderColor: "#DC2626",
            borderRadius: 12,
            paddingVertical: 11,
            marginBottom: 12,
          }}
        >
          <Feather name="printer" size={15} color="#DC2626" />
          <Text style={{ color: "#DC2626", fontFamily: "Inter_600SemiBold", fontSize: 13.5 }}>
            Printable Emergency Sheet{weightValid ? ` — ${displayWeightKg.toFixed(1)} kg` : " — set a valid weight first"}
          </Text>
        </Pressable>

        {/* ── Resuscitation pathways, step by step for this weight ── */}
        {weightValid && (
          <View style={[styles.palsBanner, { backgroundColor: isDark ? "#041B16" : "#FFFFFF", borderColor: isDark ? "#1D5243" : "#E2E8F0" }]}>
            <Text style={[styles.palsTitle, { color: "#DC2626", fontFamily: "Inter_700Bold" }]}>Resuscitation Pathways</Text>
            <Text style={{ fontSize: Math.round(11 * textScale), color: isDark ? "#83ACA1" : "#64748B", marginBottom: 10 }}>Reference: aligned with current PALS guidance (2025) · not an AHA product · follow your local protocol</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
              {([
                { k: "vf", l: "VF / pVT" },
                { k: "pea", l: "Asystole / PEA" },
                { k: "brady", l: "Bradycardia" },
                { k: "tachy", l: "Tachycardia" },
                { k: "sepsis", l: "Septic Shock" },
                { k: "postop", l: "★ Post-Op Cardiac" },
              ] as const).map((c) => (
                <TouchableOpacity key={c.k} onPress={() => setPathway(c.k)} activeOpacity={0.8} style={{ paddingHorizontal: 13, paddingVertical: 9, borderRadius: 999, backgroundColor: pathway === c.k ? "#DC2626" : "transparent", borderWidth: 1, borderColor: "#DC2626" }}>
                  <Text style={{ fontFamily: "Inter_700Bold", fontSize: 12.5, color: pathway === c.k ? "#FFFFFF" : "#DC2626" }}>{c.l}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {(() => {
              const epiMg = +Math.min(0.01 * weightKg, 1).toFixed(3);
              const epiMl = roundSmallDose(epiMg * 10);
              const amioMg = Math.min(5 * weightKg, 300);
              const amioSubMg = Math.min(5 * weightKg, 150);
              const lidoMg = Math.min(1 * weightKg, 100);
              const atropMg = +Math.min(Math.max(0.02 * weightKg, 0.1), 0.5).toFixed(2);
              const aden1 = roundSmallDose(Math.min(0.1 * weightKg, 6));
              const aden2 = roundSmallDose(Math.min(0.2 * weightKg, 12));
              const syncLo = Math.min(roundSmallDose(0.5 * weightKg), 200);
              const syncHi = Math.min(roundSmallDose(1 * weightKg), 200);
              const sync2 = Math.min(roundSmallDose(2 * weightKg), 200);
              // Per-line cap note (reaudit3-2 M1): the old note fired only
              // above 100 kg (2 J/kg) and only on two lines, so at 60 kg
              // "Shock 200 J (4 J/kg)" printed with no note although
              // 200 J is 3.3 J/kg there; the 10 J/kg max caps from 21 kg.
              const capNoteFor = (jPerKg: number) => jPerKg * weightKg > 200
                ? ` (capped at 200 J adult max — below ${jPerKg} J/kg at this weight)` : "";
              const capNote = capNoteFor(2);
              const procaMg = Math.min(Math.round(15 * weightKg), 1000);
              const mgLo = Math.min(Math.round(25 * weightKg), 2000);
              const mgHi = Math.min(Math.round(50 * weightKg), 2000);
              const steps: Record<string, string[]> = {
                vf: [
                  `Shock ${defib.unsync1st} J (2 J/kg)${capNoteFor(2)} — then CPR 2 min`,
                  "IV / IO access during CPR — do not interrupt compressions",
                  `Shock ${defib.unsyncSub} J (4 J/kg)${capNoteFor(4)} — then CPR 2 min`,
                  `Epinephrine ${epiMg} mg (${epiMl} mL of 0.1 mg/mL) ASAP — then CPR 2 min`,
                  `Shock ${defib.unsyncSub} J or more (≥ 4 J/kg${capNoteFor(4)} · max ${defib.unsyncMax} J = 10 J/kg${capNoteFor(10)})`,
                  `Amiodarone ${amioMg} mg first dose (max 300 mg); subsequent doses ${amioSubMg} mg (max 150 mg) — or Lidocaine ${lidoMg} mg — then CPR 2 min`,
                  "Repeat the cycle: epinephrine every 3–5 min · treat reversible causes (Hs & Ts below)",
                ],
                pea: [
                  `Epinephrine ${epiMg} mg (${epiMl} mL of 0.1 mg/mL) IV/IO — ASAP, repeat every 3–5 min`,
                  "CPR in 2-min cycles — rhythm + pulse check every 2 min",
                  "IV / IO access — consider advanced airway + waveform capnography",
                  "Find and treat the cause — Hs & Ts below (hypovolemia, hypoxia, hypoglycemia, electrolytes…)",
                  `Fluid bolus ${Math.min(Math.round(20 * weightKg), 1000)} mL NS/RL (20 mL/kg, max 1 L per bolus) if hypovolemia is possible — reassess`,
                ],
                brady: [
                  "HR < 60/min WITH poor perfusion — hypotension, altered consciousness, signs of shock?",
                  "Support airway + give oxygen — ventilate if needed",
                  "Still < 60 with poor perfusion → START CPR",
                  `Epinephrine ${epiMg} mg IV/IO — repeat every 3–5 min (the FIRST drug)`,
                  `Atropine ${atropMg} mg IV/IO — ONLY if increased vagal tone or primary AV block (may repeat once)`,
                  "Consider cardiac pacing · treat causes: hypoxia, hypothermia, toxins, raised ICP",
                ],
                postop: [
                  "THIS PATHWAY IS ONLY FOR PATIENTS WHO HAVE RECENTLY HAD CARDIAC SURGERY (STERNOTOMY) — it differs from standard PALS. CSU-ALS is an ADULT protocol (150 J stacked shocks, DDD 80–100/min, epi 50–100 mcg); paediatric energies/doses below are an EXTRAPOLATION — surgeon/consultant-directed, not a validated paediatric protocol.",
                  "Confirm the arrest: flat arterial line waveform + no pulse. Call the SURGEON and the whole team immediately — 6 roles assigned in advance.",
                  `VF / pVT → 3 STACKED shocks FIRST, BEFORE compressions (if the defibrillator is ready, within 1 minute), at paediatric PALS energies (extrapolated — adult CSU-ALS uses 150 J): ${defib.unsync1st} J (2 J/kg${capNoteFor(2)}) → ${defib.unsyncSub} J (4 J/kg${capNoteFor(4)}) → ${defib.unsyncSub} J`,
                  "Asystole / severe bradycardia → PACING FIRST: connect the epicardial wires to the pacing box, DDD mode, maximum output, rate per consultant (adult CSU-ALS: 80–100/min) — before compressions (if wires are in place).",
                  "PEA → switch pacing OFF and re-check the rhythm (pacing spikes can hide fine VF). Look for reversible causes: ventilator disconnect, tension pneumothorax, TAMPONADE, internal bleeding.",
                  "No ROSC → EMERGENCY RESTERNOTOMY WITHIN 5 MINUTES, at the bedside — it releases tamponade; internal massage, internal defibrillation (much lower energy than external) and epicardial pacing become possible.",
                  `Epinephrine: do NOT give a routine FULL dose (${epiMg} mg at this weight) — once the cause is corrected, severe hypertension can damage new grafts / suture lines. Small titrated doses ONLY on the surgeon's / senior clinician's instruction. WARNING: the adult CSU-ALS increment (50–100 mcg) is a FULL arrest dose for a 5–10 kg child — never apply it unscaled.`,
                  "If compressions are running: target arterial systolic > 60 mmHg — if it is not reached, suspect tamponade or bleeding and move toward resternotomy.",
                  "Even after ROSC the surgeon must stay present — risk of re-bleeding / tamponade. If there is no ROSC, consider ECPR / circulatory support.",
                ],
                tachy: [
                  "Pulse present — cardiopulmonary compromise? (hypotension, altered consciousness, shock)",
                  `UNSTABLE → Synchronized cardioversion ${syncLo}–${syncHi} J (0.5–1 J/kg, max 200 J${capNoteFor(1)}); if no response ${sync2} J (2 J/kg, max 200 J${capNoteFor(2)}). Sedate if possible — do NOT delay the shock`,
                  `STABLE narrow (QRS ≤ 0.09 s) → sinus tachycardia: treat the cause · SVT: vagal maneuvers, then Adenosine ${aden1} mg rapid IV + flush; 2nd dose ${aden2} mg`,
                  `STABLE wide (QRS > 0.09 s) → expert consultation · consider adenosine if regular + monomorphic · Amiodarone ${amioMg} mg over 20–60 min (pulse present: pretreat IV calcium vs hypotension, HL24e)`,
                  `STABLE wide — alternative: Procainamide ${procaMg} mg (15 mg/kg, max 1 g) over 30–60 min — expert advice; do NOT combine with amiodarone`,
                  `TORSADES (polymorphic VT, prolonged QT) → PULSELESS or unstable: UNSYCHRONISED shock ${defib.unsync1st} J (2 J/kg${capNoteFor(2)}) FIRST + CPR, then ${defib.unsyncSub} J (4 J/kg${capNoteFor(4)}) · Magnesium sulfate ${mgLo}–${mgHi} mg (25–50 mg/kg, max 2 g) IV · STOP QT-prolonging drugs, correct K⁺/Mg²⁺/Ca²⁺`,
                  `TORSADES with a pulse and STABLE → Magnesium sulfate ${mgLo}–${mgHi} mg IV first, stop QT-prolonging drugs, correct electrolytes, expert help — shock (unsynchronised, ${defib.unsync1st} J = 2 J/kg first${capNote}) only if it becomes unstable/pulseless; synchronised cardioversion often fails to sync on polymorphic VT`,
                ],
                sepsis: [
                  "Recognise: suspected infection + poor perfusion — tachycardia, capillary refill > 2 s, mottled or cool peripheries, altered mental state; hypotension is a LATE sign",
                  "Blood cultures + start antibiotics within 1 hour — do not delay antibiotics for lines or scans",
                  `Fluid in 10–20 mL/kg aliquots (${Math.min(Math.round(10 * weightKg), 1000)}–${Math.min(Math.round(20 * weightKg), 1000)} mL NS/RL per bolus, max 1 L per aliquot) — REASSESS after each bolus (up to 40–60 mL/kg in the first hour where ICU care is available)`,
                  "Fluid-refractory → start an Epinephrine or Norepinephrine infusion FIRST-LINE (peripheral / IO while central access is obtained) — dopamine only if neither is available",
                  "Escalate to PICU · recheck glucose, lactate and perfusion after every intervention · score severity with the Phoenix Sepsis Score (button below)",
                ],
              };
              return steps[pathway].map((t, i) => (
                <View key={i} style={{ flexDirection: "row", gap: 10, marginBottom: 8 }}>
                  <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: "#DC2626", alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ color: "#FFFFFF", fontFamily: "Inter_800ExtraBold", fontSize: 12 }}>{i + 1}</Text>
                  </View>
                  <Text style={{ flex: 1, fontSize: Math.round(13 * textScale), lineHeight: 19, color: isDark ? "#C9E8DF" : "#0D1B2A", fontFamily: "Inter_500Medium" }}>{t}</Text>
                </View>
              ));
            })()}
            {pathway === "postop" && (
              <Text style={{ fontSize: 11, color: isDark ? "#83ACA1" : "#64748B", fontStyle: "italic", marginTop: 8, lineHeight: 15 }}>
                Reference: EACTS / STS Cardiac Surgery Arrest (CSU-ALS) protocol — ADULT protocol, paediatric use extrapolated · ERC 2025 · PALS 2025 governs paediatric energies/doses
              </Text>
            )}
            {pathway === "sepsis" && (
              <Pressable
                onPress={() => router.push("/tool/phoenix-sepsis" as any)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  borderWidth: 1,
                  borderColor: "#FF4C60",
                  borderRadius: 10,
                  paddingVertical: 10,
                  marginTop: 10,
                }}
              >
                <Feather name="activity" size={15} color="#FF4C60" />
                <Text style={{ color: "#FF4C60", fontFamily: "Inter_600SemiBold", fontSize: 13 }}>
                  Open Phoenix Sepsis Score →
                </Text>
              </Pressable>
            )}
            <Text style={{ fontSize: 11, color: isDark ? "#83ACA1" : "#64748B", fontStyle: "italic", marginTop: 10, lineHeight: 15 }}>
              ERC 2025 differs: 4 J/kg every shock, adrenaline after the 3rd shock, age-banded ventilation rates.
            </Text>
          </View>
        )}

        {/* Patient drug chart (Point 10) */}
        <Pressable
          onPress={() => router.push("/drug-chart" as any)}
          style={{
            flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
            backgroundColor: isDark ? "#0B352B" : "#FFFFFF", borderWidth: 1, borderColor: "#059669",
            borderRadius: 12, paddingVertical: 11, marginBottom: 12,
          }}
        >
          <Feather name="clipboard" size={15} color="#059669" />
          <Text style={{ color: "#059669", fontFamily: "Inter_600SemiBold", fontSize: 13.5 }}>
            Patient Drug Chart — print (from favorites)
          </Text>
        </Pressable>

        {/* Emergency Calculators */}
        <View style={[styles.palsBanner, { backgroundColor: isDark ? "#041B16" : "#FFFFFF", borderColor: isDark ? "#1D5243" : "#E2E8F0" }]}>
          <Text style={[styles.palsTitle, { color: colors.tint, fontFamily: "Inter_700Bold" }]}>
            Emergency Calculators
          </Text>
          <Text style={[styles.calcSource, { color: isDark ? "#83ACA1" : "#64748B", fontFamily: "Inter_400Regular" }]}>
            PALS 2025 (resuscitation) · Harriet Lane 24e Ch.1 (airway/drugs) — folder-derived PCICU content is labelled as such on its own cards
          </Text>

          {/* ET Tube + Airway */}
          <View style={[styles.calcSection, { borderTopColor: isDark ? "#1D5243" : "#F0F4F8" }]}>
            <View style={styles.ettGrid}>
              <View style={[styles.ettBox, { backgroundColor: isDark ? "#0B352B" : "#EBF8FF", borderColor: isDark ? "#1A4F7A" : "#EBF8FF" }]}>
                <Text style={[styles.ettLabel, { color: isDark ? "#5A8FC0" : "#1A4F7A", fontFamily: "Inter_500Medium" }]}>Uncuffed (mm)</Text>
                <Text style={[styles.ettValue, { color: isDark ? "#93C5FD" : "#1A4F7A", fontFamily: "Inter_700Bold" }]}>{ettube.uncuffed}</Text>
              </View>
              <View style={[styles.ettBox, { backgroundColor: isDark ? "#0B352B" : "#F0FFF4", borderColor: isDark ? "#146B35" : "#F0FFF4" }]}>
                <Text style={[styles.ettLabel, { color: isDark ? "#6FCF97" : "#146B35", fontFamily: "Inter_500Medium" }]}>Cuffed (mm)</Text>
                <Text style={[styles.ettValue, { color: isDark ? "#86EFAC" : "#146B35", fontFamily: "Inter_700Bold" }]}>{ettube.cuffed}</Text>
              </View>
              <View style={[styles.ettBox, { backgroundColor: isDark ? "#0B352B" : "#FEE2E2", borderColor: isDark ? "#DC2626" : "#FEE2E2" }]}>
                <Text style={[styles.ettLabel, { color: isDark ? "#FCA5A5" : "#991B1B", fontFamily: "Inter_500Medium" }]}>Depth</Text>
                <Text style={[styles.ettValue, { color: isDark ? "#FECACA" : "#DC2626", fontFamily: "Inter_700Bold" }]}>{ettube.depth}</Text>
              </View>
            </View>
            <View style={styles.airwayRow}>
              <View style={[styles.airwayBadge, { backgroundColor: isDark ? "#1A1F3D" : "#F0F4F8", borderColor: isDark ? "#3D4770" : "#E2E8F0" }]}>
                <Text style={[styles.airwayBadgeLabel, { color: isDark ? "#83ACA1" : "#64748B" }]}>Suction</Text>
                <Text style={[styles.airwayBadgeValue, { color: isDark ? "#FFD700" : "#B45309" }]}>{suctionFr} Fr</Text>
              </View>
              <View style={[styles.airwayBadge, { backgroundColor: isDark ? "#1A1F3D" : "#F0F4F8", borderColor: isDark ? "#3D4770" : "#E2E8F0" }]}>
                <Text style={[styles.airwayBadgeLabel, { color: isDark ? "#83ACA1" : "#64748B" }]}>Blade</Text>
                <Text style={[styles.airwayBadgeValue, { color: isDark ? "#FFD700" : "#B45309" }]}>{blade}</Text>
              </View>
              <View style={[styles.airwayBadge, { backgroundColor: isDark ? "#1A1F3D" : "#F0F4F8", borderColor: isDark ? "#3D4770" : "#E2E8F0" }]}>
                <Text style={[styles.airwayBadgeLabel, { color: isDark ? "#83ACA1" : "#64748B" }]}>LMA</Text>
                <Text style={[styles.airwayBadgeValue, { color: isDark ? "#FFD700" : "#B45309" }]}>{lma === "—" ? "Enter weight" : `Size ${lma}`}</Text>
              </View>
            </View>
            <Text style={{ fontSize: 11.5, color: isDark ? "#83ACA1" : "#64748B", marginTop: 8, lineHeight: 16 }}>{ettube.note} · GUIDE ONLY: suction ≈1.5× ETT ID (Fr, bedside convention, not an HL table), blade by age, LMA by weight (manufacturer bands vary at boundaries), HR bands are broad composites, 1 L bolus cap is an app/protocol cap, 0.5-150 kg / 0-18 yr are app safety gates - anatomy, device and the child govern; keep ± sizes ready</Text>
            <View style={[styles.dopeStrip, { backgroundColor: isDark ? "#1A1F3D" : "#F0F4F8", borderColor: isDark ? "#3D4770" : "#E2E8F0" }]}>
              <Text style={[styles.dopeLabel, { color: isDark ? "#83ACA1" : "#64748B" }]}>DOPE Check</Text>
              <Text style={[styles.dopeText, { color: isDark ? "#83ACA1" : "#64748B" }]}>Displacement · Obstruction · Pneumothorax · Equipment failure</Text>
            </View>
          </View>

          {/* Defibrillator — hard-coded PALS */}
          {weightValid && <View style={[styles.calcSection, { borderTopColor: isDark ? "#1D5243" : "#F0F4F8" }]}>
            <Text style={[styles.calcSectionTitle, { color: isDark ? "#83ACA1" : "#64748B", fontFamily: "Inter_600SemiBold", marginBottom: 10 }]}>
              Defibrillator Energy — {weightKg.toFixed(1)} kg
            </Text>
            <View style={{ gap: 8 }}>
              <View style={[styles.shockBox, { backgroundColor: isDark ? "#0B352B" : "#FEE2E2", borderColor: isDark ? "#DC2626" : "#FCA5A5" }]}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#DC2626" }} />
                  <Text style={[styles.shockType, { color: isDark ? "#FCA5A5" : "#991B1B" }]}>Unsynchronized — VF / pVT</Text>
                </View>
                <View style={{ flexDirection: "row", gap: 12, alignItems: "baseline" }}>
                  <Text style={[styles.shockJoules, { color: isDark ? "#FECACA" : "#DC2626", fontSize: Math.round(18 * textScale) }]}>{defib.unsync1st} J</Text>
                  <Text style={[styles.shockFormula, { color: isDark ? "#FCA5A5" : "#991B1B" }]}>1st = 2 J/kg (max 200)</Text>
                </View>
                <View style={{ flexDirection: "row", gap: 12, alignItems: "baseline", marginTop: 4 }}>
                  <Text style={[styles.shockJoules, { color: isDark ? "#FECACA" : "#DC2626", fontSize: Math.round(18 * textScale) }]}>{defib.unsyncSub} J</Text>
                  <Text style={[styles.shockFormula, { color: isDark ? "#FCA5A5" : "#991B1B" }]}>2nd+ = 4 J/kg (max 200 J adult max, HL24e)</Text>
                </View>
                <View style={{ flexDirection: "row", gap: 12, alignItems: "baseline", marginTop: 4 }}>
                  <Text style={[styles.shockJoules, { color: isDark ? "#FECACA" : "#DC2626", fontSize: Math.round(18 * textScale) }]}>{defib.unsyncMax} J</Text>
                  <Text style={[styles.shockFormula, { color: isDark ? "#FCA5A5" : "#991B1B" }]}>Max = 10 J/kg (max 200 J adult max, HL24e)</Text>
                </View>
              </View>
              <View style={[styles.shockBox, { backgroundColor: isDark ? "#0B352B" : "#FEF3C7", borderColor: isDark ? "#D97706" : "#FCD34D" }]}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#D97706" }} />
                  <Text style={[styles.shockType, { color: isDark ? "#FCD34D" : "#92400E" }]}>Synchronized — SVT / VT with pulse</Text>
                </View>
                <View style={{ flexDirection: "row", gap: 12, alignItems: "baseline" }}>
                  <Text style={[styles.shockJoules, { color: isDark ? "#FDE68A" : "#B45309", fontSize: Math.round(18 * textScale) }]}>{defib.sync1stLo}–{defib.sync1stHi} J</Text>
                  <Text style={[styles.shockFormula, { color: isDark ? "#FCD34D" : "#92400E" }]}>1st = 0.5–1 J/kg (max 200 J adult max)</Text>
                </View>
                <View style={{ flexDirection: "row", gap: 12, alignItems: "baseline", marginTop: 4 }}>
                  <Text style={[styles.shockJoules, { color: isDark ? "#FDE68A" : "#B45309", fontSize: Math.round(18 * textScale) }]}>{defib.syncSub} J</Text>
                  <Text style={[styles.shockFormula, { color: isDark ? "#FCD34D" : "#92400E" }]}>Subsequent = 2 J/kg (max 200 J adult max)</Text>
                </View>
              </View>
            </View>
          </View>}
        </View>

        {/* Critical Drug Cards — grouped: arrest drugs first */}
        {[
          { title: "ARREST — FIRST-LINE DRUGS", arrest: true },
          { title: "MORE EMERGENCY DRUGS", arrest: false },
        ].map((grp) => (
          <View key={grp.title}>
            <Text style={{ fontSize: 12.5, fontFamily: "Inter_700Bold", letterSpacing: 0.5, color: isDark ? "#A8B8DC" : "#4A5568", marginTop: 10, marginBottom: 8 }}>{grp.title}</Text>
            {emergencyCards
              .map((item, idx) => ({ item, idx }))
              .filter(({ item }) => grp.arrest === (item.label.startsWith("Epinephrine") || item.label.startsWith("Amiodarone") || item.label.startsWith("Lidocaine")))
              .map(({ item, idx }) => (
          <View
            key={idx}
            style={[
              styles.emergencyCard,
              {
                backgroundColor: isDark ? "#0B352B" : "#FFFFFF",
                borderLeftColor: item.color,
                borderWidth: isDark ? 1 : 0,
                borderColor: isDark ? "#1D5243" : "transparent",
                borderLeftWidth: 3,
              },
            ]}
          >
            <View style={styles.cardTopCompact}>
              <Text style={[styles.cardLabelCompact, { color: isDark ? "#FFFFFF" : "#0D1B2A", fontFamily: "Inter_600SemiBold" }]}>
                {item.label}
              </Text>
              <View style={[styles.routeTagCompact, { backgroundColor: item.color + "22" }]}>
                <Text style={[styles.routeTagTextCompact, { color: item.color, fontFamily: "Inter_600SemiBold" }]}>{item.route}</Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 6, flexWrap: "wrap" }}>
              <Text style={[styles.cardDoseCompact, { color: item.color, fontFamily: "Inter_800ExtraBold" }]}>{item.dose}</Text>
              {item.doseSub && (
                <Text style={[styles.cardDoseUnitCompact, { color: item.color, fontFamily: "Inter_600SemiBold" }]}>{item.doseSub}</Text>
              )}
            </View>
            {item.exceedsAdultMax && (
              <View style={styles.adultMaxAlert}>
                <Feather name="alert-octagon" size={12} color="#fff" />
                <Text style={[styles.adultMaxAlertText, { fontFamily: "Inter_700Bold" }]}>{item.adultMaxLabel}</Text>
              </View>
            )}
            <Text style={[styles.cardNotesCompact, { color: isDark ? "#83ACA1" : "#8A9BB0", fontFamily: "Inter_400Regular" }]}>
              {item.notes}
            </Text>
            <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
              <StarButton
                isFav={isFav(`emergency-${idx}`)}
                onToggle={() =>
                  toggleFav({
                    id: `emergency-${idx}`,
                    type: "drug",
                    label: item.label,
                    color: item.color,
                    route: item.route,
                  })
                }
                size={16}
                color={item.color}
              />
            </View>
          </View>
            ))}
          </View>
        ))}

        {/* Choking + Neonatal cards */}
        <View style={[styles.palsBanner, { backgroundColor: isDark ? "#041B16" : "#FFFFFF", borderColor: isDark ? "#1D5243" : "#E2E8F0" }]}>
          <Text style={[styles.palsTitle, { color: colors.tint, fontFamily: "Inter_700Bold" }]}>Choking — Foreign-Body Airway Obstruction (BLS 2025)</Text>
          <Text style={{ fontSize: Math.round(12.5 * textScale), lineHeight: 19, color: isDark ? "#C9E8DF" : "#0D1B2A", fontFamily: "Inter_400Regular" }}>
            Conscious infant (&lt; 1 yr): 5 back blows ↔ 5 chest thrusts — repeat. NO abdominal thrusts. NO blind finger sweeps.{"\n"}
            Child ≥ 1 yr: 5 back blows, then 5 abdominal thrusts — alternate until the object clears or the child becomes unconscious.{"\n"}
            If unconscious: start CPR. Look into the mouth before each ventilation — remove the object only if you can see it.
          </Text>
        </View>
        <View style={[styles.palsBanner, { backgroundColor: isDark ? "#041B16" : "#FFFFFF", borderColor: isDark ? "#1D5243" : "#E2E8F0" }]}>
          <Text style={[styles.palsTitle, { color: colors.tint, fontFamily: "Inter_700Bold" }]}>Neonatal Corner — NRP</Text>
          <Text style={{ fontSize: Math.round(12.5 * textScale), lineHeight: 19, color: isDark ? "#C9E8DF" : "#0D1B2A", fontFamily: "Inter_400Regular" }}>
            Warm · dry · stimulate. HR &lt; 100 → PPV (room air for term babies). HR &lt; 60 despite 30 s of effective PPV → chest compressions.{"\n"}
            Compressions : Ventilation = 3 : 1 (90 + 30 = 120 events/min) · 100% O2 during compressions.{"\n"}
            Epinephrine IV/IO 0.02–0.03 mg/kg (0.2–0.3 mL/kg of 0.1 mg/mL) if HR stays &lt; 60 — repeat every 3–5 min.{"\n"}
            Volume: NS 10 mL/kg if blood loss or shock. Pre-ductal SpO2 targets: 1 min 60–65% · 3 min 70–75% · 5 min 80–85% · 10 min 85–95%.
          </Text>
        </View>

        {/* Hs & Ts */}
        <View style={[styles.palsBanner, { backgroundColor: isDark ? "#041B16" : "#FFFFFF", borderColor: isDark ? "#1D5243" : "#E2E8F0" }]}>
          <Text style={[styles.palsTitle, { color: colors.tint, fontFamily: "Inter_700Bold" }]}>Hs & Ts — Reversible Causes</Text>
          <View style={styles.htGrid}>
            <View style={[styles.htCol, { backgroundColor: isDark ? "#0B352B" : "#F0FFF4", borderColor: isDark ? "#146B35" : "#D1FAE5" }]}>
              <Text style={[styles.htColTitle, { color: isDark ? "#86EFAC" : "#146B35" }]}>H's</Text>
              {HsItems.map((h, i) => (
                <TouchableOpacity key={i} onPress={() => toggleH(i)} style={styles.htRow} activeOpacity={0.7}>
                  <View style={[styles.htCheckbox, { backgroundColor: hsChecked[i] ? (isDark ? "#146B35" : "#16A34A") : "transparent", borderColor: isDark ? "#6FCF97" : "#16A34A" }]}>
                    {hsChecked[i] && <Feather name="check" size={10} color="#FFFFFF" />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.htLabel, { color: isDark ? "#FFFFFF" : "#0D1B2A" }]}>{h.label}</Text>
                    <Text style={[styles.htAction, { color: isDark ? "#83ACA1" : "#64748B" }]}>{h.action}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
            <View style={[styles.htCol, { backgroundColor: isDark ? "#0B352B" : "#FEF2F2", borderColor: isDark ? "#7F1D1D" : "#FECACA" }]}>
              <Text style={[styles.htColTitle, { color: isDark ? "#FCA5A5" : "#991B1B" }]}>T's</Text>
              {TsItems.map((t, i) => (
                <TouchableOpacity key={i} onPress={() => toggleT(i)} style={styles.htRow} activeOpacity={0.7}>
                  <View style={[styles.htCheckbox, { backgroundColor: tsChecked[i] ? (isDark ? "#7F1D1D" : "#DC2626") : "transparent", borderColor: isDark ? "#FCA5A5" : "#DC2626" }]}>
                    {tsChecked[i] && <Feather name="check" size={10} color="#FFFFFF" />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.htLabel, { color: isDark ? "#FFFFFF" : "#0D1B2A" }]}>{t.label}</Text>
                    <Text style={[styles.htAction, { color: isDark ? "#83ACA1" : "#64748B" }]}>{t.action}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* ── After ROSC targets ── */}
        <View style={[styles.palsBanner, { backgroundColor: isDark ? "#041B16" : "#FFFFFF", borderColor: isDark ? "#1D5243" : "#E2E8F0" }]}>
          <Text style={[styles.palsTitle, { color: "#16A34A", fontFamily: "Inter_700Bold" }]}>After ROSC — Post-Arrest Targets</Text>
          <Text style={{ fontSize: Math.round(12.5 * textScale), lineHeight: 19, color: isDark ? "#C9E8DF" : "#0D1B2A", fontFamily: "Inter_400Regular" }}>
            SpO2 94–98% — avoid hypoxia AND hyperoxia.{"\n"}
            Blood pressure: keep SBP and MAP above the 10th percentile for age (AHA 2025 post-arrest target) — {ageInputIsValid ? `the PALS hypotension threshold for this age is ${targetVitals.minSBP} mmHg; treat below it.` : "AGE NOT ENTERED — no single threshold applies: PALS hypotension is SBP <60 neonate (<1 mo) · <70 infant (1–12 mo) · <70 + 2×age in years (1–10 yr) · <90 (>10 yr). Enter the age above for this child's threshold."} Continuous arterial BP monitoring if available.{"\n"}
            Temperature: prevent fever — keep ≤ 37.5°C.{"\n"}
            Ventilation: normocapnia — PaCO2 / ETCO2 35–45 mmHg. Do not hyperventilate.{"\n"}
            Glucose: check early — treat hypoglycemia.{"\n"}
            Continuous ECG · BP · SpO2 · ETCO2 monitoring — watch for seizures (consider EEG).
          </Text>
        </View>

        <ProfessionalFooter />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hamburgerBtn: { width: 48, height: 48, borderRadius: 18, alignItems: "center", justifyContent: "center", flexShrink: 0, marginRight: 4, backgroundColor: "rgba(255,255,255,0.15)" },
  header: { paddingHorizontal: 16, paddingBottom: 14 },
  headerTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  headerTitle: { fontSize: 20, color: "#FFFFFF", letterSpacing: -0.5 },
  nightToggle: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(0,0,0,0.25)", borderRadius: 16, paddingHorizontal: 12, minHeight: 48 },
  nightToggleText: { fontSize: 12, color: "rgba(255,255,255,0.85)" },
  headerSubtitle: { fontSize: 13, color: "rgba(255,255,255,0.75)", marginBottom: 10 },
  warningBanner: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(0,0,0,0.25)", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  warningText: { fontSize: 12, color: "#FFFFFF" },

  pinnedSection: { borderBottomWidth: 1, paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  // Row of the two input blocks — each block is its own isolated flex column, never overlaps its neighbor
  inputRow: { gap: 12 },
  inputWrap: {
    flex: 1,
    minWidth: 0,
    flexBasis: 0,
    minHeight: 60,
    zIndex: 1,
    position: "relative",
  },
  inputWrapFull: { width: "100%", flex: 0, flexBasis: "auto" },

  // Label above each input group
  inputFieldLabel: { fontSize: 10, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 },
  weightInputError: {
    color: "#B91C1C",
    fontSize: 11,
    fontWeight: "800",
    lineHeight: 16,
    marginTop: 5,
  },
  weightInputWarning: {
    color: "#B45309",
    fontSize: 11,
    fontWeight: "700",
    lineHeight: 16,
    marginTop: 5,
  },

  // Number box + pill toggle: fixed-height row, never wraps so the two never stack on top of each other
  inputWithToggle: { flexDirection: "row", alignItems: "stretch", gap: 8, minHeight: 44, width: "100%" },

  // The number input box — solid opaque background + its own stacking context so text is always on top
  inputBox: {
    flex: 1,
    minWidth: 0,
    flexBasis: 0,
    flexShrink: 1,
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 0,
    minHeight: 44,
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
    zIndex: 2,
    position: "relative",
  },

  // Pill container: horizontal KG|LBS or YRS|MO side-by-side, fixed width so it never gets squeezed into the input box
  segPill: {
    flexDirection: "row",
    borderRadius: 10,
    overflow: "hidden",
    flexShrink: 0,
    zIndex: 2,
    position: "relative",
  },

  // Thin divider between the two pill options
  segDivider: { width: 1 },

  // Each pill option — minimum 44×44 for thumb safety
  segOption: { minWidth: 48, minHeight: 44, paddingHorizontal: 10, alignItems: "center", justifyContent: "center" },

  // Active states — teal for weight, indigo for age
  segOptionActiveBlue: { backgroundColor: "#0D9488" },
  segOptionActiveIndigo: { backgroundColor: "#6366F1" },

  // Text inside each pill option
  segOptionText: { fontSize: 12, fontWeight: "800", letterSpacing: 0.5 },

  // Status Bar
  statusBar: { flexDirection: "row", alignItems: "center", borderRadius: 12, borderWidth: 1, padding: 6, gap: 6 },
  statusTimer: { flex: 1, borderRadius: 10, borderWidth: 1, paddingVertical: 6, paddingHorizontal: 4, alignItems: "center", justifyContent: "center", minHeight: 52 },
  statusTimerLabel: { fontSize: 10, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase" },
  statusTimerValue: { fontSize: 22, fontWeight: "900", letterSpacing: -0.5 },
  statusAlert: { fontSize: 16, fontWeight: "900", color: "#DC2626", textAlign: "center" },
  statusAlertEpi: { fontSize: 16, fontWeight: "900", color: "#DC2626", textAlign: "center" },
  statusBtn: { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 14, alignItems: "center", justifyContent: "center" },
  statusBtnText: { color: "#FFF", fontSize: 13, fontWeight: "900", letterSpacing: 0.5 },
  statusChips: { flexDirection: "row", gap: 4, alignItems: "center" },
  statusChip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: "#7C3AED" },
  statusChipActive: { backgroundColor: "#7C3AED", borderColor: "#7C3AED" },
  statusChipText: { fontSize: 11, fontWeight: "700", color: "#7C3AED" },
  statusChipTextActive: { color: "#FFF" },

  mismatchBanner: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 8, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 7 },
  mismatchText: { fontSize: 12, fontWeight: "700", flex: 1 },

  // Post-Code Checklist
  postCodeCard: { borderRadius: 12, borderWidth: 1, padding: 10 },
  postCodeHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  postCodeTitle: { fontSize: 13, fontWeight: "700", flex: 1 },
  postCodeRow: { flexDirection: "row", alignItems: "flex-start", gap: 6, paddingVertical: 2 },

  scrollContent: { padding: 12, gap: 8 },

  // Drug cards
  emergencyCard: { borderRadius: 12, padding: 10, shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2, gap: 4, marginBottom: 6 },
  cardTopCompact: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 },
  cardLabelCompact: { fontSize: 12, flex: 1, lineHeight: 16 },
  routeTagCompact: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, alignSelf: "flex-start" },
  routeTagTextCompact: { fontSize: 9, letterSpacing: 0.3 },
  cardDoseCompact: { fontSize: 24, letterSpacing: -0.5 },
  cardDoseUnitCompact: { fontSize: 14 },
  cardNotesCompact: { fontSize: 11, lineHeight: 14 },
  adultMaxAlert: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#B91C1C", borderRadius: 6, paddingHorizontal: 8, paddingVertical: 5 },
  adultMaxAlertText: { fontSize: 10, color: "#FFFFFF", flex: 1, letterSpacing: 0.1 },

  // Equipment
  arrestStrip: { borderRadius: 14, padding: 14, borderWidth: 1.5, marginBottom: 10 },
  arrestTitle: { color: "#FCA5A5", fontSize: 12.5, letterSpacing: 0.6, marginBottom: 10 },
  arrestGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  arrestCell: { width: "47%", backgroundColor: "#991B1B", borderRadius: 10, padding: 10 },
  arrestLabel: { color: "#FECACA", fontSize: 10.5, letterSpacing: 0.4, marginBottom: 3 },
  arrestValue: { color: "#FFFFFF", fontSize: 16.5 },
  arrestSub: { color: "#FCA5A5", fontSize: 11, marginTop: 2 },
  palsBanner: { borderRadius: 14, padding: 14, borderWidth: 1, shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2, marginBottom: 6 },
  palsTitle: { fontSize: 15, marginBottom: 10 },
  calcSource: { fontSize: 11, marginBottom: 10, marginTop: -6, letterSpacing: 0.3 },
  calcSection: { borderTopWidth: 1, marginTop: 8, paddingTop: 8 },
  calcSectionTitle: { fontSize: 12, letterSpacing: 0.3 },
  ettGrid: { flexDirection: "row", gap: 8 },
  ettBox: { flex: 1, borderRadius: 10, padding: 10, alignItems: "center", gap: 4, borderWidth: 1 },
  ettLabel: { fontSize: 10 },
  ettValue: { fontSize: 15, textAlign: "center" },
  airwayRow: { flexDirection: "row", gap: 6, marginTop: 8 },
  airwayBadge: { flex: 1, borderRadius: 8, borderWidth: 1, paddingVertical: 8, paddingHorizontal: 4, alignItems: "center" },
  airwayBadgeLabel: { fontSize: 10, fontWeight: "600", marginBottom: 2 },
  airwayBadgeValue: { fontSize: 13, fontWeight: "700" },
  dopeStrip: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 8, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6, marginTop: 8, flexWrap: "wrap" },
  dopeLabel: { fontSize: 10, fontWeight: "700" },
  dopeText: { fontSize: 10, fontWeight: "500" },
  shockBox: { borderRadius: 10, borderWidth: 1, padding: 10, gap: 2 },
  shockType: { fontSize: 12, fontWeight: "700" },
  shockJoules: { fontSize: 18, fontWeight: "700" },
  shockFormula: { fontSize: 10, fontWeight: "500" },

  // Hs & Ts
  htGrid: { flexDirection: "row", gap: 8 },
  htCol: { flex: 1, borderRadius: 10, borderWidth: 1, padding: 10, gap: 6 },
  htColTitle: { fontSize: 12, fontWeight: "700" },
  htRow: { flexDirection: "row", alignItems: "flex-start", gap: 6, paddingVertical: 2 },
  htCheckbox: { width: 18, height: 18, borderRadius: 4, borderWidth: 1.5, alignItems: "center", justifyContent: "center", marginTop: 1 },
  htLabel: { fontSize: 11, fontWeight: "600", lineHeight: 15 },
  htAction: { fontSize: 9, fontWeight: "500", lineHeight: 13, marginTop: 1 },
});
