/**
 * Lab Scan — "Immediate actions" cards for CRITICAL results.
 *
 * Deliberately narrow: a card exists ONLY for the six resuscitation-level
 * situations below, and only when the flag engine has flagged the value
 * CRITICAL. Steps are standard, universally accepted first actions; no
 * dose is printed here — any step involving a drug links to the app's own
 * drug page / correction tool, which carries the checked dose. Every card
 * ends with "follow your unit protocol".
 *
 * Link targets are the same verified routes as lib/labRelated.ts (drug
 * ids in constants/drugs.ts; tool ids in app/tool/[id].tsx TOOL_META;
 * the Calcs tab's Electrolyte Correction section).
 */
import { Flag } from "@/lib/labInterpret";
import { RelatedLink } from "@/lib/labRelated";

export interface ActionCard {
  id: string;
  title: string;
  steps: string[];
  reference: string;
  links: RelatedLink[];
}

const HL = "Harriet Lane 24e";
const PROTOCOL_NOTE = "Follow your unit protocol — doses are on the linked pages, not printed here.";

const CA_GLUC: RelatedLink = { label: "Drug: Calcium Gluconate", route: { kind: "drug", id: "calcium-gluconate" } };
const GLU_INS: RelatedLink = { label: "Drug: Glucose–Insulin", route: { kind: "drug", id: "glucose-insulin" } };
const KCL: RelatedLink = { label: "Drug: Potassium Chloride", route: { kind: "drug", id: "potassium-chloride" } };
const DEXTROSE: RelatedLink = { label: "Drug: Dextrose", route: { kind: "drug", id: "dextrose" } };
const BICARB: RelatedLink = { label: "Drug: Sodium Bicarbonate", route: { kind: "drug", id: "sodium-bicarbonate" } };
const FLUIDS: RelatedLink = { label: "IV Fluids tool", route: { kind: "tool", id: "fluids" } };
const GIR: RelatedLink = { label: "GIR Calculator — glucose infusion rate", route: { kind: "tool", id: "gir" } };
const VENT: RelatedLink = { label: "Ventilator & ABG Management", route: { kind: "tool", id: "ventilator" } };
const CALCS_ELEC: RelatedLink = { label: "Electrolyte Correction — Calcs tab (K⁺ / Na⁺)", route: { kind: "calcs" } };

/** Electrolyte Correction link pre-filled with the critical value, when known. */
function calcsPrefilled(prefill: { k?: number; na?: number }): RelatedLink {
  const bits: string[] = [];
  if (prefill.k !== undefined) bits.push(`K⁺ ${prefill.k}`);
  if (prefill.na !== undefined) bits.push(`Na⁺ ${prefill.na}`);
  if (bits.length === 0) return CALCS_ELEC;
  return {
    label: `Electrolyte Correction — Calcs tab (${bits.join(" · ")} pre-filled)`,
    route: { kind: "calcs", prefill },
  };
}

const critHigh = (f?: Flag) => f === "critical-high";
const critLow = (f?: Flag) => f === "critical-low";

