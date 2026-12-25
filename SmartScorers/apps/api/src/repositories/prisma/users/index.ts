import type { PrismaExecutor } from "@smartscorers/db";
import type { UsersRepository } from "../../contracts/users.repository.js";
import { createUsersCreateRepository } from "./create.js";
import { createUsersDeleteRepository } from "./delete.js";
import { createUsersReadRepository } from "./read.js";
import { createUsersUpdateRepository } from "./update.js";

export function createPrismaUsersRepository(db: PrismaExecutor): UsersRepository {
  const reader = createUsersReadRepository(db);
  const creator = createUsersCreateRepository(db);
  const updater = createUsersUpdateRepository(db);
  const deleter = createUsersDeleteRepository(db);

  return {
    findLoginCandidateByEmail: reader.findLoginCandidateByEmail,
    findAuthSessionCandidate: reader.findAuthSessionCandidate,
    createPublicStudent: creator.createPublicStudent,
    updateLastLoginAt: updater.updateLastLoginAt,
    softDeleteUser: deleter.softDeleteUser,
  };
}
