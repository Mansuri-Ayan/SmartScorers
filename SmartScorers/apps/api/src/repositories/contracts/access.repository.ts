import type {
  ActorScopeContext,
  CreateRoleRepoInput,
  PermissionCatalogEntry,
  PermissionKeyLookup,
  PermissionListFilter,
  RoleDetail,
  RoleGuardRecord,
  RoleListFilter,
  RoleListItem,
  UpdateRoleRepoInput,
} from "../../types/domain/index.js";

export interface AccessRepository {
  listRoles(filter: RoleListFilter): Promise<{ items: RoleListItem[]; totalItems: number }>;
  findRoleById(id: string, actor: ActorScopeContext): Promise<RoleDetail | null>;
  findRoleGuardById(id: string, actor: ActorScopeContext): Promise<RoleGuardRecord | null>;
  existsRoleByCode(code: string, instituteId: string | null): Promise<boolean>;
  countRoleAssignments(roleId: string): Promise<number>;
  createRole(input: CreateRoleRepoInput): Promise<RoleDetail>;
  updateRole(id: string, input: UpdateRoleRepoInput, actor: ActorScopeContext): Promise<RoleDetail>;
  softDeleteRole(id: string): Promise<void>;
  listPermissions(
    filter: PermissionListFilter,
  ): Promise<{ items: PermissionCatalogEntry[]; totalItems: number }>;
  findPermissionsByKeys(keys: readonly string[]): Promise<PermissionKeyLookup[]>;
}
