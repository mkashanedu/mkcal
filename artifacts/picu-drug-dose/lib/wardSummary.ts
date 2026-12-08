/**
 * Ward Handover Summary — one shareable / printable sheet built from
 * the saved patient profiles.
 *
 * Profiles store only a bed label (name), a weight and an age, so the
 * summary contains exactly those — the age band is derived from the
 * stored age. There are no stored per-profile infusions or flags in
 * the app, so nothing of that kind is printed; empty fields are
 * omitted rather than padded.
 */
import type { BackupProfile } from "./backup";

export function ageBandLabel(ageYears: number): string {
  if (!Number.isFinite(ageYears) || ageYears < 0) return "";
  if (ageYears < 1 / 12) return "Neonate";
  if (ageYears < 1) return "Infant";
  if (ageYears < 12) return "Child";
  if (ageYears < 18) return "Adolescent";
  return "Adult";
}

export function buildWardSummary(profiles: BackupProfile[], now: Date): string {
  const lines: string[] = [
    "PeadsCal — Ward Handover Summary",
    now.toLocaleString(),
    "",
  ];
  if (profiles.length === 0) {
    lines.push("Koi saved patient nahi he.");
    return lines.join("\n");
  }
  profiles.forEach((p, i) => {
    const band = ageBandLabel(p.ageYears);
    const parts = [`Weight: ${p.weightKg} kg`];
    if (band) parts.unshift(band);
    if (Number.isFinite(p.ageYears)) parts.push(`Age: ${p.ageYears} yrs`);
    lines.push(`${i + 1}. ${p.name} — ${parts.join(" · ")}`);
  });
  lines.push("", "PeadsCal by M. Kashan, RN");
  return lines.join("\n");
}
