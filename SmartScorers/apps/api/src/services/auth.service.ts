import crypto from "node:crypto";
import { runWithDbScope } from "@smartscorers/db";
import type {
  AuthSessionPayload,
  AuthUserProfile,
  LoginBody,
  RegisterBody,
} from "@smartscorers/shared";
import { logger } from "../config/logger.js";
import { ConflictError } from "../errors/ConflictError.js";
import { ForbiddenError } from "../errors/ForbiddenError.js";
import { UnauthorizedError } from "../errors/UnauthorizedError.js";
import {
  ACCESS_TOKEN_TTL_SEC,
  hashRefreshToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../lib/jwt.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import type { RefreshTokenRepository } from "../repositories/contracts/refreshToken.repository.js";
import type { UnitOfWork } from "../repositories/contracts/unitOfWork.js";
import type { UsersRepository } from "../repositories/contracts/users.repository.js";
import { assertEligibleAuthSession, resolveVerifiedUserSession } from "./authSession.service.js";

export interface AuthServiceDeps {
  usersRepo: UsersRepository;
  refreshTokenRepo: RefreshTokenRepository;
  unitOfWork: UnitOfWork;
}

export interface ClientRequestMetadata {
  userAgent: string | null;
  ipAddress: string | null;
}

export interface AuthSessionResult {
  session: AuthSessionPayload;
  refreshToken: string;
}

class RefreshTokenReuseRaceError extends Error {
  constructor() {
    super("Refresh token already rotated");
  }
}

// Dummy bcrypt hash used to keep login timing uniform when an account is not found.
const DUMMY_PASSWORD_HASH =
  "$2b$12$C6UzMDM.H6dfI/f/IKxGhuRkB2l8A/i9G3eR1F6kY4tD2V6u6J6yK";

async function issueTokensForProfile(
  refreshTokenRepo: RefreshTokenRepository,
  profile: AuthUserProfile,
  tokenVersion: number,
  familyId: string,
  meta: ClientRequestMetadata,
): Promise<AuthSessionResult & { refreshTokenRecordId: string }> {
  const accessToken = await signAccessToken({
    sub: profile.id,
    iid: profile.instituteId,
    bid: profile.branchId,
    ut: profile.userType,
    tv: tokenVersion,
  });

  const signedRefresh = await signRefreshToken({
    sub: profile.id,
    fid: familyId,
    bid: profile.branchId,
    tv: tokenVersion,
  });

  const created = await refreshTokenRepo.create({
    id: signedRefresh.tokenId,
    instituteId: profile.instituteId,
    userId: profile.id,
    activeBranchId: profile.branchId,
    familyId,
    tokenHash: hashRefreshToken(signedRefresh.token),
    deviceName: null,
    userAgent: meta.userAgent,
    ipAddress: meta.ipAddress,
    expiresAt: signedRefresh.expiresAt,
  });

  return {
    session: {
      accessToken,
      expiresInSec: ACCESS_TOKEN_TTL_SEC,
      user: profile,
    },
    refreshToken: signedRefresh.token,
    refreshTokenRecordId: created.id,
  };
}

export function createAuthService({
  usersRepo,
  refreshTokenRepo,
  unitOfWork,
}: AuthServiceDeps) {
  return {
    async register(input: RegisterBody, meta: ClientRequestMetadata): Promise<AuthSessionResult> {
      return runWithDbScope({ instituteId: null, bypassRls: true }, async () => {
      const existing = await usersRepo.findLoginCandidateByEmail(input.email);
      if (existing) {
        throw new ConflictError("An account with this email already exists", "EMAIL_ALREADY_EXISTS");
      }

      const passwordHash = await hashPassword(input.password);

      const issued = await unitOfWork.run(async (repos) => {
        const profile = await repos.users.createPublicStudent({
          firstName: input.firstName,
          lastName: input.lastName,
          email: input.email,
          phone: input.phone ?? null,
          passwordHash,
        });

        const familyId = crypto.randomUUID();
        return issueTokensForProfile(repos.refreshTokens, profile, 0, familyId, meta);
      });

      return {
        session: issued.session,
        refreshToken: issued.refreshToken,
      };
      });
    },

    async login(input: LoginBody, meta: ClientRequestMetadata): Promise<AuthSessionResult> {
      return runWithDbScope({ instituteId: null, bypassRls: true }, async () => {
      const candidate = await usersRepo.findLoginCandidateByEmail(input.email);
      if (!candidate || !candidate.passwordHash) {
        await verifyPassword(input.password, DUMMY_PASSWORD_HASH);
        throw new UnauthorizedError("Invalid email or password", "INVALID_CREDENTIALS");
      }

      const passwordValid = await verifyPassword(input.password, candidate.passwordHash);
      if (!passwordValid) {
        throw new UnauthorizedError("Invalid email or password", "INVALID_CREDENTIALS");
      }

      if (candidate.status !== "ACTIVE") {
        throw new ForbiddenError(
          `Account is ${candidate.status.toLowerCase()}`,
          `ACCOUNT_${candidate.status}`,
        );
      }

      if (
        candidate.instituteId !== null &&
        (candidate.instituteDeletedAt !== null || candidate.instituteStatus !== "ACTIVE")
      ) {
        throw new ForbiddenError("Institute account is inactive or suspended", "INSTITUTE_INACTIVE");
      }

      const sessionCandidate = await usersRepo.findAuthSessionCandidate(
        candidate.id,
        input.branchId ?? null,
      );
      const profile = assertEligibleAuthSession(sessionCandidate, candidate.tokenVersion);

      const issued = await unitOfWork.run(async (repos) => {
        await repos.users.updateLastLoginAt(profile.id);
        const familyId = crypto.randomUUID();
        return issueTokensForProfile(
          repos.refreshTokens,
          profile,
          candidate.tokenVersion,
          familyId,
          meta,
        );
      });

      return {
        session: issued.session,
        refreshToken: issued.refreshToken,
      };
      });
    },

    async refresh(
      rawRefreshToken: string | undefined,
      meta: ClientRequestMetadata,
    ): Promise<AuthSessionResult> {
      return runWithDbScope({ instituteId: null, bypassRls: true }, async () => {
      if (!rawRefreshToken) {
        throw new UnauthorizedError("Refresh token missing", "REFRESH_TOKEN_MISSING");
      }

      let claims;
      try {
        claims = await verifyRefreshToken(rawRefreshToken);
      } catch {
        throw new UnauthorizedError("Invalid or expired refresh token", "INVALID_REFRESH_TOKEN");
      }

      const tokenHash = hashRefreshToken(rawRefreshToken);
      const stored = await refreshTokenRepo.findByTokenHash(tokenHash);
      if (!stored || stored.userId !== claims.sub || stored.expiresAt <= new Date()) {
        throw new UnauthorizedError("Refresh token is invalid or expired", "INVALID_REFRESH_TOKEN");
      }

      // Reuse detected outside transaction so family revocation commits immediately.
      if (stored.revokedAt !== null) {
        await refreshTokenRepo.revokeFamily(stored.familyId, "TOKEN_REUSE_DETECTED");
        logger.warn(
          { userId: stored.userId, familyId: stored.familyId },
          "Refresh token reuse detected; revoked token family",
        );
        throw new UnauthorizedError("Refresh token reuse detected", "TOKEN_REUSE_DETECTED");
      }

      try {
        const rotated = await unitOfWork.run(async (repos) => {
          const consumed = await repos.refreshTokens.revokeIfActive(stored.id, "ROTATED");
          if (!consumed) {
            throw new RefreshTokenReuseRaceError();
          }

          const sessionCandidate = await repos.users.findAuthSessionCandidate(
            stored.userId,
            stored.activeBranchId,
          );
          const profile = assertEligibleAuthSession(sessionCandidate, claims.tv);

          const nextIssued = await issueTokensForProfile(
            repos.refreshTokens,
            profile,
            claims.tv,
            stored.familyId,
            meta,
          );

          await repos.refreshTokens.linkReplacedBy(stored.id, nextIssued.refreshTokenRecordId);
          return nextIssued;
        });

        return {
          session: rotated.session,
          refreshToken: rotated.refreshToken,
        };
      } catch (err) {
        if (err instanceof RefreshTokenReuseRaceError) {
          await refreshTokenRepo.revokeFamily(stored.familyId, "CONCURRENT_REFRESH_REUSE");
          logger.warn(
            { userId: stored.userId, familyId: stored.familyId },
            "Concurrent refresh race detected; revoked token family",
          );
          throw new UnauthorizedError("Refresh token reuse detected", "TOKEN_REUSE_DETECTED");
        }
        throw err;
      }
      });
    },

    async logout(rawRefreshToken: string | undefined): Promise<void> {
      return runWithDbScope({ instituteId: null, bypassRls: true }, async () => {
      if (!rawRefreshToken) {
        return;
      }
      const tokenHash = hashRefreshToken(rawRefreshToken);
      const stored = await refreshTokenRepo.findByTokenHash(tokenHash);
      if (stored && stored.revokedAt === null) {
        await refreshTokenRepo.revokeIfActive(stored.id, "USER_LOGOUT");
      }
      });
    },

    async getMe(input: { userId: string; branchId: string | null }): Promise<AuthUserProfile> {
      const candidate = await usersRepo.findAuthSessionCandidate(input.userId, input.branchId);
      return assertEligibleAuthSession(candidate);
    },

    resolveVerifiedSession: resolveVerifiedUserSession,
  };
}
