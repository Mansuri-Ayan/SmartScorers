import {
  createRoleSchema,
  permissionListQuerySchema,
  roleIdParamSchema,
  roleListQuerySchema,
  SYSTEM_ROLE_CODES,
  updateRoleSchema,
} from "@smartscorers/shared";
import { Router, type Router as ExpressRouter } from "express";
import { createRoleController } from "../controller/access/create.js";
import { deleteRoleController } from "../controller/access/delete.js";
import {
  getRoleByIdController,
  listPermissionsController,
  listRolesController,
} from "../controller/access/read.js";
import { updateRoleController } from "../controller/access/update.js";
import { isAuthenticated } from "../middlewares/isAuthenticated.js";
import { isAuthorized } from "../middlewares/isAuthorized.js";
import { tenantContext } from "../middlewares/tenantContext.js";
import { validateRequest } from "../middlewares/validateRequest.js";

export const accessRouter: ExpressRouter = Router();

accessRouter.use(
  isAuthenticated,
  tenantContext,
  isAuthorized(SYSTEM_ROLE_CODES.SAAS_ADMIN, SYSTEM_ROLE_CODES.INSTITUTE_OWNER),
);

accessRouter.get(
  "/permissions",
  validateRequest({ query: permissionListQuerySchema }),
  listPermissionsController,
);

accessRouter.get(
  "/roles",
  validateRequest({ query: roleListQuerySchema }),
  listRolesController,
);

accessRouter.get(
  "/roles/:id",
  validateRequest({ params: roleIdParamSchema }),
  getRoleByIdController,
);

accessRouter.post(
  "/roles",
  validateRequest({ body: createRoleSchema }),
  createRoleController,
);

accessRouter.patch(
  "/roles/:id",
  validateRequest({ params: roleIdParamSchema, body: updateRoleSchema }),
  updateRoleController,
);

accessRouter.delete(
  "/roles/:id",
  validateRequest({ params: roleIdParamSchema }),
  deleteRoleController,
);
