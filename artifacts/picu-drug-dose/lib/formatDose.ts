/**
 * Display formatting for dose numbers (2026-12-22 second-review fix).
 * A converted range must never print a repeating decimal in full
 * (vasopressin 0.01 units/kg/hr shown per minute is
 * 0.00016666666666666666 raw). Display only — the underlying value
 * used in every calculation is unchanged. Same rounding rule as
 * formatDoseValue in constants/infusions.ts.
 */
export function formatDoseNum(v: number): string {
  if (!isFinite(v)) return "";
  if (v === 0) return "0";
  const abs = Math.abs(v);
  const dp = abs >= 100 ? 1 : abs >= 10 ? 2 : abs >= 1 ? 3 : abs >= 0.01 ? 4 : 6;
  return String(Number(v.toFixed(dp)));
}
