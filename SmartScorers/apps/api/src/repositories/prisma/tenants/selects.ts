import type { Prisma } from "@smartscorers/db";
import type { RoleScope } from "@smartscorers/shared";
import type {
  BranchDetail,
  BranchGuardRecord,
  BranchListItem,
  InstituteDetail,
  InstituteEntitlementEntry,
  InstituteGuardRecord,
  InstituteListItem,
} from "../../../types/domain/index.js";

/** Lean columns displayed in institute table/list endpoints. */
export const INSTITUTE_LIST_SELECT = {
  id: true,
  code: true,
  name: true,
  type: true,
  ownerName: true,
  email: true,
  phone: true,
  city: true,
  state: true,
  status: true,
  maxBranches: true,
  createdAt: true,
  _count: {
    select: {
      branches: { where: { deletedAt: null } },
      users: { where: { deletedAt: null } },
    },
  },
} satisfies Prisma.InstituteSelect;

/** Full institute projection including denied entitlement keys for detail/edit views. */
export const INSTITUTE_DETAIL_SELECT = {
  ...INSTITUTE_LIST_SELECT,
  address: true,
  country: true,
  pincode: true,
  gstNumber: true,
  updatedAt: true,
  entitlements: {
    where: { isAllowed: false },
    select: {
      permission: {
        select: { key: true },
      },
    },
  },
} satisfies Prisma.InstituteSelect;

export const INSTITUTE_GUARD_SELECT = {
  id: true,
  status: true,
  maxBranches: true,
} satisfies Prisma.InstituteSelect;

export const BRANCH_LIST_SELECT = {
  id: true,
  instituteId: true,
  code: true,
  name: true,
  city: true,
  state: true,
  pincode: true,
  isMainBranch: true,
  isActive: true,
  createdAt: true,
} satisfies Prisma.BranchSelect;

export const BRANCH_DETAIL_SELECT = {
  ...BRANCH_LIST_SELECT,
  email: true,
  phone: true,
  address: true,
  updatedAt: true,
} satisfies Prisma.BranchSelect;

export const BRANCH_GUARD_SELECT = {
  id: true,
  instituteId: true,
  isMainBranch: true,
  isActive: true,
} satisfies Prisma.BranchSelect;

export function buildEntitlementPermissionSelect(instituteId: string) {
  return {
    id: true,
    key: true,
    module: true,
    action: true,
    displayName: true,
    description: true,
    minScope: true,
    isDangerous: true,
    instituteEntitlements: {
      where: { instituteId },
      select: { isAllowed: true },
    },
  } satisfies Prisma.PermissionSelect;
}

export type SelectedInstituteListRow = Prisma.InstituteGetPayload<{
  select: typeof INSTITUTE_LIST_SELECT;
}>;
export type SelectedInstituteDetailRow = Prisma.InstituteGetPayload<{
  select: typeof INSTITUTE_DETAIL_SELECT;
}>;
export type SelectedInstituteGuardRow = Prisma.InstituteGetPayload<{
  select: typeof INSTITUTE_GUARD_SELECT;
}>;
export type SelectedBranchListRow = Prisma.BranchGetPayload<{
  select: typeof BRANCH_LIST_SELECT;
}>;
export type SelectedBranchDetailRow = Prisma.BranchGetPayload<{
  select: typeof BRANCH_DETAIL_SELECT;
}>;
export type SelectedBranchGuardRow = Prisma.BranchGetPayload<{
  select: typeof BRANCH_GUARD_SELECT;
}>;
export type SelectedEntitlementPermissionRow = Prisma.PermissionGetPayload<{
  select: ReturnType<typeof buildEntitlementPermissionSelect>;
}>;

export function toInstituteListItem(row: SelectedInstituteListRow): InstituteListItem {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    type: row.type,
    ownerName: row.ownerName,
    email: row.email,
    phone: row.phone,
    city: row.city,
    state: row.state,
    status: row.status,
    maxBranches: row.maxBranches,
    branchCount: row._count.branches,
    userCount: row._count.users,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toInstituteDetail(row: SelectedInstituteDetailRow): InstituteDetail {
  return {
    ...toInstituteListItem(row),
    address: row.address,
    country: row.country,
    pincode: row.pincode,
    gstNumber: row.gstNumber,
    updatedAt: row.updatedAt.toISOString(),
    deniedEntitlementKeys: row.entitlements.map((e) => e.permission.key).sort(),
  };
}

export function toInstituteGuardRecord(row: SelectedInstituteGuardRow): InstituteGuardRecord {
  return {
    id: row.id,
    status: row.status,
    maxBranches: row.maxBranches,
  };
}

export function toBranchListItem(row: SelectedBranchListRow): BranchListItem {
  return {
    id: row.id,
    instituteId: row.instituteId,
    code: row.code,
    name: row.name,
    city: row.city,
    state: row.state,
    pincode: row.pincode,
    isMainBranch: row.isMainBranch,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toBranchDetail(row: SelectedBranchDetailRow): BranchDetail {
  return {
    ...toBranchListItem(row),
    email: row.email,
    phone: row.phone,
    address: row.address,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toBranchGuardRecord(row: SelectedBranchGuardRow): BranchGuardRecord {
  return {
    id: row.id,
    instituteId: row.instituteId,
    isMainBranch: row.isMainBranch,
    isActive: row.isActive,
  };
}

export function toInstituteEntitlementEntry(
  row: SelectedEntitlementPermissionRow,
): InstituteEntitlementEntry {
  return {
    permissionId: row.id,
    key: row.key,
    module: row.module,
    action: row.action,
    displayName: row.displayName,
    description: row.description,
    minScope: row.minScope as RoleScope,
    isDangerous: row.isDangerous,
    isAllowed: row.instituteEntitlements[0]?.isAllowed ?? true,
  };
}
