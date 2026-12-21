/**
 * PcicuHub — menu of post-op cardiac surgery tools for the PCICU.
 * Tiles navigate to /tool/[id] with the tile key.
 *
 * DECLARATION ORDER: module-level data constants first, helper
 * components next, exported screen component LAST. Do not reorder —
 * a past TDZ bug crashed the app.
 */
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  CRef,
  CScreenHead,
  palette,
  useTs,
} from "@/components/cardiac/CardiacUI";
import { LESIONS } from "@/constants/lesionPathways";

interface PcicuTile {
  key: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
}

const TILES: PcicuTile[] = [
  {
    key: "lesion-pathways",
    title: "Lesion Post-Op Pathways",
    subtitle: `PDA · BT shunt · TOF · Glenn · Fontan · Switch · ${LESIONS.length} operations`,
    icon: "heart",
    color: "#E53E3E",
  },
  {
    key: "handover",
    title: "STICH Handover",
    subtitle: "Theatre → ICU handover · technology transfer · nurse & registrar must-dos",
    icon: "repeat",
    color: "#0D9488",
  },
  {
    key: "jet",
    title: "JET Protocol",
    subtitle: "Junctional ectopic tachycardia — cooling · electrolytes · amiodarone",
    icon: "activity",
    color: "#DC2626",
  },
  {
    key: "lcos",
    title: "Low Cardiac Output (LCOS)",
    subtitle: "Recognise low CO · CO = HR × SV · first steps",
    icon: "trending-down",
    color: "#EA580C",
  },
  {
    key: "postop-htn",
    title: "Post-Op Hypertension",
    subtitle: "BP limits · esmolol & SNP titration · centile table",
    icon: "trending-up",
    color: "#B45309",
  },
  {
    key: "pht-crisis",
    title: "Pulmonary Hypertension Crisis",
    subtitle: "Crisis signs · fentanyl · hand-ventilate 100% O2",
    icon: "wind",
    color: "#7C3AED",
  },
  {
    key: "pacing",
    title: "Epicardial Pacing Helper",
    subtitle: "Modes DDD · VVI · AAI · hourly record · threshold checks",
    icon: "zap",
    color: "#0369A1",
  },
  {
    key: "drain-tracker",
    title: "Chest Drain Tracker",
    subtitle: "Drain losses mL/kg · 10 mL/kg/hr alert · removal analgesia",
    icon: "clipboard",
    color: "#0369A1",
  },
  {
    key: "open-chest",
    title: "Open Chest & Closure",
    subtitle: "Open-chest care · no external compressions · closure checklist",
    icon: "unlock",
    color: "#B91C1C",
  },
  {
    key: "blood-products",
    title: "Post-Bypass Blood Products",
    subtitle: "PRBC · FFP · platelets · cryoprecipitate by weight",
    icon: "droplet",
    color: "#B91C1C",
  },
  {
    key: "vis",
    title: "VIS Calculator",
    subtitle: "Vasoactive-Inotropic Score (existing tool)",
    icon: "heart",
    color: "#E53E3E",
  },
];

function PcicuTileCard({ isDark, tile }: { isDark: boolean; tile: PcicuTile }) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <TouchableOpacity
      onPress={() => router.push({ pathname: "/tool/[id]", params: { id: tile.key } })}
      activeOpacity={0.75}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        minHeight: 68,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: tile.color + "40",
        backgroundColor: p.card,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 4,
          backgroundColor: tile.color,
        }}
      />
      <View
        style={{
          width: 46,
          height: 46,
          borderRadius: 12,
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          marginLeft: 4,
          backgroundColor: tile.color + "1A",
        }}
      >
        <Feather name={tile.icon as any} size={22} color={tile.color} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontSize: Math.round(15 * ts), fontWeight: "700", color: p.tp, marginBottom: 3 }} numberOfLines={2}>
          {tile.title}
        </Text>
        <Text style={{ fontSize: Math.round(12 * ts), lineHeight: Math.round(17 * ts), color: p.tm }} numberOfLines={2}>
          {tile.subtitle}
        </Text>
      </View>
      <Feather name="chevron-right" size={20} color={tile.color} />
    </TouchableOpacity>
  );
}

export function PcicuHub({ isDark }: { isDark: boolean }) {
  return (
    <View style={{ gap: 12 }}>
      <CScreenHead isDark={isDark} color="#E53E3E" kicker="PCICU · CARDIAC SURGERY">
        Post-op cardiac surgery tools — lesion pathways, handover, pacing, drains and problem cards. Lesion pathways are PeadsCal's own general guidance (Nelson 22e / Harriet Lane 24e as reference texts, specialist review pending); the remaining problem cards are older unit-folder-derived material, labelled per card and not yet rewritten.
      </CScreenHead>
      {TILES.map((tile) => (
        <PcicuTileCard key={tile.key} isDark={isDark} tile={tile} />
      ))}
      <CRef isDark={isDark}>
        References: lesion pathways — Nelson 22e · Harriet Lane 24e (specialist review pending); other cards — ICU Cardiac Information Folder (undated — labelled per card) · Harriet Lane 24e · AHA PALS 2025
      </CRef>
    </View>
  );
}
