import {
  branchListQuerySchema,
  branchParamsSchema,
  createBranchSchema,
  createInstituteSchema,
  entitlementListQuerySchema,
  instituteIdParamSchema,
  instituteListQuerySchema,
  PERMISSIONS,
  updateBranchSchema,
  updateInstituteEntitlementsSchema,
  updateInstituteSchema,
} from "@smartscorers/shared";
import { Router, type Router as ExpressRouter } from "express";
import {
  createBranchController,
  createInstituteController,
} from "../controller/tenants/create.js";
import {
  deleteBranchController,
  deleteInstituteController,
} from "../controller/tenants/delete.js";
import {
  getInstituteByIdController,
  listBranchesController,
  listInstituteEntitlementsController,
  listInstitutesController,
} from "../controller/tenants/read.js";
import {
  updateBranchController,
  updateInstituteController,
  updateInstituteEntitlementsController,
} from "../controller/tenants/update.js";
import { isAuthenticated } from "../middlewares/isAuthenticated.js";
import { requireAnyPermission, requirePermissions } from "../middlewares/isAuthorized.js";
import { tenantContext } from "../middlewares/tenantContext.js";
import { validateRequest } from "../middlewares/validateRequest.js";

export const tenantsRouter: ExpressRouter = Router();

tenantsRouter.use(isAuthenticated, tenantContext);

tenantsRouter.get(
  "/institutes",
  requirePermissions(PERMISSIONS.INSTITUTES_VIEW),
  validateRequest({ query: instituteListQuerySchema }),
  listInstitutesController,
);

tenantsRouter.post(
  "/institutes",
  requirePermissions(PERMISSIONS.INSTITUTES_CREATE),
  validateRequest({ body: createInstituteSchema }),
  createInstituteController,
);

tenantsRouter.get(
  "/institutes/:id",
  requireAnyPermission(PERMISSIONS.INSTITUTES_VIEW, PERMISSIONS.BRANCHES_VIEW),
  validateRequest({ params: instituteIdParamSchema }),
  getInstituteByIdController,
);

tenantsRouter.patch(
  "/institutes/:id",
  requirePermissions(PERMISSIONS.INSTITUTES_UPDATE),
  validateRequest({ params: instituteIdParamSchema, body: updateInstituteSchema }),
  updateInstituteController,
);

tenantsRouter.delete(
  "/institutes/:id",
  requirePermissions(PERMISSIONS.INSTITUTES_SUSPEND),
  validateRequest({ params: instituteIdParamSchema }),
  deleteInstituteController,
);

tenantsRouter.get(
  "/institutes/:id/branches",
  requirePermissions(PERMISSIONS.BRANCHES_VIEW),
  validateRequest({ params: instituteIdParamSchema, query: branchListQuerySchema }),
  listBranchesController,
);

tenantsRouter.post(
  "/institutes/:id/branches",
  requirePermissions(PERMISSIONS.BRANCHES_CREATE),
  validateRequest({ params: instituteIdParamSchema, body: createBranchSchema }),
  createBranchController,
);

tenantsRouter.patch(
  "/institutes/:id/branches/:branchId",
  requirePermissions(PERMISSIONS.BRANCHES_UPDATE),
  validateRequest({ params: branchParamsSchema, body: updateBranchSchema }),
  updateBranchController,
);

tenantsRouter.delete(
  "/institutes/:id/branches/:branchId",
  requirePermissions(PERMISSIONS.BRANCHES_DELETE),
  validateRequest({ params: branchParamsSchema }),
  deleteBranchController,
);

tenantsRouter.get(
  "/institutes/:id/entitlements",
  requireAnyPermission(PERMISSIONS.ENTITLEMENTS_VIEW, PERMISSIONS.ROLES_VIEW),
  validateRequest({ params: instituteIdParamSchema, query: entitlementListQuerySchema }),
  listInstituteEntitlementsController,
);

tenantsRouter.put(
  "/institutes/:id/entitlements",
  requirePermissions(PERMISSIONS.ENTITLEMENTS_UPDATE),
  validateRequest({
    params: instituteIdParamSchema,
    body: updateInstituteEntitlementsSchema,
  }),
  updateInstituteEntitlementsController,
);
