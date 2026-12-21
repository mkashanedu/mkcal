// J7 safety patches (2026-12-20, LOCAL — not pushed).
// One auditable layer for the dangerous AMBIG / unproven rows triaged in
// peadscal-prepublish-2026-12-20/I-ambig-triage.md, applied to BOTH
// datasets (calculator + formulary mirrors) before population ceilings,
// so a fix can never land on one screen only. Figures are factual dose
// numbers from Harriet Lane 24e or the named product label; all wording
// here is our own. No ceiling was invented: where the source states no
// maximum (amikacin conventional, aspirin anti-inflammatory) the row
// carries a warning instead of a made-up cap. Unproven calculable rows
// are made non-calculable, not deleted, so the specialist context stays
// visible. Streptokinase is deliberately NOT touched: the local-protocol
// dose is the user's standing decision (unit sheet), flagged for his
// publish decision in the J7 report.

type Row = Record<string, any>;

const nc = (r: Row, extra: string): Row => ({
  ...r,
  calculable: false,
  doseBasis: "non-calculable",
  notes: `${r.notes ?? ""} ${extra}`.trim(),
});
const addNote = (r: Row, extra: string): Row => ({
  ...r,
  notes: `${r.notes ?? ""} ${extra}`.trim(),
});

const DIGOXIN = ["digoxin", "f-digoxin-tab", "f-digoxin-syrup"];
const AMIKACIN = ["fx-amikacin-iv", "fx-amikacin-sulfate", "f-amikacin-iv", "f-amikacin-sulfate-ivInfusion"];
const ASPIRIN = ["fx-aspirin", "f-aspirin-tablet"];
const PTU = ["fx-propylthiouracil", "f-propylthiouracil-syrup"];

