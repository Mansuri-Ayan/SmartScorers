import {
  permissionListQuerySchema,
  roleIdParamSchema,
  roleListQuerySchema,
} from "@smartscorers/shared";
import type { Request, Response } from "express";
import { requireActorContext } from "../../middlewares/isAuthorized.js";
import { accessRepository } from "../../repositories/index.js";
import { createAccessService } from "../../services/access.service.js";
import { sendSuccess } from "../../utils/apiResponse.js";

const accessService = createAccessService({ accessRepo: accessRepository });

export async function listRolesController(req: Request, res: Response): Promise<void> {
  const actor = requireActorContext(req);
  const query = roleListQuerySchema.parse(req.query);
  const result = await accessService.listRoles(query, actor);
  sendSuccess(res, result.items, { meta: { ...result.meta } });
}

export async function getRoleByIdController(req: Request, res: Response): Promise<void> {
  const actor = requireActorContext(req);
  const { id } = roleIdParamSchema.parse(req.params);
  const role = await accessService.getRoleById(id, actor);
  sendSuccess(res, role);
}

export async function listPermissionsController(req: Request, res: Response): Promise<void> {
  requireActorContext(req);
  const query = permissionListQuerySchema.parse(req.query);
  const result = await accessService.listPermissions(query);
  sendSuccess(res, result.items, { meta: { ...result.meta } });
}
