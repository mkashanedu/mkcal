/**
 * Smart drug search (P7) — tolerant matching for busy clinical use:
 *  - plain substring matching (as before)
 *  - brand / alternate names via an alias table (Lasix → Furosemide,
 *    Ventolin → Salbutamol, Acetaminophen → Paracetamol, …)
 *  - small typos: a query of 4+ letters matches a drug-name word within
 *    edit distance 1 (2 for queries of 7+ letters)
 * Pure functions, no imports — safe to use from any screen.
 */

export const DRUG_ALIASES: Record<string, string> = {
  acetaminophen: "paracetamol",
  tylenol: "paracetamol",
  lasix: "furosemide",
  adrenalin: "epinephrine",
  adrenaline: "epinephrine",
  noradrenalin: "norepinephrine",
  noradrenaline: "norepinephrine",
  albuterol: "salbutamol",
  ventolin: "salbutamol",
  rocephin: "ceftriaxone",
  vancocin: "vancomycin",
  meronem: "meropenem",
  precedex: "dexmedetomidine",
  versed: "midazolam",
  ketalar: "ketamine",
  gtn: "nitroglycerin",
  augmentin: "amoxicillin-clavulanate",
  "co-amoxiclav": "amoxicillin-clavulanate",
  coamoxiclav: "amoxicillin-clavulanate",
  zithromax: "azithromycin",
  flagyl: "metronidazole",
  diflucan: "fluconazole",
  brufen: "ibuprofen",
  advil: "ibuprofen",
  mgso4: "magnesium",
  cacl2: "calcium chloride",
  solumedrol: "methylprednisolone",
  medrol: "methylprednisolone",
  decadron: "dexamethasone",
  aminophylline: "aminophylline",
  theophylline: "aminophylline",
  // Pakistani market brand names (verified present in the dataset, Nov 2026)
  panadol: "paracetamol",
  lanoxin: "digoxin",
  inderal: "propranolol",
  aldactone: "spironolactone",
  tegral: "carbamazepine",
  epilim: "sodium valproate",
  rivotril: "clonazepam",
  septran: "co-trimoxazole",
  gravinate: "dimenhydrinate",
  risek: "omeprazole",
  deltacortril: "prednisolone",
  // Statin/PPI brands
  lipitor: "atorvastatin",
  crestor: "rosuvastatin",
  zocor: "simvastatin",
  pariet: "rabeprazole",
  rabicip: "rabeprazole",
  // Round-5 brands (Nov 2026)
  napa: "paracetamol",
  febrol: "paracetamol",
  adol: "paracetamol",
  fevadol: "paracetamol",
  ibugesic: "ibuprofen",
  meftal: "mefenamic acid",
  voveran: "diclofenac",
  dynapar: "diclofenac",
  dicloran: "diclofenac",
  clavam: "amoxicillin-clavulanate",
  moxclav: "amoxicillin-clavulanate",
  azithral: "azithromycin",
  azee: "azithromycin",
  cetzine: "cetirizine",
  alerid: "cetirizine",
  atarax: "hydroxyzine",
  allegra: "fexofenadine",
  omez: "omeprazole",
  ocid: "omeprazole",
  pantodac: "pantoprazole",
  udiliv: "ursodeoxycholic",
  imodium: "loperamide",
  eldoper: "loperamide",
  losacar: "losartan",
  repace: "losartan",
  tozaar: "losartan",
  angizaar: "losartan",
  amlokind: "amlodipine",
  lomoh: "enoxaparin",
  thyronorm: "levothyroxine",
  eltroxin: "levothyroxine",
  euthyrox: "levothyroxine",
  glycomet: "metformin",
  novomix: "insulin aspart",
  glaritus: "insulin glargine",
  basalog: "insulin glargine",
  wosulin: "insulin",
  insuman: "insulin",
  nexito: "escitalopram",
  serlift: "sertraline",
  fludac: "fluoxetine",
  tryptomer: "amitriptyline",
  tofranil: "imipramine",
  carbatol: "carbamazepine",
  lamitor: "lamotrigine",
  topaz: "topiramate",
  lobazam: "clobazam",
  lonazep: "clonazepam",
  calmpose: "diazepam",
  powercef: "ceftriaxone",
  claforan: "cefotaxime",
  caricef: "cefixime",
  glevo: "levofloxacin",
  moxicip: "moxifloxacin",
  genticyn: "gentamicin",
  linox: "linezolid",
  azactam: "aztreonam",
  macrobid: "nitrofurantoin",
  canesten: "clotrimazole",
  daktarin: "miconazole",
  grisovin: "griseofulvin",
  herpex: "acyclovir",
  fluvir: "oseltamivir",
  virazole: "ribavirin",
  epivir: "lamivudine",
  zeffix: "lamivudine",
  retrovir: "zidovudine",
  vomikind: "ondansetron",
  neupogen: "filgrastim",
  cuprimine: "penicillamine",
  montiget: "montelukast",
  intal: "cromolyn",
  perinorm: "metoclopramide",
  vomistop: "domperidone",
  frusenex: "furosemide",
  procoralan: "ivabradine",
  qutipin: "quetiapine",
  risdone: "risperidone",
  levipil: "levetiracetam",
  clopitab: "clopidogrel",
  deplatt: "clopidogrel",
  carvil: "carvedilol",
  levolin: "levalbuterol",
  ditropan: "oxybutynin",
  pyridium: "phenazopyridine",
  omnicef: "cefdinir",
  adoxa: "doxycycline",
  // Round-4 brands (Nov 2026)
  hydryllin: "diphenhydramine",
  betnovate: "betamethasone",
  maxidex: "dexamethasone",
  zaditen: "ketotifen",
  fexet: "fexofenadine",
  advagraf: "tacrolimus",
  pangraf: "tacrolimus",
  azoran: "azathioprine",
  emeset: "ondansetron",
  domel: "domperidone",
  kytril: "granisetron",
  stemetil: "prochlorperazine",
  largactil: "chlorpromazine",
  serenace: "haloperidol",
  haldol: "haloperidol",
  zyprexa: "olanzapine",
  seroquel: "quetiapine",
  tegretol: "carbamazepine",
  depakine: "sodium valproate",
  gabica: "gabapentin",
  urbanyl: "clobazam",
  eptoin: "phenytoin",
  mysoline: "primidone",
  zarontin: "ethosuximide",
  burinex: "bumetanide",
  zaroxolyn: "metolazone",
  ciplar: "propranolol",
  atenol: "atenolol",
  renitec: "enalapril",
  zestril: "lisinopril",
  cozaar: "losartan",
  diovan: "valsartan",
  tareg: "valsartan",
  amlocard: "amlodipine",
  stamlo: "amlodipine",
  calcigard: "nifedipine",
  cardizem: "diltiazem",
  disprin: "aspirin",
  ecosprin: "aspirin",
  xarelto: "rivaroxaban",
  pradaxa: "dabigatran",
  amicar: "aminocaproic acid",
  glucophage: "metformin",
  insulatard: "insulin",
  pantocid: "pantoprazole",
  pepcid: "famotidine",
  ulcogant: "sucralfate",
  antepsin: "sucralfate",
  carafate: "sucralfate",
  primperan: "metoclopramide",
  reglan: "metoclopramide",
  ondem: "ondansetron",
  calamox: "amoxicillin-clavulanate",
  amoxil: "amoxicillin",
  penbritin: "ampicillin",
  floxapen: "flucloxacillin",
  piptaz: "piperacillin-tazobactam",
  duricef: "cefadroxil",
  suprax: "cefixime",
  zinacef: "cefuroxime",
  zinnat: "cefuroxime",
  ceclor: "cefaclor",
  distaclor: "cefaclor",
  fortaz: "ceftazidime",
  maxipime: "cefepime",
  invanz: "ertapenem",
  primaxin: "imipenem",
  zyvox: "linezolid",
  amikin: "amikacin",
  garamycin: "gentamicin",
  tobradex: "tobramycin",
  ciproxin: "ciprofloxacin",
  cravit: "levofloxacin",
  zanocin: "ofloxacin",
  klaricid: "clarithromycin",
  erythrocin: "erythromycin",
  vibramycin: "doxycycline",
  bactrim: "co-trimoxazole",
  septra: "co-trimoxazole",
  metrogyl: "metronidazole",
  vfend: "voriconazole",
  cancidas: "caspofungin",
  ambisome: "amphotericin",
  fungizone: "amphotericin",
  nizoral: "ketoconazole",
  spornox: "itraconazole",
  lamisil: "terbinafine",
  mycostatin: "nystatin",
  zovirax: "acyclovir",
  valtrex: "valacyclovir",
  cymevene: "ganciclovir",
  valcyte: "valganciclovir",
  tamiflu: "oseltamivir",
  foscavir: "foscarnet",
  rimactane: "rifampicin",
  myambutol: "ethambutol",
  coartem: "artemether-lumefantrine",
  lariam: "mefloquine",
  plaquenil: "hydroxychloroquine",
  aralen: "chloroquine",
  nivaquine: "chloroquine",
  "depo-medrol": "methylprednisolone",
  asthalin: "salbutamol",
  spiriva: "tiotropium",
  flixonase: "fluticasone",
  budecort: "budesonide",
  montika: "montelukast",
  nuelin: "aminophylline",
  phyllocontin: "aminophylline",
  nubain: "nalbuphine",
  duragesic: "fentanyl",
  sublimaze: "fentanyl",
  oramorph: "morphine",
  hypnomidate: "etomidate",
  zemuron: "rocuronium",
  scoline: "succinylcholine",
  anectine: "succinylcholine",
  xylocaine: "lidocaine",
  marcaine: "bupivacaine",
  narcan: "naloxone",
  romazicon: "flumazenil",
  anexate: "flumazenil",
  dantrium: "dantrolene",
  zincat: "zinc",
  maltofer: "iron",
  // Round-3 brands (Nov 2026)
  fasigyn: "tinidazole",
  secnidal: "secnidazole",
  pentostam: "sodium stibogluconate",
  impavido: "miltefosine",
  veklury: "remdesivir",
  viread: "tenofovir",
  tivicay: "dolutegravir",
  baraclude: "entecavir",
  relenza: "zanamivir",
  keflor: "cefaclor",
  targocid: "teicoplanin",
  tygacil: "tigecycline",
  tiberal: "ornidazole",
  eraxis: "anidulafungin",
  nembutal: "pentobarbital",
  aldomet: "methyldopa",
  bisolvon: "bromhexine",
  mucosolvan: "ambroxol",
  urecholine: "bethanechol",
  aredia: "pamidronate",
  promacta: "eltrombopag",
  parlodel: "bromocriptine",
  benadryl: "diphenhydramine",
  alinia: "nitazoxanide",
  // Round-2 brands (Nov 2026)
  konakion: "vitamin k",
  pentothal: "thiopental",
  isoptin: "verapamil",
  velosef: "cephradine",
  unasyn: "ampicillin-sulbactam",
  sulbacef: "cefoperazone",
  buscopan: "hyoscine butylbromide",
  corlanor: "ivabradine",
  ivacard: "ivabradine",
  hidrasec: "racecadotril",
  "neo-mercazole": "carbimazole",
  persantin: "dipyridamole",
  exjade: "deferasirox",
  desferal: "deferoxamine",
  hydrea: "hydroxyurea",
  cyanokit: "hydroxocobalamin",
  artesun: "artesunate",
  artane: "trihexyphenidyl",
  lantus: "insulin glargine",
  novorapid: "insulin aspart",
  falcigo: "artesunate",
  carnitor: "levocarnitine",
  "penicillamine-brand": "penicillamine",
  // Brand bank expansion (Nov 2026) — har target dataset me verify karke add kiya
  voltral: "diclofenac",
  cataflam: "diclofenac",
  avil: "pheniramine",
  nexum: "esomeprazole",
  plavix: "clopidogrel",
  ponstan: "mefenamic acid",
  calpol: "paracetamol",
  nurofen: "ibuprofen",
  motilium: "domperidone",
  maxolon: "metoclopramide",
  zofran: "ondansetron",
  phenergan: "promethazine",
  keppra: "levetiracetam",
  lamictal: "lamotrigine",
  topamax: "topiramate",
  neurontin: "gabapentin",
  zyrtec: "cetirizine",
  singulair: "montelukast",
  losec: "omeprazole",
  controloc: "pantoprazole",
  clexane: "enoxaparin",
  coumadin: "warfarin",
  loprin: "aspirin",
  diamox: "acetazolamide",
  duphalac: "lactulose",
  dulcolax: "bisacodyl",
  senokot: "senna",
  zyloric: "allopurinol",
  imuran: "azathioprine",
  prograf: "tacrolimus",
  cellcept: "mycophenolate",
  sandimmun: "cyclosporine",
  minirin: "desmopressin",
  sandostatin: "octreotide",
  cordarone: "amiodarone",
  tenormin: "atenolol",
  norvasc: "amlodipine",
  adalat: "nifedipine",
  capoten: "captopril",
  valium: "diazepam",
  ativan: "lorazepam",
  dormicum: "midazolam",
  risperdal: "risperidone",
  zoloft: "sertraline",
  prozac: "fluoxetine",
  cipralex: "escitalopram",
  telfast: "fexofenadine",
  claritine: "loratadine",
  xyzal: "levocetirizine",
  keflex: "cephalexin",
  fortum: "ceftazidime",
  tienam: "imipenem",
  tazocin: "piperacillin-tazobactam",
  ciprobay: "ciprofloxacin",
  avelox: "moxifloxacin",
  tavanic: "levofloxacin",
  levaquin: "levofloxacin",
  diprivan: "propofol",
  tracrium: "atracurium",
  nimbex: "cisatracurium",
  esmeron: "rocuronium",
  norcuron: "vecuronium",
  bridion: "sugammadex",
  adenocor: "adenosine",
  brevibloc: "esmolol",
  robinul: "glycopyrrolate",
  prostigmin: "neostigmine",
  transamin: "tranexamic acid",
  traxyl: "tranexamic acid",
  kinz: "nalbuphine",
  tramal: "tramadol",
  "solu-medrol": "methylprednisolone",
  "solu-cortef": "hydrocortisone",
  oradexon: "dexamethasone",
  pulmicort: "budesonide",
  flixotide: "fluticasone",
  atrovent: "ipratropium",
  bricanyl: "terbutaline",
  humulin: "insulin",
  actrapid: "insulin",
  dilantin: "phenytoin",
  gardenal: "phenobarbital",
  luminal: "phenobarbital",
  sabril: "vigabatrin",
  frisium: "clobazam",
};

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Damerau–Levenshtein distance (optimal string alignment): Levenshtein
 * plus adjacent transposition as a single edit, so "adrenalnie" and
 * "furosemdie" still match. Capped at length difference 2 like before.
 */
