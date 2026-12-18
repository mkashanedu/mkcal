// Formulary entries derived from Harriet Lane 24e Chapter 31 — audit-fixed 2026-12-12 (Domain A).
// Parser artefacts/garbage entries removed; routes, caps (structured, with basis),
// per-dose vs per-day basis and BSA/weight-band containment corrected. Notes rewritten
// in own words. Route field is authoritative where the 5-value formulary category
// cannot express topical/ophthalmic/intranasal products.
import type { FormularyDrug } from './formularyData';
export const HL_NEW_DRUGS_4: FormularyDrug[] = [
 {
  "id": "f-potassium-supplements-syrup",
  "name": "Potassium Supplements",
  "drugClass": "Electrolyte",
  "category": "syrup",
  "indications": ["Hypokalaemia treatment / potassium supplementation"],
  "contraindications": [],
  "dosing": [
   {
    "unit": "application",
    "perKg": false,
    "route": "Oral",
    "notes": "application Topical. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Oral potassium supplement \u2014 dose by level/protocol"
   , "calculable": false }
  ],
  "formulations": [
   "Potassium chloride (40 mEq K = 3 g KCl): Sustained-release caps: 8, 10 mEq Sustained-release tabs: 8, 10, 15, 20 mEq"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor serum potassium"
  ],
  "adverseReactions": [
   "Gastrointestinal disturbance",
   "Ulceration"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1177 (Potassium Supplements monograph)"
 },
 {
  "id": "f-pralidoxime-chloride-atropine-ivInfusion",
  "name": "Pralidoxime Chloride Atropine",
  "drugClass": "with atropine: ATNAA Antidote, organophosphate poisoning",
  "category": "ivInfusion",
  "indications": [
   "Organophosphate poisoning"
  ],
  "contraindications": [
   "poisonings due to phosphorus, inorganic phosphates, or organic phosphates without anticholinesterase activity"
  ],
  "dosing": [
   {
 "min": 20,
 "max": 50,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "IV",
 "frequency": "Single dose, may repeat in 1-2 hours",
 "notes": "IV intermittent 20-50 mg/kg/dose once, max 2000 mg, may repeat in 1-2 hr; infusion regimen differs (Harriet Lane 24e pralidoxime monograph). Not a Q10-12 hr scheduled dose.",
 "doseBasis": "per-dose",
 "label": "PER DOSE — infant/child/adolescent organophosphate poisoning IV (HL; repeat interval corrected)",
 "minAgeMonths": 1,
 "maxSingleDose_num": 2000
}
  ,
{"min": 10, "max": 20, "unit": "mg/kg/hr", "perKg": true, "route": "IV continuous infusion (after loading dose)", "frequency": "Continuous IV infusion after 20-50 mg/kg loading dose over 15-30 min", "doseBasis": "per-dose", "label": "INFUSION RATE \u2014 infant/child/adolescent 1 mo and over, organophosphate poisoning continuous infusion (HL; max 500 mg/hr)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxSingleDose_num": 500, "maxDose": "500 mg/hr", "notes": "HL IV continuous infusion: loading 20-50 mg/kg/dose (max 2000 mg) IV over 15-30 min, then 10-20 mg/kg/hr, max 500 mg/hr, with atropine (p.1178). Rate row only \u2014 loading dose is the intermittent row above."},
{"value": 15, "unit": "mg/kg/dose", "perKg": true, "route": "IM (when IV not feasible)", "frequency": "Single IM dose; may repeat every 15 min PRN to max total 45 mg/kg per series", "doseBasis": "per-dose", "label": "PER DOSE \u2014 infant/child/adolescent 1 mo and over, organophosphate poisoning IM, under 40 kg (HL)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxWeightKg": 40, "maxWeightExclusive": true, "maxSingleDose_num": 600, "maxDose": "600 mg/dose", "notes": "HL IM (IV not feasible), under 40 kg: 15 mg/kg/dose IM x 1; may repeat Q15 min PRN up to max total 45 mg/kg for mild symptoms, or twice in rapid succession for severe (max total 45 mg/kg); a further 45 mg/kg series in 3 divided doses about 1 hr later if symptoms persist (p.1178). 600 mg structured ceiling is implied by the under-40-kg band. Use with atropine."},
{"value": 600, "unit": "mg/dose", "perKg": false, "route": "IM (when IV not feasible)", "frequency": "Single IM dose; may repeat every 15 min PRN to max total 1800 mg per series", "doseBasis": "fixed", "label": "PER DOSE \u2014 infant/child/adolescent 1 mo and over, organophosphate poisoning IM, 40 kg and over (HL)", "minAgeMonths": 1, "maxAgeMonths": 216, "minWeightKg": 40, "maxSingleDose_num": 600, "maxDailyDose_num": 1800, "maxDose": "600 mg/dose", "notes": "HL IM, 40 kg and over: 600 mg IM x 1; may repeat Q15 min PRN up to max total 1800 mg (mild), or twice in rapid succession for severe (max total 1800 mg); a further 1800 mg series in 3 divided doses about 1 hr later if symptoms persist (p.1179). Use with atropine."}
],
  "metabolism": "",
  "excretion": "Reduce dosage in renal impairment since 80%\u201390% of the drug is excreted unchanged in the urine 12 hr after administration.",
  "monitoring": [],
  "adverseReactions": [
   "muscle rigidity",
   "laryngospasm",
   "tachycardia after rapid IV infusion"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1178 (Pralidoxime chloride ± atropine monograph)"
 },
 {
  "id": "f-primaquine-phosphate-syrup",
  "name": "Primaquine Phosphate",
  "drugClass": "Antimalarial",
  "category": "syrup",
  "indications": ["Malaria radical cure / prophylaxis (G6PD testing required)", "Pneumocystis pneumonia treatment (with clindamycin row)"],
  "contraindications": [
   "Granulocytopenia (e"
  ],
  "dosing": [
 {
  "value": 0.5,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "Oral",
  "frequency": "Once daily x 14 days (relapse prevention)",
  "notes": "Child 0.5 mg/kg/dose PO once daily, max 30 mg/dose; duration by indication, G6PD testing required (Harriet Lane 24e p.1181).",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child 12 mo and over, malaria radical cure / prophylaxis once daily (HL; G6PD testing required)",
  "minAgeMonths": 12,
  "maxSingleDose_num": 30
 },
 {
  "value": 0.3,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "Oral",
  "frequency": "Once daily",
  "notes": "Infant/child 0.3 mg/kg/dose PO once daily x 21 days with clindamycin, max 30 mg/dose (Harriet Lane 24e p.1181).",
  "doseBasis": "per-dose",
  "label": "PER DOSE — infant/child PCP treatment with clindamycin, once daily (HL)",
  "minAgeMonths": 1,
  "maxSingleDose_num": 30
 }
],
  "formulations": [
   "Tabs: 26.3 mg (15 mg base)"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor electrocardiogram for Q\u2013Tc prolongation in patients with cardiac disease, history of arrhythmias, uncorrected hypokalemia and/or hypomagnesemia, bradycardia, and receiving concomitant Q\u2013Tc prolonging medications"
  ],
  "adverseReactions": [
   "headache",
   "visual disturbances",
   "nausea",
   "vomiting",
   "abdominal cramps"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1181 (Primaquine Phosphate monograph)"
 },
  {
  "id": "f-primidone-tablet",
  "name": "Primidone",
  "drugClass": "Anticonvulsant, barbiturate",
  "category": "tablet",
  "indications": ["Seizures \u2014 neonatal, titration and maintenance rows"],
  "contraindications": [],
  "dosing": [
 {
  "min": 12,
  "max": 20,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Divided two to four times daily",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — neonate, 1 mo and under, divided BID-QID (HL; HL states no mg maximum — no structured cap; NOT a single dose)",
  "maxAgeMonths": 1,
  "notes": "HL neonate 12-20 mg/kg/day PO divided BID-QID, initiate at lower end and titrate (p.1182). Daily total, not a single dose."
 },
 {
  "min": 10,
  "max": 25,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Divided three to four times daily",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — maintenance, child over 1 mo to under 8 yr (divided TID-QID; day 10 onward)",
  "minAgeMonths": 1,
  "minAgeExclusive": true,
  "maxAgeMonths": 96,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 2000,
  "maxDose": "2000 mg/day",
  "notes": "HL under-8-yr titration: days 1-3 50 mg QHS, days 4-6 50 mg BID, days 7-9 100 mg BID, day 10 onward 125-250 mg TID or 10-25 mg/kg/day divided TID-QID, max 2 g/day (p.1182). This row is the day-10-onward maintenance daily total, not a titration step."
 },
 {
  "min": 100,
  "max": 125,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "TITRATION STEP only: days 1-3 once nightly, days 4-6 twice daily, days 7-9 three times daily (NOT maintenance)",
  "doseBasis": "fixed",
  "label": "Titration step (NOT maintenance) — age 8 yr and over, days 1-9 schedule (HL; maintenance is the next row)", "maxSingleDose_num": 125, "maxDailyDose_num": 375,
  "minAgeMonths": 96,
  "notes": "HL 8 yr and over titration: days 1-3 100-125 mg PO QHS, days 4-6 BID, days 7-9 TID, day 10 onward maintenance 250 mg TID-QID max 2 g/day (p.1182). The 100-125 mg figure is a titration step only - never chart it as the maintenance dose."
 },
 {
  "value": 250,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Three to four times daily (day 10 onward maintenance)",
  "doseBasis": "fixed",
  "label": "Maintenance — age 8 yr and over, 250 mg TID-QID from day 10 (HL; max 2 g/day)",
  "minAgeMonths": 96,
  "maxDailyDose_num": 2000,
  "maxDose": "2000 mg/day",
  "notes": "HL 8 yr and over day 10 onward: 250 mg PO TID-QID, max 2 g/day, after the days 1-9 titration schedule (p.1182)."
 }
],
  "metabolism": "Primidone is metabolized to phenobarbital and has the same drug interactions and toxicities (see Phenobarbital ).",
  "excretion": "",
  "monitoring": [
   "Monitor for suicidal behavior or ideation",
   "Monitor both primidone and phenobarbital levels"
  ],
  "adverseReactions": [
   "Vertigo, nausea, leukopenia, malignant lymphoma–like syndrome, diplopia, nystagmus",
   "Systemic lupus erythematosus–like syndrome"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1182 (Primidone monograph)"
 },
  {
  "id": "f-probenecid-tablet",
  "name": "Probenecid",
  "drugClass": "Penicillin therapy adjuvant, uric acid–lowering agent",
  "category": "tablet",
  "indications": ["Penicillin-adjuvant therapy (rows in this entry)", "Hyperuricaemia with gout (monograph use)"],
  "contraindications": [
   "children <2 yr and patients with renal insufficiency"
  ],
  "dosing": [
   {
    "value": 25,
    "unit": "mg/kg",
    "perKg": true,
    "route": "Oral",
    "frequency": "Single loading dose, then maintenance below",
    "notes": "25 mg/kg Oral single loading dose (child 2–14 yr), then 40 mg/kg/day divided four times daily; max single dose 500 mg. Use adult dose if over 50 kg. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "per-dose",
    "label": "Penicillin-adjuvant loading dose — child 2-14 yr, single dose (HL)",
    "minAgeMonths": 24,
    "maxAgeMonths": 180,
    "maxAgeExclusive": true,
    "maxSingleDose_num": 500,
    "maxDose": "500 mg/dose",
    "adultMaxDose_num": 500
   },
   {
    "route": "Oral",
    "frequency": "Four times daily",
    "label": "DAILY TOTAL — penicillin-adjuvant maintenance, child 2-14 yr divided QID (HL; NOT a single dose)",
    "notes": "Daily total — NOT a single dose. 40 mg/kg/day Oral, divided four times daily; max single dose 500 mg (adult dose 500 mg four times daily if over 50 kg; daily total capped here at 2000 mg). Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "maxDose": "500 mg/dose",
    "unit": "mg/kg/day",
    "perKg": true,
    "value": 40,
    "maxSingleDose_num": 500,
    "doseBasis": "per-day",
    "minAgeMonths": 24,
    "maxAgeMonths": 180,
    "maxAgeExclusive": true,
    "maxDailyDose_num": 2000
   }
  ],
  "metabolism": "",
  "excretion": "Increases uric acid excretion.",
  "monitoring": [],
  "adverseReactions": [
   "headache",
   "gastrointestinal symptoms",
   "rash",
   "anemia",
   "hypersensitivity"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1183 (Probenecid monograph)"
 },
 {
  "id": "f-prochlorperazine-tablet",
  "name": "Prochlorperazine",
  "drugClass": "Antiemetic, phenothiazine derivative",
  "category": "tablet",
  "indications": ["Nausea and vomiting (antiemetic rows)", "Psychoses (rows in this entry)", "Intractable migraine (IV row, limited data)"],
  "contraindications": [
   "PO immediately"
  ],
  "dosing": [
                {
                    "value": 0.4,
                    "unit": "mg/kg/day",
                    "perKg": true,
                    "route": "Oral",
                    "frequency": "Three to four times daily PRN",
                    "notes": "Daily total — NOT a single dose. 0.4 mg/kg/day Oral, divided three to four times daily PRN. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child 2 yr and over and 9 kg and over 0.4 mg/kg/day divided TID-QID PRN, max 10 mg/dose (p.1183); HL states no child daily maximum for this per-kg row — structured 40 mg/day is the HL adult ceiling, disclosed (weight-band rows have lower maxima).",
                    "doseBasis": "per-day",
                    "label": "DAILY TOTAL — child 2 yr and over and 9 kg and over, divided TID-QID PRN (HL; max 10 mg/dose; 40 mg/day adult ceiling structured; NOT a single dose)", "maxDailyDose_num": 40,
                    "minAgeMonths": 24,
                    "minWeightKg": 9,
                    "maxSingleDose_num": 10,
                    "maxDose": "10 mg/dose",
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                },
                {
                    "min": 0.1,
                    "max": 0.15,
                    "unit": "mg/kg/dose",
                    "perKg": true,
                    "route": "IM",
                    "frequency": "Twice to three times daily PRN (BID-TID PRN)",
                    "notes": "IM 0.1-0.15 mg/kg/dose BID-TID PRN, max 10 mg/single dose or 40 mg/day (Harriet Lane 24e p.1183).",
                    "doseBasis": "per-dose",
                    "label": "PER DOSE — child IM antiemetic, 9 kg and over (HL maxima) (age: at least 2 yr)", "minWeightKg": 9,
                    "minAgeMonths": 24,
                    "maxSingleDose_num": 10,
                    "maxDailyDose_num": 40,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                },
                {
                    "route": "Oral/PR",
                    "unit": "mg",
                    "perKg": false,
                    "doseBasis": "fixed",
                    "value": 2.5,
                    "frequency": "Once daily to twice daily PRN",
                    "label": "Antiemetic weight band — age 2 yr and over, 9-13 kg (HL; max 7.5 mg/day)", "maxSingleDose_num": 2.5,
                    "notes": "HL antiemetic child 2 yr and over and 9 kg and over, weight-banded PO/PR: 9-13 kg 2.5 mg once daily-BID PRN, max 7.5 mg/day; over 13-18 kg 2.5 mg BID-TID PRN, max 10 mg/day; over 18-39 kg 2.5 mg TID or 5 mg BID PRN, max 15 mg/day; over 39 kg adult dose (Harriet Lane 24e p.1183).",
                    "minAgeMonths": 24,
                    "minWeightKg": 9,
                    "maxWeightKg": 13,
                    "maxDailyDose_num": 7.5,
                    "maxDose": "7.5 mg/day"
                },
                {
                    "route": "Oral/PR",
                    "unit": "mg",
                    "perKg": false,
                    "doseBasis": "fixed",
                    "value": 2.5,
                    "frequency": "Twice to three times daily PRN",
                    "label": "Antiemetic weight band — age 2 yr and over, over 13-18 kg (HL; max 10 mg/day)", "maxSingleDose_num": 2.5,
                    "notes": "HL antiemetic weight band over 13-18 kg: 2.5 mg PO/PR BID-TID PRN, max 10 mg/day. Other bands: 9-13 kg max 7.5 mg/day; over 18-39 kg max 15 mg/day; over 39 kg adult dose (Harriet Lane 24e p.1183).",
                    "minAgeMonths": 24,
                    "minWeightKg": 13,
                    "minWeightExclusive": true,
                    "maxWeightKg": 18,
                    "maxDailyDose_num": 10,
                    "maxDose": "10 mg/day"
                },
                {
                    "route": "Oral/PR",
                    "unit": "mg",
                    "perKg": false,
                    "doseBasis": "fixed",
                    "min": 2.5,
                    "max": 5,
                    "frequency": "2.5 mg three times daily or 5 mg twice daily PRN",
                    "label": "Antiemetic weight band — age 2 yr and over, over 18-39 kg (HL; max 15 mg/day)",
                    "notes": "HL antiemetic weight band over 18-39 kg: 2.5 mg PO/PR TID or 5 mg BID PRN, max 15 mg/day — the 2.5-5 mg range is the two alternative regimens, not a titration range at one frequency (Harriet Lane 24e p.1183).",
                    "minAgeMonths": 24,
                    "minWeightKg": 18,
                    "minWeightExclusive": true,
                    "maxWeightKg": 39,
                    "maxDailyDose_num": 15,
                    "maxDose": "15 mg/day"
                },
                {
                    "route": "Oral",
                    "unit": "mg",
                    "perKg": false,
                    "doseBasis": "fixed",
                    "min": 5,
                    "max": 10,
                    "frequency": "Three to four times daily PRN",
                    "label": "Antiemetic adult dose — age 2 yr and over and over 39 kg (HL adult; max 40 mg/day)",
                    "notes": "HL: over 39 kg use the adult antiemetic dose — PO 5-10 mg/dose TID-QID PRN, max 40 mg/day (PR 25 mg BID PRN is a different regimen) (Harriet Lane 24e p.1183).",
                    "minAgeMonths": 24,
                    "minWeightKg": 39,
                    "minWeightExclusive": true,
                    "maxSingleDose_num": 10,
                    "maxDailyDose_num": 40,
                    "maxDose": "40 mg/day"
                }
            ,
{"value": 2.5, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Twice to three times daily (BID-TID) to start", "doseBasis": "fixed", "label": "PER DOSE \u2014 child 2-12 yr and over 9 kg, psychoses oral starting dose (HL; max first-day 10 mg/day)", "minAgeMonths": 24, "maxAgeMonths": 156, "maxAgeExclusive": true, "minWeightKg": 9, "minWeightExclusive": true, "maxSingleDose_num": 2.5, "maxDailyDose_num": 10, "maxDose": "10 mg/day", "notes": "HL psychoses, child 2-12 yr and over 9 kg, PO: start 2.5 mg BID-TID, max first-day dose 10 mg/day; may increase as needed to 20 mg/day (2-5 yr) or 25 mg/day (6-12 yr) (p.1184). Structured daily cap is the HL first-day maximum. Antiemetic weight bands above are a different indication."},
{"value": 0.13, "unit": "mg/kg/dose", "perKg": true, "route": "IM", "frequency": "Single dose, then convert to oral immediately", "doseBasis": "per-dose", "label": "PER DOSE \u2014 child 2-12 yr and over 9 kg, psychoses IM single dose (HL; convert to PO immediately)", "minAgeMonths": 24, "maxAgeMonths": 156, "maxAgeExclusive": true, "minWeightKg": 9, "minWeightExclusive": true, "maxSingleDose_num": 10, "maxDose": "10 mg/dose", "notes": "HL psychoses, child 2-12 yr and over 9 kg, IM: 0.13 mg/kg/dose x 1 and convert to PO immediately (p.1184). HL states no mg maximum for this IM psychosis dose; 10 mg structured ceiling is the HL child antiemetic IM single-dose maximum applied as a disclosed ceiling."},
{"value": 0.15, "unit": "mg/kg/dose", "perKg": true, "route": "IV over 10 min", "frequency": "Single dose (emergency department)", "doseBasis": "per-dose", "label": "PER DOSE \u2014 child/adolescent 5 yr and over, intractable migraine IV (HL limited data; max 10 mg/dose)", "minAgeMonths": 60, "maxAgeMonths": 216, "maxSingleDose_num": 10, "maxDose": "10 mg/dose", "notes": "HL intractable migraines, child 5-18 yr (limited data): 0.15 mg/kg/dose (max 10 mg/dose) IV over 10 min was effective in emergency-department migraine (p.1184). IV route in children typically avoided due to hypotension risk \u2014 specialist/ED use, EPS caution."}
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "false-positive test for phenylketonuria",
   "urinary amylase",
   "uroporphyrins",
   "urobilinogen"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1183 (Prochlorperazine monograph)"
 },
 {
  "id": "f-propylthiouracil-syrup",
  "name": "Propylthiouracil",
  "drugClass": "Antithyroid agent",
  "category": "syrup",
  "indications": ["Hyperthyroidism"],
  "contraindications": [],
  "dosing": [
 {
  "min": 5,
  "max": 10,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 8 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — neonate 1 mo and under, divided Q8 hr (HL; specialist; HL states no mg maximum — no structured cap; NOT a single dose)",
  "maxAgeMonths": 1,
  "notes": "Daily total - NOT a single dose. HL neonatal PTU 5-10 mg/kg/day PO divided Q8 hr; specialist endocrine use (p.1186)."
 },
 {
  "min": 5,
  "max": 7,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 8 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, initial divided Q8 hr (HL 'child'; specialist; NOT a single dose)",
  "minAgeMonths": 12,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "notes": "Daily total - NOT a single dose. HL child initial 5-7 mg/kg/day PO divided Q8 hr, or age-banded fixed doses (6-10 yr 50-150 mg/day, over 10 yr 150-300 mg/day, divided Q8 hr); maintenance usually 1/3-2/3 initial dose divided Q8-12 hr after about 2 mo when euthyroid (p.1186). Specialist use."
 },
 {
  "min": 150,
  "max": 300,
  "unit": "mg/day",
  "perKg": false,
  "route": "Oral",
  "frequency": "Every 8 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 11 yr and over, initial fixed dose divided Q8 hr (HL over-10-yr band; NOT a single dose)",
  "minAgeMonths": 132,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "notes": "Daily total - NOT a single dose. HL child over 10 yr initial fixed dose 150-300 mg/day PO divided Q8 hr (encoded from 11 yr, partitioning against the 6-10 yr 50-150 mg/day band); maintenance usually 1/3-2/3 initial dose (p.1186). Specialist use."
 }
],
  "formulations": [
   "Tabs: 50 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor thyroid function"
  ],
  "adverseReactions": [
   "blood dyscrasias",
   "fever",
   "liver disease",
   "dermatitis",
   "urticaria",
   "malaise",
   "central nervous system stimulation or depression",
   "arthralgias"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1186 (Propylthiouracil monograph)"
 },
 {
  "id": "f-pseudoephedrine-tablet",
  "name": "Pseudoephedrine",
  "drugClass": "Sympathomimetic, nasal decongestant",
  "category": "tablet",
  "indications": ["Nasal congestion (oral decongestant)"],
  "contraindications": [],
  "dosing": [
 {"value": 60, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 4-6 hours (max 240 mg/day)", "doseBasis": "fixed", "label": "Age 12 yr and over/adult, immediate-release (HL; max 240 mg/day)", "notes": "HL 12 yr and over and adult: immediate-release 60 mg PO Q4-6 hr, max 240 mg/day; sustained-release 120 mg Q12 hr or 240 mg Q24 hr (p.1188).", "minAgeMonths": 144, "maxSingleDose_num": 60, "maxDailyDose_num": 240, "maxDose": "60 mg/dose"},
 {"value": 15, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 4-6 hours (max 60 mg/day)", "doseBasis": "fixed", "label": "Age 4-5 yr (HL; max 60 mg/day)", "notes": "HL age 4-5 yr: 15 mg PO Q4-6 hr, max 60 mg/day (p.1188). Combination cough/cold products are not recommended under 6 yr.", "minAgeMonths": 48, "maxAgeMonths": 72, "maxAgeExclusive": true, "maxSingleDose_num": 15, "maxDailyDose_num": 60, "maxDose": "15 mg/dose"},{"value": 30, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 4-6 hours (max 120 mg/day)", "doseBasis": "fixed", "label": "Age 6-12 yr (HL; max 120 mg/day)", "notes": "HL age 6-12 yr: 30 mg PO Q4-6 hr, max 120 mg/day (p.1188).", "minAgeMonths": 72, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxSingleDose_num": 30, "maxDailyDose_num": 120, "maxDose": "30 mg/dose"},
 {
  "value": 4,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 6 hours (max 60 mg/day)",
  "notes": "Daily total — NOT a single dose. HL child 2 yr to under 6 yr 4 mg/kg/day divided Q6 hr, maximum 60 mg/day; cough/cold combination products not recommended under 6 yr (p.1188).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 2 yr to under 6 yr, divided Q6 hr (HL; max 60 mg/day)",
  "minAgeMonths": 24,
  "maxAgeMonths": 72,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 60,
  "maxDose": "60 mg/day"
 },
 {
  "value": 4,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 6 hours (max 120 mg/day)",
  "notes": "Daily total — NOT a single dose. HL child 6 yr to under 12 yr 4 mg/kg/day divided Q6 hr, maximum 120 mg/day (p.1188).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 6 yr to under 12 yr, divided Q6 hr (HL; max 120 mg/day)",
  "minAgeMonths": 72,
  "maxAgeMonths": 144,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 120,
  "maxDose": "120 mg/day"
 }
],
  "metabolism": "",
  "excretion": "Since drug and active metabolite are primarily excreted renally, doses should be adjusted in renal impairment .",
  "monitoring": [],
  "adverseReactions": [
   "dizziness",
   "nervousness",
   "restlessness",
   "insomnia",
   "arrhythmias",
   "false-positive test for amphetamines (EMIT assay)"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1188 (Pseudoephedrine monograph)"
 },
  {
  "id": "f-psyllium-syrup",
  "name": "Psyllium",
  "drugClass": "Bulk-forming laxative",
  "category": "syrup",
  "indications": ["Constipation (bulk-forming laxative)"],
  "contraindications": [
   "Cases of fecal impaction or gastrointestinal obstruction"
  ],
  "dosing": [
                {
                    "min": 1.25,
                    "max": 2.5,
                    "unit": "g/dose",
                    "perKg": false,
                    "route": "Oral",
                    "frequency": "Once daily to three times daily",
                    "notes": "1.25-2.5 g/dose PO once daily to three times daily at 1 to under 6 yr; maximum 7.5 g/day. Must be mixed with a full glass (240 mL) of liquid — never give to a neonate/infant who cannot take that volume. Confirm indication and organ function in the current formulary before prescribing.",
                    "doseBasis": "fixed",
                    "label": "Constipation — 1 to under 6 yr (not for infants)",
                    "maxAgeMonths": 72,
                    "maxAgeExclusive": true,
                    "maxDailyDose_num": 7.5,
                    "minAgeMonths": 12
                },
                {
                    "min": 2.5,
                    "max": 3.75,
                    "unit": "g/dose",
                    "perKg": false,
                    "route": "Oral",
                    "frequency": "Once daily to three times daily",
                    "notes": "2.5-3.75 g/dose PO once daily to three times daily at 6-11 yr; maximum 15 g/day. Mix with a full glass (240 mL) of liquid. Confirm indication and organ function in the current formulary before prescribing.",
                    "doseBasis": "fixed",
                    "label": "Constipation — 6 to under 12 yr",
                    "maxAgeMonths": 144,
                    "maxAgeExclusive": true,
                    "maxDailyDose_num": 15,
                    "minAgeMonths": 72
                },
                {
                    "min": 2.5,
                    "max": 7.5,
                    "unit": "g/dose",
                    "perKg": false,
                    "route": "Oral",
                    "frequency": "Once daily to three times daily",
                    "maxDose": "30 g/day",
                    "notes": "2.5-7.5 g/dose PO once daily to three times daily at 12 yr and over; maximum 30 g/day (6-11 yr: 2.5-3.75 g/dose, max 15 g/day). Mix with a full glass of liquid. Confirm indication and organ function in the current formulary before prescribing.",
                    "maxDailyDose_num": 30,
                    "doseBasis": "fixed",
                    "label": "Constipation — 12 yr and over",
                    "minAgeMonths": 144
                }
            ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "nausea",
   "vomiting",
   "anorexia",
   "transient aspartate aminotransferase elevations",
   "headaches",
   "rash",
   "muscle weakness"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1189 (Psyllium monograph)"
 },
 {
  "id": "f-pyrantel-pamoate-syrup",
  "name": "Pyrantel Pamoate",
  "drugClass": "Anthelmintic",
  "category": "syrup",
  "indications": ["Intestinal helminth (worm) infections"],
  "contraindications": [],
  "dosing": [
 {
  "value": 11,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "Oral",
  "frequency": "Single dose (repeat pinworm dose at 2 wk); hookworm once daily x 3 days",
  "notes": "11 mg/kg/dose PO (pyrantel base), max 1 g/dose for all indications; single dose for roundworm/pinworm (repeat pinworm dose at 2 wk), daily x 3 days for hookworm (Harriet Lane 24e p.1189).",
  "maxDose": "1000 mg/dose",
  "maxSingleDose_num": 1000,
  "doseBasis": "per-dose",
  "label": "PER DOSE — child helminth treatment (HL; schedule by organism) (age: at least 2 yr)",
  "minAgeMonths": 24
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "nausea",
   "vomiting",
   "anorexia",
   "transient aspartate aminotransferase elevations",
   "headaches",
   "rash",
   "muscle weakness"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1189 (Pyrantel Pamoate monograph)"
 },
 {
  "id": "f-pyrazinamide-syrup",
  "name": "Pyrazinamide",
  "drugClass": "Antituberculous agent",
  "category": "syrup",
  "indications": ["Tuberculosis (combination therapy)"],
  "contraindications": [
   "severe hepatic damage and acute gout"
  ],
  "dosing": [
 {
  "min": 30,
  "max": 40,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Once daily",
  "notes": "Daily total — NOT a single dose. 30–40 mg/kg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child daily 30-40 mg/kg/day, max 2 g/day; at 40 kg and over adult dosage (p.1190).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over and under 40 kg, TB daily regimen once daily (HL; max 2 g/day)",
  "minAgeMonths": 12,
  "maxWeightKg": 40,
  "maxWeightExclusive": true,
  "maxDailyDose_num": 2000,
  "maxDose": "2000 mg/day"
 }
],
  "formulations": [
   "Tabs: 500 mg",
   "Oral suspension: 100 mg/mL In combination with isoniazid and rifampin (Rifater):"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor liver function tests (baseline and periodic) and serum uric acid"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1190 (Pyrazinamide monograph)"
 },
 {
  "id": "f-pyrethrins-with-piperonyl-butoxide-tablet",
  "name": "Pyrethrins with Piperonyl Butoxide",
  "drugClass": "Plus, RID, and many others Pediculicide",
  "category": "topical",
  "indications": ["Head lice"],
  "contraindications": [
   "Ragweed hypersensitivity",
   "Drug is derived from the chrysanthemum flowers"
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
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1190 (Pyrethrins with Piperonyl Butoxide monograph)"
 },
 {
  "id": "f-pyridostigmine-bromide-syrup",
  "name": "Pyridostigmine Bromide",
  "drugClass": "Cholinergic agent",
  "category": "syrup",
  "indications": [
   "Myasthenia gravis"
  ],
  "contraindications": [
   "Mechanical intestinal or urinary obstruction"
  ],
  "dosing": [
 {
  "value": 1,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 4 hours",
  "notes": "1 mg/kg/dose Oral, Every 4 hours. HL neonatal PO 1 mg/kg/dose Q4 hr, max 7 mg/kg/day (p.1191).",
  "doseBasis": "per-dose",
  "label": "PER DOSE — neonate 1 mo and under, oral Q4 hr (HL; max 7 mg/kg/day)",
  "maxAgeMonths": 1,
  "maxDailyDosePerKg_num": 7
 },
 {
  "min": 0.05,
  "max": 0.15,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IM/IV",
  "frequency": "Every 4-6 hours",
  "notes": "IM/IV 0.05-0.15 mg/kg/dose Q4-6 hr, max single IM/IV dose 10 mg (Harriet Lane 24e p.1191).",
  "doseBasis": "per-dose",
  "minAgeMonths": 0,
  "label": "PER DOSE — neonate/child myasthenia IM/IV (HL maximum)",
  "maxSingleDose_num": 10
 },
 {
  "value": 7,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "notes": "Daily total — NOT a single dose. 7 mg/kg/day Oral. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child PO 7 mg/kg/day in 5-6 divided doses (p.1191).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, oral in 5-6 divided doses (HL 'child'; NOT a single dose)",
  "minAgeMonths": 12,
  "frequency": "In 5-6 divided doses daily"
 }
],
  "metabolism": "",
  "excretion": "Pyridostigmine is mainly excreted unchanged by the kidney.",
  "monitoring": [],
  "adverseReactions": [
   "nausea",
   "vomiting",
   "diarrhea",
   "rash",
   "headache",
   "muscle cramps"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1191 (Pyridostigmine Bromide monograph)"
 },
 {
  "id": "f-pyrimethamine-syrup",
  "name": "Pyrimethamine",
  "drugClass": "Antiparasitic agent",
  "category": "syrup",
  "indications": ["Congenital toxoplasmosis (with leucovorin)", "Toxoplasmosis (monograph use)"],
  "contraindications": [
   "megaloblastic anemia secondary to folate deficiency"
  ],
  "dosing": [
   {
    "min": 25,
    "max": 50,
    "unit": "mg/day",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "Daily total — NOT a single dose. 25–50 mg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Daily total — indication/age-banded with leucovorin (see notes)"
   , "calculable": false }
  ],
  "formulations": [
   "Tabs: 25 mg; scored tablet (see remarks for outpatient prescription process)"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1192 (Pyrimethamine monograph)"
 },
 {
  "id": "f-quetiapine-syrup",
  "name": "Quetiapine",
  "drugClass": "Antipsychotic, second generation",
  "category": "syrup",
  "indications": ["Bipolar mania (rows in this entry)", "Schizophrenia / bipolar depression (monograph uses)"],
  "contraindications": [],
  "dosing": [
   {
    "min": 400,
    "max": 600,
    "unit": "mg/day",
    "perKg": false,
    "route": "Oral",
    "frequency": "Twice daily",
    "notes": "400-600 mg/day PO is the usual effective daily total at 10 yr and over after day-by-day titration from 25 mg twice daily \u2014 never a starting dose. Maximum 600 mg/day in this group. Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "per-day",
    "label": "Bipolar mania IR \u2014 usual effective DAILY TOTAL divided twice daily, 10 yr and over, titrated (HL)",
    "minAgeMonths": 120,
    "maxDailyDose_num": 600
   },
   {
    "min": 400,
    "max": 600,
    "unit": "mg/day",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "400-600 mg/day PO is the usual effective daily total at 10 yr and over after day-by-day XR titration from 50 mg once daily at bedtime (day 1), 100 mg day 2, then 100 mg/day increments to 400 mg once daily by day 5 \u2014 never a starting dose. Maximum 600 mg/day in this group. Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "per-day",
    "label": "Bipolar mania XR \u2014 usual effective DAILY TOTAL once daily, 10 yr and over, titrated (HL)",
    "minAgeMonths": 120,
    "maxDailyDose_num": 600
   }
  ],
  "metabolism": "Dosage adjustment in hepatic impairment may be necessary as it is primarily hepatically metabolized.",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "In children include hypertension, hyperglycemia, hyperprolactinemia",
   "Significant weight gain"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1193 (Quetiapine monograph)"
 },
 {
  "id": "f-quinidine-inotrope",
  "name": "Quinidine",
  "drugClass": "Class IA antiarrhythmic, antimalarial agent",
  "category": "inotrope",
  "indications": ["Malaria (IV gluconate rows)", "Cardiac arrhythmias (oral sulfate row)"],
  "contraindications": [],
  "dosing": [
 {
  "min": 15,
  "max": 60,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 6 hours",
  "maxDose": "2400 mg/day",
  "notes": "Daily total — NOT a single dose. 15–60 mg/kg/day Oral, Every 6 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child (sulfate) 15-60 mg/kg/day divided Q6 hr, max 2400 mg/day (p.1196).",
  "maxDailyDose_num": 2400,
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, antiarrhythmic oral sulfate divided Q6 hr (HL 'child'; max 2400 mg/day; malaria IV loading is the row below)",
  "minAgeMonths": 12
 },
 {
  "value": 10,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV",
  "notes": "HL malaria (child and adult, IV gluconate): loading 10 mg/kg/dose IV over 1-2 hr, max 600 mg, then maintenance infusion; omit/decrease load if quinine or mefloquine already given (p.1196). This is NOT the antiarrhythmic regimen (oral sulfate, row above). HL notes the IV form is no longer available in the US — contact the CDC Malaria Hotline for alternative therapy; continuous ECG/BP/glucose monitoring.",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child/adult 1 mo and over, MALARIA IV quinidine gluconate loading dose (HL; antiarrhythmic use is the oral sulfate row)",
  "minAgeMonths": 1,
  "maxSingleDose_num": 600,
  "frequency": "Loading dose over 1-2 hours"
 }
,
{"value": 0.02, "unit": "mg/kg/min", "perKg": true, "route": "IV continuous infusion (gluconate)", "frequency": "Continuous IV infusion until oral therapy can be initiated", "doseBasis": "per-dose", "label": "INFUSION \u2014 child/adult 1 mo and over, MALARIA maintenance infusion after loading dose, same gate as loading row (HL; HL states no mg maximum \u2014 no structured cap)", "minAgeMonths": 1, "notes": "HL malaria maintenance (child and adult, IV gluconate): 0.02 mg/kg/min IV continuous infusion until oral therapy can be initiated; if more than 48 hr IV therapy required, reduce dose by 30-50% (p.1196-1197). Loading dose is the row above. IV form no longer available in the US \u2014 CDC Malaria Hotline; continuous ECG/BP/glucose monitoring. HL states no mg maximum for this infusion."}
],
  "formulations": [
   "As gluconate (62% quinidine): Slow-release tabs: 324 mg As sulfate (83% quinidine):",
   "Tabs: 200, 300 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "gastrointestinal symptoms",
   "hypotension",
   "tinnitus",
   "thrombotic thrombocytopenic purpura",
   "rash",
   "heart block",
   "blood dyscrasias"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1196 (Quinidine monograph)"
 },
 {
  "id": "f-raltegravir-syrup",
  "name": "Raltegravir",
  "drugClass": "Isentress HD Antiretroviral agent, integrase inhibitor",
  "category": "syrup",
  "indications": ["HIV infection (combination antiretroviral therapy)"],
  "contraindications": [],
  "dosing": [
   {
 "value": 1.5,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "Oral",
 "frequency": "Once daily",
 "notes": "Under 7 days: 1.5 mg/kg/dose PO once daily or weight-category doses, in combination therapy (Harriet Lane 24e p.1197).",
 "doseBasis": "per-dose",
 "label": "PER DOSE — neonate under 7 days HIV combination therapy, once daily (HL)",
 "maxAgeMonths": 0.233, "maxAgeExclusive": true
}
  ],
  "metabolism": "Raltegravir is ~83% protein bound and primarily metabolized via the uridine diphosphate\u2013 glucuronosyltransferase (UGT)1A1 glucuronidation pathway.",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Nausea, headache, increased alanine transaminase",
   "Other liver enzymes, insomnia",
   "Fatigue"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1197 (Raltegravir monograph)"
 },
 {
  "id": "f-ribavirin-tablet",
  "name": "Ribavirin",
  "drugClass": "Inhalation: Virazole and generics",
  "category": "tablet",
  "indications": ["Hepatitis C combination therapy (rows in this entry)", "RSV infection (inhaled form in monograph)"],
  "contraindications": [
   "PO once daily"
  ],
  "dosing": [
 {
  "value": 15,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Twice daily",
  "notes": "Daily total — NOT a single dose. 15 mg/kg/day Oral, Twice daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child 3 yr and over under 47 kg 15 mg/kg/day divided BID (genotypes 2/3 with sofosbuvir) (p.1200).",
  "doseBasis": "per-day",
  "maxDailyDosePerKg_num": 15, "maxDose": "15 mg/kg/day", "label": "DAILY TOTAL — child 3 yr and over and under 47 kg, divided BID with sofosbuvir (HL; specialist)",
  "minAgeMonths": 36,
  "maxWeightKg": 47,
  "maxWeightExclusive": true
 },
 {
  "value": 12,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "Oral",
  "frequency": "Once daily",
  "notes": "12 mg/kg/dose Oral, Once daily. HL child 12 mg/kg/dose once daily in combination regimens; may reduce to 8 mg/kg/dose (p.1200).",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child 3 yr and over, once daily (HL; specialist)",
  "minAgeMonths": 36
 }
],
  "formulations": [
   "Oral: Generics; previously available as Rebetol Inhalation: Virazole and generics Antiviral agent X 3 Yes Yes No Oral caps: 200 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Weekly) Adult: 600 mg PO once daily (capsules or solution) or 200 mg PO QAM and 400 mg PO QPM (tablets) Hgb <12 g/dL after 4 weeks of reduced dose: Discontinue therapy permanently"
  ],
  "adverseReactions": [
   "worsening respiratory distress",
   "rash",
   "conjunctivitis",
   "mild bronchospasm",
   "hypotension",
   "anemia",
   "cardiac arrest"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1200 (Ribavirin monograph)"
 },
 {
  "id": "f-riboflavin-tablet",
  "name": "Riboflavin",
  "drugClass": "Water-soluble vitamin A/",
  "category": "tablet",
  "indications": [
   "Riboflavin deficiency"
  ],
  "contraindications": [],
  "dosing": [
   {
    "min": 2.5,
    "max": 10,
    "unit": "mg/day",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "Daily total — NOT a single dose. 2.5–10 mg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Daily total — age/indication-banded (see notes)"
   , "calculable": false },
   {
    "min": 200,
    "max": 400,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "200-400 mg PO once daily at 8 yr and over for migraine prophylaxis (limited data). There is no IV riboflavin dose here. Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "fixed",
    "label": "Migraine prophylaxis \u2014 8 yr and over, oral not IV (HL)",
    "minAgeMonths": 96
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1201 (Riboflavin monograph)"
 },
 {
  "id": "f-rifabutin-syrup",
  "name": "Rifabutin",
  "drugClass": "Antituberculous agent",
  "category": "syrup",
  "indications": ["Mycobacterium avium complex (MAC) prophylaxis in HIV", "MAC treatment (combination therapy)"],
  "contraindications": [
   "patients being treated with cabotegravir/rilpivirine due to significant cytochrome P-450 (CYP) 3A enzyme induction (see below for additional drug interactions)"
  ],
  "dosing": [
 {
  "value": 300,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily",
  "notes": "300 mg PO once daily only over 5 yr (younger children weight-based, max 300 mg/day). Interaction check essential. Confirm indication and organ function in the current formulary before prescribing.",
  "doseBasis": "fixed",
  "label": "MAC primary prophylaxis (HIV) — over 5 yr (HL)",
  "minAgeMonths": 60,
  "minAgeExclusive": true
 },
 {
  "value": 5,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Once daily",
  "maxDose": "300 mg/day",
  "notes": "Daily total — NOT a single dose. 5 mg/kg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL infant/child 5 mg/kg/day, max 300 mg/day (p.1202).",
  "maxDailyDose_num": 300,
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant/child 1 mo and over, MAC secondary prophylaxis once daily (HL; max 300 mg/day)",
  "minAgeMonths": 1
 },
 {
  "min": 10,
  "max": 20,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Once daily",
  "notes": "Daily total — NOT a single dose. 10–20 mg/kg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child 10-20 mg/kg/day, max 300 mg/day as part of multidrug regimen (p.1202).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, MAC treatment multidrug regimen once daily (HL 'child'; max 300 mg/day)",
  "minAgeMonths": 12,
  "maxDailyDose_num": 300,
  "maxDose": "300 mg/day"
 }
],
  "formulations": [
   "Caps: 150 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "gastrointestinal (GI) distress",
   "discoloration of skin and body fluids (brown\u2013orange color)",
   "marrow suppression"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1202 (Rifabutin monograph)"
 },
 {
  "id": "f-rifaximin-syrup",
  "name": "Rifaximin",
  "drugClass": "Xifaxan Antibiotic, rifamycin derivative",
  "category": "syrup",
  "indications": [
   "Irritable bowel syndrome with diarrhea"
  ],
  "contraindications": [],
  "dosing": [
 {
  "value": 200,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Three times daily x 7-14 days",
  "notes": "HL small intestinal bacterial overgrowth (SIBO, limited data), child 3 to under 8 yr: 200 mg PO TID x 7-14 days (p.1204).",
  "doseBasis": "fixed",
  "maxSingleDose_num": 200, "maxDailyDose_num": 600, "maxDose": "200 mg/dose", "label": "SIBO — age 3 yr to under 8 yr, 200 mg TID (HL limited data)",
  "minAgeMonths": 36,
  "maxAgeMonths": 96,
  "maxAgeExclusive": true
 },
 {
  "min": 200,
  "max": 550,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Three times daily x 7-14 days",
  "notes": "HL SIBO (limited data), child 8 yr and over and adolescent: 200-550 mg PO TID x 7-14 days (p.1204).",
  "doseBasis": "fixed",
  "label": "SIBO — age 8 yr and over, 200-550 mg TID (HL limited data; 3 to under 8 yr is 200 mg TID)", "maxSingleDose_num": 550, "maxDailyDose_num": 1650, "maxDose": "550 mg/dose",
  "minAgeMonths": 96
 },
 {
  "min": 10,
  "max": 30,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Three times daily",
  "maxDose": "1200 mg/day",
  "notes": "Daily total — NOT a single dose. 10–30 mg/kg/day Oral, Three times daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child 8 yr and over limited data 10-30 mg/kg/day divided TID, max 1200 mg/day (p.1204).",
  "maxDailyDose_num": 1200,
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 8 yr and over/adolescent, IBS with diarrhoea divided TID (HL, limited data; max 1200 mg/day)",
  "minAgeMonths": 96
 }
,
{"value": 100, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Four times daily for up to 5 days", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 3-11 yr, travellers diarrhoea, noninvasive E. coli (HL limited data)", "minAgeMonths": 36, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxSingleDose_num": 100, "maxDailyDose_num": 400, "maxDose": "100 mg/dose", "notes": "HL travellers diarrhoea (noninvasive Escherichia coli), child 3-11 yr (limited data): 100 mg PO QID for up to 5 days (p.1204). Avoid in diarrhoea with fever or blood in stool."},
{"value": 200, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Three times daily x 3 days", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 12 yr and over, travellers diarrhoea, noninvasive E. coli (HL)", "minAgeMonths": 144, "maxSingleDose_num": 200, "maxDailyDose_num": 600, "maxDose": "200 mg/dose", "notes": "HL travellers diarrhoea (noninvasive Escherichia coli), child 12 yr and over/adult: 200 mg PO TID x 3 days (p.1204). Avoid in diarrhoea with fever or blood in stool."},
{"min": 15, "max": 30, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Divided three times daily x 20 days", "doseBasis": "per-day", "label": "DAILY TOTAL \u2014 child 12 mo to under 12 yr, recurrent C. difficile diarrhoea divided TID (HL under-12 figure, limited data; conservative 12 mo gate; max 1200 mg/day; NOT a single dose)", "minAgeMonths": 12, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxDailyDose_num": 1200, "maxDose": "1200 mg/day", "notes": "HL recurrent/subsequent Clostridioides difficile diarrhoea (initiated after a 10-day course of oral vancomycin), child under 12 yr (limited data): 15-30 mg/kg/day PO divided TID x 20 days, max 1200 mg/day (p.1204-1205). Daily total, not a single dose."},
{"value": 400, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Three times daily x 20 days", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 12 yr and over, recurrent C. difficile diarrhoea (HL)", "minAgeMonths": 144, "maxSingleDose_num": 400, "maxDailyDose_num": 1200, "maxDose": "400 mg/dose", "notes": "HL recurrent/subsequent Clostridioides difficile diarrhoea (initiated after a 10-day course of oral vancomycin), child 12 yr and over/adult: 400 mg PO TID x 20 days (p.1205)."}
],
  "formulations": [
   "Tabs: 200, 550 mg; may contain edetate disodium"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Peripheral edema, abdominal pain, nausea, constipation, ascites, dizziness, headache",
   "Fatigue"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1204 (Rifaximin monograph)"
 },
 {
  "id": "f-rimantadine-syrup",
  "name": "Rimantadine",
  "drugClass": "Antiviral agent",
  "category": "syrup",
  "indications": ["Influenza A treatment/prophylaxis"],
  "contraindications": [
   "amantadine hypersensitivity"
  ],
  "dosing": [
 {
  "route": "Oral",
  "frequency": "Divided once daily-BID (daily total)",
  "notes": "Age 1-9 yr: 5 mg/kg/day PO divided once daily-BID, max 150 mg/day (Harriet Lane 24e p.1205). Daily total.",
  "maxDose": "150 mg/day",
  "unit": "mg/kg/day",
  "perKg": true,
  "value": 5,
  "maxDailyDose_num": 150,
  "doseBasis": "per-day",
  "label": "PER DAY — child 1-9 yr influenza, daily total once daily-BID (HL)",
  "minAgeMonths": 12,
  "maxAgeMonths": 120,
  "maxAgeExclusive": true
 },
 {
  "route": "Oral",
  "frequency": "Twice daily",
  "notes": "Age 10 yr and over under 40 kg: 5 mg/kg/day divided BID (2.5 mg/kg/dose), max 150 mg/day (Harriet Lane 24e p.1205).",
  "unit": "mg/kg/dose",
  "perKg": true,
  "value": 2.5,
  "doseBasis": "per-dose",
  "label": "PER DOSE — age 10 yr and over, under 40 kg, BID division of 5 mg/kg/day (HL)",
  "minAgeMonths": 120,
  "maxWeightKg": 40,
  "maxWeightExclusive": true,
  "maxDailyDose_num": 150
 }
],
  "formulations": [
   "Tabs: 100 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "gastrointestinal disturbance",
   "xerostomia",
   "dizziness",
   "headache",
   "urinary retention"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1205 (Rimantadine monograph)"
 },
 {
  "id": "f-risperidone-syrup",
  "name": "Risperidone",
  "drugClass": "and generics",
  "category": "syrup",
  "indications": ["Schizophrenia / bipolar mania", "Irritability in autism (monograph use, specialist titration)"],
  "contraindications": [],
  "dosing": [
   {
    "value": 0.5,
    "unit": "mg/day",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "Daily total — NOT a single dose. 0.5 mg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Daily starting dose — age/indication titration, specialist (see notes)"
   , "calculable": false }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Abdominal pain",
   "Other gastrointestinal disturbances, arthralgia, anxiety, dizziness, headache, insomnia, somnolence (use qhs dosing), extrapyramidal symptoms, cough, fever, pharyngitis, rash, rhinitis, sexual dysfunction, tachycardia",
   "Weight gain"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1206 (Risperidone monograph)"
 },
 {
  "id": "f-rivaroxaban-syrup",
  "name": "Rivaroxaban",
  "drugClass": "Anticoagulant, direct thrombin inhibitor",
  "category": "syrup",
  "indications": [
   "Fontan procedure"
  ],
  "contraindications": [
   "Active pathological bleeding",
   "Severe hypersensitivity to rivaroxaban",
   "Its excipients"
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
  "formulations": [
   "Tabs: Xarelto: 2.5, 10, 15, 20 mg Xarelto Starter Pack: 15 mg (42 tabs) and 20 mg (9 tabs); provides 30 days of therapy Generic: 2.5 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor patient weight regularly (especially those <12 kg) and review dosage level regularly to maintain a therapeutic dose"
  ],
  "adverseReactions": [
   "Gastroenteritis (13% in children), vomiting (11%\u201314% in children), cough (16% in children), heavy menstrual bleeding (27% in adolescents)",
   "Hemorrhage (5%\u201336% in children",
   "Adults)"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1208 (Rivaroxaban monograph)"
 },
 {
  "id": "f-rizatriptan-benzoate-tablet",
  "name": "Rizatriptan Benzoate",
  "drugClass": "Antimigraine agent, selective serotonin agonist",
  "category": "tablet",
  "indications": [
   "Dosage adjustment if receiving propranolol"
  ],
  "contraindications": [
   "Hemiplegic or basilar migraine, coronary artery vasospasm, uncontrolled hypertension, ischemic bowel or coronary artery disease, peripheral vascular disease, history of stroke or transient ischemic attack",
   "Current or recent use (within 2 weeks) of a monoamine oxidase inhibitor"
  ],
  "dosing": [
                {
                    "route": "Oral",
                    "unit": "mg",
                    "perKg": false,
                    "doseBasis": "fixed",
                    "minAgeMonths": 72,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true,
                    "frequency": "Single dose x 1 only (safety of more than 1 dose in 24 hr not established)",
                    "value": 5,
                    "label": "Migraine single dose — age 6-17 yr and under 40 kg (HL; with propranolol: do not use)",
                    "notes": "HL child 6-17 yr under 40 kg: 5 mg PO x 1 for acute migraine; safety/efficacy of more than 1 dose within 24 hr not established. With propranolol: DO NOT USE under 40 kg (Harriet Lane 24e p.1210).",
                    "maxWeightKg": 40,
                    "maxWeightExclusive": true,
                    "maxSingleDose_num": 5,
                    "maxDailyDose_num": 5,
                    "maxDose": "5 mg/day"
                },
                {
                    "route": "Oral",
                    "unit": "mg",
                    "perKg": false,
                    "doseBasis": "fixed",
                    "minAgeMonths": 72,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true,
                    "frequency": "Single dose x 1 only (safety of more than 1 dose in 24 hr not established)",
                    "value": 10,
                    "label": "Migraine single dose — age 6-17 yr and 40 kg and over (HL; with propranolol: max 5 mg)",
                    "notes": "HL child 6-17 yr 40 kg and over: 10 mg PO x 1 for acute migraine; safety/efficacy of more than 1 dose within 24 hr not established. With propranolol: 5 mg PO x 1 maximum in 24 hr at 40 kg and over (Harriet Lane 24e p.1210).",
                    "minWeightKg": 40,
                    "maxSingleDose_num": 10,
                    "maxDailyDose_num": 10,
                    "maxDose": "10 mg/day"
                }
            ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Nausea, asthenia, dizziness, somnolence",
   "Fatigue"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1210 (Rizatriptan Benzoate monograph)"
 },
 {
  "id": "f-rufinamide-syrup",
  "name": "Rufinamide",
  "drugClass": "Anticonvulsant, triazole derivative",
  "category": "syrup",
  "indications": ["Lennox-Gastaut syndrome seizures (adjunctive)"],
  "contraindications": [
   "Familial short qt syndrome"
  ],
  "dosing": [
 {
  "value": 10,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Twice daily (increase every other day)",
  "notes": "Daily total — NOT a single dose. 10 mg/kg/day Oral, Every other day. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child 1 to under 17 yr start 10 mg/kg/day divided BID, increase by about 10 mg/kg/day every other day to maximum targeted 45 mg/kg/day, not to exceed 3200 mg/day (both structured here) (Harriet Lane 24e p.1211).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 1 to under 17 yr, starting dose divided BID (HL; max target 45 mg/kg/day, 3200 mg/day; increase every other day)",
  "maxDailyDosePerKg_num": 45, "maxDailyDose_num": 3200, "maxDose": "3200 mg/day",
  "minAgeMonths": 12,
  "maxAgeMonths": 204,
  "maxAgeExclusive": true
 },
 {
  "min": 400,
  "max": 800,
  "unit": "mg/day",
  "perKg": false,
  "route": "Oral",
  "frequency": "Every other day",
  "notes": "Daily total — NOT a single dose. 400–800 mg/day Oral, Every other day. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
  "doseBasis": "non-calculable",
  "label": "Daily total — NOT a single dose — population band not encoded, see notes",
  "calculable": false
 }
],
  "formulations": [
   "Tabs: 200, 400 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Fatigue, blurred vision, diplopia, ataxia, dizziness, headache, somnolence, nausea, vomiting",
   "Shortening of cardiac q\u2013t interval"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1211 (Rufinamide monograph)"
 },
 {
  "id": "f-salmeterol-nebulizer",
  "name": "Salmeterol",
  "drugClass": "\u03b2 2 -adrenergic agonist (long acting)",
  "category": "nebulizer",
  "indications": ["Persistent asthma maintenance (with inhaled corticosteroid; never monotherapy)"],
  "contraindications": [
   "milk allergies",
   "contains milk proteins"
  ],
  "dosing": [
   {
    "value": 50,
    "unit": "mcg",
    "perKg": false,
    "route": "Inhaled",
    "frequency": "Every 12 hours",
    "notes": "HL persistent asthma 4 yr and over: 1 inhalation (50 mcg) Q12 hr, max 1 inhalation Q12 hr; for asthma control use with an inhaled corticosteroid, never as monotherapy or for acute symptoms (p.1212).",
    "doseBasis": "fixed"
   , "label": "Inhaled — age 4 yr and over, persistent asthma with inhaled corticosteroid, never monotherapy/acute (HL)", "minAgeMonths": 48 }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1212 (Salmeterol monograph)"
 },
 {
  "id": "f-scopolamine-hydrobromide-tablet",
  "name": "Scopolamine Hydrobromide",
  "drugClass": "Anticholinergic agent",
  "category": "topical",
  "indications": ["Motion sickness / nausea", "Sialorrhoea (monograph use)"],
  "contraindications": [
   "closed-angle glaucoma and hypersensitivity to belladonna alkaloids"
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
   "dry mouth",
   "drowsiness",
   "urinary retention",
   "blurred vision"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1213 (Scopolamine Hydrobromide monograph)"
 },
 {
  "id": "f-selenium-sulfide-tablet",
  "name": "Selenium Sulfide",
  "drugClass": "Topical antiseborrheic agent",
  "category": "topical",
  "indications": ["Seborrhoeic dermatitis / dandruff (shampoo)", "Tinea versicolor (monograph use)"],
  "contraindications": [],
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
   "local irritation",
   "hair loss",
   "hair discoloration"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1214 (Selenium Sulfide monograph)"
 },
  {
  "id": "f-senna-sennosides-syrup",
  "name": "Senna/sennosides",
  "drugClass": "Laxative, and many others Laxative, stimulant",
  "category": "syrup",
  "indications": [
   "Dosing based on mg senna",
   "BID Dosing based on mg sennosides"
  ],
  "contraindications": [
   "Dosing based on mg senna"
  ],
  "dosing": [
   {
    "min": 10,
    "max": 20,
    "unit": "mg senna/kg/dose",
    "perKg": true,
    "route": "Oral",
    "frequency": "Once daily at bedtime",
    "doseBasis": "per-dose",
    "label": "Constipation — mg of SENNA (not sennosides), age 1 mo to under 2 yr",
    "maxSingleDose_num": 218,
    "maxDose": "218 mg/dose",
    "notes": "10-20 mg/kg/dose PO at bedtime expressed as mg of senna extract (about 21x the sennosides figure — do not interchange), age 1 mo to under 2 yr, capped at the age maximum 218 mg/day. Not for infants under 1 mo.",
    "minAgeMonths": 1,
    "maxAgeMonths": 24,
    "maxAgeExclusive": true
   },
   {
    "min": 10,
    "max": 20,
    "unit": "mg senna/kg/dose",
    "perKg": true,
    "route": "Oral",
    "frequency": "Once daily at bedtime",
    "doseBasis": "per-dose",
    "label": "Constipation — mg of SENNA (not sennosides), age 2 to under 5 yr",
    "maxSingleDose_num": 436,
    "maxDose": "436 mg/dose",
    "notes": "10-20 mg/kg/dose PO at bedtime expressed as mg of senna extract (about 21x the sennosides figure — do not interchange), age 2 to under 5 yr, capped at the age maximum 436 mg/day. Not for infants under 1 mo.",
    "minAgeMonths": 24,
    "maxAgeMonths": 60,
    "maxAgeExclusive": true
   },
   {
    "min": 10,
    "max": 20,
    "unit": "mg senna/kg/dose",
    "perKg": true,
    "route": "Oral",
    "frequency": "Once daily at bedtime",
    "doseBasis": "per-dose",
    "label": "Constipation — mg of SENNA (not sennosides), age 5-15 yr",
    "maxSingleDose_num": 872,
    "maxDose": "872 mg/dose",
    "notes": "10-20 mg/kg/dose PO at bedtime expressed as mg of senna extract (about 21x the sennosides figure — do not interchange), age 5-15 yr, capped at the age maximum 872 mg/day. Not for infants under 1 mo.",
    "minAgeMonths": 60,
    "maxAgeMonths": 192, "maxAgeExclusive": true
   },
   {
    "min": 55,
    "max": 109,
    "unit": "mg senna",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily at bedtime",
    "doseBasis": "fixed",
    "label": "Constipation — mg of SENNA, age 1 mo to under 12 mo (HL)", "maxSingleDose_num": 109,
    "minAgeMonths": 1,
    "maxAgeMonths": 12, "maxAgeExclusive": true,
    "maxDailyDose_num": 218, "maxDose": "218 mg/day",
    "notes": "55-109 mg senna extract PO at bedtime at 1 mo to under 12 mo (HL 1 mo-1 yr band; no HL age band at 12-23 mo — weight-based row above), maximum 218 mg/day. Older bands: 2-5 yr 109-218 mg (max 436 mg/day); 5-15 yr 218-436 mg (max 872 mg/day). Mg of senna, not sennosides."
   },
   {
    "min": 2.2,
    "max": 4.4,
    "unit": "mg sennosides",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily at bedtime",
    "doseBasis": "fixed",
    "label": "Constipation — mg of SENNOSIDES syrup, age 1 mo to under 12 mo",
    "minAgeMonths": 1,
    "maxAgeMonths": 12, "maxAgeExclusive": true,
    "maxDailyDose_num": 8.8, "maxDose": "8.8 mg/day",
    "notes": "2.2-4.4 mg sennosides PO at bedtime at 1 mo to under 12 mo (HL 1 mo-1 yr band; HL has NO sennosides age band at 12-23 mo — next band is 2-5 yr below), maximum 8.8 mg/day structured. Mg of sennosides, not senna extract (Harriet Lane 24e p.1215)."
   },
            {
                "min": 4.4, "max": 6.6, "unit": "mg sennosides", "perKg": false, "route": "Oral",
                "frequency": "Once daily at bedtime", "doseBasis": "fixed",
                "label": "Constipation — mg of SENNOSIDES syrup, age 2-5 yr",
                "minAgeMonths": 24, "maxAgeMonths": 72, "maxAgeExclusive": true,
                "maxDailyDose_num": 13.2, "maxDose": "13.2 mg/day",
                "notes": "HL p.1215: sennosides syrup 4.4-6.6 mg PO at bedtime at 2-5 yr, maximum 6.6 mg BID (13.2 mg/day). Mg of sennosides, not senna extract (Harriet Lane 24e p.1215)."
            },
            {
                "min": 8.8, "max": 13.2, "unit": "mg sennosides", "perKg": false, "route": "Oral",
                "frequency": "Once daily at bedtime", "doseBasis": "fixed",
                "label": "Constipation — mg of SENNOSIDES syrup, age 6-12 yr",
                "minAgeMonths": 72, "maxAgeMonths": 156, "maxAgeExclusive": true,
                "maxDailyDose_num": 26.4, "maxDose": "26.4 mg/day",
                "notes": "HL p.1215: sennosides syrup 8.8-13.2 mg PO at bedtime at 6-12 yr, maximum 13.2 mg BID (26.4 mg/day). Mg of sennosides, not senna extract (Harriet Lane 24e p.1215)."
            }

  ],
  "formulations": [
   "Based on mg of senna (all products are OTC): Oral syrup: 176 mg/5 mL, 218 mg/5 mL (60 mL, 240 mL); may contain parabens and propylene glycol",
   "Syrup: 436–654 mg PO QHS to max. dose: 654 mg (15 mL) BID",
   "Tabs: 374 mg PO QHS to max. dose: 748 mg BID Dosing based on mg sennosides: Child ≤ 12 yr:",
   "Syrup: 17.6–26.4 mg (10–15 mL) PO"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "nausea",
   "vomiting",
   "diarrhea",
   "abdominal cramps"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1215 (Senna/sennosides monograph)"
 },
 {
  "id": "f-silver-sulfadiazine-syrup",
  "name": "Silver Sulfadiazine",
  "drugClass": "Topical antibiotic",
  "category": "topical",
  "indications": [
   "Burns"
  ],
  "contraindications": [
   "premature infants and infants up to 2 mo of age due to concerns of kernicterus",
   "also contraindicated in pregnancy (approaching term)"
  ],
  "dosing": [
   {
    "unit": "application",
    "perKg": false,
    "calculable": false,
    "doseBasis": "non-calculable",
    "route": "Topical",
    "label": "Cream \u2014 apply to burn wound per protocol",
    "notes": "Silver sulfadiazine 1% cream is topical only: apply to the cleaned burn wound per protocol, usually once to twice daily. Not an oral dose. Confirm indication, age/weight band and organ function in the current formulary before prescribing."
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Pruritus, rash, bone marrow suppression, hemolytic anemia, hepatitis, interstitial nephritis",
   "Life-threatening cutaneous reactions (e"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1218 (Silver Sulfadiazine monograph)"
 },
 {
  "id": "f-simethicone-syrup",
  "name": "Simethicone",
  "drugClass": "Antiflatulent",
  "category": "syrup",
  "indications": ["Flatulence / gas discomfort"],
  "contraindications": [],
  "dosing": [
 {
  "value": 40,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "After meals and at bedtime as needed (QPC and QHS PRN)",
  "notes": "HL simethicone 2-12 yr: 40 mg PO QPC and QHS PRN, max 480 mg/day; over 12 yr 40-125 mg, max 500 mg/day (next row) (Harriet Lane 24e p.1218).",
  "doseBasis": "fixed",
  "label": "Age 2-12 yr, QPC and QHS PRN (HL; max 480 mg/day)",
  "minAgeMonths": 24, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDose_num": 480, "maxDose": "480 mg/day"
 },
 {
  "route": "Oral",
  "frequency": "After meals and at bedtime as needed (QPC and QHS PRN)",
  "notes": "HL simethicone over 12 yr and adult: 40-125 mg PO QPC and QHS PRN, max 500 mg/day (Harriet Lane 24e p.1218).",
  "unit": "mg",
  "perKg": false,
  "min": 40, "max": 125,
  "doseBasis": "fixed",
  "label": "Adolescent/adult over 12 yr, QPC and QHS PRN (HL; max 500 mg/day)",
  "minAgeMonths": 156, "maxDailyDose_num": 500, "maxDose": "500 mg/day"
 },
 {
  "value": 20,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "After meals and at bedtime as needed (QPC and QHS PRN)",
  "notes": "HL simethicone infant/child under 2 yr: 20 mg PO QPC and QHS PRN, max 240 mg/day (Harriet Lane 24e p.1218).",
  "doseBasis": "fixed",
  "label": "Infant/child 1 mo to under 2 yr, QPC and QHS PRN (HL; max 240 mg/day)", "maxDailyDose_num": 240, "maxDose": "240 mg/day",
  "minAgeMonths": 1,
  "maxAgeMonths": 24,
  "maxAgeExclusive": true
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1218 (Simethicone monograph)"
 },
 {
  "id": "f-sirolimus-syrup",
  "name": "Sirolimus",
  "drugClass": "Immunosuppressant agent",
  "category": "syrup",
  "indications": ["Transplant rejection prophylaxis (immunosuppression)", "Tuberous-sclerosis facial angiofibroma (topical gel row)"],
  "contraindications": [],
  "dosing": [
   {
    "value": 5,
    "unit": "mg/m\u00b2/dose",
    "perKg": false,
    "calculable": false,
    "route": "Oral (systemic) / Topical (gel \u2014 separate product)",
    "frequency": "Once (loading)",
    "label": "Child/adolescent systemic sirolimus loading — BSA-based (HL)",
    "notes": "Systemic sirolimus loading \u2014 BSA-based. Non-calculable in this app \u2014 use the stated band/table or specialist guidance; do not treat as a fixed dose for every child. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "bsa"
   },
   {
    "unit": "application",
    "perKg": false,
    "calculable": false,
    "route": "Oral (systemic) / Topical (gel \u2014 separate product)",
    "frequency": "Twice daily",
    "label": "Sirolimus gel (Hyftor) — topical only, age 6 yr and over (HL)",
    "notes": "Sirolimus gel (Hyftor) \u2014 topical only. Non-calculable in this app \u2014 use the stated band/table or specialist guidance; do not treat as a fixed dose for every child. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable"
   }
  ],
  "formulations": [
   "Tabs: 0.5, 1, 2 mg"
  ],
  "metabolism": "",
  "excretion": "Patients with the greatest amount of urinary protein excretion prior to sirolimus conversion were those whose protein excretion increased the most after conversion.",
  "monitoring": [],
  "adverseReactions": [
   "Have been reported when converting from a calcineurin inhibitor\u2013based regimen to maintenance sirolimus: stable liver transplant: increased mortality"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1219 (Sirolimus monograph)"
 },
 {
  "id": "f-sodium-chloride-inhaled-preparations-syrup",
  "name": "Sodium Chloride\u2014inhaled Preparations",
  "drugClass": "Electrolyte, inhalation",
  "category": "syrup",
  "indications": ["Airway clearance — nebulized saline (protocol-based)", "Nasal congestion (nasal saline forms)"],
  "contraindications": [],
  "dosing": [
   {
    "unit": "application",
    "perKg": false,
    "route": "Nebulized",
    "notes": "application Topical. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Nebulized saline \u2014 per protocol"
   , "calculable": false }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "bronchospasm",
   "cough",
   "pharyngitis",
   "hemoptysis",
   "acute bronchospasmlocal irritation"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1221 (Sodium Chloride\u2014inhaled Preparations monograph)"
 },
 {
  "id": "f-sodium-phosphate-ivInfusion",
  "name": "Sodium Phosphate",
  "drugClass": "Laxative, enema",
  "category": "ivInfusion",
  "indications": ["Constipation (phosphate enema)", "Bowel preparation (monograph use)"],
  "contraindications": [
   "Patients with severe renal failure, megacolon, bowel obstruction",
   "Congestive heart failure (chf)"
  ],
  "dosing": [
   {
    "unit": "mL",
    "perKg": false,
    "calculable": false,
    "route": "Rectal (enema)",
    "frequency": "Once",
    "label": "Phosphate enema \u2014 age-banded volume",
    "notes": "Phosphate enema \u2014 age-banded volume. Non-calculable in this app \u2014 use the stated band/table or specialist guidance; do not treat as a fixed dose for every child. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable"
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "hyperphosphatemia",
   "hypernatremia",
   "hypocalcemia",
   "hypotension",
   "dehydration",
   "acidosis"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1223 (Sodium Phosphate monograph)"
 },
 {
  "id": "f-sodium-polystyrene-sulfonate-syrup",
  "name": "Sodium Polystyrene Sulfonate",
  "drugClass": "Potassium-removing resin",
  "category": "syrup",
  "indications": ["Hyperkalaemia (potassium-removing resin)"],
  "contraindications": [
   "obstructive bowel disease, in neonates with reduced gut motility, and for oral administration in neonates"
  ],
  "dosing": [
{"route": "Oral", "frequency": "Every 6 hours", "unit": "g/kg/dose", "perKg": true, "value": 1, "doseBasis": "per-dose", "label": "PER DOSE — infant/child 1 mo and over, hyperkalaemia oral resin (HL infant and child; oral use contraindicated in neonates)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 15, "maxDose": "15 g/dose", "adultMaxDose_num": 15, "notes": "HL infant/child PO: 1 g/kg/dose (max 15 g/dose) Q6 hr (Harriet Lane 24e p.1223). Oral route is more effective than rectal; oral use contraindicated in neonates."},
{"route": "Rectal", "frequency": "Every 2-6 hours", "unit": "g/kg/dose", "perKg": true, "value": 1, "doseBasis": "per-dose", "label": "PER DOSE — infant/child 1 mo and over, hyperkalaemia rectal resin (HL infant and child; cap 50 g/dose is top of HL 30-50 g/dose range; neonatal use generally not recommended)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 50, "maxDose": "50 g/dose", "notes": "HL infant/child PR: 1 g/kg/dose Q2-6 hr, max 30-50 g/dose (Harriet Lane 24e p.1223). Retain enema 30-60 min. Neonatal use generally not recommended."}
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "hypokalemia",
   "hypernatremia",
   "hypomagnesemia",
   "hypocalcemia"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1223 (Sodium Polystyrene Sulfonate monograph)"
 },
 {
  "id": "f-streptomycin-sulfate-ivInfusion",
  "name": "Streptomycin Sulfate",
  "drugClass": "Antibiotic, aminoglycoside, antituberculous agent",
  "category": "ivInfusion",
  "indications": ["Multidrug-resistant tuberculosis (combination therapy)"],
  "contraindications": [],
  "dosing": [
 {
  "min": 20,
  "max": 40,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Once daily",
  "notes": "Daily total — NOT a single dose. 20–40 mg/kg/day IV, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL under 15 yr or 40 kg and under daily 20-40 mg/kg/day IM/IV, max 1 g/day (p.1225).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant/child/adolescent 1 mo to under 15 yr, TB daily once daily (HL under 15 yr or 40 kg and under; older 40-kg-and-under use not age-encoded here; max 1 g/day)",
  "minAgeMonths": 1,
  "maxAgeMonths": 180,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 1000,
  "maxDose": "1000 mg/day"
 },
 {
  "min": 15,
  "max": 20,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV",
  "frequency": "Once daily",
  "notes": "Daily total — NOT a single dose. 15–20 mg/kg/day IV, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL 15 yr and over or over 40 kg daily 15-20 mg/kg/day, max 1 g/day (p.1225).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — adolescent 15 yr and over, TB daily once daily (HL 15 yr and over or over 40 kg; younger over-40-kg use is specialist, not age-encoded; max 1 g/day)",
  "minAgeMonths": 180,
  "maxDailyDose_num": 1000,
  "maxDose": "1000 mg/day"
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor levels"
  ],
  "adverseReactions": [
   "central nervous system (CNS) depression",
   "other neurologic problems",
   "myocarditis",
   "serum sickness",
   "nephrotoxicity",
   "ototoxicity"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1225 (Streptomycin Sulfate monograph)"
 },
 {
  "id": "f-succimer-tablet",
  "name": "Succimer",
  "drugClass": "Chelating agent",
  "category": "tablet",
  "indications": ["Lead poisoning chelation"],
  "contraindications": [],
  "dosing": [
   {
    "value": 100,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Every 8 hours",
    "notes": "100 mg Oral, Every 8 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "Lead chelation — weight-based (10 mg/kg/dose); 100 mg is a capsule strength, not the dose", "calculable": false }
  ],
  "formulations": [
   "Injection: Anectine, Quelicin, and g"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "False-positive urinary ketone readings with nitroprusside reagent tests such as ketostix",
   "Can falsely lower measured serum uric acid",
   "Creatine phosphokinase (cpk)"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1226 (Succimer monograph)"
 },
 {
  "id": "f-sucralfate-syrup",
  "name": "Sucralfate",
  "drugClass": "Oral antiulcer agent",
  "category": "syrup",
  "indications": ["Peptic ulcer treatment / mucosal protection"],
  "contraindications": [],
  "dosing": [
 {
  "min": 40,
  "max": 80,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 6 hours",
  "notes": "Daily total — NOT a single dose. 40–80 mg/kg/day Oral, Every 6 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child ulcer limited data 40-80 mg/kg/day divided Q6 hr (p.1228).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, ulcer divided Q6 hr (HL 'child', limited data; max 1000 mg/dose)",
  "minAgeMonths": 12,
  "maxSingleDose_num": 1000,
  "maxDose": "1000 mg/dose"
 }
],
  "formulations": [
   "Tabs: 1 g"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Vertigo, constipation",
   "Dry mouth"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1228 (Sucralfate monograph)"
 },
 {
  "id": "f-sulfacetamide-sodium-ophthalmic-syrup",
  "name": "Sulfacetamide Sodium Ophthalmic",
  "drugClass": "Ophthalmic antibiotic, sulfonamide derivative",
  "category": "topical",
  "indications": ["Bacterial conjunctivitis (ophthalmic)"],
  "contraindications": [],
  "dosing": [
   {
    "unit": "application",
    "perKg": false,
    "route": "Ophthalmic",
    "notes": "application Topical. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Eye drops/ointment \u2014 per product directions"
   , "calculable": false }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "local irritation",
   "stinging",
   "burning",
   "conjunctival hyperemia",
   "excessive tear production",
   "eye pain"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1229 (Sulfacetamide Sodium Ophthalmic monograph)"
 },
 {
  "id": "f-sulfadiazine-syrup",
  "name": "Sulfadiazine",
  "drugClass": "Antibiotic, sulfonamide derivative",
  "category": "syrup",
  "indications": ["Congenital toxoplasmosis (combination course)", "Bacterial infections (susceptible organisms)"],
  "contraindications": [
   "porphyria and hypersensitivity to sulfonamides"
  ],
  "dosing": [
 {
  "route": "Oral",
  "frequency": "Single loading dose",
  "notes": "Loading 75 mg/kg/dose PO once, then 150 mg/kg/day divided Q4-6 hr, max 6000 mg/day (Harriet Lane 24e p.1230). Adult loading is 2-4 g x1; 4 g ceiling applied (p.1230).",
  "unit": "mg/kg/dose",
  "perKg": true,
  "value": 75,
  "doseBasis": "per-dose",
  "maxDailyDose_num": 6000,
  "label": "PER DOSE — infant 2 mo and over / child / adolescent loading dose, single dose only (HL; adult ceiling 4 g)",
  "minAgeMonths": 2,
  "maxSingleDose_num": 4000,
  "maxDose": "4000 mg/dose"
 },
 {
  "route": "Oral",
  "frequency": "Twice daily",
  "notes": "HL infant 100 mg/kg/day PO divided BID for a 12-month course in combination therapy (Harriet Lane 24e p.1230) — 12 mo is treatment duration from course start, not an age cap; gate allows a course starting in infancy to continue. Specialist use.",
  "unit": "mg/kg/dose",
  "perKg": true,
  "value": 50,
  "doseBasis": "per-dose",
  "label": "PER DOSE — neonate/infant/child congenital toxoplasmosis course, start in infancy, course to under 24 mo (half of 100 mg/kg/day divided BID)",
  "maxAgeMonths": 24, "maxAgeExclusive": true
 },
 {
  "route": "Oral",
  "frequency": "Every 6 hours",
  "notes": "Per dose from 100-200 mg/kg/day divided Q6 hr for at least 4-6 wk, max 6000 mg/day (Harriet Lane 24e p.1230).",
  "maxDose": "6000 mg/day",
  "unit": "mg/kg/dose",
  "perKg": true,
  "min": 25,
  "max": 50,
  "maxDailyDose_num": 6000,
  "doseBasis": "per-dose",
  "label": "PER DOSE — infant 2 mo and over / child (quarter of 100-200 mg/kg/day divided Q6 hr)",
  "minAgeMonths": 2
 }
],
  "formulations": [
   "Tabs: 500 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "fever",
   "rash",
   "hepatitis",
   "systemic lupus erythematosus (SLE)\u2013like syndrome",
   "vasculitis",
   "bone marrow suppression",
   "hemolysis in patients with glucose-6-phosphate dehydrogenase (G6PD) deficiency",
   "Stevens-Johnson syndrome"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1230 (Sulfadiazine monograph)"
 },
 {
  "id": "f-sulfamethoxazole-and-trimethoprim-syrup",
  "name": "Sulfamethoxazole and Trimethoprim",
  "drugClass": "Antibiotic, sulfonamide derivative",
  "category": "syrup",
  "indications": ["Minor/moderate bacterial infections", "Severe bacterial infections", "Pneumocystis pneumonia treatment", "Urinary-tract infection prophylaxis"],
  "contraindications": [
   "patients with sulfonamide or trimethoprim hypersensitivity, in those with megaloblastic anemia due to folate deficiency, and in those who are taking dofetilide"
  ],
  "dosing": [
{"route": "Oral/IV", "frequency": "Twice daily", "unit": "mg/kg/day", "perKg": true, "min": 8, "max": 12, "doseBasis": "per-day", "label": "DAILY TOTAL — child 2 mo and over, minor/moderate infection divided BID (TMP component; HL; max 160 mg/dose; NOT a single dose)", "minAgeMonths": 2, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 160, "notes": "HL child minor/moderate infections: 8-12 mg/kg/24 hr (TMP component) PO/IV divided BID, max 160 mg/dose (Harriet Lane 24e p.1230). Not recommended under 2 mo except PCP prophylaxis. Daily total, not a single dose."},
{"route": "Oral/IV", "frequency": "Every 6-8 hours", "unit": "mg/kg/day", "perKg": true, "value": 20, "doseBasis": "per-day", "label": "DAILY TOTAL — child/adolescent 2 mo and over, severe infection divided Q6-8 hr (TMP component; HL; NOT a single dose) — HL states no mg maximum — no structured cap", "minAgeMonths": 2, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL severe infections, child and adult: 20 mg/kg/24 hr (TMP component) PO/IV divided Q6-8 hr (Harriet Lane 24e p.1230). Daily total, not a single dose."},
{"route": "Oral/IV", "frequency": "Every 6-8 hours x 21 days", "unit": "mg/kg/day", "perKg": true, "min": 15, "max": 20, "doseBasis": "per-day", "label": "DAILY TOTAL — PCP treatment, 2 mo and over, divided Q6-8 hr (TMP component; HL; NOT a single dose) — HL states no mg maximum — no structured cap", "minAgeMonths": 2, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL PCP treatment 2 mo and over: 15-20 mg/kg/24 hr (TMP component) PO/IV divided Q6-8 hr x 21 days (Harriet Lane 24e p.1230). Daily total, not a single dose."},
{"route": "Oral", "frequency": "Once daily", "unit": "mg/kg/day", "perKg": true, "min": 2, "max": 4, "doseBasis": "per-day", "label": "DAILY TOTAL — child 2 mo and over, UTI prophylaxis once daily (TMP component; HL; NOT a single dose) — HL states no mg maximum — no structured cap", "minAgeMonths": 2, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL child UTI prophylaxis: 2-4 mg/kg/24 hr (TMP component) PO once daily (Harriet Lane 24e p.1230). PCP prophylaxis is a BSA regimen (150 mg/m2/24 hr divided BID 3 consecutive days/week, 320 mg daily ceiling) - not this row."}
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "kernicterus in newborns; may cause blood dyscrasias",
   "crystalluria",
   "glossitis",
   "renal or hepatic injury",
   "gastrointestinal irritation",
   "rash",
   "Stevens-Johnson syndrome"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1230 (Sulfamethoxazole and Trimethoprim monograph)"
 },
 {
  "id": "f-sulfasalazine-syrup",
  "name": "Sulfasalazine",
  "drugClass": "Anti-inflammatory agent B/",
  "category": "syrup",
  "indications": [
   "Inflammatory bowel disease",
   "Juvenile idiopathic arthritis"
  ],
  "contraindications": [
   "sulfa or salicylate hypersensitivity, porphyria, and gastrointestinal (GI) or genitourinary (GU) obstruction"
  ],
  "dosing": [
 {
  "min": 40,
  "max": 50,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 6 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 6 yr and over, IBD initial MILD divided Q6 hr (HL; max initial 4 g/day)",
  "minAgeMonths": 72,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 4000,
  "maxDose": "4 g/day",
  "notes": "Daily total - NOT a single dose. HL IBD child 6 yr and over initial mild 40-50 mg/kg/day PO divided Q6 hr; moderate/severe 50-75 divided Q4-6 hr; max initial 4 g/day (p.1232)."
 },
 {
  "min": 50,
  "max": 75,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 4-6 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 6 yr and over, IBD initial MODERATE/SEVERE divided Q4-6 hr (HL; max initial 4 g/day)",
  "minAgeMonths": 72,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 4000,
  "maxDose": "4 g/day",
  "notes": "Daily total - NOT a single dose. HL IBD child 6 yr and over initial moderate/severe 50-75 mg/kg/day PO divided Q4-6 hr; mild 40-50 divided Q6 hr; max initial 4 g/day (p.1232)."
 },
 {
  "min": 30,
  "max": 70,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 4-8 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 6 yr and over, IBD maintenance divided Q4-8 hr (HL; max 4 g/day)",
  "minAgeMonths": 72,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 4000,
  "maxDose": "4 g/day",
  "notes": "Daily total - NOT a single dose. HL IBD maintenance child 6 yr and over 30-70 mg/kg/day PO divided Q4-8 hr, max 4 g/day (p.1232)."
 },
 {
  "min": 30,
  "max": 50,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Twice daily",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 6-16 yr, JIA maintenance divided BID (HL; max 2 g/day)",
  "minAgeMonths": 72,
  "maxAgeMonths": 204,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 2000,
  "maxDose": "2000 mg/day",
  "notes": "Daily total - NOT a single dose. HL JIA 6-16 yr: start 10 mg/kg/day divided BID, increase by 10 mg/kg/day every 7 days; usual maintenance 30-50 mg/kg/day divided BID, max 2 g/day (p.1232)."
 }
],
  "formulations": [
   "Tabs (Azulfidine and generics): 500 mg Delayed-release tabs (Azulfidine EN-tabs and generics): 500 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "orange\u2013 yellow discoloration of urineskin",
   "photosensitivity",
   "hypersensitivity (which may result in hepatitis and nephritis)",
   "blood dyscrasias",
   "central nervous system (CNS) changes",
   "nausea",
   "vomiting",
   "anorexia"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1232 (Sulfasalazine monograph)"
 },
 {
  "id": "f-sumatriptan-succinate-syrup",
  "name": "Sumatriptan Succinate",
  "drugClass": "generics Antimigraine agent, selective serotonin agonist",
  "category": "syrup",
  "indications": [
   "Treximet and generics"
  ],
  "contraindications": [],
  "dosing": [
   {
    "min": 25,
    "max": 100,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Every 2 hours",
    "notes": "25–100 mg Oral, Every 2 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "Oral — paediatric dosing weight/age-specific, specialist (see notes)", "calculable": false },
   {
    "value": 6,
    "unit": "mg",
    "perKg": false,
    "route": "Subcutaneous",
    "frequency": "Daily",
    "notes": "6 mg Subcutaneous, Daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "Subcutaneous — adult dose; paediatric use specialist/off-label (see notes)", "calculable": false },
   {"value": 85, "unit": "mg", "perKg": false, "route": "Oral", "frequency": "Single tablet x1 after headache onset; max 1 tablet per 24 hr (age 12-17 yr)", "doseBasis": "fixed", "label": "Sumatriptan/naproxen tablet (85 mg/500 mg) — age 12-17 yr, single dose (HL)", "notes": "HL Treximet child 12-17 yr: 1 tablet (85 mg sumatriptan + 500 mg naproxen sodium) PO x1 after headache onset, max 1 tab/24 hr (p.1233). Adult repeat rule (second dose after 2 hr, max 2 tabs/24 hr) does NOT apply at 12-17 yr. Safety of treating more than 2 headaches in 30 days not established.", "minAgeMonths": 144, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 85, "maxDailyDose_num": 85}
  ],
  "formulations": [
   "Injection, for subcutaneous use: Zembrace SymTouch : 3 mg/0.5 mL (0.5 mL) Imitrex STAT dose, and generics: 4 mg/0.5 mL (0.5 mL), 6 mg/0.5 mL (0.5 mL)",
   "Tabs: 25, 50, 100 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "coronary vasospasm if administered intravenously"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1233 (Sumatriptan Succinate monograph)"
 },
 {
  "id": "f-tacrolimus-syrup",
  "name": "Tacrolimus",
  "drugClass": "Immunosuppressant",
  "category": "syrup",
  "indications": ["Transplant rejection prophylaxis (immunosuppression)", "Atopic dermatitis (topical form in monograph)"],
  "contraindications": [
   "Patients allergic to polyoxyl 60 hydrogenated castor oil (cremophor)"
  ],
  "dosing": [
 {
  "min": 0.03,
  "max": 0.05,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV",
  "notes": "Daily total — NOT a single dose. 0.03–0.05 mg/kg/day IV. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL initial IV 0.03-0.05 mg/kg/day by continuous infusion, titrate to levels (p.1236).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant/child/adolescent 1 mo and over, IV continuous infusion initial, LIVER transplantation (HL; renal 0.06 and cardiac 0.01-0.03 mg/kg/day differ; specialist, levels)",
  "minAgeMonths": 1,
  "frequency": "Continuous IV infusion over 24 hr"
 },
 {
  "min": 0.15,
  "max": 0.2,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours",
  "notes": "Daily total — NOT a single dose. 0.15–0.2 mg/kg/day Oral, Every 12 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL initial PO 0.15-0.2 mg/kg/day divided Q12 hr (p.1236).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant/child/adolescent 1 mo and over, oral initial, LIVER transplantation, divided Q12 hr (HL; specialist, levels)",
  "minAgeMonths": 1
 },
 {
  "min": 0.2,
  "max": 0.3,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours",
  "notes": "Daily total — NOT a single dose. 0.2–0.3 mg/kg/day Oral, Every 12 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL PO 0.2-0.3 mg/kg/day divided Q12 hr in the monograph regimen; organ-specific (p.1236).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant/child/adolescent 1 mo and over, oral initial, RENAL transplantation, divided Q12 hr (HL; cardiac oral 0.1-0.3 mg/kg/day differs; specialist, levels)",
  "minAgeMonths": 1
 }
],
  "metabolism": "Tacrolimus is a substrate of the CYP3A4 drug-metabolizing enzyme and P-glycoprotein (P\u2013gp) transporter.",
  "excretion": "",
  "monitoring": [
   "Monitor trough levels (just prior to a dose at steady state)"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1236 (Tacrolimus monograph)"
 },
 {
  "id": "f-tazarotene-tablet",
  "name": "Tazarotene",
  "drugClass": "Topical retinoic acid prodrug, keratolytic agent for",
  "category": "topical",
  "indications": ["Acne vulgaris (topical)", "Psoriasis (topical)"],
  "contraindications": [
   "pregnancy"
  ],
  "dosing": [
   {
    "unit": "application",
    "perKg": false,
    "calculable": false,
    "doseBasis": "non-calculable",
    "route": "Topical",
    "label": "Gel/cream \u2014 apply once daily in the evening",
    "notes": "Tazarotene is topical only: apply a thin layer to affected skin once daily in the evening. Not an oral dose. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "frequency": "Once daily"
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Erythema, dry skin, skin irritation/pain (including blistering",
   "Skin desquamation), pruritus",
   "Worsening of psoriasis"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1239 (Tazarotene monograph)"
 },
 {
  "id": "f-terbinafine-syrup",
  "name": "Terbinafine",
  "drugClass": "Antifungal",
  "category": "syrup",
  "indications": ["Tinea capitis (rows in this entry)", "Onychomycosis (monograph use)"],
  "contraindications": [
   "Chronic or acute liver disease"
  ],
  "dosing": [
                {
                    "min": 4,
                    "max": 6,
                    "unit": "mg/kg/dose",
                    "perKg": true,
                    "route": "Oral",
                    "frequency": "Once daily x 4-6 weeks (Trichophyton) or 8-12 weeks (Microsporum) for tinea capitis",
                    "notes": "HL tinea capitis child: 4-6 mg/kg/dose PO once daily (max 250 mg) or weight bands 10-20 kg 62.5 mg, 21-40 kg 125 mg, over 40 kg 250 mg; duration 4-6 weeks for Trichophyton tonsurans, 8-12 weeks for Microsporum canis. Onychomycosis duration differs (fingernail 6 weeks, toenail 12 weeks) (Harriet Lane 24e p.1239).",
                    "doseBasis": "per-dose",
                    "label": "PER DOSE — child tinea capitis, once daily (HL) (age: at least 2 yr)",
                    "minAgeMonths": 24,
                    "maxSingleDose_num": 250,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                },
                {
                    "value": 62.5,
                    "unit": "mg",
                    "perKg": false,
                    "route": "Oral",
                    "frequency": "Once daily x 4-6 weeks (Trichophyton) or 8-12 weeks (Microsporum) for tinea capitis",
                    "notes": "HL tinea capitis child: 4-6 mg/kg/dose PO once daily (max 250 mg) or weight bands 10-20 kg 62.5 mg, 21-40 kg 125 mg, over 40 kg 250 mg; duration 4-6 weeks for Trichophyton tonsurans, 8-12 weeks for Microsporum canis. Onychomycosis duration differs (fingernail 6 weeks, toenail 12 weeks) (Harriet Lane 24e p.1239).",
                    "doseBasis": "fixed",
                    "label": "Child 2 yr and over tinea capitis weight band 10-20 kg (21-40 kg: 125 mg; over 40 kg: 250 mg)","maxSingleDose_num":62.5,"maxDailyDose_num":62.5,"maxDose":"62.5 mg/dose",
                    "minAgeMonths": 24,
                    "minWeightKg": 10,
                    "maxWeightKg": 20,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                }
            ],
  "formulations": [
   "Tabs: 250 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor aspartate aminotransferase/alanine aminotransferase (AST/ALT) at baseline and repeat with complete blood count (CBC) if therapy is >6 wk"
  ],
  "adverseReactions": [
   "Headache, fever, cough, diarrhea, taste disorder, increased liver function test results (lfts), gastrointestinal disturbances",
   "Rash"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1239 (Terbinafine monograph)"
 },
 {
  "id": "f-tetracycline-hcl-syrup",
  "name": "Tetracycline HCL",
  "drugClass": "Antibiotic",
  "category": "syrup",
  "indications": ["Bacterial infections (susceptible organisms; age restrictions in notes)"],
  "contraindications": [
   "PO BID"
  ],
  "dosing": [
 {
  "min": 25,
  "max": 50,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 6 hours",
  "notes": "Daily total — NOT a single dose. 25–50 mg/kg/day Oral, Every 6 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child 8 yr and over, max 2 g/day; do not use under 8 yr (p.1241).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 8 yr and over, divided Q6 hr (HL; max 2 g/day; do not use under 8 yr)",
  "minAgeMonths": 96,
  "maxDailyDose_num": 2000,
  "maxDose": "2000 mg/day"
 }
],
  "formulations": [
   "Caps: 250, 500 mg",
   "Oral suspension: 25 mg/mL Do not use in children <8 yr. Child \u2265 8 yr: 25\u201350 mg/kg/24 hr PO \u00f7 Q6 hr; max. dose: 2 g/24 hr Acne: 500 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "nausea",
   "gastrointestinal upset",
   "hepatotoxicity",
   "stomatitis",
   "rash",
   "fever",
   "superinfection"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1241 (Tetracycline HCL monograph)"
 },
 {
  "id": "f-tezacaftor-and-ivacaftor-tablet",
  "name": "Tezacaftor and Ivacaftor",
  "drugClass": "conductance regulator (CFTR) corrector and potentiator",
  "category": "tablet",
  "indications": ["Cystic fibrosis (CFTR modulator combination)"],
  "contraindications": [],
  "dosing": [
   {
    "value": 50,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "notes": "50 mg Oral. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "CFTR modulator component — age/weight-banded combination, see monograph", "calculable": false },
   {
    "value": 100,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "notes": "100 mg Oral. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "CFTR modulator component — age/weight-banded combination, see monograph", "calculable": false }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Baseline aspartate aminotransferase/ alanine aminotransferase (AST/ALT) and baseline ocular exam"
  ],
  "adverseReactions": [
   "a false-positive urine drug screen for cannabinoids"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1242 (Tezacaftor and Ivacaftor monograph)"
 },
 {
  "id": "f-theophylline-syrup",
  "name": "Theophylline",
  "drugClass": "Bronchodilator, methylxanthine",
  "category": "syrup",
  "indications": ["Bronchospasm / asthma (methylxanthine maintenance)", "Apnoea of prematurity (monograph use)"],
  "contraindications": [],
  "dosing": [
 {
  "value": 1,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours",
  "doseBasis": "per-dose",
  "label": "PER DOSE — preterm neonate/infant under 24 days, bronchospasm maintenance Q12 hr (HL preterm ONLY; full-term use formula row; levels required)",
  "maxAgeMonths": 0.8,
  "maxAgeExclusive": true,
  "notes": "HL preterm infant under 24 days postnatal: 1 mg/kg/dose PO Q12 hr (p.1244). PRETERM ONLY - a full-term infant must use the age-in-weeks formula row, not this figure. Serum levels required."
 },
 {
  "value": 1.5,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12 hours",
  "doseBasis": "per-dose",
  "label": "PER DOSE — preterm infant 24 days and over to under 12 mo, bronchospasm maintenance Q12 hr (HL preterm ONLY; full-term use formula row; levels required)",
  "minAgeMonths": 0.8,
  "maxAgeMonths": 12,
  "maxAgeExclusive": true,
  "notes": "HL preterm infant 24 days and over (under 1 yr): 1.5 mg/kg/dose PO Q12 hr (p.1244). PRETERM ONLY - a full-term infant must use the age-in-weeks formula row (about fivefold higher by 11 mo), not this figure. Serum levels required."
 },
 {
  "min": 5,
  "max": 15,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Divide daily total Q8 hr (6 mo and under) or Q6 hr (over 6 mo)",
  "doseBasis": "non-calculable",
  "calculable": false,
  "label": "DAILY TOTAL formula — full-term neonate/infant under 12 mo, bronchospasm maintenance by age in weeks (HL formula; not calculable from weight alone, see notes)",
  "maxAgeMonths": 12,
  "maxAgeExclusive": true,
  "notes": "HL full-term infant up to 1 yr: total daily dose (mg) = [(0.2 x age in weeks) + 5] x weight (kg); divide Q8 hr at 6 mo and under, Q6 hr over 6 mo (p.1244). Worked example: 11 mo (about 48 weeks), 9 kg: [(0.2 x 48) + 5] x 9 = about 131 mg/day divided Q6 hr (about 33 mg/dose) - NOT the preterm 1.5 mg/kg/dose Q12 hr figure. Exact age in weeks is required, so this row is not calculated from weight/months alone. Neonatal apnoea is a different regimen (loading 5 mg/kg PO x1, maintenance 3-6 mg/kg/day divided Q6-8 hr); bronchospasm loading is 1 mg/kg for each 2 mg/L desired level rise. Serum levels required."
 },
 {
  "min": 12,
  "max": 14,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 4-6 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child over 1 yr and under 45 kg, starting divided Q4-6 hr (HL; max initial 300 mg/day)",
  "minAgeMonths": 12,
  "minAgeExclusive": true,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "maxWeightKg": 45,
  "maxWeightExclusive": true,
  "maxDailyDose_num": 300,
  "maxDose": "300 mg/day",
  "notes": "Daily total - NOT a single dose. HL child over 1 yr under 45 kg: begin 12-14 mg/kg/day divided Q4-6 hr up to max 300 mg/day, then level-guided increases to 16-20 mg/kg/day, max 600 mg/day; 45 kg and over begin 300 mg/day divided Q6-8 hr, increase to 400-600 mg/day (p.1244). Serum levels required."
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "increased skeletal muscle activity",
   "agitation",
   "hyperactivity when used with doxapram",
   "may increase quinine levels/toxicity"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1244 (Theophylline monograph)"
 },
  {
  "id": "f-thioridazine-tablet",
  "name": "Thioridazine",
  "drugClass": "Antipsychotic, phenothiazine derivative",
  "category": "tablet",
  "indications": [
   "Refractory schizophrenia"
  ],
  "contraindications": [
   "severe central nervous system depression, brain damage, narrow-angle glaucoma, blood dyscrasias, and severe liver or cardiovascular disease"
  ],
  "dosing": [
   {
    "route": "Oral",
    "frequency": "Divided twice to three times daily",
    "notes": "Daily total 0.5-3 mg/kg/day PO divided BID-TID at 6 yr and over (start 0.5 mg/kg/day; initial maximum 50 mg/dose). This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child/adolescent max 3 mg/kg/24 hr; the 800 mg/24 hr figure is the ADULT maximum and does not apply here. Specialist use; QT prolongation risk. Confirm indication and organ function in the current formulary before prescribing.",
    "unit": "mg/kg/day",
    "perKg": true,
    "min": 0.5,
    "max": 3,
    "doseBasis": "per-day",
    "label": "DAILY TOTAL — refractory schizophrenia, age 6 yr and over (divided BID-TID)",
    "minAgeMonths": 72,
    "maxDailyDosePerKg_num": 3
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "ECG and avoid drugs that can widen Q–Tc interval"
  ],
  "adverseReactions": [
   "drowsiness",
   "extrapyramidal reactions",
   "autonomic symptoms",
   "electrocardiogram (ECG) changes (Q–Tc prolongation in a dose-dependent manner)",
   "arrhythmias",
   "paradoxical reactions",
   "endocrine disturbances"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1246 (Thioridazine monograph)"
 },
 {
  "id": "f-tiagabine-syrup",
  "name": "Tiagabine",
  "drugClass": "Anticonvulsant",
  "category": "syrup",
  "indications": ["Focal (partial) seizures (adjunctive)"],
  "contraindications": [],
  "dosing": [
 {
  "value": 4,
  "unit": "mg/day",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily x 7 days, then titration (see notes)",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL starting dose — age 12 yr and over, adjunctive focal seizures (HL; NOT a single-dose ceiling)",
  "minAgeMonths": 144,
  "maxDailyDose_num": 32,
  "maxDose": "32 mg/day",
  "notes": "HL 12 yr and over (with enzyme-inducing AEDs): start 4 mg PO once daily x 7 days, then 8 mg/day divided BID, increase by 4-8 mg/day weekly (divided BID-QID) to response; max 32 mg/day at 12-18 yr (adult 56 mg/day). Non-enzyme-inducing AEDs roughly double levels (p.1246)."
 },
 {
  "value": 0.25,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Three times daily x 4 weeks, then titration",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 2 yr and over, initial divided TID (HL, limited data; NOT a single dose)",
  "minAgeMonths": 24,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "notes": "Daily total - NOT a single dose. HL child 2 yr and over refractory seizures (limited data): initial 0.25 mg/kg/day PO divided TID x 4 weeks, increased at 4-week intervals to 0.5, 1 and 1.5 mg/kg/day until effective/tolerated (p.1246). Specialist use."
 }
],
  "formulations": [
   "Tabs: 2, 4, 12, 16 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Dizziness, somnolence, depression, confusion",
   "Asthenia"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1246 (Tiagabine monograph)"
 },
 {
  "id": "f-tiotropium-tablet",
  "name": "Tiotropium",
  "drugClass": "Respimat, and generic Anticholinergic agent, long-acting",
  "category": "tablet",
  "indications": ["Asthma maintenance (long-acting anticholinergic inhaler)"],
  "contraindications": [
   "Patients with ipratropium hypersensitivity reactions (e"
  ],
  "dosing": [
   {
    "value": 2.5,
    "unit": "mcg/day",
    "perKg": false,
    "route": "Inhaled",
    "frequency": "Once daily",
    "notes": "Daily total \u2014 NOT a single dose. 2.5 mcg/day Inhaled, Once daily. This is a DAILY TOTAL, not a single dose \u2014 divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "per-day",
    "label": "Inhaled — age 6 yr and over (daily total)"
   , "minAgeMonths": 72 }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "For anticholinergic side effects in patients with moderate/severe renal impairment (estimated glomerular filtration rate [eGFR] <60 mL/min)"
  ],
  "adverseReactions": [
   "Headache, constipation, xerostomia, urinary tract infection, bronchitis, cough, pharyngitis, sinusitis",
   "Upper respiratory infection"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1247 (Tiotropium monograph)"
 },
 {
  "id": "f-tolnaftate-syrup",
  "name": "Tolnaftate",
  "drugClass": "Antifungal agent",
  "category": "topical",
  "indications": ["Topical fungal skin infections (tinea)"],
  "contraindications": [],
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
   "mild irritationsensitivity"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1250 (Tolnaftate monograph)"
 },
 {
  "id": "f-trazodone-syrup",
  "name": "Trazodone",
  "drugClass": "Antidepressant, serotonin reuptake inhibitor",
  "category": "syrup",
  "indications": ["Insomnia (rows in this entry, limited data)", "Depression (monograph use)"],
  "contraindications": [],
  "dosing": [
   {
 "route": "Oral",
 "notes": "HL 18 mo-<3 yr insomnia (limited data): start 1-2 mg/kg/dose PO QHS, max starting dose 25 mg; titrate per monograph, max 100 mg/24 hr (Harriet Lane 24e p.1253).",
 "unit": "mg/kg/dose",
 "perKg": true,
 "min": 1,
 "max": 2,
 "doseBasis": "per-dose",
 "label": "PER DOSE — child 18 mo to under 3 yr insomnia starting dose QHS, max 25 mg (HL, limited data)",
 "minAgeMonths": 18,
 "maxAgeMonths": 36,
 "maxAgeExclusive": true,
 "maxSingleDose_num": 25,
 "frequency": "Once nightly (QHS)"
},
   {
 "route": "Oral",
 "notes": "HL 3-5 yr insomnia (limited data): start 1-2 mg/kg/dose PO QHS, max starting dose 50 mg; titrate per monograph, max 150 mg/24 hr (Harriet Lane 24e p.1253).",
 "unit": "mg/kg/dose",
 "perKg": true,
 "min": 1,
 "max": 2,
 "doseBasis": "per-dose",
 "label": "PER DOSE — child 3 yr to under 6 yr insomnia starting dose QHS, max 50 mg (HL 3-5 yr band, limited data)",
 "minAgeMonths": 36,
 "maxAgeMonths": 72,
 "maxAgeExclusive": true,
 "maxSingleDose_num": 50,
 "frequency": "Once nightly (QHS)"
},
   {
 "route": "Oral",
 "frequency": "Once nightly (QHS)",
 "notes": "HL over 5 yr-adolescent insomnia: 25-50 mg PO QHS starting range; titrate per monograph, max 200 mg/24 hr. Daily dose may be divided BID-TID only for palliative care (Harriet Lane 24e p.1253) — not the starting frequency.",
 "unit": "mg",
 "perKg": false,
 "min": 25,
 "max": 50,
 "doseBasis": "fixed",
 "label": "FIXED DOSE — child/adolescent 6 yr and over insomnia starting range QHS (HL over 5 yr band)",
 "minAgeMonths": 72
}
  ],
  "formulations": [
   "Tabs: 50, 100, 150, 300 mg Oral solution (Raldesy): 10 mg/mL (150, 300 mL); contains ethylenediaminetetra-acetic acid (EDTA) and sodium benzoate"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor for clinical worsening of depression and suicidal ideation/behavior following the initiation of therapy or after dose changes"
  ],
  "adverseReactions": [
   "Angle-closure glaucoma in patients with anatomically narrow angles who do not have an iridectomy"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1253 (Trazodone monograph)"
 },
 {
  "id": "f-treprostinil-tablet",
  "name": "Treprostinil",
  "drugClass": "Prostaglandin I 2 analogue, vasodilator",
  "category": "nebulizer",
  "indications": ["Pulmonary arterial hypertension (prostacyclin, specialist protocol)"],
  "contraindications": [],
  "dosing": [
   {
    "min": 6,
    "max": 54,
    "unit": "mcg",
    "perKg": false,
    "route": "Inhaled",
    "frequency": "Every 6 hours",
    "notes": "6–54 mcg Inhaled, Every 6 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "Inhaled prostacyclin — specialist PAH protocol (adult labelling)", "calculable": false }
  ],
  "metabolism": "Treprostinil is primarily metabolized by the liver via cytochrome P-450 2C8, and its metabolites are excreted primarily via the urinary route.",
  "excretion": "Treprostinil is primarily metabolized by the liver via cytochrome P-450 2C8, and its metabolites are excreted primarily via the urinary route.",
  "monitoring": [],
  "adverseReactions": [
   "With injectable routes"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1253 (Treprostinil monograph)"
 },
 {
  "id": "f-tretinoin-topical-preparations-tablet",
  "name": "Tretinoin\u2014topical Preparations",
  "drugClass": "Retinoic acid derivative, topical acne product",
  "category": "topical",
  "indications": [
   "Topical for acne",
   "In combination with clindamycin",
   "In combination with benzoyl peroxide"
  ],
  "contraindications": [
   "sunburns"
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
   "Irritation, erythema, excessive dryness, blistering, crusting, hyperpigmentation or hypopigmentation",
   "Acne flare-ups"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1254 (Tretinoin\u2014topical Preparations monograph)"
 },
 {
  "id": "f-trimethobenzamide-hcl-ivInfusion",
  "name": "Trimethobenzamide HCL",
  "drugClass": "Antiemetic",
  "category": "syrup",
  "indications": ["Nausea and vomiting (antiemetic)"],
  "contraindications": [
   "TID\u2013QID PRN"
  ],
  "dosing": [
 {
  "min": 15,
  "max": 20,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Three to four times daily PRN",
  "notes": "Daily total — NOT a single dose. 15–20 mg/kg/day Oral, Three times daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child PO 15-20 mg/kg/day divided TID-QID PRN; do not use in premature/newborn, avoid in infants (p.1256).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, oral divided TID-QID PRN (HL 'child'; avoid in infants)",
  "minAgeMonths": 12
 }
],
  "metabolism": "",
  "excretion": "Consider reducing dosage in the presence of renal impairment since a significant amount of drug is excreted and eliminated by the kidney.",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1256 (Trimethobenzamide HCL monograph)"
 },
 {
  "id": "f-triamterene-tablet",
  "name": "Triamterene",
  "drugClass": "Diuretic, potassium sparing",
  "category": "tablet",
  "indications": [
   "Hypertension"
  ],
  "contraindications": [],
  "dosing": [
 {
  "min": 1,
  "max": 2,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Twice daily",
  "notes": "Daily total — NOT a single dose. 1–2 mg/kg/day Oral, Twice daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child limited data 1-2 mg/kg/day divided BID, may increase to max 3-4 mg/kg/day (p.1258).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, divided BID (HL 'child', limited data; NOT a single dose)",
  "minAgeMonths": 12,
  "maxDailyDosePerKg_num": 4
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor serum electrolytes"
  ],
  "adverseReactions": [
   "hyperkalemia",
   "hyponatremia",
   "hypomagnesemia",
   "metabolic acidosis"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1258 (Triamterene monograph)"
 },
 {
  "id": "f-trifluridine-syrup",
  "name": "Trifluridine",
  "drugClass": "Antiviral, ophthalmic",
  "category": "topical",
  "indications": ["Herpes keratoconjunctivitis (ophthalmic)"],
  "contraindications": [],
  "dosing": [
   {
    "unit": "application",
    "perKg": false,
    "route": "Ophthalmic",
    "notes": "application Ophthalmic. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable"
   , "calculable": false, "label": "Non-calculable — see notes" }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1258 (Trifluridine monograph)"
 },
 {
  "id": "f-ursodiol-syrup",
  "name": "Ursodiol",
  "drugClass": "Gallstone solubilizing agent, cholelitholytic agent",
  "category": "syrup",
  "indications": [
   "Biliary atresia",
   "TID Gallstone dissolution"
  ],
  "contraindications": [
   "Calcified cholesterol stones, radiopaque stones, bile pigment stones, or stones >20 mm in diameter"
  ],
  "dosing": [
 {
  "min": 10,
  "max": 20,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Divided BID-TID (daily total)",
  "notes": "Daily total — NOT a single dose. HL biliary atresia (neonate, infant and child, limited data): 10-20 mg/kg/day PO divided BID-TID (p.1259); higher doses 20-36 mg/kg/day have been reported in neonates/infants receiving the Kasai procedure — specialist only, not this row. Divide the daily total by 2 for BID or by 3 for TID.",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — neonate/infant/child, biliary atresia divided BID-TID (HL, limited data; specialist)"
 },
 {
  "min": 15,
  "max": 30,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Divided once daily-BID (daily total)",
  "notes": "Daily total — NOT a single dose. HL pruritus from cholestasis (infant, child and adolescent, limited data): 15-30 mg/kg/day PO divided once daily-BID (p.1259). Divide by 1 for once daily or by 2 for BID.",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant/child/adolescent 1 mo and over, divided once daily-BID (HL, limited data)",
  "minAgeMonths": 1
 },
 {
  "min": 10,
  "max": 30,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Three times daily",
  "notes": "HL neonatal ursodiol limited data 10-30 mg/kg/day divided TID; specialist decision (p.1259).",
  "doseBasis": "non-calculable",
  "label": "DAILY TOTAL — neonate 1 mo and under, divided TID (HL, limited data; specialist, not calculable from this row)",
  "calculable": false,
  "maxAgeMonths": 1
 }
],
  "formulations": [
   "Oral suspension: 20, 25, 50, 60 mg/mL Caps: Generics: 200, 300, 400 mg Reltone: 200, 400 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor liver function tests every month for the first 3 months after initiating therapy and every 6 months thereafter"
  ],
  "adverseReactions": [
   "gastrointestinal (GI) disturbance",
   "rash",
   "arthralgias",
   "anxiety",
   "headache"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1259 (Ursodiol monograph)"
 },
 {
  "id": "f-valacyclovir-syrup",
  "name": "Valacyclovir",
  "drugClass": "Antiviral agent",
  "category": "syrup",
  "indications": ["Varicella (chickenpox)", "Herpes zoster", "Genital herpes (monograph use)"],
  "contraindications": [],
  "dosing": [
   {
    "route": "Oral",
    "frequency": "Three times daily",
    "unit": "mg/kg/dose",
    "perKg": true,
    "value": 20,
    "label": "Oral only \u2014 varicella, infant/child/adolescent 3 mo and over (HL; zoster is the 2 yr and over row)",
    "notes": "Valacyclovir is ORAL ONLY \u2014 there is no IV valacyclovir; IV therapy is acyclovir and the two are not substitutable 1:1. Varicella (immunocompetent, within 24 hr of rash): 20 mg/kg/dose PO TID x 5 days, maximum 1000 mg/dose (Harriet Lane 24e p.1260). Herpes zoster dosing starts at 2 yr — use the zoster row. Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "per-dose",
    "minAgeMonths": 3,
    "maxSingleDose_num": 1000,
    "adultMaxDose_num": 1000,
    "maxDose": "1000 mg/dose"
   },
    {
    "route": "Oral",
    "frequency": "Three times daily",
    "unit": "mg/kg/dose",
    "perKg": true,
    "value": 20,
    "label": "Oral only — herpes zoster, child/adolescent 2 yr and over, TID x 7-10 days (HL)",
    "notes": "Valacyclovir is ORAL ONLY \u2014 there is no IV valacyclovir; IV therapy is acyclovir and the two are not substitutable 1:1. Herpes zoster (immunocompetent, within 48-72 hr of onset): 20 mg/kg/dose PO Q8 hr, maximum 1000 mg/dose, minimum 7-10 days (Harriet Lane 24e p.1260). Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "per-dose",
    "minAgeMonths": 24,
    "maxSingleDose_num": 1000,
    "adultMaxDose_num": 1000,
    "maxDose": "1000 mg/dose"
   },
   {
    "route": "Oral",
    "frequency": "Three times daily",
    "unit": "mg",
    "perKg": false,
    "value": 250,
    "label": "Child/adolescent weight-band alternative (immunocompromised, to mimic IV acyclovir) — see notes",
    "notes": "Weight bands PO three times daily: 4-12 kg 250 mg; 13-21 kg 500 mg; 22-29 kg 750 mg; 30 kg and over 1000 mg (alternative: 30 mg/kg/dose PO TID). Select by actual weight band \u2014 not calculated from a single fixed figure. Confirm indication and organ function in the current formulary before prescribing.",
    "calculable": false,
    "doseBasis": "non-calculable"
   }
  ],
  "formulations": [
   "Tabs/caplets: 500, 1000 mg"
  ],
  "metabolism": "For chronic suppressive therapy, 500 mg PO Q12 hr This prodrug is metabolized to acyclovir and L -valine with better oral absorption than acyclovir.",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1260 (Valacyclovir monograph)"
 },
 {
  "id": "f-valganciclovir-syrup",
  "name": "Valganciclovir",
  "drugClass": "For explanation of icons, see p. 814",
  "category": "syrup",
  "indications": ["Symptomatic congenital CMV", "CMV prophylaxis/treatment in transplant recipients"],
  "contraindications": [],
  "dosing": [
   {
    "value": 16,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "Oral",
    "frequency": "Every 12 hours",
    "label": "Symptomatic congenital CMV — neonate/infant (HL neonate and infant) — HL states no mg maximum — no structured cap",
    "maxAgeMonths": 12, "maxAgeExclusive": true,
    "notes": "Symptomatic congenital CMV. 16 mg/kg/dose Oral, Every 12 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "per-dose"
   },
   {
    "unit": "mg",
    "perKg": false,
    "calculable": false,
    "route": "Oral",
    "frequency": "Every 12 hours",
    "label": "Transplant prophylaxis/treatment \u2014 BSA + creatinine-clearance formula",
    "maxDose": "900 mg/dose",
    "notes": "Transplant prophylaxis/treatment \u2014 BSA + creatinine-clearance formula. Non-calculable in this app \u2014 use the stated band/table or specialist guidance; do not treat as a fixed dose for every child. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "maxSingleDose_num": 900,
    "adultMaxDose_num": 900,
    "doseBasis": "non-calculable"
   }
  ],
  "formulations": [
   "Tabs: 450 mg",
   "Oral solution: 50 mg/mL (88 mL); contains saccharin and sodium benzoate"
  ],
  "metabolism": "value: 150 mL/min/1.73 m 2 ): k \u00d7 height (cm) \u00f7 serum creatinine (mg/dL); where k = 0.33 if patient is <1 yr old with low birth weight for gestational age; k = 0.45 if patient is <1 yr old with birth weight appropriate for gestational age or if patient is 1 to <2 yr old; k = 0.55 for males 2 to <13 yr old and females 2 to <16 yr old; or k = 0.7 for males 13\u201316 yr old Duration of therapy for prophylaxis: Kidney transplantation (\u22654 mo to 16 yr): 200 days Heart transplantation (\u22651 mo to 16 yr): 100 days Liver transplantation (\u22654 mo to 16 yr): 100\u2013200 days; limited data Adolescent (>16 yr) and adult: CMV retinitis: Induction therapy: 900 mg PO BID \u00d7 14\u201321 days with food Maintenance therapy: 900 mg PO once daily with food for a minimum of 3\u20136 mo CMV treatment of mild/moderate infection in solid organ transplant recipients: 900 mg PO BID for a minimum of 2 wk until symptoms resolve and until 1 or 2 consecutive weekly CMV viral loads are undetectable or below a test-specific threshold level CMV prophylaxis in heart, kidney, and kidney-pancreas transplantation: 900 mg PO once daily starting within 10 days of transplantation until 100 days post heart or kidney- pancreas transplantation; or until 200 days post kidney transplantation This prodrug is metabolized to ganciclovir with better oral absorption than ganciclovir.",
  "excretion": "",
  "monitoring": [
   "Monitor complete blood count (CBC) with differential, platelets, and serum creatinine at baseline and periodically during therapy"
  ],
  "adverseReactions": [
   "headache",
   "insomnia",
   "peripheral neuropathy",
   "diarrhea",
   "vomiting",
   "neutropenia",
   "anemia",
   "thrombocytopenia"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1261 (Valganciclovir monograph)"
 },
 {
  "id": "f-valproic-acid-valproate-sodium-syrup",
  "name": "Valproic Acid/valproate Sodium",
  "drugClass": "(IV) Depakote: See Divalproex Sodium Anticonvulsant",
  "category": "syrup",
  "indications": [
   "Migraine prophylaxis"
  ],
  "contraindications": [
   "Mitochondrial disorders with mutations in DNA polymerase gamma (e.g., Alpers-Huttenlocher syndrome)",
   "Children <2 yr suspected of mitochondrial disorder"
  ],
  "dosing": [
 {
  "min": 10,
  "max": 15,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Twice daily",
  "notes": "Daily total — NOT a single dose. 10–15 mg/kg/day Oral, Twice daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL initial 10-15 mg/kg/day, increment to max 60; maintenance 30-60 mg/kg/day; hepatic failure risk especially under 2 yr (p.1263).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 2 yr and over, initial divided once daily-TID (HL; NOT maintenance)",
  "minAgeMonths": 24,
  "maxDailyDosePerKg_num": 60
 }
],
  "formulations": [
   "VALPROIC ACID: Caps: 250 mg",
   "Oral solution: 250 mg/5 mL (473 mL); may contain parabens VALPROATE SODIUM:"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor complete blood count (CBC) and liver function tests (LFTs) prior to and during therapy"
  ],
  "adverseReactions": [
   "gastrointestinal",
   "liver",
   "blood",
   "see p"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1263 (Valproic Acid/valproate Sodium monograph)"
 },
 {
  "id": "f-valsartan-syrup",
  "name": "Valsartan",
  "drugClass": "Angiotensin II receptor blocker, antihypertensive agent",
  "category": "syrup",
  "indications": ["Hypertension", "Heart failure (monograph use)"],
  "contraindications": [],
  "dosing": [
   {
    "min": 0.25,
    "max": 4,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "Infant hypertension (limited data): start 1 mg/kg/dose PO once daily, usual range 0.25-4 mg/kg/dose once daily, maximum 4 mg/kg/day. Specialist use.",
    "doseBasis": "per-dose"
   , "label": "Infant 6 mo and over, at least 6 kg (limited data)", "minAgeMonths": 6, "minWeightKg": 6, "maxAgeMonths": 12, "maxAgeExclusive": true, "maxDailyDose_num": 40 },
   {
    "min": 1,
    "max": 4,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "Child 1-16 yr: 1-4 mg/kg/dose PO once daily, maximum 4 mg/kg/day up to 160 mg/day. Age 17 yr and over use the fixed row.",
    "doseBasis": "per-dose"
   , "label": "Child 1-16 yr", "minAgeMonths": 12, "maxAgeMonths": 204, "maxAgeExclusive": true, "maxSingleDose_num": 160, "maxDailyDose_num": 160, "maxDose": "160 mg/day" },
   {
    "min": 80,
    "max": 320,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "80-320 mg PO once daily is the 17 yr-and-over/adult range. Children 1-16 yr are weight-based (1-4 mg/kg once daily, max 160 mg/day). Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "fixed",
    "label": "Hypertension \u2014 17 yr and over / adult",
    "minAgeMonths": 204
   }
  ],
  "formulations": [
   "Tabs: 40, 80, 160, 320 mg",
   "Oral solution: 4 mg/mL (120, 473 mL); may contain parabens and propylene glycol"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Lithium levels closely"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1264 (Valsartan monograph)"
 },
 {
  "id": "f-vanzacaftor-tezacaftor-deutivacaftor-tablet",
  "name": "Vanzacaftor Tezacaftor Deutivacaftor",
  "drugClass": "For explanation of icons, see p. 814",
  "category": "tablet",
  "indications": [
   "Usual dosage"
  ],
  "contraindications": [],
  "dosing": [
   {
    "value": 12,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "12 mg Oral, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "CFTR modulator component — age/weight-banded combination, see monograph", "calculable": false },
   {
    "value": 20,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "20 mg Oral, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "CFTR modulator component — age/weight-banded combination, see monograph", "calculable": false }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Rash, headache, cough, nasopharyngitis, oropharyngeal pain, fatigue",
   "Upper respiratory tract infection"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1267 (Vanzacaftor + tezacaftor + deutivacaftor monograph)"
 },
 {
  "id": "f-varicella-zoster-immune-globulin-human-ivInfusion",
  "name": "Varicella-zoster Immune Globulin (human)",
  "drugClass": "VariZig, VZIG Hyperimmune globulin, varicella-zoster",
  "category": "ivInfusion",
  "indications": ["Varicella post-exposure prophylaxis in high-risk patients"],
  "contraindications": [
   "severe thrombocytopenia due to IM injection, IgA deficiency (anaphylactic reactions may occur), and known immunity to varicella-zoster virus"
  ],
  "dosing": [
 {
  "value": 62.5,
  "unit": "units",
  "perKg": false,
  "route": "IM",
  "doseBasis": "fixed",
  "label": "FIXED DOSE — neonate/infant/child/adolescent, all ages, weight band 2 kg and under (HL under-2-kg band; exactly 2.0 kg assigned here in this app)",
  "notes": "Give within 48 hr of exposure, no later than 96 hr. IM only; max dose 625 units (Harriet Lane 24e p.1269). HL bands are under 2 kg and 2.1-10 kg, leaving exactly 2.0 kg ambiguous; this app assigns 2.0 kg to the 62.5-unit band - confirm with specialist/product guidance at the boundary.",
  "maxWeightKg": 2
 },
 {
  "value": 125,
  "unit": "units",
  "perKg": false,
  "route": "IM",
  "doseBasis": "fixed",
  "label": "FIXED DOSE — neonate/infant/child/adolescent, all ages, weight band over 2 kg to 10 kg (HL 2.1-10 kg band; max 625 units)",
  "notes": "Give within 48 hr of exposure, no later than 96 hr. IM only; max dose 625 units (Harriet Lane 24e p.1269).",
  "minWeightKg": 2,
  "minWeightExclusive": true,
  "maxWeightKg": 10
 },
 {
  "value": 250,
  "unit": "units",
  "perKg": false,
  "route": "IM",
  "doseBasis": "fixed",
  "label": "FIXED DOSE — neonate/infant/child/adolescent, all ages, weight band 10.1-20 kg (max 625 units)",
  "notes": "Give within 48 hr of exposure, no later than 96 hr. IM only; max dose 625 units (Harriet Lane 24e p.1269).",
  "minWeightKg": 10,
  "minWeightExclusive": true,
  "maxWeightKg": 20
 },
 {
  "value": 375,
  "unit": "units",
  "perKg": false,
  "route": "IM",
  "doseBasis": "fixed",
  "label": "FIXED DOSE — neonate/infant/child/adolescent, all ages, weight band 20.1-30 kg (max 625 units)",
  "notes": "Give within 48 hr of exposure, no later than 96 hr. IM only; max dose 625 units (Harriet Lane 24e p.1269).",
  "minWeightKg": 20,
  "minWeightExclusive": true,
  "maxWeightKg": 30
 },
 {
  "value": 500,
  "unit": "units",
  "perKg": false,
  "route": "IM",
  "doseBasis": "fixed",
  "label": "FIXED DOSE — neonate/infant/child/adolescent, all ages, weight band 30.1-40 kg (max 625 units)",
  "notes": "Give within 48 hr of exposure, no later than 96 hr. IM only; max dose 625 units (Harriet Lane 24e p.1269).",
  "minWeightKg": 30,
  "minWeightExclusive": true,
  "maxWeightKg": 40
 },
 {
  "value": 625,
  "unit": "units",
  "perKg": false,
  "route": "IM",
  "doseBasis": "fixed",
  "label": "FIXED DOSE — neonate/infant/child/adolescent, all ages, weight band over 40 kg (max 625 units)",
  "notes": "Give within 48 hr of exposure, no later than 96 hr. IM only; max dose 625 units (Harriet Lane 24e p.1269).",
  "minWeightKg": 40,
  "minWeightExclusive": true
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1269 (Varicella-zoster Immune Globulin (human) monograph)"
 },
 {
  "id": "f-vecuronium-bromide-ivInfusion",
  "name": "Vecuronium Bromide",
  "drugClass": "Nondepolarizing neuromuscular blocking agent",
  "category": "ivInfusion",
  "indications": ["Neuromuscular blockade for intubation / ICU paralysis"],
  "contraindications": [],
  "dosing": [
   {
 "min": 0.03,
 "max": 0.15,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "IV",
 "frequency": "Every 1-2 hours",
 "notes": "Neonate maintenance 0.03-0.15 mg/kg/dose IV Q1-2 hr PRN after initial 0.1 mg/kg/dose (Harriet Lane 24e p.1271). Ventilation required.",
 "doseBasis": "per-dose",
 "label": "PER DOSE — neonate maintenance (HL; initial dose differs)",
 "maxAgeMonths": 1, "maxAgeExclusive": true
},
   {
 "min": 0.08,
 "max": 0.1,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "IV",
 "frequency": "Every 1 hours",
 "notes": "Initial 0.08-0.1 mg/kg/dose IV over 7 wk of age; reduce if combined with succinylcholine (Harriet Lane 24e p.1271). Ventilation required.",
 "doseBasis": "per-dose",
 "label": "PER DOSE — infant over 7 wk / child / adolescent initial dose (HL)",
 "minAgeMonths": 1.75, "minAgeExclusive": true
}
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "arrhythmias",
   "rash",
   "bronchospasm"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1271 (Vecuronium Bromide monograph)"
 },
 {
  "id": "f-vigabatrin-syrup",
  "name": "Vigabatrin",
  "drugClass": "Anticonvulsant",
  "category": "syrup",
  "indications": ["Infantile spasms", "Refractory focal seizures (adjunctive)"],
  "contraindications": [],
  "dosing": [
   {
    "value": 500,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Twice daily",
    "maxDose": "6000 mg/day",
    "notes": "500 mg PO twice daily is the 17 yr-and-over/adult starting dose. Children 2-16 yr use the weight table; infantile spasms are weight-based. Vision monitoring required. Confirm indication and organ function in the current formulary before prescribing.",
    "maxDailyDose_num": 6000,
    "doseBasis": "fixed",
    "label": "Adjunctive seizures \u2014 17 yr and over starting dose",
    "minAgeMonths": 204
   },
   {
 "min": 25,
 "max": 50,
 "unit": "mg/kg",
 "perKg": true,
 "route": "Oral",
 "notes": "Harriet Lane vigabatrin (p.1271): infantile spasms titration in mg/kg/day divided BID up to max 150 mg/kg/day. A 25-50 mg/kg single-figure row misstates the basis; not calculable. Specialist use, vision monitoring.",
 "doseBasis": "non-calculable",
 "label": "UNVERIFIED basis — HL vigabatrin figures are mg/kg/DAY divided BID (titration increments), not a single dose",
 "calculable": false
}
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "In children",
   "Adults include rash, weight gain, gastrointestinal disturbances, arthralgia, visual disturbances, vertigo, sedation, headache, confusion",
   "Upper respiratory infections"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1271 (Vigabatrin monograph)"
 },
 {
  "id": "f-vitamin-e-tocopherol-syrup",
  "name": "Vitamin E/ -tocopherol",
  "drugClass": "Vitamin, fat soluble A/",
  "category": "syrup",
  "indications": ["Vitamin E deficiency / supplementation"],
  "contraindications": [],
  "dosing": [
   {
    "min": 6,
    "max": 14,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "6–14 mg Oral, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "Age-banded RDA/supplementation (see notes)", "calculable": false }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Levels closely and use water-miscible form (especially with malabsorption)"
  ],
  "adverseReactions": [
   "Gastrointestinal distress, rash, headache, gonadal dysfunction, decreased serum thyroxine",
   "Triiodothyronine",
   "Blurred vision"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1274 (Vitamin E monograph)"
 },
  {
  "id": "f-voriconazole-syrup",
  "name": "Voriconazole",
  "drugClass": "Antifungal, triazole",
  "category": "syrup",
  "indications": ["Invasive aspergillosis and other serious fungal infections", "Candidaemia (maintenance row in monograph)"],
  "contraindications": [],
  "dosing": [
   {
    "value": 9,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "IV",
    "frequency": "Every 12 hours x 2 doses",
    "doseBasis": "per-dose",
    "label": "Loading IV — age 2-12 yr, or 12-14 yr under 50 kg — HL states no mg maximum — no structured cap",
    "minAgeMonths": 24,
    "maxAgeMonths": 180,
    "maxAgeExclusive": true,
    "maxWeightKg": 50,
    "maxWeightExclusive": true,
    "notes": "Loading 9 mg/kg/dose IV every 12 hours x 2 doses, then maintenance. Applies at 2-12 yr (any weight under 50 kg here) and 12-14 yr only if under 50 kg; at 50 kg and over use the adult-regimen rows. TDM required. Note: at 45-49 kg this child-regimen loading dose (405-441 mg) exceeds the 400 mg adult-regimen cap; the monograph states no cap for the child 9 mg/kg load, so none is applied here — specialist/TDM decision."
   },
   {
    "value": 8,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "IV",
    "frequency": "Every 12 hours",
    "doseBasis": "per-dose",
    "label": "Maintenance IV — age 2-12 yr, or 12-14 yr under 50 kg — HL states no mg maximum — no structured cap",
    "minAgeMonths": 24,
    "maxAgeMonths": 180,
    "maxAgeExclusive": true,
    "maxWeightKg": 50,
    "maxWeightExclusive": true,
    "notes": "Maintenance 8 mg/kg/dose IV every 12 hours; adjust by levels. At 12-14 yr and 50 kg or over use the adult-regimen rows. TDM required."
   },
   {
    "value": 9,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "Oral",
    "frequency": "Every 12 hours",
    "doseBasis": "per-dose",
    "label": "Maintenance oral — age 2-12 yr, or 12-14 yr under 50 kg",
    "minAgeMonths": 24,
    "maxAgeMonths": 180,
    "maxAgeExclusive": true,
    "maxWeightKg": 50,
    "maxWeightExclusive": true,
    "maxSingleDose_num": 350,
    "adultMaxDose_num": 350,
    "maxDose": "350 mg/dose",
    "notes": "Oral maintenance 9 mg/kg/dose every 12 hours, maximum 350 mg/dose; adjust by levels. At 12-14 yr and 50 kg or over use the adult oral rows."
   },
   {
    "value": 6,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "IV",
    "frequency": "Every 12 hours x 2 doses",
    "doseBasis": "per-dose",
    "label": "Loading IV — adult regimen, age 12 to under 15 yr and at least 50 kg",
    "minAgeMonths": 144,
    "maxAgeMonths": 180,
    "maxAgeExclusive": true,
    "minWeightKg": 50,
    "maxSingleDose_num": 400,
    "adultMaxDose_num": 400,
    "maxDose": "400 mg/dose",
    "notes": "Loading 6 mg/kg/dose IV every 12 hours x 2 doses, maximum 400 mg/dose. Adult regimen at 12 to under 15 yr only if 50 kg or over; under 50 kg use the 9 mg/kg loading row. TDM required."
   },
   {
    "value": 6,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "IV",
    "frequency": "Every 12 hours x 2 doses",
    "doseBasis": "per-dose",
    "label": "Loading IV — adult regimen, age 15 yr and over",
    "minAgeMonths": 180,
    "maxSingleDose_num": 400,
    "adultMaxDose_num": 400,
    "maxDose": "400 mg/dose",
    "notes": "Loading 6 mg/kg/dose IV every 12 hours x 2 doses, maximum 400 mg/dose. TDM required."
   },
   {
    "value": 4,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "IV",
    "frequency": "Every 12 hours",
    "doseBasis": "per-dose",
    "label": "Maintenance IV — adult regimen, age 12 to under 15 yr and at least 50 kg — HL states no mg maximum — no structured cap",
    "minAgeMonths": 144,
    "maxAgeMonths": 180,
    "maxAgeExclusive": true,
    "minWeightKg": 50,
    "notes": "Maintenance 4 mg/kg/dose IV every 12 hours (candidemia 3-4 mg/kg/dose); adjust by levels. Under 50 kg at this age use the 8 mg/kg maintenance row."
   },
   {
    "value": 4,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "IV",
    "frequency": "Every 12 hours",
    "doseBasis": "per-dose",
    "label": "Maintenance IV — adult regimen, age 15 yr and over — HL states no mg maximum — no structured cap",
    "minAgeMonths": 180,
    "notes": "Maintenance 4 mg/kg/dose IV every 12 hours (candidemia 3-4 mg/kg/dose); adjust by levels."
   },
   {
    "value": 100,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Every 12 hours",
    "doseBasis": "fixed",
    "label": "Maintenance oral — adult regimen, age 15 yr and over, under 40 kg",
    "minAgeMonths": 180,
    "maxWeightKg": 40,
    "maxWeightExclusive": true,
    "notes": "100 mg PO every 12 hours under 40 kg on the adult regimen (15 yr and over); adjust by levels."
   },
   {
    "value": 200,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Every 12 hours",
    "doseBasis": "fixed",
    "label": "Maintenance oral — adult regimen, age 12 to under 15 yr and at least 50 kg",
    "minAgeMonths": 144,
    "maxAgeMonths": 180,
    "maxAgeExclusive": true,
    "minWeightKg": 50,
    "notes": "200 mg PO every 12 hours at 12 to under 15 yr only if 50 kg or over; under 50 kg use the 9 mg/kg oral row. Adjust by levels."
   },
   {
    "value": 200,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Every 12 hours",
    "doseBasis": "fixed",
    "label": "Maintenance oral — adult regimen, age 15 yr and over, 40 kg and over",
    "minAgeMonths": 180,
    "minWeightKg": 40,
    "notes": "200 mg PO every 12 hours at 40 kg and over on the adult regimen (15 yr and over); adjust by levels."
   }
  ],
  "formulations": [
   "Tabs: 50, 200 mg; contains povidone",
   "Oral suspension: 40 mg/mL (75 mL); may contain sodium benzoate"
  ],
  "metabolism": "Specific CYP2C19 pharmacogenomic phenotype and use recommendation for children and adults are as follows: CYP2C19 Phenotype Pediatric Use Recommendation Adult Use Recommendation Ultrarapid metabolizer Use alternative medication a Use alternative medication a Rapid metabolizer Initiate with standard dosing with TDM b Use alternative medication a Intermediate metabolizer Initiate with standard dosing with TDM b Initiate with standard dosing with TDM b Poor metabolizer Use alternative medication a ; if voriconazole must be used, use a lower dose with TDM b Use alternative medication a ; if voriconazole must be used, use a lower dose with TDM b a Alternative medication should not be dependent on CYP2C19 metabolism and may include agents such as isavuco- nazole, liposomal amphotericin B, and posaconazole.",
  "excretion": "",
  "monitoring": [
   "Monitor trough level and adjust dose accordingly"
  ],
  "adverseReactions": [
   "Gastrointestinal disturbances, fever, headache, hepatic abnormalities, photosensitivity (higher incidence in children",
   "Avoid direct sunlight",
   "Use protective measures), rash (6%)",
   "Visual disturbances (30%)"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1275 (Voriconazole monograph)"
 },
 {
  "id": "f-warfarin-tablet",
  "name": "Warfarin",
  "drugClass": "Anticoagulant",
  "category": "tablet",
  "indications": ["Venous thromboembolism treatment/prophylaxis (anticoagulation, INR-guided)"],
  "contraindications": [
   "Severe liver or kidney disease, uncontrolled bleeding, gastrointestinal ulcers",
   "Malignant hypertension"
  ],
  "dosing": [
   {
    "value": 0.2,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "Oral",
    "frequency": "Once (loading, day 1)",
    "label": "Loading dose — infant/child 1 mo and over, baseline INR ≤1.3 (HL)",
   "minAgeMonths": 1,
    "maxDose": "7.5 mg/dose",
    "maxSingleDose_num": 7.5,
    "notes": "Loading dose \u2014 baseline INR \u22641.3. 0.2 mg/kg/dose Oral, Once (loading, day 1). Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "adultMaxDose_num": 7.5,
    "doseBasis": "per-dose"
   }
  ],
  "metabolism": "dose: 7.5 mg/dose Liver dysfunction, baseline INR >1.3, cardiopulmonary bypass within previous 10 days, NPO status/poor nutrition, receiving broad-spectrum antibiotics, receiving medications that significantly inhibit cytochrome P-450 (CYP) 2C9, or slow metabolizers of warfarin (see remarks): 0.05\u20130.1 mg/kg/dose PO; max.",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1277 (Warfarin monograph)"
 },
 {
  "id": "f-zidovudine-syrup",
  "name": "Zidovudine",
  "drugClass": "agent, nucleoside analogue reverse transcriptase inhibitor",
  "category": "ivInfusion",
  "indications": ["HIV infection (combination antiretroviral therapy)", "Perinatal HIV prophylaxis (monograph use)"],
  "contraindications": [],
  "dosing": [
   {
    "value": 2,
    "unit": "mg",
    "perKg": false,
    "route": "IV",
    "frequency": "Every 12 hours",
    "notes": "Zidovudine dosing is weight/BSA-banded by age and indication. A fixed 2 mg IV figure is not a paediatric dose \u2014 use the HIV protocol table. Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Weight/BSA-banded antiretroviral \u2014 fixed 2 mg figure is not a dose",
    "calculable": false
   }
  ],
  "formulations": [
   "Caps: 100 mg",
   "Tabs: 300 mg Oral syrup: 50 mg/5 mL (240 mL); contains 0.2% sodium benzoate"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Allergic reactions in latex-sensitive individuals"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1279 (Zidovudine monograph)"
 },
   {
  "id": "f-zinc-salts-systemic-tablet",
  "name": "Zinc Salts, Systemic",
  "drugClass": "Trace mineral A/",
  "category": "tablet",
  "indications": ["Zinc deficiency", "Wilson disease"],
  "contraindications": [],
  "dosing": [
 {
  "min": 0.5,
  "max": 2,
  "unit": "mg elemental Zn/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Once daily to three times daily (divided)",
  "doseBasis": "per-day",
  "label": "Zinc deficiency — infant/child 1 mo and over (adult dosing differs) (daily total, elemental zinc)",
  "notes": "Daily total 0.5-2 mg elemental zinc/kg/day PO divided once daily to TID. Figures are elemental zinc, not zinc salt weight. Confirm indication and organ function in the current formulary before prescribing. Capped at 150 mg elemental zinc/day (adult deficiency dosing is 25-50 mg/dose three times daily); uncapped weight-based figures above that are not displayed. Maximum: 150 mg elemental Zn/day.",
  "maxDailyDose_num": 150,
  "maxDose": "150 mg/day",
  "minAgeMonths": 1
 },
 {
  "value": 75,
  "unit": "mg elemental Zn/day",
  "perKg": false,
  "route": "Oral",
  "frequency": "Divided three times daily",
  "doseBasis": "per-day",
  "label": "Wilson disease — age 5 to under 10 yr (daily total, divided TID)",
  "minAgeMonths": 60,
  "maxAgeMonths": 120,
  "maxAgeExclusive": true,
  "notes": "75 mg elemental zinc per DAY divided TID (25 mg/dose) for Wilson disease at 5 to under 10 yr — not 75 mg per dose. Confirm indication and organ function in the current formulary before prescribing."
 },
 {
  "min": 75,
  "max": 150,
  "unit": "mg elemental Zn/day",
  "perKg": false,
  "route": "Oral",
  "frequency": "Divided three times daily",
  "doseBasis": "per-day",
  "label": "Wilson disease — age 10 yr and over (daily total, divided TID)",
  "minAgeMonths": 120,
  "notes": "75-150 mg elemental zinc per DAY divided TID for Wilson disease at 10 yr and over — not per dose. Confirm indication and organ function in the current formulary before prescribing."
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1281 (Zinc Salts, Systemic monograph)"
 },
 {
  "id": "f-zolmitriptan-tablet",
  "name": "Zolmitriptan",
  "drugClass": "Antimigraine agent, selective serotonin agonist",
  "category": "tablet",
  "indications": ["Acute migraine (nasal row in adolescents)"],
  "contraindications": [
   "ischemic bowel disease",
   "ischemic coronary artery disease",
   "uncontrolled hypertension",
   "peripheral vascular disease"
  ],
  "dosing": [
   {
    "value": 2.5,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Daily",
    "notes": "2.5 mg Oral, Daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "fixed"
   , "label": "Nasal — age 12 yr and over (oral efficacy not established in adolescents)", "minAgeMonths": 144 }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "For all dosage forms, unless otherwise indicated, include nausea, taste alteration (nasal route), xerostomia, dizziness, hyperesthesia (nasal route), paresthesia, somnolence, sensation of hot",
   "Cold, throat pain",
   "Asthenia (oral route)"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1282 (Zolmitriptan monograph)"
 },
  {
  "id": "f-zonisamide-syrup",
  "name": "Zonisamide",
  "drugClass": "Anticonvulsant",
  "category": "syrup",
  "indications": ["Focal seizures (adjunctive/monotherapy by age band)"],
  "contraindications": [
   "Patients allergic to sulfonamides (may result in stevens-johnson syndrome or toxic epidermal necrolysis)"
  ],
  "dosing": [
 {
  "route": "Oral",
  "frequency": "Divided twice daily",
  "unit": "mg/kg/day",
  "perKg": true,
  "min": 1,
  "max": 2,
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant/child 1 mo to under 5 yr, starting dose divided BID (HL)",
  "maxAgeMonths": 60,
  "maxAgeExclusive": true,
  "notes": "Start 1-2 mg/kg/day PO divided BID under 5 yr; increase by 0.5-1 mg/kg/day every 2 weeks to usual 5-8 mg/kg/day divided BID. Daily total, not a single dose.",
  "minAgeMonths": 1
 },
 {
  "route": "Oral",
  "frequency": "Once daily to twice daily",
  "unit": "mg/kg/day",
  "perKg": true,
  "min": 0.5,
  "max": 1,
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — starting dose, age 5 to under 16 yr",
  "minAgeMonths": 60,
  "maxAgeMonths": 192,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 500,
  "maxDose": "500 mg/day",
  "notes": "Start 0.5-1 mg/kg/day PO once daily-BID at 5 to under 16 yr; increase every 2 weeks to usual 5-8 mg/kg/day. Suggested maximum 12 mg/kg/day or 500 mg/day, whichever is less. Daily total, not a single dose."
 }
],
  "formulations": [
   "Zonegran, Zonisade, and generics Anticonvulsant C 3 Yes Yes No Caps: Zonegran: 25, 100 mg Generics: 25, 50, 100 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Have been seen at levels >30 mg/l"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1283 (Zonisamide monograph)"
 }
];
