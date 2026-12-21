/**
 * Study & Learning hub — topic content.
 *
 * TRACEABILITY (lesion topics): every lesion topic below is built ONLY
 * from the matching entry in constants/lesionPathways.ts (LESIONS):
 *   - pathophysiology / keyPoints are derived from that entry's `intro`
 *     and `watchFor`
 *   - carePoints are that entry's `sections` bullets, flattened in order
 *   - spo2Target is that entry's `spo2` field, verbatim
 *   - reference is that entry's `source` field, verbatim
 * No dose, number or fact has been added that is not in the source entry.
 * The first three topics (ASD/VSD/TOF) are hand-written; the remaining
 * lesions are assembled by `lesionTopic()` below from the same data.
 *
 * TRACEABILITY (JCI topics): the patient-safety topics further down are
 * built ONLY from the user's own copy of the JCI Accreditation
 * Standards for Hospitals, 8th edition (effective 1 January 2025) —
 * the free standards-only list JCI distributes on its own domain, and
 * the manual's Summary of Changes. Per the user's instruction, the
 * official standard STATEMENTS are quoted verbatim (each with its
 * code and the source line) so readers can see these are JCI's real
 * standards; goal/chapter titles are also the official wording. All
 * explanations, teaching points, examples and checklists around the
 * quotes are our own words. PROVENANCE LIMIT (audit 2026-12-12 F-19):
 * only the quoted standard statements and titles are verified verbatim
 * against the free standards-only list. Some operational teaching
 * details (e.g. annual-review / data-collection / second-time-out
 * points) summarise changes described in JCI's public Summary of
 * Changes and general hospital practice; the app does NOT document a
 * source for each such detail and does not reproduce the paid
 * manual's intents or measurable elements. Do not present those
 * details as quoted JCI requirements — check the licensed manual /
 * local policy. Legal review of this provenance is still required
 * before Play Store production. Ligature artefacts of the PDF text layer
 * ("Te hospital") are restored to the printed wording ("The
 * hospital") in the quotes.
 */
import { LESIONS } from "./lesionPathways";

export type StudyDiagramKind =
  | "asd" | "vsd" | "tof"
  | "pda" | "pa-band" | "bt-shunt" | "coarctation" | "cavsd"
  | "glenn" | "fontan" | "tapvc" | "arterial-switch" | "late-tga"
  | "ross" | "ross-konno" | "mech-avr" | "truncus" | "iaa";

export interface StudyTopic {
  id: string;
  title: string;
  subtitle: string;
  diagram: StudyDiagramKind;
  pathophysiology: string[];
  keyPoints: string[];
  carePoints: string[];
  spo2Target: string;
  reference: string;
}

const BASE_TOPICS: StudyTopic[] = [
  {
    // Source entry: LESIONS key "asd" — "ASD Closure"
    id: "asd",
    title: "ASD Closure",
    subtitle: "Atrial septal defect closure",
    diagram: "asd",
    pathophysiology: [
      "An atrial septal defect is a hole in the atrial septum — secundum ASD (most common, around the foramen ovale) or primum ASD (low down, may involve a cleft in the mitral valve).",
      "The defect causes left-to-right shunting and too much pulmonary blood flow over time.",
    ],
    keyPoints: [
      "Many ASDs are closed with devices in the catheter lab; surgical closure is via midline sternotomy with CPB, by direct suture or a patch (in primum ASD the mitral cleft is repaired with sutures).",
      "Bypass time is usually short and the post-op period uneventful; patients can often be fast-tracked and usually return extubated.",
    ],
    carePoints: [
      "Routine monitoring of ECG, arterial pressure, CVP and peripheral temperature.",
      "Core temperature via the indwelling catheter; if not possible, a rectal thermometer probe until normothermic, then axilla temperatures.",
      "Chest drainage is usually minimal — routine care of chest drains.",
      "Some extra volume is often needed as the patient warms up.",
      "On return the child may already be extubated — oxygen therapy usually by facemask.",
      "If still intubated, weaning can commence early, usually when warm peripherally and no problems are apparent.",
      "Fluids initially restricted to 1 ml/kg/hr (bypass fluid regime); can often be liberalised early up to 2 ml/kg/hr on the first day.",
      "Oral fluids can begin a few hours post-extubation.",
      "Diuretics not normally necessary; urine output measured hourly via an indwelling catheter.",
      "Inotropes are rarely required.",
      "Antibiotic therapy as for routine cardiac prophylaxis.",
      "Analgesia with an opiate infusion, which may be converted to a PCA or NCA as appropriate.",
      "Regular paracetamol, IV or by mouth.",
      "Midazolam not routinely needed; small doses of chloral are sometimes necessary to settle an anxious child.",
    ],
    spo2Target: "Normal >95%",
    reference:
      "ICU Cardiac Information Folder — 09 ASD closure (lines 518–541); SpO2 target from 04 oxygen saturation targets.",
  },
  {
    // Source entry: LESIONS key "vsd" — "VSD Closure"
    id: "vsd",
    title: "VSD Closure",
    subtitle: "Ventricular septal defect closure",
    diagram: "vsd",
    pathophysiology: [
      "A ventricular septal defect is a hole in the septum between the two ventricles (muscular, perimembranous, or Swiss-cheese type).",
      "The defect causes left-to-right shunting, too much pulmonary blood flow and heart failure.",
    ],
    keyPoints: [
      "The VSD is closed predominantly with a patch via median sternotomy with CPB, commonly through a right atriotomy.",
      "Bypass time is usually short and recovery depends mainly on pulmonary hypertension or arrhythmias.",
      "Watch for: heart block, junctional rhythm or JET — pacing wires connected to a pacing box.",
      "Watch for: pulmonary hypertension / transient pulmonary hypertensive episodes, especially with suctioning.",
    ],
    carePoints: [
      "Post-op saturations should be normal (>95%); gases kept within normal limits.",
      "Arterial pressure monitoring used; continuous core/peripheral temperature gradient monitored.",
      "Pacing wires are usually placed in theatre and connected to a pacing box on arrival in ICU.",
      "Take a baseline ECG rhythm strip as soon as possible after arrival in ICU.",
      "Pupil size recorded on return from theatre and continued until the child has woken and moved all limbs appropriately.",
      "Bleeding is not normally a problem — routine care of chest drains.",
      "Patients normally intubated on return; weaning starts when warm and any acidosis corrected — delay occurs with pulmonary hypertension.",
      "For pulmonary hypertension: keep fairly sedated with good gases — PaO2 >100 mmHg and PaCO2 low normal 35–38 mmHg — to prevent episodes.",
      "Airway procedures (suctioning) often precipitate pulmonary hypertensive episodes — be careful, pre-sedate, and a bolus of muscle relaxant may be needed before the procedure.",
      "Heart block, junctional rhythm or JET is a potential problem due to oedema from suturing close to conduction tissue.",
      "If JET occurs, cooling to 35 degrees may be required for a couple of days until the oedema reduces and JET resolves.",
      "Fluids restricted following bypass regime.",
      "Feeds can be commenced during the first post-op evening depending on weaning of ventilation.",
      "Diuretics usually needed; urinary catheter placed in theatre, urine monitored hourly.",
      "An inotrope (usually milrinone) may be required; may be left in place until after extubation.",
      "Sildenafil may be commenced in the immediate post-operative period for pulmonary hypertension.",
      "Antibiotics as for routine cardiac prophylaxis.",
      "Analgesia with an opiate infusion (usually fentanyl).",
      "Midazolam may be required if ventilation is not to be weaned; paracetamol given regularly.",
    ],
    spo2Target: "Normal >95%",
    reference:
      "ICU Cardiac Information Folder — 10 VSD closure (lines 542–568); SpO2 target from 04 oxygen saturation targets.",
  },
  {
    // Source entry: LESIONS key "tof" — "Tetralogy of Fallot Repair"
    id: "tof",
    title: "Tetralogy of Fallot Repair",
    subtitle: "TOF correction",
    diagram: "tof",
    pathophysiology: [
      "Tetralogy of Fallot consists of a VSD (high in the septum), pulmonary stenosis, right ventricular hypertrophy and an overriding aorta.",
    ],
    keyPoints: [
      "Surgery relieves the pulmonary stenosis by resection of muscle or widening the RV outflow tract with a transannular patch, and closes the VSD (usually via right atriotomy, occasionally ventriculotomy), via median sternotomy on CPB; any previous BT shunt is taken down.",
      "Post-op recovery can be variable.",
      "Watch for: JET, junctional rhythm and right bundle branch block.",
      "Watch for: pleural effusions and ascites from high CVP — desaturation needs chest X-ray.",
      "Watch for: poorly compliant stiff right ventricle needing higher CVP.",
    ],
    carePoints: [
      "Post-op saturations should be normal (>95%); blood gases kept within normal limits.",
      "The right ventricle is hypertrophied, stiff and poorly contractile (impaired diastolic function) — a higher than normal CVP is usually necessary; maintaining a higher CVP (from filling) will force blood through a stiff RV. No absolute CVP guideline — depend on the child and the anaesthetist handover.",
      "Continuous core/peripheral temperature gradient monitored.",
      "Patient connected to a pacing box on return from theatre; ECG continuously monitored; baseline rhythm strip on return and with any changes; low threshold for a 12-lead ECG.",
      "Pupil size and reaction checked on return until the child has woken and moved all limbs appropriately.",
      "Potassium, sodium and ionised calcium checked with each blood gas; electrolytes kept within normal limits with supplementation as needed.",
      "Ventilation continued until cardiovascularly stable enough to wean; positive pressure ventilation increases RV afterload, so early weaning and extubation is advisable, but not always possible.",
      "Inotropic support is nearly always necessary in the early post-op period.",
      "Milrinone (phosphodiesterase inhibitor) reduces PVR, improves RV afterload and aids diastolic dysfunction of a stiff ventricle; with a transannular patch the pulmonary valve is incompetent and reducing PVR reduces regurgitation — milrinone is normally left on until after extubation.",
      "Tachyarrhythmias, especially JET, also junctional rhythm and right bundle branch block, may occur.",
      "Cooling the child to 35 degrees for a couple of days will reduce heart rate and achieve better stability in JET; paralysis is needed to prevent shivering.",
      "Due to the high CVP required, pleural effusions and ascites may occur; investigate desaturation episodes with chest X-ray — further drain insertion may be necessary.",
      "Fluids restricted as per bypass regime.",
      "Feeds can commence on the first post-op evening, as tolerated.",
      "Diuretic therapy is necessary to maintain good urine output; urine via indwelling catheter, fluid balance monitored hourly.",
      "Antibiotics as per routine cardiac prophylaxis.",
      "Ensure adequate analgesia and sedation; prevent pyrexia by regular paracetamol.",
    ],
    spo2Target: "Normal >95%",
    reference:
      "ICU Cardiac Information Folder — 12 Tetralogy of Fallot correction (lines 592–615); SpO2 target from 04 oxygen saturation targets.",
  },
];

/* ------------------------------------------------------------------ */
/* Remaining lesion topics — assembled from LESIONS data               */
/*                                                                     */
/* pathophysiology and keyPoints below are hand-derived ONLY from the  */
/* matching entry's `intro` and `watchFor`. carePoints are the         */
/* entry's own `sections` bullets, flattened in order, so nothing is   */
/* added and nothing is lost. spo2Target and reference are the         */
/* entry's `spo2` and `source` fields, verbatim.                       */
/* ------------------------------------------------------------------ */

function lesionTopic(
  key: string,
  pathophysiology: string[],
  keyPoints: string[],
): StudyTopic {
  const entry = LESIONS.find((l) => l.key === key);
  if (!entry) throw new Error(`studyTopics: missing LESIONS entry "${key}"`);
  return {
    id: entry.key,
    title: entry.name,
    subtitle: entry.short,
    diagram: entry.key as StudyDiagramKind,
    pathophysiology,
    keyPoints: [
      "General guidance: the care points in this topic are PeadsCal's own general guidance, with Nelson 22e and Harriet Lane 24e as reference texts and specialist clinical review still pending. They give no drug doses, fluid rates or timed routines — orders come from the operating team and your local protocol.",
      "Study summaries: the pathophysiology and key points in this topic are earlier study summaries that have not yet had specialist review or a line-by-line textbook check. Confirm any figure in them against your local protocol and the operating team before acting.",
      ...keyPoints,
      ...entry.watchFor.map((w) => `Watch for: ${w}`),
    ],
    carePoints: entry.sections.flatMap((s) => s.bullets),
    spo2Target: entry.spo2,
    reference: entry.source,
  };
}

