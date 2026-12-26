import type { DiagnosisRequest, DifferentialDiagnosis } from "./types";

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-2.5-flash",
];
const MODEL_LIST_TIMEOUT_MS = 5000;
const TEST_PING_TIMEOUT_MS = 8000;
const CLINICAL_TIMEOUT_MS = 18000;

export type GeminiErrorCode =
  | "missing_key"
  | "invalid_key"
  | "model_unavailable"
  | "rate_limited"
  | "bad_request"
  | "network_error"
  | "bad_response";

export interface GeminiTestResult {
  ok: boolean;
  model: string;
  available_models?: string[];
  code?: GeminiErrorCode;
  message: string;
}

export interface GeminiClinicalResult {
  ok: boolean;
  model: string;
  code?: GeminiErrorCode;
  notice?: string;
  data?: {
    differential_diagnoses: DifferentialDiagnosis[];
    recommendations?: string[];
    risk_factors?: string[];
    next_steps?: string[];
  };
}

/**
 * Strips accidental whitespace, newlines, surrounding quotes, or "Bearer " prefix.
 */
export function normalizeApiKey(rawKey?: string | null): string {
  if (!rawKey) return "";
  let key = rawKey.trim();
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1).trim();
  }
  key = key.replace(/^Bearer\s+/i, "").trim();
  return key;
}

export function sanitizeModelName(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^models\//, "");
  return /^[a-zA-Z0-9._-]+$/.test(cleaned) ? cleaned : null;
}

export function resolveGeminiModel(overrideModel?: string | null): string {
  return (
    sanitizeModelName(overrideModel) ||
    sanitizeModelName(process.env.GEMINI_MODEL) ||
    DEFAULT_GEMINI_MODEL
  );
}

/**
 * Strips any exact API key value or Google API key pattern (`AIza...`) from text
 * so secrets can never leak into API error responses, notices, or logs.
 */
export function redactApiKey(text: string, rawKey?: string): string {
  let out = text || "";
  if (rawKey) {
    const normalized = normalizeApiKey(rawKey);
    if (normalized.length >= 6) {
      out = out.split(normalized).join("[REDACTED_KEY]");
    }
    const trimmed = rawKey.trim();
    if (trimmed.length >= 6 && trimmed !== normalized) {
      out = out.split(trimmed).join("[REDACTED_KEY]");
    }
  }
  out = out.replace(/AIza[0-9A-Za-z_-]{10,}/g, "[REDACTED_KEY]");
  out = out.replace(/([?&]key=)[^&\s]+/gi, "$1[REDACTED_KEY]");
  out = out.replace(/(x-goog-api-key\s*[:=]\s*)\S+/gi, "$1[REDACTED_KEY]");
  return out;
}

function buildGeminiEndpoint(model: string): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;
}

async function readGoogleErrorDetail(res: Response, apiKey: string): Promise<{
  rawMessage: string;
  reason: string;
}> {
  try {
    const text = await res.text();
    if (!text) return { rawMessage: "", reason: "" };
    const parsed = JSON.parse(text) as {
      error?: {
        message?: string;
        status?: string;
        details?: { reason?: string }[];
      };
    };
    const reason =
      parsed.error?.details?.find((d) => typeof d.reason === "string")?.reason ||
      parsed.error?.status ||
      "";
    const msg = parsed.error?.message || "";
    return {
      rawMessage: redactApiKey(msg, apiKey).slice(0, 220),
      reason: redactApiKey(reason, apiKey),
    };
  } catch {
    return { rawMessage: "", reason: "" };
  }
}

