/**
 * Daily Pearl — one short clinical pearl per day, rotating by date.
 *
 * Every pearl below is taken from text that already exists inside this
 * app — the cardiac post-op pathways (constants/lesionPathways.ts),
 * the JET / LCOS / Post-Op Hypertension cards (components/cardiac/)
 * and the pathway SpO2 targets. `source` names the in-app card or
 * pathway the line comes from. Pearls marked "unit practice" in their
 * source (furosemide prophylaxis timing, cyanosed-child Hb target,
 * lactate < 2) were NOT found in Harriet Lane 24e on audit
 * (2026-12-12 F-29) and must not be presented as Harriet Lane
 * guidance. `prompt` is a discriminating flashcard question for that
 * specific pearl (audit F-30) — fronts must never repeat by source.
 */

export interface Pearl {
  text: string;
  source: string;
  /** Discriminating flashcard front for this one pearl. */
  prompt: string;
}

export const PEARLS: Pearl[] = [
  { text: "Cool the child to 35 degrees (consultant-led, with paralysis to prevent shivering and a planned rewarming strategy) — this may be needed for a couple of days until the oedema settles and the JET resolves.", source: "JET Protocol" , prompt: "JET: to what temperature is the child cooled, and for how long may it be needed?" },
  { text: "If cooling, the child MUST be paralysed to prevent shivering and extra oxygen consumption.", source: "JET Protocol" , prompt: "JET cooling: what must the child be given to stop shivering?" },
  { text: "Check electrolytes — K, Mg, Ca — and keep them within target range.", source: "JET Protocol" , prompt: "JET: which electrolytes are checked and kept in target range?" },
  { text: "Amiodarone is the usual first-line drug for JET.", source: "JET Protocol" , prompt: "JET: what is the usual first-line drug?" },
  { text: "Overdrive suppression / AV-sequential pacing via the epicardial pacing wires can restore AV synchrony in JET.", source: "JET Protocol" , prompt: "JET: how can epicardial pacing wires restore AV synchrony?" },
  { text: "Fluid boluses in cardiac children are 5–10 mL/kg (NOT 20 mL/kg) — a little, more often, rather than overloading a failing heart.", source: "LCOS — Low Cardiac Output" , prompt: "Cardiac child needing fluid: what bolus size, and why not 20 mL/kg?" },
  { text: "Blood gas — metabolic acidosis or rising lactate (unit target < 2) means tissues are under-supplied.", source: "LCOS — Low Cardiac Output (unit practice — lactate target not in Harriet Lane 24e)", prompt: "LCOS: what lactate level should be aimed for, and what does a rising lactate mean?" },
  { text: "'Swing' (pulsus paradoxus) on the arterial trace often = hypovolaemia — needs fluid regardless of the BP numbers.", source: "LCOS — Low Cardiac Output" , prompt: "LCOS: what does 'swing' (pulsus paradoxus) on the arterial trace often mean?" },
  { text: "Filling pressures (CVP ± LAP) — falling = needs a fluid bolus; rising = consider cardiac tamponade.", source: "LCOS — Low Cardiac Output" , prompt: "LCOS: falling vs rising filling pressures (CVP ± LAP) — what does each suggest?" },
  { text: "Rewarming: as the child rewarms and vasodilates, filling pressures fall, tachycardia rises and BP falls — predictable, and may need volume.", source: "LCOS — Low Cardiac Output" , prompt: "LCOS rewarming: what happens to filling pressures, heart rate and BP as the child rewarms?" },
  { text: "Increasing tachycardia is a sign of poor cardiac output, especially in neonates.", source: "LCOS — Low Cardiac Output" , prompt: "LCOS in a neonate: what heart-rate trend signals poor cardiac output?" },
  { text: "Cooling to 35 degrees reduces metabolic demand in a low cardiac output state (the child MUST be paralysed).", source: "LCOS — Low Cardiac Output" , prompt: "LCOS: why cool to 35 degrees, and what must accompany cooling?" },
  { text: "NEVER give rapid boluses after an arterial switch — poorly compliant LV (infusion only).", source: "Post-Op Hypertension" , prompt: "After arterial switch: why must rapid fluid boluses never be given?" },
  { text: "Exclude residual coarctation — ECHO & 4-limb BP (gradient ≤ 15 mmHg between upper and lower limb = normal).", source: "Post-Op Hypertension" , prompt: "Post-op hypertension: how is residual coarctation excluded, and what limb gradient is normal?" },
  { text: "Prophylactic early diuretics < 12 hrs post-op: furosemide 0.5–1 mg/kg up to 6-hourly (unit practice — timing/dose not in Harriet Lane 24e; follow local protocol).", source: "Post-Op Hypertension (unit practice)" , prompt: "Post-op hypertension (unit practice): when are prophylactic diuretics started, and at what furosemide dose?" },
  { text: "Thiocyanate levels daily on all sodium nitroprusside patients — maintain < 60 micrograms/mL.", source: "Post-Op Hypertension" , prompt: "On sodium nitroprusside: how often are thiocyanate levels checked, and below what level kept?" },
  { text: "Keep Hb around normal — cyanosed children need Hb around 12–14 for oxygen delivery (unit practice target — not in Harriet Lane 24e; follow local protocol).", source: "Post-Bypass Blood Products (unit practice)" , prompt: "Cyanosed child (unit practice): around what Hb is kept for oxygen delivery?" },
  { text: "Band too loose: saturations remain high (high 80s and 90s) — usually far more dangerous than too tight.", source: "PA Band pathway" , prompt: "PA band too loose: what saturations are seen, and why is it dangerous?" },
  { text: "No numeric saturation target after a PA band is stated in Nelson 22e or Harriet Lane 24e text searched — the target is set by the operating team for that child, not taken from an app figure.", source: "PA Band pathway" , prompt: "After a PA band: who sets the saturation target, and why does the app give no number?" },
  { text: "Saturations < 70% after a BT shunt — investigate to eliminate shunt blockage.", source: "BT Shunt pathway" , prompt: "After a BT shunt: saturations below what level mean investigate for shunt blockage?" },
  { text: "Record diastolic BP, and any metabolic acidosis or rising lactates together with saturations, to detect over-shunting.", source: "BT Shunt pathway" , prompt: "BT shunt over-shunting: which three things are recorded together with saturations?" },
  { text: "Observe and record pulses, perfusion and warmth of the right arm after a BT shunt — blood flow may be reduced if the right subclavian artery was used.", source: "BT Shunt pathway" , prompt: "After a BT shunt using the right subclavian artery: what is observed in the right arm?" },
  { text: "Aspirin is commenced when tolerating feeds; the heparin infusion is stopped when the second dose of aspirin is given.", source: "BT Shunt pathway" , prompt: "BT shunt: when is aspirin started, and when is the heparin infusion stopped?" },
  { text: "Consider closed-circuit suction for the first 48 hours post-op.", source: "Cardiac Surgery pathways" , prompt: "Post-op cardiac suction: what circuit type is considered for the first 48 hours?" },
  { text: "Insert the suction catheter only to the length of the ETT; do not use saline before assessing secretions — only if needed.", source: "Cardiac Surgery pathways" , prompt: "Suction technique: how far is the catheter inserted, and when is saline used?" },
  { text: "Post-op chest X-ray to exclude pneumothorax after PDA ligation — these children rarely have a chest drain.", source: "PDA Ligation pathway" , prompt: "After PDA ligation: why is a post-op chest X-ray done despite rarely having a drain?" },
  { text: "After coarctation repair, post-op saturations should be normal (> 95%) and gases kept within normal limits.", source: "Coarctation Repair pathway" , prompt: "After coarctation repair: what saturations and gases are expected post-op?" },
  { text: "Record a 4-limb blood pressure on return from theatre after coarctation repair.", source: "Coarctation Repair pathway" , prompt: "After coarctation repair: what blood-pressure check is recorded on return from theatre?" },
  { text: "Arterial pressure monitoring is essential while the patient is receiving IV antihypertensive or vasodilator drugs.", source: "Cardiac Surgery pathways" , prompt: "On IV antihypertensive/vasodilator drugs: what monitoring is essential?" },
  { text: "Any change in EtCO2 / PaCO2 after a PA band — report to the senior doctor immediately.", source: "PA Band pathway" , prompt: "After a PA band: what gas change must be reported to the senior doctor immediately?" },
];

/** The pearl for a given date — rotates daily through the list. */
export function pearlForDate(date: Date): Pearl {
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86_400_000);
  return PEARLS[dayOfYear % PEARLS.length];
}
