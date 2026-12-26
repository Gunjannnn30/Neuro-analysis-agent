import { NextRequest, NextResponse } from "next/server";

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetSeconds: number;
}

const MAX_TRACKED_KEYS = 2000;

export class SlidingWindowLimiter {
  private buckets = new Map<string, number[]>();

  check(key: string, limit: number, windowMs: number, now = Date.now()): RateLimitResult {
    const cutoff = now - windowMs;
    const prev = this.buckets.get(key) ?? [];
    const active = prev.filter((ts) => ts > cutoff);

    if (active.length >= limit) {
      const oldest = active[0] ?? now;
      const resetSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      this.buckets.set(key, active);
      return { allowed: false, limit, remaining: 0, resetSeconds };
    }

    active.push(now);
    if (this.buckets.size >= MAX_TRACKED_KEYS && !this.buckets.has(key)) {
      const oldestKey = this.buckets.keys().next().value;
      if (oldestKey) this.buckets.delete(oldestKey);
    }
    this.buckets.set(key, active);

    return {
      allowed: true,
      limit,
      remaining: Math.max(0, limit - active.length),
      resetSeconds: Math.max(1, Math.ceil(windowMs / 1000)),
    };
  }

  reset(): void {
    this.buckets.clear();
  }
}

const globalForLimiter = globalThis as unknown as {
  __neuroRateLimiter?: SlidingWindowLimiter;
};

export const apiRateLimiter =
  globalForLimiter.__neuroRateLimiter ?? new SlidingWindowLimiter();

if (!globalForLimiter.__neuroRateLimiter) {
  globalForLimiter.__neuroRateLimiter = apiRateLimiter;
}

export function getClientKey(req: NextRequest, scope: string): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = req.headers.get("x-real-ip")?.trim();
  const ip = forwarded || realIp || "local";
  return `${scope}:${ip}`;
}

export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    ...(result.allowed ? {} : { "Retry-After": String(result.resetSeconds) }),
  };
}

export function enforceRateLimit(
  req: NextRequest,
  scope: string,
  limit: number,
  windowMs = 60_000
): NextResponse | null {
  const result = apiRateLimiter.check(getClientKey(req, scope), limit, windowMs);
  if (!result.allowed) {
    return NextResponse.json(
      {
        error: "Too many requests. Please wait a moment and try again.",
        retry_after_seconds: result.resetSeconds,
      },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          ...rateLimitHeaders(result),
        },
      }
    );
  }
  return null;
}
