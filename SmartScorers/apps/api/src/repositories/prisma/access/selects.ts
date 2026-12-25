import type { Prisma } from "@smartscorers/db";
import type { RoleScope } from "@smartscorers/shared";
import type {
  ActorScopeContext,
  PermissionCatalogEntry,
  PermissionKeyLookup,
  RoleDetail,
  RoleGuardRecord,
  RoleListItem,
  RolePermissionEntry,
} from "../../../types/domain/index.js";

/** Lean columns displayed in role list/table endpoints. */
export const ROLE_LIST_SELECT = {
  id: true,
  scope: true,
  code: true,
  name: true,
  description: true,
  isSystem: true,
  isDefault: true,
  isActive: true,
} satisfies Prisma.RoleSelect;

/** Minimal columns needed for update/delete scope and ownership checks. */
export const ROLE_GUARD_SELECT = {
  id: true,
  instituteId: true,
  scope: true,
  code: true,
  isSystem: true,
} satisfies Prisma.RoleSelect;

export const ROLE_DETAIL_SCALAR_SELECT = {
  ...ROLE_LIST_SELECT,
  instituteId: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.RoleSelect;

export const ROLE_PERMISSION_ROW_SELECT = {
  id: true,
  instituteId: true,
  effect: true,
  customisedByOwner: true,
  permission: {
    select: {
      id: true,
      module: true,
      action: true,
      key: true,
      displayName: true,
    },
  },
} satisfies Prisma.RolePermissionSelect;

export const PERMISSION_LIST_SELECT = {
  id: true,
  module: true,
  action: true,
  key: true,
  displayName: true,
  description: true,
  minScope: true,
  isDangerous: true,
  isActive: true,
} satisfies Prisma.PermissionSelect;

export const PERMISSION_KEY_ID_SELECT = {
  id: true,
  key: true,
} satisfies Prisma.PermissionSelect;

export type SelectedRoleListRow = Prisma.RoleGetPayload<{ select: typeof ROLE_LIST_SELECT }>;
export type SelectedRoleGuardRow = Prisma.RoleGetPayload<{ select: typeof ROLE_GUARD_SELECT }>;
export type SelectedRolePermissionRow = Prisma.RolePermissionGetPayload<{
  select: typeof ROLE_PERMISSION_ROW_SELECT;
}>;
export type SelectedPermissionRow = Prisma.PermissionGetPayload<{
  select: typeof PERMISSION_LIST_SELECT;
}>;
export type SelectedPermissionLookupRow = Prisma.PermissionGetPayload<{
  select: typeof PERMISSION_KEY_ID_SELECT;
}>;

export type SelectedRoleDetailRow = Prisma.RoleGetPayload<{
  select: typeof ROLE_DETAIL_SCALAR_SELECT;
}> & {
  rolePermissions: SelectedRolePermissionRow[];
};

export function toRoleListItem(row: SelectedRoleListRow): RoleListItem {
  return {
    id: row.id,
    scope: row.scope,
    code: row.code,
    name: row.name,
    description: row.description,
    isSystem: row.isSystem,
    isDefault: row.isDefault,
    isActive: row.isActive,
  };
}

export function toRoleGuardRecord(row: SelectedRoleGuardRow): RoleGuardRecord {
  return {
    id: row.id,
    instituteId: row.instituteId,
    scope: row.scope,
    code: row.code,
    isSystem: row.isSystem,
  };
}

export function toPermissionCatalogEntry(row: SelectedPermissionRow): PermissionCatalogEntry {
  return {
    id: row.id,
    module: row.module,
    action: row.action,
    key: row.key,
    displayName: row.displayName,
    description: row.description,
    minScope: row.minScope,
    isDangerous: row.isDangerous,
    isActive: row.isActive,
  };
}

export function toPermissionKeyLookup(row: SelectedPermissionLookupRow): PermissionKeyLookup {
  return {
    id: row.id,
    key: row.key,
  };
}

/** Merge institute-level role permission overrides over global system defaults. */
export function mergeRolePermissions(
  rows: SelectedRolePermissionRow[],
  targetInstituteId: string | null,
): RolePermissionEntry[] {
  const merged = new Map<string, RolePermissionEntry>();

  for (const row of rows) {
    if (row.instituteId === null) {
      merged.set(row.permission.id, {
        id: row.id,
        permissionId: row.permission.id,
        module: row.permission.module,
        action: row.permission.action,
        key: row.permission.key,
        displayName: row.permission.displayName,
        effect: row.effect,
        customisedByOwner: row.customisedByOwner,
        instituteId: row.instituteId,
      });
    }
  }

  for (const row of rows) {
    if (row.instituteId !== null && (targetInstituteId === null || row.instituteId === targetInstituteId)) {
      merged.set(row.permission.id, {
        id: row.id,
        permissionId: row.permission.id,
        module: row.permission.module,
        action: row.permission.action,
        key: row.permission.key,
        displayName: row.permission.displayName,
        effect: row.effect,
        customisedByOwner: row.customisedByOwner,
        instituteId: row.instituteId,
      });
    }
  }

  return Array.from(merged.values()).sort((a, b) => a.key.localeCompare(b.key));
}

export function toRoleDetail(
  role: SelectedRoleDetailRow,
  actorInstituteId: string | null,
): RoleDetail {
  const targetInstituteId = role.instituteId ?? actorInstituteId;
  return {
    ...toRoleListItem(role),
    instituteId: role.instituteId,
    createdAt: role.createdAt.toISOString(),
    updatedAt: role.updatedAt.toISOString(),
    permissions: mergeRolePermissions(role.rolePermissions, targetInstituteId),
  };
}

const TENANT_VISIBLE_SYSTEM_SCOPES: RoleScope[] = ["INSTITUTE", "BRANCH"];

/** Restrict visible roles according to caller scope while always filtering deletedAt = null. */
export function buildVisibleRoleWhere(
  actor: ActorScopeContext,
  includeSystem = true,
): Prisma.RoleWhereInput {
  if (actor.isPlatformAdmin) {
    return includeSystem ? { deletedAt: null } : { deletedAt: null, isSystem: false };
  }

  if (!actor.instituteId) {
    return {
      deletedAt: null,
      instituteId: null,
      scope: "PUBLIC",
    };
  }

  if (!includeSystem) {
    return {
      deletedAt: null,
      instituteId: actor.instituteId,
    };
  }

  return {
    deletedAt: null,
    OR: [
      { instituteId: actor.instituteId },
      {
        instituteId: null,
        scope: { in: TENANT_VISIBLE_SYSTEM_SCOPES },
      },
    ],
  };
}
