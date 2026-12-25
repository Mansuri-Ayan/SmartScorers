import "express";
import type { UserTypeValue } from "@smartscorers/shared";
import type { ActorScopeContext } from "../../types/domain/index.js";

export interface AuthenticatedUser extends ActorScopeContext {
  branchId: string | null;
  userType: UserTypeValue;
  roleCodes: string[];
  permissions: string[];
}

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      user?: AuthenticatedUser;
    }
  }
}

export {};