function classifyHttpError(
  status: number,
  detail: { rawMessage: string; reason: string }
): { code: GeminiErrorCode; message: string } {
  const combined = `${detail.reason} ${detail.rawMessage}`.toLowerCase();

  const looksLikeInvalidKey =
    status === 401 ||
    status === 403 ||
    combined.includes("api_key_invalid") ||
    combined.includes("api key not valid") ||
    combined.includes("api key expired") ||
    combined.includes("invalid api key") ||
    combined.includes("permission_denied") ||
    combined.includes("unauthenticated");

  if (looksLikeInvalidKey) {
    const suffix = detail.rawMessage ? ` (${detail.rawMessage})` : "";
    return {
      code: "invalid_key",
      message: `Google rejected this API key${suffix}. Verify the key in Google AI Studio and ensure the Generative Language API is enabled.`,
    };
  }

  if (status === 404) {
    return {
      code: "model_unavailable",
      message: detail.rawMessage
        ? `Selected Gemini model is unavailable (${detail.rawMessage}).`
        : "Selected Gemini model was not found for this API key.",
    };
  }

  if (status === 429) {
    return {
      code: "rate_limited",
      message: "Google Gemini rate limit or quota reached. Wait a moment or check your quota in Google AI Studio.",
    };
  }

  if (status === 400) {
    return {
      code: "bad_request",
      message: detail.rawMessage
        ? `Google Gemini rejected the request (${detail.rawMessage}).`
        : "Google Gemini rejected the request format (HTTP 400).",
    };
  }

  return {
    code: "network_error",
    message: detail.rawMessage
      ? `Google Gemini error (HTTP ${status}): ${detail.rawMessage}`
      : `Google Gemini returned an unexpected error (HTTP ${status}).`,
  };
}

interface GoogleModelListItem {
  name?: string;
  supportedGenerationMethods?: string[];
}

function modelScore(name: string): number {
  const lower = name.toLowerCase();
  // Extract major.minor version (e.g., gemini-3.5-flash -> 3.5)
  const verMatch = lower.match(/gemini-(\d+(?:\.\d+)?)/);
  const ver = verMatch ? parseFloat(verMatch[1]) : 0;
  let score = ver * 10;

  // Strongly prefer fast, low-latency flash-lite and flash models over heavy thinking/pro models
  if (lower.includes("flash-lite")) score += 140;
  else if (lower.includes("flash")) score += 90;
  else if (lower.includes("pro")) score += 20;

  // Prefer stable aliases over preview/exp snapshots
  if (lower.includes("preview") || lower.includes("exp")) score -= 30;
  if (/-\d{3}$/.test(lower)) score -= 5;
  if (lower.includes("latest")) score += 10;

  return score;
}

const EXCLUDED_MODEL_SUBSTRINGS = [
  "embedding",
  "imagen",
  "image",
  "veo",
  "tts",
  "audio",
  "whisper",
  "aqa",
  "learnlm",
  "robotics",
  "computer-use",
  "deep-research",
  "live",
  "nano-banana",
  "thinking",
  "gemini-1.0",
  "gemini-1.5",
  "gemini-2.0",
];

/**
 * Discovers active text generateContent models accessible to this specific API key.
 * Future-proofs the app when Google deprecates or rotates Gemini model IDs.
 */
export async function discoverAvailableModels(apiKey: string): Promise<{
  models: string[];
  authVerified: boolean;
  authError?: { code: GeminiErrorCode; message: string };
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), MODEL_LIST_TIMEOUT_MS);

  try {
    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=100", {
      method: "GET",
      headers: {
        "x-goog-api-key": apiKey,
      },
      signal: controller.signal,
    });

    if (!res.ok) {
      const detail = await readGoogleErrorDetail(res, apiKey);
      const classified = classifyHttpError(res.status, detail);
      if (classified.code === "invalid_key" || classified.code === "rate_limited") {
        return { models: [], authVerified: false, authError: classified };
      }
      return { models: [], authVerified: false };
    }

    const data = (await res.json()) as { models?: GoogleModelListItem[] };
    const candidates = (data.models ?? [])
      .filter((m) =>
        typeof m.name === "string" &&
        m.name.startsWith("models/gemini-") &&
        Array.isArray(m.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes("generateContent")
      )
      .map((m) => m.name!.replace(/^models\//, ""))
      .filter(
        (name) =>
          !EXCLUDED_MODEL_SUBSTRINGS.some((bad) => name.toLowerCase().includes(bad))
      );

    const uniqueSorted = Array.from(new Set(candidates)).sort(
      (a, b) => modelScore(b) - modelScore(a)
    );
    return { models: uniqueSorted, authVerified: uniqueSorted.length > 0 };
  } catch {
    return { models: [], authVerified: false };
  } finally {
    clearTimeout(timer);
  }
}

function buildCandidateModelList(preferred?: string | null, discovered: string[] = []): string[] {
  const list: string[] = [];
  const push = (m?: string | null) => {
    const clean = sanitizeModelName(m);
    if (clean && !list.includes(clean)) list.push(clean);
  };

  // Explicit user/env override first, then live discovered active models, then defaults
  push(preferred);
  push(process.env.GEMINI_MODEL);
  for (const d of discovered.slice(0, 4)) push(d);
  for (const f of FALLBACK_MODELS) push(f);
  return list;
}

/**
 * Extracts JSON safely even if a model wraps JSON inside ```json ... ``` fences.
 */
export function parseJsonFromModelText(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new SyntaxError("No valid JSON object found in Gemini output");
  }
}

