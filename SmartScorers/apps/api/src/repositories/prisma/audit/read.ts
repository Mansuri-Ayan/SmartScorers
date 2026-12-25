import type { Prisma, PrismaExecutor } from "@smartscorers/db";
import type { AuditLogEntry, AuditLogListFilter } from "../../../types/domain/index.js";
import { AUDIT_LOG_SELECT, toAuditLogEntry } from "./selects.js";

export function createAuditReadRepository(db: PrismaExecutor) {
  return {
    async listAuditLogs(
      filter: AuditLogListFilter,
    ): Promise<{ items: AuditLogEntry[]; totalItems: number }> {
      const where: Prisma.PermissionAuditLogWhereInput = {
        ...(filter.instituteId ? { instituteId: filter.instituteId } : {}),
        ...(filter.actorUserId ? { actorUserId: filter.actorUserId } : {}),
        ...(filter.scope ? { scope: filter.scope } : {}),
      };

      const skip = (filter.page - 1) * filter.limit;
      const [rows, totalItems] = await Promise.all([
        db.permissionAuditLog.findMany({
          where,
          skip,
          take: filter.limit,
          orderBy: { createdAt: "desc" },
          select: AUDIT_LOG_SELECT,
        }),
        db.permissionAuditLog.count({ where }),
      ]);

      return {
        items: rows.map(toAuditLogEntry),
        totalItems,
      };
    },
  };
}
