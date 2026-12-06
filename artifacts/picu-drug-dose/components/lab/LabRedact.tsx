/**
 * Lab Scan — "Hide patient identity" step (web).
 *
 * Shown after a report photo is picked (and after the quality check),
 * before anything is sent to the vision function. The clinician drags on
 * the photo to draw black boxes over the patient name / MR number /
 * report header; dragging inside an existing box moves it. On confirm,
 * the boxes are BURNED INTO a copy of the image on a canvas, downscaled
 * to at most 1600 px on the long edge and re-encoded as JPEG — only that
 * redacted copy ever leaves the device. The original photo is never
 * uploaded and never stored.
 */
import React, { useEffect, useRef, useState } from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { LabLang } from "@/lib/labStore";
import { lt } from "@/lib/labI18n";
import { CBox, CCard, palette, useTs } from "@/components/cardiac/CardiacUI";

const ACCENT = "#0D9488";
const BOX_H = 340;
const MAX_BOXES = 5;
const MAX_EDGE = 1600;

interface FracRect { x: number; y: number; w: number; h: number }

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

interface Props {
  isDark: boolean;
  lang: LabLang;
  dataUrl: string;
  onDone: (redactedDataUrl: string) => void;
  onCancel: () => void;
}

export function LabRedact({ isDark, lang, dataUrl, onDone, onCancel }: Props) {
  const ts = useTs();
  const p = palette(isDark);
  const [boxW, setBoxW] = useState(0);
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [rects, setRects] = useState<FracRect[]>([]);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const gesture = useRef<
    | { mode: "draw"; startX: number; startY: number }
    | { mode: "move"; idx: number; offX: number; offY: number }
    | null
  >(null);

  // natural pixel size of the picked photo (needed for exact letterboxing)
  useEffect(() => {
    try {
      const g: any = globalThis as any;
      if (!g.Image) { setLoadFailed(true); return; }
      const img = new g.Image();
      img.onload = () => setNat({ w: img.width, h: img.height });
      img.onerror = () => setLoadFailed(true);
      img.src = dataUrl;
    } catch {
      setLoadFailed(true);
    }
  }, [dataUrl]);

  // displayed image rect inside the container (letterboxed, aspect kept)
  const disp = (() => {
    if (!nat || boxW === 0) return null;
    const scale = Math.min(boxW / nat.w, BOX_H / nat.h);
    const w = nat.w * scale;
    const h = nat.h * scale;
    return { x: (boxW - w) / 2, y: (BOX_H - h) / 2, w, h };
  })();

  const toFrac = (locX: number, locY: number): { fx: number; fy: number } | null => {
    if (!disp) return null;
    return { fx: clamp01((locX - disp.x) / disp.w), fy: clamp01((locY - disp.y) / disp.h) };
  };

  const onTouchStart = (e: any) => {
    const pt = toFrac(e.nativeEvent.locationX, e.nativeEvent.locationY);
    if (!pt) return;
    // topmost existing box first → move it
    for (let i = rects.length - 1; i >= 0; i--) {
      const r = rects[i];
      if (pt.fx >= r.x && pt.fx <= r.x + r.w && pt.fy >= r.y && pt.fy <= r.y + r.h) {
        gesture.current = { mode: "move", idx: i, offX: pt.fx - r.x, offY: pt.fy - r.y };
        return;
      }
    }
    if (rects.length >= MAX_BOXES) return;
    gesture.current = { mode: "draw", startX: pt.fx, startY: pt.fy };
    setRects((prev) => [...prev, { x: pt.fx, y: pt.fy, w: 0, h: 0 }]);
  };

  const onTouchMove = (e: any) => {
    const g = gesture.current;
    if (!g) return;
    const pt = toFrac(e.nativeEvent.locationX, e.nativeEvent.locationY);
    if (!pt) return;
    setRects((prev) => {
      const next = [...prev];
      if (g.mode === "draw") {
        const i = next.length - 1;
        if (i < 0) return prev;
        next[i] = {
          x: Math.min(g.startX, pt.fx),
          y: Math.min(g.startY, pt.fy),
          w: Math.abs(pt.fx - g.startX),
          h: Math.abs(pt.fy - g.startY),
        };
      } else {
        const r = next[g.idx];
        if (!r) return prev;
        next[g.idx] = {
          ...r,
          x: Math.min(1 - r.w, Math.max(0, pt.fx - g.offX)),
          y: Math.min(1 - r.h, Math.max(0, pt.fy - g.offY)),
        };
      }
      return next;
    });
  };

  const onTouchEnd = () => {
    const g = gesture.current;
    gesture.current = null;
    if (g?.mode === "draw") {
      // discard accidental taps / slivers
      setRects((prev) => {
        const last = prev[prev.length - 1];
        if (last && (last.w < 0.03 || last.h < 0.03)) return prev.slice(0, -1);
        return prev;
      });
    }
  };

  const exportRedacted = () => {
    setError(false);
    setBusy(true);
    try {
      const g: any = globalThis as any;
      const img = new g.Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = g.document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("no 2d context");
          ctx.drawImage(img, 0, 0, w, h);
          ctx.fillStyle = "#000000";
          rects.forEach((r) => ctx.fillRect(r.x * w, r.y * h, r.w * w, r.h * h));
          onDone(canvas.toDataURL("image/jpeg", 0.85));
        } catch {
          setBusy(false);
          setError(true);
        }
      };
      img.onerror = () => { setBusy(false); setError(true); };
      img.src = dataUrl;
    } catch {
      setBusy(false);
      setError(true);
    }
  };

  return (
    <CCard isDark={isDark}>
      <CBox isDark={isDark} color="#DC2626" title={lt(lang, "redactTitle")} text={lt(lang, "redactReminder")} />
      <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts), marginVertical: 10 }}>
        {lt(lang, "redactHint")}
      </Text>

      <View
        onLayout={(e) => setBoxW(e.nativeEvent.layout.width)}
        style={{ height: BOX_H, backgroundColor: "#000", borderRadius: 12, overflow: "hidden", position: "relative" }}
      >
        {disp ? (
          <>
            <Image
              source={{ uri: dataUrl }}
              style={{ position: "absolute", left: disp.x, top: disp.y, width: disp.w, height: disp.h }}
              resizeMode="stretch"
            />
            {rects.map((r, i) => (
              <View
                key={i}
                pointerEvents="none"
                style={{
                  position: "absolute",
                  left: disp.x + r.x * disp.w,
                  top: disp.y + r.y * disp.h,
                  width: Math.max(2, r.w * disp.w),
                  height: Math.max(2, r.h * disp.h),
                  backgroundColor: "#000",
                  borderWidth: 1.5,
                  borderColor: ACCENT,
                }}
              />
            ))}
            <View
              style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
            />
          </>
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 16 }}>
            <Text style={{ color: "#FFF", fontSize: Math.round(12.5 * ts), textAlign: "center" }}>
              {loadFailed ? lt(lang, "redactError") : "…"}
            </Text>
          </View>
        )}
      </View>

      <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
        <TouchableOpacity
          onPress={() => setRects((prev) => prev.slice(0, -1))}
          disabled={rects.length === 0}
          activeOpacity={0.8}
          style={{ flex: 1, backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 12, alignItems: "center", opacity: rects.length === 0 ? 0.5 : 1 }}
        >
          <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: p.tp }}>{lt(lang, "redactUndo")}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setRects([])}
          disabled={rects.length === 0}
          activeOpacity={0.8}
          style={{ flex: 1, backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 12, alignItems: "center", opacity: rects.length === 0 ? 0.5 : 1 }}
        >
          <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: p.tp }}>{lt(lang, "redactClear")}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onCancel}
          activeOpacity={0.8}
          style={{ flex: 1, backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 12, alignItems: "center" }}
        >
          <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: p.tp }}>{lt(lang, "cancelWord")}</Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <Text style={{ fontSize: Math.round(12 * ts), color: "#DC2626", marginTop: 10 }}>{lt(lang, "redactError")}</Text>
      ) : null}

      <TouchableOpacity
        onPress={exportRedacted}
        disabled={!disp || busy}
        activeOpacity={0.8}
        style={{
          backgroundColor: !disp || busy ? p.chipBg : ACCENT,
          borderRadius: 12, padding: 15, alignItems: "center", marginTop: 12,
          flexDirection: "row", justifyContent: "center", gap: 8,
        }}
      >
        <Feather name="eye-off" size={17} color={!disp || busy ? p.tm : "#FFF"} />
        <Text style={{ fontSize: Math.round(14.5 * ts), fontWeight: "800", color: !disp || busy ? p.tm : "#FFF" }}>
          {lt(lang, "redactSend")} ({rects.length})
        </Text>
      </TouchableOpacity>
    </CCard>
  );
}
