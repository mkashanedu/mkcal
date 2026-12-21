/**
 * Study & Learning hub — topic notes with schematic diagrams,
 * flashcards, practice MCQ blocks and the daily pearl.
 *
 * Lesion topic content comes from constants/studyTopics.ts, derived
 * only from the entries in constants/lesionPathways.ts.
 * Patient Safety topics (also in studyTopics.ts) list codes/topics, not official text:
 codes/topics only; official JCI wording not reproduced (J3).
 * of the JCI Accreditation Standards for Hospitals, 8th Edition
 * (2025), shown in a quoted block with the source line; all teaching
 * text around the quotes is our own wording. Most lesion diagrams
 * are real open-licence anatomical images from Wikimedia Commons
 * (each credited under the image and in the hub's Image Credits);
 * the lesions with no open-licence diagram keep our original,
 * simplified schematic line drawings (react-native-svg). Flashcards are built from
 * STUDY_TOPICS, JCI_TOPICS, JCI_CHAPTER_TOPICS, CLINICAL_TOPICS and
 * constants/pearls.ts (each pearl card uses its own discriminating
 * prompt); formulary MCQs
 * come from the app's own quiz engine (lib/quiz.ts) over
 * constants/allDrugs.ts, and safety MCQs from SAFETY_MCQ whose
 * correct answers are exact statements from the topic content.
 */
import React, { useEffect, useMemo, useState } from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import Svg, { Circle, Ellipse, Line, Path, Rect, Text as SvgText } from "react-native-svg";

