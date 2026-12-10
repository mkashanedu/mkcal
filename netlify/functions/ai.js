/**
 * PeadsCal AI — text tasks endpoint (Netlify Function).
 *
 * POST /.netlify/functions/ai
 * Header (optional): x-user-gemini-key — the caller's OWN Gemini API key
 * (BYOK). When present it is used for this request only; it is never
 * logged, never stored and never echoed back. Without it the server's
 * GEMINI_API_KEY environment variable is used.
 *
 * Body: { task, ... } — one of:
 *   { task: "ping" }
 *       → { ok: true, model } — tiny key/connectivity test.
 *   { task: "explain", lang: "en"|"ur",
 *     items: [{ name, value, unit, flag, rangeLow?, rangeHigh? }],
 *     notes?: string[] }
 *       → { ok: true, text, model } — plain-language explanation of the
 *         given lab results. The prompt forbids any number that is not
 *         in the supplied data, and the client re-verifies every number
 *         in the reply against the data before showing it.
 *   { task: "chat", question: string,
 *     entries?: [{ name, genericName?, category?, indications?,
 *                  doses?: string[], warnings?, notes?, reference? }],
 *     localVerdict?: string }
 *       → { ok: true, text, model } — grounded Q&A. The model may answer
 *         ONLY from `entries` / `localVerdict`; the prompt requires the
 *         fixed refusal sentence when the data does not cover the
 *         question, and forbids inventing any dose or number.
 *   { task: "general", question: string }
 *       → { ok: true, text, model } — v14 general-knowledge answer for
 *         a question the app's data does not cover. The prompt forbids
 *         doses and per-kg quantities outright (doses only ever come
 *         from the app's verified data); the client labels the answer
 *         as general knowledge and screens it for dose patterns.
 *   { task: "handover", notes: string }
 *       → { ok: true, fields: { <stich key>: string }, model } — the raw
 *         notes re-arranged into the app's STICH handover fields. Values
 *         are copied from the notes only; absent fields come back "".
 *   { task: "vial", image: string (data URL), focus?: "name" }
 *       → { ok: true, drugName, concentrationText, allText, model } —
 *         the drug name and concentration read off a vial / ampoule /
 *         syringe label photo, plus every legible word on the label
 *         (allText, prompt v2) so the app can locally match a name the
 *         reader missed. focus:"name" asks for a name-focused re-read.
 *         The image is used for this one call only and is
 *         never stored; the app compares the reading against its own
 *         formulary and the nurse confirms it before anything is
 *         accepted. Shares the same daily free quota as Lab Scan.
 *
 * PRIVACY: processing is strictly IN-MEMORY. Nothing in the request —
 * payload, question, notes or API key — is stored, written to disk or
 * logged (this function contains no logging of payloads at all; error
 * responses carry only a generic message/code).
 *
 * FREE-QUOTA MODEL ROTATION: identical to lab-scan.js — the models are
 * tried in MODELS order (the proven model for this key first) and the
 * function moves to the next one on HTTP 429 (quota), HTTP 404 (model
 * not available to this project's key) or a per-model timeout. If every
 * model fails with 429 it returns HTTP 429 with
 * { error: "QUOTA_EXHAUSTED", code: "QUOTA_EXHAUSTED" } so the app can
 * say today's free AI answers are finished and land on its local
 * fallback. A caller-supplied (BYOK) key that Google rejects (HTTP
 * 400/401/403) returns { code: "BAD_USER_KEY" } immediately — rotating
 * models cannot fix a bad key.
 */

// NOTE on model IDs and order: same list, same order and same reasoning
// as netlify/functions/lab-scan.js — "gemini-3-flash-preview" is the
// PROVEN worker on this key; the Lite models sit after it as high-quota
// fallbacks. No new model IDs are introduced here.
const MODELS = ["gemini-3-flash-preview", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-2.5-flash-lite"];

// Per-model timeout: a hung model must not eat the whole request — on
// timeout the function rotates to the next model instead. The env
// override exists only so the unit tests can exercise the timeout path
// quickly; production uses the same 45s as lab-scan.js.
const MODEL_TIMEOUT_MS = (() => {
  const v = parseInt(process.env.AI_MODEL_TIMEOUT_MS || "", 10);
  return Number.isFinite(v) && v > 0 ? v : 45_000;
})();

// Text tasks are small — nothing like the multi-MB image payloads of
// lab-scan. Anything larger than this is not a legitimate AI request.
const MAX_BODY_CHARS = 64_000;
// The "vial" task carries one base64 label photo, so it alone may
// exceed MAX_BODY_CHARS — but never this absolute ceiling.
const HARD_CAP_CHARS = 9_000_000;
const MAX_TEXT_CHARS = 12_000; // one reply / one field, sanitised cap
const MAX_ITEMS = 40; // explain items
const MAX_ENTRIES = 5; // chat grounding entries

const REFUSAL = "This information is not in the app's data — please check the formulary.";

const STICH_KEYS = [
  "patient",
  "surgery",
  "anaesthesia",
  "lines",
  "ventilation",
  "infusions",
  "drains",
  "pacing",
  "problems",
  "plan",
];

function json(statusCode, obj) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(obj),
  };
}

