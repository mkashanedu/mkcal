/**
 * Lab Scan — derived calculations screen.
 *
 * Every formula is implemented in lib/labCalc.ts with its published source;
 * the formula and source are printed next to each result here. Fields are
 * pre-filled from the session's confirmed results when available, and every
 * field stays editable — the clinician sees exactly what went in.
 */
import React, { useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { CCard, CChip, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import {
  aaGradient, alveolarPO2, calculatedOsmolality, correctedCalcium, correctedSodium,
  egfrCkdEpi2021, egfrSchwartz, expectedAaGradient, fmtNum, osmolarGap, ureaToBun,
} from "@/lib/labCalc";
import { lt } from "@/lib/labI18n";
import { LabLang } from "@/lib/labStore";

const ACCENT = "#0D9488";

/** seed keys (analyte ids resolved across panels by the parent) */
export interface CalcSeed {
  ca?: number; albumin?: number; na?: number; glucose?: number; urea?: number;
  osmolality?: number; paco2?: number; pao2?: number; creat?: number;
}

function Field({ isDark, label, value, onChange, placeholder }: {
  isDark: boolean; label: string; value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <View style={{ flex: 1, minWidth: 100 }}>
      <Text style={{ fontSize: Math.round(11.5 * ts), fontWeight: "700", color: p.tm, marginBottom: 4 }}>{label}</Text>
      <TextInput
        style={{
          color: p.tp, backgroundColor: p.inputBg, borderColor: p.border, borderWidth: 1, borderRadius: 10,
          paddingHorizontal: 10, paddingVertical: 10, fontSize: Math.round(15 * ts), fontWeight: "600",
        }}
        value={value}
        onChangeText={onChange}
        keyboardType="decimal-pad"
        placeholder={placeholder}
        placeholderTextColor={p.tm}
      />
    </View>
  );
}

function Result({ isDark, text }: { isDark: boolean; text: string }) {
  const ts = useTs();
  return (
    <Text style={{ fontSize: Math.round(14.5 * ts), fontWeight: "800", color: ACCENT, marginTop: 10 }}>{text}</Text>
  );
}

function Formula({ isDark, text }: { isDark: boolean; text: string }) {
  const ts = useTs();
  const p = palette(isDark);
  return <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, lineHeight: Math.round(16 * ts), marginTop: 3 }}>{text}</Text>;
}

const s = (v?: number) => (v === undefined ? "" : String(v));
const num = (v: string) => {
  const n = parseFloat(v.replace(",", "."));
  return Number.isNaN(n) ? undefined : n;
};

