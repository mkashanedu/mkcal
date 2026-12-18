// Formulary entries derived from Harriet Lane 24e Chapter 31 — audit-fixed 2026-12-12 (Domain A).
// Parser artefacts/garbage entries removed; routes, caps (structured, with basis),
// per-dose vs per-day basis and BSA/weight-band containment corrected. Notes rewritten
// in own words. Route field is authoritative where the 5-value formulary category
// cannot express topical/ophthalmic/intranasal products.
import type { FormularyDrug } from './formularyData';
export const HL_NEW_DRUGS_3: FormularyDrug[] = [
 {
  "id": "f-ketorolac-tablet",
  "name": "Ketorolac",
  "drugClass": "Acular LS, Acuvail",
  "category": "tablet",
  "indications": ["Analgesia \u2014 oral tablet rows; IM/IV row is NOT a tablet dose", "Ophthalmic eye-drop rows are NOT tablet doses"],
  "contraindications": [],
  "dosing": [
 {
  "value": 0.5,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IM/IV",
  "frequency": "Every 6-8 hours PRN (systemic use max 3-5 days)",
  "notes": "Child IM/IV 0.5 mg/kg/dose Q6-8 hr, max 30 mg/dose and 120 mg/day (Harriet Lane 24e p.1060). Short-term use only; avoid in neonates/young infants.",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child IM/IV analgesia (HL; age/duration limits in notes; NOT a tablet dose) (age: at least 2 yr)",
  "minAgeMonths": 24,
  "maxSingleDose_num": 30,
  "maxDailyDose_num": 120
 },
 {
  "value": 1,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 4-6 hours PRN (systemic use max 3-5 days)",
  "notes": "Age 2-16 yr PO 1 mg/kg/dose Q4-6 hr, max 10 mg/dose and 40 mg/day (Harriet Lane 24e p.1060).",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child 2-16 yr oral analgesia (HL, limited data)",
  "minAgeMonths": 24,
  "maxAgeMonths": 204, "maxAgeExclusive": true,
  "maxSingleDose_num": 10,
  "maxDailyDose_num": 40
 },
 {
  "value": 10,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Every 4-6 hours PRN (systemic use max 3-5 days)",
  "notes": "HL oral ketorolac over 16 yr and adult (encoded from 17 yr so the 2-16 yr weight-based row covers through the 16th year without overlap): 10 mg PO Q4-6 hr PRN, max 40 mg/day; systemic use not to exceed 3-5 days (Harriet Lane 24e p.1060).", "maxDailyDose_num": 40, "maxDose": "40 mg/day",
  "doseBasis": "fixed",
  "label": "Oral — age 17 yr and over/adult (HL over 16 yr; through age 16 yr use the weight-based row, max 10 mg/dose)",
  "minAgeMonths": 204
 },
{"value": 1, "unit": "drop/dose", "perKg": false, "doseBasis": "fixed", "maxSingleDose_num": 1, "maxDailyDose_num": 4, "route": "Ophthalmic 0.5% (affected eye)", "frequency": "Four times daily, starting 24 hr after surgery x 2 wk", "label": "PER DOSE \u2014 age 2 yr and over, postoperative cataract surgery ophthalmic 0.5% (HL; NOT a tablet dose)", "minAgeMonths": 24, "notes": "HL postoperative cataract surgery, 2 yr and over/adult (0.5%): 1 drop in each affected eye QID starting 24 hr after surgery x 2 wk (p.1060). Ophthalmic preparation only \u2014 not systemic ketorolac."},
{"value": 1, "unit": "drop/dose", "perKg": false, "doseBasis": "fixed", "maxSingleDose_num": 1, "maxDailyDose_num": 4, "route": "Ophthalmic 0.4% (affected eye)", "frequency": "Four times daily PRN, up to 4 days after surgery", "label": "PER DOSE \u2014 age 3 yr and over, postoperative corneal refractive surgery ophthalmic 0.4% (HL; NOT a tablet dose)", "minAgeMonths": 36, "notes": "HL postoperative corneal refractive surgery, 3 yr and over/adult (0.4%): 1 drop in each affected eye QID PRN for up to 4 days after surgery (p.1060). Ophthalmic preparation only \u2014 not systemic ketorolac."},
{"value": 1, "unit": "drop/dose", "perKg": false, "doseBasis": "fixed", "maxSingleDose_num": 1, "maxDailyDose_num": 4, "route": "Ophthalmic 0.5% (each eye)", "frequency": "Four times daily", "label": "PER DOSE \u2014 age 2 yr and over, seasonal allergic conjunctivitis ophthalmic 0.5% (HL; NOT a tablet dose)", "minAgeMonths": 24, "notes": "HL seasonal allergic conjunctivitis, 2 yr and over/adult (0.5%): 1 drop in each eye QID (p.1060). Ophthalmic preparation only \u2014 not systemic ketorolac."}
],
  "formulations": [
   "Injection: 15 mg/mL (1 mL), 30 mg/mL (1, 2 mL); contains 10% alcohol and tromethamine; some preparations may be preservative free"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Gi bleeding, nausea, dyspepsia, drowsiness, decreased platelet function",
   "Interstitial nephritis"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1060 (Ketorolac monograph)"
 },
 {
  "id": "f-lacosamide-syrup",
  "name": "Lacosamide",
  "drugClass": "Anticonvulsant",
  "category": "syrup",
  "indications": ["Focal (partial-onset) seizures"],
  "contraindications": [],
  "dosing": [
 {
  "value": 1,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "Oral",
  "frequency": "Twice daily",
  "notes": "Initial PO 1 mg/kg/dose BID in the under-30 kg bands; titration/maintenance by weight table (Harriet Lane 24e p.1062).",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child under 30 kg initial oral dose BID (HL weight table; confirm band) (age: at least 1 yr)",
  "minAgeMonths": 12,
  "maxWeightKg": 30,
  "maxWeightExclusive": true
 },
 {
  "value": 0.66,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV",
  "frequency": "Three times daily",
  "notes": "Under 6 kg initial IV 0.66 mg/kg/dose TID; other weight bands use BID dosing (Harriet Lane 24e p.1062). Confirm weight band.",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child under 6 kg initial IV dose TID (HL weight table; weight band bounds the dose, HL states no mg maximum — no structured cap) (age: at least 1 mo)",
  "minAgeMonths": 1,
  "maxWeightKg": 6,
  "maxWeightExclusive": true
 }
],
  "formulations": [
   "Oral solution: Vimpat and generics: 10 mg/mL (200 mL); contains aspartame, parabens, and propylene glycol",
   "Tabs: Vimpat and generics: 50, 100, 150, 200 mg Extended-released caps (Motpoly XR): 100, 150, 200 mg; for Q24 hr dosing"
  ],
  "metabolism": "",
  "excretion": "FORMULARY Chapter 31 L 1063 undergoes 95% renal excretion; a reduction of 25% of the maximum dosage is recommended for adult and pediatric patients with severe renal impairment (CrCl <30 mL/ min and ESRD), or with mild/moderate hepatic impairment.",
  "monitoring": [
   "For suicidal behavior and ideation"
  ],
  "adverseReactions": [
   "In adults include diplopia, headache, dizziness",
   "Nausea"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1062 (Lacosamide monograph)"
 },
 {
  "id": "f-lamivudine-syrup",
  "name": "Lamivudine",
  "drugClass": "agent, nucleoside analogue reverse transcriptase inhibitor",
  "category": "syrup",
  "indications": ["HIV infection (combination antiretroviral therapy)", "Hepatitis B (monograph use)"],
  "contraindications": [],
  "dosing": [
   {
 "value": 2,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "Oral",
 "frequency": "Twice daily",
 "notes": "Neonate at least 32 wk gestation: 2 mg/kg/dose PO BID from birth, increase to 4 mg/kg/dose BID at 4 wk, in combination therapy (Harriet Lane 24e p.1064). Not a once-daily dose.",
 "doseBasis": "per-dose",
 "label": "PER DOSE — neonate at least 32 wk gestation, HIV combination therapy BID (HL; frequency corrected)",
 "maxAgeMonths": 1, "maxAgeExclusive": true
}
  ],
  "formulations": [
   "Tabs: Epivir and generics: 150, 300 mg Generics (previously available as Epivir-HBV): 100 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "headache",
   "fatigue",
   "GI disturbances",
   "rash",
   "myalgia/arthralgia"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1064 (Lamivudine monograph)"
 },
 {
  "id": "f-lamotrigine-syrup",
  "name": "Lamotrigine",
  "drugClass": "Anticonvulsant",
  "category": "syrup",
  "indications": ["Epilepsy — focal/generalised seizures (maintenance rows)", "Bipolar disorder (monograph use)"],
  "contraindications": [],
  "dosing": [
   {
    "min": 4.5,
    "max": 7.5,
    "unit": "mg/kg/day",
    "perKg": true,
    "route": "Oral",
    "frequency": "Every 12 hours",
    "label": "Maintenance child 2-12 yr with AEDs other than enzyme inducers or valproate (daily total, HL)",
   "minAgeMonths": 24,
   "maxAgeMonths": 156, "maxAgeExclusive": true,
   "maxDailyDose_num": 300,
    "notes": "HL child 2-12 yr maintenance with AEDs other than enzyme inducers or valproate: 4.5-7.5 mg/kg/day PO divided every 12 hours, max 300 mg/day, after slow titration (weeks 1-2 0.3, weeks 3-4 0.6 mg/kg/day); enzyme-inducer and valproate regimens are the rows below (p.1066). Daily total, not a single dose. Rash/Stevens-Johnson precautions.",
    "doseBasis": "per-day"
   },
            {
                "min": 5, "max": 15, "unit": "mg/kg/day", "perKg": true, "route": "Oral",
                "frequency": "Every 12 hours",
                "label": "Maintenance child 2-12 yr with enzyme-inducing AEDs without valproate (daily total, HL; max 400 mg/day)",
                "minAgeMonths": 24, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDose_num": 400,
                "notes": "HL child 2-12 yr adjunctive therapy with enzyme-inducing AEDs without valproic acid: weeks 1-2 0.6 mg/kg/day divided BID, weeks 3-4 1.2 mg/kg/day divided BID, usual maintenance over week 4 is 5-15 mg/kg/day divided BID, max 400 mg/day (p.1066). Daily total after slow titration, not a starting dose. Rash/Stevens-Johnson precautions.",
                "doseBasis": "per-day"
            },
            {
                "min": 1, "max": 5, "unit": "mg/kg/day", "perKg": true, "route": "Oral",
                "frequency": "Once daily to twice daily",
                "label": "Maintenance child 2-12 yr with AEDs with valproate (daily total, HL; max 200 mg/day)",
                "minAgeMonths": 24, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDose_num": 200,
                "notes": "HL child 2-12 yr adjunctive therapy with valproic acid: weight-banded weeks 1-4 titration in monograph, usual maintenance 1-5 mg/kg/day divided once daily-BID, max 200 mg/day; with valproic acid alone usual maintenance 1-3 mg/kg/day (p.1066-1067). Daily total after slow titration, not a starting dose. Rash/Stevens-Johnson precautions.",
                "doseBasis": "per-day"
            },
            {
                "min": 225, "max": 375, "unit": "mg/day", "perKg": false, "route": "Oral",
                "frequency": "Twice daily",
                "label": "Maintenance adolescent/adult 13 yr and over with AEDs other than enzyme inducers or valproate (daily total, HL over-12-yr band)",
                "minAgeMonths": 156, "maxDailyDose_num": 375,
                "notes": "HL over-12-yr adjunctive therapy with AEDs other than enzyme inducers or valproic acid: weeks 1-2 25 mg once daily, weeks 3-4 50 mg once daily, usual maintenance over week 4 is 225-375 mg/day divided BID (p.1067). Daily total after slow titration, not a starting dose.",
                "doseBasis": "per-day"
            },
            {
                "min": 300, "max": 500, "unit": "mg/day", "perKg": false, "route": "Oral",
                "frequency": "Twice daily",
                "label": "Maintenance adolescent/adult 13 yr and over with enzyme-inducing AEDs without valproate (daily total, HL over-12-yr band)",
                "minAgeMonths": 156, "maxDailyDose_num": 500,
                "notes": "HL over-12-yr adjunctive therapy with enzyme-inducing AEDs without valproic acid: weeks 1-2 50 mg once daily, weeks 3-4 50 mg BID, usual maintenance over week 4 is 300-500 mg/day divided BID; doses to 700 mg/day have been used, specialist only, not calculated here (p.1067). Daily total after slow titration.",
                "doseBasis": "per-day"
            },
            {
                "min": 100, "max": 400, "unit": "mg/day", "perKg": false, "route": "Oral",
                "frequency": "Once daily to twice daily",
                "label": "Maintenance adolescent/adult 13 yr and over with AEDs with valproate (daily total, HL over-12-yr band)",
                "minAgeMonths": 156, "maxDailyDose_num": 400,
                "notes": "HL over-12-yr adjunctive therapy with valproic acid: weeks 1-2 25 mg every other day, weeks 3-4 25 mg once daily, usual maintenance over week 4 is 100-400 mg/day divided once daily-BID; with valproic acid alone usual maintenance 100-200 mg/day (p.1067). Daily total after slow titration.",
                "doseBasis": "per-day"
            }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1065 (Lamotrigine monograph)"
 },
 {
  "id": "f-lansoprazole-syrup",
  "name": "Lansoprazole",
  "drugClass": "Gastric acid pump inhibitor",
  "category": "syrup",
  "indications": ["Gastro-oesophageal reflux disease", "Erosive oesophagitis"],
  "contraindications": [],
  "dosing": [
{"route": "Oral", "frequency": "Once daily to twice daily", "unit": "mg/kg/day", "perKg": true, "min": 0.5, "max": 1.5, "doseBasis": "non-calculable", "calculable": false, "label": "DAILY TOTAL — neonate 1 mo and under, limited data (not recommended in preterm; specialist, not calculable)", "maxAgeMonths": 1, "notes": "HL neonate (limited data, not recommended in preterm neonates): 0.5-1.5 mg/kg/24 hr PO divided once daily-BID (Harriet Lane 24e p.1070). Specialist only - not calculated here."},
{"route": "Oral", "frequency": "Once daily to twice daily", "unit": "mg/kg/day", "perKg": true, "min": 1, "max": 2, "doseBasis": "per-day", "label": "DAILY TOTAL — infant 1 mo to under 12 mo, GERD/erosive oesophagitis divided once daily-BID (HL; HL states no mg maximum for this infant band — no structured cap; NOT a single dose)", "minAgeMonths": 1, "maxAgeMonths": 12, "maxAgeExclusive": true, "notes": "HL infant short-term GERD/erosive oesophagitis: 1-2 mg/kg/24 hr PO divided once daily-BID (Harriet Lane 24e p.1070). HL states no infant maximum - the 30 mg/day cap belongs to the child 1-11 yr row below and is not applied here. Alternative fixed dosing at 3 mo and over: 15 mg/24 hr divided once daily-BID. Daily total, not a single dose."},
{"route": "Oral", "frequency": "Once daily to twice daily", "unit": "mg/kg/day", "perKg": true, "min": 0.7, "max": 3, "doseBasis": "per-day", "label": "DAILY TOTAL — child 1-11 yr, GERD/erosive oesophagitis divided once daily-BID (HL; max 30 mg/day; NOT a single dose)", "minAgeMonths": 12, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxDailyDose_num": 30, "maxDose": "30 mg/day", "notes": "HL child 1-11 yr: 0.7-3 mg/kg/24 hr PO divided once daily-BID, max 30 mg/24 hr (Harriet Lane 24e p.1070). Fixed alternative: 30 kg and under 15 mg once daily, over 30 kg 30 mg once daily; may increase to 30 mg BID after at least 2 wk without response. Daily total, not a single dose."},
{"route": "Oral", "frequency": "Once daily", "unit": "mg", "perKg": false, "value": 15, "doseBasis": "fixed", "maxSingleDose_num": 15, "maxDailyDose_num": 15, "maxDose": "15 mg/day", "label": "GERD — adolescent/adult 12 yr and over, 15 mg once daily (HL)", "minAgeMonths": 144, "notes": "HL 12 yr-adult GERD: 15 mg PO once daily for up to 8 wk (Harriet Lane 24e p.1070). Erosive oesophagitis is 30 mg once daily - see next row."},
{"route": "Oral", "frequency": "Once daily", "unit": "mg", "perKg": false, "value": 30, "doseBasis": "fixed", "maxSingleDose_num": 30, "maxDailyDose_num": 30, "maxDose": "30 mg/day", "label": "Erosive oesophagitis — adolescent/adult 12 yr and over, 30 mg once daily (HL)", "minAgeMonths": 144, "notes": "HL 12 yr-adult erosive oesophagitis: 30 mg PO once daily x 8-16 wk, maintenance 15 mg once daily (Harriet Lane 24e p.1070)."}
],
  "metabolism": "Ultrarapid metabolizers of CYP2C19 may experience reduced efficacy and may require a 4-fold higher dosage.",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Gi discomfort, headache, fatigue, rash",
   "Taste perversion"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1070 (Lansoprazole monograph)"
 },
 {
  "id": "f-letermovir-tablet",
  "name": "Letermovir",
  "drugClass": "Prevymis Antiviral agent",
  "category": "ivInfusion",
  "indications": ["CMV prophylaxis after haematopoietic stem-cell transplant"],
  "contraindications": [],
  "dosing": [
                {
                    "value": 480,
                    "unit": "mg",
                    "perKg": false,
                    "route": "IV/PO",
                    "frequency": "Once daily",
                    "notes": "HL HSCT CMV prophylaxis: start between day 0-28 post-transplant, continue through day 100 (through day 200 if at risk of late CMV disease). 480 mg IV/PO once daily at 30 kg and over (3 to under 12 yr weight table below 30 kg: 6-<7.5 kg 80 mg PO/40 mg IV; 7.5-<15 kg 120/60; 15-<30 kg 240/120; 12-18 yr and adult 30 kg and over 480 mg). Reduce dose by 50% with cyclosporine (ciclosporin). Kidney-transplant prophylaxis is a different band: 12 yr and over and 40 kg and over, 480 mg once daily started day 0-7 and given through day 200, also halved with cyclosporine (Harriet Lane 24e p.1071).",
                    "doseBasis": "fixed",
                    "maxSingleDose_num": 480, "maxDailyDose_num": 480, "maxDose": "480 mg/day", "label": "CMV prophylaxis HSCT — age 3 yr and over and 30 kg and over, once daily (HL)",
                    "minAgeMonths": 36,
                    "minWeightKg": 30
                }
            ],
  "formulations": [
   "Injection: 20 mg/mL (12, 24 mL); contains hydroxypropyl betadex, preservative free"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Nausea, vomiting, diarrhea, abdominal pain, peripheral edema, headache, cough",
   "Fatigue"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1071 (Letermovir monograph)"
 },
 {
  "id": "f-levofloxacin-syrup",
  "name": "Levofloxacin",
  "drugClass": "Antibiotic, quinolone",
  "category": "syrup",
  "indications": ["Bacterial infections (susceptible organisms)"],
  "contraindications": [
   "Hypersensitivity to other quinolones"
  ],
  "dosing": [
   {
    "route": "IV/Oral",
    "frequency": "Every 12 hours",
    "unit": "mg/kg/dose",
    "perKg": true,
    "value": 10,
    "label": "Child 6 months to under 5 yr, systemic (HL; max 500 mg/day)",
    "notes": "10 mg/kg/dose IV/PO every 12 hours; maximum 500 mg/day. Systemic dose \u2014 ophthalmic drops are a separate preparation. Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "per-dose",
    "minAgeMonths": 6,
    "maxAgeMonths": 60,
    "maxAgeExclusive": true,
    "maxDailyDose_num": 500,
    "maxDose": "500 mg/day"
   },
   {
    "route": "IV/Oral",
    "frequency": "Once daily",
    "unit": "mg/kg/dose",
    "perKg": true,
    "value": 10,
    "label": "Child 5 yr and over, systemic (HL; max 750 mg/day)",
    "notes": "10 mg/kg/dose IV/PO once daily; maximum 750 mg/day. Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "per-dose",
    "minAgeMonths": 60,
    "maxDailyDose_num": 750,
    "maxDose": "750 mg/day"
   }
  ],
  "formulations": [
   "Tabs: 250, 500, 750 mg",
   "Oral solution: 25 mg/mL (100, 200, 480 mL)"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "GI disturbances",
   "headache",
   "blurred vision with the ophthalmic solution"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1074 (Levofloxacin monograph)"
 },
 {
  "id": "f-lidocaine-and-prilocaine-tablet",
  "name": "Lidocaine and Prilocaine",
  "drugClass": "Topical analgesic (EMLA)",
  "category": "topical",
  "indications": [
   "Topical anaesthesia of intact skin before painful procedures"
  ],
  "contraindications": [],
  "dosing": [
   {
    "route": "Topical (intact skin, occlusive dressing)",
    "unit": "g",
    "perKg": false,
    "min": 1,
    "max": 2,
    "label": "EMLA cream \u2014 TOPICAL ONLY, never IM/IV",
    "notes": "Lidocaine 2.5% + prilocaine 2.5% cream on intact skin under occlusion (about 60 min). Typical 1-2 g/site, but the MAXIMUM total (all sites) is age/weight-banded: birth-<3 mo or <5 kg: 1 g; 3-12 mo and >5-10 kg: 2 g; 1-6 yr and >10 kg: 10 g; 7-12 yr and >20 kg: 20 g, with matching area/time limits. Neonate <37 wk gestation: 0.5 g/site. Never inject. Methaemoglobinaemia risk \u2014 caution under 12 mo with methaemoglobin-inducing drugs and in G6PD deficiency. Confirm indication and organ function in the current formulary before prescribing.",
    "calculable": false,
    "doseBasis": "non-calculable"
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1078 (Lidocaine and Prilocaine monograph)"
 },
 {
  "id": "f-liraglutide-tablet",
  "name": "Liraglutide",
  "drugClass": "agent, glucagon-like peptide-1 (GLP-1) receptor agonist",
  "category": "tablet",
  "indications": ["Type 2 diabetes mellitus", "Weight management (monograph use)"],
  "contraindications": [
   "patients with a family history of medullary thyroid carcinoma and in patients with multiple endocrine neoplasia syndrome type 2"
  ],
  "dosing": [
 {
  "value": 0.6,
  "unit": "mg",
  "perKg": false,
  "route": "SC",
  "frequency": "Once daily x 1 week, then weekly titration (see notes)",
  "doseBasis": "fixed",
  "maxSingleDose_num": 0.6, "maxDailyDose_num": 0.6, "maxDose": "0.6 mg/day", "label": "Starting dose — age 10 yr and over, type 2 diabetes 0.6 mg once daily x 1 wk (HL; titrate weekly, max 1.8 mg/day; weight-management band starts 12 yr, see notes)",
  "minAgeMonths": 120,
  "notes": "HL type 2 diabetes child 10 yr and over/adolescent: start 0.6 mg SC once daily x 1 week, increase by 0.6 mg weekly as needed to max 1.8 mg/day. Chronic weight management is a different band: 12 yr and over start 0.6 mg once daily, weekly 0.6 mg increments to target 3 mg once daily (p.1080). Specialist titration."
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Hypoglycemia, constipation, diarrhea, nausea, vomiting, indigestion",
   "Headache"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1080 (Liraglutide monograph)"
 },
 {
  "id": "f-lisdexamfetamine-tablet",
  "name": "Lisdexamfetamine",
  "drugClass": "CNS stimulant",
  "category": "tablet",
  "indications": [
   "Attention-deficit/hyperactivity disorder"
  ],
  "contraindications": [
   "amphetamine or sympathomimetic hypersensitivity, symptomatic cardiovascular disease, moderate/severe hypertension, hyperthyroidism, glaucoma, agitated states, drug/alcohol abuse history, and MAO inhibitors (concurrent or use within 14 days)"
  ],
  "dosing": [
   {"min": 20, "max": 30, "unit": "mg/day", "perKg": false, "route": "Oral", "frequency": "Once daily in the morning (QAM); increase by 10-20 mg/day at weekly intervals if needed", "doseBasis": "fixed", "label": "ADHD starting dose — age 6 yr and over, once daily QAM (HL; max 70 mg/day)", "notes": "HL ADHD: child 6 yr and over start 20-30 mg PO QAM (adult start 30 mg); may increase by 10-20 mg/24 hr at weekly intervals up to a maximum of 70 mg/24 hr (p.1081). Renal maxima are lower: GFR 15 to under 30 max 50 mg/day; GFR under 15 or ESRD on haemodialysis max 30 mg/day. Morning dosing only — insomnia/appetite suppression.", "minAgeMonths": 72, "maxSingleDose_num": 70, "maxDailyDose_num": 70, "maxDose": "70 mg/day"}
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "insomnia",
   "irritability",
   "motor/verbal tics",
   "worsening of Tourette syndrome",
   "rash",
   "appetite suppression/weight loss",
   "growth suppression",
   "dizziness"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1081 (Lisdexamfetamine monograph)"
 },
 {
  "id": "f-lisinopril-syrup",
  "name": "Lisinopril",
  "drugClass": "Prinivil",
  "category": "syrup",
  "indications": ["Hypertension", "Heart failure / proteinuria (ACE-inhibitor monograph uses)"],
  "contraindications": [
   "hypersensitivity and history of angioedema with other ACE inhibitors and in combination with a neprilysin inhibitor (e.g., sacubitril)"
  ],
  "dosing": [
   {
 "min": 0.07,
 "max": 0.1,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "Oral",
 "frequency": "Once daily",
 "notes": "Age 6-17 yr start 0.07-0.1 mg/kg/dose PO once daily, max initial 5 mg/dose; titrate to max 0.61 mg/kg/day or 40 mg/day (Harriet Lane 24e p.1082).",
 "doseBasis": "per-dose",
 "label": "PER DOSE — child 6-17 yr hypertension starting dose (HL; under 6 yr limited data)",
 "minAgeMonths": 72,
 "maxAgeMonths": 216,
 "maxAgeExclusive": true,
 "maxSingleDose_num": 5
}
  ],
  "formulations": [
   "Tabs: 2.5, 5, 10, 20, 30, 40 mg Oral solution (Qbrelis): 1 mg/mL (150 mL); contains sodium benzoate"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1082 (Lisinopril monograph)"
 },
 {
  "id": "f-lithium-syrup",
  "name": "Lithium",
  "drugClass": "Eskalith",
  "category": "syrup",
  "indications": [
   "TID using extended-release tablets)"
  ],
  "contraindications": [
   "TID\u2013QID"
  ],
  "dosing": [
 {
  "min": 15,
  "max": 60,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Divided TID-QID",
  "notes": "Daily total — NOT a single dose. 15–60 mg/kg/day Oral, divided TID-QID. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child initial 15-60 mg/kg/day divided TID-QID with level monitoring; bipolar approval 7-17 yr in monograph remarks (p.1083).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 7 yr and over, initial immediate-release divided TID-QID (HL; specialist, level-guided; HL states no mg maximum for this child initial row — no structured cap; NOT a single dose)",
  "minAgeMonths": 84
 }
],
  "formulations": [
   "Tabs: 300 mg Extended-release tabs: 300 mg (Lithobid and generics), 450 mg Citrate salt:"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Neurologic toxicities because an encephalopathic syndrome followed by irreversible brain damage has been reported"
  ],
  "adverseReactions": [
   "goiter",
   "nephrogenic diabetes insipidus",
   "hypothyroidism",
   "arrhythmias",
   "or sedation at therapeutic doses"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1083 (Lithium monograph)"
 },
 {
  "id": "f-loperamide-syrup",
  "name": "Loperamide",
  "drugClass": "Antidiarrheal",
  "category": "syrup",
  "indications": ["Acute diarrhoea", "Chronic diarrhoea (limited-data row)"],
  "contraindications": [
   "Acute dysentery",
   "Acute ulcerative colitis",
   "Bacterial enterocolitis caused by salmonella, shigella, campylobacter",
   "Clostridium difficile"
  ],
  "dosing": [
 {"value": 1, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Three times daily on the first day; then 0.1 mg/kg/dose after each loose stool (not exceeding the first-day doses)", "doseBasis": "fixed", "label": "Age 2-5 yr, 13 to under 21 kg — first-day dose (HL)", "notes": "HL acute diarrhoea: age 2-5 yr (13 to under 21 kg) 1 mg PO TID on the first day, then 0.1 mg/kg/dose after each loose stool, not exceeding the number of first-day doses (p.1084). Avoid under 2 yr (paralytic ileus reports).", "minAgeMonths": 24, "maxAgeMonths": 72, "maxAgeExclusive": true, "minWeightKg": 13, "maxWeightKg": 21, "maxWeightExclusive": true, "maxSingleDose_num": 1, "maxDailyDose_num": 3, "maxDose": "1 mg/dose"},{"value": 2, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Twice daily on the first day; then 0.1 mg/kg/dose after each loose stool (not exceeding the first-day doses)", "doseBasis": "fixed", "label": "Age 6-8 yr, 21-27 kg — first-day dose (HL)", "notes": "HL acute diarrhoea: age 6-8 yr (21-27 kg) 2 mg PO BID on the first day, then 0.1 mg/kg/dose after each loose stool, not exceeding the number of first-day doses (p.1084).", "minAgeMonths": 72, "maxAgeMonths": 108, "maxAgeExclusive": true, "minWeightKg": 21, "maxWeightKg": 27, "maxSingleDose_num": 2, "maxDailyDose_num": 4, "maxDose": "2 mg/dose"},{"value": 2, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Three times daily on the first day; then 0.1 mg/kg/dose after each loose stool (not exceeding the first-day doses)", "doseBasis": "fixed", "label": "Age 9-11 yr, over 27-43 kg — first-day dose (HL)", "notes": "HL acute diarrhoea: age 9-11 yr (over 27-43 kg) 2 mg PO TID on the first day, then 0.1 mg/kg/dose after each loose stool, not exceeding the number of first-day doses (p.1084).", "minAgeMonths": 108, "maxAgeMonths": 144, "maxAgeExclusive": true, "minWeightKg": 27, "minWeightExclusive": true, "maxWeightKg": 43, "maxSingleDose_num": 2, "maxDailyDose_num": 6, "maxDose": "2 mg/dose"},
 {"value": 4, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "4 mg x1, then 2 mg after each loose stool (max 8 mg/day at 12 to under 18 yr)", "doseBasis": "fixed", "label": "Age 12 to under 18 yr, first dose (HL; max 8 mg/day)", "notes": "HL acute diarrhoea, 12 yr and over: 4 mg PO x1, then 2 mg after each loose stool; maximum 8 mg/day under 18 yr and 16 mg/day in adults (adult row below) (p.1084).", "minAgeMonths": 144, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 4, "maxDailyDose_num": 8, "maxDose": "4 mg/dose"},{"value": 4, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "4 mg x1, then 2 mg after each loose stool (max 16 mg/day)", "doseBasis": "fixed", "label": "Adult 18 yr and over, first dose (HL; max 16 mg/day)", "notes": "HL acute diarrhoea, adult: 4 mg PO x1, then 2 mg after each loose stool; maximum 16 mg/day (p.1084).", "minAgeMonths": 216, "maxSingleDose_num": 4, "maxDailyDose_num": 16, "maxDose": "4 mg/dose"},
 {
  "min": 0.08,
  "max": 0.24,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Two to three times daily (BID-TID)",
  "maxDose": "2 mg/dose",
  "notes": "Daily total — NOT a single dose. 0.08-0.24 mg/kg/day Oral, divided BID-TID. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL chronic diarrhoea (intestinal failure/short bowel/other noninfectious causes), infant-child limited data 0.08-0.24 mg/kg/day divided BID-TID, max 2 mg/dose, but avoid under 2 yr (paralytic ileus reports) (p.1084).",
  "maxSingleDose_num": 2,
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 2 yr and over, chronic diarrhoea limited-data divided BID-TID (HL; avoid under 2 yr; NOT a single dose)",
  "minAgeMonths": 24
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "nausea",
   "rash",
   "vomiting",
   "constipation",
   "cramps",
   "dry mouth",
   "CNS depression"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1084 (Loperamide monograph)"
 },
 {
  "id": "f-loratadine-pseudoephedrine-syrup",
  "name": "Loratadine / Pseudoephedrine",
  "drugClass": "Antihistamine, less sedating \u00b1 decongestant B/",
  "category": "syrup",
  "indications": ["Allergic rhinitis with nasal congestion (antihistamine + decongestant combination)"],
  "contraindications": [],
  "dosing": [
 {
  "value": 5,
  "unit": "mg loratadine/dose",
  "perKg": false,
  "route": "Oral",
  "frequency": "Twice daily",
  "doseBasis": "fixed",
  "label": "Combination 12-hr product — age 12 yr and over, 1 tablet (5 mg loratadine + 120 mg pseudoephedrine) BID (HL)", "maxSingleDose_num": 5, "maxDailyDose_num": 10,
  "minAgeMonths": 144,
  "notes": "HL time-release combination 12 yr and over: 12-hr product 5 mg loratadine + 120 mg pseudoephedrine, 1 tablet PO BID (p.1084). The pseudoephedrine component is the safety-relevant half - check hypertension, cardiac disease and interacting sympathomimetics. Figure shown is the loratadine content per tablet."
 },
 {
  "value": 10,
  "unit": "mg loratadine/dose",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily",
  "doseBasis": "fixed",
  "label": "Combination 24-hr product — age 12 yr and over, 1 tablet (10 mg loratadine + 240 mg pseudoephedrine) once daily (HL)", "maxSingleDose_num": 10, "maxDailyDose_num": 10, "maxDose": "10 mg/dose",
  "minAgeMonths": 144,
  "notes": "HL time-release combination 12 yr and over: 24-hr product 10 mg loratadine + 240 mg pseudoephedrine, 1 tablet PO once daily (p.1084). The pseudoephedrine component is the safety-relevant half - check hypertension, cardiac disease and interacting sympathomimetics. Figure shown is the loratadine content per tablet."
 }
],
  "metabolism": "Has not been implicated in causing cardiac arrhythmias when used with other drugs that are metabolized by hepatic microsomal enzymes (e.g., ketoconazole, erythromycin).",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Drowsiness, fatigue, dry mouth, headache, bronchospasms, palpitations, dermatitis",
   "Dizziness"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1084 (Loratadine ± pseudoephedrine monograph)"
 },
 {
  "id": "f-lumacaftor-and-ivacaftor-tablet",
  "name": "Lumacaftor and Ivacaftor",
  "drugClass": "conductance regulator (CFTR) corrector and potentiator",
  "category": "tablet",
  "indications": ["Cystic fibrosis (CFTR modulator combination)"],
  "contraindications": [],
  "dosing": [
   {
    "value": 75,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Every 12 hours",
    "notes": "75 mg Oral, Every 12 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "CFTR modulator component — age/weight-banded combination, see monograph", "calculable": false },
   {
    "value": 100,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Every 12 hours",
    "notes": "100 mg Oral, Every 12 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "CFTR modulator component — age/weight-banded combination, see monograph", "calculable": false }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "AST/ ALT and ocular exam at baseline"
  ],
  "adverseReactions": [
   "a false-positive urine drug screen for cannabinoids"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1087 (Lumacaftor and Ivacaftor monograph)"
 },
 {
  "id": "f-magnesium-citrate-syrup",
  "name": "Magnesium Citrate",
  "drugClass": "16.17% Elemental Magnesium Laxative/cathartic",
  "category": "syrup",
  "indications": [
   "BID Bowel prep"
  ],
  "contraindications": [],
  "dosing": [
   {
    "min": 400,
    "max": 1200,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "notes": "Oral solution by age: 2-<6 yr 60-90 mL/day; 6-12 yr 100-150 mL/day; over 12 yr 150-300 mL/day, divided once daily to twice daily. The mg range shown is not an HL dose \u2014 use the mL band. Caution in renal insufficiency. Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Constipation dose is by age-banded mL \u2014 see notes",
    "calculable": false
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Magnesium level) and patients receiving digoxin"
  ],
  "adverseReactions": [
   "hypermagnesemia",
   "diarrhea",
   "muscle weakness",
   "hypotension",
   "respiratory depression"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1089 (Magnesium Citrate monograph)"
 },
  {
  "id": "f-magnesium-hydroxide-tablet",
  "name": "Magnesium Hydroxide",
  "drugClass": "Antacid / osmotic laxative",
  "category": "tablet",
  "indications": ["Constipation (laxative rows)", "Antacid (tablet row)"],
  "contraindications": [
   "PO once daily–QID"
  ],
  "dosing": [
 {
  "min": 400,
  "max": 1200,
  "unit": "mg/day",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily to four times daily (daily total divided)",
  "doseBasis": "per-day",
  "label": "Laxative DAILY TOTAL — 2-5 yr, divided once daily-QID (HL)", "maxDailyDose_num": 1200, "maxDose": "1200 mg/day",
  "minAgeMonths": 24,
  "maxAgeMonths": 72,
  "maxAgeExclusive": true,
  "notes": "HL laxative daily total divided once daily-QID: 2-5 yr 400-1200 mg/day; under 2 yr 0.5 mL/kg/day of 400 mg/5 mL liquid (p.1089). Daily total, not a single dose."
 },
 {
  "min": 1200,
  "max": 2400,
  "unit": "mg/day",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily to four times daily (daily total divided)",
  "doseBasis": "per-day",
  "label": "Laxative DAILY TOTAL — 6-11 yr, divided once daily-QID (HL)", "maxDailyDose_num": 2400, "maxDose": "2400 mg/day",
  "minAgeMonths": 72,
  "maxAgeMonths": 144,
  "maxAgeExclusive": true,
  "notes": "HL laxative daily total divided once daily-QID: 6-11 yr 1200-2400 mg/day (p.1089). Daily total, not a single dose."
 },
 {
  "min": 2400,
  "max": 4800,
  "unit": "mg/day",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily to four times daily (daily total divided)",
  "doseBasis": "per-day",
  "label": "Laxative DAILY TOTAL — 12 yr and over, divided once daily-QID (HL)", "maxDailyDose_num": 4800, "maxDose": "4800 mg/day",
  "minAgeMonths": 144,
  "notes": "HL laxative daily total divided once daily-QID: 12 yr and over/adult 2400-4800 mg/day (p.1089). Daily total, not a single dose."
 },
 {
  "value": 400,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily to four times daily",
  "doseBasis": "fixed",
  "label": "Antacid — child 2 yr and over, 400 mg tablet once daily-QID (HL)",
  "minAgeMonths": 24,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 1600,
  "maxDose": "1600 mg/day",
  "notes": "HL child antacid: 400 mg tablet PO once daily-QID, or liquid 2.5-5 mL/dose once daily-QID (p.1089). Caution in renal insufficiency."
 }
],
  "formulations": [
   "Tabs: 400 mg PO once daily–QID Adult: Liquid (400 mg/5 mL): 5–15 mL/dose PO once daily–QID Concentrated liquid (800 mg/5 mL): 2.5–7.5 mL/dose PO once daily–QID"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Magnesium level) and patients receiving digoxin"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1089 (Magnesium Hydroxide monograph)"
 },
  {
  "id": "f-magnesium-oxide-tablet",
  "name": "Magnesium Oxide",
  "drugClass": "Antacid / magnesium supplement",
  "category": "tablet",
  "indications": [
   "Magnesium supplementation",
   "QID Hypomagnesemia"
  ],
  "contraindications": [
   "TID–QID"
  ],
  "dosing": [
 {
  "min": 5,
  "max": 10,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Divided TID-QID",
  "notes": "Daily total — NOT a single dose. HL child magnesium supplementation 5-10 mg/kg/day PO divided TID-QID; adult 400-800 mg/day, so this row is capped at 800 mg/day (p.1090).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, magnesium supplementation divided TID-QID (HL 'child'; max 800 mg/day; NOT a single dose)",
  "minAgeMonths": 12, "maxDailyDose_num": 800, "maxDose": "800 mg/day"
 },
 {
  "min": 65,
  "max": 130,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Four times daily",
  "notes": "Daily total — NOT a single dose. HL child hypomagnesaemia 65-130 mg/kg/day PO divided QID; adult dose is 2000 mg/day divided QID, so this row is capped at 2000 mg/day (500 mg/dose QID) and must never calculate above the adult figure (p.1090). This is NOT the supplement dose (5-10 mg/kg/day, row above) and not a laxative/antacid range. Monitor magnesium; caution in renal insufficiency and with digoxin.",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, hypomagnesaemia divided QID (HL 'child'; max 2000 mg/day adult ceiling; NOT a single dose)",
  "minAgeMonths": 12, "maxDailyDose_num": 2000, "maxDose": "2000 mg/day"
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Magnesium level) and patients receiving digoxin"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1090 (Magnesium Oxide monograph)"
 },
 {
  "id": "f-mefloquine-hcl-tablet",
  "name": "Mefloquine HCL",
  "drugClass": "Antimalarial",
  "category": "tablet",
  "indications": ["Malaria prophylaxis", "Malaria treatment"],
  "contraindications": [
   "active or recent history of depression, anxiety disorders, psychosis or schizophrenia, seizures, or hypersensitivity to quinine or quinidine"
  ],
  "dosing": [
 {
  "value": 5,
  "unit": "mg/kg",
  "perKg": true,
  "route": "Oral",
  "notes": "Under 10 kg: 5 mg/kg PO once weekly for prophylaxis; 10 kg and over use fixed fractions (Harriet Lane 24e p.1094).",
  "doseBasis": "per-dose",
  "maxSingleDose_num": 50, "maxDose": "50 mg/dose", "label": "PER DOSE — child 12 mo and over and under 10 kg, malaria prophylaxis once weekly (HL 'child' weight band)",
  "maxWeightKg": 10,
  "maxWeightExclusive": true,
  "frequency": "Once weekly",
  "minAgeMonths": 12
 },
 {
  "value": 15,
  "unit": "mg/kg",
  "perKg": true,
  "route": "Oral",
  "notes": "Age 6 mo and over, over 5 kg: 15 mg/kg PO once (max 750 mg), then 10 mg/kg (max 500 mg) 6-12 hr later, in combination therapy (Harriet Lane 24e p.1094).",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child 6 mo and over and over 5 kg malaria treatment, first dose (HL)",
  "minAgeMonths": 6,
  "minWeightKg": 5,
  "minWeightExclusive": true,
  "maxSingleDose_num": 750,
  "frequency": "Single first dose (see notes)"
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor liver enzymes and ocular exams for therapies >1 yr"
  ],
  "adverseReactions": [
   "dizziness",
   "ringing of the ears",
   "headache",
   "syncope",
   "seizures",
   "ocular abnormalities",
   "GI symptoms",
   "leukopenia"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1094 (Mefloquine HCL monograph)"
 },
 {
  "id": "f-mesalamine-syrup",
  "name": "Mesalamine",
  "drugClass": "acid, 5-ASA Salicylate, GI anti-inflammatory agent",
  "category": "syrup",
  "indications": ["Ulcerative colitis"],
  "contraindications": [
   "active peptic ulcer disease, severe renal failure, and salicylate hypersensitivity"
  ],
  "dosing": [
 {
  "min": 60,
  "max": 80,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Divided once daily-BID (daily total)",
  "notes": "Daily total — NOT a single dose. 60-80 mg/kg/day PO divided once daily-BID (defined by dosage form used). This is a DAILY TOTAL, not a single dose. HL child/adolescent 60-80 mg/kg/day max 4.8 g/day; safety/efficacy under 5 yr not established for some forms (p.1096).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child/adolescent 5 yr and over, ulcerative colitis divided once daily-BID (HL; max 4.8 g/day)",
  "minAgeMonths": 60,
  "maxDailyDose_num": 4800,
  "maxDose": "4800 mg/day"
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "headache",
   "GI discomfort",
   "pancreatitis",
   "pericarditis",
   "rash",
   "a false-positive urinary normetanephrine test"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1096 (Mesalamine monograph)"
 },
 {
  "id": "f-methadone-hcl-syrup",
  "name": "Methadone HCL",
  "drugClass": "Narcotic, analgesic",
  "category": "ivInfusion",
  "indications": [
   "Analgesia"
  ],
  "contraindications": [],
  "dosing": [
{"route": "PO/SC/IM/IV", "frequency": "Every 4-6 hours PRN pain", "unit": "mg/kg/day", "perKg": true, "value": 0.7, "doseBasis": "per-day", "label": "DAILY TOTAL — child 12 mo and over, divided Q4-6 hr PRN pain, PO/SC/IM/IV (HL 'child'; max 10 mg/dose; NOT a single dose)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 10, "maxDose": "10 mg/dose", "notes": "HL child analgesia: 0.7 mg/kg/24 hr PO, SC, IM or IV divided Q4-6 hr PRN pain, max 10 mg/dose (Harriet Lane 24e p.1099). HL states 'child' with no younger band, so the 12 mo child-convention gate is stated on the label. Daily total, not a single dose. Long half-life - accumulation and QT prolongation risk; specialist supervision."}
],
  "formulations": [
   "Tabs: 5, 10 mg Tabs, dispersible (Methadose and generics): 40 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "respiratory depression",
   "sedation",
   "increased intracranial pressure",
   "hypotension",
   "bradycardia"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1099 (Methadone HCL monograph)"
 },
 {
  "id": "f-methimazole-tablet",
  "name": "Methimazole",
  "drugClass": "Antithyroid agent",
  "category": "tablet",
  "indications": [
   "Hyperthyroidism",
   "Methemoglobinemia"
  ],
  "contraindications": [
   "Hyperthyroidism"
  ],
  "dosing": [
   {
    "min": 0.4,
    "max": 0.7,
    "unit": "mg/kg/day",
    "perKg": true,
    "route": "Oral",
    "frequency": "Every 8 hours",
    "label": "DAILY TOTAL — child 12 mo and over, hyperthyroidism initial divided Q8 hr (HL Child; neonatal hyperthyroidism is a different regimen)",
    "minAgeMonths": 12,
    "maxDose": "30 mg/day",
    "maxDailyDose_num": 30,
    "notes": "Initial (daily total). 0.4\u20130.7 mg/kg/day Oral, Every 8 hours. This is a DAILY TOTAL, not a single dose \u2014 divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "adultMaxDose_num": 30,
    "doseBasis": "per-day"
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "nausea",
   "vomiting",
   "dizziness",
   "headache",
   "diaphoresis",
   "stained skin",
   "abdominal pain"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1100 (Methimazole monograph)"
 },
 {
  "id": "f-methylene-blue-ivInfusion",
  "name": "Methylene Blue",
  "drugClass": "Antidote, drug-induced methemoglobinemia, and cyanide toxicity",
  "category": "ivInfusion",
  "indications": [
   "Methemoglobinemia"
  ],
  "contraindications": [],
  "dosing": [
 {
  "min": 1,
  "max": 2,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV/IO", "frequency": "Single dose over 5 min; may repeat in 30-60 min if needed",
  "notes": "HL methaemoglobinaemia: 1-2 mg/kg/dose IV/IO over 5 min; may repeat in 30-60 min if needed (p.1100). Caution in G6PD deficiency (haemolysis) and with serotonergic drugs (serotonin syndrome).",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child/adult methaemoglobinaemia IV (HL; HL states no maximum — no structured cap) (age: at least 1 mo)",
  "minAgeMonths": 1
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "nausea",
   "vomiting",
   "dizziness",
   "headache",
   "diaphoresis",
   "stained skin",
   "abdominal pain"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1100 (Methylene Blue monograph)"
 },
 {
  "id": "f-methylphenidate-hcl-syrup",
  "name": "Methylphenidate HCL",
  "drugClass": "CNS stimulant",
  "category": "syrup",
  "indications": ["Attention-deficit/hyperactivity disorder"],
  "contraindications": [
   "glaucoma, anxiety disorders, motor tics, and Tourette syndrome"
  ],
  "dosing": [
{"route": "Oral (immediate-release)", "frequency": "Twice daily before breakfast and lunch (starting dose; may add afternoon dose)", "unit": "mg/dose", "perKg": false, "min": 2.5, "max": 5, "doseBasis": "fixed", "label": "ADHD immediate-release starting dose — age 6 yr and over, before breakfast and lunch (HL)", "minAgeMonths": 72, "notes": "HL immediate-release 6 yr and over: initial 0.3 mg/kg/dose (or 2.5-5 mg/dose) before breakfast and lunch; increase by 0.1 mg/kg/dose (or 5-10 mg/24 hr) weekly; extra afternoon dose may be given. Maintenance 0.3-1 mg/kg/24 hr; max 2 mg/kg/24 hr or 60 mg/24 hr at 50 kg and under, 100 mg/24 hr over 50 kg (Harriet Lane 24e p.1101)."},
{"route": "Oral (extended-release, Concerta type)", "frequency": "Once daily in the morning (QAM) starting dose", "unit": "mg", "perKg": false, "value": 18, "doseBasis": "fixed", "maxDailyDose_num": 54, "maxDose": "54 mg/day", "label": "ADHD extended-release starting dose — age 6-12 yr, 18 mg each morning (HL; max 54 mg/day)", "minAgeMonths": 72, "maxAgeMonths": 156, "maxAgeExclusive": true, "notes": "HL extended-release once-daily (Concerta) methylphenidate-naive 6-12 yr: start 18 mg QAM; increase weekly by 18 mg to max 54 mg/24 hr (Harriet Lane 24e p.1101-1102). The 72 mg/day ceiling belongs only to the 13-17 yr row. HL also states patients over 50 kg may use a higher extended-release max of 108 mg/24 hr - specialist titration only; the structured cap on this row stays at the age-band maximum and does not calculate 108 mg/day."},
{"route": "Oral (extended-release, Concerta type)", "frequency": "Once daily in the morning (QAM) starting dose", "unit": "mg", "perKg": false, "value": 18, "doseBasis": "fixed", "maxDailyDose_num": 72, "maxDailyDosePerKg_num": 2, "maxDose": "72 mg/day", "label": "ADHD extended-release starting dose — age 13-17 yr, 18 mg each morning (HL; max 72 mg/day, not over 2 mg/kg/day)", "minAgeMonths": 156, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL extended-release once-daily (Concerta) methylphenidate-naive 13-17 yr: start 18 mg QAM; increase weekly by 18 mg to max 72 mg/24 hr, not over 2 mg/kg/24 hr (Harriet Lane 24e p.1101-1102). Adult starting option 18-36 mg QAM is not this paediatric row. HL also states patients over 50 kg may use a higher extended-release max of 108 mg/24 hr - specialist titration only; the structured cap on this row stays at the age-band maximum and does not calculate 108 mg/day."},
{"route": "Oral", "frequency": "Once daily (maximum, not a starting dose)", "unit": "mg/day", "perKg": false, "value": 72, "doseBasis": "non-calculable", "calculable": false, "label": "Daily maximum by age (6-12 yr: 54 mg/day; 13-17 yr: 72 mg/day) — not a dose to prescribe", "notes": "HL extended-release maxima: 54 mg/24 hr at 6-12 yr, 72 mg/24 hr (not over 2 mg/kg/24 hr) at 13-17 yr (Harriet Lane 24e p.1101). Maximum only - titrate from the starting-dose rows; not calculated here. HL also states patients over 50 kg may use a higher extended-release max of 108 mg/24 hr - specialist titration only; the structured cap on this row stays at the age-band maximum and does not calculate 108 mg/day."}
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1101 (Methylphenidate HCL monograph)"
 },
 {
  "id": "f-metolazone-syrup",
  "name": "Metolazone",
  "drugClass": "Diuretic, thiazide-like",
  "category": "syrup",
  "indications": ["Oedema (child row in this entry)", "Hypertension (adult monograph use)"],
  "contraindications": [
   "Patients with anuria, hepatic coma, or hypersensitivity to sulfonamides or thiazides"
  ],
  "dosing": [
 {
  "min": 0.2,
  "max": 0.4,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Divided once daily-BID (daily total)",
  "notes": "Daily total — NOT a single dose. 0.2-0.4 mg/kg/day PO divided once daily-BID. HL child edema 0.2-0.4 mg/kg/day divided once daily-BID (p.1105).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, edema divided once daily-BID (HL 'child'; NOT a single dose) — HL states no child mg maximum; adult edema ceiling 20 mg/day structured as row ceiling","maxDailyDose_num":20,"maxDose":"20 mg/day",
  "minAgeMonths": 12
 }
],
  "formulations": [
   "Tabs: 2.5, 5, 10 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1105 (Metolazone monograph)"
 },
 {
  "id": "f-micafungin-sodium-ivInfusion",
  "name": "Micafungin Sodium",
  "drugClass": "Antifungal, echinocandin",
  "category": "ivInfusion",
  "indications": ["Invasive candidiasis / candidaemia", "Oesophageal candidiasis and prophylaxis (monograph uses)"],
  "contraindications": [],
  "dosing": [
   {
 "min": 7,
 "max": 10,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "IV",
 "frequency": "Every 24 hours",
 "notes": "HL neonate/infant invasive candidiasis (trial population over 48 hr and under 120 days): 1 kg and over 7-10 mg/kg/dose IV Q24 hr (10-12 mg/kg/dose may be needed if HIV-exposed/infected); under 1 kg 10 mg/kg/dose, with data suggesting 15 mg/kg/dose in preterm neonates (p.1108). This row is encoded for the neonatal month; 1-4 mo use is specialist.",
 "doseBasis": "per-dose",
 "label": "PER DOSE — neonate at least 1 kg, invasive candidiasis trial dose (HL; manufacturer 4 mg/kg non-CNS/non-ocular row below) — HL states no mg maximum — no structured cap",
 "maxAgeMonths": 1, "maxAgeExclusive": true,
 "minWeightKg": 1
},
   {
 "min": 2,
 "max": 4,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "IV",
 "frequency": "Every 24 hours",
 "maxDose": "100 mg/dose",
 "notes": "Age 1 mo and over: 2-4 mg/kg/dose IV Q24 hr, max 100 mg/dose (Harriet Lane 24e p.1108).",
 "maxSingleDose_num": 100,
 "adultMaxDose_num": 100,
 "doseBasis": "per-dose",
 "label": "PER DOSE — infant 1 mo and over / child / adolescent (HL)",
 "minAgeMonths": 1
},
   {
 "value": 4,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "IV",
 "frequency": "Every 24 hours",
 "notes": "HL neonate non-CNS/non-ocular candidiasis: manufacturer dose 4 mg/kg/dose IV Q24 hr, despite PK modelling suggesting higher exposure needs; no neonatal maximum stated (the 150 mg/day maximum belongs to the older-child esophageal/aspergillosis regimen and does not apply here) (p.1108). Confirm indication.",
 "doseBasis": "per-dose",
 "label": "PER DOSE — neonate non-CNS/non-ocular candidiasis, manufacturer dose (HL; invasive-candidiasis trial 7-10 mg/kg row above) — HL states no mg maximum — no structured cap",
 "maxAgeMonths": 1, "maxAgeExclusive": true
}
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "GI disturbances",
   "phlebitis",
   "rash",
   "hyperbilirubinemia",
   "liver function test elevation",
   "headache",
   "fever",
   "rigor"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1108 (Micafungin Sodium monograph)"
 },
 {
  "id": "f-miconazole-tablet",
  "name": "Miconazole",
  "drugClass": "Oral buccal tab: Oravig Antifungal agent",
  "category": "tablet",
  "indications": ["Oral candidiasis (oral gel row)", "Topical/vaginal fungal infections (monograph forms)"],
  "contraindications": [],
  "dosing": [
   {
    "value": 50,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "50 mg Oral, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "Oral gel — age-banded and route-specific; not a systemic fixed dose (see notes)", "calculable": false }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1109 (Miconazole monograph)"
 },
 {
  "id": "f-mineral-oil-tablet",
  "name": "Mineral OIL",
  "drugClass": "Laxative, lubricant",
  "category": "ivInfusion",
  "indications": [
   "Constipation",
   "General infections"
  ],
  "contraindications": [],
  "dosing": [
   {
    "unit": "mL",
    "perKg": false,
    "calculable": false,
    "doseBasis": "non-calculable",
    "route": "Oral",
    "label": "Age-banded mL dose \u2014 see notes",
    "notes": "Mineral oil is oral/rectal only, never IV: child 6\u201311 yr oral liquid 5\u201315 mL/day divided once daily to three times daily; 12 yr and older 15\u201345 mL/day. Rectal single dose about 60 mL (2\u201311 yr) or 120 mL (12 yr and older). Avoid at bedtime; caution under 5 years. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "frequency": "Once daily to three times daily"
   }
  ],
  "formulations": [
   "Tabs: 50, 75, 100 mg Caps: 50, 75, 100 mg Extended"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Diarrhea, cramps",
   "Lipid pneumonitis via aspiration"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1112 (Mineral OIL monograph)"
 },
 {
  "id": "f-minocycline-tablet",
  "name": "Minocycline",
  "drugClass": "Antibiotic, tetracycline derivative",
  "category": "tablet",
  "indications": ["General bacterial infections", "Acne (immediate- and extended-release rows)", "Rosacea (monograph use)"],
  "contraindications": [
   "Rosacea"
  ],
  "dosing": [
 {
  "value": 4,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV/PO",
  "frequency": "Single loading dose, then every 12 hours at 2 mg/kg/dose",
  "doseBasis": "per-dose",
  "label": "Loading dose — age 8-12 yr, general infections (then 2 mg/kg/dose Q12 hr, max 200 mg/day)",
  "minAgeMonths": 96,
  "maxAgeMonths": 156,
  "maxAgeExclusive": true,
  "maxSingleDose_num": 200,
  "maxDose": "200 mg/dose",
  "notes": "HL child 8-12 yr: 4 mg/kg/dose IV/PO once as loading (maximum 200 mg/dose), then 2 mg/kg/dose Q12 hr, maximum 200 mg/day (p.1112). Do not repeat the loading dose Q12 hr. Adolescent/adult general infections: 200 mg once, then 100 mg Q12 hr."
 },
 {
  "min": 50,
  "max": 100,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily to twice daily",
  "doseBasis": "fixed",
  "label": "Acne immediate-release — age 12 yr and over, 50-100 mg once daily to BID (HL; NOT the weight-banded ER product)", "maxSingleDose_num": 100,
  "minAgeMonths": 144,
  "maxDailyDose_num": 200,
  "maxDose": "200 mg/day",
  "notes": "HL acne 12 yr and over, immediate-release: 50-100 mg PO once daily-BID (p.1112). The weight-banded once-daily doses below are the extended-release tablets, a different product - do not interchange."
 },
 {
  "value": 45,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily",
  "doseBasis": "fixed",
  "label": "Acne extended-release — age 12 yr and over, 45-49 kg weight band, once daily (HL ER tablet only)", "maxSingleDose_num": 45, "maxDailyDose_num": 45,
  "minAgeMonths": 144,
  "minWeightKg": 45,
  "notes": "HL acne extended-release tablets by weight band: 45-49 kg 45 mg, 50-59 kg 55 mg, 60-71 kg 65 mg, 72-84 kg 80 mg, 85-96 kg 90 mg, 97-110 kg 105 mg, 111-125 kg 115 mg, 126-136 kg 135 mg, all PO once daily (p.1112). This row is the 45-49 kg band.",
  "maxWeightKg": 50,
  "maxWeightExclusive": true
 },
 {
  "value": 55,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily",
  "doseBasis": "fixed",
  "label": "Acne extended-release — age 12 yr and over, 50-59 kg weight band, once daily (HL ER tablet only)", "maxSingleDose_num": 55, "maxDailyDose_num": 55,
  "minAgeMonths": 144,
  "minWeightKg": 50,
  "notes": "HL acne extended-release tablets by weight band: 45-49 kg 45 mg, 50-59 kg 55 mg, 60-71 kg 65 mg, 72-84 kg 80 mg, 85-96 kg 90 mg, 97-110 kg 105 mg, 111-125 kg 115 mg, 126-136 kg 135 mg, all PO once daily (p.1112). This row is the 50-59 kg band.",
  "maxWeightKg": 60,
  "maxWeightExclusive": true
 },
 {
  "value": 65,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily",
  "doseBasis": "fixed",
  "label": "Acne extended-release — age 12 yr and over, 60-71 kg weight band, once daily (HL ER tablet only)", "maxSingleDose_num": 65, "maxDailyDose_num": 65,
  "minAgeMonths": 144,
  "minWeightKg": 60,
  "notes": "HL acne extended-release tablets by weight band: 45-49 kg 45 mg, 50-59 kg 55 mg, 60-71 kg 65 mg, 72-84 kg 80 mg, 85-96 kg 90 mg, 97-110 kg 105 mg, 111-125 kg 115 mg, 126-136 kg 135 mg, all PO once daily (p.1112). This row is the 60-71 kg band.",
  "maxWeightKg": 72,
  "maxWeightExclusive": true
 },
 {
  "value": 80,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily",
  "doseBasis": "fixed",
  "label": "Acne extended-release — age 12 yr and over, 72-84 kg weight band, once daily (HL ER tablet only)", "maxSingleDose_num": 80, "maxDailyDose_num": 80,
  "minAgeMonths": 144,
  "minWeightKg": 72,
  "notes": "HL acne extended-release tablets by weight band: 45-49 kg 45 mg, 50-59 kg 55 mg, 60-71 kg 65 mg, 72-84 kg 80 mg, 85-96 kg 90 mg, 97-110 kg 105 mg, 111-125 kg 115 mg, 126-136 kg 135 mg, all PO once daily (p.1112). This row is the 72-84 kg band.",
  "maxWeightKg": 85,
  "maxWeightExclusive": true
 },
 {
  "value": 90,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily",
  "doseBasis": "fixed",
  "label": "Acne extended-release — age 12 yr and over, 85-96 kg weight band, once daily (HL ER tablet only)", "maxSingleDose_num": 90, "maxDailyDose_num": 90,
  "minAgeMonths": 144,
  "minWeightKg": 85,
  "notes": "HL acne extended-release tablets by weight band: 45-49 kg 45 mg, 50-59 kg 55 mg, 60-71 kg 65 mg, 72-84 kg 80 mg, 85-96 kg 90 mg, 97-110 kg 105 mg, 111-125 kg 115 mg, 126-136 kg 135 mg, all PO once daily (p.1112). This row is the 85-96 kg band.",
  "maxWeightKg": 97,
  "maxWeightExclusive": true
 },
 {
  "value": 105,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily",
  "doseBasis": "fixed",
  "label": "Acne extended-release — age 12 yr and over, 97-110 kg weight band, once daily (HL ER tablet only)", "maxSingleDose_num": 105, "maxDailyDose_num": 105,
  "minAgeMonths": 144,
  "minWeightKg": 97,
  "notes": "HL acne extended-release tablets by weight band: 45-49 kg 45 mg, 50-59 kg 55 mg, 60-71 kg 65 mg, 72-84 kg 80 mg, 85-96 kg 90 mg, 97-110 kg 105 mg, 111-125 kg 115 mg, 126-136 kg 135 mg, all PO once daily (p.1112). This row is the 97-110 kg band.",
  "maxWeightKg": 111,
  "maxWeightExclusive": true
 },
 {
  "value": 115,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily",
  "doseBasis": "fixed",
  "label": "Acne extended-release — age 12 yr and over, 111-125 kg weight band, once daily (HL ER tablet only)", "maxSingleDose_num": 115, "maxDailyDose_num": 115,
  "minAgeMonths": 144,
  "minWeightKg": 111,
  "notes": "HL acne extended-release tablets by weight band: 45-49 kg 45 mg, 50-59 kg 55 mg, 60-71 kg 65 mg, 72-84 kg 80 mg, 85-96 kg 90 mg, 97-110 kg 105 mg, 111-125 kg 115 mg, 126-136 kg 135 mg, all PO once daily (p.1112). This row is the 111-125 kg band.",
  "maxWeightKg": 126,
  "maxWeightExclusive": true
 },
 {
  "value": 135,
  "unit": "mg",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily",
  "doseBasis": "fixed",
  "label": "Acne extended-release — age 12 yr and over, 126-136 kg weight band, once daily (HL ER tablet only)", "maxSingleDose_num": 135, "maxDailyDose_num": 135,
  "minAgeMonths": 144,
  "minWeightKg": 126,
  "notes": "HL acne extended-release tablets by weight band: 45-49 kg 45 mg, 50-59 kg 55 mg, 60-71 kg 65 mg, 72-84 kg 80 mg, 85-96 kg 90 mg, 97-110 kg 105 mg, 111-125 kg 115 mg, 126-136 kg 135 mg, all PO once daily (p.1112). This row is the 126-136 kg band.",
  "maxWeightKg": 136
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1112 (Minocycline monograph)"
 },
 {
  "id": "f-minoxidil-tablet",
  "name": "Minoxidil",
  "drugClass": "Antihypertensive agent, hair growth stimulant",
  "category": "tablet",
  "indications": [
   "Hypertension"
  ],
  "contraindications": [
   "acute MI, dissecting aortic aneurysm, and pheochromocytoma"
  ],
  "dosing": [
 {
  "min": 0.1,
  "max": 0.2,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Once daily",
  "maxDose": "5 mg/day",
  "notes": "Daily total — NOT a single dose. 0.1–0.2 mg/kg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child under 12 yr start 0.1-0.2 mg/kg/day max 5 mg/day; usual effective 0.25-1 mg/kg/day max 50 mg/day (p.1113).",
  "maxDailyDose_num": 5,
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo to under 12 yr, starting dose once daily (HL; max initial 5 mg/day)",
  "minAgeMonths": 12,
  "maxAgeMonths": 144,
  "maxAgeExclusive": true
 },
 {
  "min": 10,
  "max": 40,
  "unit": "mg/day",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily",
  "notes": "Daily total — NOT a single dose. 10–40 mg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
  "doseBasis": "non-calculable",
  "label": "Daily total — severe hypertension, specialist titration (see notes)",
  "calculable": false
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "drowsiness",
   "dizziness",
   "CHF",
   "pulmonary edema",
   "pericardial effusion",
   "pericarditis",
   "thrombocytopenia",
   "leukopenia"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1113 (Minoxidil monograph)"
 },
 {
  "id": "f-mometasone-furoate-fomoterol-fumarate-nebulizer",
  "name": "Mometasone Furoate / Fomoterol Fumarate",
  "drugClass": "In combination with fomoterol: Dulera Corticosteroid",
  "category": "nebulizer",
  "indications": ["Asthma maintenance (combination inhaler)", "Allergic rhinitis (nasal mometasone in monograph)"],
  "contraindications": [],
  "dosing": [
   {
    "value": 50,
    "unit": "mcg",
    "perKg": false,
    "route": "Inhaled/Intranasal (product-specific)",
    "frequency": "Once daily",
    "notes": "50 mcg Oral, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "Combination inhaler/nasal — strength/age-banded (see notes)", "calculable": false },
   {
    "value": 100,
    "unit": "mcg",
    "perKg": false,
    "route": "Inhaled",
    "frequency": "Once daily",
    "notes": "100 mcg Inhaled, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "Combination inhaler/nasal — strength/age-banded (see notes)", "calculable": false },
   {
    "value": 100,
    "unit": "mcg",
    "perKg": false,
    "route": "Inhaled",
    "frequency": "Twice daily",
    "notes": "100 mcg Inhaled, Twice daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "Combination inhaler/nasal — strength/age-banded (see notes)", "calculable": false }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor linear growth in children; especially with long-term use"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1114 (Mometasone furoate ± fomoterol fumarate monograph)"
 },
  {
  "id": "f-morphine-sulfate-syrup",
  "name": "Morphine Sulfate",
  "drugClass": "Narcotic, analgesic",
  "category": "syrup",
  "indications": ["Moderate-to-severe pain \u2014 oral syrup rows; IV rows listed here are NOT syrup doses"],
  "contraindications": [],
  "dosing": [
   {
    "min": 0.05,
    "max": 0.1,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "IV",
    "frequency": "Every 4 hours",
    "doseBasis": "per-dose",
    "maxAgeMonths": 1,
    "label": "PER DOSE — neonate, 1 mo and under (analgesia, IV figure listed under syrup entry — NOT an oral syrup dose; HL states no mg maximum — no structured cap, titrate to effect)",
    "notes": "HL neonate analgesia/tetralogy spells: 0.05-0.1 mg/kg/dose IM, slow IV or SC Q4 hr (p.1117). Titrate to effect; respiratory depression risk — naloxone available."
   },
   {
    "min": 0.025,
    "max": 0.03,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "IV",
    "frequency": "Every 2-4 hours",
    "doseBasis": "per-dose",
    "minAgeMonths": 1,
    "minAgeExclusive": true,
    "maxAgeMonths": 6,
    "label": "PER DOSE — infant over 1 to 6 mo (analgesia, IV figure listed under syrup entry — NOT an oral syrup dose; HL states no mg maximum — no structured cap, titrate to effect)",
    "notes": "Infant 1-6 mo IV analgesia dose — much lower than the neonatal and older-child rows. Titrate to effect."
   },
   {
    "min": 0.08,
    "max": 0.1,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "Oral",
    "frequency": "Every 3-4 hours",
    "doseBasis": "per-dose",
    "minAgeMonths": 1,
    "minAgeExclusive": true,
    "maxAgeMonths": 6,
    "label": "PER DOSE — infant over 1 to 6 mo (analgesia, oral; HL states no mg maximum — no structured cap, titrate to effect)",
    "notes": "Infant 1-6 mo oral analgesia dose. Older infants/children use the higher oral row below."
   },
   {
    "min": 0.1,
    "max": 0.2,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "IV",
    "frequency": "Every 2-4 hours",
    "doseBasis": "per-dose",
    "minAgeMonths": 6,
    "minAgeExclusive": true,
    "maxAgeMonths": 12, "maxAgeExclusive": true,
    "label": "PER DOSE — infant over 6 mo to under 1 yr (analgesia, IV figure listed under syrup entry — NOT an oral syrup dose; initial max 2 mg/dose)",
    "maxSingleDose_num": 2,
    "maxDose": "2 mg/dose",
    "notes": "Initial maximum 2 mg/dose under 1 yr. Titrate to effect."
   },
   {
    "min": 0.1,
    "max": 0.2,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "IV",
    "frequency": "Every 2-4 hours",
    "doseBasis": "per-dose",
    "minAgeMonths": 12,
    "minAgeExclusive": true,
    "maxAgeMonths": 72, "maxAgeExclusive": true,
    "label": "PER DOSE — child over 1 yr to under 6 yr (analgesia, IV figure listed under syrup entry — NOT an oral syrup dose; initial max 4 mg/dose)",
    "maxSingleDose_num": 4,
    "maxDose": "4 mg/dose",
    "notes": "Initial maximum 4 mg/dose at 1-6 yr. Titrate to effect."
   },
   {
    "min": 0.1,
    "max": 0.2,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "IV",
    "frequency": "Every 2-4 hours",
    "doseBasis": "per-dose",
    "minAgeMonths": 72,
    "minAgeExclusive": true,
    "maxAgeMonths": 144, "maxAgeExclusive": true,
    "label": "PER DOSE — child over 6 yr to under 12 yr (analgesia, IV figure listed under syrup entry — NOT an oral syrup dose; initial max 8 mg/dose)",
    "maxSingleDose_num": 8,
    "maxDose": "8 mg/dose",
    "notes": "Initial maximum 8 mg/dose at 7-12 yr. Titrate to effect."
   },
   {
    "min": 0.1,
    "max": 0.2,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "IV",
    "frequency": "Every 2-4 hours",
    "doseBasis": "per-dose",
    "minAgeMonths": 144,
    "label": "PER DOSE — adolescent 12 yr and over (analgesia, IV figure listed under syrup entry — NOT an oral syrup dose; initial max 10 mg/dose)",
    "maxSingleDose_num": 10,
    "maxDose": "10 mg/dose",
    "notes": "Initial maximum 10 mg/dose in adolescents. Titrate to effect."
   },
   {
    "min": 0.2,
    "max": 0.5,
    "unit": "mg/kg/dose",
    "perKg": true,
    "route": "Oral",
    "frequency": "Every 4-6 hours",
    "doseBasis": "per-dose",
    "minAgeMonths": 6,
    "minAgeExclusive": true,
    "label": "PER DOSE — infant over 6 mo and child (analgesia, oral immediate-release; initial max 15 mg/dose)",
    "maxSingleDose_num": 15,
    "maxDose": "15 mg/dose",
    "notes": "Initial maximum 15-20 mg/dose; capped here at 15 mg/dose. Controlled-release dosing differs (0.3-0.6 mg/kg/dose q12h). Titrate to effect."
   }
  ],
  "formulations": [
   "Oral solution: 10 mg/5 mL, 20 mg/5 mL Concentrated oral solution: 100 mg/5 mL"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1117 (Morphine Sulfate monograph)"
 },
 {
  "id": "f-mupirocin-tablet",
  "name": "Mupirocin",
  "drugClass": "Topical antibiotic",
  "category": "topical",
  "indications": ["Topical bacterial skin infection / nasal MRSA decolonisation (monograph uses)"],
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
  "formulations": [
   "Ointment: 2% (15, 30 g); contains propylene glycol"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "minor local irritationdry skin"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1118 (Mupirocin monograph)"
 },
 {
  "id": "f-mycophenolate-syrup",
  "name": "Mycophenolate",
  "drugClass": "Mycophenolic acid: Myfortic and generics",
  "category": "syrup",
  "indications": ["Transplant rejection prophylaxis (immunosuppression)", "Autoimmune disease (monograph uses)"],
  "contraindications": [],
  "dosing": [
   {
    "value": 600,
    "unit": "mg/m\u00b2/dose",
    "perKg": false,
    "calculable": false,
    "route": "Oral",
    "frequency": "Twice daily",
    "label": "Child/adolescent mycophenolate mofetil — BSA-based",
    "maxDose": "2000 mg/day",
    "notes": "Mycophenolate mofetil \u2014 BSA-based. Non-calculable in this app \u2014 use the stated band/table or specialist guidance; do not treat as a fixed dose for every child. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "maxDailyDose_num": 2000,
    "doseBasis": "bsa"
   },
   {
    "value": 400,
    "unit": "mg/m\u00b2/dose",
    "perKg": false,
    "calculable": false,
    "route": "Oral",
    "frequency": "Twice daily",
    "label": "Child/adolescent mycophenolic acid (Myfortic) — BSA-based",
    "maxDose": "720 mg/dose",
    "notes": "Mycophenolic acid (Myfortic) \u2014 BSA-based. Non-calculable in this app \u2014 use the stated band/table or specialist guidance; do not treat as a fixed dose for every child. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "maxSingleDose_num": 720,
    "adultMaxDose_num": 720,
    "doseBasis": "bsa"
   }
  ],
  "formulations": [
   "Tabs: 500 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1119 (Mycophenolate monograph)"
 },
 {
  "id": "f-nafcillin-ivInfusion",
  "name": "Nafcillin",
  "drugClass": "Antibiotic, penicillin (penicillinase resistant)",
  "category": "syrup",
  "indications": ["Staphylococcal and other susceptible bacterial infections"],
  "contraindications": [
   "Patients with known allergy to corn or corn products"
  ],
  "dosing": [
 {
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV/IM",
  "frequency": "Every 12 hours",
  "notes": "HL neonatal nafcillin 50-100 mg/kg/day by postnatal age/gestation; meningitis twice the dose (p.1121).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — neonate 1 mo and under, PNA/gestation-banded table (see notes; not calculable from one row)",
  "calculable": false,
  "maxAgeMonths": 1,
  "min": 50,
  "max": 100
 },
 {
  "value": 75,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV/IM",
  "frequency": "Every 8 hours",
  "notes": "HL neonatal nafcillin by postnatal age/gestation (p.1121).",
  "doseBasis": "non-calculable",
  "label": "DAILY TOTAL — neonate 1 mo and under, PNA/gestation-banded table (see notes; not calculable from one row)",
  "calculable": false,
  "maxAgeMonths": 1
 }
],
  "formulations": [
   "Injection: 0.4 mg/mL (1, 10 mL); some pr"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "rash",
   "bone marrow suppression",
   "false-positive urinaryserum proteins"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1121 (Nafcillin monograph)"
 },
 {
  "id": "f-naproxen-naproxen-sodium-syrup",
  "name": "Naproxen/naproxen Sodium",
  "drugClass": "many others, including generics",
  "category": "syrup",
  "indications": ["Pain and inflammation (NSAID analgesia row)", "Fever / juvenile arthritis (monograph uses)"],
  "contraindications": [
   "Treating perioperative pain for coronary artery bypass graft surgery"
  ],
  "dosing": [
   {
 "min": 5,
 "max": 10,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "Oral",
 "frequency": "Every 12 hours",
 "maxDose": "1000 mg/day",
 "notes": "Over 2 yr analgesia 5-10 mg/kg/dose PO Q12 hr, max 1000 mg/day (Harriet Lane 24e p.1123).",
 "maxDailyDose_num": 1000,
 "doseBasis": "per-dose",
 "label": "PER DOSE — child over 2 yr analgesia (HL; daily cap corrected)",
 "minAgeMonths": 24,
 "minAgeExclusive": true
}
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "GI bleeding",
   "thrombocytopenia",
   "heartburn",
   "headache",
   "drowsiness",
   "vertigo",
   "tinnitus"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1123 (Naproxen/naproxen Sodium monograph)"
 },
 {
  "id": "f-neomycin-sulfate-syrup",
  "name": "Neomycin Sulfate",
  "drugClass": "ammonium detoxicant",
  "category": "syrup",
  "indications": ["Hepatic encephalopathy (oral row)", "Preoperative bowel preparation (with erythromycin row)"],
  "contraindications": [
   "Ulcerative bowel disease, intestinal obstruction, or aminoglycoside hypersensitivity"
  ],
  "dosing": [
 {
  "min": 50,
  "max": 100,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 6-8 hours",
  "maxDose": "12 g/day",
  "notes": "Daily total — NOT a single dose. 50–100 mg/kg/day Oral, Every 6-8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL infant/child/adolescent 50-100 mg/kg/day, max 12 g/day; preterm/newborn band in monograph (p.1124).",
  "maxDailyDose_num": 12000,
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant/child/adolescent 1 mo and over, hepatic encephalopathy oral divided Q6-8 hr x 5-6 days (HL; NOT a single dose)",
  "minAgeMonths": 1
 },
 {
  "value": 90,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 4 hours",
  "notes": "Daily total — NOT a single dose. HL bowel prep (in combination with erythromycin base): child 90 mg/kg/24 hr PO divided Q4 hr x 2-3 days (p.1124). This is NOT the hepatic encephalopathy regimen (50-100 mg/kg/24 hr divided Q6-8 hr x 5-6 days, max 12 g/24 hr — row above).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, bowel prep with erythromycin divided Q4 hr x 2-3 days (HL 'child'; NOT hepatic coma; NOT a single dose)",
  "minAgeMonths": 12,
  "maxDailyDosePerKg_num": 90
 }
],
  "formulations": [
   "Tabs: 500 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor for nephrotoxicity and ototoxicity"
  ],
  "adverseReactions": [
   "itching",
   "redness",
   "edema",
   "colitis",
   "candidiasis",
   "or poor wound healing if applied topically"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1124 (Neomycin Sulfate monograph)"
 },
 {
  "id": "f-neomycin-polymyxin-b-ophthalmic-products-syrup",
  "name": "Neomycin/polymyxin B Ophthalmic Products",
  "drugClass": "and generics Ophthalmic antibiotic \u00b1 corticosteroid",
  "category": "topical",
  "indications": [
   "Gramicidin",
   "Hydrocortisone"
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
    "notes": "Neomycin/polymyxin B/bacitracin is a topical ophthalmic/otic preparation; apply per product directions. Not a weight-based mg dose. Confirm indication, age/weight band and organ function in the current formulary before prescribing."
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor intraocular pressure if use is \u2265 10 days"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1125 (Neomycin/polymyxin B Ophthalmic Products monograph)"
 },
 {
  "id": "f-neomycin-polymyxin-b-bacitracin-ivInfusion",
  "name": "Neomycin/polymyxin B/bacitracin",
  "drugClass": "Topical antibiotic",
  "category": "topical",
  "indications": ["Topical bacterial skin infection prevention/treatment"],
  "contraindications": [],
  "dosing": [
   {
    "unit": "application",
    "perKg": false,
    "calculable": false,
    "doseBasis": "non-calculable",
    "route": "Ophthalmic/Otic (preparation-specific)",
    "label": "Topical preparation \u2014 apply per product directions",
    "notes": "Neomycin/polymyxin B/bacitracin is a topical ophthalmic/otic preparation; apply per product directions. Not a weight-based mg dose. Confirm indication, age/weight band and organ function in the current formulary before prescribing."
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "superinfection",
   "delayed healing"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1126 (Neomycin/polymyxin B/bacitracin monograph)"
 },
 {
  "id": "f-nevirapine-syrup",
  "name": "Nevirapine",
  "drugClass": "NVP Antiviral, nonnucleoside reverse transcriptase inhibitor",
  "category": "syrup",
  "indications": ["HIV infection (combination therapy; newborn prophylaxis row)"],
  "contraindications": [
   "moderate/ severe hepatic impairment (Child-Pugh class B or C) and postexposure (occupational or nonoccupational) prophylactic regimens"
  ],
  "dosing": [
 {
  "min": 8,
  "max": 12,
  "unit": "mg/dose",
  "perKg": false,
  "route": "Oral",
  "frequency": "3 doses in first week of life (birth-weight banded)",
  "doseBasis": "non-calculable",
  "calculable": false,
  "label": "Newborn prophylaxis — birth-weight banded, see notes (not the adult tablet dose) (age: up to 1 mo)",
  "maxAgeMonths": 1,
  "notes": "Newborn prophylaxis (2-drug regimen, specialist HIV guidance): birth weight 1.5-2 kg: 8 mg/dose PO; over 2 kg: 12 mg/dose PO; 3 doses in the first week (within 48 hr of birth, 48 hr later, 96 hr after dose 2). Presumptive-treatment regimens are mg/kg by gestation/age — see the monograph. The 200 mg twice-daily tablet dose is the adult treatment dose and must never be given to a newborn/infant from this row."
 }
],
  "formulations": [
   "Tabs: 200 mg Extended-release tabs: 400 mg"
  ],
  "metabolism": "Nevirapine induces the cytochrome P-450 3A4 drug-metabolizing isoenzyme to cause an autoinduction of its own metabolism within the first 2\u20134 wk of therapy and has the potential to interact with many drugs.",
  "excretion": "",
  "monitoring": [
   "Monitor liver function tests (obtain transaminases immediately after development of hepatitis signs/symptoms, hypersensitivity reactions, or rash) and complete blood counts"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1127 (Nevirapine monograph)"
 },
 {
  "id": "f-niacin-vitamin-b-tablet",
  "name": "Niacin/vitamin B",
  "drugClass": "Vitamin, water soluble A/",
  "category": "tablet",
  "indications": ["Niacin deficiency / pellagra", "Dyslipidaemia (monograph use, specialist)"],
  "contraindications": [
   "Hepatic dysfunction, active peptic ulcer",
   "Severe hypotension"
  ],
  "dosing": [
   {
    "min": 50,
    "max": 100,
    "unit": "mg/dose",
    "perKg": false,
    "route": "Oral",
    "frequency": "Three times daily",
    "notes": "50–100 mg/dose Oral, Three times daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "Niacin — indication/age-banded; not a routine paediatric fixed dose (see notes)", "calculable": false }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "hyperglycemia",
   "hyperuricemia",
   "blurred vision",
   "abnormal liver function tests",
   "dizziness",
   "headaches"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1128 (NIACIN/VITAMIN B3 monograph)"
 },
 {
  "id": "f-nicardipine-ivInfusion",
  "name": "Nicardipine",
  "drugClass": "Calcium channel blocker, antihypertensive",
  "category": "ivInfusion",
  "indications": ["Severe hypertension (IV infusion row)"],
  "contraindications": [
   "advanced aortic stenosis"
  ],
  "dosing": [
 {
  "min": 0.5,
  "max": 1,
  "unit": "mcg/kg/min",
  "perKg": true,
  "route": "IV",
  "frequency": "Continuous IV infusion (titrate every 15-30 min)",
  "notes": "HL child severe hypertension: start 0.5-1 mcg/kg/min continuous IV infusion; may increase as needed every 15-30 min up to a maximum of 4-5 mcg/kg/min (Harriet Lane 24e p.1129). The 0.5-1 range here is the starting rate only, not the ceiling.",
  "doseBasis": "per-minute",
  "label": "INFUSION — child severe hypertension, STARTING rate 0.5-1 mcg/kg/min (HL max 4-5 mcg/kg/min) (age: at least 1 mo)",
  "minAgeMonths": 1
 }
],
  "formulations": [
   "Caps (immediate release): 20, 30 mg"
  ],
  "metabolism": "",
  "excretion": "metabolism through the liver and is excreted in the urine (60%).",
  "monitoring": [],
  "adverseReactions": [
   "headache",
   "dizziness",
   "asthenia",
   "peripheral edema",
   "GI symptoms"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1129 (Nicardipine monograph)"
 },
 {
  "id": "f-nifedipine-syrup",
  "name": "Nifedipine",
  "drugClass": "Adalat CC Calcium channel blocker, antihypertensive",
  "category": "syrup",
  "indications": ["Hypertension (sustained-release row)"],
  "contraindications": [
   "Adults with severe obstructive coronary artery disease or recent mi",
   "In hypertensive emergencies"
  ],
  "dosing": [
 {
  "min": 0.2,
  "max": 0.5,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 12-24 hours",
  "notes": "Daily total — NOT a single dose. 0.2–0.5 mg/kg/day Oral, Every 12-24 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child sustained-release start 0.2-0.5 mg/kg/day (initial max 30-60 mg/day), may increase to max 3 mg/kg/day up to 120 mg/day on titration (p.1130); the numeric cap on this STARTING row is the 60 mg/day initial maximum.",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, sustained-release starting dose divided Q12-24 hr (HL 'child'; NOT a single dose)",
  "minAgeMonths": 12,
  "maxDailyDose_num": 60,
  "maxDailyDosePerKg_num": 3,
  "maxDose": "60 mg/day"
 }
],
  "formulations": [
   "Caps: 10 mg (0.34 mL), 20 mg (0.45 mL) Sustained-release tabs: (Procardia XL and generics): 30, 60, 90 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "severe hypotension",
   "peripheral edema",
   "flushing",
   "tachycardia",
   "headaches",
   "dizziness",
   "nausea",
   "palpitations"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1130 (Nifedipine monograph)"
 },
  {
  "id": "f-nirsevimab-ivInfusion",
  "name": "Nirsevimab",
  "drugClass": "Monoclonal antibody",
  "category": "ivInfusion",
  "indications": ["RSV prophylaxis \u2014 first-season and second-season IM rows"],
  "contraindications": [],
  "dosing": [
   {
    "value": 50,
    "unit": "mg",
    "perKg": false,
    "route": "IM",
    "frequency": "Single dose, first RSV season",
    "doseBasis": "fixed",
    "label": "First RSV season — neonate/infant under 24 mo, under 5 kg", "maxSingleDose_num": 50, "maxDailyDose_num": 50,
    "maxWeightKg": 5,
    "maxWeightExclusive": true,
    "notes": "50 mg IM once in the first RSV season (neonate/infant under 24 mo only; not an older-child dose) if under 5 kg. Confirm eligibility/season in the current immunisation guidance before prescribing.",
    "maxAgeMonths": 24,
    "maxAgeExclusive": true
   },
   {
    "value": 100,
    "unit": "mg",
    "perKg": false,
    "route": "IM",
    "frequency": "Single dose, first RSV season",
    "doseBasis": "fixed",
    "label": "First RSV season — neonate/infant under 24 mo, 5 kg and over", "maxSingleDose_num": 100, "maxDailyDose_num": 100,
    "minWeightKg": 5,
    "notes": "100 mg IM once in the first RSV season (neonate/infant under 24 mo only; not an older-child dose) if 5 kg or over. Confirm eligibility/season in the current immunisation guidance before prescribing.",
    "maxAgeMonths": 24,
    "maxAgeExclusive": true
   },
   {
    "value": 200,
    "unit": "mg",
    "perKg": false,
    "route": "IM",
    "frequency": "Single dose (two 100 mg injections), second RSV season",
    "doseBasis": "fixed",
    "label": "Second RSV season only — age 8 to under 24 mo at increased risk", "maxSingleDose_num": 200, "maxDailyDose_num": 200,
    "minAgeMonths": 8,
    "maxAgeMonths": 24,
    "maxAgeExclusive": true,
    "notes": "200 mg IM once (two 100 mg injections) only in the second RSV season for children under 24 mo who remain at increased risk. Never the first-season dose for a small infant."
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1131 (Nirsevimab monograph)"
 },
 {
  "id": "f-norepinephrine-bitartrate-inotrope",
  "name": "Norepinephrine Bitartrate",
  "drugClass": "Adrenergic agonist",
  "category": "ivInfusion",
  "indications": ["Vasodilatory/distributive shock \u2014 IV infusion as norepinephrine base"],
  "contraindications": [
   "Cg/kg/min"
  ],
  "dosing": [
 {
  "min": 0.05,
  "max": 0.1,
  "unit": "mcg/kg/min",
  "perKg": true,
  "route": "IV",
  "notes": "Start 0.05-0.1 mcg/kg/min as base, titrate; max 2 mcg/kg/min (Harriet Lane 24e p.1134).",
  "doseBasis": "per-minute",
  "label": "INFUSION — infant/child/adolescent shock, starting rate as norepinephrine base, titrate to HL max 2 mcg/kg/min (age: at least 1 mo)", "frequency": "Continuous IV infusion, titrate to perfusion/BP",
  "minAgeMonths": 1
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "decreased renal blood flowurine output"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1134 (Norepinephrine Bitartrate monograph)"
 },
 {
  "id": "f-nortriptyline-hydrochloride-syrup",
  "name": "Nortriptyline Hydrochloride",
  "drugClass": "Antidepressant, tricyclic",
  "category": "syrup",
  "indications": ["Nocturnal enuresis \u2014 bedtime rows by age/weight band (specialist, ECG monitoring)"],
  "contraindications": [],
  "dosing": [
   {
    "min": 10,
    "max": 20,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "notes": "HL nocturnal enuresis 8-11 yr (26-35 kg): 10-20 mg PO QHS (p.1135). Specialist, ECG monitoring.",
    "doseBasis": "fixed"
   , "frequency": "Once daily at bedtime (QHS)",
  "label": "Age 8 yr to under 12 yr, 26-35 kg, enuresis at bedtime (HL 8-11 yr band)", "maxSingleDose_num": 20, "maxDailyDose_num": 20, "minAgeMonths": 96, "maxAgeMonths": 144, "maxAgeExclusive": true, "minWeightKg": 26, "maxWeightKg": 35 },
   { "value": 10, "unit": "mg", "perKg": false, "route": "Oral", "frequency": "Once daily at bedtime", "doseBasis": "fixed", "label": "Age 6 yr to under 8 yr, 20-25 kg, enuresis at bedtime (HL 6-7 yr band)", "maxSingleDose_num": 10, "maxDailyDose_num": 10, "minAgeMonths": 72, "maxAgeMonths": 96, "maxAgeExclusive": true, "minWeightKg": 20, "maxWeightKg": 25, "notes": "HL nocturnal enuresis 6-7 yr (20-25 kg): 10 mg PO QHS (Harriet Lane 24e p.1135). Specialist, ECG monitoring." },
   {
    "min": 25,
    "max": 35,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "notes": "HL nocturnal enuresis over 11 yr (36-54 kg): 25-35 mg PO QHS (p.1135). Specialist, ECG monitoring. Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "fixed",
    "frequency": "Once daily at bedtime (QHS)",
  "label": "Adolescent over 11 yr, 36-54 kg, enuresis at bedtime (HL over 11 yr band; specialist)", "maxSingleDose_num": 35, "maxDailyDose_num": 35,
    "minAgeMonths": 132, "minAgeExclusive": true, "minWeightKg": 36, "maxWeightKg": 54
   }
  ],
  "formulations": [
   "Caps: 10, 25, 50, 75 mg; may contain benzyl alcohol, parabens, or EDTA"
  ],
  "metabolism": "Nortriptyline is a substrate for the cytochrome P-450 (CYP) 1A2 and 2D6 drug-metabolizing enzymes.",
  "excretion": "",
  "monitoring": [
   "Monitor for clinical worsening of depression and suicidal ideation/behavior following the initiation of therapy or after dose changes"
  ],
  "adverseReactions": [
   "mild pupillary dilation",
   "which can lead to narrow-angle glaucoma"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1135 (Nortriptyline Hydrochloride monograph)"
 },
 {
  "id": "f-octreotide-acetate-syrup",
  "name": "Octreotide Acetate",
  "drugClass": "Somatostatin analog, antisecretory agent",
  "category": "syrup",
  "indications": ["Secretory diarrhoea / hormone-secreting tumours and other antisecretory uses (specialist)"],
  "contraindications": [],
  "dosing": [
 {
  "min": 1,
  "max": 10,
  "unit": "mcg/kg/day",
  "perKg": true,
  "route": "Subcutaneous",
  "frequency": "Every 12-24 hours",
  "notes": "Daily total — NOT a single dose. 1–10 mcg/kg/day Subcutaneous, Every 12-24 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL infant/child 1-10 mcg/kg/day, max 1500 mcg/day (p.1136).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant/child 1 mo and over, SC divided Q12-24 hr (HL; max 1500 mcg/day)",
  "minAgeMonths": 1,
  "maxDailyDose_num": 1500,
  "maxDose": "1500 mcg/day"
 }
],
  "metabolism": "Use with caution with medications that are primarily metabolized via cytochrome P-450 (CYP) 3A4 with low therapeutic index (e.g., quinidine) as somatostatin analogs may decrease CYP activity via growth hormone suppression.",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "In one subject each receiving higher dose or longer duration of therapy"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1136 (Octreotide Acetate monograph)"
 },
 {
  "id": "f-ofloxacin-otic-and-ophthalmic-syrup",
  "name": "Ofloxacin (otic and Ophthalmic)",
  "drugClass": "Floxin Otic Antibiotic, quinolone",
  "category": "topical",
  "indications": ["Otitis externa / otitis media with perforation (otic)", "Bacterial conjunctivitis (ophthalmic)"],
  "contraindications": [],
  "dosing": [
   {
    "unit": "application",
    "perKg": false,
    "route": "Otic/Ophthalmic (preparation-specific)",
    "notes": "application Otic/Ophthalmic (preparation-specific). Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable"
   , "calculable": false, "label": "Non-calculable — see notes" }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1137 (Ofloxacin (otic and Ophthalmic) monograph)"
 },
 {
  "id": "f-olanzapine-tablet",
  "name": "Olanzapine",
  "drugClass": "Antipsychotic, atypical second generation",
  "category": "tablet",
  "indications": [
   "Schizophrenia"
  ],
  "contraindications": [],
  "dosing": [
   {
    "min": 5,
    "max": 10,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Single dose",
    "notes": "HL severe/refractory agitation 12 yr and over: 5-10 mg PO single dose (Harriet Lane 24e p.1138). Maintenance bipolar/schizophrenia dosing starts 2.5-5 mg once daily, target 10 mg once daily, suggested max 20 mg/day — not this row.",
    "doseBasis": "fixed"
   , "label": "Severe agitation single dose — adolescent 12 yr and over (HL)", "maxSingleDose_num": 10, "minAgeMonths": 144 },
   {
    "value": 1.25,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "1.25 mg Oral, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "Bipolar I starting dose — young child 4-6 yr, specialist (limited data)", "calculable": false },
   {
    "value": 2.5,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "maxDose": "20 mg/day",
    "notes": "HL bipolar I: child 6-12 yr start 2.5 mg PO once daily x7 days (limited data), adolescent start 2.5 or 5 mg once daily; target 10 mg once daily, suggested max 20 mg/24 hr (Harriet Lane 24e p.1138). Schizophrenia start (8 yr and over) is 2.5 or 5 mg once daily — specialist titration.",
    "maxDailyDose_num": 20,
    "doseBasis": "fixed"
   , "label": "Bipolar I starting dose — age 6 yr and over, specialist (HL 6-12 yr start; adolescent start 2.5 or 5 mg)", "minAgeMonths": 72 }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Orthostatic hypotension, peripheral edema, hypercholesterolemia, hyperprolactinemia, appetite simulation, weight gain (greater in adolescents than adults",
   "Monitoring is recommended), hypertriglyceridemia, constipation, xerostomia, akathisia, asthenia, dizziness, somnolence, tremor",
   "Personality disorder"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1138 (Olanzapine monograph)"
 },
 {
  "id": "f-olopatadine-syrup",
  "name": "Olopatadine",
  "drugClass": "Antihistamine",
  "category": "topical",
  "indications": ["Allergic conjunctivitis (ophthalmic)", "Allergic rhinitis (nasal form in monograph)"],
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
  "adverseReactions": [
   "Bitter taste",
   "Headaches"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1140 (Olopatadine monograph)"
 },
  {
  "id": "f-oseltamivir-phosphate-syrup",
  "name": "Oseltamivir Phosphate",
  "drugClass": "Antiviral, neuraminidase inhibitor",
  "category": "syrup",
  "indications": ["Influenza treatment", "Influenza prophylaxis"],
  "contraindications": [],
  "dosing": [
   {
    "route": "Oral",
    "frequency": "Twice daily x 5 days (treatment)",
    "unit": "mg/kg/dose",
    "perKg": true,
    "value": 3,
    "label": "Treatment — full-term neonate/infant under 1 yr (weight-based); preterm by PMA, see notes",
    "notes": "3 mg/kg/dose PO twice daily x 5 days under 1 yr (full-term). Preterm neonate by postmenstrual age: under 38 wk 1 mg/kg/dose BID; 38-40 wk 1.5 mg/kg/dose BID — confirm PMA before prescribing. Older children use the weight-band rows below. Prophylaxis is once daily at the same band dose.",
    "doseBasis": "per-dose",
    "maxAgeMonths": 12,
    "maxAgeExclusive": true,
    "maxSingleDose_num": 75
   },
   {
    "route": "Oral",
    "frequency": "Twice daily x 5 days (treatment)",
    "unit": "mg",
    "perKg": false,
    "notes": "Weight-band treatment dose PO twice daily x 5 days (1-12 yr: 15 kg or under 30 mg; over 15-23 kg 45 mg; over 23-40 kg 60 mg; over 40 kg 75 mg; 13 yr and over 75 mg). Prophylaxis: same band dose once daily. Adjust in renal impairment.",
    "doseBasis": "fixed",
    "value": 30,
    "minAgeMonths": 12,
    "maxAgeMonths": 156,
    "maxAgeExclusive": true,
    "maxWeightKg": 15,
    "label": "Treatment — age 1–12 yr, weight 15 kg or under", "maxSingleDose_num": 30, "maxDailyDose_num": 60
   },
   {
    "route": "Oral",
    "frequency": "Twice daily x 5 days (treatment)",
    "unit": "mg",
    "perKg": false,
    "notes": "Weight-band treatment dose PO twice daily x 5 days (1-12 yr: 15 kg or under 30 mg; over 15-23 kg 45 mg; over 23-40 kg 60 mg; over 40 kg 75 mg; 13 yr and over 75 mg). Prophylaxis: same band dose once daily. Adjust in renal impairment.",
    "doseBasis": "fixed",
    "value": 45,
    "minAgeMonths": 12,
    "maxAgeMonths": 156,
    "maxAgeExclusive": true,
    "minWeightKg": 15,
    "minWeightExclusive": true,
    "maxWeightKg": 23,
    "label": "Treatment — age 1–12 yr, weight over 15–23 kg", "maxSingleDose_num": 45, "maxDailyDose_num": 90
   },
   {
    "route": "Oral",
    "frequency": "Twice daily x 5 days (treatment)",
    "unit": "mg",
    "perKg": false,
    "notes": "Weight-band treatment dose PO twice daily x 5 days (1-12 yr: 15 kg or under 30 mg; over 15-23 kg 45 mg; over 23-40 kg 60 mg; over 40 kg 75 mg; 13 yr and over 75 mg). Prophylaxis: same band dose once daily. Adjust in renal impairment.",
    "doseBasis": "fixed",
    "value": 60,
    "minAgeMonths": 12,
    "maxAgeMonths": 156,
    "maxAgeExclusive": true,
    "minWeightKg": 23,
    "minWeightExclusive": true,
    "maxWeightKg": 40,
    "label": "Treatment — age 1–12 yr, weight over 23–40 kg", "maxSingleDose_num": 60, "maxDailyDose_num": 120
   },
   {
    "route": "Oral",
    "frequency": "Twice daily x 5 days (treatment)",
    "unit": "mg",
    "perKg": false,
    "notes": "Weight-band treatment dose PO twice daily x 5 days (1-12 yr: 15 kg or under 30 mg; over 15-23 kg 45 mg; over 23-40 kg 60 mg; over 40 kg 75 mg; 13 yr and over 75 mg). Prophylaxis: same band dose once daily. Adjust in renal impairment.",
    "doseBasis": "fixed",
    "value": 75,
    "minAgeMonths": 12,
    "maxAgeMonths": 156,
    "maxAgeExclusive": true,
    "minWeightKg": 40,
    "minWeightExclusive": true,
    "label": "Treatment — age 1–12 yr, weight over 40 kg", "maxSingleDose_num": 75, "maxDailyDose_num": 150
   },
   {
    "route": "Oral",
    "frequency": "Twice daily x 5 days (treatment)",
    "unit": "mg",
    "perKg": false,
    "notes": "Weight-band treatment dose PO twice daily x 5 days (1-12 yr: 15 kg or under 30 mg; over 15-23 kg 45 mg; over 23-40 kg 60 mg; over 40 kg 75 mg; 13 yr and over 75 mg). Prophylaxis: same band dose once daily. Adjust in renal impairment.",
    "doseBasis": "fixed",
    "value": 75,
    "minAgeMonths": 156,
    "label": "Treatment — age 13 yr and over (HL)", "maxSingleDose_num": 75, "maxDailyDose_num": 150
   }
  ],
  "formulations": [
   "Caps: 30, 45, 75 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1143 (Oseltamivir Phosphate monograph)"
 },
 {
  "id": "f-oxacillin-ivInfusion",
  "name": "Oxacillin",
  "drugClass": "Antibiotic, penicillin (penicillinase resistant)",
  "category": "syrup",
  "indications": ["Staphylococcal and other susceptible bacterial infections"],
  "contraindications": [],
  "dosing": [
{
 "min": 25,
 "max": 50,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "IV/IM",
 "calculable": false,
 "doseBasis": "non-calculable",
 "maxAgeMonths": 1,
 "label": "PER DOSE — neonate, GA/PNA interval table (see notes; not calculable from one row)",
 "notes": "Neonate: 25 mg/kg/dose (50 mg/kg/dose for meningitis/severe infection). Interval by gestational/postnatal age: GA 34 wk or under: Q12 hr if 7 days or under, Q8 hr if over 7 days; GA over 34 wk: Q8 hr if 7 days or under, Q6 hr if over 7 days (Harriet Lane 24e p.1145)."
},
{
 "min": 100,
 "max": 200,
 "unit": "mg/kg/day",
 "perKg": true,
 "route": "IV/IM",
 "frequency": "Divided every 4-6 hours",
 "doseBasis": "per-day",
 "minAgeMonths": 1,
 "maxDose": "12000 mg/day",
 "maxDailyDose_num": 12000,
 "label": "DAILY TOTAL — infant/child over 1 mo (max 12 g/day)", "minAgeExclusive": true,
 "notes": "Infant/child 100-200 mg/kg/day IV/IM divided Q4-6 hr, max 12 g/day; use 200 mg/kg/day and Q4 hr for endocarditis/severe/CNS infection (Harriet Lane 24e p.1145). Daily total, not a single dose."
}
],
  "formulations": [
   "Tabs: 150, 300, 600 mg Extended-release tabs (Oxtellar XR and generics):"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "false-positive urinaryserum proteins"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1145 (Oxacillin monograph)"
 },
 {
  "id": "f-oxcarbazepine-syrup",
  "name": "Oxcarbazepine",
  "drugClass": "Anticonvulsant",
  "category": "syrup",
  "indications": ["Focal (partial-onset) seizures — adjunctive therapy"],
  "contraindications": [
   "PO once daily"
  ],
  "dosing": [
 {
  "min": 7.5,
  "max": 10,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Twice daily",
  "notes": "Daily total — NOT a single dose. 7.5–10 mg/kg/day Oral, Twice daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL under 2 yr start 7.5-10 mg/kg/day divided BID, titrate to max 60-90 mg/kg/day (p.1145).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — from birth to under 2 yr, adjunctive seizures starting dose divided BID (HL under-2-yr band, limited data, no lower bound stated)",
  "maxAgeMonths": 24,
  "maxAgeExclusive": true
 },
 {
  "min": 8,
  "max": 10,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Twice daily",
  "notes": "Daily total — NOT a single dose. 8–10 mg/kg/day Oral, Twice daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL 2 yr and over start 8-10 mg/kg/day divided BID, max initial 600 mg/day (p.1145).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 2 yr and over, adjunctive seizures starting dose divided BID (HL; max initial 600 mg/day)",
  "minAgeMonths": 24,
  "maxDailyDose_num": 600,
  "maxDose": "600 mg/day"
 },
 {"min": 900, "max": 900, "unit": "mg/day", "perKg": false, "route": "Oral", "frequency": "Twice daily", "doseBasis": "per-day", "label": "DAILY TOTAL — child 4-16 yr, adjunctive maintenance 20-29 kg divided BID (HL weight band; NOT a single dose)", "minAgeMonths": 48, "maxAgeMonths": 204, "maxAgeExclusive": true, "minWeightKg": 20, "maxWeightKg": 29, "maxDailyDose_num": 900, "maxDose": "900 mg/day", "notes": "HL adjunctive maintenance 4-16 yr after titration: 20-29 kg 900 mg/day divided BID (p.1146). Monotherapy maintenance by weight is tabulated in the monograph and not calculated as separate rows here."},
 {"min": 1200, "max": 1200, "unit": "mg/day", "perKg": false, "route": "Oral", "frequency": "Twice daily", "doseBasis": "per-day", "label": "DAILY TOTAL — child 4-16 yr, adjunctive maintenance over 29-39 kg divided BID (HL weight band; NOT a single dose)", "minAgeMonths": 48, "maxAgeMonths": 204, "maxAgeExclusive": true, "minWeightKg": 29, "minWeightExclusive": true, "maxWeightKg": 39, "maxDailyDose_num": 1200, "maxDose": "1200 mg/day", "notes": "HL adjunctive maintenance 4-16 yr: over 29-39 kg 1200 mg/day divided BID (p.1146)."},
 {"min": 1800, "max": 1800, "unit": "mg/day", "perKg": false, "route": "Oral", "frequency": "Twice daily", "doseBasis": "per-day", "label": "DAILY TOTAL — child 4-16 yr, adjunctive maintenance over 39 kg divided BID (HL weight band; NOT a single dose)", "minAgeMonths": 48, "maxAgeMonths": 204, "maxAgeExclusive": true, "minWeightKg": 39, "minWeightExclusive": true, "maxDailyDose_num": 1800, "maxDose": "1800 mg/day", "notes": "HL adjunctive maintenance 4-16 yr: over 39 kg 1800 mg/day divided BID (p.1146)."},
 {
  "value": 600,
  "unit": "mg/day",
  "perKg": false,
  "route": "Oral",
  "frequency": "Twice daily",
  "notes": "Daily total — NOT a single dose. 600 mg/day Oral, Twice daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
  "doseBasis": "non-calculable",
  "label": "Daily total — NOT a single dose — population band not encoded, see notes",
  "calculable": false
 }
],
  "formulations": [
   "Tabs: 150, 300, 600 mg Extended-release tabs (Oxtellar XR and generics): 150, 300, 600 mg"
  ],
  "metabolism": "Inhibits cytochrome P-450 (CYP) 2C19 and induces CYP3A4/3A5 drug-metabolizing enzymes.",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1145 (Oxcarbazepine monograph)"
 },
 {
  "id": "f-oxybutynin-chloride-syrup",
  "name": "Oxybutynin Chloride",
  "drugClass": "available as Ditropan",
  "category": "syrup",
  "indications": [
   "Neurogenic/overactive bladder"
  ],
  "contraindications": [
   "glaucoma, GI obstruction, megacolon, myasthenia gravis, severe colitis, hypovolemia, and GU obstruction"
  ],
  "dosing": [
 {
  "value": 0.2,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "Oral",
  "frequency": "Twice to three times daily",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child 12 mo to 5 yr, immediate-release (HL 5 yr and under; max 15 mg/day)",
  "minAgeMonths": 12,
  "maxAgeMonths": 72,
  "maxAgeExclusive": true,
  "maxDailyDose_num": 15,
  "maxDose": "15 mg/day",
  "notes": "HL child 5 yr and under immediate-release: 0.2 mg/kg/dose PO BID-TID, max 15 mg/day (p.1147). Encoded from 12 mo (HL 'child'); no neonatal/infant dose stated."
 },
 {
  "value": 5,
  "unit": "mg/dose",
  "perKg": false,
  "route": "Oral",
  "frequency": "Twice to three times daily",
  "doseBasis": "fixed",
  "label": "Immediate-release — child over 5 yr, 5 mg/dose BID-TID (HL; max 20 mg/day)",
  "minAgeMonths": 60,
  "minAgeExclusive": true,
  "maxDailyDose_num": 20,
  "maxDose": "20 mg/day",
  "notes": "HL child over 5 yr immediate-release: 5 mg/dose PO BID-TID, max 20 mg/day (p.1147)."
 },
 {
  "value": 5,
  "unit": "mg/dose",
  "perKg": false,
  "route": "Oral",
  "frequency": "Once daily (starting dose; increase by 5 mg weekly as tolerated)",
  "doseBasis": "fixed",
  "label": "Extended-release starting dose — age 6 yr and over, 5 mg once daily (HL; max 20 mg/day)",
  "minAgeMonths": 72,
  "maxDailyDose_num": 20,
  "maxDose": "20 mg/day",
  "notes": "HL extended-release 6 yr and over: start 5 mg PO once daily, increase by 5 mg weekly increments as tolerated to max 20 mg/day (p.1147)."
 }
],
  "formulations": [
   "Tabs: 2.5, 5 mg Tabs, extended release: 5, 10, 15 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1147 (Oxybutynin Chloride monograph)"
 },
 {
  "id": "f-oxycodone-syrup",
  "name": "Oxycodone",
  "drugClass": "Narcotic, analgesic B/",
  "category": "syrup",
  "indications": ["Moderate-to-severe pain (opioid analgesia)"],
  "contraindications": [],
  "dosing": [
   {
 "min": 0.025,
 "max": 0.05,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "Oral",
 "frequency": "Every 4-6 hours",
 "notes": "Infant 6 mo and under: 0.025-0.05 mg/kg/dose PO Q4-6 hr PRN (Harriet Lane 24e p.1148).",
 "doseBasis": "per-dose",
 "label": "PER DOSE — infant 1 mo to 6 mo, opioid-naive (HL infant 6 mo and under, limited data; neonatal use specialist)",
 "minAgeMonths": 1,
 "maxAgeMonths": 6
},
   {
 "min": 0.05,
 "max": 0.15,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "Oral",
 "frequency": "Every 4-6 hours",
 "notes": "Over 6 mo and under 50 kg: 0.05-0.15 mg/kg/dose PO Q4-6 hr PRN, up to 5 mg/dose initially (Harriet Lane 24e p.1148).",
 "doseBasis": "per-dose",
 "label": "PER DOSE — infant over 6 mo / child / adolescent under 50 kg (HL)",
 "minAgeMonths": 6,
 "minAgeExclusive": true,
 "maxWeightKg": 50,
 "maxWeightExclusive": true,
 "maxSingleDose_num": 5
}
  ],
  "formulations": [
   "Oral solution: 1 mg/mL (5, 15, 473 mL); contains alcohol Concentrated oral solution: 20 mg/mL (30 mL); may contain saccharin"
  ],
  "metabolism": "Oxycodone is metabolized by the cytochrome P-450 3A4 (major) and 2D6 (minor) isoenzymes.",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1148 (Oxycodone monograph)"
 },
 {
  "id": "f-oxymetazoline-syrup",
  "name": "Oxymetazoline",
  "drugClass": "Nasal decongestant, vasoconstrictor",
  "category": "topical",
  "indications": ["Nasal congestion (short-course decongestant)"],
  "contraindications": [
   "patients on MAO inhibitor therapy"
  ],
  "dosing": [
   {
    "unit": "application",
    "perKg": false,
    "route": "Intranasal",
    "notes": "application Topical. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Nasal spray/drops \u2014 short course only"
   , "calculable": false }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1150 (Oxymetazoline monograph)"
 },
 {
  "id": "f-palivizumab-ivInfusion",
  "name": "Palivizumab",
  "drugClass": "Synagis Monoclonal antibody",
  "category": "ivInfusion",
  "indications": ["Respiratory syncytial virus (RSV) prophylaxis in high-risk infants"],
  "contraindications": [],
  "dosing": [
   {
 "value": 15,
 "unit": "mg/kg/dose",
 "perKg": true,
 "route": "IM",
 "notes": "Age 24 mo and under: 15 mg/kg/dose IM monthly in RSV season, max five doses/season (Harriet Lane 24e p.1150).",
 "doseBasis": "per-dose",
 "label": "PER DOSE — neonate/infant 24 mo and under RSV prophylaxis, monthly IM (HL; preterm neonates eligible)",
 "maxAgeMonths": 24,
 "frequency": "Once monthly in RSV season"
}
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1150 (Palivizumab monograph)"
 },
 {
  "id": "f-pancrelipase-pancreatic-enzymes-tablet",
  "name": "Pancrelipase/pancreatic Enzymes",
  "drugClass": "Pertzye Viokace and Zenpep Pancreatic enzyme",
  "category": "tablet",
  "indications": ["Pancreatic enzyme replacement (exocrine pancreatic insufficiency)"],
  "contraindications": [],
  "dosing": [
   {
    "unit": "application",
    "perKg": false,
    "route": "Oral",
    "notes": "Pancrelipase is dosed in lipase units per meal/snack (commonly 500\u20132500 units/kg/meal, max 10,000 units/kg/day) with dietitian guidance; not calculated here. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable",
    "calculable": false,
    "label": "Enzyme replacement \u2014 lipase units per meal, dietitian-guided"
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "occult GI bleeding",
   "allergic reactions to porcine proteins",
   "hyperuricemia",
   "hyperuricosuria with high doses"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1151 (Pancrelipase/pancreatic Enzymes monograph)"
 },
 {
  "id": "f-paromomycin-sulfate-tablet",
  "name": "Paromomycin Sulfate",
  "drugClass": "Amebicide, antibiotic (aminoglycoside)",
  "category": "tablet",
  "indications": ["Intestinal amebiasis, Dientamoeba fragilis and Giardia lamblia infection", "Cryptosporidiosis in immunocompromised/nutritionally deficient patients"],
  "contraindications": [
   "Intestinal obstruction"
  ],
  "dosing": [
 {
  "min": 25,
  "max": 35,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 8 hours",
  "notes": "Daily total — NOT a single dose. 25–35 mg/kg/day Oral, Every 8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child/adult 25-35 mg/kg/day divided Q8 hr x 5-10 days (p.1154).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, intestinal amebiasis/giardiasis divided Q8 hr x5-10 days (HL; HL states no maximum for this indication — no structured cap; NOT a single dose)",
  "minAgeMonths": 12
 },
 {
  "min": 25,
  "max": 35,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Twice to four times daily (BID-QID)",
  "notes": "Daily total — NOT a single dose. 25–35 mg/kg/day Oral, Twice daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL infant/child/adolescent 25-35 mg/kg/day divided BID-QID x 14 days (p.1154).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant/child/adolescent 1 mo and over, cryptosporidiosis divided BID-QID x14 days (HL; adult max 500 mg QID; NOT a single dose)", "maxDailyDose_num": 2000, "maxDose": "2000 mg/day",
  "minAgeMonths": 1
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1154 (Paromomycin Sulfate monograph)"
 },
 {
  "id": "f-paroxetine-syrup",
  "name": "Paroxetine",
  "drugClass": "Antidepressant, selective serotonin reuptake inhibitor",
  "category": "syrup",
  "indications": ["Depression / anxiety disorders (limited paediatric data, specialist)"],
  "contraindications": [
   "Patients taking monoamine oxidase inhibitors (maois)",
   "Within 14 days of discontinuing maois",
   "Patients taking linezolid, methylene blue, pimozide, or thioridazine"
  ],
  "dosing": [
   {
    "value": 10,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Once daily",
    "notes": "10 mg Oral, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
    "doseBasis": "non-calculable"
   , "label": "Limited paediatric data — specialist only, age/indication-specific (see notes)", "calculable": false }
  ],
  "metabolism": "Rapid metabolizers may require doses as high as 100 mg/24 hr.",
  "excretion": "",
  "monitoring": [
   "Monitor for clinical worsening of depression and suicidal ideation/behavior following the initiation of therapy or after dose changes"
  ],
  "adverseReactions": [
   "Sweating, dizziness, confusion",
   "Tremor"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1155 (Paroxetine monograph)"
 },
 {
  "id": "f-penicillin-g-preparations-aqueous-potassium-and-sodium-ivInfusion",
  "name": "Penicillin G Preparations\u2014aqueous Potassium and Sodium",
  "drugClass": "Antibiotic, aqueous penicillin",
  "category": "ivInfusion",
  "indications": ["Bacterial infections incl. meningitis and congenital syphilis (susceptible organisms)"],
  "contraindications": [],
  "dosing": [
                {
                    "route": "IV/IM",
                    "unit": "units/kg/day",
                    "perKg": true,
                    "doseBasis": "per-day",
                    "frequency": "Divided every 12 hours",
                    "label": "DAILY TOTAL — neonate 7 days and under, 34 wk gestation and under, divided Q12 hr (HL)",
                    "notes": "HL neonatal aqueous penicillin G is gestation- and age-banded — select the exact gestation/age/indication row; do not use a general Q12 hr figure beyond 7 days or for meningitis/severe infection (Harriet Lane 24e p.1156-1157). Congenital syphilis: 100,000 units/kg/day IV divided Q12 hr at 7 days and under, 150,000 divided Q8 hr at 8-28 days, 200,000 divided Q6 hr over 28-60 days (full-term may receive 300,000 divided Q4 hr), 10 days total.",
                    "maxDailyDose_num": 24000000,
                    "maxDose": "24000000 units/day",
                    "min": 100000,
                    "max": 200000,
                    "maxAgeMonths": 0.233
                },
                {
                    "route": "IV/IM",
                    "unit": "units/kg/day",
                    "perKg": true,
                    "doseBasis": "per-day",
                    "frequency": "Divided every 8 hours",
                    "label": "DAILY TOTAL — neonate over 7 days to 28 days, 34 wk gestation and under, divided Q8 hr (HL)",
                    "notes": "HL neonatal aqueous penicillin G is gestation- and age-banded — select the exact gestation/age/indication row; do not use a general Q12 hr figure beyond 7 days or for meningitis/severe infection (Harriet Lane 24e p.1156-1157). Congenital syphilis: 100,000 units/kg/day IV divided Q12 hr at 7 days and under, 150,000 divided Q8 hr at 8-28 days, 200,000 divided Q6 hr over 28-60 days (full-term may receive 300,000 divided Q4 hr), 10 days total.",
                    "maxDailyDose_num": 24000000,
                    "maxDose": "24000000 units/day",
                    "min": 150000,
                    "max": 300000,
                    "minAgeMonths": 0.233,
                    "minAgeExclusive": true,
                    "maxAgeMonths": 0.933
                },
                {
                    "route": "IV/IM",
                    "unit": "units/kg/day",
                    "perKg": true,
                    "doseBasis": "per-day",
                    "frequency": "Divided every 12 hours",
                    "label": "DAILY TOTAL — neonate 7 days and under, over 34 wk gestation, general dosing divided Q12 hr (HL)",
                    "notes": "HL neonatal aqueous penicillin G is gestation- and age-banded — select the exact gestation/age/indication row; do not use a general Q12 hr figure beyond 7 days or for meningitis/severe infection (Harriet Lane 24e p.1156-1157). Congenital syphilis: 100,000 units/kg/day IV divided Q12 hr at 7 days and under, 150,000 divided Q8 hr at 8-28 days, 200,000 divided Q6 hr over 28-60 days (full-term may receive 300,000 divided Q4 hr), 10 days total.",
                    "maxDailyDose_num": 24000000,
                    "maxDose": "24000000 units/day",
                    "value": 100000,
                    "maxAgeMonths": 0.233
                },
                {
                    "route": "IV/IM",
                    "unit": "units/kg/day",
                    "perKg": true,
                    "doseBasis": "per-day",
                    "frequency": "Divided every 8 hours",
                    "label": "DAILY TOTAL — neonate 7 days and under, over 34 wk gestation, meningitis/severe infection divided Q8 hr (HL)",
                    "notes": "HL neonatal aqueous penicillin G is gestation- and age-banded — select the exact gestation/age/indication row; do not use a general Q12 hr figure beyond 7 days or for meningitis/severe infection (Harriet Lane 24e p.1156-1157). Congenital syphilis: 100,000 units/kg/day IV divided Q12 hr at 7 days and under, 150,000 divided Q8 hr at 8-28 days, 200,000 divided Q6 hr over 28-60 days (full-term may receive 300,000 divided Q4 hr), 10 days total.",
                    "maxDailyDose_num": 24000000,
                    "maxDose": "24000000 units/day",
                    "value": 300000,
                    "maxAgeMonths": 0.233
                },
                {
                    "route": "IV/IM",
                    "unit": "units/kg/day",
                    "perKg": true,
                    "doseBasis": "per-day",
                    "frequency": "Divided every 8 hours",
                    "label": "DAILY TOTAL — neonate over 7 days to 28 days, over 34 wk gestation, general dosing divided Q8 hr (HL)",
                    "notes": "HL neonatal aqueous penicillin G is gestation- and age-banded — select the exact gestation/age/indication row; do not use a general Q12 hr figure beyond 7 days or for meningitis/severe infection (Harriet Lane 24e p.1156-1157). Congenital syphilis: 100,000 units/kg/day IV divided Q12 hr at 7 days and under, 150,000 divided Q8 hr at 8-28 days, 200,000 divided Q6 hr over 28-60 days (full-term may receive 300,000 divided Q4 hr), 10 days total.",
                    "maxDailyDose_num": 24000000,
                    "maxDose": "24000000 units/day",
                    "value": 150000,
                    "minAgeMonths": 0.233,
                    "minAgeExclusive": true,
                    "maxAgeMonths": 0.933
                },
                {
                    "route": "IV/IM",
                    "unit": "units/kg/day",
                    "perKg": true,
                    "doseBasis": "per-day",
                    "frequency": "Divided every 6 hours",
                    "label": "DAILY TOTAL — neonate over 7 days to 28 days, over 34 wk gestation, meningitis/severe infection divided Q6 hr (HL)",
                    "notes": "HL neonatal aqueous penicillin G is gestation- and age-banded — select the exact gestation/age/indication row; do not use a general Q12 hr figure beyond 7 days or for meningitis/severe infection (Harriet Lane 24e p.1156-1157). Congenital syphilis: 100,000 units/kg/day IV divided Q12 hr at 7 days and under, 150,000 divided Q8 hr at 8-28 days, 200,000 divided Q6 hr over 28-60 days (full-term may receive 300,000 divided Q4 hr), 10 days total.",
                    "maxDailyDose_num": 24000000,
                    "maxDose": "24000000 units/day",
                    "value": 400000,
                    "minAgeMonths": 0.233,
                    "minAgeExclusive": true,
                    "maxAgeMonths": 0.933
                },
                {
                    "route": "IV/IM",
                    "unit": "units/kg/day",
                    "perKg": true,
                    "doseBasis": "per-day",
                    "frequency": "Divided every 8 hours",
                    "label": "DAILY TOTAL — neonate 7 days and under, group B streptococcal meningitis divided Q8 hr (HL)",
                    "notes": "HL neonatal aqueous penicillin G is gestation- and age-banded — select the exact gestation/age/indication row; do not use a general Q12 hr figure beyond 7 days or for meningitis/severe infection (Harriet Lane 24e p.1156-1157). Congenital syphilis: 100,000 units/kg/day IV divided Q12 hr at 7 days and under, 150,000 divided Q8 hr at 8-28 days, 200,000 divided Q6 hr over 28-60 days (full-term may receive 300,000 divided Q4 hr), 10 days total.",
                    "maxDailyDose_num": 24000000,
                    "maxDose": "24000000 units/day",
                    "value": 450000,
                    "maxAgeMonths": 0.233
                },
                {
                    "route": "IV/IM",
                    "unit": "units/kg/day",
                    "perKg": true,
                    "doseBasis": "per-day",
                    "frequency": "Divided every 4-6 hours",
                    "label": "DAILY TOTAL — neonate over 7 days to 28 days, group B streptococcal meningitis divided Q4-6 hr (HL)",
                    "notes": "HL neonatal aqueous penicillin G is gestation- and age-banded — select the exact gestation/age/indication row; do not use a general Q12 hr figure beyond 7 days or for meningitis/severe infection (Harriet Lane 24e p.1156-1157). Congenital syphilis: 100,000 units/kg/day IV divided Q12 hr at 7 days and under, 150,000 divided Q8 hr at 8-28 days, 200,000 divided Q6 hr over 28-60 days (full-term may receive 300,000 divided Q4 hr), 10 days total.",
                    "maxDailyDose_num": 24000000,
                    "maxDose": "24000000 units/day",
                    "value": 500000,
                    "minAgeMonths": 0.233,
                    "minAgeExclusive": true,
                    "maxAgeMonths": 0.933
                },
                {
                    "route": "IV/IM",
                    "unit": "units/kg/day",
                    "perKg": true,
                    "doseBasis": "per-day",
                    "frequency": "Divided every 4-6 hours",
                    "label": "DAILY TOTAL — infant/child/adolescent 1 mo and over, divided Q4-6 hr (HL; higher end/Q4 hr for meningitis/severe; NOT a single dose)",
                    "notes": "HL infant, child and adolescent: 100,000-400,000 units/kg/day IM/IV divided Q4-6 hr, max 24 million units/day; use the higher end and Q4 hr interval for meningitis/severe infections. Neonatal dosing is gestation/age-banded in the rows above (Harriet Lane 24e p.1156-1157).",
                    "maxDailyDose_num": 24000000,
                    "maxDose": "24000000 units/day",
                    "min": 100000,
                    "max": 400000,
                    "minAgeMonths": 1,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                }
            ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "false-positive or false-negative urinary glucose level (Clinitest method)",
   "false-positive direct Coombs test",
   "false-positive urinary and/or serum protein levels"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1157 (Penicillin G Preparations\u2014aqueous Potassium and Sodium monograph)"
 },
 {
  "id": "f-penicillin-g-preparations-benzathine-ivInfusion",
  "name": "Penicillin G Preparations\u2014benzathine",
  "drugClass": "Extencilline, Lentocilin Antibiotic, penicillin (very-long-acting IM)",
  "category": "ivInfusion",
  "indications": ["Group A streptococcal infection / rheumatic-fever prophylaxis", "Syphilis (monograph use)"],
  "contraindications": [],
  "dosing": [
   {
    "min": 25000,
    "max": 50000,
    "unit": "units/kg/dose",
    "perKg": true,
    "route": "IM",
    "frequency": "Once",
    "label": "PER DOSE — infant/child over 1 mo, group A streptococci single IM dose (HL infant and child; fixed bands in notes)",
    "minAgeMonths": 1,
    "minAgeExclusive": true,
    "maxDose": "1200000 units/dose",
    "maxSingleDose_num": 1200000,
    "notes": "HL group A streptococci infant/child over 1 mo: 25,000-50,000 units/kg/dose IM once, max 1.2 million units; OR fixed bands over 1 mo and under 27 kg 600,000 units, 27 kg and over 1.2 million units. Congenital syphilis neonate and syphilis max 2.4 million units are different indications (Harriet Lane 24e p.1157). IM only — never IV.",
    "adultMaxDose_num": 1200000,
    "doseBasis": "per-dose"
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1157 (Penicillin G Preparations\u2014benzathine monograph)"
 },
  {
  "id": "f-penicillin-v-potassium-syrup",
  "name": "Penicillin V Potassium",
  "drugClass": "Antibiotic, penicillin",
  "category": "syrup",
  "indications": ["Bacterial infections (susceptible organisms, oral)", "Group A streptococcal pharyngitis (rows in this entry)"],
  "contraindications": [],
  "dosing": [
                {
                    "min": 25,
                    "max": 75,
                    "unit": "mg/kg/day",
                    "perKg": true,
                    "route": "Oral",
                    "frequency": "Every 6-8 hours",
                    "maxDose": "2 g/day",
                    "notes": "Daily total — NOT a single dose. 25–75 mg/kg/day Oral, Every 6-8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL infant/child 25-75 mg/kg/day, max 2 g/day (p.1159).",
                    "maxDailyDose_num": 2000,
                    "doseBasis": "per-day",
                    "label": "DAILY TOTAL — infant/child 1 mo and over, oral divided Q6-8 hr (HL; max 2 g/day)",
                    "minAgeMonths": 1,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                },
                {
                    "value": 250,
                    "unit": "mg",
                    "perKg": false,
                    "route": "Oral",
                    "frequency": "Twice to three times daily x 10 days (BID-TID; BID only if good compliance expected)",
                    "notes": "HL acute group A streptococcal pharyngitis, child under 27 kg: 250 mg PO BID-TID x 10 days (BID regimen only if good compliance expected) (p.1159). 250 mg PO twice daily x 10 days if under 27 kg and at least 1 yr old (at/over 27 kg: 500 mg twice daily). Not a neonatal dose — infants use weight-based dosing only where indicated. Confirm indication and organ function in the current formulary before prescribing.",
                    "doseBasis": "fixed",
                    "maxSingleDose_num": 250, "maxDailyDose_num": 750, "maxDose": "750 mg/day", "label": "Group A strep pharyngitis — child 1 yr and over, under 27 kg, 250 mg BID-TID (HL)",
                    "maxWeightKg": 27,
                    "maxWeightExclusive": true,
                    "minAgeMonths": 12,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                },
                {
                    "value": 500,
                    "unit": "mg",
                    "perKg": false,
                    "route": "Oral",
                    "frequency": "Twice to three times daily x 10 days (BID only if good compliance expected)",
                    "notes": "HL acute group A streptococcal pharyngitis: child 27 kg and over, adolescent and adult 500 mg PO BID-TID x 10 days (BID regimen only if good compliance is expected); under 27 kg 250 mg BID-TID x 10 days (Harriet Lane 24e p.1159).",
                    "doseBasis": "fixed",
                    "maxSingleDose_num": 500, "maxDailyDose_num": 1500, "maxDose": "1500 mg/day", "label": "Group A strep pharyngitis — child/adolescent 2 yr and over, 27 kg and over (HL child 27 kg and over)",
                    "minWeightKg": 27,
                    "minAgeMonths": 24,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": false
                }
            ],
  "formulations": [
   "Tabs: 250, 500 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1159 (Penicillin V Potassium monograph)"
 },
  {
  "id": "f-pentamidine-isethionate-nebulizer",
  "name": "Pentamidine Isethionate",
  "drugClass": "Antibiotic, antiprotozoal",
  "category": "syrup",
  "indications": [
   "Pneumocystis pneumonia treatment/prophylaxis", "Trypanosomiasis (without CNS involvement)", "Visceral/cutaneous leishmaniasis"
  ],
  "contraindications": [
   "See HL monograph cautions (hypotension, dysglycaemia, nephrotoxicity)"
  ],
  "dosing": [
{"route": "Inhaled (nebulized)", "frequency": "Once monthly (prophylaxis)", "unit": "mg/kg", "perKg": true, "doseBasis": "per-dose", "label": "PCP prophylaxis inhaled — child 12 mo to under 5 yr (HL; max 300 mg/dose)", "notes": "HL inhalation prophylaxis under 5 yr: 9 mg/kg (max 300 mg/dose) once monthly (Harriet Lane 24e p.1160).", "minAgeMonths": 12, "maxAgeMonths": 60, "maxAgeExclusive": true, "maxSingleDose_num": 300, "maxDose": "300 mg/dose", "value": 9},
{"route": "Inhaled (nebulized)", "frequency": "Once monthly (prophylaxis)", "unit": "mg", "perKg": false, "doseBasis": "fixed", "maxSingleDose_num": 300, "maxDose": "300 mg/dose", "label": "PCP prophylaxis inhaled — child/adolescent 5 yr and over, 300 mg once monthly (HL)", "notes": "HL inhalation prophylaxis 5 yr and over: 300 mg once monthly (Harriet Lane 24e p.1160).", "minAgeMonths": 60, "value": 300},
{"route": "IM/IV", "frequency": "Once daily x 14-21 days", "unit": "mg/kg/dose", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — child 12 mo and over, PCP treatment IM/IV once daily (HL; IV preferred; HL states no treatment maximum — no structured cap)", "notes": "HL Pneumocystis treatment (child and adult): 4 mg/kg/24 hr IM/IV once daily x 14-21 days, IV preferred (Harriet Lane 24e p.1160). Infuse IV over 1-2 hr. Do not use the leishmaniasis 2 mg/kg low end for PCP.", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "value": 4},
{"route": "IM/IV", "frequency": "Once daily x 7-10 days", "unit": "mg/kg/dose", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — child 12 mo and over, trypanosomiasis IM/IV once daily (HL; HL states no treatment maximum — no structured cap)", "notes": "HL trypanosomiasis without CNS involvement: 4 mg/kg/24 hr IM/IV once daily x 7-10 days (Harriet Lane 24e p.1160). Infuse IV over 1-2 hr.", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "value": 4},
{"route": "IM/IV", "frequency": "Once daily, up to 15 doses", "unit": "mg/kg/dose", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — child 12 mo and over, visceral leishmaniasis IM/IV once daily (HL; HL states no treatment maximum — no structured cap)", "notes": "HL visceral leishmaniasis: 2-4 mg/kg/dose IM/IV once daily for up to 15 doses (Harriet Lane 24e p.1160). Infuse IV over 1-2 hr.", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "min": 2, "max": 4},
{"route": "IM/IV", "frequency": "Every other day x 4-7 doses", "unit": "mg/kg/dose", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — child 12 mo and over, cutaneous leishmaniasis IM/IV every other day (HL; HL states no treatment maximum — no structured cap)", "notes": "HL cutaneous leishmaniasis: 2-4 mg/kg/dose IM/IV once every other day x 4-7 doses (Harriet Lane 24e p.1160). Infuse IV over 1-2 hr.", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "min": 2, "max": 4},
{"route": "IM/IV", "frequency": "Every 3-4 weeks (every 2 weeks for HSCT)", "unit": "mg/kg/dose", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — child 12 mo and over, PCP prophylaxis IM/IV (HL; max 300 mg/dose)", "notes": "HL systemic PCP prophylaxis: 4 mg/kg/dose IM/IV Q3-4 wk (Q2 wk for haematopoietic stem cell transplant), max single dose 300 mg; IV preferred (Harriet Lane 24e p.1160).", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 300, "maxDose": "300 mg/dose", "value": 4}
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "hypoglycemia",
   "hyperglycemia",
   "hypotension (both IV and IM administration)",
   "nausea",
   "vomiting",
   "fever",
   "mild hepatotoxicity",
   "pancreatitis"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1160 (Pentamidine Isethionate monograph)"
 },
 {
  "id": "f-permethrin-tablet",
  "name": "Permethrin",
  "drugClass": "Scabicidal agent",
  "category": "topical",
  "indications": ["Scabies", "Head lice"],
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
   "pruritus",
   "hypersensitivity",
   "burning",
   "stinging",
   "erythema",
   "rash"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1161 (Permethrin monograph)"
 },
 {
  "id": "f-phenazopyridine-hcl-syrup",
  "name": "Phenazopyridine HCL",
  "drugClass": "[OTC], many other brands and generics",
  "category": "syrup",
  "indications": [
   "Loading dose, IV"
  ],
  "contraindications": [
   "porphyria, severe respiratory disease with dyspnea, or obstruction"
  ],
  "dosing": [
   {
    "value": 12,
    "unit": "mg/kg/day",
    "perKg": true,
    "route": "Oral",
    "frequency": "Three times daily, up to 2 days with an antibacterial",
    "maxDose": "200 mg/dose",
    "notes": "12 mg/kg/day PO divided TID at 6 to under 12 yr (= 4 mg/kg/dose), maximum 200 mg/dose, for up to 2 days with an antibacterial. Age 12 yr and over use the fixed row.",
    "maxSingleDose_num": 200,
    "adultMaxDose_num": 200,
    "doseBasis": "per-day",
    "label": "DAILY TOTAL — age 6 to under 12 yr, 12 mg/kg/day divided TID (HL; max 200 mg/dose; NOT a single dose)"
   , "minAgeMonths": 72, "maxAgeMonths": 144, "maxAgeExclusive": true },
   {
    "min": 190,
    "max": 200,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Three times daily",
    "notes": "HL 12 yr and over/adult: 190-200 mg PO TID until symptoms controlled or for 2 days, with an appropriate antibacterial (p.1162). Give with/after meals; colours urine orange.",
    "doseBasis": "fixed"
   , "label": "Age 12 yr and over/adult, UTI urinary analgesic TID until symptoms controlled or 2 days (HL; 6 to under 12 yr weight-based row)", "minAgeMonths": 144, "maxSingleDose_num": 200, "maxDailyDose_num": 600, "maxDose": "200 mg/dose" }
  ],
  "formulations": [
   "Tabs: 95 mg [OTC] (12s, 30s), 99.5 mg [OTC] (24s, 72s), 100 mg, 200 mg",
   "Tabs: 15, 16.2, 30, 32.4, 60, 64.8, 97.2, 100 mg Oral elixir or solution: 20 mg/5 mL (15, 473 mL); may contain 15% alcohol"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Pruritus, rash, gastrointestinal distress, vertigo",
   "Headache"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1162 (Phenazopyridine HCL monograph)"
 },
 {
  "id": "f-phentolamine-mesylate-ivInfusion",
  "name": "Phentolamine Mesylate",
  "drugClass": "α-Adrenergic blocking agent; antidote, extravasation",
  "category": "syrup",
  "indications": [
   "Alpha-adrenergic extravasation treatment (SC weight-banded table)",
   "Diagnosis of pheochromocytoma"
  ],
  "contraindications": [],
  "dosing": [
   {"value": 0.1, "unit": "mg", "perKg": false, "route": "SC", "frequency": "5 SC injections around the extravasation site within 12 hr (single treatment total)", "doseBasis": "fixed", "label": "Extravasation TOTAL dose (5 SC injections) — neonate/infant/child/adolescent, weight under 2.5 kg (HL table; total max 5 mg)", "notes": "HL weight-banded extravasation table (p.1163): dilute to 0.2 mg/mL in preservative-free NS, give 0.1 mL SC at each of 5 sites around the extravasation (27-30G needle) within 12 hr; total 0.1 mg. Monitor BP Q15 min x4 then Q1 hr x2. Max total: neonate 2.5 mg; infant/child/adolescent/adult 0.1-0.2 mg/kg or 5 mg. Repeat may be necessary — specialist.", "maxSingleDose_num": 0.1, "maxDose": "0.1 mg/dose", "maxWeightKg": 2.5, "maxWeightExclusive": true},
{"value": 0.25, "unit": "mg", "perKg": false, "route": "SC", "frequency": "5 SC injections around the extravasation site within 12 hr (single treatment total)", "doseBasis": "fixed", "label": "Extravasation TOTAL dose (5 SC injections) — neonate/infant/child/adolescent, weight 2.5 to under 5 kg (HL table; total max 5 mg)", "notes": "HL weight-banded extravasation table (p.1163): dilute to 0.2 mg/mL in preservative-free NS, give 0.25 mL SC at each of 5 sites around the extravasation (27-30G needle) within 12 hr; total 0.25 mg. Monitor BP Q15 min x4 then Q1 hr x2. Max total: neonate 2.5 mg; infant/child/adolescent/adult 0.1-0.2 mg/kg or 5 mg. Repeat may be necessary — specialist.", "maxSingleDose_num": 0.25, "maxDose": "0.25 mg/dose", "minWeightKg": 2.5, "maxWeightKg": 5, "maxWeightExclusive": true},
{"value": 0.5, "unit": "mg", "perKg": false, "route": "SC", "frequency": "5 SC injections around the extravasation site within 12 hr (single treatment total)", "doseBasis": "fixed", "label": "Extravasation TOTAL dose (5 SC injections) — neonate/infant/child/adolescent, weight 5 to under 10 kg (HL table; total max 5 mg)", "notes": "HL weight-banded extravasation table (p.1163): dilute to 1 mg/mL in preservative-free NS, give 0.1 mL SC at each of 5 sites around the extravasation (27-30G needle) within 12 hr; total 0.5 mg. Monitor BP Q15 min x4 then Q1 hr x2. Max total: neonate 2.5 mg; infant/child/adolescent/adult 0.1-0.2 mg/kg or 5 mg. Repeat may be necessary — specialist.", "maxSingleDose_num": 0.5, "maxDose": "0.5 mg/dose", "minWeightKg": 5, "maxWeightKg": 10, "maxWeightExclusive": true},
{"value": 1, "unit": "mg", "perKg": false, "route": "SC", "frequency": "5 SC injections around the extravasation site within 12 hr (single treatment total)", "doseBasis": "fixed", "label": "Extravasation TOTAL dose (5 SC injections) — neonate/infant/child/adolescent, weight 10 to under 20 kg (HL table; total max 5 mg)", "notes": "HL weight-banded extravasation table (p.1163): dilute to 1 mg/mL in preservative-free NS, give 0.2 mL SC at each of 5 sites around the extravasation (27-30G needle) within 12 hr; total 1 mg. Monitor BP Q15 min x4 then Q1 hr x2. Max total: neonate 2.5 mg; infant/child/adolescent/adult 0.1-0.2 mg/kg or 5 mg. Repeat may be necessary — specialist.", "maxSingleDose_num": 1, "maxDose": "1 mg/dose", "minWeightKg": 10, "maxWeightKg": 20, "maxWeightExclusive": true},
{"value": 2, "unit": "mg", "perKg": false, "route": "SC", "frequency": "5 SC injections around the extravasation site within 12 hr (single treatment total)", "doseBasis": "fixed", "label": "Extravasation TOTAL dose (5 SC injections) — neonate/infant/child/adolescent, weight 20 to under 30 kg (HL table; total max 5 mg)", "notes": "HL weight-banded extravasation table (p.1163): dilute to 1 mg/mL in preservative-free NS, give 0.4 mL SC at each of 5 sites around the extravasation (27-30G needle) within 12 hr; total 2 mg. Monitor BP Q15 min x4 then Q1 hr x2. Max total: neonate 2.5 mg; infant/child/adolescent/adult 0.1-0.2 mg/kg or 5 mg. Repeat may be necessary — specialist.", "maxSingleDose_num": 2, "maxDose": "2 mg/dose", "minWeightKg": 20, "maxWeightKg": 30, "maxWeightExclusive": true},
{"value": 3, "unit": "mg", "perKg": false, "route": "SC", "frequency": "5 SC injections around the extravasation site within 12 hr (single treatment total)", "doseBasis": "fixed", "label": "Extravasation TOTAL dose (5 SC injections) — neonate/infant/child/adolescent, weight 30 to under 40 kg (HL table; total max 5 mg)", "notes": "HL weight-banded extravasation table (p.1163): dilute to 1 mg/mL in preservative-free NS, give 0.6 mL SC at each of 5 sites around the extravasation (27-30G needle) within 12 hr; total 3 mg. Monitor BP Q15 min x4 then Q1 hr x2. Max total: neonate 2.5 mg; infant/child/adolescent/adult 0.1-0.2 mg/kg or 5 mg. Repeat may be necessary — specialist.", "maxSingleDose_num": 3, "maxDose": "3 mg/dose", "minWeightKg": 30, "maxWeightKg": 40, "maxWeightExclusive": true},
{"value": 4, "unit": "mg", "perKg": false, "route": "SC", "frequency": "5 SC injections around the extravasation site within 12 hr (single treatment total)", "doseBasis": "fixed", "label": "Extravasation TOTAL dose (5 SC injections) — neonate/infant/child/adolescent, weight 40 to under 50 kg (HL table; total max 5 mg)", "notes": "HL weight-banded extravasation table (p.1163): dilute to 1 mg/mL in preservative-free NS, give 0.8 mL SC at each of 5 sites around the extravasation (27-30G needle) within 12 hr; total 4 mg. Monitor BP Q15 min x4 then Q1 hr x2. Max total: neonate 2.5 mg; infant/child/adolescent/adult 0.1-0.2 mg/kg or 5 mg. Repeat may be necessary — specialist.", "maxSingleDose_num": 4, "maxDose": "4 mg/dose", "minWeightKg": 40, "maxWeightKg": 50, "maxWeightExclusive": true},
{"value": 5, "unit": "mg", "perKg": false, "route": "SC", "frequency": "5 SC injections around the extravasation site within 12 hr (single treatment total)", "doseBasis": "fixed", "label": "Extravasation TOTAL dose (5 SC injections) — neonate/infant/child/adolescent, weight 50 kg and over (HL table; total max 5 mg)", "notes": "HL weight-banded extravasation table (p.1163): dilute to 1 mg/mL in preservative-free NS, give 1 mL SC at each of 5 sites around the extravasation (27-30G needle) within 12 hr; total 5 mg. Monitor BP Q15 min x4 then Q1 hr x2. Max total: neonate 2.5 mg; infant/child/adolescent/adult 0.1-0.2 mg/kg or 5 mg. Repeat may be necessary — specialist.", "maxSingleDose_num": 5, "maxDose": "5 mg/dose", "minWeightKg": 50},
   {"value": 1, "unit": "mg", "perKg": false, "route": "IV", "frequency": "Single dose (diagnostic test)", "doseBasis": "fixed", "label": "Pheochromocytoma diagnosis — child/adolescent 12 mo and over, IV single dose (HL; adult 5 mg)", "notes": "HL pheochromocytoma diagnosis: child/adolescent 1 mg IV (3 mg IM); adult 5 mg IV/IM (p.1163). Patient resting supine; BP fall >35/24 mmHg is a positive test. Pre-op hypertension dosing differs (child 0.05-0.1 mg/kg/dose IM/IV, max 5 mg, 1-2 hr before surgery, repeat Q2-4 hr PRN).", "minAgeMonths": 12, "maxSingleDose_num": 1},
   {"value": 3, "unit": "mg", "perKg": false, "route": "IM", "frequency": "Single dose (diagnostic test)", "doseBasis": "fixed", "label": "Pheochromocytoma diagnosis — child/adolescent IM single dose (HL; adult 5 mg)", "notes": "HL pheochromocytoma diagnosis: child/adolescent 3 mg IM (1 mg IV); adult 5 mg IV/IM (p.1163). Patient resting supine; BP fall >35/24 mmHg is a positive test. Pre-op hypertension dosing differs (child 0.05-0.1 mg/kg/dose IM/IV, max 5 mg, 1-2 hr before surgery, repeat Q2-4 hr PRN).", "minAgeMonths": 12, "maxSingleDose_num": 3}
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor for hypotension (blood pressure) Q15 min \u00d7 4 then Q1 hr \u00d7 2"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1163 (Phentolamine Mesylate monograph)"
 },
 {
  "id": "f-phenylephrine-hcl-syrup",
  "name": "Phenylephrine HCL",
  "drugClass": "others, and generics",
  "category": "ivInfusion",
  "indications": ["Hypotension / shock (vasopressor bolus rows)", "Nasal/ocular decongestant forms (monograph)"],
  "contraindications": [],
  "dosing": [
                {
                    "min": 5,
                    "max": 20,
                    "unit": "mcg/kg/dose",
                    "perKg": true,
                    "route": "IV",
                    "maxDose": "500 mCg/dose",
                    "notes": "Child IV bolus 5-20 mcg/kg/dose Q10-15 min PRN, initial max 500 mcg/dose, subsequent max 1000 mcg/dose (Harriet Lane 24e p.1164).",
                    "maxSingleDose_num": 500,
                    "adultMaxDose_num": 500,
                    "doseBasis": "per-dose",
                    "label": "PER DOSE — child IV bolus (HL initial maximum) (age: at least 1 mo)",
                    "minAgeMonths": 1,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true,
                    "frequency": "Every 10-15 min PRN"
                },
                {
                    "value": 0.1,
                    "unit": "mg/kg/dose",
                    "perKg": true,
                    "route": "IM/SC",
                    "frequency": "Every 1-2 hours",
                    "maxDose": "5 mg/dose",
                    "notes": "IM/SC 0.1 mg/kg/dose Q1-2 hr PRN, max 5 mg/dose (Harriet Lane 24e p.1164).",
                    "maxSingleDose_num": 5,
                    "adultMaxDose_num": 5,
                    "doseBasis": "per-dose",
                    "label": "PER DOSE — child IM/SC (HL) (age: at least 1 mo)",
                    "minAgeMonths": 1,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                }
            ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1164 (Phenylephrine HCL monograph)"
 },
 {
  "id": "f-phosphorus-supplements-tablet",
  "name": "Phosphorus Supplements",
  "drugClass": "Electrolyte supplement",
  "category": "tablet",
  "indications": [
   "Maintenance/replacement"
  ],
  "contraindications": [
   "TID\u2013QID"
  ],
  "dosing": [
{"route": "IV", "frequency": "IV over 24 hours", "unit": "mg/kg/day", "perKg": true, "min": 15, "max": 45, "doseBasis": "per-day", "label": "PER DAY — child IV maintenance/replacement over 24 hr, capped at HL adult ceiling (age: at least 1 mo)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 2000, "maxDose": "2000 mg/day", "notes": "HL child IV maintenance 15-45 mg/kg over 24 hr (0.5-1.5 mmol/kg/24 hr); HL adult IV is 1.5-2 g over 24 hr, so this row is capped at 2000 mg/day and must never exceed the adult figure. Recommended IV rate at most 3.1 mg/kg/hr (0.1 mmol/kg/hr); with potassium salt the potassium infusion rate may limit further. Do not co-infuse with calcium-containing products. This is a 24-hour amount, not a bolus (Harriet Lane 24e p.1167)."},
{"route": "Oral", "frequency": "Three to four times daily (TID-QID)", "unit": "mg/kg/day", "perKg": true, "min": 30, "max": 90, "doseBasis": "per-day", "label": "DAILY TOTAL — child oral maintenance/replacement divided TID-QID, capped at HL adult ceiling (age: at least 1 mo; NOT a single dose)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 4500, "maxDose": "4500 mg/day", "notes": "HL child PO maintenance 30-90 mg/kg/24 hr (1-3 mmol/kg/24 hr) divided TID-QID; HL adult PO is 3-4.5 g/24 hr divided TID-QID, so this row is capped at 4500 mg/day. Daily total, not a single dose (Harriet Lane 24e p.1167)."},
{"route": "IV", "frequency": "Single dose IV over 4-6 hours", "unit": "mg/kg/dose", "perKg": true, "min": 5, "max": 10, "doseBasis": "per-dose", "label": "PER DOSE — acute hypophosphataemia IV over 4-6 hr (HL; HL states no mg maximum — no structured cap) (age: at least 1 mo)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL acute hypophosphataemia: 5-10 mg/kg/dose (0.16-0.32 mmol/kg/dose) IV over 4-6 hr. Recommended IV rate at most 3.1 mg/kg/hr; potassium-salt rate may be limited by the potassium rate. Do not co-infuse with calcium-containing products; monitor calcium, potassium and renal function (Harriet Lane 24e p.1167)."},
{"route": "IV", "frequency": "Single dose IV over 8-12 hours", "unit": "mg/kg/dose", "perKg": true, "min": 10, "max": 20, "doseBasis": "per-dose", "label": "PER DOSE — severe acute hypophosphataemia (phosphate under 1.5 mg/dL) IV over 8-12 hr (age: at least 1 mo)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL severe acute hypophosphataemia (phosphorus under 1.5 mg/dL): 10-20 mg/kg/dose (0.32-0.64 mmol/kg/dose) IV over 8-12 hr has been recommended. Recommended IV rate at most 3.1 mg/kg/hr; do not co-infuse with calcium-containing products (Harriet Lane 24e p.1167)."}
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "tetany",
   "hyperphosphatemia",
   "hyperkalemia",
   "or hypocalcemia"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1167 (Phosphorus Supplements monograph)"
 },
 {
  "id": "f-physostigmine-salicylate-syrup",
  "name": "Physostigmine Salicylate",
  "drugClass": "Cholinergic agent",
  "category": "ivInfusion",
  "indications": ["Anticholinergic toxicity reversal"],
  "contraindications": [
   "asthma, gangrene, diabetes, cardiovascular disease, gastrointestinal (GI) or genitourinary tract obstruction, any vagotonic state, and patients receiving choline esters or depolarizing neuromuscular blocking agents (e.g., decamethonium, succinylcholine)"
  ],
  "dosing": [
 {
  "value": 0.02,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IM/IV",
  "frequency": "May repeat every 5-10 min PRN to a maximum total of 2 mg", "notes": "HL child reversal of toxic anticholinergic effects: 0.02 mg/kg/dose IM/IV (max 0.5 mg/dose), administered at no more than 0.5 mg/min; may repeat every 5-10 min if no response or symptoms return, up to a maximum total of 2 mg (p.1168). Atropine must always be available. Toxicology guidance.", "maxCumulativeDose_num": 2, "maxDose": "0.5 mg/dose",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child 12 mo and over, anticholinergic toxicity reversal IM/IV (HL; max total 2 mg)",
  "minAgeMonths": 12,
  "maxSingleDose_num": 0.5
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor INR Q24 hr until INR <4",
   "Monitor INR Q12 hr and give PO vitamin K (dose may be repeated Q12\u201324 hr PRN): <40 kg: 0.06 mg/kg PO \u00d7 1 \u2265 40 kg: 5\u201310 mg PO \u00d7 1"
  ],
  "adverseReactions": [
   "seizures",
   "arrhythmias",
   "bradycardia",
   "GI symptoms",
   "other cholinergic effects"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1168 (Physostigmine Salicylate monograph)"
 },
 {
  "id": "f-pilocarpine-hcl-tablet",
  "name": "Pilocarpine HCL",
  "drugClass": "as Isopto Carpine",
  "category": "topical",
  "indications": [
   "Xerostomia"
  ],
  "contraindications": [
   "Acute iritis or anterior chamber inflammation",
   "Uncontrolled asthma"
  ],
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
  "adverseReactions": [
   "transient blurred or dim/dark vision",
   "stinging",
   "burning",
   "lacrimation",
   "headache",
   "vitreous floaters",
   "retinal detachment"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1169 (Pilocarpine HCL monograph)"
 },
 {
  "id": "f-pimecrolimus-tablet",
  "name": "Pimecrolimus",
  "drugClass": "Topical immunosuppressant, calcineurin inhibitor",
  "category": "topical",
  "indications": ["Atopic dermatitis (second-line topical)"],
  "contraindications": [],
  "dosing": [
   {
    "unit": "application",
    "perKg": false,
    "calculable": false,
    "doseBasis": "non-calculable",
    "route": "Topical",
    "label": "Cream \u2014 apply thin layer twice daily",
    "notes": "Pimecrolimus 1% cream is topical only: apply a thin layer to affected skin twice daily. Not an oral dose. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "frequency": "Twice daily"
   }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "Burning at the application site, headache, viral infections",
   "Pyrexia"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1170 (Pimecrolimus monograph)"
 },
 {
  "id": "f-piperacillin-with-tazobactam-ivInfusion",
  "name": "Piperacillin with Tazobactam",
  "drugClass": "(extended spectrum with \u03b2 -lactamase inhibitor)",
  "category": "syrup",
  "indications": ["Serious bacterial infections incl. intra-abdominal, pneumonia and cystic-fibrosis exacerbation"],
  "contraindications": [],
  "dosing": [
{"route": "IV", "frequency": "Every 6-8 hours (band-dependent)", "unit": "mg/kg/dose (piperacillin component)", "perKg": true, "doseBasis": "non-calculable", "label": "Neonate/infant under 2 mo, age/PMA/weight-banded table (HL limited data; not calculable - PMA not an app input)", "notes": "HL neonate/infant (limited data): 2 kg and under - 7 days and under 100 mg/kg/dose Q8 hr; 8-28 days at 30 wk PMA and under 100 Q8 hr, over 30 wk PMA 80 Q6 hr; 29-60 days 80 Q6 hr. Over 2 kg, 60 days and under: 80 mg/kg/dose Q6 hr (Harriet Lane 24e p.1170). Confirm exact age/PMA/weight band - not calculated here.", "calculable": false, "value": 100},
{"route": "IV", "frequency": "Every 6 hours", "unit": "mg/kg/dose (piperacillin component)", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — infant 2-9 mo, severe infection/nosocomial pneumonia (HL)", "notes": "HL severe infections/nosocomial pneumonia 2-9 mo: 80 mg/kg/dose IV Q6 hr; max dose all ages 16 g/24 hr (Harriet Lane 24e p.1170).", "minAgeMonths": 2, "maxAgeMonths": 9, "maxDailyDose_num": 16000, "maxDose": "16000 mg/day", "value": 80},
{"route": "IV", "frequency": "Every 8 hours", "unit": "mg/kg/dose (piperacillin component)", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — infant 2-9 mo, appendicitis/peritonitis (HL)", "notes": "HL appendicitis/peritonitis 2-9 mo: 80 mg/kg/dose IV Q8 hr (interval may shorten to Q6 hr); max 16 g/24 hr (Harriet Lane 24e p.1170).", "minAgeMonths": 2, "maxAgeMonths": 9, "maxDailyDose_num": 16000, "maxDose": "16000 mg/day", "value": 80},
{"route": "IV", "frequency": "Every 6 hours", "unit": "mg/kg/dose (piperacillin component)", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — child/adolescent over 9 mo, severe infection/nosocomial pneumonia (HL; max 4000 mg/dose)", "notes": "HL severe infections/nosocomial pneumonia, over 9 mo child/adolescent: 100 mg/kg/dose (max 4000 mg/dose) IV Q6 hr; max 16 g/24 hr. Lengthening infusion to 4 hr may enhance pharmacodynamics (Harriet Lane 24e p.1170).", "minAgeMonths": 9, "minAgeExclusive": true, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 4000, "maxDailyDose_num": 16000, "maxDose": "4000 mg/dose", "value": 100},
{"route": "IV", "frequency": "Every 8 hours", "unit": "mg/kg/dose (piperacillin component)", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — child/adolescent over 9 mo, appendicitis/peritonitis, 40 kg and under (HL; max 3000 mg/dose)", "notes": "HL appendicitis/peritonitis over 9 mo, 40 kg and under: 100 mg/kg/dose (max 3000 mg/dose) IV Q8 hr; max 16 g/24 hr (Harriet Lane 24e p.1170).", "minAgeMonths": 9, "minAgeExclusive": true, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxWeightKg": 40, "maxSingleDose_num": 3000, "maxDailyDose_num": 16000, "maxDose": "3000 mg/dose", "value": 100},
{"route": "IV", "frequency": "Every 6 hours", "unit": "mg/dose", "perKg": false, "doseBasis": "fixed", "maxSingleDose_num": 3000, "label": "Fixed dose — child/adolescent over 9 mo, appendicitis/peritonitis, over 40 kg, 3 g/dose (HL; max 16 g/day)", "notes": "HL appendicitis/peritonitis over 9 mo, over 40 kg: 3 g/dose IV Q6 hr; max 16 g/24 hr (Harriet Lane 24e p.1170).", "minAgeMonths": 9, "minAgeExclusive": true, "maxAgeMonths": 216, "maxAgeExclusive": true, "minWeightKg": 40, "minWeightExclusive": true, "maxDailyDose_num": 16000, "maxDose": "16000 mg/day", "value": 3000},
{"route": "IV", "frequency": "Divided every 4-6 hours", "unit": "mg/kg/day (piperacillin component)", "perKg": true, "doseBasis": "per-day", "label": "DAILY TOTAL — cystic fibrosis antipseudomonal, all ages in this app under 18 yr, divided Q4-6 hr (HL; max 24 g/day; NOT a single dose)", "notes": "HL cystic fibrosis (all ages): 350-600 mg/kg/24 hr IV divided Q4-6 hr, max 24 g/24 hr (Harriet Lane 24e p.1170). Daily total, not a single dose.", "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 24000, "maxDose": "24000 mg/day", "min": 350, "max": 600}
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1170 (Piperacillin with Tazobactam monograph)"
 },
 {
  "id": "f-polyethylene-glycol-electrolyte-solution-syrup",
  "name": "Polyethylene Glycol\u2014electrolyte Solution",
  "drugClass": "including generics Bowel evacuant, osmotic laxative",
  "category": "syrup",
  "indications": [
   "L/kg/hr until rectal effluent is clear"
  ],
  "contraindications": [
   "Polyethylene glycol hypersensitivity"
  ],
  "dosing": [
 {
  "value": 1.5,
  "unit": "g/kg/day",
  "perKg": true,
  "route": "Oral",
  "notes": "Daily total — NOT a single dose. 1.5 g/kg/day Oral. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL 2 yr and over bowel cleansing 1.5 g/kg/day, max 100 g/day x 4 days (p.1172).",
  "doseBasis": "per-day",
  "frequency": "Daily total x 4 days (division not stated in HL)", "label": "DAILY TOTAL — child 2 yr and over, bowel cleansing (MiraLax-type) x 4 days (HL; max 100 g/day)",
  "minAgeMonths": 24,
  "maxDailyDose_num": 100,
  "maxDose": "100 g/day"
 },
 {
  "min": 0.25,
  "max": 1.42,
  "unit": "g/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Twice daily",
  "notes": "Daily total — NOT a single dose. 0.25–1.42 g/kg/day Oral, Twice daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL constipation range 0.25-1.42 g/kg/day; do not exceed 17 g/day (p.1172).",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 18 mo to 11 yr, constipation divided BID (HL limited data; max 17 g/day)",
  "minAgeMonths": 18,
  "maxAgeMonths": 144, "maxAgeExclusive": true,
  "maxDailyDose_num": 17,
  "maxDose": "17 g/day"
 },
 {
  "min": 1,
  "max": 1.5,
  "unit": "g/kg/day",
  "perKg": true,
  "route": "Oral",
  "notes": "Daily total — NOT a single dose. 1–1.5 g/kg/day Oral. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL over 3 yr impaction 1-1.5 g/kg/day, max 100 g/day (p.1172).",
  "doseBasis": "per-day",
  "frequency": "Daily total x 3-6 days (division not stated in HL)", "label": "DAILY TOTAL — child over 3 yr, fecal impaction (MiraLax-type) x 3-6 days (HL; max 100 g/day)",
  "minAgeMonths": 36,
  "minAgeExclusive": true,
  "maxDailyDose_num": 100,
  "maxDose": "100 g/day"
 }
],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor electrolytes, blood urea nitrogen, serum glucose, and urine osmolality with prolonged administration"
  ],
  "adverseReactions": [
   "Nausea, abdominal bloating, cramping",
   "Flatulence"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1172 (Polyethylene Glycol\u2014electrolyte Solution monograph)"
 },
 {
  "id": "f-polymyxin-b-sulfate-and-trimethoprim-sulfate-ivInfusion",
  "name": "Polymyxin B Sulfate and Trimethoprim Sulfate",
  "drugClass": "Solution Topical antibiotic (ophthalmic preparations listed)",
  "category": "topical",
  "indications": ["Bacterial conjunctivitis (ophthalmic)"],
  "contraindications": [],
  "dosing": [
   {
    "unit": "application",
    "perKg": false,
    "route": "Ophthalmic/Otic (preparation-specific)",
    "notes": "application Ophthalmic/Otic (preparation-specific). Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable"
   , "calculable": false, "label": "Non-calculable — see notes" }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1173 (Polymyxin B Sulfate and Trimethoprim Sulfate monograph)"
 },
 {
  "id": "f-polymyxin-b-sulfate-neomycin-sulfate-hydrocortisone-otic-syrup",
  "name": "Polymyxin B Sulfate, Neomycin Sulfate, Hydrocortisone Otic",
  "drugClass": "Otic Topical otic antibiotic",
  "category": "topical",
  "indications": ["Otitis externa (otic antibiotic-steroid)"],
  "contraindications": [
   "Patients with active varicella",
   "Herpes simplex",
   "In cases with perforated eardrum (possible ototoxicity)"
  ],
  "dosing": [
   {
    "unit": "application",
    "perKg": false,
    "route": "Ophthalmic/Otic (preparation-specific)",
    "notes": "application Ophthalmic/Otic (preparation-specific). Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable"
   , "calculable": false, "label": "Non-calculable — see notes" }
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [
   "cutaneous sensitization"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1174 (Polymyxin b sulfate, neomycin sulfate, monograph)"
 },
 {
  "id": "f-posaconazole-syrup",
  "name": "Posaconazole",
  "drugClass": "Antifungal agent",
  "category": "syrup",
  "indications": ["Invasive fungal infection prophylaxis/treatment (specialist)"],
  "contraindications": [
   "IV once daily"
  ],
  "dosing": [
   {
    "unit": "mg",
    "perKg": false,
    "calculable": false,
    "route": "Oral/IV (formulation-specific)",
    "label": "Formulation- and weight-specific \u2014 not calculable from a single row",
    "notes": "Formulation- and weight-specific \u2014 not calculable from a single row. Non-calculable in this app \u2014 use the stated band/table or specialist guidance; do not treat as a fixed dose for every child. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable"
   }
  ],
  "formulations": [
   "Noxafil, Noxafil PowderMix, and generics Antifungal agent C 3 Yes Yes No Delayed-release tabs: 100 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1174 (Posaconazole monograph)"
 },
 {
  "id": "f-potassium-iodide-syrup",
  "name": "Potassium Iodide",
  "drugClass": "Antithyroid agent",
  "category": "syrup",
  "indications": ["Thyrotoxicosis / thyroid storm adjunct (specialist)", "Radiation thyroid protection (monograph use)"],
  "contraindications": [
   "pregnancy, hyperkalemia, iodine-induced goiter, and hypothyroidism"
  ],
  "dosing": [
   {
    "min": 50,
    "max": 250,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Three times daily",
    "notes": "Thyrotoxicosis: child 50-250 mg PO three times daily. Sporotrichosis: start 50 mg three times daily and titrate to the lesser of 50 mg/kg/dose or 2000-2500 mg three times daily \u2014 the gram figure is a titrated maximum, never a starting dose. Neonatal Graves: 50-100 mg once daily. Specialist only. Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Specialist dosing \u2014 indication bands in notes, not a starting dose",
    "calculable": false
   },
   {
    "min": 2000,
    "max": 2500,
    "unit": "mg",
    "perKg": false,
    "route": "Oral",
    "frequency": "Three times daily",
    "notes": "Thyrotoxicosis: child 50-250 mg PO three times daily. Sporotrichosis: start 50 mg three times daily and titrate to the lesser of 50 mg/kg/dose or 2000-2500 mg three times daily \u2014 the gram figure is a titrated maximum, never a starting dose. Neonatal Graves: 50-100 mg once daily. Specialist only. Confirm indication and organ function in the current formulary before prescribing.",
    "doseBasis": "non-calculable",
    "label": "Specialist dosing \u2014 indication bands in notes, not a starting dose",
    "calculable": false
   }
  ],
  "formulations": [
   "Tabs: Iosat [OTC]: 65 mg (50 mg iodine), 130 mg ThyroSafe [OTC]: 65 mg"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Monitor thyroid function tests"
  ],
  "adverseReactions": [],
  "reference": "Harriet Lane 24e Ch.31, p.1176 (Potassium Iodide monograph)"
 },
 {
  "id": "f-penicillin-g-benzathine-procaine",
  "name": "Penicillin G Benzathine and Procaine",
  "drugClass": "Penicillin antibiotic (IM depot)",
  "category": "ivInfusion",
  "indications": [
   "Streptococcal infection requiring depot IM penicillin (specialist guidance)"
  ],
  "contraindications": [
   "Penicillin hypersensitivity"
  ],
  "dosing": [
   {
    "unit": "units",
    "perKg": false,
    "calculable": false,
    "doseBasis": "non-calculable",
    "route": "IM",
    "frequency": "Once",
    "label": "Weight-banded IM dose \u2014 not calculable from a single row",
    "notes": "Weight-banded single IM dose: under 14 kg 600,000 units; 14 to under 27 kg 900,000\u20131,200,000 units; larger children/adults 1,200,000\u20132,400,000 units depending on product/indication. Do not use for syphilis. IM only \u2014 never IV."
   }
  ],
  "formulations": [
   "Bicillin C-R IM injection"
  ],
  "metabolism": "",
  "excretion": "",
  "monitoring": [
   "Allergic reaction after IM injection"
  ],
  "adverseReactions": [
   "Hypersensitivity reaction",
   "Injection-site pain"
  ],
  "reference": "Harriet Lane 24e Ch.31, p.1158 (Penicillin G preparations - benzathine and procaine monograph)"
 }
];
