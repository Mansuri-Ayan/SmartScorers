import type { Prisma, PrismaExecutor } from "@smartscorers/db";
import type {
  ActorScopeContext,
  PermissionCatalogEntry,
  PermissionKeyLookup,
  PermissionListFilter,
  RoleDetail,
  RoleGuardRecord,
  RoleListFilter,
  RoleListItem,
} from "../../../types/domain/index.js";
import {
  buildVisibleRoleWhere,
  PERMISSION_KEY_ID_SELECT,
  PERMISSION_LIST_SELECT,
  ROLE_DETAIL_SCALAR_SELECT,
  ROLE_GUARD_SELECT,
  ROLE_LIST_SELECT,
  ROLE_PERMISSION_ROW_SELECT,
  toPermissionCatalogEntry,
  toPermissionKeyLookup,
  toRoleDetail,
  toRoleGuardRecord,
  toRoleListItem,
} from "./selects.js";

export function createAccessReadRepository(db: PrismaExecutor) {
  return {
    async listRoles(filter: RoleListFilter): Promise<{ items: RoleListItem[]; totalItems: number }> {
      const scopeWhere = buildVisibleRoleWhere(filter.actor, filter.includeSystem);
      const conditions: Prisma.RoleWhereInput[] = [scopeWhere];

      if (filter.scope) {
        conditions.push({ scope: filter.scope });
      }
      if (filter.isActive !== undefined) {
        conditions.push({ isActive: filter.isActive });
      }
      if (filter.search) {
        conditions.push({
          OR: [
            { name: { contains: filter.search, mode: "insensitive" } },
            { code: { contains: filter.search, mode: "insensitive" } },
            { description: { contains: filter.search, mode: "insensitive" } },
          ],
        });
      }

      const where: Prisma.RoleWhereInput = conditions.length === 1 ? scopeWhere : { AND: conditions };
      const skip = (filter.page - 1) * filter.limit;

      const [rows, totalItems] = await Promise.all([
        db.role.findMany({
          where,
          skip,
          take: filter.limit,
          orderBy: [{ isSystem: "desc" }, { createdAt: "asc" }],
          select: ROLE_LIST_SELECT,
        }),
        db.role.count({ where }),
      ]);

      return {
        items: rows.map(toRoleListItem),
        totalItems,
      };
    },

    /** Eager-load role and its effective permissions in a single Prisma query. */
    async findRoleById(id: string, actor: ActorScopeContext): Promise<RoleDetail | null> {
      const scopeWhere = buildVisibleRoleWhere(actor, true);
      const permissionFilter: Prisma.RolePermissionWhereInput =
        actor.instituteId !== null
          ? { OR: [{ instituteId: actor.instituteId }, { instituteId: null }] }
          : actor.isPlatformAdmin
            ? {}
            : { instituteId: null };

      const role = await db.role.findFirst({
        where: {
          AND: [{ id }, scopeWhere],
        },
        select: {
          ...ROLE_DETAIL_SCALAR_SELECT,
          rolePermissions: {
            where: permissionFilter,
            select: ROLE_PERMISSION_ROW_SELECT,
          },
        },
      });

      if (!role) {
        return null;
      }

      return toRoleDetail(role, actor.instituteId);
    },

    async findRoleGuardById(id: string, actor: ActorScopeContext): Promise<RoleGuardRecord | null> {
      const scopeWhere = buildVisibleRoleWhere(actor, true);
      const row = await db.role.findFirst({
        where: {
          AND: [{ id }, scopeWhere],
        },
        select: ROLE_GUARD_SELECT,
      });
      return row ? toRoleGuardRecord(row) : null;
    },

    async existsRoleByCode(code: string, instituteId: string | null): Promise<boolean> {
      const row = await db.role.findFirst({
        where: {
          code,
          instituteId,
          deletedAt: null,
        },
        select: { id: true },
      });
      return row !== null;
    },

    async countRoleAssignments(roleId: string): Promise<number> {
      return db.userRole.count({ where: { roleId } });
    },

    async listPermissions(
      filter: PermissionListFilter,
    ): Promise<{ items: PermissionCatalogEntry[]; totalItems: number }> {
      const conditions: Prisma.PermissionWhereInput[] = [];
      if (filter.scope) {
        conditions.push({ minScope: filter.scope });
      }
      if (filter.module) {
        conditions.push({ module: filter.module });
      }
      if (filter.activeOnly) {
        conditions.push({ isActive: true });
      }
      if (filter.search) {
        conditions.push({
          OR: [
            { key: { contains: filter.search, mode: "insensitive" } },
            { displayName: { contains: filter.search, mode: "insensitive" } },
            { module: { contains: filter.search, mode: "insensitive" } },
          ],
        });
      }

      const where: Prisma.PermissionWhereInput =
        conditions.length === 0 ? {} : conditions.length === 1 ? conditions[0]! : { AND: conditions };
      const skip = (filter.page - 1) * filter.limit;

      const [rows, totalItems] = await Promise.all([
        db.permission.findMany({
          where,
          skip,
          take: filter.limit,
          orderBy: [{ module: "asc" }, { action: "asc" }],
          select: PERMISSION_LIST_SELECT,
        }),
        db.permission.count({ where }),
      ]);

      return {
        items: rows.map(toPermissionCatalogEntry),
        totalItems,
      };
    },

    async findPermissionsByKeys(keys: readonly string[]): Promise<PermissionKeyLookup[]> {
      if (keys.length === 0) {
        return [];
      }
      const rows = await db.permission.findMany({
        where: {
          key: { in: [...keys] },
          isActive: true,
        },
        select: PERMISSION_KEY_ID_SELECT,
      });
      return rows.map(toPermissionKeyLookup);
    },
  };
}
