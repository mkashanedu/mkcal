/**
 * Data Backup — export / import of the app's on-device data (saved
 * patient profiles + Lab Scan history) as one JSON file.
 *
 * The export is created on the device and handed to the user through
 * the share sheet / a file download; the import reads a file or pasted
 * text the user supplies. Nothing is uploaded anywhere — there is no
 * server involved at any point.
 *
 * Import validation is strict and all-or-nothing: any structural
 * problem rejects the whole file and changes nothing, so a wrong or
 * damaged file can never half-overwrite good data.
 */

export interface BackupProfile {
  id: string;
  name: string;
  weightKg: number;
  ageYears: number;
}

export interface BackupLabEntry {
  id: string;
  ts: number;
  panelId: string;
  band: string;
  patientLabel?: string;
  values: Record<string, number | string>;
  [key: string]: unknown;
}

export interface BackupFile {
  format: "peadscal-backup";
  version: 1;
  exportedAt: string;
  profiles: BackupProfile[];
  labHistory: BackupLabEntry[];
}

export const BACKUP_WARNING =
  "Ye file apne pas mehfooz rakhein — is me mareez ki clinical maloomat he.";

const LAB_BANDS = ["neonate", "infant", "child", "adolescent", "adult"];

export function buildBackup(
  profiles: BackupProfile[],
  labHistory: BackupLabEntry[],
  exportedAtIso: string,
): BackupFile {
  return {
    format: "peadscal-backup",
    version: 1,
    exportedAt: exportedAtIso,
    profiles,
    labHistory,
  };
}

export function serializeBackup(backup: BackupFile): string {
  return JSON.stringify(backup, null, 2);
}

export type ParseBackupResult =
  | { ok: true; profiles: BackupProfile[]; labHistory: BackupLabEntry[] }
  | { ok: false; error: string };

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isFiniteNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function validProfile(v: unknown): v is BackupProfile {
  if (!isRecord(v)) return false;
  return (
    typeof v.id === "string" && v.id.length > 0 && v.id.length <= 80 &&
    typeof v.name === "string" && v.name.length > 0 && v.name.length <= 60 &&
    isFiniteNum(v.weightKg) && v.weightKg > 0 && v.weightKg <= 300 &&
    isFiniteNum(v.ageYears) && v.ageYears >= 0 && v.ageYears <= 25
  );
}

function validLabEntry(v: unknown): v is BackupLabEntry {
  if (!isRecord(v)) return false;
  if (typeof v.id !== "string" || v.id.length === 0) return false;
  if (!isFiniteNum(v.ts) || v.ts <= 0) return false;
  if (typeof v.panelId !== "string" || v.panelId.length === 0) return false;
  if (typeof v.band !== "string" || !LAB_BANDS.includes(v.band)) return false;
  if (v.patientLabel !== undefined && typeof v.patientLabel !== "string") return false;
  if (!isRecord(v.values)) return false;
  for (const val of Object.values(v.values)) {
    if (typeof val !== "number" && typeof val !== "string") return false;
    if (typeof val === "number" && !Number.isFinite(val)) return false;
  }
  return true;
}

export function parseBackup(text: string): ParseBackupResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "Ye file parhi nahi gayi — file kharab he ya backup file nahi he." };
  }
  if (!isRecord(raw)) {
    return { ok: false, error: "Ye PeadsCal backup file nahi he — kuch change nahi hua." };
  }
  if (raw.format !== "peadscal-backup" || raw.version !== 1) {
    return { ok: false, error: "Ye PeadsCal backup file nahi he — kuch change nahi hua." };
  }
  if (!Array.isArray(raw.profiles) || !Array.isArray(raw.labHistory)) {
    return { ok: false, error: "Backup file adhuri he — kuch change nahi hua." };
  }
  if (!raw.profiles.every(validProfile)) {
    return { ok: false, error: "Backup file ke profiles theek nahi hein — kuch change nahi hua." };
  }
  if (!raw.labHistory.every(validLabEntry)) {
    return { ok: false, error: "Backup file ki lab history theek nahi he — kuch change nahi hua." };
  }
  return {
    ok: true,
    profiles: raw.profiles as BackupProfile[],
    labHistory: raw.labHistory as BackupLabEntry[],
  };
}
