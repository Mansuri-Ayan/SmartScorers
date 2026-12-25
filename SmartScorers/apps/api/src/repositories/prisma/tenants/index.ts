import type { PrismaExecutor } from "@smartscorers/db";
import type { TenantsRepository } from "../../contracts/tenants.repository.js";
import { createTenantsCreateRepository } from "./create.js";
import { createTenantsDeleteRepository } from "./delete.js";
import { createTenantsReadRepository } from "./read.js";
import { createTenantsUpdateRepository } from "./update.js";

export function createPrismaTenantsRepository(db: PrismaExecutor): TenantsRepository {
  const reader = createTenantsReadRepository(db);
  const creator = createTenantsCreateRepository(db);
  const updater = createTenantsUpdateRepository(db);
  const deleter = createTenantsDeleteRepository(db);

  return {
    listInstitutes: reader.listInstitutes,
    findInstituteById: reader.findInstituteById,
    findInstituteGuardById: reader.findInstituteGuardById,
    onboardInstitute: creator.onboardInstitute,
    updateInstitute: updater.updateInstitute,
    softDeleteInstitute: deleter.softDeleteInstitute,
    listBranches: reader.listBranches,
    findBranchById: reader.findBranchById,
    findBranchGuardById: reader.findBranchGuardById,
    countActiveBranches: reader.countActiveBranches,
    createBranch: creator.createBranch,
    updateBranch: updater.updateBranch,
    softDeleteBranch: deleter.softDeleteBranch,
    listInstituteEntitlements: reader.listInstituteEntitlements,
    upsertInstituteEntitlements: updater.upsertInstituteEntitlements,
  };
}