import { CBox, CBullets, CCard, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { DRUGS } from "@/constants/allDrugs";
import { PEARLS, pearlForDate } from "@/constants/pearls";
import {
  CLINICAL_TOPICS,
  ILLUSTRATED_STUDY_TOPICS,
  JCI_ATTRIBUTION,
  JCI_CHAPTER_COVERAGE_NOTE,
  JCI_CHAPTER_TOPICS,
  JCI_SOURCE_LINE,
  JCI_TOPICS,
  SAFETY_MCQ,
  STUDY_TOPICS,
  TOTAL_STUDY_TOPICS,
  type ClinicalTopic,
  type JciTopic,
  type StudyTopic,
} from "@/constants/studyTopics";
import { generateQuiz, mulberry32, type QuizQuestion } from "@/lib/quiz";
import { dueCardIds, rateCard, type ReviewMap } from "@/lib/flashcardReview";
import { loadReviewMap, saveReviewMap } from "@/lib/studyStore";
import type { StudySheetData } from "@/lib/studyPrint";
import { ClinicalDiagram, ClinicalTopicDetail } from "./ClinicalTopics";
import { ExamMode } from "./ExamMode";
import { TopicSheet } from "./TopicSheet";
import { VentSim } from "./VentSim";
import { CardiacSim } from "./CardiacSim";

const ACCENT = "#0D9488";
const SAFETY_ACCENT = "#2563EB";
const QUIZ_ACCENT = "#7C3AED";
const DEFECT = "#DC2626";

/* ------------------------------------------------------------------ */
/* Schematic heart diagram                                             */
/*                                                                     */
/* Anatomical-style schematic: a rounded heart silhouette with the     */
/* apex down-left, the four chambers drawn inside it in their real     */
/* relative positions (patient's right on the viewer's left), the      */
/* aorta arching over the top, the pulmonary artery branching under    */
/* the arch, SVC / IVC stubs and pulmonary-vein stubs. The lesion for  */
/* the selected topic is overlaid in the defect colour. All labels     */
/* sit OUTSIDE the silhouette with thin leader lines — never on top    */
/* of a vessel or chamber. The red caption is a wrapping text line     */
/* under the drawing, not SVG text, so it can never clip.              */
/* ------------------------------------------------------------------ */

/** Rounded-rectangle path for one chamber. */
function chamberPath(x: number, y: number, w: number, h: number, r: number): string {
  return (
    `M ${x + r} ${y} H ${x + w - r} Q ${x + w} ${y} ${x + w} ${y + r} ` +
    `V ${y + h - r} Q ${x + w} ${y + h} ${x + w - r} ${y + h} H ${x + r} ` +
    `Q ${x} ${y + h} ${x} ${y + h - r} V ${y + r} Q ${x} ${y} ${x + r} ${y} Z`
  );
}

/** Left-pointing shunt arrow (left-to-right shunt, LA/LV side → RA/RV side). */
function ShuntArrow({ y }: { y: number }) {
  return (
    <>
      <Line x1={202} y1={y} x2={150} y2={y} stroke={DEFECT} strokeWidth={3.5} />
      <Path d={`M 141 ${y} L 156 ${y - 6} L 156 ${y + 6} Z`} fill={DEFECT} />
    </>
  );
}

/** Label placed outside the silhouette, joined to its structure by a leader line. */
function DLabel({
  x, y, anchor = "start", lines, tx, ty, color,
}: {
  x: number; y: number; anchor?: "start" | "end" | "middle";
  lines: string[]; tx: number; ty: number; color: string;
}) {
  const endX = anchor === "start" ? x - 5 : anchor === "end" ? x + 5 : x;
  return (
    <>
      <Line x1={tx} y1={ty} x2={endX} y2={y - 4} stroke={color} strokeWidth={1} opacity={0.75} />
      <Circle cx={tx} cy={ty} r={1.8} fill={color} />
      {lines.map((ln, i) => (
        <SvgText key={i} x={x} y={y + i * 13} fontSize={11.5} fontWeight="700" fill={color} textAnchor={anchor}>
          {ln}
        </SvgText>
      ))}
    </>
  );
}

const DIAGRAM_CAPTIONS: Partial<Record<StudyTopic["diagram"], string>> = {
  pda: "PDA — open ductus between aorta and pulmonary artery",
  "pa-band": "Band narrowing the pulmonary artery",
  "bt-shunt": "Gore-Tex graft — systemic artery to pulmonary artery",
  coarctation: "Narrowing (coarctation) of the aorta",
  cavsd: "ASD + VSD + common AV valve",
  glenn: "SVC joined to the pulmonary artery",
  fontan: "SVC and IVC both flow straight to the lungs",
  tapvc: "Pulmonary veins drain to the systemic (right) side",
  "arterial-switch": "TGA — aorta from RV, pulmonary artery from LV",
  "late-tga": "Stage 1 — PA band + shunt to train the LV",
  ross: "Own pulmonary valve to aorta · homograft to pulmonary",
  "ross-konno": "Ross + patch widening the LV outflow tract",
  "mech-avr": "Mechanical valve — anticoagulation for life",
  truncus: "One trunk for body and lungs, above a VSD",
  iaa: "Gap in the aortic arch — flow through the ductus",
};

function HeartDiagram({ topic, isDark }: { topic: StudyTopic; isDark: boolean }) {
  const p = palette(isDark);
  const kind = topic.diagram;
  const wall = isDark ? "#5EEAD4" : "#0F766E";
  const pa = isDark ? "#38BDF8" : "#0284C7";
  const ao = isDark ? "#F87171" : "#B91C1C";
  const cava = isDark ? "#7DD3FC" : "#0369A1";
  const pv = isDark ? "#FCA5A5" : "#DC2626";
  const heartFill = isDark ? "#0C2B28" : "#E9F5F2";
  const chamberFill = isDark ? "#143C38" : "#FFFFFF";
  const labelFill = p.tp;
  const smallFill = p.tm;

  const swapped = kind === "arterial-switch" || kind === "late-tga";
  const overriding = kind === "tof" || kind === "truncus";
  const cavalToPa = kind === "glenn" || kind === "fontan";

  const caption =
    kind === "asd" ? "ASD — gap in atrial septum"
    : kind === "vsd" ? "VSD — gap in ventricular septum"
    : kind === "tof" ? "VSD + overriding aorta + narrow pulmonary outflow + thick RV"
    : DIAGRAM_CAPTIONS[kind];

  // Chamber geometry inside the silhouette (patient's right = viewer's left)
  const ra = chamberPath(108, 104, 54, 46, 12);
  const la = chamberPath(178, 104, 54, 46, 12);
  const rv = chamberPath(104, 158, 60, 82, 14);
  const lv = chamberPath(176, 158, 60, 76, 14);

  return (
    <View>
      <Svg width="100%" height={296} viewBox="0 0 340 296">
        {/* Organ silhouette — rounded heart, apex pointing down-left */}
        <Path
          d="M 170 82 C 158 66 134 60 116 70 C 94 82 84 110 86 144 C 88 182 102 216 126 240 C 138 252 148 260 158 266 C 170 258 188 246 206 226 C 228 202 242 172 244 138 C 246 106 234 80 214 69 C 198 60 180 66 170 82 Z"
          fill={heartFill}
          stroke={wall}
          strokeWidth={2.5}
        />
        {/* Inner rim — a slightly smaller, fainter copy of the silhouette
            so the wall reads as having thickness instead of a flat outline */}
        <Path
          d="M 170 82 C 158 66 134 60 116 70 C 94 82 84 110 86 144 C 88 182 102 216 126 240 C 138 252 148 260 158 266 C 170 258 188 246 206 226 C 228 202 242 172 244 138 C 246 106 234 80 214 69 C 198 60 180 66 170 82 Z"
          fill="none"
          stroke={wall}
          strokeWidth={1}
          opacity={0.35}
          transform="translate(170 165) scale(0.955) translate(-170 -165)"
        />

        {/* ---- Great vessels (drawn before the chambers, so each vessel
                appears to arise from behind its chamber) ---- */}
        {overriding ? (
          <>
            {/* Trunk astride the septum (overriding aorta in TOF; the
                single common trunk in truncus) */}
            <Path
              d="M 178 182 C 182 132 184 96 178 66 C 173 48 158 40 144 45 C 132 49 126 58 127 72 L 128 90"
              fill="none" stroke={ao} strokeWidth={kind === "truncus" ? 19 : 16} strokeLinecap="round"
            />
            <Line x1={152} y1={44} x2={147} y2={32} stroke={ao} strokeWidth={4.5} strokeLinecap="round" />
            <Line x1={168} y1={41} x2={168} y2={29} stroke={ao} strokeWidth={4.5} strokeLinecap="round" />
            <Line x1={184} y1={46} x2={190} y2={35} stroke={ao} strokeWidth={4.5} strokeLinecap="round" />
            {kind === "truncus" ? (
              /* Pulmonary branch leaves the common trunk */
              <Path d="M 174 76 C 150 64 118 56 90 58" fill="none" stroke={pa} strokeWidth={9} strokeLinecap="round" />
            ) : (
              /* TOF: narrowed pulmonary outflow from the RV */
              <>
                <Path d="M 138 162 C 136 132 134 108 128 86 C 124 70 116 60 104 56" fill="none" stroke={pa} strokeWidth={5.5} strokeLinecap="round" />
                <Path d="M 104 56 C 88 48 72 48 58 54" fill="none" stroke={pa} strokeWidth={4} strokeLinecap="round" />
                <Path d="M 104 56 C 124 48 146 50 164 60" fill="none" stroke={pa} strokeWidth={4} strokeLinecap="round" />
              </>
            )}
          </>
        ) : swapped ? (
          <>
            {/* TGA: aorta arises from the RV, pulmonary artery from the LV */}
            <Path
              d="M 140 162 C 138 124 140 94 150 68 C 156 52 170 44 184 48 C 194 51 200 60 201 72"
              fill="none" stroke={ao} strokeWidth={15} strokeLinecap="round"
            />
            <Line x1={160} y1={46} x2={156} y2={34} stroke={ao} strokeWidth={4.5} strokeLinecap="round" />
            <Line x1={176} y1={45} x2={178} y2={33} stroke={ao} strokeWidth={4.5} strokeLinecap="round" />
            <Path d="M 214 162 C 216 130 214 104 206 84 C 200 68 188 60 174 58" fill="none" stroke={pa} strokeWidth={12} strokeLinecap="round" />
            <Path d="M 206 84 C 220 72 234 68 248 70" fill="none" stroke={pa} strokeWidth={8} strokeLinecap="round" />
          </>
        ) : (
          <>
            {/* Aorta from the LV, arching over the top to the left,
                descending behind — drawn over the PA branch, which
                passes underneath the arch */}
            <Path d="M 138 162 C 136 132 134 108 128 86 C 124 70 116 60 104 56" fill="none" stroke={pa} strokeWidth={11} strokeLinecap="round" />
            <Path d="M 104 56 C 88 48 72 48 58 54" fill="none" stroke={pa} strokeWidth={8} strokeLinecap="round" />
            <Path d="M 104 56 C 124 48 146 50 164 60" fill="none" stroke={pa} strokeWidth={8} strokeLinecap="round" />
            <Path
              d="M 200 130 C 203 100 202 80 195 62 C 189 46 174 39 159 43 C 147 46 141 55 142 68 L 143 90"
              fill="none" stroke={ao} strokeWidth={15} strokeLinecap="round"
            />
            {kind === "iaa" ? (
              <>
                {/* Interrupted arch: dashed continuation, separate descending segment */}
                <Path d="M 159 43 C 148 46 142 54 142 66" fill="none" stroke={ao} strokeWidth={15} strokeLinecap="round" strokeDasharray="4 6" opacity={0.55} />
                <Path d="M 143 86 L 144 110" fill="none" stroke={ao} strokeWidth={15} strokeLinecap="round" />
              </>
            ) : (
              <>
                <Line x1={156} y1={41} x2={151} y2={29} stroke={ao} strokeWidth={4.5} strokeLinecap="round" />
                <Line x1={172} y1={39} x2={172} y2={27} stroke={ao} strokeWidth={4.5} strokeLinecap="round" />
                <Line x1={188} y1={45} x2={194} y2={34} stroke={ao} strokeWidth={4.5} strokeLinecap="round" />
              </>
            )}
          </>
        )}

        {/* Cavae and pulmonary veins */}
        {cavalToPa ? (
          <>
            {/* Glenn / Fontan: SVC disconnected from the RA, joined to the PA */}
            <Path d="M 112 28 L 112 42 C 112 52 122 57 136 55 C 148 53 158 52 168 55" fill="none" stroke={pa} strokeWidth={11} strokeLinecap="round" />
            <Line x1={112} y1={94} x2={112} y2={104} stroke={cava} strokeWidth={8} strokeDasharray="3 4" opacity={0.7} />
            {kind === "fontan" ? (
              /* IVC conduit sweeping up the left side to the PA */
              <Path d="M 98 180 C 74 162 64 122 70 88 C 74 64 86 52 100 48" fill="none" stroke={pa} strokeWidth={10} strokeLinecap="round" />
            ) : (
              <Path d="M 126 148 C 118 160 106 170 94 178" fill="none" stroke={cava} strokeWidth={10} strokeLinecap="round" opacity={0.85} />
            )}
          </>
        ) : (
          <>
            <Path d="M 112 106 L 111 68" fill="none" stroke={cava} strokeWidth={11} strokeLinecap="round" opacity={0.85} />
            <Path d="M 126 148 C 118 160 106 170 94 178" fill="none" stroke={cava} strokeWidth={10} strokeLinecap="round" opacity={0.85} />
          </>
        )}
        {kind === "tapvc" ? (
          /* Pulmonary veins converge on the right (systemic) side instead */
          <>
            <Path d="M 252 104 C 216 78 188 84 170 98" fill="none" stroke={pa} strokeWidth={6} strokeLinecap="round" />
            <Path d="M 252 148 C 220 128 192 118 172 112" fill="none" stroke={pa} strokeWidth={6} strokeLinecap="round" />
          </>
        ) : (
          <>
            <Line x1={232} y1={116} x2={250} y2={108} stroke={pv} strokeWidth={6} strokeLinecap="round" opacity={0.6} />
            <Line x1={232} y1={138} x2={250} y2={146} stroke={pv} strokeWidth={6} strokeLinecap="round" opacity={0.6} />
          </>
        )}

        {/* ---- Surgical overlays on the vessels ---- */}
        {kind === "pda" ? (
          <Line x1={126} y1={54} x2={142} y2={62} stroke={DEFECT} strokeWidth={7} strokeLinecap="round" />
        ) : null}
        {kind === "iaa" ? (
          /* Ductus bridging PA to the descending aorta */
          <Line x1={148} y1={56} x2={144} y2={80} stroke={DEFECT} strokeWidth={7} strokeLinecap="round" />
        ) : null}
        {kind === "pa-band" ? (
          <>
            <Ellipse cx={131} cy={97} rx={12} ry={7} fill="none" stroke={DEFECT} strokeWidth={3.5} strokeDasharray="5 4" />
            <Line x1={119} y1={90} x2={143} y2={90} stroke={DEFECT} strokeWidth={3.5} />
            <Line x1={119} y1={104} x2={143} y2={104} stroke={DEFECT} strokeWidth={3.5} />
          </>
        ) : null}
        {kind === "coarctation" ? (
          <Ellipse cx={143} cy={64} rx={5} ry={13} fill="none" stroke={DEFECT} strokeWidth={3.5} strokeDasharray="4 3" />
        ) : null}
        {kind === "bt-shunt" ? (
          /* Graft arc over the top, aorta → pulmonary artery */
          <Path d="M 178 36 C 150 12 108 20 84 48" fill="none" stroke={DEFECT} strokeWidth={6} strokeLinecap="round" />
        ) : null}
        {kind === "late-tga" ? (
          <>
            <Ellipse cx={211} cy={112} rx={13} ry={7} fill="none" stroke={DEFECT} strokeWidth={3.5} strokeDasharray="5 4" />
            <Path d="M 182 44 C 206 28 232 42 246 62" fill="none" stroke={DEFECT} strokeWidth={6} strokeLinecap="round" />
          </>
        ) : null}

        {/* ---- Chambers ---- */}
        <Line x1={170} y1={104} x2={170} y2={240} stroke={wall} strokeWidth={2} opacity={0.7} />
        <Path d={ra} fill={chamberFill} stroke={wall} strokeWidth={2} />
        <Path d={la} fill={chamberFill} stroke={wall} strokeWidth={2} />
        {kind === "tof" ? (
          <>
            {/* Thickened RV wall: heavy outline + inner wall line */}
            <Path d={rv} fill={chamberFill} stroke={wall} strokeWidth={8} />
            <Path d={chamberPath(114, 168, 40, 62, 10)} fill="none" stroke={wall} strokeWidth={1.5} />
          </>
        ) : (
          <Path d={rv} fill={chamberFill} stroke={wall} strokeWidth={2} />
        )}
        {/* LV wall drawn thicker, as in the real heart */}
        <Path d={lv} fill={chamberFill} stroke={wall} strokeWidth={4.5} />
        {/* Soft light sweep across the LV so the chamber reads as a
            rounded cavity, not a flat shape */}
        <Ellipse cx={196} cy={190} rx={12} ry={23} fill={wall} opacity={0.10} transform="rotate(11 196 190)" />

        {/* ---- Septal defects and valve markers ---- */}
        {kind === "asd" ? (
          <>
            <Ellipse cx={170} cy={127} rx={11} ry={16} fill="none" stroke={DEFECT} strokeWidth={3.5} strokeDasharray="5 4" />
            <ShuntArrow y={127} />
          </>
        ) : null}
        {kind === "vsd" ? (
          <>
            <Ellipse cx={170} cy={197} rx={11} ry={16} fill="none" stroke={DEFECT} strokeWidth={3.5} strokeDasharray="5 4" />
            <ShuntArrow y={197} />
          </>
        ) : null}
        {kind === "tof" || kind === "truncus" ? (
          <Ellipse cx={170} cy={186} rx={11} ry={15} fill="none" stroke={DEFECT} strokeWidth={3.5} strokeDasharray="5 4" />
        ) : null}
        {kind === "cavsd" ? (
          <>
            <Ellipse cx={170} cy={127} rx={10} ry={15} fill="none" stroke={DEFECT} strokeWidth={3.5} strokeDasharray="5 4" />
            <Ellipse cx={170} cy={197} rx={10} ry={15} fill="none" stroke={DEFECT} strokeWidth={3.5} strokeDasharray="5 4" />
            <Line x1={112} y1={155} x2={228} y2={155} stroke={DEFECT} strokeWidth={2.5} strokeDasharray="5 4" />
          </>
        ) : null}
        {kind === "ross-konno" ? (
          <Path d="M 163 168 L 179 168 L 175 216 L 167 216 Z" fill={DEFECT} opacity={0.35} />
        ) : null}
        {kind === "ross" || kind === "ross-konno" ? (
          <>
            <Circle cx={199} cy={146} r={10} fill="none" stroke={DEFECT} strokeWidth={3} />
            <Circle cx={137} cy={150} r={10} fill="none" stroke={pa} strokeWidth={3} />
          </>
        ) : null}
        {kind === "mech-avr" ? (
          <>
            <Ellipse cx={199} cy={146} rx={12} ry={6.5} fill="none" stroke={DEFECT} strokeWidth={3.5} />
            <Line x1={191} y1={141} x2={207} y2={151} stroke={DEFECT} strokeWidth={2} />
            <Line x1={191} y1={151} x2={207} y2={141} stroke={DEFECT} strokeWidth={2} />
          </>
        ) : null}

        {/* Chamber labels (inside their chambers) */}
        <SvgText x={135} y={131} fontSize={14} fontWeight="800" fill={labelFill} textAnchor="middle">RA</SvgText>
        <SvgText x={205} y={131} fontSize={14} fontWeight="800" fill={labelFill} textAnchor="middle">LA</SvgText>
        <SvgText x={134} y={205} fontSize={14} fontWeight="800" fill={labelFill} textAnchor="middle">RV</SvgText>
        <SvgText x={206} y={201} fontSize={14} fontWeight="800" fill={labelFill} textAnchor="middle">LV</SvgText>

        {/* ---- Vessel labels: outside the silhouette, with leader lines ---- */}
        {overriding ? (
          <>
            <DLabel x={238} y={26} lines={kind === "truncus" ? ["Single trunk"] : ["Aorta", "(overriding)"]} tx={174} ty={42} color={smallFill} />
            {kind === "truncus" ? (
              <DLabel x={70} y={40} anchor="end" lines={["To lungs"]} tx={94} ty={57} color={smallFill} />
            ) : (
              <DLabel x={66} y={28} anchor="end" lines={["Pulmonary", "artery", "(narrowed)"]} tx={80} ty={54} color={smallFill} />
            )}
          </>
        ) : swapped ? (
          <>
            <DLabel x={150} y={24} anchor="middle" lines={["Aorta"]} tx={156} ty={48} color={smallFill} />
            <DLabel x={256} y={52} lines={["Pulmonary", "artery"]} tx={240} ty={69} color={smallFill} />
          </>
        ) : (
          <>
            <DLabel x={250} y={32} lines={["Aorta"]} tx={188} ty={42} color={smallFill} />
            <DLabel x={66} y={30} anchor="end" lines={["Pulmonary", "artery"]} tx={76} ty={52} color={smallFill} />
          </>
        )}
        {cavalToPa ? (
          <DLabel x={64} y={26} anchor="end" lines={["SVC → PA"]} tx={110} ty={32} color={smallFill} />
        ) : (
          <DLabel x={60} y={70} anchor="end" lines={["SVC"]} tx={110} ty={72} color={smallFill} />
        )}
        {kind === "fontan" ? (
          <DLabel x={58} y={120} anchor="end" lines={["IVC → PA"]} tx={72} ty={110} color={smallFill} />
        ) : (
          <DLabel x={54} y={212} anchor="end" lines={["IVC"]} tx={96} ty={176} color={smallFill} />
        )}
        {kind === "tapvc" ? (
          <DLabel x={258} y={92} lines={["Pulmonary", "veins"]} tx={246} ty={102} color={smallFill} />
        ) : null}
      </Svg>
      {caption ? (
        <Text
          style={{
            fontSize: 12, fontWeight: "700", color: DEFECT,
            textAlign: "center", marginTop: 6, lineHeight: 16,
          }}
        >
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Real anatomical diagrams (open-licence images)                      */
/*                                                                     */
/* Lesions with a genuine open-licence diagram on Wikimedia Commons    */
/* show that image on a pale "plate" panel, credited underneath; the   */
/* rest keep the drawn HeartDiagram above. Full credits are listed     */
/* in the hub's Image Credits card. Source manifest:                   */
/* ~/workspace/peadscal-v15-visuals/SOURCES.md                         */
/* ------------------------------------------------------------------ */

const TOPIC_IMAGES: Partial<Record<string, { uri: string; height: number; credit: string; note?: string }>> = {
  asd: { uri: "/images/heart/asd.jpg", height: 300, credit: "Blausen.com staff (2014), WikiJournal of Medicine · CC BY 3.0" },
  vsd: { uri: "/images/heart/vsd.png", height: 250, credit: "Mariana Ruiz (LadyofHats) · Public domain" },
  tof: { uri: "/images/heart/tof.png", height: 250, credit: "Mariana Ruiz (LadyofHats) · Public domain", note: "Normal heart (left) beside Tetralogy of Fallot (right)." },
  pda: { uri: "/images/heart/pda.jpg", height: 240, credit: "Blausen.com staff (2014), WikiJournal of Medicine · CC BY 3.0" },
  coarctation: { uri: "/images/heart/coarctation.jpg", height: 300, credit: "Blausen.com staff (2014), WikiJournal of Medicine · CC BY 3.0" },
  tapvc: { uri: "/images/heart/tapvc.jpg", height: 280, credit: "Centers for Disease Control and Prevention · Public domain" },
  "arterial-switch": { uri: "/images/heart/tga.jpg", height: 280, credit: "Centers for Disease Control and Prevention · CC0" },
  "late-tga": { uri: "/images/heart/tga.jpg", height: 280, credit: "Centers for Disease Control and Prevention · CC0", note: "The transposed great arteries that Stage 1 surgery (PA band + shunt) prepares the LV for." },
  truncus: { uri: "/images/heart/truncus.jpg", height: 280, credit: "Centers for Disease Control and Prevention · Public domain" },
  fontan: { uri: "/images/heart/fontan.png", height: 200, credit: "RupertMillard, after Wapcaplet · CC BY-SA 3.0" },
  glenn: {
    uri: "/images/heart/hlhs-stages.jpg", height: 210,
    credit: "Datta et al., Int J Mol Sci (2023) · CC BY 4.0",
    note: "Staged single-ventricle palliation — Norwood → Glenn → Fontan. The Glenn (bidirectional cavopulmonary shunt) is the middle stage.",
  },
};

/** The figure for a lesion topic: the real diagram where one exists
 *  (image + credit), otherwise the drawn schematic + its caption. */
const LICENCE_URLS: Record<string, string> = {
  "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/",
  "CC BY 3.0": "https://creativecommons.org/licenses/by/3.0/",
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
  "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
  "CC0": "https://creativecommons.org/publicdomain/zero/1.0/",
};

export function licenceLine(credit: string): string {
  const licence = Object.keys(LICENCE_URLS).find((k) => credit.includes(k));
  return licence
    ? `${credit} — via Wikimedia Commons · Licence: ${LICENCE_URLS[licence]} · Displayed resized; see source for the original.`
    : `${credit} — via Wikimedia Commons · Displayed resized; see source for the original.`;
}

function TopicFigure({ topic, isDark }: { topic: StudyTopic; isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const [failed, setFailed] = useState(false);
  const img = TOPIC_IMAGES[topic.id];
  if (!img || failed) {
    return (
      <View>
        <HeartDiagram topic={topic} isDark={isDark} />
        <Text style={{ fontSize: Math.round(11 * ts), color: p.tm, textAlign: "center", marginTop: 4 }}>
          {failed ? "Diagram image could not load (offline?) — showing the schematic instead. " : ""}
          Schematic only — simplified four-chamber view, not to scale.
        </Text>
      </View>
    );
  }
  return (
    <View>
      <View style={{ backgroundColor: "#F8FAFC", borderRadius: 10, padding: 8 }}>
        <Image
          source={{ uri: img.uri }}
          style={{ width: "100%", height: img.height }}
          resizeMode="contain"
          accessibilityRole="image"
          accessibilityLabel={`Anatomical diagram for ${topic.title}`}
          onError={() => setFailed(true)}
        />
      </View>
      {img.note ? (
        <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tp, textAlign: "center", marginTop: 5, lineHeight: Math.round(15 * ts) }}>
          {img.note}
        </Text>
      ) : null}
      <Text style={{ fontSize: Math.round(10 * ts), color: p.tm, textAlign: "center", marginTop: 3 }}>
        Image: {licenceLine(img.credit)}
      </Text>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Safety diagrams (JCI topics) — original schematics                  */
/* ------------------------------------------------------------------ */

function SafetyDiagram({ topic, isDark }: { topic: JciTopic; isDark: boolean }) {
  const p = palette(isDark);
  const labelFill = p.tp;
  const smallFill = p.tm;
  const line = isDark ? "#93C5FD" : "#2563EB";
  const ok = "#16A34A";

  if (topic.diagram === "two-identifiers") {
    return (
      <Svg width="100%" height={236} viewBox="0 0 340 236">
        {/* Wristband — full width so both identifiers fit inside the band */}
        <Rect x={20} y={18} width={300} height={60} rx={12} fill={p.chipBg} stroke={line} strokeWidth={2.5} />
        <SvgText x={36} y={43} fontSize={13} fontWeight="800" fill={labelFill}>WRISTBAND</SvgText>
        <SvgText x={36} y={65} fontSize={12} fill={smallFill}>Full name</SvgText>
        <SvgText x={118} y={65} fontSize={12} fill={smallFill}>Date of birth / MRN</SvgText>
        {/* Two checks — stacked rows, labels start-aligned inside the canvas */}
        <Circle cx={38} cy={102} r={12} fill={ok} />
        <SvgText x={38} y={107} fontSize={13} fontWeight="800" fill="#FFFFFF" textAnchor="middle">✓</SvgText>
        <SvgText x={60} y={107} fontSize={12} fontWeight="700" fill={labelFill}>Identifier 1 — full name</SvgText>
        <Circle cx={38} cy={130} r={12} fill={ok} />
        <SvgText x={38} y={135} fontSize={13} fontWeight="800" fill="#FFFFFF" textAnchor="middle">✓</SvgText>
        <SvgText x={60} y={135} fontSize={12} fontWeight="700" fill={labelFill}>Identifier 2 — DOB / MRN</SvgText>
        {/* Never: bed number */}
        <Rect x={20} y={152} width={190} height={46} rx={10} fill="none" stroke={DEFECT} strokeWidth={2} strokeDasharray="6 4" />
        <SvgText x={36} y={175} fontSize={12} fontWeight="800" fill={DEFECT}>BED 12</SvgText>
        <SvgText x={92} y={175} fontSize={11} fill={smallFill}>Bed / room number</SvgText>
        <Line x1={226} y1={158} x2={242} y2={174} stroke={DEFECT} strokeWidth={3.5} />
        <Line x1={242} y1={158} x2={226} y2={174} stroke={DEFECT} strokeWidth={3.5} />
        <SvgText x={252} y={171} fontSize={12} fontWeight="700" fill={DEFECT}>Never an</SvgText>
        <SvgText x={252} y={186} fontSize={12} fontWeight="700" fill={DEFECT}>identifier</SvgText>
        <SvgText x={170} y={224} fontSize={12} fontWeight="700" fill={SAFETY_ACCENT} textAnchor="middle">
          Two identifiers — band, chart and order
        </SvgText>
      </Svg>
    );
  }

  if (topic.diagram === "read-back") {
    const nodes = [
      { cx: 170, cy: 38, n: "1", label: "Prescriber gives", label2: "the order" },
      { cx: 283, cy: 140, n: "2", label: "Receiver writes it", label2: "reads it back" },
      { cx: 62, cy: 140, n: "3", label: "Prescriber confirms", label2: "it is correct" },
    ];
    return (
      <Svg width="100%" height={215} viewBox="0 0 340 215">
        {/* Cycle arrows */}
        <Path d="M 196 48 Q 262 74 276 112" fill="none" stroke={line} strokeWidth={3} />
        <Path d="M 276 112 L 264 106 L 270 122 Z" fill={line} />
        <Path d="M 254 152 Q 170 178 96 152" fill="none" stroke={line} strokeWidth={3} />
        <Path d="M 96 152 L 110 146 L 104 162 Z" fill={line} />
        <Path d="M 74 112 Q 86 74 144 48" fill="none" stroke={line} strokeWidth={3} />
        <Path d="M 144 48 L 130 44 L 136 60 Z" fill={line} />
        {nodes.map((nd) => (
          <React.Fragment key={nd.n}>
            <Circle cx={nd.cx} cy={nd.cy} r={17} fill={SAFETY_ACCENT} />
            <SvgText x={nd.cx} y={nd.cy + 5} fontSize={15} fontWeight="800" fill="#FFFFFF" textAnchor="middle">
              {nd.n}
            </SvgText>
            <SvgText x={nd.cx} y={nd.cy + 36} fontSize={11.5} fontWeight="700" fill={labelFill} textAnchor="middle">
              {nd.label}
            </SvgText>
            <SvgText x={nd.cx} y={nd.cy + 51} fontSize={11.5} fontWeight="700" fill={labelFill} textAnchor="middle">
              {nd.label2}
            </SvgText>
          </React.Fragment>
        ))}
        <SvgText x={170} y={208} fontSize={12} fontWeight="700" fill={SAFETY_ACCENT} textAnchor="middle">
          Then document and sign — every verbal / telephone order
        </SvgText>
      </Svg>
    );
  }

  if (topic.diagram === "five-moments") {
    const moments = [
      { cx: 52, cy: 52, n: "1", label: "Before patient", label2: "contact" },
      { cx: 288, cy: 52, n: "2", label: "Before an", label2: "aseptic task" },
      { cx: 288, cy: 168, n: "3", label: "After body-fluid", label2: "exposure risk" },
      { cx: 170, cy: 196, n: "4", label: "After patient", label2: "contact" },
      { cx: 52, cy: 168, n: "5", label: "After contact with", label2: "surroundings" },
    ];
    return (
      <Svg width="100%" height={252} viewBox="0 0 340 252">
        <Rect x={118} y={86} width={104} height={58} rx={12} fill={p.chipBg} stroke={line} strokeWidth={2.5} />
        <SvgText x={170} y={112} fontSize={14} fontWeight="800" fill={labelFill} textAnchor="middle">PATIENT</SvgText>
        <SvgText x={170} y={130} fontSize={11} fill={smallFill} textAnchor="middle">and surroundings</SvgText>
        {moments.map((m) => (
          <React.Fragment key={m.n}>
            <Circle cx={m.cx} cy={m.cy} r={15} fill={ok} />
            <SvgText x={m.cx} y={m.cy + 5} fontSize={14} fontWeight="800" fill="#FFFFFF" textAnchor="middle">
              {m.n}
            </SvgText>
            <SvgText
              x={m.cx}
              y={m.cy + (m.cy < 100 ? -24 : 34)}
              fontSize={11}
              fontWeight="700"
              fill={labelFill}
              textAnchor="middle"
            >
              {m.label}
            </SvgText>
            <SvgText
              x={m.cx}
              y={m.cy + (m.cy < 100 ? -11 : 47)}
              fontSize={11}
              fontWeight="700"
              fill={labelFill}
              textAnchor="middle"
            >
              {m.label2}
            </SvgText>
          </React.Fragment>
        ))}
      </Svg>
    );
  }

  return null;
}

/** Quoted official standard block — visually separate from teaching text. */
function StandardQuote({ code, text, isDark }: { code: string; text: string; isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <View
      style={{
        borderLeftWidth: 4,
        borderLeftColor: SAFETY_ACCENT,
        backgroundColor: SAFETY_ACCENT + "10",
        borderRadius: 8,
        padding: 12,
        marginBottom: 8,
      }}
    >
      <Text style={{ fontSize: Math.round(11 * ts), fontWeight: "800", color: SAFETY_ACCENT, marginBottom: 4 }}>
        {`STANDARD CODE & TOPIC — ${code}`}
      </Text>
      <Text style={{ fontSize: Math.round(13.5 * ts), lineHeight: Math.round(19 * ts), fontStyle: "italic", color: p.tp }}>
        {text}
      </Text>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Flashcards                                                          */
/* ------------------------------------------------------------------ */

interface Flashcard {
  id: string;
  front: string;
  back: string;
}

// Lesion topics prepend general-guidance/study-summary disclaimers to
// keyPoints (studyTopics lesionTopic). A "key point" flashcard must
// teach a clinical key point, not the disclaimer (loop 5D): the first
// non-disclaimer point is the answer, disclaimers ride along as a
// secondary note.
const DISCLAIMER_KEYPOINT_RE =
  /^(General guidance:|Study summaries:)/;

function keyPointCardBack(keyPoints: string[]): string | null {
  const clinical = keyPoints.find((k) => !DISCLAIMER_KEYPOINT_RE.test(k));
  if (!clinical) return null;
  const disclaimers = keyPoints.filter((k) => DISCLAIMER_KEYPOINT_RE.test(k));
  return disclaimers.length > 0
    ? `${clinical}\n\nNote: ${disclaimers.join(" ")}`
    : clinical;
}

function buildFlashcards(): Flashcard[] {
  const cards: Flashcard[] = [];
  for (const t of STUDY_TOPICS) {
    cards.push({ id: `lesion:${t.id}:spo2`, front: `${t.title} — target SpO2?`, back: t.spo2Target });
    const back = keyPointCardBack(t.keyPoints);
    if (back) {
      cards.push({ id: `lesion:${t.id}:key`, front: `${t.title} (${t.subtitle}) — recall its first key point`, back });
    }
  }
  for (const t of JCI_TOPICS) {
    t.flashcards.forEach((fc, i) => cards.push({ id: `jci:${t.id}:${i}`, front: fc.front, back: fc.back }));
  }
  for (const t of JCI_CHAPTER_TOPICS) {
    t.flashcards.forEach((fc, i) => cards.push({ id: `chapter:${t.id}:${i}`, front: fc.front, back: fc.back }));
  }
  for (const t of CLINICAL_TOPICS) {
    if (t.keyPoints.length > 0) {
      cards.push({ id: `clinical:${t.id}:key`, front: `${t.title} (${t.system}) — recall its first key point`, back: t.keyPoints[0] });
    }
  }
  PEARLS.forEach((pearl, i) => {
    cards.push({ id: `pearl:${i}`, front: pearl.prompt, back: `${pearl.text} (${pearl.source})` });
  });
  return cards;
}

function Flashcards({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const cards = useMemo(buildFlashcards, []);
  const [mode, setMode] = useState<"browse" | "review">("browse");
  const [reviewMap, setReviewMap] = useState<ReviewMap>({});
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    void loadReviewMap().then(setReviewMap);
  }, []);

  const dueIds = useMemo(() => dueCardIds(cards.map((x) => x.id), reviewMap, Date.now()), [cards, reviewMap]);
  const dueCards = useMemo(() => cards.filter((x) => dueIds.includes(x.id)), [cards, dueIds]);
  const active = mode === "review" ? dueCards : cards;
  const card = active[Math.min(idx, Math.max(0, active.length - 1))];

  const go = (delta: number) => {
    setFlipped(false);
    setIdx((i) => (i + delta + active.length) % active.length);
  };

  const rate = async (rating: "hard" | "good") => {
    if (!card) return;
    const next = { ...reviewMap, [card.id]: rateCard(reviewMap[card.id], rating, Date.now()) };
    setReviewMap(next);
    await saveReviewMap(next);
    setFlipped(false);
    setIdx((i) => (active.length <= 1 ? 0 : i % Math.max(1, active.length - 1)));
  };

  return (
    <CCard isDark={isDark}>
      <CTitle isDark={isDark} color={ACCENT}>Flashcards</CTitle>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 10 }}>
        <TouchableOpacity
          onPress={() => { setMode("browse"); setIdx(0); setFlipped(false); }}
          activeOpacity={0.75}
          style={{ flex: 1, borderRadius: 10, borderWidth: 1.5, paddingVertical: 9, alignItems: "center", borderColor: mode === "browse" ? ACCENT : p.border, backgroundColor: mode === "browse" ? ACCENT + "18" : p.chipBg }}
        >
          <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: p.tp }}>Browse all ({cards.length})</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => { setMode("review"); setIdx(0); setFlipped(false); }}
          activeOpacity={0.75}
          style={{ flex: 1, borderRadius: 10, borderWidth: 1.5, paddingVertical: 9, alignItems: "center", borderColor: mode === "review" ? ACCENT : p.border, backgroundColor: mode === "review" ? ACCENT + "18" : p.chipBg }}
        >
          <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "800", color: p.tp }}>Due today ({dueIds.length})</Text>
        </TouchableOpacity>
      </View>
      {!card ? (
        <Text style={{ fontSize: Math.round(13 * ts), color: p.tm, lineHeight: Math.round(18 * ts) }}>
          Nothing is due — every card is scheduled ahead. New and hard cards come back first.
        </Text>
      ) : (
        <>
          <TouchableOpacity
            onPress={() => setFlipped((f) => !f)}
            activeOpacity={0.85}
            style={{
              borderRadius: 12, borderWidth: 1.5, minHeight: 130, padding: 16,
              justifyContent: "center",
              backgroundColor: flipped ? ACCENT + "18" : p.chipBg,
              borderColor: flipped ? ACCENT : p.border,
            }}
          >
            <Text style={{ fontSize: Math.round(11 * ts), fontWeight: "700", color: p.tm, marginBottom: 6 }}>
              {flipped ? "ANSWER" : "QUESTION — tap to flip"}
            </Text>
            <Text style={{ fontSize: Math.round(15 * ts), fontWeight: "700", lineHeight: Math.round(21 * ts), color: p.tp }}>
              {flipped ? card.back : card.front}
            </Text>
          </TouchableOpacity>
          {mode === "review" && flipped ? (
            <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
              <TouchableOpacity
                onPress={() => void rate("hard")}
                activeOpacity={0.8}
                style={{ flex: 1, borderRadius: 10, paddingVertical: 11, alignItems: "center", backgroundColor: "#DC2626" }}
              >
                <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(13 * ts) }}>Hard — see it tomorrow</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => void rate("good")}
                activeOpacity={0.8}
                style={{ flex: 1, borderRadius: 10, paddingVertical: 11, alignItems: "center", backgroundColor: "#16A34A" }}
              >
                <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(13 * ts) }}>Good — schedule ahead</Text>
              </TouchableOpacity>
            </View>
          ) : null}
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
            <TouchableOpacity
              onPress={() => go(-1)}
              activeOpacity={0.75}
              style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, backgroundColor: p.chipBg, borderWidth: 1, borderColor: p.border }}
            >
              <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tm }}>Previous</Text>
            </TouchableOpacity>
            <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tm }}>
              {Math.min(idx + 1, active.length)} / {active.length}
            </Text>
            <TouchableOpacity
              onPress={() => go(1)}
              activeOpacity={0.75}
              style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, backgroundColor: p.chipBg, borderWidth: 1, borderColor: p.border }}
            >
              <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tm }}>Next</Text>
            </TouchableOpacity>
          </View>
          {mode === "browse" ? (
            <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 8 }}>
              Tip: switch to "Due today" to rate cards Hard / Good — hard cards resurface sooner, good cards are scheduled ahead (1 → 3 → 7 → 16 → 35 days).
            </Text>
          ) : null}
        </>
      )}
    </CCard>
  );
}

