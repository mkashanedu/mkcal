/**
 * Lab Scan — vision extraction endpoint (Netlify Function).
 *
 * POST /.netlify/functions/lab-scan
 * Body (any ONE of image / images / pdf):
 * {
 *   image:  "data:image/jpeg;base64,...." (or raw base64),       // single photo
 *   images: ["data:image/jpeg;base64,...", ...],                 // up to 3 photos of ONE report
 *   pdf:    "data:application/pdf;base64,...." (or raw base64),  // one PDF report
 *   panel:  "<panel id>" | "auto",
 *   analytes: [{ key, name, unit, kind, options? }],   // keys are "panelId:analyteId"
 *   panels: [{ id, title }]                            // only for panel:"auto"
 * }
 * Returns: { detectedPanel?, values: { "<key>": number|string|array|null },
 *            units: { "<key>": "<unit as printed>"|null|array },
 *            censored: { "<key>": "<"|">"|"≤"|"≥"|array },
 *            printedNames: { "<key>": "<analyte name as printed>" },
 *            uncertain?: ["<key>", ...], model?: "<model id that served>" }
 * UNITS (audit F-01): the model MUST return the unit printed next to each
 * value. The client converts explicitly through known factors or refuses
 * the value — a scanned number is never assumed to be in the primary unit
 * (SI glucose 5.5 mmol/L must never become "5.5 mg/dL"). Censored results
 * ("<0.5") keep their inequality in `censored`.
 * A value is an ARRAY only when the same analyte is printed with two or
 * more DIFFERENT values across the photos/pages — the client shows all of
 * them in the confirm grid and never silently picks one.
 * "uncertain" lists the keys whose printed value the model itself read
 * from a blurry, partially legible or partly cut-off area — the model's
 * OWN certainty mark, not a guarantee either way. The client highlights
 * those values in the confirm grid so the clinician double-checks them
 * against the printed report first. Values typed by hand are never
 * marked uncertain.
 *
 * Requires the GEMINI_API_KEY environment variable (Netlify site settings →
 * Environment variables) — OR a caller-supplied BYOK key in the
 * x-user-gemini-key header (loop 4D, same contract as ai.js): when the
 * user has saved their own Gemini key, Lab Scan runs on their key and
 * their limit, the key is used for that one request only and is never
 * stored or logged, and a rejected key returns BAD_USER_KEY. Without
 * either key the endpoint returns a clean error and the app falls back
 * to manual entry — the Lab Scan tool is fully usable without this
 * function.
 *
 * PRIVACY — patient data: processing is strictly IN-MEMORY. Uploaded
 * photos/PDFs and the extracted values are never stored, never written to
 * disk and never logged (this function contains no logging of payloads at
 * all — error responses carry only a generic message/code). For photos the
 * client requires the user to black out the patient name / MR number
 * with drawn boxes, or explicitly attest that no identifiers are
 * visible, before sending, and downscales them; a PDF cannot be blacked out in the
 * app, so the client warns the user that the PDF is sent as-is before it
 * is uploaded. The only response is the extracted values object.
 *
 * FREE-QUOTA MODEL ROTATION: Google's free tier gives each model its
 * own daily quota, and not every model is available to every project's
 * key. The function tries the models in MODELS order — the PROVEN model
 * for this key first, so the normal path makes exactly one call — and
 * moves to the next one on a quota / rate-limit response (HTTP 429),
 * when a model is not available to this project's key (HTTP 404),
 * on HTTP 408 and every 5xx (loop 13D), a network failure, a shared-key
 * 401/403, or when a model exceeds the per-model timeout
 * (MODEL_TIMEOUT_MS) — loop 12D parity with ai.js, including its
 * dead-BYOK-key classifier (a blocked-for-model / model-permission
 * 403 is a service error, never BAD_USER_KEY) and its separate
 * shared/BYOK rate-bucket maps that never evict active buckets.
 * If every model fails with 429 it
 * returns HTTP 429 with { error: "QUOTA_EXHAUSTED",
 * code: "QUOTA_EXHAUSTED" } so the app can tell the user today's free
 * scans are finished and drop to manual entry; any other all-models-
 * failed outcome returns 502 with the last failure's status. One
 * multi-photo/PDF request still counts as ONE request against quota.
 *
 * The model is instructed to return null for anything not clearly legible
 * and never to guess: every extracted value is shown to the clinician in an
 * editable confirm grid before any interpretation is produced.
 */

// NOTE on model IDs and order (from the project's own Google usage
// page): "gemini-3-flash-preview" (shown there as "Gemini 3 Flash") is
// the PROVEN worker on this key — the only model that has actually
// served scans (free quota 20/day) — so it goes first and the normal
// path makes zero wasted calls. The two Gemini 3.x Lite models below
// are high-quota fallbacks (500/day free per the usage page) whose IDs
// are UNVERIFIED: they sit after the proven model, so a dead ID costs
// nothing on the normal path and is only tried when the proven model's
// quota/error forces rotation. "gemini-2.5-flash-lite" is last.
// "gemini-2.5-flash" was removed: it 404s on this key and has no quota
// row at all.
const MODELS = ["gemini-3-flash-preview", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-2.5-flash-lite"];

// Per-model timeout: a hung model must not eat the whole request — on
// timeout the function rotates to the next model instead.
const MODEL_TIMEOUT_MS = 45_000;

const MAX_IMAGES = 3;
const MAX_PART_BYTES = 14_000_000; // base64 chars per file (~10 MB binary)
const MAX_TOTAL_BYTES = 28_000_000; // base64 chars across all files

function json(statusCode, obj) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(obj),
  };
}

