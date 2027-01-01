// Data-only online updates for the bundled Android app.
//
// The Android shell may inject a previously downloaded, SHA-256-verified
// data pack as globalThis.__PEADSCAL_DATA_PACK__ before the JS bundle runs.
// This module validates its shape again in JS and only then lets the drug /
// infusion constants use it. Any doubt -> bundled data (the floor). Remote
// JavaScript is never downloaded or executed; code changes go through Play.

export const BUNDLED_DATA_VERSION = 1;

export interface PeadscalDataPack {
  dataVersion: number;
  releasedAt: string;
  drugs: unknown[];
  infusions: unknown[];
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function validDrug(v: unknown): boolean {
  return (
    isRecord(v) &&
    typeof v.id === "string" && v.id.length > 0 &&
    typeof v.name === "string" && v.name.length > 0 &&
    Array.isArray(v.doses)
  );
}

function validInfusion(v: unknown): boolean {
  return (
    isRecord(v) &&
    typeof v.id === "string" && v.id.length > 0 &&
    typeof v.name === "string" && v.name.length > 0 &&
    typeof v.primaryUnit === "string" &&
    typeof v.minDose === "number" && Number.isFinite(v.minDose) &&
    typeof v.maxDose === "number" && Number.isFinite(v.maxDose) &&
    v.maxDose >= v.minDose
  );
}

export function validateDataPack(raw: unknown): PeadscalDataPack | null {
  if (!isRecord(raw)) return null;
  const { dataVersion, releasedAt, drugs, infusions } = raw;
  if (typeof dataVersion !== "number" || !Number.isInteger(dataVersion)) return null;
  if (dataVersion <= BUNDLED_DATA_VERSION) return null;
  if (typeof releasedAt !== "string" || releasedAt.length === 0) return null;
  if (!Array.isArray(drugs) || !Array.isArray(infusions)) return null;
  // Row-count sanity: a pack must never silently mass-delete clinical data.
  if (drugs.length < 500 || drugs.length > 2000) return null;
  if (infusions.length < 30 || infusions.length > 200) return null;
  if (!drugs.every(validDrug)) return null;
  if (!infusions.every(validInfusion)) return null;
  const drugIds = new Set(drugs.map((d) => (d as Record<string, unknown>).id));
  if (drugIds.size !== drugs.length) return null;
  const infIds = new Set(infusions.map((d) => (d as Record<string, unknown>).id));
  if (infIds.size !== infusions.length) return null;
  return { dataVersion, releasedAt, drugs, infusions };
}

let cached: PeadscalDataPack | null | undefined;

export function activeDataPack(): PeadscalDataPack | null {
  if (cached !== undefined) return cached;
  try {
    cached = validateDataPack(
      (globalThis as Record<string, unknown>).__PEADSCAL_DATA_PACK__,
    );
  } catch {
    cached = null;
  }
  return cached;
}

export const ACTIVE_DATA_VERSION =
  activeDataPack()?.dataVersion ?? BUNDLED_DATA_VERSION;
