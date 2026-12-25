import type {
  BranchDetail,
  BranchGuardRecord,
  BranchListFilter,
  BranchListItem,
  CreateBranchRepoInput,
  EntitlementListFilter,
  InstituteDetail,
  InstituteEntitlementEntry,
  InstituteGuardRecord,
  InstituteListFilter,
  InstituteListItem,
  OnboardInstituteRepoInput,
  OnboardedInstituteResult,
  UpdateBranchRepoInput,
  UpdateInstituteRepoInput,
} from "../../types/domain/index.js";

export interface TenantsRepository {
  listInstitutes(
    filter: InstituteListFilter,
  ): Promise<{ items: InstituteListItem[]; totalItems: number }>;
  findInstituteById(id: string): Promise<InstituteDetail | null>;
  findInstituteGuardById(id: string): Promise<InstituteGuardRecord | null>;
  onboardInstitute(input: OnboardInstituteRepoInput): Promise<OnboardedInstituteResult>;
  updateInstitute(id: string, input: UpdateInstituteRepoInput): Promise<InstituteDetail>;
  softDeleteInstitute(id: string): Promise<void>;
  listBranches(
    instituteId: string,
    filter: BranchListFilter,
  ): Promise<{ items: BranchListItem[]; totalItems: number }>;
  findBranchById(instituteId: string, branchId: string): Promise<BranchDetail | null>;
  findBranchGuardById(instituteId: string, branchId: string): Promise<BranchGuardRecord | null>;
  countActiveBranches(instituteId: string): Promise<number>;
  createBranch(instituteId: string, input: CreateBranchRepoInput): Promise<BranchDetail>;
  updateBranch(
    instituteId: string,
    branchId: string,
    input: UpdateBranchRepoInput,
  ): Promise<BranchDetail>;
  softDeleteBranch(instituteId: string, branchId: string): Promise<void>;
  listInstituteEntitlements(
    instituteId: string,
    filter: EntitlementListFilter,
  ): Promise<{ items: InstituteEntitlementEntry[]; totalItems: number }>;
  upsertInstituteEntitlements(
    instituteId: string,
    updatedBy: string,
    items: ReadonlyArray<{ permissionId: string; isAllowed: boolean }>,
  ): Promise<number>;
}
