/**
 * Lab Scan — client-side photo quality check (web only).
 *
 * Before a photo is sent to the vision endpoint, estimate:
 *  - sharpness: variance of the Laplacian over a downscaled greyscale copy
 *    (low variance = blurry — the classic Pech-Pacheco et al. metric), and
 *  - brightness: mean luminance (too dark / blown out both hurt OCR).
 * Thresholds are HEURISTICS, not guarantees: the check only warns and
 * always offers "Use anyway". On any platform/API where this cannot run,
 * it silently reports "unsupported" and the scan proceeds.
 */

export interface PhotoQuality {
  status: "ok" | "warn" | "unsupported";
  reasons: string[];
  laplacianVariance?: number;
  meanBrightness?: number;
}

// Heuristic thresholds on a ≤256-px-wide downscale, 0–255 luminance scale.
const BLUR_VARIANCE_MIN = 60;
const TOO_DARK = 40;
const TOO_BRIGHT = 225;

export function checkPhotoQuality(dataUrl: string): Promise<PhotoQuality> {
  return new Promise((resolve) => {
    try {
      const g: any = globalThis as any;
      if (!g.document || !g.Image) return resolve({ status: "unsupported", reasons: [] });
      const img = new g.Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, 256 / img.width);
          const w = Math.max(8, Math.round(img.width * scale));
          const h = Math.max(8, Math.round(img.height * scale));
          const canvas = g.document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (!ctx) return resolve({ status: "unsupported", reasons: [] });
          ctx.drawImage(img, 0, 0, w, h);
          const data = ctx.getImageData(0, 0, w, h).data;
          const grey = new Float32Array(w * h);
          let sum = 0;
          for (let i = 0; i < w * h; i++) {
            const v = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
            grey[i] = v;
            sum += v;
          }
          const mean = sum / (w * h);
          // Laplacian variance over interior pixels
          let lapSum = 0;
          let lapSqSum = 0;
          let count = 0;
          for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
              const i = y * w + x;
              const lap = 4 * grey[i] - grey[i - 1] - grey[i + 1] - grey[i - w] - grey[i + w];
              lapSum += lap;
              lapSqSum += lap * lap;
              count++;
            }
          }
          const lapMean = lapSum / count;
          const variance = lapSqSum / count - lapMean * lapMean;
          const reasons: string[] = [];
          if (variance < BLUR_VARIANCE_MIN)
            reasons.push("Photo dhundla (blurry) lag raha he — values ghalat parhi ja sakti hain.");
          if (mean < TOO_DARK) reasons.push("Photo bohat andhera he — roshni behtar karke dobara lein.");
          if (mean > TOO_BRIGHT) reasons.push("Photo bohat zyada roshan / chamak raha he — baghair flash ke dobara lein.");
          resolve({
            status: reasons.length ? "warn" : "ok",
            reasons,
            laplacianVariance: Math.round(variance),
            meanBrightness: Math.round(mean),
          });
        } catch {
          resolve({ status: "unsupported", reasons: [] });
        }
      };
      img.onerror = () => resolve({ status: "unsupported", reasons: [] });
      img.src = dataUrl;
    } catch {
      resolve({ status: "unsupported", reasons: [] });
    }
  });
}
