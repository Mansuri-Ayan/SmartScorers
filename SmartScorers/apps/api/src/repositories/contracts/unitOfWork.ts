import type { AccessRepository } from "./access.repository.js";
import type { AuditRepository } from "./audit.repository.js";
import type { RefreshTokenRepository } from "./refreshToken.repository.js";
import type { TenantsRepository } from "./tenants.repository.js";
import type { UsersRepository } from "./users.repository.js";

export interface UnitOfWorkRepositories {
  access: AccessRepository;
  audit: AuditRepository;
  users: UsersRepository;
  refreshTokens: RefreshTokenRepository;
  tenants: TenantsRepository;
}

export interface UnitOfWork {
  run<T>(work: (repos: UnitOfWorkRepositories) => Promise<T>): Promise<T>;
}
