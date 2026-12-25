import { runWithDbScope } from "@smartscorers/db";
import { uuidSchema } from "@smartscorers/shared";
import type { NextFunction, Request, Response } from "express";
import { BadRequestError } from "../errors/BadRequestError.js";
import { ForbiddenError } from "../errors/ForbiddenError.js";
import { UnauthorizedError } from "../errors/UnauthorizedError.js";

/** Ensure caller is authenticated, validate branch header, and bind PostgreSQL RLS scope. */
export function tenantContext(req: Request, _res: Response, next: NextFunction): void {
  const user = req.user;
  if (!user) {
    throw new UnauthorizedError("Authentication required", "UNAUTHORIZED");
  }

  const headerBranch = req.header("x-branch-id");
  if (headerBranch !== undefined) {
    const parsed = uuidSchema.safeParse(headerBranch.trim());
    if (!parsed.success) {
      throw new BadRequestError("Invalid x-branch-id header", "INVALID_BRANCH_HEADER");
    }

    if (!user.isPlatformAdmin && parsed.data !== user.branchId) {
      throw new ForbiddenError(
        "Branch header does not match active session branch",
        "BRANCH_SCOPE_MISMATCH",
      );
    }
  }

  runWithDbScope(
    {
      instituteId: user.instituteId,
      bypassRls: user.isPlatformAdmin || user.instituteId === null,
    },
    () => next(),
  );
}

/** Reject callers that do not belong to an institute unless operating as platform admin. */
export function requireInstituteScope(req: Request, _res: Response, next: NextFunction): void {
  const user = req.user;
  if (!user) {
    throw new UnauthorizedError("Authentication required", "UNAUTHORIZED");
  }

  if (!user.isPlatformAdmin && user.instituteId === null) {
    throw new ForbiddenError("Institute membership is required", "INSTITUTE_SCOPE_REQUIRED");
  }

  next();
}
