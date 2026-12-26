import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  discoverAvailableModels,
  normalizeApiKey,
  parseJsonFromModelText,
  redactApiKey,
  testGeminiConnection,
} from "@/lib/gemini";
import { MAX_CONFIDENCE, analyzePatientCase } from "@/lib/neuro-engine";
import { diagnosisCache } from "@/lib/cache";
import { DEMO_CASES } from "@/lib/demo-cases";

const FAKE_KEY = "AIzaSyFakeTestKeyNotReal_1234567890";

describe("Gemini key normalization & redaction", () => {
  it("strips accidental whitespace, quotes, and Bearer prefix", () => {
    expect(normalizeApiKey(`  "Bearer ${FAKE_KEY}"  `)).toBe(FAKE_KEY);
    expect(normalizeApiKey(`'${FAKE_KEY}\n'`)).toBe(FAKE_KEY);
  });

  it("redacts exact keys, AIza patterns, query params, and header values", () => {
    const raw = `Error calling ?key=${FAKE_KEY} with x-goog-api-key: ${FAKE_KEY} and other AIzaSyAnotherFake_9876543210`;
    const safe = redactApiKey(raw, FAKE_KEY);
    expect(safe).not.toContain(FAKE_KEY);
    expect(safe).not.toContain("AIzaSyAnotherFake_9876543210");
    expect(safe).toContain("[REDACTED_KEY]");
  });

  it("parses JSON wrapped in markdown code fences safely", () => {
    const parsed = parseJsonFromModelText('```json\n{"differential_diagnoses":[]}\n```') as {
      differential_diagnoses: unknown[];
    };
    expect(Array.isArray(parsed.differential_diagnoses)).toBe(true);
  });
});

