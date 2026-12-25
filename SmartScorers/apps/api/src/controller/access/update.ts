import { roleIdParamSchema, updateRoleSchema } from "@smartscorers/shared";
import type { Request, Response } from "express";
import { requireActorContext } from "../../middlewares/isAuthorized.js";
import { accessRepository } from "../../repositories/index.js";
import { createAccessService } from "../../services/access.service.js";
import { sendSuccess } from "../../utils/apiResponse.js";

const accessService = createAccessService({ accessRepo: accessRepository });

export async function updateRoleController(req: Request, res: Response): Promise<void> {
  const actor = requireActorContext(req);
  const { id } = roleIdParamSchema.parse(req.params);
  const body = updateRoleSchema.parse(req.body);
  const role = await accessService.updateRole(id, body, actor);
  sendSuccess(res, role, { message: "Role updated" });
}
