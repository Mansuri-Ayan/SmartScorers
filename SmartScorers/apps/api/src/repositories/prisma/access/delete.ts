import type { PrismaExecutor } from "@smartscorers/db";
import { NotFoundError } from "../../../errors/NotFoundError.js";
import { rethrowMappedDbError } from "../errorHelper.js";

export function createAccessDeleteRepository(db: PrismaExecutor) {
  return {
    async softDeleteRole(id: string): Promise<void> {
      try {
        const result = await db.role.updateMany({
          where: {
            id,
            deletedAt: null,
            isSystem: false,
          },
          data: {
            deletedAt: new Date(),
            isActive: false,
          },
        });

        if (result.count === 0) {
          throw new NotFoundError("Role not found or cannot be deleted", "ROLE_NOT_FOUND");
        }
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },
  };
}
