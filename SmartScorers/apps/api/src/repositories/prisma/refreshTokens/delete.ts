import type { PrismaExecutor } from "@smartscorers/db";
import { rethrowMappedDbError } from "../errorHelper.js";

export function createRefreshTokensDeleteRepository(db: PrismaExecutor) {
  return {
    async deleteExpiredBefore(cutoff: Date): Promise<number> {
      try {
        const result = await db.refreshToken.deleteMany({
          where: { expiresAt: { lt: cutoff } },
        });
        return result.count;
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },
  };
}
