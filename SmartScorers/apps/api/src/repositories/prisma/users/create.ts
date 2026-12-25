import type { PrismaExecutor } from "@smartscorers/db";
import { SYSTEM_ROLE_CODES, type AuthUserProfile } from "@smartscorers/shared";
import { AppError } from "../../../errors/AppError.js";
import type { CreatePublicStudentInput } from "../../../types/domain/index.js";
import { rethrowMappedDbError } from "../errorHelper.js";
import { buildUserAuthSessionSelect, toAuthSessionCandidate } from "./selects.js";

export function createUsersCreateRepository(db: PrismaExecutor) {
  return {
    async createPublicStudent(input: CreatePublicStudentInput): Promise<AuthUserProfile> {
      try {
        const publicStudentRole = await db.role.findFirst({
          where: {
            instituteId: null,
            code: SYSTEM_ROLE_CODES.PUBLIC_STUDENT,
            isActive: true,
            deletedAt: null,
          },
          select: { id: true },
        });

        if (!publicStudentRole) {
          throw new AppError("System role public_student is not seeded", 500, {
            code: "SYSTEM_ROLE_MISSING",
          });
        }

        const created = await db.user.create({
          data: {
            instituteId: null,
            branchId: null,
            userType: "STUDENT",
            firstName: input.firstName,
            lastName: input.lastName,
            email: input.email,
            phone: input.phone,
            passwordHash: input.passwordHash,
            status: "ACTIVE",
            userRoles: {
              create: [{ roleId: publicStudentRole.id }],
            },
          },
          select: buildUserAuthSessionSelect(new Date()),
        });

        return toAuthSessionCandidate(created, null, false).profile;
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },
  };
}
