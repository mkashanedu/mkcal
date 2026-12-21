/**
 * Lab Scan — derived calculations screen.
 *
 * Every formula is implemented in lib/labCalc.ts with its published source;
 * the formula and source are printed next to each result here. Fields are
 * pre-filled from the session's confirmed results when available, and every
 * field stays editable — the clinician sees exactly what went in.
 */
import React, { useEffect, useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { CCard, CChip, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import {
  aaGradient, alveolarPO2, calculatedOsmolality, correctedCalcium, correctedSodium,
  egfrCkdEpi2021, egfrSchwartz, expectedAaGradient, fmtNum, osmolarGap, ureaToBun,
} from "@/lib/labCalc";
import { lt } from "@/lib/labI18n";
import { formatGridDecimal } from "@/constants/labUnits";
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

// loop21 M2: machine seed strings are grid-safe plain-decimal
// (String(1e-7)="1e-7" / "12.000" would be refused by the field parser).
const s = (v?: number) => (v === undefined ? "" : formatGridDecimal(v) ?? "");
import { albuminCorrectionState, parseExactLabInput, parseLabInput } from "@/lib/labParse";
// Exact values only (W3): a censored bound typed here ("<5") is refused,
// never silently used as 5. loop6 W9: a rejected field is NEVER silent —
// every entered-but-unusable field produces a named message, bounds are
// wide enough for true extremes seeded from a confirmed result
// (Na 75, glucose 3, Ca 1.5, PaO2 5, creatinine 0.03 all calculate),
// and an entered BUN/ethanol is never silently substituted or dropped.
interface FieldState { value?: number; error?: string }
const fieldState = (label: string, v: string, min: number, max: number, unit: string): FieldState => {
  const raw = v.trim();
  if (raw === "") return {};
  const parsed = parseLabInput(raw);
  if (!parsed) return { error: `${label}: "${raw}" is not a valid exact number — not used.` };
  if (parsed.censored)
    return { error: `${label}: "${raw}" is a censored bound, not an exact value — not used in calculations.` };
  const n = parseExactLabInput(raw);
  if (n === undefined) return { error: `${label}: "${raw}" is not a valid exact number — not used.` };
  if (n < min || n > max)
    return { error: `${label}: ${n} ${unit} is outside the accepted range (${min}–${max} ${unit}) — check decimal/unit; NOT used and NOT replaced by another value.` };
  return { value: n };
};

export interface CalcDraft {
  ca: string; albumin: string; na: string; glucose: string; urea: string;
  bun: string; measOsm: string; ethanol: string; fio2Pct: string;
  fio2Touched: boolean; paco2: string; pao2: string; ageYears: string;
  heightCm: string; creat: string; female: boolean | null;
}

export function LabCalcPanel({ isDark, lang, seed, onBack, draft, onDraftChange }: {
  isDark: boolean; lang: LabLang; seed: CalcSeed; onBack: () => void;
  /** inputs preserved across unmount/scan landing (loop8 M7) */
  draft?: CalcDraft | null;
  onDraftChange?: (d: CalcDraft) => void;
}) {
  const ts = useTs();
  const [ca, setCa] = useState(draft?.ca ?? s(seed.ca));
  const [albumin, setAlbumin] = useState(draft?.albumin ?? s(seed.albumin));
  const [na, setNa] = useState(draft?.na ?? s(seed.na));
  const [glucose, setGlucose] = useState(draft?.glucose ?? s(seed.glucose));
  const [urea, setUrea] = useState(draft?.urea ?? s(seed.urea));
  const [bun, setBun] = useState(draft?.bun ?? "");
  const [measOsm, setMeasOsm] = useState(draft?.measOsm ?? s(seed.osmolality));
  const [ethanol, setEthanol] = useState(draft?.ethanol ?? "");
  const [fio2Pct, setFio2Pct] = useState(draft?.fio2Pct ?? "21");
  const [fio2Touched, setFio2Touched] = useState(draft?.fio2Touched ?? false);
  const [paco2, setPaco2] = useState(draft?.paco2 ?? s(seed.paco2));
  const [pao2, setPao2] = useState(draft?.pao2 ?? s(seed.pao2));
  const [ageYears, setAgeYears] = useState(draft?.ageYears ?? "");
  const [heightCm, setHeightCm] = useState(draft?.heightCm ?? "");
  const [creat, setCreat] = useState(draft?.creat ?? s(seed.creat));
  const [female, setFemale] = useState<boolean | null>(draft?.female ?? null);
  useEffect(() => {
    onDraftChange?.({
      ca, albumin, na, glucose, urea, bun, measOsm, ethanol, fio2Pct,
      fio2Touched, paco2, pao2, ageYears, heightCm, creat, female,
    });
  }, [ca, albumin, na, glucose, urea, bun, measOsm, ethanol, fio2Pct,
      fio2Touched, paco2, pao2, ageYears, heightCm, creat, female, onDraftChange]);
  const setFio2 = (v: string) => { setFio2Touched(true); setFio2Pct(v); };

  // Wide plausibility bounds (F-19 + loop6 W9): FiO2 21–100%, albumin
  // in g/dL (a g/L value like 35 is refused with a message, not
  // silently used), true extremes still calculate.
  const caF = fieldState("Calcium", ca, 0, 30, "mg/dL");
  const albF = fieldState("Albumin", albumin, 0.1, 6.5, "g/dL");
  const naF = fieldState("Sodium", na, 50, 260, "mmol/L");
  const gluF = fieldState("Glucose", glucose, 0, 3000, "mg/dL");
  const ureaF = fieldState("Urea", urea, 0, 800, "mg/dL");
  const bunF = fieldState("BUN", bun, 0, 400, "mg/dL");
  const osmF = fieldState("Measured osmolality", measOsm, 100, 600, "mOsm/kg");
  const ethF = fieldState("Ethanol", ethanol, 0, 1000, "mg/dL");
  const fio2F = fieldState("FiO₂", fio2Pct, 21, 100, "%");
  if (fio2F.error && parseExactLabInput(fio2Pct) !== undefined && (parseExactLabInput(fio2Pct) as number) <= 1)
    fio2F.error = `FiO₂: "${fio2Pct.trim()}" looks like a fraction — enter percent instead (21 = room air, 100 = pure oxygen). Not used.`;
  const paco2F = fieldState("PaCO₂", paco2, 1, 300, "mmHg");
  const pao2F = fieldState("PaO₂", pao2, 1, 800, "mmHg");
  const ageF = fieldState("Age", ageYears, 0, 120, "years");
  const htF = fieldState("Height", heightCm, 20, 250, "cm");
  const creatF = fieldState("Creatinine", creat, 0.01, 40, "mg/dL");
  const caN = caF.value, albRaw = albF.value,
    albN = albRaw !== undefined && albuminCorrectionState(albRaw) !== "refuse" ? albRaw : undefined,
    naN = naF.value, gluN = gluF.value;
  const ureaN = ureaF.value;
  // An ENTERED BUN is authoritative (W9): if it is invalid, osmolality
  // is withheld with the BUN message — urea-derived BUN is used ONLY
  // when the BUN field is empty, and that substitution is labelled.
  const bunEntered = bun.trim() !== "";
  const bunFromUrea = !bunEntered && ureaN !== undefined ? ureaToBun(ureaN) : undefined;
  const bunN = bunEntered ? bunF.value : bunFromUrea;
  const osmN = osmF.value;
  // Entered-but-invalid ethanol withholds osmolality (never silently
  // calculated as if ethanol were absent).
  const ethN = ethF.value;
  const ethBlocks = ethanol.trim() !== "" && ethF.value === undefined;
  const fio2N = fio2F.value, paco2N = paco2F.value, pao2N = pao2F.value;
  const ageN = ageF.value, htN = htF.value, creatN = creatF.value;
  const fieldErrors = [caF, albF, naF, gluF, ureaF, bunF, osmF, ethF, fio2F, paco2F, pao2F, ageF, htF, creatF]
    .map((f) => f.error)
    .filter((e): e is string => !!e);

  const corrCa = caN !== undefined && albN !== undefined ? correctedCalcium(caN, albN) : undefined;
  const corrNa = naN !== undefined && gluN !== undefined && gluN > 100 ? correctedSodium(naN, gluN) : undefined;
  const calcOsm = naN !== undefined && gluN !== undefined && bunN !== undefined && !ethBlocks
    ? calculatedOsmolality(naN, gluN, bunN, ethN) : undefined;
  const gap = osmN !== undefined && calcOsm !== undefined ? osmolarGap(osmN, naN!, gluN!, bunN!, ethN) : undefined;
  const pao2Calc = fio2N !== undefined && paco2N !== undefined ? alveolarPO2(fio2N / 100, paco2N) : undefined;
  const aa = fio2N !== undefined && paco2N !== undefined && pao2N !== undefined ? aaGradient(fio2N / 100, paco2N, pao2N) : undefined;
  // Expected A–a (age/4+4) is a ROOM-AIR rule only.
  const expAa = ageN !== undefined && ageN >= 18 && fio2N === 21 ? expectedAaGradient(ageN) : undefined; // age/4+4 is an ADULT rule — never shown for a child
  // Bedside Schwartz: children (not neonates, not adults).
  // Schwartz requires a stated age 1–<18 (L2) — never shown age-blind.
  const schwartz =
    htN !== undefined && creatN !== undefined && creatN > 0 && ageN !== undefined && ageN >= 1 && ageN < 18
      ? egfrSchwartz(htN, creatN)
      : undefined;
  const ckdEpi = ageN !== undefined && ageN >= 18 && creatN !== undefined && creatN > 0 && female !== null
    ? egfrCkdEpi2021(creatN, ageN, female) : undefined;
  // loop7 M3: a withheld result for ENTERED inputs always names its
  // gating condition — silence reads as "normal / not applicable".
  const entered = (v: string) => v.trim() !== "";
  // loop8 M5: entered-but-INVALID is worded as invalid (fix the field
  // above), never as "enter/missing" contradicting the error card.
  const invalid = (v: string, f: FieldState) => entered(v) && f.value === undefined;
  const fixMsg = (what: string, label: string) =>
    `${what} NOT calculated: the ${label} entered above was not accepted (see the field error) — fix it first; it is not simply missing.`;
  const withheldCa =
    corrCa === undefined && (entered(ca) || entered(albumin)) &&
    !(albRaw !== undefined && albuminCorrectionState(albRaw) === "refuse")
      ? invalid(ca, caF)
        ? fixMsg("Corrected calcium", "calcium")
        : invalid(albumin, albF)
          ? fixMsg("Corrected calcium", "albumin")
          : !entered(ca)
            ? "Corrected calcium NOT calculated: enter the measured calcium as well as albumin."
            : !entered(albumin)
              ? "Corrected calcium NOT calculated: enter albumin (g/dL) as well — Payne's correction needs both."
              : undefined
      : undefined;
  const withheldNa =
    corrNa === undefined && (entered(na) || entered(glucose))
      ? naN !== undefined && gluN !== undefined && gluN <= 100
        ? `No corrected sodium: glucose ${gluN} mg/dL is not above 100 mg/dL, so hyperglycaemia is not diluting the sodium — the measured Na ${naN} mmol/L stands as-is.`
        : invalid(na, naF)
          ? fixMsg("Corrected sodium", "sodium")
          : invalid(glucose, gluF)
            ? fixMsg("Corrected sodium", "glucose")
            : !entered(na)
              ? "Corrected sodium NOT calculated: enter sodium as well as glucose."
              : !entered(glucose)
                ? "Corrected sodium NOT calculated: enter glucose — the correction only applies when glucose is above 100 mg/dL."
                : undefined
      : undefined;
  const withheldOsm =
    calcOsm === undefined && !ethBlocks &&
    (entered(na) || entered(glucose) || entered(urea) || entered(bun) || entered(measOsm))
      ? invalid(na, naF) || invalid(glucose, gluF) ||
        (bunEntered && invalid(bun, bunF)) || (!bunEntered && invalid(urea, ureaF))
        ? fixMsg("Calculated osmolality",
            invalid(na, naF) ? "sodium" : invalid(glucose, gluF) ? "glucose" : bunEntered ? "BUN" : "urea")
        : `Calculated osmolality NOT calculated: it needs sodium, glucose and urea/BUN together — missing ${[
            naN === undefined ? "sodium" : null,
            gluN === undefined ? "glucose" : null,
            bunN === undefined ? "urea/BUN" : null,
          ].filter(Boolean).join(", ")}.`
      : undefined;
  const withheldGap =
    invalid(measOsm, osmF)
      ? fixMsg("Osmolar gap", "measured osmolality")
      : entered(measOsm) && osmN !== undefined && gap === undefined && calcOsm === undefined
        ? "Osmolar gap NOT calculated: a measured osmolality is entered, but the calculated osmolality above is missing its inputs."
        : undefined;
  // FiO₂ defaults to 21 (room air) — the default alone is NOT an
  // entered input, so a fresh calculator shows no withheld warning.
  const withheldAa =
    aa === undefined && (entered(paco2) || entered(pao2) || fio2Touched)
      ? invalid(fio2Pct, fio2F)
        ? fixMsg("A–a gradient", "FiO₂")
        : invalid(paco2, paco2F)
          ? fixMsg("A–a gradient", "PaCO₂")
          : invalid(pao2, pao2F)
            ? fixMsg("A–a gradient", "PaO₂")
            : !entered(fio2Pct)
              ? "A–a gradient NOT calculated: FiO₂ was cleared — enter FiO₂ % (21 = room air) with PaCO₂ and PaO₂."
              : !entered(paco2)
                ? "A–a gradient NOT calculated: enter PaCO₂ (arterial) with FiO₂ and PaO₂."
                : !entered(pao2)
                  ? "PAO₂ is shown above, but the A–a gradient needs the arterial PaO₂ as well."
                  : undefined
      : undefined;
  const withheldExpAa =
    aa !== undefined && expAa === undefined
      ? fio2N !== 21
        ? "Expected A–a (age/4 + 4) NOT shown: that adult rule is valid on room air only (FiO₂ 21%), not on supplemental oxygen."
        : ageN !== undefined && ageN < 18
          ? "Expected A–a NOT shown: age/4 + 4 is an adult bedside rule with no paediatric validation — interpret the child gradient clinically, not against that figure."
        : invalid(ageYears, ageF)
          ? fixMsg("Expected A–a (age/4 + 4)", "age")
          : "Expected A–a (age/4 + 4) NOT shown: enter age in years."
      : undefined;
  const withheldEgfr =
    schwartz === undefined && ckdEpi === undefined &&
    (entered(creat) || entered(heightCm) || entered(ageYears) || female !== null)
      ? invalid(creat, creatF)
        ? fixMsg("eGFR", "creatinine")
        : invalid(ageYears, ageF)
          ? fixMsg("eGFR", "age")
          : invalid(heightCm, htF)
            ? fixMsg("eGFR", "height")
            : !entered(creat)
              ? "eGFR NOT calculated: enter creatinine — height/age/sex alone cannot give an eGFR."
              : ageN === undefined
                ? "eGFR NOT calculated: enter age — Schwartz (children) and CKD-EPI (adults) are chosen by age, and neither is shown age-blind."
                : ageN < 1
                  ? `eGFR NOT calculated: age ${ageN} y is under 1 year — bedside Schwartz is not valid in neonates/infants (maternal creatinine, maturing GFR); use urine output and creatinine trend with senior guidance.`
                  : ageN < 18 && htN === undefined
                    ? "eGFR NOT calculated: a child aged 1–<18 y needs height (cm) for bedside Schwartz, as well as creatinine."
                    : ageN >= 18 && female === null
                      ? "eGFR NOT calculated: an adult (≥18 y) needs sex selected for CKD-EPI 2021, as well as creatinine and age."
                      : undefined
      : undefined;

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

      {fieldErrors.length > 0 ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color="#DC2626">⚠ Entered values NOT used</CTitle>
          {fieldErrors.map((e) => (
            <Formula key={e} isDark={isDark} text={e} />
          ))}
          <Formula isDark={isDark} text="Calculations below use only the accepted values shown — nothing was silently replaced or dropped." />
        </CCard>
      ) : null}

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Corrected calcium</CTitle>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Field isDark={isDark} label="Calcium (mg/dL)" value={ca} onChange={setCa} placeholder="e.g. 7.6" />
          <Field isDark={isDark} label="Albumin (g/dL)" value={albumin} onChange={setAlbumin} placeholder="e.g. 2.5" />
        </View>
        {corrCa !== undefined ? <Result isDark={isDark} text={`Corrected Ca = ${fmtNum(corrCa, 1)} mg/dL`} /> : null}
        {withheldCa ? <Formula isDark={isDark} text={`⚠ ${withheldCa}`} /> : null}
        {albRaw !== undefined && albuminCorrectionState(albRaw) === "refuse" ? (
          <Formula isDark={isDark} text={`⚠ Albumin ${albRaw} g/dL is implausible for the correction (accepted 0.5–6.0 — check decimal/unit; g/L values must be converted) — corrected calcium NOT calculated.`} />
        ) : albN !== undefined && albuminCorrectionState(albN) === "warn" ? (
          <Formula isDark={isDark} text="⚠ Albumin is unusually high, so the correction lowers the calcium — recheck the albumin value." />
        ) : null}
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
        {withheldNa ? <Formula isDark={isDark} text={`⚠ ${withheldNa}`} /> : null}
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
        {bunFromUrea !== undefined ? (
          <Formula isDark={isDark} text={`BUN field empty — using BUN ${fmtNum(bunFromUrea, 1)} mg/dL derived from urea ${ureaN} mg/dL (÷ 2.14). Type a BUN above to override.`} />
        ) : null}
        {ethBlocks ? (
          <Formula isDark={isDark} text="⚠ Ethanol was entered but not accepted (see above) — osmolality NOT calculated, rather than silently ignoring the ethanol." />
        ) : null}
        {calcOsm !== undefined ? <Result isDark={isDark} text={`Calculated osmolality = ${fmtNum(calcOsm, 0)} mOsm/kg`} /> : null}
        {gap !== undefined ? <Result isDark={isDark} text={`Osmolar gap = ${fmtNum(gap, 0)} mOsm/kg (normal <10)`} /> : null}
        {withheldOsm ? <Formula isDark={isDark} text={`⚠ ${withheldOsm}`} /> : null}
        {withheldGap ? <Formula isDark={isDark} text={`⚠ ${withheldGap}`} /> : null}
        <Formula isDark={isDark} text="Calculated = 2×Na + glucose/18 + BUN/2.8 (+ ethanol/4.6). BUN = urea ÷ 2.14 (auto-applied when only urea is entered). Standard textbook formula (Dorwart & Chalmers 1975)." />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>A–a gradient</CTitle>
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 8 }}>
          <Field isDark={isDark} label="FiO₂ (%)" value={fio2Pct} onChange={setFio2} placeholder="21 = room air" />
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
        {withheldAa ? <Formula isDark={isDark} text={`⚠ ${withheldAa}`} /> : null}
        {withheldExpAa ? <Formula isDark={isDark} text={`⚠ ${withheldExpAa}`} /> : null}
        <Formula isDark={isDark} text="Alveolar gas equation (sea level): PAO₂ = FiO₂ × (760 − 47) − PaCO₂/0.8. Expected A–a ≈ age/4 + 4 mmHg is an ADULT rule, shown only at age ≥18 yr and FiO₂ 21% (room air) — not validated in children or on supplemental oxygen. FiO₂ must be 21–100%." />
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
        {withheldEgfr ? <Formula isDark={isDark} text={`⚠ ${withheldEgfr}`} /> : null}
        <Formula isDark={isDark} text="Children 1–<18 y: bedside Schwartz (CKiD 2009) = 0.413 × height (cm) ÷ Scr — needs enzymatic creatinine; NOT for neonates/infants (maternal creatinine, maturing GFR) and not shown for adults. Adults ≥18 y: CKD-EPI 2021 creatinine, race-free (Inker et al., NEJM 2021) — only one equation is shown, by age. eGFR assumes a steady-state creatinine — it does not stage AKI." />
      </CCard>

      <CRef isDark={isDark}>
        Decision support only — check inputs against the original report before acting on any derived value.
      </CRef>
    </View>
  );
}
