import type { PermissionEffect, RoleScope } from "@smartscorers/shared";

export interface ActorScopeContext {
  userId: string;
  instituteId: string | null;
  isPlatformAdmin: boolean;
}

/** Lean role projection for paginated list views. */
export interface RoleListItem {
  id: string;
  scope: RoleScope;
  code: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  isDefault: boolean;
  isActive: boolean;
}

/** Lean role guard fields for authorization/delete/update pre-checks. */
export interface RoleGuardRecord {
  id: string;
  instituteId: string | null;
  scope: RoleScope;
  code: string;
  isSystem: boolean;
}

export interface RolePermissionEntry {
  id: string;
  permissionId: string;
  module: string;
  action: string;
  key: string;
  displayName: string;
  effect: PermissionEffect;
  customisedByOwner: boolean;
  instituteId: string | null;
}

/** Full role detail projection for single-role inspection & mutations. */
export interface RoleDetail extends RoleListItem {
  instituteId: string | null;
  createdAt: string;
  updatedAt: string;
  permissions: RolePermissionEntry[];
}

export interface PermissionCatalogEntry {
  id: string;
  module: string;
  action: string;
  key: string;
  displayName: string;
  description: string | null;
  minScope: RoleScope;
  isDangerous: boolean;
  isActive: boolean;
}

/** Minimal key-to-id projection used when validating permission grants. */
export interface PermissionKeyLookup {
  id: string;
  key: string;
}

export interface RoleListFilter {
  page: number;
  limit: number;
  search?: string;
  scope?: RoleScope;
  isActive?: boolean;
  includeSystem: boolean;
  actor: ActorScopeContext;
}

export interface PermissionListFilter {
  page: number;
  limit: number;
  search?: string;
  scope?: RoleScope;
  module?: string;
  activeOnly: boolean;
}

export interface RolePermissionAssignmentInput {
  permissionId: string;
  effect: PermissionEffect;
}

export interface CreateRoleRepoInput {
  instituteId: string | null;
  scope: RoleScope;
  code: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  isDefault: boolean;
  isActive: boolean;
  updatedBy: string;
  permissions: RolePermissionAssignmentInput[];
}

export interface UpdateRoleRepoInput {
  name?: string;
  description?: string | null;
  isDefault?: boolean;
  isActive?: boolean;
  permissionInstituteId: string | null;
  updatedBy: string;
  replacePermissions?: RolePermissionAssignmentInput[];
  updateScalars: boolean;
}