/**
 * Lightweight connectivity check using x-goog-api-key header + automatic model discovery
 * so deprecated model IDs (like gemini-2.0-flash / gemini-2.5-flash) never break valid keys.
 */
export async function testGeminiConnection(
  rawKey: string,
  preferredModel?: string | null
): Promise<GeminiTestResult> {
  const apiKey = normalizeApiKey(rawKey);
  const initialModel = resolveGeminiModel(preferredModel);

  if (!apiKey) {
    return {
      ok: false,
      model: initialModel,
      code: "missing_key",
      message: "Enter a Google Gemini API key before testing the connection.",
    };
  }

  // Step 1: Discover active models enabled for this key
  const discovery = await discoverAvailableModels(apiKey);
  if (discovery.authError) {
    return {
      ok: false,
      model: initialModel,
      code: discovery.authError.code,
      message: redactApiKey(discovery.authError.message, apiKey),
    };
  }

  const candidates = buildCandidateModelList(preferredModel, discovery.models);
  let lastError: { code: GeminiErrorCode; message: string } = {
    code: "network_error",
    message: "Could not connect to Google Gemini.",
  };

  for (const model of candidates.slice(0, 3)) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TEST_PING_TIMEOUT_MS);

    try {
      const res = await fetch(buildGeminiEndpoint(model), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: "Reply with OK." }] }],
          generationConfig: { maxOutputTokens: 32, temperature: 0 },
        }),
      });

      if (res.ok) {
        return {
          ok: true,
          model,
          available_models: discovery.models.slice(0, 8),
          message: `Connected to Google Gemini (${model}). Turn on “Enable AI enhancement” below to use it during assessments.`,
        };
      }

      const detail = await readGoogleErrorDetail(res, apiKey);
      const classified = classifyHttpError(res.status, detail);
      lastError = classified;

      // Immediately stop on real auth errors or rate limits — trying more models won't help
      if (classified.code === "invalid_key" || classified.code === "rate_limited") {
        return {
          ok: false,
          model,
          code: classified.code,
          message: redactApiKey(classified.message, apiKey),
        };
      }
      // On 404 model_unavailable or model-specific 400, continue to next candidate
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      lastError = {
        code: "network_error",
        message: isAbort
          ? `Google Gemini (${model}) timed out while replying.`
          : "Could not reach Google Gemini. Check your network connection and try again.",
      };
      // If this model merely timed out, try the next faster candidate model instead of aborting immediately
      if (!isAbort) break;
    } finally {
      clearTimeout(timer);
    }
  }

  // If Google's live /models endpoint already accepted this key and listed active models,
  // don't falsely fail a valid key just because the test generation ping was transiently slow.
  if (discovery.authVerified && discovery.models.length > 0 && lastError.code === "network_error") {
    const picked = candidates[0] || discovery.models[0];
    return {
      ok: true,
      model: picked,
      available_models: discovery.models.slice(0, 8),
      message: `API key verified with Google (selected ${picked}), though the quick reply ping timed out. You can enable AI enhancement — assessments fall back to rule-based analysis if Google is busy.`,
    };
  }

  return {
    ok: false,
    model: candidates[0] || initialModel,
    available_models: discovery.models.slice(0, 8),
    code: lastError.code,
    message: redactApiKey(lastError.message, apiKey),
  };
}

/**
 * Sends a SANITIZED case summary to Google Gemini over HTTPS using x-goog-api-key header.
 * Automatically tries active discovered fallback models if the preferred model returns 404.
 * Never throws or leaks the API key; caller enforces confidence cap, drug checks, and red flags.
 */
