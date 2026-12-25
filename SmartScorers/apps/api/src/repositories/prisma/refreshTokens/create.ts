import type { PrismaExecutor } from "@smartscorers/db";
import type { CreateRefreshTokenInput } from "../../../types/domain/index.js";
import { rethrowMappedDbError } from "../errorHelper.js";
import { REFRESH_TOKEN_CREATED_SELECT } from "./selects.js";

export function createRefreshTokensCreateRepository(db: PrismaExecutor) {
  return {
    async create(input: CreateRefreshTokenInput): Promise<{ id: string }> {
      try {
        return await db.refreshToken.create({
          data: {
            ...(input.id ? { id: input.id } : {}),
            instituteId: input.instituteId,
            userId: input.userId,
            activeBranchId: input.activeBranchId,
            familyId: input.familyId,
            tokenHash: input.tokenHash,
            deviceName: input.deviceName,
            userAgent: input.userAgent,
            ipAddress: input.ipAddress,
            expiresAt: input.expiresAt,
          },
          select: REFRESH_TOKEN_CREATED_SELECT,
        });
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },
  };
}