export function applyClinicalSafetyPatches<T>(id: string, input: T[]): T[] {
  let rows = (input as Row[]).map((r) => ({ ...r }));

  if (DIGOXIN.includes(id)) {
    // Conservative boundary: at the 10th birthday the LOWER older-child
    // band applies (HL table splits 2-10 yr vs over 10 yr and gives
    // once-daily maintenance from 10 yr; a heavy 10-11 yr child must
    // never get the higher younger-band dose).
    rows = rows.map((r) => {
      if (r.minAgeMonths === 24 && r.maxAgeMonths === 132)
        return addNote({ ...r, maxAgeMonths: 120, maxAgeExclusive: true,
          label: String(r.label).replace(/2(?: to |-)(?:10) (?:years|yr)/, "2 yr to under 10 yr") },
          "Boundary: from the 10th birthday the lower older-child row is used (conservative).");
      if (r.minAgeMonths === 132)
        return addNote({ ...r, minAgeMonths: 120, minAgeExclusive: false,
          // K3: drop the pre-J7 "encoded from 11 yr" wording the boundary move contradicted
          notes: String(r.notes ?? "")
            .replace("(encoded from 11 yr so it cannot overlap the 2-10 yr row; daily total)", "(daily total)")
            .replace(/Through age 10 yr maintenance is divided twice daily \([^)]*\)\./,
              "Under 10 yr maintenance is divided twice daily; from the 10th birthday once daily."),
          label: String(r.label).replace("11 yr and over", "10 yr and over")
            .replace(/\s*\((?:HL band above|HL over-10-yr band)[^)]*\)/, /^Maintenance/.test(String(r.label)) ? " (daily total, once daily)" : "") },
          "Boundary: this lower band starts at the 10th birthday (conservative; HL wording splits around 10 yr). Cardiology to confirm.");
      return r;
    });
  }

  if (AMIKACIN.includes(id))
    rows = rows.map((r) => /conventional/.test(r.label ?? "")
      ? addNote({ ...r, label: `${r.label} — TDM, no HL conventional gram ceiling` },
          "WARNING: HL states a 1.5 g/24 hr initial maximum in other contexts (adult/NTM); whether it caps conventional child dosing is not stated, so no cap is invented here. If the calculated daily total approaches 1.5 g, stop and confirm with pharmacy/TDM.")
      : r);

  if (ASPIRIN.includes(id))
    rows = rows.map((r) => /anti-inflammatory/.test(r.label ?? "")
      ? addNote({ ...r, label: `${r.label} — specialist only` },
          "WARNING: HL gives a 4 g/24 hr maximum in the analgesic section; its scope for anti-inflammatory dosing is not stated, so no cap is invented here. Specialist use only; if the daily total approaches 4 g, confirm with pharmacy/specialist first.")
      : r);

  if (PTU.includes(id)) {
    const out: Row[] = [];
    for (const r of rows) {
      if (r.minAgeMonths === 12 && r.perKg) {
        out.push(addNote({ ...r, maxAgeMonths: 72, maxAgeExclusive: true,
          label: String(r.label).replace("child 12 mo and over", "child 12 mo to under 6 yr") },
          "From 6 yr the fixed age bands below are used instead, so a heavy older child cannot exceed them by weight alone."));
        out.push({ min: 50, max: 150, unit: "mg/day", perKg: false, route: "Oral",
          frequency: "Every 8 hours", doseBasis: "per-day",
          label: "DAILY TOTAL — child 6 yr to under 11 yr, initial fixed dose divided Q8 hr (HL age band; NOT a single dose)",
          minAgeMonths: 72, maxAgeMonths: 132, maxAgeExclusive: true,
          notes: "Daily total, not a single dose. HL fixed initial band for this age, divided Q8 hr; specialist endocrine use. Maintenance is lower once euthyroid — see monograph." });
      } else out.push(r);
    }
    rows = out;
  }

  if (id === "fx-trimethobenzamide-hcl" || id === "f-trimethobenzamide-hcl-ivInfusion") {
    rows = rows.map((r) => addNote({ ...r, maxWeightKg: 40,
      label: String(r.label).replace("12 mo and over", "12 mo and over, 40 kg and under") },
      "Above 40 kg the fixed-dose row applies; the per-kg row is not extrapolated to heavy adolescents."));
    rows.push({ value: 300, unit: "mg/dose", perKg: false, route: "Oral",
      frequency: "Three to four times daily PRN", doseBasis: "fixed",
      label: "FIXED DOSE — child 12 mo and over, over 40 kg, oral PRN (HL weight band)",
      minAgeMonths: 12, maxAgeMonths: 216, maxAgeExclusive: true,
      minWeightKg: 40, minWeightExclusive: true, maxSingleDose_num: 300, maxDose: "300 mg/dose",
      notes: "HL alternative weight band above 40 kg: 300 mg per dose TID-QID PRN. Limited paediatric data; CNS effects are common in children — use the lowest effective course." });
  }

  if (id === "thiopental") {
    const r = rows[0];
    rows = [
      { min: 3, max: 4, unit: "mg/kg", perKg: true, route: "IV",
        frequency: "Single induction dose, anaesthetist only",
        label: "Induction — neonate under 1 mo, specialist anaesthesia only (product label)",
        maxAgeMonths: 1, maxAgeExclusive: true,
        notes: "Newborn label range is lower than the child range. Airway team, ventilation and vasopressor ready; expect apnoea and hypotension." },
      { ...r, minAgeMonths: 1, frequency: "Single induction dose, titrated by anaesthetist",
        label: "Induction (Pentothal) — age 1 mo and over, anaesthetist only (product label)",
        notes: "Infants can need more than this range per the label, but any higher dose is the anaesthetist's titrated decision, not calculated here. Neonates use the lower row above." },
    ];
  }

  if (id === "cisatracurium") {
    rows = rows.map((r, i) => {
      if (i === 0) return { ...r, min: 0.1, max: 0.15, minAgeMonths: 1,
        label: "Intubation bolus — age 1 mo and over, anaesthetist/ICU only (product label)",
        notes: "Label paediatric range (studied 1 mo-12 yr) is 0.1-0.15 mg/kg; neonatal use is not established, so no neonatal dose is calculated. Older/heavier patients per anaesthetist. Onset 3-5 min — not for RSI." };
      if (i === 1) return { ...r, minAgeMonths: 1,
        label: "Maintenance bolus — age 1 mo and over, by TOF (product label)" };
      return { ...r, min: 1, max: 2, minAgeMonths: 24,
        label: "Infusion — age 2 yr and over, label maintenance range, TOF-guided",
        notes: "Product-label surgical infusion from 2 yr: a higher initial rate (3 mcg/kg/min) then 1-2 mcg/kg/min. Wider ICU consensus rates and any use under 2 yr are specialist protocol and are not calculated from this row. Sedation/analgesia mandatory; titrate by TOF." };
    });
  }

  if (id === "cephradine")
    rows = rows.map((r) => addNote({ ...r, minAgeMonths: 9, minAgeExclusive: true,
      label: String(r.label).replace("(age: at least 1 mo)", "").replace("Oral (Velosef)", "Oral (Velosef) — age over 9 mo") },
      "Label population starts after 9 months; younger infants are not dosed from this row."));

  if (id === "teicoplanin")
    rows = rows.map((r, i) => addNote({ ...r, minAgeMonths: 2, maxAgeMonths: 144, maxAgeExclusive: true,
      label: i === 0
        ? "Loading (Targocid) — age 2 mo to under 12 yr (product label)"
        : "DAILY TOTAL — age 2 mo to under 12 yr, maintenance once daily (product label)" },
      "Neonatal/young-infant and 12 yr-and-over regimens differ on the label and are not calculated here; specialist/pharmacy and level monitoring."));

  if (id === "nalbuphine")
    rows = rows.map((r) => addNote({ ...r, minAgeMonths: 18,
      label: "Analgesia — age 18 mo and over, standard dose (product label population)" },
      "Label data under 18 months are insufficient, so no younger dose is calculated. This app range sits at/below the label child range — confirm the intended range with pharmacy before publish."));

  if (id === "entecavir") {
    // FDA label weight bands, treatment-naive, 2 yr and over, at least
    // 10 kg (DailyMed Baraclude Table 1, checked 2026-12-20).
    const bands: [number, number | null, number][] = [
      [10, 11, 0.15], [11, 14, 0.2], [14, 17, 0.25], [17, 20, 0.3],
      [20, 23, 0.35], [23, 26, 0.4], [26, 30, 0.45], [30, null, 0.5]];
    rows = bands.map(([lo, hi, mg], i) => ({
      value: mg, unit: "mg", perKg: false, route: "PO", doseBasis: "fixed",
      frequency: "Once daily on an empty stomach",
      label: `HBV treatment-naive — child 2 yr and over, ${hi ? `${i === 0 ? "" : "over "}${lo}-${hi} kg` : "over 30 kg"}, once daily (FDA label weight band)`,
      minAgeMonths: 24, maxAgeMonths: 216, maxAgeExclusive: true,
      minWeightKg: lo, ...(i > 0 ? { minWeightExclusive: true } : {}),
      ...(hi ? { maxWeightKg: hi } : {}),
      maxSingleDose_num: mg, maxDailyDose_num: mg, maxDose: `${mg} mg/day`,
      notes: "Fixed label weight band, not a per-kg calculation. No dose under 2 yr or under 10 kg. Lamivudine-experienced dosing is double and specialist-only — not calculated here. Give on an empty stomach; oral solution up to 30 kg.",
    }));
  }

  if (id === "praziquantel") {
    const r = rows[0];
    rows = [
      { ...r, min: undefined, max: undefined, value: 20,
        label: "Schistosomiasis 1-day course — age 4 yr and over, with food (FDA label species dose)",
        frequency: "3 doses in one day, every 4-6 hr (total 60 mg/kg/day)",
        notes: "Species matters: this row is the schistosomiasis figure only. Confirm species before prescribing; neurocysticercosis is a different specialist regimen with steroid cover." },
      { ...r, min: undefined, max: undefined, value: 25,
        label: "Clonorchis/Opisthorchis 1-day course — age 4 yr and over, with food (FDA label species dose)",
        frequency: "3 doses in one day, every 4-6 hr (total 75 mg/kg/day)",
        notes: "Species matters: this row is the liver-fluke figure only, not a free choice above the schistosomiasis row. Specialist input for other indications." },
    ];
  }

  if (id === "paracetamol" || id === "f-paracetamol-iv") {
    const out: Row[] = [];
    for (const r of rows) {
      if (r.minWeightKg === 50 && /IV/.test(r.route ?? "")) {
        out.push({ ...r, maxAgeMonths: 156, maxAgeExclusive: true,
          label: "IV — child 2 yr to under 13 yr, 50 kg and over (max 75 mg/kg/day, 1000 mg/dose)",
          notes: "15 mg/kg q6h or 12.5 mg/kg q4h; daily maximum 75 mg/kg up to 4000 mg, counting all routes. From 13 yr at this weight the fixed rows below apply." });
        for (const [mg, freq] of [[1000, "Every 6 hr"], [650, "Every 4 hr"]] as const)
          out.push({ value: mg, unit: "mg/dose", perKg: false, route: r.route, doseBasis: "fixed",
            frequency: freq, label: `IV fixed — age 13 yr and over, 50 kg and over, ${mg} mg ${freq.toLowerCase()} (HL)`,
            minAgeMonths: 156, maxAgeMonths: 216, maxAgeExclusive: true, minWeightKg: 50,
            maxSingleDose_num: 1000, maxDailyDose_num: 4000, maxDose: "4000 mg/day",
            notes: "HL fixed adolescent regimen at 50 kg and over: 1000 mg q6h OR 650 mg q4h, never both schedules together; maximum 4000 mg/day counting all routes. Do not apply per-kg q4h dosing to a heavy adolescent." });
      } else out.push(r);
    }
    rows = out;
  }

  if (id === "dextrose") {
    const [neo, d25] = rows;
    rows = [
      { ...neo, min: undefined, max: undefined, value: 2,
        label: "Neonatal hypoglycaemia — neonate 1 mo and under, D10 2 mL/kg (HL)",
        notes: "HL neonatal hypoglycaemia bolus is 200 mg/kg glucose = 2 mL/kg of D10, then a glucose infusion and recheck. The larger resuscitation-card volumes are a different context and are not this row. Never D25/D50 in a neonate." },
      { min: 5, max: 10, unit: "mL/kg of D10", perKg: true, route: "IV",
        frequency: "Single IV/IO bolus; recheck glucose",
        label: "Hypoglycaemia — age over 1 mo, under 5 kg, D10 weight band (HL resuscitation card)",
        minAgeMonths: 1, minAgeExclusive: true, maxAgeMonths: 216, maxAgeExclusive: true,
        maxWeightKg: 5, maxWeightExclusive: true, maxSingleDose_num: 250, maxDose: "250 mL/dose",
        notes: "HL weight bands give D10 below 5 kg (0.5-1 g/kg glucose), D25 from 5 kg. Recheck glucose and follow with an infusion per protocol." },
      { ...d25, minWeightKg: 5,
        label: "Hypoglycaemia — age over 1 mo, 5 kg and over, D25 weight band (HL resuscitation card)",
        notes: "0.5-1 g/kg glucose, single-dose ceiling 25 g (100 mL of D25). Below 5 kg use the D10 row; never D25 in a neonate. HL lists D50 only from 45 kg — specialist/local protocol, not calculated here. Recheck glucose." },
    ];
  }

  if (id === "gentamicin") {
    rows = rows.map((r, i) => i === 0 ? {
      ...r, min: undefined, max: undefined, value: 2.5,
      frequency: "Every 8 hr (conventional divided dosing, normal renal function)",
      label: "Conventional — child over 1 mo, divided Q8 hr (HL; TDM)",
      notes: "HL child with eGFR over 75: 7.5 mg/kg/day divided q8h = 2.5 mg/kg/dose. Once-daily/extended-interval regimens are centre-specific (dose, cap and levels differ) and the earlier unproven once-daily row is no longer calculated — use the local aminoglycoside protocol. Levels and renal monitoring mandatory.",
    } : r);
  }

  // ── Unproven calculable → non-calculable (specialist text stays) ──
  if (id === "propofol")
    rows = rows.map((r, i) => i === 1
      ? nc({ ...r, label: "ICU sedation — NOT calculated (off-label, specialist protocol only)" },
          "No HL ICU-sedation range exists; HL's propofol infusion is refractory status epilepticus only (see Infusions). PRIS risk — any sedation use is a consultant decision with duration/rate limits and monitoring.")
      : r);
  if (id === "insulin-aspart" || id === "insulin-glargine")
    rows = rows.map((r) => nc({ ...r, label: `${r.label} — NOT calculated` },
      "Insulin is prescribed from glucose, carbohydrate, correction factor and the diabetes team's plan — never from a weight range in this app, so no dose is calculated."));
  if (id === "fx-atovaquone")
    rows = rows.map((r, i) => i === 0
      ? nc({ ...r, label: "PCP treatment under 4 mo — NOT calculated (no HL treatment band)" },
          "HL gives no treatment band at this age (the young-infant figure is prophylaxis only). Specialist infectious-diseases decision.")
      : r);
  if (id === "terlipressin")
    rows = rows.map((r) => nc({ ...r, label: `${r.label} — NOT calculated` },
      "No HL/Nelson paediatric monograph and published regimens disagree, so no dose is calculated. Consultant/specialist protocol only (formulary mirror was already non-calculable)."));

  // ── M4 (2026-12-21): 222 reference rows, HL 24e monographs read at the
  // correct heading (form-feed line shift in F5 windows corrected).
  // Numeric 93/93 decided; generic no-figure remainder stays warning-only
  // and is listed in M4-222.md, NOT claimed verified. Own wording, factual
  // figures only. All rows stay non-calculable.
  {
    const REF = " No calculated dose is shown — reference only, not computed for your patient; confirm indication and band with pharmacy/specialist.";
    const fix = (r: Row, p: Row): Row => ({ ...r, maxDose: undefined, maxDailyDose_num: undefined,
      maxSingleDose_num: undefined, adultMaxDose_num: undefined, ...p, calculable: false,
      doseBasis: "non-calculable", notes: `${p.notes}${REF}` });
    const strip = (r: Row, label: string, notes: string): Row => fix(r, { value: undefined,
      min: undefined, max: undefined, frequency: undefined, unit: "see monograph", label, notes });
    const has = (...ids: string[]) => ids.includes(id);
    const both = (s: string) => id.startsWith(`fx-${s}`) || id.startsWith(`f-${s}`);
    rows = rows.map((r) => {
      if (r.calculable !== false) return r;
      const v = r.value, a = r.min, b = r.max, L = String(r.label ?? "");
      if (id === "magnesium-asthma" && v === 150) return strip(r,
        "Nebulized magnesium — no HL dose, not shown",
        "The HL magnesium monograph gives no nebulized asthma dose (IV child dose is a different row/context), so the earlier 150 mg figure is removed rather than presented as an HL dose. Local asthma protocol / consultant only.");
      if (id === "thiamine" && a === 50) return fix(r, { min: 10, max: 25, unit: "mg/dose",
        route: "IM/IV", frequency: "Once daily if critically ill",
        label: "Thiamine deficiency (beriberi) — child, critically ill (HL)",
        notes: "Child beriberi: 10-25 mg IM/IV once daily if critically ill, or 10-50 mg PO once daily for 2 weeks then 5-10 mg PO daily for a month. The earlier 50-100 mg was the adult Wernicke figure, not a child dose. Refeeding is a separate protocol; give thiamine before glucose where deficiency is suspected." });
      if (id === "vitamin-k" && /Cholestatic/.test(L)) return fix(r, {
        label: "Vitamin K deficiency, liver disease — infant/child/adolescent (HL)",
        notes: "2.5-5 mg/24 hr PO is the liver-disease figure. Cholestasis is different (2.5-15 mg/24 hr PO) and specialist-guided; malabsorption may need a different form/route. Monitor PT/PTT." });
      if (both("desmopressin")) {
        if (v === 0.1) return fix(r, { value: 0.2, unit: "mg at bedtime", frequency: "Once at bedtime",
          label: "Nocturnal enuresis — age 6 yr and over, oral start (HL)",
          notes: "Start 0.2 mg PO at bedtime; if needed increase by 0.2 mg every 3 days to a maximum 0.6 mg/24 hr. Restrict fluids from 1 hr before until morning/at least 8 hr (hyponatraemia risk). This is not the diabetes-insipidus titration." });
        if (a === 0.1 && b === 0.8) return fix(r, { frequency: "Divided (start 0.05 mg twice daily)",
          label: "Diabetes insipidus, oral usual range — child 12 yr and under (HL)",
          notes: "Start 0.05 mg PO twice daily and titrate to effect; usual total 0.1-0.8 mg/24 hr. Daily total, not a single dose. Monitor sodium/fluids." });
        if (a === 0.1 && b === 1.2) return fix(r, { frequency: "Divided twice to three times daily",
          label: "Diabetes insipidus, oral usual range — over 12 yr/adult (HL)",
          notes: "Start 0.05 mg PO twice daily and titrate; usual total 0.1-1.2 mg/24 hr divided BID-TID (not once daily). Monitor sodium/fluids." });
      }
      if (has("fx-n-acetylcysteine", "f-nac-neb") && a === 3) return fix(r, { unit: "mL of 20% solution, diluted",
        label: "Nebulized mucolytic — child (HL)",
        notes: "Child: 3-5 mL of 20% solution diluted with an equal volume to 10%, or 6-10 mL of 10% solution, TID-QID. Infant and adolescent volumes differ. Bronchodilator beforehand in asthma; may provoke bronchospasm." });
      if (both("aluminum-hydroxide") && a === 320) return fix(r, { frequency: "1-3 hr after meals and at bedtime, as needed",
        label: "Antacid — child (HL)",
        notes: "Child antacid 320-960 mg (5-15 mL) PO. Hyperphosphataemia is weight-based with meals and a different indication. Avoid long-term use; separates from many oral medicines." });
      if (both("amphetamine") && !both("dextro")) {
        if (a === 2.5) return fix(r, { min: 2.5, max: 5, frequency: "Once each morning (extended-release)",
          label: "ADHD extended-release suspension/tablets start — 6 yr and over (HL)",
          notes: "Product-specific: start 2.5 or 5 mg each morning, increase by 2.5-10 mg/day every 4-7 days to a maximum 20 mg/24 hr. The earlier 2.5-10 was the increment, not the dose range. Do not substitute amphetamine products mg-for-mg." });
        if (a === 5 && b === 60) return fix(r, { frequency: "Divided doses",
          label: "Narcolepsy, immediate-release usual daily range — 6-12 yr (HL, NOT ADHD)",
          notes: "5-60 mg/24 hr in divided doses is the narcolepsy range for 6-12 yr, not an ADHD dose. Specialist titration only." });
      }
      if (both("dextroamphetamine") && v === 10) return strip(r,
        "ADHD — product/formulation-specific table, confirm age band per product, no single figure shown",
        "Immediate-release, extended-release, patch and combination-salt products have different starts and maxima by age; a bare 10 mg/day (with an erroneous IV note) is removed. Oral/transdermal specialist titration from the monograph table only.");
      if (both("ascorbic-acid") && a === 100) return fix(r, { frequency: "Once daily to twice daily",
        label: "Scurvy — child, daily total (HL)",
        notes: "Child scurvy 100-300 mg/24 hr divided once daily-BID for at least 2 weeks. Not a nutritional RDA row." });
      if (both("carvedilol") && v === 3.125) return fix(r, {
        label: "Heart failure start — 62.5 kg and over only (HL)",
        notes: "At 62.5 kg and over start 3.125 mg PO BID, doubling every 2 weeks if tolerated to 25 mg BID. Below 62.5 kg dosing is weight-based, and under 4 yr the daily amount is divided Q8 hr. Cardiology only." });
      if (both("cetirizine-pseudoephedrine")) {
        const comb = " Cetirizine+pseudoephedrine combination is 12 yr and over only (1 tablet BID), not these younger rows.";
        if (v === 5) return fix(r, { unit: "mg/day maximum", frequency: "Once daily or divided twice daily",
          label: "Cetirizine alone, oral maximum — 2-5 yr (HL)",
          notes: "Start 2.5 mg PO once daily; maximum 5 mg/24 hr." + comb });
        if (v === 2.5) return fix(r, { frequency: "Once daily (12-23 mo may go to Q12 hr)",
          label: "Cetirizine alone, oral — 6 mo to under 2 yr (HL)",
          notes: "2.5 mg PO once daily; at 12-23 mo may increase to at most 2.5 mg Q12 hr." + comb });
        if (a === 5) return fix(r, { route: "Oral", label: "Cetirizine alone, oral — 6 yr and over (HL)",
          notes: "5-10 mg PO once daily (the earlier IV note was wrong for this row; IV cetirizine is a separate acute-urticaria product)." + comb });
      }
      if (both("cyanocobalamin")) {
        if (v === 100) return fix(r, { route: "IM or deep SC", frequency: "Daily for 10-15 days, then weekly",
          label: "Vitamin B12 deficiency treatment — child (HL)",
          notes: "100 mcg/24 hr IM/deep SC (not oral) for 10-15 days, then 100 mcg once/twice weekly for several months; maintenance at least 60 mcg/month. Watch potassium/platelets." });
        if (a === 30) return fix(r, { route: "IM or deep SC", frequency: "Daily for at least 14 days",
          label: "Pernicious anaemia — child (HL)",
          notes: "30-50 mcg/24 hr IM/deep SC (not oral) for at least 14 days to a total 1000-5000 mcg; maintenance 100 mcg/month." });
      }
      if (both("felbamate") && v === 1200) return fix(r, { frequency: "Divided three to four times daily",
        label: "Partial seizures start, daily total — 14 yr and over (HL)",
        notes: "Start 1200 mg/24 hr divided TID-QID, maximum 3600 mg/day, specialist supervision with blood/liver monitoring. Ages 2-14 Lennox-Gastaut dosing is weight-based, not this fixed start." });
      if (both("fludrocortisone") && a === 0.05) return fix(r, {
        label: "Congenital adrenal hyperplasia — infant/child daily total (HL)",
        notes: "CAH 0.05-0.3 mg PO once daily. Other infant/child replacement is lower (0.05-0.1 mg/day). Monitor BP and electrolytes; endocrinology." });
      if (both("haloperidol") && a === 0.25) return fix(r, { min: undefined, max: undefined, value: 0.5,
        frequency: "Divided twice to three times daily",
        label: "Oral initial daily total — child 3-12 yr, limited data (HL)",
        notes: "Initial 0.5 mg/24 hr divided BID-TID; 0.25-0.5 mg/day was the increment every 5-7 days, not the dose. Indication maintenance is weight-based; benefit beyond 6 mg/24 hr is not expected. Specialist, QT/EPS caution." });
      if (both("hydrochlorothiazide") && v === 37.5) return strip(r,
        "Age-banded maximum only — no fixed dose shown",
        "37.5 mg/24 hr is a ceiling (under 6 mo, and under 2 yr for oedema), never a starting dose; dosing itself is weight-based in the other rows. Older-child ceilings differ by indication.");
      if (both("ipratropium")) {
        if (a === 250) return fix(r, { frequency: "Q20 min x3, then Q2-4 hr as needed (acute)",
          label: "Nebulized ipratropium, acute asthma — under 12 yr (HL)",
          notes: "250-500 mcg/dose nebulized (not oral) in ED/ICU moderate-severe exacerbation. Non-acute schedules differ." });
        if (v === 500) return fix(r, { frequency: "Q20 min x3, then Q2-4 hr as needed (acute)",
          label: "Nebulized ipratropium, acute asthma — 12 yr and over (HL)",
          notes: "500 mcg/dose nebulized (not oral) in ED/ICU moderate-severe exacerbation." });
        if (a === 125) return fix(r, { label: "Nebulized ipratropium, non-acute — infant (HL)",
          notes: "Infant non-acute 125-250 mcg/dose nebulized Q8 hr (not oral). Child non-acute amounts/schedules differ." });
      }
      if (both("miconazole") && v === 50) return fix(r, { route: "Buccal tablet", frequency: "Once daily for 7-14 days",
        label: "Mild oropharyngeal candidiasis — adolescent/adult buccal tablet (HL)",
        notes: "One 50 mg buccal tablet to the upper gum once daily; do not crush, chew or swallow it. Not an oral gel and not a young-child dose." });
      if (both("minoxidil") && a === 10) return fix(r, { frequency: "Divided once daily to three times daily",
        label: "Hypertension usual effective range — 12 yr and over (HL)",
        notes: "Start 5 mg once daily; usual 10-40 mg/24 hr divided once daily-TID, maximum 100 mg/24 hr. Under 12 yr is weight-based with a much lower start. Specialist, with beta-blocker/diuretic considerations." });
      if (both("mycophenolate")) {
        if (v === 600) return fix(r, { label: "Mycophenolate mofetil, renal transplant / nephrotic syndrome — BSA, confirm age band in monograph (HL)",
          notes: "600 mg/m2/dose PO BID to a maximum 2000 mg/24 hr in these contexts. Heart/liver transplant titration and ceiling (3000 mg/24 hr) differ. Transplant/specialist only, blood monitoring." });
        if (v === 400) return fix(r, { label: "Mycophenolic acid delayed-release, renal transplant — 5 yr and over, BSA (HL)",
          notes: "400 mg/m2/dose PO BID, maximum 720 mg BID; not recommended below BSA 1.19 m2. Not interchangeable mg-for-mg with mofetil." });
      }
      if (both("niacin") && a === 50) return fix(r, { label: "Pellagra — child (HL)",
        notes: "50-100 mg/dose PO TID, usually 3-4 weeks, maximum 500 mg/24 hr. Not a lipid or routine vitamin dose." });
      if (both("oxcarbazepine") && v === 600) return strip(r,
        "Starting-dose ceiling only — no fixed dose shown",
        "600 mg/24 hr is the ceiling on the weight-based starting dose at 2-16 yr, not a dose to give. Maintenance is by age/weight table; neurology." );
      if (both("paroxetine") && v === 10) return fix(r, {
        label: "OCD (7-17 yr) / social anxiety (8-17 yr) start, limited data (HL)",
        notes: "Start 10 mg PO once daily, specialist titration; maxima differ by indication. HL/FDA: not for child depression except refractory specialist cases. Suicide/serotonin-syndrome caution." });
      if (both("potassium-iodide") && a === 2000) return strip(r,
        "Sporotrichosis titrated ceiling — gram figure not shown as a dose",
        "Child sporotrichosis starts at 50 mg PO TID and is increased gradually only as tolerated to a specialist ceiling (lesser of weight-based and gram limits in the monograph). The gram ceiling is never a starting dose, so it is not displayed as one." );
      if (both("pyrimethamine") && a === 25) return strip(r,
        "Maintenance ceiling only — weight-based, no fixed dose shown",
        "25-50 mg/24 hr is the maximum on weight-based toxoplasmosis maintenance (non-HIV child), not the dose. With sulfadiazine and leucovorin, infectious-diseases only." );
      if (both("riboflavin") && a === 2.5) return fix(r, { frequency: "Once daily to twice daily",
        label: "Riboflavin deficiency — child daily total (HL)",
        notes: "2.5-10 mg/24 hr PO divided once daily-BID. Migraine prophylaxis is a far larger, separate limited-data regimen." });
      if (both("risperidone") && v === 0.5) return fix(r, { frequency: "Once daily to twice daily",
        label: "Autism-associated irritability initial — 5-17 yr, 20 kg and over (HL)",
        notes: "Initial 0.5 mg/24 hr for at least 4 days at 20 kg and over; under 20 kg initial is 0.25 mg/24 hr (under 15 kg not established). Other indications differ. Specialist." });
      if (both("rufinamide") && a === 400) return fix(r, { frequency: "Divided twice daily",
        label: "Lennox-Gastaut start, daily total — 17 yr and over (HL)",
        notes: "Start 400-800 mg/24 hr divided BID (every-other-day is the increase interval, not the dosing frequency), maximum 3200 mg/24 hr. Ages 1 to under 17 are weight-based; lower start with valproate." });
      if (both("sirolimus")) {
        if (v === 5) return fix(r, { route: "Oral", label: "Renal transplant conversion from tacrolimus, loading — child/adolescent BSA (HL)",
          notes: "Stable graft at least 3 months post-transplant: 5 mg/m2 PO once, then 3 mg/m2/24 hr divided Q12 hr next day, adjusted to trough. Solution and tablets are not bioequivalent. Transplant only." });
        if (/gel/i.test(L)) return fix(r, { route: "Topical gel",
          notes: "Facial angiofibroma in tuberous sclerosis, 6 yr and over: gel to affected face BID, with age-banded daily maxima (6-11 yr 600 mg, 12 yr and over 800 mg). Reassess at 12 weeks." });
      }
      if (both("baclofen")) {
        if (v === 2.5) return fix(r, { frequency: "At bedtime to start",
          label: "Oral start — child under 20 kg (HL)",
          notes: "Start 2.5 mg at bedtime, increasing in 2.5 mg steps at 3-day intervals as tolerated. Heavier children start higher; age ceilings apply. Never stop abruptly." });
        if (v === 60) return strip(r, "Age ceiling only — no fixed dose shown",
          "60 mg/24 hr is the recommended oral maximum at 2 to under 8 yr (8-16 yr and over-16 ceilings differ), never a starting dose." );
      }
      if (both("cidofovir") && a === 1) return fix(r, { route: "Oral (probenecid)",
        frequency: "3 hr before, and 1 hr and 8 hr after each cidofovir dose",
        label: "Oral probenecid with child adenovirus cidofovir — BSA (HL, NOT cidofovir)",
        notes: "Probenecid 1-1.25 g/m2/dose PO (not IV), rounded to the nearest 250 mg, with IV saline hydration. Limited-data immunocompromised oncology regimen; renal toxicity, specialist only." });
      if (both("sumatriptan")) {
        if (a === 25) return strip(r, "Oral — no established dose under 18 yr in HL shown",
          "HL: child under 18 yr trials are incomplete with serious-effect concerns; 25-100 mg is the 18 yr and over/adult dose and is removed from this paediatric row. Neurology decision only." );
        if (/Subcutaneous/.test(L)) return fix(r, { frequency: undefined,
          value: undefined, min: undefined, max: undefined, unit: "see monograph", label: "Subcutaneous — no established dose under 18 yr in HL shown",
          notes: "Same under-18 limitation; no daily schedule is stated here. Neurology decision only." });
      }
      if (both("ursodiol") && a === 10) return fix(r, {
        label: "TPN-induced cholestasis, daily total — neonate, limited data (HL)",
        notes: "10-30 mg/kg/24 hr PO divided TID for TPN cholestasis. Biliary atresia and other cholestasis ranges differ. Specialist." });
      if (both("vitamin-e") && a === 6) return strip(r,
        "No fixed mg dose — confirm age band by indication; earlier figure was a blood level",
        "6-14 mg/L is the therapeutic blood level in HL, not a dose. Deficiency/CF dosing is in IU/kg/24 hr by age and indication, water-miscible form where relevant; specialist/dietitian." );
      // Non-numeric rows actually read this round
      if (both("carbamide-peroxide")) return fix(r, { label: "Ear drops — age-banded (HL)",
        notes: "Under 12 yr 1-5 drops by patient size; 12 yr and over 5-10 drops, BID as needed for up to 4 days. Not if the drum is perforated, tubes are present, or there is discharge/pain." });
      if (id.includes("cyclopentolate") && !id.includes("phenylephrine")) return fix(r, {
        label: "Mydriasis — child/adolescent eye drops (HL)",
        notes: "Child/adolescent 1 drop of 0.5-1% in each eye, repeat in 5 min if needed. For infants HL prefers the lower-concentration cyclopentolate/phenylephrine product. Nasolacrimal pressure at least 2 min; observe 30 min." });
      if (both("pancrelipase")) return fix(r, { notes: "Initial lipase: newborn-1 yr 2000-4000 units per 120 mL feed; over 1 to under 4 yr 1000 units/kg/meal; 4 yr and over 500 units/kg/meal. Ceilings 2500 units/kg/meal or 10,000 units/kg/day. Snacks about half a meal dose; dietitian/CF team." });
      if (both("dronabinol")) return fix(r, { value: undefined, min: undefined, max: undefined, unit: "see monograph", label: "Antiemetic capsules — 6 yr and over, BSA-based (HL)",
        notes: "Capsules 5 mg/m2/dose 1-3 hr before chemotherapy, then Q2-4 hr to 4-6 doses/24 hr, titrated only if tolerated. Oral solution is not bioequivalent and its listed antiemetic dosing is adult. Oncology only." });
      if (both("succimer")) return fix(r, { value: undefined, min: undefined, max: undefined, unit: "see monograph", label: "Lead chelation — child, weight-based course (HL)",
        notes: "10 mg/kg/dose PO Q8 hr for 5 days, then Q12 hr for 14 days, maximum 500 mg/dose (weight table in monograph). Lead levels, liver and renal monitoring; toxicology." });
      if (both("benzoyl-peroxide") && !id.includes("adapalene")) return fix(r, {
        label: "Acne topical — 12 yr and over (HL)",
        notes: "Start once daily and adjust frequency/concentration to tolerance (cleansers once daily-BID; leave-on may increase). Topical only." });
      if (both("pimecrolimus")) return fix(r, { label: "Cream — 2 yr and over, thin layer twice daily (HL)",
        notes: "Do not use under 2 yr. Topical only, affected area." });
      if (both("tazarotene")) return fix(r, { label: "Topical — product/age-specific, once daily or at bedtime (HL)",
        notes: "Lotion over 9 yr once daily; 0.1% forms and 0.05% gel at 12 yr and over at bedtime, with adult-labelled exceptions. Check the exact product." });
      if (both("silver-sulfadiazine")) return fix(r, { label: "Burn wound cream — 2 mo and over (HL)",
        notes: "Cover affected areas once or twice daily per burn protocol. Topical only." });
      if (both("valganciclovir")) return fix(r, { frequency: "Treatment Q12 hr / prophylaxis Q24 hr (formula)",
        notes: "Child 1 mo-16 yr dose comes from the BSA and creatinine-clearance equation; treatment and transplant prophylaxis schedules differ, so no single frequency or figure is shown. Infectious-diseases/transplant only." });
      if (both("treprostinil")) return fix(r, { frequency: undefined,
        value: undefined, min: undefined, max: undefined, unit: "see monograph", label: "Inhaled prostacyclin — limited child data, PAH centre only (HL)",
        notes: "Child inhaled data are limited and titrated in breaths at a PAH centre; adult waking-hours schedule is not a child prescription. No figure shown." });
      if (both("bacitracin-polymyxin")) return fix(r, { route: "Ophthalmic (topical product separate)",
        label: "Ophthalmic ointment — child/adult (HL)",
        notes: "Ophthalmic ribbon into the conjunctival sac Q3-12 hr by severity. Skin ointment is once daily-TID; this is not an otic row." });
      return r;
    });
  }

  // ── O1 (2026-12-21): M4 ke baqi 96 no-figure reference rows. Har
  // monograph Harriet Lane 24e me asal heading par parha gaya; generic
  // warning ki jagah verified age band, route, frequency aur (jahan
  // table hai) weight table, apne alfaaz me. Structured figure koi
  // nahi banaya: ye rows reference-only rehti hain kyunke dose product/
  // table/application par munhasir hai. Record: O1-96-rows.md.
  {
    const REF = " No calculated dose is shown — reference only, not computed for your patient; confirm product, indication and band with pharmacy/specialist.";
    type P = [string, string, string | undefined, string]; // label, route, frequency, notes
    const O1: Record<string, (P | null)[]> = {
      "adapalene-benzoyl-peroxide": [[
        "Acne, topical — combination 9 yr and over / forte and adapalene alone 12 yr and over (HL)",
        "Topical", "Once daily (adapalene alone at bedtime)",
        "Thin layer on clean, dry skin. Standard adapalene+benzoyl peroxide gel is labelled from 9 yr (younger data limited); the stronger 0.3% combination and adapalene on its own start at 12 yr. Keep away from eyes, mouth and broken skin; sun and other irritant topicals worsen irritation. Benefit takes weeks, not days."]],
      "azelastine": [
        ["Allergic rhinitis, nasal spray — 6 mo and over by strength/indication (HL)",
         "Intranasal", "Twice daily (some 12 yr and over regimens once daily)",
         "Seasonal: 0.1% — 2-11 yr 1 spray/nostril BID, 12 yr and over 1-2 sprays BID; 0.15% — 6-12 yr 1 spray BID, 12 yr and over 1-2 sprays BID or 2 sprays once daily. Perennial: 0.1% from 6 mo to under 6 yr 1 spray BID; 0.15% 6 to under 12 yr 1 spray BID, 12 yr and over 2 sprays BID. Sleepiness can still occur by the nasal route."],
        ["Allergic conjunctivitis, eye drops — 3 yr and over (HL)",
         "Ophthalmic", "Twice daily",
         "0.05% drops: 1 drop in each affected eye BID. Not for contact-lens irritation; wait at least 10 min before putting soft lenses back in. Burning/stinging is common."]],
      "budesonide-and-formoterol": [
        ["Asthma maintenance inhaler — 6 to under 12 yr labelled (HL)",
         "Inhaled", "Twice daily",
         "80 mcg budesonide + 4.5 mcg formoterol: 2 inhalations BID, ceiling 4 inhalations/day. HL notes the guideline age range (5-11 yr) and the FDA label (6 to under 12 yr) differ — follow local asthma guidance. Maintenance treatment, not a reliever-only plan outside a SMART protocol."],
        ["Asthma maintenance / SMART — 12 yr and over, plus SMART 4-11 yr (HL)",
         "Inhaled", "Twice daily maintenance (SMART adds PRN puffs)",
         "Maintenance 12 yr and over: 2 inhalations BID of the 80/4.5 or 160/4.5 mcg strength chosen by severity and previous inhaled-steroid dose; ceiling 2 inhalations of 160/4.5 BID. SMART (guideline steps 3-4): 4-11 yr 80/4.5, 1-2 puffs once daily-BID plus 1-2 PRN, combined ceiling 8 puffs/day; 12 yr and over 160/4.5 the same pattern, combined ceiling 12 puffs/day. SMART only inside a written asthma plan."],
        ["SMART combined ceiling — 4 yr and over (HL guideline summary)",
         "Inhaled", "Maintenance plus PRN, ceiling applies to the total",
         "The daily ceiling counts maintenance and rescue puffs together: 8 puffs/day at 4-11 yr (36 mcg formoterol), 12 puffs/day at 12 yr and over (54 mcg formoterol). Needing the ceiling means urgent asthma review, not extra puffs."]],
      "cyclopentolate-with-phenylephrine": [[
        "Pupil dilation eye drops — neonate, infant, child and adolescent (HL)",
        "Ophthalmic", "Every 5-10 min as directed before examination",
        "0.2% cyclopentolate + 1% phenylephrine. Neonate: 1 drop in each eye every 5-10 min, at most 3 drops/eye, roughly 40-50 min before the procedure. Older infants/children: 1 drop in each eye every 5-10 min if needed, at least 15 min beforehand. Press the tear duct 2-3 min to limit systemic uptake; ophthalmology/neonatal team use."]],
      "cyclosporine-cyclosporine-microemulsion-cyclosporine-modified": [null, null, null, [
        "Eye emulsion — 4 yr and over by indication/product (HL, NOT systemic)",
        "Ophthalmic", "Every 12 hr or four times daily by indication",
        "Dry-eye disease: 0.05% emulsion is 16 yr and over, 1 drop Q12 hr (the 0.09% solution is adult). Severe vernal keratoconjunctivitis: 0.1% from 4 yr, 1 drop QID until it settles; 0.05% QID from 5 yr has limited younger data. Eye treatment only — nothing here doses transplant immunosuppression. Ophthalmology."]],
      "elexacaftor-tezacaftor-ivacaftor": [
        ["Cystic fibrosis granules — 2 to under 6 yr, by weight (HL)",
         "Oral", "Morning and evening, about 12 hr apart, with fatty food",
         "Under 14 kg: morning packet elexacaftor 80 + tezacaftor 40 + ivacaftor 60 mg; evening ivacaftor 59.5 mg. 14 kg and over: morning 100 + 50 + 75 mg; evening ivacaftor 75 mg. Liver impairment and CYP3A inhibitors change the schedule completely — CF centre only."],
        ["Cystic fibrosis tablets — 6-11 yr, under 30 kg (HL)",
         "Oral", "Morning and evening, about 12 hr apart, with fatty food",
         "Morning: 2 tablets, each elexacaftor 50 + tezacaftor 25 + ivacaftor 37.5 mg. Evening: ivacaftor 75 mg. Liver/CYP3A adjustments per CF centre."],
        ["Cystic fibrosis tablets — 6-11 yr 30 kg and over, and 12 yr and over (HL)",
         "Oral", "Morning and evening, about 12 hr apart, with fatty food",
         "Morning: 2 tablets, each elexacaftor 100 + tezacaftor 50 + ivacaftor 75 mg. Evening: ivacaftor 150 mg. Severe liver impairment: HL says do not use. CF centre only."]],
      "fluticasone-preparations": [
        ["Allergic rhinitis, nasal spray — 2 yr and over by ester (HL)",
         "Intranasal", "Once daily",
         "Propionate 50 mcg/spray, from 4 yr: 4-11 yr 1 spray/nostril daily; 12 yr and over start 2 sprays/nostril daily (or 1 BID), step down when controlled; ceiling 2 sprays/nostril/day. Furoate 27.5 mcg/spray, from 2 yr: 2-11 yr 1 spray/nostril daily, may rise to 2; 12 yr and over 2 sprays daily then step down. The two esters are not interchangeable mcg-for-mcg."],
        ["Asthma maintenance inhaler — 4 yr and over by device (HL)",
         "Inhaled", "Propionate divided twice daily; furoate once daily",
         "Propionate daily totals, split BID: 4-11 yr MDI 88 mcg (ceiling 176), DPI 100 mcg (ceiling 200); 12 yr and over MDI 176-440 mcg by previous therapy (ceiling 880, or 1760 after oral steroids), DPI 200-500 mcg (ceiling 2000). Furoate powder: 5-11 yr 50 mcg once daily; 12 yr and over 100-200 mcg once daily. Review after 2 weeks and use the lowest controlling dose; spacer improves MDI delivery. Swallowed-steroid oesophagitis regimens are limited-data specialist treatment, not shown here."],
        ["Atopic dermatitis, topical — 3 mo and over (HL)",
         "Topical", "Once daily to twice daily by form",
         "Cream from 3 mo: thin layer once daily-BID, step down to a weaker steroid once controlled; lotion from 3 mo once daily. Ointment is adult-labelled in HL. Safety beyond 4 weeks was not assessed — reassess the diagnosis if 2 weeks brings no improvement."]],
      "gatifloxacin": [[
        "Bacterial conjunctivitis eye drops — 1 yr and over (HL)",
        "Ophthalmic", "Day 1 every 2 hr awake, then twice to four times daily",
        "0.5% drops: 1 drop in the affected eye(s) every 2 hr while awake on day 1 (at most 8 times), then 1 drop BID-QID while awake on days 2-7. No contact lenses during the infection; tear-duct pressure 1-2 min."]],
      "hyaluronidase": [[
        "IV extravasation, infant and child — SC/intradermal, not eye drops (HL)",
        "SC or intradermal", "Once, as early as possible",
        "150 units/mL product: five separate 0.2 mL (30 units) injections around the edge of the extravasated area with a fine needle; a pharmacy-made 15 units/mL dilution has been used the same way. NOT for dopamine or other alpha-agonist extravasation. Best within minutes to an hour; follow the local extravasation policy and check product source allergy (bovine/ovine)."]],
      "hydromorphone-hcl": [null, null, [
        "Fixed opioid dose — child/adolescent 50 kg and over, opioid-naive start (HL)",
        "IV (oral/IM/PR in notes)", "IV every 2-4 hr PRN",
        "This fixed range is the 50 kg-and-over child/adolescent band, not an adult-only dose: IV 0.2-0.6 mg/dose every 2-4 hr PRN; oral 1-2 mg every 3-4 hr PRN; IM/SC 0.8-1 mg every 4-6 hr (erratic absorption, not preferred); rectal 3 mg every 6-8 hr. Under 50 kg use the weight-based rows. No neonatal use; reduce in renal or severe liver impairment; naloxone and monitoring available."]],
      "iron-oral-preparations": [
        ["Iron-deficiency anaemia treatment — child, elemental iron (HL)",
         "Oral", "Divided twice to three times daily",
         "Child: 3-6 mg elemental iron/kg/day split BID-TID. Every figure is elemental iron, never the salt weight — ferrous sulfate is only about a fifth elemental, so check the exact product. Not in haemolytic anaemia or iron overload."],
        ["Iron prophylaxis — infant and child, elemental iron (HL)",
         "Oral", "Once daily to three times daily",
         "Term infant 1-2 mg/kg/day (ceiling 15 mg/day); 2-12 yr 2 mg/kg/day (ceiling 30 mg/day); adolescent 30-60 mg once daily. Elemental iron throughout."],
        ["Premature infant iron — elemental iron, ceiling 15 mg/day (HL)",
         "Oral", "Once daily to twice daily",
         "Treatment 2-4 mg elemental iron/kg/day split once daily-BID; prophylaxis 2 mg/kg/day. Both stop at 15 mg elemental iron/day. Antacids and tetracyclines cut absorption; expect dark stools and constipation. Neonatal team/dietitian plan."]],
      "lumacaftor-and-ivacaftor": [
        ["Cystic fibrosis granules — 1-5 yr, by weight (HL)",
         "Oral", "Every 12 hr",
         "1 to under 2 yr: 7 to under 9 kg one 75/94 mg packet Q12 hr; 9 to under 14 kg 100/125 mg; 14 kg and over 150/188 mg. 2-5 yr: under 14 kg 100/125 mg; 14 kg and over 150/188 mg, each Q12 hr. Liver impairment and strong CYP3A inhibitors change this — CF centre only."],
        ["Cystic fibrosis tablets — 6 yr and over (HL)",
         "Oral", "Every 12 hr",
         "6-11 yr: two 100/125 mg tablets Q12 hr. 12 yr and over: two 200/125 mg tablets Q12 hr. CF centre only, with liver and interaction checks."]],
      "mometasone-furoate-fomoterol-fumarate": [
        ["Nasal spray and topical mometasone — 2 yr and over (HL)",
         "Intranasal or topical", "Once daily",
         "Nasal allergic rhinitis: 2-11 yr 1 spray (50 mcg)/nostril daily; 12 yr and over 2 sprays/nostril daily. Skin cream/ointment from 2 yr: thin layer once daily (child safety beyond 3 weeks not established); lotion 12 yr and over once daily. Watch growth with long courses."],
        ["Asthma inhaler, mometasone alone or with formoterol — 4 yr and over (HL)",
         "Inhaled", "Device-specific (see notes)",
         "Alone, HFA: 5 to under 12 yr 2 puffs of 50 mcg BID; 12 yr and over 2 puffs BID of 100 or 200 mcg by previous therapy, ceiling 800 mcg/day. Twisthaler powder: 4-11 yr 110 mcg at bedtime (also the ceiling); 12 yr and over start 220 mcg at bedtime, up to 440 mcg/day, or 440 mcg BID after oral steroids. Combination with formoterol: 5 to under 12 yr 2 puffs of 50/5 mcg BID; 12 yr and over 2 puffs BID of 100/5 or 200/5 by previous therapy."],
        ["Combination inhaler ceiling — 5 yr and over (HL)",
         "Inhaled", "Twice daily",
         "Mometasone+formoterol never exceeds 2 puffs BID: the 50/5 mcg strength at 5 to under 12 yr, and at 12 yr and over the 200/5 strength is the top. Give the lower strength 2 weeks before stepping up. Not a reliever inhaler."]],
      "mupirocin": [[
        "Skin infection / nasal staph clearance — 2-3 mo and over (HL)",
         "Topical or intranasal", "Skin three times daily; nose twice daily",
         "Skin from 3 mo: small amount TID for 5-10 days (ointment may be used for impetigo from 2 mo). Nasal colonisation including MRSA: small amount in both nostrils BID for 5-10 days. Keep out of eyes; ointment not on open wounds; rethink the diagnosis if 3-5 days brings no response."]],
      "neomycin-polymyxin-b-ophthalmic-products": [[
        "Eye antibiotic combinations — child, product-specific (HL)",
        "Ophthalmic", "Product-specific (see notes)",
        "With bacitracin (ointment): about a 0.5-inch ribbon every 3-4 hr when acute, BID-TID when mild, 7-10 days. With dexamethasone, 2 yr and over: suspension 1-2 drops 4-6 times/day (hourly then taper if severe), ointment TID-QID. With gramicidin: 1-2 drops every 4 hr, 7-10 days. Hydrocortisone combinations have limited child data, every 3-4 hr. Steroid eye products: short courses, pressure check if 10 days or more, no refill without review. Eye only, not ear or skin."]],
      "neomycin-polymyxin-b-bacitracin": [[
        "Triple-antibiotic skin ointment — child, minor wounds (HL)",
         "Topical (skin)", "Once daily to three times daily",
        "Minor cuts, scrapes and burns only, once daily-TID, not for long periods. This is the skin product — eye preparations are a separate monograph and this tube never goes in an eye. Neomycin allergy is increasingly common."]],
      "ofloxacin": [[
        "Ear and eye drops — 6 mo and over by indication (HL)",
        "Otic or ophthalmic", "Indication-specific (see notes)",
        "Ear: otitis externa 6 mo-12 yr 5 drops once daily 7 days, 13 yr and over 10 drops once daily; grommet otitis media 1-12 yr 5 drops BID 10 days; chronic suppurative otitis media 12 yr and over 10 drops BID 14 days. Eye, over 1 yr: conjunctivitis 1-2 drops every 2-4 hr awake for 2 days, then QID 5 more days. Corneal ulcer is an intensive ophthalmology regimen — specialist, not dosed from this row. Warm ear drops in the hand first."]],
      "olopatadine": [[
        "Allergic eye drops 2 yr and over; nasal spray 6 yr and over (HL)",
        "Ophthalmic or intranasal", "Strength-specific (see notes)",
        "Eye: 0.1% 1 drop BID (6-8 hr apart); 0.2% or 0.7% 1 drop once daily. Nasal: 6-11 yr 1 spray/nostril BID; 12 yr and over 2 sprays BID. Lenses out for drops, back in after at least 10 min."]],
      "oxymetazoline": [[
        "Nasal decongestant — 6 yr and over, 3 days at most (HL)",
        "Intranasal", "Twice daily, never more",
         "0.05%: 2-3 sprays or drops per nostril BID, doses 10-12 hr apart, at most 2 doses/day and at most 3 days — longer use causes rebound blockage. No HL dose under 6 yr; accidental swallowing by small children has needed hospital care, so store it locked away. Not with MAO inhibitors."]],
      "permethrin": [[
        "Head lice and scabies — over 2 mo for lice; infant scabies note (HL)",
        "Topical", "Single application, repeat only as stated",
        "Lice: 1% rinse on shampooed, towel-dried hair for 10 min, rinse; may repeat after 7 days. Resistant lice may need 5% cream overnight 8-14 hr under a cap. Scabies: 5% cream neck-to-toe (head-to-toe in infants/toddlers), wash off after 8-14 hr, repeat at 14 days only if mites reappear; HL notes a 6-hr application in term infants under 1 mo. Treat all scabies contacts, wash bedding/clothing, keep away from eyes and mouth."]],
      "pilocarpine-hcl": [[
        "Raised eye pressure drops — infant and child (HL)",
        "Ophthalmic", "Three times daily under 2 yr; up to four times daily older",
        "Under 2 yr: 1 drop of 1% in each affected eye TID. From 2 yr: 1-2 drops up to QID, strength and frequency set by pressure and pupil response. Oral pilocarpine for dry mouth is adult dosing in HL and is not shown. Ophthalmology; avoid in acute iritis/anterior-chamber inflammation and uncontrolled asthma."]],
      "polymyxin-b-sulfate-and-trimethoprim-sulfate": [[
        "Surface eye infection drops — 2 mo and over (HL)",
        "Ophthalmic", "Every 3 hr, at most 6 doses/day",
        "1 drop in the affected eye(s) every 3 hr (ceiling 6 doses/day) for 7-10 days; a gentler 1 drop QID for 5-7 days has been used for acute conjunctivitis in children/adolescents. Not for newborn eye prophylaxis or ophthalmia neonatorum. Eye only, not ear."]],
      "polymyxin-b-sulfate-neomycin-sulfate-hydrocortisone-otic": [[
        "Otitis externa ear drops — 2 yr and over (HL)",
        "Otic", "Three to four times daily",
        "3 drops TID-QID for 7-10 days (a soaked wick, re-wetted every 4 hr and changed daily, is an alternative). Never with a perforated drum — possible ototoxicity — and be careful whenever drum integrity is unsure. Ear only; the eye suspension is a different product."]],
      "pyrethrins-with-piperonyl-butoxide": [[
        "Head lice shampoo — 2 yr and over (HL)",
        "Topical", "Once, repeat in 7-10 days",
        "On dry hair or the affected area for 10 min, wash out thoroughly and comb with a fine comb; repeat after 7-10 days because eggs survive. No repeat inside 24 hr. Avoid in ragweed allergy and around eyes, mouth and nose."]],
      "scopolamine-hydrobromide": [[
        "Patch for secretions / post-op nausea — child, limited data (HL)",
        "Transdermal patch", "Every 3 days (secretions) or single patch (surgery)",
        "Patch delivers about 1 mg over 3 days, behind the ear. Excess secretions from 3 yr: start a quarter patch every 3 days, rise by a quarter weekly if tolerated to at most 1 patch. Post-op nausea prevention (evening before, off the first post-op morning): under 2 yr quarter, 2-6 yr half, 6-12 yr half to one, 12 yr and over one patch. Cutting patches is limited-data practice — specialist/anaesthetist only. Remove at once for hallucinations or other psychiatric effects."]],
      "selenium-sulfide": [[
        "Dandruff/seborrhoea and tinea versicolor — 2 yr and over (HL)",
        "Topical", "Twice weekly, then maintenance",
        "Scalp: lotion 5-10 mL worked into wet scalp, left 2-3 min, rinsed and repeated, twice weekly for 2 weeks then every 1-4 weeks; shampoo at least twice weekly for 2 weeks then weekly. Tinea versicolor: 2.5% lotion on the skin 10 min, rinse, daily 7 days, then weekly/monthly for 3 months. Keep out of eyes, folds and genital skin; shampoo does not cure tinea capitis."]],
      "sodium-chloride-inhaled-preparations": [[
        "Nebulized hypertonic saline / nasal saline — age by use (HL)",
        "Nebulized or intranasal", "Protocol-specific (see notes)",
        "Cystic fibrosis from 2 yr: 4 mL of 7% once or twice daily, lower strengths (3-5%) if not tolerated, bronchodilator first and first dose supervised. Hospitalised viral bronchiolitis (over 34 weeks gestation to 18 mo): 4 mL of 3% on a tapering 2-, 4- then 6-hourly schedule — HL calls the benefit controversial and does not recommend emergency-department use, so follow local policy. Nasal 0.65%: 2-6 sprays or drops per nostril every 2 hr as needed."]],
      "sulfacetamide-sodium-ophthalmic": [[
        "Conjunctivitis eye drops/ointment — 2 mo and over (HL)",
        "Ophthalmic", "Frequent at first, then reduce",
        "10% drops: 1-2 drops every 2-3 hr at first, spacing out as it responds. Ointment: about a 0.5-inch ribbon every 3-4 hr and at bedtime at first. Usual course 7-10 days. Sulfonamide allergy crosses routes; rare severe skin reactions are reported; incompatible with silver preparations."]],
      "tezacaftor-and-ivacaftor": [
        ["Cystic fibrosis — 6 to under 12 yr, by weight (HL)",
         "Oral", "Morning and evening, about 12 hr apart",
         "Under 30 kg: tezacaftor 50/ivacaftor 75 mg each morning, ivacaftor 75 mg each evening. 30 kg and over: 100/150 mg morning, ivacaftor 150 mg evening. Liver impairment drops the evening dose; CYP3A inhibitors rewrite the schedule. CF centre only."],
        ["Cystic fibrosis — 12 yr and over (HL)",
         "Oral", "Morning and evening, about 12 hr apart",
         "Tezacaftor 100/ivacaftor 150 mg each morning, ivacaftor 150 mg each evening. CF centre only, with liver and interaction checks."]],
      "tolnaftate": [[
        "Tinea of feet, body or groin — 2 yr and over (HL)",
        "Topical", "Twice daily",
        "1% solution 1-3 drops, or a small amount of cream, liquid or powder, on and around the area BID for 2-4 weeks (a full 4 weeks for feet). Not for nails or scalp; stop if sensitisation appears."]],
      "tretinoin-topical-preparations": [[
        "Acne, topical — 9-12 yr and over by product (HL)",
        "Topical", "At bedtime or once daily",
        "Start weak (0.02-0.025% cream or 0.01% gel), pea-sized amount at bedtime or alternate nights, from 12 yr; skin washed, dried and left 20-30 min first. 0.05% gel starts at 10 yr, 0.05% lotion and the benzoyl-peroxide combination at 9 yr, the clindamycin combination at 12 yr. Irritation means alternate nights; strict sun care; never on sunburn or near eyes/mouth."]],
      "trifluridine": [[
        "Herpes eye infection drops — 6 yr and over (HL)",
        "Ophthalmic", "Every 2 hr awake, then every 4 hr",
        "1% drops: 1 drop every 2 hr while awake, at most 9 drops/day; once the cornea has re-epithelialised, 1 drop every 4 hr (at least 5/day) for 7 days. Never beyond 21 days; no improvement in 7-14 days means different treatment. Ophthalmology, refrigerated bottle, no contact lenses."]],
      "vanzacaftor-tezacaftor-deutivacaftor": [
        ["Cystic fibrosis — 6-12 yr, 40 kg and under (HL)",
         "Oral", "Once daily",
         "Vanzacaftor 12 + tezacaftor 60 + deutivacaftor 150 mg daily, given as 3 of the 4/20/50 mg tablets. CYP3A inhibitors stretch this to alternate-day or weekly dosing — CF centre only."],
        ["Cystic fibrosis — 6-12 yr over 40 kg, and over 12 yr (HL)",
         "Oral", "Once daily",
         "Vanzacaftor 20 + tezacaftor 100 + deutivacaftor 250 mg daily, given as 2 of the 10/50/125 mg tablets. CF centre only, with liver and interaction checks."]],
      "dabigatran-etexilate-mesylate": [[
        "VTE treatment/prevention — 3 mo to under 18 yr, weight table (HL)",
        "Oral", "Twice daily",
        "Pellets and capsules are NOT interchangeable mg-for-mg. Pellets 2-12 yr, mg BID: 7-<9 kg 70, 9-<11 90, 11-<13 110, 13-<16 140, 16-<21 170, 21-<41 220, 41 kg and over 260. Capsules 8 to under 18 yr, mg BID: 11-<16 kg 75, 16-<26 110, 26-<41 150, 41-<61 185, 61-<81 220, 81 kg and over 260. Age 3 mo to under 2 yr uses a combined age-and-weight pellet table in the monograph — read the exact cell, never interpolate. No mechanical valves, no active bleeding; haematology and renal function first."]],
      "heparin-sodium": [[
        "Therapeutic IV heparin — neonate, infant and child (HL)",
         "IV infusion", "Loading dose, then continuous infusion",
        "Loading 75 units/kg IV (ceiling 8000 units from 1 yr); skip the load with stroke or major bleeding risk. Starting infusion: under 1 yr 28 units/kg/hr; 1-18 yr 20 units/kg/hr, initial ceiling 1650 units/hr. Anti-Xa goal 0.3-0.7 units/mL, first level/aPTT 4 hr after loading, then local nomogram. Line flushes and 0.5-1 units/mL line fluid are patency measures, never treatment. Adult SC prophylaxis is not a child dose."]],
      "posaconazole": [[
        "Invasive fungal disease — 2 yr and over prophylaxis; treatment limited data (HL)",
        "Oral or IV, formulation-specific", "Twice daily day 1, then once daily (most regimens)",
        "Forms are not interchangeable. Prophylaxis: delayed-release suspension 2 yr and over, 10-40 kg — 10-<12 kg 90 mg, 12-<17 120, 17-<21 150, 21-<26 180, 26-<36 210, 36-40 kg 240 mg, BID on day 1 then daily; delayed-release tablets over 40 kg 300 mg BID day 1 then daily; IV 2 to under 18 yr 6 mg/kg (ceiling 300 mg) BID day 1 then daily; immediate-release suspension only 13 yr and over, 200 mg TID. Treatment data are limited (suspension from 5 mo, IV 1.5-11 yr) — infectious-diseases, levels and interaction check mandatory."]],
      "rivaroxaban": [[
        "VTE and Fontan prophylaxis — birth/2 yr to under 18 yr, weight table (HL)",
         "Oral", "Every 8, 12 or 24 hr by weight",
        "VTE, from birth (37 weeks and 2.6 kg minimum, after at least 5 days of IV anticoagulation), suspension under 30 kg: 2.6-2.9 kg 0.8 mg Q8 hr, 3-3.9 0.9, 4-4.9 1.4, 5-6.9 1.6, 7-7.9 1.8, 8-8.9 2.4, 9-9.9 2.8, 10-11.9 3 mg Q8 hr; 12-29.9 kg 5 mg Q12 hr; 30-49.9 15 mg daily; 50 kg and over 20 mg daily, with food for treatment. Fontan prophylaxis from 2 yr is lower: 7-7.9 kg 1.1 mg Q12 hr, 8-9.9 1.6, 10-11.9 1.7, 12-19.9 2, 20-29.9 2.5 mg Q12 hr, 30-49.9 7.5 mg daily, 50 kg and over 10 mg daily. Re-weigh often, especially under 12 kg; 2.5 mg tablets are not recommended in children. Haematology/cardiology."]],
    };
    const key = id.replace(/^fx-/, "").replace(/^f-/, "");
    const slug = key.startsWith("azelastine-and-") ? undefined
      : Object.keys(O1).sort((x, y) => y.length - x.length)
          .find((s) => key === s || key.startsWith(`${s}-`));
    if (slug) rows = rows.map((r, i) => {
      const p = O1[slug][i];
      if (!p || r.calculable !== false) return r;
      return { ...r, value: undefined, min: undefined, max: undefined,
        maxDose: undefined, maxDailyDose_num: undefined, maxSingleDose_num: undefined,
        adultMaxDose_num: undefined, unit: "see monograph", label: p[0], route: p[1],
        frequency: p[2], calculable: false, doseBasis: "non-calculable",
        notes: `${p[3]}${REF}` };
    });
  }

  return rows as T[];
}