describe("discoverAvailableModels & testGeminiConnection", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("filters out embeddings/tts/deprecated models and ranks newest active flash first", async () => {
    globalThis.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          models: [
            { name: "models/gemini-2.0-flash", supportedGenerationMethods: ["generateContent"] },
            { name: "models/text-embedding-004", supportedGenerationMethods: ["embedContent"] },
            { name: "models/gemini-2.5-flash-preview-tts", supportedGenerationMethods: ["generateContent"] },
            { name: "models/gemini-2.5-flash", supportedGenerationMethods: ["generateContent"] },
            { name: "models/gemini-3.5-flash-lite", supportedGenerationMethods: ["generateContent"] },
          ],
        }),
        { status: 200 }
      )
    ) as unknown as typeof fetch;

    const { models } = await discoverAvailableModels(FAKE_KEY);
    expect(models[0]).toBe("gemini-3.5-flash-lite");
    expect(models).not.toContain("gemini-2.0-flash");
    expect(models).not.toContain("text-embedding-004");
    expect(models).not.toContain("gemini-2.5-flash-preview-tts");
  });

  it("returns missing_key error when blank without making network calls", async () => {
    const spy = vi.fn();
    globalThis.fetch = spy as unknown as typeof fetch;
    const res = await testGeminiConnection("   ");
    expect(res.ok).toBe(false);
    expect(res.code).toBe("missing_key");
    expect(spy).not.toHaveBeenCalled();
  });

  it("discovers active model, sends key via x-goog-api-key header, and succeeds on 200", async () => {
    const spy = vi.fn(async (url: string, init?: RequestInit) => {
      if (String(url).includes("/models?pageSize=")) {
        return new Response(
          JSON.stringify({
            models: [
              { name: "models/gemini-3.8-flash", supportedGenerationMethods: ["generateContent"] },
            ],
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ candidates: [] }), { status: 200 });
    });
    globalThis.fetch = spy as unknown as typeof fetch;

    const res = await testGeminiConnection(`  "${FAKE_KEY}"  `);
    expect(res.ok).toBe(true);
    expect(res.model).toBe("gemini-3.8-flash");
    expect(spy).toHaveBeenCalledTimes(2);

    const [genUrl, genInit] = spy.mock.calls[1];
    expect(String(genUrl)).toContain("gemini-3.8-flash:generateContent");
    expect(String(genUrl)).not.toContain("key=");
    expect((genInit?.headers as Record<string, string>)["x-goog-api-key"]).toBe(FAKE_KEY);
    expect(res.message).not.toContain(FAKE_KEY);
  });

  it("auto-falls back when first candidate model returns 404", async () => {
    const spy = vi.fn(async (url: string) => {
      const u = String(url);
      if (u.includes("/models?pageSize=")) {
        return new Response(JSON.stringify({ models: [] }), { status: 200 });
      }
      if (u.includes("gemini-3.5-flash-lite")) {
        return new Response(JSON.stringify({ error: { message: "Model not found" } }), { status: 404 });
      }
      return new Response(JSON.stringify({ candidates: [] }), { status: 200 });
    });
    globalThis.fetch = spy as unknown as typeof fetch;

    const res = await testGeminiConnection(FAKE_KEY);
    expect(res.ok).toBe(true);
    expect(res.model).toBe("gemini-2.5-flash-lite");
  });

  it("retries next faster model on AbortError timeout and succeeds if second responds", async () => {
    const spy = vi.fn(async (url: string) => {
      const u = String(url);
      if (u.includes("/models?pageSize=")) {
        return new Response(
          JSON.stringify({
            models: [
              { name: "models/gemini-3.5-flash-lite", supportedGenerationMethods: ["generateContent"] },
              { name: "models/gemini-3.8-flash", supportedGenerationMethods: ["generateContent"] },
            ],
          }),
          { status: 200 }
        );
      }
      if (u.includes("gemini-3.5-flash-lite")) {
        const err = new Error("Aborted");
        err.name = "AbortError";
        throw err;
      }
      return new Response(JSON.stringify({ candidates: [] }), { status: 200 });
    });
    globalThis.fetch = spy as unknown as typeof fetch;

    const res = await testGeminiConnection(FAKE_KEY);
    expect(res.ok).toBe(true);
    expect(res.model).toBe("gemini-3.8-flash");
  });

  it("verifies key via /models if generateContent pings transiently time out", async () => {
    globalThis.fetch = vi.fn(async (url: string) => {
      if (String(url).includes("/models?pageSize=")) {
        return new Response(
          JSON.stringify({
            models: [
              { name: "models/gemini-3.5-flash-lite", supportedGenerationMethods: ["generateContent"] },
            ],
          }),
          { status: 200 }
        );
      }
      const err = new Error("Aborted");
      err.name = "AbortError";
      throw err;
    }) as unknown as typeof fetch;

    const res = await testGeminiConnection(FAKE_KEY);
    expect(res.ok).toBe(true);
    expect(res.model).toBe("gemini-3.5-flash-lite");
    expect(res.message).toContain("verified with Google");
    expect(res.message).not.toContain(FAKE_KEY);
  });

  it("distinguishes 400 bad_request from 400 API_KEY_INVALID without leaking secret", async () => {
    globalThis.fetch = vi.fn(async (url: string) => {
      if (String(url).includes("/models?pageSize=")) {
        return new Response(JSON.stringify({ models: [] }), { status: 200 });
      }
      return new Response(
        JSON.stringify({ error: { message: `Unsupported field for ${FAKE_KEY}` } }),
        { status: 400 }
      );
    }) as unknown as typeof fetch;

    const badReq = await testGeminiConnection(FAKE_KEY);
    expect(badReq.ok).toBe(false);
    expect(badReq.code).toBe("bad_request");
    expect(badReq.message).not.toContain(FAKE_KEY);

    globalThis.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          error: {
            message: `API key not valid for ${FAKE_KEY}`,
            details: [{ reason: "API_KEY_INVALID" }],
          },
        }),
        { status: 400 }
      )
    ) as unknown as typeof fetch;

    const badKey = await testGeminiConnection(FAKE_KEY);
    expect(badKey.ok).toBe(false);
    expect(badKey.code).toBe("invalid_key");
    expect(badKey.message).not.toContain(FAKE_KEY);
  });

  it("classifies 429 as rate_limited and thrown error as network_error", async () => {
    globalThis.fetch = vi.fn(async () => new Response("rate limited", { status: 429 })) as unknown as typeof fetch;
    const limited = await testGeminiConnection(FAKE_KEY);
    expect(limited.ok).toBe(false);
    expect(limited.code).toBe("rate_limited");

    globalThis.fetch = vi.fn(async () => {
      throw new Error(`network down for ${FAKE_KEY}`);
    }) as unknown as typeof fetch;
    const failed = await testGeminiConnection(FAKE_KEY);
    expect(failed.ok).toBe(false);
    expect(failed.code).toBe("network_error");
    expect(failed.message).not.toContain(FAKE_KEY);
  });
});

