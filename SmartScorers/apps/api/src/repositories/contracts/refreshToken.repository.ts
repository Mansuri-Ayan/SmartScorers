import type { CreateRefreshTokenInput, RefreshTokenRecord } from "../../types/domain/index.js";

export interface RefreshTokenRepository {
  create(input: CreateRefreshTokenInput): Promise<{ id: string }>;
  findByTokenHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
  revokeIfActive(id: string, reason: string): Promise<boolean>;
  linkReplacedBy(id: string, replacedById: string): Promise<void>;
  revokeFamily(familyId: string, reason: string): Promise<number>;
  revokeAllForUser(userId: string, reason: string): Promise<number>;
  deleteExpiredBefore(cutoff: Date): Promise<number>;
}
