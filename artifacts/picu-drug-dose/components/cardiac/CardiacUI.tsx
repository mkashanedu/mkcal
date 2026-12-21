/**
 * Shared UI primitives for the PCICU / cardiac surgery tools.
 * Visual language matches app/tool/[id].tsx (dark-teal identity, high
 * contrast, glove-friendly targets). Every component takes { isDark } and
 * reads the user's text-size setting itself, so cardiac screens can live
 * in their own files instead of growing the tool switch further.
 *
 * DECLARATION ORDER: helpers and primitives are defined top-to-bottom
 * before any composite component that uses them. Do not move a component
 * above a helper it references.
 */
import React, { useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { usePreferences } from "@/context/PreferencesContext";
import { usePatientChangeReset } from "@/context/WeightContext";

export function useTs(): number {
  const { textScale } = usePreferences();
  return textScale;
}

export interface CardiacPalette {
  card: string;
  border: string;
  tp: string;
  tm: string;
  inputBg: string;
  chipBg: string;
}

export function palette(isDark: boolean): CardiacPalette {
  return {
    card: isDark ? "#0B352B" : "#FFFFFF",
    border: isDark ? "#1D5243" : "#E2E8F0",
    tp: isDark ? "#C9E8DF" : "#0D1B2A",
    tm: isDark ? "#83ACA1" : "#8A9BB0",
    inputBg: isDark ? "#041B16" : "#F8FAFC",
    chipBg: isDark ? "#041B16" : "#F1F5F9",
  };
}

/** Standard content card. */
export function CCard({ isDark, children }: { isDark: boolean; children: React.ReactNode }) {
  const p = palette(isDark);
  return (
    <View style={{ backgroundColor: p.card, borderRadius: 14, borderWidth: 1, borderColor: p.border, padding: 14 }}>
      {children}
    </View>
  );
}

/** Bold title line inside a card. */
export function CTitle({ isDark, color, children }: { isDark: boolean; color?: string; children: React.ReactNode }) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <Text style={{ fontSize: Math.round(15 * ts), fontWeight: "800", color: color ?? p.tp, marginBottom: 6 }}>
      {children}
    </Text>
  );
}

/** Body paragraph. */
export function CBody({ isDark, children, style }: { isDark: boolean; children: React.ReactNode; style?: object }) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <Text style={[{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts) }, style]}>
      {children}
    </Text>
  );
}

/** Bullet list with small coloured markers. */
export function CBullets({ isDark, items, color }: { isDark: boolean; items: string[]; color?: string }) {
  const ts = useTs();
  const p = palette(isDark);
  const dot = color ?? "#0D9488";
  return (
    <View style={{ gap: 5 }}>
      {items.map((item) => (
        <View key={item} style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: dot, marginTop: Math.round(6 * ts) }} />
          <Text style={{ flex: 1, fontSize: Math.round(12.5 * ts), lineHeight: Math.round(17 * ts), color: isDark ? "#CBD5E1" : "#334155" }}>
            {item}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Tinted info / warning box with a title and bullet lines. */
export function CBox({
  isDark, color, title, items, text,
}: {
  isDark: boolean; color: string; title: string; items?: string[]; text?: string;
}) {
  const ts = useTs();
  return (
    <View style={{ backgroundColor: color + "12", borderColor: color + "45", borderWidth: 1.5, borderRadius: 12, padding: 12, gap: 6 }}>
      <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color }}>{title}</Text>
      {text ? (
        <Text style={{ fontSize: Math.round(12.5 * ts), lineHeight: Math.round(17 * ts), color: isDark ? "#CBD5E1" : "#334155" }}>{text}</Text>
      ) : null}
      {items ? <CBullets isDark={isDark} items={items} color={color} /> : null}
    </View>
  );
}

/** Italic reference line printed at the foot of a card/screen. */
export function CRef({ isDark, children }: { isDark: boolean; children: React.ReactNode }) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <Text style={{ fontSize: Math.round(10.5 * ts), color: p.tm, fontStyle: "italic", lineHeight: Math.round(15 * ts) }}>
      {children}
    </Text>
  );
}

/** Label + value row (label left, bold value right). */
export function CRow({ isDark, label, value }: { isDark: boolean; label: string; value: string }) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10, paddingVertical: 4 }}>
      <Text style={{ flex: 1, fontSize: Math.round(13 * ts), color: p.tm }}>{label}</Text>
      <Text style={{ flex: 1, fontSize: Math.round(13 * ts), fontWeight: "700", color: p.tp, textAlign: "right" }}>{value}</Text>
    </View>
  );
}

