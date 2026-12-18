/**
 * Lab Scan — drug–lab association hints.
 *
 * For a small, conservative set of abnormalities, the results screen shows
 * the medicine CLASSES that are well known to contribute to that result,
 * so the clinician can check the drug chart / medication history. This is
 * a POSSIBILITY prompt only — it is never a diagnosis and never claims a
 * drug caused this patient's result. Standard clinical pharmacology only;
 * every class listed is a textbook association (Harriet Lane 24e drug
 * chapters and standard references on drug-induced electrolyte disorders).
 *
 * Drug links: an entry carries a drugId ONLY when that drug's page was
 * verified to exist in constants/allDrugs.ts (base ids in drugs.ts and
 * the fx- formulary ids both resolve via /drug/[id]). Entries without a
 * verified page are shown as plain text — a missing link is acceptable,
 * a dead one is not.
 */
import { Flag } from "./labInterpret";

export interface HintDrug {
  name: string;
  drugId?: string; // verified /drug/[id] target; absent = plain text
}

export interface DrugHint {
  id: string;
  /** e.g. "High potassium (K⁺)" */
  title: string;
  /** the class-level statement, possibility-only wording */
  blurb: string;
  drugs: HintDrug[];
  reference: string;
}

const REF = "Harriet Lane 24e · standard clinical pharmacology";
const CHECK = "Check the drug chart / medication history — a possibility to review, not a diagnosis.";

const isHigh = (f?: Flag) => f === "high" || f === "category-high" || f === "critical-high";
const isLow = (f?: Flag) => f === "low" || f === "critical-low";

export function drugHints(panelId: string, flags: Record<string, Flag>): DrugHint[] {
  // loop28: a null/junk flags container yields no hints, never throws.
  if (!flags || typeof flags !== "object") flags = {};
  const out: DrugHint[] = [];
  void panelId; // hints key on the analyte flags; the panel only scopes which exist

  if (isHigh(flags["k"])) {
    out.push({
      id: "hyperkalaemia-drugs",
      title: "High potassium (K⁺)",
      blurb: `Medicines that can raise potassium: ACE inhibitors, ARBs, potassium-sparing diuretics, trimethoprim and potassium supplements. ${CHECK}`,
      drugs: [
        { name: "Captopril (ACE inhibitor)", drugId: "captopril" },
        { name: "Enalapril (ACE inhibitor)", drugId: "fx-enalapril" },
        { name: "Losartan (ARB)", drugId: "fx-losartan" },
        { name: "Spironolactone", drugId: "fx-spironolactone" },
        { name: "Trimethoprim", drugId: "fx-trimethoprim" },
        { name: "Potassium Chloride (K⁺ supplement)", drugId: "potassium-chloride" },
      ],
      reference: REF,
    });
  }

  if (isLow(flags["k"])) {
    out.push({
      id: "hypokalaemia-drugs",
      title: "Low potassium (K⁺)",
      blurb: `Medicines that can lower potassium: loop and thiazide diuretics, insulin, and β₂-agonists such as salbutamol. ${CHECK}`,
      drugs: [
        { name: "Furosemide (loop diuretic)", drugId: "furosemide" },
        { name: "Bumetanide (loop diuretic)", drugId: "fx-bumetanide" },
        { name: "Hydrochlorothiazide (thiazide)", drugId: "fx-hydrochlorothiazide" },
        { name: "Insulin (Glucose–Insulin page)", drugId: "glucose-insulin" },
        { name: "Salbutamol", drugId: "salbutamol" },
      ],
      reference: REF,
    });
  }

  if (isLow(flags["na"])) {
    out.push({
      id: "hyponatraemia-drugs",
      title: "Low sodium (Na⁺)",
      blurb: `Medicines that can lower sodium: thiazide diuretics, carbamazepine and desmopressin (via SIADH-like effects / water retention). ${CHECK}`,
      drugs: [
        { name: "Hydrochlorothiazide (thiazide)", drugId: "fx-hydrochlorothiazide" },
        { name: "Carbamazepine", drugId: "fx-carbamazepine" },
        { name: "Desmopressin", drugId: "fx-desmopressin" },
      ],
      reference: REF,
    });
  }

  if (isHigh(flags["glucose"])) {
    out.push({
      id: "hyperglycaemia-drugs",
      title: "High glucose",
      blurb: `Medicines that can raise glucose: corticosteroids are the commonest cause on the ward. ${CHECK}`,
      drugs: [
        { name: "Prednisolone (corticosteroid)", drugId: "prednisolone" },
        { name: "Dexamethasone (corticosteroid)", drugId: "dexamethasone" },
        { name: "Hydrocortisone (corticosteroid)", drugId: "hydrocortisone" },
        { name: "Methylprednisolone (corticosteroid)", drugId: "methylprednisolone" },
      ],
      reference: REF,
    });
  }

  if (isHigh(flags["creat"])) {
    out.push({
      id: "aki-drugs",
      title: "Raised creatinine / AKI pattern",
      blurb: `Nephrotoxic medicines that can contribute: aminoglycosides, vancomycin, ACE inhibitors / ARBs and NSAIDs. ${CHECK}`,
      drugs: [
        { name: "Gentamicin (aminoglycoside)", drugId: "gentamicin" },
        { name: "Tobramycin (aminoglycoside)", drugId: "fx-tobramycin" },
        { name: "Amikacin (aminoglycoside)" },
        { name: "Vancomycin", drugId: "vancomycin" },
        { name: "Captopril (ACE inhibitor)", drugId: "captopril" },
        { name: "Losartan (ARB)", drugId: "fx-losartan" },
        { name: "Ibuprofen (NSAID)", drugId: "ibuprofen" },
        { name: "Diclofenac (NSAID)", drugId: "diclofenac" },
        { name: "Ketorolac (NSAID)", drugId: "fx-ketorolac" },
      ],
      reference: REF,
    });
  }

  if (isHigh(flags["ca"])) {
    out.push({
      id: "hypercalcaemia-drugs",
      title: "High calcium (Ca²⁺)",
      blurb: `Medicines that can raise calcium: thiazide diuretics and excess vitamin D. ${CHECK}`,
      drugs: [
        { name: "Hydrochlorothiazide (thiazide)", drugId: "fx-hydrochlorothiazide" },
        { name: "Vitamin D", drugId: "vitamin-d" },
        { name: "Cholecalciferol (vitamin D)", drugId: "fx-cholecalciferol" },
      ],
      reference: REF,
    });
  }

  if (isLow(flags["mg"])) {
    out.push({
      id: "hypomagnesaemia-drugs",
      title: "Low magnesium (Mg²⁺)",
      blurb: `Medicines that can lower magnesium: proton-pump inhibitors, aminoglycosides and amphotericin B. ${CHECK}`,
      drugs: [
        { name: "Omeprazole (PPI)", drugId: "fx-omeprazole" },
        { name: "Pantoprazole (PPI)" },
        { name: "Gentamicin (aminoglycoside)", drugId: "gentamicin" },
        { name: "Tobramycin (aminoglycoside)", drugId: "fx-tobramycin" },
        { name: "Amphotericin B", drugId: "amphotericin-b" },
      ],
      reference: REF,
    });
  }

  return out;
}
