import type { PrismaExecutor } from "@smartscorers/db";
import { rethrowMappedDbError } from "../errorHelper.js";

export function createUsersUpdateRepository(db: PrismaExecutor) {
  return {
    async updateLastLoginAt(userId: string): Promise<void> {
      try {
        await db.user.update({
          where: { id: userId },
          data: { lastLoginAt: new Date() },
          select: { id: true },
        });
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },
  };
}
