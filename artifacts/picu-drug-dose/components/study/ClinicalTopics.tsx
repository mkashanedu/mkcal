/**
 * Clinical (system) study topics — detail view + original schematic
 * diagrams. Diagrams are simple code-drawn SVG teaching schematics
 * (labelled "Schematic"), drawn for this app — no textbook art, no
 * generated images. Content lives in constants/studyTopics.ts
 * (CLINICAL_TOPICS) and is traced there to in-app sources.
 */
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from "react-native-svg";

import { CBullets, CCard, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import type { ClinicalDiagramKind, ClinicalTopic } from "@/constants/studyTopics";

const ACCENT = "#0D9488";

export function ClinicalDiagram({ kind, isDark }: { kind: ClinicalDiagramKind; isDark: boolean }) {
  const stroke = isDark ? "#94A3B8" : "#475569";
  const fill = isDark ? "#1E293B" : "#F1F5F9";
  const red = "#DC2626";
  const teal = "#0D9488";
  const amber = "#D97706";
  const label = (x: number, y: number, t: string, c: string = stroke, size = 10) => (
    <SvgText x={x} y={y} fontSize={size} fill={c} fontWeight="700" textAnchor="middle">{t}</SvgText>
  );

  return (
    <Svg viewBox="0 0 320 170" width="100%" height={170}>
      {kind === "vent" && (
        <>
          <Rect x={20} y={55} width={80} height={60} rx={8} fill={fill} stroke={stroke} strokeWidth={1.5} />
          {label(60, 82, "VENTILATOR")}
          {label(60, 98, "Vt · PEEP · FiO₂", teal, 9)}
          <Path d="M100 85 H150" stroke={stroke} strokeWidth={2} />
          {/* Trachea + carina + main bronchi, so the lungs read as lungs */}
          <Path d="M150 30 V72" stroke={stroke} strokeWidth={3} strokeLinecap="round" />
          <Path d="M150 72 L124 88" stroke={stroke} strokeWidth={2.2} strokeLinecap="round" />
          <Path d="M150 72 L178 88" stroke={stroke} strokeWidth={2.2} strokeLinecap="round" />
          <Path d="M150 85 C 185 60, 205 60, 235 78 C 262 94, 262 118, 235 128 C 205 140, 180 132, 165 112 C 155 99, 150 92, 150 85" fill={teal + "30"} stroke={teal} strokeWidth={1.5} />
          <Path d="M150 85 C 150 100, 145 118, 128 126 C 105 136, 82 128, 74 108 C 67 90, 78 70, 98 64 C 122 57, 145 66, 150 85" fill={teal + "18"} stroke={teal} strokeWidth={1.5} />
          {label(110, 152, "PALICC-2: Plateau < 28 · Driving ≤ 15 cmH₂O", red, 9)}
          {label(215, 40, "Lungs", teal)}
        </>
      )}
      {kind === "abg" && (
        <>
          <Rect x={25} y={25} width={270} height={120} rx={10} fill={fill} stroke={stroke} strokeWidth={1.5} />
          {label(160, 48, "pH  7.35 – 7.45", teal, 13)}
          {label(95, 82, "pCO₂ 35–45", stroke, 11)}
          {label(225, 82, "HCO₃ 22–26", stroke, 11)}
          {label(160, 112, "Respiratory ↔ Metabolic", amber, 10)}
          {label(160, 132, "Check compensation → anion gap → oxygenation", stroke, 9)}
        </>
      )}
      {kind === "gcs" && (
        <>
          <Circle cx={70} cy={70} r={38} fill={fill} stroke={stroke} strokeWidth={1.5} />
          {label(70, 66, "EYE")}
          {label(70, 84, "E / 4", teal, 12)}
          <Circle cx={160} cy={70} r={38} fill={fill} stroke={stroke} strokeWidth={1.5} />
          {label(160, 66, "VERBAL")}
          {label(160, 84, "V / 5", teal, 12)}
          <Circle cx={250} cy={70} r={38} fill={fill} stroke={stroke} strokeWidth={1.5} />
          {label(250, 66, "MOTOR")}
          {label(250, 84, "M / 6", teal, 12)}
          {label(160, 140, "Total 3 – 15 · ≤ 8 = severe", red, 11)}
        </>
      )}
      {kind === "fluids" && (
        <>
          <Rect x={35} y={30} width={60} height={110} rx={6} fill={teal + "25"} stroke={teal} strokeWidth={1.5} />
          {label(65, 80, "4", teal, 16)}
          {label(65, 158, "first 10 kg", stroke, 9)}
          <Rect x={130} y={55} width={60} height={85} rx={6} fill={teal + "18"} stroke={teal} strokeWidth={1.5} />
          {label(160, 100, "2", teal, 16)}
          {label(160, 158, "kg 11–20", stroke, 9)}
          <Rect x={225} y={80} width={60} height={60} rx={6} fill={teal + "10"} stroke={teal} strokeWidth={1.5} />
          {label(255, 115, "1", teal, 16)}
          {label(255, 158, "kg > 20", stroke, 9)}
          {label(160, 20, "4-2-1 rule — mL/kg/hr", stroke, 11)}
        </>
      )}
      {kind === "aki" && (
        <>
          <Path d="M110 30 C 70 45, 60 95, 85 125 C 100 143, 125 145, 138 132 L 138 40 C 128 28, 122 26, 110 30 Z" fill={red + "20"} stroke={red} strokeWidth={1.5} />
          <Path d="M210 30 C 250 45, 260 95, 235 125 C 220 143, 195 145, 182 132 L 182 40 C 192 28, 198 26, 210 30 Z" fill={red + "20"} stroke={red} strokeWidth={1.5} />
          {label(112, 90, "KIDNEY", red, 9)}
          {label(208, 90, "KIDNEY", red, 9)}
          {label(160, 162, "Creatinine ↑ from baseline + urine output ↓ = stage it (KDIGO)", stroke, 9)}
        </>
      )}
      {kind === "sepsis" && (
        <>
          <Circle cx={160} cy={80} r={48} fill={amber + "18"} stroke={amber} strokeWidth={1.5} />
          {label(160, 74, "PHOENIX ≥ 2", amber, 13)}
          {label(160, 94, "= SEPSIS", amber, 11)}
          {label(70, 40, "Resp", stroke, 10)}
          {label(252, 40, "Cardio", stroke, 10)}
          {label(70, 132, "Coag", stroke, 10)}
          {label(252, 132, "Neuro", stroke, 10)}
          <Line x1={105} y1={52} x2={128} y2={64} stroke={stroke} strokeWidth={1} />
          <Line x1={215} y1={52} x2={192} y2={64} stroke={stroke} strokeWidth={1} />
          <Line x1={105} y1={110} x2={128} y2={98} stroke={stroke} strokeWidth={1} />
          <Line x1={215} y1={110} x2={192} y2={98} stroke={stroke} strokeWidth={1} />
        </>
      )}
      {kind === "jaundice" && (
        <>
          <Line x1={40} y1={140} x2={290} y2={140} stroke={stroke} strokeWidth={1.5} />
          <Line x1={40} y1={140} x2={40} y2={20} stroke={stroke} strokeWidth={1.5} />
          <Path d="M40 120 C 110 105, 190 70, 285 35" fill="none" stroke={amber} strokeWidth={2} />
          <Path d="M40 132 C 110 122, 190 95, 285 68" fill="none" stroke={teal} strokeWidth={2} />
          {label(215, 30, "Treatment threshold", amber, 9)}
          {label(215, 58, "Baby's bilirubin — plot by age in hours", teal, 9)}
          {label(160, 160, "Age (hours) →", stroke, 9)}
        </>
      )}
      {kind === "rds" && (
        <>
          {/* Trachea + carina + main bronchi, so the lungs read as lungs */}
          <Path d="M150 30 V72" stroke={stroke} strokeWidth={3} strokeLinecap="round" />
          <Path d="M150 72 L124 88" stroke={stroke} strokeWidth={2.2} strokeLinecap="round" />
          <Path d="M150 72 L178 88" stroke={stroke} strokeWidth={2.2} strokeLinecap="round" />
          <Path d="M150 85 C 185 60, 205 60, 235 78 C 262 94, 262 118, 235 128 C 205 140, 180 132, 165 112 C 155 99, 150 92, 150 85" fill={amber + "25"} stroke={amber} strokeWidth={1.5} />
          <Path d="M150 85 C 150 100, 145 118, 128 126 C 105 136, 82 128, 74 108 C 67 90, 78 70, 98 64 C 122 57, 145 66, 150 85" fill={amber + "18"} stroke={amber} strokeWidth={1.5} />
          <Circle cx={120} cy={95} r={3} fill={amber} />
          <Circle cx={200} cy={100} r={3} fill={amber} />
          <Circle cx={160} cy={115} r={3} fill={amber} />
          <Circle cx={105} cy={80} r={3} fill={amber} />
          <Circle cx={225} cy={85} r={3} fill={amber} />
          {label(160, 158, "Ground-glass lungs — surfactant given via the ETT", amber, 9)}
        </>
      )}
    </Svg>
  );
}

export function ClinicalTopicDetail({
  topic,
  isDark,
  onBack,
  onSheet,
}: {
  topic: ClinicalTopic;
  isDark: boolean;
  onBack: () => void;
  onSheet: (topic: ClinicalTopic) => void;
}) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <View style={{ gap: 12 }}>
      <TouchableOpacity
        onPress={onBack}
        activeOpacity={0.75}
        style={{ flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", paddingVertical: 6, paddingHorizontal: 4 }}
      >
        <Feather name="arrow-left" size={18} color={ACCENT} />
        <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "700", color: ACCENT }}>Back to topics</Text>
      </TouchableOpacity>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>{topic.title}</CTitle>
        <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginBottom: 10 }}>
          {topic.subtitle} · {topic.system}
        </Text>
        {topic.diagram ? (
          <>
            <ClinicalDiagram kind={topic.diagram} isDark={isDark} />
            <Text style={{ fontSize: Math.round(11 * ts), color: p.tm, textAlign: "center", marginTop: 4 }}>
              Schematic only — our own teaching diagram.
            </Text>
          </>
        ) : null}
        {topic.intro.map((para, i) => (
          <Text key={i} style={{ fontSize: Math.round(13.5 * ts), lineHeight: Math.round(19 * ts), color: p.tp, marginTop: 8 }}>
            {para}
          </Text>
        ))}
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Key Points</CTitle>
        <CBullets isDark={isDark} items={topic.keyPoints} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Care Points</CTitle>
        <CBullets isDark={isDark} items={topic.carePoints} />
        <View style={{ marginTop: 10 }}>
          <CRef isDark={isDark}>{`Reference: ${topic.reference}`}</CRef>
        </View>
        <TouchableOpacity
          onPress={() => onSheet(topic)}
          activeOpacity={0.8}
          style={{ marginTop: 12, borderRadius: 11, borderWidth: 1.5, borderColor: ACCENT, backgroundColor: ACCENT + "14", paddingVertical: 11, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 7 }}
        >
          <Feather name="printer" size={15} color={ACCENT} />
          <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: ACCENT }}>Study Sheet</Text>
        </TouchableOpacity>
      </CCard>
    </View>
  );
}
