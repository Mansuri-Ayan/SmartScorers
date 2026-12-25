import type { PrismaExecutor } from "@smartscorers/db";
import type { AuditRepository } from "../../contracts/audit.repository.js";
import { createAuditCreateRepository } from "./create.js";
import { createAuditReadRepository } from "./read.js";

export function createPrismaAuditRepository(db: PrismaExecutor): AuditRepository {
  const creator = createAuditCreateRepository(db);
  const reader = createAuditReadRepository(db);

  return {
    logEvent: creator.logEvent,
    logEvents: creator.logEvents,
    listAuditLogs: reader.listAuditLogs,
  };
}
