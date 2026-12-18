/**
 * Post-op lesion pathways transcribed from the ICU Cardiac Information
 * Folder (undated, unnamed unit — FOLDER-DERIVED, not Harriet Lane 24e /
 * Nelson 22e content; both books are silent on these unit pathways).
 * Fluid regimes below are flat mL/kg/hr INFANT regimes: 4 mL/kg/hr at
 * 50 kg = 4.8 L/day, far above Holliday-Segar maintenance (~2.1 L/day).
 * Apply only to the infant population they were written for and cap
 * total fluids by weight/maintenance in older children.
 * Heparin 10 units/kg/hr and unstated aspirin doses are folder practice,
 * unverified against HL/Nelson. Chloral hydrate has no HL24e formulary
 * entry — legacy folder sedation, use only if locally stocked/prescribed.
 */
export const LESION_PATHWAY_SOURCE_NOTE =
  "Folder-derived unit pathways (undated, one centre's practice) — not Harriet Lane/Nelson and not universal rules. Absolute wording in the folder ('always/never/must') describes that centre's routine, softened below to usually/often where other centres differ; confirm against your own unit protocol and the surgical team. Fluid mL/kg/hr regimes are infant regimes; cap by maintenance in older children.";
export interface LesionSection { heading: string; bullets: string[] }
export interface LesionPathway {
  key: string; name: string; short: string; spo2: string; accent: string;
  intro: string; sections: LesionSection[]; watchFor: string[]; source: string;
}

export const SPO2_TARGETS: { lesion: string; target: string }[] = [
  { lesion: "ASD", target: "Normal >95%" },
  { lesion: "VSD", target: "Normal >95%" },
  { lesion: "CAVSD", target: "Normal >95%" },
  { lesion: "Switch", target: "Normal >95%" },
  { lesion: "BT Shunt", target: "75–85%" },
  { lesion: "PA Band", target: "~80% (depends on band tightness)" },
  { lesion: "Cavo-pulmonary shunt", target: "75–85%" },
  { lesion: "Fontan (TCPC)", target: ">90–92% (fenestrated)" },
  { lesion: "Post-op Norwood", target: "75–85%" },
  { lesion: "Tetralogy of Fallot", target: "Normal >95%" },
  { lesion: "Coarctation", target: "Normal >95%" },
  { lesion: "Ross procedure", target: "Normal >95%" },
  { lesion: "PDA", target: "Normal >95%" },
  { lesion: "Post-op valve repair", target: "Normal >95%" },
];

