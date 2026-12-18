/**
 * Vent Calculations tool (Ventilation hub) — every standard ventilator
 * formula, computed live from entered values. Formulas verified
 * against The PICU Handbook respiratory-formulas chapter
 * (AccessPediatrics), StatPearls dead-space chapter, the Physiol Meas
 * respiratory-mechanics review and ESICM monitoring material —
 * sources are printed on the card and in lib/ventCalc.ts.
 */
import React, { useState } from "react";
import { Text, View } from "react-native";

import { CCard, CInput, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { useWeight, useSyncedWeightText, usePatientChangeReset } from "@/context/WeightContext";
import { enteredImplausibleWarning, inPlausibleRange, strictNumber } from "@/lib/plausibility";
import {
  airwayResistance,
  alveolarVentL,
  anatomicDeadSpaceMl,
  dynamicCompliance,
  ieFromRateTi,
  inspiratoryFlowLs,
  meanAirwayPressure,
  minuteVentL,
  oxygenationIndex,
  pfRatio,
  ppeakPressureControl,
  rsbi,
  staticCompliance,
  tiFromFlow,
  vdVtRatio,
  ventCrossFieldWarnings,
} from "@/lib/ventCalc";

const ACCENT = "#2563EB";

function Row({ label, value, isDark }: { label: string; value: string; isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <View style={{ flexDirection: "row", gap: 8, paddingVertical: 4, borderTopWidth: 1, borderTopColor: p.border }}>
      <Text style={{ flex: 1.25, fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp }}>{label}</Text>
      <Text style={{ flex: 1, fontSize: Math.round(12.5 * ts), color: p.tm }}>{value}</Text>
    </View>
  );
}

function Num({ label, v, set, isDark }: { label: string; v: string; set: (x: string) => void; isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: Math.round(11.5 * ts), fontWeight: "700", color: p.tm, marginBottom: 4 }}>{label}</Text>
      <CInput isDark={isDark} value={v} onChange={set} />
    </View>
  );
}

