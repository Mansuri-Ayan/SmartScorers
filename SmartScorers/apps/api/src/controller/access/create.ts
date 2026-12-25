import { createRoleSchema } from "@smartscorers/shared";
import type { Request, Response } from "express";
import { requireActorContext } from "../../middlewares/isAuthorized.js";
import { accessRepository } from "../../repositories/index.js";
import { createAccessService } from "../../services/access.service.js";
import { sendSuccess } from "../../utils/apiResponse.js";

const accessService = createAccessService({ accessRepo: accessRepository });

export async function createRoleController(req: Request, res: Response): Promise<void> {
  const actor = requireActorContext(req);
  const body = createRoleSchema.parse(req.body);
  const role = await accessService.createRole(body, actor);
  sendSuccess(res, role, { statusCode: 201, message: "Role created" });
}