describe("analyzePatientCase Gemini integration & safety rails", () => {
  const originalFetch = globalThis.fetch;
  const originalEnvKey = process.env.GEMINI_API_KEY;
  const strokeCase = DEMO_CASES.find((d) => d.case_id === "demo-003-acute-stroke")!;

  beforeEach(() => {
    diagnosisCache.clear();
    delete process.env.GEMINI_API_KEY;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalEnvKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalEnvKey;
    }
    vi.restoreAllMocks();
  });

  it("no-key path runs built-in rule-based engine with no ai_notice", async () => {
    const res = await analyzePatientCase(strokeCase.payload);
    expect(res.engine).toBe("deterministic-clinical-v2");
    expect(res.ai_notice).toBeUndefined();
    expect(res.diagnosis[0].icd10).toBe("I63.9");
  });

  it("configured user-key path calls Gemini via header, caps confidence at 85%, keeps red flags & drug checks, and skips cache", async () => {
    const spy = vi.fn(async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text:
                      "```json\n" +
                      JSON.stringify({
                        differential_diagnoses: [
                          {
                            condition: "Acute Ischemic Stroke",
                            icd10: "I63.9",
                            confidence: 0.99,
                            reasoning: "Focal deficits and AFib history.",
                            matched_evidence: ["Facial droop"],
                            suggested_workup: ["STAT CT head"],
                          },
                        ],
                        recommendations: ["Seek emergency stroke evaluation immediately."],
                        risk_factors: ["Atrial fibrillation"],
                        next_steps: ["Emergency department"],
                      }) +
                      "\n```",
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 }
      )
    );
    globalThis.fetch = spy as unknown as typeof fetch;

    const res = await analyzePatientCase(strokeCase.payload, {
      geminiApiKey: FAKE_KEY,
      aiEnabled: true,
    });

    expect(spy).toHaveBeenCalledOnce();
    expect(res.engine).toBe("gemini-enhanced-v2");
    expect(res.confidence).toBeLessThanOrEqual(MAX_CONFIDENCE);
    expect(res.diagnosis[0].confidence).toBe(MAX_CONFIDENCE);
    expect(res.confidence_cap_applied).toBe(true);
    expect(res.triage_level).toBe("emergency");
    expect(res.red_flags.some((f) => f.code === "RF-STROKE")).toBe(true);
    expect(res.drug_interactions.length).toBeGreaterThan(0);
    expect(diagnosisCache.getStats().entries).toBe(0);
    expect(JSON.stringify(res)).not.toContain(FAKE_KEY);
  });

  it("falls back safely to rule-based engine when Gemini returns invalid key error", async () => {
    globalThis.fetch = vi.fn(async () => new Response(`bad key ${FAKE_KEY}`, { status: 401 })) as unknown as typeof fetch;

    const res = await analyzePatientCase(strokeCase.payload, {
      geminiApiKey: FAKE_KEY,
      aiEnabled: true,
    });

    expect(res.engine).toBe("deterministic-clinical-v2");
    expect(res.ai_notice).toBeDefined();
    expect(res.ai_notice).not.toContain(FAKE_KEY);
    expect(res.diagnosis[0].icd10).toBe("I63.9");
    expect(diagnosisCache.getStats().entries).toBe(0);
  });

  it("honors explicit aiEnabled=false even if server GEMINI_API_KEY is set", async () => {
    process.env.GEMINI_API_KEY = FAKE_KEY;
    const spy = vi.fn();
    globalThis.fetch = spy as unknown as typeof fetch;

    const res = await analyzePatientCase(strokeCase.payload, { aiEnabled: false });
    expect(res.engine).toBe("deterministic-clinical-v2");
    expect(spy).not.toHaveBeenCalled();
  });
});
