import {
  applyDbScopeToTx,
  getDbScope,
  runWithDbScope,
  type PrismaClient,
} from "@smartscorers/db";
import type { UnitOfWork, UnitOfWorkRepositories } from "../contracts/unitOfWork.js";
import { createPrismaAccessRepository } from "./access/index.js";
import { createPrismaAuditRepository } from "./audit/index.js";
import { createPrismaRefreshTokenRepository } from "./refreshTokens/index.js";
import { createPrismaTenantsRepository } from "./tenants/index.js";
import { createPrismaUsersRepository } from "./users/index.js";

export function createPrismaUnitOfWork(prisma: PrismaClient): UnitOfWork {
  return {
    async run<T>(work: (repos: UnitOfWorkRepositories) => Promise<T>): Promise<T> {
      const scope = getDbScope() ?? { instituteId: null, bypassRls: false };
      return prisma.$transaction(async (tx) => {
        await applyDbScopeToTx(tx, scope);
        const repos: UnitOfWorkRepositories = {
          access: createPrismaAccessRepository(tx),
          audit: createPrismaAuditRepository(tx),
          users: createPrismaUsersRepository(tx),
          refreshTokens: createPrismaRefreshTokenRepository(tx),
          tenants: createPrismaTenantsRepository(tx),
        };
        return runWithDbScope({ ...scope, inTransaction: true }, () => work(repos));
      });
    },
  };
}
