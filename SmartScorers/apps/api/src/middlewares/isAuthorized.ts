import type { PermissionKey } from "@smartscorers/shared";
import type { NextFunction, Request, Response } from "express";
import { ForbiddenError } from "../errors/ForbiddenError.js";
import { UnauthorizedError } from "../errors/UnauthorizedError.js";
import type { ActorScopeContext } from "../types/domain/index.js";

/** Extract authenticated tenant/actor context or fail with 401. */
export function requireActorContext(req: Request): ActorScopeContext {
  if (!req.user) {
    throw new UnauthorizedError("Authentication required", "UNAUTHORIZED");
  }
  return {
    userId: req.user.userId,
    instituteId: req.user.instituteId,
    isPlatformAdmin: req.user.isPlatformAdmin,
  };
}

/** Restrict access to callers matching at least one allowed role code. */
export function isAuthorized(...allowedRoleCodes: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const user = req.user;
    if (!user) {
      throw new UnauthorizedError("Authentication required", "UNAUTHORIZED");
    }

    if (user.isPlatformAdmin) {
      next();
      return;
    }

    const hasRole = allowedRoleCodes.some((code) => user.roleCodes.includes(code));
    if (!hasRole) {
      throw new ForbiddenError("Insufficient role permissions", "FORBIDDEN");
    }

    next();
  };
}

/** Restrict access to callers holding all required canonical permission keys. */
export function requirePermissions(...requiredKeys: PermissionKey[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const user = req.user;
    if (!user) {
      throw new UnauthorizedError("Authentication required", "UNAUTHORIZED");
    }

    if (user.isPlatformAdmin) {
      next();
      return;
    }

    const granted = new Set(user.permissions);
    const hasAll = requiredKeys.every((key) => granted.has(key));
    if (!hasAll) {
      throw new ForbiddenError("Missing required permission", "FORBIDDEN");
    }

    next();
  };
}

/** Restrict access to callers holding at least one listed canonical permission key. */
export function requireAnyPermission(...allowedKeys: PermissionKey[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const user = req.user;
    if (!user) {
      throw new UnauthorizedError("Authentication required", "UNAUTHORIZED");
    }

    if (user.isPlatformAdmin) {
      next();
      return;
    }

    const granted = new Set(user.permissions);
    const hasOne = allowedKeys.some((key) => granted.has(key));
    if (!hasOne) {
      throw new ForbiddenError("Missing required permission", "FORBIDDEN");
    }

    next();
  };
}
