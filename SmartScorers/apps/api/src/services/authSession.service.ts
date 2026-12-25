import type { AuthUserProfile } from "@smartscorers/shared";
import { logger } from "../config/logger.js";
import { ForbiddenError } from "../errors/ForbiddenError.js";
import { UnauthorizedError } from "../errors/UnauthorizedError.js";
import { valkey } from "../lib/valkey.js";
import type { UsersRepository } from "../repositories/contracts/users.repository.js";
import type { AuthSessionCandidate } from "../types/domain/index.js";

const AUTH_SESSION_CACHE_TTL_SEC = 60;

function buildSessionCacheKey(userId: string, tokenVersion: number, branchId: string | null): string {
  return `auth:sess:${userId}:${tokenVersion}:${branchId ?? "none"}`;
}

/** Validate active account, institute status, branch assignment, and tokenVersion. */
export function assertEligibleAuthSession(
  candidate: AuthSessionCandidate | null,
  expectedTokenVersion?: number,
): AuthUserProfile {
  if (!candidate) {
    throw new UnauthorizedError("Account not found or no longer active", "UNAUTHORIZED");
  }

  if (expectedTokenVersion !== undefined && candidate.tokenVersion !== expectedTokenVersion) {
    throw new UnauthorizedError("Session has been invalidated", "TOKEN_VERSION_MISMATCH");
  }

  if (candidate.status !== "ACTIVE") {
    throw new ForbiddenError(`Account is ${candidate.status.toLowerCase()}`, `ACCOUNT_${candidate.status}`);
  }

  if (!candidate.instituteActive) {
    throw new ForbiddenError("Institute account is inactive or suspended", "INSTITUTE_INACTIVE");
  }

  if (!candidate.requestedBranchAllowed) {
    throw new ForbiddenError("User does not have access to the requested branch", "BRANCH_ACCESS_DENIED");
  }

  return candidate.profile;
}

/** Load and verify active user profile, using a short-TTL Valkey cache with PostgreSQL fallback. */
export async function resolveVerifiedUserSession(
  usersRepo: UsersRepository,
  input: {
    userId: string;
    tokenVersion: number;
    branchId: string | null;
  },
): Promise<AuthUserProfile> {
  const cacheKey = buildSessionCacheKey(input.userId, input.tokenVersion, input.branchId);

  if (valkey.status === "ready") {
    try {
      const cached = await valkey.get(cacheKey);
      if (cached) {
        return JSON.parse(cached) as AuthUserProfile;
      }
    } catch (err) {
      logger.warn({ err }, "Failed reading auth session from Valkey; falling back to PostgreSQL");
    }
  }

  const candidate = await usersRepo.findAuthSessionCandidate(input.userId, input.branchId);
  const profile = assertEligibleAuthSession(candidate, input.tokenVersion);

  if (valkey.status === "ready") {
    try {
      await valkey.set(cacheKey, JSON.stringify(profile), "EX", AUTH_SESSION_CACHE_TTL_SEC);
    } catch (err) {
      logger.warn({ err }, "Failed caching auth session in Valkey");
    }
  }

  return profile;
}
