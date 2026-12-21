/**
 * Strict HL population census (loop-10A rebuild, loop-11A hardening
 * 2026-12-12).
 *
 * Rules, every calculable row, both datasets:
 *  1. The label's PRIMARY clause must declare an explicit lower
 *     age bound: an explicit age ("3 mo and over", "2-5 yr",
 *     "over 7 wk", "at least 12 days", "(age: at least 1 mo)")
 *     or a population word with a defined start (neonate/
 *     newborn/all ages = 0, infant = 1 mo, child = 12 mo,
 *     adolescent = 144 mo, adult = 216 mo). The FIRST explicit
 *     bound in the primary clause wins — never Math.min over
 *     the whole label, so a younger band quoted in a
 *     parenthetical / notes clause / subordinate clause cannot
 *     declare the row. Negated populations ("non-neonatal",
 *     "neonates excluded", "except neonates", "contraindicated
 *     in neonates", "post-neonatal", "beyond the neonatal
 *     period", "preterm-corrected") declare nothing for the
 *     negated group. Treatment-duration phrases ("from 2 days
 *     of therapy") declare nothing. An upper bound alone
 *     ("≤16 yr", "<5 yr"), a weight band alone, or
 *     "age-banded" declares NOTHING and is a violation.
 *  2. The gate must enforce the declared bound AND must not
 *     overshoot it: minAgeMonths (plus exclusivity) must equal
 *     the declared bound, so a label/gate mismatch (child label,
 *     2-yr gate) is a violation until the label states the gate.
 *  3. A declared upper bound in the primary clause ("2-16 yr",
 *     "3 mo to 12 yr", "under 18 yr") must be enforced by
 *     maxAgeMonths at or below that bound (range upper years
 *     are through that year: "2-16 yr" allows maxAge ≤ 204,
 *     "under 12 yr" allows ≤ 144, "under 18 yr" requires
 *     maxAge < 216 or 216-exclusive). Calculating in adults
 *     past a stated paediatric upper bound is a violation.
 *  4. A row whose name (or explicit alias) is an HL monograph
 *     in hl-population-bands.json is mapped and checked
 *     against that monograph REGARDLESS of its reference
 *     string — relabelling the reference to a named source
 *     cannot skip the monograph check. HL-referenced rows that
 *     do not map are violations. Unmapped (named-source) rows
 *     must state a recognisable named source in the reference.
 *  5. The declared bound must not be below the monograph's
 *     youngest indication-correct band, unless that exact row
 *     (dataset:id[index]) is in the row-level exception
 *     registry below with a truthful reason. There is no
 *     id-level blanket: a future row under an excepted drug id
 *     fails until it is individually registered.
 * Named-source rows must satisfy 1+2+3 and state their source.
 *  6. (Loop-12A) Upper bounds stated in a parenthetical or a
 *     second clause ("(HL 6 mo-5 yr figure)", "; up to 12 yr
 *     only", "(max age 12 yr)") are declared uppers too, and a
 *     population-word-only label carries its population upper:
 *     neonate/newborn-only rows must stop at 1 mo, infant-only
 *     rows at 12 mo. Negations ("not recommended in neonates",
 *     "never in neonates", "unsuitable/not established in
 *     neonates", "other than neonates", "neonates: do not use"),
 *     indication words ("infantile spasms", "neonatal
 *     abstinence") and quoted-for-comparison clauses declare
 *     nothing for the named group.
 *  7. (Loop-12A) Through-year convention: a completed-years
 *     band "A-B yr" runs to the (B+1)th birthday, so maxAge
 *     must REACH the declared upper (156 exclusive for 1-12 yr),
 *     not stop at its start (144) — undershoot is a violation
 *     just as overshoot is. "Over X" lower bounds require an
 *     exclusive gate at X.
 *  8. (Loop-12A) Figure-to-population registry: rows whose
 *     figure belongs to one HL age band (FIGURE_BANDS) must
 *     declare exactly that band — a child figure relabelled
 *     "infant/child 1 mo and over" fails even though the
 *     monograph has an infant band for another indication.
 * 9. (Loop-13A, reconciled loop-14A) Population-word ceilings
 *    for every row, not only word-only labels: neonate/
 *    infant-only stops under 12 mo, child/paediatric (no
 *    adolescent/adult) stops under 216 mo (18th birthday — a
 *    child-labelled row never calculates at exactly 18 yr),
 *    adolescent/teen (no adult) HL band runs through the 18th
 *    year (declared upper 228 mo) BUT this paediatric app's
 *    engines hard-stop at 216 mo inclusive, so the effective
 *    ceiling encoded at load is 216 mo inclusive and nothing
 *    calculates past 216 mo in either engine. The unified
 *    datasets enforce these ceilings at load (allDrugs.ts /
 *    allFormularyDrugs.ts); a population ceiling is a maximum,
 *    so an earlier explicit maxAge is not an undershoot.
 * 10. (Loop-13A) ">12 yr" / "over 12 yr" means the 13th
 *    birthday (156 mo), uniformly — the completed-years
 *    reading that partitions against "A-12 yr" bands (which
 *    run through the 12th year). Other "over X" bounds stay
 *    literal (">2 yr" is just past the 2nd birthday) unless
 *    the label states the explicit start age. Month bands
 *    are completed months: "4-24 mo" runs through the 24th
 *    month (upper 25 exclusive), partitioning against a
 *    "25 mo and over" row. Month bands are exact ceilings
 *    ("0-3 mo" stops at 3 mo, partitioning against "3-6 mo");
 *    the one completed-months HL band (atovaquone 4-24 mo)
 *    is labelled explicitly "to under 25 mo" / "25 mo and
 *    over" so label and gate agree. "Under X" with inclusive
 *    maxAge = X is a violation (calculates at exactly X).
 * 11. (Loop-13A) FIGURE_BANDS covers every calculable row of
 *    the split-band drugs and their formulary mirrors
 *    (midazolam, aminophylline, atovaquone, famotidine,
 *    nortriptyline, trazodone, ciprofloxacin, vitamin D,
 *    acetylcysteine mucolytic, chlorpromazine, sulfadiazine).
 * 12. (Loop-14A) Parser residuals: "from birth to X yr" is a
 *    stated band (not neonatal-only), "neonatal dose only" /
 *    "teenagers" / "paediatric dose" declare their population
 *    bounds, "under 18s" declares upper 216, negated lower
 *    bounds ("not recommended in children under 2",
 *    "contraindicated below 6 yr", "avoid in infants") declare
 *    the implied lower bound, and word numbers ("under twelve
 *    years") parse as ages.
 * 14. (Loop-16A) Parser residuals: "X years old and older"
 *    / "X-year-old and older" declare from X yr, "less/
 *    younger than X" declares the upper bound X (lower
 *    still needs a population, rule 1), "between A and
 *    B yr" is the A-B yr band, elderly declares the adult
 *    bound (216 mo), preschool/pre-school is the HL
 *    preschool-age band 3-5 yr [36, 72) (HL sleep table:
 *    preschool-age 3-5 yr, school-age 6-12 yr; school-age
 *    keeps the child declaration per reaudit-loop15-1).
 *    "Over 12 years old" keeps the loop-13A convention:
 *    over-12 means the 13th birthday (156 mo, gate at 156
 *    non-exclusive), partitioning against through-the-
 *    12th-year bands — it is not a literal >144 bound.
 * 15. (Loop-17A) Parser residuals: "no/not older than X"
 *    is an upper bound through X (never a lower bound),
 *    "no/not younger than X" is a lower bound, mixed-unit
 *    "between 6 months and 2 years" keeps both units,
 *    "X years or younger" declares the upper bound, and
 *    "6 months old and older" / "6-month-old and older"
 *    declare from 6 mo.
 * 16. (Loop-18A) Parser residuals: inverted "between
 *    2 years and 6 months" normalises to the 6 mo-2 yr band
 *    (never an inverted lower/upper pair), "at most X" and
 *    "through X years" are through-that-year upper bounds,
 *    "12+ years" declares from 12 yr, "school-age" is the
 *    HL school-age band 6-12 yr [72, 156], and "up to X yr"
 *    is a through-that-year upper (156 for 12 yr, matching
 *    "12 years or younger"/"<=12 years"; month uppers stay
 *    exact ceilings).
 * 18. (Loop-20A) Parser residuals: "not/no/never over
 *    X years" is a through-that-year UPPER bound (never
 *    inverted to a lower bound), and "from birth" alone
 *    declares lower 0 with no spurious 1-mo upper.
 * 19. (Loop-21A) Parser epsilon: "not over X months" is a
 *    through-that-month upper (X+1, integer), parallel to
 *    the through-that-year rule — no 0.001 epsilon.
 * 17. (Loop-19A) Parser residuals: "not under/below
 *    X years" declares from X (never inverted to an upper
 *    bound), "first year of life" is [0,12) and "first N
 *    months of life" is [0,N). "Over 12 years" keeps the
 *    loop-13A 156-mo convention (documented decision).
 * 13. (Loop-15A) Parser residuals: toddler = 12-36 mo,
 *    "below X" declares the upper bound X (lower still
 *    needs a population/explicit start, rule 1), "first
 *    month of life" is the neonatal band, "Nth birthday"
 *    phrases parse as N yr (after = over, before/up to =
 *    under), "0-28 days" is an age band not a duration,
 *    population + unitless "over 12" means over 12 yr, and
 *    "18 years and under" / "≤18 yr" stop at the 18th
 *    birthday (216), not through the 18th year (228).
 * Census scope: calculable rows for rules 1-13; non-calculable
 * rows are swept separately by censusNonCalcRows (explicit
 * non-calculable reason + population/age labelling checked on
 * the PRE-suffix source label; tiers count label wording
 * only — stated-in-label / not-encoded-in-label /
 * UNVERIFIED-in-label / labelled-in-notes-only — the
 * load-time suffix cannot satisfy it). The
 * 38-drug infusion tool is weight-only with a specific
 * population ageNote per drug, asserted in the loop-13A suite.
 */
