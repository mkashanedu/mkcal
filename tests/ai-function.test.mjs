/**
 * Unit tests for netlify/functions/ai.js — mocked global fetch, no network.
 * Run: node tests/ai-function.test.mjs
 * Covers: success path, BYOK key use, 429→rotate, 404→rotate,
 * timeout→rotate, all-429→QUOTA_EXHAUSTED, invalid user key, missing
 * server key, handover sanitising, oversized body.
 */
import { createRequire } from "node:module";
import assert from "node:assert";

const require = createRequire(import.meta.url);
const { handler } = require("../netlify/functions/ai.js");

const MODELS = ["gemini-3-flash-preview", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-2.5-flash-lite"];

let fetchCalls = [];
function mockFetch(impl) {
  fetchCalls = [];
  global.fetch = async (url, opts) => {
    fetchCalls.push({ url, opts });
    return impl(url, opts, fetchCalls.length);
  };
}
const okJson = (text) => ({
  status: 200,
  ok: true,
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }),
});
const errResp = (status) => ({ status, ok: false, json: async () => ({}) });
const ev = (body, headers = {}) => ({
  httpMethod: "POST",
  headers,
  body: typeof body === "string" ? body : JSON.stringify(body),
});

const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push(`PASS ${name}`);
  } catch (e) {
    results.push(`FAIL ${name}: ${e.message}`);
  }
}

process.env.GEMINI_API_KEY = "server-key-for-tests";

// v1 2026-12-21: AI photo features OFF by default. Prove the shipped
// default first (410, no upstream call), then enable the env so the
// engine maths below stays tested for a future re-enable.
delete process.env.AI_PHOTO_FEATURES_ENABLED;
await test("DISABLED default (no env) -> 410 FEATURE_DISABLED, no fetch", async () => {
  mockFetch(async () => okJson("OK"));
  const r = await handler(ev({ task: "ping" }));
  assert.equal(r.statusCode, 410);
  assert.equal(JSON.parse(r.body).code, "FEATURE_DISABLED");
  assert.equal(fetchCalls.length, 0);
});
await test("DISABLED explicit false -> 410 for vial too, no fetch", async () => {
  process.env.AI_PHOTO_FEATURES_ENABLED = "false";
  mockFetch(async () => okJson("OK"));
  const r = await handler(ev({ task: "vial", image: "data:image/jpeg;base64,AAAA" }));
  assert.equal(r.statusCode, 410);
  assert.equal(fetchCalls.length, 0);
});
process.env.AI_PHOTO_FEATURES_ENABLED = "true";

await test("ping success uses server key + first model", async () => {
  mockFetch(async () => okJson("OK"));
  const r = await handler(ev({ task: "ping" }));
  assert.equal(r.statusCode, 200);
  const b = JSON.parse(r.body);
  assert.equal(b.ok, true);
  assert.equal(b.model, MODELS[0]);
  assert.equal(fetchCalls.length, 1);
  assert.equal(fetchCalls[0].opts.headers["x-goog-api-key"], "server-key-for-tests");
  assert.ok(fetchCalls[0].url.includes(MODELS[0]));
});

await test("BYOK header key is used instead of server key", async () => {
  mockFetch(async () => okJson("OK"));
  const r = await handler(ev({ task: "ping" }, { "x-user-gemini-key": "user-key-1234567890" }));
  assert.equal(r.statusCode, 200);
  assert.equal(fetchCalls[0].opts.headers["x-goog-api-key"], "user-key-1234567890");
});

await test("429 rotates to next model and succeeds", async () => {
  mockFetch(async (_u, _o, n) => (n === 1 ? errResp(429) : okJson("OK")));
  const r = await handler(ev({ task: "ping" }));
  assert.equal(r.statusCode, 200);
  const b = JSON.parse(r.body);
  assert.equal(b.text, "OK");
  assert.equal(b.model, MODELS[1]);
  assert.equal(fetchCalls.length, 2);
});

await test("404 rotates to next model and succeeds", async () => {
  mockFetch(async (_u, _o, n) => (n === 1 ? errResp(404) : okJson("OK")));
  const r = await handler(ev({ task: "ping" }));
  assert.equal(r.statusCode, 200);
  assert.equal(JSON.parse(r.body).model, MODELS[1]);
});

await test("timeout rotates to next model and succeeds", async () => {
  mockFetch(async (_u, _o, n) => {
    if (n === 1) {
      const e = new Error("timed out");
      e.name = "TimeoutError";
      throw e;
    }
    return okJson("OK");
  });
  const r = await handler(ev({ task: "ping" }));
  assert.equal(r.statusCode, 200);
  assert.equal(JSON.parse(r.body).model, MODELS[1]);
});

await test("all models 429 → QUOTA_EXHAUSTED", async () => {
  mockFetch(async () => errResp(429));
  const r = await handler(ev({ task: "ping" }));
  assert.equal(r.statusCode, 429);
  const b = JSON.parse(r.body);
  assert.equal(b.code, "QUOTA_EXHAUSTED");
  assert.equal(fetchCalls.length, MODELS.length);
});

await test("invalid user key (Google 400 naming the key) → BAD_USER_KEY, no rotation", async () => {
  // Loop 8D: a BYOK 400 is BAD_USER_KEY only when the upstream
  // body names the API key (mirror of lab-scan.js).
  mockFetch(async () => ({
    status: 400, ok: false,
    json: async () => ({}),
    text: async () => "API key not valid. Please pass a valid API key.",
  }));
  const r = await handler(ev({ task: "ping" }, { "x-user-gemini-key": "bad-key-1234567890" }));
  assert.equal(r.statusCode, 400);
  assert.equal(JSON.parse(r.body).code, "BAD_USER_KEY");
  assert.equal(fetchCalls.length, 1);
});

