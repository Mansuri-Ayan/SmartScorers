import type { PrismaExecutor } from "@smartscorers/db";
import type { RefreshTokenRepository } from "../../contracts/refreshToken.repository.js";
import { createRefreshTokensCreateRepository } from "./create.js";
import { createRefreshTokensDeleteRepository } from "./delete.js";
import { createRefreshTokensReadRepository } from "./read.js";
import { createRefreshTokensUpdateRepository } from "./update.js";

export function createPrismaRefreshTokenRepository(db: PrismaExecutor): RefreshTokenRepository {
  const reader = createRefreshTokensReadRepository(db);
  const creator = createRefreshTokensCreateRepository(db);
  const updater = createRefreshTokensUpdateRepository(db);
  const deleter = createRefreshTokensDeleteRepository(db);

  return {
    create: creator.create,
    findByTokenHash: reader.findByTokenHash,
    revokeIfActive: updater.revokeIfActive,
    linkReplacedBy: updater.linkReplacedBy,
    revokeFamily: updater.revokeFamily,
    revokeAllForUser: updater.revokeAllForUser,
    deleteExpiredBefore: deleter.deleteExpiredBefore,
  };
}
