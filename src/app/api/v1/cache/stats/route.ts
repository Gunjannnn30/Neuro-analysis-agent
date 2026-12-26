import { NextResponse } from "next/server";
import { diagnosisCache } from "@/lib/cache";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(diagnosisCache.getStats());
}

export async function DELETE() {
  diagnosisCache.clear();
  return NextResponse.json({ status: "cleared", stats: diagnosisCache.getStats() });
}
