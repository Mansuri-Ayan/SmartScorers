import type { Prisma, PrismaClient } from "./generated/prisma/client.js";

/** Executor accepted by Prisma repositories to run inside or outside transactions. */
export type PrismaExecutor = PrismaClient | Prisma.TransactionClient;