export const ALIAS = {
  paracetamol: "acetaminophen", salbutamol: "albuterol", rifampicin: "rifampin",
  "ursodeoxycholic acid": "ursodiol",
  benzylpenicillin: "penicillin g preparations aqueous potassium and sodium",
  "benzylpenicillin penicillin g": "penicillin g preparations aqueous potassium and sodium",
  "penicillin g preparations": "penicillin g preparations aqueous potassium and sodium",
  enalapril: "enalapril maleate enalaprilat", vecuronium: "vecuronium bromide",
  "sodium cromoglycate": "cromolyn", "co trimoxazole": "sulfamethoxazole and trimethoprim",
  aciclovir: "acyclovir", adrenaline: "epinephrine", noradrenaline: "norepinephrine bitartrate",
  // Loop-11A named-bucket leaks: plain names that ARE HL monographs.
  norepinephrine: "norepinephrine bitartrate",
  immunoglobulin: "immune globulin", "immunoglobulin ivig": "immune globulin",
  ivig: "immune globulin",
  epinephrine: "epinephrine hcl", "epinephrine infusion": "epinephrine hcl",
  insulin: "insulin preparations", "insulin regular": "insulin preparations",
  "insulin aspart": "insulin preparations", "insulin glargine": "insulin preparations",
  "surfactant": "beractant", "surfactant beractant": "beractant",
  "vitamin k": "phytonadione", "vitamin k phytomenadione": "phytonadione",
  "phytonadione vitamin k1": "phytonadione", "amphotericin b": "amphotericin b liposomal",
  // Loop-12A: vitamin D rows are HL cholecalciferol/ergocalciferol
  // monograph figures; normName strips the parenthetical names.
  "vitamin d": "cholecalciferol",
};

// Row-level deliberate declared bounds below the HL monograph's
// youngest indication-correct band. Key: "ds:id[index]". Every
// entry: bound explicit in the label and enforced exactly by
// the gate (rules 1-3 still apply); reason truthful per group —
// "limited data" is claimed only where HL states it.
const EMERG = "emergency/ICU use below HL youngest band, explicit label+gate";
const CHILD1MO = "deliberate 1-mo gate below HL Child figure; HL gives no infant dose for this row (no limited-data infant figure claimed), explicit label+gate";
export const BAND_EXCEPTIONS = {
  // Ketamine: HL child sedation; intranasal ≥3 mo is the youngest
  // band, IV/IM/analgesia rows gated 1 mo for emergency/ICU use.
  "calc:ketamine-analgesic[0]": EMERG, "calc:ketamine-analgesic[1]": EMERG,
  "calc:ketamine-analgesic[2]": EMERG, "calc:ketamine-analgesic[3]": EMERG,
  "calc:ketamine-rsi[0]": EMERG, "calc:ketamine-rsi[1]": EMERG,
  "calc:ketamine-rsi[2]": EMERG, "form:f-ketamine-iv[0]": EMERG,
  // Neonatal RSI / emergency reversal below HL infant bands.
  "calc:suxamethonium[1]": EMERG, "calc:sugammadex[2]": EMERG,
  // Dantrolene MH: HL infant/child/adult; neonatal MH is MHAUS emergency.
  "calc:dantrolene[0]": "neonatal malignant-hyperthermia emergency (MHAUS) below HL infant/child/adult MH band, explicit label+gate",
  "calc:dantrolene[1]": "neonatal malignant-hyperthermia emergency (MHAUS) below HL infant/child/adult MH band, explicit label+gate",
  // ICU/emergency infusions and adjuncts gated 1 mo on HL Child figures.
  "calc:hydrocortisone[0]": EMERG, "calc:hydrocortisone[1]": EMERG,
  "calc:hydrocortisone[2]": EMERG, "calc:sodium-nitroprusside[0]": EMERG,
  "calc:potassium-chloride[0]": EMERG, "calc:potassium-chloride[1]": EMERG,
  "form:f-potassium-chloride-iv[0]": EMERG,
  "calc:albumin[0]": EMERG, "calc:albumin[1]": EMERG,
  "form:f-albumin-iv[0]": EMERG, "form:f-albumin-human-nebulizer[0]": EMERG,
  "calc:glycopyrrolate[0]": EMERG, "calc:glycopyrrolate[1]": EMERG,
  "calc:fx-esmolol-hcl[0]": EMERG, "form:f-esmolol-hcl-inotrope[0]": EMERG,
  "calc:fx-methylene-blue[0]": EMERG, "form:f-methylene-blue-ivInfusion[0]": EMERG,
  "calc:fx-nicardipine[0]": EMERG, "form:f-nicardipine-ivInfusion[0]": EMERG,
  "calc:fx-quinidine[1]": EMERG, "form:f-quinidine-inotrope[1]": EMERG,
  // Quinidine malaria maintenance (loop-34A): HL child/adult for
  // load and maintenance alike; 1-mo gate now matches the loading
  // row so a 1-12 mo infant is not stranded after the load.
  "calc:fx-quinidine[2]": EMERG, "form:f-quinidine-inotrope[2]": EMERG,
  // Norepinephrine: HL Child infusion; 1-mo ICU gate in all mirrors.
  "calc:norepinephrine[0]": EMERG, "form:f-noradrenaline-inotrope[0]": EMERG,
  "form:f-norepinephrine-bitartrate-inotrope[0]": EMERG,
  // Dexmedetomidine: HL Child (limited data) ICU sedation; HL remarks
  // infants may require higher doses than neonates/older children,
  // but gives no infant band — deliberate 1-mo ICU gate.
  "calc:dexmedetomidine[0]": "deliberate 1-mo ICU gate below HL Child (limited data) figure; HL gives no infant band, explicit label+gate",
  "calc:dexmedetomidine[1]": "deliberate 1-mo ICU gate below HL Child (limited data) figure; HL gives no infant band, explicit label+gate",
  "form:f-dexmedetomidine-iv[0]": "deliberate 1-mo ICU gate below HL Child (limited data) figure; HL gives no infant band, explicit label+gate",
  // 1-mo gates on HL Child figures — HL states no infant dose and
  // no limited-data infant figure for these (loop-10 reaudit M3).
  "calc:fx-aminocaproic-acid[0]": CHILD1MO, "calc:fx-aminocaproic-acid[1]": CHILD1MO,
  "calc:fx-aminocaproic-acid[2]": CHILD1MO,
  "form:f-aminocaproic-acid-syrup[0]": CHILD1MO, "form:f-aminocaproic-acid-syrup[1]": CHILD1MO,
  "form:f-aminocaproic-acid-syrup[2]": CHILD1MO,
  "calc:fx-carnitine[1]": CHILD1MO, "form:f-carnitine-syrup[1]": CHILD1MO,
  "calc:fx-diphenhydramine[0]": "deliberate 1-mo gate below HL Child figure; HL: caution in infants, do not use in neonates, no infant dose stated, explicit label+gate",
  "form:f-diphenhydramine-syrup[0]": "deliberate 1-mo gate below HL Child figure; HL: caution in infants, do not use in neonates, no infant dose stated, explicit label+gate",
  "calc:fx-hydromorphone-hcl[0]": "deliberate 1-mo gate below HL Child figure; HL: caution in infants, do not use in neonates, no infant dose stated, explicit label+gate",
  "calc:fx-hydromorphone-hcl[1]": "deliberate 1-mo gate below HL Child figure; HL: caution in infants, do not use in neonates, no infant dose stated, explicit label+gate",
  "form:f-hydromorphone-hcl-syrup[0]": "deliberate 1-mo gate below HL Child figure; HL: caution in infants, do not use in neonates, no infant dose stated, explicit label+gate",
  "form:f-hydromorphone-hcl-syrup[1]": "deliberate 1-mo gate below HL Child figure; HL: caution in infants, do not use in neonates, no infant dose stated, explicit label+gate",
  "calc:fx-phosphorus-supplements[0]": "deliberate 1-mo gate below HL Child maintenance figure (HL acute-hypophosphataemia dose is unqualified, maintenance is Child), explicit label+gate",
  "calc:fx-phosphorus-supplements[1]": "deliberate 1-mo gate below HL Child maintenance figure (HL acute-hypophosphataemia dose is unqualified, maintenance is Child), explicit label+gate",
  "form:f-phosphorus-supplements-tablet[1]": "deliberate 1-mo gate below HL Child maintenance figure, mirroring calculator oral row (loop-20A gate mirror), explicit label+gate",
  "form:f-phosphorus-supplements-tablet[0]": "deliberate 1-mo gate below HL Child maintenance figure (HL acute-hypophosphataemia dose is unqualified, maintenance is Child), explicit label+gate",
  // Loop-19A: HL acute hypophosphataemia dose is unqualified
  // (no age band stated); rows gated 1 mo like maintenance.
  "calc:fx-phosphorus-supplements[2]": "HL acute-hypophosphataemia dose unqualified by age; deliberate 1-mo gate, explicit label+gate",
  "calc:fx-phosphorus-supplements[3]": "HL severe acute-hypophosphataemia dose unqualified by age; deliberate 1-mo gate, explicit label+gate",
  "form:f-phosphorus-supplements-tablet[2]": "HL acute-hypophosphataemia dose unqualified by age; deliberate 1-mo gate, explicit label+gate",
  "form:f-phosphorus-supplements-tablet[3]": "HL severe acute-hypophosphataemia dose unqualified by age; deliberate 1-mo gate, explicit label+gate",
  // Loop-19A: HL famciclovir is a weight band only
  // (child 45 kg and over/adolescent/adult, no age floor);
  // the 45 kg gate is the population limit, no invented age.
  "calc:fx-famciclovir[0]": "HL weight band only (45 kg and over), no HL age floor; weight gate enforced, explicit label",
  "form:f-famciclovir-tablet[0]": "HL weight band only (45 kg and over), no HL age floor; weight gate enforced, explicit label",
  // Loop-32A: famciclovir genital/labialis/suppression rows, same
  // HL 45-kg weight band, efficacy caveats in notes; cefprozil UTI
  // is HL's own 2-24 mo indication band (youngest monograph band
  // in the registry is the 6-mo otitis/sinusitis band).
  "calc:fx-famciclovir[1]": "HL weight band only (45 kg and over), no HL age floor; weight gate enforced, efficacy caveat in notes",
  "calc:fx-famciclovir[2]": "HL weight band only (45 kg and over), no HL age floor; weight gate enforced, efficacy caveat in notes",
  "calc:fx-famciclovir[3]": "HL weight band only (45 kg and over), no HL age floor; weight gate enforced, efficacy caveat in notes",
  "calc:fx-famciclovir[4]": "HL weight band only (45 kg and over), no HL age floor; weight gate enforced, efficacy caveat in notes",
  "calc:fx-famciclovir[5]": "HL weight band only (45 kg and over), no HL age floor; weight gate enforced, efficacy caveat in notes",
  "calc:fx-famciclovir[6]": "HL weight band only (45 kg and over), no HL age floor; weight gate enforced, efficacy caveat in notes",
  "form:f-famciclovir-tablet[1]": "HL weight band only (45 kg and over), no HL age floor; weight gate enforced, efficacy caveat in notes",
  "form:f-famciclovir-tablet[2]": "HL weight band only (45 kg and over), no HL age floor; weight gate enforced, efficacy caveat in notes",
  "form:f-famciclovir-tablet[3]": "HL weight band only (45 kg and over), no HL age floor; weight gate enforced, efficacy caveat in notes",
  "form:f-famciclovir-tablet[4]": "HL weight band only (45 kg and over), no HL age floor; weight gate enforced, efficacy caveat in notes",
  "form:f-famciclovir-tablet[5]": "HL weight band only (45 kg and over), no HL age floor; weight gate enforced, efficacy caveat in notes",
  "form:f-famciclovir-tablet[6]": "HL weight band only (45 kg and over), no HL age floor; weight gate enforced, efficacy caveat in notes",
  "calc:fx-cefprozil[7]": "HL UTI indication band is 2-24 mo (p.914), below the 6-mo otitis/sinusitis youngest registry band; explicit label+gate",
  "form:f-cefprozil-syrup[7]": "HL UTI indication band is 2-24 mo (p.914), below the 6-mo otitis/sinusitis youngest registry band; explicit label+gate",
  // Isradipine is the one HL limited-data case: Child (limited
  // data), start at low end under 2 yr — still no infant band.
  "calc:fx-isradipine[0]": "deliberate 1-mo gate below HL Child (limited data) figure; HL states start low under 2 yr but no infant band, explicit label+gate",
  "form:f-isradipine-syrup[0]": "deliberate 1-mo gate below HL Child (limited data) figure; HL states start low under 2 yr but no infant band, explicit label+gate",
  // Loop-31A: HL oxcarbazepine adjunctive starting band is
  // "<2 yr" with no lower bound stated (limited data); the
  // bands file youngest entry (1 mo) comes from another band.
  "calc:fx-oxcarbazepine[0]": "HL under-2-yr adjunctive starting band, no lower bound stated (limited data), explicit from-birth label+gate",
  "form:f-oxcarbazepine-syrup[0]": "HL under-2-yr adjunctive starting band, no lower bound stated (limited data), explicit from-birth label+gate",
  // Loop-33A: HL anaemia-of-prematurity regimen (p.982) is a
  // neonatal indication with no age band stated; registry
  // youngest (3 mo) is the CKD reported range.
  "calc:fx-epoetin-alfa[2]": "HL anaemia-of-prematurity neonatal regimen, no age band stated (p.982), explicit neonate label+gate below 3-mo CKD registry band",
  "form:f-epoetin-alfa-ivInfusion[2]": "HL anaemia-of-prematurity neonatal regimen, no age band stated (p.982), explicit neonate label+gate below 3-mo CKD registry band",
};

