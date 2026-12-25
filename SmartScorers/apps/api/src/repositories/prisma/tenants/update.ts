import type { PrismaExecutor } from "@smartscorers/db";
import type {
  BranchDetail,
  InstituteDetail,
  UpdateBranchRepoInput,
  UpdateInstituteRepoInput,
} from "../../../types/domain/index.js";
import { rethrowMappedDbError, withTransaction } from "../errorHelper.js";
import {
  BRANCH_DETAIL_SELECT,
  INSTITUTE_DETAIL_SELECT,
  toBranchDetail,
  toInstituteDetail,
} from "./selects.js";

export function createTenantsUpdateRepository(db: PrismaExecutor) {
  return {
    async updateInstitute(id: string, input: UpdateInstituteRepoInput): Promise<InstituteDetail> {
      try {
        const updated = await db.institute.update({
          where: { id },
          data: {
            ...(input.name !== undefined ? { name: input.name } : {}),
            ...(input.type !== undefined ? { type: input.type } : {}),
            ...(input.ownerName !== undefined ? { ownerName: input.ownerName } : {}),
            ...(input.email !== undefined ? { email: input.email } : {}),
            ...(input.phone !== undefined ? { phone: input.phone } : {}),
            ...(input.address !== undefined ? { address: input.address } : {}),
            ...(input.city !== undefined ? { city: input.city } : {}),
            ...(input.state !== undefined ? { state: input.state } : {}),
            ...(input.country !== undefined ? { country: input.country } : {}),
            ...(input.pincode !== undefined ? { pincode: input.pincode } : {}),
            ...(input.gstNumber !== undefined ? { gstNumber: input.gstNumber } : {}),
            ...(input.status !== undefined ? { status: input.status } : {}),
            ...(input.maxBranches !== undefined ? { maxBranches: input.maxBranches } : {}),
          },
          select: INSTITUTE_DETAIL_SELECT,
        });
        return toInstituteDetail(updated);
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },

    async updateBranch(
      _instituteId: string,
      branchId: string,
      input: UpdateBranchRepoInput,
    ): Promise<BranchDetail> {
      try {
        const updated = await db.branch.update({
          where: { id: branchId },
          data: {
            ...(input.name !== undefined ? { name: input.name } : {}),
            ...(input.email !== undefined ? { email: input.email } : {}),
            ...(input.phone !== undefined ? { phone: input.phone } : {}),
            ...(input.address !== undefined ? { address: input.address } : {}),
            ...(input.city !== undefined ? { city: input.city } : {}),
            ...(input.state !== undefined ? { state: input.state } : {}),
            ...(input.pincode !== undefined ? { pincode: input.pincode } : {}),
            ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
          },
          select: BRANCH_DETAIL_SELECT,
        });
        return toBranchDetail(updated);
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },

    async upsertInstituteEntitlements(
      instituteId: string,
      updatedBy: string,
      items: ReadonlyArray<{ permissionId: string; isAllowed: boolean }>,
    ): Promise<number> {
      if (items.length === 0) {
        return 0;
      }

      try {
        return await withTransaction(db, async (tx) => {
          const permissionIds = items.map((item) => item.permissionId);
          const existingRows = await tx.instituteEntitlement.findMany({
            where: {
              instituteId,
              permissionId: { in: permissionIds },
            },
            select: {
              id: true,
              permissionId: true,
              isAllowed: true,
            },
          });

          const existingByPermId = new Map(existingRows.map((row) => [row.permissionId, row]));
          const toCreate: Array<{
            instituteId: string;
            permissionId: string;
            isAllowed: boolean;
            updatedBy: string;
          }> = [];
          const allowUpdateIds: string[] = [];
          const denyUpdateIds: string[] = [];

          for (const item of items) {
            const existing = existingByPermId.get(item.permissionId);
            if (!existing) {
              toCreate.push({
                instituteId,
                permissionId: item.permissionId,
                isAllowed: item.isAllowed,
                updatedBy,
              });
            } else if (existing.isAllowed !== item.isAllowed) {
              if (item.isAllowed) {
                allowUpdateIds.push(existing.id);
              } else {
                denyUpdateIds.push(existing.id);
              }
            }
          }

          let affected = 0;
          if (toCreate.length > 0) {
            const inserted = await tx.instituteEntitlement.createMany({ data: toCreate });
            affected += inserted.count;
          }
          if (allowUpdateIds.length > 0) {
            const updated = await tx.instituteEntitlement.updateMany({
              where: { id: { in: allowUpdateIds } },
              data: { isAllowed: true, updatedBy },
            });
            affected += updated.count;
          }
          if (denyUpdateIds.length > 0) {
            const updated = await tx.instituteEntitlement.updateMany({
              where: { id: { in: denyUpdateIds } },
              data: { isAllowed: false, updatedBy },
            });
            affected += updated.count;
          }

          return affected;
        });
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },
  };
}