export const LESIONS: LesionPathway[] = [
  {
    key: "pda",
    name: "PDA Ligation",
    short: "Patent ductus arteriosus ligation",
    spo2: "Normal >95%",
    accent: "#0D9488",
    intro: "Surgical ligation of a patent ductus arteriosus, commonly in premature infants, older infants, and children having other corrective cardiac surgery. When done alone it is via a left thoracotomy without bypass; premature infants from neonatal units are usually transferred back when stable, usually after a couple of hours.",
    sections: [
      { heading: "Targets & monitoring", bullets: [
        "Post-op oxygen saturations should be normal.",
        "ECG, heart rate, oxygen saturations and blood pressure monitored as per unit guidelines; observe for post-op bleeding.",
        "Post-op chest X-ray to exclude pneumothorax — these children rarely have a chest drain.",
        "On arrival, inform the on-call cardiologist and surgeon; assist visiting neonatal staff (chest X-ray, blood gases, drugs, ambulance) and orientate parents to the unit.",
        "Arterial line usually in place until the day after operation for gas analysis and blood sampling.",
        "CVP lines not normally placed — manage with 2 good peripheral lines.",
      ]},
      { heading: "Ventilation & gases", bullets: [
        "In the absence of other problems, ventilation should be weaned quickly and the child extubated — this excludes premature infants from NICUs.",
      ]},
      { heading: "Fluids & feeding", bullets: [
        "Fluids commence at 2 ml/kg/hr and increase to 4 ml/kg/hr on the next post-op day.",
        "Feeds can be started 4 hours post-op or as weaning ventilation permits.",
        "Diuretics not normally necessary; no urinary catheter — urine output monitored by weighing nappies.",
        "If a chest drain is in situ it can normally be removed the next post-op day.",
        "Nurse the infant supine and left lung up for the next couple of days (not left lung down) to reduce oedema in the left lung, which is contused during the procedure — X-ray may show unilateral haziness on the left side.",
      ]},
      { heading: "Drugs & anticoagulation", bullets: [
        "Child is normally cardiovascularly stable — inotropic support is not required.",
        "Prophylactic cardiac antibiotics given according to unit policy.",
      ]},
      { heading: "Analgesia & sedation", bullets: [
        "Opiate infusion prescribed for the first 24 hours; opiate analgesia for at least 24 hours (painful incision).",
        "Paracetamol should be given on a regular basis.",
        "Wound sutures are dissolvable (within 7 days); the suture holding the drain is not dissolvable and needs removal 7 days after the drain has been removed.",
      ]},
    ],
    watchFor: ["Post-op bleeding", "Pneumothorax on post-op chest X-ray"],
    source: "ICU Cardiac Information Folder — 05 PDA ligation (cardiac-folder-full.md lines 367–396); SpO2 target from 04 oxygen saturation targets.",
  },
  {
    key: "pa-band",
    name: "PA Banding",
    short: "Pulmonary artery band",
    spo2: "~80% (depends on band tightness) — acceptable 75–85%",
    accent: "#7C3AED",
    intro: "Pulmonary artery banding is a palliative procedure to protect the lungs from high blood flow or pressures until corrective surgery can be done, also used to prepare for further surgery (e.g. late-diagnosis TGA) and in complex congenital heart disease, often single-ventricle physiology. Two groups: low risk (e.g. large VSD) and high risk (complex / single ventricle) — determine the group early for nurse allocation; in the high-risk group the first 24 hours are very critical and senior ICU nursing staff should be allocated, or the nurse in charge must supervise closely.",
    sections: [
      { heading: "Targets & monitoring", bullets: [
        "Acceptable oxygen saturations usually 75–85%.",
        "Band too loose: saturations remain high (high 80s and 90s) — usually far more dangerous than too tight.",
        "Band too tight: saturations less than 75%.",
        "Paired blood gases (simultaneous arterial and mixed venous) on admission, then every 4–6 hours until stable (usually first 24–48 hours).",
        "Continuous end-tidal CO2 monitoring must be in situ with high and low alarms set very tightly — changes in PaCO2 markedly affect PVR and pulmonary blood flow; report changes to the senior doctor on duty and address rapidly.",
        "Ensure adequate driving pressure — maintaining target BP is essential.",
        "Temperature: maintain core temperature in a stable range 36.5–37 degrees; avoid rapid warming (drops SVR and alters blood flow) and avoid cooling off or warming up rapidly.",
        "Approaches: sternotomy or thoracotomy — if sternotomy, the chest is sometimes left open to enable tightening of the band over the next few days.",
      ]},
      { heading: "Specific care", bullets: [
        "High-risk neonates must be heavily sedated and maintained on a continuous muscle relaxant infusion until the chest is closed (for a conventional band).",
        "Endotracheal suction: very cautious — hypoxia alters PVR and can be dangerous; two people to suction (folder practice), one a senior cardiac nurse; suction must still be done when required.",
        "Suction indications: reducing minute volumes or tidal volume, desaturation, poor blood gases, audible secretions on auscultation.",
        "Consider closed-circuit suction for the first 48 hours post-op.",
        "Suction procedure: give a bolus of fentanyl and relaxant at least 2 minutes before suction (should be prescribed PRN in advance (folder practice)); have the bagging circuit ready, set to an FiO2 5–10% higher than current, but try to suction as quickly as possible without bagging if you can — get in and get out, ensuring tube patency.",
        "Insert the suction catheter only to the length of the ETT; do not use saline before assessing secretions — only if needed.",
        "If the infant desaturates markedly and needs bagging, this is done by the second (experienced cardiac) nurse, cautiously maintaining EtCO2 and SpO2 within target limits.",
      ]},
      { heading: "Fluids & feeding", bullets: [
        "Fluids initially 2 ml/kg/hr increasing to 4 ml/kg/hr the following day (non-bypass surgery regime).",
        "Feeds can commence 4 hours post-operatively if the child is stable and lactates are not elevated.",
      ]},
      { heading: "Drugs & anticoagulation", bullets: [
        "Prophylactic cardiac antibiotics as per unit policy.",
      ]},
      { heading: "Analgesia & sedation", bullets: [
        "IV opiate analgesia is required; IV paracetamol should be given regularly.",
      ]},
    ],
    watchFor: ["Saturations in high 80s/90s — band too loose (too much pulmonary blood flow as PVR drops)", "Saturations <75% — band too tight", "Any change in EtCO2 / PaCO2 — report to senior doctor immediately"],
    source: "ICU Cardiac Information Folder — 06 PA banding (lines 397–440); SpO2 target from 04 oxygen saturation targets.",
  },
  {
    key: "bt-shunt",
    name: "BT Shunt (MBTS)",
    short: "Modified Blalock–Taussig shunt",
    spo2: "75–85%",
    accent: "#2563EB",
    intro: "A modified Blalock–Taussig shunt is a surgical connection of the systemic and pulmonary circulations to increase blood flow to the lungs where pulmonary blood flow is inadequate (e.g. Tetralogy of Fallot or complex congenital heart disease / single-ventricle physiology). It is palliative, awaiting definitive surgery, or part of stage 1 surgery. Surgery is via a right or left thoracotomy, usually without CPB; most commonly a Gore-Tex graft between the innominate artery and right pulmonary artery is used. The most common shunt size is 3.5 mm. Two groups: low risk (e.g. simple TOF) and high risk (complex / single ventricle) — determine the group early; senior nursing staff must be allocated to high-risk children or closely supervised.",
    sections: [
      { heading: "Targets & monitoring", bullets: [
        "Acceptable oxygen saturations usually 75–85%.",
        "Paired blood gases (simultaneous arterial and mixed venous) on admission, then every 4–6 hours until stable (usually first 24–48 hours); also once a shift anyway, and whenever there are changes.",
        "Pulmonary blood flow depends on: systemic pressure driving blood through the shunt, shunt size, and vascular resistance at the other end — saturations vary with systemic pressure and vascular resistance.",
        "Maintain adequate driving pressure / target BP, with particular attention to diastolic BP within target values.",
        "Record diastolic BP, and any metabolic acidosis or rising lactates together with saturations, to detect over-shunting.",
        "Continuous end-tidal CO2 monitoring must be in situ with alarms set very tightly — changes in PaCO2 markedly affect PVR and pulmonary blood flow; report changes to the senior doctor on duty and address rapidly.",
        "Temperature: maintain core temperature in a stable range 36.5–37 degrees; rapid warming drops SVR and alters blood flow — avoid cooling off or warming up rapidly.",
        "Observe and record pulses, perfusion and warmth of the right arm, as blood flow may be reduced if the right subclavian artery was used.",
      ]},
      { heading: "Specific care", bullets: [
        "High-risk infants kept heavily sedated and muscle relaxed over the first post-operative night; shunts in single-ventricle physiology hearts must have a continuous muscle relaxant infusion for the first 24–48 hours or until chest closure.",
        "Endotracheal suction: very cautious — two people, one a senior cardiac nurse (folder practice); suction indications: reducing minute volumes or tidal volume, desaturation, poor blood gases, audible secretions.",
        "Consider closed-circuit suction for the first 48 hours post-op.",
        "Suction procedure: bolus fentanyl and relaxant at least 2 minutes before suction (should be prescribed PRN in advance (folder practice)); bagging circuit ready at FiO2 5–10% higher than current, but suction as quickly as possible without bagging if you can — get in and get out, ensuring tube patency.",
        "Insert catheter only to the length of the ETT; do not use saline before assessing secretions.",
        "If bagging is needed for marked desaturation, it is done by the second (experienced cardiac) nurse, maintaining EtCO2 and SpO2 within target limits.",
        "Over-shunting measures while ventilated: low FiO2 (an oxygen mixer should be used to hand-ventilate these children (folder practice)) and allowing PaCO2 to increase to cause some pulmonary vasoconstriction; diuretics, or shunt clipping if persistently problematic.",
        "Avoid dehydration — it may encourage thrombus formation in the shunt; educate parents for discharge on preventing dehydration and seeking advice if the child develops vomiting or diarrhoea.",
      ]},
      { heading: "Fluids & feeding", bullets: [
        "Fluids as for non-bypass surgery: 2 ml/kg/hr on the 1st day increasing to 4 ml/kg/hr on the 2nd day.",
        "Feeds can be commenced on the first post-op evening if cardiovascularly stable and lactates are not elevated.",
      ]},
      { heading: "Drugs & anticoagulation", bullets: [
        "Prophylactic low-dose heparin infusion 10 units/kg/hr to prevent thrombus formation in the shunt — started once the child is not bleeding; routine clotting profile sent on return from theatre.",
        "Aspirin commenced when tolerating feeds; heparin infusion stopped when the second dose of aspirin is given.",
        "Prophylactic antibiotic therapy as per cardiac regime.",
      ]},
      { heading: "Analgesia & sedation", bullets: [
        "Analgesia with an opiate infusion (fentanyl); regular paracetamol given — thoracotomy incisions are painful.",
      ]},
    ],
    watchFor: ["Saturations <70% — investigate to eliminate shunt blockage", "Over-shunting: saturations >85% with low diastolic BP and rising lactates / metabolic acidosis — serious, high risk of complications or death; systemic perfusion compromised, deterioration can occur in as little as an hour", "Reduced pulses / perfusion / warmth of the right arm if the right subclavian artery was used"],
    source: "ICU Cardiac Information Folder — 07 BT shunt / MBTS (lines 441–492); SpO2 target from 04 oxygen saturation targets.",
  },
  {
    key: "coarctation",
    name: "Coarctation Repair",
    short: "Coarctation of the aorta (CoA)",
    spo2: "Normal >95%",
    accent: "#DC2626",
    intro: "Coarctation of the aorta is a narrowing of an area of the aorta, pre- or post-ductal; in the neonate it is usually pre-ductal and systemic circulation is maintained by retrograde flow through the duct, so prostin is required pre-operatively to maintain duct patency. Surgery is without cardiopulmonary bypass via a left thoracotomy — either end-to-end anastomosis or subclavian flap repair. Older children are usually not duct-dependent and this is elective for them.",
    sections: [
      { heading: "Targets & monitoring", bullets: [
        "Post-op saturations should be normal (>95%); gases kept within normal limits.",
        "Record a 4-limb blood pressure on return from theatre.",
        "After a subclavian flap repair, observe and document LEFT hand/arm perfusion — the flap is made from the LEFT subclavian artery, so blood flow to the LEFT arm is reduced: left-arm pulses may be diminished or absent and left-arm BP reads lower than the right, so do not rely on the left arm for BP. (Corrected from the folder, which names the wrong arm — J Thorac Cardiovasc Surg 1983; Beekman, Coarctation of the Aorta.)",
        "Arterial lines may be placed proximal and distal to the repair (e.g. right radial and femoral) to show any pressure gradient across the repair.",
        "Arterial pressure monitoring is essential while the patient is receiving IV antihypertensive or vasodilator drugs.",
        "Systemic hypertension is expected (particularly severe in older children) as the left ventricle is hypertrophied.",
        "Observe and document leg movements — possible spinal cord ischaemia during cross-clamping of the aorta.",
        "Routine chest X-ray taken; ventilation weaned when stable and any acidosis corrected.",
        "Older children usually return extubated; infants usually require ventilation.",
      ]},
      { heading: "Specific care", bullets: [
        "Do NOT let these children become hypertensive — if aortic suture lines dehisce this is a catastrophic emergency; hypertension must be aggressively treated to protect the suture lines from excess pressure, which can lead to massive bleeding and death.",
        "Esmolol must be titrated to the systolic BP.",
      ]},
      { heading: "Fluids & feeding", bullets: [
        "Fluids commence at 2 ml/kg/hr and increase to 4 ml/kg/hr on the next post-op day (non-bypass regime).",
        "Electrolytes kept within normal limits; supplements as needed.",
        "Urinary catheter not always placed — observe for a noticeable bladder; urine output assessed by weighing nappies.",
        "A single chest drain is usually in place and can normally be removed the next post-op day.",
        "Enteral feeds commenced with caution — poor gut perfusion pre-operatively and aortic clamping may increase NEC risk in infants; feeds may commence during the first post-op night if bowel sounds are present, but check with the medical team first — neonates are at particularly high risk of NEC.",
        "Observe for abdominal distension or blood in stools — may need referral for general surgical opinion.",
        "Older children may complain of abdominal pain post-repair — thought to be transient 'mesenteric arteritis', treated with paracetamol.",
      ]},
      { heading: "Drugs & anticoagulation", bullets: [
        "Antihypertensive therapy (esmolol) is almost always necessary to protect the aortic suture lines.",
        "Prophylactic cardiac antibiotics according to unit policy.",
      ]},
      { heading: "Analgesia & sedation", bullets: [
        "Good analgesia is vital to aid control of hypertension — thoracotomy wounds are believed to be more painful than sternotomy wounds.",
        "Regular IV paracetamol should also be given.",
        "Some sedation may be required to help alleviate hypertension if not extubated; early extubation will reduce irritability and may help bring blood pressure down.",
      ]},
    ],
    watchFor: ["Hypertension — risk of aortic suture-line dehiscence, massive bleeding and death", "Loss of leg movements — possible spinal cord ischaemia", "Abdominal distension or blood in stools — possible NEC"],
    source: "ICU Cardiac Information Folder — 08 Coarctation of the aorta (lines 493–517); SpO2 target from 04 oxygen saturation targets. Left-arm perfusion point corrected per J Thorac Cardiovasc Surg 1983 (late effects of subclavian flap aortoplasty) and Beekman, Coarctation of the Aorta.",
  },
  {
    key: "asd",
    name: "ASD Closure",
    short: "Atrial septal defect closure",
    spo2: "Normal >95%",
    accent: "#0891B2",
    intro: "An atrial septal defect is a hole in the atrial septum — secundum ASD (most common, around the foramen ovale) or primum ASD (low down, may involve a cleft in the mitral valve) — causing left-to-right shunting and too much pulmonary blood flow over time. Many ASDs are closed with devices in the catheter lab; surgical closure is via midline sternotomy with CPB, by direct suture or a patch (in primum ASD the mitral cleft is repaired with sutures). Bypass time is usually short and the post-op period uneventful; patients can often be fast-tracked and usually return extubated.",
    sections: [
      { heading: "Targets & monitoring", bullets: [
        "Routine monitoring of ECG, arterial pressure, CVP and peripheral temperature.",
        "Core temperature via the indwelling catheter; if not possible, a rectal thermometer probe until normothermic, then axilla temperatures.",
        "Chest drainage is usually minimal — routine care of chest drains.",
        "Some extra volume is often needed as the patient warms up.",
      ]},
      { heading: "Specific care", bullets: [
        "On return the child may already be extubated — oxygen therapy usually by facemask.",
        "If still intubated, weaning can commence early, usually when warm peripherally and no problems are apparent.",
      ]},
      { heading: "Fluids & feeding", bullets: [
        "Fluids initially restricted to 1 ml/kg/hr (bypass fluid regime); can often be liberalised early up to 2 ml/kg/hr on the first day.",
        "Oral fluids can begin a few hours post-extubation.",
        "Diuretics not normally necessary; urine output measured hourly via an indwelling catheter.",
      ]},
      { heading: "Drugs & anticoagulation", bullets: [
        "Inotropes are rarely required.",
        "Antibiotic therapy as for routine cardiac prophylaxis.",
      ]},
      { heading: "Analgesia & sedation", bullets: [
        "Analgesia with an opiate infusion, which may be converted to a PCA or NCA as appropriate.",
        "Regular paracetamol, IV or by mouth.",
        "Midazolam not routinely needed; small doses of chloral are sometimes necessary to settle an anxious child (folder legacy sedation — no HL24e formulary entry; only if locally prescribed).",
      ]},
    ],
    watchFor: ["Residual shunt / desaturation — saturations should be normal >95%", "Atrial arrhythmias", "Pericardial effusion / post-pericardiotomy syndrome in the first week (Nelson Ch.483)"],
    source: "ICU Cardiac Information Folder — 09 ASD closure (lines 518–541); SpO2 target from 04 oxygen saturation targets.",
  },
  {
    key: "vsd",
    name: "VSD Closure",
    short: "Ventricular septal defect closure",
    spo2: "Normal >95%",
    accent: "#059669",
    intro: "A ventricular septal defect is a hole in the septum between the two ventricles (muscular, perimembranous, or Swiss-cheese type), causing left-to-right shunting, too much pulmonary blood flow and heart failure. It is closed predominantly with a patch via median sternotomy with CPB, commonly through a right atriotomy; bypass time is usually short and recovery depends mainly on pulmonary hypertension or arrhythmias.",
    sections: [
      { heading: "Targets & monitoring", bullets: [
        "Post-op saturations should be normal (>95%); gases kept within normal limits.",
        "Arterial pressure monitoring used; continuous core/peripheral temperature gradient monitored.",
        "Pacing wires are usually placed in theatre and connected to a pacing box on arrival in ICU.",
        "Take a baseline ECG rhythm strip as soon as possible after arrival in ICU.",
        "Pupil size recorded on return from theatre and continued until the child has woken and moved all limbs appropriately.",
        "Bleeding is not normally a problem — routine care of chest drains.",
      ]},
      { heading: "Ventilation & gases", bullets: [
        "Patients normally intubated on return; weaning starts when warm and any acidosis corrected — delay occurs with pulmonary hypertension.",
        "For pulmonary hypertension: keep fairly sedated with good gases — PaO2 >100 mmHg and PaCO2 low normal 35–38 mmHg — to prevent episodes.",
        "Airway procedures (suctioning) often precipitate pulmonary hypertensive episodes — be careful, pre-sedate, and a bolus of muscle relaxant may be needed before the procedure.",
      ]},
      { heading: "Specific care", bullets: [
        "Heart block, junctional rhythm or JET is a potential problem due to oedema from suturing close to conduction tissue.",
        "If JET occurs, cooling to 35 degrees may be required for a couple of days until the oedema reduces and JET resolves.",
      ]},
      { heading: "Fluids & feeding", bullets: [
        "Fluids restricted following bypass regime.",
        "Feeds can be commenced during the first post-op evening depending on weaning of ventilation.",
        "Diuretics usually needed; urinary catheter placed in theatre, urine monitored hourly.",
      ]},
      { heading: "Drugs & anticoagulation", bullets: [
        "An inotrope (usually milrinone) may be required; may be left in place until after extubation.",
        "Sildenafil may be commenced in the immediate post-operative period for pulmonary hypertension.",
        "Antibiotics as for routine cardiac prophylaxis.",
      ]},
      { heading: "Analgesia & sedation", bullets: [
        "Analgesia with an opiate infusion (usually fentanyl).",
        "Midazolam may be required if ventilation is not to be weaned; paracetamol given regularly.",
      ]},
    ],
    watchFor: ["Heart block, junctional rhythm or JET — pacing wires connected to a pacing box", "Pulmonary hypertension / transient pulmonary hypertensive episodes, especially with suctioning"],
    source: "ICU Cardiac Information Folder — 10 VSD closure (lines 542–568); SpO2 target from 04 oxygen saturation targets.",
  },
  {
    key: "cavsd",
    name: "CAVSD Repair",
    short: "Complete AV septal defect / AV canal",
    spo2: "Normal >95%",
    accent: "#B45309",
    intro: "Complete atrioventricular septal defect consists of an ASD, a VSD and usually a common straddling AV valve (at least clefts in the AV valves), with left-to-right shunting at atrial and ventricular level substantially increasing pulmonary blood flow and risking early pulmonary hypertension; it is commonly found in Trisomy 21. Surgery on CPB via median sternotomy closes the ASD and VSD and repairs the AV valves; any previous PA band is removed.",
    sections: [
      { heading: "Targets & monitoring", bullets: [
        "Oxygen saturations (and PaO2) should be kept high to reduce the risk of pulmonary hypertensive crises; PaCO2 kept low normal early post-op.",
        "Signs of pulmonary hypertension: rising CVP (RAP) along with desaturation — observe for these.",
        "Inotropic support is usually necessary; continuous core/peripheral temperature gradient monitored.",
        "Pacing wires should be kept attached to a pacing box — heart block, junctional rhythm and JET are possible following VSD repair.",
        "Pupil size and reaction checked on return from theatre until the child has woken and moved all limbs appropriately.",
        "Potassium, sodium and ionised calcium monitored with each blood gas; electrolytes kept within normal limits with supplementation as needed.",
      ]},
      { heading: "Ventilation & gases", bullets: [
        "Ventilation managed by keeping gases within normal limits.",
        "Pulmonary hypertension is the most common problem and can make weaning difficult; weaning can still proceed if clinically stable, as PHT can take time to lessen.",
      ]},
      { heading: "Specific care", bullets: [
        "Competence of the left AV valve is the most important factor in how well these children do — left AV (mitral) valve regurgitation leads to congestive heart failure.",
        "Milrinone is used to reduce afterload and is usually continued until after extubation.",
      ]},
      { heading: "Fluids & feeding", bullets: [
        "Fluids restricted to 1 ml/kg/hr, increasing daily as per bypass surgery regime.",
        "Enteral feeds can be started on the first post-op evening, as tolerated.",
        "Diuretic therapy is usually necessary in this pathway — to reduce bypass fluid accumulation, prevent pulmonary oedema and reduce heart failure; urine output monitored hourly via an indwelling catheter.",
      ]},
      { heading: "Drugs & anticoagulation", bullets: [
        "Sildenafil is usually started for pulmonary hypertension.",
        "Antibiotics as for cardiac prophylaxis.",
      ]},
    ],
    watchFor: ["Pulmonary hypertension — rising CVP (RAP) with desaturation", "Left AV valve regurgitation leading to congestive heart failure", "Heart block, junctional rhythm and JET"],
    source: "ICU Cardiac Information Folder — 11 CAVSD / AV canal repair (lines 569–591); SpO2 target from 04 oxygen saturation targets.",
  },
  {
    key: "tof",
    name: "Tetralogy of Fallot Repair",
    short: "TOF correction",
    spo2: "Normal >95%",
    accent: "#BE185D",
    intro: "Tetralogy of Fallot consists of a VSD (high in the septum), pulmonary stenosis, right ventricular hypertrophy and an overriding aorta. Surgery relieves the pulmonary stenosis by resection of muscle or widening the RV outflow tract with a transannular patch, and closes the VSD (usually via right atriotomy, occasionally ventriculotomy), via median sternotomy on CPB; any previous BT shunt is taken down. Post-op recovery can be variable.",
    sections: [
      { heading: "Targets & monitoring", bullets: [
        "Post-op saturations should be normal (>95%); blood gases kept within normal limits.",
        "The right ventricle is hypertrophied, stiff and poorly contractile (impaired diastolic function) — a higher than normal CVP is usually necessary; maintaining a higher CVP (from filling) will force blood through a stiff RV. No absolute CVP guideline — depend on the child and the anaesthetist handover.",
        "Continuous core/peripheral temperature gradient monitored.",
        "Patient connected to a pacing box on return from theatre; ECG continuously monitored; baseline rhythm strip on return and with any changes; low threshold for a 12-lead ECG.",
        "Pupil size and reaction checked on return until the child has woken and moved all limbs appropriately.",
        "Potassium, sodium and ionised calcium checked with each blood gas; electrolytes kept within normal limits with supplementation as needed.",
      ]},
      { heading: "Ventilation & gases", bullets: [
        "Ventilation continued until cardiovascularly stable enough to wean; positive pressure ventilation increases RV afterload, so early weaning and extubation is advisable, but not always possible.",
      ]},
      { heading: "Specific care", bullets: [
        "Inotropic support is nearly always necessary in the early post-op period.",
        "Milrinone (phosphodiesterase inhibitor) reduces PVR, improves RV afterload and aids diastolic dysfunction of a stiff ventricle; with a transannular patch the pulmonary valve is incompetent and reducing PVR reduces regurgitation — milrinone is normally left on until after extubation.",
        "Tachyarrhythmias, especially JET, also junctional rhythm and right bundle branch block, may occur.",
        "Cooling the child to 35 degrees for a couple of days will reduce heart rate and achieve better stability in JET; paralysis is needed to prevent shivering.",
        "Due to the high CVP required, pleural effusions and ascites may occur; investigate desaturation episodes with chest X-ray — further drain insertion may be necessary.",
      ]},
      { heading: "Fluids & feeding", bullets: [
        "Fluids restricted as per bypass regime.",
        "Feeds can commence on the first post-op evening, as tolerated.",
        "Diuretic therapy is necessary to maintain good urine output; urine via indwelling catheter, fluid balance monitored hourly.",
      ]},
      { heading: "Drugs & anticoagulation", bullets: [
        "Antibiotics as per routine cardiac prophylaxis.",
      ]},
      { heading: "Analgesia & sedation", bullets: [
        "Ensure adequate analgesia and sedation; prevent pyrexia by regular paracetamol.",
      ]},
    ],
    watchFor: ["JET, junctional rhythm and right bundle branch block", "Pleural effusions and ascites from high CVP — desaturation needs chest X-ray", "Poorly compliant stiff right ventricle needing higher CVP"],
    source: "ICU Cardiac Information Folder — 12 Tetralogy of Fallot correction (lines 592–615); SpO2 target from 04 oxygen saturation targets.",
  },
  {
    key: "glenn",
    name: "Glenn (Cavo-pulmonary Shunt)",
    short: "Bi-directional Glenn shunt",
    spo2: "75–85%",
    accent: "#0F766E",
    intro: "In a cavo-pulmonary (bi-directional Glenn) anastomosis the SVC is transected and anastomosed end-to-end to the proximal right pulmonary artery, improving blood flow to the lungs, taking volume load off the single ventricle and preparing for the Fontan circulation. It is stage 2 for functional single-ventricle children and is performed via median sternotomy on CPB.",
    sections: [
      { heading: "Targets & monitoring", bullets: [
        "Target oxygen saturations 75–85% — folder/unit target (HL expected post-Glenn saturations are commonly 80–85%; follow the surgical team\u2019s target for this child).",
        "If saturations drop below 75%: sit patient up higher, consider volume bolus, ensure good ventilation and low PVR, plus usual airway and breathing checks.",
        "Maintain haemoglobin about 12–14 g/dL to improve oxygen carrying capacity (folder target).",
        "Milrinone can be used to reduce PVR and aid pulmonary blood flow — usually continued until after extubation; continuous core/peripheral temperature gradient monitored and a widening gap investigated.",
        "Lines labelled correctly: any neck lines reflect pulmonary artery pressure and must be labelled as such — be extremely careful giving drugs/fluids down this line, as small air bubbles go straight to the lungs (air embolus); avoid giving drugs/volume down the neck line if possible — heparin, however, should be commenced on the neck line.",
        "Pupil size and reaction checked on return, at least until the patient has woken and moved all limbs appropriately.",
        "Potassium, sodium and ionised calcium monitored with each blood gas; electrolytes within normal limits with supplementation as required.",
      ]},
      { heading: "Specific care", bullets: [
        "Sit the patient up as much as possible from return from theatre — SVC-to-lung flow is passive and gravity aids it.",
        "Watch for head/neck/facial oedema and swelling — may reflect SVC obstruction; notify the medical/surgical team.",
        "Elevated venous pressures may lead to pleural effusions — pleural drains remain in place for at least 2 days, or whilst drainage continues.",
      ]},
      { heading: "Ventilation & gases", bullets: [
        "Avoid/reduce increased positive pressure in the chest — keep mean airway pressures as low as possible.",
        "Allow spontaneous breathing as soon as possible; early extubation is the ideal.",
      ]},
      { heading: "Fluids & feeding", bullets: [
        "Fluids restricted as per bypass regime and increased daily.",
        "Feeds can be commenced during the first post-operative evening depending on ventilation weaning.",
        "Urine output monitored hourly via indwelling catheter; diuretic therapy usually required.",
      ]},
      { heading: "Drugs & anticoagulation", bullets: [
        "Prophylactic low-dose heparin to prevent clot in the shunt: clotting screen as soon as possible on return; when within acceptable limits and not bleeding, heparin infusion at 10 units/kg/hr.",
        "Repeat clotting screen daily — not to achieve a desired APTT, but as a safety precaution against over-anticoagulation.",
        "Aspirin may be commenced once tolerating feeds; after the 2nd aspirin dose, the heparin infusion can be discontinued.",
        "Antibiotics as for usual cardiac prophylaxis.",
      ]},
      { heading: "Analgesia & sedation", bullets: [
        "Analgesia usually with an opiate infusion; regular paracetamol.",
        "Midazolam not normally needed due to early extubation; small dose of chloral may be needed in a fractious child (folder legacy sedation — no HL24e entry; only if locally prescribed).",
      ]},
    ],
    watchFor: ["Saturations <75% — improve pulmonary blood flow (sit up, volume, ventilation, low PVR)", "Head/neck/facial oedema or swelling — possible SVC obstruction, notify medical/surgical team", "Air in the neck line goes straight to the lungs — air embolus risk", "Pleural effusions from elevated venous pressures"],
    source: "ICU Cardiac Information Folder — 13 Cavo-pulmonary (Glenn) shunt (lines 616–651); SpO2 target from 04 oxygen saturation targets.",
  },
  {
    key: "fontan",
    name: "Fontan (TCPC)",
    short: "Total cavo-pulmonary connection",
    spo2: "Accept >90% with fenestration; >95% after fenestration closure",
    accent: "#1D4ED8",
    intro: "The TCPC creates separation of the systemic and pulmonary circulations in functional single ventricle and is the final (usually 3rd stage) surgery: the IVC is connected to the pulmonary artery via a conduit so all venous blood goes directly to the pulmonary circulation and the single ventricle acts only as the systemic pumping chamber. A small fenestration is selectively made in some centres as a 'blow-off valve' if pulmonary pressures rise acutely; where made, closure timing varies (often catheter closure later) — not universal.",
    sections: [
      { heading: "Targets & monitoring", bullets: [
        "Post-op saturations usually >90% with fenestration; after fenestration closure they will be >95%. Saturations vary with pulmonary vascular resistance and the amount of 'blow-off' through the fenestration — more mixing means lower saturations.",
        "CVP is kept at a higher than normal level to improve pulmonary blood flow and drive blood forward to the lungs; if forward pressure (CVP) falls or PVR rises, flow through the conduit and saturations fall.",
        "Milrinone often used to reduce systemic and pulmonary afterload (there is no subpulmonary ventricle after Fontan), continued until after extubation; continuous core/peripheral temperature gradient monitoring usually undertaken.",
        "All lines labelled correctly; a neck line reflects PA pressure and should be labelled as such on the monitor.",
        "Extreme caution infusing drugs/fluids through a neck line — direct route to the lungs, air is not filtered in the right heart; where possible do not give fluid boluses through this line (micro air bubbles are often present when drawing up albumin).",
        "Pupil size and reaction checked on return until the patient has woken and moved all limbs appropriately.",
        "Potassium, sodium and ionised calcium monitored with each blood gas; electrolytes within normal limits, supplementation as necessary.",
      ]},
      { heading: "Specific care", bullets: [
        "Sit the patient up as much as possible on return to improve venous return down the SVC by gravity; 'Fontan position' (legs slightly elevated in addition to head elevation) may also be used, though there is no evidence to support it.",
        "Pleural drains are likely to drain significant amounts of fluid (high in protein) due to higher CVPs — check serum albumin at least daily; drain removal may be delayed for a number of days.",
        "Abdominal girth recorded on return from theatre and once a shift (baseline assessment); elevated CVP may lead to ascites and significant peritoneal drainage — peritoneal drain fluid loss recorded hourly.",
      ]},
      { heading: "Ventilation & gases", bullets: [
        "Ventilation with the lowest possible mean airway pressures, aiming for early weaning and extubation; blood gases kept within normal limits.",
        "Positive pressure ventilation impairs flow through the conduit ('squashes' it during inspiration), so early extubation is preferred.",
      ]},
      { heading: "Fluids & feeding", bullets: [
        "Fluids restricted per post-bypass regime: 1 ml/kg/hr initially, 2 ml/kg/hr on day 2, etc.",
        "Feeds may be commenced on the first post-op evening depending on weaning ventilation and extubation.",
        "Urine monitored via indwelling catheter; diuretics are usually required in this pathway.",
      ]},
      { heading: "Drugs & anticoagulation", bullets: [
        "Prophylactic low-dose heparin for conduit patency: heparin 10 units/kg/hr commenced as soon as clotting screen is within acceptable limits and the patient is not bleeding; stopped after the second dose of aspirin is given.",
        "Antibiotics as for routine cardiac prophylaxis.",
      ]},
      { heading: "Analgesia & sedation", bullets: [
        "Analgesia with an opiate infusion; regular paracetamol.",
        "Midazolam not normally needed; chloral may be useful in an anxious child (folder legacy sedation — no HL24e entry; only if locally prescribed); analgesia may be required for a number of days whilst chest drains are in place.",
      ]},
    ],
    watchFor: ["Falling saturations if CVP falls or PVR rises — flow through the conduit falls", "Large pleural drain losses with high protein content — check albumin at least daily", "Ascites — abdominal girth each shift; peritoneal losses recorded hourly", "Air via neck line goes directly to the lungs"],
    source: "ICU Cardiac Information Folder — 14 Fontan circulation / TCPC (lines 652–686); SpO2 table row in 04 oxygen saturation targets.",
  },
  {
    key: "tapvc",
    name: "TAPVC Repair",
    short: "Total anomalous pulmonary venous collection",
    spo2: "Normal >95%",
    accent: "#9333EA",
    intro: "In TAPVC the pulmonary veins drain abnormally into the systemic venous system instead of the left atrium (supracardiac, intracardiac, infracardiac or mixed types), with mixing through an ASD or PFO; obstruction causes pulmonary venous hypertension and very severe pulmonary oedema. Neonatal surgery reconnects the pulmonary veins to the left atrium and closes the ASD, on CPB often with circulatory arrest, via median sternotomy.",
    sections: [
      { heading: "Targets & monitoring", bullets: [
        "Oxygen saturations should be normal post-op (>95%).",
        "Inotropic support is usually necessary in this pathway — low cardiac output from a small left heart with reduced compliance and reduced stroke volume.",
        "A left atrial monitoring line is placed during surgery and LAP is carefully managed.",
        "Continuous core/peripheral temperature gradient monitored.",
        "Pupil size and reaction checked on return until the child has woken and moved all limbs appropriately.",
        "Potassium, sodium and ionised calcium monitored with each blood gas; electrolytes within normal limits with supplementation as necessary.",
      ]},
      { heading: "Ventilation & gases", bullets: [
        "Ventilation managed to keep blood gases within normal limits.",
        "If pulmonary hypertension is present, blood gas targets may alter to keep the patient alkalotic with high PaO2s (>100); follow specific pulmonary hypertension care.",
        "Sildenafil may be required for PHT.",
      ]},
      { heading: "Specific care", bullets: [
        "The chest is often left open — follow specific care for a patient with an open chest.",
      ]},
      { heading: "Fluids & feeding", bullets: [
        "Fluids restricted, initially 1 ml/kg/hr increasing daily as per bypass regime.",
        "Enteral trophic feeds can be commenced during the first post-op evening if lactates are not elevated and the child tolerates them.",
        "Diuretic therapy is necessary to reduce post-bypass fluid accumulation and prevent pulmonary oedema; urine output via indwelling catheter.",
      ]},
      { heading: "Drugs & anticoagulation", bullets: [
        "Prophylactic cardiac antibiotics according to unit policy.",
      ]},
      { heading: "Analgesia & sedation", bullets: [
        "Analgesia with morphine infusion, or preferably fentanyl if pulmonary hypertension is suspected; regular paracetamol given.",
        "Midazolam may be required for sedation; pulmonary hypertension may lead to larger doses of sedation and fentanyl being required.",
      ]},
    ],
    watchFor: ["Pulmonary hypertension — keep alkalotic with PaO2 >100 if present", "Low cardiac output from small, poorly compliant left heart"],
    source: "ICU Cardiac Information Folder — 15 TAPVC repair (lines 687–711).",
  },
  {
    key: "arterial-switch",
    name: "Arterial Switch (ASO)",
    short: "Arterial switch for TGA",
    spo2: "Normal >95%",
    accent: "#E11D48",
    intro: "The arterial switch procedure is performed for transposition of the great arteries, usually in the early neonatal period before the left ventricle thins and loses the ability to support the systemic circulation. Post-op problems include those of CPB with circulatory arrest and specifically poor LV function and potentially reduced myocardial perfusion from impaired flow through the re-implanted coronary arteries.",
    sections: [
      { heading: "Targets & monitoring", bullets: [
        "Ventilation managed to optimise blood gases and maintain normal saturations (>95%); weaning begins when the chest is closed and the patient is cardiovascularly stable.",
        "LAP target is usually <12 mmHg (unit confirmed — normal mean left atrial pressure is 2–12 mmHg: MSD Manual, Normal Pressures in the Heart and Great Vessels; post-op LAP normal range 6–12 mmHg: Front Pediatr 2023).",
        "Rhythm strip of the ECG as soon as possible on return from theatre; changes in ST segment may indicate myocardial ischaemia — ST-segment mapping on the Philips monitor should be used for all ASOs; be prepared for emergency chest opening if there is any doubt regarding coronary blood flow.",
        "Chest drainage recorded every 15 minutes, drains kept patent with no drainage allowed to collect in the tubing; as drainage lessens, measure half-hourly then hourly.",
        "Clotting screen as soon as possible; correct any abnormal clotting; check with the anaesthetist about available units of blood and arrange further cross-match if necessary.",
        "A peritoneal dialysis (PD) catheter is often inserted in theatre in the source centre (through the chest) in case it is required.",
        "Pupil size and reaction checked on return and hourly until the baby has woken and moved all limbs appropriately.",
        "Potassium, sodium and ionised calcium monitored with each blood gas, supplementation as needed; ionised calcium likely to drop with citrated blood — monitor frequently and correct when bleeding / receiving larger amounts of blood.",
      ]},
      { heading: "Specific care", bullets: [
        "The chest is almost always left open post-operatively to reduce atypical cardiac tamponade from a swollen neonatal heart and lungs — follow open-chest care.",
        "Inotropic support is usually required in this pathway due to poor LV function.",
        "Folder rule — volume by infusion, not bolus: the LV is very poorly compliant and cannot accept fluid quickly — fluid/volume is given as an infusion rather than a bolus in this pathway, as this can cause sudden distension of the LV and LA and severely impair cardiac output.",
        "Any volume should be given slowly through an infusion device rather than manual push; an LA pressure line is usually in place in the source centre — monitor LA pressure closely when giving volume, and slow or stop the rate if LA rises too much.",
        "GTN infusion can be used if reduced myocardial perfusion is suspected or ischaemia is noted on ECG — GTN helps reduce coronary artery spasm.",
      ]},
      { heading: "Fluids & feeding", bullets: [
        "Fluids restricted as per bypass regime.",
        "Feeds can be started on the first post-op night, if tolerated.",
        "Urine output via indwelling catheter; diuretics are usually required in this pathway — these patients tend to retain fluid and can become very oedematous.",
      ]},
      { heading: "Drugs & anticoagulation", bullets: [
        "Prophylactic low-dose heparin often used to aid perfusion down the coronaries: 10 units/kg/hr commenced when clotting screen is within acceptable limits and there is no obvious bleeding; APTT checked not to aim for a desired level but to prevent over-anticoagulation.",
        "Aspirin may be commenced when tolerating feeds; heparin discontinued once the 2nd dose of aspirin is given.",
        "Antibiotics as per routine cardiac prophylaxis.",
      ]},
    ],
    watchFor: ["ST-segment elevation / changes — possible myocardial ischaemia from re-implanted coronaries; be prepared for emergency chest opening", "Bleeding from multiple suture lines — chest drainage every 15 minutes", "Sudden LV/LA distension from a fluid bolus — volume by infusion only in this pathway (not bolus)", "Falling ionised calcium with citrated blood transfusion"],
    source: "ICU Cardiac Information Folder — 16 Arterial switch procedure (lines 712–744); SpO2 target from 04 oxygen saturation targets. LAP unit (mmHg) confirmed per MSD Manual, Normal Pressures in the Heart and Great Vessels, and Front Pediatr 2023.",
  },
  {
    key: "late-tga",
    name: "Late TGA — Stage 1",
    short: "Pre-switch PA band ± MBTS",
    spo2: "75–85%",
    accent: "#EA580C",
    intro: "INCOMPLETE PATHWAY (folder stub — only 3 bullets in the source; no fluids, ventilation or anticoagulation guidance). Infants presenting late with TGA cannot undergo the arterial switch without planned cardiac ECMO due to inadequate LV function, so they undergo a staged switch. Stage 1 is a PA band (putting a fixed workload on the LV to 'train' it to pump systemically) and usually an MBTS to provide adequate pulmonary blood flow because of the band; they proceed to the ASO at a later point. Manage with the PA-band + BT-shunt pathways and consultant direction.",
    sections: [
      { heading: "Targets & monitoring", bullets: [
        "Post-operative saturations expected between 75–85%.",
      ]},
      { heading: "Specific care", bullets: [
        "After stage 1 these children are very sick — the PA band induces acute LV dysfunction, so they usually require significant inotropic support and take some time to adjust to this.",
      ]},
      { heading: "Drugs & anticoagulation", bullets: [
        "Significant inotropic support is usually required.",
      ]},
    ],
    watchFor: ["Acute LV dysfunction induced by the PA band — significant inotropic support usually required"],
    source: "ICU Cardiac Information Folder — 17 Late presentation TGA stage 1 (lines 745–748).",
  },
  {
    key: "ross",
    name: "Ross Procedure",
    short: "Pulmonary autograft for aortic valve",
    spo2: "Normal >95%",
    accent: "#65A30D",
    intro: "In the Ross procedure the patient's damaged aortic valve is replaced by their own pulmonary valve, and the pulmonary valve is replaced with a donor homograft valve, on CPB via median sternotomy. Advantages over a mechanical valve are growth potential (avoiding repeated replacement) and, more importantly, no long-term anticoagulation — these children just require aspirin for a year after surgery. Its post-op care is the shared care following surgery for relief of aortic stenosis.",
    sections: [
      { heading: "Targets & monitoring", bullets: [
        "Blood gases kept within normal limits; ventilation required in the immediate post-op period, weaning when warm and cardiovascularly stable.",
        "Observe the ECG for coronary ischaemia (ST elevation) — re-implantation of coronary arteries into the new aortic valve may cause local oedema and reduced blood flow; take a rhythm strip on return from theatre and place it in the notes; report any doubt regarding coronary perfusion to the intensivist and cardiac surgeon immediately.",
        "Pacing wires should be connected to a pacing box on return — heart block can occur (surgical proximity to conduction tissue).",
        "Continuous arterial pressure monitoring is necessary; adequate diastolic pressure maintained to ensure adequate coronary perfusion.",
        "Continuous core/peripheral temperature monitoring to observe the temperature gradient and assess circulation, especially when weaning inotropes.",
        "Bleeding can be a problem due to multiple suture lines — drains measured and manipulated every 15 minutes, fluid not allowed to collect in the tubing; watch ionised calcium carefully when large volumes of colloid are transfused.",
        "Pupil size and reaction checked on return until the child has woken and moved all limbs appropriately.",
      ]},
      { heading: "Specific care", bullets: [
        "Hypertension following relief of supravalvular and subvalvular stenosis will require treatment — particularly after supravalvular relief, as aortic suture lines are subjected to systemic pressure and if untreated may lead to excessive bleeding.",
        "Adequate analgesia/sedation helps reduce hypertension; early extubation should be considered to lessen irritability.",
        "Inotropic support is often necessary (usually some ventricular dysfunction pre-operatively); milrinone is used to reduce right and left ventricular afterload.",
      ]},
      { heading: "Fluids & feeding", bullets: [
        "Fluids restricted: initially 1 ml/kg/hr increasing daily as for bypass surgery.",
        "Feeds can be commenced on the first post-op evening depending on weaning of ventilation.",
        "Electrolytes within normal limits with supplementation as needed; potassium, sodium and ionised calcium monitored with each blood gas.",
        "Diuretic therapy is usually necessary in this pathway; urine output monitored hourly via an indwelling catheter.",
      ]},
      { heading: "Drugs & anticoagulation", bullets: [
        "No long-term anticoagulation is necessary; aspirin for 1 year after surgery.",
        "Anticoagulation following the Ross procedure is not necessary due to use of a non-mechanical valve.",
        "Antibiotics as for routine cardiac prophylaxis.",
      ]},
      { heading: "Analgesia & sedation", bullets: [
        "Analgesia with an opiate infusion.",
        "If extubation is planned, midazolam will not normally be needed and chloral may be sufficient for anxiety (folder legacy sedation — no HL24e entry; only if locally prescribed); if bleeding is a problem or extubation is not intended, some sedation may be required.",
      ]},
    ],
    watchFor: ["ST elevation on ECG — possible coronary ischaemia; report immediately to intensivist and cardiac surgeon", "Hypertension — excessive bleeding risk at aortic suture lines under systemic pressure", "Heart block — pacing wires connected to a pacing box", "Bleeding from multiple suture lines — drains every 15 minutes"],
    source: "ICU Cardiac Information Folder — 18 Ross procedure and post-op care following surgery for relief of aortic stenosis (lines 749–752, 757–785); SpO2 target from 04 oxygen saturation targets.",
  },
  {
    key: "ross-konno",
    name: "Ross–Konno Procedure",
    short: "Ross with LVOT widening",
    spo2: "Normal >95%",
    accent: "#4D7C0F",
    intro: "The Ross–Konno procedure is performed when the degree of stenosis extends to aortic valve annulus hypoplasia and aortic root replacement is required. Surgery is through a median sternotomy on bypass: after the aortic root is excised, an incision is extended into the ventricular septum and a patch is sutured into place to widen the outflow tract, and the pulmonary autograft is sutured in position. Its post-op care is the shared care following surgery for relief of aortic stenosis (from section 18).",
    sections: [
      { heading: "Targets & monitoring", bullets: [
        "Blood gases kept within normal limits; ventilation required in the immediate post-op period, weaning when warm and cardiovascularly stable.",
        "Observe the ECG for coronary ischaemia (ST elevation) — re-implantation of coronary arteries into the new aortic valve may cause local oedema and reduced blood flow; take a rhythm strip on return from theatre and place it in the notes; report any doubt regarding coronary perfusion to the intensivist and cardiac surgeon immediately.",
        "Pacing wires should be connected to a pacing box on return — heart block can occur following the Konno procedure due to surgical proximity to conduction tissue.",
        "Continuous arterial pressure monitoring is necessary; adequate diastolic pressure maintained to ensure adequate coronary perfusion.",
        "Continuous core/peripheral temperature monitoring to observe the temperature gradient and assess circulation, especially when weaning inotropes.",
        "Bleeding can be a problem due to multiple suture lines — drains measured and manipulated every 15 minutes, fluid not allowed to collect in the tubing; watch ionised calcium carefully when large volumes of colloid are transfused.",
        "Pupil size and reaction checked on return until the child has woken and moved all limbs appropriately.",
      ]},
      { heading: "Specific care", bullets: [
        "Hypertension following relief of supravalvular and subvalvular stenosis will require treatment — particularly after supravalvular relief, as aortic suture lines are subjected to systemic pressure and if untreated may lead to excessive bleeding.",
        "Adequate analgesia/sedation helps reduce hypertension; early extubation should be considered to lessen irritability.",
        "Inotropic support is often necessary following the Ross and Konno procedure (usually some ventricular dysfunction pre-operatively); milrinone is used to reduce right and left ventricular afterload.",
      ]},
      { heading: "Fluids & feeding", bullets: [
        "Fluids restricted: initially 1 ml/kg/hr increasing daily as for bypass surgery.",
        "Feeds can be commenced on the first post-op evening depending on weaning of ventilation.",
        "Electrolytes within normal limits with supplementation as needed; potassium, sodium and ionised calcium monitored with each blood gas.",
        "Diuretic therapy is usually necessary in this pathway; urine output monitored hourly via an indwelling catheter.",
      ]},
      { heading: "Drugs & anticoagulation", bullets: [
        "Anticoagulation following the Ross and Konno procedure is not necessary due to use of a non-mechanical valve. (Folder is silent on aspirin here while the Ross pathway states aspirin for 1 year — confirm aspirin plan with the surgical team; do not assume either way.)",
        "Antibiotics as for routine cardiac prophylaxis.",
      ]},
      { heading: "Analgesia & sedation", bullets: [
        "Analgesia with an opiate infusion.",
        "If extubation is planned, midazolam will not normally be needed and chloral may be sufficient for anxiety (folder legacy sedation — no HL24e entry; only if locally prescribed); if bleeding is a problem or extubation is not intended, some sedation may be required.",
      ]},
    ],
    watchFor: ["ST elevation on ECG — possible coronary ischaemia; report immediately to intensivist and cardiac surgeon", "Hypertension — excessive bleeding risk at aortic suture lines under systemic pressure", "Heart block — pacing wires connected to a pacing box", "Bleeding from multiple suture lines — drains every 15 minutes"],
    source: "ICU Cardiac Information Folder — 19 Ross-Konno procedure (lines 753–756) with shared post-op care from 18 (lines 757–785); SpO2 target from 04 oxygen saturation targets (Ross procedure).",
  },
  {
    key: "mech-avr",
    name: "Mechanical AVR",
    short: "Mechanical aortic valve replacement",
    spo2: "Normal >95%",
    accent: "#92400E",
    intro: "Post-op care following insertion of a mechanical aortic valve includes commencement of therapeutic anticoagulation therapy that is continued throughout life.",
    sections: [
      { heading: "Targets & monitoring", bullets: [
        "Clotting screen sent as soon as possible on return from theatre.",
        "Clotting checked 4–6 hours following commencement of the heparin infusion and after any change, until the APTT is in the therapeutic range 60–80 seconds.",
        "Daily blood test for INR, taken at the same time each day; a warfarin prescription sheet is used so responses to varying doses can be monitored.",
        "INR TARGET: the folder states NO target and neither HL24e (warfarin goal 2–3 or 2.5–3.5 by indication, no mechanical-valve target) nor Nelson 22e (mechanical valves require anticoagulation, no INR range) gives one — the target MUST come from the cardiology/surgical team for this valve/position and be written on the prescription chart. Do not chart a target from this pathway.",
      ]},
      { heading: "Drugs & anticoagulation", bullets: [
        "Follow the therapeutic heparin guidelines and commence a therapeutic heparin infusion; adjust the rate as per protocol to achieve the APTT range 60–80 seconds.",
        "Once chest drains have been removed and the patient is taking fluids orally, warfarin may be commenced depending on the INR result. Warfarin/heparin DOSES are not in the folder — prescribe from the formulary/local anticoagulation protocol (HL heparin infusion and warfarin entries), never from this card.",
        "Anticoagulation is for life and will impact on future lifestyle, particularly for female patients who may be considering getting pregnant — advice leaflets are available for patients who need long-term anticoagulation.",
      ]},
    ],
    watchFor: ["APTT outside the therapeutic range 60–80 seconds — adjust heparin rate as per protocol and recheck 4–6 hourly"],
    source: "ICU Cardiac Information Folder — 20 Mechanical aortic valve replacement (lines 786–790); SpO2 target from 04 oxygen saturation targets (post-op valve repair).",
  },
  {
    key: "norwood",
    name: "Norwood Stage 1 (HLHS)",
    short: "Norwood / Sano single-ventricle stage 1",
    spo2: "75–85% (folder table); Nelson pre-op balance 70–80%",
    accent: "#7C2D12",
    intro: "Stage 1 palliation for hypoplastic left heart syndrome (usually first week of life): neoaorta constructed from pulmonary artery + hypoplastic arch, atrial septectomy, and pulmonary blood flow via a modified BT shunt (Norwood) or RV-to-PA conduit (Sano). The folder contains NO Norwood pathway — this card is a sourced stub (Nelson 22e Ch.480.10/483), not a unit pathway; full post-op care follows the BT-shunt/single-ventricle principles plus consultant direction.",
    sections: [
      { heading: "Targets & monitoring", bullets: [
        "Balanced circulation is the goal: saturations 75–85% (folder SpO2 table). Nelson pre-op guidance: avoid supplemental oxygen and keep PaCO2 45–50 mmHg when systemic saturation is 70–80% to avoid pulmonary overcirculation stealing systemic flow.",
        "Overcirculation signs: high saturations with low diastolic BP, rising lactate, metabolic acidosis, oliguria — systemic perfusion is being stolen.",
        "Undercirculation/shunt problem: saturations <70% — investigate shunt patency urgently (see BT-shunt pathway).",
        "Continuous ECG, arterial line, CVP, NIRS cerebral/renal monitoring where available (Nelson post-op principles).",
      ]},
      { heading: "Specific care", bullets: [
        "Chest often left open initially — follow open-chest care.",
        "Inotropic support and afterload reduction (milrinone) commonly required; LCOS risk is high after stage 1 — see LCOS card.",
        "Interstage period (stage 1 to Glenn) carries the highest mortality — home monitoring of saturations/weight with red-flag escalation reduces it (Nelson Ch.483); discharge only into a formal interstage programme.",
      ]},
      { heading: "Drugs & anticoagulation", bullets: [
        "Pre-op duct patency: PGE1 0.05–0.1 mcg/kg/min (Nelson) — note the unit syringe/start-rate labelling on the PGE1 calculator.",
        "Anticoagulation/antiplatelet regimen per surgical team (folder BT-shunt practice: heparin 10 units/kg/hr then aspirin — folder-derived, dose of aspirin unstated).",
      ]},
    ],
    watchFor: ["Pulmonary overcirculation stealing systemic flow — high sats, low diastolic, rising lactate", "Saturations <70% — possible shunt thrombosis", "LCOS / necrotising enterocolitis in the interstage period"],
    source: "Nelson Textbook of Pediatrics 22e Ch.480.10 (Norwood/Sano, PGE1, balance targets) + Ch.483 (post-op/interstage); SpO2 75–85% from folder table. Folder has no Norwood pathway — stub, verify with local protocol.",
  },
  {
    key: "truncus",
    name: "Truncus Arteriosus Repair",
    short: "Truncus arteriosus repair",
    spo2: "Normal (post-op)",
    accent: "#7E22CE",
    intro: "Truncus arteriosus is a common arterial trunk supplying both systemic and pulmonary circulations (3 types by pulmonary artery origin); when PVR falls, blood flows preferentially to the lungs, causing heart failure and unrestricted pulmonary blood flow. Surgery in the first few weeks of life on CPB via median sternotomy disconnects the pulmonary branches from the trunk, inserts a valved conduit between the RV and pulmonary arteries (Rastelli procedure) and closes the VSD. DiGeorge syndrome is commonly associated; conduit replacement will be needed as the child grows.",
    sections: [
      { heading: "Targets & monitoring", bullets: [
        "Pre-op: unrestricted pulmonary blood flow — caution with oxygen, a mixer should be in the bed space; an oxygen/air mixer is used for hand ventilation (folder practice).",
        "Pre-op: if ventilated, FiO2 is 21%. High saturations (high pulmonary blood flow) usually occur at the expense of systemic blood flow.",
        "Pre-op: if saturations are high with signs of poor systemic perfusion (low BP, low diastolic BP, rising lactate, metabolic acidosis), CO2 may be kept on the higher side to obtain lower pH — causing some pulmonary vasoconstriction and reducing pulmonary blood flow (not a long-term solution).",
        "Post-op: oxygen saturation target levels should be normal.",
        "Low cardiac output is a potential problem (heart failure, and ventriculotomy for VSD closure); a high CVP may be required due to a noncompliant right ventricle; inotropic support is usually required in this pathway; continual core/peripheral temperature monitoring.",
        "Continuous ECG monitoring is essential — rhythm strip on return from theatre placed in the notes; patient connected to a pacing box (RBBB, JET and complete heart block can occur).",
        "Bleeding may be a problem — chest drains kept clear and measured every 15 minutes; clotting profile checked on return from theatre.",
        "A PD catheter is often placed in the source centre; significant losses can occur if CVP is kept high — drainage measured hourly.",
        "Pupil size and reaction checked on return until the child has woken and moved all limbs appropriately.",
        "Potassium, sodium and ionised calcium monitored with each blood gas; electrolytes within normal limits with supplementation as needed.",
      ]},
      { heading: "Ventilation & gases", bullets: [
        "Pulmonary hypertension is a post-op problem requiring hyperventilation techniques and sildenafil — follow specific pulmonary hypertension care.",
        "Ventilation pressures kept as low as possible to help reduce right ventricular afterload.",
        "Milrinone is used to reduce right ventricular afterload.",
      ]},
      { heading: "Specific care", bullets: [
        "The chest is often left open — follow specific care for a patient with an open chest.",
      ]},
      { heading: "Fluids & feeding", bullets: [
        "Fluids restricted to 1 ml/kg/hr initially, increasing each day according to bypass regime.",
        "Small amount of feed may be introduced on the first post-operative evening.",
        "Folder practice after arch manipulation surgery: enteral feeding via nasogastric tube (aspiration risk with oral bottle feeding); if an NG tube is pulled out, replace it — confirm feeding route with your surgical/speech team.",
        "Diuretic therapy is necessary to reduce post-bypass fluid accumulation and alleviate heart failure; urine output monitored hourly via an indwelling catheter.",
      ]},
      { heading: "Drugs & anticoagulation", bullets: [
        "Prophylactic low-dose heparin is necessary due to the valved conduit: clotting profile checked on return; heparin 10 units/kg/hr commenced when any deranged clotting is controlled and the patient is not bleeding.",
        "Aspirin may commence once feeding is established; heparin discontinued once the 2nd dose of aspirin is given.",
        "Antibiotic therapy as for routine cardiac prophylaxis.",
      ]},
      { heading: "Analgesia & sedation", bullets: [
        "Analgesia with a fentanyl infusion, as pulmonary hypertension may be present; sedation with midazolam is usually necessary; regular paracetamol given.",
      ]},
    ],
    watchFor: ["Pulmonary hypertension post-op", "Low cardiac output with noncompliant RV needing high CVP", "RBBB, JET and complete heart block — connected to a pacing box", "Bleeding — chest drains measured every 15 minutes", "Pre-op high saturations at the expense of systemic perfusion (low BP, low diastolic BP, rising lactate, metabolic acidosis)"],
    source: "ICU Cardiac Information Folder — 21 Truncus arteriosus repair (lines 791–825).",
  },
  {
    key: "iaa",
    name: "Interrupted Aortic Arch",
    short: "Interrupted aortic arch (IAA) repair",
    spo2: "Normal post-op; pre-op 80–90% acceptable",
    accent: "#991B1B",
    intro: "Interrupted aortic arch is an interruption in the continuity of the aorta — Type A between the left subclavian artery and the duct, Type B between the left common carotid and left subclavian artery (most common), Type C between the innominate artery and the left common carotid (least common). Blood flow to the systemic circulation is maintained only via a PDA; a VSD is normally present and there is an association with DiGeorge syndrome. Once the PDA closes the infant becomes unwell and needs prostin to re-open the duct; surgery is delayed until the infant's condition improves after resuscitation.",
    sections: [
      { heading: "Targets & monitoring", bullets: [
        "Pre-op prostin infusion is vital to maintain duct patency and systemic perfusion: dose can vary from 5 nanograms/kg/min to 100 nanograms/kg/min; IV line patency is extremely important — 2 peripheral lines or a central line are needed.",
        "Pre-op saturations of 80–90% are acceptable; oxygen used with caution and an oxygen/air mixer used for hand ventilation — balance pulmonary and systemic circulation to prevent excess flow to the lungs at the expense of systemic circulation.",
        "Pre-op: metabolic acidosis is usually present from poor systemic perfusion and requires treatment; blood gases taken frequently; echocardiogram will ascertain duct width and flow.",
        "Pre-op: observe the abdomen (reduced gut perfusion can lead to NEC) — abdominal girth 3-hourly or with other cares; report any blood in stools and seek surgical opinion; rising lactate can warn of NEC; trophic enteral feeds started cautiously, problems discussed with the intensivist.",
        "Pre-op: observe movements and pupil reaction (neurological impairment can occur); head ultrasound commonly performed; monitor urea, electrolytes and urine volumes for possible renal impairment; hepatic impairment can cause coagulation problems requiring clotting factors.",
        "Pre-op: if not already done, send blood for chromosome analysis to check for DiGeorge.",
        "Post-op: saturations should be normal; ventilation optimised to keep blood gases within normal limits.",
        "Post-op: there may be two arterial lines (upper and lower limb) — if not, check manually with a cuff; record an upper and lower limb BP post-operatively to ensure there is not a large gradient between the two.",
        "Post-op: use 5-lead ECG with ST-segment mapping monitoring.",
        "Post-op: inotropic support is needed, especially if intensive resuscitation was required pre-op; continual core and peripheral temperatures monitored — take care weaning inotropes if the core/peripheral temperature gap is increasing.",
        "Post-op: milrinone is used to reduce right ventricular afterload, normally continued until all inotropes are stopped and the infant is extubated.",
        "Post-op: pupil size and reaction monitored on return until the infant has woken and moved all limbs appropriately.",
        "Post-op: potassium, sodium and ionised calcium checked with each gas, supplementation as necessary; regular calcium supplementation will be required if DiGeorge syndrome is present.",
      ]},
      { heading: "Ventilation & gases", bullets: [
        "Post-op pulmonary hypertension may occur due to increased pulmonary blood flow — treat as for pulmonary hypertension, with blood gas manipulation and nitric oxide.",
      ]},
      { heading: "Specific care", bullets: [
        "Surgery is via median sternotomy on bypass with deep hypothermic circulatory arrest; continuity of the arch is achieved and the VSD is closed.",
        "The chest is often left open — all care for a patient with an open chest is required.",
        "Bleeding can be a problem due to multiple suture lines exposed to systemic pressure — drains measured and cleared every 15 minutes initially, fluid not allowed to collect in the tubing.",
        "Confirmation for DiGeorge syndrome is not normally done by this time — irradiated blood only should be given, and this can take longer.",
      ]},
      { heading: "Fluids & feeding", bullets: [
        "Fluids follow standard post-bypass regime; feeding may be delayed until the following day as gut perfusion may have been further compromised with bypass; monitor for signs of NEC — it may be necessary to commence TPN.",
        "Folder practice after arch manipulation surgery: enteral feeding via nasogastric tube (aspiration risk with oral bottle feeding); if an NG tube is pulled out, replace it — confirm feeding route with your surgical/speech team.",
        "Diuretic therapy is usually required in this pathway; a negative fluid balance is desirable; urine output monitored hourly via an indwelling catheter.",
      ]},
      { heading: "Drugs & anticoagulation", bullets: [
        "Antibiotics as for routine cardiac prophylaxis.",
      ]},
      { heading: "Analgesia & sedation", bullets: [
        "Analgesia usually with fentanyl, as some degree of pulmonary hypertension may be present; regular paracetamol given; some sedation is normally required, especially if the chest has been left open.",
      ]},
    ],
    watchFor: ["Duct closure — prostin 5–100 nanograms/kg/min is vital; loss of IV access risks systemic perfusion", "NEC — abdominal distension, blood in stools, rising lactate", "Large upper- vs lower-limb BP gradient post-op", "Bleeding from multiple suture lines under systemic pressure — drains every 15 minutes", "DiGeorge unconfirmed — irradiated blood only"],
    source: "ICU Cardiac Information Folder — 22 Interrupted aortic arch (lines 826–875).",
  },
];