/* ------------------------------------------------------------------ */
/* Practice MCQs — compact 5-question block over the quiz engine       */
/* ------------------------------------------------------------------ */

const QUESTIONS_PER_ROUND = 5;

function PracticeQuiz({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const [seed, setSeed] = useState(() => Date.now());
  const questions: QuizQuestion[] = useMemo(
    () => generateQuiz(DRUGS, QUESTIONS_PER_ROUND, mulberry32(seed)),
    [seed],
  );
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  const q = questions[idx];
  const finished = !q;

  const restart = () => {
    setSeed(Date.now());
    setIdx(0);
    setPicked(null);
    setScore(0);
  };

  const pick = (i: number) => {
    if (picked !== null || !q) return;
    setPicked(i);
    if (i === q.correctIndex) setScore((s) => s + 1);
  };

  const next = () => {
    setPicked(null);
    setIdx((i) => i + 1);
  };

  if (finished) {
    return (
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={QUIZ_ACCENT}>Practice MCQs — round complete</CTitle>
        <Text style={{ fontSize: Math.round(20 * ts), fontWeight: "800", color: p.tp, marginVertical: 6 }}>
          Score: {score} / {questions.length}
        </Text>
        <Text style={{ fontSize: Math.round(13 * ts), color: p.tm, marginBottom: 12 }}>
          These questions were generated from the app&apos;s own formulary data — every correct answer is the exact value in the data.
        </Text>
        <TouchableOpacity
          onPress={restart}
          activeOpacity={0.8}
          style={{ backgroundColor: QUIZ_ACCENT, borderRadius: 12, paddingVertical: 12, alignItems: "center" }}
        >
          <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>New Round</Text>
        </TouchableOpacity>
      </CCard>
    );
  }

  return (
    <CCard isDark={isDark}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <Text style={{ flex: 1, fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tm }}>
          Practice MCQs — Question {idx + 1} / {questions.length}
        </Text>
        <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: QUIZ_ACCENT }}>Score: {score}</Text>
      </View>
      <Text style={{ fontSize: Math.round(16 * ts), fontWeight: "800", color: p.tp, marginTop: 10, lineHeight: Math.round(23 * ts) }}>
        {q.question}
      </Text>
      <View style={{ gap: 8, marginTop: 12 }}>
        {q.options.map((opt, i) => {
          const isCorrect = i === q.correctIndex;
          const isPicked = i === picked;
          const revealed = picked !== null;
          const bg = revealed && isCorrect ? "#16A34A" : revealed && isPicked ? "#DC2626" : p.chipBg;
          const fg = revealed && (isCorrect || isPicked) ? "#FFF" : p.tp;
          return (
            <TouchableOpacity
              key={i}
              onPress={() => pick(i)}
              activeOpacity={0.75}
              style={{
                borderRadius: 12, borderWidth: 1.5, paddingVertical: 12, paddingHorizontal: 14,
                backgroundColor: bg,
                borderColor: revealed && isCorrect ? "#16A34A" : revealed && isPicked ? "#DC2626" : p.border,
                flexDirection: "row", alignItems: "center", justifyContent: "space-between",
              }}
            >
              <Text style={{ flex: 1, fontSize: Math.round(14 * ts), fontWeight: "700", color: fg }}>{opt}</Text>
              {revealed && isCorrect ? <Feather name="check-circle" size={17} color="#FFF" /> : null}
              {revealed && isPicked && !isCorrect ? <Feather name="x-circle" size={17} color="#FFF" /> : null}
            </TouchableOpacity>
          );
        })}
      </View>
      {picked !== null && (
        <View style={{ marginTop: 12 }}>
          <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: picked === q.correctIndex ? "#16A34A" : "#DC2626" }}>
            {picked === q.correctIndex ? "Correct" : `Not quite — correct answer: ${q.correctText}`}
          </Text>
          <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginTop: 4, lineHeight: Math.round(17 * ts) }}>{q.explanation}</Text>
          <CRef isDark={isDark}>{`Reference: ${q.reference}`}</CRef>
          <TouchableOpacity
            onPress={next}
            activeOpacity={0.8}
            style={{ backgroundColor: QUIZ_ACCENT, borderRadius: 12, paddingVertical: 12, alignItems: "center", marginTop: 10 }}
          >
            <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>
              {idx + 1 >= questions.length ? "See Result" : "Next Question"}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </CCard>
  );
}

