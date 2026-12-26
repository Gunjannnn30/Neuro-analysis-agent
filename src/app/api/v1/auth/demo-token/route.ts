import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAccessToken, revokeTokenId, verifyAccessToken } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "auth-token", 20, 60_000);
  if (limited) return limited;

  try {
    let userId = "demo-clinician";
    try {
      const body = await req.json();
      if (body && typeof body.user_id === "string" && body.user_id.trim()) {
        userId = body.user_id.trim().slice(0, 64);
      }
    } catch {
      // Allow empty POST body for quick demo token generation
    }
    const token = await createAccessToken(userId, "demo-reviewer");
    const inspection = await verifyAccessToken(token);
    return NextResponse.json(
      {
        token_type: "Bearer",
        algorithm: "HS256",
        expires_in_seconds: 86400,
        access_token: token,
        inspection,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ error: "Unable to create token" }, { status: 500 });
  }
}

const VerifySchema = z.object({
  token: z.string().min(10).max(4000),
});

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = VerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Provide a valid 'token' string" }, { status: 400 });
    }
    const result = await verifyAccessToken(parsed.data.token);
    return NextResponse.json(result, { status: result.valid ? 200 : 401 });
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = VerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Provide 'token' to revoke" }, { status: 400 });
    }
    const verified = await verifyAccessToken(parsed.data.token);
    if (verified.jti) {
      revokeTokenId(verified.jti);
      return NextResponse.json({ revoked: true, jti: verified.jti });
    }
    return NextResponse.json({ revoked: false, error: verified.error ?? "No jti present" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
}
