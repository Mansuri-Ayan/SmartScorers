import { AsyncLocalStorage } from "node:async_hooks";

export interface DbScopeContext {
  instituteId: string | null;
  bypassRls: boolean;
  inTransaction?: boolean;
}

export interface RawSqlExecutor {
  $executeRaw(query: TemplateStringsArray, ...values: unknown[]): Promise<number>;
}

const dbScopeStorage = new AsyncLocalStorage<DbScopeContext>();

/** Run work with an explicit PostgreSQL RLS tenant/bypass scope bound to async context. */
export function runWithDbScope<T>(scope: DbScopeContext, work: () => T): T {
  return dbScopeStorage.run(scope, work);
}

/** Read the active PostgreSQL RLS scope from async context, if any. */
export function getDbScope(): DbScopeContext | undefined {
  return dbScopeStorage.getStore();
}

/** Apply transaction-local PostgreSQL RLS settings inside an active transaction. */
export async function applyDbScopeToTx(
  tx: RawSqlExecutor,
  scope: DbScopeContext,
): Promise<void> {
  const instituteId = scope.instituteId ?? "";
  const bypassRls = scope.bypassRls ? "on" : "off";
  await tx.$executeRaw`SELECT set_config('app.institute_id', ${instituteId}, true), set_config('app.bypass_rls', ${bypassRls}, true)`;
}