export function VentCalcTool({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  // No seeded example patient (loop8-2 M4): fields start blank,
  // weight prefills/syncs from the confirmed patient only.
  const { weight: ctxWeight, weightConfirmed: ctxWeightConfirmed } = useWeight();
  const [weight, setWeight] = useState(ctxWeightConfirmed ? String(ctxWeight) : "");
  useSyncedWeightText(setWeight);
  const [vt, setVt] = useState("");
  const [rate, setRate] = useState("");
  const [pinsp, setPinsp] = useState("");
  const [peep, setPeep] = useState("");
  const [pplat, setPplat] = useState("");
  const [ti, setTi] = useState("");
  const [fio2, setFio2] = useState("");
  const [pao2, setPao2] = useState("");
  usePatientChangeReset(() => {
    setVt(""); setRate(""); setPinsp(""); setPeep(""); setPplat("");
    setTi(""); setFio2(""); setPao2("");
  });

  // Strict parse + plausibility per field (M4): "10abc"/"1e2" never
  // compute; 1000 kg never gives dead space 2000 mL.
  const gated = (x: string, lo: number, hi: number) => {
    const v = strictNumber(x);
    return inPlausibleRange(v, lo, hi) ? v : 0;
  };
  const W = gated(weight, 0.5, 150), VT = gated(vt, 5, 1500), F = gated(rate, 5, 80);
  const PINSP = gated(pinsp, 0, 50), PEEP = gated(peep, 0, 30), PPLAT = gated(pplat, 0, 60);
  const TI = gated(ti, 0.2, 3), PAO2 = gated(pao2, 10, 700);
  const fio2Raw = strictNumber(fio2);
  const fio2Invalid = fio2.trim() !== "" && !(fio2Raw >= 0.21 && fio2Raw <= 1);
  const FIO2 = fio2Raw >= 0.21 && fio2Raw <= 1 ? fio2Raw : 0;
  // Entered-and-plausible per pressure field (loop11-2 M1): blank
  // PEEP is NOT a measured 0, and an implausible entry (gated to 0)
  // must not feed cross-field math as a real 0 either.
  const pinspOk = pinsp.trim() !== "" && inPlausibleRange(strictNumber(pinsp), 0, 50);
  const peepOk = peep.trim() !== "" && inPlausibleRange(strictNumber(peep), 0, 30);
  const pplatOk = pplat.trim() !== "" && inPlausibleRange(strictNumber(pplat), 0, 60);
  const ieOk = F > 0 && TI > 0 && TI < 60 / F;
  const mapOk = ieOk && pinspOk && peepOk;
  const crossWarnings = ventCrossFieldWarnings({
    weightKg: W || undefined, vtMl: VT || undefined,
    pinsp: pinspOk ? PINSP : undefined, peep: peepOk ? PEEP : undefined,
    // M1: pplat/totalPeep/map were never passed — Pplat > PIP and
    // driving <= 0 printed without the lib's warnings.
    pplat: pplatOk ? PPLAT : undefined,
    totalPeep: peepOk ? PEEP : undefined,
    map: mapOk ? meanAirwayPressure(ppeakPressureControl(PINSP, PEEP), PEEP, TI, ieFromRateTi(F, TI).teSec) : undefined,
    fio2Fraction: FIO2 || undefined, pao2: PAO2 || undefined,
  });
  const pfImpossible = crossWarnings.some((m) => m.startsWith("P/F") || m.startsWith("PaO₂"));
  const warnings = [
    enteredImplausibleWarning("Weight", weight, 0.5, 150, " kg"),
    enteredImplausibleWarning("Vt", vt, 5, 1500, " mL"),
    enteredImplausibleWarning("Rate", rate, 5, 80, " /min"),
    enteredImplausibleWarning("Pinsp", pinsp, 0, 50, " cmH₂O"),
    enteredImplausibleWarning("PEEP", peep, 0, 30, " cmH₂O"),
    enteredImplausibleWarning("Pplat", pplat, 0, 60, " cmH₂O"),
    enteredImplausibleWarning("Ti", ti, 0.2, 3, " s"),
    enteredImplausibleWarning("PaO₂", pao2, 10, 700, " mmHg"),
  ].filter((x): x is string => x !== null);
  const has = (...vals: number[]) => vals.every((v) => v > 0);
  const dash = "— enter plausible inputs above";
  const ppeak = ppeakPressureControl(PINSP, PEEP);
  const ie = ieFromRateTi(F, TI);
  const map = meanAirwayPressure(ppeak, PEEP, TI, ie.teSec);
  const vd = anatomicDeadSpaceMl(W);
  const flow = inspiratoryFlowLs(VT, TI);

  return (
    <View style={{ gap: 12 }}>
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Vent Calculations — Inputs (this patient; nothing is prefilled except the confirmed weight)</CTitle>
        <View style={{ gap: 9 }}>
          <View style={{ flexDirection: "row", gap: 9 }}>
            <Num label="Weight (kg)" v={weight} set={setWeight} isDark={isDark} />
            <Num label="Vt (mL)" v={vt} set={setVt} isDark={isDark} />
            <Num label="Rate f (/min)" v={rate} set={setRate} isDark={isDark} />
          </View>
          <View style={{ flexDirection: "row", gap: 9 }}>
            <Num label="Pinsp (above PEEP)" v={pinsp} set={setPinsp} isDark={isDark} />
            <Num label="PEEP (cmH₂O)" v={peep} set={setPeep} isDark={isDark} />
            <Num label="Pplat (cmH₂O)" v={pplat} set={setPplat} isDark={isDark} />
          </View>
          <View style={{ flexDirection: "row", gap: 9 }}>
            <Num label="Ti (s)" v={ti} set={setTi} isDark={isDark} />
            <Num label="FiO₂ (0.21–1)" v={fio2} set={setFio2} isDark={isDark} />
            <Num label="PaO₂ (mmHg)" v={pao2} set={setPao2} isDark={isDark} />
          </View>
          {[...warnings, ...crossWarnings].map((msg) => (
            <Text key={msg} style={{ color: "#DC2626", fontWeight: "700", fontSize: Math.round(12 * ts), marginTop: 8 }}>⚠ {msg}</Text>
          ))}
        </View>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Calculated — Live</CTitle>
        <Row isDark={isDark} label="Ppeak (pressure control) = Pinsp + PEEP" value={pinspOk && peepOk ? `${PINSP} + ${PEEP} = ${ppeak} cmH₂O${ppeak > 40 ? " ⚠ VERY HIGH — verify Pinsp/PEEP" : ""}${W && VT ? ` · Vt ${(VT / W).toFixed(1)} mL/kg${VT / W > 10 ? " ⚠ ABOVE 10 mL/kg" : ""}` : ""}` : dash} />
        <Row isDark={isDark} label="Minute ventilation = f × Vt ÷ 1000" value={has(F, VT) ? `${minuteVentL(F, VT).toFixed(2)} L/min` : dash} />
        <Row isDark={isDark} label="Anatomic dead space ≈ 2 mL/kg" value={has(W) ? `${vd.toFixed(0)} mL${has(VT) ? ` · Vd/Vt ${vdVtRatio(vd, VT).toFixed(2)}` : ""}` : dash} />
        <Row isDark={isDark} label="Alveolar MV = (Vt − Vd) × f ÷ 1000" value={has(F, VT, W) ? (VT <= vd ? "— Vt at/below dead space: alveolar MV invalid, re-check Vt/weight" : `${alveolarVentL(F, VT, vd).toFixed(2)} L/min`) : dash} />
        <Row isDark={isDark} label="Cycle = 60 ÷ f · Te = cycle − Ti · I:E" value={ieOk ? `${ie.cycleSec.toFixed(2)} s · Te ${ie.teSec.toFixed(2)} s · ${ie.text}` : dash} />
        <Row isDark={isDark} label="MAP = Ti/(Ti+Te) × (Ppeak − PEEP) + PEEP" value={mapOk ? `${map.toFixed(1)} cmH₂O` : dash} />
        <Row isDark={isDark} label="Static compliance = Vt ÷ (Pplat − PEEP)" value={has(VT) && pplatOk && peepOk && PPLAT > PEEP && !(pinspOk && PPLAT > ppeak) ? `${staticCompliance(VT, PPLAT, PEEP).toFixed(1)} mL/cmH₂O` : dash} />
        <Row isDark={isDark} label="Dynamic compliance = Vt ÷ (Ppeak − PEEP)" value={has(VT) && pinspOk && PINSP > 0 ? `${dynamicCompliance(VT, PINSP + PEEP, PEEP).toFixed(1)} mL/cmH₂O` : dash} />
        <Row isDark={isDark} label="Inspiratory flow = Vt ÷ Ti" value={has(VT, TI) ? `${flow.toFixed(2)} L/s · Ti at this flow = ${tiFromFlow(VT, flow).toFixed(2)} s` : dash} />
        {/* Resistance gated on Pplat > PEEP like static (loop12-2 M2): impossible Pplat ≤ PEEP (incl. entered 0) prints no number. */}
        <Row isDark={isDark} label="Resistance = (Ppeak − Pplat) ÷ flow" value={has(VT, TI) && pinspOk && peepOk && pplatOk && ppeak > PPLAT && PPLAT > PEEP ? `${airwayResistance(ppeak, PPLAT, flow).toFixed(1)} cmH₂O/L/s` : dash} />
        <Row isDark={isDark} label="Oxygenation index = MAP × FiO₂ × 100 ÷ PaO₂" value={fio2Invalid ? "FiO₂ must be a fraction 0.21–1 (not %)" : pfImpossible ? "— impossible PaO₂/FiO₂ combination, verdict withheld" : mapOk && has(FIO2, PAO2) ? `${oxygenationIndex(map, FIO2, PAO2).toFixed(1)}` : dash} />
        <Row isDark={isDark} label="P/F ratio = PaO₂ ÷ FiO₂" value={fio2Invalid ? "FiO₂ must be a fraction 0.21–1 (not %)" : pfImpossible ? "— impossible PaO₂/FiO₂ combination, verdict withheld" : has(FIO2, PAO2) ? `${pfRatio(PAO2, FIO2).toFixed(0)}` : dash} />
        <Row isDark={isDark} label="RSBI = f ÷ Vt (L) — weaning context only" value={has(F, VT) ? `${rsbi(F, VT / 1000).toFixed(0)} /min/L (measured on spontaneous breathing; shown for context)` : dash} />
        <View style={{ marginTop: 10 }}>
          <CRef isDark={isDark}>
            Sources: The PICU Handbook — Respiratory Formulas and Parameters (AccessPediatrics / McGraw Hill);
            StatPearls, Anatomy, Anatomic Dead Space (NCBI); Physiol Meas 2017 respiratory-mechanics review;
            ESICM respiratory monitoring; OI as used in this app&apos;s Ventilator module (PALICC). Reference
            calculations — verify at the bedside. Compliance/resistance assume a PASSIVE patient (no spontaneous effort) and a true plateau pressure. RSBI is an adult weaning index, context only in children.
          </CRef>
        </View>
      </CCard>
    </View>
  );
}