/* ------------------------------------------------------------------ */
/* Patient Safety MCQs — static set from the JCI topic content         */
/* ------------------------------------------------------------------ */

function SafetyQuiz({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const [seed, setSeed] = useState(() => Date.now());
  // Options are shuffled per question (audit F-31): stored key
  // positions are skewed, so fixed-order practice was guessable.
  const questions = useMemo(() => {
    const rng = mulberry32(seed);
    return SAFETY_MCQ.map((item) => {
      const correctText = item.options[item.correctIndex];
      const options = [...item.options];
      for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
      }
      return { ...item, options, correctIndex: options.indexOf(correctText) };
    });
  }, [seed]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  const q = questions[idx];
  const finished = !q;

  const restart = () => {
    setSeed(Date.now());
    setIdx(0);
    setPicked(null);
    setScore(0);
  };

  const pick = (i: number) => {
    if (picked !== null || !q) return;
    setPicked(i);
    if (i === q.correctIndex) setScore((s) => s + 1);
  };

  const next = () => {
    setPicked(null);
    setIdx((i) => i + 1);
  };

  if (finished) {
    return (
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={SAFETY_ACCENT}>Patient Safety MCQs — set complete</CTitle>
        <Text style={{ fontSize: Math.round(20 * ts), fontWeight: "800", color: p.tp, marginVertical: 6 }}>
          Score: {score} / {questions.length}
        </Text>
        <Text style={{ fontSize: Math.round(13 * ts), color: p.tm, marginBottom: 12 }}>
          Every correct answer is an exact statement from the Patient Safety topic content above.
        </Text>
        <TouchableOpacity
          onPress={restart}
          activeOpacity={0.8}
          style={{ backgroundColor: SAFETY_ACCENT, borderRadius: 12, paddingVertical: 12, alignItems: "center" }}
        >
          <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Restart Set</Text>
        </TouchableOpacity>
      </CCard>
    );
  }

  return (
    <CCard isDark={isDark}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tm }}>
          Patient Safety MCQs — Question {idx + 1} / {questions.length}
        </Text>
        <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: SAFETY_ACCENT }}>Score: {score}</Text>
      </View>
      <Text style={{ fontSize: Math.round(16 * ts), fontWeight: "800", color: p.tp, marginTop: 10, lineHeight: Math.round(23 * ts) }}>
        {q.question}
      </Text>
      <View style={{ gap: 8, marginTop: 12 }}>
        {q.options.map((opt, i) => {
          const isCorrect = i === q.correctIndex;
          const isPicked = i === picked;
          const revealed = picked !== null;
          const bg = revealed && isCorrect ? "#16A34A" : revealed && isPicked ? "#DC2626" : p.chipBg;
          const fg = revealed && (isCorrect || isPicked) ? "#FFF" : p.tp;
          return (
            <TouchableOpacity
              key={i}
              onPress={() => pick(i)}
              activeOpacity={0.75}
              style={{
                borderRadius: 12, borderWidth: 1.5, paddingVertical: 12, paddingHorizontal: 14,
                backgroundColor: bg,
                borderColor: revealed && isCorrect ? "#16A34A" : revealed && isPicked ? "#DC2626" : p.border,
                flexDirection: "row", alignItems: "center", justifyContent: "space-between",
              }}
            >
              <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "700", color: fg, flex: 1 }}>{opt}</Text>
              {revealed && isCorrect ? <Feather name="check-circle" size={17} color="#FFF" /> : null}
              {revealed && isPicked && !isCorrect ? <Feather name="x-circle" size={17} color="#FFF" /> : null}
            </TouchableOpacity>
          );
        })}
      </View>
      {picked !== null && (
        <View style={{ marginTop: 12 }}>
          <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "700", color: picked === q.correctIndex ? "#16A34A" : "#DC2626" }}>
            {picked === q.correctIndex ? "Correct" : `Not quite — correct answer: ${q.options[q.correctIndex]}`}
          </Text>
          <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginTop: 4, lineHeight: Math.round(17 * ts) }}>{q.explanation}</Text>
          <CRef isDark={isDark}>{`Reference: ${q.reference}`}</CRef>
          <TouchableOpacity
            onPress={next}
            activeOpacity={0.8}
            style={{ backgroundColor: SAFETY_ACCENT, borderRadius: 12, paddingVertical: 12, alignItems: "center", marginTop: 10 }}
          >
            <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>
              {idx + 1 >= questions.length ? "See Result" : "Next Question"}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </CCard>
  );
}

