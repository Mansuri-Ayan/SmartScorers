import type { PrismaExecutor } from "@smartscorers/db";
import type { RefreshTokenRecord } from "../../../types/domain/index.js";
import { REFRESH_TOKEN_RECORD_SELECT, toRefreshTokenRecord } from "./selects.js";

export function createRefreshTokensReadRepository(db: PrismaExecutor) {
  return {
    async findByTokenHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
      const row = await db.refreshToken.findUnique({
        where: { tokenHash },
        select: REFRESH_TOKEN_RECORD_SELECT,
      });

      return row ? toRefreshTokenRecord(row) : null;
    },
  };
}