export function LabCalcPanel({ isDark, lang, seed, onBack }: {
  isDark: boolean; lang: LabLang; seed: CalcSeed; onBack: () => void;
}) {
  const ts = useTs();
  const [ca, setCa] = useState(s(seed.ca));
  const [albumin, setAlbumin] = useState(s(seed.albumin));
  const [na, setNa] = useState(s(seed.na));
  const [glucose, setGlucose] = useState(s(seed.glucose));
  const [urea, setUrea] = useState(s(seed.urea));
  const [bun, setBun] = useState("");
  const [measOsm, setMeasOsm] = useState(s(seed.osmolality));
  const [ethanol, setEthanol] = useState("");
  const [fio2Pct, setFio2Pct] = useState("21");
  const [paco2, setPaco2] = useState(s(seed.paco2));
  const [pao2, setPao2] = useState(s(seed.pao2));
  const [ageYears, setAgeYears] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [creat, setCreat] = useState(s(seed.creat));
  const [female, setFemale] = useState<boolean | null>(null);

  const caN = num(ca), albN = num(albumin), naN = num(na), gluN = num(glucose);
  const ureaN = num(urea);
  const bunN = num(bun) ?? (ureaN !== undefined ? ureaToBun(ureaN) : undefined);
  const osmN = num(measOsm), ethN = num(ethanol);
  const fio2N = num(fio2Pct), paco2N = num(paco2), pao2N = num(pao2);
  const ageN = num(ageYears), htN = num(heightCm), creatN = num(creat);

  const corrCa = caN !== undefined && albN !== undefined ? correctedCalcium(caN, albN) : undefined;
  const corrNa = naN !== undefined && gluN !== undefined && gluN > 100 ? correctedSodium(naN, gluN) : undefined;
  const calcOsm = naN !== undefined && gluN !== undefined && bunN !== undefined
    ? calculatedOsmolality(naN, gluN, bunN, ethN) : undefined;
  const gap = osmN !== undefined && calcOsm !== undefined ? osmolarGap(osmN, naN!, gluN!, bunN!, ethN) : undefined;
  const pao2Calc = fio2N !== undefined && paco2N !== undefined ? alveolarPO2(fio2N / 100, paco2N) : undefined;
  const aa = fio2N !== undefined && paco2N !== undefined && pao2N !== undefined ? aaGradient(fio2N / 100, paco2N, pao2N) : undefined;
  const expAa = ageN !== undefined ? expectedAaGradient(ageN) : undefined;
  const schwartz = htN !== undefined && creatN !== undefined && creatN > 0 ? egfrSchwartz(htN, creatN) : undefined;
  const ckdEpi = ageN !== undefined && ageN >= 18 && creatN !== undefined && creatN > 0 && female !== null
    ? egfrCkdEpi2021(creatN, ageN, female) : undefined;

  return (
    <View style={{ gap: 12 }}>
      <TouchableOpacity onPress={onBack} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Feather name="arrow-left" size={16} color={ACCENT} />
        <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: ACCENT }}>{lt(lang, "allPanels")}</Text>
      </TouchableOpacity>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>{lt(lang, "calcTitle")}</CTitle>
        <Text style={{ fontSize: Math.round(12.5 * ts), color: palette(isDark).tm, lineHeight: Math.round(18 * ts) }}>
          {lt(lang, "calcIntro")}
        </Text>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Corrected calcium</CTitle>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Field isDark={isDark} label="Calcium (mg/dL)" value={ca} onChange={setCa} placeholder="e.g. 7.6" />
          <Field isDark={isDark} label="Albumin (g/dL)" value={albumin} onChange={setAlbumin} placeholder="e.g. 2.5" />
        </View>
        {corrCa !== undefined ? <Result isDark={isDark} text={`Corrected Ca = ${fmtNum(corrCa, 1)} mg/dL`} /> : null}
        <Formula isDark={isDark} text="Payne's formula: measured Ca + 0.8 × (4.0 − albumin). Payne et al., BMJ 1973. Unreliable in critical illness / renal failure — prefer ionised calcium there." />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Corrected sodium (hyperglycaemia)</CTitle>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Field isDark={isDark} label="Sodium (mmol/L)" value={na} onChange={setNa} placeholder="e.g. 128" />
          <Field isDark={isDark} label="Glucose (mg/dL)" value={glucose} onChange={setGlucose} placeholder="e.g. 600" />
        </View>
        {corrNa !== undefined ? (
          <Result isDark={isDark} text={`Corrected Na = ${fmtNum(corrNa.katz, 0)} mmol/L (Katz ×1.6) · ${fmtNum(corrNa.hillier, 0)} mmol/L (Hillier ×2.4)`} />
        ) : null}
        <Formula isDark={isDark} text="Na + factor × ((glucose − 100)/100). Katz 1973 used 1.6; Hillier et al. (Am J Med 1999) found 2.4 fits better, especially when glucose >400 mg/dL. Both published values are shown — use your unit's convention." />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Osmolality & osmolar gap</CTitle>
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 8 }}>
          <Field isDark={isDark} label="Sodium (mmol/L)" value={na} onChange={setNa} />
          <Field isDark={isDark} label="Glucose (mg/dL)" value={glucose} onChange={setGlucose} />
        </View>
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 8 }}>
          <Field isDark={isDark} label="Urea (mg/dL) — BUN auto" value={urea} onChange={setUrea} placeholder="serum urea" />
          <Field isDark={isDark} label="BUN (mg/dL, optional)" value={bun} onChange={setBun} placeholder="overrides urea" />
        </View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Field isDark={isDark} label="Measured osmolality" value={measOsm} onChange={setMeasOsm} placeholder="mOsm/kg" />
          <Field isDark={isDark} label="Ethanol (mg/dL, if any)" value={ethanol} onChange={setEthanol} placeholder="optional" />
        </View>
        {calcOsm !== undefined ? <Result isDark={isDark} text={`Calculated osmolality = ${fmtNum(calcOsm, 0)} mOsm/kg`} /> : null}
        {gap !== undefined ? <Result isDark={isDark} text={`Osmolar gap = ${fmtNum(gap, 0)} mOsm/kg (normal <10)`} /> : null}
        <Formula isDark={isDark} text="Calculated = 2×Na + glucose/18 + BUN/2.8 (+ ethanol/4.6). BUN = urea ÷ 2.14 (auto-applied when only urea is entered). Standard textbook formula (Dorwart & Chalmers 1975)." />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>A–a gradient</CTitle>
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 8 }}>
          <Field isDark={isDark} label="FiO₂ (%)" value={fio2Pct} onChange={setFio2Pct} placeholder="21 = room air" />
          <Field isDark={isDark} label="Age (years)" value={ageYears} onChange={setAgeYears} placeholder="for expected A–a" />
        </View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Field isDark={isDark} label="PaCO₂ (mmHg)" value={paco2} onChange={setPaco2} />
          <Field isDark={isDark} label="PaO₂ (mmHg)" value={pao2} onChange={setPao2} />
        </View>
        {pao2Calc !== undefined ? <Result isDark={isDark} text={`PAO₂ = ${fmtNum(pao2Calc, 0)} mmHg`} /> : null}
        {aa !== undefined ? (
          <Result isDark={isDark} text={`A–a gradient = ${fmtNum(aa, 0)} mmHg${expAa !== undefined ? ` · expected ≈ ${fmtNum(expAa, 0)} mmHg at age ${ageN}` : ""}`} />
        ) : null}
        <Formula isDark={isDark} text="Alveolar gas equation (sea level): PAO₂ = FiO₂ × (760 − 47) − PaCO₂/0.8. Expected A–a ≈ age/4 + 4 mmHg on room air — the expected value is only meaningful on room air." />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>eGFR</CTitle>
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 8 }}>
          <Field isDark={isDark} label="Creatinine (mg/dL)" value={creat} onChange={setCreat} />
          <Field isDark={isDark} label="Height (cm) — children" value={heightCm} onChange={setHeightCm} />
        </View>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-end" }}>
          <Field isDark={isDark} label="Age (years)" value={ageYears} onChange={setAgeYears} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: Math.round(11.5 * ts), fontWeight: "700", color: palette(isDark).tm, marginBottom: 4 }}>Sex (adults)</Text>
            <View style={{ flexDirection: "row", gap: 6 }}>
              <CChip isDark={isDark} label="Male" color={ACCENT} selected={female === false} onPress={() => setFemale(false)} />
              <CChip isDark={isDark} label="Female" color={ACCENT} selected={female === true} onPress={() => setFemale(true)} />
            </View>
          </View>
        </View>
        {schwartz !== undefined ? <Result isDark={isDark} text={`Bedside Schwartz eGFR = ${fmtNum(schwartz, 0)} mL/min/1.73 m² (children)`} /> : null}
        {ckdEpi !== undefined ? <Result isDark={isDark} text={`CKD-EPI 2021 eGFR = ${fmtNum(ckdEpi, 0)} mL/min/1.73 m² (adult)`} /> : null}
        <Formula isDark={isDark} text="Children: bedside Schwartz (CKiD 2009) = 0.413 × height (cm) ÷ Scr — needs enzymatic creatinine. Adults: CKD-EPI 2021 creatinine, race-free (Inker et al., NEJM 2021). eGFR assumes a steady-state creatinine — it does not stage AKI." />
      </CCard>

      <CRef isDark={isDark}>
        Decision support only — check inputs against the original report before acting on any derived value.
      </CRef>
    </View>
  );
}
