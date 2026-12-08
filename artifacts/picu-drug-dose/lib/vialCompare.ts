/**
 * Vial Photo Check — comparison logic.
 *
 * After the server reads a vial label (and the user has confirmed what
 * was read), this compares the drug + concentration against what the
 * app itself knows: the formulary entry's formulations and the
 * infusion data's vial label / standard concentrations. It never
 * accepts anything on its own — it only reports "match" or "farq he"
 * so the nurse makes the final call.
 */
import type { Drug } from "../constants/drugs";
import type { InfusionDrug } from "../constants/infusions";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9.+\/% ]/g, " ").replace(/\s+/g, " ").trim();

/** Pull "number + unit" tokens (e.g. "1 mg/ml", "10 mg", "100 units/ml") out of a string. */
export function concentrationTokens(text: string): string[] {
  const t = norm(text).replace(/\s*\/\s*/g, "/");
  const out: string[] = [];
  const re = /(\d+(?:\.\d+)?)\s*(mcg|mg|g|units|unit|iu|mmol|meq)(?:\/(ml|l))?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t)) !== null) {
    out.push(`${m[1]} ${m[2]}${m[3] ? `/${m[3]}` : ""}`);
  }
  return out;
}

export interface VialKnownInfo {
  drugName: string;
  /** human-readable known presentations for display */
  knownText: string[];
  /** every known string the read concentration is checked against */
  haystack: string[];
}

export function knownInfoForDrug(formularyDrug?: Drug, infusionDrug?: InfusionDrug): VialKnownInfo | null {
  if (!formularyDrug && !infusionDrug) return null;
  const knownText: string[] = [];
  const haystack: string[] = [];
  if (infusionDrug) {
    knownText.push(infusionDrug.vialLabel);
    haystack.push(infusionDrug.vialLabel);
    for (const c of infusionDrug.standardConcentrations) {
      knownText.push(c.label);
      haystack.push(c.label);
    }
  }
  if (formularyDrug?.formulations) {
    for (const f of formularyDrug.formulations) {
      knownText.push(f);
      haystack.push(f);
    }
  }
  if (formularyDrug?.notes) haystack.push(formularyDrug.notes);
  return {
    drugName: (formularyDrug ?? infusionDrug)!.name,
    knownText: [...new Set(knownText)],
    haystack,
  };
}

export type VialVerdict =
  | { kind: "match"; known: VialKnownInfo }
  | { kind: "mismatch"; known: VialKnownInfo | null; reason: string };

/**
 * Compare the user-confirmed reading against the known info.
 * A match needs the drug to be known AND at least one concentration
 * token from the label to appear in the app's known presentations.
 */
export function compareVial(readConcentration: string, known: VialKnownInfo | null): VialVerdict {
  if (!known) {
    return { kind: "mismatch", known: null, reason: "Ye drug app ke formulary me nahi mila — label dobara dekhein." };
  }
  const readTokens = concentrationTokens(readConcentration);
  if (readTokens.length === 0) {
    return {
      kind: "mismatch",
      known,
      reason: "Parhi gayi concentration samajh nahi aayi — label dobara dekhein aur concentration khud likh kar check karein.",
    };
  }
  const hayTokens = new Set(known.haystack.flatMap((h) => concentrationTokens(h)));
  const hit = readTokens.some((t) => hayTokens.has(t));
  if (hit) return { kind: "match", known };
  return {
    kind: "mismatch",
    known,
    reason: "Farq he — label dobara dekhein. App ko is drug ki ye concentration maloom nahi.",
  };
}