// Figure-to-population registry (loop-12A, expanded loop-13A to
// every calculable row of the split-band drugs + formulary
// mirrors): exact age band [lowerMonths, upperExclusiveMonths|null]
// the row's figure belongs to. Census requires the label to
// declare that band. Atovaquone treatment 1-<4 mo is a labelled
// specialist extrapolation (HL treatment figure is "Child" with
// 4-24 mo higher; the 1-3 mo band is stated for prophylaxis) —
// registered so its label cannot silently widen.
export const FIGURE_BANDS = {
  // Midazolam (calc + seizure entry + formulary infusion mirror)
  "calc:midazolam[0]": [6, 72], "calc:midazolam[1]": [72, 156],
  "calc:midazolam[2]": [156, 228], "calc:midazolam[3]": [1, 216],
  "calc:midazolam[4]": [1, 216], "calc:midazolam[5]": [6, 192],
  "calc:midazolam[6]": [2, 216],
  "calc:midazolam-seizure[0]": [1, 216], "calc:midazolam-seizure[1]": [1, 216],
  "calc:midazolam-seizure[2]": [1, 216],
  "form:f-midazolam-iv[0]": [2, 216],
  // Aminophylline (loading, 5 maintenance bands, neonatal apnoea)
  "calc:aminophylline[0]": [0, null], "calc:aminophylline[1]": [1.5, 6],
  "calc:aminophylline[2]": [6, 12], "calc:aminophylline[3]": [12, 108],
  "calc:aminophylline[4]": [108, 156], "calc:aminophylline[5]": [156, null],
  "calc:aminophylline[6]": [0, 1],
  "form:f-aminophylline-iv[0]": [0, null], "form:f-aminophylline-iv[1]": [1.5, 6],
  "form:f-aminophylline-iv[2]": [6, 12], "form:f-aminophylline-iv[3]": [12, 108],
  "form:f-aminophylline-iv[4]": [108, 156], "form:f-aminophylline-iv[5]": [156, null],
  "form:f-aminophylline-iv[6]": [0, 1], "form:f-aminophylline-iv[7]": [0, 1.5],
  "calc:aminophylline[7]": [0, 1.5],
  // Atovaquone treatment + prophylaxis, calc and formulary mirror
  "calc:fx-atovaquone[0]": [1, 4], "calc:fx-atovaquone[1]": [4, 25],
  "calc:fx-atovaquone[2]": [25, 216], "calc:fx-atovaquone[4]": [1, 4],
  "calc:fx-atovaquone[5]": [4, 25], "calc:fx-atovaquone[6]": [25, 216],
  "form:f-atovaquone-syrup[0]": [25, 216], "form:f-atovaquone-syrup[1]": [4, 25],
  "form:f-atovaquone-syrup[3]": [25, 216], "form:f-atovaquone-syrup[4]": [1, 4],
  "form:f-atovaquone-syrup[5]": [4, 25],
  // Famotidine oral bands + adolescent fixed + IV neonate row
  "calc:fx-famotidine[0]": [3, 12], "calc:fx-famotidine[1]": [12, 156],
  "calc:fx-famotidine[2]": [156, null], "calc:fx-famotidine-iv[0]": [0, 3],
  "form:f-famotidine-tab[0]": [12, 156], "form:f-famotidine-tab[1]": [3, 12],
  "form:f-famotidine-tab[2]": [156, null],
  "form:f-famotidine-syrup[0]": [12, 156], "form:f-famotidine-syrup[1]": [3, 12],
  "form:f-famotidine-syrup[2]": [156, null],
  "form:f-famotidine-iv[0]": [0, 3],
  // Nortriptyline enuresis weight/age bands, both datasets
  "calc:fx-nortriptyline-hydrochloride[0]": [96, 144],
  "calc:fx-nortriptyline-hydrochloride[1]": [72, 96],
  "calc:fx-nortriptyline-hydrochloride[2]": [132, 228],
  "form:f-nortriptyline-hydrochloride-syrup[0]": [96, 144],
  "form:f-nortriptyline-hydrochloride-syrup[1]": [72, 96],
  "form:f-nortriptyline-hydrochloride-syrup[2]": [132, 228],
  // Trazodone insomnia bands (18 mo-<3 yr cap 25; 3-5 yr cap 50;
  // over 5 yr = 6 yr and over fixed QHS), both datasets
  "calc:fx-trazodone[0]": [18, 36], "calc:fx-trazodone[1]": [36, 72],
  "calc:fx-trazodone[2]": [72, 228],
  "form:f-trazodone-syrup[0]": [18, 36], "form:f-trazodone-syrup[1]": [36, 72],
  "form:f-trazodone-syrup[2]": [72, 228],
  // Ciprofloxacin child/adolescent systemic rows (HL neonate row
  // is IV PMA-banded and non-calculable), all mirrors
  // Loop-26A: ciprofloxacin indication split (severe vs
  // complicated UTI calculator rows; formulary tab/syrup
  // mild/severe/complicated-UTI rows) - IV row shifts to [3].
  "calc:fx-ciprofloxacin[0]": [12, 228], "calc:fx-ciprofloxacin[1]": [12, 228],
  "calc:fx-ciprofloxacin[2]": [12, 228], "calc:fx-ciprofloxacin[3]": [12, 228],
  "form:f-ciprofloxacin-tab[0]": [12, 228], "form:f-ciprofloxacin-tab[1]": [12, 228],
  "form:f-ciprofloxacin-tab[2]": [12, 228],
  "form:f-ciprofloxacin-syrup[0]": [12, 228], "form:f-ciprofloxacin-syrup[1]": [12, 228],
  "form:f-ciprofloxacin-syrup[2]": [12, 228],
  "form:f-ciprofloxacin-iv[0]": [12, 228],
  // Vitamin D (HL cholecalciferol insufficiency/deficiency split)
  "calc:vitamin-d[0]": [0, 12], "calc:vitamin-d[1]": [0, 12],
  "calc:vitamin-d[2]": [12, 228], "calc:vitamin-d[3]": [12, 228],
  // Acetylcysteine oral mucolytic (product-label bands, not HL)
  "calc:fx-acetylcysteine[0]": [24, 84], "calc:fx-acetylcysteine[1]": [84, null],
  "form:f-acetylcysteine-syrup[0]": [24, 84],
  "form:f-acetylcysteine-syrup[1]": [84, null],
  // Chlorpromazine age+weight maxima quadrants (loop-18A:
  // oral, IM/IV daily x4, PRN x4), both datasets
  "calc:fx-chlorpromazine[0]": [6, 216], "calc:fx-chlorpromazine[1]": [6, 60],
  "calc:fx-chlorpromazine[2]": [6, 60], "calc:fx-chlorpromazine[3]": [60, 216],
  "calc:fx-chlorpromazine[4]": [60, 216], "calc:fx-chlorpromazine[5]": [6, 60],
  "calc:fx-chlorpromazine[6]": [6, 60], "calc:fx-chlorpromazine[7]": [60, 216],
  "calc:fx-chlorpromazine[8]": [60, 216],
  "form:f-chlorpromazine-tablet[0]": [6, 216],
  "form:f-chlorpromazine-tablet[1]": [6, 60],
  "form:f-chlorpromazine-tablet[2]": [6, 60],
  "form:f-chlorpromazine-tablet[3]": [60, 216],
  "form:f-chlorpromazine-tablet[4]": [60, 216],
  "form:f-chlorpromazine-tablet[5]": [6, 60],
  "form:f-chlorpromazine-tablet[6]": [6, 60],
  "form:f-chlorpromazine-tablet[7]": [60, 216],
  "form:f-chlorpromazine-tablet[8]": [60, 216],
  // Sulfadiazine loading / congenital course / maintenance
  "calc:fx-sulfadiazine[0]": [2, 228], "calc:fx-sulfadiazine[1]": [0, 24],
  "calc:fx-sulfadiazine[2]": [2, 216],
  "form:f-sulfadiazine-syrup[0]": [2, 228],
  "form:f-sulfadiazine-syrup[1]": [0, 24],
  "form:f-sulfadiazine-syrup[2]": [2, 216],
  // Loop-14A split-band drugs (reaudit-loop13-1 Wrong 1-2,
  // Misleading 2-4 + sample-50 offset-25 fluticasone find):
  // beclomethasone QVAR / fluticasone MDI-DPI age maxima,
  // carbinoxamine IR vs ER, imipenem 4 wk-3 mo band,
  // calcitriol 1-5 yr maintenance, HCTZ age-banded maxima.
  "calc:fx-beclomethasone-dipropionate[0]": [48, 144],
  "calc:fx-beclomethasone-dipropionate[1]": [144, null],
  "calc:fx-fluticasone-propionate[0]": [48, 144],
  "calc:fx-fluticasone-propionate[1]": [48, 144],
  "calc:fx-fluticasone-propionate[2]": [144, null],
  // Loop-26A: fluticasone 12 yr and over split MDI [2] / DPI [3].
  "calc:fx-fluticasone-propionate[3]": [144, null],
  // Loop-19A carbinoxamine: IR age-split, ER child bands,
  // 12 yr and over IR/ER with structured per-kg ceiling.
  "calc:fx-carbinoxamine[0]": [24, 72], "form:f-carbinoxamine-syrup[0]": [24, 72],
  "calc:fx-carbinoxamine[1]": [72, 144], "form:f-carbinoxamine-syrup[1]": [72, 144],
  "calc:fx-carbinoxamine[2]": [24, 48], "form:f-carbinoxamine-syrup[2]": [24, 48],
  "calc:fx-carbinoxamine[3]": [48, 72], "form:f-carbinoxamine-syrup[3]": [48, 72],
  "calc:fx-carbinoxamine[4]": [72, 144], "form:f-carbinoxamine-syrup[4]": [72, 144],
  "calc:fx-carbinoxamine[5]": [144, null], "form:f-carbinoxamine-syrup[5]": [144, null],
  "calc:fx-carbinoxamine[6]": [144, null], "form:f-carbinoxamine-syrup[6]": [144, null],
  "calc:fx-imipenem-and-cilastatin[2]": [1, 3],
  "calc:fx-imipenem-and-cilastatin[3]": [3, 216],
  "form:f-imipenem-and-cilastatin-ivInfusion[2]": [1, 3],
  "form:f-imipenem-and-cilastatin-ivInfusion[3]": [3, 216],
  "calc:fx-calcitriol[1]": [12, 60],
  "form:f-calcitriol-syrup[1]": [12, 60],
  "calc:fx-hydrochlorothiazide[1]": [6, 24],
  "calc:fx-hydrochlorothiazide[2]": [24, 156],
  "calc:fx-hydrochlorothiazide[3]": [156, 228],
  "form:f-hydrochlorothiazide-syrup[1]": [6, 24],
  "form:f-hydrochlorothiazide-syrup[3]": [24, 156],
  "form:f-hydrochlorothiazide-syrup[4]": [156, 228],
  // Loop-15A split-band drugs (reaudit-loop14-1 Wrong 1-2,
  // Misleading 3/5/6): phentolamine SC weight table +
  // pheochromocytoma rows, imipramine depression/enuresis,
  // sertraline depression/OCD age split (all mirrors).
  "calc:fx-phentolamine-mesylate[0]": [0, 228],
  "calc:fx-phentolamine-mesylate[1]": [0, 228],
  "calc:fx-phentolamine-mesylate[2]": [0, 228],
  "calc:fx-phentolamine-mesylate[3]": [0, 228],
  "calc:fx-phentolamine-mesylate[4]": [0, 228],
  "calc:fx-phentolamine-mesylate[5]": [0, 228],
  "calc:fx-phentolamine-mesylate[6]": [0, 228],
  "calc:fx-phentolamine-mesylate[7]": [0, 228],
  "calc:fx-phentolamine-mesylate[8]": [12, 228],
  "calc:fx-phentolamine-mesylate[9]": [12, 228],
  "form:f-phentolamine-mesylate-ivInfusion[0]": [0, 228],
  "form:f-phentolamine-mesylate-ivInfusion[1]": [0, 228],
  "form:f-phentolamine-mesylate-ivInfusion[2]": [0, 228],
  "form:f-phentolamine-mesylate-ivInfusion[3]": [0, 228],
  "form:f-phentolamine-mesylate-ivInfusion[4]": [0, 228],
  "form:f-phentolamine-mesylate-ivInfusion[5]": [0, 228],
  "form:f-phentolamine-mesylate-ivInfusion[6]": [0, 228],
  "form:f-phentolamine-mesylate-ivInfusion[7]": [0, 228],
  "form:f-phentolamine-mesylate-ivInfusion[8]": [12, 228],
  "form:f-phentolamine-mesylate-ivInfusion[9]": [12, 228],
  "calc:fx-imipramine[0]": [96, 216],
  "calc:fx-imipramine[1]": [72, null],
  "calc:fx-imipramine[2]": [72, 144],
  "calc:fx-imipramine[3]": [144, null],
  "form:f-imipramine-tablet[0]": [96, 216],
  "form:f-imipramine-tablet[1]": [72, null],
  "form:f-imipramine-tablet[2]": [72, 144],
  "form:f-imipramine-tablet[3]": [144, null],
  "calc:fx-sertraline[0]": [72, 156],
  "calc:fx-sertraline[1]": [156, null],
  "calc:fx-sertraline[2]": [72, 156],
  "calc:fx-sertraline[3]": [156, null],
  "form:f-sertraline-tab[0]": [72, 156],
  "form:f-sertraline-tab[1]": [156, null],
  "form:f-sertraline-tab[2]": [72, 156],
  "form:f-sertraline-tab[3]": [156, null],
  "form:f-sertraline-syrup[0]": [72, 156],
  "form:f-sertraline-syrup[1]": [156, null],
  "form:f-sertraline-syrup[2]": [72, 156],
  "form:f-sertraline-syrup[3]": [156, null],
  // Loop-16A split-band drugs (reaudit-loop15-1 Wrong 1,
  // Misleading 1-3): magnesium oxide supplement/
  // hypomagnesaemia caps, haloperidol weight-split daily
  // maxima + child IM row, diphenhydramine sleep-aid vs
  // adult allergy split, pentobarbital barbiturate coma.
  "calc:fx-magnesium-oxide[0]": [12, 216],
  "calc:fx-magnesium-oxide[1]": [12, 216],
  "form:f-magnesium-oxide-tablet[0]": [12, 216],
  "form:f-magnesium-oxide-tablet[1]": [12, 216],
  "calc:fx-haloperidol[1]": [36, 156],
  "calc:fx-haloperidol[2]": [36, 156],
  "calc:fx-haloperidol[3]": [36, 156],
  "calc:fx-haloperidol[4]": [156, 228],
  "calc:fx-haloperidol[5]": [156, 228],
  "calc:fx-haloperidol[6]": [156, 228],
  "calc:fx-haloperidol[7]": [156, 228],
  "form:f-haloperidol-syrup[1]": [36, 156],
  "form:f-haloperidol-syrup[2]": [36, 156],
  "form:f-haloperidol-syrup[3]": [36, 156],
  "form:f-haloperidol-syrup[4]": [156, 228],
  "form:f-haloperidol-syrup[5]": [156, 228],
  "form:f-haloperidol-syrup[6]": [156, 228],
  "form:f-haloperidol-syrup[7]": [156, 228],
  "calc:fx-diphenhydramine[1]": [144, null],
  "calc:fx-diphenhydramine[2]": [216, null],
  "form:f-diphenhydramine-syrup[1]": [144, null],
  "form:f-diphenhydramine-syrup[2]": [216, null],
  "calc:pentobarbital[0]": [12, null],
  "calc:pentobarbital[1]": [12, null],
  // Loop-17A split-band drugs (reaudit-loop16-1 Wrong 1-2,
  // Misleading 1-3, sample offset-61 docusate): fluvoxamine
  // QHS age-split maxima, rizatriptan weight bands,
  // prochlorperazine weight bands, penicillin G aqueous
  // gestation/age bands, ceftolozane severe row, docusate
  // age bands. Upper null = adult/no population ceiling.
  "calc:fx-fluvoxamine[0]": [96, 144], "calc:fx-fluvoxamine[1]": [144, 156],
  "calc:fx-fluvoxamine[2]": [156, 228],
  "form:f-fluvoxamine-tablet[0]": [96, 144], "form:f-fluvoxamine-tablet[1]": [144, 156],
  "form:f-fluvoxamine-tablet[2]": [156, 228],
  "calc:fx-rizatriptan-benzoate[0]": [72, 216], "calc:fx-rizatriptan-benzoate[1]": [72, 216],
  "form:f-rizatriptan-benzoate-tablet[0]": [72, 216], "form:f-rizatriptan-benzoate-tablet[1]": [72, 216],
  "calc:fx-prochlorperazine[2]": [24, null], "calc:fx-prochlorperazine[3]": [24, null],
  "calc:fx-prochlorperazine[4]": [24, null], "calc:fx-prochlorperazine[5]": [24, null],
  "form:f-prochlorperazine-tablet[2]": [24, null], "form:f-prochlorperazine-tablet[3]": [24, null],
  "form:f-prochlorperazine-tablet[4]": [24, null], "form:f-prochlorperazine-tablet[5]": [24, null],
  "calc:fx-penicillin-g-preparations-aqueous-potassium-and-sodium[0]": [0, 0.234],
  "calc:fx-penicillin-g-preparations-aqueous-potassium-and-sodium[1]": [0.233, 0.934],
  "calc:fx-penicillin-g-preparations-aqueous-potassium-and-sodium[2]": [0, 0.234],
  "calc:fx-penicillin-g-preparations-aqueous-potassium-and-sodium[3]": [0, 0.234],
  "calc:fx-penicillin-g-preparations-aqueous-potassium-and-sodium[4]": [0.233, 0.934],
  "calc:fx-penicillin-g-preparations-aqueous-potassium-and-sodium[5]": [0.233, 0.934],
  "calc:fx-penicillin-g-preparations-aqueous-potassium-and-sodium[6]": [0, 0.234],
  "calc:fx-penicillin-g-preparations-aqueous-potassium-and-sodium[7]": [0.233, 0.934],
  "calc:fx-penicillin-g-preparations-aqueous-potassium-and-sodium[8]": [1, 228],
  "form:f-penicillin-g-preparations-aqueous-potassium-and-sodium-ivInfusion[0]": [0, 0.234],
  "form:f-penicillin-g-preparations-aqueous-potassium-and-sodium-ivInfusion[1]": [0.233, 0.934],
  "form:f-penicillin-g-preparations-aqueous-potassium-and-sodium-ivInfusion[2]": [0, 0.234],
  "form:f-penicillin-g-preparations-aqueous-potassium-and-sodium-ivInfusion[3]": [0, 0.234],
  "form:f-penicillin-g-preparations-aqueous-potassium-and-sodium-ivInfusion[4]": [0.233, 0.934],
  "form:f-penicillin-g-preparations-aqueous-potassium-and-sodium-ivInfusion[5]": [0.233, 0.934],
  "form:f-penicillin-g-preparations-aqueous-potassium-and-sodium-ivInfusion[6]": [0, 0.234],
  "form:f-penicillin-g-preparations-aqueous-potassium-and-sodium-ivInfusion[7]": [0.233, 0.934],
  "form:f-penicillin-g-preparations-aqueous-potassium-and-sodium-ivInfusion[8]": [1, 228],
  "calc:fx-ceftolozane-with-tazobactam[0]": [0, 228], "calc:fx-ceftolozane-with-tazobactam[1]": [1, 228],
  "form:f-ceftolozane-with-tazobactam-ivInfusion[0]": [0, 228],
  "form:f-ceftolozane-with-tazobactam-ivInfusion[1]": [1, 228],
  "calc:fx-docusate[0]": [6, 36], "calc:fx-docusate[1]": [36, 72],
  "calc:fx-docusate[2]": [72, 156], "calc:fx-docusate[3]": [156, null],
  "form:f-docusate-syrup[0]": [6, 36], "form:f-docusate-syrup[1]": [36, 72],
  "form:f-docusate-syrup[2]": [72, 156], "form:f-docusate-syrup[3]": [156, null],
  // Loop-18A split-band drugs (reaudit-loop17-1 Wrong 1-3,
  // Misleading 1-2/6, Minor 2-3/5-6, sample offset-73):
  // theophylline preterm/full-term, cyproheptadine age
  // maxima, minocycline IR/ER, loratadine-PE products,
  // cefuroxime mild/severe, metoclopramide GER/antiemetic,
  // oxybutynin IR/ER, sulfasalazine initial/maintenance,
  // primidone titration/maintenance, diazepam oral/IV,
  // fluoxetine depression/OCD, sildenafil Q6/Q8 starts,
  // rifampicin TB/staph, chlorothiazide age maxima,
  // magnesium hydroxide laxative bands, PTU bands,
  // tiagabine adult/child starts. Upper null = no ceiling.
  "calc:fx-theophylline[0]": [0, 0.8], "form:f-theophylline-syrup[0]": [0, 0.8],
  "calc:fx-theophylline[1]": [0.8, 12], "form:f-theophylline-syrup[1]": [0.8, 12],
  "calc:fx-theophylline[3]": [12, 216], "form:f-theophylline-syrup[3]": [12, 216],
  "calc:fx-cyproheptadine[0]": [24, 84], "form:f-cyproheptadine-syrup[0]": [24, 84],
  "calc:fx-cyproheptadine[1]": [84, 180], "form:f-cyproheptadine-syrup[1]": [84, 180],
  "calc:fx-cyproheptadine[2]": [180, null], "form:f-cyproheptadine-syrup[2]": [180, null],
  "calc:fx-cyproheptadine[3]": [24, 84], "form:f-cyproheptadine-syrup[3]": [24, 84],
  "calc:fx-cyproheptadine[4]": [84, 180], "form:f-cyproheptadine-syrup[4]": [84, 180],
  "calc:fx-cyproheptadine[5]": [180, null], "form:f-cyproheptadine-syrup[5]": [180, null],
  "calc:fx-minocycline[0]": [96, 156], "form:f-minocycline-tablet[0]": [96, 156],
  "calc:fx-minocycline[1]": [144, null], "form:f-minocycline-tablet[1]": [144, null],
  "calc:fx-minocycline[2]": [144, null], "form:f-minocycline-tablet[2]": [144, null],
  "calc:fx-minocycline[3]": [144, null], "form:f-minocycline-tablet[3]": [144, null],
  "calc:fx-minocycline[4]": [144, null], "form:f-minocycline-tablet[4]": [144, null],
  "calc:fx-minocycline[5]": [144, null], "form:f-minocycline-tablet[5]": [144, null],
  "calc:fx-minocycline[6]": [144, null], "form:f-minocycline-tablet[6]": [144, null],
  "calc:fx-minocycline[7]": [144, null], "form:f-minocycline-tablet[7]": [144, null],
  "calc:fx-minocycline[8]": [144, null], "form:f-minocycline-tablet[8]": [144, null],
  "calc:fx-minocycline[9]": [144, null], "form:f-minocycline-tablet[9]": [144, null],
  "calc:fx-loratadine-pseudoephedrine[0]": [144, null], "form:f-loratadine-pseudoephedrine-syrup[0]": [144, null],
  "calc:fx-loratadine-pseudoephedrine[1]": [144, null], "form:f-loratadine-pseudoephedrine-syrup[1]": [144, null],
  "calc:fx-cefuroxime-cefuroxime-axetil[2]": [3, 216], "form:f-cefuroxime-iv-im-cefuroxime-axetil-po-tablet[2]": [3, 216],
  "calc:fx-cefuroxime-cefuroxime-axetil[3]": [3, 216], "form:f-cefuroxime-iv-im-cefuroxime-axetil-po-tablet[3]": [3, 216],
  "calc:fx-cefuroxime-cefuroxime-axetil[4]": [3, 156], "form:f-cefuroxime-iv-im-cefuroxime-axetil-po-tablet[4]": [3, 156],
  "calc:fx-metoclopramide[0]": [1, 216], "form:f-metoclopramide-tab[0]": [1, 216],
  "calc:fx-metoclopramide[1]": [12, 228], "form:f-metoclopramide-tab[1]": [12, 228],
  "calc:fx-oxybutynin-chloride[0]": [12, 72], "form:f-oxybutynin-chloride-syrup[0]": [12, 72],
  "calc:fx-oxybutynin-chloride[1]": [60, null], "form:f-oxybutynin-chloride-syrup[1]": [60, null],
  "calc:fx-oxybutynin-chloride[2]": [72, null], "form:f-oxybutynin-chloride-syrup[2]": [72, null],
  "calc:fx-sulfasalazine[0]": [72, 216], "form:f-sulfasalazine-syrup[0]": [72, 216],
  "calc:fx-sulfasalazine[1]": [72, 216], "form:f-sulfasalazine-syrup[1]": [72, 216],
  "calc:fx-sulfasalazine[2]": [72, 216], "form:f-sulfasalazine-syrup[2]": [72, 216],
  "calc:fx-sulfasalazine[3]": [72, 204], "form:f-sulfasalazine-syrup[3]": [72, 204],
  "calc:fx-primidone[0]": [0, 1], "form:f-primidone-tablet[0]": [0, 1],
  "calc:fx-primidone[1]": [1, 96], "form:f-primidone-tablet[1]": [1, 96],
  "calc:fx-primidone[2]": [96, null], "form:f-primidone-tablet[2]": [96, null],
  "calc:fx-primidone[3]": [96, null], "form:f-primidone-tablet[3]": [96, null],
  "calc:fx-diazepam[0]": [12, 216], "form:f-diazepam-tab[0]": [12, 216],
  "calc:fx-diazepam[1]": [12, 216], "form:f-diazepam-tab[1]": [12, 216],
  "calc:fx-fluoxetine-hydrochloride[0]": [96, 144], "form:f-fluoxetine-hydrochloride-syrup[0]": [96, 144],
  "calc:fx-fluoxetine-hydrochloride[1]": [144, null], "form:f-fluoxetine-hydrochloride-syrup[1]": [144, null],
  "calc:fx-fluoxetine-hydrochloride[2]": [84, 216], "form:f-fluoxetine-hydrochloride-syrup[2]": [84, 216],
  "calc:fx-sildenafil[0]": [1, 216], "form:f-sildenafil-syrup[0]": [1, 216],
  "calc:fx-sildenafil[1]": [1, 216], "form:f-sildenafil-syrup[1]": [1, 216],
  "calc:fx-rifampicin[0]": [1, 228], "form:f-rifampicin-tab[0]": [1, 228],
  "calc:fx-rifampicin[1]": [0, 228], "form:f-rifampicin-tab[1]": [0, 228],
  "calc:fx-chlorothiazide[0]": [0, 6], "form:f-chlorothiazide-syrup[0]": [0, 6],
  "calc:fx-chlorothiazide[1]": [0, 6], "form:f-chlorothiazide-syrup[1]": [0, 6],
  "calc:fx-chlorothiazide[2]": [6, 24], "form:f-chlorothiazide-syrup[2]": [6, 24],
  "calc:fx-chlorothiazide[3]": [24, 156], "form:f-chlorothiazide-syrup[3]": [24, 156],
  "calc:fx-chlorothiazide[4]": [156, 216], "form:f-chlorothiazide-syrup[4]": [156, 216],
  "calc:fx-chlorothiazide[5]": [6, 228], "form:f-chlorothiazide-syrup[5]": [6, 228],
  "calc:fx-magnesium-hydroxide[0]": [24, 72], "form:f-magnesium-hydroxide-tablet[0]": [24, 72],
  "calc:fx-magnesium-hydroxide[1]": [72, 144], "form:f-magnesium-hydroxide-tablet[1]": [72, 144],
  "calc:fx-magnesium-hydroxide[2]": [144, null], "form:f-magnesium-hydroxide-tablet[2]": [144, null],
  "calc:fx-magnesium-hydroxide[3]": [24, 216], "form:f-magnesium-hydroxide-tablet[3]": [24, 216],
  "calc:fx-propylthiouracil[0]": [0, 1], "form:f-propylthiouracil-syrup[0]": [0, 1],
  "calc:fx-propylthiouracil[1]": [12, 72], "form:f-propylthiouracil-syrup[1]": [12, 72], // J7: per-kg only under 6 yr
  "calc:fx-propylthiouracil[2]": [72, 132], "form:f-propylthiouracil-syrup[2]": [72, 132], // J7: HL 6-10 yr fixed band
  "calc:fx-propylthiouracil[3]": [132, 216], "form:f-propylthiouracil-syrup[3]": [132, 216],
  "calc:fx-tiagabine[0]": [144, null], "form:f-tiagabine-syrup[0]": [144, null],
  "calc:fx-tiagabine[1]": [24, 216], "form:f-tiagabine-syrup[1]": [24, 216],
};

