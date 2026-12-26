import type { DiagnosisRequest, DifferentialDiagnosis } from "./types";

export const DEFAULT_GEMINI_MODEL = "gemini-2.0-flash";
const GEMINI_TIMEOUT_MS = 8000;

export type GeminiErrorCode =
  | "missing_key"
  | "invalid_key"
  | "rate_limited"
  | "network_error"
  | "bad_response";

export interface GeminiTestResult {
  ok: boolean;
  model: string;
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

export function resolveGeminiModel(): string {
  const fromEnv = process.env.GEMINI_MODEL?.trim();
  return fromEnv && /^[a-zA-Z0-9._-]+$/.test(fromEnv)
    ? fromEnv
    : DEFAULT_GEMINI_MODEL;
}

/**
 * Strips any exact API key value or Google API key pattern (`AIza...`) from text
 * so secrets can never leak into API error responses, notices, or logs.
 */
export function redactApiKey(text: string, rawKey?: string): string {
  let out = text || "";
  if (rawKey) {
    const trimmed = rawKey.trim();
    if (trimmed.length >= 6) {
      out = out.split(trimmed).join("[REDACTED_KEY]");
    }
    if (rawKey.length >= 6 && rawKey !== trimmed) {
      out = out.split(rawKey).join("[REDACTED_KEY]");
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

function classifyHttpError(status: number): { code: GeminiErrorCode; message: string } {
  if (status === 400 || status === 401 || status === 403) {
    return {
      code: "invalid_key",
      message: "Google rejected this API key. Check that the key is valid and has Gemini API access enabled.",
    };
  }
  if (status === 429) {
    return {
      code: "rate_limited",
      message: "Google Gemini rate limit reached. Wait a moment or try again later.",
    };
  }
  return {
    code: "network_error",
    message: `Google Gemini returned an unexpected error (HTTP ${status}).`,
  };
}

/**
 * Lightweight connectivity check using the x-goog-api-key header (never query params).
 */
export async function testGeminiConnection(rawKey: string): Promise<GeminiTestResult> {
  const apiKey = rawKey?.trim() ?? "";
  const model = resolveGeminiModel();

  if (!apiKey) {
    return {
      ok: false,
      model,
      code: "missing_key",
      message: "Enter a Google Gemini API key before testing the connection.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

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
        generationConfig: { maxOutputTokens: 8, temperature: 0 },
      }),
    });

    if (!res.ok) {
      const classified = classifyHttpError(res.status);
      return {
        ok: false,
        model,
        code: classified.code,
        message: redactApiKey(classified.message, apiKey),
      };
    }

    return {
      ok: true,
      model,
      message: `Connected to Google Gemini (${model}). Remember to enable AI enhancement if you want assessments to use it.`,
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      model,
      code: "network_error",
      message: redactApiKey(
        isAbort
          ? "Connection to Google Gemini timed out. Check your network and try again."
          : "Could not reach Google Gemini. Check your network connection and try again.",
        apiKey
      ),
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Sends a SANITIZED case summary to Google Gemini over HTTPS using x-goog-api-key header.
 * Never throws or leaks the API key; caller enforces confidence cap, drug checks, and red flags.
 */
export async function callGeminiClinicalAnalysis(
  rawKey: string,
  req: DiagnosisRequest
): Promise<GeminiClinicalResult> {
  const apiKey = rawKey?.trim() ?? "";
  const model = resolveGeminiModel();

  if (!apiKey) {
    return { ok: false, model, code: "missing_key" };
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

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const res = await fetch(buildGeminiEndpoint(model), {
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
          maxOutputTokens: 1200,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!res.ok) {
      const classified = classifyHttpError(res.status);
      return {
        ok: false,
        model,
        code: classified.code,
        notice: redactApiKey(
          `AI enhancement unavailable (${classified.message}) Fell back safely to the built-in rule-based analysis.`,
          apiKey
        ),
      };
    }

    const payload = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      return {
        ok: false,
        model,
        code: "bad_response",
        notice: "Google Gemini returned an empty response. Fell back safely to the built-in rule-based analysis.",
      };
    }

    const parsed = JSON.parse(text) as {
      differential_diagnoses?: DifferentialDiagnosis[];
      recommendations?: string[];
      risk_factors?: string[];
      next_steps?: string[];
    };

    if (!Array.isArray(parsed.differential_diagnoses) || parsed.differential_diagnoses.length === 0) {
      return {
        ok: false,
        model,
        code: "bad_response",
        notice: "Google Gemini returned an unreadable format. Fell back safely to the built-in rule-based analysis.",
      };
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
    return {
      ok: false,
      model,
      code: "network_error",
      notice: redactApiKey(
        isAbort
          ? "Google Gemini timed out. Fell back safely to the built-in rule-based analysis."
          : "Could not reach Google Gemini. Fell back safely to the built-in rule-based analysis.",
        apiKey
      ),
    };
  } finally {
    clearTimeout(timer);
  }
}
