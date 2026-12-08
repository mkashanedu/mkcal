/**
 * Roz ka Pearl — one short clinical pearl per day, rotating by date.
 *
 * Every pearl below is taken from text that already exists inside this
 * app — the cardiac post-op pathways (constants/lesionPathways.ts),
 * the JET / LCOS / Post-Op Hypertension cards (components/cardiac/)
 * and the pathway SpO2 targets. They are reproduced verbatim in
 * substance; no new clinical claim has been added. `source` names the
 * in-app card or pathway the line comes from.
 */

export interface Pearl {
  text: string;
  source: string;
}

export const PEARLS: Pearl[] = [
  { text: "Cool the child to 35 degrees — this may be needed for a couple of days until the oedema settles and the JET resolves.", source: "JET Protocol" },
  { text: "If cooling, the child MUST be paralysed to prevent shivering and extra oxygen consumption.", source: "JET Protocol" },
  { text: "Check electrolytes — K, Mg, Ca — and keep them within target range.", source: "JET Protocol" },
  { text: "Amiodarone is the usual first-line drug for JET.", source: "JET Protocol" },
  { text: "Overdrive suppression / AV-sequential pacing via the epicardial pacing wires can restore AV synchrony in JET.", source: "JET Protocol" },
  { text: "Fluid boluses in cardiac children are 5–10 mL/kg (NOT 20 mL/kg) — a little, more often, rather than overloading a failing heart.", source: "LCOS — Low Cardiac Output" },
  { text: "Blood gas — metabolic acidosis or rising lactate (should be < 2) means tissues are under-supplied.", source: "LCOS — Low Cardiac Output" },
  { text: "'Swing' (pulsus paradoxus) on the arterial trace often = hypovolaemia — needs fluid regardless of the BP numbers.", source: "LCOS — Low Cardiac Output" },
  { text: "Filling pressures (CVP ± LAP) — falling = needs a fluid bolus; rising = consider cardiac tamponade.", source: "LCOS — Low Cardiac Output" },
  { text: "Rewarming: as the child rewarms and vasodilates, filling pressures fall, tachycardia rises and BP falls — predictable, and may need volume.", source: "LCOS — Low Cardiac Output" },
  { text: "Increasing tachycardia is a sign of poor cardiac output, especially in neonates.", source: "LCOS — Low Cardiac Output" },
  { text: "Cooling to 35 degrees reduces metabolic demand in a low cardiac output state (the child MUST be paralysed).", source: "LCOS — Low Cardiac Output" },
  { text: "NEVER give rapid boluses after an arterial switch — poorly compliant LV (infusion only).", source: "Post-Op Hypertension" },
  { text: "Exclude residual coarctation — ECHO & 4-limb BP (gradient ≤ 15 mmHg between upper and lower limb = normal).", source: "Post-Op Hypertension" },
  { text: "Prophylactic early diuretics < 12 hrs post-op: furosemide 0.5–1 mg/kg up to 6-hourly.", source: "Post-Op Hypertension" },
  { text: "Thiocyanate levels daily on all sodium nitroprusside patients — maintain < 60 micrograms/mL.", source: "Post-Op Hypertension" },
  { text: "Keep Hb around normal — cyanosed children need Hb around 12–14 for oxygen delivery.", source: "Post-Bypass Blood Products" },
  { text: "Band too loose: saturations remain high (high 80s and 90s) — usually far more dangerous than too tight.", source: "PA Band pathway" },
  { text: "Acceptable oxygen saturations after a PA band are usually 75–85%.", source: "PA Band pathway" },
  { text: "Saturations < 70% after a BT shunt — investigate to eliminate shunt blockage.", source: "BT Shunt pathway" },
  { text: "Record diastolic BP, and any metabolic acidosis or rising lactates together with saturations, to detect over-shunting.", source: "BT Shunt pathway" },
  { text: "Observe and record pulses, perfusion and warmth of the right arm after a BT shunt — blood flow may be reduced if the right subclavian artery was used.", source: "BT Shunt pathway" },
  { text: "Aspirin is commenced when tolerating feeds; the heparin infusion is stopped when the second dose of aspirin is given.", source: "BT Shunt pathway" },
  { text: "Consider closed-circuit suction for the first 48 hours post-op.", source: "Cardiac Surgery pathways" },
  { text: "Insert the suction catheter only to the length of the ETT; do not use saline before assessing secretions — only if needed.", source: "Cardiac Surgery pathways" },
  { text: "Post-op chest X-ray to exclude pneumothorax after PDA ligation — these children rarely have a chest drain.", source: "PDA Ligation pathway" },
  { text: "After coarctation repair, post-op saturations should be normal (> 95%) and gases kept within normal limits.", source: "Coarctation Repair pathway" },
  { text: "Record a 4-limb blood pressure on return from theatre after coarctation repair.", source: "Coarctation Repair pathway" },
  { text: "Arterial pressure monitoring is essential while the patient is receiving IV antihypertensive or vasodilator drugs.", source: "Cardiac Surgery pathways" },
  { text: "Any change in EtCO2 / PaCO2 after a PA band — report to the senior doctor immediately.", source: "PA Band pathway" },
];

/** The pearl for a given date — rotates daily through the list. */
export function pearlForDate(date: Date): Pearl {
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86_400_000);
  return PEARLS[dayOfYear % PEARLS.length];
}
