import { NextRequest, NextResponse } from "next/server";
import { DiagnosisRequestSchema } from "@/lib/types";
import { analyzePatientCase } from "@/lib/neuro-engine";
import { verifyAccessToken } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "diagnosis", 30, 60_000);
  if (limited) return limited;

  const userGeminiKey = req.headers.get("x-gemini-api-key")?.trim() || undefined;
  const userGeminiModel = req.headers.get("x-gemini-model")?.trim() || undefined;
  const aiEnabledHeader = req.headers.get("x-ai-enabled");
  const aiEnabled =
    aiEnabledHeader === "false"
      ? false
      : aiEnabledHeader === "true"
        ? true
        : undefined;

  try {
    // If an Authorization header is provided, enforce full 7-layer JWT verification.
    const authHeader = req.headers.get("authorization");
    if (authHeader) {
      const token = authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : authHeader.trim();
      const verified = await verifyAccessToken(token);
      if (!verified.valid) {
        return NextResponse.json(
          { error: "Unauthorized", detail: verified.error, checks: verified.checks },
          { status: 401, headers: { "Cache-Control": "no-store" } }
        );
      }
    }

    const body = await req.json();
    const parsed = DiagnosisRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const bypassCache = req.headers.get("x-bypass-cache") === "true";
    const result = await analyzePatientCase(parsed.data, {
      bypassCache,
      geminiApiKey: aiEnabled === true ? userGeminiKey : undefined,
      geminiModel: aiEnabled === true ? userGeminiModel : undefined,
      aiEnabled,
    });

    const responseHeaders: Record<string, string> = {
      "X-Cache-Status": result.cache_meta.hit ? "HIT" : "MISS",
      "X-Engine": result.engine,
      "X-Confidence-Cap": "0.85",
    };
    if (userGeminiKey) {
      responseHeaders["Cache-Control"] = "no-store";
    }

    return NextResponse.json(result, {
      status: 200,
      headers: responseHeaders,
    });
  } catch (err) {
    if (err instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json(
      { error: "Internal analysis error" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
