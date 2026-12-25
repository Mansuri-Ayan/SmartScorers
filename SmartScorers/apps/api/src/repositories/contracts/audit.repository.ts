import type {
  AuditLogEntry,
  AuditLogListFilter,
  CreateAuditLogInput,
} from "../../types/domain/index.js";

export interface AuditRepository {
  logEvent(input: CreateAuditLogInput): Promise<{ id: string }>;
  logEvents(inputs: readonly CreateAuditLogInput[]): Promise<number>;
  listAuditLogs(
    filter: AuditLogListFilter,
  ): Promise<{ items: AuditLogEntry[]; totalItems: number }>;
}
