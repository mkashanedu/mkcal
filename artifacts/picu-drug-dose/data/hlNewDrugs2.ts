// Formulary entries derived from Harriet Lane 24e Chapter 31 — audit-fixed 2026-12-12 (Domain A).
// Parser artefacts/garbage entries removed; routes, caps (structured, with basis),
// per-dose vs per-day basis and BSA/weight-band containment corrected.
// 2026-12-20 copyright pass (J2): book prose fields removed or restated as short
// factual lists in the app own order/wording; dose figures and citations unchanged.
// Numeric dose/age/unit sequences may still match the source — they are facts, not prose. Route field is authoritative where the 5-value formulary category
// cannot express topical/ophthalmic/intranasal products.
import type { FormularyDrug } from './formularyData';
export const HL_NEW_DRUGS_2: FormularyDrug[] = [
    {
        "id": "f-cyanocobalamin-vitamin-b-tablet",
        "name": "Cyanocobalamin/Vitamin B12",
        "drugClass": "Vitamin (synthetic), water soluble A/",
        "category": "tablet",
        "indications": [
            "Pernicious anemia"
        ],
        "contraindications": [
            "Optic nerve atrophy",
            "Cobalt sensitivity"
        ],
        "dosing": [
            {
                "value": 100,
                "unit": "mcg/day",
                "perKg": false,
                "route": "Oral",
                "notes": "Daily total — NOT a single dose. 100 mcg/day Oral. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Vitamin B12 — indication/age-banded daily dose (see notes)",
                "calculable": false
            },
            {
                "min": 30,
                "max": 50,
                "unit": "mcg/day",
                "perKg": false,
                "route": "Oral",
                "notes": "Daily total — NOT a single dose. 30–50 mcg/day Oral. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Vitamin B12 — indication/age-banded daily dose (see notes)",
                "calculable": false
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "hypokalemia",
            "allergy (anaphylactic shock death reported parenteral use)",
            "pruritus",
            "vascular thrombosis"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.941 (CYANOCOBALAMIN/VITAMIN B12 monograph)"
    },
    {
        "id": "f-cyclopentolate-tablet",
        "name": "Cyclopentolate",
        "drugClass": "Anticholinergic, mydriatic agent",
        "category": "topical",
        "indications": ["Mydriasis/cycloplegia for eye examination"],
        "contraindications": [],
        "dosing": [
            {
                "unit": "drop",
                "perKg": false,
                "calculable": false,
                "route": "Ophthalmic",
                "label": "Infant/child/adolescent mydriasis — eye drops (product directions)",
                "notes": "Mydriasis \u2014 eye drops. Non-calculable in this app \u2014 use the stated band/table or specialist guidance; do not treat as a fixed dose for every child. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "doseBasis": "non-calculable"
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "a burning sensation",
            "behavioral disturbance",
            "tachycardia",
            "loss of visual accommodation"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.942 (Cyclopentolate monograph)"
    },
    {
        "id": "f-cyclopentolate-with-phenylephrine-syrup",
        "name": "Cyclopentolate with Phenylephrine",
        "drugClass": "Cyclomydril Anticholinergic/sympathomimetic, mydriatic agent",
        "category": "topical",
        "indications": ["Mydriasis for eye examination (combination drops)"],
        "contraindications": [],
        "dosing": [
            {
                "unit": "drop",
                "perKg": false,
                "calculable": false,
                "doseBasis": "non-calculable",
                "route": "Ophthalmic",
                "label": "Eye drops \u2014 1 drop per product directions",
                "notes": "Cyclopentolate/phenylephrine is an ophthalmic preparation: instil 1 drop per product directions. Not a weight-based mg dose. Confirm indication, age/weight band and organ function in the current formulary before prescribing."
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.942 (Cyclopentolate with Phenylephrine monograph)"
    },
    {
        "id": "f-cyclosporine-cyclosporine-microemulsion-cyclosporine-modified-syrup",
        "name": "Cyclosporine, Cyclosporine Microemulsion, Cyclosporine Modified",
        "drugClass": "Immunosuppressant",
        "category": "syrup",
        "indications": ["Solid-organ transplant rejection prophylaxis", "Autoimmune disease (monograph uses)", "Dry-eye disease (ophthalmic emulsion row)"],
        "contraindications": [],
        "dosing": [
            {
                "value": 15, "unit": "mg/kg/dose", "perKg": true, "route": "Oral",
                "frequency": "Single dose 4-12 hours pre-transplant",
                "label": "Solid-organ transplant rejection prophylaxis — child/adolescent 12 mo and over, single dose pre-transplant, oral (HL; specialist; HL states no mg maximum — no structured cap)",
                "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true,
                "maxDailyDosePerKg_num": 15, "doseBasis": "per-dose",
                "notes": "HL p.942: oral 15 mg/kg as a SINGLE dose 4-12 hr pre-transplantation; then the same daily dose divided Q12-24 hr for 1-2 wk post-transplant, then reduce by 5% per week to 3-10 mg/kg/day divided Q12-24 hr (maintenance row below). This 15 mg/kg is NOT an ongoing daily total. Exact dosing varies by transplant type; level-guided; formulations are not interchangeable without monitoring (Harriet Lane 24e p.942)."
            },
            {
                "min": 3, "max": 10, "unit": "mg/kg/day", "perKg": true, "route": "Oral",
                "frequency": "Every 12-24 hours",
                "label": "Solid-organ transplant rejection prophylaxis — child/adolescent 12 mo and over, maintenance daily total after taper (HL; specialist, level-guided; HL states no mg maximum — no structured cap)",
                "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true,
                "maxDailyDosePerKg_num": 10, "doseBasis": "per-day",
                "notes": "HL p.942 maintenance after taper: 3-10 mg/kg/day PO divided Q12-24 hr (daily total, not a single dose), reached by reducing the initial 15 mg/kg/day by 5% per week after the first 1-2 wk. Level-guided; exact dosing varies by transplant type (Harriet Lane 24e p.942)."
            },
            {
                "min": 5, "max": 6, "unit": "mg/kg/dose", "perKg": true, "route": "IV",
                "frequency": "Single dose over 2-6 hours, 4-12 hours pre-transplant",
                "label": "Solid-organ transplant rejection prophylaxis — child/adolescent 12 mo and over, single dose pre-transplant, IV (HL; specialist; HL states no mg maximum — no structured cap)",
                "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true,
                "maxDailyDosePerKg_num": 6, "doseBasis": "per-dose",
                "notes": "HL p.942: IV 5-6 mg/kg as a SINGLE dose over 2-6 hr, 4-12 hr pre-transplantation; then the same daily dose post-transplantation until the patient can tolerate the oral form. Not divided Q12 hr. Level-guided (Harriet Lane 24e p.942)."
            },
            {
                "unit": "application",
                "perKg": false,
                "route": "Ophthalmic",
                "notes": "application Ophthalmic. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "doseBasis": "non-calculable",
                "calculable": false, "label": "Non-calculable — see notes"
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Check: trough value (right before a dose at steady state)"
        ],
        "adverseReactions": [
            "nephrotoxicity",
            "hepatotoxicity",
            "hypomagnesemia",
            "hyperkalemia",
            "hyperuricemia",
            "hypertension",
            "hirsutism",
            "acne"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.942 (Cyclosporine, cyclosporine microemulsion, monograph)"
    },
    {
        "id": "f-cyproheptadine-syrup",
        "name": "Cyproheptadine",
        "drugClass": "Antihistamine",
        "category": "syrup",
        "indications": [
            "Antihistaminic uses"
        ],
        "contraindications": [
            "GI/GU obstruction; glaucoma; neonates; patients currently on MAO inhibitors; patients suffering from asthma"
        ],
        "dosing": [
 {
  "value": 0.25,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 8-12 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 2-6 yr, antihistaminic divided Q8-12 hr (HL; max 12 mg/day; NOT a single dose)",
  "notes": "HL antihistaminic child 0.25 mg/kg/day divided Q8-12 hr; age maximum 2-6 yr 12 mg/day (fixed alternative 2 mg PO Q8-12 hr) (p.944). Daily total, not a single dose.",
  "minAgeMonths": 24,
  "maxAgeMonths": 84,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 12,
  "maxDose": "12 mg/day"
 },
 {
  "value": 0.25,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 8-12 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 7-14 yr, antihistaminic divided Q8-12 hr (HL; max 16 mg/day; NOT a single dose)",
  "notes": "HL antihistaminic child 0.25 mg/kg/day divided Q8-12 hr; age maximum 7-14 yr 16 mg/day (fixed alternative 4 mg PO Q8-12 hr) (p.944). Daily total, not a single dose.",
  "minAgeMonths": 84,
  "maxAgeMonths": 180,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 16,
  "maxDose": "16 mg/day"
 },
 {
  "min": 12,
  "max": 16,
  "unit": "mg/day",
  "perKg": false,
  "route": "Oral",
  "frequency": "Every 8 hours",
  "doseBasis": "per-day",
  "label": "Age 15 yr and over, antihistaminic usual daily total divided Q8 hr (HL; max 0.5 mg/kg/day structured as per-kg daily cap — fixed 12-16 mg/day is capped under 32 kg)",
  "minAgeMonths": 180,
  "maxDailyDosePerKg_num": 0.5,
  "notes": "HL antihistaminic 15 yr and over: 4 mg PO Q8 hr, usual range 12-16 mg/day, maximum 0.5 mg/kg/day, structured as the per-kg daily cap so the fixed 12-16 mg/day range is capped under 32 kg (p.944). Daily total divided Q8 hr, not a single dose."
 },
 {
  "value": 0.25,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 2-6 yr, appetite stimulation divided Q12 hr (HL; max 12 mg/day; NOT a single dose)",
  "notes": "HL appetite stimulation 2 yr and over: 0.25 mg/kg/day divided Q12 hr up to age maximum 2-6 yr 12 mg/day (p.944). Daily total, not a single dose.",
  "minAgeMonths": 24,
  "maxAgeMonths": 84,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 12,
  "maxDose": "12 mg/day"
 },
 {
  "value": 0.25,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 7-14 yr, appetite stimulation divided Q12 hr (HL; max 16 mg/day; NOT a single dose)",
  "notes": "HL appetite stimulation 0.25 mg/kg/day divided Q12 hr up to age maximum 7-14 yr 16 mg/day (p.944). Daily total, not a single dose.",
  "minAgeMonths": 84,
  "maxAgeMonths": 180,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 16,
  "maxDose": "16 mg/day"
 },
 {
  "value": 0.25,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — age 15 yr and over, appetite stimulation divided Q12 hr (HL; max 32 mg/day; NOT a single dose)",
  "notes": "HL appetite stimulation 0.25 mg/kg/day divided Q12 hr up to age maximum 15 yr and over 32 mg/day (p.944). Migraine prophylaxis is 0.25-0.4 mg/kg/day divided BID-TID, max 12 mg/day (3-6 yr), 16 mg/day (7-17 yr). Daily total, not a single dose.",
  "minAgeMonths": 180,
  "maxDailyDose_num": 32,
  "maxDose": "32 mg/day"
 }
],
        "formulations": [
            "Tabs: 4 mg"
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.944 (Cyproheptadine monograph)"
    },
    {
        "id": "f-dabigatran-etexilate-mesylate-tablet",
        "name": "Dabigatran Etexilate Mesylate",
        "drugClass": "Anticoagulant, direct thrombin inhibitor",
        "category": "tablet",
        "indications": ["Venous thromboembolism treatment/prophylaxis (direct thrombin inhibitor, weight-banded)"],
        "contraindications": [
            "Mechanical prosthetic heart valves, active bleeding",
            "Prior serious hypersensitivity reactions to dabigatran",
            "Any of its excipients"
        ],
        "dosing": [
            {
                "unit": "mg",
                "perKg": false,
                "calculable": false,
                "route": "Oral",
                "label": "Weight-band table dosing \u2014 not calculable from a single row",
                "notes": "Weight-band table dosing \u2014 not calculable from a single row. Non-calculable in this app \u2014 use the stated band/table or specialist guidance; do not treat as a fixed dose for every child. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "doseBasis": "non-calculable"
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "Esophagitis, gastritis, indigestion, gi hemorrhage",
            "Hemorrhage"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.945 (Dabigatran Etexilate Mesylate monograph)"
    },
    {
        "id": "f-dapsone-syrup",
        "name": "Dapsone",
        "drugClass": "Antibiotic, sulfone derivative",
        "category": "syrup",
        "indications": ["Leprosy (combination regimens)", "Pneumocystis pneumonia treatment/prophylaxis", "Toxoplasma prophylaxis (with pyrimethamine)"],
        "contraindications": [],
        "dosing": [
            {
                "value": 2, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Once daily",
                "label": "PER DAY — child 1 mo and over, PCP treatment/prophylaxis, once daily (HL; max 100 mg/day)",
                "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true,
                "maxDailyDose_num": 100, "maxDose": "100 mg/day", "doseBasis": "per-day",
                "notes": "HL p.947: PCP treatment 2 mg/kg/day PO once daily (max 100 mg/day) with trimethoprim x21 days; PCP prophylaxis child 1 mo and over 2 mg/kg/day once daily (max 100 mg/day), alternative 4 mg/kg/dose PO Q7 days (max 200 mg/dose). The 25 mg/day cap is toxoplasma prophylaxis, NOT PCP (Harriet Lane 24e p.947)."
            },
            {
                "value": 2, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Once daily",
                "label": "PER DAY — child 1 mo and over, toxoplasma prophylaxis with pyrimethamine, once daily (HL; max 25 mg/day)",
                "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true,
                "maxDailyDose_num": 25, "maxDose": "25 mg/day", "doseBasis": "per-day",
                "notes": "HL p.947: toxoplasma prophylaxis child 1 mo and over 2 mg/kg/day PO once daily (max 25 mg/day) with pyrimethamine 1 mg/kg/day (max 25 mg/dose) once daily and leucovorin 5 mg PO Q3 days (Harriet Lane 24e p.947)."
            },
            {
                "min": 1, "max": 2, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Once daily",
                "label": "PER DAY — child 12 mo and over, leprosy, once daily (HL; max 100 mg/day)",
                "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true,
                "maxDailyDose_num": 100, "maxDose": "100 mg/day", "doseBasis": "per-day",
                "notes": "HL p.947: leprosy child 1-2 mg/kg/day PO once daily (max 100 mg/day), in combination regimens per National Hansen's Disease Program recommendations (Harriet Lane 24e p.947)."
            }

        ],
        "formulations": [
            "Tabs: 25, 100 mg"
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.947 (Dapsone monograph)"
    },
    {
        "id": "f-darbepoetin-alfa-ivInfusion",
        "name": "Darbepoetin Alfa",
        "drugClass": "Aranesp Erythropoiesis-stimulating protein",
        "category": "ivInfusion",
        "indications": ["Anaemia of chronic kidney disease / chemotherapy (erythropoiesis-stimulating)"],
        "contraindications": [
            "uncontrolled hypertension patients hypersensitive albumin/ polysorbate 80 epoetin alfa"
        ],
        "dosing": [
            {
                "value": 0.45,
                "unit": "mcg/kg/dose",
                "perKg": true,
                "route": "SC/IV",
                "notes": "Start 0.45 mcg/kg/dose IV/SC once weekly (Harriet Lane 24e p.948).",
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child/adolescent anaemia starting dose, once weekly (HL; HL states no maximum for this band)",
                "minAgeMonths": 1,
                "frequency": "Once weekly"
            },
            {
                "value": 2.25,
                "unit": "mcg/kg/dose",
                "perKg": true,
                "route": "SC/IV",
                "notes": "Start 2.25 mcg/kg/dose SC once weekly, adjust per HL table (p.948).",
                "doseBasis": "per-dose",
                "label": "PER DOSE — child chemotherapy-associated anaemia starting dose, once weekly (HL limited data; HL states no maximum for this band) (age: at least 1 yr)",
                "minAgeMonths": 12,
                "frequency": "Once weekly"
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Check: BP; hemoglobin; reticulocyte count; serum chemistries"
        ],
        "adverseReactions": [
            "edema",
            "fatigue",
            "GI disturbances",
            "headache",
            "blood pressure changes",
            "fever",
            "cardiac arrhythmia/arrest",
            "infections"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.948 (Darbepoetin Alfa monograph)"
    },
    {
        "id": "f-deferoxamine-mesylate-ivInfusion",
        "name": "Deferoxamine Mesylate",
        "drugClass": "Chelating agent",
        "category": "ivInfusion",
        "indications": ["Acute iron poisoning", "Chronic iron overload chelation"],
        "contraindications": [
            "Severe renal disease or anuria"
        ],
        "dosing": [
            {
                "value": 15,
                "unit": "mg/kg/hr",
                "perKg": true,
                "route": "IV",
                "notes": "15 mg/kg/hr IV for acute poisoning; max IV/IM dose 6 g/day (Harriet Lane 24e p.951). Toxicology guidance required.",
                "doseBasis": "per-hour",
                "frequency": "Continuous IV infusion",
  "label": "INFUSION — child acute iron poisoning IV rate (HL; max 6 g/day) (age: at least 1 yr)",
                "maxDailyDose_num": 6000,
                "maxDose": "6000 mg/day",
                "minAgeMonths": 12
            },
            {
                "value": 50,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "IM",
                "frequency": "Every 6 hours",
                "notes": "50 mg/kg/dose IM Q6 hr; max IV/IM dose 6 g/day (Harriet Lane 24e p.951).",
                "doseBasis": "per-dose",
                "label": "PER DOSE — child acute iron poisoning IM (HL; daily maximum in notes) (age: at least 1 yr)",
                "minAgeMonths": 12,
                "maxDailyDose_num": 6000
            },
            {
                "min": 20,
                "max": 40,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "IV",
                "frequency": "Once daily",
                "notes": "20-40 mg/kg/dose IV over 8-12 hr once daily 5-7 days/week; usual max 40 mg/kg/day child, 60 adolescent (Harriet Lane 24e p.951).",
                "doseBasis": "per-dose",
                "maxDailyDosePerKg_num": 40, "maxDose": "40 mg/kg/day", "label": "PER DOSE — child/adolescent chronic iron overload, IV over 8-12 hr once daily (HL) (age: at least 12 mo)",
                "minAgeMonths": 12
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "flushing",
            "erythema",
            "urticaria",
            "hypotension",
            "tachycardia",
            "diarrhea",
            "leg cramps",
            "fever"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.951 (Deferoxamine Mesylate monograph)"
    },
    {
        "id": "f-desmopressin-acetate-tablet",
        "name": "Desmopressin Acetate",
        "drugClass": "hemostatic agent",
        "category": "tablet",
        "indications": ["Diabetes insipidus", "Nocturnal enuresis", "Bleeding disorders — von Willebrand disease / haemophilia A (haemostatic use)"],
        "contraindications": [],
        "dosing": [
            {
                "min": 0.1,
                "max": 0.8,
                "unit": "mg/day",
                "perKg": false,
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "Daily total — NOT a single dose. 0.1–0.8 mg/day Oral, Twice daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Diabetes insipidus/enuresis — titrate by indication and age (see notes)",
                "calculable": false
            },
            {
                "min": 0.1,
                "max": 1.2,
                "unit": "mg/day",
                "perKg": false,
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Daily total — NOT a single dose. 0.1–1.2 mg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Diabetes insipidus/enuresis — titrate by indication and age (see notes)",
                "calculable": false
            },
            {"min": 0.1, "max": 1, "unit": "mcg/day", "perKg": false, "route": "IV/SC", "frequency": "Divided once daily-BID (daily total)", "doseBasis": "per-day", "label": "DAILY TOTAL — neonate/infant/child under 12 yr, diabetes insipidus IV/SC divided once daily-BID (HL limited data; NOT a single dose)", "notes": "HL diabetes insipidus IV/SC (limited data): child under 12 yr 0.1-1 mcg/day divided once daily-BID; start low and titrate to urine output/osmolality (p.952). HL states no 3 mo lower bound for this indication — the 3 mo floor belongs to the haemophilia row below. Hyponatraemia risk; fluid restriction.", "maxAgeMonths": 144, "maxAgeExclusive": true},{"min": 2, "max": 4, "unit": "mcg/day", "perKg": false, "route": "IV/SC", "frequency": "Divided BID (daily total)", "doseBasis": "per-day", "label": "DAILY TOTAL — adolescent 12 yr and over/adult, diabetes insipidus IV/SC divided BID (HL; NOT a single dose)", "notes": "HL diabetes insipidus IV/SC: 12 yr and over and adult 2-4 mcg/day divided BID (p.952). Hyponatraemia risk; fluid restriction.", "minAgeMonths": 144},{"value": 0.3, "unit": "mcg/kg/dose", "perKg": true, "route": "IV", "frequency": "Single dose; repeat per haematology advice (response falls with repeat doses)", "doseBasis": "per-dose", "label": "PER DOSE — child/adolescent 3 mo and over, haemophilia A/von Willebrand IV (HL; max 20 mcg/dose)", "notes": "HL haemophilia A/von Willebrand disease, child 3 mo and over and adolescent: 0.3 mcg/kg/dose IV (max 20 mcg/dose) diluted in NS, infused over 15-30 min (p.952). Response decreases with repeated doses; not for type 2B vWD. Hyponatraemia risk.", "minAgeMonths": 3, "maxSingleDose_num": 20, "maxDose": "20 mcg/dose"}
        ],
        "formulations": [
            
        ],
        "metabolism": "",
        "excretion": "Mainly cleared in urine. Kidney impairment prolongs half-life; some sources avoid if GFR <50 mL/min.",
        "monitoring": [],
        "adverseReactions": [
            "headache",
            "nausea",
            "seizures",
            "blood pressure changes",
            "hyponatremia",
            "nasal congestion",
            "abdominal cramps",
            "hypertension"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.952 (Desmopressin Acetate monograph)"
    },
    {
        "id": "f-dextroamphetamine-amphetamine-syrup",
        "name": "Dextroamphetamine / Amphetamine",
        "drugClass": "generics",
        "category": "ivInfusion",
        "indications": ["Attention-deficit/hyperactivity disorder"],
        "contraindications": [],
        "dosing": [
            {
                "value": 10,
                "unit": "mg/day",
                "perKg": false,
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Daily total — NOT a single dose. 10 mg/day IV, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "ADHD daily total — titrate by age/response; oral only (see notes)",
                "calculable": false
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.957 (Dextroamphetamine ± amphetamine monograph)"
    },
    {
        "id": "f-diazoxide-syrup",
        "name": "Diazoxide",
        "drugClass": "Antihypoglycemic agent",
        "category": "syrup",
        "indications": ["Hyperinsulinemic hypoglycaemia"],
        "contraindications": [],
        "dosing": [
            {
                "min": 3,
                "max": 15,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Every 8-12 hours",
                "notes": "Daily total — NOT a single dose. 3–15 mg/kg/day Oral, Every 8-12 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL newborn/infant usual 5-15 and child/adolescent usual 3-15 mg/kg/day, start 5; neonatal/infant hypoglycaemia use is specialist (p.961).",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child/adolescent 12 mo and over, usual range divided Q8-12 hr (HL child/adolescent band; HL states no mg maximum — no structured cap; newborn/infant usual 5-15 specialist, excluded here; NOT a single dose)",
                "minAgeMonths": 12
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Monitor BP closely for hypotension"
        ],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.961 (Diazoxide monograph)"
    },
    {
        "id": "f-diltiazem-tablet",
        "name": "Diltiazem",
        "drugClass": "Calcium channel blocker, antihypertensive",
        "category": "tablet",
        "indications": [
            "Hypertension"
        ],
        "contraindications": [
            "Acute myocardial infarction (mi) pulmonary congestion; second- third-degree heart block",
            "Sick sinus syndrome"
        ],
        "dosing": [
            {
                "value": 2,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Three to four times daily (TID-QID)",
                "notes": "Daily total — NOT a single dose, divide TID-QID. HL child hypertension immediate-release 1.5-2 mg/kg/day PO divided TID-QID; max 3.5 mg/kg/day structured here (alternative max 6 mg/kg/day up to 360 mg/day in HL, specialist only, not calculated) (Harriet Lane 24e p.964).",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 12 mo and over, immediate-release hypertension divided TID-QID (HL 'child'; max 3.5 mg/kg/day; NOT a single dose)",
                "min": 1.5,
                "max": 2,
                "minAgeMonths": 12,
                "maxDailyDosePerKg_num": 3.5
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Check: heart rate with combined clonidine use (sinus bradycardia has been reported)"
        ],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.964 (Diltiazem monograph)"
    },
    {
        "id": "f-dimenhydrinate-syrup",
        "name": "Dimenhydrinate",
        "drugClass": "Antiemetic, antihistamine",
        "category": "ivInfusion",
        "indications": ["Motion sickness / nausea and vomiting (antiemetic-antihistamine)"],
        "contraindications": [],
        "dosing": [
            {
                "min": 1,
                "max": 1.5,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "PO/IM/IV",
                "frequency": "Every 6 hours PRN",
                "notes": "1-1.5 mg/kg/dose PO/IM/IV every 6 hr at 2 to under 6 yr, maximum 25 mg/dose and 75 mg/day by mouth. Not recommended under 2 yr. Age 12 yr and over use the fixed-dose row.",
                "doseBasis": "per-dose",
                "label": "Child 2 to under 6 yr — per dose, not the daily total (HL; max 25 mg/dose, PO max 75 mg/day applied as row ceiling)",
                "minAgeMonths": 24,
                "maxAgeMonths": 72,
                "maxAgeExclusive": true,
                "maxSingleDose_num": 25,
                "maxDose": "25 mg/dose",
                "maxDailyDose_num": 75
            },
            {
                "min": 1,
                "max": 1.5,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "PO/IM/IV",
                "frequency": "Every 6 hours PRN",
                "notes": "1-1.5 mg/kg/dose PO/IM/IV every 6 hr at 6 to under 12 yr, maximum 25 mg/dose and 150 mg/day by mouth. Not recommended under 2 yr. Age 12 yr and over use the fixed-dose row.",
                "doseBasis": "per-dose",
                "label": "Child 6 to under 12 yr — per dose, not the daily total (max 25 mg/dose, 150 mg/day PO)",
                "minAgeMonths": 72,
                "maxAgeMonths": 144,
                "maxAgeExclusive": true,
                "maxSingleDose_num": 25,
                "maxDose": "25 mg/dose",
                "maxDailyDose_num": 150
            },
            {
                "min": 50,
                "max": 100,
                "unit": "mg/dose",
                "perKg": false,
                "route": "PO/IM/IV",
                "frequency": "Every 4-6 hours PRN",
                "notes": "50-100 mg/dose PO/IM/IV every 4-6 hours at 12 yr and over; maximum oral (PO) dose 400 mg/day — HL states no IM/IV maximum at 12 yr and over (child IM max 300 mg/day); the structured 400 mg/day cap is the PO ceiling applied conservatively. PRN dosing (Harriet Lane 24e p.965). Confirm indication and organ function in the current formulary before prescribing.",
                "doseBasis": "fixed",
                "label": "Age 12 yr and over/adult, PO/IM/IV PRN (400 mg/day structured cap is the HL PO maximum, applied conservatively to all routes; child IM max 300 mg/day)",
                "minAgeMonths": 144,
                "maxDailyDose_num": 400
            },
            {
                "value": 400,
                "unit": "mg/day",
                "perKg": false,
                "route": "Oral",
                "notes": "Maximum oral dose at 12 yr and over is 400 mg/day PO (2-5 yr: 75 mg/day; 6-12 yr: 150 mg/day; child maximum IM dose 300 mg/day). This 400 mg figure is a daily ceiling, NOT a single dose and NOT an IM dose. Confirm indication and organ function in the current formulary before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Maximum PO DAILY TOTAL — age 12 yr and over (a ceiling, not a dose)",
                "calculable": false,
                "minAgeMonths": 144
            }
        ],
        "formulations": [
            
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.965 (Dimenhydrinate monograph)"
    },
    {
        "id": "f-diphenhydramine-syrup",
        "name": "Diphenhydramine",
        "drugClass": "Antihistamine",
        "category": "syrup",
        "indications": ["Severe allergy / dystonia (rows in this entry)", "Sleep aid (older-child row)", "Allergic conditions (antihistamine)"],
        "contraindications": [],
        "dosing": [
            {
                "min": 1,
                "max": 2,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "Oral/IM/IV",
                "frequency": "Every 6 hours PRN",
                "notes": "1-2 mg/kg/dose PO/IM/IV every 6 hr, maximum 50 mg/dose and 300 mg/day. The 12 yr and over sleep-aid dose and the adult allergy dose are the separate rows below.",
                "doseBasis": "per-dose",
                "label": "Child over 1 mo — severe allergy/dystonia (max 50 mg/dose; do not use in neonates)", "minAgeMonths": 1, "minAgeExclusive": true, "maxSingleDose_num": 50, "maxDailyDose_num": 300, "maxDose": "50 mg/dose"
            },
            {"min": 25, "max": 50, "unit": "mg/dose", "perKg": false, "route": "Oral/IM/IV", "frequency": "Single dose 30 min before bedtime (sleep aid only — not a scheduled dose)", "doseBasis": "fixed", "label": "Sleep aid — age 12 yr and over, single dose at bedtime (HL)", "notes": "HL sleep aid (PO/IM/IV): age 12 yr and over 25-50 mg given 30 min before bedtime (p.965). This is a single bedtime dose, NOT a scheduled allergy dose — severe allergy/dystonia dosing is the weight-based child row above (max 50 mg/dose, 300 mg/day) and the adult row below (Q4-8 hr, max 400 mg/day).", "minAgeMonths": 144, "maxSingleDose_num": 50, "maxDailyDose_num": 50, "maxDose": "50 mg/dose"},
{"min": 25, "max": 50, "unit": "mg/dose", "perKg": false, "route": "Oral/IM/IV", "frequency": "Every 4-8 hours PRN (severe allergy/dystonia)", "doseBasis": "fixed", "label": "Severe allergy/dystonia — adult, every 4-8 hours (HL adult; max 400 mg/day; child use weight-based row)", "notes": "HL adult severe allergic reaction (anaphylaxis) and dystonic reactions: 25-50 mg/dose PO/IM/IV Q4-8 hr, maximum 400 mg/24 hr (p.965). Children use the weight-based row above (1-2 mg/kg/dose Q6 hr, max 50 mg/dose and 300 mg/day); the 25-50 mg bedtime sleep-aid dose is the separate row above.", "minAgeMonths": 216, "maxSingleDose_num": 50, "maxDailyDose_num": 400, "maxDose": "400 mg/day"}
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "paradoxical excitement in children"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.965 (Diphenhydramine monograph)"
    },
    {
        "id": "f-docusate-syrup",
        "name": "Docusate",
        "drugClass": "Stool softener, laxative",
        "category": "syrup",
        "indications": ["Constipation — stool softener"],
        "contraindications": [],
        "dosing": [
                {
                    "route": "Oral",
                    "unit": "mg/day",
                    "perKg": false,
                    "doseBasis": "per-day",
                    "min": 10,
                    "max": 40,
                    "frequency": "Once daily to four times daily (daily total divided)",
                    "label": "Age 6 mo to under 3 yr, oral daily total divided once daily-QID (HL under-3 band)", "maxDailyDose_num": 40, "maxDose": "40 mg/day",
                    "notes": "HL oral docusate daily totals divided once daily-QID: under 3 yr 10-40 mg/day; 3-6 yr 20-60 mg/day; 6-12 yr 40-150 mg/day; over 12 yr and adult 50-400 mg/day (docusate calcium 240 mg once daily is a different salt/regimen). Take with liquids; effect after 1-3 days (Harriet Lane 24e p.967).",
                    "minAgeMonths": 6,
                    "maxAgeMonths": 36,
                    "maxAgeExclusive": true
                },
                {
                    "route": "Oral",
                    "unit": "mg/day",
                    "perKg": false,
                    "doseBasis": "per-day",
                    "min": 20,
                    "max": 60,
                    "frequency": "Once daily to four times daily (daily total divided)",
                    "label": "Age 3 to under 6 yr, oral daily total divided once daily-QID (HL)", "maxDailyDose_num": 60, "maxDose": "60 mg/day",
                    "notes": "HL oral docusate daily totals divided once daily-QID: under 3 yr 10-40 mg/day; 3-6 yr 20-60 mg/day; 6-12 yr 40-150 mg/day; over 12 yr and adult 50-400 mg/day (docusate calcium 240 mg once daily is a different salt/regimen). Take with liquids; effect after 1-3 days (Harriet Lane 24e p.967).",
                    "minAgeMonths": 36,
                    "maxAgeMonths": 72,
                    "maxAgeExclusive": true
                },
                {
                    "route": "Oral",
                    "unit": "mg/day",
                    "perKg": false,
                    "doseBasis": "per-day",
                    "min": 40,
                    "max": 150,
                    "frequency": "Once daily to four times daily (daily total divided)",
                    "label": "Age 6-12 yr, oral daily total divided once daily-QID (HL)", "maxDailyDose_num": 150, "maxDose": "150 mg/day",
                    "notes": "HL oral docusate daily totals divided once daily-QID: under 3 yr 10-40 mg/day; 3-6 yr 20-60 mg/day; 6-12 yr 40-150 mg/day; over 12 yr and adult 50-400 mg/day (docusate calcium 240 mg once daily is a different salt/regimen). Take with liquids; effect after 1-3 days (Harriet Lane 24e p.967).",
                    "minAgeMonths": 72,
                    "maxAgeMonths": 156,
                    "maxAgeExclusive": true
                },
                {
                    "route": "Oral",
                    "unit": "mg/day",
                    "perKg": false,
                    "doseBasis": "per-day",
                    "min": 50,
                    "max": 400,
                    "frequency": "Once daily to four times daily (daily total divided)",
                    "label": "Age over 12 yr and adult, oral daily total divided once daily-QID (HL)", "maxDailyDose_num": 400, "maxDose": "400 mg/day",
                    "notes": "HL oral docusate daily totals divided once daily-QID: under 3 yr 10-40 mg/day; 3-6 yr 20-60 mg/day; 6-12 yr 40-150 mg/day; over 12 yr and adult 50-400 mg/day (docusate calcium 240 mg once daily is a different salt/regimen). Take with liquids; effect after 1-3 days (Harriet Lane 24e p.967).",
                    "minAgeMonths": 156
                }
            ],
        "formulations": [
            "Tabs: 50 mg"
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.967 (Docusate monograph)"
    },
    {
        "id": "f-dornase-alfa-dnase-tablet",
        "name": "Dornase Alfa/dnase",
        "drugClass": "Pulmozyme Inhaled mucolytic",
        "category": "nebulizer",
        "indications": [
            "Cystic fibrosis"
        ],
        "contraindications": [
            "patients with hypersensitivity to epoetin alfa"
        ],
        "dosing": [
            {
                "value": 2.5,
                "unit": "mg",
                "perKg": false,
                "route": "Nebulized",
                "frequency": "Once daily",
                "notes": "HL cystic fibrosis: child 3 mo to under 5 yr (limited data) 2.5 mg nebulized once daily; child 5 yr and over/adult 2.5 mg once daily, some may benefit from BID (Harriet Lane 24e p.969).",
                "doseBasis": "fixed",
                "maxSingleDose_num": 2.5, "maxDose": "2.5 mg/dose", "label": "Cystic fibrosis nebulized — age 3 mo and over (3 mo to under 5 yr limited data; 5 yr and over standard, some may benefit BID)", "minAgeMonths": 3
            }
        ],
        "formulations": [
            
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.969 (Dornase Alfa/dnase monograph)"
    },
    {
        "id": "f-doxycycline-syrup",
        "name": "Doxycycline",
        "drugClass": "Antibiotic, tetracycline derivative",
        "category": "syrup",
        "indications": ["Bacterial infections (susceptible organisms)", "Acne / periodontitis and other monograph uses (age restrictions in notes)"],
        "contraindications": [
            "PO once daily Periodontitis"
        ],
        "dosing": [
            {
                "value": 2.2,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "PO/IV",
                "frequency": "Twice daily",
                "maxDose": "200 mg/day",
                "notes": "45 kg and under: 2.2 mg/kg/dose PO/IV BID, max 200 mg/day; over 45 kg: 100 mg/dose BID (Harriet Lane 24e p.969). Age/indication restrictions in monograph. HL tooth-enamel risk under 8 yr with indication exceptions in monograph; neonatal use not in this row (p.969).",
                "maxDailyDose_num": 200,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child 1 mo and over and 45 kg and under, BID (HL weight band; under-8-yr restrictions in notes)",
                "maxWeightKg": 45,
                "minAgeMonths": 1
            },
            {
                "value": 100,
                "unit": "mg/dose",
                "perKg": false,
                "route": "IV",
                "frequency": "Twice daily",
                "notes": "100 mg/dose IV, Twice daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "doseBasis": "fixed",
                "label": "Over 8 yr AND over 45 kg (younger/lighter: weight-based row) — HL max 200 mg/day structured","maxDailyDose_num":200,"maxDose":"200 mg/day",
                "minAgeMonths": 96,
                "minAgeExclusive": true,
                "minWeightKg": 45,
                "minWeightExclusive": true
            },
            {"unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Once daily (malaria prophylaxis only)", "label": "Child 8 yr and over — malaria prophylaxis only once-daily regimen, not calculated as a general dose (see notes)", "calculable": false, "doseBasis": "non-calculable", "notes": "Harriet Lane 24e p.969-970: general doxycycline at 45 kg and under is 2.2 mg/kg/dose PO/IV BID (max 200 mg/day) — use the BID row for infections. The once-daily regimen is malaria prophylaxis only: 8 yr and over 2.2 mg/kg/day PO once daily, max 100 mg/day, maximum duration 4 months, started 1-2 days before exposure and kept up for 4 weeks after leaving the endemic area. It is not an acne or general treatment dose."}
        ],
        "formulations": [
            "Caps: 50, 75, 100, 150 mg"
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "GI symptoms",
            "photosensitivity",
            "hemolytic anemia",
            "rash",
            "hypersensitivity reactions"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.969 (Doxycycline monograph)"
    },
    {
        "id": "f-dronabinol-syrup",
        "name": "Dronabinol",
        "drugClass": "generics",
        "category": "syrup",
        "indications": [
            "Antiemetic",
            "Appetite stimulant"
        ],
        "contraindications": [
            "Patients with history of substance abuse",
            "Mental illness",
            "Allergy to sesame oil (capsules only)"
        ],
        "dosing": [
            {
                "value": 5,
                "unit": "mg",
                "perKg": false,
                "route": "Oral",
                "frequency": "Every 2-4 hours",
                "notes": "5 mg Oral, Every 2-4 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Antiemetic — BSA-based (5 mg/m2), not a fixed dose", "calculable": false
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "At higher dosages)"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.970 (Dronabinol monograph)"
    },
    {
        "id": "f-droperidol-ivInfusion",
        "name": "Droperidol",
        "drugClass": "Sedative, antiemetic",
        "category": "ivInfusion",
        "indications": ["Nausea/vomiting (antiemetic)", "Sedation (row in this entry)"],
        "contraindications": [],
        "dosing": [
{"route": "IM/IV over 2-5 min", "frequency": "Every 6 hours PRN (antiemetic); sedation repeat in 15-30 min if necessary", "unit": "mg/kg/dose", "perKg": true, "min": 0.01, "max": 0.015, "doseBasis": "per-dose", "label": "PER DOSE — child 2-12 yr antiemetic/sedation IM/IV (HL; max 1.25 mg/dose)", "minAgeMonths": 24, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxSingleDose_num": 1.25, "maxDose": "1.25 mg/dose", "notes": "HL child 2-12 yr: 0.01-0.015 mg/kg/dose (max 1.25 mg/dose) IM or IV over 2-5 min; antiemetic interval Q6 hr PRN, sedation repeat in 15-30 min if necessary. Doses over 0.05 mg/kg/dose are excessive and no longer recommended. QT prolongation risk (Harriet Lane 24e p.971)."}
],
        "metabolism": "Kidney or liver impairment: caution. Liver metabolises most of it; 75% of metabolites leave in urine.",
        "excretion": "Kidney or liver impairment: caution. Liver metabolises most of it; 75% of metabolites leave in urine.",
        "monitoring": [],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.971 (Droperidol monograph)"
    },
    {
        "id": "f-elexacaftor-tezacaftor-ivacaftor-tablet",
        "name": "Elexacaftor/tezacaftor/ivacaftor",
        "drugClass": "transmembrane conductance regulator corrector and potentiator",
        "category": "tablet",
        "indications": ["Cystic fibrosis (CFTR modulator combination)"],
        "contraindications": [],
        "dosing": [
            {
                "value": 80,
                "unit": "mg",
                "perKg": false,
                "route": "Oral",
                "notes": "80 mg Oral. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "CFTR modulator component — age/weight-banded combination, see monograph", "calculable": false
            },
            {
                "value": 50,
                "unit": "mg",
                "perKg": false,
                "route": "Oral",
                "notes": "50 mg Oral. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "CFTR modulator component — age/weight-banded combination, see monograph", "calculable": false
            },
            {
                "value": 100,
                "unit": "mg",
                "perKg": false,
                "route": "Oral",
                "notes": "100 mg Oral. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "CFTR modulator component — age/weight-banded combination, see monograph", "calculable": false
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Liver function tests Should not used Evening dose Use regular dose All ages: No evening dose Should not used Use not recommended unless benefit exceeds risk"
        ],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.972 (Elexacaftor/tezacaftor/ivacaftor monograph)"
    },
    {
        "id": "f-enalapril-maleate-po-enalaprilat-iv-syrup",
        "name": "Enalapril Maleate (po), Enalaprilat (iv)",
        "drugClass": "Angiotensin-converting enzyme inhibitor, antihypertensive",
        "category": "syrup",
        "indications": ["Hypertension", "Heart failure / proteinuria (ACE-inhibitor monograph uses)"],
        "contraindications": [],
        "dosing": [
            {
                "value": 0.08,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Daily total — NOT a single dose. 0.08 mg/kg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL infant/child start 0.08 mg/kg/day up to 5 mg/day; max evaluated 0.58 mg/kg/day up to 40 mg/day (p.975).",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — infant/child 1 mo and over, oral starting dose once daily (HL; max initial 5 mg/day; titration range is in the Enalapril entry — same drug, do not double-count)",
                "minAgeMonths": 1,
                "maxDailyDose_num": 5,
                "maxDose": "5 mg/day"
            },
            {
                "min": 0.005,
                "max": 0.01,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "IV",
                "frequency": "Every 8-24 hours",
                "notes": "IV 0.005-0.01 mg/kg/dose Q8-24 hr, max 1.25 mg/dose (Harriet Lane 24e p.975).",
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child IV enalaprilat (HL)",
                "minAgeMonths": 1,
                "maxSingleDose_num": 1.25
            }
        ],
        "formulations": [
                
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.975 (Enalapril Maleate (po), Enalaprilat (iv) monograph)"
    },
    {
        "id": "f-enoxaparin-ivInfusion",
        "name": "Enoxaparin",
        "drugClass": "Anticoagulant, low-molecular-weight heparin",
        "category": "ivInfusion",
        "indications": ["Venous thromboembolism treatment", "Venous thromboembolism prophylaxis"],
        "contraindications": [
            "drug-induced thrombocytopenia; major bleeding; pork allergy"
        ],
        "dosing": [
            {
                "value": 2.1,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "SC",
                "frequency": "Every 12 hours",
                "label": "Treatment — preterm neonate/infant under 37 wk postmenstrual age (PMA; PMA decides, not chronological age) (HL states no mg maximum — anti-Xa guided, no structured cap)",
                "maxAgeMonths": 9.25,
                "maxAgeExclusive": true,
                "notes": "HL DVT treatment, premature neonate under 37 wk postmenstrual age (PMA): 2.1 mg/kg/dose SC every 12 hours; choose by PMA, not chronological age alone - the full-term under-2-mo row is 1.7 mg/kg/dose. Anti-Xa guided (Harriet Lane 24e p.976).",
                "doseBasis": "per-dose"
            },
            {
                "value": 1.7,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "SC",
                "frequency": "Every 12 hours",
                "label": "Treatment — full-term neonate/infant (37 wk PMA and over) under 2 months (HL) (HL states no mg maximum — anti-Xa guided, no structured cap)",
                "maxAgeMonths": 2,
                "maxAgeExclusive": true,
                "notes": "HL DVT treatment, full-term neonate (37 wk PMA and over) under 2 mo: 1.7 mg/kg/dose SC every 12 hours; anti-Xa guided. Never oral (Harriet Lane 24e p.976).",
                "doseBasis": "per-dose"
            },
            {
                "value": 1.3,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "SC",
                "frequency": "Every 12 hours",
                "label": "DVT treatment — 2 months to under 6 years (HL; anti-Xa guided) (HL states no mg maximum — anti-Xa guided, no structured cap)",
                "minAgeMonths": 2,
                "maxAgeMonths": 72,
                "maxAgeExclusive": true,
                "notes": "Treatment \u2014 2 months to under 6 years. 1.3 mg/kg/dose SC, Every 12 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "doseBasis": "per-dose"
            },
            {
                "value": 1,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "SC",
                "frequency": "Every 12 hours",
                "label": "DVT treatment — 6 years and older (HL 6 yr to adult; anti-Xa guided) (HL states no mg maximum — anti-Xa guided, no structured cap)",
                "minAgeMonths": 72,
                "notes": "HL DVT treatment 6 yr and older: 1 mg/kg/dose SC every 12 hours; anti-Xa guided. Never oral (Harriet Lane 24e p.976).",
                "doseBasis": "per-dose"
            },
            {
                "value": 0.75,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "SC",
                "frequency": "Every 12 hours",
                "label": "Prophylaxis — neonate/infant under 2 mo (HL DVT prophylaxis; HL states no mg maximum — anti-Xa guided, no structured cap)",
                "maxAgeMonths": 2,
                "maxAgeExclusive": true,
                "notes": "HL DVT prophylaxis, infant under 2 mo: 0.75 mg/kg/dose SC every 12 hours (no maximum stated); anti-Xa prophylaxis target 0.1-0.4 units/mL (Harriet Lane 24e p.977).",
                "doseBasis": "per-dose"
            },
            {
                "value": 0.5,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "SC",
                "frequency": "Every 12 hours",
                "label": "Prophylaxis — infant/child/adolescent 2 mo and over (HL DVT prophylaxis to 18 yr; max 30 mg/dose)",
                "minAgeMonths": 2,
                "maxAgeMonths": 216,
                "maxDose": "30 mg/dose",
                "maxSingleDose_num": 30,
                "notes": "HL DVT prophylaxis, infant 2 mo and over to child 18 yr: 0.5 mg/kg/dose SC every 12 hours, max 30 mg/dose; anti-Xa prophylaxis target 0.1-0.4 units/mL (Harriet Lane 24e p.977).",
                "doseBasis": "per-dose"
            },
            {
                "value": 1,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "SC",
                "frequency": "Every 24 hours (twice-daily dosing contraindicated with epidural/neuraxial)",
                "label": "Prophylaxis with epidural catheter/neuraxial — infant/child/adolescent 2 mo and over (HL to 18 yr; max 40 mg/dose)",
                "minAgeMonths": 2,
                "maxAgeMonths": 216,
                "maxDose": "40 mg/dose",
                "maxSingleDose_num": 40,
                "notes": "HL DVT prophylaxis with indwelling epidural catheter/neuraxial anaesthesia (2 mo to 18 yr): 1 mg/kg/dose SC every 24 hours, max 40 mg/dose; never give it twice a day here (Harriet Lane 24e p.977).",
                "doseBasis": "per-dose"
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "fever",
            "confusion",
            "edema",
            "nausea",
            "hemorrhage",
            "hypochromic anemia",
            "pain/erythema at injection site"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.976 (Enoxaparin monograph)"
    },
    {
        "id": "f-epoetin-alfa-ivInfusion",
        "name": "Epoetin Alfa",
        "drugClass": "Retacrit, and Erythropoietin Recombinant human erythropoietin",
        "category": "ivInfusion",
        "indications": ["Anaemia of chronic kidney disease", "Chemotherapy-associated anaemia", "Anaemia of prematurity (row in this entry)"],
        "contraindications": [
            "IV once weekly"
        ],
        "dosing": [
            {
                "value": 50,
                "unit": "units/kg/dose",
                "perKg": true,
                "route": "SC/IV",
                "frequency": "3 times per week",
                "label": "Anaemia in chronic kidney disease — child/adolescent 3 mo to 16 yr starting dose (HL child/adolescent 16 yr and under; reported range from 3 mo; HL states no unit maximum — no structured cap, titrate to haemoglobin)",
                "minAgeMonths": 3,
                "notes": "Anaemia in chronic kidney disease — starting dose (≤16 yr). 50 units/kg/dose SC/IV, 3 times per week. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "doseBasis": "per-dose",
                "maxAgeMonths": 204, "maxAgeExclusive": true
            },
            {
                "value": 600,
                "unit": "units/kg/dose",
                "perKg": true,
                "route": "IV",
                "frequency": "Once weekly",
                "label": "Anaemia in cancer — starting dose IV only (5–18 yr)",
                "maxDose": "40000 units/dose",
                "maxSingleDose_num": 40000,
                "notes": "Anaemia in cancer — starting dose (5–18 yr). HL child 5-18 yr: 600 units/kg IV once weekly, max 40000 units (SC weekly figure is the adult regimen, not this child row). Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "adultMaxDose_num": 40000,
                "doseBasis": "per-dose",
                "minAgeMonths": 60,
                "maxAgeMonths": 216
            }
        ,
{"value": 250, "unit": "units/kg/dose", "perKg": true, "route": "SC", "frequency": "3 times per week x 10 doses", "doseBasis": "per-dose", "label": "PER DOSE \u2014 neonate, anaemia of prematurity (HL; alternative regimens in notes; HL states no unit maximum \u2014 no structured cap)", "maxAgeMonths": 1, "maxAgeExclusive": true, "notes": "HL anaemia of prematurity (many regimens exist): 250 units/kg/dose SC 3 times per week x 10 doses; alternatively 200-400 units/kg/dose IV/SC 3-5 times per week for 2-6 wk (total 600-1400 units/kg/week), with supplemental iron 3-6 mg elemental iron/kg/day (p.982). HL states no mg/unit maximum for this row \u2014 no structured cap. Specialist neonatal use."},
{"value": 900, "unit": "units/kg/dose", "perKg": true, "route": "IV", "frequency": "Once weekly (dose increase, see notes)", "doseBasis": "per-dose", "label": "PER DOSE \u2014 child/adolescent 5 yr and over, anaemia in cancer dose increase (HL; max 60000 units/dose)", "minAgeMonths": 60, "maxAgeMonths": 216, "maxSingleDose_num": 60000, "maxDose": "60000 units/dose", "notes": "HL anaemia in cancer, increasing dose (weekly regimen): if no Hb increase over 1 g/dL and Hb remains under 10 g/dL after initial 4 wk, child increase to 900 units/kg/dose IV (max 60000 units) once weekly (p.981). Starting dose 600 units/kg weekly is the row above; discontinue after 8 wk if transfusions still required or no Hb response."}
],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Check: BP; BUN; clotting times; Hct; platelets; serum creatinine"
        ],
        "adverseReactions": [
            "hypertension",
            "seizure",
            "hypersensitivity reactions",
            "headache",
            "edema",
            "dizziness"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.981 (Epoetin Alfa monograph)"
    },
    {
        "id": "f-epoprostenol-nebulizer",
        "name": "Epoprostenol",
        "drugClass": "prostacyclin Prostaglandin I 2 , vasodilator",
        "category": "nebulizer",
        "indications": [
            "Usual effective dose"
        ],
        "contraindications": [
            "heart failure caused by lower left ventricular ejection fraction"
        ],
        "dosing": [
            {
                "unit": "application",
                "perKg": false,
                "route": "IV infusion / Inhaled (ICU specialist)",
                "notes": "Epoprostenol is a specialist ICU infusion/inhaled therapy titrated by protocol; no fixed weight-based dose is calculated here. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "doseBasis": "non-calculable",
                "calculable": false,
                "label": "Specialist ICU therapy \u2014 dose by protocol, not weight-calculable here"
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "For IV line interruptions)"
        ],
        "adverseReactions": [
            "Hypotension, flushing, diarrhea, loss of appetite",
            "Chest",
            "Musculoskeletal pain"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.982 (Epoprostenol monograph)"
    },
    {
        "id": "f-ergocalciferol-syrup",
        "name": "Ergocalciferol",
        "drugClass": "Vitamin D 2 A/",
        "category": "syrup",
        "indications": [
            "Nutritional rickets",
            "Malabsorption"
        ],
        "contraindications": [
            "Malabsorption",
            "PO Vitamin D\u2013resistant rickets",
            "PO Hypoparathyroidism"
        ],
        "dosing": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "label": "Nutritional supplementation — age-banded RDA (see notes)",
                "notes": "400 IU/day Oral for term neonates/infants; 400–600 IU/day for children 1 year and older. Deficiency treatment uses much higher specialist regimens. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "IU/day",
                "perKg": false,
                "min": 400,
                "max": 600,
                "doseBasis": "non-calculable",
                "calculable": false
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Check: 25-OH vitamin D (goal value for infant and child: ≥ 20 ng/mL); alkaline phosphate; PO 4; serum Ca 2+"
        ],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.983 (Ergocalciferol monograph)"
    },
    {
        "id": "f-ertapenem-ivInfusion",
        "name": "Ertapenem",
        "drugClass": "Antibiotic, carbapenem",
        "category": "ivInfusion",
        "indications": [
            "Complicated intra-abdominal infection (HL treatment use)",
            "Complicated skin/skin-structure infection, incl. diabetic foot (HL treatment use)",
            "Community-acquired pneumonia (HL treatment use)",
            "Complicated urinary tract infection / pyelonephritis (HL treatment use)",
            "Acute pelvic infection (HL treatment use)",
            "Surgical prophylaxis"
        ],
        "contraindications": [],
        "dosing": [
{"route": "IV/IM", "frequency": "Every 12 hours", "unit": "mg/kg/dose", "perKg": true, "value": 15, "doseBasis": "per-dose", "label": "PER DOSE — child 1 mo-12 yr IV/IM (HL; max 1 g/day)", "minAgeMonths": 1, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDose_num": 1000, "maxDose": "1000 mg/day", "notes": "HL 1 mo-12 yr: 15 mg/kg/dose IV/IM Q12 hr, max 1 g/24 hr (Harriet Lane 24e p.985). Adolescent/adult is 1 g IV/IM Q24 hr. IM route requires reconstitution with 1% lidocaine and that formulation must not be given IV."},
{"route": "IV", "frequency": "Single pre-procedure dose", "unit": "mg/kg", "perKg": true, "value": 15, "doseBasis": "per-dose", "label": "PER DOSE — child/adolescent surgical prophylaxis, single IV dose (HL) (age: at least 12 mo)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxSingleDose_num": 1000, "maxDose": "1000 mg/dose", "notes": "HL surgical prophylaxis child/adolescent: 15 mg/kg (max 1 g/dose) IV 1 hr before procedure (Harriet Lane 24e p.985)."}
],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.985 (Ertapenem monograph)"
    },
    {
        "id": "f-erythromycin-preparations-syrup",
        "name": "Erythromycin Preparations",
        "drugClass": "Antibiotic, macrolide",
        "category": "syrup",
        "indications": ["Bacterial infections (susceptible organisms, incl. atypical pathogens)"],
        "contraindications": [],
        "dosing": [
            {
                "value": 20,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Every 12 hours",
                "notes": "HL neonatal erythromycin (EES) weight/PNA bands 20-40 mg/kg/day (p.986).",
                "doseBasis": "non-calculable",
                "label": "DAILY TOTAL — neonate 1 mo and under, weight/PNA-banded table (see notes; not calculable from one row)",
                "calculable": false,
                "maxAgeMonths": 1
            },
            {"min": 30, "max": 40, "unit": "mg/kg/day", "perKg": true, "route": "Oral (EES)", "frequency": "Divided Q6-8 hr (daily total)", "doseBasis": "per-day", "label": "DAILY TOTAL — neonate over 7 days to 1 mo and under at 2 kg and over, divided Q6-8 hr (HL neonatal band; NOT a single dose)", "notes": "HL neonatal EES: at 2 kg and over, 0-7 days old 20 mg/kg/day divided Q12 hr; OVER 7 days 30-40 mg/kg/day divided Q6-8 hr (this row). At 1.2-2 kg over 7 days: 30 mg/kg/day divided Q8 hr (p.986). Chlamydia (50 mg/kg/day divided Q6 hr x 14 days, capped at 2 g/day) is a different indication — that cap does not belong to this row.", "minAgeMonths": 0.233, "minAgeExclusive": true, "maxAgeMonths": 1, "minWeightKg": 2, "maxDailyDosePerKg_num": 40},
            {
                "min": 30,
                "max": 50,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Every 6-8 hours",
                "notes": "Daily total — NOT a single dose. 30–50 mg/kg/day Oral, Every 6-8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child 30-50 mg/kg/day (p.986).",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — infant/child 1 mo and over, oral divided Q6-8 hr (HL 'child' figure; neonatal bands separate; NOT a single dose)", "maxDailyDose_num": 4000, "maxDose": "4000 mg/day",
                "minAgeMonths": 1
            }
        ],
        "formulations": [
            
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "although hepatotoxicity uncommon (2% reported cases); Cholestatic jaundice"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.986 (Erythromycin Preparations monograph)"
    },
    {
        "id": "f-escitalopram-syrup",
        "name": "Escitalopram",
        "drugClass": "Antidepressant, selective serotonin reuptake",
        "category": "syrup",
        "indications": ["Depression", "Anxiety disorders (monograph uses)"],
        "contraindications": [],
        "dosing": [
                {
                    "value": 10,
                    "unit": "mg",
                    "perKg": false,
                    "route": "Oral",
                    "frequency": "Once daily",
                    "notes": "HL depression 12 yr and over/adolescent: start 10 mg PO once daily; if needed after 3 weeks may increase to 20 mg once daily (maximum in this row). Adult increase may occur after 1 week (Harriet Lane 24e p.987).",
                    "doseBasis": "fixed",
                    "label": "Age 12 yr and over, depression starting dose (HL; max 20 mg/day)",
                    "minAgeMonths": 144,
                    "maxDailyDose_num": 20,
                    "maxSingleDose_num": 20,
                    "maxDose": "20 mg/day"
                }
            ],
        "formulations": [
            "Tabs: 5, 10, 20 mg"
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.987 (Escitalopram monograph)"
    },
    {
        "id": "f-esmolol-hcl-inotrope",
        "name": "Esmolol HCl",
        "drugClass": "agent, antihypertensive agent, class II antiarrhythmic",
        "category": "ivInfusion",
        "indications": ["Supraventricular tachycardia rate control", "Hypertension (monograph use)"],
        "contraindications": [
            "cardiogenic shock or heart failure; >first-degree heart block; sinus bradycardia"
        ],
        "dosing": [
            {
                "min": 100,
                "max": 500,
                "unit": "mcg/kg",
                "perKg": true,
                "route": "IV",
                "frequency": "Single loading dose over 1 min, then maintenance infusion (see notes)",
                "notes": "HL SVT (limited data): loading 100-500 mcg/kg IV over 1 min, then maintenance infusion 25-100 mcg/kg/min titrated upward Q5-10 min as needed (Harriet Lane 24e p.988-989).",
                "doseBasis": "per-dose",
                "label": "PER DOSE — child SVT loading dose IV over 1 min (HL, limited data) (age: at least 1 mo)",
                "minAgeMonths": 1
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "bronchospasm",
            "congestive heart failure",
            "hypotension (at doses >200 mCg/kg/ min)",
            "nausea",
            "vomiting"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.988 (Esmolol HCL monograph)"
    },
    {
        "id": "f-etanercept-ivInfusion",
        "name": "Etanercept",
        "drugClass": "factor receptor p75 Fc fusion protein",
        "category": "ivInfusion",
        "indications": [
            "SC once weekly",
            "Plaque psoriasis"
        ],
        "contraindications": [
            "allergy to any of medication components; sepsis; serious infections"
        ],
        "dosing": [
            {
                "value": 0.8,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "SC",
                "notes": "0.8 mg/kg/dose SC once weekly, max 50 mg/dose (max 25 mg per injection site) (Harriet Lane 24e p.990).",
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 2-17 yr, once weekly SC (HL)",
                "minAgeMonths": 24,
                "maxAgeMonths": 216,
                "maxAgeExclusive": true,
                "maxSingleDose_num": 50,
                "frequency": "Once weekly"
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "In children include headache, abdominal pain, vomiting",
            "Nausea"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.990 (Etanercept monograph)"
    },
    {
        "id": "f-ethambutol-hcl-syrup",
        "name": "Ethambutol HCl",
        "drugClass": "Antituberculosis drug",
        "category": "syrup",
        "indications": ["Tuberculosis (combination therapy)"],
        "contraindications": [],
        "dosing": [
            {
                "min": 15,
                "max": 25,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "15-25 mg/kg/dose PO once daily only if under 15 yr AND under 40 kg, maximum 1 g/day (weight-based TB dosing, vision monitoring). At 40 kg and over, or 15 yr and over, use the fixed weight-band rows. HL infant/child/adolescent; do not use if visual acuity cannot be assessed (p.992).",
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child 1 mo to under 15 yr and under 40 kg, TB once daily (HL; vision monitoring)",
                "maxSingleDose_num": 1000,
                "maxAgeMonths": 180,
                "maxAgeExclusive": true,
                "maxWeightKg": 40,
                "maxWeightExclusive": true,
                "maxDose": "1000 mg/dose",
                "minAgeMonths": 1
            },
            {
                "value": 800,
                "unit": "mg",
                "perKg": false,
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "800 mg PO once daily only in the 40-55 kg TB weight band (56-75 kg: 1200 mg; 76-90 kg: 1600 mg; under 40 kg: weight-based). Vision monitoring required. Confirm indication and organ function in the current formulary before prescribing.",
                "doseBasis": "fixed",
                "maxSingleDose_num": 800, "maxDailyDose_num": 800, "maxDose": "800 mg/day", "label": "TB weight band 40-55 kg (once daily) — age 1 mo and over at this weight (HL: under 15 yr at 40 kg and over, or 15 yr and over)",
                "minAgeMonths": 1,
                "minWeightKg": 40,
                "maxWeightKg": 55
            },
            {
                "value": 1200,
                "unit": "mg",
                "perKg": false,
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "1200 mg PO once daily only in the 56-75 kg TB weight band. Vision monitoring required. Confirm indication and organ function in the current formulary before prescribing.",
                "doseBasis": "fixed",
                "maxSingleDose_num": 1200, "maxDailyDose_num": 1200, "maxDose": "1200 mg/day", "label": "TB weight band 56-75 kg (once daily) — age 1 mo and over at this weight (HL: under 15 yr at 40 kg and over, or 15 yr and over)",
                "minAgeMonths": 1,
                "minWeightKg": 56,
                "maxWeightKg": 75
            },
            {
                "value": 1600,
                "unit": "mg",
                "perKg": false,
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "1600 mg PO once daily only in the 76-90 kg TB weight band. Vision monitoring required. Confirm indication and organ function in the current formulary before prescribing.",
                "doseBasis": "fixed",
                "maxSingleDose_num": 1600, "maxDailyDose_num": 1600, "maxDose": "1600 mg/day", "label": "TB weight band 76-90 kg (once daily) — age 1 mo and over at this weight (HL: under 15 yr at 40 kg and over, or 15 yr and over)",
                "minAgeMonths": 1,
                "minWeightKg": 76,
                "maxWeightKg": 90
            }
        ],
        "formulations": [
            
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Check: heme status; liver function; renal function; uric acid"
        ],
        "adverseReactions": [
            "Reversible optic neuritis, especially with larger doses"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.992 (Ethambutol HCL monograph)"
    },
    {
        "id": "f-ethosuximide-syrup",
        "name": "Ethosuximide",
        "drugClass": "Anticonvulsant",
        "category": "syrup",
        "indications": ["Absence seizures"],
        "contraindications": [],
        "dosing": [
            {
                "min": 10,
                "max": 10,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Twice to three times daily",
                "notes": "Daily total — NOT a single dose. 10 mg/kg/day Oral, divided BID-TID. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL 6 yr and under initial 10 mg/kg/day up to 250 mg/day; usual maintenance 15-40 mg/kg/day (p.992).",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 12 mo to under 6 yr, initial dose divided BID-TID (HL; max initial 250 mg/day)",
                "minAgeMonths": 12,
                "maxAgeMonths": 72, "maxAgeExclusive": true,
                "maxDailyDose_num": 250,
                "maxDose": "250 mg/day"
            },
            {
                "min": 20,
                "max": 40,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Twice to three times daily (BID-TID)",
                "notes": "Daily total — NOT a single dose. 20-40 mg/kg/day Oral, divided BID-TID. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL over 6 yr usual maintenance 20-40; max all ages lesser of 60 mg/kg/day or 2 g/day (p.992).",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child over 6 yr, usual maintenance divided BID-TID (HL; NOT a single dose)",
                "minAgeMonths": 72,
                "minAgeExclusive": true,
                "maxDailyDose_num": 2000,
                "maxDailyDosePerKg_num": 60,
                "maxDose": "2000 mg/day"
            }
        ],
        "formulations": [
            "Caps: 250 mg"
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "Lupuslike syndrome",
            "May raise frequency of grand mal seizures in mixed-type seizures"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.992 (Ethosuximide monograph)"
    },
    {
        "id": "f-etomidate-tablet",
        "name": "Etomidate",
        "drugClass": "General anesthetic",
        "category": "ivInfusion",
        "indications": ["Rapid sequence intubation \u2014 IV/IO induction rows are NOT tablet doses"],
        "contraindications": [],
        "dosing": [
            {
                "value": 0.3,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "IV",
                "frequency": "Once (induction)",
                "label": "IV induction — all ages, normotensive usual dose (HL RSI; NOT a tablet dose)",
                "maxDose": "20 mg/dose",
                "adultMaxDose_num": 20,
                "notes": "0.3 mg/kg IV once for induction (maximum 20 mg). Not an oral drug.",
                "maxSingleDose_num": 20,
                "doseBasis": "per-dose"
            },
{"value": 0.15, "unit": "mg/kg/dose", "perKg": true, "route": "IV/IO", "frequency": "Once (induction, infuse over 30-60 sec)", "label": "IV/IO induction \u2014 all ages, hypotensive patient (HL RSI; NOT a tablet dose)", "maxDose": "20 mg/dose", "maxSingleDose_num": 20, "adultMaxDose_num": 20, "doseBasis": "per-dose", "notes": "HL hypotensive RSI: 0.15 mg/kg/dose IV/IO x1 over 30-60 sec, max 20 mg/dose (p.993); normotensive dose is 0.3 mg/kg/dose (row above). Not recommended in septic shock (adrenocortical suppression). Confirm airway/ventilation support before use."}
],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "For indications other than rapid-sequence intubation"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.993 (Etomidate monograph)"
    },
    {
        "id": "f-famciclovir-tablet",
        "name": "Famciclovir",
        "drugClass": "Antiviral",
        "category": "tablet",
        "indications": ["Herpes zoster", "Genital herpes (first/recurrent, suppression)", "Herpes labialis"],
        "contraindications": [],
        "dosing": [
{"route": "Oral", "frequency": "Every 8 hours x 7-10 days (herpes zoster)", "unit": "mg", "perKg": false, "value": 500, "doseBasis": "fixed", "label": "Herpes zoster — 45 kg and over, all ages (HL child/adolescent/adult weight band; no HL age floor stated)", "maxSingleDose_num": 500, "maxDailyDose_num": 1500, "maxDose": "500 mg/dose", "minWeightKg": 45, "notes": "HL child 45 kg and over, adolescent and adult, herpes zoster: 500 mg PO Q8 hr x 7-10 days, started promptly (within 48 hr of rash ideally) (Harriet Lane 24e p.993). No paediatric dose below 45 kg in HL and no HL age floor - the 45 kg weight gate is the population limit. Other HL regimens at 45 kg and over: genital herpes first episode immunocompetent 250 mg Q8 hr x 7-10 days, immunocompromised 500 mg Q12 hr x 5-10 days. Renal adjustment applies."}
,
{"value": 250, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 8 hours x 7-10 days (genital herpes, first episode, immunocompetent)", "doseBasis": "fixed", "label": "Genital herpes first episode, immunocompetent \u2014 45 kg and over, all ages (HL weight band)", "minWeightKg": 45, "maxSingleDose_num": 250, "maxDailyDose_num": 750, "maxDose": "250 mg/dose", "notes": "HL child 45 kg and over/adolescent/adult, genital herpes first episode, immunocompetent: 250 mg PO Q8 hr x 7-10 days (p.993). HL: no efficacy data for children 1 to under 12 yr for genital herpes \u2014 specialist decision in that age group despite the weight gate."},
{"value": 500, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 12 hours x 5-10 days (immunocompromised)", "doseBasis": "fixed", "label": "Genital herpes (first/recurrent) or herpes labialis, immunocompromised \u2014 45 kg and over, all ages (HL weight band)", "minWeightKg": 45, "maxSingleDose_num": 500, "maxDailyDose_num": 1000, "maxDose": "500 mg/dose", "notes": "HL immunocompromised at 45 kg and over: genital herpes first episode 500 mg PO Q12 hr x 5-10 days; recurrent genital herpes 500 mg Q12 hr x 5-10 days; recurrent herpes labialis 500 mg Q12 hr x 5-10 days (p.993-994). No efficacy data 1 to under 12 yr for genital herpes/labialis per HL."},
{"value": 1000, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 12 hours x 1 day (recurrent genital herpes, immunocompetent; start within 1 day of lesion onset)", "doseBasis": "fixed", "label": "Recurrent genital herpes, immunocompetent, 1-day regimen \u2014 45 kg and over, all ages (HL weight band)", "minWeightKg": 45, "maxSingleDose_num": 1000, "maxDailyDose_num": 2000, "maxDose": "1000 mg/dose", "notes": "HL recurrent genital herpes, immunocompetent: 1000 mg PO Q12 hr x 1 day (alternative 125 mg Q12 hr x 5 days, next row), initiated within 1 day of lesion onset (p.994). No efficacy data 1 to under 12 yr per HL."},
{"value": 125, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 12 hours x 5 days (recurrent genital herpes, immunocompetent alternative)", "doseBasis": "fixed", "label": "Recurrent genital herpes, immunocompetent, 5-day alternative \u2014 45 kg and over, all ages (HL weight band)", "minWeightKg": 45, "maxSingleDose_num": 125, "maxDailyDose_num": 250, "maxDose": "125 mg/dose", "notes": "HL recurrent genital herpes, immunocompetent alternative regimen: 125 mg PO Q12 hr x 5 days (p.994). No efficacy data 1 to under 12 yr per HL."},
{"value": 250, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 12 hours, up to 1 year then reassess (suppression, immunocompetent)", "doseBasis": "fixed", "label": "Suppression of recurrent genital herpes, immunocompetent \u2014 45 kg and over, all ages (HL weight band)", "minWeightKg": 45, "maxSingleDose_num": 250, "maxDailyDose_num": 500, "maxDose": "250 mg/dose", "notes": "HL recurrent genital herpes, suppression in immunocompetent patients: 250 mg PO Q12 hr, max 1 yr before review; safety/efficacy beyond 1 yr not established (p.994)."},
{"value": 1500, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Single dose x 1 (recurrent herpes labialis, immunocompetent)", "doseBasis": "fixed", "label": "Recurrent herpes labialis, immunocompetent, single dose \u2014 45 kg and over, all ages (HL weight band)", "minWeightKg": 45, "maxSingleDose_num": 1500, "maxDailyDose_num": 1500, "maxDose": "1500 mg/dose", "notes": "HL recurrent herpes labialis, immunocompetent: 1500 mg PO x 1 (p.994). HL: efficacy not established for labialis in children 12 to under 18 yr, and no efficacy data 1 to under 12 yr \u2014 specialist decision in adolescents despite the weight gate."}
],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "headache",
            "diarrhea",
            "nausea",
            "abdominal pain"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.993 (Famciclovir monograph)"
    },
    {
        "id": "f-felbamate-syrup",
        "name": "Felbamate",
        "drugClass": "Anticonvulsant",
        "category": "syrup",
        "indications": ["Lennox-Gastaut syndrome seizures (adjunctive)", "Partial seizures (monograph use)"],
        "contraindications": [
            "allergy to meprobamate; blood dyscrasias or liver dysfunction (prior or current)"
        ],
        "dosing": [
            {
                "value": 1200,
                "unit": "mg/day",
                "perKg": false,
                "route": "Oral",
                "frequency": "Three times daily",
                "maxDose": "3600 mg/day",
                "notes": "Daily total \u2014 NOT a single dose. 1200 mg/day Oral, Three times daily. This is a DAILY TOTAL, not a single dose \u2014 divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded \u2014 confirm the band before prescribing.",
                "maxDailyDose_num": 3600,
                "adultMaxDose_num": 3600,
                "doseBasis": "non-calculable",
                "label": "Daily total \u2014 NOT a single dose \u2014 population band not encoded, see notes",
                "calculable": false
            }
        ],
        "formulations": [
            "Tabs: 400, 600 mg"
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Check: bilirubin; CBC with differential; every 1–2 wk; liver enzymes; platelets at baseline"
        ],
        "adverseReactions": [
            "headache",
            "fatigue",
            "anxiety",
            "GI disturbances",
            "gingival hyperplasia",
            "increased liver enzymes",
            "bone marrow suppression"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.995 (Felbamate monograph)"
    },
    {
        "id": "f-fexofenadine-pseudoephedrine-syrup",
        "name": "Fexofenadine / Pseudoephedrine",
        "drugClass": "and generics Antihistamine, less-sedating \u00b1 decongestant",
        "category": "syrup",
        "indications": ["Allergic rhinitis with nasal congestion (combination, older-child row)", "Allergic rhinitis/urticaria (fexofenadine-only younger-child rows)"],
        "contraindications": [],
        "dosing": [
            {
                "value": 180,
                "unit": "mg",
                "perKg": false,
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "HL 12 yr and over: fexofenadine 180 mg PO once daily (seasonal rhinitis) or Allegra-D 24 Hour 1 tablet (180 mg + pseudoephedrine 240 mg) once daily; Allegra-D 12 Hour is 60 mg + 120 mg BID (Harriet Lane 24e p.998).",
                "doseBasis": "fixed",
                "maxSingleDose_num": 180, "maxDailyDose_num": 180, "maxDose": "180 mg/day", "label": "Fexofenadine 180 mg / Allegra-D 24 Hour — adolescent/adult 12 yr and over, once daily (HL)", "minAgeMonths": 144
            },
            {
                "value": 30,
                "unit": "mg",
                "perKg": false,
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "HL fexofenadine 2-11 yr: 30 mg PO BID (Harriet Lane 24e p.998). Combination pseudoephedrine products are 12 yr and over.",
                "doseBasis": "fixed",
                "maxSingleDose_num": 30, "maxDailyDose_num": 60, "maxDose": "60 mg/day", "label": "Fexofenadine component ONLY — child 2-11 yr, BID (HL; NOT the pseudoephedrine combination, which is 12 yr and over)", "minAgeMonths": 24, "maxAgeMonths": 144, "maxAgeExclusive": true
            },
            {
                "min": 15,
                "max": 30,
                "unit": "mg",
                "perKg": false,
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "HL fexofenadine 6 mo to under 2 yr: 15-30 mg PO BID (Harriet Lane 24e p.998).",
                "doseBasis": "fixed",
                "maxSingleDose_num": 30, "maxDailyDose_num": 60, "maxDose": "60 mg/day", "label": "Fexofenadine component ONLY — infant/child 6 mo to under 2 yr, BID (HL; NOT the pseudoephedrine combination, which is 12 yr and over)", "minAgeMonths": 6, "maxAgeMonths": 24, "maxAgeExclusive": true
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "Drowsiness, fatigue, headache, dyspepsia, nausea",
            "Dysmenorrhea"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.998 (Fexofenadine ± pseudoephedrine monograph)"
    },
    {
        "id": "f-fidaxomicin-syrup",
        "name": "Fidaxomicin",
        "drugClass": "Dificid Antibiotic, macrolide",
        "category": "syrup",
        "indications": ["Clostridioides difficile infection treatment"],
        "contraindications": [],
        "dosing": [
            {
                "value": 16,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "Age 6 mo and over: 16 mg/kg/dose PO BID x 10 days, max 200 mg/dose, or fixed weight bands (Harriet Lane 24e p.998).",
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 6 mo and over C. difficile treatment (HL)",
                "minAgeMonths": 6,
                "maxSingleDose_num": 200
            }
        ],
        "formulations": [
            
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "Abdominal pain, nausea, vomiting, anemia",
            "Neutropenia"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.998 (Fidaxomicin monograph)"
    },
    {
        "id": "f-filgrastim-ivInfusion",
        "name": "Filgrastim",
        "drugClass": "Nivestym, Nypozi, Releuko, Zarxio Colony-stimulating factor",
        "category": "ivInfusion",
        "indications": ["Chemotherapy-associated neutropenia", "Neutropenia support (colony-stimulating factor)"],
        "contraindications": [],
        "dosing": [
            {
                "value": 5,
                "unit": "mcg/kg/dose",
                "perKg": true,
                "route": "IV/SC",
                "frequency": "Once daily",
                "notes": "5 mcg/kg/dose IV/SC once daily until ANC recovery per monograph (Harriet Lane 24e p.999).",
                "doseBasis": "per-dose",
                "label": "PER DOSE — child chemotherapy neutropenia, once daily (HL) (age: at least 1 mo)",
                "minAgeMonths": 1
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Monitor CBC, uric acid, and LFTs"
        ],
        "adverseReactions": [
            "bone pain",
            "fever",
            "rash"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.999 (Filgrastim monograph)"
    },
    {
        "id": "f-flucytosine-syrup",
        "name": "Flucytosine",
        "drugClass": "Antifungal agent",
        "category": "syrup",
        "indications": ["Serious fungal infections, incl. cryptococcal disease (combination therapy)"],
        "contraindications": [
            "The first trimester of pregnancy"
        ],
        "dosing": [
            {
                "route": "Oral",
                "frequency": "Every 6 hours",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 12.5,
                "max": 37.5,
                "label": "Child and adult — initial (50-150 mg/kg/day divided q6h) — per dose, not the daily total (age: at least 2 mo)",
                "notes": "Initial 50-150 mg/kg/day PO divided every 6 hours (shown per dose). Monitor serum concentrations, CBC and renal/hepatic function. Neonatal dosing is weight/day-banded (75-100 mg/kg/day) — use the neonatal table, not this row. Confirm indication and organ function in the current formulary before prescribing.",
                "doseBasis": "per-dose",
                "minAgeMonths": 2
            },
            {
                "route": "Oral",
                "frequency": "Every 6-8 hours",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 75,
                "max": 100,
                "label": "Neonate — daily total, weight/postnatal-age-banded table (see notes)",
                "notes": "Neonatal initial daily total 75-100 mg/kg/day PO divided q6-8h depending on weight and days of age (under 1 kg and 1-2 kg bands differ). Select the exact band from the monograph; monitor levels. Confirm indication and organ function in the current formulary before prescribing.",
                "calculable": false,
                "doseBasis": "non-calculable"
            }
        ],
        "formulations": [
            
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Check: ALP, ALT, AST, BUN, CBC, serum creatinine"
        ],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.1001 (Flucytosine monograph)"
    },
    {
        "id": "f-fludrocortisone-acetate-syrup",
        "name": "Fludrocortisone Acetate",
        "drugClass": "as Florinef",
        "category": "syrup",
        "indications": ["Mineralocorticoid replacement — adrenal insufficiency / salt-wasting conditions"],
        "contraindications": [
            "PO once daily"
        ],
        "dosing": [
            {
                "min": 0.05,
                "max": 0.3,
                "unit": "mg/day",
                "perKg": false,
                "route": "Oral",
                "frequency": "Once daily",
                "label": "Mineralocorticoid replacement — titrate by age/condition (daily total)",
                "notes": "Mineralocorticoid replacement (daily total). 0.05–0.3 mg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "calculable": false
            }
        ],
        "formulations": [
            "Tabs: 0.1 mg",
            
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Monitor BP and serum electrolytes"
        ],
        "adverseReactions": [
            "hypertension",
            "hypokalemia",
            "acne",
            "rash",
            "bruising",
            "headaches",
            "GI ulcers",
            "growth suppression"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1002 (Fludrocortisone Acetate monograph)"
    },
    {
        "id": "f-flunisolide-syrup",
        "name": "Flunisolide",
        "drugClass": "Nasalide Corticosteroid",
        "category": "topical",
        "indications": [
            "Nasal solution"
        ],
        "contraindications": [],
        "dosing": [
            {
                "value": 25,
                "unit": "mcg",
                "perKg": false,
                "route": "Intranasal",
                "frequency": "Twice daily",
                "notes": "25 mcg per nostril Intranasal; age-banded sprays, max 200 mcg/day (6-14 yr) to 400 mcg/day (adult). Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Nasal spray — sprays per nostril by age (see notes)",
                "calculable": false
            },
            {
                "value": 50,
                "unit": "mcg",
                "perKg": false,
                "route": "Intranasal",
                "frequency": "Twice daily",
                "notes": "50 mcg per nostril Intranasal; age-banded sprays, max 200 mcg/day (6-14 yr) to 400 mcg/day (adult). Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Nasal spray — sprays per nostril by age (see notes)",
                "calculable": false
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "a reduction in growth velocity"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1003 (Flunisolide monograph)"
    },
    {
        "id": "f-fluoxetine-hydrochloride-syrup",
        "name": "Fluoxetine Hydrochloride",
        "drugClass": "Antidepressant, selective serotonin reuptake inhibitor",
        "category": "syrup",
        "indications": [
            "Depression",
            "Obsessive-compulsive disorder"
        ],
        "contraindications": [],
        "dosing": [
 {
  "min": 5,
  "max": 10,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily",
  "doseBasis": "fixed",
  "label": "Depression starting dose — child 8 yr to under 12 yr, 5-10 mg once daily (HL; usual 10 mg, max 40 mg/day)", "maxSingleDose_num": 10,
  "minAgeMonths": 96,
  "maxAgeMonths": 144,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 40,
  "maxDose": "40 mg/day",
  "notes": "HL depression child 8 to under 12 yr: start 5 or 10 mg PO once daily, usual 10 mg once daily, may increase every 1-2 weeks to max 40 mg/day (p.1004)."
 },
 {
  "min": 10,
  "max": 20,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily",
  "doseBasis": "fixed",
  "label": "Depression starting dose — adolescent 12 yr and over, 10-20 mg once daily (HL; usual effective 20-40 mg, max 60 mg/day)", "maxSingleDose_num": 20,
  "minAgeMonths": 144,
  "maxDailyDose_num": 60,
  "maxDose": "60 mg/day",
  "notes": "HL depression adolescent 12 yr and over: start 10 or 20 mg PO once daily, increase by 10-20 mg every 1-2 weeks to max 60 mg/day; usual effective 20-40 mg once daily (p.1004)."
 },
 {
  "min": 20,
  "max": 30,
  "unit": "mg/day",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily",
  "doseBasis": "per-day",
  "label": "OCD usual daily total — child/adolescent 7 yr to under 18 yr, lower-weight (HL 7-18 yr; NOT a starting dose; structured ceiling 60 mg/day)",
  "maxDailyDose_num": 60,
  "maxDose": "60 mg/day",
  "minAgeMonths": 84,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "notes": "HL OCD child 7-18 yr lower-weight: start 5 or 10 mg once daily, usual range 20-30 mg/day, minimal experience over 20 mg/day and none over 60 mg/day; the structured 60 mg/day ceiling encodes that HL no-experience bound (the 20-30 usual range itself is below it); higher-weight child/adolescent start 10 mg, increase to 20 mg/day after 2 weeks, usual 20-60 mg/day (p.1004). Daily total, not a starting dose."
 }
],
        "formulations": [
            
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "after dose changes; suicidal ideation/ behavior following initiation therapy; watch for clinical worsening of depression"
        ],
        "adverseReactions": [
            "headache",
            "insomnia",
            "nervousness",
            "drowsiness",
            "GI disturbance",
            "sexual dysfunction",
            "weight loss"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1004 (Fluoxetine Hydrochloride monograph)"
    },
    {
        "id": "f-fluticasone-furoate-vilanterol-nebulizer",
        "name": "Fluticasone Furoate + Vilanterol",
        "drugClass": "and long-acting \u03b2 2 -adrenergic agonist",
        "category": "nebulizer",
        "indications": [
            "Cg vilanterol once daily"
        ],
        "contraindications": [
            "Cg vilanterol once daily"
        ],
        "dosing": [
            {
                "value": 50,
                "unit": "mcg",
                "perKg": false,
                "route": "Inhaled",
                "frequency": "Once daily",
                "notes": "50 mcg Inhaled, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "doseBasis": "fixed",
                "maxSingleDose_num": 50, "maxDailyDose_num": 50, "maxDose": "50 mcg/day", "label": "Combination inhaler — age 5-11 yr", "minAgeMonths": 60, "maxAgeMonths": 144, "maxAgeExclusive": true
            },
            {
                "value": 100,
                "unit": "mcg",
                "perKg": false,
                "route": "Inhaled",
                "frequency": "Once daily",
                "notes": "100 mcg Inhaled, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "doseBasis": "fixed",
                "maxSingleDose_num": 100, "maxDailyDose_num": 100, "maxDose": "100 mcg/day", "label": "Combination inhaler — age 12 yr and over", "minAgeMonths": 144
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.1005 (Fluticasone Furoate + Vilanterol monograph)"
    },
    {
        "id": "f-fluticasone-preparations-nebulizer",
        "name": "Fluticasone Preparations",
        "drugClass": "Flonase Sensimist and Arnuity Ellipta Corticosteroid",
        "category": "nebulizer",
        "indications": ["Asthma maintenance (inhaled)", "Allergic rhinitis (nasal) and eczema (topical) — preparation-specific rows", "Eosinophilic oesophagitis — swallowed fluticasone propionate HFA (limited data, HL p.1007)"],
        "contraindications": [
            "Ointment"
        ],
        "dosing": [
            {
                "value": 200,
                "unit": "mcg/day",
                "perKg": false,
                "route": "Inhaled",
                "frequency": "Once daily",
                "notes": "Daily total — NOT a single dose. 200 mcg/day Inhaled, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Fluticasone preparation — route/strength/age-banded (see notes)",
                "calculable": false
            },
            {
                "value": 55,
                "unit": "mcg",
                "perKg": false,
                "route": "Inhaled",
                "frequency": "Once daily",
                "notes": "55 mcg Inhaled, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Fluticasone preparation — route/strength/age-banded (see notes)", "calculable": false
            },
            {
                "value": 88,
                "unit": "mcg/day",
                "perKg": false,
                "route": "Inhaled",
                "notes": "Daily total — NOT a single dose. 88 mcg/day Inhaled. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Fluticasone preparation — route/strength/age-banded (see notes)",
                "calculable": false
            },
            {"unit": "mcg", "perKg": false, "route": "Oral — swallowed HFA inhaler, NO spacer", "notes": "Limited data and other regimens exist (HL p.1007). Fluticasone PROPIONATE HFA inhaler only, WITHOUT spacer, dose SWALLOWED not inhaled; furoate is not potency-equivalent. Dose stated in mcg — do not convert to puffs (HFA strengths 44/110/220 mcg per actuation). No HL regimen under 1 yr for induction, under 2 yr for maintenance, or for adults — do not extrapolate. Strong CYP3A4 inhibitors can raise fluticasone levels. The asthma rinse-mouth instruction does not apply to this swallowed technique.", "doseBasis": "non-calculable", "label": "Eosinophilic oesophagitis induction (limited data) — child 1–10 yr: 220 mcg swallowed QID × 4 wk → TID × 3 wk → BID × 3 wk → once daily × 2 wk (HL p.1007)", "calculable": false, "minAgeMonths": 12, "maxAgeMonths": 132, "maxAgeExclusive": true},
            {"unit": "mcg", "perKg": false, "route": "Oral — swallowed HFA inhaler, NO spacer", "notes": "Limited data and other regimens exist (HL p.1007). Fluticasone PROPIONATE HFA inhaler only, WITHOUT spacer, dose SWALLOWED not inhaled; furoate is not potency-equivalent. Dose stated in mcg — do not convert to puffs (HFA strengths 44/110/220 mcg per actuation). No HL regimen under 1 yr for induction, under 2 yr for maintenance, or for adults — do not extrapolate. Strong CYP3A4 inhibitors can raise fluticasone levels. The asthma rinse-mouth instruction does not apply to this swallowed technique.", "doseBasis": "non-calculable", "label": "Eosinophilic oesophagitis induction (limited data) — child ≥11 yr/adolescent: 440 mcg swallowed QID × 4 wk → TID × 3 wk → BID × 3 wk → once daily × 2 wk (HL p.1007)", "calculable": false, "minAgeMonths": 132},
            {"unit": "mcg", "perKg": false, "route": "Oral — swallowed HFA inhaler, NO spacer", "notes": "Limited data and other regimens exist (HL p.1007). Fluticasone PROPIONATE HFA inhaler only, WITHOUT spacer, dose SWALLOWED not inhaled; furoate is not potency-equivalent. Dose stated in mcg — do not convert to puffs (HFA strengths 44/110/220 mcg per actuation). No HL regimen under 1 yr for induction, under 2 yr for maintenance, or for adults — do not extrapolate. Strong CYP3A4 inhibitors can raise fluticasone levels. The asthma rinse-mouth instruction does not apply to this swallowed technique.", "doseBasis": "non-calculable", "label": "Eosinophilic oesophagitis maintenance (limited data) — child 2–4 yr: 88 mcg swallowed BID (HL p.1007)", "calculable": false, "minAgeMonths": 24, "maxAgeMonths": 60, "maxAgeExclusive": true},
            {"unit": "mcg", "perKg": false, "route": "Oral — swallowed HFA inhaler, NO spacer", "notes": "Limited data and other regimens exist (HL p.1007). Fluticasone PROPIONATE HFA inhaler only, WITHOUT spacer, dose SWALLOWED not inhaled; furoate is not potency-equivalent. Dose stated in mcg — do not convert to puffs (HFA strengths 44/110/220 mcg per actuation). No HL regimen under 1 yr for induction, under 2 yr for maintenance, or for adults — do not extrapolate. Strong CYP3A4 inhibitors can raise fluticasone levels. The asthma rinse-mouth instruction does not apply to this swallowed technique.", "doseBasis": "non-calculable", "label": "Eosinophilic oesophagitis maintenance (limited data) — child 5–10 yr: 220 mcg swallowed BID (HL p.1007)", "calculable": false, "minAgeMonths": 60, "maxAgeMonths": 132, "maxAgeExclusive": true},
            {"unit": "mcg", "perKg": false, "route": "Oral — swallowed HFA inhaler, NO spacer", "notes": "Limited data and other regimens exist (HL p.1007). Fluticasone PROPIONATE HFA inhaler only, WITHOUT spacer, dose SWALLOWED not inhaled; furoate is not potency-equivalent. Dose stated in mcg — do not convert to puffs (HFA strengths 44/110/220 mcg per actuation). No HL regimen under 1 yr for induction, under 2 yr for maintenance, or for adults — do not extrapolate. Strong CYP3A4 inhibitors can raise fluticasone levels. The asthma rinse-mouth instruction does not apply to this swallowed technique.", "doseBasis": "non-calculable", "label": "Eosinophilic oesophagitis maintenance (limited data) — child ≥11 yr/adolescent: 440 mcg swallowed BID (HL p.1007)", "calculable": false, "minAgeMonths": 132},
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Closely in hepatic impairment"
        ],
        "adverseReactions": [
            "epistaxis and nasal irritation",
            "which are usually transient"
        ],
        "reference": "Harriet Lane 24e Ch.31, pp.1006–1008 (Fluticasone Preparations monograph; oesophagitis p.1007)"
    },
    {
        "id": "f-fluticasone-propionate-and-salmeterol-nebulizer",
        "name": "Fluticasone Propionate and Salmeterol",
        "drugClass": "and long-acting \u03b2 2 -adrenergic agonist",
        "category": "nebulizer",
        "indications": ["Asthma maintenance (inhaled corticosteroid + long-acting beta-agonist)"],
        "contraindications": [],
        "dosing": [
            { "value": 100, "unit": "mcg", "perKg": false, "route": "Inhaled (DPI)", "frequency": "One inhalation twice daily", "doseBasis": "fixed", "label": "Combination DPI (Advair Diskus 100/50) — age 4 yr and over, one inhalation BID, figure = fluticasone component only (HL starting strength; max 500/50 one inhalation BID at 12 yr and over)", "notes": "HL Advair Diskus without prior inhaled steroid: 4-11 yr start one inhalation BID of 100 mcg fluticasone + 50 mcg salmeterol; 12 yr and over start 100/50 or 250/50 one inhalation BID, max 500/50 one inhalation BID (p.1008). Figure shown is the fluticasone component per inhalation.", "minAgeMonths": 48 },
            { "value": 90, "unit": "mcg", "perKg": false, "route": "Inhaled (MDI)", "frequency": "Two inhalations twice daily", "doseBasis": "fixed", "label": "Combination MDI (Advair HFA 45/21) — age 12 yr and over, TWO inhalations BID, figure = fluticasone component only (HL starting strength; max two inhalations BID of 230/21)", "notes": "HL Advair HFA 12 yr and over: start TWO inhalations BID of 45 mcg fluticasone + 21 mcg salmeterol per inhalation (90 mcg fluticasone per dose, as shown), or 115/21 strength; max two inhalations BID of 230/21 (p.1008). 45 mcg is the per-puff strength, not the dose.", "minAgeMonths": 144 },
            { "value": 55, "unit": "mcg", "perKg": false, "route": "Inhaled (breath-activated)", "frequency": "One inhalation twice daily", "doseBasis": "fixed", "label": "Combination breath-activated inhaler (AirDuo 55/14) — age 12 yr and over, one inhalation BID, figure = fluticasone component only (HL starting strength; max 232/14 one inhalation BID)", "notes": "HL AirDuo RespiClick/Digihaler 12 yr and over: start one inhalation BID of 55 mcg fluticasone + 14 mcg salmeterol; max one inhalation BID of 232/14 (p.1008). Figure shown is the fluticasone component per inhalation.", "minAgeMonths": 144 }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.1008 (Fluticasone Propionate and Salmeterol monograph)"
    },
    {
        "id": "f-fluvoxamine-tablet",
        "name": "Fluvoxamine",
        "drugClass": "CR Antidepressant, selective serotonin reuptake inhibitor",
        "category": "tablet",
        "indications": ["Obsessive-compulsive disorder (OCD starting-dose rows)"],
        "contraindications": [],
        "dosing": [
                {
                    "route": "Oral",
                    "unit": "mg",
                    "perKg": false,
                    "doseBasis": "fixed",
                    "min": 12.5,
                    "max": 25,
                    "frequency": "Once nightly at bedtime (QHS); titrate every 7-14 days, divide BID only above 50 mg/day",
                    "label": "OCD starting dose — child 8 to under 12 yr, once nightly QHS (HL; max 200 mg/day)",
                    "notes": "HL OCD child 8-12 yr: start 12.5-25 mg PO once nightly (QHS), increase by 25 mg/day every 7-14 days; divide BID only when total exceeds 50 mg/day. Maximum 200 mg/day at 8-11 yr, 300 mg/day at 12 yr (Harriet Lane 24e p.1011).",
                    "minAgeMonths": 96,
                    "maxAgeMonths": 144,
                    "maxAgeExclusive": true,
                    "maxDailyDose_num": 200,
                    "maxDose": "200 mg/day"
                },
                {
                    "route": "Oral",
                    "unit": "mg",
                    "perKg": false,
                    "doseBasis": "fixed",
                    "min": 12.5,
                    "max": 25,
                    "frequency": "Once nightly at bedtime (QHS); titrate every 7-14 days, divide BID only above 50 mg/day",
                    "label": "OCD starting dose — child 12 to under 13 yr, once nightly QHS (HL; max 300 mg/day)",
                    "notes": "HL OCD child 8-12 yr: start 12.5-25 mg PO once nightly (QHS), increase by 25 mg/day every 7-14 days; divide BID only when total exceeds 50 mg/day. Maximum 200 mg/day at 8-11 yr, 300 mg/day at 12 yr (Harriet Lane 24e p.1011).",
                    "minAgeMonths": 144,
                    "maxAgeMonths": 156,
                    "maxAgeExclusive": true,
                    "maxDailyDose_num": 300,
                    "maxDose": "300 mg/day"
                },
                {
                    "route": "Oral",
                    "unit": "mg",
                    "perKg": false,
                    "doseBasis": "fixed",
                    "min": 25,
                    "max": 50,
                    "frequency": "Once nightly at bedtime (QHS); titrate every 7-14 days, divide BID only above 50 mg/day (larger dose at bedtime)",
                    "label": "OCD starting dose — adolescent 13 yr and over, once nightly QHS (HL; max 300 mg/day)", "maxSingleDose_num": 50,
                    "notes": "HL OCD adolescent: start 25-50 mg PO once nightly (QHS), increase by 25 mg/day every 7-14 days; divide BID (larger dose at bedtime) only when total exceeds 50 mg/day; maximum 300 mg/day (Harriet Lane 24e p.1011).",
                    "minAgeMonths": 156,
                    "maxDailyDose_num": 300,
                    "maxDose": "300 mg/day"
                }
            ],
        "metabolism": "Liver disease: caution, dose may need lowering (liver metabolises most of it). Caution also with serotonergic drugs: amphetamines, fentanyl, lithium, TCAs, tramadol, triptans, tryptophan.",
        "excretion": "",
        "monitoring": [
            "after dose changes; suicidal ideation/behavior following initiation therapy; watch for clinical worsening of depression"
        ],
        "adverseReactions": [
            "Prolongation of q\u2013t interval",
            "Serious arrhythmias"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1011 (Fluvoxamine monograph)"
    },
    {
        "id": "f-fomepizole-ivInfusion",
        "name": "Fomepizole",
        "drugClass": "for ethylene glycol or methanol toxicity",
        "category": "ivInfusion",
        "indications": ["Ethylene glycol poisoning (antidote)", "Methanol poisoning (antidote)"],
        "contraindications": [
            "allergy to any components; other pyrazole compounds"
        ],
        "dosing": [
            {
                "route": "IV infusion",
                "frequency": "Single loading dose",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 15,
                "label": "Loading — child 12 mo and over, ethylene glycol/methanol, not on dialysis (HL) — HL states no mg maximum — no structured cap",
                "minAgeMonths": 12,
                "notes": "Load 15 mg/kg IV over 30 min once, then maintenance below. Confirm indication and organ function in the current formulary before prescribing.",
                "doseBasis": "per-dose"
            },
            {
                "route": "IV infusion",
                "frequency": "Every 12 hours",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 10,
                "label": "Maintenance — child 12 mo and over, not on dialysis (first 4 doses, then 15 mg/kg q12h) — HL states no mg maximum — no structured cap",
                "minAgeMonths": 12,
                "notes": "10 mg/kg/dose IV every 12 hours x 4 doses, then 15 mg/kg/dose every 12 hours until level under 20 mg/dL and asymptomatic with normal pH. Confirm indication and organ function in the current formulary before prescribing.",
                "doseBasis": "per-dose"
            },
            {
                "route": "IV infusion",
                "frequency": "Every 4 hours during dialysis",
                "unit": "mg/kg",
                "perKg": true,
                "min": 10,
                "max": 20,
                "label": "Child/adolescent/adult HAEMODIALYSIS dosing only — q4h during dialysis (fomepizole is dialysed off) — HL states no mg maximum — no structured cap",
                "notes": "During haemodialysis give the scheduled dose every 4 hours, or a 10-20 mg/kg loading dose followed by 1-1.5 mg/kg/hr infusion, per toxicology advice. This q4h row must never be used in a patient not on dialysis. Confirm indication and organ function in the current formulary before prescribing.",
                "calculable": false,
                "doseBasis": "non-calculable"
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.1012 (Fomepizole monograph)"
    },
    {
        "id": "f-foscarnet-ivInfusion",
        "name": "Foscarnet",
        "drugClass": "Antiviral agent",
        "category": "ivInfusion",
        "indications": ["CMV disease/retinitis and acyclovir-resistant herpesvirus infection \u2014 IV induction/maintenance rows"],
        "contraindications": [],
        "dosing": [
            {
                "value": 180,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "IV infusion",
                "frequency": "Every 8-12 hours",
                "label": "Induction — infant/child/adolescent 1 mo and over (daily total, HL; HL states no mg maximum — no structured cap; NOT a single dose)",
                "minAgeMonths": 1,
                "notes": "Induction (daily total). 180 mg/kg/day IV infusion, Every 8-12 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "doseBasis": "per-day", "maxDailyDosePerKg_num": 180
            },
            {
                "min": 90,
                "max": 120,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "IV infusion",
                "frequency": "Once daily",
                "label": "PER DOSE — infant/child/adolescent 1 mo and over, maintenance (HL; HL states no mg maximum — no structured cap)",
                "minAgeMonths": 1,
                "notes": "Maintenance. 90–120 mg/kg/dose IV infusion, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "doseBasis": "per-dose", "maxDailyDosePerKg_num": 120
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "bronchospasm; chest pain; coughing; dyspnea; ecg abnormalities (q–t interval prolongation has reported); esophageal ulceration; gi disturbance; hallucinations; hypertension; neutropenia; Peripheral neuropathy; raise lfts; seizures",
            "Renal failure (adequate hydration",
            "Avoiding nephrotoxic medications may reduce risk)"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1013 (Foscarnet monograph)"
    },
    {
        "id": "f-ganciclovir-syrup",
        "name": "Ganciclovir",
        "drugClass": "Antiviral agent",
        "category": "ivInfusion",
        "indications": ["Congenital CMV (IV row)", "CMV treatment and maintenance (IV rows)", "CMV prevention in transplant recipients", "Herpetic keratitis (ophthalmic gel row)"],
        "contraindications": [
            "severe neutropenia (ANC <500/microliter); severe thrombocytopenia (platelets <25,000/microliter)"
        ],
        "dosing": [
            {
                "route": "IV",
                "frequency": "Every 12 hours",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 6,
                "label": "Congenital CMV IV — neonate/infant under 3 mo (HL; 12 mg/kg/day divided Q12 hr; IV figure, NOT an oral syrup dose) — HL states no mg maximum — no structured cap",
                "notes": "HL congenital CMV: 6 mg/kg/dose IV Q12 hr, then switch to valganciclovir by mouth, 6 months in all (p.1017). Infuse over at least 1 hour; never IM/SC. Adjust in renal failure; neutropenia monitoring. Maintenance for other CMV indications is the separate row below.",
                "doseBasis": "per-dose", "maxDailyDosePerKg_num": 12,
                "maxAgeMonths": 3, "maxAgeExclusive": true
            },
{"value": 5, "unit": "mg/kg/dose", "perKg": true, "route": "IV", "frequency": "Once daily, 7 days/week (or 6 mg/kg/dose once daily 5 days/week)", "doseBasis": "per-dose", "label": "PER DOSE — infant/child/adolescent over 3 mo, CMV maintenance IV (HL; IV figure listed under syrup entry — NOT an oral syrup dose) — HL states no mg maximum — no structured cap", "notes": "HL CMV maintenance, infant over 3 mo, child and adolescent: 5 mg/kg/dose IV once daily 7 days/week or 6 mg/kg/dose once daily 5 days/week, after induction (p.1017). Adjust in renal failure; neutropenia monitoring.", "minAgeMonths": 3, "minAgeExclusive": true, "maxDailyDosePerKg_num": 6},
            {
                "route": "IV",
                "frequency": "Every 12 hours",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 5,
                "label": "Induction IV — child over 3 months and adult (HL; 10 mg/kg/day divided Q12 hr; IV figure, NOT an oral syrup dose) — HL states no mg maximum — no structured cap",
                "notes": "HL induction (child over 3 mo and adult): 5 mg/kg/dose IV every 12 hours, 14-21 days for CMV infection (p.1017). IV figure listed under the syrup entry in the formulary — NOT an oral syrup dose. Maintenance is once daily (5 mg/kg 7 days/wk or 6 mg/kg 5 days/wk) \u2014 a different regimen, not this row. Confirm indication and organ function in the current formulary before prescribing.",
                "doseBasis": "per-dose", "maxDailyDosePerKg_num": 10,
                "minAgeMonths": 3,
                "minAgeExclusive": true
            }
        ,
{"value": 5, "unit": "mg/kg/dose", "perKg": true, "route": "IV", "frequency": "Every 12 hours x 5-7 days (transplant prevention induction)", "doseBasis": "per-dose", "label": "PER DOSE \u2014 child over 3 mo and adult, CMV transplant-prevention induction IV (HL; 10 mg/kg/day divided Q12 hr; IV figure, NOT an oral syrup dose) \u2014 HL states no mg maximum \u2014 no structured cap", "minAgeMonths": 3, "minAgeExclusive": true, "maxDailyDosePerKg_num": 10, "notes": "HL CMV prophylaxis after transplant (children/adults): induction 10 mg/kg/day IV divided Q12 hr for 5-7 days, then maintenance (next row) for 100-120 days posttransplant (p.1017). Same figure as CMV-infection induction, shorter duration. Renal adjustment, neutropenia monitoring."},
{"value": 5, "unit": "mg/kg/dose", "perKg": true, "route": "IV", "frequency": "Once daily, 7 days/week (or 6 mg/kg/dose once daily 5 days/week) for 100-120 days posttransplant", "doseBasis": "per-dose", "label": "PER DOSE \u2014 child over 3 mo and adult, CMV transplant-prevention maintenance IV (HL; IV figure, NOT an oral syrup dose) \u2014 HL states no mg maximum \u2014 no structured cap", "minAgeMonths": 3, "minAgeExclusive": true, "maxDailyDosePerKg_num": 6, "notes": "HL prevention of CMV in transplant recipients: IV maintenance 5 mg/kg/dose once daily 7 days/week or 6 mg/kg/dose once daily 5 days/week for 100-120 days posttransplant, after 5-7 day induction (p.1017). Renal adjustment, neutropenia monitoring."},
{"value": 1, "unit": "drop/dose", "perKg": false, "route": "Ophthalmic gel 0.15% (affected eye)", "frequency": "5 times daily (about every 3 hr while awake) until ulcer healed, then three times daily x 7 days", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 2 yr and over, herpetic keratitis ophthalmic gel (HL; NOT an oral syrup dose)", "minAgeMonths": 24, "maxSingleDose_num": 1, "notes": "HL herpetic keratitis (ophthalmic gel/drops), 2 yr and over/adult: 1 drop in the affected eye(s), 5x/day (about Q3 hr while awake) until corneal ulcer healed, then 1 drop TID x 7 days (p.1018). Ophthalmic preparation only \u2014 not systemic ganciclovir."}
],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "femalemale infertility"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1017 (Ganciclovir monograph)"
    },
    {
        "id": "f-gatifloxacin-ivInfusion",
        "name": "Gatifloxacin",
        "drugClass": "Antibiotic, quinolone",
        "category": "topical",
        "indications": ["Bacterial conjunctivitis (ophthalmic)"],
        "contraindications": [],
        "dosing": [
            {
                "unit": "drop",
                "perKg": false,
                "calculable": false,
                "doseBasis": "non-calculable",
                "route": "Ophthalmic",
                "label": "Eye drops \u2014 per product directions",
                "notes": "Gatifloxacin in this formulary is ophthalmic solution: instil drops per product directions for bacterial conjunctivitis. Not an oral dose. Confirm indication, age/weight band and organ function in the current formulary before prescribing."
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.1018 (Gatifloxacin monograph)"
    },
    {
        "id": "f-glucagon-hcl-ivInfusion",
        "name": "Glucagon HCl",
        "drugClass": "Antihypoglycemic agent",
        "category": "ivInfusion",
        "indications": ["Hypoglycaemia (rescue treatment)"],
        "contraindications": [
            "Insulinoma, pheochromocytoma, glucagonoma",
            "History of hypersensitivity to glucagon",
            "Components"
        ],
        "dosing": [
            {
                "min": 0.02,
                "max": 0.03,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "IM/SC/IV",
                "notes": "Under 20 kg: 0.5 mg/dose or 0.02-0.03 mg/kg/dose IM/IV/SC Q15-20 min PRN; 20 kg and over: 1 mg/dose (Harriet Lane 24e p.1020).",
                "doseBasis": "per-dose",
                "frequency": "Every 15-20 minutes PRN", "maxSingleDose_num": 0.5, "maxDose": "0.5 mg/dose",
                "label": "PER DOSE — neonate/infant/child under 20 kg hypoglycaemia (HL)",
                "maxWeightKg": 20,
                "maxWeightExclusive": true
            },
            {
                "value": 1,
                "unit": "mg/dose",
                "perKg": false,
                "route": "IM/SC/IV",
                "notes": "HL hypoglycaemia injectable (p.1020): child 20 kg and over and adult 1 mg/dose IM/IV/SC Q15-20 min PRN; under 20 kg is 0.5 mg/dose (or 0.02-0.03 mg/kg/dose) — row above. Do not delay glucose infusion.",
                "doseBasis": "fixed",
                "frequency": "Every 15-20 minutes PRN",
                "maxSingleDose_num": 1, "maxDose": "1 mg/dose",
                "label": "PER DOSE — neonate/infant/child/adolescent/adult, 20 kg and over, hypoglycaemia 1 mg/dose (HL child 20 kg and over and adult figure)",
                "minWeightKg": 20
            },
            {
                "value": 3,
                "unit": "mg",
                "perKg": false,
                "route": "Intranasal",
                "frequency": "Single intranasal dose; may repeat once after 15 minutes if no response",
                "notes": "HL p.1020: intranasal glucagon 3 mg (1 actuation) into one nostril x1 at 4 yr and over; no effect at 15 min: one extra 3 mg dose allowed. Nasal powder only — NOT IM/SC/IV (Harriet Lane 24e p.1020).",
                "doseBasis": "fixed", "maxSingleDose_num": 3, "maxDose": "3 mg/dose",
                "label": "Nasal glucagon 3 mg intranasal — age 4 yr and over", "minAgeMonths": 48
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "nausea",
            "vomiting",
            "urticaria",
            "respiratory distress"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1020 (Glucagon HCL monograph)"
    },
    {
        "id": "f-glycerin-syrup",
        "name": "Glycerin",
        "drugClass": "Osmotic laxative",
        "category": "syrup",
        "indications": ["Constipation (rectal suppository/enema)"],
        "contraindications": [
            "TID\u2013QID"
        ],
        "dosing": [
            {
                "route": "Rectal",
                "frequency": "Once daily as needed",
                "label": "Rectal suppository/enema \u2014 age-banded (not oral)",
                "notes": "Glycerin is rectal only: neonate 0.5 mL/kg/dose rectal solution or sliver of infant suppository; child <6 yr 2-5 mL or 1 infant/pediatric suppository; >6 yr-adult 5-15 mL or 1 adult suppository, once daily as needed. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "mL",
                "perKg": false,
                "calculable": false,
                "doseBasis": "non-calculable"
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "rectal irritation",
            "abdominal pain",
            "bloating",
            "dizziness"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1021 (Glycerin monograph)"
    },
    {
        "id": "f-granisetron-syrup",
        "name": "Granisetron",
        "drugClass": "Antiemetic agent, 5-HT 3 antagonist",
        "category": "syrup",
        "indications": ["Chemotherapy-induced nausea and vomiting prevention/treatment (IV and oral rows)", "Postoperative / radiation-induced nausea and vomiting (monograph uses)"],
        "contraindications": [],
        "dosing": [
            {
                "min": 10,
                "max": 20,
                "unit": "mcg/kg/dose",
                "perKg": true,
                "route": "IV",
                "frequency": "15-60 min before chemotherapy; may repeat 2-3 times at \u226510-min intervals after chemotherapy (within 24 hr)",
                "notes": "IV child 2 yr and over: 10-20 mcg/kg/dose 15-60 min before chemotherapy, may repeat 2-3 times at \u226510-min intervals following chemotherapy (within 24 hr); max 3 mg/dose or 9 mg/day (Harriet Lane 24e p.1022).",
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 2 yr and over IV antiemetic (HL figure is IV; NOT a syrup dose)",
                "minAgeMonths": 24,
                "maxSingleDose_num": 3000,
                "maxDailyDose_num": 9000,
                "maxDose": "3000 mcg/dose"
            },
            {
                "value": 40,
                "unit": "mcg/kg/dose",
                "perKg": true,
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "HL infant/child/adolescent PO 40 mcg/kg/dose BID for moderately/low emetogenic chemotherapy, first dose 1 hr before chemotherapy (Harriet Lane 24e p.1022). HL states NO paediatric PO maximum; the 1000 mcg/dose and 2000 mcg/day caps on this row are DERIVED from the HL adult PO ceiling of 2 mg/24 hr as a safety limit, not an HL paediatric figure - a deliberate, labelled derivation.",
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child/adolescent 1 mo and over, oral antiemetic BID (HL figure; cap DERIVED from HL adult PO ceiling 2 mg/day - HL states no paediatric PO maximum)",
                "maxSingleDose_num": 1000,
                "maxDailyDose_num": 2000,
                "maxDose": "1000 mcg/dose",
                "minAgeMonths": 1
            }
        ],
        "formulations": [
            "Tabs: 1 mg"
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "hypertension",
            "hypotension",
            "progressive ileus",
            "gastric distention",
            "arrhythmias",
            "agitation",
            "insomnia"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1022 (Granisetron monograph)"
    },
    {
        "id": "f-griseofulvin-syrup",
        "name": "Griseofulvin",
        "drugClass": "Griseofulvin Microsize",
        "category": "syrup",
        "indications": ["Dermatophyte (tinea) fungal infections — microsize and ultramicrosize rows"],
        "contraindications": [],
        "dosing": [
            {
                "min": 20,
                "max": 25,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Once daily to twice daily",
                "notes": "Daily total — NOT a single dose. 20–25 mg/kg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child over 2 yr microsize 20-25 mg/kg/day, max 1 g/day (p.1023).",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child over 2 yr/adolescent, microsize divided once daily-BID (HL; max 1 g/day)",
                "minAgeMonths": 24,
                "minAgeExclusive": true,
                "maxDailyDose_num": 1000,
                "maxDose": "1000 mg/day"
            },
            {
                "min": 10,
                "max": 15,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Once daily to twice daily",
                "notes": "Daily total — NOT a single dose. 10–15 mg/kg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child over 2 yr ultramicrosize 10-15 mg/kg/day, max 750 mg/day (p.1023).",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child over 2 yr/adolescent, ultramicrosize divided once daily-BID (HL; max 750 mg/day)",
                "minAgeMonths": 24,
                "minAgeExclusive": true,
                "maxDailyDose_num": 750,
                "maxDose": "750 mg/day"
            }
        ],
        "formulations": [
            "Tabs: 500 mg",
            
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Monitor hematologic, renal, and hepatic function"
        ],
        "adverseReactions": [
            "leukopenia",
            "rash",
            "headache",
            "paresthesias",
            "GI symptoms"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1023 (Griseofulvin monograph)"
    },
    {
        "id": "f-guanfacine-tablet",
        "name": "Guanfacine",
        "drugClass": "α2-adrenergic agonist",
        "category": "tablet",
        "indications": ["Attention-deficit/hyperactivity disorder"],
        "contraindications": [],
        "dosing": [
{"route": "Oral (immediate-release)", "frequency": "Once nightly at bedtime (QHS) starting dose", "unit": "mg", "perKg": false, "value": 0.5, "doseBasis": "fixed", "label": "ADHD immediate-release starting dose — age 6 yr and over/adolescent, 45 kg and under (HL; HL weight-banded max 2 mg/day at 27-40.5 kg, 3 mg/day at 40.5-45 kg — no single structured cap on this combined row)", "minAgeMonths": 72, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxWeightKg": 45, "notes": "HL immediate-release, 6 yr and over and adolescent, 45 kg and under: start 0.5 mg QHS; increase every 3-4 days by 0.5 mg/24 hr by increasing frequency to BID/TID/QID. Max 2 mg/24 hr at 27-40.5 kg, 3 mg/24 hr at 40.5-45 kg (Harriet Lane 24e p.1024). Extended-release starting dose is different - see ER row."},
{"route": "Oral (immediate-release)", "frequency": "Once nightly at bedtime (QHS) starting dose", "unit": "mg", "perKg": false, "value": 1, "doseBasis": "fixed", "label": "ADHD immediate-release starting dose — age 6 yr and over/adolescent, over 45 kg (HL)", "minAgeMonths": 72, "maxAgeMonths": 216, "maxAgeExclusive": true, "minWeightKg": 45, "minWeightExclusive": true, "maxDailyDose_num": 4, "maxDose": "4 mg/day", "notes": "HL immediate-release over 45 kg: start 1 mg QHS; increase every 3-4 days by 1 mg/24 hr by increasing frequency to BID/TID/QID, max 4 mg/24 hr (Harriet Lane 24e p.1024)."},
{"route": "Oral (extended-release)", "frequency": "Once daily (Q24 hr) starting dose", "unit": "mg", "perKg": false, "value": 1, "doseBasis": "fixed", "label": "ADHD extended-release starting dose — age 6-12 yr (HL; max 4 mg/day)", "minAgeMonths": 72, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDose_num": 4, "maxDose": "4 mg/day", "notes": "HL extended-release 6-12 yr: start 1 mg Q24 hr; increase by at most 1 mg/week to max 4 mg/24 hr as monotherapy (also max 4 mg/24 hr adjunctive with psychostimulants) (Harriet Lane 24e p.1024). Do not convert IR to ER mg-for-mg; do not stop abruptly."},
{"route": "Oral (extended-release)", "frequency": "Once daily (Q24 hr) starting dose", "unit": "mg", "perKg": false, "value": 1, "doseBasis": "fixed", "label": "ADHD extended-release starting dose — age 13-17 yr (HL; max 7 mg/day monotherapy)", "minAgeMonths": 156, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 7, "maxDose": "7 mg/day", "notes": "HL extended-release 13-17 yr: start 1 mg Q24 hr; increase by at most 1 mg/week to max 7 mg/24 hr as monotherapy (max 4 mg/24 hr adjunctive with psychostimulants) (Harriet Lane 24e p.1024). Do not convert IR to ER mg-for-mg; do not stop abruptly."}
],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "Rebound hypertension)",
            "When stopping, cut by at most 1 mg every 3-7 days"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1024 (Guanfacine monograph)"
    },
    {
        "id": "f-haloperidol-syrup",
        "name": "Haloperidol",
        "drugClass": "Decanoate",
        "category": "syrup",
        "indications": ["Psychosis", "Acute agitation (rows in this entry)"],
        "contraindications": [
            "comas; Lewy body dementia; Parkinson disease; severe toxic CNS depression"
        ],
        "dosing": [
            {
                "min": 0.25,
                "max": 0.5,
                "unit": "mg/day",
                "perKg": false,
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Daily total — NOT a single dose. 0.25–0.5 mg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Daily total — age/indication titration, specialist (see notes)",
                "calculable": false
            },
            { "value": 0.5, "unit": "mg/day", "perKg": false, "route": "Oral", "frequency": "Divided BID-TID (daily total)", "doseBasis": "per-day", "label": "DAILY TOTAL — child 3-12 yr oral initial dose divided BID-TID (HL limited data; NOT a single dose)", "notes": "HL haloperidol child 3-12 yr PO initial 0.5 mg/24 hr divided BID-TID; increase by 0.25-0.5 mg/24 hr every 5-7 days PRN; benefit not expected beyond 6 mg/24 hr (p.1025). Indication maintenance: agitation 0.01-0.03 mg/kg/24 hr once daily; psychosis 0.05-0.15 mg/kg/24 hr divided BID-TID; Tourette 0.05-0.075 mg/kg/24 hr divided BID-TID. The 0.5-2 mg/dose figure is the IM acute-agitation dose, not an oral dose.", "minAgeMonths": 36, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDose_num": 6, "maxDose": "6 mg/day" },
            {"min": 0.5, "max": 2, "unit": "mg/dose", "perKg": false, "route": "IM", "frequency": "Acute agitation: may repeat every 20-30 min PRN to the daily maximum", "doseBasis": "fixed", "label": "IM acute agitation — child 3-12 yr, 40 kg or under (HL limited data; max 6 mg/day)", "notes": "HL child 3-12 yr IM (lactate) acute agitation 0.5-2 mg/dose, may repeat Q20-30 min up to the weight-specific daily maximum: 6 mg/24 hr at 40 kg or under, 15 mg/24 hr over 40 kg (p.1025). This row is capped at 6 mg/day. Specialist use; QT prolongation risk.", "minAgeMonths": 36, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxWeightKg": 40, "maxSingleDose_num": 2, "maxDailyDose_num": 6, "maxDose": "6 mg/day"},
{"min": 0.5, "max": 2, "unit": "mg/dose", "perKg": false, "route": "IM", "frequency": "Acute agitation: may repeat every 20-30 min PRN to the daily maximum", "doseBasis": "fixed", "label": "IM acute agitation — child 3-12 yr, over 40 kg (HL limited data; max 15 mg/day)", "notes": "HL child 3-12 yr IM (lactate) acute agitation 0.5-2 mg/dose, may repeat Q20-30 min up to the weight-specific daily maximum: 15 mg/24 hr over 40 kg, 6 mg/24 hr at 40 kg or under (p.1025). Specialist use; QT prolongation risk.", "minAgeMonths": 36, "maxAgeMonths": 156, "maxAgeExclusive": true, "minWeightKg": 40, "minWeightExclusive": true, "maxSingleDose_num": 2, "maxDailyDose_num": 15, "maxDose": "15 mg/day"},
{"min": 2, "max": 5, "unit": "mg/dose", "perKg": false, "route": "IM", "frequency": "Acute agitation: repeat in 1 hr PRN; psychosis: every 4-8 hours PRN (daily maximum applies)", "doseBasis": "fixed", "label": "IM acute agitation/psychosis — adolescent over 12 yr (156-mo gate; child rows run through the 12th year), 40 kg or under (HL limited data; max 6 mg/day)", "notes": "HL over 12 yr: acute agitation 2-5 mg/dose IM (lactate), repeat in 1 hr PRN; psychosis 2-5 mg/dose IM Q4-8 hr PRN; maximum 6 mg/24 hr at 40 kg or under, 15 mg/24 hr over 40 kg (p.1025). This row is capped at 6 mg/day. Specialist use; QT prolongation risk.", "minAgeMonths": 156, "maxWeightKg": 40, "maxSingleDose_num": 5, "maxDailyDose_num": 6, "maxDose": "6 mg/day"},
{"min": 2, "max": 5, "unit": "mg/dose", "perKg": false, "route": "IM", "frequency": "Acute agitation: repeat in 1 hr PRN; psychosis: every 4-8 hours PRN (daily maximum applies)", "doseBasis": "fixed", "label": "IM acute agitation/psychosis — adolescent over 12 yr (156-mo gate; child rows run through the 12th year), over 40 kg (HL limited data; max 15 mg/day)", "notes": "HL over 12 yr: acute agitation 2-5 mg/dose IM (lactate), repeat in 1 hr PRN; psychosis 2-5 mg/dose IM Q4-8 hr PRN; maximum 15 mg/24 hr over 40 kg, 6 mg/24 hr at 40 kg or under (p.1025). Specialist use; QT prolongation risk.", "minAgeMonths": 156, "minWeightKg": 40, "minWeightExclusive": true, "maxSingleDose_num": 5, "maxDailyDose_num": 15, "maxDose": "15 mg/day"},
{"min": 1, "max": 6, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Single dose; may repeat in 1 hr PRN to the daily maximum (acute agitation)", "doseBasis": "fixed", "label": "Oral acute agitation — adolescent over 12 yr (156-mo gate; child rows run through the 12th year), 40 kg or under (HL 1-15 mg/dose capped by the 6 mg/day maximum at this weight)", "notes": "HL over 12 yr acute agitation 1-15 mg/dose PO, repeat in 1 hr PRN, BUT maximum 6 mg/24 hr at 40 kg or under (15 mg/24 hr over 40 kg) (p.1025) — so at this weight a single dose must not exceed 6 mg and the headline range here is 1-6 mg. Psychosis oral dosing is 1-15 mg/24 hr divided BID-TID (daily total, not per dose). Specialist use; QT prolongation risk.", "minAgeMonths": 156, "maxWeightKg": 40, "maxSingleDose_num": 6, "maxDailyDose_num": 6, "maxDose": "6 mg/day"},
{"min": 1, "max": 15, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Single dose; may repeat in 1 hr PRN to the daily maximum (acute agitation)", "doseBasis": "fixed", "label": "Oral acute agitation — adolescent over 12 yr (156-mo gate; child rows run through the 12th year), over 40 kg (HL limited data; max 15 mg/day)", "notes": "HL over 12 yr acute agitation: 1-15 mg/dose PO, repeat in 1 hr PRN; maximum 15 mg/24 hr over 40 kg, 6 mg/24 hr at 40 kg or under (p.1025). Psychosis oral dosing is 1-15 mg/24 hr divided BID-TID (daily total, not per dose). Specialist use; QT prolongation risk.", "minAgeMonths": 156, "minWeightKg": 40, "minWeightExclusive": true, "maxSingleDose_num": 15, "maxDailyDose_num": 15, "maxDose": "15 mg/day"}
        ],
        "formulations": [
            
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "watch encephalopathic syndrome when used combination lithium"
        ],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.1025 (Haloperidol monograph)"
    },
    {
        "id": "f-heparin-sodium-ivInfusion",
        "name": "Heparin Sodium",
        "drugClass": "Anticoagulant",
        "category": "syrup",
        "indications": [
            "DVT or PE prophylaxis"
        ],
        "contraindications": [
            "Active major bleeding, known or suspected hit",
            "Concurrent epidural therapy"
        ],
        "dosing": [
            {
                "unit": "application",
                "perKg": false,
                "route": "IV/SC",
                "notes": "Heparin sodium dosing is indication- and protocol-specific (loading, infusion, prophylaxis); use the protocol dose, not a topical application. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "doseBasis": "non-calculable",
                "calculable": false,
                "label": "Anticoagulant \u2014 indication-specific protocol dosing"
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.1026 (Heparin Sodium monograph)"
    },
    {
        "id": "f-hyaluronidase-ivInfusion",
        "name": "Hyaluronidase",
        "drugClass": "Amphadase, Hylenex, and Vitrase Antidote, extravasation",
        "category": "syrup",
        "indications": ["Extravasation antidote / dispersion of injected drugs"],
        "contraindications": [
            "dopamine α -agonist extravasation allergy respective product sources (bovine ovine)"
        ],
        "dosing": [
            {
                "unit": "application",
                "perKg": false,
                "route": "Ophthalmic/SC (preparation-specific)",
                "notes": "application Ophthalmic/SC (preparation-specific). Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "doseBasis": "non-calculable",
                "calculable": false, "label": "Non-calculable — see notes"
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "urticaria"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1027 (Hyaluronidase monograph)"
    },
    {
        "id": "f-hydralazine-hydrochloride-tablet",
        "name": "Hydralazine Hydrochloride",
        "drugClass": "Antihypertensive, vasodilator",
        "category": "tablet",
        "indications": ["Acute severe hypertension (IM/IV row)", "Hypertension (oral rows)"],
        "contraindications": [],
        "dosing": [
{"route": "IM/IV", "frequency": "Every 4-6 hours PRN", "unit": "mg/kg/dose", "perKg": true, "min": 0.1, "max": 0.2, "doseBasis": "per-dose", "label": "PER DOSE — child IM/IV acute severe hypertension (HL initial range; usual range in notes) (age: at least 1 mo)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 20, "maxDose": "20 mg/dose", "notes": "HL child acute severe hypertension: 0.1-0.2 mg/kg/dose IM or IV Q4-6 hr PRN, max 20 mg/dose; usual IV/IM range 0.2-0.6 mg/kg/dose Q4-6 hr (Harriet Lane 24e p.1028)."},
{"route": "Oral", "frequency": "Every 12 hours (Q12 hr division)", "unit": "mg/kg/day", "perKg": true, "min": 0.75, "max": 1, "doseBasis": "per-day", "label": "DAILY TOTAL — infant/child 1 mo and over, oral starting dose divided Q12 hr (HL Q6-12 hr; max initial 10 mg/dose, daily ceiling 20 mg/day at Q12 hr; NOT a single dose)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 10, "maxDailyDose_num": 20, "maxDose": "20 mg/day", "notes": "HL infant/child chronic hypertension start 0.75-1 mg/kg/24 hr PO divided Q6-12 hr, max initial 10 mg/dose (Harriet Lane 24e p.1028). This Q12 hr row caps the daily total at 20 mg/day so no divided dose exceeds 10 mg; use the Q6 hr row if dividing 4 times daily. Daily total, not a single dose."},
{"route": "Oral", "frequency": "Every 6 hours (Q6 hr division)", "unit": "mg/kg/day", "perKg": true, "min": 0.75, "max": 1, "doseBasis": "per-day", "label": "DAILY TOTAL — infant/child 1 mo and over, oral starting dose divided Q6 hr (HL Q6-12 hr; max initial 10 mg/dose, daily ceiling 40 mg/day at Q6 hr; NOT a single dose)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 10, "maxDailyDose_num": 40, "maxDose": "40 mg/day", "notes": "HL infant/child chronic hypertension start 0.75-1 mg/kg/24 hr PO divided Q6-12 hr, max initial 10 mg/dose (Harriet Lane 24e p.1028). This Q6 hr row caps the daily total at 40 mg/day so no divided dose exceeds 10 mg; use the Q12 hr row if dividing twice daily. Daily total, not a single dose."},
{"route": "Oral", "frequency": "Every 6-12 hours", "unit": "mg/kg/day", "perKg": true, "min": 1, "max": 3, "doseBasis": "per-day", "label": "DAILY TOTAL — infant/child 1 mo and over, oral titrated range divided Q6-12 hr (HL; NOT a single dose)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 200, "maxDose": "200 mg/day", "notes": "HL increase over 3-4 wk to max 5 mg/kg/24 hr (infants), 7.5 mg/kg/24 hr (children), or 200 mg/24 hr (Harriet Lane 24e p.1028). Daily total, not a single dose."}
],
        "formulations": [
            "Tabs: 10, 25, 50, 100 mg"
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "reflex tachycardia",
            "palpitations",
            "dizziness",
            "headaches",
            "GI discomfort"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1028 (Hydralazine Hydrochloride monograph)"
    },
    {
        "id": "f-hydrochlorothiazide-syrup",
        "name": "Hydrochlorothiazide",
        "drugClass": "Diuril and Microzide Diuretic, thiazide B/",
        "category": "syrup",
        "indications": ["Oedema (thiazide diuretic rows)", "Hypertension (monograph use)"],
        "contraindications": [],
        "dosing": [
            {
                "min": 1,
                "max": 3,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Once daily to twice daily",
                "notes": "Daily total — NOT a single dose. 1–3 mg/kg/day Oral, Once daily to twice daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL neonate/infant under 6 mo 1-3 mg/kg/day, max 37.5 mg/day (p.1028).",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — neonate/infant under 6 mo, divided once daily-BID (HL; max 37.5 mg/day)",
                "maxAgeMonths": 6,
                "maxAgeExclusive": true,
                "maxDailyDose_num": 37.5,
                "maxDose": "37.5 mg/day"
            },
            {
                "min": 1,
                "max": 2,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Once daily to twice daily",
                "notes": "Daily total — NOT a single dose. 1–2 mg/kg/day Oral, Once daily to twice daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL 6 mo and over 1-2 mg/kg/day with age maxima 37.5 mg/day under 2 yr, 100 mg/day 2-12 yr, 200 mg/day adolescent (p.1028).",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 6 mo to under 2 yr, divided once daily-BID (HL; max 37.5 mg/day)",
                "minAgeMonths": 6,
                "maxAgeMonths": 24,
                "maxAgeExclusive": true,
                "maxDailyDose_num": 37.5,
                "maxDose": "37.5 mg/day"
            },
            {
                "value": 37.5,
                "unit": "mg/day",
                "perKg": false,
                "route": "Oral",
                "notes": "Daily total — NOT a single dose. 37.5 mg/day Oral. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Daily total — age/weight-banded maximum (see notes)",
                "calculable": false
            },
            {
                "min": 1,
                "max": 2,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Once daily to twice daily",
                "notes": "Daily total — NOT a single dose. 1–2 mg/kg/day Oral, Once daily to twice daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL 6 mo and over 1-2 mg/kg/day with age maxima 37.5 mg/day under 2 yr, 100 mg/day 2-12 yr, 200 mg/day adolescent (p.1028).",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 2-12 yr (through 12th year, to under 13 yr), divided once daily-BID (HL; max 100 mg/day)",
                "minAgeMonths": 24,
                "maxAgeMonths": 156,
                "maxAgeExclusive": true,
                "maxDailyDose_num": 100,
                "maxDose": "100 mg/day"
            },
            {
                "min": 1,
                "max": 2,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Once daily to twice daily",
                "notes": "Daily total — NOT a single dose. 1–2 mg/kg/day Oral, Once daily to twice daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL 6 mo and over 1-2 mg/kg/day with age maxima 37.5 mg/day under 2 yr, 100 mg/day 2-12 yr, 200 mg/day adolescent (p.1028).",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — adolescent 13 yr and over (HL adolescent; through age 12 yr the child 100 mg cap applies), divided once daily-BID (HL; max 200 mg/day)",
                "minAgeMonths": 156,
                "maxDailyDose_num": 200,
                "maxDose": "200 mg/day"
            }
        ],
        "formulations": [
            
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "fluidelectrolyte imbalanceshyperuricemia"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1028 (Hydrochlorothiazide monograph)"
    },
    {
        "id": "f-hydromorphone-hcl-syrup",
        "name": "Hydromorphone HCl",
        "drugClass": "Narcotic, analgesic",
        "category": "syrup",
        "indications": ["Moderate-to-severe pain (opioid analgesia)"],
        "contraindications": [],
        "dosing": [
            {
                "value": 0.015,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "IV",
                "frequency": "Every 3-6 hours PRN",
                "notes": "Child under 50 kg: IV 0.015 mg/kg/dose Q3-6 hr PRN (Harriet Lane 24e p.1030). Opioid - titrate, naloxone available.",
                "doseBasis": "per-dose",
                "label": "PER DOSE — child under 50 kg IV analgesia (HL; HL states no mg maximum for this IV row — no structured cap) (age: at least 1 mo)",
                "minAgeMonths": 1,
                "maxWeightKg": 50,
                "maxWeightExclusive": true
            },
            {
                "min": 0.03,
                "max": 0.08,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "Oral",
                "frequency": "Every 3-4 hours PRN",
                "maxDose": "5 mg/dose",
                "notes": "Child under 50 kg: PO 0.03-0.08 mg/kg/dose Q3-4 hr PRN, max 5 mg/dose (Harriet Lane 24e p.1030).",
                "maxSingleDose_num": 5,
                "adultMaxDose_num": 5,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child under 50 kg oral analgesia (HL) (age: at least 1 mo)",
                "minAgeMonths": 1,
                "maxWeightKg": 50,
                "maxWeightExclusive": true
            },
            {
                "min": 0.2,
                "max": 0.6,
                "unit": "mg/dose",
                "perKg": false,
                "route": "IV",
                "frequency": "Every 2-4 hours",
                "notes": "0.2–0.6 mg/dose IV, Every 2-4 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Opioid — weight-based in children; fixed range is adult (see notes)",
                "calculable": false
            }
        ],
        "formulations": [
            
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.1030 (Hydromorphone HCL monograph)"
    },
    {
        "id": "f-hydroxychloroquine-sulfate-syrup",
        "name": "Hydroxychloroquine Sulfate",
        "drugClass": "Antimalarial, antirheumatic agent",
        "category": "syrup",
        "indications": ["Systemic lupus erythematosus / rheumatic disease", "Malaria prophylaxis", "Malaria treatment"],
        "contraindications": [
            "Psoriasis, porphyria, retinal or visual field changes",
            "4-aminoquinoline hypersensitivity"
        ],
        "dosing": [
{"route": "Oral", "frequency": "Once weekly", "unit": "mg/kg/dose", "perKg": true, "value": 5, "doseBasis": "per-dose", "label": "PER DOSE — child malaria prophylaxis, once weekly (HL base; max 310 mg/dose) (age: at least 1 yr)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 310, "maxDose": "310 mg/dose", "notes": "HL child malaria prophylaxis 5 mg/kg/dose PO once weekly, max 310 mg (all doses as hydroxychloroquine base); start 2 wk before exposure, continue 4 wk after leaving endemic area (Harriet Lane 24e p.1031)."},
{"route": "Oral", "frequency": "Single first dose, then 5 mg/kg/dose schedule in notes", "unit": "mg/kg/dose", "perKg": true, "value": 10, "doseBasis": "per-dose", "label": "PER DOSE — child malaria treatment, first dose (HL base; max 620 mg/dose) (age: at least 1 yr)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 620, "maxDose": "620 mg/dose", "notes": "HL child acute uncomplicated malaria: 10 mg/kg/dose (max 620 mg) PO once, then 5 mg/kg/dose (max 310 mg) 6 hr later, then 5 mg/kg/dose Q24 hr x 2 starting 24 hr after the first dose (Harriet Lane 24e p.1031). Consult ID/Red Book for treatment."},
{"route": "Oral", "frequency": "Once daily to twice daily", "unit": "mg/kg/day", "perKg": true, "min": 3.1, "max": 5, "doseBasis": "per-day", "label": "DAILY TOTAL — child SLE/rheumatic disease, daily total divided once daily-BID (HL base; max 310 mg/day; NOT a single dose) (age: at least 1 yr)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 310, "maxDose": "310 mg/day", "notes": "HL SLE (limited data) child 3.1-5 mg/kg/24 hr (base) PO divided once daily-BID, max 310 mg/24 hr (Harriet Lane 24e p.1031). Dose on ideal body weight; baseline ocular exam within first year of long-term therapy. Daily total, not a single dose."}
],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "headaches",
            "myopathy",
            "GI disturbances",
            "skin and mucosal pigmentation",
            "agranulocytosis",
            "visual disturbances",
            "increased digoxin serum levels"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1031 (Hydroxychloroquine Sulfate monograph)"
    },
    {
        "id": "f-imipenem-and-cilastatin-ivInfusion",
        "name": "Imipenem and Cilastatin",
        "drugClass": "Antibiotic, carbapenem",
        "category": "ivInfusion",
        "indications": ["Serious bacterial infections (susceptible organisms)"],
        "contraindications": [],
        "dosing": [
            {
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "IV",
                "frequency": "Every 12 hours",
                "notes": "HL neonatal imipenem/cilastatin: 50 mg/kg/day divided Q12 hr under 7 days, 75 divided Q8 hr from 7 days; not recommended for neonatal CNS infection (p.1034).",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — neonate 1 mo and under, PNA-banded table (see notes; not calculable from one row)",
                "calculable": false,
                "maxAgeMonths": 1,
                "min": 50,
                "max": 75
            },
            {
                "value": 75,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "IV",
                "frequency": "Every 8 hours",
                "notes": "HL neonatal imipenem/cilastatin by postnatal age (p.1034).",
                "doseBasis": "non-calculable",
                "label": "DAILY TOTAL — neonate 1 mo and under, PNA-banded table (see notes; not calculable from one row)",
                "calculable": false,
                "maxAgeMonths": 1
            },
            {
                "value": 100,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "IV",
                "frequency": "Every 6 hours",
                "notes": "Daily total — NOT a single dose. HL child 4 wk-3 mo: 100 mg/kg/day IV divided Q6 hr (Harriet Lane 24e p.1034). Neonates under 4 wk use the PNA-banded rows above; over 3 mo use the 60-100 mg/kg/day row below.",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — infant 4 wk to 3 mo, divided Q6 hr (HL; NOT a single dose)",
                "minAgeMonths": 1, "maxAgeMonths": 3
            },
            {
                "value": 100,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "IV",
                "frequency": "Every 6 hours",
                "notes": "Daily total — NOT a single dose. 100 mg/kg/day IV, Every 6 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child over 3 mo 60-100 mg/kg/day divided Q6 hr, max 4 g/day; 4 wk-3 mo is 100 mg/kg/day (p.1034).",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child over 3 mo, divided Q6 hr (HL; max 4 g/day; NOT a single dose)",
                "min": 60,
                "max": 100,
                "minAgeMonths": 3,
                "minAgeExclusive": true,
                "maxDailyDose_num": 4000,
                "maxDose": "4000 mg/day"
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.1034 (Imipenem and Cilastatin monograph)"
    },
    {
        "id": "f-imipramine-tablet",
        "name": "Imipramine",
        "drugClass": "Antidepressant, tricyclic",
        "category": "tablet",
        "indications": ["Depression", "Nocturnal enuresis"],
        "contraindications": [
            "Narrow-angle glaucoma",
            "Patients used mao inhibitors within 14 days"
        ],
        "dosing": [
            {
                "value": 1.5,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Divided BID-TID (daily total)",
                "notes": "Daily total — NOT a single dose. 1.5 mg/kg/day PO divided BID-TID. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child 8 yr and over initial 1.5 mg/kg/day, max 5 mg/kg/day structured as the per-kg daily cap (p.1035).",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 8 yr and over depression initial dose divided BID-TID (HL antidepressant; titration max 5 mg/kg/day structured as per-kg daily cap; NOT a single dose)",
                "minAgeMonths": 96,
                "maxDailyDosePerKg_num": 5
            },
            { "min": 10, "max": 25, "unit": "mg", "perKg": false, "route": "Oral", "frequency": "Once daily at bedtime (QHS)", "doseBasis": "fixed", "label": "Enuresis initial dose — age 6 yr and over, QHS (HL)", "notes": "HL enuresis (6 yr and over): start 10-25 mg PO QHS; increase by 10-25 mg/dose at 1-2 wk intervals to age maximum or desired effect; continue 2-3 mo then taper slowly (p.1035). Maxima: 6 to under 12 yr lesser of 2.5 mg/kg/day or 50 mg/day; 12 yr and over 75 mg/day — see maximum rows. ECG/BP monitoring.", "minAgeMonths": 72, "maxSingleDose_num": 25 },
            { "value": 2.5, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Once daily at bedtime (QHS)", "doseBasis": "per-day", "label": "MAXIMUM ONLY (not a starting dose) — enuresis daily maximum, age 6 yr to under 12 yr, QHS (HL 6-12 yr maximum; daily total)", "notes": "HL enuresis maximum 6-12 yr: lesser of 2.5 mg/kg/24 hr or 50 mg/24 hr, given QHS (p.1035). From 12 yr the maximum is 75 mg/day (row below). Daily total = the single bedtime dose.", "minAgeMonths": 72, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxDailyDose_num": 50, "maxDose": "50 mg/day" },
            { "value": 75, "unit": "mg/day", "perKg": false, "route": "Oral", "frequency": "Once daily at bedtime (QHS)", "doseBasis": "per-day", "label": "MAXIMUM ONLY (not a starting dose) — enuresis daily maximum, age 12 yr and over, QHS (daily total)", "notes": "HL enuresis maximum at 12 yr and over: 75 mg/24 hr given QHS (p.1035). Maximum only — start at 10-25 mg QHS (initial-dose row above) and titrate. Daily total = the single bedtime dose. Younger maximum (6 to under 12 yr) is the lesser of 2.5 mg/kg/day or 50 mg/day.", "minAgeMonths": 144, "maxDailyDose_num": 75, "maxDose": "75 mg/day" }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "after dose changes; suicidal ideation/behavior following initiation therapy; watch for clinical worsening of depression",
            "Check: BP; CBC at start of therapy; ECG; with dose changes"
        ],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.1035 (Imipramine monograph)"
    },
    {
        "id": "f-immune-globulin-ivInfusion",
        "name": "Immune Globulin",
        "drugClass": "Immune globulins",
        "category": "ivInfusion",
        "indications": ["Immunodeficiency replacement and immune-mediated conditions (indication-specific IVIG/IM dosing)"],
        "contraindications": [],
        "dosing": [
            {"unit": "g/kg/dose", "perKg": true, "route": "IV", "frequency": "Indication protocol — see notes", "label": "Child — indication-specific IVIG protocol, not calculated (see notes)", "calculable": false, "doseBasis": "non-calculable", "notes": "Harriet Lane 24e p.1036: immune globulin IV is weight-based and indication-specific — for example Kawasaki disease 2 g/kg as one dose; ITP, replacement and other indications have their own g/kg or mg/kg regimens and infusion rates. There is no fixed-mg paediatric dose. Prescribe from the indication protocol with specialist input."}
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "Occur, stop infusion until side effects subside",
            "May restart rate was previously tolerated"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1036 (Immune Globulin monograph)"
    },
    {
        "id": "f-indomethacin-syrup",
        "name": "Indomethacin",
        "drugClass": "Nonsteroidal anti-inflammatory agent C/",
        "category": "syrup",
        "indications": [
            "Anti-inflammatory/rheumatoid arthritis"
        ],
        "contraindications": [
            "Active bleeding, coagulation defects, necrotizing enterocolitis",
            "Renal insufficiency (urine output <0"
        ],
        "dosing": [
            {
                "min": 1,
                "max": 2,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Divided TID-QID (daily total)",
                "notes": "Daily total — NOT a single dose. 1–2 mg/kg/day Oral, Three times daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child 2 yr and over start 1-2 mg/kg/day (p.1040).",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 2 yr and over, immediate-release starting dose divided TID-QID (HL; NOT a single dose)", "maxDailyDose_num": 200, "maxDailyDosePerKg_num": 4, "maxDose": "200 mg/day",
                "minAgeMonths": 24
            },
            {"value": 75, "unit": "mg/dose", "perKg": false, "route": "Oral (SR capsule)", "frequency": "Once daily; may increase to twice daily (max 150 mg/day)", "doseBasis": "fixed", "label": "Sustained-release — adolescent 15 yr and over, rheumatoid arthritis (HL; child: weight-based row)", "notes": "HL rheumatoid arthritis, 15 yr and over and adult: SR 75 mg PO once daily, may increase to BID; maximum 150 mg/day. Immediate-release adult 25-50 mg/dose BID-TID (p.1040).", "minAgeMonths": 180, "maxSingleDose_num": 75, "maxDailyDose_num": 150, "maxDose": "75 mg/dose"}
        ],
        "formulations": [
                
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Check: renal hepatic function before during use"
        ],
        "adverseReactions": [
            "(especially in neonates) decreased urine output",
            "thrombocytopenia",
            "decreased GI blood flow",
            "reduction in the antihypertensive effects of β -blockers",
            "hydralazine",
            "ACE inhibitors"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1040 (Indomethacin monograph)"
    },
    {
        "id": "f-infliximab-ivInfusion",
        "name": "Infliximab",
        "drugClass": "Tumor necrosis factor (TNF) blocking agent",
        "category": "ivInfusion",
        "indications": ["Crohn disease / ulcerative colitis", "Refractory juvenile idiopathic arthritis", "IVIG-refractory Kawasaki disease (limited-data row)"],
        "contraindications": [],
        "dosing": [
{"route": "IV", "frequency": "Weeks 0, 2 and 6, then every 8 weeks", "unit": "mg/kg/dose", "perKg": true, "value": 5, "doseBasis": "per-dose", "label": "PER DOSE — child 6 yr and over/adolescent, Crohn disease/ulcerative colitis (HL) — HL states no mg maximum — no structured cap", "minAgeMonths": 72, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL Crohn disease/ulcerative colitis, child 6 yr and over and adolescent: start 5 mg/kg/dose IV at 0, 2 and 6 weeks, then 5 mg/kg/dose Q8 weeks; higher doses may be needed with therapeutic drug monitoring (Harriet Lane 24e p.1041). Test for TB before/during therapy."},
{"route": "IV", "frequency": "Single dose", "unit": "mg/kg/dose", "perKg": true, "min": 5, "max": 10, "doseBasis": "per-dose", "label": "PER DOSE — infant/child 1 mo and over, IVIG-refractory Kawasaki disease, single dose (HL limited data) — HL states no mg maximum — no structured cap", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL IVIG-refractory Kawasaki disease (limited data), infant and child: 5-10 mg/kg/dose IV once (Harriet Lane 24e p.1041)."},
{"route": "IV", "frequency": "Weeks 0, 2 and 6, then every 8 weeks", "unit": "mg/kg/dose", "perKg": true, "min": 5, "max": 10, "doseBasis": "per-dose", "label": "PER DOSE — child 4 yr and over/adolescent, refractory JIA (HL limited data) — HL states no mg maximum — no structured cap", "minAgeMonths": 48, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL refractory juvenile idiopathic arthritis (limited data), child 4 yr and over and adolescent: start 5-10 mg/kg/dose IV at 0, 2 and 6 weeks, then 5-10 mg/kg/dose Q8 weeks (Harriet Lane 24e p.1041). Test for TB before/during therapy."}
],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "abdominal pain; cough; headache; nausea; pharyngitis; Rash; sinusitis; upper respiratory infection",
            "Fatigue"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1041 (Infliximab monograph)"
    },
    {
        "id": "f-ipratropium-bromide-albuterol-nebulizer",
        "name": "Ipratropium Bromide / Albuterol",
        "drugClass": "Neb Anticholinergic agent B/",
        "category": "syrup",
        "indications": ["Bronchospasm in asthma/COPD (nebulized combination)"],
        "contraindications": [
            "Atropine hypersensitivity"
        ],
        "dosing": [
            {
                "min": 250,
                "max": 500,
                "unit": "mcg/dose",
                "perKg": false,
                "route": "Nebulized",
                "frequency": "Every 2-4 hours",
                "notes": "250–500 mcg/dose Oral, Every 2-4 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Nebulized combination — age-banded (under 12 yr / 12 yr and over), see notes", "calculable": false
            },
            {
                "value": 500,
                "unit": "mcg/dose",
                "perKg": false,
                "route": "Nebulized",
                "frequency": "Every 2-4 hours",
                "notes": "500 mcg/dose Oral, Every 2-4 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Nebulized combination — age-banded (under 12 yr / 12 yr and over), see notes", "calculable": false
            },
            {
                "min": 125,
                "max": 250,
                "unit": "mcg/dose",
                "perKg": false,
                "route": "Nebulized",
                "frequency": "Every 8 hours",
                "notes": "125–250 mcg/dose Oral, Every 8 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Nebulized combination — age-banded (under 12 yr / 12 yr and over), see notes", "calculable": false
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "anxiety",
            "dizziness",
            "headache",
            "GI discomfort",
            "cough with inhaler or nebulized use"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1045 (Ipratropium bromide ± albuterol monograph)"
    },
    {
        "id": "f-iron-injectable-preparations-ivInfusion",
        "name": "Iron Injectable Preparations",
        "drugClass": "Iron dextran: INFeD",
        "category": "syrup",
        "indications": [
            "Iron deficiency anemia"
        ],
        "contraindications": [],
        "dosing": [
 {
  "value": 1.5,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV",
  "frequency": "Per dialysis session (usually 8 doses, one at each of 8 dialysis sessions)",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child 6 yr and over, ferric gluconate on chronic haemodialysis (HL, product-specific)",
  "minAgeMonths": 72,
  "maxSingleDose_num": 125,
  "notes": "HL ferric gluconate, iron deficiency on chronic haemodialysis with erythropoietin: child 6 yr and over 1.5 mg/kg elemental iron IV, max 125 mg/dose, dilute in 25 mL NS infuse over 1 hr; usually 8 doses, one at each of 8 dialysis sessions (p.1047). Product-specific - confirm product."
 },
 {"unit": "mg/kg/dose", "perKg": true, "route": "IV", "frequency": "Initial dose, then every 3-7 days — see notes", "label": "Child — IV iron sucrose replacement, total dose calculated first, not calculated here (see notes)", "calculable": false, "doseBasis": "non-calculable", "notes": "Harriet Lane 24e p.1047-1048, iron sucrose for nonrenal iron deficiency refractory to oral therapy (limited data): calculate the total iron replacement dose from weight and haemoglobin first, then give an initial 5-7 mg/kg IV (max 100 mg/day), followed by 5-7 mg/kg/dose (max 300 mg/day) every 3-7 days until the total replacement dose is achieved. IV only, never an oral dose; because the total must be calculated first, this row does not calculate a dose."},
 {
  "value": 15,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV",
  "frequency": "Every 7 days x 2 doses",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child 1 yr and over under 50 kg, ferric carboxymaltose (HL, product-specific)",
  "minAgeMonths": 12,
  "maxWeightKg": 50,
  "maxWeightExclusive": true,
  "maxSingleDose_num": 750,
  "notes": "HL ferric carboxymaltose: child 1 yr and over, adolescent and adult under 50 kg: 15 mg/kg/dose IV every 7 days x 2 doses, max 750 mg/dose (p.1048). Confirm product."
 }
],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Monitor vital signs during IV infusion"
        ],
        "adverseReactions": [
            "arthralgias; cramps; fever; gi disturbances; Hypotension; myalgia; rash",
            "Headaches"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1047 (Iron―injectable preparations monograph)"
    },
    {
        "id": "f-iron-oral-preparations-syrup",
        "name": "Iron Oral Preparations",
        "drugClass": "many generics",
        "category": "syrup",
        "indications": [
            "Fe QID Prophylaxis"
        ],
        "contraindications": [
            "BID\u2013TID"
        ],
        "dosing": [
            {
                "min": 3,
                "max": 6,
                "unit": "mg",
                "perKg": false,
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "3–6 mg Oral, Twice daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Elemental iron — age/indication-banded (see notes); figures are elemental iron", "calculable": false
            },
            {
                "min": 1,
                "max": 2,
                "unit": "mg",
                "perKg": false,
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "1–2 mg Oral, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Elemental iron — age/indication-banded (see notes); figures are elemental iron", "calculable": false
            },
            {
                "value": 2,
                "unit": "mg",
                "perKg": false,
                "route": "Oral",
                "notes": "2 mg Oral. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "label": "Elemental iron — age/indication-banded (see notes); figures are elemental iron", "calculable": false
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [],
        "reference": "Harriet Lane 24e Ch.31, p.1049 (Iron―oral preparations monograph)"
    },
    {
        "id": "f-isoniazid-syrup",
        "name": "Isoniazid",
        "drugClass": "Laniazid Antituberculous agent",
        "category": "syrup",
        "indications": ["Tuberculosis treatment (combination therapy)", "Latent tuberculosis (monograph use)"],
        "contraindications": [
            "acute liver disease; prior isoniazid-associated hepatitis"
        ],
        "dosing": [
            {
                "min": 10,
                "max": 15,
                "unit": "mg/kg",
                "perKg": true,
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "10-15 mg/kg PO once daily, max 300 mg/dose, with pyridoxine per guidance (Harriet Lane 24e p.1051).",
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child 1 mo and over, TB treatment once daily (HL 'infant/child' figure)",
                "minAgeMonths": 1,
                "maxSingleDose_num": 300
            }
        ],
        "formulations": [
            "Tabs: 100, 300 mg",
            
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "false-positive urine glucose test"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1051 (Isoniazid monograph)"
    },
    {
        "id": "f-isoproterenol-inotrope",
        "name": "Isoproterenol",
        "drugClass": "Adrenergic agonist",
        "category": "ivInfusion",
        "indications": ["Bradycardia / heart block and bronchospasm (IV infusion, specialist)"],
        "contraindications": [
            "Cg/kg/min"
        ],
        "dosing": [
            {
                "min": 0.05,
                "max": 2,
                "unit": "mcg/kg/min",
                "perKg": true,
                "route": "IV infusion",
                "notes": "HL neonate-child IV infusion 0.05-2 mcg/kg/min, start at minimum and increase q5-10 min by 0.1 mcg/kg/min to effect/toxicity, max 2 (Harriet Lane 24e p.1052). Adult units are mcg/min, not per kg. Specialist infusion.",
                "doseBasis": "per-minute",
                "label": "INFUSION — neonate/infant/child under 18 yr (HL neonate-child figure)", "frequency": "Continuous IV infusion; start at minimum, increase q5-10 min by 0.1 mcg/kg/min to effect/toxicity (max 2 mcg/kg/min)",
                "maxAgeMonths": 216, "maxAgeExclusive": true
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Check: blood pressure; heart rate; respiratory rate"
        ],
        "adverseReactions": [
            "flushing",
            "ventricular arrhythmias",
            "profound hypotension",
            "anxiety",
            "myocardial ischemia"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1052 (Isoproterenol monograph)"
    },
    {
        "id": "f-isotretinoin-tablet",
        "name": "Isotretinoin",
        "drugClass": "Zenatane, and generics",
        "category": "tablet",
        "indications": ["Severe recalcitrant acne"],
        "contraindications": [],
        "dosing": [
            {
                "min": 0.5,
                "max": 2,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Divided BID x 15-20 weeks (daily total)",
                "notes": "Daily total — NOT a single dose. HL cystic/severe recalcitrant nodular acne, child 12 yr and over, standard formulation: 0.5-2 mg/kg/day PO divided BID x 15-20 weeks stopping sooner if cysts fall by 70% (p.1053). Micronized formulation (Absorica LD, 0.4-0.8 mg/kg/day) is NOT substitutable. Teratogenic — specialist programme requirements apply.",
                "doseBasis": "per-day",
                "maxDailyDosePerKg_num": 2, "maxDose": "2 mg/kg/day", "label": "DAILY TOTAL — child 12 yr and over, standard formulation divided BID (HL; specialist)",
                "minAgeMonths": 144
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Monitor CBC, ESR, triglycerides, and LFTs"
        ],
        "adverseReactions": [
            "conjunctivitis",
            "xerosis",
            "pruritus",
            "photosensitivity reactions ( avoid exposure sunlight use sunscreen)",
            "epistaxis",
            "anemia",
            "hyperlipidemia",
            "cheilitis"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1053 (Isotretinoin monograph)"
    },
    {
        "id": "f-isradipine-syrup",
        "name": "Isradipine",
        "drugClass": "Circ Calcium channel blocker, antihypertensive",
        "category": "syrup",
        "indications": ["Hypertension"],
        "contraindications": [],
        "dosing": [
            {
                "min": 0.05,
                "max": 0.1,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "Oral",
                 "frequency": "Twice to three times daily (BID-TID)",
                "notes": "HL child (limited data) hypertension: start 0.05-0.1 mg/kg/dose PO BID-TID (start 0.05 if under 2 yr); may increase at 2-4 wk intervals to max 0.6 mg/kg/day, not over 10 mg/day; usual daily dose 0.3-0.4 mg/kg/day reported (Harriet Lane 24e p.1053-1054). The 10 mg ceiling is a DAILY maximum (structured maxDaily), not a single-dose cap.",
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child 1 mo and over hypertension starting dose (HL child, limited data; under 2 yr start at low end)",
                 "minAgeMonths": 1,
                "maxDailyDose_num": 10,
                "maxDailyDosePerKg_num": 0.6,
                "maxDose": "10 mg/day"
            }
        ],
        "formulations": [
            "Capsules: 2.5, 5 mg"
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "doses greater than 10 mg/24 hr"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1053 (Isradipine monograph)"
    },
    {
        "id": "f-itraconazole-syrup",
        "name": "Itraconazole",
        "drugClass": "Antifungal agent",
        "category": "syrup",
        "indications": ["Fungal infections (systemic and mucocutaneous, specialist)"],
        "contraindications": [
            "CHF and with certain interacting drugs"
        ],
        "dosing": [
            {
                "value": 5,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "HL neonatal itraconazole is limited data (full-term tinea capitis 5 mg/kg/day); specialist decision only (p.1054).",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — neonate 1 mo and under, limited data (see notes; specialist, not calculable)",
                "calculable": false,
                "maxAgeMonths": 1
            },
            {
                "min": 3,
                "max": 5,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Every 12-24 hours",
                "notes": "Daily total — NOT a single dose. 3–5 mg/kg/day Oral, Every 12-24 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child limited data 3-5 mg/kg/day (p.1054). 400 mg/day is the highest HL indication maximum and is structured as the ceiling; some indications are LOWER (e.g. cryptococcal prophylaxis max 200 mg/day, histoplasmosis max 200 mg/dose) — confirm the indication maximum before prescribing, specialist use.",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 12 mo and over, divided once daily-BID (HL limited data; 400 mg/day ceiling structured, lower indication maxima in notes; NOT a single dose)", "maxDailyDose_num": 400, "maxDose": "400 mg/day",
                "minAgeMonths": 12
            }
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [],
        "adverseReactions": [
            "GI symptoms",
            "headaches",
            "rash",
            "liver enzyme elevation",
            "hepatitis",
            "hypokalemia"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1054 (Itraconazole monograph)"
    },
    {
        "id": "f-ivacaftor-tablet",
        "name": "Ivacaftor",
        "drugClass": "fibrosis transmembrane conductance regulator (CFTR) potentiator",
        "category": "tablet",
        "indications": ["Cystic fibrosis \u2014 CFTR potentiator (granule and tablet rows by age/weight)"],
        "contraindications": [],
        "dosing": [
            {
                "value": 5.8,
                "unit": "mg",
                "perKg": false,
                "route": "Oral",
                "frequency": "Every 12 hours",
                "notes": "HL ivacaftor granules under 2 mo and at least 3 kg: 5.8 mg PO Q12 hr with high-fat food (p.1055). Hepatic impairment/CYP3A inhibitor dose modification in monograph; use not recommended under 6 mo with hepatic impairment or moderate/strong CYP3A inhibitors (4 to under 6 mo stated; confirm specialist guidance in younger infants).",
                "doseBasis": "fixed",
                "label": "Granules — neonate/infant under 2 mo and at least 3 kg (HL)", "maxSingleDose_num": 5.8, "maxDailyDose_num": 11.6, "maxAgeMonths": 2, "maxAgeExclusive": true, "minWeightKg": 3
            },
            {
                "value": 13.4,
                "unit": "mg",
                "perKg": false,
                "route": "Oral",
                "frequency": "Every 12 hours",
                "notes": "HL ivacaftor granules 2 to under 4 mo and at least 3 kg: 13.4 mg PO Q12 hr with high-fat food (p.1055). Hepatic impairment/CYP3A inhibitor dose modification in monograph.",
                "doseBasis": "fixed",
                "label": "Granules — 2 to under 4 mo and at least 3 kg", "maxSingleDose_num": 13.4, "maxDailyDose_num": 26.8, "minAgeMonths": 2, "maxAgeMonths": 4, "maxAgeExclusive": true, "minWeightKg": 3
            },
            {
                "value": 25,
                "unit": "mg",
                "perKg": false,
                "route": "Oral",
                "frequency": "Every 12 hours",
                "notes": "HL ivacaftor granules 4 to under 6 mo and at least 5 kg: 25 mg PO Q12 hr with high-fat food (p.1055). Use not recommended in this band with hepatic impairment or moderate/strong CYP3A inhibitors.",
                "doseBasis": "fixed",
                "label": "Granules — 4 to under 6 mo and at least 5 kg", "maxSingleDose_num": 25, "maxDailyDose_num": 50, "minAgeMonths": 4, "maxAgeMonths": 6, "maxAgeExclusive": true, "minWeightKg": 5
            },
            {"route": "Oral", "frequency": "Every 12 hours", "unit": "mg", "perKg": false, "value": 25, "doseBasis": "fixed", "label": "Granules — 6 mo to under 6 yr and 5 to under 7 kg (HL)", "notes": "HL ivacaftor granules 6 mo to under 6 yr, 5 to under 7 kg: 25 mg PO Q12 hr with high-fat food (p.1055). Hepatic impairment/CYP3A inhibitor dose modification in monograph.", "maxSingleDose_num": 25, "maxDailyDose_num": 50, "minAgeMonths": 6, "maxAgeMonths": 72, "maxAgeExclusive": true, "minWeightKg": 5, "maxWeightKg": 7, "maxWeightExclusive": true},
            {"route": "Oral", "frequency": "Every 12 hours", "unit": "mg", "perKg": false, "value": 50, "doseBasis": "fixed", "label": "Granules — 6 mo to under 6 yr and 7 to under 14 kg (HL)", "notes": "HL ivacaftor granules 6 mo to under 6 yr, 7 to under 14 kg: 50 mg PO Q12 hr with high-fat food (p.1055). Hepatic impairment/CYP3A inhibitor dose modification in monograph.", "maxSingleDose_num": 50, "maxDailyDose_num": 100, "minAgeMonths": 6, "maxAgeMonths": 72, "maxAgeExclusive": true, "minWeightKg": 7, "maxWeightKg": 14, "maxWeightExclusive": true},
            {"route": "Oral", "frequency": "Every 12 hours", "unit": "mg", "perKg": false, "value": 75, "doseBasis": "fixed", "label": "Granules — 6 mo to under 6 yr and at least 14 kg (HL)", "notes": "HL ivacaftor granules 6 mo to under 6 yr, at least 14 kg: 75 mg PO Q12 hr with high-fat food (p.1055). Hepatic impairment/CYP3A inhibitor dose modification in monograph.", "maxSingleDose_num": 75, "maxDailyDose_num": 150, "minAgeMonths": 6, "maxAgeMonths": 72, "maxAgeExclusive": true, "minWeightKg": 14},
            {"route": "Oral", "frequency": "Every 12 hours", "unit": "mg", "perKg": false, "value": 150, "doseBasis": "fixed", "label": "Tablets — child/adolescent 6 yr and over (HL 6 yr, adolescent and adult)", "notes": "HL ivacaftor tabs 6 yr and over: 150 mg PO Q12 hr with high-fat food (p.1055). Hepatic impairment/CYP3A inhibitor dose modification in monograph.", "maxSingleDose_num": 150, "maxDailyDose_num": 300, "minAgeMonths": 72, "maxAgeMonths": 216, "maxAgeExclusive": true}
        ],
        "formulations": [
            
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Baseline AST/ALT and ocular exam"
        ],
        "adverseReactions": [
            "false-positive urine drug screen test cannabinoids"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1055 (Ivacaftor monograph)"
    },
    {
        "id": "f-ketoconazole-syrup",
        "name": "Ketoconazole",
        "drugClass": "Antifungal agent, imidazole",
        "category": "syrup",
        "indications": ["Fungal infections (oral row; topical forms in monograph)"],
        "contraindications": [],
        "dosing": [
            {
                "min": 3.3,
                "max": 6.6,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Daily total — NOT a single dose. 3.3–6.6 mg/kg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child 2 yr and over, max all ages 400 mg/day (p.1059).",
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 2 yr and over/adolescent, once daily (HL; max 400 mg/day)",
                "minAgeMonths": 24,
                "maxDailyDose_num": 400,
                "maxDose": "400 mg/day"
            }
        ],
        "formulations": [
            "Tabs: 200 mg",
            "Oral suspension: 100 mg/5 mL"
        ],
        "metabolism": "",
        "excretion": "",
        "monitoring": [
            "Check: adrenal function for patients at risk; LFTs in long-term use"
        ],
        "adverseReactions": [
            "nausea",
            "vomiting",
            "rash",
            "headache",
            "pruritus",
            "fever"
        ],
        "reference": "Harriet Lane 24e Ch.31, p.1059 (Ketoconazole monograph)"
    }
];
