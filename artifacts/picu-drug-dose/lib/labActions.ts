/**
 * Lab Scan — "Immediate actions" cards for CRITICAL results.
 *
 * Cards are keyed by ANALYTE + FLAG (never by panel — a critical Na⁺ on a
 * gas slip gets the hyponatraemia card exactly as on the electrolytes
 * panel), with moderate-tier cards below panic thresholds where Harriet
 * Lane starts treatment earlier (e.g. hyperkalaemia algorithm K⁺ >6).
 * Steps are standard, universally accepted first actions; no
 * dose is printed here — any step involving a drug links to the app's own
 * drug page / correction tool, which carries the checked dose. Every card
 * ends with "follow your unit protocol".
 *
 * Link targets are the same verified routes as lib/labRelated.ts (drug
 * ids in constants/drugs.ts; tool ids in app/tool/[id].tsx TOOL_META;
 * the Calcs tab's Electrolyte Correction section).
 */
import { Flag, qualitativeAlert, qualitativeAttention } from "./labInterpret";
import { AgeBand } from "../constants/labRanges";
import { RelatedLink } from "./labRelated";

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

/** Electrolyte Correction link pre-filled with the critical value, when known.
 *  A censored bound is NEVER pre-filled as an exact value (reaudit W3). */
function calcsPrefilled(
  prefill: { k?: number; na?: number },
  censored?: Record<string, "<" | ">" | "≤" | "≥">,
): RelatedLink {
  if (censored?.["k"]) delete prefill.k;
  if (censored?.["na"]) delete prefill.na;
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

export interface CriticalActionOpts {
  band?: AgeBand;
  /** censored inequality per analyte id, for bound-based cards (M6) */
  censored?: Record<string, "<" | ">" | "≤" | "≥">;
  /** qualitative results by analyte id, for alert cards (M12) */
  qualitative?: Record<string, string>;
}

export function criticalActions(
  panelId: string,
  flags: Record<string, Flag>,
  gasNotes: string[],
  values: Record<string, number> = {},
  opts: CriticalActionOpts = {},
): ActionCard[] {
  // loop25 defense-in-depth: a non-finite value behaves exactly as if
  // omitted — Infinity K+ previously fired the hyperkalaemia card and
  // pre-filled "K+ Infinity" into the correction calculator label.
  // loop27: null/junk containers behave as empty, never throw.
  if (!flags || typeof flags !== "object") flags = {};
  if (!Array.isArray(gasNotes)) gasNotes = [];
  gasNotes = gasNotes.filter((n) => typeof n === "string");
  if (!values || typeof values !== "object") values = {};
  if (!opts || typeof opts !== "object") opts = {};
  values = Object.fromEntries(
    Object.entries(values).filter(([, v]) => Number.isFinite(v)),
  );
  const out: ActionCard[] = [];
  const covered = new Set<string>();
  // Value-keyed triggers must respect censor direction (W3): a bound
  // only fires a card when it GUARANTEES the threshold is crossed.
  const guaranteedAbove = (id: string, threshold: number): boolean => {
    const v = values[id];
    if (v === undefined) return false;
    const c = opts.censored?.[id];
    if (!c) return v > threshold;
    if (c === ">") return v >= threshold;
    if (c === "≥") return v > threshold;
    return false;
  };
  const guaranteedBelow = (id: string, threshold: number): boolean => {
    const v = values[id];
    if (v === undefined) return false;
    const c = opts.censored?.[id];
    if (!c) return v < threshold;
    if (c === "<") return v <= threshold;
    if (c === "≤") return v < threshold;
    return false;
  };

  void panelId; // cards key on analyte+flag, not panel (F-09)
  {
    if (critHigh(flags["k"]) || guaranteedAbove("k", 6.0)) {
      out.push({
        id: "hyperkalaemia",
        title: critHigh(flags["k"]) ? "Severe hyperkalaemia — act now" : "Hyperkalaemia (K⁺ >6) — act now",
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
        links: [CA_GLUC, GLU_INS, calcsPrefilled({ k: values["k"] }, opts.censored)],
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
        links: [KCL, calcsPrefilled({ k: values["k"] }, opts.censored)],
      });
    }
    // Guarantee-only (W3): "≤54" may be exactly 54 (not critical);
    // "<54" / "≤53.x" guarantee severe hypoglycaemia.
    // Band-gated (loop4 W3): the <54 tier is the infant/child ADA
    // threshold. The neonatal range is 45–110 (critLow 39.9), so a
    // neonate at 50–53 flags Normal and must NOT draw this card — the
    // neonatal card fires on the critLow flag alone. Census of the
    // other value-keyed triggers (K⁺ >6, Na⁺ <125, Na⁺ >155) against
    // every band's flag: all sit outside every band's normal range,
    // so none can contradict a Normal flag.
    if (critLow(flags["glucose"]) || (opts.band !== "neonate" && guaranteedBelow("glucose", 54))) {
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
        links: [FLUIDS, calcsPrefilled({ na: values["na"] }, opts.censored)],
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
        links: [FLUIDS, calcsPrefilled({ na: values["na"] }, opts.censored)],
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

  if (critLow(flags["ica"])) {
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

  {
    const severeMetAcidosis =
      (gasNotes.some((n) => /metabolic acidosis/i.test(n)) &&
        (critLow(flags["hco3"]) || critLow(flags["ph"]))) ||
      critLow(flags["hco3"]);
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


  // ── Moderate-tier + previously card-less criticals (F-09) ────────────────
  const v = values;
  if (!critLow(flags["na"]) && guaranteedBelow("na", 125)) {
    out.push({
      id: "hyponatraemia-moderate",
      title: "Hyponatraemia (Na⁺ <125) — assess and correct slowly",
      steps: [
        "Assess symptoms and volume status; review fluids and drugs (hypotonic fluids, diuretics, SIADH causes).",
        "Restrict free water / stop hypotonic fluids as indicated; correct no faster than 8–10 mmol/L in 24 hours.",
        "Recheck sodium frequently during correction; escalate immediately if seizures or reduced consciousness (hypertonic saline per unit protocol).",
        PROTOCOL_NOTE,
      ],
      reference: `${HL} Ch.11 (hyponatraemia)`,
      links: [FLUIDS, calcsPrefilled({ na: v["na"] }, opts.censored)],
    });
  }
  if (!critHigh(flags["na"]) && guaranteedAbove("na", 155)) {
    out.push({
      id: "hypernatraemia-moderate",
      title: "Hypernatraemia (Na⁺ >155) — replace water slowly",
      steps: [
        "Calculate free-water deficit; replace enterally if possible, otherwise IV.",
        "Correct slowly — fall no more than ~0.5 mmol/L/hour (10–12/24 h); recheck frequently.",
        "Find the cause: water loss (DI, GI/skin) versus sodium gain.",
        PROTOCOL_NOTE,
      ],
      reference: `${HL} Ch.11 (hypernatraemia)`,
      links: [FLUIDS, calcsPrefilled({ na: v["na"] }, opts.censored)],
    });
  }
  if (flags["glucose"] === "category-high" || flags["glucose"] === "critical-high") {
    const gv = values["glucose"];
    const dkaRange = gv === undefined || gv >= 250;
    out.push({
      id: "hyperglycaemia-dka-check",
      title: dkaRange
        ? "Glucose ≥250 mg/dL — DKA check"
        : `Hyperglycaemia (${gv} mg/dL, ${opts.band ?? "young infant"} critical range) — review now`,
      steps: dkaRange
        ? [
            "Check ketones (β-hydroxybutyrate), blood gas and anion gap now — hyperglycaemia + ketosis + acidosis = DKA.",
            "Assess hydration, perfusion and consciousness; follow your DKA protocol if criteria are met.",
            "In a neonate, hyperglycaemia also prompts sepsis / stress / infusion review.",
            PROTOCOL_NOTE,
          ]
        : [
            "This is below the ≥250 mg/dL DKA-check category — in a neonate/young infant still check ketones and a blood gas, and review for sepsis, stress response and glucose-infusion rate/concentration.",
            "Recheck glucose after any infusion change; persistent neonatal hyperglycaemia needs senior/neonatal review (osmotic diuresis, dehydration).",
            PROTOCOL_NOTE,
          ],
      reference: `${HL} Ch.10 (DKA)`,
      links: [GIR],
    });
  }
  if (critHigh(flags["ca"]) || critHigh(flags["ica"])) {
    out.push({
      id: "hypercalcaemia",
      title: "Severe hypercalcaemia — act now",
      steps: [
        "ECG monitoring; assess hydration and urine output — dehydration worsens hypercalcaemia.",
        "Stop calcium and vitamin D sources; review thiazides and immobilisation.",
        "Hydrate per unit protocol and get senior/endocrine advice — further therapy (calcitonin, bisphosphonate, dialysis) is senior-led.",
        "Recheck ionised calcium, renal function and ECG.",
        PROTOCOL_NOTE,
      ],
      reference: `${HL} (hypercalcaemia)`,
      links: [FLUIDS],
    });
  }
  if (critHigh(flags["lactate"])) {
    out.push({
      id: "hyperlactataemia",
      title: "Lactate ≥4 mmol/L — shock until proven otherwise",
      steps: [
        "Assess perfusion, blood pressure, capillary refill, mental state and urine output immediately.",
        "Look for and treat the cause: sepsis, hypovolaemia, cardiac dysfunction, seizures, ischaemia; check glucose and gas.",
        "Senior review now; repeat lactate to track clearance after resuscitation.",
        PROTOCOL_NOTE,
      ],
      reference: `${HL} (shock) · Surviving Sepsis guidance`,
      links: [FLUIDS],
    });
  }
  if (critLow(flags["hb"])) {
    out.push({
      id: "severe-anaemia",
      title: "Severe anaemia — assess for transfusion need",
      steps: [
        "Assess haemodynamics, ongoing bleeding/haemolysis and symptoms; continuous monitoring if unstable.",
        "Group and crossmatch; check reticulocytes, film and haemolysis screen as indicated.",
        "Transfusion decision is senior-led and threshold-based (age, cardiac disease, stability) — do not transfuse on the number alone in a stable patient.",
        PROTOCOL_NOTE,
      ],
      reference: `${HL} Ch.14 (anaemia / transfusion)`,
      links: [],
    });
  }
  if (critHigh(flags["bili-t"]) || flags["bili-t"] === "category-high") {
    out.push({
      id: "neonatal-hyperbilirubinaemia",
      title:
        opts.band === "child" || opts.band === "adolescent" || opts.band === "adult"
          ? critHigh(flags["bili-t"])
            ? "CRITICAL bilirubin — urgent senior review"
            : "Bilirubin ≥20 mg/dL — urgent senior review"
          : critHigh(flags["bili-t"])
            ? "CRITICAL bilirubin — neonatal emergency"
            : "Bilirubin escalation zone — urgent neonatal review",
      steps:
        opts.band === "child" || opts.band === "adolescent" || opts.band === "adult"
          ? [
              "Urgent senior review — assess consciousness, hydration and signs of liver failure (coagulopathy, hypoglycaemia, encephalopathy).",
              "Work up the cause: haemolysis (FBC, reticulocytes, film, Coombs, G6PD), hepatocellular injury and biliary obstruction (direct fraction, GGT, ultrasound); check INR and albumin for synthetic function.",
              "Review hepatotoxic drugs and repeat LFTs/bilirubin to track trajectory.",
              PROTOCOL_NOTE,
            ]
          : [
              "Immediate senior/neonatal escalation. Plot TSB against age in HOURS on the AAP 2022 thresholds (gestational age + neurotoxicity risk factors) — treatment lines are far below 20–25 mg/dL.",
              "Start/continue intensive phototherapy, ensure hydration and feeding, repeat TSB urgently per protocol.",
              "Send blood group, direct Coombs, G6PD, FBC/reticulocytes and albumin; prepare for possible exchange transfusion if at/near exchange level or signs of bilirubin encephalopathy (lethargy, poor feeding, hypertonia, arching, fever).",
              "IVIG is considered when TSB is within 2–3 mg/dL of exchange level in isoimmune haemolysis (HL Ch.18) — senior decision.",
              PROTOCOL_NOTE,
            ],
      reference: `${HL} Ch.18 · AAP 2022 hyperbilirubinaemia guideline`,
      links: [],
    });
  }
  if (critHigh(flags["ammonia"])) {
    out.push({
      id: "hyperammonaemia",
      title: "CRITICAL ammonia — metabolic emergency",
      steps: [
        "Stop protein intake, start IV glucose to suppress catabolism, and involve metabolic/senior teams immediately.",
        "Check gas, glucose, lactate and liver function; treat triggers (sepsis, GI bleed, valproate).",
        "Ammonia scavengers / dialysis decisions are specialist-led — do not wait for a repeat level in a symptomatic patient.",
        PROTOCOL_NOTE,
      ],
      reference: `${HL} (hyperammonaemia)`,
      links: [DEXTROSE],
    });
  }
  if (critHigh(flags["bhb"])) {
    out.push({
      id: "ketosis-dka-range",
      title: "β-hydroxybutyrate in DKA range — correlate now",
      steps: [
        "Correlate with glucose, pH/HCO₃⁻ and anion gap; if DKA criteria are met follow your DKA protocol.",
        "Assess hydration and consciousness; monitor potassium closely during treatment.",
        PROTOCOL_NOTE,
      ],
      reference: `${HL} Ch.10 (DKA)`,
      links: [FLUIDS],
    });
  }
  if (critHigh(flags["mg"]) || critLow(flags["mg"])) {
    out.push({
      id: "magnesium-critical",
      title: critHigh(flags["mg"]) ? "Severe hypermagnesaemia — act now" : "Severe hypomagnesaemia — act now",
      steps: critHigh(flags["mg"])
        ? [
            "Stop magnesium sources; ECG and respiratory monitoring — hyporeflexia, hypotension and respiratory depression are danger signs (HL: symptoms >4.5 mg/dL).",
            "Senior review; IV calcium and dialysis decisions are senior-led.",
            PROTOCOL_NOTE,
          ]
        : [
            "ECG monitoring — arrhythmia risk, especially with hypokalaemia/hypocalcaemia (which will not correct until Mg²⁺ is replaced).",
            "Replace magnesium per unit protocol and recheck; review losses (diuretics, GI, renal).",
            PROTOCOL_NOTE,
          ],
      reference: `${HL} Ch.11 (magnesium disorders)`,
      links: [],
    });
  }
  if (flags["plt"] === "critical-low" || flags["plt"] === "critical-high") {
    out.push({
      id: flags["plt"] === "critical-low" ? "thrombocytopenia-critical" : "thrombocytosis-critical",
      title:
        flags["plt"] === "critical-low"
          ? "Severely low platelets — bleeding precautions"
          : "Critical thrombocytosis — clotting-risk assessment",
      steps:
        flags["plt"] === "critical-low"
          ? [
              "Bleeding precautions; examine for petechiae, mucosal and puncture-site bleeding.",
              "Review coagulation/DIC screen, recent heparin (HIT), sepsis and drugs; urgent haematology/senior advice before procedures.",
              PROTOCOL_NOTE,
            ]
          : [
              "Assess for thrombosis symptoms (limb, chest, neurology) and hydration.",
              "Look for the cause: inflammation/infection, iron deficiency, asplenia, myeloproliferative disease; haematology advice.",
              PROTOCOL_NOTE,
            ],
      reference: `${HL} Ch.14 (platelet disorders)`,
      links: [],
    });
  }

  // ── Previously card-less criticals (M5) ─────────────────────────────────
  const simple = (
    id: string,
    title: string,
    steps: string[],
    reference: string,
    links: RelatedLink[] = [],
  ) => out.push({ id, title, steps: [...steps, PROTOCOL_NOTE], reference, links });

  if (critLow(flags["ph"]) || critHigh(flags["ph"]))
    simple(
      "ph-critical",
      critLow(flags["ph"]) ? "Severe acidaemia — act now" : "Severe alkalaemia — act now",
      critLow(flags["ph"])
        ? [
            "Assess airway, breathing, circulation and consciousness; continuous monitoring and immediate senior review.",
            "Treat the cause (ventilation, perfusion/sepsis, DKA, renal failure, toxins) — read the acid–base interpretation above with the gas.",
            "Recheck the gas after intervention; bicarbonate only on a senior decision with adequate ventilation.",
          ]
        : [
            "Assess airway, breathing, circulation and consciousness; check potassium, ionised calcium and ECG (arrhythmia risk).",
            "Treat the cause (ventilation, vomiting/NG losses, diuretics, alkali load) — read the acid–base interpretation above.",
            "Recheck the gas and electrolytes after intervention.",
          ],
      `${HL} Ch.11 (acid–base disorders)`,
      [VENT],
    );
  if (critHigh(flags["pco2"]) || critLow(flags["pco2"]))
    simple(
      "pco2-critical",
      critHigh(flags["pco2"]) ? "Critical hypercapnia — ventilation emergency" : "Critical hypocapnia — act now",
      critHigh(flags["pco2"])
        ? [
            "Assess airway and ventilation immediately — obstruction, hypoventilation, fatigue, sedation, ventilator/ETT problem.",
            "Support ventilation and get senior/anaesthetic help now; do not give uncontrolled oxygen without reassessing CO₂ retention risk.",
            "Repeat the gas after intervention and check consciousness (CO₂ narcosis).",
          ]
        : [
            "Severe hyperventilation — look for the cause: pain, fever/sepsis, metabolic acidosis compensation, CNS or pulmonary disease, ventilator settings.",
            "Check pH/HCO₃⁻ and electrolytes; treat the cause rather than the number.",
            "Repeat the gas after intervention.",
          ],
      `${HL} Ch.11 (acid–base disorders)`,
      [VENT],
    );
  if (critLow(flags["spo2"]) || critLow(flags["po2"]))
    simple(
      "hypoxaemia-critical",
      "Critical hypoxaemia — act now",
      [
        "Open the airway, give oxygen, and assess breathing/circulation immediately; check probe position and waveform before trusting a single SpO₂ reading.",
        "Look for the cause: airway obstruction, lung disease, pneumothorax, pulmonary oedema, shunt/cardiac lesion, ventilator/ETT displacement.",
        "Senior review now; repeat gas/SpO₂ after intervention and judge against the prescribed target range (preterm/cardiac targets differ).",
      ],
      `${HL} (respiratory failure / shock)`,
      [VENT],
    );
  if (critHigh(flags["wbc"]) || critLow(flags["wbc"]))
    simple(
      "wbc-critical",
      critHigh(flags["wbc"]) ? "WBC ≥50 ×10⁹/L — leukaemoid vs leukaemia workup" : "Critically low WBC — possible neutropenic sepsis",
      critHigh(flags["wbc"])
        ? [
            "Urgent blood film, differential and haematology correlation — leukaemoid reaction (severe infection) vs leukaemia.",
            "In a febrile/unwell patient treat sepsis in parallel: cultures, antibiotics, source control.",
            "Check platelets, Hb, LDH/uric acid and electrolytes (tumour-lysis risk if leukaemia).",
          ]
        : [
            "In a febrile or unwell patient treat as possible sepsis / neutropenic sepsis until proven otherwise: cultures and broad-spectrum antibiotics per unit protocol without delay.",
            "Review drugs, viral infection and marrow suppression; check the absolute neutrophil count.",
            "Senior/haematology advice; isolation precautions per unit policy.",
          ],
      `${HL} Ch.14 (leukocyte disorders) · Surviving Sepsis guidance`,
    );
  if (critLow(flags["fibrinogen"]))
    simple(
      "fibrinogen-critical-low",
      "Fibrinogen ≤100 mg/dL — bleeding risk / DIC screen",
      [
        "Bleeding precautions; examine for oozing from puncture sites and mucosal bleeding.",
        "Review the full DIC picture (platelets, PT, D-dimer/FDP) and the underlying cause, usually sepsis.",
        "Urgent senior/haematology advice before procedures; fibrinogen replacement (cryoprecipitate) is senior-led per unit protocol.",
      ],
      `${HL} Ch.14 (DIC) · ISTH DIC criteria`,
    );
  if (critHigh(flags["pct"]))
    simple(
      "procalcitonin-critical",
      "Procalcitonin ≥2 ng/mL — high risk of severe bacterial sepsis",
      [
        "Ensure cultures have been taken, antibiotics given and the source addressed — do not wait for further markers in an unwell patient.",
        "Assess perfusion and organ function; senior review and repeat PCT/lactate to track trajectory.",
        "PCT also rises after surgery, trauma and in renal failure — correlate clinically.",
      ],
      `${HL} Table 29.1 (procalcitonin) · Surviving Sepsis guidance`,
    );
  if (critHigh(flags["digoxin"]))
    simple(
      "digoxin-toxic",
      "Digoxin in the toxic range — act now",
      [
        "Continuous ECG monitoring — arrhythmia and AV block are the danger; stop digoxin.",
        "Check potassium, magnesium, calcium and renal function; review interacting drugs. Correct hypokalaemia carefully on senior advice.",
        "Senior/cardiology and poisons advice now — digoxin-specific antibody fragments are a specialist decision in life-threatening toxicity.",
      ],
      `${HL} Formulary (digoxin)`,
    );
  if (critHigh(flags["phenytoin"]))
    simple(
      "phenytoin-toxic",
      "Phenytoin in the toxic range — act now",
      [
        "Look for nystagmus, ataxia, drowsiness and seizures; protect the airway if consciousness is reduced.",
        "Hold phenytoin and discuss with neurology/pharmacy; check albumin and consider a free (unbound) level.",
        "Review interacting drugs and recent dose/route changes (IV loading errors).",
      ],
      `${HL} Formulary (phenytoin)`,
    );
  if (critHigh(flags["vanco-trough"]) || critHigh(flags["amik-trough"]) || critHigh(flags["genta-trough"]))
    simple(
      "antimicrobial-level-critical",
      "Vancomycin / aminoglycoside level in the high-toxicity zone — hold and discuss",
      [
        "Hold the next dose and discuss with pharmacy and the prescriber before giving more.",
        "Check renal function and urine output; ask about hearing/balance symptoms (aminoglycosides).",
        "Review dose, interval, infusion timing and whether the sample was a true trough.",
      ],
      `${HL} Formulary · ASHP Vancomycin Guidelines 2020`,
    );
  if (critHigh(flags["tacrolimus"]) || critHigh(flags["valproate"]))
    simple(
      "drug-level-critical",
      critHigh(flags["tacrolimus"]) ? "Tacrolimus in the toxic range — hold and discuss" : "Valproate in the toxic range — act now",
      critHigh(flags["tacrolimus"])
        ? [
            "Hold tacrolimus and contact the transplant team/pharmacy before the next dose.",
            "Check renal function, potassium, magnesium and glucose; review interacting drugs (macrolides, azoles).",
          ]
        : [
            "Assess consciousness and breathing; check ammonia, LFTs, platelets and gas.",
            "Hold valproate and get senior/poisons advice; review dose and interacting drugs.",
          ],
      `${HL} Formulary`,
    );
  if (critLow(flags["scvo2"]))
    simple(
      "scvo2-critical",
      "Critically low ScvO₂ — oxygen delivery failing",
      [
        "Reassess the shock state now: haemoglobin, SaO₂, cardiac output, perfusion and source control.",
        "Senior review; check lactate and repeat ScvO₂ after resuscitation steps.",
        "Confirm catheter position/sample site before acting on a single value.",
      ],
      `Nelson 22e (shock) · Surviving Sepsis guidance`,
      [FLUIDS],
    );
  if (critLow(flags["albumin"]))
    simple(
      "albumin-critical-low",
      "Severe hypoalbuminaemia — assess cause and consequences",
      [
        "Look for the cause: sepsis/capillary leak, liver failure, nephrotic losses, malnutrition, protein-losing enteropathy.",
        "Check calcium (correct for albumin or use ionised Ca), oedema/effusions and drug binding (phenytoin).",
        "Albumin infusion is not routine correction — senior decision per unit protocol.",
      ],
      `${HL} Table 29.1 (albumin)`,
    );
  if (critHigh(flags["tg"]))
    simple(
      "triglycerides-critical",
      "Triglycerides ≥500 mg/dL — pancreatitis risk",
      [
        "Assess for abdominal pain/vomiting; check amylase/lipase, glucose and gas.",
        "Review causes: uncontrolled diabetes, propofol/lipid infusions, steroids, familial hypertriglyceridaemia; stop lipid infusions on senior advice.",
        "Senior/endocrine advice; repeat a fasting sample when safe.",
      ],
      `${HL} Table 29.1 (lipids)`,
    );
  if (critHigh(flags["vitd"]))
    simple(
      "vitamin-d-critical",
      "Vitamin D in the toxicity range — check calcium now",
      [
        "Check total/ionised calcium, renal function and ECG; stop vitamin D and calcium supplements.",
        "Assess hydration and urine output; hypercalcaemia management is senior-led.",
        "Review how the excess happened (dose, preparation, duplicate supplements).",
      ],
      `${HL} Table 29.1 (vitamin D)`,
    );

  if (critHigh(flags["hco3"]))
    simple(
      "hco3-critical-high",
      "Critical HCO₃⁻ elevation — severe metabolic alkalosis / compensation",
      [
        "Read the acid–base interpretation with the gas: primary metabolic alkalosis (vomiting/NG losses, diuretics, alkali load) versus chronic respiratory compensation.",
        "Check potassium, chloride, ionised calcium and ECG — alkalaemia drives arrhythmia and tetany risk.",
        "Senior review now; correct chloride/potassium/volume per unit protocol and recheck the gas.",
      ],
      `${HL} Ch.11 (acid–base disorders)`,
      [VENT],
    );
  if (critHigh(flags["hb"]))
    simple(
      "hb-critical-high",
      "Critical haemoglobin elevation — polycythaemia assessment",
      [
        "Assess hydration, perfusion, consciousness and breathing — hyperviscosity symptoms need immediate senior review (in a neonate: plethora, jitteriness, poor feeding, hypoglycaemia, respiratory distress).",
        "Confirm with a venous sample (heel-stick / tourniquet artefact falsely raises Hb/Hct) and check glucose, bilirubin and platelets.",
        "Look for the cause: dehydration, chronic hypoxia/cardiac disease, delayed cord clamping / twin–twin transfusion in neonates; partial exchange decisions are senior-led.",
      ],
      `${HL} Ch.14 (polycythaemia)`,
    );

  // ── Qualitative alert cards (M12) ───────────────────────────────────────
  const qual = opts.qualitative && typeof opts.qualitative === "object"
    ? opts.qualitative : {};
  const qualCard = (ids: string[], id: string, title: string, steps: string[], reference: string) => {
    if (ids.some((i) => qual[i] !== undefined && qualitativeAlert(i, qual[i]))) {
      out.push({ id, title, steps: [...steps, PROTOCOL_NOTE], reference, links: [] });
      ids.forEach((i) => covered.add(i));
    }
  };
  qualCard(
    ["bc-aerobic", "bc-anaerobic", "bc-fungal", "csf-cs", "fluid-cs", "et-cs", "urine-cs", "wound-cs"],
    "culture-growth",
    "Culture GROWTH reported — act on it now",
    [
      "Confirm the organism and sensitivities with the laboratory and check the patient is on effective therapy; escalate to seniors/microbiology.",
      "Assess for sepsis and source control (line, chest, urine, wound, CNS); repeat cultures as advised.",
      "A single-bottle skin organism may be a contaminant, and ET/urine/wound growth may reflect colonisation — that is a microbiology/clinical decision, not an assumption.",
    ],
    "Standard microbiology practice · Surviving Sepsis guidance",
  );
  qualCard(
    ["malaria-smear", "malaria-ict"],
    "malaria-positive",
    "Malaria parasites/antigen POSITIVE — treat urgently",
    [
      "Confirm species and parasitaemia urgently; assess for severe malaria (consciousness, breathing, glucose, Hb, lactate, renal function).",
      "Start antimalarial therapy per unit/national protocol without delay and get senior help.",
      "Monitor glucose and Hb closely during treatment.",
    ],
    `${HL} (malaria)`,
  );
  qualCard(
    ["hiv"],
    "hiv-reactive",
    "HIV screen REACTIVE — confirmatory algorithm",
    [
      "Follow the national confirmatory testing algorithm before giving a definitive result; involve seniors and counselling services.",
      "Under 18 months maternal antibody interferes — virological testing is required.",
      "Maintain confidentiality; review infection-control and partner-notification pathways per local policy.",
    ],
    "National HIV testing algorithm",
  );
  qualCard(
    ["genexpert"],
    "genexpert-positive",
    "GeneXpert MTB detected — isolation and TB pathway",
    [
      "Airborne isolation and urgent senior/TB-team review; a RIF-resistant result needs the drug-resistant TB pathway and expert advice before treatment changes.",
      "Send further samples for culture and full drug-susceptibility testing; screen close contacts per local policy.",
    ],
    "WHO TB diagnostics guidance",
  );
  qualCard(
    ["crossmatch"],
    "crossmatch-incompatible",
    "Crossmatch INCOMPATIBLE — do not transfuse that unit",
    [
      "Do NOT transfuse the incompatible unit. Inform the blood bank immediately and recheck patient/sample identity.",
      "Send a fresh group-and-save/crossmatch sample if the blood bank advises; document the antibody issue for future transfusions.",
    ],
    "Standard transfusion practice (AABB)",
  );
  qualCard(
    ["csf-gram"],
    "csf-gram-positive",
    "CSF Gram stain: organisms seen — bacterial meningitis until proven otherwise",
    [
      "Ensure empiric meningitis antibiotics (and dexamethasone where indicated) have been given without delay; senior review now.",
      "Check paired glucose ratio, culture and blood cultures; assess consciousness and seizure risk.",
    ],
    `${HL} (meningitis)`,
  );

  qualCard(
    ["hbsag", "anti-hcv"],
    "viral-hepatitis-reactive",
    "Viral hepatitis screen REACTIVE — confirmatory pathway",
    [
      "Follow the confirmatory algorithm (HBV panel / HCV RNA) before a definitive diagnosis; involve seniors and counselling services.",
      "Review infection-control, needlestick and household/sexual contact pathways per local policy; check LFTs, INR and HIV status.",
      "Maintain confidentiality; document the result for future procedures/transfusions.",
    ],
    "National viral-hepatitis testing algorithm",
  );
  qualCard(
    ["afb"],
    "afb-positive",
    "AFB smear POSITIVE — airborne isolation and TB pathway",
    [
      "Airborne isolation and urgent senior/TB-team review; send GeneXpert and culture with drug-susceptibility testing.",
      "Assess infectiousness and screen close contacts per local policy; HIV test and baseline LFTs/vision before therapy per protocol.",
    ],
    "WHO TB diagnostics guidance",
  );
  qualCard(
    ["csf-latex"],
    "csf-latex-positive",
    "CSF latex antigen POSITIVE — bacterial meningitis pathway",
    [
      "Ensure empiric meningitis antibiotics have been given without delay; senior review now.",
      "Correlate with Gram stain, culture, paired glucose ratio and blood cultures; assess consciousness and seizure risk.",
    ],
    `${HL} (meningitis)`,
  );
  qualCard(
    ["dct", "ict"],
    "coombs-positive",
    "Coombs / antibody screen POSITIVE — haemolysis and transfusion alert",
    [
      "Check Hb trend, reticulocytes, bilirubin, LDH and film for haemolysis; in a neonate plot bilirubin against AAP hour-specific thresholds.",
      "Inform the blood bank before any transfusion — antibody identification and compatible-unit selection take time.",
      "Senior/haematology review; look for the cause (alloimmune, autoimmune, drug, transfusion reaction).",
    ],
    `${HL} Ch.14 (haemolytic anaemia) · standard transfusion practice`,
  );
  // ── Category-tier cards (reaudit M-1): HIGH CATEGORY is a diagnostic
  // threshold, not a panic value — but it must never render card-less.
  const CATEGORY_CARDS: Record<string, { title: string; steps: string[]; reference: string }> = {
    bdg: {
      title: "Beta-D-glucan POSITIVE (≥80 pg/mL) — fungal workup",
      steps: [
        "Correlate with the clinical picture and imaging; send fungal cultures and discuss antifungal therapy with seniors/microbiology — a positive BDG supports invasive fungal infection but does not identify the organism.",
        "False positives occur (cellulose membranes, IVIG/albumin, some antibiotics, haemodialysis). BDG does not detect Cryptococcus or Mucorales.",
      ],
      reference: "Fungitell assay interpretation",
    },
    hba1c: {
      title: "HbA1c in the diabetes range (≥6.5%) — confirm and classify",
      steps: [
        "Confirm with a repeat HbA1c or fasting glucose unless symptomatic hyperglycaemia is present (ADA).",
        "In a child/adolescent classify the diabetes type (autoantibodies, C-peptide, DKA screen) with senior/endocrine input; check ketones and gas if unwell.",
      ],
      reference: "ADA Standards of Care (HbA1c categories)",
    },
    vitd: {
      title: "Vitamin D excess range (≥60 ng/mL) — check calcium",
      steps: [
        "Check total/ionised calcium, renal function and ECG; review vitamin D/calcium intake and stop supplements on senior advice.",
        "≥150 ng/mL is the toxicity/critical tier — this category result is below that, but hypercalcaemia decides urgency, not the vitamin D number alone.",
      ],
      reference: `${HL} Table 29.1 (vitamin D)`,
    },
    chol: {
      title: "Total cholesterol in the high category — lipid workup",
      steps: [
        "Repeat a fasting lipid profile and review secondary causes (hypothyroidism, nephrotic syndrome, cholestasis, drugs) and family history of premature cardiovascular disease / familial hypercholesterolaemia.",
        "Lifestyle and follow-up per NHLBI paediatric / adult lipid guidance; this is not an acute-treatment threshold.",
      ],
      reference: "NHLBI paediatric lipid guidance · HL Table 29.1",
    },
    tg: {
      title: "Triglycerides in the high category — confirm fasting, review causes",
      steps: [
        "Confirm with a fasting sample; review diabetes control, propofol/lipid infusions, steroids and familial causes.",
        "Adult TG ≥500 mg/dL is the pancreatitis-risk critical tier — abdominal pain/vomiting at any high TG needs same-day senior review.",
      ],
      reference: "NHLBI paediatric lipid guidance · HL Table 29.1",
    },
    ldl: {
      title: "LDL cholesterol in the high category — lipid workup",
      steps: [
        "Repeat a fasting lipid profile; check TSH, renal/liver function and family history (familial hypercholesterolaemia screening in children).",
        "Follow NHLBI paediatric / adult lipid guidance for lifestyle, follow-up interval and referral thresholds.",
      ],
      reference: "NHLBI paediatric lipid guidance",
    },
  };
  for (const [id, card] of Object.entries(CATEGORY_CARDS)) {
    if (flags[id] === "category-high" && !covered.has(id)) {
      simple(`category-${id}`, card.title, card.steps, card.reference);
      covered.add(id);
    }
  }
  // Moderate qualitative positives (M-1): marked + carded, not ALERT.
  for (const [id, val] of Object.entries(qual)) {
    if (qualitativeAttention(id, val) && !qualitativeAlert(id, val) && !covered.has(id)) {
      const isKetones = id.includes("ketones");
      simple(
        `attention-${id}`,
        isKetones
          ? "Moderate urine ketones (++) — check glucose, gas and serum ketones"
          : "Urine protein + — quantify and correlate",
        isKetones
          ? [
              "In a hyperglycaemic or unwell patient treat as possible DKA until proven otherwise: check blood glucose, venous gas, electrolytes and serum β-hydroxybutyrate now.",
              "Dipstick ketones lag serum ketones; starvation/vomiting also cause ketonuria — the gas and glucose separate the two.",
            ]
          : [
              "Confirm persistence on a repeat (ideally first-morning) sample and quantify with a spot urine protein/creatinine ratio; check BP, oedema, albumin and renal function.",
              "Fever, exercise, UTI and orthostatic proteinuria cause transient 1+ protein — persistent proteinuria needs renal workup.",
            ],
        HL,
      );
      covered.add(id);
    }
  }
  // Censored bilirubin bound at/above escalation thresholds (M-7):
  // "<30" may still be critical — the bound must escalate, not reassure.
  {
    const bc = opts.censored?.["bili-t"];
    const bv = values["bili-t"];
    if (
      (opts.band === "neonate" || opts.band === "infant") &&
      (bc === "<" || bc === "≤") && bv !== undefined && bv >= 20 &&
      flags["bili-t"] !== "critical-high" && flags["bili-t"] !== "category-high"
    ) {
      simple(
        "bilirubin-bound-escalation",
        `Bilirubin bound ${bc}${bv} mg/dL — exact value may be ${bv >= 25 ? "critical" : "in the escalation zone"}`,
        [
          "Obtain an exact (uncensored) TSB urgently and plot it against AAP 2022 hour-specific thresholds with gestational age and neurotoxicity risk factors.",
          "Do not reassure from the bound: a result reported only as below a number above the exchange/escalation zone cannot exclude that zone.",
          "Senior/neonatal review now; intensive phototherapy and hydration per unit protocol while the exact level is pending.",
        ],
        "AAP 2022 hyperbilirubinaemia guideline",
      );
    }
  }

  // Generic qualitative fallback: NO alert result is ever card-less (M-3).
  const QUAL_LABELS: Record<string, string> = {
    "u-nitrite": "Urine nitrites positive (bacteriuria)",
    "u-le": "Leukocyte esterase positive (pyuria)",
    "u-blood": "Urine blood positive",
    "u-glucose": "Urine glucose positive",
    "u-protein": "Urine protein ++ or more",
    "u-ketones": "Large urine ketones",
    "urine-ketones": "Large urine ketones",
    "stool-ob": "Stool occult blood positive",
    "hpylori-ag": "H. pylori stool antigen positive",
    ana: "ANA positive",
    anca: "ANCA positive",
    "dengue-igg": "Dengue IgG positive",
    "dengue-ns1": "Dengue NS1 positive",
    "dengue-igm": "Dengue IgM positive",
    typhidot: "Typhidot positive",
    "anti-hav": "Anti-HAV IgM positive",
    "anti-hev": "Anti-HEV IgM positive",
    g6pd: "G6PD deficient",
    fdp: "FDP positive",
    uds: "Urine drug screen positive",
  };
  for (const [id, val] of Object.entries(qual)) {
    if (qualitativeAlert(id, val) && !covered.has(id)) {
      out.push({
        id: `qual-${id}`,
        title: `ALERT result — ${QUAL_LABELS[id] ?? id} — review now`,
        steps: [
          `This result ("${val}") is an alert-tier finding — correlate it with the clinical picture and the rest of this panel before reassuring.`,
          "Confirm specimen identity and whether confirmatory/repeat testing is required by your laboratory's pathway; escalate to seniors / the relevant specialty as indicated.",
          PROTOCOL_NOTE,
        ],
        reference: HL,
        links: [],
      });
      covered.add(id);
    }
  }

  // ── Generic fallback: NO critical flag is ever card-less (M5) ──────────
  const KNOWN_COVERED = new Set([
    "k", "glucose", "na", "ca", "ica", "hco3", "ph", "pco2", "spo2", "po2",
    "lactate", "hb", "bili-t", "ammonia", "bhb", "mg", "plt", "wbc",
    "fibrinogen", "pct", "digoxin", "phenytoin", "vanco-trough",
    "amik-trough", "genta-trough", "tacrolimus", "valproate", "scvo2",
    "albumin", "tg", "vitd",
  ]);
  for (const [id, f] of Object.entries(flags)) {
    if ((f === "critical-low" || f === "critical-high") && !KNOWN_COVERED.has(id) && !covered.has(id)) {
      simple(
        `critical-${id}`,
        `Critical ${id.toUpperCase()} (${f === "critical-low" ? "low" : "high"}) — senior review now`,
        [
          "This result is in the critical range for the selected age band — assess the patient, confirm the value/sample, and get senior review now.",
          "Treat the underlying cause and repeat the test after intervention.",
        ],
        HL,
      );
      covered.add(id);
    }
  }
  return out;
}