export function criticalActions(
  panelId: string,
  flags: Record<string, Flag>,
  gasNotes: string[],
  values: Record<string, number> = {},
): ActionCard[] {
  const out: ActionCard[] = [];

  if (panelId === "electrolytes") {
    if (critHigh(flags["k"])) {
      out.push({
        id: "hyperkalaemia",
        title: "Severe hyperkalaemia — act now",
        steps: [
          "Stop ALL potassium intake — IV fluids, feeds and any K⁺-containing drugs.",
          "Continuous ECG monitoring — peaked T waves, flattened/absent P waves and a widening QRS are danger signs.",
          "If there are ECG changes: IV calcium gluconate to stabilise the myocardium (drug page).",
          "Shift K⁺ into the cells: insulin–dextrose (drug page) and nebulised salbutamol.",
          "Remove K⁺ from the body: loop diuretic if the patient is passing urine, a GI potassium binder per unit protocol, and urgent nephrology review — dialysis if refractory.",
          "Recheck K⁺ after treatment, and monitor glucose closely after insulin (late hypoglycaemia).",
          PROTOCOL_NOTE,
        ],
        reference: `${HL} (hyperkalaemia) · ALS / Resuscitation Council guidance`,
        links: [CA_GLUC, GLU_INS, calcsPrefilled({ k: values["k"] })],
      });
    }
    if (critLow(flags["k"])) {
      out.push({
        id: "hypokalaemia",
        title: "Severe hypokalaemia — act now",
        steps: [
          "Continuous ECG monitoring — flattened T waves, U waves and ST depression; there is a real arrhythmia risk.",
          "Replace potassium IV at a controlled rate per unit protocol — NEVER as an IV push (drug page / correction calculator).",
          "Check magnesium and replace it — hypomagnesaemia makes hypokalaemia impossible to correct.",
          "Review and stop K⁺-losing drugs where possible (diuretics, insulin, β-agonists).",
          "Recheck K⁺ after replacement.",
          PROTOCOL_NOTE,
        ],
        reference: `${HL} (hypokalaemia)`,
        links: [KCL, calcsPrefilled({ k: values["k"] })],
      });
    }
    if (critLow(flags["glucose"])) {
      out.push({
        id: "hypoglycaemia",
        title: "Severe hypoglycaemia — act now",
        steps: [
          "Treat immediately with IV dextrose — do not wait for a repeat level (drug page).",
          "Recheck glucose 10–15 minutes after treatment; repeat dextrose or start a glucose infusion if it is still low (GIR calculator).",
          "No IV access: buccal glucose gel or IM glucagon per unit protocol while access is obtained.",
          "Find and treat the cause (sepsis, insulin, liver failure, metabolic disease) — hypoglycaemia often recurs, so keep monitoring.",
          PROTOCOL_NOTE,
        ],
        reference: `${HL} (hypoglycaemia)`,
        links: [DEXTROSE, GIR],
      });
    }
    if (critLow(flags["na"])) {
      out.push({
        id: "hyponatraemia",
        title: "Severe hyponatraemia — act now",
        steps: [
          "Assess symptoms first — seizures or reduced consciousness make this an emergency: hypertonic (3%) saline per unit protocol with immediate senior help (IV Fluids tool).",
          "Restrict free water and stop hypotonic IV fluids.",
          "Correct SLOWLY — a rise of no more than 8–10 mmol/L in 24 hours; faster correction risks osmotic demyelination.",
          "Recheck sodium frequently (every 2–4 hours) during active correction.",
          PROTOCOL_NOTE,
        ],
        reference: `${HL} (hyponatraemia)`,
        links: [FLUIDS, calcsPrefilled({ na: values["na"] })],
      });
    }
    if (critHigh(flags["na"])) {
      out.push({
        id: "hypernatraemia",
        title: "Severe hypernatraemia — act now",
        steps: [
          "Calculate the free-water deficit and replace water — enterally if possible, otherwise IV (IV Fluids tool / correction calculator).",
          "Correct SLOWLY — a fall of no more than ~0.5 mmol/L per hour (10–12 mmol/L in 24 hours); faster falls risk cerebral oedema.",
          "Recheck sodium frequently during correction.",
          "Find the cause — water loss (diabetes insipidus, GI / skin losses) versus sodium gain.",
          PROTOCOL_NOTE,
        ],
        reference: `${HL} (hypernatraemia)`,
        links: [FLUIDS, calcsPrefilled({ na: values["na"] })],
      });
    }
    if (critLow(flags["ca"])) {
      out.push({
        id: "hypocalcaemia-lytes",
        title: "Severe hypocalcaemia — treat urgently if symptomatic",
        steps: [
          "Symptoms that demand urgent treatment: tetany, seizures, laryngospasm, arrhythmia. Check the ECG — a prolonged QT interval — and keep cardiac monitoring on.",
          "If symptomatic: IV calcium gluconate, given slowly with cardiac monitoring (drug page). If asymptomatic: oral calcium per unit protocol.",
          "Check and correct magnesium and vitamin D; recheck ionised calcium after replacement.",
          PROTOCOL_NOTE,
        ],
        reference: `${HL} (hypocalcaemia)`,
        links: [CA_GLUC],
      });
    }
  }

  if (panelId === "metabolic-crisis" && critLow(flags["ica"])) {
    out.push({
      id: "hypocalcaemia-ica",
      title: "Severe hypocalcaemia (ionised) — treat urgently if symptomatic",
      steps: [
        "Symptoms that demand urgent treatment: tetany, seizures, laryngospasm, arrhythmia. Check the ECG — a prolonged QT interval — and keep cardiac monitoring on.",
        "If symptomatic: IV calcium gluconate, given slowly with cardiac monitoring (drug page). If asymptomatic: oral calcium per unit protocol.",
        "Check and correct magnesium and vitamin D; recheck ionised calcium after replacement.",
        PROTOCOL_NOTE,
      ],
      reference: `${HL} (hypocalcaemia)`,
      links: [CA_GLUC],
    });
  }

  if (panelId === "abg" || panelId === "vbg" || panelId === "cap-gas") {
    const severeMetAcidosis =
      gasNotes.some((n) => n.includes("metabolic acidosis")) &&
      (critLow(flags["hco3"]) || critLow(flags["ph"]));
    if (severeMetAcidosis) {
      out.push({
        id: "metabolic-acidosis",
        title: "Severe metabolic acidosis — act now",
        steps: [
          "Treat the underlying cause first — perfusion, sepsis, DKA, renal failure. Bicarbonate is never a substitute for cause treatment.",
          "Protect ventilation: the patient must be able to blow off CO₂ — if ventilated, match the compensatory minute ventilation (Ventilator tool).",
          "Sodium bicarbonate only on a senior decision / unit protocol — it generates CO₂ and can worsen acidosis if ventilation is inadequate (drug page).",
          "Recheck the gas, K⁺ and ionised Ca²⁺ after treatment, and arrange senior / nephrology review — dialysis may be required.",
          PROTOCOL_NOTE,
        ],
        reference: `${HL} (acid–base disorders) · Surviving Sepsis guidance`,
        links: [VENT, BICARB],
      });
    }
  }

  return out;
}
