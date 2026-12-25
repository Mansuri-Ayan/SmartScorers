import type { PrismaExecutor } from "@smartscorers/db";
import { rethrowMappedDbError } from "../errorHelper.js";

export function createRefreshTokensUpdateRepository(db: PrismaExecutor) {
  return {
    /** Atomic compare-and-swap revocation so concurrent refresh calls cannot both succeed. */
    async revokeIfActive(id: string, reason: string): Promise<boolean> {
      try {
        const result = await db.refreshToken.updateMany({
          where: { id, revokedAt: null },
          data: {
            revokedAt: new Date(),
            revokedReason: reason,
          },
        });
        return result.count === 1;
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },

    async linkReplacedBy(id: string, replacedById: string): Promise<void> {
      try {
        await db.refreshToken.update({
          where: { id },
          data: { replacedById },
          select: { id: true },
        });
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },

    async revokeFamily(familyId: string, reason: string): Promise<number> {
      try {
        const result = await db.refreshToken.updateMany({
          where: { familyId, revokedAt: null },
          data: {
            revokedAt: new Date(),
            revokedReason: reason,
          },
        });
        return result.count;
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },

    async revokeAllForUser(userId: string, reason: string): Promise<number> {
      try {
        const result = await db.refreshToken.updateMany({
          where: { userId, revokedAt: null },
          data: {
            revokedAt: new Date(),
            revokedReason: reason,
          },
        });
        return result.count;
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },
  };
}
