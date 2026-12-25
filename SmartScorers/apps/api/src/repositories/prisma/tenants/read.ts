import type { Prisma, PrismaExecutor } from "@smartscorers/db";
import { PERMISSION_CATALOG } from "@smartscorers/shared";

const INSTITUTE_ENTITLEMENT_KEYS = PERMISSION_CATALOG.filter((p) =>
  p.allowedScopes.includes("INSTITUTE"),
).map((p) => p.key);
import type {
  BranchDetail,
  BranchGuardRecord,
  BranchListFilter,
  BranchListItem,
  EntitlementListFilter,
  InstituteDetail,
  InstituteEntitlementEntry,
  InstituteGuardRecord,
  InstituteListFilter,
  InstituteListItem,
} from "../../../types/domain/index.js";
import {
  BRANCH_DETAIL_SELECT,
  BRANCH_GUARD_SELECT,
  BRANCH_LIST_SELECT,
  buildEntitlementPermissionSelect,
  INSTITUTE_DETAIL_SELECT,
  INSTITUTE_GUARD_SELECT,
  INSTITUTE_LIST_SELECT,
  toBranchDetail,
  toBranchGuardRecord,
  toBranchListItem,
  toInstituteDetail,
  toInstituteEntitlementEntry,
  toInstituteGuardRecord,
  toInstituteListItem,
} from "./selects.js";

export function createTenantsReadRepository(db: PrismaExecutor) {
  return {
    async listInstitutes(
      filter: InstituteListFilter,
    ): Promise<{ items: InstituteListItem[]; totalItems: number }> {
      const conditions: Prisma.InstituteWhereInput[] = [{ deletedAt: null }];
      if (filter.type) {
        conditions.push({ type: filter.type });
      }
      if (filter.status) {
        conditions.push({ status: filter.status });
      }
      if (filter.search) {
        conditions.push({
          OR: [
            { name: { contains: filter.search, mode: "insensitive" } },
            { code: { contains: filter.search, mode: "insensitive" } },
            { email: { contains: filter.search, mode: "insensitive" } },
            { city: { contains: filter.search, mode: "insensitive" } },
          ],
        });
      }

      const where: Prisma.InstituteWhereInput =
        conditions.length === 1 ? conditions[0]! : { AND: conditions };
      const skip = (filter.page - 1) * filter.limit;

      const [rows, totalItems] = await Promise.all([
        db.institute.findMany({
          where,
          skip,
          take: filter.limit,
          orderBy: { createdAt: "desc" },
          select: INSTITUTE_LIST_SELECT,
        }),
        db.institute.count({ where }),
      ]);

      return {
        items: rows.map(toInstituteListItem),
        totalItems,
      };
    },

    async findInstituteById(id: string): Promise<InstituteDetail | null> {
      const row = await db.institute.findFirst({
        where: { id, deletedAt: null },
        select: INSTITUTE_DETAIL_SELECT,
      });
      return row ? toInstituteDetail(row) : null;
    },

    async findInstituteGuardById(id: string): Promise<InstituteGuardRecord | null> {
      const row = await db.institute.findFirst({
        where: { id, deletedAt: null },
        select: INSTITUTE_GUARD_SELECT,
      });
      return row ? toInstituteGuardRecord(row) : null;
    },

    async listBranches(
      instituteId: string,
      filter: BranchListFilter,
    ): Promise<{ items: BranchListItem[]; totalItems: number }> {
      const conditions: Prisma.BranchWhereInput[] = [
        { instituteId, deletedAt: null },
      ];
      if (filter.isActive !== undefined) {
        conditions.push({ isActive: filter.isActive });
      }
      if (filter.search) {
        conditions.push({
          OR: [
            { name: { contains: filter.search, mode: "insensitive" } },
            { code: { contains: filter.search, mode: "insensitive" } },
            { city: { contains: filter.search, mode: "insensitive" } },
          ],
        });
      }

      const where: Prisma.BranchWhereInput =
        conditions.length === 1 ? conditions[0]! : { AND: conditions };
      const skip = (filter.page - 1) * filter.limit;

      const [rows, totalItems] = await Promise.all([
        db.branch.findMany({
          where,
          skip,
          take: filter.limit,
          orderBy: [{ isMainBranch: "desc" }, { createdAt: "asc" }],
          select: BRANCH_LIST_SELECT,
        }),
        db.branch.count({ where }),
      ]);

      return {
        items: rows.map(toBranchListItem),
        totalItems,
      };
    },

    async findBranchById(instituteId: string, branchId: string): Promise<BranchDetail | null> {
      const row = await db.branch.findFirst({
        where: { id: branchId, instituteId, deletedAt: null },
        select: BRANCH_DETAIL_SELECT,
      });
      return row ? toBranchDetail(row) : null;
    },

    async findBranchGuardById(
      instituteId: string,
      branchId: string,
    ): Promise<BranchGuardRecord | null> {
      const row = await db.branch.findFirst({
        where: { id: branchId, instituteId, deletedAt: null },
        select: BRANCH_GUARD_SELECT,
      });
      return row ? toBranchGuardRecord(row) : null;
    },

    async countActiveBranches(instituteId: string): Promise<number> {
      return db.branch.count({
        where: { instituteId, deletedAt: null },
      });
    },

    async listInstituteEntitlements(
      instituteId: string,
      filter: EntitlementListFilter,
    ): Promise<{ items: InstituteEntitlementEntry[]; totalItems: number }> {
      const conditions: Prisma.PermissionWhereInput[] = [
        { isActive: true, key: { in: INSTITUTE_ENTITLEMENT_KEYS } },
      ];
      if (filter.module) {
        conditions.push({ module: filter.module });
      }
      if (filter.search) {
        conditions.push({
          OR: [
            { key: { contains: filter.search, mode: "insensitive" } },
            { displayName: { contains: filter.search, mode: "insensitive" } },
          ],
        });
      }
      if (filter.allowedOnly === false) {
        conditions.push({
          instituteEntitlements: {
            some: { instituteId, isAllowed: false },
          },
        });
      } else if (filter.allowedOnly === true) {
        conditions.push({
          NOT: {
            instituteEntitlements: {
              some: { instituteId, isAllowed: false },
            },
          },
        });
      }

      const where: Prisma.PermissionWhereInput =
        conditions.length === 1 ? conditions[0]! : { AND: conditions };
      const skip = (filter.page - 1) * filter.limit;

      const [rows, totalItems] = await Promise.all([
        db.permission.findMany({
          where,
          skip,
          take: filter.limit,
          orderBy: [{ module: "asc" }, { action: "asc" }],
          select: buildEntitlementPermissionSelect(instituteId),
        }),
        db.permission.count({ where }),
      ]);

      return {
        items: rows.map(toInstituteEntitlementEntry),
        totalItems,
      };
    },
  };
}