/* ------------------------------------------------------------------ */
/* Topic detail                                                        */
/* ------------------------------------------------------------------ */

function TopicDetail({ topic, isDark, onBack, onSheet }: { topic: StudyTopic; isDark: boolean; onBack: () => void; onSheet: (t: StudyTopic) => void }) {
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
        <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginBottom: 10 }}>{topic.subtitle}</Text>
        <TopicFigure topic={topic} isDark={isDark} />
      </CCard>

      <CBox isDark={isDark} color={ACCENT} title={`Target SpO2: ${topic.spo2Target}`} text="Post-op oxygen saturation target for this lesion, as stated in the source pathway." />

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Pathophysiology</CTitle>
        <CBullets isDark={isDark} items={topic.pathophysiology} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Key Points</CTitle>
        <CBullets isDark={isDark} items={topic.keyPoints} />
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark}>Care &amp; Management Points</CTitle>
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

/* ------------------------------------------------------------------ */
/* JCI topic detail                                                    */
/* ------------------------------------------------------------------ */

function JciTopicDetail({ topic, isDark, onBack, onSheet }: { topic: JciTopic; isDark: boolean; onBack: () => void; onSheet: (t: JciTopic) => void }) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <View style={{ gap: 12 }}>
      <TouchableOpacity
        onPress={onBack}
        activeOpacity={0.75}
        style={{ flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", paddingVertical: 6, paddingHorizontal: 4 }}
      >
        <Feather name="arrow-left" size={18} color={SAFETY_ACCENT} />
        <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "700", color: SAFETY_ACCENT }}>Back to topics</Text>
      </TouchableOpacity>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={SAFETY_ACCENT}>{topic.title}</CTitle>
        <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginBottom: 10 }}>{topic.subtitle}</Text>
        <Text style={{ fontSize: Math.round(13.5 * ts), lineHeight: Math.round(19 * ts), color: p.tp }}>
          {topic.intro}
        </Text>
        {topic.diagram ? (
          <View style={{ marginTop: 12 }}>
            <SafetyDiagram topic={topic} isDark={isDark} />
            <Text style={{ fontSize: Math.round(11 * ts), color: p.tm, textAlign: "center", marginTop: 4 }}>
              Schematic only — our own teaching diagram.
            </Text>
          </View>
        ) : null}
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={SAFETY_ACCENT}>The standard, in JCI&apos;s own words</CTitle>
        {topic.standards.map((s) => (
          <StandardQuote key={s.code} code={s.code} text={s.text} isDark={isDark} />
        ))}
        <CRef isDark={isDark}>{`Source: ${JCI_SOURCE_LINE}`}</CRef>
      </CCard>

      {topic.sections.map((sec) => (
        <CCard key={sec.heading} isDark={isDark}>
          <CTitle isDark={isDark}>{sec.heading}</CTitle>
          <CBullets isDark={isDark} items={sec.points} />
        </CCard>
      ))}

      <CCard isDark={isDark}>
        <CRef isDark={isDark}>{`Reference: ${topic.reference}`}</CRef>
        <View style={{ marginTop: 6 }}>
          <CRef isDark={isDark}>{JCI_ATTRIBUTION}</CRef>
        </View>
        <TouchableOpacity
          onPress={() => onSheet(topic)}
          activeOpacity={0.8}
          style={{ marginTop: 12, borderRadius: 11, borderWidth: 1.5, borderColor: SAFETY_ACCENT, backgroundColor: SAFETY_ACCENT + "14", paddingVertical: 11, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 7 }}
        >
          <Feather name="printer" size={15} color={SAFETY_ACCENT} />
          <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: SAFETY_ACCENT }}>Study Sheet</Text>
        </TouchableOpacity>
      </CCard>
    </View>
  );
}

