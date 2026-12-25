import { z } from "zod";
import { PERMISSION_EFFECTS, ROLE_SCOPES } from "../permissions.js";

export const uuidSchema = z.string().uuid("Invalid UUID");

export const roleScopeSchema = z.enum(ROLE_SCOPES);
export const permissionEffectSchema = z.enum(PERMISSION_EFFECTS);

export const roleCodeSchema = z
  .string()
  .trim()
  .min(2, "Role code must be at least 2 characters")
  .max(64, "Role code must be at most 64 characters")
  .regex(
    /^[a-z][a-z0-9_]*$/,
    "Role code must start with a lowercase letter and use only lowercase letters, numbers, or underscores",
  );

export const rolePermissionGrantSchema = z.object({
  permissionKey: z.string().trim().min(1).max(150),
  effect: permissionEffectSchema.default("ALLOW"),
});

export const createRoleSchema = z.object({
  code: roleCodeSchema,
  name: z.string().trim().min(2, "Role name must be at least 2 characters").max(100),
  description: z.string().trim().max(255).optional().nullable(),
  scope: roleScopeSchema.default("BRANCH"),
  isDefault: z.boolean().default(false),
  isActive: z.boolean().default(true),
  permissions: z.array(rolePermissionGrantSchema).max(200).optional(),
});

export const updateRoleSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(255).nullable().optional(),
    isDefault: z.boolean().optional(),
    isActive: z.boolean().optional(),
    permissions: z.array(rolePermissionGrantSchema).max(200).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export const roleListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  scope: roleScopeSchema.optional(),
  isActive: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  includeSystem: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

export const roleIdParamSchema = z.object({
  id: uuidSchema,
});

export const permissionListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  scope: roleScopeSchema.optional(),
  module: z.string().trim().max(80).optional(),
  activeOnly: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

export type CreateRoleBody = z.infer<typeof createRoleSchema>;
export type UpdateRoleBody = z.infer<typeof updateRoleSchema>;
export type RoleListQueryParams = z.infer<typeof roleListQuerySchema>;
export type PermissionListQueryParams = z.infer<typeof permissionListQuerySchema>;

export const USER_TYPES = ["SAAS_ADMIN", "INSTITUTE", "FACULTY", "STUDENT"] as const;
export type UserTypeValue = (typeof USER_TYPES)[number];

export const USER_STATUSES = ["ACTIVE", "INACTIVE", "SUSPENDED", "LOCKED"] as const;
export type UserStatusValue = (typeof USER_STATUSES)[number];

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Valid email address is required")
  .max(255, "Email must be at most 255 characters");

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(100),
  lastName: z.string().trim().min(1, "Last name is required").max(100),
  email: emailSchema,
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s()]{7,20}$/, "Phone number must be 7-20 valid characters")
    .optional()
    .nullable(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be at most 128 characters")
    .regex(/[A-Za-z]/, "Password must contain at least one letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required").max(128),
  branchId: uuidSchema.optional(),
});

export type RegisterBody = z.infer<typeof registerSchema>;
export type LoginBody = z.infer<typeof loginSchema>;

export interface AuthUserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  userType: UserTypeValue;
  status: UserStatusValue;
  instituteId: string | null;
  branchId: string | null;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  isPlatformAdmin: boolean;
  roleCodes: string[];
  permissions: string[];
}

export interface AuthSessionPayload {
  accessToken: string;
  expiresInSec: number;
  user: AuthUserProfile;
}

export const INSTITUTE_TYPES = ["SCHOOL", "COACHING"] as const;
export type InstituteTypeValue = (typeof INSTITUTE_TYPES)[number];

export const ACCOUNT_STATUSES = ["ACTIVE", "INACTIVE", "SUSPENDED"] as const;
export type AccountStatusValue = (typeof ACCOUNT_STATUSES)[number];

export const slugCodeSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Code must be at least 2 characters")
  .max(64, "Code must be at most 64 characters")
  .regex(
    /^[a-z0-9][a-z0-9_-]*$/,
    "Code must start with a lowercase letter or digit and use only lowercase letters, digits, hyphens, or underscores",
  );

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^[0-9+\-\s()]{7,20}$/, "Phone number must be 7-20 valid characters");

export const pincodeSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9\-\s]{4,12}$/, "Pincode must be 4-12 valid characters");

export const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters")
  .regex(/[A-Za-z]/, "Password must contain at least one letter")
  .regex(/[0-9]/, "Password must contain at least one number");