function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const m = a.length;
  const n = b.length;
  const d: number[][] = Array.from({ length: m + 1 }, (_, i) => {
    const row = new Array<number>(n + 1).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[m][n];
}

/**
 * Symptom / complaint hints (English + Roman Urdu) → generic drug names
 * or field words. A nurse who types the problem ("bukhar", "seizure",
 * "ulti") lands on the drugs used for it. Targets are matched as
 * substrings against the same fields as the query, so a target that is
 * not in the dataset simply never matches — no dead entries.
 */
export const SYMPTOM_HINTS: Record<string, string[]> = {
  fever: ["paracetamol", "ibuprofen"],
  bukhar: ["paracetamol", "ibuprofen"],
  pain: ["paracetamol", "ibuprofen", "morphine", "fentanyl", "diclofenac"],
  dard: ["paracetamol", "ibuprofen", "morphine", "fentanyl", "diclofenac"],
  seizure: ["levetiracetam", "midazolam", "lorazepam", "phenytoin", "phenobarbital"],
  seizures: ["levetiracetam", "midazolam", "lorazepam", "phenytoin", "phenobarbital"],
  convulsion: ["levetiracetam", "midazolam", "lorazepam", "phenytoin"],
  fits: ["levetiracetam", "midazolam", "phenytoin", "phenobarbital"],
  jhatke: ["levetiracetam", "midazolam", "phenytoin"],
  mirgi: ["levetiracetam", "phenytoin", "phenobarbital", "sodium valproate"],
  vomiting: ["ondansetron", "metoclopramide", "domperidone"],
  nausea: ["ondansetron", "metoclopramide", "domperidone"],
  ulti: ["ondansetron", "metoclopramide", "domperidone"],
  diarrhoea: ["zinc", "loperamide", "racecadotril"],
  diarrhea: ["zinc", "loperamide", "racecadotril"],
  dast: ["zinc", "loperamide"],
  constipation: ["lactulose", "bisacodyl", "senna"],
  qabz: ["lactulose", "bisacodyl", "senna"],
  cough: ["salbutamol", "ambroxol", "bromhexine"],
  khansi: ["salbutamol", "ambroxol", "bromhexine"],
  wheeze: ["salbutamol", "ipratropium", "budesonide", "aminophylline"],
  asthma: ["salbutamol", "ipratropium", "budesonide", "magnesium", "montelukast"],
  saans: ["salbutamol", "ipratropium", "budesonide"],
  allergy: ["cetirizine", "diphenhydramine", "hydroxyzine", "fexofenadine"],
  allergic: ["cetirizine", "diphenhydramine", "hydroxyzine"],
  rash: ["cetirizine", "diphenhydramine", "hydroxyzine"],
  sedation: ["midazolam", "dexmedetomidine", "ketamine", "propofol"],
  sedate: ["midazolam", "dexmedetomidine", "ketamine"],
  shock: ["epinephrine", "norepinephrine", "dopamine", "dobutamine"],
  hypotension: ["epinephrine", "norepinephrine", "dopamine", "dobutamine"],
  arrest: ["epinephrine", "amiodarone", "lidocaine"],
  svt: ["adenosine", "amiodarone", "esmolol"],
  bradycardia: ["atropine", "epinephrine"],
  tachycardia: ["adenosine", "amiodarone", "esmolol"],
  hypoglycemia: ["dextrose", "glucose"],
  hypoglycaemia: ["dextrose", "glucose"],
  hyperkalemia: ["calcium", "insulin", "salbutamol", "sodium bicarbonate"],
  hyperkalaemia: ["calcium", "insulin", "salbutamol", "sodium bicarbonate"],
  infection: ["amoxicillin", "ceftriaxone", "meropenem", "vancomycin"],
  antibiotic: ["amoxicillin", "ceftriaxone", "meropenem", "vancomycin"],
  dehydration: ["ringer", "saline"],
  bleeding: ["tranexamic", "vitamin k", "octreotide"],
  khoon: ["tranexamic", "vitamin k"],
  poisoning: ["naloxone", "acetylcysteine", "flumazenil", "atropine", "methylene blue", "pyridoxine", "hydroxocobalamin", "thiosulfate", "protamine"],
  overdose: ["naloxone", "acetylcysteine", "flumazenil", "atropine", "methylene blue", "pyridoxine", "hydroxocobalamin", "thiosulfate", "protamine"],
  antidote: ["naloxone", "acetylcysteine", "flumazenil", "atropine", "methylene blue", "pyridoxine", "hydroxocobalamin", "thiosulfate", "protamine"],
  toxin: ["naloxone", "acetylcysteine", "flumazenil", "atropine", "methylene blue"],
};

/** All hint targets a query expands to (whole query + each token). */
export function symptomHintTargets(rawQuery: string): string[] {
  const q = normalize(rawQuery);
  const out = new Set<string>();
  if (SYMPTOM_HINTS[q]) SYMPTOM_HINTS[q].forEach((t) => out.add(t));
  q.split(" ").forEach((tok) => {
    if (SYMPTOM_HINTS[tok]) SYMPTOM_HINTS[tok].forEach((t) => out.add(t));
  });
  return [...out];
}

/**
 * Does a drug with the given text fields match the user's query?
 * `fields` should include the drug name first (fuzzy matching applies to
 * the name only, so typos never produce wild indication matches).
 */
export function matchesDrugQuery(fields: string[], rawQuery: string): boolean {
  const q = normalize(rawQuery);
  if (!q) return true;

  const normFields = fields.filter(Boolean).map(normalize);
  const name = normFields[0] ?? "";

  // Direct substring on any field.
  if (normFields.some((f) => f.includes(q))) return true;

  // Alias expansion: whole query, and each query token.
  const aliasTargets = new Set<string>();
  if (DRUG_ALIASES[q]) aliasTargets.add(DRUG_ALIASES[q]);
  q.split(" ").forEach((tok) => {
    if (DRUG_ALIASES[tok]) aliasTargets.add(DRUG_ALIASES[tok]);
  });
  for (const t of aliasTargets) {
    if (normFields.some((f) => f.includes(t))) return true;
  }

  // Symptom hints: "bukhar" / "seizure" / "ulti" → the drugs used for it.
  for (const t of symptomHintTargets(rawQuery)) {
    if (normFields.some((f) => f.includes(t))) return true;
  }

  // Typo tolerance against the drug name's words.
  if (q.length >= 4 && !q.includes(" ")) {
    const maxDist = q.length >= 7 ? 2 : 1;
    const words = name.split(/[\s-]+/).filter(Boolean);
    for (const w of words) {
      if (Math.abs(w.length - q.length) <= maxDist && editDistance(q, w) <= maxDist) {
        return true;
      }
    }
    // Also allow the query to be a near-prefix of the full name
    // (e.g. "amiodrone" for "amiodarone").
    if (editDistance(q, name.slice(0, q.length)) <= maxDist) return true;
  }

  return false;
}

/**
 * Ranked match score for ordering search results (0 = no match).
 * Name hits beat field hits, exact/prefix beats substring, and direct
 * hits beat alias / symptom-hint / typo hits. Purely additive — screens
 * that only need a boolean keep using matchesDrugQuery.
 */
export function scoreDrugMatch(fields: string[], rawQuery: string): number {
  const q = normalize(rawQuery);
  if (!q) return 0;
  const normFields = fields.filter(Boolean).map(normalize);
  const name = normFields[0] ?? "";
  if (!matchesDrugQuery(fields, rawQuery)) return 0;
  if (name === q) return 100;
  if (name.startsWith(q)) return 90;
  if (name.includes(q)) return 80;
  if (normFields.some((f) => f.includes(q))) return 60;
  if (DRUG_ALIASES[q] && normFields.some((f) => f.includes(DRUG_ALIASES[q]))) return 55;
  if (symptomHintTargets(rawQuery).some((t) => normFields.some((f) => f.includes(t)))) return 45;
  return 30; // typo-tolerant hit
}

/** Stable sort of items by their match score for the query, best first. */
export function rankByMatch<T>(items: T[], fieldsOf: (item: T) => string[], rawQuery: string): T[] {
  return items
    .map((item, i) => ({ item, i, score: scoreDrugMatch(fieldsOf(item), rawQuery) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map((x) => x.item);
}
