/**
 * Lab Scan — "Hide patient identity" step (web).
 *
 * Shown after a report photo is picked (and after the quality check),
 * before anything is sent to the vision function. The clinician drags on
 * the photo to draw black boxes over the patient name / MR number /
 * report header; dragging inside an existing box moves it. Sending
 * requires at least one box OR an explicit attestation that no
 * identifiers are visible (loop4 W5) — zero boxes can no longer be
 * tapped through silently. On confirm,
 * the boxes are BURNED INTO a copy of the image on a canvas, downscaled
 * to at most 1600 px on the long edge and re-encoded as JPEG — only that
 * redacted copy ever leaves the device. The original photo is never
 * uploaded and never stored.
 */
import React, { useEffect, useRef, useState } from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { LabLang } from "@/lib/labStore";
import { burnedRectPixels, redactRectValid } from "@/lib/labScanCore";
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
  const [noIdentifiers, setNoIdentifiers] = useState(false);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [boxLimitMsg, setBoxLimitMsg] = useState(false);
  const [sliverMsg, setSliverMsg] = useState(false);
  // loop7 W3: busy is mirrored in a ref so touch handlers (which may
  // fire before a re-render) also refuse modification during export.
  const busyRef = useRef(false);
  // Export generation (loop6 W5): Cancel invalidates any in-flight
  // export, so a late img.onload can never send a cancelled photo.
  const exportGen = useRef(0);
  const gesture = useRef<
    | { mode: "draw"; startX: number; startY: number }
    | { mode: "move"; idx: number; offX: number; offY: number }
    | null
  >(null);

  // Identity binding (loop8 W1): a new photo NEVER inherits the
  // previous photo's boxes/attestation, even if this component is
  // reused — reset everything when the photo identity changes.
  const [photoIdentity, setPhotoIdentity] = useState(dataUrl);
  if (photoIdentity !== dataUrl) {
    setPhotoIdentity(dataUrl);
    setRects([]);
    setNoIdentifiers(false);
    setError(false);
    setBusy(false);
    setBoxLimitMsg(false);
    setSliverMsg(false);
    setNat(null);
    setLoadFailed(false);
    exportGen.current += 1;
    busyRef.current = false;
    gesture.current = null;
  }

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
    if (busyRef.current) return; // export in flight — boxes are frozen (W3)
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
    if (rects.length >= MAX_BOXES) {
      setBoxLimitMsg(true); // m8: the 6th box attempt is never silent
      return;
    }
    gesture.current = { mode: "draw", startX: pt.fx, startY: pt.fy };
    setNoIdentifiers(false); // loop9 m2: drawing voids a prior attestation
    setRects((prev) => [...prev, { x: pt.fx, y: pt.fy, w: 0, h: 0 }]);
  };

  const onTouchMove = (e: any) => {
    if (busyRef.current) return;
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
    if (busyRef.current) return;
    if (g?.mode === "draw") {
      // loop8 W3: a box must have real width AND height — a
      // zero-height line burns nothing yet used to enable sending.
      // A strip across a name line is kept only when it is at least
      // MIN_REDACT_FRACTION tall (and wide); anything thinner is
      // discarded with a message.
      setRects((prev) => {
        const last = prev[prev.length - 1];
        if (last && !redactRectValid(last)) {
          setSliverMsg(true);
          return prev.slice(0, -1);
        }
        return prev;
      });
    }
  };

  const exportRedacted = () => {
    if (busyRef.current) return; // double-tap never exports twice
    setError(false);
    busyRef.current = true;
    setBusy(true);
    gesture.current = null;
    const gen = ++exportGen.current;
    const snapshot = rects.map((r) => ({ ...r })); // frozen at tap time (W3)
    try {
      const g: any = globalThis as any;
      const img = new g.Image();
      img.onload = () => {
        if (gen !== exportGen.current) return; // cancelled meanwhile (W5)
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
          // Burned-area verification (loop8 W3): every box must burn
          // a real pixel area, and the centre of each burned rect is
          // read back black before anything is sent.
          const burned = snapshot.map((r) => burnedRectPixels(r, w, h));
          if (burned.some((b) => b === null))
            throw new Error("redaction box too thin to burn");
          burned.forEach((b) => ctx.fillRect(b!.x, b!.y, b!.w, b!.h));
          for (const b of burned) {
            const cx = b!.x + Math.floor(b!.w / 2);
            const cy = b!.y + Math.floor(b!.h / 2);
            const px = ctx.getImageData(cx, cy, 1, 1).data;
            if (px[0] > 16 || px[1] > 16 || px[2] > 16)
              throw new Error("redaction burn verification failed");
          }
          if (gen !== exportGen.current) return;
          onDone(canvas.toDataURL("image/jpeg", 0.85));
        } catch {
          if (gen !== exportGen.current) return;
          busyRef.current = false;
          setBusy(false);
          setError(true);
        }
      };
      img.onerror = () => {
        if (gen !== exportGen.current) return;
        busyRef.current = false;
        setBusy(false);
        setError(true);
      };
      img.src = dataUrl;
    } catch {
      busyRef.current = false;
      setBusy(false);
      setError(true);
    }
  };

  const validRects = rects.filter(redactRectValid);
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
          onPress={() => { if (!busyRef.current) { setNoIdentifiers(false); setRects((prev) => prev.slice(0, -1)); } }}
          disabled={rects.length === 0 || busy}
          activeOpacity={0.8}
          style={{ flex: 1, backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 12, alignItems: "center", opacity: rects.length === 0 || busy ? 0.5 : 1 }}
        >
          <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: p.tp }}>{lt(lang, "redactUndo")}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => { if (!busyRef.current) { setNoIdentifiers(false); setRects([]); } }}
          disabled={rects.length === 0 || busy}
          activeOpacity={0.8}
          style={{ flex: 1, backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 12, alignItems: "center", opacity: rects.length === 0 || busy ? 0.5 : 1 }}
        >
          <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: p.tp }}>{lt(lang, "redactClear")}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            exportGen.current += 1; // invalidate pending export (W5)
            busyRef.current = false;
            setBusy(false);
            onCancel();
          }}
          activeOpacity={0.8}
          style={{ flex: 1, backgroundColor: p.chipBg, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 12, alignItems: "center" }}
        >
          <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: p.tp }}>{lt(lang, "cancelWord")}</Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <Text style={{ fontSize: Math.round(12 * ts), color: "#DC2626", marginTop: 10 }}>{lt(lang, "redactError")}</Text>
      ) : null}
      {boxLimitMsg ? (
        <Text style={{ fontSize: Math.round(12 * ts), color: "#D97706", marginTop: 10 }}>
          Maximum {MAX_BOXES} black boxes — move or undo a box to cover another area. Make sure every identifier is covered; the app cannot verify coverage.
        </Text>
      ) : null}

      {sliverMsg ? (
        <Text style={{ fontSize: Math.round(12 * ts), color: "#D97706", marginTop: 10 }}>
          That box was too thin/small to black anything out and was discarded — drag a box with real height and width over the identifier (a strip across a name line must still cover the text).
        </Text>
      ) : null}
      {busy ? (
        <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginTop: 10 }}>
          Preparing the blacked-out copy — boxes are frozen until it is ready, so what you see is exactly what is sent.
        </Text>
      ) : null}

      {validRects.length === 0 ? (
        <TouchableOpacity
          onPress={() => { if (!busyRef.current) setNoIdentifiers((v) => !v); }}
          disabled={busy}
          activeOpacity={0.8}
          style={{
            flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 12,
            borderWidth: 1.5, marginTop: 12,
            backgroundColor: noIdentifiers ? ACCENT + "20" : p.chipBg,
            borderColor: noIdentifiers ? ACCENT : "#DC2626",
          }}
        >
          <View style={{
            width: 24, height: 24, borderRadius: 6, alignItems: "center", justifyContent: "center",
            backgroundColor: noIdentifiers ? ACCENT : "transparent", borderWidth: noIdentifiers ? 0 : 2,
            borderColor: "#DC2626",
          }}>
            {noIdentifiers ? <Feather name="check" size={15} color="#FFF" /> : null}
          </View>
          <Text style={{ flex: 1, fontSize: Math.round(12.5 * ts), fontWeight: "700", color: p.tp, lineHeight: Math.round(17 * ts) }}>
            No patient identifiers are visible in this photo — I checked the name, MR number and report header. (Otherwise draw a black box over them; sending is blocked until one of these is done.)
          </Text>
        </TouchableOpacity>
      ) : null}

      <TouchableOpacity
        onPress={exportRedacted}
        disabled={!disp || busy || (validRects.length === 0 && !noIdentifiers)}
        activeOpacity={0.8}
        style={{
          backgroundColor: !disp || busy || (validRects.length === 0 && !noIdentifiers) ? p.chipBg : ACCENT,
          borderRadius: 12, padding: 15, alignItems: "center", marginTop: 12,
          flexDirection: "row", justifyContent: "center", gap: 8,
        }}
      >
        <Feather name="eye-off" size={17} color={!disp || busy || (validRects.length === 0 && !noIdentifiers) ? p.tm : "#FFF"} />
        <Text style={{ fontSize: Math.round(14.5 * ts), fontWeight: "800", color: !disp || busy || (validRects.length === 0 && !noIdentifiers) ? p.tm : "#FFF" }}>
          {lt(lang, "redactSend")} ({validRects.length})
        </Text>
      </TouchableOpacity>
    </CCard>
  );
}
