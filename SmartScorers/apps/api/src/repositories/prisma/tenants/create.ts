import type { PrismaExecutor } from "@smartscorers/db";
import { SYSTEM_ROLE_CODES } from "@smartscorers/shared";
import { AppError } from "../../../errors/AppError.js";
import type {
  BranchDetail,
  CreateBranchRepoInput,
  OnboardedInstituteResult,
  OnboardInstituteRepoInput,
} from "../../../types/domain/index.js";
import { rethrowMappedDbError, withTransaction } from "../errorHelper.js";
import {
  BRANCH_DETAIL_SELECT,
  INSTITUTE_DETAIL_SELECT,
  toBranchDetail,
  toInstituteDetail,
} from "./selects.js";

export function createTenantsCreateRepository(db: PrismaExecutor) {
  return {
    async onboardInstitute(input: OnboardInstituteRepoInput): Promise<OnboardedInstituteResult> {
      try {
        return await withTransaction(db, async (tx) => {
          const ownerRole = await tx.role.findFirst({
            where: {
              instituteId: null,
              code: SYSTEM_ROLE_CODES.INSTITUTE_OWNER,
              isActive: true,
              deletedAt: null,
            },
            select: { id: true },
          });

          if (!ownerRole) {
            throw new AppError("System role institute_owner is not seeded", 500, {
              code: "SYSTEM_ROLE_MISSING",
            });
          }

          const createdInstitute = await tx.institute.create({
            data: {
              code: input.code,
              name: input.name,
              type: input.type,
              ownerName: input.ownerName,
              email: input.email,
              phone: input.phone,
              address: input.address,
              city: input.city,
              state: input.state,
              country: input.country,
              pincode: input.pincode,
              gstNumber: input.gstNumber,
              maxBranches: input.maxBranches,
              status: "ACTIVE",
            },
            select: INSTITUTE_DETAIL_SELECT,
          });

          const createdBranch = await tx.branch.create({
            data: {
              instituteId: createdInstitute.id,
              code: input.mainBranch.code,
              name: input.mainBranch.name,
              email: input.mainBranch.email,
              phone: input.mainBranch.phone,
              address: input.mainBranch.address,
              city: input.mainBranch.city,
              state: input.mainBranch.state,
              pincode: input.mainBranch.pincode,
              isMainBranch: true,
              isActive: true,
            },
            select: BRANCH_DETAIL_SELECT,
          });

          const createdOwner = await tx.user.create({
            data: {
              instituteId: createdInstitute.id,
              branchId: createdBranch.id,
              userType: "INSTITUTE",
              firstName: input.owner.firstName,
              lastName: input.owner.lastName,
              email: input.owner.email,
              phone: input.owner.phone,
              passwordHash: input.owner.passwordHash,
              status: "ACTIVE",
              isEmailVerified: true,
            },
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          });

          await tx.userBranch.create({
            data: {
              instituteId: createdInstitute.id,
              userId: createdOwner.id,
              branchId: createdBranch.id,
              isPrimary: true,
              isActive: true,
              assignedBy: input.assignedBy,
            },
            select: { id: true },
          });

          await tx.userRole.create({
            data: {
              instituteId: createdInstitute.id,
              userId: createdOwner.id,
              roleId: ownerRole.id,
              branchId: null,
              assignedBy: input.assignedBy,
            },
            select: { id: true },
          });

          if (input.entitlements.length > 0) {
            await tx.instituteEntitlement.createMany({
              data: input.entitlements.map((entry) => ({
                instituteId: createdInstitute.id,
                permissionId: entry.permissionId,
                isAllowed: entry.isAllowed,
                updatedBy: input.assignedBy,
              })),
            });
          }

          const finalInstitute = await tx.institute.findUniqueOrThrow({
            where: { id: createdInstitute.id },
            select: INSTITUTE_DETAIL_SELECT,
          });

          return {
            institute: toInstituteDetail(finalInstitute),
            mainBranch: toBranchDetail(createdBranch),
            ownerUser: createdOwner,
          };
        });
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },

    async createBranch(instituteId: string, input: CreateBranchRepoInput): Promise<BranchDetail> {
      try {
        return await withTransaction(db, async (tx) => {
          if (input.isMainBranch) {
            await tx.branch.updateMany({
              where: { instituteId, isMainBranch: true, deletedAt: null },
              data: { isMainBranch: false },
            });
          }

          const created = await tx.branch.create({
            data: {
              instituteId,
              code: input.code,
              name: input.name,
              email: input.email,
              phone: input.phone,
              address: input.address,
              city: input.city,
              state: input.state,
              pincode: input.pincode,
              isMainBranch: input.isMainBranch,
              isActive: input.isActive,
            },
            select: BRANCH_DETAIL_SELECT,
          });

          return toBranchDetail(created);
        });
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },
  };
}
