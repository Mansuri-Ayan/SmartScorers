import { runWithDbScope } from "@smartscorers/db";
import type { NextFunction, Request, Response } from "express";
import { UnauthorizedError } from "../errors/UnauthorizedError.js";
import { verifyAccessToken } from "../lib/jwt.js";
import { usersRepository } from "../repositories/index.js";
import { resolveVerifiedUserSession } from "../services/authSession.service.js";

function extractBearerToken(headerValue: string | undefined): string {
  if (!headerValue) {
    throw new UnauthorizedError("Authentication required", "AUTH_HEADER_MISSING");
  }

  const parts = headerValue.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0]?.toLowerCase() !== "bearer" || !parts[1]) {
    throw new UnauthorizedError("Invalid authorization header", "INVALID_AUTH_HEADER");
  }

  return parts[1];
}

/** Verify Bearer access JWT and hydrate req.user with active RBAC scope and permissions. */
export async function isAuthenticated(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const token = extractBearerToken(req.headers.authorization);

  let claims;
  try {
    claims = await verifyAccessToken(token);
  } catch {
    throw new UnauthorizedError("Invalid or expired access token", "INVALID_ACCESS_TOKEN");
  }

  const profile = await runWithDbScope({ instituteId: null, bypassRls: true }, () =>
    resolveVerifiedUserSession(usersRepository, {
      userId: claims.sub,
      tokenVersion: claims.tv,
      branchId: claims.bid,
    }),
  );

  req.user = {
    userId: profile.id,
    instituteId: profile.instituteId,
    isPlatformAdmin: profile.isPlatformAdmin,
    branchId: profile.branchId,
    userType: profile.userType,
    roleCodes: profile.roleCodes,
    permissions: profile.permissions,
  };

  next();
}
