// Population-word age ceilings (audit loop-13A, 2026-12-12).
//
// Convention, applied uniformly to every calculable row of both
// unified datasets (calculator + formulary) at load:
//   neonate/newborn-only label  -> stops under 1 mo
//   infant (no child) label     -> stops under 12 mo
//   child (no adolescent/adult) -> stops under 216 mo (18th
//     birthday: a child-labelled row never calculates at
//     exactly 18 yr)
//   adolescent/teen (no adult)  -> HL band runs through the
//     18th year (under 228 mo declared), but this paediatric
//     app's scope hard-stops at 216 mo INCLUSIVE in both dose
//     engines ("Enter a valid age (0-18 years)"), so the
//     effective ceiling encoded at load is 216 mo inclusive:
//     adolescent rows calculate at exactly 18 yr and never
//     after (loop-14A reconciliation of convention + engine).
//   adult / all-ages label      -> no population ceiling in
//     the data, but the same 216-mo engine scope applies in
//     this app (adult rows calculate at exactly 216 mo only).
//   paediatric label            -> child ceiling (under 216)
// An explicit earlier maxAgeMonths in the data always wins; this
// only caps rows whose stated population ends before their
// encoded (or missing) maxAge. The census in tests/hl-census.mjs
// enforces the same ceilings, so a label/gate mismatch fails CI.
//
// Non-calculable rows whose label+frequency carry no
// population/age wording get an explicit confirm-band suffix so
// the displayed label never presents a bare figure.

interface CeilingRow {
  label?: string;
  frequency?: string;
  notes?: string;
  calculable?: boolean;
  maxAgeMonths?: number;
  maxAgeExclusive?: boolean;
}

function primaryClause(label: string): string {
  return label
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .split(";")[0];
}

export function populationCeilingMonths(label?: string): number | null {
  const primary = primaryClause(label ?? "");
  if (/\badult|all ages/.test(primary)) return null;
  if (/adolescent|\bteen/.test(primary)) return 216;
  // Toddler band stops under 36 mo (loop-15A parser mirror).
  if (/\btoddlers?\b/.test(primary)) return 36;
  // Preschool band is HL preschool-age 3-5 yr, stops
  // under 72 mo (loop-16A parser mirror).
  // School-age band is HL school-age 6-12 yr, stops under
  // 156 mo (loop-18A parser mirror).
  if (/\bschool[- ]age/.test(primary)) return 156;
  if (/\bpre-?school/.test(primary)) return 72;
  if (/\bchild|paediatric|pediatric/.test(primary)) return 216;
  if (/\binfants?\b/.test(primary)) return 12;
  // "from birth to 12 yr" is a stated band to that age, not a
  // neonatal-only row (loop-14A parser residual).
  const birthTo = primary.match(/(?:from birth|birth)\s*(?:-|to)\s*(\d+(?:\.\d+)?)\s*(mo|months?|yr|years?)/);
  if (birthTo) {
    const v = parseFloat(birthTo[1]) * (birthTo[2].startsWith("y") ? 12 : 1);
    return birthTo[2].startsWith("y") ? v + 12 : v;
  }
  if (/\bneonat|\bnewborn|from birth|first month of life/.test(primary)) return 1;
  return null;
}

const POP_WORD =
  /neonat|newborn|infant|child|adolescent|adult|all ages|\d+\s*(?:mo|months?|yr|years?|wk|weeks?|days?)|age|weight|band/i;

export function applyPopulationCeilings<T extends CeilingRow>(rows: T[]): T[] {
  return rows.map((row) => {
    if (row.calculable === false) {
      const shown = `${row.label ?? ""} ${row.frequency ?? ""}`;
      if (POP_WORD.test(shown)) return row;
      const suffix = /unverified|non-calculable|see notes/i.test(row.label ?? "")
        ? " (confirm age/population band in notes)"
        : " — non-calculable: confirm age/population band in notes";
      return { ...row, label: `${row.label ?? "Dose"}${suffix}` };
    }
    const ceiling = populationCeilingMonths(row.label);
    if (ceiling === null) return row;
    // An explicit maxAge in the data is a stated band (e.g.
    // nirsevimab neonate/infant under 24 mo) and always wins
    // over the population-word ceiling; the census still
    // checks that explicit band against the label.
    if (row.maxAgeMonths !== undefined) return row;
    // Adolescent/teen effective ceiling is 216 INCLUSIVE (app
    // scope); child/paediatric/infant/neonate ceilings are
    // exclusive at their boundary (loop-14A).
    const primary = primaryClause(row.label ?? "");
    const inclusive = /adolescent|\bteen/.test(primary) && ceiling === 216;
    return { ...row, maxAgeMonths: ceiling, maxAgeExclusive: !inclusive };
  });
}