const str = (v, cap) => (typeof v === "string" ? v.slice(0, cap) : "");
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

/**
 * Cut a model reply back to its last complete sentence. Used when the
 * model hit the output-token cap (finishReason MAX_TOKENS) — a reply
 * must never reach the nurse cut off mid-sentence or mid-word. If no
 * sentence boundary exists, the text is returned unchanged and the
 * client's own truncation guard decides (it can substitute the
 * complete locally-grounded text).
 */
function finishAtSentence(text) {
  const t = text.trim();
  const cut = Math.max(
    t.lastIndexOf(". "),
    t.lastIndexOf("! "),
    t.lastIndexOf("? "),
    t.lastIndexOf(".\n"),
    t.lastIndexOf("!\n"),
    t.lastIndexOf("?\n"),
  );
  if (cut > 0) return t.slice(0, cut + 1).trim();
  if (/[.!?…]["'”']?$/.test(t)) return t;
  return t;
}

/** Split a "data:<mime>;base64,<data>" URL — same helper as lab-scan.js. */
function splitDataUrl(u) {
  if (typeof u !== "string") return null;
  const m = u.match(/^data:([^;,]+)?(;base64)?,([\s\S]*)$/);
  if (!m || !m[2]) return null;
  return { mimeType: m[1] || "image/jpeg", data: m[3] };
}

function buildPrompt(body) {
  const task = body.task;

  if (task === "ping") {
    return { prompt: "Reply with exactly: OK", jsonMode: false };
  }

  if (task === "explain") {
    const lang = body.lang === "ur" ? "ur" : "en";
    const items = (Array.isArray(body.items) ? body.items : []).slice(0, MAX_ITEMS).map((it) => ({
      name: str(it && it.name, 80),
      value: it && (typeof it.value === "number" || typeof it.value === "string") ? String(it.value).slice(0, 40) : "",
      unit: str(it && it.unit, 24),
      flag: str(it && it.flag, 24),
      rangeLow: num(it && it.rangeLow),
      rangeHigh: num(it && it.rangeHigh),
    }));
    if (items.length === 0) return null;
    const notes = (Array.isArray(body.notes) ? body.notes : [])
      .slice(0, 12)
      .map((n) => str(n, 400))
      .filter(Boolean);
    const lines = items.map(
      (it) =>
        `- ${it.name}: ${it.value}${it.unit ? ` ${it.unit}` : ""} — flag: ${it.flag || "none"}${
          it.rangeLow !== undefined && it.rangeHigh !== undefined ? ` — reference range: ${it.rangeLow}–${it.rangeHigh}${it.unit ? ` ${it.unit}` : ""}` : ""
        }`,
    );
    const prompt = [
      "You explain laboratory results to a nurse in simple, plain words.",
      lang === "ur"
        ? "Write the explanation in Roman Urdu (Urdu written in Latin letters, like: 'Potassium zyada he — dil ki dharkan ke liye khatarnak ho sakta he, foran senior ko batayein.')."
        : "Write the explanation in simple English.",
      "Results (the ONLY data you may use):",
      ...lines,
      ...(notes.length ? ["App's own interpretation notes (also data you may use):", ...notes.map((n) => `- ${n}`)] : []),
      "Rules:",
      "- Explain what each abnormal result means and why it matters, one short paragraph or a few short lines per result. Normal results need only a brief mention.",
      "- NEVER write any number, digit, dose, count or quantity that is not in the data above. If you need a count, write it as a word (two, three), never as a digit.",
      "- NEVER recommend a drug dose or a specific treatment dose. You may say to inform the senior doctor / follow the unit protocol.",
      "- Do not diagnose. Describe what the pattern means and what to watch.",
      "- Keep it short and clear. No headings, no markdown tables.",
    ].join("\n");
    return { prompt, jsonMode: false };
  }

  if (task === "chat") {
    const question = str(body.question, 1000).trim();
    if (!question) return null;
    const entries = (Array.isArray(body.entries) ? body.entries : []).slice(0, MAX_ENTRIES).map((e) => ({
      name: str(e && e.name, 80),
      genericName: str(e && e.genericName, 80),
      category: str(e && e.category, 40),
      indications: (Array.isArray(e && e.indications) ? e.indications : []).slice(0, 8).map((s) => str(s, 160)).filter(Boolean),
      doses: (Array.isArray(e && e.doses) ? e.doses : []).slice(0, 8).map((s) => str(s, 400)).filter(Boolean),
      warnings: (Array.isArray(e && e.warnings) ? e.warnings : []).slice(0, 6).map((s) => str(s, 240)).filter(Boolean),
      notes: str(e && e.notes, 6000),
      reference: str(e && e.reference, 120),
    }));
    const localVerdict = str(body.localVerdict, 1200).trim();
    const dataBlock = [];
    if (localVerdict) dataBlock.push(`LOCAL VERDICT (calculated by the app itself from its verified data):\n${localVerdict}`);
    entries.forEach((e, i) => {
      dataBlock.push(
        [
          `ENTRY ${i + 1}: ${e.name}${e.genericName ? ` (${e.genericName})` : ""}${e.category ? ` — ${e.category}` : ""}`,
          e.indications.length ? `Indications: ${e.indications.join("; ")}` : "",
          e.doses.length ? `Doses:\n${e.doses.map((d) => `  • ${d}`).join("\n")}` : "",
          e.warnings.length ? `Warnings: ${e.warnings.join("; ")}` : "",
          e.notes ? `Notes: ${e.notes}` : "",
          e.reference ? `Reference: ${e.reference}` : "",
        ]
          .filter(Boolean)
          .join("\n"),
      );
    });
    const prompt = [
      "You are the PeadsCal Assistant inside a paediatric ICU drug-reference app. You answer a nurse's question using ONLY the verified app data given below.",
      `Question: ${question}`,
      dataBlock.length ? `Verified app data:\n${dataBlock.join("\n\n")}` : "Verified app data: NONE was provided for this question.",
      "Rules — follow them exactly:",
      "- Answer ONLY from the verified app data above. NEVER invent, guess, recall from memory or calculate any dose, number, range or fact that is not written in the data above.",
      `- If the data above does not answer the question — or no data was provided and the question asks for a dose, a number or drug facts — reply with exactly this sentence and nothing else: "${REFUSAL}"`,
      "- If a LOCAL VERDICT is provided, your whole job is to repeat that verdict in simple, friendly words. Do not change, add or remove any number in it.",
      "- NEVER write any number or digit that does not appear in the data above. If you need a count, write it as a word (two, three), never as a digit.",
      "- Keep the answer short: a few lines at most. Simple English or Roman Urdu matching the question's language.",
      "- For a 'what is' question, give the entry's complete explanation (its Notes intro) in full — do not stop halfway through it; summarise the later sections briefly AFTER the complete explanation if space is short.",
      "- ALWAYS finish your final sentence. Never stop mid-sentence or mid-word.",
      "- When the answer uses an ENTRY, end with its Reference line exactly as given.",
      "- Do not add disclaimers; the app shows its own.",
    ].join("\n");
    return { prompt, jsonMode: false };
  }

  if (task === "general") {
    // v14: general-knowledge answers for questions the app's own data
    // does not cover. The client labels these answers clearly as
    // "general knowledge — not app-verified" and records the question
    // in the on-device gap list for the verify-and-add pipeline.
    // DOSES ARE STILL FORBIDDEN here: any dose must come from the
    // app's verified data, never from the model's memory. The client
    // additionally screens the reply for dose patterns and discards
    // the answer if one appears.
    const question = str(body.question, 1000).trim();
    if (!question) return null;
    const prompt = [
      "You are the PeadsCal Assistant inside a paediatric ICU reference app. The app's own verified data does NOT cover this question, so you answer from general medical and nursing knowledge.",
      `Question: ${question}`,
      "Rules — follow them exactly:",
      "- Answer the question briefly and clearly, in simple language, matching the question's language (English or Roman Urdu). A few lines at most.",
      "- NEVER state a drug dose, dose range, infusion rate or any per-kg quantity. If the question asks for a dose or a dosing number, reply that doses must be checked in the app's formulary and drug pages — do not provide the number yourself.",
      "- General physiology, definitions, concepts, procedures and exam knowledge are fine. No patient-specific advice; speak in general terms.",
      "- Do not invent references or quote guideline numbers you are unsure of; keep to well-established knowledge.",
      "- Do not add disclaimers; the app labels this answer itself.",
    ].join("\n");
    return { prompt, jsonMode: false };
  }

  if (task === "handover") {
    const notes = str(body.notes, 6000).trim();
    if (!notes) return null;
    const prompt = [
      "You re-arrange a nurse's rough handover notes into fixed fields. You copy information from the notes ONLY — never invent, infer or add anything that is not written in the notes.",
      `Return ONLY a JSON object with exactly these keys: ${STICH_KEYS.map((k) => `"${k}"`).join(", ")}.`,
      "Field meanings:",
      "- patient: patient summary (age/weight/bed/diagnosis as written)",
      "- surgery: surgery / procedure done",
      "- anaesthesia: anaesthesia and analgesia given",
      "- lines: monitoring lines and access (central line, arterial line, LA line, other)",
      "- ventilation: ventilator / oxygen settings and status",
      "- infusions: infusions and drugs currently running, with rates exactly as written",
      "- drains: chest drains and outputs",
      "- pacing: pacing wires/mode, chest open or closed, other devices",
      "- problems: anticipated problems / concerns",
      "- plan: care plan, targets, pending jobs",
      "Rules:",
      "- Every value is a string copied or lightly re-worded from the notes, keeping every number EXACTLY as written.",
      '- If the notes say nothing about a field, return "" for it. Never guess.',
      "- No extra keys, no commentary, JSON only.",
      "Notes:",
      notes,
    ].join("\n");
    return { prompt, jsonMode: true };
  }

  if (task === "vial") {
    const img = splitDataUrl(body.image);
    if (!img || !img.data) return null;
    // Prompt v2 (v14): also returns "allText" — every legible word on the
    // label — so when the name field itself comes back empty (small or
    // curved print, while the big concentration digits read fine), the
    // app can match the label text against its own drug list locally and
    // SUGGEST a name for the nurse to confirm. The no-guess rule is
    // unchanged: the model still returns "" rather than completing a
    // name from memory, and a human always confirms before comparison.
    // A second pass may arrive with focus:"name" — the first pass read
    // the concentration but not the name; the prompt then asks the model
    // to look specifically for the medicine name (generic or brand).
    const focusName = body.focus === "name";
    const prompt = [
      "You read a photograph of a medicine vial, ampoule or syringe label.",
      'Return ONLY a JSON object with exactly these keys: "drugName", "concentrationText", "allText".',
      "- drugName: the medicine name printed on the label, exactly as printed (generic name if shown, otherwise the brand name as printed).",
      '- concentrationText: the concentration or strength exactly as printed on the label (for example "1 mg/mL", "10 mg/2 mL", "100 units/mL").',
      "- allText: every word and number you can read anywhere on the label, in reading order, separated by spaces. Include small print if legible.",
      ...(focusName
        ? [
            "- A previous reading found the concentration but NOT the medicine name. Look specifically for the medicine name — check the whole label, including smaller print, text curved around the vial, and any brand name.",
          ]
        : []),
      '- If a field is not clearly legible in the photo, return "" for it. Never guess, never complete a name from memory.',
      "No extra keys, no commentary, JSON only.",
    ].join("\n");
    return { prompt, jsonMode: true, image: img };
  }

  return null;
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "POST only" });

  // BYOK first: a caller-supplied key wins over the server key. Header
  // names arrive lower-cased from Netlify, but check both spellings.
  const headers = event.headers || {};
  const rawUserKey = headers["x-user-gemini-key"] || headers["X-User-Gemini-Key"] || "";
  const userKey = typeof rawUserKey === "string" ? rawUserKey.trim() : "";
  const usingUserKey = userKey.length > 0;
  if (usingUserKey && (userKey.length < 10 || userKey.length > 200 || /\s/.test(userKey))) {
    return json(400, { error: "BAD_USER_KEY", code: "BAD_USER_KEY" });
  }
  const apiKey = usingUserKey ? userKey : process.env.GEMINI_API_KEY;
  if (!apiKey) return json(500, { error: "GEMINI_API_KEY is not configured on the server." });

  if (typeof event.body === "string" && event.body.length > HARD_CAP_CHARS) {
    return json(413, { error: "Request too large." });
  }
  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return json(400, { error: "Invalid JSON body." });
  }
  // The text tasks keep the small cap; only "vial" (a label photo) may
  // run up to the hard cap checked above.
  if (
    (!body || body.task !== "vial") &&
    typeof event.body === "string" &&
    event.body.length > MAX_BODY_CHARS
  ) {
    return json(413, { error: "Request too large." });
  }

  const built = buildPrompt(body || {});
  if (!built) return json(400, { error: "Unknown or incomplete task." });

  const requestBody = JSON.stringify({
    contents: [{
      parts: built.image
        ? [{ text: built.prompt }, { inline_data: { mime_type: built.image.mimeType, data: built.image.data } }]
        : [{ text: built.prompt }],
    }],
    generationConfig: built.jsonMode
      ? { responseMimeType: "application/json", temperature: 0 }
      : { temperature: 0.2, maxOutputTokens: 2048 },
  });

  // Try each model in order; rotate on HTTP 429 (quota / rate limit),
  // HTTP 404 (model not available to this key) or a per-model timeout —
  // the exact policy of lab-scan.js. A rejected BYOK key (400/401/403)
  // is returned immediately as BAD_USER_KEY: no model can fix it.
  let resp = null;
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
      if (err && (err.name === "AbortError" || err.name === "TimeoutError")) {
        allQuota = false;
        lastStatus = "timeout";
        resp = null;
        continue;
      }
      return json(502, { error: "Could not reach the AI service." });
    }
    if (usingUserKey && (resp.status === 400 || resp.status === 401 || resp.status === 403)) {
      return json(400, { error: "BAD_USER_KEY", code: "BAD_USER_KEY" });
    }
    if (resp.status === 429 || resp.status === 404) {
      if (resp.status !== 429) allQuota = false;
      lastStatus = resp.status;
      resp = null;
      continue;
    }
    servedModel = model;
    break;
  }

  if (!resp) {
    if (allQuota) {
      return json(429, { error: "QUOTA_EXHAUSTED", code: "QUOTA_EXHAUSTED" });
    }
    const lastDesc = lastStatus === "timeout" ? "timeout" : `HTTP ${lastStatus}`;
    return json(502, { error: `AI service error (${lastDesc}).` });
  }
  if (!resp.ok) return json(502, { error: `AI service error (HTTP ${resp.status}).` });

  const j = await resp.json().catch(() => null);
  const candidate = (j && j.candidates && j.candidates[0]) || null;
  const text =
    (candidate &&
      candidate.content &&
      (candidate.content.parts || []).map((p) => p.text || "").join("")) ||
    "";
  const finishReason = candidate ? candidate.finishReason : undefined;

  if (body.task === "vial") {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return json(502, { error: "AI service returned unreadable output." });
    }
    // Sanitise: the known keys only, strings only, length-capped.
    // An illegible label comes back as empty strings — the app then
    // lands on manual entry, never on a guessed value.
    return json(200, {
      ok: true,
      task: "vial",
      drugName: parsed && typeof parsed.drugName === "string" ? parsed.drugName.slice(0, 80) : "",
      concentrationText:
        parsed && typeof parsed.concentrationText === "string" ? parsed.concentrationText.slice(0, 60) : "",
      allText: parsed && typeof parsed.allText === "string" ? parsed.allText.slice(0, 800) : "",
      model: servedModel || undefined,
    });
  }

  if (body.task === "handover") {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return json(502, { error: "AI service returned unreadable output." });
    }
    // Sanitise: known keys only, strings only, length-capped. Anything
    // malformed is dropped, never passed through.
    const fields = {};
    for (const k of STICH_KEYS) {
      fields[k] = parsed && typeof parsed[k] === "string" ? parsed[k].slice(0, MAX_TEXT_CHARS / 4) : "";
    }
    return json(200, { ok: true, task: "handover", fields, model: servedModel || undefined });
  }

  let clean = text.trim().slice(0, MAX_TEXT_CHARS);
  // A token-capped reply is cut back to its last complete sentence —
  // never served to the user mid-sentence or mid-word.
  if (finishReason === "MAX_TOKENS") clean = finishAtSentence(clean);
  if (!clean) return json(502, { error: "AI service returned an empty reply." });
  return json(200, { ok: true, task: body.task, text: clean, model: servedModel || undefined });
};
