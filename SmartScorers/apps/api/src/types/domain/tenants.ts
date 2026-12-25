import type {
  AccountStatusValue,
  InstituteTypeValue,
  RoleScope,
} from "@smartscorers/shared";

export interface InstituteListItem {
  id: string;
  code: string;
  name: string;
  type: InstituteTypeValue;
  ownerName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  status: AccountStatusValue;
  maxBranches: number;
  branchCount: number;
  userCount: number;
  createdAt: string;
}

export interface InstituteDetail extends InstituteListItem {
  address: string | null;
  country: string;
  pincode: string;
  gstNumber: string | null;
  updatedAt: string;
  deniedEntitlementKeys: string[];
}

export interface InstituteGuardRecord {
  id: string;
  status: AccountStatusValue;
  maxBranches: number;
}

export interface BranchListItem {
  id: string;
  instituteId: string;
  code: string;
  name: string;
  city: string;
  state: string;
  pincode: string;
  isMainBranch: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface BranchDetail extends BranchListItem {
  email: string | null;
  phone: string | null;
  address: string | null;
  updatedAt: string;
}

export interface BranchGuardRecord {
  id: string;
  instituteId: string;
  isMainBranch: boolean;
  isActive: boolean;
}

export interface InstituteEntitlementEntry {
  permissionId: string;
  key: string;
  module: string;
  action: string;
  displayName: string;
  description: string | null;
  minScope: RoleScope;
  isDangerous: boolean;
  isAllowed: boolean;
}

export interface InstituteListFilter {
  page: number;
  limit: number;
  search?: string;
  type?: InstituteTypeValue;
  status?: AccountStatusValue;
}

export interface BranchListFilter {
  page: number;
  limit: number;
  search?: string;
  isActive?: boolean;
}

export interface EntitlementListFilter {
  page: number;
  limit: number;
  search?: string;
  module?: string;
  allowedOnly?: boolean;
}

export interface OnboardInstituteRepoInput {
  code: string;
  name: string;
  type: InstituteTypeValue;
  ownerName: string;
  email: string;
  phone: string;
  address: string | null;
  city: string;
  state: string;
  country: string;
  pincode: string;
  gstNumber: string | null;
  maxBranches: number;
  owner: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
    passwordHash: string;
  };
  mainBranch: {
    code: string;
    name: string;
    email: string | null;
    phone: string | null;
    address: string | null;
    city: string;
    state: string;
    pincode: string;
  };
  entitlements: Array<{ permissionId: string; isAllowed: boolean }>;
  assignedBy: string;
}

export interface OnboardedInstituteResult {
  institute: InstituteDetail;
  mainBranch: BranchDetail;
  ownerUser: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
}

export interface UpdateInstituteRepoInput {
  name?: string;
  type?: InstituteTypeValue;
  ownerName?: string;
  email?: string;
  phone?: string;
  address?: string | null;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  gstNumber?: string | null;
  status?: AccountStatusValue;
  maxBranches?: number;
}

export interface CreateBranchRepoInput {
  code: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string;
  state: string;
  pincode: string;
  isMainBranch: boolean;
  isActive: boolean;
}

export interface UpdateBranchRepoInput {
  name?: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string;
  state?: string;
  pincode?: string;
  isActive?: boolean;
}
