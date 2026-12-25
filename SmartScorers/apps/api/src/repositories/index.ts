import { createDatabase } from "@smartscorers/db";
import { env } from "../config/env.js";
import { createPrismaAccessRepository } from "./prisma/access/index.js";
import { createPrismaAuditRepository } from "./prisma/audit/index.js";
import { createPrismaRefreshTokenRepository } from "./prisma/refreshTokens/index.js";
import { createPrismaTenantsRepository } from "./prisma/tenants/index.js";
import { createPrismaUnitOfWork } from "./prisma/unitOfWork.prisma.js";
import { createPrismaUsersRepository } from "./prisma/users/index.js";

export const database = createDatabase(env.DATABASE_URL);
export const accessRepository = createPrismaAccessRepository(database.prisma);
export const auditRepository = createPrismaAuditRepository(database.prisma);
export const usersRepository = createPrismaUsersRepository(database.prisma);
export const refreshTokenRepository = createPrismaRefreshTokenRepository(database.prisma);
export const tenantsRepository = createPrismaTenantsRepository(database.prisma);
export const unitOfWork = createPrismaUnitOfWork(database.prisma);
