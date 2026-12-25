import type { PrismaExecutor } from "@smartscorers/db";
import { NotFoundError } from "../../../errors/NotFoundError.js";
import { rethrowMappedDbError } from "../errorHelper.js";

export function createUsersDeleteRepository(db: PrismaExecutor) {
  return {
    async softDeleteUser(userId: string): Promise<void> {
      try {
        const result = await db.user.updateMany({
          where: {
            id: userId,
            deletedAt: null,
          },
          data: {
            deletedAt: new Date(),
            status: "INACTIVE",
            tokenVersion: { increment: 1 },
          },
        });

        if (result.count === 0) {
          throw new NotFoundError("User not found", "USER_NOT_FOUND");
        }
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },
  };
}
