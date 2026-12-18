/**
 * High-alert medication helper.
 *
 * A drug is shown as HIGH ALERT when either:
 *  1. its data entry already carries `highAlert: true` (hand-checked list), or
 *  2. its (normalised) name matches the curated list below — based on the
 *     ISMP high-alert medication classes for acute / paediatric care:
 *     adrenergic infusions, anticoagulants, thrombolytics, insulin,
 *     concentrated electrolytes, opioids, neuromuscular blockers and
 *     narrow-therapeutic-index drugs.
 *
 * The list is matched on exact normalised names (never substrings), so oral
 * supplements etc. are not flagged by accident — e.g. "Potassium
 * Supplements" (oral) is NOT flagged, while "Potassium Chloride (KCl)"
 * (the IV concentrate entry) is. This helper never changes any dose; it
 * only drives a visual badge and a double-check reminder.
 */

export interface HighAlertInfo {
  high: boolean;
  /** Short class label for the badge/banner, e.g. "Opioid". */
  reason?: string;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/\b(hcl|hydrochloride)\b/g, "")
    .replace(/[^a-z0-9%]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Normalised name -> class label. Canonical (hand-checked) entries. */
const HIGH_ALERT_BY_NAME: Record<string, string> = {
  // Adrenergic / vasoactive infusions & emergency adrenergics
  "epinephrine": "Adrenergic — verify concentration",
  "epinephrine 1 1000": "Adrenergic — verify concentration",
  "epinephrine infusion": "Adrenergic infusion",
  "norepinephrine": "Vasoactive infusion",
  "dopamine": "Vasoactive infusion",
  "dobutamine": "Vasoactive infusion",
  "milrinone": "Vasoactive infusion",
  "vasopressin": "Vasoactive infusion",
  "terlipressin": "Vasoactive",
  "levosimendan": "Vasoactive infusion",
  "sodium nitroprusside": "Vasoactive infusion — cyanide risk",
  "labetalol": "IV antihypertensive",
  // Anticoagulants / thrombolytics
  "heparin": "Anticoagulant",
  "enoxaparin": "Anticoagulant",
  "warfarin": "Anticoagulant",
  "dabigatran etexilate mesylate": "Anticoagulant",
  "rivaroxaban": "Anticoagulant",
  "alteplase": "Thrombolytic",
  // Insulin
  "glucose insulin": "Insulin — hypoglycaemia risk",
  "insulin": "Insulin — hypoglycaemia risk",
  // Concentrated electrolytes
  "potassium chloride kcl": "Concentrated electrolyte",
  "potassium chloride": "Concentrated electrolyte",
  "sodium chloride 3%": "Hypertonic saline",
  "calcium chloride 10%": "Concentrated electrolyte",
  "magnesium sulfate": "IV electrolyte — respiratory depression risk",
  "sodium bicarbonate": "Concentrated electrolyte",
  // Opioids
  "fentanyl": "Opioid",
  "morphine": "Opioid",
  "hydromorphone": "Opioid",
  "oxycodone": "Opioid",
  "methadone": "Opioid — long half-life",
  "nalbuphine": "Opioid",
  // Neuromuscular blockers
  "rocuronium": "Neuromuscular blocker — airway",
  "atracurium": "Neuromuscular blocker — airway",
  "cisatracurium": "Neuromuscular blocker — airway",
  "vecuronium": "Neuromuscular blocker — airway",
  "suxamethonium": "Neuromuscular blocker — airway",
  // Narrow therapeutic index / otherwise hand-flagged classes
  "digoxin": "Narrow therapeutic index",
  "amiodarone": "Antiarrhythmic",
  "lidocaine": "Antiarrhythmic / local anaesthetic",
  "propofol": "Sedative infusion — PRIS risk",
  "epoprostenol": "Prostacyclin infusion — never interrupt",
  "treprostinil": "Prostacyclin infusion — never interrupt",
  "alprostadil": "Prostaglandin infusion — apnoea risk",
  // Anticonvulsants / narrow therapeutic index (audit F-55)
  "phenobarbital": "Anticonvulsant — respiratory depression",
  "fosphenytoin": "Anticonvulsant — cardiac monitoring",
  "phenytoin": "Narrow therapeutic index",
  "sodium valproate iv": "Anticonvulsant — hepatic/platelet risk",
  "sodium valproate": "Anticonvulsant — hepatic/platelet risk",
  "valproate": "Anticonvulsant — hepatic/platelet risk",
  "carbamazepine": "Narrow therapeutic index",
  "lamotrigine": "Anticonvulsant — rash/SJS titration",
  "levetiracetam": "Anticonvulsant",
  "lorazepam": "Benzodiazepine — respiratory depression",
  "midazolam": "Benzodiazepine — respiratory depression",
  "midazolam seizure": "Benzodiazepine — respiratory depression",
  "clonazepam": "Benzodiazepine — respiratory depression",
  "diazepam": "Benzodiazepine — respiratory depression",
  // Nephrotoxic / narrow-index anti-infectives
  "vancomycin": "Nephrotoxic — AUC monitoring",
  "gentamicin": "Aminoglycoside — nephro/ototoxic",
  "amikacin": "Aminoglycoside — nephro/ototoxic",
  "tobramycin": "Aminoglycoside — nephro/ototoxic",
  "amphotericin b": "Nephrotoxic antifungal",
  "voriconazole": "Antifungal — level monitoring",
  "acyclovir": "Nephrotoxic — hydration/infusion rate",
  "aciclovir acyclovir iv": "Nephrotoxic — hydration/infusion rate",
  "ganciclovir": "Myelosuppressive antiviral",
  "valganciclovir": "Myelosuppressive antiviral",
  "foscarnet": "Nephrotoxic antiviral",
  "cidofovir": "Nephrotoxic antiviral",
  // Immunosuppressants / cytotoxics
  "tacrolimus": "Immunosuppressant — level monitoring",
  "cyclosporine cyclosporine microemulsion cyclosporine modified": "Immunosuppressant — level monitoring",
  "sirolimus": "Immunosuppressant — level monitoring",
  "mycophenolate": "Immunosuppressant",
  "methotrexate": "Cytotoxic — weekly dosing error risk",
  "hydroxyurea": "Cytotoxic — myelosuppression",
  "azathioprine": "Immunosuppressant — myelosuppression",
  // Endocrine / metabolic high-risk
  "methimazole": "Antithyroid — agranulocytosis",
  "carbimazole": "Antithyroid — agranulocytosis",
  "levothyroxine": "Narrow therapeutic index — age-banded",
  "desmopressin": "Hyponatraemia risk",
  // Sedatives / opioids / reversal
  "tramadol": "Opioid — age restriction/seizure risk",
  "chloral hydrate": "Sedative — respiratory depression",
  "ketamine analgesic sedation": "Dissociative sedative — airway",
  "ketamine rsi": "Dissociative sedative — airway",
  "dexmedetomidine": "Sedative infusion — bradycardia/hypotension",
  "etomidate": "Induction agent — airway/adrenal suppression",
  "thiopental": "Induction agent — airway/hypotension",
  "pentobarbital": "Barbiturate — respiratory depression",
  "naloxone": "Opioid reversal — re-sedation risk",
  "flumazenil": "Benzodiazepine reversal — seizure risk",
  "sugammadex": "NMBD reversal — confirm TOF recovery",
  "neostigmine": "NMBD reversal — bradycardia",
  // Vasoactive / cardiac additions
  "nitroglycerin": "Vasodilator infusion — hypotension",
  "phenylephrine hcl": "Vasopressor — verify concentration",
  "isoproterenol": "Vasoactive infusion — arrhythmia",
  "procainamide": "Antiarrhythmic — hypotension/QRS widening",
  "verapamil": "Calcium-channel blocker — avoid IV under 1 year",
  "propranolol": "Beta-blocker — bradycardia/hypoglycaemia",
  "streptokinase intrapleural local protocol": "Thrombolytic — bleeding risk (local protocol)",
  "bosentan": "Hepatotoxic / teratogenic",
  "deferoxamine": "Chelator — hypotension with rapid IV",
  "sodium polystyrene sulfonate": "Potassium-removing resin — electrolyte risk",
  "aminophylline": "Narrow therapeutic index",
  "lidocaine and prilocaine": "Topical anaesthetic — age/weight maximum, methaemoglobinaemia risk",
  "caffeine citrate": "Neonatal methylxanthine — citrate vs base confusion risk",
  "chloramphenicol": "Marrow suppression / grey baby — level monitoring",
  "fomepizole": "Antidote — dialysis dosing differs",
  "theophylline": "Narrow therapeutic index",
};

export function highAlertInfo(drug: {
  name: string;
  genericName?: string;
  highAlert?: boolean;
}): HighAlertInfo {
  const candidates = [drug.name, drug.genericName ?? ""]
    .map(norm)
    .filter((s) => s.length > 0);
  for (const c of candidates) {
    const reason = HIGH_ALERT_BY_NAME[c];
    if (reason) return { high: true, reason };
  }
  if (drug.highAlert) return { high: true, reason: "High-alert medication" };
  return { high: false };
}

export function isHighAlertDrug(drug: {
  name: string;
  genericName?: string;
  highAlert?: boolean;
}): boolean {
  return highAlertInfo(drug).high;
}
