import type { AuthUserProfile } from "@smartscorers/shared";
import type {
  AuthSessionCandidate,
  CreatePublicStudentInput,
  UserLoginRecord,
} from "../../types/domain/index.js";

export interface UsersRepository {
  findLoginCandidateByEmail(email: string): Promise<UserLoginRecord | null>;
  findAuthSessionCandidate(
    userId: string,
    requestedBranchId: string | null,
  ): Promise<AuthSessionCandidate | null>;
  createPublicStudent(input: CreatePublicStudentInput): Promise<AuthUserProfile>;
  updateLastLoginAt(userId: string): Promise<void>;
  softDeleteUser(userId: string): Promise<void>;
}
