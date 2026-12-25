import { mapPrismaError, type PrismaExecutor } from "@smartscorers/db";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { ConflictError } from "../../errors/ConflictError.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/** Convert Prisma database errors into operational AppError subclasses and rethrow. */
export function rethrowMappedDbError(err: unknown): never {
  const mapped = mapPrismaError(err);
  if (!mapped) {
    throw err;
  }

  switch (mapped.kind) {
    case "conflict":
      throw new ConflictError(mapped.message, "DB_UNIQUE_CONFLICT");
    case "not_found":
      throw new NotFoundError(mapped.message, "DB_RECORD_NOT_FOUND");
    case "foreign_key":
      throw new ConflictError(mapped.message, "DB_FOREIGN_KEY_CONFLICT");
    case "bad_request":
      throw new BadRequestError(mapped.message, "DB_VALIDATION_ERROR");
  }
}

/** Execute work inside a transaction when given a root PrismaClient, or reuse an active transaction. */
export async function withTransaction<T>(
  db: PrismaExecutor,
  work: (tx: PrismaExecutor) => Promise<T>,
): Promise<T> {
  if ("$transaction" in db && typeof db.$transaction === "function") {
    return db.$transaction((tx) => work(tx));
  }
  return work(db);
}
