import {
  isPermissionAllowedForScope,
  SYSTEM_ROLE_CODES,
  type CreateRoleBody,
  type PaginatedResult,
  type PermissionListQueryParams,
  type RoleListQueryParams,
  type RoleScope,
  type UpdateRoleBody,
} from "@smartscorers/shared";
import { BadRequestError } from "../errors/BadRequestError.js";
import { ConflictError } from "../errors/ConflictError.js";
import { ForbiddenError } from "../errors/ForbiddenError.js";
import { NotFoundError } from "../errors/NotFoundError.js";
import type { AccessRepository } from "../repositories/contracts/access.repository.js";
import type {
  ActorScopeContext,
  PermissionCatalogEntry,
  RoleDetail,
  RoleListItem,
  RolePermissionAssignmentInput,
} from "../types/domain/index.js";
import { buildPaginationMeta, parsePagination } from "../utils/pagination.js";

export interface AccessServiceDeps {
  accessRepo: AccessRepository;
}

const RESERVED_SYSTEM_CODES = new Set<string>(Object.values(SYSTEM_ROLE_CODES));
const INSTITUTE_CREATABLE_SCOPES = new Set<RoleScope>(["INSTITUTE", "BRANCH"]);

export function createAccessService({ accessRepo }: AccessServiceDeps) {
  async function resolveAndValidatePermissions(
    items: NonNullable<CreateRoleBody["permissions"]>,
    roleScope: RoleScope,
  ): Promise<RolePermissionAssignmentInput[]> {
    if (items.length === 0) {
      return [];
    }

    const deduped = new Map<string, "ALLOW" | "DENY">();
    for (const item of items) {
      deduped.set(item.permissionKey, item.effect);
    }

    const keys = Array.from(deduped.keys());
    for (const key of keys) {
      if (!isPermissionAllowedForScope(key, roleScope)) {
        throw new BadRequestError(
          `Permission '${key}' is not valid for '${roleScope}' scope`,
          "INVALID_PERMISSION_SCOPE",
        );
      }
    }

    const catalogEntries = await accessRepo.findPermissionsByKeys(keys);
    const idByKey = new Map(catalogEntries.map((entry) => [entry.key, entry.id]));

    const missingKeys = keys.filter((key) => !idByKey.has(key));
    if (missingKeys.length > 0) {
      throw new BadRequestError(
        `Unknown or inactive permission keys: ${missingKeys.join(", ")}`,
        "UNKNOWN_PERMISSIONS",
      );
    }

    return keys.map((key) => ({
      permissionId: idByKey.get(key)!,
      effect: deduped.get(key)!,
    }));
  }

  return {
    async listRoles(
      query: RoleListQueryParams,
      actor: ActorScopeContext,
    ): Promise<PaginatedResult<RoleListItem>> {
      const { page, limit } = parsePagination(query);
      const { items, totalItems } = await accessRepo.listRoles({
        page,
        limit,
        search: query.search,
        scope: query.scope,
        isActive: query.isActive,
        includeSystem: query.includeSystem ?? true,
        actor,
      });

      return {
        items,
        meta: buildPaginationMeta(page, limit, totalItems),
      };
    },

    async getRoleById(id: string, actor: ActorScopeContext): Promise<RoleDetail> {
      const role = await accessRepo.findRoleById(id, actor);
      if (!role) {
        throw new NotFoundError("Role not found", "ROLE_NOT_FOUND");
      }
      return role;
    },

    async listPermissions(
      query: PermissionListQueryParams,
    ): Promise<PaginatedResult<PermissionCatalogEntry>> {
      const { page, limit } = parsePagination(query);
      const { items, totalItems } = await accessRepo.listPermissions({
        page,
        limit,
        search: query.search,
        scope: query.scope,
        module: query.module,
        activeOnly: query.activeOnly ?? true,
      });

      return {
        items,
        meta: buildPaginationMeta(page, limit, totalItems),
      };
    },

    async createRole(body: CreateRoleBody, actor: ActorScopeContext): Promise<RoleDetail> {
      if (!actor.isPlatformAdmin && !actor.instituteId) {
        throw new ForbiddenError("Only platform or institute administrators can create roles");
      }

      if (!actor.isPlatformAdmin && !INSTITUTE_CREATABLE_SCOPES.has(body.scope)) {
        throw new ForbiddenError(
          "Institutes can only create INSTITUTE or BRANCH scoped custom roles",
          "INVALID_ROLE_SCOPE",
        );
      }

      const targetInstituteId = actor.isPlatformAdmin ? null : actor.instituteId;

      if (!actor.isPlatformAdmin && RESERVED_SYSTEM_CODES.has(body.code)) {
        throw new ConflictError(
          `Role code '${body.code}' is reserved for system roles`,
          "RESERVED_ROLE_CODE",
        );
      }

      const exists = await accessRepo.existsRoleByCode(body.code, targetInstituteId);
      if (exists) {
        throw new ConflictError(
          `Role with code '${body.code}' already exists`,
          "ROLE_CODE_EXISTS",
        );
      }

      const permissions = body.permissions
        ? await resolveAndValidatePermissions(body.permissions, body.scope)
        : [];

      return accessRepo.createRole({
        instituteId: targetInstituteId,
        scope: body.scope,
        code: body.code,
        name: body.name,
        description: body.description ?? null,
        isSystem: false,
        isDefault: body.isDefault,
        isActive: body.isActive,
        updatedBy: actor.userId,
        permissions,
      });
    },

    async updateRole(
      id: string,
      body: UpdateRoleBody,
      actor: ActorScopeContext,
    ): Promise<RoleDetail> {
      if (!actor.isPlatformAdmin && !actor.instituteId) {
        throw new ForbiddenError("Only platform or institute administrators can update roles");
      }

      const existing = await accessRepo.findRoleGuardById(id, actor);
      if (!existing) {
        throw new NotFoundError("Role not found", "ROLE_NOT_FOUND");
      }

      const hasScalarChanges =
        body.name !== undefined ||
        body.description !== undefined ||
        body.isDefault !== undefined ||
        body.isActive !== undefined;

      if (!actor.isPlatformAdmin) {
        if (existing.isSystem && hasScalarChanges) {
          throw new ForbiddenError(
            "System role properties cannot be modified by an institute; customize its permissions instead",
            "SYSTEM_ROLE_LOCKED",
          );
        }
        if (existing.isSystem && existing.code === SYSTEM_ROLE_CODES.INSTITUTE_OWNER) {
          throw new ForbiddenError(
            "Institute owner permissions follow platform entitlements and cannot be overridden",
            "SYSTEM_ROLE_LOCKED",
          );
        }
        if (!existing.isSystem && existing.instituteId !== actor.instituteId) {
          throw new ForbiddenError("Cannot modify roles owned by another institute");
        }
      }

      const replacePermissions =
        body.permissions !== undefined
          ? await resolveAndValidatePermissions(body.permissions, existing.scope)
          : undefined;

      const permissionInstituteId = actor.isPlatformAdmin ? existing.instituteId : actor.instituteId;

      return accessRepo.updateRole(
        id,
        {
          name: body.name,
          description: body.description,
          isDefault: body.isDefault,
          isActive: body.isActive,
          permissionInstituteId,
          updatedBy: actor.userId,
          replacePermissions,
          updateScalars: hasScalarChanges && (!existing.isSystem || actor.isPlatformAdmin),
        },
        actor,
      );
    },

    async deleteRole(id: string, actor: ActorScopeContext): Promise<void> {
      if (!actor.isPlatformAdmin && !actor.instituteId) {
        throw new ForbiddenError("Only platform or institute administrators can delete roles");
      }

      const existing = await accessRepo.findRoleGuardById(id, actor);
      if (!existing) {
        throw new NotFoundError("Role not found", "ROLE_NOT_FOUND");
      }

      if (existing.isSystem) {
        throw new ForbiddenError("System roles cannot be deleted", "SYSTEM_ROLE_LOCKED");
      }

      if (!actor.isPlatformAdmin && existing.instituteId !== actor.instituteId) {
        throw new ForbiddenError("Cannot delete roles owned by another institute");
      }

      const assignedCount = await accessRepo.countRoleAssignments(id);
      if (assignedCount > 0) {
        throw new ConflictError(
          "Cannot delete a role while it is still assigned to users",
          "ROLE_IN_USE",
        );
      }

      await accessRepo.softDeleteRole(id);
    },
  };
}
