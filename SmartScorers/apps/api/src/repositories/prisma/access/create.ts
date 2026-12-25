import type { PrismaExecutor } from "@smartscorers/db";
import type { CreateRoleRepoInput, RoleDetail } from "../../../types/domain/index.js";
import { rethrowMappedDbError } from "../errorHelper.js";
import {
  ROLE_DETAIL_SCALAR_SELECT,
  ROLE_PERMISSION_ROW_SELECT,
  toRoleDetail,
} from "./selects.js";

export function createAccessCreateRepository(db: PrismaExecutor) {
  return {
    async createRole(input: CreateRoleRepoInput): Promise<RoleDetail> {
      try {
        const created = await db.role.create({
          data: {
            instituteId: input.instituteId,
            scope: input.scope,
            code: input.code,
            name: input.name,
            description: input.description,
            isSystem: input.isSystem,
            isDefault: input.isDefault,
            isActive: input.isActive,
            ...(input.permissions.length > 0
              ? {
                  rolePermissions: {
                    create: input.permissions.map((perm) => ({
                      instituteId: input.instituteId,
                      permissionId: perm.permissionId,
                      effect: perm.effect,
                      customisedByOwner: input.instituteId !== null,
                      updatedBy: input.updatedBy,
                    })),
                  },
                }
              : {}),
          },
          select: {
            ...ROLE_DETAIL_SCALAR_SELECT,
            rolePermissions: {
              select: ROLE_PERMISSION_ROW_SELECT,
            },
          },
        });

        return toRoleDetail(created, input.instituteId);
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },
  };
}
