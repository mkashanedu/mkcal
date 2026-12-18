// Formulary entries derived from Harriet Lane 24e Chapter 31 — audit-fixed 2026-12-12 (Domain A).
// Parser artefacts/garbage entries removed; routes, caps (structured, with basis),
// per-dose vs per-day basis and BSA/weight-band containment corrected. Notes rewritten
// in own words. Route field is authoritative where the 5-value formulary category
// cannot express topical/ophthalmic/intranasal products.
import type { FormularyDrug } from './formularyData';
export const HL_NEW_DRUGS_1: FormularyDrug[] = [
 {
  "id": "f-acetazolamide-syrup",
  "name": "Acetazolamide",
  "drugClass": "Carbonic anhydrase inhibitor, diuretic",
  "category": "syrup",
  "indications": [
   "Diuretic",
   "Urine alkalization"
  ],
  "contraindications": [
   "hepatic failure, severe renal failure (GFR <10 mL/min), and hypersensitivity to sulfonamides"
  ],
  "dosing": [
 {
  "value": 5,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "Oral",
  "frequency": "Once daily",
  "notes": "5 mg/kg/dose Oral, Once daily. HL child dose; not a neonatal/infant dose (Harriet Lane 24e p.841).",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child 12 mo and over, oral once daily (HL 'child')",
  "minAgeMonths": 12
 },
 {
  "min": 8,
  "max": 30,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 6-8 hours",
  "maxDose": "1000 mg/day",
  "notes": "Daily total — NOT a single dose. 8–30 mg/kg/day Oral, Every 6-8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child oral total, max 1000 mg/day (p.841).",
  "maxDailyDose_num": 1000,
  "adultMaxDose_num": 1000,
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, oral divided Q6-8 hr (HL 'child'; NOT a single dose)",
  "minAgeMonths": 12
 },
 {
  "min": 20,
  "max": 40,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Every 6 hours",
  "maxDose": "1000 mg/day",
  "notes": "Daily total — NOT a single dose. 20–40 mg/kg/day IV, Every 6 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child IM/IV total, max 1000 mg/day (p.841).",
  "maxDailyDose_num": 1000,
  "adultMaxDose_num": 1000,
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, IV divided Q6 hr (HL 'child'; NOT a single dose)",
  "minAgeMonths": 12
 }
],
  "formulations": [
   "Tabs: 125, 250 mg",
   "Oral suspension: 25 mg/mL Capsules (extended release): 500 mg Injection (sodium): 500 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.841 (Acetazolamide monograph)"
 },
 {
  "id": "f-adapalene-benzoyl-peroxide-tablet",
  "name": "Adapalene / Benzoyl Peroxide",
  "drugClass": "topical acne product",
  "category": "topical",
  "indications": ["Acne vulgaris (topical retinoid, with or without benzoyl peroxide)"],
  "contraindications": [
   "Patients with a history of benzoyl peroxide hypersensitivity reactions"
  ],
  "dosing": [
   {
    "unit": "application",
    "perKg": false,
    "route": "Topical",
    "notes": "application Topical. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable"
   , "calculable": false, "label": "Non-calculable — see notes" }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Dry skin, erythema",
   "Scaly skin"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.845 (Adapalene ± benzoyl peroxide monograph)"
 },
 {
  "id": "f-albumin-human-nebulizer",
  "name": "Albumin, Human",
  "drugClass": "Blood product derivative, plasma volume expander",
  "category": "ivInfusion",
  "indications": [
   "Hypoalbuminemia",
   "Hypovolemia"
  ],
  "contraindications": [],
  "dosing": [
 {
  "min": 0.5,
  "max": 1,
  "unit": "g/kg/dose",
  "perKg": true,
  "route": "IV",
  "notes": "Child 0.5-1 g/kg/dose IV; hypoalbuminaemia max 25 g/dose (Harriet Lane 24e albumin monograph).",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child hypoalbuminaemia/hypovolaemia IV (HL cap added) (age: at least 1 mo)",
  "minAgeMonths": 1,
  "maxSingleDose_num": 25
 }
],
  "formulations": [
   "Tabs: 2, 4 mg",
   "Oral solution: 2 mg/5 mL (473 mL) Aerosol"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Fluid overload",
   "Hypersensitivity reactions may occur",
   "May cause rapid increase in serum sodium levels"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.847 (Albumin, Human monograph)"
 },
 {
  "id": "f-allopurinol-syrup",
  "name": "Allopurinol",
  "drugClass": "Uric acid lowering agent, xanthine oxidase inhibitor",
  "category": "ivInfusion",
  "indications": ["Hyperuricaemia / tumour-lysis prophylaxis (xanthine oxidase inhibitor)", "Gout (chronic urate lowering)"],
  "contraindications": [],
  "dosing": [
 {
  "value": 10,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Every 6-12 hours",
  "notes": "Harriet Lane 24e p.848: child oral 10 mg/kg/day PO divided BID-QID, max 800 mg/day; injectable 200 mg/m2/day IV divided Q6-12 hr, max 600 mg/day. A 10 mg/kg IV row cannot be verified; do not calculate.",
  "doseBasis": "non-calculable",
  "label": "UNVERIFIED as mg/kg IV — HL injectable dose is mg/m²; oral child dose in notes",
  "calculable": false
 }
],
  "formulations": [
   "Tabs: 100, 200, 300 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.848 (Allopurinol monograph)"
 },
 {
  "id": "f-almotriptan-malate-tablet",
  "name": "Almotriptan Malate",
  "drugClass": "Antimigraine agent, selective serotonin agonist",
  "category": "tablet",
  "indications": ["Acute migraine, with or without aura"],
  "contraindications": [
   "Ischemic/vasospastic coronary artery disease, significant underlying cardiovascular disease, cerebrovascular syndromes, peripheral vascular disease, uncontrolled hypertension, or hemiplegic/basilar migraine"
  ],
  "dosing": [
   {"min": 6.25, "max": 12.5, "unit": "mg", "perKg": false, "route": "Oral", "frequency": "Single dose x1; may repeat once after 2 hr (max 2 doses and 25 mg per 24 hr)", "doseBasis": "fixed", "label": "Acute migraine single dose — age 12-17 yr (HL; repeat rule in frequency)", "notes": "HL acute migraine 12 yr and over: 6.25-12.5 mg PO x1; if needed a second dose may be given after 2 hr; max 2 doses/24 hr and 25 mg/24 hr (p.849). NOT a scheduled daily dose. Renal/hepatic impairment or potent CYP3A4 inhibitor: start 6.25 mg, max 12.5 mg/24 hr. Safety of treating more than 4 headaches in 30 days not established.", "minAgeMonths": 144, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 25, "maxDose": "25 mg/day"}
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Coronary artery spasm, ischemia"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.849 (Almotriptan Malate monograph)"
 },
 {
  "id": "f-alprostadil-ivInfusion",
  "name": "Alprostadil",
  "drugClass": "Prostaglandin E1, vasodilator",
  "category": "ivInfusion",
  "indications": ["Duct-dependent congenital heart disease — maintain ductus arteriosus patency (neonate)"],
  "contraindications": [],
  "dosing": [
   {
    "route": "IV infusion",
    "unit": "mcg/kg/min",
    "perKg": true,
    "min": 0.05,
    "max": 0.1,
    "doseBasis": "per-minute",
    "label": "Neonate — Harriet Lane initial rate (50-100 ng/kg/min), 1 mo and under", "maxAgeMonths": 1,
    "notes": "HL initial 0.05-0.1 mcg/kg/min IV infusion, then reduce to the lowest effective rate. CONFLICT FLAGGED: unit/ANMF practice starts far lower at 10 ng/kg/min (next row) \u2014 follow the prescribed local protocol and the Infusions entry, which encodes the 10 ng/kg/min start. Confirm indication and organ function in the current formulary before prescribing."
   },
   {
    "route": "IV infusion",
    "unit": "mcg/kg/min",
    "perKg": true,
    "value": 0.01,
    "doseBasis": "per-minute",
    "label": "Neonate — unit/ANMF starting rate, 10 ng/kg/min (local protocol), 1 mo and under", "maxAgeMonths": 1,
    "notes": "10 ng/kg/min = 0.01 mcg/kg/min, the unit starting rate (20 mcg in 20 mL = 1 mcg/mL). This is one-fifth of the HL initial low end above \u2014 the two authorities differ; prescribe explicitly which protocol applies. See Infusions entry for pump rate. Confirm indication and organ function in the current formulary before prescribing."
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Continuous vital sign monitoring essential"
  ],
  "adverseReactions": [
   "apnea (10%\u201312%; especially in those weighing <2 kg at birth)",
   "fever",
   "seizures",
   "flushing",
   "bradycardia",
   "hypotension",
   "diarrhea",
   "gastric outlet obstruction"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.850 (Alprostadil monograph)"
 },
 {
  "id": "f-alteplase-ivInfusion",
  "name": "Alteplase",
  "drugClass": "tPA Thrombolytic agent, tissue plasminogen activator",
  "category": "ivInfusion",
  "indications": ["Thrombolysis (specialist; catheter occlusion and systemic clot indications by protocol)"],
  "contraindications": [],
  "dosing": [
 {
  "value": 0.06,
  "unit": "mg/kg/hr",
  "perKg": true,
  "route": "IV infusion",
  "notes": "Low-dose initial infusion under 90 days: 0.06 mg/kg/hr, max 2 mg/hr. Age 90 days-21 yr low-dose rate is 0.03 mg/kg/hr (Harriet Lane 24e p.850). Specialist use.",
  "doseBasis": "per-hour",
  "label": "INFUSION — neonate/infant under 90 days, low-dose thrombolysis (HL under 90 days; max 2 mg/hr)",
  "maxAgeMonths": 3, "maxAgeExclusive": true,
  "maxSingleDose_num": 2,
  "maxDose": "2 mg/hr"
 },
 {
  "min": 0.1,
  "max": 0.5,
  "unit": "mg/kg/hr",
  "perKg": true,
  "route": "IV infusion",
  "notes": "High-dose initial infusion 0.1-0.5 mg/kg/hr, max 25 mg/hr (Harriet Lane 24e p.850). Specialist use only.",
  "doseBasis": "per-hour",
  "label": "INFUSION — child/adolescent 1 mo and over, high-dose thrombolysis (HL; specialist; max 25 mg/hr)",
  "minAgeMonths": 1,
  "maxSingleDose_num": 25,
  "maxDose": "25 mg/hr"
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor fibrinogen, thrombin clotting time, PT, and aPTT when used as a thrombolytic"
  ],
  "adverseReactions": [
   "bleeding",
   "rash",
   "angioedema",
   "increased prothrombin time"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.850 (Alteplase monograph)"
 },
 {
  "id": "f-aluminum-hydroxide-syrup",
  "name": "Aluminum Hydroxide",
  "drugClass": "Antacid, phosphate binder",
  "category": "syrup",
  "indications": [
   "PC and QHS PRN"
  ],
  "contraindications": [
   "PC and QHS PRN"
  ],
  "dosing": [
   {
    "min": 320,
    "max": 960,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "notes": "320\u2013960 mg Oral. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded \u2014 confirm the band before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Antacid \u2014 oral, age-banded per product \u2014 population band not encoded, see notes",
    "calculable": false
   },
   {
    "min": 50,
    "max": 150,
    "unit": "mg/kg/day",
    "perKg": true,
    "route": "Oral",
    "frequency": "Every 4-6 hours",
    "notes": "Daily total \u2014 NOT a single dose. 50\u2013150 mg/kg/day Oral, Every 4-6 hours. This is a DAILY TOTAL, not a single dose \u2014 divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "per-day",
    "label": "Hyperphosphatemia — child 12 mo and over, daily total divided Q4-6 hr with meals (HL; NOT antacid, NOT a single dose)",
    "minAgeMonths": 12,
    "maxDailyDose_num": 3000,
    "maxDose": "3000 mg/day"
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "constipation",
   "decreased bowel motility",
   "encephalopathy",
   "phosphorus depletion"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.851 (Aluminum Hydroxide monograph)"
 },
 {
  "id": "f-aluminum-hydroxide-with-magnesium-hydroxide-simethicone-syrup",
  "name": "Aluminum Hydroxide with Magnesium Hydroxide / Simethicone",
  "drugClass": "Antacid, phosphate binder",
  "category": "syrup",
  "indications": ["Antacid (acid indigestion / hyperacidity)", "Phosphate binding (aluminium hydroxide component)"],
  "contraindications": [],
  "dosing": [
   {
    "unit": "application",
    "perKg": false,
    "route": "Oral",
    "notes": "application Topical. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Antacid \u2014 oral, age-banded per product"
   , "calculable": false }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "hypokalemia"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.851 (Aluminum hydroxide monograph)"
 },
 {
  "id": "f-amantadine-hydrochloride-syrup",
  "name": "Amantadine Hydrochloride",
  "drugClass": "available as Symmetrel",
  "category": "syrup",
  "indications": ["Traumatic brain injury — arousal/cognition (rows in this entry)", "Influenza A / parkinsonism (monograph uses; no dose row here)"],
  "contraindications": [],
  "dosing": [
 {"min": 4, "max": 6, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Divided BID (daily total)", "doseBasis": "per-day", "label": "DAILY TOTAL — traumatic brain injury, age 6 to under 10 yr and under 40 kg, divided BID (suggested max 150 mg/day; NOT a single dose)", "notes": "HL traumatic brain injury (limited data, immediate-release forms): age 6 to under 16 yr 4-6 mg/kg/day PO divided BID; suggested maximum 150 mg/day if under 10 yr OR under 40 kg, and 200 mg/day if 10 yr or over OR 40 kg or over (p.852). This row is the only 150 mg/day band: under 10 yr AND under 40 kg.", "minAgeMonths": 72, "maxAgeMonths": 120, "maxAgeExclusive": true, "maxWeightKg": 40, "maxWeightExclusive": true, "maxDailyDose_num": 150, "maxDose": "150 mg/day"},
 {"min": 4, "max": 6, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Divided BID (daily total)", "doseBasis": "per-day", "label": "DAILY TOTAL — traumatic brain injury, age 10 to under 16 yr, any weight, divided BID (max 200 mg/day; NOT a single dose)", "notes": "HL traumatic brain injury (limited data): suggested maximum is 200 mg/day if 10 yr or over OR 40 kg or over; 150 mg/day applies only if under 10 yr AND under 40 kg (p.852).", "minAgeMonths": 120, "maxAgeMonths": 192, "maxAgeExclusive": true, "maxDailyDose_num": 200, "maxDose": "200 mg/day"},
 {
  "value": 100,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Twice daily x 14 days",
  "minAgeMonths": 192,
  "doseBasis": "fixed",
  "label": "FIXED DOSE — age 16 yr and over, first 14 days",
  "notes": "100 mg BID x 14 days, then 150 mg BID (Harriet Lane 24e p.852)."
 },
 {
  "value": 150,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Twice daily (after 14 days)",
  "minAgeMonths": 192,
  "doseBasis": "fixed",
  "label": "FIXED DOSE — traumatic brain injury, age 16 yr and over, after titration (may increase to 200 mg BID after 3 weeks)",
  "notes": "150 mg BID after titration (Harriet Lane 24e p.852)."
 },
 {"min": 4, "max": 6, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Divided BID (daily total)", "doseBasis": "per-day", "label": "DAILY TOTAL — traumatic brain injury, age 6 to under 10 yr and 40 kg and over, divided BID (max 200 mg/day; NOT a single dose)", "notes": "HL traumatic brain injury (limited data): suggested maximum is 200 mg/day if 10 yr or over OR 40 kg or over, so a 6 to under 10 yr child at 40 kg or over has the 200 mg/day maximum, not 150 mg/day (p.852).", "minAgeMonths": 72, "maxAgeMonths": 120, "maxAgeExclusive": true, "minWeightKg": 40, "maxDailyDose_num": 200, "maxDose": "200 mg/day"}
],
  "formulations": [
   "Capsule: 100 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "dizziness",
   "anxiety",
   "depression",
   "mental status change",
   "rash (livedo reticularis)",
   "nausea",
   "orthostatic hypotension",
   "edema"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.852 (Amantadine Hydrochloride monograph)"
 },
 {
  "id": "f-amikacin-sulfate-ivInfusion",
  "name": "Amikacin Sulfate",
  "drugClass": "Antibiotic, aminoglycoside",
  "category": "ivInfusion",
  "indications": ["Serious bacterial infections (susceptible organisms)", "Nontuberculous mycobacterial infection (once-daily row)"],
  "contraindications": [],
  "dosing": [
 {
  "min": 15,
  "max": 18,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV/IM",
  "maxAgeMonths": 1,
  "calculable": false,
  "doseBasis": "non-calculable",
  "label": "PER DOSE — neonate PCA/PNA table (see notes; interval 24-48 hr, not calculable from one row)",
  "notes": "Neonatal amikacin by postconceptional/postnatal age: PCA 29 wk or under: 18 mg/kg Q48 hr (0-7 d), 15 mg/kg Q36 hr (8-28 d), 15 mg/kg Q24 hr (over 28 d); PCA 30-34 wk: 18 mg/kg Q36 hr (0-7 d), 15 mg/kg Q24 hr (over 7 d); PCA 35 wk or over: 15 mg/kg Q24 hr (Q36 hr if therapeutic cooling for HIE). Therapeutic drug monitoring (Harriet Lane 24e p.853)."
 },
 {
  "min": 5,
  "max": 7.5,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV/IM",
  "frequency": "Every 8 hours",
  "minAgeMonths": 1,
  "doseBasis": "per-dose",
  "label": "PER DOSE — infant/child conventional (third of 15-22.5 mg/kg/day divided Q8 hr)",
  "notes": "Infant/child conventional 15-22.5 mg/kg/day divided Q8 hr IV/IM; higher initial doses (30 mg/kg/day) in cystic fibrosis. Levels/renal monitoring (Harriet Lane 24e p.853)."
 },
 {
  "min": 15,
  "max": 30,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV",
  "frequency": "Every 24 hours",
  "minAgeMonths": 1,
  "maxAgeMonths": 144,
  "maxAgeExclusive": true,
  "maxDose": "1500 mg/day",
  "maxDailyDose_num": 1500,
  "doseBasis": "per-dose",
  "label": "PER DOSE — infant/child NONTUBERCULOUS MYCOBACTERIUM only, Q24 hr (max 1500 mg/day)",
  "notes": "NTM multidrug regimen only: infant/child 15-30 mg/kg/dose Q24 hr IV, max 1500 mg/day. This is not conventional once-daily dosing for other infections (Harriet Lane 24e p.853)."
 },
 {
  "min": 10,
  "max": 15,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV",
  "frequency": "Every 24 hours",
  "minAgeMonths": 144,
  "maxDose": "1500 mg/day",
  "maxDailyDose_num": 1500,
  "doseBasis": "per-dose",
  "label": "PER DOSE — adolescent NONTUBERCULOUS MYCOBACTERIUM only, Q24 hr (max 1500 mg/day)",
  "notes": "NTM regimen: adolescent 10-15 mg/kg/dose Q24 hr IV, max 1500 mg/day (Harriet Lane 24e p.853)."
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "ototoxicity",
   "nephrotoxicity",
   "neuromuscular blockade",
   "rash"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.853 (Amikacin Sulfate monograph)"
 },
  {
  "id": "f-aminocaproic-acid-syrup",
  "name": "Aminocaproic Acid",
  "drugClass": "Hemostatic agent",
  "category": "syrup",
  "indications": ["Bleeding from hyperfibrinolysis / haemostatic support (specialist)"],
  "contraindications": [],
  "dosing": [
   {
    "min": 100,
    "max": 200,
    "unit": "mg/kg",
    "perKg": true,
    "route": "IV/Oral",
    "frequency": "Single loading dose",
    "doseBasis": "per-dose",
    "label": "Loading dose — child over 1 mo (single dose, then maintenance below; no neonatal dose in Harriet Lane)", "minAgeMonths": 1, "minAgeExclusive": true,
    "maxSingleDose_num": 30000,
    "notes": "Loading dose 100-200 mg/kg IV/PO once. This is NOT the repeated maintenance dose. Confirm indication and organ function in the current formulary before prescribing."
   },
   {
    "min": 50,
    "max": 100,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "IV/Oral",
    "frequency": "Every 4 hours",
    "doseBasis": "per-dose",
    "label": "Maintenance — child over 1 mo, after loading dose (every 4 hours)", "minAgeMonths": 1, "minAgeExclusive": true,
    "maxDailyDose_num": 30000,
    "maxDose": "30000 mg/day",
    "notes": "Maintenance 50-100 mg/kg/dose IV/PO every 4 hours after the loading dose; maximum 24-30 g/day, so the per-dose display is capped at 5 g at this frequency (5 g x 6 doses = 30 g/day). Do not give the 6-hourly amount 4-hourly. Confirm indication and organ function in the current formulary before prescribing.",
    "maxSingleDose_num": 5000
   },
   {
    "min": 50,
    "max": 100,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "IV/Oral",
    "frequency": "Every 6 hours",
    "doseBasis": "per-dose",
    "label": "Maintenance — child over 1 mo, after loading dose (every 6 hours)", "minAgeMonths": 1, "minAgeExclusive": true,
    "maxDailyDose_num": 30000,
    "maxDose": "30000 mg/day",
    "notes": "Maintenance 50-100 mg/kg/dose IV/PO every 6 hours after the loading dose; maximum 24-30 g/day, so the per-dose display is capped at 7 g at this frequency (7 g x 4 doses = 30 g/day). Do not give the 6-hourly amount 4-hourly. Confirm indication and organ function in the current formulary before prescribing.",
    "maxSingleDose_num": 7500
   }
  ],
  "formulations": [
   "Tabs: 500, 1000 mg Oral liquid/syrup: 250 mg/mL (240 mL); may contain 0.2% methylparaben and 0.05% propylparaben"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "nausea",
   "diarrhea",
   "malaise",
   "weakness",
   "headache",
   "decreased platelet function",
   "hypotension",
   "false increase in urine amino acids"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.854 (Aminocaproic Acid monograph)"
 },
 {
  "id": "f-amitriptyline-syrup",
  "name": "Amitriptyline",
  "drugClass": "Antidepressant, tricyclic (TCA)",
  "category": "syrup",
  "indications": [
   "Antidepressant"
  ],
  "contraindications": [
   "narrow-angle glaucoma, seizures, severe cardiac disorders, and patients who received MAO inhibitors within 14 days"
  ],
  "dosing": [
{"route": "Oral", "frequency": "Three times daily", "unit": "mg/kg/day", "perKg": true, "value": 1, "doseBasis": "per-day", "label": "DAILY TOTAL — child 9-12 yr, antidepressant starting dose divided TID (HL; NOT a single dose)", "minAgeMonths": 108, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 5, "notes": "HL child 9-12 yr antidepressant: start 1 mg/kg/24 hr divided TID PO x 3 days, then 1.5 mg/kg/24 hr divided TID; may increase to max 5 mg/kg/24 hr (structured ceiling). Monitor ECG/BP/HR above 3 mg/kg/24 hr (Harriet Lane 24e p.857). Adolescent 12-18 yr fixed regimen is 10 mg TID + 20 mg QHS, max 200 mg/day. Daily total, not a single dose."},
{"route": "Oral", "frequency": "Once at bedtime (QHS)", "unit": "mg/kg/dose", "perKg": true, "min": 0.5, "max": 2, "doseBasis": "per-dose", "label": "PER DOSE — child 12 mo and over, augment analgesia for chronic pain at bedtime (HL child; titrated range)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL augment analgesia (limited data), child: initial 0.1 mg/kg/dose QHS, increase over 2-3 wk to 0.5-2 mg/kg/dose QHS (Harriet Lane 24e p.857)."},
{"route": "Oral", "frequency": "Once at bedtime (QHS)", "unit": "mg/kg/dose", "perKg": true, "value": 0.25, "doseBasis": "per-dose", "label": "PER DOSE — child 8 yr and over, migraine prophylaxis starting dose at bedtime (HL; max 100 mg/day)", "minAgeMonths": 96, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 100, "maxDose": "100 mg/day", "notes": "HL migraine prophylaxis (limited data), child 8 yr and over: start 0.25 mg/kg/dose QHS, increase every 2 wk by 0.25 mg/kg/dose to 1 mg/kg/24 hr, max 100 mg/24 hr (Harriet Lane 24e p.857)."}
],
  "metabolism": "Pharmacogenomic Dosing Considerations for CYP2D6 and CYP2C19 Phenotypes Phenotype CYP2D6 Ultra- rapid Metabolizer CYP2D6 Normal Metabolizer CYP2D6 Intermediate Metabolizer CYP2D6 Poor Metabolizer CYP2C19 Ultra- rapid or Rapid Metabolizer Avoid use; use alternative therapy Consider alternative therapy not metabolized by CYP2C19 Consider alternative therapy not metabolized by CYP2C19 Avoid use; use alternative therapy CYP2C19 Normal Metabolizer Avoid use but if use necessary, titrate to higher target dose Use recommended initial dose Consider a 25% initial dose reduction Avoid use but if use necessary, consider 50% initial dose reduction CYP2C19 Intermediate Metabolizer Avoid use; use alternative therapy Use recommended initial dose Consider a 25% initial dose reduction Avoid use but if use necessary, consider 50% initial dose reduction CYP2C19 Poor Metabolizer Avoid use; use alternative therapy Avoid use but if use necessary, consider 50% initial dose reduction Avoid use; use alternative therapy Avoid use; use alternative therapy Clinical Pharmacology and Therapeutics 2016;102(1):37\u201344.",
  "excretion": "",
  "monitoring": [
   "Monitor ECG, BP, and heart rate (HR) for doses >3 mg/kg/24 hr",
   "Monitor ECG, BP, CBC at start of therapy and with dose changes"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.857 (Amitriptyline monograph)"
 },
 {
  "id": "f-amoxicillin-clavulanic-acid-syrup",
  "name": "Amoxicillin-clavulanic Acid",
  "drugClass": "Antibiotic, aminopenicillin with \u03b2 -lactamase inhibitor",
  "category": "syrup",
  "indications": ["Bacterial infections (susceptible organisms, incl. beta-lactamase producers)"],
  "contraindications": [
   "patients with a history of cholestatic jaundice/hepatic dysfunction associated with amoxicillin\u2013clavulanic acid"
  ],
  "dosing": [
 {
  "value": 30,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours",
  "notes": "Daily total — NOT a single dose. 30 mg/kg/day Oral, Every 12 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL infant 1 to under 3 mo (p.861).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant 1 to under 3 mo, divided Q12 hr (HL; NOT a single dose)",
  "minAgeMonths": 1,
  "maxAgeMonths": 3,
  "maxAgeExclusive": true
 },
 {
  "min": 20,
  "max": 40,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 8 hours",
  "notes": "Daily total — NOT a single dose. 20–40 mg/kg/day Oral, Every 8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child 3 mo and over TID dosing; at 40 kg and over use adult dosage (p.861).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 3 mo and over and under 40 kg, TID divided Q8 hr (HL; NOT a single dose)",
  "minAgeMonths": 3,
  "maxWeightKg": 40,
  "maxWeightExclusive": true
 },
 {
  "value": 90,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 8-12 hours",
  "notes": "Daily total — NOT a single dose. 90 mg/kg/day Oral, Every 8-12 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL high-dose 90 mg/kg/day (14:1 form) from 3 mo and under 40 kg; at 40 kg and over use adult dosage (p.861).",
  "doseBasis": "per-day",
  "maxDailyDosePerKg_num": 90, "maxDose": "90 mg/kg/day", "label": "DAILY TOTAL — child 3 mo and over and under 40 kg, high-dose divided Q8-12 hr (HL; NOT a single dose)",
  "minAgeMonths": 3,
  "maxWeightKg": 40,
  "maxWeightExclusive": true
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.860 (Amoxicillin-clavulanic Acid monograph)"
 },
 {
  "id": "f-amphetamine-syrup",
  "name": "Amphetamine",
  "drugClass": "CNS stimulant",
  "category": "syrup",
  "indications": ["Attention-deficit/hyperactivity disorder"],
  "contraindications": [],
  "dosing": [
   {
    "value": 5,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "5 mg Oral, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "fixed"
   , "label": "ADHD starting dose — age 6 yr and over", "minAgeMonths": 72 },
   {
    "min": 2.5,
    "max": 10,
    "unit": "mg/day",
    "perKg": false,
    "route": "Oral",
    "notes": "Daily total — NOT a single dose. 2.5–10 mg/day Oral. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable",
    "label": "ADHD daily total — titrate by age/response (see notes)"
   , "calculable": false },
   {
    "min": 5,
    "max": 60,
    "unit": "mg/day",
    "perKg": false,
    "route": "Oral",
    "frequency": "Daily",
    "notes": "Daily total — NOT a single dose. 5–60 mg/day Oral, Daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable",
    "label": "ADHD daily total — titrate by age/response (see notes)"
   , "calculable": false }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Growth), abdominal pain, anxiety, mood swings, and agitation"
  ],
  "adverseReactions": [
   "Headache, insomnia, anorexia (monitor growth), abdominal pain, anxiety, mood swings",
   "Agitation"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.862 (Amphetamine monograph)"
 },
 {
  "id": "f-amphotericin-b-lipid-complex-ivInfusion",
  "name": "Amphotericin B Lipid Complex",
  "drugClass": "Abelcet, ABLC Antifungal, polyene",
  "category": "ivInfusion",
  "indications": ["Invasive fungal infections, incl. candidiasis and cryptococcal meningitis"],
  "contraindications": [],
  "dosing": [
{"route": "IV", "frequency": "Once daily", "unit": "mg/kg/day", "perKg": true, "doseBasis": "per-day", "label": "PER DAY — systemic fungal infection other than candidiasis, once-daily IV dose (age: at least 1 mo)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL general IV dose 5 mg/kg/24 hr once daily (Harriet Lane 24e p.864). Candidiasis has its own 3-5 mg/kg/day row below - do not use the candidiasis low end for other systemic infection. Infusion rate 2.5 mg/kg/hr in D5W; do not use an in-line filter. Specialist use; neonatal lipid-formulation tissue-penetration concerns in HL - neonatal use is specialist-only and not calculated here.", "value": 5},
{"route": "IV", "frequency": "Once daily", "unit": "mg/kg/day", "perKg": true, "doseBasis": "per-day", "label": "PER DAY — candidiasis, once-daily IV dose (age: at least 1 mo)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL candidiasis 3-5 mg/kg/24 hr IV once daily (Harriet Lane 24e p.864). This range is candidiasis-only; other systemic infection is 5 mg/kg/day (row above). Infusion rate 2.5 mg/kg/hr; no in-line filter.", "min": 3, "max": 5},
{"route": "IV", "frequency": "Once daily", "unit": "mg/kg/day", "perKg": true, "doseBasis": "per-day", "label": "PER DAY — cryptococcal meningitis, once-daily IV dose with flucytosine or fluconazole (age: at least 1 mo)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL cryptococcal meningitis 5 mg/kg/24 hr IV once daily, in combination with flucytosine or fluconazole for HIV (Harriet Lane 24e p.864). Infusion rate 2.5 mg/kg/hr; no in-line filter.", "value": 5}
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor renal, hepatic, electrolyte, and hematologic status closely"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.864 (Amphotericin B Lipid Complex monograph)"
 },
 {
  "id": "f-amphotericin-b-liposomal-ivInfusion",
  "name": "Amphotericin B, Liposomal",
  "drugClass": "Antifungal, polyene",
  "category": "ivInfusion",
  "indications": ["Invasive fungal infections, incl. candidiasis and cryptococcal disease"],
  "contraindications": [],
  "dosing": [
 {
  "min": 3,
  "max": 5,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Once daily",
  "notes": "Daily total — NOT a single dose. 3–5 mg/kg/day IV, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Specialist use; indication-specific HL doses differ (empiric 3, cryptococcal 6 mg/kg/day). Neonatal lipid-formulation use is specialist-only, not calculated here. HL suggested upper limit 10 mg/kg/24 hr structured as per-kg ceiling (p.865).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant/child 1 mo and over, systemic fungal infection, once daily (HL; specialist)", "maxDailyDosePerKg_num": 10,
  "minAgeMonths": 1
 },
 {
  "value": 6, "unit": "mg/kg/day", "perKg": true, "route": "IV", "frequency": "Once daily",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant/child 1 mo and over, cryptococcal meningitis in HIV, once daily (HL; specialist)", "maxDailyDosePerKg_num": 10,
  "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true,
  "notes": "HL p.865: liposomal amphotericin cryptococcal meningitis in HIV 6 mg/kg/day IV once daily (daily total, not a single dose) — above the 3-5 mg/kg/day systemic row. Empiric febrile neutropenia is 3 mg/kg/day (Harriet Lane 24e p.865)."
 },
 {
  "min": 1,
  "max": 2,
  "unit": "mg",
  "perKg": false,
  "route": "IV",
  "frequency": "Once daily",
  "notes": "1–2 mg IV, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
  "doseBasis": "non-calculable",
  "label": "Liposomal amphotericin — weight-based mg/kg/day, see monograph (not a fixed mg dose)",
  "calculable": false
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Renal, hepatic, electrolyte, and hematologic status"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.865 (Amphotericin B, Liposomal monograph)"
 },
  {
  "id": "f-ampicillin-sulbactam-ivInfusion",
  "name": "Ampicillin/sulbactam",
  "drugClass": "Antibiotic, aminopenicillin with β -lactamase inhibitor",
  "category": "syrup",
  "indications": [
   "Dosage based on ampicillin component"
  ],
  "contraindications": [
   "Dosage based on ampicillin component"
  ],
  "dosing": [
   {
    "value": 100,
    "unit": "mg/kg/day",
    "perKg": true,
    "route": "IV",
    "frequency": "Every 12 hours",
    "notes": "Daily total — NOT a single dose. 100 mg/kg/day IV, Every 12 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "per-day",
    "label": "Premature neonate (daily total) — neonatal only",
    "maxAgeMonths": 1, "maxAgeExclusive": true
   },
   {
    "min": 100,
    "max": 200,
    "unit": "mg/kg/day",
    "perKg": true,
    "route": "IV",
    "frequency": "Every 4-6 hours",
    "notes": "Daily total — NOT a single dose. 100–200 mg/kg/day IV, Every 4-6 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "per-day",
    "label": "Child from 1 mo (daily total)",
    "minAgeMonths": 1
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor hepatic function in patients with hepatic impairment"
  ],
  "adverseReactions": [
   "Reported include abdominal pain, melena, gastritis, stomatitis, dyspepsia, black hairy tongue, dizziness, dyspnea, ten, urticaria",
   "Linear iga bullous dermatosis"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.867 (Ampicillin/sulbactam monograph)",
  "formulations": [
   "750 mg / 1.5 g / 3 g vials (2:1)"
  ]
 },
 {
  "id": "f-anakinra-ivInfusion",
  "name": "Anakinra",
  "drugClass": "Interleukin-1 receptor antagonist, disease-modifying",
  "category": "ivInfusion",
  "indications": [
   "Rheumatoid arthritis"
  ],
  "contraindications": [],
  "dosing": [
 {
  "min": 1,
  "max": 2,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "SC",
  "frequency": "Once daily",
  "notes": "Daily total — NOT a single dose. 1–2 mg/kg/day SC, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL CINCA/NOMID-type syndrome and DIRA starting dose; may increase to max 8 mg/kg/day. JIA maxima differ: systemic-onset max initial 100 mg/dose, max 4 mg/kg/dose up to 200 mg/dose; polyarticular row below max 100 mg/dose. Specialist use (p.867).",
  "doseBasis": "per-day",
  "maxDailyDosePerKg_num": 8, "maxDose": "8 mg/kg/day", "label": "DAILY TOTAL — infant/child/adolescent 1 mo and over, CINCA/NOMID-type and DIRA starting dose once daily (HL; specialist)",
  "minAgeMonths": 1
 },
 {
  "value": 1,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "SC",
  "frequency": "Once daily",
  "notes": "1 mg/kg/dose SC, Once daily. HL polyarticular JIA child 2 yr and over (p.867).",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child 2 yr and over, polyarticular JIA once daily (HL; max 100 mg/dose)",
  "minAgeMonths": 24,
  "maxSingleDose_num": 100,
  "maxDose": "100 mg/dose"
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Injection site reactions, abdominal symptoms (pain, nausea, vomiting, diarrhea), arthralgia, headache, nasopharyngitis, upper respiratory infections",
   "Fever"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.867 (Anakinra monograph)"
 },
 {
  "id": "f-arginine-hydrochloride-injectable-preparation-ivInfusion",
  "name": "Arginine Hydrochloride Injectable Preparation",
  "drugClass": "treatment agent, growth hormone diagnostic agent",
  "category": "ivInfusion",
  "indications": ["Urea-cycle disorder hyperammonaemia (specialist)", "Metabolic alkalosis / growth-hormone testing (monograph uses)"],
  "contraindications": [
   "renal or hepatic failure"
  ],
  "dosing": [
   {
 "value": 1,
 "unit": "g/kg/hr",
 "perKg": true,
 "route": "IV",
 "notes": "Harriet Lane arginine hydrochloride monograph: dose is calculated from chloride deficit; do not exceed IV infusion rate 1 g/kg/hr. This row must not be used as a dose calculation.",
 "doseBasis": "non-calculable",
 "label": "UNVERIFIED as a dose — 1 g/kg/hr is the HL maximum infusion RATE, not a dose; do not calculate",
 "calculable": false
}
  ],
  "metabolism": "Arginine hydrochloride is metabolized to nitrogen-containing products for renal excretion.",
  "excretion": "Arginine hydrochloride is metabolized to nitrogen-containing products for renal excretion.",
  "monitoring": [
   "Acid/base status"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.869 (Arginine hydrochloride―injectable monograph)"
 },
 {
  "id": "f-ascorbic-acid-tablet",
  "name": "Ascorbic Acid",
  "drugClass": "Water-soluble vitamin A/",
  "category": "tablet",
  "indications": ["Vitamin C deficiency / supplementation"],
  "contraindications": [],
  "dosing": [
   {
    "min": 100,
    "max": 300,
    "unit": "mg/day",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "Daily total \u2014 NOT a single dose. 100\u2013300 mg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose \u2014 divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded \u2014 confirm the band before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Daily total \u2014 NOT a single dose \u2014 population band not encoded, see notes",
    "calculable": false
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "respectively"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.871 (Ascorbic Acid monograph)"
 },
 {
  "id": "f-aspirin-tablet",
  "name": "Aspirin",
  "drugClass": "Nonsteroidal anti-inflammatory agent, antiplatelet agent, analgesic",
  "category": "tablet",
  "indications": ["Pain and fever (analgesic/antipyretic; Reye warning)", "Inflammatory conditions (anti-inflammatory doses)", "Antiplatelet therapy (monograph use)"],
  "contraindications": [],
  "dosing": [
 {
  "min": 10,
  "max": 15,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 4-6 hours",
  "notes": "10–15 mg/kg/dose Oral, Every 4-6 hours. HL up to 60-80 mg/kg/day, max 4 g/day. Do not use under 16 yr for varicella/flu-like illness (Reye risk) (p.872).",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child 12 mo and over, analgesic/antipyretic (HL 'child'; Reye warning in notes)",
  "minAgeMonths": 12,
  "maxDailyDose_num": 4000,
  "maxDailyDosePerKg_num": 80,
  "maxDose": "4000 mg/day"
 },
 {
  "min": 60,
  "max": 100,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 6-8 hours",
  "notes": "Daily total — NOT a single dose. 60–100 mg/kg/day Oral, Every 6-8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL anti-inflammatory total; Kawasaki dosing is indication-specific in the monograph (p.872).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, anti-inflammatory divided Q6-8 hr (HL 'child'; NOT a single dose)",
  "minAgeMonths": 12
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "GI upset",
   "allergic reactions",
   "liver toxicity",
   "decreased platelet aggregation"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.872 (Aspirin monograph)"
 },
 {
  "id": "f-atomoxetine-tablet",
  "name": "Atomoxetine",
  "drugClass": "Norepinephrine reuptake inhibitor, ADHD agent",
  "category": "tablet",
  "indications": ["Attention-deficit/hyperactivity disorder"],
  "contraindications": [
   "Patients with narrow-angle glaucoma, pheochromocytoma",
   "Severe cardiac disorders"
  ],
  "dosing": [
 {
  "value": 0.5,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Once daily in the morning (QAM) — starting dose",
  "notes": "HL child 6 yr and over, 70 kg and under: START approx 0.5 mg/kg/day PO QAM once daily (NOT divided BID at the start); increase after min 3 days to approx 1.2 mg/kg/day QAM or BID (target row below); max lesser of 1.4 mg/kg/day or 100 mg/day. Over 70 kg start is fixed 40 mg QAM (p.873).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 6 yr and over and 70 kg and under, ADHD STARTING dose QAM once daily (HL; BID split only at target)",
  "minAgeMonths": 72,
  "maxWeightKg": 70,
  "maxDailyDose_num": 100, "maxDailyDosePerKg_num": 1.4,
  "maxDose": "100 mg/day"
 },
 {
  "value": 1.2, "unit": "mg/kg/day", "perKg": true, "route": "Oral",
  "frequency": "Once daily QAM or divided BID (morning and late afternoon/early evening) — target dose",
  "notes": "HL target after min 3 days at the starting dose: approx 1.2 mg/kg/day PO QAM or divided BID; max lesser of 1.4 mg/kg/day or 100 mg/day (p.873). Daily total — if divided BID, each dose is half this figure.",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 6 yr and over and 70 kg and under, ADHD TARGET dose QAM or BID (HL; NOT a single dose if divided)",
  "minAgeMonths": 72, "maxWeightKg": 70,
  "maxDailyDose_num": 100, "maxDailyDosePerKg_num": 1.4, "maxDose": "100 mg/day"
 },
 {
  "value": 40,
  "unit": "mg/dose",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily in the morning (QAM) — starting dose",
  "notes": "HL child 6 yr and over, over 70 kg: start 40 mg PO QAM, increase after min 3 days to approx 80 mg/24 hr QAM or BID; after 2-4 wk may increase to max 100 mg/24 hr (p.873). 40 mg is the once-daily starting dose, NOT 40 mg twice daily.",
  "doseBasis": "fixed",
  "label": "FIXED DOSE — child 6 yr and over and over 70 kg, ADHD starting dose 40 mg QAM (HL >70 kg band)",
  "minAgeMonths": 72,
  "minWeightKg": 70,
  "minWeightExclusive": true,
  "maxSingleDose_num": 40,
  "maxDailyDose_num": 100,
  "maxDose": "100 mg/day"
 }
],
  "metabolism": "Atomoxetine is a CYP2D6 substrate; compared with normal metabolizers, poor 2D6 metabolizers have been reported to have higher rates of adverse effects (insomnia, weight loss, constipation, depression, tremor, and excoriation) and greater improvement of ADHD symptoms with lower final dose requirements.",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "(insomnia, weight loss, constipation, depression, tremor",
   "Excoriation)",
   "Greater improvement of adhd symptoms with lower final dose requirements"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.873 (Atomoxetine monograph)"
 },
 {
  "id": "f-atovaquone-syrup",
  "name": "Atovaquone",
  "drugClass": "Antiprotozoal",
  "category": "syrup",
  "indications": [
   "Toxoplasma gondii for HIV patients"
  ],
  "contraindications": [
   "Treatment",
   "PO once daily Toxoplasma gondii for HIV patients"
  ],
  "dosing": [
 {
  "min": 30,
  "max": 40,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Twice daily",
  "maxDose": "1500 mg/day",
  "notes": "Daily total — NOT a single dose. 30–40 mg/kg/day Oral, Twice daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child treatment; infants 4-24 mo may require 45 mg/kg/day (p.874).",
  "maxDailyDose_num": 1500,
  "adultMaxDose_num": 1500,
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 25 mo and over, PCP treatment divided BID (HL over-24-mo band; NOT a single dose)",
  "minAgeMonths": 25
 },
 {
  "value": 45, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Twice daily",
  "maxDose": "1500 mg/day", "maxDailyDose_num": 1500, "adultMaxDose_num": 1500, "doseBasis": "per-day",
  "notes": "HL infants 4-24 mo may require 45 mg/kg/day PCP treatment divided BID with fatty food, max 1500 mg/day (Harriet Lane 24e p.874). Daily total — NOT a single dose.",
  "label": "DAILY TOTAL — infant/child 4 mo to under 25 mo, PCP treatment divided BID (HL 4-24 mo 45 mg/kg/day; NOT a single dose)",
  "minAgeMonths": 4, "maxAgeMonths": 25, "maxAgeExclusive": true
 },
 {
  "value": 750,
  "unit": "mg/dose",
  "perKg": false,
  "route": "Oral",
  "frequency": "Twice daily",
  "notes": "750 mg twice daily is the ADULT Pneumocystis treatment dose. Children: 30-40 mg/kg/day PO divided twice daily with fatty food, maximum 1500 mg/day (4-24 mo may need 45 mg/kg/day). Do not give the adult fixed dose to a child. Confirm indication and organ function in the current formulary before prescribing.",
  "doseBasis": "non-calculable",
  "label": "Adult PCP treatment dose — children are weight-based (see notes)",
  "calculable": false
 },
 {
  "min": 30,
  "max": 40,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Once daily",
  "maxDose": "1500 mg/day",
  "notes": "Daily total — NOT a single dose. 30–40 mg/kg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL prophylaxis: 1-3 mo or over 24 mo 30-40 mg/kg/day; 4-24 mo 45 mg/kg/day (p.874).",
  "maxDailyDose_num": 1500,
  "adultMaxDose_num": 1500,
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 25 mo and over, PCP prophylaxis once daily (HL over-24-mo band; NOT a single dose)",
  "minAgeMonths": 25
 },
 {
  "min": 30,
  "max": 40,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Once daily",
  "maxDose": "1500 mg/day",
  "notes": "Daily total — NOT a single dose. 30–40 mg/kg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL prophylaxis: 1-3 mo or over 24 mo 30-40 mg/kg/day; 4-24 mo 45 mg/kg/day (p.874).",
  "maxDailyDose_num": 1500,
  "adultMaxDose_num": 1500,
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant 1 mo to under 4 mo, PCP prophylaxis once daily (HL 1-3 mo band; NOT a single dose)",
  "minAgeMonths": 1,
  "maxAgeMonths": 4, "maxAgeExclusive": true
 },
 {
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Once daily",
  "maxDose": "1500 mg/day",
  "notes": "Daily total — NOT a single dose. 30–40 mg/kg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL prophylaxis: 1-3 mo or over 24 mo 30-40 mg/kg/day; 4-24 mo 45 mg/kg/day (p.874).",
  "maxDailyDose_num": 1500,
  "adultMaxDose_num": 1500,
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant/child 4 mo to under 25 mo, PCP prophylaxis once daily (HL 4-24 mo band)",
  "minAgeMonths": 4,
  "value": 45,
  "maxAgeMonths": 25, "maxAgeExclusive": true
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.874 (Atovaquone monograph)"
 },
 {
  "id": "f-atropine-sulfate-nebulizer",
  "name": "Atropine Sulfate",
  "drugClass": "Pen and Isopto Atropine Anticholinergic agent",
  "category": "ivInfusion",
  "indications": [
   "IM prior to other premedications",
   "IV/IO/IM"
  ],
  "contraindications": [
   "IM prior to other premedications"
  ],
  "dosing": [
 {
  "min": 0.01,
  "max": 0.02,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV/IM",
  "maxAgeMonths": 1, "maxAgeExclusive": true,
  "doseBasis": "per-dose",
  "frequency": "Single dose before other premedications",
  "label": "PER DOSE — neonate preintubation (HL)",
  "notes": "Neonate preintubation 0.01-0.02 mg/kg/dose IV over 1 min or IM before other premedications. HL cautions a routine 0.1 mg minimum may overdose younger patients (p.875)."
 },
 {
  "value": 0.02,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV/IO/IM",
  "minAgeMonths": 1,
  "maxAgeMonths": 144,
  "maxAgeExclusive": true,
  "maxDose": "0.5 mg/dose",
  "maxSingleDose_num": 0.5,
  "doseBasis": "per-dose",
  "frequency": "Single dose; may repeat once if needed (max total 1 mg)",
  "label": "PER DOSE — child bradycardia/preintubation (max 0.5 mg/dose) (age: at least 1 mo and under 12 yr)",
  "notes": "Child 0.02 mg/kg/dose IV/IO/IM, max single dose 0.5 mg, max total 1 mg (Harriet Lane 24e p.875)."
 },
 {
  "value": 0.02,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV/IO/IM",
  "minAgeMonths": 144,
  "maxDose": "1 mg/dose",
  "maxSingleDose_num": 1,
  "doseBasis": "per-dose",
  "frequency": "Single dose; may repeat once if needed (max total 2 mg)",
  "label": "PER DOSE — adolescent bradycardia (max 1 mg/dose)",
  "notes": "Adolescent 0.02 mg/kg/dose IV/IO/IM, max single dose 1 mg, max total 2 mg (Harriet Lane 24e p.875)."
 },
 {
  "min": 0.04,
  "max": 0.06,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "ET tube only",
  "minAgeMonths": 1,
  "doseBasis": "per-dose",
  "frequency": "Single ET dose; may repeat once if needed (no ET maximum stated in HL)",
                    "label": "PER DOSE — child 1 mo and over, ET TUBE ONLY (not IV) bradycardia (HL; no ET maximum stated, IV maxima do not apply)",
    "maxAgeMonths": 216,
    "maxAgeExclusive": true,
  "notes": "ET tube administration only: 0.04-0.06 mg/kg diluted to 1-2 mL, followed by 1 mL NS; may repeat once. Never give this figure IV (Harriet Lane 24e p.875). HL monograph gives no ET maximum; do not extrapolate IV cap (p.875)."
 },
 {
  "min": 0.025,
  "max": 0.05,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "Nebulized",
  "minAgeMonths": 1,
  "maxDose": "2.5 mg/dose",
  "maxSingleDose_num": 2.5,
  "frequency": "Every 6-8 hours",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child bronchospasm, nebulised (HL) (age: at least 1 mo)",
  "notes": "Bronchospasm: 0.025-0.05 mg/kg/dose (max 2.5 mg/dose) in 2.5 mL NS Q6-8 hr via nebulizer, using injectable solution (Harriet Lane 24e p.875)."
 }
],
  "formulations": [
   "Injection (vials): 0.4, 1 mg/mL Injection (prefilled syringe): 0.25 mg/5 mL, 0.5 mg/5 mL, 1 mg/10 mL Ophthalmic Dosage Forms:"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.875 (Atropine Sulfate monograph)"
 },
 {
  "id": "f-azathioprine-syrup",
  "name": "Azathioprine",
  "drugClass": "Immunosuppressant",
  "category": "ivInfusion",
  "indications": ["Immunosuppression — transplant rejection prophylaxis and autoimmune disease"],
  "contraindications": [],
  "dosing": [
 {
  "min": 3,
  "max": 5,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV/PO",
  "frequency": "Once daily",
  "notes": "Daily total — NOT a single dose. 3–5 mg/kg/day IV, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL initial 3-5 mg/kg/day; maintenance 1-3 mg/kg/day (p.876).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, initial dose once daily (HL 'child'; specialist)",
  "minAgeMonths": 12
 }
],
  "formulations": [
   "Oral suspension: 50 mg/mL",
   "Tabs: Imuran and generics: 50 mg (scored) Azasan and generics: 75, 100 mg (scored)"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor CBC, platelets, total bilirubin, alkaline phosphatase, BUN, and creatinine"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.876 (Azathioprine monograph)"
 },
 {
  "id": "f-azelastine-syrup",
  "name": "Azelastine",
  "drugClass": "Antihistamine",
  "category": "topical",
  "indications": ["Allergic rhinitis (nasal spray rows)", "Allergic conjunctivitis (ophthalmic form in monograph)"],
  "contraindications": [],
  "dosing": [
   {
    "value": 137,
    "unit": "mcg",
    "perKg": false,
    "route": "Intranasal",
    "notes": "137 mcg per spray Intranasal, 1 spray in each nostril twice daily (age-banded). Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Nasal spray — sprays per nostril by age (see notes)"
   , "calculable": false },
   {
    "value": 205.5,
    "unit": "mcg",
    "perKg": false,
    "route": "Intranasal",
    "notes": "205.5 mcg per spray Intranasal, 1 spray in each nostril twice daily (age-banded). Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Nasal spray — sprays per nostril by age (see notes)"
   , "calculable": false }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.877 (Azelastine monograph)"
 },
 {
  "id": "f-azelastine-and-fluticasone-syrup",
  "name": "Azelastine and Fluticasone",
  "drugClass": "Intranasal antihistamine and corticosteroid combination",
  "category": "topical",
  "indications": [
   "Seasonal allergic rhinitis"
  ],
  "contraindications": [],
  "dosing": [
   {
    "unit": "spray",
    "perKg": false,
    "calculable": false,
    "route": "Intranasal",
    "frequency": "Twice daily",
    "label": "Seasonal allergic rhinitis nasal spray — child over 6 yr/adolescent/adult, 1 spray each nostril BID (HL)",
    "notes": "Allergic rhinitis \u2014 nasal spray. Non-calculable in this app \u2014 use the stated band/table or specialist guidance; do not treat as a fixed dose for every child. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable"
   }
  ],
  "formulations": [
   "Oral suspension: 100 mg/5 mL (15 mL), 200 mg/5 mL (15, 22.5, 30 mL); see remarks Oral powder (sachet): 1 g (3s)"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor growth velocity in children with prolonged use"
  ],
  "adverseReactions": [
   "Drowsiness"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.878 (Azelastine and Fluticasone monograph)"
 },
 {
  "id": "f-aztreonam-nebulizer",
  "name": "Aztreonam",
  "drugClass": "and generic intravenous products Antibiotic, monobactam",
  "category": "nebulizer",
  "indications": ["Bacterial infections (susceptible Gram-negative organisms)", "Cystic fibrosis pulmonary infection (nebulized row)"],
  "contraindications": [],
  "dosing": [
 {
  "value": 30,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV",
  "notes": "HL neonatal aztreonam 30 mg/kg/dose IV/IM with interval by gestational/postnatal age table; higher doses may be needed for meningitis (p.880). Select the table band before prescribing.",
  "doseBasis": "non-calculable",
  "label": "PER DOSE — neonate 1 mo and under, interval by age/weight table (see notes; not calculable from one row)",
  "calculable": false,
  "maxAgeMonths": 1
 },
 {
  "min": 90,
  "max": 120,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV/IM",
  "frequency": "Every 6-8 hours",
  "notes": "Daily total — NOT a single dose. 90–120 mg/kg/day IV, Every 6-8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child max 2 g/dose and 8 g/day; cystic fibrosis dosing is higher and indication-specific (p.880).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, IV/IM divided Q6-8 hr (HL 'child'; NOT a single dose)",
  "minAgeMonths": 12,
  "maxDailyDose_num": 8000,
  "maxSingleDose_num": 2000,
  "maxDose": "8000 mg/day"
 },
 {
  "value": 75,
  "unit": "mg",
  "perKg": false,
  "route": "Nebulized",
  "frequency": "Three times daily",
  "notes": "75 mg Nebulized, Three times daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
  "doseBasis": "fixed",
  "label": "Nebulized (CF) — age 7 yr and over",
  "minAgeMonths": 84
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.880 (Aztreonam monograph)"
 },
 {
  "id": "f-bacitracin-polymyxin-b-tablet",
  "name": "Bacitracin / Polymyxin B",
  "drugClass": "Polysporin Topical and others Antibiotic, topical",
  "category": "topical",
  "indications": [
   "BACITRACIN",
   "POLYMYXIN B"
  ],
  "contraindications": [],
  "dosing": [
   {
    "unit": "application",
    "perKg": false,
    "calculable": false,
    "doseBasis": "non-calculable",
    "route": "Ophthalmic/Otic (preparation-specific)",
    "label": "Topical preparation \u2014 apply per product directions",
    "notes": "Bacitracin/polymyxin B is a topical ophthalmic/otic preparation; apply per product directions. Not a weight-based mg dose. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "frequency": "Every 3-12 hours"
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Temporary blurred vision",
   "Retard corneal healing"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.881 (Bacitracin ± polymyxin b monograph)"
 },
  {
  "id": "f-baclofen-syrup",
  "name": "Baclofen",
  "drugClass": "Centrally acting skeletal muscle relaxant",
  "category": "syrup",
  "indications": [
   "Spasticity of cerebral origin (e.g. cerebral palsy)",
   "Spasticity from spinal cord lesions"
  ],
  "contraindications": [
   "Hypersensitivity to baclofen",
   "Caution: renal impairment, seizure disorder"
  ],
  "dosing": [
   {
    "value": 2.5,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "notes": "2.5 mg Oral. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Oral starting dose — age/weight titration (see notes)",
    "calculable": false
   },
   {
    "value": 60,
    "unit": "mg/day",
    "perKg": false,
    "route": "Oral",
    "notes": "Daily total — NOT a single dose. 60 mg/day Oral. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Oral daily maximum by age — titrate (see notes)",
    "calculable": false
   },
   {
    "min": 24,
    "max": 1199,
    "unit": "mcg/day",
    "perKg": false,
    "route": "Intrathecal (pump) — specialist only",
    "notes": "Daily total — NOT a single dose. 24–1199 mcg/day Oral. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Intrathecal daily range — specialist pump dosing, never oral",
    "calculable": false
   }
  ],
  "metabolism": "",
  "excretion": "Approximately 70%–80% of the drug is excreted in the urine unchanged.",
  "monitoring": [
   "Sedation / level of consciousness",
   "Muscle tone and function",
   "Withdrawal signs if doses missed"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.881 (Baclofen monograph)",
  "formulations": [
   "10 mg tablet",
   "5 mg/5 mL oral solution (1 mg/mL)"
  ]
 },
 {
  "id": "f-benzoyl-peroxide-tablet",
  "name": "Benzoyl Peroxide",
  "drugClass": "Topical acne product",
  "category": "topical",
  "indications": ["Acne vulgaris (topical)"],
  "contraindications": [
   "known history of hypersensitivity to product\u2019s components (benzoyl peroxide, clindamycin, or erythromycin)"
  ],
  "dosing": [
   {
    "unit": "application",
    "perKg": false,
    "calculable": false,
    "doseBasis": "non-calculable",
    "route": "Topical",
    "label": "Gel/cream \u2014 apply once daily",
    "notes": "Benzoyl peroxide is topical only: apply a thin layer to affected skin once daily, increasing as tolerated. Not an oral dose. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "frequency": "Once daily"
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "skin irritation",
   "stinging",
   "dryness",
   "peeling",
   "erythema",
   "edema",
   "contact dermatitis"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.884 (Benzoyl Peroxide monograph)"
 },
 {
  "id": "f-benztropine-mesylate-tablet",
  "name": "Benztropine Mesylate",
  "drugClass": "Anticholinergic agent, drug-induced dystonic reaction",
  "category": "tablet",
  "indications": ["Drug-induced dystonic reactions", "Parkinsonism (anticholinergic)"],
  "contraindications": [
   "Myasthenia gravis, gi/gu obstruction, untreated narrow-angle glaucoma",
   "Peptic ulcer"
  ],
  "dosing": [
 {
  "min": 0.02,
  "max": 0.05,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "Oral",
  "frequency": "Once daily to twice daily",
  "notes": "Over 3 yr: 0.02-0.05 mg/kg/dose PO once daily-BID (Harriet Lane 24e p.885); HL adult dose 1-4 mg/dose — 4 mg/dose cap on this row is DERIVED from the HL adult range as a safety ceiling, not an HL paediatric maximum. Avoid in young children per monograph caution.",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child over 3 yr, oral (HL)", "maxSingleDose_num": 4,
  "minAgeMonths": 36,
  "minAgeExclusive": true
 },
 {
  "value": 0.02,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IM/IV",
  "notes": "Acute dystonia: child 0.02 mg/kg/dose IM/IV once, max 1 mg/dose (Harriet Lane 24e p.885). Not an oral maintenance dose.",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child acute dystonic reaction, IM/IV single dose (HL; route corrected) (age: at least 3 yr)",
  "minAgeMonths": 36,
  "maxSingleDose_num": 1,
  "frequency": "Single dose"
 }
],
  "formulations": [
   "Injection: 1 mg/mL (2 mL)"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "anticholinergic side effects",
   "especially constipationdry mouth"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.885 (Benztropine Mesylate monograph)"
 },
 {
  "id": "f-betamethasone-syrup",
  "name": "Betamethasone",
  "drugClass": "Topical: Diprolene, Sernivo, and generics",
  "category": "syrup",
  "indications": [
   "Anti-inflammatory",
   "Valerate and dipropionate forms"
  ],
  "contraindications": [],
  "dosing": [
 {
  "min": 0.0175,
  "max": 0.125,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IM",
  "frequency": "Every 6-12 hours",
  "notes": "Daily total — NOT a single dose. 0.0175–0.125 mg/kg/day IM, Every 6-12 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child figure is IM, not oral; structured 9 mg/day cap is the HL adolescent/adult IM ceiling 0.6-9 mg/day applied as a safety ceiling (Harriet Lane 24e p.886).",
  "doseBasis": "per-day",
  "maxDailyDose_num": 9, "maxDose": "9 mg/day",
  "label": "DAILY TOTAL — child 12 mo and over, IM divided Q6-12 hr (HL 'child'; NOT oral, NOT a single dose)",
  "minAgeMonths": 12
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Hypertension, pseudotumor cerebri, acne, cushing syndrome, adrenal axis suppression, gi bleeding, hyperglycemia",
   "Osteoporosis"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.886 (Betamethasone monograph)"
 },
 {
  "id": "f-bismuth-subsalicylate-tablet",
  "name": "Bismuth Subsalicylate",
  "drugClass": "Relief Extra Strength, and many others including",
  "category": "tablet",
  "indications": ["Travellers' diarrhoea / upset stomach", "Helicobacter pylori combination therapy (row in this entry)"],
  "contraindications": [],
  "dosing": [
 {
  "value": 524,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Every 30 min to 1 hr PRN, max 8 doses/24 hr",
  "maxDailyDose_num": 4192, "maxDose": "4192 mg/day",
  "notes": "HL travellers' diarrhoea Q30 min to 1 hr PRN, max 8 doses/24 hr (derived daily ceiling 8 x 524 = 4192 mg/day). 524 mg PO per dose at 12 yr and over (younger bands: 3-5 yr 87.3 mg, 6-8 yr 174.7 mg, 9-11 yr 262 mg), max 8 doses/day. Salicylate — avoid with viral illness (Reye risk). Confirm indication and organ function in the current formulary before prescribing.",
  "doseBasis": "fixed",
  "label": "Travellers' diarrhoea — 12 yr and over",
  "minAgeMonths": 144
 },
 {
  "value": 8,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Twice daily",
  "notes": "Daily total — NOT a single dose. 8 mg/kg/day Oral, Twice daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child 8 mg/kg/day divided BID x 10-14 days. Salicylate: generally not under 16 yr with chickenpox/flu-like illness (p.888).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, H. pylori regimen divided BID (HL 'child'; NOT a single dose)", "maxDailyDosePerKg_num": 8,
  "minAgeMonths": 12
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "darkening of tongue and/or black stools",
   "GI upset",
   "impaction",
   "decreased platelet aggregation"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.888 (Bismuth Subsalicylate monograph)"
 },
 {
  "id": "f-bosentan-syrup",
  "name": "Bosentan",
  "drugClass": "Endothelin receptor antagonist",
  "category": "syrup",
  "indications": ["Pulmonary arterial hypertension"],
  "contraindications": [
   "Women who are or may become pregnant",
   "With concurrent use of cyclosporine (increases bosentan concentrations) or glyburide (increases risk for hepatotoxicity)"
  ],
  "dosing": [
   {
    "unit": "mg",
    "perKg": false,
    "calculable": false,
    "route": "Oral",
    "frequency": "Twice daily",
    "label": "Weight-banded PAH dosing \u2014 not a fixed dose",
    "notes": "Weight-banded PAH dosing \u2014 not a fixed dose. Non-calculable in this app \u2014 use the stated band/table or specialist guidance; do not treat as a fixed dose for every child. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable"
   }
  ],
  "formulations": [
   "Tabs: 62.5, 125 mg Dispersible tabs (to be dissolved in water to make an oral suspension): Tracleer: 32 mg (scored); contains aspartame"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Aminotransferase levels Q2 wk (if aminotransferase levels return to pretreatment levels, continue with most recent dosage or 62",
   "Aminotransferase at least Q2 wk"
  ],
  "adverseReactions": [
   "respiratory tract infections",
   "anemia (dose related)",
   "edema",
   "pyrexia"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.889 (Bosentan monograph)"
 },
 {
  "id": "f-budesonide-and-formoterol-nebulizer",
  "name": "Budesonide and Formoterol",
  "drugClass": "and long-acting \u03b2 2 -adrenergic agonist",
  "category": "nebulizer",
  "indications": ["Asthma maintenance (inhaled corticosteroid + long-acting beta-agonist)", "COPD maintenance (monograph use)"],
  "contraindications": [],
  "dosing": [
   {
    "value": 80,
    "unit": "mcg",
    "perKg": false,
    "route": "Inhaled",
    "frequency": "Twice daily",
    "notes": "Budesonide component dose Inhaled; combination inhaler strength/age band per product. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable",
    "calculable": false,
    "label": "Combination inhaler — strength/age band per product (see notes)"
   },
   {
    "value": 80,
    "unit": "mcg",
    "perKg": false,
    "route": "Inhaled",
    "frequency": "Once daily",
    "notes": "Budesonide component dose Inhaled; combination inhaler strength/age band per product. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable",
    "calculable": false,
    "label": "Combination inhaler — strength/age band per product (see notes)"
   },
   {
    "value": 160,
    "unit": "mcg",
    "perKg": false,
    "route": "Inhaled",
    "frequency": "Once daily",
    "notes": "Budesonide component dose Inhaled; combination inhaler strength/age band per product. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable",
    "calculable": false,
    "label": "Combination inhaler — strength/age band per product (see notes)"
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.892 (Budesonide and Formoterol monograph)"
 },
 {
  "id": "f-bumetanide-tablet",
  "name": "Bumetanide",
  "drugClass": "Loop diuretic",
  "category": "tablet",
  "indications": ["Oedema (loop diuretic)", "Hypertension (monograph use)"],
  "contraindications": [],
  "dosing": [
 {
  "min": 0.01,
  "max": 0.05,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "PO/IM/IV",
  "frequency": "Once daily or every other day",
  "doseBasis": "per-dose",
  "label": "PER DOSE — neonate/infant 6 mo and under (HL PO/IM/IV)",
  "maxAgeMonths": 6,
  "notes": "HL 6 mo and under: 0.01-0.05 mg/kg/dose PO/IM/IV once daily or every other day (p.893)."
 },
 {
  "min": 0.015,
  "max": 0.1,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "PO/IM/IV",
  "frequency": "Once daily to four times daily (max 10 mg/day)",
  "doseBasis": "per-dose",
  "label": "PER DOSE — infant/child over 6 mo (HL PO/IM/IV; max 10 mg/day)",
  "minAgeMonths": 6,
  "minAgeExclusive": true,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 10,
  "maxDose": "10 mg/day",
  "notes": "HL over 6 mo: 0.015-0.1 mg/kg/dose PO/IM/IV once daily-QID, max 10 mg/day (p.893)."
 }
],
  "formulations": [
   "Tabs: 0.5, 1, 2 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.893 (Bumetanide monograph)"
 },
 {
  "id": "f-butorphanol-ivInfusion",
  "name": "Butorphanol",
  "drugClass": "Narcotic, analgesic",
  "category": "ivInfusion",
  "indications": ["Moderate-to-severe pain (opioid analgesia)"],
  "contraindications": [
   "patients hypersensitive to benzethonium chloride"
  ],
  "dosing": [
 {
  "min": 0.01,
  "max": 0.02,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV",
  "frequency": "Every 3-4 hours",
  "notes": "Child 0.01-0.02 mg/kg/dose IV Q3-4 hr PRN, max 2 mg/dose (Harriet Lane 24e p.894).",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child (limited data), IV analgesia (HL) (age: at least 1 yr)",
  "minAgeMonths": 12,
  "maxSingleDose_num": 2
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Drowsiness, dizziness, insomnia (nasal spray), nausea, vomiting",
   "Nasal congestion (nasal spray)"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.894 (Butorphanol monograph)"
 },
 {
  "id": "f-caffeine-citrate-syrup",
  "name": "Caffeine Citrate",
  "drugClass": "Methylxanthine, respiratory stimulant",
  "category": "syrup",
  "indications": ["Apnoea of prematurity"],
  "contraindications": [],
  "dosing": [
 {
  "min": 20,
  "max": 25,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV/Oral",
  "frequency": "Once (loading)",
  "label": "Apnoea of prematurity — loading (caffeine citrate) (age: at least birth and under 12 mo)",
  "notes": "Apnoea of prematurity — loading (caffeine citrate). 20–25 mg/kg/dose IV/Oral, Once (loading). Confirm indication, age/weight band and organ function in the current formulary before prescribing. Neonatal/infant apnoea-of-prematurity dosing only — gated to under 12 months and up to 10 kg in this app; specialist use outside that population must not use this row. Doses are mg of caffeine citrate (20 mg citrate = 10 mg base).",
  "doseBasis": "per-dose",
  "minAgeMonths": 0,
  "maxAgeMonths": 12, "maxAgeExclusive": true,
  "maxWeightKg": 10
 },
 {
  "min": 5,
  "max": 10,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV/Oral",
  "frequency": "Once daily",
  "label": "Apnoea of prematurity — maintenance (caffeine citrate) (age: at least birth and under 12 mo)",
  "notes": "Apnoea of prematurity — maintenance (caffeine citrate). 5–10 mg/kg/dose IV/Oral, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. Neonatal/infant apnoea-of-prematurity dosing only — gated to under 12 months and up to 10 kg in this app; specialist use outside that population must not use this row. Doses are mg of caffeine citrate (20 mg citrate = 10 mg base).",
  "doseBasis": "per-dose",
  "minAgeMonths": 0,
  "maxAgeMonths": 12, "maxAgeExclusive": true,
  "maxWeightKg": 10
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Serum concentration to prevent toxicity"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.895 (Caffeine Citrate monograph)"
 },
 {
  "id": "f-calcitriol-syrup",
  "name": "Calcitriol",
  "drugClass": "Active form vitamin D, fat soluble",
  "category": "syrup",
  "indications": ["Hypoparathyroidism", "Renal osteodystrophy / secondary hyperparathyroidism (monograph uses)"],
  "contraindications": [
   "patients with hypercalcemia or vitamin D toxicity"
  ],
  "dosing": [
   {
    "value": 0.25,
    "unit": "mcg/dose",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "HL hypoparathyroidism, child over 1 yr and adult: initial dose 0.25 mcg/dose PO once daily; may increase by 0.25 mcg/day at 2-4 week intervals (p.895). Maintenance bands differ by age (1-5 yr 0.25-0.75 mcg/day; over 5 yr 0.5-2 mcg/day; under 1 yr 0.02-0.06 mcg/kg/day, limited data). Monitor calcium/phosphorus. Not for 25-OH vitamin D deficiency.",
    "doseBasis": "fixed"
   , "label": "Hypoparathyroidism initial dose — child over 1 yr (not at exactly 12 mo; HL)", "minAgeMonths": 12, "minAgeExclusive": true },
   {
    "min": 0.25,
    "max": 0.75,
    "unit": "mcg/dose",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "HL hypoparathyroidism maintenance 1-5 yr: 0.25-0.75 mcg/dose PO once daily (Harriet Lane 24e p.895). At exactly 12 mo this maintenance row applies; the initial-dose row is for over 1 yr.",
    "doseBasis": "fixed",
    "label": "Hypoparathyroidism maintenance — 12 mo to 60 mo inclusive (HL 1-5 yr band)",
    "minAgeMonths": 12, "maxAgeMonths": 60
   },
   {
 "min": 0.02,
 "max": 0.06,
 "unit": "mcg/kg/dose",
 "perKg": true,
 "route": "Oral",
 "frequency": "Once daily",
 "notes": "HL hypoparathyroidism maintenance under 1 yr (limited data): 0.02-0.06 mcg/kg/dose PO once daily; older children use fixed mcg doses (Harriet Lane 24e p.895).",
 "doseBasis": "per-dose",
 "label": "PER DOSE — neonate/infant under 1 yr hypoparathyroidism maintenance (HL under 1 yr, limited data)",
 "maxAgeMonths": 12,
 "maxAgeExclusive": true
},
   {
    "min": 0.5,
    "max": 2,
    "unit": "mcg/dose",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "HL hypoparathyroidism maintenance over 5 yr and adult: 0.5-2 mcg/dose PO once daily, titrated at 2-4 week intervals; monitor calcium/phosphorus (Harriet Lane 24e p.895). Not for 25-OH vitamin D deficiency.",
    "doseBasis": "fixed"
   , "label": "Hypoparathyroidism maintenance range — over 5 yr, from over 60 mo (HL; exactly 60 mo uses the 1-5 yr row; titrate)", "minAgeMonths": 60, "minAgeExclusive": true }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor serum calcium and phosphorus, and parathyroid hormone (PTH) in dialysis patients"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.895 (Calcitriol monograph)"
 },
 {
  "id": "f-calcium-acetate-tablet",
  "name": "Calcium Acetate",
  "drugClass": "elemental Ca Calcium supplement, phosphorus-lowering agent",
  "category": "tablet",
  "indications": ["Hyperphosphataemia — phosphate binder with meals", "Calcium supplementation"],
  "contraindications": [
   "ventricular fibrillation"
  ],
  "dosing": [
   {
    "min": 667,
    "max": 1000,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "notes": "667\u20131000 mg Oral with each meal to start (child/adolescent phosphate binder); titrate to phosphorus and calcium limits. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded \u2014 confirm the band before prescribing.",
    "doseBasis": "non-calculable",
    "frequency": "With each meal",
    "label": "Phosphate binder \u2014 start dose with each meal, titrate \u2014 population band not encoded, see notes",
    "calculable": false
   }
  ],
  "metabolism": "",
  "excretion": "Calcium is excreted in breast milk and is not expected to harm the infant, provided maternal serum calcium is appropriately monitored.",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.896 (Calcium Acetate monograph)"
 },
  {
  "id": "f-calcium-carbonate-syrup",
  "name": "Calcium Carbonate",
  "drugClass": "Antacid / calcium supplement",
  "category": "syrup",
  "indications": ["Antacid", "Calcium supplementation"],
  "contraindications": [],
  "dosing": [
   {
    "value": 1250,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "notes": "Antacid (as calcium carbonate): 2-5 yr and at least 10.9 kg: 400 mg/dose, max 1200 mg/day; 6-11 yr: 800 mg/dose, max 2400 mg/day; over 11 yr: 1000-3000 mg/dose, max 7500 mg/day. Hypocalcaemia dosing is by elemental calcium, weight-based. Select the band — a single fixed figure does not fit all ages. Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Antacid/supplement — age-banded, see notes",
    "calculable": false
   },
   {
    "value": 400,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "notes": "Antacid (as calcium carbonate): 2-5 yr and at least 10.9 kg: 400 mg/dose, max 1200 mg/day; 6-11 yr: 800 mg/dose, max 2400 mg/day; over 11 yr: 1000-3000 mg/dose, max 7500 mg/day. Hypocalcaemia dosing is by elemental calcium, weight-based. Select the band — a single fixed figure does not fit all ages. Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Antacid/supplement — age-banded, see notes",
    "calculable": false
   }
  ],
  "metabolism": "",
  "excretion": "Calcium is excreted in breast milk and is not expected to harm the infant, provided maternal serum calcium is appropriately monitored.",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.896 (Calcium Carbonate monograph)"
 },
 {
  "id": "f-calcium-citrate-tablet",
  "name": "Calcium Citrate",
  "drugClass": "Plus, Citracal Slow Release, Citracal Gummies, Viactiv",
  "category": "tablet",
  "indications": [
   "Hypocalcemia"
  ],
  "contraindications": [],
  "dosing": [
                {
                    "min": 50,
                    "max": 150,
                    "unit": "mg/kg/day",
                    "perKg": true,
                    "route": "Oral",
                    "frequency": "Every 4-6 hours",
                    "maxDose": "1 g/day",
                    "notes": "Daily total — NOT a single dose. 50–150 mg/kg/day Oral, Every 4-6 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                    "maxDailyDose_num": 1000,
                    "adultMaxDose_num": 1000,
                    "doseBasis": "per-day",
                    "label": "DAILY TOTAL — neonate 1 mo and under, oral divided Q4-6 hr (NOT a single dose)",
                    "maxAgeMonths": 1
                },
                {
                    "min": 45,
                    "max": 65,
                    "unit": "mg/kg/day",
                    "perKg": true,
                    "route": "Oral",
                    "frequency": "Four times daily",
                    "notes": "HL hypocalcaemia child: 45-65 mg/kg/day elemental calcium PO divided QID; adult 1-2 g/day divided BID-TID — capped here at the adult 2 g/day. Doses are elemental calcium, not salt weight (Harriet Lane 24e p.898). Daily total, not a single dose.",
                    "doseBasis": "per-day",
                    "label": "DAILY TOTAL — child over 1 mo, hypocalcaemia oral divided QID (HL elemental calcium; adult max 2 g/day; NOT a single dose; neonate: row above)",
                    "minAgeMonths": 1,
                    "minAgeExclusive": true,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true,
                    "maxDailyDose_num": 2000,
                    "maxDose": "2000 mg/day"
                }
            ],
  "metabolism": "",
  "excretion": "Calcium is excreted in breast milk and is not expected to harm the infant, provided maternal serum calcium is appropriately monitored.",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.898 (Calcium Citrate monograph)"
 },
 {
  "id": "f-cannabidiol-syrup",
  "name": "Cannabidiol",
  "drugClass": "Anticonvulsant",
  "category": "syrup",
  "indications": ["Lennox-Gastaut syndrome seizures", "Dravet syndrome seizures"],
  "contraindications": [],
  "dosing": [
   {
    "value": 2.5,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "Oral",
    "frequency": "Twice daily",
    "maxDailyDosePerKg_num": 20, "maxDose": "20 mg/kg/day", "label": "PER DOSE — child 2 yr and over, starting dose Lennox-Gastaut/Dravet (HL)",
   "minAgeMonths": 24,
    "notes": "Starting dose. 2.5 mg/kg/dose Oral, Twice daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "per-dose"
   },
   {
    "value": 5,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "Oral",
    "frequency": "Twice daily",
    "maxDailyDosePerKg_num": 20, "maxDose": "20 mg/kg/day", "label": "PER DOSE — child 2 yr and over, usual maintenance Lennox-Gastaut/Dravet (HL)",
   "minAgeMonths": 24,
    "notes": "Usual maintenance. 5 mg/kg/dose Oral, Twice daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "per-dose"
   }
  ,
{"min": 10, "max": 20, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Twice daily (divided BID)", "doseBasis": "per-day", "label": "DAILY TOTAL \u2014 child 2 yr and over, titration above usual maintenance to HL maximum (HL; NOT a starting dose; NOT a single dose)", "minAgeMonths": 24, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 20, "maxDose": "20 mg/kg/day", "notes": "HL: after usual maintenance 5 mg/kg/dose BID (10 mg/kg/day), dose may increase after 1 wk at weekly increments of 2.5 mg/kg/dose BID (5 mg/kg/day) up to max 20 mg/kg/day; rapid titration 10 to 20 mg/kg/day no more often than Q48 hr (p.900). Range is the titration span, not a starting dose."},
{"value": 1.25, "unit": "mg/kg/dose", "perKg": true, "route": "Oral", "frequency": "Twice daily (hepatic impairment, initial)", "doseBasis": "per-dose", "label": "PER DOSE \u2014 child 2 yr and over, moderate hepatic impairment (Child-Pugh B) INITIAL dose (HL)", "minAgeMonths": 24, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 10, "maxDose": "10 mg/kg/day", "notes": "HL hepatic table, moderate (Child-Pugh B): initial 1.25 mg/kg/dose BID, maintenance 2.5 mg/kg/dose BID, maximum 5 mg/kg/dose BID (10 mg/kg/day); slower titration suggested (p.900)."},
{"value": 2.5, "unit": "mg/kg/dose", "perKg": true, "route": "Oral", "frequency": "Twice daily (hepatic impairment, maintenance)", "doseBasis": "per-dose", "label": "PER DOSE \u2014 child 2 yr and over, moderate hepatic impairment (Child-Pugh B) maintenance (HL; max 5 mg/kg/dose BID)", "minAgeMonths": 24, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 10, "maxDose": "10 mg/kg/day", "notes": "HL hepatic table, moderate (Child-Pugh B): maintenance 2.5 mg/kg/dose BID, maximum 5 mg/kg/dose BID (p.900)."},
{"value": 0.5, "unit": "mg/kg/dose", "perKg": true, "route": "Oral", "frequency": "Twice daily (hepatic impairment, initial)", "doseBasis": "per-dose", "label": "PER DOSE \u2014 child 2 yr and over, severe hepatic impairment (Child-Pugh C) INITIAL dose (HL)", "minAgeMonths": 24, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 4, "maxDose": "4 mg/kg/day", "notes": "HL hepatic table, severe (Child-Pugh C): initial 0.5 mg/kg/dose BID, maintenance 1 mg/kg/dose BID, maximum 2 mg/kg/dose BID (4 mg/kg/day); slower titration suggested (p.900)."},
{"value": 1, "unit": "mg/kg/dose", "perKg": true, "route": "Oral", "frequency": "Twice daily (hepatic impairment, maintenance)", "doseBasis": "per-dose", "label": "PER DOSE \u2014 child 2 yr and over, severe hepatic impairment (Child-Pugh C) maintenance (HL; max 2 mg/kg/dose BID)", "minAgeMonths": 24, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 4, "maxDose": "4 mg/kg/day", "notes": "HL hepatic table, severe (Child-Pugh C): maintenance 1 mg/kg/dose BID, maximum 2 mg/kg/dose BID (p.900)."}
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor ALT, AST, and total bilirubin at baseline and 1, 3, and 6 mo initially and periodically thereafter"
  ],
  "adverseReactions": [
   "Somnolence, decreased appetite, diarrhea, elevated transaminase (dose related or with concomitant valproic acid",
   "Clobazam use), fatigue, malaise",
   "Asthenia, rash, insomnia",
   "Sleep disorder"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.900 (Cannabidiol monograph)"
 },
 {
  "id": "f-carbamide-peroxide-syrup",
  "name": "Carbamide Peroxide",
  "drugClass": "GoodSense Ear Wax Removal, and many generic",
  "category": "topical",
  "indications": ["Cerumen (earwax) softening/removal", "Oral analgesia (topical forms in monograph)"],
  "contraindications": [],
  "dosing": [
   {
    "unit": "drop",
    "perKg": false,
    "calculable": false,
    "doseBasis": "non-calculable",
    "route": "Otic",
    "label": "Ear drops \u2014 5-10 drops in affected ear twice daily",
    "notes": "Carbamide peroxide 6.5% is an otic preparation: 5\u201310 drops in the affected ear twice daily for up to 4 days. Not an oral dose. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "frequency": "Twice daily"
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.903 (Carbamide Peroxide monograph)"
 },
 {
  "id": "f-carbinoxamine-syrup",
  "name": "Carbinoxamine",
  "drugClass": "Antihistamine",
  "category": "syrup",
  "indications": ["Antihistamine \u2014 immediate-release and extended-release oral rows (HL class; not for URI under 2 yr)"],
  "contraindications": [
   "acute asthma, with other ethanolamine antihistamines (hypersensitivity), MAO inhibitors (prolongs and intensifies anticholinergic effects), severe hypertension, narrow-angle glaucoma, severe coronary artery disease, and urinary retention"
  ],
  "dosing": [
{"route": "Oral (immediate-release)", "frequency": "Three to four times daily (TID-QID)", "unit": "mg/kg/day", "perKg": true, "min": 0.2, "max": 0.4, "doseBasis": "per-day", "label": "DAILY TOTAL — child 2-5 yr immediate-release, divided TID-QID (HL; age alternative 1-2 mg/dose TID-QID; NOT a single dose)", "minAgeMonths": 24, "maxAgeMonths": 72, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 0.4, "notes": "HL immediate-release child 0.2-0.4 mg/kg/24 hr PO divided TID-QID; alternative dosing by age 2-5 yr is 1-2 mg TID-QID, and the total must not exceed 0.4 mg/kg/24 hr (structured ceiling on this row) (Harriet Lane 24e p.903). Daily total, not a single dose. FDA does not recommend URI use under 2 yr."},
{"route": "Oral (immediate-release)", "frequency": "Three to four times daily (TID-QID)", "unit": "mg/kg/day", "perKg": true, "min": 0.2, "max": 0.4, "doseBasis": "per-day", "label": "DAILY TOTAL — child 6-11 yr immediate-release, divided TID-QID (HL; age alternative 2-4 mg/dose TID-QID; NOT a single dose)", "minAgeMonths": 72, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 0.4, "notes": "HL immediate-release child 0.2-0.4 mg/kg/24 hr PO divided TID-QID; alternative dosing by age 6-11 yr is 2-4 mg TID-QID, and the total must not exceed 0.4 mg/kg/24 hr (structured ceiling on this row) (Harriet Lane 24e p.903). A heavy child's weight-based per-dose figure can exceed the 4 mg age-alternative dose while staying within 0.4 mg/kg/day - both figures are stated here so the prescriber can choose. Daily total, not a single dose."},
{"route": "Oral (extended-release suspension, Karbinal ER)", "frequency": "Every 12 hours", "unit": "mg", "perKg": false, "min": 3, "max": 4, "doseBasis": "fixed", "label": "Extended-release (Karbinal ER) — child 2-3 yr, Q12 hr (HL band; 0.4 mg/kg/day ceiling applies)", "maxSingleDose_num": 4, "maxDailyDose_num": 8, "minAgeMonths": 24, "maxAgeMonths": 48, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 0.4, "notes": "HL extended-release oral suspension 2-3 yr: 3-4 mg Q12 hr (approximately 0.2-0.4 mg/kg/24 hr) (Harriet Lane 24e p.903). The 0.4 mg/kg/day ceiling is structured on this row and limits the band in a light child. Contraindicated under 2 yr."},
{"route": "Oral (extended-release suspension, Karbinal ER)", "frequency": "Every 12 hours", "unit": "mg", "perKg": false, "min": 3, "max": 8, "doseBasis": "fixed", "label": "Extended-release (Karbinal ER) — child 4-5 yr, Q12 hr (HL band; 0.4 mg/kg/day ceiling applies)", "maxSingleDose_num": 8, "maxDailyDose_num": 16, "minAgeMonths": 48, "maxAgeMonths": 72, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 0.4, "notes": "HL extended-release oral suspension 4-5 yr: 3-8 mg Q12 hr (approximately 0.2-0.4 mg/kg/24 hr) (Harriet Lane 24e p.903). The 0.4 mg/kg/day ceiling is structured on this row and limits the band in a light child."},
{"route": "Oral (extended-release suspension, Karbinal ER)", "frequency": "Every 12 hours", "unit": "mg", "perKg": false, "min": 6, "max": 12, "doseBasis": "fixed", "label": "Extended-release (Karbinal ER) — child 6-11 yr, Q12 hr (HL band; 0.4 mg/kg/day ceiling applies)", "maxSingleDose_num": 12, "maxDailyDose_num": 24, "minAgeMonths": 72, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 0.4, "notes": "HL extended-release oral suspension 6-11 yr: 6-12 mg Q12 hr (approximately 0.2-0.4 mg/kg/24 hr) (Harriet Lane 24e p.903). The 0.4 mg/kg/day ceiling is structured on this row and limits the band in a light child."},
{"route": "Oral (immediate-release)", "frequency": "Three to four times daily (TID-QID)", "unit": "mg", "perKg": false, "min": 4, "max": 8, "doseBasis": "fixed", "label": "Immediate-release — adolescent/adult 12 yr and over, TID-QID (HL; 0.4 mg/kg/day ceiling applies)", "maxSingleDose_num": 8, "maxDailyDose_num": 32, "minAgeMonths": 144, "maxDailyDosePerKg_num": 0.4, "notes": "HL immediate-release 12 yr and over: 4-8 mg TID-QID, and the child dosing ceiling of 0.4 mg/kg/24 hr still governs - it is structured on this row, so at 40 kg the headline is limited to 16 mg/day in total (Harriet Lane 24e p.903). At QID the per-dose amount must be lower than at TID to stay within the daily ceiling. This is NOT the extended-release Q12 hr figure."},
{"route": "Oral (extended-release suspension, Karbinal ER)", "frequency": "Every 12 hours", "unit": "mg", "perKg": false, "min": 6, "max": 16, "doseBasis": "fixed", "label": "Extended-release (Karbinal ER) — adolescent/adult 12 yr and over, Q12 hr (HL; 0.4 mg/kg/day ceiling applies)", "maxSingleDose_num": 16, "maxDailyDose_num": 32, "minAgeMonths": 144, "maxDailyDosePerKg_num": 0.4, "notes": "HL extended-release oral suspension 12 yr and over: 6-16 mg Q12 hr, with the 0.4 mg/kg/24 hr ceiling structured on this row - at 40 kg the total is limited to 16 mg/day, i.e. 8 mg Q12 hr (Harriet Lane 24e p.903). Extended-release only - immediate-release is 4-8 mg TID-QID."}
],
  "formulations": [
   "Karbinal ER, RyVent, and many generics Antihistamine C 3 No No No Immediate-release dosage forms: Oral liquid: 4 mg/5 mL (118 mL); may contain propylene glycol"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "drowsiness",
   "vertigo",
   "dry mucus membranes",
   "headache"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.903 (Carbinoxamine monograph)"
 },
 {
  "id": "f-carnitine-syrup",
  "name": "Carnitine",
  "drugClass": "Nutritional supplement, amino acid",
  "category": "syrup",
  "indications": ["Primary carnitine deficiency", "Secondary carnitine deficiency (specialist)"],
  "contraindications": [],
  "dosing": [
 {
  "min": 50,
  "max": 100,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 8-12 hours",
  "notes": "Daily total — NOT a single dose. 50–100 mg/kg/day Oral, Every 8-12 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child oral; adult max 3 g/day applied as ceiling (p.904).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, oral divided Q8-12 hr (HL 'child'; NOT a single dose)",
  "minAgeMonths": 12,
  "maxDailyDose_num": 3000,
  "maxDose": "3000 mg/day"
 },
 {
  "min": 50,
  "max": 100,
  "unit": "mg/kg",
  "perKg": true,
  "route": "IV",
  "frequency": "Loading dose once (see notes)",
  "notes": "IV loading 50-100 mg/kg once; maintenance 50-100 mg/kg/day divided Q4-6 hr or as infusion (Harriet Lane 24e p.904). Do not repeat the loading figure Q4-6 hr.",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child IV loading dose (HL; maintenance is a per-day amount divided Q4-6 hr; HL states no mg maximum — no structured cap) (age: at least 1 mo)",
  "minAgeMonths": 1
 }
],
  "formulations": [
   "Tabs (Carnitor and generics): 330 mg",
   "Oral solution: 100 mg/mL (118 mL); contains methylparabens and propylparabens; Carnitor SF is a sugar-free product"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Nausea, vomiting, abdominal cramps, diarrhea",
   "Body odor"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.904 (Carnitine monograph)"
 },
 {
  "id": "f-carvedilol-syrup",
  "name": "Carvedilol",
  "drugClass": "( \u03b1 and \u03b2 ), antihypertensive",
  "category": "syrup",
  "indications": [
   "BID Extended-release capsules",
   "Hypertension"
  ],
  "contraindications": [
   "asthma or related bronchospastic disease, sick sinus syndrome, 2nd- or 3rd-degree heart block, severe bradycardia, cardiogenic shock, decompensated cardiac failure requiring IV inotropic therapy, and severe hepatic impairment (Child-Pugh class C)"
  ],
  "dosing": [
 {
  "min": 0.8,
  "max": 1,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours (every 8 hours if under 4 yr)",
  "notes": "Daily total — NOT a single dose. 0.8–1 mg/kg/day Oral, Every 12 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL start 0.1 mg/kg/day divided Q12 hr, double every 2 wk to 0.8-1 mg/kg/day; divide Q8 hr if under 4 yr (p.905).",
  "doseBasis": "per-day",
  "maxDailyDosePerKg_num": 1, "maxDailyDose_num": 50, "maxDose": "50 mg/day", "label": "DAILY TOTAL — infant/child/adolescent 1 mo and over and under 62.5 kg, titrated target divided Q12 hr (HL; NOT starting dose)",
  "minAgeMonths": 1,
  "maxWeightKg": 62.5,
  "maxWeightExclusive": true
 },
 {
  "value": 3.125,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Twice daily",
  "notes": "3.125 mg Oral, Twice daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
  "doseBasis": "non-calculable",
  "label": "Heart failure starting dose — weight/age titration, specialist (see notes)",
  "calculable": false
 }
],
  "formulations": [
   "Tabs (Coreg and generics): 3.125, 6.25, 12.5, 25 mg Extended-release caps (Coreg CR and generics): 10, 20, 40, 80 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.905 (Carvedilol monograph)"
 },
 {
  "id": "f-cefadroxil-syrup",
  "name": "Cefadroxil",
  "drugClass": "Antibiotic, cephalosporin (first generation)",
  "category": "syrup",
  "indications": ["Skin/soft-tissue infection and cystitis (susceptible organisms)"],
  "contraindications": [],
  "dosing": [
   {
    "value": 30,
    "unit": "mg/kg/day",
    "perKg": true,
    "route": "Oral",
    "frequency": "Every 12 hours",
    "label": "Skin/soft-tissue infection and cystitis — infant/child 1 mo and over, daily total (HL infant and child)",
    "minAgeMonths": 1,
    "maxDose": "2000 mg/day",
    "maxDailyDose_num": 2000,
    "notes": "Skin/soft-tissue infection and cystitis (daily total). 30 mg/kg/day Oral, Every 12 hours. This is a DAILY TOTAL, not a single dose \u2014 divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "adultMaxDose_num": 2000,
    "doseBasis": "per-day"
   }
  ],
  "formulations": [
   "Oral suspension: 250 mg/5 mL (100 mL), 500 mg/5 mL (75, 100 mL)"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "phlebitis",
   "leukopenia",
   "thrombocytopenia",
   "transient For explanation of icons",
   "see p"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.907 (Cefadroxil monograph)"
 },
 {
  "id": "f-cefazolin-ivInfusion",
  "name": "Cefazolin",
  "drugClass": "Antibiotic, cephalosporin (first generation)",
  "category": "ivInfusion",
  "indications": ["Bacterial infections (susceptible organisms)", "Surgical / endocarditis prophylaxis (rows in monograph)"],
  "contraindications": [],
  "dosing": [
   { "min": 50, "max": 150, "unit": "mg/kg/day", "perKg": true, "route": "IV/IM", "frequency": "Interval by postnatal age and weight — see notes", "label": "Neonate, 1 mo and under — daily total by PNA/weight table (not calculated)", "maxAgeMonths": 1, "calculable": false, "doseBasis": "non-calculable", "notes": "Harriet Lane neonatal cefazolin (daily total): postnatal age 7 days or under — 2000 g or under 50 mg/kg/day divided q12h, over 2000 g 100 mg/kg/day divided q12h; over 7-28 days — 2000 g or under 75 mg/kg/day divided q8h, over 2000 g 150 mg/kg/day divided q8h. Select the exact PNA/weight cell; the infant/child rows below start over 1 month." },
   {
    "min": 25,
    "max": 100,
    "unit": "mg/kg/day",
    "perKg": true,
    "route": "IV/IM",
    "frequency": "Every 6-8 hours",
    "label": "Infant over 1 mo and child \u2014 mild/moderate infection (daily total)", "minAgeMonths": 1, "minAgeExclusive": true,
    "maxDose": "6000 mg/day",
    "maxDailyDose_num": 6000,
    "notes": "Child \u2014 mild/moderate infection (daily total). 25\u2013100 mg/kg/day IV/IM, Every 6-8 hours. This is a DAILY TOTAL, not a single dose \u2014 divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "adultMaxDose_num": 6000,
    "doseBasis": "per-day"
   },
   {
    "min": 100,
    "max": 150,
    "unit": "mg/kg/day",
    "perKg": true,
    "route": "IV/IM",
    "frequency": "Every 6-8 hours",
    "label": "Infant over 1 mo and child \u2014 severe infection (daily total)", "minAgeMonths": 1, "minAgeExclusive": true,
    "maxDose": "12000 mg/day",
    "maxDailyDose_num": 12000,
    "notes": "Child \u2014 severe infection (daily total). 100\u2013150 mg/kg/day IV/IM, Every 6-8 hours. This is a DAILY TOTAL, not a single dose \u2014 divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "adultMaxDose_num": 12000,
    "doseBasis": "per-day"
   },
   {
    "value": 50,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "IV/IM",
    "frequency": "Once, 30\u201360 min before procedure",
    "label": "PER DOSE — infant/child 1 mo and over, bacterial endocarditis prophylaxis for dental/upper-respiratory procedures, 30-60 min before procedure (HL; NOT surgical prophylaxis)",
    "minAgeMonths": 1,
    "maxDose": "1000 mg/dose",
    "maxSingleDose_num": 1000,
    "notes": "HL bacterial endocarditis prophylaxis for dental/upper-respiratory procedures: infant/child 50 mg/kg IM/IV (max 1 g) 30-60 min before procedure (Harriet Lane 24e p.907). This is not a surgical-prophylaxis figure.",
    "adultMaxDose_num": 1000,
    "doseBasis": "per-dose"
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "phlebitis",
   "leukopenia",
   "thrombocytopenia",
   "transient For explanation of icons",
   "see p"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.907 (Cefazolin monograph)"
 },
 {
  "id": "f-cefdinir-syrup",
  "name": "Cefdinir",
  "drugClass": "Antibiotic, cephalosporin (third generation)",
  "category": "syrup",
  "indications": ["Bacterial infections (susceptible organisms)"],
  "contraindications": [],
  "dosing": [
 {
  "value": 14,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12-24 hours",
  "notes": "Daily total — NOT a single dose. 14 mg/kg/day Oral, Every 12-24 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL 6 mo-12 yr, max 600 mg/day (p.908).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 6 mo to 12 yr, divided Q12-24 hr (HL; NOT a single dose)",
  "minAgeMonths": 6,
  "maxAgeMonths": 156, "maxAgeExclusive": true,
  "maxDailyDose_num": 600,
  "maxDose": "600 mg/day"
 },
 {
  "value": 600,
  "unit": "mg/day",
  "perKg": false,
  "route": "Oral",
  "frequency": "Every 12-24 hours",
  "notes": "Daily total — NOT a single dose. 600 mg/day Oral, Every 12-24 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
  "doseBasis": "non-calculable",
  "label": "Daily total — NOT a single dose — population band not encoded, see notes",
  "calculable": false
 }
],
  "formulations": [
   "Caps: 300 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "diarrhea (especially in children <2 yr)",
   "headache",
   "vaginitis",
   "red stools when administered with ironiron-containing products"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.908 (Cefdinir monograph)"
 },
 {
  "id": "f-cefepime-ivInfusion",
  "name": "Cefepime",
  "drugClass": "Antibiotic, cephalosporin (fourth generation)",
  "category": "ivInfusion",
  "indications": ["Serious bacterial infections incl. meningitis (susceptible organisms)"],
  "contraindications": [],
  "dosing": [
 {
  "value": 60,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Every 12 hours",
  "notes": "HL neonatal cefepime is banded: under 36 wk gestation 60 mg/kg/day divided Q12 hr; 36 wk and over 100 divided Q12 hr; meningitis bands 100-150 mg/kg/day by weight/PNA (p.908). Select the table band.",
  "doseBasis": "non-calculable",
  "label": "DAILY TOTAL — neonate 1 mo and under, gestation/weight/PNA table (see notes; not calculable from one row)",
  "calculable": false,
  "maxAgeMonths": 1
 },
 {
  "value": 150,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Every 8 hours",
  "notes": "Daily total — NOT a single dose. 150 mg/kg/day IV, Every 8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child 2 mo and over serious-infection total, max 6 g/day (p.908).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 2 mo and over, meningitis/febrile neutropenia/serious infection divided Q8 hr (HL; NOT a single dose)",
  "minAgeMonths": 2,
  "maxDailyDose_num": 6000,
  "maxDose": "6000 mg/day"
 },
 {
  "value": 100,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Every 12 hours",
  "notes": "Daily total — NOT a single dose. 100 mg/kg/day IV, Every 12 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child 2 mo and over standard total, max 4 g/day (p.908).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 2 mo and over, standard divided Q12 hr (HL; NOT a single dose)",
  "minAgeMonths": 2,
  "maxDailyDose_num": 4000,
  "maxDose": "4000 mg/day"
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "thrombophlebitis",
   "GI discomfort",
   "transient increases in liver enzymes"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.908 (Cefepime monograph)"
 },
  {
  "id": "f-cefiderocol-ivInfusion",
  "name": "Cefiderocol",
  "drugClass": "Antibiotic, cephalosporin (siderophore type)",
  "category": "ivInfusion",
  "indications": ["Complicated bacterial infections (susceptible Gram-negative organisms, specialist)"],
  "contraindications": [],
  "dosing": [
{"route": "IV", "frequency": "Every 8 hours (infuse over 1 hour)", "unit": "mg/kg/dose", "perKg": true, "value": 30, "doseBasis": "non-calculable", "calculable": false, "label": "Infant under 2 mo, gestation-banded (limited data; not calculable - gestation not an app input)", "notes": "HL infant under 3 mo (limited data, infuse over 1 hr): under 2 mo and under 32 wk gestation 30 mg/kg/dose IV Q8 hr; under 2 mo at/after 32 wk gestation 40 mg/kg/dose Q8 hr (Harriet Lane 24e p.909). Confirm gestation band before prescribing - not calculated here."},
{"route": "IV", "frequency": "Every 8 hours (infuse over 1 hour)", "unit": "mg/kg/dose", "perKg": true, "value": 40, "doseBasis": "non-calculable", "calculable": false, "label": "Infant 2 mo to under 3 mo, gestation-banded (limited data; not calculable - gestation not an app input)", "notes": "HL 2 to under 3 mo (limited data, infuse over 1 hr): under 32 wk gestation 40 mg/kg/dose IV Q8 hr; at/after 32 wk gestation 60 mg/kg/dose Q8 hr (Harriet Lane 24e p.909). The 60 mg/kg/dose figure must NOT be used for a 2-month-old under 32 wk gestation. Confirm gestation before prescribing - not calculated here."},
{"route": "IV", "frequency": "Every 8 hours (infuse over 3 hours)", "unit": "mg/kg/dose", "perKg": true, "value": 60, "doseBasis": "per-dose", "label": "PER DOSE — child 3 mo to under 18 yr, under 34 kg (HL; infuse over 3 hr)", "minAgeMonths": 3, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxWeightKg": 34, "maxWeightExclusive": true, "maxSingleDose_num": 2000, "notes": "HL child 3 mo to under 18 yr, under 34 kg: 60 mg/kg/dose IV Q8 hr infused over 3 hr (dosage being evaluated in trials) (Harriet Lane 24e p.909). At 34 kg and over use the fixed 2 g row. Under 3 mo dosing is gestation-banded (rows above) - never this row. Adjust in renal impairment."},
{"route": "IV", "frequency": "Every 8 hours (infuse over 3 hours)", "unit": "g/dose", "perKg": false, "value": 2, "doseBasis": "fixed", "label": "Fixed dose — child 3 mo to under 18 yr, 34 kg and over (HL; renal adjustment applies)", "minAgeMonths": 3, "maxAgeMonths": 216, "maxAgeExclusive": true, "minWeightKg": 34, "maxSingleDose_num": 2, "maxDose": "2 g/dose", "notes": "HL child 3 mo to under 18 yr: 2 g IV Q8 hr infused over 3 hr at 34 kg and over; under 34 kg use 60 mg/kg/dose Q8 hr (Harriet Lane 24e p.909). The adult eGFR 120-or-over Q6 hr interval is an adult regimen, not this paediatric row. Adjust in renal impairment."}
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "False-positive results for urine dipstick tests (urine protein, ketones, or occult blood)",
   "Coombs test"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.909 (Cefiderocol monograph)"
 },
 {
  "id": "f-cefixime-syrup",
  "name": "Cefixime",
  "drugClass": "Antibiotic, cephalosporin (third generation)",
  "category": "syrup",
  "indications": ["Bacterial infections (susceptible organisms)"],
  "contraindications": [],
  "dosing": [
 {
  "value": 8,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12-24 hours",
  "notes": "Daily total — NOT a single dose. 8 mg/kg/day Oral, Every 12-24 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL infant over 6 mo and child, max 400 mg/day (p.910).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant over 6 mo and child, divided Q12-24 hr (HL; NOT a single dose)",
  "minAgeMonths": 6,
  "minAgeExclusive": true,
  "maxDailyDose_num": 400,
  "maxDose": "400 mg/day"
 }
],
  "metabolism": "",
  "excretion": "Unlike most cephalosporins, drug is excreted unchanged in the bile (5%\u201310%) and urine (50%).",
  "monitoring": [],
  "adverseReactions": [
   "Coombs test",
   "nitroprusside test for ketones"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.910 (Cefixime monograph)"
 },
 {
  "id": "f-cefotaxime-ivInfusion",
  "name": "Cefotaxime",
  "drugClass": "Antibiotic, cephalosporin (third generation)",
  "category": "ivInfusion",
  "indications": ["Bacterial infections incl. meningitis (susceptible organisms)"],
  "contraindications": [],
  "dosing": [
 {
  "value": 100,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Every 12 hours",
  "notes": "HL neonatal cefotaxime by postnatal age (100-150 mg/kg/day; meningitis bands higher) (p.911).",
  "doseBasis": "non-calculable",
  "label": "DAILY TOTAL — neonate 1 mo and under, PNA-banded table (see notes; not calculable from one row)",
  "calculable": false,
  "maxAgeMonths": 1
 },
 {
  "value": 150,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Every 6-8 hours",
  "notes": "Daily total — NOT a single dose. 150 mg/kg/day IV, Every 8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL infant/child 1 mo-12 yr and under 50 kg 150-200 mg/kg/day, max 12 g/day; meningitis higher; neonatal dosing is PNA-banded (p.911).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant/child 1 mo to 12 yr and under 50 kg, divided Q6-8 hr (HL; NOT a single dose)",
  "min": 150,
  "max": 200,
  "minAgeMonths": 1,
  "maxAgeMonths": 156, "maxAgeExclusive": true,
  "maxWeightKg": 50,
  "maxWeightExclusive": true,
  "maxDailyDose_num": 12000,
  "maxDose": "12000 mg/day"
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.911 (Cefotaxime monograph)"
 },
 {
  "id": "f-cefotetan-ivInfusion",
  "name": "Cefotetan",
  "drugClass": "Antibiotic, cephalosporin (second generation)",
  "category": "syrup",
  "indications": ["Mild/moderate and severe bacterial infections (IV/IM rows)", "Intra-abdominal infection", "Preoperative prophylaxis (IV row)"],
  "contraindications": [],
  "dosing": [
{"route": "IV", "frequency": "Every 12 hours", "unit": "mg/kg/day", "perKg": true, "doseBasis": "per-day", "label": "DAILY TOTAL — infant/child 1 mo and over, mild/moderate infection IV divided Q12 hr (HL limited data; max 2 g/dose; HL IV ceiling 6 g/day structured; NOT a single dose)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 6000, "maxDose": "6000 mg/day", "notes": "HL infant/child mild/moderate infection: 60 mg/kg/24 hr divided Q12 hr (p.911). Route-specific ceiling structured: IV max 6 g/24 hr, IM max 4 g/24 hr (all ages, HL p.912); this IV row enforces 6 g/day. Daily total, not a single dose.", "maxSingleDose_num": 2000, "value": 60},
{"route": "IM", "frequency": "Every 12 hours", "unit": "mg/kg/day", "perKg": true, "doseBasis": "per-day", "label": "DAILY TOTAL — infant/child 1 mo and over, mild/moderate infection IM divided Q12 hr (HL limited data; max 2 g/dose; HL IM ceiling 4 g/day structured; NOT a single dose)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 4000, "maxDose": "4000 mg/day", "notes": "HL infant/child mild/moderate infection: 60 mg/kg/24 hr divided Q12 hr (p.911). Route-specific ceiling structured: IV max 6 g/24 hr, IM max 4 g/24 hr (all ages, HL p.912); this IM row enforces 4 g/day. Daily total, not a single dose.", "maxSingleDose_num": 2000, "value": 60},
{"route": "IV", "frequency": "Every 12 hours", "unit": "mg/kg/day", "perKg": true, "doseBasis": "per-day", "label": "DAILY TOTAL — infant/child 1 mo and over, severe infection IV divided Q12 hr (HL limited data; max 3 g/dose; HL IV ceiling 6 g/day structured; NOT a single dose)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 6000, "maxDose": "6000 mg/day", "notes": "HL infant/child severe infection: 100 mg/kg/24 hr divided Q12 hr (p.911). Route-specific ceiling structured: IV max 6 g/24 hr, IM max 4 g/24 hr (all ages, HL p.912); this IV row enforces 6 g/day. Daily total, not a single dose.", "maxSingleDose_num": 3000, "value": 100},
{"route": "IM", "frequency": "Every 12 hours", "unit": "mg/kg/day", "perKg": true, "doseBasis": "per-day", "label": "DAILY TOTAL — infant/child 1 mo and over, severe infection IM divided Q12 hr (HL limited data; max 3 g/dose; HL IM ceiling 4 g/day structured; NOT a single dose)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 4000, "maxDose": "4000 mg/day", "notes": "HL infant/child severe infection: 100 mg/kg/24 hr divided Q12 hr (p.911). Route-specific ceiling structured: IV max 6 g/24 hr, IM max 4 g/24 hr (all ages, HL p.912); this IM row enforces 4 g/day. Daily total, not a single dose.", "maxSingleDose_num": 3000, "value": 100},
{"route": "IV", "frequency": "Every 12 hours", "unit": "mg/kg/day", "perKg": true, "doseBasis": "per-day", "label": "DAILY TOTAL — infant/child 1 mo and over, intra-abdominal infection IV divided Q12 hr (HL limited data; HL IV ceiling 6 g/day structured; NOT a single dose)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 6000, "maxDose": "6000 mg/day", "notes": "HL infant/child intra-abdominal infection: 40-80 mg/kg/24 hr divided Q12 hr (p.911). Route-specific ceiling structured: IV max 6 g/24 hr, IM max 4 g/24 hr (all ages, HL p.912); this IV row enforces 6 g/day. Daily total, not a single dose.", "min": 40, "max": 80},
{"route": "IM", "frequency": "Every 12 hours", "unit": "mg/kg/day", "perKg": true, "doseBasis": "per-day", "label": "DAILY TOTAL — infant/child 1 mo and over, intra-abdominal infection IM divided Q12 hr (HL limited data; HL IM ceiling 4 g/day structured; NOT a single dose)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 4000, "maxDose": "4000 mg/day", "notes": "HL infant/child intra-abdominal infection: 40-80 mg/kg/24 hr divided Q12 hr (p.911). Route-specific ceiling structured: IV max 6 g/24 hr, IM max 4 g/24 hr (all ages, HL p.912); this IM row enforces 4 g/day. Daily total, not a single dose.", "min": 40, "max": 80},
{"route": "IV", "frequency": "Single pre-procedure dose (30-60 min before; may repeat in 6 hr if lengthy)", "unit": "mg/kg/dose", "perKg": true, "value": 40, "doseBasis": "per-dose", "label": "PER DOSE — child surgical prophylaxis, single IV dose (HL; max 2 g/dose) (age: at least 1 yr)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 2000, "maxDose": "2000 mg/dose", "notes": "HL preoperative prophylaxis child: 40 mg/kg/dose (max 2 g/dose) IV 30-60 min before procedure; may repeat in 6 hr if lengthy procedure or excessive blood loss (Harriet Lane 24e p.911)."}
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "disulfiram-like reaction with ethanol",
   "increase effects/toxicities of anticoagulants",
   "false elevations of serumurine creatinine (Jaffe method)"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.911 (Cefotetan monograph)"
 },
 {
  "id": "f-cefoxitin-ivInfusion",
  "name": "Cefoxitin",
  "drugClass": "Antibiotic, cephalosporin (second generation)",
  "category": "syrup",
  "indications": ["Bacterial infections incl. intra-abdominal / pelvic infection (susceptible organisms)"],
  "contraindications": [],
  "dosing": [
 {
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV/IM",
  "frequency": "Every 12 hours",
  "notes": "HL neonatal cefoxitin: 70 mg/kg/day divided Q12 hr at 7 days and under, 105 divided Q8 hr over 7 days (p.912).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — neonate 1 mo and under, PNA-banded table (see notes; not calculable from one row)",
  "calculable": false,
  "maxAgeMonths": 1,
  "min": 70,
  "max": 105
 },
 {
  "value": 105,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV/IM",
  "frequency": "Every 8 hours",
  "notes": "HL neonatal cefoxitin by postnatal age/gestation (p.912).",
  "doseBasis": "non-calculable",
  "label": "DAILY TOTAL — neonate 1 mo and under, PNA-banded table (see notes; not calculable from one row)",
  "calculable": false,
  "maxAgeMonths": 1
 },
 {
  "min": 80,
  "max": 100,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IM/IV",
  "frequency": "Every 6-8 hours",
  "notes": "Daily total — NOT a single dose. 80-100 mg/kg/day IM/IV, Every 6-8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL infant/child mild/moderate 80-100; severe 100-160 mg/kg/day; max all ages 12 g/day (p.912).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant/child 1 mo and over, mild/moderate infection divided Q6-8 hr (HL; NOT a single dose)",
  "minAgeMonths": 1,
  "maxDailyDose_num": 12000,
  "maxDose": "12000 mg/day"
             },
            {
                "route": "IM/IV", "frequency": "Every 4-6 hours", "unit": "mg/kg/day", "perKg": true,
                "min": 100, "max": 160, "doseBasis": "per-day",
                "label": "DAILY TOTAL — infant/child 1 mo and over, severe infection divided Q4-6 hr (HL; NOT a single dose)",
                "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true,
                "maxDailyDose_num": 12000, "maxDose": "12000 mg/day",
                "notes": "HL p.912: infant/child severe infections 100-160 mg/kg/day IM/IV divided Q4-6 hr (daily total, not a single dose); max all ages 12 g/day (Harriet Lane 24e p.912)."
            }

],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "injection site reactionthrombophlebitis"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.912 (Cefoxitin monograph)"
 },
 {
  "id": "f-cefpodoxime-proxetil-syrup",
  "name": "Cefpodoxime Proxetil",
  "drugClass": "Antibiotic, cephalosporin (third generation)",
  "category": "syrup",
  "indications": ["Otitis media / sinusitis", "Pharyngitis/tonsillitis", "Bronchitis/pneumonia, uncomplicated UTI and skin infection (older-child rows)"],
  "contraindications": [],
  "dosing": [
 {
  "value": 10,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours (divided)",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — age 2 mo-11 yr, otitis media/sinusitis divided Q12 hr (HL; max 400 mg/day; NOT a single dose)",
  "minAgeMonths": 2,
  "maxAgeMonths": 144,
  "maxAgeExclusive": true,
  "maxDose": "400 mg/day",
  "maxDailyDose_num": 400,
  "notes": "HL 2 mo-11 yr otitis media / acute maxillary sinusitis: 10 mg/kg/day PO divided Q12 hr, max 400 mg/day (p.913). Pharyngitis maximum is 200 mg/day — separate row below. Daily total, not a single dose."
 },
 {
  "value": 10, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Every 12 hours (divided)", "doseBasis": "per-day",
  "label": "DAILY TOTAL — age 2 mo-11 yr, pharyngitis/tonsillitis divided Q12 hr (HL; max 200 mg/day; NOT a single dose)",
  "minAgeMonths": 2, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxDose": "200 mg/day", "maxDailyDose_num": 200,
  "notes": "HL 2 mo-11 yr pharyngitis/tonsillitis: 10 mg/kg/day PO divided Q12 hr, max 200 mg/day (p.913). Daily total, not a single dose."
 },
 {
  "value": 400,
  "unit": "mg/day",
  "perKg": false,
  "route": "Oral",
  "frequency": "Every 12 hours (divided)",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — age 12 yr and over, bronchitis/pneumonia/sinusitis (HL; NOT a single dose)", "maxDailyDose_num": 400, "maxDose": "400 mg/day",
  "minAgeMonths": 144,
  "notes": "HL 12 yr and over bronchitis exacerbation / community-acquired pneumonia / sinusitis: 400 mg/day PO divided Q12 hr (p.913). Daily total, not a single dose."
 },
 {
  "value": 200, "unit": "mg/day", "perKg": false, "route": "Oral", "frequency": "Every 12 hours (divided)", "doseBasis": "per-day",
  "label": "DAILY TOTAL — age 12 yr and over, pharyngitis/tonsillitis or uncomplicated UTI (HL; NOT a single dose)", "maxDailyDose_num": 200, "maxDose": "200 mg/day",
  "minAgeMonths": 144,
  "notes": "HL 12 yr and over pharyngitis/tonsillitis and uncomplicated UTI: 200 mg/day PO divided Q12 hr (p.913). Daily total, not a single dose."
 },
 {
  "value": 800, "unit": "mg/day", "perKg": false, "route": "Oral", "frequency": "Every 12 hours (divided)", "doseBasis": "per-day",
  "label": "DAILY TOTAL — age 12 yr and over, skin/skin-structure infection (HL; NOT a single dose)", "maxDailyDose_num": 800, "maxDose": "800 mg/day",
  "minAgeMonths": 144,
  "notes": "HL 12 yr and over skin/skin-structure infection: 800 mg/day PO divided Q12 hr (p.913). Daily total, not a single dose."
 }
 ],
  "formulations": [
   "Tabs: 100, 200 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "diarrhea",
   "nausea",
   "vomiting",
   "vaginal candidiasis"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.913 (Cefpodoxime Proxetil monograph)"
 },
 {
  "id": "f-cefprozil-syrup",
  "name": "Cefprozil",
  "drugClass": "Antibiotic, cephalosporin (second generation)",
  "category": "syrup",
  "indications": ["Otitis media / sinusitis", "Pharyngitis/tonsillitis", "Uncomplicated skin infection and UTI (rows in this entry)"],
  "contraindications": [],
  "dosing": [
 {
  "value": 30,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours",
  "notes": "Daily total — NOT a single dose. 30 mg/kg/day Oral, Every 12 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL otitis media 6 mo-12 yr 30 mg/kg/day divided Q12 hr, max 1 g/day (p.913).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 6 mo to 12 yr, otitis media divided Q12 hr (HL; NOT a single dose)",
  "minAgeMonths": 6,
  "maxAgeMonths": 156, "maxAgeExclusive": true,
  "maxDailyDose_num": 1000,
  "maxDose": "1000 mg/day"
 },
 {
  "value": 500,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Every 24 hours",
  "notes": "500 mg PO once daily at 13 yr and over for pharyngitis/tonsillitis; younger children are weight-based. Confirm indication and organ function in the current formulary before prescribing.",
  "doseBasis": "fixed",
  "label": "Pharyngitis/tonsillitis — 13 yr and over (HL fixed dose)", "maxSingleDose_num": 500, "maxDailyDose_num": 500, "maxDose": "500 mg/dose",
  "minAgeMonths": 156
 },
 {
  "min": 15,
  "max": 30,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours",
  "maxDose": "1 g/day",
  "notes": "Daily total — NOT a single dose. 15–30 mg/kg/day Oral, Every 12 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL acute sinusitis 6 mo-12 yr 15-30 mg/kg/day divided Q12 hr, max 1 g/day (p.913). Skin infection is 20 mg/kg/day once daily, max 500 mg/dose — separate row below; pharyngitis is 15 mg/kg/day.",
  "maxDailyDose_num": 1000,
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 6 mo to 12 yr, acute sinusitis divided Q12 hr (HL; NOT a single dose)",
  "minAgeMonths": 6,
  "maxAgeMonths": 156, "maxAgeExclusive": true
 },
 {"value": 15, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Every 12 hours", "doseBasis": "per-day", "label": "DAILY TOTAL — child 2-12 yr, pharyngitis/tonsillitis divided Q12 hr (HL; NOT a single dose)", "minAgeMonths": 24, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDose_num": 1000, "maxDose": "1 g/day", "notes": "HL pharyngitis/tonsillitis 2-12 yr: 15 mg/kg/day PO divided Q12 hr, max 1 g/day (p.913)."},
 {"value": 20, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Once daily", "doseBasis": "per-day", "label": "DAILY TOTAL — child 2-12 yr, uncomplicated skin infection once daily (HL; max 500 mg/dose; NOT divided Q12 hr)", "minAgeMonths": 24, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxSingleDose_num": 500, "maxDailyDose_num": 500, "maxDose": "500 mg/day", "notes": "HL uncomplicated skin infections 2-12 yr: 20 mg/kg/day PO once daily, max 500 mg/dose (p.913) — not the 15-30 mg/kg/day sinusitis range."}
,
{"min": 250, "max": 500, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 12 hours", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 13 yr and over, acute sinusitis fixed dose (HL over-12-yr figure)", "minAgeMonths": 156, "maxSingleDose_num": 500, "maxDailyDose_num": 1000, "maxDose": "500 mg/dose", "notes": "HL acute sinusitis over 12 yr: 250 or 500 mg PO Q12 hr (p.914). Structured daily ceiling 1000 mg/day is the implied maximum of the stated regimen."},
{"min": 250, "max": 500, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 12-24 hours (250 mg Q12 hr or 500 mg Q12-24 hr)", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 13 yr and over, uncomplicated skin infection fixed dose (HL over-12-yr figure)", "minAgeMonths": 156, "maxSingleDose_num": 500, "maxDailyDose_num": 1000, "maxDose": "500 mg/dose", "notes": "HL uncomplicated skin infections over 12 yr: 250 mg PO Q12 hr or 500 mg PO Q12-24 hr (p.914) \u2014 the range is the two alternative regimens. Structured daily ceiling 1000 mg/day is the implied maximum."},
{"value": 30, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Every 12 hours", "doseBasis": "per-day", "label": "DAILY TOTAL \u2014 infant/child 2 mo to 24 mo, UTI divided Q12 hr (HL; NOT a single dose)", "minAgeMonths": 2, "maxAgeMonths": 24, "maxDailyDosePerKg_num": 30, "maxDose": "30 mg/kg/day", "notes": "HL UTI: 2-24 mo only, 30 mg/kg/day PO divided Q12 hr (p.914); HL states no mg/day maximum and no UTI figure over 24 mo \u2014 do not transfer the 1 g/day otitis/sinusitis cap or extrapolate this row to older children."}
],
  "formulations": [
   "Tabs: 250, 500 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "nausea",
   "vomiting",
   "diarrhea",
   "liver enzyme elevations"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.913 (Cefprozil monograph)"
 },
 {
  "id": "f-ceftaroline-fosamil-ivInfusion",
  "name": "Ceftaroline Fosamil",
  "drugClass": "Teflaro Antibiotic, cephalosporin (fifth generation)",
  "category": "ivInfusion",
  "indications": ["Acute bacterial skin/skin-structure infection and community-acquired pneumonia (monograph indications)"],
  "contraindications": [],
  "dosing": [
   {
 "value": 6,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "IV",
 "frequency": "Every 8 hours",
 "notes": "Under 2 mo (at least 34 wk gestation, at least 12 days old): 6 mg/kg/dose IV Q8 hr (Harriet Lane 24e p.914).",
 "doseBasis": "per-dose",
 "label": "PER DOSE — neonate/infant 12 days to under 2 mo (HL: at least 34 wk gestation and at least 12 days old) — HL states no mg maximum — no structured cap",
 "minAgeMonths": 0.4,
 "maxAgeMonths": 2,
 "maxAgeExclusive": true
},
   {
 "value": 8,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "IV",
 "frequency": "Every 8 hours",
 "notes": "Age 2 mo-<2 yr: 8 mg/kg/dose IV Q8 hr; older children use weight-banded fixed doses (Harriet Lane 24e p.914).",
 "doseBasis": "per-dose",
 "label": "PER DOSE — infant/child 2 mo to under 2 yr (HL; HL states no mg maximum for this band — no structured cap)",
 "minAgeMonths": 2,
 "maxAgeMonths": 24,
 "maxAgeExclusive": true
}
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "From pediatric trials include diarrhea, rash, vomiting, pyrexia",
   "Nausea"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.914 (Ceftaroline Fosamil monograph)"
 },
 {
  "id": "f-ceftazidime-with-avibactam-ivInfusion",
  "name": "Ceftazidime with Avibactam",
  "drugClass": "For explanation of icons, see p. 814",
  "category": "ivInfusion",
  "indications": ["Complicated bacterial infections (susceptible Gram-negative organisms, specialist)"],
  "contraindications": [],
  "dosing": [
   {"value": 20, "unit": "mg/kg/dose", "perKg": true, "route": "IV over 2-3 hours", "frequency": "Every 8 hours (infuse over 2-3 hours)", "doseBasis": "per-dose", "label": "PER DOSE — neonate, HL lower gestation/PMA band only (exact limits in notes; confirm band before use)", "notes": "HL complicated UTI/nosocomial pneumonia (ceftazidime component, infused over 2-3 hr): 20 mg/kg/dose IV Q8 hr ONLY for 31 to under 37 wk gestation at 44 wk postmenstrual age or under, and for 37 wk gestation and over at 28 days old or under (p.915). Older PMA/postnatal bands use 30 mg/kg/dose (next row). Duration 7-14 days; intra-abdominal infection same dose plus metronidazole x 5-14 days. Adjust in renal failure.", "maxAgeMonths": 1, "maxAgeExclusive": true},
   {"value": 30, "unit": "mg/kg/dose", "perKg": true, "route": "IV over 2-3 hours", "frequency": "Every 8 hours (infuse over 2-3 hours)", "doseBasis": "per-dose", "label": "PER DOSE — neonate/infant under 3 mo, HL higher gestation/PMA band only (exact limits in notes; confirm band before use)", "notes": "HL complicated UTI/nosocomial pneumonia (ceftazidime component, infused over 2-3 hr): 30 mg/kg/dose IV Q8 hr for 31 to under 37 wk gestation over 44 wk postmenstrual age, for 37 wk gestation and over over 28 days old, and for infants under 3 mo (p.915). The younger PMA/postnatal bands use 20 mg/kg/dose (row above); 3 mo and over use the rows below. Duration 7-14 days. Adjust in renal failure.", "maxAgeMonths": 3, "maxAgeExclusive": true},
{"value": 40, "unit": "mg/kg/dose", "perKg": true, "route": "IV over 2-3 hours", "frequency": "Every 8 hours (infuse over 2-3 hours)", "doseBasis": "per-dose", "label": "PER DOSE — infant 3 mo to under 6 mo (HL; ceftazidime component; HL states no mg maximum for this band — no structured cap)", "notes": "HL complicated UTI/nosocomial pneumonia: age 3 mo to under 6 mo 40 mg/kg/dose IV Q8 hr, infused over 2-3 hr, based on the ceftazidime component (p.915). Duration 7-14 days; adjust in renal failure.", "minAgeMonths": 3, "maxAgeMonths": 6, "maxAgeExclusive": true},
{"value": 50, "unit": "mg/kg/dose", "perKg": true, "route": "IV over 2-3 hours", "frequency": "Every 8 hours (infuse over 2-3 hours)", "doseBasis": "per-dose", "label": "PER DOSE — child/adolescent 6 mo and over (HL; max 2 g/dose, ceftazidime component)", "notes": "HL complicated UTI/nosocomial pneumonia: 6 mo, child and adolescent 50 mg/kg/dose IV Q8 hr (max 2 g/dose), infused over 2-3 hr, based on the ceftazidime component; adult 2 g Q8 hr (p.915). Duration 7-14 days; adjust in renal failure.", "minAgeMonths": 6, "maxSingleDose_num": 2000, "maxDose": "2000 mg/dose"}
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "False-positive urine- reducing substance (e"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.915 (Ceftazidime with Avibactam monograph)"
 },
 {
  "id": "f-ceftolozane-with-tazobactam-ivInfusion",
  "name": "Ceftolozane with Tazobactam",
  "drugClass": "Antibiotic, cephalosporin with β-lactamase inhibitor",
  "category": "ivInfusion",
  "indications": ["Complicated urinary-tract and intra-abdominal infection", "Severe bacterial infection (higher-dose row)"],
  "contraindications": [],
  "dosing": [
                {
                    "route": "IV infusion over 1 hour",
                    "unit": "mg/kg/dose",
                    "perKg": true,
                    "doseBasis": "per-dose",
                    "value": 20,
                    "frequency": "Every 8 hours (infuse over 1 hour; 3-hour infusion may be used for MDR/severe/adolescent)",
                    "label": "PER DOSE — neonate/infant/child/adolescent complicated UTI/intra-abdominal infection (HL; max 1 g/dose)",
                    "notes": "HL infant, child and adolescent complicated UTI/intra-abdominal infection: 20 mg/kg/dose (max 1 g/dose) IV Q8 hr (5-14 days intra-abdominal, 7-14 days UTI); severe infections 40 mg/kg/dose (max 2 g/dose) Q8 hr — see severe row. All doses infused over 1 hr; 3-hr infusion may be used for multidrug-resistant bacteria, severe infections or adolescents. Neonate (limited data, over 7 days old in the PK study): 20 mg/kg/dose Q8 hr, severe 40 mg/kg/dose Q8 hr (Harriet Lane 24e p.916). Doses based on ceftolozane component.",
                    "maxSingleDose_num": 1000,
                    "maxDose": "1000 mg/dose",
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                },
                {
                    "route": "IV infusion over 1 hour",
                    "unit": "mg/kg/dose",
                    "perKg": true,
                    "doseBasis": "per-dose",
                    "value": 40,
                    "frequency": "Every 8 hours (infuse over 1 hour; 3-hour infusion may be used for MDR/severe/adolescent)",
                    "label": "PER DOSE — infant/child/adolescent 1 mo and over, severe infection (HL; max 2 g/dose)",
                    "notes": "HL infant, child and adolescent complicated UTI/intra-abdominal infection: 20 mg/kg/dose (max 1 g/dose) IV Q8 hr (5-14 days intra-abdominal, 7-14 days UTI); severe infections 40 mg/kg/dose (max 2 g/dose) Q8 hr — see severe row. All doses infused over 1 hr; 3-hr infusion may be used for multidrug-resistant bacteria, severe infections or adolescents. Neonate (limited data, over 7 days old in the PK study): 20 mg/kg/dose Q8 hr, severe 40 mg/kg/dose Q8 hr (Harriet Lane 24e p.916). Doses based on ceftolozane component.",
                    "minAgeMonths": 1,
                    "maxSingleDose_num": 2000,
                    "maxDose": "2000 mg/dose",
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                }
            ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "For changing renal function and adjust dosage accordingly)"
  ],
  "adverseReactions": [
   "In pediatric trials include thrombocytopenia, diarrhea, pyrexia, leukopenia, abdominal pain, vomiting, increased ast",
   "Anemia"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.916 (Ceftolozane with Tazobactam monograph)"
 },
 {
  "id": "f-cefuroxime-iv-im-cefuroxime-axetil-po-tablet",
  "name": "Cefuroxime (iv, Im)/cefuroxime Axetil (po)",
  "drugClass": "Antibiotic, cephalosporin (second generation)",
  "category": "tablet",
  "indications": ["Mild/moderate and severe bacterial infections (IV/IM rows)", "Pharyngitis/tonsillitis (oral axetil row)", "Impetigo, otitis media, sinusitis and Lyme disease (oral axetil row)", "Urinary-tract infection (oral axetil row)"],
  "contraindications": [
   "L IM/IV"
  ],
  "dosing": [
 {
  "min": 100,
  "max": 150,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV/IM",
  "frequency": "Divided Q12 hr or Q8 hr by postnatal age/weight - see notes",
  "doseBasis": "non-calculable",
  "calculable": false,
  "label": "DAILY TOTAL — neonate 1 mo and under, postnatal-age/weight table (HL; not calculable from one row)",
  "maxAgeMonths": 1,
  "notes": "HL neonatal cefuroxime IM/IV (p.918): postnatal age 7 days and under 100 mg/kg/day divided Q12 hr. Over 7 days: under 1 kg - 8-14 days 100 mg/kg/day divided Q12 hr, 15 days and over 150 mg/kg/day divided Q8 hr; 1 kg and over 150 mg/kg/day divided Q8 hr. Select the exact postnatal-age/weight cell."
 },
 {
  "min": 75,
  "max": 150,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV/IM",
  "frequency": "No HL interval stated for this age - see notes",
  "doseBasis": "non-calculable",
  "calculable": false,
  "label": "DAILY TOTAL — infant 1 to 3 mo, IM/IV: no HL dose stated for this age (not calculable; specialist advice)",
  "minAgeMonths": 1,
  "minAgeExclusive": true,
  "maxAgeMonths": 3,
  "notes": "HL cefuroxime IM/IV bands are neonate (postnatal-age table, to 28 days) and infant over 3 mo/child (mild/moderate 75-100, severe 100-150 mg/kg/day) (p.918). No HL IM/IV dose is stated for 1-3 mo - do not extrapolate silently; seek specialist/microbiology advice. Oral axetil bands start at 3 mo."
 },
 {
  "min": 75,
  "max": 100,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV/IM",
  "frequency": "Every 8 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant over 3 mo/child, mild/moderate infection IV/IM divided Q8 hr (HL; max 1500 mg/dose; NOT a single dose)", "maxDailyDose_num": 4500,
  "minAgeMonths": 3,
  "minAgeExclusive": true,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "maxSingleDose_num": 1500,
  "maxDose": "1500 mg/dose",
  "notes": "Daily total - NOT a single dose. HL infant over 3 mo/child mild/moderate infection 75-100 mg/kg/day IM/IV divided Q8 hr, max 1500 mg/dose (p.918); daily ceiling on this row is DERIVED (1500 mg/dose x doses/day at the shortest stated interval), HL states no paediatric daily maximum."
 },
 {
  "min": 100,
  "max": 150,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV/IM",
  "frequency": "Every 6-8 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant over 3 mo/child, severe infection IV/IM divided Q6-8 hr (HL; max 1500 mg/dose; NOT a single dose)", "maxDailyDose_num": 6000,
  "minAgeMonths": 3,
  "minAgeExclusive": true,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "maxSingleDose_num": 1500,
  "maxDose": "1500 mg/dose",
  "notes": "Daily total - NOT a single dose. HL infant over 3 mo/child severe infection 100-150 mg/kg/day IM/IV divided Q6-8 hr, max 1500 mg/dose (p.918); daily ceiling on this row is DERIVED (1500 mg/dose x doses/day at the shortest stated interval), HL states no paediatric daily maximum."
 },
 {
  "value": 20,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours",
  "doseBasis": "per-day",
  "label": "Cefuroxime axetil (oral) — child 3 mo to 12 yr, pharyngitis/tonsillitis daily total, NOT a single dose (HL; max 500 mg/day)",
  "minAgeMonths": 3,
  "maxAgeMonths": 156,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 500,
  "maxDose": "500 mg/day",
  "notes": "HL oral axetil child 3 mo-12 yr pharyngitis/tonsillitis (oral liquid): 20 mg/kg/day divided Q12 hr, maximum 500 mg/day for this indication (p.918). Daily total, not a single dose."
 },
 {
  "value": 30,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours",
  "doseBasis": "per-day",
  "label": "Cefuroxime axetil (oral) — child 3 mo to 12 yr, impetigo/otitis media/sinusitis/Lyme daily total, NOT a single dose (HL; max 1000 mg/day)",
  "minAgeMonths": 3,
  "maxAgeMonths": 156,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 1000,
  "maxDose": "1000 mg/day",
  "notes": "HL oral axetil child 3 mo-12 yr: impetigo, otitis media/sinusitis (oral liquid) and Lyme disease alternative 30 mg/kg/day divided Q12 hr, maximum 1 g/day; otitis/sinusitis tablet alternative 250 mg BID (p.918). Daily total, not a single dose."
 },
 {
  "min": 20,
  "max": 30,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours",
  "doseBasis": "per-day",
  "label": "Cefuroxime axetil (oral) — child 3 mo to 12 yr, UTI daily total, NOT a single dose (HL; max 1000 mg/day)",
  "minAgeMonths": 3,
  "maxAgeMonths": 156,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 1000,
  "maxDose": "1000 mg/day",
  "notes": "HL oral axetil child 3 mo-12 yr UTI (oral liquid): 20-30 mg/kg/day divided Q12 hr, maximum 1 g/day (p.918). Daily total, not a single dose."
 }
],
  "formulations": [
   "Injection: 0.75, 1.5 g Injectable dosage forms contain 2.4 mEq Na/g drug"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "GI discomfort",
   "thrombophlebitis at the infusion site"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.918 (Cefuroxime (iv, Im)/cefuroxime Axetil (po) monograph)"
 },
 {
  "id": "f-cetirizine-pseudoephedrine-syrup",
  "name": "Cetirizine / Pseudoephedrine",
  "drugClass": "and generics Antihistamine, less sedating B/",
  "category": "syrup",
  "indications": ["Allergic rhinitis with nasal congestion (antihistamine + decongestant combination)"],
  "contraindications": [],
  "dosing": [
   {
    "value": 5,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "notes": "5 mg Oral. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "Combination product — age-banded, see monograph (not IV)", "calculable": false },
   {
    "value": 2.5,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Every 12 hours",
    "notes": "2.5 mg Oral, Every 12 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "Combination product — age-banded, see monograph (not IV)", "calculable": false },
   {
    "min": 5,
    "max": 10,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "5–10 mg IV, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "Combination product — age-banded, see monograph (not IV)", "calculable": false }
  ],
  "metabolism": "Has NOT been implicated in causing cardiac arrhythmias when used with other drugs that are metabolized by hepatic microsomal enzymes (e.g., ketoconazole, erythromycin).",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "headache",
   "pharyngitis",
   "GI symptoms",
   "dry mouth",
   "sedation"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.921 (Cetirizine ± pseudoephedrine monograph)"
 },
 {
  "id": "f-chloramphenicol-ivInfusion",
  "name": "Chloramphenicol",
  "drugClass": "Antibiotic",
  "category": "ivInfusion",
  "indications": ["Serious bacterial infections incl. meningitis (susceptible organisms, specialist)"],
  "contraindications": [],
  "dosing": [
   {
    "route": "IV",
    "frequency": "Single loading dose",
    "unit": "mg/kg",
    "perKg": true,
    "value": 20,
    "label": "Neonate \u2014 loading dose",
    "notes": "Neonatal loading 20 mg/kg IV once; first maintenance dose 12 hours later (next row). Level monitoring essential. Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "per-dose",
    "maxAgeMonths": 1, "maxAgeExclusive": true
   },
   {
    "route": "IV",
    "frequency": "Every 24 hours",
    "unit": "mg/kg/day",
    "perKg": true,
    "value": 25,
    "label": "DAILY TOTAL — neonate maintenance 25 mg/kg/day band (HL; 7 days or under, or over 7 days and 2 kg or under only; over 7 days and over 2 kg use 50 row below)",
    "notes": "Neonatal maintenance: 25 mg/kg/day IV once daily if 7 days or under, or over 7 days and 2 kg or under; over 7 days and over 2 kg: 50 mg/kg/day divided q12h. Maximum all ages 4 g/day. This is a DAILY TOTAL for the stated neonatal bands only. Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "per-day",
    "maxAgeMonths": 1, "maxAgeExclusive": true,
    "maxDailyDose_num": 4000
   },
   {
    "route": "IV",
    "frequency": "Divided every 12 hours",
    "unit": "mg/kg/day",
    "perKg": true,
    "value": 50,
    "label": "DAILY TOTAL — neonate over 7 days to 1 mo and under, over 2 kg, maintenance divided Q12 hr (HL; NOT a single dose)",
    "notes": "HL neonatal maintenance over 7 days and over 2 kg: 50 mg/kg/day IV divided Q12 hr, first maintenance dose 12 hr after the 20 mg/kg loading dose; maximum all ages 4 g/day, level monitoring essential (Harriet Lane 24e p.922). At 7 days or under, or 2 kg or under, use the 25 mg/kg/day row above.",
    "doseBasis": "per-day",
    "minAgeMonths": 0.233, "minAgeExclusive": true,
    "maxAgeMonths": 1, "maxAgeExclusive": true,
    "minWeightKg": 2, "minWeightExclusive": true,
    "maxDailyDose_num": 4000
            },
   {
    "route": "IV",
    "frequency": "Every 6 hours",
    "unit": "mg/kg/day",
    "perKg": true,
    "min": 50,
    "max": 75,
    "label": "DAILY TOTAL \u2014 infant/child 1 mo and over, non-meningitis infection divided Q6 hr (HL; meningitis row below; NOT a single dose)",
    "notes": "HL infant/child/adult non-meningitis: 50-75 mg/kg/day IV divided Q6 hr, maximum 4 g/day (p.922); meningitis 75-100 mg/kg/day is the separate row below. DAILY TOTAL \u2014 divide by 4 for each dose. Level and marrow monitoring essential. Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "per-day",
    "minAgeMonths": 1,
    "maxDailyDose_num": 4000
   },
   {"route": "IV", "frequency": "Every 6 hours", "unit": "mg/kg/day", "perKg": true, "min": 75, "max": 100, "label": "DAILY TOTAL \u2014 infant/child 1 mo and over, meningitis divided Q6 hr (HL; NOT a single dose)", "notes": "HL infant/child/adult meningitis: 75-100 mg/kg/day IV divided Q6 hr, maximum 4 g/day, level monitoring essential (p.922). Daily total, not a single dose.", "doseBasis": "per-day", "minAgeMonths": 1, "maxDailyDose_num": 4000, "maxDose": "4000 mg/day"}
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "The breast-feeding infant for GI disturbances, adequacy of nursing, and CBC with differential"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.922 (Chloramphenicol monograph)"
 },
 {
  "id": "f-chloroquine-phosphate-syrup",
  "name": "Chloroquine Phosphate",
  "drugClass": "Amebicide, antimalarial",
  "category": "syrup",
  "indications": ["Malaria treatment (susceptible strains)", "Malaria prophylaxis (susceptible areas)", "Amoebiasis (monograph use)"],
  "contraindications": [
   "The presence of retinal or visual field changes",
   "Known hypersensitivity to 4-aminoquinoline compounds"
  ],
  "dosing": [
   {
 "value": 5,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "Oral",
 "maxDose": "300 mg/dose",
 "notes": "5 mg/kg/dose PO once weekly, max 300 mg/dose (Harriet Lane 24e p.923).",
 "maxSingleDose_num": 300,
 "adultMaxDose_num": 300,
 "doseBasis": "per-dose",
 "label": "PER DOSE — infant/child malaria prophylaxis, once weekly (HL)",
 "minAgeMonths": 1,
 "frequency": "Once weekly"
},
   {
 "value": 10,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "Oral",
 "notes": "10 mg/kg/dose PO once (max 600 mg), then 5 mg/kg/dose at 6, 24, 48 hr (Harriet Lane 24e p.923).",
 "doseBasis": "per-dose",
 "label": "PER DOSE — infant/child malaria treatment, first dose (HL)",
 "minAgeMonths": 1,
 "maxSingleDose_num": 600,
 "frequency": "Single first dose (see notes)"
}
  ],
  "formulations": [
   "Tabs: 250, 500 mg as phosphate (150-, 300-mg base, respectively)"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor CBCs periodically with therapies of prolonged duration"
  ],
  "adverseReactions": [
   "nausea",
   "vomiting",
   "electrocardiogram (ECG) abnormalities",
   "prolonged Q-T interval",
   "blurred vision",
   "retinal and corneal changes (reversible corneal opacities)",
   "headaches",
   "confusion"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.923 (Chloroquine Phosphate monograph)"
 },
 {
  "id": "f-chlorothiazide-syrup",
  "name": "Chlorothiazide",
  "drugClass": "Thiazide diuretic",
  "category": "syrup",
  "indications": ["Diuresis / hypertension \u2014 oral syrup rows; IV rows are NOT syrup doses", "Adjunct for neonatal hyperinsulinemia/hypoglycemia with diazoxide (oral row)"],
  "contraindications": [],
  "dosing": [
 {
  "min": 20,
  "max": 40,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — neonate/infant under 6 mo, oral divided Q12 hr (HL under 6 mo; HL states no mg maximum — no structured cap for this age band; NOT a single dose)",
  "maxAgeMonths": 6,
  "maxAgeExclusive": true,
  "notes": "Daily total - NOT a single dose. HL under 6 mo oral 20-40 mg/kg/day divided Q12 hr (p.923). Neonatal hyperinsulinemia adjunct regimen differs (7-10 mg/kg/day divided BID with diazoxide)."
 },
 {
  "min": 5,
  "max": 10,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Every 12 hours (starting dose)",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — neonate/infant under 6 mo, IV starting dose only divided Q12 hr (HL; HL states no IV mg maximum — no structured cap, oral maxima do not transfer; NOT a syrup dose; NOT a single dose)",
  "maxAgeMonths": 6,
  "maxAgeExclusive": true,
  "notes": "Daily total - NOT a single dose. HL under 6 mo IV start 5-10 mg/kg/day divided Q12 hr, may increase to 20-40 mg/kg/day divided Q12 hr if needed (p.923); oral age maxima must not be assumed to transfer to IV."
 },
 {
  "min": 10,
  "max": 40,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 6 mo to under 2 yr, oral divided Q12 hr (HL; max 375 mg/day)",
  "minAgeMonths": 6,
  "maxAgeMonths": 24,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 375,
  "maxDose": "375 mg/day",
  "notes": "Daily total - NOT a single dose. HL 6 mo and over oral 10-40 mg/kg/day divided Q12 hr with age maxima 375 mg/day (6 mo-under 2 yr), 1 g/day (2-12 yr), 2 g/day (over 12 yr) (p.923)."
 },
 {
  "min": 10,
  "max": 40,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 2-12 yr (through 12th year), oral divided Q12 hr (HL; max 1000 mg/day)",
  "minAgeMonths": 24,
  "maxAgeMonths": 156,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 1000,
  "maxDose": "1000 mg/day",
  "notes": "Daily total - NOT a single dose. HL oral 10-40 mg/kg/day divided Q12 hr, age maximum 2-12 yr 1 g/day (p.923)."
 },
 {
  "min": 10,
  "max": 40,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 13 yr and over, oral divided Q12 hr (HL over 12 yr; max 2000 mg/day)",
  "minAgeMonths": 156,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 2000,
  "maxDose": "2000 mg/day",
  "notes": "Daily total - NOT a single dose. HL oral 10-40 mg/kg/day divided Q12 hr, age maximum over 12 yr 2 g/day (p.923)."
 },
 {
  "min": 5,
  "max": 10,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Every 12-24 hours (starting dose)",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child/adolescent 6 mo and over, IV starting dose divided Q12-24 hr (HL; HL states no IV mg maximum — no structured cap, oral maxima do not transfer; NOT a syrup dose; NOT a single dose)",
  "minAgeMonths": 6,
  "maxAgeMonths": 216,
  "maxAgeExclusive": false,
  "notes": "Daily total - NOT a single dose. HL IV 6 mo and over start 5-10 mg/kg/day divided Q12-24 hr, may increase to 20 mg/kg/day divided Q12 hr (p.923). Oral age maxima do not automatically transfer to IV."
 },
{"min": 20, "max": 40, "unit": "mg/kg/day", "perKg": true, "route": "IV", "frequency": "Every 12 hours (increased dose, if needed)", "doseBasis": "per-day", "label": "DAILY TOTAL \u2014 neonate/infant under 6 mo, IV increased dose divided Q12 hr (HL; HL states no IV mg maximum \u2014 no structured cap, oral maxima do not transfer; NOT a syrup dose; NOT a single dose)", "maxAgeMonths": 6, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 40, "maxDose": "40 mg/kg/day", "notes": "Daily total - NOT a single dose. HL under 6 mo IV start 5-10 mg/kg/day divided Q12 hr, may increase to 20-40 mg/kg/day divided Q12 hr if needed (p.923). HL states no IV mg maximum; oral age maxima must not be assumed to transfer to IV."},
{"value": 20, "unit": "mg/kg/day", "perKg": true, "route": "IV", "frequency": "Every 12 hours (increased dose, if needed)", "doseBasis": "per-day", "label": "DAILY TOTAL \u2014 child/adolescent 6 mo and over, IV increased dose divided Q12 hr (HL; HL states no IV mg maximum \u2014 no structured cap, oral maxima do not transfer; NOT a syrup dose; NOT a single dose)", "minAgeMonths": 6, "maxAgeMonths": 216, "maxDailyDosePerKg_num": 20, "maxDose": "20 mg/kg/day", "notes": "Daily total - NOT a single dose. HL 6 mo and over IV start 5-10 mg/kg/day divided Q12-24 hr, may increase to 20 mg/kg/day divided Q12 hr if needed (p.923). HL states no IV mg maximum; oral age maxima do not automatically transfer to IV."},
{"min": 7, "max": 10, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Twice daily (with diazoxide)", "doseBasis": "per-day", "label": "DAILY TOTAL \u2014 neonate, 1 mo and under, hyperinsulinemia/hypoglycemia adjunct divided BID with diazoxide (HL limited data; HL states no mg maximum \u2014 no structured cap; NOT a single dose)", "maxAgeMonths": 1, "maxDailyDosePerKg_num": 10, "maxDose": "10 mg/kg/day", "notes": "Daily total - NOT a single dose. HL adjunct therapy for neonatal hyperinsulinemia/hypoglycemia (limited data): 7-10 mg/kg/day PO divided BID with diazoxide PO (p.923). Specialist/endocrine direction; monitor glucose and electrolytes."}
],
  "formulations": [
   "Oral suspension: 250 mg/5 mL (237 mL); contains 0.5% alcohol, 0.12% methylparaben, 0.02% propylparaben, and 0.1% benzoic acid"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "alkalosis",
   "pancreatitis",
   "dizziness",
   "hypokalemia",
   "hypomagnesemia"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.923 (Chlorothiazide monograph)"
 },
 {
  "id": "f-chlorpheniramine-maleate-syrup",
  "name": "Chlorpheniramine Maleate",
  "drugClass": "Antihistamine",
  "category": "syrup",
  "indications": ["Allergic conditions — rhinitis, urticaria (antihistamine)"],
  "contraindications": [],
  "dosing": [
                {
                    "value": 0.35,
                    "unit": "mg/kg/day",
                    "perKg": true,
                    "route": "Oral",
                    "frequency": "Every 4-6 hours",
                    "notes": "Daily total — NOT a single dose. 0.35 mg/kg/day Oral, Every 4-6 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child under 12 yr 0.35 mg/kg/day or age doses: 2-5 yr max 6 mg/day, 6-11 yr max 12 mg/day, 12 yr and over max 24 mg/day (p.924).",
                    "doseBasis": "per-day",
                    "label": "DAILY TOTAL — child 2-5 yr, divided Q4-6 hr (HL; max 6 mg/day; NOT a single dose)",
                    "minAgeMonths": 24,
                    "maxAgeMonths": 72,
                    "maxAgeExclusive": true,
                    "maxDailyDose_num": 6,
                    "maxDose": "6 mg/day"
                },
                {
                    "value": 4,
                    "unit": "mg/dose",
                    "perKg": false,
                    "route": "Oral",
                    "frequency": "Every 4-6 hours",
                    "notes": "HL 12 yr and over: 4 mg/dose PO Q4-6 hr, maximum 24 mg/day (sustained-release 12 mg Q12 hr is a different formulation) (Harriet Lane 24e p.924).",
                    "doseBasis": "fixed",
                    "label": "Age 12 yr and over (HL; max 24 mg/day; younger: lower age bands)",
                    "minAgeMonths": 144,
                    "maxDailyDose_num": 24,
                    "maxDose": "24 mg/day"
                },
                {
                    "value": 0.35,
                    "unit": "mg/kg/day",
                    "perKg": true,
                    "route": "Oral",
                    "frequency": "Every 4-6 hours",
                    "notes": "Daily total — NOT a single dose. 0.35 mg/kg/day Oral, Every 4-6 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child under 12 yr 0.35 mg/kg/day or age doses: 2-5 yr max 6 mg/day, 6-11 yr max 12 mg/day, 12 yr and over max 24 mg/day (p.924).",
                    "doseBasis": "per-day",
                    "label": "DAILY TOTAL — child 6-11 yr, divided Q4-6 hr (HL; max 12 mg/day; NOT a single dose)",
                    "minAgeMonths": 72,
                    "maxAgeMonths": 144,
                    "maxAgeExclusive": true,
                    "maxDailyDose_num": 12,
                    "maxDose": "12 mg/day"
                }
            ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "sedation",
   "dry mouth",
   "blurred vision",
   "urinary retention",
   "polyuria",
   "disturbed coordination"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.924 (Chlorpheniramine Maleate monograph)"
 },
 {
  "id": "f-chlorpromazine-tablet",
  "name": "Chlorpromazine",
  "drugClass": "Antiemetic, antipsychotic, phenothiazine derivative",
  "category": "tablet",
  "indications": ["Psychosis (oral and IM/IV rows; IM/IV rows are NOT tablet doses)", "Antiemetic (PRN rows)"],
  "contraindications": [],
  "dosing": [
 {
  "min": 2.5,
  "max": 6,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 4-6 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child over 6 mo, oral divided Q4-6 hr (HL; NOT a single dose)",
  "minAgeMonths": 6,
  "minAgeExclusive": true,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 500,
  "maxDose": "500 mg/day",
  "notes": "Daily total - NOT a single dose. HL child over 6 mo oral 2.5-6 mg/kg/day divided Q4-6 hr, max 500 mg/day (p.925)."
 },
 {
  "min": 2.5,
  "max": 4,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IM/IV",
  "frequency": "Every 6-8 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child over 6 mo to under 5 yr and under 22.7 kg, IM/IV psychosis divided Q6-8 hr (HL age+weight maxima; NOT a tablet dose; max 40 mg/day)",
  "maxDailyDose_num": 40,
  "maxDose": "40 mg/day",
  "notes": "Daily total - NOT a single dose. HL child over 6 mo IM/IV 2.5-4 mg/kg/day divided Q6-8 hr. HL maxima are stated by age OR weight: under 5 yr or under 22.7 kg 40 mg/day; 5 yr-adolescent or 22.7 kg and over 75 mg/day (p.925). Where the age and weight criteria disagree (small older child or large younger child) this app applies the LOWER 40 mg/day maximum; 75 mg/day requires BOTH 5 yr and over AND 22.7 kg and over.",
  "minAgeMonths": 6,
  "minAgeExclusive": true,
  "maxAgeMonths": 60,
  "maxAgeExclusive": true,
  "maxWeightKg": 22.7,
  "maxWeightExclusive": true
 },
 {
  "min": 2.5,
  "max": 4,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IM/IV",
  "frequency": "Every 6-8 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child over 6 mo to under 5 yr and 22.7 kg and over, IM/IV psychosis divided Q6-8 hr (HL age+weight maxima; NOT a tablet dose; max 40 mg/day)",
  "maxDailyDose_num": 40,
  "maxDose": "40 mg/day",
  "notes": "Daily total - NOT a single dose. HL child over 6 mo IM/IV 2.5-4 mg/kg/day divided Q6-8 hr. HL maxima are stated by age OR weight: under 5 yr or under 22.7 kg 40 mg/day; 5 yr-adolescent or 22.7 kg and over 75 mg/day (p.925). Where the age and weight criteria disagree (small older child or large younger child) this app applies the LOWER 40 mg/day maximum; 75 mg/day requires BOTH 5 yr and over AND 22.7 kg and over.",
  "minAgeMonths": 6,
  "minAgeExclusive": true,
  "maxAgeMonths": 60,
  "maxAgeExclusive": true,
  "minWeightKg": 22.7
 },
 {
  "min": 2.5,
  "max": 4,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IM/IV",
  "frequency": "Every 6-8 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 5 yr and over and under 22.7 kg, IM/IV psychosis divided Q6-8 hr (HL age+weight maxima; NOT a tablet dose; max 40 mg/day)",
  "maxDailyDose_num": 40,
  "maxDose": "40 mg/day",
  "notes": "Daily total - NOT a single dose. HL child over 6 mo IM/IV 2.5-4 mg/kg/day divided Q6-8 hr. HL maxima are stated by age OR weight: under 5 yr or under 22.7 kg 40 mg/day; 5 yr-adolescent or 22.7 kg and over 75 mg/day (p.925). Where the age and weight criteria disagree (small older child or large younger child) this app applies the LOWER 40 mg/day maximum; 75 mg/day requires BOTH 5 yr and over AND 22.7 kg and over.",
  "minAgeMonths": 60,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "maxWeightKg": 22.7,
  "maxWeightExclusive": true
 },
 {
  "min": 2.5,
  "max": 4,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IM/IV",
  "frequency": "Every 6-8 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 5 yr and over and 22.7 kg and over, IM/IV psychosis divided Q6-8 hr (HL age+weight maxima; NOT a tablet dose; max 75 mg/day)",
  "maxDailyDose_num": 75,
  "maxDose": "75 mg/day",
  "notes": "Daily total - NOT a single dose. HL child over 6 mo IM/IV 2.5-4 mg/kg/day divided Q6-8 hr. HL maxima are stated by age OR weight: under 5 yr or under 22.7 kg 40 mg/day; 5 yr-adolescent or 22.7 kg and over 75 mg/day (p.925). Where the age and weight criteria disagree (small older child or large younger child) this app applies the LOWER 40 mg/day maximum; 75 mg/day requires BOTH 5 yr and over AND 22.7 kg and over.",
  "minAgeMonths": 60,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "minWeightKg": 22.7
 },
 {
  "min": 0.5,
  "max": 1,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IM/IV/PO",
  "frequency": "Every 6-8 hours PRN",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child over 6 mo to under 5 yr and under 22.7 kg, antiemetic PRN Q6-8 hr (HL age+weight maxima; max 40 mg/day)",
  "maxDailyDose_num": 40,
  "maxDose": "40 mg/day",
  "notes": "HL antiemetic child 6 mo and over: 0.5-1 mg/kg/dose IV/IM/PO Q6-8 hr PRN. HL maxima are stated by age OR weight: under 5 yr or under 22.7 kg 40 mg/day; 5 yr-adolescent or 22.7 kg and over 75 mg/day (p.925). Where the age and weight criteria disagree (small older child or large younger child) this app applies the LOWER 40 mg/day maximum; 75 mg/day requires BOTH 5 yr and over AND 22.7 kg and over.",
  "minAgeMonths": 6,
  "minAgeExclusive": true,
  "maxAgeMonths": 60,
  "maxAgeExclusive": true,
  "maxWeightKg": 22.7,
  "maxWeightExclusive": true
 },
 {
  "min": 0.5,
  "max": 1,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IM/IV/PO",
  "frequency": "Every 6-8 hours PRN",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child over 6 mo to under 5 yr and 22.7 kg and over, antiemetic PRN Q6-8 hr (HL age+weight maxima; max 40 mg/day)",
  "maxDailyDose_num": 40,
  "maxDose": "40 mg/day",
  "notes": "HL antiemetic child 6 mo and over: 0.5-1 mg/kg/dose IV/IM/PO Q6-8 hr PRN. HL maxima are stated by age OR weight: under 5 yr or under 22.7 kg 40 mg/day; 5 yr-adolescent or 22.7 kg and over 75 mg/day (p.925). Where the age and weight criteria disagree (small older child or large younger child) this app applies the LOWER 40 mg/day maximum; 75 mg/day requires BOTH 5 yr and over AND 22.7 kg and over.",
  "minAgeMonths": 6,
  "minAgeExclusive": true,
  "maxAgeMonths": 60,
  "maxAgeExclusive": true,
  "minWeightKg": 22.7
 },
 {
  "min": 0.5,
  "max": 1,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IM/IV/PO",
  "frequency": "Every 6-8 hours PRN",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child 5 yr and over and under 22.7 kg, antiemetic PRN Q6-8 hr (HL age+weight maxima; max 40 mg/day)",
  "maxDailyDose_num": 40,
  "maxDose": "40 mg/day",
  "notes": "HL antiemetic child 6 mo and over: 0.5-1 mg/kg/dose IV/IM/PO Q6-8 hr PRN. HL maxima are stated by age OR weight: under 5 yr or under 22.7 kg 40 mg/day; 5 yr-adolescent or 22.7 kg and over 75 mg/day (p.925). Where the age and weight criteria disagree (small older child or large younger child) this app applies the LOWER 40 mg/day maximum; 75 mg/day requires BOTH 5 yr and over AND 22.7 kg and over.",
  "minAgeMonths": 60,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "maxWeightKg": 22.7,
  "maxWeightExclusive": true
 },
 {
  "min": 0.5,
  "max": 1,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IM/IV/PO",
  "frequency": "Every 6-8 hours PRN",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child 5 yr and over and 22.7 kg and over, antiemetic PRN Q6-8 hr (HL age+weight maxima; max 75 mg/day)",
  "maxDailyDose_num": 75,
  "maxDose": "75 mg/day",
  "notes": "HL antiemetic child 6 mo and over: 0.5-1 mg/kg/dose IV/IM/PO Q6-8 hr PRN. HL maxima are stated by age OR weight: under 5 yr or under 22.7 kg 40 mg/day; 5 yr-adolescent or 22.7 kg and over 75 mg/day (p.925). Where the age and weight criteria disagree (small older child or large younger child) this app applies the LOWER 40 mg/day maximum; 75 mg/day requires BOTH 5 yr and over AND 22.7 kg and over.",
  "minAgeMonths": 60,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "minWeightKg": 22.7
 }
],
  "formulations": [
   "Tabs: 10, 25, 50, 100, 200 mg Oral liquid concentrate: 30 mg/mL (120 mL), 100 mg/mL (240 mL)"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor BP closely"
  ],
  "adverseReactions": [
   "Drowsiness, jaundice, lowered seizure threshold, extrapyramidal/ anticholinergic symptoms, hypotension (more with iv), arrhythmias, agranulocytosis",
   "Neuroleptic malignant syndrome"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.925 (Chlorpromazine monograph)"
 },
 {
  "id": "f-cholecalciferol-syrup",
  "name": "Cholecalciferol",
  "drugClass": "Vitamin D 3 A/",
  "category": "syrup",
  "indications": [
   "IU once daily maintenance"
  ],
  "contraindications": [
   "IU once daily maintenance"
  ],
  "dosing": [
   {
    "value": 70,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "Cholecalciferol dosing is in IU/day by age/indication, not a fixed 70 mg dose. Use the vitamin D age-band protocol. Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Child/adolescent vitamin D is dosed in IU by age band — 70 mg figure is not a dose",
    "calculable": false
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor serum Ca 2+ , PO 4 , 25-OH vitamin D (goal level for infant and child: \u2265 20 ng/mL) and alkaline phosphate"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.925 (Cholecalciferol monograph)"
 },
  {
  "id": "f-cholestyramine-syrup",
  "name": "Cholestyramine",
  "drugClass": "Antilipemic, binding resin",
  "category": "syrup",
  "indications": [
   "Hypercholesterolemia",
   "Pruritus associated with cholestasis"
  ],
  "contraindications": [
   "Pruritus associated with cholestasis"
  ],
  "dosing": [
   {
    "value": 240,
    "unit": "mg/kg/day",
    "perKg": true,
    "route": "Oral",
    "frequency": "Three times daily",
    "notes": "240 mg/kg/day PO divided as stated (daily total, not a single dose). Hypercholesterolaemia doses normally do not exceed 8 g/day. Pruritus suggested maxima: 10 yr and under 4-10 g/day; over 10 yr 8-16 g/day — see the maximum row. Encoded cap on this hypercholesterolaemia row is 8 g/day; the pruritus rows below carry their own age caps.",
    "doseBasis": "per-day",
    "label": "Hypercholesterolaemia — child/adolescent 12 mo and over, 240 mg/kg/day divided TID (HL; daily total)",
    "minAgeMonths": 12,
    "maxDailyDose_num": 8000,
    "maxDose": "8000 mg/day"
   },
   {
    "value": 240,
    "unit": "mg/kg/day",
    "perKg": true,
    "route": "Oral",
    "frequency": "Twice to three times daily (BID-TID)",
    "notes": "240 mg/kg/day PO divided as stated (daily total, not a single dose). Hypercholesterolaemia doses normally do not exceed 8 g/day. Pruritus suggested maxima: 10 yr and under 4-10 g/day; over 10 yr 8-16 g/day — see the maximum row. Pruritus row cap is 10 g/day (suggested maximum 4-10 g/day at 10 yr and under); the 8 g/day hypercholesterolaemia figure does not cap this row.",
    "doseBasis": "per-day",
    "label": "Pruritus of cholestasis — child 12 mo to 10 yr, 240 mg/kg/day divided BID-TID (daily total), pruritus cap 10 g/day",
    "minAgeMonths": 12,
    "maxDailyDose_num": 10000,
    "maxDose": "10000 mg/day",
    "maxAgeMonths": 132, "maxAgeExclusive": true
   },
   {
    "value": 240,
    "unit": "mg/kg/day",
    "perKg": true,
    "route": "Oral",
    "frequency": "Twice to three times daily (BID-TID)",
    "notes": "240 mg/kg/day PO divided as stated (daily total, not a single dose). Hypercholesterolaemia doses normally do not exceed 8 g/day. Pruritus suggested maxima: 10 yr and under 4-10 g/day; over 10 yr 8-16 g/day — see the maximum row. Pruritus row cap is 16 g/day (suggested maximum 8-16 g/day over 10 yr); the 8 g/day hypercholesterolaemia figure does not cap this row.",
    "doseBasis": "per-day",
    "label": "Pruritus of cholestasis — age 11 yr and over, 240 mg/kg/day divided BID-TID (daily total; HL over-10-yr suggested maximum, encoded from 11 yr partitioning against the through-10th-year rows), pruritus cap 16 g/day",
    "maxDailyDose_num": 16000,
    "maxDose": "16000 mg/day",
    "minAgeMonths": 132
   },
   {
    "min": 8,
    "max": 16,
    "unit": "g/day",
    "perKg": false,
    "route": "Oral",
    "frequency": "Divided BID-TID (weight-based pruritus dose above; this row is a maximum, not a dose)",
    "notes": "NON-CALCULABLE maximum, not a dose: HL pruritus dose is 240 mg/kg/day PO divided BID-TID; suggested maximum over 10 yr is 8-16 g/day (10 yr and under: 4-10 g/day) (p.927). The weight-based pruritus rows above already carry the 10/16 g/day caps - do not prescribe 8-16 g/day as a dose.",
    "calculable": false,
    "doseBasis": "non-calculable",
    "label": "Pruritus suggested maximum DAILY TOTAL — age 11 yr and over (HL over-10-yr band, encoded from 11 yr), non-calculable maximum only, not a dose (pruritus only, not hypercholesterolaemia)",
    "minAgeMonths": 132
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "constipation",
   "abdominal distention",
   "vomiting",
   "vitamin deficiencies (A, D, E, K)",
   "rash"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.927 (Cholestyramine monograph)"
 },
 {
  "id": "f-ciclesonide-syrup",
  "name": "Ciclesonide",
  "drugClass": "Alvesco, Omnaris Corticosteroid",
  "category": "nebulizer",
  "indications": ["Asthma maintenance (inhaled corticosteroid row)", "Allergic rhinitis (nasal form in monograph)"],
  "contraindications": [],
  "dosing": [
   {
    "value": 80,
    "unit": "mcg/dose",
    "perKg": false,
    "route": "Inhaled",
    "frequency": "Twice daily",
    "notes": "HL ciclesonide (Alvesco) asthma, daily dose divided BID, GINA bands (p.928): 12 yr and over low 80-160 mcg/day, medium over 160-320, high over 320 up to 640 mcg/day; 6-11 yr low 80, medium over 80-160, high over 160 up to 640 mcg/day. This 80 mcg BID row = 160 mcg/day (top of low-dose band at 12 yr and over); the 320 mcg/day cap here is the medium-dose ceiling — high-dose therapy is specialist.",
    "doseBasis": "fixed",
    "label": "Inhaled corticosteroid — age 12 yr and over at this strength (160 mcg/day, GINA low-dose band)",
    "maxDose": "320 mcg/day",
    "maxDailyDose_num": 320
   , "minAgeMonths": 144 }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor linear growth of pediatric patients routinely"
  ],
  "adverseReactions": [
   "headache",
   "arthralgia",
   "nasal congestion",
   "nasopharyngitis",
   "URIs",
   "otalgia",
   "epistaxis"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.928 (Ciclesonide monograph)"
 },
 {
  "id": "f-cidofovir-ivInfusion",
  "name": "Cidofovir",
  "drugClass": "Antiviral",
  "category": "ivInfusion",
  "indications": ["CMV retinitis (monograph indication)", "Adenovirus infection (limited-data row, specialist)"],
  "contraindications": [
   "Hypersensitivity to probenecid or sulfa-containing drugs",
   "Scr >1"
  ],
  "dosing": [
   {
    "value": 5,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "IV infusion",
    "frequency": "Once weekly",
    "label": "PER DOSE — child 12 mo and over, adenovirus induction once weekly with probenecid + hydration (HL limited data; CMV is adolescent/adult; safety/efficacy not established in children per HL; HL states no mg maximum — no structured cap)",
    "minAgeMonths": 12,
    "notes": "HL adenovirus (immunocompromised oncology, limited data): child 5 mg/kg/dose IV once weekly until PCR negative, with oral probenecid 1-1.25 g/m2/dose 3 hr before and 1 hr and 8 hr after each dose plus NS hydration; maintenance Q2 wk. CMV retinitis dosing is adolescent/adult. Safety and efficacy have not been established in children (Harriet Lane 24e p.929) — specialist only, renal monitoring.",
    "doseBasis": "per-dose"
   },
   {
    "min": 1,
    "max": 1.25,
    "unit": "g/m\u00b2/dose",
    "perKg": false,
    "calculable": false,
    "route": "IV infusion",
    "frequency": "With each cidofovir dose (timed doses)",
    "label": "Child/adolescent/adult probenecid co-medication — BSA-based (NOT cidofovir)",
    "notes": "Probenecid co-medication \u2014 BSA-based (NOT cidofovir). Non-calculable in this app \u2014 use the stated band/table or specialist guidance; do not treat as a fixed dose for every child. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "bsa"
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.929 (Cidofovir monograph)"
 },
 {
  "id": "f-citrate-mixtures-syrup",
  "name": "Citrate Mixtures",
  "drugClass": "?        ?       Yes   No      No",
  "category": "syrup",
  "indications": ["Urinary alkalinisation / metabolic acidosis (alkalinizing agent)", "Electrolyte supplementation"],
  "contraindications": [
   "Severe renal impairment",
   "Acute dehydration"
  ],
  "dosing": [
 {
  "value": 15,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours",
  "notes": "Harriet Lane citrate mixtures (p.932): infant/child 2-3 mEq/kg/day divided Q6-8 hr or 5-15 mL/dose. A 15 mg/kg/day figure cannot be verified against that monograph; this row is not calculable.",
  "doseBasis": "non-calculable",
  "label": "UNVERIFIED mg figure — HL dose is in mEq/kg/day or mL/dose; do not calculate from mg",
  "calculable": false
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.932 (Citrate Mixtures monograph)"
 },
 {
  "id": "f-clobazam-syrup",
  "name": "Clobazam",
  "drugClass": "Benzodiazepine, anticonvulsant",
  "category": "syrup",
  "indications": ["Lennox-Gastaut syndrome seizures (adjunctive)", "Seizures (younger-child row)"],
  "contraindications": [],
  "dosing": [
 {
  "value": 5,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily",
  "notes": "HL Lennox-Gastaut starting dose 2 yr and over, 30 kg and under: 5 mg PO once daily, then 5 mg BID at day 8 if needed, max 10 mg BID; over 30 kg starts 5 mg BID (next row) (Harriet Lane 24e p.935).",
  "doseBasis": "fixed",
  "label": "Starting dose — child/adolescent 2 yr and over, 30 kg and under (HL Lennox-Gastaut; HL max 10 mg BID = 20 mg/day structured)", "maxSingleDose_num": 5, "maxDailyDose_num": 20, "maxDose": "5 mg/dose",
  "minAgeMonths": 24, "maxWeightKg": 30
 },
 {
  "route": "Oral",
  "frequency": "Twice daily",
  "notes": "HL Lennox-Gastaut starting dose 2 yr and over, over 30 kg: 5 mg PO BID, then 10 mg BID at day 8 if needed, max 20 mg BID (Harriet Lane 24e p.935).",
  "unit": "mg",
  "perKg": false,
  "value": 5,
  "doseBasis": "fixed",
  "label": "Starting dose — child/adolescent 2 yr and over, over 30 kg, BID (HL Lennox-Gastaut; HL max 20 mg BID = 40 mg/day structured)", "maxSingleDose_num": 20, "maxDailyDose_num": 40, "maxDose": "20 mg/dose",
  "minAgeMonths": 24, "minWeightKg": 30, "minWeightExclusive": true
 },
 {
  "min": 0.5,
  "max": 1,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Twice daily",
  "notes": "Daily total — NOT a single dose. 0.5–1 mg/kg/day Oral, Twice daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL infant/child under 2 yr start 0.5-1 mg/kg/day max 5 mg/day (p.935).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant/child 1 mo to under 2 yr, starting dose divided BID (HL; max 5 mg/day)",
  "minAgeMonths": 1,
  "maxAgeMonths": 24,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 5,
  "maxDose": "5 mg/day"
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "To breastfed infants, especially if the infant is >2 months old"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.935 (Clobazam monograph)"
 },
 {
  "id": "f-clotrimazole-tablet",
  "name": "Clotrimazole",
  "drugClass": "Antifungal, imidazole",
  "category": "topical",
  "indications": [
   "Cutaneous candidiasis / tinea (topical)",
   "Vulvovaginal candidiasis (vaginal cream, over 12 yr)",
   "Oropharyngeal candidiasis (troche, over 3 yr)"
  ],
  "contraindications": [],
  "dosing": [
   {
    "route": "Topical (skin)",
    "frequency": "Twice daily",
    "unit": "application",
    "perKg": false,
    "label": "Topical cream/ointment/solution 1% \u2014 age 2 yr and over",
    "notes": "Apply 1% cream/ointment/solution to affected skin twice daily (2 wk cutaneous candidiasis/tinea cruris; longer for tinea corporis/pedis). Topical only \u2014 never oral or parenteral. Confirm indication and organ function in the current formulary before prescribing.",
    "calculable": false,
    "doseBasis": "non-calculable",
    "minAgeMonths": 24
   },
   {
    "route": "Intravaginal",
    "frequency": "Once nightly",
    "unit": "g",
    "perKg": false,
    "value": 5,
    "label": "Vaginal cream 1% \u2014 one applicator (5 g) intravaginally, over 12 yr only",
    "notes": "5 g is ONE APPLICATOR of 1% vaginal cream given intravaginally at night for 7-14 days (2% cream: one applicator nightly x 3 days), age over 12 yr. It is NOT an oral dose. Confirm indication and organ function in the current formulary before prescribing.",
    "calculable": false,
    "doseBasis": "non-calculable",
    "minAgeMonths": 156
   },
   {
    "route": "Oral (troche, dissolve in mouth)",
    "frequency": "5 times daily x 14 days",
    "unit": "mg",
    "perKg": false,
    "value": 10,
    "label": "Oropharyngeal candidiasis \u2014 10 mg troche, over 3 yr", "maxSingleDose_num": 10, "maxDailyDose_num": 50,
    "notes": "Dissolve one 10 mg troche slowly in the mouth 5 times daily for 14 days (over 3 yr). Troches are not for systemic infection. Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "fixed",
    "minAgeMonths": 36,
    "minAgeExclusive": true
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Erythema, blistering, or urticaria with topical use"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.938 (Clotrimazole monograph)"
 },
 {
  "id": "f-cortisone-acetate-tablet",
  "name": "Cortisone Acetate",
  "drugClass": "Corticosteroid",
  "category": "tablet",
  "indications": ["Anti-inflammatory / immunosuppressive therapy (HL monograph use; adrenal replacement is not an HL cortisone monograph indication)"],
  "contraindications": [
   "Anti-inflammatory/immunosuppressive"
  ],
  "dosing": [
 {
  "min": 2.5,
  "max": 10,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 6-8 hours",
  "notes": "Daily total — NOT a single dose. 2.5–10 mg/kg/day Oral, Every 6-8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child anti-inflammatory/immunosuppressive 2.5-10 mg/kg/day PO divided Q6-8 hr; adult 25-300 mg/day, so this row is capped at the 300 mg/day adult ceiling (p.940).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, anti-inflammatory oral divided Q6-8 hr (HL 'child'; max 300 mg/day adult ceiling; NOT a single dose)", "maxDailyDose_num": 300, "maxDose": "300 mg/day",
  "minAgeMonths": 12
 }
],
  "metabolism": "",
  "excretion": "Use with caution in patients with renal or hepatic dysfunction because cromolyn is equally excreted unchanged in the urine and feces (bile).",
  "monitoring": [],
  "adverseReactions": [
   "headache",
   "diarrhea with oral use"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.940 (Cortisone Acetate monograph)"
 },
 {
  "id": "f-cromolyn-nebulizer",
  "name": "Cromolyn",
  "drugClass": "Antiallergic agent, mast cell stabilizer",
  "category": "syrup",
  "indications": ["Asthma prophylaxis incl. exercise-induced asthma (nebulized row)", "Food allergy / inflammatory bowel disease (oral rows)", "Systemic mastocytosis (oral rows)"],
  "contraindications": [],
  "dosing": [
   {
    "value": 20,
    "unit": "mg",
    "perKg": false,
    "route": "Nebulized",
    "frequency": "Every 6-8 hours",
    "notes": "20 mg nebulized every 6-8 hours at 2 yr and over (exercise-induced: 20 mg once before exercise). This is a nebulizer dose, not oral. Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "fixed",
    "maxSingleDose_num": 20, "maxDailyDose_num": 80, "maxDose": "20 mg/dose", "label": "Nebulization — age 2 yr and over, 20 mg every 6-8 hr (HL; exercise-induced single dose in notes)",
    "minAgeMonths": 24
   },
   {
    "min": 200,
    "max": 400,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Four times daily",
    "notes": "HL food allergy/inflammatory bowel disease over 12 yr: 200-400 mg PO QID, 15-20 min before meals and at bedtime (DERIVED daily ceiling 1600 mg/day = 400 mg x QID) (p.940). Systemic mastocytosis over 12 yr is 200 mg QID only — separate row below. 2-12 yr: 100 mg QID, max 40 mg/kg/day.",
    "doseBasis": "fixed",
    "label": "Oral \u2014 over 12 yr, food allergy/IBD 200-400 mg QID (HL)", "maxDailyDose_num": 1600, "maxDose": "1600 mg/day",
    "minAgeMonths": 156
   },
   {
    "value": 200,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Four times daily",
    "notes": "HL systemic mastocytosis over 12 yr: 200 mg PO QID, 30 min before meals and at bedtime; max 40 mg/kg/day (p.940). Do not use the 200-400 mg food-allergy/IBD range for mastocytosis. DERIVED daily ceiling 800 mg/day = 200 mg x QID, further limited by the 40 mg/kg/day maximum.",
    "doseBasis": "fixed",
    "label": "Oral \u2014 over 12 yr, systemic mastocytosis 200 mg QID, max 40 mg/kg/day (HL)", "maxDailyDose_num": 800, "maxDailyDosePerKg_num": 40, "maxDose": "800 mg/day",
    "minAgeMonths": 156
   },
   {"route": "Oral", "frequency": "Four times daily", "unit": "mg", "perKg": false, "value": 100, "doseBasis": "fixed", "label": "Oral \u2014 child 2-12 yr, food allergy/IBD 100 mg QID, max 40 mg/kg/day (HL)", "minAgeMonths": 24, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDose_num": 400, "maxDailyDosePerKg_num": 40, "maxDose": "400 mg/day", "notes": "HL food allergy/inflammatory bowel disease 2-12 yr: 100 mg PO QID 15-20 min before meals and at bedtime, max 40 mg/kg/day (p.940); DERIVED daily ceiling 400 mg/day = 100 mg x QID."},
   {"route": "Oral", "frequency": "Four times daily", "unit": "mg", "perKg": false, "value": 100, "doseBasis": "fixed", "label": "Oral \u2014 child 2-12 yr, systemic mastocytosis 100 mg QID, max 40 mg/kg/day (HL)", "minAgeMonths": 24, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDose_num": 400, "maxDailyDosePerKg_num": 40, "maxDose": "400 mg/day", "notes": "HL systemic mastocytosis 2-12 yr: 100 mg PO QID 30 min before meals and at bedtime, max 40 mg/kg/day (p.940); under 2 yr mastocytosis is weight-based in the monograph and not this row."}
  ],
  "metabolism": "",
  "excretion": "Use with caution in patients with renal or hepatic dysfunction because cromolyn is equally excreted unchanged in the urine and feces (bile).",
  "monitoring": [],
  "adverseReactions": [
   "headache",
   "diarrhea with oral use"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.940 (Cromolyn monograph)"
 }
];
