import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sanitizeText } from "@/lib/sanitizer";

export const dynamic = "force-dynamic";

const ScanSchema = z.object({
  text: z.string().max(4000),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ScanSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Provide a 'text' string (max 4000 chars)." },
        { status: 400 }
      );
    }
    return NextResponse.json(sanitizeText(parsed.data.text, { maxLength: 2000 }));
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
}
