export type AuditScopeValue =
  | "ENTITLEMENT"
  | "GLOBAL_ROLE"
  | "INSTITUTE_ROLE"
  | "USER_ROLE"
  | "USER_OVERRIDE"
  | "BRANCH_MEMBERSHIP"
  | "AUTH_SECURITY";

export interface CreateAuditLogInput {
  instituteId?: string | null;
  branchId?: string | null;
  actorUserId?: string | null;
  scope: AuditScopeValue;
  action: string;
  targetType: string;
  targetId?: string | null;
  permissionKey?: string | null;
  oldValue?: unknown;
  newValue?: unknown;
  note?: string | null;
  ipAddress?: string | null;
}

export interface AuditLogListFilter {
  page: number;
  limit: number;
  instituteId?: string;
  actorUserId?: string;
  scope?: AuditScopeValue;
}

export interface AuditLogEntry {
  id: string;
  instituteId: string | null;
  branchId: string | null;
  actorUserId: string | null;
  scope: AuditScopeValue;
  action: string;
  targetType: string;
  targetId: string | null;
  permissionKey: string | null;
  oldValue: unknown;
  newValue: unknown;
  note: string | null;
  ipAddress: string | null;
  createdAt: string;
}
