import type { Prisma } from "@smartscorers/db";
import type { RefreshTokenRecord } from "../../../types/domain/index.js";

/** Minimal projection for newly inserted refresh tokens. */
export const REFRESH_TOKEN_CREATED_SELECT = {
  id: true,
} satisfies Prisma.RefreshTokenSelect;

/** Minimal projection for token verification, rotation, and reuse detection. */
export const REFRESH_TOKEN_RECORD_SELECT = {
  id: true,
  instituteId: true,
  userId: true,
  activeBranchId: true,
  familyId: true,
  expiresAt: true,
  revokedAt: true,
  revokedReason: true,
} satisfies Prisma.RefreshTokenSelect;

export type SelectedRefreshTokenRow = Prisma.RefreshTokenGetPayload<{
  select: typeof REFRESH_TOKEN_RECORD_SELECT;
}>;

export function toRefreshTokenRecord(row: SelectedRefreshTokenRow): RefreshTokenRecord {
  return {
    id: row.id,
    instituteId: row.instituteId,
    userId: row.userId,
    activeBranchId: row.activeBranchId,
    familyId: row.familyId,
    expiresAt: row.expiresAt,
    revokedAt: row.revokedAt,
    revokedReason: row.revokedReason,
  };
}