const GENERATED_LESION_TOPICS: StudyTopic[] = [
  lesionTopic(
    "pda",
    [
      "The ductus arteriosus is a normal fetal vessel between the aorta and the pulmonary artery; when it remains open after birth it may need surgical closure.",
      "Ligation is commonly performed in premature infants and older infants, and in children having other corrective cardiac surgery.",
    ],
    [
      "When done alone, ligation is via a left thoracotomy without bypass.",
      "Premature infants from neonatal units are usually transferred back when stable, usually after a couple of hours.",
    ],
  ),
  lesionTopic(
    "pa-band",
    [
      "Pulmonary artery banding is a palliative procedure that narrows the pulmonary artery to protect the lungs from high blood flow or pressures until corrective surgery can be done.",
      "It is also used to prepare for further surgery (for example late-diagnosis TGA) and in complex congenital heart disease, often single-ventricle physiology.",
    ],
    [
      "Two groups: low risk (e.g. large VSD) and high risk (complex / single ventricle) — determine the group early for nurse allocation; in the high-risk group the first 24 hours are very critical.",
      "Band too loose: saturations remain high (high 80s and 90s) — usually far more dangerous than too tight.",
      "Band too tight: saturations less than 75%.",
    ],
  ),
  lesionTopic(
    "bt-shunt",
    [
      "A modified Blalock–Taussig shunt is a surgical connection between the systemic and pulmonary circulations that increases blood flow to the lungs where pulmonary blood flow is inadequate (for example Tetralogy of Fallot or complex congenital heart disease / single-ventricle physiology).",
      "It is palliative, awaiting definitive surgery, or part of stage 1 surgery; surgery is via a right or left thoracotomy, usually without CPB, most commonly a Gore-Tex graft between the innominate artery and the right pulmonary artery — the most common shunt size is 3.5 mm.",
    ],
    [
      "Pulmonary blood flow through the shunt depends on the systemic driving pressure, the shunt size, and the vascular resistance at the pulmonary end — saturations vary as these change.",
      "Two groups: low risk (e.g. simple TOF) and high risk (complex / single ventricle) — senior nursing staff must be allocated to high-risk children or closely supervise.",
    ],
  ),
  lesionTopic(
    "coarctation",
    [
      "Coarctation of the aorta is a narrowing of an area of the aorta, pre- or post-ductal; in the neonate it is usually pre-ductal and the systemic circulation is maintained by retrograde flow through the duct, so prostin is required pre-operatively to maintain duct patency.",
      "Surgery is without cardiopulmonary bypass via a left thoracotomy — either end-to-end anastomosis or subclavian flap repair. Older children are usually not duct-dependent and repair is elective for them.",
    ],
    [
      "Record a 4-limb blood pressure on return from theatre.",
      "After a subclavian flap repair the flap is made from the LEFT subclavian artery, so left-arm pulses may be diminished or absent and left-arm BP reads lower — do not rely on the left arm for BP.",
      "Systemic hypertension is expected post-op (particularly severe in older children) and must be treated aggressively to protect the aortic suture lines.",
    ],
  ),
  lesionTopic(
    "cavsd",
    [
      "Complete atrioventricular septal defect consists of an ASD, a VSD and usually a common AV valve (with clefts in the AV valve leaflets; a straddling AV valve is a different, additional anatomical finding when present, not a synonym for the common valve), with left-to-right shunting at atrial and ventricular level substantially increasing pulmonary blood flow and risking early pulmonary hypertension.",
      "It is commonly found in Trisomy 21. Surgery on CPB via median sternotomy closes the ASD and VSD and repairs the AV valves; any previous PA band is removed.",
    ],
    [
      "Competence of the left AV valve is the most important factor in how well these children do — left AV (mitral) valve regurgitation leads to congestive heart failure.",
      "Pulmonary hypertension is the most common problem and can make weaning difficult.",
    ],
  ),
  lesionTopic(
    "glenn",
    [
      "In a bi-directional Glenn (cavo-pulmonary) anastomosis the SVC is transected and anastomosed end-to-side to the undivided right pulmonary artery, so upper-body venous blood flows to both lungs (that is what makes it bidirectional; end-to-end to a divided RPA is the classic Glenn).",
      "This improves blood flow to the lungs, takes volume load off the single ventricle and prepares for the Fontan circulation. It is stage 2 for functional single-ventricle children and is performed via median sternotomy on CPB.",
    ],
    [
      "SVC-to-lung flow is passive and gravity aids it — sit the patient up as much as possible from return from theatre.",
      "Any neck lines reflect pulmonary artery pressure and must be labelled as such — small air bubbles given down this line go straight to the lungs (air embolus).",
    ],
  ),
  lesionTopic(
    "fontan",
    [
      "The TCPC (Fontan) creates separation of the systemic and pulmonary circulations in functional single ventricle and is the final (usually third-stage) surgery: the IVC is connected to the pulmonary artery via a conduit so all venous blood goes directly to the pulmonary circulation and the single ventricle acts only as the systemic pumping chamber.",
      "A small fenestration is sometimes (selectively, not always) made in the conduit as a 'blow-off valve' if pulmonary pressures rise acutely; whether and when it is later closed in the catheter lab varies with the child and centre. SpO2 targets after Fontan are therefore conditional on fenestration and pressures, not a single absolute number.",
    ],
    [
      "CVP is kept at a higher than normal level to drive blood forward to the lungs; if CVP falls or PVR rises, flow through the conduit and saturations fall.",
      "Positive pressure ventilation impairs flow through the conduit, so the lowest possible mean airway pressures and early extubation are preferred.",
    ],
  ),
  lesionTopic(
    "tapvc",
    [
      "In TAPVC the pulmonary veins drain abnormally into the systemic venous system instead of the left atrium (supracardiac, intracardiac, infracardiac or mixed types), with mixing through an ASD or PFO.",
      "Obstruction causes pulmonary venous hypertension and very severe pulmonary oedema. Neonatal surgery reconnects the pulmonary veins to the left atrium and closes the ASD, on CPB often with circulatory arrest, via median sternotomy.",
    ],
    [
      "Inotropic support is usually necessary (source-unit practice) — low cardiac output from a small left heart with reduced compliance and reduced stroke volume.",
      "A left atrial monitoring line is often placed during surgery (centre-dependent) and LAP, when monitored, is carefully managed.",
      "The chest may be left open in some centres/cases — if so, follow specific care for a patient with an open chest.",
    ],
  ),
  lesionTopic(
    "arterial-switch",
    [
      "The arterial switch procedure is performed for transposition of the great arteries, usually in the early neonatal period before the left ventricle thins and loses the ability to support the systemic circulation.",
      "Post-op problems include those of CPB with circulatory arrest, and specifically poor LV function and potentially reduced myocardial perfusion from impaired flow through the re-implanted coronary arteries.",
    ],
    [
      "Volume is given by infusion, NEVER as a bolus — the LV is very poorly compliant and a bolus can suddenly distend the LV and LA and severely impair cardiac output.",
      "LAP target is usually <12 mmHg in the source practice; where an LA pressure line is in place (centre-dependent) it is watched closely when giving volume.",
      "Changes in the ST segment may indicate myocardial ischaemia — ST-segment monitoring is used in the source practice, and the team must be prepared for emergency chest opening if there is any doubt about coronary blood flow.",
      "A peritoneal dialysis (PD) catheter is inserted in theatre in some centres (source-unit practice, not universal) in case it is required.",
    ],
  ),
  lesionTopic(
    "late-tga",
    [
      "Infants presenting late with TGA may have an LV that has lost mass/function for systemic work; whether a primary arterial switch is possible depends on age, LV mass and function, anatomy and centre experience — some centres use a staged switch, others proceed with support strategies including planned ECMO in selected cases.",
      "Stage 1 is a PA band — putting a fixed workload on the LV to 'train' it to pump systemically — and usually an MBTS to provide adequate pulmonary blood flow because of the band; they proceed to the arterial switch at a later point.",
    ],
    [
      "No numeric post-operative saturation target for late-TGA staging is stated in Nelson 22e or Harriet Lane 24e text searched — the target is set by the operating team for that child.",
      "After stage 1 these children are very sick — the PA band induces acute LV dysfunction and they take some time to adjust.",
    ],
  ),
  lesionTopic(
    "ross",
    [
      "In the Ross procedure the patient's damaged aortic valve is replaced by their own pulmonary valve, and the pulmonary valve is replaced with a donor homograft valve, on CPB via median sternotomy.",
      "Advantages over a mechanical valve are growth potential (avoiding repeated replacement) and, more importantly, no long-term anticoagulation — antiplatelet therapy is usually aspirin for a limited period — commonly 3–6 months, with some centres continuing up to a year; follow the operating centre's protocol.",
    ],
    [
      "Observe the ECG for coronary ischaemia (ST elevation) — the coronary arteries are re-implanted into the new aortic valve and local oedema may reduce blood flow; report any doubt immediately.",
      "Hypertension after relief of stenosis must be treated — aortic suture lines are subjected to systemic pressure and untreated hypertension may lead to excessive bleeding.",
    ],
  ),
  lesionTopic(
    "ross-konno",
    [
      "The Ross–Konno procedure is performed when the degree of stenosis extends to aortic valve annulus hypoplasia and aortic root replacement is required.",
      "Through a median sternotomy on bypass, the aortic root is excised, an incision is extended into the ventricular septum and a patch is sutured into place to widen the outflow tract, and the pulmonary autograft is sutured in position. Post-op care is the shared care following surgery for relief of aortic stenosis.",
    ],
    [
      "Heart block can occur following the Konno procedure due to surgical proximity to conduction tissue — pacing wires should be connected to a pacing box on return.",
      "Observe the ECG for coronary ischaemia (ST elevation) and report any doubt regarding coronary perfusion immediately.",
    ],
  ),
  lesionTopic(
    "mech-avr",
    [
      "A mechanical aortic valve replaces the diseased aortic valve. Post-op care following insertion of a mechanical aortic valve includes commencement of therapeutic anticoagulation therapy that is continued throughout life.",
    ],
    [
      "Therapeutic heparin infusion is titrated to the centre's APTT target (60–80 seconds in the source practice — other centres differ), checked 4–6 hours after commencement and after any change. Warfarin target for a mechanical prosthetic valve is an INR of about 2.5–3.5 (Harriet Lane 24e warfarin entry; exact target by valve position/type and local protocol) — the INR target, not the APTT, is the long-term goal.",
      "Warfarin may be commenced once chest drains have been removed and the patient is taking fluids orally, depending on the INR result; INR is checked daily at the same time each day using a warfarin prescription sheet.",
      "Anticoagulation is for life and impacts on future lifestyle — advice leaflets are available for patients who need long-term anticoagulation.",
    ],
  ),
  lesionTopic(
    "truncus",
    [
      "Truncus arteriosus is a common arterial trunk supplying both the systemic and pulmonary circulations (types describe the pulmonary artery origin — Collett & Edwards / Van Praagh classifications are both used, so name the system when quoting a type); when PVR falls, blood flows preferentially to the lungs, causing heart failure and unrestricted pulmonary blood flow.",
      "Surgery in the first few weeks of life, on CPB via median sternotomy, disconnects the pulmonary branches from the trunk, inserts a valved RV-to-pulmonary-artery conduit (a Rastelli-type reconstruction; the classic Rastelli operation is for TGA with VSD and pulmonary stenosis) and closes the VSD. DiGeorge syndrome is commonly associated, and conduit replacement will be needed as the child grows.",
    ],
    [
      "Pre-op: caution with oxygen — a mixer should always be in the bed space and always used for hand ventilation; if ventilated, FiO2 is 21%. High saturations usually occur at the expense of systemic blood flow.",
      "Inotropic support is usually required post-op (source-unit practice); a high CVP may be required due to a noncompliant right ventricle.",
    ],
  ),
  lesionTopic(
    "iaa",
    [
      "Interrupted aortic arch is an interruption in the continuity of the aorta — Type A between the left subclavian artery and the duct, Type B between the left common carotid and left subclavian artery (most common), Type C between the innominate artery and the left common carotid (least common).",
      "Blood flow to the systemic circulation is maintained only via a PDA; a VSD is normally present and there is an association with DiGeorge syndrome. Once the PDA closes the infant becomes unwell and needs prostin to re-open the duct; surgery is delayed until the infant's condition improves after resuscitation.",
    ],
    [
      "Pre-op prostin (alprostadil) infusion is vital to maintain duct patency and systemic perfusion — IV line patency is extremely important. Dosing context (Harriet Lane 24e formulary, own words): the usual initial dose is 50–100 nanograms/kg/min, reduced to the lowest effective dose once perfusion/oxygenation responds (usual range about 10–400 nanograms/kg/min); this unit's recipe starts lower, at 10 nanograms/kg/min. Watch for apnoea (about 10–12%, especially under 2 kg), hypotension and bradycardia — airway support must be immediately available.",
      "Pre-op saturations of 80–90% are acceptable; oxygen is used with caution and an oxygen/air mixer is used for hand ventilation.",
      "Until DiGeorge syndrome is excluded, only irradiated blood should be given.",
    ],
  ),
];

/** All lesion study topics: the 3 hand-written + the 15 data-assembled. */
export const STUDY_TOPICS: StudyTopic[] = [
  ...BASE_TOPICS,
  ...GENERATED_LESION_TOPICS,
];

/* ================================================================== */
/* Patient Safety topics — JCI, 8th edition                            */
/*                                                                     */
/* The `standards` entries are NOT the official statements:        */
/* codes/topics only; official JCI wording not reproduced (J3). */
/* Accreditation Standards for Hospitals, 8th Edition (2025).          */
/* Everything else — intro, sections, flashcards, MCQs — is our own    */
/* teaching wording.                                                   */
/* ================================================================== */

export const JCI_SOURCE_LINE =
  "JCI Accreditation Standards for Hospitals, 8th Edition (2025)";

export const JCI_ATTRIBUTION =
  "JCI standard codes and titles refer to standards © The Joint Commission, on behalf of Joint Commission International (JCI); their official wording is not reproduced in this app — see the JCI standards list via the Library link. " +
  "PeadsCal is an independent educational tool — it is not affiliated with, and is not endorsed by, JCI or The Joint Commission. " +
  "Explanations and checklists in this app are our own teaching wording, not JCI text; operational details summarising publicly described 8th-edition changes are not JCI requirements — check the licensed manual and local policy.";

export interface JciStandard {
  code: string;
  text: string;
}

export type JciDiagramKind = "two-identifiers" | "read-back" | "five-moments";

export interface JciFlashcard {
  front: string;
  back: string;
}

export interface JciTopic {
  id: string;
  title: string;
  subtitle: string;
  codes: string[];
  diagram?: JciDiagramKind;
  intro: string;
  standards: JciStandard[];
  sections: { heading: string; points: string[] }[];
  flashcards: JciFlashcard[];
  reference: string;
}

