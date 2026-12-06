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
 *            uncertain?: ["<key>", ...], model?: "<model id that served>" }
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
 * Environment variables). Without it the endpoint returns a clean error and
 * the app falls back to manual entry — the Lab Scan tool is fully usable
 * without this function.
 *
 * PRIVACY — patient data: processing is strictly IN-MEMORY. Uploaded
 * photos/PDFs and the extracted values are never stored, never written to
 * disk and never logged (this function contains no logging of payloads at
 * all — error responses carry only a generic message/code). For photos the
 * client requires the user to black out the patient name / MR number
 * before sending and downscales them; a PDF cannot be blacked out in the
 * app, so the client warns the user that the PDF is sent as-is before it
 * is uploaded. The only response is the extracted values object.
 *
 * FREE-QUOTA MODEL ROTATION: Google's free tier gives each model its
 * own daily quota, and not every model is available to every project's
 * key. The function tries the models in MODELS order — the PROVEN model
 * for this key first, so the normal path makes exactly one call — and
 * moves to the next one on a quota / rate-limit response (HTTP 429),
 * when a model is not available to this project's key (HTTP 404), or
 * when a model exceeds the per-model timeout (MODEL_TIMEOUT_MS) — other
 * errors are returned immediately. If every model fails with 429 it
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

/** Split a data URL (or raw base64) into { mimeType, data } for one file. */
function splitDataUrl(raw, fallbackMime) {
  if (typeof raw !== "string" || raw.length === 0) return null;
  const m = /^data:([a-zA-Z0-9.+-]+\/[a-zA-Z0-9.+-]+);base64,([\s\S]*)$/.exec(raw);
  if (m) return { mimeType: m[1], data: m[2] };
  return { mimeType: fallbackMime, data: raw };
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "POST only" });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return json(500, { error: "GEMINI_API_KEY is not configured on the server." });

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return json(400, { error: "Invalid JSON body." });
  }

  const { image, images, pdf, panel, analytes, panels } = body || {};
  if (!Array.isArray(analytes) || analytes.length === 0) {
    return json(400, { error: "analytes are required." });
  }

  // Collect the file parts: one PDF, or 1–3 photos of the same report.
  const parts = [];
  if (pdf) {
    const f = splitDataUrl(pdf, "application/pdf");
    if (!f || f.mimeType !== "application/pdf") return json(400, { error: "pdf must be an application/pdf file." });
    if (f.data.length > MAX_PART_BYTES) return json(413, { error: "PDF too large." });
    parts.push({ inline_data: { mime_type: "application/pdf", data: f.data } });
  } else {
    const rawList = Array.isArray(images) && images.length > 0 ? images : image ? [image] : [];
    if (rawList.length === 0) return json(400, { error: "image, images or pdf is required." });
    if (rawList.length > MAX_IMAGES) return json(400, { error: `At most ${MAX_IMAGES} photos per report.` });
    let total = 0;
    for (const raw of rawList) {
      const f = splitDataUrl(raw, "image/jpeg");
      if (!f || !/^image\//.test(f.mimeType)) return json(400, { error: "photos must be image files." });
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
        `- ${a.key}: ${a.name}${a.unit ? ` (${a.unit})` : ""}${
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
    'Return ONLY a JSON object of the form {"detectedPanel": "<panel id or null>", "values": {"<key>": <number|string|array|null>}, "uncertain": ["<key>", ...]}.',
    "Rules:",
    "- Use the analyte KEY exactly as given.",
    "- Numeric values: return a plain number (no units, no commas, no ranges). Convert nothing; report the units printed on the report only if they match the requested unit — if the printed unit differs, still return the number as printed.",
    "- If the same analyte appears more than once with the SAME value, return that value once. If it appears with DIFFERENT values, return ALL of them as an array in the order seen (e.g. [5.9, 6.4]) — never choose between conflicting values yourself.",
    "- If a value is not present or not clearly legible, return null for it. NEVER guess, infer or calculate a value that is not printed.",
    '- "uncertain": list the key of every value you DID read but had to read from a blurry, partially legible, shadowed or partly cut-off area — anywhere your reading might be wrong. A value you are confident about must NOT be listed. If a value was too unclear to read at all, return null for it instead of listing it. If nothing was hard to read, return an empty array.',
    "- Ignore patient identifiers; extract only the listed analytes.",
  ].join("\n");

  const requestBody = JSON.stringify({
    contents: [{ parts: [{ text: prompt }, ...parts] }],
    generationConfig: { responseMimeType: "application/json", temperature: 0 },
  });

  // Try each model in order; rotate on HTTP 429 (quota / rate limit),
  // HTTP 404 (model not available to this project's API key — for our
  // purposes the same as quota-gone: this model cannot serve us) or a
  // per-model timeout (the model hung past MODEL_TIMEOUT_MS). Any other
  // error is returned immediately, no rotation.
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
        // This model hung past the per-model timeout — a rotatable
        // failure, not a dead service: record it and try the next one.
        allQuota = false;
        lastStatus = "timeout";
        resp = null;
        continue;
      }
      return json(502, { error: "Could not reach the vision service." });
    }
    if (resp.status === 429 || resp.status === 404) {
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
    const lastDesc = lastStatus === "timeout" ? "timeout" : `HTTP ${lastStatus}`;
    return json(502, { error: `Vision service error (${lastDesc}).` });
  }
  if (!resp.ok) return json(502, { error: `Vision service error (HTTP ${resp.status}).` });

  const j = await resp.json().catch(() => null);
  const text =
    (j &&
      j.candidates &&
      j.candidates[0] &&
      j.candidates[0].content &&
      (j.candidates[0].content.parts || []).map((p) => p.text || "").join("")) ||
    "";

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return json(502, { error: "Vision service returned unreadable output." });
  }

  // Sanitise: only known keys; values may be number/string/null, or an
  // array of DISTINCT numbers/strings (a genuine multi-photo conflict).
  const allowed = new Set(analytes.map((a) => a.key));
  const values = {};
  const raw = parsed && typeof parsed.values === "object" && parsed.values ? parsed.values : {};
  for (const [k, v] of Object.entries(raw)) {
    if (!allowed.has(k)) continue;
    if (v === null || typeof v === "number" || typeof v === "string") {
      values[k] = v;
    } else if (Array.isArray(v)) {
      const distinct = [...new Set(v.filter((x) => typeof x === "number" || typeof x === "string"))].slice(0, 4);
      if (distinct.length === 1) values[k] = distinct[0];
      else if (distinct.length > 1) values[k] = distinct;
    }
  }

  // Sanitise the model's certainty marks the same way: known keys only,
  // strings only, de-duplicated, and only for keys that actually got a
  // value (a null/unread value is already "not read" — flagging it as
  // uncertain would be noise). Anything malformed is dropped, never
  // passed through — the values object above is unaffected by this block.
  const uncertain = [];
  if (Array.isArray(parsed && parsed.uncertain)) {
    for (const k of parsed.uncertain) {
      if (typeof k !== "string" || !allowed.has(k)) continue;
      if (!(k in values) || values[k] === null) continue;
      if (!uncertain.includes(k)) uncertain.push(k);
    }
  }

  return json(200, {
    detectedPanel: typeof parsed.detectedPanel === "string" ? parsed.detectedPanel : undefined,
    values,
    uncertain,
    model: servedModel || undefined,
  });
};