/** Short SpO2 core for list pills: value only, cut at the first
 *  qualifier ("(", "—" or ";"). The full string stays in the topic. */
function shortSpo2(s: string): string {
  return s.split(/ \(| —|; /)[0];
}

/* ------------------------------------------------------------------ */
/* Hub                                                                 */
/* ------------------------------------------------------------------ */

function NormalHeartImage() {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <Text style={{ fontSize: 12, color: "#475569", textAlign: "center", paddingVertical: 24 }}>
        Normal heart reference image could not load (offline?). The lesion topics below still open.
      </Text>
    );
  }
  return (
    <Image
      source={{ uri: "/images/heart/normal-heart.jpg" }}
      style={{ width: "100%", height: 240 }}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel="Normal heart reference anatomy diagram"
      onError={() => setFailed(true)}
    />
  );
}

export function StudyHub({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedJciId, setSelectedJciId] = useState<string | null>(null);
  const [selectedClinicalId, setSelectedClinicalId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<{ data: StudySheetData; node?: React.ReactNode } | null>(null);
  const [showArchive, setShowArchive] = useState(false);
  const dailyPearl = useMemo(() => pearlForDate(new Date()), []);
  const selected = STUDY_TOPICS.find((t) => t.id === selectedId) ?? null;
  const selectedJci =
    JCI_TOPICS.find((t) => t.id === selectedJciId) ??
    JCI_CHAPTER_TOPICS.find((t) => t.id === selectedJciId) ??
    null;
  const selectedClinical = CLINICAL_TOPICS.find((t) => t.id === selectedClinicalId) ?? null;

  const lesionSheet = (t: StudyTopic) =>
    setSheet({
      data: {
        title: t.title,
        subtitle: t.subtitle,
        diagramCaption: TOPIC_IMAGES[t.id]
          ? `Anatomical diagram for ${t.title} (in app).`
          : "Simplified four-chamber heart schematic (in app) — schematic only, not to scale.",
        imageCredit: TOPIC_IMAGES[t.id]
          ? licenceLine(TOPIC_IMAGES[t.id]!.credit)
          : "Our own schematic drawing (PeadsCal).",
        sections: [
          { heading: `Target SpO2 — ${t.spo2Target}`, points: ["Post-op oxygen saturation target for this lesion, as stated in the source pathway."] },
          { heading: "Pathophysiology", points: t.pathophysiology },
          { heading: "Key Points", points: t.keyPoints },
          { heading: "Care & Management Points", points: t.carePoints },
        ],
        reference: t.reference,
      },
      node: <TopicFigure topic={t} isDark={isDark} />,
    });
  const jciSheet = (t: JciTopic) =>
    setSheet({
      data: {
        title: t.title,
        subtitle: t.subtitle,
        intro: [t.intro],
        diagramCaption: t.diagram ? "Teaching schematic (in app) — our own diagram." : undefined,
        imageCredit: t.diagram ? "Our own schematic drawing (PeadsCal)." : undefined,
        sections: [
          { heading: "Standard codes covered (official wording via the JCI Library link)", points: t.standards.map((x) => `${x.code} — ${x.text}`) },
          ...t.sections.map((sec) => ({ heading: sec.heading, points: sec.points })),
        ],
        reference: `${t.reference} ${JCI_ATTRIBUTION}`,
      },
      node: t.diagram ? <SafetyDiagram topic={t} isDark={isDark} /> : undefined,
    });
  const clinicalSheet = (t: ClinicalTopic) =>
    setSheet({
      data: {
        title: t.title,
        subtitle: `${t.subtitle} · ${t.system}`,
        intro: t.intro,
        diagramCaption: t.diagram ? "Teaching schematic (in app) — schematic only." : undefined,
        imageCredit: t.diagram ? "Our own schematic drawing (PeadsCal)." : undefined,
        sections: [
          { heading: "Key Points", points: t.keyPoints },
          { heading: "Care Points", points: t.carePoints },
        ],
        reference: t.reference,
      },
      node: t.diagram ? <ClinicalDiagram kind={t.diagram} isDark={isDark} /> : undefined,
    });

  if (sheet) {
    return <TopicSheet data={sheet.data} diagramNode={sheet.node} isDark={isDark} onBack={() => setSheet(null)} />;
  }
  if (selected) {
    return <TopicDetail topic={selected} isDark={isDark} onBack={() => setSelectedId(null)} onSheet={lesionSheet} />;
  }
  if (selectedJci) {
    return <JciTopicDetail topic={selectedJci} isDark={isDark} onBack={() => setSelectedJciId(null)} onSheet={jciSheet} />;
  }
  if (selectedClinical) {
    return (
      <ClinicalTopicDetail
        topic={selectedClinical}
        isDark={isDark}
        onBack={() => setSelectedClinicalId(null)}
        onSheet={clinicalSheet}
      />
    );
  }

  return (
    <View style={{ gap: 12 }}>
      <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm }}>
        {TOTAL_STUDY_TOPICS} study topics in this hub — {ILLUSTRATED_STUDY_TOPICS} of them carry a diagram or schematic.
      </Text>
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Cardiac Lesion Topics</CTitle>
        <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginBottom: 10 }}>
          Tap a topic for its diagram, pathophysiology and post-op care points.
        </Text>
        {/* Reference anatomy — the realistic normal heart every lesion
            diagram is compared against */}
        <View style={{ marginBottom: 12 }}>
          <View style={{ backgroundColor: "#F8FAFC", borderRadius: 10, padding: 8 }}>
            <NormalHeartImage />
          </View>
          <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tp, textAlign: "center", marginTop: 5 }}>
            Normal heart — reference anatomy
          </Text>
          <Text style={{ fontSize: Math.round(10 * ts), color: p.tm, textAlign: "center", marginTop: 1 }}>
            Image: {licenceLine("Blausen Medical · CC BY 3.0")}
          </Text>
        </View>
        <View style={{ gap: 8 }}>
          {STUDY_TOPICS.map((t) => (
            <TouchableOpacity
              key={t.id}
              onPress={() => setSelectedId(t.id)}
              activeOpacity={0.75}
              style={{
                borderRadius: 12, borderWidth: 1.5, padding: 12,
                backgroundColor: p.chipBg, borderColor: p.border,
                flexDirection: "row", alignItems: "center", gap: 10,
              }}
            >
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ fontSize: Math.round(14.5 * ts), fontWeight: "800", color: p.tp }}>{t.title}</Text>
                <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginTop: 2 }}>{t.subtitle}</Text>
              </View>
              <View style={{ backgroundColor: ACCENT + "20", borderColor: ACCENT, borderWidth: 1, borderRadius: 14, paddingHorizontal: 9, paddingVertical: 4, flexShrink: 0, maxWidth: "52%" }}>
                <Text numberOfLines={1} style={{ fontSize: Math.round(11 * ts), fontWeight: "700", color: ACCENT }}>{`SpO2 ${shortSpo2(t.spo2Target)}`}</Text>
              </View>
              <Feather name="chevron-right" size={18} color={p.tm} />
            </TouchableOpacity>
          ))}
        </View>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={SAFETY_ACCENT}>Patient Safety Topics — JCI</CTitle>
        <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginBottom: 10 }}>
          The five International Patient Safety Goals, falls (AOP), and the MMU, PCI and AOP chapters — each topic shows the official standard in JCI&apos;s own words, then our teaching explanation.
        </Text>
        <View style={{ gap: 8 }}>
          {JCI_TOPICS.map((t) => (
            <TouchableOpacity
              key={t.id}
              onPress={() => setSelectedJciId(t.id)}
              activeOpacity={0.75}
              style={{
                borderRadius: 12, borderWidth: 1.5, padding: 12,
                backgroundColor: p.chipBg, borderColor: p.border,
                flexDirection: "row", alignItems: "center", gap: 10,
              }}
            >
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ fontSize: Math.round(14.5 * ts), fontWeight: "800", color: p.tp }}>{t.title}</Text>
                <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginTop: 2 }}>{t.subtitle}</Text>
              </View>
              <View style={{ backgroundColor: SAFETY_ACCENT + "20", borderColor: SAFETY_ACCENT, borderWidth: 1, borderRadius: 14, paddingHorizontal: 9, paddingVertical: 4, flexShrink: 0, maxWidth: "52%" }}>
                <Text numberOfLines={1} style={{ fontSize: Math.round(11 * ts), fontWeight: "700", color: SAFETY_ACCENT }}>{t.codes[0]}</Text>
              </View>
              <Feather name="chevron-right" size={18} color={p.tm} />
            </TouchableOpacity>
          ))}
        </View>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Clinical Topics — By System</CTitle>
        <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginBottom: 10 }}>
          Respiratory, neuro, renal &amp; fluids, sepsis and neonatal topics — most carry a schematic diagram (status epilepticus does not).
        </Text>
        <View style={{ gap: 8 }}>
          {CLINICAL_TOPICS.map((t) => (
            <TouchableOpacity
              key={t.id}
              onPress={() => setSelectedClinicalId(t.id)}
              activeOpacity={0.75}
              style={{
                borderRadius: 12, borderWidth: 1.5, padding: 12,
                backgroundColor: p.chipBg, borderColor: p.border,
                flexDirection: "row", alignItems: "center", gap: 10,
              }}
            >
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ fontSize: Math.round(14.5 * ts), fontWeight: "800", color: p.tp }}>{t.title}</Text>
                <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginTop: 2 }}>{t.subtitle}</Text>
              </View>
              <View style={{ backgroundColor: ACCENT + "20", borderColor: ACCENT, borderWidth: 1, borderRadius: 14, paddingHorizontal: 9, paddingVertical: 4, flexShrink: 0, maxWidth: "52%" }}>
                <Text numberOfLines={1} style={{ fontSize: Math.round(11 * ts), fontWeight: "700", color: ACCENT }}>{t.system}</Text>
              </View>
              <Feather name="chevron-right" size={18} color={p.tm} />
            </TouchableOpacity>
          ))}
        </View>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={SAFETY_ACCENT}>JCI Chapter Overviews</CTitle>
        <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginBottom: 10 }}>
          {JCI_CHAPTER_COVERAGE_NOTE} Care of patients, access, anaesthesia &amp; surgery, patient-centred care, staff, facilities, information and governance — standard codes and topics only (official wording via the JCI Library link), teaching points in our words.
        </Text>
        <View style={{ gap: 8 }}>
          {JCI_CHAPTER_TOPICS.map((t) => (
            <TouchableOpacity
              key={t.id}
              onPress={() => setSelectedJciId(t.id)}
              activeOpacity={0.75}
              style={{
                borderRadius: 12, borderWidth: 1.5, padding: 12,
                backgroundColor: p.chipBg, borderColor: p.border,
                flexDirection: "row", alignItems: "center", gap: 10,
              }}
            >
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ fontSize: Math.round(14.5 * ts), fontWeight: "800", color: p.tp }}>{t.title}</Text>
                <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginTop: 2 }}>{t.subtitle}</Text>
              </View>
              <View style={{ backgroundColor: SAFETY_ACCENT + "20", borderColor: SAFETY_ACCENT, borderWidth: 1, borderRadius: 14, paddingHorizontal: 9, paddingVertical: 4, flexShrink: 0, maxWidth: "52%" }}>
                <Text numberOfLines={1} style={{ fontSize: Math.round(11 * ts), fontWeight: "700", color: SAFETY_ACCENT }}>{t.codes[0]}</Text>
              </View>
              <Feather name="chevron-right" size={18} color={p.tm} />
            </TouchableOpacity>
          ))}
        </View>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Daily Pearl</CTitle>
        <Text style={{ fontSize: Math.round(13.5 * ts), lineHeight: Math.round(19 * ts), color: p.tp }}>
          {dailyPearl.text}
        </Text>
        <View style={{ marginTop: 8 }}>
          <CRef isDark={isDark}>{`Source: ${dailyPearl.source}`}</CRef>
        </View>
        <TouchableOpacity
          onPress={() => setShowArchive((s) => !s)}
          activeOpacity={0.75}
          style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10, alignSelf: "flex-start" }}
        >
          <Feather name={showArchive ? "chevron-up" : "chevron-down"} size={16} color={ACCENT} />
          <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: ACCENT }}>
            {showArchive ? "Hide all pearls" : `All pearls (${PEARLS.length})`}
          </Text>
        </TouchableOpacity>
        {showArchive ? (
          <View style={{ gap: 10, marginTop: 10 }}>
            {PEARLS.map((pearl, i) => (
              <View key={i} style={{ borderTopWidth: 1, borderTopColor: p.border, paddingTop: 8 }}>
                <Text style={{ fontSize: Math.round(12.5 * ts), lineHeight: Math.round(17 * ts), color: isDark ? "#CBD5E1" : "#334155" }}>
                  {pearl.text}
                </Text>
                <CRef isDark={isDark}>{pearl.source}</CRef>
              </View>
            ))}
          </View>
        ) : null}
      </CCard>

      <Flashcards isDark={isDark} />

      <PracticeQuiz isDark={isDark} />

      <SafetyQuiz isDark={isDark} />

      <ExamMode isDark={isDark} />

      <VentSim isDark={isDark} onOpenTopic={(id) => setSelectedClinicalId(id)} />

      <CardiacSim isDark={isDark} />

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Image Credits</CTitle>
        <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginBottom: 8 }}>
          The real films and anatomical diagrams in this hub are open-licence images from Wikimedia Commons:
        </Text>
        <CBullets
          isDark={isDark}
          items={[
            "Bronchiolitis chest film — Di Nardo et al., CC BY 2.0",
            "ARDS chest film — Samir, CC BY-SA 3.0",
            "Lobar pneumonia chest film — Mikael Häggström, CC0",
            "Neonatal RDS chest film — Mikael Häggström, CC0",
            "Normal heart, sectional anatomy — Blausen Medical, CC BY 3.0",
            "ASD, PDA and coarctation diagrams — Blausen.com staff (2014), CC BY 3.0",
            "Tetralogy of Fallot and VSD diagrams — Mariana Ruiz (LadyofHats), public domain",
            "TGA diagram — Centers for Disease Control and Prevention, CC0",
            "TAPVC and truncus arteriosus diagrams — Centers for Disease Control and Prevention, public domain",
            "Fontan diagram — RupertMillard, after Wapcaplet, CC BY-SA 3.0",
            "Single-ventricle surgical stages figure — Datta et al. (2023), CC BY 4.0",
          ]}
        />
        <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 8, lineHeight: Math.round(16 * ts) }}>
          Licences: CC BY 2.0 creativecommons.org/licenses/by/2.0 · CC BY 3.0
          creativecommons.org/licenses/by/3.0 · CC BY 4.0 creativecommons.org/licenses/by/4.0 ·
          CC BY-SA 3.0 creativecommons.org/licenses/by-sa/3.0 · CC0
          creativecommons.org/publicdomain/zero/1.0. Images are displayed resized; see the
          Wikimedia Commons source for each original. The same credit travels on printed/shared
          study sheets.
        </Text>
        <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 8, lineHeight: Math.round(16 * ts) }}>
          The post-op cardiac chest X-ray and the remaining lesion diagrams (PA banding, BT shunt,
          CAVSD, Ross, Ross–Konno, mechanical AVR, interrupted aortic arch) are our own schematics —
          no open-licence image exists for them.
        </Text>
      </CCard>

      <CRef isDark={isDark}>
        Lesion topic content is taken from the app&apos;s cardiac surgery pathways; formulary quiz questions are generated from the app&apos;s formulary data. Patient Safety topics list codes/topics, not official text: standards from the {JCI_SOURCE_LINE}; all explanations are our own teaching wording. {JCI_ATTRIBUTION} No hospital name is used in this hub.
      </CRef>
    </View>
  );
}
