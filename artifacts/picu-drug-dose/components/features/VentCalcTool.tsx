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
  const [weight, setWeight] = useState("10");
  const [vt, setVt] = useState("70");
  const [rate, setRate] = useState("25");
  const [pinsp, setPinsp] = useState("15");
  const [peep, setPeep] = useState("5");
  const [pplat, setPplat] = useState("18");
  const [ti, setTi] = useState("0.8");
  const [fio2, setFio2] = useState("0.5");
  const [pao2, setPao2] = useState("90");

  const n = (x: string) => {
    const v = parseFloat(x);
    return Number.isFinite(v) ? v : 0;
  };
  const W = n(weight), VT = n(vt), F = n(rate), PINSP = n(pinsp), PEEP = n(peep), PPLAT = n(pplat), TI = n(ti), FIO2 = n(fio2), PAO2 = n(pao2);
  const ppeak = ppeakPressureControl(PINSP, PEEP);
  const ie = ieFromRateTi(F, TI);
  const map = meanAirwayPressure(ppeak, PEEP, TI, ie.teSec);
  const vd = anatomicDeadSpaceMl(W);
  const flow = inspiratoryFlowLs(VT, TI);

  return (
    <View style={{ gap: 12 }}>
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Vent Calculations — Inputs</CTitle>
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
        </View>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Calculated — Live</CTitle>
        <Row isDark={isDark} label="Ppeak (pressure control) = Pinsp + PEEP" value={`${PINSP} + ${PEEP} = ${ppeak} cmH₂O`} />
        <Row isDark={isDark} label="Minute ventilation = f × Vt ÷ 1000" value={`${minuteVentL(F, VT).toFixed(2)} L/min`} />
        <Row isDark={isDark} label="Anatomic dead space ≈ 2 mL/kg" value={`${vd.toFixed(0)} mL · Vd/Vt ${vdVtRatio(vd, VT).toFixed(2)}`} />
        <Row isDark={isDark} label="Alveolar MV = (Vt − Vd) × f ÷ 1000" value={`${alveolarVentL(F, VT, vd).toFixed(2)} L/min`} />
        <Row isDark={isDark} label="Cycle = 60 ÷ f · Te = cycle − Ti · I:E" value={`${ie.cycleSec.toFixed(2)} s · Te ${ie.teSec.toFixed(2)} s · ${ie.text}`} />
        <Row isDark={isDark} label="MAP = Ti/(Ti+Te) × (Ppeak − PEEP) + PEEP" value={`${map.toFixed(1)} cmH₂O`} />
        <Row isDark={isDark} label="Static compliance = Vt ÷ (Pplat − PEEP)" value={`${staticCompliance(VT, PPLAT, PEEP).toFixed(1)} mL/cmH₂O`} />
        <Row isDark={isDark} label="Dynamic compliance = Vt ÷ (Ppeak − PEEP)" value={`${dynamicCompliance(VT, ppeak, PEEP).toFixed(1)} mL/cmH₂O`} />
        <Row isDark={isDark} label="Inspiratory flow = Vt ÷ Ti" value={`${flow.toFixed(2)} L/s · Ti at this flow = ${tiFromFlow(VT, flow).toFixed(2)} s`} />
        <Row isDark={isDark} label="Resistance = (Ppeak − Pplat) ÷ flow" value={`${airwayResistance(ppeak, PPLAT, flow).toFixed(1)} cmH₂O/L/s`} />
        <Row isDark={isDark} label="Oxygenation index = MAP × FiO₂ × 100 ÷ PaO₂" value={`${oxygenationIndex(map, FIO2, PAO2).toFixed(1)}`} />
        <Row isDark={isDark} label="P/F ratio = PaO₂ ÷ FiO₂" value={`${pfRatio(PAO2, FIO2).toFixed(0)}`} />
        <Row isDark={isDark} label="RSBI = f ÷ Vt (L) — weaning context only" value={`${rsbi(F, VT / 1000).toFixed(0)} /min/L (measured on spontaneous breathing; shown for context)`} />
        <View style={{ marginTop: 10 }}>
          <CRef isDark={isDark}>
            Sources: The PICU Handbook — Respiratory Formulas and Parameters (AccessPediatrics / McGraw Hill);
            StatPearls, Anatomy, Anatomic Dead Space (NCBI); Physiol Meas 2017 respiratory-mechanics review;
            ESICM respiratory monitoring; OI as used in this app&apos;s Ventilator module (PALICC). Reference
            calculations — verify at the bedside.
          </CRef>
        </View>
      </CCard>
    </View>
  );
}
