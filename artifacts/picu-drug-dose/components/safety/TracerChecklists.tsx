/**
 * Mock Survey / Tracer checklists — self-audit aid in the Patient
 * Safety hub. Items are our own words, aligned with the JCI
 * 8th-edition standards quoted in this hub; some items summarise
 * JCI's public Summary of Changes / general practice and go beyond
 * the quoted statements (not quoted requirements). NOT an official
 * JCI tool. Ticks are stored on this device only.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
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
  // Pre-load ops (loop12-2 m2): "Reset all" / untick before load
  // must not be union-resurrected, and persist must not clobber
  // storage before the read lands. Ops replay over stored in order.
  const loadedRef = useRef(false);
  const preLoadOpsRef = useRef<Array<{ reset?: boolean; key?: string; on?: boolean }>>([]);
  const tickedRef = useRef(ticked);
  // Date binding (loop14-2 tracer/M3 family): ticks claim "what
  // you can evidence right now" but persisted undated forever, so
  // last month's walk-round read as today's evidence. Stored as
  // {date, ticks} for TODAY only; a previous day's (or undated
  // legacy) set is not restored, and a screen left mounted past
  // midnight resets with a stale notice (bundles precedent).
  const [tracerDateStr, setTracerDateStr] = useState(() => new Date().toDateString());
  const tracerDateRef = useRef(tracerDateStr);
  const [tracerStaleNotice, setTracerStaleNotice] = useState(false);
  // Read-failure guard (loop15-2 M-B): ordinary persists suppress
  // + retry-merge until the stored ticks are actually read; an
  // explicit reset wins whole. Suppression never expires after
  // one write.
  const tracerReadFailedRef = useRef(false);
  const tracerReadFailedBaseRef = useRef<Set<string>>(new Set());
  const tracerRetryInFlightRef = useRef(false);
  useEffect(() => {
    const t = setInterval(() => {
      const today = new Date().toDateString();
      if (today === tracerDateRef.current) return;
      const hadTicks = tickedRef.current.size > 0;
      tracerDateRef.current = today;
      setTracerDateStr(today);
      preLoadOpsRef.current = []; // yesterday's ops never replay into today
      tickedRef.current = new Set();
      setTicked(new Set());
      if (hadTicks) setTracerStaleNotice(true);
      tracerReadFailedRef.current = false; // stored set is yesterday's now (stale)
      if (loadedRef.current)
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ date: today, ticks: [] })).catch(() => {});
    }, 60000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    (async () => {
      let stored = new Set<string>();
      let readFailed = false;
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          // Fresh date at load-landing: yesterday's/undated ticks
          // are stale evidence, never restored as today's.
          const ticks = Array.isArray(parsed) ? null
            : parsed?.date === new Date().toDateString() && Array.isArray(parsed.ticks)
              ? parsed.ticks : null;
          if (ticks) stored = new Set(ticks.filter((x: unknown) => typeof x === "string"));
          else if ((Array.isArray(parsed) && parsed.length > 0) ||
                   (Array.isArray(parsed?.ticks) && parsed.ticks.length > 0))
            setTracerStaleNotice(true);
        }
      } catch { readFailed = true; }
      const merged = new Set(stored);
      // Net-zero pre-load toggle (loop13-2 m6): tick-then-untick
      // of a key the user never saw stored is a no-op over stored,
      // not a delete. Only an explicit reset clears stored ticks;
      // unticking a tick made after that reset deletes it again.
      let resetSeen = false;
      for (const op of preLoadOpsRef.current) {
        if (op.reset) { merged.clear(); resetSeen = true; }
        else if (op.key) {
          if (op.on) merged.add(op.key);
          else if (resetSeen) merged.delete(op.key);
        }
      }
      const hadReset = resetSeen;
      preLoadOpsRef.current = [];
      loadedRef.current = true;
      tickedRef.current = merged;
      setTicked(merged);
      // Failed read without an explicit reset: writing the
      // ops-only set would erase the unread stored ticks (M-B).
      // Suppress until a retry read merges; reset wins whole.
      if (readFailed && !hadReset) {
        tracerReadFailedRef.current = true;
        tracerReadFailedBaseRef.current = new Set(merged);
        return;
      }
      try {
        await AsyncStorage.setItem(STORAGE_KEY,
          JSON.stringify({ date: tracerDateRef.current, ticks: [...merged] }));
      } catch { /* ignore */ }
    })();
  }, []);

  const persist = async (next: Set<string>, explicitReset = false) => {
    tickedRef.current = next;
    setTicked(next);
    if (!loadedRef.current) return; // op recorded; write deferred to load merge
    if (explicitReset) tracerReadFailedRef.current = false; // explicit clear wins (M-B)
    if (tracerReadFailedRef.current) {
      // Retry-merge (M-B): delta since the failure replays over
      // today's stored ticks; a previous day's stored set is
      // stale and does not merge. Failure keeps suppression.
      if (tracerRetryInFlightRef.current) return;
      tracerRetryInFlightRef.current = true;
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (!tracerReadFailedRef.current) return; // reset/rollover won meanwhile
        let stored = new Set<string>();
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            if (parsed?.date === tracerDateRef.current && Array.isArray(parsed.ticks))
              stored = new Set(parsed.ticks.filter((x: unknown) => typeof x === "string"));
          } catch { /* malformed stored: no valid ticks to preserve */ }
        }
        const cur = tickedRef.current;
        const removed = new Set(
          [...tracerReadFailedBaseRef.current].filter((k) => !cur.has(k)));
        const merged = new Set([...stored].filter((k) => !removed.has(k)));
        cur.forEach((k) => merged.add(k));
        tracerReadFailedRef.current = false;
        tickedRef.current = merged;
        setTicked(merged);
        await AsyncStorage.setItem(STORAGE_KEY,
          JSON.stringify({ date: tracerDateRef.current, ticks: [...merged] }));
      } catch { /* still unread: keep suppressing, retry next toggle */ }
      finally { tracerRetryInFlightRef.current = false; }
      return;
    }
    try {
      await AsyncStorage.setItem(STORAGE_KEY,
        JSON.stringify({ date: tracerDateRef.current, ticks: [...next] }));
    } catch { /* ignore */ }
  };

  const toggle = (key: string) => {
    setTracerStaleNotice(false); // m8: notice clears on first tick of the new day
    const next = new Set(tickedRef.current); // ref, not render closure (rapid toggles)
    const on = !next.has(key);
    if (on) next.add(key);
    else next.delete(key);
    if (!loadedRef.current) preLoadOpsRef.current.push({ key, on });
    void persist(next);
  };
  const resetAll = () => {
    setTracerStaleNotice(false); // m8: notice clears on reset
    if (!loadedRef.current) preLoadOpsRef.current.push({ reset: true });
    void persist(new Set(), true);
  };

  const score = useMemo(() => tracerScore(ticked), [ticked]);

  return (
    <CCard isDark={isDark}>
      <CTitle isDark={isDark} color={ACCENT}>Mock Survey — Tracer Checklists</CTitle>
      <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(17 * ts), marginBottom: 10 }}>
        Self-audit aid, aligned with JCI 8th edition — not an official JCI tool. Walk the unit like a surveyor:
        tick what you can evidence right now. Ticks stay on this device for today only ({tracerDateStr}).
      </Text>
      {tracerStaleNotice && (
        <Text style={{ fontSize: Math.round(12 * ts), color: "#DC2626", fontWeight: "700", marginBottom: 10 }}>
          ⚠ Ticks from a previous day (or undated) were found and NOT restored — today&apos;s tracer starts unticked.
        </Text>
      )}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
        <Text style={{ fontSize: Math.round(15 * ts), fontWeight: "800", color: p.tp }}>
          Overall: {score.checked} / {score.total} — {score.percent}%
        </Text>
        <TouchableOpacity
          onPress={resetAll}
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
          Checklist wording is our own, aligned with the standards quoted above; some items summarise public
          change summaries / general practice beyond the quoted statements. JCI Accreditation Standards for
          Hospitals, 8th Edition (2025). PeadsCal is not affiliated with JCI.
        </CRef>
      </View>
    </CCard>
  );
}
