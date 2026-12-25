import { Prisma, type PrismaExecutor } from "@smartscorers/db";
import type { CreateAuditLogInput } from "../../../types/domain/index.js";
import { rethrowMappedDbError } from "../errorHelper.js";

function toJsonInput(
  value: unknown,
): Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === null) {
    return Prisma.JsonNull;
  }
  return value as Prisma.InputJsonValue;
}

function mapAuditRow(input: CreateAuditLogInput): Prisma.PermissionAuditLogCreateManyInput {
  return {
    instituteId: input.instituteId ?? null,
    branchId: input.branchId ?? null,
    actorUserId: input.actorUserId ?? null,
    scope: input.scope,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId ?? null,
    permissionKey: input.permissionKey ?? null,
    oldValue: toJsonInput(input.oldValue),
    newValue: toJsonInput(input.newValue),
    note: input.note ?? null,
    ipAddress: input.ipAddress ?? null,
  };
}

export function createAuditCreateRepository(db: PrismaExecutor) {
  return {
    async logEvent(input: CreateAuditLogInput): Promise<{ id: string }> {
      try {
        return await db.permissionAuditLog.create({
          data: mapAuditRow(input),
          select: { id: true },
        });
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },

    async logEvents(inputs: readonly CreateAuditLogInput[]): Promise<number> {
      if (inputs.length === 0) {
        return 0;
      }
      try {
        const result = await db.permissionAuditLog.createMany({
          data: inputs.map(mapAuditRow),
        });
        return result.count;
      } catch (err) {
        rethrowMappedDbError(err);
      }
    },
  };
}
