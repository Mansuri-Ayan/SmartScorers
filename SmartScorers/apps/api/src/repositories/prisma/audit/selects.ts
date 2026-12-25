import type { Prisma } from "@smartscorers/db";
import type { AuditLogEntry } from "../../../types/domain/index.js";

export const AUDIT_LOG_SELECT = {
  id: true,
  instituteId: true,
  branchId: true,
  actorUserId: true,
  scope: true,
  action: true,
  targetType: true,
  targetId: true,
  permissionKey: true,
  oldValue: true,
  newValue: true,
  note: true,
  ipAddress: true,
  createdAt: true,
} satisfies Prisma.PermissionAuditLogSelect;

export type SelectedAuditLogRow = Prisma.PermissionAuditLogGetPayload<{
  select: typeof AUDIT_LOG_SELECT;
}>;

export function toAuditLogEntry(row: SelectedAuditLogRow): AuditLogEntry {
  return {
    id: row.id,
    instituteId: row.instituteId,
    branchId: row.branchId,
    actorUserId: row.actorUserId,
    scope: row.scope,
    action: row.action,
    targetType: row.targetType,
    targetId: row.targetId,
    permissionKey: row.permissionKey,
    oldValue: row.oldValue,
    newValue: row.newValue,
    note: row.note,
    ipAddress: row.ipAddress,
    createdAt: row.createdAt.toISOString(),
  };
}
