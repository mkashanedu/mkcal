/**
 * Vendored QR generator — typed wrapper.
 *
 * The generator itself is Kazuhiko Arase's `qrcode-generator` v2.0.4
 * (MIT licence; the full library is vendored verbatim in ./qrcode.js —
 * no package install and no network call is involved, so QR codes are
 * generated entirely on-device/offline). This wrapper only adds the
 * minimal typings the app needs and exposes the module grid for
 * rendering with react-native-svg.
 */

// The vendored file is UMD (module.exports = factory). Metro and Node
// both resolve it via require; the ambient declaration keeps tsc happy
// without pulling @types/node into the app.
declare function require(name: string): any;

interface QRCodeInstance {
  addData(data: string, mode?: string): void;
  make(): void;
  getModuleCount(): number;
  isDark(row: number, col: number): boolean;
}

type QRCodeFactory = (typeNumber: number, errorCorrectionLevel: string) => QRCodeInstance;

const qrcodeFactory: QRCodeFactory = require("./qrcode.js");

/**
 * Build the QR module grid for `text` (true = dark module), WITHOUT the
 * quiet zone — renderers add their own margin. Error-correction level M.
 * Type number 0 = smallest version that fits.
 */
export function qrModuleGrid(text: string): boolean[][] {
  const qr = qrcodeFactory(0, "M");
  qr.addData(text, "Byte");
  qr.make();
  const n = qr.getModuleCount();
  const grid: boolean[][] = [];
  for (let r = 0; r < n; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < n; c++) row.push(qr.isDark(r, c));
    grid.push(row);
  }
  return grid;
}

/** One SVG path covering every dark module (unit grid, quiet zone excluded). */
export function qrSvgPath(text: string): { path: string; size: number } {
  const grid = qrModuleGrid(text);
  const size = grid.length;
  let path = "";
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c]) path += `M${c} ${r}h1v1h-1z`;
    }
  }
  return { path, size };
}
