import {
  SYSTEM_ROLE_CODES,
  type AuthUserProfile,
  type PermissionEffect,
} from "@smartscorers/shared";
import type { Prisma } from "@smartscorers/db";
import type {
  AuthSessionCandidate,
  UserLoginRecord,
} from "../../../types/domain/index.js";

/** Minimal user + institute columns for credential verification on login. */
export const USER_LOGIN_SELECT = {
  id: true,
  instituteId: true,
  branchId: true,
  userType: true,
  email: true,
  passwordHash: true,
  status: true,
  tokenVersion: true,
  institute: {
    select: {
      id: true,
      status: true,
      deletedAt: true,
    },
  },
} satisfies Prisma.UserSelect;

/** Single-query eager select resolving 4-layer effective permissions with zero N+1 queries. */
export function buildUserAuthSessionSelect(now: Date) {
  return {
    id: true,
    instituteId: true,
    branchId: true,
    userType: true,
    firstName: true,
    lastName: true,
    email: true,
    phone: true,
    status: true,
    isEmailVerified: true,
    isPhoneVerified: true,
    tokenVersion: true,
    branch: {
      select: {
        id: true,
        isActive: true,
        deletedAt: true,
      },
    },
    institute: {
      select: {
        id: true,
        status: true,
        deletedAt: true,
        entitlements: {
          where: { isAllowed: false },
          select: {
            permission: {
              select: { key: true },
            },
          },
        },
      },
    },
    branchMemberships: {
      where: {
        isActive: true,
        branch: { isActive: true, deletedAt: null },
      },
      select: {
        branchId: true,
        isPrimary: true,
      },
    },
    userRoles: {
      where: {
        role: { isActive: true, deletedAt: null },
      },
      select: {
        branchId: true,
        role: {
          select: {
            code: true,
            rolePermissions: {
              select: {
                instituteId: true,
                effect: true,
                permission: {
                  select: {
                    key: true,
                    isActive: true,
                  },
                },
              },
            },
          },
        },
      },
    },
    permissionOverrides: {
      where: {
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      select: {
        branchId: true,
        effect: true,
        permission: {
          select: {
            key: true,
            isActive: true,
          },
        },
      },
    },
  } satisfies Prisma.UserSelect;
}

export type SelectedUserLoginRow = Prisma.UserGetPayload<{ select: typeof USER_LOGIN_SELECT }>;
export type SelectedUserAuthSessionRow = Prisma.UserGetPayload<{
  select: ReturnType<typeof buildUserAuthSessionSelect>;
}>;

export function toUserLoginRecord(row: SelectedUserLoginRow): UserLoginRecord {
  return {
    id: row.id,
    instituteId: row.instituteId,
    branchId: row.branchId,
    userType: row.userType,
    email: row.email,
    passwordHash: row.passwordHash,
    status: row.status,
    tokenVersion: row.tokenVersion,
    instituteStatus: row.institute?.status ?? null,
    instituteDeletedAt: row.institute?.deletedAt ?? null,
  };
}

function resolveEffectiveBranch(
  row: SelectedUserAuthSessionRow,
  requestedBranchId: string | null,
  ownerHasRequestedBranch: boolean,
): { effectiveBranchId: string | null; requestedBranchAllowed: boolean } {
  if (row.instituteId === null) {
    return {
      effectiveBranchId: null,
      requestedBranchAllowed: requestedBranchId === null,
    };
  }

  const activeBranchIds = new Set(row.branchMemberships.map((m) => m.branchId));
  if (row.branch && row.branch.isActive && row.branch.deletedAt === null) {
    activeBranchIds.add(row.branch.id);
  }

  if (requestedBranchId !== null) {
    const allowed =
      activeBranchIds.has(requestedBranchId) ||
      (row.userType === "INSTITUTE" && ownerHasRequestedBranch);
    return {
      effectiveBranchId: allowed ? requestedBranchId : null,
      requestedBranchAllowed: allowed,
    };
  }

  const primary = row.branchMemberships.find((m) => m.isPrimary);
  const fallbackBranch =
    primary?.branchId ??
    (row.branch && row.branch.isActive && row.branch.deletedAt === null ? row.branch.id : null) ??
    row.branchMemberships[0]?.branchId ??
    null;

  return {
    effectiveBranchId: fallbackBranch,
    requestedBranchAllowed: true,
  };
}

/**
 * Evaluate 4-layer RBAC permissions from eager-loaded relational rows:
 * 1) Active branch filter -> 2) Role permissions (institute custom > global default; DENY wins)
 * -> 3) Institute entitlement blocks -> 4) User overrides (branch override > global user override).
 */
export function toAuthSessionCandidate(
  row: SelectedUserAuthSessionRow,
  requestedBranchId: string | null,
  ownerHasRequestedBranch: boolean,
): AuthSessionCandidate {
  const { effectiveBranchId, requestedBranchAllowed } = resolveEffectiveBranch(
    row,
    requestedBranchId,
    ownerHasRequestedBranch,
  );

  const instituteActive =
    row.instituteId === null ||
    (row.institute !== null &&
      row.institute.deletedAt === null &&
      row.institute.status === "ACTIVE");

  const activeUserRoles = row.userRoles.filter(
    (ur) => ur.branchId === null || ur.branchId === effectiveBranchId,
  );

  const roleCodes = Array.from(new Set(activeUserRoles.map((ur) => ur.role.code))).sort();
  const isPlatformAdmin =
    row.userType === "SAAS_ADMIN" && roleCodes.includes(SYSTEM_ROLE_CODES.SAAS_ADMIN);

  // Layer 2: aggregate effective role permissions across active roles.
  const roleEffectMap = new Map<string, PermissionEffect>();
  for (const userRole of activeUserRoles) {
    const perRoleMap = new Map<string, { effect: PermissionEffect; isInstituteCustom: boolean }>();

    for (const rp of userRole.role.rolePermissions) {
      if (!rp.permission.isActive) {
        continue;
      }
      if (rp.instituteId !== null && rp.instituteId !== row.instituteId) {
        continue;
      }

      const isInstituteCustom = row.instituteId !== null && rp.instituteId === row.instituteId;
      const prev = perRoleMap.get(rp.permission.key);
      if (!prev || (isInstituteCustom && !prev.isInstituteCustom)) {
        perRoleMap.set(rp.permission.key, { effect: rp.effect, isInstituteCustom });
      }
    }

    for (const [key, entry] of perRoleMap) {
      const current = roleEffectMap.get(key);
      if (entry.effect === "DENY" || current === undefined) {
        roleEffectMap.set(key, entry.effect);
      }
    }
  }

  const effectiveAllowed = new Set<string>();
  for (const [key, effect] of roleEffectMap) {
    if (effect === "ALLOW") {
      effectiveAllowed.add(key);
    }
  }

  // Layer 3: hard-strip keys disabled by institute entitlements (non-platform callers).
  const blockedByInstitute = new Set(
    row.institute?.entitlements.map((item) => item.permission.key) ?? [],
  );
  if (!isPlatformAdmin) {
    for (const key of blockedByInstitute) {
      effectiveAllowed.delete(key);
    }
  }

  // Layer 4: apply global user overrides first, then branch-specific user overrides.
  const relevantOverrides = row.permissionOverrides
    .filter((ov) => ov.permission.isActive && (ov.branchId === null || ov.branchId === effectiveBranchId))
    .sort((a, b) => (a.branchId === null && b.branchId !== null ? -1 : 0));

  for (const ov of relevantOverrides) {
    const key = ov.permission.key;
    if (!isPlatformAdmin && blockedByInstitute.has(key)) {
      effectiveAllowed.delete(key);
      continue;
    }
    if (ov.effect === "DENY") {
      effectiveAllowed.delete(key);
    } else {
      effectiveAllowed.add(key);
    }
  }

  const profile: AuthUserProfile = {
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    email: row.email,
    phone: row.phone,
    userType: row.userType,
    status: row.status,
    instituteId: row.instituteId,
    branchId: effectiveBranchId,
    isEmailVerified: row.isEmailVerified,
    isPhoneVerified: row.isPhoneVerified,
    isPlatformAdmin,
    roleCodes,
    permissions: Array.from(effectiveAllowed).sort(),
  };

  return {
    profile,
    status: row.status,
    tokenVersion: row.tokenVersion,
    instituteActive,
    requestedBranchAllowed,
  };
}