const unitMonths = (n, u) =>
  n * (u.startsWith("y") ? 12 : u.startsWith("w") ? 0.25 : u.startsWith("d") ? 1 / 30 : 1);
const AGE_UNIT = "(mo|months?|yr|years?|wk|weeks?|days?)";

// Strip negations, durations and subordinate clauses; return
// { primary, clauses, ageParen } for bound parsing.
function primaryClause(label) {
  let s = (label ?? "").toLowerCase().replace(/[–—]/g, "-");
  // Word-number ages (loop-14A): "under twelve years" = under
  // 12 yr. Only when a time unit follows, so "two times daily"
  // and similar frequencies never parse as ages.
  const WORD_NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
    seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
    thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
    seventeen: 17, eighteen: 18 };
  s = s.replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen)\s+(yr|years?|mo|months?|wk|weeks?|days?)\b/g,
    (_, w, u) => `${WORD_NUM[w]} ${u}`);
  // Negated lower bounds declare the implied start (loop-14A):
  // "not recommended in children under 2 (yr)", "contraindicated
  // below 6 yr", "avoid in infants" — rewrite to an explicit
  // "from X" bound BEFORE negation stripping removes them.
  s = s.replace(new RegExp(`\\b(?:not recommended|not suitable|not indicated|contraindicated|avoid|do not use|not for|never)\\b[^,;)]{0,40}?\\b(?:under|below|<)\\s*(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}?\\b`, "g"),
    (_, n, u) => `from ${n} ${u ?? "yr"}`);
  // ...but only when the label states no older population:
  // "contraindicated in neonates; child dose" declares the
  // child bound (12 mo), the negation is a subordinate warning.
  if (!/\bchild|adolescent|\badult/.test(s))
    s = s.replace(/\b(?:avoid|contraindicated|do not use|not recommended|not suitable|never)\b[^,;)]{0,20}?\bin\s+(?:the\s+)?(neonates?|newborns?|infants?)\b/g,
      (_, g) => g.startsWith("infant") ? "from 12 mo" : "from 1 mo");
  // "Nth birthday" phrases are ages (loop-15A): after = over
  // N yr, before/up to/until = under N yr, from = from N yr.
  s = s.replace(/\bafter (?:the )?(\d+)(?:st|nd|rd|th) birthday\b/g, "over $1 yr");
  s = s.replace(/\b(?:before|up to|until) (?:the )?(\d+)(?:st|nd|rd|th) birthday\b/g, "under $1 yr");
  s = s.replace(/\bfrom (?:the )?(\d+)(?:st|nd|rd|th) birthday\b/g, "from $1 yr");
  s = s.replace(/\b(\d+)(?:st|nd|rd|th) birthday\b/g, "$1 yr");
  // "X years old and older/over/above", "X-year-old and
  // older", "X years of age and older" (loop-16A); month
  // forms too (loop-17A: "6 months old and older").
  s = s.replace(/\b(\d+(?:\.\d+)?)\s*(?:-\s*)?(?:yr|years?)(?:\s*-\s*old|\s+old|\s+of age)\s+(?:and|or)\s+(?:older|over|above)\b/g, "$1 yr and over");
  s = s.replace(/\b(\d+(?:\.\d+)?)\s*-\s*year\s*-\s*old\s+(?:and|or)\s+(?:older|over|above)\b/g, "$1 yr and over");
  s = s.replace(new RegExp(`\\b(\\d+(?:\\.\\d+)?)\\s*(?:-\\s*)?${AGE_UNIT}(?:\\s*-\\s*old|\\s+old|\\s+of age)\\s+(?:and|or)\\s+(?:older|over|above)\\b`, "g"), "$1 $2 and over");
  s = s.replace(/\b(\d+(?:\.\d+)?)\s*-\s*(?:month|year)\s*-\s*old\s+(?:and|or)\s+(?:older|over|above)\b/g,
    (_, n) => `${n} ${/month/.test(_) ? "mo" : "yr"} and over`);
  // "No/not older than X" is an UPPER bound through that
  // year/month, never a lower bound (loop-17A: it contains
  // "older than"); "no/not younger than X" is a lower bound.
  s = s.replace(new RegExp(`\\b(?:no|not) (?:older|more) than\\s*(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\b`, "g"), "upper limit through $1 $2");
  s = s.replace(new RegExp(`\\b(?:no|not) (?:younger|less) than\\s*(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\b`, "g"), "from $1 $2");
  // "Not under/below X" is a LOWER bound from X (loop-19A:
  // it was inverted to an upper bound); "first year of life"
  // is the birth-to-under-12-mo band, "first N months of
  // life" likewise (loop-19A: previously unbounded).
  s = s.replace(new RegExp(`\\b(?:not|never|no) (?:under|below)\\s*(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\b`, "g"), "from $1 $2");
  // "Not/no/never over X" is an UPPER bound through that
  // year (loop-20A: it was inverted to a lower bound past X).
  s = s.replace(new RegExp(`\\b(?:not|never|no) over\\s*(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\b`, "g"), "upper limit through $1 $2");
  s = s.replace(/\bfirst year of life\b/g, "from birth to under 12 mo");
  s = s.replace(/\bfirst (\d+(?:\.\d+)?) months? of life\b/g, "from birth to under $1 mo");
  // "Less/younger than X" is an upper bound (loop-16A).
  s = s.replace(new RegExp(`\\b(?:less|younger|fewer) than\\s*(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\b`, "g"), "under $1 $2");
  // "Between A and B yr" is the A-B yr band (loop-16A);
  // mixed units keep both (loop-17A: "between 6 months and
  // 2 years" is 6 mo to 2 yr, not 6-2 yr).
  s = s.replace(new RegExp(`\\bbetween\\s*(\\d+(?:\\.\\d+)?)\\s*(?:${AGE_UNIT}\\s*)?and\\s*(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\b`, "g"),
    (_, a, u1, b, u) => {
      if (!u1) return `${a}-${b} ${u}`;
      // Inverted mixed-unit band ("between 2 years and
      // 6 months", loop-18A): normalise order so the lower
      // bound is the younger age, never an inverted pair.
      return unitMonths(parseFloat(a), u1) <= unitMonths(parseFloat(b), u)
        ? `${a} ${u1} to ${b} ${u}` : `${b} ${u} to ${a} ${u1}`;
    });
  // "At most X" / "through X years" are through-that-year
  // upper bounds (loop-18A), like "no older than X".
  s = s.replace(new RegExp(`\\bat most\\s*(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\b`, "g"), "upper limit through $1 $2");
  s = s.replace(new RegExp(`\\bthrough\\s*(\\d+(?:\\.\\d+)?)\\s*(yr|years?)\\b`, "g"), "upper limit through $1 $2");
  // "First month of life" is the neonatal band (loop-15A).
  s = s.replace(/\bfirst month of life\b/g, "neonate only");
  // "Neonatal dose only" declares the neonatal population; the
  // generic neonatal-dose stripping below must not erase it.
  s = s.replace(/\b(?:neonatal|neonate|newborn)(?:\s+dose)?\s+only\b/g, "neonate only");
  s = s.replace(/\d+(?:\.\d+)?\s*wk gestation/g, "");
  s = s.replace(/preterm[- ]corrected|corrected for prematurity|ex[- ]preterm/g, "");
  // Treatment duration is not an age bound.
  s = s.replace(/\b(?:from|after|for|at least|over)\s*\d+(?:\.\d+)?\s*(?:days?|wk|weeks?|mo|months?)\s+of\s+(?:therapy|treatment|course)\b/g, "");
  s = s.replace(/\b\d+(?:\.\d+)?\s*days?\s+of\s+(?:therapy|treatment|course)\b/g, "");
  s = s.replace(/\bx\s*\d+(?:\.\d+)?\s*-\s*\d+(?:\.\d+)?\s*(?:days?|wk|weeks?)\b/g, "");
  // "0-28 days" is an age band, not a duration (loop-15A);
  // only a positive-start day range is stripped as duration.
  s = s.replace(/\b[1-9]\d*(?:\.\d+)?\s*-\s*\d+(?:\.\d+)?\s*days\b/g, "");
  // Indication words are not populations ("infantile spasms",
  // "neonatal abstinence/withdrawal/apnoea/sepsis...").
  s = s.replace(/\b(?:infantile|neonatal)\s+(?:spasms|abstinence|withdrawal|seizures?|apno?ea|sepsis|meningitis|hypoglyc\w+|jaundice|respiratory distress|tetanus|conjunctivitis|colic|eczema|haemangioma|hemangioma)\b/g, "indication");
  // "not for children over 12 yr" is an UPPER bound, not a negated
  // population: rewrite before negation stripping so the bound
  // survives as a through-that-year ceiling (loop-13A).
  s = s.replace(new RegExp(`\\bnot (?:for|suitable for|recommended for|indicated for)\\s*(?:children|child|infants?|neonates?)?\\s*over\\s*(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\b`, "g"),
    "upper limit through $1 $2");
  // Negated populations declare nothing for the negated group.
  s = s.replace(/\bbeyond (?:the )?neonatal period\b/g, "infant");
  s = s.replace(/\bpost[- ]neonat\w*/g, "infant");
  s = s.replace(/\bnon[- ]?neonat\w*/g, "");
  s = s.replace(/\b(?:except|excluding|contraindicated in|avoid(?: in)?|do not use(?: in)?|not for|not in|not a|no|not recommended(?: in| for)?|never(?: in| for)?|unsuitable(?: in| for)?|not suitable(?: in| for)?|not established(?: in| for)?|not indicated(?: in| for)?|other than|not to be used(?: in)?)\b[^,;)]{0,30}?\b(?:neonat\w*|infants?|newborns?|children|child)\b/g, "");
  // "infants should not receive ..." negates the named group.
  s = s.replace(/\b(?:neonates?|infants?|newborns?|children|child)\s+(?:should not|must not|shall not)\s+(?:receive|be given|be treated)[^,;)]*/g, "");
  s = s.replace(/\b(?:neonates?|infants?|newborns?)\s*(?::|—|-)\s*(?:do not use|not recommended|contraindicated|avoid|never)\b/g, "");
  s = s.replace(/\b(?:neonates?|infants?|newborns?)\s+(?:excluded|contraindicated)\b/g, "");
  s = s.replace(/\bneonatal (?:dose|use|figure|rate|maximum|oral dose)\b[^,;)]*/g, "");
  // "(age: at least 1 mo)" / "(age ≥1 year only)" is a primary
  // declaration even though parenthetical; capture before stripping.
  let ageParen = null;
  const ap = s.match(new RegExp(`\\((?:age:?\\s*)?(?:at least|from|≥|>=)\\s*(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\b`));
  if (ap) ageParen = unitMonths(parseFloat(ap[1]), ap[2]);
  // Parentheticals are subordinate (notes quotes, other-band
  // figures) — strip them BEFORE clause splitting so a ";" inside
  // parentheses cannot leak a quoted band into the primary clause.
  // Their contents are kept only as a fallback declaration when
  // the primary clause declares nothing at all.
  const parens = [...s.matchAll(/\(([^)]*)\)/g)].map((m) => m[1]);
  s = s.replace(/\([^)]*\)/g, " ");
  const subordinate = /figure in notes|dose in notes|not this row|see notes|neonatal specialist|older child lower|different product|quoted|for comparison|comparison only/;
  const clauses = s.split(";").map((c) => c.trim())
    .filter((c) => c && !subordinate.test(c));
  return { primary: clauses[0] ?? "", clauses, ageParen, parens };
}

