/**
 * Mock Survey / Tracer checklists — self-audit aid in the Patient
 * Safety hub. Items are our own words, derived from the substance of
 * the JCI 8th-edition standards quoted in this hub. NOT an official
 * JCI tool. Ticks are stored on this device only.
 */
import React, { useEffect, useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";

import { CCard, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { TRACER_AREAS, tracerScore } from "@/lib/tracerChecklists";

const STORAGE_KEY = "peadscal_tracer_v1";
const ACCENT = "#059669";

export function TracerChecklists({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(TRACER_AREAS[0]?.id ?? null);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const arr = JSON.parse(raw);
          if (Array.isArray(arr)) setTicked(new Set(arr.filter((x) => typeof x === "string")));
        }
      } catch { /* start empty */ }
    })();
  }, []);

  const persist = async (next: Set<string>) => {
    setTicked(next);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
    } catch { /* ignore */ }
  };

  const toggle = (key: string) => {
    const next = new Set(ticked);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    void persist(next);
  };

  const score = useMemo(() => tracerScore(ticked), [ticked]);

  return (
    <CCard isDark={isDark}>
      <CTitle isDark={isDark} color={ACCENT}>Mock Survey — Tracer Checklists</CTitle>
      <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(17 * ts), marginBottom: 10 }}>
        Self-audit aid, aligned with JCI 8th edition — not an official JCI tool. Walk the unit like a surveyor:
        tick what you can evidence right now. Ticks stay on this device.
      </Text>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
        <Text style={{ fontSize: Math.round(15 * ts), fontWeight: "800", color: p.tp }}>
          Overall: {score.checked} / {score.total} — {score.percent}%
        </Text>
        <TouchableOpacity
          onPress={() => void persist(new Set())}
          activeOpacity={0.75}
          style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 9, borderWidth: 1, borderColor: "#DC2626", backgroundColor: "#DC262612" }}
        >
          <Text style={{ fontSize: Math.round(12 * ts), fontWeight: "700", color: "#DC2626" }}>Reset all</Text>
        </TouchableOpacity>
      </View>
      <View style={{ gap: 8 }}>
        {TRACER_AREAS.map((area) => {
          const aScore = score.perArea.find((x) => x.id === area.id);
          const isOpen = open === area.id;
          return (
            <View key={area.id} style={{ borderWidth: 1.5, borderColor: p.border, borderRadius: 12, backgroundColor: p.chipBg, padding: 12 }}>
              <TouchableOpacity
                onPress={() => setOpen(isOpen ? null : area.id)}
                activeOpacity={0.75}
                style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: p.tp }}>{area.title}</Text>
                  <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 1 }}>
                    {area.codes.join(" · ")} — {aScore?.checked ?? 0}/{area.items.length} ({aScore?.percent ?? 0}%)
                  </Text>
                </View>
                <Feather name={isOpen ? "chevron-up" : "chevron-down"} size={18} color={p.tm} />
              </TouchableOpacity>
              {isOpen ? (
                <View style={{ gap: 8, marginTop: 10 }}>
                  {area.items.map((item, i) => {
                    const key = `${area.id}:${i}`;
                    const on = ticked.has(key);
                    return (
                      <TouchableOpacity
                        key={key}
                        onPress={() => toggle(key)}
                        activeOpacity={0.75}
                        style={{ flexDirection: "row", gap: 9, alignItems: "flex-start" }}
                      >
                        <View
                          style={{
                            width: 22, height: 22, borderRadius: 6, marginTop: 1,
                            borderWidth: 1.5, borderColor: on ? ACCENT : p.border,
                            backgroundColor: on ? ACCENT : "transparent",
                            alignItems: "center", justifyContent: "center",
                          }}
                        >
                          {on ? <Feather name="check" size={14} color="#FFF" /> : null}
                        </View>
                        <Text style={{ flex: 1, fontSize: Math.round(12.5 * ts), lineHeight: Math.round(17 * ts), color: p.tp }}>
                          {item}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
      <View style={{ marginTop: 10 }}>
        <CRef isDark={isDark}>
          Checklist wording is our own, derived from the standards quoted above. JCI Accreditation Standards for
          Hospitals, 8th Edition (2025). PeadsCal is not affiliated with JCI.
        </CRef>
      </View>
    </CCard>
  );
}