export const instituteEntitlementItemSchema = z.object({
  permissionKey: z.string().trim().min(1).max(150),
  isAllowed: z.boolean(),
});

export const createInstituteSchema = z.object({
  code: slugCodeSchema,
  name: z.string().trim().min(2, "Institute name must be at least 2 characters").max(200),
  type: z.enum(INSTITUTE_TYPES).default("COACHING"),
  ownerName: z.string().trim().min(2, "Owner name must be at least 2 characters").max(150),
  email: emailSchema,
  phone: phoneSchema,
  address: z.string().trim().max(500).optional().nullable(),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  country: z.string().trim().min(2).max(80).default("India"),
  pincode: pincodeSchema,
  gstNumber: z.string().trim().max(15).optional().nullable(),
  maxBranches: z.coerce.number().int().min(1).max(500).default(1),
  owner: z.object({
    firstName: z.string().trim().min(1).max(100),
    lastName: z.string().trim().min(1).max(100),
    email: emailSchema,
    phone: phoneSchema.optional().nullable(),
    password: strongPasswordSchema,
  }),
  mainBranch: z
    .object({
      code: slugCodeSchema.max(50).optional(),
      name: z.string().trim().min(2).max(200).optional(),
      email: emailSchema.optional().nullable(),
      phone: phoneSchema.optional().nullable(),
      address: z.string().trim().max(500).optional().nullable(),
      city: z.string().trim().min(2).max(100).optional(),
      state: z.string().trim().min(2).max(100).optional(),
      pincode: pincodeSchema.optional(),
    })
    .optional(),
  entitlements: z.array(instituteEntitlementItemSchema).max(100).optional(),
});

export const updateInstituteSchema = z
  .object({
    name: z.string().trim().min(2).max(200).optional(),
    type: z.enum(INSTITUTE_TYPES).optional(),
    ownerName: z.string().trim().min(2).max(150).optional(),
    email: emailSchema.optional(),
    phone: phoneSchema.optional(),
    address: z.string().trim().max(500).nullable().optional(),
    city: z.string().trim().min(2).max(100).optional(),
    state: z.string().trim().min(2).max(100).optional(),
    country: z.string().trim().min(2).max(80).optional(),
    pincode: pincodeSchema.optional(),
    gstNumber: z.string().trim().max(15).nullable().optional(),
    status: z.enum(ACCOUNT_STATUSES).optional(),
    maxBranches: z.coerce.number().int().min(1).max(500).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export const instituteListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  type: z.enum(INSTITUTE_TYPES).optional(),
  status: z.enum(ACCOUNT_STATUSES).optional(),
});

export const instituteIdParamSchema = z.object({
  id: uuidSchema,
});

export const createBranchSchema = z.object({
  code: slugCodeSchema.max(50),
  name: z.string().trim().min(2).max(200),
  email: emailSchema.optional().nullable(),
  phone: phoneSchema.optional().nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  pincode: pincodeSchema,
  isMainBranch: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const updateBranchSchema = z
  .object({
    name: z.string().trim().min(2).max(200).optional(),
    email: emailSchema.nullable().optional(),
    phone: phoneSchema.nullable().optional(),
    address: z.string().trim().max(500).nullable().optional(),
    city: z.string().trim().min(2).max(100).optional(),
    state: z.string().trim().min(2).max(100).optional(),
    pincode: pincodeSchema.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export const branchListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  isActive: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

export const branchParamsSchema = z.object({
  id: uuidSchema,
  branchId: uuidSchema,
});

export const entitlementListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  module: z.string().trim().max(80).optional(),
  allowedOnly: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

export const updateInstituteEntitlementsSchema = z.object({
  entitlements: z.array(instituteEntitlementItemSchema).min(1).max(100),
});

export type CreateInstituteBody = z.infer<typeof createInstituteSchema>;
export type UpdateInstituteBody = z.infer<typeof updateInstituteSchema>;
export type InstituteListQueryParams = z.infer<typeof instituteListQuerySchema>;
export type CreateBranchBody = z.infer<typeof createBranchSchema>;
export type UpdateBranchBody = z.infer<typeof updateBranchSchema>;
export type BranchListQueryParams = z.infer<typeof branchListQuerySchema>;
export type EntitlementListQueryParams = z.infer<typeof entitlementListQuerySchema>;
export type UpdateInstituteEntitlementsBody = z.infer<typeof updateInstituteEntitlementsSchema>;