function explicitLowerInfo(clause) {
  const hits = [];
  const add = (idx, val, excl = false) => hits.push([idx, val, excl]);
  for (const m of clause.matchAll(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}?\\s*(?:-|to)\\s*(?:under\\s*|<\\s*)?\\d+(?:\\.\\d+)?\\s*${AGE_UNIT}\\b`, "g")))
    add(m.index, unitMonths(parseFloat(m[1]), m[2] ?? m[3]));
  for (const m of clause.matchAll(new RegExp(`(?:≥|>=|at least|from)\\s*(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\b`, "g")))
    add(m.index, unitMonths(parseFloat(m[1]), m[2]));
  for (const m of clause.matchAll(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\s*(?:and over|or over|and older|or older|\\+)`, "g")))
    add(m.index, unitMonths(parseFloat(m[1]), m[2]));
  // "12+ years" (plus before the unit, loop-18A).
  for (const m of clause.matchAll(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*\\+\\s*${AGE_UNIT}\\b`, "g")))
    add(m.index, unitMonths(parseFloat(m[1]), m[2]));
  for (const m of clause.matchAll(new RegExp(`(?:over|older than|more than|>)\\s*(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\b`, "g"))) {
    const v = unitMonths(parseFloat(m[1]), m[2]);
    // Loop-13A ">12 yr" convention: the 13th birthday (156 mo),
    // partitioning against through-the-12th-year "A-12 yr" bands.
    if (v === 144 && m[2].startsWith("y")) add(m.index, 156, false);
    else add(m.index, v, true);
  }
  for (const m of clause.matchAll(new RegExp(`aged\\s*(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}(?:\\s+of age)?\\s+(?:and above|and over|or above|or older)`, "g")))
    add(m.index, unitMonths(parseFloat(m[1]), m[2]));
  // Population + unitless bound means years (loop-15A):
  // "adults and children over 12" is over 12 yr — the explicit
  // bound wins over the child population word.
  for (const m of clause.matchAll(/\b(?:children|child|adults?|adolescents?|infants?|patients?|aged?|age)\b[^,;)]{0,24}?\bover\s*(\d+(?:\.\d+)?)(?!\d)(?!\s*(?:kg|mg|mcg|ml|g\b|%|mo|months?|yr|years?|wk|weeks?|days?|to\b|min\b|mins\b|minutes?\b|hr\b|hours?\b|sec\b|seconds?\b|times\b))/g)) {
    if (parseFloat(m[1]) < 2) continue; // "over 1 to 6 mo" / "over 1 min" is not years
    const v = parseFloat(m[1]) * 12;
    if (v === 144) add(m.index, 156, false);
    else add(m.index, v, true);
  }
  if (!hits.length) return null;
  hits.sort((a, b) => a[0] - b[0]);
  return { value: hits[0][1], exclusive: hits[0][2] }; // first in primary clause, never Math.min
}
function explicitLower(clause) {
  const i = explicitLowerInfo(clause);
  return i ? i.value : null;
}

function populationLower(clause) {
  const pops = [];
  if (/all ages|\bneonat|\bnewborn|from birth|\bpreterm|\bprematur/.test(clause)) pops.push(0);
  if (/\binfants?\b/.test(clause)) pops.push(1);
  if (/\btoddlers?\b/.test(clause)) pops.push(12);
  if (/\bchild|paediatric|pediatric/.test(clause)) pops.push(12);
  if (/adolescent|\bteen/.test(clause)) pops.push(144);
  if (/\badult|\belderly\b/.test(clause)) pops.push(216);
  // Preschool/pre-school is HL preschool-age 3-5 yr
  // (loop-16A): it narrows a child declaration to 36 mo,
  // but a younger named population still wins.
  if (/\bpre-?school/.test(clause) && (!pops.length || Math.min(...pops) >= 12))
    return 36;
  // School-age is the HL school-age band 6-12 yr (loop-18A):
  // lower 72 mo, upper 156 mo in declaredUpperInfo.
  if (/\bschool[- ]age/.test(clause) && (!pops.length || Math.min(...pops) >= 12))
    return 72;
  return pops.length ? Math.min(...pops) : null;
}

export function declaredLowerBound(label) {
  const { primary, clauses, ageParen, parens } = primaryClause(label);
  const explicit = explicitLower(primary);
  if (explicit !== null) return explicit;
  if (ageParen !== null) return ageParen;
  const pop = populationLower(primary);
  if (pop !== null) return pop;
  for (const c of [...clauses.slice(1), ...parens]) {
    if (/in notes|not this row|see notes/.test(c)) continue;
    const e = explicitLower(c);
    if (e !== null) return e;
    const p = populationLower(c);
    if (p !== null) return p;
  }
  return null;
}

/** Declared lower bound with exclusivity ("over X" => exclusive). */
export function declaredLowerInfo(label) {
  const { primary } = primaryClause(label);
  const info = explicitLowerInfo(primary);
  if (info) return info;
  const v = declaredLowerBound(label);
  return v === null ? null : { value: v, exclusive: false };
}

function upperHits(text, { paren = false } = {}) {
  const hits = [];
  // In a parenthetical only an explicit band/figure/max-age
  // statement declares an upper ("(HL 6 mo-5 yr figure)",
  // "(max age 12 yr)"); a risk warning ("hepatic risk under
  // 2 yr") does not.
  const parenOk = !paren || (/\bfigure\b|\bband\b|max(?:imum)? age|up to|\bonly\b|≤|<=|maximum|upper limit/.test(text)
    && !/different product|different route|not this row|in notes/.test(text));
  if (parenOk) {
    for (const m of text.matchAll(new RegExp(`\\d+(?:\\.\\d+)?\\s*${AGE_UNIT}?\\s*(?:-|to)\\s*(under\\s*|<\\s*)?(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\b`, "g"))) {
      const v = unitMonths(parseFloat(m[3]), m[4]);
      // Year bands are completed-years (through the upper year);
      // month/week/day bands are exact ceilings (loop-13A:
      // "0-3 mo" stops at 3 mo; atovaquone's completed-months
      // HL band is labelled "to under 25 mo" explicitly).
      hits.push(m[2] ? v : v + (m[4].startsWith("y") ? 12 : 0.001));
    }
    for (const m of text.matchAll(new RegExp(`(?:max(?:imum)? age|up to)\\s*(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\b`, "g"))) {
      const v = unitMonths(parseFloat(m[1]), m[2]);
      // "Up to X yr" is a through-that-year upper (loop-18A:
      // 156 for 12 yr, matching "12 years or younger");
      // month uppers stay exact ceilings. "Max age X yr"
      // without "only" stays literal.
      hits.push(/up to/.test(m[0])
        ? v + (m[2].startsWith("y") ? 12 : (/only/.test(text) ? 1 : 0))
        : (/only/.test(text) ? v + (m[2].startsWith("y") ? 12 : 1) : v));
    }
  }
  // "≤12 years of age", "12 yr maximum", "upper limit through
  // 12 yr" (rewritten "not for children over 12 yr") declare a
  // through-that-year/month ceiling (loop-13A), in primary text
  // and in band-stating parentheticals alike.
  if (!paren || parenOk) {
  for (const m of text.matchAll(new RegExp(`(?:≤|<=)\\s*(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\b`, "g"))) {
    const v = unitMonths(parseFloat(m[1]), m[2]);
    hits.push(v === 216 ? 216.001 : v + (m[2].startsWith("y") ? 12 : 0.001));
  }
  for (const m of text.matchAll(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\s+maximum\\b`, "g"))) {
    const v = unitMonths(parseFloat(m[1]), m[2]);
    hits.push(v + (m[2].startsWith("y") ? 12 : 0.001));
  }
  for (const m of text.matchAll(new RegExp(`upper limit through\\s*(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\b`, "g"))) {
    const v = unitMonths(parseFloat(m[1]), m[2]);
    // Through-that-year/month ceiling (loop-21A): "not over
    // 6 months" runs through the 6th month (upper 7), exactly
    // as "not over 12 years" runs through the 12th year (156)
    // — no 6.001 epsilon. ("X mo and under" live labels keep
    // their exact-ceiling 0.001 form below; no live label uses
    // a not-over month form.)
    hits.push(v + (m[2].startsWith("y") ? 12 : 1));
  }
  }
  if (!paren) {
    // "from birth to 12 yr" is a stated band through that year,
    // not a neonatal-only row (loop-14A).
    for (const m of text.matchAll(new RegExp(`(?:from birth|birth)\\s*(?:-|to)\\s*(under\\s*|<\\s*)?(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\b`, "g"))) {
      const v = unitMonths(parseFloat(m[2]), m[3]);
      hits.push(m[1] ? v : v + (m[3].startsWith("y") ? 12 : 0.001));
    }
    // "under 18s" / "under-18s" (years implied, loop-14A).
    for (const m of text.matchAll(/\bunder[- ]?(\d+(?:\.\d+)?)s\b/g))
      hits.push(parseFloat(m[1]) * 12);
    for (const m of text.matchAll(new RegExp(`(?:under|below|<)\\s*(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\b`, "g")))
      hits.push(unitMonths(parseFloat(m[1]), m[2]));
    for (const m of text.matchAll(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\s*(?:and under|or under|and younger|or younger|and less|or less)(?!\\s*\\d)`, "g"))) {
      const v = unitMonths(parseFloat(m[1]), m[2]);
      // "18 years and under" stops at the 18th birthday
      // (216 inclusive), not through the 18th year (loop-15A).
      hits.push(v === 216 ? 216.001 : v + (m[2].startsWith("y") ? 12 : 0.001));
    }
    for (const m of text.matchAll(new RegExp(`up to\\s*(\\d+(?:\\.\\d+)?)\\s*${AGE_UNIT}\\s*only\\b`, "g"))) {
      const v = unitMonths(parseFloat(m[1]), m[2]);
      hits.push(v + (m[2].startsWith("y") ? 12 : 1));
    }
  }
  return hits;
}

/** Declared upper bound as an exclusive month limit, or null.
 *  Scans the primary clause, non-subordinate later clauses and
 *  band-stating parentheticals; a population-word label carries
 *  its population ceiling (loop-13A): neonate/infant-only 12 mo,
 *  child without adolescent/adult 216 mo, adolescent without
 *  adult 228 mo. kind="population" ceilings are maxima only —
 *  an earlier explicit maxAge is not an undershoot. */
export function declaredUpperInfo(label) {
  const { primary, clauses, parens } = primaryClause(label);
  const primaryHits = upperHits(primary);
  if (primaryHits.length) return { value: Math.max(...primaryHits), kind: "explicit" };
  const hits = [];
  for (const c of clauses.slice(1)) {
    // A risk/warning clause ("; hepatic risk under 2 yr") is not
    // a population ceiling (loop-13A false-positive fix).
    if (/\brisk\b|warning|caution|contraindicated|avoid/.test(c)
        && !/\bonly\b|max(?:imum)? age|up to/.test(c)) continue;
    hits.push(...upperHits(c));
  }
  for (const par of parens) hits.push(...upperHits(par, { paren: true }));
  if (hits.length) return { value: Math.max(...hits), kind: "explicit" };
  const adult = /\badult|all ages|\belderly\b/.test(primary);
  if (!adult && /\bschool[- ]age/.test(primary) && !/\binfants?\b|\bneonat|\bnewborn/.test(primary)) return { value: 156, kind: "population" };
  if (!adult && /\bpre-?school/.test(primary) && !/\binfants?\b|\bneonat|\bnewborn/.test(primary)) return { value: 72, kind: "population" };
  if (!adult && /adolescent|\bteen/.test(primary)) return { value: 228, kind: "population" };
  if (!adult && /\btoddlers?\b/.test(primary)) return { value: 36, kind: "population" };
  if (!adult && /\bchild|paediatric|pediatric/.test(primary)) return { value: 216, kind: "population" };
  if (!adult && /\binfants?\b/.test(primary)) return { value: 12, kind: "population" };
  // "From birth" alone declares lower 0 with NO upper
  // (loop-20A: it carried a spurious 1-mo neonatal ceiling;
  // "all ages from birth" rows calculate at every age).
  if (!adult && /\bneonat|\bnewborn/.test(primary))
    return { value: 1, kind: "population" };
  return null;
}
export function declaredUpperBound(label) {
  const i = declaredUpperInfo(label);
  return i ? i.value : null;
}

export const normName = (s) =>
  s.toLowerCase().replace(/[—\-/±―+]/g, " ").replace(/\(.*?\)/g, " ")
    .replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

export function monographOf(name, reference, bands) {
  const cands = [name];
  const m = (reference ?? "").match(/\(([^)]+?)\s+monograph\)/);
  if (m) cands.push(m[1]);
  cands.push(name.replace(/\s+(IV|Tablet|Tab|Syrup|Capsule|Injection|Oral|Nebulised|Nebulized|Emergency|Asthma|Inotrope|Infusion).*$/i, ""));
  for (const c of cands) {
    const n = normName(c);
    if (bands[n]) return n;
    if (ALIAS[n] && bands[ALIAS[n]]) return ALIAS[n];
  }
  return null;
}

export const isHlReferenced = (reference) =>
  /harriet lane/i.test(reference ?? "") && !/no harriet lane/i.test(reference ?? "");

const NAMED_SOURCE = /WHO|BNF|FDA|PALS|Nelson|product label|product leaflet|protocol|guideline|guidance|trial|CRASH|ESPGHAN|NHLBI|Miller|ESC |AHA|unit |local|toxicology|specialist|EMA|Sanofi|labeling|leaflet/i;

/** rows: {ds,id,index,name,reference,label,gate,exclusive,maxAge,maxExclusive} calculable only. */
export function censusRows(rows, bands) {
  const stats = { rows: 0, mapped: 0, named: 0, exceptionRows: 0 };
  const violations = [];
  for (const r of rows) {
    stats.rows++;
    const declared = declaredLowerBound(r.label);
    const upperInfo = declaredUpperInfo(r.label);
    const upper = upperInfo?.value ?? null;
    const gate = (r.gate ?? 0) + (r.exclusive ? 0.001 : 0);
    const mk = monographOf(r.name, r.reference, bands);
    if (mk) stats.mapped++; else stats.named++;
    const tag = `${r.ds}:${r.id}[${r.index ?? "?"}] gate=${r.gate ?? 0} declared=${declared} upper=${upper} maxAge=${r.maxAge} mono=${mk} label=${r.label}`;
    const lowerInfo = declaredLowerInfo(r.label);
    if (declared === null) violations.push(`no-declared-lower-bound ${tag}`);
    else if (gate + 1e-9 < declared) violations.push(`gate-below-declared ${tag}`);
    else if (gate > declared + 0.01) violations.push(`gate-overshoots-declared ${tag}`);
    // "Over X" requires an exclusive gate at X (loop-12A Minor 3).
    if (lowerInfo?.exclusive && Math.abs((r.gate ?? 0) - declared) < 0.01 && !r.exclusive)
      violations.push(`exclusive-boundary-unenforced ${tag}`);
    if (upper !== null) {
      // Effective exclusive limit of maxAgeMonths.
      const effMax = r.maxAge === undefined || r.maxAge === null ? null
        : r.maxAge + (r.maxExclusive ? 0 : 0.001);
      if (effMax === null)
        violations.push(`upper-bound-unenforced ${tag}`);
      else if (effMax > upper + 1e-9)
        violations.push(`maxAge-past-upper-bound ${tag}`);
      // Through-year undershoot: maxAge must reach the declared
      // upper, not stop at the start of the upper year. A 1-mo
      // population upper (neonate-only, maxAge 1 inclusive) is
      // the one allowed inclusive-boundary form.
      else if (upperInfo.kind === "explicit" && effMax < upper - 0.02)
        violations.push(`maxAge-undershoots-upper-bound ${tag}`);
    }
    // Figure-to-population registry (loop-12A Misleading 1).
    const fig = FIGURE_BANDS[`${r.ds}:${r.id}[${r.index}]`];
    if (fig) {
      if (declared === null || Math.abs(declared - fig[0]) > 0.01)
        violations.push(`figure-band-lower-mismatch ${tag} figureBand=${fig}`);
      if (fig[1] !== null && (upper === null || Math.abs(upper - fig[1]) > 0.02))
        violations.push(`figure-band-upper-mismatch ${tag} figureBand=${fig}`);
    }
    if (!mk && isHlReferenced(r.reference)) violations.push(`hl-referenced-unmapped ${tag} ref=${r.reference}`);
    if (!mk && !NAMED_SOURCE.test(r.reference ?? ""))
      violations.push(`named-source-unstated ${tag} ref=${r.reference}`);
    if (mk && declared !== null && declared < Math.min(...bands[mk]) - 1e-9) {
      if (BAND_EXCEPTIONS[`${r.ds}:${r.id}[${r.index}]`]) stats.exceptionRows++;
      else violations.push(`declared-below-monograph-youngest ${tag} bands=${bands[mk]}`);
    }
  }
  return { stats, violations };
}

/** Non-calculable rows census (loop-13A, hardened loop-14A,
 *  tiers made label-only loop-15A): checked on the PRE-suffix
 *  source label — the load-time "confirm age/population band
 *  in notes" suffix injected by applyPopulationCeilings is
 *  stripped first and can never satisfy either check (seeded
 *  suffix-only rows fail).
 *  Population tiers count LABEL wording only (reaudit-loop14-1
 *  Misleading 1: notes/frequency words previously inflated
 *  "populationStated"), in precedence order:
 *   - unverifiedInLabel: UNVERIFIED in the label itself
 *     (do-not-use; counted here even if a population word
 *     also appears in the label);
 *   - populationNotEncodedInLabel: label explicitly states
 *     the population/age band is not encoded / must be
 *     confirmed (honest, but NOT a stated population);
 *   - populationStatedInLabel: population word or numeric
 *     age in the label itself;
 *   - labelledInNotesOnly: none of the above in the label,
 *     but population/reason wording exists in
 *     frequency/notes (user-visible, counted separately —
 *     never as a stated label population).
 *  A row with no population labelling anywhere, or no
 *  non-calculable reason anywhere (real category: UNVERIFIED
 *  / not calculated / BSA / topical-eye-ear-nasal / adult
 *  figure / protocol-specialist / product directions /
 *  gestation-PMA table / gram-for-gram antidote / age-banded
 *  table with the bands in notes / weight bands stated in
 *  frequency — "confirm", "see notes", bare "band"/"weight"/
 *  "age" do not count), is a violation.
 *  rows: {ds,id,index,label,frequency,notes,calculable}. */
export function censusNonCalcRows(rows) {
  const violations = [];
  const stats = { rows: rows.length, populationStatedInLabel: 0,
    populationNotEncodedInLabel: 0, unverifiedInLabel: 0,
    labelledInNotesOnly: 0 };
  const stripSuffix = (label) => (label ?? "").replace(
    /\s*(?:— non-calculable: confirm age\/population band in notes|\(confirm age\/population band in notes\))\s*$/, "");
  const REASON = /unverified|not calculated|non-calculable|not calculable|formulation- and weight-specific|do not calculate|do not use this row|not a (?:single |fixed )?dose|bsa|body surface|topical|eye drops|ear drops|nasal|cream|gel|ointment|apply|adult|protocol|specialist|product directions|per product|not this row|removed from calculation|dietitian|dialysis|co-medication|enzyme|lipase|gestation|pma|postnatal|gram-for-gram|antidote/i;
  const POP_STATED = /neonat|newborn|infant|child|adolescent|adult|all ages|teen|paediatric|pediatric|toddler|\d+\s*(?:mo|months?|yr|years?|wk|weeks?|days?)\b/i;
  const NOT_ENCODED = /population band not encoded|band is not encoded|not encoded|confirm (?:the )?(?:age\/population|population|age|band)|population in the monograph|age\/weight band/i;
  for (const r of rows) {
    const label = stripSuffix(r.label);
    const tag = `${r.ds}:${r.id}[${r.index ?? "?"}] label=${label}`;
    const text = `${label} ${r.frequency ?? ""} ${r.notes ?? ""}`;
    const ageBandedTable = /age-banded/i.test(text)
      && /\d+\s*(?:mo|months?|yr|years?|wk|weeks?)/i.test(r.notes ?? "");
    const weightBandsStated = /weight bands?/i.test(text)
      && /\d+\s*(?:-|–|<)\s*\d*\s*kg|≥\s*\d+\s*kg|<\s*\d+\s*kg/i.test(`${r.frequency ?? ""} ${r.notes ?? ""}`);
    if (!REASON.test(text) && !ageBandedTable && !weightBandsStated)
      violations.push(`noncalc-no-reason ${tag}`);
    if (/unverified/i.test(label)) stats.unverifiedInLabel++;
    else if (NOT_ENCODED.test(label)) stats.populationNotEncodedInLabel++;
    else if (POP_STATED.test(label)) stats.populationStatedInLabel++;
    else if (POP_STATED.test(text) || NOT_ENCODED.test(text)
        || /unverified/i.test(text)) stats.labelledInNotesOnly++;
    else violations.push(`noncalc-no-population-labelling ${tag}`);
  }
  return { stats, violations };
}
