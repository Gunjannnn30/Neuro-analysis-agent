import { NextRequest, NextResponse } from "next/server";
import { redactApiKey, testGeminiConnection } from "@/lib/gemini";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "ai-test", 12, 60_000);
  if (limited) return limited;

  let candidateKey = req.headers.get("x-gemini-api-key")?.trim() || "";
  const preferredModel = req.headers.get("x-gemini-model")?.trim() || undefined;

  if (!candidateKey) {
    try {
      const body = (await req.json()) as { api_key?: unknown };
      if (typeof body?.api_key === "string") {
        candidateKey = body.api_key.trim();
      }
    } catch {
      // Allow empty body to fall through to the missing_key message
    }
  }

  // Also allow testing server-configured GEMINI_API_KEY only if user didn't pass one
  // without ever returning or revealing the secret value.
  const usingServerEnv = !candidateKey && Boolean(process.env.GEMINI_API_KEY?.trim());
  const keyToTest = candidateKey || process.env.GEMINI_API_KEY?.trim() || "";

  if (!keyToTest) {
    return NextResponse.json(
      {
        ok: false,
        code: "missing_key",
        message: "Enter a Google Gemini API key before testing the connection.",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const result = await testGeminiConnection(keyToTest, preferredModel);
    const safeMessage = usingServerEnv && result.ok
      ? `Connected using the server-configured GEMINI_API_KEY (${result.model}).`
      : redactApiKey(result.message, keyToTest);

    return NextResponse.json(
      {
        ok: result.ok,
        model: result.model,
        ...(result.available_models ? { available_models: result.available_models } : {}),
        ...(result.code ? { code: result.code } : {}),
        message: safeMessage,
        source: usingServerEnv ? "server-env" : "session-key",
      },
      {
        status: result.ok ? 200 : result.code === "invalid_key" ? 401 : 502,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        code: "network_error",
        message: "Could not test the Google Gemini connection. Please try again.",
      },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
