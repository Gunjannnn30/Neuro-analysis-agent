import { NextResponse } from "next/server";
import { diagnosisCache } from "@/lib/cache";
import { getInteractionStats } from "@/lib/medical-knowledge";
import { SECURITY_LAYERS } from "@/lib/sanitizer";

export const dynamic = "force-dynamic";

export async function GET() {
  const llmEnabled = Boolean(process.env.GEMINI_API_KEY);
  return NextResponse.json({
    status: "healthy",
    service: "neuro-analysis-agent",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    engines: {
      clinical_reasoning: llmEnabled ? "gemini-enhanced-v2 (with deterministic fallback)" : "deterministic-clinical-v2",
      llm_configured: llmEnabled,
      drug_interactions: getInteractionStats(),
      security_layers: SECURITY_LAYERS.length,
    },
    cache: diagnosisCache.getStats(),
  });
}
