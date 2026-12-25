import type { CookieOptions, Request, Response } from "express";
import { env } from "../config/env.js";
import type { ClientRequestMetadata } from "../services/auth.service.js";
import { REFRESH_TOKEN_TTL_SEC } from "./jwt.js";

export const REFRESH_COOKIE_NAME = "ss_refresh_token";
const REFRESH_COOKIE_PATH = "/api/v1/auth";

function buildRefreshCookieBaseOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: REFRESH_COOKIE_PATH,
  };
}

/** Set the httpOnly rotated refresh-token cookie scoped strictly to auth routes. */
export function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    ...buildRefreshCookieBaseOptions(),
    maxAge: REFRESH_TOKEN_TTL_SEC * 1000,
  });
}

/** Clear the refresh-token cookie using matching scope flags. */
export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, buildRefreshCookieBaseOptions());
}

/** Read the refresh token cookie safely from parsed Express cookies. */
export function readRefreshCookie(req: Request): string | undefined {
  const cookies = req.cookies as Record<string, unknown> | undefined;
  const raw = cookies?.[REFRESH_COOKIE_NAME];
  return typeof raw === "string" && raw.length > 0 ? raw : undefined;
}

/** Extract bounded client metadata for refresh-token session auditing. */
export function extractClientMetadata(req: Request): ClientRequestMetadata {
  const userAgentHeader = req.get("user-agent");
  return {
    userAgent: userAgentHeader ? userAgentHeader.slice(0, 500) : null,
    ipAddress: req.ip ? req.ip.slice(0, 45) : null,
  };
}
