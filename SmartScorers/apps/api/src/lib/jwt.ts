import crypto from "node:crypto";
import type { UserTypeValue } from "@smartscorers/shared";
import { jwtVerify, SignJWT, type JWTPayload } from "jose";
import { env } from "../config/env.js";

const ISSUER = "smartscorers-api";
const AUDIENCE = "smartscorers-web";

const accessKey = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
const refreshKey = new TextEncoder().encode(env.JWT_REFRESH_SECRET);

const DURATION_MULTIPLIERS_SEC: Record<string, number> = {
  s: 1,
  m: 60,
  h: 3600,
  d: 86400,
};

/** Parse compact duration expressions like `15m` or `14d` into whole seconds. */
export function parseDurationSeconds(expr: string): number {
  const match = /^(\d+)([smhd])$/.exec(expr.trim());
  if (!match) {
    throw new Error(`Invalid duration expression: ${expr}`);
  }
  const amount = Number(match[1]);
  const unit = match[2]!;
  return amount * DURATION_MULTIPLIERS_SEC[unit]!;
}

export const ACCESS_TOKEN_TTL_SEC = parseDurationSeconds(env.JWT_ACCESS_EXPIRES_IN);
export const REFRESH_TOKEN_TTL_SEC = parseDurationSeconds(env.JWT_REFRESH_EXPIRES_IN);

export interface AccessTokenClaims {
  sub: string;
  iid: string | null;
  bid: string | null;
  ut: UserTypeValue;
  tv: number;
  jti: string;
}

export interface RefreshTokenClaims {
  sub: string;
  fid: string;
  bid: string | null;
  tv: number;
  jti: string;
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function hasValidClaims(
  payload: JWTPayload,
  expectedType: "access" | "refresh",
): boolean {
  return (
    payload["typ"] === expectedType &&
    typeof payload.sub === "string" &&
    typeof payload.jti === "string" &&
    typeof payload["tv"] === "number" &&
    isNullableString(payload["bid"])
  );
}

/** Sign a short-lived Bearer access JWT. */
export async function signAccessToken(input: Omit<AccessTokenClaims, "jti">): Promise<string> {
  return new SignJWT({
    typ: "access",
    iid: input.iid,
    bid: input.bid,
    ut: input.ut,
    tv: input.tv,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setSubject(input.sub)
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_TTL_SEC}s`)
    .sign(accessKey);
}

/** Sign a long-lived refresh JWT bound to a rotation family. */
export async function signRefreshToken(
  input: Omit<RefreshTokenClaims, "jti">,
): Promise<{ token: string; tokenId: string; expiresAt: Date }> {
  const tokenId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_SEC * 1000);

  const token = await new SignJWT({
    typ: "refresh",
    fid: input.fid,
    bid: input.bid,
    tv: input.tv,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setSubject(input.sub)
    .setJti(tokenId)
    .setIssuedAt()
    .setExpirationTime(`${REFRESH_TOKEN_TTL_SEC}s`)
    .sign(refreshKey);

  return { token, tokenId, expiresAt };
}

/** Verify Bearer access JWT and return validated claims, else throw. */
export async function verifyAccessToken(token: string): Promise<AccessTokenClaims> {
  const { payload } = await jwtVerify(token, accessKey, {
    issuer: ISSUER,
    audience: AUDIENCE,
  });

  if (
    !hasValidClaims(payload, "access") ||
    !isNullableString(payload["iid"]) ||
    typeof payload["ut"] !== "string"
  ) {
    throw new Error("Malformed access token payload");
  }

  return {
    sub: payload.sub!,
    iid: payload["iid"],
    bid: payload["bid"] as string | null,
    ut: payload["ut"] as UserTypeValue,
    tv: payload["tv"] as number,
    jti: payload.jti!,
  };
}

/** Verify refresh JWT and return validated claims, else throw. */
export async function verifyRefreshToken(token: string): Promise<RefreshTokenClaims> {
  const { payload } = await jwtVerify(token, refreshKey, {
    issuer: ISSUER,
    audience: AUDIENCE,
  });

  if (!hasValidClaims(payload, "refresh") || typeof payload["fid"] !== "string") {
    throw new Error("Malformed refresh token payload");
  }

  return {
    sub: payload.sub!,
    fid: payload["fid"],
    bid: payload["bid"] as string | null,
    tv: payload["tv"] as number,
    jti: payload.jti!,
  };
}

/** Hash an opaque/JWT refresh token before persisting or looking up in DB. */
export function hashRefreshToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}
