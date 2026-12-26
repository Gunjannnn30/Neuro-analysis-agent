import { NextRequest, NextResponse } from "next/server";
import { DiagnosisRequestSchema } from "@/lib/types";
import { analyzePatientCase } from "@/lib/neuro-engine";
import { verifyAccessToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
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
          { status: 401 }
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
        { status: 400 }
      );
    }

    const bypassCache = req.headers.get("x-bypass-cache") === "true";
    const result = await analyzePatientCase(parsed.data, { bypassCache });

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "X-Cache-Status": result.cache_meta.hit ? "HIT" : "MISS",
        "X-Engine": result.engine,
        "X-Confidence-Cap": "0.85",
      },
    });
  } catch (err) {
    if (err instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Internal analysis error" },
      { status: 500 }
    );
  }
}
