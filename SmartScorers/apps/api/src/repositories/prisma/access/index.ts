import type { PrismaExecutor } from "@smartscorers/db";
import type { AccessRepository } from "../../contracts/access.repository.js";
import { createAccessCreateRepository } from "./create.js";
import { createAccessDeleteRepository } from "./delete.js";
import { createAccessReadRepository } from "./read.js";
import { createAccessUpdateRepository } from "./update.js";

export function createPrismaAccessRepository(db: PrismaExecutor): AccessRepository {
  const reader = createAccessReadRepository(db);
  const creator = createAccessCreateRepository(db);
  const updater = createAccessUpdateRepository(db);
  const deleter = createAccessDeleteRepository(db);

  return {
    listRoles: reader.listRoles,
    findRoleById: reader.findRoleById,
    findRoleGuardById: reader.findRoleGuardById,
    existsRoleByCode: reader.existsRoleByCode,
    countRoleAssignments: reader.countRoleAssignments,
    listPermissions: reader.listPermissions,
    findPermissionsByKeys: reader.findPermissionsByKeys,
    createRole: creator.createRole,
    updateRole: updater.updateRole,
    softDeleteRole: deleter.softDeleteRole,
  };
}