export async function callGeminiClinicalAnalysis(
  rawKey: string,
  req: DiagnosisRequest,
  preferredModel?: string | null
): Promise<GeminiClinicalResult> {
  const apiKey = normalizeApiKey(rawKey);
  const initialModel = resolveGeminiModel(preferredModel);

  if (!apiKey) {
    return { ok: false, model: initialModel, code: "missing_key" };
  }

  const prompt = [
    "You are an educational symptom-review helper, NOT a doctor and NOT making a diagnosis.",
    "Analyze the SANITIZED summary below and return STRICT JSON ONLY (no markdown).",
    "Never exceed 0.85 confidence on any item.",
    `Patient: ${req.patient_info.age}yo ${req.patient_info.gender}`,
    `History: ${req.patient_info.medical_history.join(", ") || "None"}`,
    `Main concern: ${req.chief_complaint}`,
    `Symptoms: ${req.symptoms.map((s) => `${s.name} (${s.severity}, ${s.duration_days}d)`).join("; ")}`,
    `Story: ${req.history_present_illness}`,
    `Vitals: ${JSON.stringify(req.vital_signs)}`,
    `JSON Schema: {"differential_diagnoses":[{"condition":"...","icd10":"...","confidence":0.8,"reasoning":"...","matched_evidence":["..."],"suggested_workup":["..."]}],"recommendations":["..."],"risk_factors":["..."],"next_steps":["..."]}`,
  ].join("\n");

  const candidates = buildCandidateModelList(preferredModel);
  let triedDiscovery = false;
  let lastError: { code: GeminiErrorCode; message: string } = {
    code: "network_error",
    message: "Could not reach Google Gemini.",
  };

  for (let i = 0; i < Math.min(candidates.length, 3); i++) {
    const model = candidates[i];
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CLINICAL_TIMEOUT_MS);

    try {
      const requestOnce = (useJsonMime: boolean) =>
        fetch(buildGeminiEndpoint(model), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 2048,
              ...(useJsonMime ? { responseMimeType: "application/json" } : {}),
            },
          }),
        });

      let res = await requestOnce(true);
      // Some models reject responseMimeType with 400 — retry cleanly once without it
      if (res.status === 400) {
        const probe = await readGoogleErrorDetail(res.clone(), apiKey);
        if (probe.rawMessage.toLowerCase().includes("mime")) {
          res = await requestOnce(false);
        }
      }

      if (!res.ok) {
        const detail = await readGoogleErrorDetail(res, apiKey);
        const classified = classifyHttpError(res.status, detail);
        lastError = classified;

        if (classified.code === "invalid_key" || classified.code === "rate_limited") {
          break;
        }

        // On first 404, query Google's live model list once to discover active models
        if (classified.code === "model_unavailable" && !triedDiscovery) {
          triedDiscovery = true;
          const discovery = await discoverAvailableModels(apiKey);
          for (const d of discovery.models.slice(0, 3)) {
            if (!candidates.includes(d)) candidates.splice(i + 1, 0, d);
          }
        }
        continue;
      }

      const payload = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const parts = payload.candidates?.[0]?.content?.parts ?? [];
      const text = parts.map((p) => p.text ?? "").join("").trim();
      if (!text) {
        lastError = {
          code: "bad_response",
          message: "Google Gemini returned an empty response.",
        };
        continue;
      }

      const parsed = parseJsonFromModelText(text) as {
        differential_diagnoses?: DifferentialDiagnosis[];
        recommendations?: string[];
        risk_factors?: string[];
        next_steps?: string[];
      };

      if (!Array.isArray(parsed.differential_diagnoses) || parsed.differential_diagnoses.length === 0) {
        lastError = {
          code: "bad_response",
          message: "Google Gemini returned an unreadable format.",
        };
        continue;
      }

      return {
        ok: true,
        model,
        data: {
          differential_diagnoses: parsed.differential_diagnoses,
          recommendations: parsed.recommendations,
          risk_factors: parsed.risk_factors,
          next_steps: parsed.next_steps,
        },
      };
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      lastError = {
        code: err instanceof SyntaxError ? "bad_response" : "network_error",
        message: isAbort
          ? "Google Gemini timed out."
          : err instanceof SyntaxError
            ? "Google Gemini returned malformed JSON."
            : "Could not reach Google Gemini.",
      };
      if (!(err instanceof SyntaxError) && !(err instanceof Error && err.name === "AbortError")) {
        break;
      }
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    ok: false,
    model: candidates[0] || initialModel,
    code: lastError.code,
    notice: redactApiKey(
      `AI enhancement unavailable (${lastError.message}) Fell back safely to the built-in rule-based analysis.`,
      apiKey
    ),
  };
}