export const JCI_TOPICS: JciTopic[] = [
  {
    id: "ipsg-01",
    title: "Goal 1: Identify Patients Correctly",
    subtitle: "IPSG.01 — two identifiers, every time",
    codes: ["IPSG.01.00"],
    diagram: "two-identifiers",
    intro:
      "Wrong-patient errors can happen at any step — a drug, a blood sample, a procedure. This goal makes positive identification a habit that happens before care, not an assumption made during it.",
    standards: [
      {
        code: "IPSG.01.00",
        text: "Topic: Goal 1: Identify Patients Correctly. The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
    ],
    sections: [
      {
        heading: "At the bedside",
        points: [
          "Use at least two identifiers before giving a medication, taking a specimen, giving blood, or starting a procedure — for example the full name plus the date of birth or the medical record number.",
          "Ask the patient or parent to state the identifiers out loud; do not just read them out and accept a nod.",
          "Never use the bed number or room number as an identifier — patients move, beds do not identify people.",
          "Check the wristband against the order and the chart; if anything does not match, or the band is missing or damaged, stop and resolve it first.",
        ],
      },
      {
        heading: "New in the 8th edition",
        points: [
          "The standard was renumbered from IPSG.1. JCI's public Summary of Changes describes expanded guidance on newborn naming conventions (teaching summary, not a quote — see the licensed manual for the exact requirement): newborns cannot speak for themselves and similar names are a real mix-up risk, so naming and banding them correctly matters from the first minute.",
        ],
      },
    ],
    flashcards: [
      {
        front: "IPSG.01 — how many identifiers before a drug, specimen or procedure?",
        back: "At least two — for example full name plus date of birth or medical record number. Never the bed or room number.",
      },
      {
        front: "What did the 8th edition expand under IPSG.01.00?",
        back: "Expanded guidance for newborn naming conventions (per JCI's public Summary of Changes) — part of the standard on improving the accuracy of patient identifications.",
      },
    ],
    reference: `Standards: IPSG.01.00 — ${JCI_SOURCE_LINE}.`,
  },
  {
    id: "ipsg-02",
    title: "Goal 2: Improve Effective Communication",
    subtitle: "IPSG.02 — critical results, read-back and handover",
    codes: ["IPSG.02.00", "IPSG.02.01"],
    diagram: "read-back",
    intro:
      "Two communication moments cause a large share of harm: a critical result that is phoned through but not heard correctly, and a handover where key information is lost. This goal standardises both.",
    standards: [
      {
        code: "IPSG.02.00",
        text: "Topic: Goal 2: Improve Effective Communication. The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "IPSG.02.01",
        text: "Topic: Goal 2: Improve Effective Communication. The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
    ],
    sections: [
      {
        heading: "Read-back — verbal and telephone orders",
        points: [
          "Write the order or result down as it is given.",
          "Read it back to the person who gave it, exactly as written.",
          "The giver confirms it is correct — only then act on it.",
          "Document who gave it, what was communicated, and when.",
        ],
      },
      {
        heading: "Critical results",
        points: [
          "Pass a critical result to the responsible clinician immediately — never leave it as an unacknowledged message.",
          "Use read-back for results as well as orders, and document who was told and when.",
        ],
      },
      {
        heading: "Standardised handover",
        points: [
          "Use the same structure every time — SBAR (Situation, Background, Assessment, Recommendation) is the common tool; for theatre-to-ICU cardiac transfers this app's STICH handover serves the same purpose.",
          "A standard order of information means the receiver can notice what is missing, instead of guessing.",
        ],
      },
    ],
    flashcards: [
      {
        front: "Read-back — what are the steps?",
        back: "Write it down → read it back exactly as written → the giver confirms → document and sign.",
      },
      {
        front: "IPSG.02.00 vs IPSG.02.01 — what does each cover?",
        back: "IPSG.02.00: reporting critical results of diagnostic tests. IPSG.02.01: a standardized process for handover communication.",
      },
    ],
    reference: `Standards: IPSG.02.00, IPSG.02.01 — ${JCI_SOURCE_LINE}.`,
  },
  {
    id: "ipsg-03",
    title: "Goal 3: Improve the Safety of Medications",
    subtitle: "IPSG.03 — high-alert drugs, LASA and concentrated electrolytes",
    codes: ["IPSG.03.00", "IPSG.03.01", "IPSG.03.02"],
    intro:
      "Some medications cause devastating harm when they are given in error, even when the error is small. This goal splits medication safety into three focused areas: high-alert medications, look-alike/sound-alike (LASA) medications, and concentrated electrolytes.",
    standards: [
      {
        code: "IPSG.03.00",
        text: "Topic: Goal 3: Improve the Safety of Medications. The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "IPSG.03.01",
        text: "Topic: Goal 3: Improve the Safety of Medications. The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "IPSG.03.02",
        text: "Topic: Goal 3: Improve the Safety of Medications. The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
    ],
    sections: [
      {
        heading: "High-alert medications (IPSG.03.00)",
        points: [
          "Know which drugs your unit treats as high-alert — in this app they carry the HIGH ALERT badge in the formulary.",
          "Use an independent double-check for these drugs: drug, dose, calculation, route and pump settings checked separately by two clinicians, then compared.",
        ],
      },
      {
        heading: "Look-alike / sound-alike (IPSG.03.01)",
        points: [
          "Similar names and packaging are a predictable trap — slow down and read the full label, every time.",
          "The hospital's list of LASA medications is kept current and reviewed regularly — JCI's public Summary of Changes describes at-least-annual review (teaching summary, not a quote; follow the licensed manual / local policy).",
        ],
      },
      {
        heading: "Concentrated electrolytes (IPSG.03.02)",
        points: [
          "Concentrated electrolytes are stored safely and are not kept as loose ward stock — they are prepared and diluted only as policy allows.",
          "Where concentrated electrolytes are stored, proactive risk assessment is done regularly — JCI's public Summary of Changes describes at-least-annual assessment (teaching summary, not a quote; follow the licensed manual / local policy).",
        ],
      },
    ],
    flashcards: [
      {
        front: "Which three areas does IPSG.03 cover?",
        back: "High-alert medications (IPSG.03.00), look-alike/sound-alike medications (IPSG.03.01), and concentrated electrolytes (IPSG.03.02).",
      },
      {
        front: "How often is the LASA medication list reviewed?",
        back: "At least annually.",
      },
    ],
    reference: `Standards: IPSG.03.00, IPSG.03.01, IPSG.03.02 — ${JCI_SOURCE_LINE}.`,
  },
  {
    id: "ipsg-04",
    title: "Goal 4: Ensure Safe Surgery",
    subtitle: "IPSG.04 — verification, site marking, time-out and sign-out",
    codes: ["IPSG.04.00", "IPSG.04.01"],
    intro:
      "Wrong-patient, wrong-site and wrong-procedure events are rare but catastrophic — and almost always preventable by a disciplined pause. This goal builds that pause into two standards: what happens before the procedure, and the time-out and sign-out around it.",
    standards: [
      {
        code: "IPSG.04.00",
        text: "Topic: Goal 4: Ensure Safe Surgery. The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "IPSG.04.01",
        text: "Topic: Goal 4: Ensure Safe Surgery. The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
    ],
    sections: [
      {
        heading: "Before the procedure (IPSG.04.00)",
        points: [
          "Preoperative verification confirms the right patient (two identifiers), the right procedure and the consent before the patient is committed to theatre.",
          "The site is marked where marking applies; JCI's public Summary of Changes describes a defined alternative process for situations where marking is not possible, drawing on WHO recommendations (teaching summary, not a quote).",
        ],
      },
      {
        heading: "Time-out and sign-out (IPSG.04.01)",
        points: [
          "The time-out happens immediately before the procedure starts, with the whole team present: patient, procedure, site, allergies, antibiotics and equipment are confirmed out loud.",
          "The sign-out happens after the procedure: counts confirmed, specimens labelled, and recovery concerns handed over.",
          "If different practitioners perform separate procedures during the same surgery episode, a second time-out is performed (described in JCI's public Summary of Changes for the 8th edition — teaching summary, not a quote).",
        ],
      },
    ],
    flashcards: [
      {
        front: "When is the surgical time-out performed?",
        back: "Immediately prior to the start of the surgical or invasive procedure (IPSG.04.01).",
      },
      {
        front: "When is a second time-out required?",
        back: "When different practitioners perform separate procedures during the same surgery episode.",
      },
    ],
    reference: `Standards: IPSG.04.00, IPSG.04.01 — ${JCI_SOURCE_LINE}.`,
  },
  {
    id: "ipsg-05",
    title: "Goal 5: Reduce the Risk of Health Care–Associated Infections",
    subtitle: "IPSG.05 — evidence-based hand hygiene",
    codes: ["IPSG.05.00"],
    diagram: "five-moments",
    intro:
      "Hand hygiene is the single most effective everyday defence against health care–associated infections. This goal requires the hospital to run its hand-hygiene programme on evidence-based guidelines — in practice, the WHO Five Moments.",
    standards: [
      {
        code: "IPSG.05.00",
        text: "Topic: Goal 5: Reduce the Risk of Health Care–Associated Infections. The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
    ],
    sections: [
      {
        heading: "The WHO Five Moments",
        points: [
          "1 — Before patient contact.",
          "2 — Before an aseptic task.",
          "3 — After body-fluid exposure risk.",
          "4 — After patient contact.",
          "5 — After contact with patient surroundings.",
        ],
      },
      {
        heading: "Measure it, don't just teach it",
        points: [
          "JCI's public Summary of Changes describes expanded emphasis on collecting and analysing hand-hygiene data (teaching summary, not a quote) — observation audits (like the counter in this app's Patient Safety hub) turn a poster on the wall into a measured practice.",
        ],
      },
    ],
    flashcards: [
      {
        front: "Name the WHO Five Moments for hand hygiene.",
        back: "1 Before patient contact · 2 Before an aseptic task · 3 After body-fluid exposure risk · 4 After patient contact · 5 After contact with patient surroundings.",
      },
      {
        front: "IPSG.05.00 — what must happen to hand-hygiene data?",
        back: "It is collected and analysed as part of the hospital's evidence-based hand-hygiene programme.",
      },
    ],
    reference: `Standards: IPSG.05.00 — ${JCI_SOURCE_LINE}.`,
  },
  {
    id: "falls-aop",
    title: "Falls Prevention",
    subtitle: "AOP.02.00 — moved out of the IPSG chapter in the 8th edition",
    codes: ["AOP.02.00"],
    intro:
      "Falls prevention used to be the sixth patient safety goal (IPSG.6 in the 7th edition). In the 8th edition it is no longer an IPSG — the standard moved into the Assessment of Patients chapter as AOP.02.00. The work itself has not gone away: it is still a scored standard focused on fall risk.",
    standards: [
      {
        code: "AOP.02.00",
        text: "Topic: Falls Prevention. The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
    ],
    sections: [
      {
        heading: "At the bedside",
        points: [
          "Assess fall risk on admission and whenever the child's condition or medications change — and act on the score, not just record it.",
          "Score fall risk with the licensed tool your unit uses (see the Patient Safety hub).",
          "Bed at its lowest height with brakes on, call bell in reach, non-slip footwear, and close supervision the first time up after sedation or surgery.",
        ],
      },
    ],
    flashcards: [
      {
        front: "Falls prevention in the 8th edition — which standard?",
        back: "AOP.02.00 (Assessment of Patients). It moved out of the IPSG chapter, where it was IPSG.6 in the 7th edition.",
      },
      {
        front: "AOP.02.00 — what must the hospital's process reduce?",
        back: "The risk of falls, and patient harm resulting from falls.",
      },
    ],
    reference: `Standards: AOP.02.00 — ${JCI_SOURCE_LINE}.`,
  },
  {
    id: "mmu-overview",
    title: "Medication Management and Use (MMU)",
    subtitle: "The medication system, end to end",
    codes: ["MMU.03.00", "MMU.03.01", "MMU.04.01", "MMU.04.02", "MMU.05.03", "MMU.06.00", "MMU.07.01"],
    intro:
      "Beyond the IPSG medication goal, the MMU chapter governs the whole life of a medication in the hospital — choosing it, storing it, ordering it, preparing it, giving it, and learning from what goes wrong. These are the bedside-relevant standards.",
    standards: [
      { code: "MMU.03.00", text: "Topic: Medication Management and Use (MMU). The official wording is not reproduced in this app — open the JCI standards list from the Library link." },
      {
        code: "MMU.03.01",
        text: "Topic: Medication Management and Use (MMU). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "MMU.04.01",
        text: "Topic: Medication Management and Use (MMU). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      { code: "MMU.04.02", text: "Topic: Medication Management and Use (MMU). The official wording is not reproduced in this app — open the JCI standards list from the Library link." },
      {
        code: "MMU.05.03",
        text: "Topic: Medication Management and Use (MMU). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "MMU.06.00",
        text: "Topic: Medication Management and Use (MMU). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "MMU.07.01",
        text: "Topic: Medication Management and Use (MMU). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
    ],
    sections: [
      {
        heading: "Storage and ordering",
        points: [
          "Medications are stored properly and safely; emergency medications kept outside the pharmacy are still available, uniformly stored, monitored and secure.",
          "Only qualified individuals may prescribe or order medications (MMU.04.00), and a complete order contains the elements the hospital has defined — if an order is incomplete or unclear, clarify before acting.",
          "Expired medications are handled through a defined process (MMU.01.03), and a recall system exists for medications that must be withdrawn (MMU.01.02).",
        ],
      },
      {
        heading: "Reconciliation, dispensing, administration",
        points: [
          "Medication reconciliation compares the patient's medicines at each transition of care — admission, transfer and discharge — so nothing is dropped, duplicated or doubled by accident.",
          "Orders are reviewed for appropriateness before dispensing (MMU.05.02), and the dispensing aim is exact: right dose, right patient, right time.",
          "Administration is done by qualified individuals; medicines brought in by the patient or family, self-administered medicines and samples are all governed by policy (MMU.06.01) — never give an unlabelled home medicine on trust.",
        ],
      },
      {
        heading: "Monitoring and learning",
        points: [
          "Adverse drug events and reactions are monitored and responded to (MMU.07.00).",
          "Errors and near misses are identified, reported, managed and tracked (MMU.07.01) — reporting a near miss is how the next real error gets prevented.",
          "Antimicrobials are used prudently under an antimicrobial stewardship programme (MMU.01.01).",
        ],
      },
    ],
    flashcards: [
      {
        front: "MMU.04.02 covers what?",
        back: "Medication reconciliation — the hospital's process for comparing a patient's medicines at transitions of care.",
      },
      {
        front: "MMU.05.03 — the dispensing aim in three parts?",
        back: "Right dose, to the right patient, at the right time.",
      },
    ],
    reference: `Standards: MMU chapter — ${JCI_SOURCE_LINE}.`,
  },
  {
    id: "pci-overview",
    title: "Prevention and Control of Infections (PCI)",
    subtitle: "The infection prevention and control programme",
    codes: ["PCI.03.00", "PCI.05.00", "PCI.05.01", "PCI.07.00", "PCI.08.01"],
    intro:
      "The PCI chapter is the hospital's infection prevention and control programme: led by qualified people, coordinated across every department, and run on data. These are the standards a bedside nurse touches every shift.",
    standards: [
      {
        code: "PCI.03.00",
        text: "Topic: Prevention and Control of Infections (PCI). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "PCI.05.00",
        text: "Topic: Prevention and Control of Infections (PCI). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "PCI.05.01",
        text: "Topic: Prevention and Control of Infections (PCI). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "PCI.07.00",
        text: "Topic: Prevention and Control of Infections (PCI). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "PCI.08.01",
        text: "Topic: Prevention and Control of Infections (PCI). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
    ],
    sections: [
      {
        heading: "Standard precautions, every patient, every time",
        points: [
          "Treat blood, body fluids and other potentially infectious materials as a risk in every patient — gloves and other protective equipment are provided by the hospital and must be readily available where care happens.",
          "Hand hygiene (IPSG.05) is the foundation; device care bundles for central lines, urinary catheters and ventilators are the unit's daily expression of PCI.03.00 — insertion and maintenance both count.",
        ],
      },
      {
        heading: "Equipment, environment and waste",
        points: [
          "Equipment, devices and supplies are cleaned, disinfected, sterilised and stored correctly; expired or damaged items are removed through a defined process (PCI.03.02), and single-use devices are reused only as the manufacturer and the law allow (PCI.03.01).",
          "The programme oversees cleaning and disinfection of the environment, including laundry and linens (PCI.04.00, PCI.04.01).",
          "Sharps go straight into the sharps container at the point of use — safe handling and disposal of sharps, needles, waste and human tissues is a named standard (PCI.05.00), not housekeeping detail.",
        ],
      },
      {
        heading: "A programme, not a poster",
        points: [
          "Priorities are set with a risk-based, data-driven method and the programme's effectiveness is monitored (PCI.02.00).",
          "The hospital is prepared for epidemiologically significant infections and special pathogens (PCI.07.02), and education reaches staff, patients and families according to their role (PCI.08.01).",
        ],
      },
    ],
    flashcards: [
      {
        front: "PCI.03.00 covers what?",
        back: "Reducing infection risk from medical/surgical equipment, devices and supplies — by proper cleaning, disinfection, sterilization and storage.",
      },
      {
        front: "PCI.05.00 — name its three areas.",
        back: "Proper disposal of waste, proper management of human tissues, and safe handling and disposal of sharps and needles.",
      },
    ],
    reference: `Standards: PCI chapter — ${JCI_SOURCE_LINE}.`,
  },
  {
    id: "aop-overview",
    title: "Assessment of Patients (AOP)",
    subtitle: "Initial assessment, screening and reassessment",
    codes: ["AOP.01.00", "AOP.01.01", "AOP.01.03", "AOP.01.04", "AOP.01.05"],
    intro:
      "Care can only be as good as the assessment underneath it. The AOP chapter defines how patients are assessed on arrival, what must be screened, and how often reassessment happens — falls (AOP.02.00) lives in this chapter too.",
    standards: [
      {
        code: "AOP.01.00",
        text: "Topic: Assessment of Patients (AOP). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "AOP.01.01",
        text: "Topic: Assessment of Patients (AOP). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "AOP.01.03",
        text: "Topic: Assessment of Patients (AOP). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "AOP.01.04",
        text: "Topic: Assessment of Patients (AOP). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "AOP.01.05",
        text: "Topic: Assessment of Patients (AOP). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
    ],
    sections: [
      {
        heading: "The initial assessment",
        points: [
          "Every patient's needs are identified through the hospital's defined assessment process — including assessments accepted from outside sources under AOP.01.02, which are verified rather than blindly trusted.",
          "The initial assessment is wider than the presenting problem: history and physical assessment sit alongside psychological, spiritual/cultural, social and economic needs.",
        ],
      },
      {
        heading: "Screening and reassessment",
        points: [
          "Screen every patient for nutritional, functional and other special needs — and complete the fuller assessment whenever screening flags one.",
          "Screen every patient for pain; when pain is present, assess it properly rather than just noting it.",
          "Reassessment is not a one-off: it repeats at intervals set by the patient's condition and treatment — and fall-risk assessment (AOP.02.00) is part of this same chapter.",
        ],
      },
    ],
    flashcards: [
      {
        front: "AOP.01.01 — the initial assessment includes what?",
        back: "A health history, and assessment of physical, psychological, spiritual/cultural, social, and economic needs.",
      },
      {
        front: "AOP.01.04 requires what for every patient?",
        back: "Screening for pain — and a full assessment when pain is present.",
      },
    ],
    reference: `Standards: AOP.01.00–AOP.01.05 (falls AOP.02.00 has its own topic) — ${JCI_SOURCE_LINE}.`,
  },
];

/* ------------------------------------------------------------------ */
/* Patient Safety MCQs — correct answers are exact statements from     */
/* the JCI topic content above.                                        */
/* ------------------------------------------------------------------ */

export interface SafetyMcq {
  question: string;
  options: string[];
  correctIndex: number;
  /** Why the keyed answer is correct — shown after answering. */
  explanation: string;
  reference: string;
}

export const SAFETY_MCQ: SafetyMcq[] = [
  {
    question: "How many identifiers are used to identify a patient before a medication, specimen or procedure?",
    options: ["One, if you know the patient well", "At least two", "Three or more are mandatory", "The bed number is enough"],
    correctIndex: 1,
    explanation: "Two identifiers (e.g. full name plus date of birth or record number) are checked before medicines, specimens, blood and procedures.",
    reference: "IPSG.01.00 — Identify Patients Correctly",
  },
  {
    question: "Which of these must never be used as a patient identifier?",
    options: ["Full name", "Date of birth", "Medical record number", "Bed or room number"],
    correctIndex: 3,
    explanation: "Bed/room numbers identify a location, not a person — patients move, so they must never be used as an identifier.",
    reference: "IPSG.01.00 — Identify Patients Correctly",
  },
  {
    question: "In read-back, what does the receiver do after writing a verbal order down?",
    options: [
      "Signs it and files it",
      "Reads it back to the prescriber exactly as written",
      "Asks a colleague to check it later",
      "Acts on it immediately, then documents",
    ],
    correctIndex: 1,
    explanation: "Read-back is write it down, read it back exactly, prescriber confirms, then document — acting first defeats the check.",
    reference: "IPSG.02.00 / IPSG.02.01 — Improve Effective Communication",
  },
  {
    question: "IPSG.02.01 requires a standardized process for which activity?",
    options: ["Handover communication", "Reporting critical results", "Site marking", "Medication reconciliation"],
    correctIndex: 0,
    explanation: "IPSG.02.01 is the standardised handover process; IPSG.02.00 covers critical-result reporting.",
    reference: "IPSG.02.01 — Improve Effective Communication",
  },
  {
    question: "Which standard covers the safe use of concentrated electrolytes?",
    options: ["IPSG.03.00", "IPSG.03.01", "IPSG.03.02", "MMU.03.00"],
    correctIndex: 2,
    explanation: "IPSG.03.02 is concentrated electrolytes; .00 is high-alert and .01 is look-alike/sound-alike medicines.",
    reference: "IPSG.03.02 — Improve the Safety of Medications",
  },
  {
    question: "How often is the hospital's look-alike/sound-alike (LASA) medication list reviewed?",
    options: ["Every month", "At least annually", "Only after an error", "Every five years"],
    correctIndex: 1,
    explanation: "JCI's public Summary of Changes describes at-least-annual LASA list review — a teaching summary; check the licensed manual/local policy for the exact requirement.",
    reference: "IPSG.03.01 — Improve the Safety of Medications",
  },
  {
    question: "When is the surgical time-out performed?",
    options: [
      "The night before surgery",
      "Immediately prior to the start of the procedure",
      "After the procedure, in recovery",
      "At the start of the shift",
    ],
    correctIndex: 1,
    explanation: "The time-out is immediately before the procedure starts, with the whole team paused (IPSG.04.01).",
    reference: "IPSG.04.01 — Ensure Safe Surgery",
  },
  {
    question: "A second time-out is required when…",
    options: [
      "The patient is a child",
      "The surgery runs over time",
      "Different practitioners perform separate procedures during the same surgery episode",
      "A new nurse joins the team",
    ],
    correctIndex: 2,
    explanation: "Separate procedures by different practitioners in the same episode each need their own time-out (public Summary of Changes).",
    reference: "IPSG.04.01 — Ensure Safe Surgery",
  },
  {
    question: "In the 8th edition, falls prevention sits under which standard?",
    options: ["IPSG.06.00", "AOP.02.00", "PCI.05.00", "COP.02.00"],
    correctIndex: 1,
    explanation: "Falls moved out of the IPSG chapter in the 8th edition to AOP.02.00 in Assessment of Patients.",
    reference: "AOP.02.00 — Assessment of Patients",
  },
  {
    question: "Which MMU standard covers medication reconciliation?",
    options: ["MMU.04.01", "MMU.05.03", "MMU.06.00", "MMU.04.02"],
    correctIndex: 3,
    explanation: "MMU.04.02 is medication reconciliation at transitions of care.",
    reference: "MMU.04.02 — Medication Management and Use",
  },
  {
    question: "Under IPSG.05.00, hand-hygiene data must be…",
    options: ["Collected and analysed", "Kept in the ward only", "Reported only after an outbreak", "Reviewed every five years"],
    correctIndex: 0,
    explanation: "Hand-hygiene data is collected and analysed as part of the evidence-based programme (public Summary of Changes).",
    reference: "IPSG.05.00 — Reduce the Risk of Health Care–Associated Infections",
  },
  {
    question: "Which PCI standard covers cleaning, disinfection, sterilization and storage of equipment and devices?",
    options: ["PCI.05.00", "PCI.07.00", "PCI.03.00", "PCI.08.01"],
    correctIndex: 2,
    explanation: "PCI.03.00 covers equipment/devices/supplies cleaning, disinfection, sterilization and storage.",
    reference: "PCI.03.00 — Prevention and Control of Infections",
  },
];

/* ================================================================== */
/* More JCI chapter topics — 8th edition                               */
/*                                                                     */
/* Same traceability rule as JCI_TOPICS above: the `standards` entries  */
/* codes/topics only; official JCI wording not reproduced (J3). */
/* standards-only list (ligature artefacts of the PDF text layer       */
/* restored to the printed wording). Teaching text is our own words.   */
/* QPS is deliberately NOT covered here (separate decision).           */
/* ================================================================== */

export const JCI_CHAPTER_TOPICS: JciTopic[] = [
  {
    id: "cop-overview",
    title: "Care of Patients (COP)",
    subtitle: "How care is delivered, every patient, every shift",
    codes: ["COP.01.00", "COP.01.01", "COP.02.00", "COP.03.00", "COP.04.00", "COP.07.00"],
    intro:
      "The COP chapter covers the care itself: how orders are written and completed, how each patient's plan is individualised, how alarms are kept safe, how deterioration is recognised early, and how resuscitation, pain and end-of-life care are organised.",
    standards: [
      { code: "COP.01.00", text: "Topic: Care of Patients (COP). The official wording is not reproduced in this app — open the JCI standards list from the Library link." },
      { code: "COP.01.01", text: "Topic: Care of Patients (COP). The official wording is not reproduced in this app — open the JCI standards list from the Library link." },
      { code: "COP.02.00", text: "Topic: Care of Patients (COP). The official wording is not reproduced in this app — open the JCI standards list from the Library link." },
      { code: "COP.03.00", text: "Topic: Care of Patients (COP). The official wording is not reproduced in this app — open the JCI standards list from the Library link." },
      { code: "COP.04.00", text: "Topic: Care of Patients (COP). The official wording is not reproduced in this app — open the JCI standards list from the Library link." },
      { code: "COP.07.00", text: "Topic: Care of Patients (COP). The official wording is not reproduced in this app — open the JCI standards list from the Library link." },
    ],
    sections: [
      {
        heading: "Orders and plans",
        points: [
          "One uniform way of prescribing and completing orders everywhere in the hospital — the same discipline that sits behind read-back (IPSG.02) and complete medication orders (MMU.04.01).",
          "Every patient has an individualised, documented plan of care — not a generic diagnosis template; the plan changes as the patient changes.",
          "High-risk services are guided by professional practice guidelines, laws and regulations (COP.01.02).",
        ],
      },
      {
        heading: "Alarms, deterioration and resuscitation",
        points: [
          "Clinical alarms are a safety system, not background noise: alarms are set for the patient, answered promptly, and never disabled or silenced as a routine — alarm safety is a named standard (COP.02.00).",
          "Staff are trained to recognise and respond to changes in a patient's condition (COP.03.00) — in this app, the PEWS score is the everyday tool for exactly that recognition in children.",
          "Resuscitation services are available throughout the hospital (COP.04.00) — equipment checked, team reachable, roles known before the arrest, not during it.",
        ],
      },
      {
        heading: "Pain and end of life",
        points: [
          "Pain is managed effectively (COP.07.00) — and every patient is first screened for pain under AOP.01.04; screening without management is only half the standard.",
          "End-of-life care has its own process that addresses the needs of the patient and family and optimises comfort and dignity (COP.08.00).",
        ],
      },
    ],
    flashcards: [
      {
        front: "COP.01.01 requires what for each patient?",
        back: "An individualized plan of care, developed and documented.",
      },
      {
        front: "Which COP standard covers clinical alarm safety?",
        back: "COP.02.00 — the hospital implements policies and procedures for safety of clinical alarm systems.",
      },
    ],
    reference: `Standards: COP chapter — ${JCI_SOURCE_LINE}.`,
  },
  {
    id: "acc-overview",
    title: "Access to Care and Continuity of Care (ACC)",
    subtitle: "Screening, admission, flow, discharge and transfer",
    codes: ["ACC.01.00", "ACC.01.01", "ACC.02.01", "ACC.03.00", "ACC.04.00", "ACC.04.02", "ACC.05.01"],
    intro:
      "The ACC chapter follows the patient's journey: being screened and prioritised on arrival, oriented at admission, cared for continuously, and discharged or transferred with nothing lost on the way.",
    standards: [
      {
        code: "ACC.01.00",
        text: "Topic: Access to Care and Continuity of Care (ACC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "ACC.01.01",
        text: "Topic: Access to Care and Continuity of Care (ACC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "ACC.02.01",
        text: "Topic: Access to Care and Continuity of Care (ACC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "ACC.03.00",
        text: "Topic: Access to Care and Continuity of Care (ACC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "ACC.04.00",
        text: "Topic: Access to Care and Continuity of Care (ACC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "ACC.04.02",
        text: "Topic: Access to Care and Continuity of Care (ACC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "ACC.05.01",
        text: "Topic: Access to Care and Continuity of Care (ACC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
    ],
    sections: [
      {
        heading: "Arrival and admission",
        points: [
          "Screening matches the patient's needs to what the hospital can actually provide — and the sickest are seen first: emergent, urgent and immediate needs take priority (ACC.01.01). Patients are told when there are unusual delays (ACC.01.02).",
          "Admission is also an education moment: orientation to the care area, the proposed care, expected costs and expected outcomes (ACC.02.01).",
          "Specialised units work to defined admission and discharge criteria (ACC.02.02) — a PICU bed is allocated by criteria, not by chance.",
        ],
      },
      {
        heading: "Continuity, discharge and transfer",
        points: [
          "Care is continuous and coordinated between providers (ACC.03.00), and there is a qualified individual responsible for each patient's care (ACC.03.01).",
          "Discharge planning is based on readiness for discharge, and the discharge process itself includes education for the patient and family about continuing care (ACC.04.01) — teaching is part of the discharge, not an afterthought.",
          "Every patient leaves with a complete discharge summary in the record (ACC.04.02). A patient who leaves against medical advice is managed through a defined process (ACC.04.05), not an argument at the door.",
          "Transfers out carry a written summary of the clinical condition and the interventions provided, documented in the record (ACC.05.01) — the same discipline as an internal handover (IPSG.02.01).",
        ],
      },
    ],
    flashcards: [
      {
        front: "ACC.01.01 — who is given priority for assessment and treatment?",
        back: "Patients with emergent, urgent, or immediate needs.",
      },
      {
        front: "What must the receiving organization get when a patient is transferred (ACC.05.01)?",
        back: "A written summary of the patient's clinical condition and the interventions provided, documented in the medical record.",
      },
    ],
    reference: `Standards: ACC chapter — ${JCI_SOURCE_LINE}.`,
  },
  {
    id: "asc-overview",
    title: "Anesthesia and Surgical Care (ASC)",
    subtitle: "Sedation, anesthesia and surgical care",
    codes: ["ASC.01.00", "ASC.02.00", "ASC.02.01", "ASC.02.03", "ASC.03.00", "ASC.03.03", "ASC.04.00"],
    intro:
      "The ASC chapter standardises sedation and anesthesia wherever they happen in the hospital, and ties surgical care to the preoperative assessment. IPSG.04 covers the time-out itself; ASC covers everything around it.",
    standards: [
      {
        code: "ASC.01.00",
        text: "Topic: Anesthesia and Surgical Care (ASC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "ASC.02.00",
        text: "Topic: Anesthesia and Surgical Care (ASC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "ASC.02.01",
        text: "Topic: Anesthesia and Surgical Care (ASC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "ASC.02.03",
        text: "Topic: Anesthesia and Surgical Care (ASC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "ASC.03.00",
        text: "Topic: Anesthesia and Surgical Care (ASC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "ASC.03.03",
        text: "Topic: Anesthesia and Surgical Care (ASC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "ASC.04.00",
        text: "Topic: Anesthesia and Surgical Care (ASC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
    ],
    sections: [
      {
        heading: "One sedation standard, everywhere",
        points: [
          "Procedural sedation is standardised throughout the hospital (ASC.02.00) — the same preparation, monitoring and documentation in the ICU, the emergency department or the procedure room; sedation is administered and monitored according to professional practice guidelines and documented (ASC.02.02).",
          "The people giving sedation and the people monitoring the patient are qualified for exactly those roles (ASC.02.01) — monitoring a sedated child is a dedicated job, not a side task.",
        ],
      },
      {
        heading: "Anesthesia and surgery",
        points: [
          "A preanesthesia and preinduction assessment is done by a qualified individual (ASC.03.00); the anesthesia plan is discussed with the patient or decision-makers and documented (ASC.03.01), and physiological status is monitored throughout and documented (ASC.03.02).",
          "Recovery discharge is by a qualified individual or by established criteria (ASC.03.03) — criteria first, clock second.",
          "Surgical care is planned from the preoperative assessment and documented (ASC.04.00); care after surgery is also planned and documented (ASC.04.03), and surgery involving an implanted device gets special consideration for how standard processes must be modified (ASC.04.04).",
        ],
      },
    ],
    flashcards: [
      {
        front: "ASC.02.00 — procedural sedation must be what, throughout the hospital?",
        back: "Standardized — the same standard in every area where sedation is given.",
      },
      {
        front: "Who discharges a patient from the recovery area (ASC.03.03)?",
        back: "A qualified individual, or by using established criteria — with postanesthesia status monitored.",
      },
    ],
    reference: `Standards: ASC chapter — ${JCI_SOURCE_LINE}.`,
  },
  {
    id: "pcc-overview",
    title: "Patient-Centered Care (PCC)",
    subtitle: "Rights, privacy, engagement, consent and education",
    codes: ["PCC.01.00", "PCC.01.01", "PCC.01.02", "PCC.02.00", "PCC.03.00", "PCC.04.00", "PCC.04.01"],
    intro:
      "The PCC chapter is the patient's side of the standards: rights that are respected in practice, privacy and confidentiality, real engagement of patients and families in care, informed consent that is genuinely understood, and education matched to the patient's needs.",
    standards: [
      {
        code: "PCC.01.00",
        text: "Topic: Patient-Centered Care (PCC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "PCC.01.01",
        text: "Topic: Patient-Centered Care (PCC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "PCC.01.02",
        text: "Topic: Patient-Centered Care (PCC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "PCC.02.00",
        text: "Topic: Patient-Centered Care (PCC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "PCC.03.00",
        text: "Topic: Patient-Centered Care (PCC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "PCC.04.00",
        text: "Topic: Patient-Centered Care (PCC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "PCC.04.01",
        text: "Topic: Patient-Centered Care (PCC). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
    ],
    sections: [
      {
        heading: "Rights in practice",
        points: [
          "Rights are respected, protected and promoted (PCC.01.01) — including information about the safety and security of personal belongings (PCC.01.03).",
          "Privacy and confidentiality are actively protected, and patients have access to their own health information (PCC.01.02) — who sees the chart is controlled, not casual.",
          "The hospital identifies its vulnerable populations and their risks (PCC.01.04) — children are a vulnerable population, which is why identification, consent and supervision standards bite hardest in paediatrics.",
        ],
      },
      {
        heading: "Engagement, consent and education",
        points: [
          "Patients and families are partners, not visitors: they are engaged in all aspects of care (PCC.02.00), told of their right to refuse or discontinue treatment, and told how to report a complaint and be protected from retaliation for reporting one.",
          "Consent is a process, not a signature: defined by the hospital, carried out by trained staff, in a manner and language the patient or surrogate can understand (PCC.03.00).",
          "Education is assessed before it is delivered — needs and learning ability are documented (PCC.04.01) — and the education programme matches the population the hospital actually serves (PCC.04.00). Patient experience data is evaluated and used to improve (PCC.02.02).",
        ],
      },
    ],
    flashcards: [
      {
        front: "PCC.03.00 — consent must be obtained in what manner?",
        back: "Through the hospital's defined process, by trained staff, in a manner and language the patient or their surrogate can understand.",
      },
      {
        front: "PCC.04.01 — what is assessed and documented for every patient?",
        back: "The patient's educational needs and learning ability, in the medical record.",
      },
    ],
    reference: `Standards: PCC chapter — ${JCI_SOURCE_LINE}.`,
  },
  {
    id: "sqe-overview",
    title: "Staff Qualifications and Education (SQE)",
    subtitle: "The right staff, qualified, oriented and competent",
    codes: ["SQE.01.00", "SQE.01.06", "SQE.01.07", "SQE.01.08", "SQE.02.00", "SQE.03.00"],
    intro:
      "The SQE chapter is about the people: defining what qualifications each role needs, verifying credentials, orienting and educating staff, evaluating performance, and keeping staff themselves healthy and safe.",
    standards: [
      {
        code: "SQE.01.00",
        text: "Topic: Staff Qualifications and Education (SQE). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      { code: "SQE.01.06", text: "Topic: Staff Qualifications and Education (SQE). The official wording is not reproduced in this app — open the JCI standards list from the Library link." },
      { code: "SQE.01.07", text: "Topic: Staff Qualifications and Education (SQE). The official wording is not reproduced in this app — open the JCI standards list from the Library link." },
      {
        code: "SQE.01.08",
        text: "Topic: Staff Qualifications and Education (SQE). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "SQE.02.00",
        text: "Topic: Staff Qualifications and Education (SQE). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "SQE.03.00",
        text: "Topic: Staff Qualifications and Education (SQE). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
    ],
    sections: [
      {
        heading: "Qualified, oriented, evaluated",
        points: [
          "Every staff member's responsibilities sit in a current job description (SQE.01.01); performance is evaluated (SQE.01.03) and a documented personnel file exists for each person (SQE.01.04).",
          "The hospital must actually have the staff its services need (SQE.01.05) — a roster is a safety document, not just an administrative one.",
          "Orientation is for ALL staff (SQE.01.06), education and training continue after it (SQE.01.07), and competence in resuscitation is role-specific and real (SQE.01.08) — a current resuscitation certificate matched to where you work.",
        ],
      },
      {
        heading: "Credentials matched to assignments",
        points: [
          "Nursing credentials are collected, verified and evaluated through one uniform process (SQE.03.00), and clinical assignments are planned from those credentials and regulatory requirements (SQE.03.01) — the most complex child goes to the nurse credentialed and competent for that complexity.",
          "The same discipline applies to other clinical staff (SQE.04.00) and to medical staff, whose privileges are granted through a standardised, objective, evidence-based process and reviewed at least every three years.",
          "Nursing staff also participate in the hospital's continuous quality improvement activities (SQE.03.02) — improvement is part of the job, not an extra.",
        ],
      },
      {
        heading: "Staff health and safety",
        points: [
          "The staff health and safety programme covers physical and mental health and safe working conditions (SQE.02.00).",
          "Staff at risk of exposure to vaccine-preventable diseases are identified and covered by a vaccination and immunisation programme (SQE.02.01), and leaders and staff are trained in workplace violence prevention (SQE.02.02).",
        ],
      },
    ],
    flashcards: [
      {
        front: "SQE.01.08 — staff must be competent in what?",
        back: "Resuscitative techniques appropriate to their role in the hospital.",
      },
      {
        front: "SQE.03.01 — nursing work assignments are planned from what?",
        back: "The nurse's credentials and any regulatory requirements — assignments match verified competence.",
      },
    ],
    reference: `Standards: SQE chapter — ${JCI_SOURCE_LINE}.`,
  },
  {
    id: "fms-overview",
    title: "Facility Management and Safety (FMS)",
    subtitle: "A safe, secure, working physical environment",
    codes: ["FMS.01.00", "FMS.02.00", "FMS.03.00", "FMS.04.00", "FMS.06.00", "FMS.07.00", "FMS.08.01", "FMS.09.00"],
    intro:
      "The FMS chapter covers the building and everything in it that care depends on: safety and security, hazardous materials, fire safety, medical equipment, utilities such as power, water and medical gases, and the emergency plan when any of it fails.",
    standards: [
      {
        code: "FMS.01.00",
        text: "Topic: Facility Management and Safety (FMS). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "FMS.02.00",
        text: "Topic: Facility Management and Safety (FMS). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "FMS.03.00",
        text: "Topic: Facility Management and Safety (FMS). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "FMS.04.00",
        text: "Topic: Facility Management and Safety (FMS). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "FMS.06.00",
        text: "Topic: Facility Management and Safety (FMS). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "FMS.07.00",
        text: "Topic: Facility Management and Safety (FMS). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "FMS.08.01",
        text: "Topic: Facility Management and Safety (FMS). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "FMS.09.00",
        text: "Topic: Facility Management and Safety (FMS). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
    ],
    sections: [
      {
        heading: "What the bedside nurse actually touches",
        points: [
          "A qualified individual oversees the facility management and safety structure (FMS.01.01) — but the daily system works because defects are reported: a faulty socket, a damaged bed, a blocked exit are safety reports, not inconveniences.",
          "Fire safety is practised, not filed: equipment and building features are maintained (FMS.06.01), detection, alarm and suppression systems are inspected and tested (FMS.06.02), and regular exercises are run with staff (FMS.06.03). Know your unit's exits, extinguisher points and your role in the drill.",
          "Hazardous materials and waste are managed under a defined programme (FMS.05.00) — cytotoxic waste, chemicals and gases each have their route.",
        ],
      },
      {
        heading: "Equipment and utilities",
        points: [
          "Medical equipment is managed across its whole life (FMS.07.00), including acting on hazard notices, recalls, incidents and failures (FMS.07.01) — a pump under a recall notice does not stay in service because it still switches on.",
          "Essential utilities — power, water, medical gases — must always be available, with alternative sources tested and evaluated (FMS.08.01); water quality is monitored by designated individuals (FMS.08.02), and engineering controls reduce infection risk in the facility (FMS.08.04, linking to PCI).",
          "Construction and renovation that affect patient care start with a preconstruction risk assessment (FMS.10.00) — dust and noise next to an ICU are infection and safety risks, not just disruption.",
        ],
      },
    ],
    flashcards: [
      {
        front: "FMS.08.01 — which utilities must always be available?",
        back: "Essential utilities including power, water, and medical gases — with alternative sources tested and evaluated.",
      },
      {
        front: "FMS.07.01 — the equipment programme must monitor and act on what?",
        back: "Medical equipment hazard notices, recalls, reportable incidents, problems, and failures.",
      },
    ],
    reference: `Standards: FMS chapter — ${JCI_SOURCE_LINE}.`,
  },
  {
    id: "moi-overview",
    title: "Management of Information (MOI)",
    subtitle: "Records, confidentiality and standardised documentation",
    codes: ["MOI.01.00", "MOI.01.01", "MOI.01.02", "MOI.02.00", "MOI.02.02", "MOI.03.00"],
    intro:
      "The MOI chapter governs information itself: how it is planned and protected, how documents and abbreviations are standardised, and how every patient's medical record is created and maintained.",
    standards: [
      {
        code: "MOI.01.00",
        text: "Topic: Management of Information (MOI). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "MOI.01.01",
        text: "Topic: Management of Information (MOI). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "MOI.01.02",
        text: "Topic: Management of Information (MOI). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "MOI.02.00",
        text: "Topic: Management of Information (MOI). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "MOI.02.02",
        text: "Topic: Management of Information (MOI). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "MOI.03.00",
        text: "Topic: Management of Information (MOI). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
    ],
    sections: [
      {
        heading: "Access, privacy and security",
        points: [
          "Access to information is controlled (MOI.01.01): your login is yours — never shared, never left signed in at an open terminal. The same standard set now explicitly covers protection against ransomware and other cyberattacks (MOI.01.02).",
          "Retention times for records and data are determined by the hospital (MOI.01.03), and staff are educated on information systems, security and the principles of information use (MOI.01.04).",
        ],
      },
      {
        heading: "One language for documentation",
        points: [
          "Policies and procedures are managed consistently, and leaders review, approve and manage their implementation (MOI.02.01) — the current version is the only version.",
          "Only approved symbols and abbreviations are used, uniformly, across the hospital (MOI.02.02). This is a medication-safety standard in disguise: unapproved abbreviations are how look-alike errors get written down (see IPSG.03.01).",
          "Health information is retrieved and transmitted on a timely basis in the format users need (MOI.02.03).",
        ],
      },
      {
        heading: "The medical record",
        points: [
          "Every patient assessed or treated has a standardised, accurate medical record, with defined content, format and location of entries (MOI.03.00).",
          "Record content is regularly assessed as part of monitoring and improvement (MOI.03.01) — documentation is audited because the record IS the continuity of care (ACC) and the evidence of assessment (AOP).",
        ],
      },
    ],
    flashcards: [
      {
        front: "MOI.02.02 — what must be used uniformly across the hospital?",
        back: "Standardized diagnosis and procedure codes, and approved symbols and abbreviations.",
      },
      {
        front: "MOI.01.02 adds protection against what, beyond loss and theft?",
        back: "Damage, destruction, ransomware, and other cyberattacks — while maintaining confidentiality, security, privacy and integrity of data.",
      },
    ],
    reference: `Standards: MOI chapter — ${JCI_SOURCE_LINE}.`,
  },
  {
    id: "gld-overview",
    title: "Governance, Leadership, and Direction (GLD)",
    subtitle: "Mission, quality leadership and a culture of safety",
    codes: ["GLD.01.00", "GLD.03.00", "GLD.04.00", "GLD.04.01", "GLD.05.02", "GLD.07.00", "GLD.07.01"],
    intro:
      "The GLD chapter sits above the clinical chapters: who governs the hospital, how leaders define its mission and services, how they lead quality and patient safety, and the ethical framework and safety culture everything else stands on.",
    standards: [
      {
        code: "GLD.01.00",
        text: "Topic: Governance, Leadership, and Direction (GLD). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "GLD.03.00",
        text: "Topic: Governance, Leadership, and Direction (GLD). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "GLD.04.00",
        text: "Topic: Governance, Leadership, and Direction (GLD). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "GLD.04.01",
        text: "Topic: Governance, Leadership, and Direction (GLD). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "GLD.05.02",
        text: "Topic: Governance, Leadership, and Direction (GLD). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "GLD.07.00",
        text: "Topic: Governance, Leadership, and Direction (GLD). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
      {
        code: "GLD.07.01",
        text: "Topic: Governance, Leadership, and Direction (GLD). The official wording is not reproduced in this app — open the JCI standards list from the Library link.",
      },
    ],
    sections: [
      {
        heading: "Mission into services",
        points: [
          "Leaders define the mission and the clinical services needed to meet the needs of the patients served, and communicate both (GLD.03.01) — and they ensure effective communication throughout the hospital (GLD.03.02).",
          "Each department or service has a defined scope and structure (GLD.06.00); department leaders take part in hospitalwide improvement priorities (GLD.06.01) and select the clinical practice guidelines, pathways and protocols used to design care (GLD.06.02).",
        ],
      },
      {
        heading: "Leading quality and safety",
        points: [
          "Leaders collaborate to prioritise which hospitalwide processes will be measured, which improvement and safety activities will be implemented, and how success will be measured (GLD.04.02) — measurement is a leadership choice, not an accident.",
          "Resource decisions are made with data, understanding the implications for patient safety and quality (GLD.05.02); the supply chain strategy protects patients and staff from unstable, contaminated, defective and counterfeit supplies (GLD.05.03).",
          "Practitioners not employed by the hospital must still hold the right credentials and be competent or privileged for the services they provide (GLD.05.01).",
        ],
      },
      {
        heading: "Ethics and culture",
        points: [
          "The ethical framework protects patients and their rights inside business and legal norms (GLD.07.00) — when a decision feels commercially convenient but clinically wrong, this is the standard that answers it.",
          "A culture of safety and quality is created and maintained by leaders (GLD.07.01), and a workplace violence prevention programme keeps the workplace safe and secure (GLD.07.02). Culture is what staff believe will happen when they speak up — leadership behaviour sets it.",
        ],
      },
    ],
    flashcards: [
      {
        front: "GLD.07.01 — what must hospital leaders create and maintain?",
        back: "A culture of safety and quality throughout the hospital.",
      },
      {
        front: "GLD.04.00 — leaders plan, develop and implement what?",
        back: "A quality and patient safety program.",
      },
    ],
    reference: `Standards: GLD chapter — ${JCI_SOURCE_LINE}.`,
  },
];

/* Single source for JCI codes/topics: every screen (Patient Safety hub,
 * tracer, print) must read standard text from here by code, never
 * re-type it. `codes` on each topic equals its listed standards. */
export const ALL_JCI_TOPICS: JciTopic[] = [...JCI_TOPICS, ...JCI_CHAPTER_TOPICS];

export const JCI_STANDARD_BY_CODE: Record<string, JciStandard> = Object.fromEntries(
  ALL_JCI_TOPICS.flatMap((t) => t.standards.map((s) => [s.code, s])),
);

export function jciStandard(code: string): JciStandard {
  const s = JCI_STANDARD_BY_CODE[code];
  if (!s) throw new Error(`studyTopics: unknown JCI standard code "${code}"`);
  return s;
}

/** Selected chapter coverage, stated honestly (audit F-23): 8 chapter
 *  overviews are included; QPS, HCT, GHI, APR and HRP/MPE are not. */
export const JCI_CHAPTER_COVERAGE_NOTE =
  "Selected JCI chapter overviews (8 chapters) — QPS, HCT, GHI, APR and HRP/MPE are not covered in this app.";

/* ================================================================== */
/* Clinical topics — by system                                         */
/*                                                                     */
/* TRACEABILITY: every fact and number below is taken from data that   */
/* already exists in this app (the Ventilator & ABG module, the Vent   */
/* Starter card, the ABG Analyzer, the Pediatric GCS tool, the Status   */
/* Epilepticus pathway, the IV Fluids tool, the Electrolyte            */
/* Correction section, the Fluid Balance chart, Lab Scan panels and    */
/* interpretation, the Phoenix Sepsis tool, and the formulary          */
/* surfactant entry) — each topic names its in-app source in its       */
/* reference line. Where the app carries no verified material for a    */
/* sub-topic (e.g. the full KDIGO staging table), the topic says what  */
/* the app does carry and the gap is flagged in the build report —     */
/* nothing is filled in from memory.                                   */
/* ================================================================== */

export type ClinicalSystem =
  | "Respiratory"
  | "Neuro"
  | "Renal & Fluids"
  | "Sepsis"
  | "Neonatal";

export type ClinicalDiagramKind =
  | "vent" | "abg" | "gcs" | "fluids" | "aki" | "sepsis" | "jaundice" | "rds";

export interface ClinicalTopic {
  id: string;
  title: string;
  subtitle: string;
  system: ClinicalSystem;
  diagram?: ClinicalDiagramKind;
  intro: string[];
  keyPoints: string[];
  carePoints: string[];
  reference: string;
}

export const CLINICAL_TOPICS: ClinicalTopic[] = [
  {
    id: "vent-basics",
    title: "Ventilator Basics & Lung Protection",
    subtitle: "Respiratory — Vt, PEEP, plateau & driving pressure",
    system: "Respiratory",
    diagram: "vent",
    intro: [
      "Safe ventilation is mostly about not injuring the lung you are supporting: the right tidal volume for the lung in front of you, enough PEEP to keep it open, and pressures kept under PALICC-2 limits. Harriet Lane 24e does not set Vt/plateau/driving-pressure/PARDS-severity targets, so those numbers are PALICC-2, not Harriet Lane.",
    ],
    keyPoints: [
      "Tidal volume targets (mL/kg, PALICC-2): generally 6–8, reduced below 6 if needed to respect plateau/driving-pressure limits, with caution below 4. There is no separate PALICC-2 asthma Vt of 8–10 or severe-PARDS Vt of 3–6 as a routine target — asthma strategy is rate/expiratory time (below), and PARDS Vt is titrated to pressures.",
      "Plateau pressure (Pplat): keep ≤ 28 cmH₂O in PALICC-2 terms (some app screens show < 28 as the working target). Driving pressure (Pplat − PEEP): target ≤ 15 cmH₂O.",
      "PEEP: minimum 5 cmH₂O, titrated to FiO₂ using the ARDSNet low-PEEP/high-FiO₂ table in the ventilator module. Standard I:E is 1:2 in normal lungs.",
      "Oxygenation targets (PALICC-2): SpO₂ 92–97% in mild–moderate PARDS; SpO₂ 88–92% is acceptable in severe PARDS (permissive hypoxaemia). Avoid FiO₂ > 0.60 if achievable — optimise PEEP first.",
      "Permissive hypercapnia (PALICC-2): keep pH ≥ 7.20 — 7.15 is below the PALICC-2 floor, not an accepted severe-PARDS target. PaCO₂ may be tolerated above normal only while that pH floor and the clinical picture allow. Avoid permissive hypercapnia with raised ICP, pulmonary hypertension or cardiac dysfunction.",
      "Age-based rate guide (Vent Starter card): neonate 40–60 · infant 30–40 · 1–5 yr 20–30 · 6–11 yr 18–24 · ≥12 yr 12–20 per minute — a starting guide, then adjusted to the blood gas.",
      "PARDS severity (PALICC-2, assessed at least 4 hours after diagnosis): mild/moderate vs severe — severe is OI ≥ 16 or OSI ≥ 12. The older three-tier mild/moderate/severe split with OSI ≥ 12.3 is not PALICC-2 wording.",
    ],
    carePoints: [
      "Dead space matters most in small children: the circuit and HME dead space is part of every breath — use the smallest suitable HME and re-check a blood gas after changing settings.",
      "Asthma is the exception pattern: low rate (10–14/min), long expiratory time (I:E 1:3 to 1:4), LOW PEEP (3–5 cmH₂O or even 0) — the danger is dynamic hyperinflation (auto-PEEP / breath stacking), not under-recruitment.",
      "Severe PARDS adjuncts in the module: prone positioning if OI ≥ 16 unresponsive to conventional lung-protective ventilation; neuromuscular blockade in the first 48 h if severe or dyssynchronous; surfactant is NOT routinely recommended in PARDS.",
      "After initial resuscitation, use a conservative fluid strategy — target neutral-to-negative balance once haemodynamically stable; fluid overload is associated with worse outcomes.",
      "Daily extubation screen (from the module): underlying disease improving · FiO₂ ≤ 0.4–0.5 with SpO₂ in target · PEEP ≤ 5–8 cmH₂O · pH > 7.25 · adequate cough/gag, manageable secretions · awake with sedation lightened · haemodynamically stable · no procedure needing deep sedation today.",
    ],
    reference:
      "PALICC-2 for Vt/pressure/oxygenation/severity targets; Vent Starter card in this app for the age rate guide. Harriet Lane 24e is silent on those ventilator targets.",
  },
  {
    id: "abg-interpretation",
    title: "ABG Interpretation — Step by Step",
    subtitle: "Respiratory — pH, compensation, anion gap, oxygenation",
    system: "Respiratory",
    diagram: "abg",
    intro: [
      "The app's ABG Analyzer works through the same fixed sequence for every gas. Learning the sequence — not just the answer — is what makes the next gas fast and safe.",
    ],
    keyPoints: [
      "Normal arterial values used by the analyzer: pH 7.35–7.45 · pCO₂ 35–45 mmHg · HCO₃ 22–26 mmol/L (neonate HCO₃ baseline 20). Venous: pH 7.31–7.41 · pCO₂ 40–50 mmHg.",
      "Step 1 — pH: acidosis, alkalosis or normal. Step 2 — primary disorder: follow the pCO₂ for a respiratory cause, the HCO₃ for a metabolic cause.",
      "Step 3 — compensation. Metabolic acidosis: Winter's formula — expected pCO₂ = 1.5 × HCO₃ + 8 (±2). Respiratory acidosis: HCO₃ rises ~1 per 10 mmHg pCO₂ acutely, ~3.5 chronically. Respiratory alkalosis: HCO₃ falls ~2 per 10 mmHg acutely, ~4 chronically. A value outside the expected band means a second (mixed) disorder.",
      "Step 4 — anion gap = Na − (Cl + HCO₃). Correct for albumin by adding 2.5 for every 1 g/dL the albumin is below 4.0 (normal gap about 12 ± 2 in Harriet Lane terms; this app flags > 14). Delta ratio = (AG − 12) / (24 − HCO₃): < 0.4 predominantly normal-gap acidosis · 0.4–0.8 combined high-gap + normal-gap acidosis · 0.8–2.0 predominantly high-gap acidosis · > 2.0 added metabolic alkalosis or a raised baseline HCO₃. Harriet Lane instead teaches delta gap; either method must be applied consistently.",
      "Step 5 — oxygenation (arterial samples): P/F ratio > 300 normal · 200–300 · 100–200 · < 100 are adult Berlin-style bands, shown for orientation only — in children, PARDS severity uses OI/OSI (PALICC-2), not P/F bands.",
      "Consistency check: the entered pH should match the Henderson–Hasselbalch expected pH within 0.05 — if not, suspect a transcription or lab error before treating the numbers.",
      "Lactate bands used by the analyzer: < 2 mmol/L normal · 2–4 elevated (sepsis / hypoperfusion check) · > 4 high — urgent review.",
    ],
    carePoints: [
      "The sample source changes the meaning: venous and capillary pH/pCO₂ have their own ranges, and PaO₂ from a venous or capillary sample does not reflect oxygenation reliably — the P/F ratio and A–a gradient need an arterial sample.",
      "Enter the FiO₂: without it the analyzer cannot calculate the P/F ratio or the A–a gradient.",
      "A mixed disorder is the rule in sick children, not the exception — if the compensation does not fit the formula, look for the second disorder instead of forcing the first one to fit.",
    ],
    reference:
      "ABG Analyzer in this app · acid–base approach as cited in Lab Scan (Harriet Lane 24e).",
  },
  {
    id: "gcs-scoring",
    title: "Glasgow Coma Scale — Full Scoring",
    subtitle: "Neuro — paediatric modified GCS, E + V + M",
    system: "Neuro",
    diagram: "gcs",
    intro: [
      "The GCS turns 'how awake is this child?' into a number the whole team reads the same way. This app uses the modified paediatric scale — the verbal column is written for children and infants, not adults.",
    ],
    keyPoints: [
      "Eye opening (E): 4 — Spontaneous · 3 — To voice · 2 — To pain · 1 — None.",
      "Verbal response (V): 5 — Alert / babbling / oriented words · 4 — Confused / less than usual words · 3 — Inappropriate words / cries to pain · 2 — Incomprehensible / moans to pain · 1 — None.",
      "Motor response (M): 6 — Obeys commands / normal spontaneous · 5 — Localises pain · 4 — Withdraws to pain · 3 — Abnormal flexion (decorticate) · 2 — Extension (decerebrate) · 1 — None.",
      "Total = E + V + M, from 3 to 15. Always score the BEST response.",
      "Conventional severity bands: 13–15 mild · 9–12 moderate · ≤ 8 severe. A GCS ≤ 8 should prompt urgent airway assessment, but intubation is a clinical decision (airway protection, oxygenation/ventilation, trajectory), not an automatic rule from the number alone.",
    ],
    carePoints: [
      "Record the components (E, V, M), not just the total — a falling motor score means something different from a falling verbal score, and the trend is the early-warning sign.",
      "Re-score after any intervention and whenever the child's condition changes; hand over the components and the trend, not a single number.",
      "Score what the child does, not what sedation lets them do — note sedative infusions running when the score was taken, so the next clinician reads it in context.",
    ],
    reference: "Pediatric GCS tool in this app — modified GCS for children & infants.",
  },
  {
    id: "status-epilepticus",
    title: "Status Epilepticus — Timed Pathway",
    subtitle: "Neuro — benzodiazepine first, minutes matter",
    system: "Neuro",
    intro: [
      "Status epilepticus is treated against the clock: each step of the app's pathway has a time window, and the drug changes as the minutes pass. The pathway below is the one in this app's Status Epilepticus tool (Neurocritical Care Society guideline · Harriet Lane 24e).",
    ],
    keyPoints: [
      "Step 1 (0–5 min) — stabilise airway/breathing/circulation, check bedside glucose immediately and treat hypoglycaemia, and give a benzodiazepine: lorazepam 0.1 mg/kg IV (max 4 mg); midazolam 0.2 mg/kg IV/IM/intranasal or 0.5 mg/kg buccal (max 10 mg); or rectal diazepam by age — 0.5 mg/kg (2–5 years), 0.3 mg/kg (6–11 years), 0.2 mg/kg (≥12 years), max 20 mg. If there is no response, lorazepam may be repeated once after 5–10 min and rectal diazepam once after 5 min; midazolam is a single dose — do not repeat it.",
      "Step 2 (5–15 min) — second line (one agent, full dose, with max caps): fosphenytoin 20 mg PE/kg IV (preferred where available; phenytoin 20 mg/kg IV slow with ECG/BP monitoring, max 1,500 mg), or levetiracetam 60 mg/kg IV (max 4,500 mg), or phenobarbitone 15–20 mg/kg IV (max 1,000 mg; rate no faster than 1 mg/kg/min and no more than 30 mg/min).",
      "Step 3 (> 15 min) — refractory status: ICU + anaesthesia/neurology help, secure the airway as clinically indicated, continuous EEG, and a consultant-led anaesthetic infusion (midazolam, pentobarbital or propofol infusions are the Harriet Lane refractory options; thiopental RSI is not the listed default). Look for and treat the cause in parallel.",
    ],
    carePoints: [
      "Start the timer at seizure onset, not at arrival — the pathway step is chosen by elapsed time, and the app's pathway tool runs that timer for you.",
      "Give the step-1 drug early and at the full pathway dose; a small, late benzodiazepine dose is the commonest reason seizures reach step 3.",
      "Escalate on time: if step 1 has not worked by 5 minutes, step 2 is already due — prepare the second-line drug while the first is being given.",
      "After step 3 the child is an ICU patient: airway secured, EEG monitoring and neurology involved, as the pathway states.",
    ],
    reference:
      "Status Epilepticus Pathway in this app — Neurocritical Care Society status epilepticus guideline · Harriet Lane 24e.",
  },
  {
    id: "fluids-electrolytes",
    title: "Fluids & Electrolyte Correction",
    subtitle: "Renal & Fluids — Holliday-Segar, 4-2-1, K⁺ and Na⁺ deficits",
    system: "Renal & Fluids",
    diagram: "fluids",
    intro: [
      "Maintenance fluids and deficit correction are the two calculations behind most fluid orders. Both live in this app — the IV Fluids tool and the Electrolyte Correction section — and this topic is their rule set.",
    ],
    keyPoints: [
      "Holliday-Segar daily maintenance: 100 mL/kg/day for the first 10 kg · 50 mL/kg/day for each kg from 11–20 kg · 20 mL/kg/day for each kg above 20 kg. Caveats: it is not suitable as a stand-alone rule in the first 14 days of life, and total maintenance is usually capped around 120 mL/hr in larger children unless cardiac/hepatic/renal pathology or losses dictate otherwise — follow local protocol.",
      "The same rule by the hour (4-2-1): 4 mL/kg/hr for the first 10 kg · add 2 mL/kg/hr for each kg from 11–20 kg · add 1 mL/kg/hr for each kg above 20 kg.",
      "The formulary's maintenance-fluid entry names the preferred fluid: 0.9% NaCl + 5% dextrose ± KCl 20 mmol/L (per electrolytes). Above 60 kg the app shows Holliday-Segar in full and warns that many units cap total fluids in larger children — confirm with your unit protocol.",
      "Potassium deficit (mEq) = (target − actual) × 0.3 × weight (kg) — the factor 0.3 is the one this app's correction section uses.",
      "Potassium infusion limits in this app's correction section (conservative app limits for routine correction — NOT the Harriet Lane severe-hypokalaemia maxima): maximum 0.3 mEq/kg/hr peripherally and 0.5 mEq/kg/hr centrally; standard concentration 0.04 mmol/mL, or 0.08 mmol/mL for central lines or fluid-restricted patients; KCl stock is 2 mEq/mL. Cross-reference: the drug calculator's severe-hypokalaemia regimen (Harriet Lane 24e p.1177) is 0.5-1 mEq/kg/dose as 0.5 mEq/kg/hr x 1-2 hr, max rate 1 mEq/kg/hr in critical situations with ECG monitoring over 0.5 mEq/kg/hr, peripheral concentration max 40 mEq/L and central 150-200 mEq/L — that monitored severe regimen sits above these conservative correction-section limits, so follow local policy and specialist direction for severe hypokalaemia rather than mixing the two rule sets.",
      "Before a potassium infusion, the correction section's checklist must be complete: renal function / urine output checked, ECG monitoring, and magnesium checked.",
      "Sodium deficit (mEq) = (target − actual) × 0.6 × weight (kg) — the factor 0.6 is the one this app's correction section uses.",
    ],
    carePoints: [
      "Maintenance is a starting prescription, not a set-and-forget rate — it is reviewed against intake, output, weight and electrolytes, and the app's Fluid Balance chart is where that review happens.",
      "Never give potassium faster than the route allows: the correction section's conservative peripheral limit (0.3 mEq/kg/hr) exists because of vein and cardiac risk — if the calculated rate exceeds it, the answer is a central line and monitoring, not a faster peripheral infusion. The only faster route in this app is the separately labelled Harriet Lane severe-hypokalaemia regimen in the drug calculator, with its own ECG/concentration limits.",
      "Correct the magnesium as well: the pre-infusion checklist includes it because potassium is hard to correct while magnesium is low.",
    ],
    reference:
      "IV Fluids tool, Electrolyte Correction section and Maintenance IV Fluids formulary entry in this app · Harriet Lane 24e · Nelson 22e.",
  },
  {
    id: "aki-kdigo",
    title: "Acute Kidney Injury — KDIGO Staging & Urine Output",
    subtitle: "Renal & Fluids — creatinine, urine output, nephrotoxins",
    system: "Renal & Fluids",
    diagram: "aki",
    intro: [
      "AKI is staged with KDIGO criteria — change from baseline creatinine plus urine output — at the points where decisions are made: Lab Scan interpretation, the Fluid Balance chart, and drug pages. This topic gathers those points with the staging thresholds.",
    ],
    keyPoints: [
      "Lab Scan's own interpretation line for a raised creatinine: stage any AKI with KDIGO criteria — change from baseline creatinine plus urine output — and review nephrotoxic drugs and perfusion.",
      "Oliguria thresholds are age-dependent: below 1 mL/kg/hr in infants and below 0.5 mL/kg/hr in children/adolescents, sustained for at least 6 hours (Harriet Lane 24e). The KDIGO urine-output criterion itself is < 0.5 mL/kg/hr for 6 hours. This app's Fluid Balance chart flags < 1 mL/kg/hr as an early warning — that is an app warning level (the infant threshold), not the KDIGO criterion for every age.",
      "Proteinuria is classified the KDIGO way in Lab Scan: spot urine protein/creatinine < 0.2 mg/mg is normal over 2 years of age (< 0.5 at 6–24 months) and > 2 mg/mg is nephrotic-range; 24-hour protein is BSA-based in children (normal < 4 mg/m²/hr, nephrotic-range > 40 mg/m²/hr).",
      "Drug pages flag renal risk in two honest levels: drugs with a renal dose-adjustment table in the app say so, and well-known renally-cleared drugs without a table carry a caution to check the monograph or pharmacy — the app never invents a renal dose.",
    ],
    carePoints: [
      "Chart intake and output strictly: the oliguria flag is only as good as the chart — the Fluid Balance tool computes mL/kg/hr live so a falling trend is seen during the shift, not after it.",
      "When creatinine rises, work the app's own three checks: What is the change from baseline? What is the urine output doing? Which nephrotoxic drugs is this child on, and how is perfusion?",
      "KDIGO staging in brief (children; neonatal modified KDIGO differs — use a neonatal reference for newborns): Stage 1 — creatinine 1.5–1.9× baseline or urine < 0.5 mL/kg/hr for 6–12 h. Stage 2 — creatinine 2.0–2.9× baseline or urine < 0.5 for ≥ 12 h. Stage 3 — creatinine ≥ 3× baseline (or ≥ 4 mg/dL, or dialysis) or urine < 0.3 for ≥ 24 h or anuria ≥ 12 h. Always stage against the child's own baseline, not a population normal.",
    ],
    reference:
      "Lab Scan interpretation, Fluid Balance chart and renal flags in this app · KDIGO as cited in those tools · Harriet Lane 24e.",
  },
  {
    id: "sepsis-phoenix",
    title: "Sepsis — Recognition & the First Hour",
    subtitle: "Sepsis — Phoenix definition and SSC treatment timing",
    system: "Sepsis",
    diagram: "sepsis",
    intro: [
      "Sepsis care in this app uses the Phoenix Sepsis Score 2024 to define sepsis objectively once infection is suspected, alongside Surviving Sepsis Campaign timing for treatment. Phoenix is a definition/stratification score, not an early screening trigger — do not wait for a score before treating a child you suspect is septic.",
    ],
    keyPoints: [
      "The Phoenix score has four domains: respiratory (max 3), cardiovascular (max 6), coagulation (max 2) and neurological (max 2) — the neurological domain is driven by the GCS and whether both pupils are fixed.",
      "Phoenix sepsis = suspected or confirmed infection PLUS a total score of ≥ 2 (a score ≥ 2 without infection is not Phoenix sepsis). Septic shock = Phoenix sepsis PLUS a cardiovascular domain score of ≥ 1.",
      "Treatment timing (Surviving Sepsis Campaign, children): blood cultures and empiric antibiotics within 1 hour of recognition for septic shock; within 3 hours after evaluation for sepsis-associated organ dysfunction without shock. IV access and fluid resuscitation assessment run in parallel — there is no blanket 1-hour antibiotic rule for every Phoenix-positive child.",
      "Lactate supports the picture, but the ABG Analyzer bands (< 2 normal · 2–4 elevated · > 4 high) are app bands, not Phoenix thresholds — in the Phoenix cardiovascular domain, lactate only scores from ≥ 5 mmol/L.",
    ],
    carePoints: [
      "Score early and re-score: the Phoenix tool in this app takes under a minute, and a rising score is itself an escalation trigger.",
      "The antibiotic clock starts at recognition: within 1 hour for septic shock, within 3 hours after evaluation for sepsis-associated organ dysfunction without shock — cultures first only if they do not delay the dose.",
      "Fluid is an assessment, not an automatic volume: the bundle says fluid resuscitation assessment — reassess perfusion after each step rather than running a fixed total.",
    ],
    reference:
      "Phoenix Sepsis Score tool in this app — Schlapbach et al. JAMA 2024;331(8):665–674 · Surviving Sepsis Campaign Paediatric guidance (as cited in this app's formulary).",
  },
  {
    id: "neonatal-jaundice",
    title: "Neonatal Jaundice — Plotting, Not Guessing",
    subtitle: "Neonatal — hour-specific bilirubin, AAP 2022",
    system: "Neonatal",
    diagram: "jaundice",
    intro: [
      "Neonatal bilirubin has no single 'normal range' — Lab Scan refuses to flag it against one. The value only means something plotted against the baby's age in hours, which is the AAP 2022 approach this topic follows.",
    ],
    keyPoints: [
      "Neonates: no fixed range — bilirubin is plotted against age in hours. AAP 2022 (infants ≥ 35 weeks): phototherapy and exchange-transfusion thresholds are hour-specific curves set by gestational age.",
      "Thresholds are lowered by neurotoxicity risk factors: albumin < 3.0 g/dL, isoimmune haemolytic disease, G6PD deficiency or other haemolysis, sepsis, and clinical instability in the last 24 hours.",
      "The Bhutani nomogram zones predict later significant hyperbilirubinaemia: above the 95th percentile is the high-risk zone.",
      "Escalation is judged by proximity to the exchange-transfusion threshold for that baby (gestation, age in hours, risk factors) — a level within about 2 mg/dL of the exchange threshold, or signs of acute bilirubin encephalopathy, is an emergency. There is no universal 25 mg/dL emergency number: a lower value can be an emergency in a preterm or high-risk baby.",
      "Direct (conjugated) bilirubin is abnormal above 1.0 mg/dL when total bilirubin is ≤ 5 mg/dL, or above 20% of the total when total is > 5 mg/dL (AAP/NASPGHAN) — that baby needs a cholestasis workup, not just phototherapy. (Harriet Lane's older > 2 mg/dL wording is less sensitive; modern guidance governs here.)",
    ],
    carePoints: [
      "Always read a neonatal bilirubin with three companions: the age in hours, the gestational age, and the risk-factor list — the same number is routine in one baby and an emergency in another.",
      "A rising direct fraction changes the problem entirely: recheck the direct bilirubin whenever the total is high, so cholestasis is not missed behind a 'physiological' label.",
    ],
    reference:
      "Lab Scan LFT panel in this app — Harriet Lane 24e · AAP 2022 hyperbilirubinaemia guideline.",
  },
  {
    id: "neonatal-rds",
    title: "Neonatal RDS & Surfactant Therapy",
    subtitle: "Neonatal — what the formulary entry carries",
    system: "Neonatal",
    diagram: "rds",
    intro: [
      "This topic teaches surfactant therapy for neonatal RDS — CPAP stabilisation with early selective rescue, doses, handling and monitoring — and flags what it does not cover.",
    ],
    keyPoints: [
      "Beractant (Survanta): 100 mg/kg intratracheally (4 mL/kg of the 25 mg/mL preparation). Divide the dose into 4 aliquots and position the neonate in different positions. May repeat every 6 hours, up to 4 doses.",
      "Poractant (Curosurf): initial dose 200 mg/kg intratracheally (2.5 mL/kg of the 80 mg/mL preparation); repeat 100 mg/kg (1.25 mL/kg) every 12 hours if needed, maximum 2 further doses (maximum total 5 mL/kg). Some formularies allow 6–12-hourly repeats — the maximum number of doses still applies; follow the product label / local protocol.",
      "Routine prophylaxis for every baby under 27 weeks is outdated practice: stabilise on CPAP and give early selective rescue surfactant when oxygen need rises (commonly FiO₂ > 0.30 on CPAP ≥ 6 cmH₂O), by LISA/MIST where feasible. Prophylactic/very early dosing is a context decision (e.g. an intubated baby with severe RDS), not a blanket rule.",
      "Before any dose: the endotracheal tube must be confirmed in the correct position. During instillation, SpO₂ may drop transiently — monitor closely.",
      "After the dose: check SpO₂, chest X-ray and ABG within 1–2 hours — and reduce FiO₂ and ventilator settings promptly as oxygenation improves, because the improvement can be fast.",
    ],
    carePoints: [
      "Have suction, bagging and the ventilator plan ready before the dose: the transient desaturation during instillation is expected, and the entry's warning is to monitor through it, not to abandon the dose halfway.",
      "The commonest post-dose error is leaving the ventilator where it was: the entry's monitoring line is explicit — reduce FiO₂ and settings promptly after the dose.",
      "Gap, stated openly: this app carries no RDS clinical-features or CPAP-strategy protocol — this topic covers surfactant therapy only, from the formulary entry. Use your unit's neonatal guideline for diagnosis and respiratory support decisions.",
    ],
    reference:
      "Surfactant (Beractant) formulary entry in this app — WHO PF 2024 | Harriet Lane 24e | ERS 2023.",
  },
];

/* ------------------------------------------------------------------ */
/* Clinical-topic MCQs — correct answers are exact statements from     */
/* the topic content above; `category` groups them for Exam Mode.      */
/* ------------------------------------------------------------------ */

export interface CategorisedMcq extends SafetyMcq {
  category: string;
}

export const TOPIC_MCQ: CategorisedMcq[] = [
  {
    question: "In severe PARDS, which SpO₂ range is acceptable (permissive hypoxaemia)?",
    options: ["92–97%", "88–92%", "95–100%", "80–85%"],
    correctIndex: 1,
    explanation: "PALICC-2: 92–97% for mild–moderate PARDS and 88–92% acceptable in severe PARDS (permissive hypoxaemia).",
    reference: "Ventilator Basics — PALICC-2",
    category: "Respiratory",
  },
  {
    question: "What is the driving pressure target in lung-protective ventilation?",
    options: ["≤ 10 cmH₂O", "≤ 15 cmH₂O", "≤ 20 cmH₂O", "≤ 25 cmH₂O"],
    correctIndex: 1,
    explanation: "Driving pressure (plateau − PEEP) target is ≤ 15 cmH₂O, with plateau ≤ 28 cmH₂O (PALICC-2).",
    reference: "Ventilator Basics — PALICC-2",
    category: "Respiratory",
  },
  {
    question: "By Winter's formula, the expected pCO₂ in metabolic acidosis is…",
    options: ["1.5 × HCO₃ + 8 (±2)", "HCO₃ + 15", "40 − HCO₃", "1.5 × HCO₃ − 8"],
    correctIndex: 0,
    explanation: "Winter's formula: expected pCO₂ = 1.5 × HCO₃ + 8 (±2) in metabolic acidosis; outside that band means a second disorder.",
    reference: "ABG Interpretation — ABG Analyzer in this app",
    category: "Respiratory",
  },
  {
    question: "The anion gap is calculated as…",
    options: ["Na + Cl + HCO₃", "Na − (Cl + HCO₃)", "(Na + K) − Cl", "Cl − (Na + HCO₃)"],
    correctIndex: 1,
    explanation: "Anion gap = Na − (Cl + HCO₃), corrected upward for low albumin.",
    reference: "ABG Interpretation — ABG Analyzer in this app",
    category: "Respiratory",
  },
  {
    question: "A GCS of 8 or less is interpreted in this app as…",
    options: ["Mild impairment", "Moderate impairment", "Severe impairment — consider intubation", "Normal for age"],
    correctIndex: 2,
    explanation: "≤ 8 is the severe band (13–15 mild, 9–12 moderate); intubation is a clinical airway decision, not automatic from the score.",
    reference: "GCS — Pediatric GCS tool in this app",
    category: "Neuro",
  },
  {
    question: "The best possible GCS total is…",
    options: ["10", "12", "15", "20"],
    correctIndex: 2,
    explanation: "E4 + V5 + M6 = 15 is the maximum; the minimum is 3.",
    reference: "GCS — Pediatric GCS tool in this app",
    category: "Neuro",
  },
  {
    question: "The first-line (0–5 min) treatment in the status epilepticus pathway is…",
    options: ["Phenytoin 20 mg/kg IV", "Lorazepam 0.1 mg/kg IV", "Levetiracetam 40–60 mg/kg IV", "Thiopental RSI"],
    correctIndex: 1,
    explanation: "Benzodiazepine first in 0–5 min (with glucose check); second-line agents follow at 5–15 min.",
    reference: "Status Epilepticus Pathway in this app — Neurocritical Care Society · Harriet Lane 24e",
    category: "Neuro",
  },
  {
    question: "Step 2 of the status epilepticus pathway runs in which time window?",
    options: ["0–5 min", "5–15 min", "15–30 min", "After 1 hour"],
    correctIndex: 1,
    explanation: "Step 2 (second-line) runs at 5–15 min in the Harriet Lane/AES timed pathway.",
    reference: "Status Epilepticus Pathway in this app — Neurocritical Care Society · Harriet Lane 24e",
    category: "Neuro",
  },
  {
    question: "By the 4-2-1 rule, the hourly maintenance rate for the first 10 kg is…",
    options: ["1 mL/kg/hr", "2 mL/kg/hr", "4 mL/kg/hr", "10 mL/kg/hr"],
    correctIndex: 2,
    explanation: "4-2-1: 4 mL/kg/hr for the first 10 kg, then 2, then 1 (with neonatal/total-cap caveats).",
    reference: "Fluids & Electrolytes — IV Fluids tool in this app",
    category: "Renal & Fluids",
  },
  {
    question: "The potassium deficit formula in this app's correction section is…",
    options: [
      "(target − actual) × 0.3 × weight",
      "(target − actual) × 0.6 × weight",
      "(target − actual) × weight",
      "actual × 0.3 × weight",
    ],
    correctIndex: 0,
    explanation: "This app's potassium deficit factor is 0.3 × weight; 0.6 is the sodium factor.",
    reference: "Fluids & Electrolytes — Electrolyte Correction section in this app",
    category: "Renal & Fluids",
  },
  {
    question: "What is the KDIGO urine-output criterion for AKI (children)?",
    options: ["< 0.5 mL/kg/hr for 6 hours", "< 1 mL/kg/hr for 1 hour", "< 2 mL/kg/hr for 6 hours", "< 0.1 mL/kg/hr for 24 hours"],
    correctIndex: 0,
    explanation: "KDIGO urine criterion is < 0.5 mL/kg/hr for 6 h. The app's < 1 flag is an early warning (infant oliguria threshold), not KDIGO for all ages.",
    reference: "AKI — KDIGO criteria (app Fluid Balance < 1 flag is an early warning, the infant threshold)",
    category: "Renal & Fluids",
  },
  {
    question: "Per Lab Scan's interpretation, AKI is staged using…",
    options: [
      "KDIGO criteria — change from baseline creatinine plus urine output",
      "The urine colour and smell",
      "Blood pressure alone",
      "The PEWS score",
    ],
    correctIndex: 0,
    explanation: "AKI is staged by change from baseline creatinine plus urine output (KDIGO), not by a single value alone.",
    reference: "AKI — Lab Scan interpretation in this app (KDIGO)",
    category: "Renal & Fluids",
  },
  {
    question: "Phoenix sepsis is defined as suspected/confirmed infection plus a total score of…",
    options: ["≥ 1", "≥ 2", "≥ 4", "≥ 6"],
    correctIndex: 1,
    explanation: "Phoenix sepsis needs suspected/confirmed infection plus score ≥ 2; shock adds cardiovascular score ≥ 1.",
    reference: "Sepsis — Phoenix Sepsis Score tool (JAMA 2024)",
    category: "Sepsis",
  },
  {
    question: "A child has septic shock (Phoenix sepsis + cardiovascular score ≥ 1). Empiric antibiotics should be given within…",
    options: ["15 minutes", "1 hour of recognition", "4 hours", "The same shift"],
    correctIndex: 1,
    explanation: "Septic shock: antibiotics within 1 h. Sepsis-associated organ dysfunction without shock: within 3 h after evaluation (SSC children).",
    reference: "Sepsis — Surviving Sepsis Campaign (children): shock ≤ 1 h; organ dysfunction without shock ≤ 3 h after evaluation",
    category: "Sepsis",
  },
  {
    question: "When is neonatal hyperbilirubinaemia an escalation emergency?",
    options: ["Only above 25 mg/dL in every baby", "Only above 40 mg/dL", "When within about 2 mg/dL of that baby's exchange threshold, or with encephalopathy signs", "Never — phototherapy always suffices"],
    correctIndex: 2,
    explanation: "Escalation depends on proximity (≈2 mg/dL) to that baby's exchange threshold and encephalopathy signs — no universal 25 mg/dL number.",
    reference: "Neonatal Jaundice — AAP 2022, as cited in Lab Scan",
    category: "Neonatal",
  },
  {
    question: "Direct bilirubin suggesting cholestasis is…",
    options: ["> 0.5 mg/dL in all cases", "> 1 mg/dL if total ≤ 5 mg/dL, or > 20% of total if total > 5 mg/dL", "> 5 mg/dL", "Any detectable direct fraction"],
    correctIndex: 1,
    explanation: "Direct bilirubin > 1 mg/dL (total ≤ 5) or > 20% of total (total > 5) is cholestasis until proven otherwise.",
    reference: "Neonatal Jaundice — Lab Scan LFT panel in this app",
    category: "Neonatal",
  },
  {
    question: "The beractant (Survanta) dose for neonatal RDS is…",
    options: ["25 mg/kg orally", "100 mg/kg intratracheally (4 mL/kg)", "200 mg/kg IV", "4 mg/kg intratracheally"],
    correctIndex: 1,
    explanation: "Beractant 100 mg/kg intratracheally (4 mL/kg), in aliquots with position changes; may repeat 6-hourly to 4 doses.",
    reference: "Neonatal RDS — Surfactant formulary entry in this app",
    category: "Neonatal",
  },
  {
    question: "After a surfactant dose, the formulary entry says to…",
    options: [
      "Increase FiO₂ for one hour",
      "Reduce FiO₂ and ventilator settings promptly as oxygenation improves",
      "Stop all ventilation for 6 hours",
      "Repeat the dose immediately",
    ],
    correctIndex: 1,
    explanation: "Surfactant can improve oxygenation fast — leaving FiO₂/pressures unchanged risks hyperoxia and air leak; wean promptly.",
    reference: "Neonatal RDS — Surfactant formulary entry in this app",
    category: "Neonatal",
  },
];

/* Truthful topic counts (audit F-17): 44 topics total, of which only
 * those with a diagram field are illustrated (lesions all carry a
 * diagram/schematic; most JCI topics and one clinical topic do not).
 * Never describe all 44 as illustrated. */
export const TOTAL_STUDY_TOPICS =
  STUDY_TOPICS.length + ALL_JCI_TOPICS.length + CLINICAL_TOPICS.length;
export const ILLUSTRATED_STUDY_TOPICS =
  STUDY_TOPICS.length +
  ALL_JCI_TOPICS.filter((t) => t.diagram).length +
  CLINICAL_TOPICS.filter((t) => t.diagram).length;
