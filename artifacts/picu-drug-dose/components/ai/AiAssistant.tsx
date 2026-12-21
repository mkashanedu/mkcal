/**
 * PeadsCal Assistant — app-data answers only (v16).
 *
 * AI-generated answers are DISABLED (user decision 2026-12-13):
 * no general AI answers and no grounded AI prose. Every question
 * is matched against the app's own data
 * (lib/aiGrounding.ts `gatherGrounding`) and the matched entries
 * are shown exactly as stored (localEntrySummary). Questions
 * with no app-data match get a clear refusal/redirect and are
 * recorded in the on-device gap list — no network call is made.
 * Dose Verify is computed locally (formulary range x weight).
 * Runs on the device (core tools work offline after the first online load).
 */
import React, { useEffect, useRef, useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { CCard, CChip, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import {
  ChatMessage, clearChatHistory, loadChatHistory, looksTruncated,
  saveChatHistory,
} from "@/lib/aiClient";
import { strictNumber } from "@/lib/plausibility";
import {
  gatherGrounding, localEntrySummary, verifyDoseLocal,
} from "@/lib/aiGrounding";
import { addGapQuestion, clearGapList, loadGapList, type GapQuestion } from "@/lib/gapList";
import { shareText } from "@/lib/shareText";
import { DRUGS, Drug } from "@/constants/allDrugs";
import { matchesDrugQuery } from "@/lib/search";
import { useWeight, useSyncedWeightText, usePatientChangeReset } from "@/context/WeightContext";

export { looksTruncated };
const ACCENT = "#7C3AED";
const REFUSAL = "This information is not in the app's data — please check the formulary.";
const QUICK_CHIPS = [
  "What is the dose of paracetamol?",
  "Adrenaline dose in cardiac arrest?",
  "What is an ASD?",
  "Furosemide — dose and preparation?",
];
const DOSE_UNITS = ["mg", "mcg", "g", "units", "mmol", "mEq", "mL"];

/** Questions that ask for a dose/quantity — these never get a general answer.
 *  Loop36-B: widened beyond dose/dosage — amount/dosing/regimen/
 *  prescribe/administer/tablet/puff/drop/bolus/unit forms and
 *  frequency asks ("how often") are dose questions too, so an
 *  unknown-drug dose ask is refused, never sent to general AI.
 *  Loop37-B: dosage FORMS (injection/syrup/suppository/nebulise/
 *  ointment/spoon…), frequency shorthand (BD/TDS/q6h/twice daily/
 *  per day), repeat/maximum/loading/titrate, routes, and Roman-Urdu
 *  asks (khurak, kab dun, teeka, goli, chamach) are dose questions
 *  too — probed bypasses in reaudit-loop36-2. Loop38 (final-
 *  audit1): strength/concentration/dilution/volume/ceiling/
 *  upper-limit, fill-line/draw-up, pump/push-over/speed and
 *  crush/shake admin technique, plus Roman-Urdu quantity/
 *  timing/route (miqdar, pilana, subah-sham, nas/gosht/sui/
 *  ghol, wazan, martaba) are dose questions too. Guard-fix
 *  (final-audit2): missed/double-next, boond drops, doodh/pani
 *  ke sath vehicle, stop-or-finish and do-dafa asks are dose
 *  questions too; bare "raat" no longer triggers (only raat-ko-
 *  dun/deni timing), so "Bacha kyun rota hai raat ko?" stays a
 *  general question. Fail-closed: an unknown-drug question
 *  touching any of these is refused. */
export const DOSE_QUESTION_RE =
  /\b(dose|dosage|dosing|kitni|kitna|kitne|how much|how many|how often|how long|quantity|amount|regimen|prescri\w*|administer\w*|inject\w*|give|given|mg|mcg|ml|mmol|meq|grams?|milligrams?|micrograms?|tablets?|capsules?|puffs?|drops?|bolus|units?|per\s*kg|\/kg|per\s*day|\/day|infus\w*|rate|frequency|injections?|syrups?|suspensions?|suppositor(?:y|ies)|nebulis\w*|nebuliz\w*|ointments?|creams?|gels?|sprays?|inhalers?|patch(?:es)?|lozenges?|sachets?|ampoules?|vials?|syringes?|spoons?|spoonfuls?|teaspoons?|tablespoons?|tsp|tbsp|twice|thrice|daily|weekly|bd|bid|tds|tid|qid|qds|od|hs|nocte|prn|sos|stat|repeat|maximum|max|loading|titrat\w*|maintenance|interval|duration|course|iv|im|sc|po|oral|orally|intravenous|intramuscular|subcutaneous|rectal|topical|inhaled|khurak|khuraak|teeka|tika|goli|goliyan|chamach|chammach|dawai|dawa|strength|concentrat\w*|dilut\w*|volume|ceiling|crush\w*|shake|shaking|miqdar|miqdaar|pilana|pilani|pilao|pila|subah|sham|shaam|boond\w*|nas|gosht|sui|ghol\w*|munh|aankh|kaan|naak|pait|lagana|lagani|laga|barha\w*|zyada|thora|thoda|wazan|martaba|ghante|ghanta|khana|pehle|baad|dobara|agli|bharun|bharna)\b|\bq\s?\d+\s?h\b|\bevery\s+\d|\bwhen to (?:give|repeat|start|stop)\b|\bkab\s+(?:dun|don|doon|den|dena|dain|pilana|pilani|lagana|lagani)\b|\b\d+(?:\.\d+)?\s*(kg|mg|mcg|ml|g)\b|\b(?:upper|lower) limit\b|\bwhich (?:line|mark)\b|\bfill\w*[^?]{0,24}\b(?:line|mark|to|up)\b|\bdraw up\b|\bmeasure (?:it|out)\b|\bpush (?:it )?(?:over|slowly|fast|quickly)\b|\b(?:slow|fast|rapid) push\b|\b(?:how (?:fast|slowly|slow|quickly)|at what speed|what speed)[^?]{0,40}?\b(?:push|pump|infus\w*|drip|run|give|administer)\b|\b(?:pump|speed|drip)\b[^?]{0,30}?\b(?:run|rate|speed|fast|slow\w*|set|push|pump|drip)\b|\bover how (?:many|long)\b|\bsplit (?:it|the|a)\b|\bmiss(?:ed|ing)?\s+(?:one|a|the|it|dose|doses)\b|\bdouble\s+(?:the\s+)?(?:next|dose|it|up|dun)\b|\bbhool\s+(?:gaya|gayi|gaye)\b|\b(?:ek|do|teen|char)\s+dafa\b|\bdafa\s+(?:dun|don|doon|dena|deni|pilana|pilani)\b|\b(?:doodh|pani|paani)\s+ke\s+sath\b|\bke\s+sath\s+(?:dun|don|doon|dena|deni|pilana|pilani)\b|\bstop\s+once\b|\bstop\b[^?]{0,40}?\bor\s+(?:finish|complete|continue)\b|\bfinish\s+(?:it|the\s+course)\b|\b(?:band|khatam)\s+kar\s+(?:dun|don|doon|dena|deni)\b|\braat\s+(?:ko\s+)?(?:dun|don|doon|dena|deni|pilana|pilani|lagana|lagani)\b|\bdawaein\b|\bdawaiyan\b|\baik\s+sath\b|\bqatra\w*\b|\bmix\w*\b[^?]{0,30}\b(?:milk|bottle|food|doodh|khana|khane|feeds?|dun|don|dena)\b|\bmila\s+kar\b|\bwake\b[^?]{0,30}\b(?:next|dose|dawa|medicine|one)\b|\bjaga\s+kar\b[^?]{0,20}\b(?:dawa|dose|next|agli)\b|\bspit\w*\b[^?]{0,30}\bout\b|\bthook\w*\b|\bboth\s+(?:medicines?|dawaein|drugs?)\b|\bmedicines?\s+(?:go\s+)?(?:in\s+)?together\b|\bstop\s+it\s+now\b|\bstop\b[^?]{0,40}\bnow that\b|\brok\s+(?:dun|don|doon|dena|deni)\b/i;

/**
 * Structural administration gate (guard redesign, 2026-12-13).
 *
 * DOSE_QUESTION_RE enumerates dose vocabulary; fresh paraphrases
 * of administration/handling asks slipped past it ("Can I halve
 * it with a knife?", "Is it safe past its expiry date?", "Neend
 * se utha kar deni hai kya?"). This gate inverts the default by
 * CONSTRUCTION, not vocabulary: a question about handling,
 * storing, timing, splitting, warming, finishing, swapping or
 * the safety of an UNSPECIFIED object (pronoun it/this/that/them/
 * one, or a medicine container) is an administration question
 * and never reaches general AI — in a PICU app the unspecified
 * object is a medicine until proven otherwise. Named non-
 * medicine objects ("how do I store rice?") and clinical
 * knowledge questions ("what causes fever?", "bukhar kyun hota
 * hai?") stay general: no handling-of-unspecified-object
 * construction, no refusal.
 */
const HANDLING_VERB_RE =
  /\b(halve|halved|halving|split|splitting|cut|cutting|crush|crushed|crushing|warm|warmed|warming|heat|heated|heating|cool|cooled|cooling|freeze|frozen|freezing|store|stored|storing|keep|kept|keeping|pour|poured|pouring|mix|mixed|mixing|swap|swapped|swapping|finish|finished|finishing|discard|discarded|throw|thrown|use|used|using|take|taken|taking|give|given|giving|wake|woken|waking|shake|shaken|shaking|dilute|diluted|measure|measured|draw|drawn|fill|filled|empty|emptied|save|saved|leftover|expire|expired|expiry|rakh|rakhi|rakha|rakhna|utha|uthana|jaga|jagana|garam|thanda|thandi|khatam|phen|phenk|bachi|bacha hua)\w*\b/i;
const UNSPECIFIED_OBJECT_RE =
  /\b(it|this|that|them|these|those|one|ones|bottle|bottles|cup|spoon|syrup|medicine|medicines|drug|drugs|dose|doses|tablet|tablets|dawai|dawa|sheeshi|botal|wali|wala|yehi|yeh wali|woh wali)\b/i;
const STORAGE_PLACE_RE =
  /\b(fridge|refrigerator|freezer|cupboard|shelf|drawer|almari|almirah)\b/i;
const OBJECT_SAFETY_RE =
  /\b(safe|safety|okay|ok|alright|theek|thek|sahi)\b[^?]{0,40}\b(it|this|that|past|expiry|expired|leftover|bachi)\b|\b(it|this|that)\b[^?]{0,30}\b(safe|okay|ok|alright|theek|sahi)\b(?=\s*(?:\?|$|to (?:give|use|take|dun|dena)|past|after|now|still|abhi))/i;
const ADMIN_TIMING_RE =
  /\b(bedtime|morning and evening|evening and morning|subah.{0,12}sham|sham.{0,12}subah)\b[^?]{0,40}\b(enough|swap|change|instead|kafi|badal|theek)\b|\b(swap|change|badal)\w*\b[^?]{0,40}\b(morning|evening|subah|sham|raat|bedtime)\b|\bonce\b[^?]{0,30}\b(enough|kafi)\b/i;
const POST_ADMIN_EVENT_RE =
  /\b(vomit\w*|ulti|spit\w*|thook\w*)\b[^?]{0,40}\b(right after|after taking|after giving|after swallowing|dobara|phir se|again|ho gayi|ho gaya|kar di|kar diya)\b|\b(after|baad)\b[^?]{0,40}\b(dene|dun|pilane|taking|giving|swallowing)\b|\b(came back up|stayed down|bahar aa gayi|bahar nikal)\b/i;
// Will-this-do / leftover / sharing / storage-condition /
// break-dissolve / swap-timing constructions (verify1 W5):
// Roman-Urdu chalegi/baant/tor/bachi-hui and English share/
// leftover/refrigeration/break/dissolve/swap forms are
// administration asks whatever object word carries them.
const ADMIN_CONSTRUCTION_RE =
  /\b(chalega|chalegi|chale gi|chal jayegi|chal jayega)\b|\b(baant|baantna|share|sharing|divide|dividing)\w*\b|\b(bachi hui|bacha hua|leftover|left over|opened|khuli hui)\b|\bstill (good|usable|okay|ok|fine|theek)\b|\b(refrigeration|refrigerate|room temperature|sunlight|dhoop|cap (stay )?off|dhakkan)\b|\b(break|dissolve|microwave|tor|tod)\w*\b[^?]{0,30}\b(it|line|karun|karu|dun|first|pehle)\b|\bswap\w*\b[^?]{0,30}\b(two|ones|around|morning|evening|subah|sham)\b|\b(evening|morning|raat|subah|sham) (one|wali|wala)\b[^?]{0,30}\b(instead|in the|me dun|me dena|badal)\b|\b(jagana|jaga kar|utha kar)\b[^?]{0,30}\b(zaroori|deni|dun|dena|hai kya)\b|\b(soye hue|so raha|so rahi)\b[^?]{0,40}\b(jagana|utha|deni|dun)\b|\b(ab kya karun|ab kya karna|now what|what now)\b[^?]{0,20}$/i;

export function isAdministrationQuestion(question: string): boolean {
  const q = question.trim();
  if (!q) return false;
  if (ADMIN_CONSTRUCTION_RE.test(q)) return true;
  if (OBJECT_SAFETY_RE.test(q)) return true;
  if (ADMIN_TIMING_RE.test(q)) return true;
  if (POST_ADMIN_EVENT_RE.test(q)) return true;
  if (STORAGE_PLACE_RE.test(q) &&
    (UNSPECIFIED_OBJECT_RE.test(q) ||
      /\b(rakh\w*|dun|don|dena|deni|keep|store|put)\b/i.test(q))) {
    return true;
  }
  // Handling verb against an unspecified object, either order
  // ("halve it", "it can be warmed", "utha kar deni").
  if (HANDLING_VERB_RE.test(q) && UNSPECIFIED_OBJECT_RE.test(q)) {
    return true;
  }
  // Roman-Urdu giving construction with pronoun/person object:
  // "utha kar deni hai", "jaga kar dun" — deni/dun + hai/kya.
  if (/\b(utha|jaga|neend)\w*\b[^?]{0,30}\b(deni|dun|don|dena|pilani|pilana)\b/i.test(q)) {
    return true;
  }
  // Partial-intake construction: "only half goes down",
  // "aadhi hi andar gayi" — how much got in is a dose question.
  if (/\bhalf\b[^?]{0,40}\b(down|goes|went|in|inside|andar|gaya|gayi)\b/i.test(q) ||
    /\b(aadhi|aadha|adhi|adha)\b[^?]{0,40}\b(andar|gayi|gaya|pi|piya|nigal)\w*\b/i.test(q)) {
    return true;
  }
  return false;
}

/**
 * Hard-closure general-question allowlist (2026-12-13).
 *
 * Administration paraphrases kept slipping past vocabulary
 * gates ("Expiry guzar gayi hai, phir bhi de dun?", "Stir it
 * into milk instead?"). The default is now inverted: a general
 * (ungrounded) answer is allowed ONLY for a clearly
 * non-clinical knowledge question — what/why/when/where/who,
 * how-does physiology, explain/define, Roman-Urdu kyun / kaam
 * kya hai / kya hota hai — with no permission/safety modal, no
 * handling shape and no dose vocabulary (the dose/admin gates
 * above still apply first). Everything else — procedure
 * ("How do I store rice?"), permission ("Is it safe to swim
 * after eating?"), what-if, expiry, sharing, timing — is
 * refused and redirected to the app's own data. False
 * refusals are the accepted cost of closure.
 */
const GENERAL_DENY_RE =
  /\b(should|shall|can i|could i|may i|is it safe|is it ok|is it okay|theek hai|chalega|chalegi|karun|karu|de dun|de don|dun kya|don kya|instead|expiry|expired|expire|guzar\w*|risky|spill\w*|stir\w*|top it up|dono|share|baant\w*|bottle|sheeshi|botal|what if|what happens if|what now|what should|what can|how do i|how to|kab dun|kab dena|parega|uthana|jagana|naram)\b/i;
// Administration TOPIC deny, whatever the question shape:
// knowledge-shaped asks about portions, shelf life, splitting,
// mixing, warming, waking, leftovers, siblings or timing are
// administration questions, not general knowledge ("Why do
// twins get separate portions?", "Garam karne se kya hota
// hai?", "Doosre bache ko kyun nahi dete?").
const GENERAL_TOPIC_DENY_RE =
  /\b(portion\w*|shelf life|splitting|split|separate|remaining|leftover|left over|opened|opening|twins?|siblings?|evening|morning portion|second portion|discouraged|moved to|storage|store|stored|fridge|freezer|refrigerat\w*|warming|warm|heated|mixing|mixed|dilut\w*|crush\w*|dissolv\w*|doosr\w*|dete|dena|deni|pilana|pilani|khilana|lagana|milane|milana|garam|thanda|thandi|jagane|jagana|uthane|tareekh|dafa|aadhi|aadha|bachi|bacha hua|khuli|khula|tor|tod|kaat|doodh|bache ko|bachon)\b/i;
const GENERAL_ALLOW_RE =
  /^(what|why|when|where|who|which)\b|^how (does|do|did|is|are|was|were)\b|^(explain|define|describe|tell me about)\b|\bkyun\b|\bkaam kya hai\b|\bkya hota hai\b|\bkya hoti hai\b|\bmatlab kya\b|\bkya matlab\b/i;

export function isClearlyNonClinicalQuestion(question: string): boolean {
  const q = question.trim();
  if (!q) return false;
  if (GENERAL_DENY_RE.test(q)) return false;
  if (GENERAL_TOPIC_DENY_RE.test(q)) return false;
  // "how do" is physiology only with a named subject, never
  // "how do I/we/you" procedure (deny list covers how do i).
  if (/^how do (we|you)\b/i.test(q)) return false;
  return GENERAL_ALLOW_RE.test(q);
}

let idCounter = 0;
const nextId = () => `${Date.now()}-${++idCounter}`;

export function AiAssistant({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const { weight, weightConfirmed } = useWeight();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [gaps, setGaps] = useState<GapQuestion[]>([]);
  const [showGaps, setShowGaps] = useState(false);
  // dose-verify state
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [vDrugQuery, setVDrugQuery] = useState("");
  const [vDrug, setVDrug] = useState<Drug | null>(null);
  const [vWeight, setVWeight] = useState(weightConfirmed ? String(weight) : "");
  useSyncedWeightText(setVWeight);
  const [vDose, setVDose] = useState("");
  const [vUnit, setVUnit] = useState("mg");
  // Census (loop10-2 M3): dose-verify drug/dose/unit belong to the
  // previous patient — never verify the next child against them.
  usePatientChangeReset(() => {
    setVerifyOpen(false); setVDrugQuery(""); setVDrug(null);
    setVDose(""); setVUnit("mg");
  });
  const busyRef = useRef(false);
  // Loop36-B: appends read the CURRENT list from a ref, not the
  // closure captured when the question was sent — clearing chat
  // (or reporting) while a reply is in flight must not resurrect
  // cleared messages or drop the report when the reply lands.
  const messagesRef = useRef<ChatMessage[]>([]);
  // Loop37-B: clear-chat generation — clearing while a reply is in
  // flight discards that reply when it lands (it must not land in,
  // or be saved into, the cleared chat). Also guards the initial
  // load: a send/clear before loadChatHistory resolves is merged
  // with / wins over the loaded history, never overwritten by it.
  const generationRef = useRef(0);
  const clearedBeforeLoadRef = useRef(false);

  useEffect(() => {
    loadChatHistory().then((m) => {
      if (clearedBeforeLoadRef.current) return; // cleared meanwhile — stay cleared
      if (messagesRef.current.length > 0) {
        const merged = [...m, ...messagesRef.current.filter((x) => !m.some((y) => y.id === x.id))];
        messagesRef.current = merged;
        setMessages(merged);
        saveChatHistory(merged).catch(() => {});
        return;
      }
      messagesRef.current = m; setMessages(m);
    }).catch(() => {});
    loadGapList().then(setGaps).catch(() => {});
  }, []);

  const push = (msgs: ChatMessage[]) => {
    messagesRef.current = msgs;
    setMessages(msgs);
    saveChatHistory(msgs).catch(() => {});
  };

  const addExchange = (userText: string, reply: string, reference?: string, general?: boolean, generation?: number) => {
    if (generation !== undefined && generation !== generationRef.current) return; // cleared in flight — discard
    push([
      ...messagesRef.current,
      { id: nextId(), role: "user", text: userText, ts: Date.now() },
      { id: nextId(), role: "assistant", text: reply, ts: Date.now(), reference, general },
    ]);
  };

  const recordGap = (question: string, answeredGenerally: boolean) => {
    addGapQuestion(question, answeredGenerally)
      .then(() => loadGapList())
      .then(setGaps)
      .catch(() => {});
  };

  const sendQuestion = async (raw: string) => {
    const question = raw.trim();
    if (!question || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setInput("");
    const generation = generationRef.current;
    try {
      const { entries, kinds, droppedKinds } = gatherGrounding(question);
      if (entries.length === 0) {
        // No app data covers this — refuse and record the gap.
        // No AI answer is generated and nothing leaves the device.
        recordGap(question, false);
        addExchange(
          question,
          `${REFUSAL}\n\nThe Assistant answers only from the app's own data, so it cannot answer this yet — the question has been saved in your on-device gap list (it has not been sent to the developer; share it from the gap list if you want us to see it). Search the drug by name in the Formulary tab for the full entry, with its reference.`,
          undefined, undefined, generation,
        );
        return;
      }
      const reference = kinds.length
        ? `From app data: ${kinds.join(", ")}${droppedKinds.length ? ` (more matched ${droppedKinds.join(", ")} entries not shown — see the drug/tool pages)` : ""}`
        : undefined;
      addExchange(question, localEntrySummary(entries), reference, undefined, generation);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const runVerify = async () => {
    if (!vDrug || busyRef.current) return;
    // Strict parse — parseFloat("10,000")=10 silently defeated the
    // weight gate; a comma/letter entry is NaN and gets no verdict.
    const wt = strictNumber(vWeight);
    const dose = strictNumber(vDose);
    const generation = generationRef.current;
    const verdict = verifyDoseLocal(vDrug, wt, dose, vUnit);
    const userText = `Dose verify: ${vDrug.name} ${vDose} ${vUnit} — for ${vWeight} kg`;
    // Local verdict only — no AI phrasing.
    addExchange(userText, verdict.text, vDrug.reference ?? "PeadsCal formulary (no reference recorded for this entry)", undefined, generation);
  };

  const clearAll = async () => {
    generationRef.current += 1; // discard any in-flight reply
    clearedBeforeLoadRef.current = true;
    messagesRef.current = [];
    setMessages([]);
    await clearChatHistory();
  };

  const clearGaps = async () => {
    await clearGapList();
    setGaps([]);
  };

  const [gapExportNote, setGapExportNote] = useState<string | null>(null);
  const exportGaps = async () => {
    const lines = [
      "PeadsCal — Assistant gap list (verify & add worklist)",
      "Questions the app data could not answer. Verify each against Harriet Lane 24e / Nelson, then add to the app.",
      "",
      ...gaps.map(
        (g, i) =>
          `${i + 1}. ${g.question} (${new Date(g.ts).toLocaleDateString()}${g.answeredGenerally ? " — general answer was given" : ""})`,
      ),
    ];
    const outcome = await shareText(lines.join("\n"));
    setGapExportNote(
      outcome === "shared"
        ? "Gap list shared."
        : outcome === "copied"
          ? "Gap list copied to the clipboard."
          : "Export failed — please try again.",
    );
  };

  const vMatches = vDrugQuery.trim().length >= 3 && !vDrug
    ? DRUGS.filter((d) => matchesDrugQuery([d.name, d.genericName ?? "", ...d.indications], vDrugQuery)).slice(0, 6)
    : [];

  const inputStyle = {
    flex: 1, color: p.tp, backgroundColor: p.inputBg, borderColor: p.border, borderWidth: 1, borderRadius: 12,
    paddingHorizontal: 12, paddingVertical: 11, fontSize: Math.round(14 * ts), fontWeight: "600" as const,
  };

  return (
    <View style={{ gap: 12 }}>
      {/* Fixed disclaimer header */}
      <View style={{ backgroundColor: "#D9770614", borderColor: "#D97706", borderWidth: 1.5, borderRadius: 12, padding: 12, gap: 4 }}>
        <Text style={{ fontSize: Math.round(13 * ts), fontWeight: "800", color: "#D97706" }}>
          ⚠ Verify before administration
        </Text>
        <Text style={{ fontSize: Math.round(12 * ts), color: p.tp, lineHeight: Math.round(17 * ts) }}>
          Answers come only from the app's own data, shown exactly as stored, with its reference — the Assistant does not generate AI answers and nothing you type here leaves this device. If the app data does not cover a question, the Assistant says so. Always confirm on the drug page before giving anything. <Text style={{ fontWeight: "800" }}>Never type a patient's name or MR number.</Text>
        </Text>
      </View>

      {/* Quick questions */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {QUICK_CHIPS.map((c) => (
          <CChip key={c} isDark={isDark} label={c} color={ACCENT} selected={false} onPress={() => sendQuestion(c)} />
        ))}
        <CChip isDark={isDark} label="✔ Verify a dose" color="#059669" selected={verifyOpen} onPress={() => setVerifyOpen((o) => !o)} />
      </View>

      {/* Dose verify panel */}
      {verifyOpen ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color="#059669">Dose Verify — local calculation</CTitle>
          <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, lineHeight: Math.round(17 * ts), marginBottom: 10 }}>
            The range is worked out from the app's own formulary at the patient's weight, on this device.
          </Text>
          {vDrug ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <View style={{ flex: 1, backgroundColor: "#05966914", borderColor: "#05966955", borderWidth: 1, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 8 }}>
                <Text style={{ fontSize: Math.round(13.5 * ts), fontWeight: "800", color: p.tp }}>{vDrug.name}</Text>
              </View>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Clear selected drug" onPress={() => { setVDrug(null); setVDrugQuery(""); }} style={{ padding: 8 }}>
                <Feather name="x" size={17} color="#DC2626" />
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <TextInput
                style={inputStyle}
                value={vDrugQuery}
                onChangeText={setVDrugQuery}
                placeholder="Type the drug name (e.g. Paracetamol)"
                placeholderTextColor={p.tm}
                autoCapitalize="none"
              />
              {vMatches.length > 0 ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                  {vMatches.map((d) => (
                    <CChip key={d.id} isDark={isDark} label={d.name} color="#059669" selected={false} onPress={() => setVDrug(d)} />
                  ))}
                </View>
              ) : null}
            </>
          )}
          <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
            <TextInput
              style={inputStyle}
              value={vWeight}
              onChangeText={setVWeight}
              placeholder="Weight (kg)"
              placeholderTextColor={p.tm}
              keyboardType="decimal-pad"
            />
            <TextInput
              style={inputStyle}
              value={vDose}
              onChangeText={setVDose}
              placeholder="Dose (total)"
              placeholderTextColor={p.tm}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
            {DOSE_UNITS.map((u) => (
              <CChip key={u} isDark={isDark} label={u} color="#059669" selected={vUnit === u} onPress={() => setVUnit(u)} />
            ))}
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Verify dose"
            onPress={runVerify}
            disabled={!vDrug || busy}
            activeOpacity={0.8}
            style={{ backgroundColor: "#059669", borderRadius: 12, padding: 13, alignItems: "center", marginTop: 12, opacity: !vDrug || busy ? 0.55 : 1 }}
          >
            <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: "#FFF" }}>
              {busy ? "Checking…" : "Verify"}
            </Text>
          </TouchableOpacity>
        </CCard>
      ) : null}

      {/* Messages */}
      {messages.length === 0 ? (
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color={ACCENT}>PeadsCal Assistant</CTitle>
          <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(18 * ts) }}>
            Ask about a drug's dose or preparation, a cardiac lesion, an infusion, or a lab range — the answer
            comes from the app's own data. Tap a question above, or type your own below.
          </Text>
        </CCard>
      ) : (
        <View style={{ gap: 8 }}>
          {messages.map((m) =>
            m.role === "user" ? (
              <View key={m.id} style={{ alignSelf: "flex-end", maxWidth: "88%", backgroundColor: ACCENT, borderRadius: 14, borderBottomRightRadius: 4, padding: 11 }}>
                <Text style={{ fontSize: Math.round(13.5 * ts), color: "#FFF", lineHeight: Math.round(19 * ts) }}>{m.text}</Text>
              </View>
            ) : (
              <View key={m.id} style={{ alignSelf: "flex-start", maxWidth: "92%", backgroundColor: p.card, borderColor: p.border, borderWidth: 1, borderRadius: 14, borderBottomLeftRadius: 4, padding: 11 }}>
                <Text style={{ fontSize: Math.round(13.5 * ts), color: p.tp, lineHeight: Math.round(19 * ts) }}>{m.text}</Text>
                {m.reference ? (
                  <Text style={{ fontSize: Math.round(11 * ts), color: p.tm, marginTop: 6 }}>{m.reference.startsWith("From app data:") ? m.reference : `Reference: ${m.reference}`}</Text>
                ) : null}
              </View>
            ),
          )}
          {messages.length > 0 ? (
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Clear chat history" onPress={clearAll} style={{ alignSelf: "center", padding: 6 }}>
              <Text style={{ fontSize: Math.round(11.5 * ts), fontWeight: "700", color: p.tm }}>Clear chat history</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}

      {/* Gap list — questions the app data could not answer */}
      {gaps.length > 0 ? (
        <CCard isDark={isDark}>
          <TouchableOpacity onPress={() => setShowGaps((s) => !s)} activeOpacity={0.8} style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
            <Feather name="list" size={14} color={ACCENT} />
            <Text style={{ flex: 1, fontSize: Math.round(12.5 * ts), fontWeight: "700", color: ACCENT }}>
              Not yet in the app ({gaps.length}) — saved for verify &amp; add
            </Text>
            <Feather name={showGaps ? "chevron-up" : "chevron-down"} size={14} color={ACCENT} />
          </TouchableOpacity>
          {showGaps ? (
            <View style={{ marginTop: 10, gap: 6 }}>
              <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, lineHeight: Math.round(16 * ts) }}>
                These questions found no matching data in the app. They stay on this device and are the list used
                to verify topics against Harriet Lane 24e / Nelson and add them to the app.
              </Text>
              {gaps.slice().reverse().map((g) => (
                <View key={`${g.ts}-${g.question}`} style={{ flexDirection: "row", gap: 8, alignItems: "flex-start" }}>
                  <Text style={{ color: p.tm, fontSize: Math.round(12 * ts) }}>•</Text>
                  <Text style={{ flex: 1, fontSize: Math.round(12.5 * ts), color: p.tp, lineHeight: Math.round(17 * ts) }}>
                    {g.question}
                    {g.answeredGenerally ? (
                      <Text style={{ color: "#D97706", fontWeight: "700" }}>  (general answer given)</Text>
                    ) : null}
                  </Text>
                </View>
              ))}
              <View style={{ flexDirection: "row", gap: 16, alignItems: "center" }}>
                <TouchableOpacity onPress={() => void exportGaps()} style={{ paddingVertical: 6 }}>
                  <Text style={{ fontSize: Math.round(11.5 * ts), fontWeight: "700", color: ACCENT }}>Export list</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={clearGaps} style={{ paddingVertical: 6 }}>
                  <Text style={{ fontSize: Math.round(11.5 * ts), fontWeight: "700", color: "#DC2626" }}>Clear this list</Text>
                </TouchableOpacity>
              </View>
              {gapExportNote ? (
                <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm }}>{gapExportNote}</Text>
              ) : null}
            </View>
          ) : null}
        </CCard>
      ) : null}

      {/* Input */}
      <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-end" }}>
        <TextInput
          style={{ ...inputStyle, maxHeight: 110 }}
          value={input}
          onChangeText={setInput}
          placeholder="Type a question — e.g. Vancomycin dose?"
          placeholderTextColor={p.tm}
          multiline
        />
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Send question"
          onPress={() => sendQuestion(input)}
          disabled={busy || !input.trim()}
          activeOpacity={0.8}
          style={{
            backgroundColor: ACCENT, borderRadius: 12, width: 48, height: 48,
            alignItems: "center", justifyContent: "center", opacity: busy || !input.trim() ? 0.55 : 1,
          }}
        >
          <Feather name={busy ? "loader" : "send"} size={19} color="#FFF" />
        </TouchableOpacity>
      </View>

      <CRef isDark={isDark}>
        Answers are the app's own entries, shown exactly as stored, with their references. The Assistant does not
        generate AI answers. Always confirm on the drug page before giving anything.
      </CRef>
    </View>
  );
}
