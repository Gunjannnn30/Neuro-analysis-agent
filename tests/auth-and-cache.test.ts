import { describe, it, expect } from "vitest";
import { createAccessToken, revokeTokenId, verifyAccessToken } from "@/lib/auth";
import { ResponseCache } from "@/lib/cache";

describe("7-Layer JWT HS256 Authentication", () => {
  it("mints and verifies a valid access token through all 7 layers", async () => {
    const token = await createAccessToken("clinician-42", "neurologist");
    const res = await verifyAccessToken(token);
    expect(res.valid).toBe(true);
    expect(res.user_id).toBe("clinician-42");
    expect(res.checks.length).toBe(7);
    expect(res.checks.every((c) => c.passed)).toBe(true);
  });

  it("rejects tampered signatures", async () => {
    const token = await createAccessToken("clinician-42");
    const tampered = token.slice(0, -3) + (token.endsWith("abc") ? "xyz" : "abc");
    const res = await verifyAccessToken(tampered);
    expect(res.valid).toBe(false);
  });

  it("rejects algorithm confusion (alg: none)", async () => {
    const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
    const body = Buffer.from(
      JSON.stringify({
        user_id: "attacker",
        type: "access",
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
      })
    ).toString("base64url");
    const res = await verifyAccessToken(`${header}.${body}.`);
    expect(res.valid).toBe(false);
    expect(res.error).toContain("Disallowed");
  });

  it("rejects revoked JTIs on Layer 7", async () => {
    const token = await createAccessToken("clinician-99");
    const initial = await verifyAccessToken(token);
    expect(initial.valid).toBe(true);
    revokeTokenId(initial.jti!);
    const after = await verifyAccessToken(token);
    expect(after.valid).toBe(false);
    expect(after.error).toContain("revoked");
  });
});

describe("LRU/TTL Response Cache", () => {
  it("evicts oldest entry when maxEntries is exceeded", () => {
    const cache = new ResponseCache<string>(60, 2);
    cache.set("k1", "v1");
    cache.set("k2", "v2");
    expect(cache.get("k1")).toBe("v1"); // promotes k1 to most-recent
    cache.set("k3", "v3"); // evicts k2
    expect(cache.get("k2")).toBeNull();
    expect(cache.get("k1")).toBe("v1");
    expect(cache.get("k3")).toBe("v3");
  });

  it("computes hit rate and estimated cost savings accurately", () => {
    const cache = new ResponseCache<string>(60, 10);
    cache.recordMiss(12);
    cache.recordHit(0.5);
    cache.recordHit(0.4);
    const stats = cache.getStats();
    expect(stats.hits).toBe(2);
    expect(stats.misses).toBe(1);
    expect(stats.hit_rate_percent).toBeCloseTo(66.7, 1);
    expect(stats.estimated_cost_saved_usd).toBeGreaterThan(0);
  });
});