/** Big tappable checklist (own state; resets on patient identity change + unmount). */
export function CChecklist({ isDark, items, color }: { isDark: boolean; items: string[]; color?: string }) {
  const ts = useTs();
  const p = palette(isDark);
  const accent = color ?? "#0D9488";
  const [done, setDone] = useState<boolean[]>(() => items.map(() => false));
  // Census (loop11-2 M2): ticks belong to ONE patient — open-chest/
  // closure/handover/pacing/read-back/time-out checklists must not
  // stay ticked for the next child while the screen stays mounted
  // across a profile switch/sync/reset.
  usePatientChangeReset(() => setDone(items.map(() => false)), "identity");
  const doneCount = done.filter(Boolean).length;
  return (
    <View style={{ gap: 6 }}>
      {items.map((item, idx) => {
        const on = !!done[idx];
        return (
          <TouchableOpacity
            key={item}
            activeOpacity={0.75}
            onPress={() => setDone((prev) => prev.map((v, j) => (j === idx ? !v : v)))}
            style={{
              flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 11,
              borderRadius: 10, borderWidth: 1.5,
              backgroundColor: on ? accent + "20" : p.chipBg,
              borderColor: on ? accent : p.border,
            }}
          >
            <View style={{
              width: 22, height: 22, borderRadius: 6, alignItems: "center", justifyContent: "center",
              backgroundColor: on ? accent : "transparent", borderWidth: on ? 0 : 2,
              borderColor: isDark ? "#3D6470" : "#CBD5E1", marginTop: 1,
            }}>
              {on ? <Feather name="check" size={14} color="#FFFFFF" /> : null}
            </View>
            <Text style={{
              flex: 1, fontSize: Math.round(13 * ts), lineHeight: Math.round(18 * ts),
              color: on ? p.tm : (isDark ? "#CBD5E1" : "#334155"),
              textDecorationLine: on ? "line-through" : "none",
            }}>
              {item}
            </Text>
          </TouchableOpacity>
        );
      })}
      <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, textAlign: "right" }}>
        {doneCount} / {items.length} done
      </Text>
    </View>
  );
}

/** Section heading used at the top of a cardiac screen (above the cards). */
export function CScreenHead({ isDark, color, kicker, children }: {
  isDark: boolean; color: string; kicker: string; children: React.ReactNode;
}) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "700", color }}>{kicker}</Text>
        <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 2, lineHeight: Math.round(16 * ts) }}>{children}</Text>
      </View>
    </View>
  );
}

/**
 * Text input in the app's inline input style.
 * `keyboard` defaults to "decimal-pad" (most CInput fields are numeric —
 * weights, doses, volumes). TEXT fields (names, titles, searches) MUST
 * pass keyboard="default" — before v14 every field inherited the number
 * pad, which is the bug Kashan reported.
 */
export function CInput({ isDark, value, onChange, placeholder, keyboard = "decimal-pad", editable = true }: {
  isDark: boolean; value: string; onChange: (t: string) => void; placeholder?: string;
  keyboard?: "default" | "decimal-pad" | "number-pad" | "numbers-and-punctuation";
  editable?: boolean;
}) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <TextInput
      style={{
        color: p.tp, backgroundColor: p.inputBg, borderColor: p.border, borderWidth: 1,
        borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10,
        fontSize: Math.round(16 * ts), fontWeight: "600", opacity: editable ? 1 : 0.6,
      }}
      value={value}
      onChangeText={onChange}
      editable={editable}
      keyboardType={keyboard}
      placeholder={placeholder}
      placeholderTextColor={p.tm}
    />
  );
}

/** Selectable pill chip (min 40px tall target for gloved use). */
export function CChip({ isDark, label, color, selected, onPress }: {
  isDark: boolean; label: string; color: string; selected: boolean; onPress: () => void;
}) {
  const ts = useTs();
  const p = palette(isDark);
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      style={{
        paddingHorizontal: 13, paddingVertical: 9, borderRadius: 20, borderWidth: 1.5, minHeight: 40,
        justifyContent: "center",
        backgroundColor: selected ? color : p.chipBg,
        borderColor: selected ? color : p.border,
      }}
    >
      <Text style={{ fontSize: Math.round(12.5 * ts), fontWeight: "700", color: selected ? "#FFF" : p.tm }}>{label}</Text>
    </TouchableOpacity>
  );
}
