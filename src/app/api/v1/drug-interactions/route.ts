import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkDrugInteractions } from "@/lib/medical-knowledge";
import { sanitizeList } from "@/lib/sanitizer";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const DrugCheckSchema = z.object({
  medications: z.array(z.string().min(1).max(120)).min(1).max(50),
});

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "drugs", 60, 60_000);
  if (limited) return limited;

  try {
    const body = await req.json();
    const parsed = DrugCheckSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Request must include a 'medications' array of strings.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { sanitized, detections } = sanitizeList(parsed.data.medications, 50, 120);
    const interactions = checkDrugInteractions(sanitized);

    return NextResponse.json({
      medication_count: sanitized.length,
      medications_checked: sanitized,
      interactions_found: interactions.length,
      interactions,
      severity_summary: {
        contraindicated: interactions.filter((i) => i.severity === "contraindicated").length,
        severe: interactions.filter((i) => i.severity === "severe").length,
        moderate: interactions.filter((i) => i.severity === "moderate").length,
        minor: interactions.filter((i) => i.severity === "minor").length,
      },
      security_flagged: detections.length,
    });
  } catch (err) {
    if (err instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to check drug interactions" }, { status: 500 });
  }
}
