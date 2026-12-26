import { describe, it, expect } from "vitest";
import { SlidingWindowLimiter } from "@/lib/rate-limit";

describe("SlidingWindowLimiter", () => {
  it("allows requests within the configured window limit", () => {
    const limiter = new SlidingWindowLimiter();
    expect(limiter.check("diagnosis:1.2.3.4", 2, 60_000, 1000).allowed).toBe(true);
    const second = limiter.check("diagnosis:1.2.3.4", 2, 60_000, 2000);
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);
  });

  it("blocks requests exceeding the limit and provides Retry-After seconds", () => {
    const limiter = new SlidingWindowLimiter();
    limiter.check("ai-test:ip1", 2, 60_000, 10_000);
    limiter.check("ai-test:ip1", 2, 60_000, 20_000);
    const blocked = limiter.check("ai-test:ip1", 2, 60_000, 25_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.resetSeconds).toBe(45);
  });

  it("resets allowance after window expires", () => {
    const limiter = new SlidingWindowLimiter();
    limiter.check("drugs:ip1", 1, 10_000, 0);
    expect(limiter.check("drugs:ip1", 1, 10_000, 5_000).allowed).toBe(false);
    expect(limiter.check("drugs:ip1", 1, 10_000, 10_001).allowed).toBe(true);
  });

  it("isolates limits across scopes and clients", () => {
    const limiter = new SlidingWindowLimiter();
    limiter.check("diagnosis:ip1", 1, 60_000, 1000);
    expect(limiter.check("drugs:ip1", 1, 60_000, 1000).allowed).toBe(true);
    expect(limiter.check("diagnosis:ip2", 1, 60_000, 1000).allowed).toBe(true);
  });

  it("clears tracked state on reset()", () => {
    const limiter = new SlidingWindowLimiter();
    limiter.check("auth:ip1", 1, 60_000, 1000);
    expect(limiter.check("auth:ip1", 1, 60_000, 2000).allowed).toBe(false);
    limiter.reset();
    expect(limiter.check("auth:ip1", 1, 60_000, 2000).allowed).toBe(true);
  });
});
