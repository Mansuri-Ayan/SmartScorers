import type { PrismaExecutor } from "@smartscorers/db";
import { NotFoundError } from "../../../errors/NotFoundError.js";
import { rethrowMappedDbError, withTransaction } from "../errorHelper.js";

export function createTenantsDeleteRepository(db: PrismaExecutor) {
  return {
    async softDeleteInstitute(id: string): Promise<void> {
      try {
        await withTransaction(db, async (tx) => {
          const now = new Date();
          const result = await tx.institute.updateMany({
            where: { id, deletedAt: null },
            data: { deletedAt: now, status: "INACTIVE" },
          });

          if (result.count === 0) {
            throw new NotFoundError("Institute not found", "INSTITUTE_NOT_FOUND");
          }

          await tx.branch.updateMany({
            where: { instituteId: id, deletedAt: null },
            data: { isActive: false },
          });
        });
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },

    async softDeleteBranch(instituteId: string, branchId: string): Promise<void> {
      try {
        await withTransaction(db, async (tx) => {
          const now = new Date();
          const result = await tx.branch.updateMany({
            where: {
              id: branchId,
              instituteId,
              deletedAt: null,
              isMainBranch: false,
            },
            data: {
              deletedAt: now,
              isActive: false,
            },
          });

          if (result.count === 0) {
            throw new NotFoundError(
              "Branch not found or main branch cannot be deleted",
              "BRANCH_NOT_FOUND",
            );
          }

          await tx.userBranch.updateMany({
            where: { instituteId, branchId, isActive: true },
            data: { isActive: false },
          });
        });
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },
  };
}
