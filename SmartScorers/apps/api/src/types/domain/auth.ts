import type { AuthUserProfile, UserStatusValue, UserTypeValue } from "@smartscorers/shared";

export interface UserLoginRecord {
  id: string;
  instituteId: string | null;
  branchId: string | null;
  userType: UserTypeValue;
  email: string;
  passwordHash: string | null;
  status: UserStatusValue;
  tokenVersion: number;
  instituteStatus: "ACTIVE" | "INACTIVE" | "SUSPENDED" | null;
  instituteDeletedAt: Date | null;
}

export interface AuthSessionCandidate {
  profile: AuthUserProfile;
  status: UserStatusValue;
  tokenVersion: number;
  instituteActive: boolean;
  requestedBranchAllowed: boolean;
}

export interface CreatePublicStudentInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  passwordHash: string;
}

export interface RefreshTokenRecord {
  id: string;
  instituteId: string | null;
  userId: string;
  activeBranchId: string | null;
  familyId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  revokedReason: string | null;
}

export interface CreateRefreshTokenInput {
  id?: string;
  instituteId: string | null;
  userId: string;
  activeBranchId: string | null;
  familyId: string;
  tokenHash: string;
  deviceName: string | null;
  userAgent: string | null;
  ipAddress: string | null;
  expiresAt: Date;
}
