import type { Prisma, PrismaExecutor } from "@smartscorers/db";
import { NotFoundError } from "../../../errors/NotFoundError.js";
import type {
  ActorScopeContext,
  RoleDetail,
  UpdateRoleRepoInput,
} from "../../../types/domain/index.js";
import { rethrowMappedDbError, withTransaction } from "../errorHelper.js";
import { createAccessReadRepository } from "./read.js";

export function createAccessUpdateRepository(db: PrismaExecutor) {
  return {
    async updateRole(
      id: string,
      input: UpdateRoleRepoInput,
      actor: ActorScopeContext,
    ): Promise<RoleDetail> {
      try {
        return await withTransaction(db, async (tx) => {
          if (input.updateScalars) {
            const scalarData: Prisma.RoleUpdateInput = {
              ...(input.name !== undefined ? { name: input.name } : {}),
              ...(input.description !== undefined ? { description: input.description } : {}),
              ...(input.isDefault !== undefined ? { isDefault: input.isDefault } : {}),
              ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
            };
            if (Object.keys(scalarData).length > 0) {
              await tx.role.update({
                where: { id },
                data: scalarData,
                select: { id: true },
              });
            }
          }

          if (input.replacePermissions !== undefined) {
            await tx.rolePermission.deleteMany({
              where: {
                roleId: id,
                instituteId: input.permissionInstituteId,
              },
            });

            if (input.replacePermissions.length > 0) {
              await tx.rolePermission.createMany({
                data: input.replacePermissions.map((perm) => ({
                  instituteId: input.permissionInstituteId,
                  roleId: id,
                  permissionId: perm.permissionId,
                  effect: perm.effect,
                  customisedByOwner: input.permissionInstituteId !== null,
                  updatedBy: input.updatedBy,
                })),
              });
            }
          }

          const reader = createAccessReadRepository(tx);
          const updated = await reader.findRoleById(id, actor);
          if (!updated) {
            throw new NotFoundError("Role not found", "ROLE_NOT_FOUND");
          }
          return updated;
        });
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },
  };
}
