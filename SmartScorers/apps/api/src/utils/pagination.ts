import type { PaginationMeta } from "@smartscorers/shared";

export interface ParsedPagination {
  page: number;
  limit: number;
  skip: number;
}

/** Clamp requested page/limit into bounded pagination offsets. */
export function parsePagination(
  input?: { page?: unknown; limit?: unknown },
  defaults?: { limit?: number; maxLimit?: number },
): ParsedPagination {
  const maxLimit = defaults?.maxLimit ?? 100;
  const defaultLimit = defaults?.limit ?? 20;

  const rawPage = Number(input?.page ?? 1);
  const rawLimit = Number(input?.limit ?? defaultLimit);

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(Math.floor(rawLimit), maxLimit) : defaultLimit;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

/** Build the standard API pagination metadata envelope. */
export function buildPaginationMeta(
  page: number,
  limit: number,
  totalItems: number,
): PaginationMeta {
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);
  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1 && totalPages > 0,
  };
}
