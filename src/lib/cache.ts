import crypto from "node:crypto";
import type { CacheStats, DiagnosisRequest, DiagnosisResponse } from "./types";

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  createdAt: number;
}

const DEFAULT_TTL_SECONDS = Number(process.env.CACHE_TTL_SECONDS || "3600");
const MAX_ENTRIES = 200;
// Estimated average cost per uncached frontier LLM clinical call (approx. Claude Sonnet / Bedrock pricing)
const ESTIMATED_LLM_COST_PER_CALL_USD = 0.012;

export class ResponseCache<T = DiagnosisResponse> {
  private store = new Map<string, CacheEntry<T>>();
  private hits = 0;
  private misses = 0;
  private hitLatencies: number[] = [];
  private missLatencies: number[] = [];

  constructor(
    private readonly ttlSeconds = DEFAULT_TTL_SECONDS,
    private readonly maxEntries = MAX_ENTRIES
  ) {}

  buildDiagnosisKey(req: DiagnosisRequest): string {
    const normalized = {
      age: req.patient_info.age,
      gender: req.patient_info.gender,
      history: [...req.patient_info.medical_history].map((s) => s.toLowerCase().trim()).sort(),
      meds: [...req.patient_info.current_medications].map((s) => s.toLowerCase().trim()).sort(),
      symptoms: [...req.symptoms]
        .map((s) => `${s.name.toLowerCase().trim()}:${s.severity}:${s.duration_days}`)
        .sort(),
      vitals: req.vital_signs,
      cc: req.chief_complaint.toLowerCase().trim(),
      hpi: req.history_present_illness.toLowerCase().trim(),
    };
    const digest = crypto
      .createHash("sha256")
      .update(JSON.stringify(normalized))
      .digest("hex")
      .slice(0, 16);
    return `dx:${digest}`;
  }

  get(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    // Refresh LRU order
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T, ttlSeconds = this.ttlSeconds): void {
    if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) this.store.delete(oldestKey);
    }
    const now = Date.now();
    this.store.set(key, {
      value,
      createdAt: now,
      expiresAt: now + ttlSeconds * 1000,
    });
  }

  recordHit(latencyMs: number): void {
    this.hits += 1;
    this.hitLatencies.push(latencyMs);
    if (this.hitLatencies.length > 100) this.hitLatencies.shift();
  }

  recordMiss(latencyMs: number): void {
    this.misses += 1;
    this.missLatencies.push(latencyMs);
    if (this.missLatencies.length > 100) this.missLatencies.shift();
  }

  getStats(): CacheStats {
    const total = this.hits + this.misses;
    const avg = (arr: number[]) =>
      arr.length === 0 ? 0 : Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10;

    return {
      entries: this.store.size,
      max_entries: this.maxEntries,
      hits: this.hits,
      misses: this.misses,
      hit_rate_percent: total === 0 ? 0 : Math.round((this.hits / total) * 1000) / 10,
      ttl_seconds: this.ttlSeconds,
      estimated_cost_saved_usd: Math.round(this.hits * ESTIMATED_LLM_COST_PER_CALL_USD * 1000) / 1000,
      avg_hit_latency_ms: avg(this.hitLatencies),
      avg_miss_latency_ms: avg(this.missLatencies),
    };
  }

  clear(): void {
    this.store.clear();
    this.hits = 0;
    this.misses = 0;
    this.hitLatencies = [];
    this.missLatencies = [];
  }
}

const globalForCache = globalThis as unknown as {
  __neuroAnalysisCache?: ResponseCache<DiagnosisResponse>;
};

export const diagnosisCache =
  globalForCache.__neuroAnalysisCache ?? new ResponseCache<DiagnosisResponse>();

if (!globalForCache.__neuroAnalysisCache) {
  globalForCache.__neuroAnalysisCache = diagnosisCache;
}
