import crypto from "node:crypto";
import { SignJWT, jwtVerify, type JWTPayload } from "jose";

const JWT_ALGORITHM = "HS256";
const TOKEN_TTL_HOURS = 24;

// Never hardcode a production secret in source control.
// If JWT_SECRET_KEY is not configured, generate a process-local cryptographically random key.
const globalForAuth = globalThis as unknown as {
  __neuroJwtSecret?: Uint8Array;
  __neuroRevokedJtis?: Set<string>;
};

function getJwtSecret(): Uint8Array {
  const fromEnv = process.env.JWT_SECRET_KEY;
  if (fromEnv && fromEnv.length >= 16) {
    return new TextEncoder().encode(fromEnv);
  }
  if (!globalForAuth.__neuroJwtSecret) {
    globalForAuth.__neuroJwtSecret = crypto.randomBytes(32);
  }
  return globalForAuth.__neuroJwtSecret;
}

function getRevokedSet(): Set<string> {
  if (!globalForAuth.__neuroRevokedJtis) {
    globalForAuth.__neuroRevokedJtis = new Set<string>();
  }
  return globalForAuth.__neuroRevokedJtis;
}

export interface AuthVerificationCheck {
  layer: number;
  name: string;
  passed: boolean;
  detail: string;
}

export interface TokenVerificationResult {
  valid: boolean;
  user_id?: string;
  role?: string;
  jti?: string;
  iat?: number;
  exp?: number;
  error?: string;
  checks: AuthVerificationCheck[];
}

export async function createAccessToken(
  userId: string,
  role = "clinician-demo"
): Promise<string> {
  const jti = crypto.randomUUID();
  return new SignJWT({
    user_id: userId,
    role,
    type: "access",
  })
    .setProtectedHeader({ alg: JWT_ALGORITHM, typ: "JWT" })
    .setSubject(userId)
    .setJti(jti)
    .setIssuedAt()
    .setExpirationTime(`${TOKEN_TTL_HOURS}h`)
    .sign(getJwtSecret());
}

export function revokeTokenId(jti: string): void {
  getRevokedSet().add(jti);
}

/**
 * 7-layer JWT verification:
 * 1. Explicit algorithm whitelist (HS256 only — prevents alg:none / RS256 confusion)
 * 2. HMAC-SHA256 cryptographic signature check
 * 3. Expiration (`exp`) claim required & unexpired
 * 4. Issued-at (`iat`) claim required & not in the future
 * 5. Required `user_id` subject claim present
 * 6. Explicit token `type === "access"` check
 * 7. Token revocation list (`jti`) check
 */
export async function verifyAccessToken(token: string): Promise<TokenVerificationResult> {
  const checks: AuthVerificationCheck[] = [];

  try {
    const parts = token.split(".");
    if (parts.length !== 3) {
      return {
        valid: false,
        error: "Malformed JWT (expected 3 base64url segments)",
        checks: [
          { layer: 1, name: "Format & Algorithm", passed: false, detail: "Invalid JWT structure" },
        ],
      };
    }

    const header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8")) as {
      alg?: string;
    };
    const algAllowed = header.alg === JWT_ALGORITHM;
    checks.push({
      layer: 1,
      name: "Algorithm Whitelist",
      passed: algAllowed,
      detail: algAllowed ? "HS256 explicitly accepted" : `Rejected disallowed algorithm: ${header.alg ?? "none"}`,
    });
    if (!algAllowed) {
      return { valid: false, error: `Disallowed JWT algorithm: ${header.alg ?? "none"}`, checks };
    }

    const verified = await jwtVerify(token, getJwtSecret(), {
      algorithms: [JWT_ALGORITHM],
      requiredClaims: ["exp", "iat"],
    });
    const payload: JWTPayload = verified.payload;

    checks.push({
      layer: 2,
      name: "HMAC Signature",
      passed: true,
      detail: "Signature verified against server secret",
    });
    checks.push({
      layer: 3,
      name: "Expiration (exp)",
      passed: true,
      detail: payload.exp ? `Valid until ${new Date(payload.exp * 1000).toISOString()}` : "Present",
    });

    const nowSec = Math.floor(Date.now() / 1000);
    const iatOk = typeof payload.iat === "number" && payload.iat <= nowSec + 30;
    checks.push({
      layer: 4,
      name: "Issued-At (iat)",
      passed: iatOk,
      detail: iatOk ? "Issued in the past (no clock-skew spoof)" : "Token issued in the future",
    });
    if (!iatOk) {
      return { valid: false, error: "Invalid iat timestamp", checks };
    }

    const userId = typeof payload.user_id === "string" ? payload.user_id : payload.sub;
    const hasUser = Boolean(userId);
    checks.push({
      layer: 5,
      name: "Required Subject Claim",
      passed: hasUser,
      detail: hasUser ? `user_id=${userId}` : "Missing user_id/sub claim",
    });
    if (!hasUser) {
      return { valid: false, error: "Missing user_id claim", checks };
    }

    const typeOk = payload.type === "access";
    checks.push({
      layer: 6,
      name: "Token Type Check",
      passed: typeOk,
      detail: typeOk ? "type=access" : `Rejected token type=${String(payload.type)}`,
    });
    if (!typeOk) {
      return { valid: false, error: "Invalid token type", checks };
    }

    const jti = typeof payload.jti === "string" ? payload.jti : undefined;
    const revoked = jti ? getRevokedSet().has(jti) : false;
    checks.push({
      layer: 7,
      name: "Revocation Blacklist",
      passed: !revoked,
      detail: revoked ? "Token JTI has been revoked" : "Active (not revoked)",
    });
    if (revoked) {
      return { valid: false, error: "Token has been revoked", checks };
    }

    return {
      valid: true,
      user_id: userId,
      role: typeof payload.role === "string" ? payload.role : "user",
      jti,
      iat: payload.iat,
      exp: payload.exp,
      checks,
    };
  } catch (err) {
    checks.push({
      layer: 2,
      name: "Signature & Claims Verification",
      passed: false,
      detail: err instanceof Error ? err.message : "Verification failed",
    });
    return {
      valid: false,
      error: err instanceof Error ? err.message : "Invalid token",
      checks,
    };
  }
}