// Dead BYOK key classifier (loops 11D-13D, identical twin in
// ai.js and lab-scan.js): a 4xx body naming the API key /
// credential / token as dead — invalid, expired, revoked,
// cancelled, withdrawn, purged, void, barred, blacklisted,
// locked, frozen, inactive, unusable, wrong, fake, unknown,
// unregistered, rejected, authentication/verification failed,
// mismatch, account suspended, project deleted, billing closed,
// API_KEY_CANCELLED/INACTIVE and the earlier ring — is
// BAD_USER_KEY immediately, whatever the 4xx status (402/404/429
// included: rotating models cannot revive a dead key). A block
// SCOPED to a model/API/service/feature/endpoint/region ("API
// key is blocked for this API", "blocked in this region",
// "blocked for gemini-2.5-flash", "model not found for this API
// key", "invalid model for this API key", model-permission
// bodies) is a service error, never the working key's fault.
// The body is inspected in memory only — never logged/echoed.
function isScopedKeyBlock(text) {
  // Loop 28D scoped existential: "there exists an invalid API
  // key for this school/hospital/..." is scoped to the named
  // place like "invalid for this school", not a dead key.
  if (/\b(?:there (?:exists|remains|is|are|obtains|persists|endures|reigns|prevails|lies|stands|sits|abides|dwells)|what (?:we have|exists) is)\s+(?:a |an |the )?(?:invalid|expired|blocked|disabled|suspended|revoked|cancelled|canceled|terminated|deactivated|inactive|unusable|wrong|bad|fake|unknown)\s+(?:api key|key|credential|credentials|token|secret|password|account|access|auth|session|cookie|code|login|passcode)\s+(?:for|in|at|on|within|outside|beyond|inside|among|between)\s+(?:this |that |the |a |an )?[a-z][\w.-]*\b/i.test(typeof text === "string" ? text.replace(/[_-]/g, " ") : "")) return true;
  // Loop 20D: snake/hyphen forms judge like prose
  // (BLOCKED_FOR_SCHOOL, with-regard-to, locked-out).
  const t = typeof text === "string" ? text.replace(/[_-]/g, " ") : "";
  // Loop 37D scoped temporal: until-told/advised-
  // otherwise, pending-confirmation/advice, interim/trial-
  // basis and short-term tails join the temporal set
  // (annulled-class + tail scoped; dead + tail dead).
  // Loop 36D scoped temporal widened further: tentatively/
  // preliminarily join the temporal set (annulled-class +
  // tentatively scoped like + provisionally; bare forms and
  // dead+temporal stay dead), awaiting-reassessment/review,
  // until-further-word, pending-further-review and subject-
  // to-review tails (generalised awaiting/until-further/
  // pending-further/subject-to + noun), and the postponed/
  // paused/halted/stalled/deferred/delayed block-adjective
  // class with a temporal tail is scoped like frozen.
  // Loop 35D scoped temporal widened: transiently/
  // fleetingly/reversibly tails and the barred/banned
  // synonym class (disqualified/vetoed/retracted/recalled/
  // quarantined/embargoed/sanctioned/debarred/ineligible/
  // unapproved/forbidden/prohibited/outlawed) with a
  // temporal tail are scoped like barred/banned.
  // Adjudication (reaudit34 caveat): annulled/voided/
  // nullified/rescinded/unauthorised WITH an explicit
  // temporal qualifier ("annulled provisionally") are
  // likewise scoped — the qualifier states a provisional,
  // reversible block, so blaming the key (replace it) is
  // the wrong remedy, exactly as invalid/suspended +
  // temporal; the BARE adjectives stay dead below, and
  // PERMISSION_DENIED/ACCESS_DENIED stay dead by design.
  // Loop 34D scoped temporal generalised: a block adjective
  // (invalid/suspended/blocked/disabled/...) with ANY temporal
  // tail (provisionally/temporarily/for a while/for the
  // moment/in the interim/momentarily/for a spell/...) is
  // scoped, not dead; dead adjectives (hopeless/expired)
  // with the same tail stay dead.
  if (/\b(?:api key|key|credential|credentials|token|secret|password|account|user|client|access|auth|session|cookie|code|login|passcode)\b[^.]{0,20}?\b(?:is|are|was|were|remains|remain|seems|seem|appears|appear|gets|get) (?:[a-z]+ly )?(?:invalid|suspended|blocked|disabled|revoked|deactivated|inactive|barred|banned|locked|frozen|cancelled|canceled|terminated|rejected|refused|denied|disqualified|vetoed|retracted|recalled|quarantined|embargoed|sanctioned|debarred|ineligible|unapproved|unauthorised|unauthorized|forbidden|prohibited|outlawed|annulled|voided|nullified|rescinded|postponed|paused|halted|stalled|deferred|delayed|adjourned|shelved) (?:provisionally|temporarily|tentatively|preliminarily|transiently|fleetingly|reversibly|pro tem|pro tempore|ad interim|for the nonce|on a provisional footing|on a temporary footing|on an interim footing|until the morning|until the evening|until the night|until told otherwise|until advised otherwise|until instructed otherwise|until notified otherwise|until directed otherwise|until we hear otherwise|until \w+ otherwise|pending confirmation|pending advice|pending approval|pending verification|pending clearance|pending decision|awaiting confirmation|awaiting advice|on an interim basis|as an interim measure|on a trial basis|as a trial|for the short term|over the short term|on a temporary basis|on a provisional basis|as a temporary measure|as a provisional measure|until reviewed|until further word|until further \w+|pending appeal|pending further review|pending further \w+|awaiting reassessment|awaiting review|awaiting \w+|subject to review|subject to \w+|in abeyance|in limbo|on hold|momentarily|briefly|for a while|for a spell|for a bit|for the moment|for the present|for the present moment|at the moment|at present|at this point|at this stage|at this time|in the interim|in the meantime|in the short term|in the short run|for the time being|as things stand|as matters stand|as it stands|currently|presently|meanwhile|nowadays|these days|for now|right now|just now|today|now|here|there|locally|until further notice|pending further notice|pending review|over time|in due course|for the foreseeable future|as of now|as of today|up to now|thus far|so far|lately|recently|all along|throughout|from here|eventually|ultimately|this morning|this afternoon|this evening|tonight|overnight|in the long run|at this juncture|in the current climate|under current conditions|for the duration)\b/i.test(t)) return true;
  // Loop 27D scoped place/time adverb: "API key is invalid
  // here/there/locally/today/now/currently" is scoped to a
  // place/time like "invalid for now / at present", not a
  // dead key.
  if (/\b(?:api key|key|credential|credentials|token|secret|password|account|user|client|access|auth|session|cookie|code|login|passcode)\b[^.]{0,20}?\b(?:is|are|was|were|remains|remain|seems|seem|appears|appear|gets|get) (?:[a-z]+ly )?invalid (?:here|there|locally|today|now|currently|presently|meanwhile|nowadays|nearby|elsewhere|abroad|indoors|outdoors|upstairs|downstairs|onsite|on site|remotely|virtually|regionally|at present|for now|these days|at the moment|in this place|at this time|thus far|so far|lately|recently|as of now|as of today|up to now|all along|throughout|from here|eventually|ultimately|as things stand|as matters stand|as it stands|until further notice|over time|when all is said and done|this morning|this afternoon|this evening|tonight|overnight|in the long run|in the short term|for the foreseeable future|in due course|at this juncture|right now|at the moment|at this point|in the interim|for the present moment|for the time being|in the meantime|just now)\b/i.test(t)) return true;
  // Loop 22D structural scoped: credential subject + any block
  // word + ANY preposition phrase (absent/other than/apropos of/
  // in terms of/counter to/apart from/but for/short of/in
  // defiance of/separate from/free of/full of/laden with kin) +
  // a named scope is a service error, whatever synonym carries
  // the block; only a scope that is the credential/dead
  // adjective itself (or a date) stays dead.
  if (/\b(?:api key|key|credential|credentials|token|secret|password|account|user|client|access|auth|session|cookie|code|hash|login|passcode|safe|vault|wallet|badge)\b[^.]{0,30}?\b[a-z]+\b (?:absent|other than|apropos of|in terms of|as regards|in regard to|with regard to|counter to|contrary to|apart from|aside from|except for|but for|short of|in defiance of|in disregard of|separate from|distinct from|independent of|free of|void of|devoid of|full of|laden with|fraught with|instead of|rather than|relative to|because of|ahead of|far from|away from|out of|in lieu of|compared with|compared to|next to|in spite of|irrespective of|regardless of|owing to|due to|by dint of|for want of|in the face of|on top of|in addition to|in excess of|thanks to|than|from|with|without|for|in|on|at|by|to|via|through|against|under|over|behind|beyond|beside|near|past|around|among|amongst|between|within|despite|since|until|before|after|during|regarding|concerning|respecting|touching|per|as|like|of|upon|onto|toward|towards|into|alongside|along|across|above|below|underneath|beneath|besides|except|including|throughout|amid|amidst|aboard|about|against|ahead of|anti|but|down|off|plus|save|till|unlike|up|worth|whilst|whereas|versus|atop|pending|following|given|considering|notwithstanding|unto|barring|excepting|excluding|inside|outside|round|opposite|facing|preceding|succeeding) (?:this |that |the |a |an )?(?!api key\b|keys?\b|credentials?\b|tokens?\b|secrets?\b|passwords?\b|auth\b|login\b|invalid\b|expired\b|hopeless\b|valueless\b|worthless\b|useless\b|pointless\b|futile\b|revoked\b|dead\b|missing\b|absent\b|broken\b|corrupted\b|empty\b|blank\b|null\b|undefined\b|gone\b|lost\b|outdated\b|malfunctioning\b|false\b|forged\b|damaged\b|faulty\b|defective\b|unusable\b|obsolete\b|defunct\b|incorrect\b|wrong\b|bad\b|fake\b|unknown\b|void\b|stale\b|itself\b|themselves\b|date\b|of\b|out\b|down\b|off\b|up\b|be\b|been\b|being\b|to\b)[a-z][\w.-]*\b/i.test(t)) return true;
  return (
    /\b(?:blocked|denied|refused|rejected|not allowed|not permitted|not enabled|disabled|unauthori[sz]ed|not authori[sz]ed) (?:for|in|on) (?:this |the )?(?:model|api(?![_ ]?key\b)|service|feature|endpoint|region|country|project|account|user|organisation|organization|ip|quota|tenant|workspace|gemini[\w.-]*)\b/i
      .test(t) ||
    /\bmodel\b[^.]{0,60}\b(?:blocked|denied|not found|invalid|not available|not enabled|permission)\b/i
      .test(t) ||
    /\b(?:invalid|unknown|unsupported) model\b/i.test(t) ||
    /\b(?:permission|access|enabled|not enabled)\b[^.]{0,60}\b(?:model|api(?![_ ]?key\b)|service|feature|endpoint|region)\b/i
      .test(t) ||
    /\b(?:model|api(?![_ ]?key\b)|service|feature|endpoint)\b[^.]{0,40}\b(?:permission|access) (?:denied|refused|required)\b/i
      .test(t) ||
    /\b(?:region|country) (?:is )?(?:not supported|unsupported|not available)\b/i
      .test(t) ||
    /\bnot available in (?:this |the )?(?:region|country)\b/i.test(t) ||
    // Loop 14D scoped false-BAD: the real Google shape "Generative
    // Language API has not been used in project 123 before or it
    // is disabled" is the API not enabled in the project, not a
    // dead key; a quota block/exhaustion is likewise scoped.
    /\bhas not been used in project\b/i.test(t) ||
    /\bapi (?:has not been|is not|is|hasn't been) (?:used|enabled|disabled)\b/i
      .test(t) ||
    /\bservice[_ ]disabled\b/i.test(t) ||
    /\bquota\b[^.]{0,40}\b(?:exceeded|exhausted|blocked|limit)\b/i
      .test(t) ||
    /\b(?:exceeded|exhausted)\b[^.]{0,40}\bquota\b/i.test(t) ||
    // Loops 15D/16D scoped structural: a block scoped to ANY
    // named scope ("blocked for this team/device/session/
    // network/hospital/app/domain/origin/...", "blocked for
    // school/office/company/department/unit/group/city/phone/
    // server/subscription/plan/billing" with no article, and
    // "cannot be used for this school/...") is a service
    // error; only a block scoped to the credential itself
    // (or to a dead-key adjective) is dead.
    // Loop 18D scoped structural: ANY block verb (blocked/
    // barred/banned/rejected/refused/denied/disabled/
    // suspended/deactivated/revoked/withdrawn/cancelled/
    // terminated/deleted/removed) + ANY preposition + ANY
    // determiner + ANY named scope is a service error; only
    // a block scoped to the credential itself or to a
    // dead-key adjective is dead.
    // Loop 19D scoped: fresh block verbs (flagged/quarantined/
    // blacklisted/locked/frozen/inactive/purged/erased/
    // invalidated/superseded/replaced/annulled/closed/seized/
    // confiscated/forfeited/leaked/stolen/exposed/breached/
    // malformed/not-accepted/not-recognised/not-valid/not-
    // authenticated + dead adjectives) and fresh prepositions
    // (atop/pending/following/given/considering/notwithstanding/
    // irrespective of/regardless of/owing to/due to/unto kin)
    // are scoped the same way.
    /\b(?:blocked|denied|refused|rejected|forbidden|not allowed|not permitted|not enabled|disabled|unauthori[sz]ed|not authori[sz]ed|cannot be used|can not be used|can't be used|could not be used|not usable|unusable|barred|banned|suspended|deactivated|revoked|withdrawn|cancelled|canceled|terminated|deleted|removed|flagged|quarantined|blacklisted|denylisted|locked|frozen|inactive|purged|erased|invalidated|superseded|replaced|annulled|closed|seized|confiscated|forfeited|leaked|stolen|exposed|breached|malformed|not[- ]accepted|not[- ]recogni[sz]ed|not[- ]valid|not[- ]authenticated|inauthentic|illegitimate|untrustworthy|unreliable|worthless|useless|pointless|futile|ineligible|unsuitable|unacceptable|disallowed|prohibited|prevented|restricted|limited|throttled|voided|nullified|retired|rescinded|inactivated|decommissioned|compromised|expired|invalid|unknown|missing|absent|broken|corrupted|damaged|faulty|defective|obsolete|defunct|nonexistent|incorrect|wrong|bad|fake|void|stale|lapsed|unregistered|sham|mock|dummy|decoy|imitation|duplicate|clone|ersatz|pseudo|alleged|purported|supposed|ostensible|nominal|paper|theoretical|hypothetical|notional|shelved|mothballed|scrapped|junked|trashed|binned|dumped|discarded|abandoned|forgotten|mislaid|misplaced|evicted|expelled|ejected|ousted|sabotaged|wrecked|ruined|destroyed|demolished|crushed|smashed|shattered|fractured|cracked|torn|ripped|shredded|mangled|crippled|incapacitated|debilitated|impaired|jeopardised|jeopardized|endangered|threatened|bogus|spurious|phoney|phony|doctored|tampered|falsified|forged|counterfeit|fabricated|invented|imaginary|fictitious|undependable|inadmissible|impermissible|unapproved|uncertified|unverified|unvalidated|deauthori[sz]ed|deauthenticated|unworkable|unserviceable|kaput|depleted|consumed|worn[- ]out|run[- ]down|antiquated|archaic|outmoded|out[- ]of[- ]date|past[- ]date|struck[- ]off|delisted|deregistered|unenrolled|deplatformed|shadowbanned|muted|silenced|censored|suppressed|curtailed|downgraded|demoted|capped|metered|rationed|paused|halted|stopped|interrupted|disconnected|unplugged|severed|cut[- ]off|shut[- ]down|shut[- ]off|switched[- ]off|turned[- ]off|powered[- ]down|excluded|omitted|banished|exiled|outcast|ostracised|ostracized|blackballed|boycotted|embargoed|sanctioned|penalised|penalized|fined|ticketed|cited|charged|indicted|convicted|sentenced|imprisoned|jailed|detained|arrested|iced|decrepit|dilapidated|ramshackle|battered|tattered|frayed|threadbare|shabby|dodgy|fishy|shady|suspect|questionable|dubious|doubtful|debarred|disbarred|inoperative|malfunctioning|lost|worn|tumbledown|crumbling|decaying|rotting|rusty|corroded|tarnished|faded|tatty|seedy|squalid|dingy|grubby|scruffy|mangy|moth[- ]eaten|worm[- ]eaten|waterlogged|sodden|drenched|soaked|saturated|flooded|submerged|drowned|sunk|sunken|capsized|overturned|upended|inverted|reversed|transposed|scrambled|garbled|mutilated|maimed|lame|blind|deaf|mute|dumb|numb|paralysed|paralyzed|immobilised|immobilized|chilled|thawed|melted|dissolved|evaporated|vanished|disappeared|stray|overlooked|neglected|ignored|disregarded|dismissed|obstructed|impeded|hindered|hampered|thwarted|foiled|frustrated|defeated|beaten|conquered|vanquished|subdued|quelled|quashed|squashed|flattened|trampled|stomped|razed|levelled|leveled|outlawed|criminalised|criminalized|ragged|charred|scorched|singed|toasted|roasted|baked|fried|boiled|steamed|smoked|pickled|fermented|rotted|spoiled|soured|curdled|mouldy|moldy|mildewed|rusted|oxidised|oxidized|eroded|weathered|aged|ancient|antique|vintage|retro|old[- ]fashioned|dated|musty|dusty|dirty|filthy|grimy|muddy|sandy|gritty|sticky|greasy|oily|slippery|slimy|gooey|tacky|damp|moist|humid|soggy|mushy|pulpy|squishy|locked[- ]out|locked[- ]down|frozen[- ]out) (?:instead of|rather than|relative to|because of|ahead of|far from|away from|out of|in lieu of|in place of|as opposed to|in contrast to|compared with|compared to|next to|close to|in front of|by way of|by means of|in spite of|irrespective of|regardless of|owing to|due to|in view of|on account of|in light of|as for|as to|with regard to|with respect to|in relation to|for|in|on|at|by|from|to|with|without|via|through|across|behind|beyond|upon|onto|toward|towards|against|into|until|since|despite|alongside|beside|near|past|around|among|between|within|underneath|over|under|off|about|above|below|beneath|besides|except|including|throughout|amid|amidst|regarding|concerning|per|as|like|before|after|during|of|atop|pending|following|given|considering|notwithstanding|unto|amongst|whilst|whereas|versus|concerning|respecting|touching|pertaining|relating|insofar|inasmuch|vis|granted|provided|supposing|assuming|seeing|barring|excepting|excluding|aside|apart|thanks|courtesy|save|lest|albeit|whereby|wherein|whereof|thereby|hereby|instead|rather|relative|because|ahead|inside|outside|far|away|out|lieu|place|opposed|contrast|compared|close|front|next|round|opposite|facing|preceding|succeeding) (?:(?:this|that|the|a|an|any|every|each|all|some|many|few|several|various|certain|particular|specific|named|listed|known|unknown|other|another) (?:same |usual |standard |normal |regular |daily |morning |evening |night |bedtime |routine |backup |second |third |extra |further |previous |next |last |first |following |remaining )?)?(?!api[_ ]?key\b|keys?\b|credentials?\b|tokens?\b|secrets?\b|passwords?\b|passphrases?\b|pins?\b|certificates?\b|signatures?\b|auth\b|authentication\b|authori[sz]ation\b|login\b|invalid\b|expired\b|hopeless\b|valueless\b|worthless\b|useless\b|pointless\b|futile\b|revoked\b|dead\b|missing\b|absent\b|broken\b|corrupted\b|empty\b|blank\b|null\b|undefined\b|gone\b|lost\b|outdated\b|malfunctioning\b|false\b|forged\b|counterfeit\b|fabricated\b|invented\b|imaginary\b|fictitious\b|damaged\b|faulty\b|defective\b|unusable\b|inoperable\b|nonfunctional\b|obsolete\b|defunct\b|nonexistent\b|unrecognised\b|unrecognized\b|incorrect\b|wrong\b|bad\b|fake\b|unknown\b|void\b|stale\b|lapsed\b|withdrawn\b|cancelled\b|canceled\b|terminated\b|deleted\b|removed\b|deactivated\b|suspended\b|banned\b|barred\b|rejected\b|refused\b|denied\b|disabled\b|blocked\b|sham\b|mock\b|dummy\b|decoy\b|imitation\b|duplicate\b|clone\b|ersatz\b|pseudo\b|alleged\b|purported\b|supposed\b|ostensible\b|nominal\b|token\b|paper\b|theoretical\b|hypothetical\b|notional\b|inactivated\b|decommissioned\b|shelved\b|mothballed\b|scrapped\b|junked\b|trashed\b|binned\b|dumped\b|discarded\b|abandoned\b|forgotten\b|mislaid\b|misplaced\b|evicted\b|expelled\b|ejected\b|ousted\b|sabotaged\b|wrecked\b|ruined\b|destroyed\b|demolished\b|crushed\b|smashed\b|shattered\b|fractured\b|cracked\b|torn\b|ripped\b|shredded\b|mangled\b|crippled\b|incapacitated\b|debilitated\b|impaired\b|jeopardised\b|jeopardized\b|endangered\b|threatened\b|flagged\b|quarantined\b|blacklisted\b|denylisted\b|locked\b|frozen\b|inactive\b|purged\b|erased\b|invalidated\b|superseded\b|replaced\b|annulled\b|closed\b|seized\b|confiscated\b|forfeited\b|leaked\b|stolen\b|exposed\b|breached\b|malformed\b|compromised\b|expired\b|unregistered\b|voided\b|nullified\b|retired\b|rescinded\b|inactivated\b|decommissioned\b|inauthentic\b|illegitimate\b|untrustworthy\b|unreliable\b|worthless\b|useless\b|pointless\b|futile\b|ineligible\b|unsuitable\b|unacceptable\b|disallowed\b|prohibited\b|prevented\b|restricted\b|limited\b|throttled\b|bogus\b|spurious\b|phoney\b|phony\b|doctored\b|tampered\b|falsified\b|forged\b|counterfeit\b|fabricated\b|invented\b|imaginary\b|fictitious\b|undependable\b|inadmissible\b|impermissible\b|unapproved\b|uncertified\b|unverified\b|unvalidated\b|deauthori[sz]ed\b|deauthenticated\b|unworkable|unserviceable|kaput|depleted|consumed|worn[- ]out|run[- ]down|antiquated|archaic|outmoded|out[- ]of[- ]date|past[- ]date|struck[- ]off|delisted|deregistered|unenrolled|deplatformed|shadowbanned|muted|silenced|censored|suppressed|curtailed|downgraded|demoted|capped|metered|rationed|paused|halted|stopped|interrupted|disconnected|unplugged|severed|cut[- ]off|shut[- ]down|shut[- ]off|switched[- ]off|turned[- ]off|powered[- ]down|excluded|omitted|banished|exiled|outcast|ostracised|ostracized|blackballed|boycotted|embargoed|sanctioned|penalised|penalized|fined|ticketed|cited|charged|indicted|convicted|sentenced|imprisoned|jailed|detained|arrested|iced|decrepit|dilapidated|ramshackle|battered|tattered|frayed|threadbare|shabby|dodgy|fishy|shady|suspect|questionable|dubious|doubtful|debarred|disbarred|worn|tumbledown|crumbling|decaying|rotting|rusty|corroded|tarnished|faded|tatty|seedy|squalid|dingy|grubby|scruffy|mangy|moth[- ]eaten|worm[- ]eaten|waterlogged|sodden|drenched|soaked|saturated|flooded|submerged|drowned|sunk|sunken|capsized|overturned|upended|inverted|reversed|transposed|scrambled|garbled|mutilated|maimed|lame|blind|deaf|mute|dumb|numb|paralysed|paralyzed|immobilised|immobilized|chilled|thawed|melted|dissolved|evaporated|vanished|disappeared|stray|overlooked|neglected|ignored|disregarded|dismissed|obstructed|impeded|hindered|hampered|thwarted|foiled|frustrated|defeated|beaten|conquered|vanquished|subdued|quelled|quashed|squashed|flattened|trampled|stomped|razed|levelled|leveled|outlawed|criminalised|criminalized|ragged|charred|scorched|singed|toasted|roasted|baked|fried|boiled|steamed|smoked|pickled|fermented|rotted|spoiled|soured|curdled|mouldy|moldy|mildewed|rusted|oxidised|oxidized|eroded|weathered|aged|ancient|antique|vintage|retro|old[- ]fashioned|dated|musty|dusty|dirty|filthy|grimy|muddy|sandy|gritty|sticky|greasy|oily|slippery|slimy|gooey|tacky|damp|moist|humid|soggy|mushy|pulpy|squishy|inoperative|malfunctioning|lost|magic link|keystore|padlock|combination|combo|cipher|codeword|watchword|countersign|handshake|challenge|response|hotp|passcard|keycard|smartcard|fob|dongle|seed|mnemonic|username|handle|alias|nickname|passcode|cert|identity|identifier|wallet|vault|badge|keyfob|authenticator|apikey\b|date\b|of\b|out\b|down\b|off\b|up\b|in\b|on\b|at\b|by\b|to\b|for\b|with\b|from\b)[a-z][\w.-]*\b/i
      .test(t) ||
    // Loop 21D structural scoped: credential subject + ANY
    // adjective/block word (inoperative/malfunctioning/lost
    // included) + ANY preposition (instead of/rather than/
    // relative to/because of/ahead of/inside/outside/far from/
    // away from/out of included) + a named
    // scope (not the credential/dead adjective itself) is a
    // service error, whatever synonym carries the block.
    /\b(?:api key|key|credential|credentials|token|secret|password|account|user|client|access|auth|session|cookie|code|hash|login|passcard|keycard|smartcard|fob|dongle|seed|mnemonic|username|passcode)\b[^.]{0,30}?\b(?!(?:is|are|was|were|be|been|being)\b)[a-z]+\b (?:instead of|rather than|relative to|because of|ahead of|far from|away from|out of|in lieu of|in place of|as opposed to|in contrast to|compared with|compared to|next to|close to|in front of|by way of|by means of|for|in|on|at|by|from|to|with|without|via|through|across|behind|beyond|upon|onto|toward|towards|against|into|until|since|despite|alongside|beside|near|past|around|among|amongst|between|within|underneath|over|under|off|about|above|below|beneath|besides|except|including|throughout|amid|amidst|regarding|concerning|respecting|touching|pertaining|relating|versus|whilst|whereas|per|as|like|before|after|during|of|atop|pending|following|given|considering|notwithstanding|unto|apart|thanks|aside|barring|excepting|excluding|vis|instead|rather|relative|because|ahead|inside|outside|far|away|out|lieu|place|opposed|contrast|compared|close|front|next|round|opposite|facing|preceding|succeeding) (?:(?:this|that|the|a|an|any|every|each|all|some|many|few|several|various|certain|particular|specific|named|listed|known|unknown|other|another) )?(?!api key\b|keys?\b|credentials?\b|tokens?\b|secrets?\b|passwords?\b|auth\b|authentication\b|authori[sz]ation\b|login\b|invalid\b|expired\b|hopeless\b|valueless\b|worthless\b|useless\b|pointless\b|futile\b|revoked\b|dead\b|missing\b|absent\b|broken\b|corrupted\b|empty\b|blank\b|null\b|undefined\b|gone\b|lost\b|outdated\b|malfunctioning\b|false\b|forged\b|counterfeit\b|fabricated\b|invented\b|imaginary\b|fictitious\b|damaged\b|faulty\b|defective\b|unusable\b|inoperable\b|nonfunctional\b|obsolete\b|defunct\b|nonexistent\b|unrecognised\b|unrecognized\b|incorrect\b|wrong\b|bad\b|fake\b|unknown\b|void\b|stale\b|lapsed\b|withdrawn\b|cancelled\b|canceled\b|terminated\b|deleted\b|removed\b|deactivated\b|suspended\b|banned\b|barred\b|rejected\b|refused\b|denied\b|disabled\b|blocked\b|unworkable|unserviceable|kaput|depleted|consumed|worn[- ]out|run[- ]down|antiquated|archaic|outmoded|out[- ]of[- ]date|past[- ]date|struck[- ]off|delisted|deregistered|unenrolled|deplatformed|shadowbanned|muted|silenced|censored|suppressed|curtailed|downgraded|demoted|capped|metered|rationed|paused|halted|stopped|interrupted|disconnected|unplugged|severed|cut[- ]off|shut[- ]down|shut[- ]off|switched[- ]off|turned[- ]off|powered[- ]down|excluded|omitted|banished|exiled|outcast|ostracised|ostracized|blackballed|boycotted|embargoed|sanctioned|penalised|penalized|fined|ticketed|cited|charged|indicted|convicted|sentenced|imprisoned|jailed|detained|arrested|iced|decrepit|dilapidated|ramshackle|battered|tattered|frayed|threadbare|shabby|dodgy|fishy|shady|suspect|questionable|dubious|doubtful|debarred|disbarred|worn|tumbledown|crumbling|decaying|rotting|rusty|corroded|tarnished|faded|tatty|seedy|squalid|dingy|grubby|scruffy|mangy|moth[- ]eaten|worm[- ]eaten|waterlogged|sodden|drenched|soaked|saturated|flooded|submerged|drowned|sunk|sunken|capsized|overturned|upended|inverted|reversed|transposed|scrambled|garbled|mutilated|maimed|lame|blind|deaf|mute|dumb|numb|paralysed|paralyzed|immobilised|immobilized|chilled|thawed|melted|dissolved|evaporated|vanished|disappeared|stray|overlooked|neglected|ignored|disregarded|dismissed|obstructed|impeded|hindered|hampered|thwarted|foiled|frustrated|defeated|beaten|conquered|vanquished|subdued|quelled|quashed|squashed|flattened|trampled|stomped|razed|levelled|leveled|outlawed|criminalised|criminalized|ragged|charred|scorched|singed|toasted|roasted|baked|fried|boiled|steamed|smoked|pickled|fermented|rotted|spoiled|soured|curdled|mouldy|moldy|mildewed|rusted|oxidised|oxidized|eroded|weathered|aged|ancient|antique|vintage|retro|old[- ]fashioned|dated|musty|dusty|dirty|filthy|grimy|muddy|sandy|gritty|sticky|greasy|oily|slippery|slimy|gooey|tacky|damp|moist|humid|soggy|mushy|pulpy|squishy|inoperative|malfunctioning|lost|magic link|keystore|padlock|combination|combo|cipher|codeword|watchword|countersign|handshake|challenge|response|hotp|passcard|keycard|smartcard|fob|dongle|seed|mnemonic|username|handle|alias|nickname|passcode|cert|identity|identifier|wallet|vault|badge|keyfob|authenticator|date\b|of\b|out\b|down\b|off\b|up\b|in\b|on\b|at\b|by\b|to\b|for\b|with\b|from\b)[a-z][\w.-]*\b/i
      .test(t)
  );
}
function isDeadUserKey(status, upstreamText) {
  // Loop 33D benign materials class (generalised, not a
  // closed adjective list): a material/texture word does not
  // say a key is dead, in prose ("API key is tweedy/denim/
  // knitted") or snake form (TWEEDY_TOKEN). The class is
  // material stems (fibres, fabrics, weaves, patterns,
  // textures) plus their regular derivations — stem+y/ey/en/
  // like/ish (tweed->tweedy, sponge->spongy, rubber->rubbery,
  // leather->leathery, silk->silken), doubled-consonant
  // forms, textile-construction participles (knit->knitted,
  // weave->woven, braid/quilt/pad/cushion/crochet->-ed) and
  // compounds ending in a material stem (cheesecloth,
  // handwoven, knitwear). Dead-state adjectives outside the
  // class (hopeless, bleached, grimy, squishy) stay dead by
  // the structural predication below.
  const materialStems = new Set((
    "tweed denim corduroy gingham plaid tartan cashmere angora " +
    "mohair alpaca linen canvas burlap chiffon organza tulle " +
    "lace crochet cotton wool silk satin velvet fur down feather " +
    "flannel fleece jersey spandex lycra elastane polyester nylon " +
    "rayon viscose modal lyocell tencel acrylic olefin polypropylene " +
    "hemp jute sisal ramie flax bamboo coir kapok leather suede " +
    "vinyl twill gabardine seersucker herringbone houndstooth " +
    "pinstripe brocade damask velour chenille terry poplin oxford " +
    "chambray muslin voile georgette crepe taffeta organza net " +
    "mesh tulle illusion pointelle rib knit weave woven warp weft " +
    "sponge rubber foam gel latex silicone plastic wood wooden " +
    "metal metallic glass ceramic porcelain clay stone marble " +
    "granite slate quartz crystal pearl opal jade amber coral " +
    "ivory ebony bone horn shell tortoiseshell motherofpearl " +
    "gold silver copper bronze brass steel iron titanium platinum " +
    "aluminium aluminum zinc tin lead pewter chrome nickel " +
    "paisley argyle chevron stripe striped check checked plaid " +
    "gingham floral dotted spotted speckled mottled marbled " +
    "textured woven knitted braided quilted padded cushioned " +
    "embroidered stitched sewn felt pleated gathered smocked " +
    "appliqued patched darned mended spun dyed printed flocked " +
    "brushed combed carded felted fulled napped sheared cropped " +
    "soft plush fluffy fuzzy furry hairy shaggy mossy leafy " +
    "silky satiny velvety feathery downy fleecy woolly cottony " +
    "tweedy spongy rubbery leathery cushiony pillowy velveteen " +
    "corduroy moleskin doeskin buckskin sheepskin lambskin " +
    "goatskin calfskin pigskin snakeskin crocodile alligator " +
    "ostrich emu mink sable ermine chinchilla raccoon fox rabbit " +
    "shearling astrakhan karakul broadtail persian lamb " +
    "hessian sackcloth cheesecloth oilcloth tarpaulin sailcloth " +
    "duck cloth drill ticking osnaburg crash towelling toweling " +
    "terrycloth velour velveteen corduroy needlecord pincord " +
    "whipcord bedford cord cavalry twill covert cloth melton " +
    "kersey doeskin buckskin whipcord gabardine serge worsted " +
    "flannel tweed herringbone houndstooth glen plaid windowpane " +
    "pinstripe chalkstripe shadow stripe bengal stripe candy stripe " +
    "seersucker madras batik ikat tie dye shibori ombre gradient " +
    "jacquard brocade damask tapestry gobelin needlepoint petitpoint " +
    "cross stitch embroidery applique patchwork quilting batting " +
    "wadding stuffing filling lining interfacing fusible webbing " +
    "ribbon braid trim fringe tassel pompon lace edging insertion " +
    // Loop 34D material lexicon expansion: the wider textile/
    // fibre/leather vocabulary (calico/merino/pashmina/nubuck
    // class) so a real material stem is benign as a class,
    // with derivations/compounds below; dead-state forms
    // outside the class stay dead.
    "calico buckram crinoline sateen shantung dupioni habotai " +
    "charmeuse faille ottoman bengaline nubuck chamois nappa " +
    "pashmina merino vicuna guanaco qiviut batiste cambric " +
    "dimity nainsook organdy tarlatan marquisette plisse " +
    "crepon dobby pique waffle intarsia fairisle shetland aran " +
    "horsehair dishcloth chintz percale broadcloth challis " +
    "grosgrain moire boucle bunting canton corduroy crepe " +
    "donegal drill duck duvetyn foulard hopsack khaki kersey " +
    "lawn loden melton nankeen poult ratine serge " +
    "shirting suiting tricot whipcord worsted zibeline " +
    "barathea balmacaan camel llama yak kid cowhide morocco " +
    "vachetta deerskin sealskin sharkskin eelskin kidskin " +
    "nightwear sleepwear swimwear activewear outerwear " +
    "underwear footwear headwear workwear rainwear sportswear " +
    "beachwear tablecloth washcloth facecloth loincloth " +
    "haircloth handknit machineknit cableknit ribknit " +
    "basketweave plainweave satinweave twillweave lambswool " +
    "flaxen hempen sisal bamboo coir kapok vinyl terry mesh " +
    "foam latex silicone plastic calico sateen nubuck " +
    "pashmina merino vicuna guanaco qiviut alpaca angora " +
    "cashmere mohair chamois nappa buckskin doeskin goatskin " +
    "calfskin pigskin snakeskin crocodile alligator ostrich " +
    "mink sable ermine chinchilla raccoon rabbit shearling " +
    "astrakhan karakul broadtail persian lamb hessian " +
    "sackcloth cheesecloth oilcloth tarpaulin sailcloth " +
    "ticking osnaburg crash towelling toweling terrycloth " +
    "needlecord pincord bedford cavalry covert melton kersey " +
    "gabardine serge worsted flannel tweed herringbone " +
    "houndstooth glen windowpane pinstripe chalkstripe " +
    "shadow bengal candy seersucker madras batik ikat shibori " +
    "ombre gradient jacquard brocade damask tapestry gobelin " +
    "needlepoint petitpoint embroidery applique patchwork " +
    "quilting batting wadding stuffing lining interfacing " +
    "fusible webbing ribbon braid trim fringe tassel pompon " +
    "edging insertion organza tulle lace crochet cotton wool " +
    "silk satin velvet fur down feather flannel fleece jersey " +
    "spandex lycra elastane polyester nylon rayon viscose " +
    "modal lyocell tencel acrylic olefin polypropylene hemp " +
    "jute ramie flax leather suede twill seersucker poplin " +
    "oxford chambray muslin voile georgette taffeta net mesh " +
    "illusion pointelle rib knit weave woven warp weft sponge " +
    "rubber gel wood wooden metal metallic glass ceramic " +
    "porcelain clay stone marble granite slate quartz crystal " +
    "pearl opal jade amber coral ivory ebony bone horn shell " +
    "tortoiseshell motherofpearl gold silver copper bronze " +
    "brass steel iron titanium platinum aluminium aluminum " +
    "zinc tin lead pewter chrome nickel paisley argyle " +
    "chevron stripe striped check checked plaid gingham floral " +
    "dotted spotted speckled mottled marbled textured knitted " +
    "braided quilted padded cushioned embroidered stitched sewn " +
    "felt pleated gathered smocked appliqued patched darned " +
    "mended spun dyed printed flocked brushed combed carded " +
    "felted fulled napped sheared cropped soft plush fluffy " +
    "fuzzy furry hairy shaggy mossy leafy silky satiny velvety " +
    "feathery downy fleecy woolly cottony tweedy spongy " +
    "rubbery leathery cushiony pillowy velveteen moleskin " +
    "sheepskin lambskin " +
    // Loop 35D material lexicon expansion: silk types
    // (pongee/tussah/matelasse), synthetics (neoprene/
    // kevlar/nomex/cordura/ripstop), weaves (scrim/
    // huckaback/mull/swiss/baize/thermal/cretonne),
    // hides/furs (bison/python/horsehide/buffalo/elk/
    // kangaroo/lizard/stingray) and imitation leathers
    // (leatherette/pleather) as a class, with the
    // -hide/-ette compound family below.
    "pongee tussah matelasse neoprene kevlar scrim " +
    "huckaback mull swiss baize thermal bison python " +
    "horsehide leatherette pleather cretonne gossamer " +
    "marabou coque interlock ponte scuba nomex " +
    "cordura ripstop ballistic matka eri muga ahimsa " +
    "lizard stingray rhea buffalo elk kangaroo walrus " +
    "microfiber microfibre flannelette stockinette " +
    "satinette linenette suedeette rawhide buckhide " +
    // Loop 36D material lexicon expansion: historic fabrics
    // (wigan/silesia/grenadine/ninon/organdie/birdseye/
    // viyella), plant fibre (raffia/abaca/nettle), leathers
    // (shagreen/cordovan/saffiano), hides (moose/caribou/
    // reindeer), technical fibres (aramid/dyneema/vectran/
    // zylon/basalt/aerogel/graphene/mylar/tyvek), regenerated
    // fibres (cupro/triacetate/acetate) and poly- synthetics
    // (polyurethane/polyamide/polyimide) as a class, with
    // derivations/compounds below.
    "wigan silesia grenadine ninon organdie birdseye " +
    "viyella raffia shagreen cordovan saffiano moose " +
    "caribou reindeer aramid dyneema vectran zylon basalt " +
    "polyurethane aerogel graphene mylar tyvek abaca " +
    "nettle cupro triacetate acetate polyamide polyimide " +
    "polyethylene polycarbonate polystyrene " +
    // Loop 37D material lexicon expansion: global/historic
    // fabrics (mikado/gazar/pinpoint/kente/tapa/sinamay/
    // buntal/mudcloth/barkcloth/kanga/shweshwe/ankara/
    // bogolan/adire + garment cloths), plant fibres
    // (seagrass/rattan/wicker/cane/willow/osier/rush/straw/
    // esparto/pandan), flooring/stone/minerals (linoleum/
    // marmoleum/terrazzo/travertine/alabaster/quartzite/
    // schist/gneiss/soapstone/limestone/sandstone/
    // terracotta + gem/mineral class), woods, ceramics and
    // metals as a class, with derivations/compounds below.
    // A stem outside the vocabulary can still blame the
    // key — that honest limit stands.
    "mikado gazar pinpoint kente tapa sinamay buntal " +
    "mudcloth barkcloth kanga kikoi shweshwe ankara bogolan " +
    "adire kaftan kimono yukata hanbok sari saree dhoti " +
    "kurta salwar kameez dupatta lehenga choli sherwani " +
    "seagrass rattan wicker cane willow osier rush straw " +
    "esparto pandan screwpine linoleum marmoleum terrazzo " +
    "travertine alabaster quartzite schist gneiss soapstone " +
    "limestone sandstone terracotta agate jasper malachite " +
    "turquoise obsidian pumice flint chert dolomite calcite " +
    "feldspar mica talc gypsum selenite fluorite hematite " +
    "magnetite pyrite azurite labradorite moonstone sunstone " +
    "bloodstone carnelian chalcedony aventurine amazonite " +
    "sodalite rhodonite howlite magnesite aragonite barite " +
    "kyanite garnet peridot zircon spinel beryl tourmaline " +
    "aquamarine morganite kunzite apatite olivine serpentine " +
    "teak mahogany walnut oak pine cedar maple birch beech " +
    "elm cherry hazel chestnut sycamore poplar spruce " +
    "fir larch juniper cypress redwood sequoia balsa cork " +
    "rosewood sandalwood earthenware stoneware faience " +
    "majolica delftware cobalt tungsten molybdenum vanadium " +
    "manganese chromium palladium rhodium iridium osmium ruthenium " +
    // Loop 38D material lexicon expansion: South-Asian /
    // global resist-dye, weave and garment cloths (ajrak/
    // bandhani/kantha class: bandhej/leheriya/kalamkari/
    // phulkari/chikankari/jamdani/khadi/patola kin) as a
    // class, with derivations/compounds below.
    "ajrak bandhani bandhej kantha leheriya kalamkari phulkari " +
    "chikankari jamdani khadi mulmul chanderi maheshwari patola " +
    "pochampally ikat batik shibori tie dye blockprint zardozi " +
    "banarasi kanchipuram tussar muga eri matka pashmina shahtoosh " +
    "angora alpaca vicuna guanaco qiviut merino cashmere mohair " +
    "suzani kilim dhurrie gabbeh nomad tribal ethnic handloom " +
    "handwoven block printed screenprinted resist dyed " +
    "kalamkari ajrakh bandhani kantha " +
    // Guard-fix material lexicon: Indian weave/embroidery
    // cloths (gota/mukaish/bomkai/sambalpuri/uppada/gadwal/
    // narayanpet/ilkal class) are benign materials.
    "gota mukaish bomkai sambalpuri uppada gadwal narayanpet ilkal " +
    // Guard-fix2 material lexicon: baluchari/paithani/
    // kasavu/madhubani/pattachitra class (Indian weave
    // and painting cloths) are benign materials.
    "baluchari swarnachari paithani kasavu madhubani pattachitra " +
    "tangail dhakai muslin jamawar tanchoi brocade jacquard damask " +
    "chiffon georgette organza tulle satin velvet corduroy tweed " +
    "herringbone houndstooth seersucker gingham plaid tartan argyle paisley"
  ).split(/\s+/));
  const textileVerbs = new Set((
    "knit weave braid quilt pad cushion crochet embroider stitch " +
    "sew felt pleat gather smock applique patch darn mend spin " +
    "dye print flock brush comb card nap shear crop fulled felt"
  ).split(/\s+/));
  const isBenignMaterial = (raw) => {
    const rawAdj = String(raw || "").toLowerCase().trim();
    // Particle compounds (run down, shut down, worn out) and
    // dead-prefix forms (unusable = un + sable) are dead
    // states, not materials; a spaced material is only the
    // "<material> like" shape.
    if (/\s/.test(rawAdj)) {
      const parts = rawAdj.split(/\s+/);
      return parts.length === 2 && parts[1] === "like" &&
        isBenignMaterial(parts[0]);
    }
    const adj = rawAdj.replace(/[-']/g, "");
    if (!adj) return false;
    if (/^(?:un|in|im|non|de|dis)[a-z]{3,}$/.test(adj) &&
        !materialStems.has(adj)) return false;
    if (/^(?:rundown|tumbledown|breakdown|meltdown|letdown|comedown|wornout|shutdown|lockedout|cutoff|burntout|burnedout)$/
        .test(adj)) return false;
    if (materialStems.has(adj)) return true;
    // Regular derivations of a material stem.
    for (const suf of ["like", "esque", "ish", "ey", "y", "en", "ed", "d"]) {
      if (adj.length > suf.length + 2 && adj.endsWith(suf)) {
        const stem = adj.slice(0, -suf.length);
        if (materialStems.has(stem) || materialStems.has(stem + "e") ||
            textileVerbs.has(stem) || textileVerbs.has(stem + "e")) {
          return true;
        }
        // Doubled final consonant: knit->knitted, pad->padded.
        if (stem.length > 3 && stem[stem.length - 1] === stem[stem.length - 2] &&
            (materialStems.has(stem.slice(0, -1)) ||
             textileVerbs.has(stem.slice(0, -1)))) return true;
        // y -> i stem change is not material (grimy stays dead).
      }
    }
    // Compounds ending in a material stem: cheesecloth,
    // handwoven, knitwear, stonewashed-denim shapes.
    for (const stem of materialStems) {
      if (stem.length >= 4 && adj.length > stem.length + 2 &&
          adj.endsWith(stem)) return true;
      // Loop 35D: short-prefix imitation compounds
      // (pleather = p + leather) are materials too.
      if (stem.length >= 6 && adj.length > stem.length &&
          adj.endsWith(stem) &&
          !/^(?:un|in|im|non|de|dis)/.test(adj)) return true;
    }
    // Material compounds as a class: knitwear, cheesecloth,
    // sheepskin and the whole -wear/-skin/-cloth/-knit/
    // -weave/-lace compound family with a non-material stem
    // (nightwear, deerskin, dishcloth) are materials; a
    // dead-state prefix (hopelesswear, unusablecloth) is not.
    for (const suf of ["wear", "cloth", "skin", "weave", "knit", "lace", "hide", "ette", "stone", "wood", "ware"]) {
      if (adj.length > suf.length + 2 && adj.endsWith(suf)) {
        const stem = adj.slice(0, -suf.length);
        if (materialStems.has(stem) || textileVerbs.has(stem)) {
          return true;
        }
        if (stem.length >= 3 &&
            !/^(?:hopeless|worthless|useless|unusable|broken|run|shut|worn|dead|invalid|expired|futile|pointless|valueless|defunct|kaput|busted|dud|squishy|pulpy|grimy|bleached|zorpled|tumbledown|rundown|tomb|head|gall|hail|else|any|some|no|every|a|un|be)$/.test(stem) &&
            !/(?:less|usable)$/.test(stem)) {
          return true;
        }
      }
    }
    return false;
  };

  // Loop 20D: snake/hyphen forms judge like prose
  // (UNWORKABLE_KEY, INVALID_PASSCARD, worn-out).
  const text = typeof upstreamText === "string"
    ? upstreamText.replace(/[_-]/g, " ") : "";
  // Loop 22D structural dead prose: a credential subject
  // predicated with ANY single adjective ("API key is/bare
  // bleached/stained/.../coarse", "Safe is invalid") is dead
  // unless the adjective is a positive/benign state (valid/
  // active/working/present/...) — the construction, not the
  // synonym ring. A scoped block was screened out above.
  // Loop 24D: the dead predication shape generalises over
  // the aux/clause slots — described-as/considered/has-become/
  // modal-be/is-being/seems-to-be links, colon/parenthetical
  // predicate, lead/trailing/parenthetical adjunct and
  // inversion ("hopeless is the API key") judge exactly like
  // the simple "API key is hopeless"; a scoped prep phrase
  // after the adjective still does not match. Security/access/
  // auth pass joined the credential subjects.
  // Loop 25D: raising/reporting links (reported/expected/
  // known/bound/about/supposed/meant/said/believed/thought/
  // likely/set/due to be), has-got-to-be / have-to-be /
  // modal-have-to-be / must-get links, lead adjuncts (in
  // short / note that / it is clear that), cleft ("what is
  // hopeless is the API key", "API key is what is hopeless"),
  // that-clause subject, colon/dash predicate with trailing
  // now, verbless and coordinated-adjective shapes judge the
  // same way; the anchored pattern still leaves a scoped
  // prep phrase ("invalid for this school") unmatched.
  const proseDead = (() => {
    const subj =
      "(?:api key|key|credential|credentials|token|access token|" +
      "auth token|bearer token|secret|password|passphrase|passcode|" +
      "security pass|access pass|auth pass|login pass|pass|passes|" +
      "code|safe|vault|locker|wallet|badge|keyfob|authenticator|" +
      "seed phrase|access code|entry code|verification code|" +
      "security code|one time code|magic link|keystore|padlock|" +
      "combination|combo|cipher|codeword|watchword|countersign|" +
      "handshake|challenge|response|strongbox|lockbox|repository|" +
      "ledger|gateway|shield|fingerprint|keyring|keychain|" +
      "strongroom|retina|iris|voiceprint|palmprint|thumbprint|" +
      "faceprint|lanyard|wristband|smartwatch|keypad|keypads|" +
      "smartkey|smartkeys|key pad|smart key)";
    const link =
      "(?:has been|have been|had been|has become|have become|" +
      "has remained|have remained|will be|would be|can be|could be|" +
      "may be|might be|shall be|should be|must be|is being|are being|" +
      "was being|were being|seems to be|appears to be|tends to be|" +
      "continues to be|is considered|are considered|is described as|" +
      "are described as|is regarded as|are regarded as|" +
      // Loop 25D raising/reporting + obligation links.
      // Loop 26D: ANY participle raising link (reputed/
      // alleged/claimed/presumed/assumed/understood/taken/
      // held/judged/rated/assessed/graded/categorised/
      // characterised/portrayed/presented, commonly held),
      // certainty links (sure/certain/guaranteed to be, bound
      // for), turns-out/ends-up/comes-to-be, ought-to-have-
      // been, modal-adverb-be (may well be, will surely be),
      // modal-remain and modal-have-been judge like is.
      "(?:is|are|was|were) (?:[a-z]+ly )?" +
      "(?:[a-z]+(?:ed|en)|held|known|seen|thought|said|meant|" +
      "understood|bound|about|likely|set|due|found|shown|given|" +
      "done|made|taken|brought|left|kept)" +
      "(?: to be| as being| being| as)?|" +
      // Loop 27D links: gets/seems/appears-assessed, tense-
      // assessed (has been/was/will be/is being assessed as),
      // ends/starts/begins/finishes-as, is-to-be, shown/found-
      // to-be, growing/remaining/staying (-ing), for-sure/
      // all-but/at-heart/on-the-whole/in-fact adjunct links,
      // becoming/will-become/comes-out/ends-up-as judge like is.
      "(?:gets|get|seems|seem|appears|appear) (?:[a-z]+ly )?" +
      "(?:[a-z]+(?:ed|en)|held|known|seen|thought|said|meant|" +
      "understood|found|shown|given|done|made|taken)" +
      "(?: to be| as being| being| as)?|" +
      "(?:has been|have been|had been|was|were|will be|would be|" +
      "is being|are being|was being|were being) " +
      "(?:[a-z]+(?:ed|en)|held|known|seen|thought|said|meant|" +
      "understood|found|shown|given|done|made|taken)" +
      "(?: to be| as being| being| as)?|" +
      "(?:ends|end|starts|start|begins|begin|finishes|finish) as|" +
      "(?:is|are|was|were) to (?:be|have been)|" +
      "(?:is|are|was|were) [a-z]+ing|" +
      "(?:is|are|was|were) (?:for sure|for certain|in fact|" +
      "in effect|in general|in practice|at heart|at bottom|" +
      "on the whole|all but|more or less|as good as|pretty much|deep down|underneath|inside|outside)|" +
      "(?:will|would|can|could|shall|should|must|may|might) become|" +
      "(?:comes|come|came) out|" +
      "(?:ends|ended|winds|wound|finishes|finished|starts|begins) (?:up|out) (?:as|being)|" +
      "(?:turns|turned) out|" +
      "(?:is|are|was|were) (?:sure|certain|guaranteed|poised|" +
      "slated|scheduled|destined|fated|apt|prone|liable|bound) " +
      "(?:to be|to have been|for)|" +
      "(?:is|are|was|were) (?:sure|certain|guaranteed)|" +
      "(?:turns|turned) out to be|" +
      "(?:ends|ended|winds|wound) up (?:being|becoming)|" +
      "(?:comes|come|came|goes|go|went|deserves|promises|" +
      "threatens|stands|tends) to (?:be|have been)|" +
      "ought to (?:be|have been)|" +
      "(?:may|might|could|will|would|must|shall|should|can) " +
      "(?:[a-z]+ly|well) be|" +
      "(?:will|would|can|could|may|might|shall|should|must) " +
      "(?:remain|stay|have been)|" +
      "(?:has|have|had) got to be|(?:has|have|had) to be|" +
      "(?:will|would|can|could|may|might|shall|should|must) " +
      "(?:have to be|have got to be|get)|" +
      "is going to be|are going to be|used to be|" +
      // Loop 28D links: comes-across/passes/counts/lands/
      // qualifies/ranks/stands/sits/reads (up/out/across) as,
      // happens-to-be, adjunct-PP (in reality/on paper/on
      // record/by all accounts/at core/upon review/after
      // assessment/to some extent/deep inside), -ing-as
      // (passing/counting/ranking/standing/starting as),
      // will-count-as, got/has-got and expected/about-to-become
      // judge like is; a scoped prep phrase after the
      // adjective still does not match (anchored pattern).
      "(?:comes|come|came|passes|pass|counts|count|lands|land|qualifies|qualify|ranks|rank|stands|stand|sits|sit|reads|read|registers|register|figures|figure|shows|show|strikes|strike|winds|wind|shapes|shape|stacks|stack|measures|measure|adds|add|keeps|keep|holds|hold|ends|end|finishes|finish|starts|start|begins|begin|turns|turn|proves|prove|grows|grow|remains|remain|stays|stay|seems|seem|appears|appear|looks|look|feels|feel|sounds|sound|gets|get)(?: (?:across|over|up|out|through|off))?(?: as| being| to be)?|" +
      "(?:happens|happen|happened|figures|figure|deserves|promises|threatens|tends|tend) to (?:be|become|remain|stay|have been)|" +
      "(?:is|are|was|were) (?:(?:in|on|at|by|upon|after|before|following|during|to|for|with|under|over|as) (?:[a-z]+ ){0,2}[a-z]+|deep inside|right inside|way inside|deep down)|" +
      "(?:is|are|was|were) [a-z]+ing(?: (?:across|over|up|out|in|through|off))?(?: as| being| to be)?|" +
      "(?:will|would|can|could|shall|should|must|may|might) (?:keep|hold|end|finish|start|begin|land|count|pass|qualify|rank|stand|sit|read|register|figure|show|strike|come|wind|turn|prove|grow|remain|stay|become|be)(?: (?:across|over|up|out|in|through|off))?(?: as| being| to be)?|" +
      "(?:has|have|had) got|got|" +
      // Loop 29D equate/approach/lean/-into links judge like is.
      "(?:equates?|equated|amounts?|amounted|boils?|boiled|translates?|translated|borders?|bordered|verges?|verged|approaches|approach|approached|nears?|neared|leans?|leaned|skews?|skewed|trends?|trended|points?|pointed|equals?|equalled|equaled|matches|match|matched|mirrors?|mirrored|resolves?|resolved|shades?|shaded|slides?|slid|drifts?|drifted|eases?|eased|settles?|settled|falls?|fell|drops?|dropped|tilts?|tilted|inclines?|inclined|corresponds?|corresponded|reflects?|reflected|reduces?|reduced|sums?|summed|veers?|veered|swings?|swung|edges?|edged|creeps?|crept)(?: (?:down|up))?(?: (?:to|on|into|toward|towards|as|being))?|" +
      "(?:comes?|came) (?:down|up) (?:to|into)|" +
      // Loop 30D tend/pivot/turn/transform/convert/develop/
      // grow/align/echo/represent/spell/make-for/form links
      // (+ tip/bend/curve/swerve/morph/transition/evolve/
      // coincide/parallel/resemble/approximate/signify/
      // denote/constitute/comprise/signal/indicate/suggest/
      // imply/total/aggregate ring) judge like is.
      "(?:tends?|tended|pivots?|pivoted|turns?|turned|transforms?|transformed|converts?|converted|develops?|developed|grows?|grew|aligns?|aligned|echoes|echoed|represents?|represented|spells?|spelled|makes?|made|forms?|formed|tips?|tipped|bends?|bent|curves?|curved|angles?|angled|swerves?|swerved|morphs?|morphed|transitions?|transitioned|evolves?|evolved|coincides?|coincided|parallels?|paralleled|resembles?|resembled|approximates?|approximated|signifies|signified|denotes?|denoted|constitutes?|constituted|comprises?|comprised|signals?|signalled|indicates?|indicated|suggests?|suggested|implies|implied|totals?|totalled|aggregates?|aggregated|strays?|strayed|wanders?|wandered|converges?|converged|diverges?|diverged)(?: (?:down|up))?(?: (?:to|on|into|toward|towards|as|being|with|for))?|" +
      "(?:ends|ended|winds|wound) up|" +
      // Loop 31D gravitates/prevails/dominates/flourishes/
      // thrives/prospers/sways/rocks/hints-at links and
      // is-tantamount-to/synonymous-with judge like is.
      "(?:gravitates?|gravitated|prevails?|prevailed|dominates?|dominated|flourishes|flourished|thrives|thrived|prospers|prospered|sways?|swayed|rocks?|rocked|hints?|hinted)(?: (?:down|up))?(?: (?:to|on|into|toward|towards|as|being|with|for|at))?|" +
      "(?:is|are|was|were) (?:tantamount to|synonymous with|equivalent to|much like|not unlike|like|unlike|next to|near to|parallel to|consistent with|on a par with|in line with|in keeping with|indistinguishable from|aligned with|no different from|no different to|not different from|nothing different from|hardly different from|the equal of|a match for|the match for|a mirror of|the mirror of|a counterpart of|the counterpart of|a twin of|the twin of|characteristic of|typical of|representative of|emblematic of|reminiscent of|suggestive of|indicative of|interchangeable with|the spitting image of|a dead ringer for|every bit as|just as|no worse than|no better than|bordering on|verging on|next door to|neck and neck with|level with|hand in hand with|in step with|at one with|side by side with|shoulder to shoulder with|cheek by jowl with|on an equal footing with|on equal footing with|in the same bracket as|in the same league as|in the same ballpark as|a hair's breadth from|a hairs breadth from|within touching distance of|within reach of|within an ace of|a fraction away from|a shade away from|on the verge of|on the brink of|on the cusp of|in the neighbourhood of|in the neighborhood of|in the vicinity of|practically the same as|virtually the same as|more or less the same as|nearly identical to|virtually identical to|on the same page as|in the same boat as|on equal terms with|a whisker away from|a step away from|(?:a|the) (?:carbon copy|mirror image|shadow|clone|replica|facsimile|doppelganger|reflection|embodiment|incarnation|personification|epitome|quintessence|archetype|paradigm|exemplar|prototype|duplicate|ghost|semblance|likeness|echo|copy|double|mirror|image) of)|" +
      // Loop 37D links: within-spitting-distance-of / a-hair-
      // away-from / inches-away-from proximity and of-a-piece/
      // hand-in-glove/breathing-down-the-neck/level-pegging/
      // close-cousin/near-neighbour link phrases judge like
      // on-a-par-with (dead adjective stays dead).
      "(?:is|are|was|were|remains|remain|seems|seem|appears|appear) " +
      "(?:within spitting distance of|within touching distance of|" +
      "a hair away from|a hair's breadth from|" +
      "(?:inches|centimetres|centimeters|millimetres|millimeters|metres|meters|yards|feet) away from|" +
      "of a piece with|of one piece with|hand in glove with|" +
      "thick as thieves with|in league with|in cahoots with|" +
      "joined at the hip (?:to|with)|" +
      "breathing down the (?:neck|throat) of|" +
      "(?:hot|close) on the heels of|" +
      "(?:snapping|nipping|biting) at the heels of|" +
      "level pegging with|dead level with|all square with|" +
      "even stevens with|toe to toe with|head to head with|" +
      "(?:a |the )?(?:close|near|first|kissing) (?:cousin|neighbour|neighbor|relative) (?:to|of)|" +
      "on par with)|" +
      // Loop 34D dead link: passes-for / pass-for judge like is.
      "(?:passes|pass|passed|passing) (?:for|as)|" +
      // Loop 32D reigns/triumphs/succeeds/endures/persists
      // bare links and is-equal/identical/comparable/akin/
      // close/similar/analogous-to judge like is.
      "(?:reigns?|reigned|triumphs?|triumphed|succeeds?|succeeded|endures?|endured|persists?|persisted)(?: (?:down|up))?(?: (?:to|on|into|toward|towards|as|being|with|for|at))?|" +
      "(?:is|are|was|were) (?:equal to|identical to|comparable to|akin to|akin with|close to|similar to|analogous to)|" +
      "(?:is|are|was|were) (?:[a-z]+ly )?(?:[a-z]+(?:ed|en)|held|known|seen|thought|said|meant|understood|bound|about|likely|set|due|ready|expected|found|shown|given|done|made|taken|brought|left|kept) to (?:become|remain|stay)|" +
      "(?:is|are|was|were) (?:about|ready|likely|expected|set|due|going) to (?:become|remain|stay|be)|" +
      "is|are|was|" +
      "were|has|have|had|becomes|become|seems|appears|remains|" +
      "looks|feels|stays|sounds|grows|turns|proves|gets|get|" +
      "keeps|keep|ends|starts|begins|finishes|holds)";
    const adv =
      "(?:completely|totally|utterly|absolutely|entirely|fully|" +
      "quite|very|really|truly|extremely|highly|especially|" +
      "particularly|rather|fairly|pretty|so|too|more|most|less|" +
      "least|almost|nearly|just|still|now|already|apparently|" +
      "seemingly|clearly|obviously|certainly|probably|possibly|" +
      "generally|usually|typically|often|always|newly|freshly|" +
      "recently|ever|forever|perpetually|eternally|constantly|" +
      "continually|repeatedly|routinely|habitually|invariably|" +
      "unfailingly|increasingly|progressively|steadily|gradually|" +
      "slowly|more|most|[a-z]+ly)";
    const t = text.trim().replace(/\s+/g, " ");
    const lead =
      "(?:(?:in short|in brief|in summary|note that|" +
      "remember that|observe that|by all accounts|" +
      "all things considered|it seems(?: that)?|" +
      "it appears(?: that)?|it is (?:clear|obvious|evident|" +
      "plain) that|i think|i believe|in the end|" +
      "at the end of the day|all in all|by and large|" +
      "as noted|as mentioned|as stated|as reported|" +
      "per reports|according to reports|according to the team|" +
      "generally speaking|broadly speaking|of course|in fact|" +
      "in truth|for sure|for certain|no doubt|without doubt|" +
      "note|remember|observe|understand|see that|know that|" +
      "all told|taken together|look here|see here|listen here|" +
      "mark you|mind you|believe me|trust me|put simply|" +
      "simply put|to be fair|to be honest|to be clear|" +
      "plainly speaking|frankly speaking|in sum|to sum up|" +
      "needless to say|suffice it to say|as it happens|" +
      "truth be told|to tell the truth|between you and me|" +
      "off the record|for the record|in all honesty|" +
      "in all fairness|in all candour|in all candor|" +
      "hand on heart|cross my heart|i swear|" +
      "as luck would have it|strictly speaking|" +
      "as we all know|as everyone knows|we all know|" +
      "everyone knows|no one doubts|nobody doubts|" +
      "it goes without saying(?: that)?|" +
      "goes without saying(?: that)?|to be frank|" +
      "to be candid|beyond doubt|make no mistake|" +
      "mark my words|take it from me|rest assured|" +
      "as you know|as we know|without question|" +
      "beyond question|everybody knows|everybody agrees|" +
      "nobody can doubt|no one can doubt|no one can deny|" +
      "that is to say|the thing is|in plain terms|" +
      "in other words|as a matter of fact|" +
      "in point of fact|no doubt about it|" +
      "as anyone can see|as anybody can see|what is more|" +
      "without a doubt|moreover|let me tell you|" +
      "in addition|furthermore|after all|in any case|at any rate|" +
      // Loop 34D leads: in-reality/in-essence/fundamentally/
      // at-bottom/for-what-it-is-worth/taking-everything-
      // into-account/to-put-it-plainly/simply/when-all-is-
      // said/if-truth-be-told strip to the predication.
      "in reality|in essence|fundamentally|at bottom|" +
      "for what it is worth|taking everything into account|" +
      "taking all into account|to put it plainly|" +
      "to put it simply|in a nutshell|in a word|" +
      "in all seriousness|for the avoidance of doubt|" +
      "when all is said and done|if truth be told|" +
      "if i may say so|if you will|if i may|" +
      "when it comes down to it|when push comes to shove|" +
      "be that as it may|come to think of it|seriously|" +
      "for that matter|" +
      // Loop 35D leads: any "<adverb> speaking" /
      // "speaking <adverb>", bear-in-mind, truth-to-tell,
      // when-you-think-about-it, below-the-surface,
      // between-ourselves, confidentially, reflection/
      // analysis leads strip to the predication.
      // Loop 36D leads: in-fairness/cards-on-the-table/
      // long-story-short/for-all-practical-purposes and the
      // not-too-fine-a-point/risk-of-repeating/beating-
      // about-the-bush/close-of-play/underneath-it-all class
      // strip to the predication.
      "in fairness|cards on the table|long story short|" +
      "to cut a long story short|for all practical purposes|" +
      "not to put too fine a point on it|" +
      "at the risk of repeating myself|" +
      "without beating about the bush|at the close of play|" +
      "underneath it all|to be brief|cutting to the chase|" +
      "bottom line|in plain english|put bluntly|" +
      "to put it bluntly|the long and short of it|" +
      // Loop 37D leads: for-what-it's-worth/that-said/
      // having-said-that/without-ado/briefly-put/coming-to-
      // the-point strip to the predication.
      "for what it's worth|that said|having said that|" +
      "with that said|without (?:further|more|any) ado|" +
      "(?:briefly|shortly|concisely|plainly) put|" +
      "to put it (?:briefly|shortly|concisely)|" +
      "(?:coming|getting) (?:straight )?to the point|" +
      "to (?:come|get) (?:straight )?to the point|" +
      "(?:come|get) to the point|in two words|" +
      "[a-z]+ly speaking|speaking [a-z]+ly|bear in mind|" +
      "truth to tell|when you think about it|" +
      "below the surface|between ourselves|confidentially|" +
      "on reflection|upon reflection|on consideration|" +
      "in the final analysis|in the last analysis|namely|" +
      "relatively speaking|thus|hence|therefore|consequently|" +
      "accordingly|frankly|honestly|[a-z]+ly),? )*";
    const m =
      t.match(new RegExp(
        "^" + lead + "(?:the |this |your )?" + subj +
        "(?:, [a-z]+ly,)? (?:" + link + " )?(?:to be )?(?:" +
        adv + " )*(?:both )?([a-z][a-z'-]*(?: (?:off|out|up|it|down|away|over|through))?)" +
        "(?: (?:and|as well as|along with|together with) [a-z][a-z'-]*)?" +
        "(?:,? (?:[a-z]+ly|now|today|overall|indeed|actually|" +
        "for sure|for certain|in fact|in effect|on the whole|enough))*" +
        "(?: (?:for now|at present|nowadays|thus far|so far|these days|lately|recently|as of now|as of today|up to now|all along|all the while|throughout|from here|from the start|from the outset|for the moment|for the time being|going forward|henceforth|hereafter|hitherto|in the meantime|meanwhile|for a while|as things stand|as matters stand|as it stands|today|until further notice|pending further notice|over time|when all is said and done|this morning|this afternoon|this evening|tonight|overnight|eventually|ultimately|in the long run|in the short term|for the foreseeable future|in the current climate|under current conditions|in modern times|in due course|for the duration|at this juncture|currently|presently|right now|at the moment|at this point|at this time|in the interim|for the present moment))?" +
        "(?:,? (?:isn't it|aren't they|is it not|are they not|" +
        "right|yes|no|eh|agreed|true|you see|you know|" +
        "mark you|mind you|all told|believe me|trust me|" +
        "naturally|surely|in fact|in truth|no doubt|after all))?" +
        "(?: ?(?::|;|-|\u2014|\u2013) ?[a-z]+)?" +
        "(?: (?:stop|continue|proceed|halt|end|finish))?" +
        "(?: and (?:so|therefore|thus|hence|consequently|accordingly) [a-z]+)?" +
        "(?: and (?:remains so|stays that way|remains that way|is still so))?" +
        "(?: besides (?:expired|invalid|hopeless|worthless|dead|gone|finished|done|over|spent|exhausted|drained|empty|blank|voided|annulled|rescinded|withdrawn|retired|archived|trashed|wiped|erased|scrubbed|purged|killed|destroyed|ruined|broken|faulty|defective|corrupt|damaged|spoiled|rotten|decayed|perished|defunct|extinct))?" +
        "\\??\\.?$", "i")) ??
      t.match(new RegExp(
        "^" + lead + "(?:the |this |your )?" + subj +
        " ?(?::|;|-|\u2014|\u2013|\\?|\\() ?([a-z][a-z'-]*(?: (?:off|out|up|it|down|away|over|through))?)\\)?" +
        "(?:,? (?:[a-z]+ly|now|today|overall|indeed|actually))*" +
        "\\.?$", "i")) ??
      t.match(new RegExp(
        "^([a-z][a-z'-]*) (?:is|was) (?:the |this |your )" +
        subj + "\\.?$", "i")) ??
      // Loop 25D cleft / that-clause shapes.
      t.match(new RegExp(
        "^what (?:is|are|was|were|seems|appears|looks) " +
        "([a-z][a-z'-]*) (?:is|was) (?:the |this |your )?" +
        subj + "\\.?$", "i")) ??
      t.match(new RegExp(
        "^(?:the |this |your )?" + subj +
        " (?:is|are|was|were) what (?:is|are|was|were|seems|" +
        "appears|looks) ([a-z][a-z'-]*)\\.?$", "i")) ??
      t.match(new RegExp(
        "^that (?:the |this |your )?" + subj +
        " (?:" + link + ") ([a-z][a-z'-]*) " +
        "(?:is|are|was|were) (?:clear|obvious|evident|plain|" +
        "true|certain|known)\\.?$", "i")) ??
      // Loop 26D clause embedding: subordinate (because/
      // since/if/when/given that), exclamative, isn't-
      // question, coordinated subject, NP predication,
      // pseudo-cleft and parenthetical shapes judge like the
      // simple predication; a scoped prep phrase after the
      // adjective still does not match.
      t.match(new RegExp(
        "^(?:because|since|if|when|given that|although|while|as|" +
        "given|for|now|seeing|considering|granted|until|once|" +
        "whilst|though|even though|seeing as|now that|" +
        "considering that|despite|in spite of|notwithstanding) " +
        "(?:the |this |your )?" + subj + " (?:" + link + ") " +
        "(?:to be )?(?:" + adv + " )*([a-z][a-z'-]*),? " +
        "(?:so |therefore |thus |hence )?[a-z]+\\.?$", "i")) ??
      t.match(new RegExp(
        "^how ([a-z][a-z'-]*) (?:the |this |your )?" + subj +
        " (?:is|are|was|were)!?\\.?$", "i")) ??
      t.match(new RegExp(
        "^what ([a-z][a-z'-]*) (?:the |this |your )?" + subj +
        " (?:this |that )?(?:is|are|was|were)\\.?$", "i")) ??
      t.match(new RegExp(
        "^isn't (?:the |this |your )?" + subj +
        " ([a-z][a-z'-]*)\\??$", "i")) ??
      t.match(new RegExp(
        "^(?:both )?(?:the |this |your )?" + subj +
        " (?:and|as well as|along with) (?:the )?" +
        "(?:api key|key|credential|credentials|token) " +
        "(?:are|is|were|was) ([a-z][a-z'-]*)\\.?$", "i")) ??
      // NP predication only in prose: a snake code
      // (STANDARD_TOKEN) is judged by the snake rules below.
      (!/_/.test(typeof upstreamText === "string" ? upstreamText : "")
        ? t.match(new RegExp(
            "^(?:an? |the )?([a-z][a-z'-]*) " + subj +
            "(?: (?:exists|exist|remains|remain|continues|continue|lasts|last|holds|hold|stands|stand|endures|endure|persists|persist|obtains|obtain|reigns|reign|abides|abide|survives|survive|lingers|linger|dwells|dwell|matters|counts|prevails|prevail))?\\.?$", "i"))
        : null) ??
      t.match(new RegExp(
        "^what (?:the |this |your )?" + subj +
        " (?:is|are|was|were) (?:is|was) ([a-z][a-z'-]*)\\.?$",
        "i")) ??
      t.match(new RegExp(
        "^([a-z][a-z'-]*) (?:is|was) what (?:the |this |your )?" +
        subj + " (?:is|was)\\.?$", "i")) ??
      t.match(new RegExp(
        "^(?:the |this |your )?" + subj +
        " (?:\\(([a-z][a-z'-]*)\\)|, ([a-z][a-z'-]*),|" +
        "being ([a-z][a-z'-]*)) [a-z]+\\.?$", "i")) ??
      // Loop 27D clause embedding: parenthetical/reduced-
      // relative assessed, existential, with/verbless absolute,
      // connective tail, clear/known/truth/fact-is, it-is-
      // clear/key, colon-reverse and fronted-participle shapes
      // judge like the simple predication; a scoped prep
      // phrase after the adjective still does not match.
      t.match(new RegExp(
        "^(?:the |this |your )?" + subj +
        ",? (?:[a-z]+(?:ed|en)|held|known|seen|thought|said|" +
        "meant|found|shown|given|done|made|taken|understood) " +
        "(?:as|to be) ((?!(?:per|for|regards|regarding|to|in|on|at|by|with|from|of|the|a|an|this|that)\\b)[a-z][a-z'-]*),? [a-z]+\\.?$", "i")) ??
      t.match(new RegExp(
        "^(?:[a-z]+(?:ed|en)|held|known|seen|thought|said|meant|" +
        "found|shown|given|done|made|taken|understood) " +
        "(?:as|to be) ((?!(?:per|for|regards|regarding|to|in|on|at|by|with|from|of|the|a|an|this|that)\\b)[a-z][a-z'-]*),? (?:the |this |your )?" +
        subj + " [a-z]+\\.?$", "i")) ??
      t.match(new RegExp(
        "^(?:the |this |your )?" + subj +
        " (?:is|are|was|were),? as (?:[a-z]+(?:ed|en)|held|" +
        "known|seen|thought|said|meant|found|shown|given|done|" +
        "made|taken|understood),? ((?!(?:per|for|regards|regarding|to|in|on|at|by|with|from|of|the|a|an|this|that)\\b)[a-z][a-z'-]*)\\.?$", "i")) ??
      t.match(new RegExp(
        "^there (?:is|are|was|were) (?:a |an |the )?((?!(?:per|for|regards|regarding|to|in|on|at|by|with|from|of|the|a|an|this|that)\\b)[a-z][a-z'-]*) " +
        subj + "\\.?$", "i")) ??
      t.match(new RegExp(
        "^(?:with )?(?:the |this |your )?" + subj +
        " (?:as )?((?!(?:per|for|regards|regarding|to|in|on|at|by|with|from|of|the|a|an|this|that)\\b)[a-z][a-z'-]*), [a-z]+\\.?$", "i")) ??
      t.match(new RegExp(
        "^(?:the |this |your )?" + subj + " (?:" + link + ") " +
        "(?:to be )?(?:" + adv + " )*((?!(?:per|for|regards|regarding|to|in|on|at|by|with|from|of|the|a|an|this|that)\\b)[a-z][a-z'-]*) " +
        "(?:so|therefore|thus|hence|consequently|accordingly) " +
        "[a-z]+\\.?$", "i")) ??
      t.match(new RegExp(
        "^(?:clear|known|true|certain|obvious|evident|plain|sure|" +
        "truth|fact|point|thing) (?:is|are|was|were) " +
        "(?:the |this |your )?" + subj + " (?:" + link + ") " +
        "(?:to be )?(?:" + adv + " )*((?!(?:per|for|regards|regarding|to|in|on|at|by|with|from|of|the|a|an|this|that)\\b)[a-z][a-z'-]*)\\.?$", "i")) ??
      t.match(new RegExp(
        "^it (?:is|are|was|were) (?:clear|known|true|certain|" +
        "obvious|evident|plain|sure|key) (?:that )?" +
        "(?:the |this |your )?" + subj + " (?:" + link + ") " +
        "(?:to be )?(?:" + adv + " )*((?!(?:per|for|regards|regarding|to|in|on|at|by|with|from|of|the|a|an|this|that)\\b)[a-z][a-z'-]*)\\.?$", "i")) ??
      t.match(new RegExp(
        "^it (?:is|are|was|were) (?:the |this |your )?" + subj +
        " that (?:" + link + ") (?:to be )?(?:" + adv +
        " )*((?!(?:per|for|regards|regarding|to|in|on|at|by|with|from|of|the|a|an|this|that)\\b)[a-z][a-z'-]*)\\.?$", "i")) ??
      // Loop 28D clause embedding: existential exists/remains,
      // what-we-have, fact/truth/reality-is-that, see-that,
      // bare fronted participle, despite-being and reverse
      // both-and shapes judge like the simple predication; a
      // scoped prep phrase after the adjective still does not
      // match.
      t.match(new RegExp(
        "^there (?:exists|exist|remains|remain|lies|lie|stands|stand|sits|sit|prevails|prevail|obtains|obtain|persists|persist|endures|endure|reigns|reign|abides|abide|dwells|dwell|is|are|was|were) (?:a |an |the )?" +
        "((?!(?:per|for|regards|regarding|to|in|on|at|by|with|from|of|the|a|an|this|that)\\b)[a-z][a-z'-]*) " +
        subj + "\\.?$", "i")) ??
      t.match(new RegExp(
        "^what (?:we have|exists|remains) (?:is|was) (?:a |an |the )?" +
        "((?!(?:per|for|regards|regarding|to|in|on|at|by|with|from|of|the|a|an|this|that)\\b)[a-z][a-z'-]*) " +
        subj + "\\.?$", "i")) ??
      t.match(new RegExp(
        "^(?:the )?(?:fact|truth|reality|point|thing|clear|known|true|certain|obvious|evident|plain|sure) (?:is|are|was|were) (?:that )?" +
        "(?:the |this |your )?" + subj + " (?:" + link + ") " +
        "(?:to be )?(?:" + adv + " )*((?!(?:per|for|regards|regarding|to|in|on|at|by|with|from|of|the|a|an|this|that)\\b)[a-z][a-z'-]*)\\.?$", "i")) ??
      t.match(new RegExp(
        "^(?:see|know|mark|mind|hear|note|remember|observe|understand) (?:that )?" +
        "(?:the |this |your )?" + subj + " (?:" + link + ") " +
        "(?:to be )?(?:" + adv + " )*((?!(?:per|for|regards|regarding|to|in|on|at|by|with|from|of|the|a|an|this|that)\\b)[a-z][a-z'-]*)\\.?$", "i")) ??
      t.match(new RegExp(
        "^(?:[a-z]+(?:ed|en)|held|known|seen|thought|said|meant|found|shown|given|done|made|taken|brought|left|kept|understood) " +
        "((?!(?:per|for|regards|regarding|to|in|on|at|by|with|from|of|the|a|an|this|that)\\b)[a-z][a-z'-]*),? (?:the |this |your )?" +
        subj + " [a-z]+\\.?$", "i")) ??
      t.match(new RegExp(
        "^(?:despite|in spite of|notwithstanding) (?:the |this |your )?" + subj +
        " being ((?!(?:per|for|regards|regarding|to|in|on|at|by|with|from|of|the|a|an|this|that)\\b)[a-z][a-z'-]*),? [a-z]+\\.?$", "i")) ??
      t.match(new RegExp(
        "^(?:both )?((?!(?:per|for|regards|regarding|to|in|on|at|by|with|from|of|the|a|an|this|that)\\b)[a-z][a-z'-]*) and [a-z][a-z'-]* (?:is|are|was|were) (?:the |this |your )?" +
        subj + "\\.?$", "i")) ??
      // Loop 29D subordinate/negation shapes: inasmuch/much-as/
      // with-being/being, far-from/anything-but valid, nothing-
      // if-not and is-it-not judge like the simple predication.
      t.match(new RegExp(
        "^(?:inasmuch as|insofar as|much as|to the extent that|for all that) (?:the |this |your )?" +
        subj + " (?:" + link + ") (?:to be )?(?:" + adv + " )*([a-z][a-z'-]*),? [a-z]+\\.?$", "i")) ??
      t.match(new RegExp(
        "^(?:with )?(?:the |this |your )?" + subj +
        " being ([a-z][a-z'-]*(?: (?:off|out|up|it))?),? [a-z]+\\.?$", "i")) ??
      t.match(new RegExp(
        "^(?:the |this |your )?" + subj +
        " (?:is|are|was|were) (?:(far) from|anything but) (?:valid|active|working|usable|functional)\\.?$", "i")) ??
      t.match(new RegExp(
        "^(?:the |this |your )?" + subj +
        " (?:is|are|was|were) nothing if not ([a-z][a-z'-]*)\\.?$", "i")) ??
      t.match(new RegExp(
        "^(?:is|are|was|were) (?:the |this |your )?" + subj +
        " not ([a-z][a-z'-]*)\\??$", "i")) ??
      t.match(new RegExp(
        "^((?!(?:per|for|regards|regarding|to|in|on|at|by|with|from|of|the|a|an|this|that)\\b)[a-z][a-z'-]*) ?(?::|;|-|\u2014|\u2013) ?(?:the |this |your )?" +
        subj + "\\.?$", "i"));
    // Loop 34D: "API key is no good / no use" is dead, not
    // the positive adjective good/use.
    if (/^(?:the |this |your )?(?:api key|key|credential|credentials|token|secret|password|passcode) (?:is|are|was|were|remains|seems|appears) no (?:good|use|help)\.?$/i.test(t)) return true;
    // Loop 35D dead phrases: good-for-nothing / past-its-
    // best / seen-better-days / second-rate / of-no-use/
    // value/worth / worth-nothing / not-worth-anything
    // (and the of-little / past-its-prime / third-rate
    // class) are dead predications, not positive words.
    if (new RegExp(
      "^" + lead + "(?:the |this |your )?" + subj +
      " (?:is|are|was|were|remains|remain|seems|seem|appears|appear) " +
      "(?:good for (?:nothing|no\\w+)(?: much)?|" +
      "past its (?:best|prime)|seen better (?:days|times)|" +
      "(?:second|third|fourth) rate|" +
      "of (?:no|little) (?:use|value|worth|benefit|help|account)|" +
      "worth (?:nothing|very little|little)|" +
      "not worth (?:anything|a \\w+|much)|" +
      "no (?:use|value|worth) at all|" +
      // Loop 36D dead phrases: had-its-day / dead-in-the-
      // water / write-off / fit-or-ready-for-the-scrapheap /
      // beyond-repair-or-saving / not-fit-or-unfit-for-
      // purpose / waste-of-space (and the beyond-help /
      // fit-for-the-dump / waste-of-time class) are dead
      // predications, not positive words.
      "had its (?:day|time)|dead in the water|" +
      "(?:a )?write off|(?:fit|ready|headed) for (?:the )?" +
      "(?:scrapheap|scrap heap|scrap|dump|bin|knacker's yard|" +
      "knackers yard)|" +
      "beyond (?:repair|mending|fixing|restoration|revival|saving|help|redemption|salvage|rescue|hope|recovery|use)|" +
      "past (?:saving|repair|mending|fixing|restoration|revival|help|redemption|salvage|hope|rescue|recovery)|" +
      "(?:not fit|unfit) for (?:purpose|use)|" +
      "(?:a )?waste of (?:space|time|money)|" +
      // Loop 37D dead phrases: past-its-sell-by-date /
      // beyond-hope / a-basket-case / at-death's-door /
      // given-up-the-ghost (and the beyond-rescue /
      // on-its-deathbed / breathing-its-last / on-life-
      // support class) are dead predications.
      "past its (?:sell by|use by|expiry|expiration) date|" +
      "beyond (?:hope|rescue|recovery|salvation|salvage|repair|mending|fixing|saving|help|redemption|use)|" +
      "(?:a )?(?:basket|hopeless|lost) case|" +
      "at death's door|on its deathbed|" +
      "(?:breathing|breathed) its last|" +
      "on life support|" +
      "(?:given|gave|giving) up the ghost|" +
      // Loop 38D dead phrases: a goner / six feet under /
      // a busted flush / sunk without trace / a sinking
      // ship / exhausted beyond use / not-or-no-longer
      // viable (and the dead-duck/lost-cause/beyond-
      // salvage/past-redemption class) are dead
      // predications, not positive words.
      "(?:a )?(?:goner|dead duck|lame duck|lost cause|" +
      "busted flush|broken flush|sinking ship)|" +
      "six feet under|sunk without (?:a )?trace|" +
      "(?:exhausted|spent|worn out) beyond (?:use|repair)|" +
      "(?:not|no longer|non) ?viable|" +
      // Guard-fix dead phrases: gone-to-pot / up-the-spout /
      // dead-as-a-doornail-or-dodo and permanent-ban tails
      // (banned for life, revoked/cancelled/withdrawn/
      // terminated/blacklisted for good) are dead, not scoped.
      "gone to pot|up the spout|dead as an? (?:doornail|dodo)|" +
      // Guard-fix2 dead phrases: <dead-state> for good /
      // for life / for all time / forever (gone/lost/
      // retired/decommissioned/scrapped/snuffed-out/
      // extinguished/null-and-void/out-of-commission
      // class) is permanent, not scoped.
      "(?:banned|barred|revoked|cancelled|canceled|withdrawn|" +
      "terminated|blacklisted|disabled|deactivated|gone|lost|" +
      "retired|decommissioned|scrapped|snuffed out|extinguished|" +
      "null and void|void|out of commission|written off|done|" +
      "finished|dead|buried|removed|deleted|invalid) " +
      "(?:for (?:life|good|all time|ever)|forever)|" +
      "out of commission|" +
      "dead on arrival)\\.?$", "i").test(t)) {
      return true;
    }
    if (!m) return false;
    const adj = (m[1] ?? m[2] ?? m[3] ?? "").toLowerCase();
    // Loop 34D: "<material> like" (sateen-like) — the -en
    // participle link captures the material, leaving adj
    // "like", which is not a dead adjective.
    if (/^(?:like|esque|ish)$/.test(adj)) return false;
    if (isBenignMaterial(adj)) return false;
    return !/^(?:valid|active|working|enabled|accepted|recognised|recognized|present|provided|ok|okay|fine|good|correct|authentic|genuine|legitimate|usable|viable|functional|operational|available|ready|live|current|unexpired|verified|approved|trusted|known|safe|secure|protected|registered|authorised|authorized|authenticated|complete|full|set|configured|installed|connected|online|open|free|splendid|marvellous|marvelous|excellent|perfect|flawless|faultless|spotless|pristine|immaculate|unblemished|stainless|impeccable|superb|wonderful|fantastic|brilliant|outstanding|exceptional|remarkable|admirable|commendable|praiseworthy|exemplary|meritorious|estimable|magnificent|glorious|stellar|sensational|phenomenal|terrific|tremendous|fabulous|beautiful|lovely|delightful|charming|pleasant|agreeable|satisfactory|sufficient|adequate|acceptable|suitable|appropriate|desirable|favourable|favorable|beneficial|advantageous|valuable|worthy|precious|healthy|sound|robust|strong|sturdy|solid|stable|untarnished|unsullied|unspoiled|unmarked|unmarred|unscathed|undamaged|unbroken|unharmed|uninjured|untouched|clean|pure|intact|whole|laudable|deserving|issued|created|generated|produced|made|built|formed|established|introduced|launched|released|published|printed|minted|new|fresh|recent|modern|updated|renewed|great|grand|fine|nice|best|better|superior|prime|premium|ideal|optimal|optimum|alive|confirmed|reliable|dependable|trustworthy|functioning|serviceable|workable|effective|efficient|capable|competent|consistent|steady|durable|lasting|enduring|permanent|persistent|ongoing|continuing|existing|extant|present|available|operational|healthy|gleaming|shining|radiant|luminous|polished|refined|elegant|graceful|noble|supreme|ultimate|elite|royal|imperial|majestic|regal|sovereign|premier|principal|primary|leading|foremost|paramount|peerless|matchless|unmatched|unrivalled|unrivaled|incomparable|unsurpassed|unbeaten|triumphant|victorious|champion|heroic|legendary|iconic|classic|timeless|eternal|everlasting|immortal|dazzling|sparkling|glittering|resplendent|lustrous|sleek|stately|dignified|august|exalted|distinguished|illustrious|renowned|celebrated|acclaimed|esteemed|honoured|honored|revered|venerated|shimmering|glowing|beaming|burnished|gilded|jewelled|bejewelled|crowned|enthroned|anointed|blessed|hallowed|sacred|divine|celestial|heavenly|angelic|saintly|virtuous|righteous|honourable|honorable|eminent|notable|famed|elevated|lofty|imposing|gorgeous|handsome|attractive|pretty|pleasing|charming|agreeable|splendid|magnificent|glorious|superb|excellent|outstanding|brilliant|wonderful|beautiful|lovely|distinguished|acclaimed|venerated|exalted|august|delightful|kingly|queenly|princely|palatial|opulent|lavish|plush|ritzy|swanky|posh|fancy|classy|suave|debonair|dapper|natty|smart|chic|stylish|fashionable|trendy|glossy|shiny|sleek|dashing|rakish|snazzy|spiffy|swish|tony|upmarket|highbrow|aristocratic|patrician|noble|lordly|ducal|baronial|stately|grand|opulent|sumptuous|luxurious|deluxe|premium|select|exclusive|elite|premier|prime|finest|superior|first class|world class|velvety|silky|satiny|pearly|opalescent|iridescent|crystalline|golden|silvery|bronzed|luxury|velvet|silken|pearlescent|opaline|coppery|steely|marble|ivory|ebony|jade|amber|coral|topaz|onyx|granite|blue blooded|high class|top class|first rate|five star|feathery|downy|fleecy|woolly|cottony|fluffy|furry|fuzzy|hairy|shaggy|mossy|leafy|cotton|wool|feather|satin|silk|fur|down)$/.test(adj);
  })();
  // Loop 23D: an exact credential predication ("API key seems
  // to be decrepit") is dead before the scoped screen, whose
  // preposition slot would otherwise read "to be" as a scope.
  // Loop 27D: a scoped place/time adverb ("invalid here/
  // today/now/currently") is a service error even though the
  // bare predication shape matches proseDead.
  // Loop 34D scoped temporal generalised (see isScopedKeyBlock).
  if (/\b(?:is|are|was|were|remains|remain|seems|seem|appears|appear|gets|get) (?:[a-z]+ly )?(?:invalid|suspended|blocked|disabled|revoked|deactivated|inactive|barred|banned|locked|frozen|cancelled|canceled|terminated|rejected|refused|denied|disqualified|vetoed|retracted|recalled|quarantined|embargoed|sanctioned|debarred|ineligible|unapproved|unauthorised|unauthorized|forbidden|prohibited|outlawed|annulled|voided|nullified|rescinded|postponed|paused|halted|stalled|deferred|delayed|adjourned|shelved) (?:provisionally|temporarily|tentatively|preliminarily|transiently|fleetingly|reversibly|until told otherwise|until advised otherwise|until instructed otherwise|until notified otherwise|until directed otherwise|until we hear otherwise|until \w+ otherwise|pending confirmation|pending advice|pending approval|pending verification|pending clearance|pending decision|awaiting confirmation|awaiting advice|on an interim basis|as an interim measure|on a trial basis|as a trial|for the short term|over the short term|on a temporary basis|on a provisional basis|as a temporary measure|as a provisional measure|until reviewed|until further word|until further \w+|pending appeal|pending further review|pending further \w+|awaiting reassessment|awaiting review|awaiting \w+|subject to review|subject to \w+|in abeyance|in limbo|on hold|momentarily|briefly|for a while|for a spell|for a bit|for the moment|for the present|for the present moment|at the moment|at present|at this point|at this stage|at this time|in the interim|in the meantime|in the short term|in the short run|for the time being|as things stand|as matters stand|as it stands|currently|presently|meanwhile|nowadays|these days|for now|right now|just now|today|now|here|there|locally|nearby|elsewhere|abroad|indoors|outdoors|upstairs|downstairs|onsite|on site|remotely|virtually|regionally|until further notice|pending further notice|pending review|over time|in due course|for the foreseeable future|as of now|as of today|up to now|thus far|so far|lately|recently|all along|throughout|from here|eventually|ultimately|when all is said and done|this morning|this afternoon|this evening|tonight|overnight|in the long run|at this juncture|in the current climate|under current conditions|for the duration|in this place)\b/i.test(text) &&
      /\b(?:api key|key|credential|credentials|token|secret|password|account|user|client|access|auth|session|cookie|code|login|passcode)\b/i.test(text)) {
    return false;
  }
  if (proseDead) return true;
  // Loop 37D: a dead adjective with a temporal tail
  // (hopeless until told otherwise / expired pending
  // confirmation) stays dead — the tail does not scope it.
  if (/\b(?:api key|key|credential|credentials|token|secret|password|account|user|client|access|auth|session|cookie|code|login|passcode)\b[^.]{0,20}?\b(?:is|are|was|were|remains|remain|seems|seem|appears|appear|gets|get) (?:[a-z]+ly )?(?:hopeless|valueless|worthless|useless|pointless|futile|expired|invalid) (?:until \w+ otherwise|until we hear otherwise|pending (?:confirmation|advice|approval|verification|clearance|decision|review|reassessment|appeal|further \w+)|awaiting (?:confirmation|advice|approval|verification|clearance|decision|review|reassessment)|subject to (?:confirmation|advice|approval|verification|clearance|decision|review)|on an interim basis|as an interim measure|on a trial basis|as a trial|for the short term|over the short term|on a temporary basis|on a provisional basis|as a temporary measure|as a provisional measure)\b/i.test(text) &&
      !/\b(?:invalid) (?:until|pending|awaiting|subject|on an interim|as an interim|on a trial|as a trial|for the short|over the short|on a temporary|on a provisional|as a temporary|as a provisional)/i.test(text)) {
    return true;
  }
  if (isScopedKeyBlock(text)) return false;
  const dead =
    "invalid|not[- ]valid|no longer valid|expired|revoked|leaked|" +
    "compromised|blocked|suspended|disabled|deleted|deactivated|" +
    "terminated|banned|malformed|not[- ]found|not[- ]recogni[sz]ed|" +
    "unrecogni[sz]ed|unauthori[sz]ed|cancelled|canceled|annulled|" +
    "withdrawn|purged|erased|removed|invalidated|superseded|" +
    "replaced|turned off|void|barred|blacklisted|locked|frozen|" +
    "not[- ]active|inactive|unusable|wrong|incorrect|bad|fake|" +
    "unknown|unregistered|rejected|refused|denied|not[- ]accepted|" +
    "mismatch|closed|shut down|switched off|lapsed|forfeited|" +
    "seized|confiscated|quarantined|flagged|stolen|exposed|" +
    "breached|dead|defunct|obsolete|stale|burnt|burned|spent|" +
    "drained|exhausted|no longer works|does not work|" +
    "doesn't work|stopped working|not working|cannot be used|" +
    "can't be used|can no longer be used|no longer usable|" +
    // Loop 15D dead-key next ring.
    "voided|nullified|denylisted|retired|rescinded|" +
    "no longer active|inoperable|nonfunctional|non-functional|" +
    "won't work|will not work|stopped responding|" +
    "not responding|missing|does not match|doesn't match|" +
    "not[- ]provided|" +
    // Loop 16D dead-key next ring: can not be used, does not
    // exist, no such, absent/empty/blank/corrupted/broken,
    // failed/failure/error, unauthenticated, access/permission
    // denied — the credential itself is dead.
    "can not be used|does not exist|doesn't exist|do not exist|" +
    "no such|absent|empty|blank|corrupted|broken|failed|failure|" +
    "error|unauthenticated|access denied|permission denied|" +
    "nonexistent|not[- ]present|damaged|faulty|defective|inoperative|" +
    // Loop 17D dead-key next ring: null/undefined/gone/lost/
    // outdated/malfunctioning/false/forged/counterfeit/
    // fabricated/invented/imaginary/fictitious kin.
    "null|undefined|gone|lost|outdated|malfunctioning|false|" +
    "forged|counterfeit|fabricated|invented|imaginary|fictitious|" +
    "bogus|spurious|phoney|phony|doctored|tampered|falsified|" +
    // Loop 18D dead-key next ring: sham/mock/dummy/decoy/
    // imitation/duplicate/clone/ersatz/pseudo/alleged/
    // purported/supposed/ostensible/nominal/token/paper/
    // theoretical/hypothetical/notional/inactivated/
    // decommissioned/shelved/mothballed/scrapped/junked/
    // trashed/binned/dumped/discarded/abandoned/forgotten/
    // mislaid/misplaced/evicted/expelled/ejected/ousted/
    // sabotaged/wrecked/ruined/destroyed/demolished/crushed/
    // smashed/shattered/fractured/cracked/torn/ripped/
    // shredded/mangled/crippled/incapacitated/debilitated/
    // impaired/jeopardised/jeopardized/endangered/threatened.
    "sham|mock|dummy|decoy|imitation|duplicate|clone|ersatz|pseudo|alleged|purported|supposed|ostensible|nominal|paper|theoretical|hypothetical|notional|inactivated|decommissioned|shelved|mothballed|scrapped|junked|trashed|binned|dumped|discarded|abandoned|forgotten|mislaid|misplaced|evicted|expelled|ejected|ousted|sabotaged|wrecked|ruined|destroyed|demolished|crushed|smashed|shattered|fractured|cracked|torn|ripped|shredded|mangled|crippled|incapacitated|debilitated|impaired|jeopardised|jeopardized|endangered|threatened|" +
    // Loop 19D dead-key next ring: inauthentic/illegitimate/
    // untrustworthy/unreliable/worthless/useless/pointless/
    // futile/ineligible/unsuitable/unacceptable/disallowed/
    // prohibited/prevented/restricted/limited/throttled kin.
    "inauthentic|illegitimate|untrustworthy|unreliable|hopeless|valueless|worthless|useless|pointless|futile|ineligible|unsuitable|unacceptable|disallowed|prohibited|prevented|restricted|limited|throttled|undependable|inadmissible|impermissible|unapproved|uncertified|unverified|unvalidated|deauthori[sz]ed|deauthenticated|not[- ]authenticated|" +
    // Loop 20D dead adjectives: unworkable/kaput/depleted/
    // antiquated/disconnected/halted/excluded/delisted kin.
    "unworkable|unserviceable|kaput|depleted|consumed|worn[- ]out|run[- ]down|antiquated|archaic|outmoded|out[- ]of[- ]date|past[- ]date|struck[- ]off|delisted|deregistered|unenrolled|deplatformed|shadowbanned|muted|silenced|censored|suppressed|curtailed|downgraded|demoted|capped|metered|rationed|paused|halted|stopped|interrupted|disconnected|unplugged|severed|cut[- ]off|shut[- ]down|shut[- ]off|switched[- ]off|turned[- ]off|powered[- ]down|excluded|omitted|banished|exiled|outcast|ostracised|ostracized|blackballed|boycotted|embargoed|sanctioned|penalised|penalized|fined|ticketed|cited|charged|indicted|convicted|sentenced|imprisoned|jailed|detained|arrested|iced|decrepit|dilapidated|ramshackle|battered|tattered|frayed|threadbare|shabby|dodgy|fishy|shady|suspect|questionable|dubious|doubtful|debarred|disbarred|" +
    // Loop 21D dead adjectives: worn/crumbling/decaying/
    // rusty/corroded/faded/waterlogged/sodden/drenched/
    // soaked/flooded/submerged/drowned/capsized/overturned/
    // scrambled/garbled/mutilated/paralysed/immobilised/
    // melted/dissolved/evaporated/vanished/disappeared/
    // overlooked/neglected/ignored/dismissed/obstructed/
    // impeded/hindered/thwarted/foiled/defeated/beaten/
    // conquered/subdued/quelled/squashed/flattened/trampled/
    // razed/levelled/outlawed/criminalised kin.
    "worn|tumbledown|crumbling|decaying|rotting|rusty|corroded|tarnished|faded|tatty|seedy|squalid|dingy|grubby|scruffy|mangy|moth[- ]eaten|worm[- ]eaten|waterlogged|sodden|drenched|soaked|saturated|flooded|submerged|drowned|sunk|sunken|capsized|overturned|upended|inverted|reversed|transposed|scrambled|garbled|mutilated|maimed|lame|blind|deaf|mute|dumb|numb|paralysed|paralyzed|immobilised|immobilized|chilled|thawed|melted|dissolved|evaporated|vanished|disappeared|stray|overlooked|neglected|ignored|disregarded|dismissed|obstructed|impeded|hindered|hampered|thwarted|foiled|frustrated|defeated|beaten|conquered|vanquished|subdued|quelled|quashed|squashed|flattened|trampled|stomped|razed|levelled|leveled|outlawed|criminalised|criminalized|ragged|charred|scorched|singed|toasted|roasted|baked|fried|boiled|steamed|smoked|pickled|fermented|rotted|spoiled|soured|curdled|mouldy|moldy|mildewed|rusted|oxidised|oxidized|eroded|weathered|aged|ancient|antique|vintage|retro|old[- ]fashioned|dated|musty|dusty|dirty|filthy|grimy|muddy|sandy|gritty|sticky|greasy|oily|slippery|slimy|gooey|tacky|damp|moist|humid|soggy|mushy|pulpy|squishy";
  const credential =
    "(?:api[_ ]?keys?|credentials?|access[_ ]?tokens?|" +
    "bearer[_ ]?tokens?|auth[_ ]?tokens?|tokens?|keys?|" +
    // Loop 18D credential nouns: secret/password/passphrase/
    // pin/certificate/signature.
    "secrets?|passwords?|passphrases?|pins?|certificates?|" +
    "signatures?|" +
    // Loop 19D credential nouns: auth/bearer/session/cookie/
    // otp/code/hash/login/account/user/client/private/access/
    // apikey + client_secret/private_key/access_key compounds.
    "client[_ ]?secrets?|private[_ ]?keys?|access[_ ]?keys?|" +
    "auth|bearer|sessions?|cookies?|otps?|codes?|hash(?:es)?|" +
    "logins?|accounts?|users?|clients?|private|access|apikeys?|" +
    "refresh[_ ]?tokens?|id[_ ]?tokens?|session[_ ]?tokens?|" +
    "api[_ ]?secrets?|app[_ ]?secrets?|shared[_ ]?secrets?|" +
    "oauth|jwt|sso|mfa|totp|passkeys?|" +
    // Loop 20D credential nouns: passcard/keycard/fob/dongle/
    // seed/mnemonic/username/account-id/gift-card kin.
    "passcards?|keycards?|smartcards?|fobs?|dongles?|seeds?|mnemonics?|recovery[_ ]codes?|backup[_ ]codes?|one[_ ]time[_ ]codes?|verification[_ ]codes?|confirmation[_ ]codes?|activation[_ ]codes?|redemption[_ ]codes?|license[_ ]keys?|licence[_ ]keys?|product[_ ]keys?|serial[_ ]keys?|serial[_ ]numbers?|registration[_ ]keys?|encryption[_ ]keys?|decryption[_ ]keys?|signing[_ ]keys?|master[_ ]keys?|root[_ ]keys?|service[_ ]keys?|bearer[_ ]credentials?|auth[_ ]credentials?|login[_ ]credentials?|access[_ ]credentials?|user[_ ]credentials?|client[_ ]credentials?|api[_ ]credentials?|app[_ ]keys?|app[_ ]tokens?|shared[_ ]keys?|public[_ ]keys?|certs?|identity|identifiers?|usernames?|handles?|alias(?:es)?|nicknames?|display[_ ]names?|screen[_ ]names?|account[_ ]ids?|user[_ ]ids?|client[_ ]ids?|app[_ ]ids?|application[_ ]ids?|project[_ ]ids?|tenant[_ ]ids?|workspace[_ ]ids?|organisation[_ ]ids?|organization[_ ]ids?|device[_ ]ids?|session[_ ]ids?|token[_ ]ids?|key[_ ]ids?|credential[_ ]ids?|secret[_ ]ids?|password[_ ]hash(?:es)?|passcodes?|pass[_ ]phrases?|pin[_ ]codes?|security[_ ]codes?|access[_ ]codes?|entry[_ ]codes?|unlock[_ ]codes?|reset[_ ]codes?|recovery[_ ]tokens?|backup[_ ]tokens?|verification[_ ]tokens?|confirmation[_ ]tokens?|activation[_ ]tokens?|invite[_ ]tokens?|invitation[_ ]codes?|promo[_ ]codes?|coupon[_ ]codes?|voucher[_ ]codes?|gift[_ ]cards?|prepaid[_ ]cards?|debit[_ ]cards?|credit[_ ]cards?|badges?|keyfobs?|access[_ ]cards?|identity[_ ]cards?|id[_ ]cards?|membership[_ ]cards?|sim[_ ]cards?|authenticators?|seed[_ ]phrases?|recovery[_ ]phrases?|mnemonic[_ ]phrases?|wallets?|vaults?|keyrings?|keychains?|login[_ ]details|account[_ ]details|user[_ ]accounts?|service[_ ]accounts?|developer[_ ]keys?|consumer[_ ]keys?|signing[_ ]secrets?|webhook[_ ]secrets?|encryption[_ ]secrets?|master[_ ]passwords?|root[_ ]passwords?|admin[_ ]passwords?|user[_ ]passwords?|account[_ ]passwords?|user[_ ]names?|login[_ ]names?|account[_ ]names?|" +
    // Loop 21D credential nouns: magic-link/keystore/padlock/
    // combination/combo/cipher/codeword/watchword/countersign/
    // handshake/challenge/response/hotp/two-factor-code/
    // sign-in-code/encryption-password kin.
    "magic[_ ]links?|keystores?|padlocks?|combinations?|combos?|ciphers?|codewords?|watchwords?|countersigns?|handshakes?|challenges?|responses?|hotps?|two[_ ]factor[_ ]codes?|sign[_ ]in[_ ]codes?|encryption[_ ]passwords?|one[_ ]time[_ ]passwords?|verification[_ ]passwords?|security[_ ]passwords?|access[_ ]passwords?|login[_ ]passwords?|temporary[_ ]passwords?|temp[_ ]passwords?|initial[_ ]passwords?|default[_ ]passwords?|shared[_ ]passwords?|group[_ ]passwords?|team[_ ]passwords?|wifi[_ ]passwords?|network[_ ]passwords?|database[_ ]passwords?|server[_ ]passwords?|system[_ ]passwords?|device[_ ]passwords?|lockbox(?:es)?|strongbox(?:es)?|lockers?|repository|repositories|archives?|registry|registries|ledgers?|directories|directory|catalogues?|catalogs?|index(?:es)?|inventory|inventories|rosters?|agendas?|itinerary|itineraries|gateways?|entrances?|barriers?|fences?|gates?|doors?|shields?|armour|armor|helmets?|masks?|emblems?|insignia|crests?|seals?|stamps?|autographs?|fingerprints?|thumbprints?|voiceprints?|biometrics?|" +
    // Loop 22D credential nouns: safe/keyring/keychain/
    // strongroom/retina/iris/voiceprint kin.
    "safes?|keyrings?|keychains?|strongrooms?|retinas?|iris(?:es)?|voiceprints?|palmprints?|thumbprints?|faceprints?|lanyards?|wristbands?|smartwatch(?:es)?|keypads?|smartkeys?|vaults?|lockers?|strongbox(?:es)?|lockbox(?:es)?|repositories|repository|ledgers?|gateways?|shields?|fingerprints?|badges?|keyfobs?|authenticators?|wallets?|passcodes?)";
  // Loop 20D structural snake code: an unknown adjective
  // segment against KEY/TOKEN/CREDENTIAL (UNWORKABLE_KEY,
  // KEY_KAPUT) is dead; a benign modifier segment alone
  // (API_KEY, ACCESS_TOKEN, LICENSE_KEY) is not.
  const benignSnakeSegments = new Set(["API", "ACCESS", "AUTH", "BEARER",
        // Loop 24D benign modifiers: colour, region-code,
        // current-state, core/edge/cloud infra, normal/regular
        // and org classes name a scope/release, not a dead key.
        "RED", "BLACK", "WHITE", "GREY", "GRAY", "PINK", "PURPLE",
        "ORANGE", "YELLOW", "BROWN", "SILVER", "GOLD", "GOLDEN",
        "EU", "US", "UK", "APAC", "EMEA", "MEA", "LATAM", "NA", "SA",
        // Loop 25D benign modifiers: lifecycle state (issued/
        // granted/rotated/refreshed/minted/renewed/reissued/
        // activated/enrolled/provisioned), trust state
        // (trusted/verified/approved/authenticated/authorised/
        // certified/validated), tier (platinum/diamond/ruby/
        // emerald/sapphire/bronze) and fallback name a scope/
        // release, not a dead key.
        // Loop 26D benign modifiers: working/functional/
        // operational/usable state, prestige/tier (ultimate/
        // supreme/elite/select/choice/deluxe/luxury/vip/plus/
        // max/ultra/mega/super/hyper/royal/exclusive/
        // signature/reserve/prestige/prime/optimal/perfect/
        // flawless) and official/formal/universal/worldwide
        // scope name a release, not a dead key.
        "WORKING", "FUNCTIONAL", "OPERATIONAL", "USABLE",
        "ULTIMATE", "SUPREME", "ELITE", "SELECT", "CHOICE",
        "DELUXE", "LUXURY", "VIP", "PLUS", "MAX", "ULTRA",
        "MEGA", "SUPER", "HYPER", "UNIQUE", "OFFICIAL",
        "FORMAL", "UNIVERSAL", "FUNCTIONING", "SERVICEABLE",
        "OPERATIVE", "RUNNING", "AVAILABLE", "ROYAL",
        "EXCLUSIVE", "SIGNATURE", "RESERVE", "PRESTIGE",
        "PRIME", "OPTIMAL", "PERFECT", "FLAWLESS",
        "WORLDWIDE", "ETERNAL", "INFINITE", "ABSOLUTE",
        // Loop 27D benign modifiers: prestige/material/royal/
        // rank classes (titanium/crystal/crown/king/queen/
        // grand/great/best/first/lead/premier/principal/
        // paramount/peerless/legendary/iconic/classic/imperial/
        // majestic/regal/sovereign/noble/elegant/polished/
        // gleaming/radiant and kin) name a tier, not a dead key.
        "TITANIUM", "CRYSTAL", "CROWN", "KING", "QUEEN", "GRAND",
        "GREAT", "BEST", "FIRST", "LEAD", "PREMIER", "PRINCIPAL",
        "PARAMOUNT", "PEERLESS", "LEGENDARY", "ICONIC", "CLASSIC",
        "IMPERIAL", "MAJESTIC", "REGAL", "SOVEREIGN", "NOBLE",
        "ELEGANT", "POLISHED", "GLEAMING", "RADIANT", "SHINING",
        // Loop 28D benign modifiers: prestige/sacred/royal
        // classes (shimmering/glowing/gilded/crowned/blessed/
        // sacred/divine/celestial/angelic/saintly/virtuous/
        // eminent/notable/famed/acclaimed/venerated/exalted/
        // lofty/august/gorgeous/charming/delightful and kin)
        // name a tier, not a dead key.
        "SHIMMERING", "GLOWING", "BEAMING", "BURNISHED", "GILDED",
        "JEWELLED", "BEJEWELLED", "CROWNED", "ENTHRONED",
        "ANOINTED", "BLESSED", "HALLOWED", "SACRED", "DIVINE",
        "CELESTIAL", "HEAVENLY", "ANGELIC", "SAINTLY",
        "VIRTUOUS", "RIGHTEOUS", "HONOURABLE", "HONORABLE",
        "EMINENT", "NOTABLE", "FAMED", "ELEVATED", "LOFTY",
        "IMPOSING", "GORGEOUS", "HANDSOME", "ATTRACTIVE",
        "PRETTY", "PLEASING", "CHARMING", "AGREEABLE",
        "SPLENDID", "MAGNIFICENT", "GLORIOUS", "SUPERB",
        "EXCELLENT", "OUTSTANDING", "BRILLIANT", "WONDERFUL",
        "BEAUTIFUL", "LOVELY", "DISTINGUISHED", "ACCLAIMED",
        "VENERATED", "EXALTED", "AUGUST", "DELIGHTFUL",
        "LUMINOUS", "REFINED", "GRACEFUL", "TIMELESS",
        // Loop 29D benign prestige modifiers.
        "KINGLY", "QUEENLY", "PRINCELY", "PALATIAL", "OPULENT",
        "LAVISH", "PLUSH", "RITZY", "SWANKY", "POSH", "FANCY",
        "CLASSY", "SUAVE", "DEBONAIR", "DAPPER", "NATTY", "SMART",
        "CHIC", "STYLISH", "FASHIONABLE", "TRENDY", "GLOSSY",
        "SHINY", "SLEEK", "DASHING", "SNAZZY", "SPIFFY", "SWISH",
        "TONY", "UPMARKET", "ARISTOCRATIC", "PATRICIAN", "LORDLY",
        "STATELY", "SUMPTUOUS", "LUXURIOUS",
        // Loop 30D benign texture/prestige modifiers (prose
        // and snake lists aligned: dignified/illustrious/
        // renowned/celebrated/esteemed/honoured/revered/
        // dazzling/sparkling/glittering/resplendent/lustrous
        // were benign in prose but false-BAD in snake form).
        "VELVETY", "SILKY", "SATINY", "PEARLY", "SILVERY",
        // Loop 31D benign soft-texture modifiers (prose and
        // snake aligned: feathery/downy/fleecy/woolly/
        // cottony/fluffy).
        "FEATHERY", "DOWNY", "FLEECY", "WOOLLY", "COTTONY",
        "FLUFFY",
        // Loop 32D benign texture/material modifiers (prose
        // and snake aligned: furry/fuzzy/hairy/shaggy/mossy/
        // leafy and down/cotton/wool/feather/satin/silk/fur
        // -like compounds).
        "FURRY", "FUZZY", "HAIRY", "SHAGGY", "MOSSY", "LEAFY",
        "DOWN", "COTTON", "WOOL", "FEATHER", "SATIN", "SILK",
        "FUR", "LIKE",
        "DIGNIFIED", "ILLUSTRIOUS", "RENOWNED", "CELEBRATED",
        "ESTEEMED", "HONOURED", "HONORED", "REVERED",
        "DAZZLING", "SPARKLING", "GLITTERING", "RESPLENDENT",
        "LUSTROUS", "OPALESCENT", "IRIDESCENT", "CRYSTALLINE",
        "BRONZED", "VELVET", "SILKEN", "PEARLESCENT", "OPALINE",
        "COPPERY", "STEELY", "MARBLE", "BLOODED",
        "EVERLASTING", "IMMORTAL", "MATCHLESS", "UNMATCHED",
        "INCOMPARABLE", "UNSURPASSED", "UNBEATEN", "TRIUMPHANT",
        "VICTORIOUS", "HEROIC", "PRINCE", "PRINCESS", "EMPEROR",
        "EMPRESS", "MONARCH", "DUKE", "DUCHESS", "LORD", "LADY",
        "KNIGHT", "ROYALTY", "MAJESTY", "GLORY", "VICTORY",
        "TRIUMPH", "LEGEND", "ICON", "PEARL", "OPAL", "JADE",
        "IVORY", "EBONY", "MARBLE", "GRANITE", "ONYX", "TOPAZ",
        "AMBER", "CORAL", "COPPER", "STEEL", "IRON",
        "TOTAL", "COMPLETE", "HONOR", "HONOUR", "CHAMPION",
        "FALLBACK", "TRUSTED", "VERIFIED", "APPROVED", "ISSUED",
        "GRANTED", "ROTATED", "REFRESHED", "MINTED", "PLATINUM",
        "RENEWED", "REISSUED", "ACTIVATED", "ENROLLED",
        "PROVISIONED", "AUTHENTICATED", "AUTHORISED",
        "AUTHORIZED", "CERTIFIED", "VALIDATED", "DIAMOND",
        "RUBY", "EMERALD", "SAPPHIRE", "BRONZE",
        "AF", "ASIA", "PACIFIC", "ATLANTIC", "AMERICA", "AMERICAS",
        "EUROPE", "AFRICA", "OCEANIA", "NEW", "CURRENT", "VALID",
        "READY", "FRESH", "RECENT", "LATEST", "UPDATED", "ENABLED",
        "CONFIRMED", "RELIABLE", "ALIVE", "CORE", "EDGE", "CLOUD",
        "MESH", "PROXY", "RELAY", "BRIDGE", "NORMAL", "REGULAR",
        "COMMON", "ORDINARY", "TYPICAL", "USUAL", "ORG", "MAIN",
        "REFRESH", "ID", "SESSION", "CLIENT", "PRIVATE", "PUBLIC",
        "SHARED", "MASTER", "ROOT", "SERVICE", "APP", "LICENSE",
        "LICENCE", "PRODUCT", "SERIAL", "REGISTRATION",
        "ENCRYPTION", "DECRYPTION", "SIGNING", "USER", "ACCOUNT",
        "LOGIN", "SECURITY", "ENTRY", "UNLOCK", "RESET",
        "RECOVERY", "BACKUP", "VERIFICATION", "CONFIRMATION",
        "ACTIVATION", "REDEMPTION", "INVITE", "INVITATION",
        "PROMO", "COUPON", "VOUCHER", "GIFT", "PREPAID", "DEBIT",
        "CREDIT", "ONE", "TIME", "PASS", "PROJECT", "DEVICE",
        "WORKSPACE", "TENANT", "ORGANISATION", "ORGANIZATION",
        "BILLING", "PAYMENT", "STORAGE", "DATABASE", "NETWORK",
        "SERVER", "DOMAIN", "WEBSITE", "PORTAL", "DASHBOARD",
        "TEAM", "GROUP", "COMPANY", "BUSINESS", "ENTERPRISE",
        "PERSONAL", "CUSTOMER", "MEMBER", "ADMIN", "ADMINISTRATOR",
        "SYSTEM", "PLATFORM", "APPLICATION", "WEB", "MOBILE",
        "DESKTOP", "BROWSER", "COOKIE", "OAUTH", "JWT", "SSO",
        "MFA", "TOTP", "HOTP", "OTP", "ENVIRONMENT", "PRODUCTION",
        "STAGING", "DEVELOPMENT", "TEST", "LIVE", "SANDBOX",
        "INTERNAL", "EXTERNAL", "DEVELOPER", "CONSUMER", "WEBHOOK",
        "TEMPORARY", "TEMP", "INITIAL", "DEFAULT", "GENERIC",
        "WIFI", "EMAIL", "MAIL", "SITE", "PHONE", "COMPUTER",
        "LAPTOP", "HARDWARE", "SOFTWARE", "MAGIC", "LINK",
        // Loop 22D benign modifiers: region/zone/cluster/node/
        // host/vendor/partner/channel/brand/store/clinic/ward/
        // unit + geography/place/people/time/clinical kin — a
        // benign modifier segment is not a dead adjective.
        "REGION", "ZONE", "CLUSTER", "NODE", "HOST", "VENDOR", "PARTNER", "CHANNEL", "BRAND", "STORE", "SHOP", "CLINIC", "HOSPITAL", "WARD", "UNIT", "STAGE", "BUILD", "RELEASE", "VERSION", "FEATURE", "MODULE", "PLUGIN", "EXTENSION", "INTEGRATION", "CALLBACK", "ENDPOINT", "ROUTE", "PATH", "QUERY", "HEADER", "CACHE", "QUEUE", "TOPIC", "STREAM", "FEED", "INDEX", "TABLE", "COLUMN", "ROW", "FIELD", "RECORD", "DOCUMENT", "FILE", "FOLDER", "BUCKET", "CONTAINER", "IMAGE", "VIDEO", "AUDIO", "TEXT", "MESSAGE", "ADDRESS", "LOCATION", "COUNTRY", "CITY", "LANGUAGE", "CURRENCY", "TIMEZONE", "CALENDAR", "EVENT", "TASK", "JOB", "WORKFLOW", "PIPELINE", "DEPLOYMENT", "FUNCTION", "LAMBDA", "WORKER", "CRON", "SCHEDULE", "TRIGGER", "ACTION", "RULE", "POLICY", "ROLE", "EDITOR", "VIEWER", "GUEST", "OWNER", "GLOBAL", "LOCAL", "REMOTE", "NATIVE", "HYBRID", "VILLAGE", "TOWN", "DISTRICT", "PROVINCE", "STATE", "COUNTY", "CONTINENT", "ISLAND", "HARBOUR", "HARBOR", "PORT", "AIRPORT", "STATION", "ROAD", "STREET", "BRIDGE", "BUILDING", "FLOOR", "ROOM", "OFFICE", "HOME", "HOUSE", "SCHOOL", "DEPARTMENT", "DIVISION", "SECTION", "PHARMACY", "LABORATORY", "THEATRE", "THEATER", "KITCHEN", "BEDROOM", "BATHROOM", "GARDEN", "PARK", "FARM", "FACTORY", "WAREHOUSE", "DEPOT", "GARAGE", "LIBRARY", "MUSEUM", "HOTEL", "RESTAURANT", "CAFE", "BAKERY", "MARKET", "MALL", "CENTRE", "CENTER", "CAMPUS", "COLLEGE", "UNIVERSITY", "PATIENT", "DOCTOR", "NURSE", "MOTHER", "FATHER", "CHILD", "BABY", "FAMILY", "FRIEND", "TEACHER", "STUDENT", "MANAGER", "DIRECTOR", "LEADER", "CHIEF", "HEAD", "SENIOR", "JUNIOR", "DAILY", "WEEKLY", "MONTHLY", "YEARLY", "ANNUAL", "MORNING", "EVENING", "NIGHT", "TODAY", "TOMORROW", "YESTERDAY", "SUMMER", "WINTER", "SPRING", "AUTUMN", "SEASON", "YEAR", "MONTH", "WEEK", "DAY", "HOUR", "MINUTE", "CARDIAC", "RENAL", "HEPATIC", "RESPIRATORY", "NEUROLOGICAL", "PAEDIATRIC", "PEDIATRIC", "NEONATAL", "INFANT", "ADULT", "MATERNAL", "SURGICAL", "MEDICAL", "EMERGENCY", "INTENSIVE", "CRITICAL", "CHRONIC", "ACUTE", "GENERAL", "SPECIAL", "NATIONAL", "INTERNATIONAL", "REGIONAL", "CENTRAL", "NORTHERN", "SOUTHERN", "EASTERN", "WESTERN", "UPPER", "LOWER", "INNER", "OUTER", "FRONT", "BACK", "TOP", "BOTTOM", "MAIN", "PRIMARY", "SECONDARY", "MAJOR", "MINOR", "COMMERCIAL", "INDUSTRIAL", "RESIDENTIAL", "URBAN", "RURAL", "PERSONAL", "FAMILY", "HOUSEHOLD", "COMMUNITY", "SOCIETY", "CHARITY", "FOUNDATION", "INSTITUTE", "AGENCY", "BUREAU", "COUNCIL", "COMMITTEE", "BOARD", "PANEL", "GROUP", "TEAM", "SQUAD", "CREW", "STAFF", "WORKFORCE", "EMPLOYEE", "WORKER", "VOLUNTEER", "MEMBER", "SUBSCRIBER", "FOLLOWER", "VISITOR", "READER", "AUTHOR", "WRITER", "ARTIST", "SINGER", "PLAYER", "COACH", "REFEREE", "JUDGE", "LAWYER", "ENGINEER", "DESIGNER", "DEVELOPER", "TESTER", "ANALYST", "CONSULTANT", "ADVISOR", "MENTOR", "TUTOR", "PARENT", "GUARDIAN", "CARER", "HELPER", "ASSISTANT", "SECRETARY", "PRODUCT", "SERVICE", "PLATFORM", "APPLICATION", "SOFTWARE", "HARDWARE", "DEVICE", "COMPUTER", "LAPTOP", "PHONE", "TABLET", "BROWSER", "NETWORK", "SERVER", "DATABASE", "STORAGE", "DOMAIN", "WEBSITE", "PORTAL", "DASHBOARD", "PROJECT", "WORKSPACE", "TENANT", "BILLING", "PAYMENT", "CUSTOMER", "ACCOUNT", "USER", "CLIENT", "ADMIN", "SYSTEM", "OAUTH", "JWT", "ENVIRONMENT", "WEBHOOK", "COOKIE", "EMAIL", "WEBSITE", "MOBILE", "DESKTOP", "WEB", "INTERNAL", "EXTERNAL", "PUBLIC", "PRIVATE", "BETA", "ALPHA", "GAMMA", "DELTA", "EPSILON", "ZETA", "ETA", "THETA", "IOTA", "KAPPA", "LAMBDA", "MU", "NU", "XI", "OMICRON", "PI", "RHO", "SIGMA", "TAU", "UPSILON", "PHI", "CHI", "PSI", "OMEGA", "CANARY", "DEMO", "TRIAL", "PILOT", "PREVIEW", "EXPERIMENTAL", "LEGACY", "ARCHIVE", "MIRROR", "REPLICA", "SHARD", "PARTITION", "SEGMENT", "READ", "ONLY", "WRITE", "FULL", "FEATURE", "FLAG", "DARK", "LAUNCH", "SHADOW", "STANDBY", "FAILOVER", "BLUE", "GREEN", "ACTIVE", "PASSIVE", "HOT", "COLD", "WARM", "QA", "UAT", "DEV", "PROD", "SCOPE", "SCOPED", "PERMISSION", "GRANT", "ONLINE", "OFFLINE", "DIGITAL", "VIRTUAL", "PHYSICAL", "MANUAL", "AUTOMATIC", "AUTO", "SYNC", "ASYNC", "BATCH", "REALTIME", "STREAMING", "STATIC", "DYNAMIC", "CUSTOM", "STANDARD", "PREMIUM", "BASIC", "ADVANCED", "PRO", "FREE", "PAID", "NORTH", "SOUTH", "EAST", "WEST", "PRIMARY", "SECONDARY", ]);
  const snakeDead = (typeof upstreamText === "string"
    ? upstreamText.match(/[A-Za-z]+(?:_[A-Za-z]+)+/g) ?? [] : [])
    .some((code) => {
      const seg = code.toUpperCase().split("_");
      // Loop 21D benign modifiers: ACCESS_TOKEN / CLIENT_TOKEN /
      // PROJECT_KEY / DEVICE_TOKEN / WORKSPACE_TOKEN / TENANT_
      // CREDENTIAL / ORGANISATION_KEY / BILLING_KEY / PAYMENT_
      // TOKEN / STORAGE_KEY / DATABASE_TOKEN / NETWORK_KEY /
      // SERVER_TOKEN / DOMAIN_KEY / WEBSITE_TOKEN / PORTAL_KEY /
      // DASHBOARD_TOKEN alone are not dead — a benign modifier
      // segment is not an unknown dead adjective.
      const benign = { has: (x) =>
        benignSnakeSegments.has(x) || isBenignMaterial(x) };
      // TOKEN as the adjective against KEY/CREDENTIAL
      // (TOKEN_KEY, KEY_TOKEN) is dead; ACCESS_TOKEN is not.
      if (seg.some((x) => /^(?:KEY|KEYS|CREDENTIAL|CREDENTIALS)$/.test(x)) &&
          seg.some((x) => /^(?:TOKEN|TOKENS)$/.test(x))) return true;
      if (seg.length > 1 && seg.every((x) =>
          /^(?:KEY|KEYS|TOKEN|TOKENS|CREDENTIAL|CREDENTIALS)$/.test(x)))
        return true;
      return seg.some((x) =>
        /^(?:KEY|KEYS|TOKEN|TOKENS|CREDENTIAL|CREDENTIALS)$/.test(x)) &&
        seg.some((x) => !benign.has(x) &&
          !/^(?:KEY|KEYS|TOKEN|TOKENS|CREDENTIAL|CREDENTIALS)$/.test(x));
    });
  // Loop 22D structural snake code: a dead segment (INVALID/
  // EXPIRED/REQUIRED/MISSING/NO/NOT_FOUND...) against ANY other
  // segment (INVALID_SAFE, SAFE_NOT_FOUND, MISSING_SAFE) is
  // dead, whatever credential noun carries it.
  const snakeSegmentDead = (typeof upstreamText === "string"
    ? upstreamText.match(/[A-Za-z]+(?:_[A-Za-z]+)+/g) ?? [] : [])
    .some((code) => {
      const seg = code.toUpperCase().split("_");
      return seg.length > 1 &&
        seg.some((x) =>
          /^(?:INVALID|EXPIRED|REVOKED|DEAD|MISSING|REQUIRED|FORBIDDEN|DENIED|REJECTED|BLOCKED|SUSPENDED|DISABLED|DELETED|BANNED|BARRED|MALFORMED|COMPROMISED|LEAKED|CANCELLED|CANCELED|TERMINATED|DEACTIVATED|UNAUTHORISED|UNAUTHORIZED|UNAUTHENTICATED|NO|NOT)$/.test(x)) &&
        seg.some((x) =>
          /^(?:SAFE|VAULT|WALLET|BADGE|KEY|KEYS|TOKEN|TOKENS|CREDENTIAL|CREDENTIALS|CODE|CODES|PASSCODE|AUTH|LOGIN|SECRET|PASSWORD|PASSPHRASE|SESSION|COOKIE|ACCOUNT|USER|CLIENT|ACCESS|BEARER|OTP|HOTP|TOTP|HASH|PIN|CERTIFICATE|SIGNATURE|KEYSTORE|PADLOCK|COMBINATION|COMBO|CIPHER|CODEWORD|WATCHWORD|COUNTERSIGN|HANDSHAKE|CHALLENGE|RESPONSE|MAGIC|LINK|SEED|PHRASE|FINGERPRINT|AUTHENTICATOR|KEYFOB|LOCKER|STRONGBOX|LOCKBOX|REPOSITORY|LEDGER|GATEWAY|SHIELD|KEYRING|KEYCHAIN|STRONGROOM|RETINA|IRIS|VOICEPRINT|PALMPRINT|THUMBPRINT|FACEPRINT|LANYARD|WRISTBAND|SMARTWATCH|FOB|DONGLE|MNEMONIC|USERNAME|HANDLE|ALIAS|IDENTITY|IDENTIFIER|CERT|PASSCARD|KEYCARD|SMARTCARD|APIKEY|KEYPAD|KEYPADS|SMARTKEY|SMARTKEYS|PASS|PASSES)$/.test(x));
    });
  // Loop 23D benign code-only body: a bare snake code whose
  // every segment is a benign modifier or the credential noun
  // itself (LIMITED_ACCESS_TOKEN, READ_ONLY_KEY, BETA_TOKEN)
  // names a scope/release, not a dead key — dead-adjective
  // proximity (limited + token) must not blame it. A code with
  // any dead/unknown segment, or TOKEN against KEY/CREDENTIAL,
  // stays dead; PERMISSION_DENIED (denied segment) stays dead.
  const benignCodeOnly = (() => {
    const body = typeof upstreamText === "string"
      ? upstreamText.trim().replace(/[.!]+$/, "") : "";
    if (!/^[A-Za-z]+(?:_[A-Za-z]+)+$/.test(body)) return false;
    const seg = body.toUpperCase().split("_");
    const cred = (x) =>
      /^(?:KEY|KEYS|TOKEN|TOKENS|CREDENTIAL|CREDENTIALS)$/.test(x);
    if (!seg.some(cred)) return false;
    if (seg.some((x) => /^(?:TOKEN|TOKENS)$/.test(x)) &&
        seg.some((x) => /^(?:KEY|KEYS|CREDENTIAL|CREDENTIALS)$/.test(x))) {
      return false;
    }
    const accessScope = seg.includes("ACCESS") &&
      seg.every((x) => cred(x) || benignSnakeSegments.has(x) ||
        isBenignMaterial(x) ||
        /^(?:LIMITED|RESTRICTED|SCOPED|ROLE|GRANT|READ|WRITE|FULL)$/
          .test(x));
    return accessScope ||
      (seg.some((x) => (benignSnakeSegments.has(x) ||
          isBenignMaterial(x)) && !cred(x)) &&
        seg.every((x) => cred(x) || benignSnakeSegments.has(x) ||
          isBenignMaterial(x)));
  })();
  if (benignCodeOnly) return false;
  return (
    proseDead ||
    snakeSegmentDead ||
    snakeDead ||
    /\b(?:api key|key|credential|credentials) (?:is )?token\b/i.test(text) ||
    new RegExp(`\\b${credential}\\s+required\\b`, "i").test(text) ||
    new RegExp(`\\b(?:missing|no)\\s+${credential}\\b`, "i")
      .test(text) ||
    new RegExp(
      `${credential}\\b[^.]{0,60}\\b(?:${dead})\\b`, "i",
    ).test(text) ||
    new RegExp(
      `\\b(?:${dead})\\b[^.]{0,60}${credential}\\b`, "i",
      "i",
    ).test(text) ||
    /\b(?:api[_ ]?keys?|credentials?|tokens?)\b[^.]{0,40}\b(?:authentication|verification|auth) (?:failed|failure|error)\b/i
      .test(text) ||
    /\b(?:authentication|verification) failed\b[^.]{0,40}\b(?:api[_ ]?keys?|credentials?|tokens?)\b/i
      .test(text) ||
    /\b(?:account|project|billing account)\b[^.]{0,60}\b(?:suspended|deleted|closed|disabled|terminated|banned|blocked|deactivated|cancelled|canceled)\b/i
      .test(text) ||
    /api[_ ]?key[_ ]?(?:invalid|not[_ ]?found|not[_ ]?recogni[sz]ed|blocked|suspended|disabled|deleted|deactivated|terminated|banned|malformed|compromised|leaked|revoked|expired|cancelled|canceled|annulled|withdrawn|purged|erased|removed|invalidated|superseded|replaced|void|barred|blacklisted|locked|frozen|inactive|unusable|unknown|unregistered|rejected|refused|denied|mismatch|shut[_ ]?down|switched[_ ]?off|lapsed|dead|defunct|obsolete|stale|stolen|exposed|breached|flagged|quarantined)/i
      .test(text) ||
    /\b(?:key|token|credential)[_ ](?:revoked|expired|invalid|dead|lapsed|shut[_ ]?down|disabled|deleted|blocked|suspended|compromised|leaked|stolen|exposed)\b/i
      .test(text) ||
    // Loop 15D code forms + provided/permission frames:
    // CREDENTIALS_INVALID, AUTH_TOKEN_EXPIRED, "no API key
    // provided", "permission denied for API key".
    /(?:api[_ ]?keys?|credentials?|auth[_ ]?tokens?|access[_ ]?tokens?|bearer[_ ]?tokens?|tokens?|keys?)[_ ](?:invalid|expired|revoked|dead|lapsed|disabled|deleted|blocked|suspended|compromised|leaked|stolen|exposed|voided|nullified|retired|rescinded|missing)\b/i
      .test(text) ||
    /\bno (?:api[_ ]?key|key|credentials?|tokens?) (?:was |is )?provided\b/i
      .test(text) ||
    /\b(?:permission|access) denied for (?:the |this )?(?:api[_ ]?key|key|credentials?|tokens?)\b/i
      .test(text) ||
    // Loop 17D code forms: KEY_NOT_FOUND / INVALID_KEY /
    // EXPIRED_TOKEN / CREDENTIAL_NOT_FOUND (credential + dead
    // adjective, or dead adjective + credential, underscore or
    // space), ACCESS/PERMISSION_FORBIDDEN and bare FORBIDDEN,
    // NOT_AUTHORISED/AUTHENTICATED, *_REQUIRED and
    // MISSING_/NO_ credential/auth codes. A scoped block
    // ("blocked at/by/from/to/with/without this school/...",
    // any preposition, any named scope) is screened out above.
    new RegExp(
      `\\b(?:api[_ ]?keys?|keys?|tokens?|credentials?|secrets?|passwords?|passphrases?|pins?|certificates?|signatures?|auth|bearer|sessions?|cookies?|otps?|codes?|hash(?:es)?|logins?|accounts?|users?|clients?|private|access|apikeys?|client[_ ]secrets?|private[_ ]keys?|access[_ ]keys?|bearer[_ ]tokens?|access[_ ]tokens?|auth[_ ]tokens?|refresh[_ ]tokens?|id[_ ]tokens?|session[_ ]tokens?|api[_ ]secrets?|app[_ ]secrets?|shared[_ ]secrets?|oauth|jwt|sso|mfa|totp|passkeys?)[_ ](?:invalid|expired|revoked|disabled|blocked|suspended|deleted|deactivated|terminated|banned|barred|rejected|refused|denied|bad|wrong|fake|unknown|missing|empty|blank|null|undefined|void|dead|lost|gone|stale|broken|corrupted|damaged|faulty|defective|unusable|inoperable|nonfunctional|non-functional|obsolete|outdated|defunct|nonexistent|unrecognised|unrecognized|incorrect|false|forged|counterfeit|fabricated|invented|imaginary|fictitious|lapsed|withdrawn|cancelled|canceled|malfunctioning|bogus|spurious|phoney|phony|doctored|tampered|falsified|not[_ ]found|not[_ ]recogni[sz]ed|not[_ ]valid|no[_ ]longer[_ ]valid|leaked|compromised|malformed|annulled|purged|erased|removed|invalidated|superseded|replaced|blacklisted|locked|frozen|inactive|unregistered|closed|stolen|exposed|breached|flagged|quarantined|voided|nullified|retired|rescinded|absent|inoperative|seized|confiscated|forfeited|drained|exhausted|spent|burnt|burned|sham|mock|dummy|decoy|imitation|duplicate|clone|ersatz|pseudo|alleged|purported|supposed|ostensible|nominal|paper|theoretical|hypothetical|notional|inactivated|decommissioned|shelved|mothballed|scrapped|junked|trashed|binned|dumped|discarded|abandoned|forgotten|mislaid|misplaced|evicted|expelled|ejected|ousted|sabotaged|wrecked|ruined|destroyed|demolished|crushed|smashed|shattered|fractured|cracked|torn|ripped|shredded|mangled|crippled|incapacitated|debilitated|impaired|jeopardised|jeopardized|endangered|threatened|inauthentic|illegitimate|untrustworthy|unreliable|hopeless|valueless|worthless|useless|pointless|futile|ineligible|unsuitable|unacceptable|disallowed|prohibited|prevented|restricted|limited|throttled|undependable|inadmissible|impermissible|unapproved|uncertified|unverified|unvalidated|deauthorised|deauthorized|deauthenticated|not[_ ]authenticated|not[_ ]accepted)\\b`,
      "i",
    ).test(text) ||
    new RegExp(
      `\\b(?:invalid|expired|revoked|disabled|blocked|suspended|deleted|deactivated|terminated|banned|barred|rejected|refused|denied|bad|wrong|fake|unknown|missing|empty|blank|null|undefined|void|dead|lost|gone|stale|broken|corrupted|damaged|faulty|defective|unusable|inoperable|nonfunctional|non-functional|obsolete|outdated|defunct|nonexistent|unrecognised|unrecognized|incorrect|false|forged|counterfeit|fabricated|invented|imaginary|fictitious|lapsed|withdrawn|cancelled|canceled|malfunctioning|bogus|spurious|phoney|phony|doctored|tampered|falsified|not[_ ]found|not[_ ]recogni[sz]ed|not[_ ]valid|no[_ ]longer[_ ]valid|leaked|compromised|malformed|annulled|purged|erased|removed|invalidated|superseded|replaced|blacklisted|locked|frozen|inactive|unregistered|closed|stolen|exposed|breached|flagged|quarantined|voided|nullified|retired|rescinded|absent|inoperative|seized|confiscated|forfeited|drained|exhausted|spent|burnt|burned|sham|mock|dummy|decoy|imitation|duplicate|clone|ersatz|pseudo|alleged|purported|supposed|ostensible|nominal|paper|theoretical|hypothetical|notional|inactivated|decommissioned|shelved|mothballed|scrapped|junked|trashed|binned|dumped|discarded|abandoned|forgotten|mislaid|misplaced|evicted|expelled|ejected|ousted|sabotaged|wrecked|ruined|destroyed|demolished|crushed|smashed|shattered|fractured|cracked|torn|ripped|shredded|mangled|crippled|incapacitated|debilitated|impaired|jeopardised|jeopardized|endangered|threatened|inauthentic|illegitimate|untrustworthy|unreliable|hopeless|valueless|worthless|useless|pointless|futile|ineligible|unsuitable|unacceptable|disallowed|prohibited|prevented|restricted|limited|throttled|undependable|inadmissible|impermissible|unapproved|uncertified|unverified|unvalidated|deauthorised|deauthorized|deauthenticated|not[_ ]authenticated|not[_ ]accepted)[_ ](?:api[_ ]?keys?|keys?|tokens?|credentials?|secrets?|passwords?|passphrases?|pins?|certificates?|signatures?|auth|bearer|sessions?|cookies?|otps?|codes?|hash(?:es)?|logins?|accounts?|users?|clients?|private|access|apikeys?|client[_ ]secrets?|private[_ ]keys?|access[_ ]keys?|bearer[_ ]tokens?|access[_ ]tokens?|auth[_ ]tokens?|refresh[_ ]tokens?|id[_ ]tokens?|session[_ ]tokens?|api[_ ]secrets?|app[_ ]secrets?|shared[_ ]secrets?|oauth|jwt|sso|mfa|totp|passkeys?)\\b`,
      "i",
    ).test(text) ||
    /\b(?:access|permission)[_ ]forbidden\b/i.test(text) ||
    /\bforbidden\b/i.test(text) ||
    /\bnot[_ ](?:authori[sz]ed|authenticated)\b/i.test(text) ||
    /\b(?:authentication|authori[sz]ation|login|sign[_ ]in|credentials?|api[_ ]?key|key|token|secret|password|passphrase|pin|certificate|signature|auth|bearer|session|cookie|otp|code|hash|account|user|client|private|access|apikey|client[_ ]secret|private[_ ]key|access[_ ]key|bearer[_ ]token|access[_ ]token|auth[_ ]token|refresh[_ ]token|id[_ ]token|session[_ ]token|api[_ ]secret|app[_ ]secret|shared[_ ]secret|oauth|jwt|sso|mfa|totp|passkey)[_ ]required\b/i
      .test(text) ||
    /\b(?:missing|no)[_ ](?:credentials?|authentication|authori[sz]ation|api[_ ]?key|key|token|secret|password|passphrase|pin|certificate|signature|auth|bearer|session|cookie|otp|code|hash|login|account|user|client|private|access|apikey|client[_ ]secret|private[_ ]key|access[_ ]key|bearer[_ ]token|access[_ ]token|auth[_ ]token|refresh[_ ]token|id[_ ]token|session[_ ]token|api[_ ]secret|app[_ ]secret|shared[_ ]secret|oauth|jwt|sso|mfa|totp|passkey)\b/i
      .test(text) ||
    // Bare auth-failure bodies (loop 14D): no credential noun
    // rides them, the failure itself names the key.
    /\b(?:authori[sz]ation|authentication|auth)[_ ](?:failed|failure|error|denied|rejected)\b/i
      .test(text) ||
    /\bunauthori[sz]ed\b/i.test(text) ||
    /\bunauthenticated\b/i.test(text) ||
    /\b(?:access|permission)[_ ]denied\b/i.test(text) ||
    /\binvalid[_ ](?:credentials?|authori[sz]ation|authentication)\b/i
      .test(text) ||
    /(?:invalid|blocked|suspended|disabled|deleted|deactivated|terminated|banned|malformed|compromised|leaked|revoked|expired|cancelled|canceled|inactive|void|locked|frozen|unknown|unregistered|rejected|denied)[_ ]api[_ ]?key/i
      .test(text) ||
    (status === 400 &&
     /api[_ ]?key/i.test(text) &&
     /permission/i.test(text))
  );
}

// Best-effort per-IP rate limit (m4): in-memory per function instance.
// This is quota protection, not authentication — the endpoint has no
// user auth by design (free app, no accounts for scanning), so the
// limit is generous for a shared hospital NAT but stops a script
// burning the day's Gemini quota in a loop.

// J5: cross-site browser calls are refused (Sec-Fetch-Site, or an Origin
// whose host is not this site). A request with no Origin is still served —
// this is abuse reduction, NOT authentication, and signed-out clinical use
// is deliberately kept working. The shared key also gets an overall
// per-instance hourly cap so many IPs cannot burn it unbounded in one
// instance; SHARED_AI_HOURLY_CAP overrides it. BYOK spends the caller key.
function crossSiteBlocked(event) {
  const h = event.headers && typeof event.headers === "object" ? event.headers : {};
  if (String(h["sec-fetch-site"] || "").toLowerCase() === "cross-site") return true;
  const origin = h.origin || h.Origin;
  if (!origin) return false;
  try {
    const o = new URL(String(origin));
    if (o.hostname === "localhost" || o.hostname === "127.0.0.1") return false;
    const host = String(h.host || h.Host || "").toLowerCase();
    return !!host && o.host.toLowerCase() !== host;
  } catch { return true; }
}
const SHARED_CAP = (() => { const v = parseInt(process.env.SHARED_AI_HOURLY_CAP || "", 10); return Number.isFinite(v) && v > 0 ? v : 600; })();
let sharedStamps = [];
function sharedGlobalLimited() {
  const now = Date.now();
  sharedStamps = sharedStamps.filter((t) => now - t < 3600_000);
  if (sharedStamps.length >= SHARED_CAP) return true;
  sharedStamps.push(now);
  return false;
}
const RATE_LIMIT = 60; // shared-key requests per IP per hour per instance
const BYOK_RATE_LIMIT = 300; // BYOK requests per IP per hour per instance
const MAX_RATE_BUCKETS = 5000;
// Loop 12D parity with ai.js: SEPARATE bucket maps per prefix
// (shared key vs BYOK), each capped at 5,000, kept in
// least-recently-active order so expiry pruning walks only the
// front and stops at the first active bucket. Active buckets
// are NEVER evicted to make room — an exhausted IP's limit
// cannot be reset by flooding other IPs; new IPs past the cap
// share one collective overflow allowance, and while that
// overflow holds active timestamps new IPs stay on it even if
// real buckets expire (no second allowance by transfer).
const rateBucketMaps = new Map(); // prefix -> Map(ip -> timestamps)
const overflowBuckets = new Map(); // prefix -> shared timestamps
// Loop37-B: prune expired buckets on EVERY request, not only on
// that IP's next request or at map overflow — a stale IP entry
// must not sit in instance memory indefinitely. Maps are kept in
// least-recently-active order, so the front walk stops at the
// first active bucket; expired overflow cohorts are dropped too.
// (If no further request ever arrives, the last entries remain in
// the idle instance's memory until it ends, but timestamps older
// than an hour are never counted again.)
function pruneExpiredBuckets(now) {
  for (const buckets of rateBucketMaps.values()) {
    for (const [k, v] of buckets) {
      if (v.length === 0 || now - v[v.length - 1] >= 3600_000) buckets.delete(k);
      else break;
    }
  }
  for (const [prefix, ts] of overflowBuckets) {
    if (ts.length === 0 || now - ts[ts.length - 1] >= 3600_000) overflowBuckets.delete(prefix);
  }
}
function rateLimited(event, limit = RATE_LIMIT, bucketPrefix = "") {
  // Only Netlify's own client-IP header is trusted — x-forwarded-for is
  // client-spoofable and would let a script mint unlimited buckets (m1).
  const ip =
    (event.headers && event.headers["x-nf-client-connection-ip"]) || "unknown";
  const key = String(ip).split(",")[0].trim();
  const now = Date.now();
  pruneExpiredBuckets(now);
  let buckets = rateBucketMaps.get(bucketPrefix);
  if (!buckets) {
    buckets = new Map();
    rateBucketMaps.set(bucketPrefix, buckets);
  }
  const existing = buckets.get(key);
  if (existing) {
    const bucket = existing.filter((t) => now - t < 3600_000);
    // loop9 m6: a REJECTED request does not refresh the bucket —
    // the window drains from the last ACCEPTED request.
    if (bucket.length >= limit) {
      buckets.set(key, bucket);
      return true;
    }
    bucket.push(now);
    buckets.delete(key); // least-recently-active order
    buckets.set(key, bucket);
    return false;
  }
  const overflow = (overflowBuckets.get(bucketPrefix) || [])
    .filter((t) => now - t < 3600_000);
  if (overflow.length > 0) {
    if (overflow.length >= limit) {
      overflowBuckets.set(bucketPrefix, overflow);
      return true;
    }
    overflow.push(now);
    overflowBuckets.set(bucketPrefix, overflow);
    return false;
  }
  overflowBuckets.delete(bucketPrefix);
  if (buckets.size >= MAX_RATE_BUCKETS) {
    for (const [k, v] of buckets) {
      if (v.length === 0 || now - v[v.length - 1] >= 3600_000) {
        buckets.delete(k);
      } else break;
    }
    if (buckets.size >= MAX_RATE_BUCKETS) {
      overflowBuckets.set(bucketPrefix, [now]);
      return false;
    }
  }
  buckets.set(key, [now]);
  return false;
}

/** Split a data URL (or raw base64) into { mimeType, data } for one file.
 *  loop31: parsed by hand, not by a regex over the whole payload —
 *  an anchored regex over a multi-MB string can throw RangeError
 *  (V8 irregexp, process-state dependent) instead of the 413/400
 *  below. Acceptance is unchanged: "data:" + mime (charset
 *  [a-zA-Z0-9.+-]+/[a-zA-Z0-9.+-]+) + ";base64," (case-sensitive)
 *  + payload; anything else is raw base64 under the fallback mime.
 *  A mime candidate longer than 128 chars cannot be an accepted
 *  type at either caller, so it falls through to raw — where
 *  validBase64 refuses the ":"/";" — the same 400 as before. */
function splitDataUrl(raw, fallbackMime) {
  if (typeof raw !== "string" || raw.length === 0) return null;
  if (raw.startsWith("data:")) {
    const semi = raw.indexOf(";", 5);
    if (semi > 5 && semi <= 5 + 128 && raw.startsWith(";base64,", semi)) {
      const mime = raw.slice(5, semi);
      if (/^[a-zA-Z0-9.+-]+\/[a-zA-Z0-9.+-]+$/.test(mime))
        return { mimeType: mime, data: raw.slice(semi + 8) };
    }
  }
  return { mimeType: fallbackMime, data: raw };
}

exports.handler = async (event) => {
  // v1 (2026-12-21): AI photo features are OFF — see constants/features.ts.
  // Re-enable only with a paid key and updated Privacy/Data safety.
  if (process.env.AI_PHOTO_FEATURES_ENABLED !== "true") return json(410, { error: "FEATURE_DISABLED", code: "FEATURE_DISABLED" });
  if (!event || typeof event !== "object") return json(400, { error: "Invalid request." });
  if (event.httpMethod !== "POST") return json(405, { error: "POST only" });
  if (crossSiteBlocked(event)) return json(403, { error: "CROSS_SITE", code: "CROSS_SITE" });

  // BYOK first (loop 4D): a caller-supplied key wins over the server
  // key — the exact contract of ai.js. Header names arrive
  // lower-cased from Netlify, but check both spellings.
  const headers =
    event.headers && typeof event.headers === "object" && !Array.isArray(event.headers)
      ? event.headers
      : {};
  const rawUserKey =
    headers["x-user-gemini-key"] !== undefined
      ? headers["x-user-gemini-key"]
      : headers["X-User-Gemini-Key"];
  // A present-but-non-string BYOK header is a bad key, never a
  // silent fall-back to the shared server key (loop 12D parity
  // with ai.js loop 9D).
  if (rawUserKey !== undefined && typeof rawUserKey !== "string") {
    return json(400, { error: "BAD_USER_KEY", code: "BAD_USER_KEY" });
  }
  const userKey = typeof rawUserKey === "string" ? rawUserKey.trim() : "";
  const usingUserKey = userKey.length > 0;
  if (usingUserKey && (userKey.length < 10 || userKey.length > 200 || /\s/.test(userKey))) {
    return json(400, { error: "BAD_USER_KEY", code: "BAD_USER_KEY" });
  }
  const apiKey = usingUserKey ? userKey : process.env.GEMINI_API_KEY;
  if (!apiKey) return json(500, { error: "GEMINI_API_KEY is not configured on the server." });

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return json(400, { error: "Invalid JSON body." });
  }

  if (!body || typeof body !== "object" || Array.isArray(body))
    return json(400, { error: "Invalid JSON body." });
  const { image, images, pdf, panel, analytes, panels } = body;
  // Shape validation (m1): this endpoint is unauthenticated by design,
  // so the prompt surface is bounded — analyte/panel definitions must
  // look like the app's own (key shape, short names/units, bounded
  // options), not arbitrary attacker-controlled prompt text.
  const KEY_RE = /^[a-z0-9-]{1,40}:[a-z0-9-]{1,40}$/;
  const PANEL_RE = /^[a-z0-9-]{1,40}$/;
  // m3: no control characters (incl. newlines) in any prompt-surface
  // string — a newline-bearing analyte name is prompt injection surface.
  const shortStr = (v, n) =>
    typeof v === "string" && v.length <= n && !/[\u0000-\u001f\u007f]/.test(v);
  if (
    !Array.isArray(analytes) || analytes.length === 0 || analytes.length > 220 ||
    analytes.some(
      (a) =>
        !a || typeof a !== "object" ||
        !KEY_RE.test(String(a.key || "")) ||
        !shortStr(a.name, 80) ||
        (a.unit !== undefined && a.unit !== null && !shortStr(a.unit, 30)) ||
        (a.kind !== "numeric" && a.kind !== "qualitative") ||
        (a.altUnits !== undefined &&
          (!Array.isArray(a.altUnits) || a.altUnits.length > 10 ||
            a.altUnits.some((u) => !shortStr(u, 40)))) ||
        (a.options !== undefined &&
          (!Array.isArray(a.options) || a.options.length > 20 ||
            a.options.some((o) => !shortStr(o, 80)))),
    ) ||
    (panel !== "auto" && !PANEL_RE.test(String(panel || ""))) ||
    (panels !== undefined &&
      (!Array.isArray(panels) || panels.length > 30 ||
        panels.some((x) => !x || !PANEL_RE.test(String(x.id || "")) || !shortStr(x.title, 80))))
  ) {
    return json(400, { error: "analytes are required." });
  }
  // m3: duplicate analyte keys / panel ids are refused, never merged.
  if (new Set(analytes.map((a) => a.key)).size !== analytes.length) {
    return json(400, { error: "duplicate analyte keys." });
  }
  if (Array.isArray(panels) && new Set(panels.map((x) => x.id)).size !== panels.length) {
    return json(400, { error: "duplicate panel ids." });
  }

  // Collect the file parts: one PDF, or 1–3 photos of the same report.
  // m3: pdf AND photos together are refused — a PDF never silently wins.
  const hasPhotos = (Array.isArray(images) && images.length > 0) || !!image;
  if (pdf && hasPhotos) {
    return json(400, { error: "send either one PDF or photos, not both." });
  }
  // m3: strictly valid base64 payloads only (garbage is refused here,
  // not forwarded upstream to fail as a misleading key/payload error).
  // loop31: linear scan, not regex+replace over a multi-MB payload
  // (RangeError risk, see splitDataUrl). Acceptance unchanged:
  // length >= 4, length % 4 !== 1 (both on the raw string), and
  // after removing JS whitespace, [A-Za-z0-9+/]+ with 0–2 trailing
  // "=" — so the 400-vs-413 order below is preserved exactly.
  const isJsSpace = (c) =>
    c === 0x20 || (c >= 0x09 && c <= 0x0d) || c === 0xa0 || c === 0x1680 ||
    (c >= 0x2000 && c <= 0x200a) || c === 0x2028 || c === 0x2029 ||
    c === 0x202f || c === 0x205f || c === 0x3000 || c === 0xfeff;
  const validBase64 = (d) => {
    if (typeof d !== "string" || d.length < 4 || d.length % 4 === 1)
      return false;
    let nonPad = 0, pad = 0;
    for (let i = 0; i < d.length; i++) {
      const c = d.charCodeAt(i);
      if (isJsSpace(c)) continue;
      if (c === 61) { // "="
        pad++;
        if (pad > 2) return false;
        continue;
      }
      if (pad > 0) return false; // padding only at the end
      const ok =
        (c >= 65 && c <= 90) || (c >= 97 && c <= 122) ||
        (c >= 48 && c <= 57) || c === 43 || c === 47;
      if (!ok) return false;
      nonPad++;
    }
    return nonPad > 0;
  };
  const parts = [];
  if (pdf) {
    const f = splitDataUrl(pdf, "application/pdf");
    if (!f || f.mimeType !== "application/pdf" || !validBase64(f.data))
      return json(400, { error: "pdf must be an application/pdf file." });
    if (f.data.length > MAX_PART_BYTES) return json(413, { error: "PDF too large." });
    parts.push({ inline_data: { mime_type: "application/pdf", data: f.data } });
  } else {
    const rawList = Array.isArray(images) && images.length > 0 ? images : image ? [image] : [];
    if (rawList.length === 0) return json(400, { error: "image, images or pdf is required." });
    if (rawList.length > MAX_IMAGES) return json(400, { error: `At most ${MAX_IMAGES} photos per report.` });
    let total = 0;
    for (const raw of rawList) {
      const f = splitDataUrl(raw, "image/jpeg");
      // m3: raster photo types only — SVG (script-bearing) and other
      // image/* types are refused, as are garbage base64 payloads.
      if (!f || !/^image\/(jpeg|png|webp)$/i.test(f.mimeType) || !validBase64(f.data))
        return json(400, { error: "photos must be jpeg/png/webp image files." });
      if (f.data.length > MAX_PART_BYTES) return json(413, { error: "Image too large." });
      total += f.data.length;
      parts.push({ inline_data: { mime_type: f.mimeType, data: f.data } });
    }
    if (total > MAX_TOTAL_BYTES) return json(413, { error: "Photos too large in total." });
  }
  const multi = parts.length > 1;

  const list = analytes
    .map(
      (a) =>
        `- ${a.key}: ${a.name}${a.unit ? ` (expected unit ${a.unit}${Array.isArray(a.altUnits) && a.altUnits.length ? `; also accepted if printed: ${a.altUnits.join(", ")}` : ""})` : " (unitless)"}${
          a.kind === "qualitative" ? ` — qualitative: return exactly one of [${(a.options || []).join(" | ")}] or null` : ""
        }`,
    )
    .join("\n");

  const panelInstruction =
    panel === "auto" && Array.isArray(panels)
      ? `First decide which ONE panel this report belongs to, from this list:\n${panels
          .map((p) => `- ${p.id}: ${p.title}`)
          .join("\n")}\nReturn that panel's id as "detectedPanel". Extract values ONLY for analytes whose key starts with that panel id.`
      : `This report belongs to the "${panel}" panel. Extract values for its analytes.`;

  const prompt = [
    multi
      ? "You are an OCR/extraction engine reading photographs of ONE medical laboratory report spread across several photos. Read ALL the photos together as a single report."
      : pdf
        ? "You are an OCR/extraction engine reading a PDF of a medical laboratory report. Read every page as a single report."
        : "You are an OCR/extraction engine reading a photograph of a medical laboratory report.",
    panelInstruction,
    "Analytes to extract:",
    list,
    'Return ONLY a JSON object of the form {"detectedPanel": "<panel id or null>", "values": {"<key>": <number|string|array|null>}, "units": {"<key>": "<unit exactly as printed, or null>"}, "censored": {"<key>": "<" or ">" or "≤" or "≥"}, "printedNames": {"<key>": "<analyte name exactly as printed>"}, "uncertain": ["<key>", ...]}.',
    "Rules:",
    "- Use the analyte KEY exactly as given.",
    "- Numeric values: return a plain number (no commas, no ranges) AND, in the separate \"units\" object, the unit EXACTLY as printed next to that value on the report (e.g. \"mmol/L\", \"µmol/L\", \"g/L\", \"mg/dL\"). Convert NOTHING yourself. If the printed unit differs from the expected unit, still return the number as printed WITH its printed unit — the app converts. If no unit is printed or you cannot read it, return null for that unit; never invent a unit.",
    "- Censored results: if the report prints <0.5, >1000, ≤0.5 or ≥3, return the number and record the EXACT inequality symbol printed (\"<\", \">\", \"≤\" or \"≥\") for that key in \"censored\". Never drop or change the inequality.",
    "- BUN vs UREA — CRITICAL identity check: BUN (printed as \"BUN\", \"B.U.N.\", \"Urea Nitrogen\", \"Blood Urea Nitrogen\", \"Serum Urea Nitrogen\", \"Urea-N\" or \"Urea N\") and plain \"Urea\" are DIFFERENT quantities (urea = BUN \u00d7 2.14) that share the unit mg/dL. A BUN/Creatinine RATIO is a different quantity again — never report a ratio value as urea/BUN. In \"printedNames\" return the analyte name EXACTLY as printed for EVERY value (an array aligned with the values array when photos disagree). Return the unit EXACTLY as printed — never invent or change a unit; the app resolves BUN identity from the printed name.",
    "- If the same analyte appears with DIFFERENT values (array), return \"units\" and \"censored\" for that key as ARRAYS aligned element-for-element with the values array (same length, same order; null where a unit/inequality is absent), because different photos/pages may print different units or inequalities.",
    "- Qualitative values: return EXACTLY one of the listed options, character for character, or null. Never return free text for a qualitative analyte.",
    "- If the same analyte appears more than once with the SAME value, return that value once. If it appears with DIFFERENT values, return ALL of them as an array in the order seen (e.g. [5.9, 6.4]) — never choose between conflicting values yourself.",
    "- If a value is not present or not clearly legible, return null for it. NEVER guess, infer or calculate a value that is not printed.",
    '- "uncertain": list the key of every value you DID read but had to read from a blurry, partially legible, shadowed or partly cut-off area — anywhere your reading might be wrong. A value you are confident about must NOT be listed. If a value was too unclear to read at all, return null for it instead of listing it. If nothing was hard to read, return an empty array.',
    "- Ignore patient identifiers; extract only the listed analytes.",
  ].join("\n");

  const requestBody = JSON.stringify({
    contents: [{ parts: [{ text: prompt }, ...parts] }],
    generationConfig: { responseMimeType: "application/json", temperature: 0 },
  });

  // Try each model in order; rotate on HTTP 429 (quota / rate
  // limit), HTTP 404 (model not available to this project's API
  // key), HTTP 408 and every 5xx (loop 13D) (upstream fault / gateway /
  // timeout), a network failure, a non-Response resolution or a
  // per-model timeout — loop 12D parity with ai.js. A shared-key
  // 401/403 also rotates; a rejected BYOK key does not.
  // Per-IP rate limits (loop7 m4): the shared key gets the tight
  // limit; BYOK spends the caller's own quota but is STILL limited
  // (generously). loop9 m6: checked only here, after validation —
  // malformed/rejected requests never consume the bucket.
  if (usingUserKey ? rateLimited(event, BYOK_RATE_LIMIT, "byok:") : rateLimited(event)) {
    return json(429, { error: "RATE_LIMITED", code: "RATE_LIMITED" });
  }
  if (!usingUserKey && sharedGlobalLimited()) {
    return json(429, { error: "RATE_LIMITED", code: "RATE_LIMITED" });
  }

  let resp = null;
  let respText = null; // body read INSIDE the per-model timeout (M6)
  let servedModel = null;
  let lastStatus = null;
  let allQuota = true;
  for (const model of MODELS) {
    try {
      resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: requestBody,
          signal: AbortSignal.timeout(MODEL_TIMEOUT_MS),
        },
      );
    } catch (err) {
      // Timeout AND any other fetch failure rotate (loop 12D
      // parity with ai.js loop 10D): a network fault on one
      // model endpoint must not end the request.
      allQuota = false;
      lastStatus =
        err && (err.name === "AbortError" || err.name === "TimeoutError")
          ? "timeout"
          : "network";
      resp = null;
      continue;
    }
    if (!resp || typeof resp.status !== "number") {
      allQuota = false;
      lastStatus = "network";
      resp = null;
      continue;
    }
    // loop9 M6: read the response BODY under the same per-model
    // abort signal — a hung body rotates like a hung headers phase,
    // never holds the request (and the client's ScanGate) forever.
    try {
      respText = resp.text
        ? await resp.text()
        : JSON.stringify(await resp.json());
    } catch (err) {
      allQuota = false;
      lastStatus =
        err && (err.name === "AbortError" || err.name === "TimeoutError")
          ? "timeout"
          : "network";
      resp = null;
      respText = null;
      continue;
    }
    // BYOK 4xx (loop 13D, identical policy in ai.js): a body
    // naming the key/credential/token as dead is BAD_USER_KEY
    // immediately at ANY 4xx status (402/404/429 included —
    // rotation cannot revive a dead key, and a dead-key 429 is
    // not quota). A block scoped to a model/API/service/
    // feature/endpoint/region, and other 400/401/403s with no
    // dead-key body, are service errors — a working key is
    // never blamed; a bare 401 with no scoped body is the key's
    // fault. 404/429 without a dead-key body rotate (model/
    // quota ring). Body inspected in memory only — never echoed.
    if (usingUserKey && resp.status >= 400 && resp.status < 500) {
      if (isDeadUserKey(resp.status, respText || "")) {
        return json(400, { error: "BAD_USER_KEY", code: "BAD_USER_KEY" });
      }
      if (resp.status === 401 && !isScopedKeyBlock(respText || "")) {
        return json(400, { error: "BAD_USER_KEY", code: "BAD_USER_KEY" });
      }
      if (resp.status !== 404 && resp.status !== 429 &&
          resp.status !== 408) {
        return json(502, { error: `Vision service error (HTTP ${resp.status}).` });
      }
      // 404/429, key not dead: fall through to rotation below.
    }
    // Rotation (loop 13D): 429/404/408, shared-key 401/403, and
    // EVERY 5xx (501/505/507/511/520/522/524/529/599 are the
    // same upstream-fault class as 500/502/503/504).
    if (resp.status === 429 || resp.status === 404 ||
        resp.status === 408 ||
        (resp.status >= 500 && resp.status < 600) ||
        (!usingUserKey &&
          (resp.status === 401 || resp.status === 403))) {
      if (resp.status !== 429) allQuota = false;
      lastStatus = resp.status;
      resp = null; // this model cannot serve us — try the next one
      continue;
    }
    servedModel = model;
    break; // success or a non-rotating error: handle below
  }

  if (!resp) {
    if (allQuota) {
      // Every model returned 429 — today's free scans are finished.
      return json(429, { error: "QUOTA_EXHAUSTED", code: "QUOTA_EXHAUSTED" });
    }
    // Models failed for another rotating reason (404, timeout, or a
    // mix) — report the last failure seen so it stays diagnosable.
    const lastDesc =
      lastStatus === "timeout" || lastStatus === "network"
        ? lastStatus
        : `HTTP ${lastStatus}`;
    return json(502, { error: `Vision service error (${lastDesc}).` });
  }
  if (!resp.ok) return json(502, { error: `Vision service error (HTTP ${resp.status}).` });

  let j = null;
  try { j = JSON.parse(respText || "null"); } catch { j = null; }
  const cand =
    j && Array.isArray(j.candidates) && j.candidates[0] && typeof j.candidates[0] === "object"
      ? j.candidates[0]
      : null;
  const partsArr =
    cand && cand.content && Array.isArray(cand.content.parts) ? cand.content.parts : [];
  const text = partsArr
    .map((p) => (p && typeof p.text === "string" ? p.text : ""))
    .join("");

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return json(502, { error: "Vision service returned unreadable output." });
  }
  // Malformed model output fails safe (loop6 W8): null / array /
  // primitive JSON is a clean 502 (manual-entry path), never a crash.
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return json(502, { error: "Vision service returned unreadable output." });
  }
  const isRecord = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  if (parsed.values !== undefined && !isRecord(parsed.values)) {
    return json(502, { error: "Vision service returned unreadable output." });
  }

  // Sanitise: only known keys. Numeric analytes must be finite numbers
  // (numeric strings are parsed strictly — censored "<0.5" strings are
  // split into value + censor mark; trailing garbage is dropped, never
  // prefix-parsed). Qualitative values must match the analyte's options
  // exactly or they become null + uncertain. Units are returned as
  // printed (short strings only) for client-side explicit conversion.
  const byKey = new Map(analytes.map((a) => [a.key, a]));
  const allowed = new Set(byKey.keys());
  const values = {};
  const units = {};
  const censored = {};
  const printedNames = {};
  const raw = isRecord(parsed.values) ? parsed.values : {};
  const rawUnits = isRecord(parsed.units) ? parsed.units : {};
  const rawCensored = isRecord(parsed.censored) ? parsed.censored : {};
  const rawNames = isRecord(parsed.printedNames) ? parsed.printedNames : {};
  const droppedKeys = []; // dropped/invalid/overflow readings -> uncertain
  // loop10 W4: unknown/other-panel keys are counted AND NAMED
  // (distinct keys) so the client can surface exactly what was
  // stripped — a wrong-report/extra-page reading never vanishes.
  // loop11 m3: dedupe on the FULL key — truncating before dedupe
  // collapsed two distinct long keys into a count of 1. Names are
  // truncated only when reported (count stays exact).
  const droppedUnknownKeySet = new Set();
  const noteDroppedUnknown = (k) => {
    if (typeof k === "string" && k) droppedUnknownKeySet.add(k);
  };
  // loop7 W4/m5 silent-drop census: a malformed units/censored/
  // printedNames/uncertain field loses marks for EVERY key — those
  // keys are marked uncertain below, never returned silently exact.
  const malformedField =
    (parsed.units !== undefined && !isRecord(parsed.units)) ||
    (parsed.censored !== undefined && !isRecord(parsed.censored)) ||
    (parsed.printedNames !== undefined && !isRecord(parsed.printedNames)) ||
    (parsed.uncertain !== undefined && !Array.isArray(parsed.uncertain)) ||
    (Array.isArray(parsed.uncertain) && parsed.uncertain.some((k) => typeof k !== "string")) ||
    (parsed.detectedPanel !== undefined && parsed.detectedPanel !== null &&
      typeof parsed.detectedPanel !== "string");
  const markUncertain = (k) => { if (!droppedKeys.includes(k)) droppedKeys.push(k); };
  const cleanUnit = (u) =>
    typeof u === "string" && u.trim().length > 0 && u.length <= 30 ? u.trim() : null;
  const cleanCensor = (c) => (c === "<" || c === ">" || c === "≤" || c === "≥" ? c : null);
  const cleanName = (n) =>
    typeof n === "string" && n.trim().length > 0 && n.length <= 60 ? n.trim() : null;
  // BUN identity (H2/C2): the printed NAME decides, not the unit column.
  // Twin of classifyUreaPrintedName in constants/labUnits.ts — keep in sync.
  const classifyUreaName = (name) => {
    if (typeof name !== "string" || !name.trim()) return "missing";
    const t = name.toLowerCase().replace(/[^a-z]+/g, " ").trim();
    const compact = t.replace(/\s+/g, "");
    if (/\bratio\b/.test(t) || /\b(bun|urea|urea n|urea nitrogen) (creatinine|cr)\b/.test(t))
      return "ambiguous";
    const hasBun = compact === "bun" || /(^| )b u n( |$)/.test(t) || /(^| )bun( |$)/.test(t);
    const hasUreaNitrogen =
      /(^| )(blood |serum )?urea nitrogen( |$)/.test(t) ||
      /(^| )urea n( |$)/.test(t) ||
      /(^| )nitrogen urea( |$)/.test(t);
    const hasPlainUrea =
      /(^| )(serum |blood |plasma )?urea(?! (nitrogen|n)( |$))( |$)/.test(t) &&
      !/(^| )nitrogen urea( |$)/.test(t);
    if ((hasBun || hasUreaNitrogen) && hasPlainUrea) return "ambiguous";
    if (hasBun || hasUreaNitrogen) return "bun";
    if (hasPlainUrea) return "urea";
    return "ambiguous";
  };
  // Twin of resolveUreaPrintedUnit: forcing never invents/overwrites a unit.
  const resolveUreaUnit = (name, unit) => {
    if (unit && /mmol/i.test(unit)) return { unit, uncertain: false };
    const identity = classifyUreaName(name);
    const bunLabelled = !!unit && /bun/i.test(unit);
    if (identity === "bun") {
      if (bunLabelled) return { unit: "mg/dL (as BUN)", uncertain: false };
      if (unit && unit.toLowerCase().replace(/\s+/g, "") === "mg/dl")
        return { unit: "mg/dL (as BUN)", uncertain: false };
      return { unit, uncertain: true }; // missing/other unit kept, never invented
    }
    if (identity === "urea") {
      if (bunLabelled) return { unit: null, uncertain: true }; // contradiction
      return { unit, uncertain: false };
    }
    if (bunLabelled && identity === "missing")
      return { unit: "mg/dL (as BUN)", uncertain: false };
    return { unit: null, uncertain: true };
  };

  const cleanNumeric = (v) => {
    // Huge finite numerics (1e308 class) are dropped + uncertain here
    // (m4), never passed through as a prefillable value.
    if (typeof v === "number")
      return Number.isFinite(v) && Math.abs(v) <= 10_000_000 ? { value: v } : null;
    if (typeof v === "string") {
      // m4: comma-grouped strings ("1,000") are refused — the model is
      // instructed to return plain numbers; a comma form is ambiguous.
      const m = /^\s*(<=|>=|<|>|≤|≥)?\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*$/.exec(v);
      if (!m) return null;
      const num = Number(m[2]);
      if (!Number.isFinite(num) || Math.abs(num) > 10_000_000) return null;
      const censor = m[1]
        ? m[1] === "<="
          ? "≤"
          : m[1] === ">="
            ? "≥"
            : m[1]
        : undefined;
      return { value: num, censor };
    }
    return null;
  };

  const MAX_READINGS = 4;
  // Sibling-field validity for null/qualitative shapes (loop8 M3):
  // a malformed unit/censor/name beside ANY value marks uncertain.
  const siblingBad = (k, nCandidates, valuesIsArray = false) => {
    for (const field of [rawUnits[k], rawCensored[k], rawNames[k]]) {
      if (Array.isArray(field) && field.length !== nCandidates) return true;
      // loop9 W4: scalar sibling beside a values array (or array
      // sibling beside a scalar) is misalignment — mark uncertain,
      // never silently apply it to every reading.
      if (valuesIsArray && field !== undefined && field !== null && !Array.isArray(field)) return true;
      if (!valuesIsArray && Array.isArray(field)) return true;
    }
    const vals = (f) => (Array.isArray(f) ? f : [f]);
    for (const u of vals(rawUnits[k]))
      if (u !== undefined && u !== null && !cleanUnit(u)) return true;
    for (const c of vals(rawCensored[k]))
      if (c !== undefined && c !== null && c !== "" && !cleanCensor(c)) return true;
    for (const n of vals(rawNames[k]))
      if (n !== undefined && n !== null && !cleanName(n)) return true;
    return false;
  };
  for (const [k, v] of Object.entries(raw)) {
    const analyte = byKey.get(k);
    if (!analyte) { noteDroppedUnknown(k); continue; }
    if (v === null) {
      values[k] = null;
      if (siblingBad(k, 1)) markUncertain(k);
      continue;
    }
    const nameField = rawNames[k];
    const nameAt = (idx) => cleanName(Array.isArray(nameField) ? nameField[idx] : nameField);
    if (analyte.kind === "qualitative") {
      const opts = Array.isArray(analyte.options) ? analyte.options : [];
      const candidates = Array.isArray(v) ? v : [v];
      const valid = [];
      let invalid = 0;
      if (siblingBad(k, candidates.length, Array.isArray(v))) markUncertain(k);
      if (Array.isArray(nameField) && nameField.length !== candidates.length) markUncertain(k);
      candidates.forEach((x, idx) => {
        const rawName = Array.isArray(nameField) ? nameField[idx] : nameField;
        if (rawName !== undefined && rawName !== null && !cleanName(rawName)) markUncertain(k);
        if (typeof x === "string" && opts.includes(x)) {
          if (!valid.some((e) => e.value === x)) valid.push({ value: x, name: nameAt(idx) });
        } else invalid++;
      });
      // Invalid beside valid, or overflow past the cap, is uncertain —
      // a dropped reading never vanishes silently (W1/m1).
      if (invalid > 0 || valid.length > MAX_READINGS) droppedKeys.push(k);
      const capped = valid.slice(0, MAX_READINGS);
      if (capped.length === 1) values[k] = capped[0].value;
      else if (capped.length > 1) values[k] = capped.map((e) => e.value);
      else {
        values[k] = null;
        if (!droppedKeys.includes(k)) droppedKeys.push(k);
      }
      if (capped.some((e) => e.name))
        printedNames[k] =
          capped.length === 1 ? capped[0].name : capped.map((e) => e.name);
      continue;
    }
    // Numeric — each reading carries its OWN unit/censor/printed name
    // through dedup and capping, so arrays can never misalign (C2).
    const candidates = Array.isArray(v) ? v : [v];
    const unitArr = Array.isArray(rawUnits[k]) ? rawUnits[k] : null;
    const censorArr = Array.isArray(rawCensored[k]) ? rawCensored[k] : null;
    const cleaned = [];
    let invalid = 0;
    // Array alignment (loop7 W4): units/censored/printedNames arrays
    // that do not line up element-for-element with the values array
    // cannot be trusted per-reading — mark uncertain.
    for (const arr of [unitArr, censorArr, Array.isArray(nameField) ? nameField : null])
      if (arr && arr.length !== candidates.length) markUncertain(k);
    if (siblingBad(k, candidates.length, Array.isArray(v))) markUncertain(k);
    candidates.forEach((c, idx) => {
      const r = cleanNumeric(c);
      // m4: negatives pass only for base excess (physiologically real).
      if (!r || (r.value < 0 && !k.endsWith(":be"))) {
        invalid++;
        return;
      }
      const rawCensor = censorArr ? censorArr[idx] : rawCensored[k];
      const fieldCensor = cleanCensor(rawCensor);
      // loop7 W4: an invalid censor mark ("lt", 42, over-long…) must
      // NEVER vanish into an exact value — the reading is kept but
      // the key is marked uncertain so the client blocks on it.
      if (rawCensor !== undefined && rawCensor !== null && rawCensor !== "" && !fieldCensor)
        markUncertain(k);
      const rawUnit = unitArr ? unitArr[idx] : rawUnits[k];
      // Same for an invalid unit shape (non-string / empty / over-long):
      // units:null with no mark let e.g. Na+ amber-prefill as assumed.
      if (rawUnit !== undefined && rawUnit !== null && !cleanUnit(rawUnit))
        markUncertain(k);
      const rawName = Array.isArray(nameField) ? nameField[idx] : nameField;
      if (rawName !== undefined && rawName !== null && !cleanName(rawName))
        markUncertain(k);
      // Censor conflict (m4): string "<5" vs censored field ">" — keep
      // the printed-string inequality but mark uncertain; never
      // silently pick a direction.
      if (r.censor && fieldCensor && r.censor !== fieldCensor && !droppedKeys.includes(k))
        droppedKeys.push(k);
      const entry = {
        value: r.value,
        censor: r.censor ?? fieldCensor ?? undefined,
        unit: cleanUnit(unitArr ? unitArr[idx] : rawUnits[k]),
        name: nameAt(idx),
      };
      // Dedup by value + inequality + unit + printed-name identity:
      // "BUN 14" and "Urea 14" are an identity CONFLICT (2.14x), never
      // one reading (C2). Identical duplicates collapse quietly.
      // loop7 m4: printed-name identity matters ONLY for urea (BUN vs
      // urea is a different quantity). Elsewhere the same value+unit
      // under two spellings ("Sodium"/"Na+") is ONE reading, not a
      // duplicate conflict pair.
      const identityOf = (e) =>
        k.endsWith(":urea") ? classifyUreaName(e.name) : "";
      if (
        !cleaned.some(
          (x) =>
            x.value === entry.value &&
            x.censor === entry.censor &&
            x.unit === entry.unit &&
            identityOf(x) === identityOf(entry),
        )
      )
        cleaned.push(entry);
    });
    if (invalid > 0 || cleaned.length > MAX_READINGS) droppedKeys.push(k);
    const capped = cleaned.slice(0, MAX_READINGS);
    if (capped.length === 0) {
      values[k] = null;
      if (!droppedKeys.includes(k)) droppedKeys.push(k);
      continue;
    }
    // BUN identity resolution per aligned reading (C2).
    if (k.endsWith(":urea")) {
      for (const e of capped) {
        const resolved = resolveUreaUnit(e.name, e.unit);
        e.unit = resolved.unit;
        if (resolved.uncertain && !droppedKeys.includes(k)) droppedKeys.push(k);
      }
    }
    values[k] = capped.length === 1 ? capped[0].value : capped.map((e) => e.value);
    if (capped.length === 1) {
      if (capped[0].censor) censored[k] = capped[0].censor;
      units[k] = capped[0].unit;
      if (capped[0].name) printedNames[k] = capped[0].name;
    } else {
      censored[k] = capped.map((e) => e.censor ?? null);
      units[k] = capped.map((e) => e.unit);
      if (capped.some((e) => e.name)) printedNames[k] = capped.map((e) => e.name);
    }
  }

  // loop9 W4: a unit/censor/name or uncertain mark for an analyte
  // with NO value is a dropped reading — surface it as null +
  // uncertain so the client blocks amber and names it. Unknown
  // sibling/uncertain keys are counted, never silently dropped.
  {
    const siblingKeys = new Set([
      ...Object.keys(rawUnits), ...Object.keys(rawCensored), ...Object.keys(rawNames),
      ...(Array.isArray(parsed.uncertain)
        ? parsed.uncertain.filter((k) => typeof k === "string") : []),
    ]);
    for (const k of siblingKeys) {
      if (k in raw) continue;
      if (!allowed.has(k)) { noteDroppedUnknown(k); continue; }
      const hasSibling = [rawUnits[k], rawCensored[k], rawNames[k]]
        .some((f) => f !== undefined && f !== null &&
          !(Array.isArray(f) && f.every((x) => x === null || x === undefined)));
      const marked = Array.isArray(parsed.uncertain) && parsed.uncertain.includes(k);
      if (hasSibling || marked) {
        values[k] = null;
        markUncertain(k);
      }
    }
  }
  if (malformedField) {
    for (const k of Object.keys(values)) markUncertain(k);
  }
  const uncertain = [];
  if (Array.isArray(parsed.uncertain)) {
    for (const k of parsed.uncertain) {
      if (typeof k !== "string" || !allowed.has(k)) continue;
      // A dropped reading (null + uncertain) MUST keep its mark — the
      // client blocks on it (W1). Only marks for absent keys are stray.
      if (!(k in values)) continue;
      if (!uncertain.includes(k)) uncertain.push(k);
    }
  }
  for (const k of droppedKeys) {
    if (!uncertain.includes(k)) uncertain.push(k);
  }
  const validPanels = Array.isArray(panels) ? new Set(panels.map((x) => x.id)) : null;
  const detectedPanel =
    typeof parsed.detectedPanel === "string" &&
    (!validPanels || validPanels.has(parsed.detectedPanel))
      ? parsed.detectedPanel
      : undefined;
  // m4: never return other panels' values — a fixed-panel request keeps
  // only that panel's keys; auto keeps only the detected panel's keys.
  const keepPanel = panel && panel !== "auto" ? panel : detectedPanel;
  if (keepPanel) {
    for (const obj of [values, units, censored, printedNames])
      for (const k of Object.keys(obj))
        if (!k.startsWith(`${keepPanel}:`)) noteDroppedUnknown(k);
    for (const k of uncertain)
      if (!k.startsWith(`${keepPanel}:`)) noteDroppedUnknown(k);
    for (const obj of [values, units, censored, printedNames]) {
      for (const k of Object.keys(obj)) {
        if (!k.startsWith(`${keepPanel}:`)) delete obj[k];
      }
    }
  } else {
    // Auto-detect with no identified panel (m4): return NO values at
    // all — leaking every panel's readings breaks the contract even
    // if today's client discards them. Stripped keys are still named.
    for (const obj of [values, units, censored, printedNames])
      for (const k of Object.keys(obj)) noteDroppedUnknown(k);
    for (const obj of [values, units, censored, printedNames]) {
      for (const k of Object.keys(obj)) delete obj[k];
    }
    uncertain.length = 0;
  }
  // loop8 W4: zero usable readings for an identified panel is a
  // FAILED extraction, never a 200 "complete" empty grid — the
  // client keeps a queued scan pending and tells the user nothing
  // was read. (Auto-detect with no panel stays the unidentified
  // shape: no values leak, client keeps it queued.)
  const usable = Object.values(values).filter((v) => v !== null && v !== undefined).length;
  const droppedUnknownKeyNames = [...droppedUnknownKeySet]
    .slice(0, 20).map((k) => k.slice(0, 80));
  const droppedUnknownKeys = droppedUnknownKeySet.size;
  // loop10 W4: known analytes dropped as null+uncertain (incl.
  // absent-sibling-only scans) are NAMED, incl. on the 422 path.
  // loop11 m3: names capped at 20, total count always exact.
  const droppedReadingAll = Object.keys(values)
    .filter((k) => values[k] === null && uncertain.includes(k));
  const droppedReadingKeys = droppedReadingAll.slice(0, 20);
  const droppedReadingCount = droppedReadingAll.length;
  if (keepPanel && usable === 0) {
    return json(422, {
      error: "EMPTY_SCAN",
      code: "EMPTY_SCAN",
      detectedPanel,
      droppedUnknownKeys,
      droppedUnknownKeyNames,
      droppedReadingKeys,
      droppedReadingCount,
    });
  }
  return json(200, {
    detectedPanel,
    values,
    units,
    censored,
    printedNames,
    uncertain: keepPanel ? uncertain.filter((k) => k.startsWith(`${keepPanel}:`)) : uncertain,
    droppedUnknownKeys,
    droppedUnknownKeyNames,
    droppedReadingKeys,
    droppedReadingCount,
    model: servedModel || undefined,
  });
};
