import type { PrismaExecutor } from "@smartscorers/db";
import type { AuthSessionCandidate, UserLoginRecord } from "../../../types/domain/index.js";
import {
  buildUserAuthSessionSelect,
  toAuthSessionCandidate,
  toUserLoginRecord,
  USER_LOGIN_SELECT,
} from "./selects.js";

export function createUsersReadRepository(db: PrismaExecutor) {
  return {
    async findLoginCandidateByEmail(email: string): Promise<UserLoginRecord | null> {
      const row = await db.user.findFirst({
        where: {
          email,
          deletedAt: null,
        },
        select: USER_LOGIN_SELECT,
      });

      return row ? toUserLoginRecord(row) : null;
    },

    async findAuthSessionCandidate(
      userId: string,
      requestedBranchId: string | null,
    ): Promise<AuthSessionCandidate | null> {
      const now = new Date();
      const row = await db.user.findFirst({
        where: {
          id: userId,
          deletedAt: null,
        },
        select: buildUserAuthSessionSelect(now),
      });

      if (!row) {
        return null;
      }

      let ownerHasRequestedBranch = false;
      if (
        requestedBranchId !== null &&
        row.userType === "INSTITUTE" &&
        row.instituteId !== null
      ) {
        const branch = await db.branch.findFirst({
          where: {
            id: requestedBranchId,
            instituteId: row.instituteId,
            isActive: true,
            deletedAt: null,
          },
          select: { id: true },
        });
        ownerHasRequestedBranch = branch !== null;
      }

      return toAuthSessionCandidate(row, requestedBranchId, ownerHasRequestedBranch);
    },
  };
}
