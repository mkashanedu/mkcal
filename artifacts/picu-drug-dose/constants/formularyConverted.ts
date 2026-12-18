// Formulary drugs converted into calculator format — audit-fixed 2026-12-12 (Domain A).
// One primary calculable basis per regimen: per-day rows are labelled daily totals and
// duplicate per-day rows beside a per-dose row were removed. Caps are structured numeric
// fields with explicit basis (maxSingleDose_num / maxDailyDose_num); prose is never parsed
// for caps. BSA/weight-band regimens are calculable:false. Notes are rewritten in own
// words; dose figures cite Harriet Lane 24e Ch.31 unless the reference states otherwise.
// Ampicillin-sulbactam duplicate removed (canonical entry in constants/drugs.ts).
import type { Drug } from './drugs';
export const CONVERTED_DRUGS: Drug[] = [
    {
        "id": "fx-albendazole",
        "name": "Albendazole",
        "category": "antiparasitic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Single dose (soil-transmitted helminths)",
                "notes": "400 mg PO single dose only if over 2 yr AND over 10 kg. Other indications are weight-based (see monograph). Confirm indication and organ function in the current formulary before prescribing.",
                "maxDose": "400 mg/dose",
                "unit": "mg",
                "perKg": false,
                "value": 400,
                "maxSingleDose_num": 400,
                "adultMaxDose_num": 400,
                "doseBasis": "fixed",
                "label": "Single dose \u2014 over 2 yr and over 10 kg (soil-transmitted helminths)",
                "minAgeMonths": 24, "minAgeExclusive": true,
                "minWeightKg": 10,
                "minWeightExclusive": true
            }
        ],
        "indications": [
            "Soil-transmitted helminths (roundworm, hookworm, whipworm)",
            "Neurocysticercosis",
            "Hydatid disease (Echinococcus)",
            "Giardiasis (alternative)",
            "Soil-transmitted helminths in young children (roundworm, hookworm, whipworm)",
            "Neurocysticercosis (in combination with steroids)",
            "Hydatid disease"
        ],
        "contraindications": [
            "Age < 2 years (relative)",
            "Known hypersensitivity",
            "Pregnancy (Category D \u2014 teratogenic in animals)",
            "Ocular cysticercosis (before anti-inflammatory cover)",
            "Age < 2 years (limited data \u2014 weigh risk/benefit)",
            "Pregnancy (teratogenic \u2014 avoid)",
            "Ocular cysticercosis (before adequate steroid cover)"
        ],
        "formulations": [
            "200 mg tablet",
            "400 mg tablet (chewable)",
            "400 mg/10 mL suspension (40 mg/mL)"
        ],
        "monitoring": [
            "Liver function tests (especially with prolonged use)",
            "CBC (risk of leukopenia/aplastic anaemia with extended therapy)",
            "Neurological status and corticosteroid cover for neurocysticercosis",
            "LFTs (prolonged use)",
            "CBC (prolonged use)",
            "Clinical response"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "WHO Essential Medicines"
    },
    {
        "id": "fx-amlodipine",
        "name": "Amlodipine",
        "category": "cardiovascular",
        "doses": [
                {
                    "route": "Oral",
                    "frequency": "Once daily to twice daily",
                    "notes": "Start 0.1 mg/kg/dose PO once daily-BID under 6 yr; may increase to max 0.6 mg/kg/day up to 5 mg/day. Age 6-17 yr: fixed 2.5 mg once daily, max 10 mg/day (Harriet Lane 24e p.859).",
                    "maxDose": "5 mg/day",
                    "unit": "mg/kg/dose",
                    "perKg": true,
                    "min": 0.1,
                    "max": 0.1,
                    "maxDailyDose_num": 5,
                    "doseBasis": "per-dose",
                    "label": "PER DOSE — child 12 mo to under 6 yr hypertension, starting dose (HL)",
                    "minAgeMonths": 12,
                    "maxAgeMonths": 72,
                    "maxAgeExclusive": true,
                    "maxSingleDose_num": 5
                }
            ],
        "indications": [
            "Hypertension",
            "Chronic stable angina (older children/adolescents)"
        ],
        "contraindications": [
            "Known hypersensitivity to dihydropyridines",
            "Severe aortic stenosis",
            "Cardiogenic shock"
        ],
        "formulations": [
            "2.5 mg tablet",
            "5 mg tablet",
            "10 mg tablet"
        ],
        "monitoring": [
            "Blood pressure (before and after each dose titration)",
            "Heart rate",
            "Peripheral oedema",
            "Liver function with prolonged use"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.859 (Amlodipine monograph)"
    },
    {
        "id": "fx-amoxicillin",
        "name": "Amoxicillin",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral, divided BID",
                "frequency": "Every 12 hours",
                "notes": "Per dose = half the daily total 25-45 mg/kg/day divided Q12 hr; high-dose regimens differ (Harriet Lane 24e p.860). Not a neonatal dose.",
                "maxDose": "875 mg/dose",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 12.5,
                "max": 22.5,
                "adultMaxDose_num": 875,
                "maxSingleDose_num": 875,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 3 mo and over standard dose (half of 25-45 mg/kg/day divided BID; HL neonate to 3 mo is 20-30 mg/kg/day divided Q12 hr, not this row)",
                "minAgeMonths": 3
            }
        ],
        "indications": [
            "Otitis media",
            "Community-acquired pneumonia (mild)",
            "Streptococcal pharyngitis",
            "Urinary tract infection",
            "Skin and soft tissue infections",
            "Community-acquired pneumonia",
            "UTI"
        ],
        "contraindications": [
            "Penicillin or aminopenicillin allergy",
            "Infectious mononucleosis (risk of ampicillin rash)",
            "Penicillin allergy",
            "Infectious mononucleosis (risk of rash)"
        ],
        "formulations": [
            "250 mg tablet",
            "500 mg tablet",
            "875 mg tablet",
            "125 mg/5 mL suspension",
            "250 mg/5 mL suspension"
        ],
        "monitoring": [
            "Clinical response at 48\u201372 hours",
            "Signs of allergic reaction",
            "GI tolerance",
            "Renal function if prolonged use",
            "Clinical response at 48\u201372 hr"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.860 (Amoxicillin monograph)"
    },
    {
        "id": "fx-amoxicillin-clavulanate",
        "name": "Amoxicillin-Clavulanate",
        "genericName": "Co-amoxiclav",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral, divided BID",
                "frequency": "Every 12 hours",
                "notes": "Per dose = half of 25-45 mg/kg/day (amoxicillin component) divided Q12 hr. Infant 1-<3 mo: 30 mg/kg/day divided Q12 hr (Harriet Lane 24e p.860).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 12.5,
                "max": 22.5,
                "adultMaxDose_num": 875,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child 3 mo and over BID regimen (half of 25-45 mg/kg/day, amoxicillin component)",
                "minAgeMonths": 3,
                "maxSingleDose_num": 875
            }
        ],
        "indications": [
            "Otitis media (treatment failure or chronic)",
            "Sinusitis",
            "Community-acquired pneumonia (beta-lactamase producing organisms)",
            "Skin/soft tissue infections",
            "UTI (resistant organisms)",
            "Animal bite wounds",
            "Otitis media (treatment failure)",
            "Lower respiratory tract infections"
        ],
        "contraindications": [
            "Penicillin allergy",
            "History of amoxicillin-clavulanate-associated jaundice/hepatic dysfunction",
            "Severe renal impairment (adjust dose)",
            "History of co-amoxiclav associated cholestatic jaundice"
        ],
        "formulations": [
            "250/125 mg tablet",
            "500/125 mg tablet",
            "875/125 mg tablet",
            "125/31.25 mg per 5 mL suspension",
            "250/62.5 mg per 5 mL suspension",
            "600/42.9 mg per 5 mL suspension (high-dose)"
        ],
        "monitoring": [
            "Liver function (ALT/AST) with prolonged use",
            "Signs of GI intolerance",
            "Clinical response",
            "Renal function",
            "Liver function (cholestasis risk)",
            "GI tolerance (higher diarrhoea rate than amoxicillin alone)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.860 (Amoxicillin monograph)",
        "renalFlag": "caution"
    },
    {
        "id": "fx-atenolol",
        "name": "Atenolol",
        "category": "cardiovascular",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily or divided BID",
                "notes": "HL hypertension, child and adolescent: 0.5-1 mg/kg/dose PO once daily-BID; maximum 2 mg/kg/day up to 100 mg/day (p.873). The figure is per dose, not per day. Infantile haemangioma dosing (infant, start 0.5 mg/kg/dose once daily) is a different indication and is not this row.",
                "maxDose": "100 mg/day",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.5,
                "max": 1,
                "maxDailyDose_num": 100,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child/adolescent 12 mo and over, once daily to BID (HL 'child'; max 2 mg/kg/day)",
                "minAgeMonths": 12,
                "maxDailyDosePerKg_num": 2
            }
        ],
        "indications": [
            "Hypertension",
            "Arrhythmia (SVT prophylaxis)",
            "Long QT syndrome (adjunct)",
            "Migraine prophylaxis"
        ],
        "contraindications": [
            "Sinus bradycardia",
            "Heart block (2nd/3rd degree)",
            "Cardiogenic shock",
            "Severe asthma/reactive airway disease",
            "Decompensated heart failure"
        ],
        "formulations": [
            "25 mg tablet",
            "50 mg tablet",
            "100 mg tablet"
        ],
        "monitoring": [
            "Heart rate (hold if HR <60 bpm)",
            "Blood pressure",
            "ECG (PR interval)",
            "Blood glucose (may mask hypoglycaemia)",
            "Respiratory status in asthmatics"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.873 (Atenolol monograph)",
        "renalFlag": "caution"
    },
    {
        "id": "fx-azithromycin",
        "name": "Azithromycin",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily Day 1, then 5 mg/kg/day Days 2–5",
                "notes": "HL community-acquired pneumonia (3 mo and over) and pertussis (6 mo and over): 10 mg/kg PO day 1 (max 500 mg), then 5 mg/kg/day (max 250 mg/day) days 2-5. Pertussis at 1 to under 6 mo is 10 mg/kg once daily x 5 days (no maximum stated) - not this row. Pharyngitis/tonsillitis uses the separate 12 mg/kg/day row below, NOT this 10-then-5 course (Harriet Lane 24e p.878).",
                "maxDose": "500 mg/day",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 10,
                "maxDailyDose_num": 500,
                "doseBasis": "per-dose",
                "label": "PER DOSE — CAP infant/child 3 mo and over / pertussis 6 mo and over, day 1 (then 5 mg/kg/day days 2-5; HL)",
                "minAgeMonths": 3
            },
            {
                "route": "Oral",
                "frequency": "Once daily x 5 days",
                "notes": "HL group A streptococcal pharyngitis/tonsillitis 2-15 yr: 12 mg/kg/day PO once daily x 5 days, max 500 mg/day. Do NOT use the CAP/pertussis 10-then-5 course for pharyngitis - days 2-5 would under-dose (Harriet Lane 24e p.878).",
                "maxDose": "500 mg/day",
                "unit": "mg/kg/day",
                "perKg": true,
                "value": 12,
                "maxDailyDose_num": 500,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — pharyngitis/tonsillitis, child 2-15 yr, once daily x 5 days (HL; NOT the CAP 10-then-5 course)",
                "minAgeMonths": 24,
                "maxAgeMonths": 192,
                "maxAgeExclusive": true
            }
        ],
        "indications": [
            "Community-acquired pneumonia (atypical organisms)",
            "Streptococcal pharyngitis (penicillin-allergic)",
            "Chlamydia trachomatis",
            "Mycobacterium avium complex (MAC) prophylaxis",
            "Pertussis",
            "Otitis media (5-day course)",
            "Pharyngitis/tonsillitis (penicillin-allergic)",
            "Otitis media (5-day Z-pack equivalent)"
        ],
        "contraindications": [
            "Known hypersensitivity to macrolides",
            "Known QT prolongation or concurrent QT-prolonging drugs (relative)",
            "Severe hepatic impairment",
            "Concurrent ergotamine",
            "Macrolide hypersensitivity",
            "QT prolongation"
        ],
        "formulations": [
            "250 mg tablet",
            "500 mg tablet",
            "200 mg/5 mL suspension (40 mg/mL)"
        ],
        "monitoring": [
            "QTc (ECG if risk factors)",
            "Liver function with prolonged use",
            "Clinical response",
            "Hearing with prolonged/high-dose use",
            "QTc if risk factors",
            "Liver function",
            "GI tolerance"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.878 (Azithromycin monograph)"
    },
    {
        "id": "fx-bisacodyl",
        "name": "Bisacodyl",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily at bedtime",
                "notes": "Harriet Lane 24e p.887 gives fixed age-banded doses (3-10 yr 5 mg once daily; over 10 yr 5-10 mg once daily), not 0.3 mg/kg. This row is not calculable; select the age band.",
                "maxDose": "10 mg/dose",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 0.3,
                "adultMaxDose_num": 10,
                "maxSingleDose_num": 10,
                "doseBasis": "non-calculable",
                "label": "UNVERIFIED per-kg figure — HL dose is age-banded fixed dose (see notes); do not calculate by weight",
                "calculable": false
            }
        ],
        "indications": [
            "Constipation (short-term relief)",
            "Bowel preparation before procedures/surgery"
        ],
        "contraindications": [
            "Age < 3 years",
            "Intestinal obstruction or ileus",
            "Acute abdominal conditions",
            "Inflammatory bowel disease (acute phase)",
            "Dehydration or electrolyte imbalance"
        ],
        "formulations": [
            "5 mg enteric-coated tablet"
        ],
        "monitoring": [
            "Stool frequency and consistency",
            "Electrolytes with prolonged use (risk of hypokalaemia)",
            "Abdominal pain/cramping (discontinue if severe)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.887 (Bisacodyl monograph)"
    },
    {
        "id": "fx-carbamazepine",
        "name": "Carbamazepine",
        "category": "antiepileptic",
        "doses": [
            {
                "route": "Oral, divided BID–TID",
                "frequency": "Every 8–12 hours",
                "notes": "Daily total — NOT a single dose. HL under-6 yr initial 10-20 mg/kg/day PO divided BID-TID (QID for oral suspension); increment every 5-7 days to max 35 mg/kg/day (per-kg ceiling structured). Therapeutic level 4-12 mg/L; 6-12 yr and over-12 dosing/maxima differ in monograph (Harriet Lane 24e p.901-902).",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 10,
                "max": 20,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 1 mo to under 6 yr, initial dose divided BID-TID (HL; NOT a single dose)",
                "minAgeMonths": 1,
                "maxAgeMonths": 72,
                "maxAgeExclusive": true,
                "maxDailyDosePerKg_num": 35
            },
            {
                "route": "Oral, divided BID-QID",
                "frequency": "Twice to four times daily (BID-QID)",
                "notes": "Daily total — NOT a single dose. HL 6-12 yr maintenance 20-30 mg/kg/day PO divided BID-QID (usual 400-800 mg/day, max 1000 mg/day structured); initial dose is 10 mg/kg/day divided BID (QID suspension, max 100 mg/dose BID or 50 mg/dose QID suspension), incremented 100 mg/day weekly — titrate, do not start at maintenance (Harriet Lane 24e p.902). Therapeutic level 4-12 mg/L.",
                "unit": "mg/kg/day", "perKg": true, "min": 20, "max": 30, "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 6-12 yr, maintenance divided BID-QID (HL; max 1000 mg/day; NOT a single dose)",
                "minAgeMonths": 72, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDose_num": 1000, "maxDose": "1000 mg/day"
            },
            {
                "route": "Oral, divided BID-QID",
                "frequency": "Twice to four times daily (BID-QID)",
                "notes": "Daily total — NOT a single dose. HL over-12-yr maintenance 800-1200 mg/day PO divided BID-QID, but max dose at 12-15 yr is 1000 mg/day (structured here, so this row shows 800-1000); initial 200 mg BID (100 mg/dose QID suspension), incremented 200 mg/day weekly (Harriet Lane 24e p.902). Therapeutic level 4-12 mg/L.",
                "unit": "mg/day", "perKg": false, "min": 800, "max": 1000, "doseBasis": "per-day",
                "label": "DAILY TOTAL — adolescent 13-15 yr, maintenance divided BID-QID (HL over-12-yr band; max 1000 mg/day at 12-15 yr; NOT a single dose)",
                "minAgeMonths": 156, "maxAgeMonths": 192, "maxAgeExclusive": true, "maxDailyDose_num": 1000, "maxDose": "1000 mg/day"
            },
            {
                "route": "Oral, divided BID-QID",
                "frequency": "Twice to four times daily (BID-QID)",
                "notes": "Daily total — NOT a single dose. HL over-12-yr maintenance 800-1200 mg/day PO divided BID-QID; max dose over 15 yr is 1200 mg/day structured (adult max 1.6-2.4 g/day is not this row) (Harriet Lane 24e p.902). Therapeutic level 4-12 mg/L.",
                "unit": "mg/day", "perKg": false, "min": 800, "max": 1200, "doseBasis": "per-day",
                "label": "DAILY TOTAL — adolescent/adult 16 yr and over, maintenance divided BID-QID (HL over-15-yr maximum, encoded from 16 yr partitioning against through-15th-year row; max 1200 mg/day; NOT a single dose)",
                "minAgeMonths": 192, "maxDailyDose_num": 1200, "maxDose": "1200 mg/day"
            }
        ],
        "indications": [
            "Focal (partial) seizures with or without secondary generalisation",
            "Trigeminal neuralgia",
            "Bipolar disorder (adjunct)",
            "Neuropathic pain",
            "Focal seizures (young children unable to swallow tablets)",
            "Generalised tonic-clonic seizures",
            "Neuropathic pain (trigeminal neuralgia)"
        ],
        "contraindications": [
            "Absence seizures or myoclonic epilepsy (may worsen)",
            "Concurrent MAOIs (within 14 days)",
            "Known hypersensitivity to tricyclics",
            "Bone marrow suppression",
            "AV block",
            "HLA-B*1502 positive patients (Asian ancestry \u2014 SJS/TEN risk)",
            "Absence or myoclonic seizures (worsens)",
            "HLA-B*1502 positive (Asian ancestry \u2014 SJS risk)",
            "Concurrent MAOIs"
        ],
        "formulations": [
            "100 mg tablet (chewable)",
            "200 mg tablet",
            "400 mg tablet",
            "Controlled-release formulations",
            "100 mg/5 mL suspension (20 mg/mL)"
        ],
        "monitoring": [
            "Serum carbamazepine levels (trough target 4\u201312 mg/L)",
            "CBC with differential (neutropenia risk)",
            "LFTs",
            "Serum sodium (SIADH)",
            "ECG if cardiac history",
            "HLA-B*1502 testing in high-risk populations before initiation",
            "Serum levels (4\u201312 mg/L)",
            "CBC (neutropenia)",
            "Sodium (SIADH)",
            "HLA-B*1502 screening"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.901 (Carbamazepine monograph)",
        "highAlert": true
    },
    {
        "id": "fx-cetirizine",
        "name": "Cetirizine",
        "category": "antihistamine",
        "doses": [
            { "value": 2.5, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Once daily", "doseBasis": "fixed", "label": "Age 6 mo to under 12 mo (HL; max 2.5 mg/day)", "notes": "HL cetirizine 6 mo to under 2 yr: 2.5 mg PO once daily; the increase to 2.5 mg Q12 hr applies only at 12-23 mo (p.921). Reduce dose in renal impairment.", "minAgeMonths": 6, "maxAgeMonths": 12, "maxAgeExclusive": true, "maxDailyDose_num": 2.5, "maxSingleDose_num": 2.5 },
            { "value": 2.5, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Once daily; may increase to twice daily (max 5 mg/day)", "doseBasis": "fixed", "label": "Age 12 mo to under 2 yr (HL; may increase to BID)", "notes": "HL cetirizine 12-23 mo: 2.5 mg PO once daily, may increase to max 2.5 mg PO Q12 hr (5 mg/day) (p.921). Reduce dose in renal impairment.", "minAgeMonths": 12, "maxAgeMonths": 24, "maxAgeExclusive": true, "maxDailyDose_num": 5, "maxSingleDose_num": 2.5 },
            { "route": "Oral", "frequency": "Once daily, or divided twice daily (max 5 mg/day)", "notes": "Initial 2.5 mg once daily; may increase to a maximum of 5 mg/day once daily or divided BID. Daily total, not a single dose.", "unit": "mg/day", "perKg": false, "min": 2.5, "max": 5, "maxDailyDose_num": 5, "doseBasis": "per-day", "label": "DAILY TOTAL — age 2-5 yr", "minAgeMonths": 24, "maxAgeMonths": 72, "maxAgeExclusive": true },
            { "route": "Oral", "frequency": "Once daily", "notes": "Fixed age-band dose once daily (Harriet Lane 24e). Reduce dose in renal impairment.", "unit": "mg/dose", "perKg": false, "min": 5, "max": 10, "maxDailyDose_num": 10, "doseBasis": "fixed", "label": "Age 6 yr and over (HL; max 10 mg/day)", "maxSingleDose_num": 10, "maxDose": "10 mg/day", "minAgeMonths": 72 }
        ],
        "indications": [
            "Allergic rhinitis (seasonal and perennial)",
            "Urticaria (acute and chronic)",
            "Atopic dermatitis (adjunct)",
            "Allergic conjunctivitis",
            "Allergic rhinitis",
            "Urticaria",
            "Atopic dermatitis (adjunct antipruritic)"
        ],
        "contraindications": [
            "Known hypersensitivity to cetirizine or hydroxyzine",
            "Severe renal impairment (reduce dose)",
            "End-stage renal disease",
            "Severe renal impairment (GFR < 10 mL/min)"
        ],
        "formulations": [
            "5 mg tablet",
            "10 mg tablet",
            "5 mg/5 mL syrup (1 mg/mL)",
            "1 mg/mL oral solution"
        ],
        "monitoring": [
            "Renal function if prolonged use",
            "Sedation level (less sedating than 1st-generation but may still cause drowsiness in some children)",
            "Urinary retention risk in predisposed patients",
            "Renal function",
            "Sedation level",
            "Clinical symptom response"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.921 (Cetirizine ± pseudoephedrine monograph)",
        "renalFlag": "caution"
    },
    {
        "id": "fx-cephalexin",
        "name": "Cephalexin",
        "genericName": "Cefalexin",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral, divided q6h",
                "frequency": "Every 6 hours",
                "notes": "Per dose = 25-50 mg/kg/day divided Q6 hr, max 2 g/day; severe infection 75-100 mg/kg/day (Harriet Lane 24e p.920). Not a neonatal dose.",
                "maxDose": "1000 mg/dose",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 6.25,
                "max": 12.5,
                "adultMaxDose_num": 1000,
                "maxSingleDose_num": 1000,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child mild-moderate infection (quarter of 25-50 mg/kg/day divided Q6 hr)",
                "minAgeMonths": 1,
                "maxDailyDose_num": 2000
            }
        ],
        "indications": [
            "Skin and soft tissue infections (SSTI)",
            "Streptococcal pharyngitis",
            "Uncomplicated UTI",
            "Bone and joint infections (step-down therapy)",
            "Impetigo",
            "Skin and soft tissue infections",
            "Impetigo (step-down)"
        ],
        "contraindications": [
            "Known hypersensitivity to cephalosporins",
            "Caution with penicillin allergy (cross-reactivity ~1\u20132%)",
            "Cephalosporin hypersensitivity",
            "Caution if severe penicillin allergy"
        ],
        "formulations": [
            "250 mg capsule/tablet",
            "500 mg capsule/tablet",
            "125 mg/5 mL suspension (25 mg/mL)",
            "250 mg/5 mL suspension (50 mg/mL)"
        ],
        "monitoring": [
            "Renal function with prolonged use",
            "Signs of superinfection",
            "Clinical response at 48\u201372 hours",
            "Renal function"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.920 (Cephalexin monograph)"
    },
    {
        "id": "fx-chloroquine",
        "name": "Chloroquine",
        "category": "antiparasitic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Day 1: 10 mg base/kg (max 600 mg); then 5 mg base/kg at 6, 24, 48 hr",
                "notes": "10 mg base/kg PO once (max 600 mg), then 5 mg base/kg at 6, 24 and 48 hr (max 300 mg/dose). Specialist/Red Book guidance (Harriet Lane 24e p.923).",
                "unit": "mg base/kg/dose",
                "perKg": true,
                "value": 10,
                "adultMaxDose_num": 600,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child malaria treatment, first dose (base)",
                "minAgeMonths": 1,
                "maxSingleDose_num": 600
            }
        ],
        "indications": [
            "Malaria treatment (P. vivax, P. ovale, P. malariae — susceptible strains)",
            "Malaria prophylaxis (susceptible areas)",
            "Lupus erythematosus (off-label, less preferred than hydroxychloroquine)",
            "Amoebiasis (hepatic, adjunct)"
        ],
        "contraindications": [
            "Retinal/visual field changes attributable to chloroquine",
            "Known hypersensitivity",
            "Concurrent amiodarone or other QT-prolonging agents",
            "G6PD deficiency (caution — haemolysis risk)"
        ],
        "formulations": [
            "150 mg base (250 mg phosphate) tablet",
            "300 mg base (500 mg phosphate) tablet"
        ],
        "monitoring": [
            "Ophthalmological exam (baseline and annually with prolonged use — retinopathy)",
            "ECG (QT interval)",
            "CBC",
            "G6PD status before initiation in high-risk populations"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.923 (Chloroquine phosphate monograph) | WHO Malaria Guidelines"
    },
    {
        "id": "fx-ciprofloxacin",
        "name": "Ciprofloxacin",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 12 hours",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 10,
                "label": "PER DOSE — child/adolescent 12 mo and over, mild/moderate infection oral (HL child/adolescent figure)",
                "notes": "20 mg/kg/day PO divided every 12 hours; maximum 1000 mg/day. Systemic dose — not eye/ear drops. Fluoroquinolone: use in under-18s only for specific indications. Confirm indication and organ function in the current formulary before prescribing. HL systemic figure is child/adolescent; there is no HL infant systemic dose — infant use is specialist-only extrapolation, not this row. Newborns use the neonatal IV/PMA row.",
                "doseBasis": "per-dose",
                "maxDailyDose_num": 1000,
                "maxDose": "1000 mg/day",
                "minAgeMonths": 12
            },
            {
                "route": "Oral",
                "frequency": "Every 12 hours",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 15,
                "max": 20,
                "label": "PER DOSE — child/adolescent 12 mo and over, severe infection oral (HL child/adolescent figure)",
                "notes": "HL severe infection: 30-40 mg/kg/day PO divided every 12 hours; maximum 1500 mg/day (p.930). Complicated UTI/pyelonephritis has its own wider 20-40 mg/kg/day row below. Confirm indication and organ function in the current formulary before prescribing. HL systemic figure is child/adolescent; there is no HL infant systemic dose — infant use is specialist-only extrapolation, not this row. Newborns use the neonatal IV/PMA row.",
                "doseBasis": "per-dose",
                "maxDailyDose_num": 1500,
                "maxDose": "1500 mg/day",
                "minAgeMonths": 12
            },
            {
                "route": "Oral",
                "frequency": "Every 12 hours",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 10,
                "max": 20,
                "label": "PER DOSE — child/adolescent 12 mo and over, complicated UTI/pyelonephritis oral (HL child/adolescent figure)",
                "notes": "HL complicated UTI or pyelonephritis (10-21 days): 20-40 mg/kg/day PO divided every 12 hours; maximum 1500 mg/day (p.930). This is the HL UTI figure - there is no HL 20-30 mg/kg/day UTI band. Mild/moderate infection is 20 mg/kg/day max 1000 mg/day (row above).",
                "doseBasis": "per-dose",
                "maxDailyDose_num": 1500,
                "maxDose": "1500 mg/day",
                "minAgeMonths": 12
            },
            {
                "route": "IV",
                "frequency": "Every 8-12 hours",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 10,
                "label": "PER DOSE — child/adolescent 12 mo and over, severe infection IV (HL child/adolescent figure; not the daily total)",
                "notes": "10 mg/kg/dose IV every 8-12 hours, maximum 400 mg/dose. This figure is a single dose, not a daily total. Systemic dose — not eye/ear drops. Fluoroquinolone: use in under-18s only for specific indications. HL systemic figure is child/adolescent; there is no HL infant systemic dose — infant use is specialist-only extrapolation, not this row. Newborns use the neonatal IV/PMA row.",
                "doseBasis": "per-dose",
                "maxDose": "400 mg/dose",
                "maxSingleDose_num": 400,
                "adultMaxDose_num": 400,
                "minAgeMonths": 12
            },
            {
                "route": "IV",
                "frequency": "Every 12 hours",
                "unit": "mg/kg/dose",
                "perKg": true,
                "label": "Neonate IV — by postmenstrual age (see notes, not calculated)",
                "notes": "Neonatal IV dose by postmenstrual age: under 34 wk 7.5-10 mg/kg/dose IV every 12 hours; at/after 34 wk 10-15 mg/kg/dose IV every 12 hours (limited PK data). Confirm PMA band before use — not calculated here because PMA is not an app input. Ophthalmic/otic preparations are drops by their own directions, never mg/kg. Confirm indication and organ function in the current formulary before prescribing. HL child/adolescent systemic rows start at 12 mo in this app; infant systemic use is specialist-only.",
                "calculable": false,
                "doseBasis": "non-calculable",
                "minAgeMonths": 0,
                "maxAgeMonths": 1,
                "maxAgeExclusive": true
            }
        ],
        "indications": [
            "Complicated UTI / pyelonephritis",
            "Typhoid fever",
            "Anthrax exposure prophylaxis/treatment",
            "Gram-negative infections (where alternatives unavailable)",
            "Meningococcal prophylaxis (single dose)",
            "Complicated UTI / pyelonephritis (young children unable to swallow tablets)",
            "Anthrax",
            "Gram-negative infections (where alternatives unavailable in young children)"
        ],
        "contraindications": [
            "Age < 18 yr (relative — avoid unless specific indication, e.g. anthrax, CF, complicated UTI)",
            "Concurrent tizanidine",
            "Known hypersensitivity to fluoroquinolones",
            "Tendon disease or previous fluoroquinolone tendinopathy",
            "Age < 18 yr (relative — avoid unless specific paediatric indication)",
            "Tendon disease history",
            "Known fluoroquinolone hypersensitivity"
        ],
        "formulations": [
            "250 mg tablet",
            "500 mg tablet",
            "750 mg tablet",
            "250 mg/5 mL suspension (50 mg/mL)",
            "500 mg/5 mL suspension (100 mg/mL)"
        ],
        "monitoring": [
            "Tendon pain/swelling (risk of tendinopathy/rupture)",
            "Serum creatinine/GFR",
            "Blood glucose (hypo/hyperglycaemia)",
            "CNS symptoms (seizures, confusion)",
            "QTc if risk factors",
            "Tendon pain (tendinopathy risk)",
            "Renal function",
            "CNS symptoms",
            "Glucose",
            "QTc"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.930 (Ciprofloxacin monograph)"
    },
    {
        "id": "fx-clarithromycin",
        "name": "Clarithromycin",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral, divided BID",
                "frequency": "Every 12 hours",
                "notes": "HL pharyngitis/tonsillitis: 15 mg/kg/day PO divided Q12 hr, max 500 mg/day for this indication (not 1 g/day) (Harriet Lane 24e p.932). Per dose = half the daily total.",
                "maxDose": "250 mg/dose",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 7.5,
                "adultMaxDose_num": 250,
                "maxSingleDose_num": 250,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child pharyngitis/tonsillitis (half of 15 mg/kg/day divided Q12 hr; HL max 500 mg/day for this indication)",
                "minAgeMonths": 1,
                "maxDailyDose_num": 500
            },
            {
                "route": "Oral, divided BID",
                "frequency": "Every 12 hours × 7–14 days",
                "notes": "HL pneumonia, acute maxillary sinusitis, uncomplicated skin infection, pertussis (from 1 mo) and MAC prophylaxis/treatment: 15 mg/kg/day PO divided Q12 hr, max 1 g/day (Harriet Lane 24e p.932-933). Pharyngitis/tonsillitis max is 500 mg/day — separate row above. Per dose = half the daily total.",
                "maxDose": "500 mg/dose",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 7.5,
                "adultMaxDose_num": 500,
                "maxSingleDose_num": 500,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child pneumonia/sinusitis/skin/pertussis/MAC (half of 15 mg/kg/day divided Q12 hr; max 1 g/day)",
                "minAgeMonths": 1,
                "maxDailyDose_num": 1000
            },
            {
                "route": "Oral, divided BID",
                "frequency": "Every 12 hours × 7–14 days",
                "notes": "HL Helicobacter pylori: 20 mg/kg/day PO divided Q12 hr x 7-14 days, max 1 g/day, with amoxicillin and proton pump inhibitor with/without metronidazole (Harriet Lane 24e p.933). Per dose = half the daily total (10 mg/kg/dose).",
                "maxDose": "500 mg/dose",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 10,
                "adultMaxDose_num": 500,
                "maxSingleDose_num": 500,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child H. pylori eradication (half of 20 mg/kg/day divided Q12 hr; max 1 g/day)",
                "minAgeMonths": 1,
                "maxDailyDose_num": 1000
            }
        ],
        "indications": [
            "Community-acquired pneumonia (atypical)",
            "Pharyngitis/tonsillitis (penicillin-allergic)",
            "H. pylori eradication (triple therapy)",
            "MAC prophylaxis/treatment in HIV",
            "Skin and soft tissue infections",
            "Pharyngitis (penicillin-allergic)",
            "H. pylori eradication",
            "MAC prophylaxis/treatment"
        ],
        "contraindications": [
            "Known hypersensitivity to macrolides",
            "Concurrent colchicine, ergotamines, cisapride, pimozide",
            "QT prolongation or history of cardiac arrhythmia",
            "Severe hepatic impairment",
            "Macrolide hypersensitivity",
            "Concurrent colchicine, ergotamine, cisapride, pimozide",
            "QT prolongation"
        ],
        "formulations": [
            "250 mg tablet",
            "500 mg tablet",
            "125 mg/5 mL suspension (25 mg/mL)",
            "250 mg/5 mL suspension (50 mg/mL)"
        ],
        "monitoring": [
            "QTc interval (ECG if risk factors)",
            "Liver function tests",
            "Drug interactions (strong CYP3A4 inhibitor)",
            "GI tolerance",
            "QTc interval",
            "Liver function",
            "Drug interactions (CYP3A4 inhibitor)",
            "Metallic taste (characteristic)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.932 (Clarithromycin monograph)"
    },
    {
        "id": "fx-clindamycin",
        "name": "Clindamycin",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral, divided q6–8h",
                "frequency": "Every 6–8 hours",
                "notes": "Daily total — NOT a single dose. 10–40 mg/kg/day Oral, divided q6–8h, Every 6–8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child over 1 mo oral 10-40 mg/kg/day, max 1.8 g/day (p.933).",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 10,
                "max": 40,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child over 1 mo/adolescent, oral divided Q6-8 hr (HL; NOT a single dose)",
                "minAgeMonths": 1,
                "minAgeExclusive": true,
                "maxDailyDose_num": 1800,
                "maxDose": "1800 mg/day"
            }
        ],
        "indications": [
            "MRSA skin and soft tissue infections (incl. oral step-down)",
            "Streptococcal pharyngitis / infections (penicillin-allergic)",
            "Dental infections",
            "Osteomyelitis (oral step-down)",
            "Anaerobic infections",
            "PCP prophylaxis (with primaquine)"
        ],
        "contraindications": [
            "Known hypersensitivity to lincosamides",
            "Previous clindamycin-associated pseudomembranous colitis",
            "Known lincosamide hypersensitivity"
        ],
        "formulations": [
            "75 mg capsule",
            "150 mg capsule",
            "300 mg capsule",
            "75 mg/5 mL oral solution (15 mg/mL)"
        ],
        "monitoring": [
            "Signs/symptoms of C. difficile-associated diarrhoea (CDAD)",
            "Liver function",
            "Clinical response",
            "Blood counts with prolonged use",
            "C. difficile-associated diarrhoea (CDAD)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.933 (Clindamycin monograph)"
    },
    {
        "id": "fx-clonazepam",
        "name": "Clonazepam",
        "category": "antiepileptic",
        "doses": [
            {
                "route": "Oral, divided BID–TID",
                "frequency": "Every 8–12 hours (titrate slowly)",
                "notes": "Daily total — NOT a single dose. 0.01–0.03 mg/kg/day Oral, divided BID–TID (HL initial; max initial 0.05), Every 8–12 hours (titrate slowly). This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL infant/child under 10 yr or under 30 kg initial 0.01-0.03, max initial 0.05 mg/kg/day; maintenance max 0.2 mg/kg/day (p.936).",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 0.01,
                "max": 0.03,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — infant/child 1 mo to under 10 yr, initial dose divided BID-TID (HL initial 0.01-0.03, max initial 0.05 mg/kg/day structured; NOT a single dose)",
                "minAgeMonths": 1,
                "maxAgeMonths": 120,
                "maxAgeExclusive": true,
                "maxDailyDosePerKg_num": 0.05
            }
        ],
        "indications": [
            "Absence seizures",
            "Myoclonic seizures",
            "Lennox-Gastaut syndrome (adjunct)",
            "Panic disorder (adolescents)",
            "Infantile spasms (West syndrome, adjunct)",
            "Infantile spasms (adjunct)"
        ],
        "contraindications": [
            "Severe hepatic impairment",
            "Acute narrow-angle glaucoma",
            "Known hypersensitivity to benzodiazepines",
            "Sleep apnoea (caution)",
            "Concurrent CNS depressants (increased respiratory depression risk)",
            "Sleep apnoea",
            "Concurrent CNS depressants (respiratory depression risk)"
        ],
        "formulations": [
            "0.5 mg tablet",
            "1 mg tablet",
            "2 mg tablet",
            "0.5 mg/5 mL oral solution",
            "2.5 mg/mL oral drops (0.1 mg per drop)"
        ],
        "monitoring": [
            "Seizure frequency",
            "CNS depression/sedation level",
            "Respiratory status",
            "LFTs",
            "Signs of dependence and tolerance with prolonged use",
            "Withdrawal symptoms if abruptly stopped",
            "CNS sedation/respiratory rate",
            "Behavioural changes",
            "Signs of dependence"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.936 (Clonazepam monograph)"
    },
    {
        "id": "fx-co-trimoxazole",
        "name": "Co-trimoxazole",
        "genericName": "Trimethoprim-Sulfamethoxazole (TMP-SMX)",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral, divided BID",
                "frequency": "Every 12 hours",
                "notes": "Dose is the trimethoprim component: 8-12 mg/kg/day divided BID, max 160 mg/dose. Not recommended under 2 mo except PCP prophylaxis (Harriet Lane 24e, sulfamethoxazole-trimethoprim monograph).",
                "unit": "mg TMP/kg/dose",
                "perKg": true,
                "min": 4,
                "max": 6,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 2 mo and over, minor/moderate infection (TMP component; half of 8-12 mg/kg/day)",
                "minAgeMonths": 2,
                "maxSingleDose_num": 160
            }
        ],
        "indications": [
            "Urinary tract infections",
            "Pneumocystis jirovecii pneumonia (PCP) treatment and prophylaxis",
            "Toxoplasmosis (alternative)",
            "Nocardia",
            "Stenotrophomonas maltophilia",
            "Prophylaxis in immunocompromised (HIV, transplant)",
            "PCP treatment and prophylaxis",
            "Shigellosis"
        ],
        "contraindications": [
            "Megaloblastic anaemia due to folate deficiency",
            "Sulfonamide hypersensitivity",
            "Severe hepatic or renal impairment",
            "Neonates < 2 months (risk of kernicterus \u2014 bilirubin displacement)",
            "Pregnancy at term",
            "Folate deficiency anaemia",
            "Neonates < 2 months (kernicterus)",
            "Severe hepatic/renal impairment"
        ],
        "formulations": [
            "Tablet 80/400 mg (single strength, SS)",
            "Tablet 160/800 mg (double strength, DS)",
            "40 mg TMP + 200 mg SMX per 5 mL suspension (8 mg TMP/mL)"
        ],
        "monitoring": [
            "CBC (folate antagonism \u2014 macrocytic anaemia, neutropenia)",
            "Serum creatinine/electrolytes (TMP blocks tubular secretion of creatinine \u2014 spurious rise)",
            "Liver function tests",
            "Potassium (TMP blocks Na\u207a/K\u207a tubular exchange \u2014 hyperkalaemia)",
            "CBC (neutropenia, macrocytic anaemia)",
            "Serum creatinine/K\u207a (spurious rise in creatinine; hyperkalaemia)",
            "LFTs",
            "Signs of hypersensitivity"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.940 (Co-trimoxazole monograph)"
    },
    {
        "id": "fx-desmopressin",
        "name": "Desmopressin",
        "genericName": "DDAVP (1-deamino-8-D-arginine vasopressin)",
        "category": "endocrine",
        "doses": [
            {
                "route": "Oral",
                "frequency": "BID\u2013TID (diabetes insipidus)",
                "notes": "0.1 mg/dose Oral, BID–TID (diabetes insipidus). Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "maxDose": "0.6 mg/day",
                "unit": "mg/dose",
                "perKg": false,
                "value": 0.1,
                "maxDailyDose_num": 0.6,
                "doseBasis": "non-calculable",
                "label": "Diabetes insipidus/enuresis — titrate by indication and age (see notes)", "calculable": false
            },
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "Daily total — NOT a single dose. 0.1–0.8 mg/day Oral, Twice daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg/day",
                "perKg": false,
                "min": 0.1,
                "max": 0.8,
                "doseBasis": "non-calculable",
                "label": "Diabetes insipidus/enuresis — titrate by indication and age (see notes)",
                "calculable": false
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Daily total — NOT a single dose. 0.1–1.2 mg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg/day",
                "perKg": false,
                "min": 0.1,
                "max": 1.2,
                "doseBasis": "non-calculable",
                "label": "Diabetes insipidus/enuresis — titrate by indication and age (see notes)",
                "calculable": false
            },
            {"min": 0.1, "max": 1, "unit": "mcg/day", "perKg": false, "route": "IV/SC", "frequency": "Divided once daily-BID (daily total)", "doseBasis": "per-day", "label": "DAILY TOTAL — neonate/infant/child under 12 yr, diabetes insipidus IV/SC divided once daily-BID (HL limited data; NOT a single dose)", "notes": "HL diabetes insipidus IV/SC (limited data): child under 12 yr 0.1-1 mcg/day divided once daily-BID; start low and titrate to urine output/osmolality (p.952). HL states no 3 mo lower bound for this indication — the 3 mo floor belongs to the haemophilia row below. Hyponatraemia risk; fluid restriction.", "maxAgeMonths": 144, "maxAgeExclusive": true},{"min": 2, "max": 4, "unit": "mcg/day", "perKg": false, "route": "IV/SC", "frequency": "Divided BID (daily total)", "doseBasis": "per-day", "label": "DAILY TOTAL — adolescent 12 yr and over/adult, diabetes insipidus IV/SC divided BID (HL; NOT a single dose)", "notes": "HL diabetes insipidus IV/SC: 12 yr and over and adult 2-4 mcg/day divided BID (p.952). Hyponatraemia risk; fluid restriction.", "minAgeMonths": 144},{"value": 0.3, "unit": "mcg/kg/dose", "perKg": true, "route": "IV", "frequency": "Single dose; repeat per haematology advice (response falls with repeat doses)", "doseBasis": "per-dose", "label": "PER DOSE — child/adolescent 3 mo and over, haemophilia A/von Willebrand IV (HL; max 20 mcg/dose)", "notes": "HL haemophilia A/von Willebrand disease, child 3 mo and over and adolescent: 0.3 mcg/kg/dose IV (max 20 mcg/dose) diluted in NS, infused over 15-30 min (p.952). Response decreases with repeated doses; not for type 2B vWD. Hyponatraemia risk.", "minAgeMonths": 3, "maxSingleDose_num": 20, "maxDose": "20 mcg/dose"}
        ],
        "indications": [
            "Central diabetes insipidus",
            "Nocturnal enuresis (primary monosymptomatic)",
            "Haemophilia A and von Willebrand disease type 1 (mild \u2014 short-term, parenteral preferred for bleeding)"
        ],
        "contraindications": [
            "Psychogenic polydipsia",
            "Habitual or psychogenic polydipsia",
            "Cardiac insufficiency",
            "Syndrome of inappropriate ADH secretion (SIADH)",
            "Known hypersensitivity",
            "Nocturnal enuresis with excessive fluid intake"
        ],
        "formulations": [
            "0.1 mg tablet",
            "0.2 mg tablet",
            "Tabs: DDAVP and generics: 0.1, 0.2 mg Sublingual tabs: Nocdurna: 27.7, 55.3 mCg; contains fish gelatin and mannitol"
        ],
        "monitoring": [
            "Serum sodium and osmolality",
            "Urine output and osmolality",
            "Blood pressure",
            "Signs of water intoxication/hyponatraemia (headache, nausea, seizures)",
            "Fluid intake and restriction compliance"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.952 (Desmopressin acetate monograph)"
    },
    {
        "id": "fx-diazepam",
        "name": "Diazepam",
        "category": "sedative",
        "doses": [
 {
  "min": 0.12,
  "max": 0.8,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "Oral",
  "frequency": "Divided every 6-12 hours PRN",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — child 12 mo and over, oral sedative/muscle relaxant divided Q6-12 hr (HL; max 10 mg/dose; NOT a single dose)",
  "minAgeMonths": 12,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "maxSingleDose_num": 10,
  "maxDose": "10 mg/dose",
  "notes": "Daily total - NOT a single dose. HL child oral sedative/muscle relaxant: 0.12-0.8 mg/kg/day PO divided Q6-12 hr, max 10 mg/dose (p.959). The previously shown 0.1-0.3 mg/kg/dose Q6-8 hr figure is not the HL oral regimen and could exceed the HL daily total at the shortest interval."
 },
 {
  "min": 0.05,
  "max": 0.2,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IM/IV",
  "frequency": "Every 6-12 hours PRN (max 0.6 mg/kg within 8 hr)",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child 12 mo and over, IM/IV sedative/muscle relaxant (HL; max 0.6 mg/kg in 8 hr)",
  "minAgeMonths": 12,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "notes": "HL child IM/IV sedative/muscle relaxant: 0.05-0.2 mg/kg/dose Q6-12 hr, max 0.6 mg/kg within an 8-hr period (p.959). Neonatal/status-epilepticus dosing differs - see emergency protocol."
 }
],
        "indications": [
            "Anxiety disorders",
            "Muscle spasm / spasticity",
            "Febrile seizure prophylaxis (intermittent rectal/oral)",
            "Adjunct to anaesthesia (pre-medication)",
            "Alcohol withdrawal (adolescents)",
            "Tetanus (muscle relaxation)"
        ],
        "contraindications": [
            "Acute narrow-angle glaucoma",
            "Myasthenia gravis",
            "Severe hepatic impairment",
            "Sleep apnoea syndrome",
            "Known hypersensitivity to benzodiazepines",
            "Concurrent CNS depressants / alcohol"
        ],
        "formulations": [
            "2 mg tablet",
            "5 mg tablet",
            "10 mg tablet"
        ],
        "monitoring": [
            "Level of sedation / respiratory rate",
            "Paradoxical excitation (especially in young children)",
            "Signs of physical dependence",
            "Liver function in prolonged use"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.959 (Diazepam monograph)"
    },
    {
        "id": "fx-domperidone",
        "name": "Domperidone",
        "category": "gastrointestinal",
        "doses": [
 {
  "min": 0.1,
  "max": 0.25,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "Oral, before meals",
  "frequency": "Three times daily before meals",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child (non-HL source, see reference; age restriction in notes) (age: at least 1 yr)",
  "minAgeMonths": 12,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "maxSingleDose_num": 10,
  "adultMaxDose_num": 10,
  "maxDailyDosePerKg_num": 0.75,
  "maxDose": "10 mg/dose",
  "notes": "0.1-0.25 mg/kg/dose PO TID before meals, max 10 mg/dose and 0.75 mg/kg/day (unit dose sheet / BNF for Children; no Harriet Lane monograph). Shortest effective course; QT/cardiac risk. Not for neonates/infants. Duplicate identical calculator row removed in loop 18A."
 }
],
        "indications": [
            "Gastroparesis",
            "Gastro-oesophageal reflux disease (GORD) \u2014 adjunct",
            "Nausea and vomiting (chemotherapy-induced, post-operative)",
            "Gastro-oesophageal reflux disease (GORD \u2014 adjunct)",
            "Nausea and vomiting",
            "Slow gastric emptying post-chemotherapy"
        ],
        "contraindications": [
            "Known hypersensitivity",
            "QT prolongation or concurrent QT-prolonging medications",
            "Prolactin-secreting pituitary tumour",
            "GI bleeding, mechanical obstruction or perforation",
            "Not licensed in several countries \u2014 use with caution and where licensed",
            "QT prolongation or concurrent QT-prolonging drugs",
            "Prolactin-secreting tumour",
            "GI obstruction/perforation/haemorrhage"
        ],
        "formulations": [
            "10 mg tablet",
            "1 mg/mL suspension"
        ],
        "monitoring": [
            "QTc interval (ECG before and during therapy)",
            "Signs of extrapyramidal effects (rare \u2014 does not cross BBB readily)",
            "Prolactin levels (galactorrhoea/gynaecomastia)",
            "Clinical response",
            "QTc interval (ECG before/during)",
            "Prolactin levels (galactorrhoea)",
            "Extrapyramidal symptoms (rare)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "unit PEADS dose sheet | BNF for Children (no Harriet Lane 24e monograph)"
    },
    {
        "id": "fx-enalapril",
        "name": "Enalapril",
        "category": "cardiovascular",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily or divided BID",
                "notes": "Daily total — NOT a single dose. 0.08–0.5 mg/kg/day Oral, Once daily or divided BID. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL start 0.08 mg/kg/day up to 5 mg/day, max evaluated 0.58 mg/kg/day up to 40 mg/day (p.975).",
                "maxDose": "40 mg/day",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 0.08,
                "max": 0.5,
                "maxDailyDose_num": 40,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — infant/child 1 mo and over, oral titration range (HL; start low, NOT a single dose; starting-dose and IV enalaprilat rows are in the Enalapril Maleate entry — same drug, do not double-count)",
                "minAgeMonths": 1,
                "maxDailyDosePerKg_num": 0.58
            }
        ],
        "indications": [
            "Hypertension",
            "Heart failure (systolic)",
            "Proteinuric renal disease (chronic kidney disease)",
            "Diabetic nephropathy",
            "Hypertension (infants and young children unable to swallow tablets)",
            "Proteinuric renal disease"
        ],
        "contraindications": [
            "History of ACE inhibitor-induced angioedema",
            "Bilateral renal artery stenosis",
            "Pregnancy (Teratogenic \u2014 fetopathy in 2nd/3rd trimester)",
            "Concomitant aliskiren in diabetes",
            "Severe aortic stenosis",
            "ACE inhibitor-induced angioedema history",
            "Pregnancy (fetopathy)"
        ],
        "formulations": [
            "2.5 mg tablet",
            "5 mg tablet",
            "10 mg tablet",
            "20 mg tablet",
            "1 mg/mL extemporaneous oral solution"
        ],
        "monitoring": [
            "Renal function (serum creatinine, BUN) within 1\u20132 weeks of initiation and after dose increases",
            "Serum potassium (hyperkalaemia risk)",
            "Blood pressure (first-dose hypotension)",
            "Urine protein",
            "Signs of angioedema (discontinue immediately if occurs)",
            "Renal function and K\u207a within 1\u20132 weeks of initiation/dose changes",
            "Angioedema signs"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.975 (Enalapril maleate (po), enalaprilat (iv) monograph)"
    },
    {
        "id": "fx-erythromycin",
        "name": "Erythromycin",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral, divided q6–8h",
                "frequency": "Every 6–8 hours",
                "notes": "Daily total — NOT a single dose. 30–50 mg/kg/day Oral, divided q6–8h, Every 6–8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child 30-50 mg/kg/day; neonatal bands are in the preparations entry (p.986).",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 30,
                "max": 50,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — infant/child 1 mo and over, oral divided Q6-8 hr (HL 'child' figure; neonatal bands separate; NOT a single dose)",
                "minAgeMonths": 1,
                "maxDailyDose_num": 4000,
                "maxDose": "4000 mg/day"
            },
            {"route": "Oral", "frequency": "Divided every 6 hours x 14 days", "unit": "mg/kg/day", "perKg": true, "min": 40, "max": 50, "doseBasis": "per-day",
             "label": "DAILY TOTAL — infant/child 1 mo and over, pertussis divided Q6 hr x 14 days (HL; max 2 g/day; NOT a single dose)", "minAgeMonths": 1, "maxDailyDose_num": 2000, "maxDose": "2000 mg/day",
             "notes": "HL child pertussis: 40-50 mg/kg/day PO divided Q6 hr x 14 days, max 2 g/day; use azithromycin under 1 mo (p.986). HL prokinetic figure (10-20 mg/kg/day divided TID-QID, p.987) is a separate row below."}
        ,
{"min": 10, "max": 20, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Three to four times daily (TID-QID, QAC or QAC and QHS)", "doseBasis": "per-day", "label": "DAILY TOTAL \u2014 infant/child 1 mo and over, prokinetic agent divided TID-QID (HL; NOT a single dose)", "minAgeMonths": 1, "maxDailyDosePerKg_num": 20, "maxDose": "20 mg/kg/day", "notes": "HL prokinetic agent, infant and child: 10-20 mg/kg/day PO divided TID-QID (QAC or QAC and QHS) (Harriet Lane 24e p.987). HL states no mg/day maximum for this row; 20 mg/kg/day is the top of the HL range, structured as the per-kg daily cap. Daily total, not a single dose. Neonates under 1 mo excluded here (pyloric-stenosis risk in young infants \u2014 specialist)."}
],
        "indications": [
            "Streptococcal pharyngitis (penicillin-allergic)",
            "Pertussis (prophylaxis and treatment)",
            "Chlamydia trachomatis",
            "Campylobacter gastroenteritis",
            "Mycoplasma pneumoniae",
            "Gastroparesis (prokinetic \u2014 low-dose)",
            "Pertussis (treatment and prophylaxis)",
            "Gastroparesis \u2014 prokinetic (low dose)"
        ],
        "contraindications": [
            "Known hypersensitivity to macrolides",
            "Concurrent terfenadine, astemizole, cisapride, pimozide",
            "QT prolongation",
            "Concurrent CYP3A4-metabolised drugs with narrow therapeutic index",
            "Macrolide hypersensitivity",
            "Concurrent terfenadine, astemizole, cisapride",
            "Neonates < 6 weeks (hypertrophic pyloric stenosis risk \u2014 use azithromycin instead)"
        ],
        "formulations": [
            "250 mg tablet (enteric-coated)",
            "500 mg tablet",
            "200 mg/5 mL EES suspension (40 mg/mL)",
            "400 mg/5 mL EES suspension"
        ],
        "monitoring": [
            "QTc (ECG if risk factors)",
            "Liver function tests (cholestatic hepatitis risk)",
            "GI tolerance",
            "Hearing with high doses",
            "QTc",
            "LFTs (cholestatic hepatitis risk)",
            "Hearing (high-dose, prolonged)",
            "Hypertrophic pyloric stenosis signs (infants)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.986 (Erythromycin preparations monograph)"
    },
    {
        "id": "fx-famotidine",
        "name": "Famotidine",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "Oral, divided BID", "frequency": "Every 12 hours",
                "notes": "HL 3 mo-1 yr GERD PO 0.5 mg/kg/dose Q12 hr; HL states NO maximum for this infant band - the 40 mg/day ceiling belongs to the child 1-12 yr row and is not structured here (Harriet Lane 24e p.994). Neonate/under 3 mo PO 0.5-1 mg/kg/dose Q24 hr — not this row.",
                "unit": "mg/kg/dose", "perKg": true, "value": 0.5,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant 3 mo to under 1 yr oral divided BID (HL 3 mo-1 yr band; HL states no maximum for this infant band — no structured cap)",
                "minAgeMonths": 3, "maxAgeMonths": 12, "maxAgeExclusive": true
            },
            {
                "route": "Oral, divided BID", "frequency": "Every 12 hours",
                "notes": "HL child 1-12 yr PO initial 1-1.2 mg/kg/day divided Q12 hr, max 40 mg/day (Harriet Lane 24e p.994); per-dose half shown. Adolescent/adult fixed dose is the next row.",
                "maxDose": "40 mg/day", "unit": "mg/kg/dose", "perKg": true, "min": 0.5, "max": 0.6,
                "maxDailyDose_num": 40, "doseBasis": "per-dose",
                "label": "PER DOSE — child 1 yr to under 13 yr oral divided BID (half of HL 1-12 yr 1-1.2 mg/kg/day)",
                "minAgeMonths": 12, "maxAgeMonths": 156, "maxAgeExclusive": true
            },
            {
                "route": "Oral", "frequency": "Twice daily",
                "notes": "HL adolescent/adult GERD PO 20 mg BID; duodenal ulcer 20 mg BID or 40 mg QHS (Harriet Lane 24e p.994). Fixed dose, not per kg.",
                "unit": "mg", "perKg": false, "value": 20, "doseBasis": "fixed",
                "label": "FIXED DOSE — adolescent/adult 13 yr and over oral BID (HL adolescent/adult figure; 12 yr uses the per-kg row)", "maxSingleDose_num": 20, "maxDailyDose_num": 40, "maxDose": "40 mg/day",
                "minAgeMonths": 156
            }
        ],
        "indications": [
            "Peptic ulcer disease",
            "Gastro-oesophageal reflux disease (GORD)",
            "Stress ulcer prophylaxis",
            "Zollinger-Ellison syndrome",
            "NSAID-induced gastric ulcer prevention",
            "GORD",
            "NSAID-associated gastric protection"
        ],
        "contraindications": [
            "Known hypersensitivity to H2 blockers",
            "Known H2-blocker hypersensitivity"
        ],
        "formulations": [
            "10 mg tablet",
            "20 mg tablet",
            "40 mg tablet",
            "40 mg/5 mL oral suspension (8 mg/mL)"
        ],
        "monitoring": [
            "Symptom response",
            "Renal function if prolonged use",
            "Note: less effective than PPIs for erosive oesophagitis",
            "Renal function (prolonged use)",
            "Note less effective than PPIs for erosive oesophagitis"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.994 (Famotidine monograph)",
        "renalFlag": "caution"
    },
    {
        "id": "fx-fexofenadine",
        "name": "Fexofenadine",
        "category": "antihistamine",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "Age 2-11 yr: 30 mg PO BID, maximum 60 mg/day (Harriet Lane 24e p.998). The 180 mg/day figure is the 12 yr and over seasonal-rhinitis dose, not this band.",
                "maxDose": "60 mg/day",
                "unit": "mg/dose",
                "perKg": false,
                "value": 30,
                "maxSingleDose_num": 30,
                "maxDailyDose_num": 60,
                "doseBasis": "fixed",
                "label": "Age 2-11 yr", "minAgeMonths": 24, "maxAgeMonths": 144, "maxAgeExclusive": true
            }
        ],
        "indications": [
            "Seasonal allergic rhinitis",
            "Chronic idiopathic urticaria"
        ],
        "contraindications": [
            "Known hypersensitivity to fexofenadine or terfenadine",
            "Severe renal impairment (dose reduction required)"
        ],
        "formulations": [
            "30 mg tablet",
            "60 mg tablet",
            "120 mg tablet",
            "180 mg tablet"
        ],
        "monitoring": [
            "Renal function if prolonged use (reduce dose if GFR impaired)",
            "Drug interactions \u2014 avoid concurrent erythromycin/ketoconazole (increases fexofenadine levels)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.998 (Fexofenadine ± pseudoephedrine monograph)",
        "renalFlag": "caution"
    },
    {
        "id": "fx-folic-acid",
        "name": "Folic Acid",
        "genericName": "Pteroylglutamic acid",
        "category": "vitamin",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Daily total — NOT a single dose. 0.5–1 mg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "maxDose": "5 mg/day",
                "unit": "mg/day",
                "perKg": false,
                "min": 0.5,
                "max": 1,
                "maxDailyDose_num": 5,
                "adultMaxDose_num": 5,
                "doseBasis": "non-calculable",
                "label": "Age-banded daily requirement/treatment — see monograph (not a fixed treatment dose)",
                "calculable": false
            }
        ],
        "indications": [
            "Folate deficiency anaemia",
            "Megaloblastic anaemia secondary to antifolate drugs (methotrexate \u2014 use folinic acid)",
            "Neural tube defect prevention (periconceptional supplementation)",
            "Haemolytic anaemias (prophylaxis)",
            "Anticonvulsant-associated folate deficiency"
        ],
        "contraindications": [
            "Untreated B12 deficiency (will correct anaemia but mask neurological deterioration)",
            "Known hypersensitivity"
        ],
        "formulations": [
            "0.4 mg tablet",
            "1 mg tablet",
            "5 mg tablet"
        ],
        "monitoring": [
            "CBC (reticulocyte response expected at 5\u20137 days; normalisation at 4\u20138 weeks)",
            "Serum folate levels",
            "Serum B12 (rule out concurrent B12 deficiency before high-dose folate)",
            "Haematological response"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1011 (Folic Acid monograph)"
    },
    {
        "id": "fx-gabapentin",
        "name": "Gabapentin",
        "category": "antiepileptic",
        "doses": [
            {
                "min": 10,
                "max": 15,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Divided three times daily (day 1, then titrate)",
                "minAgeMonths": 36,
                "maxAgeMonths": 144,
                "maxAgeExclusive": true,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — age 3 yr to under 12 yr, seizures day 1 starting dose divided TID (HL; titrate over 3 days; HL states no mg maximum for this row — no structured cap; NOT a single dose)", "maxDailyDosePerKg_num": 15,
                "notes": "Day 1: 10-15 mg/kg/day divided TID, titrate over 3 days to age maintenance below. Max interval between doses 12 hr (Harriet Lane 24e p.1016)."
            },
            {
                "value": 40,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Divided three times daily",
                "minAgeMonths": 36,
                "maxAgeMonths": 60,
                "maxAgeExclusive": true,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — age 3-4 yr seizures maintenance (HL; HL states no mg maximum — no structured cap; NOT a single dose)", "maxDailyDosePerKg_num": 50,
                "notes": "Age 3-4 yr maintenance 40 mg/kg/day divided TID after titration (Harriet Lane 24e p.1016)."
            },
            {
                "min": 25,
                "max": 35,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Divided three times daily",
                "minAgeMonths": 60,
                "maxAgeMonths": 144,
                "maxAgeExclusive": true,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — age 5 to under 12 yr seizures maintenance (HL; HL states no mg maximum — no structured cap; NOT a single dose)", "maxDailyDosePerKg_num": 50,
                "notes": "Age 5-<12 yr maintenance 25-35 mg/kg/day divided TID; up to 50 mg/kg/day tolerated in some children (Harriet Lane 24e p.1016)."
            },
            {
                "value": 300,
                "unit": "mg/dose",
                "perKg": false,
                "route": "Oral",
                "frequency": "Three times daily (starting dose)",
                "minAgeMonths": 144,
                "maxDailyDose_num": 3600,
                "doseBasis": "fixed",
                "label": "FIXED DOSE — age 12 yr and over seizures, starting dose (HL)", "maxSingleDose_num": 300,
                "notes": "Age 12 yr and over: start 300 mg TID, increase to usual 900-1800 mg/day divided TID; doses to 3.6 g/day tolerated (Harriet Lane 24e p.1016)."
            },
            {
                "value": 5,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "Oral",
                "frequency": "Day 1 bedtime, day 2 BID, day 3 TID (titration)",
                "minAgeMonths": 36,
                "maxDose": "300 mg/dose",
                "maxSingleDose_num": 300,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child neuropathic pain titration step (limited data) (age: at least 3 yr)",
                "notes": "Neuropathic pain (limited data): 5 mg/kg/dose (max 300 mg) bedtime day 1, BID day 2, TID day 3, then titrate; reported range 8-35 mg/kg/day (Harriet Lane 24e p.1016)."
            }
        ],
        "indications": [
            "Partial seizures with/without secondary generalisation (adjunctive)",
            "Neuropathic pain (e.g. complex regional pain syndrome, phantom limb, spinal cord injury)",
            "Restless legs syndrome",
            "Post-herpetic neuralgia",
            "Partial seizures (adjunctive) \u2014 young children unable to swallow capsules",
            "Neuropathic pain"
        ],
        "contraindications": [
            "Known hypersensitivity to gabapentin",
            "Caution in respiratory depression or respiratory disease",
            "Caution with respiratory depression"
        ],
        "formulations": [
            "100 mg capsule",
            "300 mg capsule",
            "400 mg capsule",
            "600 mg tablet",
            "800 mg tablet",
            "250 mg/5 mL oral solution (50 mg/mL)"
        ],
        "monitoring": [
            "Seizure frequency",
            "Pain scores",
            "Sedation/CNS effects",
            "Renal function and dose adjustment",
            "Signs of dependence (especially high doses)",
            "Renal function",
            "Behavioural changes (hyperactivity in children)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1016 (Gabapentin monograph)",
        "renalFlag": "caution"
    },
    {
        "id": "fx-hydroxyzine",
        "name": "Hydroxyzine",
        "category": "sedative",
        "doses": [
            {
                "route": "IM",
                "frequency": "Every 4-6 hours PRN",
                "notes": "HL: child/adolescent IM 0.5-1 mg/kg/dose Q4-6 hr PRN, max single dose 100 mg. Oral pruritus/anxiety dosing is 2 mg/kg/day divided Q6-8 hr with age caps (Harriet Lane 24e p.1032).",
                "maxDose": "100 mg/dose",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.5,
                "max": 1,
                "adultMaxDose_num": 100,
                "maxSingleDose_num": 100,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child/adolescent IM (HL figure is IM, not oral) (age: at least 12 mo)",
                "minAgeMonths": 12
            }
        ],
        "indications": [
            "Pruritus (atopic dermatitis, urticaria, drug rash)",
            "Anxiety (short-term)",
            "Pre-operative sedation",
            "Nausea and vomiting (adjunct)",
            "Pruritus (atopic dermatitis, urticaria)"
        ],
        "contraindications": [
            "QT prolongation or concurrent QT-prolonging medications",
            "Porphyria",
            "Known hypersensitivity to hydroxyzine or cetirizine",
            "Pregnancy (first trimester \u2014 teratogenic in animals)",
            "QT prolongation",
            "Concurrent QT-prolonging medications",
            "Age < 6 months (limited data)",
            "Pregnancy (1st trimester)"
        ],
        "formulations": [
            "10 mg tablet",
            "25 mg tablet",
            "50 mg tablet",
            "10 mg/5 mL syrup (2 mg/mL)"
        ],
        "monitoring": [
            "Sedation level",
            "QTc interval (risk of torsades)",
            "Urinary retention",
            "Anticholinergic symptoms",
            "Blood pressure",
            "QTc interval"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1032 (Hydroxyzine monograph)"
    },
    {
        "id": "fx-ivermectin",
        "name": "Ivermectin",
        "category": "antiparasitic",
        "doses": [
            {
                "min": 150,
                "max": 200,
                "unit": "mcg/kg/dose",
                "perKg": true,
                "route": "Oral",
                "frequency": "Single dose (indication-dependent repeat)",
                "label": "PER DOSE — child 15 kg and over, single dose, scabies/strongyloidiasis/onchocerciasis (age: at least 2 yr)",
                "minAgeMonths": 24,
                "minWeightKg": 15,
                "notes": "150\u2013200 mcg/kg PO as a single dose depending on indication (onchocerciasis lower end). There is no 200 mcg total cap \u2014 the figure is per kg. HL weight bands (0.2 mg/kg): 15-24 kg 3 mg, 25-35 kg 6 mg, 36-50 kg 9 mg, 51-65 kg 12 mg, 66-79 kg 15 mg, 80 kg and over 0.2 mg/kg; onchocerciasis 0.15 mg/kg bands differ (Harriet Lane 24e p.1057).",
                "doseBasis": "per-dose"
            }
        ],
        "indications": [
            "Onchocerciasis (river blindness)",
            "Strongyloidiasis",
            "Scabies (including crusted/Norwegian scabies)",
            "Pediculosis (head lice \u2014 refractory)",
            "Lymphatic filariasis (mass drug administration)"
        ],
        "contraindications": [
            "Age < 5 years or weight < 15 kg",
            "Pregnancy (limited data)",
            "Loiasis (Loa loa) with high microfilaraemia (risk of encephalopathy)",
            "Known hypersensitivity",
            "Blood-brain barrier disruption (e.g., meningitis \u2014 increased CNS toxicity risk)"
        ],
        "formulations": [
            "3 mg tablet",
            "6 mg tablet"
        ],
        "monitoring": [
            "Mazzotti reaction (fever, rash, lymphadenopathy \u2014 killed microfilariae reaction) \u2014 mainly with onchocerciasis",
            "Neurological symptoms (dizziness, ataxia, seizures \u2014 rare)",
            "Loa loa microfilaria count before treatment (if endemic)",
            "Resolution of symptoms"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1057| WHO Essential Medicines"
    },
    {
        "id": "fx-levocetirizine",
        "name": "Levocetirizine",
        "category": "antihistamine",
        "doses": [
            { "route": "Oral", "frequency": "Once daily (evening)", "notes": "Fixed age-band dose from 6 months (product label); not for under 6 months. Dose reduce in renal impairment.", "unit": "mg/dose", "perKg": false, "value": 1.25, "doseBasis": "fixed", "maxSingleDose_num": 1.25, "maxDailyDose_num": 1.25, "label": "Age 6 mo to 5 yr (product label)", "minAgeMonths": 6, "maxAgeMonths": 72, "maxAgeExclusive": true },
            { "route": "Oral", "frequency": "Once daily (evening)", "notes": "Product-label fixed age-band dose (no Harriet Lane 24e levocetirizine monograph; Nelson checked), once daily in the evening. Dose reduce in renal impairment.", "unit": "mg/dose", "perKg": false, "value": 2.5, "doseBasis": "fixed", "maxSingleDose_num": 2.5, "maxDailyDose_num": 2.5, "label": "Age 6-11 yr (product label)", "minAgeMonths": 72, "maxAgeMonths": 144, "maxAgeExclusive": true },
            { "route": "Oral", "frequency": "Once daily (evening)", "notes": "Product-label fixed age-band dose (no Harriet Lane 24e levocetirizine monograph; Nelson checked), once daily in the evening. Dose reduce in renal impairment.", "unit": "mg/dose", "perKg": false, "value": 5, "maxDailyDose_num": 5, "maxSingleDose_num": 5, "doseBasis": "fixed", "label": "Age 12 yr and over (product label)", "minAgeMonths": 144 }
        ],
        "indications": [
            "Allergic rhinitis (seasonal and perennial)",
            "Chronic idiopathic urticaria",
            "Atopic dermatitis (adjunct antipruritic)"
        ],
        "contraindications": [
            "Severe renal impairment (CrCl < 10 mL/min)",
            "Known hypersensitivity to levocetirizine or cetirizine",
            "Haemodialysis patients",
            "Severe renal impairment (GFR < 10 mL/min)"
        ],
        "formulations": [
            "5 mg tablet",
            "2.5 mg/5 mL oral solution (0.5 mg/mL)"
        ],
        "monitoring": [
            "Renal function (dose adjustment required in renal impairment)",
            "Level of sedation",
            "Clinical response",
            "Renal function (dose adjustment in impairment)",
            "Sedation level",
            "Symptom response"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "No Harriet Lane 24e monograph \u2014 Nelson 22e checked; dose per current product label / local formulary where Nelson gives no dose table",
        "renalFlag": "caution"
    },
    {
        "id": "fx-levothyroxine",
        "name": "Levothyroxine",
        "genericName": "L-thyroxine (T4)",
        "category": "endocrine",
        "doses": [
            {
                "min": 10,
                "max": 15,
                "unit": "mcg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Once daily (morning, fasting)",
                "label": "Age 0–3 months (daily total)",
                "minAgeMonths": 0,
                "maxAgeMonths": 3,
                "maxAgeExclusive": true,
                "maxDose": "200 mcg/day",
                "maxDailyDose_num": 200,
                "notes": "10–15 mcg/kg/day PO once daily for this HL age band (Harriet Lane 24e p.1075; structured 200 mcg/day ceiling is the HL adult usual upper dose, not an HL child maximum) (daily total, maximum 200 mcg/day). Give fasting and titrate by thyroid function tests.",
                "adultMaxDose_num": 200,
                "doseBasis": "per-day"
            },
            {
                "min": 8,
                "max": 10,
                "unit": "mcg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Once daily (morning, fasting)",
                "label": "Age 3–6 months (daily total)",
                "minAgeMonths": 3,
                "maxAgeMonths": 6,
                "maxAgeExclusive": true,
                "maxDose": "200 mcg/day",
                "maxDailyDose_num": 200,
                "notes": "8–10 mcg/kg/day PO once daily for this HL age band (Harriet Lane 24e p.1075; structured 200 mcg/day ceiling is the HL adult usual upper dose, not an HL child maximum) (daily total, maximum 200 mcg/day). Give fasting and titrate by thyroid function tests.",
                "adultMaxDose_num": 200,
                "doseBasis": "per-day"
            },
            {
                "min": 6,
                "max": 8,
                "unit": "mcg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Once daily (morning, fasting)",
                "label": "Age 6–12 months (daily total)",
                "minAgeMonths": 6,
                "maxAgeMonths": 12,
                "maxAgeExclusive": true,
                "maxDose": "200 mcg/day",
                "maxDailyDose_num": 200,
                "notes": "6–8 mcg/kg/day PO once daily for this HL age band (Harriet Lane 24e p.1075; structured 200 mcg/day ceiling is the HL adult usual upper dose, not an HL child maximum) (daily total, maximum 200 mcg/day). Give fasting and titrate by thyroid function tests.",
                "adultMaxDose_num": 200,
                "doseBasis": "per-day"
            },
            {
                "min": 5,
                "max": 6,
                "unit": "mcg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Once daily (morning, fasting)",
                "label": "Age 1-5 years (daily total; to under 6 yr)",
                "minAgeMonths": 12,
                "maxAgeMonths": 72,
                "maxAgeExclusive": true,
                "maxDose": "200 mcg/day",
                "maxDailyDose_num": 200,
                "notes": "5–6 mcg/kg/day PO once daily for this HL age band (Harriet Lane 24e p.1075; structured 200 mcg/day ceiling is the HL adult usual upper dose, not an HL child maximum) (daily total, maximum 200 mcg/day). Give fasting and titrate by thyroid function tests.",
                "adultMaxDose_num": 200,
                "doseBasis": "per-day"
            },
            {
                "min": 4,
                "max": 5,
                "unit": "mcg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Once daily (morning, fasting)",
                "label": "Age 6-12 yr (daily total; through the 12th year, to under 13 yr)",
                "minAgeMonths": 72,
                "maxAgeMonths": 156,
                "maxAgeExclusive": true,
                "maxDose": "200 mcg/day",
                "maxDailyDose_num": 200,
                "notes": "HL 6-12 yr: 4-5 mcg/kg/day PO once daily (daily total). The structured 200 mcg/day ceiling is the HL adult usual upper dose (100-200 mcg/day), not an HL child maximum. Give fasting and titrate by thyroid function tests (Harriet Lane 24e p.1075).",
                "adultMaxDose_num": 200,
                "doseBasis": "per-day"
            },
            {
                "min": 2,
                "max": 3,
                "unit": "mcg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Once daily (morning, fasting)",
                "label": "Age 13 yr and over, incomplete growth/prepuberty (HL over-12-yr band; daily total)",
                "minAgeMonths": 156,
                "maxAgeMonths": 228, "maxAgeExclusive": true,
                "maxDose": "200 mcg/day",
                "maxDailyDose_num": 200,
                "notes": "HL over 12 yr, incomplete growth and prepuberty: 2-3 mcg/kg/day PO once daily (daily total). Complete growth/puberty uses the 1.7 mcg/kg/day row below. The structured 200 mcg/day ceiling is the HL adult usual upper dose (100-200 mcg/day), not an HL child maximum. Give fasting and titrate by thyroid function tests (Harriet Lane 24e p.1075).",
                "adultMaxDose_num": 200,
                "doseBasis": "per-day"
            },
            {
                "value": 1.7,
                "unit": "mcg/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Once daily (morning, fasting)",
                "label": "Age 13 yr and over, complete growth/puberty (HL over-12-yr band; daily total)",
                "minAgeMonths": 156,
                "maxAgeMonths": 228, "maxAgeExclusive": true,
                "maxDose": "200 mcg/day",
                "maxDailyDose_num": 200,
                "notes": "HL over 12 yr, complete growth and puberty: 1.7 mcg/kg/day PO once daily (daily total). Incomplete growth/prepuberty uses the 2-3 mcg/kg/day row above. The structured 200 mcg/day ceiling is the HL adult usual upper dose (100-200 mcg/day), not an HL child maximum. Give fasting and titrate by thyroid function tests (Harriet Lane 24e p.1075).",
                "adultMaxDose_num": 200,
                "doseBasis": "per-day"
            }
        ],
        "indications": [
            "Congenital hypothyroidism",
            "Acquired hypothyroidism (all aetiologies)",
            "Thyroid cancer (post-thyroidectomy suppression therapy)",
            "Goitre (select cases)"
        ],
        "contraindications": [
            "Uncorrected adrenal insufficiency (risk of adrenal crisis)",
            "Thyrotoxicosis (unless post-ablative)",
            "Recent acute MI (caution)",
            "Known hypersensitivity to levothyroxine"
        ],
        "formulations": [
            "25 mcg tablet",
            "50 mcg tablet",
            "75 mcg tablet",
            "100 mcg tablet",
            "150 mcg tablet"
        ],
        "monitoring": [
            "Serum TSH and Free T4 (4–8 weeks after initiation/dose change; then 6–12 monthly once stable)",
            "Growth and bone age (paediatrics)",
            "Heart rate, blood pressure",
            "Signs of over/under-replacement",
            "Timing with interacting medications (iron, calcium, antacids reduce absorption)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1075 (Levothyroxine monograph) | ATA/ESPE guidelines",
        "renalFlag": "caution"
    },
    {
        "id": "fx-loratadine",
        "name": "Loratadine",
        "category": "antihistamine",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "HL loratadine: 6 yr and over/adult 10 mg PO once daily; 2-5 yr 5 mg once daily (p.1084). Prolong interval to every other day in hepatic/renal impairment (GFR under 30).",
                "maxDose": "10 mg/day",
                "unit": "mg/dose",
                "perKg": false,
                "value": 10,
                "maxDailyDose_num": 10,
                "doseBasis": "fixed",
                "label": "Age 6 yr and over", "minAgeMonths": 72
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "HL loratadine: 2-5 yr 5 mg PO once daily; 6 yr and over/adult 10 mg once daily (p.1084). Daily total given as the single once-daily dose. Prolong interval in hepatic/renal impairment.",
                "maxDose": "5 mg/day",
                "unit": "mg/day",
                "perKg": false,
                "value": 5,
                "maxDailyDose_num": 5,
                "doseBasis": "per-day",
                "label": "Age 2-5 yr (daily total)",
                "minAgeMonths": 24, "maxAgeMonths": 72, "maxAgeExclusive": true
            }
        ],
        "indications": [
            "Seasonal and perennial allergic rhinitis",
            "Urticaria (acute and chronic idiopathic)",
            "Allergic conjunctivitis"
        ],
        "contraindications": [
            "Known hypersensitivity to loratadine or desloratadine",
            "Significant hepatic impairment (reduce frequency)",
            "Known hypersensitivity to loratadine",
            "Significant hepatic impairment"
        ],
        "formulations": [
            "5 mg tablet (or syrup for younger children)",
            "10 mg tablet",
            "5 mg/5 mL syrup (1 mg/mL)"
        ],
        "monitoring": [
            "Liver function (reduce dosing frequency if impaired)",
            "Clinical symptom response",
            "Liver function (frequency reduction if impaired)",
            "Symptom response",
            "Minimal sedation monitoring required"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1084 (Loratadine section of Loratadine ± pseudoephedrine monograph)"
    },
    {
        "id": "fx-losartan",
        "name": "Losartan",
        "category": "cardiovascular",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "HL 6-16 yr hypertension: start 0.7 mg/kg/dose PO once daily (max initial 50 mg/dose — the 50 mg cap applies to the starting dose only); titrate to max 1.4 mg/kg/day or 100 mg/day, which is the structured ceiling on this titration-range row. Not recommended under 6 yr (Harriet Lane 24e p.1086).",
                "maxDose": "100 mg/day",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 0.7,
                "max": 1.4,
                "maxDailyDose_num": 100,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 6-16 yr hypertension, once-daily titration range (HL; starting dose max 50 mg, titration max 100 mg/day; NOT a single dose)",
                "minAgeMonths": 72,
                "maxAgeMonths": 204, "maxAgeExclusive": true
            }
        ],
        "indications": [
            "Hypertension (\u22656 years)",
            "Proteinuric renal disease / diabetic nephropathy",
            "Marfan syndrome (aortic root dilation \u2014 off-label)",
            "Heart failure (ACE inhibitor-intolerant)",
            "Hypertension (children \u22656 years who cannot swallow tablets)",
            "Proteinuric renal disease",
            "Marfan syndrome (aortic root \u2014 off-label)"
        ],
        "contraindications": [
            "Pregnancy (fetopathy \u2014 teratogenic, avoid)",
            "Bilateral renal artery stenosis",
            "Known hypersensitivity",
            "Concomitant aliskiren in patients with diabetes or renal impairment",
            "Pregnancy (fetopathy)",
            "Concurrent aliskiren in diabetes"
        ],
        "formulations": [
            "12.5 mg tablet",
            "25 mg tablet",
            "50 mg tablet",
            "100 mg tablet",
            "2.5 mg/mL extemporaneous suspension (compounded)"
        ],
        "monitoring": [
            "Blood pressure",
            "Serum creatinine/GFR",
            "Serum potassium (hyperkalaemia risk)",
            "Urine protein",
            "Liver function if hepatic disease present",
            "Serum potassium"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1086 (Losartan monograph)"
    },
    {
        "id": "fx-mebendazole",
        "name": "Mebendazole",
        "category": "antiparasitic",
        "doses": [
{"route": "Oral", "frequency": "Single dose (pinworm) or twice daily x 3 days (hookworm/roundworm/whipworm)", "unit": "mg/dose", "perKg": false, "value": 100, "doseBasis": "fixed", "label": "Age 2 yr and over — pinworm single dose / other helminths BID x 3 days (HL)", "minAgeMonths": 24, "notes": "HL child 2 yr and over and adult: pinworm 100 mg PO once, repeat in 2 wk if not cured; hookworm/roundworm/whipworm 100 mg PO BID x 3 days, repeat in 3-4 wk if not cured, OR alternatively 500 mg PO once (a separate regimen, not this 100 mg row figure) repeat in 3-4 wk (Harriet Lane 24e p.1092). Can be chewed or swallowed; give with food."}
],
        "indications": [
            "Enterobiasis (pinworm)",
            "Ascariasis (roundworm)",
            "Trichuriasis (whipworm)",
            "Ancylostomiasis (hookworm)",
            "Toxocariasis (visceral larva migrans \u2014 off-label)"
        ],
        "contraindications": [
            "Age < 2 years (limited safety data)",
            "Known hypersensitivity to benzimidazoles",
            "Pregnancy (especially 1st trimester \u2014 Category C)"
        ],
        "formulations": [
            "100 mg chewable tablet",
            "500 mg tablet"
        ],
        "monitoring": [
            "Symptom resolution (perianal itching)",
            "Family members should be treated simultaneously",
            "Repeat treatment after 2\u20133 weeks to prevent reinfection"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1092| WHO Essential Medicines"
    },
    {
        "id": "fx-metformin",
        "name": "Metformin",
        "category": "endocrine",
        "doses": [
            {
                "route": "Oral",
                "frequency": "BID with meals, titrate by 500 mg/week",
                "notes": "Start 500 mg PO twice daily with meals at 10 yr and over; titrate weekly, paediatric maximum 2000 mg/day. Not for under-10s. Confirm indication and organ function in the current formulary before prescribing.",
                "maxDose": "2000 mg/day",
                "unit": "mg/dose",
                "perKg": false,
                "value": 500,
                "maxDailyDose_num": 2000,
                "doseBasis": "fixed",
                "label": "Type 2 diabetes \u2014 starting dose, child 10 yr and over",
                "minAgeMonths": 120
            }
        ],
        "indications": [
            "Type 2 diabetes mellitus (\u226510 years)",
            "Pre-diabetes (lifestyle failure)",
            "Polycystic ovarian syndrome (PCOS \u2014 off-label)",
            "Obesity (adjunct \u2014 off-label)"
        ],
        "contraindications": [
            "Type 1 diabetes",
            "Diabetic ketoacidosis",
            "Renal impairment (eGFR < 30 mL/min/1.73m\u00b2)",
            "Hepatic impairment",
            "IV contrast procedures (hold 48h before/after)",
            "Alcohol abuse",
            "Acute/severe illness at risk of dehydration/hypoperfusion"
        ],
        "formulations": [
            "500 mg tablet",
            "850 mg tablet",
            "1000 mg tablet",
            "Extended-release formulations"
        ],
        "monitoring": [
            "HbA1c (3-monthly initially, then 6-monthly)",
            "Fasting blood glucose",
            "Renal function (eGFR) \u2014 at least annually, more frequently if impaired",
            "Vitamin B12 levels (annually \u2014 metformin reduces B12 absorption)",
            "Lactic acid if symptomatic"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1098| ADA Paediatric Guidelines",
        "renalFlag": "caution"
    },
    {
        "id": "fx-metoclopramide",
        "name": "Metoclopramide",
        "category": "gastrointestinal",
        "doses": [
 {
  "min": 0.1,
  "max": 0.2,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV/IM/PO",
  "frequency": "Up to four times daily (before meals and at bedtime for GER)",
  "doseBasis": "per-dose",
  "label": "PER DOSE — infant/child GER/GI dysmotility IV/IM/PO (HL; max 0.8 mg/kg/day or 10 mg/dose)",
  "minAgeMonths": 1,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "maxSingleDose_num": 10,
  "adultMaxDose_num": 10,
  "maxDailyDosePerKg_num": 0.8,
  "maxDose": "10 mg/dose",
  "notes": "HL infant/child GER/GI dysmotility: 0.1-0.2 mg/kg/dose IV/IM/PO up to QID; max 0.8 mg/kg/day or 10 mg/dose (p.1105). Not a neonatal dose; EPS risk, avoid use over 12 weeks."
 },
 {
  "min": 1,
  "max": 2,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV/IM/PO",
  "frequency": "Every 2-6 hours, up to 5 doses/day",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child/adolescent 12 mo and over, chemotherapy antiemetic IV/IM/PO (HL; premedicate for EPS; HL states no mg maximum for this row — no structured cap)",
  "minAgeMonths": 12,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "notes": "HL chemotherapy-induced nausea/vomiting (child/adolescent): 1-2 mg/kg/dose IV/IM/PO Q2-6 hr up to 5 doses/day; premedicate with diphenhydramine to reduce EPS (p.1105). This high-dose antiemetic figure is NOT the GER dose."
 }
],
        "indications": [
            "Nausea and vomiting (post-operative, chemotherapy, migraine)",
            "Gastroparesis (delayed gastric emptying)",
            "GORD (adjunct)",
            "Facilitating GI procedures (promote gastric emptying)"
        ],
        "contraindications": [
            "GI obstruction, perforation or haemorrhage",
            "Phaeochromocytoma",
            "Parkinson's disease (worsens)",
            "History of tardive dyskinesia or drug-induced EPS",
            "Epilepsy (lowers seizure threshold)",
            "Concurrent antipsychotics (additive EPS)"
        ],
        "formulations": [
            "5 mg tablet",
            "10 mg tablet"
        ],
        "monitoring": [
            "Extrapyramidal symptoms (EPS) \u2014 dystonia, akathisia, especially in young children",
            "Tardive dyskinesia (with prolonged use)",
            "Sedation level",
            "GI response",
            "Prolactin levels (galactorrhoea)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1105 (Metoclopramide monograph)"
    },
    {
        "id": "fx-metronidazole",
        "name": "Metronidazole",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral, divided q8h",
                "frequency": "Every 8 hours",
                "notes": "Per dose = daily total divided Q8 hr; HL infant/child/adolescent PO 30-50 mg/kg/day divided Q8 hr, max 2250 mg/day (anaerobic infection); amoebiasis 35-50 and giardia 15 mg/kg/day regimens differ — confirm indication (Harriet Lane 24e p.1106). Neonatal dosing is PMA-banded - see IV entry.",
                "maxDose": "750 mg/dose",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 10,
                "max": 16.666,
                "adultMaxDose_num": 750,
                "maxSingleDose_num": 750,
                "maxDailyDose_num": 2250,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child 1 mo and over (third of HL 30-50 mg/kg/day PO divided Q8 hr; amoebiasis/giardia regimens differ)",
                "minAgeMonths": 1
            }
        ],
        "indications": [
            "Anaerobic bacterial infections",
            "Giardiasis",
            "Amoebiasis (intestinal and extra-intestinal)",
            "C. difficile colitis (mild\u2013moderate)",
            "Bacterial vaginosis",
            "H. pylori (combination therapy)",
            "Dental infections",
            "Amoebiasis (intestinal and hepatic)",
            "Anaerobic bacterial infections (young children)",
            "C. difficile colitis (mild-moderate)"
        ],
        "contraindications": [
            "Known hypersensitivity to nitroimidazoles",
            "1st trimester pregnancy (relative \u2014 avoid if possible)",
            "Concurrent disulfiram or alcohol (disulfiram-like reaction)",
            "CNS disease (neurological side effects)",
            "Nitroimidazole hypersensitivity",
            "1st trimester pregnancy (relative)",
            "Concurrent disulfiram or alcohol"
        ],
        "formulations": [
            "200 mg tablet",
            "400 mg tablet",
            "500 mg tablet",
            "200 mg/5 mL suspension (40 mg/mL)"
        ],
        "monitoring": [
            "Signs of neurological toxicity (peripheral neuropathy, seizures \u2014 with prolonged use)",
            "CBC with prolonged therapy",
            "Liver function (hepatotoxicity \u2014 rare)",
            "Avoid alcohol during therapy and for 48h after completion",
            "GI tolerance",
            "Signs of peripheral neuropathy (prolonged use)",
            "CBC (prolonged therapy)",
            "Alcohol avoidance counselling"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1106 (Metronidazole monograph)"
    },
    {
        "id": "fx-montelukast",
        "name": "Montelukast",
        "category": "respiratory",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily (evening)",
                "notes": "Daily total \u2014 NOT a single dose. 5 mg/day Oral, Once daily (evening). This is a DAILY TOTAL, not a single dose \u2014 divide by the stated frequency. HL asthma/allergic rhinitis fixed age dose: 6 mo-5 yr 4 mg QHS (asthma minimum age 12 mo per product label), 6-14 yr 5 mg QHS, 15 yr and over 10 mg QHS (not this row ceiling) (Harriet Lane 24e p.1116).",
                "maxDose": "5 mg/day",
                "unit": "mg/day",
                "perKg": false,
                "value": 5,
                "maxDailyDose_num": 5,
                "adultMaxDose_num": 5,
                "doseBasis": "per-day",
                "label": "Asthma/allergic rhinitis — age 6-14 yr (daily total, evening)",
                "minAgeMonths": 72, "maxAgeMonths": 180, "maxAgeExclusive": true
            },
            {
                "route": "Oral",
                "frequency": "Once daily (evening)",
                "notes": "Daily total \u2014 NOT a single dose. 4 mg/day Oral, Once daily (evening). This is a DAILY TOTAL, not a single dose \u2014 divide by the stated frequency. HL asthma/allergic rhinitis fixed age dose: 6 mo-5 yr 4 mg QHS (asthma minimum age 12 mo per product label), 6-14 yr 5 mg QHS, 15 yr and over 10 mg QHS (not this row ceiling) (Harriet Lane 24e p.1116).",
                "maxDose": "4 mg/day",
                "unit": "mg/day",
                "perKg": false,
                "value": 4,
                "maxDailyDose_num": 4,
                "adultMaxDose_num": 4,
                "doseBasis": "per-day",
                "label": "Asthma/allergic rhinitis — age 6 mo-5 yr (daily total, evening; asthma minimum age 12 mo per product label)",
                "minAgeMonths": 6, "maxAgeMonths": 72, "maxAgeExclusive": true
            }
        ],
        "indications": [
            "Persistent asthma (maintenance \u2014 mild to moderate, add-on)",
            "Allergic rhinitis (seasonal and perennial)",
            "Exercise-induced bronchoconstriction (prevention)",
            "Urticaria (chronic idiopathic \u2014 adjunct)",
            "Persistent asthma (maintenance, mild-moderate)",
            "Allergic rhinitis",
            "Exercise-induced bronchoconstriction"
        ],
        "contraindications": [
            "Known hypersensitivity to montelukast",
            "NOT for acute asthma attacks (no bronchodilator effect)",
            "NOT for acute asthma attacks"
        ],
        "formulations": [
            "4 mg chewable tablet / granules",
            "5 mg chewable tablet",
            "10 mg tablet",
            "4 mg granule sachets",
            "4 mg chewable tablet (use granules for liquid form)"
        ],
        "monitoring": [
            "Asthma symptom frequency/PEFR",
            "Neuropsychiatric symptoms (FDA Black Box Warning: mood changes, sleep disturbances, suicidal ideation \u2014 especially in children)",
            "Eosinophil count (Churg-Strauss vasculitis risk when steroid-sparing)",
            "Asthma symptom control",
            "Neuropsychiatric symptoms (Black Box Warning: mood, sleep, suicidal ideation)",
            "Eosinophil count"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1116| FDA Black Box Warning 2020"
    },
    {
        "id": "fx-nitrofurantoin",
        "name": "Nitrofurantoin",
        "category": "antibiotic",
        "doses": [
{"route": "Oral, with food", "frequency": "Every 6 hours (treatment)", "unit": "mg/kg/day", "perKg": true, "min": 5, "max": 7, "doseBasis": "per-day", "label": "DAILY TOTAL — child over 1 mo to under 12 yr, cystitis treatment divided Q6 hr (HL; max 400 mg/day; NOT a single dose)", "minAgeMonths": 1, "minAgeExclusive": true, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxDailyDose_num": 400, "maxDose": "400 mg/day", "notes": "HL child over 1 mo cystitis treatment: 5-7 mg/kg/24 hr PO divided Q6 hr, max 400 mg/24 hr (Harriet Lane 24e p.1132). Contraindicated under 1 mo. Not for pyelonephritis/complex UTI. Daily total, not a single dose."},
{"route": "Oral, with food", "frequency": "Once daily at bedtime (QHS, prophylaxis)", "unit": "mg/kg/dose", "perKg": true, "min": 1, "max": 2, "doseBasis": "per-dose", "label": "PER DOSE — child over 1 mo to under 12 yr, UTI prophylaxis at bedtime (HL; max 100 mg/day)", "minAgeMonths": 1, "minAgeExclusive": true, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxDailyDose_num": 100, "maxDose": "100 mg/day", "notes": "HL child over 1 mo UTI prophylaxis: 1-2 mg/kg/dose PO QHS, max 100 mg/24 hr (Harriet Lane 24e p.1132). Contraindicated under 1 mo."},
{"route": "Oral, with food", "frequency": "Every 6 hours (treatment)", "unit": "mg", "perKg": false, "min": 50, "max": 100, "doseBasis": "fixed", "maxSingleDose_num": 100, "maxDailyDose_num": 400, "maxDose": "400 mg/day", "label": "Cystitis treatment, macrocrystals/suspension — adolescent/adult 12 yr and over, Q6 hr (HL)", "minAgeMonths": 144, "notes": "HL 12 yr and over and adult cystitis treatment, macrocrystals or oral suspension: 50-100 mg/dose PO Q6 hr (Harriet Lane 24e p.1132). Not for pyelonephritis."},
{"route": "Oral, with food", "frequency": "Every 12 hours (treatment)", "unit": "mg", "perKg": false, "value": 100, "doseBasis": "fixed", "maxSingleDose_num": 100, "maxDailyDose_num": 200, "maxDose": "200 mg/day", "label": "Cystitis treatment, dual-release (Macrobid) — adolescent/adult 12 yr and over, Q12 hr (HL)", "minAgeMonths": 144, "notes": "HL 12 yr and over and adult cystitis treatment, dual release: 100 mg/dose PO Q12 hr (Harriet Lane 24e p.1132). Dual-release only - macrocrystals are Q6 hr."},
{"route": "Oral, with food", "frequency": "Once daily at bedtime (QHS, prophylaxis)", "unit": "mg", "perKg": false, "min": 50, "max": 100, "doseBasis": "fixed", "maxSingleDose_num": 100, "maxDailyDose_num": 100, "maxDose": "100 mg/day", "label": "UTI prophylaxis, macrocrystals/suspension — adolescent/adult 12 yr and over, at bedtime (HL)", "minAgeMonths": 144, "notes": "HL 12 yr and over and adult UTI prophylaxis (macrocrystals or oral suspension): 50-100 mg/dose PO QHS (Harriet Lane 24e p.1132)."}
],
        "indications": [
            "Lower urinary tract infections (uncomplicated cystitis)",
            "UTI prophylaxis (recurrent UTI in children)",
            "Lower urinary tract infections (uncomplicated)",
            "UTI prophylaxis (recurrent, children)"
        ],
        "contraindications": [
            "GFR < 30 mL/min (drug accumulates \u2014 inadequate urinary concentrations and increased toxicity)",
            "Age < 1 month (risk of haemolytic anaemia)",
            "G6PD deficiency (haemolysis risk)",
            "Pregnancy at term (neonatal haemolytic anaemia)",
            "Pulmonary fibrosis history",
            "GFR < 30 mL/min",
            "Age < 1 month (haemolytic anaemia)",
            "G6PD deficiency",
            "Pregnancy at term"
        ],
        "formulations": [
            "50 mg tablet/capsule",
            "100 mg tablet/capsule (macrocrystalline or monohydrate)",
            "25 mg/5 mL oral suspension (5 mg/mL)"
        ],
        "monitoring": [
            "Urine culture and sensitivity (confirm susceptibility)",
            "Renal function (GFR \u2014 contraindicated if impaired)",
            "Pulmonary symptoms (cough, dyspnoea \u2014 pulmonary toxicity)",
            "Liver function (rare hepatotoxicity)",
            "CBC in prolonged prophylaxis (haematological toxicity)",
            "Urine C&S",
            "Pulmonary symptoms",
            "LFTs",
            "CBC (prophylaxis \u2014 haematological toxicity)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1132 (Nitrofurantoin monograph)"
    },
    {
        "id": "fx-omeprazole",
        "name": "Omeprazole",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "Oral (30 min before food)",
                "frequency": "Once daily (or BID for severe disease)",
                "notes": "HL: start 1 mg/kg/day PO once daily-BID (max initial 20 mg/day); reported effective GERD range 0.7-4 mg/kg/day (Harriet Lane 24e p.1140). The 40 mg/day cap on this row is the adult ceiling applied to the reported range, not an HL paediatric maximum — starting dose must not exceed 20 mg/day. This row is the daily amount, not a BID per-dose amount.",
                "maxDose": "40 mg/day",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 0.7,
                "max": 4,
                "maxDailyDose_num": 40,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — infant/child 1 mo and over, GERD/esophagitis divided once daily-BID (HL infant and child; NOT a single dose)",
                "minAgeMonths": 1
            }
        ],
        "indications": [
            "Gastro-oesophageal reflux disease (GORD)",
            "Peptic ulcer disease",
            "H. pylori eradication (combination therapy)",
            "Zollinger-Ellison syndrome",
            "NSAID-associated gastric ulcer prevention",
            "Eosinophilic oesophagitis (adjunct)",
            "GORD",
            "H. pylori eradication (triple therapy)"
        ],
        "contraindications": [
            "Known hypersensitivity to PPIs or benzimidazoles",
            "Concurrent rilpivirine or nelfinavir (HIV agents \u2014 gastric pH interaction)",
            "PPI or benzimidazole hypersensitivity",
            "Concurrent rilpivirine"
        ],
        "formulations": [
            "10 mg capsule",
            "20 mg capsule",
            "40 mg capsule",
            "2 mg/mL extemporaneous oral suspension",
            "10 mg sachet granules (for suspension)"
        ],
        "monitoring": [
            "Symptom response (4\u20138 weeks initial trial)",
            "H. pylori eradication confirmation (urea breath test 4+ weeks after treatment)",
            "Magnesium (hypomagnesaemia with prolonged use)",
            "Vitamin B12 (impaired absorption \u2014 long-term use)",
            "Bone density (prolonged high-dose use \u2014 osteoporosis risk)",
            "Symptom response (4\u20138 weeks)",
            "H. pylori eradication confirmation",
            "Magnesium (prolonged use)",
            "B12 (long-term)",
            "Bone density (prolonged high-dose)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1140 (Omeprazole monograph)"
    },
    {
        "id": "fx-oseltamivir",
        "name": "Oseltamivir",
        "category": "antiviral",
        "doses": [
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
        "indications": [
            "Influenza A and B treatment (within 48 hours of symptom onset)",
            "Influenza prophylaxis (post-exposure, seasonal)",
            "Influenza in high-risk patients (any time course — immunocompromised)",
            "High-risk patients (immunocompromised, chronic illness)"
        ],
        "contraindications": [
            "Known hypersensitivity to oseltamivir",
            "Severe renal impairment (dose adjustment required)",
            "Not a substitute for influenza vaccination"
        ],
        "formulations": [
            "30 mg capsule",
            "45 mg capsule",
            "75 mg capsule",
            "12 mg/mL oral suspension (60 mL bottle)"
        ],
        "monitoring": [
            "Symptom duration and severity",
            "Renal function (dose adjustment)",
            "Neuropsychiatric symptoms (hallucinations, self-injury — particularly in Japanese adolescents — FDA warning)",
            "Influenza test confirmation",
            "Neuropsychiatric symptoms (rare — hallucinations, self-injury)",
            "Influenza diagnosis confirmation"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1143 (Oseltamivir phosphate monograph) | CDC Influenza Antiviral Guidance",
        "renalFlag": "caution"
    },
    {
        "id": "fx-phenytoin",
        "name": "Phenytoin",
        "genericName": "Diphenylhydantoin",
        "category": "antiepileptic",
        "doses": [
            {
                "route": "Oral, divided BID–TID",
                "frequency": "Every 8–12 hours",
                "notes": "Daily total — NOT a single dose. HL infant/child maintenance start 5 mg/kg/day PO/IV divided BID-TID, usual age bands 6 mo-3 yr 8-10, 4-6 yr 7.5-9, 7-9 yr 7-8, 10-16 yr 6-7 mg/kg/day; HL states NO child maximum (adult 300-600 mg/day is not a child cap and is not structured here); neonatal start differs; levels required (Harriet Lane 24e p.1165-1166).",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 4,
                "max": 8,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — infant/child 1 mo and over, maintenance divided BID-TID (HL; age bands in notes)",
                "minAgeMonths": 1
            }
        ],
        "indications": [
            "Partial (focal) seizures with/without secondary generalisation",
            "Tonic-clonic seizures",
            "Post-traumatic seizure prophylaxis",
            "Trigeminal neuralgia (alternative)",
            "Partial seizures with/without secondary generalisation"
        ],
        "contraindications": [
            "Absence seizures (worsens)",
            "Concurrent delavirdine (HIV)",
            "Sinus bradycardia/SA block/2nd-3rd degree AV block (IV form)",
            "Known hypersensitivity to hydantoins",
            "Porphyria",
            "Sinus bradycardia/AV block",
            "Hypersensitivity to hydantoins"
        ],
        "formulations": [
            "25 mg tablet",
            "50 mg tablet (Infatabs \u2014 chewable)",
            "100 mg capsule",
            "125 mg/5 mL oral suspension (25 mg/mL)"
        ],
        "monitoring": [
            "Serum phenytoin levels (trough, target 10\u201320 mg/L total; free 1\u20132 mg/L)",
            "Free phenytoin if hypoalbuminaemia or renal failure",
            "CBC (haematological toxicity)",
            "LFTs",
            "Gum hypertrophy (dental hygiene)",
            "Neurological exam (nystagmus, ataxia \u2014 toxicity signs)",
            "Serum phenytoin levels (trough \u2014 target 10\u201320 mg/L; free 1\u20132 mg/L)",
            "Shake bottle well before dosing (critical)",
            "CBC",
            "Gum hypertrophy"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1165 (Phenytoin monograph)",
        "highAlert": true,
        "renalFlag": "caution"
    },
    {
        "id": "fx-rifampicin",
        "name": "Rifampicin",
        "genericName": "Rifampin",
        "category": "antibiotic",
        "doses": [
 {
  "min": 15,
  "max": 20,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV/PO",
  "frequency": "Divided every 12-24 hours (oral dose 30 min before food)",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — infant/child/adolescent 1 mo and over, TB daily therapy divided Q12-24 hr (HL; max 600 mg/day)",
  "minAgeMonths": 1,
  "maxAgeMonths": 216,
  "maxAgeExclusive": false,
  "maxDailyDose_num": 600,
  "maxDose": "600 mg/day",
  "notes": "Daily total - NOT a single dose. HL TB infant/child/adolescent daily therapy 15-20 mg/kg/day IV/PO divided Q12-24 hr, max 600 mg/day; higher 20-30 mg/kg/day divided Q12-24 hr recommended for infants/toddlers and CNS/disseminated disease (p.1203). Potent enzyme inducer - check interactions."
 },
 {
  "min": 10,
  "max": 20,
  "unit": "mg/kg/day",
  "perKg": true,
  "route": "IV/PO",
  "frequency": "Divided every 12 hours",
  "doseBasis": "per-day",
  "label": "DAILY TOTAL — neonate/infant/child/adolescent, staphylococcal synergistic therapy divided Q12 hr (HL; max 600 mg/day)",
  "maxAgeMonths": 216,
  "maxAgeExclusive": false,
  "maxDailyDose_num": 600,
  "maxDose": "600 mg/day",
  "notes": "Daily total - NOT a single dose. HL Staphylococcus aureus synergistic therapy (with another anti-staphylococcal agent): neonate/infant/child/adolescent 10-20 mg/kg/day IV/PO divided Q12 hr, max 600 mg/day; prosthetic-valve endocarditis regimens differ (p.1203). Meningococcal/Hib prophylaxis figures are indication-specific - confirm before use."
 }
],
        "indications": [
            "Tuberculosis (part of combination regimen \u2014 HRZE/HR)",
            "Meningococcal carrier eradication (prophylaxis)",
            "Haemophilus influenzae type b prophylaxis",
            "Staphylococcal infections (adjunct \u2014 biofilm, osteomyelitis)",
            "Leprosy (combination)",
            "Tuberculosis (part of combination regimen)",
            "Meningococcal/Hib prophylaxis in young children",
            "Staphylococcal infections (biofilm adjunct)"
        ],
        "contraindications": [
            "Known hypersensitivity to rifamycins",
            "Severe hepatic impairment",
            "Concurrent protease inhibitors, azole antifungals, hormonal contraceptives (significant CYP induction \u2014 drug interactions)",
            "Jaundice",
            "Rifamycin hypersensitivity",
            "Concurrent protease inhibitors, azole antifungals (strong CYP induction)"
        ],
        "formulations": [
            "150 mg capsule",
            "300 mg capsule",
            "20 mg/mL extemporaneous oral suspension"
        ],
        "monitoring": [
            "Liver function tests (ALT, AST, bilirubin) at baseline and monthly",
            "CBC",
            "Urine/body secretion discolouration (orange-red \u2014 warn patient)",
            "Drug interactions (comprehensive review required \u2014 OCPs, anticoagulants, antifungals, HIV drugs, cyclosporin)",
            "Sputum culture/smear (TB monitoring)",
            "LFTs monthly (hepatotoxicity)",
            "Drug interactions (comprehensive review required)",
            "Adherence and orange discolouration counselling",
            "TB: sputum culture/smear"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1203| WHO TB Guidelines"
    },
    {
        "id": "fx-sertraline",
        "name": "Sertraline",
        "category": "psychiatric",
        "doses": [
            { "min": 12.5, "max": 25, "unit": "mg/day", "perKg": false, "route": "Oral", "frequency": "Once daily", "doseBasis": "per-day", "label": "Depression starting dose — child 6-12 yr, daily total (HL)", "notes": "HL depression child 6-12 yr: start 12.5-25 mg PO once daily, increase by 12.5-25 mg weekly. HL max 200 mg/24 hr; increase at weekly intervals (p.1216). Monitor for clinical worsening/suicidal ideation; taper slowly on discontinuation.", "minAgeMonths": 72, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDose_num": 200, "maxDose": "200 mg/day" },
            { "min": 25, "max": 50, "unit": "mg/day", "perKg": false, "route": "Oral", "frequency": "Once daily", "doseBasis": "per-day", "label": "Depression starting dose — age 13 yr and over (adolescent/adult), daily total (HL)", "notes": "HL depression 13 yr and over: start 25-50 mg PO once daily, increase by 25-50 mg weekly. HL max 200 mg/24 hr; increase at weekly intervals (p.1216). Monitor for clinical worsening/suicidal ideation; taper slowly on discontinuation.", "minAgeMonths": 156, "maxDailyDose_num": 200, "maxDose": "200 mg/day" },
            { "value": 25, "unit": "mg/day", "perKg": false, "route": "Oral", "frequency": "Once daily", "doseBasis": "per-day", "label": "OCD starting dose — child 6-12 yr, daily total (HL)", "notes": "HL OCD child 6-12 yr: start 25 mg PO once daily, increase by 25-50 mg weekly. HL max 200 mg/24 hr; increase at weekly intervals (p.1216). Monitor for clinical worsening/suicidal ideation; taper slowly on discontinuation.", "minAgeMonths": 72, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDose_num": 200, "maxDose": "200 mg/day" },
            { "value": 50, "unit": "mg/day", "perKg": false, "route": "Oral", "frequency": "Once daily", "doseBasis": "per-day", "label": "OCD starting dose — age 13 yr and over (adolescent/adult), daily total (HL)", "notes": "HL OCD 13 yr and over: start 50 mg PO once daily, increase by 50 mg weekly. HL max 200 mg/24 hr; increase at weekly intervals (p.1216). Monitor for clinical worsening/suicidal ideation; taper slowly on discontinuation.", "minAgeMonths": 156, "maxDailyDose_num": 200, "maxDose": "200 mg/day" }
        ],
        "indications": [
            "Major depressive disorder (≥6 years)",
            "Obsessive-compulsive disorder (OCD) — ≥6 years",
            "Post-traumatic stress disorder (PTSD)",
            "Anxiety disorders (generalised, social, panic)",
            "OCD (≥6 years)",
            "PTSD",
            "Anxiety disorders (social anxiety, GAD, panic disorder)"
        ],
        "contraindications": [
            "Concurrent MAOIs (within 14 days)",
            "Concurrent pimozide",
            "Known hypersensitivity to sertraline",
            "Concurrent thioridazine",
            "Known hypersensitivity"
        ],
        "formulations": [
            "25 mg tablet",
            "50 mg tablet",
            "100 mg tablet",
            "20 mg/mL oral concentrate (must be diluted before use)"
        ],
        "monitoring": [
            "Mood and behaviour (especially first 4–8 weeks — FDA Black Box: suicidal ideation in <25 yr)",
            "Activation/agitation (serotonin-related)",
            "GI tolerance",
            "Serum sodium (SIADH risk)",
            "Drug interactions (SSRI + triptans, tramadol, linezolid — serotonin syndrome)",
            "Mood and behaviour — suicidal ideation (Black Box Warning < 25 yr)",
            "Activation/agitation (early)",
            "Serum sodium (SIADH)",
            "Serotonin syndrome signs"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1216 (Sertraline HCl monograph) | FDA SSRI Paediatric Guidelines"
    },
    {
        "id": "fx-sildenafil",
        "name": "Sildenafil",
        "category": "cardiovascular",
        "doses": [
 {
  "value": 0.25,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 6 hours",
  "doseBasis": "per-dose",
  "label": "PER DOSE — infant/child pulmonary hypertension, starting dose Q6 hr, starting ceiling 20 mg/dose (HL limited data; specialist; HL weight bands in notes)", "maxSingleDose_num": 20, "maxDose": "20 mg/dose",
  "minAgeMonths": 1,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "notes": "HL infant/child pulmonary hypertension (limited data): start 0.25 mg/kg/dose PO Q6 hr OR 0.5 mg/kg/dose Q8 hr (next row); titrate up to 1-2 mg/kg/dose Q6-8 hr if needed (p.1217). Child 1-17 yr weight-band maintenance is 10 mg TID (8-20 kg), 20 mg TID (over 20-45 kg), start 20 mg TID titrating to 40 mg TID (over 45 kg) - higher doses/long-term use carry increased mortality risk. The structured 20 mg/dose ceiling on this STARTING row is the HL over-45-kg/adult starting figure, disclosed so a heavy child does not start above the HL weight bands; titration beyond it is specialist-only and not calculated here. Specialist use."
 },
 {
  "value": 0.5,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "Oral",
  "frequency": "Every 8 hours",
  "doseBasis": "per-dose",
  "label": "PER DOSE — infant/child pulmonary hypertension, starting dose Q8 hr, starting ceiling 20 mg/dose (HL limited data; specialist; HL weight bands in notes)", "maxSingleDose_num": 20, "maxDose": "20 mg/dose",
  "minAgeMonths": 1,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "notes": "HL infant/child pulmonary hypertension (limited data): start 0.5 mg/kg/dose PO Q8 hr OR 0.25 mg/kg/dose Q6 hr (previous row); titrate up to 1-2 mg/kg/dose Q6-8 hr if needed (p.1217). Child 1-17 yr weight-band maintenance is 10 mg TID (8-20 kg), 20 mg TID (over 20-45 kg), start 20 mg TID titrating to 40 mg TID (over 45 kg) - higher doses/long-term use carry increased mortality risk. The structured 20 mg/dose ceiling on this STARTING row is the HL over-45-kg/adult starting figure, disclosed so a heavy child does not start above the HL weight bands; titration beyond it is specialist-only and not calculated here. Neonatal dosing differs and is specialist-only. Specialist use."
 }
],
        "indications": [
            "Pulmonary arterial hypertension (PAH)",
            "Persistent pulmonary hypertension of the newborn (PPHN \u2014 off-label)",
            "Fontan-associated protein-losing enteropathy (off-label)",
            "Fontan-associated complications"
        ],
        "contraindications": [
            "Concurrent nitrates or nitric oxide donors (profound hypotension)",
            "Concurrent riociguat (additive hypotension)",
            "Severe hepatic impairment",
            "Recent MI or stroke (<6 months)",
            "Severe hypotension (BP <90/50 mmHg)",
            "Concurrent riociguat",
            "Severe hypotension"
        ],
        "formulations": [
            "20 mg tablet",
            "25 mg tablet",
            "50 mg tablet",
            "100 mg tablet",
            "10 mg/mL oral suspension"
        ],
        "monitoring": [
            "Blood pressure (systemic hypotension)",
            "Oxygen saturation",
            "6-minute walk distance / exercise tolerance",
            "ECG",
            "Hepatic function",
            "Vision changes (NAION \u2014 non-arteritic anterior ischaemic optic neuropathy)",
            "Blood pressure (systemic hypotension \u2014 especially concurrent antihypertensives)",
            "Oxygen saturation and pulmonary haemodynamics",
            "Vision changes"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1217| STARTS-2 Trial"
    },
    {
        "id": "fx-sodium-valproate",
        "name": "Sodium Valproate",
        "genericName": "Valproic acid / Valproate semisodium",
        "category": "antiepileptic",
        "doses": [
            {
                "route": "Oral, divided BID–TID",
                "frequency": "Every 8–12 hours (titrate slowly)",
                "notes": "Daily total — NOT a single dose. HL initial 10-15 mg/kg/day divided once daily-TID, increment 5-10 mg/kg/day weekly to max 60 mg/kg/day; maintenance 30-60 mg/kg/day divided BID-TID. Higher doses up to 100 mg/kg/day divided TID-QID may be required with interacting anticonvulsants — specialist only, not calculated here. HL states NO 3000 mg/day ceiling, so no such string cap is structured; the per-kg maximum 60 mg/kg/day is structured. Hepatic failure risk especially under 2 yr (p.1263).",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 30,
                "max": 60,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 2 yr and over, maintenance divided BID-TID (HL; NOT starting dose)",
                "minAgeMonths": 24,
                "maxDailyDosePerKg_num": 60
            }
        ],
        "indications": [
            "Generalised epilepsy (tonic-clonic, absence, myoclonic)",
            "Focal seizures (adjunctive)",
            "Lennox-Gastaut syndrome",
            "Migraine prophylaxis",
            "Bipolar disorder (mood stabiliser)",
            "Generalised epilepsy (tonic-clonic, absence, myoclonic) — young children",
            "Infantile spasms (adjunct)"
        ],
        "contraindications": [
            "Hepatic disease or hepatic dysfunction",
            "Urea cycle disorders (life-threatening hyperammonaemia)",
            "Known mitochondrial disease (especially POLG mutations)",
            "Pregnancy — high teratogenicity (neural tube defects, neurodevelopmental delay)",
            "Known hypersensitivity",
            "Age < 2 years (highest hepatotoxicity risk)",
            "Hepatic disease",
            "Urea cycle disorders (hyperammonaemia)",
            "POLG mutations (mitochondrial disease)",
            "Pregnancy (teratogenic — spina bifida, neurodevelopmental delay)",
            "Age < 2 yr (highest hepatotoxicity risk — avoid if possible)"
        ],
        "formulations": [
            "200 mg e/c tablet",
            "500 mg e/c tablet",
            "500 mg MR (modified-release) tablet",
            "Enteric-coated chrono formulations",
            "200 mg/5 mL syrup (40 mg/mL)"
        ],
        "monitoring": [
            "Serum valproate levels (trough, target 50–100 mg/L)",
            "LFTs and ammonia (especially in first 6 months, high hepatotoxicity risk in young children)",
            "CBC with platelets (thrombocytopenia)",
            "Coagulation (fibrinogen)",
            "Weight (weight gain)",
            "Ammonia if encephalopathy suspected",
            "Serum valproate levels (target 50–100 mg/L)",
            "LFTs and ammonia (especially first 6 months)",
            "CBC + platelets (thrombocytopenia)",
            "Weight"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1263 (Valproic acid/valproate sodium monograph) | MHRA Warnings",
        "highAlert": true
    },
    {
        "id": "fx-spironolactone",
        "name": "Spironolactone",
        "category": "diuretic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once or twice daily (neonate) / BID-QID (child) — figure shown is half the daily total (BID division)",
                "notes": "Per dose = half of 1-3 mg/kg/day (BID division shown); HL frequency is neonate once-twice daily, child divided BID-QID — divide the daily total by the actual number of doses. Indication maxima differ: the structured 100 mg/day cap is the hypertension maximum (lesser of 3.3 mg/kg/day or 100 mg/day); edema maximum is lesser of 4-6 mg/kg/day or 400 mg/day, specialist-only and not calculated on this row (Harriet Lane 24e p.1224).",
                "maxDose": "100 mg/day",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.5,
                "max": 1.5,
                "maxDailyDose_num": 100,
                "doseBasis": "per-dose",
                "label": "PER DOSE — neonate/infant/child, all ages (half of HL 1-3 mg/kg/day; neonate once-twice daily, child divided BID-QID; 100 mg/day cap is hypertension maximum)"
            }
        ],
        "indications": [
            "Oedema (cardiac, hepatic, renal \u2014 adjunct)",
            "Heart failure (with ACE inhibitor/ARB)",
            "Hyperaldosteronism (primary or secondary)",
            "Hypertension (resistant)",
            "Acne (adolescent females \u2014 anti-androgenic \u2014 off-label)",
            "Oedema (cardiac, hepatic) \u2014 young children unable to swallow tablets",
            "Heart failure (systolic dysfunction)",
            "Hyperaldosteronism"
        ],
        "contraindications": [
            "Hyperkalaemia (K\u207a > 5.5 mmol/L)",
            "Addison's disease",
            "Severe renal impairment (risk of hyperkalaemia)",
            "Anuria",
            "Concurrent potassium supplements or potassium-sparing diuretics",
            "Severe renal impairment"
        ],
        "formulations": [
            "25 mg tablet",
            "50 mg tablet",
            "100 mg tablet",
            "5 mg/mL extemporaneous suspension (25 mg/5 mL)"
        ],
        "monitoring": [
            "Serum potassium (hyperkalaemia \u2014 check at 1 week, 1 month, then quarterly)",
            "Serum creatinine/GFR",
            "Blood pressure",
            "Signs of anti-androgenic effects (gynaecomastia, menstrual irregularity)",
            "Electrolytes and fluid balance",
            "Serum potassium (hyperkalaemia \u2014 check at 1 week, 1 month)",
            "Signs of anti-androgenic effects"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1224 (Spironolactone monograph)"
    },
    {
        "id": "fx-topiramate",
        "name": "Topiramate",
        "category": "antiepileptic",
        "doses": [
            {
                "route": "Oral, divided BID",
                "frequency": "Every 12 hours (titrate very slowly)",
                "notes": "Maintenance per dose = half of 5-9 mg/kg/day divided BID, max 400 mg/day. Start 1-3 mg/kg/dose QHS and titrate (Harriet Lane 24e p.1251). Not under 2 yr on this row.",
                "maxDose": "400 mg/day",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 2.5,
                "max": 4.5,
                "maxDailyDose_num": 400,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 2-16 yr maintenance (half of 5-9 mg/kg/day divided BID; start 1-3 mg/kg/dose QHS and titrate — starting dose is not this row)",
                "minAgeMonths": 24,
                "maxAgeMonths": 204, "maxAgeExclusive": true
            },
            {
                "route": "Oral, divided BID (titrate very slowly)",
                "frequency": "Every 12 hours",
                "notes": "Maintenance per dose = half of 5-9 mg/kg/day divided BID, max 400 mg/day. Start 1-3 mg/kg/dose QHS and titrate (Harriet Lane 24e p.1251). Not under 2 yr on this row.",
                "maxDose": "400 mg/day",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 2.5,
                "max": 4.5,
                "maxDailyDose_num": 400,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 2-16 yr maintenance (half of 5-9 mg/kg/day divided BID; start 1-3 mg/kg/dose QHS and titrate — starting dose is not this row)",
                "minAgeMonths": 24,
                "maxAgeMonths": 204, "maxAgeExclusive": true
            }
        ],
        "indications": [
            "Focal and generalised tonic-clonic seizures (adjunctive and monotherapy)",
            "Lennox-Gastaut syndrome (adjunctive)",
            "Migraine prophylaxis (\u226512 years)",
            "Infantile spasms (adjunctive)",
            "PCOS-associated obesity (off-label)",
            "Focal and generalised seizures (adjunctive \u2014 young children)",
            "Migraine prophylaxis"
        ],
        "contraindications": [
            "Metabolic acidosis with concurrent metformin (additive risk)",
            "Concomitant valproate (encephalopathy risk, especially hyperammonaemia)",
            "History of kidney stones (relative \u2014 carbonic anhydrase inhibition increases risk)",
            "Known hypersensitivity",
            "Concurrent metformin with metabolic acidosis (additive)",
            "Concurrent valproate (encephalopathy/hyperammonaemia risk)",
            "History of kidney stones (relative)"
        ],
        "formulations": [
            "25 mg tablet",
            "50 mg tablet",
            "100 mg tablet",
            "200 mg tablet",
            "Sprinkle capsules",
            "15 mg sprinkle capsule",
            "25 mg sprinkle capsule (sprinkle on food for administration)"
        ],
        "monitoring": [
            "Cognition/language assessment (word-finding difficulties \u2014 most debilitating side effect)",
            "Weight (appetite suppression \u2014 weight loss)",
            "Serum bicarbonate (metabolic acidosis)",
            "Serum creatinine and urinalysis (nephrolithiasis risk)",
            "Temperature regulation (anhidrosis \u2014 hyperthermia in hot environments, esp. children)",
            "Intraocular pressure (acute angle-closure glaucoma \u2014 rare, early \u2014 discontinue immediately)",
            "Cognition/language assessment (word-finding difficulties)",
            "Weight (anorexia \u2014 weight loss)",
            "Urinalysis/creatinine (nephrolithiasis)",
            "Temperature regulation (anhidrosis in children)",
            "Intraocular pressure"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1251 (Topiramate monograph)",
        "renalFlag": "caution"
    },
    {
        "id": "fx-trimethoprim",
        "name": "Trimethoprim",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral, divided BID",
                "frequency": "Every 12 hours × 7–14 days",
                "notes": "Harriet Lane 24e has no trimethoprim-alone monograph dose here; combination dosing is by TMP component (see co-trimoxazole). This row is not calculable.",
                "maxDose": "200 mg/day",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 2,
                "max": 3,
                "maxDailyDose_num": 200,
                "doseBasis": "non-calculable",
                "label": "UNVERIFIED as trimethoprim alone — HL monograph is the combination product; see co-trimoxazole",
                "calculable": false
            }
        ],
        "indications": [
            "Urinary tract infections (uncomplicated)",
            "UTI prophylaxis (recurrent infections)",
            "Pneumocystis jirovecii prophylaxis (alternative \u2014 without sulfonamide component)",
            "UTI prophylaxis in young children",
            "PCP prophylaxis (alternative without sulfonamide)"
        ],
        "contraindications": [
            "Known hypersensitivity to trimethoprim",
            "Megaloblastic anaemia due to folate deficiency",
            "Severe renal impairment (dose adjust or avoid)",
            "Pregnancy (folate antagonism \u2014 avoid 1st trimester)",
            "Trimethoprim hypersensitivity",
            "Megaloblastic anaemia (folate deficiency)",
            "Severe renal impairment",
            "Pregnancy (1st trimester \u2014 folate antagonism)"
        ],
        "formulations": [
            "100 mg tablet",
            "200 mg tablet",
            "50 mg/5 mL oral suspension (10 mg/mL)"
        ],
        "monitoring": [
            "Serum creatinine (TMP blocks creatinine tubular secretion \u2014 apparent creatinine rise not true GFR decline)",
            "Serum potassium (blocks K\u207a secretion \u2014 hyperkalaemia risk, especially with ACE inhibitors/ARBs)",
            "CBC (folate antagonism \u2014 neutropenia)",
            "Urine culture at end of treatment",
            "Serum creatinine (spurious rise \u2014 TMP blocks tubular creatinine secretion)",
            "Serum K\u207a (hyperkalaemia)",
            "CBC (folate antagonism)",
            "Urine culture (end-of-treatment)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1259 (Trimethoprim and sulfamethoxazole monograph)",
        "renalFlag": "caution"
    },
    {
        "id": "fx-acetylcysteine",
        "name": "Acetylcysteine",
        "genericName": "N-Acetylcysteine (NAC)",
        "category": "respiratory",
        "doses": [
            {
                "route": "Oral",
                "frequency": "2-3 times daily (mucolytic)",
                "notes": "Product-label oral mucolytic figure (100 mg BID-TID at 2-6 yr) — NOT a Harriet Lane figure: the HL acetylcysteine monograph (p.842) gives nebulizer mL doses and antidote regimens, with no oral mucolytic age bands. Confirm the product label before prescribing.",
                "maxDose": "300 mg/day",
                "unit": "mg/dose",
                "perKg": false,
                "value": 100,
                "maxDailyDose_num": 300,
                "doseBasis": "fixed",
                "label": "FIXED DOSE — child 2 yr to under 7 yr oral mucolytic (product-label 2-6 yr band; not in HL monograph)",
                "minAgeMonths": 24, "maxAgeMonths": 84, "maxAgeExclusive": true
            },
            {
                "route": "Oral",
                "frequency": "3 times daily (mucolytic)",
                "notes": "Product-label oral mucolytic figure (200 mg TID over 6 yr) — NOT a Harriet Lane figure: the HL acetylcysteine monograph (p.842) gives nebulizer mL doses and antidote regimens, with no oral mucolytic age bands. Confirm the product label before prescribing.",
                "maxDose": "600 mg/day",
                "unit": "mg/dose",
                "perKg": false,
                "value": 200,
                "maxDailyDose_num": 600,
                "doseBasis": "fixed",
                "label": "FIXED DOSE — child/adolescent/adult 7 yr and over oral mucolytic (product-label over-6-yr band; not in HL monograph)",
                "minAgeMonths": 84
            }
        ],
        "indications": [
            "Mucolytic: viscous secretions in bronchiectasis, cystic fibrosis, bronchitis",
            "Paracetamol overdose antidote (oral protocol)",
            "Prevention of contrast-induced nephropathy (adjunct)"
        ],
        "contraindications": [
            "Known hypersensitivity to acetylcysteine",
            "Oral mucolytic use in acute asthma (may trigger bronchospasm \u2014 nebulised form more applicable)",
            "Active peptic ulceration (oral \u2014 caution)"
        ],
        "formulations": [
            "200 mg/5 mL oral solution (40 mg/mL)",
            "600 mg effervescent tablet (dissolved)"
        ],
        "monitoring": [
            "Respiratory function (mucolytic use)",
            "Liver function and paracetamol levels (overdose management)",
            "Signs of anaphylactoid reaction (IV use more common)",
            "GI tolerance"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Product label (oral mucolytic bands) | Harriet Lane 24e Ch.31, p.842 (Acetylcysteine monograph — nebulizer/antidote only)"
    },
    {
        "id": "fx-chlorphenamine",
        "name": "Chlorphenamine",
        "genericName": "Chlorpheniramine maleate",
        "category": "antihistamine",
        "doses": [
            {
                "route": "Oral, divided q4–6h",
                "frequency": "Every 4–6 hours PRN",
                "notes": "Daily total — NOT a single dose. 0.35 mg/kg/day Oral, divided q4–6h, Every 4–6 hours PRN. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child under 12 yr 0.35 mg/kg/day or age doses: 2-5 yr max 6 mg/day, 6-11 yr max 12 mg/day, 12 yr and over max 24 mg/day (p.924).",
                "maxDose": "6 mg/day",
                "unit": "mg/kg/day",
                "perKg": true,
                "value": 0.35,
                "maxDailyDose_num": 6,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 2-5 yr, divided Q4-6 hr (HL; max 6 mg/day; NOT a single dose)",
                "minAgeMonths": 24,
                "maxAgeMonths": 72,
                "maxAgeExclusive": true
            },
            {
                "route": "Oral, divided q4–6h",
                "frequency": "Every 4–6 hours PRN",
                "notes": "Daily total — NOT a single dose. 0.35 mg/kg/day Oral, divided q4–6h, Every 4–6 hours PRN. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child under 12 yr 0.35 mg/kg/day or age doses: 2-5 yr max 6 mg/day, 6-11 yr max 12 mg/day, 12 yr and over max 24 mg/day (p.924).",
                "maxDose": "12 mg/day",
                "unit": "mg/kg/day",
                "perKg": true,
                "value": 0.35,
                "maxDailyDose_num": 12,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 6-11 yr, divided Q4-6 hr (HL; max 12 mg/day; NOT a single dose)",
                "minAgeMonths": 72,
                "maxAgeMonths": 144,
                "maxAgeExclusive": true
            }
        ],
        "indications": [
            "Allergic rhinitis",
            "Urticaria and pruritus",
            "Anaphylaxis (adjunct \u2014 after epinephrine)",
            "Drug/food allergic reactions",
            "Hay fever"
        ],
        "contraindications": [
            "Age < 2 years (relative \u2014 sedation/paradoxical excitation risk)",
            "Narrow-angle glaucoma",
            "Urinary retention/BPH",
            "Concurrent MAOIs"
        ],
        "formulations": [
            "2 mg/5 mL syrup (0.4 mg/mL)"
        ],
        "monitoring": [
            "Sedation level (especially in young children)",
            "Paradoxical CNS excitation",
            "Urinary retention",
            "Anticholinergic symptoms"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.924 (Chlorpheniramine maleate monograph)"
    },
    {
        "id": "fx-ferrous-sulfate",
        "name": "Ferrous Sulfate",
        "category": "vitamin",
        "doses": [
            {
                "route": "Oral, divided TID (fasting ideally)",
                "frequency": "2–3 times daily",
                "notes": "Daily total — NOT a single dose. 3–6 mg elemental iron/kg/day Oral, divided TID (fasting ideally), 2–3 times daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Elemental iron treatment total; prophylaxis dosing differs (Harriet Lane 24e p.997). Maximum: 200 mg elemental iron/day.",
                "unit": "mg elemental iron/kg/day",
                "perKg": true,
                "min": 3,
                "max": 6,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — infant/child 1 mo and over, elemental iron treatment divided 2-3 times daily (HL/WHO; NOT a single dose)",
                "minAgeMonths": 1,
                "maxDailyDose_num": 200,
                "maxDose": "200 mg/day"
            }
        ],
        "indications": [
            "Iron deficiency anaemia (treatment)",
            "Iron deficiency without anaemia (supplementation)",
            "Prevention of iron deficiency in premature infants",
            "Dietary iron supplementation"
        ],
        "contraindications": [
            "Haemochromatosis or haemosiderosis",
            "Haemolytic anaemia (unless concurrent iron deficiency)",
            "Known hypersensitivity to iron salts",
            "Concurrent antacids (reduce iron absorption)"
        ],
        "formulations": [
            "Ferrous sulfate 150 mg/5 mL syrup (= 30 mg elemental iron/5 mL)",
            "Ferrous gluconate/fumarate formulations also available"
        ],
        "monitoring": [
            "Haemoglobin and MCV at 4 weeks (reticulocyte response within 7\u201310 days)",
            "Serum ferritin (repletion target > 30 mcg/L)",
            "Stool colour (black \u2014 expected)",
            "GI tolerance"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.997| WHO Anaemia Guidelines"
    },
    {
        "id": "fx-flucloxacillin",
        "name": "Flucloxacillin",
        "genericName": "Flucloxacillin sodium oral solution",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral, 30 min before food, q6h",
                "frequency": "Every 6 hours (QID)",
                "notes": "12.5-25 mg/kg/dose PO Q6 hr on an empty stomach, max 500 mg/dose (BNF for Children; no Harriet Lane monograph). Not a neonatal dose.",
                "maxDose": "500 mg/dose",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 12.5,
                "max": 25,
                "adultMaxDose_num": 500,
                "maxSingleDose_num": 500,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child (non-HL source: BNF for Children / Nelson 22e, see reference) (age: at least 1 mo)",
                "minAgeMonths": 1
            }
        ],
        "indications": [
            "Staphylococcal infections (MSSA) \u2014 skin, soft tissue, bone, cellulitis",
            "Impetigo",
            "Osteomyelitis (step-down therapy)",
            "Septic arthritis (MSSA, step-down)"
        ],
        "contraindications": [
            "Penicillin allergy (hypersensitivity)",
            "Flucloxacillin-associated jaundice/hepatitis history"
        ],
        "formulations": [
            "125 mg/5 mL oral solution (25 mg/mL)"
        ],
        "monitoring": [
            "Clinical response at 48\u201372 hours",
            "LFTs (cholestatic hepatitis \u2014 rare, more with IV form)",
            "Signs of allergic reaction"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "BNF for Children | No Harriet Lane 24e monograph \u2014 Nelson 22e checked; dose per current product label / local formulary where Nelson gives no dose table"
    },
    {
        "id": "fx-lactulose",
        "name": "Lactulose",
        "category": "gastrointestinal",
        "doses": [
{"route": "Oral", "frequency": "Once daily to twice daily (titrate to response)", "unit": "mL/kg/day", "perKg": true, "min": 1.5, "max": 3, "doseBasis": "per-day", "label": "DAILY TOTAL — child 12 mo and over, constipation divided once daily-BID (HL 'child'; max 90 mL/day; NOT a single dose)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 90, "maxDose": "90 mL/day", "notes": "HL child constipation 1.5-3 mL/kg/24 hr PO divided once daily-BID, max 90 mL/24 hr; titrate to soft stools (Harriet Lane 24e p.1064). Daily total, not a single dose. Portal systemic encephalopathy dosing is different - see rows below."},
{"route": "Oral", "frequency": "Three to four times daily (TID-QID)", "unit": "mL/day", "perKg": false, "min": 2.5, "max": 10, "doseBasis": "per-day", "label": "DAILY TOTAL — infant 1 mo to under 12 mo, portal systemic encephalopathy divided TID-QID (HL; NOT a single dose)", "maxDailyDose_num": 10, "maxDose": "10 mL/day", "minAgeMonths": 1, "maxAgeMonths": 12, "maxAgeExclusive": true, "notes": "HL portal systemic encephalopathy, infant: 2.5-10 mL/24 hr PO divided TID-QID, adjusted to produce 2-3 soft stools/day (Harriet Lane 24e p.1064). Daily total, not a single dose."},
{"route": "Oral", "frequency": "Three to four times daily (TID-QID)", "unit": "mL/day", "perKg": false, "min": 40, "max": 90, "doseBasis": "per-day", "label": "DAILY TOTAL — child/adolescent 12 mo and over, portal systemic encephalopathy divided TID-QID (HL; NOT a single dose)", "maxDailyDose_num": 90, "maxDose": "90 mL/day", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL portal systemic encephalopathy, child and adolescent: 40-90 mL/24 hr PO divided TID-QID, adjusted to produce 2-3 soft stools/day (Harriet Lane 24e p.1064). Daily total, not a single dose. This is not the constipation dose."}
],
        "indications": [
            "Constipation (chronic and acute)",
            "Hepatic encephalopathy (reducing ammonia absorption)",
            "Constipation secondary to opioids or immobility"
        ],
        "contraindications": [
            "Galactosaemia (galactose-containing preparation)",
            "Intestinal obstruction or ileus",
            "Known hypersensitivity to lactulose",
            "Uncontrolled diabetes (caution \u2014 small amounts of free sugars)"
        ],
        "formulations": [
            "10 g/15 mL solution (667 mg/mL lactulose); dose in mL"
        ],
        "monitoring": [
            "Stool frequency and consistency (target 2\u20133 soft stools/day)",
            "Abdominal distension/discomfort",
            "Electrolytes (diarrhoea with high doses)",
            "Blood glucose (diabetic patients)",
            "Ammonia levels (hepatic encephalopathy)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1064 (Lactulose monograph)"
    },
    {
        "id": "fx-nystatin",
        "name": "Nystatin",
        "genericName": "Nystatin oral suspension",
        "category": "antifungal",
        "doses": [
            {
                "route": "Oral (swish and swallow/swish and spit)",
                "frequency": "4 times daily \u00d7 7\u201314 days",
                "notes": "200000 units/dose Oral (swish and swallow/swish and spit), 4 times daily × 7–14 days. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "units/dose",
                "perKg": false,
                "value": 200000,
                "adultMaxDose_num": 500000,
                "doseBasis": "non-calculable",
                "label": "Oral candidiasis — age-banded units/dose, see monograph", "calculable": false
            }
        ],
        "indications": [
            "Oral candidiasis (thrush)",
            "GI candidiasis (adjunct)",
            "Prevention of candidiasis in immunocompromised patients",
            "Neonatal thrush"
        ],
        "contraindications": [
            "Known hypersensitivity to nystatin",
            "Systemic fungal infections (nystatin is NOT absorbed \u2014 systemic infections require IV antifungals)"
        ],
        "formulations": [
            "100,000 units/mL oral suspension"
        ],
        "monitoring": [
            "Resolution of oral lesions (white plaques)",
            "Treatment of any fungal sources on nipples/dummies/breast (infants)",
            "Persistence despite treatment (consider fluconazole)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1135 (Nystatin monograph)"
    },
    {
        "id": "fx-promethazine",
        "name": "Promethazine",
        "genericName": "Promethazine hydrochloride syrup",
        "category": "sedative",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 4\u20136 hours PRN (max 4 doses/day)",
                "notes": "HL nausea/vomiting child 2 yr and over: 0.25-1 mg/kg/dose Q4-6 hr PRN, max 25 mg/dose; avoid under 2 yr (fatal respiratory depression) (p.1184). Antihistaminic and motion-sickness figures differ.",
                "maxDose": "25 mg/dose",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.25,
                "max": 1,
                "adultMaxDose_num": 25,
                "maxSingleDose_num": 25,
                "doseBasis": "per-dose",
                "minAgeMonths": 24,
                "label": "PER DOSE — child 2 yr and over nausea/vomiting (HL; contraindicated under 2 yr)"
            }
        ],
        "indications": [
            "Nausea and vomiting (motion sickness, post-operative \u2014 children \u22652 yr)",
            "Allergic rhinitis/urticaria (anti-histaminic)",
            "Pre-operative sedation / anxiolysis"
        ],
        "contraindications": [
            "Age < 2 years (FDA Black Box Warning \u2014 risk of fatal respiratory depression)",
            "Comatose patients",
            "CNS depressants (additive respiratory depression)",
            "Lower respiratory tract disease (asthma, COPD)",
            "Known hypersensitivity to phenothiazines"
        ],
        "formulations": [
            "5 mg/5 mL syrup (1 mg/mL)"
        ],
        "monitoring": [
            "Respiratory rate and sedation depth (especially < 6 yr)",
            "Extrapyramidal symptoms (dystonia, akathisia)",
            "QTc interval",
            "Anticholinergic effects (urinary retention, constipation)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1184| FDA Black Box Warning"
    },
    {
        "id": "fx-ursodeoxycholic-acid",
        "name": "Ursodeoxycholic Acid",
        "genericName": "UDCA / Ursodiol",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "Oral, divided BID–TID",
                "frequency": "BID–TID with food",
                "notes": "Per dose from 10-20 mg/kg/day divided BID-TID (Harriet Lane 24e ursodiol monograph p.1259). Indication-specific - confirm indication.",
                "maxDose": "1200 mg/day",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 5,
                "max": 7.5,
                "maxDailyDose_num": 1200,
                "doseBasis": "per-dose",
                "label": "PER DOSE — neonate/infant/child biliary atresia range (from 10-20 mg/kg/day divided BID-TID)"
            }
        ],
        "indications": [
            "Cholestatic liver disease (biliary atresia post-Kasai, neonatal cholestasis)",
            "Primary sclerosing cholangitis",
            "Intrahepatic cholestasis of pregnancy (maternal)",
            "Gallstone dissolution (cholesterol stones)",
            "Cystic fibrosis-related liver disease"
        ],
        "contraindications": [
            "Acute cholangitis",
            "Gallbladder non-function",
            "Calcified/radio-opaque gallstones (dissolution not possible)",
            "Known hypersensitivity to bile acids",
            "Inflammatory bowel disease exacerbation"
        ],
        "formulations": [
            "250 mg/5 mL suspension (50 mg/mL)"
        ],
        "monitoring": [
            "Liver function tests (ALT, AST, GGT, bilirubin) every 3\u20136 months",
            "Alkaline phosphatase",
            "Cholestatic symptom improvement (pruritus, jaundice)",
            "Gallstone assessment (if indicated) by imaging"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1259| ESPGHAN Guidelines"
    },
    {
        "id": "fx-beclomethasone-dipropionate",
        "name": "Beclomethasone Dipropionate",
        "category": "respiratory",
        "doses": [
            {
                "route": "Inhaled (QVAR Redihaler)",
                "frequency": "Twice daily",
                "notes": "HL QVAR asthma maintenance 4-11 yr: start 40 mcg BID, maximum 80 mcg BID (Harriet Lane 24e p.883). Not recommended under 4 yr. HL gives no nebulised beclomethasone dose — nebulised figures are not an HL dose.",
                "unit": "mcg/dose",
                "perKg": false,
                "min": 40,
                "max": 80,
                "doseBasis": "fixed",
                "label": "QVAR asthma maintenance — child 4-11 yr, start 40 mcg BID, max 80 mcg BID (HL)",
                "minAgeMonths": 48, "maxAgeMonths": 144, "maxAgeExclusive": true,
                "maxSingleDose_num": 80, "maxDose": "80 mcg/dose"
            },
            {
                "route": "Inhaled (QVAR Redihaler)",
                "frequency": "Twice daily",
                "notes": "HL QVAR asthma maintenance 12 yr and over: corticosteroid-naive start 40-80 mcg BID, previous corticosteroid start 40-160 mcg BID, maximum 320 mcg BID (Harriet Lane 24e p.883). Displayed range is the starting range, not the maximum.",
                "unit": "mcg/dose",
                "perKg": false,
                "min": 40,
                "max": 160,
                "doseBasis": "fixed",
                "label": "QVAR asthma maintenance starting dose — adolescent/adult 12 yr and over, max 320 mcg BID (HL)",
                "minAgeMonths": 144,
                "maxSingleDose_num": 320, "maxDose": "320 mcg/dose"
            }
        ],
        "indications": [
            "Persistent asthma (maintenance \u2014 step 2/3)",
            "Eosinophilic airway inflammation"
        ],
        "contraindications": [
            "Acute severe asthma (not for acute relief)",
            "Known hypersensitivity to beclomethasone"
        ],
        "formulations": [
            "QVAR Redihaler 40 mcg/inhalation, 80 mcg/inhalation (HL)",
            "Qnasl nasal 40/80 mcg per spray — nasal rhinitis dosing differs, see monograph"
        ],
        "monitoring": [
            "Growth (long-term use)",
            "Adrenal suppression signs (high prolonged doses)",
            "Oral candidiasis",
            "Spirometry/symptom control"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.883 (Beclomethasone Dipropionate monograph — QVAR/Qnasl only, no nebulised form)"
    },
    {
        "id": "fx-colistimethate-sodium",
        "name": "Colistimethate Sodium",
        "genericName": "Colistin (Polymyxin E)",
        "category": "respiratory",
        "doses": [
            {
                "route": "Nebulized (via approved nebuliser)",
                "frequency": "Twice daily",
                "notes": "1–2 MU/dose Nebulized (via approved nebuliser), Twice daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "MU/dose",
                "perKg": false,
                "min": 1,
                "max": 2,
                "doseBasis": "non-calculable",
                "label": "Nebulized colistin — CF protocol dose by age/weight (see notes)", "calculable": false
            }
        ],
        "indications": [
            "Chronic Pseudomonas aeruginosa colonisation in cystic fibrosis",
            "MDR gram-negative pulmonary infections (adjunct)",
            "Acinetobacter pulmonary infection (adjunct)"
        ],
        "contraindications": [
            "Known hypersensitivity to polymyxins",
            "Severe bronchospasm (pre-treat with SABA first)",
            "Myasthenia gravis"
        ],
        "formulations": [
            "Vial 1 MU (reconstitute with 2\u20134 mL NS immediately before use)",
            "Vial 2 MU"
        ],
        "monitoring": [
            "FEV\u2081 and lung function (3-monthly)",
            "Sputum culture sensitivity",
            "Renal function (systemic absorption risk)",
            "Bronchospasm monitoring post-inhalation",
            "Audiometry (prolonged use \u2014 aminoglycoside co-exposure)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "BNF for Children | CF Foundation Guidelines"
    },
    {
        "id": "fx-dornase-alfa",
        "name": "Dornase Alfa",
        "genericName": "Recombinant Human DNase (rhDNase)",
        "category": "respiratory",
        "doses": [
            {
                "route": "Nebulized (approved jet nebuliser only)",
                "frequency": "Once daily (some patients BID)",
                "notes": "HL cystic fibrosis: child 3 mo to under 5 yr (limited data) 2.5 mg nebulized once daily; child 5 yr and over/adult 2.5 mg once daily, some may benefit from BID (Harriet Lane 24e p.969).",
                "unit": "mg",
                "perKg": false,
                "value": 2.5,
                "doseBasis": "fixed",
                "maxSingleDose_num": 2.5, "maxDose": "2.5 mg/dose", "label": "Cystic fibrosis nebulized — age 3 mo and over (3 mo to under 5 yr limited data; 5 yr and over standard, some may benefit BID)",
                "minAgeMonths": 3
            }
        ],
        "indications": [
            "Cystic fibrosis (daily mucociliary clearance — ≥5 years)",
            "Bronchiectasis with thick secretions (off-label)",
            "Atelectasis due to mucus plugging"
        ],
        "contraindications": [
            "Known hypersensitivity to dornase alfa or Chinese hamster ovary cell proteins",
            "Children <5 years (insufficient evidence for standard use)"
        ],
        "formulations": [
            "Solution 2.5 mg/2.5 mL single-dose ampule (1 mg/mL)"
        ],
        "monitoring": [
            "Spirometry (FEV₁/FVC) at baseline then 3-monthly",
            "Sputum volume/consistency",
            "Respiratory symptoms (dyspnoea, cough)",
            "Voice changes (dysphonia)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.969 (Dornase alfa/DNase monograph) | CF Foundation Evidence-Based Guidelines"
    },
    {
        "id": "fx-epinephrine-1-1000",
        "name": "Epinephrine (L-Adrenaline) 1:1000",
        "genericName": "L-Epinephrine / Adrenaline",
        "category": "respiratory",
        "doses": [
            {
                "route": "Nebulized",
                "frequency": "Single dose; may repeat every 20 min × 3 (monitor for rebound)",
                "notes": "0.5 mL/kg of 1 mg/mL adrenaline nebulised, max 5 mL, diluted to 4-6 mL; observe at least 2-4 hr for rebound. Protocol dose, not a Harriet Lane monograph figure.",
                "maxDose": "5 mL/dose",
                "unit": "mL/kg",
                "perKg": true,
                "value": 0.5,
                "adultMaxDose_num": 5,
                "maxSingleDose_num": 5,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child croup, nebulised adrenaline 1 mg/mL (named-source protocol)",
                "minAgeMonths": 1
            }
        ],
        "indications": [
            "Croup (moderate-severe laryngotracheobronchitis)",
            "Post-extubation stridor",
            "Acute bronchiolitis (trial dose)",
            "Anaphylaxis (nebulised adjunct — not first-line, IM preferred)"
        ],
        "contraindications": [
            "Tachyarrhythmia (relative)",
            "Severe hypertension (relative)",
            "Cardiac disease with fixed output (relative)"
        ],
        "formulations": [
            "Adrenaline 1 mg/mL (1:1000) ampoules — dilute in NS to desired volume"
        ],
        "monitoring": [
            "Heart rate (tachycardia expected)",
            "Blood pressure",
            "Oxygen saturation",
            "Stridor reassessment at 30 min and 2–4 hr post-dose (rebound)",
            "Clinical severity score (Westley Croup Score)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.978 (Epinephrine HCl monograph) | PALS 2025",
        "highAlert": true
    },
    {
        "id": "fx-fluticasone-propionate",
        "name": "Fluticasone Propionate",
        "category": "respiratory",
        "doses": [
            { "min": 44, "max": 88, "unit": "mcg/dose", "perKg": false, "route": "Inhaled (MDI)", "frequency": "Twice daily", "doseBasis": "fixed", "label": "Inhaled corticosteroid MDI — child 4-11 yr BID (HL; MDI max 88 mcg/dose)", "notes": "HL fluticasone propionate MDI asthma 4-11 yr: start 88 mcg/day divided BID (44 mcg BID), max 176 mcg/day (88 mcg BID) (p.1006). DPI maxima differ — see DPI row. HL gives no nebulised fluticasone dose.", "minAgeMonths": 48, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxSingleDose_num": 88, "maxDailyDose_num": 176, "maxDose": "88 mcg/dose" },
            { "min": 50, "max": 100, "unit": "mcg/dose", "perKg": false, "route": "Inhaled (DPI)", "frequency": "Twice daily", "doseBasis": "fixed", "label": "Inhaled corticosteroid DPI — child 4-11 yr BID (HL; DPI max 100 mcg/dose)", "notes": "HL fluticasone propionate DPI asthma 4-11 yr: start 100 mcg/day divided BID (50 mcg BID), max 200 mcg/day (100 mcg BID) (p.1006). MDI maximum is lower (88 mcg BID) — see MDI row. HL gives no nebulised fluticasone dose.", "minAgeMonths": 48, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxSingleDose_num": 100, "maxDailyDose_num": 200, "maxDose": "100 mcg/dose" },
            { "min": 88, "max": 220, "unit": "mcg/dose", "perKg": false, "route": "Inhaled (MDI)", "frequency": "Twice daily", "doseBasis": "fixed", "label": "Inhaled corticosteroid MDI — adolescent/adult 12 yr and over BID (HL; MDI starting/step range)", "notes": "HL fluticasone propionate MDI asthma 12 yr and over, daily dose divided BID (p.1006-1007): bronchodilator-only start 176 mcg/day (88 mcg BID); previous inhaled steroid 176-440 mcg/day (88-220 mcg BID); maximum 880 mcg/day (440 mcg BID) for those bands. Previous oral steroid band is 880 mcg/day up to 1760 mcg/day - specialist step, not this displayed range. DPI maxima differ - see DPI row.", "minAgeMonths": 144, "maxSingleDose_num": 440, "maxDailyDose_num": 880, "maxDose": "440 mcg/dose" },
            { "min": 100, "max": 250, "unit": "mcg/dose", "perKg": false, "route": "Inhaled (DPI)", "frequency": "Twice daily", "doseBasis": "fixed", "label": "Inhaled corticosteroid DPI — adolescent/adult 12 yr and over BID (HL; DPI starting/step range)", "notes": "HL fluticasone propionate DPI asthma 12 yr and over, daily dose divided BID (p.1006-1007): bronchodilator-only start 200 mcg/day (100 mcg BID); previous inhaled steroid 200-500 mcg/day (100-250 mcg BID); previous oral steroid 1000-2000 mcg/day; maximum 2000 mcg/day (1000 mcg BID). MDI maxima are lower - see MDI row.", "minAgeMonths": 144, "maxSingleDose_num": 1000, "maxDailyDose_num": 2000, "maxDose": "1000 mcg/dose" }
        ],
        "indications": [
            "Persistent asthma (maintenance \u2014 moderate step therapy)",
            "Eosinophilic airway disease"
        ],
        "contraindications": [
            "Acute bronchospasm/status asthmaticus (not for rescue)",
            "Known hypersensitivity to fluticasone"
        ],
        "formulations": [
            "MDI 44, 110, 220 mcg/actuation (HL)",
            "DPI 50, 100, 250 mcg/dose (HL)"
        ],
        "monitoring": [
            "Growth (6-monthly in children \u2014 high potency ICS)",
            "HPA axis function (high doses)",
            "Bone density (prolonged high-dose use)",
            "Oral candidiasis",
            "Lung function (FEV\u2081)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1006 (Fluticasone propionate: monograph)"
    },
    {
        "id": "fx-formoterol-fumarate",
        "name": "Formoterol Fumarate",
        "category": "respiratory",
        "doses": [
            {
                "route": "Nebulized",
                "frequency": "Twice daily (always with ICS)",
                "notes": "20 mcg/dose Nebulized twice daily is the adult nebulizer-solution dose; paediatric formoterol is normally dry-powder inhaler dosing with an inhaled corticosteroid. Specialist decision only — not weight-calculable. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "mcg/dose",
                "perKg": false,
                "value": 20,
                "doseBasis": "non-calculable",
                "calculable": false,
                "label": "Nebulized formoterol is an adult formulation — paediatric use specialist-only"
            }
        ],
        "indications": [
            "Add-on maintenance therapy for persistent asthma (with ICS — never monotherapy)",
            "Chronic obstructive pulmonary disease (≥18 yr)"
        ],
        "contraindications": [
            "Monotherapy without ICS (black box warning — increased asthma mortality)",
            "Acute asthma/status asthmaticus (not a rescue agent)",
            "Age <5 years (safety not established)",
            "Hypersensitivity to formoterol"
        ],
        "formulations": [
            "Unit-dose vial 20 mcg/2 mL"
        ],
        "monitoring": [
            "Heart rate (tachycardia)",
            "Blood pressure",
            "Serum potassium (hypokalemia risk — especially with systemic steroids/diuretics)",
            "Tremor",
            "Asthma control score (ensure concomitant ICS use)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Product label (adult nebulizer solution); no paediatric nebulized dose in Harriet Lane 24e Ch.31 / Nelson 22e"
    },
    {
        "id": "fx-levalbuterol",
        "name": "Levalbuterol",
        "genericName": "Levosalbutamol (R-Salbutamol)",
        "category": "respiratory",
        "doses": [
 {
  "value": 0.075,
  "unit": "mg/kg",
  "perKg": true,
  "route": "Nebulized",
  "frequency": "Every 20 min x 3 then every 1-4 hr PRN",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child acute asthma, nebulised (UNVERIFIED per-kg figure — source not named in app; HL fixed age doses are the rows below) (age: at least 1 yr)",
  "minAgeMonths": 12,
  "maxAgeMonths": 216,
  "maxAgeExclusive": true,
  "maxSingleDose_num": 5,
  "adultMaxDose_num": 5,
  "minSingleDose_num": 1.25,
  "maxDose": "5 mg/dose",
  "notes": "0.075 mg/kg nebulised (minimum 1.25 mg, maximum 5 mg - both structured, so a 10 kg child calculates 1.25 mg, not 0.75 mg) per an acute-asthma protocol whose source is not named in this app (UNVERIFIED — confirm the protocol before use). HL levalbuterol monograph (p.1072) lists fixed age-banded neb doses instead (4 yr and under start 0.31 mg Q4-6 hr PRN up to 1.25 mg; 5-11 yr start 0.31 mg Q8 hr PRN up to 0.63 mg; 12 yr and over start 0.63 mg Q6-8 hr PRN up to 1.25 mg) - confirm which protocol applies before use."
 }
,
{"min": 0.31, "max": 1.25, "unit": "mg/dose", "perKg": false, "route": "Nebulized", "frequency": "Every 4-6 hours PRN (nonacute symptom relief)", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 12 mo to 4 yr, nonacute nebulised start-to-max range (HL 4 yr and under, limited data; conservative 12 mo gate)", "minAgeMonths": 12, "maxAgeMonths": 60, "maxAgeExclusive": true, "maxSingleDose_num": 1.25, "maxDose": "1.25 mg/dose", "notes": "HL nonacute nebuliser, 4 yr and under (limited data): start 0.31 mg inhaled Q4-6 hr PRN, may increase up to 1.25 mg Q4-6 hr PRN (p.1072). Range is start-to-maximum, not a starting range. Acute exacerbations may use more aggressive dosing per HL remarks."},
{"min": 0.31, "max": 0.63, "unit": "mg/dose", "perKg": false, "route": "Nebulized", "frequency": "Every 8 hours PRN (nonacute symptom relief)", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 5-11 yr, nonacute nebulised start-to-max range (HL)", "minAgeMonths": 60, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxSingleDose_num": 0.63, "maxDose": "0.63 mg/dose", "notes": "HL nonacute nebuliser 5-11 yr: start 0.31 mg inhaled Q8 hr PRN, may increase to 0.63 mg Q8 hr PRN (p.1072). Range is start-to-maximum."},
{"min": 0.63, "max": 1.25, "unit": "mg/dose", "perKg": false, "route": "Nebulized", "frequency": "Every 6-8 hours PRN (nonacute symptom relief)", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 12 yr and over, nonacute nebulised start-to-max range (HL)", "minAgeMonths": 144, "maxSingleDose_num": 1.25, "maxDose": "1.25 mg/dose", "notes": "HL nonacute nebuliser 12 yr and over/adult: start 0.63 mg inhaled Q6-8 hr PRN, may increase to 1.25 mg Q6-8 hr PRN (p.1072). Range is start-to-maximum."},
{"value": 90, "unit": "mcg/dose", "perKg": false, "route": "Inhaled (MDI, 2 puffs of 45 mcg)", "frequency": "Every 4-6 hours PRN", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 4 yr and over, MDI 2 puffs (HL)", "minAgeMonths": 48, "maxSingleDose_num": 90, "maxDose": "90 mcg/dose", "notes": "HL aerosol inhaler (MDI) 4 yr and over/adult: 2 puffs Q4-6 hr PRN; 45 mcg/actuation, so 2 puffs = 90 mcg/dose (p.1072)."}
],
        "indications": [
            "Acute asthma exacerbation (especially in patients at risk of tachycardia/cardiac arrhythmia)",
            "Bronchospasm",
            "Asthma where racemic salbutamol causes excessive tachycardia"
        ],
        "contraindications": [
            "Hypersensitivity to levalbuterol or salbutamol",
            "Tachyarrhythmia (relative \u2014 though levalbuterol has less cardiac effect than racemic salbutamol)"
        ],
        "formulations": [
            "Solution 0.31 mg/3 mL, 0.63 mg/3 mL, 1.25 mg/3 mL unit-dose vials"
        ],
        "monitoring": [
            "Heart rate (less tachycardia than racemic \u2014 monitor nonetheless)",
            "SpO\u2082",
            "Serum potassium (hypokalemia with frequent dosing)",
            "Work of breathing"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1072 (Levalbuterol monograph)"
    },
    {
        "id": "fx-n-acetylcysteine",
        "name": "N-Acetylcysteine",
        "genericName": "NAC / Acetylcysteine",
        "category": "respiratory",
        "doses": [
            {
                "route": "Nebulized",
                "frequency": "3\u20134 times daily",
                "notes": "3–5 mL Nebulized, 3–4 times daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mL",
                "perKg": false,
                "min": 3,
                "max": 5,
                "doseBasis": "non-calculable",
                "label": "Nebulized mucolytic — volume by age/protocol (see notes)", "calculable": false
            }
        ],
        "indications": [
            "Thick tenacious secretions \u2014 mucus plugging",
            "Atelectasis due to mucus retention",
            "Cystic fibrosis adjunct",
            "Pre-bronchoscopy secretion clearance",
            "Tracheostomy secretion management"
        ],
        "contraindications": [
            "Asthma or reactive airway disease WITHOUT pre-treatment bronchodilator (high risk bronchoconstriction)",
            "Known hypersensitivity to acetylcysteine",
            "Active haemoptysis (relative)"
        ],
        "formulations": [
            "Solution 10% (100 mg/mL)",
            "Solution 20% (200 mg/mL) \u2014 may dilute with NS for comfort"
        ],
        "monitoring": [
            "Bronchospasm (vital \u2014 always give SABA first)",
            "SpO\u2082 during nebulisation",
            "Sputum consistency/volume (therapeutic response)",
            "Nausea/vomiting (systemic absorption)",
            "Stomatitis with prolonged use"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.842 (ACETYLCYSTEINE monograph)"
    },
    {
        "id": "fx-racemic-epinephrine-2-25",
        "name": "Racemic Epinephrine 2.25%",
        "category": "respiratory",
        "doses": [
            {
                "route": "Nebulized",
                "frequency": "Single dose; may repeat every 20 min × 2 (observe 2–4 hr for rebound)",
                "notes": "0.05-0.1 mL/kg/dose (this row uses 0.05) up to max 0.5 mL/dose diluted to 3 mL NS, nebulised PRN (Harriet Lane 24e p.981).",
                "maxDose": "0.5 mL/dose",
                "unit": "mL/kg",
                "perKg": true,
                "value": 0.05,
                "adultMaxDose_num": 0.5,
                "maxSingleDose_num": 0.5,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 12 mo to under 4 yr croup, racemic epinephrine 2.25% nebulised (HL under-4 figure, conservative 12 mo gate) (age: at least 12 mo)",
                "maxAgeMonths": 48,
                "maxAgeExclusive": true,
                "minAgeMonths": 12
            }
        ,
{"value": 0.5, "unit": "mL/dose", "perKg": false, "route": "Nebulized (diluted to 3 mL with NS)", "frequency": "Every 3-4 hours PRN (nebulised over 15 min)", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 4 yr and over, croup racemic epinephrine 2.25% nebulised fixed dose (HL)", "minAgeMonths": 48, "maxSingleDose_num": 0.5, "maxDose": "0.5 mL/dose", "notes": "HL 4 yr and over: 0.5 mL/dose of 2.25% solution diluted to 3 mL with NS via nebuliser over 15 min Q3-4 hr PRN (p.981). Under 4 yr is weight-based 0.05-0.1 mL/kg/dose, max 0.5 mL/dose \u2014 row above."}
],
        "indications": [
            "Croup (moderate-severe — where L-epinephrine unavailable)",
            "Post-extubation stridor (primarily US-based practice)",
            "Bronchiolitis (adjunct — limited evidence)"
        ],
        "contraindications": [
            "Tachyarrhythmia",
            "Severe hypertension",
            "Where L-epinephrine (Adrenaline 1:1000) is available and preferred"
        ],
        "formulations": [
            "Racepinephrine 2.25% solution (22.5 mg/mL racemic mixture of D + L isomers)"
        ],
        "monitoring": [
            "Heart rate and rhythm",
            "Blood pressure",
            "SpO₂",
            "Stridor score at 2 and 4 hr post-dose (rebound stridor)",
            "Westley Croup Score"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.981 (Epinephrine, racemic monograph) | PALS 2025",
        "highAlert": true
    },
    {
        "id": "fx-sodium-cromoglycate",
        "name": "Sodium Cromoglycate",
        "genericName": "Cromolyn Sodium",
        "category": "respiratory",
        "doses": [
            {
                "route": "Nebulized",
                "frequency": "Every 6-8 hours (regular maintenance); single dose 10-15 min pre-exercise",
                "notes": "HL cromolyn nebulization child 2 yr and over and adult: 20 mg Q6-8 hr; exercise-induced asthma 20 mg once, 10-15 min before exercise (Harriet Lane 24e p.940). Daily ceiling 80 mg/day is DERIVED from 20 mg Q6 hr. Not for acute bronchospasm.",
                "unit": "mg/dose",
                "perKg": false,
                "value": 20,
                "doseBasis": "fixed",
                "maxSingleDose_num": 20, "maxDailyDose_num": 80, "maxDose": "20 mg/dose",
                "label": "Nebulized maintenance — age 2 yr and over (HL Q6-8 hr)", "minAgeMonths": 24
            }
        ],
        "indications": [
            "Prophylaxis of allergen-induced bronchoconstriction",
            "Exercise-induced bronchospasm (prophylaxis — 10-15 min pre-exercise, HL)",
            "Mild persistent asthma (maintenance \u2014 step 2, second-line after ICS)"
        ],
        "contraindications": [
            "Acute asthma attack (not for rescue)",
            "Known hypersensitivity to sodium cromoglycate"
        ],
        "formulations": [
            "Nebuliser solution 20 mg/2 mL ampoules"
        ],
        "monitoring": [
            "Asthma symptom control diary",
            "FEV\u2081/PEF (spirometry at 4\u20136 weeks for response)",
            "Exercise tolerance (exercise-induced bronchoconstriction)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.940 (CROMOLYN monograph)"
    },
    {
        "id": "fx-terbutaline-sulfate",
        "name": "Terbutaline Sulfate",
        "category": "respiratory",
        "doses": [
            {
                "route": "Nebulized",
                "frequency": "Every 4–6 hr",
                "notes": "Harriet Lane terbutaline (p.1241): SC 0.01 mg/kg/dose (max 0.25 mg) and IV infusion regimens. A 0.1-0.3 mg/kg nebulised row cannot be verified against HL; not calculable.",
                "maxDose": "5 mg/dose",
                "unit": "mg/kg",
                "perKg": true,
                "min": 0.1,
                "max": 0.3,
                "adultMaxDose_num": 5,
                "maxSingleDose_num": 5,
                "doseBasis": "non-calculable",
                "label": "UNVERIFIED nebulised figure — HL terbutaline dosing is SC/IV, not 0.1-0.3 mg/kg nebulised",
                "calculable": false
            }
        ],
        "indications": [
            "Acute asthma (when salbutamol unavailable/ineffective)",
            "Bronchospasm",
            "COPD exacerbation"
        ],
        "contraindications": [
            "Hypersensitivity to terbutaline",
            "Tachyarrhythmia (relative)",
            "Hypertrophic obstructive cardiomyopathy (relative)"
        ],
        "formulations": [
            "Solution 1% (10 mg/mL) for nebulisation \u2014 dilute before use",
            "Respirator solution 10 mg/mL"
        ],
        "monitoring": [
            "Heart rate (tachycardia common)",
            "SpO\u2082",
            "Respiratory rate/work of breathing",
            "Serum potassium (hypokalemia)",
            "Blood pressure"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "BNF for Children nebulized dosing | Harriet Lane 24e Ch.31, p.1241 (SC/IV dosing)"
    },
    {
        "id": "fx-tobramycin",
        "name": "Tobramycin (Inhaled)",
        "genericName": "TOBI / Tobramycin Inhalation Solution",
        "category": "respiratory",
        "doses": [
            {
                "route": "Nebulized (PARI LC PLUS nebuliser)",
                "frequency": "Twice daily \u00d7 28 days ON, then 28 days OFF (alternating cycle)",
                "notes": "300 mg nebulized twice daily in 28-day on/off cycles, age 6 yr and over. Bronchodilator first. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg/dose",
                "perKg": false,
                "value": 300,
                "doseBasis": "fixed",
                "label": "Nebulized, cystic fibrosis prophylaxis — 6 yr and over (HL; formulation-specific doses in notes)",
                "minAgeMonths": 72
            }
        ],
        "indications": [
            "Chronic Pseudomonas aeruginosa lung infection in cystic fibrosis (\u22656 yr)",
            "Suppressive antibiotic therapy for Pseudomonas in non-CF bronchiectasis (specialist use)"
        ],
        "contraindications": [
            "Age <6 years (insufficient safety data for standard indication)",
            "Known hypersensitivity to tobramycin or aminoglycosides",
            "Renal failure or significant renal impairment (monitor for systemic absorption)",
            "Prior tobramycin-related hearing loss"
        ],
        "formulations": [
            "TOBI 300 mg/5 mL single-use ampoule",
            "TOBI Podhaler 112 mg capsule (for inhalation \u2014 DPI form)"
        ],
        "monitoring": [
            "Spirometry (FEV\u2081) at baseline and 3-monthly \u2014 improvement expected within 2 weeks of first cycle",
            "Sputum culture and Pseudomonas MIC",
            "Audiometry (annual \u2014 cochlear ototoxicity risk)",
            "Serum trough levels NOT routinely needed for inhaled route",
            "Renal function (if concerns about systemic absorption)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1248| CF Foundation Guidelines 2023",
        "highAlert": true
    },
    {
        "id": "fx-aciclovir-iv",
        "name": "Aciclovir (Acyclovir) IV",
        "category": "antiviral",
        "doses": [
            {
                "value": 20,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "IV infusion",
                "frequency": "Every 8 hours",
                "label": "Neonatal HSV — neonate/infant under 3 mo",
                "maxAgeMonths": 3, "maxAgeExclusive": true,
                "notes": "20 mg/kg/dose IV every 8 hours for neonatal HSV under specialist care. Infuse slowly with hydration; adjust in renal impairment. No 500 mg cap applies.",
                "doseBasis": "per-dose"
            }
        ],
        "indications": [
            "Neonatal HSV (disseminated/CNS/SEM disease)",
            "HSV encephalitis (>3 months)",
            "Severe varicella in immunocompromised",
            "VZV encephalitis/pneumonitis",
            "Herpes zoster (severe/immunocompromised)"
        ],
        "contraindications": [
            "Known anaphylaxis to aciclovir or valaciclovir",
            "Severe dehydration without adequate hydration (crystalluria risk)",
            "Dose adjustment in renal impairment"
        ],
        "formulations": [
            "Vial 250 mg powder for reconstitution",
            "Vial 500 mg powder for reconstitution"
        ],
        "monitoring": [
            "Renal function (BUN, creatinine) at baseline and every 48\u201372 hr",
            "Hydration status/urine output (crystalluria prevention \u2014 ensure UO \u22651 mL/kg/hr)",
            "Neurological status (encephalopathy, tremor \u2014 neurotoxicity in renal impairment)",
            "LFTs (mild elevation common)",
            "CBC"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.843 (Acyclovir monograph)",
        "renalFlag": "caution"
    },
    {
        "id": "fx-amikacin-iv",
        "name": "Amikacin IV",
        "category": "antibiotic",
        "doses": [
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
        "indications": [
            "Gram-negative sepsis (especially gentamicin-resistant or MDR organisms)",
            "Nosocomial pneumonia / VAP (gram-negative)",
            "Urinary tract infection (severe, resistant)",
            "Febrile neutropenia (with beta-lactam, for gram-negative cover)"
        ],
        "contraindications": [
            "Known hypersensitivity to aminoglycosides",
            "Myasthenia gravis (neuromuscular blockade risk)",
            "Pre-existing significant sensorineural hearing loss (relative)"
        ],
        "formulations": [
            "Vial 100 mg/2 mL (50 mg/mL)",
            "Vial 500 mg/2 mL (250 mg/mL) \u2014 dilute before use",
            "Vial 1000 mg/4 mL"
        ],
        "monitoring": [
            "Peak and trough serum levels (AUC/MIC-guided TDM: target AUC\u2082\u2084 70\u2013100 mg\u00b7h/L for gram-negatives)",
            "Renal function (BUN, creatinine, urine output) \u2014 at baseline and every 48\u201372 hr",
            "Audiometry (cochlear ototoxicity \u2014 especially prolonged courses >5\u20137 days)",
            "Vestibular function (dizziness, ataxia)",
            "Neuromuscular function (weakness)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.853 (Amikacin sulfate monograph)",
        "highAlert": true,
        "renalFlag": "caution"
    },
    {
        "id": "fx-benzylpenicillin-iv",
        "name": "Benzylpenicillin (Penicillin G) IV",
        "category": "antibiotic",
        "doses": [
                {
                    "route": "IV infusion over 15–30 min",
                    "frequency": "Divided every 4–6 hr",
                    "notes": "Daily total — NOT a single dose. 100000–400000 units/kg/day IV infusion over 15–30 min, Divided every 4–6 hr. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL infant/child/adolescent 100,000-400,000 units/kg/day (higher end/Q4 hr for meningitis/severe), max 24 million units/day; neonatal dosing is gestation/age-banded (p.1156).",
                    "maxDose": "24000000 units/day",
                    "unit": "units/kg/day",
                    "perKg": true,
                    "min": 100000,
                    "max": 400000,
                    "maxDailyDose_num": 24000000,
                    "doseBasis": "per-day",
                    "label": "DAILY TOTAL — infant/child/adolescent 1 mo and over, IV divided Q4-6 hr (HL; NOT a single dose)",
                    "minAgeMonths": 1,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": false
                }
            ],
        "indications": [
            "Meningococcal disease (N. meningitidis) \u2014 first-line",
            "Group A Streptococcal (GAS) infections (including necrotising fasciitis)",
            "Pneumococcal meningitis (penicillin-sensitive strains)",
            "Rheumatic fever treatment/prophylaxis",
            "Congenital syphilis / Treponema pallidum"
        ],
        "contraindications": [
            "Penicillin hypersensitivity (anaphylaxis history)",
            "High-dose in severe renal impairment (electrolyte load \u2014 hypernatraemia or hyperkalaemia)"
        ],
        "formulations": [
            "Vial 600 mg (1 MU)",
            "Vial 1200 mg (2 MU)",
            "Vial 3 MU powder for reconstitution"
        ],
        "monitoring": [
            "Serum electrolytes (hypernatraemia/hyperkalaemia \u2014 high doses contain significant Na\u207a/K\u207a depending on salt)",
            "Renal function",
            "CNS \u2014 seizures (rare, high doses in renal impairment)",
            "Hypersensitivity signs (rash, urticaria, anaphylaxis)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1156 (Penicillin G preparations monograph)"
    },
    {
        "id": "fx-clindamycin-iv",
        "name": "Clindamycin IV",
        "category": "antibiotic",
        "doses": [
            {
                "route": "IV infusion over 10–60 min",
                "frequency": "Divided every 6–8 hr",
                "notes": "Daily total — NOT a single dose. 20–40 mg/kg/day IM/IV infusion over 10–60 min, Divided every 6–8 hr. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child over 1 mo IM/IV 20-40 mg/kg/day, max 2.7 g/day; neonatal PMA-banded (p.933).",
                "maxDose": "2700 mg/day",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 20,
                "max": 40,
                "maxDailyDose_num": 2700,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child over 1 mo/adolescent, IM/IV divided Q6-8 hr (HL; NOT a single dose)",
                "minAgeMonths": 1,
                "minAgeExclusive": true
            }
        ],
        "indications": [
            "Bone and joint infections (osteomyelitis, septic arthritis \u2014 gram-positive)",
            "Necrotising soft tissue infections (adjunct for toxin suppression)",
            "MRSA skin/soft tissue infections",
            "Aspiration pneumonia and lung abscess (anaerobic cover)",
            "Pelvic inflammatory disease"
        ],
        "contraindications": [
            "Known hypersensitivity to clindamycin or lincomycin",
            "History of C. difficile colitis (relative \u2014 weigh risk/benefit)"
        ],
        "formulations": [
            "Vial 150 mg/mL concentrate for dilution (2 mL = 300 mg; 4 mL = 600 mg)"
        ],
        "monitoring": [
            "C. difficile-associated diarrhoea (CDAD) \u2014 stool for C. difficile toxin if diarrhoea",
            "LFTs (mild elevation common, hepatotoxicity rare)",
            "Clinical response (bone/joint imaging at 4\u20136 weeks)",
            "Neuromuscular function (rare blockade with aminoglycosides)",
            "Rash"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.933 (Clindamycin monograph)"
    },
    {
        "id": "fx-famotidine-iv",
        "name": "Famotidine IV",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "IV infusion over 15–30 min",
                "frequency": "Every 24 hours (under 3 mo)",
                "notes": "HL neonate/<3 mo IV 0.25-0.5 mg/kg/dose Q24 hr; HL states NO maximum for this band - the 40 mg/day ceiling belongs to the child 1-12 yr row and is not structured here (Harriet Lane 24e p.994).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.25,
                "max": 0.5,
                "doseBasis": "per-dose",
                "label": "PER DOSE — neonate/infant under 3 mo IV (HL; older-child interval differs)",
                "maxAgeMonths": 3,
                "maxAgeExclusive": true
            }
        ],
        "indications": [
            "Stress ulcer prophylaxis (ICU patients)",
            "Upper GI bleeding (adjunct)",
            "GERD / peptic ulcer disease (when oral route not possible)",
            "Gastric acid hypersecretion (Zollinger-Ellison \u2014 adjunct)"
        ],
        "contraindications": [
            "Known hypersensitivity to famotidine or H\u2082 blockers",
            "Porphyria (relative)",
            "QTc prolongation (use with caution \u2014 monitor ECG)"
        ],
        "formulations": [
            "Injection 10 mg/mL (2 mL vial)",
            "Injection 20 mg/2 mL"
        ],
        "monitoring": [
            "Gastric pH (target >4 for stress ulcer prophylaxis)",
            "Renal function (dose adjustment in impairment)",
            "QTc interval (ECG if concurrent QTc-prolonging drugs)",
            "LFTs (rare elevation)",
            "CBC (thrombocytopenia \u2014 rare)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.994 (Famotidine monograph)"
    },
    {
        "id": "fx-maintenance-iv-fluids",
        "name": "Maintenance IV Fluids",
        "genericName": "Holliday-Segar Crystalloid",
        "category": "fluid",
        "doses": [
            {
                "route": "IV infusion",
                "unit": "mL/kg/hr",
                "perKg": true,
                "value": 4,
                "doseBasis": "non-calculable",
                "calculable": false,
                "minAgeMonths": 1,
                "label": "TIER TABLE — Holliday-Segar maintenance, infant/child 1 mo and over (see notes; NOT three alternative rates)",
                "notes": "Holliday-Segar 4-2-1: 4 mL/kg/hr for first 10 kg, +2 mL/kg/hr for next 10 kg (11-20 kg), +1 mL/kg/hr above 20 kg. Example 30 kg = 40+20+10 = 70 mL/hr. Do NOT apply one tier rate to whole weight. Neonatal fluids differ - use neonatal guidance (Harriet Lane 24e Ch.11)."
            }
        ],
        "indications": [
            "Maintenance hydration (NPO, inability to tolerate oral intake)",
            "Pre-operative and post-operative fluid maintenance",
            "Empirical maintenance when enteral route unavailable"
        ],
        "contraindications": [
            "Fluid overload states (adjust rate)",
            "Severe hyponatraemia or hypernatraemia (individualise fluid composition)",
            "Diabetic ketoacidosis (use 0.9% NaCl initially per DKA protocol)"
        ],
        "formulations": [
            "0.9% NaCl + 5% Dextrose ± KCl 20 mmol/L (standard paediatric maintenance bag)",
            "0.45% NaCl + 5% Dextrose (neonates — specialist prescription only)",
            "Lactated Ringer's (Hartmann's) — isotonic, suitable for maintenance in many settings"
        ],
        "monitoring": [
            "Daily weight (fluid balance)",
            "Urine output (target ≥1 mL/kg/hr)",
            "Serum electrolytes every 12–24 hr (Na⁺, K⁺, glucose)",
            "Fluid balance chart (input/output)",
            "Clinical signs of over- or under-hydration",
            "Blood glucose (dextrose-containing fluids in neonates)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.11 (Holliday-Segar maintenance fluids)"
    },
    {
        "id": "fx-mannitol-iv",
        "name": "Mannitol IV",
        "category": "diuretic",
        "doses": [
            {
                "route": "IV/IO infusion over 20-30 min",
                "frequency": "May repeat if needed (ICP-guided; HL states no fixed interval)",
                "notes": "0.25-1 g/kg/dose IV/IO over 20-30 min, may repeat if needed (Harriet Lane 24e p.1091).",
                "maxDose": "100 g/dose",
                "unit": "g/kg",
                "perKg": true,
                "min": 0.25,
                "max": 1,
                "adultMaxDose_num": 100,
                "maxSingleDose_num": 100,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child raised intracranial pressure IV/IO, 1 mo and over (HL unqualified ICP figure; conservative 1 mo gate, neonate excluded here; 100 g/dose adult ceiling structured, HL states no child mg maximum)",
                "minAgeMonths": 1
            }
        ,
{"value": 400, "unit": "mg/dose", "perKg": false, "route": "Inhaled powder (10 capsules of 40 mg)", "frequency": "Twice daily (morning and 2-3 hr before bedtime)", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 6 yr and over, cystic fibrosis maintenance inhaled mannitol (HL; NOT the IV ICP dose)", "minAgeMonths": 72, "maxSingleDose_num": 400, "maxDailyDose_num": 800, "maxDose": "400 mg/dose", "notes": "HL inhalational use, cystic fibrosis maintenance (Bronchitol, after passing tolerance test), child 6 yr and over/adult (limited data under 18 yr): inhale contents of 10 capsules (400 mg) BID, morning and 2-3 hr before bedtime; use inhaled short-acting bronchodilator 5-15 min prior to each dose (p.1092). Do not swallow capsules."}
],
        "indications": [
            "Raised intracranial pressure (ICP) \u2014 cerebral oedema (traumatic, ischaemic)",
            "Impending cerebral herniation (emergency reduction of ICP)",
            "Acute angle-closure glaucoma (emergency)",
            "Oliguric acute kidney injury (attempt to convert to non-oliguric \u2014 limited evidence)"
        ],
        "contraindications": [
            "Serum osmolality >320 mOsm/kg (risk of renal failure)",
            "Anuria (no benefit \u2014 crystallises in tubules)",
            "Congestive cardiac failure (fluid shifts may worsen oedema initially)",
            "Active intracranial haemorrhage (relative \u2014 rebound ICP on discontinuation)",
            "Hypovolaemia (correct first before mannitol)"
        ],
        "formulations": [
            "Mannitol 20% solution (200 mg/mL \u2014 100 mL, 250 mL, 500 mL bottles)",
            "Mannitol 15% solution (150 mg/mL)",
            "Administer via IV filter \u2014 mannitol can crystallise"
        ],
        "monitoring": [
            "Serum osmolality (target <320 mOsm/kg \u2014 check every 4\u20136 hr during treatment; hold if >320)",
            "Serum Na\u207a (mannitol causes transient hyponatraemia then hypernatraemia with diuresis)",
            "Urine output and fluid balance (osmotic diuresis expected \u2014 replace losses)",
            "ICP monitoring (neurological observation \u2014 GCS, pupils, vital signs)",
            "Renal function (creatinine) \u2014 mannitol nephrotoxicity with high doses/pre-existing renal disease"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1091 (Mannitol monograph)"
    },
    {
        "id": "fx-metronidazole-iv",
        "name": "Metronidazole IV",
        "category": "antibiotic",
        "doses": [
            {
                "route": "IV infusion over 30–60 min",
                "frequency": "Every 6–8 hr",
                "notes": "HL neonatal metronidazole after 15 mg/kg loading: PMA 24-25 wk 7.5 mg/kg/dose Q24 hr; 26-27 wk 10 Q24 hr; 28-33 wk 7.5 Q12 hr; 34-40 wk 7.5 Q8 hr; over 40 wk 7.5 Q6 hr (p.1106). Do not default to Q6-8 hr in preterm neonates.",
                "maxDose": "500 mg/dose",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 7.5,
                "adultMaxDose_num": 500,
                "maxSingleDose_num": 500,
                "doseBasis": "non-calculable",
                "label": "PER DOSE — neonate 1 mo and under, PMA-banded maintenance table (see notes; not calculable from one row)",
                "maxAgeMonths": 1,
                "calculable": false
            }
        ],
        "indications": [
            "Anaerobic infections (intra-abdominal, pelvic, CNS)",
            "Clostridioides difficile colitis \u2014 severe/fulminant (IV when PO/PR not feasible)",
            "Surgical prophylaxis (colonic surgery)",
            "H. pylori eradication (adjunct \u2014 prefer PO when possible)",
            "Aspiration pneumonia / lung abscess (anaerobic cover)"
        ],
        "contraindications": [
            "Known hypersensitivity to metronidazole or nitroimidazoles",
            "First trimester of pregnancy (relative \u2014 teratogenic in animal models)",
            "Alcohol consumption within 48 hr (disulfiram-like reaction)",
            "Concurrent warfarin (increases INR \u2014 monitor closely)"
        ],
        "formulations": [
            "Metronidazole 5 mg/mL solution for infusion (100 mL = 500 mg; 200 mL = 1 g bags \u2014 ready to use)"
        ],
        "monitoring": [
            "Peripheral neuropathy symptoms (tingling, paraesthesia \u2014 prolonged use >10 days)",
            "Seizures (high doses in patients with CNS pathology)",
            "LFTs (hepatotoxicity \u2014 rare but hepatic dosing adjustment needed)",
            "C. difficile response (repeat toxin assay after 5\u20137 days if used for CDI)",
            "INR if concurrent warfarin (significant interaction)",
            "Nausea/metallic taste (very common)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1106 (Metronidazole monograph)"
    },
    {
        "id": "fx-n-acetylcysteine-iv",
        "name": "N-Acetylcysteine (NAC) IV",
        "genericName": "Acetylcysteine IV",
        "category": "antidote",
        "doses": [
            {
                "route": "IV infusion — 3-bag regimen",
                "frequency": "Bag 1 over 1 hr → Bag 2 over 4 hr → Bag 3 over 16 hr",
                "notes": "Bag 1: 150 mg/kg IV over 1 hr, then bag 2 50 mg/kg over 4 hr, bag 3 100 mg/kg over 16 hr (total 300 mg/kg/21 hr). Weight cap and fluid volumes per protocol (Harriet Lane 24e acetylcysteine monograph).",
                "unit": "mg/kg",
                "perKg": true,
                "value": 150,
                "adultMaxDose_num": 15000,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child/adolescent 1 mo and over paracetamol poisoning, bag 1 of 3-bag regimen (HL/toxicology protocol)", "maxSingleDose_num": 15000,
                "minAgeMonths": 1
            }
        ],
        "indications": [
            "Paracetamol (acetaminophen) overdose — antidote (most important indication)",
            "Acute liver failure (adjunct — mechanism independent of paracetamol)",
            "Prevention of contrast-induced nephropathy (limited evidence, adjunct)",
            "Hepatic veno-occlusive disease (adjunct)"
        ],
        "contraindications": [
            "Known anaphylaxis to acetylcysteine (rare — manage with antihistamine/adrenaline and slow rate, benefits usually outweigh risks in paracetamol OD)",
            "Caution in asthma (may trigger bronchospasm — pre-treat with antihistamine)"
        ],
        "formulations": [
            "NAC 200 mg/mL concentrate (20% solution — 10 mL ampoule = 2000 mg; 25 mL = 5000 mg)"
        ],
        "monitoring": [
            "LFTs (ALT, AST, ALP, bilirubin) at baseline and 4-hourly in acute OD",
            "PT/INR (coagulopathy — marker of hepatic synthetic function)",
            "Serum paracetamol levels (at 4 hr post-ingestion — plot on Rumack-Matthew nomogram)",
            "Renal function (creatinine, UO)",
            "Clinical signs of hepatic encephalopathy",
            "Anaphylactoid reaction signs (flushing, urticaria, bronchospasm, hypotension — monitor closely in first 30 min)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.842 (Acetylcysteine monograph) | Toxicology Guidelines | RCEM / AACT Practice Guidelines"
    },
    {
        "id": "fx-omeprazole-iv",
        "name": "Omeprazole IV",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "IV infusion over 20–30 min",
                "frequency": "Every 12–24 hr",
                "notes": "Named-source row: 0.5-1 mg/kg/dose IV Q12-24 hr, max 40 mg/dose in children over 1 yr per IV product label / local protocol. Harriet Lane 24e omeprazole monograph (p.1140-1141) and the Nelson 22e PPI table state ORAL dosing only - this IV figure is not an HL or Nelson dose. Neonatal IV dosing differs; confirm against the local IV protocol.",
                "maxDose": "40 mg/dose",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.5,
                "max": 1,
                "adultMaxDose_num": 40,
                "maxSingleDose_num": 40,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child over 1 yr IV (named-source; HL monograph is oral)",
                "minAgeMonths": 12, "minAgeExclusive": true
            }
        ],
        "indications": [
            "Stress ulcer prophylaxis (ICU \u2014 mechanically ventilated patients, coagulopathy)",
            "Upper GI bleeding treatment (acute peptic ulcer, erosive gastritis)",
            "GERD / oesophagitis (when oral route not possible)",
            "Zollinger-Ellison syndrome (hypersecretory state)"
        ],
        "contraindications": [
            "Known hypersensitivity to omeprazole or substituted benzimidazoles",
            "Concurrent atazanavir or nelfinavir (PPIs significantly reduce antiretroviral absorption)",
            "Hypomagnesaemia (prior to correction \u2014 PPIs worsen Mg\u00b2\u207a depletion)"
        ],
        "formulations": [
            "Vial 40 mg powder for reconstitution"
        ],
        "monitoring": [
            "Gastric pH (target >4 for stress ulcer prophylaxis)",
            "Serum magnesium (hypomagnesaemia with prolonged use >3 months)",
            "LFTs (rare hepatotoxicity)",
            "Drug interactions (CYP2C19 \u2014 warfarin, clopidogrel, phenytoin, methotrexate)",
            "C. difficile risk (acid suppression increases susceptibility)",
            "Fundal gland polyps (long-term endoscopic follow-up)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "IV product label / local protocol (named source) | Harriet Lane 24e Ch.31, p.1140 oral monograph only - no HL IV dose"
    },
    {
        "id": "fx-acetazolamide",
        "name": "Acetazolamide",
        "category": "diuretic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "5 mg/kg/dose Oral, Once daily. HL child dose; not a neonatal/infant dose (Harriet Lane 24e p.841).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 5,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 12 mo and over, oral once daily (HL 'child')",
                "minAgeMonths": 12
            },
            {
                "route": "Oral",
                "frequency": "Every 6-8 hours",
                "notes": "Daily total — NOT a single dose. 8–30 mg/kg/day Oral, Every 6-8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child oral total, max 1000 mg/day (p.841).",
                "maxDose": "1000 mg/day",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 8,
                "max": 30,
                "maxDailyDose_num": 1000,
                "adultMaxDose_num": 1000,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 12 mo and over, oral divided Q6-8 hr (HL 'child'; NOT a single dose)",
                "minAgeMonths": 12,
            },
            {
                "route": "IV",
                "frequency": "Every 6 hours",
                "notes": "Per dose = 20-40 mg/kg/day IV divided Q6 hr, max 1000 mg/day (Harriet Lane 24e p.841).",
                "maxDose": "1000 mg/day",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 5,
                "max": 10,
                "maxDailyDose_num": 1000,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child IV (quarter of 20-40 mg/kg/day divided Q6 hr) (age: at least 1 yr)",
                "minAgeMonths": 12
            }
        ],
        "indications": [
            "Diuretic",
            "Urine alkalization"
        ],
        "contraindications": [
            "hepatic failure, severe renal failure (GFR <10 mL/min), and hypersensitivity to sulfonamides"
        ],
        "formulations": [
            "Tabs: 125, 250 mg",
            "Oral suspension: 25 mg/mL Capsules (extended release): 500 mg Injection (sodium): 500 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.841 (Acetazolamide monograph)"
    },
    {
        "id": "fx-adapalene-benzoyl-peroxide",
        "name": "Adapalene / Benzoyl Peroxide",
        "category": "dermatologic",
        "doses": [
            {
                "route": "Topical",
                "notes": "application Topical. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "calculable": false, "label": "Non-calculable — see notes"
            }
        ],
        "indications": ["Acne vulgaris (topical retinoid, with or without benzoyl peroxide)"],
        "contraindications": [
            "Patients with a history of benzoyl peroxide hypersensitivity reactions"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.845 (Adapalene ± benzoyl peroxide monograph)"
    },
    {
        "id": "fx-allopurinol",
        "name": "Allopurinol",
        "category": "other",
        "doses": [
            {
                "route": "IV",
                "frequency": "Every 6-12 hours",
                "notes": "Harriet Lane 24e p.848: child oral 10 mg/kg/day PO divided BID-QID, max 800 mg/day; injectable 200 mg/m2/day IV divided Q6-12 hr, max 600 mg/day. A 10 mg/kg IV row cannot be verified; do not calculate.",
                "unit": "mg/kg/day",
                "perKg": true,
                "value": 10,
                "doseBasis": "non-calculable",
                "label": "UNVERIFIED as mg/kg IV — HL injectable dose is mg/m²; oral child dose in notes",
                "calculable": false
            }
        ],
        "indications": ["Hyperuricaemia / tumour-lysis prophylaxis (xanthine oxidase inhibitor)", "Gout (chronic urate lowering)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 100, 200, 300 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.848 (Allopurinol monograph)",
        "renalFlag": "caution"
    },
    {
        "id": "fx-almotriptan-malate",
        "name": "Almotriptan Malate",
        "category": "analgesic",
        "doses": [
            { "min": 6.25, "max": 12.5, "unit": "mg", "perKg": false, "route": "Oral", "frequency": "Single dose x1; may repeat once after 2 hr (max 2 doses and 25 mg per 24 hr)", "doseBasis": "fixed", "label": "Acute migraine single dose — age 12-17 yr (HL; repeat rule in frequency)", "notes": "HL acute migraine 12 yr and over: 6.25-12.5 mg PO x1; if needed a second dose may be given after 2 hr; max 2 doses/24 hr and 25 mg/24 hr (p.849). NOT a scheduled daily dose. Renal/hepatic impairment or potent CYP3A4 inhibitor: start 6.25 mg, max 12.5 mg/24 hr. Safety of treating more than 4 headaches in 30 days not established.", "minAgeMonths": 144, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 25, "maxDose": "25 mg/day" }
        ],
        "indications": ["Acute migraine, with or without aura"],
        "contraindications": [
            "Ischemic/vasospastic coronary artery disease, significant underlying cardiovascular disease, cerebrovascular syndromes, peripheral vascular disease, uncontrolled hypertension, or hemiplegic/basilar migraine"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.849 (Almotriptan Malate monograph)"
    },
    {
        "id": "fx-alprostadil",
        "name": "Alprostadil",
        "category": "cardiovascular",
        "doses": [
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
        "indications": ["Duct-dependent congenital heart disease — maintain ductus arteriosus patency (neonate)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Continuous vital sign monitoring essential"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.850 (Alprostadil monograph)",
        "highAlert": true
    },
    {
        "id": "fx-alteplase",
        "name": "Alteplase",
        "category": "hematologic",
        "doses": [
            {
                "route": "IV infusion",
                "notes": "Low-dose initial infusion under 90 days: 0.06 mg/kg/hr, max 2 mg/hr. Age 90 days-21 yr low-dose rate is 0.03 mg/kg/hr (Harriet Lane 24e p.850). Specialist use.",
                "unit": "mg/kg/hr",
                "perKg": true,
                "value": 0.06,
                "doseBasis": "per-hour",
                "label": "INFUSION — neonate/infant under 90 days, low-dose thrombolysis (HL under 90 days; max 2 mg/hr)",
                "maxAgeMonths": 3, "maxAgeExclusive": true,
                "maxSingleDose_num": 2,
                "maxDose": "2 mg/hr"
            },
            {
                "route": "IV infusion",
                "notes": "High-dose initial infusion 0.1-0.5 mg/kg/hr, max 25 mg/hr (Harriet Lane 24e p.850). Specialist use only.",
                "unit": "mg/kg/hr",
                "perKg": true,
                "min": 0.1,
                "max": 0.5,
                "doseBasis": "per-hour",
                "label": "INFUSION — child/adolescent 1 mo and over, high-dose thrombolysis (HL; specialist; max 25 mg/hr)",
                "minAgeMonths": 1,
                "maxSingleDose_num": 25,
                "maxDose": "25 mg/hr"
            }
        ],
        "indications": ["Thrombolysis (specialist; catheter occlusion and systemic clot indications by protocol)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Monitor fibrinogen, thrombin clotting time, PT, and aPTT when used as a thrombolytic"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.850 (Alteplase monograph)",
        "highAlert": true
    },
    {
        "id": "fx-aluminum-hydroxide",
        "name": "Aluminum Hydroxide",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "Oral",
                "notes": "320\u2013960 mg Oral. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded \u2014 confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "min": 320,
                "max": 960,
                "doseBasis": "non-calculable",
                "label": "Antacid \u2014 oral, age-banded per product \u2014 population band not encoded, see notes",
                "calculable": false
            },
            {
                "route": "Oral",
                "frequency": "Every 4-6 hours",
                "notes": "Daily total \u2014 NOT a single dose. 50\u2013150 mg/kg/day Oral, Every 4-6 hours. This is a DAILY TOTAL, not a single dose \u2014 divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 50,
                "max": 150,
                "doseBasis": "per-day",
                "label": "Hyperphosphatemia — child 12 mo and over, daily total divided Q4-6 hr with meals (HL; NOT antacid, NOT a single dose)",
                "minAgeMonths": 12,
                "maxDailyDose_num": 3000,
                "maxDose": "3000 mg/day"
            }
        ],
        "indications": [
            "PC and QHS PRN"
        ],
        "contraindications": [
            "PC and QHS PRN"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.851 (Aluminum Hydroxide monograph)"
    },
    {
        "id": "fx-aluminum-hydroxide-with-magnesium-hydroxide-simethicone",
        "name": "Aluminum Hydroxide with Magnesium Hydroxide / Simethicone",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "Oral",
                "notes": "application Topical. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "label": "Antacid \u2014 oral, age-banded per product",
                "calculable": false
            }
        ],
        "indications": ["Antacid (acid indigestion / hyperacidity)", "Phosphate binding (aluminium hydroxide component)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.851 (Aluminum hydroxide monograph)"
    },
    {
        "id": "fx-amantadine-hydrochloride",
        "name": "Amantadine Hydrochloride",
        "category": "antiviral",
        "doses": [
            {"min": 2, "max": 3, "unit": "mg/kg/dose", "perKg": true, "route": "Oral", "frequency": "Twice daily", "doseBasis": "per-dose", "label": "PER DOSE — traumatic brain injury, age 6 to under 10 yr and under 40 kg (half of 4-6 mg/kg/day; suggested max 150 mg/day)", "notes": "HL traumatic brain injury (limited data, immediate-release forms): age 6 to under 16 yr 4-6 mg/kg/day PO divided BID; suggested maximum 150 mg/day if under 10 yr OR under 40 kg, and 200 mg/day if 10 yr or over OR 40 kg or over (p.852). This row is the only 150 mg/day band: under 10 yr AND under 40 kg.", "minAgeMonths": 72, "maxAgeMonths": 120, "maxAgeExclusive": true, "maxWeightKg": 40, "maxWeightExclusive": true, "maxDailyDose_num": 150, "maxDose": "150 mg/day"},
            {"min": 2, "max": 3, "unit": "mg/kg/dose", "perKg": true, "route": "Oral", "frequency": "Twice daily", "doseBasis": "per-dose", "label": "PER DOSE — traumatic brain injury, age 10 to under 16 yr, any weight (half of 4-6 mg/kg/day; max 200 mg/day)", "notes": "HL traumatic brain injury (limited data): suggested maximum is 200 mg/day if 10 yr or over OR 40 kg or over; 150 mg/day applies only if under 10 yr AND under 40 kg (p.852). Weight does not lower the maximum at this age.", "minAgeMonths": 120, "maxAgeMonths": 192, "maxAgeExclusive": true, "maxDailyDose_num": 200, "maxDose": "200 mg/day"},
            {
                "value": 100,
                "unit": "mg",
                "perKg": false,
                "route": "Oral",
                "frequency": "Twice daily x 14 days",
                "minAgeMonths": 192,
                "doseBasis": "fixed",
                "label": "FIXED DOSE — age 16 yr and over, first 14 days",
                "notes": "Age 16 yr and over: 100 mg PO BID x 14 days, then increase to 150 mg BID (Harriet Lane 24e p.852)."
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
                "notes": "After 14 days at 100 mg BID, increase to 150 mg PO BID if needed/tolerated (Harriet Lane 24e p.852)."
            },
            {"min": 2, "max": 3, "unit": "mg/kg/dose", "perKg": true, "route": "Oral", "frequency": "Twice daily", "doseBasis": "per-dose", "label": "PER DOSE — traumatic brain injury, age 6 to under 10 yr and 40 kg and over (half of 4-6 mg/kg/day; max 200 mg/day)", "notes": "HL traumatic brain injury (limited data): suggested maximum is 200 mg/day if 10 yr or over OR 40 kg or over, so a 6 to under 10 yr child at 40 kg or over has the 200 mg/day maximum, not 150 mg/day (p.852).", "minAgeMonths": 72, "maxAgeMonths": 120, "maxAgeExclusive": true, "minWeightKg": 40, "maxDailyDose_num": 200, "maxDose": "200 mg/day"}
        ],
        "indications": ["Traumatic brain injury — arousal/cognition (rows in this entry)", "Influenza A / parkinsonism (monograph uses; no dose row here)"],
        "contraindications": [],
        "formulations": [
            "Capsule: 100 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.852 (Amantadine Hydrochloride monograph)"
    },
    {
        "id": "fx-amikacin-sulfate",
        "name": "Amikacin Sulfate",
        "category": "antibiotic",
        "doses": [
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
        "indications": ["Serious bacterial infections (susceptible organisms)", "Nontuberculous mycobacterial infection (once-daily row)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.853 (Amikacin Sulfate monograph)",
        "highAlert": true,
        "renalFlag": "caution"
    },
    {
        "id": "fx-aminocaproic-acid",
        "name": "Aminocaproic Acid",
        "category": "hematologic",
        "doses": [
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
        "indications": ["Bleeding from hyperfibrinolysis / haemostatic support (specialist)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 500, 1000 mg Oral liquid/syrup: 250 mg/mL (240 mL); may contain 0.2% methylparaben and 0.05% propylparaben"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.854 (Aminocaproic Acid monograph)"
    },
    {
        "id": "fx-amitriptyline",
        "name": "Amitriptyline",
        "category": "psychiatric",
        "doses": [
{"route": "Oral", "frequency": "Three times daily", "unit": "mg/kg/dose", "perKg": true, "value": 0.333, "doseBasis": "per-dose", "label": "PER DOSE — child 9-12 yr antidepressant starting dose (third of 1 mg/kg/day divided TID; HL)", "minAgeMonths": 108, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 5, "notes": "HL child 9-12 yr antidepressant: start 1 mg/kg/24 hr divided TID PO x 3 days, then 1.5 mg/kg/24 hr divided TID; may increase to max 5 mg/kg/24 hr (structured ceiling). Monitor ECG/BP/HR above 3 mg/kg/24 hr (Harriet Lane 24e p.857). Adolescent 12-18 yr fixed regimen is 10 mg TID + 20 mg QHS, max 200 mg/day. Daily total, not a single dose."},
{"route": "Oral", "frequency": "Once at bedtime (QHS)", "unit": "mg/kg/dose", "perKg": true, "min": 0.5, "max": 2, "doseBasis": "per-dose", "label": "PER DOSE — child 12 mo and over, augment analgesia for chronic pain at bedtime (HL child; titrated range)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL augment analgesia (limited data), child: initial 0.1 mg/kg/dose QHS, increase over 2-3 wk to 0.5-2 mg/kg/dose QHS (Harriet Lane 24e p.857)."},
{"route": "Oral", "frequency": "Once at bedtime (QHS)", "unit": "mg/kg/dose", "perKg": true, "value": 0.25, "doseBasis": "per-dose", "label": "PER DOSE — child 8 yr and over, migraine prophylaxis starting dose at bedtime (HL; max 100 mg/day)", "minAgeMonths": 96, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 100, "maxDose": "100 mg/day", "notes": "HL migraine prophylaxis (limited data), child 8 yr and over: start 0.25 mg/kg/dose QHS, increase every 2 wk by 0.25 mg/kg/dose to 1 mg/kg/24 hr, max 100 mg/24 hr (Harriet Lane 24e p.857)."}
],
        "indications": [
            "Antidepressant"
        ],
        "contraindications": [
            "narrow-angle glaucoma, seizures, severe cardiac disorders, and patients who received MAO inhibitors within 14 days"
        ],
        "formulations": [],
        "monitoring": [
            "Monitor ECG, BP, and heart rate (HR) for doses >3 mg/kg/24 hr",
            "Monitor ECG, BP, CBC at start of therapy and with dose changes"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.857 (Amitriptyline monograph)"
    },
    {
        "id": "fx-amoxicillin-clavulanic-acid",
        "name": "Amoxicillin-clavulanic Acid",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 12 hours",
                "notes": "15 mg/kg/dose Oral, Every 12 hours. HL infant 1 to under 3 mo: 30 mg/kg/day divided Q12 hr (p.861).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 15,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant 1 to under 3 mo, Q12 hr (half of 30 mg/kg/day; HL)",
                "minAgeMonths": 1,
                "maxAgeMonths": 3,
                "maxAgeExclusive": true
            },
            {
                "route": "Oral",
                "frequency": "Every 8 hours",
                "notes": "6.667–13.333 mg/kg/dose Oral, Every 8 hours. HL child 3 mo and over TID dosing 20-40 mg/kg/day; at 40 kg and over use adult dosage (p.861).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 6.666,
                "max": 13.333,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 3 mo and over and under 40 kg, Q8 hr (third of 20-40 mg/kg/day; HL)",
                "minAgeMonths": 3,
                "maxWeightKg": 40,
                "maxWeightExclusive": true
            },
            {
                "route": "Oral",
                "frequency": "Every 8-12 hours",
                "notes": "Daily total — NOT a single dose. 90 mg/kg/day Oral, Every 8-12 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL high-dose 90 mg/kg/day (14:1 form) from 3 mo and under 40 kg; at 40 kg and over use adult dosage (p.861).",
                "unit": "mg/kg/day",
                "perKg": true,
                "value": 90,
                "doseBasis": "per-day",
                "maxDailyDosePerKg_num": 90, "maxDose": "90 mg/kg/day", "label": "DAILY TOTAL — child 3 mo and over and under 40 kg, high-dose divided Q8-12 hr (HL; NOT a single dose)",
                "minAgeMonths": 3,
                "maxWeightKg": 40,
                "maxWeightExclusive": true
            }
        ],
        "indications": ["Bacterial infections (susceptible organisms, incl. beta-lactamase producers)"],
        "contraindications": [
            "patients with a history of cholestatic jaundice/hepatic dysfunction associated with amoxicillin\u2013clavulanic acid"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.860 (Amoxicillin-clavulanic Acid monograph)"
    },
    {
        "id": "fx-amphetamine",
        "name": "Amphetamine",
        "category": "psychiatric",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "5 mg Oral, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 5,
                "doseBasis": "fixed",
                "label": "ADHD starting dose — age 6 yr and over", "minAgeMonths": 72
            },
            {
                "route": "Oral",
                "notes": "Daily total — NOT a single dose. 2.5–10 mg/day Oral. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg/day",
                "perKg": false,
                "min": 2.5,
                "max": 10,
                "doseBasis": "non-calculable",
                "label": "ADHD daily total — titrate by age/response (see notes)",
                "calculable": false
            },
            {
                "route": "Oral",
                "frequency": "Daily",
                "notes": "Daily total — NOT a single dose. 5–60 mg/day Oral, Daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg/day",
                "perKg": false,
                "min": 5,
                "max": 60,
                "doseBasis": "non-calculable",
                "label": "ADHD daily total — titrate by age/response (see notes)",
                "calculable": false
            }
        ],
        "indications": ["Attention-deficit/hyperactivity disorder"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Growth), abdominal pain, anxiety, mood swings, and agitation"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.862 (Amphetamine monograph)"
    },
    {
        "id": "fx-amphotericin-b-lipid-complex",
        "name": "Amphotericin B Lipid Complex",
        "category": "antifungal",
        "doses": [
{"route": "IV", "frequency": "Once daily", "unit": "mg/kg/day", "perKg": true, "doseBasis": "per-day", "label": "PER DAY — systemic fungal infection other than candidiasis, once-daily IV dose (age: at least 1 mo)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL general IV dose 5 mg/kg/24 hr once daily (Harriet Lane 24e p.864). Candidiasis has its own 3-5 mg/kg/day row below - do not use the candidiasis low end for other systemic infection. Infusion rate 2.5 mg/kg/hr in D5W; do not use an in-line filter. Specialist use; neonatal lipid-formulation tissue-penetration concerns in HL - neonatal use is specialist-only and not calculated here.", "value": 5},
{"route": "IV", "frequency": "Once daily", "unit": "mg/kg/day", "perKg": true, "doseBasis": "per-day", "label": "PER DAY — candidiasis, once-daily IV dose (age: at least 1 mo)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL candidiasis 3-5 mg/kg/24 hr IV once daily (Harriet Lane 24e p.864). This range is candidiasis-only; other systemic infection is 5 mg/kg/day (row above). Infusion rate 2.5 mg/kg/hr; no in-line filter.", "min": 3, "max": 5},
{"route": "IV", "frequency": "Once daily", "unit": "mg/kg/day", "perKg": true, "doseBasis": "per-day", "label": "PER DAY — cryptococcal meningitis, once-daily IV dose with flucytosine or fluconazole (age: at least 1 mo)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL cryptococcal meningitis 5 mg/kg/24 hr IV once daily, in combination with flucytosine or fluconazole for HIV (Harriet Lane 24e p.864). Infusion rate 2.5 mg/kg/hr; no in-line filter.", "value": 5}
],
        "indications": ["Invasive fungal infections, incl. candidiasis and cryptococcal meningitis"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Monitor renal, hepatic, electrolyte, and hematologic status closely"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.864 (Amphotericin B Lipid Complex monograph)",
        "highAlert": true
    },
    {
        "id": "fx-anakinra",
        "name": "Anakinra",
        "category": "immunosuppressant",
        "doses": [
            {
                "route": "SC",
                "frequency": "Once daily",
                "notes": "HL CINCA/NOMID-type syndrome and deficiency of IL-1 receptor antagonist (DIRA): start 1-2 mg/kg/24 hr SC once daily, may increase to max 8 mg/kg/24 hr (Harriet Lane 24e p.867). JIA maxima differ: systemic-onset JIA start 1-2 mg/kg/dose (max initial 100 mg/dose), max 4 mg/kg/dose up to 200 mg/dose; polyarticular JIA row below (max 100 mg/dose).",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 1,
                "max": 2,
                "doseBasis": "per-day",
                "maxDailyDosePerKg_num": 8, "maxDose": "8 mg/kg/day", "label": "DAILY TOTAL — infant/child/adolescent 1 mo and over, CINCA/NOMID-type and DIRA starting dose once daily (HL; specialist)",
                "minAgeMonths": 1
            },
            {
                "route": "SC",
                "frequency": "Once daily",
                "notes": "HL polyarticular JIA child 2 yr and over 1 mg/kg/dose (max 100 mg/dose) once daily (p.867).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 1,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 2 yr and over, polyarticular JIA once daily (HL; max 100 mg/dose)",
                "minAgeMonths": 24,
                "maxSingleDose_num": 100,
                "maxDose": "100 mg/dose"
            }
        ],
        "indications": [
            "Rheumatoid arthritis"
        ],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.867 (Anakinra monograph)"
    },
    {
        "id": "fx-arginine-hydrochloride-injectable-preparation",
        "name": "Arginine Hydrochloride Injectable Preparation",
        "category": "endocrine",
        "doses": [
            {
                "route": "IV",
                "notes": "Harriet Lane arginine hydrochloride monograph: dose is calculated from chloride deficit; do not exceed IV infusion rate 1 g/kg/hr. This row must not be used as a dose calculation.",
                "unit": "g/kg/hr",
                "perKg": true,
                "value": 1,
                "doseBasis": "non-calculable",
                "label": "UNVERIFIED as a dose — 1 g/kg/hr is the HL maximum infusion RATE, not a dose; do not calculate",
                "calculable": false
            }
        ],
        "indications": ["Urea-cycle disorder hyperammonaemia (specialist)", "Metabolic alkalosis / growth-hormone testing (monograph uses)"],
        "contraindications": [
            "renal or hepatic failure"
        ],
        "formulations": [],
        "monitoring": [
            "Acid/base status"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.869 (Arginine hydrochloride―injectable monograph)"
    },
    {
        "id": "fx-ascorbic-acid",
        "name": "Ascorbic Acid",
        "category": "vitamin",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Daily total \u2014 NOT a single dose. 100\u2013300 mg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose \u2014 divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded \u2014 confirm the band before prescribing.",
                "unit": "mg/day",
                "perKg": false,
                "min": 100,
                "max": 300,
                "doseBasis": "non-calculable",
                "label": "Daily total \u2014 NOT a single dose \u2014 population band not encoded, see notes",
                "calculable": false
            }
        ],
        "indications": ["Vitamin C deficiency / supplementation"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.871 (Ascorbic Acid monograph)"
    },
    {
        "id": "fx-aspirin",
        "name": "Aspirin",
        "category": "hematologic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 4-6 hours",
                "notes": "10–15 mg/kg/dose Oral, Every 4-6 hours. HL up to 60-80 mg/kg/day, max 4 g/day. Do not use under 16 yr for varicella/flu-like illness (Reye risk) (p.872).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 10,
                "max": 15,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 12 mo and over, analgesic/antipyretic (HL 'child'; Reye warning in notes)",
                "minAgeMonths": 12,
                "maxDailyDose_num": 4000,
                "maxDailyDosePerKg_num": 80,
                "maxDose": "4000 mg/day"
            },
            {
                "route": "Oral",
                "frequency": "Every 6-8 hours",
                "notes": "Daily total — NOT a single dose. 60–100 mg/kg/day Oral, Every 6-8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL anti-inflammatory total; Kawasaki dosing is indication-specific in the monograph (p.872).",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 60,
                "max": 100,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 12 mo and over, anti-inflammatory divided Q6-8 hr (HL 'child'; NOT a single dose)",
                "minAgeMonths": 12
            }
        ],
        "indications": ["Pain and fever (analgesic/antipyretic; Reye warning)", "Inflammatory conditions (anti-inflammatory doses)", "Antiplatelet therapy (monograph use)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.872 (Aspirin monograph)"
    },
    {
        "id": "fx-atomoxetine",
        "name": "Atomoxetine",
        "category": "psychiatric",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily in the morning (QAM) — starting dose",
                "notes": "HL child 6 yr and over, 70 kg and under: START approx 0.5 mg/kg/day PO QAM once daily (NOT divided BID at the start); increase after min 3 days to approx 1.2 mg/kg/day QAM or BID (target row below); max lesser of 1.4 mg/kg/day or 100 mg/day. Over 70 kg the start is fixed 40 mg QAM — use that row, do not extrapolate per-kg (Harriet Lane 24e p.873).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 0.5,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 6 yr and over and 70 kg and under, ADHD STARTING dose QAM once daily (HL \u226470 kg band; BID split is only at target)",
                "minAgeMonths": 72,
                "maxWeightKg": 70,
                "maxDailyDose_num": 100, "maxDailyDosePerKg_num": 1.4
            },
            {
                "route": "Oral",
                "frequency": "Once daily QAM or divided BID (morning and late afternoon/early evening) — target dose",
                "notes": "HL target after min 3 days at the starting dose: approx 1.2 mg/kg/day PO QAM or divided BID; max lesser of 1.4 mg/kg/day or 100 mg/day (p.873). Daily total — if divided BID, each dose is half this figure.",
                "unit": "mg/kg/day", "perKg": true, "value": 1.2, "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 6 yr and over and 70 kg and under, ADHD TARGET dose QAM or BID (HL; NOT a single dose if divided)",
                "minAgeMonths": 72, "maxWeightKg": 70,
                "maxDailyDose_num": 100, "maxDailyDosePerKg_num": 1.4, "maxDose": "100 mg/day"
            },
            {
                "route": "Oral",
                "frequency": "Once daily in the morning (QAM) — starting dose",
                "notes": "HL child 6 yr and over, over 70 kg: start 40 mg PO QAM, increase after min 3 days to approx 80 mg/24 hr QAM or BID; after 2-4 wk may increase to max 100 mg/24 hr (p.873). 40 mg is the once-daily starting dose, NOT 40 mg twice daily.",
                "unit": "mg/dose",
                "perKg": false,
                "value": 40,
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
        "indications": ["Attention-deficit/hyperactivity disorder"],
        "contraindications": [
            "Patients with narrow-angle glaucoma, pheochromocytoma",
            "Severe cardiac disorders"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.873 (Atomoxetine monograph)"
    },
    {
        "id": "fx-atovaquone",
        "name": "Atovaquone",
        "category": "antiparasitic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "SPECIALIST EXTRAPOLATION, not an HL band: HL PCP treatment figure is Child 30-40 mg/kg/day divided BID (infants 4-24 mo may require 45 mg/kg/day); the 1-3 mo band is stated in HL only for prophylaxis (Harriet Lane 24e p.874). Per dose = half of 30-40 mg/kg/day with fatty food, max 1500 mg/day.",
                "maxDose": "1500 mg/day",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 15,
                "max": 20,
                "maxDailyDose_num": 1500,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant 1 mo to under 4 mo PCP treatment, specialist extrapolation (HL treatment is Child; 1-3 mo band is prophylaxis-only)",
                "minAgeMonths": 1, "maxAgeMonths": 4, "maxAgeExclusive": true
            },
            {
                "route": "Oral", "frequency": "Twice daily",
                "notes": "HL infants 4-24 mo may require 45 mg/kg/day PCP treatment divided BID with fatty food, max 1500 mg/day (Harriet Lane 24e p.874); per-dose half shown.",
                "maxDose": "1500 mg/day", "unit": "mg/kg/dose", "perKg": true, "value": 22.5,
                "maxDailyDose_num": 1500, "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child 4 mo to under 25 mo PCP treatment (half of HL 4-24 mo 45 mg/kg/day divided BID)",
                "minAgeMonths": 4, "maxAgeMonths": 25, "maxAgeExclusive": true
            },
            {
                "route": "Oral", "frequency": "Twice daily",
                "notes": "HL child PCP treatment 30-40 mg/kg/day divided BID with fatty food, max 1500 mg/day (Harriet Lane 24e p.874); per-dose half shown.",
                "maxDose": "1500 mg/day", "unit": "mg/kg/dose", "perKg": true, "min": 15, "max": 20,
                "maxDailyDose_num": 1500, "doseBasis": "per-dose",
                "label": "PER DOSE — child 25 mo and over PCP treatment (half of HL 30-40 mg/kg/day divided BID; HL over-24-mo band)",
                "minAgeMonths": 25
            },
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "750 mg twice daily is the ADULT Pneumocystis treatment dose. Children: 30-40 mg/kg/day PO divided twice daily with fatty food, maximum 1500 mg/day (4-24 mo may need 45 mg/kg/day). Do not give the adult fixed dose to a child. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg/dose",
                "perKg": false,
                "value": 750,
                "doseBasis": "non-calculable",
                "label": "Adult PCP treatment dose — children are weight-based (see notes)",
                "calculable": false
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "30-40 mg/kg/day PO once daily (1-3 mo or over 24 mo), max 1500 mg/day; age 4-24 mo: 45 mg/kg/day (Harriet Lane 24e p.874). Daily total given once daily.",
                "maxDose": "1500 mg/day",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 30,
                "max": 40,
                "maxDailyDose_num": 1500,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant 1 mo to under 4 mo PCP prophylaxis, once daily (full daily amount; HL 1-3 mo band)",
                "minAgeMonths": 1, "maxAgeMonths": 4, "maxAgeExclusive": true
            },
            {
                "route": "Oral", "frequency": "Once daily",
                "notes": "HL child 4-24 mo PCP prophylaxis 45 mg/kg/day PO once daily, max 1500 mg/day (Harriet Lane 24e p.874).",
                "maxDose": "1500 mg/day", "unit": "mg/kg/dose", "perKg": true, "value": 45,
                "maxDailyDose_num": 1500, "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child 4 mo to under 25 mo PCP prophylaxis, once daily (HL 4-24 mo 45 mg/kg/day)",
                "minAgeMonths": 4, "maxAgeMonths": 25, "maxAgeExclusive": true
            },
            {
                "route": "Oral", "frequency": "Once daily",
                "notes": "HL child over 24 mo PCP prophylaxis 30-40 mg/kg/day PO once daily, max 1500 mg/day (Harriet Lane 24e p.874).",
                "maxDose": "1500 mg/day", "unit": "mg/kg/dose", "perKg": true, "min": 30, "max": 40,
                "maxDailyDose_num": 1500, "doseBasis": "per-dose",
                "label": "PER DOSE — child 25 mo and over PCP prophylaxis, once daily (full daily amount; HL over-24-mo band)",
                "minAgeMonths": 25
            }
        ],
        "indications": [
            "Toxoplasma gondii for HIV patients"
        ],
        "contraindications": [
            "Treatment",
            "PO once daily Toxoplasma gondii for HIV patients"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.874 (Atovaquone monograph)"
    },
    {
        "id": "fx-azathioprine",
        "name": "Azathioprine",
        "category": "immunosuppressant",
        "doses": [
            {
                "route": "IV",
                "frequency": "Once daily",
                "notes": "Initial 3-5 mg/kg/day IV/PO once daily; maintenance 1-3 mg/kg/day (Harriet Lane 24e p.876). Daily amount given once daily.",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 3,
                "max": 5,
                "doseBasis": "per-day",
                "label": "PER DAY — child/adult initial dose, once daily (HL) (age: at least 1 yr)",
                "minAgeMonths": 12
            }
        ],
        "indications": ["Immunosuppression — transplant rejection prophylaxis and autoimmune disease"],
        "contraindications": [],
        "formulations": [
            "Oral suspension: 50 mg/mL",
            "Tabs: Imuran and generics: 50 mg (scored) Azasan and generics: 75, 100 mg (scored)"
        ],
        "monitoring": [
            "Monitor CBC, platelets, total bilirubin, alkaline phosphatase, BUN, and creatinine"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.876 (Azathioprine monograph)"
    },
    {
        "id": "fx-azelastine",
        "name": "Azelastine",
        "category": "antihistamine",
        "doses": [
            {
                "route": "Intranasal",
                "notes": "137 mcg per spray Intranasal, 1 spray in each nostril twice daily (age-banded). Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mcg",
                "perKg": false,
                "value": 137,
                "doseBasis": "non-calculable",
                "label": "Nasal spray — sprays per nostril by age (see notes)",
                "calculable": false
            },
            {
                "route": "Intranasal",
                "notes": "205.5 mcg per spray Intranasal, 1 spray in each nostril twice daily (age-banded). Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mcg",
                "perKg": false,
                "value": 205.5,
                "doseBasis": "non-calculable",
                "label": "Nasal spray — sprays per nostril by age (see notes)",
                "calculable": false
            }
        ],
        "indications": ["Allergic rhinitis (nasal spray rows)", "Allergic conjunctivitis (ophthalmic form in monograph)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.877 (Azelastine monograph)"
    },
    {
        "id": "fx-azelastine-and-fluticasone",
        "name": "Azelastine and Fluticasone",
        "category": "steroid",
        "doses": [
            {
                "unit": "spray",
                "perKg": false,
                "calculable": false,
                "route": "Intranasal",
                "frequency": "Twice daily",
                "label": "Seasonal allergic rhinitis nasal spray — child over 6 yr/adolescent/adult, 1 spray each nostril BID (HL)",
                "notes": "HL Dymista seasonal allergic rhinitis, child over 6 yr/adolescent/adult: 1 spray in each nostril BID (Harriet Lane 24e p.878). Never IV and not weight-based.",
                "doseBasis": "non-calculable"
            }
        ],
        "indications": [
            "Seasonal allergic rhinitis"
        ],
        "contraindications": [],
        "formulations": [
            "Oral suspension: 100 mg/5 mL (15 mL), 200 mg/5 mL (15, 22.5, 30 mL); see remarks Oral powder (sachet): 1 g (3s)"
        ],
        "monitoring": [
            "Monitor growth velocity in children with prolonged use"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.878 (Azelastine and Fluticasone monograph)"
    },
    {
        "id": "fx-aztreonam",
        "name": "Aztreonam",
        "category": "respiratory",
        "doses": [
            {
                "route": "IV",
                "notes": "HL neonatal aztreonam 30 mg/kg/dose IV/IM with interval by gestational/postnatal age table; higher doses may be needed for meningitis (p.880). Select the table band before prescribing.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 30,
                "doseBasis": "non-calculable",
                "label": "PER DOSE — neonate 1 mo and under, interval by age/weight table (see notes; not calculable from one row)",
                "calculable": false,
                "maxAgeMonths": 1
            },
            {
                "route": "IV/IM",
                "frequency": "Every 6-8 hours",
                "notes": "Daily total — NOT a single dose. 90–120 mg/kg/day IV, Every 6-8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child max 2 g/dose and 8 g/day; cystic fibrosis dosing is higher and indication-specific (p.880).",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 90,
                "max": 120,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 12 mo and over, IV/IM divided Q6-8 hr (HL 'child'; NOT a single dose)",
                "minAgeMonths": 12,
                "maxDailyDose_num": 8000,
                "maxSingleDose_num": 2000,
                "maxDose": "8000 mg/day"
            },
            {
                "route": "Nebulized",
                "frequency": "Three times daily",
                "notes": "75 mg Nebulized, Three times daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 75,
                "doseBasis": "fixed",
                "label": "Nebulized (CF) — age 7 yr and over",
                "minAgeMonths": 84
            }
        ],
        "indications": ["Bacterial infections (susceptible Gram-negative organisms)", "Cystic fibrosis pulmonary infection (nebulized row)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.880 (Aztreonam monograph)"
    },
    {
        "id": "fx-bacitracin-polymyxin-b",
        "name": "Bacitracin / Polymyxin B",
        "category": "antibiotic",
        "doses": [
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
        "indications": [
            "BACITRACIN",
            "POLYMYXIN B"
        ],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.881 (Bacitracin ± polymyxin b monograph)"
    },
    {
        "id": "fx-benzoyl-peroxide",
        "name": "Benzoyl Peroxide",
        "category": "dermatologic",
        "doses": [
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
        "indications": ["Acne vulgaris (topical)"],
        "contraindications": [
            "known history of hypersensitivity to product\u2019s components (benzoyl peroxide, clindamycin, or erythromycin)"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.884 (Benzoyl Peroxide monograph)"
    },
    {
        "id": "fx-benztropine-mesylate",
        "name": "Benztropine Mesylate",
        "category": "psychiatric",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily to twice daily",
                "notes": "Over 3 yr: 0.02-0.05 mg/kg/dose PO once daily-BID (Harriet Lane 24e p.885); HL adult dose 1-4 mg/dose — 4 mg/dose cap on this row is DERIVED from the HL adult range as a safety ceiling, not an HL paediatric maximum. Avoid in young children per monograph caution.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.02,
                "max": 0.05,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child over 3 yr, oral (HL)", "maxSingleDose_num": 4,
                "minAgeMonths": 36,
                "minAgeExclusive": true
            },
            {
                "route": "IM/IV",
                "notes": "Acute dystonia: child 0.02 mg/kg/dose IM/IV once, max 1 mg/dose (Harriet Lane 24e p.885). Not an oral maintenance dose.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 0.02,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child acute dystonic reaction, IM/IV single dose (HL; route corrected) (age: at least 3 yr)",
                "minAgeMonths": 36,
                "maxSingleDose_num": 1,
                "frequency": "Single dose"
            }
        ],
        "indications": ["Drug-induced dystonic reactions", "Parkinsonism (anticholinergic)"],
        "contraindications": [
            "Myasthenia gravis, gi/gu obstruction, untreated narrow-angle glaucoma",
            "Peptic ulcer"
        ],
        "formulations": [
            "Injection: 1 mg/mL (2 mL)"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.885 (Benztropine Mesylate monograph)"
    },
    {
        "id": "fx-betamethasone",
        "name": "Betamethasone",
        "category": "steroid",
        "doses": [
            {
                "route": "IM",
                "frequency": "Every 6-12 hours",
                "notes": "Daily total — NOT a single dose. 0.0175–0.125 mg/kg/day IM, Every 6-12 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child figure is IM, not oral; structured 9 mg/day cap is the HL adolescent/adult IM ceiling 0.6-9 mg/day applied as a safety ceiling (Harriet Lane 24e p.886).",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 0.0175,
                "max": 0.125,
                "doseBasis": "per-day",
                "maxDailyDose_num": 9, "maxDose": "9 mg/day",
                "label": "DAILY TOTAL — child 12 mo and over, IM divided Q6-12 hr (HL 'child'; NOT oral, NOT a single dose)",
                "minAgeMonths": 12
            }
        ],
        "indications": [
            "Anti-inflammatory",
            "Valerate and dipropionate forms"
        ],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.886 (Betamethasone monograph)"
    },
    {
        "id": "fx-bismuth-subsalicylate",
        "name": "Bismuth Subsalicylate",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 30 min to 1 hr PRN, max 8 doses/24 hr",
                "maxDailyDose_num": 4192, "maxDose": "4192 mg/day",
                "notes": "HL travellers' diarrhoea Q30 min to 1 hr PRN, max 8 doses/24 hr (derived daily ceiling 8 x 524 = 4192 mg/day). 524 mg PO per dose at 12 yr and over (younger bands: 3-5 yr 87.3 mg, 6-8 yr 174.7 mg, 9-11 yr 262 mg), max 8 doses/day. Salicylate — avoid with viral illness (Reye risk). Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 524,
                "doseBasis": "fixed",
                "label": "Travellers' diarrhoea — 12 yr and over",
                "minAgeMonths": 144
            },
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "Per dose = half of 8 mg/kg/day divided BID x 10-14 days as part of combination therapy; salicylate - avoid with viral illness (Harriet Lane 24e p.888).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 4,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child H. pylori combination therapy (half of 8 mg/kg/day divided BID) (age: at least 1 yr)", "maxDailyDosePerKg_num": 8,
                "minAgeMonths": 12
            }
        ],
        "indications": ["Travellers' diarrhoea / upset stomach", "Helicobacter pylori combination therapy (row in this entry)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.888 (Bismuth Subsalicylate monograph)"
    },
    {
        "id": "fx-bosentan",
        "name": "Bosentan",
        "category": "cardiovascular",
        "doses": [
            {
                "unit": "mg",
                "perKg": false,
                "calculable": false,
                "route": "Oral",
                "frequency": "Twice daily",
                "label": "Weight-banded PAH dosing \u2014 not a fixed dose",
                "notes": "Paediatric pulmonary arterial hypertension dosing is weight-banded and starts lower in small children; 62.5 mg twice daily is not a universal paediatric dose. Use the current label/HL weight bands. Hepatotoxicity and teratogenicity precautions apply.",
                "doseBasis": "non-calculable"
            }
        ],
        "indications": ["Pulmonary arterial hypertension"],
        "contraindications": [
            "Women who are or may become pregnant",
            "With concurrent use of cyclosporine (increases bosentan concentrations) or glyburide (increases risk for hepatotoxicity)"
        ],
        "formulations": [
            "Tabs: 62.5, 125 mg Dispersible tabs (to be dissolved in water to make an oral suspension): Tracleer: 32 mg (scored); contains aspartame"
        ],
        "monitoring": [
            "Aminotransferase levels Q2 wk (if aminotransferase levels return to pretreatment levels, continue with most recent dosage or 62",
            "Aminotransferase at least Q2 wk"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.889 (Bosentan monograph)",
        "highAlert": true
    },
    {
        "id": "fx-budesonide-and-formoterol",
        "name": "Budesonide and Formoterol",
        "category": "respiratory",
        "doses": [
            {
                "route": "Inhaled",
                "frequency": "Twice daily",
                "notes": "Budesonide component dose Inhaled; combination inhaler strength/age band per product. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mcg",
                "perKg": false,
                "value": 80,
                "doseBasis": "non-calculable",
                "calculable": false,
                "label": "Combination inhaler — strength/age band per product (see notes)"
            },
            {
                "route": "Inhaled",
                "frequency": "Once daily",
                "notes": "Budesonide component dose Inhaled; combination inhaler strength/age band per product. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mcg",
                "perKg": false,
                "value": 160,
                "doseBasis": "non-calculable",
                "calculable": false,
                "label": "Combination inhaler — strength/age band per product (see notes)"
            }
        ],
        "indications": ["Asthma maintenance (inhaled corticosteroid + long-acting beta-agonist)", "COPD maintenance (monograph use)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.892 (Budesonide and Formoterol monograph)"
    },
    {
        "id": "fx-bumetanide",
        "name": "Bumetanide",
        "category": "diuretic",
        "doses": [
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
        "indications": ["Oedema (loop diuretic)", "Hypertension (monograph use)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 0.5, 1, 2 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.893 (Bumetanide monograph)"
    },
    {
        "id": "fx-butorphanol",
        "name": "Butorphanol",
        "category": "analgesic",
        "doses": [
            {
                "route": "IV",
                "frequency": "Every 3-4 hours",
                "notes": "Child 0.01-0.02 mg/kg/dose IV Q3-4 hr PRN, max 2 mg/dose (Harriet Lane 24e p.894).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.01,
                "max": 0.02,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child (limited data), IV analgesia (HL) (age: at least 1 yr)",
                "minAgeMonths": 12,
                "maxSingleDose_num": 2
            }
        ],
        "indications": ["Moderate-to-severe pain (opioid analgesia)"],
        "contraindications": [
            "patients hypersensitive to benzethonium chloride"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.894 (Butorphanol monograph)"
    },
    {
        "id": "fx-caffeine-citrate",
        "name": "Caffeine Citrate",
        "category": "respiratory",
        "doses": [
            {
                "min": 20,
                "max": 25,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "IV/Oral",
                "frequency": "Once (loading)",
                "label": "Apnoea of prematurity — loading (caffeine citrate) (age: at least birth and under 12 mo)",
                "notes": "Loading 20–25 mg/kg caffeine citrate IV/PO once. Doses are in mg, not mcg. Neonatal/infant apnoea-of-prematurity dosing only — gated to under 12 months and up to 10 kg in this app; specialist use outside that population must not use this row. Doses are mg of caffeine citrate (20 mg citrate = 10 mg base).",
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
                "notes": "Maintenance 5–10 mg/kg caffeine citrate IV/PO once daily, starting about 24 hours after loading. Doses are in mg, not mcg. Neonatal/infant apnoea-of-prematurity dosing only — gated to under 12 months and up to 10 kg in this app; specialist use outside that population must not use this row. Doses are mg of caffeine citrate (20 mg citrate = 10 mg base).",
                "doseBasis": "per-dose",
                "minAgeMonths": 0,
                "maxAgeMonths": 12, "maxAgeExclusive": true,
                "maxWeightKg": 10
            }
        ],
        "indications": ["Apnoea of prematurity"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Serum concentration to prevent toxicity"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.895 (Caffeine Citrate monograph)"
    },
    {
        "id": "fx-calcitriol",
        "name": "Calcitriol",
        "category": "vitamin",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "HL hypoparathyroidism, child over 1 yr and adult: initial dose 0.25 mcg/dose PO once daily; may increase by 0.25 mcg/day at 2-4 week intervals (p.895). Maintenance bands differ by age (1-5 yr 0.25-0.75 mcg/day; over 5 yr 0.5-2 mcg/day; under 1 yr 0.02-0.06 mcg/kg/day, limited data). Monitor calcium/phosphorus. Not for 25-OH vitamin D deficiency.",
                "unit": "mcg/dose",
                "perKg": false,
                "value": 0.25,
                "doseBasis": "fixed",
                "label": "Hypoparathyroidism initial dose — child over 1 yr (not at exactly 12 mo; HL)", "minAgeMonths": 12, "minAgeExclusive": true
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "HL hypoparathyroidism maintenance 1-5 yr: 0.25-0.75 mcg/dose PO once daily (Harriet Lane 24e p.895). At exactly 12 mo this maintenance row applies; the initial-dose row is for over 1 yr.",
                "unit": "mcg/dose",
                "perKg": false,
                "min": 0.25,
                "max": 0.75,
                "doseBasis": "fixed",
                "label": "Hypoparathyroidism maintenance — 12 mo to 60 mo inclusive (HL 1-5 yr band)",
                "minAgeMonths": 12, "maxAgeMonths": 60
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "HL hypoparathyroidism maintenance under 1 yr (limited data): 0.02-0.06 mcg/kg/dose PO once daily; older children use fixed mcg doses (Harriet Lane 24e p.895).",
                "unit": "mcg/kg/dose",
                "perKg": true,
                "min": 0.02,
                "max": 0.06,
                "doseBasis": "per-dose",
                "label": "PER DOSE — neonate/infant under 1 yr hypoparathyroidism maintenance (HL under 1 yr, limited data)",
                "maxAgeMonths": 12,
                "maxAgeExclusive": true
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "HL hypoparathyroidism maintenance over 5 yr and adult: 0.5-2 mcg/dose PO once daily, titrated at 2-4 week intervals; monitor calcium/phosphorus (Harriet Lane 24e p.895). Not for 25-OH vitamin D deficiency.",
                "unit": "mcg/dose",
                "perKg": false,
                "min": 0.5,
                "max": 2,
                "doseBasis": "fixed",
                "label": "Hypoparathyroidism maintenance range — over 5 yr, from over 60 mo (HL; exactly 60 mo uses the 1-5 yr row; titrate)", "minAgeMonths": 60, "minAgeExclusive": true
            }
        ],
        "indications": ["Hypoparathyroidism", "Renal osteodystrophy / secondary hyperparathyroidism (monograph uses)"],
        "contraindications": [
            "patients with hypercalcemia or vitamin D toxicity"
        ],
        "formulations": [],
        "monitoring": [
            "Monitor serum calcium and phosphorus, and parathyroid hormone (PTH) in dialysis patients"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.895 (Calcitriol monograph)"
    },
    {
        "id": "fx-calcium-acetate",
        "name": "Calcium Acetate",
        "category": "vitamin",
        "doses": [
            {
                "route": "Oral",
                "notes": "667\u20131000 mg Oral with each meal to start (child/adolescent phosphate binder); titrate to phosphorus and calcium limits. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded \u2014 confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "min": 667,
                "max": 1000,
                "doseBasis": "non-calculable",
                "frequency": "With each meal",
                "label": "Phosphate binder \u2014 start dose with each meal, titrate \u2014 population band not encoded, see notes",
                "calculable": false
            }
        ],
        "indications": ["Hyperphosphataemia — phosphate binder with meals", "Calcium supplementation"],
        "contraindications": [
            "ventricular fibrillation"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.896 (Calcium Acetate monograph)"
    },
    {
        "id": "fx-calcium-carbonate",
        "name": "Calcium Carbonate",
        "category": "vitamin",
        "doses": [
            {
                "route": "Oral",
                "notes": "Antacid (as calcium carbonate): 2-5 yr and at least 10.9 kg: 400 mg/dose, max 1200 mg/day; 6-11 yr: 800 mg/dose, max 2400 mg/day; over 11 yr: 1000-3000 mg/dose, max 7500 mg/day. Hypocalcaemia dosing is by elemental calcium, weight-based. Select the band — a single fixed figure does not fit all ages. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 1250,
                "doseBasis": "non-calculable",
                "label": "Antacid/supplement — age-banded, see notes",
                "calculable": false
            },
            {
                "route": "Oral",
                "notes": "Antacid (as calcium carbonate): 2-5 yr and at least 10.9 kg: 400 mg/dose, max 1200 mg/day; 6-11 yr: 800 mg/dose, max 2400 mg/day; over 11 yr: 1000-3000 mg/dose, max 7500 mg/day. Hypocalcaemia dosing is by elemental calcium, weight-based. Select the band — a single fixed figure does not fit all ages. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 400,
                "doseBasis": "non-calculable",
                "label": "Antacid/supplement — age-banded, see notes",
                "calculable": false
            }
        ],
        "indications": ["Antacid", "Calcium supplementation"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.896 (Calcium Carbonate monograph)"
    },
    {
        "id": "fx-calcium-citrate",
        "name": "Calcium Citrate",
        "category": "vitamin",
        "doses": [
                {
                    "route": "Oral",
                    "frequency": "Every 4-6 hours",
                    "notes": "Daily total — NOT a single dose. 50–150 mg/kg/day Oral, Every 4-6 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                    "maxDose": "1 g/day",
                    "unit": "mg/kg/day",
                    "perKg": true,
                    "min": 50,
                    "max": 150,
                    "maxDailyDose_num": 1000,
                    "adultMaxDose_num": 1000,
                    "doseBasis": "per-day",
                    "label": "DAILY TOTAL — neonate 1 mo and under, oral divided Q4-6 hr (NOT a single dose)",
                    "maxAgeMonths": 1
                },
                {
                    "route": "Oral",
                    "frequency": "Four times daily",
                    "notes": "HL hypocalcaemia child: 45-65 mg/kg/day elemental calcium PO divided QID; adult 1-2 g/day divided BID-TID — capped here at the adult 2 g/day (500 mg/dose at QID division). Doses are elemental calcium, not salt weight (Harriet Lane 24e p.898).",
                    "unit": "mg/kg/dose",
                    "perKg": true,
                    "min": 11.25,
                    "max": 16.25,
                    "doseBasis": "per-dose",
                    "label": "PER DOSE — child over 1 mo, hypocalcaemia (quarter of 45-65 mg/kg/day elemental calcium divided QID; adult max 2 g/day; neonate: row above)",
                    "minAgeMonths": 1,
                    "minAgeExclusive": true,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true,
                    "maxSingleDose_num": 500,
                    "maxDailyDose_num": 2000,
                    "maxDose": "2000 mg/day"
                }
            ],
        "indications": [
            "Hypocalcemia"
        ],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.898 (Calcium Citrate monograph)"
    },
    {
        "id": "fx-cannabidiol",
        "name": "Cannabidiol",
        "category": "antiepileptic",
        "doses": [
            {
                "value": 2.5,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "Oral",
                "frequency": "Twice daily",
                "maxDailyDosePerKg_num": 20, "maxDose": "20 mg/kg/day", "label": "PER DOSE — child 2 yr and over, starting dose Lennox-Gastaut/Dravet (HL)",
                "minAgeMonths": 24,
                "notes": "Start 2.5 mg/kg/dose PO twice daily for 1 week, then increase to maintenance as tolerated.",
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
                "notes": "Usual maintenance 5 mg/kg/dose PO twice daily; further titration to a maximum of 10 mg/kg/dose twice daily is indication-dependent and specialist-led.",
                "doseBasis": "per-dose"
            }
        ,
{"min": 10, "max": 20, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Twice daily (divided BID)", "doseBasis": "per-day", "label": "DAILY TOTAL \u2014 child 2 yr and over, titration above usual maintenance to HL maximum (HL; NOT a starting dose; NOT a single dose)", "minAgeMonths": 24, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 20, "maxDose": "20 mg/kg/day", "notes": "HL: after usual maintenance 5 mg/kg/dose BID (10 mg/kg/day), dose may increase after 1 wk at weekly increments of 2.5 mg/kg/dose BID (5 mg/kg/day) up to max 20 mg/kg/day; rapid titration 10 to 20 mg/kg/day no more often than Q48 hr (p.900). Range is the titration span, not a starting dose."},
{"value": 1.25, "unit": "mg/kg/dose", "perKg": true, "route": "Oral", "frequency": "Twice daily (hepatic impairment, initial)", "doseBasis": "per-dose", "label": "PER DOSE \u2014 child 2 yr and over, moderate hepatic impairment (Child-Pugh B) INITIAL dose (HL)", "minAgeMonths": 24, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 10, "maxDose": "10 mg/kg/day", "notes": "HL hepatic table, moderate (Child-Pugh B): initial 1.25 mg/kg/dose BID, maintenance 2.5 mg/kg/dose BID, maximum 5 mg/kg/dose BID (10 mg/kg/day); slower titration suggested (p.900)."},
{"value": 2.5, "unit": "mg/kg/dose", "perKg": true, "route": "Oral", "frequency": "Twice daily (hepatic impairment, maintenance)", "doseBasis": "per-dose", "label": "PER DOSE \u2014 child 2 yr and over, moderate hepatic impairment (Child-Pugh B) maintenance (HL; max 5 mg/kg/dose BID)", "minAgeMonths": 24, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 10, "maxDose": "10 mg/kg/day", "notes": "HL hepatic table, moderate (Child-Pugh B): maintenance 2.5 mg/kg/dose BID, maximum 5 mg/kg/dose BID (p.900)."},
{"value": 0.5, "unit": "mg/kg/dose", "perKg": true, "route": "Oral", "frequency": "Twice daily (hepatic impairment, initial)", "doseBasis": "per-dose", "label": "PER DOSE \u2014 child 2 yr and over, severe hepatic impairment (Child-Pugh C) INITIAL dose (HL)", "minAgeMonths": 24, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 4, "maxDose": "4 mg/kg/day", "notes": "HL hepatic table, severe (Child-Pugh C): initial 0.5 mg/kg/dose BID, maintenance 1 mg/kg/dose BID, maximum 2 mg/kg/dose BID (4 mg/kg/day); slower titration suggested (p.900)."},
{"value": 1, "unit": "mg/kg/dose", "perKg": true, "route": "Oral", "frequency": "Twice daily (hepatic impairment, maintenance)", "doseBasis": "per-dose", "label": "PER DOSE \u2014 child 2 yr and over, severe hepatic impairment (Child-Pugh C) maintenance (HL; max 2 mg/kg/dose BID)", "minAgeMonths": 24, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 4, "maxDose": "4 mg/kg/day", "notes": "HL hepatic table, severe (Child-Pugh C): maintenance 1 mg/kg/dose BID, maximum 2 mg/kg/dose BID (p.900)."}
],
        "indications": ["Lennox-Gastaut syndrome seizures", "Dravet syndrome seizures"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Monitor ALT, AST, and total bilirubin at baseline and 1, 3, and 6 mo initially and periodically thereafter"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.900 (Cannabidiol monograph)"
    },
    {
        "id": "fx-carbamide-peroxide",
        "name": "Carbamide Peroxide",
        "category": "dermatologic",
        "doses": [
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
        "indications": ["Cerumen (earwax) softening/removal", "Oral analgesia (topical forms in monograph)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.903 (Carbamide Peroxide monograph)"
    },
    {
        "id": "fx-carbinoxamine",
        "name": "Carbinoxamine",
        "category": "antihistamine",
        "doses": [
{"route": "Oral (immediate-release)", "frequency": "Three to four times daily (TID-QID)", "unit": "mg/kg/day", "perKg": true, "min": 0.2, "max": 0.4, "doseBasis": "per-day", "label": "DAILY TOTAL — child 2-5 yr immediate-release, divided TID-QID (HL; age alternative 1-2 mg/dose TID-QID; NOT a single dose)", "minAgeMonths": 24, "maxAgeMonths": 72, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 0.4, "notes": "HL immediate-release child 0.2-0.4 mg/kg/24 hr PO divided TID-QID; alternative dosing by age 2-5 yr is 1-2 mg TID-QID, and the total must not exceed 0.4 mg/kg/24 hr (structured ceiling on this row) (Harriet Lane 24e p.903). Daily total, not a single dose. FDA does not recommend URI use under 2 yr."},
{"route": "Oral (immediate-release)", "frequency": "Three to four times daily (TID-QID)", "unit": "mg/kg/day", "perKg": true, "min": 0.2, "max": 0.4, "doseBasis": "per-day", "label": "DAILY TOTAL — child 6-11 yr immediate-release, divided TID-QID (HL; age alternative 2-4 mg/dose TID-QID; NOT a single dose)", "minAgeMonths": 72, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 0.4, "notes": "HL immediate-release child 0.2-0.4 mg/kg/24 hr PO divided TID-QID; alternative dosing by age 6-11 yr is 2-4 mg TID-QID, and the total must not exceed 0.4 mg/kg/24 hr (structured ceiling on this row) (Harriet Lane 24e p.903). A heavy child's weight-based per-dose figure can exceed the 4 mg age-alternative dose while staying within 0.4 mg/kg/day - both figures are stated here so the prescriber can choose. Daily total, not a single dose."},
{"route": "Oral (extended-release suspension, Karbinal ER)", "frequency": "Every 12 hours", "unit": "mg", "perKg": false, "min": 3, "max": 4, "doseBasis": "fixed", "label": "Extended-release (Karbinal ER) — child 2-3 yr, Q12 hr (HL band; 0.4 mg/kg/day ceiling applies)", "maxSingleDose_num": 4, "maxDailyDose_num": 8, "minAgeMonths": 24, "maxAgeMonths": 48, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 0.4, "notes": "HL extended-release oral suspension 2-3 yr: 3-4 mg Q12 hr (approximately 0.2-0.4 mg/kg/24 hr) (Harriet Lane 24e p.903). The 0.4 mg/kg/day ceiling is structured on this row and limits the band in a light child. Contraindicated under 2 yr."},
{"route": "Oral (extended-release suspension, Karbinal ER)", "frequency": "Every 12 hours", "unit": "mg", "perKg": false, "min": 3, "max": 8, "doseBasis": "fixed", "label": "Extended-release (Karbinal ER) — child 4-5 yr, Q12 hr (HL band; 0.4 mg/kg/day ceiling applies)", "maxSingleDose_num": 8, "maxDailyDose_num": 16, "minAgeMonths": 48, "maxAgeMonths": 72, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 0.4, "notes": "HL extended-release oral suspension 4-5 yr: 3-8 mg Q12 hr (approximately 0.2-0.4 mg/kg/24 hr) (Harriet Lane 24e p.903). The 0.4 mg/kg/day ceiling is structured on this row and limits the band in a light child."},
{"route": "Oral (extended-release suspension, Karbinal ER)", "frequency": "Every 12 hours", "unit": "mg", "perKg": false, "min": 6, "max": 12, "doseBasis": "fixed", "label": "Extended-release (Karbinal ER) — child 6-11 yr, Q12 hr (HL band; 0.4 mg/kg/day ceiling applies)", "maxSingleDose_num": 12, "maxDailyDose_num": 24, "minAgeMonths": 72, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 0.4, "notes": "HL extended-release oral suspension 6-11 yr: 6-12 mg Q12 hr (approximately 0.2-0.4 mg/kg/24 hr) (Harriet Lane 24e p.903). The 0.4 mg/kg/day ceiling is structured on this row and limits the band in a light child."},
{"route": "Oral (immediate-release)", "frequency": "Three to four times daily (TID-QID)", "unit": "mg", "perKg": false, "min": 4, "max": 8, "doseBasis": "fixed", "label": "Immediate-release — adolescent/adult 12 yr and over, TID-QID (HL; 0.4 mg/kg/day ceiling applies)", "maxSingleDose_num": 8, "maxDailyDose_num": 32, "minAgeMonths": 144, "maxDailyDosePerKg_num": 0.4, "notes": "HL immediate-release 12 yr and over: 4-8 mg TID-QID, and the child dosing ceiling of 0.4 mg/kg/24 hr still governs - it is structured on this row, so at 40 kg the headline is limited to 16 mg/day in total (Harriet Lane 24e p.903). At QID the per-dose amount must be lower than at TID to stay within the daily ceiling. This is NOT the extended-release Q12 hr figure."},
{"route": "Oral (extended-release suspension, Karbinal ER)", "frequency": "Every 12 hours", "unit": "mg", "perKg": false, "min": 6, "max": 16, "doseBasis": "fixed", "label": "Extended-release (Karbinal ER) — adolescent/adult 12 yr and over, Q12 hr (HL; 0.4 mg/kg/day ceiling applies)", "maxSingleDose_num": 16, "maxDailyDose_num": 32, "minAgeMonths": 144, "maxDailyDosePerKg_num": 0.4, "notes": "HL extended-release oral suspension 12 yr and over: 6-16 mg Q12 hr, with the 0.4 mg/kg/24 hr ceiling structured on this row - at 40 kg the total is limited to 16 mg/day, i.e. 8 mg Q12 hr (Harriet Lane 24e p.903). Extended-release only - immediate-release is 4-8 mg TID-QID."}
],
        "indications": ["Antihistamine \u2014 immediate-release and extended-release oral rows (HL class; not for URI under 2 yr)"],
        "contraindications": [
            "acute asthma, with other ethanolamine antihistamines (hypersensitivity), MAO inhibitors (prolongs and intensifies anticholinergic effects), severe hypertension, narrow-angle glaucoma, severe coronary artery disease, and urinary retention"
        ],
        "formulations": [
            "Karbinal ER, RyVent, and many generics Antihistamine C 3 No No No Immediate-release dosage forms: Oral liquid: 4 mg/5 mL (118 mL); may contain propylene glycol"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.903 (Carbinoxamine monograph)"
    },
    {
        "id": "fx-carnitine",
        "name": "Carnitine",
        "category": "vitamin",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 8-12 hours",
                "notes": "Daily total — NOT a single dose. 50–100 mg/kg/day Oral, Every 8-12 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child oral; adult max 3 g/day applied as ceiling (p.904).",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 50,
                "max": 100,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 12 mo and over, oral divided Q8-12 hr (HL 'child'; NOT a single dose)",
                "minAgeMonths": 12,
                "maxDailyDose_num": 3000,
                "maxDose": "3000 mg/day"
            },
            {
                "route": "IV",
                "frequency": "Loading dose once (see notes)",
                "notes": "IV loading 50-100 mg/kg once; maintenance 50-100 mg/kg/day divided Q4-6 hr or as infusion (Harriet Lane 24e p.904). Do not repeat the loading figure Q4-6 hr.",
                "unit": "mg/kg",
                "perKg": true,
                "min": 50,
                "max": 100,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child IV loading dose (HL; maintenance is a per-day amount divided Q4-6 hr; HL states no mg maximum — no structured cap) (age: at least 1 mo)",
                "minAgeMonths": 1
            }
        ],
        "indications": ["Primary carnitine deficiency", "Secondary carnitine deficiency (specialist)"],
        "contraindications": [],
        "formulations": [
            "Tabs (Carnitor and generics): 330 mg",
            "Oral solution: 100 mg/mL (118 mL); contains methylparabens and propylparabens; Carnitor SF is a sugar-free product"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.904 (Carnitine monograph)"
    },
    {
        "id": "fx-carvedilol",
        "name": "Carvedilol",
        "category": "cardiovascular",
        "doses": [
                {
                    "route": "Oral",
                    "frequency": "Every 12 hours (every 8 hours if under 4 yr)",
                    "notes": "Start 0.1 mg/kg/day divided Q12 hr (Q8 hr if under 4 yr), double every 2 wk to 0.8-1 mg/kg/day divided Q12 hr (Q8 hr if under 4 yr, so each dose is one third of the daily total, not the half shown here); this row is the titrated per-dose amount for Q12 hr division (Harriet Lane 24e p.905). At 62.5 kg and over HL uses fixed dosing (start 3.125 mg BID, titrate to 25 mg BID; 25 mg TID may be needed over 75 kg) — this per-kg row stops under 62.5 kg.",
                    "unit": "mg/kg/dose",
                    "perKg": true,
                    "min": 0.4,
                    "max": 0.5,
                    "doseBasis": "per-dose",
                    "maxDailyDosePerKg_num": 1, "maxDailyDose_num": 50, "maxDose": "50 mg/day", "label": "PER DOSE — infant/child/adolescent 1 mo and over and under 62.5 kg, heart failure titrated dose (half of 0.8-1 mg/kg/day divided Q12 hr; under 4 yr divide Q8 hr — one third per dose)",
                    "minAgeMonths": 1,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": false,
                    "maxWeightKg": 62.5,
                    "maxWeightExclusive": true
                },
                {
                    "route": "Oral",
                    "frequency": "Twice daily",
                    "notes": "3.125 mg Oral, Twice daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                    "unit": "mg",
                    "perKg": false,
                    "value": 3.125,
                    "doseBasis": "non-calculable",
                    "label": "Heart failure starting dose — weight/age titration, specialist (see notes)",
                    "calculable": false
                }
            ],
        "indications": [
            "BID Extended-release capsules",
            "Hypertension"
        ],
        "contraindications": [
            "asthma or related bronchospastic disease, sick sinus syndrome, 2nd- or 3rd-degree heart block, severe bradycardia, cardiogenic shock, decompensated cardiac failure requiring IV inotropic therapy, and severe hepatic impairment (Child-Pugh class C)"
        ],
        "formulations": [
            "Tabs (Coreg and generics): 3.125, 6.25, 12.5, 25 mg Extended-release caps (Coreg CR and generics): 10, 20, 40, 80 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.905 (Carvedilol monograph)"
    },
    {
        "id": "fx-cefadroxil",
        "name": "Cefadroxil",
        "category": "antibiotic",
        "doses": [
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
                "notes": "Daily total 30 mg/kg/day PO divided every 12 hours (maximum 2 g/day; pharyngitis maximum 1 g/day). This is a daily total, not a single dose.",
                "adultMaxDose_num": 2000,
                "doseBasis": "per-day"
            }
        ],
        "indications": ["Skin/soft-tissue infection and cystitis (susceptible organisms)"],
        "contraindications": [],
        "formulations": [
            "Oral suspension: 250 mg/5 mL (100 mL), 500 mg/5 mL (75, 100 mL)"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.907 (Cefadroxil monograph)"
    },
    {
        "id": "fx-cefazolin",
        "name": "Cefazolin",
        "category": "antibiotic",
        "doses": [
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
                "notes": "Daily total 25\u2013100 mg/kg/day IV/IM divided every 6\u20138 hours (maximum 6 g/day). This is a daily total, not a single dose.",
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
                "notes": "Daily total 100\u2013150 mg/kg/day IV/IM divided every 6\u20138 hours for severe infection (maximum 12 g/day). Neonatal dosing depends on weight and postnatal age \u2014 use neonatal formulary table.",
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
        "indications": ["Bacterial infections (susceptible organisms)", "Surgical / endocarditis prophylaxis (rows in monograph)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.907 (Cefazolin monograph)"
    },
    {
        "id": "fx-cefdinir",
        "name": "Cefdinir",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 12-24 hours",
                "notes": "Daily total — NOT a single dose. 14 mg/kg/day Oral, Every 12-24 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL 6 mo-12 yr, max 600 mg/day (p.908).",
                "unit": "mg/kg/day",
                "perKg": true,
                "value": 14,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 6 mo to 12 yr, divided Q12-24 hr (HL; NOT a single dose)",
                "minAgeMonths": 6,
                "maxAgeMonths": 156, "maxAgeExclusive": true,
                "maxDailyDose_num": 600,
                "maxDose": "600 mg/day"
            },
            {
                "route": "Oral",
                "frequency": "Every 12-24 hours",
                "notes": "Daily total — NOT a single dose. 600 mg/day Oral, Every 12-24 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg/day",
                "perKg": false,
                "value": 600,
                "doseBasis": "non-calculable",
                "label": "Daily total — NOT a single dose — population band not encoded, see notes",
                "calculable": false
            }
        ],
        "indications": ["Bacterial infections (susceptible organisms)"],
        "contraindications": [],
        "formulations": [
            "Caps: 300 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.908 (Cefdinir monograph)"
    },
    {
        "id": "fx-cefepime",
        "name": "Cefepime",
        "category": "antibiotic",
        "doses": [
            {
                "route": "IV",
                "frequency": "Every 12 hours",
                "notes": "HL neonatal cefepime banded 60-150 mg/kg/day by gestation/weight/PNA and indication (p.908). 30 mg/kg/dose Q12 hr is only one band; select the table band.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 30,
                "doseBasis": "non-calculable",
                "label": "PER DOSE — neonate 1 mo and under, gestation/weight/PNA table (see notes; not calculable from one row)",
                "maxAgeMonths": 1,
                "calculable": false
            },
            {
                "route": "IV",
                "frequency": "Every 8 hours",
                "notes": "Per dose = 150 mg/kg/day divided Q8 hr for meningitis/febrile neutropenia/serious infection; HL max 2 g/single dose or 6 g/day, both structured (Harriet Lane 24e p.908).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 50,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 2 mo and over, meningitis/serious infection (third of 150 mg/kg/day divided Q8 hr; HL max 2 g/dose, 6 g/day)",
                "minAgeMonths": 2,
                "maxSingleDose_num": 2000, "maxDose": "2000 mg/dose",
                "maxDailyDose_num": 6000
            },
            {
                "route": "IV",
                "frequency": "Every 12 hours",
                "notes": "Per dose = 100 mg/kg/day divided Q12 hr, max 4 g/day, from 2 mo (Harriet Lane 24e p.908). Neonatal dosing is table-banded.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 50,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 2 mo and over, standard dose (half of 100 mg/kg/day divided Q12 hr; HL max 4 g/day)",
                "minAgeMonths": 2,
                "maxSingleDose_num": 2000, "maxDose": "2000 mg/dose",
                "maxDailyDose_num": 4000
            }
        ],
        "indications": ["Serious bacterial infections incl. meningitis (susceptible organisms)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.908 (Cefepime monograph)",
        "renalFlag": "caution"
    },
    {
        "id": "fx-cefiderocol",
        "name": "Cefiderocol",
        "category": "antibiotic",
        "doses": [
{"route": "IV", "frequency": "Every 8 hours (infuse over 1 hour)", "unit": "mg/kg/dose", "perKg": true, "value": 30, "doseBasis": "non-calculable", "calculable": false, "label": "Infant under 2 mo, gestation-banded (limited data; not calculable - gestation not an app input)", "notes": "HL infant under 3 mo (limited data, infuse over 1 hr): under 2 mo and under 32 wk gestation 30 mg/kg/dose IV Q8 hr; under 2 mo at/after 32 wk gestation 40 mg/kg/dose Q8 hr (Harriet Lane 24e p.909). Confirm gestation band before prescribing - not calculated here."},
{"route": "IV", "frequency": "Every 8 hours (infuse over 1 hour)", "unit": "mg/kg/dose", "perKg": true, "value": 40, "doseBasis": "non-calculable", "calculable": false, "label": "Infant 2 mo to under 3 mo, gestation-banded (limited data; not calculable - gestation not an app input)", "notes": "HL 2 to under 3 mo (limited data, infuse over 1 hr): under 32 wk gestation 40 mg/kg/dose IV Q8 hr; at/after 32 wk gestation 60 mg/kg/dose Q8 hr (Harriet Lane 24e p.909). The 60 mg/kg/dose figure must NOT be used for a 2-month-old under 32 wk gestation. Confirm gestation before prescribing - not calculated here."},
{"route": "IV", "frequency": "Every 8 hours (infuse over 3 hours)", "unit": "mg/kg/dose", "perKg": true, "value": 60, "doseBasis": "per-dose", "label": "PER DOSE — child 3 mo to under 18 yr, under 34 kg (HL; infuse over 3 hr)", "minAgeMonths": 3, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxWeightKg": 34, "maxWeightExclusive": true, "maxSingleDose_num": 2000, "notes": "HL child 3 mo to under 18 yr, under 34 kg: 60 mg/kg/dose IV Q8 hr infused over 3 hr (dosage being evaluated in trials) (Harriet Lane 24e p.909). At 34 kg and over use the fixed 2 g row. Under 3 mo dosing is gestation-banded (rows above) - never this row. Adjust in renal impairment."},
{"route": "IV", "frequency": "Every 8 hours (infuse over 3 hours)", "unit": "g/dose", "perKg": false, "value": 2, "doseBasis": "fixed", "label": "Fixed dose — child 3 mo to under 18 yr, 34 kg and over (HL; renal adjustment applies)", "minAgeMonths": 3, "maxAgeMonths": 216, "maxAgeExclusive": true, "minWeightKg": 34, "maxSingleDose_num": 2, "maxDose": "2 g/dose", "notes": "HL child 3 mo to under 18 yr: 2 g IV Q8 hr infused over 3 hr at 34 kg and over; under 34 kg use 60 mg/kg/dose Q8 hr (Harriet Lane 24e p.909). The adult eGFR 120-or-over Q6 hr interval is an adult regimen, not this paediatric row. Adjust in renal impairment."}
],
        "indications": ["Complicated bacterial infections (susceptible Gram-negative organisms, specialist)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.909 (Cefiderocol monograph)"
    },
    {
        "id": "fx-cefixime",
        "name": "Cefixime",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 12-24 hours",
                "notes": "Daily total — NOT a single dose. 8 mg/kg/day Oral, Every 12-24 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL infant over 6 mo and child, max 400 mg/day (p.910).",
                "unit": "mg/kg/day",
                "perKg": true,
                "value": 8,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — infant over 6 mo and child, divided Q12-24 hr (HL; NOT a single dose)",
                "minAgeMonths": 6,
                "minAgeExclusive": true,
                "maxDailyDose_num": 400,
                "maxDose": "400 mg/day"
            }
        ],
        "indications": ["Bacterial infections (susceptible organisms)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.910 (Cefixime monograph)"
    },
    {
        "id": "fx-cefotaxime",
        "name": "Cefotaxime",
        "category": "antibiotic",
        "doses": [
            {
                "route": "IV",
                "frequency": "Every 12 hours",
                "notes": "HL neonatal cefotaxime by postnatal age: 100 mg/kg/day divided Q12 hr at 7 days and under, 150 divided Q8 hr over 7 days (meningitis bands higher) (p.911).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 50,
                "doseBasis": "non-calculable",
                "label": "PER DOSE — neonate 1 mo and under, PNA-banded table (see notes; not calculable from one row)",
                "calculable": false,
                "maxAgeMonths": 1
            },
            {
                "route": "IV",
                "frequency": "Every 6-8 hours",
                "notes": "Daily total — NOT a single dose. 150 mg/kg/day IV, Every 8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL infant/child 1 mo-12 yr and under 50 kg 150-200 mg/kg/day, max 12 g/day; meningitis higher; neonatal dosing is PNA-banded (p.911).",
                "unit": "mg/kg/day",
                "perKg": true,
                "value": 150,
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
        "indications": ["Bacterial infections incl. meningitis (susceptible organisms)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.911 (Cefotaxime monograph)",
        "renalFlag": "caution"
    },
    {
        "id": "fx-cefotetan",
        "name": "Cefotetan",
        "category": "antibiotic",
        "doses": [
{"route": "IV", "frequency": "Every 12 hours", "unit": "mg/kg/dose", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — infant/child 1 mo and over, mild/moderate infection IV (half of 60 mg/kg/day divided Q12 hr; HL limited data; max 2 g/dose; HL IV ceiling 6 g/day structured)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 6000, "maxDose": "6000 mg/day", "notes": "HL infant/child mild/moderate infection: 60 mg/kg/day divided Q12 hr (p.911). Route-specific ceiling structured: IV max 6 g/24 hr, IM max 4 g/24 hr (all ages, HL p.912); this IV row enforces 6 g/day.", "maxSingleDose_num": 2000, "value": 30},
{"route": "IM", "frequency": "Every 12 hours", "unit": "mg/kg/dose", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — infant/child 1 mo and over, mild/moderate infection IM (half of 60 mg/kg/day divided Q12 hr; HL limited data; max 2 g/dose; HL IM ceiling 4 g/day structured)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 4000, "maxDose": "4000 mg/day", "notes": "HL infant/child mild/moderate infection: 60 mg/kg/day divided Q12 hr (p.911). Route-specific ceiling structured: IV max 6 g/24 hr, IM max 4 g/24 hr (all ages, HL p.912); this IM row enforces 4 g/day.", "maxSingleDose_num": 2000, "value": 30},
{"route": "IV", "frequency": "Every 12 hours", "unit": "mg/kg/dose", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — infant/child 1 mo and over, severe infection IV (half of 100 mg/kg/day divided Q12 hr; HL limited data; max 3 g/dose; HL IV ceiling 6 g/day structured)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 6000, "maxDose": "6000 mg/day", "notes": "HL infant/child severe infection: 100 mg/kg/day divided Q12 hr (p.911). Route-specific ceiling structured: IV max 6 g/24 hr, IM max 4 g/24 hr (all ages, HL p.912); this IV row enforces 6 g/day.", "maxSingleDose_num": 3000, "value": 50},
{"route": "IM", "frequency": "Every 12 hours", "unit": "mg/kg/dose", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — infant/child 1 mo and over, severe infection IM (half of 100 mg/kg/day divided Q12 hr; HL limited data; max 3 g/dose; HL IM ceiling 4 g/day structured)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 4000, "maxDose": "4000 mg/day", "notes": "HL infant/child severe infection: 100 mg/kg/day divided Q12 hr (p.911). Route-specific ceiling structured: IV max 6 g/24 hr, IM max 4 g/24 hr (all ages, HL p.912); this IM row enforces 4 g/day.", "maxSingleDose_num": 3000, "value": 50},
{"route": "IV", "frequency": "Every 12 hours", "unit": "mg/kg/dose", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — infant/child 1 mo and over, intra-abdominal infection IV (half of 40-80 mg/kg/day divided Q12 hr; HL limited data; HL IV ceiling 6 g/day structured)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 6000, "maxDose": "6000 mg/day", "notes": "HL infant/child intra-abdominal infection: 40-80 mg/kg/day divided Q12 hr (p.911). Route-specific ceiling structured: IV max 6 g/24 hr, IM max 4 g/24 hr (all ages, HL p.912); this IV row enforces 6 g/day.", "min": 20, "max": 40},
{"route": "IM", "frequency": "Every 12 hours", "unit": "mg/kg/dose", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — infant/child 1 mo and over, intra-abdominal infection IM (half of 40-80 mg/kg/day divided Q12 hr; HL limited data; HL IM ceiling 4 g/day structured)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 4000, "maxDose": "4000 mg/day", "notes": "HL infant/child intra-abdominal infection: 40-80 mg/kg/day divided Q12 hr (p.911). Route-specific ceiling structured: IV max 6 g/24 hr, IM max 4 g/24 hr (all ages, HL p.912); this IM row enforces 4 g/day.", "min": 20, "max": 40},
{"route": "IV", "frequency": "Single pre-procedure dose (30-60 min before; may repeat in 6 hr if lengthy)", "unit": "mg/kg/dose", "perKg": true, "value": 40, "doseBasis": "per-dose", "label": "PER DOSE — child surgical prophylaxis, single IV dose (HL; max 2 g/dose) (age: at least 1 yr)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 2000, "maxDose": "2000 mg/dose", "notes": "HL preoperative prophylaxis child: 40 mg/kg/dose (max 2 g/dose) IV 30-60 min before procedure; may repeat in 6 hr if lengthy procedure or excessive blood loss (Harriet Lane 24e p.911)."}
],
        "indications": ["Mild/moderate and severe bacterial infections (IV/IM rows)", "Intra-abdominal infection", "Preoperative prophylaxis (IV row)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.911 (Cefotetan monograph)"
    },
    {
        "id": "fx-cefoxitin",
        "name": "Cefoxitin",
        "category": "antibiotic",
        "doses": [
            {
                "route": "IV/IM",
                "frequency": "Every 12 hours",
                "notes": "HL neonatal cefoxitin: 70 mg/kg/day divided Q12 hr at 7 days and under, 105 divided Q8 hr over 7 days (p.912).",
                "unit": "mg/kg/day",
                "perKg": true,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — neonate 1 mo and under, PNA-banded table (see notes; not calculable from one row)",
                "calculable": false,
                "maxAgeMonths": 1,
                "min": 70,
                "max": 105
            },
            {
                "route": "IV/IM",
                "frequency": "Every 8 hours",
                "notes": "HL neonatal cefoxitin by postnatal age/gestation (p.912).",
                "unit": "mg/kg/day",
                "perKg": true,
                "value": 105,
                "doseBasis": "non-calculable",
                "label": "DAILY TOTAL — neonate 1 mo and under, PNA-banded table (see notes; not calculable from one row)",
                "calculable": false,
                "maxAgeMonths": 1
            },
            {
                "route": "IM/IV",
                "frequency": "Every 6-8 hours",
                "notes": "Daily total — NOT a single dose. 80-100 mg/kg/day IM/IV, Every 6-8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL infant/child mild/moderate 80-100; severe 100-160 mg/kg/day; max all ages 12 g/day (p.912).",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 80,
                "max": 100,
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
        "indications": ["Bacterial infections incl. intra-abdominal / pelvic infection (susceptible organisms)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.912 (Cefoxitin monograph)"
    },
    {
        "id": "fx-cefpodoxime-proxetil",
        "name": "Cefpodoxime Proxetil",
        "category": "antibiotic",
        "doses": [
            {"route": "Oral", "frequency": "Every 12 hours", "notes": "HL 2 mo-11 yr otitis media / acute maxillary sinusitis: 10 mg/kg/day PO divided Q12 hr, max 400 mg/day (p.913). Pharyngitis maximum is 200 mg/day — separate row below.", "unit": "mg/kg/dose", "perKg": true, "value": 5, "doseBasis": "per-dose", "maxDailyDose_num": 400, "label": "PER DOSE — age 2 mo-11 yr, otitis media/sinusitis (HL; max 400 mg/day)", "minAgeMonths": 2, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxSingleDose_num": 200, "maxDose": "400 mg/day"},
            {"route": "Oral", "frequency": "Every 12 hours", "notes": "HL 2 mo-11 yr pharyngitis/tonsillitis: 10 mg/kg/day PO divided Q12 hr, max 200 mg/day (p.913) — half the otitis/sinusitis maximum.", "unit": "mg/kg/dose", "perKg": true, "value": 5, "doseBasis": "per-dose", "maxDailyDose_num": 200, "label": "PER DOSE — age 2 mo-11 yr, pharyngitis/tonsillitis (HL; max 200 mg/day)", "minAgeMonths": 2, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxSingleDose_num": 100, "maxDose": "200 mg/day"},
            {"route": "Oral", "frequency": "Every 12 hours", "notes": "HL 12 yr and over bronchitis exacerbation / community-acquired pneumonia / sinusitis: 400 mg/day PO divided Q12 hr = 200 mg/dose (p.913).", "unit": "mg/dose", "perKg": false, "value": 200, "doseBasis": "fixed", "maxDailyDose_num": 400, "label": "PER DOSE — age 12 yr and over, bronchitis/pneumonia/sinusitis fixed dose (HL; 400 mg/day)", "minAgeMonths": 144, "maxSingleDose_num": 200, "maxDose": "400 mg/day"},
            {"route": "Oral", "frequency": "Every 12 hours", "notes": "HL 12 yr and over pharyngitis/tonsillitis and uncomplicated UTI: 200 mg/day PO divided Q12 hr = 100 mg/dose (p.913).", "unit": "mg/dose", "perKg": false, "value": 100, "doseBasis": "fixed", "maxDailyDose_num": 200, "label": "PER DOSE — age 12 yr and over, pharyngitis/tonsillitis or uncomplicated UTI fixed dose (HL; 200 mg/day)", "minAgeMonths": 144, "maxSingleDose_num": 100, "maxDose": "200 mg/day"},
            {"route": "Oral", "frequency": "Every 12 hours", "notes": "HL 12 yr and over skin/skin-structure infection: 800 mg/day PO divided Q12 hr = 400 mg/dose (p.913) — double the bronchitis/sinusitis daily total.", "unit": "mg/dose", "perKg": false, "value": 400, "doseBasis": "fixed", "maxDailyDose_num": 800, "label": "PER DOSE — age 12 yr and over, skin/skin-structure infection fixed dose (HL; 800 mg/day)", "minAgeMonths": 144, "maxSingleDose_num": 400, "maxDose": "800 mg/day"}
        ],
        "indications": ["Otitis media / sinusitis", "Pharyngitis/tonsillitis", "Bronchitis/pneumonia, uncomplicated UTI and skin infection (older-child rows)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 100, 200 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.913 (Cefpodoxime Proxetil monograph)"
    },
    {
        "id": "fx-cefprozil",
        "name": "Cefprozil",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 12 hours",
                "notes": "HL otitis media 6 mo-12 yr: 30 mg/kg/day PO divided Q12 hr, max 1 g/day (p.913). Daily total, not a single dose. Pharyngitis is 15 mg/kg/day — separate row below, never 15 mg/kg/dose.",
                "unit": "mg/kg/day",
                "perKg": true,
                "value": 30,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 6 mo to 12 yr, otitis media divided Q12 hr (HL; max 1 g/day; NOT a single dose)",
                "minAgeMonths": 6, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDose_num": 1000, "maxDose": "1000 mg/day"
            },
            {
                "route": "Oral",
                "frequency": "Every 24 hours",
                "notes": "500 mg PO once daily at 13 yr and over for pharyngitis/tonsillitis; younger children are weight-based. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 500,
                "doseBasis": "fixed",
                "label": "Pharyngitis/tonsillitis — 13 yr and over (HL fixed dose)", "maxSingleDose_num": 500, "maxDailyDose_num": 500, "maxDose": "500 mg/dose",
                "minAgeMonths": 156
            },
            {
                "route": "Oral",
                "frequency": "Every 12 hours",
                "notes": "Per dose = 15-30 mg/kg/day divided Q12 hr, max 1 g/day, age 6 mo-12 yr depending on indication (Harriet Lane 24e p.913).",
                "maxDose": "1 g/day",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 7.5,
                "max": 15,
                "maxDailyDose_num": 1000,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 6 mo-12 yr, acute sinusitis divided Q12 hr (HL; half of 15-30 mg/kg/day; pharyngitis/otitis/skin rows are separate)",
                "minAgeMonths": 6,
                "maxAgeMonths": 156, "maxAgeExclusive": true
            },
            {"route": "Oral", "frequency": "Once daily", "unit": "mg/kg/dose", "perKg": true, "value": 20, "doseBasis": "per-dose", "label": "PER DOSE — child 2-12 yr, uncomplicated skin infection once daily (HL; max 500 mg/dose)", "minAgeMonths": 24, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxSingleDose_num": 500, "maxDailyDose_num": 500, "maxDose": "500 mg/dose", "notes": "HL uncomplicated skin infections 2-12 yr: 20 mg/kg/day PO once daily, max 500 mg/dose (p.913)."}
        ,
{"value": 15, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Every 12 hours", "doseBasis": "per-day", "label": "DAILY TOTAL \u2014 child 2-12 yr, pharyngitis/tonsillitis divided Q12 hr (HL; max 1 g/day; NOT a single dose)", "minAgeMonths": 24, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDose_num": 1000, "maxDose": "1000 mg/day", "notes": "HL pharyngitis/tonsillitis 2-12 yr: 15 mg/kg/day PO divided Q12 hr, max 1 g/day (p.913) \u2014 7.5 mg/kg/dose, never 15 mg/kg/dose."},
{"min": 250, "max": 500, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 12 hours", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 13 yr and over, acute sinusitis fixed dose (HL over-12-yr figure)", "minAgeMonths": 156, "maxSingleDose_num": 500, "maxDailyDose_num": 1000, "maxDose": "500 mg/dose", "notes": "HL acute sinusitis over 12 yr: 250 or 500 mg PO Q12 hr (p.914). Structured daily ceiling 1000 mg/day is the implied maximum of the stated regimen."},
{"min": 250, "max": 500, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 12-24 hours (250 mg Q12 hr or 500 mg Q12-24 hr)", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 13 yr and over, uncomplicated skin infection fixed dose (HL over-12-yr figure)", "minAgeMonths": 156, "maxSingleDose_num": 500, "maxDailyDose_num": 1000, "maxDose": "500 mg/dose", "notes": "HL uncomplicated skin infections over 12 yr: 250 mg PO Q12 hr or 500 mg PO Q12-24 hr (p.914) \u2014 the range is the two alternative regimens. Structured daily ceiling 1000 mg/day is the implied maximum."},
{"value": 30, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Every 12 hours", "doseBasis": "per-day", "label": "DAILY TOTAL \u2014 infant/child 2 mo to 24 mo, UTI divided Q12 hr (HL; NOT a single dose)", "minAgeMonths": 2, "maxAgeMonths": 24, "maxDailyDosePerKg_num": 30, "maxDose": "30 mg/kg/day", "notes": "HL UTI: 2-24 mo only, 30 mg/kg/day PO divided Q12 hr (p.914); HL states no mg/day maximum and no UTI figure over 24 mo \u2014 do not transfer the 1 g/day otitis/sinusitis cap or extrapolate this row to older children."}
],
        "indications": ["Otitis media / sinusitis", "Pharyngitis/tonsillitis", "Uncomplicated skin infection and UTI (rows in this entry)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 250, 500 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.913 (Cefprozil monograph)"
    },
    {
        "id": "fx-ceftaroline-fosamil",
        "name": "Ceftaroline Fosamil",
        "category": "antibiotic",
        "doses": [
            {
                "route": "IV",
                "frequency": "Every 8 hours",
                "notes": "Under 2 mo (at least 34 wk gestation, at least 12 days old): 6 mg/kg/dose IV Q8 hr (Harriet Lane 24e p.914).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 6,
                "doseBasis": "per-dose",
                "label": "PER DOSE — neonate/infant 12 days to under 2 mo (HL: at least 34 wk gestation and at least 12 days old) — HL states no mg maximum — no structured cap",
                "minAgeMonths": 0.4,
                "maxAgeMonths": 2,
                "maxAgeExclusive": true
            },
            {
                "route": "IV",
                "frequency": "Every 8 hours",
                "notes": "Age 2 mo-<2 yr: 8 mg/kg/dose IV Q8 hr; older children use weight-banded fixed doses (Harriet Lane 24e p.914).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 8,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child 2 mo to under 2 yr (HL; HL states no mg maximum for this band — no structured cap)",
                "minAgeMonths": 2,
                "maxAgeMonths": 24,
                "maxAgeExclusive": true
            }
        ],
        "indications": ["Acute bacterial skin/skin-structure infection and community-acquired pneumonia (monograph indications)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.914 (Ceftaroline Fosamil monograph)"
    },
    {
        "id": "fx-ceftazidime-with-avibactam",
        "name": "Ceftazidime with Avibactam",
        "category": "antibiotic",
        "doses": [
            {"value": 20, "unit": "mg/kg/dose", "perKg": true, "route": "IV over 2-3 hours", "frequency": "Every 8 hours (infuse over 2-3 hours)", "doseBasis": "per-dose", "label": "PER DOSE — neonate, HL lower gestation/PMA band only (exact limits in notes; confirm band before use)", "notes": "HL complicated UTI/nosocomial pneumonia (ceftazidime component, infused over 2-3 hr): 20 mg/kg/dose IV Q8 hr ONLY for 31 to under 37 wk gestation at 44 wk postmenstrual age or under, and for 37 wk gestation and over at 28 days old or under (p.915). Older PMA/postnatal bands use 30 mg/kg/dose (next row). Duration 7-14 days; intra-abdominal infection same dose plus metronidazole x 5-14 days. Adjust in renal failure.", "maxAgeMonths": 1, "maxAgeExclusive": true},
            {"value": 30, "unit": "mg/kg/dose", "perKg": true, "route": "IV over 2-3 hours", "frequency": "Every 8 hours (infuse over 2-3 hours)", "doseBasis": "per-dose", "label": "PER DOSE — neonate/infant under 3 mo, HL higher gestation/PMA band only (exact limits in notes; confirm band before use)", "notes": "HL complicated UTI/nosocomial pneumonia (ceftazidime component, infused over 2-3 hr): 30 mg/kg/dose IV Q8 hr for 31 to under 37 wk gestation over 44 wk postmenstrual age, for 37 wk gestation and over over 28 days old, and for infants under 3 mo (p.915). The younger PMA/postnatal bands use 20 mg/kg/dose (row above); 3 mo and over use the rows below. Duration 7-14 days. Adjust in renal failure.", "maxAgeMonths": 3, "maxAgeExclusive": true},
{"value": 40, "unit": "mg/kg/dose", "perKg": true, "route": "IV over 2-3 hours", "frequency": "Every 8 hours (infuse over 2-3 hours)", "doseBasis": "per-dose", "label": "PER DOSE — infant 3 mo to under 6 mo (HL; ceftazidime component; HL states no mg maximum for this band — no structured cap)", "notes": "HL complicated UTI/nosocomial pneumonia: age 3 mo to under 6 mo 40 mg/kg/dose IV Q8 hr, infused over 2-3 hr, based on the ceftazidime component (p.915). Duration 7-14 days; adjust in renal failure.", "minAgeMonths": 3, "maxAgeMonths": 6, "maxAgeExclusive": true},
{"value": 50, "unit": "mg/kg/dose", "perKg": true, "route": "IV over 2-3 hours", "frequency": "Every 8 hours (infuse over 2-3 hours)", "doseBasis": "per-dose", "label": "PER DOSE — child/adolescent 6 mo and over (HL; max 2 g/dose, ceftazidime component)", "notes": "HL complicated UTI/nosocomial pneumonia: 6 mo, child and adolescent 50 mg/kg/dose IV Q8 hr (max 2 g/dose), infused over 2-3 hr, based on the ceftazidime component; adult 2 g Q8 hr (p.915). Duration 7-14 days; adjust in renal failure.", "minAgeMonths": 6, "maxSingleDose_num": 2000, "maxDose": "2000 mg/dose"}
        ],
        "indications": ["Complicated bacterial infections (susceptible Gram-negative organisms, specialist)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.915 (Ceftazidime with Avibactam monograph)"
    },
    {
        "id": "fx-ceftolozane-with-tazobactam",
        "name": "Ceftolozane with Tazobactam",
        "category": "antibiotic",
        "doses": [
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
        "indications": ["Complicated urinary-tract and intra-abdominal infection", "Severe bacterial infection (higher-dose row)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "For changing renal function and adjust dosage accordingly)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.916 (Ceftolozane with Tazobactam monograph)"
    },
    {
        "id": "fx-cefuroxime-cefuroxime-axetil",
        "name": "Cefuroxime (iv, Im)/cefuroxime Axetil (po)",
        "category": "antibiotic",
        "doses": [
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
        "indications": ["Mild/moderate and severe bacterial infections (IV/IM rows)", "Pharyngitis/tonsillitis (oral axetil row)", "Impetigo, otitis media, sinusitis and Lyme disease (oral axetil row)", "Urinary-tract infection (oral axetil row)"],
        "contraindications": [
            "L IM/IV"
        ],
        "formulations": [
            "Injection: 0.75, 1.5 g Injectable dosage forms contain 2.4 mEq Na/g drug"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.918 (Cefuroxime (iv, Im)/cefuroxime Axetil (po) monograph)"
    },
    {
        "id": "fx-cetirizine-pseudoephedrine",
        "name": "Cetirizine / Pseudoephedrine",
        "category": "antihistamine",
        "doses": [
            {
                "route": "Oral",
                "notes": "5 mg Oral. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 5,
                "doseBasis": "non-calculable",
                "label": "Combination product — age-banded, see monograph (not IV)", "calculable": false
            },
            {
                "route": "Oral",
                "frequency": "Every 12 hours",
                "notes": "2.5 mg Oral, Every 12 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 2.5,
                "doseBasis": "non-calculable",
                "label": "Combination product — age-banded, see monograph (not IV)", "calculable": false
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "5–10 mg IV, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "min": 5,
                "max": 10,
                "doseBasis": "non-calculable",
                "label": "Combination product — age-banded, see monograph (not IV)", "calculable": false
            }
        ],
        "indications": ["Allergic rhinitis with nasal congestion (antihistamine + decongestant combination)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.921 (Cetirizine ± pseudoephedrine monograph)"
    },
    {
        "id": "fx-chloramphenicol",
        "name": "Chloramphenicol",
        "category": "antibiotic",
        "doses": [
            {
                "route": "IV",
                "frequency": "Single loading dose",
                "unit": "mg/kg",
                "perKg": true,
                "value": 20,
                "label": "Neonate \u2014 loading dose",
                "notes": "Neonatal loading 20 mg/kg IV once; first maintenance dose 12 hours later (next row). HL max dose all ages 4 g/24 hr. Level monitoring essential. Confirm indication and organ function in the current formulary before prescribing.",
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
        "indications": ["Serious bacterial infections incl. meningitis (susceptible organisms, specialist)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "The breast-feeding infant for GI disturbances, adequacy of nursing, and CBC with differential"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.922 (Chloramphenicol monograph)"
    },
    {
        "id": "fx-chloroquine-phosphate",
        "name": "Chloroquine Phosphate",
        "category": "antiparasitic",
        "doses": [
            {
                "route": "Oral",
                "notes": "5 mg/kg/dose PO once weekly, max 300 mg/dose (Harriet Lane 24e p.923).",
                "maxDose": "300 mg/dose",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 5,
                "maxSingleDose_num": 300,
                "adultMaxDose_num": 300,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child malaria prophylaxis, once weekly (HL)",
                "minAgeMonths": 1,
                "frequency": "Once weekly"
            },
            {
                "route": "Oral",
                "notes": "10 mg/kg/dose PO once (max 600 mg), then 5 mg/kg/dose at 6, 24, 48 hr (Harriet Lane 24e p.923).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 10,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child malaria treatment, first dose (HL)",
                "minAgeMonths": 1,
                "maxSingleDose_num": 600,
                "frequency": "Single first dose (see notes)"
            }
        ],
        "indications": ["Malaria treatment (susceptible strains)", "Malaria prophylaxis (susceptible areas)", "Amoebiasis (monograph use)"],
        "contraindications": [
            "The presence of retinal or visual field changes",
            "Known hypersensitivity to 4-aminoquinoline compounds"
        ],
        "formulations": [
            "Tabs: 250, 500 mg as phosphate (150-, 300-mg base, respectively)"
        ],
        "monitoring": [
            "Monitor CBCs periodically with therapies of prolonged duration"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.923 (Chloroquine Phosphate monograph)"
    },
    {
        "id": "fx-chlorothiazide",
        "name": "Chlorothiazide",
        "category": "diuretic",
        "doses": [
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
  "label": "DAILY TOTAL — neonate/infant under 6 mo, IV starting dose only divided Q12 hr (HL; HL states no IV mg maximum — no structured cap, oral maxima do not transfer; NOT a single dose)",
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
  "label": "DAILY TOTAL — child/adolescent 6 mo and over, IV starting dose divided Q12-24 hr (HL; HL states no IV mg maximum — no structured cap, oral maxima do not transfer; NOT a single dose)",
  "minAgeMonths": 6,
  "maxAgeMonths": 216,
  "maxAgeExclusive": false,
  "notes": "Daily total - NOT a single dose. HL IV 6 mo and over start 5-10 mg/kg/day divided Q12-24 hr, may increase to 20 mg/kg/day divided Q12 hr (p.923). Oral age maxima do not automatically transfer to IV."
 },
{"min": 20, "max": 40, "unit": "mg/kg/day", "perKg": true, "route": "IV", "frequency": "Every 12 hours (increased dose, if needed)", "doseBasis": "per-day", "label": "DAILY TOTAL \u2014 neonate/infant under 6 mo, IV increased dose divided Q12 hr (HL; HL states no IV mg maximum \u2014 no structured cap, oral maxima do not transfer; NOT a single dose)", "maxAgeMonths": 6, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 40, "maxDose": "40 mg/kg/day", "notes": "Daily total - NOT a single dose. HL under 6 mo IV start 5-10 mg/kg/day divided Q12 hr, may increase to 20-40 mg/kg/day divided Q12 hr if needed (p.923). HL states no IV mg maximum; oral age maxima must not be assumed to transfer to IV."},
{"value": 20, "unit": "mg/kg/day", "perKg": true, "route": "IV", "frequency": "Every 12 hours (increased dose, if needed)", "doseBasis": "per-day", "label": "DAILY TOTAL \u2014 child/adolescent 6 mo and over, IV increased dose divided Q12 hr (HL; HL states no IV mg maximum \u2014 no structured cap, oral maxima do not transfer; NOT a single dose)", "minAgeMonths": 6, "maxAgeMonths": 216, "maxDailyDosePerKg_num": 20, "maxDose": "20 mg/kg/day", "notes": "Daily total - NOT a single dose. HL 6 mo and over IV start 5-10 mg/kg/day divided Q12-24 hr, may increase to 20 mg/kg/day divided Q12 hr if needed (p.923). HL states no IV mg maximum; oral age maxima do not automatically transfer to IV."},
{"min": 7, "max": 10, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Twice daily (with diazoxide)", "doseBasis": "per-day", "label": "DAILY TOTAL \u2014 neonate, 1 mo and under, hyperinsulinemia/hypoglycemia adjunct divided BID with diazoxide (HL limited data; HL states no mg maximum \u2014 no structured cap; NOT a single dose)", "maxAgeMonths": 1, "maxDailyDosePerKg_num": 10, "maxDose": "10 mg/kg/day", "notes": "Daily total - NOT a single dose. HL adjunct therapy for neonatal hyperinsulinemia/hypoglycemia (limited data): 7-10 mg/kg/day PO divided BID with diazoxide PO (p.923). Specialist/endocrine direction; monitor glucose and electrolytes."}
],
        "indications": ["Diuresis / hypertension \u2014 oral and IV rows", "Adjunct for neonatal hyperinsulinemia/hypoglycemia with diazoxide (oral row)"],
        "contraindications": [],
        "formulations": [
            "Oral suspension: 250 mg/5 mL (237 mL); contains 0.5% alcohol, 0.12% methylparaben, 0.02% propylparaben, and 0.1% benzoic acid"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.923 (Chlorothiazide monograph)"
    },
    {
        "id": "fx-chlorpheniramine-maleate",
        "name": "Chlorpheniramine Maleate",
        "category": "antihistamine",
        "doses": [
                {
                    "route": "Oral",
                    "frequency": "Every 4-6 hours",
                    "notes": "Daily total — NOT a single dose. 0.35 mg/kg/day Oral, Every 4-6 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child under 12 yr 0.35 mg/kg/day or age doses: 2-5 yr max 6 mg/day, 6-11 yr max 12 mg/day, 12 yr and over max 24 mg/day (p.924).",
                    "unit": "mg/kg/day",
                    "perKg": true,
                    "value": 0.35,
                    "doseBasis": "per-day",
                    "label": "DAILY TOTAL — child 2-5 yr, divided Q4-6 hr (HL; max 6 mg/day; NOT a single dose)",
                    "minAgeMonths": 24,
                    "maxAgeMonths": 72,
                    "maxAgeExclusive": true,
                    "maxDailyDose_num": 6,
                    "maxDose": "6 mg/day"
                },
                {
                    "route": "Oral",
                    "frequency": "Every 4-6 hours",
                    "notes": "HL 12 yr and over: 4 mg/dose PO Q4-6 hr, maximum 24 mg/day (sustained-release 12 mg Q12 hr is a different formulation) (Harriet Lane 24e p.924).",
                    "unit": "mg/dose",
                    "perKg": false,
                    "value": 4,
                    "doseBasis": "fixed",
                    "label": "Age 12 yr and over (HL; max 24 mg/day; younger: lower age bands)",
                    "minAgeMonths": 144,
                    "maxDailyDose_num": 24,
                    "maxDose": "24 mg/day"
                },
                {
                    "route": "Oral",
                    "frequency": "Every 4-6 hours",
                    "notes": "Daily total — NOT a single dose. 0.35 mg/kg/day Oral, Every 4-6 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child under 12 yr 0.35 mg/kg/day or age doses: 2-5 yr max 6 mg/day, 6-11 yr max 12 mg/day, 12 yr and over max 24 mg/day (p.924).",
                    "unit": "mg/kg/day",
                    "perKg": true,
                    "value": 0.35,
                    "doseBasis": "per-day",
                    "label": "DAILY TOTAL — child 6-11 yr, divided Q4-6 hr (HL; max 12 mg/day; NOT a single dose)",
                    "minAgeMonths": 72,
                    "maxAgeMonths": 144,
                    "maxAgeExclusive": true,
                    "maxDailyDose_num": 12,
                    "maxDose": "12 mg/day"
                }
            ],
        "indications": ["Allergic conditions — rhinitis, urticaria (antihistamine)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.924 (Chlorpheniramine Maleate monograph)"
    },
    {
        "id": "fx-chlorpromazine",
        "name": "Chlorpromazine",
        "category": "psychiatric",
        "doses": [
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
  "label": "DAILY TOTAL — child over 6 mo to under 5 yr and under 22.7 kg, IM/IV psychosis divided Q6-8 hr (HL age+weight maxima; max 40 mg/day)",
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
  "label": "DAILY TOTAL — child over 6 mo to under 5 yr and 22.7 kg and over, IM/IV psychosis divided Q6-8 hr (HL age+weight maxima; max 40 mg/day)",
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
  "label": "DAILY TOTAL — child 5 yr and over and under 22.7 kg, IM/IV psychosis divided Q6-8 hr (HL age+weight maxima; max 40 mg/day)",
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
  "label": "DAILY TOTAL — child 5 yr and over and 22.7 kg and over, IM/IV psychosis divided Q6-8 hr (HL age+weight maxima; max 75 mg/day)",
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
        "indications": ["Psychosis (oral and IM/IV rows)", "Antiemetic (PRN rows)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 10, 25, 50, 100, 200 mg Oral liquid concentrate: 30 mg/mL (120 mL), 100 mg/mL (240 mL)"
        ],
        "monitoring": [
            "Monitor BP closely"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.925 (Chlorpromazine monograph)"
    },
    {
        "id": "fx-cholecalciferol",
        "name": "Cholecalciferol",
        "category": "vitamin",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Cholecalciferol dosing is in IU/day by age/indication, not a fixed 70 mg dose. Use the vitamin D age-band protocol. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 70,
                "doseBasis": "non-calculable",
                "label": "Child/adolescent vitamin D is dosed in IU by age band — 70 mg figure is not a dose",
                "calculable": false
            }
        ],
        "indications": [
            "IU once daily maintenance"
        ],
        "contraindications": [
            "IU once daily maintenance"
        ],
        "formulations": [],
        "monitoring": [
            "Monitor serum Ca 2+ , PO 4 , 25-OH vitamin D (goal level for infant and child: \u2265 20 ng/mL) and alkaline phosphate"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.925 (Cholecalciferol monograph)"
    },
    {
        "id": "fx-cholestyramine",
        "name": "Cholestyramine",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Three times daily",
                "notes": "Per-dose amount from 240 mg/kg/day PO divided as stated. Daily total normally does not exceed 8 g/day for hypercholesterolaemia (pruritus suggested maxima by age in the maximum row). Capped here at 8 g/day.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 80,
                "doseBasis": "per-dose",
                "label": "Hypercholesterolaemia — child/adolescent 12 mo and over, per dose (HL 240 mg/kg/day divided TID)",
                "minAgeMonths": 12,
                "maxDailyDose_num": 8000,
                "maxDose": "8000 mg/day"
            },
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "Per-dose amount from 240 mg/kg/day PO divided as stated. Pruritus suggested maximum at 10 yr and under is 4-10 g/day; encoded cap on THIS row is 10 g/day. The 8 g/day figure is the hypercholesterolaemia limit and does not cap this pruritus row.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 120,
                "doseBasis": "per-dose",
                "label": "Pruritus of cholestasis — child 12 mo to 10 yr, per dose (240 mg/kg/day divided BID; TID option is the next row), pruritus cap 10 g/day",
                "minAgeMonths": 12,
                "maxDailyDose_num": 10000,
                "maxDose": "10000 mg/day",
                "maxAgeMonths": 132, "maxAgeExclusive": true
            },
            {
                "route": "Oral", "frequency": "Three times daily", "unit": "mg/kg/dose", "perKg": true,
                "value": 80, "doseBasis": "per-dose",
                "label": "Pruritus of cholestasis — child 12 mo to 10 yr, per dose (240 mg/kg/day divided TID), pruritus cap 10 g/day",
                "minAgeMonths": 12, "maxAgeMonths": 132, "maxAgeExclusive": true,
                "maxDailyDose_num": 10000, "maxDose": "10000 mg/day",
                "notes": "HL p.927 pruritus 240 mg/kg/day PO divided BID-TID: TID option is 80 mg/kg/dose. Suggested maximum 10 yr and under 4-10 g/day; encoded cap 10 g/day (Harriet Lane 24e p.927)."
            },
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "Per-dose amount from 240 mg/kg/day PO divided as stated. Pruritus suggested maximum over 10 yr is 8-16 g/day; encoded cap on THIS row is 16 g/day. The 8 g/day figure is the hypercholesterolaemia limit and does not cap this pruritus row.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 120,
                "doseBasis": "per-dose",
                "label": "Pruritus of cholestasis — age 11 yr and over, per dose (240 mg/kg/day divided BID; TID option is the next row; HL over-10-yr suggested maximum, encoded from 11 yr so it cannot overlap the through-10th-year 10 g/day rows), pruritus cap 16 g/day",
                "maxDailyDose_num": 16000,
                "maxDose": "16000 mg/day",
                "minAgeMonths": 132
            },
            {
                "route": "Oral", "frequency": "Three times daily", "unit": "mg/kg/dose", "perKg": true,
                "value": 80, "doseBasis": "per-dose",
                "label": "Pruritus of cholestasis — age 11 yr and over, per dose (240 mg/kg/day divided TID; HL over-10-yr suggested maximum, encoded from 11 yr partitioning against the through-10th-year rows), pruritus cap 16 g/day",
                "minAgeMonths": 132,
                "maxDailyDose_num": 16000, "maxDose": "16000 mg/day",
                "notes": "HL p.927 pruritus 240 mg/kg/day PO divided BID-TID: TID option is 80 mg/kg/dose. Suggested maximum over 10 yr 8-16 g/day; encoded cap 16 g/day (Harriet Lane 24e p.927)."
            },
            {
                "route": "Oral",
                "frequency": "Divided BID-TID (weight-based pruritus dose above; this row is a maximum, not a dose)",
                "notes": "NON-CALCULABLE maximum, not a dose: HL pruritus dose is 240 mg/kg/day PO divided BID-TID; suggested maximum over 10 yr is 8-16 g/day (10 yr and under: 4-10 g/day) (p.927). The weight-based pruritus rows above already carry the 10/16 g/day caps - do not prescribe 8-16 g/day as a dose.",
                "unit": "g/day",
                "perKg": false,
                "min": 8,
                "max": 16,
                "calculable": false,
                "doseBasis": "non-calculable",
                "label": "Pruritus suggested maximum DAILY TOTAL — age 11 yr and over (HL over-10-yr band, encoded from 11 yr), non-calculable maximum only, not a dose (pruritus only, not hypercholesterolaemia)",
                "minAgeMonths": 132
            }
        ],
        "indications": [
            "Hypercholesterolemia",
            "Pruritus associated with cholestasis"
        ],
        "contraindications": [
            "Pruritus associated with cholestasis"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.927 (Cholestyramine monograph)"
    },
    {
        "id": "fx-ciclesonide",
        "name": "Ciclesonide",
        "category": "steroid",
        "doses": [
            {
                "route": "Inhaled",
                "frequency": "Twice daily",
                "notes": "HL ciclesonide (Alvesco) asthma, daily dose divided BID, GINA bands (p.928): 12 yr and over low 80-160 mcg/day, medium over 160-320, high over 320 up to 640 mcg/day; 6-11 yr low 80, medium over 80-160, high over 160 up to 640 mcg/day. This 80 mcg BID row = 160 mcg/day (top of low-dose band at 12 yr and over); the 320 mcg/day cap here is the medium-dose ceiling — high-dose therapy is specialist.",
                "unit": "mcg/dose",
                "perKg": false,
                "value": 80,
                "doseBasis": "fixed",
                "label": "Inhaled corticosteroid — age 12 yr and over at this strength (160 mcg/day, GINA low-dose band)",
                "maxDose": "320 mcg/day",
                "maxDailyDose_num": 320,
                "minAgeMonths": 144
            }
        ],
        "indications": ["Asthma maintenance (inhaled corticosteroid row)", "Allergic rhinitis (nasal form in monograph)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Monitor linear growth of pediatric patients routinely"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.928 (Ciclesonide monograph)"
    },
    {
        "id": "fx-cidofovir",
        "name": "Cidofovir",
        "category": "antiviral",
        "doses": [
            {
                "value": 5,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "IV infusion",
                "frequency": "Once weekly",
                "label": "PER DOSE — child 12 mo and over, adenovirus induction once weekly with probenecid + hydration (HL limited data; CMV is adolescent/adult; safety/efficacy not established in children per HL; HL states no mg maximum — no structured cap)",
                "minAgeMonths": 12,
                "notes": "5 mg/kg IV once weekly with saline hydration and probenecid cover. Major nephrotoxicity risk \u2014 specialist use only, check renal function and urine protein.",
                "doseBasis": "per-dose"
            },
            {
                "min": 1,
                "max": 1.25,
                "unit": "g/m\u00b2/dose",
                "perKg": false,
                "calculable": false,
                "route": "Oral",
                "frequency": "With each cidofovir dose (timed doses)",
                "label": "Child/adolescent/adult probenecid co-medication — BSA-based (NOT cidofovir)",
                "notes": "Probenecid (separate drug) is dosed by body surface area: 1\u20131.25 g/m\u00b2 per timed dose around cidofovir. Calculate from BSA; this app does not calculate BSA doses from weight.",
                "doseBasis": "bsa"
            }
        ],
        "indications": ["CMV retinitis (monograph indication)", "Adenovirus infection (limited-data row, specialist)"],
        "contraindications": [
            "Hypersensitivity to probenecid or sulfa-containing drugs",
            "Scr >1"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.929 (Cidofovir monograph)"
    },
    {
        "id": "fx-citrate-mixtures",
        "name": "Citrate Mixtures",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 12 hours",
                "notes": "Harriet Lane citrate mixtures (p.932): infant/child 2-3 mEq/kg/day divided Q6-8 hr or 5-15 mL/dose. A 7.5 mg/kg figure cannot be verified against that monograph; this row is not calculable.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 7.5,
                "doseBasis": "non-calculable",
                "label": "UNVERIFIED mg figure — HL dose is in mEq/kg/day or mL/dose; do not calculate from mg",
                "calculable": false
            }
        ],
        "indications": ["Urinary alkalinisation / metabolic acidosis (alkalinizing agent)", "Electrolyte supplementation"],
        "contraindications": [
            "Severe renal impairment",
            "Acute dehydration"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.932 (Citrate Mixtures monograph)"
    },
    {
        "id": "fx-clobazam",
        "name": "Clobazam",
        "category": "antiepileptic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "HL Lennox-Gastaut starting dose 2 yr and over, 30 kg and under: 5 mg PO once daily, then 5 mg BID at day 8 if needed, max 10 mg BID; over 30 kg starts 5 mg BID (next row) (Harriet Lane 24e p.935).",
                "unit": "mg",
                "perKg": false,
                "value": 5,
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
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "Under 2 yr start 0.5-1 mg/kg/day divided BID, max 5 mg/day initially (Harriet Lane 24e p.935). Age 2 yr and over use fixed titration.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.25,
                "max": 0.5,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child under 2 yr starting dose (half of 0.5-1 mg/kg/day divided BID) (age: at least 1 mo)",
                "maxAgeMonths": 24,
                "maxAgeExclusive": true,
                "maxDailyDose_num": 5,
                "minAgeMonths": 1
            }
        ],
        "indications": ["Lennox-Gastaut syndrome seizures (adjunctive)", "Seizures (younger-child row)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.935 (Clobazam monograph)"
    },
    {
        "id": "fx-clotrimazole",
        "name": "Clotrimazole",
        "category": "antifungal",
        "doses": [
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
        "indications": [
            "Cutaneous candidiasis / tinea (topical)",
            "Vulvovaginal candidiasis (vaginal cream, over 12 yr)",
            "Oropharyngeal candidiasis (troche, over 3 yr)"
        ],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.938 (Clotrimazole monograph)"
    },
    {
        "id": "fx-cortisone-acetate",
        "name": "Cortisone Acetate",
        "category": "steroid",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 6-8 hours",
                "notes": "Daily total — NOT a single dose. 2.5–10 mg/kg/day Oral, Every 6-8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child anti-inflammatory/immunosuppressive 2.5-10 mg/kg/day PO divided Q6-8 hr; adult 25-300 mg/day, so this row is capped at the 300 mg/day adult ceiling (p.940).",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 2.5,
                "max": 10,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 12 mo and over, anti-inflammatory oral divided Q6-8 hr (HL 'child'; max 300 mg/day adult ceiling; NOT a single dose)", "maxDailyDose_num": 300, "maxDose": "300 mg/day",
                "minAgeMonths": 12,
            }
        ],
        "indications": ["Anti-inflammatory / immunosuppressive therapy (HL monograph use; adrenal replacement is not an HL cortisone monograph indication)"],
        "contraindications": [
            "Anti-inflammatory/immunosuppressive"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.940 (Cortisone Acetate monograph)"
    },
    {
        "id": "fx-cromolyn",
        "name": "Cromolyn",
        "category": "respiratory",
        "doses": [
            {
                "route": "Nebulized",
                "frequency": "Every 6-8 hours",
                "notes": "20 mg nebulized every 6-8 hours at 2 yr and over (exercise-induced: 20 mg once before exercise). This is a nebulizer dose, not oral. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 20,
                "doseBasis": "fixed",
                "maxSingleDose_num": 20, "maxDailyDose_num": 80, "maxDose": "20 mg/dose", "label": "Nebulization — age 2 yr and over, 20 mg every 6-8 hr (HL; exercise-induced single dose in notes)",
                "minAgeMonths": 24
            },
            {
                "route": "Oral",
                "frequency": "Four times daily",
                "notes": "HL food allergy/inflammatory bowel disease over 12 yr: 200-400 mg PO QID, 15-20 min before meals and at bedtime (DERIVED daily ceiling 1600 mg/day = 400 mg x QID) (p.940). Systemic mastocytosis over 12 yr is 200 mg QID only — separate row below. 2-12 yr: 100 mg QID, max 40 mg/kg/day.",
                "unit": "mg",
                "perKg": false,
                "min": 200,
                "max": 400,
                "doseBasis": "fixed",
                "label": "Oral \u2014 over 12 yr, food allergy/IBD 200-400 mg QID (HL)", "maxDailyDose_num": 1600, "maxDose": "1600 mg/day",
                "minAgeMonths": 156
            },
            {
                "route": "Oral",
                "frequency": "Four times daily",
                "notes": "HL systemic mastocytosis over 12 yr: 200 mg PO QID, 30 min before meals and at bedtime; max 40 mg/kg/day (p.940). Do not use the 200-400 mg food-allergy/IBD range for mastocytosis. DERIVED daily ceiling 800 mg/day = 200 mg x QID, further limited by the 40 mg/kg/day maximum.",
                "unit": "mg",
                "perKg": false,
                "value": 200,
                "doseBasis": "fixed",
                "label": "Oral \u2014 over 12 yr, systemic mastocytosis 200 mg QID, max 40 mg/kg/day (HL)", "maxDailyDose_num": 800, "maxDailyDosePerKg_num": 40, "maxDose": "800 mg/day",
                "minAgeMonths": 156
            },
            {"route": "Oral", "frequency": "Four times daily", "unit": "mg", "perKg": false, "value": 100, "doseBasis": "fixed", "label": "Oral \u2014 child 2-12 yr, food allergy/IBD 100 mg QID, max 40 mg/kg/day (HL)", "minAgeMonths": 24, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDose_num": 400, "maxDailyDosePerKg_num": 40, "maxDose": "400 mg/day", "notes": "HL food allergy/inflammatory bowel disease 2-12 yr: 100 mg PO QID 15-20 min before meals and at bedtime, max 40 mg/kg/day (p.940); DERIVED daily ceiling 400 mg/day = 100 mg x QID."},
            {"route": "Oral", "frequency": "Four times daily", "unit": "mg", "perKg": false, "value": 100, "doseBasis": "fixed", "label": "Oral \u2014 child 2-12 yr, systemic mastocytosis 100 mg QID, max 40 mg/kg/day (HL)", "minAgeMonths": 24, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDose_num": 400, "maxDailyDosePerKg_num": 40, "maxDose": "400 mg/day", "notes": "HL systemic mastocytosis 2-12 yr: 100 mg PO QID 30 min before meals and at bedtime, max 40 mg/kg/day (p.940); under 2 yr mastocytosis is weight-based in the monograph and not this row."}
        ],
        "indications": ["Asthma prophylaxis incl. exercise-induced asthma (nebulized row)", "Food allergy / inflammatory bowel disease (oral rows)", "Systemic mastocytosis (oral rows)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.940 (Cromolyn monograph)"
    },
    {
        "id": "fx-cyanocobalamin-vitamin-b",
        "name": "Cyanocobalamin/vitamin B",
        "category": "vitamin",
        "doses": [
            {
                "route": "Oral",
                "notes": "Daily total — NOT a single dose. 100 mcg/day Oral. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mcg/day",
                "perKg": false,
                "value": 100,
                "doseBasis": "non-calculable",
                "label": "Vitamin B12 — indication/age-banded daily dose (see notes)",
                "calculable": false
            },
            {
                "route": "Oral",
                "notes": "Daily total — NOT a single dose. 30–50 mcg/day Oral. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mcg/day",
                "perKg": false,
                "min": 30,
                "max": 50,
                "doseBasis": "non-calculable",
                "label": "Vitamin B12 — indication/age-banded daily dose (see notes)",
                "calculable": false
            }
        ],
        "indications": [
            "Pernicious anemia"
        ],
        "contraindications": [
            "Optic nerve atrophy",
            "Cobalt sensitivity"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.941 (CYANOCOBALAMIN/VITAMIN B12 monograph)"
    },
    {
        "id": "fx-cyclopentolate",
        "name": "Cyclopentolate",
        "category": "ophthalmic",
        "doses": [
            {
                "unit": "drop",
                "perKg": false,
                "calculable": false,
                "route": "Ophthalmic",
                "label": "Infant/child/adolescent mydriasis — eye drops (product directions)",
                "notes": "1 drop of 0.5\u20131% ophthalmic solution in the eye(s) as directed for mydriasis. Never oral. Press over the nasolacrimal sac after instillation to limit systemic absorption.",
                "doseBasis": "non-calculable"
            }
        ],
        "indications": ["Mydriasis/cycloplegia for eye examination"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.942 (Cyclopentolate monograph)"
    },
    {
        "id": "fx-cyclopentolate-with-phenylephrine",
        "name": "Cyclopentolate with Phenylephrine",
        "category": "ophthalmic",
        "doses": [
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
        "indications": ["Mydriasis for eye examination (combination drops)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.942 (Cyclopentolate with Phenylephrine monograph)",
        "highAlert": true
    },
    {
        "id": "fx-cyclosporine-cyclosporine-microemulsion-cyclosporine-modified",
        "name": "Cyclosporine, Cyclosporine Microemulsion, Cyclosporine Modified",
        "category": "immunosuppressant",
        "doses": [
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
                "unit": "drop",
                "perKg": false,
                "calculable": false,
                "route": "Ophthalmic",
                "frequency": "Every 12 hours",
                "label": "Ophthalmic emulsion — eye drops only (population/age band not encoded in app; confirm product age labelling)",
                "notes": "Ophthalmic cyclosporine is 1 drop in the affected eye(s) every 12 hours. This is not systemic immunosuppression.",
                "doseBasis": "non-calculable"
            }
        ],
        "indications": ["Solid-organ transplant rejection prophylaxis", "Autoimmune disease (monograph uses)", "Dry-eye disease (ophthalmic emulsion row)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Monitor trough levels (just prior to a dose at steady state)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.942 (Cyclosporine, cyclosporine microemulsion, monograph)",
        "highAlert": true
    },
    {
        "id": "fx-cyproheptadine",
        "name": "Cyproheptadine",
        "category": "antihistamine",
        "doses": [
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
        "indications": [
            "Antihistaminic uses"
        ],
        "contraindications": [
            "neonates, patients currently on MAO inhibitors, and patients suffering from asthma, glaucoma, or GI/GU obstruction"
        ],
        "formulations": [
            "Tabs: 4 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.944 (Cyproheptadine monograph)"
    },
    {
        "id": "fx-dabigatran-etexilate-mesylate",
        "name": "Dabigatran Etexilate Mesylate",
        "category": "hematologic",
        "doses": [
            {
                "unit": "mg",
                "perKg": false,
                "calculable": false,
                "route": "Oral",
                "label": "Weight-band table dosing \u2014 not calculable from a single row",
                "notes": "Dabigatran paediatric dosing is a strict weight-band table and pellets/capsules are not interchangeable. Use the current product-label weight table for the exact weight and formulation.",
                "doseBasis": "non-calculable"
            }
        ],
        "indications": ["Venous thromboembolism treatment/prophylaxis (direct thrombin inhibitor, weight-banded)"],
        "contraindications": [
            "Mechanical prosthetic heart valves, active bleeding",
            "Prior serious hypersensitivity reactions to dabigatran",
            "Any of its excipients"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.945 (Dabigatran Etexilate Mesylate monograph)",
        "highAlert": true
    },
    {
        "id": "fx-dapsone",
        "name": "Dapsone",
        "category": "antibiotic",
        "doses": [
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
        "indications": ["Leprosy (combination regimens)", "Pneumocystis pneumonia treatment/prophylaxis", "Toxoplasma prophylaxis (with pyrimethamine)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 25, 100 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.947 (Dapsone monograph)"
    },
    {
        "id": "fx-darbepoetin-alfa",
        "name": "Darbepoetin Alfa",
        "category": "hematologic",
        "doses": [
            {
                "route": "SC/IV",
                "notes": "Start 0.45 mcg/kg/dose IV/SC once weekly (Harriet Lane 24e p.948).",
                "unit": "mcg/kg/dose",
                "perKg": true,
                "value": 0.45,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child/adolescent anaemia starting dose, once weekly (HL; HL states no maximum for this band)",
                "minAgeMonths": 1,
                "frequency": "Once weekly"
            },
            {
                "route": "SC/IV",
                "notes": "Start 2.25 mcg/kg/dose SC once weekly, adjust per HL table (p.948).",
                "unit": "mcg/kg/dose",
                "perKg": true,
                "value": 2.25,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child chemotherapy-associated anaemia starting dose, once weekly (HL limited data; HL states no maximum for this band) (age: at least 1 yr)",
                "minAgeMonths": 12,
                "frequency": "Once weekly"
            }
        ],
        "indications": ["Anaemia of chronic kidney disease / chemotherapy (erythropoiesis-stimulating)"],
        "contraindications": [
            "uncontrolled hypertension and patients hypersensitive to albumin/ polysorbate 80 or epoetin alfa"
        ],
        "formulations": [],
        "monitoring": [
            "Monitor hemoglobin, BP, serum chemistries, and reticulocyte count"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.948 (Darbepoetin Alfa monograph)"
    },
    {
        "id": "fx-deferoxamine-mesylate",
        "name": "Deferoxamine Mesylate",
        "category": "antidote",
        "doses": [
            {
                "route": "IV",
                "notes": "15 mg/kg/hr IV for acute poisoning; max IV/IM dose 6 g/day (Harriet Lane 24e p.951). Toxicology guidance required.",
                "unit": "mg/kg/hr",
                "perKg": true,
                "value": 15,
                "doseBasis": "per-hour",
                "frequency": "Continuous IV infusion",
                "label": "INFUSION — child acute iron poisoning IV rate (HL; max 6 g/day) (age: at least 1 yr)",
                "maxDailyDose_num": 6000,
                "maxDose": "6000 mg/day",
                "minAgeMonths": 12
            },
            {
                "route": "IM",
                "frequency": "Every 6 hours",
                "notes": "50 mg/kg/dose IM Q6 hr; max IV/IM dose 6 g/day (Harriet Lane 24e p.951).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 50,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child acute iron poisoning IM (HL; daily maximum in notes) (age: at least 1 yr)",
                "minAgeMonths": 12,
                "maxDailyDose_num": 6000
            },
            {
                "route": "IV",
                "frequency": "Once daily",
                "notes": "20-40 mg/kg/dose IV over 8-12 hr once daily 5-7 days/week; usual max 40 mg/kg/day child, 60 adolescent (Harriet Lane 24e p.951).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 20,
                "max": 40,
                "doseBasis": "per-dose",
                "maxDailyDosePerKg_num": 40, "maxDose": "40 mg/kg/day", "label": "PER DOSE — child/adolescent chronic iron overload, IV over 8-12 hr once daily (HL) (age: at least 12 mo)",
                "minAgeMonths": 12
            }
        ],
        "indications": ["Acute iron poisoning", "Chronic iron overload chelation"],
        "contraindications": [
            "Severe renal disease or anuria"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.951 (Deferoxamine Mesylate monograph)",
        "highAlert": true
    },
    {
        "id": "fx-dextroamphetamine-amphetamine",
        "name": "Dextroamphetamine / Amphetamine",
        "category": "psychiatric",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Daily total — NOT a single dose. 10 mg/day IV, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg/day",
                "perKg": false,
                "value": 10,
                "doseBasis": "non-calculable",
                "label": "ADHD daily total — titrate by age/response; oral only (see notes)",
                "calculable": false
            }
        ],
        "indications": ["Attention-deficit/hyperactivity disorder"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.957 (Dextroamphetamine ± amphetamine monograph)"
    },
    {
        "id": "fx-diazoxide",
        "name": "Diazoxide",
        "category": "endocrine",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 8-12 hours",
                "notes": "Daily total — NOT a single dose. 3–15 mg/kg/day Oral, Every 8-12 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL newborn/infant usual 5-15 and child/adolescent usual 3-15 mg/kg/day, start 5; neonatal/infant hypoglycaemia use is specialist (p.961).",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 3,
                "max": 15,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child/adolescent 12 mo and over, usual range divided Q8-12 hr (HL child/adolescent band; HL states no mg maximum — no structured cap; newborn/infant usual 5-15 specialist, excluded here; NOT a single dose)",
                "minAgeMonths": 12
            }
        ],
        "indications": ["Hyperinsulinemic hypoglycaemia"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Monitor BP closely for hypotension"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.961 (Diazoxide monograph)"
    },
    {
        "id": "fx-diltiazem",
        "name": "Diltiazem",
        "category": "cardiovascular",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Three times daily (TID)",
                "notes": "HL child hypertension immediate-release 1.5-2 mg/kg/day PO divided TID-QID; max 3.5 mg/kg/day structured here (alternative max 6 mg/kg/day up to 360 mg/day in HL, specialist only, not calculated) (Harriet Lane 24e p.964). This row is the TID third; QID quarter is the next row.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.5,
                "max": 0.666,
                "doseBasis": "per-dose",
                "maxDailyDosePerKg_num": 3.5,
                "label": "PER DOSE — child immediate-release hypertension (third of 1.5-2 mg/kg/day divided TID; HL max 3.5 mg/kg/day) (age: at least 1 yr)",
                "minAgeMonths": 12
            },
            {
                "route": "Oral",
                "frequency": "Four times daily (QID)",
                "notes": "HL child hypertension immediate-release 1.5-2 mg/kg/day PO divided TID-QID; max 3.5 mg/kg/day structured here (alternative max 6 mg/kg/day up to 360 mg/day in HL, specialist only, not calculated) (Harriet Lane 24e p.964). This row is the QID quarter; TID third is the row above.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.375,
                "max": 0.5,
                "doseBasis": "per-dose",
                "maxDailyDosePerKg_num": 3.5,
                "label": "PER DOSE — child immediate-release hypertension (quarter of 1.5-2 mg/kg/day divided QID; HL max 3.5 mg/kg/day) (age: at least 1 yr)",
                "minAgeMonths": 12
            }
        ],
        "indications": [
            "Hypertension"
        ],
        "contraindications": [
            "Acute myocardial infarction (mi) with pulmonary congestion, second- or third-degree heart block",
            "Sick sinus syndrome"
        ],
        "formulations": [],
        "monitoring": [
            "Monitor heart rate with concurrent clonidine use (sinus bradycardia has been reported)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.964 (Diltiazem monograph)"
    },
    {
        "id": "fx-dimenhydrinate",
        "name": "Dimenhydrinate",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "PO/IM/IV",
                "frequency": "Every 6 hours PRN",
                "notes": "1-1.5 mg/kg/dose PO/IM/IV every 6 hr at 2 to under 6 yr, maximum 25 mg/dose and 75 mg/day by mouth. Not recommended under 2 yr. Age 12 yr and over use the fixed-dose row.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 1,
                "max": 1.5,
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
                "route": "PO/IM/IV",
                "frequency": "Every 6 hours PRN",
                "notes": "1-1.5 mg/kg/dose PO/IM/IV every 6 hr at 6 to under 12 yr, maximum 25 mg/dose and 150 mg/day by mouth. Not recommended under 2 yr. Age 12 yr and over use the fixed-dose row.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 1,
                "max": 1.5,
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
                "route": "PO/IM/IV",
                "frequency": "Every 4-6 hours PRN",
                "notes": "50-100 mg/dose PO/IM/IV every 4-6 hours at 12 yr and over; maximum oral (PO) dose 400 mg/day — HL states no IM/IV maximum at 12 yr and over (child IM max 300 mg/day); the structured 400 mg/day cap is the PO ceiling applied conservatively. PRN dosing (Harriet Lane 24e p.965). Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg/dose",
                "perKg": false,
                "min": 50,
                "max": 100,
                "doseBasis": "fixed",
                "label": "Age 12 yr and over/adult, PO/IM/IV PRN (400 mg/day structured cap is the HL PO maximum, applied conservatively to all routes; child IM max 300 mg/day)",
                "minAgeMonths": 144,
                "maxDailyDose_num": 400
            },
            {
                "route": "Oral",
                "notes": "Maximum oral dose at 12 yr and over is 400 mg/day PO (2-5 yr: 75 mg/day; 6-12 yr: 150 mg/day; child maximum IM dose 300 mg/day). This 400 mg figure is a daily ceiling, NOT a single dose and NOT an IM dose. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg/day",
                "perKg": false,
                "value": 400,
                "doseBasis": "non-calculable",
                "label": "Maximum PO DAILY TOTAL — age 12 yr and over (a ceiling, not a dose)",
                "calculable": false,
                "minAgeMonths": 144
            }
        ],
        "indications": ["Motion sickness / nausea and vomiting (antiemetic-antihistamine)"],
        "contraindications": [],
        "formulations": [
            "Tabs (OTC): 50 mg Chewable tabs (OTC): 50 mg; contains 0.75 mg phenylalanine"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.965 (Dimenhydrinate monograph)"
    },
    {
        "id": "fx-diphenhydramine",
        "name": "Diphenhydramine",
        "category": "antihistamine",
        "doses": [
            {
                "route": "Oral/IM/IV",
                "frequency": "Every 6 hours PRN",
                "notes": "1-2 mg/kg/dose PO/IM/IV every 6 hr, maximum 50 mg/dose and 300 mg/day. The 12 yr and over sleep-aid dose and the adult allergy dose are the separate rows below.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 1,
                "max": 2,
                "doseBasis": "per-dose",
                "label": "Child over 1 mo — severe allergy/dystonia (max 50 mg/dose; do not use in neonates)", "minAgeMonths": 1, "minAgeExclusive": true, "maxSingleDose_num": 50, "maxDailyDose_num": 300, "maxDose": "50 mg/dose"
            },
            {"min": 25, "max": 50, "unit": "mg/dose", "perKg": false, "route": "Oral/IM/IV", "frequency": "Single dose 30 min before bedtime (sleep aid only — not a scheduled dose)", "doseBasis": "fixed", "label": "Sleep aid — age 12 yr and over, single dose at bedtime (HL)", "notes": "HL sleep aid (PO/IM/IV): age 12 yr and over 25-50 mg given 30 min before bedtime (p.965). This is a single bedtime dose, NOT a scheduled allergy dose — severe allergy/dystonia dosing is the weight-based child row above (max 50 mg/dose, 300 mg/day) and the adult row below (Q4-8 hr, max 400 mg/day).", "minAgeMonths": 144, "maxSingleDose_num": 50, "maxDailyDose_num": 50, "maxDose": "50 mg/dose"},
{"min": 25, "max": 50, "unit": "mg/dose", "perKg": false, "route": "Oral/IM/IV", "frequency": "Every 4-8 hours PRN (severe allergy/dystonia)", "doseBasis": "fixed", "label": "Severe allergy/dystonia — adult, every 4-8 hours (HL adult; max 400 mg/day; child use weight-based row)", "notes": "HL adult severe allergic reaction (anaphylaxis) and dystonic reactions: 25-50 mg/dose PO/IM/IV Q4-8 hr, maximum 400 mg/24 hr (p.965). Children use the weight-based row above (1-2 mg/kg/dose Q6 hr, max 50 mg/dose and 300 mg/day); the 25-50 mg bedtime sleep-aid dose is the separate row above.", "minAgeMonths": 216, "maxSingleDose_num": 50, "maxDailyDose_num": 400, "maxDose": "400 mg/day"}
        ],
        "indications": ["Severe allergy / dystonia (rows in this entry)", "Sleep aid (older-child row)", "Allergic conditions (antihistamine)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.965 (Diphenhydramine monograph)"
    },
    {
        "id": "fx-docusate",
        "name": "Docusate",
        "category": "gastrointestinal",
        "doses": [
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
        "indications": ["Constipation — stool softener"],
        "contraindications": [],
        "formulations": [
            "Tabs: 50 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.967 (Docusate monograph)"
    },
    {
        "id": "fx-dornase-alfa-dnase",
        "name": "Dornase Alfa/dnase",
        "category": "respiratory",
        "doses": [
            {
                "route": "Nebulized",
                "frequency": "Once daily",
                "notes": "HL cystic fibrosis: child 3 mo to under 5 yr (limited data) 2.5 mg nebulized once daily; child 5 yr and over/adult 2.5 mg once daily, some may benefit from BID (Harriet Lane 24e p.969).",
                "unit": "mg",
                "perKg": false,
                "value": 2.5,
                "doseBasis": "fixed",
                "maxSingleDose_num": 2.5, "maxDose": "2.5 mg/dose", "label": "Cystic fibrosis nebulized — age 3 mo and over (3 mo to under 5 yr limited data; 5 yr and over standard, some may benefit BID)", "minAgeMonths": 3
            }
        ],
        "indications": [
            "Cystic fibrosis"
        ],
        "contraindications": [
            "patients with hypersensitivity to epoetin alfa"
        ],
        "formulations": [
            "Tabs: 20, 50, 75, 100, 150 mg Delayed-release caps (Oracea and generics): 40 mg Delayed-release tabs:"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.969 (Dornase Alfa/dnase monograph)"
    },
    {
        "id": "fx-doxycycline",
        "name": "Doxycycline",
        "category": "antibiotic",
        "doses": [
            {
                "route": "PO/IV",
                "frequency": "Twice daily",
                "notes": "45 kg and under: 2.2 mg/kg/dose PO/IV BID, max 200 mg/day; over 45 kg: 100 mg/dose BID (Harriet Lane 24e p.969). Age/indication restrictions in monograph. HL tooth-enamel risk under 8 yr with indication exceptions in monograph; neonatal use not in this row (p.969).",
                "maxDose": "200 mg/day",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 2.2,
                "maxDailyDose_num": 200,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child 1 mo and over and 45 kg and under, BID (HL weight band; under-8-yr restrictions in notes)",
                "maxWeightKg": 45,
                "minAgeMonths": 1
            },
            {
                "route": "IV",
                "frequency": "Twice daily",
                "notes": "100 mg/dose IV, Twice daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "mg/dose",
                "perKg": false,
                "value": 100,
                "doseBasis": "fixed",
                "label": "Over 8 yr AND over 45 kg (younger/lighter: weight-based row) — HL max 200 mg/day structured","maxDailyDose_num":200,"maxDose":"200 mg/day",
                "minAgeMonths": 96,
                "minAgeExclusive": true,
                "minWeightKg": 45,
                "minWeightExclusive": true
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Harriet Lane doxycycline (p.969): 2.2 mg/kg/dose BID (45 kg and under). A once-daily row under-doses; use the BID row. This row is not calculable.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 2.2,
                "doseBasis": "non-calculable",
                "label": "UNVERIFIED frequency — HL dose is twice daily, not once daily; do not use this row",
                "calculable": false
            }
        ],
        "indications": ["Bacterial infections (susceptible organisms)", "Acne / periodontitis and other monograph uses (age restrictions in notes)"],
        "contraindications": [
            "PO once daily Periodontitis"
        ],
        "formulations": [
            "Caps: 50, 75, 100, 150 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.969 (Doxycycline monograph)"
    },
    {
        "id": "fx-dronabinol",
        "name": "Dronabinol",
        "category": "other",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 2-4 hours",
                "notes": "5 mg Oral, Every 2-4 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 5,
                "doseBasis": "non-calculable",
                "label": "Antiemetic — BSA-based (5 mg/m2), not a fixed dose", "calculable": false
            }
        ],
        "indications": [
            "Antiemetic",
            "Appetite stimulant"
        ],
        "contraindications": [
            "Patients with history of substance abuse",
            "Mental illness",
            "Allergy to sesame oil (capsules only)"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.970 (Dronabinol monograph)"
    },
    {
        "id": "fx-droperidol",
        "name": "Droperidol",
        "category": "psychiatric",
        "doses": [
{"route": "IM/IV over 2-5 min", "frequency": "Every 6 hours PRN (antiemetic); sedation repeat in 15-30 min if necessary", "unit": "mg/kg/dose", "perKg": true, "min": 0.01, "max": 0.015, "doseBasis": "per-dose", "label": "PER DOSE — child 2-12 yr antiemetic/sedation IM/IV (HL; max 1.25 mg/dose)", "minAgeMonths": 24, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxSingleDose_num": 1.25, "maxDose": "1.25 mg/dose", "notes": "HL child 2-12 yr: 0.01-0.015 mg/kg/dose (max 1.25 mg/dose) IM or IV over 2-5 min; antiemetic interval Q6 hr PRN, sedation repeat in 15-30 min if necessary. Doses over 0.05 mg/kg/dose are excessive and no longer recommended. QT prolongation risk (Harriet Lane 24e p.971)."}
],
        "indications": ["Nausea/vomiting (antiemetic)", "Sedation (row in this entry)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.971 (Droperidol monograph)"
    },
    {
        "id": "fx-elexacaftor-tezacaftor-ivacaftor",
        "name": "Elexacaftor/tezacaftor/ivacaftor",
        "category": "respiratory",
        "doses": [
            {
                "route": "Oral",
                "notes": "80 mg Oral. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 80,
                "doseBasis": "non-calculable",
                "label": "CFTR modulator component — age/weight-banded combination, see monograph", "calculable": false
            },
            {
                "route": "Oral",
                "notes": "50 mg Oral. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 50,
                "doseBasis": "non-calculable",
                "label": "CFTR modulator component — age/weight-banded combination, see monograph", "calculable": false
            },
            {
                "route": "Oral",
                "notes": "100 mg Oral. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 100,
                "doseBasis": "non-calculable",
                "label": "CFTR modulator component — age/weight-banded combination, see monograph", "calculable": false
            }
        ],
        "indications": ["Cystic fibrosis (CFTR modulator combination)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Liver function tests Should not be used Evening dose Use regular dosage All ages: No evening dosage Should not be used a Use not recommended unless benefit exceeds risk"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.972 (Elexacaftor/tezacaftor/ivacaftor monograph)"
    },
    {
        "id": "fx-enalapril-maleate-enalaprilat",
        "name": "Enalapril Maleate (po), Enalaprilat (iv)",
        "category": "cardiovascular",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Start 0.08 mg/kg/day PO once daily up to 5 mg/day; max evaluated 0.58 mg/kg/day up to 40 mg/day (Harriet Lane 24e p.975).",
                "unit": "mg/kg/day",
                "perKg": true,
                "value": 0.08,
                "doseBasis": "per-day",
                "label": "PER DAY — infant/child 1 mo and over, oral starting dose once daily (HL; titration range is in the Enalapril entry — same drug, do not double-count)",
                "minAgeMonths": 1,
                "maxDailyDose_num": 5
            },
            {
                "route": "IV",
                "frequency": "Every 8-24 hours",
                "notes": "IV 0.005-0.01 mg/kg/dose Q8-24 hr, max 1.25 mg/dose (Harriet Lane 24e p.975).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.005,
                "max": 0.01,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child IV enalaprilat (HL)",
                "minAgeMonths": 1,
                "maxSingleDose_num": 1.25
            }
        ],
        "indications": ["Hypertension", "Heart failure / proteinuria (ACE-inhibitor monograph uses)"],
        "contraindications": [],
        "formulations": [
            "Enalapril: Tabs (Vasotec and generics): 2.5, 5, 10, 20 mg (scored) Oral solution (Epaned and generics): 1 mg/mL (150 mL); may contain sodium benzoate",
            "Oral suspension: 0.1, 1 mg/mL Enalaprilat:"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.975 (Enalapril Maleate (po), Enalaprilat (iv) monograph)"
    },
    {
        "id": "fx-enoxaparin",
        "name": "Enoxaparin",
        "category": "hematologic",
        "doses": [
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
                "notes": "1.3 mg/kg/dose SC every 12 hours from 2 months to under 6 years; anti-Xa guided. Never oral.",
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
                "notes": "1 mg/kg/dose SC every 12 hours at 6 years and older; anti-Xa target is a monitoring range, not a dose. Never oral.",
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
                "notes": "HL DVT prophylaxis with indwelling epidural catheter/neuraxial anaesthesia (2 mo to 18 yr): 1 mg/kg/dose SC every 24 hours, max 40 mg/dose; twice-daily dosing is contraindicated in these patients (Harriet Lane 24e p.977).",
                "doseBasis": "per-dose"
            }
        ],
        "indications": ["Venous thromboembolism treatment", "Venous thromboembolism prophylaxis"],
        "contraindications": [
            "major bleeding, drug-induced thrombocytopenia, and pork hypersensitivity"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.976 (Enoxaparin monograph)",
        "highAlert": true,
        "renalFlag": "caution"
    },
    {
        "id": "fx-epoetin-alfa",
        "name": "Epoetin Alfa",
        "category": "hematologic",
        "doses": [
            {
                "value": 50,
                "unit": "units/kg/dose",
                "perKg": true,
                "route": "SC/IV",
                "frequency": "3 times per week",
                "label": "Anaemia in chronic kidney disease — child/adolescent 3 mo to 16 yr starting dose (HL child/adolescent 16 yr and under; reported range from 3 mo; HL states no unit maximum — no structured cap, titrate to haemoglobin)",
                "minAgeMonths": 3,
                "notes": "Start 50 units/kg/dose SC/IV 3 times weekly; titrate to haemoglobin response. Haemoglobin thresholds in g/dL are targets, not doses.",
                "doseBasis": "per-dose",
                "maxAgeMonths": 204, "maxAgeExclusive": true
            },
            {
                "value": 600,
                "unit": "units/kg/dose",
                "perKg": true,
                "route": "IV",
                "frequency": "Once weekly",
                "label": "Anaemia in cancer — starting dose (5–18 yr)",
                "maxDose": "40000 units/dose",
                "maxSingleDose_num": 40000,
                "notes": "Start 600 units/kg IV once weekly (maximum 40,000 units). Specialist use.",
                "adultMaxDose_num": 40000,
                "doseBasis": "per-dose",
                "minAgeMonths": 60,
                "maxAgeMonths": 216
            }
        ,
{"value": 250, "unit": "units/kg/dose", "perKg": true, "route": "SC", "frequency": "3 times per week x 10 doses", "doseBasis": "per-dose", "label": "PER DOSE \u2014 neonate, anaemia of prematurity (HL; alternative regimens in notes; HL states no unit maximum \u2014 no structured cap)", "maxAgeMonths": 1, "maxAgeExclusive": true, "notes": "HL anaemia of prematurity (many regimens exist): 250 units/kg/dose SC 3 times per week x 10 doses; alternatively 200-400 units/kg/dose IV/SC 3-5 times per week for 2-6 wk (total 600-1400 units/kg/week), with supplemental iron 3-6 mg elemental iron/kg/day (p.982). HL states no mg/unit maximum for this row \u2014 no structured cap. Specialist neonatal use."},
{"value": 900, "unit": "units/kg/dose", "perKg": true, "route": "IV", "frequency": "Once weekly (dose increase, see notes)", "doseBasis": "per-dose", "label": "PER DOSE \u2014 child/adolescent 5 yr and over, anaemia in cancer dose increase (HL; max 60000 units/dose)", "minAgeMonths": 60, "maxAgeMonths": 216, "maxSingleDose_num": 60000, "maxDose": "60000 units/dose", "notes": "HL anaemia in cancer, increasing dose (weekly regimen): if no Hb increase over 1 g/dL and Hb remains under 10 g/dL after initial 4 wk, child increase to 900 units/kg/dose IV (max 60000 units) once weekly (p.981). Starting dose 600 units/kg weekly is the row above; discontinue after 8 wk if transfusions still required or no Hb response."}
],
        "indications": ["Anaemia of chronic kidney disease", "Chemotherapy-associated anaemia", "Anaemia of prematurity (row in this entry)"],
        "contraindications": [
            "IV once weekly"
        ],
        "formulations": [],
        "monitoring": [
            "Monitor Hct, BP, clotting times, platelets, BUN, serum creatinine"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.981 (Epoetin Alfa monograph)"
    },
    {
        "id": "fx-epoprostenol",
        "name": "Epoprostenol",
        "category": "respiratory",
        "doses": [
            {
                "route": "IV infusion / Inhaled (ICU specialist)",
                "notes": "Epoprostenol is a specialist ICU infusion/inhaled therapy titrated by protocol; no fixed weight-based dose is calculated here. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "calculable": false,
                "label": "Specialist ICU therapy \u2014 dose by protocol, not weight-calculable here"
            }
        ],
        "indications": [
            "Usual effective dose"
        ],
        "contraindications": [
            "heart failure caused by decreased left ventricular ejection fraction"
        ],
        "formulations": [],
        "monitoring": [
            "For IV line interruptions)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.982 (Epoprostenol monograph)",
        "highAlert": true
    },
    {
        "id": "fx-ergocalciferol",
        "name": "Ergocalciferol",
        "category": "vitamin",
        "doses": [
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
        "indications": [
            "Nutritional rickets",
            "Malabsorption"
        ],
        "contraindications": [
            "Malabsorption",
            "PO Vitamin D\u2013resistant rickets",
            "PO Hypoparathyroidism"
        ],
        "formulations": [],
        "monitoring": [
            "Monitor serum Ca 2+ , PO 4 , 25-OH vitamin D (goal level for infant and child: \u2265 20 ng/mL), and alkaline phosphate"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.983 (Ergocalciferol monograph)"
    },
    {
        "id": "fx-ertapenem",
        "name": "Ertapenem",
        "category": "antibiotic",
        "doses": [
{"route": "IV/IM", "frequency": "Every 12 hours", "unit": "mg/kg/dose", "perKg": true, "value": 15, "doseBasis": "per-dose", "label": "PER DOSE — child 1 mo-12 yr IV/IM (HL; max 1 g/day)", "minAgeMonths": 1, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDose_num": 1000, "maxDose": "1000 mg/day", "notes": "HL 1 mo-12 yr: 15 mg/kg/dose IV/IM Q12 hr, max 1 g/24 hr (Harriet Lane 24e p.985). Adolescent/adult is 1 g IV/IM Q24 hr. IM route requires reconstitution with 1% lidocaine and that formulation must not be given IV."},
{"route": "IV", "frequency": "Single pre-procedure dose", "unit": "mg/kg", "perKg": true, "value": 15, "doseBasis": "per-dose", "label": "PER DOSE — child/adolescent surgical prophylaxis, single IV dose (HL) (age: at least 12 mo)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxSingleDose_num": 1000, "maxDose": "1000 mg/dose", "notes": "HL surgical prophylaxis child/adolescent: 15 mg/kg (max 1 g/dose) IV 1 hr before procedure (Harriet Lane 24e p.985)."}
],
        "indications": [
            "Complicated intra-abdominal infection (HL treatment use)",
            "Complicated skin/skin-structure infection, incl. diabetic foot (HL treatment use)",
            "Community-acquired pneumonia (HL treatment use)",
            "Complicated urinary tract infection / pyelonephritis (HL treatment use)",
            "Acute pelvic infection (HL treatment use)",
            "Surgical prophylaxis"
        ],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.985 (Ertapenem monograph)"
    },
    {
        "id": "fx-erythromycin-preparations",
        "name": "Erythromycin Preparations",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 12 hours",
                "notes": "HL neonatal erythromycin (EES): 20 mg/kg/day divided Q12 hr under 1.2 kg / 0-7 days; 30 divided Q8 hr at 1.2-2 kg; 30-40 divided Q6-8 hr at 2 kg and over (p.986).",
                "unit": "mg/kg/day",
                "perKg": true,
                "doseBasis": "per-day",
                "label": "PER DOSE — neonate 1 mo and under, weight/PNA-banded table (see notes; not calculable from one row)",
                "calculable": false,
                "maxAgeMonths": 1,
                "min": 20,
                "max": 40
            },
            {"min": 30, "max": 40, "unit": "mg/kg/day", "perKg": true, "route": "Oral (EES)", "frequency": "Divided Q6-8 hr (daily total)", "doseBasis": "per-day", "label": "DAILY TOTAL — neonate over 7 days to 1 mo and under at 2 kg and over, divided Q6-8 hr (HL neonatal band; NOT a single dose)", "notes": "HL neonatal EES: at 2 kg and over, 0-7 days old 20 mg/kg/day divided Q12 hr; OVER 7 days 30-40 mg/kg/day divided Q6-8 hr (this row). At 1.2-2 kg over 7 days: 30 mg/kg/day divided Q8 hr (p.986). Chlamydia (50 mg/kg/day divided Q6 hr x 14 days, capped at 2 g/day) is a different indication — that cap does not belong to this row.", "minAgeMonths": 0.233, "minAgeExclusive": true, "maxAgeMonths": 1, "minWeightKg": 2, "maxDailyDosePerKg_num": 40},
            {
                "route": "Oral",
                "frequency": "Every 6-8 hours",
                "notes": "Daily total — NOT a single dose. 30–50 mg/kg/day Oral, Every 6-8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child 30-50 mg/kg/day (p.986).",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 30,
                "max": 50,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — infant/child 1 mo and over, oral divided Q6-8 hr (HL 'child' figure; neonatal bands separate; NOT a single dose)",
                "minAgeMonths": 1,
                "maxDailyDose_num": 4000,
                "maxDose": "4000 mg/day"
            }
        ],
        "indications": ["Bacterial infections (susceptible organisms, incl. atypical pathogens)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 250 mg Erythromycin lactobionate (Erythrocin and generics):"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.986 (Erythromycin Preparations monograph)"
    },
    {
        "id": "fx-escitalopram",
        "name": "Escitalopram",
        "category": "psychiatric",
        "doses": [
                {
                    "route": "Oral",
                    "frequency": "Once daily",
                    "notes": "HL depression 12 yr and over/adolescent: start 10 mg PO once daily; if needed after 3 weeks may increase to 20 mg once daily (maximum in this row). Adult increase may occur after 1 week (Harriet Lane 24e p.987).",
                    "unit": "mg",
                    "perKg": false,
                    "value": 10,
                    "doseBasis": "fixed",
                    "label": "Age 12 yr and over, depression starting dose (HL; max 20 mg/day)",
                    "minAgeMonths": 144,
                    "maxDailyDose_num": 20,
                    "maxSingleDose_num": 20,
                    "maxDose": "20 mg/day"
                }
            ],
        "indications": ["Depression", "Anxiety disorders (monograph uses)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 5, 10, 20 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.987 (Escitalopram monograph)"
    },
    {
        "id": "fx-esmolol-hcl",
        "name": "Esmolol HCL",
        "category": "cardiovascular",
        "doses": [
            {
                "route": "IV",
                "frequency": "Single loading dose over 1 min, then maintenance infusion (see notes)",
                "notes": "HL SVT (limited data): loading 100-500 mcg/kg IV over 1 min, then maintenance infusion 25-100 mcg/kg/min titrated upward Q5-10 min as needed (Harriet Lane 24e p.988-989).",
                "unit": "mcg/kg",
                "perKg": true,
                "min": 100,
                "max": 500,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child SVT loading dose IV over 1 min (HL, limited data) (age: at least 1 mo)",
                "minAgeMonths": 1
            }
        ],
        "indications": ["Supraventricular tachycardia rate control", "Hypertension (monograph use)"],
        "contraindications": [
            "sinus bradycardia, >first-degree heart block, and cardiogenic shock or heart failure"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.988 (Esmolol HCL monograph)"
    },
    {
        "id": "fx-etanercept",
        "name": "Etanercept",
        "category": "immunosuppressant",
        "doses": [
            {
                "route": "SC",
                "notes": "0.8 mg/kg/dose SC once weekly, max 50 mg/dose (max 25 mg per injection site) (Harriet Lane 24e p.990).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 0.8,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 2-17 yr, once weekly SC (HL)",
                "minAgeMonths": 24,
                "maxAgeMonths": 216,
                "maxAgeExclusive": true,
                "maxSingleDose_num": 50,
                "frequency": "Once weekly"
            }
        ],
        "indications": [
            "SC once weekly",
            "Plaque psoriasis"
        ],
        "contraindications": [
            "serious infections, sepsis, or hypersensitivity to any of medication components"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.990 (Etanercept monograph)"
    },
    {
        "id": "fx-ethambutol-hcl",
        "name": "Ethambutol HCL",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "15-25 mg/kg/dose PO once daily only if under 15 yr AND under 40 kg, maximum 1 g/day (weight-based TB dosing, vision monitoring). At 40 kg and over, or 15 yr and over, use the fixed weight-band rows. HL infant/child/adolescent; do not use if visual acuity cannot be assessed (p.992).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 15,
                "max": 25,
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
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "800 mg PO once daily only in the 40-55 kg TB weight band (56-75 kg: 1200 mg; 76-90 kg: 1600 mg; under 40 kg: weight-based). Vision monitoring required. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 800,
                "doseBasis": "fixed",
                "maxSingleDose_num": 800, "maxDailyDose_num": 800, "maxDose": "800 mg/day", "label": "TB weight band 40-55 kg (once daily) — age 1 mo and over at this weight (HL: under 15 yr at 40 kg and over, or 15 yr and over)",
                "minAgeMonths": 1,
                "minWeightKg": 40,
                "maxWeightKg": 55
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "1200 mg PO once daily only in the 56-75 kg TB weight band. Vision monitoring required. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 1200,
                "doseBasis": "fixed",
                "maxSingleDose_num": 1200, "maxDailyDose_num": 1200, "maxDose": "1200 mg/day", "label": "TB weight band 56-75 kg (once daily) — age 1 mo and over at this weight (HL: under 15 yr at 40 kg and over, or 15 yr and over)",
                "minAgeMonths": 1,
                "minWeightKg": 56,
                "maxWeightKg": 75
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "1600 mg PO once daily only in the 76-90 kg TB weight band. Vision monitoring required. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 1600,
                "doseBasis": "fixed",
                "maxSingleDose_num": 1600, "maxDailyDose_num": 1600, "maxDose": "1600 mg/day", "label": "TB weight band 76-90 kg (once daily) — age 1 mo and over at this weight (HL: under 15 yr at 40 kg and over, or 15 yr and over)",
                "minAgeMonths": 1,
                "minWeightKg": 76,
                "maxWeightKg": 90
            }
        ],
        "indications": ["Tuberculosis (combination therapy)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 100, 400 mg; 400-mg tabs may be scored"
        ],
        "monitoring": [
            "Monitor uric acid, liver function, heme status, and renal function"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.992 (Ethambutol HCL monograph)"
    },
    {
        "id": "fx-ethosuximide",
        "name": "Ethosuximide",
        "category": "antiepileptic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "Starting per dose from 10 mg/kg/day divided BID-TID is 5 mg/kg/dose BID; this row spans titration start. Max lesser of 60 mg/kg/day or 2 g/day (Harriet Lane 24e p.992).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 5,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 12 mo to under 6 yr, initial dose (half of HL 10 mg/kg/day divided BID; max initial 250 mg/day)",
                "minAgeMonths": 12,
                "maxDailyDose_num": 250,
                "maxAgeMonths": 72, "maxAgeExclusive": true
            },
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "Harriet Lane ethosuximide (p.992): maintenance 15-40 mg/kg/day divided BID-TID (per dose 7.5-20 mg/kg BID at most, usually lower). This row as written can exceed the daily maximum and is not calculable.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 10,
                "max": 20,
                "doseBasis": "non-calculable",
                "label": "UNVERIFIED basis — HL maintenance is 15-40 mg/kg/DAY divided BID-TID; 10-20 per dose BID exceeds it at the top",
                "calculable": false
            }
        ],
        "indications": ["Absence seizures"],
        "contraindications": [],
        "formulations": [
            "Caps: 250 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.992 (Ethosuximide monograph)"
    },
    {
        "id": "fx-etomidate",
        "name": "Etomidate",
        "category": "sedative",
        "doses": [
            {
                "value": 0.3,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "IV",
                "frequency": "Once (induction)",
                "label": "IV induction — all ages, normotensive usual dose (HL RSI)",
                "maxDose": "20 mg/dose",
                "maxSingleDose_num": 20,
                "notes": "0.3 mg/kg IV once for induction (maximum 20 mg). Hypotensive patients: 0.15 mg/kg/dose (next row). Confirm airway/ventilation support before use.",
                "adultMaxDose_num": 20,
                "doseBasis": "per-dose"
            },
{"value": 0.15, "unit": "mg/kg/dose", "perKg": true, "route": "IV/IO", "frequency": "Once (induction, infuse over 30-60 sec)", "label": "IV/IO induction \u2014 all ages, hypotensive patient (HL RSI)", "maxDose": "20 mg/dose", "maxSingleDose_num": 20, "adultMaxDose_num": 20, "doseBasis": "per-dose", "notes": "HL hypotensive RSI: 0.15 mg/kg/dose IV/IO x1 over 30-60 sec, max 20 mg/dose (p.993); normotensive dose is 0.3 mg/kg/dose (row above). Not recommended in septic shock (adrenocortical suppression). Confirm airway/ventilation support before use."}
],
        "indications": ["Rapid sequence intubation \u2014 IV/IO induction (normotensive and hypotensive rows)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.993 (Etomidate monograph)",
        "highAlert": true
    },
    {
        "id": "fx-famciclovir",
        "name": "Famciclovir",
        "category": "antiviral",
        "doses": [
{"route": "Oral", "frequency": "Every 8 hours x 7-10 days (herpes zoster)", "unit": "mg", "perKg": false, "value": 500, "doseBasis": "fixed", "label": "Herpes zoster — 45 kg and over, all ages (HL child/adolescent/adult weight band; no HL age floor stated)", "maxSingleDose_num": 500, "maxDailyDose_num": 1500, "maxDose": "500 mg/dose", "minWeightKg": 45, "notes": "HL child 45 kg and over, adolescent and adult, herpes zoster: 500 mg PO Q8 hr x 7-10 days, started promptly (within 48 hr of rash ideally) (Harriet Lane 24e p.993). No paediatric dose below 45 kg in HL and no HL age floor - the 45 kg weight gate is the population limit. Other HL regimens at 45 kg and over: genital herpes first episode immunocompetent 250 mg Q8 hr x 7-10 days, immunocompromised 500 mg Q12 hr x 5-10 days. Renal adjustment applies."}
,
{"value": 250, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 8 hours x 7-10 days (genital herpes, first episode, immunocompetent)", "doseBasis": "fixed", "label": "Genital herpes first episode, immunocompetent \u2014 45 kg and over, all ages (HL weight band)", "minWeightKg": 45, "maxSingleDose_num": 250, "maxDailyDose_num": 750, "maxDose": "250 mg/dose", "notes": "HL child 45 kg and over/adolescent/adult, genital herpes first episode, immunocompetent: 250 mg PO Q8 hr x 7-10 days (p.993). HL: no efficacy data for children 1 to under 12 yr for genital herpes \u2014 specialist decision in that age group despite the weight gate."},
{"value": 500, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 12 hours x 5-10 days (immunocompromised)", "doseBasis": "fixed", "label": "Genital herpes (first/recurrent) or herpes labialis, immunocompromised \u2014 45 kg and over, all ages (HL weight band)", "minWeightKg": 45, "maxSingleDose_num": 500, "maxDailyDose_num": 1000, "maxDose": "500 mg/dose", "notes": "HL immunocompromised at 45 kg and over: genital herpes first episode 500 mg PO Q12 hr x 5-10 days; recurrent genital herpes 500 mg Q12 hr x 5-10 days; recurrent herpes labialis 500 mg Q12 hr x 5-10 days (p.993-994). No efficacy data 1 to under 12 yr for genital herpes/labialis per HL."},
{"value": 1000, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 12 hours x 1 day (recurrent genital herpes, immunocompetent; start within 1 day of lesion onset)", "doseBasis": "fixed", "label": "Recurrent genital herpes, immunocompetent, 1-day regimen \u2014 45 kg and over, all ages (HL weight band)", "minWeightKg": 45, "maxSingleDose_num": 1000, "maxDailyDose_num": 2000, "maxDose": "1000 mg/dose", "notes": "HL recurrent genital herpes, immunocompetent: 1000 mg PO Q12 hr x 1 day (alternative 125 mg Q12 hr x 5 days, next row), initiated within 1 day of lesion onset (p.994). No efficacy data 1 to under 12 yr per HL."},
{"value": 125, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 12 hours x 5 days (recurrent genital herpes, immunocompetent alternative)", "doseBasis": "fixed", "label": "Recurrent genital herpes, immunocompetent, 5-day alternative \u2014 45 kg and over, all ages (HL weight band)", "minWeightKg": 45, "maxSingleDose_num": 125, "maxDailyDose_num": 250, "maxDose": "125 mg/dose", "notes": "HL recurrent genital herpes, immunocompetent alternative regimen: 125 mg PO Q12 hr x 5 days (p.994). No efficacy data 1 to under 12 yr per HL."},
{"value": 250, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 12 hours, up to 1 year then reassess (suppression, immunocompetent)", "doseBasis": "fixed", "label": "Suppression of recurrent genital herpes, immunocompetent \u2014 45 kg and over, all ages (HL weight band)", "minWeightKg": 45, "maxSingleDose_num": 250, "maxDailyDose_num": 500, "maxDose": "250 mg/dose", "notes": "HL suppression of recurrent genital herpes, immunocompetent: 250 mg PO Q12 hr up to 1 yr, then reassess; safety/efficacy beyond 1 yr not established (p.994)."},
{"value": 1500, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Single dose x 1 (recurrent herpes labialis, immunocompetent)", "doseBasis": "fixed", "label": "Recurrent herpes labialis, immunocompetent, single dose \u2014 45 kg and over, all ages (HL weight band)", "minWeightKg": 45, "maxSingleDose_num": 1500, "maxDailyDose_num": 1500, "maxDose": "1500 mg/dose", "notes": "HL recurrent herpes labialis, immunocompetent: 1500 mg PO x 1 (p.994). HL: efficacy not established for labialis in children 12 to under 18 yr, and no efficacy data 1 to under 12 yr \u2014 specialist decision in adolescents despite the weight gate."}
],
        "indications": ["Herpes zoster", "Genital herpes (first/recurrent, suppression)", "Herpes labialis"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.993 (Famciclovir monograph)"
    },
    {
        "id": "fx-felbamate",
        "name": "Felbamate",
        "category": "antiepileptic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Three times daily",
                "notes": "Daily total \u2014 NOT a single dose. 1200 mg/day Oral, Three times daily. This is a DAILY TOTAL, not a single dose \u2014 divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded \u2014 confirm the band before prescribing.",
                "maxDose": "3600 mg/day",
                "unit": "mg/day",
                "perKg": false,
                "value": 1200,
                "maxDailyDose_num": 3600,
                "adultMaxDose_num": 3600,
                "doseBasis": "non-calculable",
                "label": "Daily total \u2014 NOT a single dose \u2014 population band not encoded, see notes",
                "calculable": false
            }
        ],
        "indications": ["Lennox-Gastaut syndrome seizures (adjunctive)", "Partial seizures (monograph use)"],
        "contraindications": [
            "blood dyscrasias or hepatic dysfunction (prior or current), and hypersensitivity to meprobamate"
        ],
        "formulations": [
            "Tabs: 400, 600 mg"
        ],
        "monitoring": [
            "Monitor liver enzymes, bilirubin, CBC with differential, and platelets at baseline and every 1\u20132 wk"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.995 (Felbamate monograph)"
    },
    {
        "id": "fx-fexofenadine-pseudoephedrine",
        "name": "Fexofenadine / Pseudoephedrine",
        "category": "antihistamine",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "HL 12 yr and over: fexofenadine 180 mg PO once daily (seasonal rhinitis) or Allegra-D 24 Hour 1 tablet (180 mg + pseudoephedrine 240 mg) once daily; Allegra-D 12 Hour is 60 mg + 120 mg BID (Harriet Lane 24e p.998).",
                "unit": "mg",
                "perKg": false,
                "value": 180,
                "doseBasis": "fixed",
                "maxSingleDose_num": 180, "maxDailyDose_num": 180, "maxDose": "180 mg/day", "label": "Fexofenadine 180 mg / Allegra-D 24 Hour — adolescent/adult 12 yr and over, once daily (HL)", "minAgeMonths": 144
            },
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "HL fexofenadine 2-11 yr: 30 mg PO BID (Harriet Lane 24e p.998). Combination pseudoephedrine products are 12 yr and over.",
                "unit": "mg",
                "perKg": false,
                "value": 30,
                "doseBasis": "fixed",
                "maxSingleDose_num": 30, "maxDailyDose_num": 60, "maxDose": "60 mg/day", "label": "Fexofenadine component ONLY — child 2-11 yr, BID (HL; NOT the pseudoephedrine combination, which is 12 yr and over)", "minAgeMonths": 24, "maxAgeMonths": 144, "maxAgeExclusive": true
            },
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "HL fexofenadine 6 mo to under 2 yr: 15-30 mg PO BID (Harriet Lane 24e p.998).",
                "unit": "mg",
                "perKg": false,
                "min": 15,
                "max": 30,
                "doseBasis": "fixed",
                "maxSingleDose_num": 30, "maxDailyDose_num": 60, "maxDose": "60 mg/day", "label": "Fexofenadine component ONLY — infant/child 6 mo to under 2 yr, BID (HL; NOT the pseudoephedrine combination, which is 12 yr and over)", "minAgeMonths": 6, "maxAgeMonths": 24, "maxAgeExclusive": true
            }
        ],
        "indications": ["Allergic rhinitis with nasal congestion (combination, older-child row)", "Allergic rhinitis/urticaria (fexofenadine-only younger-child rows)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.998 (Fexofenadine ± pseudoephedrine monograph)"
    },
    {
        "id": "fx-fidaxomicin",
        "name": "Fidaxomicin",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "Age 6 mo and over: 16 mg/kg/dose PO BID x 10 days, max 200 mg/dose, or fixed weight bands (Harriet Lane 24e p.998).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 16,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 6 mo and over C. difficile treatment (HL)",
                "minAgeMonths": 6,
                "maxSingleDose_num": 200
            }
        ],
        "indications": ["Clostridioides difficile infection treatment"],
        "contraindications": [],
        "formulations": [
            "Oral suspension: 40 mg/mL (136 mL); contains sodium benzoate"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.998 (Fidaxomicin monograph)"
    },
    {
        "id": "fx-filgrastim",
        "name": "Filgrastim",
        "category": "hematologic",
        "doses": [
            {
                "route": "IV/SC",
                "frequency": "Once daily",
                "notes": "5 mcg/kg/dose IV/SC once daily until ANC recovery per monograph (Harriet Lane 24e p.999).",
                "unit": "mcg/kg/dose",
                "perKg": true,
                "value": 5,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child chemotherapy neutropenia, once daily (HL) (age: at least 1 mo)",
                "minAgeMonths": 1
            }
        ],
        "indications": ["Chemotherapy-associated neutropenia", "Neutropenia support (colony-stimulating factor)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Monitor CBC, uric acid, and LFTs"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.999 (Filgrastim monograph)"
    },
    {
        "id": "fx-flucytosine",
        "name": "Flucytosine",
        "category": "antifungal",
        "doses": [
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
        "indications": ["Serious fungal infections, incl. cryptococcal disease (combination therapy)"],
        "contraindications": [
            "The first trimester of pregnancy"
        ],
        "formulations": [
            "Ancobon, 5-FC, 5-Fluorocytosine, and generics Antifungal agent C 3 Yes Yes No Caps: 250, 500 mg"
        ],
        "monitoring": [
            "Serum concentrations): 50\u2013150 mg/kg/24 hr PO \u00f7 Q6 hr Monitor CBC, BUN, serum creatinine, alkaline phosphatase, AST, and ALT"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1001 (Flucytosine monograph)"
    },
    {
        "id": "fx-fludrocortisone-acetate",
        "name": "Fludrocortisone Acetate",
        "category": "steroid",
        "doses": [
            {
                "min": 0.05,
                "max": 0.3,
                "unit": "mg/day",
                "perKg": false,
                "route": "Oral",
                "frequency": "Once daily",
                "label": "Mineralocorticoid replacement — titrate by age/condition (daily total)",
                "notes": "0.05–0.3 mg PO once daily depending on indication (usual replacement at the lower end; congenital adrenal hyperplasia may need the higher end). Fixed daily amount, not per kg and not IV. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "doseBasis": "non-calculable",
                "calculable": false
            }
        ],
        "indications": ["Mineralocorticoid replacement — adrenal insufficiency / salt-wasting conditions"],
        "contraindications": [
            "PO once daily"
        ],
        "formulations": [
            "Tabs: 0.1 mg",
            "Oral suspension: 0.1 mg/mL Infant and child: 0.05\u20130.1 mg/24 hr PO once daily Congenital adrenal hyperplasia: 0.05\u20130.3 mg/24 hr"
        ],
        "monitoring": [
            "Monitor BP and serum electrolytes"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1002 (Fludrocortisone Acetate monograph)"
    },
    {
        "id": "fx-flunisolide",
        "name": "Flunisolide",
        "category": "steroid",
        "doses": [
            {
                "route": "Intranasal",
                "frequency": "Twice daily",
                "notes": "25 mcg per nostril Intranasal; age-banded sprays, max 200 mcg/day (6-14 yr) to 400 mcg/day (adult). Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mcg",
                "perKg": false,
                "value": 25,
                "doseBasis": "non-calculable",
                "label": "Nasal spray — sprays per nostril by age (see notes)",
                "calculable": false
            },
            {
                "route": "Intranasal",
                "frequency": "Twice daily",
                "notes": "50 mcg per nostril Intranasal; age-banded sprays, max 200 mcg/day (6-14 yr) to 400 mcg/day (adult). Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mcg",
                "perKg": false,
                "value": 50,
                "doseBasis": "non-calculable",
                "label": "Nasal spray — sprays per nostril by age (see notes)",
                "calculable": false
            }
        ],
        "indications": [
            "Nasal solution"
        ],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1003 (Flunisolide monograph)"
    },
    {
        "id": "fx-fluoxetine-hydrochloride",
        "name": "Fluoxetine Hydrochloride",
        "category": "psychiatric",
        "doses": [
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
        "indications": [
            "Depression",
            "Obsessive-compulsive disorder"
        ],
        "contraindications": [],
        "formulations": [
            "Oral solution: 20 mg/5 mL (120 mL); may contain alcohol Caps: 10, 20, 40 mg Delayed-release caps: 90 mg"
        ],
        "monitoring": [
            "Monitor for clinical worsening of depression and suicidal ideation/ behavior following the initiation of therapy or after dose changes"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1004 (Fluoxetine Hydrochloride monograph)"
    },
    {
        "id": "fx-fluticasone-furoate-vilanterol",
        "name": "Fluticasone Furoate + Vilanterol",
        "category": "respiratory",
        "doses": [
            {
                "route": "Inhaled",
                "frequency": "Once daily",
                "notes": "50 mcg Inhaled, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "mcg",
                "perKg": false,
                "value": 50,
                "doseBasis": "fixed",
                "maxSingleDose_num": 50, "maxDailyDose_num": 50, "maxDose": "50 mcg/day", "label": "Combination inhaler — age 5-11 yr", "minAgeMonths": 60, "maxAgeMonths": 144, "maxAgeExclusive": true
            },
            {
                "route": "Inhaled",
                "frequency": "Once daily",
                "notes": "100 mcg Inhaled, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "mcg",
                "perKg": false,
                "value": 100,
                "doseBasis": "fixed",
                "maxSingleDose_num": 100, "maxDailyDose_num": 100, "maxDose": "100 mcg/day", "label": "Combination inhaler — age 12 yr and over", "minAgeMonths": 144
            }
        ],
        "indications": [
            "Cg vilanterol once daily"
        ],
        "contraindications": [
            "Cg vilanterol once daily"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1005 (Fluticasone Furoate + Vilanterol monograph)"
    },
    {
        "id": "fx-fluticasone-preparations",
        "name": "Fluticasone Preparations",
        "category": "respiratory",
        "doses": [
            {
                "route": "Inhaled",
                "frequency": "Once daily",
                "notes": "Daily total — NOT a single dose. 200 mcg/day Inhaled, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mcg/day",
                "perKg": false,
                "value": 200,
                "doseBasis": "non-calculable",
                "label": "Fluticasone preparation — route/strength/age-banded (see notes)",
                "calculable": false
            },
            {
                "route": "Inhaled",
                "frequency": "Once daily",
                "notes": "55 mcg Inhaled, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mcg",
                "perKg": false,
                "value": 55,
                "doseBasis": "non-calculable",
                "label": "Fluticasone preparation — route/strength/age-banded (see notes)", "calculable": false
            },
            {
                "route": "Inhaled",
                "notes": "Daily total — NOT a single dose. 88 mcg/day Inhaled. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mcg/day",
                "perKg": false,
                "value": 88,
                "doseBasis": "non-calculable",
                "label": "Fluticasone preparation — route/strength/age-banded (see notes)",
                "calculable": false
            }
        ],
        "indications": ["Asthma maintenance (inhaled)", "Allergic rhinitis (nasal) and eczema (topical) — preparation-specific rows"],
        "contraindications": [
            "Ointment"
        ],
        "formulations": [],
        "monitoring": [
            "Closely in hepatic impairment"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1006 (Fluticasone Preparations monograph)"
    },
    {
        "id": "fx-fluticasone-propionate-and-salmeterol",
        "name": "Fluticasone Propionate and Salmeterol",
        "category": "respiratory",
        "doses": [
            { "value": 100, "unit": "mcg", "perKg": false, "route": "Inhaled (DPI)", "frequency": "One inhalation twice daily", "doseBasis": "fixed", "label": "Combination DPI (Advair Diskus 100/50) — age 4 yr and over, one inhalation BID, figure = fluticasone component only (HL starting strength; max 500/50 one inhalation BID at 12 yr and over)", "notes": "HL Advair Diskus without prior inhaled steroid: 4-11 yr start one inhalation BID of 100 mcg fluticasone + 50 mcg salmeterol; 12 yr and over start 100/50 or 250/50 one inhalation BID, max 500/50 one inhalation BID (p.1008). Figure shown is the fluticasone component per inhalation.", "minAgeMonths": 48 },
            { "value": 90, "unit": "mcg", "perKg": false, "route": "Inhaled (MDI)", "frequency": "Two inhalations twice daily", "doseBasis": "fixed", "label": "Combination MDI (Advair HFA 45/21) — age 12 yr and over, TWO inhalations BID, figure = fluticasone component only (HL starting strength; max two inhalations BID of 230/21)", "notes": "HL Advair HFA 12 yr and over: start TWO inhalations BID of 45 mcg fluticasone + 21 mcg salmeterol per inhalation (90 mcg fluticasone per dose, as shown), or 115/21 strength; max two inhalations BID of 230/21 (p.1008). 45 mcg is the per-puff strength, not the dose.", "minAgeMonths": 144 },
            { "value": 55, "unit": "mcg", "perKg": false, "route": "Inhaled (breath-activated)", "frequency": "One inhalation twice daily", "doseBasis": "fixed", "label": "Combination breath-activated inhaler (AirDuo 55/14) — age 12 yr and over, one inhalation BID, figure = fluticasone component only (HL starting strength; max 232/14 one inhalation BID)", "notes": "HL AirDuo RespiClick/Digihaler 12 yr and over: start one inhalation BID of 55 mcg fluticasone + 14 mcg salmeterol; max one inhalation BID of 232/14 (p.1008). Figure shown is the fluticasone component per inhalation.", "minAgeMonths": 144 }
        ],
        "indications": ["Asthma maintenance (inhaled corticosteroid + long-acting beta-agonist)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1008 (Fluticasone Propionate and Salmeterol monograph)"
    },
    {
        "id": "fx-fluvoxamine",
        "name": "Fluvoxamine",
        "category": "psychiatric",
        "doses": [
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
        "indications": ["Obsessive-compulsive disorder (OCD starting-dose rows)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Monitor for clinical worsening of depression and suicidal ideation/behavior following the initiation of therapy or after dose changes"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1011 (Fluvoxamine monograph)"
    },
    {
        "id": "fx-fomepizole",
        "name": "Fomepizole",
        "category": "antidote",
        "doses": [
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
        "indications": ["Ethylene glycol poisoning (antidote)", "Methanol poisoning (antidote)"],
        "contraindications": [
            "hypersensitivity to any components or other pyrazole compounds"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1012 (Fomepizole monograph)"
    },
    {
        "id": "fx-foscarnet",
        "name": "Foscarnet",
        "category": "antiviral",
        "doses": [
            {
                "value": 180,
                "unit": "mg/kg/day",
                "perKg": true,
                "route": "IV infusion",
                "frequency": "Every 8-12 hours",
                "label": "Induction — infant/child/adolescent 1 mo and over (daily total, HL; HL states no mg maximum — no structured cap; NOT a single dose)",
                "minAgeMonths": 1,
                "notes": "Induction daily total 180 mg/kg/day IV divided every 8–12 hours (60 mg/kg every 8 hours or 90 mg/kg every 12 hours). Daily total, not a single dose.",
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
                "notes": "Maintenance 90–120 mg/kg IV once daily. Renal function and electrolytes require close monitoring.",
                "doseBasis": "per-dose", "maxDailyDosePerKg_num": 120
            }
        ],
        "indications": ["CMV disease/retinitis and acyclovir-resistant herpesvirus infection \u2014 IV induction/maintenance rows"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1013 (Foscarnet monograph)"
    },
    {
        "id": "fx-ganciclovir",
        "name": "Ganciclovir",
        "category": "antiviral",
        "doses": [
            {
                "route": "IV",
                "frequency": "Every 12 hours",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 6,
                "label": "Congenital CMV IV — neonate/infant under 3 mo (HL; 12 mg/kg/day divided Q12 hr; IV figure, NOT an oral syrup dose) — HL states no mg maximum — no structured cap",
                "notes": "HL congenital CMV: 6 mg/kg/dose IV Q12 hr, then transition to oral valganciclovir to complete a total 6-month course (p.1017). Infuse over at least 1 hour; never IM/SC. Adjust in renal failure; neutropenia monitoring. Maintenance for other CMV indications is the separate row below.",
                "doseBasis": "per-dose", "maxDailyDosePerKg_num": 12,
                "maxAgeMonths": 3, "maxAgeExclusive": true
            },
{"value": 5, "unit": "mg/kg/dose", "perKg": true, "route": "IV", "frequency": "Once daily, 7 days/week (or 6 mg/kg/dose once daily 5 days/week)", "doseBasis": "per-dose", "label": "PER DOSE — infant/child/adolescent over 3 mo, CMV maintenance IV (HL) — HL states no mg maximum — no structured cap", "notes": "HL CMV maintenance, infant over 3 mo, child and adolescent: 5 mg/kg/dose IV once daily 7 days/week or 6 mg/kg/dose once daily 5 days/week, after induction (p.1017). Adjust in renal failure; neutropenia monitoring.", "minAgeMonths": 3, "minAgeExclusive": true, "maxDailyDosePerKg_num": 6},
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
{"value": 5, "unit": "mg/kg/dose", "perKg": true, "route": "IV", "frequency": "Every 12 hours x 5-7 days (transplant prevention induction)", "doseBasis": "per-dose", "label": "PER DOSE \u2014 child over 3 mo and adult, CMV transplant-prevention induction IV (HL; 10 mg/kg/day divided Q12 hr; IV figure, NOT an oral syrup dose) \u2014 HL states no mg maximum \u2014 no structured cap", "minAgeMonths": 3, "minAgeExclusive": true, "maxDailyDosePerKg_num": 10, "notes": "HL prevention of CMV in transplant recipients, child and adult: induction 10 mg/kg/day IV divided Q12 hr for 5-7 days, then maintenance (next row) for 100-120 days posttransplant (p.1017). Same figure as CMV-infection induction, shorter duration. Renal adjustment, neutropenia monitoring."},
{"value": 5, "unit": "mg/kg/dose", "perKg": true, "route": "IV", "frequency": "Once daily, 7 days/week (or 6 mg/kg/dose once daily 5 days/week) for 100-120 days posttransplant", "doseBasis": "per-dose", "label": "PER DOSE \u2014 child over 3 mo and adult, CMV transplant-prevention maintenance IV (HL; IV figure, NOT an oral syrup dose) \u2014 HL states no mg maximum \u2014 no structured cap", "minAgeMonths": 3, "minAgeExclusive": true, "maxDailyDosePerKg_num": 6, "notes": "HL prevention of CMV in transplant recipients: IV maintenance 5 mg/kg/dose once daily 7 days/week or 6 mg/kg/dose once daily 5 days/week for 100-120 days posttransplant, after 5-7 day induction (p.1017). Renal adjustment, neutropenia monitoring."},
{"value": 1, "unit": "drop/dose", "perKg": false, "route": "Ophthalmic gel 0.15% (affected eye)", "frequency": "5 times daily (about every 3 hr while awake) until ulcer healed, then three times daily x 7 days", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 2 yr and over, herpetic keratitis ophthalmic gel (HL; NOT an oral syrup dose)", "minAgeMonths": 24, "maxSingleDose_num": 1, "notes": "HL herpetic keratitis (ophthalmic gel/drops), 2 yr and over/adult: apply 1 drop onto affected eye(s) 5 times a day (about Q3 hr while awake) until corneal ulcer healed, then 1 drop TID x 7 days (p.1018). Ophthalmic preparation only \u2014 not systemic ganciclovir."}
],
        "indications": ["Congenital CMV (IV row)", "CMV treatment and maintenance (IV rows)", "CMV prevention in transplant recipients", "Herpetic keratitis (ophthalmic gel row)"],
        "contraindications": [
            "severe neutropenia (ANC <500/microliter) or severe thrombocytopenia (platelets <25,000/microliter)"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1017 (Ganciclovir monograph)",
        "renalFlag": "caution"
    },
    {
        "id": "fx-gatifloxacin",
        "name": "Gatifloxacin",
        "category": "antibiotic",
        "doses": [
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
        "indications": ["Bacterial conjunctivitis (ophthalmic)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1018 (Gatifloxacin monograph)"
    },
    {
        "id": "fx-glucagon-hcl",
        "name": "Glucagon HCL",
        "category": "endocrine",
        "doses": [
            {
                "route": "IM/SC/IV",
                "notes": "Under 20 kg: 0.5 mg/dose or 0.02-0.03 mg/kg/dose IM/IV/SC Q15-20 min PRN; 20 kg and over: 1 mg/dose (Harriet Lane 24e p.1020).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.02,
                "max": 0.03,
                "doseBasis": "per-dose",
                "frequency": "Every 15-20 minutes PRN",
                "maxSingleDose_num": 0.5, "maxDose": "0.5 mg/dose",
                "label": "PER DOSE — neonate/infant/child under 20 kg hypoglycaemia (HL)",
                "maxWeightKg": 20,
                "maxWeightExclusive": true
            },
            {
                "route": "IM/SC/IV",
                "notes": "HL hypoglycaemia injectable (p.1020): child 20 kg and over and adult 1 mg/dose IM/IV/SC Q15-20 min PRN; under 20 kg is 0.5 mg/dose (or 0.02-0.03 mg/kg/dose) — row above. Do not delay glucose infusion.",
                "unit": "mg/dose",
                "perKg": false,
                "value": 1,
                "doseBasis": "fixed",
                "frequency": "Every 15-20 minutes PRN",
                "maxSingleDose_num": 1, "maxDose": "1 mg/dose",
                "label": "PER DOSE — neonate/infant/child/adolescent/adult, 20 kg and over, hypoglycaemia 1 mg/dose (HL child 20 kg and over and adult figure)",
                "minWeightKg": 20
            },
            {
                "route": "Intranasal",
                "frequency": "Single intranasal dose; may repeat once after 15 minutes if no response",
                "notes": "HL p.1020: intranasal glucagon 3 mg (1 actuation) into one nostril x1 at 4 yr and over; if no response after 15 min an additional 3 mg dose may be given. Nasal powder only — NOT IM/SC/IV (Harriet Lane 24e p.1020).",
                "unit": "mg",
                "perKg": false,
                "value": 3,
                "doseBasis": "fixed",
                "maxSingleDose_num": 3, "maxDose": "3 mg/dose",
                "label": "Nasal glucagon 3 mg intranasal — age 4 yr and over", "minAgeMonths": 48
            }
        ],
        "indications": ["Hypoglycaemia (rescue treatment)"],
        "contraindications": [
            "Insulinoma, pheochromocytoma, glucagonoma",
            "History of hypersensitivity to glucagon",
            "Components"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1020 (Glucagon HCL monograph)"
    },
    {
        "id": "fx-glycerin",
        "name": "Glycerin",
        "category": "gastrointestinal",
        "doses": [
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
        "indications": ["Constipation (rectal suppository/enema)"],
        "contraindications": [
            "TID\u2013QID"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1021 (Glycerin monograph)"
    },
    {
        "id": "fx-granisetron",
        "name": "Granisetron",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "IV",
                "frequency": "15-60 min before chemotherapy; may repeat 2-3 times at \u226510-min intervals after chemotherapy (within 24 hr)",
                "notes": "IV child 2 yr and over: 10-20 mcg/kg/dose 15-60 min before chemotherapy, may repeat 2-3 times at \u226510-min intervals following chemotherapy (within 24 hr); max 3 mg/dose or 9 mg/day (Harriet Lane 24e p.1022).",
                "unit": "mcg/kg/dose",
                "perKg": true,
                "min": 10,
                "max": 20,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 2 yr and over IV antiemetic (HL figure is IV, not oral)",
                "minAgeMonths": 24,
                "maxSingleDose_num": 3000,
                "maxDailyDose_num": 9000,
                "maxDose": "3000 mcg/dose"
            },
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "HL infant/child/adolescent PO 40 mcg/kg/dose BID for moderately/low emetogenic chemotherapy, first dose 1 hr before chemotherapy (Harriet Lane 24e p.1022). HL states NO paediatric PO maximum; the 1000 mcg/dose and 2000 mcg/day caps on this row are DERIVED from the HL adult PO ceiling of 2 mg/24 hr as a safety limit, not an HL paediatric figure - a deliberate, labelled derivation.",
                "unit": "mcg/kg/dose",
                "perKg": true,
                "value": 40,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child/adolescent 1 mo and over, oral antiemetic BID (HL figure; cap DERIVED from HL adult PO ceiling 2 mg/day - HL states no paediatric PO maximum)",
                "maxSingleDose_num": 1000,
                "maxDailyDose_num": 2000,
                "maxDose": "1000 mcg/dose",
                "minAgeMonths": 1
            }
        ],
        "indications": ["Chemotherapy-induced nausea and vomiting prevention/treatment (IV and oral rows)", "Postoperative / radiation-induced nausea and vomiting (monograph uses)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 1 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1022 (Granisetron monograph)"
    },
    {
        "id": "fx-griseofulvin",
        "name": "Griseofulvin",
        "category": "antifungal",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily to twice daily",
                "notes": "Microsize: 20-25 mg/kg/day PO divided once daily-BID over 2 yr, with fatty food (Harriet Lane 24e p.1023). Daily total.",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 20,
                "max": 25,
                "doseBasis": "per-day",
                "label": "PER DAY — child over 2 yr microsize, daily total once daily-BID (HL; max 1 g/day)",
                "minAgeMonths": 24,
                "minAgeExclusive": true, "maxDailyDose_num": 1000, "maxDose": "1000 mg/day"
            },
            {
                "route": "Oral",
                "frequency": "Once daily to twice daily",
                "notes": "Ultramicrosize: 10-15 mg/kg/day PO divided once daily-BID over 2 yr (Harriet Lane 24e p.1023). Daily total; formulations are not interchangeable mg-for-mg.",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 10,
                "max": 15,
                "doseBasis": "per-day",
                "label": "PER DAY — child over 2 yr ultramicrosize, daily total once daily-BID (HL; max 750 mg/day)",
                "minAgeMonths": 24,
                "minAgeExclusive": true, "maxDailyDose_num": 750, "maxDose": "750 mg/day"
            }
        ],
        "indications": ["Dermatophyte (tinea) fungal infections — microsize and ultramicrosize rows"],
        "contraindications": [],
        "formulations": [
            "Tabs: 500 mg",
            "Oral suspension: 125 mg/5 mL (120 mL); contains 0.2% alcohol, parabens, and propylene glycol Ultramicrosize:"
        ],
        "monitoring": [
            "Monitor hematologic, renal, and hepatic function"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1023 (Griseofulvin monograph)"
    },
    {
        "id": "fx-guanfacine",
        "name": "Guanfacine",
        "category": "psychiatric",
        "doses": [
{"route": "Oral (immediate-release)", "frequency": "Once nightly at bedtime (QHS) starting dose", "unit": "mg", "perKg": false, "value": 0.5, "doseBasis": "fixed", "label": "ADHD immediate-release starting dose — age 6 yr and over/adolescent, 45 kg and under (HL; HL weight-banded max 2 mg/day at 27-40.5 kg, 3 mg/day at 40.5-45 kg — no single structured cap on this combined row)", "minAgeMonths": 72, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxWeightKg": 45, "notes": "HL immediate-release, 6 yr and over and adolescent, 45 kg and under: start 0.5 mg QHS; increase every 3-4 days by 0.5 mg/24 hr by increasing frequency to BID/TID/QID. Max 2 mg/24 hr at 27-40.5 kg, 3 mg/24 hr at 40.5-45 kg (Harriet Lane 24e p.1024). Extended-release starting dose is different - see ER row."},
{"route": "Oral (immediate-release)", "frequency": "Once nightly at bedtime (QHS) starting dose", "unit": "mg", "perKg": false, "value": 1, "doseBasis": "fixed", "label": "ADHD immediate-release starting dose — age 6 yr and over/adolescent, over 45 kg (HL)", "minAgeMonths": 72, "maxAgeMonths": 216, "maxAgeExclusive": true, "minWeightKg": 45, "minWeightExclusive": true, "maxDailyDose_num": 4, "maxDose": "4 mg/day", "notes": "HL immediate-release over 45 kg: start 1 mg QHS; increase every 3-4 days by 1 mg/24 hr by increasing frequency to BID/TID/QID, max 4 mg/24 hr (Harriet Lane 24e p.1024)."},
{"route": "Oral (extended-release)", "frequency": "Once daily (Q24 hr) starting dose", "unit": "mg", "perKg": false, "value": 1, "doseBasis": "fixed", "label": "ADHD extended-release starting dose — age 6-12 yr (HL; max 4 mg/day)", "minAgeMonths": 72, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxDailyDose_num": 4, "maxDose": "4 mg/day", "notes": "HL extended-release 6-12 yr: start 1 mg Q24 hr; increase by at most 1 mg/week to max 4 mg/24 hr as monotherapy (also max 4 mg/24 hr adjunctive with psychostimulants) (Harriet Lane 24e p.1024). Do not convert IR to ER mg-for-mg; do not stop abruptly."},
{"route": "Oral (extended-release)", "frequency": "Once daily (Q24 hr) starting dose", "unit": "mg", "perKg": false, "value": 1, "doseBasis": "fixed", "label": "ADHD extended-release starting dose — age 13-17 yr (HL; max 7 mg/day monotherapy)", "minAgeMonths": 156, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 7, "maxDose": "7 mg/day", "notes": "HL extended-release 13-17 yr: start 1 mg Q24 hr; increase by at most 1 mg/week to max 7 mg/24 hr as monotherapy (max 4 mg/24 hr adjunctive with psychostimulants) (Harriet Lane 24e p.1024). Do not convert IR to ER mg-for-mg; do not stop abruptly."}
],
        "indications": ["Attention-deficit/hyperactivity disorder"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1024 (Guanfacine monograph)"
    },
    {
        "id": "fx-haloperidol",
        "name": "Haloperidol",
        "category": "psychiatric",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Daily total — NOT a single dose. 0.25–0.5 mg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg/day",
                "perKg": false,
                "min": 0.25,
                "max": 0.5,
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
        "indications": ["Psychosis", "Acute agitation (rows in this entry)"],
        "contraindications": [
            "severe toxic CNS depression, comas, Parkinson disease, and Lewy body dementia"
        ],
        "formulations": [
            "Tabs: 0.5, 1, 2, 5, 10, 20 mg"
        ],
        "monitoring": [
            "Monitor for encephalopathic syndrome when used in combination with lithium"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1025 (Haloperidol monograph)"
    },
    {
        "id": "fx-hyaluronidase",
        "name": "Hyaluronidase",
        "category": "antidote",
        "doses": [
            {
                "route": "Ophthalmic/SC (preparation-specific)",
                "notes": "application Ophthalmic/SC (preparation-specific). Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "calculable": false, "label": "Non-calculable — see notes"
            }
        ],
        "indications": ["Extravasation antidote / dispersion of injected drugs"],
        "contraindications": [
            "patients with dopamine and \u03b1 -agonist extravasation and hypersensitivity to the respective product sources (bovine or ovine)"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1027 (Hyaluronidase monograph)"
    },
    {
        "id": "fx-hydralazine-hydrochloride",
        "name": "Hydralazine Hydrochloride",
        "category": "cardiovascular",
        "doses": [
{"route": "IM/IV", "frequency": "Every 4-6 hours PRN", "unit": "mg/kg/dose", "perKg": true, "min": 0.1, "max": 0.2, "doseBasis": "per-dose", "label": "PER DOSE — child IM/IV acute severe hypertension (HL initial range; usual range in notes) (age: at least 1 mo)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 20, "maxDose": "20 mg/dose", "notes": "HL child acute severe hypertension: 0.1-0.2 mg/kg/dose IM or IV Q4-6 hr PRN, max 20 mg/dose; usual IV/IM range 0.2-0.6 mg/kg/dose Q4-6 hr (Harriet Lane 24e p.1028)."},
{"route": "Oral", "frequency": "Every 12 hours (Q12 hr division)", "unit": "mg/kg/day", "perKg": true, "min": 0.75, "max": 1, "doseBasis": "per-day", "label": "DAILY TOTAL — infant/child 1 mo and over, oral starting dose divided Q12 hr (HL Q6-12 hr; max initial 10 mg/dose, daily ceiling 20 mg/day at Q12 hr; NOT a single dose)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 10, "maxDailyDose_num": 20, "maxDose": "20 mg/day", "notes": "HL infant/child chronic hypertension start 0.75-1 mg/kg/24 hr PO divided Q6-12 hr, max initial 10 mg/dose (Harriet Lane 24e p.1028). This Q12 hr row caps the daily total at 20 mg/day so no divided dose exceeds 10 mg; use the Q6 hr row if dividing 4 times daily. Daily total, not a single dose."},
{"route": "Oral", "frequency": "Every 6 hours (Q6 hr division)", "unit": "mg/kg/day", "perKg": true, "min": 0.75, "max": 1, "doseBasis": "per-day", "label": "DAILY TOTAL — infant/child 1 mo and over, oral starting dose divided Q6 hr (HL Q6-12 hr; max initial 10 mg/dose, daily ceiling 40 mg/day at Q6 hr; NOT a single dose)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 10, "maxDailyDose_num": 40, "maxDose": "40 mg/day", "notes": "HL infant/child chronic hypertension start 0.75-1 mg/kg/24 hr PO divided Q6-12 hr, max initial 10 mg/dose (Harriet Lane 24e p.1028). This Q6 hr row caps the daily total at 40 mg/day so no divided dose exceeds 10 mg; use the Q12 hr row if dividing twice daily. Daily total, not a single dose."},
{"route": "Oral", "frequency": "Every 6-12 hours", "unit": "mg/kg/day", "perKg": true, "min": 1, "max": 3, "doseBasis": "per-day", "label": "DAILY TOTAL — infant/child 1 mo and over, oral titrated range divided Q6-12 hr (HL; NOT a single dose)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 200, "maxDose": "200 mg/day", "notes": "HL increase over 3-4 wk to max 5 mg/kg/24 hr (infants), 7.5 mg/kg/24 hr (children), or 200 mg/24 hr (Harriet Lane 24e p.1028). Daily total, not a single dose."}
],
        "indications": ["Acute severe hypertension (IM/IV row)", "Hypertension (oral rows)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 10, 25, 50, 100 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1028 (Hydralazine Hydrochloride monograph)"
    },
    {
        "id": "fx-hydrochlorothiazide",
        "name": "Hydrochlorothiazide",
        "category": "diuretic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily to twice daily",
                "notes": "Under 6 mo: 1-3 mg/kg/day PO divided once daily-BID, max 37.5 mg/day (Harriet Lane 24e p.1028). Daily total.",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 1,
                "max": 3,
                "doseBasis": "per-day",
                "label": "PER DAY — neonate/infant under 6 mo oedema, daily total (HL)",
                "maxAgeMonths": 6,
                "maxAgeExclusive": true,
                "maxDailyDose_num": 37.5
            },
            {
                "route": "Oral",
                "frequency": "Once daily to twice daily",
                "notes": "HL 6 mo to under 2 yr: 1-2 mg/kg/day PO divided once daily-BID, maximum 37.5 mg/day (Harriet Lane 24e p.1028). Daily total.",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 1,
                "max": 2,
                "doseBasis": "per-day",
                "label": "PER DAY — infant/child 6 mo to under 2 yr, daily total (HL; max 37.5 mg/day)",
                "minAgeMonths": 6, "maxAgeMonths": 24, "maxAgeExclusive": true,
                "maxDailyDose_num": 37.5, "maxDose": "37.5 mg/day"
            },
            {
                "route": "Oral",
                "frequency": "Once daily to twice daily",
                "notes": "HL child 2-12 yr (through the 12th year here): 1-2 mg/kg/day PO divided once daily-BID, maximum 100 mg/day (Harriet Lane 24e p.1028). Daily total.",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 1,
                "max": 2,
                "doseBasis": "per-day",
                "label": "PER DAY — child 2-12 yr (through 12th year, to under 13 yr), daily total (HL; max 100 mg/day)",
                "minAgeMonths": 24, "maxAgeMonths": 156, "maxAgeExclusive": true,
                "maxDailyDose_num": 100, "maxDose": "100 mg/day"
            },
            {
                "route": "Oral",
                "frequency": "Once daily to twice daily",
                "notes": "HL adolescent (encoded from 13 yr; through age 12 yr the child 100 mg/day cap applies): 1-2 mg/kg/day PO divided once daily-BID, maximum 200 mg/day (Harriet Lane 24e p.1028). Daily total.",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 1,
                "max": 2,
                "doseBasis": "per-day",
                "label": "PER DAY — adolescent 13 yr and over (HL adolescent; through age 12 yr the child 100 mg cap applies), daily total (HL; max 200 mg/day)",
                "minAgeMonths": 156,
                "maxDailyDose_num": 200, "maxDose": "200 mg/day"
            },
            {
                "route": "Oral",
                "notes": "Daily total — NOT a single dose. 37.5 mg/day Oral. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg/day",
                "perKg": false,
                "value": 37.5,
                "doseBasis": "non-calculable",
                "label": "Daily total — age/weight-banded maximum (see notes)",
                "calculable": false
            }
        ],
        "indications": ["Oedema (thiazide diuretic rows)", "Hypertension (monograph use)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 12.5, 25, 50 mg Caps: 12.5 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1028 (Hydrochlorothiazide monograph)"
    },
    {
        "id": "fx-hydromorphone-hcl",
        "name": "Hydromorphone HCL",
        "category": "analgesic",
        "doses": [
            {
                "route": "IV",
                "frequency": "Every 3-6 hours PRN",
                "notes": "Child under 50 kg: IV 0.015 mg/kg/dose Q3-6 hr PRN (Harriet Lane 24e p.1030). Opioid - titrate, naloxone available.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 0.015,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child under 50 kg IV analgesia (HL; HL states no mg maximum for this IV row — no structured cap) (age: at least 1 mo)",
                "minAgeMonths": 1,
                "maxWeightKg": 50,
                "maxWeightExclusive": true
            },
            {
                "route": "Oral",
                "frequency": "Every 3-4 hours PRN",
                "notes": "Child under 50 kg: PO 0.03-0.08 mg/kg/dose Q3-4 hr PRN, max 5 mg/dose (Harriet Lane 24e p.1030).",
                "maxDose": "5 mg/dose",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.03,
                "max": 0.08,
                "maxSingleDose_num": 5,
                "adultMaxDose_num": 5,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child under 50 kg oral analgesia (HL) (age: at least 1 mo)",
                "minAgeMonths": 1,
                "maxWeightKg": 50,
                "maxWeightExclusive": true
            },
            {
                "route": "IV",
                "frequency": "Every 2-4 hours",
                "notes": "0.2–0.6 mg/dose IV, Every 2-4 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg/dose",
                "perKg": false,
                "min": 0.2,
                "max": 0.6,
                "doseBasis": "non-calculable",
                "label": "Opioid — weight-based in children; fixed range is adult (see notes)",
                "calculable": false
            }
        ],
        "indications": ["Moderate-to-severe pain (opioid analgesia)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 2, 4, 8 mg Extended-release tabs: 8, 12, 16, 32 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1030 (Hydromorphone HCL monograph)",
        "highAlert": true
    },
    {
        "id": "fx-hydroxychloroquine-sulfate",
        "name": "Hydroxychloroquine Sulfate",
        "category": "antiparasitic",
        "doses": [
{"route": "Oral", "frequency": "Once weekly", "unit": "mg/kg/dose", "perKg": true, "value": 5, "doseBasis": "per-dose", "label": "PER DOSE — child malaria prophylaxis, once weekly (HL base; max 310 mg/dose) (age: at least 1 yr)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 310, "maxDose": "310 mg/dose", "notes": "HL child malaria prophylaxis 5 mg/kg/dose PO once weekly, max 310 mg (all doses as hydroxychloroquine base); start 2 wk before exposure, continue 4 wk after leaving endemic area (Harriet Lane 24e p.1031)."},
{"route": "Oral", "frequency": "Single first dose, then 5 mg/kg/dose schedule in notes", "unit": "mg/kg/dose", "perKg": true, "value": 10, "doseBasis": "per-dose", "label": "PER DOSE — child malaria treatment, first dose (HL base; max 620 mg/dose) (age: at least 1 yr)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 620, "maxDose": "620 mg/dose", "notes": "HL child acute uncomplicated malaria: 10 mg/kg/dose (max 620 mg) PO once, then 5 mg/kg/dose (max 310 mg) 6 hr later, then 5 mg/kg/dose Q24 hr x 2 starting 24 hr after the first dose (Harriet Lane 24e p.1031). Consult ID/Red Book for treatment."},
{"route": "Oral", "frequency": "Once daily to twice daily", "unit": "mg/kg/day", "perKg": true, "min": 3.1, "max": 5, "doseBasis": "per-day", "label": "DAILY TOTAL — child SLE/rheumatic disease, daily total divided once daily-BID (HL base; max 310 mg/day; NOT a single dose) (age: at least 1 yr)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 310, "maxDose": "310 mg/day", "notes": "HL SLE (limited data) child 3.1-5 mg/kg/24 hr (base) PO divided once daily-BID, max 310 mg/24 hr (Harriet Lane 24e p.1031). Dose on ideal body weight; baseline ocular exam within first year of long-term therapy. Daily total, not a single dose."}
],
        "indications": ["Systemic lupus erythematosus / rheumatic disease", "Malaria prophylaxis", "Malaria treatment"],
        "contraindications": [
            "Psoriasis, porphyria, retinal or visual field changes",
            "4-aminoquinoline hypersensitivity"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1031 (Hydroxychloroquine Sulfate monograph)"
    },
    {
        "id": "fx-imipenem-and-cilastatin",
        "name": "Imipenem and Cilastatin",
        "category": "antibiotic",
        "doses": [
            {
                "route": "IV",
                "frequency": "Every 12 hours",
                "notes": "HL neonatal imipenem/cilastatin: 50 mg/kg/day divided Q12 hr under 7 days, 75 divided Q8 hr from 7 days; not recommended for neonatal CNS infection (p.1034).",
                "unit": "mg/kg/day",
                "perKg": true,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — neonate 1 mo and under, PNA-banded table (see notes; not calculable from one row)",
                "calculable": false,
                "maxAgeMonths": 1,
                "min": 50,
                "max": 75
            },
            {
                "route": "IV",
                "frequency": "Every 8 hours",
                "notes": "HL neonatal imipenem/cilastatin by postnatal age (p.1034).",
                "unit": "mg/kg/day",
                "perKg": true,
                "value": 75,
                "doseBasis": "non-calculable",
                "label": "DAILY TOTAL — neonate 1 mo and under, PNA-banded table (see notes; not calculable from one row)",
                "calculable": false,
                "maxAgeMonths": 1
            },
            {
                "route": "IV",
                "frequency": "Every 6 hours",
                "notes": "Daily total — NOT a single dose. HL child 4 wk-3 mo: 100 mg/kg/day IV divided Q6 hr (Harriet Lane 24e p.1034). Neonates under 4 wk use the PNA-banded rows above; over 3 mo use the 60-100 mg/kg/day row below.",
                "unit": "mg/kg/day",
                "perKg": true,
                "value": 100,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — infant 4 wk to 3 mo, divided Q6 hr (HL; NOT a single dose)",
                "minAgeMonths": 1, "maxAgeMonths": 3
            },
            {
                "route": "IV",
                "frequency": "Every 6 hours",
                "notes": "Daily total — NOT a single dose. 100 mg/kg/day IV, Every 6 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child over 3 mo 60-100 mg/kg/day divided Q6 hr, max 4 g/day; 4 wk-3 mo is 100 mg/kg/day (p.1034).",
                "unit": "mg/kg/day",
                "perKg": true,
                "value": 100,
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
        "indications": ["Serious bacterial infections (susceptible organisms)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1034 (Imipenem and Cilastatin monograph)"
    },
    {
        "id": "fx-imipramine",
        "name": "Imipramine",
        "category": "psychiatric",
        "doses": [
            { "value": 0.75, "unit": "mg/kg/dose", "perKg": true, "route": "Oral", "frequency": "Twice daily (half of 1.5 mg/kg/day; HL division BID-TID)", "doseBasis": "per-dose", "label": "PER DOSE — child 8 yr and over depression starting dose (half of 1.5 mg/kg/day divided BID; HL antidepressant; titration max 5 mg/kg/day structured as per-kg daily cap)", "notes": "HL antidepressant child 8 yr and over: initial 1.5 mg/kg/24 hr PO divided BID-TID, increase by 1 mg/kg/24 hr every 3-4 days to max 5 mg/kg/24 hr, structured as the per-kg daily cap (p.1035). The 6 yr band in HL is enuresis, not depression. Adolescent initial 25-50 mg/day, max 200 mg/day. ECG/BP/CBC monitoring; suicidal-ideation warning.", "minAgeMonths": 96, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDosePerKg_num": 5 },
            { "min": 10, "max": 25, "unit": "mg", "perKg": false, "route": "Oral", "frequency": "Once daily at bedtime (QHS)", "doseBasis": "fixed", "label": "Enuresis initial dose — age 6 yr and over, QHS (HL)", "notes": "HL enuresis (6 yr and over): start 10-25 mg PO QHS; increase by 10-25 mg/dose at 1-2 wk intervals to age maximum or desired effect; continue 2-3 mo then taper slowly (p.1035). Maxima: 6 to under 12 yr lesser of 2.5 mg/kg/day or 50 mg/day; 12 yr and over 75 mg/day — see maximum rows. ECG/BP monitoring.", "minAgeMonths": 72, "maxSingleDose_num": 25 },
            { "value": 2.5, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Once daily at bedtime (QHS)", "doseBasis": "per-day", "label": "MAXIMUM ONLY (not a starting dose) — enuresis daily maximum, age 6 yr to under 12 yr, QHS (HL 6-12 yr maximum; daily total)", "notes": "HL enuresis maximum 6-12 yr: lesser of 2.5 mg/kg/24 hr or 50 mg/24 hr, given QHS (p.1035). From 12 yr the maximum is 75 mg/day (row below). Daily total = the single bedtime dose.", "minAgeMonths": 72, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxDailyDose_num": 50, "maxDose": "50 mg/day" },
            { "value": 75, "unit": "mg/day", "perKg": false, "route": "Oral", "frequency": "Once daily at bedtime (QHS)", "doseBasis": "per-day", "label": "MAXIMUM ONLY (not a starting dose) — enuresis daily maximum, age 12 yr and over, QHS (daily total)", "notes": "HL enuresis maximum at 12 yr and over: 75 mg/24 hr given QHS (p.1035). Maximum only — start at 10-25 mg QHS (initial-dose row above) and titrate. Daily total = the single bedtime dose. Younger maximum (6 to under 12 yr) is the lesser of 2.5 mg/kg/day or 50 mg/day.", "minAgeMonths": 144, "maxDailyDose_num": 75, "maxDose": "75 mg/day" }
        ],
        "indications": ["Depression", "Nocturnal enuresis"],
        "contraindications": [
            "Narrow-angle glaucoma",
            "Patients who used mao inhibitors within 14 days"
        ],
        "formulations": [],
        "monitoring": [
            "Monitor for clinical worsening of depression and suicidal ideation/behavior following the initiation of therapy or after dose changes",
            "Monitor ECG, BP, CBC at start of therapy and with dose changes"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1035 (Imipramine monograph)"
    },
    {
        "id": "fx-immune-globulin",
        "name": "Immune Globulin",
        "category": "immunosuppressant",
        "doses": [
            {
                "route": "IV",
                "notes": "Immune globulin IV dosing is weight-based in g/kg and indication-specific (e.g. Kawasaki 2 g/kg once). A fixed 290 mg figure is not a dose for any child \u2014 prescribe by indication protocol. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 290,
                "doseBasis": "non-calculable",
                "label": "IVIG is dosed in g/kg by indication \u2014 290 mg fixed figure removed from calculation",
                "calculable": false
            }
        ],
        "indications": ["Immunodeficiency replacement and immune-mediated conditions (indication-specific IVIG/IM dosing)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1036 (Immune Globulin monograph)"
    },
    {
        "id": "fx-indomethacin",
        "name": "Indomethacin",
        "category": "analgesic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Three times daily",
                "notes": "Start 1-2 mg/kg/day PO divided TID-QID; max lesser of 4 mg/kg/day or adult maximum (Harriet Lane 24e p.1040). Neonatal IV PDA dosing is a different regimen.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.333,
                "max": 0.666,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 2 yr and over oral starting dose (third of 1-2 mg/kg/day divided TID; HL max lesser of 4 mg/kg/day or 200 mg/day)",
                "minAgeMonths": 24,
                "maxDailyDose_num": 200, "maxDailyDosePerKg_num": 4,
                "maxDose": "200 mg/day"
            },
{"min": 0.25, "max": 0.5, "unit": "mg/kg/dose", "perKg": true, "route": "Oral", "frequency": "Four times daily (QID division)", "doseBasis": "per-dose", "label": "PER DOSE — child 2 yr and over QID division (quarter of 1-2 mg/kg/day starting dose)", "notes": "HL child 2 yr and over: start 1-2 mg/kg/day PO divided TID-QID; max lesser of 4 mg/kg/day or adult maximum 150-200 mg/day (p.1040). This row is the QID quarter; the row above is the TID third.", "minAgeMonths": 24, "maxDailyDose_num": 200, "maxDailyDosePerKg_num": 4, "maxDose": "200 mg/day"},
            {"value": 75, "unit": "mg/dose", "perKg": false, "route": "Oral (SR capsule)", "frequency": "Once daily; may increase to twice daily (max 150 mg/day)", "doseBasis": "fixed", "label": "Sustained-release — adolescent 15 yr and over, rheumatoid arthritis (HL; child: weight-based row)", "notes": "HL rheumatoid arthritis, 15 yr and over and adult: SR 75 mg PO once daily, may increase to BID; maximum 150 mg/day. Immediate-release adult 25-50 mg/dose BID-TID (p.1040).", "minAgeMonths": 180, "maxSingleDose_num": 75, "maxDailyDose_num": 150, "maxDose": "75 mg/dose"}
        ],
        "indications": [
            "Anti-inflammatory/rheumatoid arthritis"
        ],
        "contraindications": [
            "Active bleeding, coagulation defects, necrotizing enterocolitis",
            "Renal insufficiency (urine output <0"
        ],
        "formulations": [
            "Caps: 25, 50 mg Sustained-release caps: 75 mg",
            "Oral suspension: 25 mg/5 mL (237 mL); contains 1% alcohol Suppositories: 50 mg (30s)"
        ],
        "monitoring": [
            "Monitor renal and hepatic function before and during use"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1040 (Indomethacin monograph)"
    },
    {
        "id": "fx-infliximab",
        "name": "Infliximab",
        "category": "immunosuppressant",
        "doses": [
{"route": "IV", "frequency": "Weeks 0, 2 and 6, then every 8 weeks", "unit": "mg/kg/dose", "perKg": true, "value": 5, "doseBasis": "per-dose", "label": "PER DOSE — child 6 yr and over/adolescent, Crohn disease/ulcerative colitis (HL) — HL states no mg maximum — no structured cap", "minAgeMonths": 72, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL Crohn disease/ulcerative colitis, child 6 yr and over and adolescent: start 5 mg/kg/dose IV at 0, 2 and 6 weeks, then 5 mg/kg/dose Q8 weeks; higher doses may be needed with therapeutic drug monitoring (Harriet Lane 24e p.1041). Test for TB before/during therapy."},
{"route": "IV", "frequency": "Single dose", "unit": "mg/kg/dose", "perKg": true, "min": 5, "max": 10, "doseBasis": "per-dose", "label": "PER DOSE — infant/child 1 mo and over, IVIG-refractory Kawasaki disease, single dose (HL limited data) — HL states no mg maximum — no structured cap", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL IVIG-refractory Kawasaki disease (limited data), infant and child: 5-10 mg/kg/dose IV once (Harriet Lane 24e p.1041)."},
{"route": "IV", "frequency": "Weeks 0, 2 and 6, then every 8 weeks", "unit": "mg/kg/dose", "perKg": true, "min": 5, "max": 10, "doseBasis": "per-dose", "label": "PER DOSE — child 4 yr and over/adolescent, refractory JIA (HL limited data) — HL states no mg maximum — no structured cap", "minAgeMonths": 48, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL refractory juvenile idiopathic arthritis (limited data), child 4 yr and over and adolescent: start 5-10 mg/kg/dose IV at 0, 2 and 6 weeks, then 5-10 mg/kg/dose Q8 weeks (Harriet Lane 24e p.1041). Test for TB before/during therapy."}
],
        "indications": ["Crohn disease / ulcerative colitis", "Refractory juvenile idiopathic arthritis", "IVIG-refractory Kawasaki disease (limited-data row)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1041 (Infliximab monograph)"
    },
    {
        "id": "fx-ipratropium-bromide-albuterol",
        "name": "Ipratropium Bromide / Albuterol",
        "category": "respiratory",
        "doses": [
            {
                "route": "Nebulized",
                "frequency": "Every 2-4 hours",
                "notes": "250–500 mcg/dose Oral, Every 2-4 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mcg/dose",
                "perKg": false,
                "min": 250,
                "max": 500,
                "doseBasis": "non-calculable",
                "label": "Nebulized combination — age-banded (under 12 yr / 12 yr and over), see notes", "calculable": false
            },
            {
                "route": "Nebulized",
                "frequency": "Every 2-4 hours",
                "notes": "500 mcg/dose Oral, Every 2-4 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mcg/dose",
                "perKg": false,
                "value": 500,
                "doseBasis": "non-calculable",
                "label": "Nebulized combination — age-banded (under 12 yr / 12 yr and over), see notes", "calculable": false
            },
            {
                "route": "Nebulized",
                "frequency": "Every 8 hours",
                "notes": "125–250 mcg/dose Oral, Every 8 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mcg/dose",
                "perKg": false,
                "min": 125,
                "max": 250,
                "doseBasis": "non-calculable",
                "label": "Nebulized combination — age-banded (under 12 yr / 12 yr and over), see notes", "calculable": false
            }
        ],
        "indications": ["Bronchospasm in asthma/COPD (nebulized combination)"],
        "contraindications": [
            "Atropine hypersensitivity"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1045 (Ipratropium bromide ± albuterol monograph)"
    },
    {
        "id": "fx-iron-injectable-preparations",
        "name": "Iron Injectable Preparations",
        "category": "hematologic",
        "doses": [
 {
  "value": 1.5,
  "unit": "mg/kg/dose",
  "perKg": true,
  "route": "IV",
  "frequency": "Per dialysis session (most require 8 doses at 8 sequential dialysis treatments)",
  "doseBasis": "per-dose",
  "label": "PER DOSE — child 6 yr and over, ferric gluconate on chronic haemodialysis (HL, product-specific)",
  "minAgeMonths": 72,
  "maxSingleDose_num": 125,
  "notes": "HL ferric gluconate, iron deficiency on chronic haemodialysis with erythropoietin: child 6 yr and over 1.5 mg/kg elemental iron IV, max 125 mg/dose, dilute in 25 mL NS infuse over 1 hr; most require 8 doses at 8 sequential dialysis treatments (p.1047). Product-specific - confirm product."
 },
 {
  "min": 5,
  "max": 7,
  "unit": "mg/kg",
  "perKg": true,
  "route": "IV",
  "frequency": "Initial dose, then maintenance every 3-7 days - see notes",
  "doseBasis": "non-calculable",
  "calculable": false,
  "label": "UNVERIFIED route in source row — HL 5-7 mg/kg figure is IV iron sucrose, not oral; do not calculate as oral",
  "notes": "HL iron sucrose nonrenal iron deficiency (limited data): total replacement dose calculated from weight/Hb; initial 5-7 mg/kg IV (max 100 mg/day), then maintenance 5-7 mg/kg/dose (max 300 mg/day) every 3-7 days until total replacement given (p.1048). It is not an oral dose; this row is not calculable."
 },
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
        "indications": [
            "Iron deficiency anemia"
        ],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Monitor vital signs during IV infusion"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1047 (Iron―injectable preparations monograph)"
    },
    {
        "id": "fx-iron-oral-preparations",
        "name": "Iron Oral Preparations",
        "category": "vitamin",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "3–6 mg Oral, Twice daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "min": 3,
                "max": 6,
                "doseBasis": "non-calculable",
                "label": "Elemental iron — age/indication-banded (see notes); figures are elemental iron", "calculable": false
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "1–2 mg Oral, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "min": 1,
                "max": 2,
                "doseBasis": "non-calculable",
                "label": "Elemental iron — age/indication-banded (see notes); figures are elemental iron", "calculable": false
            },
            {
                "route": "Oral",
                "notes": "2 mg Oral. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 2,
                "doseBasis": "non-calculable",
                "label": "Elemental iron — age/indication-banded (see notes); figures are elemental iron", "calculable": false
            }
        ],
        "indications": [
            "Fe QID Prophylaxis"
        ],
        "contraindications": [
            "BID\u2013TID"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1049 (Iron―oral preparations monograph)"
    },
    {
        "id": "fx-isoniazid",
        "name": "Isoniazid",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "10-15 mg/kg PO once daily, max 300 mg/dose, with pyridoxine per guidance (Harriet Lane 24e p.1051).",
                "unit": "mg/kg",
                "perKg": true,
                "min": 10,
                "max": 15,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child 1 mo and over, TB treatment once daily (HL 'infant/child' figure)",
                "minAgeMonths": 1,
                "maxSingleDose_num": 300
            }
        ],
        "indications": ["Tuberculosis treatment (combination therapy)", "Latent tuberculosis (monograph use)"],
        "contraindications": [
            "acute liver disease and previous isoniazid-associated hepatitis"
        ],
        "formulations": [
            "Tabs: 100, 300 mg",
            "Syrup: 50 mg/5 mL (473 mL); contains parabens"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1051 (Isoniazid monograph)"
    },
    {
        "id": "fx-isoproterenol",
        "name": "Isoproterenol",
        "category": "inotrope",
        "doses": [
            {
                "route": "IV infusion",
                "notes": "HL neonate-child IV infusion 0.05-2 mcg/kg/min, start at minimum and increase q5-10 min by 0.1 mcg/kg/min to effect/toxicity, max 2 (Harriet Lane 24e p.1052). Adult units are mcg/min, not per kg. Specialist infusion.",
                "unit": "mcg/kg/min",
                "perKg": true,
                "min": 0.05,
                "max": 2,
                "doseBasis": "per-minute",
                "label": "INFUSION — neonate/infant/child under 18 yr (HL neonate-child figure)", "frequency": "Continuous IV infusion; start at minimum, increase q5-10 min by 0.1 mcg/kg/min to effect/toxicity (max 2 mcg/kg/min)",
                "maxAgeMonths": 216, "maxAgeExclusive": true
            }
        ],
        "indications": ["Bradycardia / heart block and bronchospasm (IV infusion, specialist)"],
        "contraindications": [
            "Cg/kg/min"
        ],
        "formulations": [],
        "monitoring": [
            "Monitor heart rate, respiratory rate, and blood pressure"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1052 (Isoproterenol monograph)",
        "highAlert": true
    },
    {
        "id": "fx-isotretinoin",
        "name": "Isotretinoin",
        "category": "dermatologic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Twice daily x 15-20 weeks",
                "notes": "HL standard formulation 0.5-2 mg/kg/day PO divided BID x 15-20 weeks or until the total cyst count decreases by 70%, whichever comes first; per dose shown is half the daily total (Harriet Lane 24e p.1053). Micronized formulation (Absorica LD) is not substitutable. Teratogenic - specialist only.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.25,
                "max": 1,
                "doseBasis": "per-dose",
                "maxDailyDosePerKg_num": 2, "maxDose": "2 mg/kg/day", "label": "PER DOSE — adolescent 12 yr and over, acne standard formulation BID division (half of 0.5-2 mg/kg/day x 15-20 weeks)",
                "minAgeMonths": 144
            }
        ],
        "indications": ["Severe recalcitrant acne"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Monitor CBC, ESR, triglycerides, and LFTs"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1053 (Isotretinoin monograph)"
    },
    {
        "id": "fx-isradipine",
        "name": "Isradipine",
        "category": "cardiovascular",
        "doses": [
            {
                "route": "Oral",
                 "frequency": "Twice to three times daily (BID-TID)",
                "notes": "HL child (limited data) hypertension: start 0.05-0.1 mg/kg/dose PO BID-TID (start 0.05 if under 2 yr); may increase at 2-4 wk intervals to max 0.6 mg/kg/day, not over 10 mg/day; usual daily dose 0.3-0.4 mg/kg/day reported (Harriet Lane 24e p.1053-1054). The 10 mg ceiling is a DAILY maximum (structured maxDaily), not a single-dose cap.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.05,
                "max": 0.1,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child 1 mo and over hypertension starting dose (HL child, limited data; under 2 yr start at low end)",
                 "minAgeMonths": 1,
                "maxDailyDose_num": 10,
                "maxDailyDosePerKg_num": 0.6,
                "maxDose": "10 mg/day"
            }
        ],
        "indications": ["Hypertension"],
        "contraindications": [],
        "formulations": [
            "Capsules: 2.5, 5 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1053 (Isradipine monograph)"
    },
    {
        "id": "fx-itraconazole",
        "name": "Itraconazole",
        "category": "antifungal",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "HL neonatal itraconazole is limited data (full-term tinea capitis 5 mg/kg/day); specialist decision only (p.1054).",
                "unit": "mg/kg/day",
                "perKg": true,
                "value": 5,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — neonate 1 mo and under, limited data (see notes; specialist, not calculable)",
                "calculable": false,
                "maxAgeMonths": 1
            },
            {
                "route": "Oral",
                "frequency": "Every 12-24 hours",
                "notes": "Daily total — NOT a single dose. 3–5 mg/kg/day Oral, Every 12-24 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child limited data 3-5 mg/kg/day; indication-specific doses/maxima in monograph (p.1054).",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 3,
                "max": 5,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 12 mo and over, divided once daily-BID (HL 'child' limited data; indication-specific maxima in monograph, none structured here; NOT a single dose)",
                "minAgeMonths": 12
            }
        ],
        "indications": ["Fungal infections (systemic and mucocutaneous, specialist)"],
        "contraindications": [
            "CHF and with certain interacting drugs (see below)"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1054 (Itraconazole monograph)"
    },
    {
        "id": "fx-ivacaftor",
        "name": "Ivacaftor",
        "category": "respiratory",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 12 hours",
                "notes": "HL ivacaftor granules under 2 mo and at least 3 kg: 5.8 mg PO Q12 hr with high-fat food (p.1055). Hepatic impairment/CYP3A inhibitor dose modification in monograph; use not recommended under 6 mo with hepatic impairment or moderate/strong CYP3A inhibitors (4 to under 6 mo stated; confirm specialist guidance in younger infants).",
                "unit": "mg",
                "perKg": false,
                "value": 5.8,
                "doseBasis": "fixed",
                "label": "Granules — neonate/infant under 2 mo and at least 3 kg (HL)", "maxSingleDose_num": 5.8, "maxDailyDose_num": 11.6, "maxAgeMonths": 2, "maxAgeExclusive": true, "minWeightKg": 3
            },
            {
                "route": "Oral",
                "frequency": "Every 12 hours",
                "notes": "HL ivacaftor granules 2 to under 4 mo and at least 3 kg: 13.4 mg PO Q12 hr with high-fat food (p.1055). Hepatic impairment/CYP3A inhibitor dose modification in monograph.",
                "unit": "mg",
                "perKg": false,
                "value": 13.4,
                "doseBasis": "fixed",
                "label": "Granules — 2 to under 4 mo and at least 3 kg", "maxSingleDose_num": 13.4, "maxDailyDose_num": 26.8, "minAgeMonths": 2, "maxAgeMonths": 4, "maxAgeExclusive": true, "minWeightKg": 3
            },
            {
                "route": "Oral",
                "frequency": "Every 12 hours",
                "notes": "HL ivacaftor granules 4 to under 6 mo and at least 5 kg: 25 mg PO Q12 hr with high-fat food (p.1055). Use not recommended in this band with hepatic impairment or moderate/strong CYP3A inhibitors.",
                "unit": "mg",
                "perKg": false,
                "value": 25,
                "doseBasis": "fixed",
                "label": "Granules — 4 to under 6 mo and at least 5 kg", "maxSingleDose_num": 25, "maxDailyDose_num": 50, "minAgeMonths": 4, "maxAgeMonths": 6, "maxAgeExclusive": true, "minWeightKg": 5
            },
            {"route": "Oral", "frequency": "Every 12 hours", "unit": "mg", "perKg": false, "value": 25, "doseBasis": "fixed", "label": "Granules — 6 mo to under 6 yr and 5 to under 7 kg (HL)", "notes": "HL ivacaftor granules 6 mo to under 6 yr, 5 to under 7 kg: 25 mg PO Q12 hr with high-fat food (p.1055). Hepatic impairment/CYP3A inhibitor dose modification in monograph.", "maxSingleDose_num": 25, "maxDailyDose_num": 50, "minAgeMonths": 6, "maxAgeMonths": 72, "maxAgeExclusive": true, "minWeightKg": 5, "maxWeightKg": 7, "maxWeightExclusive": true},
            {"route": "Oral", "frequency": "Every 12 hours", "unit": "mg", "perKg": false, "value": 50, "doseBasis": "fixed", "label": "Granules — 6 mo to under 6 yr and 7 to under 14 kg (HL)", "notes": "HL ivacaftor granules 6 mo to under 6 yr, 7 to under 14 kg: 50 mg PO Q12 hr with high-fat food (p.1055). Hepatic impairment/CYP3A inhibitor dose modification in monograph.", "maxSingleDose_num": 50, "maxDailyDose_num": 100, "minAgeMonths": 6, "maxAgeMonths": 72, "maxAgeExclusive": true, "minWeightKg": 7, "maxWeightKg": 14, "maxWeightExclusive": true},
            {"route": "Oral", "frequency": "Every 12 hours", "unit": "mg", "perKg": false, "value": 75, "doseBasis": "fixed", "label": "Granules — 6 mo to under 6 yr and at least 14 kg (HL)", "notes": "HL ivacaftor granules 6 mo to under 6 yr, at least 14 kg: 75 mg PO Q12 hr with high-fat food (p.1055). Hepatic impairment/CYP3A inhibitor dose modification in monograph.", "maxSingleDose_num": 75, "maxDailyDose_num": 150, "minAgeMonths": 6, "maxAgeMonths": 72, "maxAgeExclusive": true, "minWeightKg": 14},
            {"route": "Oral", "frequency": "Every 12 hours", "unit": "mg", "perKg": false, "value": 150, "doseBasis": "fixed", "label": "Tablets — child/adolescent 6 yr and over (HL 6 yr, adolescent and adult)", "notes": "HL ivacaftor tabs 6 yr and over: 150 mg PO Q12 hr with high-fat food (p.1055). Hepatic impairment/CYP3A inhibitor dose modification in monograph.", "maxSingleDose_num": 150, "maxDailyDose_num": 300, "minAgeMonths": 72, "maxAgeMonths": 216, "maxAgeExclusive": true}
        ],
        "indications": ["Cystic fibrosis \u2014 CFTR potentiator (granule and tablet rows by age/weight)"],
        "contraindications": [],
        "formulations": [
            "Oral granules: 5.8, 13.4, 25, 50, 75 mg (each strength available in packets of 56)"
        ],
        "monitoring": [
            "Baseline AST/ALT and ocular exam"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1055 (Ivacaftor monograph)"
    },
    {
        "id": "fx-ketoconazole",
        "name": "Ketoconazole",
        "category": "antifungal",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Age 2 yr and over: 3.3-6.6 mg/kg/day PO once daily, max all ages 400 mg/24 hr (Harriet Lane 24e p.1059). Daily amount given once daily; hepatotoxicity/QT caution.",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 3.3,
                "max": 6.6,
                "doseBasis": "per-day",
                "maxDailyDose_num": 400, "maxDose": "400 mg/day",
                "label": "PER DAY — child 2 yr and over oral antifungal, once daily (HL; max 400 mg/day)",
                "minAgeMonths": 24
            }
        ],
        "indications": ["Fungal infections (oral row; topical forms in monograph)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 200 mg",
            "Oral suspension: 100 mg/5 mL"
        ],
        "monitoring": [
            "Monitor LFTs in long-term use and adrenal function for patients at risk"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1059 (Ketoconazole monograph)"
    },
    {
        "id": "fx-ketorolac",
        "name": "Ketorolac",
        "category": "analgesic",
        "doses": [
            {
                "route": "IM/IV",
                "frequency": "Every 6-8 hours PRN (systemic use max 3-5 days)",
                "notes": "Child IM/IV 0.5 mg/kg/dose Q6-8 hr, max 30 mg/dose and 120 mg/day (Harriet Lane 24e p.1060). Short-term use only; avoid in neonates/young infants.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 0.5,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child IM/IV analgesia (HL; age/duration limits in notes) (age: at least 2 yr)",
                "minAgeMonths": 24,
                "maxSingleDose_num": 30,
                "maxDailyDose_num": 120
            },
            {
                "route": "Oral",
                "frequency": "Every 4-6 hours PRN (systemic use max 3-5 days)",
                "notes": "Age 2-16 yr PO 1 mg/kg/dose Q4-6 hr, max 10 mg/dose and 40 mg/day (Harriet Lane 24e p.1060).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 1,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 2-16 yr oral analgesia (HL, limited data)",
                "minAgeMonths": 24,
                "maxAgeMonths": 204, "maxAgeExclusive": true,
                "maxSingleDose_num": 10,
                "maxDailyDose_num": 40
            },
            {
                "route": "Oral",
                "frequency": "Every 4-6 hours PRN (systemic use max 3-5 days)",
                "notes": "HL oral ketorolac over 16 yr and adult (encoded from 17 yr so the 2-16 yr weight-based row covers through the 16th year without overlap): 10 mg PO Q4-6 hr PRN, max 40 mg/day; systemic use not to exceed 3-5 days (Harriet Lane 24e p.1060).", "maxDailyDose_num": 40, "maxDose": "40 mg/day",
                "unit": "mg",
                "perKg": false,
                "value": 10,
                "doseBasis": "fixed",
                "label": "Oral — age 17 yr and over/adult (HL over 16 yr; through age 16 yr use the weight-based row, max 10 mg/dose)",
                "minAgeMonths": 204
            },
{"value": 1, "unit": "drop/dose", "perKg": false, "doseBasis": "fixed", "maxSingleDose_num": 1, "maxDailyDose_num": 4, "route": "Ophthalmic 0.5% (affected eye)", "frequency": "Four times daily, starting 24 hr after surgery x 2 wk", "label": "PER DOSE \u2014 age 2 yr and over, postoperative cataract surgery ophthalmic 0.5% (HL)", "minAgeMonths": 24, "notes": "HL postoperative cataract surgery, 2 yr and over/adult (0.5%): 1 drop in each affected eye QID starting 24 hr after surgery x 2 wk (p.1060). Ophthalmic preparation only \u2014 not systemic ketorolac."},
{"value": 1, "unit": "drop/dose", "perKg": false, "doseBasis": "fixed", "maxSingleDose_num": 1, "maxDailyDose_num": 4, "route": "Ophthalmic 0.4% (affected eye)", "frequency": "Four times daily PRN, up to 4 days after surgery", "label": "PER DOSE \u2014 age 3 yr and over, postoperative corneal refractive surgery ophthalmic 0.4% (HL)", "minAgeMonths": 36, "notes": "HL postoperative corneal refractive surgery, 3 yr and over/adult (0.4%): 1 drop in each affected eye QID PRN for up to 4 days after surgery (p.1060). Ophthalmic preparation only \u2014 not systemic ketorolac."},
{"value": 1, "unit": "drop/dose", "perKg": false, "doseBasis": "fixed", "maxSingleDose_num": 1, "maxDailyDose_num": 4, "route": "Ophthalmic 0.5% (each eye)", "frequency": "Four times daily", "label": "PER DOSE \u2014 age 2 yr and over, seasonal allergic conjunctivitis ophthalmic 0.5% (HL)", "minAgeMonths": 24, "notes": "HL seasonal allergic conjunctivitis, 2 yr and over/adult (0.5%): 1 drop in each eye QID (p.1060). Ophthalmic preparation only \u2014 not systemic ketorolac."}
],
        "indications": ["Analgesia \u2014 IM/IV and oral systemic rows", "Ophthalmic \u2014 postoperative cataract/corneal refractive surgery, seasonal allergic conjunctivitis (eye-drop rows)"],
        "contraindications": [],
        "formulations": [
            "Injection: 15 mg/mL (1 mL), 30 mg/mL (1, 2 mL); contains 10% alcohol and tromethamine; some preparations may be preservative free"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1060 (Ketorolac monograph)"
    },
    {
        "id": "fx-lacosamide",
        "name": "Lacosamide",
        "category": "antiepileptic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "HL partial-onset seizures 1 mo to under 17 yr, under 30 kg: initial PO 1 mg/kg/dose BID (under 6 kg PO band included; IV under 6 kg differs - next row); titration/maintenance by weight table, 30 kg and over bands differ (Harriet Lane 24e p.1062).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 1,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child 1 mo and over, under 30 kg, initial oral dose BID (HL weight table; confirm band)",
                "minAgeMonths": 1,
                "maxWeightKg": 30,
                "maxWeightExclusive": true
            },
            {
                "route": "IV",
                "frequency": "Three times daily",
                "notes": "Under 6 kg initial IV 0.66 mg/kg/dose TID; other weight bands use BID dosing (Harriet Lane 24e p.1062). Confirm weight band.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 0.66,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child under 6 kg initial IV dose TID (HL weight table; weight band bounds the dose, HL states no mg maximum — no structured cap) (age: at least 1 mo)",
                "minAgeMonths": 1,
                "maxWeightKg": 6,
                "maxWeightExclusive": true
            }
        ],
        "indications": ["Focal (partial-onset) seizures"],
        "contraindications": [],
        "formulations": [
            "Oral solution: Vimpat and generics: 10 mg/mL (200 mL); contains aspartame, parabens, and propylene glycol",
            "Tabs: Vimpat and generics: 50, 100, 150, 200 mg Extended-released caps (Motpoly XR): 100, 150, 200 mg; for Q24 hr dosing"
        ],
        "monitoring": [
            "For suicidal behavior and ideation"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1062 (Lacosamide monograph)"
    },
    {
        "id": "fx-lamivudine",
        "name": "Lamivudine",
        "category": "antiviral",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "Neonate at least 32 wk gestation: 2 mg/kg/dose PO BID from birth, increase to 4 mg/kg/dose BID at 4 wk, in combination therapy (Harriet Lane 24e p.1064). Not a once-daily dose.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 2,
                "doseBasis": "per-dose",
                "label": "PER DOSE — neonate at least 32 wk gestation, HIV combination therapy BID (HL; frequency corrected)",
                "maxAgeMonths": 1, "maxAgeExclusive": true
            }
        ],
        "indications": ["HIV infection (combination antiretroviral therapy)", "Hepatitis B (monograph use)"],
        "contraindications": [],
        "formulations": [
            "Tabs: Epivir and generics: 150, 300 mg Generics (previously available as Epivir-HBV): 100 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1064 (Lamivudine monograph)"
    },
    {
        "id": "fx-lamotrigine",
        "name": "Lamotrigine",
        "category": "antiepileptic",
        "doses": [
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
                "notes": "Maintenance daily total 4.5\u20137.5 mg/kg/day PO divided every 12 hours with AEDs other than enzyme-inducing drugs or valproate, after slow titration (HL child 2-12 yr, max 300 mg/day; enzyme-inducer and valproate regimens are the rows below; under 2 yr is a different titration schedule). Daily total, not a once-daily single dose. Rash/Stevens-Johnson precautions apply.",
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
        "indications": ["Epilepsy — focal/generalised seizures (maintenance rows)", "Bipolar disorder (monograph use)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1065 (Lamotrigine monograph)",
        "highAlert": true
    },
    {
        "id": "fx-lansoprazole",
        "name": "Lansoprazole",
        "category": "gastrointestinal",
        "doses": [
{"route": "Oral", "frequency": "Once daily to twice daily", "unit": "mg/kg/day", "perKg": true, "min": 0.5, "max": 1.5, "doseBasis": "non-calculable", "calculable": false, "label": "DAILY TOTAL — neonate 1 mo and under, limited data (not recommended in preterm; specialist, not calculable)", "maxAgeMonths": 1, "notes": "HL neonate (limited data, not recommended in preterm neonates): 0.5-1.5 mg/kg/24 hr PO divided once daily-BID (Harriet Lane 24e p.1070). Specialist only - not calculated here."},
{"route": "Oral", "frequency": "Once daily to twice daily", "unit": "mg/kg/day", "perKg": true, "min": 1, "max": 2, "doseBasis": "per-day", "label": "DAILY TOTAL — infant 1 mo to under 12 mo, GERD/erosive oesophagitis divided once daily-BID (HL; HL states no mg maximum for this infant band — no structured cap; NOT a single dose)", "minAgeMonths": 1, "maxAgeMonths": 12, "maxAgeExclusive": true, "notes": "HL infant short-term GERD/erosive oesophagitis: 1-2 mg/kg/24 hr PO divided once daily-BID (Harriet Lane 24e p.1070). HL states no infant maximum - the 30 mg/day cap belongs to the child 1-11 yr row below and is not applied here. Alternative fixed dosing at 3 mo and over: 15 mg/24 hr divided once daily-BID. Daily total, not a single dose."},
{"route": "Oral", "frequency": "Once daily to twice daily", "unit": "mg/kg/day", "perKg": true, "min": 0.7, "max": 3, "doseBasis": "per-day", "label": "DAILY TOTAL — child 1-11 yr, GERD/erosive oesophagitis divided once daily-BID (HL; max 30 mg/day; NOT a single dose)", "minAgeMonths": 12, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxDailyDose_num": 30, "maxDose": "30 mg/day", "notes": "HL child 1-11 yr: 0.7-3 mg/kg/24 hr PO divided once daily-BID, max 30 mg/24 hr (Harriet Lane 24e p.1070). Fixed alternative: 30 kg and under 15 mg once daily, over 30 kg 30 mg once daily; may increase to 30 mg BID after at least 2 wk without response. Daily total, not a single dose."},
{"route": "Oral", "frequency": "Once daily", "unit": "mg", "perKg": false, "value": 15, "doseBasis": "fixed", "maxSingleDose_num": 15, "maxDailyDose_num": 15, "maxDose": "15 mg/day", "label": "GERD — adolescent/adult 12 yr and over, 15 mg once daily (HL)", "minAgeMonths": 144, "notes": "HL 12 yr-adult GERD: 15 mg PO once daily for up to 8 wk (Harriet Lane 24e p.1070). Erosive oesophagitis is 30 mg once daily - see next row."},
{"route": "Oral", "frequency": "Once daily", "unit": "mg", "perKg": false, "value": 30, "doseBasis": "fixed", "maxSingleDose_num": 30, "maxDailyDose_num": 30, "maxDose": "30 mg/day", "label": "Erosive oesophagitis — adolescent/adult 12 yr and over, 30 mg once daily (HL)", "minAgeMonths": 144, "notes": "HL 12 yr-adult erosive oesophagitis: 30 mg PO once daily x 8-16 wk, maintenance 15 mg once daily (Harriet Lane 24e p.1070)."}
],
        "indications": ["Gastro-oesophageal reflux disease", "Erosive oesophagitis"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1070 (Lansoprazole monograph)"
    },
    {
        "id": "fx-letermovir",
        "name": "Letermovir",
        "category": "antiviral",
        "doses": [
                {
                    "route": "IV/PO",
                    "frequency": "Once daily",
                    "notes": "HL HSCT CMV prophylaxis: start between day 0-28 post-transplant, continue through day 100 (through day 200 if at risk of late CMV disease). 480 mg IV/PO once daily at 30 kg and over (3 to under 12 yr weight table below 30 kg: 6-<7.5 kg 80 mg PO/40 mg IV; 7.5-<15 kg 120/60; 15-<30 kg 240/120; 12-18 yr and adult 30 kg and over 480 mg). Reduce dose by 50% with cyclosporine (ciclosporin). Kidney-transplant prophylaxis is a different band: 12 yr and over and 40 kg and over, 480 mg once daily started day 0-7 and given through day 200, also halved with cyclosporine (Harriet Lane 24e p.1071).",
                    "unit": "mg",
                    "perKg": false,
                    "value": 480,
                    "doseBasis": "fixed",
                    "maxSingleDose_num": 480, "maxDailyDose_num": 480, "maxDose": "480 mg/day", "label": "CMV prophylaxis HSCT — age 3 yr and over and 30 kg and over, once daily (HL)",
                    "minAgeMonths": 36,
                    "minWeightKg": 30
                }
            ],
        "indications": ["CMV prophylaxis after haematopoietic stem-cell transplant"],
        "contraindications": [],
        "formulations": [
            "Injection: 20 mg/mL (12, 24 mL); contains hydroxypropyl betadex, preservative free"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1071 (Letermovir monograph)"
    },
    {
        "id": "fx-levofloxacin",
        "name": "Levofloxacin",
        "category": "antibiotic",
        "doses": [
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
        "indications": ["Bacterial infections (susceptible organisms)"],
        "contraindications": [
            "Hypersensitivity to other quinolones"
        ],
        "formulations": [
            "Tabs: 250, 500, 750 mg",
            "Oral solution: 25 mg/mL (100, 200, 480 mL)"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1074 (Levofloxacin monograph)"
    },
    {
        "id": "fx-lidocaine-and-prilocaine",
        "name": "Lidocaine and Prilocaine",
        "category": "analgesic",
        "doses": [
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
        "indications": [
            "Topical anaesthesia of intact skin before painful procedures"
        ],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1078 (Lidocaine and Prilocaine monograph)",
        "highAlert": true
    },
    {
        "id": "fx-liraglutide",
        "name": "Liraglutide",
        "category": "endocrine",
        "doses": [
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
        "indications": ["Type 2 diabetes mellitus", "Weight management (monograph use)"],
        "contraindications": [
            "patients with a family history of medullary thyroid carcinoma and in patients with multiple endocrine neoplasia syndrome type 2"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1080 (Liraglutide monograph)"
    },
    {
        "id": "fx-lisdexamfetamine",
        "name": "Lisdexamfetamine",
        "category": "psychiatric",
        "doses": [
            {"min": 20, "max": 30, "unit": "mg/day", "perKg": false, "route": "Oral", "frequency": "Once daily in the morning (QAM); increase by 10-20 mg/day at weekly intervals if needed", "doseBasis": "fixed", "label": "ADHD starting dose — age 6 yr and over, once daily QAM (HL; max 70 mg/day)", "notes": "HL ADHD: child 6 yr and over start 20-30 mg PO QAM (adult start 30 mg); may increase by 10-20 mg/24 hr at weekly intervals up to a maximum of 70 mg/24 hr (p.1081). Renal maxima are lower: GFR 15 to under 30 max 50 mg/day; GFR under 15 or ESRD on haemodialysis max 30 mg/day. Morning dosing only — insomnia/appetite suppression.", "minAgeMonths": 72, "maxSingleDose_num": 70, "maxDailyDose_num": 70, "maxDose": "70 mg/day"}
        ],
        "indications": [
            "Attention-deficit/hyperactivity disorder"
        ],
        "contraindications": [
            "amphetamine or sympathomimetic hypersensitivity, symptomatic cardiovascular disease, moderate/severe hypertension, hyperthyroidism, glaucoma, agitated states, drug/alcohol abuse history, and MAO inhibitors (concurrent or use within 14 days)"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1081 (Lisdexamfetamine monograph)"
    },
    {
        "id": "fx-lisinopril",
        "name": "Lisinopril",
        "category": "cardiovascular",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Age 6-17 yr start 0.07-0.1 mg/kg/dose PO once daily, max initial 5 mg/dose; titrate to max 0.61 mg/kg/day or 40 mg/day (Harriet Lane 24e p.1082).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.07,
                "max": 0.1,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 6-17 yr hypertension starting dose (HL; under 6 yr limited data)",
                "minAgeMonths": 72,
                "maxAgeMonths": 216,
                "maxAgeExclusive": true,
                "maxSingleDose_num": 5
            }
        ],
        "indications": ["Hypertension", "Heart failure / proteinuria (ACE-inhibitor monograph uses)"],
        "contraindications": [
            "hypersensitivity and history of angioedema with other ACE inhibitors and in combination with a neprilysin inhibitor (e.g., sacubitril)"
        ],
        "formulations": [
            "Tabs: 2.5, 5, 10, 20, 30, 40 mg Oral solution (Qbrelis): 1 mg/mL (150 mL); contains sodium benzoate"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1082 (Lisinopril monograph)"
    },
    {
        "id": "fx-lithium",
        "name": "Lithium",
        "category": "psychiatric",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Three times daily",
                "notes": "Harriet Lane lithium (p.1083): initial 15-60 mg/kg/day divided TID-QID with level monitoring. A 5-20 mg/kg/dose TID row reaches 60 mg/kg/day only at its top and invites overdose; not calculable as written.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 5,
                "max": 20,
                "doseBasis": "non-calculable",
                "label": "UNVERIFIED basis — HL initial dose is 15-60 mg/kg/DAY divided TID-QID; this row can exceed it",
                "calculable": false
            }
        ],
        "indications": [
            "TID using extended-release tablets)"
        ],
        "contraindications": [
            "TID\u2013QID"
        ],
        "formulations": [
            "Tabs: 300 mg Extended-release tabs: 300 mg (Lithobid and generics), 450 mg Citrate salt:"
        ],
        "monitoring": [
            "Neurologic toxicities because an encephalopathic syndrome followed by irreversible brain damage has been reported"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1083 (Lithium monograph)",
        "renalFlag": "caution"
    },
    {
        "id": "fx-loperamide",
        "name": "Loperamide",
        "category": "gastrointestinal",
        "doses": [
            {"value": 1, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Three times daily on the first day; then 0.1 mg/kg/dose after each loose stool (not exceeding the first-day doses)", "doseBasis": "fixed", "label": "Age 2-5 yr, 13 to under 21 kg — first-day dose (HL)", "notes": "HL acute diarrhoea: age 2-5 yr (13 to under 21 kg) 1 mg PO TID on the first day, then 0.1 mg/kg/dose after each loose stool, not exceeding the number of first-day doses (p.1084). Avoid under 2 yr (paralytic ileus reports).", "minAgeMonths": 24, "maxAgeMonths": 72, "maxAgeExclusive": true, "minWeightKg": 13, "maxWeightKg": 21, "maxWeightExclusive": true, "maxSingleDose_num": 1, "maxDailyDose_num": 3, "maxDose": "1 mg/dose"},{"value": 2, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Twice daily on the first day; then 0.1 mg/kg/dose after each loose stool (not exceeding the first-day doses)", "doseBasis": "fixed", "label": "Age 6-8 yr, 21-27 kg — first-day dose (HL)", "notes": "HL acute diarrhoea: age 6-8 yr (21-27 kg) 2 mg PO BID on the first day, then 0.1 mg/kg/dose after each loose stool, not exceeding the number of first-day doses (p.1084).", "minAgeMonths": 72, "maxAgeMonths": 108, "maxAgeExclusive": true, "minWeightKg": 21, "maxWeightKg": 27, "maxSingleDose_num": 2, "maxDailyDose_num": 4, "maxDose": "2 mg/dose"},{"value": 2, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Three times daily on the first day; then 0.1 mg/kg/dose after each loose stool (not exceeding the first-day doses)", "doseBasis": "fixed", "label": "Age 9-11 yr, over 27-43 kg — first-day dose (HL)", "notes": "HL acute diarrhoea: age 9-11 yr (over 27-43 kg) 2 mg PO TID on the first day, then 0.1 mg/kg/dose after each loose stool, not exceeding the number of first-day doses (p.1084).", "minAgeMonths": 108, "maxAgeMonths": 144, "maxAgeExclusive": true, "minWeightKg": 27, "minWeightExclusive": true, "maxWeightKg": 43, "maxSingleDose_num": 2, "maxDailyDose_num": 6, "maxDose": "2 mg/dose"},
            {"value": 4, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "4 mg x1, then 2 mg after each loose stool (max 8 mg/day at 12 to under 18 yr)", "doseBasis": "fixed", "label": "Age 12 to under 18 yr, first dose (HL; max 8 mg/day)", "notes": "HL acute diarrhoea, 12 yr and over: 4 mg PO x1, then 2 mg after each loose stool; maximum 8 mg/day under 18 yr and 16 mg/day in adults (adult row below) (p.1084).", "minAgeMonths": 144, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 4, "maxDailyDose_num": 8, "maxDose": "4 mg/dose"},{"value": 4, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "4 mg x1, then 2 mg after each loose stool (max 16 mg/day)", "doseBasis": "fixed", "label": "Adult 18 yr and over, first dose (HL; max 16 mg/day)", "notes": "HL acute diarrhoea, adult: 4 mg PO x1, then 2 mg after each loose stool; maximum 16 mg/day (p.1084).", "minAgeMonths": 216, "maxSingleDose_num": 4, "maxDailyDose_num": 16, "maxDose": "4 mg/dose"},
            {
                "route": "Oral",
                "frequency": "Two to three times daily (BID-TID)",
                "notes": "Daily total — NOT a single dose. HL chronic diarrhoea (intestinal failure/short bowel/other noninfectious causes), infant-child limited data: 0.08-0.24 mg/kg/day PO divided BID-TID, max 2 mg/dose (p.1084). Avoid under 2 yr (paralytic ileus reports) — gated at 24 mo, mirroring the formulary row.",
                "maxDose": "2 mg/dose",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 0.08,
                "max": 0.24,
                "maxSingleDose_num": 2,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 2 yr and over, chronic diarrhoea limited-data divided BID-TID (HL; avoid under 2 yr; NOT a single dose)",
                "minAgeMonths": 24
            }
        ],
        "indications": ["Acute diarrhoea", "Chronic diarrhoea (limited-data row)"],
        "contraindications": [
            "Acute dysentery",
            "Acute ulcerative colitis",
            "Bacterial enterocolitis caused by salmonella, shigella, campylobacter",
            "Clostridium difficile"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1084 (Loperamide monograph)"
    },
    {
        "id": "fx-loratadine-pseudoephedrine",
        "name": "Loratadine / Pseudoephedrine",
        "category": "antihistamine",
        "doses": [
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
        "indications": ["Allergic rhinitis with nasal congestion (antihistamine + decongestant combination)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1084 (Loratadine ± pseudoephedrine monograph)"
    },
    {
        "id": "fx-lumacaftor-and-ivacaftor",
        "name": "Lumacaftor and Ivacaftor",
        "category": "respiratory",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 12 hours",
                "notes": "75 mg Oral, Every 12 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 75,
                "doseBasis": "non-calculable",
                "label": "CFTR modulator component — age/weight-banded combination, see monograph", "calculable": false
            },
            {
                "route": "Oral",
                "frequency": "Every 12 hours",
                "notes": "100 mg Oral, Every 12 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 100,
                "doseBasis": "non-calculable",
                "label": "CFTR modulator component — age/weight-banded combination, see monograph", "calculable": false
            }
        ],
        "indications": ["Cystic fibrosis (CFTR modulator combination)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "AST/ ALT and ocular exam at baseline"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1087 (Lumacaftor and Ivacaftor monograph)"
    },
    {
        "id": "fx-magnesium-citrate",
        "name": "Magnesium Citrate",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "Oral",
                "notes": "Oral solution by age: 2-<6 yr 60-90 mL/day; 6-12 yr 100-150 mL/day; over 12 yr 150-300 mL/day, divided once daily to twice daily. The mg range shown is not an HL dose \u2014 use the mL band. Caution in renal insufficiency. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "min": 400,
                "max": 1200,
                "doseBasis": "non-calculable",
                "label": "Constipation dose is by age-banded mL \u2014 see notes",
                "calculable": false
            }
        ],
        "indications": [
            "BID Bowel prep"
        ],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Magnesium level) and patients receiving digoxin"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1089 (Magnesium Citrate monograph)"
    },
    {
        "id": "fx-magnesium-hydroxide",
        "name": "Magnesium Hydroxide",
        "category": "gastrointestinal",
        "doses": [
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
        "indications": ["Constipation (laxative rows)", "Antacid (tablet row)"],
        "contraindications": [
            "PO once daily\u2013QID"
        ],
        "formulations": [
            "Tabs: 400 mg PO once daily\u2013QID Adult: Liquid (400 mg/5 mL): 5\u201315 mL/dose PO once daily\u2013QID Concentrated liquid (800 mg/5 mL): 2.5\u20137.5 mL/dose PO once daily\u2013QID"
        ],
        "monitoring": [
            "Magnesium level) and patients receiving digoxin"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1089 (Magnesium Hydroxide monograph)"
    },
    {
        "id": "fx-magnesium-oxide",
        "name": "Magnesium Oxide",
        "category": "vitamin",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Divided TID-QID (per-dose shown is one third of the daily total for TID; for QID give one quarter)",
                "notes": "Per dose from 5-10 mg/kg/day PO divided TID-QID for magnesium supplementation (Harriet Lane 24e p.1090): shown amount is one third of the daily total (TID division); if divided QID each dose is one quarter. Adult supplementation is 400-800 mg/day, so the daily total is capped at 800 mg/day.", "maxDailyDose_num": 800, "maxDose": "800 mg/day",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 1.666,
                "max": 3.333,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child magnesium supplementation (third of 5-10 mg/kg/day divided TID-QID) (age: at least 1 yr)",
                "minAgeMonths": 12
            },
            {
                "route": "Oral",
                "frequency": "Four times daily",
                "notes": "Per dose (one quarter) from 65-130 mg/kg/day PO divided QID for hypomagnesaemia (Harriet Lane 24e p.1090). Adult hypomagnesaemia dose is 2000 mg/day divided QID, so each dose is capped at 500 mg and the daily total at 2000 mg/day. This is NOT the supplement dose (5-10 mg/kg/day) and not a laxative/antacid range.", "maxSingleDose_num": 500, "maxDailyDose_num": 2000, "maxDose": "500 mg/dose",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 16.25,
                "max": 32.5,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 12 mo and over, hypomagnesaemia (quarter of 65-130 mg/kg/day divided QID; max 500 mg/dose, 2000 mg/day)",
                "minAgeMonths": 12
            }
        ],
        "indications": [
            "Magnesium supplementation",
            "QID Hypomagnesemia"
        ],
        "contraindications": [
            "TID\u2013QID"
        ],
        "formulations": [],
        "monitoring": [
            "Magnesium level) and patients receiving digoxin"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1090 (Magnesium Oxide monograph)"
    },
    {
        "id": "fx-mefloquine-hcl",
        "name": "Mefloquine HCL",
        "category": "antiparasitic",
        "doses": [
            {
                "route": "Oral",
                "notes": "Under 10 kg: 5 mg/kg PO once weekly for prophylaxis; 10 kg and over use fixed fractions (Harriet Lane 24e p.1094).",
                "unit": "mg/kg",
                "perKg": true,
                "value": 5,
                "doseBasis": "per-dose",
                "maxSingleDose_num": 50, "maxDose": "50 mg/dose", "label": "PER DOSE — child 12 mo and over and under 10 kg, malaria prophylaxis once weekly (HL 'child' weight band)",
                "maxWeightKg": 10,
                "maxWeightExclusive": true,
                "frequency": "Once weekly",
                "minAgeMonths": 12
            },
            {
                "route": "Oral",
                "notes": "Age 6 mo and over, over 5 kg: 15 mg/kg PO once (max 750 mg), then 10 mg/kg (max 500 mg) 6-12 hr later, in combination therapy (Harriet Lane 24e p.1094).",
                "unit": "mg/kg",
                "perKg": true,
                "value": 15,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 6 mo and over and over 5 kg malaria treatment, first dose (HL)",
                "minAgeMonths": 6,
                "minWeightKg": 5,
                "minWeightExclusive": true,
                "maxSingleDose_num": 750,
                "frequency": "Single first dose (see notes)"
            }
        ],
        "indications": ["Malaria prophylaxis", "Malaria treatment"],
        "contraindications": [
            "active or recent history of depression, anxiety disorders, psychosis or schizophrenia, seizures, or hypersensitivity to quinine or quinidine"
        ],
        "formulations": [],
        "monitoring": [
            "Monitor liver enzymes and ocular exams for therapies >1 yr"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1094 (Mefloquine HCL monograph)"
    },
    {
        "id": "fx-mesalamine",
        "name": "Mesalamine",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Divided once daily-BID (daily total)",
                "notes": "60-80 mg/kg/day PO divided once daily-BID by formulation, max 4.8 g/day (Harriet Lane 24e p.1096). Daily total.",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 60,
                "max": 80,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child/adolescent 5 yr and over, ulcerative colitis divided once daily-BID (HL child/adolescent; Delzicol 5-18 yr; max 4.8 g/day)",
                "minAgeMonths": 60,
                "maxDailyDose_num": 4800
            }
        ],
        "indications": ["Ulcerative colitis"],
        "contraindications": [
            "active peptic ulcer disease, severe renal failure, and salicylate hypersensitivity"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1096 (Mesalamine monograph)"
    },
    {
        "id": "fx-methadone-hcl",
        "name": "Methadone HCL",
        "category": "analgesic",
        "doses": [
{"route": "PO/SC/IM/IV", "frequency": "Every 4-6 hours PRN pain", "unit": "mg/kg/day", "perKg": true, "value": 0.7, "doseBasis": "per-day", "label": "DAILY TOTAL — child 12 mo and over, divided Q4-6 hr PRN pain, PO/SC/IM/IV (HL 'child'; max 10 mg/dose; NOT a single dose)", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 10, "maxDose": "10 mg/dose", "notes": "HL child analgesia: 0.7 mg/kg/24 hr PO, SC, IM or IV divided Q4-6 hr PRN pain, max 10 mg/dose (Harriet Lane 24e p.1099). HL states 'child' with no younger band, so the 12 mo child-convention gate is stated on the label. Daily total, not a single dose. Long half-life - accumulation and QT prolongation risk; specialist supervision."}
],
        "indications": [
            "Analgesia"
        ],
        "contraindications": [],
        "formulations": [
            "Tabs: 5, 10 mg Tabs, dispersible (Methadose and generics): 40 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1099 (Methadone HCL monograph)",
        "highAlert": true
    },
    {
        "id": "fx-methimazole",
        "name": "Methimazole",
        "category": "endocrine",
        "doses": [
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
                "notes": "Initial daily total 0.4\u20130.7 mg/kg/day PO divided every 8 hours, maximum 30 mg/day; maintenance is a fraction of the initial dose. Daily total, not a single dose.",
                "adultMaxDose_num": 30,
                "doseBasis": "per-day"
            }
        ],
        "indications": [
            "Hyperthyroidism",
            "Methemoglobinemia"
        ],
        "contraindications": [
            "Hyperthyroidism"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1100 (Methimazole monograph)",
        "highAlert": true
    },
    {
        "id": "fx-methylene-blue",
        "name": "Methylene Blue",
        "category": "antidote",
        "doses": [
            {
                "route": "IV/IO", "frequency": "Single dose over 5 min; may repeat in 30-60 min if needed",
                "notes": "HL methaemoglobinaemia: 1-2 mg/kg/dose IV/IO over 5 min; may repeat in 30-60 min if needed (p.1100). Caution in G6PD deficiency (haemolysis) and with serotonergic drugs (serotonin syndrome).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 1,
                "max": 2,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child/adult methaemoglobinaemia IV (HL; HL states no maximum — no structured cap) (age: at least 1 mo)",
                "minAgeMonths": 1
            }
        ],
        "indications": [
            "Methemoglobinemia"
        ],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1100 (Methylene Blue monograph)"
    },
    {
        "id": "fx-methylphenidate-hcl",
        "name": "Methylphenidate HCL",
        "category": "psychiatric",
        "doses": [
{"route": "Oral (immediate-release)", "frequency": "Twice daily before breakfast and lunch (starting dose; may add afternoon dose)", "unit": "mg/dose", "perKg": false, "min": 2.5, "max": 5, "doseBasis": "fixed", "label": "ADHD immediate-release starting dose — age 6 yr and over, before breakfast and lunch (HL)", "minAgeMonths": 72, "notes": "HL immediate-release 6 yr and over: initial 0.3 mg/kg/dose (or 2.5-5 mg/dose) before breakfast and lunch; increase by 0.1 mg/kg/dose (or 5-10 mg/24 hr) weekly; extra afternoon dose may be given. Maintenance 0.3-1 mg/kg/24 hr; max 2 mg/kg/24 hr or 60 mg/24 hr at 50 kg and under, 100 mg/24 hr over 50 kg (Harriet Lane 24e p.1101)."},
{"route": "Oral (extended-release, Concerta type)", "frequency": "Once daily in the morning (QAM) starting dose", "unit": "mg", "perKg": false, "value": 18, "doseBasis": "fixed", "maxDailyDose_num": 54, "maxDose": "54 mg/day", "label": "ADHD extended-release starting dose — age 6-12 yr, 18 mg each morning (HL; max 54 mg/day)", "minAgeMonths": 72, "maxAgeMonths": 156, "maxAgeExclusive": true, "notes": "HL extended-release once-daily (Concerta) methylphenidate-naive 6-12 yr: start 18 mg QAM; increase weekly by 18 mg to max 54 mg/24 hr (Harriet Lane 24e p.1101-1102). The 72 mg/day ceiling belongs only to the 13-17 yr row. HL also states patients over 50 kg may use a higher extended-release max of 108 mg/24 hr - specialist titration only; the structured cap on this row stays at the age-band maximum and does not calculate 108 mg/day."},
{"route": "Oral (extended-release, Concerta type)", "frequency": "Once daily in the morning (QAM) starting dose", "unit": "mg", "perKg": false, "value": 18, "doseBasis": "fixed", "maxDailyDose_num": 72, "maxDailyDosePerKg_num": 2, "maxDose": "72 mg/day", "label": "ADHD extended-release starting dose — age 13-17 yr, 18 mg each morning (HL; max 72 mg/day, not over 2 mg/kg/day)", "minAgeMonths": 156, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL extended-release once-daily (Concerta) methylphenidate-naive 13-17 yr: start 18 mg QAM; increase weekly by 18 mg to max 72 mg/24 hr, not over 2 mg/kg/24 hr (Harriet Lane 24e p.1101-1102). Adult starting option 18-36 mg QAM is not this paediatric row. HL also states patients over 50 kg may use a higher extended-release max of 108 mg/24 hr - specialist titration only; the structured cap on this row stays at the age-band maximum and does not calculate 108 mg/day."},
{"route": "Oral", "frequency": "Once daily (maximum, not a starting dose)", "unit": "mg/day", "perKg": false, "value": 72, "doseBasis": "non-calculable", "calculable": false, "label": "Daily maximum by age (6-12 yr: 54 mg/day; 13-17 yr: 72 mg/day) — not a dose to prescribe", "notes": "HL extended-release maxima: 54 mg/24 hr at 6-12 yr, 72 mg/24 hr (not over 2 mg/kg/24 hr) at 13-17 yr (Harriet Lane 24e p.1101). Maximum only - titrate from the starting-dose rows; not calculated here. HL also states patients over 50 kg may use a higher extended-release max of 108 mg/24 hr - specialist titration only; the structured cap on this row stays at the age-band maximum and does not calculate 108 mg/day."}
],
        "indications": ["Attention-deficit/hyperactivity disorder"],
        "contraindications": [
            "glaucoma, anxiety disorders, motor tics, and Tourette syndrome"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1101 (Methylphenidate HCL monograph)"
    },
    {
        "id": "fx-metolazone",
        "name": "Metolazone",
        "category": "diuretic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Divided once daily-BID (daily total)",
                "notes": "Child oedema 0.2-0.4 mg/kg/day PO divided once daily-BID (Harriet Lane 24e p.1105). Daily total.",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 0.2,
                "max": 0.4,
                "doseBasis": "per-day",
                "label": "PER DAY — child oedema, daily total once daily-BID (HL) (age: at least 1 yr) — HL states no child mg maximum; adult edema ceiling 20 mg/day structured as row ceiling","maxDailyDose_num":20,"maxDose":"20 mg/day",
                "minAgeMonths": 12
            }
        ],
        "indications": ["Oedema (child row in this entry)", "Hypertension (adult monograph use)"],
        "contraindications": [
            "Patients with anuria, hepatic coma, or hypersensitivity to sulfonamides or thiazides"
        ],
        "formulations": [
            "Tabs: 2.5, 5, 10 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1105 (Metolazone monograph)"
    },
    {
        "id": "fx-micafungin-sodium",
        "name": "Micafungin Sodium",
        "category": "antifungal",
        "doses": [
            {
                "route": "IV",
                "frequency": "Every 24 hours",
                "notes": "HL neonate/infant invasive candidiasis (trial population over 48 hr and under 120 days): 1 kg and over 7-10 mg/kg/dose IV Q24 hr (10-12 mg/kg/dose may be needed if HIV-exposed/infected); under 1 kg 10 mg/kg/dose, with data suggesting 15 mg/kg/dose in preterm neonates (p.1108). This row is encoded for the neonatal month; 1-4 mo use is specialist.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 7,
                "max": 10,
                "doseBasis": "per-dose",
                "label": "PER DOSE — neonate at least 1 kg, invasive candidiasis trial dose (HL; manufacturer 4 mg/kg non-CNS/non-ocular row below) — HL states no mg maximum — no structured cap",
                "maxAgeMonths": 1, "maxAgeExclusive": true,
                "minWeightKg": 1
            },
            {
                "route": "IV",
                "frequency": "Every 24 hours",
                "notes": "Age 1 mo and over: 2-4 mg/kg/dose IV Q24 hr, max 100 mg/dose (Harriet Lane 24e p.1108).",
                "maxDose": "100 mg/dose",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 2,
                "max": 4,
                "maxSingleDose_num": 100,
                "adultMaxDose_num": 100,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant 1 mo and over / child / adolescent (HL)",
                "minAgeMonths": 1
            },
            {
                "route": "IV",
                "frequency": "Every 24 hours",
                "notes": "HL neonate non-CNS/non-ocular candidiasis: manufacturer dose 4 mg/kg/dose IV Q24 hr, despite PK modelling suggesting higher exposure needs; no neonatal maximum stated (the 150 mg/day maximum belongs to the older-child esophageal/aspergillosis regimen and does not apply here) (p.1108). Confirm indication.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 4,
                "doseBasis": "per-dose",
                "label": "PER DOSE — neonate non-CNS/non-ocular candidiasis, manufacturer dose (HL; invasive-candidiasis trial 7-10 mg/kg row above) — HL states no mg maximum — no structured cap",
                "maxAgeMonths": 1, "maxAgeExclusive": true
            }
        ],
        "indications": ["Invasive candidiasis / candidaemia", "Oesophageal candidiasis and prophylaxis (monograph uses)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1108 (Micafungin Sodium monograph)"
    },
    {
        "id": "fx-miconazole",
        "name": "Miconazole",
        "category": "antifungal",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "50 mg Oral, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 50,
                "doseBasis": "non-calculable",
                "label": "Oral gel — age-banded and route-specific; not a systemic fixed dose (see notes)", "calculable": false
            }
        ],
        "indications": ["Oral candidiasis (oral gel row)", "Topical/vaginal fungal infections (monograph forms)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1109 (Miconazole monograph)"
    },
    {
        "id": "fx-mineral-oil",
        "name": "Mineral OIL",
        "category": "gastrointestinal",
        "doses": [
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
        "indications": [
            "Constipation",
            "General infections"
        ],
        "contraindications": [],
        "formulations": [
            "Tabs: 50, 75, 100 mg Caps: 50, 75, 100 mg Extended"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1112 (Mineral OIL monograph)"
    },
    {
        "id": "fx-minocycline",
        "name": "Minocycline",
        "category": "antibiotic",
        "doses": [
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
        "indications": ["General bacterial infections", "Acne (immediate- and extended-release rows)", "Rosacea (monograph use)"],
        "contraindications": [
            "Rosacea"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1112 (Minocycline monograph)"
    },
    {
        "id": "fx-minoxidil",
        "name": "Minoxidil",
        "category": "cardiovascular",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Under 12 yr start 0.1-0.2 mg/kg/day PO once daily, max initial 5 mg/day; usual effective 0.25-1 mg/kg/day, max 50 mg/day (Harriet Lane 24e p.1113).",
                "maxDose": "5 mg/day",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 0.1,
                "max": 0.2,
                "maxDailyDose_num": 5,
                "doseBasis": "per-day",
                "label": "PER DAY — child under 12 yr hypertension starting dose, once daily (HL) (age: at least 12 mo)",
                "maxAgeMonths": 144,
                "maxAgeExclusive": true,
                "minAgeMonths": 12
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Daily total — NOT a single dose. 10–40 mg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg/day",
                "perKg": false,
                "min": 10,
                "max": 40,
                "doseBasis": "non-calculable",
                "label": "Daily total — severe hypertension, specialist titration (see notes)",
                "calculable": false
            }
        ],
        "indications": [
            "Hypertension"
        ],
        "contraindications": [
            "acute MI, dissecting aortic aneurysm, and pheochromocytoma"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1113 (Minoxidil monograph)"
    },
    {
        "id": "fx-mometasone-furoate-fomoterol-fumarate",
        "name": "Mometasone Furoate / Fomoterol Fumarate",
        "category": "respiratory",
        "doses": [
            {
                "route": "Inhaled/Intranasal (product-specific)",
                "frequency": "Once daily",
                "notes": "50 mcg Oral, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mcg",
                "perKg": false,
                "value": 50,
                "doseBasis": "non-calculable",
                "label": "Combination inhaler/nasal — strength/age-banded (see notes)", "calculable": false
            },
            {
                "route": "Inhaled",
                "frequency": "Once daily",
                "notes": "100 mcg Inhaled, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mcg",
                "perKg": false,
                "value": 100,
                "doseBasis": "non-calculable",
                "label": "Combination inhaler/nasal — strength/age-banded (see notes)", "calculable": false
            }
        ],
        "indications": ["Asthma maintenance (combination inhaler)", "Allergic rhinitis (nasal mometasone in monograph)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Monitor linear growth in children; especially with long-term use"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1114 (Mometasone furoate ± fomoterol fumarate monograph)"
    },
    {
        "id": "fx-mupirocin",
        "name": "Mupirocin",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Topical",
                "notes": "application Topical. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "calculable": false, "label": "Non-calculable — see notes"
            }
        ],
        "indications": ["Topical bacterial skin infection / nasal MRSA decolonisation (monograph uses)"],
        "contraindications": [],
        "formulations": [
            "Ointment: 2% (15, 30 g); contains propylene glycol"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1118 (Mupirocin monograph)"
    },
    {
        "id": "fx-mycophenolate",
        "name": "Mycophenolate",
        "category": "immunosuppressant",
        "doses": [
            {
                "value": 600,
                "unit": "mg/m\u00b2/dose",
                "perKg": false,
                "calculable": false,
                "route": "Oral",
                "frequency": "Twice daily",
                "label": "Child/adolescent mycophenolate mofetil — BSA-based",
                "maxDose": "2000 mg/day",
                "notes": "Mycophenolate mofetil 600 mg/m\u00b2/dose PO twice daily (organ-specific maxima apply; heart/liver regimens may go higher under specialist care). Calculate from BSA; not a fixed 600 mg dose.",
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
                "notes": "Mycophenolic acid 400 mg/m\u00b2/dose PO twice daily, maximum 720 mg per dose. Calculate from BSA; formulations are not interchangeable mg-for-mg.",
                "maxSingleDose_num": 720,
                "adultMaxDose_num": 720,
                "doseBasis": "bsa"
            }
        ],
        "indications": ["Transplant rejection prophylaxis (immunosuppression)", "Autoimmune disease (monograph uses)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 500 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1119 (Mycophenolate monograph)",
        "highAlert": true
    },
    {
        "id": "fx-nafcillin",
        "name": "Nafcillin",
        "category": "antibiotic",
        "doses": [
            {
                "route": "IV/IM",
                "frequency": "Every 12 hours",
                "notes": "HL neonatal nafcillin 50-100 mg/kg/day by postnatal age/gestation; meningitis twice the dose (p.1121).",
                "unit": "mg/kg/day",
                "perKg": true,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — neonate 1 mo and under, PNA/gestation-banded table (see notes; not calculable from one row)",
                "calculable": false,
                "maxAgeMonths": 1,
                "min": 50,
                "max": 100
            },
            {
                "route": "IV/IM",
                "frequency": "Every 8 hours",
                "notes": "HL neonatal nafcillin by postnatal age/gestation (p.1121).",
                "unit": "mg/kg/day",
                "perKg": true,
                "value": 75,
                "doseBasis": "non-calculable",
                "label": "DAILY TOTAL — neonate 1 mo and under, PNA/gestation-banded table (see notes; not calculable from one row)",
                "calculable": false,
                "maxAgeMonths": 1
            }
        ],
        "indications": ["Staphylococcal and other susceptible bacterial infections"],
        "contraindications": [
            "Patients with known allergy to corn or corn products"
        ],
        "formulations": [
            "Injection: 0.4 mg/mL (1, 10 mL); some pr"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1121 (Nafcillin monograph)"
    },
    {
        "id": "fx-naproxen-naproxen-sodium",
        "name": "Naproxen/naproxen Sodium",
        "category": "analgesic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 12 hours",
                "notes": "Over 2 yr analgesia 5-10 mg/kg/dose PO Q12 hr, max 1000 mg/day (Harriet Lane 24e p.1123).",
                "maxDose": "1000 mg/day",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 5,
                "max": 10,
                "maxDailyDose_num": 1000,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child over 2 yr analgesia (HL; daily cap corrected)",
                "minAgeMonths": 24,
                "minAgeExclusive": true
            }
        ],
        "indications": ["Pain and inflammation (NSAID analgesia row)", "Fever / juvenile arthritis (monograph uses)"],
        "contraindications": [
            "Treating perioperative pain for coronary artery bypass graft surgery"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1123 (Naproxen/naproxen Sodium monograph)"
    },
    {
        "id": "fx-neomycin-sulfate",
        "name": "Neomycin Sulfate",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 6-8 hours",
                "notes": "Daily total — NOT a single dose. 50–100 mg/kg/day Oral, Every 6-8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL infant/child/adolescent 50-100 mg/kg/day, max 12 g/day; preterm/newborn band in monograph (p.1124).",
                "maxDose": "12 g/day",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 50,
                "max": 100,
                "maxDailyDose_num": 12000,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — infant/child/adolescent 1 mo and over, hepatic encephalopathy oral divided Q6-8 hr x 5-6 days (HL; NOT a single dose)",
                "minAgeMonths": 1
            },
            {
                "route": "Oral",
                "frequency": "Every 4 hours",
                "notes": "HL bowel prep (in combination with erythromycin base): child 90 mg/kg/24 hr PO divided Q4 hr x 2-3 days = 15 mg/kg/dose (p.1124). This is NOT the hepatic encephalopathy regimen (50-100 mg/kg/24 hr divided Q6-8 hr x 5-6 days, max 12 g/24 hr — row above).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 15,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 12 mo and over, bowel prep with erythromycin Q4 hr x 2-3 days (HL 'child'; 90 mg/kg/day; NOT hepatic coma)",
                "minAgeMonths": 12,
                "maxDailyDosePerKg_num": 90
            }
        ],
        "indications": ["Hepatic encephalopathy (oral row)", "Preoperative bowel preparation (with erythromycin row)"],
        "contraindications": [
            "Ulcerative bowel disease, intestinal obstruction, or aminoglycoside hypersensitivity"
        ],
        "formulations": [
            "Tabs: 500 mg"
        ],
        "monitoring": [
            "Monitor for nephrotoxicity and ototoxicity"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1124 (Neomycin Sulfate monograph)"
    },
    {
        "id": "fx-neomycin-polymyxin-b-ophthalmic-products",
        "name": "Neomycin/polymyxin B Ophthalmic Products",
        "category": "antibiotic",
        "doses": [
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
        "indications": [
            "Gramicidin",
            "Hydrocortisone"
        ],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Monitor intraocular pressure if use is \u2265 10 days"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1125 (Neomycin/polymyxin B Ophthalmic Products monograph)"
    },
    {
        "id": "fx-neomycin-polymyxin-b-bacitracin",
        "name": "Neomycin/polymyxin B/bacitracin",
        "category": "antibiotic",
        "doses": [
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
        "indications": ["Topical bacterial skin infection prevention/treatment"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1126 (Neomycin/polymyxin B/bacitracin monograph)"
    },
    {
        "id": "fx-nevirapine",
        "name": "Nevirapine",
        "category": "antiviral",
        "doses": [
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
        "indications": ["HIV infection (combination therapy; newborn prophylaxis row)"],
        "contraindications": [
            "moderate/ severe hepatic impairment (Child-Pugh class B or C) and postexposure (occupational or nonoccupational) prophylactic regimens"
        ],
        "formulations": [
            "Tabs: 200 mg Extended-release tabs: 400 mg"
        ],
        "monitoring": [
            "Monitor liver function tests (obtain transaminases immediately after development of hepatitis signs/symptoms, hypersensitivity reactions, or rash) and complete blood counts"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1127 (Nevirapine monograph)"
    },
    {
        "id": "fx-niacin-vitamin-b",
        "name": "Niacin/vitamin B",
        "category": "vitamin",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Three times daily",
                "notes": "50–100 mg/dose Oral, Three times daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg/dose",
                "perKg": false,
                "min": 50,
                "max": 100,
                "doseBasis": "non-calculable",
                "label": "Niacin — indication/age-banded; not a routine paediatric fixed dose (see notes)", "calculable": false
            }
        ],
        "indications": ["Niacin deficiency / pellagra", "Dyslipidaemia (monograph use, specialist)"],
        "contraindications": [
            "Hepatic dysfunction, active peptic ulcer",
            "Severe hypotension"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1128 (NIACIN/VITAMIN B3 monograph)"
    },
    {
        "id": "fx-nicardipine",
        "name": "Nicardipine",
        "category": "cardiovascular",
        "doses": [
            {
                "route": "IV",
                "frequency": "Continuous IV infusion (titrate every 15-30 min)",
                "notes": "HL child severe hypertension: start 0.5-1 mcg/kg/min continuous IV infusion; may increase as needed every 15-30 min up to a maximum of 4-5 mcg/kg/min (Harriet Lane 24e p.1129). The 0.5-1 range here is the starting rate only, not the ceiling.",
                "unit": "mcg/kg/min",
                "perKg": true,
                "min": 0.5,
                "max": 1,
                "doseBasis": "per-minute",
                "label": "INFUSION — child severe hypertension, STARTING rate 0.5-1 mcg/kg/min (HL max 4-5 mcg/kg/min) (age: at least 1 mo)",
                "minAgeMonths": 1
            }
        ],
        "indications": ["Severe hypertension (IV infusion row)"],
        "contraindications": [
            "advanced aortic stenosis"
        ],
        "formulations": [
            "Caps (immediate release): 20, 30 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1129 (Nicardipine monograph)"
    },
    {
        "id": "fx-nifedipine",
        "name": "Nifedipine",
        "category": "cardiovascular",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 12-24 hours",
                "notes": "Daily total — NOT a single dose. 0.2–0.5 mg/kg/day Oral, Every 12-24 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child sustained-release start 0.2-0.5 mg/kg/day (initial max 30-60 mg/day), may increase to max 3 mg/kg/day up to 120 mg/day on titration (p.1130); the numeric cap on this STARTING row is the 60 mg/day initial maximum.",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 0.2,
                "max": 0.5,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 12 mo and over, sustained-release starting dose divided Q12-24 hr (HL 'child'; NOT a single dose)",
                "minAgeMonths": 12,
                "maxDailyDose_num": 60,
                "maxDailyDosePerKg_num": 3,
                "maxDose": "60 mg/day"
            }
        ],
        "indications": ["Hypertension (sustained-release row)"],
        "contraindications": [
            "Adults with severe obstructive coronary artery disease or recent mi",
            "In hypertensive emergencies"
        ],
        "formulations": [
            "Caps: 10 mg (0.34 mL), 20 mg (0.45 mL) Sustained-release tabs: (Procardia XL and generics): 30, 60, 90 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1130 (Nifedipine monograph)"
    },
    {
        "id": "fx-nirsevimab",
        "name": "Nirsevimab",
        "category": "antiviral",
        "doses": [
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
        "indications": ["RSV prophylaxis \u2014 first-season and second-season IM rows"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1131 (Nirsevimab monograph)"
    },
    {
        "id": "fx-nortriptyline-hydrochloride",
        "name": "Nortriptyline Hydrochloride",
        "category": "psychiatric",
        "doses": [
            {
                "route": "Oral",
                "notes": "HL nocturnal enuresis 8-11 yr (26-35 kg): 10-20 mg PO QHS (p.1135). Specialist, ECG monitoring.",
                "unit": "mg",
                "perKg": false,
                "min": 10,
                "max": 20,
                "doseBasis": "fixed",
                "frequency": "Once daily at bedtime (QHS)",
                "label": "Age 8 yr to under 12 yr, 26-35 kg, enuresis at bedtime (HL 8-11 yr band)", "maxSingleDose_num": 20, "maxDailyDose_num": 20, "minAgeMonths": 96, "maxAgeMonths": 144, "maxAgeExclusive": true, "minWeightKg": 26, "maxWeightKg": 35
            },
            { "value": 10, "unit": "mg", "perKg": false, "route": "Oral", "frequency": "Once daily at bedtime", "doseBasis": "fixed", "label": "Age 6 yr to under 8 yr, 20-25 kg, enuresis at bedtime (HL 6-7 yr band)", "maxSingleDose_num": 10, "maxDailyDose_num": 10, "minAgeMonths": 72, "maxAgeMonths": 96, "maxAgeExclusive": true, "minWeightKg": 20, "maxWeightKg": 25, "notes": "HL nocturnal enuresis 6-7 yr (20-25 kg): 10 mg PO QHS (Harriet Lane 24e p.1135). Specialist, ECG monitoring." },
            {
                "route": "Oral",
                "notes": "HL nocturnal enuresis over 11 yr (36-54 kg): 25-35 mg PO QHS (p.1135). Specialist, ECG monitoring. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "min": 25,
                "max": 35,
                "doseBasis": "fixed",
                "frequency": "Once daily at bedtime (QHS)",
                "label": "Adolescent over 11 yr, 36-54 kg, enuresis at bedtime (HL over 11 yr band; specialist)", "maxSingleDose_num": 35, "maxDailyDose_num": 35,
                "minAgeMonths": 132, "minAgeExclusive": true, "minWeightKg": 36, "maxWeightKg": 54
            }
        ],
        "indications": ["Nocturnal enuresis \u2014 bedtime rows by age/weight band (specialist, ECG monitoring)"],
        "contraindications": [],
        "formulations": [
            "Caps: 10, 25, 50, 75 mg; may contain benzyl alcohol, parabens, or EDTA"
        ],
        "monitoring": [
            "Monitor for clinical worsening of depression and suicidal ideation/behavior following the initiation of therapy or after dose changes"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1135 (Nortriptyline Hydrochloride monograph)"
    },
    {
        "id": "fx-octreotide-acetate",
        "name": "Octreotide Acetate",
        "category": "endocrine",
        "doses": [
            {
                "route": "Subcutaneous",
                "frequency": "Every 12-24 hours",
                "notes": "Daily total — NOT a single dose. 1–10 mcg/kg/day Subcutaneous, Every 12-24 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL infant/child 1-10 mcg/kg/day, max 1500 mcg/day (p.1136).",
                "unit": "mcg/kg/day",
                "perKg": true,
                "min": 1,
                "max": 10,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — infant/child 1 mo and over, SC divided Q12-24 hr (HL; max 1500 mcg/day)",
                "minAgeMonths": 1,
                "maxDailyDose_num": 1500,
                "maxDose": "1500 mcg/day"
            }
        ],
        "indications": ["Secretory diarrhoea / hormone-secreting tumours and other antisecretory uses (specialist)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1136 (Octreotide Acetate monograph)"
    },
    {
        "id": "fx-ofloxacin",
        "name": "Ofloxacin (otic and Ophthalmic)",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Otic/Ophthalmic (preparation-specific)",
                "notes": "application Otic/Ophthalmic (preparation-specific). Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "calculable": false, "label": "Non-calculable — see notes"
            }
        ],
        "indications": ["Otitis externa / otitis media with perforation (otic)", "Bacterial conjunctivitis (ophthalmic)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1137 (Ofloxacin (otic and Ophthalmic) monograph)"
    },
    {
        "id": "fx-olanzapine",
        "name": "Olanzapine",
        "category": "psychiatric",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Single dose",
                "notes": "HL severe/refractory agitation 12 yr and over: 5-10 mg PO single dose (Harriet Lane 24e p.1138). Maintenance bipolar/schizophrenia dosing starts 2.5-5 mg once daily, target 10 mg once daily, suggested max 20 mg/day — not this row.",
                "unit": "mg",
                "perKg": false,
                "min": 5,
                "max": 10,
                "doseBasis": "fixed",
                "label": "Severe agitation single dose — adolescent 12 yr and over (HL)", "maxSingleDose_num": 10, "minAgeMonths": 144
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "1.25 mg Oral, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 1.25,
                "doseBasis": "non-calculable",
                "label": "Bipolar I starting dose — young child 4-6 yr, specialist (limited data)", "calculable": false
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "HL bipolar I: child 6-12 yr start 2.5 mg PO once daily x7 days (limited data), adolescent start 2.5 or 5 mg once daily; target 10 mg once daily, suggested max 20 mg/24 hr (Harriet Lane 24e p.1138). Schizophrenia start (8 yr and over) is 2.5 or 5 mg once daily — specialist titration.",
                "maxDose": "20 mg/day",
                "unit": "mg",
                "perKg": false,
                "value": 2.5,
                "maxDailyDose_num": 20,
                "doseBasis": "fixed",
                "label": "Bipolar I starting dose — age 6 yr and over, specialist (HL 6-12 yr start; adolescent start 2.5 or 5 mg)", "minAgeMonths": 72
            }
        ],
        "indications": [
            "Schizophrenia"
        ],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1138 (Olanzapine monograph)"
    },
    {
        "id": "fx-olopatadine",
        "name": "Olopatadine",
        "category": "antihistamine",
        "doses": [
            {
                "route": "Ophthalmic",
                "notes": "application Ophthalmic. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "calculable": false, "label": "Non-calculable — see notes"
            }
        ],
        "indications": ["Allergic conjunctivitis (ophthalmic)", "Allergic rhinitis (nasal form in monograph)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1140 (Olopatadine monograph)"
    },
    {
        "id": "fx-oxacillin",
        "name": "Oxacillin",
        "category": "antibiotic",
        "doses": [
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
        "indications": ["Staphylococcal and other susceptible bacterial infections"],
        "contraindications": [],
        "formulations": [
            "Tabs: 150, 300, 600 mg Extended-release tabs (Oxtellar XR and generics):"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1145 (Oxacillin monograph)"
    },
    {
        "id": "fx-oxcarbazepine",
        "name": "Oxcarbazepine",
        "category": "antiepileptic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "Under 2 yr start 7.5-10 mg/kg/day divided BID, titrate to max 60-90 mg/kg/day (limited data) (Harriet Lane 24e p.1145).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 3.75,
                "max": 5,
                "doseBasis": "per-dose",
                "label": "PER DOSE — from birth to under 2 yr, adjunctive seizures starting dose (half of 7.5-10 mg/kg/day divided BID; HL under-2-yr band, no lower bound stated)",
                "maxAgeMonths": 24,
                "maxAgeExclusive": true
            },
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "Start 8-10 mg/kg/day divided BID, max initial 600 mg/day, then titrate to weight-banded maintenance (Harriet Lane 24e p.1145).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 4,
                "max": 5,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 2 yr and over adjunctive seizures, starting dose (half of 8-10 mg/kg/day divided BID; HL)",
                "minAgeMonths": 24,
                "maxDailyDose_num": 600
            },
            {"route": "Oral", "frequency": "Twice daily", "unit": "mg/day", "perKg": false, "value": 900, "doseBasis": "per-day", "label": "DAILY TOTAL — child 4-16 yr, adjunctive maintenance 20-29 kg divided BID (HL weight band; NOT a single dose)", "minAgeMonths": 48, "maxAgeMonths": 204, "maxAgeExclusive": true, "minWeightKg": 20, "maxWeightKg": 29, "maxDailyDose_num": 900, "maxDose": "900 mg/day", "notes": "HL adjunctive maintenance 4-16 yr after titration: 20-29 kg 900 mg/day, over 29-39 kg 1200 mg/day, over 39 kg 1800 mg/day, divided BID (p.1146). Monotherapy maintenance by weight (20 kg and over) is tabulated in the monograph and not calculated as separate rows here."},
            {"route": "Oral", "frequency": "Twice daily", "unit": "mg/day", "perKg": false, "value": 1200, "doseBasis": "per-day", "label": "DAILY TOTAL — child 4-16 yr, adjunctive maintenance over 29-39 kg divided BID (HL weight band; NOT a single dose)", "minAgeMonths": 48, "maxAgeMonths": 204, "maxAgeExclusive": true, "minWeightKg": 29, "minWeightExclusive": true, "maxWeightKg": 39, "maxDailyDose_num": 1200, "maxDose": "1200 mg/day", "notes": "HL adjunctive maintenance 4-16 yr: over 29-39 kg 1200 mg/day divided BID (p.1146)."},
            {"route": "Oral", "frequency": "Twice daily", "unit": "mg/day", "perKg": false, "value": 1800, "doseBasis": "per-day", "label": "DAILY TOTAL — child 4-16 yr, adjunctive maintenance over 39 kg divided BID (HL weight band; NOT a single dose)", "minAgeMonths": 48, "maxAgeMonths": 204, "maxAgeExclusive": true, "minWeightKg": 39, "minWeightExclusive": true, "maxDailyDose_num": 1800, "maxDose": "1800 mg/day", "notes": "HL adjunctive maintenance 4-16 yr: over 39 kg 1800 mg/day divided BID (p.1146)."}
        ],
        "indications": ["Focal (partial-onset) seizures — adjunctive therapy"],
        "contraindications": [
            "PO once daily"
        ],
        "formulations": [
            "Tabs: 150, 300, 600 mg Extended-release tabs (Oxtellar XR and generics): 150, 300, 600 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1145 (Oxcarbazepine monograph)"
    },
    {
        "id": "fx-oxybutynin-chloride",
        "name": "Oxybutynin Chloride",
        "category": "other",
        "doses": [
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
        "indications": [
            "Neurogenic/overactive bladder"
        ],
        "contraindications": [
            "glaucoma, GI obstruction, megacolon, myasthenia gravis, severe colitis, hypovolemia, and GU obstruction"
        ],
        "formulations": [
            "Tabs: 2.5, 5 mg Tabs, extended release: 5, 10, 15 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1147 (Oxybutynin Chloride monograph)"
    },
    {
        "id": "fx-oxycodone",
        "name": "Oxycodone",
        "category": "analgesic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 4-6 hours",
                "notes": "Infant 6 mo and under: 0.025-0.05 mg/kg/dose PO Q4-6 hr PRN (Harriet Lane 24e p.1148).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.025,
                "max": 0.05,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant 1 mo to 6 mo, opioid-naive (HL infant 6 mo and under, limited data; neonatal use specialist)",
                "minAgeMonths": 1,
                "maxAgeMonths": 6
            },
            {
                "route": "Oral",
                "frequency": "Every 4-6 hours",
                "notes": "Over 6 mo and under 50 kg: 0.05-0.15 mg/kg/dose PO Q4-6 hr PRN, up to 5 mg/dose initially (Harriet Lane 24e p.1148).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.05,
                "max": 0.15,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant over 6 mo / child / adolescent under 50 kg (HL)",
                "minAgeMonths": 6,
                "minAgeExclusive": true,
                "maxWeightKg": 50,
                "maxWeightExclusive": true,
                "maxSingleDose_num": 5
            }
        ],
        "indications": ["Moderate-to-severe pain (opioid analgesia)"],
        "contraindications": [],
        "formulations": [
            "Oral solution: 1 mg/mL (5, 15, 473 mL); contains alcohol Concentrated oral solution: 20 mg/mL (30 mL); may contain saccharin"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1148 (Oxycodone monograph)",
        "highAlert": true
    },
    {
        "id": "fx-oxymetazoline",
        "name": "Oxymetazoline",
        "category": "respiratory",
        "doses": [
            {
                "route": "Intranasal",
                "notes": "application Topical. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "label": "Nasal spray/drops \u2014 short course only",
                "calculable": false
            }
        ],
        "indications": ["Nasal congestion (short-course decongestant)"],
        "contraindications": [
            "patients on MAO inhibitor therapy"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1150 (Oxymetazoline monograph)"
    },
    {
        "id": "fx-palivizumab",
        "name": "Palivizumab",
        "category": "antiviral",
        "doses": [
            {
                "route": "IM",
                "notes": "Age 24 mo and under: 15 mg/kg/dose IM monthly in RSV season, max five doses/season (Harriet Lane 24e p.1150).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 15,
                "doseBasis": "per-dose",
                "label": "PER DOSE — neonate/infant 24 mo and under RSV prophylaxis, monthly IM (HL; preterm neonates eligible)",
                "maxAgeMonths": 24,
                "frequency": "Once monthly in RSV season"
            }
        ],
        "indications": ["Respiratory syncytial virus (RSV) prophylaxis in high-risk infants"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1150 (Palivizumab monograph)"
    },
    {
        "id": "fx-pancrelipase-pancreatic-enzymes",
        "name": "Pancrelipase/pancreatic Enzymes",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "Oral",
                "notes": "Pancrelipase is dosed in lipase units per meal/snack (commonly 500\u20132500 units/kg/meal, max 10,000 units/kg/day) with dietitian guidance; not calculated here. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "calculable": false,
                "label": "Enzyme replacement \u2014 lipase units per meal, dietitian-guided"
            }
        ],
        "indications": ["Pancreatic enzyme replacement (exocrine pancreatic insufficiency)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1151 (Pancrelipase/pancreatic Enzymes monograph)"
    },
    {
        "id": "fx-paromomycin-sulfate",
        "name": "Paromomycin Sulfate",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 8 hours",
                "notes": "Per dose from 25-35 mg/kg/day divided Q8 hr x 5-10 days (Harriet Lane 24e p.1154).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 8.333,
                "max": 11.666,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child/adult intestinal amebiasis/giardiasis (third of 25-35 mg/kg/day divided Q8 hr; HL states no maximum for this indication — no structured cap) (age: at least 1 yr)",
                "minAgeMonths": 12
            },
            {
                "route": "Oral",
                "frequency": "Twice daily (BID division; HL daily total may be divided BID-QID)",
                "notes": "Cryptosporidiosis: per dose shown is the BID division of 25-35 mg/kg/day divided BID-QID x 14 days with companion drugs; for TID/QID divide the daily total by 3/4. Adult ceiling 2000 mg/day structured (500 mg QID) (Harriet Lane 24e p.1154).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 12.5,
                "max": 17.5,
                "doseBasis": "per-dose",
                "maxDailyDose_num": 2000, "maxDose": "2000 mg/day",
                "label": "PER DOSE — infant/child/adolescent cryptosporidiosis (half of 25-35 mg/kg/day divided BID; HL BID-QID division)",
                "minAgeMonths": 1
            }
        ],
        "indications": ["Intestinal amebiasis, Dientamoeba fragilis and Giardia lamblia infection", "Cryptosporidiosis in immunocompromised/nutritionally deficient patients"],
        "contraindications": [
            "Intestinal obstruction"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1154 (Paromomycin Sulfate monograph)"
    },
    {
        "id": "fx-paroxetine",
        "name": "Paroxetine",
        "category": "psychiatric",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "10 mg Oral, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 10,
                "doseBasis": "non-calculable",
                "label": "Limited paediatric data — specialist only, age/indication-specific (see notes)", "calculable": false
            }
        ],
        "indications": ["Depression / anxiety disorders (limited paediatric data, specialist)"],
        "contraindications": [
            "Patients taking monoamine oxidase inhibitors (maois)",
            "Within 14 days of discontinuing maois",
            "Patients taking linezolid, methylene blue, pimozide, or thioridazine"
        ],
        "formulations": [],
        "monitoring": [
            "Monitor for clinical worsening of depression and suicidal ideation/behavior following the initiation of therapy or after dose changes"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1155 (Paroxetine monograph)"
    },
    {
        "id": "fx-penicillin-g-preparations-aqueous-potassium-and-sodium",
        "name": "Penicillin G Preparations\u2014aqueous Potassium and Sodium",
        "category": "antibiotic",
        "doses": [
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
        "indications": ["Bacterial infections incl. meningitis and congenital syphilis (susceptible organisms)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1157 (Penicillin G Preparations\u2014aqueous Potassium and Sodium monograph)"
    },
    {
        "id": "fx-penicillin-g-preparations-benzathine",
        "name": "Penicillin G Preparations\u2014benzathine",
        "category": "antibiotic",
        "doses": [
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
                "notes": "HL group A streptococci infant/child: 25,000-50,000 units/kg/dose IM once, max 1.2 million units; OR fixed bands over 1 mo and under 27 kg 600,000 units, 27 kg and over 1.2 million units. Congenital syphilis neonate 50,000 units/kg once and syphilis infant/child max 2.4 million units are different indications (Harriet Lane 24e p.1157). IM only — never IV.",
                "adultMaxDose_num": 1200000,
                "doseBasis": "per-dose"
            }
        ],
        "indications": ["Group A streptococcal infection / rheumatic-fever prophylaxis", "Syphilis (monograph use)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1157 (Penicillin G Preparations\u2014benzathine monograph)"
    },
    {
        "id": "fx-penicillin-g-preparations-penicillin-g-benzathine-and-penicillin-g-procaine",
        "name": "Penicillin G Preparations\u2014penicillin G Benzathine and Penicillin G Procaine",
        "category": "antibiotic",
        "doses": [
            {
                "unit": "units",
                "perKg": false,
                "calculable": false,
                "route": "IM",
                "frequency": "Once",
                "label": "Benzathine/procaine combination \u2014 weight-banded IM dose",
                "notes": "Weight-banded single IM dose: under 14 kg 600,000 units; 14 to under 27 kg 900,000\u20131,200,000 units; larger children/adults 1,200,000\u20132,400,000 units depending on product/indication. Do not use for syphilis. IM only \u2014 never IV.",
                "doseBasis": "non-calculable"
            }
        ],
        "indications": ["Streptococcal and other susceptible bacterial infections (long-acting IM combination)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1158 (Penicillin g preparations—penicillin g monograph)"
    },
    {
        "id": "fx-penicillin-v-potassium",
        "name": "Penicillin V Potassium",
        "category": "antibiotic",
        "doses": [
                {
                    "route": "Oral",
                    "frequency": "Every 6-8 hours",
                    "notes": "Daily total — NOT a single dose. 25–75 mg/kg/day Oral, Every 6-8 hours. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL infant/child 25-75 mg/kg/day, max 2 g/day (p.1159).",
                    "maxDose": "2 g/day",
                    "unit": "mg/kg/day",
                    "perKg": true,
                    "min": 25,
                    "max": 75,
                    "maxDailyDose_num": 2000,
                    "doseBasis": "per-day",
                    "label": "DAILY TOTAL — infant/child 1 mo and over, oral divided Q6-8 hr (HL; max 2 g/day)",
                    "minAgeMonths": 1,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                },
                {
                    "route": "Oral",
                    "frequency": "Twice to three times daily x 10 days (BID-TID; BID only if good compliance expected)",
                    "notes": "HL acute group A streptococcal pharyngitis, child under 27 kg: 250 mg PO BID-TID x 10 days (BID regimen only if good compliance expected) (p.1159). 250 mg PO twice daily x 10 days if under 27 kg and at least 1 yr old (at/over 27 kg: 500 mg twice daily). Not a neonatal dose — infants use weight-based dosing only where indicated. Confirm indication and organ function in the current formulary before prescribing.",
                    "unit": "mg",
                    "perKg": false,
                    "value": 250,
                    "doseBasis": "fixed",
                    "maxSingleDose_num": 250, "maxDailyDose_num": 750, "maxDose": "750 mg/day", "label": "Group A strep pharyngitis — child 1 yr and over, under 27 kg, 250 mg BID-TID (HL)",
                    "maxWeightKg": 27,
                    "maxWeightExclusive": true,
                    "minAgeMonths": 12,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                },
                {
                    "route": "Oral",
                    "frequency": "Twice to three times daily x 10 days (BID only if good compliance expected)",
                    "notes": "HL acute group A streptococcal pharyngitis: child 27 kg and over, adolescent and adult 500 mg PO BID-TID x 10 days (BID regimen only if good compliance is expected); under 27 kg 250 mg BID-TID x 10 days (Harriet Lane 24e p.1159).",
                    "unit": "mg",
                    "perKg": false,
                    "value": 500,
                    "doseBasis": "fixed",
                    "maxSingleDose_num": 500, "maxDailyDose_num": 1500, "maxDose": "1500 mg/day", "label": "Group A strep pharyngitis — child/adolescent 2 yr and over, 27 kg and over (HL child 27 kg and over)",
                    "minWeightKg": 27,
                    "minAgeMonths": 24,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": false
                }
            ],
        "indications": ["Bacterial infections (susceptible organisms, oral)", "Group A streptococcal pharyngitis (rows in this entry)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 250, 500 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1159 (Penicillin V Potassium monograph)"
    },
    {
        "id": "fx-pentamidine-isethionate",
        "name": "Pentamidine Isethionate",
        "category": "respiratory",
        "doses": [
{"route": "Inhaled (nebulized)", "frequency": "Once monthly (prophylaxis)", "unit": "mg/kg", "perKg": true, "doseBasis": "per-dose", "label": "PCP prophylaxis inhaled — child 12 mo to under 5 yr (HL; max 300 mg/dose)", "notes": "HL inhalation prophylaxis under 5 yr: 9 mg/kg (max 300 mg/dose) once monthly (Harriet Lane 24e p.1160).", "minAgeMonths": 12, "maxAgeMonths": 60, "maxAgeExclusive": true, "maxSingleDose_num": 300, "maxDose": "300 mg/dose", "value": 9},
{"route": "Inhaled (nebulized)", "frequency": "Once monthly (prophylaxis)", "unit": "mg", "perKg": false, "doseBasis": "fixed", "maxSingleDose_num": 300, "maxDose": "300 mg/dose", "label": "PCP prophylaxis inhaled — child/adolescent 5 yr and over, 300 mg once monthly (HL)", "notes": "HL inhalation prophylaxis 5 yr and over: 300 mg once monthly (Harriet Lane 24e p.1160).", "minAgeMonths": 60, "value": 300},
{"route": "IM/IV", "frequency": "Once daily x 14-21 days", "unit": "mg/kg/dose", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — child 12 mo and over, PCP treatment IM/IV once daily (HL; IV preferred; HL states no treatment maximum — no structured cap)", "notes": "HL Pneumocystis treatment (child and adult): 4 mg/kg/24 hr IM/IV once daily x 14-21 days, IV preferred (Harriet Lane 24e p.1160). Infuse IV over 1-2 hr. Do not use the leishmaniasis 2 mg/kg low end for PCP.", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "value": 4},
{"route": "IM/IV", "frequency": "Once daily x 7-10 days", "unit": "mg/kg/dose", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — child 12 mo and over, trypanosomiasis IM/IV once daily (HL; HL states no treatment maximum — no structured cap)", "notes": "HL trypanosomiasis without CNS involvement: 4 mg/kg/24 hr IM/IV once daily x 7-10 days (Harriet Lane 24e p.1160). Infuse IV over 1-2 hr.", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "value": 4},
{"route": "IM/IV", "frequency": "Once daily, up to 15 doses", "unit": "mg/kg/dose", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — child 12 mo and over, visceral leishmaniasis IM/IV once daily (HL; HL states no treatment maximum — no structured cap)", "notes": "HL visceral leishmaniasis: 2-4 mg/kg/dose IM/IV once daily for up to 15 doses (Harriet Lane 24e p.1160). Infuse IV over 1-2 hr.", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "min": 2, "max": 4},
{"route": "IM/IV", "frequency": "Every other day x 4-7 doses", "unit": "mg/kg/dose", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — child 12 mo and over, cutaneous leishmaniasis IM/IV every other day (HL; HL states no treatment maximum — no structured cap)", "notes": "HL cutaneous leishmaniasis: 2-4 mg/kg/dose IM/IV once every other day x 4-7 doses (Harriet Lane 24e p.1160). Infuse IV over 1-2 hr.", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "min": 2, "max": 4},
{"route": "IM/IV", "frequency": "Every 3-4 weeks (every 2 weeks for HSCT)", "unit": "mg/kg/dose", "perKg": true, "doseBasis": "per-dose", "label": "PER DOSE — child 12 mo and over, PCP prophylaxis IM/IV (HL; max 300 mg/dose)", "notes": "HL systemic PCP prophylaxis: 4 mg/kg/dose IM/IV Q3-4 wk (Q2 wk for haematopoietic stem cell transplant), max single dose 300 mg; IV preferred (Harriet Lane 24e p.1160).", "minAgeMonths": 12, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 300, "maxDose": "300 mg/dose", "value": 4}
],
        "indications": [
            "Pneumocystis pneumonia treatment/prophylaxis", "Trypanosomiasis (without CNS involvement)", "Visceral/cutaneous leishmaniasis"
        ],
        "contraindications": [
            "See HL monograph cautions (hypotension, dysglycaemia, nephrotoxicity)"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1160 (Pentamidine Isethionate monograph)"
    },
    {
        "id": "fx-permethrin",
        "name": "Permethrin",
        "category": "dermatologic",
        "doses": [
            {
                "route": "Topical",
                "notes": "application Topical. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "calculable": false, "label": "Non-calculable — see notes"
            }
        ],
        "indications": ["Scabies", "Head lice"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1161 (Permethrin monograph)"
    },
    {
        "id": "fx-phenazopyridine-hcl",
        "name": "Phenazopyridine HCL",
        "category": "analgesic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Three times daily, up to 2 days with an antibacterial",
                "notes": "12 mg/kg/day PO divided TID at 6 to under 12 yr (= 4 mg/kg/dose), maximum 200 mg/dose, for up to 2 days with an antibacterial. Age 12 yr and over use the fixed row.",
                "maxDose": "200 mg/dose",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 4,
                "maxSingleDose_num": 200,
                "adultMaxDose_num": 200,
                "doseBasis": "per-dose",
                "label": "Age 6 to under 12 yr — 12 mg/kg/day divided TID (per-dose row)", "minAgeMonths": 72, "maxAgeMonths": 144, "maxAgeExclusive": true
            },
            {
                "route": "Oral",
                "frequency": "Three times daily",
                "notes": "HL 12 yr and over/adult: 190-200 mg PO TID until symptoms controlled or for 2 days, with an appropriate antibacterial (p.1162). Give with/after meals; colours urine orange.",
                "unit": "mg",
                "perKg": false,
                "min": 190,
                "max": 200,
                "doseBasis": "fixed",
                "label": "Age 12 yr and over/adult, UTI urinary analgesic TID until symptoms controlled or 2 days (HL; 6 to under 12 yr weight-based row)", "minAgeMonths": 144,
                "maxSingleDose_num": 200, "maxDailyDose_num": 600, "maxDose": "200 mg/dose"
            }
        ],
        "indications": [
            "Loading dose, IV"
        ],
        "contraindications": [
            "porphyria, severe respiratory disease with dyspnea, or obstruction"
        ],
        "formulations": [
            "Tabs: 95 mg [OTC] (12s, 30s), 99.5 mg [OTC] (24s, 72s), 100 mg, 200 mg",
            "Tabs: 15, 16.2, 30, 32.4, 60, 64.8, 97.2, 100 mg Oral elixir or solution: 20 mg/5 mL (15, 473 mL); may contain 15% alcohol"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1162 (Phenazopyridine HCL monograph)"
    },
    {
        "id": "fx-phentolamine-mesylate",
        "name": "Phentolamine Mesylate",
        "category": "cardiovascular",
        "doses": [
            { "value": 0.1, "unit": "mg", "perKg": false, "route": "SC", "frequency": "5 SC injections around the extravasation site within 12 hr (single treatment total)", "doseBasis": "fixed", "label": "Extravasation TOTAL dose (5 SC injections) — neonate/infant/child/adolescent, weight under 2.5 kg (HL table; total max 5 mg)", "notes": "HL weight-banded extravasation table (p.1163): dilute to 0.2 mg/mL in preservative-free NS, give 0.1 mL SC at each of 5 sites around the extravasation (27-30G needle) within 12 hr; total 0.1 mg. Monitor BP Q15 min x4 then Q1 hr x2. Max total: neonate 2.5 mg; infant/child/adolescent/adult 0.1-0.2 mg/kg or 5 mg. Repeat may be necessary — specialist.", "maxSingleDose_num": 0.1, "maxDose": "0.1 mg/dose", "maxWeightKg": 2.5, "maxWeightExclusive": true },
            { "value": 0.25, "unit": "mg", "perKg": false, "route": "SC", "frequency": "5 SC injections around the extravasation site within 12 hr (single treatment total)", "doseBasis": "fixed", "label": "Extravasation TOTAL dose (5 SC injections) — neonate/infant/child/adolescent, weight 2.5 to under 5 kg (HL table; total max 5 mg)", "notes": "HL weight-banded extravasation table (p.1163): dilute to 0.2 mg/mL in preservative-free NS, give 0.25 mL SC at each of 5 sites around the extravasation (27-30G needle) within 12 hr; total 0.25 mg. Monitor BP Q15 min x4 then Q1 hr x2. Max total: neonate 2.5 mg; infant/child/adolescent/adult 0.1-0.2 mg/kg or 5 mg. Repeat may be necessary — specialist.", "maxSingleDose_num": 0.25, "maxDose": "0.25 mg/dose", "minWeightKg": 2.5, "maxWeightKg": 5, "maxWeightExclusive": true },
            { "value": 0.5, "unit": "mg", "perKg": false, "route": "SC", "frequency": "5 SC injections around the extravasation site within 12 hr (single treatment total)", "doseBasis": "fixed", "label": "Extravasation TOTAL dose (5 SC injections) — neonate/infant/child/adolescent, weight 5 to under 10 kg (HL table; total max 5 mg)", "notes": "HL weight-banded extravasation table (p.1163): dilute to 1 mg/mL in preservative-free NS, give 0.1 mL SC at each of 5 sites around the extravasation (27-30G needle) within 12 hr; total 0.5 mg. Monitor BP Q15 min x4 then Q1 hr x2. Max total: neonate 2.5 mg; infant/child/adolescent/adult 0.1-0.2 mg/kg or 5 mg. Repeat may be necessary — specialist.", "maxSingleDose_num": 0.5, "maxDose": "0.5 mg/dose", "minWeightKg": 5, "maxWeightKg": 10, "maxWeightExclusive": true },
            { "value": 1, "unit": "mg", "perKg": false, "route": "SC", "frequency": "5 SC injections around the extravasation site within 12 hr (single treatment total)", "doseBasis": "fixed", "label": "Extravasation TOTAL dose (5 SC injections) — neonate/infant/child/adolescent, weight 10 to under 20 kg (HL table; total max 5 mg)", "notes": "HL weight-banded extravasation table (p.1163): dilute to 1 mg/mL in preservative-free NS, give 0.2 mL SC at each of 5 sites around the extravasation (27-30G needle) within 12 hr; total 1 mg. Monitor BP Q15 min x4 then Q1 hr x2. Max total: neonate 2.5 mg; infant/child/adolescent/adult 0.1-0.2 mg/kg or 5 mg. Repeat may be necessary — specialist.", "maxSingleDose_num": 1, "maxDose": "1 mg/dose", "minWeightKg": 10, "maxWeightKg": 20, "maxWeightExclusive": true },
            { "value": 2, "unit": "mg", "perKg": false, "route": "SC", "frequency": "5 SC injections around the extravasation site within 12 hr (single treatment total)", "doseBasis": "fixed", "label": "Extravasation TOTAL dose (5 SC injections) — neonate/infant/child/adolescent, weight 20 to under 30 kg (HL table; total max 5 mg)", "notes": "HL weight-banded extravasation table (p.1163): dilute to 1 mg/mL in preservative-free NS, give 0.4 mL SC at each of 5 sites around the extravasation (27-30G needle) within 12 hr; total 2 mg. Monitor BP Q15 min x4 then Q1 hr x2. Max total: neonate 2.5 mg; infant/child/adolescent/adult 0.1-0.2 mg/kg or 5 mg. Repeat may be necessary — specialist.", "maxSingleDose_num": 2, "maxDose": "2 mg/dose", "minWeightKg": 20, "maxWeightKg": 30, "maxWeightExclusive": true },
            { "value": 3, "unit": "mg", "perKg": false, "route": "SC", "frequency": "5 SC injections around the extravasation site within 12 hr (single treatment total)", "doseBasis": "fixed", "label": "Extravasation TOTAL dose (5 SC injections) — neonate/infant/child/adolescent, weight 30 to under 40 kg (HL table; total max 5 mg)", "notes": "HL weight-banded extravasation table (p.1163): dilute to 1 mg/mL in preservative-free NS, give 0.6 mL SC at each of 5 sites around the extravasation (27-30G needle) within 12 hr; total 3 mg. Monitor BP Q15 min x4 then Q1 hr x2. Max total: neonate 2.5 mg; infant/child/adolescent/adult 0.1-0.2 mg/kg or 5 mg. Repeat may be necessary — specialist.", "maxSingleDose_num": 3, "maxDose": "3 mg/dose", "minWeightKg": 30, "maxWeightKg": 40, "maxWeightExclusive": true },
            { "value": 4, "unit": "mg", "perKg": false, "route": "SC", "frequency": "5 SC injections around the extravasation site within 12 hr (single treatment total)", "doseBasis": "fixed", "label": "Extravasation TOTAL dose (5 SC injections) — neonate/infant/child/adolescent, weight 40 to under 50 kg (HL table; total max 5 mg)", "notes": "HL weight-banded extravasation table (p.1163): dilute to 1 mg/mL in preservative-free NS, give 0.8 mL SC at each of 5 sites around the extravasation (27-30G needle) within 12 hr; total 4 mg. Monitor BP Q15 min x4 then Q1 hr x2. Max total: neonate 2.5 mg; infant/child/adolescent/adult 0.1-0.2 mg/kg or 5 mg. Repeat may be necessary — specialist.", "maxSingleDose_num": 4, "maxDose": "4 mg/dose", "minWeightKg": 40, "maxWeightKg": 50, "maxWeightExclusive": true },
            { "value": 5, "unit": "mg", "perKg": false, "route": "SC", "frequency": "5 SC injections around the extravasation site within 12 hr (single treatment total)", "doseBasis": "fixed", "label": "Extravasation TOTAL dose (5 SC injections) — neonate/infant/child/adolescent, weight 50 kg and over (HL table; total max 5 mg)", "notes": "HL weight-banded extravasation table (p.1163): dilute to 1 mg/mL in preservative-free NS, give 1 mL SC at each of 5 sites around the extravasation (27-30G needle) within 12 hr; total 5 mg. Monitor BP Q15 min x4 then Q1 hr x2. Max total: neonate 2.5 mg; infant/child/adolescent/adult 0.1-0.2 mg/kg or 5 mg. Repeat may be necessary — specialist.", "maxSingleDose_num": 5, "maxDose": "5 mg/dose", "minWeightKg": 50 },
            { "value": 1, "unit": "mg", "perKg": false, "route": "IV", "frequency": "Single dose (diagnostic test)", "doseBasis": "fixed", "label": "Pheochromocytoma diagnosis — child/adolescent 12 mo and over, IV single dose (HL; adult 5 mg)", "notes": "HL pheochromocytoma diagnosis: child/adolescent 1 mg IV (3 mg IM); adult 5 mg IV/IM (p.1163). Patient resting supine; BP fall >35/24 mmHg is a positive test. Pre-op hypertension dosing differs (child 0.05-0.1 mg/kg/dose IM/IV, max 5 mg, 1-2 hr before surgery, repeat Q2-4 hr PRN).", "minAgeMonths": 12, "maxSingleDose_num": 1 },
            { "value": 3, "unit": "mg", "perKg": false, "route": "IM", "frequency": "Single dose (diagnostic test)", "doseBasis": "fixed", "label": "Pheochromocytoma diagnosis — child/adolescent IM single dose (HL; adult 5 mg)", "notes": "HL pheochromocytoma diagnosis: child/adolescent 3 mg IM (1 mg IV); adult 5 mg IV/IM (p.1163). Patient resting supine; BP fall >35/24 mmHg is a positive test. Pre-op hypertension dosing differs (child 0.05-0.1 mg/kg/dose IM/IV, max 5 mg, 1-2 hr before surgery, repeat Q2-4 hr PRN).", "minAgeMonths": 12, "maxSingleDose_num": 3 }
        ],
        "indications": [
            "Alpha-adrenergic extravasation treatment (SC weight-banded table)",
            "Diagnosis of pheochromocytoma"
        ],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Monitor for hypotension (blood pressure) Q15 min \u00d7 4 then Q1 hr \u00d7 2"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1163 (Phentolamine Mesylate monograph)"
    },
    {
        "id": "fx-phenylephrine-hcl",
        "name": "Phenylephrine HCL",
        "category": "cardiovascular",
        "doses": [
                {
                    "route": "IV",
                    "notes": "Child IV bolus 5-20 mcg/kg/dose Q10-15 min PRN, initial max 500 mcg/dose, subsequent max 1000 mcg/dose (Harriet Lane 24e p.1164).",
                    "maxDose": "500 mCg/dose",
                    "unit": "mcg/kg/dose",
                    "perKg": true,
                    "min": 5,
                    "max": 20,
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
                    "route": "IM/SC",
                    "frequency": "Every 1-2 hours",
                    "notes": "IM/SC 0.1 mg/kg/dose Q1-2 hr PRN, max 5 mg/dose (Harriet Lane 24e p.1164).",
                    "maxDose": "5 mg/dose",
                    "unit": "mg/kg/dose",
                    "perKg": true,
                    "value": 0.1,
                    "maxSingleDose_num": 5,
                    "adultMaxDose_num": 5,
                    "doseBasis": "per-dose",
                    "label": "PER DOSE — child IM/SC (HL) (age: at least 1 mo)",
                    "minAgeMonths": 1,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                }
            ],
        "indications": ["Hypotension / shock (vasopressor bolus rows)", "Nasal/ocular decongestant forms (monograph)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1164 (Phenylephrine HCL monograph)",
        "highAlert": true
    },
    {
        "id": "fx-phosphorus-supplements",
        "name": "Phosphorus Supplements",
        "category": "vitamin",
        "doses": [
{"route": "IV", "frequency": "IV over 24 hours", "unit": "mg/kg/day", "perKg": true, "min": 15, "max": 45, "doseBasis": "per-day", "label": "PER DAY — child IV maintenance/replacement over 24 hr, capped at HL adult ceiling (age: at least 1 mo)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 2000, "maxDose": "2000 mg/day", "notes": "HL child IV maintenance 15-45 mg/kg over 24 hr (0.5-1.5 mmol/kg/24 hr); HL adult IV is 1.5-2 g over 24 hr, so this row is capped at 2000 mg/day and must never exceed the adult figure. Recommended IV rate at most 3.1 mg/kg/hr (0.1 mmol/kg/hr); with potassium salt the potassium infusion rate may limit further. Do not co-infuse with calcium-containing products. This is a 24-hour amount, not a bolus (Harriet Lane 24e p.1167)."},
{"route": "Oral", "frequency": "Three to four times daily (TID-QID)", "unit": "mg/kg/day", "perKg": true, "min": 30, "max": 90, "doseBasis": "per-day", "label": "DAILY TOTAL — child oral maintenance/replacement divided TID-QID, capped at HL adult ceiling (age: at least 1 mo; NOT a single dose)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxDailyDose_num": 4500, "maxDose": "4500 mg/day", "notes": "HL child PO maintenance 30-90 mg/kg/24 hr (1-3 mmol/kg/24 hr) divided TID-QID; HL adult PO is 3-4.5 g/24 hr divided TID-QID, so this row is capped at 4500 mg/day. Daily total, not a single dose (Harriet Lane 24e p.1167)."},
{"route": "IV", "frequency": "Single dose IV over 4-6 hours", "unit": "mg/kg/dose", "perKg": true, "min": 5, "max": 10, "doseBasis": "per-dose", "label": "PER DOSE — acute hypophosphataemia IV over 4-6 hr (HL; HL states no mg maximum — no structured cap) (age: at least 1 mo)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL acute hypophosphataemia: 5-10 mg/kg/dose (0.16-0.32 mmol/kg/dose) IV over 4-6 hr. Recommended IV rate at most 3.1 mg/kg/hr; potassium-salt rate may be limited by the potassium rate. Do not co-infuse with calcium-containing products; monitor calcium, potassium and renal function (Harriet Lane 24e p.1167)."},
{"route": "IV", "frequency": "Single dose IV over 8-12 hours", "unit": "mg/kg/dose", "perKg": true, "min": 10, "max": 20, "doseBasis": "per-dose", "label": "PER DOSE — severe acute hypophosphataemia (phosphate under 1.5 mg/dL) IV over 8-12 hr (age: at least 1 mo)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL severe acute hypophosphataemia (phosphorus under 1.5 mg/dL): 10-20 mg/kg/dose (0.32-0.64 mmol/kg/dose) IV over 8-12 hr has been recommended. Recommended IV rate at most 3.1 mg/kg/hr; do not co-infuse with calcium-containing products (Harriet Lane 24e p.1167)."}
],
        "indications": [
            "Maintenance/replacement"
        ],
        "contraindications": [
            "TID\u2013QID"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1167 (Phosphorus Supplements monograph)"
    },
    {
        "id": "fx-physostigmine-salicylate",
        "name": "Physostigmine Salicylate",
        "category": "antidote",
        "doses": [
            {
                "route": "IM/IV",
                "frequency": "May repeat every 5-10 min PRN to a maximum total of 2 mg", "notes": "HL child reversal of toxic anticholinergic effects: 0.02 mg/kg/dose IM/IV (max 0.5 mg/dose), administered at no more than 0.5 mg/min; may repeat every 5-10 min if no response or symptoms return, up to a maximum total of 2 mg (p.1168). Atropine must always be available. Toxicology guidance.", "maxCumulativeDose_num": 2, "maxDose": "0.5 mg/dose",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 0.02,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 12 mo and over, anticholinergic toxicity reversal IM/IV (HL; max total 2 mg)",
                "minAgeMonths": 12,
                "maxSingleDose_num": 0.5
            }
        ],
        "indications": ["Anticholinergic toxicity reversal"],
        "contraindications": [
            "asthma, gangrene, diabetes, cardiovascular disease, gastrointestinal (GI) or genitourinary tract obstruction, any vagotonic state, and patients receiving choline esters or depolarizing neuromuscular blocking agents (e.g., decamethonium, succinylcholine)"
        ],
        "formulations": [],
        "monitoring": [
            "Monitor INR Q24 hr until INR <4",
            "Monitor INR Q12 hr and give PO vitamin K (dose may be repeated Q12\u201324 hr PRN): <40 kg: 0.06 mg/kg PO \u00d7 1 \u2265 40 kg: 5\u201310 mg PO \u00d7 1"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1168 (Physostigmine Salicylate monograph)"
    },
    {
        "id": "fx-pilocarpine-hcl",
        "name": "Pilocarpine HCL",
        "category": "ophthalmic",
        "doses": [
            {
                "route": "Ophthalmic",
                "notes": "application Ophthalmic. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "calculable": false, "label": "Non-calculable — see notes"
            }
        ],
        "indications": [
            "Xerostomia"
        ],
        "contraindications": [
            "Acute iritis or anterior chamber inflammation",
            "Uncontrolled asthma"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1169 (Pilocarpine HCL monograph)"
    },
    {
        "id": "fx-pimecrolimus",
        "name": "Pimecrolimus",
        "category": "dermatologic",
        "doses": [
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
        "indications": ["Atopic dermatitis (second-line topical)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1170 (Pimecrolimus monograph)"
    },
    {
        "id": "fx-polyethylene-glycol-electrolyte-solution",
        "name": "Polyethylene Glycol\u2014electrolyte Solution",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "Oral",
                "notes": "Daily total — NOT a single dose. 1.5 g/kg/day Oral. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL 2 yr and over bowel cleansing 1.5 g/kg/day, max 100 g/day x 4 days (p.1172).",
                "unit": "g/kg/day",
                "perKg": true,
                "value": 1.5,
                "doseBasis": "per-day",
                "frequency": "Daily total x 4 days (division not stated in HL)", "label": "DAILY TOTAL — child 2 yr and over, bowel cleansing (MiraLax-type) x 4 days (HL; max 100 g/day)",
                "minAgeMonths": 24,
                "maxDailyDose_num": 100,
                "maxDose": "100 g/day"
            },
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "0.125–0.71 g/kg/dose Oral, Twice daily. HL constipation mean effective 0.84 (range 0.25-1.42) g/kg/day divided BID; do not exceed 17 g/day; over 20 kg adult dose (p.1172).",
                "unit": "g/kg/day",
                "perKg": true,
                "min": 0.25,
                "max": 1.42,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 18 mo to 11 yr, constipation divided BID (HL limited data; max 17 g/day)",
                "minAgeMonths": 18,
                "maxAgeMonths": 144, "maxAgeExclusive": true,
                "maxDailyDose_num": 17,
                "maxDose": "17 g/day"
            },
            {
                "route": "Oral",
                "notes": "Daily total — NOT a single dose. 1–1.5 g/kg/day Oral. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL over 3 yr impaction 1-1.5 g/kg/day, max 100 g/day (p.1172).",
                "unit": "g/kg/day",
                "perKg": true,
                "min": 1,
                "max": 1.5,
                "doseBasis": "per-day",
                "frequency": "Daily total x 3-6 days (division not stated in HL)", "label": "DAILY TOTAL — child over 3 yr, fecal impaction (MiraLax-type) x 3-6 days (HL; max 100 g/day)",
                "minAgeMonths": 36,
                "minAgeExclusive": true,
                "maxDailyDose_num": 100,
                "maxDose": "100 g/day"
            }
        ],
        "indications": [
            "L/kg/hr until rectal effluent is clear"
        ],
        "contraindications": [
            "Polyethylene glycol hypersensitivity"
        ],
        "formulations": [],
        "monitoring": [
            "Monitor electrolytes, blood urea nitrogen, serum glucose, and urine osmolality with prolonged administration"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1172 (Polyethylene Glycol\u2014electrolyte Solution monograph)"
    },
    {
        "id": "fx-polymyxin-b-sulfate-and-trimethoprim-sulfate",
        "name": "Polymyxin B Sulfate and Trimethoprim Sulfate",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Ophthalmic/Otic (preparation-specific)",
                "notes": "application Ophthalmic/Otic (preparation-specific). Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "calculable": false, "label": "Non-calculable — see notes"
            }
        ],
        "indications": ["Bacterial conjunctivitis (ophthalmic)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1173 (Polymyxin B Sulfate and Trimethoprim Sulfate monograph)"
    },
    {
        "id": "fx-polymyxin-b-sulfate-neomycin-sulfate-hydrocortisone-otic",
        "name": "Polymyxin B Sulfate, Neomycin Sulfate, Hydrocortisone Otic",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Ophthalmic/Otic (preparation-specific)",
                "notes": "application Ophthalmic/Otic (preparation-specific). Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "calculable": false, "label": "Non-calculable — see notes"
            }
        ],
        "indications": ["Otitis externa (otic antibiotic-steroid)"],
        "contraindications": [
            "Patients with active varicella",
            "Herpes simplex",
            "In cases with perforated eardrum (possible ototoxicity)"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1174 (Polymyxin b sulfate, neomycin sulfate, monograph)"
    },
    {
        "id": "fx-posaconazole",
        "name": "Posaconazole",
        "category": "antifungal",
        "doses": [
            {
                "unit": "mg",
                "perKg": false,
                "calculable": false,
                "route": "Oral/IV (formulation-specific)",
                "label": "Formulation- and weight-specific \u2014 not calculable from a single row",
                "notes": "Suspension, delayed-release tablets and IV posaconazole are not interchangeable; paediatric dosing depends on formulation, weight and indication with level monitoring. Use the current label/HL formulation table.",
                "doseBasis": "non-calculable"
            }
        ],
        "indications": ["Invasive fungal infection prophylaxis/treatment (specialist)"],
        "contraindications": [
            "IV once daily"
        ],
        "formulations": [
            "Noxafil, Noxafil PowderMix, and generics Antifungal agent C 3 Yes Yes No Delayed-release tabs: 100 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1174 (Posaconazole monograph)"
    },
    {
        "id": "fx-potassium-iodide",
        "name": "Potassium Iodide",
        "category": "endocrine",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Three times daily",
                "notes": "Thyrotoxicosis: child 50-250 mg PO three times daily. Sporotrichosis: start 50 mg three times daily and titrate to the lesser of 50 mg/kg/dose or 2000-2500 mg three times daily \u2014 the gram figure is a titrated maximum, never a starting dose. Neonatal Graves: 50-100 mg once daily. Specialist only. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "min": 50,
                "max": 250,
                "doseBasis": "non-calculable",
                "label": "Specialist dosing \u2014 indication bands in notes, not a starting dose",
                "calculable": false
            },
            {
                "route": "Oral",
                "frequency": "Three times daily",
                "notes": "Thyrotoxicosis: child 50-250 mg PO three times daily. Sporotrichosis: start 50 mg three times daily and titrate to the lesser of 50 mg/kg/dose or 2000-2500 mg three times daily \u2014 the gram figure is a titrated maximum, never a starting dose. Neonatal Graves: 50-100 mg once daily. Specialist only. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "min": 2000,
                "max": 2500,
                "doseBasis": "non-calculable",
                "label": "Specialist dosing \u2014 indication bands in notes, not a starting dose",
                "calculable": false
            }
        ],
        "indications": ["Thyrotoxicosis / thyroid storm adjunct (specialist)", "Radiation thyroid protection (monograph use)"],
        "contraindications": [
            "pregnancy, hyperkalemia, iodine-induced goiter, and hypothyroidism"
        ],
        "formulations": [
            "Tabs: Iosat [OTC]: 65 mg (50 mg iodine), 130 mg ThyroSafe [OTC]: 65 mg"
        ],
        "monitoring": [
            "Monitor thyroid function tests"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1176 (Potassium Iodide monograph)"
    },
    {
        "id": "fx-potassium-supplements",
        "name": "Potassium Supplements",
        "category": "vitamin",
        "doses": [
            {
                "route": "Oral",
                "notes": "application Topical. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "label": "Oral potassium supplement \u2014 dose by level/protocol",
                "calculable": false
            }
        ],
        "indications": ["Hypokalaemia treatment / potassium supplementation"],
        "contraindications": [],
        "formulations": [
            "Potassium chloride (40 mEq K = 3 g KCl): Sustained-release caps: 8, 10 mEq Sustained-release tabs: 8, 10, 15, 20 mEq"
        ],
        "monitoring": [
            "Monitor serum potassium"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1177 (Potassium Supplements monograph)"
    },
    {
        "id": "fx-pralidoxime-chloride-atropine",
        "name": "Pralidoxime Chloride Atropine",
        "category": "antidote",
        "doses": [
            {
                "route": "IV",
                "frequency": "Single dose, may repeat in 1-2 hours",
                "notes": "IV intermittent 20-50 mg/kg/dose once, max 2000 mg, may repeat in 1-2 hr; infusion regimen differs (Harriet Lane 24e pralidoxime monograph). Not a Q10-12 hr scheduled dose.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 20,
                "max": 50,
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
        "indications": [
            "Organophosphate poisoning"
        ],
        "contraindications": [
            "poisonings due to phosphorus, inorganic phosphates, or organic phosphates without anticholinesterase activity"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1178 (Pralidoxime chloride ± atropine monograph)",
        "highAlert": true
    },
    {
        "id": "fx-primaquine-phosphate",
        "name": "Primaquine Phosphate",
        "category": "antiparasitic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily x 14 days (relapse prevention)",
                "notes": "Child 0.5 mg/kg/dose PO once daily, max 30 mg/dose; duration by indication, G6PD testing required (Harriet Lane 24e p.1181).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 0.5,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 12 mo and over, malaria radical cure / prophylaxis once daily (HL; G6PD testing required)",
                "minAgeMonths": 12,
                "maxSingleDose_num": 30
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Infant/child 0.3 mg/kg/dose PO once daily x 21 days with clindamycin, max 30 mg/dose (Harriet Lane 24e p.1181).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 0.3,
                "doseBasis": "per-dose",
                "label": "PER DOSE — infant/child PCP treatment with clindamycin, once daily (HL)",
                "minAgeMonths": 1,
                "maxSingleDose_num": 30
            }
        ],
        "indications": ["Malaria radical cure / prophylaxis (G6PD testing required)", "Pneumocystis pneumonia treatment (with clindamycin row)"],
        "contraindications": [
            "Granulocytopenia (e"
        ],
        "formulations": [
            "Tabs: 26.3 mg (15 mg base)"
        ],
        "monitoring": [
            "Monitor electrocardiogram for Q\u2013Tc prolongation in patients with cardiac disease, history of arrhythmias, uncorrected hypokalemia and/or hypomagnesemia, bradycardia, and receiving concomitant Q\u2013Tc prolonging medications"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1181 (Primaquine Phosphate monograph)"
    },
    {
        "id": "fx-primidone",
        "name": "Primidone",
        "category": "antiepileptic",
        "doses": [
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
        "indications": ["Seizures \u2014 neonatal, titration and maintenance rows"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Monitor for suicidal behavior or ideation",
            "Monitor both primidone and phenobarbital levels"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1182 (Primidone monograph)"
    },
    {
        "id": "fx-probenecid",
        "name": "Probenecid",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Single loading dose, then maintenance below",
                "notes": "25 mg/kg Oral single loading dose (child 2–14 yr), then 40 mg/kg/day divided four times daily; max single dose 500 mg. Use adult dose if over 50 kg. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "mg/kg",
                "perKg": true,
                "value": 25,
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
        "indications": ["Penicillin-adjuvant therapy (rows in this entry)", "Hyperuricaemia with gout (monograph use)"],
        "contraindications": [
            "children <2 yr and patients with renal insufficiency"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1183 (Probenecid monograph)"
    },
    {
        "id": "fx-prochlorperazine",
        "name": "Prochlorperazine",
        "category": "gastrointestinal",
        "doses": [
                {
                    "route": "Oral",
                    "frequency": "Three to four times daily PRN",
                    "notes": "PO/PR 0.4 mg/kg/day divided TID-QID PRN, max 10 mg/dose, or weight-banded dosing (Harriet Lane 24e p.1183); HL states no child daily maximum for this per-kg row — the structured 40 mg/day ceiling is the HL adult maximum applied as a disclosed ceiling (weight-band rows below have lower maxima). Daily total. Avoid in young children per monograph.",
                    "unit": "mg/kg/day",
                    "perKg": true,
                    "value": 0.4,
                    "doseBasis": "per-day",
                    "label": "DAILY TOTAL — child 2 yr and over, oral/rectal antiemetic 9 kg and over, divided TID-QID (HL; max 10 mg/dose; 40 mg/day adult ceiling structured; NOT a single dose)", "maxDailyDose_num": 40, "maxDose": "40 mg/day", "minWeightKg": 9,
                    "minAgeMonths": 24,
                    "maxSingleDose_num": 10,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                },
                {
                    "route": "IM",
                    "frequency": "Twice to three times daily PRN (BID-TID PRN)",
                    "notes": "IM 0.1-0.15 mg/kg/dose BID-TID PRN, max 10 mg/single dose or 40 mg/day (Harriet Lane 24e p.1183).",
                    "unit": "mg/kg/dose",
                    "perKg": true,
                    "min": 0.1,
                    "max": 0.15,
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
        "indications": ["Nausea and vomiting (antiemetic rows)", "Psychoses (rows in this entry)", "Intractable migraine (IV row, limited data)"],
        "contraindications": [
            "PO immediately"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1183 (Prochlorperazine monograph)"
    },
    {
        "id": "fx-propylthiouracil",
        "name": "Propylthiouracil",
        "category": "endocrine",
        "doses": [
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
        "indications": ["Hyperthyroidism"],
        "contraindications": [],
        "formulations": [
            "Tabs: 50 mg"
        ],
        "monitoring": [
            "Monitor thyroid function"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1186 (Propylthiouracil monograph)"
    },
    {
        "id": "fx-pseudoephedrine",
        "name": "Pseudoephedrine",
        "category": "respiratory",
        "doses": [
            {"value": 60, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 4-6 hours (max 240 mg/day)", "doseBasis": "fixed", "label": "Age 12 yr and over/adult, immediate-release (HL; max 240 mg/day)", "notes": "HL 12 yr and over and adult: immediate-release 60 mg PO Q4-6 hr, max 240 mg/day; sustained-release 120 mg Q12 hr or 240 mg Q24 hr (p.1188).", "minAgeMonths": 144, "maxSingleDose_num": 60, "maxDailyDose_num": 240, "maxDose": "60 mg/dose"},
            {"value": 15, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 4-6 hours (max 60 mg/day)", "doseBasis": "fixed", "label": "Age 4-5 yr (HL; max 60 mg/day)", "notes": "HL age 4-5 yr: 15 mg PO Q4-6 hr, max 60 mg/day (p.1188). Combination cough/cold products are not recommended under 6 yr.", "minAgeMonths": 48, "maxAgeMonths": 72, "maxAgeExclusive": true, "maxSingleDose_num": 15, "maxDailyDose_num": 60, "maxDose": "15 mg/dose"},{"value": 30, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Every 4-6 hours (max 120 mg/day)", "doseBasis": "fixed", "label": "Age 6-12 yr (HL; max 120 mg/day)", "notes": "HL age 6-12 yr: 30 mg PO Q4-6 hr, max 120 mg/day (p.1188).", "minAgeMonths": 72, "maxAgeMonths": 156, "maxAgeExclusive": true, "maxSingleDose_num": 30, "maxDailyDose_num": 120, "maxDose": "30 mg/dose"},
            {
                "route": "Oral",
                "frequency": "Every 6 hours (max 60 mg/day)",
                "notes": "Child 2 yr to under 6 yr: 4 mg/kg/day divided Q6 hr (1 mg/kg/dose), maximum 60 mg/day (15 mg/dose at Q6 hr). HL maxima: under 6 yr 60 mg/day, 6-12 yr 120 mg/day; cough/cold combination products not recommended under 6 yr (Harriet Lane 24e p.1188).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 1,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 2 yr to under 6 yr (quarter of 4 mg/kg/day divided Q6 hr; HL max 60 mg/day)",
                "minAgeMonths": 24,
                "maxAgeMonths": 72,
                "maxAgeExclusive": true,
                "maxSingleDose_num": 15,
                "maxDailyDose_num": 60,
                "maxDose": "60 mg/day"
            },
            {
                "route": "Oral",
                "frequency": "Every 6 hours (max 120 mg/day)",
                "notes": "Child 6 yr to under 12 yr: 4 mg/kg/day divided Q6 hr (1 mg/kg/dose), maximum 120 mg/day (30 mg/dose at Q6 hr), or the fixed 30 mg/dose Q4-6 hr age-band row above (Harriet Lane 24e p.1188).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 1,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 6 yr to under 12 yr (quarter of 4 mg/kg/day divided Q6 hr; HL max 120 mg/day)",
                "minAgeMonths": 72,
                "maxAgeMonths": 144,
                "maxAgeExclusive": true,
                "maxSingleDose_num": 30,
                "maxDailyDose_num": 120,
                "maxDose": "120 mg/day"
            }
        ],
        "indications": ["Nasal congestion (oral decongestant)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1188 (Pseudoephedrine monograph)"
    },
    {
        "id": "fx-psyllium",
        "name": "Psyllium",
        "category": "gastrointestinal",
        "doses": [
                {
                    "route": "Oral",
                    "frequency": "Once daily to three times daily",
                    "notes": "1.25-2.5 g/dose PO once daily to three times daily at 1 to under 6 yr; maximum 7.5 g/day. Must be mixed with a full glass (240 mL) of liquid — never give to a neonate/infant who cannot take that volume. Confirm indication and organ function in the current formulary before prescribing.",
                    "unit": "g/dose",
                    "perKg": false,
                    "min": 1.25,
                    "max": 2.5,
                    "doseBasis": "fixed",
                    "label": "Constipation — 1 to under 6 yr (not for infants)",
                    "maxAgeMonths": 72,
                    "maxAgeExclusive": true,
                    "maxDailyDose_num": 7.5,
                    "minAgeMonths": 12
                },
                {
                    "route": "Oral",
                    "frequency": "Once daily to three times daily",
                    "notes": "2.5-3.75 g/dose PO once daily to three times daily at 6-11 yr; maximum 15 g/day. Mix with a full glass (240 mL) of liquid. Confirm indication and organ function in the current formulary before prescribing.",
                    "unit": "g/dose",
                    "perKg": false,
                    "min": 2.5,
                    "max": 3.75,
                    "doseBasis": "fixed",
                    "label": "Constipation — 6 to under 12 yr",
                    "maxAgeMonths": 144,
                    "maxAgeExclusive": true,
                    "maxDailyDose_num": 15,
                    "minAgeMonths": 72
                },
                {
                    "route": "Oral",
                    "frequency": "Once daily to three times daily",
                    "notes": "2.5-7.5 g/dose PO once daily to three times daily at 12 yr and over; maximum 30 g/day (6-11 yr: 2.5-3.75 g/dose, max 15 g/day). Mix with a full glass of liquid. Confirm indication and organ function in the current formulary before prescribing.",
                    "maxDose": "30 g/day",
                    "unit": "g/dose",
                    "perKg": false,
                    "min": 2.5,
                    "max": 7.5,
                    "maxDailyDose_num": 30,
                    "doseBasis": "fixed",
                    "label": "Constipation — 12 yr and over",
                    "minAgeMonths": 144
                }
            ],
        "indications": ["Constipation (bulk-forming laxative)"],
        "contraindications": [
            "Cases of fecal impaction or gastrointestinal obstruction"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1189 (Psyllium monograph)"
    },
    {
        "id": "fx-pyrantel-pamoate",
        "name": "Pyrantel Pamoate",
        "category": "antiparasitic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Single dose (repeat pinworm dose at 2 wk); hookworm once daily x 3 days",
                "notes": "11 mg/kg/dose PO (pyrantel base), max 1 g/dose for all indications; single dose for roundworm/pinworm (repeat pinworm dose at 2 wk), daily x 3 days for hookworm (Harriet Lane 24e p.1189).",
                "maxDose": "1000 mg/dose",
                "maxSingleDose_num": 1000,
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 11,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child helminth treatment (HL; schedule by organism) (age: at least 2 yr)",
                "minAgeMonths": 24
            }
        ],
        "indications": ["Intestinal helminth (worm) infections"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1189 (Pyrantel Pamoate monograph)"
    },
    {
        "id": "fx-pyrazinamide",
        "name": "Pyrazinamide",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Under 40 kg daily regimen 30-40 mg/kg/day PO once daily, max 2 g/day (Harriet Lane 24e p.1190).",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 30,
                "max": 40,
                "doseBasis": "per-day",
                "label": "PER DAY — child 12 mo and over and under 40 kg, TB daily regimen once daily (HL 'child'; max 2 g/day)",
                "maxWeightKg": 40,
                "maxWeightExclusive": true,
                "maxDailyDose_num": 2000,
                "minAgeMonths": 12
            }
        ],
        "indications": ["Tuberculosis (combination therapy)"],
        "contraindications": [
            "severe hepatic damage and acute gout"
        ],
        "formulations": [
            "Tabs: 500 mg",
            "Oral suspension: 100 mg/mL In combination with isoniazid and rifampin (Rifater):"
        ],
        "monitoring": [
            "Monitor liver function tests (baseline and periodic) and serum uric acid"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1190 (Pyrazinamide monograph)"
    },
    {
        "id": "fx-pyrethrins-with-piperonyl-butoxide",
        "name": "Pyrethrins with Piperonyl Butoxide",
        "category": "dermatologic",
        "doses": [
            {
                "route": "Topical",
                "notes": "application Topical. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "calculable": false, "label": "Non-calculable — see notes"
            }
        ],
        "indications": ["Head lice"],
        "contraindications": [
            "Ragweed hypersensitivity",
            "Drug is derived from the chrysanthemum flowers"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1190 (Pyrethrins with Piperonyl Butoxide monograph)"
    },
    {
        "id": "fx-pyridostigmine-bromide",
        "name": "Pyridostigmine Bromide",
        "category": "other",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 4 hours",
                "notes": "1 mg/kg/dose Oral, Every 4 hours. HL neonatal PO 1 mg/kg/dose Q4 hr, max 7 mg/kg/day (p.1191).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 1,
                "doseBasis": "per-dose",
                "label": "PER DOSE — neonate 1 mo and under, oral Q4 hr (HL; max 7 mg/kg/day)",
                "maxAgeMonths": 1,
                "maxDailyDosePerKg_num": 7
            },
            {
                "route": "IM/IV",
                "frequency": "Every 4-6 hours",
                "notes": "IM/IV 0.05-0.15 mg/kg/dose Q4-6 hr, max single IM/IV dose 10 mg (Harriet Lane 24e p.1191).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.05,
                "max": 0.15,
                "doseBasis": "per-dose",
                "minAgeMonths": 0,
                "label": "PER DOSE — neonate/child myasthenia IM/IV (HL maximum)",
                "maxSingleDose_num": 10
            },
            {
                "route": "Oral",
                "notes": "Daily total — NOT a single dose. 7 mg/kg/day Oral. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child PO 7 mg/kg/day in 5-6 divided doses (p.1191).",
                "unit": "mg/kg/day",
                "perKg": true,
                "value": 7,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 12 mo and over, oral in 5-6 divided doses (HL 'child'; NOT a single dose)",
                "minAgeMonths": 12,
                "frequency": "In 5-6 divided doses daily"
            }
        ],
        "indications": [
            "Myasthenia gravis"
        ],
        "contraindications": [
            "Mechanical intestinal or urinary obstruction"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1191 (Pyridostigmine Bromide monograph)"
    },
    {
        "id": "fx-pyrimethamine",
        "name": "Pyrimethamine",
        "category": "antiparasitic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Daily total — NOT a single dose. 25–50 mg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg/day",
                "perKg": false,
                "min": 25,
                "max": 50,
                "doseBasis": "non-calculable",
                "label": "Daily total — indication/age-banded with leucovorin (see notes)",
                "calculable": false
            }
        ],
        "indications": ["Congenital toxoplasmosis (with leucovorin)", "Toxoplasmosis (monograph use)"],
        "contraindications": [
            "megaloblastic anemia secondary to folate deficiency"
        ],
        "formulations": [
            "Tabs: 25 mg; scored tablet (see remarks for outpatient prescription process)"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1192 (Pyrimethamine monograph)"
    },
    {
        "id": "fx-quetiapine",
        "name": "Quetiapine",
        "category": "psychiatric",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "400-600 mg/day PO is the usual effective daily total at 10 yr and over after day-by-day titration from 25 mg twice daily \u2014 never a starting dose. Maximum 600 mg/day in this group. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg/day",
                "perKg": false,
                "min": 400,
                "max": 600,
                "doseBasis": "per-day",
                "label": "Bipolar mania IR \u2014 usual effective DAILY TOTAL divided twice daily, 10 yr and over, titrated (HL)",
                "minAgeMonths": 120,
                "maxDailyDose_num": 600
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "400-600 mg/day PO is the usual effective daily total at 10 yr and over after day-by-day XR titration from 50 mg once daily at bedtime (day 1), 100 mg day 2, then 100 mg/day increments to 400 mg once daily by day 5 \u2014 never a starting dose. Maximum 600 mg/day in this group. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg/day",
                "perKg": false,
                "min": 400,
                "max": 600,
                "doseBasis": "per-day",
                "label": "Bipolar mania XR \u2014 usual effective DAILY TOTAL once daily, 10 yr and over, titrated (HL)",
                "minAgeMonths": 120,
                "maxDailyDose_num": 600
            }
        ],
        "indications": ["Bipolar mania (rows in this entry)", "Schizophrenia / bipolar depression (monograph uses)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1193 (Quetiapine monograph)"
    },
    {
        "id": "fx-quinidine",
        "name": "Quinidine",
        "category": "antiparasitic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 6 hours",
                "notes": "Per dose from 15-60 mg/kg/day PO divided Q6 hr, max 2400 mg/day (Harriet Lane 24e p.1196). Specialist/cardiac monitoring.",
                "maxDose": "2400 mg/day",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 3.75,
                "max": 15,
                "maxDailyDose_num": 2400,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 12 mo and over, antiarrhythmic oral quinidine sulfate (HL; quarter of 15-60 mg/kg/day divided Q6 hr)",
                "minAgeMonths": 12
            },
            {
                "route": "IV",
                "notes": "HL malaria (child and adult, IV gluconate): loading 10 mg/kg/dose IV over 1-2 hr, max 600 mg, then maintenance infusion; omit/decrease load if quinine or mefloquine already given (p.1196). This is NOT the antiarrhythmic regimen (oral sulfate, row above). HL notes the IV form is no longer available in the US — contact the CDC Malaria Hotline for alternative therapy; continuous ECG/BP/glucose monitoring.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 10,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child/adult 1 mo and over, MALARIA IV quinidine gluconate loading dose (HL; antiarrhythmic use is the oral sulfate row)",
                "minAgeMonths": 1,
                "maxSingleDose_num": 600,
                "frequency": "Loading dose over 1-2 hours"
            }
        ,
{"value": 0.02, "unit": "mg/kg/min", "perKg": true, "route": "IV continuous infusion (gluconate)", "frequency": "Continuous IV infusion until oral therapy can be initiated", "doseBasis": "per-dose", "label": "INFUSION \u2014 child/adult 1 mo and over, MALARIA maintenance infusion after loading dose, same gate as loading row (HL; HL states no mg maximum \u2014 no structured cap)", "minAgeMonths": 1, "notes": "HL malaria maintenance (child and adult, IV gluconate): 0.02 mg/kg/min IV continuous infusion until oral therapy can be initiated; if more than 48 hr IV therapy required, reduce dose by 30-50% (p.1196-1197). Loading dose is the row above. IV form no longer available in the US \u2014 CDC Malaria Hotline; continuous ECG/BP/glucose monitoring. HL states no mg maximum for this infusion."}
],
        "indications": ["Malaria (IV gluconate rows)", "Cardiac arrhythmias (oral sulfate row)"],
        "contraindications": [],
        "formulations": [
            "As gluconate (62% quinidine): Slow-release tabs: 324 mg As sulfate (83% quinidine):",
            "Tabs: 200, 300 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1196 (Quinidine monograph)"
    },
    {
        "id": "fx-raltegravir",
        "name": "Raltegravir",
        "category": "antiviral",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Under 7 days: 1.5 mg/kg/dose PO once daily or weight-category doses, in combination therapy (Harriet Lane 24e p.1197).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 1.5,
                "doseBasis": "per-dose",
                "label": "PER DOSE — neonate under 7 days HIV combination therapy, once daily (HL)",
                "maxAgeMonths": 0.233, "maxAgeExclusive": true
            }
        ],
        "indications": ["HIV infection (combination antiretroviral therapy)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1197 (Raltegravir monograph)"
    },
    {
        "id": "fx-ribavirin",
        "name": "Ribavirin",
        "category": "antiviral",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "Under 47 kg: 15 mg/kg/day PO divided BID in combination therapy (Harriet Lane 24e p.1200). Specialist use.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 7.5,
                "doseBasis": "per-dose",
                "maxDailyDosePerKg_num": 15, "maxDose": "15 mg/kg/day", "label": "PER DOSE — child under 47 kg hepatitis C combination therapy (half of 15 mg/kg/day divided BID) (age: at least 3 yr)",
                "minAgeMonths": 36,
                "maxWeightKg": 47,
                "maxWeightExclusive": true
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Dose-reduction step: 12 mg/kg/dose PO once daily, may reduce to 8 mg/kg/dose, per haemoglobin thresholds (Harriet Lane 24e p.1200). Not a starting dose.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "value": 12,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child anaemia dose-reduction step, once daily (HL) (age: at least 3 yr)",
                "minAgeMonths": 36
            }
        ],
        "indications": ["Hepatitis C combination therapy (rows in this entry)", "RSV infection (inhaled form in monograph)"],
        "contraindications": [
            "PO once daily"
        ],
        "formulations": [
            "Oral: Generics; previously available as Rebetol Inhalation: Virazole and generics Antiviral agent X 3 Yes Yes No Oral caps: 200 mg"
        ],
        "monitoring": [
            "Weekly) Adult: 600 mg PO once daily (capsules or solution) or 200 mg PO QAM and 400 mg PO QPM (tablets) Hgb <12 g/dL after 4 weeks of reduced dose: Discontinue therapy permanently"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1200 (Ribavirin monograph)"
    },
    {
        "id": "fx-riboflavin",
        "name": "Riboflavin",
        "category": "vitamin",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Daily total — NOT a single dose. 2.5–10 mg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg/day",
                "perKg": false,
                "min": 2.5,
                "max": 10,
                "doseBasis": "non-calculable",
                "label": "Daily total — age/indication-banded (see notes)",
                "calculable": false
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "200-400 mg PO once daily at 8 yr and over for migraine prophylaxis (limited data). There is no IV riboflavin dose here. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "min": 200,
                "max": 400,
                "doseBasis": "fixed",
                "label": "Migraine prophylaxis \u2014 8 yr and over, oral not IV (HL)",
                "minAgeMonths": 96
            }
        ],
        "indications": [
            "Riboflavin deficiency"
        ],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1201 (Riboflavin monograph)"
    },
    {
        "id": "fx-rifabutin",
        "name": "Rifabutin",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "300 mg PO once daily only over 5 yr (younger children weight-based, max 300 mg/day). Interaction check essential. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 300,
                "doseBasis": "fixed",
                "label": "MAC primary prophylaxis (HIV) — over 5 yr (HL)",
                "minAgeMonths": 60,
                "minAgeExclusive": true
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Infant/child 5 mg/kg/day PO once daily, max 300 mg/day, in multidrug regimen (Harriet Lane 24e p.1202).",
                "maxDose": "300 mg/day",
                "unit": "mg/kg/day",
                "perKg": true,
                "value": 5,
                "maxDailyDose_num": 300,
                "doseBasis": "per-day",
                "label": "PER DAY — infant/child MAC secondary prophylaxis (HIV, with ethambutol + macrolide), once daily (HL)",
                "minAgeMonths": 1
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Child MAC treatment 10-20 mg/kg/day PO once daily, max 300 mg/day, multidrug regimen (Harriet Lane 24e p.1202).",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 10,
                "max": 20,
                "doseBasis": "per-day",
                "label": "PER DAY — child MAC treatment (10-20 mg/kg/day), once daily (HL) (age: at least 1 yr)",
                "minAgeMonths": 12,
                "maxDailyDose_num": 300
            }
        ],
        "indications": ["Mycobacterium avium complex (MAC) prophylaxis in HIV", "MAC treatment (combination therapy)"],
        "contraindications": [
            "patients being treated with cabotegravir/rilpivirine due to significant cytochrome P-450 (CYP) 3A enzyme induction (see below for additional drug interactions)"
        ],
        "formulations": [
            "Caps: 150 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1202 (Rifabutin monograph)"
    },
    {
        "id": "fx-rifaximin",
        "name": "Rifaximin",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Three times daily x 7-14 days",
                "notes": "HL small intestinal bacterial overgrowth (SIBO, limited data), child 3 to under 8 yr: 200 mg PO TID x 7-14 days (p.1204).",
                "unit": "mg",
                "perKg": false,
                "value": 200,
                "doseBasis": "fixed",
                "maxSingleDose_num": 200, "maxDailyDose_num": 600, "maxDose": "200 mg/dose", "label": "SIBO — age 3 yr to under 8 yr, 200 mg TID (HL limited data)",
                "minAgeMonths": 36,
                "maxAgeMonths": 96,
                "maxAgeExclusive": true
            },
            {
                "route": "Oral",
                "frequency": "Three times daily x 7-14 days",
                "notes": "HL SIBO (limited data), child 8 yr and over and adolescent: 200-550 mg PO TID x 7-14 days (p.1204).",
                "unit": "mg",
                "perKg": false,
                "min": 200,
                "max": 550,
                "doseBasis": "fixed",
                "maxSingleDose_num": 550, "maxDailyDose_num": 1650, "maxDose": "550 mg/dose", "label": "SIBO — age 8 yr and over, 200-550 mg TID (HL limited data)",
                "minAgeMonths": 96
            },
            {
                "route": "Oral",
                "frequency": "Three times daily",
                "notes": "Daily total — NOT a single dose. HL irritable bowel syndrome with diarrhoea, child 8 yr and over/adolescent (limited data): 10-30 mg/kg/day PO divided TID, max 1200 mg/day (p.1204). Daily-total form mirrors the formulary row (no third-of-daily per-dose rounding).",
                "maxDose": "1200 mg/day",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 10,
                "max": 30,
                "maxDailyDose_num": 1200,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 8 yr and over/adolescent, IBS with diarrhoea divided TID (HL, limited data; max 1200 mg/day; NOT a single dose)",
                "minAgeMonths": 96
            }
        ,
{"value": 100, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Four times daily for up to 5 days", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 3-11 yr, travellers diarrhoea, noninvasive E. coli (HL limited data)", "minAgeMonths": 36, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxSingleDose_num": 100, "maxDailyDose_num": 400, "maxDose": "100 mg/dose", "notes": "HL travellers diarrhoea (noninvasive Escherichia coli), child 3-11 yr (limited data): 100 mg PO QID for up to 5 days (p.1204). Avoid in diarrhoea with fever or blood in stool."},
{"value": 200, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Three times daily x 3 days", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 12 yr and over, travellers diarrhoea, noninvasive E. coli (HL)", "minAgeMonths": 144, "maxSingleDose_num": 200, "maxDailyDose_num": 600, "maxDose": "200 mg/dose", "notes": "HL travellers diarrhoea (noninvasive Escherichia coli), child 12 yr and over/adult: 200 mg PO TID x 3 days (p.1204). Avoid in diarrhoea with fever or blood in stool."},
{"min": 15, "max": 30, "unit": "mg/kg/day", "perKg": true, "route": "Oral", "frequency": "Divided three times daily x 20 days", "doseBasis": "per-day", "label": "DAILY TOTAL \u2014 child 12 mo to under 12 yr, recurrent C. difficile diarrhoea divided TID (HL under-12 figure, limited data; conservative 12 mo gate; max 1200 mg/day; NOT a single dose)", "minAgeMonths": 12, "maxAgeMonths": 144, "maxAgeExclusive": true, "maxDailyDose_num": 1200, "maxDose": "1200 mg/day", "notes": "HL recurrent/subsequent Clostridioides difficile diarrhoea (initiated after a 10-day course of oral vancomycin), child under 12 yr (limited data): 15-30 mg/kg/day PO divided TID x 20 days, max 1200 mg/day (p.1204-1205). Daily total, not a single dose."},
{"value": 400, "unit": "mg/dose", "perKg": false, "route": "Oral", "frequency": "Three times daily x 20 days", "doseBasis": "fixed", "label": "PER DOSE \u2014 age 12 yr and over, recurrent C. difficile diarrhoea (HL)", "minAgeMonths": 144, "maxSingleDose_num": 400, "maxDailyDose_num": 1200, "maxDose": "400 mg/dose", "notes": "HL recurrent/subsequent Clostridioides difficile diarrhoea (initiated after a 10-day course of oral vancomycin), child 12 yr and over/adult: 400 mg PO TID x 20 days (p.1205)."}
],
        "indications": [
            "Irritable bowel syndrome with diarrhea"
        ],
        "contraindications": [],
        "formulations": [
            "Tabs: 200, 550 mg; may contain edetate disodium"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1204 (Rifaximin monograph)"
    },
    {
        "id": "fx-rimantadine",
        "name": "Rimantadine",
        "category": "antiviral",
        "doses": [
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
        "indications": ["Influenza A treatment/prophylaxis"],
        "contraindications": [
            "amantadine hypersensitivity"
        ],
        "formulations": [
            "Tabs: 100 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1205 (Rimantadine monograph)"
    },
    {
        "id": "fx-risperidone",
        "name": "Risperidone",
        "category": "psychiatric",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Daily total — NOT a single dose. 0.5 mg/day Oral, Once daily. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg/day",
                "perKg": false,
                "value": 0.5,
                "doseBasis": "non-calculable",
                "label": "Daily starting dose — age/indication titration, specialist (see notes)",
                "calculable": false
            }
        ],
        "indications": ["Schizophrenia / bipolar mania", "Irritability in autism (monograph use, specialist titration)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1206 (Risperidone monograph)"
    },
    {
        "id": "fx-rivaroxaban",
        "name": "Rivaroxaban",
        "category": "hematologic",
        "doses": [
            {
                "unit": "mg",
                "perKg": false,
                "calculable": false,
                "route": "Oral",
                "label": "Weight-band table dosing \u2014 not calculable from a single row",
                "notes": "Rivaroxaban paediatric dosing is a strict weight-band table (from 2.6 kg upward), started after at least 5 days of parenteral anticoagulation for treatment indications. Use the current product-label weight table for the exact weight; do not use an unlabelled fixed dose.",
                "doseBasis": "non-calculable"
            }
        ],
        "indications": [
            "Fontan procedure"
        ],
        "contraindications": [
            "Active pathological bleeding",
            "Severe hypersensitivity to rivaroxaban",
            "Its excipients"
        ],
        "formulations": [
            "Tabs: Xarelto: 2.5, 10, 15, 20 mg Xarelto Starter Pack: 15 mg (42 tabs) and 20 mg (9 tabs); provides 30 days of therapy Generic: 2.5 mg"
        ],
        "monitoring": [
            "Monitor patient weight regularly (especially those <12 kg) and review dosage level regularly to maintain a therapeutic dose"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1208 (Rivaroxaban monograph)",
        "highAlert": true
    },
    {
        "id": "fx-rizatriptan-benzoate",
        "name": "Rizatriptan Benzoate",
        "category": "analgesic",
        "doses": [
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
        "indications": [
            "Dosage adjustment if receiving propranolol"
        ],
        "contraindications": [
            "Hemiplegic or basilar migraine, coronary artery vasospasm, uncontrolled hypertension, ischemic bowel or coronary artery disease, peripheral vascular disease, history of stroke or transient ischemic attack",
            "Current or recent use (within 2 weeks) of a monoamine oxidase inhibitor"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1210 (Rizatriptan Benzoate monograph)"
    },
    {
        "id": "fx-rufinamide",
        "name": "Rufinamide",
        "category": "antiepileptic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Twice daily (increase every other day)",
                "notes": "Daily total — NOT a single dose. 10 mg/kg/day Oral, Every other day. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL child 1 to under 17 yr start 10 mg/kg/day divided BID, increase by about 10 mg/kg/day every other day to maximum targeted 45 mg/kg/day, not to exceed 3200 mg/day (both structured here) (Harriet Lane 24e p.1211).",
                "unit": "mg/kg/day",
                "perKg": true,
                "value": 10,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — child 1 to under 17 yr, starting dose divided BID (HL; max target 45 mg/kg/day, 3200 mg/day; increase every other day)",
                "maxDailyDosePerKg_num": 45, "maxDailyDose_num": 3200, "maxDose": "3200 mg/day",
                "minAgeMonths": 12,
                "maxAgeMonths": 204,
                "maxAgeExclusive": true
            },
            {
                "route": "Oral",
                "frequency": "Every other day",
                "notes": "Daily total — NOT a single dose. 400–800 mg/day Oral, Every other day. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg/day",
                "perKg": false,
                "min": 400,
                "max": 800,
                "doseBasis": "non-calculable",
                "label": "Daily total — NOT a single dose — population band not encoded, see notes",
                "calculable": false
            }
        ],
        "indications": ["Lennox-Gastaut syndrome seizures (adjunctive)"],
        "contraindications": [
            "Familial short qt syndrome"
        ],
        "formulations": [
            "Tabs: 200, 400 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1211 (Rufinamide monograph)"
    },
    {
        "id": "fx-salmeterol",
        "name": "Salmeterol",
        "category": "respiratory",
        "doses": [
            {
                "route": "Inhaled",
                "frequency": "Every 12 hours",
                "notes": "HL persistent asthma 4 yr and over: 1 inhalation (50 mcg) Q12 hr, max 1 inhalation Q12 hr; for asthma control use with an inhaled corticosteroid, never as monotherapy or for acute symptoms (p.1212).",
                "unit": "mcg",
                "perKg": false,
                "value": 50,
                "doseBasis": "fixed",
                "label": "Inhaled — age 4 yr and over, persistent asthma with inhaled corticosteroid, never monotherapy/acute (HL)", "minAgeMonths": 48
            }
        ],
        "indications": ["Persistent asthma maintenance (with inhaled corticosteroid; never monotherapy)"],
        "contraindications": [
            "milk allergies",
            "contains milk proteins"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1212 (Salmeterol monograph)"
    },
    {
        "id": "fx-scopolamine-hydrobromide",
        "name": "Scopolamine Hydrobromide",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "Topical",
                "notes": "application Topical. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "calculable": false, "label": "Non-calculable — see notes"
            }
        ],
        "indications": ["Motion sickness / nausea", "Sialorrhoea (monograph use)"],
        "contraindications": [
            "closed-angle glaucoma and hypersensitivity to belladonna alkaloids"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1213 (Scopolamine Hydrobromide monograph)"
    },
    {
        "id": "fx-selenium-sulfide",
        "name": "Selenium Sulfide",
        "category": "dermatologic",
        "doses": [
            {
                "route": "Topical",
                "notes": "application Topical. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "calculable": false, "label": "Non-calculable — see notes"
            }
        ],
        "indications": ["Seborrhoeic dermatitis / dandruff (shampoo)", "Tinea versicolor (monograph use)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1214 (Selenium Sulfide monograph)"
    },
    {
        "id": "fx-senna-sennosides",
        "name": "Senna/sennosides",
        "category": "gastrointestinal",
        "doses": [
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
        "indications": [
            "Dosing based on mg senna",
            "BID Dosing based on mg sennosides"
        ],
        "contraindications": [
            "Dosing based on mg senna"
        ],
        "formulations": [
            "Based on mg of senna (all products are OTC): Oral syrup: 176 mg/5 mL, 218 mg/5 mL (60 mL, 240 mL); may contain parabens and propylene glycol",
            "Syrup: 436–654 mg PO QHS to max. dose: 654 mg (15 mL) BID",
            "Tabs: 374 mg PO QHS to max. dose: 748 mg BID Dosing based on mg sennosides: Child ≤ 12 yr:",
            "Syrup: 17.6–26.4 mg (10–15 mL) PO"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1215 (Senna/sennosides monograph)"
    },
    {
        "id": "fx-silver-sulfadiazine",
        "name": "Silver Sulfadiazine",
        "category": "dermatologic",
        "doses": [
            {
                "unit": "application",
                "perKg": false,
                "calculable": false,
                "doseBasis": "non-calculable",
                "route": "Topical",
                "label": "Topical application — burn wound (not an oral dose)",
                "notes": "Silver sulfadiazine 1% cream is topical only: apply to the cleaned burn wound per protocol, usually once to twice daily. Not an oral dose. Confirm indication, age/weight band and organ function in the current formulary before prescribing."
            }
        ],
        "indications": [
            "Burns"
        ],
        "contraindications": [
            "premature infants and infants up to 2 mo of age due to concerns of kernicterus",
            "also contraindicated in pregnancy (approaching term)"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1218 (Silver Sulfadiazine monograph)"
    },
    {
        "id": "fx-simethicone",
        "name": "Simethicone",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "Oral",
                "frequency": "After meals and at bedtime as needed (QPC and QHS PRN)",
                "notes": "HL simethicone 2-12 yr: 40 mg PO QPC and QHS PRN, max 480 mg/day; over 12 yr 40-125 mg, max 500 mg/day (next row) (Harriet Lane 24e p.1218).",
                "unit": "mg",
                "perKg": false,
                "value": 40,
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
                "route": "Oral",
                "frequency": "After meals and at bedtime as needed (QPC and QHS PRN)",
                "notes": "HL simethicone infant/child under 2 yr: 20 mg PO QPC and QHS PRN, max 240 mg/day (Harriet Lane 24e p.1218).",
                "unit": "mg",
                "perKg": false,
                "value": 20,
                "doseBasis": "fixed",
                "label": "Infant/child 1 mo to under 2 yr, QPC and QHS PRN (HL; max 240 mg/day)", "maxDailyDose_num": 240, "maxDose": "240 mg/day",
                "minAgeMonths": 1,
                "maxAgeMonths": 24,
                "maxAgeExclusive": true
            }
        ],
        "indications": ["Flatulence / gas discomfort"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1218 (Simethicone monograph)"
    },
    {
        "id": "fx-sirolimus",
        "name": "Sirolimus",
        "category": "immunosuppressant",
        "doses": [
            {
                "value": 5,
                "unit": "mg/m\u00b2/dose",
                "perKg": false,
                "calculable": false,
                "route": "Oral",
                "frequency": "Once (loading)",
                "label": "Child/adolescent systemic sirolimus loading — BSA-based (HL)",
                "notes": "Systemic sirolimus loading is 5 mg/m\u00b2 PO once, then 3 mg/m\u00b2/day divided every 12 hours, adjusted by trough levels. Calculate from BSA; not weight-based and not a fixed 5 mg dose.",
                "doseBasis": "bsa"
            },
            {
                "unit": "application",
                "perKg": false,
                "calculable": false,
                "route": "Topical",
                "frequency": "Twice daily",
                "label": "Sirolimus gel (Hyftor) — topical only, age 6 yr and over (HL)",
                "notes": "Topical gel is applied to affected skin twice daily with age-based maximum amounts. Never oral.",
                "doseBasis": "non-calculable"
            }
        ],
        "indications": ["Transplant rejection prophylaxis (immunosuppression)", "Tuberous-sclerosis facial angiofibroma (topical gel row)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 0.5, 1, 2 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1219 (Sirolimus monograph)",
        "highAlert": true
    },
    {
        "id": "fx-sodium-chloride-inhaled-preparations",
        "name": "Sodium Chloride\u2014inhaled Preparations",
        "category": "respiratory",
        "doses": [
            {
                "route": "Nebulized",
                "notes": "application Topical. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "label": "Nebulized saline \u2014 per protocol",
                "calculable": false
            }
        ],
        "indications": ["Airway clearance — nebulized saline (protocol-based)", "Nasal congestion (nasal saline forms)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1221 (Sodium Chloride\u2014inhaled Preparations monograph)"
    },
    {
        "id": "fx-sodium-phosphate",
        "name": "Sodium Phosphate",
        "category": "gastrointestinal",
        "doses": [
            {
                "unit": "mL",
                "perKg": false,
                "calculable": false,
                "route": "Rectal (enema)",
                "frequency": "Once",
                "label": "Phosphate enema \u2014 age-banded volume",
                "notes": "Age-banded enema volume only: 2\u20134 yr 33 mL once; 5\u201311 yr 66 mL once; \u226512 yr 133 mL once. Avoid in severe renal failure, bowel obstruction/megacolon and heart failure; electrolyte disturbance risk if retained or repeated.",
                "doseBasis": "non-calculable"
            }
        ],
        "indications": ["Constipation (phosphate enema)", "Bowel preparation (monograph use)"],
        "contraindications": [
            "Patients with severe renal failure, megacolon, bowel obstruction",
            "Congestive heart failure (chf)"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1223 (Sodium Phosphate monograph)"
    },
    {
        "id": "fx-sodium-polystyrene-sulfonate",
        "name": "Sodium Polystyrene Sulfonate",
        "category": "fluid",
        "doses": [
{"route": "Oral", "frequency": "Every 6 hours", "unit": "g/kg/dose", "perKg": true, "value": 1, "doseBasis": "per-dose", "label": "PER DOSE — infant/child 1 mo and over, hyperkalaemia oral resin (HL infant and child; oral use contraindicated in neonates)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 15, "maxDose": "15 g/dose", "adultMaxDose_num": 15, "notes": "HL infant/child PO: 1 g/kg/dose (max 15 g/dose) Q6 hr (Harriet Lane 24e p.1223). Oral route is more effective than rectal; oral use contraindicated in neonates."},
{"route": "Rectal", "frequency": "Every 2-6 hours", "unit": "g/kg/dose", "perKg": true, "value": 1, "doseBasis": "per-dose", "label": "PER DOSE — infant/child 1 mo and over, hyperkalaemia rectal resin (HL infant and child; cap 50 g/dose is top of HL 30-50 g/dose range; neonatal use generally not recommended)", "minAgeMonths": 1, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 50, "maxDose": "50 g/dose", "notes": "HL infant/child PR: 1 g/kg/dose Q2-6 hr, max 30-50 g/dose (Harriet Lane 24e p.1223). Retain enema 30-60 min. Neonatal use generally not recommended."}
],
        "indications": ["Hyperkalaemia (potassium-removing resin)"],
        "contraindications": [
            "obstructive bowel disease, in neonates with reduced gut motility, and for oral administration in neonates"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1223 (Sodium Polystyrene Sulfonate monograph)",
        "highAlert": true
    },
    {
        "id": "fx-streptomycin-sulfate",
        "name": "Streptomycin Sulfate",
        "category": "antibiotic",
        "doses": [
            { "min": 20, "max": 40, "unit": "mg/kg/day", "perKg": true, "route": "IM/IV", "frequency": "Once daily", "doseBasis": "per-day", "label": "MDR-TB daily therapy — infant/child/adolescent 1 mo to under 15 yr (HL under 15 yr or 40 kg and under; daily total)", "notes": "HL MDR-TB daily therapy under 15 yr or 40 kg and under: 20-40 mg/kg/24 hr IM/IV once daily, max 1 g/24 hr, in a multidrug regimen (p.1225). Twice-weekly DOT regimen differs (25-30 mg/kg/dose). Ototoxicity/nephrotoxicity monitoring. Daily total = the once-daily dose.", "minAgeMonths": 1, "maxAgeMonths": 180, "maxAgeExclusive": true, "maxDailyDose_num": 1000, "maxDose": "1000 mg/day" },
            { "min": 15, "max": 20, "unit": "mg/kg/day", "perKg": true, "route": "IM/IV", "frequency": "Once daily", "doseBasis": "per-day", "label": "MDR-TB daily therapy — adolescent 15 yr and over (HL 15 yr and over or over 40 kg; daily total)", "notes": "HL MDR-TB daily therapy 15 yr and over or over 40 kg: 15-20 mg/kg/24 hr IM/IV once daily, max 1 g/24 hr, in a multidrug regimen (p.1225). A younger child over 40 kg also uses this band — specialist decision, not age-encoded here. Twice-weekly DOT regimen is 15 mg/kg/dose. Ototoxicity/nephrotoxicity monitoring.", "minAgeMonths": 180, "maxAgeMonths": 216, "maxAgeExclusive": false, "maxDailyDose_num": 1000, "maxDose": "1000 mg/day" }
        ],
        "indications": ["Multidrug-resistant tuberculosis (combination therapy)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Monitor levels"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1225 (Streptomycin Sulfate monograph)"
    },
    {
        "id": "fx-succimer",
        "name": "Succimer",
        "category": "antidote",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 8 hours",
                "notes": "100 mg Oral, Every 8 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 100,
                "doseBasis": "non-calculable",
                "label": "Lead chelation — weight-based (10 mg/kg/dose); 100 mg is a capsule strength, not the dose", "calculable": false
            }
        ],
        "indications": ["Lead poisoning chelation"],
        "contraindications": [],
        "formulations": [
            "Injection: Anectine, Quelicin, and g"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1226 (Succimer monograph)"
    },
    {
        "id": "fx-sucralfate",
        "name": "Sucralfate",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 6 hours",
                "notes": "Per dose from 40-80 mg/kg/day divided Q6 hr, max 1000 mg/dose, limited data (Harriet Lane 24e p.1228).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 10,
                "max": 20,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child ulcer treatment (quarter of 40-80 mg/kg/day divided Q6 hr) (age: at least 1 yr)",
                "minAgeMonths": 12,
                "maxSingleDose_num": 1000
            }
        ],
        "indications": ["Peptic ulcer treatment / mucosal protection"],
        "contraindications": [],
        "formulations": [
            "Tabs: 1 g"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1228 (Sucralfate monograph)"
    },
    {
        "id": "fx-sulfacetamide-sodium-ophthalmic",
        "name": "Sulfacetamide Sodium Ophthalmic",
        "category": "ophthalmic",
        "doses": [
            {
                "route": "Ophthalmic",
                "notes": "application Topical. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "label": "Eye drops/ointment \u2014 per product directions",
                "calculable": false
            }
        ],
        "indications": ["Bacterial conjunctivitis (ophthalmic)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1229 (Sulfacetamide Sodium Ophthalmic monograph)"
    },
    {
        "id": "fx-sulfadiazine",
        "name": "Sulfadiazine",
        "category": "antibiotic",
        "doses": [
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
        "indications": ["Congenital toxoplasmosis (combination course)", "Bacterial infections (susceptible organisms)"],
        "contraindications": [
            "porphyria and hypersensitivity to sulfonamides"
        ],
        "formulations": [
            "Tabs: 500 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1230 (Sulfadiazine monograph)"
    },
    {
        "id": "fx-sulfamethoxazole-and-trimethoprim",
        "name": "Sulfamethoxazole and Trimethoprim",
        "category": "antibiotic",
        "doses": [
{"route": "Oral/IV", "frequency": "Twice daily", "unit": "mg/kg/day", "perKg": true, "min": 8, "max": 12, "doseBasis": "per-day", "label": "DAILY TOTAL — child 2 mo and over, minor/moderate infection divided BID (TMP component; HL; max 160 mg/dose; NOT a single dose)", "minAgeMonths": 2, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 160, "notes": "HL child minor/moderate infections: 8-12 mg/kg/24 hr (TMP component) PO/IV divided BID, max 160 mg/dose (Harriet Lane 24e p.1230). Not recommended under 2 mo except PCP prophylaxis. Daily total, not a single dose."},
{"route": "Oral/IV", "frequency": "Every 6-8 hours", "unit": "mg/kg/day", "perKg": true, "value": 20, "doseBasis": "per-day", "label": "DAILY TOTAL — child/adolescent 2 mo and over, severe infection divided Q6-8 hr (TMP component; HL; NOT a single dose) — HL states no mg maximum — no structured cap", "minAgeMonths": 2, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL severe infections, child and adult: 20 mg/kg/24 hr (TMP component) PO/IV divided Q6-8 hr (Harriet Lane 24e p.1230). Daily total, not a single dose."},
{"route": "Oral/IV", "frequency": "Every 6-8 hours x 21 days", "unit": "mg/kg/day", "perKg": true, "min": 15, "max": 20, "doseBasis": "per-day", "label": "DAILY TOTAL — PCP treatment, 2 mo and over, divided Q6-8 hr (TMP component; HL; NOT a single dose) — HL states no mg maximum — no structured cap", "minAgeMonths": 2, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL PCP treatment 2 mo and over: 15-20 mg/kg/24 hr (TMP component) PO/IV divided Q6-8 hr x 21 days (Harriet Lane 24e p.1230). Daily total, not a single dose."},
{"route": "Oral", "frequency": "Once daily", "unit": "mg/kg/day", "perKg": true, "min": 2, "max": 4, "doseBasis": "per-day", "label": "DAILY TOTAL — child 2 mo and over, UTI prophylaxis once daily (TMP component; HL; NOT a single dose) — HL states no mg maximum — no structured cap", "minAgeMonths": 2, "maxAgeMonths": 216, "maxAgeExclusive": true, "notes": "HL child UTI prophylaxis: 2-4 mg/kg/24 hr (TMP component) PO once daily (Harriet Lane 24e p.1230). PCP prophylaxis is a BSA regimen (150 mg/m2/24 hr divided BID 3 consecutive days/week, 320 mg daily ceiling) - not this row."}
],
        "indications": ["Minor/moderate bacterial infections", "Severe bacterial infections", "Pneumocystis pneumonia treatment", "Urinary-tract infection prophylaxis"],
        "contraindications": [
            "patients with sulfonamide or trimethoprim hypersensitivity, in those with megaloblastic anemia due to folate deficiency, and in those who are taking dofetilide"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1230 (Sulfamethoxazole and Trimethoprim monograph)"
    },
    {
        "id": "fx-sulfasalazine",
        "name": "Sulfasalazine",
        "category": "gastrointestinal",
        "doses": [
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
        "indications": [
            "Inflammatory bowel disease",
            "Juvenile idiopathic arthritis"
        ],
        "contraindications": [
            "sulfa or salicylate hypersensitivity, porphyria, and gastrointestinal (GI) or genitourinary (GU) obstruction"
        ],
        "formulations": [
            "Tabs (Azulfidine and generics): 500 mg Delayed-release tabs (Azulfidine EN-tabs and generics): 500 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1232 (Sulfasalazine monograph)"
    },
    {
        "id": "fx-sumatriptan-succinate",
        "name": "Sumatriptan Succinate",
        "category": "analgesic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 2 hours",
                "notes": "25–100 mg Oral, Every 2 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "min": 25,
                "max": 100,
                "doseBasis": "non-calculable",
                "label": "Oral — paediatric dosing weight/age-specific, specialist (see notes)", "calculable": false
            },
            {
                "route": "Subcutaneous",
                "frequency": "Daily",
                "notes": "6 mg Subcutaneous, Daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 6,
                "doseBasis": "non-calculable",
                "label": "Subcutaneous — adult dose; paediatric use specialist/off-label (see notes)", "calculable": false
            },
            { "value": 85, "unit": "mg", "perKg": false, "route": "Oral", "frequency": "Single tablet x1 after headache onset; max 1 tablet per 24 hr (age 12-17 yr)", "doseBasis": "fixed", "label": "Sumatriptan/naproxen tablet (85 mg/500 mg) — age 12-17 yr, single dose (HL)", "notes": "HL Treximet child 12-17 yr: 1 tablet (85 mg sumatriptan + 500 mg naproxen sodium) PO x1 after headache onset, max 1 tab/24 hr (p.1233). Adult repeat rule (second dose after 2 hr, max 2 tabs/24 hr) does NOT apply at 12-17 yr. Safety of treating more than 2 headaches in 30 days not established.", "minAgeMonths": 144, "maxAgeMonths": 216, "maxAgeExclusive": true, "maxSingleDose_num": 85, "maxDailyDose_num": 85 }
        ],
        "indications": [
            "Treximet and generics"
        ],
        "contraindications": [],
        "formulations": [
            "Injection, for subcutaneous use: Zembrace SymTouch : 3 mg/0.5 mL (0.5 mL) Imitrex STAT dose, and generics: 4 mg/0.5 mL (0.5 mL), 6 mg/0.5 mL (0.5 mL)",
            "Tabs: 25, 50, 100 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1233 (Sumatriptan Succinate monograph)"
    },
    {
        "id": "fx-tacrolimus",
        "name": "Tacrolimus",
        "category": "immunosuppressant",
        "doses": [
            {
                "route": "IV",
                "notes": "Daily total — NOT a single dose. 0.03–0.05 mg/kg/day IV. This is a DAILY TOTAL, not a single dose — divide by the stated frequency. HL initial IV 0.03-0.05 mg/kg/day by continuous infusion, titrate to levels (p.1236).",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 0.03,
                "max": 0.05,
                "doseBasis": "per-day",
                "label": "DAILY TOTAL — infant/child/adolescent 1 mo and over, IV continuous infusion initial, LIVER transplantation (HL; renal 0.06 and cardiac 0.01-0.03 mg/kg/day differ; specialist, levels)",
                "minAgeMonths": 1,
                "frequency": "Continuous IV infusion over 24 hr"
            },
            {
                "route": "Oral",
                "frequency": "Every 12 hours",
                "notes": "Harriet Lane tacrolimus (p.1236): oral 0.1-0.3 mg/kg/day divided Q12 hr depending on organ/indication (per dose half that). A 0.075-0.1 mg/kg/dose row is not a general HL dose; not calculable.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.075,
                "max": 0.1,
                "doseBasis": "non-calculable",
                "label": "UNVERIFIED basis — HL oral doses are mg/kg/DAY divided Q12 hr; this per-dose row doubles some regimens",
                "calculable": false
            },
            {
                "route": "Oral",
                "frequency": "Every 12 hours",
                "notes": "Harriet Lane tacrolimus (p.1236): liver transplantation PO 0.1-0.15 mg/kg/day divided Q12 hr (per dose 0.05-0.075). This per-dose row doubles it; not calculable.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.1,
                "max": 0.15,
                "doseBasis": "non-calculable",
                "label": "UNVERIFIED basis — HL liver-transplant dose is 0.1-0.15 mg/kg/DAY divided Q12 hr, not per dose",
                "calculable": false
            }
        ],
        "indications": ["Transplant rejection prophylaxis (immunosuppression)", "Atopic dermatitis (topical form in monograph)"],
        "contraindications": [
            "Patients allergic to polyoxyl 60 hydrogenated castor oil (cremophor)"
        ],
        "formulations": [],
        "monitoring": [
            "Monitor trough levels (just prior to a dose at steady state)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1236 (Tacrolimus monograph)",
        "highAlert": true
    },
    {
        "id": "fx-tazarotene",
        "name": "Tazarotene",
        "category": "dermatologic",
        "doses": [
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
        "indications": ["Acne vulgaris (topical)", "Psoriasis (topical)"],
        "contraindications": [
            "pregnancy"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1239 (Tazarotene monograph)"
    },
    {
        "id": "fx-terbinafine",
        "name": "Terbinafine",
        "category": "antifungal",
        "doses": [
                {
                    "route": "Oral",
                    "frequency": "Once daily x 4-6 weeks (Trichophyton) or 8-12 weeks (Microsporum) for tinea capitis",
                    "notes": "HL tinea capitis child: 4-6 mg/kg/dose PO once daily (max 250 mg) or weight bands 10-20 kg 62.5 mg, 21-40 kg 125 mg, over 40 kg 250 mg; duration 4-6 weeks for Trichophyton tonsurans, 8-12 weeks for Microsporum canis. Onychomycosis duration differs (fingernail 6 weeks, toenail 12 weeks) (Harriet Lane 24e p.1239).",
                    "unit": "mg/kg/dose",
                    "perKg": true,
                    "min": 4,
                    "max": 6,
                    "doseBasis": "per-dose",
                    "label": "PER DOSE — child tinea capitis, once daily (HL) (age: at least 2 yr)",
                    "minAgeMonths": 24,
                    "maxSingleDose_num": 250,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                },
                {
                    "route": "Oral",
                    "frequency": "Once daily x 4-6 weeks (Trichophyton) or 8-12 weeks (Microsporum) for tinea capitis",
                    "notes": "HL tinea capitis child: 4-6 mg/kg/dose PO once daily (max 250 mg) or weight bands 10-20 kg 62.5 mg, 21-40 kg 125 mg, over 40 kg 250 mg; duration 4-6 weeks for Trichophyton tonsurans, 8-12 weeks for Microsporum canis. Onychomycosis duration differs (fingernail 6 weeks, toenail 12 weeks) (Harriet Lane 24e p.1239).",
                    "unit": "mg",
                    "perKg": false,
                    "value": 62.5,
                    "doseBasis": "fixed",
                    "label": "Child 2 yr and over tinea capitis weight band 10-20 kg (21-40 kg: 125 mg; over 40 kg: 250 mg)","maxSingleDose_num":62.5,"maxDailyDose_num":62.5,"maxDose":"62.5 mg/dose",
                    "minAgeMonths": 24,
                    "minWeightKg": 10,
                    "maxWeightKg": 20,
                    "maxAgeMonths": 216,
                    "maxAgeExclusive": true
                }
            ],
        "indications": ["Tinea capitis (rows in this entry)", "Onychomycosis (monograph use)"],
        "contraindications": [
            "Chronic or acute liver disease"
        ],
        "formulations": [
            "Tabs: 250 mg"
        ],
        "monitoring": [
            "Monitor aspartate aminotransferase/alanine aminotransferase (AST/ALT) at baseline and repeat with complete blood count (CBC) if therapy is >6 wk"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1239 (Terbinafine monograph)"
    },
    {
        "id": "fx-tetracycline-hcl",
        "name": "Tetracycline HCL",
        "category": "antibiotic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Every 6 hours",
                "notes": "Age 8 yr and over: 25-50 mg/kg/day divided Q6 hr, max 2 g/day (Harriet Lane 24e p.1241). Avoid under 8 yr.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 6.25,
                "max": 12.5,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 8 yr and over (quarter of 25-50 mg/kg/day divided Q6 hr)",
                "minAgeMonths": 96,
                "maxDailyDose_num": 2000
            }
        ],
        "indications": ["Bacterial infections (susceptible organisms; age restrictions in notes)"],
        "contraindications": [
            "PO BID"
        ],
        "formulations": [
            "Caps: 250, 500 mg",
            "Oral suspension: 25 mg/mL Do not use in children <8 yr. Child \u2265 8 yr: 25\u201350 mg/kg/24 hr PO \u00f7 Q6 hr; max. dose: 2 g/24 hr Acne: 500 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1241 (Tetracycline HCL monograph)"
    },
    {
        "id": "fx-tezacaftor-and-ivacaftor",
        "name": "Tezacaftor and Ivacaftor",
        "category": "respiratory",
        "doses": [
            {
                "route": "Oral",
                "notes": "50 mg Oral. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 50,
                "doseBasis": "non-calculable",
                "label": "CFTR modulator component — age/weight-banded combination, see monograph", "calculable": false
            },
            {
                "route": "Oral",
                "notes": "100 mg Oral. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 100,
                "doseBasis": "non-calculable",
                "label": "CFTR modulator component — age/weight-banded combination, see monograph", "calculable": false
            }
        ],
        "indications": ["Cystic fibrosis (CFTR modulator combination)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Baseline aspartate aminotransferase/ alanine aminotransferase (AST/ALT) and baseline ocular exam"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1242 (Tezacaftor and Ivacaftor monograph)"
    },
    {
        "id": "fx-theophylline",
        "name": "Theophylline",
        "category": "respiratory",
        "doses": [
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
        "indications": ["Bronchospasm / asthma (methylxanthine maintenance)", "Apnoea of prematurity (monograph use)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1244 (Theophylline monograph)"
    },
    {
        "id": "fx-thioridazine",
        "name": "Thioridazine",
        "category": "psychiatric",
        "doses": [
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
        "indications": [
            "Refractory schizophrenia"
        ],
        "contraindications": [
            "severe central nervous system depression, brain damage, narrow-angle glaucoma, blood dyscrasias, and severe liver or cardiovascular disease"
        ],
        "formulations": [],
        "monitoring": [
            "ECG and avoid drugs that can widen Q–Tc interval"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1246 (Thioridazine monograph)"
    },
    {
        "id": "fx-tiagabine",
        "name": "Tiagabine",
        "category": "antiepileptic",
        "doses": [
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
        "indications": ["Focal (partial) seizures (adjunctive)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 2, 4, 12, 16 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1246 (Tiagabine monograph)"
    },
    {
        "id": "fx-tiotropium",
        "name": "Tiotropium",
        "category": "respiratory",
        "doses": [
            {
                "route": "Inhaled",
                "frequency": "Once daily",
                "notes": "Daily total \u2014 NOT a single dose. 2.5 mcg/day Inhaled, Once daily. This is a DAILY TOTAL, not a single dose \u2014 divide by the stated frequency. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "mcg/day",
                "perKg": false,
                "value": 2.5,
                "doseBasis": "per-day",
                "label": "Inhaled — age 6 yr and over (daily total)",
                "minAgeMonths": 72
            }
        ],
        "indications": ["Asthma maintenance (long-acting anticholinergic inhaler)"],
        "contraindications": [
            "Patients with ipratropium hypersensitivity reactions (e"
        ],
        "formulations": [],
        "monitoring": [
            "For anticholinergic side effects in patients with moderate/severe renal impairment (estimated glomerular filtration rate [eGFR] <60 mL/min)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1247 (Tiotropium monograph)"
    },
    {
        "id": "fx-tolnaftate",
        "name": "Tolnaftate",
        "category": "antifungal",
        "doses": [
            {
                "route": "Topical",
                "notes": "application Topical. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "calculable": false, "label": "Non-calculable — see notes"
            }
        ],
        "indications": ["Topical fungal skin infections (tinea)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1250 (Tolnaftate monograph)"
    },
    {
        "id": "fx-trazodone",
        "name": "Trazodone",
        "category": "psychiatric",
        "doses": [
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
        "indications": ["Insomnia (rows in this entry, limited data)", "Depression (monograph use)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 50, 100, 150, 300 mg Oral solution (Raldesy): 10 mg/mL (150, 300 mL); contains ethylenediaminetetra-acetic acid (EDTA) and sodium benzoate"
        ],
        "monitoring": [
            "Monitor for clinical worsening of depression and suicidal ideation/behavior following the initiation of therapy or after dose changes"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1253 (Trazodone monograph)"
    },
    {
        "id": "fx-treprostinil",
        "name": "Treprostinil",
        "category": "cardiovascular",
        "doses": [
            {
                "route": "Inhaled",
                "frequency": "Every 6 hours",
                "notes": "6–54 mcg Inhaled, Every 6 hours. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mcg",
                "perKg": false,
                "min": 6,
                "max": 54,
                "doseBasis": "non-calculable",
                "label": "Inhaled prostacyclin — specialist PAH protocol (adult labelling)", "calculable": false
            }
        ],
        "indications": ["Pulmonary arterial hypertension (prostacyclin, specialist protocol)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1253 (Treprostinil monograph)",
        "highAlert": true
    },
    {
        "id": "fx-tretinoin-topical-preparations",
        "name": "Tretinoin\u2014topical Preparations",
        "category": "dermatologic",
        "doses": [
            {
                "route": "Topical",
                "notes": "application Topical. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "calculable": false, "label": "Non-calculable — see notes"
            }
        ],
        "indications": [
            "Topical for acne",
            "In combination with clindamycin",
            "In combination with benzoyl peroxide"
        ],
        "contraindications": [
            "sunburns"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1254 (Tretinoin\u2014topical Preparations monograph)"
    },
    {
        "id": "fx-trimethobenzamide-hcl",
        "name": "Trimethobenzamide HCL",
        "category": "gastrointestinal",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Three times daily",
                "notes": "Child 15-20 mg/kg/day PO divided TID-QID PRN, limited data, avoid in infants; weight-banded doses also listed (Harriet Lane 24e p.1256).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 5,
                "max": 6.666,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child 12 mo and over antiemetic (third of 15-20 mg/kg/day divided TID; HL child, avoid under 12 mo)",
                "minAgeMonths": 12
            }
        ],
        "indications": ["Nausea and vomiting (antiemetic)"],
        "contraindications": [
            "TID\u2013QID PRN"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1256 (Trimethobenzamide HCL monograph)"
    },
    {
        "id": "fx-triamterene",
        "name": "Triamterene",
        "category": "diuretic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "Child 1-2 mg/kg/day divided BID, may increase to max 3-4 mg/kg/day (Harriet Lane 24e p.1258).",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.5,
                "max": 1,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child (half of 1-2 mg/kg/day divided BID, limited data) (age: at least 1 yr)",
                "minAgeMonths": 12
            }
        ],
        "indications": [
            "Hypertension"
        ],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Monitor serum electrolytes"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1258 (Triamterene monograph)"
    },
    {
        "id": "fx-trifluridine",
        "name": "Trifluridine",
        "category": "antiviral",
        "doses": [
            {
                "route": "Ophthalmic",
                "notes": "application Ophthalmic. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "application",
                "perKg": false,
                "doseBasis": "non-calculable",
                "calculable": false, "label": "Non-calculable — see notes"
            }
        ],
        "indications": ["Herpes keratoconjunctivitis (ophthalmic)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1258 (Trifluridine monograph)"
    },
    {
        "id": "fx-ursodiol",
        "name": "Ursodiol",
        "category": "gastrointestinal",
        "doses": [
            {"route": "Oral", "frequency": "Twice daily (BID division)", "notes": "Per dose is HALF of the HL biliary atresia daily total 10-20 mg/kg/day divided BID-TID (neonate, infant and child, limited data; Harriet Lane 24e p.1259). Use this row only for the BID division; for TID use the third-of-total row below — a TID dose is one third, not one half, of the daily total.", "unit": "mg/kg/dose", "perKg": true, "min": 5, "max": 10, "doseBasis": "per-dose", "label": "PER DOSE — neonate/infant/child, biliary atresia BID division (half of 10-20 mg/kg/day)"},
{"route": "Oral", "frequency": "Three times daily (TID division)", "notes": "Per dose is ONE THIRD of the HL biliary atresia daily total 10-20 mg/kg/day divided BID-TID (neonate, infant and child, limited data; Harriet Lane 24e p.1259). Use this row only for the TID division; for BID use the half-of-total row above.", "unit": "mg/kg/dose", "perKg": true, "min": 3.333, "max": 6.666, "doseBasis": "per-dose", "label": "PER DOSE — neonate/infant/child, biliary atresia TID division (third of 10-20 mg/kg/day)"},
            {
                "route": "Oral",
                "frequency": "Divided once daily-BID (daily total)",
                "notes": "HL pruritus from cholestasis: 15-30 mg/kg/day PO divided once daily-BID, limited data (Harriet Lane 24e p.1259). Daily total — divide by 1 for once daily or by 2 for BID.",
                "unit": "mg/kg/day",
                "perKg": true,
                "min": 15,
                "max": 30,
                "doseBasis": "per-day",
                "label": "PER DAY — infant/child/adolescent cholestasis pruritus, daily total (HL)",
                "minAgeMonths": 1
            },
            {"route": "Oral", "frequency": "Three times daily", "notes": "HL TPN-induced cholestasis, infant and child (limited data): 30 mg/kg/day PO divided TID, so each dose is 10 mg/kg (Harriet Lane 24e p.1259). The neonatal TPN range (10-30 mg/kg/day divided TID) and the cystic fibrosis range (child 15-30 mg/kg/day divided BID-TID) are different indications — do not use this fixed per-dose figure for them.", "unit": "mg/kg/dose", "perKg": true, "value": 10, "doseBasis": "per-dose", "label": "PER DOSE — infant/child 1 mo and over, TPN-induced cholestasis TID division (third of 30 mg/kg/day)", "minAgeMonths": 1}
        ],
        "indications": [
            "Biliary atresia",
            "TID Gallstone dissolution"
        ],
        "contraindications": [
            "Calcified cholesterol stones, radiopaque stones, bile pigment stones, or stones >20 mm in diameter"
        ],
        "formulations": [
            "Oral suspension: 20, 25, 50, 60 mg/mL Caps: Generics: 200, 300, 400 mg Reltone: 200, 400 mg"
        ],
        "monitoring": [
            "Monitor liver function tests every month for the first 3 months after initiating therapy and every 6 months thereafter"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1259 (Ursodiol monograph)"
    },
    {
        "id": "fx-valacyclovir",
        "name": "Valacyclovir",
        "category": "antiviral",
        "doses": [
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
        "indications": ["Varicella (chickenpox)", "Herpes zoster", "Genital herpes (monograph use)"],
        "contraindications": [],
        "formulations": [
            "Tabs/caplets: 500, 1000 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1260 (Valacyclovir monograph)",
        "renalFlag": "caution"
    },
    {
        "id": "fx-valganciclovir",
        "name": "Valganciclovir",
        "category": "antiviral",
        "doses": [
            {
                "value": 16,
                "unit": "mg/kg/dose",
                "perKg": true,
                "route": "Oral",
                "frequency": "Every 12 hours",
                "label": "Symptomatic congenital CMV — neonate/infant (HL neonate and infant) — HL states no mg maximum — no structured cap",
                "maxAgeMonths": 12, "maxAgeExclusive": true,
                "notes": "16 mg/kg/dose PO every 12 hours for symptomatic congenital CMV under specialist care. Oral only \u2014 there is no IV valganciclovir.",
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
                "notes": "Transplant dosing uses a BSA and creatinine-clearance formula with a 900 mg ceiling; 900 mg is not a fixed paediatric dose. Calculate with the current label formula.",
                "maxSingleDose_num": 900,
                "adultMaxDose_num": 900,
                "doseBasis": "non-calculable"
            }
        ],
        "indications": ["Symptomatic congenital CMV", "CMV prophylaxis/treatment in transplant recipients"],
        "contraindications": [],
        "formulations": [
            "Tabs: 450 mg",
            "Oral solution: 50 mg/mL (88 mL); contains saccharin and sodium benzoate"
        ],
        "monitoring": [
            "Monitor complete blood count (CBC) with differential, platelets, and serum creatinine at baseline and periodically during therapy"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1261 (Valganciclovir monograph)",
        "renalFlag": "caution"
    },
    {
        "id": "fx-valproic-acid-valproate-sodium",
        "name": "Valproic Acid/valproate Sodium",
        "category": "antiepileptic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "Initial 10-15 mg/kg/day divided once daily-TID, increase weekly to max 60 mg/kg/day; maintenance 30-60 mg/kg/day (Harriet Lane 24e p.1263). This row is the initial per-dose amount.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 5,
                "max": 7.5,
                "doseBasis": "per-dose",
                "label": "PER DOSE — child initial dose (half of 10-15 mg/kg/day divided BID) (age: at least 2 yr)",
                "minAgeMonths": 24
            }
        ],
        "indications": [
            "Migraine prophylaxis"
        ],
        "contraindications": [
            "Mitochondrial disorders with mutations in DNA polymerase gamma (e.g., Alpers-Huttenlocher syndrome)",
            "Children <2 yr suspected of mitochondrial disorder"
        ],
        "formulations": [
            "VALPROIC ACID: Caps: 250 mg",
            "Oral solution: 250 mg/5 mL (473 mL); may contain parabens VALPROATE SODIUM:"
        ],
        "monitoring": [
            "Monitor complete blood count (CBC) and liver function tests (LFTs) prior to and during therapy"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1263 (Valproic Acid/valproate Sodium monograph)",
        "highAlert": true
    },
    {
        "id": "fx-valsartan",
        "name": "Valsartan",
        "category": "cardiovascular",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Infant hypertension (limited data): start 1 mg/kg/dose PO once daily, usual range 0.25-4 mg/kg/dose once daily, maximum 4 mg/kg/day. Specialist use.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.25,
                "max": 4,
                "doseBasis": "per-dose",
                "label": "Infant 6 mo and over, at least 6 kg (limited data)", "minAgeMonths": 6, "minWeightKg": 6, "maxAgeMonths": 12, "maxAgeExclusive": true, "maxDailyDose_num": 40
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "Child 1-16 yr: 1-4 mg/kg/dose PO once daily, maximum 4 mg/kg/day up to 160 mg/day. Age 17 yr and over use the fixed row.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 1,
                "max": 4,
                "doseBasis": "per-dose",
                "label": "Child 1-16 yr", "minAgeMonths": 12, "maxAgeMonths": 204, "maxAgeExclusive": true, "maxSingleDose_num": 160, "maxDailyDose_num": 160, "maxDose": "160 mg/day"
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "80-320 mg PO once daily is the 17 yr-and-over/adult range. Children 1-16 yr are weight-based (1-4 mg/kg once daily, max 160 mg/day). Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "min": 80,
                "max": 320,
                "doseBasis": "fixed",
                "label": "Hypertension \u2014 17 yr and over / adult",
                "minAgeMonths": 204
            }
        ],
        "indications": ["Hypertension", "Heart failure (monograph use)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 40, 80, 160, 320 mg",
            "Oral solution: 4 mg/mL (120, 473 mL); may contain parabens and propylene glycol"
        ],
        "monitoring": [
            "Lithium levels closely"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1264 (Valsartan monograph)"
    },
    {
        "id": "fx-vanzacaftor-tezacaftor-deutivacaftor",
        "name": "Vanzacaftor Tezacaftor Deutivacaftor",
        "category": "respiratory",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "12 mg Oral, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 12,
                "doseBasis": "non-calculable",
                "label": "CFTR modulator component — age/weight-banded combination, see monograph", "calculable": false
            },
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "20 mg Oral, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 20,
                "doseBasis": "non-calculable",
                "label": "CFTR modulator component — age/weight-banded combination, see monograph", "calculable": false
            }
        ],
        "indications": [
            "Usual dosage"
        ],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1267 (Vanzacaftor + tezacaftor + deutivacaftor monograph)"
    },
    {
        "id": "fx-varicella-zoster-immune-globulin",
        "name": "Varicella-zoster Immune Globulin (human)",
        "category": "antiviral",
        "doses": [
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
        "indications": ["Varicella post-exposure prophylaxis in high-risk patients"],
        "contraindications": [
            "severe thrombocytopenia due to IM injection, IgA deficiency (anaphylactic reactions may occur), and known immunity to varicella-zoster virus"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1269 (Varicella-zoster Immune Globulin (human) monograph)"
    },
    {
        "id": "fx-vigabatrin",
        "name": "Vigabatrin",
        "category": "antiepileptic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Twice daily",
                "notes": "500 mg PO twice daily is the 17 yr-and-over/adult starting dose. Children 2-16 yr use the weight table; infantile spasms are weight-based. Vision monitoring required. Confirm indication and organ function in the current formulary before prescribing.",
                "maxDose": "6000 mg/day",
                "unit": "mg",
                "perKg": false,
                "value": 500,
                "maxDailyDose_num": 6000,
                "doseBasis": "fixed",
                "label": "Adjunctive seizures \u2014 17 yr and over starting dose",
                "minAgeMonths": 204
            },
            {
                "route": "Oral",
                "notes": "Harriet Lane vigabatrin (p.1271): infantile spasms titration in mg/kg/day divided BID up to max 150 mg/kg/day. A 25-50 mg/kg single-figure row misstates the basis; not calculable. Specialist use, vision monitoring.",
                "unit": "mg/kg",
                "perKg": true,
                "min": 25,
                "max": 50,
                "doseBasis": "non-calculable",
                "label": "UNVERIFIED basis — HL vigabatrin figures are mg/kg/DAY divided BID (titration increments), not a single dose",
                "calculable": false
            }
        ],
        "indications": ["Infantile spasms", "Refractory focal seizures (adjunctive)"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1271 (Vigabatrin monograph)"
    },
    {
        "id": "fx-vitamin-e-tocopherol",
        "name": "Vitamin E/ -tocopherol",
        "category": "vitamin",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Once daily",
                "notes": "6–14 mg Oral, Once daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing. This fixed figure applies only to the population in the monograph; it is not calculated here because that age/weight band is not encoded — confirm the band before prescribing.",
                "unit": "mg",
                "perKg": false,
                "min": 6,
                "max": 14,
                "doseBasis": "non-calculable",
                "label": "Age-banded RDA/supplementation (see notes)", "calculable": false
            }
        ],
        "indications": ["Vitamin E deficiency / supplementation"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [
            "Levels closely and use water-miscible form (especially with malabsorption)"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1274 (Vitamin E monograph)"
    },
    {
        "id": "fx-voriconazole",
        "name": "Voriconazole",
        "category": "antifungal",
        "doses": [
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
        "indications": ["Invasive aspergillosis and other serious fungal infections", "Candidaemia (maintenance row in monograph)"],
        "contraindications": [],
        "formulations": [
            "Tabs: 50, 200 mg; contains povidone",
            "Oral suspension: 40 mg/mL (75 mL); may contain sodium benzoate"
        ],
        "monitoring": [
            "Monitor trough level and adjust dose accordingly"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1275 (Voriconazole monograph)",
        "highAlert": true
    },
    {
        "id": "fx-warfarin",
        "name": "Warfarin",
        "category": "hematologic",
        "doses": [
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
                "notes": "Loading 0.2 mg/kg PO once (maximum 7.5 mg) when baseline INR is not raised; maintenance is INR-titrated (about 0.05\u20130.34 mg/kg/day) \u2014 specialist/anticoagulation guidance required.",
                "adultMaxDose_num": 7.5,
                "doseBasis": "per-dose"
            }
        ],
        "indications": ["Venous thromboembolism treatment/prophylaxis (anticoagulation, INR-guided)"],
        "contraindications": [
            "Severe liver or kidney disease, uncontrolled bleeding, gastrointestinal ulcers",
            "Malignant hypertension"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1277 (Warfarin monograph)",
        "highAlert": true
    },
    {
        "id": "fx-zidovudine",
        "name": "Zidovudine",
        "category": "antiviral",
        "doses": [
            {
                "route": "IV",
                "frequency": "Every 12 hours",
                "notes": "Zidovudine dosing is weight/BSA-banded by age and indication. A fixed 2 mg IV figure is not a paediatric dose \u2014 use the HIV protocol table. Confirm indication and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 2,
                "doseBasis": "non-calculable",
                "label": "Weight/BSA-banded antiretroviral \u2014 fixed 2 mg figure is not a dose",
                "calculable": false
            }
        ],
        "indications": ["HIV infection (combination antiretroviral therapy)", "Perinatal HIV prophylaxis (monograph use)"],
        "contraindications": [],
        "formulations": [
            "Caps: 100 mg",
            "Tabs: 300 mg Oral syrup: 50 mg/5 mL (240 mL); contains 0.2% sodium benzoate"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1279 (Zidovudine monograph)"
    },
    {
        "id": "fx-zinc-salts-systemic",
        "name": "Zinc Salts, Systemic",
        "category": "vitamin",
        "doses": [
            {
                "min": 0.5,
                "max": 2,
                "unit": "mg elemental Zn/kg/day",
                "perKg": true,
                "route": "Oral",
                "frequency": "Once daily to three times daily (divided)",
                "doseBasis": "per-day",
                "label": "Zinc deficiency — infant/child 1 mo and over (adult dosing differs) (daily total, elemental zinc)",
                "notes": "Daily total 0.5-2 mg elemental zinc/kg/day PO divided once daily to TID. Figures are elemental zinc, not zinc salt weight. Confirm indication and organ function in the current formulary before prescribing. Capped at 150 mg elemental zinc/day (adult deficiency dosing is 25-50 mg/dose three times daily); uncapped weight-based figures above that are not displayed.",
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
        "indications": ["Zinc deficiency", "Wilson disease"],
        "contraindications": [],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1281 (Zinc Salts, Systemic monograph)"
    },
    {
        "id": "fx-zolmitriptan",
        "name": "Zolmitriptan",
        "category": "analgesic",
        "doses": [
            {
                "route": "Oral",
                "frequency": "Daily",
                "notes": "2.5 mg Oral, Daily. Confirm indication, age/weight band and organ function in the current formulary before prescribing.",
                "unit": "mg",
                "perKg": false,
                "value": 2.5,
                "doseBasis": "fixed",
                "label": "Nasal — age 12 yr and over (oral efficacy not established in adolescents)", "minAgeMonths": 144
            }
        ],
        "indications": ["Acute migraine (nasal row in adolescents)"],
        "contraindications": [
            "ischemic bowel disease",
            "ischemic coronary artery disease",
            "uncontrolled hypertension",
            "peripheral vascular disease"
        ],
        "formulations": [],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1282 (Zolmitriptan monograph)"
    },
    {
        "id": "fx-zonisamide",
        "name": "Zonisamide",
        "category": "antiepileptic",
        "doses": [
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
        "indications": ["Focal seizures (adjunctive/monotherapy by age band)"],
        "contraindications": [
            "Patients allergic to sulfonamides (may result in stevens-johnson syndrome or toxic epidermal necrolysis)"
        ],
        "formulations": [
            "Zonegran, Zonisade, and generics Anticonvulsant C 3 Yes Yes No Caps: Zonegran: 25, 100 mg Generics: 25, 50, 100 mg"
        ],
        "monitoring": [],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.1283 (Zonisamide monograph)"
    },
    {
        "id": "fx-baclofen",
        "name": "Baclofen",
        "category": "other",
        "doses": [
            {
                "route": "Oral, divided QID",
                "frequency": "Every 6 hours",
                "notes": "Harriet Lane baclofen (p.881): oral starting doses are fixed mg by weight band with age maxima (60/80/120 mg/day); maintenance ranges are fixed mg/day by age. This mg/kg row cannot be verified; not calculable.",
                "unit": "mg/kg/dose",
                "perKg": true,
                "min": 0.1875,
                "max": 0.5,
                "doseBasis": "non-calculable",
                "label": "UNVERIFIED per-kg figure — HL baclofen dosing is fixed mg by weight/age bands; do not calculate by weight",
                "calculable": false
            }
        ],
        "indications": [
            "Spasticity of cerebral origin (e.g. cerebral palsy)",
            "Spasticity from spinal cord lesions"
        ],
        "contraindications": [
            "Hypersensitivity to baclofen",
            "Caution: renal impairment, seizure disorder"
        ],
        "formulations": [
            "10 mg tablet",
            "5 mg/5 mL oral solution (1 mg/mL)"
        ],
        "monitoring": [
            "Sedation / level of consciousness",
            "Muscle tone and function",
            "Withdrawal signs if doses missed"
        ],
        "notes": "Full monograph details are in the Formulary section. Confirm indication and patient-specific factors before prescribing.",
        "reference": "Harriet Lane 24e Ch.31, p.881 (Baclofen monograph) | Baclofen SmPC (paediatric dosing)",
        "renalFlag": "caution"
    }
];
