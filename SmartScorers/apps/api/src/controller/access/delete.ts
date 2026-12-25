import { roleIdParamSchema } from "@smartscorers/shared";
import type { Request, Response } from "express";
import { requireActorContext } from "../../middlewares/isAuthorized.js";
import { accessRepository } from "../../repositories/index.js";
import { createAccessService } from "../../services/access.service.js";
import { sendSuccess } from "../../utils/apiResponse.js";

const accessService = createAccessService({ accessRepo: accessRepository });

export async function deleteRoleController(req: Request, res: Response): Promise<void> {
  const actor = requireActorContext(req);
  const { id } = roleIdParamSchema.parse(req.params);
  await accessService.deleteRole(id, actor);
  sendSuccess(res, { id }, { message: "Role deleted" });
}