await test("malformed user key → BAD_USER_KEY without any fetch", async () => {
  mockFetch(async () => okJson("OK"));
  const r = await handler(ev({ task: "ping" }, { "x-user-gemini-key": "short" }));
  assert.equal(r.statusCode, 400);
  assert.equal(JSON.parse(r.body).code, "BAD_USER_KEY");
  assert.equal(fetchCalls.length, 0);
});

await test("AI answer tasks disabled → 410, no fetch", async () => {
  // User decision 2026-12-13: Assistant AI answers off. chat /
  // general / explain / handover are rejected server-side.
  mockFetch(async () => okJson("should never be called"));
  for (const task of ["chat", "general", "explain", "handover"]) {
    const r = await handler(ev({ task, question: "Paracetamol dose?", notes: "bed 4", items: [{ name: "Potassium", value: 6.1 }] }));
    assert.equal(r.statusCode, 410, task);
    assert.equal(JSON.parse(r.body).code, "AI_ANSWERS_DISABLED", task);
  }
  assert.equal(fetchCalls.length, 0);
});


await test("missing server key → clean 500", async () => {
  delete process.env.GEMINI_API_KEY;
  mockFetch(async () => okJson("OK"));
  const r = await handler(ev({ task: "ping" }));
  assert.equal(r.statusCode, 500);
  assert.equal(fetchCalls.length, 0);
  process.env.GEMINI_API_KEY = "server-key-for-tests";
});

await test("oversized body → 413", async () => {
  mockFetch(async () => okJson("OK"));
  const r = await handler(ev({ task: "ping", question: "x".repeat(70_000) }));
  assert.equal(r.statusCode, 413);
  assert.equal(fetchCalls.length, 0);
});

await test("unknown task → 400", async () => {
  mockFetch(async () => okJson("OK"));
  const r = await handler(ev({ task: "nope" }));
  assert.equal(r.statusCode, 400);
});

// ─── vial task ───────────────────────────────────────────────────────────────
// A >64k body is legitimate here: the payload is a base64 label photo.
const VIAL_IMAGE = `data:image/jpeg;base64,${"A".repeat(100_000)}`;

await test("vial success: parses the label JSON and sends the image inline", async () => {
  mockFetch(async () => okJson(JSON.stringify({ drugName: "Adrenaline", concentrationText: "1 mg/mL", evil: "drop me" })));
  const r = await handler(ev({ task: "vial", image: VIAL_IMAGE }));
  assert.equal(r.statusCode, 200);
  const b = JSON.parse(r.body);
  assert.equal(b.ok, true);
  assert.equal(b.task, "vial");
  assert.equal(b.drugName, "Adrenaline");
  assert.equal(b.concentrationText, "1 mg/mL");
  assert.ok(!("evil" in b)); // unknown keys never pass through
  assert.equal(b.model, MODELS[0]);
  // the photo actually went to the model as an inline_data part, in JSON mode
  const sent = JSON.parse(fetchCalls[0].opts.body);
  assert.equal(sent.contents[0].parts.length, 2);
  assert.equal(sent.contents[0].parts[1].inline_data.mime_type, "image/jpeg");
  assert.equal(sent.contents[0].parts[1].inline_data.data.length, 100_000);
  assert.equal(sent.generationConfig.responseMimeType, "application/json");
});

await test("vial 429 rotates to next model and succeeds", async () => {
  mockFetch(async (_u, _o, n) => (n === 1 ? errResp(429) : okJson(JSON.stringify({ drugName: "Dopamine", concentrationText: "40 mg/mL" }))));
  const r = await handler(ev({ task: "vial", image: VIAL_IMAGE }));
  assert.equal(r.statusCode, 200);
  const b = JSON.parse(r.body);
  assert.equal(b.drugName, "Dopamine");
  assert.equal(b.model, MODELS[1]);
  assert.equal(fetchCalls.length, 2);
});

await test("vial all models 429 → QUOTA_EXHAUSTED", async () => {
  mockFetch(async () => errResp(429));
  const r = await handler(ev({ task: "vial", image: VIAL_IMAGE }));
  assert.equal(r.statusCode, 429);
  assert.equal(JSON.parse(r.body).code, "QUOTA_EXHAUSTED");
  assert.equal(fetchCalls.length, MODELS.length);
});

await test("vial without a valid image → 400, no fetch", async () => {
  mockFetch(async () => okJson("OK"));
  const r1 = await handler(ev({ task: "vial" }));
  assert.equal(r1.statusCode, 400);
  const r2 = await handler(ev({ task: "vial", image: "not-a-data-url" }));
  assert.equal(r2.statusCode, 400);
  assert.equal(fetchCalls.length, 0);
});

await test("vial unreadable model output → 502", async () => {
  mockFetch(async () => okJson("I see a vial of something"));
  const r = await handler(ev({ task: "vial", image: VIAL_IMAGE }));
  assert.equal(r.statusCode, 502);
});

await test("vial beyond the hard cap → 413", async () => {
  mockFetch(async () => okJson("OK"));
  const huge = `data:image/jpeg;base64,${"A".repeat(9_100_000)}`;
  const r = await handler(ev({ task: "vial", image: huge }));
  assert.equal(r.statusCode, 413);
  assert.equal(fetchCalls.length, 0);
});

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
